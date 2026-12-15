// Getekende textures (canvas) voor ballonnetjes, prijskaartjes, tegels en tekst.
import * as THREE from 'three';

const FONT = '"ScoopCoin", "Outfit", system-ui, sans-serif';
const SERIF = '"DM Serif Display", Georgia, serif';
const CHOC = '#2F2A26';

export function hex(c) {
  return '#' + c.toString(16).padStart(6, '0');
}

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

function tex(c) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCone(ctx, cx, cy, s, scoopColor) {
  // hoorntje
  ctx.fillStyle = '#E9A955';
  ctx.strokeStyle = CHOC;
  ctx.lineWidth = s * 0.09;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - s * 0.42, cy - s * 0.05);
  ctx.lineTo(cx + s * 0.42, cy - s * 0.05);
  ctx.lineTo(cx, cy + s * 0.95);
  ctx.closePath();
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = 'rgba(91,58,41,.35)';
  ctx.lineWidth = s * 0.05;
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(cx + i * s * 0.22 - s, cy - s * 0.1);
    ctx.lineTo(cx + i * s * 0.22 + s, cy + s * 1.2);
    ctx.moveTo(cx + i * s * 0.22 + s, cy - s * 0.1);
    ctx.lineTo(cx + i * s * 0.22 - s, cy + s * 1.2);
    ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = CHOC;
  ctx.lineWidth = s * 0.09;
  ctx.beginPath();
  ctx.moveTo(cx - s * 0.42, cy - s * 0.05);
  ctx.lineTo(cx + s * 0.42, cy - s * 0.05);
  ctx.lineTo(cx, cy + s * 0.95);
  ctx.closePath();
  ctx.stroke();
  // bolletje
  ctx.fillStyle = hex(scoopColor);
  ctx.beginPath();
  ctx.arc(cx, cy - s * 0.22, s * 0.48, Math.PI * 0.95, Math.PI * 2.05);
  ctx.quadraticCurveTo(cx + s * 0.25, cy + s * 0.12, cx, cy + s * 0.02);
  ctx.quadraticCurveTo(cx - s * 0.25, cy + s * 0.12, cx - s * 0.48, cy - s * 0.12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // glans
  ctx.fillStyle = 'rgba(255,255,255,.7)';
  ctx.beginPath();
  ctx.ellipse(cx - s * 0.18, cy - s * 0.42, s * 0.11, s * 0.07, -0.5, 0, Math.PI * 2);
  ctx.fill();
}

/** Bestelballonnetje met een hoorntje in de smaakkleur. */
export function orderBubbleTexture(scoopColor, count = 1) {
  const [c, ctx] = canvas(256, 256);
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = CHOC;
  ctx.lineWidth = 12;
  roundRect(ctx, 22, 16, 212, 186, 60);
  ctx.fill();
  ctx.stroke();
  // staartje
  ctx.beginPath();
  ctx.moveTo(104, 196);
  ctx.lineTo(128, 238);
  ctx.lineTo(152, 196);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.fillRect(100, 186, 56, 14);
  drawCone(ctx, 128 - (count > 1 ? 22 : 0), 112, 92, scoopColor);
  if (count > 1) {
    ctx.font = `700 64px ${FONT}`;
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 12;
    ctx.strokeStyle = '#fff';
    ctx.strokeText('×' + count, 150, 116);
    ctx.fillStyle = '#A95A45';
    ctx.fillText('×' + count, 150, 116);
  }
  return tex(c);
}

/** Ballonnetje voor een eigen creatie: bolletje met mix-in-stipjes, topping en een sterretje. */
export function creationBubbleTexture(scoopColor, mixColor, topColor, stars = 1) {
  const t = orderBubbleTexture(scoopColor, 1);
  const c = t.image;
  const ctx = c.getContext('2d');
  // mix-in stipjes op het bolletje
  ctx.fillStyle = mixColor;
  for (const [x, y] of [[112, 78], [138, 70], [126, 92], [146, 88], [104, 96]]) {
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  // topping
  ctx.fillStyle = topColor;
  ctx.strokeStyle = CHOC;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.ellipse(128, 50, 30, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // sterretjes
  ctx.font = `700 40px ${FONT}`;
  ctx.fillStyle = '#E0A93B';
  ctx.textAlign = 'center';
  ctx.fillText('★'.repeat(stars), 200, 70);
  t.needsUpdate = true;
  return t;
}

/** Pil met tekst (prijskaartje, niveau-badge). */
export function pillTexture(text, { bg = '#F5EEE3', fg = CHOC, icon = null } = {}) {
  const [m, mctx] = canvas(8, 8);
  mctx.font = `700 64px ${FONT}`;
  const tw = mctx.measureText(text).width;
  void m;
  const iconW = icon ? 70 : 0;
  const w = Math.ceil(tw + iconW + 70);
  const [c, ctx] = canvas(w, 112);
  ctx.fillStyle = bg;
  ctx.strokeStyle = CHOC;
  ctx.lineWidth = 9;
  roundRect(ctx, 6, 6, w - 12, 92, 46);
  ctx.fill();
  ctx.stroke();
  if (icon === 'lock') drawLock(ctx, 52, 52);
  if (icon === 'star') drawStar(ctx, 52, 52, 26);
  ctx.fillStyle = fg;
  ctx.font = `700 64px ${FONT}`;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 35 + iconW, 56);
  const t = tex(c);
  t.userData = { aspect: w / 112 };
  return t;
}

function drawLock(ctx, x, y) {
  ctx.strokeStyle = CHOC;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(x, y - 6, 14, Math.PI, 0);
  ctx.stroke();
  ctx.fillStyle = '#D6A548';
  roundRect(ctx, x - 22, y - 6, 44, 34, 8);
  ctx.fill();
  ctx.stroke();
}

function drawStar(ctx, x, y, r) {
  ctx.fillStyle = '#D6A548';
  ctx.strokeStyle = CHOC;
  ctx.lineWidth = 7;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.48 : r;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

/** Zwevende tekst zoals "+€ 7". */
export function floatTextTexture(text, color = '#D6A548') {
  const [m, mctx] = canvas(8, 8);
  mctx.font = `700 84px ${FONT}`;
  const tw = mctx.measureText(text).width;
  void m;
  const w = Math.ceil(tw + 40);
  const [c, ctx] = canvas(w, 120);
  ctx.font = `700 84px ${FONT}`;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 16;
  ctx.strokeStyle = CHOC;
  ctx.strokeText(text, 20, 62);
  ctx.fillStyle = color;
  ctx.fillText(text, 20, 62);
  const t = tex(c);
  t.userData = { aspect: w / 120 };
  return t;
}

export function heartTexture() {
  const [c, ctx] = canvas(128, 128);
  ctx.fillStyle = '#CF7A62';
  ctx.strokeStyle = CHOC;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(64, 108);
  ctx.bezierCurveTo(10, 70, 12, 22, 44, 22);
  ctx.bezierCurveTo(56, 22, 62, 30, 64, 40);
  ctx.bezierCurveTo(66, 30, 72, 22, 84, 22);
  ctx.bezierCurveTo(116, 22, 118, 70, 64, 108);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.75)';
  ctx.beginPath();
  ctx.ellipse(40, 42, 9, 6, -0.6, 0, Math.PI * 2);
  ctx.fill();
  return tex(c);
}

/** Tegels voor het plein. */
export function plazaTileTexture(palette = ['#E6D2B0', '#F5EEE3', '#FCEBCB', '#FFF8EA', '#F7E4C2']) {
  // klinkers in halfsteensverband, met licht/schaduwrandje en hier en daar een roze tegel
  const [c, ctx] = canvas(512, 512);
  ctx.fillStyle = palette[0];
  ctx.fillRect(0, 0, 512, 512);
  const cols = palette.slice(1);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const w = 128,
    h = 64;
  for (let row = 0; row < 8; row++) {
    const off = row % 2 ? w / 2 : 0;
    for (let col = -1; col < 5; col++) {
      const x = col * w + off,
        y = row * h;
      const accent = rnd() < 0.05;
      const base = accent ? '#EFD9CC' : cols[Math.floor(rnd() * cols.length)];
      ctx.fillStyle = 'rgba(120,80,40,0.10)';
      roundRect(ctx, x + 5, y + 6, w - 8, h - 8, 12);
      ctx.fill();
      ctx.fillStyle = base;
      roundRect(ctx, x + 4, y + 4, w - 8, h - 9, 12);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      roundRect(ctx, x + 10, y + 8, w - 26, 6, 3);
      ctx.fill();
    }
  }
  return tex(c);
}

/** Geblokte vloer in de zaak. */
export function checkerTexture(a = '#F5EEE3', b = '#BFEFE3') {
  const [c, ctx] = canvas(128, 128);
  ctx.fillStyle = a;
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = b;
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillRect(64, 64, 64, 64);
  const t = tex(c);
  t.magFilter = THREE.NearestFilter;
  return t;
}

/** Wafelpatroon (Bolle's petje, hoorntjes). */
export function waffleTexture() {
  const [c, ctx] = canvas(128, 128);
  ctx.fillStyle = '#E9A955';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#C98535';
  ctx.lineWidth = 7;
  for (let i = -128; i < 256; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 128, 128);
    ctx.moveTo(i + 128, 0);
    ctx.lineTo(i, 128);
    ctx.stroke();
  }
  return tex(c);
}

/** Uithangbord-tekst "Zoet!" */
export function signTexture(text, sub, fg = '#F5EEE3') {
  const [c, ctx] = canvas(1024, 300);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  let size = 190;
  ctx.font = `400 ${size}px ${SERIF}`;
  while (ctx.measureText(text).width > 960 && size > 70) ctx.font = `400 ${(size -= 10)}px ${SERIF}`;
  ctx.fillStyle = fg;
  ctx.fillText(text, 512, sub ? 128 : 160);
  if (sub) {
    ctx.font = `600 54px ${FONT}`;
    ctx.letterSpacing = '12px';
    ctx.fillStyle = fg === '#F5EEE3' ? CHOC : fg;
    ctx.fillText(sub, 512, 256);
  }
  return tex(c);
}

/** Menukaart aan de muur met de drie smaken. */
export function menuTexture(colors) {
  const [c, ctx] = canvas(256, 320);
  ctx.fillStyle = '#2F2A26';
  roundRect(ctx, 0, 0, 256, 320, 26);
  ctx.fill();
  ctx.fillStyle = '#F5EEE3';
  ctx.font = `700 46px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('MENU', 128, 58);
  colors.forEach((col, i) => {
    const y = 120 + i * 70;
    ctx.fillStyle = hex(col);
    ctx.beginPath();
    ctx.arc(60, y, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,244,220,.85)';
    roundRect(ctx, 100, y - 7, 110, 14, 7);
    ctx.fill();
  });
  return tex(c);
}

/** Breed krijtbord met de ijskaart (voor boven de toonbank). */
export function menuBoardTexture() {
  const [c, ctx] = canvas(768, 296);
  ctx.fillStyle = '#2F3B36';
  roundRect(ctx, 0, 0, 768, 296, 18);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#F5EEE3';
  ctx.font = `700 54px ${FONT}`;
  ctx.fillText('IJSKAART', 384, 66);
  ctx.strokeStyle = 'rgba(245,238,227,.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(110, 88);
  ctx.lineTo(658, 88);
  ctx.stroke();
  const rows = [
    ['1 bol', '#F4A6B5'],
    ['2 bollen', '#F6E3B4'],
    ['3 bollen', '#A8DCC1'],
  ];
  ctx.font = `600 36px ${FONT}`;
  rows.forEach(([txt, col], i) => {
    const x = 105 + i * 185;
    // hoorntje met bollen
    ctx.fillStyle = '#D9A24E';
    ctx.beginPath();
    ctx.moveTo(x - 22, 150);
    ctx.lineTo(x + 22, 150);
    ctx.lineTo(x, 214);
    ctx.closePath();
    ctx.fill();
    for (let k = 0; k <= i; k++) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(x + (k - i / 2) * 18, 136 - k * 8, 24, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#F5EEE3';
    ctx.fillText(txt, x, 262);
  });
  ctx.font = `500 28px ${FONT}`;
  ctx.fillStyle = '#FFC857';
  ctx.fillText('hoorntje', 660, 140);
  ctx.fillText('of bakje', 660, 176);
  ctx.fillText('+ toppings', 660, 226);
  return tex(c);
}

/** Groene pijl omhoog: "hier kun je iets verbeteren". */
export function upArrowTexture() {
  const [c, ctx] = canvas(128, 128);
  ctx.fillStyle = '#6FD6A8';
  ctx.strokeStyle = CHOC;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.arc(64, 64, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(64, 26);
  ctx.lineTo(96, 62);
  ctx.lineTo(76, 62);
  ctx.lineTo(76, 98);
  ctx.lineTo(52, 98);
  ctx.lineTo(52, 62);
  ctx.lineTo(32, 62);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  return tex(c);
}

export function spriteFrom(texture, height, { depthTest = false, opacity = 1 } = {}) {
  const mat = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest, depthWrite: false, opacity });
  const s = new THREE.Sprite(mat);
  const aspect = texture.userData?.aspect ?? texture.image.width / texture.image.height;
  s.scale.set(height * aspect, height, 1);
  s.renderOrder = 10;
  return s;
}

/** Ballonnetje met een gerecht van de menukaart (coupe, milkshake, wafel, bolbom). */
export function menuBubbleTexture(id) {
  const [c, ctx] = canvas(256, 256);
  ctx.fillStyle = '#F5EEE3';
  ctx.strokeStyle = CHOC;
  ctx.lineWidth = 12;
  roundRect(ctx, 22, 16, 212, 186, 60);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(104, 196);
  ctx.lineTo(128, 238);
  ctx.lineTo(152, 196);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#F5EEE3';
  ctx.fillRect(100, 186, 56, 14);
  ctx.lineWidth = 9;
  ctx.lineJoin = 'round';
  const blob = (x, y, r, col) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  };
  if (id === 'shake') {
    ctx.fillStyle = '#E8B4A6';
    ctx.beginPath();
    ctx.moveTo(88, 70);
    ctx.lineTo(168, 70);
    ctx.lineTo(156, 176);
    ctx.lineTo(100, 176);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(140, 74);
    ctx.lineTo(160, 30);
    ctx.stroke();
    blob(128, 66, 26, '#FFFFFF');
  } else if (id === 'wafel') {
    ctx.fillStyle = '#E9A955';
    roundRect(ctx, 66, 112, 124, 62, 10);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    for (let x = 92; x < 180; x += 26) (ctx.moveTo(x, 116), ctx.lineTo(x, 170));
    ctx.moveTo(70, 143);
    ctx.lineTo(186, 143);
    ctx.stroke();
    blob(128, 100, 30, '#FFF1C9');
  } else {
    // coupe (en bolbom: groter, met kers)
    const big = id === 'bolbom';
    ctx.fillStyle = '#DFF4FF';
    ctx.beginPath();
    ctx.moveTo(74, 112);
    ctx.quadraticCurveTo(128, 178, 182, 112);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(128, 150);
    ctx.lineTo(128, 180);
    ctx.moveTo(100, 182);
    ctx.lineTo(156, 182);
    ctx.stroke();
    blob(104, 100, 24, '#CF7A62');
    blob(152, 100, 24, '#A7BF9C');
    blob(128, big ? 72 : 84, big ? 30 : 24, big ? '#2F2A26' : '#FFF1C9');
    if (big) blob(128, 38, 12, '#E8465F');
  }
  return tex(c);
}

/** Bordje met achtergrondkleur en tekst. */
export function boardTexture(text, bg = '#D6A548', fg = CHOC) {
  const [c, ctx] = canvas(768, 256);
  ctx.fillStyle = bg;
  ctx.strokeStyle = CHOC;
  ctx.lineWidth = 16;
  roundRect(ctx, 10, 10, 748, 236, 48);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 120px ${FONT}`;
  ctx.fillStyle = fg;
  ctx.fillText(text, 384, 134);
  return tex(c);
}

/* ---------------- handgetekende texturen (A2) ---------------- */
function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
function finishTex(c, repeat = true) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}
/** Tegelvloer: 4×4 tegels, room en mint om en om, met voegen, gevlekte glazuur en iets scheve randjes. */
export function tileTexture(a = '#F3ECDF', b = '#BFE3D6') {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  const r = rng(7);
  x.fillStyle = '#d9cfc0';
  x.fillRect(0, 0, 256, 256);
  const n = 4,
    s = 256 / n;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const j1 = () => (r() - 0.5) * 2.2;
      x.fillStyle = (i + j) % 2 ? b : a;
      x.beginPath();
      x.moveTo(i * s + 2.5 + j1(), j * s + 2.5 + j1());
      x.lineTo((i + 1) * s - 2.5 + j1(), j * s + 2.5 + j1());
      x.lineTo((i + 1) * s - 2.5 + j1(), (j + 1) * s - 2.5 + j1());
      x.lineTo(i * s + 2.5 + j1(), (j + 1) * s - 2.5 + j1());
      x.closePath();
      x.fill();
      // vlekjes in het glazuur
      for (let k = 0; k < 14; k++) {
        x.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '120,100,80'},${0.04 + r() * 0.05})`;
        x.beginPath();
        x.ellipse(i * s + 6 + r() * (s - 12), j * s + 6 + r() * (s - 12), 2 + r() * 9, 2 + r() * 6, r() * 3, 0, Math.PI * 2);
        x.fill();
      }
      // glansje
      x.fillStyle = 'rgba(255,255,255,0.12)';
      x.fillRect(i * s + 6, j * s + 6, s * 0.35, 3);
    }
  return finishTex(c);
}
/** Lichte stuclaag: bijna wit met zachte vlekken en kwaststreken (wordt met de muurkleur vermenigvuldigd). */
export function plasterTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  const r = rng(11);
  x.fillStyle = '#f7f4ee';
  x.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 90; k++) {
    x.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '200,188,170'},${0.05 + r() * 0.07})`;
    x.beginPath();
    x.ellipse(r() * 256, r() * 256, 10 + r() * 40, 6 + r() * 24, r() * 3, 0, Math.PI * 2);
    x.fill();
  }
  x.strokeStyle = 'rgba(190,176,156,0.08)';
  x.lineWidth = 3;
  for (let k = 0; k < 40; k++) {
    const sx = r() * 256,
      sy = r() * 256;
    x.beginPath();
    x.moveTo(sx, sy);
    x.quadraticCurveTo(sx + 20 + r() * 30, sy + (r() - 0.5) * 20, sx + 40 + r() * 50, sy + (r() - 0.5) * 30);
    x.stroke();
  }
  return finishTex(c);
}
/** Behang binnen: zachte pastel strepen met kleine bolletjes-ijsjes (vermenigvuldigd met de wandkleur). */
export function wallpaperTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#fff6ee';
  x.fillRect(0, 0, 256, 256);
  // brede en smalle strepen
  for (let i = 0; i < 4; i++) {
    x.fillStyle = 'rgba(240, 170, 160, 0.28)';
    x.fillRect(i * 64 + 6, 0, 22, 256);
    x.fillStyle = 'rgba(160, 200, 180, 0.22)';
    x.fillRect(i * 64 + 40, 0, 5, 256);
  }
  // kleine ijsjes tussen de strepen
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 4; j++) {
      const cx = i * 64 + 52 + (j % 2) * 0,
        cy = j * 64 + 20 + (i % 2) * 32;
      x.fillStyle = 'rgba(214, 165, 72, 0.55)';
      x.beginPath();
      x.moveTo(cx - 4, cy);
      x.lineTo(cx + 4, cy);
      x.lineTo(cx, cy + 10);
      x.fill();
      x.fillStyle = ['rgba(233,140,140,0.7)', 'rgba(143,181,166,0.7)', 'rgba(245,214,150,0.8)'][(i + j) % 3];
      x.beginPath();
      x.arc(cx, cy - 2, 4.5, 0, Math.PI * 2);
      x.fill();
    }
  return finishTex(c);
}
/** Baksteen (grijswaarden, wordt met de gevelkleur vermenigvuldigd): 1 m × 1 m, 8 lagen halfsteens verband. */
export function brickGrayTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  const r = rng(23);
  x.fillStyle = '#e8e4dc'; // voeg (lichter)
  x.fillRect(0, 0, 256, 256);
  const rows = 8,
    rh = 256 / rows,
    bw = 64;
  for (let row = 0; row < rows; row++) {
    const off = row % 2 ? bw / 2 : 0;
    for (let col = -1; col < 256 / bw + 1; col++) {
      const v = Math.round(178 + r() * 50);
      x.fillStyle = `rgb(${v},${v - 4},${v - 8})`;
      const bx = col * bw + off + 2,
        by = row * rh + 2;
      x.beginPath();
      x.roundRect ? x.roundRect(bx, by, bw - 4, rh - 4, 3) : x.rect(bx, by, bw - 4, rh - 4);
      x.fill();
      // randje licht bovenop
      x.fillStyle = 'rgba(255,255,255,0.12)';
      x.fillRect(bx + 2, by + 1, bw - 8, 2);
    }
  }
  return finishTex(c);
}
/** UV's van een BoxGeometry schalen naar meters, zodat een textuur niet uitrekt (tile = meter per herhaling). */
export function boxUVMeters(geo, w, h, d, tile = 1) {
  const uv = geo.attributes.uv;
  const dims = [
    [d, h],
    [d, h],
    [w, d],
    [w, d],
    [w, h],
    [w, h],
  ];
  for (let f = 0; f < 6; f++)
    for (let k = 0; k < 4; k++) {
      const i = f * 4 + k;
      uv.setXY(i, (uv.getX(i) * dims[f][0]) / tile, (uv.getY(i) * dims[f][1]) / tile);
    }
  uv.needsUpdate = true;
  return geo;
}
