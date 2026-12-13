// Speeltest: inrichtmodus (plaatsen, slepen, schaduw-bonus, sfeer, opslaan na herladen).
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ ...devices['iPhone 13'] })).newPage();
  p.on('pageerror', (e) => console.log('PAGEERROR', e.message, (e.stack || '').split('\n')[1]));
  await p.goto('http://localhost:4173/?debug&reset&all');
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.evaluate(() => { const s = window.__game.state; s.G.tutorial = 99; s.money = 2000; s.buildPaid.tafel1 = 1e9; s.buildPaid.tafel2 = 1e9; });
  await p.waitForTimeout(600);
  await p.evaluate(() => document.querySelector('.manager')?.click());
  await p.evaluate(() => [...document.querySelectorAll('#nav button')].find((b) => b.getAttribute('aria-label') === 'Inrichten').click());
  await p.waitForTimeout(2500);
  // parasol en plantjes neerzetten via de lade
  await p.evaluate(() => document.querySelector('[data-cat="parasol"]').click());
  await p.waitForTimeout(200);
  await p.evaluate(() => document.querySelector('[data-item="parasol"]').click());
  await p.waitForTimeout(400);
  await p.evaluate(() => document.querySelector('[data-cat="plant"]').click());
  await p.waitForTimeout(200);
  await p.evaluate(() => document.querySelector('[data-item="pot"]').click());
  await p.waitForTimeout(200);
  await p.evaluate(() => document.querySelector('[data-item="olijfboom"]').click());
  await p.waitForTimeout(400);
  const info = () => p.evaluate(() => { const g = window.__game; return { layout: g.state.layout.map((q) => q.item + '@' + q.x + ',' + q.z), inv: g.root.G.inventory, chip: document.getElementById('rating-v').textContent, money: Math.round(g.state.money) }; });
  console.log('placed', JSON.stringify(await info()));
  // parasol naar tafel 1 slepen
  const pts = await p.evaluate(() => { const g = window.__game, w = g.world; const par = g.state.layout.find((q) => q.item === 'parasol'); const a = w.toScreen(new w.V3(par.x, 0, par.z)); const t = w.toScreen(new w.V3(-5.2 + 1.0, 0, 4.3 + 0.6)); return { a, t }; });
  await p.mouse.move(pts.a.x, pts.a.y);
  await p.mouse.down();
  for (let i = 1; i <= 10; i++) await p.mouse.move(pts.a.x + ((pts.t.x - pts.a.x) * i) / 10, pts.a.y + ((pts.t.y - pts.a.y) * i) / 10);
  await p.screenshot({ path: 'screens/edit-drag.png' });
  await p.mouse.up();
  await p.waitForTimeout(400);
  const shaded = await p.evaluate(async () => { const g = window.__game; const m = await import('/src/game/decor.js').catch(() => null); void m; return g.state.layout.find((q) => q.item === 'parasol'); });
  console.log('after drag', JSON.stringify(shaded), JSON.stringify(await info()));
  await p.screenshot({ path: 'screens/edit-mode.png' });
  await p.evaluate(() => document.querySelector('[data-et="done"]').click());
  await p.waitForTimeout(2500);
  await p.screenshot({ path: 'screens/edit-after.png' });
  await p.evaluate(() => localStorage.setItem(window.__game.root ? 'x' : 'y', '1'));
  await p.waitForTimeout(6000);
  await p.goto('http://localhost:4173/?debug&all');
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.waitForTimeout(1500);
  console.log('after reload', JSON.stringify(await info()));
  await b.close();
})();
