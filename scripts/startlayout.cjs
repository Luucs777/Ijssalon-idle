// Startscherm + poppetje op echte Android-breedtes; screenshots + controle op afgesneden/overlopende elementen.
const { chromium, devices } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:4173/';
const tag = process.argv[2] || 'na';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const out = {};
  for (const w of [360, 412, 430]) {
    const ctx = await b.newContext({ ...devices['Pixel 7'], viewport: { width: w, height: 860 }, locale: 'nl-NL' });
    const p = await ctx.newPage();
    const errs = [];
    p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(BASE + '?reset&nointro&lang=nl');
    await p.waitForSelector('#start .st-card', { timeout: 60000 });
    await p.waitForTimeout(800);
    const check = () => p.evaluate(() => {
      const card = document.querySelector('.st-card').getBoundingClientRect();
      const bad = [];
      document.querySelectorAll('.st-card button, .st-card label, .st-card canvas').forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.width && (r.left < card.left - 0.5 || r.right > card.right + 0.5)) bad.push(el.className + ' ' + Math.round(r.left) + '-' + Math.round(r.right));
      });
      return { bad: bad.slice(0, 5), scrollW: document.documentElement.scrollWidth, vw: innerWidth };
    });
    out[w] = { step1: await check() };
    if (w === 412) await p.screenshot({ path: `shots/start1-${tag}-412.png`, fullPage: true });
    await p.click('.st-next');
    await p.waitForTimeout(1200);
    out[w].step2 = await check();
    if (w === 412) {
      await p.screenshot({ path: `shots/start2-${tag}-412.png` });
      const tabs = await p.$$('.av-tab');
      for (let i = 0; i < tabs.length; i++) { await tabs[i].click(); await p.waitForTimeout(400); await p.screenshot({ path: `shots/start2-${tag}-412-tab${i}.png` }); }
    }
    out[w].errs = errs;
    await ctx.close();
  }
  console.log(JSON.stringify(out));
  await b.close();
})();
