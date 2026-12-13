// Je eigen poppetje (de eigenaar): sturen met je duim, scheppen bij een vitrine, een stapel hoorntjes dragen,
// afleveren bij klanten en geld oppakken door erlangs te lopen. Laat je los, dan helpt hij na een paar seconden weer zelf.
import * as THREE from 'three';
import gsap from 'gsap';
import { CONFIG } from '../config.js';
import * as eco from '../game/economy.js';
import { LAYOUT, route, WALK_BOUNDS, OBSTACLE_BOXES, OBSTACLE_BOXES_EXTRA, OBSTACLE_CIRCLES } from './layout.js';
import { makeCone } from './characters.js';

export function createPlayer({ state, sim, fx, audio, hud, vitrines, cash, builds, toScreen }) {
  const owner = sim.owner;
  const p = owner.p;
  const P = CONFIG.player;

  /* ---- ring onder je eigen poppetje, zodat je jezelf altijd terugvindt ---- */
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x8ee3d0, transparent: true, opacity: 0.9, depthWrite: false });
  ringMat.userData.outlineParameters = { visible: false };
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.56, 32), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.04;
  void ring; // niet meer zichtbaar: de eigenaar loopt zelf, jij tikt

  /* ---- stapel hoorntjes ---- */
  const stack = []; // { flavor, mesh }
  const stackRoot = new THREE.Group();
  stackRoot.position.set(0, 1.08, 0.42);
  p.body.add(stackRoot);

  function layoutStack() {
    stack.forEach((s, i) => {
      if (s.mesh.parent !== stackRoot) stackRoot.add(s.mesh);
      s.mesh.position.set(0, i * 0.34, 0);
      s.mesh.rotation.set(0, 0, 0);
    });
    p.carrying = stack.length > 0;
  }
  function push(mesh, flavor) {
    if (!mesh) mesh = makeCone(eco.flavorDef(flavor).color);
    stack.push({ flavor, mesh });
    layoutStack();
    gsap.from(mesh.scale, { x: 0.2, y: 0.2, z: 0.2, duration: 0.3, ease: 'back.out(3)' });
  }
  function take(flavor) {
    const i = stack.findIndex((s) => s.flavor === flavor);
    if (i < 0) return null;
    const [s] = stack.splice(i, 1);
    stackRoot.remove(s.mesh);
    layoutStack();
    return s.mesh;
  }
  sim.setStack({ count: () => stack.length, has: (f) => stack.some((s) => s.flavor === f), take, push });

  /* ---- invoer ---- */
  let stick = null;
  let goal = null; // wandelroute na een tik op de grond of een bouwplek
  let lastInput = -99;
  let time = 0;
  let still = 0;
  let scoopProg = 0;
  let deliverCd = 0;
  const pos = p.root.position;
  const vel = new THREE.Vector3();

  function setStick(v) {
    stick = v;
    if (v) {
      goal = null;
      lastInput = time;
      sim.takeManual();
    }
  }
  function walkTo(target) {
    sim.takeManual();
    lastInput = time;
    const t = target.clone();
    t.y = 0;
    t.x = THREE.MathUtils.clamp(t.x, WALK_BOUNDS.x1, WALK_BOUNDS.x2);
    t.z = THREE.MathUtils.clamp(t.z, WALK_BOUNDS.z1, WALK_BOUNDS.z2);
    goal = route(pos, t);
  }

  /* ---- botsen ---- */
  const tableCircles = () =>
    LAYOUT.tables.filter((_, i) => eco.tableBuilt(state, i)).map((t) => [t.pos.x, t.pos.z, 1.05]);
  function collide() {
    const r = P.radius;
    for (let it = 0; it < 2; it++) {
      for (const [x1, x2, z1, z2] of [...OBSTACLE_BOXES, ...OBSTACLE_BOXES_EXTRA]) {
        const cx = THREE.MathUtils.clamp(pos.x, x1, x2),
          cz = THREE.MathUtils.clamp(pos.z, z1, z2);
        const dx = pos.x - cx,
          dz = pos.z - cz;
        const d = Math.hypot(dx, dz);
        if (d < r) {
          if (d > 1e-5) {
            pos.x = cx + (dx / d) * r;
            pos.z = cz + (dz / d) * r;
          } else {
            // midden in een blok: naar de dichtstbijzijnde kant duwen
            const opts = [
              [x1 - r - pos.x, 0],
              [x2 + r - pos.x, 0],
              [0, z1 - r - pos.z],
              [0, z2 + r - pos.z],
            ].sort((a, b) => Math.abs(a[0] + a[1]) - Math.abs(b[0] + b[1]));
            pos.x += opts[0][0];
            pos.z += opts[0][1];
          }
        }
      }
      for (const [x, z, cr] of [...OBSTACLE_CIRCLES, ...tableCircles()]) {
        const dx = pos.x - x,
          dz = pos.z - z;
        const d = Math.hypot(dx, dz);
        if (d < cr + r && d > 1e-5) {
          pos.x = x + (dx / d) * (cr + r);
          pos.z = z + (dz / d) * (cr + r);
        }
      }
      pos.x = THREE.MathUtils.clamp(pos.x, WALK_BOUNDS.x1, WALK_BOUNDS.x2);
      pos.z = THREE.MathUtils.clamp(pos.z, WALK_BOUNDS.z1, WALK_BOUNDS.z2);
    }
  }

  /* ---- per frame ---- */
  function update(dt) {
    time += dt;
    deliverCd -= dt;
    const manual = owner.mode === 'manual';

    if (manual) {
      let dir = null,
        mag = 0;
      if (stick) {
        const len = Math.hypot(stick.x, stick.y);
        if (len > 0.12) {
          dir = new THREE.Vector3(stick.x / len, 0, stick.y / len);
          mag = Math.min(1, len);
        }
        lastInput = time;
      } else if (goal?.length) {
        const tgt = goal[0];
        const d = Math.hypot(tgt.x - pos.x, tgt.z - pos.z);
        if (d < 0.12) {
          goal.shift();
          if (!goal.length) goal = null;
        } else {
          dir = new THREE.Vector3((tgt.x - pos.x) / d, 0, (tgt.z - pos.z) / d);
          mag = Math.min(1, d / 0.3 + 0.2);
        }
        lastInput = time;
      }
      const before = pos.clone();
      if (dir) {
        const speed = P.walkSpeed * eco.walkMult(state) * (sim.isBoosted() ? CONFIG.tap.boostWalk : 1);
        pos.addScaledVector(dir, speed * mag * dt);
        collide();
        p.face(dir.x, dir.z, dt);
      }
      vel.subVectors(pos, before).divideScalar(Math.max(dt, 1e-4));
      const moving = vel.length() > 0.3;
      p.manualMoving = moving;
      still = moving ? 0 : still + dt;

      interact(dt, moving);

      // niets meer aan het doen? dan helpt hij weer automatisch
      if (!stick && !goal && time - lastInput > P.autoAfter) {
        p.pose = 'idle';
        sim.releaseManual();
      }
    } else {
      still = p.walking ? 0 : still + dt;
      // ook in automatische stand geld oppakken als hij erlangs loopt
      pickupCash();
    }
    if (builds.update(dt, pos, manual ? still : 0)) lastInput = time; // geld storten telt ook als spelen

    ring.scale.setScalar(1 + Math.sin(time * 4) * 0.06);
    ringMat.color.set(owner.mode === 'manual' ? 0x8ee3d0 : 0xffffff);
    // stapel wiebelt mee met lopen
    stack.forEach((s, i) => {
      s.mesh.rotation.z = Math.sin(time * 9 + i * 0.6) * 0.04 * i * (p.walking ? 1 : 0.3);
      s.mesh.position.x = Math.sin(time * 9 + i * 0.6) * 0.02 * i * (p.walking ? 1 : 0.2);
    });
  }

  function interact(dt, moving) {
    // 1) scheppen bij een vitrine
    let atVitrine = -1;
    LAYOUT.scoop.forEach((sp, i) => {
      const fid = CONFIG.flavors[i].id;
      if (state.flavors[fid].unlocked && Math.hypot(sp.x - pos.x, sp.z - pos.z) < P.scoopRadius) atVitrine = i;
    });
    if (atVitrine >= 0 && stack.length < eco.playerCapacity(state) && !moving) {
      const fid = CONFIG.flavors[atVitrine].id;
      lastInput = time; // bezig met scheppen telt als zelf spelen
      p.pose = 'scoop';
      p.lookAt = null;
      p.face(0, -1, dt);
      scoopProg += (dt * P.scoopFactor * (sim.isBoosted() ? CONFIG.tap.boostScoop : 1)) / eco.scoopTime(state, fid);
      if (Math.random() < dt * 8) fx.sprinkles(vitrines[atVitrine].scoopTop, 2);
      if (scoopProg >= 1) {
        scoopProg = 0;
        push(null, fid);
        audio.play('pop');
        const v = vitrines[atVitrine].body;
        gsap.fromTo(v.scale, { y: 0.94 }, { y: 1, duration: 0.35, ease: 'elastic.out(1,0.4)' });
      }
    } else {
      if (p.pose === 'scoop') p.pose = 'idle';
      if (atVitrine < 0) scoopProg = 0;
    }

    // 2) afleveren bij een klant aan de toonbank
    if (stack.length && deliverCd <= 0) {
      LAYOUT.spots.forEach((sp, i) => {
        if (deliverCd > 0) return;
        const c = sim.customerAt(i);
        if (!c || c.state !== 'waiting' || !stack.some((s) => s.flavor === c.flavor)) return;
        if (Math.hypot(sp.staff.x - pos.x, sp.staff.z - pos.z) > P.deliverRadius) return;
        const cone = take(c.flavor);
        if (sim.playerDeliver(c, cone)) {
          deliverCd = 0.22;
          lastInput = time;
        }
      });
    }

    // 3) geld oppakken
    pickupCash();

    // 4) vieze tafel afruimen door erlangs te lopen
    state.dirty.forEach((d, i) => {
      if (!d) return;
      const tp = LAYOUT.tables[i].pos;
      if (Math.hypot(tp.x - pos.x, tp.z - pos.z) < P.cleanRadius && sim.cleanTable(i)) lastInput = time;
    });
  }

  function pickupCash() {
    // tutorial: de eerste keer reken je zelf af door op de munten te tikken
    if (!state.G.tutDone && (state.G.tutStep ?? 0) <= 1 && document.getElementById('hud')?.classList.contains('tut-on')) return;
    state.counterCash.forEach((amount, i) => {
      if (amount <= 0) return;
      const m = LAYOUT.spots[i].mat;
      if (Math.abs(m.x - pos.x) < 0.75 && Math.abs(m.z - pos.z) < P.pickupRadius) {
        const from = toScreen(cash.worldPos(i));
        const got = eco.collectCounterCash(state, i);
        if (got > 0) {
          audio.play('coin');
          hud.flyCoins(from, Math.min(10, 3 + Math.floor(Math.sqrt(got))));
        }
      }
    });
  }

  return {
    update,
    setStick,
    walkTo,
    get position() {
      return pos;
    },
    get stackCount() {
      return stack.length;
    },
    stackHas: (f) => stack.some((s) => s.flavor === f),
    takeFrom: (f) => take(f),
    canCarry: () => stack.length < eco.playerCapacity(state),
    give: (f) => push(null, f),
  };
}
