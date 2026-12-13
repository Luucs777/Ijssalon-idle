// Lange klussen: scherm met de klussen, timers, bouwers en meldingen-instelling.
import gsap from 'gsap';
import { t, money } from '../i18n.js';
import * as eco from '../game/economy.js';
import * as L from '../game/longjobs.js';
import * as platform from '../platform/index.js';

export const CLOCK = `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="21" r="14" fill="#F5EEE3" stroke="#2F2A26" stroke-width="3"/><path d="M20 13v8l6 4" stroke="#2F2A26" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M8 8l5-3M32 8l-5-3" stroke="#CF7A62" stroke-width="3" stroke-linecap="round"/></svg>`;

export function fmtLeft(sec) {
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = Math.floor(sec % 60);
  return h ? `${h}u ${String(m).padStart(2, '0')}m` : m ? `${m}m ${String(s).padStart(2, '0')}s` : `${s}s`;
}

export function createJobs({ state, hud, audio, menus }) {
  const G = state.G;
  let open = null;

  function bonusText(l, lvl) {
    const v = l.per * Math.max(1, lvl);
    return t('job.eff.' + l.kind, { p: Math.round(v * 100), h: v });
  }

  function render(body, api) {
    open = { body, api };
    api.$('sheet-title').textContent = t('job.title');
    api.$('sheet-sub').textContent = t('job.builders', { n: L.builders(G) - L.busyBuilders(state), max: L.builders(G) });
    api.$('sheet-swatch').style.background = '#F5EEE3';
    api.$('sheet-swatch').innerHTML = CLOCK;
    api.$('sheet-buy').hidden = true;
    const rows = L.LONG.map((l) => {
      const lvl = L.longLevel(state, l.id);
      const run = L.longRunning(state, l.id);
      const cost = L.longCost(state, l.id);
      let right;
      if (run) {
        const left = L.longLeft(state, l.id);
        const total = (state.long[l.id].until - state.long[l.id].started) / 1000 || 1;
        right = `<span class="job-run"><em class="jt" data-id="${l.id}">${fmtLeft(left)}</em><i><b style="width:${(1 - left / total) * 100}%"></b></i>
          <span class="job-btns"><button class="row-buy can" data-ad="${l.id}">▶ −30m</button><button class="row-buy" data-skip="${l.id}">✦ ${L.skipLongCost(state, l.id)}</button></span></span>`;
      } else if (cost == null) right = `<span class="row-done">${t('job.max')}</span>`;
      else right = `<button class="row-buy ${L.canStart(state, l.id) ? 'can' : ''}" data-start="${l.id}"><small>${L.longHours(state, l.id)} ${t('job.hours')}</small>${money(cost)}</button>`;
      return `<div class="row job"><span class="job-ico">${l.icon}</span><span class="row-txt"><b>${t('job.' + l.id)} ${lvl ? `<small class="lvl">${t('job.lvl', { n: lvl })}</small>` : ''}</b><small>${bonusText(l, lvl + (run || cost == null ? 0 : 1))}${lvl && !run && cost != null ? ' ' + t('job.next') : ''}</small></span>${right}</div>`;
    }).join('');
    body.innerHTML = `<p class="sheet-text">${t('job.text')}</p><div class="rows">${rows}</div>
      ${G.perks?.builder ? '' : `<p class="sheet-text small">${t('job.moreBuilders')}</p>`}
      <label class="toggle-row"><input type="checkbox" id="job-notify" ${G.notify ? 'checked' : ''}> ${t('job.notify')}</label>`;
    body.querySelectorAll('[data-start]').forEach((b) =>
      b.addEventListener('click', () => {
        const id = b.dataset.start;
        if (L.startLong(state, id, eco.spend)) {
          audio.play('upgrade');
          hud.toast(t('job.started', { name: t('job.' + id), h: L.longHours(state, id) }));
          if (G.notify) platform.scheduleNotification?.('job-' + id, state.long[id].until, t('job.doneNote', { name: t('job.' + id) }));
          render(body, api);
        } else {
          audio.play('nope');
          gsap.fromTo(b, { x: -6 }, { x: 0, duration: 0.4, ease: 'elastic.out(1,0.2)' });
          hud.toast(L.busyBuilders(state) >= L.builders(G) ? t('job.noBuilder') : t('toast.notEnough'));
        }
      }),
    );
    body.querySelectorAll('[data-ad]').forEach((b) =>
      b.addEventListener('click', () => {
        const id = b.dataset.ad;
        hud.watchAd('job', () => {
          L.speedLong(state, id, 1800);
          L.tickLong(state);
          if (open?.body.isConnected) render(open.body, open.api);
        });
      }),
    );
    body.querySelectorAll('[data-skip]').forEach((b) =>
      b.addEventListener('click', () => {
        if (L.skipLong(state, b.dataset.skip)) {
          audio.play('upgrade');
          render(body, api);
        } else {
          audio.play('nope');
          hud.toast(t('build.noSprinkles'));
        }
      }),
    );
    body.querySelector('#job-notify').addEventListener('change', (e) => {
      G.notify = e.target.checked;
      if (G.notify) platform.askNotifications?.();
    });
  }

  const openJobs = () => hud.openSheet({ kind: 'jobs', render });
  menus.addNav('jobs', CLOCK, t('job.title'), openJobs);

  // klaar? afronden, melden en scherm bijwerken
  setInterval(() => {
    const done = L.tickLong(state);
    for (const id of done) {
      audio.play('upgrade');
      hud.toast(t('job.done', { name: t('job.' + id) }));
    }
    if (open && open.body.isConnected) {
      if (done.length) render(open.body, open.api);
      else open.body.querySelectorAll('.jt').forEach((el) => (el.textContent = fmtLeft(L.longLeft(state, el.dataset.id))));
    } else open = null;
    menus.dot('jobs', L.busyBuilders(state) < L.builders(G) && L.LONG.some((l) => L.canStart(state, l.id)));
  }, 1000);

  return { openJobs };
}
