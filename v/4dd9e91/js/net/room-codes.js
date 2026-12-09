// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// Room codes and the PeerJS ids made from them.
// Codes are 5 characters with no look-alikes (no 0/O, no 1/I), e.g. "K7QX2".
export const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const CODE_LENGTH = 5;
export const QUICK_ARENAS = 5;
const PREFIX = 'derbypig-v1';
const CODE_RE = new RegExp(`^[${CODE_ALPHABET}]{${CODE_LENGTH}}$`);

/** Crypto-strength random integer in [0, n). */
export function secureInt(n) {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return buf[0] % n;
}

export function makeCode(randInt = secureInt) {
  let code = '';
  for (let i = 0; i < CODE_LENGTH; i++) code += CODE_ALPHABET[randInt(CODE_ALPHABET.length)];
  return code;
}

/** Tidy what someone typed ("k7qx2 " → "K7QX2"); null if it can't be a code. */
export function normalizeCode(raw) {
  const code = String(raw ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  return CODE_RE.test(code) ? code : null;
}

/** Room keys: 'room-K7QX2' (private) or 'arena-3' (quick play). */
export const roomKey = (code) => `room-${code}`;
export const arenaKey = (n) => `arena-${n}`;
export const isQuickKey = (key) => key.startsWith('arena-');
export const codeOfKey = (key) => (isQuickKey(key) ? null : key.slice(5));

/** The host's PeerJS id. A new host after a migration adds a generation number. */
export const hostPeerId = (key, gen = 0) => `${PREFIX}-${key}${gen ? `-${gen}` : ''}`;

/** Guests get a random throwaway id, so nothing about them is in it. */
export function guestPeerId(randInt = secureInt) {
  let id = '';
  for (let i = 0; i < 14; i++) id += 'abcdefghijkmnpqrstuvwxyz23456789'[randInt(32)];
  return `${PREFIX}-p-${id}`;
}
