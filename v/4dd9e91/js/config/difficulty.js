// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// How clever and fast the computer pigs are.
//   cpuSpeed     top-speed multiplier
//   feedError    how far off the perfect hunger level they feed (lower = better start)
//   itemSmart    chance they wait for a good moment to use an item
//   shortcut     chance they take a secret passage they reach
//   duelRead     chance they counter your favourite duel move
//   rubberBand   max speed help/handicap when far behind/ahead of you
export const DIFFICULTY = Object.freeze({
  easy: { label: 'Easy', cpuSpeed: 0.86, feedError: 25, itemSmart: 0.3, shortcut: 0, duelRead: 0, rubberBand: 0.04 },
  normal: { label: 'Normal', cpuSpeed: 0.94, feedError: 14, itemSmart: 0.6, shortcut: 0.2, duelRead: 0.25, rubberBand: 0.06 },
  hard: { label: 'Hard', cpuSpeed: 1.0, feedError: 6, itemSmart: 0.9, shortcut: 0.4, duelRead: 0.5, rubberBand: 0.08 },
});

export const getDifficulty = (id) => DIFFICULTY[id] || DIFFICULTY.normal;
