// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// Reusable 3D building blocks. Shapes and materials are cached and shared,
// which keeps memory low and the frame rate high (important on phones).
import * as THREE from '../vendor/three/three.module.js';

export { THREE };

const materials = new Map();
const geometries = new Map();

/**
 * A cartoon-style material. Same settings = same shared material.
 * smooth: soft shading for characters; default is low-poly flat shading for scenery.
 */
export function mat(color, { opacity = 1, emissive = 0, smooth = false } = {}) {
  const key = `${color}|${opacity}|${emissive}|${smooth}`;
  if (!materials.has(key)) {
    materials.set(key, new THREE.MeshLambertMaterial({
      color, emissive, flatShading: !smooth, transparent: opacity < 1, opacity, side: THREE.DoubleSide,
    }));
  }
  return materials.get(key);
}

const cached = (key, make) => {
  if (!geometries.has(key)) geometries.set(key, make());
  return geometries.get(key);
};

export const geo = {
  sphere: (r) => cached(`s${r}`, () => new THREE.SphereGeometry(r, 12, 9)),
  /** High-detail versions for characters (rounder, less blocky). */
  ball: (r) => cached(`B${r}`, () => new THREE.SphereGeometry(r, 28, 20)),
  capsule: (r, len) => cached(`p${r},${len}`, () => new THREE.CapsuleGeometry(r, len, 6, 14)),
  roundCyl: (rt, rb, h) => cached(`r${rt},${rb},${h}`, () => new THREE.CylinderGeometry(rt, rb, h, 24)),
  smoothCone: (r, h) => cached(`K${r},${h}`, () => new THREE.ConeGeometry(r, h, 18)),
  smoothTorus: (r, t, arc) => cached(`T${r},${t},${arc}`, () => new THREE.TorusGeometry(r, t, 10, 24, arc)),
  box: (w, h, d) => cached(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d)),
  cyl: (rt, rb, h, seg = 10, arc = Math.PI * 2) =>
    cached(`c${rt},${rb},${h},${seg},${arc}`, () => new THREE.CylinderGeometry(rt, rb, h, seg, 1, false, 0, arc)),
  cone: (r, h, seg = 8) => cached(`k${r},${h},${seg}`, () => new THREE.ConeGeometry(r, h, seg)),
  torus: (r, t, arc = Math.PI * 2) => cached(`t${r},${t},${arc}`, () => new THREE.TorusGeometry(r, t, 6, 12, arc)),
  disc: (r) => cached(`d${r}`, () => new THREE.CircleGeometry(r, 20).rotateX(-Math.PI / 2)),
};

/** Make a mesh and place it in one call. */
export function mesh(geometry, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  return m;
}

/** Set an object's scale and return it (handy inside group(...) lists). */
export function scaled(obj, x, y = x, z = x) {
  obj.scale.set(x, y, z);
  return obj;
}

export const group = (...children) => {
  const g = new THREE.Group();
  if (children.length) g.add(...children);
  return g;
};

/**
 * A flat strip that follows a path, between two sideways offsets.
 * colorAt(i) (optional) gives per-sample vertex colours, e.g. for striped curbs.
 */
export function ribbon(samples, fromOffset, toOffset, y, closed, { color = 0xffffff, colorAt = null } = {}) {
  const n = samples.length;
  const pos = new Float32Array(n * 2 * 3);
  const col = colorAt ? new Float32Array(n * 2 * 3) : null;
  const c = new THREE.Color();
  samples.forEach((p, i) => {
    pos.set([p.x + p.nx * fromOffset, y, p.z + p.nz * fromOffset, p.x + p.nx * toOffset, y, p.z + p.nz * toOffset], i * 6);
    if (col) {
      c.setHex(colorAt(i));
      col.set([c.r, c.g, c.b, c.r, c.g, c.b], i * 6);
    }
  });
  const index = [];
  const segments = closed ? n : n - 1;
  for (let i = 0; i < segments; i++) {
    const a = i * 2;
    const b = ((i + 1) % n) * 2;
    index.push(a, a + 1, b, a + 1, b + 1, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  if (col) g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  const material = new THREE.MeshLambertMaterial({ color: col ? 0xffffff : color, vertexColors: !!col, side: THREE.DoubleSide });
  return new THREE.Mesh(g, material);
}

/** A texture drawn with the 2D canvas API (e.g. "?" on boxes, checkered flag). */
export function canvasTexture(size, draw, height = size) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = height;
  draw(canvas.getContext('2d'), size, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Free GPU memory for one-off objects (not the shared cache). */
export function disposeTree(root) {
  const shared = new Set([...materials.values(), ...geometries.values()]);
  root.traverse((o) => {
    if (o.geometry && !shared.has(o.geometry)) o.geometry.dispose();
    const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    for (const m of mats) {
      if (shared.has(m)) continue;
      if (m.map) m.map.dispose();
      m.dispose();
    }
  });
}
