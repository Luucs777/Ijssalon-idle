// Doorspeel-script eerste uur (390 px): per introstap een screenshot + stand
// (aantal klanten, open panelen, geld, tutorialstap). Controleert dat er 0 klanten zijn vóór "Open je zaak",
// dat de eerste klant een naam en een eigen moment krijgt, en daarna rustig opbouwt.
// Uitvoer: shots/eval/NN-stap.png en docs/playthrough.json
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'nl-NL' });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('dialog', (d) => d.accept());
  const log = [];
  let n = 0;
  const state = () =>
    p.evaluate(() => {
      const g = window.__game;
      if (!g) return { loading: true };
      const s = g.state;
      const open = [...document.querySelectorAll('.sheet.open, .modal:not([hidden]), .tut-final, #intro:not([hidden]), #start:not([hidden])')].map((e) => e.id || e.className.split(' ')[0]);
      return {
        tut: window.__tut?.id ?? 'klaar',
        klanten: g.world.sim.customers.length,
        open: s.opened,
        geholpen: s.served,
        geld: Math.round(s.money * 100) / 100,
        panelen: [...new Set(open)],
        tekstwolk: document.querySelector('.tut-bubble:not([hidden]) , .guide:not([hidden])')?.textContent?.trim().slice(0, 90) || '',
      };
    });
  const shot = async (name, extra = {}) => {
    n++;
    const file = `shots/eval/${String(n).padStart(2, '0')}-${name}.png`;
    await p.screenshot({ path: file });
    const st = await state();
    log.push({ n, stap: name, file, ...st, ...extra });
    console.log(n, name, JSON.stringify(st));
  };
  await p.goto('http://localhost:4173/?debug&reset&start&tut&hour=13');
  await p.waitForSelector('#intro', { timeout: 60000 });
  await p.waitForTimeout(1200);
  await shot('intro-1');
  for (let k = 0; k < 4; k++) {
    await p.waitForTimeout(800);
    await p.click('.intro-next');
    if (k === 1) await shot('intro-3');
  }
  await p.waitForSelector('#start .st-next', { timeout: 10000 });
  await shot('startscherm-naam');
  await p.click('#start .st-next');
  await p.waitForSelector('#start .st-go', { timeout: 10000 });
  await shot('startscherm-uiterlijk');
  await p.click('#start .st-go');
  await p.waitForFunction(() => window.__game && window.__tut, null, { timeout: 60000 });
  await p.waitForTimeout(2500);
  await shot('leeg-pand');
  const step = () => p.evaluate(() => window.__tut?.id ?? 'done');
  const tapHand = async () => {
    const pos = await p.evaluate(() => {
      const h = document.querySelector('.tut-hand');
      return h && !h.hidden ? { x: parseFloat(h.style.left), y: parseFloat(h.style.top) } : null;
    });
    if (pos) await p.touchscreen.tap(pos.x, pos.y);
    return !!pos;
  };
  const ORDER = ['key', 'buyVit', 'placeVit', 'build2', 'buyCnt', 'placeCnt', 'open', 'serve', 'cash', 'build', 'buyBoard', 'boardWait', 'placeBoard', 'vitrine', 'upgrade', 'decorShop', 'decorBuy', 'decorPlace'];
  const checks = {};
  for (const id of ORDER) {
    const t0 = Date.now();
    while (Date.now() - t0 < (id === 'boardWait' || id === 'placeBoard' ? 45000 : 20000) && (await step()) !== id) await p.waitForTimeout(200);
    if ((await step()) !== id) {
      log.push({ stap: id, nietBereikt: true });
      continue;
    }
    await p.waitForTimeout(700);
    if (id === 'open') checks.klantenVoorOpen = (await state()).klanten;
    await shot('tut-' + id);
    for (let k = 0; k < 16 && (await step()) === id; k++) {
      if (id !== 'boardWait') await tapHand();
      await p.waitForTimeout(id === 'boardWait' ? 2000 : 900);
      if (id === 'open' && k === 0) {
        // eerste klant: naam + ballon
        await p.waitForTimeout(2600);
        checks.eersteKlant = await p.evaluate(() => {
          const c = window.__game.world.sim.customers[0];
          return { aantal: window.__game.world.sim.customers.length, naam: c?.firstName || null, eerste: !!c?.first };
        });
        await shot('eerste-klant');
      }
    }
  }
  await shot('tutorial-klaar');
  await p.evaluate(() => document.querySelector('.tut-final .tf-go')?.click());
  await p.waitForTimeout(800);
  // daarna rustig opbouwen: klanten per halve minuut tellen (2,5 min spelen, in tijd versneld met de echte klok)
  const ramp = [];
  for (let k = 0; k < 5; k++) {
    await p.waitForTimeout(30000);
    const st = await state();
    ramp.push({ sec: (k + 1) * 30, klanten: st.klanten, geholpen: st.geholpen, geld: st.geld });
  }
  checks.opbouw = ramp;
  await shot('na-3-min');
  // een paar schermen uit het eerste uur
  const navs = await p.evaluate(() => [...document.querySelectorAll('#nav button')].map((b) => b.getAttribute('aria-label')));
  for (const label of navs.slice(0, 5)) {
    await p.evaluate((l) => [...document.querySelectorAll('#nav button')].find((b) => b.getAttribute('aria-label') === l)?.click(), label);
    await p.waitForTimeout(1100);
    await shot('scherm-' + label.toLowerCase().replace(/[^a-z]+/g, '-'));
    await p.evaluate(() => window.__game.hud.closeSheet?.());
    await p.keyboard.press('Escape');
    await p.waitForTimeout(600);
  }
  const out = { checks, stappen: log, fouten: errs };
  fs.writeFileSync('docs/playthrough.json', JSON.stringify(out, null, 1));
  console.log(JSON.stringify(checks, null, 1));
  console.log('errors', errs);
  await b.close();
})();
