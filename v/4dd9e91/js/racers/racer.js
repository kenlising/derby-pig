// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// A racer = one pig on one pair of skates. Plain data, so it is easy to test
// and easy to send over the network later.
import { TUNING } from '../config/tuning.js';

const R = TUNING.racer;

const BASE_STATS = Object.freeze({
  maxSpeed: R.maxSpeed,
  accel: R.accel,
  turnRate: R.turnRate,
  grip: R.grip,
  mass: 1,
  drain: 1,
  foodGain: 1,
  boostTime: 1,
});

const BASE_PERKS = Object.freeze({
  winsTies: false,
  debuffChanceMul: 1,
  fartMul: 1,
  iceImmune: false,
  offroadImmune: false,
});

/** Base stats × pig multipliers × skate multipliers. */
export function combineStats(pig, skates) {
  const stats = {};
  for (const key in BASE_STATS) {
    stats[key] = BASE_STATS[key] * (pig.mods[key] ?? 1) * (skates.mods[key] ?? 1);
  }
  return stats;
}

export const combinePerks = (pig, skates) => ({ ...BASE_PERKS, ...pig.perks, ...skates.perks });

export function createRacer({ id, pig, skates, human = false, name }) {
  return {
    id,
    name: name || pig.name,
    pigId: pig.id,
    skatesId: skates.id,
    human,
    autopilot: false,
    remote: null, // online: the guest's latest reported position (host side)
    stats: combineStats(pig, skates),
    perks: combinePerks(pig, skates),
    // Motion
    x: 0, z: 0, heading: 0, vx: 0, vz: 0, speed: 0,
    // Status
    energy: 0,
    effects: {},
    item: null,
    surface: 'road',
    shortcut: -1,
    duelCooldown: 0,
    skillCd: 0, // seconds until the pig's own skill is ready again
    bonkSafe: 0, // seconds before a moving obstacle can knock this pig again
    // Progress
    trackIndex: -1,
    lastS: 0,
    progress: 0,
    lapsDone: 0,
    lapStartTime: 0,
    lapTimes: [],
    finished: false,
    finishTime: 0,
    rank: 0,
    secretsFound: [],
    // Computer brain (also drives human pigs after they finish)
    ai: {
      speedMul: 1, lane: 0, laneTimer: 0, route: -1, routeLap: {},
      stuckTime: 0, reverseTime: 0, itemTimer: 0, feedTarget: 65,
    },
  };
}

/** Is a person steering this pig right now? */
export const isHumanControlled = (r) => r.human && !r.autopilot && !r.finished;
