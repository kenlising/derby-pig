// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// Player names: cleaned the same way everywhere (save file, lobby, network).
// Only letters, numbers, spaces, - and _ are kept, up to 12 characters.
export const NAME_MAX = 12;

export function cleanName(raw) {
  if (typeof raw !== 'string') return '';
  return raw
    .normalize('NFKC')
    .replace(/[^\p{L}\p{N} _-]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, NAME_MAX);
}

const ADJECTIVES = ['Speedy', 'Muddy', 'Rolling', 'Gassy', 'Lucky', 'Zippy', 'Hungry', 'Bouncy'];
const NOUNS = ['Pig', 'Hog', 'Piglet', 'Oinker', 'Snout', 'Trotter'];

/** A fun default name, so nobody needs to type their real one. */
export function randomName(rand = Math.random) {
  const pick = (list) => list[Math.floor(rand() * list.length)];
  return `${pick(ADJECTIVES)}${pick(NOUNS)}`.slice(0, NAME_MAX);
}

/** Light clean-up while someone is still typing (keeps spaces at the end). */
export const tidyTyping = (raw) => raw.replace(/[^\p{L}\p{N} _-]/gu, '').slice(0, NAME_MAX);
