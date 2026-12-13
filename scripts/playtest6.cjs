// Speeltest: tikken (klant, bouwplek, plein), drie vaste schermen en Mijn zaken.
const { chromium, devices } = require('playwright');
const out = process.argv[3] || 'screens';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ ...devices['iPhone 13'] })).newPage();
  p.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  await p.goto(process.argv[2] || 'http://localhost:4173/?debug&reset&all');
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.waitForTimeout(3000);
  const st = () => p.evaluate(() => { const s = window.__game.state; return { money: +s.money.toFixed(2), served: s.served, self: s.stats.selfServed || 0, goal: s.goal, paid: s.buildPaid, price: window.__game.world.sim ? undefined : 0 }; });
  console.log('start', JSON.stringify(await st()), await p.textContent('#money'));
  await p.screenshot({ path: `${out}/v-shop.png` });
  // tik op wachtende klanten
  for (let k = 0; k < 12; k++) {
    const xy = await p.evaluate(() => { const g = window.__game; const c = g.world.sim.customers.find((q) => q.state === 'waiting' && !q.tapped); if (!c) return null; const v = g.world.toScreen(c.p.root.position.clone().setY(1.2)); return v; });
    if (xy) await p.mouse.click(xy.x, xy.y);
    await p.waitForTimeout(1500);
  }
  console.log('after taps', JSON.stringify(await st()), await p.textContent('#money'));
  // tik op het plein (aanmoedigen) en bouwplek stoepbord
  await p.mouse.click(200, 560);
  const bxy = await p.evaluate(() => window.__game.world.toScreen(new window.__game.world.V3(4.8, 0.1, 10.6)));
  await p.mouse.click(bxy.x, bxy.y);
  await p.waitForTimeout(800);
  console.log('after build tap', JSON.stringify(await st()));
  await p.evaluate(() => window.__game.hud.closeSheet()); await p.waitForTimeout(500);
  await p.click('[data-view="inside"]');
  await p.waitForTimeout(2500);
  await p.screenshot({ path: `${out}/v-street.png` });
  await p.click('[data-view="empire"]');
  await p.waitForTimeout(1200);
  await p.screenshot({ path: `${out}/v-empire.png` });
  await p.click('[data-view="shop"]');
  await p.waitForTimeout(2000);
  await p.screenshot({ path: `${out}/v-shop2.png` });
  await b.close();
})();
