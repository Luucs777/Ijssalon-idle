// Tweede zaak "Aan de kust": strand en zee aan de overkant van de boulevard, duinen met helmgras,
// een vuurtoren, strandhuisjes als buren en een houten vlonder voor de zaak. Eigen ontwerp, laag aantal polygonen.
import * as THREE from 'three';
import { toon } from './materials.js';
import { M, rbox } from './builders.js';
import { LAYOUT, SHOP as SHOPDEF } from './layout.js';
import { t as tr } from '../i18n.js';
import { boardTexture } from './sprites.js';

const rand = (a, b) => a + Math.random() * (b - a);
const HUT_COLS = [0x8fb5c9, 0xe9a6a0, 0xf2d27a, 0xa7bf9c, 0xf5eee3, 0x6d8fb0, 0xd98a6c];

function plane(w, d, color, x, y, z) {
  const m = M(new THREE.PlaneGeometry(w, d), toon(color, { outline: false }), x, y, z, { cast: false });
  m.rotation.x = -Math.PI / 2;
  return m;
}

/** Een strandhuisje: houten planken (horizontale latten), zadeldak, witte rand, deurtje. */
export function beachHut(w, h, color, { d = 4, door = true } = {}) {
  const g = new THREE.Group();
  const wall = toon(color);
  const trim = toon(0xfaf6ee);
  g.add(M(new THREE.BoxGeometry(w, h, d), wall, 0, h / 2, 0));
  // latten
  for (let y = 0.35; y < h; y += 0.35) g.add(M(new THREE.BoxGeometry(w + 0.04, 0.04, d + 0.04), toon(new THREE.Color(color).multiplyScalar(0.88).getHex(), { outline: false }), 0, y, 0, { cast: false }));
  // dak
  const roofH = Math.min(1.6, w * 0.38);
  const shape = new THREE.Shape([new THREE.Vector2(-w / 2 - 0.25, 0), new THREE.Vector2(w / 2 + 0.25, 0), new THREE.Vector2(0, roofH)]);
  const roof = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: d + 0.4, bevelEnabled: false }), toon(0x9fb3bf));
  roof.position.set(0, h, -d / 2 - 0.2);
  roof.castShadow = true;
  g.add(roof);
  g.add(M(new THREE.BoxGeometry(w + 0.1, 0.12, 0.12), trim, 0, h, d / 2 + 0.06));
  if (door) {
    g.add(M(rbox(0.8, 1.7, 0.08, 0.04), toon(0xfaf6ee), -w * 0.18, 0.85, d / 2 + 0.04));
    g.add(M(rbox(0.9, 0.7, 0.08, 0.04), toon(0xdff4ff), w * 0.22, 1.5, d / 2 + 0.04));
    g.add(M(new THREE.BoxGeometry(1.0, 0.08, 0.14), trim, w * 0.22, 1.12, d / 2 + 0.08));
  }
  return g;
}

function lighthouse() {
  const g = new THREE.Group();
  const red = toon(0xc0503e),
    white = toon(0xfaf6ee);
  for (let i = 0; i < 6; i++) {
    const r1 = 1.5 - i * 0.14,
      r2 = 1.5 - (i + 1) * 0.14;
    g.add(M(new THREE.CylinderGeometry(r2, r1, 1.6, 14), i % 2 ? white : red, 0, 0.8 + i * 1.6, 0));
  }
  g.add(M(new THREE.CylinderGeometry(0.9, 0.9, 0.2, 14), toon(0x2f3e55), 0, 9.7, 0));
  const lamp = M(new THREE.CylinderGeometry(0.62, 0.62, 1.0, 10), toon(0xfff2c4, { params: { emissive: 0xffd27a, emissiveIntensity: 0.6 } }), 0, 10.3, 0);
  g.add(lamp);
  g.add(M(new THREE.ConeGeometry(0.9, 0.9, 14), red, 0, 11.25, 0));
  g.userData.lamp = lamp;
  return g;
}

function dune(w, h, d) {
  const g = new THREE.Group();
  const s = M(new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), toon(0xe9d2a0), 0, 0, 0);
  s.scale.set(w, h, d);
  g.add(s);
  // helmgras
  for (let i = 0; i < Math.round(w * 2); i++) {
    const a = rand(0, Math.PI * 2),
      r = rand(0.1, 0.75);
    const x = Math.cos(a) * w * r,
      z = Math.sin(a) * d * r;
    const y = h * Math.sqrt(Math.max(0, 1 - r * r)) - 0.05;
    const tuft = M(new THREE.ConeGeometry(0.22, 0.8, 5), toon(0x8fa868), x, y + 0.35, z);
    tuft.rotation.z = rand(-0.25, 0.25);
    g.add(tuft);
  }
  return g;
}

function sailboat(color) {
  const g = new THREE.Group();
  g.add(M(rbox(2.2, 0.4, 0.8, 0.15), toon(0xfaf6ee), 0, 0.2, 0));
  g.add(M(new THREE.CylinderGeometry(0.04, 0.04, 2.6, 6), toon(0x7a5a40), 0.1, 1.6, 0));
  const sail = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(1.1, 0), new THREE.Vector2(0, 2.2)])), toon(color, { side: THREE.DoubleSide }));
  sail.position.set(0.15, 0.5, 0);
  g.add(sail);
  return g;
}

function parasolBeach(color) {
  const g = new THREE.Group();
  g.add(M(new THREE.CylinderGeometry(0.03, 0.03, 1.8, 6), toon(0xfaf6ee), 0, 0.9, 0));
  const n = 8;
  for (let k = 0; k < n; k++) {
    const seg = M(new THREE.ConeGeometry(0.95, 0.4, n, 1, true, (k / n) * Math.PI * 2, (Math.PI * 2) / n), toon(k % 2 ? 0xfaf6ee : color), 0, 1.85, 0);
    g.add(seg);
  }
  g.add(M(rbox(0.6, 0.08, 1.4, 0.03), toon(color), 0.7, 0.18, 0.2));
  return g;
}

/**
 * De hele kustomgeving. Geeft { group, update(dt, t) } terug.
 * Coördinaten: de zaak staat rond x -6.6..6.6, z -5.6..2; de boulevard ligt op z 12–16.
 */
export function buildCoast({ hallX2 = LAYOUT.hall?.x2 ?? 18.6 } = {}) {
  const g = new THREE.Group();
  // houten vlonder voor de zaak (in plaats van het tegelplein)
  const deck = new THREE.Group();
  deck.add(plane(80, 10.2, 0xd8b88a, 0, 0.006, 6.9));
  for (let x = -40; x < 40; x += 0.6) deck.add(plane(0.04, 10.2, 0xb8956a, x, 0.009, 6.9));
  g.add(deck);
  // strandsfeer op de vlonder: vlaggetjeslijn, parasols met ligstoelen aan de randen, een reddingsboei en surfplanken
  const flagCols = [0xe9a6a0, 0x8fb5c9, 0xf2d27a, 0xa7bf9c, 0xfaf6ee];
  for (const side of [-1, 1]) {
    const x0 = side * 7.4,
      x1 = side * 15;
    g.add(M(new THREE.CylinderGeometry(0.05, 0.05, 3.2, 6), toon(0xfaf6ee), x0, 1.6, 9.6));
    g.add(M(new THREE.CylinderGeometry(0.05, 0.05, 3.2, 6), toon(0xfaf6ee), x1, 1.6, 9.6));
    for (let i = 0; i < 12; i++) {
      const k = (i + 0.5) / 12;
      const fx = x0 + (x1 - x0) * k;
      const fy = 3.0 - Math.sin(k * Math.PI) * 0.45;
      const f = M(new THREE.ConeGeometry(0.16, 0.34, 3), toon(flagCols[i % flagCols.length], { outline: false }), fx, fy, 9.6, { cast: false });
      f.rotation.x = Math.PI;
      g.add(f);
    }
    for (let j = 0; j < 2; j++) {
      const pz = 5.2 + j * 2.6;
      const ps = parasolBeach(flagCols[(j + (side > 0 ? 2 : 0)) % flagCols.length]);
      ps.position.set(side * (9.5 + j * 2.4), 0, pz);
      g.add(ps);
    }
  }
  // reddingsboei aan een paaltje en een rek met surfplanken naast de deur
  const post = new THREE.Group();
  post.add(M(new THREE.BoxGeometry(0.12, 1.6, 0.12), toon(0xfaf6ee), 0, 0.8, 0));
  const ring = M(new THREE.TorusGeometry(0.32, 0.1, 8, 16), toon(0xe0543e), 0, 1.25, 0.1);
  post.add(ring);
  for (let k = 0; k < 4; k++) {
    const band = M(new THREE.TorusGeometry(0.32, 0.105, 4, 4, 0.35), toon(0xfaf6ee, { outline: false }), 0, 1.25, 0.1, { cast: false });
    band.rotation.z = (k * Math.PI) / 2;
    post.add(band);
  }
  post.position.set(-6.2, 0, 3.4);
  g.add(post);
  [0xf2d27a, 0x8fb5c9, 0xe9a6a0].forEach((c, i) => {
    const b = M(new THREE.CapsuleGeometry(0.16, 1.4, 4, 8), toon(c), 7.6 + i * 0.4, 0.95, 3.0);
    b.scale.z = 0.25;
    b.rotation.z = 0.12;
    g.add(b);
  });
  // achter de zaak: duinen
  g.add(plane(140, 60, 0xe9d2a0, 0, 0.002, -36));
  for (const [x, z, w, h] of [
    [-30, -16, 8, 1.8],
    [-18, -15, 6, 1.4],
    [-6, -18, 9, 2.2],
    [8, -17, 7, 1.7],
    [22, -16, 8, 1.9],
    [34, -17, 7, 1.6],
  ]) {
    const du = dune(w, h, 4.5);
    du.position.set(x, 0, z);
    g.add(du);
  }
  const lh = lighthouse();
  lh.position.set(-27, 0, -20);
  g.add(lh);
  // strandhuisjes als buren (links van de zaak, en rechts van het buurpand)
  const huts = [];
  let x = SHOPDEF.x1 - 0.3;
  for (let i = 0; x > -34; i++) {
    const w = rand(3.2, 4.4);
    const h = rand(3.4, 4.6);
    const hut = beachHut(w, h, HUT_COLS[i % HUT_COLS.length], { d: 6.8 });
    hut.position.set(x - w / 2, 0, -1.8);
    g.add(hut);
    huts.push(hut);
    x -= w + 0.25;
  }
  x = hallX2 + 0.3;
  for (let i = 3; x < 36; i++) {
    const w = rand(3.2, 4.4);
    const h = rand(3.4, 4.6);
    const hut = beachHut(w, h, HUT_COLS[i % HUT_COLS.length], { d: 6.8 });
    hut.position.set(x + w / 2, 0, -1.8);
    g.add(hut);
    x += w + 0.25;
  }
  // aan de overkant van de boulevard: strand, vloedlijn en zee
  g.add(plane(140, 7, 0xf1dcae, 0, 0.005, 19.9));
  const wet = plane(140, 1.4, 0xdcc394, 0, 0.007, 23.2);
  g.add(wet);
  const sea = plane(160, 70, 0x4fb0c6, 0, -0.02, 59);
  g.add(sea);
  const foam = [];
  for (let i = 0; i < 3; i++) {
    const f = plane(140, 0.28, 0xffffff, 0, 0.012, 24 + i * 1.1);
    f.material = f.material.clone();
    f.material.transparent = true;
    f.material.opacity = 0.7 - i * 0.2;
    g.add(f);
    foam.push({ m: f, base: 24 + i * 1.1, ph: i * 1.7 });
  }
  // parasols en strandstoelen op het zand
  [0xe9a6a0, 0x8fb5c9, 0xf2d27a, 0xa7bf9c, 0xe9a6a0, 0x8fb5c9].forEach((c, i) => {
    const p = parasolBeach(c);
    p.position.set(-25 + i * 10 + rand(-1.5, 1.5), 0, 19.5 + rand(-1.2, 1.4));
    p.rotation.y = rand(0, Math.PI);
    g.add(p);
  });
  // zeilbootjes
  const boats = [0xe9a6a0, 0xf2d27a, 0x8fb5c9].map((c, i) => {
    const b = sailboat(c);
    b.position.set(-30 + i * 26, 0, 34 + i * 6);
    g.add(b);
    return { b, sp: rand(0.4, 0.8) * (i % 2 ? -1 : 1), ph: rand(0, 6) };
  });
  g.traverse((o) => o.isMesh && o.castShadow !== false && (o.receiveShadow = true));
  return {
    group: g,
    huts,
    lighthouse: lh,
    update(dt, t) {
      for (const f of foam) {
        const k = Math.sin(t * 0.6 + f.ph);
        f.m.position.z = f.base + k * 0.45;
        f.m.material.opacity = 0.25 + 0.35 * (0.5 + 0.5 * k);
      }
      for (const bt of boats) {
        bt.b.position.x += bt.sp * dt;
        if (bt.b.position.x > 60) bt.b.position.x = -60;
        if (bt.b.position.x < -60) bt.b.position.x = 60;
        bt.b.rotation.z = Math.sin(t * 1.2 + bt.ph) * 0.05;
        bt.b.position.y = Math.sin(t * 1.5 + bt.ph) * 0.06;
      }
      lh.userData.lamp.rotation.y += dt * 0.8;
    },
  };
}

/** Het buurpand (later je binnenzaal) aan de kust: twee leegstaande strandhuisjes met een bord "Te huur". */
export function buildCoastLot(h) {
  const g = new THREE.Group();
  const w = h.x2 - h.x1,
    d = h.z2 - h.z1;
  const a = beachHut(w * 0.52, 4.2, 0xd9cfc0, { d, door: false });
  a.position.set(h.x1 + (w * 0.52) / 2, 0, (h.z1 + h.z2) / 2);
  const b = beachHut(w * 0.48, 3.8, 0xc9d3d6, { d, door: false });
  b.position.set(h.x2 - (w * 0.48) / 2, 0, (h.z1 + h.z2) / 2);
  g.add(a, b);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.6), new THREE.MeshBasicMaterial({ map: boardTexture(tr('sign.forRent'), '#F5EEE3', '#B23A2E'), transparent: true }));
  sign.position.set((h.x1 + h.x2) / 2, 2.0, h.z2 + 0.06);
  g.add(sign);
  return g;
}
