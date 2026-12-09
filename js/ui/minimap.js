// Small top-down map with every pig as a coloured dot.
// Secret passages only appear once you've found them.
import { getPig } from '../config/pigs.js';
import { el, hexColor } from '../shared/dom.js';

const SIZE = 150;
const PAD = 10;

export function createMinimap(race, playerId, knownSecrets) {
  const canvas = el('canvas', { class: 'minimap', width: SIZE, height: SIZE, 'aria-hidden': 'true' });
  const ctx = canvas.getContext('2d');
  const { track } = race;
  const pts = track.main.samples;
  const xs = pts.map((p) => p.x);
  const zs = pts.map((p) => p.z);
  const minX = Math.min(...xs);
  const minZ = Math.min(...zs);
  const scale = (SIZE - PAD * 2) / Math.max(Math.max(...xs) - minX, Math.max(...zs) - minZ);
  // Mirror x so the map matches what you see from behind your pig.
  const px = (x) => SIZE - (PAD + (x - minX) * scale);
  const pz = (z) => SIZE - (PAD + (z - minZ) * scale);
  const colors = race.racers.map((r) => hexColor(getPig(r.pigId).color));
  const known = new Set(knownSecrets);

  function strokePath(samples, closed, width, color) {
    ctx.beginPath();
    samples.forEach((p, i) => (i ? ctx.lineTo(px(p.x), pz(p.z)) : ctx.moveTo(px(p.x), pz(p.z))));
    if (closed) ctx.closePath();
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
  }

  function draw() {
    ctx.clearRect(0, 0, SIZE, SIZE);
    strokePath(pts, true, 6, 'rgba(255,255,255,0.85)');
    for (const sc of track.shortcuts) {
      if (known.has(sc.index)) strokePath(sc.path.samples, false, 3, 'rgba(255,215,0,0.9)');
    }
    const ordered = [...race.racers].sort((a, b) => (a.id === playerId) - (b.id === playerId));
    for (const r of ordered) {
      const me = r.id === playerId;
      ctx.beginPath();
      ctx.arc(px(r.x), pz(r.z), me ? 5.5 : 4, 0, Math.PI * 2);
      ctx.fillStyle = colors[r.id];
      ctx.fill();
      ctx.lineWidth = me ? 2.5 : 1;
      ctx.strokeStyle = me ? '#fff' : '#333';
      ctx.stroke();
    }
  }

  return { node: canvas, draw, reveal: (index) => known.add(index) };
}
