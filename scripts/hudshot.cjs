// HUD-overzicht met alle functies vrij (?all), 390 px: welke knoppen staan er in beeld?
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'nl-NL' })).newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  const tag = process.env.TAG || 'na';
  await p.goto('http://localhost:4173/?debug&reset&nointro&all&tut&hour=14&event=markt');
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.evaluate(() => {
    const g = window.__game;
    g.state.G.tutDone = 1;
    g.state.opened = true;
    g.state.placed = { vit0: true, cnt0: true };
    g.state.G.sprinkles = 120;
    g.state.money = 52000;
    g.bus.emit('save');
  });
  await p.goto('http://localhost:4173/?debug&nointro&all&tut&hour=14&event=markt');
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.waitForTimeout(5000);
  await p.evaluate(() => window.__game.hud.closeSheet?.());
  await p.waitForTimeout(1500);
  await p.screenshot({ path: `shots/hud-${tag}.png` });
  const nav = await p.evaluate(() => [...document.querySelectorAll('#nav button')].filter((b) => b.offsetParent && !b.classList.contains('feature-off')).map((b) => b.getAttribute('aria-label')));
  // Vandaag openen en van tab wisselen
  await p.evaluate(() => [...document.querySelectorAll('#nav button')].find((b) => b.getAttribute('aria-label') === 'Vandaag')?.click());
  await p.waitForTimeout(1200);
  await p.screenshot({ path: `shots/hud-${tag}-vandaag.png` });
  const tabs = await p.evaluate(() => [...document.querySelectorAll('#sheet-tabs button')].map((b) => b.textContent));
  await p.evaluate(() => document.querySelectorAll('#sheet-tabs button')[1]?.click());
  await p.waitForTimeout(900);
  const title2 = await p.evaluate(() => document.getElementById('sheet-title').textContent);
  await p.evaluate(() => window.__game.hud.closeSheet());
  await p.waitForTimeout(600);
  await p.click('#sprinkle-pill');
  await p.waitForTimeout(1200);
  await p.screenshot({ path: `shots/hud-${tag}-winkel.png` });
  const shopTabs = await p.evaluate(() => [...document.querySelectorAll('#sheet-tabs button')].map((b) => b.textContent));
  console.log(JSON.stringify({ nav, tabs, title2, shopTabs }));
  console.log('errors', errs);
  await b.close();
})();
