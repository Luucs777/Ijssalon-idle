// Menu's onderin: kaart (locaties), sterrenwinkel, en later lab, dagelijks, kast en winkel.
import gsap from 'gsap';
import { CONFIG } from '../config.js';
import { bus } from '../bus.js';
import { t, short } from '../i18n.js';
import { LOCATIONS } from '../game/locations.js';
import { STAR_SHOP } from '../game/metadata.js';
import * as meta from '../game/meta.js';
import * as goals from '../game/goals.js';
import { ICON } from './hud.js';

// pictogrammen per locatie (eigen tekeningen)
const LOC_ICON = {
  village: `<path d="M8 30V18l12-9 12 9v12z" fill="#FFF0C8" stroke="#5B3A29" stroke-width="3" stroke-linejoin="round"/><path d="M5 19 20 7l15 12" fill="none" stroke="#E96D95" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><rect x="16" y="21" width="8" height="9" fill="#5B3A29"/>`,
  beach: `<path d="M20 34c-1-10 1-18 4-24" stroke="#9B6B4A" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M24 10c-6-4-12-2-15 2 5-1 9 0 15-2zm0 0c3-6 10-7 14-5-4 2-7 4-14 5zm0 0c6 0 10 4 11 8-4-3-7-4-11-8z" fill="#6FCF97" stroke="#5B3A29" stroke-width="2.5" stroke-linejoin="round"/><path d="M4 34h32" stroke="#4CC3E0" stroke-width="4" stroke-linecap="round"/>`,
  city: `<rect x="6" y="12" width="10" height="20" fill="#E96D95" stroke="#5B3A29" stroke-width="3"/><rect x="18" y="6" width="12" height="26" fill="#9FD8F0" stroke="#5B3A29" stroke-width="3"/><path d="M4 34c4-3 8 3 12 0s8 3 12 0 8 3 12 0" stroke="#5AA7C7" stroke-width="3" fill="none"/>`,
  fair: `<circle cx="20" cy="17" r="12" fill="none" stroke="#5B3A29" stroke-width="3"/><path d="M20 5v24M8 17h24M11 8l18 18M29 8 11 26" stroke="#FF8FB1" stroke-width="2.5"/><path d="M14 34l6-17 6 17" stroke="#5B3A29" stroke-width="3" fill="none" stroke-linejoin="round"/>`,
  snow: `<path d="M3 33 15 12l7 11 5-6 10 16z" fill="#F7FAFC" stroke="#5B3A29" stroke-width="3" stroke-linejoin="round"/><path d="M15 12l-3 6 3-1 3 2z" fill="#9FD8F0"/>`,
  factory: `<path d="M5 33V18l9 5v-5l9 5v-5l9 5V8h4v25z" fill="#C9CBCF" stroke="#5B3A29" stroke-width="3" stroke-linejoin="round"/><circle cx="34" cy="5" r="3" fill="#FFF"/>`,
  moon: `<path d="M26 6a14 14 0 1 0 8 22A12 12 0 0 1 26 6z" fill="#FFF1C9" stroke="#5B3A29" stroke-width="3"/><circle cx="17" cy="20" r="2.5" fill="#E2D3A4"/><circle cx="22" cy="28" r="2" fill="#E2D3A4"/>`,
};
const LOC_BG = { village: '#B6E3A8', beach: '#F7E3B5', city: '#D8D2C8', fair: '#FFE4F0', snow: '#EEF3F7', factory: '#D3D5D9', moon: '#B3AFCC' };

const NAV_ICON = {
  map: `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M4 9l10-4 12 4 10-4v26l-10 4-12-4-10 4z" fill="#FFF4DC" stroke="#5B3A29" stroke-width="3" stroke-linejoin="round"/><path d="M14 5v26M26 9v26" stroke="#5B3A29" stroke-width="2.5"/><path d="M8 24c4-6 8 2 12-4s8-2 10-6" stroke="#FF8FB1" stroke-width="2.5" fill="none" stroke-dasharray="3 3"/></svg>`,
  stars: ICON.star(true).replace('<svg', '<svg'),
};

export function createMenus({ root, state, hud, audio, onTravel }) {
  const nav = hud.nav;
  const buttons = {};
  function addNav(id, icon, label, onClick) {
    const b = document.createElement('button');
    b.innerHTML = icon + '<span class="dot" hidden></span>';
    b.setAttribute('aria-label', label);
    b.addEventListener('click', () => {
      audio.play('tap');
      gsap.fromTo(b, { scale: 0.85 }, { scale: 1, duration: 0.4, ease: 'back.out(3)' });
      onClick();
    });
    nav.appendChild(b);
    buttons[id] = b;
    return b;
  }
  const dot = (id, on) => buttons[id] && (buttons[id].querySelector('.dot').hidden = !on);

  /* ================= kaart (B1) ================= */
  let picked = null;
  function openMap() {
    picked = root.current;
    hud.openSheet({ kind: 'map', render: renderMap });
  }
  function renderMap(body, api) {
    api.$('sheet-title').textContent = t('map.title');
    api.$('sheet-sub').textContent = t('map.sub', { n: short(root.G.stars) });
    api.$('sheet-swatch').style.background = '#FFF4DC';
    api.$('sheet-swatch').innerHTML = NAV_ICON.map;
    api.$('sheet-buy').hidden = true;
    const nodes = LOCATIONS.map((loc, i) => {
      const s = root.locs[loc.id];
      const unlocked = meta.isUnlocked(root, loc.id);
      const stars = s && s.goal !== undefined ? starsFor(loc.id) : 0;
      const here = loc.id === root.current;
      return `<button class="map-node ${i % 2 ? 'right' : 'left'} ${unlocked ? '' : 'locked'} ${here ? 'here' : ''} ${picked === loc.id ? 'picked' : ''}" data-loc="${loc.id}">
        <span class="map-icon" style="background:${LOC_BG[loc.theme]}"><svg viewBox="0 0 40 40" aria-hidden="true">${LOC_ICON[loc.theme]}</svg>${unlocked ? '' : '<span class="lock"><svg viewBox="0 0 40 40" aria-hidden="true"><path d="M13 18v-5a7 7 0 0 1 14 0v5" fill="none" stroke="#5B3A29" stroke-width="4"/><rect x="9" y="18" width="22" height="17" rx="4" fill="#FFC857" stroke="#5B3A29" stroke-width="3.5"/></svg></span>'}</span>
        <span class="map-label"><b>${t('loc.' + loc.id)}</b><span class="map-stars">${[1, 2, 3].map((k) => ICON.star(k <= stars)).join('')}</span>${here ? `<em>${t('map.here')}</em>` : ''}</span>
      </button>`;
    });
    const sel = LOCATIONS.find((l) => l.id === picked);
    const selUnlocked = meta.isUnlocked(root, picked);
    let action = '';
    if (picked === root.current) {
      const avail = meta.starsAvailable(root, picked);
      action = root.G.completed[picked]
        ? `<p class="sheet-text">${t('map.replayText', { n: avail })}</p><button class="buy can" data-act="replay"><span>${t('map.replay')}</span><b>+${avail} ★</b></button>`
        : `<p class="sheet-text">${t('map.hereText', { n: avail })}</p>`;
    } else if (selUnlocked) {
      const avail = meta.starsAvailable(root, root.current);
      action = `<p class="sheet-text">${t('map.travelText', { loc: t('loc.' + sel.id), n: avail, from: t('loc.' + root.current) })}</p><button class="buy can" data-act="travel"><span>${t('map.travel')}</span><b>+${avail} ★</b></button>`;
    } else {
      action = `<p class="sheet-text">${t('map.lockedText', { loc: t('loc.' + sel.id) })}</p>`;
    }
    body.innerHTML = `<div class="map"><svg class="map-path" viewBox="0 0 100 ${LOCATIONS.length * 90}" preserveAspectRatio="none" aria-hidden="true"><path d="${pathD()}" /></svg>${nodes.join('')}</div><div class="map-action">${action}</div>`;
    body.querySelectorAll('[data-loc]').forEach((b) =>
      b.addEventListener('click', () => {
        picked = b.dataset.loc;
        audio.play('tap');
        renderMap(body, api);
      }),
    );
    body.querySelector('[data-act="travel"]')?.addEventListener('click', () => {
      const n = meta.travel(root, picked);
      onTravel(n);
    });
    body.querySelector('[data-act="replay"]')?.addEventListener('click', () => {
      const n = meta.replay(root, picked);
      onTravel(n);
    });
  }
  function pathD() {
    let d = '';
    LOCATIONS.forEach((_, i) => {
      const x = i % 2 ? 72 : 28,
        y = i * 90 + 45;
      d += i === 0 ? `M${x} ${y}` : ` S${i % 2 ? 28 : 72} ${y - 45} ${x} ${y}`;
    });
    return d;
  }
  function starsFor(id) {
    if (id === root.current) return goals.starsOf(state);
    const s = root.locs[id];
    if (!s) return 0;
    if (root.G.completed[id]) return 3;
    const n = 25;
    return s.goal >= Math.ceil((n * 2) / 3) ? 2 : s.goal >= Math.ceil(n / 3) ? 1 : 0;
  }
  addNav('map', NAV_ICON.map, t('map.title'), openMap);

  /* ================= sterrenwinkel (B2) ================= */
  function openStars() {
    hud.openSheet({ kind: 'stars', render: renderStars });
  }
  function renderStars(body, api) {
    const G = root.G;
    api.$('sheet-title').textContent = t('stars.shop');
    api.$('sheet-sub').textContent = t('stars.have', { n: short(G.stars) });
    api.$('sheet-swatch').style.background = '#FFF4DC';
    api.$('sheet-swatch').innerHTML = ICON.star(true);
    api.$('sheet-buy').hidden = true;
    const pending = meta.starsAvailable(root, root.current);
    body.innerHTML = `<p class="sheet-text">${t('stars.shopText', { n: pending, loc: t('loc.' + root.current) })}</p><div class="rows">${STAR_SHOP.map((it) => {
      const l = meta.starLvl(G, it.id),
        c = meta.starCost(G, it.id);
      const can = c != null && G.stars >= c;
      return `<div class="row"><span class="row-ic">${ICON.star(true)}</span><span class="row-txt"><b>${t('star.' + it.id)} <small>(${l}/${it.max})</small></b><small>${t('star.' + it.id + '.sub', { p: Math.round(it.per * 100), n: it.per })}</small></span>${
        c == null ? `<span class="row-done">${t('staff.max')}</span>` : `<button class="row-buy ${can ? 'can' : ''}" data-star="${it.id}">${c} ★</button>`
      }</div>`;
    }).join('')}</div>`;
    body.querySelectorAll('[data-star]').forEach((b) =>
      b.addEventListener('click', () => {
        if (meta.buyStar(G, b.dataset.star)) {
          audio.play('upgrade');
          hud.toast(t('stars.bought'));
          hud.refresh();
          renderStars(body, api);
        } else {
          audio.play('nope');
          gsap.fromTo(b, { x: -6 }, { x: 0, duration: 0.4, ease: 'elastic.out(1,0.2)' });
        }
      }),
    );
  }
  addNav('stars', NAV_ICON.stars, t('stars.shop'), openStars);

  // stipje als er iets te doen is
  bus.on('locationUnlocked', (id) => {
    dot('map', true);
    hud.toast(t('map.unlocked', { loc: t('loc.' + id) }));
  });
  function refreshDots() {
    dot('stars', STAR_SHOP.some((it) => {
      const c = meta.starCost(root.G, it.id);
      return c != null && root.G.stars >= c;
    }));
  }
  refreshDots();
  bus.on('starShop', refreshDots);

  return { addNav, dot, buttons, openMap, openStars };
}
