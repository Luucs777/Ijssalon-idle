// Voor/na-screenshots voor de art direction (390 px, hoge kwaliteit).
const { chromium } = require('playwright');
const TAG = process.env.TAG || 'voor';
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('http://localhost:4173/?debug&reset&nointro&hq&hour=15');
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.evaluate(() => {
    const g = window.__game, s = g.state;
    s.G.tutDone = 1;
    s.G.tips = new Proxy({}, { get: () => 1 });
    for (const id of ['board', 'tafel1', 'flavor2', 'staff', 'tafel2', 'verbouw', 'flavor3', 'tafel3']) s.buildPaid[id] = g.eco.buildDef(id).cost;
    s.G.party = { verbouw: 1, hall: 1, grandcafe: 1 };
    s.money = 12345;
    s.G.sprinkles = 42;
    s.goal = 14;
    g.bus.emit('built', 'tafel3');
    g.bus.emit('floor');
  });
  await p.waitForTimeout(6000);
  await p.screenshot({ path: `shots/art/${TAG}-1-zaak.png` });
  await p.evaluate(() => window.__game.bus.emit('openBuildShop', 'decor'));
  await p.waitForTimeout(1200);
  await p.screenshot({ path: `shots/art/${TAG}-2-bouwen.png` });
  await p.evaluate(() => window.__game.hud.closeSheet());
  await p.waitForTimeout(600);
  await p.evaluate(() => window.__game.milestones.paper('verbouw'));
  await p.waitForTimeout(1500);
  await p.screenshot({ path: `shots/art/${TAG}-3-krant.png` });
  console.log('errors', errs);
  await b.close();
})();
