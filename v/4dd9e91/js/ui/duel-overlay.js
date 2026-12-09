// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// The collision duel: 5 seconds to pick Feint, Block or Rush.
// Pigs not in the duel (online) see a small "X vs Y are dueling" banner instead.
import { TUNING } from '../config/tuning.js';
import { BEATS, CHOICES } from '../combat/duel.js';
import { el, setVar, show } from '../shared/dom.js';
import { overlay } from '../shared/ui-kit.js';

const MOVES = {
  feint: { icon: '💨', name: 'Feint', key: '1' },
  block: { icon: '🛡️', name: 'Block', key: '2' },
  rush: { icon: '💥', name: 'Rush', key: '3' },
};
const RESULT_TEXT = {
  slam: 'SLAM!', blocked: 'BLOCKED!', dodged: 'DODGED!', bonk: 'BONK!', shielded: 'SHIELD BLOCK!', steamroll: 'STEAMROLLED!',
};

const moveLabel = (c) => (MOVES[c] ? `${MOVES[c].icon} ${MOVES[c].name}` : '❔');

export function createDuelOverlay(race, playerId, controller) {
  const title = el('h1', { text: '⚔️ COLLISION DUEL!' });
  const vs = el('p', { class: 'duel-vs' });
  const bar = el('div', { class: 'duel-bar' }, el('div', { class: 'duel-bar-fill' }));
  const result = el('div', { class: 'duel-result' });
  const buttons = CHOICES.map((c) => el('button', {
    class: 'btn duel-btn', type: 'button',
    onclick: (e) => {
      controller.chooseDuel(c);
      for (const b of buttons) b.classList.toggle('chosen', b === e.currentTarget);
    },
  }, [
    el('span', { class: 'duel-icon', text: MOVES[c].icon }),
    el('strong', { text: MOVES[c].name }),
    el('small', { text: `beats ${MOVES[BEATS[c]].name}` }),
    el('kbd', { text: MOVES[c].key }),
  ]));
  const choiceRow = el('div', { class: 'duel-choices' }, buttons);
  const panel = overlay('duel', [title, vs, bar, choiceRow, result]);
  const banner = el('div', { class: 'duel-banner' });
  const node = el('div', { class: 'duel-layer' }, [panel, banner]);
  show(panel, false);
  show(banner, false);

  let currentId = null;
  function update() {
    const duel = race.duel;
    const mine = !!duel && (duel.a === playerId || duel.b === playerId);
    show(panel, mine);
    show(banner, !!duel && !mine);
    if (!duel) {
      currentId = null;
      return;
    }
    if (!mine) {
      banner.textContent = `⚔️ ${race.racers[duel.a].name} vs ${race.racers[duel.b].name} are dueling…`;
      return;
    }
    const opponent = race.racers[duel.a === playerId ? duel.b : duel.a];
    if (currentId !== duel.id) {
      currentId = duel.id;
      vs.textContent = `You bumped into ${opponent.name}! Pick your move:`;
      result.textContent = '';
      result.className = 'duel-result';
      for (const b of buttons) b.classList.remove('chosen');
    }
    const choosing = duel.stage === 'choose';
    show(choiceRow, choosing);
    show(bar, choosing);
    if (choosing) {
      setVar(bar, '--left', String(Math.max(0, duel.timer / TUNING.duel.choiceTime)));
    } else if (!result.textContent && duel.outcome) {
      const { result: type, winner } = duel.outcome;
      const verdict = winner === playerId ? 'You win!' : winner === -1 ? 'Draw!' : 'You lose!';
      result.textContent = `${moveLabel(duel.choices[playerId])}  vs  ${moveLabel(duel.choices[opponent.id])} — ${RESULT_TEXT[type] || ''} ${verdict}`;
      result.classList.add(winner === playerId ? 'win' : winner === -1 ? 'draw' : 'lose');
    }
  }

  return { node, update };
}
