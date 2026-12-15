// PWA-test: service worker actief, daarna offline herladen: het spel moet gewoon starten. Plus manifest en iconen.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'nl-NL' });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('http://localhost:4173/?debug&reset&nointro');
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  const sw = await p.evaluate(async () => {
    const r = await navigator.serviceWorker.ready;
    return !!r.active;
  });
  await p.waitForTimeout(4000); // precache afronden
  const manifest = await p.evaluate(async () => {
    const l = document.querySelector('link[rel=manifest]');
    const m = await (await fetch(l.href)).json();
    const icons = await Promise.all(m.icons.map(async (i) => (await fetch(new URL(i.src, l.href))).ok));
    return { name: m.name, display: m.display, icons };
  });
  await ctx.setOffline(true);
  await p.goto('http://localhost:4173/?debug&nointro');
  const offline = await p.waitForFunction(() => window.__game, null, { timeout: 60000 }).then(() => true, () => false);
  await p.screenshot({ path: 'shots/offline.png' });
  console.log(JSON.stringify({ sw, manifest, offline }));
  console.log('errors', errs);
  await b.close();
})();
