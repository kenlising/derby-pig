// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// Finds secret passages for a track: places where the road loops back close
// to itself, so a hidden path can cut across. Every passage is checked: it must
// stay off the road in the middle, really be shorter, and not cross another
// passage. Same track in = same passages out (online players agree).
import { TUNING } from '../config/tuning.js';
import { loopDelta, wrap } from '../shared/math.js';
import { buildPath, projectOnPath } from '../world/path.js';

const SPACING = TUNING.track.sampleSpacing;
const MAX_PASSAGES = 3;
const WIDTHS = [9, 7, 11]; // some passages are tight squeezes, some roomy
const START_CLEAR = 40; // keep passages away from the start / finish line
const BENDS = [0, 0.25, -0.25, 0.45, -0.45]; // sideways swing of the passage's middle

export const PASSAGE_NAMES = Object.freeze({
  farm: ['Corn Maze Cut', 'Muddy Pig Path', 'Tractor Trail'],
  candy: ['Licorice Lane', 'Gumdrop Gap', 'Taffy Tunnel'],
  frost: ['Snowdrift Dash', 'Frozen Creek', 'Penguin Path'],
  beach: ['Driftwood Dash', 'Tide Pool Path', 'Crab Burrow'],
  spooky: ['Bat Cave', 'Haunted Hedge', 'Crypt Crawl'],
  volcano: ['Obsidian Pass', 'Ash Alley', 'Ember Cut'],
});

/** Is this passage (from, via…, to) a fair, hidden shortcut on this road, for every road width? */
export function passageIsValid(main, limits, def, others = []) {
  for (const limit of [].concat(limits)) {
    if (!checkPassage(main, limit, def, others)) return null;
  }
  return checkPassage(main, Math.max(...[].concat(limits)), def, others);
}

function checkPassage(main, limit, def, others) {
  const a = projectOnPath(main, def.from[0], def.from[1]);
  const b = projectOnPath(main, def.to[0], def.to[1]);
  const path = buildPath([[a.x, a.z], ...def.via, [b.x, b.z]], SPACING, false);
  const span = wrap(b.s - a.s, main.length);
  const hw = def.width / 2;
  if (path.length >= span * 0.9) return null; // must save real distance
  const ends = [path.samples[0], path.samples.at(-1)];
  for (const p of path.samples) {
    if (ends.some((e) => Math.hypot(e.x - p.x, e.z - p.z) < limit + hw + 6)) continue;
    if (Math.abs(projectOnPath(main, p.x, p.z).lateral) <= limit + hw + 0.5) return null;
    for (const o of others) {
      if (Math.sqrt(projectOnPath(o.path, p.x, p.z).d2) < hw + o.hw + 6) return null;
    }
  }
  return { path, s0: a.s, span, hw };
}

/** Do two stretches of road (start, length) overlap, with some room to spare? */
function rangesOverlap(a0, aSpan, b, L) {
  const pad = 30;
  const d = loopDelta(b.s0, a0, L); // where a starts, relative to b
  return d < b.span + pad && -d < aSpan + pad;
}

/**
 * Keep the map's own passages that still fit, then add found ones.
 * main: the road path; limits: half road width + verge, for each road width it must suit.
 */
export function findPassages(main, limits, own, theme) {
  const limit = Math.max(...limits);
  const L = main.length;
  const chosen = [];
  for (const def of own) {
    const ok = passageIsValid(main, limits, def, chosen);
    if (ok) chosen.push({ def, ...ok });
  }

  const s = main.samples;
  const step = 5;
  const candidates = [];
  for (let i = 0; i < s.length; i += step) {
    for (let j = 0; j < s.length; j += step) {
      const arc = loopDelta(s[i].s, s[j].s, L);
      if (arc < 60 || arc > L * 0.4) continue;
      if (s[i].s < START_CLEAR || s[i].s + arc > L - START_CLEAR) continue; // don't cross the finish
      const chord = Math.hypot(s[j].x - s[i].x, s[j].z - s[i].z);
      if (chord < limit * 2 + 16 || chord > 160 || chord > arc * 0.7) continue;
      candidates.push({ i, j, arc, chord, score: Math.abs(arc - chord - L * 0.08) });
    }
  }
  candidates.sort((x, y) => x.score - y.score || x.i - y.i);

  const names = PASSAGE_NAMES[theme] || PASSAGE_NAMES.farm;
  for (const c of candidates) {
    if (chosen.length >= MAX_PASSAGES) break;
    const A = s[c.i];
    const B = s[c.j];
    if (chosen.some((o) => rangesOverlap(A.s, c.arc, o, L))) continue;
    const n = chosen.length;
    // Straight across if it can, otherwise bending around whatever is in the way.
    for (const bend of BENDS) {
      const def = {
        name: names[n % names.length],
        from: [A.x, A.z],
        to: [B.x, B.z],
        via: [[(A.x + B.x) / 2 - (B.z - A.z) * bend, (A.z + B.z) / 2 + (B.x - A.x) * bend]],
        width: WIDTHS[n % WIDTHS.length],
      };
      const ok = passageIsValid(main, limits, def, chosen);
      if (ok) {
        chosen.push({ def, ...ok });
        break;
      }
    }
  }
  return chosen.map((c) => c.def);
}

