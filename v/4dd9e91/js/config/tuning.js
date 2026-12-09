// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// Every gameplay number lives here, so balancing happens in one place.
const freeze = (o) => Object.freeze(o);

export const TUNING = freeze({
  step: 1 / 60,
  laps: 3,
  racerCount: 8, // phones stay smooth and roads stay readable with 8
  raceTimeLimit: 480,

  racer: freeze({
    radius: 1.4,
    maxSpeed: 30,
    accel: 15,
    turnRate: 2.2,
    grip: 7,
    brake: 36,
    coastDrag: 7,
    reverseMax: 9,
    overspeedDecel: 14,
    wallScrape: 1.2,
  }),

  track: freeze({
    sampleSpacing: 2,
    wallMargin: 7,
    offroadSpeed: 0.55,
    offroadSpeedImmune: 0.92,
    shortcutSpeed: 0.88,
  }),

  // Energy (hunger) meter. Too little = weak, too much = heavy and lazy.
  hunger: freeze({
    max: 120,
    weakBelow: 45,
    heavyAbove: 85,
    perfectMin: 57,
    perfectMax: 73,
    feedPerPress: 2.6,
    feedingTime: 5,
    countdownTime: 2.5,
    drainPerSec: 3,
    boostDrainMul: 1.5,
  }),

  // Seconds of boost from the starting fart, by how well the pig was fed.
  fart: freeze({ perfect: 2.4, good: 1.4, poor: 0.6, launchSpeed: 0.35 }),

  duel: freeze({ choiceTime: 5, revealTime: 1.6, cooldown: 4, cpuCooldown: 2.5, startGrace: 3 }),

  // Roll pads: how long a pig stays curled up as a ball.
  rollTime: 3,

  // Spring pads bounce a pig over everything; moving obstacles knock pigs into a spin.
  spring: freeze({ hop: 0.8, boost: 0.7 }),
  // Slimming platforms: a quick workout burns energy off (great when heavy).
  slim: freeze({ energy: 24, cooldown: 1.5 }),
  movers: freeze({ radius: 2.4, spin: 0.9, safeTime: 1.5, shove: 3 }),

  items: freeze({
    boxRespawn: 5,
    // Food drops at random spots: a shadow shows where, then it falls from the sky.
    foodRespawn: freeze({ min: 1.5, max: 3 }),
    foodDropTime: 1.2,
    foodPerSpot: 4, // pieces of food on the road for each food spot on the map
    foodSpread: 0.72, // how far from the middle of the road food can land (0..1)
    debuffChance: 0.25,
    pickupRadius: 1.3,
    turboTime: 1.6,
    shieldTime: 8,
    snackEnergy: 30,
    stinkRange: 90,
    stinkTime: 2.2,
    // Things that fly down the track: speed, life (s), and how long a hit spins you.
    shots: freeze({
      corn: freeze({ speed: 60, life: 3, spin: 1.1 }),
      kernel: freeze({ speed: 78, life: 1.1, spin: 0.35, spread: 0.18 }),
      homing: freeze({ speed: 54, life: 5, spin: 1.4, steer: 10 }),
    }),
    gatlingTime: 1.6,
    kernelEvery: 0.11,
    megafartTime: 2.2,
    megafartRange: 30,
    megafartDizzy: 1.8,
    ghostTime: 3.5,
    thunderRange: 24,
    thunderStun: 0.9,
    cornFoods: freeze(['corn', 'candycorn']), // eating these loads a Corn Gatling
    pieLife: 25,
    pieSlowTime: 1.6,
    pieRadius: 2.2,
  }),
});
