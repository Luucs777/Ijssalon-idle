// Eerste minuten op 390 px: klanten helpen, geld ophalen, 'Volgende stap' wijst de weg (koopt niet zelf),
// kopen in de bouwwinkel, zelf neerzetten, eerste upgrade. Met de tips van Sanne.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('http://localhost:4173/?debug&reset&hour=13');
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  const R = { tips: [] };
  const tip = async () => {
    const txt = await p.evaluate(() => { const c = document.querySelector('.manager'); return c && !c.hidden ? document.getElementById('mgr-say').textContent : null; });
    if (txt && !R.tips.includes(txt)) R.tips.push(txt);
    await p.evaluate(() => document.querySelector('.manager:not([hidden])')?.click());
  };
  await p.waitForTimeout(2500); await tip();
  // 1. klanten helpen door te tikken
  for (let k = 0; k < 14; k++) {
    await p.evaluate(() => { const s = window.__game.world.sim; const c = s.customers.find((c) => c.state === 'waiting' && !c.tapped); if (c) s.tapCustomer(c); });
    await p.waitForTimeout(900); await tip();
  }
  R.served = await p.evaluate(() => window.__game.state.served);
  // 2. geld ophalen van de toonbank
  R.cashBefore = await p.evaluate(() => window.__game.state.counterCash.reduce((a, b) => a + b, 0));
  await p.evaluate(() => { const g = window.__game; g.state.counterCash.forEach((a, i) => a > 0 && g.eco.collectCounterCash(g.state, i)); });
  R.money = await p.evaluate(() => window.__game.state.money);
  await p.waitForTimeout(600); await tip();
  // 3. 'Volgende stap' tikken: opent de winkel en markeert het juiste item, zonder te kopen
  const before = await p.evaluate(() => window.__game.state.money);
  await p.evaluate(() => document.querySelector('.next')?.click());
  await p.waitForTimeout(1200);
  R.guide = await p.evaluate(() => ({ sheet: !document.getElementById('sheet').hidden, title: document.getElementById('sheet-title').textContent, highlighted: document.querySelector('.guide')?.closest('[data-key]')?.dataset.key || document.querySelector('.guide')?.className }));
  R.noAutoBuy = (await p.evaluate(() => window.__game.state.money)) === before;
  await p.screenshot({ path: 'shots/fm-guide.png' });
  // 4. zelf kopen → plaatsen
  await p.evaluate(() => document.querySelector('.guide')?.click());
  await p.waitForTimeout(1200); await tip();
  R.placing = await p.evaluate(() => ({ editor: window.__game.world.editor.active, sel: window.__game.world.editor.selection?.p?.item, board: !!window.__game.state.layout.find((q) => q.item === 'stoepbord') }));
  await p.screenshot({ path: 'shots/fm-place.png' });
  await p.evaluate(() => window.__game.world.editor.exit()); await p.waitForTimeout(800); await tip();
  // 5. eerste upgrade: geld geven, volgende stap → vitrinepaneel met gemarkeerde knop
  await p.evaluate(() => { window.__game.state.money += 40; window.__game.bus.emit('money', window.__game.state.money, 40); });
  await p.waitForTimeout(800); await tip();
  console.log(JSON.stringify(R, null, 1));
  console.log('errors', errs);
  await b.close();
})();
