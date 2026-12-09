// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// Every pig's own active skill (see `skill` in config/pigs.js).
// Same rules for people and computer pigs: use it, then wait for the cooldown.
import { EFFECTS } from '../config/items.js';
import { getPig } from '../config/pigs.js';
import { TUNING } from '../config/tuning.js';
import { emit } from '../core/events.js';
import { fartBlast, giveItem, rollPowerup } from '../items/item-system.js';
import { eatFood } from '../world/pickups.js';
import { addEffect, forceEffect } from './effects.js';

const H = TUNING.hunger;
const MAGNET_RANGE = 30;
const TRICK_RANGE = 45;
export const skillOf = (racer) => getPig(racer.pigId).skill;

const SKILLS = {
  // Mae: clear every bad effect, then a quick dash.
  pep(race, r) {
    for (const id in r.effects) if (EFFECTS[id].negative) delete r.effects[id];
    addEffect(r, 'boost', 0.9);
  },
  // Truffle: a short charge that wins every bump (like a roll pad).
  slam: (race, r) => forceEffect(r, 'charge', 2.5),
  // Dottie: a hop over pigs, shots and puddles.
  hop: (race, r) => forceEffect(r, 'hop', 0.8),
  // Goldie: energy snaps to the middle of the perfect zone.
  gobble(race, r) { r.energy = (H.perfectMin + H.perfectMax) / 2; },
  // Bluebell: a fresh power-up (replaces whatever you held).
  lucky: (race, r) => giveItem(race, r, rollPowerup(race, r)),
  // Chieyha: a smaller Mega Fart.
  jet: (race, r) => fartBlast(race, r, 1.5, 25, 1.4),
  // Pepper: a fiery dash; mud and syrup can't slow her while it burns.
  blaze(race, r) {
    for (const id of ['mudded', 'sticky', 'slow']) delete r.effects[id];
    forceEffect(r, 'blaze', 1.8);
  },
  // Biscuit: every ready snack nearby flies into her mouth.
  magnet(race, r) {
    for (const p of race.pickups) {
      if (p.kind !== 'food' || !p.active || Math.hypot(p.x - r.x, p.z - r.z) > MAGNET_RANGE) continue;
      eatFood(race, r, p);
    }
  },
  // Ziggy: pigs just ahead get their steering flipped.
  trick(race, r) {
    for (const o of race.racers) {
      const ahead = o.progress - r.progress;
      if (o !== r && ahead > 0 && ahead < TRICK_RANGE && !o.finished) addEffect(o, 'topsy', 2.5);
    }
  },
  // Coco: her own Bubble Shield.
  bubble: (race, r) => forceEffect(r, 'shield', 6),
};

/** Use the racer's skill if it's ready. Returns true if it fired. */
export function useSkill(race, racer) {
  if (racer.skillCd > 0) return false;
  const skill = skillOf(racer);
  SKILLS[skill.id](race, racer);
  racer.skillCd = skill.cooldown;
  emit(race, 'skill', { racer: racer.id });
  return true;
}

/** 0 when ready, up to 1 right after use (for the HUD's cooldown ring). */
export const skillCharge01 = (racer) => Math.min(1, racer.skillCd / skillOf(racer).cooldown);
