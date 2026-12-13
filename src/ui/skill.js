// Perfecte bol: korte vaardigheidstik wanneer je zelf een klant helpt,
// en de wekelijkse recensent die je zaak beoordeelt op sterren en Sfeer.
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

  return {};
}
