// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// A race track: the main loop plus hidden secret passages.
// `locate` answers "where is this point?": on the road, on the grass,
// inside a secret passage, or out of bounds (and where to push it back).
import { TUNING } from '../config/tuning.js';
import { wrap } from '../shared/math.js';
import { buildPath, pathPointAt, projectOnPath } from './path.js';

const SPACING = TUNING.track.sampleSpacing;
const SEARCH_WINDOW = 40;

export function buildTrack(map) {
  const main = buildPath(map.points, SPACING, true);
  const halfWidth = map.width / 2;
  const wallMargin = map.wallMargin ?? TUNING.track.wallMargin;
  const track = {
    id: map.id,
    main,
    length: main.length,
    halfWidth,
    wallMargin,
    limit: halfWidth + wallMargin,
    shortcuts: [],
  };
  track.shortcuts = (map.shortcuts || []).map((sc, index) => buildShortcut(track, sc, index));
  return track;
}

function buildShortcut(track, def, index) {
  const a = projectOnPath(track.main, def.from[0], def.from[1]);
  const b = projectOnPath(track.main, def.to[0], def.to[1]);
  const path = buildPath([[a.x, a.z], ...def.via, [b.x, b.z]], SPACING, false);
  return {
    index,
    name: def.name,
    path,
    s0: a.s,
    s1: b.s,
    span: wrap(b.s - a.s, track.length),
    halfWidth: def.width / 2,
  };
}

export const trackPointAt = (track, s, out) => pathPointAt(track.main, s, out);

/** Main-track progress for a point `f` (0..1) of the way through a shortcut. */
export const shortcutToTrackS = (track, sc, f) => wrap(sc.s0 + f * sc.span, track.length);

const mainHit = {};
const scHit = {};
const bestSc = {};

export function locate(track, x, z, hint = -1, out = {}) {
  const m = projectOnPath(track.main, x, z, hint, SEARCH_WINDOW, mainHit);
  const absLat = Math.abs(m.lateral);

  // Nearest secret passage (if any), measured from its edge.
  let sc = null;
  let scEdge = Infinity;
  for (const candidate of track.shortcuts) {
    projectOnPath(candidate.path, x, z, -1, 0, scHit);
    const edge = Math.sqrt(scHit.d2) - candidate.halfWidth;
    if (edge < scEdge) {
      scEdge = edge;
      sc = candidate;
      Object.assign(bestSc, scHit);
    }
  }

  out.x = x;
  out.z = z;
  out.clamped = false;
  out.shortcut = -1;
  out.s = m.s;
  out.index = m.index;
  out.lateral = m.lateral;

  if (absLat <= track.halfWidth) {
    out.surface = 'road';
  } else if (sc && scEdge <= 0) {
    useShortcut(track, sc, out);
  } else if (absLat <= track.limit) {
    out.surface = 'offroad';
  } else {
    // Out of bounds: push back to whichever edge is closest.
    const mainEdge = absLat - track.limit;
    if (sc && scEdge < mainEdge) {
      pushToward(out, x, z, bestSc.x, bestSc.z, sc.halfWidth);
      useShortcut(track, sc, out);
    } else {
      pushToward(out, x, z, m.x, m.z, track.limit);
      out.surface = 'offroad';
    }
    out.clamped = true;
  }
  return out;
}

function useShortcut(track, sc, out) {
  out.surface = 'shortcut';
  out.shortcut = sc.index;
  out.s = shortcutToTrackS(track, sc, bestSc.s / sc.path.length);
  out.index = Math.floor(out.s / track.main.step) % track.main.samples.length;
}

/** Move (x,z) to `radius` away from centre (cx,cz); store the outward normal. */
function pushToward(out, x, z, cx, cz, radius) {
  const dx = x - cx;
  const dz = z - cz;
  const len = Math.hypot(dx, dz) || 1;
  out.nx = dx / len;
  out.nz = dz / len;
  out.x = cx + out.nx * radius;
  out.z = cz + out.nz * radius;
}
