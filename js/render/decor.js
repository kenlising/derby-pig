// Themed scenery scattered around the track (never on it).
import { createRng, hashString } from '../core/rng.js';
import { geo, group, mat, mesh, scaled } from '../shared/three-kit.js';
import { projectOnPath } from '../world/path.js';

const COUNT = 90;
const CLEARANCE = 6;

const PROPS = {
  farm: [
    () => group(mesh(geo.cyl(0.5, 0.7, 3, 6), mat(0x7a5230), 0, 1.5, 0), mesh(geo.sphere(2.6), mat(0x3f9b3a), 0, 4.6, 0)),
    () => group(mesh(geo.cyl(0.4, 0.6, 2.5, 6), mat(0x7a5230), 0, 1.2, 0), mesh(geo.cone(2.2, 5, 7), mat(0x2f7d32), 0, 4.5, 0)),
    () => mesh(geo.cyl(1.2, 1.2, 1.6, 10), mat(0xe2c26b), 0, 0.8, 0).rotateZ(Math.PI / 2),
    () => group(
      mesh(geo.box(9, 6, 7), mat(0xb83a32), 0, 3, 0),
      mesh(geo.cone(6.6, 3.5, 4), mat(0x5a3a2a), 0, 7.7, 0).rotateY(Math.PI / 4),
      mesh(geo.box(3, 4, 0.2), mat(0xf5e6c8), 0, 2, 3.55),
    ),
  ],
  candy: [
    () => group(mesh(geo.cyl(0.2, 0.2, 5, 6), mat(0xffffff), 0, 2.5, 0), mesh(geo.sphere(1.6), mat(0xff4f9a), 0, 5.6, 0)),
    () => group(mesh(geo.cyl(0.2, 0.2, 5, 6), mat(0xffffff), 0, 2.5, 0), mesh(geo.sphere(1.6), mat(0x55c8ff), 0, 5.6, 0)),
    () => mesh(geo.cone(1.8, 2.4, 10), mat(0x8be08b), 0, 1.2, 0),
    () => group(
      mesh(geo.cyl(0.5, 0.5, 6, 8), mat(0xff3b3b), 0, 3, 0),
      mesh(geo.torus(1, 0.45, Math.PI), mat(0xffffff), -1, 6, 0),
    ),
  ],
  frost: [
    () => group(
      mesh(geo.cyl(0.4, 0.5, 2, 6), mat(0x6d4c41), 0, 1, 0),
      mesh(geo.cone(2.4, 4, 7), mat(0x2e6b4f), 0, 3.5, 0),
      mesh(geo.cone(1.4, 2, 7), mat(0xffffff), 0, 5.4, 0),
    ),
    () => group(
      mesh(geo.sphere(1.3), mat(0xffffff), 0, 1.2, 0),
      mesh(geo.sphere(0.9), mat(0xffffff), 0, 2.9, 0),
      mesh(geo.sphere(0.6), mat(0xffffff), 0, 4.1, 0),
      mesh(geo.cone(0.12, 0.6, 6), mat(0xff8c00), 0, 4.1, 0.75).rotateX(Math.PI / 2),
    ),
    () => mesh(geo.cone(1, 4, 5), mat(0xbfe9ff, { opacity: 0.85 }), 0, 2, 0),
  ],
  beach: [
    () => group(
      mesh(geo.cyl(0.35, 0.5, 7, 6), mat(0xa47148), 0.6, 3.5, 0).rotateZ(-0.15),
      ...[0, 1.25, 2.5, 3.75, 5].map((a) => scaled(mesh(geo.cone(0.8, 4, 4), mat(0x2e9e44), 1.1, 7, 0), 1, 1, 0.3)
        .rotateY(a).rotateZ(1.9)),
    ),
    () => group(
      mesh(geo.cyl(0.08, 0.08, 4, 6), mat(0xffffff), 0, 2, 0),
      mesh(geo.cone(2.4, 1, 10), mat(0xff5a5f), 0, 4.2, 0),
    ),
    () => group(
      mesh(geo.box(3, 1.4, 3), mat(0xe8c98a), 0, 0.7, 0),
      mesh(geo.cyl(0.5, 0.6, 1.4, 6), mat(0xe8c98a), -1.2, 2, -1.2),
      mesh(geo.cyl(0.5, 0.6, 1.4, 6), mat(0xe8c98a), 1.2, 2, 1.2),
      mesh(geo.cone(0.6, 0.8, 6), mat(0xd4b06a), 1.2, 3.1, 1.2),
    ),
    () => scaled(mesh(geo.sphere(1.6), mat(0x9e9e9e), 0, 0.5, 0), 1, 0.5, 1),
  ],
  spooky: [
    () => group(scaled(mesh(geo.sphere(1.2), mat(0xff8c1a), 0, 1, 0), 1, 0.75, 1),
      mesh(geo.cyl(0.12, 0.15, 0.6, 6), mat(0x4e7a27), 0, 2, 0)),
    () => group(
      mesh(geo.cyl(0.3, 0.5, 6, 5), mat(0x3e2c23), 0, 3, 0),
      mesh(geo.cyl(0.12, 0.2, 3, 5), mat(0x3e2c23), 1, 4.5, 0).rotateZ(-0.8),
      mesh(geo.cyl(0.1, 0.18, 2.5, 5), mat(0x3e2c23), -0.9, 5, 0.3).rotateZ(0.9),
    ),
    () => group(mesh(geo.box(1.6, 2.2, 0.4), mat(0x8a8f99), 0, 1.1, 0), mesh(geo.cyl(0.8, 0.8, 0.4, 10, Math.PI), mat(0x8a8f99), 0, 2.2, 0).rotateX(Math.PI / 2)),
    () => group(
      mesh(geo.sphere(0.9), mat(0xf2f2ff, { opacity: 0.75 }), 0, 3, 0),
      mesh(geo.cone(0.9, 1.8, 8), mat(0xf2f2ff, { opacity: 0.75 }), 0, 1.8, 0).rotateX(Math.PI),
      mesh(geo.sphere(0.12), mat(0x111111), 0.3, 3.2, 0.75),
      mesh(geo.sphere(0.12), mat(0x111111), -0.3, 3.2, 0.75),
    ),
  ],
  volcano: [
    () => mesh(geo.sphere(1.8), mat(0x3a2f2c), 0, 0.8, 0),
    () => group(
      mesh(geo.cyl(4, 12, 14, 9), mat(0x4a3530), 0, 7, 0),
      mesh(geo.cyl(3.6, 3.6, 0.5, 9), mat(0xff5a1f, { emissive: 0xaa2200 }), 0, 14, 0),
    ),
    () => mesh(geo.cone(0.6, 3.5, 5), mat(0x1d1a24), 0, 1.75, 0),
    () => group(
      mesh(geo.cyl(0.5, 0.6, 3, 7), mat(0x2e7d32), 0, 1.5, 0),
      mesh(geo.cyl(0.3, 0.35, 1.4, 7), mat(0x2e7d32), 0.8, 2, 0).rotateZ(-0.9),
    ),
  ],
};

export function buildDecor(race) {
  const { track, map } = race;
  const rng = createRng(hashString(map.id));
  const props = PROPS[map.decor] || PROPS.farm;
  const s = track.main.samples;
  const xs = s.map((p) => p.x);
  const zs = s.map((p) => p.z);
  const box = { x0: Math.min(...xs) - 90, x1: Math.max(...xs) + 90, z0: Math.min(...zs) - 90, z1: Math.max(...zs) + 90 };

  const isClear = (x, z) => {
    const q = projectOnPath(track.main, x, z);
    if (Math.abs(q.lateral) < track.limit + CLEARANCE) return false;
    return track.shortcuts.every((sc) => Math.sqrt(projectOnPath(sc.path, x, z).d2) > sc.halfWidth + CLEARANCE);
  };

  const root = group();
  for (let placed = 0, tries = 0; placed < COUNT && tries < COUNT * 10; tries++) {
    const x = rng.range(box.x0, box.x1);
    const z = rng.range(box.z0, box.z1);
    if (!isClear(x, z)) continue;
    const prop = props[rng.int(0, props.length - 1)]();
    prop.position.set(x, 0, z);
    prop.rotation.y = rng.range(0, Math.PI * 2);
    prop.scale.setScalar(rng.range(0.8, 1.3));
    root.add(prop);
    placed++;
  }
  return root;
}
