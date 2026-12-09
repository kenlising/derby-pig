// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// The lobby: who is in the room, what they picked, and the race settings.
// Plain data and pure functions: the host owns it, guests just show it.
import { TUNING } from '../config/tuning.js';
import { cleanName } from '../shared/names.js';
import { CHOICE_IDS, RANDOM, resolveChoice } from '../shared/random-choice.js';

export const MAX_PLAYERS = TUNING.racerCount;
export const MIN_PLAYERS = 2;
export const QUICK_START_DELAY = 20;
export const EMOTES = Object.freeze(['👋', '😂', '😮', '🐷', '💨', '🏆', '😭', '🔥']);

const fixed = (v, ids) => (ids.includes(v) ? v : RANDOM);

export function createLobby({ quick = false, map = RANDOM, length = 'medium', difficulty = 'normal' } = {}) {
  return {
    phase: 'lobby', // 'lobby' | 'race'
    quick,
    settings: {
      map: fixed(map, CHOICE_IDS.map),
      length: fixed(length, CHOICE_IDS.length),
      difficulty: fixed(difficulty, CHOICE_IDS.difficulty),
    },
    players: [],
    nextId: 0,
    nextOrder: 0,
    countdown: null,
  };
}

/** Pig ids already chosen by other players. */
export const takenPigs = (lobby, exceptId = -1) =>
  lobby.players.filter((p) => p.id !== exceptId && p.pig !== RANDOM).map((p) => p.pig);

/** A pig someone else already has turns into Random. */
const uniquePig = (lobby, id, pig) => {
  const want = fixed(pig, CHOICE_IDS.pig);
  return takenPigs(lobby, id).includes(want) ? RANDOM : want;
};

/** Adds a player (or returns null when the room is full). `order` = who joined first. */
export function addPlayer(lobby, { name, pig, skates, host = false, order }) {
  if (lobby.players.length >= MAX_PLAYERS) return null;
  const id = lobby.nextId++;
  const player = {
    id,
    name: cleanName(name) || `Pig ${id + 1}`,
    pig: RANDOM,
    skates: fixed(skates, CHOICE_IDS.skates),
    host,
    order: order ?? lobby.nextOrder,
  };
  lobby.nextOrder = Math.max(lobby.nextOrder, player.order) + 1;
  player.pig = uniquePig(lobby, id, pig);
  lobby.players.push(player);
  return player;
}

export function removePlayer(lobby, id) {
  lobby.players = lobby.players.filter((p) => p.id !== id);
}

export const getPlayer = (lobby, id) => lobby.players.find((p) => p.id === id) || null;

/** Apply a player's own changes (name, pig, skates). Unknown values are ignored. */
export function updatePlayer(lobby, id, { name, pig, skates }) {
  const p = getPlayer(lobby, id);
  if (!p) return;
  if (name !== undefined) p.name = cleanName(name) || p.name;
  if (skates !== undefined) p.skates = fixed(skates, CHOICE_IDS.skates);
  if (pig !== undefined) p.pig = uniquePig(lobby, id, pig);
}

export function updateSettings(lobby, { map, length, difficulty }) {
  if (map !== undefined) lobby.settings.map = fixed(map, CHOICE_IDS.map);
  if (length !== undefined) lobby.settings.length = fixed(length, CHOICE_IDS.length);
  if (difficulty !== undefined) lobby.settings.difficulty = fixed(difficulty, CHOICE_IDS.difficulty);
}

export const canStart = (lobby) => lobby.phase === 'lobby' && lobby.players.length >= MIN_PLAYERS;

/**
 * Quick play starts by itself: a countdown runs while 2+ players are in.
 * Returns true when it's time to start.
 */
export function tickLobby(lobby, dt) {
  if (!lobby.quick || !canStart(lobby)) {
    lobby.countdown = null;
    return false;
  }
  lobby.countdown = (lobby.countdown ?? QUICK_START_DELAY) - dt;
  return lobby.countdown <= 0;
}

/** Turn every 🎲 Random into a real pick: pigs stay unique, chosen pigs first. */
export function resolveRace(lobby, rand = Math.random) {
  const used = takenPigs(lobby);
  const entrants = lobby.players.map((p) => {
    const pigId = p.pig === RANDOM ? resolveChoice(RANDOM, CHOICE_IDS.pig, rand, used) : p.pig;
    if (p.pig === RANDOM) used.push(pigId);
    return { playerId: p.id, pigId, skatesId: resolveChoice(p.skates, CHOICE_IDS.skates, rand), name: p.name };
  });
  return {
    map: resolveChoice(lobby.settings.map, CHOICE_IDS.map, rand),
    length: resolveChoice(lobby.settings.length, CHOICE_IDS.length, rand),
    difficulty: resolveChoice(lobby.settings.difficulty, CHOICE_IDS.difficulty, rand),
    entrants,
  };
}

/** Who takes over if the host leaves: the longest-connected other player. */
export function successorOf(lobby, hostId) {
  const others = lobby.players.filter((p) => p.id !== hostId);
  return others.length ? others.reduce((a, b) => (b.order < a.order ? b : a)) : null;
}

/** The copy sent to guests. */
export const publicLobby = (lobby) => ({
  phase: lobby.phase,
  quick: lobby.quick,
  settings: { ...lobby.settings },
  countdown: lobby.countdown == null ? null : Math.max(0, Math.ceil(lobby.countdown)),
  players: lobby.players.map(({ id, name, pig, skates, host, order }) => ({ id, name, pig, skates, host, order })),
});
