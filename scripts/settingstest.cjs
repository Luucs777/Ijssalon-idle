// Instellingen in de tutorial en daarna: opent hij, blijft hij open, en werkt het kruisje?
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'nl-NL' })).newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  const R = {};
  const state = () => p.evaluate(() => ({ sheet: !document.getElementById('sheet').hidden, kind: window.__game?.hud.sheetKind?.() || null, tut: window.__tut?.id ?? null }));
  await p.goto('http://localhost:4173/?debug&reset&start&tut&hour=13');
  await p.waitForSelector('#intro', { timeout: 60000 });
  for (let k = 0; k < 4; k++) (await p.waitForTimeout(800), await p.click('.intro-next'));
  await p.click('#start .st-next');
  await p.waitForSelector('#start .st-go');
  await p.click('#start .st-go');
  await p.waitForFunction(() => window.__game && window.__tut, null, { timeout: 60000 });
  await p.waitForTimeout(2500);
  // 1) in de tutorial op het tandwiel tikken
  const gear = await p.evaluate(() => { const r = document.getElementById('settings-btn').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  await p.touchscreen.tap(gear.x, gear.y);
  await p.waitForTimeout(600);
  R.tutOpen = await state();
  await p.waitForTimeout(2500);
  R.tutAfter2s = await state();
  await p.screenshot({ path: 'shots/settings-tut.png' });
  // kruisje
  const x = await p.evaluate(() => { const r = document.getElementById('sheet-close').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, top: getComputedStyle(document.getElementById('sheet-close')).pointerEvents }; });
  R.closeTop = x.top;
  await p.touchscreen.tap(x.x, x.y);
  await p.waitForTimeout(700);
  R.tutAfterClose = await state();
  // 2) bij de stap waar de bouwwinkel open moet: tandwiel → mag niet vanzelf dichtgaan
  await p.evaluate(() => [...document.querySelectorAll('#nav button')][0].click());
  await p.waitForTimeout(1500);
  R.buyStep = await state();
  await p.touchscreen.tap(gear.x, gear.y);
  await p.waitForTimeout(2500);
  R.buyStepSettings = await state();
  // schuifje en taalkeuze bereikbaar?
  R.sliderTop = await p.evaluate(() => { const i = document.querySelector('[data-vol="music"]'); const r = i.getBoundingClientRect(); const el = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return el === i ? 'ok' : (el?.className || el?.tagName); });
  R.sliderPE = await p.evaluate(() => getComputedStyle(document.querySelector('[data-vol="music"]')).pointerEvents);
  const x2 = await p.evaluate(() => { const r = document.getElementById('sheet-close').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  await p.touchscreen.tap(x2.x, x2.y);
  await p.waitForTimeout(900);
  R.afterClose2 = await state();
  console.log(JSON.stringify(R, null, 1));
  console.log('errors', errs);
  await b.close();
})();
