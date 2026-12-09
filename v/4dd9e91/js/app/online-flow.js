// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// Online play from start to finish: menu → connect → lobby ⇄ race.
// Quick play tries arenas 1–5; private rooms use a 5-letter code. If the
// host leaves, the longest-connected guest takes over the room
// (same code, next generation) and everyone else reconnects to them.
import { play, unlockAudio } from '../audio/sfx.js';
import { createGuest } from '../net/guest.js';
import { createHost } from '../net/host.js';
import { EMOTES, successorOf } from '../net/lobby-state.js';
import {
  QUICK_ARENAS, arenaKey, codeOfKey, guestPeerId, hostPeerId, isQuickKey, makeCode, roomKey,
} from '../net/room-codes.js';
import { hostRoom, joinRoom } from '../net/transport.js';
import { el } from '../shared/dom.js';
import { randomName } from '../shared/names.js';
import { createLobbyScreen } from '../ui/lobby-screen.js';
import { connectingScreen, createOnlineMenu } from '../ui/online-menu.js';
import { startSession } from './session.js';

const MAX_GEN = 4; // how many host hand-overs a room code survives
const LOBBY_TICK = 0.25;
const DENIED = {
  full: 'That room is full.',
  version: 'That room runs a different version of the game. Reload the page and try again.',
  kicked: 'The host removed you from the room.',
  abuse: 'Disconnected: too many messages.',
  closed: 'The room closed.',
};

export function openOnline({ gfx, uiRoot, save, persist, onExit, joinCode = '' }) {
  if (!save.name) {
    save.name = randomName();
    persist();
  }
  let room = null; // { role, key, gen, host|guest, timer, screen, session }
  let attempt = 0; // bumps on cancel, so stale connections are ignored

  const me = () => ({ name: save.name, pig: save.pig, skates: save.skates });
  const show = (node, inMenu = true) => {
    document.body.classList.toggle('in-menu', inMenu);
    uiRoot.replaceChildren(node);
  };

  function showMenu(status = '', code = '') {
    shutdown();
    show(createOnlineMenu(save, {
      onQuick: () => run('Finding a race…', quickPlay),
      onCreate: () => run('Creating a room…', createPrivate),
      onJoin: (c) => run(`Joining room ${c}…`, (alive) => joinByCode(c, alive)),
      onBack: () => { shutdown(); onExit(); },
      onChange: persist,
    }, { status, joinCode: code }));
  }

  /** Show a connecting screen while `task` runs; any failure goes back to the menu. */
  async function run(text, task) {
    unlockAudio();
    play('click');
    const mine = ++attempt;
    show(connectingScreen(text, () => { attempt++; showMenu(); }));
    try {
      await task(() => mine === attempt);
    } catch (err) {
      if (mine === attempt) showMenu(err.userMessage || 'Could not connect. Check your internet and try again.');
    }
  }

  const userError = (message) => Object.assign(new Error(message), { userMessage: message });
  const BLOCKED_HELP = 'Found the room, but your two networks could not link up. Try: both players on Wi-Fi (not mobile data), the host keeping this page open, or a different Wi-Fi (school and work networks often block games).';

  /** Try joining a few times: the host may be busy (e.g. sharing the code from another app). */
  async function guestWithRetries(key, gen, alive, tries = 3) {
    for (let i = 1; ; i++) {
      try {
        return await becomeGuest(key, gen, alive);
      } catch (err) {
        if (err.kind !== 'blocked' || i >= tries || !alive()) throw err;
        show(connectingScreen(`Still connecting… (try ${i + 1} of ${tries})`, () => { attempt++; showMenu(); }));
      }
    }
  }

  // ---------- Finding a room ----------

  async function quickPlay(alive) {
    let blocked = false;
    for (let n = 1; n <= QUICK_ARENAS && alive(); n++) {
      const key = arenaKey(n);
      try {
        return await guestWithRetries(key, 0, alive, 2);
      } catch (err) {
        if (err.kind === 'full') continue;
        if (err.kind === 'blocked') { blocked = true; continue; } // someone's there, but unreachable
        if (err.kind !== 'unavailable') throw err;
      }
      try {
        return await becomeHost(key, 0, alive);
      } catch (err) {
        if (err.kind !== 'taken') throw err; // someone just took it: try the next arena
      }
    }
    throw userError(blocked ? BLOCKED_HELP : 'All quick play arenas are busy. Try a private room!');
  }

  async function createPrivate(alive) {
    for (let i = 0; i < 4; i++) {
      try {
        return await becomeHost(roomKey(makeCode()), 0, alive);
      } catch (err) {
        if (err.kind !== 'taken') throw err;
      }
    }
    throw userError('Could not create a room. Try again.');
  }

  /** The room may have changed hosts, so try each generation of its id. */
  async function joinByCode(code, alive) {
    for (let gen = 0; gen <= MAX_GEN; gen++) {
      try {
        return await guestWithRetries(roomKey(code), gen, alive);
      } catch (err) {
        if (err.kind === 'blocked') throw userError(BLOCKED_HELP);
        if (err.kind !== 'unavailable') throw err;
      }
    }
    throw userError(`No room found with code ${code}. Check the code, and that the host still has the room open.`);
  }

  // ---------- Hosting ----------

  async function becomeHost(key, gen, alive, { quick = isQuickKey(key) } = {}) {
    const transport = await hostRoom(hostPeerId(key, gen));
    if (!alive()) return transport.close();
    const r = { role: 'host', key, gen, screen: null, session: null };
    r.host = createHost({
      transport, me: me(), quick, gen,
      settings: { map: save.map, length: save.length, difficulty: save.difficulty },
      hooks: {
        onLobby: (lobby) => onLobby(r, lobby, r.host.myId),
        onStart: (s) => startRace(r, s),
        onEmote: (id, e) => onEmote(r, id, e),
        onNotice: (text) => say(r, text),
        onVotes: (n, need) => onVotes(r, n, need),
      },
    });
    r.timer = setInterval(() => r.host.tick(LOBBY_TICK), LOBBY_TICK * 1000);
    enterRoom(r);
    onLobby(r, r.host.lobby, r.host.myId);
  }

  // ---------- Joining ----------

  async function becomeGuest(key, gen, alive) {
    const transport = await joinRoom(guestPeerId(), hostPeerId(key, gen));
    if (!alive()) return transport.close();
    return new Promise((resolve, reject) => {
      const r = { role: 'guest', key, gen, screen: null, session: null, welcomed: false, denied: null };
      const fail = (kind, message) => reject(Object.assign(new Error(message), { kind, userMessage: message }));
      r.guest = createGuest({
        transport, me: me(),
        hooks: {
          onWelcome: (id, lobby) => {
            r.welcomed = true;
            enterRoom(r);
            onLobby(r, lobby, id);
            resolve();
          },
          onLobby: (lobby) => r.welcomed && onLobby(r, lobby, r.guest.playerId),
          onStart: (s) => startRace(r, s),
          onEmote: (id, e) => onEmote(r, id, e),
          onVotes: (n, need) => onVotes(r, n, need),
          onDenied: (why) => {
            r.denied = why;
            if (!r.welcomed) fail(why, DENIED[why]);
          },
        },
      });
      r.timer = setInterval(() => r.guest.tick(LOBBY_TICK), LOBBY_TICK * 1000);
      transport.on.close = () => {
        clearInterval(r.timer);
        if (!r.welcomed) return fail('unavailable', 'The room closed.');
        if (room !== r) return;
        if (r.denied) showMenu(DENIED[r.denied]);
        else migrate(r);
      };
    });
  }

  /** The host vanished: the oldest guest hosts the next generation; the rest follow. */
  async function migrate(old) {
    const lobby = old.guest.lobby;
    const oldHost = lobby.players.find((p) => p.host);
    const next = successorOf(lobby, oldHost?.id ?? -1);
    const gen = old.gen + 1;
    endSession(old);
    room = null;
    if (!next || gen > MAX_GEN) return showMenu('The host left and the room closed.');
    const mine = ++attempt;
    const alive = () => mine === attempt;
    show(connectingScreen('The host left. Moving the room…', () => { attempt++; showMenu(); }));
    try {
      if (next.id === old.guest.playerId) {
        await becomeHost(old.key, gen, alive, { quick: lobby.quick });
        say(room, '👑 You are the new host!', 'good');
        return;
      }
      // Give the new host a moment to register, then keep trying for ~15 s.
      for (let i = 0; i < 8 && alive(); i++) {
        await new Promise((ok) => setTimeout(ok, 2000));
        try {
          return await becomeGuest(old.key, gen, alive);
        } catch (err) {
          if (err.kind !== 'unavailable') throw err;
        }
      }
      if (alive()) showMenu('The host left and the room closed.');
    } catch (err) {
      if (alive()) showMenu(err.userMessage || 'The host left and the room closed.');
    }
  }

  // ---------- In the room ----------

  function enterRoom(r) {
    shutdown();
    room = r;
    const code = codeOfKey(r.key);
    const link = code ? `${location.origin}${location.pathname}#join=${code}` : '';
    const isHost = r.role === 'host';
    r.screen = createLobbyScreen(save, { isHost, room: { code, link } }, {
      onPick: (changes) => {
        if (changes.name) save.name = changes.name;
        persist();
        if (isHost) r.host.setMyPick(changes);
        else r.guest.pick(changes);
      },
      onSettings: (changes) => { persist(); r.host.setSettings(changes); },
      onStart: () => r.host.startRace(),
      onKick: (id) => r.host.kick(id),
      onEmote: (i) => (isHost ? r.host.emote(i) : r.guest.emote(i)),
      onLeave: () => showMenu(),
    });
    show(r.screen.node);
  }

  function onLobby(r, lobby, myId) {
    if (room !== r) return;
    r.lobby = lobby;
    r.screen.update(lobby, myId);
    // Race over and the host went back to the lobby: leave the race screen.
    if (lobby.phase === 'lobby' && r.session) {
      endSession(r);
      show(r.screen.node);
    }
  }

  function startRace(r, { race, playerId, mapId, spectate = false }) {
    if (room !== r) return;
    endSession(r);
    document.body.classList.remove('in-menu');
    const isHost = r.role === 'host';
    const party = isHost ? r.host : r.guest;
    const leave = { label: '🚪 Leave', onClick: () => showMenu() };
    // Everyone who raced votes; when all agree the same room goes again straight away.
    const rematch = {
      label: '🔁 Rematch',
      primary: true,
      onClick: (e) => {
        e.currentTarget.disabled = true;
        e.currentTarget.textContent = '🔁 Voted!';
        party.voteRematch();
      },
    };
    r.session = startSession({
      gfx, uiRoot, save, race, playerId, mapId,
      driver: party.driver,
      online: {
        spectate,
        extraNodes: spectate ? [el('div', { class: 'spectate-banner', text: "👀 Watching: you'll race in the next one!" })] : [],
        resultsActions: () => (spectate
          ? [{ note: 'Your race is next!' }, leave]
          : isHost
            ? [rematch, { label: '🏠 Lobby', onClick: () => r.host.backToLobby() }, leave]
            : [rematch, { note: 'Or back to the lobby in a few seconds…' }, leave]),
      },
      onSave: persist,
      onRestart: null,
      onQuit: () => showMenu(),
    });
  }

  function endSession(r) {
    r.session?.dispose();
    r.session = null;
  }

  function onVotes(r, n, need) {
    if (n > 0 && n < need) say(r, `🔁 Rematch votes: ${n}/${need}`);
  }

  function onEmote(r, playerId, e) {
    const who = r.lobby?.players.find((p) => p.id === playerId)?.name || 'Someone';
    say(r, `${who}: ${EMOTES[e]}`);
  }

  function say(r, text, cls = '') {
    if (room !== r) return;
    if (r.session) r.session.toasts.show(text, cls || 'small', 2.2);
    else r.screen?.say(text, cls);
  }

  /** Leave the current room, if any. */
  function shutdown() {
    const r = room;
    room = null;
    if (!r) return;
    clearInterval(r.timer);
    endSession(r);
    if (r.role === 'host') r.host.close();
    else r.guest.close();
  }

  // A join link only fills in the code: nothing connects until you press Join.
  showMenu('', joinCode);

  return { close: shutdown };
}
