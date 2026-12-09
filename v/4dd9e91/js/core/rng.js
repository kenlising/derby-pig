// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// Seeded random numbers, so a race can be replayed exactly (tests, online sync).
export function createRng(seed = 1) {
  let state = seed >>> 0;

  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  return {
    next,
    range: (lo, hi) => lo + (hi - lo) * next(),
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: (list) => list[Math.floor(next() * list.length)],
    chance: (p) => next() < p,
    /** Pick a key from {key: weight}. */
    weighted(weights) {
      let total = 0;
      for (const k in weights) total += weights[k];
      let roll = next() * total;
      for (const k in weights) {
        roll -= weights[k];
        if (roll < 0) return k;
      }
      return Object.keys(weights)[0];
    },
  };
}

/** Turn a string into a stable seed (e.g. map id → decoration layout). */
export function hashString(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}
