// Drukte zonder blokjes: natuurlijke toeloop (hoog), 8+ klanten. Meet tijd tussen aankomsten,
// kleinste afstand tussen wachtende klanten, en niemand in de gevel.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('http://localhost:4173/?debug&reset&nointro&hq&hour=14');
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.evaluate(() => {
    const g = window.__game, w = g.world;
    g.state.G.tutDone = 1;
    g.state.G.tips = new Proxy({}, { get: () => 1 });
    w.sim.workers.length = 0; // niemand helpt: de rij groeit
    g.state.served = 5;
    g.state.firstServedAt = Date.now() - 1e6;
    w.sim.hooks.attractMult = () => 8; // veel drukte (meer voorbijgangers lopen binnen)
    window.__spawns = [];
    const sp = w.sim.spawn;
    w.sim.spawn = (...a) => { const c = sp(...a); if (c) window.__spawns.push(performance.now()); return c; };
  });
  let minQ = 9, maxN = 0, bad = 0;
  for (let k = 0; k < 90; k++) {
    await p.waitForTimeout(500);
    const r = await p.evaluate(() => {
      const g = window.__game, cs = g.world.sim.customers;
      const q = cs.filter((c) => c.state === 'queue' || c.state === 'waiting');
      let m = 9;
      for (let i = 0; i < q.length; i++) for (let j = i + 1; j < q.length; j++) m = Math.min(m, q[i].p.root.position.distanceTo(q[j].p.root.position));
      const wall = cs.filter((c) => g.F.inWall(g.state, c.p.root.position.x, c.p.root.position.z)).length;
      return { n: cs.length, m, wall };
    });
    minQ = Math.min(minQ, r.m);
    maxN = Math.max(maxN, r.n);
    bad += r.wall;
    if (r.n >= maxN && r.n >= 7) await p.screenshot({ path: 'shots/drukte-8plus.png' });
  }
  const gaps = await p.evaluate(() => window.__spawns.slice(1).map((t, i) => (t - window.__spawns[i]) / 1000));
  console.log(JSON.stringify({ maxKlanten: maxN, kleinsteAfstandInRij: +minQ.toFixed(2), kleinsteTussenpoos: gaps.length ? +Math.min(...gaps).toFixed(2) : null, aankomsten: gaps.length + 1, inMuur: bad }));
  console.log('errors', errs);
  await b.close();
})();
