// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// A small turntable that shows the chosen pig on its skates in the menu.
// It plays a little loop: the pig munches and gets chubby, lets out a big
// fart and slims back down, then does a happy hop.
// Uses its own tiny WebGL canvas and frees it as soon as it leaves the page.
import { PIGS } from '../config/pigs.js';
import { SKATES } from '../config/skates.js';
import { TUNING } from '../config/tuning.js';
import { THREE, disposeTree } from '../shared/three-kit.js';
import { animatePig, buildPig, cheer, deflate } from './pig-view.js';

const SIZE = 220;
const LOOP = 7; // seconds per show
const H = TUNING.hunger;

/** A pretend racer for the model to read from. */
const fakeRacer = (pigId, skatesId) => ({
  id: 0, pigId, skatesId, x: 0, z: 0, heading: 0, speed: 0, energy: H.weakBelow + 5,
  effects: {}, finished: false, rank: 1,
});

export function createPigPreview(pigId, skatesId) {
  const canvas = document.createElement('canvas');
  canvas.className = 'pig-preview';
  canvas.setAttribute('role', 'img');
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  } catch {
    return { node: canvas, show() {} }; // no 3D available: just an empty box
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.setSize(SIZE, SIZE, false);

  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0xffc8dc, 1.8));
  const sun = new THREE.DirectionalLight(0xffffff, 1.4);
  sun.position.set(4, 8, 6);
  scene.add(sun);
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  camera.position.set(0, 3.6, 10.8);
  camera.lookAt(0, 2.1, 0);

  let view = null;
  let racer = null;
  let cycle = null; // for 🎲 Random: flick through every pig
  let clock = 0;
  let last = performance.now();
  let stage = '';
  let attached = false;

  function show(nextPig, nextSkates) {
    const ids = PIGS.map((p) => p.id);
    cycle = ids.includes(nextPig) ? null : { ids, i: 0, t: 0 };
    const skates = SKATES.some((s) => s.id === nextSkates) ? nextSkates : SKATES[0].id;
    build(cycle ? ids[0] : nextPig, skates);
  }

  function build(id, skates) {
    if (view) {
      scene.remove(view.root);
      disposeTree(view.root);
    }
    racer = fakeRacer(id, skates);
    view = buildPig(racer);
    scene.add(view.root);
    clock = 0;
    canvas.setAttribute('aria-label', `${PIGS.find((p) => p.id === id).name} on skates`);
  }

  /** The little show: eat, eat, eat… fart! then hop. */
  function play(dt) {
    clock = (clock + dt) % LOOP;
    const was = stage;
    stage = clock < 3 ? 'eat' : clock < 3.2 ? 'fart' : clock < 5 ? 'slim' : 'hop';
    if (stage === 'eat') racer.energy = Math.min(H.max * 0.95, racer.energy + dt * 22);
    if (stage === 'fart' && was !== 'fart') {
      deflate(view);
      racer.energy = H.weakBelow + 5;
      racer.speed = 14; // whoosh!
    }
    if (stage === 'hop' && was !== 'hop') cheer(view, 1.2);
    racer.speed *= 0.97;
    racer.heading = stage === 'slim' || stage === 'hop' ? Math.sin(clock * 1.3) * 1.1 + 0.4 : 0.35;
  }

  function frame(now) {
    if (canvas.isConnected) attached = true;
    else if (attached) return dispose(); // left the page
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!view) return;
    if (cycle && (cycle.t += dt) > 1.6) {
      cycle.t = 0;
      cycle.i = (cycle.i + 1) % cycle.ids.length;
      build(cycle.ids[cycle.i], racer.skatesId);
    }
    play(dt);
    animatePig(view, racer, dt, now / 1000);
    view.root.position.set(0, 0, 0); // stay on the turntable
    renderer.render(scene, camera);
  }

  function dispose() {
    disposeTree(scene);
    renderer.dispose();
    renderer.forceContextLoss();
  }

  show(pigId, skatesId);
  requestAnimationFrame(frame);
  return { node: canvas, show };
}
