// Things racers throw or drop: corn cobs fly down the track, mud pies sit still.
import { TUNING } from '../config/tuning.js';
import { emit } from '../core/events.js';
import { addEffect } from '../racers/effects.js';
import { dist2 } from '../shared/math.js';
import { trackPointAt } from '../world/track.js';

const I = TUNING.items;
const HIT_R2 = (TUNING.racer.radius + 0.8) ** 2;
const point = {};

export function fireCorn(race, racer) {
  trackPointAt(race.track, racer.lastS, point);
  const lateral = (racer.x - point.x) * point.nx + (racer.z - point.z) * point.nz;
  race.projectiles.push({
    owner: racer.id,
    s: racer.lastS + 3,
    lateral,
    x: racer.x,
    z: racer.z,
    life: I.cornLife,
  });
}

export function dropPie(race, racer) {
  race.pies.push({
    owner: racer.id,
    x: racer.x - Math.sin(racer.heading) * 3.5,
    z: racer.z - Math.cos(racer.heading) * 3.5,
    life: I.pieLife,
    grace: 1,
  });
}

/** Corn cobs follow the track at their lane and hit the first pig they touch. */
export function updateProjectiles(race, dt) {
  const list = race.projectiles;
  for (let i = list.length - 1; i >= 0; i--) {
    const p = list[i];
    p.life -= dt;
    p.s += I.cornSpeed * dt;
    trackPointAt(race.track, p.s, point);
    p.x = point.x + point.nx * p.lateral;
    p.z = point.z + point.nz * p.lateral;
    const victim = race.racers.find((r) => r.id !== p.owner && dist2(r.x, r.z, p.x, p.z) < HIT_R2);
    if (victim) {
      const hit = addEffect(victim, 'spin', I.cornHitTime);
      emit(race, hit ? 'cornHit' : 'blocked', { racer: victim.id, by: p.owner, x: p.x, z: p.z });
    }
    if (victim || p.life <= 0) list.splice(i, 1);
  }
}

/** Mud pies slow the first pig that skates through them (owner is safe at first). */
export function updatePies(race, dt) {
  const list = race.pies;
  const r2 = (I.pieRadius + TUNING.racer.radius) ** 2;
  for (let i = list.length - 1; i >= 0; i--) {
    const pie = list[i];
    pie.life -= dt;
    pie.grace -= dt;
    const victim = race.racers.find(
      (r) => (r.id !== pie.owner || pie.grace <= 0) && dist2(r.x, r.z, pie.x, pie.z) < r2,
    );
    if (victim) {
      const hit = addEffect(victim, 'slow', I.pieSlowTime);
      emit(race, hit ? 'splat' : 'blocked', { racer: victim.id, x: pie.x, z: pie.z });
    }
    if (victim || pie.life <= 0) list.splice(i, 1);
  }
}
