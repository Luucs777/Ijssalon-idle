// Hotfix-test: 'Volgende stap' compact, wegklikbaar, blijft dicht, weer te openen; sheets sluiten bij tik erbuiten
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 })).newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('http://localhost:4173/?debug&reset');
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.waitForTimeout(1500);
  await p.evaluate(() => { const s = window.__game.state; s.goal = 8; s.money = 5; });
  await p.waitForTimeout(800);
  const h = await p.evaluate(() => document.querySelector('.next').getBoundingClientRect().height);
  await p.evaluate(() => document.querySelector('.next-x').click());
  await p.waitForTimeout(500);
  const after = await p.evaluate(() => ({ next: !document.querySelector('.next').hidden, reopen: !document.querySelector('.next-reopen').hidden }));
  await p.screenshot({ path: 'shots/hotfix-closed.png' });
  await p.waitForTimeout(2500);
  await p.goto('http://localhost:4173/?debug');
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.waitForTimeout(1500);
  const reload = await p.evaluate(() => !document.querySelector('.next').hidden);
  await p.evaluate(() => document.querySelector('.next-reopen').click());
  await p.waitForTimeout(400);
  const reopened = await p.evaluate(() => !document.querySelector('.next').hidden);
  // grote witte vlakken boven het speelveld? (elementen > 40% van het scherm, behalve canvas/hud-container)
  const big = await p.evaluate(() => [...document.querySelectorAll('#hud *')].filter((e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.height > 340 && r.width > 200 && cs.visibility !== 'hidden' && cs.display !== 'none' && !e.closest('[hidden]'); }).map((e) => e.className || e.id || e.tagName));
  console.log(JSON.stringify({ h, after, reloadVisible: reload, reopened, bigPanels: big }));
  await p.screenshot({ path: 'shots/hotfix-open.png' });
  console.log('errors', errs);
  await b.close();
})();
