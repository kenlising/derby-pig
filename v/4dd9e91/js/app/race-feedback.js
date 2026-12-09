// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// Turns simulation events into sounds and pop-up messages for the player.
import { play } from '../audio/sfx.js';
import { FOODS } from '../config/food.js';
import { DEBUFFS, POWERUPS } from '../config/items.js';
import { skillOf } from '../racers/skills.js';

const FART_POWER = { perfect: 1.4, good: 1, poor: 0.6 };
const FART_TEXT = { perfect: '💨 MEGA FART!', good: '💨 FAAART!', poor: '💨 pfft...' };

export function createRaceFeedback(race, playerId, { toasts, hud, onSecret }) {
  const mine = (e) => e.racer === playerId;

  const HANDLERS = {
    count: () => play('count'),
    fart: (e) => {
      if (!mine(e)) return;
      play('fart', { power: FART_POWER[e.quality] });
      play('go');
      toasts.show(FART_TEXT[e.quality], 'big');
    },
    feed: (e) => mine(e) && play('feed'),
    eat: (e) => {
      if (!mine(e)) return;
      play('eat');
      toasts.show(`+ ${FOODS[e.food].name}`, 'small', 0.9);
    },
    box: (e) => mine(e) && play('box'),
    item: (e) => mine(e) && toasts.show(`${POWERUPS[e.item].icon} ${POWERUPS[e.item].name}`, 'good'),
    debuff: (e) => {
      if (!mine(e)) return;
      play('debuff');
      toasts.show(`${DEBUFFS[e.debuff].icon} ${DEBUFFS[e.debuff].name}`, 'bad');
    },
    blocked: (e) => mine(e) && toasts.show('🫧 Shield blocked it!', 'good'),
    useItem: (e) => {
      if (!mine(e)) return;
      play(e.item === 'thunder' ? 'zap' : 'whoosh');
      if (e.item === 'thunder') toasts.show('⚡ THUNDER OINK!', 'big');
    },
    skill: (e) => {
      if (!mine(e)) return;
      const skill = skillOf(race.racers[e.racer]);
      play('skill');
      toasts.show(`${skill.icon} ${skill.name.toUpperCase()}!`, 'good');
    },
    kernel: (e) => mine(e) && play('pew'),
    blast: (e) => !mine(e) && play('fart', { power: 0.5 }),
    pad: (e) => mine(e) && play('whoosh'),
    spring: (e) => mine(e) && play('boing'),
    slim: (e) => {
      if (!mine(e)) return;
      play('whoosh');
      toasts.show('💦 Workout! Slimmed down', 'good');
    },
    bonk: (e) => {
      if (!mine(e)) return;
      play('bonk');
      const say = { hit: ['💫 BONK! Watch the road!', 'bad'], blocked: ['🫧 Your shield took the bump!', 'good'], smash: ['💥 SMASHED right through!', 'good'] };
      toasts.show(...say[e.result]);
    },
    roll: (e) => {
      if (!mine(e)) return;
      play('whoosh');
      toasts.show('🎳 ROLL MODE! Bowl them over!', 'big');
    },
    cornHit: (e) => {
      if (mine(e)) {
        play('hit');
        toasts.show(e.shot === 'homing' ? '🎯 The truffle found you!' : e.shot === 'kernel' ? '🌽 Peppered!' : '🌽 Corn to the face!', 'bad');
      } else if (e.by === playerId) toasts.show('🎯 Direct hit!', 'good');
    },
    splat: (e) => mine(e) && toasts.show('🥧 Splat!', 'bad'),
    secret: (e) => {
      if (!mine(e)) return;
      play('secret');
      toasts.show(`🤫 SECRET FOUND: ${race.track.shortcuts[e.shortcut].name}!`, 'big', 2.4);
      hud.revealSecret(e.shortcut);
      onSecret(e.shortcut);
    },
    lap: (e) => {
      if (!mine(e)) return;
      play('lap');
      toasts.show(e.lap === race.laps ? '🔔 FINAL LAP!' : `LAP ${e.lap}/${race.laps}`, 'big');
    },
    finish: (e) => {
      if (!mine(e)) return;
      play('finish');
      toasts.show('🏁 FINISHED!', 'big', 2.5);
    },
    duelStart: () => play('duel'),
    duelResult: (e) => {
      if (e.a !== playerId && e.b !== playerId) return;
      play('hit');
      if (e.result !== 'steamroll') return;
      const other = race.racers[e.winner === playerId ? e.loser : e.winner];
      toasts.show(e.winner === playerId ? `🎳 STRIKE! You bowled over ${other.name}!` : `🎳 ${other.name} steamrolled you!`,
        e.winner === playerId ? 'good' : 'bad');
    },
  };

  return (events) => {
    for (const e of events) HANDLERS[e.type]?.(e);
  };
}
