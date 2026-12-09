// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// One skate model per style, built from simple shapes.
import { geo, group, mat, mesh } from '../shared/three-kit.js';

const BOOT = 0x3a3a48;
const WHEEL = 0x222222;
const METAL = 0xcfd8dc;

const wheel = (x, z, r = 0.11) => {
  const w = mesh(geo.cyl(r, r, 0.08, 8), mat(WHEEL), x, 0.1, z);
  w.rotation.z = Math.PI / 2;
  return w;
};

const BUILDERS = {
  quad: () => group(
    mesh(geo.box(0.34, 0.22, 0.6), mat(0xe8505b), 0, 0.3, 0.05),
    wheel(-0.13, 0.25), wheel(0.13, 0.25), wheel(-0.13, -0.15), wheel(0.13, -0.15),
  ),
  inline: () => group(
    mesh(geo.box(0.3, 0.22, 0.6), mat(0x2b2d42), 0, 0.32, 0.05),
    mesh(geo.box(0.06, 0.08, 0.66), mat(METAL), 0, 0.17, 0.05),
    wheel(0, 0.3, 0.1), wheel(0, 0.1, 0.1), wheel(0, -0.1, 0.1), wheel(0, -0.3, 0.1),
  ),
  ice: () => group(
    mesh(geo.box(0.3, 0.26, 0.55), mat(0xf5f5f5), 0, 0.34, 0.05),
    mesh(geo.box(0.04, 0.16, 0.8), mat(METAL), 0, 0.12, 0.08),
  ),
  rocket: () => {
    const flame = mesh(geo.cone(0.12, 0.4, 6), mat(0xff9f1c, { emissive: 0xff6a00 }), 0, 0.3, -0.55);
    flame.rotation.x = -Math.PI / 2;
    flame.name = 'flame';
    return group(
      mesh(geo.box(0.34, 0.24, 0.6), mat(0x8d99ae), 0, 0.3, 0.05),
      mesh(geo.cyl(0.11, 0.11, 0.35, 8), mat(0xd90429), 0, 0.3, -0.3).rotateX(Math.PI / 2),
      wheel(-0.13, 0.22), wheel(0.13, 0.22), flame,
    );
  },
  treads: () => group(
    mesh(geo.box(0.38, 0.26, 0.62), mat(0x6b4f2a), 0, 0.34, 0.05),
    wheel(-0.16, 0.2, 0.17), wheel(0.16, 0.2, 0.17), wheel(-0.16, -0.18, 0.17), wheel(0.16, -0.18, 0.17),
  ),
};

export function buildSkate(styleId) {
  return (BUILDERS[styleId] || BUILDERS.quad)();
}
