// Twee screenshots (zaak + binnen) van een gevorderde save, voor voor/na-vergelijking.
const { chromium, devices } = require('playwright');
const tag = process.argv[2] || 'x';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ ...devices['iPhone 13'] })).newPage();
  p.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  await p.goto('http://localhost:4173/?debug&reset');
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.evaluate(() => {
    const { state: s, eco, root } = window.__game;
    s.G.tutorial = 99; s.money = 5000; s.goal = 8;
    for (const id of ['board', 'tafel1', 'staff', 'flavor2', 'tafel2', 'tafel3', 'tafel4', 'office', 'flavor3', 'hall', 'binnen1', 'binnen2', 'binnen3']) s.buildPaid[id] = 1e9;
    s.workers = 2; s.menu = { coupe: 1, shake: 1 };
    localStorage.setItem('ijssalon-idle-save', JSON.stringify(root));
  });
  await p.goto('http://localhost:4173/?debug');
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  for (let i = 0; i < 4; i++) { await p.evaluate(() => { const sim = window.__game.world.sim; sim.spawn(true); }); await p.waitForTimeout(3000); }
  await p.screenshot({ path: `screens/cmp-${tag}-shop.png` });
  await p.click('[data-view="inside"]');
  await p.waitForTimeout(6000);
  await p.screenshot({ path: `screens/cmp-${tag}-inside.png` });
  await b.close();
})();
