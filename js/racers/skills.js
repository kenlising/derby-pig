// Every pig's own active skill (see `skill` in config/pigs.js).
// Same rules for people and computer pigs: use it, then wait for the cooldown.
import { EFFECTS } from '../config/items.js';
import { getPig } from '../config/pigs.js';
import { TUNING } from '../config/tuning.js';
import { emit } from '../core/events.js';
import { fartBlast, giveItem, rollPowerup } from '../items/item-system.js';
import { addEffect, forceEffect } from './effects.js';

const H = TUNING.hunger;
export const skillOf = (racer) => getPig(racer.pigId).skill;

const SKILLS = {
  // Rosie: clear every bad effect, then a quick dash.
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
  // Mossy: a smaller Mega Fart.
  jet: (race, r) => fartBlast(race, r, 1.5, 25, 1.4),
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
