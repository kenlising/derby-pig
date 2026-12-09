// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// Small colour helpers for 0xRRGGBB numbers.

/** Mix a colour toward white (t > 0) or black (t < 0). t runs from -1 to 1. */
export function shade(hex, t) {
  const target = t > 0 ? 255 : 0;
  const k = Math.abs(t);
  const ch = (shift) => {
    const c = (hex >> shift) & 0xff;
    return Math.round(c + (target - c) * k) << shift;
  };
  return ch(16) | ch(8) | ch(0);
}
