// Grachtenpanden, elk uniek: trap-, hals-, klok-, tuit- en lijstgevels, 3-5 verdiepingen, 2-4 ramen breed,
// echte zadeldaken met pannen of leien, schoorstenen, luiken, roedes, muurankers, jaartalstenen en een hijsbalk.
// Winkels in de buurt hebben elk een eigen pui, bord en etalage. Alles eigen ontwerp, procedureel.
// Prestaties: per pand worden alle onderdelen per materiaal samengevoegd (weinig tekenopdrachten).
import * as THREE from 'three';
import { t as tr } from '../i18n.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { toon } from './materials.js';
import { M } from './builders.js';
import { brickGrayTexture, boxUVMeters } from './sprites.js';
import { windowGlow } from './glow.js';

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[Math.floor(Math.random() * a.length)];

// gevelkleuren: bakstenen (rood, bruin, geelachtig) en gepleisterd/gesausd
const BRICK = [0x9c5a43, 0x7a4636, 0x8a4f3a, 0xb8735a, 0x6e4535, 0xb08a5a, 0xa47a52, 0x8f6a55];
const PLASTER = [0xf3ece0, 0xe8dcc4, 0x3f5a4c, 0x7d8fa0, 0xd8cdb6, 0x5b6b70];
const TRIM = [0xf5eee3, 0xece4d6];
const SAND = 0xd9c7a8;
const DOORS = [0x2f3e55, 0x3f5a4c, 0x6b2d2d, 0x2e2e33, 0x5a4636, 0x1f3a3a];
const SHUTTERS = [0x2f5a45, 0x8a2f2f, 0x2f3e55, 0x3d3d3d];
const ROOFS = { rood: 0xa4553a, oranje: 0xc27240, lei: 0x4f5862 };

/* ---------------- gedeelde texturen en materialen ---------------- */
let brickMap = null;
const tileMaps = {};
function tileTexture(kind) {
  if (tileMaps[kind]) return tileMaps[kind];
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#d9d2c8';
  g.fillRect(0, 0, 128, 128);
  const rows = kind === 'lei' ? 10 : 8;
  const rh = 128 / rows;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (kind === 'lei' ? 8 : 10);
    const tw = kind === 'lei' ? 16 : 20;
    for (let x = -tw; x < 128 + tw; x += tw) {
      const v = 0.82 + Math.random() * 0.22;
      g.fillStyle = `rgb(${Math.round(255 * v)},${Math.round(250 * v)},${Math.round(244 * v)})`;
      g.beginPath();
      if (kind === 'lei') g.rect(x + off + 1, r * rh + 1, tw - 2, rh - 2);
      else g.roundRect ? g.roundRect(x + off + 1, r * rh, tw - 2, rh - 1, [0, 0, 6, 6]) : g.rect(x + off + 1, r * rh, tw - 2, rh - 1);
      g.fill();
    }
    g.fillStyle = 'rgba(0,0,0,0.18)';
    g.fillRect(0, (r + 1) * rh - 2, 128, 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  tileMaps[kind] = t;
  return t;
}
const roofMats = {};
const roofMat = (kind) => (roofMats[kind] ||= toon(ROOFS[kind], { unique: true, params: { map: tileTexture(kind) } }));
const yearTex = {};
function yearTexture(y) {
  if (yearTex[y]) return yearTex[y];
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 48;
  const g = c.getContext('2d');
  g.fillStyle = '#e6dcc6';
  g.fillRect(0, 0, 128, 48);
  g.strokeStyle = '#8a7a62';
  g.lineWidth = 3;
  g.strokeRect(3, 3, 122, 42);
  g.fillStyle = '#5b4a3a';
  g.font = 'italic 600 22px Georgia, serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('Anno ' + y, 64, 25);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  yearTex[y] = new THREE.MeshBasicMaterial({ map: t });
  return yearTex[y];
}

/* ---------------- samenvoegen per materiaal ---------------- */
/** Alle meshes in de groep (behalve die met userData.keep) per materiaal samenvoegen tot één mesh. */
export function mergeByMaterial(group) {
  group.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(group.matrixWorld).invert();
  const byMat = new Map();
  const drop = [];
  group.traverse((o) => {
    if (!o.isMesh || o.userData.keep || o === group) return;
    let geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(k)) geo.deleteAttribute(k);
    if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((geo.attributes.position.count) * 2), 2));
    geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    const key = o.material.uuid;
    if (!byMat.has(key)) byMat.set(key, { mat: o.material, geos: [], cast: false });
    const e = byMat.get(key);
    e.geos.push(geo);
    e.cast = e.cast || o.castShadow;
    drop.push(o);
  });
  for (const o of drop) o.parent.remove(o);
  for (const { mat, geos, cast } of byMat.values()) {
    const merged = mergeGeometries(geos, false);
    if (!merged) continue;
    const m = new THREE.Mesh(merged, mat);
    m.castShadow = cast;
    m.receiveShadow = true;
    group.add(m);
  }
  return group;
}

/* ---------------- onderdelen ---------------- */
function gableShape(top, w, rh) {
  const s = new THREE.Shape();
  const hw = w / 2;
  if (top === 'trap') {
    // trapgevel: 3 treden per kant
    const st = 3,
      sw = (hw - 0.35) / st,
      sh = rh / (st + 0.6);
    s.moveTo(-hw, 0);
    let x = -hw;
    for (let i = 0; i < st; i++) {
      s.lineTo(x, (i + 1) * sh);
      x += sw;
      s.lineTo(x, (i + 1) * sh);
    }
    s.lineTo(x, rh);
    s.lineTo(-x, rh);
    for (let i = st - 1; i >= 0; i--) {
      s.lineTo(-x, (i + 1) * sh);
      x -= sw;
      s.lineTo(-x, (i + 1) * sh);
    }
    s.lineTo(hw, 0);
  } else if (top === 'hals') {
    // halsgevel: een rechte hals met gekrulde schouders en een fronton
    const nw = Math.min(0.75, hw * 0.45);
    s.moveTo(-hw, 0);
    s.quadraticCurveTo(-hw, rh * 0.55, -nw, rh * 0.62);
    s.lineTo(-nw, rh * 0.92);
    s.lineTo(0, rh * 1.08);
    s.lineTo(nw, rh * 0.92);
    s.lineTo(nw, rh * 0.62);
    s.quadraticCurveTo(hw, rh * 0.55, hw, 0);
  } else if (top === 'klok') {
    const nw = Math.min(0.7, hw * 0.42);
    s.moveTo(-hw, 0);
    s.bezierCurveTo(-hw, rh * 0.5, -nw, rh * 0.45, -nw, rh * 0.95);
    s.quadraticCurveTo(0, rh * 1.15, nw, rh * 0.95);
    s.bezierCurveTo(nw, rh * 0.45, hw, rh * 0.5, hw, 0);
  } else {
    // tuitgevel: smal toelopend
    s.moveTo(-hw, 0);
    s.lineTo(-hw * 0.38, rh * 0.75);
    s.lineTo(-hw * 0.38, rh);
    s.lineTo(hw * 0.38, rh);
    s.lineTo(hw * 0.38, rh * 0.75);
    s.lineTo(hw, 0);
  }
  s.lineTo(-hw, 0);
  return s;
}

/** Zadeldak: driehoek van de gevel naar achteren (nok loodrecht op de straat), met pannen of leien. */
function gableRoof(w, rh, depth, mat) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2 - 0.08, 0);
  s.lineTo(0, rh);
  s.lineTo(w / 2 + 0.08, 0);
  s.lineTo(-w / 2 - 0.08, 0);
  const geo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false });
  // pannen op schaal: uv langs de helling
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.9, uv.getY(i) * 0.9);
  return new THREE.Mesh(geo, mat);
}
/** Dak evenwijdig aan de straat (lijstgevel): de helling zie je vanaf de straat. */
function ridgeRoof(w, rh, depth, mat) {
  const s = new THREE.Shape();
  s.moveTo(-depth / 2, 0);
  s.lineTo(0, rh);
  s.lineTo(depth / 2, 0);
  s.lineTo(-depth / 2, 0);
  const geo = new THREE.ExtrudeGeometry(s, { depth: w + 0.1, bevelEnabled: false });
  const m = new THREE.Mesh(geo, mat);
  m.rotation.y = Math.PI / 2;
  m.position.x = -(w + 0.1) / 2;
  return m;
}

function windowAt(g, x, y, z, { trim, sand, shutters, tall = false }) {
  const ww = 0.56,
    wh = tall ? 0.95 : 0.78;
  g.add(M(new THREE.BoxGeometry(ww + 0.08, wh + 0.08, 0.06), trim, x, y, z));
  g.add(M(new THREE.BoxGeometry(ww - 0.06, wh - 0.06, 0.05), windowGlow, x, y, z + 0.02, { cast: false }));
  // roedeverdeling: kruis
  g.add(M(new THREE.BoxGeometry(0.035, wh - 0.06, 0.06), trim, x, y, z + 0.04));
  g.add(M(new THREE.BoxGeometry(ww - 0.06, 0.035, 0.06), trim, x, y + wh * 0.12, z + 0.04));
  // zandstenen latei
  if (sand) g.add(M(new THREE.BoxGeometry(ww + 0.18, 0.1, 0.08), sand, x, y + wh / 2 + 0.08, z + 0.01));
  if (shutters) {
    for (const s of [-1, 1]) {
      const sh = M(new THREE.BoxGeometry(ww * 0.48, wh - 0.02, 0.04), shutters, x + s * (ww * 0.5 + 0.18), y, z + 0.02);
      g.add(sh);
    }
  }
}

/**
 * Eén grachtenpand. top: 'trap' | 'hals' | 'klok' | 'tuit' | 'lijst'.
 * Geeft een groep met userData.house (voor seizoenen) en voegt aan het eind alles samen.
 */
export function canalHouse(w, floors, color, top, { d = 3.2, shop = null, plaster = false, merge = true } = {}) {
  const g = new THREE.Group();
  const fh = 1.15;
  const base = shop ? 1.2 : 0;
  const h = 0.9 + floors * fh + base;
  brickMap = brickMap || brickGrayTexture();
  const wallMat = plaster ? toon(color, { unique: true }) : toon(new THREE.Color(color).multiplyScalar(1.15).getHex(), { unique: true, params: { map: brickMap } });
  const trim = toon(pick(TRIM));
  const sand = !plaster && Math.random() < 0.5 ? toon(SAND) : null;
  const shutters = Math.random() < 0.35 ? toon(pick(SHUTTERS)) : null;
  const dark = toon(0x2f2a26);
  const front = d / 2;
  g.add(M(plaster ? new THREE.BoxGeometry(w, h, d) : boxUVMeters(new THREE.BoxGeometry(w, h, d), w, h, d, 1.1), wallMat, 0, h / 2, 0));
  // plint
  g.add(M(new THREE.BoxGeometry(w + 0.04, 0.32, 0.1), toon(0x4a4440), 0, 0.16, front + 0.02));
  // ramen per verdieping (2-4 breed)
  const cols = Math.max(2, Math.min(4, Math.round(w / 0.95)));
  for (let f = 0; f < floors; f++)
    for (let c = 0; c < cols; c++) {
      const x = (c - (cols - 1) / 2) * (w / cols);
      const y = base + 0.95 + f * fh + 0.45;
      if (!shop && f === 0 && c === Math.floor(cols / 2)) {
        // voordeur met bovenlicht en een stoepje met trapje
        g.add(M(new THREE.BoxGeometry(0.66, 1.25, 0.06), trim, x, 0.95, front + 0.01));
        g.add(M(new THREE.BoxGeometry(0.5, 0.95, 0.07), toon(pick(DOORS)), x, 0.78, front + 0.03));
        g.add(M(new THREE.BoxGeometry(0.5, 0.18, 0.05), windowGlow, x, 1.43, front + 0.03, { cast: false }));
        g.add(M(new THREE.BoxGeometry(0.9, 0.14, 0.45), toon(0xbfb8ae), x, 0.07, front + 0.22));
        g.add(M(new THREE.BoxGeometry(0.9, 0.1, 0.25), toon(0xbfb8ae), x, 0.2, front + 0.1));
        continue;
      }
      windowAt(g, x, y, front + 0.01, { trim, sand, shutters: f > 0 || !shop ? shutters : null, tall: f === 0 && !shop });
    }
  // kroonlijst
  g.add(M(new THREE.BoxGeometry(w + 0.12, 0.14, 0.32), trim, 0, h, front - 0.08));
  // muurankers (smeedijzeren S-jes)
  if (!plaster && Math.random() < 0.7)
    for (const s of [-1, 1]) {
      const a = M(new THREE.BoxGeometry(0.05, 0.34, 0.04), dark, s * (w / 2 - 0.25), h - 0.5, front + 0.03);
      a.rotation.z = 0.5 * s;
      g.add(a);
    }
  // gevel-top en dak
  const rh = top === 'lijst' ? 0.9 : Math.min(d > 5 ? 1.5 : 2.2, w * 0.62 + 0.4);
  const rKind = pick(['rood', 'rood', 'oranje', 'lei']);
  const rMat = roofMat(rKind);
  if (top === 'lijst') {
    // rechte lijstgevel met brede kroonlijst; het dak loopt evenwijdig aan de straat
    g.add(M(new THREE.BoxGeometry(w + 0.2, 0.3, 0.42), trim, 0, h + 0.12, front - 0.05));
    for (let x = -w / 2 + 0.2; x < w / 2; x += 0.3) g.add(M(new THREE.BoxGeometry(0.08, 0.08, 0.1), trim, x, h - 0.05, front + 0.12));
    const roof = ridgeRoof(w, rh, d, rMat);
    roof.position.y = h + 0.02;
    g.add(roof);
    // dakkapel
    if (Math.random() < 0.6) {
      g.add(M(new THREE.BoxGeometry(0.8, 0.7, 0.7), trim, 0, h + 0.4, front * 0.35));
      g.add(M(new THREE.BoxGeometry(0.5, 0.42, 0.05), windowGlow, 0, h + 0.4, front * 0.35 + 0.36, { cast: false }));
      const cap = ridgeRoof(0.8, 0.3, 0.9, rMat);
      cap.position.set(0, h + 0.75, front * 0.35);
      g.add(cap);
    }
  } else {
    const gable = new THREE.Mesh(new THREE.ExtrudeGeometry(gableShape(top, w, rh), { depth: 0.24, bevelEnabled: false }), wallMat);
    gable.position.set(0, h, front - 0.24);
    gable.castShadow = true;
    g.add(gable);
    // venstertje of zolderluik in de top
    g.add(M(new THREE.BoxGeometry(0.36, 0.48, 0.05), windowGlow, 0, h + rh * 0.45, front + 0.01, { cast: false }));
    g.add(M(new THREE.BoxGeometry(0.44, 0.56, 0.04), trim, 0, h + rh * 0.45, front - 0.005));
    // afdekrand van zandsteen langs de top
    if (top !== 'trap') g.add(M(new THREE.BoxGeometry(top === 'tuit' ? w * 0.42 : 0.7, 0.08, 0.3), sand || trim, 0, h + rh * (top === 'hals' ? 1.0 : 1.0) + 0.02, front - 0.1));
    // jaartalsteen
    if (Math.random() < 0.45) {
      const y = pick([1658, 1672, 1689, 1701, 1724, 1745]);
      const ys = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.23), yearTexture(y));
      ys.position.set(0, h + 0.2, front + 0.01);
      g.add(ys);
    }
    // hijsbalk met haak in de top
    g.add(M(new THREE.BoxGeometry(0.1, 0.1, 0.6), dark, 0, h + rh * 0.78, front + 0.2));
    g.add(M(new THREE.TorusGeometry(0.06, 0.015, 4, 8, Math.PI * 1.5), dark, 0, h + rh * 0.78 - 0.12, front + 0.46));
    // zadeldak achter de gevel
    const roof = gableRoof(w - 0.02, rh * 0.92, d - 0.3, rMat);
    roof.position.set(0, h, -front + 0.02);
    g.add(roof);
  }
  // schoorsteen
  if (Math.random() < 0.75) {
    const cx = rand(-w * 0.25, w * 0.25);
    g.add(M(new THREE.BoxGeometry(0.32, 0.9, 0.32), toon(0x7a4636), cx, h + rh * 0.6, -front + 0.6));
    g.add(M(new THREE.BoxGeometry(0.4, 0.08, 0.4), dark, cx, h + rh * 0.6 + 0.47, -front + 0.6));
  }
  g.userData.house = { w, h, d, cols, base, fh, floors, top, shop: !!shop, rh, roofKind: top === 'lijst' ? 'ridge' : 'gable' };
  // licht scheef of voorover, zoals echte grachtenpanden
  if (Math.random() < 0.3) g.rotation.z = rand(-0.012, 0.012);
  if (Math.random() < 0.4) g.rotation.x = rand(0.004, 0.012);
  if (shop) decorateShop(g, shop, w, d, base);
  if (merge) mergeByMaterial(g);
  return g;
}

/* ---------------- winkelpuien: elke winkel anders ---------------- */
function textTexture(text, { font = '700 64px ScoopCoin, Outfit, sans-serif', fg = '#2f2a26', bg = null, w = 512, h = 128, stroke = null, plate = null } = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  if (plate) {
    g.fillStyle = plate;
    g.beginPath();
    g.roundRect ? g.roundRect(6, 6, w - 12, h - 12, 22) : g.rect(6, 6, w - 12, h - 12);
    g.fill();
    g.strokeStyle = '#ffffff';
    g.lineWidth = 6;
    g.stroke();
  } else if (bg) {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
  }
  g.font = font;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  if (stroke) {
    g.strokeStyle = stroke;
    g.lineWidth = 6;
    g.strokeText(text, w / 2, h / 2 + 4);
  }
  g.fillStyle = fg;
  g.fillText(text, w / 2, h / 2 + 4);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
const plane = (tex, w, h) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
  return m;
};
function awning(g, w, d, kind, color, text) {
  if (kind === 'geen') return;
  const aw = w - 0.3;
  const z = d / 2;
  if (kind === 'streep' || kind === 'geschulpt') {
    const n = 6;
    for (let k = 0; k < n; k++) {
      const seg = M(new THREE.BoxGeometry(aw / n + 0.01, 0.05, 0.75), toon(k % 2 ? 0xf5eee3 : color), -aw / 2 + (aw / n) * (k + 0.5), 2.3, z + 0.36);
      seg.rotation.x = 0.38;
      seg.userData.awnSway = { base: 0.38, ph: Math.random() * 6 + k * 0.4 };
      seg.userData.keep = true;
      g.add(seg);
      if (kind === 'geschulpt') {
        const sc = M(new THREE.CylinderGeometry(aw / n / 2, aw / n / 2, 0.05, 10, 1, false, 0, Math.PI), toon(k % 2 ? 0xf5eee3 : color), -aw / 2 + (aw / n) * (k + 0.5), 2.16, z + 0.7);
        sc.rotation.x = Math.PI / 2 + 0.38;
        sc.rotation.z = Math.PI;
        g.add(sc);
      }
    }
  } else {
    // effen luifel, eventueel met tekst op de rand
    const a = M(new THREE.BoxGeometry(aw, 0.05, 0.75), toon(color), 0, 2.3, z + 0.36);
    a.rotation.x = 0.38;
    g.add(a);
    const val = M(new THREE.BoxGeometry(aw, 0.22, 0.03), toon(color), 0, 2.07, z + 0.71);
    g.add(val);
    if (text) {
      const tp = plane(textTexture(text, { font: '600 54px ScoopCoin, Outfit, sans-serif', fg: '#f5eee3', w: 512, h: 64 }), aw * 0.8, 0.17);
      tp.position.set(0, 2.07, z + 0.73);
      g.add(tp);
    }
  }
}

const SHOP_TYPES = {
  // Kaas: geschilderde letters op de gevel + hangbord met een kaaswiel
  kaas(g, w, d) {
    const z = d / 2;
    const t = plane(textTexture('KAAS & ZO', { font: '700 76px Georgia, serif', fg: '#f2c14e', stroke: '#5a3e1c' }), Math.min(2.6, w - 0.4), 0.55);
    t.position.set(0, 3.0, z + 0.02);
    g.add(t);
    const arm = M(new THREE.BoxGeometry(0.06, 0.06, 0.7), toon(0x2f2a26), -w / 2 + 0.35, 2.75, z + 0.35);
    g.add(arm);
    const wheel = M(new THREE.CylinderGeometry(0.28, 0.28, 0.1, 18), toon(0xf2c14e), -w / 2 + 0.35, 2.4, z + 0.62);
    wheel.rotation.x = Math.PI / 2;
    wheel.rotation.z = Math.PI / 2;
    g.add(wheel);
    // kazen in de etalage
    for (let k = 0; k < 4; k++) {
      const c = M(new THREE.CylinderGeometry(0.17, 0.17, 0.12, 14), toon(k % 2 ? 0xf2c14e : 0xe0a83a), -0.9 + k * 0.38, 0.62, z - 0.2);
      g.add(c);
    }
    awning(g, w, d, 'effen', 0x2f5a45);
  },
  // Fietsen: smeedijzeren hangbord met een fietsje en een fiets tegen de gevel
  fiets(g, w, d) {
    const z = d / 2;
    g.add(M(new THREE.BoxGeometry(0.05, 0.05, 0.8), toon(0x2f2a26), w / 2 - 0.45, 2.85, z + 0.4));
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d');
    x.strokeStyle = '#2f2a26';
    x.lineWidth = 7;
    x.beginPath();
    x.arc(36, 82, 24, 0, 7);
    x.moveTo(116, 82);
    x.arc(92, 82, 24, 0, 7);
    x.moveTo(36, 82);
    x.lineTo(62, 46);
    x.lineTo(92, 82);
    x.moveTo(62, 46);
    x.lineTo(88, 46);
    x.lineTo(92, 82);
    x.stroke();
    const tx = new THREE.CanvasTexture(c);
    tx.colorSpace = THREE.SRGBColorSpace;
    const sign = plane(tx, 0.6, 0.6);
    sign.position.set(w / 2 - 0.45, 2.5, z + 0.72);
    sign.rotation.y = Math.PI / 2;
    g.add(sign);
    const t = plane(textTexture('Rijwielen', { font: 'italic 600 64px Georgia, serif', fg: '#f5eee3' }), 1.9, 0.42);
    t.position.set(0, 2.95, z + 0.02);
    g.add(t);
    // fiets tegen de gevel
    const bike = new THREE.Group();
    const frame = toon(pick([0x2f5a45, 0x8a2f2f, 0x2f3e55]));
    for (const bx of [-0.42, 0.42]) {
      const wh = M(new THREE.TorusGeometry(0.28, 0.03, 6, 16), toon(0x2f2a26), bx, 0.3, 0);
      bike.add(wh);
    }
    const tube = M(new THREE.BoxGeometry(0.85, 0.05, 0.05), frame, 0, 0.52, 0);
    tube.rotation.z = 0.15;
    bike.add(tube);
    bike.add(M(new THREE.BoxGeometry(0.05, 0.45, 0.05), frame, -0.2, 0.55, 0));
    bike.position.set(-w / 2 + 0.9, 0, z + 0.3);
    bike.rotation.z = 0.06;
    g.add(bike);
    awning(g, w, d, 'geen');
  },
  // Kapper: kapperspaal, gouden letters op het raam, gordijntje
  kapper(g, w, d) {
    const z = d / 2;
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 256;
    const x = c.getContext('2d');
    x.fillStyle = '#ffffff';
    x.fillRect(0, 0, 64, 256);
    for (let k = -4; k < 12; k++) {
      x.fillStyle = k % 2 ? '#c0392b' : '#2f3e75';
      x.beginPath();
      x.moveTo(0, k * 32);
      x.lineTo(64, k * 32 + 40);
      x.lineTo(64, k * 32 + 56);
      x.lineTo(0, k * 32 + 16);
      x.fill();
    }
    const tx = new THREE.CanvasTexture(c);
    tx.colorSpace = THREE.SRGBColorSpace;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.8, 14), new THREE.MeshBasicMaterial({ map: tx }));
    pole.position.set(w / 2 - 0.25, 1.9, z + 0.18);
    pole.userData.keep = true;
    pole.userData.spin = true;
    g.add(pole);
    g.add(M(new THREE.SphereGeometry(0.1, 10, 8), toon(0xe9d38a), w / 2 - 0.25, 2.33, z + 0.18));
    const t = plane(textTexture('Kapsalon', { font: 'italic 700 70px Georgia, serif', fg: '#e9c46a', stroke: '#6b4a1a' }), 1.6, 0.4);
    t.position.set(-0.45, 1.6, z + 0.06);
    g.add(t);
    // gordijntje
    g.add(M(new THREE.BoxGeometry(w - 1.5, 0.35, 0.03), toon(0xb3a7c6), -0.45, 1.95, z + 0.05));
    awning(g, w, d, 'streep', 0x9b8aa8);
  },
  // Koffie: emaille bord, koffiekop-uithangbord, tafeltje buiten
  koffie(g, w, d) {
    const z = d / 2;
    const t = plane(textTexture('KOFFIE', { font: '700 64px ScoopCoin, Outfit, sans-serif', fg: '#ffffff', plate: '#2f4e7a', w: 384, h: 128 }), 1.3, 0.43);
    t.position.set(0, 2.95, z + 0.03);
    g.add(t);
    g.add(M(new THREE.BoxGeometry(0.05, 0.05, 0.7), toon(0x2f2a26), -w / 2 + 0.4, 2.8, z + 0.35));
    const cup = M(new THREE.CylinderGeometry(0.2, 0.15, 0.28, 14), toon(0xf5eee3), -w / 2 + 0.4, 2.5, z + 0.65);
    g.add(cup);
    g.add(M(new THREE.TorusGeometry(0.08, 0.025, 6, 12), toon(0xf5eee3), -w / 2 + 0.62, 2.5, z + 0.65));
    // tafeltje met twee stoeltjes
    g.add(M(new THREE.CylinderGeometry(0.28, 0.28, 0.04, 14), toon(0x2f2a26), 0.6, 0.72, z + 0.75));
    g.add(M(new THREE.CylinderGeometry(0.03, 0.03, 0.7, 6), toon(0x2f2a26), 0.6, 0.36, z + 0.75));
    for (const s of [-1, 1]) g.add(M(new THREE.BoxGeometry(0.3, 0.05, 0.3), toon(0x6b4a36), 0.6 + s * 0.5, 0.45, z + 0.75));
    awning(g, w, d, 'effen', 0x6b4a36, 'espresso · taart');
  },
  // Atelier: losse houten letters, ezel in de etalage, andere puikleur
  atelier(g, w, d) {
    const z = d / 2;
    const t = plane(textTexture('A T E L I E R', { font: '700 58px Georgia, serif', fg: '#8a5a3c', stroke: '#3a2418' }), 2.0, 0.4);
    t.position.set(0, 2.95, z + 0.04);
    g.add(t);
    // ezel met doek
    const ez = toon(0x8a5a3c);
    for (const s of [-1, 1]) {
      const leg = M(new THREE.BoxGeometry(0.04, 1.1, 0.04), ez, -0.5 + s * 0.2, 0.75, z - 0.25);
      leg.rotation.z = -s * 0.15;
      g.add(leg);
    }
    g.add(M(new THREE.BoxGeometry(0.5, 0.42, 0.03), toon(0x7fb3c8), -0.5, 1.0, z - 0.2));
    awning(g, w, d, 'geen');
  },
  // Bakker: houten letters, brood in de etalage
  bakker(g, w, d) {
    const z = d / 2;
    const t = plane(textTexture('Bakkerij', { font: '700 72px Georgia, serif', fg: '#f5e2b8', stroke: '#5a3a1c' }), 1.9, 0.45);
    t.position.set(0, 2.95, z + 0.03);
    g.add(t);
    for (let k = 0; k < 5; k++) {
      const br = M(new THREE.SphereGeometry(0.16, 10, 8), toon(0xc58a4a), -1.0 + k * 0.32, 0.65, z - 0.2);
      br.scale.set(1.4, 0.7, 0.8);
      g.add(br);
    }
    awning(g, w, d, 'geschulpt', 0xc99a42);
  },
  // Bloemist: emmers met bloemen op de stoep
  bloemen(g, w, d) {
    const z = d / 2;
    const t = plane(textTexture('Bloemen', { font: 'italic 700 70px Georgia, serif', fg: '#ffffff', stroke: '#3f6b48' }), 1.7, 0.42);
    t.position.set(0, 2.95, z + 0.03);
    g.add(t);
    const cols = [0xe8465f, 0xf2c14e, 0xffffff, 0xe9a6a0, 0xb39ddb, 0xf28c28];
    for (let k = 0; k < 6; k++) {
      const x = -w / 2 + 0.5 + k * ((w - 1) / 5);
      g.add(M(new THREE.CylinderGeometry(0.16, 0.13, 0.32, 10), toon(0x8a96a0), x, 0.16, z + 0.45));
      for (let f = 0; f < 4; f++) g.add(M(new THREE.SphereGeometry(0.075, 6, 5), toon(cols[(k + f) % cols.length]), x + rand(-0.08, 0.08), 0.42 + rand(0, 0.12), z + 0.45 + rand(-0.06, 0.06)));
    }
    awning(g, w, d, 'streep', 0x3f6b48);
  },
  // Antiek: krullende letters, geen luifel
  antiek(g, w, d) {
    const z = d / 2;
    const t = plane(textTexture('Antiquair', { font: 'italic 400 76px Georgia, serif', fg: '#e9c46a' }), 1.9, 0.45);
    t.position.set(0, 2.95, z + 0.03);
    g.add(t);
    g.add(M(new THREE.SphereGeometry(0.18, 10, 8), toon(0x7fb3c8), -0.7, 0.75, z - 0.2));
    g.add(M(new THREE.BoxGeometry(0.4, 0.5, 0.3), toon(0x6b4a36), 0.1, 0.65, z - 0.2));
    awning(g, w, d, 'geen');
  },
  // leeg pand (wordt later jouw binnenzaal): witgekalkte etalage met een bord Te huur
  tehuur(g, w, d) {
    const z = d / 2;
    g.add(M(new THREE.BoxGeometry(w - 1.45, 1.5, 0.03), toon(0xf1ece2), -0.45, 1.3, z + 0.06));
    const t = plane(textTexture(tr('sign.forRent'), { font: '800 80px ScoopCoin, Outfit, sans-serif', fg: '#b23a2e', bg: '#f5eee3', w: 384, h: 160 }), 1.0, 0.42);
    t.position.set(-0.45, 1.35, z + 0.09);
    g.add(t);
    awning(g, w, d, 'geen');
  },
  // Boeken: neon (één, subtiel)
  boeken(g, w, d) {
    const z = d / 2;
    const tx = textTexture('boeken', { font: '600 70px ScoopCoin, Outfit, sans-serif', fg: '#ffd9e6', stroke: '#ff7aa8' });
    const t = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.38), new THREE.MeshBasicMaterial({ map: tx, transparent: true, color: 0xffffff }));
    t.position.set(-0.45, 1.75, z + 0.06);
    g.add(t);
    for (let k = 0; k < 6; k++) g.add(M(new THREE.BoxGeometry(0.12, 0.35 + (k % 3) * 0.06, 0.25), toon([0x8a2f2f, 0x2f3e55, 0x2f5a45, 0xd6a548][k % 4]), -1.0 + k * 0.14, 0.75, z - 0.2));
    awning(g, w, d, 'effen', 0x2f3e55, 'tweedehands');
  },
};
export const SHOP_ORDER = ['kaas', 'fiets', 'kapper', 'koffie', 'atelier', 'bakker', 'bloemen', 'antiek', 'boeken'];

function decorateShop(g, shop, w, d) {
  const z = d / 2;
  const pui = toon(shop.puiColor ?? pick([0x2f3e55, 0x3f5a4c, 0x6b2d2d, 0xf3ece0, 0x2e2e33, 0x5a4636]));
  // winkelpui: pilaren, etalage en deur (elk pand een eigen deur)
  g.add(M(new THREE.BoxGeometry(w - 0.2, 0.25, 0.12), pui, 0, 2.62, z + 0.03));
  for (const s of [-1, 1]) g.add(M(new THREE.BoxGeometry(0.16, 2.5, 0.12), pui, s * (w / 2 - 0.12), 1.3, z + 0.03));
  g.add(M(new THREE.BoxGeometry(w - 1.4, 1.55, 0.05), windowGlow, -0.45, 1.3, z + 0.02, { cast: false }));
  g.add(M(new THREE.BoxGeometry(w - 1.3, 0.35, 0.12), pui, -0.45, 0.25, z + 0.04));
  const doorKind = pick(['glas', 'paneel', 'dubbel']);
  const dx = w / 2 - 0.65;
  if (doorKind === 'glas') {
    g.add(M(new THREE.BoxGeometry(0.75, 2.05, 0.06), pui, dx, 1.03, z + 0.04));
    g.add(M(new THREE.BoxGeometry(0.5, 1.4, 0.05), windowGlow, dx, 1.2, z + 0.07, { cast: false }));
  } else if (doorKind === 'paneel') {
    g.add(M(new THREE.BoxGeometry(0.75, 2.05, 0.08), toon(pick(DOORS)), dx, 1.03, z + 0.04));
    for (const y of [0.6, 1.4]) g.add(M(new THREE.BoxGeometry(0.5, 0.5, 0.04), pui, dx, y, z + 0.09));
  } else {
    for (const s of [-1, 1]) g.add(M(new THREE.BoxGeometry(0.36, 2.05, 0.08), toon(pick(DOORS)), dx + s * 0.19, 1.03, z + 0.04));
  }
  (SHOP_TYPES[shop.type] || SHOP_TYPES.kaas)(g, w, d);
  // geveltuintje of lantaarn bij sommige panden
  if (Math.random() < 0.45) {
    // stokrozen
    for (let k = 0; k < 3; k++) {
      const x = -w / 2 + 0.25 + k * 0.18;
      g.add(M(new THREE.CylinderGeometry(0.02, 0.02, 1.4, 5), toon(0x4f7a3f), x, 0.7, z + 0.15));
      for (let f = 0; f < 4; f++) g.add(M(new THREE.SphereGeometry(0.06, 6, 5), toon(pick([0xe9a6a0, 0xe8465f, 0xffffff, 0xb39ddb])), x, 0.8 + f * 0.17, z + 0.17));
    }
  }
  if (Math.random() < 0.4) {
    const lx = rand(-w / 2 + 0.5, w / 2 - 0.5);
    g.add(M(new THREE.BoxGeometry(0.04, 0.04, 0.3), toon(0x2f2a26), lx, 3.45, z + 0.15));
    g.add(M(new THREE.BoxGeometry(0.16, 0.24, 0.16), toon(0xfff2c4, { params: { emissive: 0xffc26b, emissiveIntensity: 0.3 } }), lx, 3.3, z + 0.32));
  }
}

/* ---------------- rijen ---------------- */
/** Winkelstraat: buurpanden met winkelpui, met de voorgevel op dezelfde lijn als jouw zaak. */
export function buildShopRow(_signTex, { front = 2.0, back = -5.6, gaps = [] } = {}) {
  const g = new THREE.Group();
  const d = front - back;
  let n = 0;
  const put = (x1, x2) => {
    let x = x1;
    while (x2 - x > 1.8) {
      const w = Math.min(x2 - x, rand(3.0, 4.2));
      const type = SHOP_ORDER[n++ % SHOP_ORDER.length];
      const plaster = Math.random() < 0.3;
      const house = canalHouse(w, 2 + Math.floor(rand(0, 3)), plaster ? pick(PLASTER) : pick(BRICK), pick(['trap', 'hals', 'klok', 'tuit', 'lijst']), { d, plaster, shop: { type } });
      house.position.set(x + w / 2, 0, front - d / 2);
      g.add(house);
      x += w;
    }
  };
  for (const [x1, x2] of gaps) put(x1, x2);
  return g;
}

/** Rij panden achter de winkelstraat (je kijkt tegen hun gevels aan), met achtertuintjes ertussen. */
export function buildCanalTown() {
  const g = new THREE.Group();
  let x = -30;
  while (x < 34) {
    const w = rand(2.4, 3.6);
    const plaster = Math.random() < 0.3;
    const house = canalHouse(w, 3 + Math.floor(rand(0, 3)), plaster ? pick(PLASTER) : pick(BRICK), pick(['trap', 'hals', 'klok', 'tuit', 'lijst', 'klok']), { plaster });
    house.position.set(x + w / 2, 0, -9.4);
    g.add(house);
    x += w + 0.03;
  }
  g.add(buildGardens(-30, 34, -7.75, -5.65));
  g.add(buildSkyline());
  return g;
}

/** Achtertuintjes tussen de winkelstraat en de rij erachter: gras, schuttingen, schuurtjes, een boompje. */
function buildGardens(x1, x2, zFront, zBack) {
  const g = new THREE.Group();
  const grass = M(new THREE.BoxGeometry(x2 - x1, 0.05, zFront - zBack - 0.05), toon(0x8fae6e), (x1 + x2) / 2, 0.02, (zFront + zBack) / 2, { cast: false });
  g.add(grass);
  const wood = toon(0x8a6448);
  const wood2 = toon(0x6e5038);
  for (let x = x1; x < x2; x += rand(3, 4.5)) {
    // schutting tussen de tuintjes
    g.add(M(new THREE.BoxGeometry(0.06, 1.2, zFront - zBack - 0.1), wood, x, 0.6, (zFront + zBack) / 2));
    if (Math.random() < 0.45) {
      // schuurtje
      const sx = x + rand(0.8, 2.2);
      g.add(M(new THREE.BoxGeometry(1.1, 1.1, 1.0), wood2, sx, 0.55, zBack + 0.65));
      const r = M(new THREE.BoxGeometry(1.25, 0.08, 1.15), toon(0x3d3a38), sx, 1.15, zBack + 0.65);
      r.rotation.x = 0.15;
      g.add(r);
    } else if (Math.random() < 0.5) {
      const tx = x + rand(1, 2.5);
      g.add(M(new THREE.CylinderGeometry(0.07, 0.09, 1.2, 6), toon(0x6b4a36), tx, 0.6, (zFront + zBack) / 2));
      g.add(M(new THREE.SphereGeometry(0.65, 8, 6), toon(pick([0x6f9a5a, 0x7fa66a, 0x5e8a4e])), tx, 1.55, (zFront + zBack) / 2));
    }
  }
  mergeByMaterial(g);
  return g;
}

/** Horizon: daken met schoorstenen, een kerktoren, een molen en bomen in de verte (vervaagt in de nevel). */
function buildSkyline() {
  const g = new THREE.Group();
  const far = toon(0x9a8478);
  const farRoof = toon(0x7d5c4e);
  const farTree = toon(0x7f9a72);
  for (let row = 0; row < 2; row++) {
    const z = -15 - row * 6;
    let x = -40;
    while (x < 44) {
      const w = rand(2.5, 4.5),
        h = rand(4, 8) + row * 1.5;
      g.add(M(new THREE.BoxGeometry(w, h, 3), far, x + w / 2, h / 2, z, { cast: false }));
      const r = gableRoof(w, rand(1.2, 2.2), 3, farRoof);
      r.position.set(x + w / 2, h, z - 1.5);
      g.add(r);
      if (Math.random() < 0.4) g.add(M(new THREE.BoxGeometry(0.3, 1, 0.3), farRoof, x + w / 2 + rand(-0.6, 0.6), h + 1.2, z));
      x += w + (Math.random() < 0.15 ? rand(1, 3) : 0);
    }
  }
  // kerktoren
  const tx = 8,
    tz = -24;
  g.add(M(new THREE.BoxGeometry(2.4, 13, 2.4), far, tx, 6.5, tz, { cast: false }));
  g.add(M(new THREE.BoxGeometry(1.8, 3, 1.8), far, tx, 14.5, tz, { cast: false }));
  const spire = M(new THREE.ConeGeometry(1.2, 5, 8), toon(0x4f5862), tx, 18.5, tz, { cast: false });
  g.add(spire);
  // molen
  const mx = -18,
    mz = -26;
  g.add(M(new THREE.CylinderGeometry(1.3, 2.0, 9, 8), far, mx, 4.5, mz, { cast: false }));
  g.add(M(new THREE.ConeGeometry(1.6, 2, 8), farRoof, mx, 10, mz, { cast: false }));
  const blades = new THREE.Group();
  blades.position.set(mx, 9.2, mz + 1.7);
  for (let k = 0; k < 4; k++) {
    const b = M(new THREE.BoxGeometry(0.5, 6, 0.1), toon(0xe8dcc4), 0, 3, 0, { cast: false });
    const arm = new THREE.Group();
    arm.add(b);
    arm.rotation.z = (k * Math.PI) / 2;
    blades.add(arm);
  }
  blades.userData.keep = true;
  blades.traverse((o) => (o.userData.keep = true));
  blades.userData.mill = true;
  g.add(blades);
  // bomen aan de horizon
  for (let k = 0; k < 18; k++) {
    const x = rand(-40, 44),
      z = rand(-20, -13);
    g.add(M(new THREE.SphereGeometry(rand(1, 1.8), 7, 5), farTree, x, rand(3, 5), z, { cast: false }));
  }
  mergeByMaterial(g);
  return g;
}

/** Winter: een dun laagje sneeuw dat de dakvorm volgt (geen platte plaat). */
export function snowOnRoof(house, white) {
  const u = house.userData.house;
  if (!u) return;
  const { w, h, d, rh = 1.2, roofKind = 'gable' } = u;
  if (roofKind === 'ridge') {
    const half = d / 2;
    const len = Math.hypot(half, rh);
    const ang = Math.atan2(rh, half);
    for (const s of [-1, 1]) {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, 0.05, len), white);
      slab.position.set(0, h + rh / 2 + 0.04, (s * half) / 2);
      slab.rotation.x = s * ang;
      house.add(slab);
    }
    return;
  }
  const half = w / 2 + 0.08;
  const len = Math.hypot(half, rh * 0.92);
  const ang = Math.atan2(rh * 0.92, half);
  for (const s of [-1, 1]) {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(len, 0.05, d - 0.35), white);
    slab.position.set((s * half) / 2, h + (rh * 0.92) / 2 + 0.04, -0.15);
    slab.rotation.z = -s * ang;
    house.add(slab);
  }
}
