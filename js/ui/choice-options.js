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

/** save (optional) adds best times (for the chosen length) and found secrets. */
export const mapOptions = (save, length = 'medium') => [
  ...MAPS.map((m) => ({
    id: m.id,
    title: m.name,
    preview: trackPicture(getMap(m.id, length)),
    subtitle: save ? [
      save.best[bestKey(m.id, length)] ? `Best ${formatTime(save.best[bestKey(m.id, length)])}` : '',
      save.secrets[m.id]?.length ? '🤫 secret found' : '',
    ].filter(Boolean).join(' · ') : '',
    desc: m.desc,
    swatch: hexColor(m.theme.ground),
  })),
  randomOption('Any of the tracks.'),
];

/** Short / medium / long, drawn to scale for the chosen track. */
export function lengthOptions(mapId, save) {
  const base = mapId === RANDOM ? null : mapId;
  const span = base ? spanOf(getMap(base, 'long')) : 0;
  return [
    ...Object.entries(LENGTHS).map(([id, len]) => {
      const map = base && getMap(base, id);
      const best = map && save?.best[bestKey(base, id)];
      return {
        id,
        title: len.label,
        preview: map ? trackPicture(map, span) : null,
        subtitle: [map ? `${Math.round(lapLength(map))} m a lap` : '', best ? `Best ${formatTime(best)}` : ''].filter(Boolean).join(' · '),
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
