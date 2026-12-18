// Kust-locatie (tweede zaak) fotograferen: G.unlocked + reizen, dan de zaak open en ingericht.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'nl-NL' })).newPage();
  const errs = [];
  p.on('pageerror', (e) => (errs.push(e.message), console.log('PAGEERR', e.message, (e.stack || '').split('\n').slice(0, 4).join(' | '))));
  const tag = process.env.TAG || 'na';
  await p.goto('http://localhost:4173/?debug&reset&nointro&hour=14&season=zomer');
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.evaluate(() => {
    const g = window.__game;
    g.state.G.tutDone = 1;
    if (!g.root.G.unlocked.includes('piazza')) g.root.G.unlocked.push('piazza');
    g.root.locs[g.root.current] = g.state;
    g.root.current = 'piazza';
    g.bus.emit('save');
    window.__saveNow?.();
  });
  await p.goto('http://localhost:4173/?debug&nointro&hour=14&season=zomer');
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.waitForTimeout(3000);
  await p.evaluate(() => window.__game.hud.closeSheet?.());
  await p.waitForTimeout(6000);
  const info = await p.evaluate(() => ({ cur: window.__game.root.current, flavors: Object.keys(window.__game.state.flavors) }));
  await p.screenshot({ path: `shots/piazza-${tag}.png` });
  // uitzoomen voor overzicht
  await p.mouse.move(195, 420);
  for (let k = 0; k < 6; k++) await p.mouse.wheel(0, 150);
  await p.waitForTimeout(2500);
  await p.screenshot({ path: `shots/piazza-${tag}-wijd.png` });
  // naar het strand kijken
  await p.mouse.move(195, 700);
  await p.mouse.down();
  await p.mouse.move(195, 250, { steps: 10 });
  await p.mouse.up();
  await p.waitForTimeout(2500);
  await p.screenshot({ path: `shots/piazza-${tag}-strand.png` });
  await p.mouse.move(60, 400);
  await p.mouse.down();
  await p.mouse.move(380, 500, { steps: 10 });
  await p.mouse.up();
  await p.waitForTimeout(2500);
  await p.screenshot({ path: `shots/piazza-${tag}-links.png` });
  console.log(JSON.stringify(info));
  console.log('errors', errs);
  await b.close();
})();
