// Hollandse gracht: grachtenpanden met gevels, een gracht met bootjes, kade, fietsen en bomen,
// plus dag en nacht (lantaarns en ramen gaan 's avonds aan). Alles procedureel, eigen ontwerp.
import * as THREE from 'three';
import { toon, PAL } from './materials.js';
import { M, rbox } from './builders.js';
import { brickGrayTexture, boxUVMeters } from './sprites.js';

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const BRICKS = [0x9c5a43, 0x7a4636, 0x5e3b30, 0xb8735a, 0x8f6a55, 0x6f7f74, 0x4f5a66, 0xd9c7a8, 0x3e4a48, 0xa9846a];
const TRIMS = [0xf3ece0, 0xe9e2d6, 0xf5eee3];

// ramen/lantaarns en de grachtenpanden zelf staan in glow.js en town.js
import { windowGlow, lampGlow } from './glow.js';
export { windowGlow };
export { canalHouse, buildShopRow, buildCanalTown } from './town.js';

/** Gracht met kade, bolders, fietsen, bomen en varende bootjes (aan de overkant van de straat). */
export function buildCanal({ zQuay = 16.6, zWater1 = 17.3, zWater2 = 23.5 } = {}) {
  const g = new THREE.Group();
  // kade (klinkers) en kademuur
  const quay = M(new THREE.PlaneGeometry(90, zWater1 - zQuay + 0.6), toon(0xb9ada0, { outline: false }), 0, 0.03, (zQuay + zWater1) / 2 - 0.3, { cast: false });
  quay.rotation.x = -Math.PI / 2;
  g.add(quay);
  g.add(M(new THREE.BoxGeometry(90, 0.22, 0.35), toon(0x7d6f63, { outline: false }), 0, 0.11, zWater1, { cast: false }));
  // water
  const waterMat = new THREE.MeshLambertMaterial({ color: 0x5f8f96 });
  const water = M(new THREE.PlaneGeometry(90, zWater2 - zWater1), waterMat, 0, 0.025, (zWater1 + zWater2) / 2, { cast: false });
  water.rotation.x = -Math.PI / 2;
  water.receiveShadow = true;
  g.add(water);
  // glinsteringen op het water
  const sparkMat = new THREE.MeshBasicMaterial({ color: 0xcfe6e3, transparent: true, opacity: 0.5 });
  const sparks = [];
  for (let i = 0; i < 40; i++) {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(rand(0.4, 1.1), 0.06), sparkMat);
    s.rotation.x = -Math.PI / 2;
    s.position.set(rand(-40, 40), 0.035, rand(zWater1 + 0.4, zWater2 - 0.4));
    g.add(s);
    sparks.push({ s, sp: rand(0.2, 0.5), ph: rand(0, 6) });
  }
  // overkant: kademuur + rij bomen
  g.add(M(new THREE.BoxGeometry(90, 0.22, 0.35), toon(0x7d6f63, { outline: false }), 0, 0.11, zWater2, { cast: false }));
  const far = M(new THREE.PlaneGeometry(90, 6), toon(0xb9ada0, { outline: false }), 0, 0.03, zWater2 + 3, { cast: false });
  far.rotation.x = -Math.PI / 2;
  g.add(far);
  const leaf = [0x6f9a6a, 0x5e8a5c, 0x7fa874];
  const tree = (x, z, s = 1) => {
    const t = new THREE.Group();
    t.add(M(new THREE.CylinderGeometry(0.12 * s, 0.16 * s, 2.2 * s, 7), toon(0x6b4a36), 0, 1.1 * s, 0));
    t.add(M(new THREE.SphereGeometry(1.0 * s, 10, 8), toon(pick(leaf)), 0, 2.6 * s, 0));
    t.add(M(new THREE.SphereGeometry(0.7 * s, 10, 8), toon(pick(leaf)), 0.5 * s, 2.3 * s, 0.3 * s));
    t.children[1].userData.leaf = t.children[2].userData.leaf = true;
    t.position.set(x, 0, z);
    t.userData.sway = Math.random() * 6;
    g.add(t);
  };
  for (let x = -26; x <= 26; x += 6.5) tree(x + rand(-0.6, 0.6), zQuay + 0.1, rand(0.85, 1.05));
  for (let x = -24; x <= 26; x += 5.5) tree(x, zWater2 + 1.2, rand(0.9, 1.1));
  // bolders en lantaarns op de kade
  const lamps = [];
  for (let x = -24; x <= 24; x += 3) g.add(M(new THREE.CylinderGeometry(0.1, 0.12, 0.45, 8), toon(0x2e2e33), x, 0.22, zWater1 - 0.35));
  for (let x = -21; x <= 21; x += 6.5) {
    const l = new THREE.Group();
    l.add(M(new THREE.CylinderGeometry(0.05, 0.07, 2.4, 6), toon(0x2e2e33), 0, 1.2, 0));
    l.add(M(new THREE.BoxGeometry(0.3, 0.38, 0.3), lampGlow, 0, 2.5, 0, { cast: false }));
    l.add(M(new THREE.ConeGeometry(0.26, 0.2, 4), toon(0x2e2e33), 0, 2.78, 0));
    l.position.set(x + 3.2, 0, zQuay + 0.1);
    g.add(l);
    lamps.push(l);
  }
  // fietsen tegen de reling
  const bike = (x, z, col) => {
    const b = new THREE.Group();
    const tyre = toon(0x2e2e33);
    for (const dx of [-0.42, 0.42]) {
      const w = M(new THREE.TorusGeometry(0.28, 0.035, 6, 14), tyre, dx, 0.3, 0);
      b.add(w);
    }
    const fr = toon(col);
    const bar = M(new THREE.BoxGeometry(0.85, 0.05, 0.05), fr, 0, 0.55, 0);
    bar.rotation.z = 0.1;
    b.add(bar);
    b.add(M(new THREE.BoxGeometry(0.05, 0.4, 0.05), fr, -0.18, 0.5, 0));
    b.add(M(new THREE.BoxGeometry(0.2, 0.05, 0.1), toon(0x3a3330), -0.18, 0.72, 0));
    b.add(M(new THREE.BoxGeometry(0.05, 0.45, 0.05), fr, 0.36, 0.55, 0));
    b.add(M(new THREE.BoxGeometry(0.05, 0.05, 0.4), toon(0x3a3330), 0.36, 0.8, 0));
    b.position.set(x, 0, z);
    b.rotation.y = rand(-0.15, 0.15);
    g.add(b);
  };
  for (let x = -14; x <= 14; x += rand(1.1, 2.4)) if (Math.abs(x) > 2) bike(x, zQuay + 0.55, pick([0x2f3e55, 0x6b2d2d, 0x2e2e33, 0x7f9f8c, 0xd9c7a8]));
  // bootjes
  const boats = [];
  const boatCols = [0x6b2d2d, 0x2f3e55, 0x4f6b5a, 0xc99a42, 0xe9e2d6];
  function makeBoat() {
    const b = new THREE.Group();
    const L = rand(2.6, 4.2);
    const hull = toon(pick(boatCols));
    b.add(M(rbox(L, 0.45, 1.1, 0.2), hull, 0, 0.0, 0));
    b.add(M(rbox(L * 0.95, 0.08, 1.0, 0.04), toon(0x8a6f5a), 0, 0.24, 0));
    // mensen of een kajuit
    if (Math.random() < 0.5) b.add(M(rbox(L * 0.4, 0.55, 0.8, 0.1), toon(0xe9e2d6), -L * 0.15, 0.5, 0));
    const n = 1 + Math.floor(rand(0, 3));
    for (let i = 0; i < n; i++) {
      const p = new THREE.Group();
      p.add(M(new THREE.CapsuleGeometry(0.13, 0.25, 3, 8), toon(pick([0xc4705a, 0x7f9f8c, 0x46566e, 0xd8c7a8, 0xc99a42])), 0, 0.5, 0));
      p.add(M(new THREE.SphereGeometry(0.11, 8, 6), toon(pick([0xf2d3b9, 0xcf9a74, 0x7a4f35])), 0, 0.8, 0));
      p.position.set(L * 0.2 - i * 0.45, 0.1, rand(-0.2, 0.2));
      b.add(p);
    }
    return b;
  }
  for (let i = 0; i < 4; i++) {
    const b = makeBoat();
    const dir = i % 2 ? 1 : -1;
    b.position.set(rand(-40, 40), 0.12, dir > 0 ? zWater1 + 1.5 : zWater2 - 1.5);
    b.rotation.y = dir > 0 ? 0 : Math.PI;
    g.add(b);
    boats.push({ b, dir, sp: rand(0.6, 1.2), bob: rand(0, 6) });
  }
  // vlaggetjes tussen de lantaarns op de kade
  const flags = [];
  const flagCols = [0xe8465f, 0xf2c14e, 0x7f9f8c, 0x6f8fa6, 0xf5eee3, 0xe8862f];
  for (let i = 0; i < lamps.length - 1; i++) {
    const a = lamps[i].position,
      b = lamps[i + 1].position;
    const n = 9;
    for (let k = 1; k < n; k++) {
      const f = k / n;
      const x = a.x + (b.x - a.x) * f;
      const sag = Math.sin(f * Math.PI) * 0.45;
      const fl = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.3, 3), toon(flagCols[(i * n + k) % flagCols.length]));
      fl.rotation.x = Math.PI;
      fl.position.set(x, 2.55 - sag, a.z);
      g.add(fl);
      flags.push({ fl, ph: Math.random() * 6 });
    }
    const line = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, b.x - a.x, 4), toon(0x2e2e33));
    line.rotation.z = Math.PI / 2;
    line.position.set((a.x + b.x) / 2, 2.62 - 0.22, a.z);
    g.add(line);
  }
  // meeuwen boven het water
  const gulls = [];
  for (let i = 0; i < 3; i++) {
    const gl = new THREE.Group();
    const wing = toon(0xf5f5f0);
    const l = M(new THREE.BoxGeometry(0.5, 0.03, 0.14), wing, -0.24, 0, 0);
    const r = M(new THREE.BoxGeometry(0.5, 0.03, 0.14), wing, 0.24, 0, 0);
    gl.add(l, r, M(new THREE.SphereGeometry(0.09, 8, 6), wing, 0, 0, 0));
    gl.userData = { l, r, c: new THREE.Vector3(rand(-14, 14), rand(5, 7), rand(18, 22)), rad: rand(3, 6), sp: rand(0.25, 0.45), ph: rand(0, 6) };
    g.add(gl);
    gulls.push(gl);
  }
  let time = 0;
  g.userData.update = (dt) => {
    time += dt;
    for (const f of flags) f.fl.rotation.z = Math.sin(time * 3 + f.ph) * 0.25;
    for (const gl of gulls) {
      const u = gl.userData;
      const a = time * u.sp + u.ph;
      gl.position.set(u.c.x + Math.cos(a) * u.rad, u.c.y + Math.sin(time * 1.3 + u.ph) * 0.3, u.c.z + Math.sin(a) * u.rad * 0.5);
      gl.rotation.y = -a;
      const flap = Math.sin(time * 9 + u.ph) * 0.5;
      u.l.rotation.z = flap;
      u.r.rotation.z = -flap;
    }
    for (const bt of boats) {
      bt.b.position.x += bt.dir * bt.sp * dt;
      bt.b.position.y = 0.12 + Math.sin(time * 1.6 + bt.bob) * 0.03;
      bt.b.rotation.z = Math.sin(time * 1.3 + bt.bob) * 0.02;
      if (bt.b.position.x > 46) bt.b.position.x = -46;
      if (bt.b.position.x < -46) bt.b.position.x = 46;
    }
    for (const s of sparks) s.s.material.opacity = 0.25 + 0.25 * Math.sin(time * s.sp * 3 + s.ph);
  };
  g.userData.lamps = lamps;
  return g;
}

/** Dag en nacht: 0 = dag, 1 = nacht. Zet ramen en lantaarns aan, maakt het licht warmer en zachter. */
// korte cyclus op speltijd: 15 minuten, waarvan ~80% dag (avond + nacht samen ±20%)
export const DAY_CYCLE = 3600; // één speel-dag per uur: rustig, vooral dag
export function nightness(date = new Date(), enabled = true) {
  const forced = new URLSearchParams(location.search).get('hour');
  if (forced == null) {
    if (!enabled) return 0;
    const f = ((date.getTime() / 1000) % DAY_CYCLE) / DAY_CYCLE;
    // ~49 min dag, 4 min schemer, 4 min avond, 3 min ochtendgloren; zachte (smoothstep) overgangen
    const ss = (x) => x * x * (3 - 2 * x);
    if (f < 0.82) return 0;
    if (f < 0.887) return ss((f - 0.82) / 0.067);
    if (f < 0.953) return 1;
    return 1 - ss((f - 0.953) / 0.047);
  }
  const h = +forced;
  // schemer 19-21 uur, nacht tot 6, ochtendgloren 6-8
  if (h >= 21 || h < 6) return 1;
  if (h >= 19) return (h - 19) / 2;
  if (h < 8) return 1 - (h - 6) / 2;
  return 0;
}
export function applyNight(k, { hemi, sun, scene }) {
  windowGlow.emissiveIntensity = k * 0.9;
  lampGlow.emissiveIntensity = 0.2 + k * 1.2;
  if (hemi) {
    hemi.intensity = 1.45 - k * 0.75;
    hemi.userData.baseI = hemi.intensity;
    hemi.color.setHex(0xeaf3ff).lerp(new THREE.Color(0x8e9fd0), k);
  }
  if (sun) {
    sun.intensity = 2.25 - k * 1.5;
    sun.userData.baseI = sun.intensity;
    sun.color.setHex(0xffe6c2).lerp(new THREE.Color(0xffb27a), k);
    sun.userData.nightColor = sun.color.clone();
  }
  if (scene?.background?.isColor) scene.background.setHex(0xbfe3d0).lerp(new THREE.Color(0x2d3550), k);
}
void PAL;

/** Klinkerstraat (keperverband) als textuur, warm roodbruin met wat kleurverschil per steen. */
export function brickTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#8f7a6c';
  x.fillRect(0, 0, 256, 256);
  const cols = ['#b5654b', '#a95e47', '#bf7356', '#9e5844', '#b86f52', '#a8674f'];
  const bw = 32,
    bh = 16;
  for (let r = 0; r < 256 / bh; r++)
    for (let k = -1; k < 256 / bw + 1; k++) {
      const ox = (r % 2) * (bw / 2);
      x.fillStyle = cols[(r * 7 + k * 3) % cols.length];
      x.fillRect(k * bw + ox + 1.5, r * bh + 1.5, bw - 3, bh - 3);
    }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
/** Grachtenstraat-ondergrond: klinkers voor de panden, grijze stoeptegels langs de gevels, boomspiegels. */
export function buildStreetGround() {
  const g = new THREE.Group();
  // ondergrond van de hele buurt: grijze straatstenen
  const base = new THREE.Mesh(new THREE.PlaneGeometry(140, 90), new THREE.MeshLambertMaterial({ color: 0xa89e92 }));
  base.rotation.x = -Math.PI / 2;
  base.position.set(0, -0.02, 0);
  base.receiveShadow = true;
  g.add(base);
  const tex = brickTexture();
  tex.repeat.set(80 / 3, 9.6 / 3);
  const bricks = new THREE.Mesh(new THREE.PlaneGeometry(80, 9.6), new THREE.MeshLambertMaterial({ map: tex }));
  bricks.rotation.x = -Math.PI / 2;
  bricks.position.set(0, 0.009, 2.0 + 4.8);
  bricks.receiveShadow = true;
  g.add(bricks);
  // stoeptegels langs de gevellijn (buiten jouw terras)
  const tile = new THREE.MeshLambertMaterial({ color: 0xc9c2b8 });
  for (const [x1, x2] of [[-40, -6.6], [17.8, 40]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(x2 - x1, 1.4), tile);
    m.rotation.x = -Math.PI / 2;
    m.position.set((x1 + x2) / 2, 0.011, 2.7);
    m.receiveShadow = true;
    g.add(m);
  }
  return g;
}
