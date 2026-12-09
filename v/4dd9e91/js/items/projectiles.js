// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// Things racers throw or drop. Shots fly down the track at their lane:
//   corn   — a cob, one big hit
//   kernel — Corn Gatling spray, many small hits
//   homing — a truffle that drifts toward the pig ahead
// Mud pies sit still behind you.
import { isUntouchable } from '../config/items.js';
import { TUNING } from '../config/tuning.js';
import { emit } from '../core/events.js';
import { addEffect } from '../racers/effects.js';
import { clamp, dist2 } from '../shared/math.js';
import { trackPointAt } from '../world/track.js';

const I = TUNING.items;
const HIT_R2 = (TUNING.racer.radius + 0.8) ** 2;
export const SHOT_KINDS = Object.freeze(Object.keys(I.shots));
const point = {};

const lateralOf = (race, x, z, s) => {
  trackPointAt(race.track, s, point);
  return (x - point.x) * point.nx + (z - point.z) * point.nz;
};

/** Launch a shot of `kind` from in front of the racer. */
export function fireShot(race, racer, kind) {
  const spec = I.shots[kind];
  let lateral = lateralOf(race, racer.x, racer.z, racer.lastS);
  if (spec.spread) lateral += race.rng.range(-1, 1) * spec.spread * race.track.halfWidth;
  const target = kind === 'homing' ? pigAhead(race, racer) : null;
  race.projectiles.push({
    kind, owner: racer.id, target: target ? target.id : -1,
    s: racer.lastS + 3, lateral, x: racer.x, z: racer.z, life: spec.life,
  });
}

/** The closest pig ahead on the track (or null if you're leading). */
function pigAhead(race, racer) {
  let best = null;
  for (const o of race.racers) {
    const ahead = o.progress - racer.progress;
    if (o !== racer && !o.finished && ahead > 0 && (!best || ahead < best.progress - racer.progress)) best = o;
  }
  return best;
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

/** Shots follow the track at their lane and hit the first pig they touch. */
export function updateProjectiles(race, dt) {
  const list = race.projectiles;
  for (let i = list.length - 1; i >= 0; i--) {
    const p = list[i];
    const spec = I.shots[p.kind];
    p.life -= dt;
    p.s += spec.speed * dt;
    if (p.target >= 0) {
      const t = race.racers[p.target];
      const want = lateralOf(race, t.x, t.z, p.s);
      p.lateral += clamp(want - p.lateral, -spec.steer * dt, spec.steer * dt);
    }
    trackPointAt(race.track, p.s, point);
    p.x = point.x + point.nx * p.lateral;
    p.z = point.z + point.nz * p.lateral;
    const victim = race.racers.find((r) => r.id !== p.owner && !isUntouchable(r) && dist2(r.x, r.z, p.x, p.z) < HIT_R2);
    if (victim) {
      const hit = addEffect(victim, 'spin', spec.spin);
      emit(race, hit ? 'cornHit' : 'blocked', { racer: victim.id, by: p.owner, x: p.x, z: p.z, shot: p.kind });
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
      (r) => (r.id !== pie.owner || pie.grace <= 0) && !isUntouchable(r) && dist2(r.x, r.z, pie.x, pie.z) < r2,
    );
    if (victim) {
      const hit = addEffect(victim, 'slow', I.pieSlowTime);
      emit(race, hit ? 'splat' : 'blocked', { racer: victim.id, x: pie.x, z: pie.z });
    }
    if (victim || pie.life <= 0) list.splice(i, 1);
  }
}

/** While a pig's Corn Gatling runs, it spits a kernel every few hundredths of a second. */
export function updateGatling(race, racer, dt) {
  if (!racer.effects.gatling) return;
  racer.gatlingTimer = (racer.gatlingTimer || 0) - dt;
  if (racer.gatlingTimer > 0) return;
  racer.gatlingTimer = I.kernelEvery;
  fireShot(race, racer, 'kernel');
  emit(race, 'kernel', { racer: racer.id });
}
