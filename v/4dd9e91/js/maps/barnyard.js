// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// Barnyard Loop: muddy farm roads with a hidden hay tunnel.
export default {
  id: 'barnyard',
  name: 'Barnyard Loop',
  desc: 'Muddy farm roads. A hay tunnel hides somewhere up north...',
  decor: 'farm',
  theme: {
    sky: 0x9fd8ff, ground: 0x6fbf4a, offroad: 0x86c95a, road: 0xc9a878,
    curbA: 0xffffff, curbB: 0xd9534f, wall: 0x8b5a2b, path: 0x9a7448, bush: 0xd9b45a,
  },
  foodKinds: { small: 'apple', big: 'corn' },
  width: 22,
  points: [
    [0, -110], [70, -115], [125, -85], [140, -25], [110, 25], [50, 35], [30, 75], [55, 120],
    [15, 150], [-45, 140], [-65, 95], [-115, 80], [-145, 25], [-135, -55], [-80, -100],
  ],
  shortcuts: [{ name: 'Hay Tunnel', from: [30, 75], to: [-65, 95], via: [[-5, 90], [-40, 96]], width: 9 }],
  food: [0.08, 0.22, 0.36, 0.52, 0.68, 0.84],
  bigFood: [{ t: 0.3, lat: 0.85 }, { t: 0.76, lat: -0.85 }],
  boxes: [0.15, 0.45, 0.78],
  hazards: [
    { t: 0.12, lat: 0.35, r: 4, type: 'mud' },
    { t: 0.28, lat: -0.4, r: 4.5, type: 'mud' },
    { t: 0.6, lat: 0.1, r: 5, type: 'mud' },
    { t: 0.9, lat: -0.3, r: 4, type: 'mud' },
    { t: 0.5, lat: 0.3, r: 3.5, type: 'roll' },
    { t: 0.64, lat: -0.45, r: 2.8, type: 'spring' },
    { t: 0.2, lat: 0.4, r: 3, type: 'slim' },
  ],
  // Obstacles that sweep across the road (see world/movers.js).
  movers: [{ t: 0.4, period: 5, icon: '🌾' }, { t: 0.72, period: 4.2, icon: '🌾' }],
};
