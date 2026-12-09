// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// The feeding frenzy before the start: mash to fill the meter, aim for PERFECT.
import { TUNING } from '../config/tuning.js';
import { fartQuality } from '../racers/hunger.js';
import { el, show } from '../shared/dom.js';
import { createEnergyMeter, overlay } from '../shared/ui-kit.js';

const H = TUNING.hunger;
const VERDICT = {
  perfect: '🌟 PERFECT FEED! Mega fart incoming!',
  good: '👍 Good feed!',
  poor: '😬 Hmm... not ideal.',
};

export function createFeedingOverlay(race, playerId, controller) {
  const player = race.racers[playerId];
  const meter = createEnergyMeter(true);
  const title = el('h1', { text: 'FEED YOUR PIG!' });
  const hint = el('p', { class: 'hint', text: 'Mash SPACE or tap FEED! Stop in the gold PERFECT zone. Too little = weak, too much = heavy.' });
  const timer = el('div', { class: 'feed-timer' });
  const feedBtn = el('button', { class: 'btn feed-btn', type: 'button', text: '🍎 FEED!' });
  feedBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    controller.press();
  });
  const node = overlay('feeding', [title, hint, meter.node, timer, feedBtn]);

  let shown = true;
  function update() {
    const feeding = race.phase === 'feeding';
    const counting = race.phase === 'countdown';
    if (shown !== (feeding || counting)) {
      shown = feeding || counting;
      show(node, shown);
    }
    if (!shown) return;
    meter.update(player.energy);
    if (feeding) {
      timer.textContent = Math.max(0, H.feedingTime - race.phaseTime).toFixed(1);
    } else {
      title.textContent = VERDICT[fartQuality(player.energy)];
      hint.textContent = 'Get ready to skate!';
      timer.textContent = String(Math.max(1, Math.ceil(H.countdownTime - race.phaseTime)));
      timer.classList.add('countdown');
      show(feedBtn, false);
    }
  }

  return { node, update };
}
