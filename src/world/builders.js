// Alle modellen in code gebouwd: plein, zaak, vitrines, decor en mascotte Bolle.
import * as THREE from 'three';
import { t as tr } from '../i18n.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PAL, toon, texturedToon } from './materials.js';
import {
  plazaTileTexture,
  checkerTexture,
  waffleTexture,
  signTexture,
  menuTexture,
  menuBoardTexture,
  tileTexture,
  plasterTexture,
  wallpaperTexture,
  boardTexture,
  brickGrayTexture,
  boxUVMeters,
  pillTexture,
  spriteFrom,
} from './sprites.js';
import { VITRINE_X, VITRINE_Z, COUNTER_Z, LAYOUT, SHOP } from './layout.js';

export const rbox = (w, h, d, r = 0.08, seg = 3) => new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2, h / 2, d / 2));

export function M(geo, mat, x = 0, y = 0, z = 0, { cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = receive;
  return m;
}

const hitMat = new THREE.MeshBasicMaterial({ visible: false });
hitMat.userData.outlineParameters = { visible: false };
export function hitbox(w, h, d, tap) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), hitMat);
  m.userData.tap = tap;
  m.castShadow = m.receiveShadow = false;
  return m;
}

/* ---------------- Plein ---------------- */

function roundedRectShape(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2,
    y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

export function buildPlaza(th = null) {
  const g = new THREE.Group();

  const grass = M(new THREE.CircleGeometry(60, 48), toon(th?.ground ?? PAL.grass, { outline: false }), 0, -0.02, 0, { cast: false });
  grass.rotation.x = -Math.PI / 2;
  g.add(grass);

  // tegelplein
  const tiles = plazaTileTexture(th?.tiles);
  tiles.wrapS = tiles.wrapT = THREE.RepeatWrapping;
  tiles.repeat.set(0.42, 0.42);
  const plazaGeo = new THREE.ShapeGeometry(roundedRectShape(19, 16.5, 2.2), 6);
  const plaza = M(plazaGeo, texturedToon(tiles, { outline: false }), 0, 0.005, 3.2, { cast: false });
  plaza.rotation.x = -Math.PI / 2;
  g.add(plaza);
  // mozaïek met sprinkels midden op het plein
  const ring = M(new THREE.RingGeometry(1.55, 1.85, 40), toon(0xd8c2ab, { outline: false }), 0, 0.012, 4.9, { cast: false });
  ring.rotation.x = -Math.PI / 2;
  g.add(ring);
  const disc = M(new THREE.CircleGeometry(1.55, 40), toon(0xf1e6d6, { outline: false }), 0, 0.011, 4.9, { cast: false });
  disc.rotation.x = -Math.PI / 2;
  g.add(disc);
  const sprCols = [0xc4705a, 0x7f9f8c, 0xc99a42, 0x9b8aa8, 0x8aa9b8];
  for (let i = 0; i < 26; i++) {
    const a = i * 2.399,
      r = 0.25 + Math.sqrt(i / 26) * 1.15;
    const sp = M(new THREE.PlaneGeometry(0.26, 0.08), toon(sprCols[i % sprCols.length], { outline: false }), Math.cos(a) * r, 0.014, 4.9 + Math.sin(a) * r, { cast: false });
    sp.rotation.set(-Math.PI / 2, 0, a * 1.7);
    g.add(sp);
  }
  // stoeprand
  const curb = M(new THREE.ShapeGeometry(roundedRectShape(19.6, 17.1, 2.5), 6), toon(th?.curb ?? 0xe7d3b0, { outline: false }), 0, 0.0, 3.2, {
    cast: false,
  });
  curb.rotation.x = -Math.PI / 2;
  curb.position.y = 0.002;
  g.add(curb);

  // zee (strand) of gracht (stad) als band achter het plein
  if (th?.sea || th?.canal) {
    const water = M(new THREE.PlaneGeometry(120, th.sea ? 30 : 4), toon(th.sea ?? th.canal, { outline: false, params: { transparent: true, opacity: 0.92 } }), 0, 0.01, th.sea ? -26 : 13.8, { cast: false });
    water.rotation.x = -Math.PI / 2;
    water.userData.water = true;
    g.add(water);
  }

  // plantenbakken (de rest van de aankleding komt uit decor.js)
  for (const [x, z, c] of [
    [-7.6, 1.6, PAL.aardbei],
    [7.6, 1.6, PAL.mango],
  ])
    g.add(buildPlanter(x, z, c));

  return g;
}

export function buildTree(x, z, s = 1) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.scale.setScalar(s);
  g.add(M(new THREE.CylinderGeometry(0.16, 0.22, 1.4, 7), toon(PAL.trunk), 0, 0.7, 0));
  const leafA = toon(PAL.leaf, { flat: true });
  const leafB = toon(PAL.leafDark, { flat: true });
  g.add(M(new THREE.IcosahedronGeometry(0.95, 0), leafA, 0, 1.9, 0));
  g.add(M(new THREE.IcosahedronGeometry(0.7, 0), leafB, 0.45, 2.45, 0.1));
  g.add(M(new THREE.IcosahedronGeometry(0.6, 0), leafA, -0.4, 2.55, -0.15));
  g.userData.sway = Math.random() * 6;
  return g;
}

function buildLamp(x, z) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.add(M(new THREE.CylinderGeometry(0.22, 0.28, 0.25, 10), toon(PAL.choc), 0, 0.12, 0));
  g.add(M(new THREE.CylinderGeometry(0.07, 0.07, 2.8, 8), toon(PAL.choc), 0, 1.5, 0));
  g.add(M(new THREE.SphereGeometry(0.28, 14, 10), toon(0xfff6c8, { params: { emissive: 0xffe9a0, emissiveIntensity: 0.4 } }), 0, 3.05, 0));
  g.add(M(new THREE.ConeGeometry(0.34, 0.25, 10), toon(PAL.choc), 0, 3.35, 0));
  return g;
}

function buildPlanter(x, z, flower) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.add(M(rbox(1.3, 0.5, 0.6, 0.1), toon(PAL.white), 0, 0.25, 0));
  g.add(M(rbox(1.2, 0.12, 0.5, 0.05), toon(0x8a6040), 0, 0.5, 0));
  for (let i = 0; i < 5; i++) {
    const fx = -0.45 + i * 0.22;
    g.add(M(new THREE.SphereGeometry(0.09, 8, 6), toon(PAL.leafDark), fx, 0.62, (i % 2) * 0.12 - 0.06));
    g.add(M(new THREE.SphereGeometry(0.11, 10, 8), toon(i % 2 ? flower : PAL.mango), fx, 0.78, (i % 2) * 0.12 - 0.06));
  }
  return g;
}

function buildHouse({ x, z, w, h, d, c, roof }) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.add(M(rbox(w, h, d, 0.12), toon(c), 0, h / 2, 0));
  // zadeldak (driehoekig prisma, nok van links naar rechts)
  const tri = new THREE.Shape();
  const half = d / 2 + 0.3;
  tri.moveTo(-half, 0);
  tri.lineTo(half, 0);
  tri.lineTo(0, d * 0.55);
  tri.closePath();
  const roofGeo = new THREE.ExtrudeGeometry(tri, { depth: w + 0.4, bevelEnabled: false });
  roofGeo.translate(0, 0, -(w + 0.4) / 2);
  const r = M(roofGeo, toon(roof, { flat: true }), 0, h - 0.02, 0);
  r.rotation.y = Math.PI / 2;
  g.add(r);
  // ramen + deur aan de voorkant
  const win = toon(0xbfe9f5);
  const frame = toon(PAL.white);
  const cols = Math.max(2, Math.round(w / 1.4));
  for (let i = 0; i < cols; i++) {
    const wx = -w / 2 + (w / cols) * (i + 0.5);
    for (const wy of h > 3.6 ? [h * 0.42, h * 0.75] : [h * 0.66]) {
      g.add(M(rbox(0.72, 0.82, 0.08, 0.05), frame, wx, wy, d / 2 + 0.01));
      g.add(M(rbox(0.56, 0.66, 0.06, 0.04), win, wx, wy, d / 2 + 0.05));
    }
  }
  g.add(M(rbox(0.8, 1.4, 0.1, 0.05), toon(PAL.choc), w * 0.18, 0.7, d / 2 + 0.02));
  return g;
}

export function buildTerraceTable(t) {
  const g = new THREE.Group();
  g.position.copy(t.pos);
  g.add(M(new THREE.CylinderGeometry(0.55, 0.55, 0.08, 18), toon(PAL.white), 0, 0.78, 0));
  g.children[0].userData.tabletop = true;
  g.add(M(new THREE.CylinderGeometry(0.06, 0.06, 0.75, 8), toon(PAL.choc), 0, 0.4, 0));
  g.add(M(new THREE.CylinderGeometry(0.3, 0.32, 0.05, 14), toon(PAL.choc), 0, 0.03, 0));
  // parasol
  g.add(M(new THREE.CylinderGeometry(0.04, 0.04, 2.0, 6), toon(PAL.white), 0, 1.75, 0));
  g.add(buildParasol(1.05, PAL.aardbei, PAL.white, 0, 2.6, 0));
  // stoelen
  for (const s of t.seats) {
    const ch = new THREE.Group();
    ch.position.set(s.x - t.pos.x, 0, s.z - t.pos.z);
    const side = Math.sign(ch.position.x);
    ch.add(M(rbox(0.5, 0.08, 0.5, 0.04), toon(PAL.mint), 0, 0.48, 0));
    ch.add(M(rbox(0.08, 0.55, 0.5, 0.04), toon(PAL.mint), side * 0.24, 0.78, 0));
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

export function buildParasol(radius, colA, colB, x, y, z) {
  const segs = 8;
  const geo = new THREE.ConeGeometry(radius, radius * 0.42, segs, 1, true).toNonIndexed();
  const pos = geo.attributes.position;
  const colors = [];
  const ca = new THREE.Color(colA),
    cb = new THREE.Color(colB);
  for (let i = 0; i < pos.count; i += 3) {
    let cx = 0,
      cz = 0;
    for (let k = 0; k < 3; k++) {
      cx += pos.getX(i + k);
      cz += pos.getZ(i + k);
    }
    const seg = Math.floor(((Math.atan2(cz, cx) + Math.PI) / (Math.PI * 2)) * segs) % segs;
    const c = seg % 2 ? ca : cb;
    for (let k = 0; k < 3; k++) colors.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const mat = toon(0xffffff, { params: { vertexColors: true, side: THREE.DoubleSide } });
  const m = M(geo, mat, x, y, z);
  m.add(M(new THREE.SphereGeometry(0.08, 8, 6), toon(colA), 0, radius * 0.24, 0));
  return m;
}

/* ---------------- De zaak ---------------- */

export function buildShop(awningColor = PAL.aardbei, shopName = 'Zoet') {
  // Compleet pand in de rij aan de gracht. De voorgevel is "opengewerkt" (lage borstwering, kozijnen,
  // een gevelband met bord en luifel) zodat je naar binnen kijkt. Achterin de keuken.
  const S = SHOP;
  const g = new THREE.Group();
  const W = S.x2 - S.x1,
    D = S.z2 - S.z1,
    cx = (S.x1 + S.x2) / 2,
    cz = (S.z1 + S.z2) / 2;
  const wpTex = wallpaperTexture();
  wpTex.repeat.set(5, 1.4);
  const wallMat = toon(0xfff4ea, { params: { map: wpTex } });
  const brick = toon(0x9c5a43);
  // baksteen met textuur voor rechte blokken (pilaren, gevelbalk); de borstwering blijft effen
  const brickTex = toon(0xb06a52, { params: { map: brickGrayTexture() } });
  const trim = toon(PAL.white);

  // vloer: tegels in de winkel, lichte vloer in de keuken
  const checker = tileTexture('#F7ECDD', '#A6D9C6');
  checker.repeat.set(W / 1.2, (S.z2 - S.kitchenZ) / 1.2);
  const floor = M(new THREE.PlaneGeometry(W, S.z2 - S.kitchenZ), texturedToon(checker, { outline: false }), cx, 0.012, (S.z2 + S.kitchenZ) / 2, { cast: false });
  floor.rotation.x = -Math.PI / 2;
  g.add(floor);
  const kfloor = M(new THREE.PlaneGeometry(W, S.kitchenZ - S.z1), toon(0xd9d4cc, { outline: false }), cx, 0.012, (S.kitchenZ + S.z1) / 2, { cast: false });
  kfloor.rotation.x = -Math.PI / 2;
  g.add(kfloor);

  // achterwand en zijmuren (binnen licht, buiten baksteen)
  g.add(M(new THREE.BoxGeometry(W + 0.4, 3.6, 0.3), wallMat, cx, 1.8, S.z1));
  g.add(M(new THREE.BoxGeometry(0.3, 3.6, D), wallMat, S.x1, 1.8, cz));
  // rechts: muur met doorgang naar het buurpand (binnenzaal); de vulling verdwijnt als je het overneemt
  const hd = LAYOUT.hall.door.z;
  const o1 = hd - 0.8,
    o2 = hd + 0.8;
  g.add(M(new THREE.BoxGeometry(0.3, 3.6, o1 - S.z1), wallMat, S.x2, 1.8, (S.z1 + o1) / 2));
  g.add(M(new THREE.BoxGeometry(0.3, 3.6, S.z2 - o2), wallMat, S.x2, 1.8, (o2 + S.z2) / 2));
  g.add(M(new THREE.BoxGeometry(0.3, 1.2, o2 - o1), wallMat, S.x2, 3.0, hd));
  const filler = M(new THREE.BoxGeometry(0.3, 2.4, o2 - o1), wallMat, S.x2, 1.2, hd);
  g.add(filler);
  // bovenrand van de muren: metselwerk (sluit aan op de buren), geen dikke crème strook
  for (const x of [S.x1, S.x2]) g.add(M(boxUVMeters(new THREE.BoxGeometry(0.4, 0.3, D + 0.02), 0.4, 0.3, D + 0.02), brickTex, x, 3.72, cz));
  g.add(M(boxUVMeters(new THREE.BoxGeometry(W + 0.44, 0.3, 0.4), W + 0.44, 0.3, 0.4), brickTex, cx, 3.72, S.z1));

  // achterwand van de winkel (daarachter keuken en magazijn), met werkbank, apparaten en het menubord
  const K = S.kitchenZ;
  g.add(M(new THREE.BoxGeometry(W, 3.6, 0.3), wallMat, cx, 1.8, K));
  g.add(M(new THREE.BoxGeometry(W + 0.04, 0.1, 0.3), toon(0xd9cfbf), cx, 3.62, K));
  g.add(M(new THREE.BoxGeometry(W, 0.9, 0.05), toon(PAL.mint), cx, 0.45, K + 0.17)); // lambrisering
  const bz = K + 0.48; // werkbank
  const bench = (x1, x2) => {
    g.add(M(rbox(x2 - x1, 0.9, 0.62, 0.05), toon(0xe7a79b), (x1 + x2) / 2, 0.45, bz));
    for (let px = x1 + 0.45; px < x2 - 0.2; px += 0.9) g.add(M(rbox(0.7, 0.6, 0.03, 0.02), toon(0xf1bdb2), px, 0.46, bz + 0.32, { cast: false }));
    g.add(M(rbox(x2 - x1 + 0.04, 0.06, 0.68, 0.02), toon(0xf6efe6), (x1 + x2) / 2, 0.92, bz));
  };
  const sd = LAYOUT.staffDoor.x; // deur naar de keuken
  bench(S.split + 0.2, sd - 0.62);
  // inventaris van de keuken (apparaten, potten, menubord): pas zichtbaar als de zaak opengaat
  const kit = new THREE.Group();
  g.add(kit);
  g.userData.kit = kit;
  // apparaten: wafelijzer, koffiemachine, blender, bekers, schepijs-koeler
  kit.add(M(rbox(0.5, 0.18, 0.4, 0.05), toon(0x3a3330), -0.6, 1.04, bz));
  kit.add(M(rbox(0.46, 0.06, 0.36, 0.03), toon(0xd9a24e), -0.6, 1.16, bz));
  kit.add(M(rbox(0.55, 0.62, 0.45, 0.06), toon(0xc9cfd2), 0.55, 1.26, bz));
  kit.add(M(rbox(0.45, 0.12, 0.08, 0.02), toon(0x2e2e33), 0.55, 1.36, bz + 0.24));
  kit.add(M(new THREE.CylinderGeometry(0.06, 0.05, 0.1, 10), toon(0xf3ece0), 0.55, 1.0, bz + 0.15));
  kit.add(M(new THREE.CylinderGeometry(0.1, 0.12, 0.4, 10), toon(0xdff4ff), 1.5, 1.2, bz));
  kit.add(M(rbox(0.26, 0.14, 0.26, 0.04), toon(PAL.aardbei), 1.5, 1.0, bz));
  for (let k = 0; k < 4; k++) kit.add(M(new THREE.CylinderGeometry(0.08, 0.065, 0.12, 10), toon(PAL.white), 2.3, 1.01 + k * 0.08, bz));
  kit.add(M(rbox(0.9, 0.3, 0.5, 0.05), toon(PAL.white), 3.25, 1.1, bz));
  [PAL.aardbei, PAL.vanille, PAL.mint].forEach((c, k) => kit.add(M(rbox(0.24, 0.05, 0.36, 0.02), toon(c), 2.97 + k * 0.28, 1.27, bz)));
  // schappen met potten links boven de werkbank
  for (let i = 0; i < 2; i++) kit.add(M(rbox(1.3, 0.05, 0.3, 0.02), toon(0x8a6f5a), -0.55, 1.75 + i * 0.5, K + 0.3));
  for (let i = 0; i < 6; i++) kit.add(M(new THREE.CylinderGeometry(0.1, 0.1, 0.24, 10), toon([PAL.aardbei, PAL.mint, PAL.vanille][i % 3]), -0.95 + (i % 3) * 0.4, 1.9 + Math.floor(i / 3) * 0.5, K + 0.3));
  // menubord: recht en goed leesbaar boven de toonbank
  const board = M(new THREE.PlaneGeometry(3.0, 1.15), new THREE.MeshBasicMaterial({ map: menuBoardTexture() }), 2.45, 2.45, K + 0.2, { cast: false });
  board.material.userData.outlineParameters = { visible: false };
  kit.add(M(rbox(3.16, 1.3, 0.06, 0.03), toon(0x8a6f5a), 2.45, 2.45, K + 0.15));
  kit.add(board);
  const menuHit = hitbox(3.0, 1.2, 0.4, { type: 'menu' });
  menuHit.position.set(2.45, 2.45, K + 0.3);
  kit.add(menuHit);
  // sfeer: lichtslinger langs de achterwand en twee hangplanten (horen bij de inrichting)
  {
    const bulbCols = [0xffd27a, 0xf6a6a0, 0xbfe3d0, 0xfff2c4];
    const wire = [];
    for (let i = 0; i <= 24; i++) {
      const px = S.x1 + 0.4 + (i / 24) * (W - 0.8);
      const sag = Math.sin((i % 6) / 6 * Math.PI) * 0.22;
      wire.push(new THREE.Vector3(px, 3.35 - sag, K + 0.2));
    }
    const curve = new THREE.CatmullRomCurve3(wire);
    kit.add(M(new THREE.TubeGeometry(curve, 96, 0.012, 4), toon(0x3a3330, { outline: false }), 0, 0, 0, { cast: false }));
    for (let i = 1; i < 24; i += 1) {
      const pnt = wire[i];
      const c = bulbCols[i % bulbCols.length];
      kit.add(M(new THREE.SphereGeometry(0.055, 8, 6), toon(c, { outline: false, params: { emissive: c, emissiveIntensity: 0.65 } }), pnt.x, pnt.y - 0.07, pnt.z + 0.02, { cast: false }));
    }
    for (const px of [S.x1 + 0.9, S.x2 - 0.9]) {
      kit.add(M(new THREE.CylinderGeometry(0.008, 0.008, 0.6, 4), toon(0x3a3330, { outline: false }), px, 3.3, K + 0.45));
      kit.add(M(new THREE.CylinderGeometry(0.2, 0.15, 0.22, 10), toon(0xd98a6c), px, 2.9, K + 0.45));
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        const leaf = M(new THREE.SphereGeometry(0.13, 7, 5), toon(k % 2 ? 0x7fa66a : 0x93b97a), px + Math.cos(a) * 0.16, 2.78 - (k % 3) * 0.12, K + 0.45 + Math.sin(a) * 0.16);
        leaf.scale.y = 1.6;
        kit.add(leaf);
      }
    }
  }
  // deur naar de keuken en koel-/vriescel
  g.add(M(rbox(1.0, 2.15, 0.1, 0.05), toon(PAL.choc), sd, 1.08, K + 0.17));
  g.add(M(new THREE.SphereGeometry(0.05, 8, 6), toon(0xd6a548), sd + 0.35, 1.05, K + 0.25));
  g.add(M(rbox(1.0, 2.1, 0.75, 0.08), toon(0xe9edef), 5.95, 1.05, K + 0.5));
  g.add(M(new THREE.BoxGeometry(0.06, 1.3, 0.04), toon(0x8a8f93), 5.55, 1.2, K + 0.89));
  g.add(M(rbox(0.9, 0.04, 0.02, 0.01), toon(0x9bd3e8), 5.95, 1.95, K + 0.88, { cast: false }));

  // de linkerhelft: eerst opslag achter een tussenmuur, na "Zaak vergroten" een tweede stuk winkel
  const big = new THREE.Group();
  g.add(big);
  const small = new THREE.Group();
  g.add(small);
  // groot: werkbank met spoelbak, extra vriezer, schap en lijstjes aan de linkermuur
  {
    const bg = big;
    bg.add(M(rbox(S.split + 0.2 - (S.x1 + 0.3), 0.9, 0.62, 0.05), toon(0xc9cfd2), (S.split + 0.2 + S.x1 + 0.3) / 2, 0.45, bz));
    bg.add(M(rbox(S.split + 0.24 - (S.x1 + 0.3), 0.06, 0.68, 0.02), toon(0xe9edef), (S.split + 0.2 + S.x1 + 0.3) / 2, 0.92, bz));
    bg.add(M(rbox(0.7, 0.05, 0.42, 0.04), toon(0x8a8f93), -4.6, 0.96, bz));
    bg.add(M(new THREE.CylinderGeometry(0.025, 0.025, 0.4, 6), toon(0x8a8f93), -4.6, 1.15, bz - 0.2));
    bg.add(M(rbox(1.0, 0.85, 0.6, 0.06), toon(PAL.white), -2.6, 1.37, bz));
    bg.add(M(rbox(0.9, 0.05, 0.5, 0.02), toon(0x9bd3e8), -2.6, 1.8, bz, { cast: false }));
    for (let i = 0; i < 2; i++) bg.add(M(rbox(1.6, 0.05, 0.3, 0.02), toon(0x8a6f5a), -5.4, 1.75 + i * 0.5, K + 0.3));
    for (let i = 0; i < 8; i++) bg.add(M(rbox(0.22, 0.28, 0.2, 0.03), toon([0xd6a548, PAL.mint, PAL.aardbei, PAL.vanille][i % 4]), -6.0 + (i % 4) * 0.4, 1.92 + Math.floor(i / 4) * 0.5, K + 0.3));
    for (const x of [-4.4, -2.1]) {
      bg.add(M(new THREE.CylinderGeometry(0.012, 0.012, 0.7, 4), toon(PAL.choc), x, 3.25, -1.3));
      bg.add(M(new THREE.SphereGeometry(0.2, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), toon(0xf2c14e, { params: { emissive: 0xffc26b, emissiveIntensity: 0.35 } }), x, 2.9, -1.3));
    }
  }
  // klein: tussenmuur met lijstjes aan de winkelkant, en daarachter de opslag (dozen, ladder, verf)
  {
    const sg = small;
    const P = S.split;
    sg.add(M(new THREE.BoxGeometry(0.3, 3.6, S.z2 - K), wallMat, P, 1.8, (S.z2 + K) / 2));
    sg.add(M(new THREE.BoxGeometry(0.34, 0.14, S.z2 - K + 0.02), trim, P, 3.62, (S.z2 + K) / 2));
    sg.add(M(new THREE.BoxGeometry(0.05, 0.9, S.z2 - K - 0.3), toon(PAL.mint), P + 0.17, 0.45, (S.z2 + K) / 2));
    const box = (x, y, z, w = 0.6, h = 0.45, d = 0.5, r = 0) => {
      const b = M(rbox(w, h, d, 0.03), toon(0xc49a6c), x, y + h / 2, z);
      b.rotation.y = r;
      sg.add(b);
      sg.add(M(new THREE.BoxGeometry(w * 0.98, 0.04, 0.08), toon(0xe8d3a8), x, y + h + 0.005, z));
    };
    box(-5.6, 0, -2.8, 0.8, 0.6, 0.6);
    box(-5.6, 0.6, -2.8, 0.6, 0.45, 0.5, 0.2);
    box(-4.6, 0, -3.0, 0.7, 0.5, 0.55, -0.15);
    box(-3.0, 0, -2.9);
    box(-5.5, 0, 0.6, 0.7, 0.5, 0.6, 0.3);
    box(-2.4, 0, 0.9, 0.6, 0.4, 0.5);
    box(-2.4, 0.4, 0.9, 0.5, 0.35, 0.45, -0.3);
    // trapladder
    const lad = new THREE.Group();
    lad.position.set(-3.9, 0, -0.6);
    lad.rotation.y = 0.5;
    for (const x of [-0.25, 0.25]) {
      const leg = M(new THREE.BoxGeometry(0.05, 1.9, 0.05), toon(0xd6a548), x, 0.92, 0);
      leg.rotation.x = 0.18;
      lad.add(leg);
    }
    for (let k = 0; k < 5; k++) lad.add(M(new THREE.BoxGeometry(0.5, 0.04, 0.12), toon(0xd6a548), 0, 0.3 + k * 0.33, 0.05 - k * 0.06));
    sg.add(lad);
    // verfpotten en een rol plastic
    [[-4.7, 0.9, PAL.mint], [-4.4, 1.15, PAL.aardbei], [-3.2, 1.2, PAL.white]].forEach(([x, z, c]) => {
      sg.add(M(new THREE.CylinderGeometry(0.16, 0.16, 0.3, 12), toon(0xb8bec2), x, 0.15, z));
      sg.add(M(new THREE.CylinderGeometry(0.165, 0.165, 0.04, 12), toon(c), x, 0.31, z));
    });
    const roll = M(new THREE.CylinderGeometry(0.14, 0.14, 1.1, 12), toon(0xdff4ff), -2.9, 0.14, -1.6);
    roll.rotation.z = Math.PI / 2;
    sg.add(roll);
    // tik: "Zaak vergroten"
    const hit = hitbox(S.split - S.x1, 1.6, S.z2 - K, { type: 'storage' });
    hit.position.set((S.x1 + S.split) / 2, 0.8, (S.z2 + K) / 2);
    sg.add(hit);
    sg.userData.hit = hit;
  }
  // hanglampen boven de toonbanklijn
  for (const x of [1.0, 3.2, 5.35]) {
    g.add(M(new THREE.CylinderGeometry(0.012, 0.012, 0.7, 4), toon(PAL.choc), x, 3.25, -1.3));
    g.add(M(new THREE.SphereGeometry(0.2, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), toon(0xf2c14e, { params: { emissive: 0xffc26b, emissiveIntensity: 0.35 } }), x, 2.9, -1.3));
  }
  const setBig = (on) => {
    big.visible = on;
    small.visible = !on;
  };
  setBig(false);

  // voorgevel: lage borstwering met kozijnen en de deur (de ingang kun je verplaatsen)
  const z = S.z2;
  const front = new THREE.Group();
  g.add(front);
  const buildFront = () => {
    front.traverse((o) => o.geometry?.dispose());
    front.clear();
    const dl = S.door - S.doorW / 2,
      dr = S.door + S.doorW / 2;
    const sill = (x1, x2) => {
      if (x2 - x1 < 0.05) return;
      front.add(M(rbox(x2 - x1, 0.6, 0.3, 0.05), brick, (x1 + x2) / 2, 0.3, z));
      front.add(M(rbox(x2 - x1 + 0.04, 0.08, 0.36, 0.03), trim, (x1 + x2) / 2, 0.64, z));
      // glas en stijlen tot heuphoogte (zodat je erover kijkt)
      for (let x = x1 + 0.05; x <= x2 - 0.04; x += Math.max(0.6, (x2 - x1) / Math.round((x2 - x1) / 1.4))) front.add(M(new THREE.BoxGeometry(0.08, 0.55, 0.1), trim, x, 0.95, z));
      front.add(M(new THREE.BoxGeometry(x2 - x1, 0.06, 0.1), trim, (x1 + x2) / 2, 1.22, z));
    };
    sill(S.x1, dl);
    sill(dr, S.x2);
    // deurpost, drempel en een deurmat
    for (const x of [dl, dr]) front.add(M(new THREE.BoxGeometry(0.16, 3.0, 0.32), trim, x, 1.5, z));
    front.add(M(new THREE.BoxGeometry(S.doorW, 0.04, 0.5), toon(0x8a8f93, { outline: false }), S.door, 0.02, z, { cast: false }));
    front.add(M(rbox(1.1, 0.03, 0.6, 0.01), toon(0x8a6f5a, { outline: false }), S.door, 0.03, z + 0.55, { cast: false }));
  };
  buildFront();
  // hoekpilaren van baksteen
  for (const x of [S.x1, S.x2]) g.add(M(boxUVMeters(new THREE.BoxGeometry(0.42, 3.9, 0.42), 0.42, 3.9, 0.42), brickTex, x, 1.95, z));
  // gevelbalk boven etalage en deur: hier hangt de luifel aan (daarboven is de gevel opengewerkt)
  const band = [];
  const addBand = (m) => (band.push(m), g.add(m), m);
  addBand(M(boxUVMeters(new THREE.BoxGeometry(W + 0.42, 0.34, 0.34), W + 0.42, 0.34, 0.34), brickTex, cx, 2.78, z));
  addBand(M(new THREE.BoxGeometry(W + 0.46, 0.06, 0.4), trim, cx, 2.97, z));
  for (let x = S.x1 + 0.6; x < S.x2 - 0.4; x += 1.2) addBand(M(new THREE.BoxGeometry(0.05, 0.22, 0.42), toon(0x3a3330), x, 2.55, z + 0.08)); // ophangbeugels
  const awning = new THREE.Group();
  awning.position.set(0, 2.58, z + 0.17);
  const n = 14;
  const segW = (W + 0.2) / n;
  for (let i = 0; i < n; i++) {
    const seg = M(rbox(segW + 0.01, 0.07, 0.6, 0.03, 2), toon(i % 2 ? PAL.cream : awningColor), S.x1 - 0.1 + segW * (i + 0.5), 0, 0.3);
    if (!(i % 2)) seg.userData.awning = true;
    else seg.userData.awnCream = true;
    seg.userData.awnIndex = i;
    awning.add(seg);
    const sc = M(new THREE.CylinderGeometry(segW / 2, segW / 2, 0.07, 12, 1, false, 0, Math.PI), toon(i % 2 ? PAL.cream : awningColor), S.x1 - 0.1 + segW * (i + 0.5), -0.02, 0.6);
    sc.rotation.x = Math.PI / 2;
    sc.rotation.z = Math.PI;
    if (!(i % 2)) sc.userData.awning = true;
    else sc.userData.awnCream = true;
    sc.userData.awnIndex = i;
    awning.add(sc);
  }
  awning.rotation.x = 0.45;
  g.add(awning);
  awning.traverse((o) => o.isMesh && band.push(o));
  // als je de zaak in kijkt wordt de gevelband (balk + luifel) doorzichtig, uitgezoomd weer dicht
  let bandA = 1;
  const setFrontAlpha = (a) => {
    if (Math.abs(a - bandA) < 0.02 && !g.userData.bandDirty) return;
    g.userData.bandDirty = false;
    bandA = a;
    // kijk je de zaak in, dan rolt de luifel in: hij hangt dan niet meer over de klanten in de rij
    const roll = THREE.MathUtils.clamp((a - 0.34) / 0.66, 0, 1);
    awning.userData.baseRot = 0.45 + (1 - roll) * 1.0;
    awning.rotation.x = awning.userData.baseRot;
    awning.scale.z = 0.35 + roll * 0.65;
    for (const m of band) {
      if (!m.material.userData.frontClone) {
        m.material = m.material.clone();
        m.material.userData.frontClone = true;
        m.material.transparent = true;
      }
      // inkijken = doorsnede: balk en luifel verdwijnen, uitgezoomd komen ze terug
      const op = THREE.MathUtils.clamp((a - 0.36) / 0.6, 0, 1);
      m.material.opacity = op;
      m.visible = op > 0.03;
      m.material.depthWrite = op > 0.95;
      m.castShadow = a > 0.6;
      m.material.userData.outlineParameters = { ...(m.material.userData.outlineParameters || {}), visible: a > 0.6 };
    }
  };

  // naambord aan de voorgevel, boven de etalage en de deur (zichtbaar vanaf de straat)
  const parapet = M(boxUVMeters(new THREE.BoxGeometry(W + 0.42, 1.0, 0.34), W + 0.42, 1.0, 0.34), brickTex, cx, 3.48, S.z2);
  band.push(parapet);
  g.add(parapet);
  const sign = new THREE.Group();
  sign.position.set(cx, 3.48, S.z2 + 0.2);
  sign.scale.setScalar(0.62);
  const signMat = toon(PAL.aardbei, { unique: true });
  const signInner = toon(PAL.aardbeiDark, { unique: true });
  sign.add(M(rbox(4.6, 1.2, 0.26, 0.28), signMat, 0, 0, 0));
  sign.add(M(rbox(4.2, 0.88, 0.06, 0.24), signInner, 0, 0, 0.12));
  g.userData.paint = { sign: signMat, signInner };
  const signText = M(new THREE.PlaneGeometry(4.0, 1.12), new THREE.MeshBasicMaterial({ map: signTexture(shopName, 'IJSSALON'), transparent: true }), 0, 0, 0.17, {
    cast: false,
    receive: false,
  });
  signText.material.userData.outlineParameters = { visible: false };
  sign.add(signText);
  g.add(sign);
  sign.traverse((o) => o.isMesh && band.push(o));
  // uithangbord bij de deur: altijd zichtbaar, ook als je de zaak in kijkt
  const hanging = new THREE.Group();
  const hb = M(rbox(0.06, 0.06, 0.9, 0.02), toon(PAL.choc), 0, 0, 0.45);
  hanging.add(hb);
  const hBoard = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.48), new THREE.MeshBasicMaterial({ map: signTexture(shopName, 'IJSSALON'), side: THREE.DoubleSide }));
  hBoard.position.set(0, -0.32, 0.55);
  hBoard.rotation.y = Math.PI / 2;
  hanging.add(hBoard);
  hanging.add(M(rbox(0.06, 0.56, 1.02, 0.02), signMat, 0, -0.32, 0.55));
  g.add(hanging);
  g.userData.placeHanging = () => hanging.position.set(S.door - S.doorW / 2 - 0.25, 3.2, S.z2 + 0.05);
  g.userData.placeHanging();
  // lichte bordkleur → donkere letters (altijd leesbaar)
  let signFg = '#F5EEE3';
  g.userData.setSignFg = (fg) => {
    if (fg === signFg) return;
    signFg = fg;
    signText.material.map.dispose();
    signText.material.map = signTexture(shopName, 'IJSSALON', fg);
    signText.material.needsUpdate = true;
  };


  // gevelkleur: alle baksteen-delen van het pand (ook de delen die later opnieuw gebouwd worden)
  const setFacade = (hex) => {
    brick.color.setHex(hex);
    brickTex.color.setHex(hex).multiplyScalar(1.12);
    g.traverse((o) => o.isMesh && o.userData.brickPart && o.material !== brick && o.material !== brickTex && o.material.color.setHex(hex));
  };
  g.traverse((o) => o.isMesh && (o.material === brick || o.material === brickTex) && (o.userData.brickPart = true));
  return { group: g, kit, signTop: new THREE.Vector3(cx, 4.2, S.z2), hallFiller: filler, setBig, storage: small, setFrontAlpha, buildFront, awning, setFacade };
}

/* ---------------- Toonbankdeel (los te plaatsen, met kassa en geldmatje) ---------------- */
export function buildCounterPiece(i) {
  const g = new THREE.Group();
  const W = 1.7;
  g.add(M(rbox(W, 0.98, 0.8, 0.1), toon(PAL.aardbei), 0, 0.49, 0));
  g.add(M(rbox(W + 0.1, 0.13, 1.0, 0.06), toon(PAL.vanille), 0, 1.03, 0));
  g.add(M(rbox(W - 0.02, 0.14, 0.82, 0.05), toon(PAL.white), 0, 0.1, 0));
  const dotCols = [PAL.mint, PAL.vanille, PAL.mango];
  for (let k = 0; k < 3; k++) {
    const d = M(new THREE.CylinderGeometry(0.13, 0.13, 0.04, 14), toon(dotCols[(k + i) % 3]), -0.55 + k * 0.55, 0.58, 0.41, { cast: false });
    d.rotation.x = Math.PI / 2;
    g.add(d);
  }
  g.add(M(rbox(0.56, 0.03, 0.46, 0.03), toon(PAL.white), 0.42, 1.1, 0.08, { cast: false }));
  const reg = new THREE.Group();
  reg.position.set(-0.42, 1.1, -0.05);
  reg.add(M(rbox(0.6, 0.3, 0.45, 0.07), toon(PAL.mango), 0, 0.15, 0));
  const scr = M(rbox(0.42, 0.26, 0.05, 0.03), toon(PAL.choc), 0, 0.43, -0.1);
  scr.rotation.x = -0.35;
  reg.add(scr);
  g.add(reg);
  // niveaus: gouden rand (2), menubordje (3), lichtjes (4), marmeren blad (5)
  const topMesh = g.children[1];
  const trimL = M(rbox(W + 0.12, 0.06, 1.02, 0.03), toon(0xd6a548), 0, 0.96, 0);
  const stand = new THREE.Group();
  stand.position.set(0.0, 1.1, -0.3);
  stand.add(M(rbox(0.36, 0.42, 0.04, 0.02), toon(0x2f2a26), 0, 0.25, 0));
  stand.add(M(rbox(0.3, 0.06, 0.18, 0.02), toon(0x8a6f5a), 0, 0.02, 0.05));
  const lights = new THREE.Group();
  for (let k = 0; k < 5; k++) lights.add(M(new THREE.SphereGeometry(0.045, 8, 6), toon([0xffd36e, 0xf5eee3, 0xe9a6a0][k % 3], { outline: false, params: { emissive: 0xffc26b, emissiveIntensity: 0.4 } }), -0.72 + k * 0.36, 0.75, 0.42, { cast: false }));
  const marble = toon(0xf3f0ea);
  const topOrig = topMesh.material;
  g.add(trimL, stand, lights);
  g.userData.setLevel = (lvl) => {
    trimL.visible = lvl >= 2;
    stand.visible = lvl >= 3;
    lights.visible = lvl >= 4;
    topMesh.material = lvl >= 5 ? marble : topOrig;
  };
  g.userData.setLevel(1);
  const hit = hitbox(W, 1.4, 1.0, { type: 'counter', index: i });
  hit.position.y = 0.7;
  g.add(hit);
  return g;
}

/** Garnering bovenop een bak, passend bij de smaak (aardbeitjes, nootjes, citroenschijfje, …). */
function garnish(id, i) {
  const g = new THREE.Group();
  g.position.set(0.04, 0.3, i % 2 ? -0.12 : 0.12);
  const add = (geo, col, x, y, z, rx = 0) => {
    const m = M(geo, toon(col, { outline: false }), x, y, z, { cast: false });
    m.rotation.x = rx;
    g.add(m);
    return m;
  };
  const kind = { aardbei: 'berry', pistache: 'nut', vanille: 'pod', mango: 'cube', kokos: 'flake', citroen: 'slice', chocolade: 'chip', stroopwafel: 'waffle', bosbes: 'blue' }[id] || 'cherry';
  if (kind === 'berry') for (let k = 0; k < 2; k++) add(new THREE.ConeGeometry(0.045, 0.09, 8), 0xd8344a, -0.04 + k * 0.09, 0.03, 0, Math.PI);
  else if (kind === 'nut') for (let k = 0; k < 4; k++) add(new THREE.IcosahedronGeometry(0.03, 0), 0x8fb86a, Math.cos(k * 1.6) * 0.06, 0.02, Math.sin(k * 1.6) * 0.06);
  else if (kind === 'pod') add(new THREE.CapsuleGeometry(0.012, 0.16, 2, 4), 0x3a2a22, 0, 0.02, 0).rotation.z = Math.PI / 2;
  else if (kind === 'cube') for (let k = 0; k < 3; k++) add(new THREE.BoxGeometry(0.05, 0.05, 0.05), 0xf2a23a, Math.cos(k * 2) * 0.06, 0.03, Math.sin(k * 2) * 0.06);
  else if (kind === 'flake') for (let k = 0; k < 4; k++) add(new THREE.BoxGeometry(0.06, 0.01, 0.03), 0xffffff, Math.cos(k) * 0.06, 0.02, Math.sin(k * 1.7) * 0.06).rotation.y = k;
  else if (kind === 'slice') {
    add(new THREE.CylinderGeometry(0.07, 0.07, 0.015, 12), 0xf7e36a, 0, 0.04, 0, 1.1);
    add(new THREE.CylinderGeometry(0.055, 0.055, 0.018, 12), 0xfff6b0, 0, 0.041, 0.004, 1.1);
  } else if (kind === 'chip') for (let k = 0; k < 5; k++) add(new THREE.ConeGeometry(0.02, 0.03, 5), 0x4a2a1a, Math.cos(k * 1.3) * 0.07, 0.02, Math.sin(k * 1.3) * 0.07);
  else if (kind === 'waffle') add(new THREE.CylinderGeometry(0.07, 0.07, 0.02, 12), 0xd8a24e, 0, 0.03, 0, 0.6);
  else if (kind === 'blue') for (let k = 0; k < 4; k++) add(new THREE.SphereGeometry(0.03, 8, 6), 0x5a5ab0, Math.cos(k * 1.6) * 0.06, 0.02, Math.sin(k * 1.6) * 0.06);
  else add(new THREE.SphereGeometry(0.05, 10, 8), 0xe8465f, 0, 0.03, 0);
  return g;
}

export function buildVitrine(index, flavor) {
  const g = new THREE.Group();
  g.position.set(VITRINE_X[index], 0, VITRINE_Z);
  const body = new THREE.Group();
  g.add(body);

  body.add(M(rbox(2.0, 1.0, 1.0, 0.12), toon(PAL.white), 0, 0.5, 0));
  body.add(M(rbox(2.03, 0.28, 1.03, 0.08), toon(flavor.color), 0, 0.78, 0));
  body.add(M(rbox(1.92, 0.12, 0.92, 0.05), toon(PAL.steel), 0, 1.0, 0));
  for (const [x, z] of [
    [-0.85, -0.38],
    [0.85, -0.38],
    [-0.85, 0.38],
    [0.85, 0.38],
  ])
    body.add(M(new THREE.CylinderGeometry(0.05, 0.06, 0.1, 6), toon(PAL.choc), x, 0.03, z));

  // glazen kap (doorzichtig, geen contour)
  const glassMat = new THREE.MeshToonMaterial({ color: 0xdff8ff, transparent: true, opacity: 0.28, depthWrite: false });
  glassMat.userData.outlineParameters = { visible: false };
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.86, 0.62), glassMat);
  glass.position.set(0, 1.3, 0.36);
  glass.rotation.x = -0.55;
  glass.renderOrder = 2;
  glassMat.side = THREE.DoubleSide;
  body.add(glass);
  body.add(M(rbox(1.96, 0.06, 0.12, 0.03), toon(PAL.white), 0, 1.55, 0.2));
  // glans op het glas (een witte streep) en een zacht gloeiende ledstrip in de smaakkleur
  const shine = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.5), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45, depthWrite: false }));
  shine.position.set(-0.55, 1.31, 0.375);
  shine.rotation.set(-0.55, 0, 0.5);
  shine.renderOrder = 3;
  body.add(shine);
  const ledCol = new THREE.Color(flavor.color).lerp(new THREE.Color(0xffffff), 0.5).getHex();
  body.add(M(new THREE.BoxGeometry(1.9, 0.025, 0.03), new THREE.MeshToonMaterial({ color: ledCol, emissive: ledCol, emissiveIntensity: 0.6 }), 0, 1.53, 0.27, { cast: false }));
  // naambordje met de smaak op de voorkant
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.22), new THREE.MeshBasicMaterial({ map: boardTexture(tr('flavor.' + flavor.id), '#F5EEE3', '#2F2A26'), transparent: true }));
  plate.position.set(0, 0.52, 0.505);
  body.add(plate);
  for (const x of [-0.96, 0.96]) {
    const side = M(rbox(0.07, 0.5, 0.95, 0.03), toon(PAL.white), x, 1.25, 0);
    body.add(side);
  }

  // bakken met ijs
  const tubs = new THREE.Group();
  tubs.position.y = 1.06;
  body.add(tubs);
  const tubMat = toon(PAL.steel);
  const scoopMat = toon(flavor.color);
  const scoopLight = toon(new THREE.Color(flavor.color).lerp(new THREE.Color(0xffffff), 0.35).getHex());
  const tubGeo = rbox(0.42, 0.14, 0.7, 0.03, 2);
  const domeGeo = new THREE.SphereGeometry(0.24, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2);
  const tubList = [];
  for (let i = 0; i < 4; i++) {
    const t = new THREE.Group();
    t.position.x = -0.66 + i * 0.44;
    t.add(M(tubGeo, tubMat, 0, 0, 0));
    const dome = M(domeGeo, i % 2 ? scoopLight : scoopMat, 0, 0.06, 0);
    dome.scale.set(0.9, 1.1, 1.45);
    t.add(dome);
    // golvende bolletjes bovenop: een volle, romige bak
    t.add(M(new THREE.SphereGeometry(0.14, 14, 10), scoopMat, 0.03, 0.26, 0.14));
    t.add(M(new THREE.SphereGeometry(0.12, 14, 10), scoopLight, -0.05, 0.24, -0.15));
    t.add(M(new THREE.SphereGeometry(0.1, 12, 10), scoopMat, 0.06, 0.3, -0.02));
    // garnering die bij de smaak past, en een wafeltje erin gestoken
    const wf = M(rbox(0.05, 0.22, 0.12, 0.01), toon(PAL.wafel), -0.1, 0.36, 0.06);
    wf.rotation.z = -0.35;
    t.add(wf);
    t.add(garnish(flavor.id, i));
    // ijsschep in de bak
    const sp = M(new THREE.CylinderGeometry(0.018, 0.018, 0.36, 6), toon(PAL.steel), 0.1, 0.32, -0.05);
    sp.rotation.z = 0.5;
    t.add(sp);
    const top = new THREE.Group();
    top.position.set(0.03, 0.4, 0.06);
    t.add(top);
    t.userData.top = top;
    tubs.add(t);
    tubList.push(t);
  }

  // toppings van recepten uit het smakenlab (B3)
  const TOP = {
    cherry: () => M(new THREE.SphereGeometry(0.06, 10, 8), toon(0xe8465f), 0, 0.02, 0),
    nuts: () => {
      const g2 = new THREE.Group();
      for (let k = 0; k < 4; k++) g2.add(M(new THREE.IcosahedronGeometry(0.035, 0), toon(0xb07a4e, { flat: true }), Math.cos(k * 1.6) * 0.07, -0.03, Math.sin(k * 1.6) * 0.07));
      return g2;
    },
    sprinkles: () => {
      const g2 = new THREE.Group();
      const cols = [PAL.aardbei, PAL.mint, PAL.mango, 0xb39ddb];
      for (let k = 0; k < 7; k++) {
        const sp = M(new THREE.CapsuleGeometry(0.012, 0.04, 2, 4), toon(cols[k % 4], { outline: false }), Math.cos(k) * 0.08, -0.03, Math.sin(k * 1.7) * 0.08, { cast: false });
        sp.rotation.z = k;
        g2.add(sp);
      }
      return g2;
    },
    mint: () => {
      const l = M(new THREE.SphereGeometry(0.05, 8, 6), toon(0x6fcf97), -0.04, 0.0, 0.03);
      l.scale.set(1.4, 0.3, 0.8);
      return l;
    },
    wafer: () => {
      const w = M(rbox(0.05, 0.16, 0.12, 0.02, 1), toon(PAL.wafel), 0.06, 0.04, 0);
      w.rotation.z = -0.4;
      return w;
    },
    honey: () => M(new THREE.CylinderGeometry(0.09, 0.09, 0.02, 12), toon(0xffc857, { outline: false }), 0, -0.04, 0, { cast: false }),
    caramel: () => M(new THREE.CylinderGeometry(0.09, 0.09, 0.02, 12), toon(0xe8a33d, { outline: false }), 0, -0.04, 0, { cast: false }),
    choco: () => M(new THREE.CylinderGeometry(0.09, 0.09, 0.02, 12), toon(0x7a4a30, { outline: false }), 0, -0.04, 0, { cast: false }),
  };
  function setToppings(list) {
    tubList.forEach((tb, i) => {
      const top = tb.userData.top;
      top.clear();
      if (!list.length) return;
      const kind = list[i % list.length];
      if (TOP[kind]) top.add(TOP[kind]());
      if (list.length > 1 && TOP[list[(i + 1) % list.length]]) top.add(TOP[list[(i + 1) % list.length]]());
    });
  }

  // decoratie per niveau
  const trim = M(rbox(2.07, 0.07, 1.07, 0.03), toon(PAL.mango), 0, 0.12, 0);
  body.add(trim);
  const topper = new THREE.Group();
  topper.position.set(0, 1.62, 0);
  const tc = M(new THREE.ConeGeometry(0.18, 0.5, 10), toon(PAL.wafel), 0, 0.28, 0);
  tc.rotation.x = Math.PI;
  topper.add(tc);
  topper.add(M(new THREE.SphereGeometry(0.22, 14, 10), toon(flavor.color), 0, 0.62, 0));
  topper.add(M(new THREE.SphereGeometry(0.06, 8, 6), toon(0xe8465f), 0, 0.86, 0));
  body.add(topper);
  const lights = new THREE.Group();
  for (let i = 0; i < 7; i++) {
    const b = M(new THREE.SphereGeometry(0.05, 8, 6), toon([PAL.mango, PAL.aardbei, PAL.mint][i % 3], { outline: false, params: { emissive: 0xffffff, emissiveIntensity: 0.25 } }), -0.9 + i * 0.3, 1.62, 0.47, { cast: false });
    lights.add(b);
  }
  body.add(lights);

  // mijlpaal 75: eigen luifeltje boven de vitrine
  const mini = new THREE.Group();
  mini.position.set(0, 2.05, -0.15);
  for (let i = 0; i < 6; i++) {
    const seg = M(rbox(0.36, 0.06, 0.7, 0.02, 2), toon(i % 2 ? PAL.white : flavor.color), -0.9 + 0.36 * (i + 0.5), 0, 0.2);
    mini.add(seg);
  }
  mini.rotation.x = 0.35;
  for (const x of [-0.95, 0.95]) mini.add(M(new THREE.CylinderGeometry(0.03, 0.03, 0.55, 6), toon(PAL.white), x, -0.25, -0.1));
  body.add(mini);
  // mijlpaal 100: gouden vitrine
  const goldMat = toon(0xffd36e, { params: { emissive: 0x6b4a00, emissiveIntensity: 0.25 } });
  const goldShell = M(rbox(2.06, 0.32, 1.06, 0.1), goldMat, 0, 0.48, 0);
  body.add(goldShell);

  // afdekdoek als de smaak nog niet gekocht is
  const cloth = new THREE.Group();
  cloth.add(M(rbox(2.15, 1.7, 1.12, 0.22), toon(PAL.lilac), 0, 0.86, 0));
  cloth.add(M(rbox(2.2, 0.16, 1.16, 0.06), toon(0xb3a0e0), 0, 0.2, 0));
  g.add(cloth);

  // niveau-badge en prijskaartje (sprites, worden in de overlay-scene getoond)
  let badge = null;
  let tag = null;

  const hit = hitbox(2.3, 2.6, 1.7, { type: 'vitrine', index, id: flavor.id });
  hit.position.set(0, 1.2, 0.25);
  g.add(hit);

  // zichtbaar beter bij elke mijlpaal (10/25/50/75/100); daartussen vullen de bakken zich
  function setLevel(level) {
    tubList.forEach((t, i) => (t.visible = i < Math.min(4, 2 + Math.floor(level / 5))));
    trim.visible = level >= 10;
    lights.visible = level >= 25;
    topper.visible = level >= 50;
    mini.visible = level >= 75;
    goldShell.visible = level >= 100;
  }

  const front = (d) => new THREE.Vector3(g.position.x + Math.sin(g.rotation.y) * d, 0, g.position.z + Math.cos(g.rotation.y) * d);
  function makeBadge(level) {
    const sp = spriteFrom(pillTexture(tr('lvl.short', { n: level })), 0.46);
    sp.position.copy(front(0.6)).setY(2.55);
    return sp;
  }

  function makeTag(cost, moneyText) {
    const sp = spriteFrom(pillTexture(moneyText(cost), { icon: 'lock', bg: '#FFC857' }), 0.5);
    sp.position.copy(front(0.7)).setY(2.4);
    return sp;
  }
  const scoopTop = new THREE.Vector3(VITRINE_X[index], 1.45, VITRINE_Z + 0.1);

  return {
    group: g,
    body,
    hit,
    index,
    flavor,
    scoopTop,
    /** Vitrine verplaatsen (vrije plattegrond). */
    moveTo(x, z, rot = 0) {
      g.position.set(x, 0, z);
      g.rotation.y = rot;
      scoopTop.copy(front(0.1)).setY(1.45);
      if (badge) badge.position.copy(front(0.6)).setY(2.55);
      if (tag) tag.position.copy(front(0.7)).setY(2.4);
    },
    setLevel,
    setToppings,
    setLocked(locked) {
      // nog niet gekocht: lege vitrine (geen doek meer), het bouwvak toont de prijs
      cloth.visible = false;
      body.visible = true;
      tubs.visible = !locked;
      glass.material.opacity = locked ? 0.45 : 0.28;
    },
    refreshSprites(overlay, { locked, level, cost, moneyText }) {
      if (badge) {
        overlay.remove(badge);
        badge.material.map.dispose();
        badge.material.dispose();
        badge = null;
      }
      if (tag) {
        overlay.remove(tag);
        tag.material.map.dispose();
        tag.material.dispose();
        tag = null;
      }
      if (locked) {
        tag = makeTag(cost, moneyText);
        overlay.add(tag);
      } else {
        badge = makeBadge(level);
        overlay.add(badge);
      }
    },
    get tag() {
      return tag;
    },
    get badge() {
      return badge;
    },
  };
}

/* ---------------- Bolle, de mascotte ---------------- */

export function buildBolle() {
  const g = new THREE.Group();
  const inner = new THREE.Group();
  g.add(inner);
  const pink = toon(PAL.aardbei);

  inner.add(M(new THREE.SphereGeometry(0.62, 28, 20), pink, 0, 0.62, 0));
  // druppelrand onderaan
  const rim = M(new THREE.TorusGeometry(0.5, 0.15, 10, 24), pink, 0, 0.18, 0);
  rim.rotation.x = Math.PI / 2;
  inner.add(rim);
  for (const [x, z, s] of [
    [0.38, 0.38, 0.13],
    [-0.45, 0.25, 0.11],
    [0.05, 0.6, 0.12],
  ])
    inner.add(M(new THREE.SphereGeometry(s, 10, 8), pink, x, 0.06, z));

  // ogen
  const white = toon(PAL.white, { outline: false });
  const black = toon(0x2b1b14, { outline: false });
  for (const sx of [-1, 1]) {
    const eye = M(new THREE.SphereGeometry(0.15, 16, 12), white, sx * 0.21, 0.75, 0.5, { cast: false });
    eye.scale.set(0.9, 1.1, 0.55);
    inner.add(eye);
    const pupil = M(new THREE.SphereGeometry(0.085, 12, 10), black, sx * 0.2, 0.73, 0.58, { cast: false });
    pupil.scale.set(1, 1.15, 0.6);
    inner.add(pupil);
    inner.add(M(new THREE.SphereGeometry(0.03, 8, 6), white, sx * 0.2 + 0.03, 0.78, 0.62, { cast: false }));
    const cheek = M(new THREE.SphereGeometry(0.09, 12, 8), toon(0xff6f9a, { outline: false }), sx * 0.4, 0.55, 0.45, { cast: false });
    cheek.scale.set(1, 0.6, 0.35);
    inner.add(cheek);
  }
  // mond
  const mouth = M(new THREE.TorusGeometry(0.09, 0.028, 8, 16, Math.PI), toon(0x2b1b14, { outline: false }), 0, 0.6, 0.6, { cast: false });
  mouth.rotation.z = Math.PI;
  inner.add(mouth);

  // wafelpetje
  const waffle = waffleTexture();
  waffle.wrapS = waffle.wrapT = THREE.RepeatWrapping;
  waffle.repeat.set(3, 1.5);
  const capMat = texturedToon(waffle);
  const cap = new THREE.Group();
  cap.position.set(0.05, 1.06, -0.04);
  cap.rotation.set(-0.12, 0, -0.18);
  cap.add(M(new THREE.SphereGeometry(0.46, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2), capMat, 0, 0, 0));
  const brim = M(new THREE.CylinderGeometry(0.34, 0.34, 0.05, 18, 1, false, -Math.PI / 2, Math.PI), capMat, 0, 0.01, 0.3);
  brim.scale.set(1, 1, 0.9);
  cap.add(brim);
  cap.add(M(new THREE.SphereGeometry(0.08, 10, 8), toon(0xe8465f), 0, 0.46, 0));
  inner.add(cap);

  // armpjes
  for (const sx of [-1, 1]) {
    const arm = M(new THREE.SphereGeometry(0.13, 12, 10), toon(PAL.aardbeiDark), sx * 0.66, 0.5, 0.1);
    arm.scale.set(0.8, 1.1, 0.8);
    inner.add(arm);
  }

  const hit = hitbox(1.5, 1.7, 1.2, { type: 'bolle' });
  hit.position.y = 0.75;
  g.add(hit);

  let t = Math.random() * 3;
  return {
    group: g,
    inner,
    update(dt) {
      t += dt;
      const s = Math.sin(t * 3.2);
      inner.position.y = Math.max(0, s) * 0.12;
      inner.scale.set(1 - s * 0.03, 1 + s * 0.04, 1 - s * 0.03);
      inner.rotation.y = Math.sin(t * 0.7) * 0.25;
    },
  };
}

/* ---------------- Personeelsruimte & kantoor (bouwplekken op het plein) ---------------- */

export function buildHut(kind) {
  const g = new THREE.Group();
  const wall = kind === 'office' ? 0xd8f0f7 : 0xfff0c8;
  const roof = kind === 'office' ? PAL.choc : PAL.aardbeiDark;
  g.add(M(rbox(2.3, 1.9, 1.7, 0.12), toon(wall), 0, 0.95, -0.1));
  // zadeldak
  const tri = new THREE.Shape();
  tri.moveTo(-1.15, 0);
  tri.lineTo(1.15, 0);
  tri.lineTo(0, 0.85);
  tri.closePath();
  const rg = new THREE.ExtrudeGeometry(tri, { depth: 2.0, bevelEnabled: false });
  rg.translate(0, 0, -1.0);
  const r = M(rg, toon(roof, { flat: true }), 0, 1.88, -0.1);
  r.scale.set(1.12, 1, 1);
  g.add(r);
  // deur + raam
  g.add(M(rbox(0.7, 1.25, 0.08, 0.05), toon(PAL.choc), -0.45, 0.62, 0.77));
  g.add(M(new THREE.SphereGeometry(0.05, 8, 6), toon(PAL.mango), -0.2, 0.62, 0.83));
  g.add(M(rbox(0.7, 0.62, 0.08, 0.05), toon(PAL.white), 0.55, 1.15, 0.77));
  g.add(M(rbox(0.56, 0.48, 0.06, 0.04), toon(0xbfe9f5), 0.55, 1.15, 0.8));
  // bordje met pictogram
  const sign = M(rbox(0.9, 0.5, 0.1, 0.08), toon(kind === 'office' ? PAL.mint : PAL.mango), 0, 2.1, 0.78);
  g.add(sign);
  if (kind === 'office') {
    // stropdas-icoon: manager
    g.add(M(new THREE.ConeGeometry(0.1, 0.3, 4), toon(PAL.aardbeiDark), 0, 2.05, 0.86));
  } else {
    // pet-icoon: personeel
    g.add(M(new THREE.SphereGeometry(0.15, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), toon(PAL.aardbei), 0, 2.02, 0.86));
  }
  // bankje of plantje ernaast
  g.add(M(rbox(0.5, 0.45, 0.5, 0.08), toon(PAL.white), 1.4, 0.23, 0.45));
  g.add(M(new THREE.IcosahedronGeometry(0.32, 0), toon(PAL.leaf, { flat: true }), 1.4, 0.7, 0.45));
  return g;
}

/** Vieze tafel: kopje, servetje en fooi. Wordt op een terrastafel gezet. */
export function buildTableMess() {
  const g = new THREE.Group();
  const cup = M(new THREE.CylinderGeometry(0.11, 0.08, 0.16, 10), toon(PAL.white), -0.15, 0.9, 0.05);
  g.add(cup);
  const napkin = M(new THREE.IcosahedronGeometry(0.1, 0), toon(0xf2f2f2, { flat: true }), 0.18, 0.88, -0.12);
  napkin.scale.set(1.3, 0.6, 1);
  g.add(napkin);
  const drip = M(new THREE.CylinderGeometry(0.12, 0.12, 0.01, 12), toon(0xff8fb1, { outline: false }), 0.05, 0.825, 0.18, { cast: false });
  g.add(drip);
  const coins = new THREE.Group();
  for (let i = 0; i < 3; i++) coins.add(M(new THREE.CylinderGeometry(0.08, 0.08, 0.03, 12), toon(PAL.mango, { thick: 0.002 }), 0.25, 0.84 + i * 0.032, 0.18));
  g.add(coins);
  return g;
}

/** Kwaliteit van een tafel: 0 plastic (standaard), 1 hout, 2 luxe. Kleurt blad en stoelen. */
const TIER_LOOK = [null, { top: 0xb08a5c, chair: 0x8a5f3c }, { top: 0xf3f0ea, chair: 0x2f3e55, trim: 0xd6a548 }];
export function setTableTier(g, tier) {
  const look = TIER_LOOK[tier];
  g.traverse((o) => {
    if (!o.isMesh) return;
    if (o.userData.chair || o.userData.tabletop) {
      o.userData.orig ??= o.material;
      o.material = look ? toon(o.userData.chair ? look.chair : look.top) : o.userData.orig;
    }
  });
  let rim = g.userData.rim;
  if (tier >= 2 && !rim) {
    rim = M(new THREE.TorusGeometry(0.55, 0.025, 6, 24), toon(0xd6a548), 0, 0.82, 0);
    rim.rotation.x = Math.PI / 2;
    g.add(rim);
    g.userData.rim = rim;
  }
  if (rim) rim.visible = tier >= 2;
}
