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

export const HAMMER = `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M10 33 25 18" stroke="#8a6f5a" stroke-width="5" stroke-linecap="round"/><path d="M19 8l12 12-5 5-12-12z" fill="#3a2e28"/><path d="M19 8l4-3 9 9-3 4z" fill="#D6A548"/></svg>`;
const TABS = ['vit', 'cnt', 'table', 'bld', 'decor'];
const V0 = () => new THREE.Vector3();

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
        const owned = !!state.flavors[f.id]?.unlocked;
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
        const owned = i < F.counterCount(state);
        out.push({
          key: 'cnt' + i,
          img: thumb('cnt', () => buildCounterPiece(0)),
          name: t('obj.cnt', { n: i + 1 }),
          sub: t('bs.cntSub'),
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
            name: t('bs.bld.' + b.id),
            sub: t('ns.' + b.kind),
            owned,
            busy: eco.underConstruction(state, b.id),
            locked: !owned && !avail && !eco.underConstruction(state, b.id) ? t('bs.after', { what: afterName(b.after) }) : null,
            price: owned ? null : left(b),
            buy: () => (b.id === 'board' ? buyBoard(b) : buyBuild(b, true)),
          };
        });
    // decor: dezelfde catalogus als de inrichtmodus
    return D.DECOR.filter((d) => !d.limited && !d.hidden).map((d) => {
      const p = D.decorPrice(d);
      const have = state.G.inventory?.[d.id] || 0;
      return {
        key: 'decor' + d.id,
        img: thumb('decor' + d.id, () => buildDecor3D(d.id)),
        name: t('decor.' + d.id),
        sub: `✿ ${d.sfeer}${d.set ? ' · ' + t('set.' + d.set) : ''}`,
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
        if (it.owned) right = `<span class="bs-own">✓ ${t('bs.owned')}</span>`;
        else if (it.busy) right = `<span class="bs-own">${t('bs.busy')}</span>`;
        else if (it.locked) right = `<span class="bs-lock">🔒 ${it.locked}</span>`;
        else if (it.sprinkles) right = `<button class="row-buy ${(state.G.sprinkles || 0) >= it.sprinkles ? 'can' : ''}" data-n="${n}">${it.sprinkles} ${ICON.sprinkle}</button>`;
        else right = `<button class="row-buy ${state.money >= it.price ? 'can' : ''}" data-n="${n}">${money(it.price)}</button>`;
        const img = it.img ? `<img alt="" src="${it.img}">` : `<span class="bs-ic">${it.icon || ''}</span>`;
        return `<div class="bs-card ${it.owned ? 'own' : ''} ${it.locked ? 'locked' : ''}" data-key="${it.key}">${img}<b>${it.name}</b><small>${it.sub}</small>${it.have ? `<em class="bs-have">×${it.have}</em>` : ''}${right}</div>`;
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
  function buyBuild(b, fixed = false) {
    if (!b || !eco.buildAvailable(state, b) || state.money < left(b)) return false;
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
    eco.payBuild(state, b.id, left(b));
    audio.play('upgrade');
    D.addToInventory(state.G, 'stoepbord');
    hud.closeSheet();
    setTimeout(() => {
      ed.enter();
      ed.placeNew('stoepbord');
      hud.toast(t('bs.placeHint'));
    }, 250);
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
  return { open };
}
