// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// Coconut Cove: wide sandy roads, sand traps and a hidden sea cave.
export default {
  id: 'beach',
  name: 'Coconut Cove',
  desc: 'Sunny and wide. Sand traps slow you down. Listen for the waves in the sea cave...',
  decor: 'beach',
  theme: {
    sky: 0x8fd3ff, ground: 0x3fb7c9, offroad: 0xf2dca0, road: 0xe8c98a,
    curbA: 0xffffff, curbB: 0x2a9df4, wall: 0xc08a4a, path: 0x6fc6d6, bush: 0x2f9e44,
  },
  foodKinds: { small: 'melon', big: 'coconut' },
  width: 24,
  points: [
    [0, -120], [90, -125], [160, -90], [170, -20], [130, 30], [160, 80], [140, 140], [70, 160],
    [10, 130], [-40, 160], [-110, 150], [-160, 90], [-150, 20], [-100, -10], [-150, -70], [-100, -115],
  ],
  shortcuts: [{ name: 'Sea Cave', from: [-150, 20], to: [-150, -70], via: [[-188, -25]], width: 9 }],
  food: [0.08, 0.22, 0.38, 0.52, 0.68, 0.84],
  bigFood: [{ t: 0.3, lat: -0.85 }, { t: 0.6, lat: 0.85 }],
  boxes: [0.15, 0.45, 0.76],
  hazards: [
    { t: 0.12, lat: -0.35, r: 5, type: 'sand' },
    { t: 0.34, lat: 0.4, r: 5, type: 'sand' },
    { t: 0.56, lat: -0.2, r: 3.5, type: 'roll' },
    { t: 0.66, lat: 0.3, r: 5.5, type: 'sand' },
    { t: 0.9, lat: 0, r: 3, type: 'pad' },
    { t: 0.5, lat: 0.45, r: 2.8, type: 'spring' },
    { t: 0.71, lat: -0.45, r: 3, type: 'slim' },
  ],
  // Obstacles that sweep across the road (see world/movers.js).
  movers: [{ t: 0.25, period: 4.8, icon: '🦀' }, { t: 0.8, period: 4, icon: '🦀' }],
};
