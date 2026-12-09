// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// Food, mystery boxes, flying corn and dropped mud pies.
// New food falls from the sky: first its shadow grows where it will land.
import { TUNING } from '../config/tuning.js';
import { geo, group, mat, mesh } from '../shared/three-kit.js';
import { buildCornShot, buildFood, buildHomingShot, buildKernel, buildMysteryBox, buildPie, createBoxMaterial } from './food-models.js';

/** Keep a pool of meshes and show one per item in `list` (reused every frame). */
function createPool(root, build) {
  const meshes = [];
  return (list, place) => {
    while (meshes.length < list.length) {
      const m = build();
      meshes.push(m);
      root.add(m);
    }
    meshes.forEach((m, i) => {
      m.visible = i < list.length;
      if (m.visible) place(m, list[i]);
    });
  };
}

export function createPropsView(race) {
  const root = group();
  const boxMaterial = createBoxMaterial();
  const DROP = TUNING.items.foodDropTime;
  const DROP_HEIGHT = 16;
  const pickups = race.pickups.map((p) => {
    const m = p.kind === 'food' ? buildFood(p.type) : buildMysteryBox(boxMaterial);
    m.position.set(p.x, 1.2, p.z);
    root.add(m);
    return m;
  });
  // Landing shadows: a dark disc with a bright ring that tightens as the food falls.
  const shadows = race.pickups.map((p) => {
    if (!p.roam) return null;
    const ring = mesh(geo.torus(1, 0.12), mat(0xfff3a0, { emissive: 0x806000 }), 0, 0.05, 0);
    ring.rotation.x = Math.PI / 2;
    const s = group(mesh(geo.disc(1), mat(0x000000, { opacity: 0.3 }), 0, 0, 0), ring);
    s.visible = false;
    root.add(s);
    return s;
  });
  const dropStart = race.pickups.map(() => null);
  const shotPools = { corn: createPool(root, buildCornShot), kernel: createPool(root, buildKernel), homing: createPool(root, buildHomingShot) };
  const byKind = { corn: [], kernel: [], homing: [] };
  const piePool = createPool(root, buildPie);

  function update(time) {
    race.pickups.forEach((p, i) => {
      const m = pickups[i];
      const shadow = shadows[i];
      if (p.dropping) {
        dropStart[i] ??= time;
        const k = Math.min(1, (time - dropStart[i]) / DROP); // 0 → 1 while falling
        m.visible = true;
        m.position.set(p.x, 1.2 + (1 - k * k) * DROP_HEIGHT, p.z);
        m.rotation.y = time * 6;
        shadow.visible = true;
        shadow.position.set(p.x, 0.22, p.z);
        shadow.scale.setScalar(0.6 + k * 1.2);
        shadow.children[1].scale.setScalar(2.2 - k * 1.2);
        return;
      }
      dropStart[i] = null;
      if (shadow) shadow.visible = false;
      m.visible = p.active;
      if (!p.active) return;
      m.position.set(p.x, 1.2 + Math.sin(time * 2.5 + i) * 0.25, p.z);
      m.rotation.y = time * 1.5 + i;
    });
    for (const k in byKind) byKind[k].length = 0;
    for (const p of race.projectiles) byKind[p.kind]?.push(p);
    for (const k in shotPools) {
      shotPools[k](byKind[k], (m, p) => {
        m.position.set(p.x, 1.2, p.z);
        m.rotation.y = time * 20;
      });
    }
    piePool(race.pies, (m, p) => m.position.set(p.x, 0, p.z));
  }

  return { root, update };
}
