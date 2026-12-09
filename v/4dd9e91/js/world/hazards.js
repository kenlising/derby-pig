// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// Track hazards from the map: sticky patches, ice, boost pads, roll pads,
// spring pads and slimming platforms.
import { TUNING } from '../config/tuning.js';
import { emit } from '../core/events.js';
import { addEffect, forceEffect } from '../racers/effects.js';
import { dist2 } from '../shared/math.js';
import { trackPointAt } from './track.js';

export function createHazards(map, track) {
  return map.hazards.map((h) => {
    const p = trackPointAt(track, h.t * track.length);
    const lateral = h.lat * track.halfWidth;
    return { type: h.type, r: h.r, x: p.x + p.nx * lateral, z: p.z + p.nz * lateral, s: p.s, lateral };
  });
}

const slows = (effect, immuneTo) => (race, r) => !(immuneTo && r.perks[immuneTo]) && !r.effects.blaze && addEffect(r, effect, 0.25);

/** Apply an effect once per visit, announcing it with an event. */
const pad = (effect, event, seconds) => (race, r) => {
  if (!r.effects[effect]) emit(race, event, { racer: r.id });
  addEffect(r, effect, seconds * r.stats.boostTime);
};

// What each hazard does to a pig standing in it (refreshed every step).
export const HAZARD_EFFECTS = Object.freeze({
  mud: slows('mudded', 'offroadImmune'),
  sand: slows('mudded', 'offroadImmune'),
  syrup: slows('sticky'),
  slime: slows('sticky'),
  lava: slows('sticky'),
  ice: (race, r) => !r.perks.iceImmune && addEffect(r, 'icy', 0.5),
  pad: pad('boost', 'pad', 0.9),
  roll: pad('rolling', 'roll', TUNING.rollTime),
  // Boing! Up and over everything, landing with a little boost.
  // A quick workout: sheds energy once per visit (a heavy pig gets light again).
  slim: (race, r) => {
    if (r.effects.workout) return;
    forceEffect(r, 'workout', TUNING.slim.cooldown);
    r.energy = Math.max(0, r.energy - TUNING.slim.energy);
    emit(race, 'slim', { racer: r.id });
  },
  spring: (race, r) => {
    emit(race, 'spring', { racer: r.id });
    addEffect(r, 'hop', TUNING.spring.hop);
    addEffect(r, 'boost', TUNING.spring.boost * r.stats.boostTime);
  },
});

/** Pads help you; AI drives over them instead of around them. */
export const isHelpfulHazard = (type) => type === 'pad' || type === 'roll' || type === 'spring';

export function updateHazards(race) {
  for (const h of race.hazards) {
    const reach2 = h.r * h.r;
    for (const r of race.racers) {
      if (r.effects.hop) continue; // hopping over it
      if (dist2(r.x, r.z, h.x, h.z) < reach2) HAZARD_EFFECTS[h.type](race, r);
    }
  }
}
