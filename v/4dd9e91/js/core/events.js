// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// The simulation reports what happened (farts, pickups, duels...) as events.
// The renderer, HUD and sound read them each frame, then clear the list.
const MAX_EVENTS = 256;

export function emit(race, type, data = {}) {
  if (race.events.length >= MAX_EVENTS) race.events.shift();
  race.events.push({ type, ...data });
}

export function drainEvents(race) {
  const list = race.events;
  race.events = [];
  return list;
}
