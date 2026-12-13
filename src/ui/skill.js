// Perfecte bol: korte vaardigheidstik wanneer je zelf een klant helpt,
// en de wekelijkse recensent die je zaak beoordeelt op sterren en Sfeer.
import gsap from 'gsap';
import { CONFIG } from '../config.js';
import { bus } from '../bus.js';
import { t, money } from '../i18n.js';
import * as eco from '../game/economy.js';
import { decorEffects, sfeerLevel } from '../game/decor.js';

const SK = () => CONFIG.skill;

/** Weeknummer sinds 1970 (maandag als start). */
export const weekIndex = (ms = Date.now()) => Math.floor((ms / 86400000 + 3) / 7);

export function reviewScore(state) {
  const r = Math.min(5, Math.max(1, state.rating ?? CONFIG.rating.start));
  const lvl = sfeerLevel(decorEffects(state).sfeer);
  return Math.min(5, Math.round((r * 0.65 + (1 + lvl * 0.8) * 0.35) * 2) / 2);
}

export function createSkill({ state, hud, audio, world }) {
  const el = document.createElement('div');
  el.id = 'skilltap';
  el.hidden = true;
  el.innerHTML = `<small>${t('skill.hint')}</small><div class="sk-bar"><i class="sk-zone"></i><i class="sk-mark"></i></div>`;
  document.getElementById('hud').appendChild(el);
  const mark = el.querySelector('.sk-mark');
  const zone = el.querySelector('.sk-zone');
  let cur = null;
  let streak = 0;

  function finish(result) {
    if (!cur) return;
    const c = cur.c;
    cur.tw.kill();
    clearTimeout(cur.timer);
    cur = null;
    if (result === 'perfect') {
      c.perfect = true;
      streak++;
      eco.stat(state, 'perfect');
      audio.play('pop');
      world.fxText?.(c, t('skill.perfect') + (streak > 1 ? ' ×' + streak : ''), '#F2C14E');
      if (streak % SK().streakForSprinkle === 0) {
        state.G.sprinkles = (state.G.sprinkles || 0) + 1;
        hud.toast(t('skill.streak', { n: streak }));
      }
    } else if (result === 'good') {
      world.fxText?.(c, t('skill.good'), '#FFFFFF');
    } else streak = 0;
    gsap.to(el, { opacity: 0, y: 10, duration: 0.2, onComplete: () => (el.hidden = true) });
  }

  bus.on('skillTap', (c) => {
    if (cur) return;
    if (!eco.isBuilt(state, 'office') && state.stats?.selfServed < 2) return; // eerst rustig leren tikken
    const w = SK().zone;
    const z0 = 0.5 - w / 2 + (Math.random() - 0.5) * 0.4;
    zone.style.left = z0 * 100 + '%';
    zone.style.width = w * 100 + '%';
    el.hidden = false;
    gsap.fromTo(el, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.2 });
    const pos = { x: 0 };
    const tw = gsap.to(pos, {
      x: 1,
      duration: SK().speed,
      ease: 'sine.inOut',
      yoyo: true,
      repeat: -1,
      onUpdate: () => (mark.style.left = pos.x * 100 + '%'),
    });
    cur = { c, tw, pos, z0, w, timer: setTimeout(() => finish('miss'), SK().timeout * 1000) };
  });

  el.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    e.preventDefault();
    if (!cur) return;
    const x = cur.pos.x;
    const d = Math.abs(x - (cur.z0 + cur.w / 2));
    finish(d <= cur.w / 2 ? 'perfect' : d <= cur.w ? 'good' : 'miss');
  });

  /* -------- wekelijkse recensent -------- */
  const G = state.G;
  const wk = weekIndex();
  const force = new URLSearchParams(location.search).has('review');
  if (G.reviewWeek == null && !force) G.reviewWeek = wk;
  else if ((force || wk > G.reviewWeek) && (state.stats?.served || 0) > 20) {
    G.reviewWeek = wk;
    const score = reviewScore(state);
    const spr = Math.round(score * SK().reviewSprinkles);
    const cash = Math.round(eco.priceOf(state, CONFIG.flavors[0].id) * 40 * score);
    const stars = Array.from({ length: 5 }, (_, i) => `<i class="${score >= i + 1 ? 'on' : score >= i + 0.5 ? 'half' : ''}">★</i>`).join('');
    const line = t('review.q' + Math.min(4, Math.floor(score - 1)));
    setTimeout(() => {
      const m = hud.openModal(`
        <div class="modal-card review">
          <small>${t('review.kicker')}</small>
          <h2>${t('review.title')}</h2>
          <div class="rv-stars">${stars}</div>
          <p class="rv-q">“${line}”</p>
          <p>${t('review.tip')}</p>
          <button class="buy can" id="rv-claim" data-default><span>${t('review.claim')}</span><b>✦ ${spr} + ${money(cash)}</b></button>
        </div>`);
      document.getElementById('rv-claim').addEventListener('click', () => {
        G.sprinkles = (G.sprinkles || 0) + spr;
        eco.earn(state, cash, 'review');
        audio.play('cash');
        m.close();
      });
    }, 2200);
  }

  return { finish };
}
