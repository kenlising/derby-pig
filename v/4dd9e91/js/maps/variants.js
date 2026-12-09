// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// One playable version of a map: its length (shape), its secret passages and
// what the difficulty changes. Easy roads are wider with fewer sticky patches
// and lazier obstacles; hard roads are narrower with extra patches and one more,
// faster obstacle. Pure and repeatable, so every online player builds the same track.
import { TUNING } from '../config/tuning.js';
import { buildPath } from '../world/path.js';
import { sizeMap } from './lengths.js';
import { findPassages } from './shortcut-finder.js';

const PUDDLES = new Set(['mud', 'sand', 'syrup', 'slime', 'lava', 'ice']);

export const MAP_DIFFICULTY = Object.freeze({
  easy: { width: 4, puddles: 'fewer', moverPace: 1.4, extraMover: false },
  normal: { width: 0, puddles: 'same', moverPace: 1, extraMover: false },
  hard: { width: -3, puddles: 'more', moverPace: 0.8, extraMover: true },
});
const WIDTHS = Object.values(MAP_DIFFICULTY).map((d) => d.width);

function puddlesFor(hazards, rule) {
  if (rule === 'fewer') {
    let n = 0;
    return hazards.filter((h) => !PUDDLES.has(h.type) || n++ % 2 === 0);
  }
  if (rule === 'more') {
    const extra = hazards.filter((h) => PUDDLES.has(h.type))
      .map((h) => ({ ...h, t: (h.t + 0.035) % 1, lat: Math.max(-0.6, Math.min(0.6, -h.lat || 0.4)), r: h.r * 0.85 }));
    return [...hazards, ...extra];
  }
  return hazards;
}

function moversFor(movers = [], tweak) {
  const list = movers.map((m) => ({ ...m, period: (m.period ?? 5) * tweak.moverPace }));
  if (tweak.extraMover && list.length) {
    const ts = list.map((m) => m.t).sort((a, b) => a - b);
    // Halfway across the biggest gap between the existing obstacles.
    let best = { gap: 0, t: 0.5 };
    ts.forEach((t, i) => {
      const next = ts[i + 1] ?? ts[0] + 1;
      if (next - t > best.gap) best = { gap: next - t, t: ((t + next) / 2) % 1 };
    });
    list.push({ ...list[0], t: best.t, period: 3.8 * tweak.moverPace });
  }
  return list;
}

/** Secret passages are found once per length (checked on every road width), so they stay the same at every difficulty. */
const passageCache = new Map();
function passagesFor(sized) {
  const key = `${sized.id}|${sized.size}`;
  if (!passageCache.has(key)) {
    const main = buildPath(sized.points, TUNING.track.sampleSpacing, true);
    const margin = sized.wallMargin ?? TUNING.track.wallMargin;
    const limits = WIDTHS.map((w) => (sized.width + w) / 2 + margin);
    passageCache.set(key, findPassages(main, limits, sized.shortcuts || [], sized.decor));
  }
  return passageCache.get(key);
}

export function buildVariant(base, length, difficulty) {
  const sized = sizeMap(base, length);
  const tweak = MAP_DIFFICULTY[difficulty] || MAP_DIFFICULTY.normal;
  return {
    ...sized,
    difficulty: MAP_DIFFICULTY[difficulty] ? difficulty : 'normal',
    width: sized.width + tweak.width,
    shortcuts: passagesFor(sized),
    hazards: puddlesFor(sized.hazards, tweak.puddles),
    movers: moversFor(sized.movers, tweak),
  };
}
