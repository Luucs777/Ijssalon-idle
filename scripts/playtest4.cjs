// Speeltest: alle menu's openen + naar het winter-event reizen.
const { chromium, devices } = require('playwright');
const out = process.argv[3] || 'screens';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ ...devices['iPhone 13'] })).newPage();
  p.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  await p.goto(process.argv[2] || 'http://localhost:4173/?debug&reset');
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.evaluate(() => { const G = window.__game.root.G; G.ingredients = { kers: 2, slagroom: 2, hagelslag: 1 }; G.sprinkles = 25; });
  const names = ['map', 'stars', 'lab', 'daily', 'wardrobe', 'shop'];
  for (let i = 0; i < names.length; i++) {
    await p.click(`#nav button:nth-child(${i + 1})`);
    await p.waitForTimeout(600);
    await p.screenshot({ path: `${out}/m-${names[i]}.png` });
    if (names[i] === 'lab') {
      await p.click('[data-rec="kersenkroon"]');
      await p.waitForTimeout(400);
    }
    if (names[i] === 'daily') {
      await p.click('[data-cal]');
      await p.waitForTimeout(300);
    }
    await p.click('#sheet-close');
    await p.waitForTimeout(400);
  }
  console.log('recipes', JSON.stringify(await p.evaluate(() => window.__game.root.G.recipes)), 'sprinkles', await p.evaluate(() => window.__game.root.G.sprinkles));
  // naar winter-event
  await p.click('#nav button:nth-child(1)');
  await p.waitForTimeout(500);
  const ev = await p.$('[data-loc="event:winter"]');
  if (ev) {
    await ev.click();
    await p.waitForTimeout(300);
    await p.click('[data-act="travel"]');
    await p.waitForFunction(() => window.__game && window.__game.root.current === 'event:winter', null, { timeout: 60000 });
    await p.waitForTimeout(4000);
    await p.screenshot({ path: `${out}/m-winter.png` });
    console.log('event flavors', Object.keys(await p.evaluate(() => window.__game.state.flavors)));
  } else console.log('geen winter-event op de kaart');
  await b.close();
})();
