// Every gameplay number lives here, so balancing happens in one place.
const freeze = (o) => Object.freeze(o);

export const TUNING = freeze({
  step: 1 / 60,
  laps: 3,
  racerCount: 6,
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
    drainPerSec: 1.4,
    boostDrainMul: 1.5,
  }),

  // Seconds of boost from the starting fart, by how well the pig was fed.
  fart: freeze({ perfect: 2.4, good: 1.4, poor: 0.6, launchSpeed: 0.35 }),

  duel: freeze({ choiceTime: 5, revealTime: 1.6, cooldown: 4, cpuCooldown: 2.5, startGrace: 3 }),

  // Roll pads: how long a pig stays curled up as a ball.
  rollTime: 3,

  items: freeze({
    boxRespawn: 5,
    foodRespawn: 8,
    debuffChance: 0.25,
    pickupRadius: 1.3,
    turboTime: 1.6,
    shieldTime: 8,
    snackEnergy: 30,
    stinkRange: 90,
    stinkTime: 2.2,
    cornSpeed: 60,
    cornLife: 3,
    cornHitTime: 1.1,
    pieLife: 25,
    pieSlowTime: 1.6,
    pieRadius: 2.2,
  }),
});
