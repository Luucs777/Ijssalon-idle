// De HUD: geld, personeel-knop, vitrine-paneel, uitleg en meldingen. Gewone DOM + GSAP.
import gsap from 'gsap';
import { CONFIG } from '../config.js';
import * as eco from '../game/economy.js';
import { bus } from '../bus.js';
import { t, money } from '../i18n.js';

const ICON = {
  coin: `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="16" fill="#FFC857" stroke="#5B3A29" stroke-width="3.5"/><circle cx="20" cy="20" r="10" fill="none" stroke="#E9A13B" stroke-width="3"/><path d="M14 13a9 9 0 0 1 6-3" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".8"/></svg>`,
  soundOn: `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 12h5l7-6v20l-7-6H5z" fill="#5B3A29"/><path d="M21 11a7 7 0 0 1 0 10M24.5 7.5a12 12 0 0 1 0 17" stroke="#5B3A29" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`,
  soundOff: `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 12h5l7-6v20l-7-6H5z" fill="#5B3A29"/><path d="M21 12l7 8M28 12l-7 8" stroke="#5B3A29" stroke-width="3" stroke-linecap="round"/></svg>`,
  person: `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="14" r="7.5" fill="#F7D2B6" stroke="#5B3A29" stroke-width="3"/><path d="M12.5 12a7.5 7.5 0 0 1 15 0z" fill="#FF8FB1" stroke="#5B3A29" stroke-width="3" stroke-linejoin="round"/><path d="M7 36c0-8 6-13 13-13s13 5 13 13z" fill="#8EE3D0" stroke="#5B3A29" stroke-width="3" stroke-linejoin="round"/><rect x="15" y="25" width="10" height="11" rx="2" fill="#FFF4DC" stroke="#5B3A29" stroke-width="2.5"/></svg>`,
  close: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="#5B3A29" stroke-width="3.2" stroke-linecap="round"/></svg>`,
  arrow: `<svg viewBox="0 0 48 60" aria-hidden="true"><path d="M24 56 6 30h11V4h14v26h11z" fill="#FFF4DC" stroke="#5B3A29" stroke-width="4" stroke-linejoin="round"/></svg>`,
};

const hexCss = (c) => '#' + c.toString(16).padStart(6, '0');

export function createHud(state, audio) {
  const root = document.getElementById('hud');
  root.innerHTML = `
    <div class="top">
      <div class="money" id="money-pill"><span class="coin">${ICON.coin}</span><b id="money">${money(state.money)}</b></div>
      <button class="round-btn" id="mute" aria-label=""></button>
    </div>
    <div class="tip" id="tip" hidden><span class="tip-bolle"><i></i><i></i></span><span id="tip-text"></span></div>
    <div class="bottom">
      <button class="hire" id="hire">
        <span class="hire-ic">${ICON.person}</span>
        <span class="hire-txt"><b id="hire-title"></b><small id="hire-sub"></small></span>
        <span class="hire-price" id="hire-price"></span>
      </button>
    </div>
    <div class="stick" id="stick" hidden><span class="stick-knob" id="stick-knob"></span></div>
    <div class="pointer" id="pointer" hidden><span class="ring"></span><span class="arrow">${ICON.arrow}</span></div>
    <div class="scrim" id="scrim" hidden></div>
    <section class="sheet" id="sheet" hidden role="dialog" aria-modal="true" aria-labelledby="sheet-title">
      <button class="sheet-close" id="sheet-close" aria-label="${t('sheet.close')}">${ICON.close}</button>
      <div class="sheet-head">
        <span class="swatch" id="sheet-swatch"></span>
        <div><h2 id="sheet-title"></h2><p id="sheet-sub"></p></div>
      </div>
      <div id="sheet-body"></div>
      <button class="buy" id="sheet-buy"></button>
    </section>
    <div class="toasts" id="toasts"></div>
  `;

  const $ = (id) => document.getElementById(id);
  const moneyEl = $('money');
  const shown = { v: state.money };
  let world = null;
  let sheetId = null;
  let buyChoice = 1;

  /* ---- geld ---- */
  function renderMoney() {
    moneyEl.textContent = money(shown.v);
  }
  let refreshT = 0;
  bus.on('money', (v, delta, src) => {
    if (src === 'build') {
      // geld stroomt in een bouwplek: teller direct mee laten lopen
      gsap.killTweensOf(shown);
      shown.v = v;
      renderMoney();
    } else {
      gsap.to(shown, { v, duration: delta > 0 ? 0.6 : 0.3, ease: 'power2.out', onUpdate: renderMoney, overwrite: true });
      if (delta < 0) gsap.fromTo('#money-pill', { x: -4 }, { x: 0, duration: 0.35, ease: 'elastic.out(1,0.3)' });
    }
    const now = performance.now();
    if (now - refreshT > 120 || src !== 'build') {
      refreshT = now;
      refresh();
    }
  });

  /* ---- joystick (verschijnt waar je duim is) ---- */
  function showStick(origin, cur) {
    const el = $('stick');
    el.hidden = false;
    el.style.transform = `translate(${origin.x}px, ${origin.y}px)`;
    const dx = cur.x - origin.x,
      dy = cur.y - origin.y;
    const len = Math.hypot(dx, dy),
      k = Math.min(1, 46 / Math.max(len, 1));
    $('stick-knob').style.transform = `translate(${dx * k}px, ${dy * k}px)`;
  }
  function hideStick() {
    $('stick').hidden = true;
  }

  function flyCoins(from, n) {
    const pill = $('money-pill').querySelector('.coin').getBoundingClientRect();
    const tx = pill.left + pill.width / 2,
      ty = pill.top + pill.height / 2;
    for (let i = 0; i < n; i++) {
      const c = document.createElement('span');
      c.className = 'fly-coin';
      c.innerHTML = ICON.coin;
      root.appendChild(c);
      const sx = from.x + (Math.random() - 0.5) * 50,
        sy = from.y + (Math.random() - 0.5) * 30;
      gsap.set(c, { x: sx - 14, y: sy - 14, scale: 0.4 });
      const tl = gsap.timeline({ delay: i * 0.045, onComplete: () => c.remove() });
      tl.to(c, { scale: 1, y: sy - 60 - Math.random() * 40, duration: 0.22, ease: 'power2.out' })
        .to(c, { x: tx - 14, duration: 0.5, ease: 'power1.in' }, 0.22)
        .to(c, { y: ty - 14, duration: 0.5, ease: 'power2.in' }, 0.22)
        .to(c, { scale: 0.6, duration: 0.15 }, 0.6)
        .add(() => {
          if (i === n - 1) gsap.fromTo('#money-pill', { scale: 1.12 }, { scale: 1, duration: 0.4, ease: 'elastic.out(1,0.4)' });
        });
    }
  }

  /* ---- geluid ---- */
  function renderMute() {
    $('mute').innerHTML = state.muted ? ICON.soundOff : ICON.soundOn;
    $('mute').setAttribute('aria-label', state.muted ? t('hud.soundOff') : t('hud.soundOn'));
  }
  $('mute').addEventListener('click', () => {
    audio.setMuted(!state.muted);
    renderMute();
    if (!state.muted) audio.play('tap');
  });
  renderMute();

  /* ---- personeel ---- */
  $('hire').addEventListener('click', () => {
    const cost = eco.hireCost(state);
    if (cost == null) return;
    if (eco.hireWorker(state)) {
      audio.play('hire');
      toast(t('toast.hired'));
      gsap.fromTo('#hire', { scale: 0.9 }, { scale: 1, duration: 0.5, ease: 'elastic.out(1,0.4)' });
    } else {
      audio.play('nope');
      gsap.fromTo('#hire', { x: -8 }, { x: 0, duration: 0.4, ease: 'elastic.out(1,0.2)' });
      toast(t('toast.notEnough'));
    }
  });

  function renderHire() {
    const cost = eco.hireCost(state);
    const max = eco.maxWorkers();
    $('hire-sub').textContent = t('hud.staff', { n: state.workers, max });
    if (cost == null) {
      $('hire-title').textContent = t('hud.hireFull');
      $('hire-price').textContent = '✓';
      $('hire').disabled = true;
      $('hire').classList.remove('can');
    } else {
      $('hire-title').textContent = t('hud.hire');
      $('hire-price').textContent = money(cost);
      $('hire').disabled = false;
      $('hire').classList.toggle('can', state.money >= cost);
    }
  }

  /* ---- vitrine-paneel ---- */
  function openVitrine(id) {
    sheetId = id;
    renderSheet();
    $('sheet').hidden = false;
    $('scrim').hidden = false;
    gsap.fromTo('#sheet', { yPercent: 110 }, { yPercent: 0, duration: 0.4, ease: 'back.out(1.2)' });
    gsap.fromTo('#scrim', { opacity: 0 }, { opacity: 1, duration: 0.25 });
  }
  function closeSheet() {
    if (!sheetId) return;
    sheetId = null;
    gsap.to('#sheet', { yPercent: 110, duration: 0.25, ease: 'power2.in', onComplete: () => ($('sheet').hidden = true) });
    gsap.to('#scrim', { opacity: 0, duration: 0.25, onComplete: () => ($('scrim').hidden = true) });
  }
  $('sheet-close').addEventListener('click', closeSheet);
  $('scrim').addEventListener('click', closeSheet);

  function renderSheet() {
    if (!sheetId) return;
    const id = sheetId;
    const f = eco.flavorDef(id);
    const st = state.flavors[id];
    const name = t('flavor.' + id);
    $('sheet-swatch').style.background = hexCss(f.color);
    $('sheet-title').textContent = name;
    const buy = $('sheet-buy');
    if (!st.unlocked) {
      $('sheet-sub').textContent = t('sheet.newFlavor');
      const b = eco.buildForFlavor(id);
      const left = b ? Math.ceil(b.cost - eco.buildPaid(state, b.id)) : f.unlockCost;
      const avail = b ? eco.buildAvailable(state, b) : true;
      $('sheet-body').innerHTML = `<p class="sheet-text">${avail ? t('sheet.lockedText', { flavor: name }) : t('sheet.lockedLater')}</p>
        <div class="stats"><div><span>${t('sheet.price')}</span><b>${money(eco.priceAtLevel(id, 1))}</b></div></div>`;
      buy.innerHTML = `<span>${t('sheet.goto')}</span><b>${money(left)}</b>`;
      buy.disabled = !avail;
      buy.classList.toggle('can', avail);
      buy.dataset.action = 'goto';
      return;
    }
    const lvl = st.level;
    const max = eco.isMaxLevel(state, id);
    const n = max ? 0 : eco.upgradeAmount(state, id, buyChoice);
    const to = lvl + n;
    $('sheet-sub').textContent = t('sheet.level', { n: lvl }) + ' / ' + CONFIG.vitrine.maxLevel;
    const s1 = eco.scoopTimeAtLevel(lvl).toFixed(2).replace('.', ',');
    const s2 = eco.scoopTimeAtLevel(to).toFixed(2).replace('.', ',');
    const ms = eco.nextMilestone(lvl);
    const prevMs = [0, ...CONFIG.vitrine.milestones].filter((m) => m <= lvl).pop();
    const pct = ms ? ((lvl - prevMs) / (ms - prevMs)) * 100 : 100;
    $('sheet-body').innerHTML = `
      <div class="milestone">
        <div class="ms-bar"><i style="width:${pct.toFixed(1)}%"></i></div>
        <span>${ms ? t('sheet.milestone', { n: ms }) : t('sheet.allMilestones')}</span>
      </div>
      <div class="seg" role="group" aria-label="${t('sheet.buyAmount')}">
        ${[1, 10, 'max'].map((c) => `<button data-buy="${c}" aria-pressed="${buyChoice === c}">${c === 'max' ? 'Max' : '×' + c}</button>`).join('')}
      </div>
      <div class="stats">
        <div><span>${t('sheet.price')}</span><b>${money(eco.priceOf(state, id))}${max ? '' : ` <em>→ ${money(eco.priceAtLevel(id, to, state))}</em>`}</b></div>
        <div><span>${t('sheet.speed')}</span><b>${t('sheet.seconds', { n: s1 })}${max ? '' : ` <em>→ ${t('sheet.seconds', { n: s2 })}</em>`}</b></div>
      </div>`;
    $('sheet-body')
      .querySelectorAll('[data-buy]')
      .forEach((b) =>
        b.addEventListener('click', () => {
          buyChoice = b.dataset.buy === 'max' ? 'max' : +b.dataset.buy;
          audio.play('tap');
          renderSheet();
        }),
      );
    if (max) {
      buy.innerHTML = `<span>${t('sheet.max')}</span>`;
      buy.disabled = true;
      buy.classList.remove('can');
    } else {
      const cost = eco.upgradeCostN(state, id, n);
      buy.innerHTML = `<span>${t('sheet.upgradeN', { n })}</span><b>${money(cost)}</b>`;
      buy.disabled = false;
      buy.classList.toggle('can', state.money >= cost);
      buy.dataset.action = 'upgrade';
      buy.dataset.n = n;
    }
  }

  $('sheet-buy').addEventListener('click', () => {
    const id = sheetId;
    if (!id) return;
    const name = t('flavor.' + id);
    if ($('sheet-buy').dataset.action === 'goto') {
      const b = eco.buildForFlavor(id);
      closeSheet();
      if (b) bus.emit('gotoBuild', b.id);
      audio.play('tap');
      return;
    }
    const ok = eco.upgradeFlavor(state, id, +$('sheet-buy').dataset.n || 1);
    if (ok) {
      toast(state.flavors[id].level > 1 ? t('toast.upgraded', { flavor: name, n: state.flavors[id].level }) : t('toast.unlocked', { flavor: name }));
      gsap.fromTo('#sheet-buy', { scale: 0.92 }, { scale: 1, duration: 0.5, ease: 'elastic.out(1,0.4)' });
      renderSheet();
    } else {
      audio.play('nope');
      gsap.fromTo('#sheet-buy', { x: -8 }, { x: 0, duration: 0.4, ease: 'elastic.out(1,0.2)' });
      toast(t('toast.notEnough'));
    }
  });

  /* ---- meldingen ---- */
  function toast(msg) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    $('toasts').appendChild(el);
    gsap.fromTo(el, { y: -16, opacity: 0, scale: 0.9 }, { y: 0, opacity: 1, scale: 1, duration: 0.3, ease: 'back.out(2)' });
    gsap.to(el, { opacity: 0, y: -10, delay: 2.2, duration: 0.3, onComplete: () => el.remove() });
    while ($('toasts').children.length > 3) $('toasts').firstChild.remove();
  }

  /* ---- uitleg ---- */
  const TIP_KEYS = ['tut.serve', 'tut.collect', 'tut.build', 'tut.upgrade'];
  let tipStep = -1;
  bus.on('playerServed', () => state.tutorial === 0 && eco.setTutorial(state, 1));
  bus.on('counterCash', (_, amount, delta) => {
    if (delta < 0 && state.tutorial === 1) eco.setTutorial(state, 2);
  });
  bus.on('built', () => eco.setTutorial(state, 3));
  bus.on('upgrade', () => eco.setTutorial(state, 4));

  function tipVisibleFor(step) {
    if (step === 1) return state.counterCash.some((a) => a > 0);
    if (step === 2) return CONFIG.builds.some((b) => eco.buildAvailable(state, b)) && state.money >= 5;
    if (step === 3) return !!world?.tutorialTarget(3);
    return step < TIP_KEYS.length;
  }

  function updateTip() {
    const step = state.tutorial;
    const want = step < TIP_KEYS.length && tipVisibleFor(step) ? step : -1;
    if (want !== tipStep) {
      tipStep = want;
      if (want < 0) {
        gsap.to('#tip', { opacity: 0, y: -8, duration: 0.2, onComplete: () => ($('tip').hidden = true) });
      } else {
        $('tip-text').textContent = t(TIP_KEYS[want]);
        $('tip').hidden = false;
        gsap.fromTo('#tip', { opacity: 0, y: -8 }, { opacity: 1, y: 0, duration: 0.35, ease: 'back.out(2)' });
      }
    }
    // wijzer
    let target = null;
    if (tipStep >= 0 && world) target = world.tutorialTarget(tipStep);
    const ptr = $('pointer');
    if (target && !sheetId) {
      ptr.hidden = false;
      ptr.style.transform = `translate(${target.x}px, ${target.y}px)`;
    } else ptr.hidden = true;
  }

  function refresh() {
    renderHire();
    if (sheetId) renderSheet();
  }
  refresh();

  return {
    attachWorld(w) {
      world = w;
    },
    flyCoins,
    openVitrine,
    showStick,
    hideStick,
    toast,
    update() {
      updateTip();
    },
  };
}
