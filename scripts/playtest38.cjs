// Winkelkat, recensent en verzamelboek.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('http://localhost:4173/?debug&reset&all&hour=13');
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.evaluate(() => (window.__game.state.G.sprinkles = 50));
  await p.waitForTimeout(1500);
  const R = { cat: [] };
  const catPos = () =>
    p.evaluate(() => {
      let c = null;
      window.__game.world.scene.traverse((o) => o.userData.tap?.type === 'pet' && o.userData.tap.index === 0 && (c = o.parent.position));
      return c ? [+c.x.toFixed(1), +c.y.toFixed(2), +c.z.toFixed(1)] : null;
    });
  // kat volgen
  let sill = false, outside = 0;
  for (let k = 0; k < 45; k++) {
    await p.waitForTimeout(1000);
    const c = await catPos();
    if (k % 5 === 0) R.cat.push(c);
    if (c[1] > 0.5) sill = true;
    if (c[2] > 2.1 || c[2] < 0.5) outside++;
  }
  R.sill = sill;
  R.outside = outside;
  // aankleden
  // Stijl zit sinds de release-ronde onder de sprinkel-teller (tab "Stijl")
  await p.evaluate(() => document.getElementById('sprinkle-pill').click());
  await p.waitForTimeout(800);
  await p.evaluate(() => [...document.querySelectorAll('#sheet-tabs button')].find((x) => x.textContent === 'Stijl')?.click());
  await p.waitForTimeout(800);
  await p.evaluate(() => document.querySelector('[data-buy="pet.kroon"]')?.click());
  await p.waitForTimeout(600);
  R.petAcc = await p.evaluate(() => window.__game.state.G.cosmetics.equipped.pet);
  await p.evaluate(() => window.__game.hud.closeSheet());
  // recensent: laten komen en meteen helpen
  await p.evaluate(() => { const s = window.__game.world.sim; s.spawn(true, { extra: { critic: true, hat: 'beret', patience: 16, payMult: 3, arrivedAt: Date.now() } }); });
  for (let k = 0; k < 40; k++) {
    await p.evaluate(() => { const s = window.__game.world.sim; const c = s.customers.find((q) => q.critic && q.state === 'waiting' && !q.tapped); if (c) s.tapCustomer(c); });
    await p.waitForTimeout(500);
    if (await p.evaluate(() => !!document.querySelector('.paper'))) break;
  }
  R.review = await p.evaluate(() => document.querySelector('.paper .np-title')?.textContent);
  await p.screenshot({ path: 'shots/review.png' });
  await p.evaluate(() => document.getElementById('rv-ok')?.click());
  await p.waitForTimeout(600);
  // verzamelboek
  await p.evaluate(() => [...document.querySelectorAll('#nav button')].find((x) => x.getAttribute('aria-label') === 'Verzamelboek').click());
  await p.waitForTimeout(900);
  await p.screenshot({ path: 'shots/book.png' });
  R.claimBtn = await p.evaluate(() => !!document.querySelector('[data-claim]'));
  await p.evaluate(() => document.querySelector('[data-claim]')?.click());
  await p.waitForTimeout(500);
  R.book = await p.evaluate(() => window.__game.state.G.book && { visitors: Object.keys(window.__game.state.G.book.visitors), claimed: window.__game.state.G.book.claimed, reviews: window.__game.state.G.book.reviews });
  console.log(JSON.stringify(R, null, 1));
  console.log('errors', errs);
  await b.close();
})();
