// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// Sound effects made with the Web Audio API: no audio files needed.
// Browsers only allow sound after a tap/click, so call unlock() from one.

let ctx = null;
let master = null;
let muted = false;
let noiseBuffer = null;

export function unlockAudio() {
  if (!ctx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    ctx = new Ctx();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') ctx.resume();
}

export function setMuted(on) {
  muted = !!on;
  if (master) master.gain.value = muted ? 0 : 0.5;
}

/** A pitched tone that slides from f0 to f1. */
function tone(type, f0, f1, dur, vol = 0.3, delay = 0) {
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(f0, t);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(gain).connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

/** Filtered noise burst (crunches, splats, whooshes). */
function noise(dur, freq, vol = 0.3, q = 1) {
  const t = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  filter.Q.value = q;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(filter).connect(gain).connect(master);
  src.start(t);
  src.stop(t + dur);
}

/** The star of the show: a wobbly low buzz with a noisy edge. */
function fart(power = 1) {
  const t = ctx.currentTime;
  const dur = 0.5 + power * 0.5;
  const osc = ctx.createOscillator();
  const wobble = ctx.createOscillator();
  const wobbleGain = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(95 + Math.random() * 30, t);
  osc.frequency.exponentialRampToValueAtTime(55, t + dur);
  wobble.frequency.value = 18 + Math.random() * 10;
  wobbleGain.gain.value = 25;
  wobble.connect(wobbleGain).connect(osc.frequency);
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  gain.gain.setValueAtTime(0.001, t);
  gain.gain.exponentialRampToValueAtTime(0.5 * power, t + 0.04);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(filter).connect(gain).connect(master);
  osc.start(t);
  wobble.start(t);
  osc.stop(t + dur);
  wobble.stop(t + dur);
  noise(dur * 0.6, 200, 0.15 * power, 0.7);
}

const SOUNDS = {
  fart: (o) => fart(o.power ?? 1),
  feed: () => noise(0.06, 1800, 0.12, 2),
  eat: () => { noise(0.08, 1200, 0.25, 1.5); tone('square', 500, 300, 0.08, 0.08, 0.05); },
  box: () => [0, 0.07, 0.14].forEach((d, i) => tone('triangle', 520 * (1 + i * 0.25), 560 * (1 + i * 0.25), 0.1, 0.18, d)),
  item: () => tone('triangle', 700, 1100, 0.15, 0.2),
  debuff: () => tone('sawtooth', 400, 120, 0.35, 0.15),
  count: () => tone('sine', 660, 660, 0.15, 0.25),
  go: () => tone('sine', 990, 990, 0.3, 0.3),
  hit: () => { noise(0.2, 300, 0.4, 0.8); tone('sine', 160, 60, 0.2, 0.3); },
  whoosh: () => noise(0.35, 900, 0.25, 0.6),
  duel: () => [0, 0.1].forEach((d) => tone('square', 330, 330, 0.08, 0.12, d)),
  secret: () => [523, 659, 784, 1047].forEach((f, i) => tone('triangle', f, f, 0.18, 0.15, i * 0.09)),
  lap: () => [784, 988].forEach((f, i) => tone('triangle', f, f, 0.15, 0.18, i * 0.1)),
  finish: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone('triangle', f, f, 0.2, 0.18, i * 0.12)),
  click: () => tone('sine', 800, 600, 0.05, 0.1),
  pew: () => tone('square', 900, 500, 0.04, 0.05),
  zap: () => { tone('sawtooth', 1200, 80, 0.4, 0.2); noise(0.3, 2500, 0.2, 1); },
  skill: () => [440, 660, 880].forEach((f, i) => tone('triangle', f, f * 1.2, 0.09, 0.16, i * 0.05)),
  boing: () => { tone('sine', 220, 880, 0.25, 0.3); tone('triangle', 330, 990, 0.2, 0.12, 0.05); },
  bonk: () => { noise(0.15, 500, 0.4, 1); tone('square', 200, 90, 0.15, 0.15); },
  cheer: () => [659, 784, 988, 1319].forEach((f, i) => tone('triangle', f, f, 0.12, 0.12, i * 0.08)),
};

export function play(name, options = {}) {
  if (!ctx || muted || ctx.state !== 'running') return;
  try {
    SOUNDS[name]?.(options);
  } catch {
    // Sound is a bonus; never let it break the game.
  }
}
