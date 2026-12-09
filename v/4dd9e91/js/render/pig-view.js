// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// A cute cartoon pig on skates, plus its animation: skating stride, leaning,
// blinking, spinning out, curling into a ball on roll pads, hopping, ghosting,
// charging and celebrating. Its tummy grows when it eats and shrinks back
// when it loses energy or lets rip a big fart.
import { getPig } from '../config/pigs.js';
import { TUNING } from '../config/tuning.js';
import { shade } from '../shared/color.js';
import { geo, group, mat, mesh, scaled } from '../shared/three-kit.js';
import { buildSkate } from './skates-view.js';

const DARK = 0x2a1a22;
const WHITE = 0xffffff;
const BLUSH = 0xff7aa2;
const BALL_RADIUS = 1.35;
const HOP_TIME = 0.8;
const HOP_HEIGHT = 2.4;
const HEAD_Z = 0.85;
const BUBBLE_R = 2.7; // big enough for the head, accessory and skates
const BUBBLE_Y = 2;
const HEAD_Y = 2.35;
const HEAD_SIZE = 1.14; // big chibi head

// Tummy size: grows with energy gained, shrinks with energy lost; big farts reset it.
const FAT_PER_ENERGY = 0.012;
const FAT_MAX = 0.6;
const WEAK_SIZE = 0.8; // a hungry pig looks skinny

export function buildPig(racer) {
  const pig = getPig(racer.pigId);
  const skin = mat(pig.color, { smooth: true });
  const snoutMat = mat(pig.snout, { smooth: true });
  const bellyMat = mat(shade(pig.color, 0.45), { smooth: true });

  // Round tummy with a paler belly patch. `tummy` is what grows and shrinks.
  const torso = scaled(mesh(geo.ball(1), skin), 1, 0.92, 1.05);
  const belly = scaled(mesh(geo.ball(0.8), bellyMat, 0, -0.15, 0.35), 0.95, 0.85, 0.75);
  if (pig.spots) addSpots(torso, mat(pig.spots, { smooth: true }));
  const tummy = group(torso, belly);
  tummy.position.y = 1.3;

  const head = buildHead(skin, snoutMat, mat(shade(pig.snout, 0.35), { smooth: true }));
  head.add(buildAccessory(racer.pigId), buildTuft(skin));
  head.scale.setScalar(HEAD_SIZE);
  head.position.set(0, HEAD_Y, HEAD_Z);

  const tail = buildTail(snoutMat);
  tail.position.set(0, 1.55, -1.05);

  const legs = [[0.5, 0.45], [-0.5, 0.45], [0.5, -0.45], [-0.5, -0.45]].map(([x, z]) => {
    const leg = group(mesh(geo.capsule(0.22, 0.3), skin, 0, -0.42, 0), skateAt(racer.skatesId));
    leg.position.set(x, 1.0, z);
    leg.userData.x = x;
    return leg;
  });

  const model = group(tummy, head, tail, ...legs);
  const ball = buildBall(skin, snoutMat);
  ball.visible = false;

  // Bubble shield: a shimmering bubble with a bright rim, sized to the whole pig.
  const shieldRim = mesh(geo.smoothTorus(BUBBLE_R * 0.98, 0.06, Math.PI * 2), mat(0xe8fbff, { emissive: 0x3aa8d8, smooth: true }), 0, 0, 0);
  const shield = group(
    mesh(geo.ball(BUBBLE_R), mat(0x9be7ff, { opacity: 0.28, emissive: 0x1a5a7a, smooth: true })),
    shieldRim,
    mesh(geo.ball(0.35), mat(WHITE, { opacity: 0.7, emissive: 0x888888, smooth: true }), -1.1, 1.4, 1.5), // shine
  );
  shield.position.y = BUBBLE_Y;
  shield.visible = false;
  const ghost = mesh(geo.ball(BUBBLE_R + 0.1), mat(WHITE, { opacity: 0.35, smooth: true }), 0, BUBBLE_Y, 0);
  ghost.visible = false;
  // Dizzy stars circle the head after a spin-out, stun or dizzy spell.
  const stars = group(...[0, 1, 2].map((i) => mesh(geo.smoothCone(0.22, 0.3), mat(0xffe14d, { emissive: 0x806000, smooth: true }),
    Math.cos(i * 2.1) * 0.9, 0, Math.sin(i * 2.1) * 0.9)));
  stars.visible = false;
  const shadow = mesh(geo.disc(1.4), mat(0x000000, { opacity: 0.25 }), 0, 0.22, 0);

  const lift = group(model, ball, shield, ghost, stars); // everything that leaves the ground when hopping
  const root = group(lift, shadow);
  return {
    root, lift, model, ball, tummy, head, tail, legs, shield, ghost, stars, shadow,
    eyes: head.getObjectByName('eyes'),
    flames: findFlames(legs),
    stride: Math.random() * 6, cheer: 0, twirl: 0,
    fat: 0, size: 1, headForward: 0, gulp: 0, squash: 0, lastEnergy: null, blink: 2 + Math.random() * 3,
  };
}

/** Big round head: shiny eyes, blush, button snout and a little smile. */
function buildHead(skin, snoutMat, innerEarMat) {
  const snout = mesh(geo.roundCyl(0.36, 0.4, 0.3), snoutMat, 0, -0.18, 0.78);
  snout.rotation.x = Math.PI / 2;
  const nostrils = [1, -1].map((s) => scaled(mesh(geo.ball(0.07), mat(DARK, { smooth: true }), s * 0.13, -0.18, 0.94), 0.8, 1.3, 0.5));

  const eye = (s) => group(
    scaled(mesh(geo.ball(0.23), mat(WHITE, { smooth: true })), 1, 1.2, 0.58),
    scaled(mesh(geo.ball(0.165), mat(DARK, { smooth: true }), 0, -0.01, 0.075), 1, 1.2, 0.58),
    mesh(geo.ball(0.06), mat(WHITE, { emissive: 0x888888, smooth: true }), s * 0.06, 0.08, 0.17), // sparkles
    mesh(geo.ball(0.03), mat(WHITE, { emissive: 0x888888, smooth: true }), -s * 0.05, -0.08, 0.17),
  ).translateX(s * 0.33).translateY(0.16).translateZ(0.65);
  const eyes = group(eye(1), eye(-1));
  eyes.name = 'eyes';

  const blush = [1, -1].map((s) => {
    const b = scaled(mesh(geo.ball(0.17), mat(BLUSH, { opacity: 0.75, smooth: true }), s * 0.56, -0.12, 0.55), 1, 0.6, 0.35);
    b.lookAt(s * 3, -0.4, 3);
    return b;
  });

  const smile = mesh(geo.smoothTorus(0.12, 0.03, Math.PI), mat(DARK, { smooth: true }), 0, -0.46, 0.73);
  smile.rotation.z = Math.PI; // curve down = smile

  return group(
    scaled(mesh(geo.ball(0.85), skin), 1.05, 0.95, 1),
    snout, ...nostrils, eyes, ...blush, smile,
    floppyEar(skin, innerEarMat, 1), floppyEar(skin, innerEarMat, -1),
  );
}

/** A little tuft of hair on top. */
function buildTuft(skin) {
  const tuft = group(...[-1, 0, 1].map((i) => scaled(mesh(geo.ball(0.13), skin, i * 0.12, 0, Math.abs(i) * -0.05), 0.8, 1.4, 0.8).rotateZ(-i * 0.5)));
  tuft.position.set(0, 0.82, 0.12);
  return tuft;
}

const ball = (r, color, x, y, z) => mesh(geo.ball(r), mat(color, { smooth: true }), x, y, z);

/** Each pig wears something of its own, so you can tell them apart from behind. */
const ACCESSORIES = {
  rosie: () => group( // a big pink bow
    scaled(ball(0.26, 0xff4f9a, -0.22, 0, 0), 1, 0.7, 0.4).rotateZ(0.4),
    scaled(ball(0.26, 0xff4f9a, 0.22, 0, 0), 1, 0.7, 0.4).rotateZ(-0.4),
    ball(0.11, 0xd6246e, 0, 0, 0.04),
  ).translateX(0.42).translateY(0.72).rotateZ(-0.5),
  truffle: () => group( // a yellow hard hat
    scaled(ball(0.62, 0xffc400, 0, 0, 0), 1, 0.55, 1),
    scaled(mesh(geo.roundCyl(0.75, 0.75, 0.05), mat(0xffc400, { smooth: true }), 0, -0.05, 0.12), 1, 1, 1),
    scaled(ball(0.14, 0xffe680, 0, 0.18, 0.55), 1.2, 0.6, 0.4),
  ).translateY(0.7),
  dottie: () => group( // a daisy
    ...[0, 1, 2, 3, 4].map((i) => scaled(ball(0.12, WHITE, Math.cos(i * 1.257) * 0.16, Math.sin(i * 1.257) * 0.16, 0), 1, 1, 0.4)),
    ball(0.09, 0xffd23f, 0, 0, 0.04),
  ).translateX(-0.45).translateY(0.7).rotateY(-0.4),
  goldie: () => group( // a little crown
    mesh(geo.roundCyl(0.32, 0.32, 0.22), mat(0xffd700, { emissive: 0x332200, smooth: true }), 0, 0, 0),
    ...[0, 1, 2, 3, 4].map((i) => mesh(geo.smoothCone(0.08, 0.22), mat(0xffd700, { emissive: 0x332200, smooth: true }), Math.cos(i * 1.257) * 0.27, 0.2, Math.sin(i * 1.257) * 0.27)),
    ball(0.06, 0xff3b6b, 0, 0.02, 0.32),
  ).translateY(0.86).rotateX(-0.15),
  bluebell: () => group( // a cosy beanie with a pom-pom
    scaled(ball(0.64, 0x3a5fcf, 0, 0, 0), 1, 0.6, 1),
    mesh(geo.roundCyl(0.66, 0.66, 0.14), mat(WHITE, { smooth: true }), 0, -0.06, 0),
    ball(0.17, WHITE, 0, 0.4, 0),
  ).translateY(0.62).rotateX(-0.12),
  mossy: () => group( // a leaf sprout
    mesh(geo.roundCyl(0.03, 0.04, 0.35), mat(0x3f8f2f, { smooth: true }), 0, 0.15, 0),
    scaled(ball(0.16, 0x5fcf4a, 0.14, 0.32, 0), 1.4, 0.4, 0.8).rotateZ(0.4),
    scaled(ball(0.16, 0x5fcf4a, -0.14, 0.3, 0), 1.4, 0.4, 0.8).rotateZ(-0.4),
  ).translateY(0.78),
  pepper: () => group( // cool sunglasses
    ...[1, -1].map((s) => scaled(ball(0.22, 0x1a1a1a, s * 0.33, 0, 0), 1.1, 0.8, 0.35)),
    mesh(geo.roundCyl(0.03, 0.03, 0.3), mat(0x1a1a1a, { smooth: true }), 0, 0.02, -0.02).rotateZ(Math.PI / 2),
  ).translateY(0.17).translateZ(0.8),
  biscuit: () => group( // a tall chef's hat
    mesh(geo.roundCyl(0.38, 0.38, 0.45), mat(WHITE, { smooth: true }), 0, 0, 0),
    scaled(ball(0.5, WHITE, 0, 0.4, 0), 1, 0.65, 1),
  ).translateY(0.92).rotateX(-0.1),
  ziggy: () => { // a propeller cap (the propeller spins in animatePig)
    const prop = group(
      scaled(ball(0.3, 0xffe14d, 0.3, 0, 0), 1, 0.12, 0.35),
      scaled(ball(0.3, 0x55c8ff, -0.3, 0, 0), 1, 0.12, 0.35),
    );
    prop.name = 'propeller';
    prop.position.y = 0.42;
    return group(
      scaled(ball(0.6, 0xff4f9a, 0, 0, 0), 1, 0.5, 1),
      mesh(geo.roundCyl(0.03, 0.03, 0.3), mat(0x333333, { smooth: true }), 0, 0.28, 0),
      prop,
    ).translateY(0.66);
  },
  coco: () => group( // a cherry on top
    ball(0.2, 0xe0203a, 0, 0, 0),
    mesh(geo.roundCyl(0.025, 0.025, 0.3), mat(0x3f8f2f, { smooth: true }), 0.05, 0.22, 0).rotateZ(-0.3),
  ).translateY(0.98),
};

function buildAccessory(pigId) {
  return ACCESSORIES[pigId]?.() ?? group();
}

/** Soft, floppy ear with a pink inside, tipped forward. */
function floppyEar(skin, innerMat, side) {
  const outer = scaled(mesh(geo.ball(0.3), skin), 0.85, 1.15, 0.35);
  const inner = scaled(mesh(geo.ball(0.22), innerMat, 0, -0.03, 0.07), 0.7, 0.95, 0.25);
  const ear = group(outer, inner);
  ear.position.set(side * 0.52, 0.66, 0.05);
  ear.rotation.set(0.5, side * 0.2, -side * 0.55);
  return ear;
}

/** A springy curly tail. */
function buildTail(material) {
  const curl = mesh(geo.smoothTorus(0.2, 0.07, Math.PI * 1.8), material);
  const curl2 = mesh(geo.smoothTorus(0.12, 0.06, Math.PI * 1.6), material, 0.06, 0.16, -0.1);
  const tail = group(curl, curl2);
  tail.rotation.y = Math.PI / 2;
  return tail;
}

function addSpots(body, spotMat) {
  for (const [x, y, z] of [[0.62, 0.3, 0.3], [-0.5, 0.52, -0.4], [0.2, 0.72, -0.62], [-0.7, 0.12, 0.45]]) {
    const spot = mesh(geo.ball(0.26), spotMat, x, y, z);
    spot.scale.set(1, 0.45, 1);
    spot.lookAt(x * 3, y * 3, z * 3);
    body.add(spot);
  }
}

/** Curled-up pig for roll pads: a ball with a snout, ears, blush and tail. */
function buildBall(skin, snoutMat) {
  const snout = mesh(geo.roundCyl(0.32, 0.36, 0.2), snoutMat, 0, 0, BALL_RADIUS);
  snout.rotation.x = Math.PI / 2;
  const spin = group(
    mesh(geo.ball(BALL_RADIUS), skin),
    snout,
    floppyEar(skin, snoutMat, 1).translateY(BALL_RADIUS * 0.45),
    floppyEar(skin, snoutMat, -1).translateY(BALL_RADIUS * 0.45),
    buildTail(snoutMat).translateZ(-BALL_RADIUS),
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

/** A short happy hop, e.g. after winning a duel. */
export const cheer = (view, seconds = 0.9) => { view.cheer = Math.max(view.cheer, seconds); };

/** A big fart empties the tummy: back to regular size with a squishy wobble. */
export function deflate(view, amount = 1) {
  view.fat *= 1 - amount;
  view.squash = 0.5;
}

/** Tummy size follows energy changes (eating, snacks, hunger) and farts. */
function updateTummy(view, racer, dt) {
  const delta = view.lastEnergy == null ? 0 : racer.energy - view.lastEnergy;
  view.lastEnergy = racer.energy;
  view.fat = Math.min(FAT_MAX, Math.max(0, view.fat + delta * FAT_PER_ENERGY));
  if (delta > 3) view.gulp = 0.35; // a mouthful: little bulge

  const base = racer.energy < TUNING.hunger.weakBelow ? WEAK_SIZE : 1;
  view.size += (base + view.fat - view.size) * Math.min(1, dt * 5);
  view.gulp = Math.max(0, view.gulp - dt);
  view.squash = Math.max(0, view.squash - dt);
  const wobble = Math.sin(view.gulp * 30) * view.gulp * 0.25 + Math.sin(view.squash * 25) * view.squash * 0.35;
  const s = view.size;
  view.tummy.scale.set(s * (1 + wobble), 0.75 + s * 0.25 - wobble * 0.5, s * (1 + wobble));
  // The head sits a little higher on a rounder pig.
  view.head.position.y = HEAD_Y + (s - 1) * 1.2;
  view.headForward = (s - 1) * 0.85;
  view.tail.position.z = -1.05 * s;
  for (const leg of view.legs) leg.position.x = leg.userData.x * Math.max(1, s);
}

/** Blink every few seconds. */
function updateBlink(view, dt) {
  view.blink -= dt;
  if (view.blink < -0.12) view.blink = 2 + Math.random() * 3;
  view.eyes.scale.y = view.blink < 0 ? 0.12 : 1;
}

/** Update one pig's pose from the simulation state. */
export function animatePig(view, racer, dt, time) {
  const { root, lift, model, ball, head, tail, legs, shield, ghost, shadow } = view;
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
  model.rotation.x = racer.effects.charge ? 0.3 : model.rotation.x * 0.85; // head-down charge

  // Hop (Dottie's skill) and celebrations lift the whole pig.
  let height = 0;
  if (racer.effects.hop) height = Math.sin(Math.PI * (1 - racer.effects.hop / HOP_TIME)) * HOP_HEIGHT;
  view.cheer = Math.max(0, view.cheer - dt);
  if (view.cheer > 0) height = Math.max(height, Math.abs(Math.sin(view.cheer * 9)) * 1.1);
  if (racer.finished) celebrate(view, racer, dt, time);
  else view.twirl = view.finishHop = 0;
  lift.position.y = Math.max(height, view.finishHop || 0);
  shadow.scale.setScalar((1 - Math.min(0.5, lift.position.y / 5)) * view.size);
  tail.rotation.z = racer.finished || view.cheer > 0 ? Math.sin(time * 20) * 0.6 : Math.sin(time * 6 + racer.id) * 0.2;

  // Ghost: a pale aura and a flickering body.
  ghost.visible = !!racer.effects.ghost;
  if (racer.effects.ghost) model.visible = !rolling && Math.sin(time * 40) > -0.3;

  updateTummy(view, racer, dt);
  updateBlink(view, dt);
  view.propeller ??= head.getObjectByName('propeller') || false;
  if (view.propeller) view.propeller.rotation.y += dt * (6 + Math.abs(racer.speed));
  head.rotation.x = Math.sin(time * 3 + racer.id) * 0.06;
  head.rotation.z = Math.sin(time * 2 + racer.id) * 0.05; // a cute little head tilt

  // Bubbles grow with a chubby pig and wobble gently.
  const fit = 1 + (view.size - 1) * 0.95;
  shield.visible = !!racer.effects.shield;
  if (shield.visible) {
    const wob = Math.sin(time * 5) * 0.03;
    shield.scale.set(fit + wob, fit - wob, fit + wob);
    shield.position.y = BUBBLE_Y * fit;
    view.shield.children[1].rotation.set(Math.PI / 2 + Math.sin(time * 2) * 0.4, time, 0);
  }
  ghost.scale.setScalar(fit);
  ghost.position.y = BUBBLE_Y * fit;
  const dizzy = racer.effects.spin || racer.effects.stun || racer.effects.dizzy;
  view.stars.visible = !!dizzy && !rolling;
  if (dizzy) {
    view.stars.position.set(0, head.position.y + 1.3, head.position.z);
    view.stars.rotation.y = time * 6;
  }
  head.position.z = HEAD_Z + view.headForward + (racer.effects.gatling ? Math.sin(time * 60) * 0.08 : 0); // rat-a-tat
  const boosting = !!racer.effects.boost;
  for (const f of view.flames) f.scale.setScalar(boosting ? 1.4 + Math.random() * 0.6 : 0.6);
}

/** After the finish: happy bouncing, and the top three do a twirl every couple of seconds. */
function celebrate(view, racer, dt, time) {
  view.finishHop = Math.abs(Math.sin(time * 5 + racer.id)) * (racer.rank === 1 ? 1.0 : 0.6);
  if (racer.rank > 3) return;
  view.twirl += dt;
  const phase = view.twirl % 2.4;
  if (phase < 0.6) view.model.rotation.y = (phase / 0.6) * Math.PI * 2;
}
