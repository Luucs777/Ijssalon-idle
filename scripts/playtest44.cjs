// Wachtrij-bug: 10 klanten tegelijk. Staat er iemand in of door de gevel/muren? (390 px, normale camera)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('http://localhost:4173/?debug&reset&nointro&hq&hour=14' + (process.env.Q || ''));
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.waitForTimeout(2000);
  await p.evaluate(() => {
    const g = window.__game;
    g.state.G.tutDone = 1;
    g.state.G.tips = new Proxy({}, { get: () => 1 });
    // niemand helpt: de rij groeit
    g.world.sim.workers.length = 0;
    for (let i = 0; i < 10; i++) g.world.sim.spawn(true);
  });
  const bad = [];
  for (let k = 0; k < 30; k++) {
    await p.waitForTimeout(500);
    const r = await p.evaluate(() => {
      const g = window.__game, S = g.F.SHOPDEF || {};
      const out = [];
      for (const c of g.world.sim.customers) {
        const { x, z } = c.p.root.position;
        // gevel z2, zijmuren x1/x2; deur heeft een opening
        const nearFront = Math.abs(z - 2.0) < 0.3 && Math.abs(x - (g.state.doorX ?? 5.5)) > 0.75 && x > -6.8 && x < 6.8;
        const inSide = (Math.abs(x - 6.6) < 0.25 || Math.abs(x + 6.6) < 0.25) && z > -5.6 && z < 2.0;
        if (nearFront || inSide) out.push(c.state + '@' + x.toFixed(2) + ',' + z.toFixed(2) + ' path:' + (c.p.path || []).map((v) => v.x.toFixed(1) + ',' + v.z.toFixed(1)).join(' ') + ' g' + ((c.p._ghost || 0) > 0 ? 1 : 0));
      }
      return { out, n: g.world.sim.customers.length, q: g.world.sim.customers.map((c) => c.state).join(',') };
    });
    if (r.out.length) bad.push(...r.out);
    if (k === 20) await p.screenshot({ path: 'shots/queue-10.png' });
  }
  console.log(JSON.stringify({ bad: [...new Set(bad)].slice(0, 20) }));
  console.log('errors', errs);
  await b.close();
})();
