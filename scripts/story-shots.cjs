// Foto van Fiens volgebouwde imperium (voor de intro en het imperiumscherm).
// Bouwt alles in een tijdelijke save, herlaadt, kiest een mooi standpunt en schrijft src/ui/storyArt.js.
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 800, height: 520 }, deviceScaleFactor: 1 })).newPage();
  p.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  await p.goto('http://localhost:4173/?debug&reset&hour=11&season=zomer');
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.evaluate(() => {
    const g = window.__game, s = g.state;
    s.G.tutDone = 1;
    for (const d of g.eco.buildDefs()) s.buildPaid[d.id] = d.cost;
    s.construction = {};
    for (const id of Object.keys(s.flavors)) Object.assign(s.flavors[id], { unlocked: true, level: 60, recipe: 8, tubs: 6 });
    s.money = 5e6;
    g.saveNow();
  });
  await p.goto('http://localhost:4173/?debug&hour=11&season=zomer');
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.waitForTimeout(4000);
  for (let i = 0; i < 14; i++) { await p.evaluate(() => window.__game.world.sim.spawn(true)); await p.waitForTimeout(900); }
  await p.waitForTimeout(6000);
  const view = process.env.VIEW || '';
  await p.evaluate((view) => {
    document.querySelectorAll('#hud, .toast, #toasts, .modal').forEach((e) => (e.style.display = 'none'));
    const w = window.__game.world;
    w.rig.update = () => {};
    // spelbordjes (niveaus, pijltjes, prijsbordjes) uit beeld
    w.scene.traverse((o) => { if (o.isSprite) o.visible = false; });
    if (w.overlay) w.overlay.visible = false;
    const [px, py, pz, lx, ly, lz] = (view || '6,17,30,7,0,-1').split(',').map(Number);
    const fix = () => { w.camera.position.set(px, py, pz); w.camera.lookAt(lx, ly, lz); w.camera.updateMatrixWorld(); requestAnimationFrame(fix); };
    fix();
  }, view);
  await p.waitForTimeout(2500);
  await p.screenshot({ path: 'shots/story-empire.png' });
  await b.close();
})();
