// Speeltest: eerste minuten (stap-voor-stap ontgrendelen, Sanne, volgende stap, hoofdstukken).
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ ...devices['iPhone 13'] })).newPage();
  p.on('pageerror', (e) => console.log('PAGEERROR', e.message, (e.stack || '').split('\n')[1]));
  await p.goto('http://localhost:4173/?debug&reset');
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.waitForTimeout(2500);
  await p.screenshot({ path: 'screens/ft-start.png' });
  const vis = () => p.evaluate(() => ({
    rail: [...document.querySelectorAll('#nav button')].filter((b) => !b.classList.contains('feature-off')).length,
    tabs: !document.querySelector('.tabs').classList.contains('feature-off'),
    next: document.querySelector('.next')?.hidden === false ? document.querySelector('.next b').textContent : null,
    mgr: document.querySelector('.manager')?.hidden === false ? document.querySelector('#mgr-say').textContent : null,
    goal: window.__game.state.goal,
    chapter: document.getElementById('goal-chapter').textContent,
  }));
  console.log('start', JSON.stringify(await vis()));
  await p.click('.manager');
  // geld geven en via de volgende-stap-knop kopen, doelen ophalen
  for (let i = 0; i < 40; i++) {
    await p.evaluate(() => { const s = window.__game.state; s.money += 400; s.stats.selfServed = 9; s.served += 30; });
    await p.waitForTimeout(400);
    if (await p.$('.manager:not([hidden])')) await p.evaluate(() => document.querySelector('.manager').click());
    if (await p.$('.next:not([hidden])')) await p.evaluate(() => document.querySelector('.next').click());
    await p.waitForTimeout(500);
    if (await p.$('#goal.done')) {

      await p.evaluate(() => document.querySelector('#goal').click());
      await p.waitForTimeout(400);
    }
    if (await p.$('#modal:not([hidden]) [data-close]')) { await p.click('#modal [data-close]'); await p.waitForTimeout(300); }
    const v = await vis();
    console.log(i, JSON.stringify(v));
  }
  await p.screenshot({ path: 'screens/ft-later.png' });
  await b.close();
})();
