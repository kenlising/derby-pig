// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// The room host is the referee: it keeps the lobby, runs the real race,
// checks every guest message, and sends everyone snapshots and events.
// Works with any transport { send, drop, close, on }, so tests can fake one.
import { drainEvents } from '../core/events.js';
import { createRace, stepRace } from '../core/race.js';
import { setRemoteReport } from '../racers/remote.js';
import { createRateLimit, parseObject } from './checks.js';
import {
  addPlayer, canStart, createLobby, getPlayer, publicLobby, removePlayer, resolveRace, tickLobby, updatePlayer, updateSettings,
} from './lobby-state.js';
import { MAX_GUEST_CHARS, PROTOCOL, encodeSnapshot, eventsForGuests, validateGuestMessage } from './protocol.js';

const SNAP_EVERY = 1 / 15;
const HELLO_TIMEOUT = 6; // seconds to say hello before being dropped
const SILENCE_TIMEOUT = 15; // seconds without a word before a guest counts as gone
const PING_EVERY = 1;
const MAX_STRIKES = 8; // bad messages before a guest is dropped
const AUTO_LOBBY_AFTER = 12; // seconds after the race ends
const FIX_EVERY = 0.5;
const EMOTE_EVERY = 1;

/**
 * me: { name, pig, skates }; settings: { map, length, difficulty }.
 * hooks: onLobby(lobby), onStart({ race, playerId, mapId }), onEmote(playerId, e), onNotice(text), onVotes(n, need)
 */
export function createHost({ transport, me, settings, quick = false, gen = 0, hooks, now = () => performance.now(), rand = Math.random }) {
  const lobby = createLobby({ quick, ...settings });
  const myId = addPlayer(lobby, { ...me, host: true }).id;
  const guests = new Map(); // peerId → { playerId, limit, strikes, quiet, lastEmote }
  const byPlayer = new Map(); // playerId → peerId
  let game = null; // { race, racerOf: Map(playerId → racerId), pending, snapTimer, fixTimers, votes }
  let pingTimer = 0;

  const send = (peerId, msg) => transport.send(peerId, JSON.stringify(msg));
  const broadcast = (msg) => {
    const text = JSON.stringify(msg);
    for (const [peerId, g] of guests) if (g.playerId != null) transport.send(peerId, text);
  };
  const shareLobby = () => {
    const l = publicLobby(lobby);
    broadcast({ t: 'lobby', lobby: l });
    hooks.onLobby(l);
  };

  function dropGuest(peerId, why) {
    if (why) send(peerId, { t: 'deny', why });
    transport.drop(peerId);
    forget(peerId);
  }

  function forget(peerId) {
    const g = guests.get(peerId);
    if (!g) return;
    guests.delete(peerId);
    if (g.playerId == null) return;
    byPlayer.delete(g.playerId);
    const name = getPlayer(lobby, g.playerId)?.name;
    removePlayer(lobby, g.playerId);
    const racer = game && game.race.racers[game.racerOf.get(g.playerId)];
    if (racer) {
      racer.remote = null;
      racer.autopilot = true; // a computer pig takes over
    }
    hooks.onNotice(`${name || 'A player'} left`);
    shareLobby();
    if (game) countVotes();
  }

  // ---------- Incoming ----------

  transport.on.connect = (peerId) => {
    guests.set(peerId, { playerId: null, limit: createRateLimit(40, 80), strikes: 0, quiet: 0, lastEmote: -9 });
  };
  transport.on.disconnect = forget;
  transport.on.message = (peerId, text) => {
    const g = guests.get(peerId);
    if (!g) return;
    if (!g.limit(now())) return dropGuest(peerId, 'abuse'); // flooding
    const msg = validateGuestMessage(parseObject(text, MAX_GUEST_CHARS));
    if (!msg) {
      if (++g.strikes >= MAX_STRIKES) dropGuest(peerId, 'abuse');
      return;
    }
    g.quiet = 0;
    if (g.playerId == null) {
      if (msg.t === 'hello') welcome(peerId, g, msg);
      return;
    }
    HANDLERS[msg.t]?.(g, msg);
  };

  function welcome(peerId, g, msg) {
    if (msg.v !== PROTOCOL) return dropGuest(peerId, 'version');
    const player = addPlayer(lobby, msg);
    if (!player) return dropGuest(peerId, 'full');
    g.playerId = player.id;
    byPlayer.set(player.id, peerId);
    send(peerId, { t: 'welcome', you: player.id, lobby: publicLobby(lobby), gen });
    hooks.onNotice(`${player.name} joined`);
    shareLobby();
    if (game) send(peerId, { ...game.setup, you: spectateTarget(), spectate: true }); // watch until the next race
  }

  const HANDLERS = {
    pick(g, msg) {
      if (lobby.phase !== 'lobby') return;
      updatePlayer(lobby, g.playerId, msg);
      shareLobby();
    },
    vote(g) { vote(g.playerId); },
    emote(g, msg) {
      const t = now() / 1000;
      if (t - g.lastEmote < EMOTE_EVERY) return;
      g.lastEmote = t;
      relayEmote(g.playerId, msg.e);
    },
    ctl(g, msg) {
      const id = game?.racerOf.get(g.playerId);
      if (id == null) return;
      const racer = game.race.racers[id];
      const p = game.pending[id];
      if (racer.human && !racer.autopilot) setRemoteReport(racer, msg);
      p.feed = Math.min(60, p.feed + msg.f);
      p.item ||= msg.i;
      p.skill ||= msg.k;
      if (msg.d && game.race.duel?.id === msg.dn) p.duel = msg.d;
    },
  };

  function relayEmote(playerId, e) {
    broadcast({ t: 'emote', from: playerId, e });
    hooks.onEmote(playerId, e);
  }

  // ---------- Lobby ----------

  function tick(dt) {
    for (const [peerId, g] of guests) {
      g.quiet += dt;
      if (g.quiet > (g.playerId == null ? HELLO_TIMEOUT : SILENCE_TIMEOUT)) dropGuest(peerId, null);
    }
    pingTimer -= dt;
    if (pingTimer <= 0) {
      pingTimer = PING_EVERY;
      broadcast({ t: 'ping' });
    }
    if (lobby.phase !== 'lobby') return;
    const before = lobby.countdown == null ? null : Math.ceil(lobby.countdown);
    if (tickLobby(lobby, dt)) startRace();
    else if ((lobby.countdown == null ? null : Math.ceil(lobby.countdown)) !== before) shareLobby();
  }

  function startRace() {
    if (!canStart(lobby)) return false;
    const pick = resolveRace(lobby, rand);
    const seed = Math.floor(rand() * 2 ** 32);
    const entrants = pick.entrants.map(({ pigId, skatesId, name }) => ({ pigId, skatesId, name }));
    const race = createRace({ mapId: pick.map, length: pick.length, difficulty: pick.difficulty, seed, entrants });
    const racerOf = new Map(pick.entrants.map((e, i) => [e.playerId, i]));
    game = {
      race, racerOf,
      pending: race.racers.map(() => ({ feed: 0, item: false, skill: false, duel: null })),
      snapTimer: 0,
      fixTimers: race.racers.map(() => 0),
      votes: new Set(),
      setup: { t: 'start', seed, map: pick.map, length: pick.length, difficulty: pick.difficulty, laps: race.laps, entrants },
    };
    lobby.phase = 'race';
    lobby.countdown = null;
    for (const [playerId, peerId] of byPlayer) send(peerId, { ...game.setup, you: racerOf.get(playerId) });
    shareLobby();
    hooks.onStart({ race, playerId: racerOf.get(myId), mapId: pick.map });
    return true;
  }

  /** Late joiners watch the first person still racing (or the leader). */
  function spectateTarget() {
    const { race } = game;
    return (race.racers.find((r) => r.human && !r.finished && !r.autopilot) || race.standings[0]).id;
  }

  // ---------- Rematch ----------

  /** Racers still in the room: everyone must agree to a rematch. */
  const voters = () => [...game.racerOf.keys()].filter((id) => id === myId || byPlayer.has(id));

  function vote(playerId) {
    if (!game?.race.results || !game.racerOf.has(playerId)) return;
    game.votes.add(playerId);
    countVotes();
  }

  function countVotes() {
    const all = voters();
    const n = all.filter((id) => game.votes.has(id)).length;
    broadcast({ t: 'votes', n, need: all.length });
    hooks.onVotes?.(n, all.length);
    if (n >= all.length && game.race.results) {
      backToLobby();
      startRace();
    }
  }

  function backToLobby() {
    if (!game) return;
    game = null;
    lobby.phase = 'lobby';
    shareLobby();
  }

  // ---------- Race ----------

  /** Session driver for the host's own screen. */
  const driver = {
    step(dt, input) {
      if (!game) return;
      const { race, pending } = game;
      const inputs = { [game.racerOf.get(myId)]: input };
      for (const [playerId, id] of game.racerOf) {
        if (playerId === myId) continue;
        const p = pending[id];
        const feedPresses = Math.min(4, p.feed);
        p.feed -= feedPresses;
        const racing = race.phase === 'racing';
        inputs[id] = { throttle: 0, steer: 0, feedPresses, useItem: p.item && racing, useSkill: p.skill && racing, duelChoice: p.duel };
        if (racing) p.item = p.skill = false;
        if (!race.duel) p.duel = null;
      }
      stepRace(race, inputs, dt);
      sendFixes(dt);
      game.snapTimer -= dt;
      if (game.snapTimer <= 0) {
        game.snapTimer = SNAP_EVERY;
        broadcast(encodeSnapshot(race));
      }
      if (race.phase === 'finished' && race.phaseTime > AUTO_LOBBY_AFTER) backToLobby();
    },
    drainEvents() {
      if (!game) return [];
      const events = drainEvents(game.race);
      const outgoing = eventsForGuests(events);
      if (outgoing.length) broadcast({ t: 'ev', list: outgoing });
      return events;
    },
  };

  /** Tell a guest to snap back when their report was impossible. */
  function sendFixes(dt) {
    game.race.racers.forEach((r, id) => {
      game.fixTimers[id] -= dt;
      if (!r.needsFix) return;
      r.needsFix = false;
      if (game.fixTimers[id] > 0) return;
      game.fixTimers[id] = FIX_EVERY;
      const playerId = [...game.racerOf].find(([, rid]) => rid === id)?.[0];
      const peerId = byPlayer.get(playerId);
      if (peerId) send(peerId, { t: 'fix', x: r.x, z: r.z, sp: r.speed });
    });
  }

  return {
    lobby,
    myId,
    driver,
    tick,
    startRace,
    backToLobby,
    get racing() { return !!game; },
    setMyPick(changes) {
      updatePlayer(lobby, myId, changes);
      shareLobby();
    },
    setSettings(changes) {
      updateSettings(lobby, changes);
      shareLobby();
    },
    emote(e) { relayEmote(myId, e); },
    voteRematch: () => vote(myId),
    kick(playerId) {
      const peerId = byPlayer.get(playerId);
      if (peerId && playerId !== myId) dropGuest(peerId, 'kicked');
    },
    // No goodbye: guests see the host vanish and the oldest one takes over the room.
    close() {
      transport.close();
    },
  };
}
