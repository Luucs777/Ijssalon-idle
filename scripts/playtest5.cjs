// Speeltest: straat, voorbijgangers, stoepbord en reclamepaneel.
const { chromium, devices } = require('playwright');
const out = process.argv[3] || 'screens';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ ...devices['iPhone 13'] })).newPage();
  p.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  p.on('console', (m) => m.type() === 'error' && console.log('CONSOLE', m.text()));
  await p.goto(process.argv[2] || 'http://localhost:4173/?debug&reset');
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.evaluate(() => { const s = window.__game.state; s.money = 5000; s.G.tutorial = 99; s.buildPaid.board = 15; s.buildPaid.tafel1 = 9999; s.buildPaid.staff = 9999; s.workers = 2; });
  await p.waitForTimeout(1500);
  const before = await p.evaluate(() => ({ served: window.__game.state.served, att: window.__game.world.street.attraction() }));
  console.log('before', JSON.stringify(before));
  await p.waitForTimeout(20000);
  await p.screenshot({ path: `${out}/street.png` });
  console.log('after 20s', JSON.stringify(await p.evaluate(() => ({ served: window.__game.state.served, lost: window.__game.state.stats.lostCustomers || 0, att: window.__game.world.street.attraction() }))));
  const chip = await p.$('#attract:not([hidden])');
  console.log('chip', !!chip);
  if (chip) {
    await chip.click();
    await p.waitForTimeout(600);
    await p.screenshot({ path: `${out}/marketing.png` });
    const btn = await p.$('[data-act="camp:flyers"]');
    if (btn) { await btn.click(); await p.waitForTimeout(400); }
    const bb = await p.$('[data-act="mkt:balloons"]');
    if (bb) { await bb.click(); await p.waitForTimeout(400); }
    console.log('after buy', JSON.stringify(await p.evaluate(() => ({ mkt: window.__game.state.marketing, camp: Object.keys(window.__game.state.campaigns), att: window.__game.world.street.attraction() }))));
    await p.screenshot({ path: `${out}/marketing2.png` });
    await p.click('#sheet-close');
    await p.waitForTimeout(3000);
    await p.screenshot({ path: `${out}/street2.png` });
  }
  await b.close();
})();
