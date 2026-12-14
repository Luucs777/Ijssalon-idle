// Straat voor/na: normale camera, uitgezoomd, en de buurwinkels van dichtbij (390 px).
const { chromium } = require('playwright');
const TAG = process.env.TAG || 'voor';
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('http://localhost:4173/?debug&reset&nointro&hq&hour=14&season=' + (process.env.SEASON || 'zomer'));
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.evaluate(() => {
    const g = window.__game;
    g.state.G.tutDone = 1;
    g.state.G.tips = new Proxy({}, { get: () => 1 });
  });
  await p.waitForTimeout(4000);
  await p.screenshot({ path: `shots/art/straat-${TAG}-1.png` });
  // uitzoomen (muiswiel)
  await p.mouse.move(195, 420);
  for (let k = 0; k < 8; k++) await p.mouse.wheel(0, 120);
  await p.waitForTimeout(2500);
  await p.screenshot({ path: `shots/art/straat-${TAG}-2.png` });
  // naar links schuiven: de buurwinkels
  await p.mouse.move(80, 500);
  await p.mouse.down();
  await p.mouse.move(330, 500, { steps: 10 });
  await p.mouse.up();
  await p.waitForTimeout(2500);
  await p.screenshot({ path: `shots/art/straat-${TAG}-3.png` });
  console.log('errors', errs);
  await b.close();
})();
