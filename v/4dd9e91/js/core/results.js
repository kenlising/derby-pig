// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// Final standings. Computer pigs still on the track when the race ends get a
// realistic projected time (from their own pace so far), so every place has a
// time, like a real race. People who didn't finish (time limit) show DNF.

const MIN_PACE = 8; // units per second, in case a pig barely moved
const MIN_GAP = 0.25; // seconds between consecutive projected finishers

export function projectTime(race, r) {
  const total = race.laps * race.track.length;
  const pace = Math.max(MIN_PACE, r.progress / Math.max(1, race.raceTime));
  return race.raceTime + Math.max(0, total - r.progress) / pace;
}

export function buildResults(race) {
  let lastTime = 0;
  return race.standings.map((r) => {
    let time = null;
    if (r.finished) time = r.finishTime;
    else if (!r.human) time = Math.max(projectTime(race, r), lastTime + MIN_GAP + race.rng.range(0, 0.8));
    if (time != null) lastTime = time;
    return {
      id: r.id, name: r.name, pigId: r.pigId, human: r.human, rank: r.rank,
      finished: r.finished, projected: !r.finished && time != null, time,
      bestLap: r.lapTimes.length ? Math.min(...r.lapTimes) : null,
    };
  });
}
