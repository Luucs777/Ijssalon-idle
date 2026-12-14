// Lege start + verplichte-tik-tutorial (390 px): elke stap eerst ernaast tikken (mag niets doen),
// dan op de wijzer. Halverwege herladen: je gaat verder bij dezelfde stap.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('dialog', (d) => d.accept());
  const R = { steps: [], misses: [] };
  await p.goto('http://localhost:4173/?debug&reset&start&tut&hour=13');
  await p.waitForSelector('#intro', { timeout: 60000 });
  for (let k = 0; k < 4; k++) {
    await p.waitForTimeout(800);
    await p.click('.intro-next');
  }
  await p.waitForSelector('#start .st-next', { timeout: 10000 });
  await p.click('#start .st-next');
  await p.waitForSelector('#start .st-go', { timeout: 10000 });
  await p.click('#start .st-go');
  await p.waitForFunction(() => window.__game && window.__tut, null, { timeout: 60000 });
  await p.waitForTimeout(2500);
  R.empty = await p.evaluate(() => ({ opened: window.__game.state.opened, placed: window.__game.state.placed, customers: window.__game.world.sim.customers.length, tafel1: !!window.__game.state.buildPaid.tafel1 }));
  await p.screenshot({ path: 'shots/empty-0.png' });
  const step = () => p.evaluate(() => window.__tut.id ?? 'done');
  const snap = () => p.evaluate(() => ({ s: window.__tut.id, sheet: window.__game.hud.sheetKind?.() || null, ed: window.__game.world.editor.active }));
  const tapHand = async () => {
    const pos = await p.evaluate(() => {
      const h = document.querySelector('.tut-hand');
      return h && !h.hidden ? { x: parseFloat(h.style.left), y: parseFloat(h.style.top) } : null;
    });
    if (pos) await p.touchscreen.tap(pos.x, pos.y);
    return !!pos;
  };
  const waitStep = async (id, ms) => {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) {
      if ((await step()) === id) return true;
      await p.waitForTimeout(200);
    }
    return false;
  };
  const ORDER = ['key', 'buyVit', 'placeVit', 'build2', 'buyCnt', 'placeCnt', 'open', 'serve', 'cash', 'build', 'buyBoard', 'boardWait', 'placeBoard', 'vitrine', 'upgrade', 'decorShop', 'decorBuy', 'decorPlace'];
  const CANVAS = ['placeVit', 'placeCnt', 'serve', 'cash', 'boardWait', 'placeBoard', 'vitrine', 'decorPlace'];
  let reloaded = false;
  for (const id of ORDER) {
    const ok = await waitStep(id, id === 'boardWait' || id === 'placeBoard' ? 45000 : 20000);
    await p.waitForTimeout(700);
    R.steps.push(id + (ok ? '' : ' (niet bereikt)'));
    if (!ok) continue;
    // ernaast tikken (linksonder, in de lucht/HUD-loos gebied): stap en panelen moeten gelijk blijven
    if (!CANVAS.includes(id)) {
      const before = await snap();
      await p.touchscreen.tap(30, 700);
      await p.touchscreen.tap(360, 300);
      await p.waitForTimeout(400);
      const after = await snap();
      if (JSON.stringify(before) !== JSON.stringify(after)) R.misses.push({ id, before, after });
    }
    await p.screenshot({ path: `shots/empty-${id}.png` });
    // halverwege herladen (na het neerzetten van de vitrine)
    if (id === 'build2' && !reloaded) {
      reloaded = true;
      await p.evaluate(() => window.__game.bus.emit('save'));
      await p.goto('http://localhost:4173/?debug&start&tut&hour=13');
      await p.waitForFunction(() => window.__game && window.__tut, null, { timeout: 60000 });
      await p.waitForTimeout(2000);
      R.afterReload = await p.evaluate(() => ({ step: window.__tut.id, vit0: window.__game.state.placed.vit0 }));
    }
    for (let k = 0; k < 16 && (await step()) === id; k++) {
      if (id !== 'boardWait') await tapHand();
      await p.waitForTimeout(id === 'boardWait' ? 2000 : 900);
    }
  }
  R.final = await p.evaluate(() => ({ tut: window.__tut?.id, shown: !!document.querySelector('.tut-final'), opened: window.__game.state.opened, served: window.__game.state.served }));
  await p.screenshot({ path: 'shots/empty-final.png' });
  console.log(JSON.stringify(R, null, 1));
  console.log('errors', errs);
  await b.close();
})();
