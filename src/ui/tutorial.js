// Geleide eerste minuten met Fien: telkens één stap, met een wijzer naar de juiste knop of plek.
// Niets gebeurt vanzelf: de speler doet het zelf, de tutorial wijst alleen de weg.
// Volgorde: klant helpen → afrekenen → eerste aankoop (stoepbord) zelf neerzetten → vitrine verbeteren →
// een plantje kopen en neerzetten → Inrichten leren (kiezen, verslepen, opslaan) → beloning en vrij spelen.
import * as THREE from 'three';
import gsap from 'gsap';
import { CONFIG } from '../config.js';
import { bus } from '../bus.js';
import { t, money } from '../i18n.js';
import * as eco from '../game/economy.js';
import * as D from '../game/decor.js';
import { FIEN } from './intro.js';

const HAND = `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M20 6c2.2 0 4 1.8 4 4v13l1-.2V18c0-2 1.6-3.4 3.5-3.4S32 16 32 18v5.5l.8-.1c.2-1.8 1.7-3 3.4-3 1.9 0 3.3 1.5 3.3 3.4v9.7C39.5 40.6 34 46 27 46h-2.6c-4 0-7.4-2.2-9.4-5.6l-5.6-9.6c-.9-1.6-.4-3.6 1.1-4.6 1.4-.9 3.3-.6 4.4.7L16 29V10c0-2.2 1.8-4 4-4z" fill="#FFF4E3" stroke="#2F2A26" stroke-width="2.6" stroke-linejoin="round"/></svg>`;

export function createTutorial({ state, hud, audio, world, menus }) {
  const G = state.G;
  const ed = world.editor;
  const q = (s) => document.querySelector(s);
  const boardDef = () => CONFIG.builds.find((b) => b.id === 'board');
  const PLANT = 'pot';
  const topUp = (need, why) => {
    const gap = Math.ceil((need - state.money) * 100) / 100;
    if (gap > 0) {
      eco.earn(state, gap, 'tutorial');
      hud.toast(t('tut.gift', { m: money(gap), why: t('tut.why.' + why) }));
    }
  };
  const sheetOpen = (kind) => hud.sheetKind() === kind;
  const lvl0 = () => state.flavors[CONFIG.flavors[0].id]?.level || 1;
  let mark = 0; // telt gebeurtenissen per stap
  const bump = () => mark++;

  const STEPS = [
    {
      id: 'serve',
      world: () => {
        const c = world.sim.customers.find((x) => x.state === 'waiting' && !x.tapped);
        return c ? c.p.root.position.clone().setY(2.6) : null;
      },
      done: () => mark > 0,
      on: 'playerServed',
    },
    {
      id: 'cash',
      world: () => {
        const i = state.counterCash.findIndex((a) => a > 0);
        return i >= 0 ? world.cash.worldPos(i).clone().setY(1.5) : null;
      },
      done: () => mark > 0 || (state.counterCash.every((a) => a <= 0) && state.money > 0),
      on: 'counterCash',
      when: (spot, now, delta) => delta < 0,
      after: () => topUp(boardDef()?.cost ?? 0, 'board'),
    },
    { id: 'build', dom: () => menus.buttons.build, done: () => sheetOpen('buildshop') },
    {
      id: 'buyBoard',
      enter: () => bus.emit('openBuildShop', 'bld'),
      dom: () => q('.bs-card[data-key="board"] [data-n]'),
      done: () => eco.isBuilt(state, 'board') || eco.underConstruction(state, 'board'),
      reopen: () => !sheetOpen('buildshop') && !ed.active && !eco.buildPaid(state, 'board') && bus.emit('openBuildShop', 'bld'),
    },
    {
      // Joop timmert het bord in elkaar: korte wachttijd, ondertussen gewoon klanten helpen
      id: 'boardWait',
      world: () => world.construction?.pos('board')?.setY(2.4) ?? null,
      done: () => eco.isBuilt(state, 'board'),
    },
    {
      id: 'placeBoard',
      dom: () => q('.edit-top [data-et="done"]'),
      done: () => !ed.active && (state.layout || []).some((p) => p.item === 'stoepbord'),
      reopen: () => {
        if (!ed.active && !(state.layout || []).some((p) => p.item === 'stoepbord') && (G.inventory?.stoepbord || 0) > 0) {
          ed.enter();
          ed.placeNew('stoepbord');
        }
      },
    },
    {
      id: 'vitrine',
      enter: () => topUp(eco.upgradeCost(state, CONFIG.flavors[0].id), 'upgrade'),
      world: () => {
        const v = world.vitrines[0];
        const sp = v.badge ?? v.tag;
        return sp && sp.visible ? sp.getWorldPosition(new THREE.Vector3()) : v.group.position.clone().setY(1.9);
      },
      done: () => sheetOpen('vitrine') || lvl0() >= 2,
    },
    {
      id: 'upgrade',
      dom: () => q('#sheet-buy'),
      done: () => lvl0() >= 2,
      after: () => setTimeout(() => hud.closeSheet(), 600),
      reopen: () => !hud.sheetKind() && hud.openVitrine?.(CONFIG.flavors[0].id),
    },
    {
      id: 'decorShop',
      enter: () => topUp(D.decorPrice(D.decor(PLANT)).c ?? 0, 'plant'),
      dom: () => menus.buttons.build,
      done: () => sheetOpen('buildshop') || ed.active,
    },
    {
      id: 'decorBuy',
      enter: () => bus.emit('openBuildShop', 'decor'),
      dom: () => q(`.bs-card[data-key="decor${PLANT}"] [data-n]`),
      done: () => ed.active && !!ed.selection,
      reopen: () => !sheetOpen('buildshop') && !ed.active && bus.emit('openBuildShop', 'decor'),
    },
    {
      id: 'decorPlace',
      dom: () => q('.edit-top [data-et="done"]'),
      done: () => !ed.active,
      after: () => {
        G.features = G.features || {};
        G.features.edit = 1;
      },
    },
    { id: 'editOpen', dom: () => menus.buttons.edit, done: () => ed.active },
    {
      id: 'editPick',
      world: () => {
        const p = (state.layout || []).find((x) => x.item === 'bankje') || (state.layout || [])[0];
        return p ? new THREE.Vector3(p.x, 0.9, p.z) : null;
      },
      done: () => !!ed.selection,
      reopen: () => !ed.active && ed.enter(),
    },
    { id: 'editMove', done: () => mark > 0, on: 'placed', reopen: () => !ed.active && ed.enter() },
    { id: 'editSave', dom: () => q('.edit-top [data-et="done"]'), done: () => !ed.active },
  ];
  const N = STEPS.length;

  // ---- de kaart van Fien en de wijzer ----
  const card = document.createElement('div');
  card.className = 'tut-card';
  card.innerHTML = `<span class="tut-ava">${FIEN}</span><div class="tut-body"><b>${t('tut.who')} <em class="tut-n"></em></b><p class="tut-txt"></p></div><button class="tut-skip">${t('tut.skip')}</button>`;
  const hand = document.createElement('div');
  hand.className = 'tut-hand';
  hand.innerHTML = HAND;
  document.getElementById('hud').append(card, hand);

  let i = -1;
  let cur = null;
  let off = null;
  let lastDom = null;
  function go(n) {
    if (cur?.after) cur.after();
    off?.();
    off = null;
    lastDom?.classList.remove('guide');
    lastDom = null;
    i = n;
    G.tutStep = n;
    if (n >= N) return finish();
    cur = STEPS[n];
    mark = 0;
    if (cur.on) {
      const f = (...a) => (!cur.when || cur.when(...a)) && bump();
      off = bus.on(cur.on, f);
    }
    cur.enter?.();
    card.querySelector('.tut-txt').textContent = t('tut.' + cur.id);
    card.querySelector('.tut-n').textContent = `${n + 1}/${N}`;
    gsap.fromTo(card, { y: 12, opacity: 0.4 }, { y: 0, opacity: 1, duration: 0.3, ease: 'back.out(1.6)' });
  }
  function place() {
    if (!cur) return;
    // kaart niet over het paneel of de inrichtbalk heen
    const top = !!hud.sheetKind() || ed.active;
    card.classList.toggle('at-top', !!top);
    card.classList.toggle('in-edit', ed.active);
    let x = null,
      y = null;
    const el = cur.dom?.();
    if (el && el.offsetParent !== null) {
      if (el !== lastDom) {
        lastDom?.classList.remove('guide');
        el.classList.add('guide');
        lastDom = el;
      }
      const r = el.getBoundingClientRect();
      x = r.left + r.width / 2;
      y = r.top + r.height / 2;
    } else if (cur.world) {
      const p = cur.world();
      if (p && !(hud.sheetKind() && cur.id !== 'vitrine')) {
        const s = world.toScreen(p);
        x = s.x;
        y = s.y;
      }
    }
    hand.hidden = x == null || hud.sheetKind() === 'vitrine' && cur.id === 'vitrine';
    if (x != null) {
      hand.style.left = x + 'px';
      hand.style.top = y + 'px';
    }
  }
  function tick() {
    if (!cur) return;
    if (cur.done()) {
      audio.play('pop');
      go(i + 1);
      return;
    }
    cur.reopen?.();
  }
  let iv = null;
  let raf = 0;
  const loop = () => {
    place();
    raf = requestAnimationFrame(loop);
  };

  function finish() {
    cur = null;
    clearInterval(iv);
    cancelAnimationFrame(raf);
    card.remove();
    hand.remove();
    document.getElementById('hud').classList.remove('tut-on');
    G.tutDone = 1;
    // oude losse tips zijn nu overbodig
    G.tips = G.tips || {};
    for (const k of ['welcome', 'firstServe', 'guide.cash', 'guide.store', 'guide.placed', 'guide.upgrade', 'guide.goals', 'guide.decor']) G.tips[k] = 1;
    G.features = G.features || {};
    G.features.edit = 1;
    // beloning
    const bonus = Math.round(20 * CONFIG.mult * 100) / 100;
    eco.earn(state, bonus, 'tutorial');
    G.sprinkles = (G.sprinkles || 0) + 5;
    bus.emit('sprinkles', G.sprinkles);
    audio.play('upgrade');
    const ov = document.createElement('div');
    ov.className = 'tut-final';
    ov.innerHTML = `<div class="tf-conf">${Array.from({ length: 26 }, (_, k) => `<i style="left:${(k * 37) % 100}%;animation-delay:${(k % 9) * 0.08}s;background:${['#E98C8C', '#8FB5A6', '#FFC857', '#C9B6D8'][k % 4]}"></i>`).join('')}</div>
      <div class="tf-box"><span class="tf-ava">${FIEN}</span><h2>${t('tut.finalTitle')}</h2><p>${t('tut.finalText')}</p>
      <div class="tf-rew"><span>+ ${money(bonus)}</span><span>+ 5 ✦</span></div>
      <p class="tf-goal">${t('tut.finalGoal')}</p><button class="tf-go">${t('tut.finalGo')}</button></div>`;
    document.body.appendChild(ov);
    gsap.fromTo(ov.querySelector('.tf-box'), { scale: 0.7, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.5, ease: 'back.out(1.8)' });
    ov.querySelector('.tf-go').addEventListener('click', () => {
      audio.play('tap');
      gsap.to(ov, { opacity: 0, duration: 0.25, onComplete: () => ov.remove() });
      const goal = document.querySelector('.goal');
      if (goal) gsap.fromTo(goal, { scale: 1.08 }, { scale: 1, duration: 0.8, ease: 'elastic.out(1,0.4)' });
      bus.emit('tutorialDone');
    });
  }

  card.querySelector('.tut-skip').addEventListener('click', () => {
    audio.play('tap');
    if (!confirm(t('tut.skipAsk'))) return;
    off?.();
    lastDom?.classList.remove('guide');
    finish();
  });

  /** Starten (of verdergaan waar je was). */
  function start() {
    document.getElementById('hud').classList.add('tut-on');
    go(Math.min(N - 1, G.tutStep || 0));
    iv = setInterval(tick, 200);
    loop();
  }
  return { start, get step() { return i; }, get id() { return cur?.id; } };
}

/** Moet deze speler de tutorial krijgen? (nieuwe zaak, nog niet gedaan) */
export function wantsTutorial(state, params) {
  if (state.G.tutDone) return false;
  if (params.has('debug') && !params.has('tut')) return false;
  return (state.G.tutStep || 0) > 0 || (state.served || 0) < 3;
}
