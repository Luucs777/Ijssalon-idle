// Vaste schuine camera die je poppetje volgt als je inzoomt. Duim slepen = joystick, knijpen/scrollen = zoomen, korte tik = tik.
import * as THREE from 'three';

export function createCameraRig(camera, dom, points, center, { onTap, onStick }) {
  // staand scherm: lagere camera (meer 3D, vult de hoogte); liggend: hoger
  let elevation = THREE.MathUtils.degToRad(52);
  const dir = new THREE.Vector3();
  function setElevation() {
    const aspect = camera.aspect || 1;
    // staand scherm: schuiner (meer van de zijkant), liggend iets hoger. ?cam=graden om te testen
    const forced = +new URLSearchParams(location.search).get('cam');
    const deg = forced || THREE.MathUtils.clamp(33 + (aspect - 0.45) * 12, 33, 42);
    elevation = THREE.MathUtils.degToRad(deg);
    dir.set(0, Math.sin(elevation), Math.cos(elevation));
  }
  const baseTarget = center.clone();
  const pan = new THREE.Vector2(0, 0); // x, z
  let zoom = 0.74; // < 1 = dichterbij; standaard dicht op je poppetje (zoals in arcade-idle games)
  let fitDist = 30;
  const ZOOM_MIN = 0.42,
    ZOOM_MAX = 1.05;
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
    pan.x = THREE.MathUtils.clamp(pan.x, -PAN_X, PAN_X);
    pan.y = THREE.MathUtils.clamp(pan.y, PAN_Z_MIN, PAN_Z_MAX);
    place(fitDist * zoom);
  }

  // ---- invoer ----
  const pointers = new Map();
  let down = null;
  let pinchStart = null;
  const STICK_R = 56; // px: zo ver moet je duim voor volle snelheid

  dom.addEventListener('pointerdown', (e) => {
    dom.setPointerCapture?.(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) down = { x: e.clientX, y: e.clientY, t: performance.now(), moved: 0, stick: false };
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinchStart = { d: Math.hypot(a.x - b.x, a.y - b.y), zoom };
      if (down?.stick) onStick(null);
      if (down) down.moved = 999;
      down = null;
    }
  });

  dom.addEventListener('pointermove', (e) => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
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
      const dx = e.clientX - down.x,
        dy = e.clientY - down.y;
      down.moved = Math.max(down.moved, Math.hypot(dx, dy));
      if (down.moved > 10) down.stick = true;
      if (down.stick) {
        const len = Math.hypot(dx, dy);
        const k = Math.min(1, len / STICK_R) / Math.max(len, 1e-6);
        onStick({ x: dx * k, y: dy * k }, { x: down.x, y: down.y }, { x: e.clientX, y: e.clientY });
      }
    }
  });

  function end(e) {
    if (!pointers.has(e.pointerId)) return;
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinchStart = null;
    if (down && pointers.size === 0) {
      if (down.stick) onStick(null);
      else if (performance.now() - down.t < 600) onTap(e.clientX, e.clientY);
      down = null;
    }
  }
  dom.addEventListener('pointerup', end);
  dom.addEventListener('pointercancel', (e) => {
    pointers.delete(e.pointerId);
    if (down?.stick) onStick(null);
    down = null;
    pinchStart = null;
  });

  // camera volgt het poppetje, sterker naarmate je verder inzoomt
  const follow = new THREE.Vector2();
  function update(dt, pos) {
    // ingezoomd: volledig volgen; helemaal uitgezoomd: overzicht van het hele plein
    const k = THREE.MathUtils.clamp((1 - zoom) / 0.45, 0, 1);
    follow.set((pos.x - baseTarget.x) * k, (pos.z - 1.2 - baseTarget.z) * k);
    const a = 1 - Math.exp(-dt * 4);
    pan.x += (follow.x - pan.x) * a;
    pan.y += (follow.y - pan.y) * a;
    apply();
  }

  dom.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      zoom = THREE.MathUtils.clamp(zoom * (e.deltaY > 0 ? 1.08 : 0.93), ZOOM_MIN, ZOOM_MAX);
      apply();
    },
    { passive: false },
  );

  return { fit, apply, update };
}
