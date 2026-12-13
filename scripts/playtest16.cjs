// Speeltest: lange klussen (start, video −30m, klaar na terugkomen, bonus)
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ ...devices['Pixel 7'] })).newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('http://localhost:4173/?debug&reset&all&instant');
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.waitForTimeout(1200);
  await p.evaluate(() => { window.__game.state.money = 50000; });
  await p.evaluate(() => [...document.querySelectorAll('#nav button')].find((b) => b.getAttribute('aria-label') === 'Lange klussen').click());
  await p.waitForTimeout(600);
  await p.evaluate(() => document.querySelector('[data-start="vriezer"]').click());
  await p.waitForTimeout(400);
  const second = await p.evaluate(() => { document.querySelector('[data-start="koffie"]').click(); return !!window.__game.state.long.koffie?.until; });
  await p.screenshot({ path: 'shots/jobs.png' });
  const st = await p.evaluate(() => JSON.stringify(window.__game.state.long));
  console.log('started', st, 'second builder blocked', !second);
  // video −30m
  await p.evaluate(() => document.querySelector('[data-ad="vriezer"]').click());
  await p.waitForTimeout(3200);
  const left = await p.evaluate(() => (window.__game.state.long.vriezer.until - Date.now()) / 3600000);
  console.log('hours left after ad', left.toFixed(2));
  const priceBefore = await p.evaluate(() => window.__game.eco?.priceOf ? window.__game.eco.priceOf(window.__game.state, 'vanille') : null);
  // tijd laten verstrijken: zet einde in het verleden, sla op, herlaad
  await p.evaluate(() => { const s = window.__game.state; s.long.vriezer.until = Date.now() - 1000; s.leftAt = Date.now() - 5 * 3600 * 1000; s.incomeRate = 1; });
  await p.waitForTimeout(1500);
  const lvl = await p.evaluate(() => window.__game.state.long.vriezer.lvl);
  const priceAfter = await p.evaluate(() => window.__game.eco?.priceOf ? window.__game.eco.priceOf(window.__game.state, 'vanille') : null);
  console.log('vriezer lvl', lvl, 'price', priceBefore, '->', priceAfter);
  console.log('errors', errs);
  await b.close();
})();
