// The online lobby: room code, players, picks, emotes and the Start button.
// Everything shown here came over the network, so it is only ever set as text.
import { DIFFICULTY } from '../config/difficulty.js';
import { getPig } from '../config/pigs.js';
import { getSkates } from '../config/skates.js';
import { getMap } from '../maps/index.js';
import { EMOTES, MAX_PLAYERS, MIN_PLAYERS, canStart } from '../net/lobby-state.js';
import { el, hexColor, setVar } from '../shared/dom.js';
import { NAME_MAX, cleanName, tidyTyping } from '../shared/names.js';
import { RANDOM } from '../shared/random-choice.js';
import { button, choiceGroup, randomOption } from '../shared/ui-kit.js';
import { difficultyOptions, mapOptions, pigOptions, skatesOptions } from './choice-options.js';
import { privacyNote, textInput } from './online-menu.js';
import { createToasts } from './toast.js';

const RAINBOW = randomOption().swatch;
const label = (value, get) => (value === RANDOM ? '🎲 Random' : get(value).name);

/**
 * room: { code (null for quick play), link }
 * h: onPick(changes), onSettings(changes), onStart(), onKick(id), onEmote(i), onLeave()
 */
export function createLobbyScreen(save, { isHost, room }, h) {
  const toasts = createToasts();
  const status = el('p', { class: 'status-line' });
  const players = el('ul', { class: 'player-list' });
  const picks = el('div', { class: 'lobby-picks' });
  const settings = el('div', { class: 'lobby-settings' });
  const startBtn = isHost && room.code ? button('🏁 START!', h.onStart, 'primary big') : null;

  const name = textInput({
    value: save.name, maxlength: NAME_MAX, placeholder: 'Nickname', label: 'Nickname',
    clean: tidyTyping,
    onInput: (v) => { if (cleanName(v)) h.onPick({ name: cleanName(v) }); },
  });

  const header = room.code
    ? el('header', { class: 'title' }, [
      el('p', { text: 'Room code' }),
      el('h1', { class: 'room-code', text: room.code }),
      el('p', { class: 'share-link', text: room.link }),
    ])
    : el('header', { class: 'title' }, [el('h1', { text: 'QUICK PLAY' })]);

  const node = el('div', { class: 'menu online lobby' }, [
    header,
    status,
    el('section', { class: 'panel' }, [el('h2', { text: '🐷 Players' }), players,
      el('div', { class: 'emotes' }, EMOTES.map((e, i) => el('button', {
        class: 'btn emote', type: 'button', text: e, 'aria-label': `Send ${e}`, onclick: () => h.onEmote(i),
      })))]),
    el('section', { class: 'panel' }, [el('h2', { text: '✏️ Your nickname' }), name]),
    picks,
    settings,
    privacyNote(),
    toasts.node,
    el('div', { class: 'menu-actions' }, [startBtn, button('🚪 Leave', h.onLeave)]),
  ]);

  let last = { picks: '', settings: '' };

  function update(lobby, myId) {
    const me = lobby.players.find((p) => p.id === myId);
    const count = lobby.players.length;
    status.textContent = lobby.phase === 'race'
      ? '🏁 A race is on. You will join the next one!'
      : count < MIN_PLAYERS ? `Waiting for players (${count}/${MAX_PLAYERS})…${room.code ? ' share the code!' : ''}`
        : lobby.countdown != null ? `Starting in ${lobby.countdown} s… (${count}/${MAX_PLAYERS})`
          : lobby.quick ? `${count} players. Starting soon…`
            : isHost ? `${count} players. Press START when everyone is ready.` : `${count} players. Waiting for the host to start…`;
    if (startBtn) startBtn.disabled = !canStart(lobby);

    players.replaceChildren(...lobby.players.map((p) => {
      const dot = el('span', { class: 'swatch' });
      setVar(dot, '--swatch', p.pig === RANDOM ? RAINBOW : hexColor(getPig(p.pig).color));
      return el('li', { class: p.id === myId ? 'me' : '' }, [
        dot,
        el('span', { class: 'name', text: `${p.host ? '👑 ' : ''}${p.name}${p.id === myId ? ' (you)' : ''}` }),
        el('small', { text: `${label(p.pig, getPig)} · ${label(p.skates, getSkates)}` }),
        isHost && p.id !== myId ? el('button', {
          class: 'btn kick', type: 'button', text: '✖', 'aria-label': `Remove ${p.name}`, onclick: () => h.onKick(p.id),
        }) : null,
      ]);
    }));

    const taken = lobby.players.filter((p) => p.id !== myId && p.pig !== RANDOM).map((p) => p.pig);
    const picksKey = JSON.stringify([taken, me?.pig, me?.skates]);
    if (me && picksKey !== last.picks) {
      last.picks = picksKey;
      picks.replaceChildren(
        choiceGroup('🐷 Choose your pig', pigOptions(taken), me.pig, (pig) => { save.pig = pig; h.onPick({ pig }); }),
        choiceGroup('🛼 Choose your skates', skatesOptions(), me.skates, (skates) => { save.skates = skates; h.onPick({ skates }); }),
      );
    }

    const { map, difficulty } = lobby.settings;
    const settingsKey = JSON.stringify([map, difficulty]);
    if (settingsKey !== last.settings) {
      last.settings = settingsKey;
      settings.replaceChildren(...(isHost
        ? [
          choiceGroup('🗺️ Track', mapOptions(save), map, (m) => { save.map = m; h.onSettings({ map: m }); }),
          choiceGroup('🎚️ Computer pigs', difficultyOptions(), difficulty, (d) => { save.difficulty = d; h.onSettings({ difficulty: d }); }),
        ]
        : [el('p', { class: 'panel', text: `🗺️ ${label(map, getMap)}  ·  🎚️ ${difficulty === RANDOM ? '🎲 Random' : DIFFICULTY[difficulty].label}` })]));
    }
  }

  return { node, update, say: (text, cls) => toasts.show(text, cls, 2.2) };
}
