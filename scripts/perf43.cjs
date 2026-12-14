// Rekentijd per beeldje van de game zelf (JavaScript op de hoofddraad), met CPU-vertraging.
// Telefoon-GPU's tekenen zelf; hier meten we wat de telefoon-CPU per beeldje moet doen.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  for (const rate of [1, 4]) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    const p = await ctx.newPage();
    const errs = [];
    p.on('pageerror', (e) => errs.push(e.message));
    await p.goto('http://localhost:4173/?debug&reset&nointro&all&hour=13');
    await p.waitForFunction(() => window.__game, null, { timeout: 120000 });
    await p.evaluate(() => {
      const g = window.__game, s = g.state;
      s.G.tutDone = 1;
      // drukke zaak: alles gebouwd
      for (const d of g.eco.buildDefs()) if (!['hall', 'grandcafe'].includes(d.id) && !d.id.startsWith('binnen')) s.buildPaid[d.id] = d.cost;
      g.bus.emit('built', 'tafel4');
    });
    await p.waitForTimeout(4000);
    const cdp = await ctx.newCDPSession(p);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate });
    const r = await p.evaluate(
      () =>
        new Promise((res) => {
          const w = window.__game.world;
          const upd = w.update;
          const js = [];
          const R = { render: 0, step: 0, n: 0 };
          const rr = w.renderer.render.bind(w.renderer);
          w.renderer.render = (a, c) => { const t = performance.now(); rr(a, c); R.render += performance.now() - t; };
          const st = w.step;
          w.step = function (...a) { const t = performance.now(); const v = st.apply(this, a); R.step += performance.now() - t; return v; };
          w.update = function (...a) {
            const t0 = performance.now();
            const v = upd.apply(this, a);
            js.push(performance.now() - t0);
            return v;
          };
          setTimeout(() => {
            w.update = upd;
            js.sort((a, b) => a - b);
            const avg = js.reduce((a, b) => a + b, 0) / js.length;
            res({ renderMs: +(R.render / js.length).toFixed(1), stepMs: +(R.step / js.length).toFixed(1), frames: js.length, avgMs: +avg.toFixed(1), p95Ms: +js[Math.floor(js.length * 0.95)].toFixed(1), customers: w.sim.customers.length, heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : null, tris: w.renderer.info.render.triangles, calls: w.renderer.info.render.calls, geos: w.renderer.info.memory.geometries, tex: w.renderer.info.memory.textures });
          }, 8000);
        }),
    );
    console.log('cpu x' + rate, JSON.stringify(r), errs.slice(0, 2));
    await ctx.close();
  }
  await b.close();
})();
