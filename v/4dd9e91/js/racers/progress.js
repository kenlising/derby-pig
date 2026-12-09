// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// Lap counting, finishing and race standings.
import { emit } from '../core/events.js';
import { loopDelta } from '../shared/math.js';

export function updateProgress(race, racer, s) {
  const L = race.track.length;
  racer.progress += loopDelta(racer.lastS, s, L);
  racer.lastS = s;

  if (racer.shortcut >= 0 && !racer.secretsFound.includes(racer.shortcut)) {
    racer.secretsFound.push(racer.shortcut);
    emit(race, 'secret', { racer: racer.id, shortcut: racer.shortcut });
  }

  const laps = Math.floor(racer.progress / L);
  if (laps <= racer.lapsDone || racer.finished) return;
  racer.lapsDone = laps;
  racer.lapTimes.push(race.raceTime - racer.lapStartTime);
  racer.lapStartTime = race.raceTime;
  if (laps >= race.laps) {
    racer.finished = true;
    racer.finishTime = race.raceTime;
    emit(race, 'finish', { racer: racer.id });
  } else {
    emit(race, 'lap', { racer: racer.id, lap: laps + 1 });
  }
}

const byPosition = (a, b) => {
  if (a.finished !== b.finished) return a.finished ? -1 : 1;
  if (a.finished) return a.finishTime - b.finishTime;
  return b.progress - a.progress;
};

export function updateStandings(race) {
  race.standings.sort(byPosition);
  race.standings.forEach((r, i) => { r.rank = i + 1; });
}

/** 0 for the leader, 1 for last place. */
export const rank01 = (race, racer) => (racer.rank - 1) / Math.max(1, race.racers.length - 1);

/** The lap a racer is currently on (1-based, capped at the race length). */
export const currentLap = (race, racer) => Math.min(race.laps, Math.max(1, racer.lapsDone + 1));
