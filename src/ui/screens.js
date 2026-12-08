// Drie vaste schermen: de zaak (winkel + terras), de straat, en "Mijn zaken" (overzicht van al je ijssalons).
import gsap from 'gsap';
import { bus } from '../bus.js';
import { t, money, short } from '../i18n.js';
import { LOCATIONS, locationById } from '../game/locations.js';
import * as meta from '../game/meta.js';
import * as goals from '../game/goals.js';
import { activeEvents } from '../game/events.js';
import { ICON } from './hud.js';
import { CONFIG, PHASES as CONFIG_PHASES } from '../config.js';
import * as eco from '../game/economy.js';
import { LOC_ICON, LOC_BG } from './menus.js';

const ACCENT = { village: '#CF7A62', beach: '#4CC3E0', city: '#A95A45', fair: '#B39DDB', snow: '#7EC8E3', factory: '#D6A548', moon: '#8E7CC3' };

const LOCK = `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M13 18v-5a7 7 0 0 1 14 0v5" fill="none" stroke="#2F2A26" stroke-width="4"/><rect x="9" y="18" width="22" height="17" rx="4" fill="#D6A548" stroke="#2F2A26" stroke-width="3.5"/></svg>`;
const TAB_ICON = {
  shop: `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M6 16h28v18H6z" fill="#F5EEE3" stroke="#2F2A26" stroke-width="3" stroke-linejoin="round"/><path d="M4 16l3-9h26l3 9z" fill="#CF7A62" stroke="#2F2A26" stroke-width="3" stroke-linejoin="round"/><path d="M13 7l-2 9M20 7v9M27 7l2 9" stroke="#fff" stroke-width="2.5"/><rect x="16" y="23" width="8" height="11" fill="#8FB5A6" stroke="#2F2A26" stroke-width="2.5"/></svg>`,
  inside: `<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="4" y="8" width="32" height="26" rx="3" fill="#BFE8DC" stroke="#2F2A26" stroke-width="3"/><rect x="9" y="13" width="9" height="8" fill="#9FD8F0" stroke="#2F2A26" stroke-width="2.5"/><rect x="22" y="13" width="9" height="8" fill="#9FD8F0" stroke="#2F2A26" stroke-width="2.5"/><path d="M12 34v-6h16v6" fill="#CF7A62" stroke="#2F2A26" stroke-width="2.5"/><circle cx="20" cy="27" r="3" fill="#D6A548" stroke="#2F2A26" stroke-width="2"/></svg>`,
  empire: `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M3 34V20l7-5 7 5v14z" fill="#B6E3A8" stroke="#2F2A26" stroke-width="3" stroke-linejoin="round"/><path d="M15 34V14l9-7 9 7v20z" fill="#F5EEE3" stroke="#2F2A26" stroke-width="3" stroke-linejoin="round"/><path d="M13 14l11-9 11 9" stroke="#CF7A62" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="21" y="25" width="6" height="9" fill="#2F2A26"/></svg>`,
};

export function createScreens({ root, state, hud, audio, world, menus, onTravel }) {
  const hudEl = document.getElementById('hud');
  // het overzichtsscherm ligt onder de knoppen, boven het 3D-beeld
  const empire = document.createElement('section');
  empire.className = 'empire';
  empire.hidden = true;
  hudEl.prepend(empire);

  const tabs = document.createElement('div');
  tabs.className = 'tabs';
  tabs.innerHTML = ['shop', 'inside', 'empire']
    .map((id) => `<button data-view="${id}" class="${id === 'shop' ? 'on' : ''}">${TAB_ICON[id]}<span>${t('view.' + id)}</span><i class="dot" hidden></i></button>`)
    .join('');
  hudEl.querySelector('#nav').before(tabs);

  let view = 'shop';
  function setView(v) {
    if (v === view) return;
    view = v;
    audio.play('tap');
    tabs.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.view === v));
    hudEl.classList.toggle('mode-inside', v === 'inside');
    if (v === 'inside') tabs.querySelector('[data-view="inside"] .dot').hidden = true;
    hudEl.classList.toggle('mode-empire', v === 'empire');
    if (v === 'empire') {
      tabs.querySelector('[data-view="empire"] .dot').hidden = true;
      renderEmpire();
      empire.hidden = false;
      gsap.fromTo(empire, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.35, ease: 'power2.out' });
      gsap.fromTo(empire.querySelectorAll('.shop-card'), { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, stagger: 0.05, ease: 'back.out(1.6)' });
    } else {
      empire.hidden = true;
      world.rig.setView(v);
    }
  }
  tabs.querySelectorAll('button').forEach((b) =>
    b.addEventListener('click', () => {
      gsap.fromTo(b, { scale: 0.88 }, { scale: 1, duration: 0.35, ease: 'back.out(3)' });
      setView(b.dataset.view);
    }),
  );

  function cardFor(id, isEvent) {
    const loc = locationById(id);
    const here = id === root.current;
    const unlocked = meta.canVisit(root, id) || here;
    const s = here ? state : root.locs[id];
    const visited = s && s.goal !== undefined;
    const theme = loc?.theme ?? 'village';
    const stars = here ? goals.starsOf(state) : root.G.completed[id] ? 3 : visited ? Math.min(2, Math.floor((3 * (s.goal || 0)) / goals.goalCount())) : 0;
    const facade = `<span class="facade" style="--bg:${LOC_BG[theme] ?? '#FFE4C4'};--ac:${ACCENT[theme] ?? '#CF7A62'}">
        <span class="awn"></span><svg viewBox="0 0 40 40" aria-hidden="true">${LOC_ICON[theme] ?? LOC_ICON.village}</svg>
        ${unlocked ? '' : `<span class="lock">${LOCK}</span>`}${here ? `<span class="here">${t('empire.here')}</span>` : ''}</span>`;
    let info = '';
    let action = '';
    if (!unlocked) {
      const prev = LOCATIONS[LOCATIONS.findIndex((l) => l.id === id) - 1];
      info = `<small>${t('empire.locked', { loc: prev ? t('loc.' + prev.id) : '' })}</small>`;
    } else if (!visited) {
      info = `<small>${t('empire.new')}</small>`;
      action = `<button class="go" data-go="${id}">${t('empire.open')}</button>`;
    } else {
      const workers = s.workers || 0;
      const flavors = Object.values(s.flavors || {}).filter((f) => f.unlocked).length || (s._flavorList || []).filter((f) => f.unlocked).length || 1;
      const perMin = (s.incomeRate || 0) * 60;
      const idle = here ? 0 : meta.idleEarnings(root, id);
      const avail = meta.starsAvailable(root, id);
      info = `<span class="stats phase">${t('phase.' + CONFIG_PHASES[eco.phaseOf(s)].id)}</span><span class="stats"><b>${money(perMin)}</b>/min · ${t('empire.staff', { n: workers })} · ${t('empire.flavors', { n: flavors })}</span>
        <span class="stats">${t('empire.cash')} <b>${money(here ? state.money : (s.money || 0) + idle)}</b>${idle ? ` <em class="idle">+${money(idle)} ${t('empire.byManager')}</em>` : ''}</span>
        ${!here && !s.managerLvl ? `<small>${t('empire.noManager')}</small>` : ''}
        ${avail > 0 ? `<span class="stars-ready">${ICON.star(true)} ${t('empire.starsReady', { n: avail })}</span>` : ''}`;
      action = here ? '' : `<button class="go" data-go="${id}">${t('empire.go')}</button>`;
    }
    return `<div class="shop-card ${here ? 'is-here' : ''} ${unlocked ? '' : 'locked'} ${isEvent ? 'event' : ''}">
      ${facade}
      <span class="card-main"><span class="card-title"><b>${t('loc.' + id)}</b><span class="card-stars">${[1, 2, 3].map((k) => ICON.star(k <= stars)).join('')}</span></span>${info}</span>
      ${action}
    </div>`;
  }

  function renderEmpire() {
    const owned = LOCATIONS.filter((l) => meta.isUnlocked(root, l.id));
    const nextLocked = LOCATIONS.find((l) => !meta.isUnlocked(root, l.id));
    const totalPerMin = owned.reduce((a, l) => a + ((l.id === root.current ? state.incomeRate : root.locs[l.id]?.incomeRate) || 0) * 60, 0);
    const evs = activeEvents().map((ev) => cardFor('event:' + ev.id, true)).join('');
    empire.innerHTML = `<div class="empire-head">
        <div><h2>${t('empire.title')}</h2><p>${t('rank.' + meta.rankOf(root.G).key)} · ${t('empire.sub', { n: owned.length, total: LOCATIONS.length })}</p></div>
        <div class="empire-stars">${ICON.star(true)}<b>${short(root.G.stars)}</b></div>
      </div>
      <div class="empire-sum"><span>${t('empire.total')}</span><b>${money(totalPerMin)}/min</b></div>
      <div class="empire-list">
        ${evs ? `<h3 class="sub-h">${t('empire.events')}</h3>${evs}<h3 class="sub-h">${t('empire.shops')}</h3>` : ''}
        ${owned.map((l) => cardFor(l.id)).join('')}
        ${nextLocked ? cardFor(nextLocked.id) : ''}
      </div>
      <button class="empire-map">${t('empire.map')}</button>
      <button class="empire-reset">${t('empire.reset')}</button>`;
    empire.querySelectorAll('[data-go]').forEach((b) =>
      b.addEventListener('click', () => {
        audio.play('tap');
        const n = meta.travel(root, b.dataset.go);
        onTravel(n);
      }),
    );
    empire.querySelector('.empire-reset').addEventListener('click', () => {
      if (!confirm(t('empire.resetConfirm'))) return;
      try {
        localStorage.removeItem(CONFIG.save.key);
      } catch {
        /* negeren */
      }
      window.__resetting = true;
      location.reload();
    });
    empire.querySelector('.empire-map').addEventListener('click', () => {
      audio.play('tap');
      menus.openMap();
    });
  }
  setInterval(() => view === 'empire' && !empire.hidden && renderEmpireLight(), 1000);
  // alleen de getallen verversen zou mooier zijn; opnieuw tekenen zonder animatie is goed genoeg
  function renderEmpireLight() {
    const sc = empire.querySelector('.empire-list')?.scrollTop || 0;
    renderEmpire();
    const l = empire.querySelector('.empire-list');
    if (l) l.scrollTop = sc;
  }

  bus.on('locationUnlocked', () => (tabs.querySelector('[data-view="empire"] .dot').hidden = false));
  // binnenzaal te koop? stip op het tabblad
  const hallDot = () => {
    const hall = CONFIG.builds.find((b) => b.id === 'hall');
    const show = hall && eco.buildAvailable(state, hall) && view !== 'inside';
    tabs.querySelector('[data-view="inside"] .dot').hidden = !show;
  };
  bus.on('built', hallDot);
  hallDot();
  bus.on('openView', setView);
  return { setView, get view() { return view; } };
}
