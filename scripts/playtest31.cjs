// Ingang verplaatsen: deur schuiven, klanten lopen alleen door de nieuwe deur, rij buiten volgt, decor in het pad naar opslag.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('http://localhost:4173/?debug&reset&hour=13');
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.waitForTimeout(2000);
  const R = {};
  R.range = await p.evaluate(() => window.__game.F.doorRange(window.__game.state));
  // in het editor-paneel: categorie ruimte, dan ◀ tikken
  await p.evaluate(() => window.__game.world.editor.enter());
  await p.waitForTimeout(600);
  await p.evaluate(() => document.querySelector('[data-cat="ruimte"]').click());
  await p.waitForTimeout(300);
  for (let k = 0; k < 6; k++) {
    await p.evaluate(() => document.querySelector('[data-door="-1"]').click());
    await p.waitForTimeout(150);
  }
  R.door = await p.evaluate(() => ({ x: window.__game.F.SHOP_DOOR(), saved: window.__game.state.doorX, q: window.__game.world.sim ? null : null }));
  // pot staat op 1.6,1.5 binnen: als de deur er recht voor komt gaat hij naar de opslag
  R.layout = await p.evaluate(() => window.__game.state.layout.map((q) => q.item + '@' + q.x + ',' + q.z));
  await p.evaluate(() => window.__game.world.editor.exit());
  await p.waitForTimeout(1500);
  await p.screenshot({ path: 'shots/door-moved.png' });
  // kijken of niemand door de gevel loopt buiten de deur
  const t0 = Date.now();
  let cross = 0, prev = {};
  while (Date.now() - t0 < 20000) {
    cross += await p.evaluate((prev) => {
      const g = window.__game, d = g.F.SHOP_DOOR();
      let n = 0;
      g.world.sim.customers.forEach((c, i) => {
        const q = c.p.root.position, id = c.id ?? i;
        const was = prev[id];
        if (was && (was[1] - 2) * (q.z - 2) < 0 && Math.abs(q.x - d) > 0.85 && Math.abs(q.x) < 6.6) n++;
      });
      return n;
    }, prev);
    prev = await p.evaluate(() => Object.fromEntries(window.__game.world.sim.customers.map((c, i) => [c.id ?? i, [c.p.root.position.x, c.p.root.position.z]])));
    await p.evaluate(() => { const s = window.__game.world.sim; s.customers.filter((c) => c.state === 'waiting' && !c.tapped).slice(0, 1).forEach((c) => s.tapCustomer(c)); });
    await p.waitForTimeout(250);
  }
  R.crossings = cross;
  R.served = await p.evaluate(() => window.__game.state.served);
  // ver naar links (kleine zaak): grens
  R.tooFar = await p.evaluate(() => window.__game.F.setDoor(window.__game.state, -3).why);
  // terug naar rechts
  R.back = await p.evaluate(() => window.__game.F.setDoor(window.__game.state, 5.5).ok);
  console.log(JSON.stringify(R, null, 1));
  console.log('errors', errs);
  await b.close();
})();
