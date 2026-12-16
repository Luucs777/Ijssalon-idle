// Fotostudio: een rij poppetjes los op een egale vloer, camera dichtbij.
const { chromium } = require('playwright');
const tag = process.argv[2] || 'x';
const q = process.argv[3] || '';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 900, height: 520 }, deviceScaleFactor: 1 })).newPage();
  p.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  await p.goto('http://localhost:4173/?debug&reset&nointro' + q);
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.evaluate(() => {
    const w = window.__game.world, C = w.sim.CHARS;
    document.querySelectorAll('#hud, .hud, #tutorial, .tut-card').forEach((e) => (e.style.display = 'none'));
    const ppl = [C.makeOwner('chef'), C.makeWorker(0), C.makeCustomer(0), C.makeCustomer(1), C.makeCustomer(1), C.makeKid(), C.makeWeird('ridder')];
    ppl.forEach((pp, i) => { pp.root.position.set(-5.6 + i * 1.6, 0, 30); pp.root.rotation.y = 0.25; w.scene.add(pp.root); });
    w.rig.update = () => {};
    const fix = () => { w.camera.position.set(0, 2.6, 39.5); w.camera.lookAt(0, 0.95, 30); w.camera.updateMatrixWorld(); ppl.forEach((pp) => pp.update?.(0.016)); requestAnimationFrame(fix); };
    fix();
  });
  await p.waitForTimeout(1500);
  await p.screenshot({ path: `screens/lineup-${tag}.png` });
  await b.close();
})();
