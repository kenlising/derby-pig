// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// Magma Mountain: rocky switchbacks, sticky lava crust and a lava tube shortcut.
export default {
  id: 'volcano',
  name: 'Magma Mountain',
  desc: 'Hot, rocky and twisty. Two roll pads! Lava crust sticks to your skates.',
  decor: 'volcano',
  theme: {
    sky: 0xf2a679, ground: 0x4a3530, offroad: 0x5e4339, road: 0x2e2a2a,
    curbA: 0xffd23f, curbB: 0x1d1d1d, wall: 0x2a1f1c, path: 0x7a2a12, bush: 0x3a2a22,
  },
  foodKinds: { small: 'pepper', big: 'yam' },
  width: 21,
  points: [
    [0, -110], [80, -130], [150, -100], [170, -30], [120, 10], [60, -10], [20, 30], [60, 80], [130, 90],
    [140, 150], [70, 180], [-10, 160], [-60, 110], [-120, 130], [-170, 80], [-150, 0], [-90, -30],
    [-120, -90], [-60, -120],
  ],
  shortcuts: [{ name: 'Lava Tube', from: [170, -30], to: [130, 90], via: [[200, 30]], width: 8 }],
  food: [0.06, 0.18, 0.31, 0.45, 0.58, 0.72, 0.86],
  bigFood: [{ t: 0.4, lat: -0.85 }, { t: 0.8, lat: 0.85 }],
  boxes: [0.1, 0.38, 0.65, 0.9],
  hazards: [
    { t: 0.14, lat: 0.3, r: 4.5, type: 'lava' },
    { t: 0.24, lat: -0.3, r: 3.5, type: 'roll' },
    { t: 0.5, lat: 0.35, r: 4.5, type: 'lava' },
    { t: 0.62, lat: 0, r: 3, type: 'pad' },
    { t: 0.78, lat: 0.3, r: 3.5, type: 'roll' },
    { t: 0.95, lat: -0.3, r: 4.5, type: 'lava' },
    { t: 0.55, lat: -0.45, r: 2.8, type: 'spring' },
    { t: 0.44, lat: 0.4, r: 3, type: 'slim' },
  ],
  // Obstacles that sweep across the road (see world/movers.js).
  movers: [{ t: 0.3, period: 4.6, icon: '🪨' }, { t: 0.7, period: 5.4, icon: '🪨' }],
};
