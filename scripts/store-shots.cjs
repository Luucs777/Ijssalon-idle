// Play Store-screenshots (1080×1920, 9:16) met een kort opschrift, in NL en EN.
const { chromium } = require('playwright');
const fs = require('fs');
const CAP = {
  nl: ['Jouw eigen ijssalon aan de gracht', 'Bouw en richt alles zelf in', 'Personeel, smaken en klussen', 'De ijscokar komt langs', 'Een tweede zaak aan de kust', 'Blijft verdienen als je weg bent'],
  en: ['Your own canal-side ice cream shop', 'Build and decorate it your way', 'Staff, flavours and jobs', 'The ice cream cart drops by', 'A second shop by the sea', 'Keeps earning while you are away'],
};
(async () => {
  const b = await chromium.launch();
  const errs = [];
  fs.mkdirSync('store/screenshots', { recursive: true });
  for (const lang of ['nl', 'en']) {
    const ctx = await b.newContext({ viewport: { width: 405, height: 720 }, deviceScaleFactor: 1080 / 405, locale: lang === 'nl' ? 'nl-NL' : 'en-GB' });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errs.push(e.message));
    const caption = async (i) =>
      p.evaluate((txt) => {
        document.getElementById('store-cap')?.remove();
        const d = document.createElement('div');
        d.id = 'store-cap';
        d.textContent = txt;
        d.style.cssText = 'position:fixed;left:14px;right:14px;top:10px;z-index:99999;padding:14px 16px;border-radius:20px;background:#C9735C;color:#fff;font:700 24px Outfit,sans-serif;text-align:center;box-shadow:0 6px 0 #8a4a38,0 10px 24px rgba(0,0,0,.25);line-height:1.2';
        document.body.appendChild(d);
        document.querySelectorAll('.goal,.status-row,.manager,.next,.next-reopen,.toast').forEach((e) => (e.style.visibility = 'hidden'));
      }, CAP[lang][i]);
    const clean = () => p.evaluate(() => { document.querySelectorAll('.goal,.status-row').forEach((e) => (e.style.visibility = '')); });
    const setup = async (extra = '') => {
      await p.goto(`http://localhost:4173/?debug&reset&nointro&hour=15&season=zomer&lang=${lang}${extra}`);
      await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
      await p.evaluate(() => {
        const g = window.__game, s = g.state;
        s.G.tutDone = 1;
        s.G.tips = new Proxy({}, { get: () => 1 });
        s.money = 4800;
        for (const id of ['board', 'verbouw', 'tafel1', 'tafel2', 'staff']) s.buildPaid[id] = 1e12;
        g.saveNow();
      });
      await p.goto(`http://localhost:4173/?debug&nointro&hour=15&season=zomer&lang=${lang}${extra}`);
      await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
      await p.waitForTimeout(2500);
      await p.evaluate(() => window.__game.hud.closeSheet?.());
    };
    // 1 drukte
    await setup();
    for (let k = 0; k < 7; k++) {
      await p.evaluate(() => window.__game.world.sim.spawn(true, { force: true }));
      await p.waitForTimeout(1200);
    }
    await p.waitForTimeout(6000);
    await caption(0);
    await p.screenshot({ path: `store/screenshots/${lang}-1-zaak.png` });
    await clean();
    // 2 bouwen
    await p.evaluate(() => [...document.querySelectorAll('#nav button')][0]?.click());
    await p.waitForTimeout(1500);
    await caption(1);
    await p.screenshot({ path: `store/screenshots/${lang}-2-bouwen.png` });
    await clean();
    await p.evaluate(() => window.__game.hud.closeSheet());
    // 3 vandaag (lab/dagelijks/klussen)
    await p.evaluate(() => [...document.querySelectorAll('#nav button')].find((b) => /Vandaag|Today/.test(b.getAttribute('aria-label')))?.click());
    await p.waitForTimeout(1500);
    await caption(2);
    await p.screenshot({ path: `store/screenshots/${lang}-3-vandaag.png` });
    await clean();
    await p.evaluate(() => window.__game.hud.closeSheet());
    // 4 ijscokar
    await p.evaluate(() => window.__game.world.specials.forceVan(1));
    await p.mouse.move(200, 360);
    for (let k = 0; k < 2; k++) await p.mouse.wheel(0, 120);
    await p.mouse.move(200, 600);
    await p.mouse.down();
    await p.mouse.move(200, 330, { steps: 8 });
    await p.mouse.up();
    await p.waitForTimeout(6500);
    await caption(3);
    await p.screenshot({ path: `store/screenshots/${lang}-4-ijscokar.png` });
    // 5 kust
    await p.evaluate(() => {
      const g = window.__game;
      if (!g.root.G.unlocked.includes('strand')) g.root.G.unlocked.push('strand');
      g.meta.travel(g.root, 'strand');
      g.saveNow();
    });
    await p.goto(`http://localhost:4173/?debug&nointro&hour=15&season=zomer&lang=${lang}`);
    await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
    await p.waitForTimeout(2500);
    await p.evaluate(() => window.__game.hud.closeSheet?.());
    for (let k = 0; k < 5; k++) {
      await p.evaluate(() => window.__game.world.sim.spawn(true, { force: true }));
      await p.waitForTimeout(1200);
    }
    await p.waitForTimeout(3000);
    // camera iets naar het strand: vlonder, boulevard en zee in beeld
    await p.mouse.move(200, 360);
    for (let k = 0; k < 3; k++) await p.mouse.wheel(0, 120);
    await p.mouse.move(200, 620);
    await p.mouse.down();
    await p.mouse.move(200, 300, { steps: 8 });
    await p.mouse.up();
    await p.waitForTimeout(3000);
    await caption(4);
    await p.screenshot({ path: `store/screenshots/${lang}-5-kust.png` });
    await clean();
    // 6 mijn zaken
    await p.evaluate(() => document.querySelector('.tabs [data-view="empire"]')?.click());
    await p.waitForTimeout(1800);
    await caption(5);
    await p.screenshot({ path: `store/screenshots/${lang}-6-mijnzaken.png` });
    await ctx.close();
  }
  console.log('errors', errs);
  await b.close();
})();
