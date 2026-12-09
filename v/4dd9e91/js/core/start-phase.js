// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// Before the race: the feeding frenzy (mash to feed!), a countdown,
// then every pig farts to launch off the line.
import { SKILL_FIRST_READY } from '../config/pigs.js';
import { TUNING } from '../config/tuning.js';
import { addEffect } from '../racers/effects.js';
import { fartQuality, feed } from '../racers/hunger.js';
import { isHumanControlled } from '../racers/racer.js';
import { emit } from './events.js';

const H = TUNING.hunger;

export function stepFeeding(race, inputs) {
  const progress = Math.min(1, race.phaseTime / (H.feedingTime * 0.9));
  for (const r of race.racers) {
    if (isHumanControlled(r)) {
      const presses = inputs[r.id]?.feedPresses | 0;
      if (presses > 0) {
        feed(r, Math.min(presses, 4) * H.feedPerPress, false);
        emit(race, 'feed', { racer: r.id });
      }
    } else {
      r.energy = r.ai.feedTarget * progress;
    }
  }
  if (race.phaseTime >= H.feedingTime) setPhase(race, 'countdown');
}

export function stepCountdown(race, dt) {
  const before = Math.ceil(H.countdownTime - (race.phaseTime - dt));
  const after = Math.ceil(H.countdownTime - race.phaseTime);
  if (after < before && after > 0) emit(race, 'count', { n: after });
  if (race.phaseTime >= H.countdownTime) launch(race);
}

function launch(race) {
  for (const r of race.racers) {
    const quality = fartQuality(r.energy);
    addEffect(r, 'boost', TUNING.fart[quality] * r.perks.fartMul * r.stats.boostTime);
    r.speed = r.stats.maxSpeed * TUNING.fart.launchSpeed;
    r.duelCooldown = TUNING.duel.startGrace;
    r.skillCd = SKILL_FIRST_READY;
    emit(race, 'fart', { racer: r.id, quality });
  }
  setPhase(race, 'racing');
}

export function setPhase(race, phase) {
  race.phase = phase;
  race.phaseTime = 0;
  emit(race, 'phase', { phase });
}
