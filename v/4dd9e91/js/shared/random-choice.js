// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// "🎲 Random" support for every menu choice (pig, skates, track, length, difficulty).
import { DIFFICULTY } from '../config/difficulty.js';
import { PIGS } from '../config/pigs.js';
import { SKATES } from '../config/skates.js';
import { MAPS } from '../maps/index.js';
import { LENGTH_IDS } from '../maps/lengths.js';

export const RANDOM = 'random';

export const CHOICE_IDS = Object.freeze({
  pig: PIGS.map((p) => p.id),
  skates: SKATES.map((s) => s.id),
  map: MAPS.map((m) => m.id),
  length: LENGTH_IDS,
  difficulty: Object.keys(DIFFICULTY),
});

/** A valid id stays as it is; 'random' (or anything unknown) becomes a random valid id. */
export function resolveChoice(value, ids, rand = Math.random, exclude = []) {
  if (ids.includes(value) && !exclude.includes(value)) return value;
  const pool = ids.filter((id) => !exclude.includes(id));
  const list = pool.length ? pool : ids;
  return list[Math.floor(rand() * list.length) % list.length];
}

/** Turn saved menu settings (which may say 'random') into real picks for one race. */
export function resolveSettings(save, rand = Math.random) {
  return {
    pig: resolveChoice(save.pig, CHOICE_IDS.pig, rand),
    skates: resolveChoice(save.skates, CHOICE_IDS.skates, rand),
    map: resolveChoice(save.map, CHOICE_IDS.map, rand),
    length: resolveChoice(save.length, CHOICE_IDS.length, rand),
    difficulty: resolveChoice(save.difficulty, CHOICE_IDS.difficulty, rand),
  };
}
