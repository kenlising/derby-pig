// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// Online menu: nickname, privacy, then Quick play / Create a room / Join by code.
import { el } from '../shared/dom.js';
import { NAME_MAX, cleanName, tidyTyping } from '../shared/names.js';
import { button } from '../shared/ui-kit.js';
import { normalizeCode } from '../net/room-codes.js';
import { toggle } from './menu.js';

/** Text box that keeps only allowed characters as you type. */
export function textInput({ value, maxlength, placeholder, label, clean, onInput }) {
  return el('input', {
    class: 'text-input', type: 'text', value, maxlength, placeholder, 'aria-label': label,
    autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false',
    oninput: (e) => {
      const tidy = clean(e.target.value);
      if (tidy !== e.target.value) e.target.value = tidy;
      onInput(tidy);
    },
  });
}

export const privacyNote = () => el('p', { class: 'privacy-note', text:
  '🔒 Online, your browser connects straight to the other players in your room. They can see your public IP address '
  + '(roughly which town and internet provider you use), like in most online games that link players directly. '
  + 'Nothing else is shared: no account, no email, just your nickname. Play with people you trust.' });

/** handlers: onQuick(), onCreate(), onJoin(code), onBack(), onChange() */
export function createOnlineMenu(save, { onQuick, onCreate, onJoin, onBack, onChange }, { status = '', joinCode = '' } = {}) {
  const name = textInput({
    value: save.name, maxlength: NAME_MAX, placeholder: 'Nickname', label: 'Nickname',
    clean: tidyTyping,
    onInput: (v) => { save.name = cleanName(v); onChange(); },
  });
  const code = textInput({
    value: joinCode, maxlength: 5, placeholder: 'K7QX2', label: 'Room code',
    clean: (v) => v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5),
    onInput: () => refresh(),
  });
  const quickBtn = button('⚡ Quick play', onQuick, 'primary big');
  const createBtn = button('🏠 Create a private room', onCreate, 'big');
  const joinBtn = button('Join', () => onJoin(normalizeCode(code.value)), 'primary');
  code.addEventListener('keydown', (e) => e.key === 'Enter' && !joinBtn.disabled && joinBtn.click());

  // Nothing connects until the player has agreed to the IP note.
  function refresh() {
    quickBtn.disabled = createBtn.disabled = !save.ipConsent;
    joinBtn.disabled = !save.ipConsent || !normalizeCode(code.value);
  }
  const consent = toggle('I understand that players in my room can see my IP address', save.ipConsent, (on) => {
    save.ipConsent = on;
    onChange();
    refresh();
  });
  refresh();

  return el('div', { class: 'menu online' }, [
    el('header', { class: 'title' }, [el('h1', { text: 'ONLINE' }), el('p', { text: 'Race your friends. 2–6 players, computer pigs fill the rest.' })]),
    status ? el('p', { class: 'status-line', role: 'alert', text: status }) : null,
    el('section', { class: 'panel' }, [
      el('h2', { text: '🐷 Your nickname' }),
      name,
      el('small', { text: "Don't use your real name. Letters, numbers, spaces, - and _ only." }),
    ]),
    el('section', { class: 'panel' }, [privacyNote(), consent]),
    el('section', { class: 'panel online-actions' }, [
      quickBtn,
      el('small', { text: 'Join anyone who is waiting. The race starts 20 s after a second player arrives.' }),
      createBtn,
      el('small', { text: 'Get a code to share with friends. You press Start.' }),
      el('div', { class: 'join-row' }, [code, joinBtn]),
    ]),
    el('div', { class: 'menu-actions' }, [button('⬅ Back', onBack)]),
  ]);
}

/** "Connecting…" screen with a cancel button. */
export const connectingScreen = (text, onCancel) => el('div', { class: 'menu online connecting' }, [
  el('p', { class: 'spinner', 'aria-hidden': 'true', text: '🐷' }),
  el('h2', { text }),
  button('Cancel', onCancel),
]);
