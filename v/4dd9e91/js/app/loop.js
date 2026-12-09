// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// Fixed-step game loop: the simulation always ticks at 60 steps per second
// (same result on fast and slow devices); drawing happens once per frame.
import { TUNING } from '../config/tuning.js';

const STEP = TUNING.step;
const MAX_STEPS_PER_FRAME = 6; // after a hiccup, catch up a little then move on

export function createLoop({ step, frame, onError }) {
  let running = false;
  let last = 0;
  let acc = 0;
  let rafId = 0;

  function tick(now) {
    if (!running) return;
    rafId = requestAnimationFrame(tick);
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    try {
      acc += dt;
      let steps = 0;
      while (acc >= STEP && steps < MAX_STEPS_PER_FRAME) {
        step(STEP);
        acc -= STEP;
        steps++;
      }
      if (steps === MAX_STEPS_PER_FRAME) acc = 0;
      frame(dt, now / 1000);
    } catch (err) {
      running = false;
      cancelAnimationFrame(rafId);
      onError(err);
    }
  }

  return {
    start() {
      if (running) return;
      running = true;
      last = performance.now();
      acc = 0;
      rafId = requestAnimationFrame(tick);
    },
    stop() {
      running = false;
      cancelAnimationFrame(rafId);
    },
    get running() { return running; },
  };
}
