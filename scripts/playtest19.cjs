// Speeltest: tuinterras kopen + foto-modus
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['Pixel 7'], acceptDownloads: true });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('http://localhost:4173/?debug&reset&all&instant');
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.waitForTimeout(1000);
  await p.evaluate(() => { const s = window.__game.state; s.buildPaid.hall = 1e9; s.money = 1e6; });
  await p.waitForTimeout(2500);
  await p.goto('http://localhost:4173/?debug&all&instant');
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.waitForTimeout(1200);
  await p.evaluate(() => document.querySelector('.tabs [data-view="inside"]')?.click());
  await p.waitForTimeout(800);
  await p.evaluate(() => window.__game.world.editor.enter());
  await p.waitForTimeout(800);
  await p.evaluate(() => document.querySelector('[data-cat="ruimte"]').click());
  await p.waitForTimeout(300);
  await p.screenshot({ path: 'shots/tuin-before.png' });
  await p.evaluate(() => document.querySelector('[data-exp]').click());
  await p.waitForTimeout(300);
  await p.evaluate(() => document.querySelector('[data-exp]').click());
  await p.waitForTimeout(500);
  const exp = await p.evaluate(() => JSON.stringify(window.__game.state.expansion));
  // decor op het tuinterras
  const z = await p.evaluate(async () => { const D = await import('/src/game/decor.js').catch(() => null); return null; });
  void z;
  await p.screenshot({ path: 'shots/tuin-after.png' });
  console.log('expansion', exp);
  // foto
  await p.evaluate(() => document.querySelector('[data-et="photo"]').click());
  await p.waitForTimeout(600);
  const dl = p.waitForEvent('download', { timeout: 5000 }).catch(() => null);
  await p.evaluate(() => document.querySelector('.ph-shot').click());
  const d = await dl;
  console.log('photo download', d ? d.suggestedFilename() : 'none', 'sprinkles', await p.evaluate(() => window.__game.state.G.sprinkles));
  await p.screenshot({ path: 'shots/photo.png' });
  console.log('errors', errs);
  await b.close();
})();
