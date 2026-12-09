// The pig roster. `mods` multiply base stats; `perks` are special rules.
export const PIGS = Object.freeze([
  {
    id: 'rosie', name: 'Rosie', color: 0xff9ab8, snout: 0xf07898,
    trait: 'All-Rounder', desc: 'Good at everything, great at nothing.',
    mods: {}, perks: {},
  },
  {
    id: 'truffle', name: 'Truffle', color: 0x4a3f4f, snout: 0x7a6a80,
    trait: 'Heavyweight', desc: 'Hard to push around. Wins tied duels.',
    mods: { mass: 1.4, accel: 0.9, maxSpeed: 1.02 }, perks: { winsTies: true },
  },
  {
    id: 'dottie', name: 'Dottie', color: 0xfaf0dc, snout: 0xf0b8a8, spots: 0x6b4b3a,
    trait: 'Lightweight', desc: 'Quick off the line and nimble in turns.',
    mods: { accel: 1.15, turnRate: 1.1, mass: 0.8, maxSpeed: 0.98 }, perks: {},
  },
  {
    id: 'goldie', name: 'Goldie', color: 0xf2c14e, snout: 0xe0a030,
    trait: 'Iron Stomach', desc: 'Gets hungry slower and gets more from food.',
    mods: { drain: 0.75, foodGain: 1.2 }, perks: {},
  },
  {
    id: 'bluebell', name: 'Bluebell', color: 0x7fb2e5, snout: 0x5a90c8,
    trait: 'Lucky Snout', desc: 'Mystery boxes rarely hand out debuffs.',
    mods: {}, perks: { debuffChanceMul: 0.4 },
  },
  {
    id: 'mossy', name: 'Mossy', color: 0x8cc47a, snout: 0x6aa458,
    trait: 'Gassy', desc: 'Bigger farts: a stronger start and longer boosts.',
    mods: { boostTime: 1.3 }, perks: { fartMul: 1.5 },
  },
]);

export const getPig = (id) => PIGS.find((p) => p.id === id) || PIGS[0];
