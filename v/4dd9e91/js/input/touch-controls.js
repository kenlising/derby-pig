// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// On-screen controls for phones and tablets (multi-touch: steer and use
// items at the same time). Steering is either ◀ ▶ buttons or a joystick.
import { el } from '../shared/dom.js';

function holdButton(label, cls, onChange) {
  const b = el('button', { class: `touch-btn ${cls}`, type: 'button', 'aria-label': cls, text: label });
  const set = (on) => (e) => {
    e.preventDefault();
    if (on) b.setPointerCapture?.(e.pointerId);
    b.classList.toggle('active', on);
    onChange(on);
  };
  b.addEventListener('pointerdown', set(true));
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(type, set(false));
  b.addEventListener('contextmenu', (e) => e.preventDefault());
  return b;
}

/** A thumb joystick: drag the knob sideways to steer, up to go, down to brake. */
function joystick(controller) {
  const knob = el('div', { class: 'stick-knob' });
  const base = el('div', { class: 'touch-stick', role: 'slider', 'aria-label': 'Joystick: steer, go and brake' }, [knob]);
  let id = null;
  const move = (e) => {
    const box = base.getBoundingClientRect();
    const r = box.width / 2;
    let x = (e.clientX - box.left - r) / r;
    let y = -(e.clientY - box.top - r) / r;
    const len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    knob.style.setProperty('--kx', `${x * 64}%`); // the knob travels to the rim
    knob.style.setProperty('--ky', `${-y * 64}%`);
    controller.setStick(x, y);
  };
  const release = () => {
    id = null;
    knob.style.setProperty('--kx', '0%');
    knob.style.setProperty('--ky', '0%');
    controller.setStick(null);
  };
  base.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    id = e.pointerId;
    base.setPointerCapture?.(id);
    move(e);
  });
  base.addEventListener('pointermove', (e) => { if (e.pointerId === id) move(e); });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    base.addEventListener(type, (e) => { if (e.pointerId === id) release(); });
  }
  return base;
}

/** options.joystick: steer with a thumb stick instead of ◀ ▶ buttons. */
export function createTouchControls(controller, { joystick: useStick = false } = {}) {
  const { held } = controller;
  const action = holdButton('⭐', 'action', (on) => on && controller.press());
  const skill = holdButton('🐽', 'skill', (on) => on && controller.pressSkill());
  const node = el('div', { class: 'touch-controls' }, [
    el('div', { class: 'touch-left' }, useStick ? [joystick(controller)] : [
      holdButton('◀', 'left', (on) => { held.left = on; }),
      holdButton('▶', 'right', (on) => { held.right = on; }),
    ]),
    el('div', { class: 'touch-right' }, [
      skill,
      action,
      holdButton('▼', 'brake', (on) => { held.down = on; }),
      holdButton('▲', 'gas', (on) => { held.up = on; }),
    ]),
  ]);

  return {
    node,
    /** The big action button shows what it will do right now. */
    setActionLabel: (text) => { if (action.textContent !== text) action.textContent = text; },
    setGasVisible: (visible) => node.classList.toggle('auto-accel', !visible),
    /** Skill button: the skill's icon when ready, seconds left while recharging. */
    setSkill(icon, secondsLeft) {
      const text = secondsLeft > 0 ? String(Math.ceil(secondsLeft)) : icon;
      if (skill.textContent !== text) skill.textContent = text;
      skill.classList.toggle('cooling', secondsLeft > 0);
    },
  };
}
