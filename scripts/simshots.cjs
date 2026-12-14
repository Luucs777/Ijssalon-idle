// Laadt de spelstanden die longsim (SHOTS=1) op dag 3/7/14/30 bewaarde en maakt er een rustige foto van (390 px).
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const b = await chromium.launch();
  const errs = [];
  for (const day of [3, 7, 14, 30]) {
    const f = `shots/eval/sim-dag${day}.json`;
    if (!fs.existsSync(f)) continue;
    const dump = JSON.parse(fs.readFileSync(f, 'utf8'));
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'nl-NL' });
    await ctx.addInitScript((d) => {
      if (sessionStorage.getItem('loaded')) return;
      for (const [k, v] of Object.entries(d)) localStorage.setItem(k, v);
      sessionStorage.setItem('loaded', '1');
    }, dump);
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errs.push(day + ': ' + e.message));
    await p.goto('http://localhost:4173/?debug&nointro&tut&hour=15&season=zomer');
    await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
    // alles wegtikken wat er bij het openen verschijnt (krant, cadeau, mijlpaal)
    for (let k = 0; k < 6; k++) {
      await p.waitForTimeout(1500);
      await p.evaluate(() => {
        window.__game.hud.closeSheet?.();
        document.querySelectorAll('.modal:not([hidden]) button, .np-ok, .ms-ok, .guide button, #rm-ok').forEach((x) => x.click());
      });
    }
    await p.waitForTimeout(6000);
    await p.screenshot({ path: `shots/eval/sim-dag${day}.png` });
    await ctx.close();
  }
  console.log('errors', errs);
  await b.close();
})();
