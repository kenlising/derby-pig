// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// Pumpkin Hollow: a moonlit pumpkin patch with slime puddles and a graveyard gate.
export default {
  id: 'spooky',
  name: 'Pumpkin Hollow',
  desc: 'Spooky night race. Slime is sticky. Is that gate in the graveyard open?',
  decor: 'spooky',
  night: true,
  theme: {
    sky: 0x2b1f4a, ground: 0x2f3b2a, offroad: 0x3d4a33, road: 0x6b5a7a,
    curbA: 0xffa53a, curbB: 0x3a2a4a, wall: 0x4a3a2a, path: 0x5a4a3a, bush: 0x1f2a1a,
  },
  foodKinds: { small: 'candycorn', big: 'pumpkin' },
  width: 20,
  points: [
    [0, -130], [70, -120], [120, -80], [100, -20], [140, 30], [120, 100], [60, 120], [30, 70],
    [-20, 60], [-40, 120], [-100, 140], [-150, 90], [-130, 20], [-160, -50], [-110, -110], [-50, -140],
  ],
  shortcuts: [{ name: 'Graveyard Gate', from: [60, 120], to: [-40, 120], via: [[10, 152]], width: 8 }],
  food: [0.07, 0.2, 0.34, 0.5, 0.64, 0.8, 0.92],
  bigFood: [{ t: 0.27, lat: 0.85 }, { t: 0.72, lat: -0.85 }],
  boxes: [0.13, 0.43, 0.7],
  hazards: [
    { t: 0.17, lat: 0.3, r: 4.5, type: 'slime' },
    { t: 0.39, lat: -0.35, r: 4.5, type: 'slime' },
    { t: 0.55, lat: 0.2, r: 3.5, type: 'roll' },
    { t: 0.85, lat: -0.25, r: 5, type: 'slime' },
    { t: 0.47, lat: 0.45, r: 2.8, type: 'spring' },
    { t: 0.78, lat: 0.4, r: 3, type: 'slim' },
  ],
  // Obstacles that sweep across the road (see world/movers.js).
  movers: [{ t: 0.3, period: 5, icon: '🎃' }, { t: 0.62, period: 4.4, icon: '🎃' }],
};
