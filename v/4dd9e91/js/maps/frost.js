// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// Frosty Hollow: twisty snow roads, slippery ice and a secret ice cave.
export default {
  id: 'frost',
  name: 'Frosty Hollow',
  desc: 'Twisty and slippery. Ice skates help here. Where does the ice cave go?',
  decor: 'frost',
  theme: {
    sky: 0xcfe6f5, ground: 0xf2f7fb, offroad: 0xdfeaf2, road: 0x8aa4b8,
    curbA: 0xffffff, curbB: 0x3d7fc4, wall: 0x6f8ea6, path: 0xa8d8f0, bush: 0xffffff,
  },
  foodKinds: { small: 'berry', big: 'pie' },
  width: 20,
  points: [
    [0, -120], [80, -130], [140, -100], [130, -40], [70, -20], [60, 30], [120, 60], [130, 120],
    [70, 160], [0, 140], [-30, 90], [-90, 110], [-150, 70], [-140, -10], [-90, -40], [-110, -100], [-60, -130],
  ],
  shortcuts: [{ name: 'Ice Cave', from: [130, -40], to: [120, 60], via: [[155, 0], [148, 35]], width: 8 }],
  food: [0.07, 0.2, 0.34, 0.5, 0.64, 0.8, 0.92],
  bigFood: [{ t: 0.42, lat: 0.85 }, { t: 0.72, lat: -0.85 }],
  boxes: [0.12, 0.44, 0.7],
  hazards: [
    { t: 0.16, lat: -0.3, r: 5, type: 'ice' },
    { t: 0.38, lat: 0.3, r: 5.5, type: 'ice' },
    { t: 0.58, lat: 0, r: 6, type: 'ice' },
    { t: 0.86, lat: 0.35, r: 5, type: 'ice' },
    { t: 0.27, lat: -0.35, r: 3.5, type: 'roll' },
    { t: 0.54, lat: -0.45, r: 2.8, type: 'spring' },
    { t: 0.94, lat: 0.4, r: 3, type: 'slim' },
  ],
  // Obstacles that sweep across the road (see world/movers.js).
  movers: [{ t: 0.47, period: 5.5, icon: '⛄' }, { t: 0.76, period: 4.6, icon: '⛄' }],
};
