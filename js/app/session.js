// One race on screen: connects a race "driver" (local, online host or online
// guest) to the 3D view, HUD, overlays, input and sound.
import { POWERUPS } from '../config/items.js';
import { drainEvents } from '../core/events.js';
import { stepRace } from '../core/race.js';
import { bindKeyboard } from '../input/keyboard.js';
import { createController } from '../input/controller.js';
import { createTouchControls } from '../input/touch-controls.js';
import { createRaceView } from '../render/race-view.js';
import { el } from '../shared/dom.js';
import { button, overlay } from '../shared/ui-kit.js';
import { createDuelOverlay } from '../ui/duel-overlay.js';
import { createFeedingOverlay } from '../ui/feeding-overlay.js';
import { createHud } from '../ui/hud.js';
import { createPauseMenu } from '../ui/pause-menu.js';
import { createResults } from '../ui/results.js';
import { createToasts } from '../ui/toast.js';
import { createLoop } from './loop.js';
import { createRaceFeedback } from './race-feedback.js';

const RESULTS_DELAY = 2.5;
export const isTouchDevice = () => matchMedia('(any-pointer: coarse)').matches;

/** Single-player: the race runs right here. */
export const localDriver = (race, playerId) => ({
  step: (dt, input) => stepRace(race, { [playerId]: input }, dt),
  drainEvents: () => drainEvents(race),
});

/**
 * driver: { step(dt, input), drainEvents() }
 * online: { resultsActions(), pauseActions, extraNodes, toasts? } or null for single-player.
 */
export function startSession({ gfx, uiRoot, save, race, playerId, mapId, driver, online = null, onSave, onRestart, onQuit }) {
  const player = race.racers[playerId];
  const knownSecrets = save.secrets[mapId] || [];

  const controller = createController();
  controller.setAutoAccel(save.autoAccel ?? isTouchDevice());
  const view = createRaceView(gfx, race, playerId);
  const toasts = createToasts();
  const hud = createHud(race, playerId, { knownSecrets, onPause: () => pause() });
  const feeding = createFeedingOverlay(race, playerId, controller);
  const duel = createDuelOverlay(race, playerId, controller);
  const touch = isTouchDevice() ? createTouchControls(controller) : null;
  touch?.setGasVisible(!controller.autoAccel);

  const layer = el('div', { class: 'race-ui' }, [
    hud.node, toasts.node, touch?.node, feeding.node, duel.node, ...(online?.extraNodes || []),
  ]);
  uiRoot.replaceChildren(layer);

  const feedback = createRaceFeedback(race, playerId, {
    toasts,
    hud,
    onSecret: (index) => {
      const list = (save.secrets[mapId] ||= []);
      if (!list.includes(index)) list.push(index);
      onSave();
    },
  });

  let resultsNode = null;
  let pauseNode = null;

  const loop = createLoop({
    step: (dt) => driver.step(dt, controller.sample(race.phase)),
    frame: (dt, time) => {
      const events = driver.drainEvents();
      view.handleEvents(events);
      feedback(events);
      view.render(dt, time);
      if (layer.dataset.phase !== race.phase) layer.dataset.phase = race.phase;
      hud.update();
      feeding.update();
      duel.update();
      touch?.setActionLabel(race.phase === 'feeding' ? '🍎' : player.item ? POWERUPS[player.item].icon : '⭐');
      if (race.phase === 'finished' && !resultsNode && race.results && race.phaseTime > RESULTS_DELAY) showResults();
    },
    onError: (err) => {
      console.error(err);
      layer.append(overlay('error', [
        el('h1', { text: '😵 Oops! Something went wrong.' }),
        button('🏠 Back to menu', onQuit, 'primary'),
      ]));
    },
  });

  function showResults() {
    const me = race.results.find((r) => r.id === playerId);
    const best = save.best[mapId];
    const isNewBest = !!me?.finished && (!best || me.time < best);
    if (isNewBest) {
      save.best[mapId] = me.time;
      onSave();
    }
    const actions = online
      ? online.resultsActions()
      : [{ label: '🔁 Race again', onClick: onRestart, primary: true }, { label: '🏠 Menu', onClick: onQuit }];
    resultsNode = createResults(race, playerId, { isNewBest, actions });
    layer.append(resultsNode);
  }

  // Online races can't be paused for everyone: the menu opens but the race goes on.
  function pause() {
    if (pauseNode || resultsNode || !loop.running) return;
    controller.releaseAll();
    if (!online) loop.stop();
    pauseNode = createPauseMenu(online
      ? { title: '⏸ Menu (race continues)', onResume: resume, onQuit }
      : { onResume: resume, onRestart, onQuit });
    layer.append(pauseNode);
  }

  function resume() {
    pauseNode?.remove();
    pauseNode = null;
    loop.start();
  }

  const onVisibility = () => document.hidden && !online && pause();
  document.addEventListener('visibilitychange', onVisibility);
  const unbindKeys = bindKeyboard(controller, { onPause: () => (pauseNode ? resume() : pause()) });
  loop.start();

  return {
    toasts,
    dispose() {
      loop.stop();
      unbindKeys();
      document.removeEventListener('visibilitychange', onVisibility);
      view.dispose();
      uiRoot.replaceChildren();
    },
  };
}
