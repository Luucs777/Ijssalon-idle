// Poppetjes in code: klanten, medewerkers en de eigenaar. Simpele lopen-, schep- en zit-animaties.
import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { PAL, toon, toonify } from './materials.js';
import { ASSETS } from './assets.js';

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

/**
 * Poppetje op basis van Kenney Mini Characters (CC0), met dezelfde API als voorheen:
 * root, body, hand, hit, setPath(), hold(), drop(), face(), update(), pose, carrying, walking.
 */
// hoe ver we de mini-poppetjes "volwassener" maken
const qp = new URLSearchParams(typeof location !== 'undefined' ? location.search : '');
const LEG = qp.has('chibi') ? 1 : 1.45;
export const PROPORTIONS = {
  leg: new THREE.Vector3(1, LEG, 1),
  torso: new THREE.Vector3(qp.has('chibi') ? 1 : 0.94, qp.has('chibi') ? 1 : 1.18, 1),
  head: qp.has('chibi') ? 1 : 0.72,
  lift: 0.17625 * (LEG - 1),
};

export class Person {
  constructor(opts = {}) {
    const o = { model: pick(CUSTOMER_MODELS), scale: 0.94 + Math.random() * 0.1, ...opts };
    this.opts = o;
    const root = (this.root = new THREE.Group());
    const body = (this.body = new THREE.Group());
    root.add(body);

    const src = ASSETS.chars[o.model];
    const model = (this.model = cloneSkinned(src.scene));
    toonify(model);
    // zelfde hoogte als de rest van de wereld (~1,55 m)
    const box = new THREE.Box3().setFromObject(model);
    const h = box.max.y - box.min.y || 1;
    model.scale.setScalar((1.62 / h) * o.scale * (qp.has('chibi') ? 1 : 0.86));
    body.add(model);

    this.bones = {};
    model.traverse((n) => {
      if (n.isBone) this.bones[n.name] = n;
    });

    this.rest = Object.values(this.bones).map((bn) => [bn, bn.position.clone(), bn.scale.clone()]);

    // animaties
    this.mixer = new THREE.AnimationMixer(model);
    this.actions = {};
    for (const clip of src.animations) this.actions[clip.name] = this.mixer.clipAction(clip);
    for (const k of ['sit', 'pick-up', 'emote-yes', 'interact-right']) {
      const a = this.actions[k];
      if (a && k === 'sit') (a.clampWhenFinished = true), a.setLoop(THREE.LoopOnce, 1);
    }
    this.armPose = {
      both: armPoseFrom(src.animations, 'holding-both'),
      right: armPoseFrom(src.animations, 'holding-right'),
    };
    this.current = null;
    this.play('idle', 0);

    // hand: aan het uiteinde van de rechterarm
    this.hand = new THREE.Group();
    const armR = this.bones['arm-right'];
    if (armR) {
      armR.add(this.hand);
      const inv = 1 / model.scale.x;
      this.hand.position.set(0, -0.38 * inv, 0.12 * inv);
      this.hand.scale.setScalar(inv);
    } else body.add(this.hand);

    // extra's op het hoofd (koksmuts, pet, kroon...)
    this.addHat = (kind, color) => {
      const head = this.bones.head;
      if (!head) return;
      if (this.hatObj) head.remove(this.hatObj);
      const inv = 1 / model.scale.x;
      const hat = makeHat(kind, color);
      hat.scale.setScalar(inv);
      hat.position.set(0, 0.62 * inv, 0);
      head.add(hat);
      this.hatObj = hat;
    };
    if (o.hat) this.addHat(o.hat, o.hatColor);

    // tikvlak (onzichtbaar, groter dan het poppetje)
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    hitMat.userData.outlineParameters = { visible: false };
    this.hit = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 2.0, 8), hitMat);
    this.hit.position.y = 0.95;
    root.add(this.hit);

    this.t = Math.random() * 10;
    this.speed = 1.7;
    this.path = [];
    this.onArrive = null;
    this.pose = 'idle';
    this.holding = null;
    this.carrying = false;
    this.lookAt = null;
    this.walking = false;
  }

  play(name, fade = 0.18) {
    const a = this.actions[name] ?? this.actions.idle;
    if (!a || this.current === a) return;
    a.reset();
    a.setEffectiveWeight(1);
    a.play();
    if (this.current && fade > 0) this.current.crossFadeTo(a, fade, false);
    else if (this.current) this.current.stop();
    this.current = a;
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

  /** Volwassener verhoudingen: kleiner hoofd, langere benen en romp (na elke animatiestap). */
  adultify() {
    const P = PROPORTIONS;
    const b = this.bones;
    if (!b.root) return;
    b.root.position.y += P.lift;
    b['leg-left']?.scale.multiply(P.leg);
    b['leg-right']?.scale.multiply(P.leg);
    b.torso?.scale.multiply(P.torso);
    // het hoofd erft de rek van de romp: dat compenseren
    if (b.head) b.head.scale.set(b.head.scale.x * P.head, (b.head.scale.y * P.head) / P.torso.y, b.head.scale.z * P.head);
  }

  animate(dt) {
    // kies de animatie
    let clip = 'idle';
    if (this.walking) clip = this.speed > 3.3 ? 'sprint' : 'walk';
    else if (this.pose === 'scoop') clip = 'interact-right';
    else if (this.pose === 'sit') clip = 'sit';
    else if (this.pose === 'cheer') clip = 'emote-yes';
    else if (this.pose === 'hand') clip = 'pick-up';
    this.play(clip);
    if (this.current) this.current.timeScale = this.walking ? Math.max(0.8, this.speed / 2.2) : 1;
    // ruststand terugzetten: niet elke animatie zet schaal/positie van elk bot
    if (this.rest) for (const [bone, pos, scale] of this.rest) bone.position.copy(pos), bone.scale.copy(scale);
    this.mixer.update(dt);
    this.adultify();

    // armen overschrijven als hij iets draagt (lopen + dragen tegelijk)
    const pose = this.carrying && this.pose !== 'scoop' ? this.armPose.both : this.holding && this.pose !== 'hand' && this.pose !== 'scoop' ? this.armPose.right : null;
    if (pose) {
      if (pose.left && this.carrying) this.bones['arm-left']?.quaternion.copy(pose.left);
      if (pose.right) this.bones['arm-right']?.quaternion.copy(pose.right);
    }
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

const CUSTOMER_MODELS = ['mini_female_a', 'mini_female_c', 'mini_female_d', 'mini_female_e', 'mini_female_f', 'mini_male_a', 'mini_male_c', 'mini_male_d', 'mini_male_e'];

/** Armstand (quaternions) uit de eerste keyframe van een clip. */
function armPoseFrom(clips, name) {
  const clip = clips.find((c) => c.name === name);
  if (!clip) return {};
  const get = (bone) => {
    const tr = clip.tracks.find((t) => t.name === bone + '.quaternion');
    return tr ? new THREE.Quaternion().fromArray(tr.values, 0) : null;
  };
  return { left: get('arm-left'), right: get('arm-right') };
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

/** Kind (kleiner) voor speciale momenten. */
export function makeKid() {
  return new Person({ scale: 0.68 });
}

export function makeOwner(hat = 'chef', hatColor) {
  return new Person({ model: 'mini_male_b', hat, hatColor, scale: 1.06 });
}

const WORKER_MODELS = ['mini_female_b', 'mini_male_f', 'mini_female_e', 'mini_male_a'];
export function makeWorker(i, color) {
  return new Person({ model: WORKER_MODELS[i % WORKER_MODELS.length], hat: 'cap', hatColor: color ?? (i % 2 ? PAL.mint : PAL.aardbei), scale: 1 });
}
