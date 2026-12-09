// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// Every message the game sends online, and the checks it must pass.
// validate*() functions rebuild messages from scratch with only known,
// in-range fields. Anything that fails is dropped (and counted as abuse).
import { CHOICES } from '../combat/duel.js';
import { FOODS } from '../config/food.js';
import { DEBUFF_IDS, EFFECTS, POWERUP_IDS } from '../config/items.js';
import { TUNING } from '../config/tuning.js';
import { SHOT_KINDS } from '../items/projectiles.js';
import { cleanName } from '../shared/names.js';
import { CHOICE_IDS, RANDOM } from '../shared/random-choice.js';
import { int, listOf, mapOf, num, oneOf } from './checks.js';
import { EMOTES, MAX_PLAYERS } from './lobby-state.js';

export const PROTOCOL = 2; // bump when messages change, so old and new pages don't mix
export const MAX_GUEST_CHARS = 512;
export const MAX_HOST_CHARS = 16 * 1024;

const N = TUNING.racerCount;
const WORLD = 5000;
const EFFECT_IDS = Object.keys(EFFECTS);
const PHASES = ['feeding', 'countdown', 'racing', 'duel', 'finished'];
const RESULTS = ['slam', 'blocked', 'dodged', 'bonk', 'shielded', 'steamroll', 'hit', 'smash'];
const RACER_KEYS = Array.from({ length: N }, (_, i) => String(i));
const withRandom = (ids) => [...ids, RANDOM];

const name = (v) => (typeof v === 'string' ? cleanName(v) : null);
const racerId = (v) => int(v, 0, N - 1);
const coord = (v) => num(v, -WORLD, WORLD);
const flag = (v) => v === true || v === 1;
const r2 = (v) => Math.round(v * 100) / 100;

// ---------- Guest → host ----------

const GUEST = {
  ping: () => ({}), // "still here", once a second
  vote: () => ({}), // rematch, please!
  hello: (m) => ({ v: int(m.v, 0, 999, 0), name: name(m.name) ?? '', pig: oneOf(m.pig, withRandom(CHOICE_IDS.pig), RANDOM), skates: oneOf(m.skates, withRandom(CHOICE_IDS.skates), RANDOM) }),
  pick: (m) => ({
    name: name(m.name) ?? undefined,
    pig: oneOf(m.pig, withRandom(CHOICE_IDS.pig), undefined),
    skates: oneOf(m.skates, withRandom(CHOICE_IDS.skates), undefined),
  }),
  emote: (m) => {
    const e = int(m.e, 0, EMOTES.length - 1);
    return e == null ? null : { e };
  },
  ctl: (m) => {
    const x = coord(m.x);
    const z = coord(m.z);
    if (x == null || z == null) return null;
    return {
      x, z,
      h: num(m.h, -Math.PI, Math.PI, 0),
      sp: num(m.sp, -50, 150, 0),
      f: int(m.f, 0, 30, 0),
      i: flag(m.i),
      d: oneOf(m.d, CHOICES, null),
      dn: int(m.dn, 0, 1e6, 0),
      k: flag(m.k), // use your pig's skill
    };
  },
};

/** A checked guest message ({ t, ...fields }) or null. */
export function validateGuestMessage(msg) {
  const check = Object.prototype.hasOwnProperty.call(GUEST, msg?.t) ? GUEST[msg.t] : null;
  const body = check && check(msg);
  return body ? { t: msg.t, ...body } : null;
}

// ---------- Host → guest ----------

const lobbyPlayer = (p) => {
  if (!p || typeof p !== 'object') return null;
  const id = int(p.id, 0, 1e6);
  const order = int(p.order, 0, 1e6);
  if (id == null || order == null) return null;
  return {
    id, order,
    name: name(p.name) || `Pig ${id + 1}`,
    pig: oneOf(p.pig, withRandom(CHOICE_IDS.pig), RANDOM),
    skates: oneOf(p.skates, withRandom(CHOICE_IDS.skates), RANDOM),
    host: p.host === true,
  };
};

export function validateLobby(l) {
  if (!l || typeof l !== 'object') return null;
  const players = listOf(l.players, MAX_PLAYERS, lobbyPlayer);
  if (!players) return null;
  return {
    phase: oneOf(l.phase, ['lobby', 'race'], 'lobby'),
    quick: l.quick === true,
    settings: {
      map: oneOf(l.settings?.map, withRandom(CHOICE_IDS.map), RANDOM),
      length: oneOf(l.settings?.length, withRandom(CHOICE_IDS.length), 'medium'),
      difficulty: oneOf(l.settings?.difficulty, withRandom(CHOICE_IDS.difficulty), RANDOM),
    },
    countdown: int(l.countdown, 0, 999, null),
    players,
  };
}

const entrant = (e) => {
  const pigId = oneOf(e?.pigId, CHOICE_IDS.pig);
  const skatesId = oneOf(e?.skatesId, CHOICE_IDS.skates);
  return pigId && skatesId ? { pigId, skatesId, name: name(e.name) || 'Pig' } : null;
};

const EVENT_FIELDS = {
  racer: racerId, by: racerId, a: racerId, b: racerId,
  winner: (v) => int(v, -1, N - 1), loser: (v) => int(v, -1, N - 1),
  x: coord, z: coord,
  n: (v) => int(v, 0, 99), lap: (v) => int(v, 0, 99), shortcut: (v) => int(v, 0, 9),
  quality: (v) => oneOf(v, ['perfect', 'good', 'poor']),
  food: (v) => oneOf(v, Object.keys(FOODS)),
  item: (v) => oneOf(v, POWERUP_IDS),
  debuff: (v) => oneOf(v, DEBUFF_IDS),
  phase: (v) => oneOf(v, PHASES),
  result: (v) => oneOf(v, RESULTS),
  quick: (v) => (v === true ? true : null),
  choices: (v) => mapOf(v, RACER_KEYS, (c) => oneOf(c, CHOICES), 2),
  shot: (v) => oneOf(v, SHOT_KINDS),
};
export const NET_EVENTS = Object.freeze([
  'count', 'fart', 'eat', 'box', 'item', 'debuff', 'blocked', 'useItem', 'pad', 'roll', 'hiccup',
  'cornHit', 'splat', 'secret', 'lap', 'finish', 'raceOver', 'phase', 'duelStart', 'duelResult', 'duelEnd',
  'skill', 'blast', 'kernel', 'bonk', 'spring', 'slim',
]);

function netEvent(e) {
  if (!e || !NET_EVENTS.includes(e.type)) return null;
  const out = { type: e.type };
  for (const key of Object.keys(e)) {
    if (key === 'type') continue;
    const check = Object.prototype.hasOwnProperty.call(EVENT_FIELDS, key) ? EVENT_FIELDS[key] : null;
    const v = check && check(e[key]);
    if (v == null) return null;
    out[key] = v;
  }
  return out;
}

/** Racer row in a snapshot: [x, z, heading, speed, energy, item, laps, progress, rank, finished, finishTime, effects, autopilot, skillCd] */
const racerRow = (row) => {
  if (!Array.isArray(row) || row.length !== 14) return null;
  const x = coord(row[0]);
  const z = coord(row[1]);
  const effects = mapOf(row[11], EFFECT_IDS, (t) => num(t, 0, 60));
  if (x == null || z == null || !effects) return null;
  return {
    x, z,
    heading: num(row[2], -Math.PI, Math.PI, 0),
    speed: num(row[3], -50, 150, 0),
    energy: num(row[4], 0, TUNING.hunger.max, 0),
    item: oneOf(row[5], POWERUP_IDS, null),
    lapsDone: int(row[6], 0, 99, 0),
    progress: num(row[7], -1e6, 1e6, 0),
    rank: int(row[8], 1, N, N),
    finished: flag(row[9]),
    finishTime: num(row[10], 0, 1e5, 0),
    effects,
    autopilot: flag(row[12]),
    skillCd: num(row[13], 0, 60, 0),
  };
};

const point = (p) => (Array.isArray(p) && p.length === 2 && coord(p[0]) != null && coord(p[1]) != null ? { x: p[0], z: p[1] } : null);
/** Shots: [x, z, kind number] */
const shot = (p) => {
  const kind = Array.isArray(p) && p.length === 3 ? SHOT_KINDS[int(p[2], 0, SHOT_KINDS.length - 1, -1)] : null;
  const at = kind && point([p[0], p[1]]);
  return at ? { ...at, kind } : null;
};

const duelState = (d) => {
  if (d == null) return null;
  const a = racerId(d.a);
  const b = racerId(d.b);
  const id = int(d.id, 0, 1e6);
  if (a == null || b == null || id == null) return undefined;
  const outcome = d.outcome == null ? null : {
    result: oneOf(d.outcome.result, RESULTS, 'bonk'),
    winner: int(d.outcome.winner, -1, N - 1, -1),
    loser: int(d.outcome.loser, -1, N - 1, -1),
  };
  return {
    id, a, b,
    stage: oneOf(d.stage, ['choose', 'reveal'], 'choose'),
    timer: num(d.timer, 0, 30, 0),
    choices: mapOf(d.choices ?? {}, RACER_KEYS, (c) => oneOf(c, CHOICES), 2) || {},
    outcome,
  };
};

const resultRow = (r) => {
  const id = racerId(r?.id);
  const pigId = oneOf(r?.pigId, CHOICE_IDS.pig);
  if (id == null || !pigId) return null;
  return {
    id, pigId,
    name: name(r.name) || 'Pig',
    human: r.human === true,
    rank: int(r.rank, 1, N, N),
    finished: r.finished === true,
    time: num(r.time, 0, 1e5, null),
    bestLap: num(r.bestLap, 0, 1e5, null),
    projected: r.projected === true,
  };
};

function validateSnapshot(m) {
  const racers = listOf(m.r, N, racerRow);
  const projectiles = listOf(m.pj ?? [], 96, shot);
  const pies = listOf(m.pi ?? [], 64, point);
  const duel = duelState(m.d);
  if (!racers || !projectiles || !pies || duel === undefined || typeof m.pk !== 'string' || !/^[012]{0,400}$/.test(m.pk)) return null;
  const food = listOf(m.fp ?? [], 400, point);
  if (!food) return null;
  const results = m.res == null ? null : listOf(m.res, N, resultRow);
  return {
    phase: oneOf(m.ph, PHASES, 'racing'),
    phaseTime: num(m.pt, 0, 1e5, 0),
    raceTime: num(m.rt, 0, 1e5, 0),
    racers, pickups: m.pk, food, projectiles, pies, duel, results,
  };
}

const HOST = {
  ping: () => ({}),
  welcome: (m) => {
    const you = int(m.you, 0, 1e6);
    const lobby = validateLobby(m.lobby);
    return you == null || !lobby ? null : { you, lobby, gen: int(m.gen, 0, 99, 0) };
  },
  lobby: (m) => {
    const lobby = validateLobby(m.lobby);
    return lobby && { lobby };
  },
  start: (m) => {
    const entrants = listOf(m.entrants, N, entrant);
    const you = racerId(m.you);
    const map = oneOf(m.map, CHOICE_IDS.map);
    if (!entrants || !entrants.length || you == null || you >= entrants.length || !map) return null;
    return {
      seed: int(m.seed, 0, 2 ** 32 - 1, 1),
      map,
      length: oneOf(m.length, CHOICE_IDS.length, 'medium'),
      difficulty: oneOf(m.difficulty, CHOICE_IDS.difficulty, 'normal'),
      laps: int(m.laps, 1, 9, TUNING.laps),
      entrants,
      you,
      spectate: m.spectate === true, // joined mid-race: watch, don't drive
    };
  },
  snap: validateSnapshot,
  ev: (m) => {
    const list = listOf(m.list, 128, (e) => netEvent(e) ?? false);
    return list && { list: list.filter(Boolean) };
  },
  fix: (m) => {
    const p = point([m.x, m.z]);
    return p && { x: p.x, z: p.z, sp: num(m.sp, -50, 150, 0) };
  },
  emote: (m) => {
    const e = int(m.e, 0, EMOTES.length - 1);
    const from = int(m.from, 0, 1e6);
    return e == null || from == null ? null : { e, from };
  },
  votes: (m) => {
    const n = int(m.n, 0, MAX_PLAYERS);
    const need = int(m.need, 1, MAX_PLAYERS);
    return n == null || need == null ? null : { n, need };
  },
  deny: (m) => ({ why: oneOf(m.why, ['full', 'version', 'kicked', 'closed', 'abuse'], 'closed') }),
};

/** A checked host message ({ t, ...fields }) or null. */
export function validateHostMessage(msg) {
  const check = Object.prototype.hasOwnProperty.call(HOST, msg?.t) ? HOST[msg.t] : null;
  const body = check && check(msg);
  return body ? { t: msg.t, ...body } : null;
}

// ---------- Building host messages ----------

const effectsOut = (effects) => {
  const out = {};
  for (const id in effects) out[id] = r2(effects[id]);
  return out;
};

/** The race state guests need, about 1–2 KB. Duel picks stay secret until the reveal. */
export function encodeSnapshot(race) {
  const d = race.duel;
  return {
    t: 'snap',
    ph: race.phase,
    pt: r2(race.phaseTime),
    rt: r2(race.raceTime),
    r: race.racers.map((r) => [
      r2(r.x), r2(r.z), r2(r.heading), r2(r.speed), r2(r.energy), r.item || '', r.lapsDone, r2(r.progress),
      r.rank, r.finished ? 1 : 0, r2(r.finishTime), effectsOut(r.effects), r.autopilot ? 1 : 0, r2(r.skillCd),
    ]),
    pk: race.pickups.map((p) => (p.active ? '1' : p.dropping ? '2' : '0')).join(''),
    fp: race.pickups.filter((p) => p.roam).map((p) => [r2(p.x), r2(p.z)]),
    pj: race.projectiles.slice(-96).map((p) => [r2(p.x), r2(p.z), SHOT_KINDS.indexOf(p.kind)]),
    pi: race.pies.map((p) => [r2(p.x), r2(p.z)]),
    d: d && {
      id: d.id, a: d.a, b: d.b, stage: d.stage, timer: r2(d.timer),
      choices: d.stage === 'reveal' ? d.choices : {}, outcome: d.outcome,
    },
    res: race.results,
  };
}

/** Events worth sending (feeding taps stay local: they're frequent and only matter to you). */
export const eventsForGuests = (events) => events.filter((e) => NET_EVENTS.includes(e.type));
