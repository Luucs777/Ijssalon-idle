// Speeltest: perfecte bol + wekelijkse recensent
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ ...devices['Pixel 7'] })).newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('http://localhost:4173/?debug&reset&all&instant');
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.waitForTimeout(1500);
  await p.evaluate(() => { const g = window.__game; g.state.stats.selfServed = 5; });
  let shown = false;
  for (let k = 0; k < 20 && !shown; k++) {
    shown = await p.evaluate(() => {
      const g = window.__game; const c = g.world.sim.customers.find((c) => c.state === 'waiting' && !c.tapped);
      if (c) g.world.sim.tapCustomer(c);
      return !document.getElementById('skilltap').hidden;
    });
    if (!shown) await p.waitForTimeout(1000);
  }
  console.log('skill bar shown', shown);
  await p.screenshot({ path: 'shots/skill.png' });
  // tikken als de marker in het vak staat
  let res = 'none';
  for (let k = 0; k < 80 && res === 'none'; k++) {
    const ok = await p.evaluate(() => {
      const bar = document.querySelector('.sk-bar').getBoundingClientRect();
      const m = document.querySelector('.sk-mark').getBoundingClientRect();
      const z = document.querySelector('.sk-zone').getBoundingClientRect();
      const mx = m.left + m.width / 2;
      const hit = mx > z.left + 4 && mx < z.right - 4 && bar.width > 0;
      if (hit) document.getElementById('skilltap').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
      return hit;
    });
    if (ok) res = 'tapped';
    else await p.waitForTimeout(25);
  }
  await p.waitForTimeout(300);
  const perfect = await p.evaluate(() => window.__game.world.sim.customers.some((c) => c.perfect) || (window.__game.state.stats.perfect || 0));
  console.log('tap', res, 'perfect', perfect);
  // recensent
  await p.evaluate(() => { window.__game.state.stats.served = 50; });
  await p.waitForTimeout(1000);
  await p.goto('http://localhost:4173/?debug&all&review');
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.waitForTimeout(3500);
  const rv = await p.evaluate(() => !!document.querySelector('.review'));
  await p.screenshot({ path: 'shots/review.png' });
  const before = await p.evaluate(() => window.__game.state.G.sprinkles);
  if (rv) await p.evaluate(() => document.getElementById('rv-claim').click());
  const after = await p.evaluate(() => window.__game.state.G.sprinkles);
  console.log('review', rv, 'sprinkles', before, '->', after);
  console.log('errors', errs);
  await b.close();
})();
