// Main menu: pick your pig, skates, track and difficulty (or 🎲 Random).
import { el } from '../shared/dom.js';
import { button, choiceGroup } from '../shared/ui-kit.js';
import { difficultyOptions, mapOptions, pigOptions, skatesOptions } from './choice-options.js';

export function toggle(label, checked, onChange) {
  const input = el('input', { type: 'checkbox', checked, onchange: (e) => onChange(e.target.checked) });
  return el('label', { class: 'toggle' }, [input, el('span', { text: label })]);
}

function howToPlay() {
  const tips = [
    '🍎 Feeding frenzy: mash to feed your pig before the start. Gold zone = PERFECT = biggest fart launch.',
    '⚡ Energy drains as you skate. Eat food on the track, but too much makes your pig heavy and lazy.',
    '❓ Mystery boxes give a power-up… or a debuff!',
    '⚔️ Bump a pig to start a duel: 💥 Rush beats 💨 Feint, 💨 Feint beats 🛡️ Block, 🛡️ Block beats 💥 Rush.',
    '🎳 Purple roll pads curl your pig into a ball: you bowl over any pig that isn\'t rolling!',
    '🤫 Every track hides a secret passage behind some bushes. Can you find it?',
    '⌨️ Arrows/WASD to skate · Space to feed / use item · 1 2 3 to duel · Esc to pause.',
  ];
  return el('details', { class: 'how-to' }, [
    el('summary', { text: '📖 How to play' }),
    el('ul', {}, tips.map((t) => el('li', { text: t }))),
  ]);
}

export function createMenu(save, { onStart, onOnline, onChange }) {
  const set = (key) => (value) => {
    save[key] = value;
    onChange(save);
  };

  const options = el('section', { class: 'options' }, [
    toggle('🔊 Sound', !save.muted, (on) => set('muted')(!on)),
    toggle('🚀 Auto-accelerate', save.autoAccel ?? matchMedia('(pointer: coarse)').matches, set('autoAccel')),
  ]);

  return el('div', { class: 'menu' }, [
    el('header', { class: 'title' }, [
      el('h1', { text: 'DERBY PIG' }),
      el('p', { text: 'Feed. Fart. Skate. Win.' }),
    ]),
    choiceGroup('🐷 Choose your pig', pigOptions(), save.pig, set('pig')),
    choiceGroup('🛼 Choose your skates', skatesOptions(), save.skates, set('skates')),
    choiceGroup('🗺️ Choose a track', mapOptions(save), save.map, set('map')),
    choiceGroup('🎚️ Difficulty', difficultyOptions(), save.difficulty, set('difficulty')),
    options,
    howToPlay(),
    el('div', { class: 'menu-actions' }, [
      button('🏁 RACE!', onStart, 'primary big'),
      onOnline
        ? button('🌐 Online', onOnline, 'big')
        : el('button', { class: 'btn big', type: 'button', disabled: true, text: '🌐 Online (soon)' }),
    ]),
  ]);
}
