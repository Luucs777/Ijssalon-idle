// Kleine 3D-plaatjes voor de bouwwinkel: elk object één keer renderen naar een PNG (gecachet).
import * as THREE from 'three';

let renderer = null;
let scene = null;
let camera = null;
const cache = new Map();

function setup() {
  const c = document.createElement('canvas');
  c.width = c.height = 192;
  renderer = new THREE.WebGLRenderer({ canvas: c, alpha: true, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(192, 192, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xe6f6ff, 0xf3d6b4, 1.6));
  const sun = new THREE.DirectionalLight(0xfff0d6, 2.2);
  sun.position.set(4, 8, 6);
  scene.add(sun);
  camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
}

/** Geeft een data-URL terug van het object dat build() maakt. */
export function thumb(key, build) {
  if (cache.has(key)) return cache.get(key);
  try {
    if (!renderer) setup();
    const obj = build();
    obj.position.set(0, 0, 0);
    obj.rotation.set(0, -0.5, 0);
    const hits = [];
    obj.traverse((o) => o.userData?.tap && hits.push(o)); // onzichtbare tikvlakken niet meetellen
    hits.forEach((o) => o.parent?.remove(o));
    scene.add(obj);
    // alleen zichtbare delen meetellen
    obj.updateMatrixWorld(true);
    const box = new THREE.Box3();
    const vis = (o) => {
      for (let q = o; q; q = q.parent) if (!q.visible) return false;
      return true;
    };
    obj.traverse((o) => {
      if (o.isMesh && vis(o)) {
        o.geometry.computeBoundingBox();
        box.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld));
      }
    });
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const r = Math.max(size.x, size.y * 1.2, size.z) || 1;
    const d = r / (2 * Math.tan((camera.fov * Math.PI) / 360)) + r * 0.25;
    camera.position.set(center.x + d * 0.55, center.y + d * 0.6, center.z + d * 0.75);
    camera.lookAt(center);
    renderer.render(scene, camera);
    const url = renderer.domElement.toDataURL('image/png');
    scene.remove(obj);
    cache.set(key, url);
    return url;
  } catch {
    return '';
  }
}
