// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// Collision duels: a rock-paper-scissors triangle.
//   Rush  beats Feint  → SLAM!    the loser spins out
//   Feint beats Block  → DODGED!  the winner slips past with a boost
//   Block beats Rush   → BLOCKED! the rusher bounces off, stunned
//   Same choice        → BONK!    both slow down (Truffle wins ties)
//   Rolling or charging pig vs a pig that is not → STEAMROLLED! (automatic)
import { isSteamroller } from '../config/items.js';
import { TUNING } from '../config/tuning.js';
import { emit } from '../core/events.js';
import { addEffect, forceEffect } from '../racers/effects.js';
import { isHumanControlled } from '../racers/racer.js';

const D = TUNING.duel;

export const CHOICES = Object.freeze(['feint', 'block', 'rush']);
export const BEATS = Object.freeze({ rush: 'feint', feint: 'block', block: 'rush' });
export const COUNTER = Object.freeze({ feint: 'rush', block: 'feint', rush: 'block' });
const OUTCOME_BY_WINNING_MOVE = Object.freeze({ rush: 'slam', block: 'blocked', feint: 'dodged' });

export const isChoice = (c) => CHOICES.includes(c);

/** 'a', 'b' or 'tie'. */
export function duelWinner(choiceA, choiceB) {
  if (choiceA === choiceB) return 'tie';
  return BEATS[choiceA] === choiceB ? 'a' : 'b';
}

/** A rolling (roll pad) or charging (Body Slam) pig automatically beats one that isn't. */
export const isAutoDuel = (a, b) => isSteamroller(a) !== isSteamroller(b);

/**
 * Speed kept after a duel, by result. Shared with online players, whose
 * own browser moves their pig and must apply the same knock-back.
 */
export function duelSpeedKept(result, role) {
  if (result === 'bonk') return 0.6;
  if (role !== 'loser') return 1;
  if (result === 'steamroll') return 0.4;
  if (result === 'blocked' || result === 'shielded') return 0.3;
  return 1;
}

/** Work out who wins (rolling, shields and tie perks included) and apply the result. */
export function resolveDuel(race, a, b, choiceA, choiceB) {
  let winner = null;
  let loser = null;
  let type;

  const shieldA = !!a.effects.shield;
  const shieldB = !!b.effects.shield;
  if (isAutoDuel(a, b)) {
    [winner, loser] = isSteamroller(a) ? [a, b] : [b, a];
    type = 'steamroll';
  } else if (shieldA !== shieldB) {
    [winner, loser] = shieldA ? [a, b] : [b, a];
    delete winner.effects.shield;
    type = 'shielded';
  } else {
    const w = duelWinner(choiceA, choiceB);
    if (w === 'tie' && a.perks.winsTies !== b.perks.winsTies) {
      [winner, loser] = a.perks.winsTies ? [a, b] : [b, a];
      type = 'slam';
    } else if (w === 'tie') {
      type = 'bonk';
    } else {
      [winner, loser] = w === 'a' ? [a, b] : [b, a];
      type = OUTCOME_BY_WINNING_MOVE[w === 'a' ? choiceA : choiceB];
    }
  }

  applyOutcome(type, winner, loser, a, b);
  return { result: type, winner: winner ? winner.id : -1, loser: loser ? loser.id : -1 };
}

function applyOutcome(type, winner, loser, a, b) {
  for (const r of [a, b]) r.speed *= duelSpeedKept(type, r === winner ? 'winner' : r === loser ? 'loser' : 'tie');
  switch (type) {
    case 'steamroll':
      // A shield absorbs the hit (and pops); otherwise the loser is bowled over.
      if (loser.effects.shield) delete loser.effects.shield;
      else forceEffect(loser, 'spin', 1.3);
      break;
    case 'slam':
      forceEffect(loser, 'spin', 1.0); // shields were already handled above
      break;
    case 'blocked':
    case 'shielded':
      forceEffect(loser, 'stun', 0.8);
      addEffect(winner, 'boost', 0.6);
      break;
    case 'dodged':
      addEffect(winner, 'boost', 1.0);
      forceEffect(loser, 'slow', 0.8);
      break;
    default: // bonk: speed loss only
  }
}

/** Computer choice. Clever pigs counter the human's favourite move. */
export function cpuDuelChoice(race, cpu, opponent) {
  const history = race.duelHistory[opponent.id];
  if (opponent.human && history && race.rng.chance(race.diff.duelRead)) {
    const favourite = CHOICES.reduce((best, c) => (history[c] > history[best] ? c : best), CHOICES[0]);
    if (history[favourite] > 0) return COUNTER[favourite];
  }
  return race.rng.pick(CHOICES);
}

/**
 * Begin a duel. Humans get a timed choice; computer-only duels and
 * rolling-vs-not-rolling bumps resolve instantly (no choice to make).
 */
export function startDuel(race, a, b) {
  a.duelCooldown = b.duelCooldown = D.cooldown;
  const humans = [a, b].filter(isHumanControlled);
  if (humans.length === 0 || isAutoDuel(a, b)) {
    if (humans.length === 0) a.duelCooldown = b.duelCooldown = D.cpuCooldown;
    const outcome = resolveDuel(race, a, b, cpuDuelChoice(race, a, b), cpuDuelChoice(race, b, a));
    emit(race, 'duelResult', { a: a.id, b: b.id, ...outcome, quick: true });
    return;
  }
  race.duelCount = (race.duelCount || 0) + 1;
  race.duel = { id: race.duelCount, a: a.id, b: b.id, choices: {}, stage: 'choose', timer: D.choiceTime, outcome: null };
  race.phase = 'duel';
  emit(race, 'duelStart', { a: a.id, b: b.id });
}

/** Runs while the race is frozen for a duel. */
export function stepDuel(race, inputs, dt) {
  const duel = race.duel;
  duel.timer -= dt;
  const a = race.racers[duel.a];
  const b = race.racers[duel.b];

  if (duel.stage === 'choose') {
    for (const [me, them] of [[a, b], [b, a]]) {
      if (duel.choices[me.id]) continue;
      if (!isHumanControlled(me)) duel.choices[me.id] = cpuDuelChoice(race, me, them);
      else if (isChoice(inputs[me.id]?.duelChoice)) duel.choices[me.id] = inputs[me.id].duelChoice;
    }
    const ready = duel.choices[a.id] && duel.choices[b.id];
    if (!ready && duel.timer > 0) return;
    // Time's up: anyone who didn't pick panics and picks at random.
    for (const r of [a, b]) {
      if (!duel.choices[r.id]) duel.choices[r.id] = race.rng.pick(CHOICES);
      if (isHumanControlled(r)) recordChoice(race, r.id, duel.choices[r.id]);
    }
    duel.outcome = resolveDuel(race, a, b, duel.choices[a.id], duel.choices[b.id]);
    duel.stage = 'reveal';
    duel.timer = D.revealTime;
    emit(race, 'duelResult', { a: a.id, b: b.id, choices: { ...duel.choices }, ...duel.outcome });
  } else if (duel.timer <= 0) {
    race.duel = null;
    race.phase = 'racing';
    emit(race, 'duelEnd', {});
  }
}

function recordChoice(race, id, choice) {
  const h = (race.duelHistory[id] ||= { feint: 0, block: 0, rush: 0 });
  h[choice]++;
}
