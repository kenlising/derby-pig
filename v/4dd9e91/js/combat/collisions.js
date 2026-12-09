// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// Pig-on-pig contact: push them apart (heavier pigs push harder), and
// start a duel if both are ready for one.
import { isUntouchable } from '../config/items.js';
import { TUNING } from '../config/tuning.js';
import { startDuel } from './duel.js';

const MIN_DIST = TUNING.racer.radius * 2;

export function handleCollisions(race) {
  const list = race.racers;
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const a = list[i];
      const b = list[j];
      if (isUntouchable(a) || isUntouchable(b)) continue; // ghosts and hopping pigs pass through
      let dx = b.x - a.x;
      let dz = b.z - a.z;
      const d2 = dx * dx + dz * dz;
      if (d2 >= MIN_DIST * MIN_DIST) continue;

      const d = Math.sqrt(d2);
      if (d < 1e-6) { dx = 1; dz = 0; } else { dx /= d; dz /= d; }
      const overlap = MIN_DIST - d + 0.05;
      const total = a.stats.mass + b.stats.mass;
      a.x -= dx * overlap * (b.stats.mass / total);
      a.z -= dz * overlap * (b.stats.mass / total);
      b.x += dx * overlap * (a.stats.mass / total);
      b.z += dz * overlap * (a.stats.mass / total);

      if (canDuel(race, a) && canDuel(race, b)) startDuel(race, a, b);
    }
  }
}

const canDuel = (race, r) => race.phase === 'racing' && !race.duel && r.duelCooldown <= 0 && !r.finished;
