// Speeltest: kaal begin + bouwwinkel (kopen → neerzetten)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2 })).newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('http://localhost:4173/?debug&reset&all&instant');
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.waitForTimeout(2500);
  await p.screenshot({ path: 'shots/bare-start.png' });
  const st = await p.evaluate(() => ({ counters: window.__game.state.counters, visCnt: window.__game.world.counters.filter((g) => g.visible).length, visVit: window.__game.world.vitrines.filter((v) => v.group.visible).length }));
  console.log('bare', JSON.stringify(st));
  await p.evaluate(() => { window.__game.state.money = 5000; });
  // een tweede kassa past pas in de grotere zaak
  await p.evaluate(() => { const g = window.__game; const d = g.eco.buildDef('verbouw'); g.eco.payBuild(g.state, 'verbouw', d.cost); });
  await p.waitForTimeout(800);
  const openBS = () => p.evaluate(() => [...document.querySelectorAll('#nav button')].find((x) => x.getAttribute('aria-label') === 'Bouwen').click());
  await openBS(); await p.waitForTimeout(800);
  await p.screenshot({ path: 'shots/bs-vit.png' });
  // tabblad toonbanken, koop er een
  await p.evaluate(() => document.querySelector('[data-tab="cnt"]').click()); await p.waitForTimeout(400);
  await p.evaluate(() => document.querySelector('.bs-card [data-n]').click()); await p.waitForTimeout(900);
  const c2 = await p.evaluate(() => ({ counters: window.__game.state.counters, sel: JSON.stringify(window.__game.world.editor.selection), active: window.__game.world.editor.active, pos: JSON.stringify(window.__game.state.floorPos) }));
  console.log('after counter buy', JSON.stringify(c2));
  await p.screenshot({ path: 'shots/bs-placed.png' });
  await p.evaluate(() => window.__game.world.editor.exit()); await p.waitForTimeout(400);
  // vitrine kopen
  await openBS(); await p.waitForTimeout(500);
  await p.evaluate(() => document.querySelector('[data-tab="vit"]').click()); await p.waitForTimeout(300);
  await p.evaluate(() => document.querySelector('.bs-card [data-n]').click()); await p.waitForTimeout(900);
  console.log('vit', await p.evaluate(() => JSON.stringify({ sel: window.__game.world.editor.selection, unlocked: Object.values(window.__game.state.flavors).map((f) => f.unlocked) })));
  await p.evaluate(() => window.__game.world.editor.exit()); await p.waitForTimeout(300);
  // tafel kopen
  await openBS(); await p.waitForTimeout(500);
  await p.evaluate(() => document.querySelector('[data-tab="table"]').click()); await p.waitForTimeout(400);
  await p.screenshot({ path: 'shots/bs-table.png' });
  await p.evaluate(() => document.querySelector('.bs-card [data-n]').click()); await p.waitForTimeout(900);
  console.log('table', await p.evaluate(() => JSON.stringify({ sel: window.__game.world.editor.selection, paid: window.__game.state.buildPaid })));
  await p.evaluate(() => window.__game.world.editor.exit()); await p.waitForTimeout(12000);
  console.log('served', await p.evaluate(() => window.__game.state.stats.served), 'customers', await p.evaluate(() => window.__game.world.sim.customers.map((c) => c.state).join(',')));
  await p.screenshot({ path: 'shots/bs-after.png' });
  console.log('errors', errs);
  await b.close();
})();
