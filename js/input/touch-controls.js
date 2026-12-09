// On-screen buttons for phones and tablets (multi-touch: steer and use
// items at the same time).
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

export function createTouchControls(controller) {
  const { held } = controller;
  const action = holdButton('⭐', 'action', (on) => on && controller.press());
  const skill = holdButton('🐽', 'skill', (on) => on && controller.pressSkill());
  const node = el('div', { class: 'touch-controls' }, [
    el('div', { class: 'touch-left' }, [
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
