// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// The race: create one, then call stepRace() with everyone's input every tick.
// Pure logic, no graphics: the same code runs in tests, the browser and
// (later) on the online host.
import { getDifficulty } from '../config/difficulty.js';
import { PIGS, getPig } from '../config/pigs.js';
import { SKATES, getSkates } from '../config/skates.js';
import { TUNING } from '../config/tuning.js';
import { stepDuel } from '../combat/duel.js';
import { getMap } from '../maps/index.js';
import { cpuFeedTarget } from '../racers/ai.js';
import { createRacer } from '../racers/racer.js';
import { createHazards } from '../world/hazards.js';
import { createMovers } from '../world/movers.js';
import { createPickups } from '../world/pickups.js';
import { buildTrack, trackPointAt } from '../world/track.js';
import { stepRacing } from './racing-phase.js';
import { createRng } from './rng.js';
import { stepCountdown, stepFeeding } from './start-phase.js';

/**
 * entrants: the humans, e.g. [{ pigId: 'rosie', skatesId: 'quad', name: 'You' }].
 * Computer pigs fill the remaining spots.
 */
export function createRace({ mapId, length = 'medium', difficulty = 'normal', seed = 1, entrants = [], laps = TUNING.laps }) {
  const map = getMap(mapId, length, difficulty);
  const track = buildTrack(map);
  const rng = createRng(seed);

  const humans = entrants.slice(0, TUNING.racerCount);
  const taken = new Set(humans.map((e) => e.pigId));
  const cpus = PIGS.filter((p) => !taken.has(p.id))
    .slice(0, TUNING.racerCount - humans.length)
    .map((p) => ({ pigId: p.id, skatesId: rng.pick(SKATES).id }));

  const racers = [...humans.map((e) => ({ ...e, human: true })), ...cpus].map((e, id) =>
    createRacer({ id, pig: getPig(e.pigId), skates: getSkates(e.skatesId), human: !!e.human, name: e.name }),
  );

  const race = {
    map, track, rng, laps,
    difficulty, diff: getDifficulty(difficulty),
    racers,
    standings: [...racers],
    pickups: createPickups(map, track, rng),
    hazards: createHazards(map, track),
    movers: createMovers(map, track),
    projectiles: [],
    pies: [],
    phase: 'feeding',
    phaseTime: 0,
    time: 0,
    raceTime: 0,
    duel: null,
    duelHistory: {},
    results: null,
    events: [],
  };

  placeOnGrid(race);
  for (const r of racers) if (!r.human) r.ai.feedTarget = cpuFeedTarget(race);
  return race;
}

/** Two columns behind the start line; humans start at the back. */
function placeOnGrid(race) {
  const { track } = race;
  const order = [...race.racers].sort((a, b) => a.human - b.human);
  order.forEach((r, i) => {
    const s = track.length - 8 - Math.floor(i / 2) * 7;
    const p = trackPointAt(track, s);
    const lateral = (i % 2 ? -0.35 : 0.35) * track.halfWidth;
    r.x = p.x + p.nx * lateral;
    r.z = p.z + p.nz * lateral;
    r.heading = Math.atan2(p.tx, p.tz);
    r.lastS = s;
    r.progress = s - track.length;
    r.trackIndex = p.index;
    r.rank = i + 1;
  });
}

/**
 * Advance the race by dt seconds.
 * inputs: { [racerId]: { throttle, steer, useItem, feedPresses, duelChoice } }
 */
export function stepRace(race, inputs, dt) {
  race.time += dt;
  race.phaseTime += dt;
  switch (race.phase) {
    case 'feeding': stepFeeding(race, inputs); break;
    case 'countdown': stepCountdown(race, dt); break;
    case 'duel': stepDuel(race, inputs, dt); break;
    default: stepRacing(race, inputs, dt); // 'racing' and 'finished' (victory lap)
  }
}
