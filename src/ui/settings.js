// Instellingen (tandwiel rechtsboven): geluid, dag en nacht, trillen.
import { bus } from '../bus.js';
import { t, lang, setLanguage } from '../i18n.js';

const GEAR = `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 6l3 1 1 4 3 2 4-1 2 3-2 4v3l2 4-2 3-4-1-3 2-1 4-3 1-3-1-1-4-3-2-4 1-2-3 2-4v-3l-2-4 2-3 4 1 3-2 1-4z" fill="#F5EEE3" stroke="#2F2A26" stroke-width="2.6" stroke-linejoin="round"/><circle cx="20" cy="20" r="5" fill="#8FB5A6" stroke="#2F2A26" stroke-width="2.6"/></svg>`;

export function createSettings({ state, hud, audio }) {
  const G = state.G;
  G.settings = G.settings || {};
  if (G.settings.dayNight == null) G.settings.dayNight = true;
  if (G.settings.depth == null) G.settings.depth = true;
  if (G.settings.music == null) G.settings.music = true;
  if (G.settings.vibrate == null) G.settings.vibrate = true;
  window.__calm = !!G.settings.calm;
  const old = document.getElementById('mute');
  const btn = old.cloneNode(false);
  btn.id = 'settings-btn';
  btn.innerHTML = GEAR;
  btn.setAttribute('aria-label', t('set.title'));
  old.replaceWith(btn);
  const row = (key, on) => `<label class="set-row"><span><b>${t('set.' + key)}</b><small>${t('set.' + key + '.sub')}</small></span><input type="checkbox" class="set-sw" data-set="${key}" ${on ? 'checked' : ''}></label>`;
  function render(body, api) {
    api.$('sheet-title').textContent = t('set.title');
    api.$('sheet-sub').textContent = t('set.sub');
    api.$('sheet-swatch').style.background = '#F5EEE3';
    api.$('sheet-swatch').innerHTML = GEAR;
    api.$('sheet-buy').hidden = true;
    const vol = G.settings.vol || { music: 0.5, fx: 0.55, amb: 0.5 };
    const slider = (ch) => `<label class="set-row set-vol"><span><b>${t('set.vol.' + ch)}</b></span><input type="range" min="0" max="100" step="5" value="${Math.round((vol[ch] ?? 0.5) * 100)}" data-vol="${ch}"></label>`;
    body.innerHTML = `<div class="set-list">${row('sound', !state.muted)}${slider('music')}${slider('fx')}${slider('amb')}${row('music', G.settings.music)}${row('dayNight', G.settings.dayNight)}${row('depth', G.settings.depth)}${row('saver', !!G.settings.saver)}${row('calm', !!G.settings.calm)}${row('vibrate', G.settings.vibrate)}<label class="set-row"><span><b>${t('set.lang')}</b></span><select class="set-lang" id="set-lang">${['nl', 'en'].map((l) => `<option value="${l}" ${l === lang ? 'selected' : ''}>${t('lang.' + l)}</option>`).join('')}</select></label></div>${G.tutDone ? '' : `<button class="set-skip" id="set-skip">${t('set.skipTut')}</button>`}`;
    body.querySelector('#set-skip')?.addEventListener('click', () => {
      if (!confirm(t('tut.skipAsk'))) return;
      bus.emit('skipTutorial');
      api.closeSheet();
    });
    body.querySelector('#set-lang')?.addEventListener('change', (e) => setLanguage(e.target.value));
    body.querySelectorAll('[data-vol]').forEach((i) =>
      i.addEventListener('input', () => {
        audio.setVolume(i.dataset.vol, +i.value / 100);
        if (i.dataset.vol === 'fx') audio.play('tap');
      }),
    );
    body.querySelectorAll('[data-set]').forEach((i) =>
      i.addEventListener('change', () => {
        const k = i.dataset.set;
        if (k === 'sound') audio.setMuted(!i.checked);
        else G.settings[k] = i.checked;
        if (k === 'saver' && !i.checked) G.settings.saverAuto = 0;
        if (k === 'calm') window.__calm = i.checked;
        if (k === 'dayNight') bus.emit('dayNight');
        if (k === 'music') audio.setMusic(i.checked);
        audio.play('tap');
      }),
    );
  }
  btn.addEventListener('click', () => {
    audio.play('tap');
    document.body.classList.add('tut-settings');
    hud.openSheet({ kind: 'settings', render });
  });
  // directe voelbare feedback op elke knop
  document.addEventListener(
    'pointerdown',
    (e) => {
      if (G.settings.vibrate && e.target.closest?.('button, .bs-card, .ec, label.set-row')) navigator.vibrate?.(8);
    },
    { passive: true },
  );
}
