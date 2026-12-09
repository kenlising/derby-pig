// One step of the race itself: drive, eat, hit, duel, count laps.
import { TUNING } from '../config/tuning.js';
import { handleCollisions } from '../combat/collisions.js';
import { updatePies, updateProjectiles } from '../items/projectiles.js';
import { useItem } from '../items/item-system.js';
import { cpuInput } from '../racers/ai.js';
import { tickEffects } from '../racers/effects.js';
import { drainEnergy } from '../racers/hunger.js';
import { stepRacerPhysics } from '../racers/physics.js';
import { followRemote } from '../racers/remote.js';
import { updateProgress, updateStandings } from '../racers/progress.js';
import { isHumanControlled } from '../racers/racer.js';
import { updateHazards } from '../world/hazards.js';
import { updatePickups } from '../world/pickups.js';
import { emit } from './events.js';

const NO_INPUT = Object.freeze({ throttle: 0, steer: 0, useItem: false });

export function stepRacing(race, inputs, dt) {
  const live = race.phase === 'racing';
  if (live) race.raceTime += dt;

  for (const r of race.racers) {
    const input = isHumanControlled(r) ? inputs[r.id] || NO_INPUT : cpuInput(race, r, dt);
    tickEffects(r, dt);
    r.duelCooldown = Math.max(0, r.duelCooldown - dt);
    if (input.useItem && r.item) useItem(race, r);
    // Online guests move their own pig; the host only checks the report.
    const s = r.remote && isHumanControlled(r) ? followRemote(race, r, dt) : stepRacerPhysics(race, r, input, dt);
    drainEnergy(r, dt);
    updateProgress(race, r, s);
  }

  updatePickups(race, dt);
  updateHazards(race);
  updateProjectiles(race, dt);
  updatePies(race, dt);
  handleCollisions(race);
  updateStandings(race);
  if (live) checkRaceOver(race);
}

/** The race ends when every human finishes (or everyone, in CPU-only races). */
function checkRaceOver(race) {
  const humans = race.racers.filter((r) => r.human);
  const pool = humans.length ? humans : race.racers;
  const timeUp = race.raceTime >= TUNING.raceTimeLimit;
  if (!timeUp && !pool.every((r) => r.finished)) return;
  race.results = race.standings.map((r) => ({
    id: r.id, name: r.name, pigId: r.pigId, human: r.human, rank: r.rank,
    finished: r.finished, time: r.finished ? r.finishTime : null,
    bestLap: r.lapTimes.length ? Math.min(...r.lapTimes) : null,
  }));
  for (const r of humans) r.autopilot = true; // victory lap
  race.phase = 'finished';
  race.phaseTime = 0;
  emit(race, 'raceOver', {});
}
