// In-race display: position, lap, time, energy meter, held item, minimap.
import { DEBUFFS, POWERUPS } from '../config/items.js';
import { currentLap } from '../racers/progress.js';
import { el } from '../shared/dom.js';
import { formatTime, ordinal } from '../shared/format.js';
import { createEnergyMeter } from '../shared/ui-kit.js';
import { createMinimap } from './minimap.js';

const EFFECT_ICONS = {
  boost: '💨', shield: '🫧', spin: '💫', stun: '💫', slow: '🐌', sleepy: DEBUFFS.sleepy.icon,
  hiccups: DEBUFFS.hiccups.icon, topsy: DEBUFFS.topsy.icon, dizzy: '🦨', mudded: '🟤', sticky: '🍯', icy: '🧊',
};

export function createHud(race, playerId, { knownSecrets, onPause }) {
  const player = race.racers[playerId];
  const rank = el('div', { class: 'hud-rank' });
  const lap = el('div', { class: 'hud-lap' });
  const time = el('div', { class: 'hud-time' });
  const item = el('div', { class: 'hud-item', title: 'Item (Space / ⭐)' });
  const effects = el('div', { class: 'hud-effects' });
  const meter = createEnergyMeter();
  const minimap = createMinimap(race, playerId, knownSecrets);
  const pause = el('button', { class: 'hud-pause', type: 'button', 'aria-label': 'Pause', text: '⏸', onclick: onPause });

  const node = el('div', { class: 'hud' }, [
    el('div', { class: 'hud-top-left' }, [rank, el('div', { class: 'hud-energy' }, [meter.node, effects])]),
    el('div', { class: 'hud-top-center' }, [lap, time]),
    el('div', { class: 'hud-top-right' }, [minimap.node, pause]),
    item,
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
    setText('fx', effects, Object.keys(player.effects).map((id) => EFFECT_ICONS[id] || '').join(' '));
    meter.update(player.energy);
    minimap.draw();
  }

  return { node, update, revealSecret: minimap.reveal };
}
