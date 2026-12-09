// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// Food (refuels energy) and mystery boxes along the track.
// Mystery boxes sit in fixed rows. Food lands at random spots: once eaten,
// a new piece is picked a spot, its shadow appears, then it drops from the sky.
import { createRng } from '../core/rng.js';
import { FOODS } from '../config/food.js';
import { TUNING } from '../config/tuning.js';
import { emit } from '../core/events.js';
import { feed } from '../racers/hunger.js';
import { dist2 } from '../shared/math.js';
import { onFoodEaten, openMysteryBox } from '../items/item-system.js';
import { pathPointAt } from './path.js';
import { trackPointAt } from './track.js';

const I = TUNING.items;
const BOX_LANES = [-0.6, -0.2, 0.2, 0.6];

function makePickup(kind, type, track, s, lateralFrac, p = trackPointAt(track, s)) {
  const lateral = lateralFrac * track.halfWidth;
  return {
    kind, type, s, lateral,
    x: p.x + p.nx * lateral,
    z: p.z + p.nz * lateral,
    active: true,
    timer: 0,
  };
}

/** Move a roaming food to a fresh random spot on the road. */
export function placeFood(p, track, rng) {
  const s = rng.range(0, track.length);
  const lateral = rng.range(-1, 1) * I.foodSpread * track.halfWidth;
  const at = trackPointAt(track, s);
  Object.assign(p, { s, lateral, x: at.x + at.nx * lateral, z: at.z + at.nz * lateral });
}

export function createPickups(map, track, rng = createRng(1)) {
  const L = track.length;
  const { small, big } = map.foodKinds;
  const list = [];
  const roaming = (type) => {
    const p = { ...makePickup('food', type, track, 0, 0), roam: true, dropping: false };
    placeFood(p, track, rng);
    list.push(p);
  };
  for (let i = 0; i < map.food.length * I.foodPerSpot; i++) roaming(small);
  for (let i = 0; i < map.bigFood.length; i++) roaming(big);
  for (const t of map.boxes) for (const lane of BOX_LANES) list.push(makePickup('box', 'mystery', track, t * L, lane));

  // Secret passages reward explorers with a feast and a mystery box.
  for (const sc of track.shortcuts) {
    const len = sc.path.length;
    const pFood = pathPointAt(sc.path, len * 0.4);
    const pBox = pathPointAt(sc.path, len * 0.65);
    list.push({ ...makePickup('food', big, track, sc.s0, 0, pFood), s: sc.s0 + sc.span * 0.4, lateral: 0 });
    list.push({ ...makePickup('box', 'mystery', track, sc.s0, 0, pBox), s: sc.s0 + sc.span * 0.65, lateral: 0 });
  }
  return list;
}

/** A pig eats a snack: energy, event, corn gatling, and the next one lands elsewhere. */
export function eatFood(race, r, p) {
  feed(r, FOODS[p.type].value);
  emit(race, 'eat', { racer: r.id, food: p.type, x: p.x, z: p.z });
  onFoodEaten(race, r, p.type);
  p.active = false;
  p.timer = race.rng.range(I.foodRespawn.min, I.foodRespawn.max);
  if (p.roam) placeFood(p, race.track, race.rng);
}

export function updatePickups(race, dt) {
  const reach2 = (TUNING.racer.radius + I.pickupRadius) ** 2;
  for (const p of race.pickups) {
    if (!p.active) {
      p.timer -= dt;
      p.dropping = !!p.roam && p.timer <= I.foodDropTime;
      if (p.timer <= 0) {
        p.active = true;
        p.dropping = false;
      }
      continue;
    }
    for (const r of race.racers) {
      if (dist2(r.x, r.z, p.x, p.z) > reach2) continue;
      if (p.kind === 'food') {
        eatFood(race, r, p);
        break;
      } else {
        if (r.item) continue; // already holding something: pass through
        openMysteryBox(race, r);
        emit(race, 'box', { racer: r.id, x: p.x, z: p.z });
        p.timer = I.boxRespawn;
      }
      p.active = false;
      break;
    }
  }
}
