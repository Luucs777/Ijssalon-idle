// Diepte: personeel met talenten, smakenatelier, seizoenen (winter geforceerd)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('http://localhost:4173/?debug&reset&all&instant&season=winter&hour=16');
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.waitForTimeout(1500);
  const R = {};
  await p.evaluate(() => { const s = window.__game.state; s.money = 50000; s.buildPaid.staff = 1e9; });
  // personeel: kandidaten
  await p.evaluate(() => window.__game.hud.openStaff()); await p.waitForTimeout(600);
  R.cands = await p.evaluate(() => [...document.querySelectorAll('.sf-cand b')].map((b) => b.textContent));
  await p.screenshot({ path: 'shots/staff-cands.png' });
  await p.evaluate(() => document.querySelector('[data-cand="0"]').click()); await p.waitForTimeout(500);
  await p.evaluate(() => document.querySelector('[data-cand="1"]')?.click()); await p.waitForTimeout(500);
  await p.evaluate(() => document.querySelector('[data-train="0"]')?.click()); await p.waitForTimeout(500);
  R.staff = await p.evaluate(() => JSON.stringify(window.__game.state.staff) + ' workers ' + window.__game.state.workers);
  await p.screenshot({ path: 'shots/staff-team.png' });
  await p.evaluate(() => window.__game.hud.closeSheet()); await p.waitForTimeout(300);
  // atelier
  await p.evaluate(() => window.__game.world && document.querySelector('#nav button[aria-label="Smakenatelier"]').click()); await p.waitForTimeout(600);
  for (const [k, v] of [['mix', 'kers'], ['top', 'slagroom']]) { await p.evaluate(([k, v]) => document.querySelector(`[data-k="${k}"][data-v="${v}"]`).click(), [k, v]); await p.waitForTimeout(150); }
  await p.evaluate(() => document.getElementById('cr-go').click()); await p.waitForTimeout(500);
  await p.screenshot({ path: 'shots/atelier.png' });
  R.creations = await p.evaluate(() => JSON.stringify(window.__game.root.G.creations) + ' menu ' + JSON.stringify(window.__game.state.creationMenu));
  await p.evaluate(() => window.__game.hud.closeSheet()); await p.waitForTimeout(300);
  // laten draaien: creaties besteld? seizoensopdracht telt?
  for (let k = 0; k < 20; k++) { await p.evaluate(() => { const s = window.__game.world.sim; const c = s.customers.find((c) => c.state === 'waiting' && !c.tapped); if (c) s.tapCustomer(c); }); await p.waitForTimeout(1000); }
  R.after = await p.evaluate(() => ({ sold: window.__game.state.stats.creationsSold || 0, quest: window.__game.root.G.seasonQuest, served: window.__game.state.served }));
  await p.screenshot({ path: 'shots/winter.png' });
  await p.evaluate(() => document.querySelector('.season-chip').click()); await p.waitForTimeout(500);
  await p.screenshot({ path: 'shots/season-sheet.png' });
  console.log(JSON.stringify(R, null, 1));
  console.log('errors', errs);
  await b.close();
})();
