// Startscherm: eigen kleuren (3 onderdelen, palet + vrije kiezer), live voorbeeld met naam, toegepast in het spel
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('http://localhost:4173/?debug&reset&start&nointro&hour=15');
  await p.waitForSelector('#start .st-card', { timeout: 60000 });
  await p.fill('#st-name', 'Zoet');
  const signTxt = await p.evaluate(() => document.querySelector('.pv-sign b').textContent);
  // snelle combinatie aardbei: bord licht? tekst moet leesbaar zijn
  await p.evaluate(() => document.querySelector('[data-slot="sign"] [data-col="#f5eee3"]').click());
  const txtCol = await p.evaluate(() => getComputedStyle(document.querySelector('.pv-sign')).color);
  await p.evaluate(() => document.querySelector('[data-slot="awning"] [data-col="#2f5d50"]').click());
  await p.evaluate(() => { const i = document.querySelector('[data-free="staff"]'); i.value = '#ff8800'; i.dispatchEvent(new Event('input', { bubbles: true })); });
  await p.waitForTimeout(300);
  await p.screenshot({ path: 'shots/start-colors.png', fullPage: true });
  await p.evaluate(() => document.querySelector('.st-next').click());
  await p.waitForTimeout(400);
  await p.evaluate(() => document.querySelector('.st-go').click());
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.waitForTimeout(2500);
  const brand = await p.evaluate(() => window.__game.root.G.brand);
  await p.screenshot({ path: 'shots/start-colors-game.png' });
  console.log(JSON.stringify({ signTxt, txtCol, brand }));
  console.log('errors', errs);
  await b.close();
})();
