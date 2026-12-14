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
    // geen pop-up meer: beloning meteen bijschrijven, de recensie komt in het archief (boek, krantje)
    setTimeout(() => {
      G.sprinkles = (G.sprinkles || 0) + spr;
      bus.emit('sprinkles', G.sprinkles);
      eco.earn(state, cash, 'review');
      bus.emit('review', { score, speed: score, clean: score, lvl: Math.max(0, Math.round(score) - 1), weekly: true, spr, cash });
      hud.toast(t('review.toast', { s: spr, m: money(cash) }));
    }, 2200);
  }

  return {};
}
