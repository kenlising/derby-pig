// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// Main menu: pick your pig, skates, track, length and difficulty (or 🎲 Random).
// The pig turns on a little 3D stage; tracks show a picture of their layout.
import { createPigPreview } from '../render/pig-preview.js';
import { el } from '../shared/dom.js';
import { button, choiceGroup } from '../shared/ui-kit.js';
import { difficultyOptions, lengthOptions, mapOptions, pigOptions, skatesOptions } from './choice-options.js';

export function toggle(label, checked, onChange) {
  const input = el('input', { type: 'checkbox', checked, onchange: (e) => onChange(e.target.checked) });
  return el('label', { class: 'toggle' }, [input, el('span', { text: label })]);
}

function howToPlay() {
  const tips = [
    '🍎 Feeding frenzy: mash to feed your pig before the start. Gold zone = PERFECT = biggest fart launch.',
    '🌤️ Food drops from the sky at random spots: a shadow shows where it will land. Race for it!',
    '⚡ Energy drains as you skate. Eat food on the track, but too much makes your pig heavy and lazy.',
    '❓ Mystery boxes give a power-up… or a debuff! There are 11 power-ups to find.',
    '🌽 Eat corn on the track to load a Corn Gatling, then spray kernels at the pigs ahead.',
    '🐽 Every pig has its own skill: press E (or the 🐽 button). It recharges after each use.',
    '⚔️ Bump a pig to start a duel: 💥 Rush beats 💨 Feint, 💨 Feint beats 🛡️ Block, 🛡️ Block beats 💥 Rush.',
    '🎳 Purple roll pads curl your pig into a ball: you bowl over any pig that isn\'t rolling!',
    '📏 Every track comes in short, medium and long, each with its own shape. Harder difficulties narrow the road and add hazards.',
    '🚀 Glowing pads: 🚀 boost, 🦘 spring over everything, 💦 slim down when you are too full. Watch out for rolling obstacles!',
    '🤫 Every track hides secret passages behind bushes by the fence. Some tracks have three!',
    '🌐 Online: Quick play joins anyone waiting, or make a private room and share its 5-letter code.',
    '⌨️ Arrows/WASD to skate · Space to feed / use item · E for your skill · 1 2 3 to duel · Esc to pause.',
  ];
  return el('details', { class: 'how-to' }, [
    el('summary', { text: '📖 How to play' }),
    el('ul', {}, tips.map((t) => el('li', { text: t }))),
  ]);
}

export function createMenu(save, { onStart, onOnline, onTutorial, onChange }) {
  const set = (key) => (value) => {
    save[key] = value;
    onChange(save);
  };

  // The pig stage follows your pig and skates choices.
  const stage = createPigPreview(save.pig, save.skates);
  const pick = (key) => (value) => {
    set(key)(value);
    stage.show(save.pig, save.skates);
  };

  // Track and length cards redraw each other (pictures to scale, best times per length).
  const trackSlot = el('div', { class: 'slot' });
  const lengthSlot = el('div', { class: 'slot' });
  function drawTrackChoices() {
    trackSlot.replaceChildren(choiceGroup('🗺️ Choose a track', mapOptions(save, save.length, save.difficulty), save.map, (id) => {
      set('map')(id);
      drawTrackChoices();
    }));
    lengthSlot.replaceChildren(choiceGroup('📏 Track length', lengthOptions(save.map, save, save.difficulty), save.length, (id) => {
      set('length')(id);
      drawTrackChoices();
    }));
  }
  drawTrackChoices();

  const options = el('section', { class: 'options' }, [
    toggle('🔊 Sound', !save.muted, (on) => set('muted')(!on)),
    toggle('🚀 Auto-accelerate', save.autoAccel ?? matchMedia('(pointer: coarse)').matches, set('autoAccel')),
    toggle('🕹️ Joystick steering (touch)', save.controls === 'joystick', (on) => set('controls')(on ? 'joystick' : 'buttons')),
  ]);

  return el('div', { class: 'menu' }, [
    el('header', { class: 'title' }, [
      el('h1', { text: 'DERBY PIG' }),
      el('p', { text: 'Feed. Fart. Skate. Win.' }),
      button('🎓 New here? Play the tutorial', onTutorial, 'tutorial-btn'),
    ]),
    choiceGroup('🐷 Choose your pig', pigOptions(), save.pig, pick('pig'), el('div', { class: 'pig-stage' }, [stage.node])),
    choiceGroup('🛼 Choose your skates', skatesOptions(), save.skates, pick('skates')),
    trackSlot,
    lengthSlot,
    choiceGroup('🎚️ Difficulty', difficultyOptions(), save.difficulty, (id) => {
      set('difficulty')(id);
      drawTrackChoices(); // harder tracks are narrower with more hazards
    }),
    options,
    howToPlay(),
    el('div', { class: 'menu-actions' }, [
      button('🏁 RACE!', onStart, 'primary big'),
      button('🌐 Online', onOnline, 'big'),
    ]),
  ]);
}
