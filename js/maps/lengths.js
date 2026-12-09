// Short, medium and long versions of every track.
// A version stretches (or shrinks) the layout but keeps the road width,
// so corners get tighter on short tracks and longer straights on long ones.
// Long tracks get extra snacks so pigs don't run out of energy.

export const LENGTHS = Object.freeze({
  short: { label: '🐇 Short', scale: 0.8, desc: 'A quick sprint with tight corners.' },
  medium: { label: '🐷 Medium', scale: 1, desc: 'The classic loop.' },
  long: { label: '🐢 Long', scale: 1.3, desc: 'Long straights and extra snacks.' },
});

export const LENGTH_IDS = Object.freeze(Object.keys(LENGTHS));
export const DEFAULT_LENGTH = 'medium';

/** Key for best times: medium keeps the plain map id (older saves still count). */
export const bestKey = (mapId, length = DEFAULT_LENGTH) =>
  (length === DEFAULT_LENGTH ? mapId : `${mapId}-${length}`);

const scalePoint = (k) => ([x, z]) => [x * k, z * k];

/** Halfway points between snacks, for longer tracks. */
function extraFood(food) {
  const sorted = [...food].sort((a, b) => a - b);
  return sorted.flatMap((t, i) => {
    const next = sorted[i + 1] ?? sorted[0] + 1;
    return [t, ((t + next) / 2) % 1];
  });
}

/** A copy of the map at the given length (medium = the map itself). */
export function sizeMap(map, length) {
  const size = LENGTHS[length] ? length : DEFAULT_LENGTH;
  const k = LENGTHS[size].scale;
  if (k === 1) return { ...map, size };
  const at = scalePoint(k);
  return {
    ...map,
    size,
    points: map.points.map(at),
    shortcuts: (map.shortcuts || []).map((sc) => ({ ...sc, from: at(sc.from), to: at(sc.to), via: sc.via.map(at) })),
    food: k > 1.1 ? extraFood(map.food) : map.food,
  };
}
