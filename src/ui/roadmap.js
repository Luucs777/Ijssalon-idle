// "Jouw eerste maand": bij terugkomen een kaartje van Fien met wat er vandaag nieuw is,
// en een vooruitblik op wat er nog komt (reden om morgen terug te komen).
import gsap from 'gsap';
import { t } from '../i18n.js';
import * as R from '../game/roadmap.js';
import * as D from '../game/decor.js';
import { FIEN } from './intro.js';
import { ICON } from './hud.js';

export function rewardText(r) {
  const parts = [];
  if (r.feature) parts.push(t('rm.f.' + r.feature));
  if (r.crew) parts.push(t('rm.crew', { who: t('crew.' + r.crew) }));
  if (r.decor) parts.push(t('decor.' + r.decor));
  if (r.sprinkles) parts.push(`${r.sprinkles} ${ICON.sprinkle}`);
  return parts.join(' · ');
}
export function upcomingHtml(G) {
  const day = R.playDay(G);
  const up = R.upcoming(G, 3);
  if (!up.length) return '';
  return `<div class="rm-up"><b>${t('rm.soon')}</b>${up.map((r) => `<div class="rm-row"><span class="rm-day">${r.day - day === 1 ? t('rm.tomorrow') : t('rm.inDays', { n: r.day - day })}</span><span>${rewardText(r)}</span></div>`).join('')}</div>`;
}

export function createRoadmap({ state, hud, audio }) {
  const G = state.G;
  function show() {
    if (document.getElementById('hud').classList.contains('tut-on') || document.querySelector('.modal:not([hidden]) .modal-card')) return setTimeout(show, 4000);
    const r = R.ready(G)[0];
    if (!r) return;
    const m = hud.openModal(`
      <div class="modal-card rm-card">
        <div class="rm-badge">${t('rm.day', { n: r.day })}</div>
        <div class="ms-fien"><span class="tut-ava">${FIEN}</span><p>${t('rm.say.' + r.day)}</p></div>
        <div class="rm-gift">${rewardText(r)}</div>
        <button class="buy can" id="rm-ok" data-default><span>${t('rm.claim')}</span></button>
        ${upcomingHtml(G)}
      </div>`);
    gsap.fromTo('.rm-card', { scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.5, ease: 'back.out(1.8)' });
    let done = false;
    document.getElementById('rm-ok').addEventListener('click', () => {
      if (done) return;
      done = true;
      if (!R.claim(state, r, D.addToInventory)) return m.close();
      audio.play('upgrade');
      if (r.decor) hud.toast(t('wk.gotD', { what: t('decor.' + r.decor) }));
      hud.refresh();
      m.close();
      setTimeout(show, 700);
    });
  }
  setTimeout(show, 3500);
  return { show };
}
