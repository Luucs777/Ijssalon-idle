// Bouwwinkel: alles wat je zelf neerzet (vitrines, toonbanken, tafels, gebouwen, decor) met een 3D-plaatje.
// Kopen → het object verschijnt in de inrichtmodus, geselecteerd, zodat je het meteen kunt slepen.
import gsap from 'gsap';
import { CONFIG } from '../config.js';
import { bus } from '../bus.js';
import { t, money } from '../i18n.js';
import * as eco from '../game/economy.js';
import * as F from '../game/floor.js';
import * as D from '../game/decor.js';
import { LAYOUT } from '../world/layout.js';
import { thumb } from '../world/thumbs.js';
import { buildCounterPiece, buildVitrine, buildTerraceTable, buildHut } from '../world/builders.js';
import { buildIndoorTable } from '../world/hall.js';
import { buildDecor3D } from '../world/decorModels.js';
import { ICON } from './hud.js';
import * as THREE from 'three';
import * as TR from '../game/terrace.js';
import { seasonId } from '../game/seasons.js';

export const HAMMER = `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M10 33 25 18" stroke="#8a6f5a" stroke-width="5" stroke-linecap="round"/><path d="M19 8l12 12-5 5-12-12z" fill="#3a2e28"/><path d="M19 8l4-3 9 9-3 4z" fill="#D6A548"/></svg>`;
const TERRACE_IC = {
  canopy: `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M4 14L20 6l16 8z" fill="#DFF4FF" stroke="#2F2A26" stroke-width="2.5" stroke-linejoin="round"/><path d="M8 14v20M32 14v20M20 14v20" stroke="#8A6448" stroke-width="3"/></svg>`,
  heat: `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M10 10h20l-4 5H14z" fill="#C9CFD2" stroke="#2F2A26" stroke-width="2.5" stroke-linejoin="round"/><path d="M20 15v19" stroke="#8A8F93" stroke-width="3"/><path d="M14 34h12" stroke="#2F2A26" stroke-width="3" stroke-linecap="round"/><path d="M17 20c2-2 0-3 2-5M22 21c2-2 0-3 2-5" stroke="#FF9A52" stroke-width="2" fill="none"/></svg>`,
  lights: `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M4 10c10 10 22 10 32 0" stroke="#2F2A26" stroke-width="2" fill="none"/>${[8, 14, 20, 26, 32].map((x, i) => `<circle cx="${x}" cy="${13 + Math.sin((i / 4) * Math.PI) * 4}" r="3" fill="#FFD36E" stroke="#2F2A26" stroke-width="1.5"/>`).join('')}</svg>`,
  planters: `<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="5" y="22" width="30" height="10" rx="2" fill="#6B4A36" stroke="#2F2A26" stroke-width="2.5"/><circle cx="12" cy="19" r="5" fill="#6F9F6A"/><circle cx="20" cy="17" r="6" fill="#86B77A"/><circle cx="28" cy="19" r="5" fill="#6F9F6A"/><circle cx="16" cy="14" r="2" fill="#E8465F"/><circle cx="25" cy="14" r="2" fill="#F2C14E"/></svg>`,
};
const fmtMin = (m) => (m >= 60 ? `${Math.round((m / 60) * 10) / 10} u`.replace('.', ',') : `${m} min`);
const TABS = ['vit', 'cnt', 'table', 'terras', 'thema', 'bld', 'decor'];
const V0 = () => new THREE.Vector3();

// namen per thema (de luxe kade heet aan de kust anders)
const bldName = (id) => {
  const k = 'bs.bld.' + id + '.' + (CONFIG.loc?.theme || '');
  const v = t(k);
  return v !== k ? v : t('bs.bld.' + id);
};
export function createBuildShop({ state, world, hud, audio, menus }) {
  let tab = 'vit';
  const ed = world.editor;

  const counterCost = () => {
    const n = F.counterCount(state);
    return n < F.MAX_COUNTERS ? Math.round(CONFIG.floor.counterCost[n - 1] * CONFIG.mult * 100) / 100 : null;
  };
  const left = (b) => b.cost - eco.buildPaid(state, b.id);
  const afterName = (id) => {
    const b = CONFIG.builds.find((x) => x.id === id);
    if (!b) return '';
    if (b.kind === 'table') return t(id.startsWith('binnen') ? 'bs.tableIn' : 'bs.tableOut', { n: b.table + 1 - (id.startsWith('binnen') ? 4 : 0) });
    if (b.kind === 'flavor') return t('obj.vit', { f: t('flavor.' + b.flavor) });
    return t('bs.bld.' + id);
  };

  /** Lijst met kaarten voor het huidige tabblad. */
  function items() {
    if (tab === 'vit')
      return CONFIG.flavors.map((f, i) => {
        const b = CONFIG.builds.find((x) => x.kind === 'flavor' && x.flavorIndex === i);
        const owned = !!state.flavors[f.id]?.unlocked && (i > 0 || state.placed?.vit0 !== false);
        // lege start: de eerste vitrine krijg je van Fien, je zet hem zelf neer
        if (i === 0 && !owned)
          return {
            key: 'vit0',
            img: thumb('vit' + f.id, () => {
              const v = buildVitrine(0, f);
              v.setLocked(false);
              v.setLevel(10);
              return v.group;
            }),
            name: t('obj.vit', { f: t('flavor.' + f.id) }),
            sub: t('bs.firstGift'),
            owned: false,
            label: t('bs.free'),
            can: true,
            buy: () => placeFirst('vit'),
          };
        return {
          key: 'vit' + i,
          img: thumb('vit' + f.id, () => {
            const v = buildVitrine(i, f);
            v.setLocked(false);
            v.setLevel(10);
            return v.group;
          }),
          name: t('obj.vit', { f: t('flavor.' + f.id) }),
          sub: t('bs.vitSub'),
          eff: t('eff.flavor'),
          owned,
          busy: b && eco.underConstruction(state, b.id),
          locked: b && !owned && b.after && !eco.isBuilt(state, b.after) ? (b.after === 'verbouw' ? t('bs.needRoom') : t('bs.after', { what: t('bs.prev') })) : null,
          price: owned || !b ? null : left(b),
          buy: () => buyBuild(b),
        };
      });
    if (tab === 'cnt') {
      const out = [];
      for (let i = 0; i < F.MAX_COUNTERS; i++) {
        const owned = i < F.counterCount(state) && (i > 0 || state.placed?.cnt0 !== false);
        if (i === 0 && !owned) {
          out.push({
            key: 'cnt0',
            img: thumb('cnt', () => buildCounterPiece(0)),
            name: t('obj.cnt', { n: 1 }),
            sub: state.placed?.vit0 === false ? t('bs.cntFirstVit') : t('bs.firstGift'),
            owned: false,
            label: t('bs.free'),
            can: state.placed?.vit0 !== false,
            locked: state.placed?.vit0 === false ? t('bs.cntFirstVit') : null,
            buy: () => placeFirst('cnt'),
          });
          continue;
        }
        out.push({
          key: 'cnt' + i,
          img: thumb('cnt', () => buildCounterPiece(0)),
          name: t('obj.cnt', { n: i + 1 }),
          sub: t('bs.cntSub'),
          eff: t('eff.counter'),
          owned,
          locked: !owned && i > F.counterCount(state) ? t('bs.after', { what: t('obj.cnt', { n: i }) }) : !owned && !F.roomBig(state) ? t('bs.needRoom') : null,
          price: owned ? null : counterCost(),
          buy: buyCounter,
        });
      }
      return out;
    }
    if (tab === 'table')
      return CONFIG.builds
        .filter((b) => b.kind === 'table')
        .map((b) => {
          const inside = b.id.startsWith('binnen');
          const owned = eco.isBuilt(state, b.id);
          const avail = eco.buildAvailable(state, b);
          return {
            key: b.id,
            img: thumb(inside ? 'tblIn' : 'tblOut', () => {
              const tb = LAYOUT.tables[b.table];
              const rel = { ...tb, pos: V0(), seats: tb.seats.map((q) => q.clone().sub(tb.pos)) };
              return inside ? buildIndoorTable(rel) : buildTerraceTable(rel);
            }),
            name: t(inside ? 'bs.tableIn' : 'bs.tableOut', { n: b.table + 1 - (inside ? 4 : 0) }),
            sub: t(inside ? 'bs.tableInSub' : 'bs.tableOutSub'),
            eff: t('eff.table'),
            owned,
            locked: !owned && !avail ? (inside && !eco.isBuilt(state, 'hall') ? t('bs.needHall') : t('bs.after', { what: t('bs.prevTable') })) : null,
            price: owned ? null : left(b),
            buy: () => buyBuild(b),
          };
        });
    if (tab === 'bld')
      return CONFIG.builds
        .filter((b) => !['table', 'flavor'].includes(b.kind))
        .map((b) => {
          const owned = eco.isBuilt(state, b.id);
          const avail = eco.buildAvailable(state, b);
          const make = b.id === 'staff' || b.id === 'office' ? () => buildHut(b.id) : null;
          return {
            key: b.id,
            img: make ? thumb('hut' + b.id, make) : '',
            icon: make ? null : HAMMER,
            name: bldName(b.id),
            sub: t('ns.' + b.kind),
            eff: t('eff.bld.' + b.id) !== 'eff.bld.' + b.id ? t('eff.bld.' + b.id) : '',
            owned,
            busy: eco.underConstruction(state, b.id),
            locked: !owned && !avail && !eco.underConstruction(state, b.id) ? t('bs.after', { what: afterName(b.after) }) : null,
            price: owned ? null : left(b),
            buy: () => (b.id === 'board' ? buyBoard(b) : buyBuild(b, true)),
          };
        });
    if (tab === 'terras')
      return Object.keys(TR.TERRACE).map((id) => {
        const lvl = TR.terraceLvl(state, id);
        const max = TR.terraceMax(id);
        const c = TR.terraceCost(state, id);
        return {
          key: 'terras' + id,
          img: '',
          icon: TERRACE_IC[id],
          name: t('terras.' + id) + (max > 1 ? ` (${lvl}/${max})` : ''),
          sub: t('terras.' + id + '.sub') + (c != null ? ' · ⏱ ' + fmtMin(TR.terraceMinutes(state, id)) : ''),
          owned: c == null,
          busy: TR.terraceBusy(state, id),
          price: c,
          buy: () => {
            const r = TR.buyTerrace(state, id);
            if (r === 'busy') {
              hud.toast(t('crew.allBusy'));
              return true;
            }
            if (!r) return false;
            audio.play('hire');
            hud.toast(t('terras.started', { what: t('terras.' + id) }));
            hud.closeSheet();
            return true;
          },
        };
      });
    if (tab === 'thema') {
      const fx = D.decorEffects(state);
      return Object.entries(D.SETS).map(([k, list]) => {
        const have = fx.sets[k] || 0;
        const missing = list.filter((id) => !(state.layout || []).some((p) => p.item === id) && !(state.G.inventory?.[id] > 0)).map((id) => D.decor(id)).filter((d) => d && (!d.limited || d.season === seasonId()));
        const coins = missing.reduce((a, d) => a + (d.c ? D.decorPrice(d).c : 0), 0);
        const spr = missing.reduce((a, d) => a + (d.s || 0), 0);
        const can = state.money >= coins && (state.G.sprinkles || 0) >= spr;
        return {
          key: 'thema' + k,
          img: thumb('decor' + list[0], () => buildDecor3D(list[0])),
          name: t('set.' + k),
          sub: t('thema.sub', { have, n: list.length }) + ' · ' + t(have >= list.length ? 'thema.full' : 'thema.bonus'),
          owned: !missing.length,
          ownedText: have >= list.length ? t('thema.complete') : t('thema.inStore'),
          label: missing.length ? [coins ? money(coins) : '', spr ? spr + ' ' + ICON.sprinkle : ''].filter(Boolean).join(' + ') : null,
          can,
          buy: () => {
            if (!can || !missing.length) return false;
            state.money -= coins;
            bus.emit('money', state.money, -coins, 'theme');
            state.G.sprinkles = (state.G.sprinkles || 0) - spr;
            bus.emit('sprinkles', state.G.sprinkles);
            for (const d of missing) D.addToInventory(state.G, d.id);
            audio.play('upgrade');
            hud.toast(t('thema.bought', { what: t('set.' + k) }));
            hud.closeSheet();
            setTimeout(() => {
              ed.enter();
              ed.placeNew(missing[0].id);
            }, 250);
            return true;
          },
        };
      });
    }
    // decor: dezelfde catalogus als de inrichtmodus
    return D.DECOR.filter((d) => !d.limited && !d.hidden).map((d) => {
      const p = D.decorPrice(d);
      const have = state.G.inventory?.[d.id] || 0;
      return {
        key: 'decor' + d.id,
        img: thumb('decor' + d.id, () => buildDecor3D(d.id)),
        name: t('decor.' + d.id),
        sub: d.set ? t('set.' + d.set) : t('bs.decorSub'),
        eff: t('eff.sfeer', { n: d.sfeer }),
        have,
        price: p.c ?? null,
        sprinkles: p.s ?? null,
        buy: () => buyDecor(d.id),
      };
    });
  }

  function render(body, api) {
    api.$('sheet-title').textContent = t('bs.title');
    api.$('sheet-sub').textContent = t('bs.sub');
    api.$('sheet-swatch').style.background = '#F5EEE3';
    api.$('sheet-swatch').innerHTML = HAMMER;
    api.$('sheet-buy').hidden = true;
    const tabs = TABS.map((k) => `<button class="bs-tab ${k === tab ? 'on' : ''}" data-tab="${k}">${t('bs.tab.' + k)}</button>`).join('');
    const cards = items()
      .map((it, n) => {
        let right;
        if (it.owned) right = `<span class="bs-own">✓ ${it.ownedText || t('bs.owned')}</span>`;
        else if (it.label) right = `<button class="row-buy ${it.can ? 'can' : ''}" data-n="${n}">${it.label}</button>`;
        else if (it.busy) right = `<span class="bs-own">${t('bs.busy')}</span>`;
        else if (it.locked) right = `<span class="bs-lock">🔒 ${it.locked}</span>`;
        else if (it.sprinkles) right = `<button class="row-buy ${(state.G.sprinkles || 0) >= it.sprinkles ? 'can' : ''}" data-n="${n}">${it.sprinkles} ${ICON.sprinkle}</button>`;
        else right = `<button class="row-buy ${state.money >= it.price ? 'can' : ''}" data-n="${n}">${money(it.price)}</button>`;
        const img = it.img ? `<img alt="" src="${it.img}">` : `<span class="bs-ic">${it.icon || ''}</span>`;
        return `<div class="bs-card ${it.owned ? 'own' : ''} ${it.locked ? 'locked' : ''}" data-key="${it.key}">${img}<b>${it.name}</b><small>${it.sub}</small>${it.eff && !it.owned ? `<span class="bs-eff">${it.eff}</span>` : ''}${it.have ? `<em class="bs-have">×${it.have}</em>` : ''}${right}</div>`;
      })
      .join('');
    body.innerHTML = `<div class="bs-tabs">${tabs}</div><p class="sheet-text small">${t('bs.hint.' + tab)}</p><div class="bs-grid">${cards}</div>`;
    const list = items();
    body.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => ((tab = b.dataset.tab), audio.play('tap'), render(body, api))));
    body.querySelectorAll('[data-n]').forEach((b) =>
      b.addEventListener('click', () => {
        const ok = list[+b.dataset.n].buy();
        if (!ok) {
          audio.play('nope');
          gsap.fromTo(b, { x: -6 }, { x: 0, duration: 0.4, ease: 'elastic.out(1,0.2)' });
          hud.toast(t('toast.notEnough'));
          return;
        }
        render(body, api);
      }),
    );
  }

  /* ---------------- kopen en neerzetten ---------------- */
  function place(kind, i, cx, cz) {
    const o = { key: kind + i, kind, i };
    const cur = kind === 'cnt' ? F.counterPos(state, i) : kind === 'vit' ? F.vitrinePos(state, i) : [LAYOUT.tables[i].pos.x, LAYOUT.tables[i].pos.z, 0];
    let at = F.checkPlace(state, o, cur[0], cur[1], cur[2] || 0).ok ? [cur[0], cur[1]] : F.findSpot(state, o, cx ?? cur[0], cz ?? cur[1], cur[2] || 0);
    if (!at) at = [cur[0], cur[1]];
    if (kind === 'cnt') F.setCounter(state, i, at[0], at[1], cur[2] || 0);
    else if (kind === 'vit') F.setVitrine(state, i, at[0], at[1], cur[2] || 0);
    else {
      D.moveTable(i, at[0], at[1]);
      state.tablePos = state.tablePos || {};
      state.tablePos[i] = at;
      LAYOUT.tables[i].inside = F.zoneFor(state, at[0], at[1]) .match(/^(in|shop)$/) != null;
      bus.emit('objLvl', 'tableInside', i);
      F.markDirty();
      world.tables[i].position.set(at[0], 0, at[1]);
      world.messes[i].position.set(at[0], 0, at[1]);
    }
    hud.closeSheet();
    setTimeout(() => {
      ed.select(kind, i);
      hud.toast(t('bs.placeHint'));
    }, 250);
  }
  const needCrew = (b) => b.buildTime && !new URLSearchParams(location.search).has('instant') && !eco.crewFree(state);
  function buyBuild(b, fixed = false) {
    if (!b || !eco.buildAvailable(state, b) || state.money < left(b)) return false;
    if (needCrew(b)) {
      hud.toast(t('crew.allBusy'));
      return true;
    }
    eco.payBuild(state, b.id, left(b));
    audio.play('upgrade');
    if (fixed || eco.underConstruction(state, b.id)) {
      hud.toast(eco.underConstruction(state, b.id) ? t('bs.started') : t('bs.done'));
      return true;
    }
    if (b.kind === 'flavor') place('vit', b.flavorIndex);
    else if (b.kind === 'table') place('table', b.table, b.id.startsWith('binnen') ? 15.3 : 0, b.id.startsWith('binnen') ? 2.5 : 5);
    return true;
  }
  // stoepbord: kopen en zelf op het terras zetten (geen vaste plek)
  function buyBoard(b) {
    if (!eco.buildAvailable(state, b) || state.money < left(b)) return false;
    if (needCrew(b)) {
      hud.toast(t('crew.allBusy'));
      return true;
    }
    eco.payBuild(state, b.id, left(b));
    audio.play('upgrade');
    // Joop timmert het bord eerst in elkaar; als het af is zet je het zelf neer
    if (eco.underConstruction(state, b.id)) {
      hud.closeSheet();
      hud.toast(t('board.making'));
      return true;
    }
    if (!(state.G.inventory?.stoepbord > 0) && !(state.layout || []).some((p) => p.item === 'stoepbord')) D.addToInventory(state.G, 'stoepbord');
    hud.closeSheet();
    setTimeout(() => {
      ed.enter();
      ed.placeNew('stoepbord');
      hud.toast(t('bs.placeHint'));
    }, 250);
    return true;
  }
  /** Lege start: eerste vitrine of kassa uit de doos en zelf neerzetten. */
  function placeFirst(kind) {
    if (kind === 'cnt' && state.placed?.vit0 === false) return false;
    state.placed = { ...(state.placed || {}), [kind + '0']: true };
    audio.play('upgrade');
    bus.emit('placedFirst', kind);
    place(kind, 0);
    return true;
  }
  function buyCounter() {
    const c = counterCost();
    if (c == null || !F.roomBig(state) || !eco.spend(state, c)) return false;
    const i = F.counterCount(state);
    state.counters = i + 1;
    if (!state.floorPos?.cnt?.[i]) F.setCounter(state, i, ...F.START_CNT[i]);
    bus.emit('floor');
    bus.emit('counters', state.counters);
    audio.play('upgrade');
    place('cnt', i, F.START_CNT[i][0], F.START_CNT[i][1]);
    return true;
  }
  function buyDecor(id) {
    if (!(state.G.inventory?.[id] > 0) && !D.buyDecor(state, id)) return false;
    hud.closeSheet();
    setTimeout(() => {
      ed.enter();
      ed.placeNew(id);
      hud.toast(t('bs.placeHint'));
    }, 250);
    return true;
  }

  const open = (k) => {
    if (k) tab = k;
    hud.openSheet({ kind: 'buildshop', render });
  };
  menus.addNav('build', HAMMER, t('bs.title'), () => open());
  bus.on('openBuildShop', (k) => open(k));
  // stoepbord klaar (na de klus van Joop): in je opslag en meteen neerzetten
  bus.on('built', (id) => {
    if (id !== 'board' || (state.layout || []).some((p) => p.item === 'stoepbord') || (state.G.inventory?.stoepbord || 0) > 0) return;
    D.addToInventory(state.G, 'stoepbord');
    hud.toast(t('board.ready'));
    setTimeout(() => {
      ed.enter();
      ed.placeNew('stoepbord');
    }, 600);
  });
  return { open };
}
