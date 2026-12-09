// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// Moving obstacles (rolling hay bales, crabs, snowballs…) that sweep from
// one side of the road to the other. Their position comes only from the race
// clock, so every player's screen agrees without sending them over the network.
// Bump into one and you spin out (a Bubble Shield pops instead); hopping and
// ghost pigs pass through, and rolling or charging pigs smash right through.
import { TUNING } from '../config/tuning.js';
import { isSteamroller, isUntouchable } from '../config/items.js';
import { emit } from '../core/events.js';
import { addEffect } from '../racers/effects.js';
import { trackPointAt } from './track.js';

const M = TUNING.movers;

/** map.movers: [{ t, period, icon }] — t = how far round the lap (0..1). */
export function createMovers(map, track) {
  return (map.movers || []).map((def, i) => {
    const p = trackPointAt(track, def.t * track.length);
    return {
      index: i,
      s: p.s, cx: p.x, cz: p.z, nx: p.nx, nz: p.nz,
      r: def.r ?? M.radius,
      period: def.period ?? 5,
      phase: i * 1.9,
      swing: track.halfWidth - (def.r ?? M.radius) * 0.6,
      x: p.x, z: p.z, lateral: 0, dir: 1,
    };
  });
}

/** Where every obstacle is at this moment of the race. */
export function placeMovers(race) {
  for (const m of race.movers) {
    const a = (race.raceTime / m.period) * Math.PI * 2 + m.phase;
    m.lateral = Math.sin(a) * m.swing;
    m.dir = Math.cos(a) >= 0 ? 1 : -1;
    m.x = m.cx + m.nx * m.lateral;
    m.z = m.cz + m.nz * m.lateral;
  }
}

export function updateMovers(race, dt) {
  placeMovers(race);
  for (const r of race.racers) {
    r.bonkSafe = Math.max(0, r.bonkSafe - dt);
    if (r.bonkSafe > 0 || isUntouchable(r)) continue;
    for (const m of race.movers) {
      const reach = m.r + TUNING.racer.radius;
      const dx = r.x - m.x;
      const dz = r.z - m.z;
      if (dx * dx + dz * dz > reach * reach) continue;
      r.bonkSafe = M.safeTime;
      if (isSteamroller(r)) {
        emit(race, 'bonk', { racer: r.id, x: m.x, z: m.z, result: 'smash' });
        continue;
      }
      const hit = addEffect(r, 'spin', M.spin);
      // Knocked sideways, the way the obstacle was moving.
      r.x += m.nx * m.dir * M.shove;
      r.z += m.nz * m.dir * M.shove;
      r.speed *= 0.4;
      emit(race, 'bonk', { racer: r.id, x: m.x, z: m.z, result: hit ? 'hit' : 'blocked' });
    }
  }
}
