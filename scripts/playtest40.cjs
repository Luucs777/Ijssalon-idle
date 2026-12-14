// Wekelijks event: knop, scherm, voortgang, beloning ophalen en versiering in de straat.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('http://localhost:4173/?debug&reset&nointro&instant&hour=13&event=' + (process.env.EV || 'markt'));
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.waitForTimeout(1500);
  const before = await p.evaluate(() => ({ chip: !document.querySelector('.wk-chip').hidden }));
  await p.evaluate(() => {
    const g = window.__game, s = g.state;
    for (const id of ['tafel1', 'flavor2']) s.buildPaid[id] = g.eco.buildDef(id).cost;
    s.money = 5000;
    s.G.party = { verbouw: 1 };
    g.eco.payBuild(s, 'verbouw', g.eco.buildDef('verbouw').cost);
    s.G.party = { verbouw: 1 };
  });
  await p.waitForTimeout(2500);
  await p.screenshot({ path: 'shots/wk-1-street.png' });
  await p.evaluate(() => { for (let i = 0; i < 125; i++) window.__game.bus.emit('sold', 'vanille', 1); });
  await p.waitForTimeout(2300);
  await p.click('.wk-chip', { force: true });
  await p.waitForTimeout(800);
  await p.screenshot({ path: 'shots/wk-2-sheet.png' });
  const claims = await p.$$('[data-claim]');
  for (let i = 0; i < claims.length; i++) {
    await p.click('[data-claim]', { force: true });
    await p.waitForTimeout(400);
  }
  const R = await p.evaluate(() => ({ weekly: window.__game.state.weekly, inv: window.__game.state.G.inventory, sp: window.__game.state.G.sprinkles, attract: window.__game.eco.attraction(window.__game.state) }));
  console.log(JSON.stringify({ before, claims: claims.length, ...R }));
  console.log('errors', errs);
  await b.close();
})();
