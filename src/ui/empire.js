// "Fiens imperium": het einddoel van het spel. Een foto van Fiens oude, volgebouwde zaak die steeds meer kleur krijgt
// naarmate jij hem herbouwt, met de stappen (hoofdstukken) eronder. Te openen via de hoofdstukregel van de doelbalk
// en na elk afgerond hoofdstuk.
import { t } from '../i18n.js';
import { FIEN } from './intro.js';
import { EMPIRE } from './storyArt.js';

/** Voortgang 0..1 en de stappen voor deze zaak. */
export function empireSteps(state, goals) {
  const list = goals.chapters();
  const steps = list.map((ch) => ({ key: ch.key, done: state.goal >= ch.to, cur: state.goal >= ch.from && state.goal < ch.to }));
  steps.push({ key: 'kust', done: !!state.G?.unlocked?.includes('strand'), cur: false });
  steps.push({ key: 'piazza', done: !!state.G?.unlocked?.includes('piazza'), cur: false });
  const total = Math.max(1, goals.goalCount());
  const p = Math.min(1, (state.goal || 0) / total);
  return { steps, p };
}

export function empireHtml(state, goals, { title, intro } = {}) {
  const { steps, p } = empireSteps(state, goals);
  const pct = Math.round(p * 100);
  const cur = steps.find((s) => s.cur);
  const photo = EMPIRE
    ? `<div class="emp-photo"><img src="${EMPIRE}" alt=""><img class="emp-color" src="${EMPIRE}" alt="" style="clip-path:inset(0 ${100 - pct}% 0 0)"><span class="emp-pct">${pct}%</span></div>`
    : '';
  return `<div class="modal-card emp-card">
    ${photo}
    <h2>${title || t('emp.title')}</h2>
    <div class="emp-fien"><span class="emp-ava">${FIEN}</span><p>${intro || (cur ? t('emp.say.' + cur.key) : t('emp.sayDone'))}</p></div>
    <ol class="emp-steps">${steps
      .map((s, i) => `<li class="${s.done ? 'done' : s.cur ? 'cur' : ''}"><i>${s.done ? '✓' : i + 1}</i><span><b>${t(s.key === 'kust' || s.key === 'piazza' ? 'emp.' + s.key : 'chapter.' + s.key)}</b><small>${t('emp.what.' + s.key)}</small></span></li>`)
      .join('')}</ol>
    <button class="buy can" data-close>${t('emp.ok')}</button>
  </div>`;
}
