// Menu's onderin: kaart (locaties), sterrenwinkel, en later lab, dagelijks, kast en winkel.
import { CLOCK } from './jobs.js';
import gsap from 'gsap';
import { CONFIG } from '../config.js';
import { bus } from '../bus.js';
import { t, short } from '../i18n.js';
import { LOCATIONS } from '../game/locations.js';
import { STAR_SHOP } from '../game/metadata.js';
import * as meta from '../game/meta.js';
import * as goals from '../game/goals.js';
import { ICON, ingIcon } from './hud.js';
import { INGREDIENTS, RECIPES } from '../game/metadata.js';
import * as daily from '../game/daily.js';
import { COSMETICS, owns, equipped, buyCosmetic, equip, brandColor } from '../game/cosmetics.js';
import { activeEvents, daysLeft } from '../game/events.js';
import * as eco from '../game/economy.js';
import { money, realPrice } from '../i18n.js';
import * as store from '../game/store.js';
import * as platform from '../platform/index.js';
import * as D from '../game/decor.js';

const CHEST_ICON = `<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="6" y="16" width="28" height="18" rx="3" fill="#B08A5C" stroke="#2F2A26" stroke-width="2.5"/><path d="M6 18a14 8 0 0 1 28 0" fill="#C99A42" stroke="#2F2A26" stroke-width="2.5"/><rect x="17" y="20" width="6" height="7" rx="1" fill="#F3ECE0" stroke="#2F2A26" stroke-width="2"/></svg>`;
const NOADS_ICON = `<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="6" y="10" width="28" height="20" rx="4" fill="#F3ECE0" stroke="#2F2A26" stroke-width="2.5"/><path d="M17 15v10l8-5z" fill="#2F2A26"/><path d="M8 32 32 8" stroke="#CF7A62" stroke-width="3.5" stroke-linecap="round"/></svg>`;

// pictogrammen per locatie (eigen tekeningen)
export const LOC_ICON = {
  village: `<path d="M8 30V18l12-9 12 9v12z" fill="#FFF0C8" stroke="#2F2A26" stroke-width="3" stroke-linejoin="round"/><path d="M5 19 20 7l15 12" fill="none" stroke="#A95A45" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><rect x="16" y="21" width="8" height="9" fill="#2F2A26"/>`,
  beach: `<path d="M20 34c-1-10 1-18 4-24" stroke="#9B6B4A" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M24 10c-6-4-12-2-15 2 5-1 9 0 15-2zm0 0c3-6 10-7 14-5-4 2-7 4-14 5zm0 0c6 0 10 4 11 8-4-3-7-4-11-8z" fill="#6FCF97" stroke="#2F2A26" stroke-width="2.5" stroke-linejoin="round"/><path d="M4 34h32" stroke="#4CC3E0" stroke-width="4" stroke-linecap="round"/>`,
  city: `<rect x="6" y="12" width="10" height="20" fill="#A95A45" stroke="#2F2A26" stroke-width="3"/><rect x="18" y="6" width="12" height="26" fill="#9FD8F0" stroke="#2F2A26" stroke-width="3"/><path d="M4 34c4-3 8 3 12 0s8 3 12 0 8 3 12 0" stroke="#5AA7C7" stroke-width="3" fill="none"/>`,
  fair: `<circle cx="20" cy="17" r="12" fill="none" stroke="#2F2A26" stroke-width="3"/><path d="M20 5v24M8 17h24M11 8l18 18M29 8 11 26" stroke="#CF7A62" stroke-width="2.5"/><path d="M14 34l6-17 6 17" stroke="#2F2A26" stroke-width="3" fill="none" stroke-linejoin="round"/>`,
  snow: `<path d="M3 33 15 12l7 11 5-6 10 16z" fill="#F7FAFC" stroke="#2F2A26" stroke-width="3" stroke-linejoin="round"/><path d="M15 12l-3 6 3-1 3 2z" fill="#9FD8F0"/>`,
  factory: `<path d="M5 33V18l9 5v-5l9 5v-5l9 5V8h4v25z" fill="#C9CBCF" stroke="#2F2A26" stroke-width="3" stroke-linejoin="round"/><circle cx="34" cy="5" r="3" fill="#FFF"/>`,
  moon: `<path d="M26 6a14 14 0 1 0 8 22A12 12 0 0 1 26 6z" fill="#FFF1C9" stroke="#2F2A26" stroke-width="3"/><circle cx="17" cy="20" r="2.5" fill="#E2D3A4"/><circle cx="22" cy="28" r="2" fill="#E2D3A4"/>`,
};
export const LOC_BG = { village: '#B6E3A8', beach: '#F7E3B5', city: '#D8D2C8', fair: '#FFE4F0', snow: '#EEF3F7', factory: '#D3D5D9', moon: '#B3AFCC' };

const NAV_ICON = {
  lab: `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M15 4h10M17 4v10L7 32a3 3 0 0 0 3 4h20a3 3 0 0 0 3-4L23 14V4" fill="#DFF8FF" stroke="#2F2A26" stroke-width="3" stroke-linejoin="round"/><path d="M10 27h20l3 5a3 3 0 0 1-3 4H10a3 3 0 0 1-3-4z" fill="#CF7A62"/><circle cx="17" cy="22" r="2" fill="#8FB5A6"/><circle cx="23" cy="19" r="1.5" fill="#D6A548"/></svg>`,
  daily: `<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="5" y="8" width="30" height="27" rx="4" fill="#F5EEE3" stroke="#2F2A26" stroke-width="3"/><path d="M5 15h30" stroke="#2F2A26" stroke-width="3"/><rect x="5" y="8" width="30" height="7" fill="#CF7A62" stroke="#2F2A26" stroke-width="3"/><path d="M13 4v7M27 4v7" stroke="#2F2A26" stroke-width="3" stroke-linecap="round"/><path d="M14 25l4 4 8-8" stroke="#2F9E7C" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  wardrobe: `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M8 30h24l-2-8H10z" fill="#F5EEE3" stroke="#2F2A26" stroke-width="3" stroke-linejoin="round"/><path d="M11 22a9 9 0 0 1 18 0" fill="#CF7A62" stroke="#2F2A26" stroke-width="3"/><circle cx="20" cy="11" r="3" fill="#E8465F" stroke="#2F2A26" stroke-width="2"/></svg>`,
  shop: `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M6 14h28l-3 20H9z" fill="#8FB5A6" stroke="#2F2A26" stroke-width="3" stroke-linejoin="round"/><path d="M14 14a6 6 0 0 1 12 0" fill="none" stroke="#2F2A26" stroke-width="3"/><circle cx="20" cy="24" r="5" fill="#CF7A62" stroke="#2F2A26" stroke-width="2.5"/></svg>`,
  map: `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M4 9l10-4 12 4 10-4v26l-10 4-12-4-10 4z" fill="#F5EEE3" stroke="#2F2A26" stroke-width="3" stroke-linejoin="round"/><path d="M14 5v26M26 9v26" stroke="#2F2A26" stroke-width="2.5"/><path d="M8 24c4-6 8 2 12-4s8-2 10-6" stroke="#CF7A62" stroke-width="2.5" fill="none" stroke-dasharray="3 3"/></svg>`,
  stars: ICON.star(true).replace('<svg', '<svg'),
};

export function createMenus({ root, state, hud, audio, onTravel }) {
  const nav = hud.nav;
  const buttons = {};
  // Maximaal ±5 hoofdknoppen: lab, dagelijks en klussen samen onder "Vandaag";
  // winkel en kledingkast onder de sprinkel-teller; de oude sterrenwinkel is weg (reizen vervangt prestige).
  const GROUP = { lab: 'today', daily: 'today', jobs: 'today', shop: 'shop', wardrobe: 'shop', stars: 'hidden' };
  const groups = { today: [], shop: [] };
  const dots = {};
  function openGroup(gid, which) {
    const live = groups[gid].filter((m) => !buttons[m.id].classList.contains('feature-off'));
    if (!live.length) return;
    const m = live.find((x) => x.id === which) || live.find((x) => x.id === groups[gid].last) || live[0];
    groups[gid].last = m.id;
    hud.setTabs(live.length > 1 ? live.map((x) => ({ id: x.id, label: x.label, dot: !!dots[x.id] })) : null, m.id, (id) => openGroup(gid, id));
    m.onClick();
  }
  function groupButton(gid) {
    if (gid === 'shop') {
      const pill = document.getElementById('sprinkle-pill');
      if (pill && !pill.dataset.wired) {
        pill.dataset.wired = 1;
        pill.insertAdjacentHTML('beforeend', '<span class="dot" hidden></span>');
        pill.setAttribute('role', 'button');
        pill.setAttribute('aria-label', t('shop.title'));
        pill.addEventListener('click', () => {
          audio.play('tap');
          gsap.fromTo(pill, { scale: 0.88 }, { scale: 1, duration: 0.4, ease: 'back.out(3)' });
          openGroup('shop');
        });
      }
      return pill;
    }
    if (!buttons[gid]) {
      const b = makeNav(gid, NAV_ICON.daily, t('today.title'), () => openGroup(gid));
      buttons[gid] = b;
    }
    return buttons[gid];
  }
  function addNav(id, icon, label, onClick) {
    const gid = GROUP[id];
    if (gid) {
      // leden krijgen een onzichtbaar stand-in-element, zodat de functie-vrijgave (features.js) blijft werken
      const stand = document.createElement('span');
      buttons[id] = stand;
      if (gid === 'hidden') return stand;
      groups[gid].push({ id, label: t('tab.' + id), onClick });
      groupButton(gid);
      return stand;
    }
    const b = makeNav(id, icon, label, onClick);
    buttons[id] = b;
    return b;
  }
  // groepsknop uit als alle leden nog op slot zitten
  setInterval(() => {
    for (const gid of ['today', 'shop']) {
      const el = gid === 'shop' ? document.getElementById('sprinkle-pill') : buttons.today;
      if (!el) continue;
      const anyOn = groups[gid].some((m) => !buttons[m.id].classList.contains('feature-off'));
      if (gid === 'today') el.classList.toggle('feature-off', !anyOn);
      const d = el.querySelector('.dot');
      if (d) d.hidden = !groups[gid].some((m) => dots[m.id]);
    }
  }, 700);
  function makeNav(id, icon, label, onClick) {
    const b = document.createElement('button');
    b.innerHTML = icon + '<span class="dot" hidden></span>';
    b.setAttribute('aria-label', label);
    b.addEventListener('click', () => {
      audio.play('tap');
      gsap.fromTo(b, { scale: 0.85 }, { scale: 1, duration: 0.4, ease: 'back.out(3)' });
      onClick();
    });
    nav.appendChild(b);
    return b;
  }
  const dot = (id, on) => {
    dots[id] = !!on;
    const d = !GROUP[id] && buttons[id]?.querySelector?.('.dot');
    if (d) d.hidden = !on;
  };

  /* ================= kaart (B1) ================= */
  let picked = null;
  function openMap() {
    picked = root.current;
    hud.openSheet({ kind: 'map', render: renderMap });
  }
  function renderMap(body, api) {
    api.$('sheet-title').textContent = t('map.title');
    api.$('sheet-sub').textContent = t('map.sub', { n: short(root.G.stars) });
    api.$('sheet-swatch').style.background = '#F5EEE3';
    api.$('sheet-swatch').innerHTML = NAV_ICON.map;
    api.$('sheet-buy').hidden = true;
    const nodes = LOCATIONS.map((loc, i) => {
      const s = root.locs[loc.id];
      const unlocked = meta.isUnlocked(root, loc.id);
      const stars = s && s.goal !== undefined ? starsFor(loc.id) : 0;
      const here = loc.id === root.current;
      return `<button class="map-node ${i % 2 ? 'right' : 'left'} ${unlocked ? '' : 'locked'} ${here ? 'here' : ''} ${picked === loc.id ? 'picked' : ''}" data-loc="${loc.id}">
        <span class="map-icon" style="background:${LOC_BG[loc.theme]}"><svg viewBox="0 0 40 40" aria-hidden="true">${LOC_ICON[loc.theme]}</svg>${unlocked ? '' : '<span class="lock"><svg viewBox="0 0 40 40" aria-hidden="true"><path d="M13 18v-5a7 7 0 0 1 14 0v5" fill="none" stroke="#2F2A26" stroke-width="4"/><rect x="9" y="18" width="22" height="17" rx="4" fill="#D6A548" stroke="#2F2A26" stroke-width="3.5"/></svg></span>'}</span>
        <span class="map-label"><b>${t('loc.' + loc.id)}</b><span class="map-stars">${[1, 2, 3].map((k) => ICON.star(k <= stars)).join('')}</span>${here ? `<em>${t('map.here')}</em>` : ''}</span>
      </button>`;
    });
    const sel = LOCATIONS.find((l) => l.id === picked) ?? { id: picked };
    const selUnlocked = meta.canVisit(root, picked);
    let action = '';
    if (picked === root.current) {
      const avail = meta.starsAvailable(root, picked);
      action = root.G.completed[picked]
        ? `<p class="sheet-text">${t('map.replayText', { n: avail })}</p><button class="buy can" data-act="replay"><span>${t('map.replay')}</span><b>+${avail} ★</b></button>`
        : `<p class="sheet-text">${t('map.hereText', { n: avail })}</p>`;
    } else if (selUnlocked) {
      const avail = meta.starsAvailable(root, root.current);
      const ev = meta.eventFor(picked);
      const extra = ev ? `<p class="sheet-text">${t('event.text', { reward: t('cos.' + ev.reward.cosmetic) })}</p>` : '';
      action = extra + `<p class="sheet-text">${t('map.travelText', { loc: t('loc.' + sel.id), n: avail, from: t('loc.' + root.current) })}</p><button class="buy can" data-act="travel"><span>${t('map.travel')}</span><b>+${avail} ★</b></button>`;
    } else {
      action = `<p class="sheet-text">${t('map.lockedText', { loc: t('loc.' + sel.id) })}</p>`;
    }
    const evs = activeEvents()
      .map((ev) => {
        const id = 'event:' + ev.id;
        const here = id === root.current;
        return `<button class="event-card ${picked === id ? 'picked' : ''} ${here ? 'here' : ''}" data-loc="${id}">
          <span class="map-icon" style="background:${LOC_BG[ev.theme] ?? '#FFE4C4'}"><svg viewBox="0 0 40 40" aria-hidden="true">${LOC_ICON[ev.theme] ?? LOC_ICON.village}</svg></span>
          <span class="map-label"><b>${t('loc.' + id)}</b><small>${t('event.label', { n: daysLeft(ev) })}${root.G.events[ev.id] ? ' · ' + t('event.done') : ''}</small>${here ? `<em>${t('map.here')}</em>` : ''}</span>
        </button>`;
      })
      .join('');
    body.innerHTML = (evs ? `<div class="events">${evs}</div>` : '') + `<div class="map"><svg class="map-path" viewBox="0 0 100 ${LOCATIONS.length * 90}" preserveAspectRatio="none" aria-hidden="true"><path d="${pathD()}" /></svg>${nodes.join('')}</div><div class="map-action">${action}</div>`;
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
    const n = goals.goalCount();
    return s.goal >= Math.ceil((n * 2) / 3) ? 2 : s.goal >= Math.ceil(n / 3) ? 1 : 0;
  }

  /* ================= sterrenwinkel (B2) ================= */
  function openStars() {
    hud.openSheet({ kind: 'stars', render: renderStars });
  }
  // sterrenhemel: de sterrenwinkel als sterrenbeeld
  const SKY = {
    profit: [50, 16],
    customers: [22, 36],
    walk: [78, 36],
    scoop: [30, 66],
    offline: [70, 66],
    startcash: [40, 92],
    startworker: [64, 96],
  };
  const LINKS = [
    ['profit', 'customers'],
    ['profit', 'walk'],
    ['customers', 'scoop'],
    ['walk', 'offline'],
    ['scoop', 'startcash'],
    ['offline', 'startworker'],
    ['startcash', 'startworker'],
    ['scoop', 'offline'],
  ];
  let skyPick = 'profit';
  function renderStars(body, api) {
    const G = root.G;
    const rank = meta.rankOf(G);
    api.$('sheet-title').textContent = t('sky.title');
    api.$('sheet-sub').textContent = t('stars.have', { n: short(G.stars) });
    api.$('sheet-swatch').style.background = '#2F3E55';
    api.$('sheet-swatch').innerHTML = ICON.star(true);
    api.$('sheet-buy').hidden = true;
    const pending = meta.starsAvailable(root, root.current);
    const lvlK = (id) => meta.starLvl(G, id) / meta.starItem(id).max;
    const lines = LINKS.map(([a2, b2]) => {
      const on = meta.starLvl(G, a2) > 0 && meta.starLvl(G, b2) > 0;
      return `<line x1="${SKY[a2][0]}" y1="${SKY[a2][1]}" x2="${SKY[b2][0]}" y2="${SKY[b2][1]}" class="${on ? 'on' : ''}"/>`;
    }).join('');
    const nodes = STAR_SHOP.map((it) => {
      const [x, y] = SKY[it.id];
      const l = meta.starLvl(G, it.id);
      const k = lvlK(it.id);
      const c = meta.starCost(G, it.id);
      const can = c != null && G.stars >= c;
      const r = 6.5,
        circ = 2 * Math.PI * (r + 2);
      return `<g class="sky-node ${l ? 'lit' : ''} ${can ? 'can' : ''} ${skyPick === it.id ? 'pick' : ''}" data-node="${it.id}" transform="translate(${x} ${y})">
        <circle r="11" class="halo"/>
        <circle r="${r + 2}" class="ring-bg"/>
        <circle r="${r + 2}" class="ring" stroke-dasharray="${circ * k} ${circ}" transform="rotate(-90)"/>
        <circle r="${r}" class="core"/>
        <text y="2.4" class="lvl">${l}</text>
        <text y="${r + 8}" class="name">${t('star.' + it.id + '.short')}</text>
      </g>`;
    }).join('');
    // kleine achtergrondsterretjes
    let seed = 3;
    const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
    const dust = Array.from({ length: 40 }, () => `<circle cx="${(rnd() * 100).toFixed(1)}" cy="${(rnd() * 112).toFixed(1)}" r="${(0.2 + rnd() * 0.5).toFixed(2)}" class="dust"/>`).join('');
    const it = meta.starItem(skyPick);
    const l = meta.starLvl(G, it.id),
      c = meta.starCost(G, it.id);
    const can = c != null && G.stars >= c;
    const detail = `<div class="sky-detail">
        <span class="row-txt"><b>${t('star.' + it.id)} <small>${l}/${it.max}</small></b><small>${t('star.' + it.id + '.sub', { p: Math.round(it.per * 100), n: it.per })}</small></span>
        ${c == null ? `<span class="row-done">${t('staff.max')}</span>` : `<button class="row-buy ${can ? 'can' : ''}" data-star="${it.id}">${c} ★</button>`}
      </div>`;
    const rankCard = `<div class="rank-card">
        <small>${t('rank.label')}</small>
        <b>${t('rank.' + rank.key)}</b>
        <span class="rank-bar"><i style="width:${rank.next ? Math.min(100, ((rank.stars - meta.RANKS[rank.index].need) / (rank.next.need - meta.RANKS[rank.index].need)) * 100) : 100}%"></i></span>
        <small>${rank.next ? t('rank.next', { n: rank.toNext, name: t('rank.' + rank.next.key) }) : t('rank.max')} · ${t('rank.bonus', { p: Math.round(rank.index * 5) })}</small>
      </div>`;
    const canPrestige = pending >= 2;
    const prestige = `<div class="prestige-card">
        <div><b>${t('prestige.title', { loc: t('loc.' + root.current) })}</b><small>${t('prestige.text')}</small></div>
        <button class="row-buy ${canPrestige ? 'can' : ''}" data-prestige ${canPrestige ? '' : 'disabled'}>+${pending} ★</button>
      </div>`;
    body.innerHTML = `${rankCard}<div class="sky"><svg viewBox="0 0 100 112">${dust}<g class="links">${lines}</g>${nodes}</svg></div>${detail}${prestige}`;
    body.querySelectorAll('[data-node]').forEach((n) =>
      n.addEventListener('click', () => {
        skyPick = n.dataset.node;
        audio.play('tap');
        renderStars(body, api);
      }),
    );
    body.querySelector('[data-star]')?.addEventListener('click', (e) => {
      const btn = e.currentTarget;
      if (meta.buyStar(G, btn.dataset.star)) {
        audio.play('upgrade');
        hud.refresh();
        renderStars(body, api);
        const node = body.querySelector(`[data-node="${skyPick}"] .core`);
        if (node) gsap.fromTo(node, { attr: { r: 14 } }, { attr: { r: 6.5 }, duration: 0.7, ease: 'elastic.out(1,0.4)' });
      } else {
        audio.play('nope');
        gsap.fromTo(btn, { x: -6 }, { x: 0, duration: 0.4, ease: 'elastic.out(1,0.2)' });
      }
    });
    body.querySelector('[data-prestige]')?.addEventListener('click', () => {
      if (!confirm(t('prestige.confirm', { n: pending, loc: t('loc.' + root.current) }))) return;
      const n = meta.replay(root, root.current);
      onTravel(n);
    });
  }
  addNav('stars', NAV_ICON.stars, t('stars.shop'), openStars);

  /* ================= smakenlab (B3) ================= */
  function openLab() {
    hud.openSheet({ kind: 'lab', render: renderLab });
  }
  function renderLab(body, api) {
    const G = root.G;
    api.$('sheet-title').textContent = t('lab.title');
    api.$('sheet-sub').textContent = t('lab.sub', { n: RECIPES.filter((r) => G.recipes[r.id]).length, max: RECIPES.length });
    api.$('sheet-swatch').style.background = '#DFF8FF';
    api.$('sheet-swatch').innerHTML = NAV_ICON.lab;
    api.$('sheet-buy').hidden = true;
    const inv = INGREDIENTS.map((it) => `<span class="ing ${(G.ingredients[it.id] || 0) ? '' : 'none'}">${ingIcon(it.id)}<b>${G.ingredients[it.id] || 0}</b><small>${t('ing.' + it.id)}</small></span>`).join('');
    const recs = RECIPES.map((r) => {
      const made = !!G.recipes[r.id];
      const can = meta.canMake(G, r.id);
      const needs = Object.entries(r.needs)
        .map(([k, n]) => `<span class="need ${(G.ingredients[k] || 0) >= n || made ? 'ok' : ''}">${ingIcon(k)}${n}</span>`)
        .join('');
      const bonus = Object.entries(r.bonus)
        .map(([k, v]) => t('bonus.' + k, { p: Math.round(v * 100) }))
        .join(', ');
      return `<div class="row recipe ${made ? 'made' : ''}"><span class="row-txt"><b>${t('rec.' + r.id)}</b><small>${bonus}</small><span class="needs">${needs}</span></span>${
        made ? `<span class="row-done">${t('lab.made')}</span>` : `<button class="row-buy ${can ? 'can' : ''}" data-rec="${r.id}">${t('lab.make')}</button>`
      }</div>`;
    }).join('');
    body.innerHTML = `<p class="sheet-text">${t('lab.text')}</p><div class="inv">${inv}</div><div class="rows">${recs}</div>`;
    body.querySelectorAll('[data-rec]').forEach((b) =>
      b.addEventListener('click', () => {
        if (meta.makeRecipe(G, b.dataset.rec)) {
          audio.play('upgrade');
          hud.toast(t('lab.done', { name: t('rec.' + b.dataset.rec) }));
          renderLab(body, api);
          refreshDots();
        } else {
          audio.play('nope');
          gsap.fromTo(b, { x: -6 }, { x: 0, duration: 0.4, ease: 'elastic.out(1,0.2)' });
          hud.toast(t('lab.missing'));
        }
      }),
    );
  }
  addNav('lab', NAV_ICON.lab, t('lab.title'), openLab);

  /* ================= dagelijks (B5) ================= */
  function openDaily() {
    hud.openSheet({ kind: 'daily', render: renderDaily });
  }
  function rewardText(r) {
    const parts = [];
    if (r.money) parts.push(money(r.money));
    for (const [k, v] of Object.entries(r.ing || {})) parts.push(v + '× ' + t('ing.' + k));
    if (r.sprinkles) parts.push(r.sprinkles + ' ' + t('word.sprinkles'));
    return parts.join(', ');
  }
  function renderDaily(body, api) {
    const d = daily.ensureDaily(state);
    const cs = daily.calendarState(state);
    api.$('sheet-title').textContent = t('daily.title');
    api.$('sheet-sub').textContent = t('daily.sub');
    api.$('sheet-swatch').style.background = '#F5EEE3';
    api.$('sheet-swatch').innerHTML = NAV_ICON.daily;
    api.$('sheet-buy').hidden = true;
    const cal = daily.CALENDAR.map((r, i) => {
      const done = i < cs.index || (!cs.canClaim && i === cs.index);
      const now = cs.canClaim && i === cs.index;
      const label = r.decor ? '🎁' : r.money ? ICON.coin : r.sprinkles && !r.ing ? ICON.sprinkle : ingIcon(INGREDIENTS[i % INGREDIENTS.length].id);
      return `<span class="day ${done ? 'done' : ''} ${now ? 'now' : ''}"><small>${t('daily.day', { n: i + 1 })}</small>${label}${done ? '<i>✓</i>' : ''}</span>`;
    }).join('');
    const tasks = d.tasks
      .map((tk, i) => {
        const p = Math.min(tk.n, daily.taskProgress(state, tk));
        const ready = p >= tk.n && !tk.claimed;
        const rw = tk.reward ? `${tk.reward.money ? money(tk.reward.money) : ''}${tk.reward.sprinkles ? ' + ' + tk.reward.sprinkles + ' ✦' : ''}` : '';
        const re = !tk.claimed && !ready ? `<button class="task-re" data-re="${i}" aria-label="${t('daily.reroll')}">${d.rerolled ? '▶︎' : ''}↻</button>` : '';
        return `<div class="row task-${tk.tier || 'easy'}"><span class="row-txt"><small class="task-tier">${t('daily.tier.' + (tk.tier || 'easy'))} · ${rw}</small><b>${t('task.' + tk.type, { n: tk.type === 'earned' ? money(tk.n) : tk.n })}</b><span class="goal-bar"><i style="width:${(p / tk.n) * 100}%"></i><em>${tk.type === 'earned' ? money(p) : p} / ${tk.type === 'earned' ? money(tk.n) : tk.n}</em></span></span>${
          tk.claimed ? `<span class="row-done">✓</span>` : `<button class="row-buy ${ready ? 'can' : ''}" data-task="${i}" ${ready ? '' : 'disabled'}>${t('goal.claim')}</button>`
        }${re}</div>`;
      })
      .join('');
    body.innerHTML = `<div class="calendar">${cal}</div>
      <button class="buy ${cs.canClaim ? 'can' : ''}" data-cal ${cs.canClaim ? '' : 'disabled'}><span>${cs.canClaim ? t('daily.claim') : t('daily.tomorrow')}</span></button>
      <h3 class="sub-h">${t('daily.tasks')}</h3><div class="rows">${tasks}</div>
      <div class="chest-row ${daily.chestReady(state) ? 'ready' : ''} ${d.chestDay === d.day ? 'open' : ''}"><span class="chest-ic">${CHEST_ICON}</span><span><b>${t('chest.title')}</b><small>${d.chestDay === d.day ? t('chest.opened') : t('chest.sub', { n: d.tasks.filter((x) => x.claimed).length })}</small></span>${daily.chestReady(state) ? `<button class="row-buy can" data-chest>${t('chest.open')}</button>` : ''}</div>`;
    body.querySelector('[data-cal]')?.addEventListener('click', () => {
      const r = daily.claimCalendar(state);
      if (!r) return;
      audio.play('upgrade');
      hud.toast(t('daily.got', { what: rewardText(r) }));
      hud.refresh();
      renderDaily(body, api);
      refreshDots();
    });
    body.querySelector('[data-chest]')?.addEventListener('click', () => {
      const ids = D.DECOR.filter((x) => x.c && !x.hidden && !x.limited && x.c <= 60).map((x) => x.id);
      const r = daily.openChest(state, ids);
      if (!r) return;
      audio.play('upgrade');
      const ic = body.querySelector('.chest-ic');
      if (ic) gsap.fromTo(ic, { rotate: -12, scale: 1.3 }, { rotate: 0, scale: 1, duration: 0.7, ease: 'elastic.out(1,0.35)' });
      hud.toast(t('chest.got', { what: rewardText(r) + (r.decor ? ', ' + t('decor.' + r.decor) : '') }));
      hud.refresh();
      setTimeout(() => renderDaily(body, api), 700);
      refreshDots();
    });
    body.querySelectorAll('[data-re]').forEach((b) =>
      b.addEventListener('click', () => {
        const i = +b.dataset.re;
        const go = () => {
          if (daily.rerollTask(state, i)) {
            audio.play('pop');
            renderDaily(body, api);
          }
        };
        if (daily.canRerollFree(state)) go();
        else hud.watchAd('reroll', go);
      }),
    );
    body.querySelectorAll('[data-task]').forEach((b) =>
      b.addEventListener('click', () => {
        const r = daily.claimTask(state, +b.dataset.task);
        if (!r) return;
        audio.play('upgrade');
        hud.toast(t('daily.got', { what: rewardText(r) }));
        hud.refresh();
        renderDaily(body, api);
        refreshDots();
      }),
    );
  }
  addNav('daily', NAV_ICON.daily, t('daily.title'), openDaily);

  /* ================= kast: cosmetica (C2) ================= */
  function openWardrobe() {
    hud.openSheet({ kind: 'wardrobe', render: renderWardrobe });
  }
  function renderWardrobe(body, api) {
    const G = root.G;
    api.$('sheet-title').textContent = t('wardrobe.title');
    api.$('sheet-sub').textContent = t('wardrobe.sub', { n: G.sprinkles });
    api.$('sheet-swatch').style.background = '#FFE4F0';
    api.$('sheet-swatch').innerHTML = NAV_ICON.wardrobe;
    api.$('sheet-buy').hidden = true;
    const slots = ['hat', 'staff', ...(state.G.pet?.adopted ? ['pet'] : []), 'gevel', 'awning', 'pattern', 'sign', 'wall', 'floor'].map((slot) => {
      const items = COSMETICS.filter((c) => c.slot === slot)
        .map((c) => {
          const own = owns(G, c.id);
          const on = equipped(G, slot)?.id === c.id;
          const awc = brandColor(G, 'awning');
          const awHex = `#${(awc ?? 0xc4705a).toString(16).padStart(6, '0')}`;
          const sw =
            slot === 'pattern'
              ? c.id === 'pattern.effen'
                ? awHex
                : `repeating-linear-gradient(90deg, ${awHex} 0 ${c.id === 'pattern.breed' ? 10 : 5}px, #F5EEE3 ${c.id === 'pattern.breed' ? 10 : 5}px ${c.id === 'pattern.breed' ? 20 : 10}px)`
              : c.color != null
                ? `#${c.color.toString(16).padStart(6, '0')}`
                : '#F5EEE3';
          let btn;
          if (on) btn = `<span class="row-done">${t('wardrobe.on')}</span>`;
          else if (own) btn = `<button class="row-buy can" data-eq="${c.id}">${t('wardrobe.wear')}</button>`;
          else if (c.event) btn = `<span class="row-done small">${t('wardrobe.event', { ev: t('loc.event:' + c.event) })}</span>`;
          else if (c.source) btn = `<span class="row-done small">${t('wardrobe.source.' + c.source)}</span>`;
          else btn = `<button class="row-buy ${G.sprinkles >= c.price ? 'can' : ''}" data-buy="${c.id}">${c.price} ${ICON.sprinkle}</button>`;
          return `<div class="row"><span class="row-ic cos" style="background:${sw}">${slot === 'hat' ? ICON.person : ''}</span><span class="row-txt"><b>${t('cos.' + c.id)}</b></span>${btn}</div>`;
        })
        .join('');
      return `<h3 class="sub-h">${t('wardrobe.' + slot)}</h3><div class="rows">${items}</div>`;
    });
    const adN = store.adsLeft(G, 'style');
    body.innerHTML = `<button class="buy can" data-you><span>${t('wardrobe.you')}</span><b>${t('wardrobe.youSub')}</b></button>
      <div class="earn-bar"><span><b>${t('earn.title')}</b><small>${t('earn.sub')}</small></span><button class="row-buy ${adN > 0 ? 'can' : ''}" data-ad ${adN > 0 ? '' : 'disabled'}>▶ +3 ${ICON.sprinkle}<em>${adN}/3</em></button><button class="row-buy" data-shop>${t('earn.buy')}</button></div>
      <p class="sheet-text">${t('wardrobe.text')}</p>${slots.join('')}`;
    body.querySelector('[data-you]').addEventListener('click', () => bus.emit('openYou'));
    body.querySelector('[data-ad]')?.addEventListener('click', () =>
      hud.watchAd('style', () => {
        G.sprinkles = (G.sprinkles || 0) + 3;
        bus.emit('sprinkles', G.sprinkles);
        audio.play('upgrade');
        hud.toast(t('earn.got'));
        hud.refresh();
        renderWardrobe(body, api);
      }),
    );
    body.querySelector('[data-shop]')?.addEventListener('click', () => (hud.closeSheet(), setTimeout(openShop, 300)));
    const after = () => {
      audio.play('upgrade');
      hud.toast(t('wardrobe.applied'));
      hud.refresh();
      renderWardrobe(body, api);
      bus.emit('cosmetics');
    };
    body.querySelectorAll('[data-eq]').forEach((b) => b.addEventListener('click', () => equip(G, b.dataset.eq) && after()));
    body.querySelectorAll('[data-buy]').forEach((b) =>
      b.addEventListener('click', () => {
        if (buyCosmetic(G, b.dataset.buy)) after();
        else {
          audio.play('nope');
          hud.toast(t('wardrobe.need'));
        }
      }),
    );
  }
  addNav('wardrobe', NAV_ICON.wardrobe, t('wardrobe.title'), openWardrobe);

  /* ================= winkel (C3: alleen plaatshouders, geen echte betalingen) ================= */
  function openShop() {
    hud.openSheet({ kind: 'shop', render: renderShop });
  }
  function renderShop(body, api) {
    const G = store.ensureStore(root.G);
    api.$('sheet-title').textContent = t('shop.title');
    api.$('sheet-sub').textContent = t('shop.sub');
    api.$('sheet-swatch').style.background = '#E9E0D2';
    api.$('sheet-swatch').innerHTML = NAV_ICON.shop;
    api.$('sheet-buy').hidden = true;
    const mins = (ms) => Math.ceil(Math.max(0, ms) / 60000);
    const hm = (ms) => {
      const m = mins(ms);
      return m >= 60 ? t('shop.hm', { h: Math.floor(m / 60), m: m % 60 }) : t('shop.min', { m });
    };
    const adBtn = (kind, act) =>
      store.adsLeft(G, kind) > 0
        ? `<button class="row-buy can ad" data-ad="${act}">${store.noAds(G) ? t('shop.free') : '▶ ' + t('shop.watch')}</button>`
        : `<span class="row-done small">${t('shop.tomorrow')}</span>`;
    const boost = store.boostLeft(G);
    const chestReady = store.chestReady(G);
    const free = `
      <div class="row"><span class="row-ic">${ICON.boot}</span><span class="row-txt"><b>${t('shop.boost')}</b><small>${boost > 0 ? t('shop.boostOn', { t: hm(boost) }) : t('shop.boostSub')}</small></span>${boost >= store.BOOST_MAX - 60000 ? `<span class="row-done small">${t('shop.full')}</span>` : adBtn('boost', 'boost')}</div>
      <div class="row"><span class="row-ic">${CHEST_ICON}</span><span class="row-txt"><b>${t('shop.chest')}</b><small>${chestReady ? t('shop.chestReady') : t('shop.chestNext', { t: hm(G.chestAt - Date.now()) })}</small></span>${chestReady ? `<button class="row-buy can" data-chest="free">${t('shop.open')}</button>` : adBtn('chest', 'chest')}</div>
      <div class="row"><span class="row-ic">${ICON.stack}</span><span class="row-txt"><b>${t('shop.freeUpgrade')}</b><small>${t('shop.freeUpgradeSub')}</small></span>${adBtn('upgrade', 'upgrade')}</div>`;
    const tier = store.passTier(G);
    const into = G.pass.xp % store.PASS_XP;
    const passCard = `<button class="pass-card" data-pass>
        <span class="pass-top"><b>${t('pass.title')}</b><small>${t('pass.ends', { d: Math.ceil((G.pass.ends - Date.now()) / 86400000) })}</small></span>
        <span class="pass-bar"><i style="width:${tier >= store.PASS_TIERS ? 100 : (into / store.PASS_XP) * 100}%"></i></span>
        <span class="pass-bottom"><span>${t('pass.tier', { n: Math.min(tier, store.PASS_TIERS), max: store.PASS_TIERS })}</span><span>${store.passHasSomething(G) ? t('pass.claimNow') : G.pass.premium ? t('pass.premiumOn') : t('pass.view')}</span></span>
      </button>`;
    const offer = (id) => {
      const p = store.PRODUCTS.find((x) => x.id === id);
      const owned = p.once && G.bought[id];
      return `<div class="row iap ${id === 'starter' ? 'highlight' : ''}"><span class="row-ic">${id.startsWith('sprinkles') ? ICON.sprinkle : id === 'noads' ? NOADS_ICON : id === 'builder' || id === 'kluisplus' ? CLOCK : ICON.star(true)}</span><span class="row-txt"><b>${t('iap.' + id)}</b><small>${t('iap.' + id + '.sub')}</small></span>${
        owned ? `<span class="row-done small">${t('shop.owned')}</span>` : `<button class="row-buy can" data-iap="${id}">${realPrice(p.eur)}</button>`
      }</div>`;
    };
    const et = store.etalage(G);
    const etHtml = et
      .map((o, i) => {
        const got = G.etalage.got.includes(i);
        const can = o.cur === 's' ? G.sprinkles >= o.price : o.cur === 'c' ? state.money >= o.price : store.adsLeft(G, 'decor') > 0;
        const lbl = o.cur === 'ad' ? (store.noAds(G) ? t('shop.free') : '▶ ' + t('et.free')) : o.cur === 's' ? `${o.price} ${ICON.sprinkle}` : money(o.price);
        return `<div class="et-card ${got ? 'got' : ''}"><span class="et-tag">${o.cur === 'ad' ? t('et.gift') : '−' + (o.cur === 's' ? 30 : 20) + '%'}</span><b>${t('decor.' + o.id)}</b>
          <span class="et-was">${o.was ? `<s>${o.cur === 's' ? o.was + ' ✦' : money(o.was)}</s>` : t('et.video')}</span>
          ${got ? `<span class="row-done small">${t('et.got')}</span>` : `<button class="row-buy ${can ? 'can' : ''}" data-et="${i}">${lbl}</button>`}</div>`;
      })
      .join('');
    const starterLeft = store.starterDaysLeft(G);
    body.innerHTML = `<h3 class="sub-h">${t('et.title')}</h3><div class="etalage">${etHtml}</div><p class="sheet-text small">${t('et.sub')}</p>
      <h3 class="sub-h">${t('shop.freeTitle')}</h3><div class="rows">${free}</div>
      <h3 class="sub-h">${t('pass.title')}</h3>${passCard}
      <h3 class="sub-h">${t('shop.offers')}</h3><div class="rows">${store.starterAvailable(G) ? offer('starter').replace('</small>', ' · ' + t('iap.starter.left', { n: starterLeft }) + '</small>') : ''}${offer('builder')}${offer('kluisplus')}${offer('noads')}</div>
      <h3 class="sub-h">${t('shop.sets')}</h3><div class="rows">${offer('set_strand')}${offer('set_pastel')}</div>
      <h3 class="sub-h">${t('shop.sprinkles')}</h3><div class="rows">${offer('sprinkles1')}${offer('sprinkles2')}${offer('sprinkles3')}</div>
      <p class="sheet-text small test-note">${t('shop.testNote')}</p>`;
    const rerender = () => renderShop(body, api);
    body.querySelectorAll('[data-ad]').forEach((b) =>
      b.addEventListener('click', () => {
        const act = b.dataset.ad;
        hud.watchAd(act, () => {
          if (act === 'boost') {
            store.addBoost(G);
            hud.toast(t('shop.boostStarted'));
          } else if (act === 'chest') {
            const r = store.openChest(G, state, { free: false });
            hud.toast(t('shop.chestGot', { s: r.sprinkles, m: money(r.money) }));
          } else {
            const ids = eco.unlockedFlavors(state).filter((id) => !eco.isMaxLevel(state, id));
            ids.sort((a, b2) => eco.upgradeCost(state, a) - eco.upgradeCost(state, b2));
            if (ids[0] && eco.freeUpgrade(state, ids[0])) hud.toast(t('shop.freeUpgradeDone', { flavor: t('flavor.' + ids[0]) }));
          }
          audio.play('hire');
          rerender();
        });
      }),
    );
    body.querySelectorAll('[data-et]').forEach((b) =>
      b.addEventListener('click', () => {
        const i = +b.dataset.et;
        const o = et[i];
        const done = () => {
          audio.play('upgrade');
          hud.toast(t('et.done', { name: t('decor.' + o.id) }));
          bus.emit('inventory');
          rerender();
        };
        if (o.cur === 'ad') hud.watchAd('decor', () => store.takeEtalage(G, state, i) && done());
        else if (store.takeEtalage(G, state, i)) done();
        else {
          audio.play('nope');
          hud.toast(o.cur === 's' ? t('wardrobe.need') : t('toast.notEnough'));
        }
      }),
    );
    body.querySelector('[data-chest]')?.addEventListener('click', () => {
      const r = store.openChest(G, state);
      audio.play('hire');
      hud.toast(t('shop.chestGot', { s: r.sprinkles, m: money(r.money) }));
      rerender();
    });
    body.querySelectorAll('[data-iap]').forEach((b) =>
      b.addEventListener('click', async () => {
        b.disabled = true;
        const ok = await platform.buy(b.dataset.iap);
        if (ok && store.testPurchase(G, state, b.dataset.iap)) {
          audio.play('upgrade');
          hud.toast(t('shop.thanks'));
        }
        rerender();
      }),
    );
    body.querySelector('[data-pass]')?.addEventListener('click', () => {
      audio.play('tap');
      hud.openSheet({ kind: 'pass', render: renderPass });
    });
  }

  function rewardLabel(r) {
    if (r.sprinkles) return `${r.sprinkles} ${ICON.sprinkle}`;
    if (r.boost) return t('pass.r.boost');
    if (r.chest) return t('pass.r.chest');
    if (r.money) return t('pass.r.money');
    if (r.cosmetic) return t('cos.' + r.cosmetic);
    if (r.decor) return t('decor.' + r.decor);
    return '';
  }
  function renderPass(body, api) {
    const G = store.ensureStore(root.G);
    api.$('sheet-title').textContent = t('pass.title');
    api.$('sheet-sub').textContent = t('pass.sub', { d: Math.ceil((G.pass.ends - Date.now()) / 86400000) });
    api.$('sheet-swatch').style.background = '#2F2A26';
    api.$('sheet-swatch').innerHTML = ICON.star(true);
    api.$('sheet-buy').hidden = true;
    const tier = store.passTier(G);
    const rows = Array.from({ length: store.PASS_TIERS }, (_, i) => {
      const cell = (premium) => {
        const r = store.passReward(i, premium);
        const got = G.pass.claimed[(premium ? 'p' : 'f') + i];
        const can = store.passClaimable(G, i, premium);
        const locked = premium && !G.pass.premium;
        return `<button class="pass-cell ${premium ? 'prem' : ''} ${got ? 'got' : ''} ${can ? 'can' : ''} ${locked ? 'locked' : ''}" ${can ? `data-claim="${i}:${premium ? 1 : 0}"` : 'disabled'}>${got ? '✓ ' : ''}${rewardLabel(r)}</button>`;
      };
      return `<div class="pass-row ${i < tier ? 'reached' : ''}"><span class="pass-n">${i + 1}</span>${cell(false)}${cell(true)}</div>`;
    }).join('');
    body.innerHTML = `<p class="sheet-text">${t('pass.text')}</p>
      ${G.pass.premium ? '' : `<button class="buy can" data-iap="pass"><span>${t('pass.buy')}</span><b>${realPrice(store.PRODUCTS.find((p) => p.id === 'pass').eur)}</b></button>`}
      <div class="pass-head"><span></span><b>${t('pass.free')}</b><b>${t('pass.premium')}</b></div>
      <div class="pass-list">${rows}</div>
      <p class="sheet-text small test-note">${t('shop.testNote')}</p>`;
    body.querySelectorAll('[data-claim]').forEach((b) =>
      b.addEventListener('click', () => {
        const [i, p] = b.dataset.claim.split(':');
        if (store.claimPass(G, state, +i, p === '1')) {
          audio.play('upgrade');
          renderPass(body, api);
        }
      }),
    );
    body.querySelector('[data-iap="pass"]')?.addEventListener('click', async () => {
      if ((await platform.buy('pass')) && store.testPurchase(G, state, 'pass')) {
        audio.play('hire');
        hud.toast(t('pass.thanks'));
        renderPass(body, api);
      }
    });
  }
  addNav('shop', NAV_ICON.shop, t('shop.title'), openShop);

  // stipje als er iets te doen is
  bus.on('locationUnlocked', (id) => {
    hud.toast(t('map.unlocked', { loc: t('loc.' + id) }));
  });
  function refreshDots() {
    dot('stars', STAR_SHOP.some((it) => {
      const c = meta.starCost(root.G, it.id);
      return c != null && root.G.stars >= c;
    }));
    dot('lab', RECIPES.some((r) => meta.canMake(root.G, r.id)));
    dot('daily', daily.dailyHasSomething(state));
    dot('shop', store.chestReady(root.G) || store.passHasSomething(root.G));
  }
  refreshDots();
  bus.on('starShop', refreshDots);
  bus.on('goal', refreshDots);
  setInterval(refreshDots, 2000);

  return { addNav, dot, buttons, nav, openMap, openStars, openLab };
}
