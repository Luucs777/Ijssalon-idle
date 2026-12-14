// Trage telefoon: CPU 4× vertraagd, verschillende schermen. Meet beeldjes per seconde en zoekt fouten
// en knoppen die buiten beeld vallen.
const { chromium } = require('playwright');
const SIZES = [
  { name: 'klein-360', w: 360, h: 640 },
  { name: 'gewoon-390', w: 390, h: 844 },
  { name: 'groot-412', w: 412, h: 915 },
  { name: 'tablet-768', w: 768, h: 1024 },
  { name: 'liggend-844', w: 844, h: 390 },
];
(async () => {
  const b = await chromium.launch();
  const out = [];
  for (const sz of SIZES) {
    const ctx = await b.newContext({ viewport: { width: sz.w, height: sz.h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const p = await ctx.newPage();
    const errs = [];
    p.on('pageerror', (e) => errs.push(e.message));
    const cdp = await ctx.newCDPSession(p);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: +(process.env.RATE || 4) });
    const t0 = Date.now();
    await p.goto('http://localhost:4173/?debug&reset&nointro&all&hour=13');
    await p.waitForFunction(() => window.__game, null, { timeout: 120000 });
    const loadMs = Date.now() - t0;
    await p.evaluate(() => {
      const s = window.__game.state;
      s.G.tutDone = 1;
      s.money = 1e6;
    });
    await p.waitForTimeout(3000);
    const fps = await p.evaluate(
      () =>
        new Promise((res) => {
          let n = 0;
          const times = [];
          let last = performance.now();
          const f = (t) => {
            n++;
            times.push(t - last);
            last = t;
            if (n < 300 && t - times[0] < 8000) requestAnimationFrame(f);
            else {
              times.shift();
              times.sort((a, b) => a - b);
              const avg = times.reduce((a, b) => a + b, 0) / times.length;
              res({ fps: Math.round(1000 / avg), p95ms: Math.round(times[Math.floor(times.length * 0.95)]), mem: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : null });
            }
          };
          requestAnimationFrame(f);
        }),
    );
    // knoppen die buiten beeld vallen
    const off = await p.evaluate(() => {
      const W = innerWidth, H = innerHeight, bad = [];
      document.querySelectorAll('#hud button, #hud .nav-btn, .tabs button').forEach((el) => {
        const r = el.getBoundingClientRect();
        if (!r.width || el.closest('[hidden]') || getComputedStyle(el).visibility === 'hidden') return;
        if (r.right > W + 1 || r.left < -1 || r.bottom > H + 1 || r.top < -1) bad.push((el.className || el.id || el.tagName).toString().slice(0, 30));
      });
      return bad;
    });
    await p.screenshot({ path: `shots/slow-${sz.name}.png` });
    // een scherm openen en weer sluiten onder belasting
    await p.evaluate(() => window.__game.weekly?.open?.());
    await p.waitForTimeout(800);
    out.push({ size: sz.name, loadMs, ...fps, off, errs: errs.slice(0, 3) });
    console.log(JSON.stringify(out[out.length - 1]));
    await ctx.close();
  }
  await b.close();
})();
