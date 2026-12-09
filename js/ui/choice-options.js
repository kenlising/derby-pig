// Card lists for pig / skates / track / difficulty, shared by the main menu
// and the online lobby. Every list ends with a "🎲 Random" card.
import { DIFFICULTY } from '../config/difficulty.js';
import { PIGS } from '../config/pigs.js';
import { SKATES } from '../config/skates.js';
import { MAPS } from '../maps/index.js';
import { hexColor } from '../shared/dom.js';
import { formatTime } from '../shared/format.js';
import { randomOption } from '../shared/ui-kit.js';

/** taken: pig ids other players already picked (shown greyed out). */
export const pigOptions = (taken = []) => [
  ...PIGS.map((p) => ({
    id: p.id, title: p.name, subtitle: p.trait, desc: p.desc, swatch: hexColor(p.color), disabled: taken.includes(p.id),
  })),
  randomOption('A random pig that nobody else picked.'),
];

export const skatesOptions = () => [
  ...SKATES.map((s) => ({ id: s.id, title: s.name, desc: s.desc })),
  randomOption(),
];

/** save (optional) adds best times and found secrets. */
export const mapOptions = (save) => [
  ...MAPS.map((m) => ({
    id: m.id,
    title: m.name,
    subtitle: save ? [
      save.best[m.id] ? `Best ${formatTime(save.best[m.id])}` : '',
      save.secrets[m.id]?.length ? '🤫 secret found' : '',
    ].filter(Boolean).join(' · ') : '',
    desc: m.desc,
    swatch: hexColor(m.theme.ground),
  })),
  randomOption('Any of the tracks.'),
];

export const difficultyOptions = () => [
  ...Object.entries(DIFFICULTY).map(([id, d]) => ({ id, title: d.label })),
  randomOption('Feeling lucky?'),
];
