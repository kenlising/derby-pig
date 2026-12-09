// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// Sugar Rush Speedway: fast candy roads, sticky syrup and boost pads.
export default {
  id: 'sugar',
  name: 'Sugar Rush Speedway',
  desc: 'Fast and sweet. Boost pads, syrup traps and a cookie crumble pass.',
  decor: 'candy',
  theme: {
    sky: 0xffd6ec, ground: 0xf7a8c8, offroad: 0xfbc4da, road: 0x7a4a33,
    curbA: 0xffffff, curbB: 0xff5a8a, wall: 0xff8fb8, path: 0xd9a066, bush: 0xfff0f6,
  },
  foodKinds: { small: 'gumdrop', big: 'cupcake' },
  width: 24,
  points: [
    [0, -100], [90, -100], [150, -60], [160, 10], [120, 60], [150, 110], [110, 160], [30, 150],
    [-20, 110], [-70, 150], [-140, 120], [-160, 40], [-120, -20], [-140, -80], [-80, -115],
  ],
  shortcuts: [{ name: 'Cookie Crumble Pass', from: [30, 150], to: [-70, 150], via: [[-20, 172]], width: 9 }],
  food: [0.1, 0.25, 0.4, 0.55, 0.7, 0.86],
  bigFood: [{ t: 0.33, lat: -0.85 }, { t: 0.8, lat: 0.85 }],
  boxes: [0.18, 0.48, 0.74],
  hazards: [
    { t: 0.05, lat: 0, r: 3, type: 'pad' },
    { t: 0.22, lat: 0.4, r: 4.5, type: 'syrup' },
    { t: 0.44, lat: -0.5, r: 3, type: 'pad' },
    { t: 0.62, lat: -0.2, r: 5, type: 'syrup' },
    { t: 0.93, lat: 0.45, r: 3, type: 'pad' },
    { t: 0.32, lat: 0.4, r: 3.5, type: 'roll' },
    { t: 0.52, lat: 0.45, r: 2.8, type: 'spring' },
    { t: 0.85, lat: -0.4, r: 3, type: 'slim' },
  ],
  // Obstacles that sweep across the road (see world/movers.js).
  movers: [{ t: 0.36, period: 4.4, icon: '🍬' }, { t: 0.67, period: 5.2, icon: '🍬' }],
};
