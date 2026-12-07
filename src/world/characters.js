// Poppetjes in code: klanten, medewerkers en de eigenaar. Simpele lopen-, schep- en zit-animaties.
import * as THREE from 'three';
import { PAL, toon } from './materials.js';
import { rbox } from './builders.js';

const SKIN = [0xf7d2b6, 0xebb894, 0xd09a70, 0x9c6644, 0x6e4630, 0xfbe0c8];
const HAIR = [0x5b3a29, 0x2e2019, 0xe2b65b, 0xb5552e, 0x1f1a18, 0xf2d388, 0x8a5a3c];
const SHIRT = [0x7ec8e3, 0xffc857, 0x8ee3d0, 0xb39ddb, 0xf4a261, 0x90be6d, 0xff9aa2, 0x6c8ebf, 0xf6bd60];
const PANTS = [0x3d405b, 0x5b3a29, 0x6d6875, 0x4a6fa5, 0x2f4858, 0x84a59d];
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

export class Person {
  constructor(opts = {}) {
    const o = {
      skin: pick(SKIN),
      hair: pick(HAIR),
      shirt: pick(SHIRT),
      pants: pick(PANTS),
      hairStyle: pick(['short', 'short', 'long', 'bun', 'none']),
      apron: null,
      hat: null,
      scale: 0.92 + Math.random() * 0.12,
      ...opts,
    };
    this.opts = o;
    const root = (this.root = new THREE.Group());
    const body = (this.body = new THREE.Group());
    root.add(body);

    // benen
    const legGeo = new THREE.CapsuleGeometry(0.1, 0.36, 4, 8);
    const shoeGeo = new THREE.SphereGeometry(0.11, 10, 6);
    const mkLeg = (x) => {
      const leg = new THREE.Group();
      leg.position.set(x, 0.62, 0);
      leg.add(part(legGeo, o.pants, 0, -0.3, 0));
      const shoe = part(shoeGeo, 0x3a2a22, 0, -0.58, 0.04);
      shoe.scale.set(1, 0.6, 1.35);
      leg.add(shoe);
      body.add(leg);
      return leg;
    };
    this.legL = mkLeg(-0.12);
    this.legR = mkLeg(0.12);

    // romp
    const torso = part(new THREE.CapsuleGeometry(0.27, 0.36, 4, 12), o.shirt, 0, 0.98, 0);
    torso.scale.set(1, 1, 0.82);
    body.add(torso);
    if (o.apron) {
      body.add(part(rbox(0.44, 0.62, 0.06, 0.04, 2), o.apron, 0, 0.84, 0.215));
      const strap = part(rbox(0.5, 0.06, 0.46, 0.02, 2), o.apron, 0, 0.95, 0);
      body.add(strap);
    }

    // hoofd
    const head = (this.head = new THREE.Group());
    head.position.set(0, 1.56, 0);
    body.add(head);
    head.add(part(new THREE.SphereGeometry(0.26, 18, 14), o.skin, 0, 0, 0));
    const eyeGeo = new THREE.SphereGeometry(0.034, 8, 6);
    for (const sx of [-1, 1]) {
      const eye = part(eyeGeo, 0x2b1b14, sx * 0.09, 0.02, 0.235, { outline: false });
      eye.scale.set(1, 1.3, 0.6);
      eye.castShadow = false;
      head.add(eye);
      const cheek = part(new THREE.SphereGeometry(0.045, 8, 6), 0xff9eb5, sx * 0.15, -0.06, 0.2, { outline: false });
      cheek.scale.set(1, 0.6, 0.4);
      cheek.castShadow = false;
      head.add(cheek);
    }
    if (o.hairStyle !== 'none' || !o.hat) {
      const hair = part(new THREE.SphereGeometry(0.275, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), o.hair, 0, 0.02, -0.02);
      hair.rotation.x = -0.25;
      head.add(hair);
      if (o.hairStyle === 'long') {
        const back = part(new THREE.CapsuleGeometry(0.2, 0.22, 4, 10), o.hair, 0, -0.16, -0.12);
        back.scale.set(1.2, 1, 0.7);
        head.add(back);
      } else if (o.hairStyle === 'bun') {
        head.add(part(new THREE.SphereGeometry(0.12, 12, 8), o.hair, 0, 0.27, -0.12));
      }
    }
    if (o.hat === 'chef') {
      head.add(part(new THREE.CylinderGeometry(0.22, 0.2, 0.22, 16), PAL.white, 0, 0.27, 0));
      head.add(part(new THREE.SphereGeometry(0.25, 16, 10), PAL.white, 0, 0.45, 0));
    } else if (o.hat === 'cap') {
      head.add(part(new THREE.SphereGeometry(0.28, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), o.hatColor ?? PAL.aardbei, 0, 0.04, 0));
      const brim = part(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 14, 1, false, -Math.PI / 2, Math.PI), o.hatColor ?? PAL.aardbei, 0, 0.06, 0.2);
      head.add(brim);
    }

    // armen
    const armGeo = new THREE.CapsuleGeometry(0.075, 0.32, 4, 8);
    const handGeo = new THREE.SphereGeometry(0.08, 10, 8);
    const mkArm = (x) => {
      const arm = new THREE.Group();
      arm.position.set(x, 1.22, 0);
      arm.add(part(armGeo, o.shirt, 0, -0.2, 0));
      arm.add(part(handGeo, o.skin, 0, -0.42, 0));
      body.add(arm);
      return arm;
    };
    this.armL = mkArm(-0.34);
    this.armR = mkArm(0.34);
    this.hand = new THREE.Group();
    this.hand.position.set(0, -0.46, 0.06);
    this.armR.add(this.hand);

    root.scale.setScalar(o.scale);

    // tikvlak (onzichtbaar, groter dan het poppetje)
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    hitMat.userData.outlineParameters = { visible: false };
    this.hit = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 2.1, 8), hitMat);
    this.hit.position.y = 1.0;
    root.add(this.hit);

    this.t = Math.random() * 10;
    this.speed = 1.7;
    this.path = [];
    this.onArrive = null;
    this.pose = 'idle'; // idle | scoop | sit | hand
    this.holding = null;
    this.lookAt = null;
    this.walking = false;
  }

  setPath(points, onArrive) {
    this.path = points.map((p) => p.clone());
    this.onArrive = onArrive ?? null;
  }

  hold(obj) {
    this.drop();
    this.holding = obj;
    obj.position.set(0, 0.02, 0.05);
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
      // bestuurd door de speler: positie wordt van buitenaf gezet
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

  animate() {
    const t = this.t;
    const b = this.body;
    let legL = 0,
      legR = 0,
      armL = 0,
      armR = 0,
      bodyY = 0,
      lean = 0;

    if (this.walking) {
      const w = Math.sin(t * 9 * (this.speed / 1.8));
      legL = w * 0.65;
      legR = -w * 0.65;
      armL = -w * 0.55;
      armR = w * 0.55;
      bodyY = Math.abs(Math.cos(t * 9 * (this.speed / 1.8))) * 0.06;
    } else if (this.pose === 'scoop') {
      armR = -1.25 + Math.sin(t * 13) * 0.45;
      armL = -0.5;
      lean = 0.22;
      bodyY = Math.abs(Math.sin(t * 6.5)) * 0.03;
    } else if (this.pose === 'sit') {
      legL = legR = -1.45;
      bodyY = -0.17;
      armL = -0.3;
    } else if (this.pose === 'hand') {
      armR = -1.35;
      lean = 0.12;
    } else if (this.pose === 'cheer') {
      armL = armR = -2.6 + Math.sin(t * 14) * 0.25;
      bodyY = Math.abs(Math.sin(t * 8)) * 0.15;
    } else {
      const br = Math.sin(t * 2.2);
      bodyY = br * 0.012;
      armL = br * 0.05;
      armR = -br * 0.05;
    }
    if (this.carrying && this.pose !== 'scoop') {
      // stapel hoorntjes vasthouden met twee handen
      armL = armR = -1.3 + Math.sin(t * 9) * (this.walking ? 0.06 : 0.02);
    }
    if (this.holding && this.pose !== 'hand') {
      armR = this.pose === 'sit' ? -1.1 + Math.sin(t * 1.6) * 0.15 : -0.95;
      this.holding.rotation.x = -armR; // hoorntje rechtop houden
    } else if (this.holding) {
      this.holding.rotation.x = -armR;
    }
    this.legL.rotation.x = legL;
    this.legR.rotation.x = legR;
    this.armL.rotation.x = armL;
    this.armR.rotation.x = armR;
    b.position.y = bodyY;
    b.rotation.x = lean;
  }
}

export function makeCustomer() {
  return new Person({});
}

export function makeOwner() {
  return new Person({
    skin: 0xf3c9a8,
    hair: 0x5b3a29,
    shirt: PAL.mango,
    pants: PAL.choc,
    apron: PAL.aardbei,
    hat: 'chef',
    hairStyle: 'short',
    scale: 1.02,
  });
}

export function makeWorker(i) {
  return new Person({
    shirt: i % 2 ? PAL.mint : 0x9fd8f0,
    pants: 0x3d405b,
    apron: PAL.vanille,
    hat: 'cap',
    hatColor: PAL.aardbei,
    scale: 0.98,
  });
}
