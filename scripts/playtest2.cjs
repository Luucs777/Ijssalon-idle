// Speeltest arcade-besturing: joystick, scheppen, stapel, afleveren, geld oppakken, bouwen.
const { chromium, devices } = require('playwright');
const url = process.argv[2] || 'http://localhost:4173/?debug&reset';
const out = process.argv[3] || 'screens';
(async () => {
  require('fs').mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await (await browser.newContext({ ...devices['iPhone 13'] })).newPage();
  page.on('pageerror', (e) => console.log('PAGEERROR:', e.message));
  page.on('console', (m) => m.type() === 'error' && console.log('error:', m.text()));
  await page.goto(url);
  await page.waitForFunction(() => window.__game, null, { timeout: 20000 });
  await page.waitForTimeout(2500);
  const st = () => page.evaluate(() => { const g = window.__game; return { money: Math.round(g.state.money), served: g.state.served, stack: g.world.player.stackCount, mode: g.world.sim.owner.mode, tut: g.state.tutorial, pos: [+g.world.player.position.x.toFixed(2), +g.world.player.position.z.toFixed(2)] }; });
  // 1) echte duim-sleep naar links
  await page.mouse.move(250, 560); await page.mouse.down(); await page.mouse.move(200, 560, { steps: 5 });
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${out}/a1-joystick.png` });
  await page.mouse.up();
  console.log("after drag", JSON.stringify(await st()));
  const dbg = setInterval(async () => { try { console.log("  .", JSON.stringify(await st())); } catch {} }, 4000);
  // 2) naar vanille-vitrine lopen en scheppen
  await page.evaluate(() => { const g = window.__game; g.world.player.walkTo(new g.world.V3(-3, 0, -1.75)); });
  await page.waitForFunction(() => window.__game.world.player.stackCount >= 2, null, { timeout: 40000 });
  await page.screenshot({ path: `${out}/a2-stack.png` });
  console.log('scooped', JSON.stringify(await st()));
  // 3) afleveren bij een wachtende vanilleklant (blijf sturen zodat hij niet terug naar automatisch gaat)
  const served0 = (await st()).served;
  for (let k = 0; k < 6; k++) {
    const target = await page.evaluate(() => {
      const g = window.__game; const c = g.world.sim.customers.find((q) => q.state === 'waiting' && q.flavor === 'vanille');
      if (!c) return null; const x = c.p.root.position.x; g.world.player.walkTo(new g.world.V3(x, 0, -1.25)); return x;
    });
    if (target !== null) break;
    await page.waitForTimeout(800);
  }
  await page.waitForFunction((s0) => window.__game.state.served > s0, served0, { timeout: 40000 });
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${out}/a3-delivered.png` });
  console.log('delivered', JSON.stringify(await st()));
  // 4) bouwen: geld geven en op de terrastafel-plek gaan staan
  await page.evaluate(() => { const g = window.__game; g.state.money += 150; g.world.player.walkTo(new g.world.V3(-5.2, 0, 4.3)); });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${out}/a4-building.png` });
  await page.waitForFunction(() => (window.__game.state.buildPaid.tafel1 || 0) >= 25, null, { timeout: 40000 });
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${out}/a5-built.png` });
  console.log('built', JSON.stringify(await st()), JSON.stringify(await page.evaluate(() => window.__game.state.buildPaid)));
  // 5) loslaten: na een paar seconden weer automatisch
  await page.waitForFunction(() => window.__game.world.sim.owner.mode === 'auto', null, { timeout: 30000 });
  console.log('auto again', JSON.stringify(await st()));
  await page.waitForTimeout(5000);
  await page.screenshot({ path: `${out}/a6-auto.png` });
  console.log('end', JSON.stringify(await st()));
  clearInterval(dbg);
  await browser.close();
})();
