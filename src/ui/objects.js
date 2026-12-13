// Tik op een toonbank of tafel: upgradepaneel. Het object verandert zichtbaar per niveau.
import gsap from 'gsap';
import { bus } from '../bus.js';
import { t, money } from '../i18n.js';
import * as eco from '../game/economy.js';
import * as THREE from 'three';
import { thumb } from '../world/thumbs.js';
import { buildTableModel, TABLE_MODELS } from '../world/tables.js';
import { OBSTACLES, obstacleCost, removeObstacle } from '../game/ground.js';

export function createObjects({ state, hud, audio, world }) {
  const SEATS = [new THREE.Vector3(-0.8, 0, 0), new THREE.Vector3(0.8, 0, 0)];
  function renderTable(i) {
    return (body, api) => {
      const cur = eco.tableModel(state, i);
      api.$('sheet-title').textContent = t('obj.tableTitle');
      api.$('sheet-sub').textContent = t('obj.tableSub');
      api.$('sheet-swatch').style.background = '#F5EEE3';
      api.$('sheet-swatch').innerHTML = '<span style="font-size:32px">🪑</span>';
      api.$('sheet-buy').hidden = true;
      const cards = TABLE_MODELS.map((m, k) => {
        const st = eco.TABLE_MODEL_STATS[k];
        const c = eco.tableModelCost(k);
        const img = thumb('tm' + m.id, () => buildTableModel(m.id, SEATS, false));
        const eff = k ? t('obj.tmEff', { s: Math.round(st.sit * 100), t: Math.round(st.tip * 100) }) : t('obj.tmBase');
        const right = k === cur ? `<span class="bs-own">✓ ${t('obj.tmCurrent')}</span>` : `<button class="row-buy ${state.money >= c ? 'can' : ''}" data-m="${k}">${c ? money(c) : t('obj.tmFree')}</button>`;
        return `<div class="bs-card ${k === cur ? 'own' : ''}"><img alt="" src="${img}"><b>${t('obj.tm.' + m.id)}</b><small>${eff}</small>${right}</div>`;
      }).join('');
      body.innerHTML = `<p class="sheet-text small">${t('obj.tmText')}</p><div class="bs-grid">${cards}</div><button class="obj-move">${t('obj.move')}</button>`;
      body.querySelectorAll('[data-m]').forEach((b) =>
        b.addEventListener('click', () => {
          if (eco.setTableModel(state, i, +b.dataset.m)) {
            audio.play('upgrade');
            renderTable(i)(body, api);
          } else {
            audio.play('nope');
            gsap.fromTo(b, { x: -6 }, { x: 0, duration: 0.4, ease: 'elastic.out(1,0.2)' });
            hud.toast(t('toast.notEnough'));
          }
        }),
      );
      body.querySelector('.obj-move').addEventListener('click', () => {
        hud.closeSheet();
        setTimeout(() => world.editor.select('table', i), 200);
      });
    };
  }
  function render(kind, i) {
    return (body, api) => {
      const isCnt = kind === 'cnt';
      const lvl = isCnt ? eco.cntLvl(state, i) : eco.tableTier(state, i);
      const cost = isCnt ? eco.cntCost(state, i) : eco.tableTierCost(state, i);
      api.$('sheet-title').textContent = isCnt ? t('obj.cnt', { n: i + 1 }) : t('obj.table', { tier: t('obj.tier' + lvl) });
      api.$('sheet-sub').textContent = isCnt ? t('obj.cntLvl', { n: lvl, max: eco.OBJ.cnt.max }) : t('obj.tableSub');
      api.$('sheet-swatch').style.background = '#F5EEE3';
      api.$('sheet-swatch').innerHTML = `<span style="font-size:32px">${isCnt ? '🧾' : '🪑'}</span>`;
      const now = isCnt ? t('obj.cntNow', { p: Math.round((eco.cntMult(state, i) - 1) * 100) }) : t('obj.tableNow', { s: Math.round(lvl * eco.OBJ.table.sit * 100), t: Math.round(lvl * eco.OBJ.table.tip * 100) });
      const next = cost == null ? t('obj.max') : isCnt ? t('obj.cntNext.' + (lvl + 1)) : t('obj.tableNext.' + (lvl + 1));
      body.innerHTML = `<p class="sheet-text">${now}</p><div class="obj-next"><small>${t('obj.next')}</small><b>${next}</b></div>
        <button class="buy ${cost != null && state.money >= cost ? 'can' : ''}" id="obj-up" ${cost == null ? 'disabled' : ''}><span>${cost == null ? t('obj.max') : t('obj.upgrade')}</span>${cost == null ? '' : `<b>${money(cost)}</b>`}</button>
        <button class="obj-move">${t('obj.move')}</button>`;
      api.$('sheet-buy').hidden = true;
      body.querySelector('#obj-up').addEventListener('click', (e) => {
        const ok = isCnt ? eco.upgradeCounter(state, i) : eco.upgradeTable(state, i);
        if (ok) {
          audio.play('upgrade');
          render(kind, i)(body, api);
        } else {
          audio.play('nope');
          gsap.fromTo(e.currentTarget, { x: -6 }, { x: 0, duration: 0.4, ease: 'elastic.out(1,0.2)' });
          hud.toast(t('toast.notEnough'));
        }
      });
      body.querySelector('.obj-move').addEventListener('click', () => {
        hud.closeSheet();
        setTimeout(() => world.editor.select(kind, i), 200);
      });
    };
  }
  bus.on('openObstacle', (id) => {
    const o = OBSTACLES.find((q) => q.id === id);
    if (!o) return;
    hud.openSheet({
      kind: 'obst',
      render: (body, api) => {
        const c = obstacleCost(o);
        api.$('sheet-title').textContent = t('obst.' + o.kind);
        api.$('sheet-sub').textContent = t('obst.sub');
        api.$('sheet-swatch').style.background = '#F5EEE3';
        api.$('sheet-swatch').innerHTML = `<span style="font-size:32px">${{ tree: '🌳', bush: '🌿', crates: '📦', rock: '🪨' }[o.kind]}</span>`;
        api.$('sheet-buy').hidden = true;
        body.innerHTML = `<p class="sheet-text">${t('obst.text')}</p><button class="buy ${state.money >= c ? 'can' : ''}" id="obst-go"><span>${t('obst.remove')}</span><b>${money(c)}</b></button>`;
        body.querySelector('#obst-go').addEventListener('click', (e) => {
          if (removeObstacle(state, id, eco.spend)) {
            audio.play('pop');
            hud.closeSheet();
            hud.toast(t('obst.done'));
          } else {
            audio.play('nope');
            gsap.fromTo(e.currentTarget, { x: -6 }, { x: 0, duration: 0.4, ease: 'elastic.out(1,0.2)' });
            hud.toast(t('toast.notEnough'));
          }
        });
      },
    });
  });
  bus.on('openObj', (kind, i) => hud.openSheet({ kind: 'obj', render: kind === 'table' ? renderTable(i) : render(kind, i) }));
}
