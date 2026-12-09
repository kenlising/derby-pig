// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// Entry point: sets up the renderer and switches between menu and races.
import { setMuted, unlockAudio, play } from './audio/sfx.js';
import { openOnline } from './app/online-flow.js';
import { TUTORIAL_RACE, createCoach } from './app/tutorial.js';
import { blockAccidentalZoom } from './input/no-zoom.js';
import { localDriver, startSession } from './app/session.js';
import { createRace } from './core/race.js';
import { normalizeCode } from './net/room-codes.js';
import { createRenderer } from './render/renderer.js';
import { el } from './shared/dom.js';
import { resolveSettings } from './shared/random-choice.js';
import { loadSave, writeSave } from './shared/storage.js';
import { createMenu } from './ui/menu.js';

const viewRoot = document.getElementById('view');
const uiRoot = document.getElementById('ui');
const save = loadSave();
setMuted(save.muted);

let session = null;
let online = null;
const persist = () => writeSave(save);
const randomSeed = () => crypto.getRandomValues(new Uint32Array(1))[0];

function fatal(message) {
  session?.dispose();
  session = null;
  uiRoot.replaceChildren(el('div', { class: 'overlay error' }, [el('h1', { text: message })]));
}

blockAccidentalZoom();

let gfx;
try {
  gfx = createRenderer(viewRoot, { onContextLost: () => fatal('Graphics were reset. Please reload the page.') });
} catch {
  fatal('Sorry, this browser cannot show 3D graphics (WebGL).');
}

function endSession() {
  session?.dispose();
  session = null;
  online?.close();
  online = null;
}

function showMenu() {
  endSession();
  document.body.classList.add('in-menu');
  uiRoot.replaceChildren(createMenu(save, {
    onStart: startRace,
    onOnline: () => goOnline(),
    onTutorial: startTutorial,
    onChange: () => {
      persist();
      setMuted(save.muted);
    },
  }));
}

function startRace() {
  unlockAudio();
  play('click');
  endSession();
  document.body.classList.remove('in-menu');
  const pick = resolveSettings(save); // turns any 🎲 Random choices into real ones
  const race = createRace({
    mapId: pick.map,
    length: pick.length,
    difficulty: pick.difficulty,
    seed: randomSeed(),
    entrants: [{ pigId: pick.pig, skatesId: pick.skates }],
  });
  session = startSession({
    gfx, uiRoot, save, race, playerId: 0, mapId: pick.map,
    driver: localDriver(race, 0),
    onSave: persist,
    onRestart: startRace,
    onQuit: showMenu,
  });
}

/** A slow, guided practice race for complete beginners. */
function startTutorial() {
  unlockAudio();
  play('click');
  endSession();
  document.body.classList.remove('in-menu');
  const pig = resolveSettings(save).pig;
  const race = createRace({ ...TUTORIAL_RACE, seed: randomSeed(), entrants: [{ pigId: pig, skatesId: 'quad' }] });
  session = startSession({
    gfx, uiRoot, save, race, playerId: 0, mapId: TUTORIAL_RACE.mapId,
    driver: localDriver(race, 0),
    coach: createCoach,
    onSave: persist,
    onRestart: startTutorial,
    onQuit: showMenu,
  });
}

function goOnline(joinCode = '') {
  endSession();
  online = openOnline({ gfx, uiRoot, save, persist, onExit: showMenu, joinCode });
}

// A shared link like …/#join=K7QX2 opens straight into that room.
const linkCode = normalizeCode(new URLSearchParams(location.hash.slice(1)).get('join'));
if (location.hash) history.replaceState(null, '', location.pathname + location.search);

if (gfx && linkCode) goOnline(linkCode);
else if (gfx) showMenu();
