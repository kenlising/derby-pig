// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// Card lists for pig / skates / track / length / difficulty, shared by the main menu
// and the online lobby. Every list ends with a "🎲 Random" card.
import { DIFFICULTY } from '../config/difficulty.js';
import { PIGS } from '../config/pigs.js';
import { SKATES } from '../config/skates.js';
import { MAPS, getMap } from '../maps/index.js';
import { LENGTHS, bestKey } from '../maps/lengths.js';
import { el, hexColor } from '../shared/dom.js';
import { formatTime } from '../shared/format.js';
import { RANDOM } from '../shared/random-choice.js';
import { randomOption } from '../shared/ui-kit.js';
import { drawTrackPreview, lapLength, spanOf } from './track-drawing.js';

const PREVIEW_SIZE = 160;

/** A canvas with a bird's-eye picture of a track. */
function trackPicture(map, span = 0) {
  const canvas = el('canvas', { class: 'track-preview', width: PREVIEW_SIZE, height: PREVIEW_SIZE, 'aria-hidden': 'true' });
  drawTrackPreview(canvas, map, { span });
  return canvas;
}

/** taken: pig ids other players already picked (shown greyed out). */
export const pigOptions = (taken = []) => [
  ...PIGS.map((p) => ({
    id: p.id, title: p.name, subtitle: p.trait, swatch: hexColor(p.color), disabled: taken.includes(p.id),
    desc: `${p.desc} Skill ${p.skill.icon} ${p.skill.name}: ${p.skill.desc}`,
  })),
  randomOption('A random pig that nobody else picked.'),
];

export const skatesOptions = () => [
  ...SKATES.map((s) => ({ id: s.id, title: s.name, desc: s.desc })),
  randomOption(),
];

/** "Best 1:02.3 · 🤫 2 secrets found" for one track version. */
function recordLine(save, key) {
  if (!save) return '';
  const best = save.best[key];
  const found = save.secrets[key]?.length || 0;
  return [
    best ? `Best ${formatTime(best)}` : '',
    found ? `🤫 ${found} secret${found > 1 ? 's' : ''} found` : '',
  ].filter(Boolean).join(' · ');
}

/** A real difficulty for drawing maps ('random' draws the normal version). */
const shownDifficulty = (d) => (DIFFICULTY[d] ? d : 'normal');

/** Track cards. save (optional) adds best times and found secrets for the chosen length. */
export const mapOptions = (save, length = 'medium', difficulty = 'normal') => [
  ...MAPS.map((m) => ({
    id: m.id,
    title: m.name,
    preview: trackPicture(getMap(m.id, length, shownDifficulty(difficulty))),
    subtitle: recordLine(save, bestKey(m.id, length)),
    desc: m.desc,
    swatch: hexColor(m.theme.ground),
  })),
  randomOption('Any of the tracks.'),
];

/** Short / medium / long, drawn to scale for the chosen track: each has its own shape. */
export function lengthOptions(mapId, save, difficulty = 'normal') {
  const base = mapId === RANDOM ? null : mapId;
  const d = shownDifficulty(difficulty);
  const span = base ? spanOf(getMap(base, 'long', d)) : 0;
  return [
    ...Object.entries(LENGTHS).map(([id, len]) => {
      const map = base && getMap(base, id, d);
      return {
        id,
        title: len.label,
        preview: map ? trackPicture(map, span) : null,
        subtitle: [
          map ? `${Math.round(lapLength(map))} m a lap · ${map.shortcuts.length} secret passage${map.shortcuts.length > 1 ? 's' : ''}` : '',
          base ? recordLine(save, bestKey(base, id)) : '',
        ].filter(Boolean).join(' · '),
        desc: len.desc,
      };
    }),
    randomOption('Any length.'),
  ];
}

export const difficultyOptions = () => [
  ...Object.entries(DIFFICULTY).map(([id, d]) => ({ id, title: d.label })),
  randomOption('Feeling lucky?'),
];
