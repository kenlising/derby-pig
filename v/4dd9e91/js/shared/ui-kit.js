// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// Reusable UI components shared by the menu, HUD and overlays.
import { TUNING } from '../config/tuning.js';
import { hungerZone } from '../racers/hunger.js';
import { el, setVar } from './dom.js';
import { RANDOM } from './random-choice.js';

const H = TUNING.hunger;
const pct = (v) => `${(v / H.max) * 100}%`;

export const button = (label, onclick, cls = '') => el('button', { class: `btn ${cls}`, type: 'button', onclick, text: label });

/** Full-screen panel used by every overlay (pause, results, duel...). */
export const overlay = (cls, children) => el('div', { class: `overlay ${cls}` }, children);

/** The "🎲 Random" card offered in every choice group. */
export const randomOption = (desc = 'Surprise me!') => ({
  id: RANDOM, title: '🎲 Random', desc, swatch: 'conic-gradient(#ff9ab8, #f2c14e, #8cc47a, #7fb2e5, #ff9ab8)',
});

/**
 * A row of selectable cards. options: [{ id, title, subtitle, desc, swatch, preview, disabled }]
 * preview: an optional picture (e.g. a canvas) shown at the top of the card.
 * onSelect(id) is called when a card is picked.
 */
export function choiceGroup(title, options, selectedId, onSelect, extra = null) {
  const cards = options.map((o) => {
    const card = el('button', {
      class: 'card', type: 'button', 'aria-pressed': String(o.id === selectedId), disabled: !!o.disabled,
      onclick: () => {
        for (const c of cards) c.setAttribute('aria-pressed', String(c === card));
        onSelect(o.id);
      },
    }, [
      o.preview || null,
      o.swatch && !o.preview ? el('span', { class: 'swatch' }) : null,
      el('strong', { text: o.title }),
      o.subtitle ? el('em', { text: o.subtitle }) : null,
      o.desc ? el('small', { text: o.desc }) : null,
    ]);
    if (o.swatch) setVar(card, '--swatch', o.swatch);
    return card;
  });
  return el('section', { class: `choice-group${extra ? ' with-stage' : ''}` }, [
    el('h2', { text: title }),
    extra, // e.g. a big preview next to the cards
    el('div', { class: 'cards' }, cards),
  ]);
}

/** The hunger/energy meter, with weak / good / perfect / heavy zones marked. */
export function createEnergyMeter(big = false) {
  const fill = el('div', { class: 'meter-fill' });
  const label = el('span', { class: 'meter-label' });
  const node = el('div', { class: `meter ${big ? 'meter-big' : ''}` }, [
    el('div', { class: 'meter-track' }, [
      el('div', { class: 'zone zone-weak' }),
      el('div', { class: 'zone zone-good' }),
      el('div', { class: 'zone zone-heavy' }),
      el('div', { class: 'zone-perfect' }),
      fill,
    ]),
    label,
  ]);
  setVar(node, '--weak', pct(H.weakBelow));
  setVar(node, '--heavy', pct(H.heavyAbove));
  setVar(node, '--pmin', pct(H.perfectMin));
  setVar(node, '--pmax', pct(H.perfectMax));

  const LABELS = { weak: 'WEAK', good: 'GOOD', heavy: 'HEAVY' };
  let lastZone = '';
  function update(energy) {
    setVar(fill, '--fill', pct(energy));
    const zone = hungerZone(energy);
    const perfect = energy >= H.perfectMin && energy <= H.perfectMax;
    const text = perfect ? 'PERFECT' : LABELS[zone];
    if (text !== lastZone) {
      lastZone = text;
      label.textContent = text;
      node.dataset.zone = perfect ? 'perfect' : zone;
    }
  }
  return { node, update };
}
