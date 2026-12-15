// App-iconen uit store/icon.svg: Android-launcher (alle dichtheden, adaptief), meldingsicoon, PWA-iconen en het 512px storeicoon.
const { chromium } = require('playwright');
const fs = require('fs');
const svg = fs.readFileSync('store/icon.svg', 'utf8');
// voorgrond voor adaptieve iconen: alleen het hoorntje, kleiner (veilige zone 66%), transparant
const fg = svg.replace(/<rect[^>]*\/>/, '').replace('scale(4.2)', 'scale(2.9)');
// meldingsicoon: wit silhouet
const mono = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 84"><g fill="#fff"><path d="M14 34 L32 82 L50 34 z"/><circle cx="22" cy="30" r="12"/><circle cx="42" cy="30" r="12"/><circle cx="32" cy="17" r="13"/></g></svg>`;
const DENS = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  async function render(src, size, out, round = false) {
    await p.setViewportSize({ width: size, height: size });
    await p.setContent(`<html><body style="margin:0;background:transparent"><div style="width:${size}px;height:${size}px;${round ? 'border-radius:50%;overflow:hidden;' : ''}">${src.replace('<svg ', `<svg width="${size}" height="${size}" `)}</div></body></html>`);
    await p.screenshot({ path: out, omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } });
  }
  const res = 'android/app/src/main/res';
  for (const [d, k] of Object.entries(DENS)) {
    await render(svg, Math.round(48 * k), `${res}/mipmap-${d}/ic_launcher.png`);
    await render(svg, Math.round(48 * k), `${res}/mipmap-${d}/ic_launcher_round.png`, true);
    await render(fg, Math.round(108 * k), `${res}/mipmap-${d}/ic_launcher_foreground.png`);
    fs.mkdirSync(`${res}/drawable-${d}`, { recursive: true });
    await render(mono, Math.round(24 * k), `${res}/drawable-${d}/ic_stat_icon.png`);
  }
  await render(svg, 512, 'store/icon-512.png');
  // PWA-iconen
  fs.mkdirSync('public', { recursive: true });
  await render(svg, 192, 'public/icon-192.png');
  await render(svg, 512, 'public/icon-512.png');
  await render(svg.replace('scale(4.2)', 'scale(3.1)'), 512, 'public/icon-maskable-512.png');
  await b.close();
  console.log('iconen klaar');
})();
