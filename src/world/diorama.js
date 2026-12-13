// Diorama-look: de wereld eerst naar een beeld, daarna boven en onder zacht wazig (tilt-shift),
// een warm zweempje en een lichte vignet. De zaak in het midden blijft scherp.
import * as THREE from 'three';

const VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const FRAG = `
uniform sampler2D tDiffuse; uniform vec2 px; uniform float focus; uniform float band; uniform float maxR; uniform float warm;
varying vec2 vUv;
const int N = 12;
void main(){
  float d = abs(vUv.y - focus);
  float k = smoothstep(band, band + 0.32, d);
  vec4 c = texture2D(tDiffuse, vUv);
  if (k > 0.01) {
    vec4 acc = c; float wsum = 1.0;
    for (int i = 0; i < N; i++) {
      float a = float(i) * 2.39996;
      float r = sqrt(float(i) + 0.5) / sqrt(float(N));
      vec2 o = vec2(cos(a), sin(a)) * r * maxR * k * px;
      acc += texture2D(tDiffuse, vUv + o); wsum += 1.0;
    }
    c = acc / wsum;
  }
  // warm zweempje en zachte vignet
  c.rgb = mix(c.rgb, c.rgb * vec3(1.035, 1.0, 0.95), warm);
  vec2 q = vUv - 0.5;
  c.rgb *= 1.0 - dot(q, q) * 0.28;
  gl_FragColor = vec4(c.rgb, 1.0);
  #include <colorspace_fragment>
}`;

export function createDiorama(renderer) {
  const size = new THREE.Vector2();
  const rt = new THREE.WebGLRenderTarget(2, 2, { samples: 4, type: THREE.UnsignedByteType });
  const mat = new THREE.ShaderMaterial({
    uniforms: { tDiffuse: { value: rt.texture }, px: { value: new THREE.Vector2(1, 1) }, focus: { value: 0.56 }, band: { value: 0.17 }, maxR: { value: 7 }, warm: { value: 0.6 } },
    vertexShader: VERT,
    fragmentShader: FRAG,
    depthTest: false,
    depthWrite: false,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  const scene = new THREE.Scene();
  scene.add(quad);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  function sync() {
    renderer.getDrawingBufferSize(size);
    if (rt.width !== size.x || rt.height !== size.y) {
      rt.setSize(size.x, size.y);
      mat.uniforms.px.value.set(1 / size.x, 1 / size.y);
      mat.uniforms.maxR.value = 3.2 * renderer.getPixelRatio();
    }
  }
  return {
    /** Scène tekenen met het diepte-effect. */
    render(world, camera, opts = {}) {
      sync();
      mat.uniforms.band.value = opts.band ?? 0.17;
      renderer.setRenderTarget(rt);
      renderer.render(world, camera);
      renderer.setRenderTarget(null);
      renderer.render(scene, cam);
    },
  };
}
