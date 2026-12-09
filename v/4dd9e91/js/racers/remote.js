// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// Online guests steer their own pig in their own browser (no input lag),
// and report where it is. The host moves the pig toward that report, but
// never faster than that pig could go right now (boosts, slow-downs and
// hunger included, as the host sees them), and never through walls.
import { TUNING } from '../config/tuning.js';
import { clamp, dist2 } from '../shared/math.js';
import { effectModifiers } from './effects.js';
import { hungerModifiers } from './hunger.js';
import { applyTrackBounds } from './physics.js';

const mods = {};
const SLACK = 1.25; // network timing: effects start and end a little later for the guest

/** Fastest believable speed for this pig at this moment. */
export function maxPlausibleSpeed(racer) {
  const em = effectModifiers(racer, mods);
  return racer.stats.maxSpeed * em.speed * hungerModifiers(racer.energy).speed * SLACK + 3;
}

/** Snap the guest back if the host's copy ends up this far from their report. */
export const FIX_DISTANCE = 15;

/** Store a guest's latest report on their pig. */
export function setRemoteReport(racer, { x, z, h, sp }) {
  racer.remote = { x, z, h, sp };
}

/**
 * Host side, once per step for a guest-driven pig. Returns its track progress (s).
 * Sets racer.needsFix when the report was impossible (too far, or through a wall).
 */
export function followRemote(race, racer, dt) {
  const rep = racer.remote;
  const limit = maxPlausibleSpeed(racer);
  if (rep) {
    const dx = rep.x - racer.x;
    const dz = rep.z - racer.z;
    const d = Math.hypot(dx, dz);
    const step = limit * dt * 1.5; // reports arrive in bursts; allow a little catch-up
    const k = d > step ? step / d : 1;
    racer.x += dx * k;
    racer.z += dz * k;
    racer.heading = rep.h;
    racer.speed = clamp(rep.sp, -TUNING.racer.reverseMax, limit);
    racer.vx = Math.sin(racer.heading) * racer.speed;
    racer.vz = Math.cos(racer.heading) * racer.speed;
  }
  const s = applyTrackBounds(race, racer, dt);
  if (rep && dist2(racer.x, racer.z, rep.x, rep.z) > FIX_DISTANCE * FIX_DISTANCE) racer.needsFix = true;
  return s;
}
