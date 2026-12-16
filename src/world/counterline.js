// De toonbanklijn: één doorlopende toonbank dwars door de zaak. Waar geen vitrine of kassa staat,
// vult een gewone toonbank (met hoorntjes, servetten en een fooienpot) de ruimte op, zodat
// vitrines + kassa samen één lijn vormen tussen klant en personeel.
import * as THREE from 'three';
import { PAL, toon } from './materials.js';
import { M, rbox } from './builders.js';
import { LINE_Z } from './layout.js';
import * as F from '../game/floor.js';

const HALF = { vit: 1.02, cnt: 0.86 };

export function createCounterLine({ scene, state, counters, vitrines }) {
  const group = new THREE.Group();
  scene.add(group);
  const body = toon(PAL.white),
    top = toon(PAL.vanille),
    band = toon(PAL.aardbei),
    plinth = toon(0xe6ddd0);
  const flap = new THREE.Group();
  group.add(flap);

  // kleine spulletjes op het blad (vast patroon op basis van de plek, zodat het niet verspringt)
  const PROPS = [
    (g, x) => {
      // stapel hoorntjes in een houdertje
      g.add(M(new THREE.CylinderGeometry(0.13, 0.11, 0.16, 12), toon(0xc9cfd2), x, 1.18, -0.05));
      for (let k = 0; k < 3; k++) {
        const c = M(new THREE.ConeGeometry(0.06, 0.24, 10), toon(PAL.wafel), x + (k - 1) * 0.07, 1.36, -0.05 + (k % 2) * 0.04);
        c.rotation.x = Math.PI;
        g.add(c);
      }
    },
    (g, x) => {
      // fooienpot
      const gm = new THREE.MeshLambertMaterial({ color: 0xdff8ff, transparent: true, opacity: 0.5 });
      gm.userData.outlineParameters = { visible: false };
      g.add(M(new THREE.CylinderGeometry(0.1, 0.1, 0.22, 14), gm, x, 1.21, 0.12));
      g.add(M(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 12), toon(0xe0b862), x, 1.14, 0.12));
    },
    (g, x) => {
      // servettenhouder
      g.add(M(rbox(0.24, 0.16, 0.12, 0.02), toon(0xc9cfd2), x, 1.18, 0.0));
      g.add(M(rbox(0.2, 0.1, 0.08, 0.01), toon(PAL.white), x, 1.27, 0.0));
    },
    (g, x) => {
      // potjes met sprinkels
      [PAL.aardbei, PAL.mint, PAL.mango].forEach((c, k) => {
        g.add(M(new THREE.CylinderGeometry(0.06, 0.06, 0.16, 10), toon(0xf3ece0), x + (k - 1) * 0.15, 1.18, -0.1));
        g.add(M(new THREE.CylinderGeometry(0.062, 0.062, 0.05, 10), toon(c), x + (k - 1) * 0.15, 1.28, -0.1));
      });
    },
  ];

  function segment(x1, x2) {
    const w = x2 - x1;
    if (w < 0.08) return;
    const cx = (x1 + x2) / 2;
    const g = new THREE.Group();
    g.position.z = LINE_Z;
    g.add(M(rbox(w, 0.96, 0.8, 0.05), body, cx, 0.48, 0));
    g.add(M(rbox(w, 0.08, 0.04, 0.01), band, cx, 0.62, 0.41, { cast: false }));
    g.add(M(rbox(w, 0.12, 0.82, 0.03), plinth, cx, 0.06, 0, { cast: false }));
    g.add(M(rbox(w + 0.02, 0.1, 0.96, 0.03), top, cx, 1.02, 0));
    // spulletjes: één per ruime meter
    const n = Math.floor(w / 0.9);
    for (let k = 0; k < n; k++) {
      const x = x1 + (w * (k + 0.5)) / n;
      PROPS[Math.abs(Math.round(x * 3)) % PROPS.length](g, x);
    }
    group.add(g);
  }

  // vingerafdruk van wat er op de lijn staat: alleen opnieuw opbouwen als er iets veranderd is
  let sig = '';
  const signature = () =>
    [F.lineX1(state), ...counters.map((g) => (g.visible ? g.position.x.toFixed(2) : '-')), ...vitrines.map((v) => (v.group.visible ? v.group.position.x.toFixed(2) : '-'))].join('|');
  let acc = 0;
  function tick(dt) {
    acc += dt;
    if (acc < 0.25) return;
    acc = 0;
    if (signature() !== sig) refresh();
  }
  /** Opnieuw opvullen vanaf de echte plekken van vitrines en kassa's (ook tijdens het slepen). */
  function refresh() {
    sig = signature();
    for (const c of [...group.children])
      if (c !== flap) {
        group.remove(c);
        c.traverse((o) => o.geometry?.dispose());
      }
    const a = F.lineX1(state),
      b = F.lineX2();
    const taken = [];
    counters.forEach((g) => g.visible && taken.push([g.position.x - HALF.cnt, g.position.x + HALF.cnt]));
    vitrines.forEach((v) => v.group.visible && taken.push([v.group.position.x - HALF.vit, v.group.position.x + HALF.vit]));
    taken.sort((p, q) => p[0] - q[0]);
    let x = a;
    for (const [l, r] of taken) {
      if (l > x) segment(x, Math.min(l, b));
      x = Math.max(x, r);
    }
    if (x < b) segment(x, b);
    // klepje van de doorloop (opgeklapt)
    flap.clear();
    const fx = a - 0.06;
    const f = M(rbox(0.06, 0.6, 0.8, 0.02), top, fx, 1.35, LINE_Z);
    flap.add(f);
  }
  refresh();
  return { group, refresh, tick };
}
