// Tik op een toonbank of tafel: upgradepaneel. Het object verandert zichtbaar per niveau.
import gsap from 'gsap';
import { bus } from '../bus.js';
import { t, money } from '../i18n.js';
import * as eco from '../game/economy.js';

export function createObjects({ state, hud, audio, world }) {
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
  bus.on('openObj', (kind, i) => hud.openSheet({ kind: 'obj', render: render(kind, i) }));
}
