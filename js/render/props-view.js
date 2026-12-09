// Food, mystery boxes, flying corn and dropped mud pies.
import { group } from '../shared/three-kit.js';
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
  const pickups = race.pickups.map((p) => {
    const m = p.kind === 'food' ? buildFood(p.type) : buildMysteryBox(boxMaterial);
    m.position.set(p.x, 1.2, p.z);
    root.add(m);
    return m;
  });
  const shotPools = { corn: createPool(root, buildCornShot), kernel: createPool(root, buildKernel), homing: createPool(root, buildHomingShot) };
  const byKind = { corn: [], kernel: [], homing: [] };
  const piePool = createPool(root, buildPie);

  function update(time) {
    race.pickups.forEach((p, i) => {
      const m = pickups[i];
      m.visible = p.active;
      if (!p.active) return;
      m.rotation.y = time * 1.5 + i;
      m.position.y = 1.2 + Math.sin(time * 2.5 + i) * 0.25;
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
