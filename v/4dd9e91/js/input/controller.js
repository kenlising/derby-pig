// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// One controller that keyboard and touch both write into. The game reads
// it once per tick with sample(), which turns it into simulation input.

const STICK_DEAD = 0.12; // ignore tiny wobbles of the thumb
const STICK_GO = 0.3;
const STICK_BRAKE = 0.5;

/** Joystick sideways → steering, with a dead zone and finer control near the middle. */
function stickSteer(stick) {
  if (!stick || Math.abs(stick.x) < STICK_DEAD) return 0;
  const k = (Math.abs(stick.x) - STICK_DEAD) / (1 - STICK_DEAD);
  return -Math.sign(stick.x) * k * (0.5 + 0.5 * k); // steer + is left
}

export function createController() {
  const held = { up: false, down: false, left: false, right: false };
  // Joystick: x is right (+) / left (-), y is up (+) / down (-), both -1..1. null = not touched.
  let stick = null;
  let actionPresses = 0;
  let skillPresses = 0;
  let duelChoice = null;
  let autoAccel = false;

  return {
    held,
    press: () => { actionPresses++; },
    pressSkill: () => { skillPresses++; },
    chooseDuel: (choice) => { duelChoice = choice; },
    setAutoAccel: (on) => { autoAccel = !!on; },
    setStick: (x, y) => { stick = x == null ? null : { x, y }; },
    get autoAccel() { return autoAccel; },

    /** Build this tick's input. Button presses are used up once read. */
    sample(phase) {
      const pushUp = held.up || (stick && stick.y > STICK_GO);
      const pullDown = held.down || (stick && stick.y < -STICK_BRAKE);
      let throttle = (pushUp ? 1 : 0) - (pullDown ? 1 : 0);
      if (autoAccel && !pullDown) throttle = 1;
      const buttons = (held.left ? 1 : 0) - (held.right ? 1 : 0);
      const input = {
        throttle,
        steer: Math.max(-1, Math.min(1, buttons + stickSteer(stick))),
        feedPresses: phase === 'feeding' ? actionPresses : 0,
        useItem: phase === 'racing' && actionPresses > 0,
        useSkill: phase === 'racing' && skillPresses > 0,
        duelChoice: phase === 'duel' ? duelChoice : null,
      };
      actionPresses = 0;
      skillPresses = 0;
      if (phase !== 'duel') duelChoice = null;
      return input;
    },

    releaseAll() {
      for (const k in held) held[k] = false;
      stick = null;
      actionPresses = 0;
      skillPresses = 0;
      duelChoice = null;
    },
  };
}
