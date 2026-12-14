// Rare momentjes op straat en het plein: duiven, straatmuzikant, hondenuitlater, jongleur op een eenwieler,
// een meeuw die ijsjes jat, iemand met een lange plank en een kat die een terrasstoel inpikt.
// Steeds één tegelijk. Tikken geeft een kleine fooi (soms sprinkels).
import * as THREE from 'three';
import gsap from 'gsap';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { CONFIG } from '../config.js';
import { bus } from '../bus.js';
import * as eco from '../game/economy.js';
import { t, money } from '../i18n.js';
import { ASSETS } from './assets.js';
import { toon, toonify } from './materials.js';
import { hitbox } from './builders.js';
import { Person, makeCustomer, makeCone } from './characters.js';
import { LAYOUT } from './layout.js';

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/* ---------------- vogels (in code) ---------------- */
function makeBird(kind = 'pigeon') {
  const gull = kind === 'gull';
  const g = new THREE.Group();
  const body = toon(gull ? 0xf4f1ea : 0x8f97a6);
  const wingC = toon(gull ? 0xaab2ba : 0x7b8494);
  const s = gull ? 1.5 : 1;
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.11 * s, 12, 8), body);
  torso.scale.set(0.85, 0.8, 1.3);
  torso.position.y = 0.13 * s;
  torso.castShadow = true;
  g.add(torso);
  const head = new THREE.Group();
  head.position.set(0, 0.24 * s, 0.11 * s);
  g.add(head);
  head.add(new THREE.Mesh(new THREE.SphereGeometry(0.06 * s, 10, 8), gull ? body : toon(0x6f8f88)));
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.018 * s, 0.07 * s, 6), toon(gull ? 0xe8b93c : 0xd9a441));
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, -0.005, 0.07 * s);
  head.add(beak);
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.011 * s, 6, 4), toon(0x1e1a18));
    eye.position.set(sx * 0.04 * s, 0.015 * s, 0.035 * s);
    head.add(eye);
  }
  const wings = [];
  for (const sx of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(sx * 0.07 * s, 0.17 * s, 0);
    const w = new THREE.Mesh(new THREE.SphereGeometry(0.1 * s, 10, 6), wingC);
    w.scale.set(1.1, 0.18, 0.75);
    w.position.x = sx * 0.07 * s;
    pivot.add(w);
    g.add(pivot);
    wings.push({ pivot, sx });
  }
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.08 * s, 0.015, 0.12 * s), wingC);
  tail.position.set(0, 0.13 * s, -0.16 * s);
  g.add(tail);
  for (const sx of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.06 * s, 4), toon(0xd27a6a));
    leg.position.set(sx * 0.03 * s, 0.03 * s, 0);
    g.add(leg);
  }
  g.userData = { head, wings };
  return g;
}
function flap(bird, time, flying) {
  for (const w of bird.userData.wings) w.pivot.rotation.z = flying ? w.sx * Math.sin(time * 28) * 0.9 : w.sx * 0.05;
}

/* ---------------- dieren uit de modellen (hond, kat) ---------------- */
function makeAnimal(id, len) {
  const src = ASSETS.props[id];
  if (!src) return null;
  const model = cloneSkinned(src.scene);
  toonify(model);
  const wrap = new THREE.Group();
  wrap.add(model);
  const mixer = new THREE.AnimationMixer(model);
  const find = (name) => src.animations.find((a) => a.name.split('|').pop() === name);
  const walk = find('Walk') && mixer.clipAction(find('Walk'));
  const idle = find('Idle') && mixer.clipAction(find('Idle'));
  (walk || idle)?.play();
  mixer.update(0);
  wrap.updateMatrixWorld(true);
  const size = new THREE.Box3().setFromObject(model, true).getSize(V(0, 0, 0));
  model.scale.multiplyScalar(len / Math.max(size.x, size.z, 1e-3));
  wrap.updateMatrixWorld(true);
  model.position.y -= new THREE.Box3().setFromObject(model, true).min.y;
  return { o: wrap, mixer, walk, idle };
}

export function createOddities({ scene, overlay, state, sim, fx, audio, hud, toScreen }) {
  const theme = CONFIG.loc?.theme;
  let time = 0;
  let next = rand(18, 30);
  let active = null; // { id, update(dt) -> klaar?, hits: [], tap(), cleanup() }
  const hitMeshes = new Set();
  sim.hooks.attractMult = () => (active?.id === 'musician' ? 1.25 : 1);

  function reward(pos, text) {
    const amt = Math.max(1, Math.round(Math.max(1.5 * CONFIG.mult * CONFIG.moneyScale * 2.5, (state.incomeRate || 0) * 6) * 100) / 100);
    eco.earn(state, amt, 'odd');
    eco.stat(state, 'oddities');
    fx.coins(pos.clone(), 5);
    fx.floatText(pos.clone().setY(pos.y + 0.6), text, '#F5EEE3', 0.45);
    fx.floatText(pos.clone().setY(pos.y + 1.1), '+' + money(amt), '#D6A548', 0.42);
    hud.flyCoins?.(toScreen(pos), 4);
    audio.play('coin');
    if (Math.random() < 0.3) {
      state.G.sprinkles = (state.G.sprinkles || 0) + 1;
      fx.floatText(pos.clone().setY(pos.y + 1.6), t('odd.sprinkle'), '#CF7A62', 0.38);
    }
  }
  function addHit(obj, w, h, d, y = h / 2) {
    const hb = hitbox(w, h, d, { type: 'odd' });
    hb.position.y = y;
    obj.add(hb);
    hitMeshes.add(hb);
    return hb;
  }
  function remove(o) {
    o.traverse((c) => hitMeshes.delete(c));
    o.parent?.remove(o);
  }

  /* ================= 1. duiven ================= */
  function pigeons() {
    const spot = V(rand(-4, 4), 0, rand(6.2, 9.4));
    const birds = Array.from({ length: 6 }, () => {
      const b = makeBird('pigeon');
      const from = V(rand(-20, 20), rand(7, 10), rand(-6, 20));
      b.position.copy(from);
      scene.add(b);
      return { b, from, to: spot.clone().add(V(rand(-1.4, 1.4), 0, rand(-0.9, 0.9))), k: 0, peck: rand(0, 5), walkT: rand(1, 3), mode: 'in' };
    });
    const zone = new THREE.Group();
    zone.position.copy(spot);
    scene.add(zone);
    addHit(zone, 3.6, 1.0, 2.6);
    let life = 26,
      leaving = false;
    const leave = () => {
      if (leaving) return;
      leaving = true;
      for (const p of birds) (p.mode = 'out'), (p.from = p.b.position.clone()), (p.to = V(rand(-25, 25), rand(9, 13), rand(-10, 22))), (p.k = 0);
    };
    return {
      id: 'pigeons',
      tap() {
        if (leaving) return;
        reward(spot.clone().setY(0.6), t('odd.pigeons'));
        audio.play('pop');
        leave();
      },
      update(dt) {
        life -= dt;
        if (life <= 0) leave();
        let done = true;
        for (const p of birds) {
          if (p.mode === 'in' || p.mode === 'out') {
            p.k = Math.min(1, p.k + dt / (p.mode === 'in' ? 2.2 : 1.8));
            const e = p.mode === 'in' ? 1 - Math.pow(1 - p.k, 2) : p.k * p.k;
            p.b.position.lerpVectors(p.from, p.to, e);
            p.b.position.y += Math.sin(e * Math.PI) * (p.mode === 'in' ? 1.2 : 0.5);
            const d = p.to.clone().sub(p.from);
            p.b.rotation.y = Math.atan2(d.x, d.z);
            flap(p.b, time + p.peck, true);
            if (p.k >= 1 && p.mode === 'in') p.mode = 'ground';
            if (p.mode === 'out' && p.k < 1) done = false;
            if (p.mode === 'in') done = false;
          } else {
            done = false;
            flap(p.b, time, false);
            // pikken en kleine stapjes
            p.b.userData.head.rotation.x = Math.max(0, Math.sin(time * 6 + p.peck)) * 0.9;
            p.walkT -= dt;
            if (p.walkT <= 0) {
              p.walkT = rand(1, 3);
              const tgt = spot.clone().add(V(rand(-1.5, 1.5), 0, rand(-1, 1)));
              const d = tgt.clone().sub(p.b.position);
              p.b.rotation.y = Math.atan2(d.x, d.z);
              gsap.to(p.b.position, { x: tgt.x, z: tgt.z, duration: 0.8, ease: 'none' });
            }
          }
        }
        if (leaving && done) return true;
        return false;
      },
      cleanup() {
        birds.forEach((p) => remove(p.b));
        remove(zone);
      },
    };
  }

  /* ================= 2. straatmuzikant ================= */
  function musician() {
    const p = new Person({ hat: 'beret', top: 0x5d6b52, bottom: 0x2e2e33, extras: ['mustache', 'scarf'], hairStyle: 'short' });
    const side = Math.random() < 0.5 ? -1 : 1;
    const spot = V(side * 7.6, 0, 10.4);
    p.root.position.set(side * 16, 0, 12.3);
    scene.add(p.root);
    // accordeon tussen de handen
    const acc = new THREE.Group();
    acc.position.set(0, 0.32, 0.2);
    p.torso.add(acc);
    const bell = [];
    for (let i = 0; i < 5; i++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.2), toon(i % 2 ? 0x8b2c3a : 0xf3ece0));
      m.position.x = -0.12 + i * 0.06;
      acc.add(m);
      bell.push(m);
    }
    addHit(p.root, 1.2, 2.0, 1.2);
    let phase = 'in',
      life = 32,
      noteT = 0,
      tipped = false;
    p.setPath([V(side * 7.6, 0, 12.3), spot], () => {
      phase = 'play';
      p.lookAt = V(0, 0, 4);
      hud.toast(t('odd.musician'));
    });
    return {
      id: 'musician',
      tap() {
        if (tipped || phase !== 'play') return;
        tipped = true;
        p.pose = 'cheer';
        setTimeout(() => (p.pose = 'idle'), 1200);
        reward(spot.clone().setY(1.6), t('odd.bravo'));
      },
      update(dt) {
        p.update(dt);
        if (phase === 'play') {
          life -= dt;
          acc.scale.x = 1 + Math.sin(time * 3) * 0.25;
          p.armL.sh.rotation.x = -0.9;
          p.armR.sh.rotation.x = -0.9;
          p.armL.sh.rotation.z = 0.25 + Math.sin(time * 3) * 0.15;
          p.armR.sh.rotation.z = -0.25 - Math.sin(time * 3) * 0.15;
          p.torso.rotation.z = Math.sin(time * 1.5) * 0.06;
          noteT -= dt;
          if (noteT <= 0) {
            noteT = rand(0.5, 0.9);
            fx.floatText(spot.clone().add(V(rand(-0.4, 0.4), 2.0, 0)), pick(['♪', '♫']), '#3A2E28', 0.4);
          }
          if (life <= 0) {
            phase = 'out';
            p.torso.rotation.z = 0;
            p.setPath([V(side * 7.6, 0, 12.3), V(side * 22, 0, 12.3)], () => (phase = 'done'));
          }
        }
        return phase === 'done';
      },
      cleanup: () => remove(p.root),
    };
  }

  /* ================= 3. hondenuitlater ================= */
  function dogWalker() {
    const dir = Math.random() < 0.5 ? 1 : -1;
    const z = 12.25;
    const p = makeCustomer(0);
    p.speed = 1.1;
    p.root.position.set(-dir * 18, 0, z);
    scene.add(p.root);
    const dogs = ['shiba', 'pug', 'shiba']
      .map((id, i) => {
        const a = makeAnimal(id, i === 1 ? 0.55 : 0.75);
        if (!a) return null;
        a.o.position.set(-dir * (18 + 1 + i * 0.6), 0, z + (i - 1) * 0.5);
        scene.add(a.o);
        addHit(a.o, 0.9, 0.8, 0.9);
        return a;
      })
      .filter(Boolean);
    const leashMat = new THREE.LineBasicMaterial({ color: 0x3a2e28 });
    const leashes = dogs.map(() => {
      const geo = new THREE.BufferGeometry().setFromPoints([V(0, 0, 0), V(0, 0, 0)]);
      const l = new THREE.Line(geo, leashMat);
      scene.add(l);
      return l;
    });
    addHit(p.root, 1, 2, 1);
    let done = false,
      tapped = false,
      sniff = rand(-3, 3),
      sniffT = 0;
    p.setPath([V(dir * 22, 0, z)], () => (done = true));
    return {
      id: 'dogs',
      tap() {
        if (tapped) return;
        tapped = true;
        reward(p.root.position.clone().setY(1.2), t('odd.woof'));
        audio.play('giggle');
      },
      update(dt) {
        // halverwege: de pug wil even snuffelen (baasje staat stil)
        const x = p.root.position.x;
        if (sniff !== null && (x - sniff) * dir >= 0) {
          sniff = null;
          sniffT = 2.2;
          p.speed = 0;
        }
        if (sniffT > 0) {
          sniffT -= dt;
          if (sniffT <= 0) p.speed = 1.1;
        }
        p.update(dt);
        const hand = V(0, 0, 0);
        p.hand.getWorldPosition(hand);
        dogs.forEach((d, i) => {
          d.mixer.update(dt);
          const target = p.root.position.clone().add(V(-dir * (1.0 + i * 0.55), 0, (i - 1) * 0.55));
          const dd = target.clone().sub(d.o.position);
          dd.y = 0;
          const len = dd.length();
          if (len > 0.05) {
            d.o.position.addScaledVector(dd.normalize(), Math.min(len, dt * (1.3 + len)));
            d.o.rotation.y = Math.atan2(dd.x, dd.z);
          }
          const pos = leashes[i].geometry.attributes.position;
          pos.setXYZ(0, hand.x, hand.y, hand.z);
          pos.setXYZ(1, d.o.position.x, 0.35, d.o.position.z);
          pos.needsUpdate = true;
        });
        return done;
      },
      cleanup() {
        remove(p.root);
        dogs.forEach((d) => remove(d.o));
        leashes.forEach((l) => remove(l));
      },
    };
  }

  /* ================= 4. jongleur op een eenwieler ================= */
  function juggler() {
    const dir = Math.random() < 0.5 ? 1 : -1;
    const g = new THREE.Group();
    g.position.set(-dir * 12, 0, rand(7.2, 8.6));
    g.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    scene.add(g);
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.05, 8, 20), toon(0x2e2e33));
    wheel.position.y = 0.33;
    wheel.rotation.y = Math.PI / 2;
    g.add(wheel);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.55, 6), toon(0x8c8a86));
    post.position.y = 0.62;
    g.add(post);
    const p = new Person({ top: 0xc4705a, pattern: 'stripes', pattern2: 0xf3ece0, bottom: 0x2e2e33, hairStyle: 'curly', hat: 'tophat' });
    p.manual = true;
    p.manualMoving = true;
    p.root.position.y = 0.4;
    g.add(p.root);
    const balls = [0xc4705a, 0x7f9f8c, 0xd6a548].map((c) => {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), toon(c));
      scene.add(b);
      return b;
    });
    addHit(g, 1.2, 2.6, 1.2);
    let dropped = false,
      done = false;
    return {
      id: 'juggler',
      tap() {
        if (dropped) return;
        dropped = true;
        balls.forEach((b, i) => gsap.to(b.position, { y: 0.07, x: b.position.x + (i - 1) * 0.6, duration: 0.6, ease: 'bounce.out' }));
        fx.floatText(g.position.clone().setY(2.6), t('odd.oops'), '#F5EEE3', 0.45);
        reward(g.position.clone().setY(1.6), t('odd.juggler'));
      },
      update(dt) {
        g.position.x += dir * dt * 1.6;
        g.position.y = Math.abs(Math.sin(time * 5)) * 0.03;
        wheel.rotation.x += dt * dir * 6;
        p.update(dt);
        p.armL.sh.rotation.x = p.armR.sh.rotation.x = -1.0;
        if (!dropped) {
          const top = V(0, 0, 0);
          p.head.getWorldPosition(top);
          balls.forEach((b, i) => {
            const ph = time * 3.4 + (i * Math.PI * 2) / 3;
            b.position.set(top.x + Math.cos(ph) * 0.32, top.y + 0.25 + Math.abs(Math.sin(ph)) * 0.55, top.z);
          });
        }
        if (Math.abs(g.position.x) > 13) done = true;
        return done;
      },
      cleanup() {
        remove(g);
        balls.forEach((b) => remove(b));
      },
    };
  }

  /* ================= 5. meeuw die een ijsje jat ================= */
  function gull() {
    const victim = sim.customers.find((c) => c.state === 'leaving' && c.p.holding && !c.seat);
    if (!victim) return null;
    const b = makeBird('gull');
    const start = V(victim.p.root.position.x + rand(-8, 8), 9, victim.p.root.position.z - 6);
    b.position.copy(start);
    scene.add(b);
    addHit(b, 1.6, 1.0, 1.6, 0.2);
    let phase = 'dive',
      k = 0,
      shooed = false,
      away = null;
    hud.toast(t('odd.gullComing'));
    return {
      id: 'gull',
      tap() {
        if (phase !== 'dive' || shooed) return;
        shooed = true;
        phase = 'away';
        k = 0;
        start.copy(b.position);
        away = V(b.position.x + rand(-10, 10), 12, b.position.z - 12);
        reward(b.position.clone(), t('odd.shoo'));
      },
      update(dt) {
        flap(b, time, true);
        if (phase === 'dive') {
          const target = victim.p.root.position.clone().setY(1.6);
          k = Math.min(1, k + dt / 2.4);
          b.position.lerpVectors(start, target, k * k);
          b.lookAt(target.x, b.position.y, target.z);
          if (k >= 1 || victim.state !== 'leaving') {
            if (victim.p.holding) {
              const cone = victim.p.drop();
              b.add(cone);
              cone.position.set(0, 0, 0.2);
              fx.floatText(victim.p.root.position.clone().setY(2.4), t('odd.hey'), '#F5EEE3', 0.45);
              audio.play('nope');
            }
            phase = 'away';
            k = 0;
            start.copy(b.position);
            away = V(b.position.x + rand(-10, 10), 12, b.position.z - 14);
          }
        } else if (phase === 'away') {
          k = Math.min(1, k + dt / 2.2);
          b.position.lerpVectors(start, away, k);
          b.lookAt(away.x, b.position.y, away.z);
          if (k >= 1) return true;
        }
        return false;
      },
      cleanup: () => remove(b),
    };
  }

  /* ================= 6. iemand met een lange plank ================= */
  function plank() {
    const dir = Math.random() < 0.5 ? 1 : -1;
    const p = makeCustomer(0);
    p.speed = 1.2;
    p.root.position.set(-dir * 12, 0, 8.6);
    scene.add(p.root);
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 3.2), toon(0xb08a5c));
    board.position.set(0.22, 0.62, 0.2);
    board.castShadow = true;
    p.torso.add(board);
    addHit(p.root, 1.2, 2, 1.2);
    let phase = 'in',
      spinT = 0,
      tapped = false,
      baseRot = 0;
    p.setPath([V(0, 0, 8.6)], () => {
      phase = 'spin';
      spinT = 0;
      baseRot = p.root.rotation.y;
      fx.floatText(p.root.position.clone().setY(2.5), t('odd.pardon'), '#F5EEE3', 0.42);
    });
    return {
      id: 'plank',
      tap() {
        if (tapped) return;
        tapped = true;
        reward(p.root.position.clone().setY(1.4), t('odd.plank'));
      },
      update(dt) {
        p.carrying = false;
        p.update(dt);
        p.armR.sh.rotation.x = -2.4;
        p.armR.elbow.rotation.x = -0.8;
        if (phase === 'spin') {
          spinT += dt;
          // eerst de verkeerde kant op, dan terug en verder
          p.root.rotation.y = baseRot + Math.sin(Math.min(1, spinT / 2.4) * Math.PI * 1.5) * 1.6;
          if (spinT > 2.6) {
            phase = 'out';
            p.setPath([V(dir * 13, 0, 8.6)], () => (phase = 'done'));
          }
        }
        return phase === 'done';
      },
      cleanup: () => remove(p.root),
    };
  }

  /* ================= 7. kat op een terrasstoel ================= */
  function cat() {
    const seat = sim.seats?.find((se) => !se.who && eco.tableBuilt(state, se.ti) && !LAYOUT.tables[se.ti].inside);
    if (!seat) return null;
    const a = makeAnimal('cat', 0.6);
    if (!a) return null;
    a.idle && (a.walk?.stop(), a.idle.play());
    a.o.position.set(seat.p.x, 0.5, seat.p.z);
    a.o.rotation.y = Math.atan2(seat.table.x - seat.p.x, seat.table.z - seat.p.z);
    scene.add(a.o);
    gsap.from(a.o.position, { y: 1.6, duration: 0.5, ease: 'bounce.out' });
    seat.who = { cat: true };
    addHit(a.o, 0.9, 0.9, 0.9);
    let life = 40,
      zzT = 0,
      gone = false;
    const leave = () => {
      if (gone) return;
      gone = true;
      if (seat.who?.cat) seat.who = null;
      gsap.to(a.o.position, { y: 0, x: a.o.position.x + rand(-1, 1), z: a.o.position.z + 1.5, duration: 0.6, ease: 'power1.out' });
    };
    return {
      id: 'cat',
      tap() {
        if (gone) return;
        reward(a.o.position.clone().setY(1.0), t('odd.meow'));
        leave();
      },
      update(dt) {
        a.mixer.update(dt);
        life -= dt;
        zzT -= dt;
        if (!gone && zzT <= 0) {
          zzT = 1.6;
          fx.floatText(a.o.position.clone().setY(1.0), 'z', '#F5EEE3', 0.3);
        }
        if (life <= 0) leave();
        if (gone) {
          life -= dt;
          if (life < -2) return true;
        }
        return false;
      },
      cleanup: () => remove(a.o),
    };
  }

  const EVENTS = { pigeons, musician, dogs: dogWalker, juggler, gull, plank, cat };
  const allowed = () => {
    if (theme === 'moon') return ['juggler', 'plank'];
    const list = ['pigeons', 'musician', 'dogs', 'juggler', 'plank', 'cat', 'gull'];
    if (theme === 'beach') list.push('gull', 'gull');
    return list;
  };
  const force = new URLSearchParams(location.search).get('odd');

  return {
    hits: () => [...hitMeshes],
    tap() {
      active?.tap?.();
    },
    start(id) {
      if (active) return false;
      const ev = EVENTS[id]?.();
      if (ev) (active = ev), bus.emit('visitor', 'odd.' + id);
      return !!ev;
    },
    get active() {
      return active?.id ?? null;
    },
    update(dt) {
      time += dt;
      if (active) {
        if (active.update(dt)) {
          active.cleanup();
          active = null;
          next = rand(35, 70);
        }
        return;
      }
      next -= dt;
      if (next > 0) return;
      const id = force && EVENTS[force] ? force : pick(allowed());
      const ev = EVENTS[id]();
      if (ev) (active = ev), bus.emit('visitor', 'odd.' + id);
      else next = rand(5, 12);
    },
  };
}
