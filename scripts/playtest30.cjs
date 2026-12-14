// Volledig traject voor een nieuwe speler op 390 px: intro → startscherm → tutorial (klant, afrekenen,
// stoepbord kopen + neerzetten, vitrine verbeteren, plantje kopen + neerzetten) → inrichten → beloning.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('dialog', (d) => d.accept());
  const R = { steps: [] };
  await p.goto('http://localhost:4173/?debug&reset&start&tut&hour=13');
  // intro
  await p.waitForSelector('#intro', { timeout: 60000 });
  for (let k = 0; k < 4; k++) {
    await p.waitForTimeout(900);
    R['intro' + k] = await p.evaluate(() => document.querySelector('.intro-txt').textContent);
    await p.screenshot({ path: `shots/intro-${k + 1}.png` });
    await p.click('.intro-next');
  }
  // startscherm
  await p.waitForSelector('#start .st-next', { timeout: 10000 });
  await p.click('#start .st-next');
  await p.waitForSelector('#start .st-go', { timeout: 10000 });
  await p.click('#start .st-go');
  await p.waitForFunction(() => window.__game && window.__tut, null, { timeout: 60000 });
  await p.waitForTimeout(2500);
  const step = () => p.evaluate(() => window.__tut.id ?? 'done');
  const note = async (tag) => {
    const s = await step();
    const info = await p.evaluate(() => ({ txt: document.querySelector('.tut-txt')?.textContent, hand: !document.querySelector('.tut-hand')?.hidden }));
    R.steps.push({ tag, step: s, ...info });
    return s;
  };
  const shot = (n) => p.screenshot({ path: `shots/tut-${n}.png` });
  const tapEl = async (sel) => {
    const el = await p.$(sel);
    if (!el) return false;
    try {
      await el.click({ timeout: 3000, force: true });
    } catch {
      R.steps.push({ miss: sel });
      return false;
    }
    return true;
  };
  // tik met de echte vinger op het scherm waar de wijzer staat
  const tapHand = async () => {
    const pos = await p.evaluate(() => {
      const h = document.querySelector('.tut-hand');
      return h && !h.hidden ? { x: parseFloat(h.style.left), y: parseFloat(h.style.top) } : null;
    });
    if (pos) await p.touchscreen.tap(pos.x, pos.y);
    return !!pos;
  };
  const waitStep = async (id, ms = 15000) => {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) {
      if ((await step()) === id) return true;
      await p.waitForTimeout(200);
    }
    return false;
  };
  const ORDER = ['serve', 'cash', 'build', 'buyBoard', 'placeBoard', 'vitrine', 'upgrade', 'decorShop', 'decorBuy', 'decorPlace', 'editOpen', 'editPick', 'editMove', 'editSave'];
  let n = 0;
  for (const id of ORDER) {
    n++;
    const ok = await waitStep(id, id === 'placeBoard' ? 45000 : 20000);
    await p.waitForTimeout(900);
    await note(id + (ok ? '' : ' (niet bereikt)'));
    await shot(n + '-' + id);
    for (let k = 0; k < 14 && (await step()) === id; k++) {
      if (['placeBoard', 'decorPlace', 'editSave'].includes(id)) await tapEl('.edit-top [data-et="done"]');
      else if (id === 'editMove') {
        const sel = await p.evaluate(() => {
          const g = window.__game;
          const s = g.world.editor.selection;
          if (!s) return null;
          if (s.kind !== 'decor') return { kind: s.kind };
          return g.world.toScreen(new g.world.V3(s.p.x, 0, s.p.z));
        });
        if (sel && sel.kind) R.steps.push({ selKind: sel.kind });
        if (sel && !sel.kind) {
          await p.mouse.move(sel.x, sel.y);
          await p.mouse.down();
          const dx = [7, -7, 0, 0][k % 4], dy = [0, 0, 5, -5][k % 4];
          for (let j = 1; j <= 8; j++) await p.mouse.move(sel.x + j * dx, sel.y + j * dy);
          await p.mouse.up();
        }
      } else await tapHand();
      await p.waitForTimeout(900);
    }
  }
  await p.waitForTimeout(800);
  R.final = await p.evaluate(() => ({ tut: window.__tut?.id, edit: window.__game.world.editor.active, sel: window.__game.world.editor.selection?.kind, shown: !!document.querySelector('.tut-final'), done: window.__game.root.G.tutDone, sprinkles: window.__game.root.G.sprinkles, board: window.__game.state.layout.some((q) => q.item === 'stoepbord'), lvl: window.__game.state.flavors[Object.keys(window.__game.state.flavors)[0]].level }));
  await shot('15-final');
  await tapEl('.tf-go');
  await p.waitForTimeout(1200);
  await shot('16-free');
  R.after = await p.evaluate(() => ({ next: !!document.querySelector('.next:not([hidden])'), tutOn: document.getElementById('hud').classList.contains('tut-on') }));
  console.log(JSON.stringify(R, null, 1));
  console.log('errors', errs);
  await b.close();
})();
