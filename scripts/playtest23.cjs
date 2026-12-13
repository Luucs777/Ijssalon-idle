// Speeltest: startscherm (naam, kleuren, poppetje), Jij-paneel met upgrades, tikreeks
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('http://localhost:4173/?debug&reset&start&nointro');
  await p.waitForSelector('#start .st-card', { timeout: 60000 });
  await p.fill('#st-name', 'Gelato Lucas');
  await p.evaluate(() => document.querySelector('[data-c="munt"]').click());
  await p.waitForTimeout(300);
  await p.screenshot({ path: 'shots/start-1.png' });
  await p.evaluate(() => document.querySelector('.st-next').click());
  await p.waitForTimeout(800);
  for (const [k, v] of [['figure', 'getailleerd'], ['hairStyle', 'long'], ['skirt', '1'], ['extra', 'glasses']]) {
    await p.evaluate(([k, v]) => document.querySelector(`[data-k="${k}"][data-v="${v}"]`).click(), [k, v]);
    await p.waitForTimeout(150);
  }
  await p.waitForTimeout(600);
  await p.screenshot({ path: 'shots/start-2.png' });
  await p.evaluate(() => document.querySelector('.st-go').click());
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.waitForTimeout(2500);
  const G = await p.evaluate(() => JSON.stringify({ brand: window.__game.state.G.brand, av: window.__game.state.G.avatar, eq: window.__game.state.G.cosmetics.equipped }));
  console.log('G', G);
  await p.screenshot({ path: 'shots/start-game.png' });
  // Jij-paneel
  await p.evaluate(() => { window.__game.state.money = 500; });
  await p.evaluate(() => window.__game.root && 0);
  await p.evaluate(async () => { const { bus } = await import('/src/bus.js').catch(() => ({})); });
  await p.evaluate(() => window.dispatchEvent(new Event('noop')));
  await p.evaluate(() => { const w = window.__game.world; const o = w.sim.owner.p.hit; return !!o; });
  await p.evaluate(() => document.querySelectorAll('#nav button')[0]?.getAttribute('aria-label'));
  console.log('nav order', await p.evaluate(() => [...document.querySelectorAll('#nav button')].map((b) => b.getAttribute('aria-label') + (b.classList.contains('feature-off') ? '(off)' : '')).join(', ')));
  console.log('errors', errs);
  await b.close();
})();
