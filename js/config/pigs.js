// The pig roster. `mods` multiply base stats; `perks` are special rules;
// `skill` is the pig's own active ability (key E or the 🐽 button), cooldown in seconds.
export const PIGS = Object.freeze([
  {
    id: 'rosie', name: 'Rosie', color: 0xff9ab8, snout: 0xf07898,
    trait: 'All-Rounder', desc: 'Good at everything, great at nothing.',
    mods: {}, perks: {},
    skill: { id: 'pep', name: 'Pep Talk', icon: '💪', desc: 'Shake off bad effects and dash ahead.', cooldown: 14 },
  },
  {
    id: 'truffle', name: 'Truffle', color: 0x4a3f4f, snout: 0x7a6a80,
    trait: 'Heavyweight', desc: 'Hard to push around. Wins tied duels.',
    mods: { mass: 1.4, accel: 0.9, maxSpeed: 1.02 }, perks: { winsTies: true },
    skill: { id: 'slam', name: 'Body Slam', icon: '🦏', desc: 'Charge for 2.5 s and win every bump.', cooldown: 16 },
  },
  {
    id: 'dottie', name: 'Dottie', color: 0xfaf0dc, snout: 0xf0b8a8, spots: 0x6b4b3a,
    trait: 'Lightweight', desc: 'Quick off the line and nimble in turns.',
    mods: { accel: 1.15, turnRate: 1.1, mass: 0.8, maxSpeed: 0.98 }, perks: {},
    skill: { id: 'hop', name: 'Hop', icon: '🦘', desc: 'Jump over pigs, shots and puddles.', cooldown: 10 },
  },
  {
    id: 'goldie', name: 'Goldie', color: 0xf2c14e, snout: 0xe0a030,
    trait: 'Iron Stomach', desc: 'Gets hungry slower and gets more from food.',
    mods: { drain: 0.75, foodGain: 1.2 }, perks: {},
    skill: { id: 'gobble', name: 'Perfect Gobble', icon: '🍽️', desc: 'Snap your energy into the perfect zone.', cooldown: 18 },
  },
  {
    id: 'bluebell', name: 'Bluebell', color: 0x7fb2e5, snout: 0x5a90c8,
    trait: 'Lucky Snout', desc: 'Mystery boxes rarely hand out debuffs.',
    mods: {}, perks: { debuffChanceMul: 0.4 },
    skill: { id: 'lucky', name: 'Lucky Dip', icon: '🍀', desc: 'Pull a fresh power-up out of thin air.', cooldown: 18 },
  },
  {
    id: 'mossy', name: 'Mossy', color: 0x8cc47a, snout: 0x6aa458,
    trait: 'Gassy', desc: 'Bigger farts: a stronger start and longer boosts.',
    mods: { boostTime: 1.3 }, perks: { fartMul: 1.5 },
    skill: { id: 'jet', name: 'Fart Jet', icon: '🌬️', desc: 'Jet forward; pigs behind you get dizzy.', cooldown: 15 },
  },
]);

export const getPig = (id) => PIGS.find((p) => p.id === id) || PIGS[0];

/** Seconds after the start before skills can first be used. */
export const SKILL_FIRST_READY = 6;
