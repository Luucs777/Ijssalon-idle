// Kat vrijspelen: nieuwe start zonder kat; op dag 2 na Zaak vergroten 3 bezoekjes, dan "Mag hij blijven?".
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('http://localhost:4173/?debug&reset&nointro&hq&hour=14');
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.waitForTimeout(1500);
  const R = {};
  R.start = await p.evaluate(() => window.__game.world.pets.catMode());
  await p.evaluate(() => {
    const g = window.__game, s = g.state;
    s.G.tutDone = 1;
    const d = new Date(Date.now() - 2 * 864e5);
    s.G.firstDay = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    s.buildPaid.verbouw = 1e9;
  });
  for (let k = 1; k <= 3; k++) {
    await p.evaluate(() => { window.__game.state.G.pet.next = 0; window.__game.pet.check(); });
    await p.waitForTimeout(600);
    R['seen' + k] = await p.evaluate(() => ({ mode: window.__game.world.pets.catMode(), n: window.__game.state.G.pet.sightings }));
    if (k < 3) await p.evaluate(() => { const P = window.__game.state.G.pet; window.__game.world.pets.setCatMode('hidden', window.__game.world.V3 && new window.__game.world.V3(5.5, 0, 2)); });
  }
  await p.waitForTimeout(2500);
  await p.screenshot({ path: 'shots/pet-stray.png' });
  // eerst openstaande kaartjes (cadeaus van de eerste maand) wegklikken: pop-ups stapelen nooit
  for (let k = 0; k < 8 && (await p.$('#rm-ok')); k++) {
    await p.evaluate(() => [...document.querySelectorAll('#rm-ok')].pop().click());
    await p.waitForTimeout(900);
  }
  await p.evaluate(() => window.__game.bus.emit('strayTap'));
  await p.waitForTimeout(900);
  await p.screenshot({ path: 'shots/pet-ask.png' });
  await p.click('.pet-b:nth-child(2)', { force: true });
  await p.click('#pet-yes', { force: true });
  await p.waitForTimeout(800);
  R.after = await p.evaluate(() => ({ mode: window.__game.world.pets.catMode(), pet: window.__game.state.G.pet }));
  console.log(JSON.stringify(R));
  console.log('errors', errs);
  await b.close();
})();
