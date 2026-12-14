// Inrichtmodus in 3D: rooster tonen, decor en tafels selecteren, slepen (groen = past, rood = past niet),
// draaien, opbergen, ongedaan maken. Het spel loopt gewoon door.
import * as THREE from 'three';
import gsap from 'gsap';
import { bus } from '../bus.js';
import * as D from '../game/decor.js';
import { LAYOUT, LINE_Z, SHOP } from './layout.js';
import * as W from '../game/wall.js';
import { buildDecor3D } from './decorModels.js';
import * as F from '../game/floor.js';
import { CONFIG } from '../config.js';
import { paintCell } from '../game/ground.js';
import * as eco from '../game/economy.js';

const SNAP = 0.25;
const snap = (v) => Math.round(v / SNAP) * SNAP;

export function createEditor({ scene, camera, canvas, rig, state, sim, tables, messes, counters, vitrines, fx, audio, toast, t, wallView }) {
  const meshes = new Map(); // uid -> group
  const root = new THREE.Group();
  scene.add(root);

  /* ---- decor in de wereld ---- */
  function addMesh(p) {
    if (meshes.has(p.uid)) return meshes.get(p.uid);
    const g = buildDecor3D(p.item);
    g.position.set(p.x, 0, p.z);
    g.rotation.y = p.rot || 0;
    g.userData.p = p;
    root.add(g);
    meshes.set(p.uid, g);
    return g;
  }
  function rebuild() {
    for (const g of meshes.values()) root.remove(g);
    meshes.clear();
    for (const p of state.layout || []) addMesh(p);
    tables.forEach((g, i) => {
      g.position.copy(LAYOUT.tables[i].pos);
      messes[i].position.copy(LAYOUT.tables[i].pos);
    });
  }
  D.applyTablePositions(state);
  rebuild();
  // decor dat ergens anders opgeborgen of toegevoegd is (bv. door de ingang te verplaatsen)
  bus.on('layout', () => {
    const live = new Set((state.layout || []).map((p) => p.uid));
    for (const [uid, g] of meshes)
      if (!live.has(uid)) {
        root.remove(g);
        meshes.delete(uid);
      }
    for (const p of state.layout || []) if (!meshes.has(p.uid)) addMesh(p);
  });

  /* ---- rooster (alleen zichtbaar tijdens inrichten) ---- */
  const grid = new THREE.Group();
  grid.visible = false;
  scene.add(grid);
  const gridMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.16, depthWrite: false });
  const lineMat = new THREE.LineBasicMaterial({ color: 0x2f2a26, transparent: true, opacity: 0.14 });
  function drawGrid() {
    grid.clear();
    const zones = [{ x1: -5.15, x2: 5.15, z1: -3.7, z2: 1.3 }, ...D.ZONES.out, ...(state.buildPaid?.hall && !state.construction?.hall ? D.ZONES.in : []), ...D.ZONES.tuin.filter((_, i) => state.expansion?.[i])];
    for (const z of zones) {
      const w = z.x2 - z.x1,
        d = z.z2 - z.z1;
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, d), gridMat);
      plane.rotation.x = -Math.PI / 2;
      plane.position.set((z.x1 + z.x2) / 2, 0.03, (z.z1 + z.z2) / 2);
      grid.add(plane);
      const pts = [];
      for (let x = Math.ceil(z.x1 / 0.5) * 0.5; x <= z.x2; x += 0.5) pts.push(new THREE.Vector3(x, 0.035, z.z1), new THREE.Vector3(x, 0.035, z.z2));
      for (let y = Math.ceil(z.z1 / 0.5) * 0.5; y <= z.z2; y += 0.5) pts.push(new THREE.Vector3(z.x1, 0.035, y), new THREE.Vector3(z.x2, 0.035, y));
      grid.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), lineMat));
    }
  }

  /* ---- selectie-ring en bonus-aura ---- */
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x7fc29b, transparent: true, opacity: 0.8, depthWrite: false });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.62, 32), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;
  ring.visible = false;
  scene.add(ring);
  const auraMat = new THREE.MeshBasicMaterial({ color: 0xd6a548, transparent: true, opacity: 0.18, depthWrite: false });
  const aura = new THREE.Mesh(new THREE.CircleGeometry(1, 40), auraMat);
  aura.rotation.x = -Math.PI / 2;
  aura.position.y = 0.04;
  aura.visible = false;
  scene.add(aura);
  // ingangen oplichten bij planten
  const entryMarks = LAYOUT.entry.map((e) => {
    const m = new THREE.Mesh(new THREE.CircleGeometry(2.8, 40), new THREE.MeshBasicMaterial({ color: 0x7fc29b, transparent: true, opacity: 0.12, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(e.x, 0.045, e.z);
    m.visible = false;
    scene.add(m);
    return m;
  });

  let active = false;
  let sel = null; // { kind: 'decor', p } | { kind: 'table', i }
  let drag = null;
  const undo = [];
  const listeners = new Set();
  const changed = () => listeners.forEach((f) => f());

  // selectie: { kind: 'decor', p } | { kind: 'table' | 'cnt' | 'vit', i }
  function selPos() {
    if (sel.kind === 'decor') return { x: sel.p.x, z: sel.p.z, rot: sel.p.rot || 0 };
    if (sel.kind === 'table') return { x: LAYOUT.tables[sel.i].pos.x, z: LAYOUT.tables[sel.i].pos.z, rot: 0 };
    const [x, z, rot] = sel.kind === 'cnt' ? F.counterPos(state, sel.i) : F.vitrinePos(state, sel.i);
    return { x, z, rot };
  }
  const selObj = () => (sel.kind === 'decor' ? { key: 'decor' + sel.p.uid, kind: 'decor', item: sel.p.item } : { key: sel.kind + sel.i, kind: sel.kind, i: sel.i });
  function showSel(x, z, ok = true) {
    if (sel?.kind === 'wall') {
      ring.visible = aura.visible = false;
      entryMarks.forEach((m) => (m.visible = false));
      return;
    }
    if (!sel) {
      ring.visible = aura.visible = false;
      entryMarks.forEach((m) => (m.visible = false));
      return;
    }
    const r = sel.kind === 'decor' ? D.decor(sel.p.item).r + 0.25 : F.SHAPES[sel.kind].ring;
    ring.scale.setScalar(r / 0.56);
    ring.position.set(x, 0.05, z);
    ringMat.color.set(ok ? 0x7fc29b : 0xd9705f);
    ring.visible = true;
    const d = sel.kind === 'decor' ? D.decor(sel.p.item) : null;
    aura.visible = d?.aura === 'shade';
    if (aura.visible) {
      aura.scale.setScalar(1.5);
      aura.position.set(x, 0.04, z);
    }
    entryMarks.forEach((m) => (m.visible = d?.aura === 'plant'));
  }

  function snapshot() {
    undo.push({ wall: (state.wallItems || []).map((o) => ({ ...o })), layout: (state.layout || []).map((p) => ({ ...p })), tablePos: JSON.parse(JSON.stringify(state.tablePos || {})), floorPos: JSON.parse(JSON.stringify(state.floorPos || {})), inv: { ...(state.G.inventory || {}) } });
    if (undo.length > 30) undo.shift();
  }

  /* ---- aanraking ---- */
  const ray = new THREE.Raycaster();
  const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  function groundAt(e) {
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
    const v = new THREE.Vector3();
    return ray.ray.intersectPlane(ground, v) ? v : null;
  }
  function pickAt(pt) {
    let best = null,
      bd = Infinity;
    for (const p of state.layout || []) {
      const d = Math.hypot(p.x - pt.x, p.z - pt.z);
      if (d < D.decor(p.item).r + 0.45 && d < bd) (best = { kind: 'decor', p }), (bd = d);
    }
    LAYOUT.tables.forEach((tb, i) => {
      if (!tables[i].visible) return;
      const d = Math.hypot(tb.pos.x - pt.x, tb.pos.z - pt.z);
      if (d < 1.1 && d < bd) (best = { kind: 'table', i }), (bd = d);
    });
    // toonbanken en vitrines: dichtstbijzijnde cirkel
    for (const o of F.placedObjects(state)) {
      if (o.kind !== 'cnt' && o.kind !== 'vit') continue;
      for (const [cx, cz, r] of F.circlesOf(o)) {
        const d = Math.hypot(cx - pt.x, cz - pt.z);
        if (d < r + 0.3 && d < bd) (best = { kind: o.kind, i: o.i }), (bd = d);
      }
    }
    return best;
  }
  // grond leggen: tik of sleep over het terras
  let paint = null;
  let painting = false;
  function paintAt(pt) {
    if (D.zoneAt(state, Math.floor(pt.x) + 0.5, Math.floor(pt.z) + 0.5) !== 'out') return;
    const r = paintCell(state, pt.x, pt.z, paint, eco.spend);
    if (r) audio.play('tick');
    else if (r === null) {
      painting = false;
      toast(t('toast.notEnough'));
    }
  }
  /* ---- wanddecoratie: tikken en langs de muren schuiven ---- */
  function rayFrom(e) {
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
    return ray;
  }
  function wallItemAt(e) {
    if (!wallView) return null;
    const hit = rayFrom(e).intersectObjects(wallView.hits(), false)[0];
    return hit?.object.userData.wallItem ?? null;
  }
  function wallSpotAt(e) {
    const rr = rayFrom(e).ray;
    const Wd = W.walls(state);
    let best = null;
    const tryPlane = (wall, normal, constant) => {
      const v = new THREE.Vector3();
      if (!rr.intersectPlane(new THREE.Plane(normal, constant), v)) return;
      if (v.y < 0.9 || v.y > 3.6) return;
      const t = wall === 'back' ? v.x : v.z;
      const w = Wd[wall];
      if (t < w.a - 0.6 || t > w.b + 0.6) return;
      const dist = v.distanceTo(rr.origin);
      if (!best || dist < best.dist) best = { wall, t: Math.round(Math.max(w.a, Math.min(w.b, t)) * 4) / 4, dist };
    };
    tryPlane('back', new THREE.Vector3(0, 0, 1), -(SHOP.kitchenZ + 0.17));
    tryPlane('left', new THREE.Vector3(1, 0, 0), -(Wd.x1 + 0.17));
    tryPlane('right', new THREE.Vector3(-1, 0, 0), SHOP.x2 - 0.17);
    return best;
  }
  const handler = {
    down(e) {
      try {
        canvas.setPointerCapture?.(e.pointerId);
      } catch {
        /* geen actieve aanwijzer */
      }
      if (!paint) {
        const wo = wallItemAt(e);
        if (wo) {
          sel = { kind: 'wall', o: wo };
          drag = { wall: true, sw: wo.wall, st: wo.t, moved: false, ok: true };
          audio.play('tap');
          showSel();
          const g = wallView.mesh(wo);
          if (g) gsap.fromTo(g.scale, { x: 1.12, y: 1.12, z: 1.12 }, { x: 1, y: 1, z: 1, duration: 0.35, ease: 'back.out(2)' });
          changed();
          return true;
        }
      }
      const pt = groundAt(e);
      if (!pt) return;
      if (paint) {
        painting = true;
        paintAt(pt);
        return true;
      }
      const hit = pickAt(pt);
      if (!hit) {
        // niets gepakt: deselecteren en de camera laten rondkijken
        sel = null;
        showSel();
        changed();
        return false;
      }
      if (hit.kind === 'table' && sim.seats.some((s) => s.ti === hit.i && s.who)) {
        toast(t('edit.tableBusy'));
        return true;
      }
      if (hit.kind === 'cnt' && sim.customerAt(hit.i)) {
        toast(t('edit.counterBusy'));
        return true;
      }
      sel = hit;
      const p = selPos();
      drag = { sx: p.x, sz: p.z, rot: p.rot, ox: pt.x - p.x, oz: pt.z - p.z, moved: false, ok: true };
      audio.play('tap');
      showSel(p.x, p.z);
      changed();
    },
    move(e) {
      if (paint && painting) {
        const pt = groundAt(e);
        if (pt) paintAt(pt);
        return;
      }
      if (!drag || !sel) return;
      if (drag.wall) {
        const sp = wallSpotAt(e);
        if (!sp) return;
        drag.moved = true;
        // dichtstbijzijnde plek waar het past (zo voelt slepen als 'klikken' langs de muur)
        const fit = W.nearestFit(state, sel.o.item, sp.wall, sp.t, sel.o.uid);
        drag.w = sp.wall;
        drag.t = fit ?? sp.t;
        drag.ok = fit != null;
        wallView.preview(sel.o, sp.wall, sp.t);
        const g = wallView.mesh(sel.o);
        if (g) g.scale.setScalar(drag.ok ? 1 : 0.85);
        return;
      }
      const pt = groundAt(e);
      if (!pt) return;
      const x = snap(pt.x - drag.ox),
        // vitrines en kassa's schuiven over de toonbanklijn
        z = sel.kind === 'cnt' || sel.kind === 'vit' ? LINE_Z : snap(pt.z - drag.oz);
      drag.moved = true;
      drag.x = x;
      drag.z = z;
      const res = F.checkPlace(state, selObj(), x, z, drag.rot);
      drag.ok = res.ok;
      drag.why = res.why;
      setObjPos(x, z, drag.rot);
      showSel(x, z, drag.ok);
    },
    up() {
      painting = false;
      if (!drag || !sel) return (drag = null);
      if (drag.wall) {
        const g = wallView.mesh(sel.o);
        if (g) g.scale.setScalar(1);
        if (drag.moved && drag.ok) {
          snapshot();
          W.moveHang(state, sel.o, drag.w, drag.t);
          audio.play('pop');
          if (g) gsap.fromTo(g.position, { y: g.position.y + 0.15 }, { y: g.position.y, duration: 0.35, ease: 'bounce.out' });
          bus.emit('placed');
        } else if (drag.moved) {
          wallView.preview(sel.o, drag.sw, drag.st);
          audio.play('nope');
          toast(t('wall.noFit'));
        }
        drag = null;
        changed();
        return;
      }
      if (drag.moved) {
        if (drag.ok) {
          snapshot();
          // terugzetten om de snapshot te laten kloppen, dan definitief verplaatsen
          commitPos(drag.x, drag.z);
          audio.play('pop');
          plop(drag.x, drag.z);
          bus.emit('placed');
        } else {
          setObjPos(drag.sx, drag.sz, drag.rot);
          showSel(drag.sx, drag.sz);
          audio.play('nope');
          if (drag.why === 'blocks') toast(t('edit.blocks'));
          else if (drag.why === 'front') toast(t('edit.front'));
          else if (drag.why === 'nextToVit') toast(t('edit.nextToVit'));
        }
      }
      drag = null;
      changed();
    },
  };
  function setObjPos(x, z, rot = 0) {
    if (sel.kind === 'decor') meshes.get(sel.p.uid)?.position.set(x, 0, z);
    else if (sel.kind === 'cnt') {
      counters[sel.i].position.set(x, 0, z);
      counters[sel.i].rotation.y = rot;
    } else if (sel.kind === 'vit') vitrines[sel.i].moveTo(x, z, rot);
    else {
      tables[sel.i].position.set(x, 0, z);
      messes[sel.i].position.set(x, 0, z);
    }
    if (sel.kind === 'cnt' || sel.kind === 'vit') bus.emit('lineMove');
  }
  function commitPos(x, z, rot = drag?.rot ?? selPos().rot) {
    if (sel.kind === 'decor') {
      sel.p.x = x;
      sel.p.z = z;
      meshes.get(sel.p.uid)?.position.set(x, 0, z);
    } else if (sel.kind === 'cnt') {
      F.setCounter(state, sel.i, x, z, rot);
    } else if (sel.kind === 'vit') {
      F.setVitrine(state, sel.i, x, z, rot);
    } else {
      D.moveTable(sel.i, x, z);
      LAYOUT.tables[sel.i].inside = F.zoneFor(state, x, z) .match(/^(in|shop)$/) != null;
      bus.emit('objLvl', 'tableInside', sel.i);
      state.tablePos = state.tablePos || {};
      state.tablePos[sel.i] = [x, z];
      setObjPos(x, z);
      F.markDirty();
    }
    D.touch(state);
    showSel(x, z);
  }

  // neerzetten: kort indeuken en een stofwolkje
  let lastClap = 0;
  function plop(x, z) {
    fx?.dust(new THREE.Vector3(x, 0, z));
    const g = sel.kind === 'decor' ? meshes.get(sel.p.uid) : sel.kind === 'cnt' ? counters[sel.i] : sel.kind === 'vit' ? vitrines[sel.i].group : tables[sel.i];
    if (g) {
      // stuiteren: even omhoog, dan neerploffen en nadeinen
      gsap.killTweensOf(g.position);
      gsap.fromTo(g.position, { y: 0.35 }, { y: 0, duration: 0.42, ease: 'bounce.out' });
      gsap.fromTo(g.scale, { x: 0.9, y: 1.15, z: 0.9 }, { x: 1, y: 1, z: 1, duration: 0.6, ease: 'elastic.out(1,0.4)', delay: 0.12 });
    }
    fx?.sprinkles?.(new THREE.Vector3(x, 0.6, z), 6);
    // een klein applausje van wie er in de buurt staat (niet bij elk schuifje)
    const now = performance.now();
    if (now - lastClap > 6000) {
      lastClap = now;
      setTimeout(() => {
        audio.play('clap');
        const near = sim.customers.filter((c) => c.p.root.position.distanceTo(new THREE.Vector3(x, 0, z)) < 7).slice(0, 3);
        for (const c of near) fx?.floatText(c.p.root.position.clone().setY(2.3), '👏', '#FFFFFF', 0.32);
        if (!near.length) fx?.floatText(new THREE.Vector3(x, 1.8, z), '👏', '#FFFFFF', 0.36);
      }, 380);
    }
  }

  /* ---- publieke acties ---- */
  const api = {
    get active() {
      return active;
    },
    get selection() {
      return sel;
    },
    _wallSpot: (x, y) => wallSpotAt({ clientX: x, clientY: y }),
    _wallItem: (x, y) => wallItemAt({ clientX: x, clientY: y })?.item,
    onChange(f) {
      listeners.add(f);
    },
    enter() {
      if (active) return;
      active = true;
      drawGrid();
      grid.visible = true;
      api.prevView = rig.view;
      rig.setView(rig.view === 'inside' ? 'editInside' : 'editShop');
      rig.setOverride(handler);
      changed();
    },
    exit() {
      if (!active) return;
      active = false;
      paint = null;
      sel = null;
      drag = null;
      showSel();
      grid.visible = false;
      rig.setOverride(null);
      rig.setView(api.prevView === 'inside' ? 'inside' : 'shop');
      changed();
    },
    rotate() {
      if (sel?.kind === 'wall') return;
      if (sel && (sel.kind === 'cnt' || sel.kind === 'vit')) {
        const p = selPos();
        const rot = (p.rot + Math.PI / 2) % (Math.PI * 2);
        const res = F.checkPlace(state, selObj(), p.x, p.z, rot);
        if (!res.ok) {
          audio.play('nope');
          toast(t(res.why === 'blocks' ? 'edit.blocks' : res.why === 'front' ? 'edit.front' : 'edit.noRotate'));
          return;
        }
        snapshot();
        commitPos(p.x, p.z, rot);
        audio.play('tap');
        changed();
        return;
      }
      if (sel?.kind !== 'decor') return;
      snapshot();
      sel.p.rot = ((sel.p.rot || 0) + Math.PI / 2) % (Math.PI * 2);
      const g = meshes.get(sel.p.uid);
      if (g) gsap.to(g.rotation, { y: sel.p.rot, duration: 0.25 });
      D.touch(state);
      audio.play('tap');
    },
    store() {
      if (sel?.kind === 'wall') {
        snapshot();
        W.unhang(state, sel.o);
        D.addToInventory(state.G, sel.o.item);
        sel = null;
        audio.play('pop');
        changed();
        return;
      }
      if (sel?.kind !== 'decor') return;
      snapshot();
      const g = meshes.get(sel.p.uid);
      if (g) root.remove(g);
      meshes.delete(sel.p.uid);
      D.storeDecor(state, sel.p);
      sel = null;
      showSel();
      audio.play('pop');
      changed();
    },
    /** Een stuk uit de opslag neerzetten op de eerste vrije plek rond het midden van het beeld. */
    placeNew(id) {
      if (W.isWallItem(id)) {
        const spot = W.findHang(state, id);
        if (!spot) {
          toast(t('wall.noRoom'));
          return false;
        }
        if (!(state.G.inventory?.[id] > 0)) return false;
        snapshot();
        state.G.inventory[id]--;
        const o = W.hang(state, id, spot.wall, spot.t);
        sel = { kind: 'wall', o };
        const g = wallView.mesh(o);
        if (g) gsap.from(g.scale, { x: 0.2, y: 0.2, z: 0.2, duration: 0.4, ease: 'back.out(2.5)' });
        audio.play('pop');
        bus.emit('placed');
        changed();
        return true;
      }
      const center = rig.view === 'editInside' ? new THREE.Vector3(15.3, 0, 3.2) : new THREE.Vector3(0, 0, 6.5);
      for (let r = 0; r < 9; r += 0.5)
        for (let a = 0; a < Math.PI * 2; a += Math.PI / 8) {
          const x = snap(center.x + Math.cos(a) * r),
            z = snap(center.z + Math.sin(a) * r);
          if (!F.checkPlace(state, { key: 'new', kind: 'decor', item: id }, x, z).ok) continue;
          snapshot();
          const p = D.placeDecor(state, id, x, z);
          if (!p) return false;
          const g = addMesh(p);
          gsap.from(g.scale, { x: 0.2, y: 0.2, z: 0.2, duration: 0.4, ease: 'back.out(2.5)' });
          sel = { kind: 'decor', p };
          showSel(x, z);
          audio.play('pop');
          bus.emit('placed');
          changed();
          return true;
        }
      toast(t('edit.noRoom'));
      return false;
    },
    undo() {
      const u = undo.pop();
      if (!u) return false;
      state.layout = u.layout;
      state.G.inventory = u.inv;
      if (u.wall) {
        state.wallItems = u.wall;
        W.touchWall(state);
      }
      // tafels terug
      const old = state.tablePos || {};
      state.tablePos = u.tablePos;
      for (const i of Object.keys(old)) if (!u.tablePos[i]) D.moveTable(+i, ...D.DEFAULT_TABLE_POS[i]);
      for (const [i, xz] of Object.entries(state.tablePos)) D.moveTable(+i, xz[0], xz[1]);
      state.floorPos = u.floorPos;
      F.markDirty();
      bus.emit('floor');
      sel = null;
      showSel();
      rebuild();
      D.touch(state);
      audio.play('tap');
      changed();
      return true;
    },
    loadSlot(n) {
      snapshot();
      if (!D.loadSlot(state, n)) return false;
      rebuild();
      sel = null;
      showSel();
      changed();
      return true;
    },
    saveSlot(n) {
      D.saveSlot(state, n);
      changed();
    },
    rebuild,
    redrawGrid: () => active && drawGrid(),
    /** Grond-penseel aan (type) of uit (null). */
    setPaint(id) {
      paint = id;
      if (id) {
        sel = null;
        showSel();
      }
      changed();
    },
    get paint() {
      return paint;
    },
    /** Een (net gekocht) object selecteren, zodat je het meteen kunt slepen. */
    select(kind, i) {
      if (!active) api.enter();
      sel = { kind, i };
      const p = selPos();
      showSel(p.x, p.z);
      plop(p.x, p.z);
      audio.play('pop');
      changed();
    },
  };
  bus.on('built', () => api.redrawGrid());
  return api;
}
