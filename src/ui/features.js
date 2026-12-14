// Stap voor stap ontgrendelen (niet alles tegelijk) + Fien, de oude ijsmaker die kort uitlegt.
import { CONFIG } from '../config.js';
import gsap from 'gsap';
import { bus } from '../bus.js';
import { t } from '../i18n.js';
import * as eco from '../game/economy.js';
import { FIEN } from './intro.js';

// vanaf welk doel (index) iets zichtbaar wordt
const FEATURES = {
  combo: { goal: 2 },
  edit: { goal: 2 },
  shop: { goal: 3 },
  jobs: { goal: 7 },
  daily: { goal: 6 },
  rating: { goal: 6 },
  wardrobe: { goal: 9 },
  lab: { goal: 4 },
  inside: { goal: 13, orBuilt: 'tafel3' },
  empire: { goal: 13 },
  stars: { goal: 9999 }, // prestige/sterren uit: uitbreiden komt ervoor in de plaats
};

export function featureOn(state, id) {
  const f = FEATURES[id];
  if (!f) return true;
  if (new URLSearchParams(location.search).has('all')) return true;
  if (state.G.features?.[id]) return true;
  return state.goal >= f.goal || (f.orBuilt && eco.isBuilt(state, f.orBuilt));
}


export function createFeatures({ state, hud, audio, menus }) {
  state.G.features = state.G.features || {};
  state.G.tips = state.G.tips || {};
  const card = document.createElement('div');
  card.className = 'manager';
  card.hidden = true;
  card.innerHTML = `<span class="mgr-ava">${FIEN}</span><span class="mgr-txt"><b>${t('mgr.name')}</b><span id="mgr-say"></span></span><button class="mgr-ok">${t('mgr.ok')}</button>`;
  document.getElementById('hud').appendChild(card);
  const queue = [];
  let showing = false;
  function next() {
    if (showing || !queue.length) return;
    showing = true;
    card.querySelector('#mgr-say').textContent = queue.shift();
    card.hidden = false;
    gsap.fromTo(card, { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.35, ease: 'back.out(1.6)' });
  }
  function close() {
    if (!showing) return;
    gsap.to(card, {
      y: 30,
      opacity: 0,
      duration: 0.2,
      onComplete: () => {
        card.hidden = true;
        showing = false;
        setTimeout(next, 250);
      },
    });
  }
  card.addEventListener('click', () => {
    audio.play('tap');
    close();
  });
  /** Eén keer een tip tonen (per sleutel). */
  function say(key, vars) {
    if (state.G.tips[key]) return;
    // tijdens de tutorial praat alleen Fien via de stappenkaart
    if (document.getElementById('hud').classList.contains('tut-on')) return;
    state.G.tips[key] = 1;
    queue.push(t('mgr.' + key, vars));
    next();
  }

  // zichtbaarheid van knoppen en chips
  const els = () => ({
    shop: menus.buttons.shop,
    edit: menus.buttons.edit,
    jobs: menus.buttons.jobs,
    daily: menus.buttons.daily,
    wardrobe: menus.buttons.wardrobe,
    lab: menus.buttons.lab,
    stars: menus.buttons.stars,
    rating: document.getElementById('rating'),
    inside: document.querySelector('.tabs [data-view="inside"]'),
    empire: document.querySelector('.tabs [data-view="empire"]'),
  });
  const known = {};
  function refresh(first = false) {
    const e = els();
    for (const id of Object.keys(FEATURES)) {
      const on = featureOn(state, id);
      if (id === 'combo') {
        document.getElementById('hud').classList.toggle('no-combo', !on);
        continue;
      }
      const el = e[id];
      if (!el) continue;
      el.classList.toggle('feature-off', !on);
      if (on && !known[id]) {
        known[id] = true;
        if (!first && !state.G.features[id]) {
          gsap.fromTo(el, { scale: 0.2 }, { scale: 1, duration: 0.6, ease: 'back.out(2.5)' });
          audio.play('upgrade');
          hud.toast(t('feature.new', { what: t('feature.' + id) }));
          say('feature.' + id);
        }
        state.G.features[id] = 1;
      }
    }
    // tabs pas tonen als er meer dan één is
    const tabs = document.querySelector('.tabs');
    if (tabs) tabs.classList.toggle('feature-off', !featureOn(state, 'inside') && !featureOn(state, 'empire'));
  }
  refresh(true);
  setInterval(() => refresh(false), 700);
  bus.on('goal', () => refresh(false));
  bus.on('built', () => refresh(false));

  // vaste momenten
  setTimeout(() => say('welcome'), 1500);
  bus.on('playerServed', () => say('firstServe'));
  // geleide eerste minuten: telkens één ding, op het moment dat het nodig is
  bus.on('money', (m) => {
    if ((state.counterCash || []).some((a) => a > 0)) say('guide.cash');
    const b = CONFIG.builds.find((x) => x.id === 'board');
    if (b && !eco.isBuilt(state, 'board') && m >= b.cost) say('guide.store');
    for (const f of CONFIG.flavors) if (state.flavors[f.id]?.unlocked && !eco.isMaxLevel(state, f.id) && m >= eco.upgradeCost(state, f.id) && state.G.tips?.['guide.store']) say('guide.upgrade');
  });
  bus.on('placed', () => say('guide.placed'));
  bus.on('upgrade', () => say('guide.goals'));
  bus.on('built', (id) => id === 'tafel2' && say('guide.decor'));
  bus.on('built', (id) => {
    if (id === 'staff') say('staffRoom');
    if (id === 'office') say('office');
    if (id === 'hall') say('hall');
    if (id === 'board') say('board');
  });
  bus.on('hire', () => say('hired'));
  bus.on('construction', (key) => {
    say('construction');
    if (key === 'verbouw') say('story.verbouw');
    if (String(key).startsWith('vit.')) say('story.gate');
    if (String(key).startsWith('terras.')) say('story.terras');
    if (Object.keys(state.construction || {}).length >= 2) say('story.twoJobs');
  });
  bus.on('jobDone', (key) => String(key).startsWith('vit.') && say('story.gateDone'));
  bus.on('crewHired', (id) => say('story.crew.' + id));
  bus.on('creation', () => say('story.creation'));
  bus.on('weeklyStart', () => say('story.weekly'));
  bus.on('chapter', (ch) => {
    hud.chapterDone?.(ch);
    say('chapter.' + ch.key);
  });
  return { say, refresh };
}
