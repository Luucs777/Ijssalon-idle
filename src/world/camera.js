// Vaste camera-standpunten ("schermen"): de zaak met terras, en de straat. Geen volgen of zoomen.
// Duim slepen = joystick, korte tik = tik. Wisselen tussen schermen gaat met een vloeiende overgang.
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
    const deg = forced || (v.elev ? v.elev(aspect) : THREE.MathUtils.clamp(33 + (aspect - 0.45) * 12, 33, 42));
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
    if (instant) snap();
  }

  // ---- invoer ----
  let down = null;
  let pointerId = null;
  const STICK_R = 56; // px: zo ver moet je duim voor volle snelheid

  // inrichtmodus neemt de aanraking over (selecteren en slepen)
  let override = null;
  dom.addEventListener('pointerdown', (e) => {
    if (override) return override.down(e);
    if (pointerId != null) return; // tweede vinger negeren
    pointerId = e.pointerId;
    dom.setPointerCapture?.(e.pointerId);
    down = { x: e.clientX, y: e.clientY, t: performance.now(), moved: 0, stick: false };
  });
  dom.addEventListener('pointermove', (e) => {
    if (override) return override.move(e);
    if (e.pointerId !== pointerId || !down) return;
    const dx = e.clientX - down.x,
      dy = e.clientY - down.y;
    down.moved = Math.max(down.moved, Math.hypot(dx, dy));
    if (down.moved > 10) down.stick = true;
    if (down.stick) {
      const len = Math.hypot(dx, dy);
      const k = Math.min(1, len / STICK_R) / Math.max(len, 1e-6);
      onStick({ x: dx * k, y: dy * k }, { x: down.x, y: down.y }, { x: e.clientX, y: e.clientY });
    }
  });
  function end(e, cancel) {
    if (e.pointerId !== pointerId) return;
    pointerId = null;
    if (down) {
      if (down.stick) onStick(null);
      else if (!cancel && performance.now() - down.t < 600) onTap(e.clientX, e.clientY);
    }
    down = null;
  }
  dom.addEventListener('pointerup', (e) => (override ? override.up(e) : end(e, false)));
  dom.addEventListener('pointercancel', (e) => (override ? override.up(e, true) : end(e, true)));

  // vloeiend naar het gekozen standpunt
  function update(dt) {
    const p = poses[current];
    if (!p) return;
    const a = 1 - Math.exp(-dt * 5);
    cur.target.lerp(p.target, a);
    cur.dist += (p.dist - cur.dist) * a;
    cur.elev += (p.elev - cur.elev) * a;
    place(cur.target, cur.dist, cur.elev);
  }

  return {
    fit,
    update,
    setView,
    setOverride(h) {
      override = h;
      pointerId = null;
      down = null;
    },
    get view() {
      return current;
    },
  };
}
