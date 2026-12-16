// Smakenatelier: eigen smaken bedenken (basis + mix-in + topping), je verzameling, en de recepten (oude lab).
import gsap from 'gsap';
import { t, money } from '../i18n.js';
import * as eco from '../game/economy.js';
import * as CR from '../game/creations.js';

export function createAtelier({ state, hud, audio, menus }) {
  let tab = 'make';
  const pick = { base: null, mix: CR.MIXINS[0].id, top: CR.TOPPINGS[0].id };
  const hex = (n) => '#' + n.toString(16).padStart(6, '0');
  const cone = (base, mix, top, stars) => {
    const bc = hex(eco.flavorDef(base)?.color ?? 0xfff1c9);
    const mc = CR.MIXINS.find((m) => m.id === mix)?.color;
    const tc = CR.TOPPINGS.find((m) => m.id === top)?.color;
    return `<svg viewBox="0 0 80 100" class="cr-cone" aria-hidden="true"><path d="M24 50 L40 96 L56 50 Z" fill="#E9A955" stroke="#2F2A26" stroke-width="3" stroke-linejoin="round"/><circle cx="40" cy="42" r="20" fill="${bc}" stroke="#2F2A26" stroke-width="3"/>
      <circle cx="32" cy="40" r="3.5" fill="${mc}"/><circle cx="45" cy="36" r="3.5" fill="${mc}"/><circle cx="40" cy="48" r="3.5" fill="${mc}"/><circle cx="49" cy="46" r="3" fill="${mc}"/>
      <ellipse cx="40" cy="24" rx="15" ry="8" fill="${tc}" stroke="#2F2A26" stroke-width="3"/></svg>${stars ? `<span class="cr-stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</span>` : ''}`;
  };
  function render(body, api) {
    api.$('sheet-title').textContent = t('cr.title');
    api.$('sheet-sub').textContent = t('cr.sub', { n: Object.keys(state.G.creations || {}).length });
    api.$('sheet-swatch').style.background = '#FFF1C9';
    api.$('sheet-swatch').innerHTML = cone(eco.unlockedFlavors(state)[0], 'kers', 'slagroom');
    api.$('sheet-buy').hidden = true;
    const tabs = ['make', 'mine', 'recipes'].map((k) => `<button class="bs-tab ${k === tab ? 'on' : ''}" data-tab="${k}">${t('cr.tab.' + k)}</button>`).join('');
    let html = '';
    if (tab === 'make') {
      const bases = eco.unlockedFlavors(state);
      if (!pick.base || !bases.includes(pick.base)) pick.base = bases[0];
      const chips = (list, key, label) =>
        `<div class="st-label">${label}</div><div class="cr-chips">${list
          .map((x) => {
            const id = typeof x === 'string' ? x : x.id;
            const col = typeof x === 'string' ? hex(eco.flavorDef(x).color) : x.color;
            return `<button class="cr-chip ${pick[key] === id ? 'on' : ''}" data-k="${key}" data-v="${id}"><i style="background:${col}"></i>${t((key === 'base' ? 'flavor.' : key === 'mix' ? 'mix.' : 'top.') + id)}</button>`;
          })
          .join('')}</div>`;
      const known = state.G.creations?.[CR.creationKey(pick.base, pick.mix, pick.top)];
      html = `<div class="cr-make"><div class="cr-prev">${cone(pick.base, pick.mix, pick.top, known?.stars)}<b>${CR.nameOf(pick.base, pick.mix, pick.top, t)}</b><small>${known ? t('cr.known', { p: Math.round((CR.priceMult(known.stars) - 1) * 100) }) : t('cr.unknown')}</small></div>
        ${chips(bases, 'base', t('cr.base'))}${chips(CR.mixinsFor(state.G), 'mix', t('cr.mix') + (CR.oddUnlocked(state.G) ? '' : ' · ' + t('cr.oddLocked', { n: CR.ODD_UNLOCK })))}${chips(CR.TOPPINGS, 'top', t('cr.top'))}
        ${known ? '' : `<button class="buy can" id="cr-go"><span>${t('cr.make')}</span><b>${money(CR.createCost())}</b></button>`}
        <p class="sheet-text small">${t('cr.hint')}</p></div>`;
    } else if (tab === 'mine') {
      const list = Object.entries(state.G.creations || {}).sort((a, b) => b[1].stars - a[1].stars);
      const menu = CR.onMenu(state);
      html = list.length
        ? `<p class="sheet-text small">${t('cr.menuText', { n: menu.length, max: CR.MENU_MAX })}</p><div class="cr-list">${list
            .map(([k, c]) => {
              const on = (state.creationMenu || []).includes(k);
              const avail = !!state.flavors[c.base]?.unlocked;
              return `<div class="cr-item ${on ? 'on' : ''}">${cone(c.base, c.mix, c.top, c.stars)}<span><b>${CR.nameOf(c.base, c.mix, c.top, t)}</b><small>+${Math.round((CR.priceMult(c.stars) - 1) * 100)}% · ${t('cr.sold', { n: c.sold || 0 })}</small></span>${
                avail ? `<button class="row-buy ${on ? '' : 'can'}" data-menu="${k}">${on ? t('cr.off') : t('cr.on')}</button>` : `<span class="bs-lock">🔒</span>`
              }</div>`;
            })
            .join('')}</div>`
        : `<p class="sheet-text">${t('cr.none')}</p>`;
    }
    body.innerHTML = `<div class="bs-tabs">${tabs}</div>${html}`;
    body.querySelectorAll('[data-tab]').forEach((b) =>
      b.addEventListener('click', () => {
        if (b.dataset.tab === 'recipes') return menus.openLab();
        tab = b.dataset.tab;
        audio.play('tap');
        render(body, api);
      }),
    );
    body.querySelectorAll('[data-k]').forEach((b) =>
      b.addEventListener('click', () => {
        pick[b.dataset.k] = b.dataset.v;
        audio.play('tap');
        render(body, api);
      }),
    );
    body.querySelector('#cr-go')?.addEventListener('click', (e) => {
      const r = CR.create(state, pick.base, pick.mix, pick.top);
      if (!r) {
        audio.play('nope');
        gsap.fromTo(e.currentTarget, { x: -6 }, { x: 0, duration: 0.4, ease: 'elastic.out(1,0.2)' });
        return hud.toast(t('toast.notEnough'));
      }
      audio.play(r.stars === 3 ? 'cash' : 'upgrade');
      const secret = CR.SECRET[`${pick.mix}:${pick.top}`];
      const odd = CR.MIXINS.find((m) => m.id === pick.mix)?.odd;
      hud.toast(r.isNew && secret ? t('cr.secret') : odd && r.stars === 1 ? t('cr.oddMeh') : t('cr.made' + r.stars));
      if (r.isNew && secret) {
        // over-de-top: confetti uit het paneel en een applaus
        audio.play('clap');
        const prev = body.querySelector('.cr-prev');
        prev?.animate?.([{ transform: 'scale(1)' }, { transform: 'scale(1.18) rotate(-4deg)' }, { transform: 'scale(1)' }], { duration: 700, easing: 'cubic-bezier(.3,1.6,.5,1)' });
      }
      // automatisch op de kaart als er plek is
      if ((state.creationMenu || []).length < CR.MENU_MAX) CR.toggleMenu(state, r.key);
      render(body, api);
      gsap.fromTo(body.querySelector('.cr-prev svg'), { scale: 0.6, rotate: -15 }, { scale: 1, rotate: 0, duration: 0.6, ease: 'back.out(2.5)' });
    });
    body.querySelectorAll('[data-menu]').forEach((b) =>
      b.addEventListener('click', () => {
        if (!CR.toggleMenu(state, b.dataset.menu)) hud.toast(t('cr.full'));
        audio.play('tap');
        render(body, api);
      }),
    );
  }
  const open = () => hud.openSheet({ kind: 'atelier', render });
  // de lab-knop opent nu het atelier (recepten zitten erin als tabblad)
  const old = menus.buttons.lab;
  if (old) {
    const btn = old.cloneNode(true);
    btn.setAttribute('aria-label', t('cr.title'));
    old.replaceWith(btn);
    menus.buttons.lab = btn;
    btn.addEventListener('click', () => {
      audio.play('tap');
      open();
    });
  }
  return { open };
}
