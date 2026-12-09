// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// Short, medium and long versions of every track. They differ in shape,
// not just size: the short version smooths some bends away for a quick sprint,
// the long version adds extra wiggles and stretches out (with more snacks).

export const LENGTHS = Object.freeze({
  short: { label: '🐇 Short', scale: 0.85, desc: 'A quick sprint: fewer bends.' },
  medium: { label: '🐷 Medium', scale: 1, desc: 'The classic loop.' },
  long: { label: '🐢 Long', scale: 1.25, desc: 'Extra wiggles, long straights, more snacks.' },
});

export const LENGTH_IDS = Object.freeze(Object.keys(LENGTHS));
export const DEFAULT_LENGTH = 'medium';
const WIGGLE = 0.18; // how far the long version's extra bends swing out

/** Key for best times and found secrets: medium keeps the plain map id (older saves still count). */
export const bestKey = (mapId, length = DEFAULT_LENGTH) =>
  (length === DEFAULT_LENGTH ? mapId : `${mapId}-${length}`);

/** Halfway points between snacks, for longer tracks. */
function extraFood(food) {
  const sorted = [...food].sort((a, b) => a - b);
  return sorted.flatMap((t, i) => {
    const next = sorted[i + 1] ?? sorted[0] + 1;
    return [t, ((t + next) / 2) % 1];
  });
}

/** Long version: a new bend between every pair of corners, swinging left, then right. */
function addWiggles(points) {
  return points.flatMap((p, i) => {
    const q = points[(i + 1) % points.length];
    const side = i % 2 ? 1 : -1;
    const dx = q[0] - p[0];
    const dz = q[1] - p[1];
    return [p, [(p[0] + q[0]) / 2 - dz * WIGGLE * side, (p[1] + q[1]) / 2 + dx * WIGGLE * side]];
  });
}

/** Short version: every fourth corner goes, so the loop is simpler. */
const smoothBends = (points) => points.filter((p, i) => i === 0 || i % 4 !== 2);

/** A copy of the map at the given length (medium = the map itself). */
export function sizeMap(map, length) {
  const size = LENGTHS[length] ? length : DEFAULT_LENGTH;
  if (size === DEFAULT_LENGTH) return { ...map, size };
  const k = LENGTHS[size].scale;
  const at = ([x, z]) => [x * k, z * k];
  const shaped = size === 'long' ? addWiggles(map.points) : smoothBends(map.points);
  return {
    ...map,
    size,
    points: shaped.map(at),
    shortcuts: (map.shortcuts || []).map((sc) => ({ ...sc, from: at(sc.from), to: at(sc.to), via: sc.via.map(at) })),
    food: size === 'long' ? extraFood(map.food) : map.food,
  };
}
