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
      el('span', { class: 'time', text: r.finished ? formatTime(r.time) : 'DNF' }),
    ]);
  });
  const me = race.results.find((r) => r.id === playerId);
  const rank = me?.rank ?? race.results.length;
  const headline = rank === 1 ? '🏆 YOU WIN!' : rank <= 3 ? `🎉 ${ordinal(rank)} place!` : `${ordinal(rank)} place`;
  return overlay('results', [
    el('h1', { text: headline }),
    isNewBest ? el('p', { class: 'new-best', text: `New best time: ${formatTime(me.time)}!` }) : null,
    el('ol', { class: 'standings' }, rows),
    el('div', { class: 'row' }, actions.map((a) => (a.note
      ? el('p', { class: 'hint', text: a.note })
      : button(a.label, a.onClick, a.primary ? 'primary' : '')))),
  ]);
}
