// Taaltest: Engels (via browsertaal, zonder ?debug) en pseudo (±35% langer). Zoekt teksten die buiten hun knop/kaart lopen.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const errs = [];
  const res = {};
  for (const [tag, url, locale] of [
    ['en', 'http://localhost:4173/?reset&nointro&hour=13', 'en-US'],
    ['pseudo', 'http://localhost:4173/?debug&reset&nointro&hour=13&lang=pseudo', 'nl-NL'],
  ]) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errs.push(tag + ': ' + e.message));
    await p.goto(url);
    await p.waitForTimeout(9000);
    await p.screenshot({ path: `shots/lang-${tag}-0.png` });
    const shots = [['#nav button:nth-child(1)', 1], ['#nav button:nth-child(2)', 2], ['#nav button:nth-child(4)', 3]];
    for (const [sel, i] of shots) {
      await p.evaluate((s) => document.querySelector(s)?.click(), sel);
      await p.waitForTimeout(1200);
      await p.screenshot({ path: `shots/lang-${tag}-${i}.png` });
      // overloop: elementen waarvan de tekst breder is dan de doos
      const over = await p.evaluate(() =>
        [...document.querySelectorAll('button, .bs-card b, .row b, h2, h3, .goal-title, small')]
          .filter((e) => e.offsetParent && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflow !== 'visible')
          .map((e) => e.textContent.trim().slice(0, 40))
          .slice(0, 8),
      );
      (res[tag] = res[tag] || []).push(...over);
      await p.keyboard.press('Escape');
      await p.evaluate(() => document.querySelector('.sheet-close, .sheet .close, [data-close]')?.click());
      await p.waitForTimeout(500);
    }
    res[tag + 'Lang'] = await p.evaluate(() => document.documentElement.lang + ' | ' + document.querySelector('#money')?.textContent);
    await ctx.close();
  }
  console.log(JSON.stringify(res, null, 1));
  console.log('errors', errs);
  await b.close();
})();
