// Speeltest kaart + reizen + sterrenwinkel.
const { chromium, devices } = require('playwright');
const out = process.argv[3] || 'screens';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ ...devices['iPhone 13'] })).newPage();
  p.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  await p.goto(process.argv[2] || 'http://localhost:4173/?debug&reset');
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.evaluate(() => { const g = window.__game; g.state.earnedTotal = 50000; g.root.G.unlocked.push('strand'); });
  await p.click('#nav button:nth-child(1)');
  await p.waitForTimeout(700);
  await p.click('[data-loc="strand"]');
  await p.waitForTimeout(500);
  await p.screenshot({ path: `${out}/b1-map.png` });
  await p.click('[data-act="travel"]');
  await p.waitForTimeout(1500);
  await p.waitForFunction(() => window.__game && window.__game.root.current === 'strand', null, { timeout: 60000 });
  await p.waitForTimeout(4000);
  await p.screenshot({ path: `${out}/b1-strand.png` });
  console.log('stars', await p.evaluate(() => window.__game.root.G.stars), 'flavors', await p.evaluate(() => Object.keys(window.__game.state.flavors)));
  await p.click('#nav button:nth-child(2)');
  await p.waitForTimeout(700);
  await p.screenshot({ path: `${out}/b2-stars.png` });
  await b.close();
})();
