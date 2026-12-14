// Knoppen en lade voor de inrichtmodus. Praat met world.editor (3D) en game/decor.js (regels).
import gsap from 'gsap';
import { bus } from '../bus.js';
import { t, money } from '../i18n.js';
import * as D from '../game/decor.js';
import { GROUNDS, groundCost } from '../game/ground.js';
import { seasonId } from '../game/seasons.js';
import { ICON } from './hud.js';
import { CONFIG } from '../config.js';
import * as F from '../game/floor.js';

const CAT_ICON = {
  plant: `<svg viewBox="0 0 40 40"><path d="M14 26h12l-2 10h-8z" fill="#C4705A"/><circle cx="20" cy="18" r="9" fill="#6F9A6A"/></svg>`,
  parasol: `<svg viewBox="0 0 40 40"><path d="M5 18a15 9 0 0 1 30 0z" fill="#C4705A"/><path d="M20 18v18" stroke="#3A2E28" stroke-width="2.5"/></svg>`,
  licht: `<svg viewBox="0 0 40 40"><path d="M20 8v24" stroke="#3A2E28" stroke-width="2.5"/><rect x="15" y="6" width="10" height="10" rx="2" fill="#F2D36B"/></svg>`,
  zit: `<svg viewBox="0 0 40 40"><rect x="7" y="18" width="26" height="5" rx="2" fill="#B08A5C"/><rect x="7" y="11" width="26" height="5" rx="2" fill="#B08A5C"/><path d="M10 23v9M30 23v9" stroke="#3A2E28" stroke-width="2.5"/></svg>`,
  deco: `<svg viewBox="0 0 40 40"><ellipse cx="20" cy="30" rx="14" ry="5" fill="#E9E2D6"/><path d="M20 8v18" stroke="#8FBFCF" stroke-width="5" stroke-linecap="round"/></svg>`,
  muziek: `<svg viewBox="0 0 40 40"><path d="M16 28V10l14-3v18" stroke="#3A2E28" stroke-width="2.5" fill="none"/><circle cx="13" cy="28" r="4" fill="#3A2E28"/><circle cx="27" cy="25" r="4" fill="#3A2E28"/></svg>`,
  grond: `<svg viewBox="0 0 40 40"><rect x="5" y="5" width="14" height="14" rx="2" fill="#8FC27A"/><rect x="21" y="5" width="14" height="14" rx="2" fill="#B08A5C"/><rect x="5" y="21" width="14" height="14" rx="2" fill="#D9D4CC"/><rect x="21" y="21" width="14" height="14" rx="2" fill="#CFC3AD"/></svg>`,
  wand: `<svg viewBox="0 0 40 40"><rect x="6" y="6" width="28" height="28" rx="3" fill="#F3ECE0" stroke="#2F2A26" stroke-width="2.5"/><rect x="11" y="10" width="18" height="14" rx="1" fill="#E98C8C" stroke="#2F2A26" stroke-width="2"/><circle cx="20" cy="29" r="2" fill="#2F2A26"/></svg>`,
  ruimte: `<svg viewBox="0 0 40 40"><rect x="6" y="10" width="28" height="20" rx="2" fill="#C99D6E"/><path d="M13 10v20M20 10v20M27 10v20" stroke="#A87D52" stroke-width="1.5"/><path d="M30 4v10M25 9h10" stroke="#2F9E7C" stroke-width="3" stroke-linecap="round"/></svg>`,
  sets: `<svg viewBox="0 0 40 40"><rect x="6" y="6" width="12" height="12" rx="2" fill="#C4705A"/><rect x="22" y="6" width="12" height="12" rx="2" fill="#7F9F8C"/><rect x="6" y="22" width="12" height="12" rx="2" fill="#D6A548"/><rect x="22" y="22" width="12" height="12" rx="2" fill="#9B8AA8"/></svg>`,
};
const CAMERA = `<svg viewBox="0 0 40 40" aria-hidden="true" width="22" height="22"><rect x="5" y="12" width="30" height="21" rx="4" fill="#F5EEE3" stroke="#2F2A26" stroke-width="3"/><path d="M14 12l3-5h6l3 5" fill="#F5EEE3" stroke="#2F2A26" stroke-width="3" stroke-linejoin="round"/><circle cx="20" cy="22" r="6" fill="#8FB5A6" stroke="#2F2A26" stroke-width="3"/></svg>`;
const PENCIL = `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M8 32l3-9 16-16 6 6-16 16z" fill="#D6A548" stroke="#2F2A26" stroke-width="2.5" stroke-linejoin="round"/><path d="M8 32l3-9 6 6z" fill="#F3ECE0" stroke="#2F2A26" stroke-width="2.5" stroke-linejoin="round"/></svg>`;

export function createEditorUi({ state, world, hud, audio, menus }) {
  const ed = world.editor;
  const hudEl = document.getElementById('hud');
  const top = document.createElement('div');
  top.className = 'edit-top';
  top.hidden = true;
  const tray = document.createElement('div');
  tray.className = 'edit-tray';
  tray.hidden = true;
  const selBar = document.createElement('div');
  selBar.className = 'edit-sel';
  selBar.hidden = true;
  hudEl.append(top, selBar, tray);
  let cat = 'plant';

  menus.addNav('edit', PENCIL, t('edit.title'), () => ed.enter());

  function sfeerText() {
    const e = D.decorEffects(state);
    return `<span class="sfeer-n">✿ ${e.sfeer}</span><small>${t('sfeer.lvl' + D.sfeerLevel(e.sfeer))}</small>`;
  }
  function renderTop() {
    top.innerHTML = `<button class="et-btn" data-et="undo">${t('edit.undo')}</button>
      <div class="et-mid"><b>${t('edit.title')}</b><span class="et-sfeer">${sfeerText()}</span></div>
      <button class="et-btn" data-et="photo" aria-label="${t('photo.title')}">${CAMERA}</button>
      <button class="et-btn" data-et="slots">${t('edit.layouts')}</button>
      <button class="et-btn done" data-et="done">${t('edit.done')}</button>`;
    top.querySelector('[data-et="undo"]').onclick = () => ed.undo() || hud.toast(t('edit.nothingUndo'));
    top.querySelector('[data-et="done"]').onclick = () => ed.exit();
    top.querySelector('[data-et="slots"]').onclick = openSlots;
    top.querySelector('[data-et="photo"]').onclick = openPhoto;
  }
  function card(d) {
    const have = state.G.inventory?.[d.id] || 0;
    const price = D.decorPrice(d);
    const can = price.s ? (state.G.sprinkles || 0) >= price.s : state.money >= price.c;
    const label = have ? `×${have}` : price.s ? `${price.s} ${ICON.sprinkle}` : money(price.c);
    return `<button class="ec ${have ? 'have' : can ? '' : 'cant'}" data-item="${d.id}">
      <span class="ec-ic">${CAT_ICON[d.cat]}</span><b>${t('decor.' + d.id)}</b>
      <small>✿ ${d.sfeer}${d.set ? ' · ' + t('set.' + d.set) : ''}${d.aura ? ' · ' + t('aura.' + d.aura) : ''}</small>
      <span class="ec-price">${label}</span></button>`;
  }
  function renderTray() {
    const cats = ['plant', 'parasol', 'licht', 'zit', 'deco', 'wand', 'muziek', 'grond', 'sets', 'ruimte'];
    if (ed.paint) cat = 'grond';
    const chips = cats.map((c) => `<button class="ecat ${c === cat ? 'on' : ''}" data-cat="${c}">${CAT_ICON[c]}<span>${t('cat.' + c)}</span></button>`).join('');
    let body;
    if (cat === 'sets') {
      const e = D.decorEffects(state);
      body = Object.entries(D.SETS)
        .map(([k, list]) => {
          const have = e.sets[k] || 0;
          return `<div class="eset"><b>${t('set.' + k)}</b><small>${have}/${list.length} · ${t('set.bonus')}</small><span class="eset-bar"><i style="width:${(have / list.length) * 100}%"></i></span></div>`;
        })
        .join('');
    } else if (cat === 'grond') {
      body = GROUNDS.map(
        (g) => `<button class="ec ${ed.paint === g.id ? 'have' : ''}" data-paint="${g.id}"><span class="ec-ic"><i class="gsw" style="background:${g.color ? '#' + g.color.toString(16).padStart(6, '0') : '#e8dcc4'}"></i></span><b>${t('ground.' + g.id)}</b><small>${g.sfeer ? '✿ +' + g.sfeer + ' ' + t('ground.perTile') : t('ground.erase')}</small><span class="ec-price">${g.cost ? money(groundCost(g.id)) + ' / m²' : t('obj.tmFree')}</span></button>`,
      ).join('');
    } else if (cat === 'ruimte') {
      const n = D.expansionCount(state);
      const c = D.expansionCost(state);
      const [lo, hi] = F.doorRange(state);
      const dx = F.SHOP_DOOR();
      body = `<div class="eset wide door"><b>${t('door.title')}</b><small>${t('door.sub')}</small>
        <span class="door-ctl"><button class="et-btn" data-door="-1" ${dx <= lo ? 'disabled' : ''} aria-label="${t('door.left')}">◀</button><button class="et-btn" data-door="1" ${dx >= hi ? 'disabled' : ''} aria-label="${t('door.right')}">▶</button></span></div>
        <div class="eset wide"><b>${t('exp.title', { n: Math.min(n + 1, 3) })}</b><small>${!D.canExpand(state) ? t('exp.needHall') : c == null ? t('exp.all') : t('exp.sub', { n, max: 3 })}</small>
        ${D.canExpand(state) && c != null ? `<button class="row-buy ${state.money >= c ? 'can' : ''}" data-exp>${money(c)}</button>` : ''}</div>`;
    } else body = D.DECOR.filter((d) => d.cat === cat && (!d.hidden || (state.G.inventory?.[d.id] || 0) > 0) && (!d.limited || (state.G.inventory?.[d.id] || 0) > 0 || isSeason(d))).map(card).join('');
    tray.innerHTML = `<div class="ecats">${chips}</div><div class="eitems">${body}</div><p class="ehint">${t('edit.hint')}</p>`;
    tray.querySelectorAll('[data-paint]').forEach((b) =>
      b.addEventListener('click', () => {
        ed.setPaint(ed.paint === b.dataset.paint ? null : b.dataset.paint);
        audio.play('tap');
        if (ed.paint) hud.toast(t('ground.hint'));
        renderTray();
      }),
    );
    tray.querySelectorAll('[data-door]').forEach((b) =>
      b.addEventListener('click', () => {
        const r = F.setDoor(state, F.SHOP_DOOR() + +b.dataset.door * 0.5);
        if (!r.ok) {
          audio.play('nope');
          hud.toast(t('door.no.' + r.why));
        } else {
          audio.play('pop');
          if (r.moved.length) hud.toast(t('door.stored', { n: r.moved.length }));
        }
        renderTray();
      }),
    );
    tray.querySelector('[data-exp]')?.addEventListener('click', () => {
      if (D.buyExpansion(state)) {
        audio.play('upgrade');
        hud.toast(t('exp.done'));
        ed.focusInside?.();
      } else {
        audio.play('nope');
        hud.toast(t('toast.notEnough'));
      }
      renderTray();
    });
    tray.querySelectorAll('[data-cat]').forEach(
      (b) =>
        (b.onclick = () => {
          cat = b.dataset.cat;
          if (cat !== 'grond' && ed.paint) ed.setPaint(null);
          audio.play('tap');
          renderTray();
        }),
    );
    tray.querySelectorAll('[data-item]').forEach(
      (b) =>
        (b.onclick = () => {
          const id = b.dataset.item;
          if (!(state.G.inventory?.[id] > 0)) {
            if (!D.buyDecor(state, id)) {
              audio.play('nope');
              gsap.fromTo(b, { x: -5 }, { x: 0, duration: 0.4, ease: 'elastic.out(1,0.3)' });
              return hud.toast(t('edit.cantAfford'));
            }
            audio.play('upgrade');
          }
          ed.placeNew(id);
          renderTray();
        }),
    );
  }
  const isSeason = (d) => d.season === seasonId();
  function renderSel() {
    const s = ed.selection;
    selBar.hidden = !ed.active || !s;
    if (!s) return;
    if (s.kind === 'cnt' || s.kind === 'vit') {
      const name = s.kind === 'cnt' ? t('obj.cnt', { n: s.i + 1 }) : t('obj.vit', { f: t('flavor.' + CONFIG.flavors[s.i].id) });
      selBar.innerHTML = `<span class="es-txt"><b>${name}</b><small>${t('obj.' + s.kind + '.hint')}</small></span><button class="et-btn" data-sel="rot">${t('edit.rotate')}</button>`;
      selBar.querySelector('[data-sel="rot"]').onclick = () => ed.rotate();
      return;
    }
    if (s.kind === 'wall') {
      const wd = D.decor(s.o.item);
      selBar.innerHTML = `<span class="es-txt"><b>${t('decor.' + s.o.item)}</b><small>✿ ${wd?.sfeer ?? 0} · ${t('wall.hint')}</small></span><button class="et-btn" data-sel="store">${t('edit.store')}</button>`;
      selBar.querySelector('[data-sel="store"]').onclick = () => (ed.store(), renderTray());
      return;
    }
    if (s.kind === 'table') {
      selBar.innerHTML = `<span class="es-txt"><b>${t('edit.table')}</b><small>${t('edit.tableHint')}</small></span>`;
      return;
    }
    const d = D.decor(s.p.item);
    selBar.innerHTML = `<span class="es-txt"><b>${t('decor.' + d.id)}</b><small>✿ ${d.sfeer}${d.aura ? ' · ' + t('aura.' + d.aura + '.long') : ''}</small></span>
      <button class="et-btn" data-sel="rot">${t('edit.rotate')}</button><button class="et-btn" data-sel="store">${t('edit.store')}</button>`;
    selBar.querySelector('[data-sel="rot"]').onclick = () => ed.rotate();
    selBar.querySelector('[data-sel="store"]').onclick = () => (ed.store(), renderTray());
  }
  /* ---- foto-modus: knoppen weg, mooi plaatje opslaan ---- */
  function openPhoto() {
    ed.exit();
    const ov = document.createElement('div');
    ov.className = 'photo-ov';
    ov.innerHTML = `<button class="ph-close" aria-label="${t('photo.close')}">✕</button><span class="ph-frame"></span><button class="ph-shot" aria-label="${t('photo.shoot')}"></button><small>${t('photo.hint')}</small>`;
    document.body.appendChild(ov);
    document.body.classList.add('mode-photo');
    const close = () => {
      ov.remove();
      document.body.classList.remove('mode-photo');
    };
    ov.querySelector('.ph-close').onclick = close;
    ov.querySelector('.ph-shot').onclick = () => {
      const url = world.snapshot();
      audio.play('pop');
      const flash = document.createElement('div');
      flash.className = 'ph-flash';
      document.body.appendChild(flash);
      setTimeout(() => flash.remove(), 500);
      const a = document.createElement('a');
      a.href = url;
      a.download = `zoet-${new Date().toISOString().slice(0, 10)}.png`;
      if (!window.__SAVE_KEY__) a.click(); // in de app/browser opslaan; in de preview alleen tonen
      const pv = document.createElement('div');
      pv.className = 'ph-preview';
      pv.innerHTML = `<img alt="" src="${url}"><small>${t('photo.keep')}</small>`;
      pv.onclick = () => pv.remove();
      ov.appendChild(pv);
      // eerste foto van de dag: een kleine beloning
      const day = new Date().toISOString().slice(0, 10);
      if (state.G.photoDay !== day) {
        state.G.photoDay = day;
        state.G.sprinkles = (state.G.sprinkles || 0) + 2;
        hud.toast(t('photo.reward'));
      } else hud.toast(t('photo.saved'));
    };
  }
  function openSlots() {
    hud.openSheet({
      kind: 'slots',
      render: (body, api) => {
        api.$('sheet-title').textContent = t('edit.layouts');
        api.$('sheet-sub').textContent = t('edit.layoutsSub');
        api.$('sheet-swatch').innerHTML = PENCIL;
        api.$('sheet-buy').hidden = true;
        body.innerHTML = `<div class="rows">${[0, 1, 2]
          .map((n) => {
            const has = !!state.slots?.[n];
            return `<div class="row"><span class="row-txt"><b>${t('edit.slot', { n: n + 1 })}</b><small>${has ? t('edit.slotItems', { n: state.slots[n].layout.length }) : t('edit.slotEmpty')}</small></span>
              <button class="row-buy can" data-save="${n}">${t('edit.save')}</button>${has ? `<button class="row-buy" data-load="${n}">${t('edit.load')}</button>` : ''}</div>`;
          })
          .join('')}</div>`;
        body.querySelectorAll('[data-save]').forEach((b) => (b.onclick = () => (ed.saveSlot(+b.dataset.save), audio.play('upgrade'), hud.toast(t('edit.saved')), hud.closeSheet?.())));
        body.querySelectorAll('[data-load]').forEach((b) => (b.onclick = () => (ed.loadSlot(+b.dataset.load), audio.play('upgrade'), hud.closeSheet?.(), renderTray())));
      },
    });
  }

  ed.onChange(() => {
    hudEl.classList.toggle('mode-edit', ed.active);
    top.hidden = tray.hidden = !ed.active;
    if (ed.active) {
      renderTop();
      renderTray();
    }
    renderSel();
  });
  bus.on('layout', () => {
    if (!ed.active) return;
    top.querySelector('.et-sfeer') && (top.querySelector('.et-sfeer').innerHTML = sfeerText());
  });
  bus.on('money', () => ed.active && cat !== 'sets' && renderTrayThrottled());
  let tt = 0;
  function renderTrayThrottled() {
    if (Date.now() - tt < 800) return;
    tt = Date.now();
    renderTray();
  }
  return { open: () => ed.enter() };
}
