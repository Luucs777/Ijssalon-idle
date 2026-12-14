// Balans eerste 30 minuten: actieve speler (1 tik per seconde) die koopt wat het doel vraagt.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 })).newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('http://localhost:4173/?debug&reset&instant&hour=13');
  await p.waitForFunction(() => window.__game && window.__game.goals, null, { timeout: 60000 });
  await p.waitForTimeout(1500);
  const log = [];
  for (let minute = 1; minute <= +(process.env.MINS || 30); minute++) {
    const r = await p.evaluate(() => {
      const g = window.__game, s = g.state, w = g.world, eco = g.eco;
      const bought = [];
      for (let sec = 0; sec < 60; sec++) {
        for (let k = 0; k < 20; k++) w.step(0.05);
        const c = w.sim.customers.find((q) => q.state === 'waiting' && !q.tapped);
        if (c) w.sim.tapCustomer(c);
        s.counterCash.forEach((a, i) => a > 0 && eco.collectCounterCash(s, i));
        if (g.goals.goalDone(s)) g.goals.claimGoal(s);
        const goal = g.goals.currentGoal(s);
        if (!goal) continue;
        const tryBuild = (id) => {
          const d = eco.buildDef(id);
          if (!d || eco.isBuilt(s, id) || !eco.buildAvailable(s, d)) return false;
          const left = d.cost - eco.buildPaid(s, id);
          if (s.money < left) return false;
          eco.payBuild(s, id, left);
          bought.push(id);
          return true;
        };
        if (goal.t === 'build') tryBuild(goal.id) || (goal.id === 'flavor3' && tryBuild('verbouw'));
        if (goal.t === 'level' || goal.t === 'sell') {
          const id = g.state && Object.keys(s.flavors)[goal.f ?? 0];
          if (id && s.flavors[id]?.unlocked && s.money >= eco.upgradeCost(s, id)) eco.upgradeFlavor(s, id);
        }
        if (goal.t === 'stat' && goal.key === 'placed') eco.stat(s, 'placed');
        if (goal.t === 'counters' && eco.isBuilt(s, 'verbouw') && s.money > 40) { s.counters = 2; g.F.setCounter(s, 1, ...g.F.START_CNT[1]); }
        if (goal.t === 'hire') { if (!eco.isBuilt(s, 'staff')) tryBuild('staff'); else if (g.staff.hireCandidate(s, 0)) bought.push('hire'); }
        if (goal.t === 'stat' && goal.key === 'campaigns') { try { if (eco.startCampaign(s, 'flyers')) bought.push('campaign'); } catch (e) {} }
        if (goal.t === 'staffUpg') { try { if (eco.buyStaffUpgrade(s, goal.id)) bought.push('staffUpg'); } catch (e) {} }
        // overschot: vitrines verbeteren (zoals een gewone speler doet)
        for (const id of Object.keys(s.flavors)) if (s.flavors[id]?.unlocked && !eco.isMaxLevel(s, id) && s.money > eco.upgradeCost(s, id) * 2.5) { eco.upgradeFlavor(s, id); bought.push('up'); }
        if (goal.t === 'mkt') { try { if (eco.buyMarketing(s, goal.id)) bought.push('mkt'); } catch (e) {} }
      }
      const goal = g.goals.currentGoal(s);
      return { goal: s.goal, what: goal ? goal.t + ':' + (goal.id || goal.key || goal.f || '') + ' ' + (goal.n || '') : 'klaar', money: Math.round(s.money), earned: Math.round(s.earned), served: s.served, bought };
    });
    log.push({ min: minute, ...r });
    if (log.length > 2 && log[log.length - 3].served === r.served) break;
  }
  const dump = await p.evaluate(() => {
    const g = window.__game, s = g.state, w = g.world;
    return {
      cust: w.sim.customers.map((c) => c.state + (c.spot != null ? '@' + c.spot : '') + (c.claimedBy ? '*' : '') + '[' + c.p.root.position.x.toFixed(1) + ',' + c.p.root.position.z.toFixed(1) + (c.p.path?.length ? ' p' + c.p.path.length : '') + ']').join(' '),
      ownerPos: w.sim.owner.p.root.position.toArray().map((v) => +v.toFixed(2)), ownerPath: w.sim.owner.p.path?.length,
      workersPos: w.sim.workers.map((x) => x.p.root.position.toArray().map((v) => +v.toFixed(1)).join(',') + ' path' + (x.p.path?.length || 0)),
      workers: w.sim.workers.map((x) => x.state + ':' + w.sim.roleOf(x) + (x.task ? '>' + x.task.state : '')).join(' '),
      owner: w.sim.owner.state + (w.sim.owner.task ? '>' + w.sim.owner.task.state : ''),
      ownerDetail: (() => { const o = w.sim.owner; const c = w.sim.customers.find((q) => q.state === 'waiting'); return { tasks: o.tasks?.length, queue: o.queue?.length, wait: !!o.wait, holding: !!o.p.holding, stack: o.stack ?? null, cl: c ? (c.claimedBy === o ? 'owner' : c.claimedBy ? 'other:' + (c.claimedBy.role || c.claimedBy.state) : 'none') : null, ready: !!c?.ready, tapped: c?.tapped, flavor: c?.flavor, need: c?.need, manual: o.manual, boost: o.boostUntil }; })(),
      counters: s.counters, spots: g.F.counterCount(s), dirty: s.dirty.filter(Boolean).length, flavors: Object.entries(s.flavors).map(([k, v]) => k + v.unlocked).join(','),
      staffRoles: JSON.stringify(s.staff),
    };
  });
  console.log(JSON.stringify(dump, null, 1));
  for (const l of log) console.log(l.min, 'doel', l.goal, l.what.padEnd(20), '€', l.money, 'verdiend', l.earned, 'klanten', l.served, l.bought.join(','));
  console.log('errors', errs);
  await b.close();
})();
