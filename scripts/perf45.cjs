// Spaarstand: schakelt een trage telefoon (CPU 4×) vanzelf terug, en hoeveel sneller wordt het?
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('http://localhost:4173/?debug&reset&nointro&all&hour=13');
  await p.waitForFunction(() => window.__game, null, { timeout: 120000 });
  await p.evaluate(() => { window.__game.state.G.tutDone = 1; });
  const cdp = await ctx.newCDPSession(p);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const snap = (label) => p.evaluate((label) => new Promise((res) => {
    const w = window.__game.world, r = w.renderer;
    let ms = 0, n = 0;
    const rr = r.render.bind(r);
    r.render = (a, c) => { const t = performance.now(); rr(a, c); ms += performance.now() - t; };
    const upd = w.update;
    w.update = function (...a) { n++; return upd.apply(this, a); };
    setTimeout(() => { r.render = rr; w.update = upd; res({ label, renderMs: +(ms / n).toFixed(1), fps: +(n / 4).toFixed(1), pr: r.getPixelRatio(), shadow: r.shadowMap.autoUpdate, saverAuto: window.__game.state.G.settings.saverAuto || 0 }); }, 4000);
  }), label);
  console.log(JSON.stringify(await snap('begin')));
  await p.waitForTimeout(15000);
  console.log(JSON.stringify(await snap('na 20 s')));
  await p.screenshot({ path: 'shots/saver.png' });
  console.log('errors', errs);
  await b.close();
})();
