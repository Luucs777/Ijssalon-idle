// Krant als offline-rapport en het dagkistje.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('http://localhost:4173/?debug&reset&hour=13');
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.waitForTimeout(1500);
  const R = {};
  // dagkistje: alle opdrachten ophalen
  await p.evaluate(() => {
    const g = window.__game;
    const d = g.state.G.daily;
    d.tasks.forEach((tk) => (tk.claimed = true));
  });
  await p.evaluate(() => [...document.querySelectorAll('#nav button')].find((x) => x.getAttribute('aria-label') === 'Dagelijks' || x.getAttribute('aria-label')?.startsWith('Dag'))?.click());
  await p.waitForTimeout(900);
  R.chestBtn = await p.evaluate(() => !!document.querySelector('[data-chest]'));
  await p.screenshot({ path: 'shots/chest.png' });
  const before = await p.evaluate(() => window.__game.state.G.sprinkles);
  await p.evaluate(() => document.querySelector('[data-chest]')?.click());
  await p.waitForTimeout(1200);
  R.sprinkles = (await p.evaluate(() => window.__game.state.G.sprinkles)) - before;
  R.again = await p.evaluate(() => !!document.querySelector('[data-chest]'));
  // krant: opslaan alsof je 2 uur weg was, dan herladen
  await p.evaluate(() => {
    const g = window.__game;
    g.state.incomeRate = 0.05;
    g.state.leftAt = Date.now() - 2 * 3600 * 1000;
    g.state.servedBy = { [Object.keys(g.state.flavors)[0]]: 9 };
  });
  await p.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  await p.waitForTimeout(400);
  await p.goto('http://localhost:4173/?debug&hour=13');
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.waitForTimeout(2500);
  R.paper = await p.evaluate(() => document.querySelector('.paper .np-title')?.textContent);
  await p.screenshot({ path: 'shots/paper.png' });
  console.log(JSON.stringify(R, null, 1));
  console.log('errors', errs);
  await b.close();
})();
