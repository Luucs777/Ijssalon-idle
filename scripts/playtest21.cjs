// Speeltest: vrije plattegrond (toonbank en vitrine verplaatsen, klanten lopen er via het rooster heen)
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 412, height: 915 } })).newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('http://localhost:4173/?debug&reset&all&instant');
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.waitForTimeout(1500);
  const r = await p.evaluate(async () => {
    const g = window.__game, s = g.state;
    const F = await import('/src/game/floor.js').catch(() => null);
    return { counters: s.counters, floor: JSON.stringify(s.floorPos || null) };
  });
  console.log('start', JSON.stringify(r));
  await p.evaluate(() => window.__game.world.editor.enter());
  await p.waitForTimeout(900);
  await p.screenshot({ path: 'shots/floor-edit.png' });
  // sleep toonbank 0 (midden) naar het terras via pointer events op het canvas
  const drag = async (from, to) => {
    const pts = await p.evaluate(([a, b]) => { const w = window.__game.world; const s1 = w.toScreen(new w.V3(a[0], 0, a[1])); const s2 = w.toScreen(new w.V3(b[0], 0, b[1])); return [s1, s2]; }, [from, to]);
    await p.mouse.move(pts[0].x, pts[0].y); await p.mouse.down();
    for (let k = 1; k <= 12; k++) { await p.mouse.move(pts[0].x + (pts[1].x - pts[0].x) * k / 12, pts[0].y + (pts[1].y - pts[0].y) * k / 12); await p.waitForTimeout(16); }
    await p.mouse.up(); await p.waitForTimeout(300);
  };
  await drag([0, -0.5], [-4, 6]);
  const after = await p.evaluate(() => JSON.stringify(window.__game.state.floorPos));
  console.log('after drag', after);
  await p.evaluate(() => window.__game.world.editor.exit());
  await p.waitForTimeout(14000);
  const atSpot = await p.evaluate(() => window.__game.world.sim.customers.filter((c) => c.state === 'waiting' || c.state === 'toSpot').map((c) => [c.spot, +c.p.root.position.x.toFixed(1), +c.p.root.position.z.toFixed(1)]));
  console.log('customers at spots', JSON.stringify(atSpot), 'served', await p.evaluate(() => window.__game.state.stats.served));
  await p.screenshot({ path: 'shots/floor-after.png' });
  console.log('errors', errs);
  await b.close();
})();
