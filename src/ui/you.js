// "Jij": tik op je eigen poppetje. Kleine upgrades (geld) en aankleden (sprinkels voor extra's).
import gsap from 'gsap';
import { bus } from '../bus.js';
import { t, money } from '../i18n.js';
import * as eco from '../game/economy.js';
import { avatarEditor } from './startscreen.js';

const IC = {
  walk: '👟',
  scoop: '🍦',
  tip: '💛',
  streak: '⚡',
};

export function createYou({ state, hud, audio }) {
  let editor = null;
  function render(body, api) {
    editor?.dispose();
    editor = null;
    api.$('sheet-title').textContent = t('you.title');
    api.$('sheet-sub').textContent = t('you.sub');
    api.$('sheet-swatch').style.background = '#F5EEE3';
    api.$('sheet-swatch').innerHTML = '<span style="font-size:34px">🙂</span>';
    api.$('sheet-buy').hidden = true;
    const rows = Object.keys(eco.OWNER_UPG)
      .map((id) => {
        const l = eco.ownerLvl(state, id);
        const c = eco.ownerUpgCost(state, id);
        const u = eco.OWNER_UPG[id];
        const val = id === 'streak' ? t('you.streakVal', { n: 3 + l }) : '+' + Math.round(l * u.per * 100) + '%';
        return `<div class="row"><span class="row-ic you-ic">${IC[id]}</span><span class="row-txt"><b>${t('you.' + id)} <small class="lvl">${l}/${u.max}</small></b><small>${t('you.' + id + '.sub')} · ${val}</small></span>${
          c == null ? `<span class="row-done">${t('job.max')}</span>` : `<button class="row-buy ${state.money >= c ? 'can' : ''}" data-up="${id}">${money(c)}</button>`
        }</div>`;
      })
      .join('');
    body.innerHTML = `<p class="sheet-text">${t('you.text')}</p><div class="rows">${rows}</div>
      <button class="buy can you-dress">${t('you.dress')}</button>`;
    body.querySelectorAll('[data-up]').forEach((b) =>
      b.addEventListener('click', () => {
        if (eco.buyOwnerUpg(state, b.dataset.up)) {
          audio.play('upgrade');
          render(body, api);
        } else {
          audio.play('nope');
          gsap.fromTo(b, { x: -6 }, { x: 0, duration: 0.4, ease: 'elastic.out(1,0.2)' });
          hud.toast(t('toast.notEnough'));
        }
      }),
    );
    body.querySelector('.you-dress').addEventListener('click', () => {
      body.innerHTML = `<div id="you-av"></div><button class="buy can you-done">${t('edit.done')}</button>`;
      editor = avatarEditor(body.querySelector('#you-av'), state.G, { onChange: (r) => r === 'need' && hud.toast(t('av.need')) });
      body.querySelector('.you-done').addEventListener('click', () => {
        editor?.dispose();
        editor = null;
        bus.emit('avatar');
        render(body, api);
      });
    });
  }
  bus.on('openYou', () => hud.openSheet({ kind: 'you', render }));
}
