// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// Short pop-up messages ("SECRET PASSAGE!", "+ Corn Cob", "SLAM!").
import { el } from '../shared/dom.js';

const MAX_VISIBLE = 3;

export function createToasts() {
  const node = el('div', { class: 'toasts', 'aria-live': 'polite' });

  function show(text, cls = '', seconds = 1.6) {
    while (node.childElementCount >= MAX_VISIBLE) node.firstElementChild.remove();
    const t = el('div', { class: `toast ${cls}`, text });
    node.append(t);
    setTimeout(() => t.remove(), seconds * 1000);
  }

  return { node, show };
}
