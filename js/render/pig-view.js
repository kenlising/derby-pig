// A cartoon pig on skates, plus its animation: skating stride, leaning,
// spinning out, getting chubby when over-fed, and curling into a ball on roll pads.
import { getPig } from '../config/pigs.js';
import { hungerZone } from '../racers/hunger.js';
import { geo, group, mat, mesh } from '../shared/three-kit.js';
import { buildSkate } from './skates-view.js';

const DARK = 0x1d1d1d;
const WHITE = 0xffffff;
const BALL_RADIUS = 1.35;

export function buildPig(racer) {
  const pig = getPig(racer.pigId);
  const skin = mat(pig.color, { smooth: true });
  const snoutMat = mat(pig.snout, { smooth: true });

  const body = mesh(geo.ball(1), skin, 0, 1.45, 0);
  body.scale.set(0.95, 0.85, 1.2);
  if (pig.spots) addSpots(body, mat(pig.spots, { smooth: true }));

  const head = buildHead(skin, snoutMat);
  head.position.set(0, 1.95, 1.0);

  const tail = mesh(geo.smoothTorus(0.17, 0.055, Math.PI * 1.7), snoutMat, 0, 1.75, -1.15);
  tail.rotation.y = Math.PI / 2;

  const legs = [[0.45, 0.5], [-0.45, 0.5], [0.45, -0.5], [-0.45, -0.5]].map(([x, z]) => {
    const leg = group(mesh(geo.capsule(0.17, 0.5), skin, 0, -0.42, 0), skateAt(racer.skatesId));
    leg.position.set(x, 1.0, z);
    return leg;
  });

  const model = group(body, head, tail, ...legs);
  const ball = buildBall(skin, snoutMat);
  ball.visible = false;

  const shield = mesh(geo.ball(2.1), mat(0x9be7ff, { opacity: 0.3, smooth: true }), 0, 1.5, 0);
  shield.visible = false;
  const shadow = mesh(geo.disc(1.4), mat(0x000000, { opacity: 0.25 }), 0, 0.22, 0);

  const root = group(model, ball, shield, shadow);
  return { root, model, ball, body, head, legs, shield, flames: findFlames(legs), stride: Math.random() * 6 };
}

function buildHead(skin, snoutMat) {
  const snout = mesh(geo.roundCyl(0.3, 0.33, 0.26), snoutMat, 0, -0.05, 0.66);
  snout.rotation.x = Math.PI / 2;
  const cheeks = [1, -1].map((s) => {
    const c = mesh(geo.ball(0.3), skin, s * 0.35, -0.2, 0.35);
    c.scale.set(1, 0.8, 0.9);
    return c;
  });
  return group(
    mesh(geo.ball(0.68), skin),
    ...cheeks,
    snout,
    mesh(geo.ball(0.06), mat(DARK), 0.1, -0.03, 0.8),
    mesh(geo.ball(0.06), mat(DARK), -0.1, -0.03, 0.8),
    mesh(geo.ball(0.13), mat(WHITE, { smooth: true }), 0.25, 0.22, 0.52),
    mesh(geo.ball(0.13), mat(WHITE, { smooth: true }), -0.25, 0.22, 0.52),
    mesh(geo.ball(0.07), mat(DARK, { smooth: true }), 0.27, 0.24, 0.62),
    mesh(geo.ball(0.07), mat(DARK, { smooth: true }), -0.27, 0.24, 0.62),
    ear(skin, 1), ear(skin, -1),
  );
}

function addSpots(body, spotMat) {
  for (const [x, y, z] of [[0.62, 0.3, 0.3], [-0.5, 0.52, -0.4], [0.2, 0.72, -0.62], [-0.7, 0.12, 0.45]]) {
    const spot = mesh(geo.ball(0.26), spotMat, x, y, z);
    spot.scale.set(1, 0.45, 1);
    spot.lookAt(x * 3, y * 3, z * 3);
    body.add(spot);
  }
}

function ear(material, side) {
  const e = mesh(geo.smoothCone(0.22, 0.42), material, side * 0.38, 0.58, -0.05);
  e.rotation.z = -side * 0.5;
  e.rotation.x = -0.2;
  e.scale.z = 0.55;
  return e;
}

/** Curled-up pig for roll pads: a ball with a snout, ears and tail. */
function buildBall(skin, snoutMat) {
  const snout = mesh(geo.roundCyl(0.32, 0.36, 0.2), snoutMat, 0, 0, BALL_RADIUS);
  snout.rotation.x = Math.PI / 2;
  const spin = group(
    mesh(geo.ball(BALL_RADIUS), skin),
    snout,
    ear(skin, 1).translateY(BALL_RADIUS * 0.75),
    ear(skin, -1).translateY(BALL_RADIUS * 0.75),
    mesh(geo.smoothTorus(0.17, 0.055, Math.PI * 1.7), snoutMat, 0, 0, -BALL_RADIUS),
  );
  spin.name = 'spin';
  const ball = group(spin);
  ball.position.y = BALL_RADIUS;
  return ball;
}

function skateAt(styleId) {
  const s = buildSkate(styleId);
  s.position.y = -0.95;
  return s;
}

const findFlames = (legs) => legs.flatMap((l) => {
  const f = l.getObjectByName('flame');
  return f ? [f] : [];
});

const BODY_WIDTH = { weak: 0.85, good: 0.95, heavy: 1.18 };

/** Update one pig's pose from the simulation state. */
export function animatePig(view, racer, dt, time) {
  const { root, model, ball, body, head, legs, shield } = view;
  root.position.set(racer.x, 0, racer.z);
  root.rotation.y = racer.heading;

  const rolling = !!racer.effects.rolling;
  model.visible = !rolling;
  ball.visible = rolling;
  if (rolling) {
    ball.children[0].rotation.x += (racer.speed / BALL_RADIUS) * dt;
  }

  const speed = Math.abs(racer.speed);
  view.stride += dt * (2 + speed * 0.35);
  const swing = Math.sin(view.stride) * Math.min(0.6, speed / 30);
  legs[0].rotation.x = legs[3].rotation.x = swing;
  legs[1].rotation.x = legs[2].rotation.x = -swing;

  // Lean into turns, bob while skating, spin when hit.
  const turnLean = Math.sin(racer.heading - (view.lastHeading ?? racer.heading)) / Math.max(dt, 1e-3);
  view.lastHeading = racer.heading;
  view.lean = (view.lean || 0) + ((-turnLean * 0.12) - (view.lean || 0)) * Math.min(1, dt * 8);
  model.rotation.z = Math.max(-0.35, Math.min(0.35, view.lean));
  model.position.y = Math.abs(Math.sin(view.stride)) * 0.12;
  const spinning = racer.effects.spin || racer.effects.stun;
  model.rotation.y = spinning ? (model.rotation.y + dt * 14) : model.rotation.y * 0.8;

  // Body shape shows the hunger meter.
  const width = BODY_WIDTH[hungerZone(racer.energy)];
  body.scale.x += (width - body.scale.x) * Math.min(1, dt * 4);
  head.rotation.x = Math.sin(time * 3 + racer.id) * 0.06;

  shield.visible = !!racer.effects.shield;
  const boosting = !!racer.effects.boost;
  for (const f of view.flames) f.scale.setScalar(boosting ? 1.4 + Math.random() * 0.6 : 0.6);
}
