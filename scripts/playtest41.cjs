// Eerste maand: na 7 dagen terugkomen → kaartjes voor dag 2..7 één voor één ophalen.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('http://localhost:4173/?debug&reset&nointro&hour=13');
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.evaluate(() => {
    const d = new Date(Date.now() - 6 * 864e5);
    window.__game.state.G.firstDay = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    window.__game.state.G.tutDone = 1;
    window.__game.roadmap.show();
  });
  await p.waitForTimeout(1200);
  await p.screenshot({ path: 'shots/rm-1.png' });
  let n = 0;
  for (; n < 8; n++) {
    if (!(await p.$('#rm-ok'))) break;
    await p.evaluate(() => document.querySelectorAll('#rm-ok')[document.querySelectorAll('#rm-ok').length - 1].click());
    await p.waitForTimeout(1500);
  }
  const R = await p.evaluate(() => ({ got: window.__game.state.G.roadmap, inv: window.__game.state.G.inventory, sp: window.__game.state.G.sprinkles, f: window.__game.state.G.features }));
  console.log(JSON.stringify({ n, ...R }));
  console.log('errors', errs);
  await b.close();
})();
