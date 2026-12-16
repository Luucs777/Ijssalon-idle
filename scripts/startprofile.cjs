// Waar gaat de tijd heen in de eerste seconden na het startscherm? (lange taken + framegaten)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'nl-NL' })).newPage();
  await p.addInitScript(() => {
    window.__long = [];
    window.__frames = [];
    new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__long.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ type: 'longtask', buffered: true });
    const f = (t) => (window.__frames.push(Math.round(t)), requestAnimationFrame(f));
    requestAnimationFrame(f);
  });
  await p.goto('http://localhost:4173/?reset&nointro');
  await p.waitForSelector('#start .st-next', { timeout: 60000 });
  await p.click('#start .st-next');
  await p.waitForSelector('#start .st-go');
  const t0 = await p.evaluate(() => performance.now());
  await p.click('#start .st-go');
  await p.waitForTimeout(8000);
  const r = await p.evaluate((t0) => {
    const fr = window.__frames.filter((t) => t > t0);
    const gaps = [];
    for (let i = 1; i < fr.length; i++) if (fr[i] - fr[i - 1] > 150) gaps.push([fr[i - 1] - Math.round(t0), fr[i] - fr[i - 1]]);
    return { long: window.__long.filter((l) => l[0] > t0).map((l) => [l[0] - Math.round(t0), l[1]]), gaps: gaps.slice(0, 20), framesIn8s: fr.length };
  }, t0);
  console.log(JSON.stringify(r));
  await b.close();
})();
