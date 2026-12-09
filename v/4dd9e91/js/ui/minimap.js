// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// Small top-down map with every pig as a coloured dot.
// Secret passages only appear once you've found them.
import { getPig } from '../config/pigs.js';
import { el, hexColor } from '../shared/dom.js';
import { fitTrack, strokePath } from './track-drawing.js';

const SIZE = 150;
const PAD = 10;

export function createMinimap(race, playerId, knownSecrets) {
  const canvas = el('canvas', { class: 'minimap', width: SIZE, height: SIZE, 'aria-hidden': 'true' });
  const ctx = canvas.getContext('2d');
  const { track } = race;
  const pts = track.main.samples;
  const fit = fitTrack(pts, SIZE, PAD);
  const colors = race.racers.map((r) => hexColor(getPig(r.pigId).color));
  const known = new Set(knownSecrets);

  function draw() {
    ctx.clearRect(0, 0, SIZE, SIZE);
    strokePath(ctx, fit, pts, true, 6, 'rgba(255,255,255,0.85)');
    for (const sc of track.shortcuts) {
      if (known.has(sc.index)) strokePath(ctx, fit, sc.path.samples, false, 3, 'rgba(255,215,0,0.9)');
    }
    const ordered = [...race.racers].sort((a, b) => (a.id === playerId) - (b.id === playerId));
    for (const r of ordered) {
      const me = r.id === playerId;
      ctx.beginPath();
      ctx.arc(fit.x(r.x), fit.z(r.z), me ? 5.5 : 4, 0, Math.PI * 2);
      ctx.fillStyle = colors[r.id];
      ctx.fill();
      ctx.lineWidth = me ? 2.5 : 1;
      ctx.strokeStyle = me ? '#fff' : '#333';
      ctx.stroke();
    }
  }

  return { node: canvas, draw, reveal: (index) => known.add(index) };
}
