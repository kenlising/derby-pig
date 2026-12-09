// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// Final standings after the race.
import { getPig } from '../config/pigs.js';
import { el, hexColor, setVar } from '../shared/dom.js';
import { formatTime, ordinal } from '../shared/format.js';
import { button, overlay } from '../shared/ui-kit.js';

/** actions: [{ label, onClick, primary }] — or { note } for a plain message. */
export function createResults(race, playerId, { isNewBest, actions }) {
  const rows = race.results.map((r) => {
    const dot = el('span', { class: 'swatch' });
    setVar(dot, '--swatch', hexColor(getPig(r.pigId).color));
    const tag = r.id === playerId ? ' (you)' : r.human ? ' 🌐' : '';
    return el('li', { class: r.id === playerId ? 'me' : '' }, [
      el('span', { class: 'place', text: ordinal(r.rank) }),
      dot,
      el('span', { class: 'name', text: `${r.name}${tag}` }),
      el('span', { class: 'time', text: r.time != null ? formatTime(r.time) : 'DNF' }),
    ]);
  });
  const me = race.results.find((r) => r.id === playerId);
  const rank = me?.rank ?? race.results.length;
  const headline = !me ? '🏁 Race over!'
    : rank === 1 ? '🏆 YOU WIN!' : rank <= 3 ? `🎉 ${ordinal(rank)} place!` : `${ordinal(rank)} place`;
  // A little dancing pig for a podium finish.
  const party = me && rank <= 3
    ? el('div', { class: `cheer-pigs rank-${rank}`, 'aria-hidden': 'true' }, ['🎉', '🐷', '🎉'].map((t) => el('span', { text: t })))
    : null;
  return overlay('results', [
    party,
    el('h1', { text: headline }),
    isNewBest ? el('p', { class: 'new-best', text: `New best time: ${formatTime(me.time)}!` }) : null,
    el('ol', { class: 'standings' }, rows),
    el('div', { class: 'row' }, actions.map((a) => (a.note
      ? el('p', { class: 'hint', text: a.note })
      : button(a.label, a.onClick, a.primary ? 'primary' : '')))),
  ]);
}
