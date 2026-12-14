// Langetermijnsimulatie: een speler die een maand lang 3-5 korte sessies per dag speelt.
// De klok in de pagina wordt vooruitgezet tussen sessies (offline-opbrengst, bouwklussen lopen door).
// Gebruik: DAYS=30 SESS=4 MIN=6 node scripts/longsim.cjs
const { chromium } = require('playwright');
const DAYS = +(process.env.DAYS || 30);
const SESS = +(process.env.SESS || 4);
const MIN = +(process.env.MIN || 6);
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 })).newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  // nep-klok: Date loopt met de simulatie mee
  await p.addInitScript(() => {
    const RD = Date;
    let off = 0;
    class FD extends RD {
      constructor(...a) {
        if (a.length === 0) super(RD.now() + off);
        else super(...a);
      }
      static now() {
        return RD.now() + off;
      }
    }
    window.Date = FD;
    window.__adv = (ms) => (off += ms);
  });
  await p.goto('http://localhost:4173/?debug&reset&hour=13');
  await p.waitForFunction(() => window.__game && window.__game.goals, null, { timeout: 60000 });
  await p.waitForTimeout(1500);
  await p.evaluate(() => {
    const g = window.__game;
    window.__bot = { idleMin: 0, family: 0, bought: [], src: {}, lastSales: 0 };
    g.bus.on('money', (m, a, src) => a > 0 && (window.__bot.src[src || '?'] = (window.__bot.src[src || '?'] || 0) + a));
    g.state.G.tutDone = 1;
    window.__builds = g.eco.buildDefs ? g.eco.buildDefs() : [];
    window.__menu = g.eco.MENU_IDS || [];
  });

  // één minuut actief spelen
  const playMinute = () =>
    p.evaluate(() => {
      const g = window.__game, s = g.state, w = g.world, eco = g.eco, B = window.__bot;
      let did = false;
      const earned0 = s.earned;
      for (let sec = 0; sec < 60; sec++) {
        for (let k = 0; k < 10; k++) w.step(0.1);
        window.__adv(1000);
        if (sec % 5 === 0) eco.tickConstruction(s), g.long.tickLong(s);
        const c = w.sim.customers.find((q) => q.state === 'waiting' && !q.tapped);
        if (c) w.sim.tapCustomer(c);
        s.counterCash.forEach((a, i) => a > 0 && eco.collectCounterCash(s, i));
        if (sec % 3 === 0) { const ti = s.dirty.findIndex(Boolean); if (ti >= 0) w.sim.cleanTable(ti); }
        while (g.goals.goalDone(s)) g.goals.claimGoal(s);
        const goal = g.goals.currentGoal(s);
        const buy = (tag) => (B.bought.push(tag), (did = true));
        const tryBuild = (id) => {
          const d = eco.buildDef(id);
          if (!d || eco.isBuilt(s, id) || !eco.buildAvailable(s, d)) return false;
          const left = d.cost - eco.buildPaid(s, id);
          if (s.money < left || !eco.crewFree(s)) return false;
          eco.payBuild(s, id, left);
          return buy(id);
        };
        const upFlavor = (id) => {
          if (!s.flavors[id]?.unlocked || eco.isMaxLevel(s, id)) return false;
          if (eco.gatePending(s, id)) {
            if (s.money >= eco.gateCost(s, id) && eco.startVitGate(s, id) === true) return buy('gate:' + id);
            return false;
          }
          if (s.money >= eco.upgradeCost(s, id) && eco.upgradeFlavor(s, id)) return (did = true);
          return false;
        };
        const fl = Object.keys(s.flavors);
        if (goal) {
          if (goal.t === 'build') {
            // eerst wat ervoor nodig is
            let id = goal.id;
            for (let k = 0; k < 8; k++) {
              const d = eco.buildDef(id);
              if (d?.after && !eco.isBuilt(s, d.after)) id = d.after;
              else break;
            }
            tryBuild(id);
          }
          if (goal.t === 'level' || goal.t === 'sell') upFlavor(fl[goal.f ?? 0]);
          if (goal.t === 'stat' && goal.key === 'placed') eco.stat(s, 'placed');
          if (goal.t === 'crea') {
            const base = fl.find((id) => s.flavors[id].unlocked);
            const mixes = g.crea.MIXINS, tops = g.crea.TOPPINGS;
            const n = Object.keys(s.G.creations || {}).length;
            if (s.money > g.crea.createCost() * 2 && g.crea.create(s, base, mixes[n % mixes.length].id, tops[(n * 2) % tops.length].id)) buy('crea');
          }
          if (goal.t === 'counters' && eco.isBuilt(s, 'verbouw') && s.money > 40 * (window.CONFIG_MULT || 1) && g.F.counterCount(s) < 2) {
            s.counters = 2;
            g.F.setCounter(s, 1, ...g.F.START_CNT[1]);
            buy('counter');
          }
          if (goal.t === 'hire') {
            if (!eco.isBuilt(s, 'staff')) tryBuild('staff');
            else if (g.staff.hireCandidate(s, 0)) buy('hire');
          }
          if (goal.t === 'stat' && goal.key === 'campaigns') try { eco.startCampaign(s, 'flyers') && buy('campaign'); } catch (e) {}
          if (goal.t === 'staffUpg') try { eco.buyStaffUpgrade(s, goal.id) && buy('staffUpg'); } catch (e) {}
          if (goal.t === 'mkt') try { eco.buyMarketing(s, goal.id) && buy('mkt'); } catch (e) {}
          if (goal.t === 'menu') try { eco.buyMenu(s, goal.id) && buy('menu'); } catch (e) {}
          if (goal.t === 'manager') try { eco.upgradeManager(s) && buy('manager'); } catch (e) {}
          if (goal.t === 'terrace') {
            for (const id of Object.keys(g.terrace.TERRACE)) if (g.terrace.buyTerrace(s, id)) { buy('terras:' + id); break; }
          }
        }
        // vrij rondkijken in Bouwen: koop wat er is als het ruim betaalbaar is
        for (const d of window.__builds) if (eco.buildAvailable(s, d) && s.money > (d.cost - eco.buildPaid(s, d.id)) * 2 && tryBuild(d.id)) break;
        for (const id of window.__menu) try { if (s.money > 1000 && eco.buyMenu(s, id)) buy('menu:' + id); } catch (e) {}
        // sparen voor het bouwdoel dat bovenaan staat (zoals een gewone speler)
        const saving = goal && goal.t === 'build' && eco.buildDef(goal.id) && !eco.isBuilt(s, goal.id) && s.money < eco.buildDef(goal.id).cost;
        // overschot: vitrines verbeteren, eerst de goedkoopste
        const cheap = fl.filter((id) => s.flavors[id].unlocked && !eco.isMaxLevel(s, id)).sort((a, b2) => eco.upgradeCost(s, a) - eco.upgradeCost(s, b2));
        if (!saving) for (const id of cheap) if (s.money > (eco.gatePending(s, id) ? eco.gateCost(s, id) : eco.upgradeCost(s, id)) * 2) upFlavor(id);
        // familiehulp: één keer per dag op de langste klus
        const jobs = g.crew.runningJobs(s).sort((a, b2) => b2.until - a.until);
        if (jobs.length && g.crew.familyReady(s.G) && g.crew.jobLeft(s, jobs[0].key) > 20 * 60e3) {
          g.crew.useFamily(s, jobs[0].key);
          B.family++;
        }
      }
      if (!did) B.idleMin++;
      return { earned: s.earned - earned0 };
    });

  const T = [];
  const startHours = { 3: [8, 13, 19], 4: [8, 12.5, 18, 21.5], 5: [7.5, 10.5, 13, 18, 21.5] }[SESS] || [8, 13, 19];
  let clock = 13; // uur van de dag in de simulatie
  for (let day = 1; day <= DAYS; day++) {
    for (let si = 0; si < SESS; si++) {
      // wachttijd tot de sessie (offline)
      const target = startHours[si] + (day === 1 && si === 0 ? 0 : 0);
      let gapH = (target - clock + 24) % 24;
      if (day === 1 && si === 0) gapH = 0;
      if (gapH > 0) {
        await p.evaluate((gapMs) => {
          const g = window.__game, s = g.state, eco = g.eco;
          window.__adv(gapMs);
          eco.tickConstruction(s);
          g.long.tickLong(s);
          const off = eco.offlineEarnings(s, gapMs / 1000);
          if (off.amount > 0) eco.earn(s, off.amount, 'offline');
          window.__bot.lastOff = off.amount;
        }, gapH * 3600e3);
      }
      clock = target;
      let earned = 0;
      for (let m = 0; m < MIN; m++) {
        const e = (await playMinute()).earned;
        earned += e;
        if (process.env.DEBUG) console.log('  min', day, si, m, Math.round(e), await p.evaluate(() => { const s = window.__game.state; return JSON.stringify({ m: Math.round(s.money), lv: Object.values(s.flavors).map((v) => v.level).join('/'), sv: s.served, g: s.goal, price: Object.keys(s.flavors).map((id) => window.__game.eco.priceOf(s, id)).join('/') }); }));
      }
      clock += MIN / 60;
      // gemeten inkomsten per seconde (voor offline), en voor vertrek een lange klus starten
      await p.evaluate((rate) => {
        const g = window.__game, s = g.state;
        s.incomeRate = rate;
        for (const l of g.long.LONG) if (g.long.canStart(s, l.id) && s.money > g.long.longCost(s, l.id) * 1.5 && g.long.startLong(s, l.id, g.eco.spend)) window.__bot.bought.push('long:' + l.id);
      }, await p.evaluate(() => { const B = window.__bot, v = (B.src['?'] || 0) + (B.src.tip || 0) + (B.src.menu || 0) - (B.lastSales || 0); B.lastSales += v; return v; }) / (MIN * 60));
    }
    const r = await p.evaluate(() => {
      const g = window.__game, s = g.state, B = window.__bot;
      const goal = g.goals.currentGoal(s);
      const out = {
        goal: s.goal,
        what: goal ? goal.t + ':' + (goal.id || goal.key || goal.f || '') + ' ' + (goal.n || '') : 'klaar',
        money: Math.round(s.money),
        earned: Math.round(s.earned),
        served: s.served,
        lv: Object.entries(s.flavors).filter(([, v]) => v.unlocked).map(([k, v]) => v.level).join('/'),
        built: g.eco.buildDef ? Object.keys(s.buildPaid).filter((id) => g.eco.isBuilt(s, id)).length : 0,
        jobs: Object.keys(s.construction || {}).length,
        idle: B.idleMin,
        fam: B.family,
        off: Math.round(B.lastOff || 0),
        bought: B.bought.filter((x) => !x.startsWith('gate')).slice(-6).join(','),
        gates: B.bought.filter((x) => x.startsWith('gate')).length,
        src: Object.fromEntries(Object.entries(B.src).map(([k, v]) => [k, Math.round(v)])),
        price: Object.keys(s.flavors).filter((id) => s.flavors[id].unlocked).map((id) => g.eco.priceOf(s, id)).join('/'),
        pm: +g.eco.priceMult(s).toFixed(2),
      };
      B.idleMin = 0;
      B.bought = [];
      B.src = {};
      B.lastSales = 0;
      return out;
    });
    T.push({ day, ...r });
    console.log(day, JSON.stringify(r));
  }
  console.log('errors', errs.slice(0, 5));
  await b.close();
})();
