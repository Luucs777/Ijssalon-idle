// Screenshot met alleen gekke outfits (?fun), dichtbij.
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ ...devices['iPhone 13'] })).newPage();
  p.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  await p.goto('http://localhost:4173/?debug&reset&fun');
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.evaluate(() => { const s = window.__game.state; s.G.tutorial = 99; for (const id of ['tafel1', 'tafel2']) s.buildPaid[id] = 1e9; });
  for (let i = 0; i < 6; i++) { await p.evaluate(() => window.__game.world.sim.spawn(true)); await p.waitForTimeout(1800); }
  await p.waitForTimeout(3000);
  await p.screenshot({ path: 'screens/fun-wide.png' });
  await p.evaluate(() => {
    const w = window.__game.world;
    w.rig.update = () => {};
    const fix = () => { w.camera.position.set(0, 5.2, 10.5); w.camera.lookAt(0, 0.9, 2.2); w.camera.updateMatrixWorld(); requestAnimationFrame(fix); };
    fix();
  });
  await p.waitForTimeout(1000);
  await p.screenshot({ path: 'screens/fun-close.png' });
  await b.close();
})();
