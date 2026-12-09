// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// Pads you want to spot from far away: raised, glowing platforms with a
// floating sign. Boost pads have arrows racing forward, slimming platforms a
// rolling treadmill, spring pads a coil, roll pads spinning rings.
import { THREE, canvasTexture, geo, group, mat, mesh } from '../shared/three-kit.js';
import { trackPointAt } from '../world/track.js';

const LOOK = {
  pad: { base: 0xffb000, glow: 0xff7b00, sign: '🚀' },
  slim: { base: 0xff6fae, glow: 0xff2f86, sign: '💦' },
  spring: { base: 0x30c0ff, glow: 0x0a8ad8, sign: '🦘' },
  roll: { base: 0x8e44ad, glow: 0xc070ff, sign: '🎳' },
};
export const isPad = (type) => !!LOOK[type];

const signs = new Map();
function signMaterial(emoji) {
  if (!signs.has(emoji)) {
    const map = canvasTexture(128, (ctx, size) => {
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.beginPath();
      ctx.arc(size / 2, size / 2, size * 0.46, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 8;
      ctx.strokeStyle = '#2b1d2a';
      ctx.stroke();
      ctx.font = `${size * 0.55}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(emoji, size / 2, size * 0.54);
    });
    signs.set(emoji, new THREE.SpriteMaterial({ map, depthWrite: false }));
  }
  return signs.get(emoji);
}

/** Flat triangle pointing along +z. */
function chevron(size, material) {
  const shape = new THREE.Shape();
  shape.moveTo(-size, -size * 0.3);
  shape.lineTo(0, size * 0.5);
  shape.lineTo(size, -size * 0.3);
  shape.lineTo(size * 0.6, -size * 0.5);
  shape.lineTo(0, size * 0.05);
  shape.lineTo(-size * 0.6, -size * 0.5);
  const g = new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2).rotateY(Math.PI);
  return new THREE.Mesh(g, material);
}

/** One pad: { node, update(time) }. */
export function buildPad(h, track) {
  const look = LOOK[h.type];
  const p = trackPointAt(track, h.s);
  const glow = new THREE.MeshLambertMaterial({ color: look.base, emissive: look.glow, emissiveIntensity: 0.5 });
  const platform = group(
    mesh(geo.cyl(h.r, h.r * 1.08, 0.45, 24), mat(look.base), 0, 0.22, 0),
    mesh(geo.disc(h.r * 0.92), glow, 0, 0.46, 0),
  );
  const rim = mesh(geo.torus(h.r * 1.02, 0.16), glow, 0, 0.46, 0);
  rim.rotation.x = Math.PI / 2;
  const deco = group();
  deco.position.y = 0.5;
  const sign = new THREE.Sprite(signMaterial(look.sign));
  sign.scale.setScalar(3.6);
  const node = group(platform, rim, deco, sign);
  node.position.set(h.x, 0, h.z);
  node.rotation.y = Math.atan2(p.tx, p.tz); // local +z points down the road

  const moving = [];
  if (h.type === 'pad' || h.type === 'slim') {
    // Boost: arrows dash forward. Slim: treadmill stripes roll backwards.
    const stripeMat = mat(h.type === 'pad' ? 0xffffff : 0xffe0f0, { emissive: h.type === 'pad' ? 0x996600 : 0x803050 });
    for (let i = 0; i < 3; i++) {
      const m = h.type === 'pad'
        ? chevron(h.r * 0.45, stripeMat)
        : mesh(geo.box(h.r * 1.3, 0.04, 0.35), stripeMat, 0, 0, 0);
      deco.add(m);
      moving.push(m);
    }
  } else if (h.type === 'spring') {
    for (const y of [0.1, 0.4, 0.7]) {
      const coil = mesh(geo.torus(h.r * 0.45, 0.14), mat(0xd8f4ff, { emissive: 0x204050 }), 0, y, 0);
      coil.rotation.x = Math.PI / 2;
      deco.add(coil);
    }
    deco.add(mesh(geo.cyl(h.r * 0.6, h.r * 0.6, 0.25, 16), mat(0x30c0ff, { emissive: 0x0a3a55 }), 0, 0.9, 0));
  } else {
    for (const k of [0.45, 0.75]) {
      const ring = mesh(geo.torus(h.r * k, 0.18), mat(0xf5d0ff, { emissive: 0x8040a0 }), 0, 0.05, 0);
      ring.rotation.x = Math.PI / 2;
      deco.add(ring);
      moving.push(ring);
    }
  }

  function update(time) {
    glow.emissiveIntensity = 0.45 + Math.sin(time * 5) * 0.3;
    sign.position.y = 5 + Math.sin(time * 2 + h.x) * 0.35;
    const span = h.r * 1.4;
    moving.forEach((m, i) => {
      if (h.type === 'roll') {
        m.rotation.z = time * (i ? -2 : 2);
        return;
      }
      const dir = h.type === 'pad' ? 1 : -1;
      const f = ((time * (h.type === 'pad' ? 1.6 : 0.8) * dir + i / 3) % 1 + 1) % 1;
      m.position.z = (f - 0.5) * span;
      m.visible = Math.abs(m.position.z) < h.r * 0.75;
    });
    if (h.type === 'spring') deco.scale.y = 1 + Math.sin(time * 6) * 0.12;
  }
  return { node, update };
}
