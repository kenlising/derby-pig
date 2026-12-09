// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// The beginner tutorial: a gentle practice race with a coach who explains one
// thing at a time and waits until you've tried it. Written for people who
// have never played a racing game. Every step can be skipped.
import { el } from '../shared/dom.js';
import { button } from '../shared/ui-kit.js';

/** Practice race settings: the easiest, shortest track and just two laps. */
export const TUTORIAL_RACE = Object.freeze({ mapId: 'barnyard', length: 'short', difficulty: 'easy', laps: 2 });

const STEP_TIMEOUT = 40; // seconds before an optional step moves on by itself

/** One step: what to say (keyboard / touch), and when it's done. */
const STEPS = [
  {
    say: {
      keys: 'Welcome to Derby Pig! 🐷 First, feed your pig: tap SPACE again and again to fill its tummy. Try to stop in the gold PERFECT zone!',
      touch: 'Welcome to Derby Pig! 🐷 First, feed your pig: tap the big 🍎 FEED button again and again. Try to stop in the gold PERFECT zone!',
    },
    done: ({ race }) => race.phase !== 'feeding',
  },
  {
    say: { all: 'Great! When the countdown ends, your pig lets out a big fart and zooms off. 💨 The better you fed it, the bigger the boost!' },
    done: ({ race }) => race.phase === 'racing',
  },
  {
    say: {
      keys: 'Hold ▲ (or W) to skate forward. Steer with ◀ ▶ (or A and D). Follow the brown road!',
      touch: 'Your pig skates forward by itself. Steer by holding ◀ and ▶ (or tilt the joystick). Follow the brown road!',
    },
    done: ({ me, start }) => me.progress - start.progress > 60,
  },
  {
    say: { all: 'Nice skating! Try to stay on the road: grass slows you down, and the fences stop you.' },
    done: ({ me, start }) => me.progress - start.progress > 120,
  },
  {
    say: { all: 'Watch the bar in the top left: that\'s your pig\'s energy. It goes down as you skate. Eat food 🍎 to fill it up. A shadow on the road shows where new food is about to drop!' },
    event: (e, me) => e.type === 'eat' && e.racer === me.id,
    optional: true,
  },
  {
    say: { all: 'Don\'t eat too much, or your pig gets HEAVY and slow! Now skate through a ❓ mystery box to grab an item.' },
    done: ({ me }) => !!me.item,
    optional: true,
  },
  {
    say: {
      keys: 'You got an item! Press SPACE to use it. (Some items shoot forward, some protect you.)',
      touch: 'You got an item! Tap the ⭐ button (it shows your item) to use it.',
    },
    event: (e, me) => e.type === 'useItem' && e.racer === me.id,
    optional: true,
  },
  {
    say: {
      keys: 'Every pig has its own special skill. Press E when the 🐽 skill slot is ready.',
      touch: 'Every pig has its own special skill. Tap the blue 🐽 button when it shows your skill\'s picture.',
    },
    event: (e, me) => e.type === 'skill' && e.racer === me.id,
    optional: true,
  },
  {
    say: { all: 'Look out for glowing pads: 🚀 gives a speed boost, 🦘 bounces you over things, and 💦 slims your pig when it\'s too full.' },
    event: (e, me) => ['pad', 'spring', 'slim', 'roll'].includes(e.type) && e.racer === me.id,
    optional: true,
  },
  {
    say: {
      keys: 'If you bump into another pig, you DUEL! Pick 1 💥 Rush, 2 💨 Feint or 3 🛡️ Block. Rush beats Feint, Feint beats Block, Block beats Rush.',
      touch: 'If you bump into another pig, you DUEL! Tap 💥 Rush, 💨 Feint or 🛡️ Block. Rush beats Feint, Feint beats Block, Block beats Rush.',
    },
    event: (e, me) => e.type === 'duelResult' && (e.a === me.id || e.b === me.id),
    optional: true,
  },
  {
    say: { all: 'You\'ve got it! 🏁 Finish both laps. Tip: some bushes by the fence hide secret passages. 🤫 Good luck!' },
    done: ({ me }) => me.finished,
  },
];

/**
 * The coach box. Plug into a race session: onEvents(events) and update() every frame.
 * touch: true on phones (changes the wording).
 */
export function createCoach({ race, playerId, touch, onQuit }) {
  const me = race.racers[playerId];
  const text = el('p', { class: 'coach-text', 'aria-live': 'polite' });
  const count = el('span', { class: 'coach-count' });
  const node = el('div', { class: 'coach' }, [
    el('div', { class: 'coach-head' }, [el('strong', { text: '🎓 Coach Hamhock' }), count]),
    text,
    el('div', { class: 'coach-buttons' }, [
      button('Next ›', () => next(), 'small'),
      button('✖ End', onQuit, 'small'),
    ]),
  ]);

  let index = -1;
  let start = null;
  let timer = 0;
  let eventDone = false;

  function next() {
    index++;
    if (index >= STEPS.length) {
      node.hidden = true;
      return;
    }
    const s = STEPS[index].say;
    text.textContent = s.all || (touch ? s.touch : s.keys);
    count.textContent = `${index + 1}/${STEPS.length}`;
    start = { progress: me.progress };
    timer = 0;
    eventDone = false;
    node.classList.remove('pop');
    void node.offsetWidth; // restart the little pop animation
    node.classList.add('pop');
  }
  next();

  return {
    node,
    onEvents(events) {
      const step = STEPS[index];
      if (step?.event && events.some((e) => step.event(e, me))) eventDone = true;
    },
    update(dt) {
      const step = STEPS[index];
      if (!step) return;
      timer += dt;
      const ctx = { race, me, start };
      const finished = eventDone || step.done?.(ctx) || (step.optional && timer > STEP_TIMEOUT);
      if (finished && timer > 1.5) next(); // give people a moment to read
    },
  };
}
