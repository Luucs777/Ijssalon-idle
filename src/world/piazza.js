// Derde zaak "Italiaans plein": gestuukte panden in warme kleuren met groene luiken en balkonnetjes als buren,
// en aan de overkant van de straat een piazza met fontein, klokkentoren, cipressen, Vespa's en caféparasols.
// Eigen ontwerp, laag aantal polygonen.
import * as THREE from 'three';
import { toon, softBox } from './materials.js';
import { M } from './builders.js';
import { LAYOUT, SHOP as SHOPDEF } from './layout.js';
import { t as tr } from '../i18n.js';
import { boardTexture } from './sprites.js';

const rand = (a, b) => a + Math.random() * (b - a);
const STUCCO = [0xe8b87a, 0xd98c6a, 0xf0d3a8, 0xe9a6a0, 0xc97b5a, 0xf3e2c4, 0xd9a35f];
const SHUTTER = [0x5f8a5a, 0x4f7b6e, 0x6f9a6a, 0x8a6a4a];

function plane(w, d, color, x, y, z) {
  const m = M(new THREE.PlaneGeometry(w, d), toon(color, { outline: false }), x, y, z, { cast: false });
  m.rotation.x = -Math.PI / 2;
  return m;
}

/** Een gestuukt pand: warme gevelkleur, terracotta dakrand, ramen met groene luiken, soms een balkon met bloemen. */
export function stuccoHouse(w, h, color, { d = 6, front = 1 } = {}) {
  const g = new THREE.Group();
  g.add(M(softBox(w, h, d), toon(color), 0, h / 2, 0));
  // dak: lage terracotta kap
  const roof = M(new THREE.ConeGeometry(Math.max(w, d) * 0.71, 0.55, 4), toon(0xb8553a), 0, h + 0.3, 0);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d));
  g.add(roof);
  g.add(M(softBox(w + 0.2, 0.18, d + 0.2), toon(0xf3e9d8), 0, h, 0));
  const shut = SHUTTER[Math.floor(Math.random() * SHUTTER.length)];
  const floors = Math.max(1, Math.floor((h - 1.4) / 1.5));
  const cols = Math.max(1, Math.floor(w / 1.6));
  const z = (front * d) / 2 + 0.02;
  for (let f = 0; f < floors; f++) {
    const y = 1.9 + f * 1.5;
    for (let c = 0; c < cols; c++) {
      const x = -w / 2 + (w / cols) * (c + 0.5);
      g.add(M(new THREE.PlaneGeometry(0.55, 0.85), toon(0x3a3a44, { outline: false }), x, y, z, { cast: false }));
      for (const s of [-1, 1]) {
        const sh = M(softBox(0.28, 0.9, 0.05), toon(shut), x + s * 0.43, y, z + 0.03);
        g.add(sh);
      }
      if (f === 0 && Math.random() < 0.45) {
        // balkonnetje met geraniums
        g.add(M(softBox(0.95, 0.08, 0.45), toon(0xf3e9d8), x, y - 0.5, z + 0.22));
        g.add(M(softBox(0.95, 0.35, 0.04), toon(0x3a3330), x, y - 0.3, z + 0.43));
        for (let k = 0; k < 3; k++) g.add(M(new THREE.SphereGeometry(0.1, 6, 5), toon([0xe0543e, 0xf2a0b0, 0xffffff][k % 3]), x - 0.3 + k * 0.3, y - 0.12, z + 0.36));
      }
    }
  }
  if (front) g.rotation.y = front > 0 ? 0 : Math.PI;
  return g;
}

function cypress(h = 4.5) {
  const g = new THREE.Group();
  g.add(M(new THREE.CylinderGeometry(0.1, 0.13, 0.7, 6), toon(0x6b4a36), 0, 0.35, 0));
  const c = M(new THREE.SphereGeometry(0.6, 10, 8), toon(0x3f6b3a), 0, 0.6 + h / 2, 0);
  c.scale.set(1, h / 1.2, 1);
  g.add(c);
  return g;
}

function vespa(color) {
  const g = new THREE.Group();
  const body = M(new THREE.CapsuleGeometry(0.22, 0.7, 4, 10), toon(color), 0, 0.45, 0);
  body.rotation.z = Math.PI / 2;
  g.add(body);
  g.add(M(softBox(0.42, 0.1, 0.3), toon(0x3a3330), -0.15, 0.72, 0));
  g.add(M(softBox(0.08, 0.6, 0.08), toon(color), 0.42, 0.85, 0));
  g.add(M(softBox(0.08, 0.06, 0.6), toon(0x3a3330), 0.42, 1.15, 0));
  for (const x of [-0.42, 0.45]) {
    const wh = M(new THREE.TorusGeometry(0.17, 0.07, 6, 12), toon(0x2e2e33), x, 0.2, 0);
    g.add(wh);
  }
  g.add(M(new THREE.SphereGeometry(0.07, 6, 5), toon(0xfff1c9), 0.5, 0.95, 0));
  return g;
}

function cafeTable(umbrella) {
  const g = new THREE.Group();
  g.add(M(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 14), toon(0xfaf6ee), 0, 0.74, 0));
  g.add(M(new THREE.CylinderGeometry(0.04, 0.04, 0.74, 6), toon(0x3a3330), 0, 0.37, 0));
  for (const a of [0, Math.PI]) {
    const ch = new THREE.Group();
    ch.add(M(softBox(0.38, 0.05, 0.38), toon(0x3a3330), 0, 0.45, 0));
    ch.add(M(softBox(0.38, 0.45, 0.05), toon(0x3a3330), 0, 0.68, -0.18));
    ch.position.set(Math.sin(a) * 0.7, 0, Math.cos(a) * 0.7);
    ch.rotation.y = a + Math.PI;
    g.add(ch);
  }
  if (umbrella) {
    g.add(M(new THREE.CylinderGeometry(0.03, 0.03, 2.2, 6), toon(0xfaf6ee), 0, 1.1, 0));
    const top = M(new THREE.ConeGeometry(1.25, 0.45, 8), toon(umbrella), 0, 2.25, 0);
    g.add(top);
  }
  return g;
}

function fountain() {
  const g = new THREE.Group();
  g.add(M(new THREE.CylinderGeometry(2.3, 2.45, 0.6, 24), toon(0xeee3cf), 0, 0.3, 0));
  const water = M(new THREE.CylinderGeometry(2.05, 2.05, 0.05, 24), toon(0x7cc6d8, { outline: false }), 0, 0.56, 0, { cast: false });
  g.add(water);
  g.add(M(new THREE.CylinderGeometry(0.3, 0.4, 1.6, 10), toon(0xe6d8bf), 0, 1.2, 0));
  g.add(M(new THREE.CylinderGeometry(0.9, 0.5, 0.28, 16), toon(0xeee3cf), 0, 2.05, 0));
  g.add(M(new THREE.CylinderGeometry(0.15, 0.2, 0.7, 8), toon(0xe6d8bf), 0, 2.5, 0));
  g.add(M(new THREE.SphereGeometry(0.22, 10, 8), toon(0xeee3cf), 0, 2.95, 0));
  // waterstraaltjes (zacht op en neer)
  const jets = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const j = M(new THREE.SphereGeometry(0.08, 6, 5), toon(0xbfe6f0, { outline: false }), Math.cos(a) * 0.75, 2.1, Math.sin(a) * 0.75, { cast: false });
    g.add(j);
    jets.push({ j, a, ph: i * 0.9 });
  }
  g.userData.jets = jets;
  g.userData.water = water;
  return g;
}

function campanile() {
  const g = new THREE.Group();
  g.add(M(softBox(3, 13, 3), toon(0xc98a5e), 0, 6.5, 0));
  for (let y = 2; y < 12; y += 2.2) g.add(M(softBox(3.12, 0.12, 3.12), toon(0xf3e9d8), 0, y, 0));
  // klokkenkamer met vier pijlers
  for (const [x, z] of [[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]]) g.add(M(softBox(0.4, 2.2, 0.4), toon(0xc98a5e), x, 14.1, z));
  g.add(M(new THREE.SphereGeometry(0.5, 10, 8), toon(0xd6a548), 0, 13.9, 0));
  g.add(M(softBox(3.3, 0.3, 3.3), toon(0xf3e9d8), 0, 15.3, 0));
  const roof = M(new THREE.ConeGeometry(2.4, 2.4, 4), toon(0xb8553a), 0, 16.6, 0);
  roof.rotation.y = Math.PI / 4;
  g.add(roof);
  return g;
}

/**
 * De hele piazza-omgeving. Geeft { group, update(dt, t) } terug.
 * Coördinaten: de zaak staat rond x -6.6..6.6, z -5.6..2; de straat ligt op z 12–16; het plein daarachter.
 */
export function buildPiazza({ hallX2 = LAYOUT.hall?.x2 ?? 18.6 } = {}) {
  const g = new THREE.Group();
  let x;
  // het plein aan de overkant: lichte travertijn met een sierrand
  g.add(plane(140, 26, 0xead8bd, 0, 0.004, 29));
  for (let r = 0; r < 3; r++) {
    const ring = M(new THREE.RingGeometry(3.4 + r * 2.2, 3.7 + r * 2.2, 40), toon(r % 2 ? 0xd9b48a : 0xc98a5e, { outline: false }), 0, 0.008 + r * 0.001, 25, { cast: false });
    ring.rotation.x = -Math.PI / 2;
    g.add(ring);
  }
  const f = fountain();
  f.position.set(0, 0, 25);
  g.add(f);
  const tower = campanile();
  tower.position.set(-17, 0, 38);
  g.add(tower);
  // achter de zaak: een rij hogere panden en een tweede toren (geen lege lucht achter je ijssalon)
  g.add(plane(160, 40, 0xd9c3a0, 0, 0.003, -26));
  x = -44;
  for (let i = 0; x < 44; i++) {
    const w = rand(4.5, 7);
    const hs = stuccoHouse(w, rand(8, 12), STUCCO[(i + 1) % STUCCO.length], { d: 7 });
    hs.position.set(x + w / 2, 0, -12.5);
    g.add(hs);
    x += w + 0.1;
  }
  const tower2 = campanile();
  tower2.position.set(10, 0, -19);
  tower2.scale.setScalar(1.15);
  g.add(tower2);
  for (const cx of [-30, -22, 26, 34]) {
    const c = cypress(5.5);
    c.position.set(cx, 0, -17.5);
    g.add(c);
  }
  // panden rond het plein (achterkant, met de gevel naar de straat)
  x = -42;
  for (let i = 0; x < 42; i++) {
    const w = rand(4, 6.2);
    const h = rand(5, 8.5);
    if (Math.abs(x + w / 2 + 17) > 3) {
      const hs = stuccoHouse(w, h, STUCCO[i % STUCCO.length], { d: 6, front: -1 });
      hs.position.set(x + w / 2, 0, 42);
      g.add(hs);
    }
    x += w + 0.1;
  }
  // buren in de straat (links van de zaak, rechts van het buurpand)
  const houses = [];
  x = SHOPDEF.x1 - 0.2;
  for (let i = 0; x > -40; i++) {
    const w = rand(3.6, 5.2);
    const hs = stuccoHouse(w, rand(5, 7.5), STUCCO[(i + 2) % STUCCO.length], { d: 6.8 });
    hs.position.set(x - w / 2, 0, -1.8);
    g.add(hs);
    houses.push(hs);
    x -= w + 0.1;
  }
  x = hallX2 + 0.2;
  for (let i = 0; x < 40; i++) {
    const w = rand(3.6, 5.2);
    const hs = stuccoHouse(w, rand(5, 7.5), STUCCO[(i + 4) % STUCCO.length], { d: 6.8 });
    hs.position.set(x + w / 2, 0, -1.8);
    g.add(hs);
    x += w + 0.1;
  }
  // waslijnen tussen de buren (een knipoog)
  const lineCols = [0xffffff, 0xe9a6a0, 0x8fb5c9, 0xf2d27a];
  for (const lx of [-14, -24]) {
    g.add(M(new THREE.CylinderGeometry(0.01, 0.01, 4, 4), toon(0x6b6258), lx, 5.4, 1.9, { cast: false }).rotateZ(Math.PI / 2));
    for (let k = 0; k < 5; k++) g.add(M(new THREE.PlaneGeometry(0.4, 0.5), toon(lineCols[k % 4], { outline: false, params: { side: THREE.DoubleSide } }), lx - 1.6 + k * 0.8, 5.1, 1.92, { cast: false }));
  }
  // cipressen en caféterrasjes rond de fontein
  for (const [cx, cz, h] of [[-9, 20, 5], [9, 20, 4.6], [-26, 30, 5.5], [24, 31, 5.2], [-12, 36, 4.2], [14, 36, 4.8]]) {
    const c = cypress(h);
    c.position.set(cx, 0, cz);
    g.add(c);
  }
  [[-6, 30, 0xb8433a], [6, 30, 0xf5eee3], [-12, 26, 0x5f8a5a], [12, 26, 0xb8433a], [0, 33, 0x5f8a5a]].forEach(([cx, cz, col]) => {
    const tb = cafeTable(col);
    tb.position.set(cx, 0, cz);
    g.add(tb);
  });
  // Vespa's op de stoep
  [[0x8fd0c4, -9.2, 10.6], [0xe0543e, -10.6, 10.8], [0xf2d27a, 21, 10.6]].forEach(([c, vx, vz], i) => {
    const v = vespa(c);
    v.position.set(vx, 0, vz);
    v.rotation.y = i === 2 ? Math.PI * 0.9 : Math.PI * 0.1;
    g.add(v);
  });
  g.traverse((o) => o.isMesh && o.castShadow !== false && (o.receiveShadow = true));
  return {
    group: g,
    houses,
    update(dt, t) {
      for (const j of f.userData.jets) j.j.position.y = 2.1 + Math.abs(Math.sin(t * 2.2 + j.ph)) * 0.25 - 0.1;
      f.userData.water.position.y = 0.56 + Math.sin(t * 1.3) * 0.01;
    },
  };
}

/** Het buurpand (later je binnenzaal) op het plein: een leegstaand gestuukt pand met een bord "Te huur". */
export function buildPiazzaLot(h) {
  const g = new THREE.Group();
  const w = h.x2 - h.x1,
    d = h.z2 - h.z1;
  const a = stuccoHouse(w, 5.4, 0xe2cfae, { d });
  a.position.set((h.x1 + h.x2) / 2, 0, (h.z1 + h.z2) / 2);
  g.add(a);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.6), new THREE.MeshBasicMaterial({ map: boardTexture(tr('sign.forRent'), '#F5EEE3', '#B23A2E'), transparent: true }));
  sign.position.set((h.x1 + h.x2) / 2, 1.6, h.z2 + 0.08);
  g.add(sign);
  return g;
}
