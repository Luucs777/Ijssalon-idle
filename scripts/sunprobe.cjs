// Zonkleur en -sterkte elke 100 ms, 20 s lang in de avond (vóór de fix pulseerde dit elke paar seconden).
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 })).newPage();
  // klok zo zetten dat de schemering net begint (cyclus van 1 uur, schemer vanaf 82%)
  await p.addInitScript(() => {
    const RD = Date, now = RD.now();
    const off = ((0.835 * 3600 - ((now / 1000) % 3600)) * 1000 + 3600e3) % 3600e3;
    class FD extends RD { constructor(...a) { if (a.length === 0) super(RD.now() + off); else super(...a); } static now() { return RD.now() + off; } }
    window.Date = FD;
  });
  await p.goto('http://localhost:4173/?debug&reset&nointro&hq');
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.waitForTimeout(3000);
  const r = await p.evaluate(async () => {
    const w = window.__game.world;
    let sun;
    w.scene.traverse((o) => o.isDirectionalLight && (sun = o));
    const vals = [];
    for (let i = 0; i < 200; i++) {
      await new Promise((res) => setTimeout(res, 100));
      vals.push([sun.color.g, sun.intensity]);
    }
    let maxJump = 0, dirChanges = 0, last = 0;
    for (let i = 1; i < vals.length; i++) {
      const d = vals[i][0] - vals[i - 1][0];
      maxJump = Math.max(maxJump, Math.abs(d));
      const sgn = Math.sign(Math.round(d * 1e5));
      if (sgn && last && sgn !== last) dirChanges++;
      if (sgn) last = sgn;
    }
    return { first: vals[0], lastV: vals[vals.length - 1], maxJump, dirChanges };
  });
  console.log(JSON.stringify(r));
  await b.close();
})();
