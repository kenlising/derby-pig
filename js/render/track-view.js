// Builds the 3D track: ground, grass verge, road, curbs, fences with gaps
// at secret passages (hidden behind bushes), start line and hazard patches.
import { THREE, canvasTexture, geo, group, mat, mesh, ribbon } from '../shared/three-kit.js';
import { projectOnPath } from '../world/path.js';

const FENCE_HEIGHT = 1.2;
const HAZARD_LOOK = {
  mud: { color: 0x6b4423 },
  sand: { color: 0xe8cf8a },
  syrup: { color: 0xd98f1c },
  slime: { color: 0x7ddc3a, emissive: 0x1a4000 },
  lava: { color: 0xff5a1f, emissive: 0x7a1a00 },
  ice: { color: 0xbfe9ff, opacity: 0.75 },
  pad: { color: 0xffe14d, emissive: 0x664400 },
  roll: { color: 0x8e44ad, emissive: 0x3a0a55 },
};

export function buildTrackView(race) {
  const { track, map } = race;
  const theme = map.theme;
  const s = track.main.samples;
  const root = group();

  const ground = mesh(new THREE.PlaneGeometry(1400, 1400), mat(theme.ground), 0, 0, 0);
  ground.rotation.x = -Math.PI / 2;
  root.add(ground);

  root.add(ribbon(s, -track.limit, track.limit, 0.06, true, { color: theme.offroad }));
  root.add(ribbon(s, -track.halfWidth, track.halfWidth, 0.12, true, { color: theme.road }));
  const stripe = (i) => (Math.floor(i / 2) % 2 ? theme.curbA : theme.curbB);
  root.add(ribbon(s, -track.halfWidth - 1, -track.halfWidth + 0.4, 0.16, true, { colorAt: stripe }));
  root.add(ribbon(s, track.halfWidth - 0.4, track.halfWidth + 1, 0.16, true, { colorAt: stripe }));

  for (const sc of track.shortcuts) {
    root.add(ribbon(sc.path.samples, -sc.halfWidth, sc.halfWidth, 0.09, false, { color: theme.path }));
    root.add(buildSecretCover(track, sc, theme));
  }

  root.add(buildFences(track, theme));
  root.add(buildStartLine(track));
  for (const h of race.hazards) root.add(buildHazard(h));
  return root;
}

/** Fences along both sides, with gaps where secret passages break through. */
function buildFences(track, theme) {
  const s = track.main.samples;
  const n = s.length;
  const inGap = (x, z) => track.shortcuts.some((sc) => {
    const q = projectOnPath(sc.path, x, z);
    return Math.sqrt(q.d2) < sc.halfWidth + 1.5;
  });
  const verts = [];
  for (const side of [-1, 1]) {
    const pts = s.map((p) => {
      const x = p.x + p.nx * track.limit * side;
      const z = p.z + p.nz * track.limit * side;
      return { x, z, gap: inGap(x, z) };
    });
    for (let i = 0; i < n; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % n];
      if (a.gap || b.gap) continue;
      verts.push(a.x, 0, a.z, b.x, 0, b.z, b.x, FENCE_HEIGHT, b.z);
      verts.push(a.x, 0, a.z, b.x, FENCE_HEIGHT, b.z, a.x, FENCE_HEIGHT, a.z);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  g.computeVertexNormals();
  return new THREE.Mesh(g, mat(theme.wall));
}

/** Bushes where a secret passage leaves the fence line: you can skate through them. */
function buildSecretCover(track, sc, theme) {
  const cover = group();
  let wasInside = true;
  for (const p of sc.path.samples) {
    const q = projectOnPath(track.main, p.x, p.z);
    const inside = Math.abs(q.lateral) <= track.limit;
    if (inside !== wasInside) {
      for (const off of [-0.7, 0, 0.7]) {
        const bush = mesh(geo.sphere(1.7), mat(theme.bush), p.x + p.nx * off * sc.halfWidth, 1.1, p.z + p.nz * off * sc.halfWidth);
        bush.scale.set(1, 0.8, 1);
        cover.add(bush);
      }
    }
    wasInside = inside;
  }
  return cover;
}

function buildStartLine(track) {
  const p = track.main.samples[0];
  const tex = canvasTexture(64, (ctx, size) => {
    const cell = size / 8;
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      ctx.fillStyle = (x + y) % 2 ? '#111' : '#fff';
      ctx.fillRect(x * cell, y * cell, cell, cell);
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(track.halfWidth / 2, 1);
  const line = new THREE.Mesh(
    new THREE.PlaneGeometry(track.halfWidth * 2, 3),
    new THREE.MeshLambertMaterial({ map: tex }),
  );
  line.rotation.x = -Math.PI / 2;
  line.rotation.z = Math.atan2(p.tx, p.tz);
  line.position.set(p.x, 0.18, p.z);
  return line;
}

function buildHazard(h) {
  const look = HAZARD_LOOK[h.type];
  const patch = mesh(geo.disc(h.r), mat(look.color, look), h.x, 0.2, h.z);
  if (h.type === 'roll') {
    // Glowing rings so roll pads stand out from boost pads.
    for (const k of [0.45, 0.8]) {
      const ring = mesh(geo.torus(h.r * k, 0.18), mat(0xf5d0ff, { emissive: 0x8040a0 }), 0, 0.08, 0);
      ring.rotation.x = Math.PI / 2;
      patch.add(ring);
    }
  }
  if (h.type === 'pad') {
    const arrow = mesh(geo.cone(h.r * 0.5, h.r * 0.9, 3), mat(0xff7b00, { emissive: 0x552200 }), 0, 0.05, 0);
    arrow.rotation.x = Math.PI / 2;
    arrow.scale.y = 0.05;
    patch.add(arrow);
  }
  return patch;
}
