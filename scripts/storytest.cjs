// Verhaal + imperium + vitrine-upgrades op 412 px (Android-breedte).
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ ...devices['Pixel 7'], locale: 'nl-NL' });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('http://localhost:4173/?reset&lang=nl');
  await p.waitForSelector('#intro', { timeout: 60000 });
  for (let i = 0; i < 4; i++) { await p.waitForTimeout(1100); await p.screenshot({ path: `shots/story-intro${i + 1}.png` }); await p.click('.intro-next'); }
  await ctx.close();
  const c2 = await b.newContext({ ...devices['Pixel 7'], locale: 'nl-NL' });
  const q = await c2.newPage();
  q.on('pageerror', (e) => errs.push(e.message));
  await q.goto('http://localhost:4173/?debug&reset&lang=nl');
  await q.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await q.evaluate(() => { const s = window.__game.state; s.goal = 12; s.money = 5000; const f = Object.keys(s.flavors)[0]; s.flavors[f].level = 9; });
  await q.waitForTimeout(1500);
  await q.click('#goal-chapter');
  await q.waitForTimeout(1500);
  await q.screenshot({ path: 'shots/story-empire-modal.png' });
  const res = {};
  await q.evaluate(() => document.querySelector('[data-close]')?.click());
  await q.waitForTimeout(500);
  await q.evaluate(() => window.__game.hud.openVitrine(Object.keys(window.__game.state.flavors)[0]));
  await q.waitForTimeout(1200);
  await q.screenshot({ path: 'shots/vitrine-new.png' });
  res.before = await q.evaluate(() => { const s = window.__game.state, id = Object.keys(s.flavors)[0]; return { price: window.__game.eco.priceOf(s, id), tubs: s.flavors[id].tubs || 1 }; });
  await q.click('[data-act="tub"]');
  await q.waitForTimeout(400);
  res.afterTub = await q.evaluate(() => { const s = window.__game.state, id = Object.keys(s.flavors)[0]; return { tubs: s.flavors[id].tubs, money: Math.round(s.money) }; });
  await q.evaluate(() => { const s = window.__game.state; s.flavors[Object.keys(s.flavors)[0]].level = 10; window.__game.hud.openVitrine(Object.keys(s.flavors)[0]); });
  await q.waitForTimeout(600);
  const hasRec = await q.$('[data-act="recipe"]');
  if (hasRec) { await hasRec.click(); await q.waitForTimeout(400); }
  res.afterRecipe = await q.evaluate(() => { const s = window.__game.state, id = Object.keys(s.flavors)[0]; return { recipe: s.flavors[id].recipe, price: window.__game.eco.priceOf(s, id) }; });
  await q.screenshot({ path: 'shots/vitrine-new2.png' });
  console.log(JSON.stringify({ res, errs }));
  await b.close();
})();
