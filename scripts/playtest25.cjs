// Release-test op telefoonformaat (390 px): hele flow, console-fouten, overlap, opslaan.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
  p.on('console', (m) => m.type() === 'error' && !/GL Driver|favicon|404/.test(m.text()) && errs.push('console: ' + m.text()));
  const R = {};
  const ok = (k, v) => (R[k] = v);
  await p.goto('http://localhost:4173/?debug&reset&start&nointro&hour=15');
  await p.waitForSelector('#start .st-card', { timeout: 60000 });
  await p.fill('#st-name', 'Test Salon');
  await p.evaluate(() => document.querySelector('[data-c="nacht"]').click());
  await p.evaluate(() => document.querySelector('.st-next').click());
  await p.waitForTimeout(500);
  await p.evaluate(() => document.querySelector('[data-k="hat"][data-v="bandana"]').click());
  await p.waitForTimeout(200);
  ok('hatColorRow', await p.evaluate(() => !!document.querySelector('[data-k="hatColor"]')));
  await p.screenshot({ path: 'shots/rel-start2.png' });
  await p.evaluate(() => document.querySelector('.st-go').click());
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.waitForTimeout(2500);
  const g = () => p.evaluate(() => ({ ...JSON.parse(JSON.stringify(window.__game.state)), G: window.__game.root.G }));
  ok('brand', (await g()).G.brand.name);
  ok('avatarHat', (await g()).G.avatar.hat);
  // klanten helpen (tikken)
  for (let k = 0; k < 8; k++) {
    await p.evaluate(() => { const s = window.__game.world.sim; const c = s.customers.find((c) => c.state === 'waiting' && !c.tapped); if (c) s.tapCustomer(c); });
    await p.waitForTimeout(900);
  }
  ok('servedAfterTaps', (await g()).served);
  await p.evaluate(() => { window.__game.state.money = 50000; });
  // bouwwinkel: tafel, toonbank, vitrine
  const openBS = (tab) => p.evaluate((tab) => { [...document.querySelectorAll('#nav button')].find((x) => x.getAttribute('aria-label') === 'Bouwen').click(); setTimeout(() => document.querySelector(`[data-tab="${tab}"]`)?.click(), 300); }, tab);
  for (const tab of ['table', 'cnt', 'vit']) {
    await openBS(tab); await p.waitForTimeout(800);
    await p.evaluate(() => document.querySelector('.bs-card [data-n]')?.click()); await p.waitForTimeout(900);
    await p.evaluate(() => window.__game.world.editor.exit()); await p.waitForTimeout(300);
  }
  const st = await g();
  ok('bought', { counters: st.counters, flavors: Object.values(st.flavors).filter((f) => f.unlocked).length, tafel1: !!st.buildPaid.tafel1 });
  // vitrine naar de keuken slepen moet geweigerd worden (alleen vooraan)
  ok('frontRule', await p.evaluate(() => {
    const { F, state } = window.__game;
    const o = { key: 'vit0', kind: 'vit', i: 0 };
    return { kitchen: F.checkPlace(state, o, -2, -4.8, 0).why, terrace: F.checkPlace(state, o, 0, 5, 0).why, frontOk: F.checkPlace(state, o, -5.2, -1.0, 0).ok || F.checkPlace(state, o, -5.2, -1.0, 0).why };
  }));
  // tafelmodel kiezen
  await p.evaluate(() => window.__game.bus.emit('openObj', 'table', 0)); await p.waitForTimeout(500);
  await p.evaluate(() => document.querySelector('[data-m="3"]')?.click()); await p.waitForTimeout(400);
  await p.screenshot({ path: 'shots/rel-tables.png' });
  await p.evaluate(() => window.__game.hud.closeSheet()); await p.waitForTimeout(300);
  ok('tableModel', (await g()).objLvl.table[0]);
  // obstakel weghalen
  await p.evaluate(() => window.__game.bus.emit('openObstacle', 'kratten')); await p.waitForTimeout(400);
  await p.evaluate(() => document.getElementById('obst-go').click()); await p.waitForTimeout(600);
  ok('removed', (await g()).removed);
  // grond leggen via het penseel
  await p.evaluate(() => { const ed = window.__game.world.editor; ed.enter(); ed.setPaint('gras'); }); await p.waitForTimeout(800);
  const pts = await p.evaluate(() => { const w = window.__game.world; return [[-3, 3.5], [-2, 3.5], [-1, 3.5], [-3, 4.5]].map(([x, z]) => w.toScreen(new w.V3(x, 0, z))); });
  for (const q of pts) { await p.touchscreen.tap(q.x, q.y); await p.waitForTimeout(120); }
  // ook met muis-sleep (pointer events)
  await p.waitForTimeout(400);
  ok('groundTiles', Object.keys((await g()).ground || {}).length);
  await p.evaluate(() => window.__game.world.editor.exit()); await p.waitForTimeout(800);
  // panelen sluiten met tik ernaast
  await p.evaluate(() => window.__game.bus.emit('openYou')); await p.waitForTimeout(500);
  await p.evaluate(() => document.getElementById('scrim').click()); await p.waitForTimeout(500);
  ok('sheetClosed', await p.evaluate(() => document.getElementById('sheet').hidden));
  // grote vlakken over het speelveld?
  ok('bigPanels', await p.evaluate(() => [...document.querySelectorAll('#hud *')].filter((e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.height > 340 && r.width > 200 && cs.display !== 'none' && cs.visibility !== 'hidden' && !e.closest('[hidden]'); }).map((e) => e.className || e.id)));
  await p.waitForTimeout(8000);
  ok('servedLater', (await g()).served);
  ok('customers', await p.evaluate(() => window.__game.world.sim.customers.map((c) => c.state).join(',')));
  await p.screenshot({ path: 'shots/rel-game.png' });
  // opslaan en herladen
  await p.waitForTimeout(2500);
  await p.goto('http://localhost:4173/?debug&hour=15');
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.waitForTimeout(1500);
  const s2 = await g();
  ok('afterReload', { brand: s2.G.brand?.name, counters: s2.counters, ground: Object.keys(s2.ground || {}).length, removed: Object.keys(s2.removed || {}), model: s2.objLvl?.table?.[0], startShown: await p.evaluate(() => !!document.getElementById('start')) });
  console.log(JSON.stringify(R, null, 1));
  console.log('errors', JSON.stringify(errs));
  await b.close();
})();
