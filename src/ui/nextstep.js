// Eén duidelijke "volgende stap": altijd zichtbaar wat je nu het beste kunt kopen, en wat het oplevert.
// Volgt het huidige doel als dat een aankoop is; anders de goedkoopste nuttige aankoop.
import gsap from 'gsap';
import { CONFIG } from '../config.js';
import { bus } from '../bus.js';
import { t, money } from '../i18n.js';
import * as eco from '../game/economy.js';
import * as goals from '../game/goals.js';
import { LAYOUT } from '../world/layout.js';

const IC = {
  build: `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M8 32 24 16" stroke="#8a6f5a" stroke-width="5" stroke-linecap="round"/><path d="M20 8l10 10-5 5-10-10z" fill="#3a2e28"/></svg>`,
  up: `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="16" fill="#8FB5A6"/><path d="M20 29V12M12 19l8-8 8 8" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  hire: `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="13" r="6" fill="#E6B997"/><path d="M8 35c1-9 6-13 12-13s11 4 12 13z" fill="#C4705A"/><path d="M30 8v8M26 12h8" stroke="#3a2e28" stroke-width="3" stroke-linecap="round"/></svg>`,
  menu: `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M8 17q12 14 24 0z" fill="#DFF4FF" stroke="#2F2A26" stroke-width="2.5"/><path d="M20 27v7M14 35h12" stroke="#2F2A26" stroke-width="2.5" stroke-linecap="round"/><circle cx="15" cy="15" r="5" fill="#CF7A62"/><circle cx="25" cy="15" r="5" fill="#A7BF9C"/></svg>`,
  mkt: `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M6 16h6l16-9v26l-16-9H6z" fill="#CF7A62" stroke="#2F2A26" stroke-width="2.5" stroke-linejoin="round"/></svg>`,
};

export function createNextStep({ state, hud, audio, world }) {
  const el = document.createElement('button');
  el.className = 'next';
  el.innerHTML = `<i class="next-fill"></i><span class="next-ic"></span><span class="next-txt"><small>${t('ns.label')}</small><b></b><em></em></span><span class="next-cost"></span><span class="next-x" role="button" aria-label="${t('ns.close')}">✕</span>`;
  document.getElementById('hud').appendChild(el);
  // klein knopje om de kaart weer te tonen nadat je hem hebt weggeklikt
  const reopen = document.createElement('button');
  reopen.className = 'next-reopen';
  reopen.setAttribute('aria-label', t('ns.label'));
  reopen.innerHTML = '➜';
  document.getElementById('hud').appendChild(reopen);
  state.G.settings = state.G.settings || {};
  const closed = () => !!state.G.settings.nextOff;
  function setClosed(v) {
    state.G.settings.nextOff = v;
    audio.play('tap');
    render();
  }
  reopen.addEventListener('click', () => setClosed(false));
  // omlaag vegen = wegklikken
  let sy = null;
  el.addEventListener('pointerdown', (e) => (sy = e.clientY));
  el.addEventListener('pointerup', (e) => {
    if (sy != null && e.clientY - sy > 30) {
      swiped = true;
      setClosed(true);
    }
    sy = null;
  });
  let swiped = false;
  const q = (s) => el.querySelector(s);

  const fname = (id) => t('flavor.' + id);
  const buildName = (id) => {
    const b = CONFIG.builds.find((x) => x.id === id);
    return b?.kind === 'flavor' ? t('build.flavor', { flavor: fname(b.flavor) }) : t('build.' + id);
  };
  function candidates() {
    const out = [];
    for (const b of CONFIG.builds) {
      if (!eco.buildAvailable(state, b)) continue;
      const left = b.cost - eco.buildPaid(state, b.id);
      const benefit =
        b.kind === 'table'
          ? t(LAYOUT.tables[b.table]?.inside ? 'ns.tableIn' : 'ns.table')
          : b.kind === 'flavor'
            ? t('ns.flavor', { f: fname(b.flavor) })
            : t('ns.' + b.kind);
      out.push({ key: 'build:' + b.id, kind: 'build', id: b.id, icon: 'build', title: t('ns.build', { what: buildName(b.id) }), benefit, cost: left, inside: b.pos[0] > 9, store: b.kind === 'table' ? 'table' : b.kind === 'flavor' ? 'vit' : null });
    }
    const a0 = (id) => eco.priceOf(state, id);
    for (const id of eco.unlockedFlavors(state)) {
      if (eco.isMaxLevel(state, id)) continue;
      const lvl = state.flavors[id].level;
      const a = eco.scoopTimeAtLevel(lvl).toFixed(2).replace('.', ','),
        b = eco.scoopTimeAtLevel(lvl + 1).toFixed(2).replace('.', ',');
      out.push({ key: 'up:' + id, kind: 'up', id, icon: 'up', title: t('ns.upgrade', { f: fname(id), l: lvl + 1 }), benefit: t('ns.upgradeSub', { a: a + ' s', b: b + ' s' }), cost: eco.upgradeCost(state, id) });
      if (eco.recipeReady(state, id))
        out.push({ key: 'rec:' + id, kind: 'up', id, icon: 'up', title: t('ns.recipe', { f: fname(id) }), benefit: t('ns.upgradeSub', { a: money(a0(id)), b: money(eco.priceAtRecipe(id, eco.recipeOf(state, id) + 1, state)) }), cost: eco.recipeCost(state, id) });
      if (!eco.isMaxTubs(state, id)) out.push({ key: 'tub:' + id, kind: 'up', id, icon: 'up', title: t('ns.tub', { f: fname(id) }), benefit: t('ns.tubSub'), cost: eco.tubCost(state, id) });
    }
    if (eco.canHire(state) && eco.hireCost(state) != null) out.push({ key: 'hire', kind: 'hire', icon: 'hire', title: t('ns.hire'), benefit: t('ns.hireSub'), cost: eco.hireCost(state) });
    for (const id of eco.MENU_IDS) {
      if (!eco.menuAvailable(state, id) || eco.menuLevel(state, id) > 0) continue;
      out.push({ key: 'menu:' + id, kind: 'menu', id, icon: 'menu', title: t('ns.menu', { what: t('menu.' + id) }), benefit: t('ns.menuSub', { p: money(eco.menuPrice(state, id)) }), cost: eco.menuCost(state, id) });
    }
    if (state.workers > 0)
      for (const id of ['speed', 'capacity']) {
        const c = eco.upgCost(state, id);
        if (c != null) out.push({ key: 'staff:' + id, kind: 'staff', id, icon: 'hire', title: t('ns.staff.' + id), benefit: t('ns.staffSub.' + id), cost: c });
      }
    if (eco.isBuilt(state, 'board'))
      for (const id of Object.keys(CONFIG.marketing.items)) {
        const c = eco.mktCost(state, id);
        if (c != null) out.push({ key: 'mkt:' + id, kind: 'mkt', id, icon: 'mkt', title: t(eco.mktLevel(state, id) > 0 || id === 'board' ? 'ns.mktUp' : 'ns.mkt', { what: t('mkt.' + id) }), benefit: t('ns.mktSub', { p: Math.round(CONFIG.marketing.items[id].per * 100) }), cost: c });
      }
    // reclamecampagne (alleen als doel, anders te opdringerig)
    if (eco.campaignAvailable(state, 'flyers') && eco.campaignReady(state, 'flyers') && !eco.campaignActive(state, 'flyers'))
      out.push({ key: 'camp:flyers', kind: 'camp', id: 'flyers', icon: 'mkt', title: t('ns.camp'), benefit: t('ns.campSub', { p: Math.round(CONFIG.marketing.campaigns.flyers.boost * 100) }), cost: eco.campaignCost('flyers'), goalOnly: true });
    return out;
  }
  function goalKey() {
    const g = goals.currentGoal(state);
    if (!g) return null;
    const fid = CONFIG.flavors[g.f]?.id;
    switch (g.t) {
      case 'build':
        return 'build:' + g.id;
      case 'level':
        return 'up:' + fid;
      case 'hire':
        return 'hire';
      case 'menu':
        return 'menu:' + g.id;
      case 'staffUpg':
        return 'staff:' + g.id;
      case 'mkt':
        return 'mkt:' + g.id;
      case 'stat':
        return g.key === 'campaigns' ? 'camp:flyers' : null;
    }
    return null;
  }
  let cur = null;
  function pick() {
    // loopt er een verbouwing voor het huidige doel? laat die zien
    const g = goals.currentGoal(state);
    const busy = Object.keys(state.construction || {});
    const bid = g?.t === 'build' && busy.includes(g.id) ? g.id : busy[0];
    if (bid && (g?.t === 'build' ? g.id === bid : true) && (!g || g.t === 'build' || !candidates().length)) {
      const left = eco.constructionLeft(state, bid);
      const m = Math.ceil(left / 60000);
      return { key: 'busy:' + bid, kind: 'busy', id: bid, icon: 'build', title: t('ns.busy', { what: buildName(bid) }), benefit: t('ns.busySub', { t: m >= 60 ? Math.floor(m / 60) + ' u ' + (m % 60) + ' min' : m + ' min' }), cost: 0, busy: true };
    }
    const list = candidates();
    if (!list.length) return null;
    const gk = goalKey();
    const fromGoal = gk && list.find((c) => c.key === gk);
    if (fromGoal) return { ...fromGoal, goal: true };
    // anders: goedkoopste nuttige aankoop
    const rest = list.filter((c) => !c.goalOnly).sort((a, b) => a.cost - b.cost);
    return rest[0] ?? null;
  }
  function render() {
    cur = pick();
    const off = !cur || document.getElementById('hud').classList.contains('mode-empire');
    el.hidden = off || closed();
    reopen.hidden = off || !closed();
    if (!cur) return;
    const can = state.money >= cur.cost;
    if (cur.busy) {
      el.classList.add('can');
      el.classList.remove('is-goal');
      q('.next-ic').innerHTML = IC.build;
      q('b').textContent = cur.title;
      q('em').textContent = cur.benefit;
      q('.next-cost').textContent = t('ns.faster');
      q('.next-fill').style.width = '0%';
      return;
    }
    el.classList.toggle('can', can);
    el.classList.toggle('is-goal', !!cur.goal);
    q('.next-ic').innerHTML = IC[cur.icon];
    q('b').textContent = cur.title;
    q('em').textContent = cur.benefit;
    q('.next-cost').textContent = money(cur.cost);
    q('.next-fill').style.width = Math.min(100, (state.money / Math.max(0.01, cur.cost)) * 100) + '%';
  }
  /* ---- wegwijzer: de kaart koopt niets zelf, maar laat zien wáár je het doet ---- */
  function guide(selector, tries = 25) {
    const el2 = typeof selector === 'function' ? selector() : document.querySelector(selector);
    if (!el2) {
      if (tries > 0) setTimeout(() => guide(selector, tries - 1), 80);
      return;
    }
    document.querySelectorAll('.guide').forEach((x) => x.classList.remove('guide'));
    el2.classList.add('guide');
    el2.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
    const off = () => el2.classList.remove('guide');
    el2.addEventListener('click', off, { once: true });
    setTimeout(off, 7000);
  }
  function show(c) {
    const store = c.store || (c.kind === 'build' ? 'bld' : null);
    switch (c.kind) {
      case 'build':
        bus.emit('openBuildShop', store);
        return guide(`.bs-card[data-key="${store === 'vit' ? 'vit' + (CONFIG.builds.find((b) => b.id === c.id)?.flavorIndex ?? 0) : c.id}"] [data-n]`);
      case 'up':
        hud.openVitrine(c.id);
        return guide('#sheet-buy');
      case 'hire':
        hud.openStaff();
        return guide('.sf-cands');
      case 'menu':
        hud.openMenu();
        return guide(`[data-act="menu:${c.id}"]`);
      case 'staff':
        hud.openStaff();
        return guide(`[data-act="${c.id}"]`);
      case 'mkt':
        hud.openMarketing();
        return guide(`[data-act="mkt:${c.id}"]`);
      case 'camp':
        hud.openMarketing();
        return guide(`[data-act="camp:${c.id}"]`);
    }
  }
  el.addEventListener('click', (e) => {
    if (e.target.closest('.next-x')) return setClosed(true);
    if (swiped) return (swiped = false);
    if (!cur) return;
    audio.play('tap');
    if (cur.busy) {
      hud.openConstruction(cur.id);
      return;
    }
    if (state.money < cur.cost) hud.toast(t('ns.need', { m: money(cur.cost - state.money) }));
    show(cur);
  });
  setInterval(render, 300);
  render();
  return { render };
}
