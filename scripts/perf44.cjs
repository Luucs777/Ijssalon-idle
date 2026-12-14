// Welke instelling kost het meest? Meet rendertijd (CPU 4×) met schaduw/diepte/pixelratio aan of uit.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const p = await ctx.newPage();
  await p.goto('http://localhost:4173/?debug&reset&nointro&all&hour=13');
  await p.waitForFunction(() => window.__game, null, { timeout: 120000 });
  await p.evaluate(() => {
    const g = window.__game, s = g.state;
    s.G.tutDone = 1;
    for (const d of g.eco.buildDefs()) if (!['hall', 'grandcafe'].includes(d.id) && !d.id.startsWith('binnen')) s.buildPaid[d.id] = d.cost;
  });
  await p.waitForTimeout(4000);
  const cdp = await ctx.newCDPSession(p);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const measure = (label, setup) =>
    p.evaluate(
      ({ label, setup }) =>
        new Promise((res) => {
          const w = window.__game.world, s = window.__game.state;
          eval(setup);
          const r = w.renderer;
          r.info.autoReset = false;
          setTimeout(() => {
            r.info.reset();
            let ms = 0, n = 0;
            const rr = r.render.bind(r);
            r.render = (a, c) => { const t = performance.now(); rr(a, c); ms += performance.now() - t; };
            const upd = w.update;
            w.update = function (...a) { n++; return upd.apply(this, a); };
            setTimeout(() => {
              r.render = rr;
              w.update = upd;
              res({ label, renderMs: +(ms / n).toFixed(1), calls: Math.round(r.info.render.calls / n), tris: Math.round(r.info.render.triangles / n) });
              r.info.autoReset = true;
            }, 5000);
          }, 1000);
        }),
      { label, setup },
    );
  const sun = "let sun; w.scene.traverse((o) => o.isDirectionalLight && (sun = o));";
  console.log(JSON.stringify(await measure('standaard', '')));
  console.log(JSON.stringify(await measure('geen diepte', "s.G.settings = { ...(s.G.settings || {}), depth: false };")));
  console.log(JSON.stringify(await measure('+ geen schaduw', sun + " sun.castShadow = false;")));
  console.log(JSON.stringify(await measure('+ pixelratio 1', "w.renderer.setPixelRatio(1); dispatchEvent(new Event('resize'));")));
  await b.close();
})();
