// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// Saves settings and records on this device only (localStorage).
// Nothing personal is stored, and nothing leaves the device.
// Loaded data is checked against allow-lists, so a tampered save can't break the game.
import { cleanName } from './names.js';
import { LENGTH_IDS, bestKey } from '../maps/lengths.js';
import { CHOICE_IDS, RANDOM } from './random-choice.js';

const KEY = 'derbypig.v1';

const DEFAULTS = Object.freeze({
  pig: 'rosie',
  skates: 'quad',
  map: 'barnyard',
  length: 'medium',
  difficulty: 'normal',
  muted: false,
  autoAccel: null, // null = decide by device (on for touch screens)
  controls: 'buttons', // touch steering: 'buttons' or 'joystick'
  name: '', // online nickname (never a real name unless the player types one)
  ipConsent: false, // online: agreed that other players can see their IP address
  best: {},
  secrets: {},
});

/** Accept a known id or 'random'; anything else falls back to the default. */
const oneOf = (value, list, fallback) => (list.includes(value) || value === RANDOM ? value : fallback);
const mapIds = CHOICE_IDS.map;

function sanitize(raw) {
  const d = raw && typeof raw === 'object' ? raw : {};
  const best = {};
  const secrets = {};
  for (const id of mapIds) {
    // One best time and one list of found secrets per track version.
    for (const key of LENGTH_IDS.map((len) => bestKey(id, len))) {
      const t = d.best?.[key];
      if (typeof t === 'number' && t > 0 && t < 3600) best[key] = t;
      const s = d.secrets?.[key];
      if (Array.isArray(s)) secrets[key] = s.filter((n) => Number.isInteger(n) && n >= 0 && n < 10).slice(0, 10);
    }
  }
  return {
    pig: oneOf(d.pig, CHOICE_IDS.pig, DEFAULTS.pig),
    skates: oneOf(d.skates, CHOICE_IDS.skates, DEFAULTS.skates),
    map: oneOf(d.map, mapIds, DEFAULTS.map),
    length: oneOf(d.length, LENGTH_IDS, DEFAULTS.length),
    difficulty: oneOf(d.difficulty, CHOICE_IDS.difficulty, DEFAULTS.difficulty),
    muted: d.muted === true,
    autoAccel: typeof d.autoAccel === 'boolean' ? d.autoAccel : null,
    controls: d.controls === 'joystick' ? 'joystick' : 'buttons',
    name: cleanName(d.name),
    ipConsent: d.ipConsent === true,
    best,
    secrets,
  };
}

export function loadSave() {
  try {
    return sanitize(JSON.parse(localStorage.getItem(KEY)));
  } catch {
    return sanitize(null);
  }
}

export function writeSave(save) {
  try {
    localStorage.setItem(KEY, JSON.stringify(sanitize(save)));
  } catch {
    // Private browsing or storage full: the game still works, it just won't remember.
  }
}
