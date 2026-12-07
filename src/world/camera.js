// Vaste schuine camera; slepen om te schuiven, knijpen/scrollen om te zoomen. Korte tik = tik.
import * as THREE from 'three';

export function createCameraRig(camera, dom, points, center, onTap) {
  // staand scherm: lagere camera (meer 3D, vult de hoogte); liggend: hoger
  let elevation = THREE.MathUtils.degToRad(52);
  const dir = new THREE.Vector3();
  function setElevation() {
    const aspect = camera.aspect || 1;
    const deg = THREE.MathUtils.clamp(40 + (aspect - 0.45) * 18, 40, 54);
    elevation = THREE.MathUtils.degToRad(deg);
    dir.set(0, Math.sin(elevation), Math.cos(elevation));
  }
  const baseTarget = center.clone();
  const pan = new THREE.Vector2(0, 0); // x, z
  let zoom = 1; // < 1 = dichterbij
  let fitDist = 30;
  const ZOOM_MIN = 0.45,
    ZOOM_MAX = 1.15;
  const PAN_X = 4.5,
    PAN_Z_MIN = -3.5,
    PAN_Z_MAX = 4;

  const corners = points;
  // ruimte voor de HUD: boven geldbalk, onder de knoppen (in NDC, -1..1)
  const NDC_TOP = 0.8,
    NDC_BOTTOM = -0.7,
    NDC_SIDE = 0.97;

  function place(dist) {
    const target = baseTarget.clone().add(new THREE.Vector3(pan.x, 0, pan.y));
    camera.position.copy(target).addScaledVector(dir, dist);
    camera.lookAt(target);
    camera.updateMatrixWorld();
  }

  function fit() {
    setElevation();
    baseTarget.copy(center);
    // zoek de afstand waarop alles net in beeld past, en centreer verticaal tussen de HUD-balken
    const savedPan = pan.clone();
    pan.set(0, 0);
    camera.updateProjectionMatrix();
    const v = new THREE.Vector3();
    const fits = (dist) => {
      place(dist);
      let minY = Infinity,
        maxY = -Infinity,
        ok = true;
      for (const c of corners) {
        v.copy(c).project(camera);
        if (Math.abs(v.x) > NDC_SIDE) ok = false;
        minY = Math.min(minY, v.y);
        maxY = Math.max(maxY, v.y);
      }
      return { ok: ok && maxY - minY <= NDC_TOP - NDC_BOTTOM, minY, maxY };
    };
    for (let iter = 0; iter < 4; iter++) {
      let lo = 4,
        hi = 150;
      for (let i = 0; i < 26; i++) {
        const mid = (lo + hi) / 2;
        if (fits(mid).ok) hi = mid;
        else lo = mid;
      }
      fitDist = hi;
      const r = fits(fitDist);
      const want = (NDC_TOP + NDC_BOTTOM) / 2;
      const off = (r.minY + r.maxY) / 2 - want;
      const halfH = fitDist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      baseTarget.z -= (off * halfH) / Math.sin(elevation);
    }
    pan.copy(savedPan);
    apply();
  }

  function apply() {
    pan.x = THREE.MathUtils.clamp(pan.x, -PAN_X * (1.2 - zoom), PAN_X * (1.2 - zoom));
    pan.y = THREE.MathUtils.clamp(pan.y, PAN_Z_MIN * (1.2 - zoom), PAN_Z_MAX * (1.2 - zoom));
    place(fitDist * zoom);
  }

  // ---- invoer ----
  const pointers = new Map();
  let down = null;
  let pinchStart = null;

  function worldPerPixel() {
    const dist = fitDist * zoom;
    return (2 * dist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / dom.clientHeight;
  }

  dom.addEventListener('pointerdown', (e) => {
    dom.setPointerCapture?.(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) down = { x: e.clientX, y: e.clientY, t: performance.now(), moved: 0 };
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinchStart = { d: Math.hypot(a.x - b.x, a.y - b.y), zoom };
      if (down) down.moved = 999;
    }
  });

  dom.addEventListener('pointermove', (e) => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x,
      dy = e.clientY - p.y;
    p.x = e.clientX;
    p.y = e.clientY;
    if (pointers.size === 2 && pinchStart) {
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      zoom = THREE.MathUtils.clamp((pinchStart.zoom * pinchStart.d) / Math.max(20, d), ZOOM_MIN, ZOOM_MAX);
      apply();
      return;
    }
    if (down) {
      down.moved += Math.abs(dx) + Math.abs(dy);
      if (down.moved > 10) {
        const k = worldPerPixel();
        pan.x -= dx * k;
        pan.y -= (dy * k) / Math.sin(elevation);
        apply();
      }
    }
  });

  function end(e) {
    if (!pointers.has(e.pointerId)) return;
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinchStart = null;
    if (down && pointers.size === 0) {
      if (down.moved <= 10 && performance.now() - down.t < 600) onTap(e.clientX, e.clientY);
      down = null;
    }
  }
  dom.addEventListener('pointerup', end);
  dom.addEventListener('pointercancel', (e) => {
    pointers.delete(e.pointerId);
    down = null;
    pinchStart = null;
  });

  dom.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      zoom = THREE.MathUtils.clamp(zoom * (e.deltaY > 0 ? 1.08 : 0.93), ZOOM_MIN, ZOOM_MAX);
      apply();
    },
    { passive: false },
  );

  return { fit, apply };
}
