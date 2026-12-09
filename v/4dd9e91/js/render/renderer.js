// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// One WebGL renderer for the whole app (reused between races so phones
// don't run out of graphics contexts). Adapts to any screen size.
import { THREE } from '../shared/three-kit.js';

export function createRenderer(container, { onContextLost } = {}) {
  const coarse = matchMedia('(pointer: coarse)').matches;
  const renderer = new THREE.WebGLRenderer({ antialias: !coarse, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, coarse ? 1.5 : 2));
  container.appendChild(renderer.domElement);

  const camera = new THREE.PerspectiveCamera(70, 1, 0.5, 900);

  function resize() {
    const w = container.clientWidth || innerWidth;
    const h = container.clientHeight || innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Portrait phones get a wider view so the track ahead stays visible.
    camera.fov = camera.aspect < 1 ? 80 : 70;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(container);
  resize();

  renderer.domElement.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    onContextLost?.();
  });

  return {
    renderer,
    camera,
    render: (scene) => renderer.render(scene, camera),
  };
}
