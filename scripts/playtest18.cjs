// Speeltest: etalage, extra bouwer, decorset, startpakket eerste week
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ ...devices['Pixel 7'] })).newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('http://localhost:4173/?debug&reset&all&instant');
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.waitForTimeout(1200);
  await p.evaluate(() => { const g = window.__game; g.state.G.sprinkles = 100; g.state.money = 10000; });
  const openShop = () => p.evaluate(() => [...document.querySelectorAll('#nav button')].find((b) => b.getAttribute('aria-label') === 'Winkel').click());
  await openShop();
  await p.waitForTimeout(600);
  await p.screenshot({ path: 'shots/etalage.png' });
  const inv0 = await p.evaluate(() => JSON.stringify(window.__game.state.G.inventory));
  for (const i of [0, 1]) { await p.evaluate((i) => document.querySelector(`[data-et="${i}"]`).click(), i); await p.waitForTimeout(300); }
  await p.evaluate(() => document.querySelector('[data-et="2"]').click());
  await p.waitForTimeout(3300);
  const inv1 = await p.evaluate(() => JSON.stringify(window.__game.state.G.inventory) + ' got ' + JSON.stringify(window.__game.state.G.etalage));
  console.log('inv', inv0, '->', inv1);
  for (const id of ['builder', 'set_strand']) { await p.evaluate((id) => document.querySelector(`[data-iap="${id}"]`).click(), id); await p.waitForTimeout(500); }
  const st = await p.evaluate(() => { const G = window.__game.state.G; return JSON.stringify({ perks: G.perks, palm: G.inventory.palm, surf: G.inventory.surfplank }); });
  console.log('after iap', st);
  const starter = await p.evaluate(() => !!document.querySelector('[data-iap="starter"]'));
  await p.evaluate(() => { window.__game.state.G.firstSeen = Date.now() - 8 * 86400000; });
  await p.evaluate(() => document.querySelector('#sheet-close, [data-close]')?.click());
  await p.waitForTimeout(400); await openShop(); await p.waitForTimeout(500);
  const starter2 = await p.evaluate(() => !!document.querySelector('[data-iap="starter"]'));
  console.log('starter week1', starter, 'after 8 days', starter2);
  console.log('errors', errs);
  await b.close();
})();
