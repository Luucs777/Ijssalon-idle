const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await p.goto('http://localhost:4173/?debug&reset&hour=13' + (process.argv[3] || ''));
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.waitForTimeout(3000);
  if (process.argv[4]) for (let k = 0; k < 8; k++) await p.mouse.wheel(0, 120), await p.mouse.move(195, 400);
  await p.waitForTimeout(2000);
  await p.evaluate(() => document.querySelector('.manager:not([hidden])')?.click());
  await p.waitForTimeout(500);
  await p.screenshot({ path: process.argv[2] });
  console.log('errors', errs);
  await b.close();
})();
