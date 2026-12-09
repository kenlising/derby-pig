// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// Arcade skating physics: speed along the heading, grip-based sliding,
// and walls that keep pigs inside the track (or a secret passage).
import { TUNING } from '../config/tuning.js';
import { emit } from '../core/events.js';
import { approach, clamp, wrapAngle } from '../shared/math.js';
import { locate } from '../world/track.js';
import { effectModifiers } from './effects.js';
import { hungerModifiers } from './hunger.js';

const R = TUNING.racer;
const T = TUNING.track;
const mods = {};
const where = {};

function surfaceSpeed(racer) {
  if (racer.surface === 'offroad') return racer.perks.offroadImmune ? T.offroadSpeedImmune : T.offroadSpeed;
  if (racer.surface === 'shortcut') return racer.perks.offroadImmune ? 1 : T.shortcutSpeed;
  return 1;
}

/** Move one racer for one step. Returns its new main-track progress (s). */
export function stepRacerPhysics(race, racer, input, dt) {
  const em = effectModifiers(racer, mods);
  const hm = hungerModifiers(racer.energy);
  const st = racer.stats;
  const maxSpeed = st.maxSpeed * hm.speed * em.speed * surfaceSpeed(racer) * racer.ai.speedMul;
  const accel = st.accel * hm.accel * em.accel;

  let throttle = input.throttle || 0;
  let steer = input.steer || 0;
  if (em.noControl) throttle = steer = 0;
  if (em.reverseSteer) steer = -steer;
  if (em.wobble) steer += Math.sin(race.time * 9 + racer.id) * 0.7;
  steer = clamp(steer, -1, 1);
  throttle = clamp(throttle, -1, 1);

  // Speed
  if (racer.speed > maxSpeed) racer.speed = approach(racer.speed, maxSpeed, R.overspeedDecel * dt);
  else if (throttle > 0) racer.speed = approach(racer.speed, maxSpeed * throttle, accel * dt);
  else if (throttle < 0) {
    racer.speed = racer.speed > 0
      ? approach(racer.speed, 0, R.brake * dt)
      : approach(racer.speed, R.reverseMax * throttle, accel * 0.6 * dt);
  } else racer.speed = approach(racer.speed, 0, R.coastDrag * dt);

  if (em.stutter && race.rng.chance(dt * 2)) {
    racer.speed *= 0.55;
    emit(race, 'hiccup', { racer: racer.id });
  }

  // Turning is weaker at low speed, so pigs can't spin on the spot.
  const turnFactor = clamp(racer.speed / 6, -1, 1);
  racer.heading = wrapAngle(racer.heading + steer * st.turnRate * hm.turn * turnFactor * dt);

  // Velocity slides toward the facing direction; low grip = drifty (ice!).
  const k = Math.min(1, st.grip * em.grip * dt);
  racer.vx += (Math.sin(racer.heading) * racer.speed - racer.vx) * k;
  racer.vz += (Math.cos(racer.heading) * racer.speed - racer.vz) * k;
  racer.x += racer.vx * dt;
  racer.z += racer.vz * dt;

  return applyTrackBounds(race, racer, dt);
}

/** Keep a racer inside the track and record which surface it is on. */
export function applyTrackBounds(race, racer, dt) {
  const loc = locate(race.track, racer.x, racer.z, racer.trackIndex, where);
  if (loc.clamped) {
    racer.x = loc.x;
    racer.z = loc.z;
    const into = racer.vx * loc.nx + racer.vz * loc.nz;
    if (into > 0) {
      racer.vx -= loc.nx * into;
      racer.vz -= loc.nz * into;
    }
    racer.speed *= Math.max(0, 1 - R.wallScrape * dt);
  }
  racer.surface = loc.surface;
  racer.shortcut = loc.shortcut;
  racer.trackIndex = loc.index;
  return loc.s;
}
