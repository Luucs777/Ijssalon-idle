// Binnenzaal (fase 3) rechts van het plein, met dessertbar; plus de grand-café-versie (fase 4).
import * as THREE from 'three';
import { PAL, toon } from './materials.js';
import { M, rbox, buildParasol } from './builders.js';
import { LAYOUT } from './layout.js';
import { boardTexture as signTexture } from './sprites.js';

const H = () => LAYOUT.hall;

export function buildHall() {
  const h = H();
  const g = new THREE.Group();
  const w = h.x2 - h.x1,
    d = h.z2 - h.z1,
    cx = (h.x1 + h.x2) / 2,
    cz = (h.z1 + h.z2) / 2;
  // vloer: houten planken
  const floorMat = toon(0xe7c193, { outline: false, unique: true });
  const plankMat = toon(0xcf9f6c, { outline: false, unique: true });
  g.add(M(new THREE.BoxGeometry(w, 0.1, d), floorMat, cx, 0.03, cz, { cast: false }));
  for (let x = h.x1 + 0.7; x < h.x2; x += 0.7) g.add(M(new THREE.BoxGeometry(0.03, 0.02, d - 0.1), plankMat, x, 0.09, cz, { cast: false }));
  // loper naar de bar
  g.add(M(new THREE.BoxGeometry(1.4, 0.02, d - 2), toon(0xb56a55, { outline: false }), cx, 0.1, cz + 0.5, { cast: false }));
  const wallMat = toon(0xbfe8dc, { unique: true });
  g.userData.paint = { wall: wallMat, floor: floorMat, plank: plankMat };
  const trim = toon(PAL.white);
  // achterwand met ramen
  g.add(M(new THREE.BoxGeometry(w + 0.3, 3.4, 0.3), wallMat, cx, 1.7, h.z1));
  g.add(M(new THREE.BoxGeometry(w + 0.3, 0.2, 0.36), trim, cx, 3.45, h.z1));
  for (const x of [h.x1 + 1.6, h.x2 - 1.6]) {
    g.add(M(rbox(1.6, 1.4, 0.1, 0.05), toon(0x9fd8f0), x, 2.0, h.z1 + 0.17));
    g.add(M(new THREE.BoxGeometry(0.08, 1.4, 0.12), trim, x, 2.0, h.z1 + 0.2));
  }
  // menubord boven de bar
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.87), new THREE.MeshBasicMaterial({ map: signTexture('Desserts', '#2E3B33', '#F5EEE3'), transparent: true }));
  sign.position.set(h.bar.x, 2.75, h.z1 + 0.17);
  g.add(sign);
  // rechterwand
  g.add(M(new THREE.BoxGeometry(0.3, 3.4, d), wallMat, h.x2, 1.7, cz));
  // linkerwand (naar het plein) met deur
  const dz1 = h.door.z - 0.85,
    dz2 = h.door.z + 0.85;
  g.add(M(new THREE.BoxGeometry(0.3, 2.4, dz1 - h.z1), wallMat, h.x1, 1.2, (h.z1 + dz1) / 2));
  g.add(M(new THREE.BoxGeometry(0.3, 2.4, h.z2 - dz2), wallMat, h.x1, 1.2, (dz2 + h.z2) / 2));
  g.add(M(new THREE.BoxGeometry(0.34, 0.5, 1.9), toon(PAL.aardbei), h.x1, 2.6, h.door.z));
  const doorSign = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.5), new THREE.MeshBasicMaterial({ map: signTexture('Binnen', '#CF7A62', '#FFFFFF'), transparent: true }));
  doorSign.position.set(h.x1 - 0.2, 2.6, h.door.z);
  doorSign.rotation.y = -Math.PI / 2;
  g.add(doorSign);
  // luifeltje boven de deur
  g.add(buildParasol(0.9, PAL.aardbei, PAL.white, h.x1 - 0.5, 2.95, h.door.z));
  // voorkant: laag muurtje met plantenbakken (zodat je naar binnen kijkt)
  g.add(M(new THREE.BoxGeometry(w + 0.3, 0.7, 0.3), wallMat, cx, 0.35, h.z2));
  for (let x = h.x1 + 1.2; x < h.x2 - 0.6; x += 2.4) {
    g.add(M(rbox(0.9, 0.3, 0.4, 0.05), toon(PAL.wafelDark), x, 0.85, h.z2));
    g.add(M(new THREE.SphereGeometry(0.28, 10, 8), toon(PAL.leaf), x, 1.1, h.z2));
  }
  // dessertbar
  const bar = new THREE.Group();
  bar.position.set(h.bar.x, 0, h.bar.z);
  bar.add(M(rbox(4.2, 1.05, 0.9, 0.08), toon(PAL.aardbei), 0, 0.53, 0));
  bar.add(M(rbox(4.4, 0.1, 1.05, 0.04), toon(PAL.vanille), 0, 1.1, 0));
  for (let i = 0; i < 5; i++) bar.add(M(new THREE.SphereGeometry(0.07, 8, 6), toon([PAL.mint, PAL.mango, PAL.white, PAL.mint, PAL.mango][i]), -1.6 + i * 0.8, 0.6, 0.46));
  // taartstolp, mixer, glazen
  bar.add(M(new THREE.CylinderGeometry(0.28, 0.28, 0.06, 14), toon(PAL.white), -1.3, 1.18, 0));
  bar.add(M(new THREE.SphereGeometry(0.28, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), toon(0xdff4ff, { outline: true }), -1.3, 1.2, 0));
  bar.add(M(rbox(0.3, 0.5, 0.3, 0.06), toon(PAL.mint), 1.2, 1.4, -0.1));
  for (let i = 0; i < 3; i++) bar.add(M(new THREE.CylinderGeometry(0.07, 0.05, 0.22, 8), toon(0xdff4ff), 0.2 + i * 0.22, 1.26, 0.15));
  g.add(bar);
  // hanglampen
  for (const [x, z] of [
    [12.4, 0.4],
    [15.4, 0.4],
    [18.4, 0.4],
    [12.4, 4.6],
    [15.4, 4.6],
    [18.4, 4.6],
  ]) {
    g.add(M(new THREE.CylinderGeometry(0.01, 0.01, 0.8, 4), toon(PAL.choc), x, 3.0, z));
    g.add(M(new THREE.SphereGeometry(0.22, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), toon(PAL.mango), x, 2.55, z));
  }
  // planten in de hoeken
  for (const [x, z] of [
    [h.x1 + 0.6, h.z1 + 0.6],
    [h.x2 - 0.6, h.z1 + 0.6],
    [h.x2 - 0.6, h.z2 - 0.7],
  ]) {
    g.add(M(new THREE.CylinderGeometry(0.28, 0.22, 0.5, 10), toon(PAL.wafelDark), x, 0.25, z));
    g.add(M(new THREE.SphereGeometry(0.45, 10, 8), toon(PAL.leaf), x, 0.9, z));
  }

  // grand café: kroonluchters, piano, goud
  const grand = new THREE.Group();
  const gold = toon(0xf2c14e);
  for (const x of [12.4, 18.4]) {
    const ch = new THREE.Group();
    ch.position.set(x, 3.1, 2.5);
    ch.add(M(new THREE.TorusGeometry(0.5, 0.05, 6, 18), gold, 0, 0, 0));
    ch.children[0].rotation.x = Math.PI / 2;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ch.add(M(new THREE.SphereGeometry(0.08, 8, 6), toon(0xfff6c8, { outline: false }), Math.cos(a) * 0.5, 0.1, Math.sin(a) * 0.5));
    }
    grand.add(ch);
  }
  const piano = new THREE.Group();
  piano.position.set(h.x2 - 1.3, 0, h.z1 + 1.4);
  piano.add(M(rbox(1.4, 1.0, 0.6, 0.06), toon(0x2b2b33), 0, 0.6, 0));
  piano.add(M(new THREE.BoxGeometry(1.3, 0.06, 0.25), toon(PAL.white), 0, 0.82, 0.38));
  piano.add(M(new THREE.CylinderGeometry(0.2, 0.2, 0.4, 10), toon(0x8b2c3a), 0, 0.2, 0.75));
  grand.add(piano);
  grand.add(M(new THREE.BoxGeometry(w + 0.34, 0.12, 0.34), gold, cx, 3.3, h.z1));
  grand.add(M(new THREE.BoxGeometry(1.5, 0.025, d - 2), toon(0xb3263d, { outline: false }), cx, 0.12, cz + 0.5, { cast: false }));
  grand.visible = false;
  g.add(grand);
  g.userData.grand = grand;
  return g;
}

/** Bouwterrein voordat de binnenzaal er is. */
export function buildLot() {
  const h = H();
  const g = new THREE.Group();
  const cx = (h.x1 + h.x2) / 2,
    cz = (h.z1 + h.z2) / 2;
  g.add(M(new THREE.BoxGeometry(h.x2 - h.x1, 0.05, h.z2 - h.z1), toon(0xe3cfa3, { outline: false }), cx, 0.02, cz, { cast: false }));
  const fence = toon(PAL.white);
  for (let x = h.x1; x <= h.x2; x += 0.9) g.add(M(new THREE.BoxGeometry(0.08, 0.8, 0.08), fence, x, 0.4, h.z1));
  g.add(M(new THREE.BoxGeometry(h.x2 - h.x1, 0.08, 0.06), fence, cx, 0.65, h.z1));
  for (let z = h.z1; z <= h.z2; z += 0.9) g.add(M(new THREE.BoxGeometry(0.08, 0.8, 0.08), fence, h.x2, 0.4, z));
  for (const [x, z, r] of [
    [12, -2.6, 0.3],
    [18.6, -2.4, -0.2],
    [19, 5.6, 0.5],
  ]) {
    const c = M(rbox(0.7, 0.6, 0.7, 0.05), toon(PAL.wafelDark), x, 0.3, z);
    c.rotation.y = r;
    g.add(c);
  }
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.1), new THREE.MeshBasicMaterial({ map: signTexture('Binnenzaal', '#D6A548', '#2F2A26'), transparent: true }));
  sign.position.set(cx, 1.6, h.z1 + 0.1);
  g.add(sign);
  return g;
}

/** Tafel binnen: rond, met een vaasje en twee stoelen. */
export function buildIndoorTable(t) {
  const g = new THREE.Group();
  g.position.copy(t.pos);
  g.add(M(new THREE.CylinderGeometry(0.55, 0.55, 0.08, 18), toon(PAL.vanille), 0, 0.78, 0));
  g.children[g.children.length - 1].userData.tabletop = true;
  g.add(M(new THREE.CylinderGeometry(0.06, 0.06, 0.75, 8), toon(PAL.choc), 0, 0.4, 0));
  g.add(M(new THREE.CylinderGeometry(0.3, 0.32, 0.05, 14), toon(PAL.choc), 0, 0.03, 0));
  g.add(M(new THREE.CylinderGeometry(0.06, 0.08, 0.18, 8), toon(PAL.sky2), 0, 0.91, 0));
  g.add(M(new THREE.SphereGeometry(0.07, 8, 6), toon(PAL.aardbei), 0, 1.04, 0));
  for (const s of t.seats) {
    const ch = new THREE.Group();
    ch.position.set(s.x - t.pos.x, 0, s.z - t.pos.z);
    const side = Math.sign(ch.position.x);
    ch.add(M(rbox(0.5, 0.1, 0.5, 0.04), toon(PAL.aardbei), 0, 0.48, 0));
    ch.add(M(rbox(0.08, 0.6, 0.5, 0.04), toon(PAL.aardbei), side * 0.24, 0.8, 0));
    ch.children[0].userData.chair = ch.children[1].userData.chair = true;
    for (const [lx, lz] of [
      [-0.2, -0.2],
      [0.2, -0.2],
      [-0.2, 0.2],
      [0.2, 0.2],
    ])
      ch.add(M(new THREE.CylinderGeometry(0.03, 0.03, 0.46, 5), toon(PAL.choc), lx, 0.23, lz));
    g.add(ch);
  }
  return g;
}

/** Gerecht van de kaart (op tafel of in handen). */
export function makeMenuItem(id) {
  const g = new THREE.Group();
  const glass = toon(0xdff4ff);
  if (id === 'shake') {
    g.add(M(new THREE.CylinderGeometry(0.1, 0.07, 0.32, 10), toon(0xffb3c9), 0, 0.16, 0));
    g.add(M(new THREE.SphereGeometry(0.1, 10, 8), toon(PAL.white), 0, 0.34, 0));
    const straw = M(new THREE.CylinderGeometry(0.015, 0.015, 0.3, 5), toon(PAL.aardbei), 0.04, 0.45, 0);
    straw.rotation.z = -0.3;
    g.add(straw);
  } else if (id === 'wafel') {
    g.add(M(rbox(0.36, 0.06, 0.26, 0.02), toon(PAL.wafel), 0, 0.03, 0));
    g.add(M(new THREE.SphereGeometry(0.1, 10, 8), toon(0xfff1c9), 0, 0.12, 0));
    g.add(M(new THREE.SphereGeometry(0.035, 6, 5), toon(0xe8465f), 0, 0.22, 0));
  } else {
    const big = id === 'bolbom';
    g.add(M(new THREE.CylinderGeometry(big ? 0.2 : 0.15, 0.04, 0.16, 12), glass, 0, 0.2, 0));
    g.add(M(new THREE.CylinderGeometry(0.02, 0.02, 0.12, 5), glass, 0, 0.07, 0));
    g.add(M(new THREE.CylinderGeometry(0.08, 0.08, 0.02, 10), glass, 0, 0.01, 0));
    g.add(M(new THREE.SphereGeometry(0.08, 8, 6), toon(PAL.aardbei), -0.06, 0.3, 0));
    g.add(M(new THREE.SphereGeometry(0.08, 8, 6), toon(PAL.pistache), 0.06, 0.3, 0));
    if (big) {
      g.add(M(new THREE.SphereGeometry(0.1, 8, 6), toon(PAL.choc), 0, 0.4, 0));
      g.add(M(new THREE.SphereGeometry(0.04, 6, 5), toon(0xe8465f), 0, 0.52, 0));
    }
  }
  return g;
}

/** Tuinterras naast de binnenzaal: houten vlonder per gekocht vak, en een bordje 'te koop' op het volgende. */
export function buildTuin(zones) {
  const g = new THREE.Group();
  const deck = toon(0xc99d6e, { outline: false });
  const plank = toon(0xa87d52, { outline: false });
  const fence = toon(PAL.white);
  const forSale = toon(0xe3cfa3, { outline: false });
  g.userData.update = (bought, showNext) => {
    while (g.children.length) g.remove(g.children[0]);
    zones.forEach((z, i) => {
      const w = z.x2 - z.x1, d = z.z2 - z.z1, cx = (z.x1 + z.x2) / 2, cz = (z.z1 + z.z2) / 2;
      if (bought[i]) {
        g.add(M(new THREE.BoxGeometry(w, 0.12, d), deck, cx, 0.06, cz, { cast: false }));
        for (let x = z.x1 + 0.45; x < z.x2; x += 0.45) g.add(M(new THREE.BoxGeometry(0.025, 0.02, d - 0.05), plank, x, 0.125, cz, { cast: false }));
        g.add(M(new THREE.BoxGeometry(w, 0.08, 0.06), fence, cx, 0.6, z.z2));
        for (let x = z.x1; x <= z.x2 + 0.01; x += 0.7) g.add(M(new THREE.BoxGeometry(0.07, 0.7, 0.07), fence, x, 0.35, z.z2));
      } else if (showNext && i === bought.filter(Boolean).length) {
        g.add(M(new THREE.BoxGeometry(w, 0.03, d), forSale, cx, 0.015, cz, { cast: false }));
        for (const [x, zz] of [[z.x1, z.z1], [z.x2, z.z1], [z.x1, z.z2], [z.x2, z.z2]]) g.add(M(new THREE.BoxGeometry(0.1, 0.5, 0.1), plank, x, 0.25, zz));
        const post = M(new THREE.BoxGeometry(0.08, 1.1, 0.08), plank, cx, 0.55, cz);
        g.add(post);
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.82), new THREE.MeshBasicMaterial({ map: signTexture('Te koop', '#7F9F8C', '#FFFFFF'), transparent: true }));
        sign.position.set(cx, 1.3, cz + 0.1);
        sign.rotation.x = -0.75;
        g.add(sign);
      }
    });
  };
  return g;
}
