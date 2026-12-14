// Feestmoment bij Zaak vergroten: confetti + voorpagina van De Grachtkrant.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('http://localhost:4173/?debug&reset&nointro&instant&hour=13');
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.waitForTimeout(2000);
  await p.evaluate(() => {
    const g = window.__game, s = g.state;
    for (const id of ['tafel1', 'flavor2']) s.buildPaid[id] = g.eco.buildDef(id).cost;
    s.money = 5000;
    g.eco.payBuild(s, 'verbouw', g.eco.buildDef('verbouw').cost);
  });
  await p.waitForTimeout(600);
  await p.screenshot({ path: 'shots/ms-1-party.png' });
  await p.waitForTimeout(2600);
  await p.screenshot({ path: 'shots/ms-2-paper.png' });
  const R = await p.evaluate(() => ({ paper: !!document.querySelector('.paper.front'), items: document.querySelectorAll('.ms-new li').length, title: document.querySelector('.np-title')?.textContent, party: window.__game.state.G.party }));
  await p.click('#ms-ok', { force: true });
  await p.waitForTimeout(900);
  await p.screenshot({ path: 'shots/ms-3-after.png' });
  console.log(JSON.stringify(R));
  console.log('errors', errs);
  await b.close();
})();
