// Poppetjes in code: klanten, medewerkers en de eigenaar. Simpele lopen-, schep- en zit-animaties.
import * as THREE from 'three';

// gedeelde gezichtsonderdelen (één keer aanmaken, door iedereen gebruikt)
const FACE = {
  eyeGeo: new THREE.SphereGeometry(0.021, 10, 8),
  glintGeo: new THREE.SphereGeometry(0.0075, 6, 4),
  blushGeo: new THREE.SphereGeometry(0.024, 8, 6),
  smileGeo: new THREE.TorusGeometry(0.02, 0.0045, 4, 10, Math.PI),
  eye: new THREE.MeshBasicMaterial({ color: 0x2b2026 }),
  glint: new THREE.MeshBasicMaterial({ color: 0xffffff }),
  blush: new THREE.MeshBasicMaterial({ color: 0xff9a9a, transparent: true, opacity: 0.4, depthWrite: false }),
};
import { PAL, toon, texturedToon } from './materials.js';

/* ---- stofpatronen (canvas): strepen, bloemen, ruit, stippen ---- */
const patternCache = new Map();
function patternMat(kind, a, b) {
  const key = kind + a + b;
  if (patternCache.has(key)) return patternCache.get(key);
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  const hex = (n) => '#' + n.toString(16).padStart(6, '0');
  x.fillStyle = hex(a);
  x.fillRect(0, 0, 128, 128);
  x.fillStyle = hex(b);
  if (kind === 'stripes') for (let y = 0; y < 128; y += 32) x.fillRect(0, y, 128, 14);
  else if (kind === 'check') {
    x.globalAlpha = 0.55;
    for (let i = 0; i < 128; i += 32) (x.fillRect(i, 0, 14, 128), x.fillRect(0, i, 128, 14));
  } else if (kind === 'dots') for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) (x.beginPath(), x.arc(16 + i * 32 + (j % 2) * 16, 16 + j * 32, 6, 0, 7), x.fill());
  else if (kind === 'floral')
    for (let i = 0; i < 6; i++) {
      const cx = (i * 47) % 128,
        cy = (i * 71) % 128;
      for (let k = 0; k < 5; k++) (x.beginPath(), x.arc(cx + Math.cos(k * 1.26) * 9, cy + Math.sin(k * 1.26) * 9, 6, 0, 7), x.fill());
      x.fillStyle = '#f2d36b';
      x.beginPath();
      x.arc(cx, cy, 4, 0, 7);
      x.fill();
      x.fillStyle = hex(b);
    }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 1);
  const m = texturedToon(t);
  patternCache.set(key, m);
  return m;
}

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
      figure: pick(['recht', 'recht', 'getailleerd', 'getailleerd', 'stevig']),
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
      const thigh = capsule(0.097, 0.24, o.bottom, 10);
      thigh.position.y = -0.2;
      hip.add(thigh);
      const knee = new THREE.Group();
      knee.position.y = -0.4;
      hip.add(knee);
      const shin = capsule(0.084, 0.24, o.skirt || o.shorts ? o.skin : o.bottom, 10);
      shin.position.y = -0.16;
      // knie-bol in dezelfde kleur: geen naad meer tussen dij en scheen
      const kneeBall = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 8), shin.material);
      knee.add(kneeBall);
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
    // figuur: recht (standaard), getailleerd (smallere schouders, bredere heupen) of stevig
    const FIG = { recht: [1.08, 1.05, 0.25], getailleerd: [0.98, 1.16, 0.23], stevig: [1.25, 1.18, 0.28] }[o.figure] ?? [1.08, 1.05, 0.25];
    pelvis.scale.set(FIG[1], 1, 0.78);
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
    const chest = new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.24, 4, 12), o.pattern ? patternMat(o.pattern, o.top, o.pattern2 ?? 0xffffff) : toon(o.top));
    chest.scale.set(FIG[0], 1, o.figure === 'stevig' ? 0.9 : 0.78);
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
    head.position.y = 0.8;
    head.scale.setScalar(1.26);
    torso.add(head);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.15, 20, 16), toon(o.skin));
    skull.scale.set(1.0, 1.0, 0.97);
    skull.castShadow = true;
    head.add(skull);
    // grote, glanzende ogen met lichtpuntje + blosjes: zachter en sympathieker
    const eyeMat = FACE.eye;
    for (const sx of [-1, 1]) {
      const eye = new THREE.Mesh(FACE.eyeGeo, eyeMat);
      eye.position.set(sx * 0.056, 0.006, 0.136);
      eye.scale.set(1, 1.3, 0.55);
      head.add(eye);
      const glint = new THREE.Mesh(FACE.glintGeo, FACE.glint);
      glint.position.set(sx * 0.056 + 0.008, 0.02, 0.148);
      head.add(glint);
      const blush = new THREE.Mesh(FACE.blushGeo, FACE.blush);
      blush.position.set(sx * 0.088, -0.036, 0.118);
      blush.rotation.y = sx * 0.6;
      blush.scale.set(1.3, 0.75, 0.3);
      head.add(blush);
    }
    // klein lachje
    const smile = new THREE.Mesh(FACE.smileGeo, eyeMat);
    smile.position.set(0, -0.05, 0.139);
    smile.rotation.z = Math.PI;
    head.add(smile);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), toon(o.skin));
    nose.position.set(0, -0.02, 0.148);
    head.add(nose);
    this.hairObj = makeHair(o.hairStyle, o.hair);
    head.add(this.hairObj);
    // armen: schouder + elleboog
    const arm = (side) => {
      const sh = new THREE.Group();
      sh.position.set(side * FIG[2], 0.48, 0);
      torso.add(sh);
      const upper = capsule(0.076, 0.18, o.sleeve ?? o.top, 10);
      // ronde schouder
      const shBall = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 8), upper.material);
      shBall.scale.set(1, 0.9, 1);
      sh.add(shBall);
      upper.position.y = -0.14;
      sh.add(upper);
      const elbow = new THREE.Group();
      elbow.position.y = -0.29;
      sh.add(elbow);
      const fore = capsule(0.068, 0.16, o.sleeveLong ? o.sleeve ?? o.top : o.skin, 10);
      fore.position.y = -0.11;
      const elbBall = new THREE.Mesh(new THREE.SphereGeometry(0.072, 8, 6), fore.material);
      elbow.add(elbBall);
      elbow.add(fore);
      const handM = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), toon(o.skin));
      handM.position.y = -0.25;
      handM.scale.set(1, 1.1, 0.85);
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
    this.hit = { position: new THREE.Vector3() }; // tijdelijk, voor accessoires die de tikhoogte aanpassen
    for (const acc of o.extras ?? []) addExtra(this, acc, o);
    const hitLift = this.hit.position.y;

    // tikvlak (onzichtbaar, groter dan het poppetje)
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    hitMat.userData.outlineParameters = { visible: false };
    this.hit = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 2.0, 8), hitMat);
    this.hit.position.y = 0.95 + hitLift;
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
      // rustig ademen, en af en toe een eigen gewoonte (rondkijken, rekken, telefoon, wiebelen)
      bob = Math.sin(t * 2) * 0.006;
      ae = are = -0.08;
      if (!this.pose || this.pose === 'idle') {
        this.fidgetT = (this.fidgetT ?? 3 + Math.random() * 6) - dt;
        if (this.fidgetT <= 0) {
          const kinds = ['look', 'shift', 'stretch', 'phone', 'look', 'shift'];
          this.fidget = { kind: kinds[Math.floor(Math.random() * kinds.length)], t: 0, dir: Math.random() < 0.5 ? -1 : 1 };
          this.fidgetT = 5 + Math.random() * 9;
        }
        const f = this.fidget;
        if (f) {
          f.t += dt;
          const dur = f.kind === 'phone' ? 3 : f.kind === 'stretch' ? 1.6 : 2.2;
          const w = Math.sin(Math.min(1, f.t / dur) * Math.PI); // 0 → 1 → 0
          if (f.kind === 'look') this.headExtra = f.dir * 0.55 * w;
          else if (f.kind === 'shift') this.sway = f.dir * 0.06 * w;
          else if (f.kind === 'stretch') {
            al = ar = -2.6 * w;
            ae = are = -0.15;
            bob += 0.02 * w;
          } else if (f.kind === 'phone') {
            ar = -1.35 * w;
            are = -1.6 * w;
            this.headExtra = 0;
            this.headDown = 0.25 * w;
          }
          if (f.t >= dur) {
            this.fidget = null;
            this.headExtra = this.sway = this.headDown = 0;
          }
        }
      }
    }
    if (this.walking || sitting || (this.pose && this.pose !== 'idle')) {
      this.fidget = null;
      this.headExtra = this.sway = this.headDown = 0;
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
    this.fig.position.y = (this.lift || 0) + this.sitK * sitY + bob;
    this.fig.position.z = -this.sitK * 0.12;
    this.head.rotation.y = this.walking || sitting ? 0 : Math.sin(t * 0.6 + this.phase) * 0.12 + (this.headExtra || 0);
    this.head.rotation.x = lerp(this.head.rotation.x, this.headDown || 0, k);
    this.torso.rotation.z = lerp(this.torso.rotation.z, this.sway || 0, k);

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
  } else if (style === 'mohawk') {
    top.forEach((m) => (m.visible = false));
    for (let i = 0; i < 6; i++) {
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.13, 6), mat);
      sp.position.set(0, 0.15 - Math.abs(i - 2.5) * 0.012, 0.1 - i * 0.045);
      sp.rotation.x = -0.3 + i * 0.12;
      g.add(sp);
    }
  } else if (style === 'afro') {
    add(new THREE.SphereGeometry(0.21, 14, 10), 0, 0.06, -0.03, 1, 0.95, 1, true);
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
  } else if (kind === 'bucket') {
    g.add(part(new THREE.CylinderGeometry(0.24, 0.3, 0.22, 16), color ?? 0xd8c7a8, 0, 0.06, 0));
    g.add(part(new THREE.CylinderGeometry(0.42, 0.42, 0.03, 18), color ?? 0xd8c7a8, 0, -0.04, 0));
  } else if (kind === 'beanie') {
    const b = part(new THREE.SphereGeometry(0.3, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), color ?? 0xc4705a, 0, -0.04, 0);
    b.scale.y = 1.25;
    g.add(b);
    g.add(part(new THREE.CylinderGeometry(0.305, 0.305, 0.08, 16), color ?? 0xc4705a, 0, -0.02, 0));
  } else if (kind === 'tophat') {
    g.add(part(new THREE.CylinderGeometry(0.42, 0.42, 0.03, 18), 0x222226, 0, 0, 0));
    g.add(part(new THREE.CylinderGeometry(0.24, 0.24, 0.55, 16), 0x222226, 0, 0.28, 0));
    g.add(part(new THREE.CylinderGeometry(0.245, 0.245, 0.08, 16), 0x8b2c3a, 0, 0.08, 0));
  } else if (kind === 'sailor') {
    g.add(part(new THREE.CylinderGeometry(0.3, 0.28, 0.14, 16), PAL.white, 0, 0.05, 0));
    g.add(part(new THREE.CylinderGeometry(0.29, 0.29, 0.05, 16), 0x2f3e55, 0, 0.0, 0));
  } else if (kind === 'bandana') {
    g.add(part(new THREE.SphereGeometry(0.275, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2.4), color ?? 0xb8433a, 0, -0.03, 0));
    g.add(part(new THREE.SphereGeometry(0.06, 8, 6), color ?? 0xb8433a, 0, 0.0, -0.26));
    g.add(part(new THREE.ConeGeometry(0.05, 0.16, 6), color ?? 0xb8433a, 0.04, -0.1, -0.27));
  } else if (kind === 'knight') {
    // ridderhelm met vizier en een rode pluim
    g.add(part(new THREE.SphereGeometry(0.33, 16, 12), 0xb9bec4, 0, -0.08, 0));
    g.add(part(new THREE.BoxGeometry(0.5, 0.05, 0.1), 0x2a2422, 0, -0.06, 0.29));
    for (let i = 0; i < 3; i++) g.add(part(new THREE.BoxGeometry(0.03, 0.18, 0.03), 0x8c9298, -0.08 + i * 0.08, -0.18, 0.31));
    const plume = part(new THREE.SphereGeometry(0.14, 10, 8), 0xc0392b, 0, 0.32, -0.08);
    plume.scale.set(0.6, 1.3, 1.6);
    g.add(plume);
  } else if (kind === 'cowhood') {
    // koeienpak: witte capuchon met zwarte vlekken, oortjes en hoorntjes
    g.add(part(new THREE.SphereGeometry(0.32, 16, 10, 0, Math.PI * 2, 0, Math.PI / 1.6), 0xfaf6ee, 0, -0.06, -0.02));
    g.add(part(new THREE.SphereGeometry(0.1, 8, 6), 0x2a2422, 0.18, 0.12, -0.12));
    g.add(part(new THREE.SphereGeometry(0.08, 8, 6), 0x2a2422, -0.14, 0.06, -0.2));
    for (const sx of [-1, 1]) {
      const ear = part(new THREE.SphereGeometry(0.08, 8, 6), 0xf2b8b0, sx * 0.32, 0.06, 0);
      ear.scale.set(1.4, 0.6, 0.8);
      g.add(ear);
      g.add(part(new THREE.ConeGeometry(0.04, 0.14, 8), 0xf3ece0, sx * 0.17, 0.26, 0.02));
    }
  } else if (kind === 'scoop') {
    // reuzenbol ijs als hoofddeksel (bij het hoorntjespak)
    g.add(part(new THREE.SphereGeometry(0.42, 16, 12), 0xf2b8c6, 0, 0.12, 0));
    g.add(part(new THREE.SphereGeometry(0.08, 8, 6), 0xc0392b, 0, 0.58, 0));
    const sp = [0xa7bf9c, 0xf2c14e, 0x8fb5c9, 0xffffff];
    for (let k = 0; k < 12; k++) {
      const a = k * 2.3;
      const s = part(new THREE.CapsuleGeometry(0.015, 0.06, 2, 4), sp[k % 4], Math.cos(a) * 0.3, 0.3 + (k % 3) * 0.06, Math.sin(a) * 0.3);
      s.rotation.set(a, a * 0.5, 0);
      g.add(s);
    }
  } else if (kind === 'cap') {
    g.add(part(new THREE.SphereGeometry(0.29, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), color ?? PAL.aardbei, 0, 0, 0));
    g.add(part(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 14, 1, false, -Math.PI / 2, Math.PI), color ?? PAL.aardbei, 0, 0.02, 0.2));
  }
  return g;
}

/** Accessoires: bril, zonnebril, das, strik, snor, baard, sjaal, rugzak, camera, hoofdband, handtas, koffertje. */
function addExtra(pp, kind, o) {
  const head = pp.head,
    torso = pp.torso;
  const dark = toon(0x2a2422);
  const mk = (geo, mat, x, y, z, parent) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    parent.add(m);
    return m;
  };
  if (kind === 'glasses' || kind === 'sunglasses') {
    const mat = kind === 'sunglasses' ? dark : toon(0x3a2e28);
    for (const sx of [-1, 1]) {
      const r = mk(new THREE.TorusGeometry(0.034, 0.008, 6, 14), mat, sx * 0.052, 0.012, 0.142, head);
      if (kind === 'sunglasses') mk(new THREE.CircleGeometry(0.033, 12), dark, sx * 0.052, 0.012, 0.143, head);
      void r;
    }
    mk(new THREE.BoxGeometry(0.04, 0.008, 0.008), mat, 0, 0.018, 0.145, head);
  } else if (kind === 'tie' || kind === 'bowtie') {
    const col = toon(o.tieColor ?? 0x8b2c3a);
    if (kind === 'tie') {
      const t = mk(new THREE.BoxGeometry(0.05, 0.26, 0.015), col, 0, 0.36, 0.15, torso);
      t.rotation.x = 0.08;
    } else for (const sx of [-1, 1]) mk(new THREE.ConeGeometry(0.035, 0.06, 4), col, sx * 0.03, 0.52, 0.14, torso).rotation.z = (sx * Math.PI) / 2;
  } else if (kind === 'mustache') {
    const m = mk(new THREE.CapsuleGeometry(0.018, 0.07, 3, 6), toon(o.hair), 0, -0.05, 0.145, head);
    m.rotation.z = Math.PI / 2;
  } else if (kind === 'beard') {
    const b = mk(new THREE.SphereGeometry(0.11, 12, 8, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55), toon(o.hair), 0, -0.02, 0.03, head);
    b.scale.set(1.05, 1.1, 1.1);
  } else if (kind === 'scarf') {
    const s = mk(new THREE.TorusGeometry(0.1, 0.04, 8, 16), toon(o.scarfColor ?? 0xb8433a), 0, 0.6, 0, torso);
    s.rotation.x = Math.PI / 2;
    mk(new THREE.BoxGeometry(0.07, 0.2, 0.03), toon(o.scarfColor ?? 0xb8433a), 0.07, 0.48, 0.14, torso);
  } else if (kind === 'backpack') {
    mk(new THREE.BoxGeometry(0.28, 0.32, 0.12), toon(o.bagColor ?? 0x5d6b52), 0, 0.3, -0.17, torso);
  } else if (kind === 'camera') {
    mk(new THREE.BoxGeometry(0.12, 0.08, 0.06), dark, 0, 0.24, 0.17, torso);
    mk(new THREE.CylinderGeometry(0.025, 0.025, 0.04, 10), toon(0x8c8a86), 0, 0.24, 0.21, torso).rotation.x = Math.PI / 2;
  } else if (kind === 'headband') {
    const h = mk(new THREE.TorusGeometry(0.152, 0.02, 6, 20), toon(o.bandColor ?? 0xc4705a), 0, 0.06, 0, head);
    h.rotation.x = Math.PI / 2;
  } else if (kind === 'divemask') {
    // duikbril met snorkel
    const m = mk(new THREE.BoxGeometry(0.2, 0.09, 0.05), toon(0x2a2422), 0, 0.02, 0.135, head);
    void m;
    mk(new THREE.BoxGeometry(0.17, 0.065, 0.02), toon(0x9fd8e8), 0, 0.02, 0.162, head);
    const band = mk(new THREE.TorusGeometry(0.155, 0.015, 6, 20), toon(0x2a2422), 0, 0.02, 0, head);
    band.rotation.x = Math.PI / 2;
    mk(new THREE.CylinderGeometry(0.018, 0.018, 0.32, 8), toon(0xf2c14e), 0.13, 0.12, 0.08, head);
    mk(new THREE.SphereGeometry(0.03, 8, 6), toon(0xf2c14e), 0.13, -0.04, 0.14, head);
  } else if (kind === 'flippers') {
    for (const L of [pp.legL, pp.legR]) {
      const f = mk(new THREE.BoxGeometry(0.2, 0.025, 0.42), toon(0xf2c14e), 0, -0.4, 0.14, L.knee);
      f.scale.x = 1.2;
    }
  } else if (kind === 'armor') {
    mk(new THREE.SphereGeometry(0.2, 12, 10), toon(0xb9bec4), 0, 0.38, 0.04, torso).scale.set(1.15, 1.25, 0.9);
    for (const sx of [-1, 1]) mk(new THREE.SphereGeometry(0.1, 10, 8), toon(0x9aa0a6), sx * 0.2, 0.55, 0, torso);
    const shield = mk(new THREE.CylinderGeometry(0.17, 0.17, 0.04, 16), toon(0x2f5a8f), 0, -0.12, 0.05, pp.armL.elbow);
    shield.rotation.x = Math.PI / 2;
    mk(new THREE.BoxGeometry(0.05, 0.22, 0.05), toon(0xf2c14e), 0, -0.12, 0.08, pp.armL.elbow);
  } else if (kind === 'stilts') {
    // op stelten: lange houten stokken onder de voeten, het lijf gaat omhoog
    for (const L of [pp.legL, pp.legR]) {
      mk(new THREE.BoxGeometry(0.06, 0.95, 0.06), toon(0x9a7a58), 0, -0.85, 0.02, L.knee);
      mk(new THREE.BoxGeometry(0.14, 0.03, 0.18), toon(0x7a5a40), 0, -0.4, 0.03, L.knee);
    }
    pp.lift = 0.82;
    pp.hit.position.y += 0.8;
  } else if (kind === 'conesuit') {
    // wandelend reuzenhoorntje: wafelhoorn om het lijf
    const c = mk(new THREE.ConeGeometry(0.34, 0.95, 14), toon(0xe2a75e), 0, 0.2, 0, torso);
    c.rotation.x = Math.PI;
    for (let k = 0; k < 3; k++) {
      const r = mk(new THREE.TorusGeometry(0.3 - k * 0.09, 0.012, 4, 16), toon(0xb97c3a), 0, 0.5 - k * 0.22, 0, torso);
      r.rotation.x = Math.PI / 2;
    }
  } else if (kind === 'handbag' || kind === 'briefcase') {
    const bag = new THREE.Group();
    bag.position.set(0, -0.3, 0);
    pp.armL.elbow.add(bag);
    if (kind === 'handbag') mk(new THREE.BoxGeometry(0.16, 0.12, 0.07), toon(o.bagColor ?? 0x6b4a36), 0, -0.07, 0, bag);
    else mk(new THREE.BoxGeometry(0.26, 0.18, 0.07), toon(0x3a2e28), 0, -0.1, 0, bag);
  }
}

// rustig grappige outfits: zo'n 1 op de 5 gasten draagt er een
const FUN_OUTFITS = [
  { name: 'toerist', pattern: 'floral', top: 0x6f8fa6, pattern2: 0xe9b4a8, bottom: 0xb9ac93, shorts: true, hat: 'bucket', hatColor: 0xd8c7a8, extras: ['camera', 'sunglasses', 'backpack'] },
  { name: 'zakenman', top: 0x2f3e55, sleeveLong: true, bottom: 0x2f3e55, shoes: 0x2e2a28, hairStyle: 'side', extras: ['tie', 'glasses', 'briefcase'], skirt: false },
  { name: 'jogger', top: 0xb8c96a, bottom: 0x2e2e33, shorts: true, shoes: 0xe9e2d6, extras: ['headband'], bandColor: 0xc4705a, skirt: false },
  { name: 'kunstenaar', pattern: 'stripes', top: 0xf3ece0, pattern2: 0x2f3e55, bottom: 0x2e2e33, hat: 'beret', extras: ['mustache', 'scarf'], scarfColor: 0xb8433a, skirt: false },
  { name: 'oma', top: 0x9b8aa8, sleeveLong: true, bottom: 0x6c7a8c, hair: 0xc9c6c0, hairStyle: 'bun', extras: ['glasses', 'handbag'], bagColor: 0x8b2c3a },
  { name: 'punk', top: 0x2e2e33, bottom: 0x2e2e33, hair: 0xc4708a, hairStyle: 'mohawk', extras: ['sunglasses'], skirt: false },
  { name: 'wielrenner', pattern: 'stripes', top: 0xc99a42, pattern2: 0x2f3e55, bottom: 0x2e2e33, shorts: true, hat: 'helmet', hatColor: 0xe9e2d6, extras: ['sunglasses'], skirt: false },
  { name: 'regenjas', top: 0xe3b93f, sleeveLong: true, bottom: 0x3d4452, hat: 'bucket', hatColor: 0xe3b93f, shoes: 0x2f3e55 },
  { name: 'hipster', pattern: 'check', top: 0xb8433a, pattern2: 0x2e2e33, sleeveLong: true, bottom: 0x3d4452, hat: 'beanie', hatColor: 0x5d6b52, extras: ['beard', 'glasses'], skirt: false },
  { name: 'goochelaar', top: 0x2e2e33, sleeveLong: true, bottom: 0x2e2e33, hat: 'tophat', extras: ['bowtie', 'mustache'], tieColor: 0x8b2c3a, skirt: false },
  { name: 'surfer', pattern: 'floral', top: 0xc4705a, pattern2: 0xf3ece0, bottom: 0x6f8fa6, shorts: true, hair: 0xd9c7a3, hairStyle: 'long', extras: ['sunglasses'], skirt: false },
  { name: 'matroos', pattern: 'stripes', top: 0xf3ece0, pattern2: 0x2f3e55, bottom: 0x2f3e55, hat: 'sailor', extras: ['scarf'], scarfColor: 0x2f3e55, skirt: false },
];

// Heel zeldzame, over-de-top gasten (wholesome): ze krijgen een eigen melding en een plek in het verzamelboek
export const WEIRD_LOOKS = {
  duiker: { top: 0x23303f, sleeveLong: true, bottom: 0x23303f, shoes: 0x23303f, skirt: false, hairStyle: 'short', extras: ['divemask', 'flippers'] },
  ridder: { top: 0x8c9298, sleeveLong: true, bottom: 0x6c7278, shoes: 0x4a4e52, skirt: false, hat: 'knight', extras: ['armor'] },
  steltloper: { pattern: 'stripes', top: 0xe9a6a0, pattern2: 0xfaf6ee, sleeveLong: true, bottom: 0x2f3e55, skirt: false, hat: 'tophat', extras: ['stilts', 'bowtie'], tieColor: 0xc0392b },
  koe: { pattern: 'dots', top: 0xfaf6ee, pattern2: 0x2a2422, sleeveLong: true, bottom: 0xfaf6ee, shoes: 0x2a2422, skirt: false, hat: 'cowhood' },
  hoorntje: { top: 0xe2a75e, sleeveLong: true, bottom: 0xb97c3a, shoes: 0x6b4a36, skirt: false, hat: 'scoop', extras: ['conesuit'] },
};
export const makeWeird = (id) => new Person({ ...WEIRD_LOOKS[id], extras: [...(WEIRD_LOOKS[id].extras ?? [])] });

const FUN_TEST = typeof location !== 'undefined' && new URLSearchParams(location.search).has('fun');
export function makeCustomer(funChance = FUN_TEST ? 1 : 0.2) {
  if (Math.random() < funChance) {
    const f = FUN_OUTFITS[Math.floor(Math.random() * FUN_OUTFITS.length)];
    return new Person({ ...f, extras: [...(f.extras ?? [])] });
  }
  return new Person({});
}

/** Kind (kleiner) voor speciale momenten (staat uit). */
export function makeKid() {
  return new Person({ scale: 0.8 });
}

export function makeOwner(hat = 'chef', hatColor, avatar = null) {
  const look = avatar ? avatarOpts(avatar) : { top: 0xf4efe6, sleeveLong: true, bottom: 0x2e2e33, skirt: false, hairStyle: 'short' };
  // eigen hoofddeksel uit het startscherm gaat voor
  if (avatar?.hat) {
    hat = avatar.hat === 'none' ? undefined : avatar.hat;
    hatColor = avatar.hatColor ?? hatColor;
  }
  return new Person({ hat, hatColor, apron: 0x3a2e28, ...look, scale: 1.2 });
}
/** Eigen poppetje (uit het startscherm/Stijl) omzetten naar Person-opties. */
export function avatarOpts(a) {
  return {
    skin: a.skin,
    hair: a.hair,
    hairStyle: a.hairStyle,
    figure: a.figure,
    top: a.top,
    bottom: a.bottom,
    skirt: !!a.skirt,
    sleeveLong: !!a.sleeveLong,
    pattern: a.pattern || undefined,
    pattern2: a.pattern ? 0xf3ece0 : undefined,
    extras: a.extra ? [a.extra] : [],
    shoes: 0x2e2a28,
  };
}
export const AVATAR_OPTIONS = { SKIN, HAIR, TOPS, BOTTOMS };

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
