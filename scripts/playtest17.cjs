// Speeltest: verf (muur, vloer, uithangbord) + hagelslag-bronnen
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ ...devices['Pixel 7'] })).newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('http://localhost:4173/?debug&reset&all&instant');
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.waitForTimeout(1200);
  await p.evaluate(() => { const G = window.__game.state.G; G.sprinkles = 100; });
  await p.evaluate(() => [...document.querySelectorAll('#nav button')].find((b) => b.getAttribute('aria-label') === 'Garderobe' || b.getAttribute('aria-label')?.startsWith('Kast') || b.innerHTML.includes('E8465F')).click());
  await p.waitForTimeout(600);
  for (const id of ['sign.groen', 'wall.terra', 'floor.walnoot']) {
    await p.evaluate((id) => document.querySelector(`[data-buy="${id}"]`).click(), id);
    await p.waitForTimeout(300);
  }
  const eq = await p.evaluate(() => JSON.stringify(window.__game.state.G.cosmetics.equipped) + ' ✦' + window.__game.state.G.sprinkles);
  console.log('equipped', eq);
  await p.evaluate(() => document.querySelector('#sheet [data-close], .sheet-close, #sheet-close')?.click());
  await p.waitForTimeout(800);
  await p.screenshot({ path: 'shots/paint-out.png' });
  // mijlpaal
  const before = await p.evaluate(() => window.__game.state.G.sprinkles);
  await p.evaluate(() => { const s = window.__game.state; s.stats.served = 49; window.__game.eco.stat(s, 'served'); });
  const after = await p.evaluate(() => window.__game.state.G.sprinkles);
  console.log('milestone', before, '->', after);
  console.log('errors', errs);
  await b.close();
})();
