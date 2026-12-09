// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// In-race display: position, lap, time, energy meter, held item, minimap.
import { DEBUFFS, POWERUPS } from '../config/items.js';
import { currentLap } from '../racers/progress.js';
import { skillCharge01, skillOf } from '../racers/skills.js';
import { el, setVar } from '../shared/dom.js';
import { formatTime, ordinal } from '../shared/format.js';
import { createEnergyMeter } from '../shared/ui-kit.js';
import { createMinimap } from './minimap.js';

const EFFECT_ICONS = {
  boost: '💨', shield: '🫧', spin: '💫', stun: '💫', slow: '🐌', sleepy: DEBUFFS.sleepy.icon,
  hiccups: DEBUFFS.hiccups.icon, topsy: DEBUFFS.topsy.icon, dizzy: '🦨', mudded: '🟤', sticky: '🍯', icy: '🧊',
  rolling: '🎳', charge: '🦏', ghost: '👻', hop: '🦘', gatling: '🌽', blaze: '🌶️',
};

/** Effects that mess with your controls get a big warning, so it never feels like a bug. */
const CONTROL_WARNINGS = [
  ['topsy', '🙃 Steering flipped! Left and right are swapped'],
  ['dizzy', '🦨 Dizzy! Your steering wobbles'],
  ['hiccups', '😵 Hiccups! You lurch and stop'],
  ['spin', '💫 Spinning out!'],
  ['stun', '💫 Stunned!'],
];

export function createHud(race, playerId, { knownSecrets, onPause }) {
  const player = race.racers[playerId];
  const rank = el('div', { class: 'hud-rank' });
  const lap = el('div', { class: 'hud-lap' });
  const time = el('div', { class: 'hud-time' });
  const item = el('div', { class: 'hud-item', title: 'Item (Space / ⭐)' });
  const skill = skillOf(player);
  const skillSlot = el('div', { class: 'hud-skill', title: `${skill.name}: ${skill.desc} (E)` }, [
    el('span', { text: skill.icon }), el('kbd', { text: 'E' }),
  ]);
  const effects = el('div', { class: 'hud-effects' });
  const warning = el('div', { class: 'hud-warning', role: 'status', hidden: true });
  const meter = createEnergyMeter();
  const minimap = createMinimap(race, playerId, knownSecrets);
  const pause = el('button', { class: 'hud-pause', type: 'button', 'aria-label': 'Pause', text: '⏸', onclick: onPause });

  const node = el('div', { class: 'hud' }, [
    el('div', { class: 'hud-top-left' }, [rank, el('div', { class: 'hud-energy' }, [meter.node, effects])]),
    el('div', { class: 'hud-top-center' }, [lap, time]),
    el('div', { class: 'hud-top-right' }, [minimap.node, pause]),
    el('div', { class: 'hud-slots' }, [item, skillSlot]),
    warning,
  ]);

  let last = {};
  const setText = (key, target, text) => {
    if (last[key] !== text) {
      last[key] = text;
      target.textContent = text;
    }
  };

  function update() {
    setText('rank', rank, `${ordinal(player.rank)}/${race.racers.length}`);
    setText('lap', lap, `LAP ${currentLap(race, player)}/${race.laps}`);
    setText('time', time, formatTime(race.raceTime));
    setText('item', item, player.item ? POWERUPS[player.item].icon : '');
    item.classList.toggle('empty', !player.item);
    const charge = skillCharge01(player);
    skillSlot.classList.toggle('cooling', charge > 0);
    setVar(skillSlot, '--cool', String(charge));
    setText('fx', effects, Object.keys(player.effects).map((id) => EFFECT_ICONS[id] || '').join(' '));
    const active = CONTROL_WARNINGS.find(([id]) => player.effects[id] > 0);
    warning.hidden = !active;
    if (active) setText('warn', warning, `${active[1]} · ${Math.ceil(player.effects[active[0]])}`);
    meter.update(player.energy);
    minimap.draw();
  }

  return { node, update, revealSecret: minimap.reveal };
}
