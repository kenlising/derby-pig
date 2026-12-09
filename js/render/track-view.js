// Builds the 3D track: ground, grass verge, paved road with a dashed centre
// line, curbs, fences with posts (and gaps at secret passages, hidden behind
// bushes), the start arch and hazard patches.
import { shade } from '../shared/color.js';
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
  spring: { color: 0x30c0ff, emissive: 0x0a3a55 },
};
const POST_EVERY = 5; // samples between fence posts

export function buildTrackView(race) {
  const { track, map } = race;
  const theme = map.theme;
  const s = track.main.samples;
  const root = group();

  const ground = mesh(new THREE.PlaneGeometry(1400, 1400), mat(theme.ground), 0, 0, 0);
  ground.rotation.x = -Math.PI / 2;
  root.add(ground);

  root.add(ribbon(s, -track.limit, track.limit, 0.06, true, { color: theme.offroad }));
  // Paving bands and a dashed centre line make speed easy to feel.
  const band = shade(theme.road, -0.07);
  root.add(ribbon(s, -track.halfWidth, track.halfWidth, 0.12, true, { colorAt: (i) => (Math.floor(i / 4) % 2 ? theme.road : band) }));
  root.add(buildDashes(s, shade(theme.road, 0.45)));
  const stripe = (i) => (Math.floor(i / 2) % 2 ? theme.curbA : theme.curbB);
  root.add(ribbon(s, -track.halfWidth - 1, -track.halfWidth + 0.4, 0.16, true, { colorAt: stripe }));
  root.add(ribbon(s, track.halfWidth - 0.4, track.halfWidth + 1, 0.16, true, { colorAt: stripe }));

  for (const sc of track.shortcuts) {
    root.add(ribbon(sc.path.samples, -sc.halfWidth, sc.halfWidth, 0.09, false, { color: theme.path }));
    root.add(buildSecretCover(track, sc, theme));
  }

  root.add(buildFences(track, theme));
  root.add(buildStartLine(track), buildStartArch(track, theme));
  for (const h of race.hazards) root.add(buildHazard(h));
  return root;
}

/** A dashed white line down the middle of the road. */
function buildDashes(s, color) {
  const verts = [];
  const w = 0.35;
  for (let i = 0; i < s.length; i += 4) {
    const a = s[i];
    const b = s[(i + 2) % s.length];
    const quad = [[a, -w], [a, w], [b, w], [a, -w], [b, w], [b, -w]];
    for (const [p, off] of quad) verts.push(p.x + p.nx * off, 0.14, p.z + p.nz * off);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  g.computeVertexNormals();
  return new THREE.Mesh(g, mat(color));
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
  return group(new THREE.Mesh(g, mat(theme.wall)), buildPosts(track, theme, inGap));
}

/** Chunky fence posts with round caps (one instanced mesh each: cheap on phones). */
function buildPosts(track, theme, inGap) {
  const spots = [];
  for (const side of [-1, 1]) {
    track.main.samples.forEach((p, i) => {
      if (i % POST_EVERY) return;
      const x = p.x + p.nx * track.limit * side;
      const z = p.z + p.nz * track.limit * side;
      if (!inGap(x, z)) spots.push([x, z]);
    });
  }
  const posts = new THREE.InstancedMesh(geo.box(0.6, 1.9, 0.6), mat(shade(theme.wall, -0.2)), spots.length);
  const caps = new THREE.InstancedMesh(geo.sphere(0.45), mat(theme.curbB), spots.length);
  const m = new THREE.Matrix4();
  spots.forEach(([x, z], i) => {
    posts.setMatrixAt(i, m.makeTranslation(x, 0.95, z));
    caps.setMatrixAt(i, m.makeTranslation(x, 2, z));
  });
  return group(posts, caps);
}

/** A big arch over the start / finish line with a chequered banner. */
function buildStartArch(track, theme) {
  const p = track.main.samples[0];
  const span = track.limit + 1;
  const banner = canvasTexture(1024, (ctx, w, h) => {
    const cell = h / 8;
    for (let x = 0; x < w / cell; x++) {
      for (const y of [0, 7]) {
        ctx.fillStyle = (x + y) % 2 ? '#111' : '#fff';
        ctx.fillRect(x * cell, y * cell, cell, cell);
      }
    }
    ctx.fillStyle = '#ff5a8a';
    ctx.fillRect(0, cell, w, h - cell * 2);
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#2a1a22';
    ctx.lineWidth = 8;
    ctx.font = `900 ${h * 0.5}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeText('DERBY PIG', w / 2, h / 2);
    ctx.fillText('DERBY PIG', w / 2, h / 2);
  }, 128);
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(span * 2, 3.2, 0.5),
    [mat(theme.curbB), mat(theme.curbB), mat(theme.curbB), mat(theme.curbB),
      new THREE.MeshLambertMaterial({ map: banner }), new THREE.MeshLambertMaterial({ map: banner })],
  );
  board.position.y = 9;
  const post = (side) => group(
    mesh(geo.cyl(0.6, 0.7, 10.6, 10), mat(theme.curbA), 0, 5.3, 0),
    mesh(geo.sphere(0.9), mat(theme.curbB), 0, 10.8, 0),
  ).translateX(side * span);
  const arch = group(post(-1), post(1), board);
  arch.position.set(p.x, 0, p.z);
  arch.rotation.y = Math.atan2(-p.nz, p.nx);
  return arch;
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
  if (h.type === 'spring') {
    // A coiled spring under a bouncy top.
    for (const y of [0.25, 0.55, 0.85]) {
      const coil = mesh(geo.torus(h.r * 0.45, 0.14), mat(0xd8f4ff, { emissive: 0x204050 }), 0, y, 0);
      coil.rotation.x = Math.PI / 2;
      patch.add(coil);
    }
    patch.add(mesh(geo.cyl(h.r * 0.6, h.r * 0.6, 0.25, 16), mat(0x30c0ff, { emissive: 0x0a3a55 }), 0, 1.05, 0));
    patch.userData.spring = true;
  }
  if (h.type === 'pad') {
    const arrow = mesh(geo.cone(h.r * 0.5, h.r * 0.9, 3), mat(0xff7b00, { emissive: 0x552200 }), 0, 0.05, 0);
    arrow.rotation.x = Math.PI / 2;
    arrow.scale.y = 0.05;
    patch.add(arrow);
  }
  return patch;
}
