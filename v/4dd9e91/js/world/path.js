// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// A smooth path through control points, resampled into evenly spaced points.
// Used for the main track loop and for secret passages.
import { clamp, closestOnSegment, wrap } from '../shared/math.js';

const DENSITY = 24; // curve sub-steps between control points

const catmull = (p0, p1, p2, p3, t) => {
  const t2 = t * t;
  const t3 = t2 * t;
  return 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (3 * p1 - p0 - 3 * p2 + p3) * t3);
};

function denseCurve(points, closed) {
  const n = points.length;
  const get = (i) => (closed ? points[wrap(i, n)] : points[clamp(i, 0, n - 1)]);
  const out = [];
  const segments = closed ? n : n - 1;
  for (let i = 0; i < segments; i++) {
    const [p0, p1, p2, p3] = [get(i - 1), get(i), get(i + 1), get(i + 2)];
    for (let k = 0; k < DENSITY; k++) {
      const t = k / DENSITY;
      out.push([catmull(p0[0], p1[0], p2[0], p3[0], t), catmull(p0[1], p1[1], p2[1], p3[1], t)]);
    }
  }
  out.push(closed ? out[0] : points[n - 1]);
  return out;
}

function resample(dense, spacing) {
  const cum = [0];
  for (let i = 1; i < dense.length; i++) {
    cum.push(cum[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]));
  }
  const length = cum[cum.length - 1];
  const count = Math.max(2, Math.round(length / spacing));
  const step = length / count;
  const pts = [];
  let seg = 1;
  for (let k = 0; k <= count; k++) {
    const d = Math.min(k * step, length);
    while (seg < cum.length - 1 && cum[seg] < d) seg++;
    const span = cum[seg] - cum[seg - 1] || 1;
    const t = (d - cum[seg - 1]) / span;
    const a = dense[seg - 1];
    const b = dense[seg];
    pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
  }
  return { pts, length, step };
}

/**
 * Build a path. Each sample has position, distance along the path (s),
 * tangent (tx,tz) and a sideways normal (nx,nz) pointing to the path's right.
 */
export function buildPath(points, spacing, closed) {
  const { pts, length, step } = resample(denseCurve(points, closed), spacing);
  if (closed) pts.pop(); // last point duplicates the first
  const n = pts.length;
  const samples = pts.map(([x, z], i) => {
    const prev = closed ? pts[wrap(i - 1, n)] : pts[Math.max(0, i - 1)];
    const next = closed ? pts[wrap(i + 1, n)] : pts[Math.min(n - 1, i + 1)];
    const dx = next[0] - prev[0];
    const dz = next[1] - prev[1];
    const len = Math.hypot(dx, dz) || 1;
    const tx = dx / len;
    const tz = dz / len;
    return { x, z, s: i * step, tx, tz, nx: -tz, nz: tx };
  });
  return { samples, length, step, closed };
}

/** Point on the path at distance s (wraps on loops, clamps on open paths). */
export function pathPointAt(path, s, out = {}) {
  const { samples, step, closed, length } = path;
  const n = samples.length;
  const d = closed ? wrap(s, length) : clamp(s, 0, length);
  const f = d / step;
  const i = Math.min(Math.floor(f), closed ? n - 1 : n - 2);
  const t = f - i;
  const a = samples[i];
  const b = samples[closed ? (i + 1) % n : i + 1];
  out.x = a.x + (b.x - a.x) * t;
  out.z = a.z + (b.z - a.z) * t;
  out.tx = a.tx;
  out.tz = a.tz;
  out.nx = a.nx;
  out.nz = a.nz;
  out.index = i;
  out.s = d;
  return out;
}

const seg = { x: 0, z: 0, t: 0, d2: 0 };

/**
 * Find the nearest point on the path. With a hint index and window it only
 * searches nearby (fast and avoids snapping to another part of the track).
 */
export function projectOnPath(path, x, z, hint = -1, window = 0, out = {}) {
  const { samples, step, closed } = path;
  const n = samples.length;
  const lastSeg = closed ? n : n - 1;
  const local = hint >= 0 && window > 0 && window * 2 < lastSeg;
  const from = local ? hint - window : 0;
  const to = local ? hint + window : lastSeg - 1;
  let best = Infinity;
  for (let k = from; k <= to; k++) {
    const i = closed ? wrap(k, n) : clamp(k, 0, n - 2);
    const a = samples[i];
    const b = samples[(i + 1) % n];
    closestOnSegment(x, z, a.x, a.z, b.x, b.z, seg);
    if (seg.d2 < best) {
      best = seg.d2;
      out.index = i;
      out.s = (i + seg.t) * step;
      out.x = seg.x;
      out.z = seg.z;
      out.d2 = seg.d2;
      out.lateral = (x - seg.x) * a.nx + (z - seg.z) * a.nz;
    }
  }
  return out;
}
