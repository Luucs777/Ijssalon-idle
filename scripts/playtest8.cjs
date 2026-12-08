// Speeltest: binnenzaal, menukaart, beoordeling, regen.
const { chromium, devices } = require('playwright');
const out = process.argv[3] || 'screens';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ ...devices['iPhone 13'] })).newPage();
  p.on('pageerror', (e) => console.log('PAGEERROR', e.message, e.stack?.split('\n')[1]));
  await p.goto(process.argv[2] || 'http://localhost:4173/?debug&reset&all');
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.evaluate(() => { const s = window.__game.state; s.G.tutorial = 99; s.money = 50; });
  // eerst: bouwterrein bekijken
  await p.click('[data-view="inside"]');
  await p.waitForTimeout(2500);
  await p.screenshot({ path: `${out}/in-lot.png` });
  await p.evaluate(() => {
    const { state: s, eco } = window.__game;
    s.money = 1e6;
    for (const id of ['board', 'tafel1', 'staff', 'flavor2', 'tafel2', 'tafel3', 'tafel4', 'office']) s.buildPaid[id] = 1e9;
    eco.hireWorker(s); eco.hireWorker(s); eco.hireWorker(s);
    eco.buyMenu(s, 'coupe'); eco.buyMenu(s, 'shake');
  });
  // binnenzaal via tikken op de bouwplek
  const xy = await p.evaluate(() => window.__game.world.toScreen(new window.__game.world.V3(15.4, 0.1, 2.5)));
  await p.mouse.click(xy.x, xy.y);
  await p.waitForTimeout(1500);
  await p.evaluate(() => { const { state: s, eco } = window.__game; s.buildPaid.hall = 1e9; for (let i = 1; i <= 6; i++) s.buildPaid['binnen' + i] = 1e9; s.buildPaid.grandcafe = 1e9; eco.buyMenu(s, 'wafel'); });
  console.log('hall built', await p.evaluate(() => window.__game.eco.isBuilt(window.__game.state, 'hall')));
  // herladen zodat alle tafels er staan
  await p.evaluate(() => window.__game.root && localStorage.setItem('ijssalon-idle-save', JSON.stringify(window.__game.root)));
  await p.goto('http://localhost:4173/?debug&all');
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.waitForTimeout(1000);
  await p.click('[data-view="inside"]');
  // regen forceren en veel klanten
  const snap = () => p.evaluate(() => { const g = window.__game; const sim = g.world.sim; return { money: Math.round(g.state.money), served: g.state.served, menu: g.state.stats.menuServed || 0, rating: +g.state.rating.toFixed(2), sitIn: sim.customers.filter((c) => c.state === 'sitting' && c.seat && c.seat.ti >= 4).length, sitOut: sim.customers.filter((c) => c.state === 'sitting' && c.seat && c.seat.ti < 4).length, orders: sim.customers.filter((c) => c.order).length, weather: g.world.specials.weather }; });
  for (let i = 0; i < 8; i++) {
    await p.evaluate(() => { const sim = window.__game.world.sim; sim.spawn(true); sim.spawn(true); });
    await p.waitForTimeout(5000);
    console.log(JSON.stringify(await snap()));
  }
  await p.screenshot({ path: `${out}/in-hall.png` });
  await p.click('[data-view="shop"]');
  await p.waitForTimeout(2000);
  await p.screenshot({ path: `${out}/in-shop.png` });
  await p.click('#rating');
  await p.waitForTimeout(500);
  await p.screenshot({ path: `${out}/in-rating.png` });
  await p.click('#sheet-close');
  await p.evaluate(() => window.__game.hud.openMenu());
  await p.waitForTimeout(500);
  await p.screenshot({ path: `${out}/in-menu.png` });
  await b.close();
})();
