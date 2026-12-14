// IJscokar voor/na: laat hem aankomen en fotografeer hem (390 px), per niveau.
const { chromium } = require('playwright');
const TAG = process.env.TAG || 'voor';
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  for (const tier of (process.env.TIERS || '0').split(',')) {
    await p.goto('http://localhost:4173/?debug&reset&nointro&hq&hour=14&season=zomer');
    await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
    await p.evaluate((tier) => {
      const g = window.__game, s = g.state;
      s.G.tutDone = 1;
      s.G.tips = new Proxy({}, { get: () => 1 });
      if (+tier >= 1) s.buildPaid.verbouw = 1e9;
      if (+tier >= 2) s.buildPaid.hall = 1e9;
      if (+tier >= 3) s.buildPaid.grandcafe = 1e9;
      g.world.specials.forceVan?.(+tier);
    }, tier);
    await p.waitForTimeout(500);
    // camera naar de straat (iets uitzoomen en naar beneden kijken)
    await p.mouse.move(195, 420);
    for (let k = 0; k < 3; k++) await p.mouse.wheel(0, 120);
    await p.mouse.move(195, 700);
    await p.mouse.down();
    await p.mouse.move(195, +tier === 3 ? 250 : 380, { steps: 8 });
    await p.mouse.up();
    await p.waitForTimeout(+tier === 3 ? 7000 : 6000);
    await p.screenshot({ path: `shots/art/kar-${TAG}-${tier}.png` });
  }
  console.log('errors', errs);
  await b.close();
})();
