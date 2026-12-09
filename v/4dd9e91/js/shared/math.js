// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// Small math helpers used everywhere (simulation, AI, rendering).
export const TAU = Math.PI * 2;

export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a, b, t) => a + (b - a) * t;

/** Move v toward target by at most step. */
export const approach = (v, target, step) =>
  v < target ? Math.min(v + step, target) : Math.max(v - step, target);

/** Wrap an angle into [-PI, PI). */
export function wrapAngle(a) {
  a = (a + Math.PI) % TAU;
  return (a < 0 ? a + TAU : a) - Math.PI;
}

/** Wrap a value into [0, len). */
export const wrap = (v, len) => ((v % len) + len) % len;

/** Shortest signed distance from a to b on a loop of length len. */
export function loopDelta(a, b, len) {
  const d = wrap(b - a, len);
  return d > len / 2 ? d - len : d;
}

export const dist2 = (ax, az, bx, bz) => (bx - ax) ** 2 + (bz - az) ** 2;

/** Closest point on segment a-b to point p. Writes into `out` to avoid garbage. */
export function closestOnSegment(px, pz, ax, az, bx, bz, out) {
  const dx = bx - ax;
  const dz = bz - az;
  const len2 = dx * dx + dz * dz;
  const t = len2 > 0 ? clamp(((px - ax) * dx + (pz - az) * dz) / len2, 0, 1) : 0;
  out.x = ax + dx * t;
  out.z = az + dz * t;
  out.t = t;
  out.d2 = dist2(px, pz, out.x, out.z);
  return out;
}

/** Heading convention: 0 faces +z, positive angles turn toward +x. */
export const headingOf = (dx, dz) => Math.atan2(dx, dz);

export const isFiniteNumber = (v) => typeof v === 'number' && Number.isFinite(v);
