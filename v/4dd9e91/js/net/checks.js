// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// Checks for untrusted network data. Every message is size-checked before
// parsing, then rebuilt field by field: nothing from the network is used as-is.
import { clamp } from '../shared/math.js';

/** Parse a JSON object (not array) no longer than maxChars; null if anything is off. */
export function parseObject(text, maxChars) {
  if (typeof text !== 'string' || text.length > maxChars) return null;
  try {
    const v = JSON.parse(text);
    return v && typeof v === 'object' && !Array.isArray(v) ? v : null;
  } catch {
    return null;
  }
}

/** A finite number, clamped into range; otherwise the fallback. */
export const num = (v, lo, hi, fallback = null) =>
  typeof v === 'number' && Number.isFinite(v) ? clamp(v, lo, hi) : fallback;

/** A whole number inside the range; otherwise the fallback. */
export const int = (v, lo, hi, fallback = null) => (Number.isInteger(v) && v >= lo && v <= hi ? v : fallback);

/** One of an allow-list; otherwise the fallback. */
export const oneOf = (v, list, fallback = null) => (typeof v === 'string' && list.includes(v) ? v : fallback);

/** Each item checked by fn; null if not an array, too long, or any item fails. */
export function listOf(v, max, fn) {
  if (!Array.isArray(v) || v.length > max) return null;
  const out = [];
  for (const item of v) {
    const ok = fn(item);
    if (ok == null) return null;
    out.push(ok);
  }
  return out;
}

/** A plain object whose keys come from an allow-list and values pass fn. */
export function mapOf(v, keys, fn, maxKeys = keys.length) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  const out = {};
  let n = 0;
  for (const key of keys) {
    if (!Object.prototype.hasOwnProperty.call(v, key)) continue;
    const ok = fn(v[key]);
    if (ok == null || ++n > maxKeys) return null;
    out[key] = ok;
  }
  return out;
}

/** Token bucket: allow `perSec` messages a second with bursts up to `burst`. */
export function createRateLimit(perSec, burst) {
  let tokens = burst;
  let last = null;
  return (nowMs) => {
    if (last !== null) tokens = Math.min(burst, tokens + ((nowMs - last) / 1000) * perSec);
    last = nowMs;
    if (tokens < 1) return false;
    tokens -= 1;
    return true;
  };
}
