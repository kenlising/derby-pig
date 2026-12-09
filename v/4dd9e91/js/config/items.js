// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// Mystery-box contents and the timed effects they cause.

// Power-ups are held until used.
export const POWERUPS = Object.freeze({
  turbo: { name: 'Truffle Turbo', icon: '🚀', desc: 'A burst of speed.' },
  mud: { name: 'Mud Pie', icon: '🥧', desc: 'Drop a sticky pie behind you.' },
  corn: { name: 'Corn Cannon', icon: '🌽', desc: 'Fire a corn cob down the track.' },
  shield: { name: 'Bubble Shield', icon: '🫧', desc: 'Blocks the next hit, debuff or duel.' },
  snack: { name: 'Snack Pack', icon: '🍩', desc: '+30 energy. Careful not to overeat!' },
  stink: { name: 'Stink Bomb', icon: '🦨', desc: 'Makes every pig ahead dizzy.' },
  gatling: { name: 'Corn Gatling', icon: '🌪️', desc: 'Spit a spray of corn kernels. Eat corn to load it!' },
  homing: { name: 'Homing Truffle', icon: '🎯', desc: 'A truffle that chases the pig ahead.' },
  megafart: { name: 'Mega Fart', icon: '💨', desc: 'Huge boost; pigs right behind you get dizzy.' },
  ghost: { name: 'Ghost Pig', icon: '👻', desc: 'Pass through pigs and shots for a few seconds.' },
  thunder: { name: 'Thunder Oink', icon: '⚡', desc: 'Stuns every pig close to you.' },
});

// Debuffs hit you the moment you open the box.
export const DEBUFFS = Object.freeze({
  hiccups: { name: 'Hiccups!', icon: '😵', duration: 3 },
  sleepy: { name: 'Sleepy...', icon: '😴', duration: 2.5 },
  topsy: { name: 'Topsy-Turvy!', icon: '🙃', duration: 3 },
  rumbly: { name: 'Rumbly Tummy!', icon: '🤢', energyLoss: 20 },
  butterfingers: { name: 'Butterfingers!', icon: '🫠', desc: 'You dropped your item.' },
  bloated: { name: 'Bloated!', icon: '🎈', energyGain: 28 },
});

export const POWERUP_IDS = Object.freeze(Object.keys(POWERUPS));
export const DEBUFF_IDS = Object.freeze(Object.keys(DEBUFFS));

// Timed effects. Same effect never stacks: re-applying only refreshes its timer.
// `negative` effects are blocked (and the shield popped) by a Bubble Shield.
// `untouchable` pigs skip collisions, duels and shots.
// `steamroll` pigs automatically win duels against pigs that don't have it.
export const EFFECTS = Object.freeze({
  boost: { speed: 1.45, accel: 2.5 },
  // Roll pads curl a pig into a ball: fast, and it bowls over non-rolling pigs.
  rolling: { speed: 1.25, accel: 2.2, steamroll: true },
  charge: { speed: 1.15, accel: 1.8, steamroll: true }, // Truffle's Body Slam
  ghost: { untouchable: true },
  blaze: { speed: 1.2, accel: 2 }, // Pepper's Hot Sauce: no sticky or muddy slowdowns
  hop: { untouchable: true }, // Dottie's Hop
  gatling: {}, // spitting corn kernels
  shield: {},
  workout: {}, // just stepped off a slimming platform
  spin: { speed: 0.3, noControl: true, negative: true },
  stun: { speed: 0.15, noControl: true, negative: true },
  slow: { speed: 0.65, negative: true },
  sleepy: { speed: 0.72, negative: true },
  hiccups: { stutter: true, negative: true },
  topsy: { reverseSteer: true, negative: true },
  dizzy: { speed: 0.85, wobble: true, negative: true },
  // Track surfaces (not blocked by shields):
  mudded: { speed: 0.6 },
  sticky: { speed: 0.55 },
  icy: { grip: 0.12 },
});

export const isUntouchable = (r) => !!(r.effects.ghost || r.effects.hop);
export const isSteamroller = (r) => !!(r.effects.rolling || r.effects.charge);

/** Pigs at the back get better items (rank01: 0 = leader, 1 = last). */
export function powerupWeights(rank01) {
  return {
    turbo: 1 + 3 * rank01,
    corn: 1 + 2 * rank01,
    mud: 3 - 2 * rank01,
    shield: 2,
    snack: 1.5,
    stink: 0.4 + 2 * rank01,
    gatling: 0.6 + rank01,
    homing: 0.3 + 2 * rank01,
    megafart: 0.5 + 1.5 * rank01,
    ghost: 1.2,
    thunder: 0.3 + 1.2 * rank01,
  };
}
