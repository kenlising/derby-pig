// Mystery boxes: a random power-up to keep, or a debuff that hits right away.
import { DEBUFFS, DEBUFF_IDS, powerupWeights } from '../config/items.js';
import { TUNING } from '../config/tuning.js';
import { emit } from '../core/events.js';
import { addEffect } from '../racers/effects.js';
import { feed } from '../racers/hunger.js';
import { rank01 } from '../racers/progress.js';
import { dropPie, fireCorn } from './projectiles.js';

const I = TUNING.items;

export function rollMysteryBox(race, racer) {
  const debuffChance = I.debuffChance * racer.perks.debuffChanceMul;
  if (race.rng.chance(debuffChance)) return { kind: 'debuff', id: race.rng.pick(DEBUFF_IDS) };
  return { kind: 'powerup', id: race.rng.weighted(powerupWeights(rank01(race, racer))) };
}

export function openMysteryBox(race, racer) {
  const roll = rollMysteryBox(race, racer);
  if (roll.kind === 'powerup') {
    racer.item = roll.id;
    racer.ai.itemTimer = race.rng.range(1, 4);
    emit(race, 'item', { racer: racer.id, item: roll.id });
  } else {
    const hit = applyDebuff(race, racer, roll.id);
    emit(race, hit ? 'debuff' : 'blocked', { racer: racer.id, debuff: roll.id });
  }
  return roll;
}

/** Returns false if a Bubble Shield blocked the debuff. */
export function applyDebuff(race, racer, id) {
  if (id === 'rumbly') {
    if (racer.effects.shield) {
      delete racer.effects.shield;
      return false;
    }
    racer.energy = Math.max(0, racer.energy - DEBUFFS.rumbly.energyLoss);
    return true;
  }
  return addEffect(racer, id, DEBUFFS[id].duration);
}

export function useItem(race, racer) {
  const item = racer.item;
  if (!item) return;
  racer.item = null;
  switch (item) {
    case 'turbo':
      addEffect(racer, 'boost', I.turboTime * racer.stats.boostTime);
      break;
    case 'shield':
      addEffect(racer, 'shield', I.shieldTime);
      break;
    case 'snack':
      feed(racer, I.snackEnergy);
      break;
    case 'mud':
      dropPie(race, racer);
      break;
    case 'corn':
      fireCorn(race, racer);
      break;
    case 'stink':
      for (const other of race.racers) {
        const ahead = other.progress - racer.progress;
        if (other !== racer && ahead > 0 && ahead < I.stinkRange) addEffect(other, 'dizzy', I.stinkTime);
      }
      break;
  }
  emit(race, 'useItem', { racer: racer.id, item });
}
