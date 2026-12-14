// Effecten: glinstering bij een upgrade en stoom boven warme gerechten.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('http://localhost:4173/?debug&reset&nointro&hq&hour=14');
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.waitForTimeout(2500);
  await p.evaluate(() => { const g = window.__game; g.state.money = 999; g.state.G.tutDone = 1; g.eco.upgradeFlavor(g.state, Object.keys(g.state.flavors)[0]); });
  await p.evaluate(() => { const w = window.__game.world; window.__spk = setInterval(() => w.fx.sparkle(w.vitrines[0].scoopTop.clone().setY(1.6), 3, 0.7), 120); });
  await p.waitForTimeout(1500);
  console.log('overlay', await p.evaluate(() => window.__game.world.fx && document.title));
  await p.screenshot({ path: 'shots/art/fx-sparkle.png' });
  const n = await p.evaluate(() => { const g = window.__game, w = g.world; let s = 0; w.scene.traverse((o) => o.isSprite && s++); for (let i = 0; i < 6; i++) w.fx.steam(new g.world.V3(0, 1, 1 + i * 0.1)); return s; });
  await p.waitForTimeout(500);
  console.log(JSON.stringify({ sprites: n }));
  console.log('errors', errs);
  await b.close();
})();
