// Close-up van de poppetjes (voor het beoordelen van verhoudingen).
const { chromium, devices } = require('playwright');
const tag = process.argv[2] || 'x';
const q = process.argv[3] || '';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ ...devices['iPhone 13'] })).newPage();
  p.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  await p.goto('http://localhost:4173/?debug&reset' + q);
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.evaluate(() => { const s = window.__game.state; s.G.tutorial = 99; for (const id of ['tafel1','tafel2','staff']) s.buildPaid[id] = 1e9; });
  for (let i = 0; i < 3; i++) { await p.evaluate(() => window.__game.world.sim.spawn(true)); await p.waitForTimeout(2500); }
  // camera dichtbij op de toonbank
  await p.evaluate(() => {
    const w = window.__game.world;
    w.rig.update = () => {};
    const fix = () => { w.camera.position.set(0, 3.2, 9.5); w.camera.lookAt(0, 1.0, 1.5); w.camera.updateMatrixWorld(); requestAnimationFrame(fix); };
    fix();
  });
  await p.waitForTimeout(800);
  await p.screenshot({ path: `screens/chars-${tag}.png` });
  await b.close();
})();
