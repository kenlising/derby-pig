// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// All playable maps. Add a new map file and list it here.
import barnyard from './barnyard.js';
import sugar from './sugar.js';
import frost from './frost.js';
import beach from './beach.js';
import spooky from './spooky.js';
import volcano from './volcano.js';
import { DEFAULT_LENGTH } from './lengths.js';
import { buildVariant } from './variants.js';

export const MAPS = Object.freeze([barnyard, sugar, frost, beach, spooky, volcano]);

const sized = new Map();

/**
 * A map by id, at a length (short / medium / long) and difficulty
 * (see variants.js). Unknown ids give the first map.
 */
export function getMap(id, length = DEFAULT_LENGTH, difficulty = 'normal') {
  const base = MAPS.find((m) => m.id === id) || MAPS[0];
  const key = `${base.id}|${length}|${difficulty}`;
  if (!sized.has(key)) sized.set(key, Object.freeze(buildVariant(base, length, difficulty)));
  return sized.get(key);
}
