// Toonbanklijn: vitrines en kassa's op één lijn, opslag → grotere zaak, rij vanaf de kassa, niemand loopt door de toonbank.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('http://localhost:4173/?debug&reset&instant&hour=13');
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.waitForTimeout(2000);
  const R = {};
  const buy = (id) =>
    p.evaluate((id) => {
      const g = window.__game;
      const b = window.__game.root ? null : null;
      const def = g.eco.buildDef(id);
      g.state.money += def.cost + 1;
      g.eco.payBuild(g.state, id, def.cost);
      return g.eco.isBuilt(g.state, id);
    }, id);
  R.small = await p.evaluate(() => ({ x1: window.__game.F.lineX1(window.__game.state), big: window.__game.F.roomBig(window.__game.state), queue: window.__game.world.sim ? null : null }));
  // tweede vitrine: moet in de kleine zaak passen
  R.flavor2 = await buy('flavor2');
  await p.waitForTimeout(800);
  R.vit2 = await p.evaluate(() => {
    const g = window.__game;
    return g.F.checkPlace(g.state, { key: 'vit1', kind: 'vit', i: 1 }, ...g.F.vitrinePos(g.state, 1)).ok;
  });
  // vitrine van de lijn af slepen mag niet; schuiven over de lijn wel
  R.offLine = await p.evaluate(() => { const g = window.__game; return g.F.checkPlace(g.state, { key: 'vit1', kind: 'vit', i: 1 }, 1.0, 0.5, 0).why; });
  R.inStorage = await p.evaluate(() => { const g = window.__game; return g.F.checkPlace(g.state, { key: 'vit1', kind: 'vit', i: 1 }, -3.0, -1.0, 0).why; });
  await p.screenshot({ path: 'shots/line-small.png' });
  // klanten bedienen en kijken of niemand door de toonbank loopt
  const watch = async (ms) => {
    const t0 = Date.now();
    let bad = 0;
    while (Date.now() - t0 < ms) {
      bad += await p.evaluate(() => {
        const g = window.__game;
        const s = g.world.sim;
        let n = 0;
        const x1 = g.F.lineX1(g.state);
        for (const c of s.customers) {
          const q = c.p.root.position;
          if (q.z < -0.55 && q.z > -1.45 && q.x > x1 + 0.1 && q.x < 6.4) n++; // in de toonbank
          if (q.z < -1.5 && q.x > -6.6 && q.x < 6.6 && q.z > -5.6) n++; // achter de toonbank
        }
        s.customers.filter((c) => c.state === 'waiting' && !c.tapped).slice(0, 1).forEach((c) => s.tapCustomer(c));
        return n;
      });
      await p.waitForTimeout(300);
    }
    return bad;
  };
  R.badSmall = await watch(12000);
  // vergroten
  R.verbouw = await buy('verbouw');
  await p.waitForTimeout(1500);
  R.big = await p.evaluate(() => ({ x1: window.__game.F.lineX1(window.__game.state), big: window.__game.F.roomBig(window.__game.state) }));
  R.flavor3 = await buy('flavor3');
  await p.waitForTimeout(800);
  R.vit3 = await p.evaluate(() => { const g = window.__game; return g.F.checkPlace(g.state, { key: 'vit2', kind: 'vit', i: 2 }, ...g.F.vitrinePos(g.state, 2)).ok; });
  // tweede kassa via de bouwwinkel-functie
  R.cnt2 = await p.evaluate(() => {
    const g = window.__game;
    g.state.money += 999;
    g.state.counters = 2;
    g.F.setCounter(g.state, 1, ...g.F.START_CNT[1]);
    g.bus.emit('floor');
    return g.F.checkPlace(g.state, { key: 'cnt1', kind: 'cnt', i: 1 }, ...g.F.counterPos(g.state, 1)).ok;
  });
  // een tafel in het nieuwe stuk winkel
  R.tableBig = await p.evaluate(() => { const g = window.__game; return g.F.checkPlace(g.state, { key: 'table0', kind: 'table', i: 0 }, -4.0, 1.3, 0).ok; });
  R.badBig = await watch(12000);
  await p.evaluate(() => { const g = window.__game; g.world.rig.recenter(); });
  await p.waitForTimeout(1500);
  await p.screenshot({ path: 'shots/line-big.png' });
  console.log(JSON.stringify(R, null, 1));
  console.log('errors', errs);
  await b.close();
})();
