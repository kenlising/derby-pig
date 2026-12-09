// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// The hunger / energy meter.
//   weak  (under-fed)  → lower top speed and acceleration
//   good               → full power
//   heavy (over-fed)   → sluggish acceleration, wider turns, lazy top speed
import { TUNING } from '../config/tuning.js';
import { clamp, lerp } from '../shared/math.js';

const H = TUNING.hunger;
const FULL_POWER = Object.freeze({ speed: 1, accel: 1, turn: 1 });

export function hungerZone(energy) {
  if (energy < H.weakBelow) return 'weak';
  if (energy > H.heavyAbove) return 'heavy';
  return 'good';
}

export function hungerModifiers(energy) {
  if (energy < H.weakBelow) {
    const t = clamp(energy / H.weakBelow, 0, 1);
    return { speed: lerp(0.68, 1, t), accel: lerp(0.7, 1, t), turn: 1 };
  }
  if (energy > H.heavyAbove) {
    const t = clamp((energy - H.heavyAbove) / (H.max - H.heavyAbove), 0, 1);
    return { speed: lerp(0.97, 0.84, t), accel: lerp(0.85, 0.6, t), turn: lerp(0.95, 0.8, t) };
  }
  return FULL_POWER;
}

/** Add energy. Food on the track uses the pig's food bonus; mashing does not. */
export function feed(racer, amount, useFoodGain = true) {
  const gain = useFoodGain ? racer.stats.foodGain : 1;
  racer.energy = clamp(racer.energy + amount * gain, 0, H.max);
}

export function drainEnergy(racer, dt) {
  const boostMul = racer.effects.boost ? H.boostDrainMul : 1;
  racer.energy = Math.max(0, racer.energy - H.drainPerSec * racer.stats.drain * boostMul * dt);
}

/** How good the starting fart is, from the energy after the feeding frenzy. */
export function fartQuality(energy) {
  if (energy >= H.perfectMin && energy <= H.perfectMax) return 'perfect';
  return hungerZone(energy) === 'good' ? 'good' : 'poor';
}
