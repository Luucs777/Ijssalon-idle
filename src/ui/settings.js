// Instellingen (tandwiel rechtsboven): geluid, dag en nacht, trillen.
import { bus } from '../bus.js';
import { t, lang, setLanguage, dateText } from '../i18n.js';
import { exportCode, importCode, listBackups, restoreBackup } from '../game/save.js';
import { summary } from '../game/playstats.js';
const VERSION = '0.2.0';

const GEAR = `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 6l3 1 1 4 3 2 4-1 2 3-2 4v3l2 4-2 3-4-1-3 2-1 4-3 1-3-1-1-4-3-2-4 1-2-3 2-4v-3l-2-4 2-3 4 1 3-2 1-4z" fill="#F5EEE3" stroke="#2F2A26" stroke-width="2.6" stroke-linejoin="round"/><circle cx="20" cy="20" r="5" fill="#8FB5A6" stroke="#2F2A26" stroke-width="2.6"/></svg>`;

export function createSettings({ state, hud, audio, root, save, playstats }) {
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
    body.innerHTML = `<div class="set-list">${row('sound', !state.muted)}${slider('music')}${slider('fx')}${slider('amb')}${row('music', G.settings.music)}${row('dayNight', G.settings.dayNight)}${row('depth', G.settings.depth)}${row('saver', !!G.settings.saver)}${row('calm', !!G.settings.calm)}${row('vibrate', G.settings.vibrate)}<label class="set-row"><span><b>${t('set.lang')}</b></span><select class="set-lang" id="set-lang">${['nl', 'en'].map((l) => `<option value="${l}" ${l === lang ? 'selected' : ''}>${t('lang.' + l)}</option>`).join('')}</select></label><button class="set-row set-link" id="set-save"><span><b>${t('save.title')}</b><small>${t('save.sub')}</small></span><i>›</i></button></div>${G.tutDone ? '' : `<button class="set-skip" id="set-skip">${t('set.skipTut')}</button>`}<p class="set-ver" id="set-ver">Scoop Empire v${VERSION}</p>`;
    body.querySelector('#set-skip')?.addEventListener('click', () => {
      if (!confirm(t('tut.skipAsk'))) return;
      bus.emit('skipTutorial');
      api.closeSheet();
    });
    body.querySelector('#set-lang')?.addEventListener('change', (e) => setLanguage(e.target.value));
    // verborgen testscherm: 5× op het versienummer tikken
    let taps = 0;
    body.querySelector('#set-ver')?.addEventListener('click', () => {
      if (++taps < 5) return;
      taps = 0;
      hud.openSheet({ kind: 'playstats', render: renderStats });
    });
    body.querySelector('#set-save')?.addEventListener('click', () => {
      audio.play('tap');
      hud.openSheet({ kind: 'savecode', render: renderSave });
    });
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
  // Testscherm met de lokale speelstatistiek (voor speltesters; niets wordt verstuurd)
  function renderStats(body, api) {
    api.$('sheet-title').textContent = t('stats.title');
    api.$('sheet-sub').textContent = t('stats.sub');
    api.$('sheet-buy').hidden = true;
    const txt = playstats ? summary(playstats.get()) : '-';
    body.innerHTML = `<pre class="stats-pre">${txt.replace(/</g, '&lt;')}</pre><div class="save-btns"><button class="row-buy can" id="st-copy">${t('save.copy')}</button><button class="row-buy" id="st-reset">${t('stats.reset')}</button></div>`;
    body.querySelector('#st-copy').addEventListener('click', () => navigator.clipboard?.writeText(txt).catch(() => {}));
    body.querySelector('#st-reset').addEventListener('click', () => {
      if (!confirm(t('stats.reset') + '?')) return;
      playstats?.reset();
      renderStats(body, api);
    });
  }
  // Voortgang bewaren of overzetten: code kopiëren, als bestand bewaren, terugzetten, of een automatische back-up kiezen
  function renderSave(body, api) {
    api.$('sheet-title').textContent = t('save.title');
    api.$('sheet-sub').textContent = t('save.sub');
    api.$('sheet-buy').hidden = true;
    save?.();
    const code = exportCode(root);
    const baks = listBackups();
    body.innerHTML = `<div class="save-box">
        <h3 class="sub-h">${t('save.export')}</h3><p class="save-p">${t('save.exportText')}</p>
        <textarea class="save-code" id="save-out" readonly rows="3">${code}</textarea>
        <div class="save-btns"><button class="row-buy can" id="save-copy">${t('save.copy')}</button><button class="row-buy can" id="save-file">${t('save.file')}</button></div>
        <h3 class="sub-h">${t('save.import')}</h3><p class="save-p">${t('save.importText')}</p>
        <textarea class="save-code" id="save-in" rows="3" placeholder="SCOOP1-…"></textarea>
        <div class="save-btns"><button class="row-buy can" id="save-load">${t('save.load')}</button><label class="row-buy can save-pick">${t('save.pick')}<input type="file" id="save-pickf" accept=".txt,text/plain" hidden></label></div>
        <p class="save-msg" id="save-msg" role="status"></p>
        ${baks.length ? `<h3 class="sub-h">${t('save.backups')}</h3>${baks.map((b, i) => `<div class="row"><span class="row-txt"><b>${dateText(new Date(b.at), { weekday: 'short', day: 'numeric', month: 'short' })} ${new Date(b.at).toTimeString().slice(0, 5)}</b><small>${t('save.backupAuto')}</small></span><button class="row-buy" data-bak="${i}">${t('save.restore')}</button></div>`).join('')}` : ''}
      </div>`;
    const msg = (k) => (body.querySelector('#save-msg').textContent = t(k));
    body.querySelector('#save-copy').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(code);
        msg('save.copied');
      } catch {
        const ta = body.querySelector('#save-out');
        ta.select();
        msg('save.selectCopy');
      }
    });
    body.querySelector('#save-file').addEventListener('click', () => {
      try {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([code], { type: 'text/plain' }));
        a.download = 'scoop-empire-voortgang.txt';
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
        msg('save.saved');
      } catch {
        msg('save.selectCopy');
      }
    });
    const load = (txt) => {
      if (!confirm(t('save.confirm'))) return;
      const r = importCode(txt);
      if (!r.ok) return msg('save.err.' + r.error);
      window.__resetting = true;
      location.reload();
    };
    body.querySelector('#save-load').addEventListener('click', () => load(body.querySelector('#save-in').value));
    body.querySelector('#save-pickf').addEventListener('change', async (e) => {
      const f = e.target.files?.[0];
      if (f) load(await f.text());
    });
    body.querySelectorAll('[data-bak]').forEach((b) =>
      b.addEventListener('click', () => {
        if (!confirm(t('save.confirm'))) return;
        if (restoreBackup(+b.dataset.bak)) {
          window.__resetting = true;
          location.reload();
        }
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
