// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// Computer pig brain. Produces the same input a human would
// ({throttle, steer, useItem, useSkill}), so CPUs play by exactly the same rules.
import { TUNING } from '../config/tuning.js';
import { clamp, headingOf, loopDelta, wrapAngle } from '../shared/math.js';
import { isHelpfulHazard } from '../world/hazards.js';
import { pathPointAt, projectOnPath } from '../world/path.js';
import { EFFECTS } from '../config/items.js';
import { effectModifiers } from './effects.js';
import { skillOf } from './skills.js';

const H = TUNING.hunger;
const target = {};
const onPath = {};
const mods = {};

export function cpuInput(race, r, dt) {
  const ai = r.ai;
  const track = race.track;
  ai.speedMul = r.human ? 1 : race.diff.cpuSpeed * rubberBand(race, r);

  ai.laneTimer -= dt;
  if (ai.laneTimer <= 0) {
    ai.lane = race.rng.range(-0.45, 0.45) * track.halfWidth;
    ai.laneTimer = race.rng.range(2, 5);
  }

  chooseRoute(race, r);
  const look = 9 + Math.abs(r.speed) * 0.45;
  aimPoint(race, r, look);

  const err = wrapAngle(headingOf(target.x - r.x, target.z - r.z) - r.heading);
  let steer = clamp(err * 2.5, -1, 1);
  let throttle = Math.abs(err) > 0.7 && r.speed > 14 ? 0.4 : 1;

  // Stuck against a wall? Back up for a moment with the wheel turned the other way.
  if (ai.reverseTime > 0) {
    ai.reverseTime -= dt;
    throttle = -1;
    steer = -steer;
  } else if (race.phase === 'racing' && Math.abs(r.speed) < 2 && !effectModifiers(r, mods).noControl) {
    ai.stuckTime += dt;
    if (ai.stuckTime > 1.2) {
      ai.reverseTime = 0.9;
      ai.stuckTime = 0;
    }
  } else ai.stuckTime = 0;

  return { throttle, steer, useItem: wantsToUseItem(race, r, err, dt), useSkill: wantsSkill(race, r, err, dt) };
}

/** Where to drive: along a secret passage, or the main road in a chosen lane. */
function aimPoint(race, r, look) {
  const track = race.track;
  const ai = r.ai;
  if (ai.route >= 0) {
    const sc = track.shortcuts[ai.route];
    projectOnPath(sc.path, r.x, r.z, -1, 0, onPath);
    if (onPath.s < sc.path.length - 4) {
      pathPointAt(sc.path, onPath.s + look, target);
      return;
    }
    ai.route = -1;
  }
  const lateral = desiredLateral(race, r);
  pathPointAt(track.main, r.lastS + look, target);
  target.x += target.nx * lateral;
  target.z += target.nz * lateral;
}

/** Pick a lane: go for food when hungry, a box when empty-handed, dodge hazards. */
function desiredLateral(race, r) {
  const track = race.track;
  const L = track.length;
  const wantFood = r.energy < 70;
  const wantBox = !r.item;
  let lateral = r.ai.lane;
  let bestAhead = Infinity;
  for (const p of race.pickups) {
    if (!p.active || (p.kind === 'food' ? !wantFood : !wantBox)) continue;
    const ahead = loopDelta(r.lastS, p.s, L);
    if (ahead > 6 && ahead < 45 && ahead < bestAhead && Math.abs(p.lateral) < track.halfWidth) {
      bestAhead = ahead;
      lateral = p.lateral;
    }
  }
  for (const h of race.hazards) {
    if (isHelpfulHazard(h.type) || (h.type === 'slim' && r.energy > TUNING.hunger.heavyAbove - 5)) continue;
    const ahead = loopDelta(r.lastS, h.s, L);
    if (ahead > 0 && ahead < 35 && Math.abs(lateral - h.lateral) < h.r + 2) {
      lateral = h.lateral + (lateral >= h.lateral ? 1 : -1) * (h.r + 2.5);
    }
  }
  return clamp(lateral, -track.halfWidth + 2, track.halfWidth - 2);
}

/** Maybe take a secret passage (once per passage per lap). */
function chooseRoute(race, r) {
  const ai = r.ai;
  if (ai.route >= 0 || r.human) return;
  for (const sc of race.track.shortcuts) {
    const ahead = loopDelta(r.lastS, sc.s0, race.track.length);
    if (ahead > 3 && ahead < 30 && ai.routeLap[sc.index] !== r.lapsDone) {
      ai.routeLap[sc.index] = r.lapsDone;
      if (race.rng.chance(race.diff.shortcut)) ai.route = sc.index;
    }
  }
}

/** Small speed help when far behind the human, small handicap when far ahead. */
function rubberBand(race, r) {
  let lead = -Infinity;
  for (const o of race.racers) if (o.human) lead = Math.max(lead, o.progress);
  if (lead === -Infinity) return 1;
  return 1 + clamp((lead - r.progress) / 250, -1, 1) * race.diff.rubberBand;
}

/** Distance to the nearest other pig (optionally only ones ahead on the track). */
function nearestPig(race, r, aheadOnly = false) {
  let best = Infinity;
  for (const o of race.racers) {
    if (o === r || (aheadOnly && o.progress <= r.progress)) continue;
    best = Math.min(best, Math.hypot(o.x - r.x, o.z - r.z));
  }
  return best;
}

const hasNegative = (r) => Object.keys(r.effects).some((id) => EFFECTS[id].negative);

/** Skills: each pig uses its own at a sensible moment (clever CPUs react faster). */
function wantsSkill(race, r, steerErr, dt) {
  if (r.skillCd > 0 || race.phase !== 'racing') return false;
  if (!race.rng.chance(race.diff.itemSmart * dt * 3)) return false;
  switch (skillOf(r).id) {
    case 'pep': return hasNegative(r) || Math.abs(steerErr) < 0.1;
    case 'slam': return nearestPig(race, r, true) < 10;
    case 'hop': return nearestPig(race, r) < 6 || race.projectiles.some((p) => p.owner !== r.id && Math.hypot(p.x - r.x, p.z - r.z) < 14);
    case 'gobble': return r.energy < H.perfectMin - 12 || r.energy > H.perfectMax + 12;
    case 'lucky': return !r.item;
    case 'blaze': return hasNegative(r) || !!(r.effects.mudded || r.effects.sticky) || Math.abs(steerErr) < 0.1;
    case 'magnet': return r.energy < H.perfectMin && race.pickups.some((p) => p.kind === 'food' && p.active && Math.hypot(p.x - r.x, p.z - r.z) < 30);
    case 'trick': return race.racers.some((o) => o !== r && o.progress > r.progress && o.progress - r.progress < 40);
    case 'bubble': return !r.effects.shield && (nearestPig(race, r) < 10 || race.projectiles.some((p) => p.owner !== r.id && Math.hypot(p.x - r.x, p.z - r.z) < 20));
    default: return Math.abs(steerErr) < 0.15; // jet
  }
}

function wantsToUseItem(race, r, steerErr, dt) {
  if (!r.item) return false;
  r.ai.itemTimer -= dt;
  if (r.ai.itemTimer > 0) return false;
  if (r.ai.itemTimer < -6) return true; // waited long enough: just use it
  if (!race.rng.chance(race.diff.itemSmart * dt * 4)) return false;
  const near = (minAhead, maxAhead) =>
    race.racers.some((o) => o !== r && o.progress - r.progress > minAhead && o.progress - r.progress < maxAhead);
  switch (r.item) {
    case 'snack': return r.energy < H.weakBelow + 10;
    case 'mud': return near(-25, -3);
    case 'corn': case 'gatling': return near(5, 60);
    case 'homing': return near(8, 150);
    case 'megafart': return near(-25, -2) || Math.abs(steerErr) < 0.1;
    case 'thunder': return nearestPig(race, r) < 18;
    case 'ghost': return hasNegative(r) || nearestPig(race, r) < 8;
    case 'stink': return r.rank > 1;
    case 'turbo': return Math.abs(steerErr) < 0.15;
    default: return true; // shield
  }
}

/** During the feeding frenzy CPUs fill up toward their (imperfect) target. */
export function cpuFeedTarget(race) {
  const ideal = (H.perfectMin + H.perfectMax) / 2;
  const err = race.diff.feedError;
  return clamp(ideal + race.rng.range(-err, err), 10, H.max);
}
