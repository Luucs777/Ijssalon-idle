// Meting: gemiddelde schermhelderheid elke ~100 ms, droog → regen → droog. Pulseert het beeld?
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 })).newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('http://localhost:4173/?debug&reset&nointro&hq&hour=' + (process.env.HOUR || 14));
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.waitForTimeout(3000);
  const series = await p.evaluate(async () => {
    const g = window.__game, w = g.world, r = w.renderer, gl = r.getContext();
    g.state.G.tutDone = 1;
    const out = [];
    const px = new Uint8Array(4);
    const upd = w.update;
    let tag = 'droog';
    // na elk beeldje een raster van 12×24 pixels uitlezen (zelfde frame, nog niet gewist)
    w.update = function (...a) {
      const v = upd.apply(this, a);
      const W = gl.drawingBufferWidth, H = gl.drawingBufferHeight;
      let sum = 0, n = 0;
      for (let i = 0; i < 12; i++)
        for (let j = 0; j < 24; j++) {
          gl.readPixels(Math.floor(((i + 0.5) / 12) * W), Math.floor(((j + 0.5) / 24) * H), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
          sum += 0.2126 * px[0] + 0.7152 * px[1] + 0.0722 * px[2];
          n++;
        }
      out.push({ t: performance.now(), lum: sum / n, tag });
      return v;
    };
    const wait = (ms) => new Promise((res) => setTimeout(res, ms));
    await wait(5000);
    tag = 'regen';
    w.specials.forceWeather('rain', 20);
    await wait(25000);
    tag = 'na';
    await wait(8000);
    w.update = upd;
    return out;
  });
  // per fase: gemiddelde, spreiding en grootste sprong tussen twee beeldjes
  const by = {};
  for (const s of series) (by[s.tag] = by[s.tag] || []).push(s.lum);
  for (const [k, v] of Object.entries(by)) {
    const avg = v.reduce((a, b) => a + b, 0) / v.length;
    const sd = Math.sqrt(v.reduce((a, b) => a + (b - avg) ** 2, 0) / v.length);
    let jump = 0;
    for (let i = 1; i < v.length; i++) jump = Math.max(jump, Math.abs(v[i] - v[i - 1]));
    console.log(k, 'frames', v.length, 'gem', avg.toFixed(1), 'spreiding', sd.toFixed(2), 'max sprong', jump.toFixed(2));
  }
  console.log('reeks', series.map((s) => s.lum.toFixed(0)).join(' ').slice(0, 1500));
  console.log('errors', errs);
  await b.close();
})();
