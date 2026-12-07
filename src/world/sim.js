// Het leven in de zaak: klanten komen, wachten, bestellen; personeel schept en levert af.
import * as THREE from 'three';
import gsap from 'gsap';
import { CONFIG } from '../config.js';
import { LAYOUT, route } from './layout.js';
import { makeCustomer, makeOwner, makeWorker, makeCone } from './characters.js';
import { orderBubbleTexture, spriteFrom } from './sprites.js';
import * as eco from '../game/economy.js';
import { bus } from '../bus.js';
import { money } from '../i18n.js';

const rand = (a, b) => a + Math.random() * (b - a);
const BUBBLE_Y = 2.65;

export function createSim({ scene, overlay, state, fx, audio, vitrines }) {
  const customers = [];
  const spots = LAYOUT.spots.map(() => null);
  const seats = LAYOUT.tables.flatMap((t, ti) => t.seats.map((p) => ({ p, table: t.pos, ti, who: null })));
  const bubbleTex = Object.fromEntries(CONFIG.flavors.map((f) => [f.id, orderBubbleTexture(f.color)]));
  let spawnTimer = 0.3;
  let warmup = 2; // eerste klanten snel achter elkaar
  let time = 0;

  /* ---------- personeel ---------- */
  function makeStaff(person, kind, home, speed) {
    person.root.position.copy(home);
    person.speed = speed;
    person.lookAt = new THREE.Vector3(home.x, 0, 6);
    scene.add(person.root);
    return { p: person, kind, home, task: null, queue: [], state: 'idle', wait: null };
  }
  const owner = makeStaff(makeOwner(), 'owner', LAYOUT.ownerHome, CONFIG.staff.ownerWalkSpeed);
  owner.boostUntil = 0;
  owner.mode = 'auto'; // 'manual' = de speler stuurt
  let stack = null; // koppeling met de stapel hoorntjes van het eigen poppetje (zie player.js)
  const boosted = (s) => s.kind === 'owner' && time < s.boostUntil;
  const workers = [];
  for (let i = 0; i < state.workers; i++) workers.push(makeStaff(makeWorker(i), 'worker', LAYOUT.workerHomes[i], CONFIG.staff.walkSpeed));

  bus.on('hire', (n) => {
    const i = n - 1;
    const s = makeStaff(makeWorker(i), 'worker', LAYOUT.workerHomes[i], CONFIG.staff.walkSpeed);
    s.p.root.position.copy(LAYOUT.door);
    s.state = 'arriving';
    s.p.setPath([new THREE.Vector3(LAYOUT.door.x, 0, -2.4), s.home], () => {
      s.state = 'idle';
      s.p.pose = 'cheer';
      s.wait = { t: 1.0, fn: () => (s.p.pose = 'idle') };
      fx.confetti(s.p.root.position.clone().setY(2), 46);
    });
    workers.push(s);
  });

  function goHome(s) {
    s.state = 'toHome';
    s.p.pose = 'idle';
    s.p.lookAt = null;
    s.p.setPath(route(s.p.root.position, s.home), () => {
      s.state = 'idle';
      s.p.lookAt = new THREE.Vector3(s.home.x, 0, 6);
    });
  }

  function findOrder(s) {
    let best = null;
    for (const c of customers) {
      if (c.state === 'waiting' && !c.claimedBy && (!best || c.waitStart < best.waitStart)) best = c;
    }
    if (best) claim(best, s);
    return best;
  }

  function claim(c, s) {
    c.claimedBy = s;
    if (c.bubble) {
      gsap.to(c.bubble.material, { opacity: 0.55, duration: 0.2 });
      gsap.to(c.bubble.scale, { x: c.bubbleBase * 0.8, y: c.bubbleBase * 0.8, duration: 0.2 });
    }
  }

  function nextTask(s) {
    let c = null;
    if (s.kind === 'owner' && s.mode === 'manual') return;
    if (s.kind === 'owner' && tryDeliverStack()) return;
    if (s.kind === 'owner') {
      while (s.queue.length && !c) {
        const q = s.queue.shift();
        if (q.state === 'waiting') c = q;
      }
    }
    if (!c) c = findOrder(s);
    if (!c) {
      s.task = null;
      goHome(s);
      return;
    }
    startTask(s, c);
  }

  function startTask(s, c) {
    s.task = c;
    const fi = eco.flavorIndex(c.flavor);
    const target = LAYOUT.scoop[fi];
    s.state = 'toVitrine';
    s.p.pose = 'idle';
    s.p.lookAt = null;
    s.p.setPath(route(s.p.root.position, target), () => {
      s.state = 'scooping';
      s.p.pose = 'scoop';
      s.p.lookAt = new THREE.Vector3(target.x, 0, -6);
      s.scoopT = eco.scoopTime(state, c.flavor);
      s.sprT = 0.1;
      const v = vitrines[fi].body;
      gsap.fromTo(v.scale, { x: 1.04, y: 0.93, z: 1.04 }, { x: 1, y: 1, z: 1, duration: 0.5, ease: 'elastic.out(1,0.4)' });
    });
  }

  function finishScoop(s) {
    const c = s.task;
    const flavor = eco.flavorDef(c.flavor);
    audio.play('pop');
    const cone = makeCone(flavor.color);
    s.p.hold(cone);
    gsap.from(cone.scale, { x: 0.2, y: 0.2, z: 0.2, duration: 0.35, ease: 'back.out(3)' });
    s.p.pose = 'idle';
    s.state = 'toSpot';
    s.p.setPath(route(s.p.root.position, LAYOUT.spots[c.spot].staff), () => {
      s.state = 'handing';
      s.p.lookAt = new THREE.Vector3(c.p.root.position.x, 0, 6);
      s.p.pose = 'hand';
      s.wait = { t: CONFIG.staff.handOverTime, fn: () => handOver(s, c) };
    });
  }

  // eigenaar draagt nog hoorntjes? eerst die afleveren bij een klant die die smaak wil
  function tryDeliverStack() {
    if (!stack?.count()) return false;
    let best = null;
    for (const q of customers)
      if (q.state === 'waiting' && (!q.claimedBy || q.claimedBy === owner) && stack.has(q.flavor) && (!best || q.waitStart < best.waitStart)) best = q;
    if (!best) return false;
    claim(best, owner);
    deliverFromStack(best);
    return true;
  }

  function deliverFromStack(c) {
    owner.task = c;
    owner.state = 'toSpot';
    owner.p.pose = 'idle';
    owner.p.setPath(route(owner.p.root.position, LAYOUT.spots[c.spot].staff), () => {
      owner.state = 'handing';
      owner.p.lookAt = new THREE.Vector3(c.p.root.position.x, 0, 6);
      owner.wait = {
        t: 0.15,
        fn: () => {
          const cone = stack.take(c.flavor);
          serve(c, cone, CONFIG.player.tip);
          owner.task = null;
          owner.state = 'idle';
          nextTask(owner);
        },
      };
    });
  }

  function handOver(s, c) {
    const cone = s.p.drop();
    s.p.pose = 'idle';
    serve(c, cone, c.tapped ? CONFIG.tap.tip : 0);
    if (c.tapped) bus.emit('playerServed');
    s.task = null;
    s.state = 'idle';
    nextTask(s);
  }

  /** Klant krijgt zijn ijsje en betaalt (prijs + eventuele fooi) op de toonbank. */
  function serve(c, cone, tipFactor) {
    if (cone) c.p.hold(cone);
    const base = eco.priceOf(state, c.flavor);
    const tip = tipFactor ? Math.max(1, Math.round(base * tipFactor)) : 0;
    const price = base + tip;
    const spot = c.spot;
    eco.addCounterCash(state, spot, price);
    const mat = LAYOUT.spots[spot].mat;
    fx.coins(mat.clone().setY(1.15), tip ? 8 : 5);
    fx.floatText(mat.clone().setY(1.75), '+' + money(base), '#FFC857');
    if (tip) fx.floatText(mat.clone().setY(2.35), '+' + money(tip) + ' fooi', '#8EE3D0', 0.42);
    fx.heart(c.p.root.position.clone().setY(2.3));
    audio.play('cash');
    leave(c);
  }

  /* ---------- zelf spelen (handmatig) ---------- */
  function unclaim(c) {
    if (c.claimedBy !== owner) return;
    c.claimedBy = null;
    c.tapped = false;
    if (c.bubble) {
      gsap.to(c.bubble.material, { opacity: 1, duration: 0.2 });
      gsap.to(c.bubble.scale, { x: c.bubbleBase, y: c.bubbleBase, duration: 0.2 });
    }
  }
  function takeManual() {
    if (owner.mode === 'manual') return;
    owner.mode = 'manual';
    const c = owner.task;
    if (owner.p.holding && c) stack?.push(owner.p.drop(), c.flavor);
    else owner.p.drop();
    if (c) unclaim(c);
    for (const q of owner.queue) unclaim(q);
    owner.queue = [];
    owner.task = null;
    owner.wait = null;
    owner.state = 'manual';
    owner.p.path = [];
    owner.p.onArrive = null;
    owner.p.pose = 'idle';
    owner.p.lookAt = null;
    owner.p.manual = true;
  }
  function releaseManual() {
    if (owner.mode !== 'manual') return;
    owner.mode = 'auto';
    owner.p.manual = false;
    owner.p.manualMoving = false;
    owner.p.pose = 'idle';
    owner.state = 'idle';
    nextTask(owner);
  }
  function cancelWorker(w) {
    w.task = null;
    w.wait = null;
    w.p.drop();
    w.p.pose = 'idle';
    w.state = 'idle';
    w.p.path = [];
    nextTask(w);
  }
  /** Speler levert zelf een hoorntje af bij klant c. */
  function playerDeliver(c, cone) {
    if (c.state !== 'waiting') return false;
    const prev = c.claimedBy;
    c.claimedBy = owner;
    serve(c, cone, CONFIG.player.tip);
    if (prev && prev !== owner) cancelWorker(prev);
    bus.emit('playerServed');
    return true;
  }

  /* ---------- klanten ---------- */
  const inQueue = () => customers.filter((c) => c.state === 'toQueue' || c.state === 'queue');

  function spawn(near = false) {
    const q = inQueue().length;
    if (q >= LAYOUT.queue.length) return false;
    const side = Math.random() < 0.5 ? 0 : 1;
    const p = makeCustomer();
    p.speed = CONFIG.customers.walkSpeed * rand(0.9, 1.15);
    p.root.position.copy(near ? LAYOUT.entry[side].clone().add(new THREE.Vector3(side ? 1.5 : -1.5, 0, 0.4)) : LAYOUT.spawn[side]);
    scene.add(p.root);
    const c = { p, state: 'toQueue', qi: q, side, flavor: null, claimedBy: null, bubble: null, spot: -1, wait: null };
    p.hit.userData.tap = { type: 'customer', c };
    customers.push(c);
    p.setPath([LAYOUT.entry[side], LAYOUT.queue[q]], () => arriveQueue(c));
    return true;
  }

  function arriveQueue(c) {
    c.state = 'queue';
    c.p.lookAt = new THREE.Vector3(c.p.root.position.x, 0, -6);
  }

  function advanceQueue() {
    const head = customers.find((c) => c.qi === 0 && c.state === 'queue');
    if (!head) return;
    const free = [];
    spots.forEach((x, i) => !x && free.push(i));
    if (!free.length) return;
    // liefst de middelste plekken eerst? willekeurig voelt levendiger
    const s = free[Math.floor(Math.random() * free.length)];
    spots[s] = head;
    head.state = 'toSpot';
    head.spot = s;
    head.qi = -1;
    head.p.lookAt = null;
    head.p.setPath([LAYOUT.spots[s].stand], () => arriveSpot(head));
    for (const c of inQueue()) {
      c.qi--;
      const target = LAYOUT.queue[c.qi];
      const path = c.state === 'toQueue' && c.p.path.length > 1 ? [...c.p.path.slice(0, -1), target] : [target];
      c.state = 'toQueue';
      c.p.setPath(path, () => arriveQueue(c));
    }
  }

  function pickFlavor() {
    const ids = eco.unlockedFlavors(state);
    // de nieuwste smaak is net iets populairder
    const weights = ids.map((_, i) => 1 + i * 0.35);
    let r = Math.random() * weights.reduce((a, b) => a + b, 0);
    for (let i = 0; i < ids.length; i++) {
      r -= weights[i];
      if (r <= 0) return ids[i];
    }
    return ids[0];
  }

  function arriveSpot(c) {
    c.state = 'waiting';
    c.waitStart = time;
    c.p.lookAt = new THREE.Vector3(c.p.root.position.x, 0, -6);
    c.flavor = pickFlavor();
    const b = spriteFrom(bubbleTex[c.flavor], 1.15);
    c.bubbleBase = b.scale.x;
    b.userData.tap = { type: 'customer', c };
    b.position.copy(c.p.root.position).setY(BUBBLE_Y);
    overlay.add(b);
    c.bubble = b;
    gsap.from(b.scale, { x: 0.01, y: 0.01, duration: 0.45, ease: 'back.out(2.2)' });
    audio.play('order');
  }

  function removeBubble(c) {
    if (!c.bubble) return;
    const b = c.bubble;
    c.bubble = null;
    gsap.to(b.scale, {
      x: 0.01,
      y: 0.01,
      duration: 0.2,
      onComplete: () => {
        overlay.remove(b);
        b.material.dispose();
      },
    });
  }

  function leave(c) {
    const spot = c.spot;
    c.state = 'leaving';
    removeBubble(c);
    c.wait = { t: 0.7, fn: () => (spots[spot] = null) };
    const x = c.p.root.position.x;
    const side = x < -0.1 ? 0 : x > 0.1 ? 1 : Math.random() < 0.5 ? 0 : 1;
    c.side = side;
    const step = new THREE.Vector3(spot === 1 ? (side ? 1.4 : -1.4) : x, 0, 1.55);
    let seat = null;
    if (Math.random() < CONFIG.customers.sitChance) {
      const free = seats.filter((se) => !se.who && eco.tableBuilt(state, se.ti));
      seat = free.find((se) => Math.sign(se.p.x) === (side ? 1 : -1)) ?? free[0] ?? null;
    }
    c.p.lookAt = null;
    if (seat) {
      seat.who = c;
      c.seat = seat;
      c.p.setPath([step, seat.p], () => {
        c.state = 'sitting';
        c.p.pose = 'sit';
        c.p.lookAt = seat.table.clone();
        c.sitT = c.sitMax = rand(CONFIG.customers.sitTimeMin, CONFIG.customers.sitTimeMax);
      });
    } else {
      c.p.setPath([step, LAYOUT.exitVia[side], LAYOUT.exit[side]], () => despawn(c));
    }
  }

  function standUp(c) {
    c.state = 'leaving';
    c.p.pose = 'idle';
    c.p.lookAt = null;
    const cone = c.p.drop();
    void cone;
    c.seat.who = null;
    const side = c.seat.p.x < 0 ? 0 : 1;
    c.p.setPath([new THREE.Vector3(c.seat.p.x, 0, 6.2), LAYOUT.exitVia[side], LAYOUT.exit[side]], () => despawn(c));
  }

  function despawn(c) {
    scene.remove(c.p.root);
    const i = customers.indexOf(c);
    if (i >= 0) customers.splice(i, 1);
  }

  // bij het openen staan er al een paar klanten, zodat het plein meteen leeft
  for (let k = 0; k < 3; k++) spawn(true);

  /* ---------- tikken ---------- */
  function tapCustomer(c) {
    if (c.state !== 'waiting') return 'no';
    if (c.tapped) return 'busy';
    releaseManual();
    if (c.claimedBy && c.claimedBy !== owner) return 'busy';
    if (!c.claimedBy) {
      if (owner.queue.length >= CONFIG.staff.ownerQueueMax) return 'busy';
      claim(c, owner);
      owner.queue.push(c);
    }
    c.tapped = true;
    owner.boostUntil = time + CONFIG.tap.boostSeconds;
    fx.floatText(owner.p.root.position.clone().setY(2.6), 'Haast!', '#FF8FB1', 0.4);
    if (!owner.task) nextTask(owner);
    // eigenaar automatisch bezig met een andere klant? deze getikte klant gaat dan voor bij de volgende
    else if (owner.task !== c) {
      const i = owner.queue.indexOf(c);
      if (i > 0) owner.queue.unshift(owner.queue.splice(i, 1)[0]);
    }
    gsap.fromTo(c.p.body.scale, { y: 0.85 }, { y: 1, duration: 0.4, ease: 'elastic.out(1,0.35)' });
    return 'ok';
  }

  /* ---------- update ---------- */
  function tickWait(o, dt) {
    if (!o.wait) return;
    o.wait.t -= dt;
    if (o.wait.t <= 0) {
      const fn = o.wait.fn;
      o.wait = null;
      fn();
    }
  }

  function update(dt) {
    time += dt;

    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      spawn();
      const n = eco.unlockedFlavors(state).length;
      const pop = 1 + CONFIG.customers.popularityPerFlavor * (n - 1);
      const empty = inQueue().length === 0 && spots.some((s) => !s);
      spawnTimer = warmup > 0 ? 0.9 : (rand(CONFIG.customers.spawnMin, CONFIG.customers.spawnMax) / pop) * (empty ? 0.5 : 1);
      warmup--;
    }
    advanceQueue();

    for (const c of [...customers]) {
      tickWait(c, dt);
      c.p.update(dt);
      if (c.bubble) {
        c.bubble.position.set(c.p.root.position.x, BUBBLE_Y + Math.sin(time * 3 + c.p.t) * 0.05, c.p.root.position.z);
      }
      if (c.state === 'sitting') {
        c.sitT -= dt;
        const sc = c.p.holding?.userData.scoop;
        if (sc) sc.scale.setScalar(Math.max(0.05, c.sitT / c.sitMax));
        if (c.sitT <= 0) standUp(c);
      } else if (c.state === 'leaving' && c.p.holding) {
        const sc = c.p.holding.userData.scoop;
        if (sc) sc.scale.setScalar(Math.max(0.3, sc.scale.x - dt * 0.05));
      }
    }

    for (const s of [owner, ...workers]) {
      tickWait(s, dt);
      if (s.kind === 'owner' && s.mode !== 'manual') s.p.speed = CONFIG.staff.ownerWalkSpeed * (boosted(s) ? CONFIG.tap.boostWalk : 1);
      s.p.update(dt);
      if (boosted(s) && s.p.walking && Math.random() < dt * 12) fx.sprinkles(s.p.root.position.clone().setY(0.4), 1);
      if (s.state === 'scooping') {
        s.scoopT -= dt * (boosted(s) ? CONFIG.tap.boostScoop : 1);
        s.sprT -= dt;
        if (s.sprT <= 0) {
          fx.sprinkles(vitrines[eco.flavorIndex(s.task.flavor)].scoopTop, 3);
          s.sprT = 0.3;
        }
        if (s.scoopT <= 0) finishScoop(s);
      }
      if (s.kind === 'owner' && s.mode === 'manual') continue;
      if (!s.task && (s.state === 'idle' || s.state === 'toHome')) {
        if (s.kind === 'owner' && tryDeliverStack()) continue;
        const c = findOrder(s);
        if (c) startTask(s, c);
      }
    }
  }

  return {
    update,
    tapCustomer,
    owner,
    takeManual,
    releaseManual,
    playerDeliver,
    setStack(api) {
      stack = api;
    },
    isBoosted: () => boosted(owner),
    customerAt: (spot) => spots[spot],
    customerHits: () => customers.map((c) => c.p.hit),
    firstOpenOrder() {
      let best = null;
      const tappable = (c) => c.state === 'waiting' && !c.tapped && (!c.claimedBy || c.claimedBy === owner);
      for (const c of customers) if (tappable(c) && (!best || c.waitStart < best.waitStart)) best = c;
      return best ? best.p.root.position.clone().setY(BUBBLE_Y) : null;
    },
    get customers() {
      return customers;
    },
  };
}
