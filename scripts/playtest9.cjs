// Speeltest: alle rare momentjes één voor één starten, fotograferen en aantikken.
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ ...devices['iPhone 13'] })).newPage();
  p.on('pageerror', (e) => console.log('PAGEERROR', e.message, (e.stack || '').split('\n')[1]));
  await p.goto('http://localhost:4173/?debug&reset');
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.evaluate(() => { const s = window.__game.state; s.G.tutorial = 99; for (const id of ['tafel1', 'tafel2', 'tafel3']) s.buildPaid[id] = 1e9; });
  for (const id of ['pigeons', 'musician', 'dogs', 'juggler', 'plank', 'cat', 'gull']) {
    // wachten tot er niets actief is
    await p.waitForFunction(() => !window.__game.world.oddities.active, null, { timeout: 90000 });
    let ok = false;
    for (let i = 0; i < 30 && !ok; i++) {
      ok = await p.evaluate((id) => window.__game.world.oddities.start(id), id);
      if (!ok) { await p.evaluate(() => window.__game.world.sim.spawn(true)); await p.waitForTimeout(1000); }
    }
    console.log(id, 'started', ok);
    if (!ok) continue;
    await p.waitForTimeout(id === 'gull' ? 1200 : id === 'pigeons' ? 3000 : 6000);
    await p.screenshot({ path: `screens/odd-${id}.png` });
    const before = await p.evaluate(() => window.__game.state.money);
    await p.evaluate(() => window.__game.world.oddities.tap());
    await p.waitForTimeout(500);
    const after = await p.evaluate(() => window.__game.state.money);
    console.log('  tap reward', +(after - before).toFixed(2));
  }
  await p.waitForFunction(() => !window.__game.world.oddities.active, null, { timeout: 90000 }).catch(() => console.log('nog actief na test'));
  console.log('stats', JSON.stringify(await p.evaluate(() => window.__game.state.stats.oddities)));
  await b.close();
})();
