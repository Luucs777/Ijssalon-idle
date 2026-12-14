// Stijlopties: gevelkleur, luifelpatroon, hoed; sprinkels verdienen met een filmpje (plaatshouder).
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('http://localhost:4173/?debug&reset&all&hour=13');
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.evaluate(() => (window.__game.state.G.sprinkles = 60));
  await p.waitForTimeout(1500);
  const R = {};
  const open = () => p.evaluate(() => [...document.querySelectorAll('#nav button')].find((x) => x.getAttribute('aria-label') === 'Stijl').click());
  await open();
  await p.waitForTimeout(900);
  await p.screenshot({ path: 'shots/style-sheet.png' });
  // filmpje
  const before = await p.evaluate(() => window.__game.state.G.sprinkles);
  await p.evaluate(() => document.querySelector('[data-ad]')?.click());
  await p.waitForTimeout(4500);
  await p.evaluate(() => document.querySelector('.modal [data-default], .ad-skip, .ad-close')?.click());
  await p.waitForTimeout(800);
  R.adGain = (await p.evaluate(() => window.__game.state.G.sprinkles)) - before;
  // kopen: zwarte gevel, brede banen, muts
  for (const id of ['gevel.zwart', 'pattern.breed', 'hat.beanie']) {
    await open();
    await p.waitForTimeout(700);
    await p.evaluate((id) => document.querySelector(`[data-buy="${id}"]`)?.click(), id);
    await p.waitForTimeout(600);
  }
  R.equipped = await p.evaluate(() => window.__game.state.G.cosmetics.equipped);
  await p.evaluate(() => window.__game.hud.closeSheet());
  await p.waitForTimeout(1200);
  await p.screenshot({ path: 'shots/style-shop.png' });
  console.log(JSON.stringify(R, null, 1));
  console.log('errors', errs);
  await b.close();
})();
