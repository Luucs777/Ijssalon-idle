// Bug-ronde: elk menu en paneel op 390 px openen, screenshot, horizontale overloop en fouten controleren.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true })).newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => m.type() === 'error' && errs.push('console: ' + m.text()));
  await p.goto('http://localhost:4173/?debug&reset&all&hour=13');
  await p.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await p.evaluate(() => { const g = window.__game; g.state.money = 5000; g.state.G.sprinkles = 200; });
  await p.waitForTimeout(2500);
  const labels = await p.evaluate(() => [...document.querySelectorAll('#nav button')].map((x) => x.getAttribute('aria-label')));
  const R = { labels, issues: [] };
  const check = async (name) => {
    const r = await p.evaluate(() => {
      const out = [];
      const W = innerWidth;
      if (document.documentElement.scrollWidth > W + 1) out.push('page scrollWidth ' + document.documentElement.scrollWidth);
      const sheet = document.getElementById('sheet');
      const scope = sheet && !sheet.hidden ? sheet : document.body;
      scope.querySelectorAll('button, .row, .bs-card, .set-row, .eset, .ec').forEach((el) => {
        const rc = el.getBoundingClientRect();
        if (rc.width && (rc.right > W + 2 || rc.left < -2) && getComputedStyle(el).position !== 'fixed' && !el.closest('.bs-tabs, .ecats, .eitems, .calendar, .tabs')) out.push((el.className || el.tagName) + ' x ' + Math.round(rc.left) + '..' + Math.round(rc.right));
        if (el.tagName === 'BUTTON' && rc.height && rc.height < 32 && !el.closest('.bs-tabs')) out.push('small tap ' + (el.className || el.textContent.slice(0, 20)) + ' ' + Math.round(rc.height));
      });
      return [...new Set(out)].slice(0, 8);
    });
    if (r.length) R.issues.push({ name, r });
  };
  let n = 0;
  for (const lab of labels) {
    n++;
    await p.evaluate((lab) => [...document.querySelectorAll('#nav button')].find((x) => x.getAttribute('aria-label') === lab)?.click(), lab);
    await p.waitForTimeout(900);
    await p.screenshot({ path: `shots/ui-${String(n).padStart(2, '0')}.png` });
    await check(lab);
    // tabbladen in het paneel ook langs
    const tabs = await p.evaluate(() => [...document.querySelectorAll('#sheet:not([hidden]) [data-tab]')].map((x) => x.dataset.tab));
    for (const tb of tabs) {
      await p.evaluate((tb) => document.querySelector(`#sheet [data-tab="${tb}"]`)?.click(), tb);
      await p.waitForTimeout(500);
      await check(lab + ':' + tb);
    }
    await p.evaluate(() => { window.__game.hud.closeSheet(); window.__game.world.editor.exit(); document.querySelector('.modal .close, .modal [data-default]')?.click(); });
    await p.waitForTimeout(500);
  }
  // overige panelen
  for (const [name, fn] of [
    ['vitrine', () => window.__game.hud.openVitrine(Object.keys(window.__game.state.flavors)[0])],
    ['staff', () => window.__game.hud.openStaff()],
    ['menu', () => window.__game.hud.openMenu()],
    ['marketing', () => window.__game.hud.openMarketing()],
    ['settings', () => document.querySelector('.set-btn, [aria-label="Instellingen"]')?.click()],
  ]) {
    await p.evaluate(fn);
    await p.waitForTimeout(900);
    await p.screenshot({ path: `shots/ui-${name}.png` });
    await check(name);
    await p.evaluate(() => window.__game.hud.closeSheet());
    await p.waitForTimeout(400);
  }
  console.log(JSON.stringify(R, null, 1));
  console.log('errors', errs);
  await b.close();
})();
