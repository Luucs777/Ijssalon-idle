// Rare gasten fotograferen: alle vijf naast elkaar in de rij.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'nl-NL' })).newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('http://localhost:4173/?debug&reset&nointro&hour=14&season=zomer');
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.waitForTimeout(2000);
  await p.evaluate(() => window.__game.hud.closeSheet?.());
  const r = await p.evaluate(() => {
    window.__game.state.served = 30;
    window.__weirdFast = true;
    window.__game.world.specials.forceWeird();
    return true;
  });
  // laat de specials-timer een paar keer afgaan
  for (let k = 0; k < 8; k++) await p.waitForTimeout(3000);
  const seen = await p.evaluate(() => Object.keys(window.__game.state.G.book?.visitors || {}).filter((v) => v.startsWith('weird.')));
  await p.screenshot({ path: 'shots/rare-gasten.png' });
  console.log(JSON.stringify({ seen, r }));
  console.log('errors', errs);
  await b.close();
})();
