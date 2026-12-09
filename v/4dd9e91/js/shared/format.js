// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// Text formatting helpers for the HUD and results.

/** 83.456 → "1:23.45" */
export function formatTime(seconds) {
  if (seconds == null || !Number.isFinite(seconds)) return '--:--';
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(2).padStart(5, '0')}`;
}

/** 1 → "1st", 2 → "2nd" ... */
export function ordinal(n) {
  const suffix = { 1: 'st', 2: 'nd', 3: 'rd' }[n] || 'th';
  return `${n}${suffix}`;
}
