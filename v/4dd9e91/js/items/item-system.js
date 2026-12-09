// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// Mystery boxes: a random power-up to keep, or a debuff that hits right away.
import { DEBUFFS, DEBUFF_IDS, isUntouchable, powerupWeights } from '../config/items.js';
import { TUNING } from '../config/tuning.js';
import { emit } from '../core/events.js';
import { addEffect } from '../racers/effects.js';
import { feed } from '../racers/hunger.js';
import { rank01 } from '../racers/progress.js';
import { dropPie, fireShot } from './projectiles.js';

const I = TUNING.items;

export function rollMysteryBox(race, racer) {
  const debuffChance = I.debuffChance * racer.perks.debuffChanceMul;
  if (race.rng.chance(debuffChance)) return { kind: 'debuff', id: race.rng.pick(DEBUFF_IDS) };
  return { kind: 'powerup', id: rollPowerup(race, racer) };
}

/** A power-up suited to the racer's position (pigs at the back get better ones). */
export const rollPowerup = (race, racer) => race.rng.weighted(powerupWeights(rank01(race, racer)));

/** Put a power-up in the racer's slot and tell everyone. */
export function giveItem(race, racer, id) {
  racer.item = id;
  racer.ai.itemTimer = race.rng.range(1, 4);
  emit(race, 'item', { racer: racer.id, item: id });
}

export function openMysteryBox(race, racer) {
  const roll = rollMysteryBox(race, racer);
  if (roll.kind === 'powerup') giveItem(race, racer, roll.id);
  else {
    const hit = applyDebuff(race, racer, roll.id);
    emit(race, hit ? 'debuff' : 'blocked', { racer: racer.id, debuff: roll.id });
  }
  return roll;
}

/** Returns false if a Bubble Shield blocked the debuff. */
export function applyDebuff(race, racer, id) {
  const d = DEBUFFS[id];
  if (d.duration) return addEffect(racer, id, d.duration);
  // Instant debuffs: a shield still soaks them up.
  if (racer.effects.shield) {
    delete racer.effects.shield;
    return false;
  }
  if (id === 'rumbly') racer.energy = Math.max(0, racer.energy - d.energyLoss);
  else if (id === 'bloated') feed(racer, d.energyGain, false);
  else if (id === 'butterfingers') racer.item = null;
  return true;
}

/** Boost yourself and make pigs close behind you dizzy (Mega Fart, Chieyha's Fart Jet). */
export function fartBlast(race, racer, boostTime, range, dizzyTime) {
  addEffect(racer, 'boost', boostTime * racer.stats.boostTime);
  for (const o of race.racers) {
    const behind = racer.progress - o.progress;
    if (o !== racer && behind > 0 && behind < range && !isUntouchable(o)) addEffect(o, 'dizzy', dizzyTime);
  }
  emit(race, 'blast', { racer: racer.id });
}

const USE = {
  turbo: (race, r) => addEffect(r, 'boost', I.turboTime * r.stats.boostTime),
  shield: (race, r) => addEffect(r, 'shield', I.shieldTime),
  snack: (race, r) => feed(r, I.snackEnergy),
  mud: (race, r) => dropPie(race, r),
  corn: (race, r) => fireShot(race, r, 'corn'),
  homing: (race, r) => fireShot(race, r, 'homing'),
  gatling: (race, r) => addEffect(r, 'gatling', I.gatlingTime),
  ghost: (race, r) => addEffect(r, 'ghost', I.ghostTime),
  megafart: (race, r) => fartBlast(race, r, I.megafartTime, I.megafartRange, I.megafartDizzy),
  stink: (race, r) => {
    for (const other of race.racers) {
      const ahead = other.progress - r.progress;
      if (other !== r && ahead > 0 && ahead < I.stinkRange && !isUntouchable(other)) addEffect(other, 'dizzy', I.stinkTime);
    }
  },
  thunder: (race, r) => {
    const r2 = I.thunderRange ** 2;
    for (const o of race.racers) {
      if (o !== r && !isUntouchable(o) && (o.x - r.x) ** 2 + (o.z - r.z) ** 2 < r2) addEffect(o, 'stun', I.thunderStun);
    }
  },
};

export function useItem(race, racer) {
  const item = racer.item;
  if (!item) return;
  racer.item = null;
  USE[item](race, racer);
  emit(race, 'useItem', { racer: racer.id, item });
}

/** Eating corn on the track loads a Corn Gatling (if your hands are free). */
export function onFoodEaten(race, racer, food) {
  if (!racer.item && I.cornFoods.includes(food)) giveItem(race, racer, 'gatling');
}
