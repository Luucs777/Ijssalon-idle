// Feature graphic (1024×500) en een promofilmpje (±25 s, 9:16) voor de Play Store.
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const b = await chromium.launch();
  // feature graphic: logo en slogan links, een stukje van de zaak rechts
  const shot = fs.readFileSync('store/screenshots/nl-4-ijscokar.png').toString('base64');
  const shot2 = fs.readFileSync('store/screenshots/nl-1-zaak.png').toString('base64');
  const icon = fs.readFileSync('store/icon.svg', 'utf8').replace('<svg ', '<svg width="150" height="150" ');
  const p = await b.newPage({ viewport: { width: 1024, height: 500 } });
  await p.setContent(`<html><head><link href="https://fonts.googleapis.com/css2?family=DM+Serif+Display&family=Outfit:wght@600;700&display=swap" rel="stylesheet"></head>
  <body style="margin:0;width:1024px;height:500px;overflow:hidden;background:linear-gradient(135deg,#FCE6D6,#F6D2C4 55%,#E6EFE4);font-family:Outfit,sans-serif;position:relative">
    <div style="position:absolute;left:56px;top:70px;width:470px">
      <div style="display:flex;align-items:center;gap:14px">${icon.replace(/<rect[^>]*\/>/, '')}<div>
        <div style="font:400 74px 'DM Serif Display',serif;color:#3b2a22;line-height:.95">Scoop<br>Empire</div></div></div>
      <div style="margin-top:22px;font:700 30px Outfit;color:#8a4a38;line-height:1.2">Jouw gezellige ijssalon<br>aan de gracht</div>
      <div style="margin-top:18px;display:inline-block;padding:10px 18px;border-radius:999px;background:#C9735C;color:#fff;font:700 20px Outfit;box-shadow:0 4px 0 #8a4a38">Bouw · Richt in · Groei</div>
    </div>
    <div style="position:absolute;right:250px;top:46px;width:230px;height:410px;border-radius:30px;overflow:hidden;border:7px solid #3b2a22;transform:rotate(-5deg);box-shadow:0 16px 30px rgba(0,0,0,.25)"><img src="data:image/png;base64,${shot2}" style="width:100%;margin-top:-40px"></div>
    <div style="position:absolute;right:26px;top:30px;width:230px;height:410px;border-radius:30px;overflow:hidden;border:7px solid #3b2a22;transform:rotate(4deg);box-shadow:0 16px 30px rgba(0,0,0,.25)"><img src="data:image/png;base64,${shot}" style="width:100%;margin-top:-30px"></div>
  </body></html>`);
  await p.waitForTimeout(1500);
  await p.screenshot({ path: 'store/feature-graphic-1024x500.png' });
  await p.close();
  // promofilmpje
  fs.mkdirSync('store/video-tmp', { recursive: true });
  const ctx = await b.newContext({ viewport: { width: 405, height: 720 }, recordVideo: { dir: 'store/video-tmp', size: { width: 540, height: 960 } }, locale: 'nl-NL' });
  const v = await ctx.newPage();
  await v.goto('http://localhost:4173/?debug&reset&nointro&hour=16&season=zomer&lang=nl');
  await v.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await v.evaluate(() => {
    const g = window.__game, s = g.state;
    s.G.tutDone = 1;
    s.G.tips = new Proxy({}, { get: () => 1 });
    s.money = 3200;
    for (const id of ['board', 'verbouw', 'tafel1', 'tafel2', 'staff']) s.buildPaid[id] = 1e12;
    g.saveNow();
  });
  await v.goto('http://localhost:4173/?debug&nointro&hour=16&season=zomer&lang=nl');
  await v.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await v.evaluate(() => {
    window.__game.hud.closeSheet?.();
    document.querySelectorAll('.manager,.next,.next-reopen').forEach((e) => (e.style.display = 'none'));
  });
  for (let k = 0; k < 6; k++) {
    await v.evaluate(() => window.__game.world.sim.spawn(true, { force: true }));
    await v.waitForTimeout(900);
  }
  // klanten aantikken (helpen) waar ze staan
  for (let k = 0; k < 10; k++) {
    await v.evaluate(() => {
      const g = window.__game;
      const c = g.world.sim.customers.find((x) => x.bubble);
      if (c) g.bus.emit('debugServe', c);
    });
    await v.mouse.click(200 + (k % 3) * 30, 430);
    await v.waitForTimeout(700);
  }
  await v.evaluate(() => window.__game.world.specials.forceVan(1));
  await v.mouse.move(200, 360);
  await v.mouse.wheel(0, 140);
  await v.waitForTimeout(800);
  await v.mouse.move(200, 600);
  await v.mouse.down();
  await v.mouse.move(200, 380, { steps: 20 });
  await v.mouse.up();
  await v.waitForTimeout(6500);
  await v.mouse.move(200, 380);
  await v.mouse.down();
  await v.mouse.move(200, 600, { steps: 20 });
  await v.mouse.up();
  await v.waitForTimeout(1500);
  await v.evaluate(() => [...document.querySelectorAll('#nav button')][0]?.click());
  await v.waitForTimeout(2500);
  await v.evaluate(() => window.__game.hud.closeSheet());
  await v.waitForTimeout(2500);
  const path = await v.video().path();
  await ctx.close();
  fs.renameSync(path, 'store/promo-nl.webm');
  fs.rmSync('store/video-tmp', { recursive: true, force: true });
  await b.close();
  console.log('klaar');
})();
