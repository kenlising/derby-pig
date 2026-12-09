// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// Safe DOM building. Text is always set with textContent (never innerHTML),
// so names or saved data can never inject code into the page.

/** el('div', { class: 'x', text: 'hi', onclick: fn, 'aria-label': '...' }, children) */
export function el(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value == null || value === false) continue;
    if (key === 'class') node.className = value;
    else if (key === 'text') node.textContent = value;
    else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value === true ? '' : value);
  }
  for (const child of [].concat(children)) {
    if (child != null && child !== false) node.append(child);
  }
  return node;
}

export const hexColor = (n) => `#${n.toString(16).padStart(6, '0')}`;

export function show(node, visible = true) {
  node.hidden = !visible;
}

/** Set a CSS custom property (allowed by the page's security policy). */
export const setVar = (node, name, value) => node.style.setProperty(name, value);
