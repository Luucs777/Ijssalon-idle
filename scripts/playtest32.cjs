// Leven op het terras: voorbijgangers op een bankje, de hond aaien, zelf aaien; luifels in de wind.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('http://localhost:4173/?debug&reset&hour=13');
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.waitForTimeout(4000);
  const R = {};
  // bankje staat op het terras (startinrichting): iemand gaat zitten
  for (let k = 0; k < 20; k++) {
    R.sitStart = await p.evaluate(() => window.__game.world.street._act(0.58));
    if (R.sitStart) break;
    await p.waitForTimeout(500);
  }
  for (let k = 0; k < 20; k++) {
    await p.waitForTimeout(1000);
    if (await p.evaluate(() => window.__game.world.street._walkers().some((w) => w.pose === 'sit'))) break;
  }
  R.sitting = await p.evaluate(() => window.__game.world.street._walkers().filter((w) => w.pose === 'sit').length);
  await p.screenshot({ path: 'shots/life-bench.png' });
  // hond aaien door een voorbijganger
  let pet = false;
  for (let k = 0; k < 6 && !pet; k++) {
    await p.evaluate(() => window.__game.world.scene.traverse((o) => o.userData.tap?.type === 'pet' && o.parent.position.set(o.userData.tap.index ? 1.5 : -2, 0, 4.5)));
    pet = await p.evaluate(() => window.__game.world.street._act(0.66));
    await p.waitForTimeout(400);
  }
  await p.waitForTimeout(5000);
  R.petting = await p.evaluate(() => window.__game.world.street._walkers().filter((w) => w.pose === 'hand').length);
  await p.screenshot({ path: 'shots/life-pet.png' });
  // zelf de hond aaien (vingertik)
  const xy = await p.evaluate(() => {
    const g = window.__game;
    g.world.scene.traverse((o) => o.userData.tap?.type === 'pet' && o.userData.tap.index === 1 && (o.parent.position.set(1.5, 0, 4.5)));
    const i = g.world.scene ? 0 : 0;
    let hit = null;
    g.world.scene.traverse((o) => o.userData.tap?.type === 'pet' && o.userData.tap.index === 1 && (hit = o));
    return hit ? g.world.toScreen(hit.getWorldPosition(new g.world.V3())) : null;
  });
  R.petPick = xy && (await p.evaluate((q) => window.__game.world.pick(q.x, q.y), xy));
  R.petXY = xy;
  if (xy) await p.touchscreen.tap(xy.x, xy.y);
  await p.waitForTimeout(500);
  R.petted = await p.evaluate(() => window.__game.state.stats.petted || 0);
  R.awning = await p.evaluate(() => { let a = []; window.__game.world.scene.traverse((o) => o.userData.awnSway && a.push(o.rotation.x)); return a.length; });
  console.log(JSON.stringify(R, null, 1));
  console.log('errors', errs);
  await b.close();
})();
