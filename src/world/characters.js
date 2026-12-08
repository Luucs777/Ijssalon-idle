// Poppetjes in code: klanten, medewerkers en de eigenaar. Simpele lopen-, schep- en zit-animaties.
import * as THREE from 'three';
import { PAL, toon } from './materials.js';

const pick = (a) => a[Math.floor(Math.random() * a.length)];

function part(geo, color, x, y, z, opts) {
  const m = new THREE.Mesh(geo, toon(color, opts));
  m.position.set(x, y, z);
  m.castShadow = true;
  return m;
}

/** Hoorntje met bolletje, voor in de hand. */
export function makeCone(color) {
  const g = new THREE.Group();
  const cone = part(new THREE.ConeGeometry(0.1, 0.3, 10), PAL.wafel, 0, 0, 0);
  cone.rotation.x = Math.PI;
  g.add(cone);
  const scoop = part(new THREE.SphereGeometry(0.13, 14, 10), color, 0, 0.17, 0);
  g.add(scoop);
  g.userData.scoop = scoop;
  return g;
}

/* ================= eigen poppetjes (rustige, volwassen cozy-stijl) ================= */
// Eenvoudige figuren met klein hoofd, twee stipogen, knieën en ellebogen; alle animaties in code.
const SKIN = [0xf2d3b9, 0xe6b997, 0xcf9a74, 0xa8714e, 0x7a4f35, 0x5c3a27];
const HAIR = [0x2b2220, 0x4a3325, 0x6e4a30, 0x9a6a3e, 0xc9a46c, 0xd9c7a3, 0x8c8a86, 0x5a2f22];
const TOPS = [0x7f9f8c, 0xc4705a, 0x46566e, 0xd8c7a8, 0x9b8aa8, 0xc99a42, 0xe9e2d6, 0x5d6b52, 0xb58a8a, 0x6f8fa6, 0x8a6f5a];
const BOTTOMS = [0x3d4452, 0x5c4a3e, 0x2e2e33, 0xb9ac93, 0x6c7a8c, 0x4f5a48];
const SHOES = [0x2e2a28, 0xe9e2d6, 0x6b4a36, 0x3d4452];
const HAIRSTYLES = ['short', 'short', 'bob', 'bun', 'pony', 'curly', 'bald', 'long', 'side'];

const lerp = (a, b, k) => a + (b - a) * k;

function capsule(r, len, color, seg = 8) {
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 4, seg), toon(color));
  m.castShadow = true;
  return m;
}

export class Person {
  constructor(opts = {}) {
    const o = {
      skin: pick(SKIN),
      hair: pick(HAIR),
      hairStyle: pick(HAIRSTYLES),
      top: pick(TOPS),
      bottom: pick(BOTTOMS),
      shoes: pick(SHOES),
      skirt: Math.random() < 0.25,
      scale: 1.12 + Math.random() * 0.1,
      ...opts,
    };
    this.opts = o;
    const root = (this.root = new THREE.Group());
    const body = (this.body = new THREE.Group()); // gsap "boing" schaalt dit
    root.add(body);
    const fig = (this.fig = new THREE.Group()); // gaat omlaag bij zitten
    body.add(fig);
    body.scale.setScalar(o.scale);

    const HIP = 0.8;
    this.hipY = HIP;
    // benen: dij + scheen (knie), met schoen
    const leg = (side) => {
      const hip = new THREE.Group();
      hip.position.set(side * 0.1, HIP, 0);
      const thigh = capsule(0.088, 0.24, o.bottom);
      thigh.position.y = -0.2;
      hip.add(thigh);
      const knee = new THREE.Group();
      knee.position.y = -0.4;
      hip.add(knee);
      const shin = capsule(0.076, 0.24, o.skirt ? o.skin : o.bottom);
      shin.position.y = -0.17;
      knee.add(shin);
      const shoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.11, 3, 8), toon(o.shoes));
      shoe.rotation.x = Math.PI / 2;
      shoe.scale.set(1.05, 1, 0.75);
      shoe.position.set(0, -0.36, 0.04);
      shoe.castShadow = true;
      knee.add(shoe);
      fig.add(hip);
      return { hip, knee };
    };
    this.legL = leg(1);
    this.legR = leg(-1);
    // romp: iets getailleerd, met heupstuk
    const torso = new THREE.Group();
    torso.position.y = HIP;
    fig.add(torso);
    this.torso = torso;
    const pelvis = new THREE.Mesh(new THREE.CapsuleGeometry(0.175, 0.06, 4, 10), toon(o.bottom));
    pelvis.scale.set(1.05, 1, 0.78);
    pelvis.position.y = 0.04;
    pelvis.castShadow = true;
    torso.add(pelvis);
    if (o.skirt) {
      const sk = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.28, 0.36, 12), toon(o.bottom));
      sk.position.y = -0.1;
      sk.scale.z = 0.85;
      sk.castShadow = true;
      torso.add(sk);
    }
    const chest = new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.24, 4, 12), toon(o.top));
    chest.scale.set(1.08, 1, 0.78);
    chest.position.y = 0.3;
    chest.castShadow = true;
    torso.add(chest);
    this.chest = chest;
    if (o.apron) {
      const ap = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.52, 0.02), toon(o.apron));
      ap.position.set(0, 0.17, 0.152);
      torso.add(ap);
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.03, 0.02), toon(o.apron));
      strap.position.set(0, 0.43, 0.148);
      torso.add(strap);
    }
    // nek + hoofd
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.065, 0.1, 8), toon(o.skin));
    neck.position.y = 0.58;
    torso.add(neck);
    const head = (this.head = new THREE.Group());
    head.position.y = 0.76;
    head.scale.setScalar(1.12);
    torso.add(head);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), toon(o.skin));
    skull.scale.set(0.95, 1.05, 0.98);
    skull.castShadow = true;
    head.add(skull);
    const eyeMat = toon(0x2a2422);
    for (const sx of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 6), eyeMat);
      eye.position.set(sx * 0.052, 0.01, 0.138);
      eye.scale.set(1, 1.35, 0.6);
      head.add(eye);
    }
    // neusje (heel klein, voor profiel)
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), toon(o.skin));
    nose.position.set(0, -0.025, 0.148);
    head.add(nose);
    this.hairObj = makeHair(o.hairStyle, o.hair);
    head.add(this.hairObj);
    // armen: schouder + elleboog
    const arm = (side) => {
      const sh = new THREE.Group();
      sh.position.set(side * 0.25, 0.48, 0);
      torso.add(sh);
      const upper = capsule(0.068, 0.18, o.sleeve ?? o.top);
      upper.position.y = -0.14;
      sh.add(upper);
      const elbow = new THREE.Group();
      elbow.position.y = -0.29;
      sh.add(elbow);
      const fore = capsule(0.06, 0.16, o.sleeveLong ? o.sleeve ?? o.top : o.skin);
      fore.position.y = -0.12;
      elbow.add(fore);
      const handM = new THREE.Mesh(new THREE.SphereGeometry(0.064, 10, 8), toon(o.skin));
      handM.position.y = -0.26;
      elbow.add(handM);
      return { sh, elbow };
    };
    this.armL = arm(1);
    this.armR = arm(-1);
    // armen iets naar buiten
    this.armL.sh.rotation.z = 0.08;
    this.armR.sh.rotation.z = -0.08;

    // hand (rechts) voor hoorntjes
    this.hand = new THREE.Group();
    this.hand.position.set(0, -0.3, 0.04);
    this.armR.elbow.add(this.hand);

    this.addHat = (kind, color) => {
      if (this.hatObj) this.head.remove(this.hatObj);
      const hat = makeHat(kind, color);
      hat.scale.setScalar(0.58);
      hat.position.set(0, 0.1, 0);
      this.head.add(hat);
      this.hatObj = hat;
      // haar onder een muts korter laten zien
      if (this.hairObj) this.hairObj.userData.top?.forEach((m) => (m.visible = kind === 'beret' || kind === 'sunhat'));
    };
    if (o.hat) this.addHat(o.hat, o.hatColor);

    // tikvlak (onzichtbaar, groter dan het poppetje)
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    hitMat.userData.outlineParameters = { visible: false };
    this.hit = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 2.0, 8), hitMat);
    this.hit.position.y = 0.95;
    root.add(this.hit);

    this.t = Math.random() * 10;
    this.phase = Math.random() * 6;
    this.speed = 1.7;
    this.path = [];
    this.onArrive = null;
    this.pose = 'idle';
    this.holding = null;
    this.carrying = false;
    this.lookAt = null;
    this.walking = false;
    this.sitK = 0;
  }

  setPath(points, onArrive) {
    this.path = points.map((p) => p.clone());
    this.onArrive = onArrive ?? null;
  }

  hold(obj) {
    this.drop();
    this.holding = obj;
    obj.position.set(0, 0, 0);
    obj.rotation.set(0, 0, 0);
    this.hand.add(obj);
  }

  drop() {
    if (this.holding) this.hand.remove(this.holding);
    const h = this.holding;
    this.holding = null;
    return h;
  }

  face(dx, dz, dt) {
    if (Math.abs(dx) + Math.abs(dz) < 1e-4) return;
    const target = Math.atan2(dx, dz);
    let diff = target - this.root.rotation.y;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    this.root.rotation.y += diff * Math.min(1, dt * 10);
  }

  update(dt) {
    this.t += dt;
    const pos = this.root.position;
    if (this.manual) {
      this.walking = !!this.manualMoving;
    } else if (this.path.length) {
      const target = this.path[0];
      const dx = target.x - pos.x,
        dz = target.z - pos.z;
      const d = Math.hypot(dx, dz);
      const step = this.speed * dt;
      if (d <= step) {
        pos.x = target.x;
        pos.z = target.z;
        this.path.shift();
        if (!this.path.length) {
          this.walking = false;
          const cb = this.onArrive;
          this.onArrive = null;
          cb?.();
        }
      } else {
        pos.x += (dx / d) * step;
        pos.z += (dz / d) * step;
        this.walking = true;
        this.face(dx, dz, dt);
      }
    } else {
      this.walking = false;
      if (this.lookAt) this.face(this.lookAt.x - pos.x, this.lookAt.z - pos.z, dt);
    }
    this.animate(dt);
  }

  animate(dt) {
    const k = Math.min(1, dt * 12);
    const t = this.t;
    // doelhoeken (x = voor/achter)
    let lt = 0, lk = 0, rt = 0, rk = 0; // dij/knie links/rechts
    let al = 0, ae = 0, ar = 0, are = 0; // schouder/elleboog links/rechts
    let bob = 0, lean = 0;
    const sitting = this.pose === 'sit' && !this.walking;
    if (this.walking) {
      this.phase += dt * (3.2 + this.speed * 2.1);
      const s = Math.sin(this.phase);
      lt = s * 0.55;
      rt = -s * 0.55;
      lk = Math.max(0, -Math.sin(this.phase - 0.6)) * 0.7;
      rk = Math.max(0, Math.sin(this.phase - 0.6)) * 0.7;
      al = -s * 0.42;
      ar = s * 0.42;
      ae = -0.25;
      are = -0.25;
      bob = Math.abs(Math.cos(this.phase)) * 0.035;
      lean = 0.06;
    } else if (sitting) {
      lt = rt = -1.45;
      lk = rk = 1.45;
      al = ar = -0.5;
      ae = are = -0.6;
    } else {
      // rustig ademen
      bob = Math.sin(t * 2) * 0.006;
      ae = are = -0.08;
    }
    if (this.pose === 'scoop' && !this.walking) {
      ar = -1.0 + Math.sin(t * 9) * 0.25;
      are = -0.7;
      lean = 0.12;
    } else if (this.pose === 'hand' && !this.walking) {
      ar = -1.25;
      are = -0.15;
      lean = 0.05;
    } else if (this.pose === 'cheer' && !this.walking) {
      al = ar = -2.7 + Math.sin(t * 10) * 0.15;
      ae = are = -0.2;
      bob = Math.abs(Math.sin(t * 8)) * 0.06;
    }
    // dragen: beide armen naar voren; vasthouden: rechterarm naar voren
    if (this.carrying && this.pose !== 'scoop') {
      al = ar = -1.05;
      ae = are = -0.55;
    } else if (this.holding && this.pose !== 'hand' && this.pose !== 'scoop' && !sitting) {
      ar = -0.75;
      are = -0.75;
    } else if (this.holding && sitting) {
      ar = -0.9;
      are = -0.9;
    }
    const L = this.legL,
      R = this.legR;
    L.hip.rotation.x = lerp(L.hip.rotation.x, lt, k);
    R.hip.rotation.x = lerp(R.hip.rotation.x, rt, k);
    L.knee.rotation.x = lerp(L.knee.rotation.x, lk, k);
    R.knee.rotation.x = lerp(R.knee.rotation.x, rk, k);
    this.armL.sh.rotation.x = lerp(this.armL.sh.rotation.x, al, k);
    this.armR.sh.rotation.x = lerp(this.armR.sh.rotation.x, ar, k);
    this.armL.elbow.rotation.x = lerp(this.armL.elbow.rotation.x, ae, k);
    this.armR.elbow.rotation.x = lerp(this.armR.elbow.rotation.x, are, k);
    this.torso.rotation.x = lerp(this.torso.rotation.x, lean, k);
    // zitten: heup omlaag naar stoelhoogte
    this.sitK = lerp(this.sitK, sitting ? 1 : 0, Math.min(1, dt * 8));
    // heup op stoelhoogte (0,55 m), ongeacht de schaal van het poppetje
    const sitY = 0.55 / (this.body.scale.y || 1) - this.hipY;
    this.fig.position.y = this.sitK * sitY + bob;
    this.fig.position.z = -this.sitK * 0.12;
    this.head.rotation.y = this.walking || sitting ? 0 : Math.sin(t * 0.6 + this.phase) * 0.12;

    if (this.holding) {
      // hoorntje rechtop, ongeacht de armstand
      this.holding.updateWorldMatrix(true, false);
      const q = new THREE.Quaternion();
      this.hand.getWorldQuaternion(q);
      const rootQ = new THREE.Quaternion();
      this.root.getWorldQuaternion(rootQ);
      this.holding.quaternion.copy(q.invert().multiply(rootQ));
    }
  }
}

/** Kapsel als groepje simpele vormen. userData.top = delen die onder een pet verdwijnen. */
function makeHair(style, color) {
  const g = new THREE.Group();
  const top = [];
  const mat = toon(color);
  const add = (geo, x, y, z, sx = 1, sy = 1, sz = 1, isTop = false) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    m.castShadow = true;
    g.add(m);
    if (isTop) top.push(m);
    return m;
  };
  if (style === 'bald') {
    g.userData.top = top;
    return g;
  }
  // kap over boven- en achterkant van het hoofd
  const cap = new THREE.SphereGeometry(0.162, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55);
  const c = add(cap, 0, 0.012, -0.012, 1, 1.02, 1.04, true);
  c.rotation.x = -0.35;
  if (style === 'short' || style === 'side') {
    if (style === 'side') add(new THREE.SphereGeometry(0.07, 10, 8), 0.07, 0.11, 0.09, 1.2, 0.6, 0.8, true);
  } else if (style === 'bob') {
    add(new THREE.CylinderGeometry(0.168, 0.175, 0.17, 16, 1, true, Math.PI * 0.35, Math.PI * 1.3), 0, -0.04, -0.005);
  } else if (style === 'long') {
    add(new THREE.CylinderGeometry(0.168, 0.15, 0.36, 16, 1, false, Math.PI * 0.4, Math.PI * 1.2), 0, -0.13, -0.02);
  } else if (style === 'bun') {
    add(new THREE.SphereGeometry(0.075, 12, 10), 0, 0.12, -0.11, 1, 1, 1, true);
  } else if (style === 'pony') {
    add(new THREE.SphereGeometry(0.05, 10, 8), 0, 0.06, -0.16, 1, 1, 1, true);
    add(new THREE.CapsuleGeometry(0.04, 0.16, 3, 8), 0, -0.07, -0.17);
  } else if (style === 'curly') {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      add(new THREE.SphereGeometry(0.06, 8, 6), Math.cos(a) * 0.12, 0.08 + Math.sin(i * 1.7) * 0.02, Math.sin(a) * 0.12 - 0.02, 1, 1, 1, true);
    }
    add(new THREE.SphereGeometry(0.1, 10, 8), 0, 0.13, -0.01, 1, 0.7, 1, true);
  }
  g.userData.top = top;
  return g;
}

function makeHat(kind, color) {
  const g = new THREE.Group();
  if (kind === 'chef') {
    g.add(part(new THREE.CylinderGeometry(0.24, 0.22, 0.2, 16), PAL.white, 0, 0.1, 0));
    g.add(part(new THREE.SphereGeometry(0.27, 16, 10), PAL.white, 0, 0.3, 0));
  } else if (kind === 'waffle') {
    const w = part(new THREE.SphereGeometry(0.3, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), PAL.wafel, 0, -0.02, 0);
    g.add(w);
    g.add(part(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 14, 1, false, -Math.PI / 2, Math.PI), PAL.wafel, 0, 0.0, 0.22));
    g.add(part(new THREE.SphereGeometry(0.06, 8, 6), 0xe8465f, 0, 0.3, 0));
  } else if (kind === 'sunhat') {
    g.add(part(new THREE.CylinderGeometry(0.48, 0.5, 0.04, 20), 0xf7e3b5, 0, 0.0, 0));
    g.add(part(new THREE.CylinderGeometry(0.22, 0.26, 0.2, 16), 0xf7e3b5, 0, 0.1, 0));
    g.add(part(new THREE.CylinderGeometry(0.265, 0.265, 0.06, 16), PAL.aardbei, 0, 0.04, 0));
  } else if (kind === 'witch') {
    g.add(part(new THREE.CylinderGeometry(0.42, 0.44, 0.04, 18), 0x3b2a4a, 0, 0, 0));
    const c = part(new THREE.ConeGeometry(0.24, 0.6, 14), 0x3b2a4a, 0, 0.3, -0.04);
    c.rotation.x = -0.25;
    g.add(c);
    g.add(part(new THREE.CylinderGeometry(0.245, 0.245, 0.06, 14), 0xff8c20, 0, 0.05, 0));
  } else if (kind === 'santa') {
    const c = part(new THREE.ConeGeometry(0.28, 0.55, 14), 0xe8465f, 0, 0.26, -0.05);
    c.rotation.x = -0.45;
    g.add(c);
    g.add(part(new THREE.TorusGeometry(0.26, 0.06, 8, 18), PAL.white, 0, 0.02, 0));
    g.children[g.children.length - 1].rotation.x = Math.PI / 2;
    g.add(part(new THREE.SphereGeometry(0.09, 10, 8), PAL.white, 0, 0.45, -0.28));
  } else if (kind === 'crown') {
    g.add(part(new THREE.CylinderGeometry(0.24, 0.22, 0.16, 8, 1, true), 0xffc857, 0, 0.08, 0));
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      g.add(part(new THREE.ConeGeometry(0.06, 0.14, 5), 0xffc857, Math.sin(a) * 0.22, 0.22, Math.cos(a) * 0.22));
    }
    g.add(part(new THREE.SphereGeometry(0.05, 8, 6), 0xe8465f, 0, 0.12, 0.23));
  } else if (kind === 'beret') {
    const b = part(new THREE.SphereGeometry(0.3, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0x2b2b3a, 0.04, -0.02, 0);
    b.scale.set(1.1, 0.45, 1.1);
    g.add(b);
    g.add(part(new THREE.SphereGeometry(0.04, 6, 4), 0x2b2b3a, 0.04, 0.12, 0));
  } else if (kind === 'helmet') {
    g.add(part(new THREE.SphereGeometry(0.31, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), color ?? 0x7ec8e3, 0, -0.04, 0));
    g.add(part(new THREE.BoxGeometry(0.5, 0.05, 0.1), 0xffffff, 0, 0.08, 0.26));
  } else if (kind === 'cap') {
    g.add(part(new THREE.SphereGeometry(0.29, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), color ?? PAL.aardbei, 0, 0, 0));
    g.add(part(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 14, 1, false, -Math.PI / 2, Math.PI), color ?? PAL.aardbei, 0, 0.02, 0.2));
  }
  return g;
}

export function makeCustomer() {
  return new Person({});
}

/** Kind (kleiner) voor speciale momenten (staat uit). */
export function makeKid() {
  return new Person({ scale: 0.8 });
}

export function makeOwner(hat = 'chef', hatColor) {
  return new Person({ hat, hatColor, top: 0xf4efe6, sleeveLong: true, bottom: 0x2e2e33, apron: 0x3a2e28, skirt: false, hairStyle: 'short', scale: 1.2 });
}

const WORKER_LOOKS = [
  { hairStyle: 'bun', skirt: false },
  { hairStyle: 'short', skirt: false },
  { hairStyle: 'pony', skirt: false },
  { hairStyle: 'curly', skirt: false },
];
export function makeWorker(i, color) {
  const c = color ?? (i % 2 ? PAL.mint : PAL.aardbei);
  return new Person({ ...WORKER_LOOKS[i % WORKER_LOOKS.length], top: 0xe9e2d6, bottom: 0x3d4452, apron: c, hat: 'cap', hatColor: c, scale: 1.16 });
}
