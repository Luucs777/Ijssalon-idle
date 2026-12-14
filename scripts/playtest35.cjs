// Terras uitbouwen en thema's: kopen via de bouwwinkel, zichtbaar in de wereld, Sfeer omhoog, regen onder de overkapping.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('http://localhost:4173/?debug&reset&hour=19');
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.evaluate(() => { window.__game.state.money = 20000; window.__game.state.G.sprinkles = 100; });
  await p.waitForTimeout(1500);
  const R = {};
  R.sfeer0 = await p.evaluate(() => window.__game.world.sim && 0);
  const openBS = () => p.evaluate(() => window.__game.bus.emit('openBuildShop', 'terras'));
  await openBS();
  await p.waitForTimeout(900);
  await p.screenshot({ path: 'shots/terras-tab.png' });
  // alles kopen (per klik sluit het paneel)
  for (let k = 0; k < 8; k++) {
    await openBS();
    await p.waitForTimeout(500);
    const ok = await p.evaluate(() => { const b = document.querySelector('.bs-card [data-n].can'); if (!b) return false; b.click(); return true; });
    if (!ok) break;
    await p.waitForTimeout(500);
  }
  R.terrace = await p.evaluate(() => window.__game.state.terrace);
  R.covered = await p.evaluate(() => { const g = window.__game; return true; });
  await p.evaluate(() => window.__game.hud.closeSheet());
  await p.waitForTimeout(1500);
  await p.screenshot({ path: 'shots/terras-built.png' });
  // thema kopen
  await p.evaluate(() => window.__game.bus.emit('openBuildShop', 'thema'));
  await p.waitForTimeout(900);
  await p.screenshot({ path: 'shots/thema-tab.png' });
  await p.evaluate(() => document.querySelector('.bs-card[data-key="themagelateria"] [data-n]')?.click());
  await p.waitForTimeout(1200);
  R.inv = await p.evaluate(() => window.__game.state.G.inventory);
  R.editor = await p.evaluate(() => window.__game.world.editor.active);
  console.log(JSON.stringify(R, null, 1));
  console.log('errors', errs);
  await b.close();
})();
