// Inrichtmodus in 3D: rooster tonen, decor en tafels selecteren, slepen (groen = past, rood = past niet),
// draaien, opbergen, ongedaan maken. Het spel loopt gewoon door.
import * as THREE from 'three';
import gsap from 'gsap';
import { bus } from '../bus.js';
import * as D from '../game/decor.js';
import { LAYOUT } from './layout.js';
import { buildDecor3D } from './decorModels.js';

const SNAP = 0.25;
const snap = (v) => Math.round(v / SNAP) * SNAP;

export function createEditor({ scene, camera, canvas, rig, state, sim, tables, messes, audio, toast, t }) {
  const meshes = new Map(); // uid -> group
  const root = new THREE.Group();
  scene.add(root);

  /* ---- decor in de wereld ---- */
  function addMesh(p) {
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

  /* ---- rooster (alleen zichtbaar tijdens inrichten) ---- */
  const grid = new THREE.Group();
  grid.visible = false;
  scene.add(grid);
  const gridMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.16, depthWrite: false });
  const lineMat = new THREE.LineBasicMaterial({ color: 0x2f2a26, transparent: true, opacity: 0.14 });
  function drawGrid() {
    grid.clear();
    const zones = [...D.ZONES.out, ...(state.buildPaid?.hall && !state.construction?.hall ? D.ZONES.in : []), ...D.ZONES.tuin.filter((_, i) => state.expansion?.[i])];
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

  const selPos = () => (sel.kind === 'decor' ? { x: sel.p.x, z: sel.p.z } : LAYOUT.tables[sel.i].pos);
  const selItem = () => (sel.kind === 'decor' ? sel.p.item : 'table');
  const selIgnore = () => (sel.kind === 'decor' ? sel.p : 'table' + sel.i);
  function showSel(x, z, ok = true) {
    if (!sel) {
      ring.visible = aura.visible = false;
      entryMarks.forEach((m) => (m.visible = false));
      return;
    }
    const r = sel.kind === 'decor' ? D.decor(sel.p.item).r + 0.25 : 1.15;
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
    undo.push({ layout: (state.layout || []).map((p) => ({ ...p })), tablePos: JSON.parse(JSON.stringify(state.tablePos || {})), inv: { ...(state.G.inventory || {}) } });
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
    return best;
  }
  const handler = {
    down(e) {
      canvas.setPointerCapture?.(e.pointerId);
      const pt = groundAt(e);
      if (!pt) return;
      const hit = pickAt(pt);
      if (!hit) {
        sel = null;
        showSel();
        changed();
        return;
      }
      if (hit.kind === 'table' && sim.seats.some((s) => s.ti === hit.i && s.who)) {
        toast(t('edit.tableBusy'));
        return;
      }
      sel = hit;
      const p = selPos();
      drag = { sx: p.x, sz: p.z, ox: pt.x - p.x, oz: pt.z - p.z, moved: false, ok: true };
      audio.play('tap');
      showSel(p.x, p.z);
      changed();
    },
    move(e) {
      if (!drag || !sel) return;
      const pt = groundAt(e);
      if (!pt) return;
      const x = snap(pt.x - drag.ox),
        z = snap(pt.z - drag.oz);
      drag.moved = true;
      drag.x = x;
      drag.z = z;
      drag.ok = D.canPlace(state, selItem(), x, z, selIgnore());
      setObjPos(x, z);
      showSel(x, z, drag.ok);
    },
    up() {
      if (!drag || !sel) return (drag = null);
      if (drag.moved) {
        if (drag.ok) {
          snapshot();
          // terugzetten om de snapshot te laten kloppen, dan definitief verplaatsen
          commitPos(drag.x, drag.z);
          audio.play('pop');
        } else {
          setObjPos(drag.sx, drag.sz);
          showSel(drag.sx, drag.sz);
          audio.play('nope');
        }
      }
      drag = null;
      changed();
    },
  };
  function setObjPos(x, z) {
    if (sel.kind === 'decor') meshes.get(sel.p.uid)?.position.set(x, 0, z);
    else {
      tables[sel.i].position.set(x, 0, z);
      messes[sel.i].position.set(x, 0, z);
    }
  }
  function commitPos(x, z) {
    if (sel.kind === 'decor') {
      sel.p.x = x;
      sel.p.z = z;
      meshes.get(sel.p.uid)?.position.set(x, 0, z);
    } else {
      D.moveTable(sel.i, x, z);
      state.tablePos = state.tablePos || {};
      state.tablePos[sel.i] = [x, z];
      setObjPos(x, z);
    }
    D.touch(state);
    showSel(x, z);
  }

  /* ---- publieke acties ---- */
  const api = {
    get active() {
      return active;
    },
    get selection() {
      return sel;
    },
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
      sel = null;
      drag = null;
      showSel();
      grid.visible = false;
      rig.setOverride(null);
      rig.setView(api.prevView === 'inside' ? 'inside' : 'shop');
      changed();
    },
    rotate() {
      if (sel?.kind !== 'decor') return;
      snapshot();
      sel.p.rot = ((sel.p.rot || 0) + Math.PI / 2) % (Math.PI * 2);
      const g = meshes.get(sel.p.uid);
      if (g) gsap.to(g.rotation, { y: sel.p.rot, duration: 0.25 });
      D.touch(state);
      audio.play('tap');
    },
    store() {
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
      const center = rig.view === 'editInside' ? new THREE.Vector3(15.3, 0, 3.2) : new THREE.Vector3(0, 0, 6.5);
      for (let r = 0; r < 9; r += 0.5)
        for (let a = 0; a < Math.PI * 2; a += Math.PI / 8) {
          const x = snap(center.x + Math.cos(a) * r),
            z = snap(center.z + Math.sin(a) * r);
          if (!D.canPlace(state, id, x, z)) continue;
          snapshot();
          const p = D.placeDecor(state, id, x, z);
          if (!p) return false;
          const g = addMesh(p);
          gsap.from(g.scale, { x: 0.2, y: 0.2, z: 0.2, duration: 0.4, ease: 'back.out(2.5)' });
          sel = { kind: 'decor', p };
          showSel(x, z);
          audio.play('pop');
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
      // tafels terug
      const old = state.tablePos || {};
      state.tablePos = u.tablePos;
      for (const i of Object.keys(old)) if (!u.tablePos[i]) D.moveTable(+i, ...D.DEFAULT_TABLE_POS[i]);
      for (const [i, xz] of Object.entries(state.tablePos)) D.moveTable(+i, xz[0], xz[1]);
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
  };
  bus.on('built', () => api.redrawGrid());
  return api;
}
