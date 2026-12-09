// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// A guest in someone else's room. Your own pig moves right here (instant
// steering); everything else comes from the host's snapshots, shown ~0.1 s
// late and smoothed. Host messages are checked like any untrusted input.
import { TUNING } from '../config/tuning.js';
import { duelSpeedKept } from '../combat/duel.js';
import { emit } from '../core/events.js';
import { createRace } from '../core/race.js';
import { tickEffects } from '../racers/effects.js';
import { feed } from '../racers/hunger.js';
import { stepRacerPhysics } from '../racers/physics.js';
import { lerp, wrapAngle } from '../shared/math.js';
import { parseObject } from './checks.js';
import { MAX_HOST_CHARS, PROTOCOL, validateHostMessage } from './protocol.js';

const SEND_EVERY = 1 / 20;
const DELAY_MS = 110; // how far behind the host other pigs are drawn
const MAX_STRIKES = 20;
const PING_EVERY = 1;
const HOST_SILENCE_MS = 6000; // no word from the host this long = host is gone
const MIN_DIST = TUNING.racer.radius * 2;
const MOVING = new Set(['racing', 'finished']);

/**
 * hooks: onWelcome(playerId, lobby, gen), onLobby(lobby), onStart({ race, playerId, mapId, spectate }),
 * onEmote(playerId, e), onDenied(why), onVotes(n, need)
 */
export function createGuest({ transport, me, hooks, now = () => performance.now() }) {
  let strikes = 0;
  let playerId = null;
  let lobby = null;
  let game = null;
  let heard = now();
  let pingTimer = 0;

  const send = (msg) => transport.send(JSON.stringify(msg));
  send({ t: 'hello', v: PROTOCOL, ...me });

  transport.on.message = (text) => {
    const msg = validateHostMessage(parseObject(text, MAX_HOST_CHARS));
    if (!msg) {
      if (++strikes >= MAX_STRIKES) transport.close(); // a broken or hostile host
      return;
    }
    heard = now();
    HANDLERS[msg.t](msg);
  };

  const HANDLERS = {
    welcome(m) {
      playerId = m.you;
      lobby = m.lobby;
      hooks.onWelcome(playerId, lobby, m.gen);
    },
    lobby(m) {
      lobby = m.lobby;
      if (lobby.phase === 'lobby') game = null;
      hooks.onLobby(lobby);
    },
    start(m) {
      const race = createRace({ mapId: m.map, length: m.length, difficulty: m.difficulty, seed: m.seed, laps: m.laps, entrants: m.entrants });
      // Spectators follow someone else's pig: they never steer it or send controls.
      game = { race, me: race.racers[m.you], spectate: m.spectate, snaps: [], inbox: [], sendTimer: 0, feed: 0, item: false, skill: false };
      hooks.onStart({ race, playerId: m.you, mapId: m.map, spectate: m.spectate });
    },
    snap(m) {
      if (!game || m.racers.length !== game.race.racers.length) return;
      game.snaps.push({ at: now(), ...m });
      if (game.snaps.length > 30) game.snaps.shift();
      applyStatus(m);
    },
    ev(m) {
      if (!game) return;
      for (const e of m.list) {
        if (!game.spectate && e.type === 'duelResult' && (e.a === game.me.id || e.b === game.me.id)) {
          const role = e.winner === game.me.id ? 'winner' : e.loser === game.me.id ? 'loser' : 'tie';
          game.me.speed *= duelSpeedKept(e.result, role);
        }
      }
      game.inbox.push(...m.list);
      if (game.inbox.length > 256) game.inbox.splice(0, game.inbox.length - 256);
    },
    fix(m) {
      if (!game || game.spectate) return;
      Object.assign(game.me, { x: m.x, z: m.z, speed: m.sp, vx: 0, vz: 0 });
    },
    ping: () => {},
    votes: (m) => hooks.onVotes?.(m.n, m.need),
    emote: (m) => hooks.onEmote(m.from, m.e),
    deny: (m) => hooks.onDenied(m.why),
  };

  const steering = () => !game.spectate && MOVING.has(game.race.phase) && !game.me.finished && !game.me.autopilot;

  /** Everything except other pigs' positions: phase, timers, items, laps, pickups... */
  function applyStatus(s) {
    const { race, me } = game;
    race.phase = s.phase;
    race.phaseTime = s.phaseTime;
    race.raceTime = s.raceTime;
    race.duel = s.duel;
    if (s.results) race.results = s.results;
    race.projectiles = s.projectiles;
    race.pies = s.pies;
    if (s.pickups.length === race.pickups.length) {
      race.pickups.forEach((p, i) => {
        p.active = s.pickups[i] === '1';
        p.dropping = s.pickups[i] === '2';
      });
      const roaming = race.pickups.filter((p) => p.roam);
      if (s.food.length === roaming.length) roaming.forEach((p, i) => Object.assign(p, s.food[i]));
    }
    s.racers.forEach((src, i) => {
      const r = race.racers[i];
      const { x, z, heading, speed, energy, ...status } = src;
      Object.assign(r, status);
      // While feeding, your own taps show right away; the host can only add to them.
      r.energy = r === me && !game.spectate && race.phase === 'feeding' ? Math.max(r.energy, energy) : energy;
    });
    race.standings.sort((a, b) => a.rank - b.rank);
  }

  /** Draw other pigs where they were DELAY_MS ago, blending between two snapshots. */
  function interpolate() {
    const { race, me, snaps } = game;
    if (!snaps.length) return;
    const t = now() - DELAY_MS;
    let i = snaps.length - 1;
    while (i > 0 && snaps[i - 1].at > t) i--;
    const b = snaps[i];
    const a = snaps[Math.max(0, i - 1)];
    const k = b.at === a.at ? 1 : Math.min(1, Math.max(0, (t - a.at) / (b.at - a.at)));
    const ownSteer = steering();
    race.racers.forEach((r, n) => {
      if (r === me && ownSteer) return;
      const ra = a.racers[n];
      const rb = b.racers[n];
      r.x = lerp(ra.x, rb.x, k);
      r.z = lerp(ra.z, rb.z, k);
      r.heading = ra.heading + wrapAngle(rb.heading - ra.heading) * k;
      r.speed = lerp(ra.speed, rb.speed, k);
    });
  }

  /** Bump off other pigs locally (only your pig moves; the host decides duels). */
  function pushApart(me, racers) {
    for (const o of racers) {
      if (o === me) continue;
      const dx = me.x - o.x;
      const dz = me.z - o.z;
      const d = Math.hypot(dx, dz);
      if (d >= MIN_DIST || d < 1e-6) continue;
      const push = (MIN_DIST - d) * (o.stats.mass / (o.stats.mass + me.stats.mass));
      me.x += (dx / d) * push;
      me.z += (dz / d) * push;
    }
  }

  const driver = {
    step(dt, input) {
      if (!game) return;
      const { race, me } = game;
      race.time += dt;
      if (game.spectate) {
        interpolate();
        return;
      }
      if (race.phase === 'feeding' && input.feedPresses > 0) {
        const presses = Math.min(4, input.feedPresses);
        game.feed += presses;
        feed(me, presses * TUNING.hunger.feedPerPress, false);
        emit(race, 'feed', { racer: me.id });
      }
      game.item ||= input.useItem;
      game.skill ||= input.useSkill;
      if (steering()) {
        tickEffects(me, dt);
        me.lastS = stepRacerPhysics(race, me, input, dt);
        pushApart(me, race.racers);
      }
      interpolate();
      game.sendTimer -= dt;
      if (game.sendTimer > 0) return;
      game.sendTimer = SEND_EVERY;
      send({
        t: 'ctl',
        x: me.x, z: me.z, h: me.heading, sp: me.speed,
        f: Math.min(30, game.feed),
        i: game.item,
        d: race.duel ? input.duelChoice : null,
        dn: race.duel?.id ?? 0,
        k: game.skill,
      });
      game.feed = 0;
      game.item = game.skill = false;
    },
    drainEvents() {
      if (!game) return [];
      const list = [...game.race.events, ...game.inbox];
      game.race.events = [];
      game.inbox = [];
      return list;
    },
  };

  /** Called a few times a second (even in a background tab): keep-alive both ways. */
  function tick(dt) {
    pingTimer -= dt;
    if (pingTimer <= 0) {
      pingTimer = PING_EVERY;
      send({ t: 'ping' });
    }
    // A crashed or closed host can take WebRTC ~30 s to notice; don't wait that long.
    if (now() - heard > HOST_SILENCE_MS) transport.close();
  }

  return {
    driver,
    tick,
    get playerId() { return playerId; },
    get lobby() { return lobby; },
    get racing() { return !!game; },
    pick: (changes) => send({ t: 'pick', ...changes }),
    emote: (e) => send({ t: 'emote', e }),
    voteRematch: () => send({ t: 'vote' }),
    close: () => transport.close(),
  };
}
