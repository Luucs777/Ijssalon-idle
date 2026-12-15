// Knop en scherm voor het wekelijkse event, plus Fien die het nieuwe event aankondigt.
import gsap from 'gsap';
import { bus } from '../bus.js';
import { t } from '../i18n.js';
import * as W from '../game/weekly.js';
import * as D from '../game/decor.js';
import { ICON } from './hud.js';
import { upcomingHtml } from './roadmap.js';

function fmtLeft(ms) {
  const h = Math.max(0, ms / 3600e3);
  return h >= 24 ? t('wk.days', { n: Math.ceil(h / 24) }) : t('wk.hours', { n: Math.max(1, Math.ceil(h)) });
}

export function createWeekly({ state, hud, audio }) {
  const G = state.G;
  W.hook(state);
  const chip = document.createElement('button');
  chip.className = 'wk-chip';
  chip.hidden = true;
  const row = document.getElementById('status-row');
  if (row) row.insertBefore(chip, document.getElementById('attract'));
  else document.getElementById('hud').appendChild(chip);

  function render(body, api) {
    const ev = W.active(state);
    if (!ev) return api.closeSheet();
    const w = W.progress(state);
    api.$('sheet-title').textContent = t('wk.' + ev.id);
    api.$('sheet-sub').textContent = t('wk.left', { t: fmtLeft(W.endsAt(ev) - Date.now()) });
    api.$('sheet-swatch').style.background = ev.color;
    api.$('sheet-swatch').innerHTML = `<span class="wk-ico">${ev.icon}</span>`;
    const tiers = W.TIERS.map((tr, i) => {
      const done = w.claimed.includes(i);
      const can = !done && w.served >= tr.n;
      const pct = Math.min(100, (w.served / tr.n) * 100);
      const rew = tr.sprinkles ? `${tr.sprinkles} ${ICON.sprinkle}` : t('decor.' + ev.reward);
      const right = done ? `<span class="wk-done">✓</span>` : can ? `<button class="row-buy can" data-claim="${i}">${t('wk.claim')}</button>` : `<span class="wk-n">${Math.min(w.served, tr.n)}/${tr.n}</span>`;
      return `<div class="wk-tier ${done ? 'done' : ''}"><span class="row-txt"><b>${t('wk.tier', { n: tr.n })}</b><small>${rew}</small><i><em style="width:${pct}%;background:${ev.color}"></em></i></span>${right}</div>`;
    }).join('');
    body.innerHTML = `<p class="sheet-text">${t('wk.' + ev.id + '.txt')}</p>
      <div class="wk-boost"><span>${t('wk.boost', { a: Math.round(ev.attract * 100), p: Math.round(ev.price * 100) })}</span></div>
      <div class="wk-tiers">${tiers}</div>
      <p class="sheet-text small">${t('wk.next')}</p>${upcomingHtml(G)}`;
    body.querySelectorAll('[data-claim]').forEach((b) =>
      b.addEventListener('click', () => {
        const r = W.claim(state, +b.dataset.claim, D.addToInventory);
        if (!r) return;
        audio.play('upgrade');
        hud.toast(r.sprinkles ? t('wk.gotS', { n: r.sprinkles }) : t('wk.gotD', { what: t('decor.' + r.decor) }));
        hud.refresh();
        render(body, api);
        update();
      }),
    );
  }
  const open = () => hud.openSheet({ kind: 'weekly', render });
  chip.addEventListener('click', () => {
    audio.play('tap');
    open();
  });

  let lastKey = null;
  function update() {
    const ev = W.active(state);
    chip.hidden = !ev;
    if (!ev) return;
    const w = W.progress(state);
    const next = W.TIERS.find((tr, i) => !w.claimed.includes(i));
    const ready = W.claimable(state).length > 0;
    chip.style.setProperty('--wk', ev.color);
    chip.classList.toggle('ready', ready);
    chip.innerHTML = `<span class="wk-ico">${ev.icon}</span><span class="wk-txt"><b>${t('wk.' + ev.id)}</b><small>${next ? `${Math.min(w.served, next.n)}/${next.n}` : '✓'} · ${fmtLeft(W.endsAt(ev) - Date.now())}</small></span>`;
    if (ev.key !== lastKey) {
      lastKey = ev.key;
      // nieuw event deze week: kort aankondigen
      if (G.weeklySeen !== ev.key) {
        G.weeklySeen = ev.key;
        gsap.fromTo(chip, { scale: 0.3 }, { scale: 1, duration: 0.6, ease: 'back.out(2.2)' });
        setTimeout(() => hud.toast(t('wk.start', { what: t('wk.' + ev.id) })), 800);
        bus.emit('weeklyStart', ev);
      }
    }
  }
  update();
  setInterval(update, 2000);
  bus.on('weeklyTier', () => {
    update();
    audio.play('upgrade');
    hud.toast(t('wk.tierReady'));
  });
  bus.on('built', update);
  return { open, update };
}
