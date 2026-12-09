// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// Pause screen. Online races keep running, so they only offer resume / leave.
import { el } from '../shared/dom.js';
import { button, overlay } from '../shared/ui-kit.js';

export function createPauseMenu({ title = '⏸ Paused', onResume, onRestart = null, onQuit }) {
  return overlay('pause', [
    el('h1', { text: title }),
    el('div', { class: 'col' }, [
      button('▶ Resume', onResume, 'primary'),
      onRestart ? button('🔁 Restart', onRestart) : null,
      button('🏠 Quit to menu', onQuit),
    ]),
  ]);
}
