// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// The camera: faces your pig while it eats, then follows from behind.
import { THREE } from '../shared/three-kit.js';

const desired = new THREE.Vector3();
const look = new THREE.Vector3();

export function createCameraRig(camera) {
  const lookAt = new THREE.Vector3();
  let snapped = false;

  function update(racer, phase, dt, time) {
    const fx = Math.sin(racer.heading);
    const fz = Math.cos(racer.heading);
    if (phase === 'feeding') {
      // In front of the pig, watching it eat.
      desired.set(racer.x + fx * 7 + fz * 2, 3.2, racer.z + fz * 7 - fx * 2);
      look.set(racer.x, 1.8, racer.z);
    } else if (phase === 'finished') {
      // Slow orbit for the victory lap.
      const a = time * 0.4;
      desired.set(racer.x + Math.sin(a) * 12, 6, racer.z + Math.cos(a) * 12);
      look.set(racer.x, 1.5, racer.z);
    } else {
      // Tall portrait screens see less to the sides, so the camera backs off
      // and rises: both orientations then show about the same stretch of road.
      const k = Math.min(1.6, Math.max(1, Math.sqrt(1.1 / camera.aspect)));
      const back = 9.5 * k;
      desired.set(racer.x - fx * back, 4.8 * (0.6 + 0.4 * k * k), racer.z - fz * back);
      look.set(racer.x + fx * 6 * k, 1.6, racer.z + fz * 6 * k);
    }
    const k = snapped ? 1 - Math.exp(-dt * (phase === 'countdown' ? 2.5 : 6)) : 1;
    camera.position.lerp(desired, k);
    lookAt.lerp(look, k);
    camera.lookAt(lookAt);
    snapped = true;
  }

  return { update };
}
