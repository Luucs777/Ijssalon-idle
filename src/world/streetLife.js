// Meer leven op straat: bloembakken onder de ramen, potten bij de deur, lantaarnpalen, een fietsenrek,
// vlinders bij de bloemen en af en toe een vlucht vogels over de gracht. Laag aantal polygonen, gedeelde materialen.
import * as THREE from 'three';
import { toon } from './materials.js';
import { M, rbox } from './builders.js';
import { lampGlow } from './glow.js';
import { SHOP } from './layout.js';

const rand = (a, b) => a + Math.random() * (b - a);
const FLOWERS = [0xe9a6a0, 0xf2d27a, 0xb3a7c6, 0xfaf6ee, 0xf28c8c];

function flowerBox(w) {
  const g = new THREE.Group();
  g.add(M(rbox(w, 0.42, 0.42, 0.04), toon(0x6e8a5f), 0, 0.21, 0));
  g.add(M(new THREE.BoxGeometry(w + 0.04, 0.05, 0.46), toon(0x4f6a44), 0, 0.43, 0));
  const n = Math.round(w * 6);
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + 0.12 + (i / Math.max(1, n - 1)) * (w - 0.24);
    g.add(M(new THREE.SphereGeometry(0.11, 7, 5), toon(0x7fa66a), x, 0.52, rand(-0.08, 0.08)));
    if (i % 2 === 0) g.add(M(new THREE.SphereGeometry(0.07, 6, 5), toon(FLOWERS[i % FLOWERS.length]), x + 0.03, 0.62, rand(-0.06, 0.08)));
  }
  return g;
}
function pot(tall = false) {
  const g = new THREE.Group();
  g.add(M(new THREE.CylinderGeometry(0.24, 0.18, 0.42, 12), toon(0xc9734f), 0, 0.21, 0));
  if (tall) {
    g.add(M(new THREE.CylinderGeometry(0.03, 0.04, 0.8, 6), toon(0x6b4a36), 0, 0.8, 0));
    g.add(M(new THREE.SphereGeometry(0.34, 10, 8), toon(0x6f9a5c), 0, 1.3, 0));
  } else {
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      g.add(M(new THREE.SphereGeometry(0.13, 7, 5), toon(k % 2 ? 0x7fa66a : 0x93b97a), Math.cos(a) * 0.12, 0.5, Math.sin(a) * 0.12));
    }
    g.add(M(new THREE.SphereGeometry(0.08, 6, 5), toon(FLOWERS[Math.floor(rand(0, FLOWERS.length))]), 0, 0.66, 0));
  }
  return g;
}
function lampPost() {
  const g = new THREE.Group();
  const iron = toon(0x2f3640);
  g.add(M(new THREE.CylinderGeometry(0.12, 0.16, 0.3, 8), iron, 0, 0.15, 0));
  g.add(M(new THREE.CylinderGeometry(0.05, 0.06, 2.8, 8), iron, 0, 1.6, 0));
  g.add(M(new THREE.BoxGeometry(0.36, 0.06, 0.36), iron, 0, 3.0, 0));
  g.add(M(new THREE.BoxGeometry(0.28, 0.4, 0.28), lampGlow, 0, 3.24, 0, { cast: false }));
  g.add(M(new THREE.ConeGeometry(0.26, 0.24, 4), iron, 0, 3.56, 0));
  // bloemenmand aan de paal
  g.add(M(new THREE.SphereGeometry(0.22, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), toon(0x6b4a36), 0, 2.2, 0)).rotation.x = Math.PI;
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    g.add(M(new THREE.SphereGeometry(0.08, 6, 5), toon(FLOWERS[k % FLOWERS.length]), Math.cos(a) * 0.18, 2.24, Math.sin(a) * 0.18));
  }
  return g;
}
function bike(color) {
  const g = new THREE.Group();
  const dark = toon(0x2a2422);
  for (const x of [-0.45, 0.45]) {
    const w = M(new THREE.TorusGeometry(0.3, 0.03, 5, 16), dark, x, 0.32, 0);
    g.add(w);
  }
  const fr = toon(color);
  const a = M(new THREE.BoxGeometry(0.9, 0.04, 0.04), fr, 0, 0.55, 0);
  a.rotation.z = 0.08;
  g.add(a);
  g.add(M(new THREE.BoxGeometry(0.04, 0.5, 0.04), fr, -0.15, 0.5, 0));
  g.add(M(rbox(0.2, 0.05, 0.1, 0.02), dark, -0.17, 0.78, 0));
  g.add(M(new THREE.BoxGeometry(0.04, 0.04, 0.42), dark, 0.42, 0.86, 0));
  g.add(M(rbox(0.3, 0.18, 0.26, 0.03), toon(0x9a7a58), 0.52, 0.66, 0)); // mandje
  return g;
}

/** Rozet van gekleurde steentjes met in het midden een ijsje (canvas, eigen ontwerp). */
function mosaicTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const x = c.getContext('2d');
  const cols = ['#c86b4f', '#d98a6c', '#e6b08c', '#b85a44', '#efd2b0'];
  x.translate(256, 256);
  for (let ring = 0; ring < 9; ring++) {
    const r0 = 40 + ring * 24;
    const n = 10 + ring * 7;
    for (let k = 0; k < n; k++) {
      const a0 = (k / n) * Math.PI * 2,
        a1 = ((k + 0.86) / n) * Math.PI * 2;
      x.fillStyle = ring === 8 ? '#8a4a38' : cols[(k + ring) % cols.length];
      x.beginPath();
      x.arc(0, 0, r0 + 20, a0, a1);
      x.arc(0, 0, r0, a1, a0, true);
      x.closePath();
      x.fill();
    }
  }
  // het ijsje in het midden
  x.fillStyle = '#f6efe3';
  x.beginPath();
  x.arc(0, 0, 58, 0, Math.PI * 2);
  x.fill();
  x.fillStyle = '#e2a75e';
  x.beginPath();
  x.moveTo(-22, -2);
  x.lineTo(22, -2);
  x.lineTo(0, 44);
  x.fill();
  x.fillStyle = '#e98c8c';
  x.beginPath();
  x.arc(-10, -12, 15, 0, Math.PI * 2);
  x.fill();
  x.fillStyle = '#a7bf9c';
  x.beginPath();
  x.arc(10, -12, 15, 0, Math.PI * 2);
  x.fill();
  x.fillStyle = '#f5eee3';
  x.beginPath();
  x.arc(0, -28, 15, 0, Math.PI * 2);
  x.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createStreetLife({ scene, theme }) {
  const g = new THREE.Group();
  const bulbs = [];
  scene.add(g);
  const village = !theme || theme === 'village';
  if (village) {
    // bloembakken onder de ramen links van de deur, potten naast de deur
    const fb = flowerBox(2.4);
    fb.position.set(SHOP.x1 + 1.5, 0, SHOP.z2 + 0.5);
    g.add(fb);
    const fb2 = flowerBox(1.6);
    fb2.position.set(SHOP.x1 + 3.9, 0, SHOP.z2 + 0.5);
    g.add(fb2);
    for (const x of [SHOP.door - 1.15, SHOP.door + 1.15]) {
      const p = pot(true);
      p.position.set(x, 0, SHOP.z2 + 0.45);
      g.add(p);
    }
    // lantaarnpalen langs de stoep (niet op de looplijnen naar de deur)
    for (const x of [-8.5, 1.1, 10.5]) {
      const l = lampPost();
      l.position.set(x, 0, 11.35);
      g.add(l);
    }
    // fietsenrek met drie fietsen voor de buren links
    const rack = new THREE.Group();
    rack.add(M(new THREE.BoxGeometry(2.6, 0.06, 0.06), toon(0x8c9298), 0, 0.5, 0));
    [0x2f5a8f, 0xc0503e, 0x6e8a5f].forEach((c, i) => {
      const b = bike(c);
      b.rotation.y = Math.PI / 2;
      b.position.set(-0.9 + i * 0.9, 0, 0);
      rack.add(b);
    });
    rack.position.set(SHOP.x1 - 3.5, 0, SHOP.z2 + 1.2);
    g.add(rack);
    // mozaïek in de bestrating: een ronde steen-rozet met een ijsje erin (vult het plein, blokkeert niets)
    const mosaic = new THREE.Mesh(new THREE.CircleGeometry(2.3, 40), new THREE.MeshToonMaterial({ map: mosaicTexture(), transparent: true }));
    mosaic.rotation.x = -Math.PI / 2;
    mosaic.position.set(0.4, 0.02, 6.6);
    mosaic.receiveShadow = true;
    g.add(mosaic);
    // lichtslingers van de gevel naar de lantaarns: gezellig, 's avonds gaan ze gloeien
    const bulbCols = [0xffd27a, 0xf6a6a0, 0xbfe3d0, 0xfff2c4];
    const strand = (a, b) => {
      const mid = a.clone().lerp(b, 0.5);
      mid.y -= 0.7;
      const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
      g.add(M(new THREE.TubeGeometry(curve, 30, 0.012, 4), toon(0x2f2a26, { outline: false }), 0, 0, 0, { cast: false }));
      const n = 12;
      for (let i = 1; i < n; i++) {
        const q = curve.getPoint(i / n);
        const c = bulbCols[i % bulbCols.length];
        const mat = new THREE.MeshToonMaterial({ color: c, emissive: c, emissiveIntensity: 0.35 });
        bulbs.push(mat);
        g.add(M(new THREE.SphereGeometry(0.07, 8, 6), mat, q.x, q.y - 0.08, q.z, { cast: false }));
      }
    };
    strand(new THREE.Vector3(SHOP.x1 + 0.4, 3.5, SHOP.z2 + 0.2), new THREE.Vector3(1.1, 3.1, 11.35));
    strand(new THREE.Vector3(SHOP.x2 - 0.4, 3.5, SHOP.z2 + 0.2), new THREE.Vector3(1.1, 3.1, 11.35));
    strand(new THREE.Vector3(SHOP.x1 + 0.4, 3.5, SHOP.z2 + 0.2), new THREE.Vector3(-8.5, 3.1, 11.35));
  }
  g.traverse((o) => o.isMesh && (o.castShadow = true));

  // vlinders bij de bloemen (overdag)
  const flies = [];
  const wingMat = [0xf2d27a, 0xe9a6a0, 0xbfe3f0].map((c) => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
  for (let i = 0; i < (village ? 3 : 2); i++) {
    const f = new THREE.Group();
    for (const s of [-1, 1]) {
      const w = new THREE.Mesh(new THREE.CircleGeometry(0.09, 6), wingMat[i % 3]);
      w.position.x = s * 0.08;
      w.userData.side = s;
      f.add(w);
    }
    f.userData = { home: new THREE.Vector3(SHOP.x1 + 1 + i * 1.8, 1.1, SHOP.z2 + 0.8), ph: rand(0, 6), sp: rand(0.6, 1.1) };
    g.add(f);
    flies.push(f);
  }
  // af en toe een vlucht vogels over de gracht
  const flock = new THREE.Group();
  const birdMat = toon(0xf5eee3, { outline: false });
  for (let i = 0; i < 5; i++) {
    const b = new THREE.Group();
    for (const s of [-1, 1]) {
      const w = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.03, 0.16), birdMat);
      w.position.x = s * 0.25;
      w.userData.side = s;
      b.add(w);
    }
    b.position.set(-Math.abs(i - 2) * 0.9, 0, (i - 2) * 0.9);
    flock.add(b);
  }
  flock.visible = false;
  g.add(flock);
  let flockT = rand(8, 18),
    flockX = -40;
  let t = 0;
  return {
    update(dt, night = 0) {
      t += dt;
      for (let i = 0; i < bulbs.length; i++) bulbs[i].emissiveIntensity = 0.3 + night * 1.1 + Math.sin(t * 2 + i) * 0.05;
      for (const f of flies) {
        const u = f.userData;
        f.visible = night < 0.5;
        f.position.set(u.home.x + Math.sin(t * u.sp + u.ph) * 1.1, u.home.y + Math.sin(t * 2.3 + u.ph) * 0.25, u.home.z + Math.cos(t * u.sp * 0.7 + u.ph) * 0.5);
        const flap = Math.sin(t * 22 + u.ph) * 0.9;
        for (const w of f.children) w.rotation.y = w.userData.side * flap;
      }
      if (!flock.visible) {
        flockT -= dt;
        if (flockT <= 0 && night < 0.6) {
          flock.visible = true;
          flockX = -40;
          flock.position.set(flockX, rand(9, 12), rand(8, 20));
        }
      } else {
        flockX += dt * 6;
        flock.position.x = flockX;
        flock.position.y += Math.sin(t * 0.8) * 0.004;
        for (const b of flock.children) for (const w of b.children) w.rotation.z = w.userData.side * Math.sin(t * 9 + b.position.z) * 0.5;
        if (flockX > 40) {
          flock.visible = false;
          flockT = rand(25, 50);
        }
      }
    },
  };
}
