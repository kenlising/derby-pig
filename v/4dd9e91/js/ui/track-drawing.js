// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// Drawing a track from above on a 2D canvas: used by the race minimap and
// the track previews in the menu.
import { hexColor } from '../shared/dom.js';
import { createHazards } from '../world/hazards.js';
import { buildTrack } from '../world/track.js';

/**
 * Fit points into a size × size box. Mirrors x so the map matches what you
 * see from behind your pig. `span` (optional) fixes the world size shown,
 * so tracks of different lengths keep their true size.
 */
export function fitTrack(samples, size, pad, span = 0) {
  const xs = samples.map((p) => p.x);
  const zs = samples.map((p) => p.z);
  const minX = Math.min(...xs);
  const minZ = Math.min(...zs);
  const w = Math.max(...xs) - minX;
  const h = Math.max(...zs) - minZ;
  const scale = (size - pad * 2) / Math.max(span, w, h);
  const offX = (size - w * scale) / 2;
  const offZ = (size - h * scale) / 2;
  return {
    scale,
    x: (x) => size - (offX + (x - minX) * scale),
    z: (z) => size - (offZ + (z - minZ) * scale),
  };
}

export function strokePath(ctx, fit, samples, closed, width, color) {
  ctx.beginPath();
  samples.forEach((p, i) => (i ? ctx.lineTo(fit.x(p.x), fit.z(p.z)) : ctx.moveTo(fit.x(p.x), fit.z(p.z))));
  if (closed) ctx.closePath();
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.lineJoin = 'round';
  ctx.stroke();
}

const HAZARD_DOTS = {
  pad: '#ffb000', roll: '#a050d0', spring: '#30c0ff', slim: '#ff6fae',
};

const tracks = new Map();
const trackOf = (map) => {
  const key = `${map.id}|${map.size}|${map.difficulty}`;
  if (!tracks.has(key)) tracks.set(key, buildTrack(map));
  return tracks.get(key);
};

/**
 * A little picture of a track for the menu: road in the map's colours,
 * the start line, boost / roll / spring pads and moving obstacles.
 * Secret passages stay secret!
 */
export function drawTrackPreview(canvas, map, { span = 0 } = {}) {
  const ctx = canvas.getContext('2d');
  const size = canvas.width;
  const track = trackOf(map);
  const s = track.main.samples;
  const fit = fitTrack(s, size, size * 0.08, span);
  const roadWidth = Math.max(3, track.halfWidth * 2 * fit.scale);
  const t = map.theme;

  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = hexColor(t.ground);
  ctx.beginPath();
  ctx.roundRect(0, 0, size, size, size * 0.1);
  ctx.fill();
  strokePath(ctx, fit, s, true, roadWidth + 4, hexColor(t.curbB));
  strokePath(ctx, fit, s, true, roadWidth, hexColor(t.road));

  for (const h of createHazards(map, track)) {
    const color = HAZARD_DOTS[h.type];
    if (!color) continue;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(fit.x(h.x), fit.z(h.z), Math.max(2, roadWidth * 0.3), 0, Math.PI * 2);
    ctx.fill();
  }
  for (const m of map.movers || []) {
    const p = s[Math.floor(m.t * s.length) % s.length];
    ctx.font = `${Math.round(size * 0.11)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(m.icon || '⚠️', fit.x(p.x), fit.z(p.z));
  }

  // Start line: a little chequered flag where the race begins.
  const start = s[0];
  ctx.save();
  ctx.translate(fit.x(start.x), fit.z(start.z));
  ctx.rotate(Math.atan2(start.nx, -start.nz));
  for (let i = -2; i < 2; i++) {
    ctx.fillStyle = i % 2 ? '#fff' : '#111';
    ctx.fillRect(i * roadWidth / 4, -2.5, roadWidth / 4, 5);
  }
  ctx.restore();
  return track;
}

/** The world width or height of a track (whichever is bigger). */
export function spanOf(map) {
  const s = trackOf(map).main.samples;
  const xs = s.map((p) => p.x);
  const zs = s.map((p) => p.z);
  return Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs));
}

/** One lap, in metres (one world unit = one metre). */
export const lapLength = (map) => trackOf(map).length;
