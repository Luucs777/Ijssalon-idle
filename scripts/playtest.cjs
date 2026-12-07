// Speeltest: opent het spel, tikt op klanten en geld, en maakt screenshots onderweg.
// Gebruik: node scripts/playtest.cjs [url] [outdir]
const { chromium, devices } = require('playwright');
const url = process.argv[2] || 'http://localhost:4173/?debug&reset';
const out = process.argv[3] || 'screens';
(async () => {
  require('fs').mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  const page = await ctx.newPage();
  page.on('console', (m) => m.type() === 'error' && console.log('error:', m.text()));
  page.on('pageerror', (e) => console.log('PAGEERROR:', e.message));
  await page.goto(url);
  await page.waitForTimeout(4500);
  await page.screenshot({ path: `${out}/1-start.png` });
  const tapWorld = async (fnBody, timeout = 15000) => {
    const t0 = Date.now();
    let p = null;
    while (!p && Date.now() - t0 < timeout) {
      p = await page.evaluate(fnBody);
      if (!p) await page.waitForTimeout(250);
    }
    if (p) await page.mouse.click(p.x, p.y);
    return p;
  };
  // tik op de wachtende klant (via de uitleg-wijzer positie)
  for (let i = 0; i < 3; i++) {
    const p = await tapWorld(() => window.__game.world.tutorialTarget(0));
    console.log('tap customer', p && Math.round(p.x), p && Math.round(p.y));
    await page.waitForTimeout(700);
  }
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${out}/2-serving.png` });
  await page.waitForFunction(() => window.__game.state.counterCash.some((a) => a > 0), null, { timeout: 30000 });
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${out}/3-cash.png` });
  for (let i = 0; i < 3; i++) {
    const p = await tapWorld(() => window.__game.world.tutorialTarget(1));
    console.log('tap cash', !!p);
    await page.waitForTimeout(400);
  }
  await page.waitForTimeout(900);
  const st = await page.evaluate(() => ({ money: window.__game.state.money, served: window.__game.state.served, tut: window.__game.state.tutorial }));
  console.log('state', JSON.stringify(st));
  await page.screenshot({ path: `${out}/4-collected.png` });
  // geef geld en neem personeel aan, open vitrine
  await page.evaluate(() => { const g = window.__game; g.state.money += 600; });
  await page.click('#hire');
  await page.waitForTimeout(300);
  await page.click('#hire');
  await page.waitForTimeout(4000);
  await page.screenshot({ path: `${out}/5-staff.png` });
  const v = await page.evaluate(() => window.__game.world.tutorialTarget(3));
  if (v) await page.mouse.click(v.x, v.y);
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${out}/6-sheet.png` });
  await page.click('#sheet-buy');
  await page.waitForTimeout(600);
  await page.click('#sheet-close');
  await page.waitForTimeout(6000);
  await page.screenshot({ path: `${out}/7-busy.png` });
  const st2 = await page.evaluate(() => ({ money: Math.round(window.__game.state.money), served: window.__game.state.served, workers: window.__game.state.workers, flavors: window.__game.state.flavors }));
  console.log('state2', JSON.stringify(st2));
  await browser.close();
})();
