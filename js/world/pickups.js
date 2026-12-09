// Food (refuels energy) and mystery boxes placed along the track.
import { FOODS } from '../config/food.js';
import { TUNING } from '../config/tuning.js';
import { emit } from '../core/events.js';
import { feed } from '../racers/hunger.js';
import { dist2 } from '../shared/math.js';
import { onFoodEaten, openMysteryBox } from '../items/item-system.js';
import { pathPointAt } from './path.js';
import { trackPointAt } from './track.js';

const I = TUNING.items;
const FOOD_LANES = [-0.55, 0, 0.55];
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

export function createPickups(map, track) {
  const L = track.length;
  const { small, big } = map.foodKinds;
  const list = [];
  for (const t of map.food) for (const lane of FOOD_LANES) list.push(makePickup('food', small, track, t * L, lane));
  for (const b of map.bigFood) list.push(makePickup('food', big, track, b.t * L, b.lat));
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

export function updatePickups(race, dt) {
  const reach2 = (TUNING.racer.radius + I.pickupRadius) ** 2;
  for (const p of race.pickups) {
    if (!p.active) {
      p.timer -= dt;
      if (p.timer <= 0) p.active = true;
      continue;
    }
    for (const r of race.racers) {
      if (dist2(r.x, r.z, p.x, p.z) > reach2) continue;
      if (p.kind === 'food') {
        feed(r, FOODS[p.type].value);
        emit(race, 'eat', { racer: r.id, food: p.type, x: p.x, z: p.z });
        onFoodEaten(race, r, p.type);
        p.timer = I.foodRespawn;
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
