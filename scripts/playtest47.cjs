// Recensie: geen pop-up meer, maar een bericht + badge op het boek; lezen door zelf te tikken.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('http://localhost:4173/?debug&reset&nointro&hour=14');
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.waitForTimeout(1500);
  await p.evaluate(() => { const g = window.__game; g.state.G.tutDone = 1; g.state.G.book = g.state.G.book || { decor: {}, visitors: {}, reviews: [], claimed: {} }; g.state.G.book.reviews.push(4); g.bus.emit('review', { score: 4, speed: 4, clean: 4.5, lvl: 3 }); });
  await p.waitForTimeout(800);
  const R = {};
  R.modalAfterReview = await p.evaluate(() => !document.getElementById('modal').hidden);
  R.badge = await p.evaluate(() => !window.__game.state.G.paperUnread ? 'geen' : 'ja');
  await p.screenshot({ path: 'shots/review-inbox.png' });
  // boek openen → recensies, krantje aantikken → volledige recensie
  await p.evaluate(() => [...document.querySelectorAll('.nav button')].find((b) => b.getAttribute('aria-label')?.match(/boek/i))?.click());
  await p.waitForTimeout(800);
  await p.click('[data-paper]', { force: true });
  await p.waitForTimeout(900);
  R.modalAfterTap = await p.evaluate(() => !document.getElementById('modal').hidden && !!document.querySelector('.paper'));
  await p.screenshot({ path: 'shots/review-open.png' });
  console.log(JSON.stringify(R));
  console.log('errors', errs);
  await b.close();
})();
