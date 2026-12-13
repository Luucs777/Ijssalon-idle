const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage();
  p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.goto('http://localhost:4173/?debug&reset&hour=14');
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.waitForTimeout(5000);
  await p.evaluate(() => document.querySelector('.mgr-ok')?.click());
  await p.evaluate(() => document.querySelector('.next-x')?.click());
  await p.waitForTimeout(700);
  await p.screenshot({ path: 'shots/v6-start.png' });
  await p.mouse.move(195, 420); await p.mouse.wheel(0, 600); await p.waitForTimeout(1200);
  await p.screenshot({ path: 'shots/v6-wide.png' });
  await b.close();
})();
