// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// Particle effects: fart clouds, food crumbs, sparkles, dust. Pooled for speed.
import { THREE, geo, group } from '../shared/three-kit.js';

const POOL_SIZE = 140;

const STYLES = {
  fart: { color: 0x9acd32, size: 0.6, grow: 1.6, life: 1.1, rise: 0.6, spread: 2 },
  bigFart: { color: 0x7fb02a, size: 0.8, grow: 2.2, life: 1.4, rise: 0.8, spread: 3 },
  crumb: { color: 0xffd54f, size: 0.35, grow: 0, life: 0.6, rise: 4, spread: 4 },
  sparkle: { color: 0xffffff, size: 0.4, grow: 0.5, life: 0.7, rise: 3, spread: 6 },
  splat: { color: 0x6b4423, size: 0.6, grow: 0.5, life: 0.8, rise: 2, spread: 5 },
  dust: { color: 0xe0d6c0, size: 0.5, grow: 1.2, life: 0.5, rise: 0.5, spread: 1 },
  confetti: { colors: [0xff5c8a, 0xffd54f, 0x4fc3f7, 0x81c784, 0xba68c8], size: 0.25, grow: 0, life: 1.6, rise: 7, spread: 9 },
  zap: { color: 0xfff59d, size: 0.45, grow: 0.3, life: 0.45, rise: 1, spread: 40 },
};

export function createFxView() {
  const root = group();
  const parts = [];
  for (let i = 0; i < POOL_SIZE; i++) {
    const m = new THREE.Mesh(geo.sphere(1), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }));
    m.visible = false;
    root.add(m);
    parts.push({ mesh: m, life: 0, max: 1, vx: 0, vy: 0, vz: 0, size: 1, grow: 0 });
  }
  let next = 0;

  function spawn(kind, x, y, z, count = 6) {
    const st = STYLES[kind];
    for (let k = 0; k < count; k++) {
      const p = parts[next];
      next = (next + 1) % POOL_SIZE;
      p.life = p.max = st.life * (0.7 + Math.random() * 0.6);
      p.size = st.size * (0.7 + Math.random() * 0.6);
      p.grow = st.grow;
      p.vx = (Math.random() - 0.5) * st.spread;
      p.vz = (Math.random() - 0.5) * st.spread;
      p.vy = st.rise * (0.5 + Math.random());
      p.mesh.material.color.setHex(st.colors ? st.colors[k % st.colors.length] : st.color);
      p.mesh.position.set(x, y, z);
      p.mesh.visible = true;
    }
  }

  function update(dt) {
    for (const p of parts) {
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.mesh.visible = false;
        continue;
      }
      const age = 1 - p.life / p.max;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.scale.setScalar(p.size * (1 + p.grow * age));
      p.mesh.material.opacity = 0.7 * (1 - age);
    }
  }

  return { root, spawn, update };
}
