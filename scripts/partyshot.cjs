const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'nl-NL' })).newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('http://localhost:4173/?debug&reset&nointro&hour=20&season=zomer');
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.waitForTimeout(2000);
  await p.evaluate(() => { window.__game.hud.closeSheet?.(); document.querySelectorAll('.manager,.next').forEach((e) => (e.style.display = 'none')); for (let k = 0; k < 5; k++) window.__game.world.sim.spawn(true, { force: true }); });
  await p.waitForTimeout(5000);
  const info = await p.evaluate(() => { try { window.__partyHold = 12; window.__game.milestones.party(); } catch (e) { return 'ERR ' + e.message; } return { ban: !!document.querySelector('.party-banner'), view: window.__game.world.rig?.current, sceneT: getComputedStyle(document.getElementById('scene')).transform }; });
  console.log(JSON.stringify(info));
  await p.waitForTimeout(800);
  console.log(await p.evaluate(() => { const b = document.querySelector('.party-banner'); const s = b && b.firstChild; const cs = b && getComputedStyle(b); return b ? JSON.stringify({ top: document.elementFromPoint(195, 420)?.outerHTML.slice(0, 80), vis: getComputedStyle(s).visibility, bg: getComputedStyle(s).backgroundImage.slice(0, 40), col: getComputedStyle(s).color, fs: getComputedStyle(s).fontSize, r: s.getBoundingClientRect(), op: cs.opacity, disp: cs.display, z: cs.zIndex, pos: cs.position, st: s.style.transform }) : 'none'; }));
  await p.screenshot({ path: 'shots/feest.png' });
  await p.locator('.party-banner span').screenshot({ path: 'shots/feest-bord.png' }).catch((e) => console.log('elshot', e.message.slice(0, 120)));
  console.log('errors', errs);
  await b.close();
})();
