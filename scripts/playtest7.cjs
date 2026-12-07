// Speeltest: taken van medewerkers (scheppen, serveren, kassa).
const { chromium, devices } = require('playwright');
const out = process.argv[3] || 'screens';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ ...devices['iPhone 13'] })).newPage();
  p.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  await p.goto(process.argv[2] || 'http://localhost:4173/?debug&reset');
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.evaluate(() => {
    const { state: s } = window.__game;
    s.money = 100000;
    s.G.tutorial = 99;
    for (const id of ['board', 'tafel1', 'staff', 'flavor2']) s.buildPaid[id] = 1e9;
    s.flavors[Object.keys(s.flavors)[1]].unlocked = true;
  });
  await p.waitForTimeout(500);
  await p.evaluate(() => { const { state, eco } = window.__game; eco.hireWorker(state); eco.hireWorker(state); eco.hireWorker(state); });
  await p.waitForTimeout(4000);
  await p.evaluate(() => window.__game.hud.openStaff());
  await p.waitForTimeout(500);
  await p.click('[data-role="0:scoop"]');
  await p.click('[data-role="1:serve"]');
  await p.click('[data-role="2:cash"]');
  await p.waitForTimeout(300);
  await p.screenshot({ path: `${out}/roles.png` });
  await p.click('#sheet-close');
  const snap = () => p.evaluate(() => { const g = window.__game; return { money: Math.round(g.state.money), served: g.state.served, cc: g.state.counterCash.map(Math.round), roles: g.state.roles, st: g.world.sim.workers.map((w) => w.state), ready: g.world.sim.customers.filter((c) => c.ready).length }; });
  console.log('start', JSON.stringify(await snap()));
  for (let i = 0; i < 6; i++) {
    await p.evaluate(() => { const sim = window.__game.world.sim; sim.spawn(true); sim.spawn(true); });
    await p.waitForTimeout(6000);
    console.log(JSON.stringify(await snap()));
  }
  await p.screenshot({ path: `${out}/roles-play.png` });
  await b.close();
})();
