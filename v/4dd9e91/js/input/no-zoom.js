// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// Stop phones from zooming the page when you tap quickly or pinch by accident.
// (iPhone Safari ignores the "no zoom" viewport setting, so we block the
// gestures themselves.) Text boxes still work normally.
// Buttons and form controls already handle quick taps themselves (CSS touch-action).
const isControl = (target) => target instanceof Element && !!target.closest('button, input, textarea, select, label, a');

export function blockAccidentalZoom(doc = document) {
  // Pinch-zoom gestures (Safari).
  for (const type of ['gesturestart', 'gesturechange', 'gestureend']) {
    doc.addEventListener(type, (e) => e.preventDefault(), { passive: false });
  }
  // Two-finger pinches anywhere else.
  doc.addEventListener('touchmove', (e) => {
    if (e.touches.length > 1) e.preventDefault();
  }, { passive: false });
  // Double-tap zoom: a second tap within 350 ms doesn't count as a zoom.
  let lastTap = 0;
  doc.addEventListener('touchend', (e) => {
    const now = e.timeStamp;
    if (now - lastTap < 350 && !isControl(e.target)) e.preventDefault();
    lastTap = now;
  }, { passive: false });
  doc.addEventListener('dblclick', (e) => {
    if (!isControl(e.target)) e.preventDefault();
  });
}
