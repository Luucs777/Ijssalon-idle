const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage();
  p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.goto('http://localhost:4173/?debug&reset&hour=14');
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.waitForTimeout(6000);
  await p.evaluate(() => document.querySelector('.mgr-ok')?.click());
  await p.waitForTimeout(600);
  await p.screenshot({ path: 'shots/v5-start.png' });
  console.log(await p.evaluate(() => { const s = window.__game.world.sim; return 'served ' + window.__game.state.served + ' | ' + s.customers.map((c) => c.state + '@' + c.p.root.position.x.toFixed(1) + ',' + c.p.root.position.z.toFixed(1)).join(' '); }));
  await p.mouse.move(195, 420); await p.mouse.wheel(0, 500); await p.waitForTimeout(1200);
  await p.screenshot({ path: 'shots/v5-wide.png' });
  await b.close();
})();
