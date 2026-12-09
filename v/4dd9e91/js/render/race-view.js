// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// Everything 3D for one race. Reads the simulation state; never changes it.
import { THREE, disposeTree, group } from '../shared/three-kit.js';
import { createCameraRig } from './camera-rig.js';
import { buildDecor } from './decor.js';
import { createFxView } from './fx-view.js';
import { createMoversView } from './movers-view.js';
import { animatePig, buildPig, cheer, deflate } from './pig-view.js';
import { createPropsView } from './props-view.js';
import { buildTrackView } from './track-view.js';

export function createRaceView(gfx, race, playerId) {
  const theme = race.map.theme;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(theme.sky);
  scene.fog = new THREE.Fog(theme.sky, 140, 460);
  // Night maps get cooler, dimmer moonlight.
  const night = !!race.map.night;
  scene.add(new THREE.HemisphereLight(night ? 0x9a8cff : 0xffffff, theme.ground, night ? 1.1 : 1.6));
  const sun = new THREE.DirectionalLight(night ? 0xc8d0ff : 0xffffff, night ? 1.0 : 1.6);
  sun.position.set(80, 140, 40);
  scene.add(sun);

  const props = createPropsView(race);
  const fx = createFxView();
  const pigs = race.racers.map((r) => buildPig(r));
  const decor = buildDecor(race);
  const movers = createMoversView(race);
  const trackView = buildTrackView(race);
  const world = group(trackView.root, decor.root, movers.root, props.root, fx.root, ...pigs.map((p) => p.root));
  scene.add(world);

  const rig = createCameraRig(gfx.camera);
  const player = race.racers[playerId];
  const trailTimer = new Map();

  function handleEvents(events) {
    for (const e of events) {
      const r = race.racers[e.racer];
      switch (e.type) {
        case 'fart': {
          const big = e.quality === 'perfect';
          const behind = 2.2;
          fx.spawn(big ? 'bigFart' : 'fart', r.x - Math.sin(r.heading) * behind, 1.2, r.z - Math.cos(r.heading) * behind, big ? 9 : 5);
          deflate(pigs[e.racer], e.quality === 'poor' ? 0.4 : 1); // a proper fart empties the tummy
          break;
        }
        case 'eat': fx.spawn('crumb', e.x, 1.4, e.z, 8); break;
        case 'box': fx.spawn('sparkle', e.x, 1.4, e.z, 10); break;
        case 'splat': fx.spawn('splat', e.x, 0.8, e.z, 10); break;
        case 'cornHit': fx.spawn('crumb', e.x, 1.4, e.z, 12); break;
        case 'duelResult': {
          const a = race.racers[e.a];
          const b = race.racers[e.b];
          fx.spawn('sparkle', (a.x + b.x) / 2, 2, (a.z + b.z) / 2, 14);
          if (e.winner >= 0) cheer(pigs[e.winner]);
          break;
        }
        case 'blast':
          fx.spawn('bigFart', r.x - Math.sin(r.heading) * 2.5, 1.2, r.z - Math.cos(r.heading) * 2.5, 10);
          deflate(pigs[e.racer]);
          break;
        case 'skill': fx.spawn('sparkle', r.x, 2.5, r.z, 8); break;
        case 'bonk': fx.spawn(e.result === 'smash' ? 'confetti' : 'splat', e.x, 1.5, e.z, 12); break;
        case 'spring': fx.spawn('sparkle', r.x, 0.8, r.z, 10); break;
        case 'slim':
          fx.spawn('sparkle', r.x, 2, r.z, 12);
          deflate(pigs[e.racer], 0.6);
          break;
        case 'finish':
          cheer(pigs[e.racer], 1.5);
          fx.spawn('confetti', r.x, 3, r.z, 24);
          break;
        case 'useItem':
          if (e.item === 'thunder') fx.spawn('zap', r.x, 1.5, r.z, 30);
          break;
        default:
      }
    }
  }

  function render(dt, time) {
    race.racers.forEach((r, i) => {
      animatePig(pigs[i], r, dt, time);
      // Little puffs while boosting or charging.
      if (r.effects.boost || r.effects.charge) {
        const t = (trailTimer.get(i) || 0) - dt;
        trailTimer.set(i, t <= 0 ? 0.06 : t);
        if (t <= 0) fx.spawn('dust', r.x - Math.sin(r.heading) * 1.8, 0.8, r.z - Math.cos(r.heading) * 1.8, 1);
      }
    });
    props.update(time);
    movers.update(time);
    decor.update(dt, time);
    trackView.update(time);
    fx.update(dt);
    rig.update(player, race.phase, dt, time);
    gfx.render(scene);
  }

  function dispose() {
    disposeTree(scene);
    scene.clear();
  }

  return { render, handleEvents, dispose };
}
