// Camera-standpunten ("schermen") als startpunt; slepen = rondkijken, knijpen/scrollen = zoomen, tik = tik.
import * as THREE from 'three';

export function createCameraRig(camera, dom, views, { onTap, onStick }) {
  // views: { naam: { points: Vector3[], center: Vector3, elev?: (aspect) => graden } }
  const forced = +new URLSearchParams(location.search).get('cam');
  // ruimte voor de HUD: boven geldbalk + doel, onder de knoppen (in NDC, -1..1)
  const NDC_TOP = 0.74,
    NDC_BOTTOM = -0.7,
    NDC_SIDE = 1.0;
  const poses = {}; // naam -> { target, dist, elev }
  let current = Object.keys(views)[0];
  const cur = { target: new THREE.Vector3(), dist: 30, elev: 0.6 };
  let snapped = false;

  function place(target, dist, elev) {
    camera.position.set(target.x, target.y + Math.sin(elev) * dist, target.z + Math.cos(elev) * dist);
    camera.lookAt(target);
    camera.updateMatrixWorld();
  }

  function fitView(v) {
    const aspect = camera.aspect || 1;
    const deg = forced || (v.elev ? v.elev(aspect) : THREE.MathUtils.clamp(44 + (aspect - 0.45) * 10, 44, 52));
    const elev = THREE.MathUtils.degToRad(deg);
    const target = v.center.clone();
    const p = new THREE.Vector3();
    const fits = (dist) => {
      place(target, dist, elev);
      let minY = Infinity,
        maxY = -Infinity,
        ok = true;
      for (const c of v.points) {
        p.copy(c).project(camera);
        if (Math.abs(p.x) > NDC_SIDE) ok = false;
        minY = Math.min(minY, p.y);
        maxY = Math.max(maxY, p.y);
      }
      return { ok: ok && maxY - minY <= NDC_TOP - NDC_BOTTOM, minY, maxY };
    };
    let dist = 30;
    for (let iter = 0; iter < 4; iter++) {
      let lo = 4,
        hi = 150;
      for (let i = 0; i < 26; i++) {
        const mid = (lo + hi) / 2;
        if (fits(mid).ok) hi = mid;
        else lo = mid;
      }
      dist = hi;
      const r = fits(dist);
      const off = (r.minY + r.maxY) / 2 - (NDC_TOP + NDC_BOTTOM) / 2;
      const halfH = dist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      target.z -= (off * halfH) / Math.sin(elev);
    }
    return { target, dist, elev };
  }

  function fit() {
    camera.updateProjectionMatrix();
    for (const [k, v] of Object.entries(views)) poses[k] = fitView(v);
    if (!snapped) snap();
  }
  function snap() {
    const p = poses[current];
    cur.target.copy(p.target);
    cur.dist = p.dist;
    cur.elev = p.elev;
    place(cur.target, cur.dist, cur.elev);
    snapped = true;
  }

  function setView(name, instant = false) {
    if (!views[name]) return;
    current = name;
    pan.set(0, 0, 0);
    zoom = 1;
    if (instant) snap();
  }

  // ---- invoer: tikken, slepen = rondkijken (pannen), knijpen of scrollen = zoomen ----
  const pan = new THREE.Vector3();
  let zoom = 1;
  const ptrs = new Map();
  let down = null;
  let pinch = null;
  // inrichtmodus neemt de aanraking over als je een object pakt; anders kijk je rond
  let override = null;
  let overrideActive = false;
  const BOUNDS = { x1: -10, x2: 21, z1: -6, z2: 12 };
  function clampPan() {
    const p = poses[current];
    if (!p) return;
    pan.x = THREE.MathUtils.clamp(p.target.x + pan.x, BOUNDS.x1, BOUNDS.x2) - p.target.x;
    pan.z = THREE.MathUtils.clamp(p.target.z + pan.z, BOUNDS.z1, BOUNDS.z2) - p.target.z;
  }
  // tijdens de intro: niet rondkijken of zoomen (tikken mag wel)
  let lockView = false;
  const worldPerPx = () => (2 * cur.dist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / (dom.clientHeight || innerHeight);
  dom.addEventListener('pointerdown', (e) => {
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try {
      dom.setPointerCapture?.(e.pointerId);
    } catch {
      /* geen actieve aanwijzer */
    }
    if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()];
      if (!lockView) pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), zoom };
      if (overrideActive) override.up(e, true);
      overrideActive = false;
      down = null;
      return;
    }
    if (ptrs.size > 2) return;
    if (override && override.down(e) !== false) {
      overrideActive = true;
      return;
    }
    down = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, t: performance.now(), moved: 0 };
  });
  dom.addEventListener('pointermove', (e) => {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && ptrs.size >= 2) {
      const [a, b] = [...ptrs.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      zoom = THREE.MathUtils.clamp((pinch.zoom * pinch.d) / Math.max(20, d), 0.45, 1.6);
      return;
    }
    if (overrideActive) return override.move(e);
    if (!down) return;
    down.moved = Math.max(down.moved, Math.hypot(e.clientX - down.x, e.clientY - down.y));
    if (down.moved > 8 && !lockView) {
      const k = worldPerPx();
      pan.x -= (e.clientX - down.lx) * k;
      pan.z -= ((e.clientY - down.ly) * k) / Math.max(0.3, Math.sin(cur.elev));
      clampPan();
      cur.target.copy(poses[current].target).add(pan);
    }
    down.lx = e.clientX;
    down.ly = e.clientY;
  });
  function end(e, cancel) {
    ptrs.delete(e.pointerId);
    if (ptrs.size < 2) pinch = null;
    if (overrideActive) {
      overrideActive = false;
      return override.up(e, cancel);
    }
    if (down && !cancel && down.moved <= 8 && performance.now() - down.t < 600) onTap(e.clientX, e.clientY);
    down = null;
  }
  dom.addEventListener('pointerup', (e) => end(e, false));
  // geen "spookklik" na een tik met de vinger (die zou een net geopend paneel meteen weer sluiten)
  dom.addEventListener('touchend', (e) => e.cancelable && e.preventDefault(), { passive: false });
  dom.addEventListener('pointercancel', (e) => end(e, true));
  dom.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      if (lockView) return;
      zoom = THREE.MathUtils.clamp(zoom * (1 + e.deltaY * 0.0012), 0.45, 1.6);
    },
    { passive: false },
  );

  // vloeiend naar het gekozen standpunt (plus rondkijken en zoom)
  function update(dt) {
    const p = poses[current];
    if (!p) return;
    const a = 1 - Math.exp(-dt * 5);
    const tx = p.target.x + pan.x,
      tz = p.target.z + pan.z;
    cur.target.x += (tx - cur.target.x) * a;
    cur.target.y += (p.target.y - cur.target.y) * a;
    cur.target.z += (tz - cur.target.z) * a;
    cur.dist += (p.dist * zoom - cur.dist) * a;
    cur.elev += (p.elev - cur.elev) * a;
    place(cur.target, cur.dist, cur.elev);
  }

  return {
    setLock(v) {
      lockView = !!v;
      if (v) { pinch = null; }
    },
    fit,
    update,
    setView,
    setOverride(h) {
      override = h;
      overrideActive = false;
      down = null;
    },
    /** Camera terug naar het standaardbeeld van dit scherm. */
    recenter() {
      pan.set(0, 0, 0);
      zoom = 1;
    },
    get view() {
      return current;
    },
    get zoom() {
      return zoom;
    },
  };
}
