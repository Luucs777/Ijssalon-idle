// Gebruik: node scripts/screenshot.cjs [url] [outdir] [waitSeconds]
// Maakt screenshots op telefoon- en desktopformaat en print console-fouten.
const { chromium, devices } = require('playwright');
const url = process.argv[2] || 'http://localhost:4173/?debug&reset';
const out = process.argv[3] || 'screens';
const wait = +(process.argv[4] || 6);
(async () => {
  require('fs').mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const [name, opts] of [
    ['phone', { ...devices['iPhone 13'] }],
    ['desktop', { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 }],
  ]) {
    const ctx = await browser.newContext(opts);
    const page = await ctx.newPage();
    page.on('console', (m) => (m.type() === 'error' || m.type() === 'warning') && console.log(`[${name}] ${m.type()}: ${m.text()}`));
    page.on('pageerror', (e) => console.log(`[${name}] PAGEERROR: ${e.message}`));
    await page.goto(url, { waitUntil: 'load' });
    await page.waitForTimeout(wait * 1000);
    await page.screenshot({ path: `${out}/${name}.png` });
    console.log('saved', `${out}/${name}.png`);
    await ctx.close();
  }
  await browser.close();
})();
