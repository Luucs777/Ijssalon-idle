// Lofi-muziek: pas laden na de eerste tik, bij regen wisselen naar de regen-loop.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  const errs = [], req = [];
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('request', (r) => r.url().includes('/music/') && req.push(r.url().split('/').pop()));
  await p.goto('http://localhost:4173/?debug&reset&nointro&hour=14');
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.waitForTimeout(1500);
  const before = req.slice();
  await p.mouse.click(195, 500);
  await p.waitForTimeout(3000);
  const afterTap = req.slice();
  await p.evaluate(() => window.__game.world.specials.forceWeather('rain', 30));
  await p.waitForTimeout(5000);
  const playing = await p.evaluate(() => (window.Howler?._howls || []).filter((h) => h.playing()).map((h) => (h._src + '').split('/').pop().slice(0, 30)));
  console.log(JSON.stringify({ before, afterTap, afterRain: req, playing }));
  console.log('errors', errs);
  await b.close();
})();
