// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// The moving obstacles, themed per map: hay bales and boulders roll,
// crabs scuttle sideways, pumpkins bounce. Positions come from world/movers.js.
import { geo, group, mat, mesh, scaled } from '../shared/three-kit.js';
import { placeMovers } from '../world/movers.js';
import { trackPointAt } from '../world/track.js';

const R = 2.2;

const eyePair = (y, z, gap = 0.5, size = 0.22) => [1, -1].map((s) => group(
  mesh(geo.sphere(size), mat(0xffffff), 0, 0, 0),
  mesh(geo.sphere(size * 0.55), mat(0x111111), 0, 0, size * 0.6),
).translateX(s * gap).translateY(y).translateZ(z));

const LOOKS = {
  farm: () => roller(group(
    mesh(geo.cyl(R, R, 3, 14).clone().rotateX(Math.PI / 2), mat(0xe2c26b), 0, 0, 0),
    ...[-0.8, 0.8].map((z) => mesh(geo.torus(R * 0.98, 0.12), mat(0xa8732f), 0, 0, z)),
  )),
  candy: () => roller(group(
    mesh(geo.sphere(R), mat(0xff4f9a), 0, 0, 0),
    ...[[1, 1, 1], [-1, 0.5, 1], [0.3, -1, 1], [-0.6, -0.4, -1], [0.8, 0.2, -1], [0, 1.2, -0.4]].map(([x, y, z]) =>
      mesh(geo.sphere(0.4), mat([0xffffff, 0x55c8ff, 0xffe14d][Math.abs(Math.round(x * 3)) % 3]), x * 1.1, y * 1.1, z * 1.6)),
  )),
  frost: () => roller(group(
    mesh(geo.sphere(R), mat(0xffffff), 0, 0, 0),
    mesh(geo.sphere(0.9), mat(0xe6f4ff), 1.2, 1.3, 0.6),
    mesh(geo.sphere(0.7), mat(0xe6f4ff), -1.3, -0.6, 1.1),
  )),
  beach: (face) => {
    // A big friendly crab: scuttles sideways, waving its claws.
    const claw = (s) => group(
      mesh(geo.cyl(0.18, 0.22, 1.2, 6), mat(0xe8452c), 0, 0.5, 0).rotateZ(s * 0.6),
      scaled(mesh(geo.sphere(0.55), mat(0xff5a3c), s * 0.4, 1.2, 0), 1, 0.8, 0.6),
    ).translateX(s * 1.6).translateY(1.2).translateZ(0.8);
    const legs = [-1, 1].flatMap((s) => [-0.5, 0, 0.5].map((z) =>
      mesh(geo.cyl(0.1, 0.1, 1.4, 5), mat(0xc93a22), s * 1.5, 0.5, z).rotateZ(s * 0.9)));
    const claws = [claw(1), claw(-1)];
    const body = group(
      scaled(mesh(geo.sphere(1.6), mat(0xff5a3c), 0, 1.3, 0), 1.2, 0.6, 0.9),
      ...eyePair(2.2, 0.6, 0.45, 0.25),
      ...legs, ...claws,
    );
    body.rotation.y = face; // crabs look at the pigs and walk sideways
    return { node: group(body), update(m, time) {
      body.position.y = Math.abs(Math.sin(time * 14)) * 0.2;
      claws.forEach((c, i) => { c.rotation.z = Math.sin(time * 6 + i * 2) * 0.3; });
    } };
  },
  spooky: (face) => {
    const glow = mat(0xffe14d, { emissive: 0xffa000 });
    const pumpkin = group(
      scaled(mesh(geo.sphere(R), mat(0xff8c1a), 0, 0, 0), 1, 0.8, 1),
      mesh(geo.cyl(0.25, 0.3, 0.8, 6), mat(0x4e7a27), 0, R * 0.85, 0),
      ...[1, -1].map((s) => mesh(geo.cone(0.35, 0.5, 3), glow, s * 0.7, 0.4, R * 0.92).rotateX(Math.PI / 2)),
      scaled(mesh(geo.sphere(0.6), glow, 0, -0.5, R * 0.85), 1.4, 0.5, 0.4),
    );
    return { node: group(pumpkin), update(m, time) {
      pumpkin.position.y = R * 0.8 + Math.abs(Math.sin(time * 4 + m.index)) * 2.2;
      pumpkin.rotation.y = face + Math.sin(time * 2) * 0.4;
    } };
  },
  volcano: () => roller(group(
    mesh(geo.sphere(R), mat(0x3a2f2c), 0, 0, 0),
    ...[[0.9, 0.9, 1.6], [-1.2, 0.3, 1.5], [0.2, -1.4, 1.4], [0.5, 1.4, -1.4]].map(([x, y, z]) =>
      mesh(geo.sphere(0.35), mat(0xff5a1f, { emissive: 0xaa2200 }), x, y, z)),
  )),
};

/** Something that rolls across the road like a wheel. */
function roller(body) {
  body.position.y = R;
  return { node: group(body), update(m) { body.rotation.z = -m.lateral / R; } };
}

export function createMoversView(race) {
  const make = LOOKS[race.map.decor] || LOOKS.farm;
  const root = group();
  const views = race.movers.map((m) => {
    // Local x points across the road, so rolling sideways is a turn about z.
    // Faces (crab, pumpkin) turn to look at the oncoming pigs.
    const p = trackPointAt(race.track, m.s);
    const v = make(-m.nz * p.tx + m.nx * p.tz > 0 ? Math.PI : 0);
    v.node.rotation.y = Math.atan2(-m.nz, m.nx);
    const shadow = scaled(mesh(geo.disc(R), mat(0x000000, { opacity: 0.25 }), 0, 0.25, 0), 1, 1, 0.7);
    v.node.add(shadow);
    root.add(v.node);
    return v;
  });

  function update(time) {
    placeMovers(race);
    race.movers.forEach((m, i) => {
      views[i].node.position.set(m.x, 0, m.z);
      views[i].update(m, time);
    });
  }
  return { root, update };
}
