// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// 3D models for food and mystery boxes.
import { canvasTexture, geo, group, mat, mesh, scaled, THREE } from '../shared/three-kit.js';

const FOOD = {
  apple: () => group(mesh(geo.sphere(0.6), mat(0xe53935), 0, 0, 0), mesh(geo.cyl(0.05, 0.05, 0.3), mat(0x5d4037), 0, 0.65, 0)),
  corn: () => group(
    mesh(geo.cyl(0.4, 0.4, 1.6, 8), mat(0xffd54f), 0, 0, 0),
    mesh(geo.cone(0.5, 1.2, 6), mat(0x7cb342), 0, -0.5, 0.2).rotateX(0.4),
  ).rotateZ(Math.PI / 2.5),
  gumdrop: () => mesh(geo.cone(0.6, 0.9, 10), mat(0x9c27b0), 0, 0, 0),
  cupcake: () => group(
    mesh(geo.cyl(0.6, 0.45, 0.6, 10), mat(0xffb74d), 0, -0.2, 0),
    mesh(geo.sphere(0.65), mat(0xff80ab), 0, 0.3, 0),
    mesh(geo.sphere(0.18), mat(0xd50000), 0, 0.95, 0),
  ),
  berry: () => mesh(geo.sphere(0.5), mat(0x5e35b1), 0, 0, 0),
  melon: () => group(
    mesh(geo.cyl(0.7, 0.7, 0.25, 10, Math.PI), mat(0x43a047), 0, 0, 0).rotateX(Math.PI / 2),
    mesh(geo.cyl(0.6, 0.6, 0.27, 10, Math.PI), mat(0xff5252), 0, 0, 0).rotateX(Math.PI / 2),
  ),
  coconut: () => group(mesh(geo.sphere(0.7), mat(0x6d4c41)), mesh(geo.sphere(0.15), mat(0x3e2723), 0, 0.2, 0.6)),
  candycorn: () => group(
    mesh(geo.cyl(0.45, 0.55, 0.35, 8), mat(0xffd600), 0, -0.35, 0),
    mesh(geo.cyl(0.3, 0.45, 0.35, 8), mat(0xff8f00), 0, 0, 0),
    mesh(geo.cone(0.3, 0.4, 8), mat(0xffffff), 0, 0.37, 0),
  ),
  pumpkin: () => group(
    scaled(mesh(geo.sphere(0.8), mat(0xff8c1a)), 1, 0.75, 1),
    mesh(geo.cyl(0.08, 0.1, 0.4, 6), mat(0x4e7a27), 0, 0.7, 0),
  ),
  pepper: () => group(
    mesh(geo.capsule(0.25, 0.7), mat(0xe53935), 0, 0, 0).rotateZ(0.4),
    mesh(geo.cyl(0.06, 0.08, 0.3, 6), mat(0x2e7d32), -0.25, 0.6, 0),
  ),
  yam: () => mesh(geo.capsule(0.4, 0.8), mat(0xc0662b), 0, 0, 0).rotateZ(Math.PI / 2),
  pie: () => group(
    mesh(geo.cyl(0.9, 0.7, 0.4, 12), mat(0xc58b4c), 0, 0, 0),
    mesh(geo.cyl(0.8, 0.8, 0.1, 12), mat(0x8e2430), 0, 0.22, 0),
  ),
};

export function buildFood(type) {
  return (FOOD[type] || FOOD.apple)();
}

/** One material per race, shared by all its boxes (freed with the race). */
export function createBoxMaterial() {
  return new THREE.MeshLambertMaterial({
    transparent: true,
    opacity: 0.9,
    map: canvasTexture(64, (ctx, size) => {
      const grad = ctx.createLinearGradient(0, 0, size, size);
      grad.addColorStop(0, '#ffde59');
      grad.addColorStop(1, '#ff66c4');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 48px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('?', size / 2, size / 2 + 3);
    }),
  });
}

export const buildMysteryBox = (material) => mesh(geo.box(1.5, 1.5, 1.5), material);

export const buildCornShot = () => buildFood('corn');
export const buildKernel = () => mesh(geo.ball(0.28), mat(0xffd54f, { emissive: 0x664400, smooth: true }));
/** Homing truffle: a dark lumpy ball with a little red target glow. */
export const buildHomingShot = () => group(
  mesh(geo.ball(0.6), mat(0x3b2a22, { smooth: true })),
  mesh(geo.ball(0.22), mat(0xff3b3b, { emissive: 0xaa0000 }), 0, 0.45, 0),
);
export const buildPie = () => group(mesh(geo.disc(2.2), mat(0x5d3a1a), 0, 0.22, 0), mesh(geo.sphere(0.7), mat(0x7b4a24), 0, 0.3, 0));
