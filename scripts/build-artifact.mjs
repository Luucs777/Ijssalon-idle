// Maakt één zelfstandig HTML-bestand van de build (voor een snelle preview-link zonder hosting).
// Gebruik: npm run build && node scripts/build-artifact.mjs
import fs from 'node:fs';
import path from 'node:path';

const dist = 'dist';
const html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
const css = [...html.matchAll(/href="\.\/(assets\/[^"]+\.css)"/g)].map((m) => fs.readFileSync(path.join(dist, m[1]), 'utf8')).join('\n');
const jsFile = html.match(/src="\.\/(assets\/index-[^"]+\.js)"/)[1];
const js = fs.readFileSync(path.join(dist, jsFile), 'utf8').replaceAll('</script', '<\\/script');

const page = `<title>IJssalon Idle</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fredoka:wght@400;500;600;700&display=swap">
<style>${css}</style>
<canvas id="scene"></canvas>
<div id="hud"></div>
<div id="loader"><div><div class="blob"></div>IJs wordt geschept…<div class="loadbar"><i id="loader-bar"></i></div></div></div>
<script>window.__NO_SW__ = true; window.__MODEL_PACK__ = 'models.json'; window.__SAVE_KEY__ = '${process.env.SAVE_KEY || 'ijssalon-idle-save'}';</script>
<script type="module">${js}</script>
`;
fs.rmSync('dist-artifact', { recursive: true, force: true });
fs.mkdirSync('dist-artifact', { recursive: true });
// alle modellen base64 in één JSON (de artifact-viewer serveert geen losse binaire bestanden)
const pack = {};
const walk = (dir) => {
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f);
    if (fs.statSync(p).isDirectory()) walk(p);
    else if (!f.endsWith('.txt')) pack[path.relative(dist, p).split(path.sep).join('/')] = fs.readFileSync(p).toString('base64');
  }
};
walk(path.join(dist, 'models'));
fs.writeFileSync('dist-artifact/models.json', JSON.stringify(pack));
console.log('dist-artifact/models.json', (fs.statSync('dist-artifact/models.json').size / 1024).toFixed(0), 'KB');
fs.writeFileSync('dist-artifact/ijssalon-idle.html', page);
console.log('dist-artifact/ijssalon-idle.html', (page.length / 1024).toFixed(0), 'KB');
