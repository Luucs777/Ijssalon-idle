// Speeltest: verbouwing met bouwtijd (steigers, versnellen met filmpje, afmaken met sprinkels).
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ ...devices['iPhone 13'] })).newPage();
  p.on('pageerror', (e) => console.log('PAGEERROR', e.message, (e.stack || '').split('\n')[1]));
  await p.goto('http://localhost:4173/?debug&reset&all');
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.evaluate(() => { const { state: s } = window.__game; s.G.tutorial = 99; s.money = 5000; s.G.sprinkles = 20; s.buildPaid.flavor2 = 1e9; s.flavors[Object.keys(s.flavors)[1]].unlocked = true; for (const id of ['tafel1', 'staff']) s.buildPaid[id] = 1e9; });
  await p.waitForTimeout(800);
  await p.evaluate(() => document.querySelector('.manager')?.click());
  const st = () => p.evaluate(() => { const { state: s, eco } = window.__game; return { office: eco.isBuilt(s, 'office'), busy: Object.keys(s.construction), left: Math.round(eco.constructionLeft(s, 'office') / 1000), mgr: s.managerLvl, spr: s.G.sprinkles, next: document.querySelector('.next b')?.textContent }; });
  await p.evaluate(() => window.__game.world.builds.tapPay('office', new window.__game.world.V3(0, 1, 0)));
  await p.waitForTimeout(1500);
  console.log('started', JSON.stringify(await st()));
  await p.screenshot({ path: 'screens/build-site.png' });
  await p.evaluate(() => window.__game.hud.openConstruction('office'));
  await p.waitForTimeout(500);
  await p.screenshot({ path: 'screens/build-sheet.png' });
  await p.evaluate(() => document.querySelector('[data-speed="ad"]').click());
  await p.waitForTimeout(3200);
  console.log('after ad', JSON.stringify(await st()));
  await p.evaluate(() => window.__game.hud.openConstruction('office'));
  await p.evaluate(() => document.querySelector('[data-speed="skip"]')?.click());
  await p.waitForTimeout(1500);
  console.log('after skip', JSON.stringify(await st()));
  await b.close();
})();
