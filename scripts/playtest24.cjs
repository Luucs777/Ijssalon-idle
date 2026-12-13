// Speeltest: upgrades per object (toonbank, tafel) + avondlicht
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('http://localhost:4173/?debug&reset&all&instant&hour=20');
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.waitForTimeout(1500);
  await p.evaluate(() => { window.__game.state.money = 20000; });
  await p.evaluate(() => [...document.querySelectorAll('#nav button')].find((x) => x.getAttribute('aria-label') === 'Bouwen').click());
  await p.waitForTimeout(500);
  await p.evaluate(() => document.querySelector('[data-tab="table"]').click()); await p.waitForTimeout(300);
  await p.evaluate(() => document.querySelector('.bs-card [data-n]').click()); await p.waitForTimeout(800);
  await p.evaluate(() => window.__game.world.editor.exit()); await p.waitForTimeout(400);
  // toonbank-paneel, 4× opwaarderen
  await p.evaluate(() => window.__game.bus.emit('openObj', 'cnt', 0)); await p.waitForTimeout(500);
  for (let k = 0; k < 4; k++) { await p.evaluate(() => document.getElementById('obj-up').click()); await p.waitForTimeout(250); }
  await p.screenshot({ path: 'shots/obj-cnt.png' });
  await p.evaluate(() => window.__game.hud.closeSheet()); await p.waitForTimeout(300);
  // tafel naar luxe
  await p.evaluate(() => window.__game.bus.emit('openObj', 'table', 0)); await p.waitForTimeout(500);
  for (let k = 0; k < 2; k++) { await p.evaluate(() => document.getElementById('obj-up').click()); await p.waitForTimeout(250); }
  await p.evaluate(() => window.__game.hud.closeSheet()); await p.waitForTimeout(900);
  console.log(await p.evaluate(() => JSON.stringify(window.__game.state.objLvl)));
  await p.screenshot({ path: 'shots/obj-world.png' });
  console.log('errors', errs);
  await b.close();
})();
