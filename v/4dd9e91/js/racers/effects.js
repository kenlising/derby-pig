// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// Timed effects (boost, spin, sleepy...). Rules:
//  1. The same effect never stacks: re-applying refreshes to the longer timer.
//  2. A Bubble Shield blocks one negative effect and pops.
import { EFFECTS } from '../config/items.js';

/** Returns true if applied, false if a shield blocked it. */
export function addEffect(racer, id, duration) {
  if (EFFECTS[id].negative && racer.effects.shield) {
    delete racer.effects.shield;
    return false;
  }
  forceEffect(racer, id, duration);
  return true;
}

/** Apply ignoring shields (e.g. a duel already decided the shield's fate). */
export function forceEffect(racer, id, duration) {
  racer.effects[id] = Math.max(racer.effects[id] || 0, duration);
}

export function tickEffects(racer, dt) {
  for (const id in racer.effects) {
    const left = racer.effects[id] - dt;
    if (left <= 0) delete racer.effects[id];
    else racer.effects[id] = left;
  }
}

/** Combine all active effects into one set of multipliers and flags. */
export function effectModifiers(racer, out = {}) {
  out.speed = 1;
  out.accel = 1;
  out.grip = 1;
  out.noControl = false;
  out.reverseSteer = false;
  out.stutter = false;
  out.wobble = false;
  for (const id in racer.effects) {
    const e = EFFECTS[id];
    if (e.speed) out.speed *= e.speed;
    if (e.accel) out.accel *= e.accel;
    if (e.grip) out.grip *= e.grip;
    if (e.noControl) out.noControl = true;
    if (e.reverseSteer) out.reverseSteer = true;
    if (e.stutter) out.stutter = true;
    if (e.wobble) out.wobble = true;
  }
  return out;
}
