// Begin + opties direct openen (zoals een nieuwe speler): loopt er iets vast?
// Zonder ?debug, net als de echte speellink. Meet: fouten, of het beeld blijft lopen (rAF), en of knoppen nog reageren.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'nl-NL' });
  const p = await ctx.newPage();
  if (process.env.RATE) {
    const cdp = await ctx.newCDPSession(p);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: +process.env.RATE });
  }
  const errs = [];
  p.on('pageerror', (e) => errs.push('PAGEERR ' + e.message + ' | ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  p.on('console', (m) => m.type() === 'error' && errs.push('CONSOLE ' + m.text().slice(0, 200)));
  const R = { steps: [] };
  const snap = async (label) => {
    const s = await p.evaluate(async () => {
      let n = 0;
      const t0 = performance.now();
      await new Promise((res) => {
        const f = () => (++n < 10 && performance.now() - t0 < 3000 ? requestAnimationFrame(f) : res());
        requestAnimationFrame(f);
      });
      const sheet = document.getElementById('sheet');
      return {
        frames: n,
        ms: Math.round(performance.now() - t0),
        sheet: sheet ? !sheet.hidden : null,
        title: document.getElementById('sheet-title')?.textContent || '',
        body: document.body.className,
        overlays: [...document.querySelectorAll('.tut-dim,.tut-card,.tut-final,#modal:not([hidden]),.modal:not([hidden]),#intro,#start,.ad-overlay,#travel')].filter((e) => e.offsetParent || getComputedStyle(e).position === 'fixed').map((e) => e.id || e.className.split(' ')[0]),
      };
    });
    R.steps.push({ label, ...s });
    console.log(label, JSON.stringify(s));
    await p.screenshot({ path: `shots/opt-${R.steps.length}-${label}.png` });
  };
  const tapEl = async (sel) => {
    const r = await p.evaluate((s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2, top: document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)?.closest(s) ? 'ok' : (document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)?.className?.toString().slice(0, 40) || '?') }; }, sel);
    if (!r) return 'ontbreekt';
    await p.touchscreen.tap(r.x, r.y);
    return r.top;
  };
  await p.goto('http://localhost:4173/?reset');
  await p.waitForSelector('#intro', { timeout: 60000 });
  for (let k = 0; k < 6; k++) {
    await p.waitForTimeout(700);
    if (!(await p.$('.intro-next'))) break;
    await p.click('.intro-next').catch(() => {});
  }
  await p.waitForSelector('#start .st-next', { timeout: 15000 });
  await p.click('#start .st-next');
  await p.waitForSelector('#start .st-go');
  await p.click('#start .st-go');
  // zo snel mogelijk het tandwiel
  await p.waitForSelector('#settings-btn', { timeout: 60000 });
  R.gearTap = await tapEl('#settings-btn');
  await p.waitForTimeout(400);
  await snap('direct-open');
  await p.waitForTimeout(2500); // tutorial start intussen
  await snap('na-tutorialstart');
  // schakelaar en schuifje proberen
  R.switchTap = await tapEl('[data-set="calm"]');
  R.langSel = await p.evaluate(() => !!document.getElementById('set-lang'));
  await p.waitForTimeout(400);
  R.closeTap = await tapEl('#sheet-close');
  await p.waitForTimeout(900);
  await snap('na-sluiten');
  // verder met de tutorial: hamer
  R.hammerTap = await tapEl('#nav button');
  await p.waitForTimeout(1500);
  await snap('na-hamer');
  // nog eens opties terwijl de bouwwinkel open is
  R.gear2 = await tapEl('#settings-btn');
  await p.waitForTimeout(1500);
  await snap('opties-2');
  R.close2 = await tapEl('#sheet-close');
  await p.waitForTimeout(1500);
  await snap('na-sluiten-2');
  // voortgang bewaren openen en terug
  R.gear3 = await tapEl('#settings-btn');
  await p.waitForTimeout(800);
  R.saveTap = await tapEl('#set-save');
  await p.waitForTimeout(1000);
  await snap('bewaren');
  R.close3 = await tapEl('#sheet-close');
  await p.waitForTimeout(1500);
  await snap('na-sluiten-3');
  console.log(JSON.stringify({ gearTap: R.gearTap, switchTap: R.switchTap, closeTap: R.closeTap, hammerTap: R.hammerTap, gear2: R.gear2, close2: R.close2, gear3: R.gear3, saveTap: R.saveTap, close3: R.close3 }));
  console.log('errors', errs);
  await b.close();
})();
