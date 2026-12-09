// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// Keyboard: arrows/WASD to skate, Space to feed or use an item, E/Q for your pig's skill,
// 1/2/3 to pick a duel move, Esc or P to pause.
const HOLD = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
};
const DUEL = { Digit1: 'feint', Digit2: 'block', Digit3: 'rush', Numpad1: 'feint', Numpad2: 'block', Numpad3: 'rush' };
const ACTION = new Set(['Space', 'Enter', 'ShiftLeft', 'ShiftRight']);
const SKILL = new Set(['KeyE', 'KeyQ']);
const PAUSE = new Set(['Escape', 'KeyP']);

export function bindKeyboard(controller, { onPause }) {
  const down = (e) => {
    if (e.target instanceof HTMLElement && e.target.closest('input, select, textarea')) return;
    if (HOLD[e.code]) {
      controller.held[HOLD[e.code]] = true;
      e.preventDefault();
    } else if (ACTION.has(e.code)) {
      if (!e.repeat) controller.press(); // holding the key doesn't count as mashing
      e.preventDefault();
    } else if (SKILL.has(e.code)) {
      if (!e.repeat) controller.pressSkill();
    } else if (DUEL[e.code]) {
      controller.chooseDuel(DUEL[e.code]);
    } else if (PAUSE.has(e.code) && !e.repeat) {
      onPause();
    }
  };
  const up = (e) => {
    if (HOLD[e.code]) controller.held[HOLD[e.code]] = false;
  };
  const blur = () => controller.releaseAll();

  addEventListener('keydown', down);
  addEventListener('keyup', up);
  addEventListener('blur', blur);
  return () => {
    removeEventListener('keydown', down);
    removeEventListener('keyup', up);
    removeEventListener('blur', blur);
  };
}
