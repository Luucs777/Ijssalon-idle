// Wanddecoratie: startstukken aan de muur, verslepen langs de muur, kopen en ophangen, opbergen, verbouwing.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => m.text().startsWith('WALL') && errs.push(m.text()));
  await p.goto('http://localhost:4173/?debug&reset&instant&hour=13');
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.evaluate(() => { window.__game.state.money = 5000; window.__game.state.G.sprinkles = 100; });
  await p.waitForTimeout(1500);
  const R = {};
  R.start = await p.evaluate(() => window.__game.state.wallItems.map((o) => o.item + '@' + o.wall + o.t));
  await p.evaluate(() => window.__game.world.editor.enter());
  await p.waitForTimeout(3500);
  // de klok op de achterwand pakken en naar links slepen
  const pos = await p.evaluate(() => {
    const g = window.__game;
    const o = g.state.wallItems.find((q) => q.item === 'klok');
    let m = null;
    g.world.scene.traverse((x) => x.userData.wallItem === o && (m = x));
    const w = m.getWorldPosition(new g.world.V3());
    const a = g.world.toScreen(w);
    const bpt = g.world.toScreen(new g.world.V3(-0.5, 2.75, -3.6));
    return { a, b: bpt };
  });
  R.dbg = await p.evaluate((q) => ({ item: window.__game.world.editor._wallItem(q.a.x, q.a.y), spot: window.__game.world.editor._wallSpot(q.b.x, q.b.y) }), pos);
  await p.mouse.move(pos.a.x, pos.a.y);
  await p.mouse.down();
  for (let k = 1; k <= 10; k++) await p.mouse.move(pos.a.x + ((pos.b.x - pos.a.x) * k) / 10, pos.a.y + ((pos.b.y - pos.a.y) * k) / 10);
  await p.mouse.up();
  await p.waitForTimeout(500);
  R.klok = await p.evaluate(() => { const o = window.__game.state.wallItems.find((q) => q.item === 'klok'); return o.wall + ' ' + o.t; });
  R.sel = await p.evaluate(() => window.__game.world.editor.selection?.kind);
  // neon kopen via de lade
  await p.evaluate(() => document.querySelector('[data-cat="wand"]')?.click());
  await p.waitForTimeout(400);
  await p.evaluate(() => document.querySelector('[data-item="neon"]')?.click());
  await p.waitForTimeout(800);
  R.afterBuy = await p.evaluate(() => window.__game.state.wallItems.map((o) => o.item + '@' + o.wall + o.t));
  await p.screenshot({ path: 'shots/wall-edit.png' });
  // opbergen
  await p.evaluate(() => document.querySelector('[data-sel="store"]')?.click());
  await p.waitForTimeout(400);
  R.stored = await p.evaluate(() => ({ n: window.__game.state.wallItems.length, inv: window.__game.state.G.inventory.neon }));
  await p.evaluate(() => window.__game.world.editor.exit());
  // verbouwing: lijstjes op de tussenmuur verhuizen
  await p.evaluate(() => { const g = window.__game; const d = g.eco.buildDef('flavor2'); g.eco.payBuild(g.state, 'flavor2', d.cost); const v = g.eco.buildDef('verbouw'); g.eco.payBuild(g.state, 'verbouw', v.cost); });
  await p.waitForTimeout(1500);
  R.afterBig = await p.evaluate(() => window.__game.state.wallItems.map((o) => o.item + '@' + o.wall + o.t));
  await p.screenshot({ path: 'shots/wall-big.png' });
  console.log(JSON.stringify(R, null, 1));
  console.log('errors', errs);
  await b.close();
})();
