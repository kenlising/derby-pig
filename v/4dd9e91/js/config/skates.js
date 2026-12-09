// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// Skate styles. Same idea as pigs: stat multipliers plus special perks.
export const SKATES = Object.freeze([
  { id: 'quad', name: 'Quad Rollers', desc: 'Classic four-wheelers. Balanced.', mods: {}, perks: {} },
  {
    id: 'inline', name: 'Inline Blades', desc: 'Higher top speed, wider turns.',
    mods: { maxSpeed: 1.07, turnRate: 0.9, accel: 0.95 }, perks: {},
  },
  {
    id: 'ice', name: 'Ice Skates', desc: 'Sharp turns and immune to ice.',
    mods: { turnRate: 1.15, accel: 0.94 }, perks: { iceImmune: true },
  },
  {
    id: 'rocket', name: 'Rocket Skates', desc: 'Huge acceleration, but burns energy faster.',
    mods: { accel: 1.22, maxSpeed: 1.03, drain: 1.3 }, perks: {},
  },
  {
    id: 'treads', name: 'Mud Treads', desc: 'Barely slowed by grass or mud. Lower top speed.',
    mods: { maxSpeed: 0.95 }, perks: { offroadImmune: true },
  },
]);

export const getSkates = (id) => SKATES.find((s) => s.id === id) || SKATES[0];
