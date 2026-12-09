// Everything 3D for one race. Reads the simulation state; never changes it.
import { THREE, disposeTree, group } from '../shared/three-kit.js';
import { createCameraRig } from './camera-rig.js';
import { buildDecor } from './decor.js';
import { createFxView } from './fx-view.js';
import { animatePig, buildPig } from './pig-view.js';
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
  const world = group(buildTrackView(race), buildDecor(race), props.root, fx.root, ...pigs.map((p) => p.root));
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
          break;
        }
        default:
      }
    }
  }

  function render(dt, time) {
    race.racers.forEach((r, i) => {
      animatePig(pigs[i], r, dt, time);
      // Little puffs while boosting.
      if (r.effects.boost) {
        const t = (trailTimer.get(i) || 0) - dt;
        trailTimer.set(i, t <= 0 ? 0.06 : t);
        if (t <= 0) fx.spawn('dust', r.x - Math.sin(r.heading) * 1.8, 0.8, r.z - Math.cos(r.heading) * 1.8, 1);
      }
    });
    props.update(time);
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
