// Effetti grafici condivisi tra le scene: alone luminoso, sfera stellare, rumore deterministico JS.
import * as THREE from 'three';
import { NOISE3D } from './glsl.js';

const GLOW_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;
const GLOW_FRAG = /* glsl */ `
  uniform float uI, uTime, uRays; uniform vec3 uCol;
  varying vec2 vUv;
  void main() {
    vec2 d = vUv - 0.5;
    float r = length(d) * 2.0;
    float core = exp(-r * r * 60.0) * 1.2;
    float halo = exp(-r * 6.0) * 0.45;
    float ang = atan(d.y, d.x);
    float rays = pow(abs(cos(ang * 2.0)), 40.0) * exp(-r * 3.0) * 0.6 * uRays;
    float a = (core + halo + rays) * uI * (0.95 + 0.05 * sin(uTime * 7.0));
    a *= 1.0 - smoothstep(0.6, 1.0, r);
    gl_FragColor = vec4(min(uCol * a, vec3(2.0)), 1.0);
  }
`;

// alone billboard: va orientato verso la camera a ogni frame con faceCamera()
export function makeGlow(color, rays = 1) {
  const m = new THREE.ShaderMaterial({
    vertexShader: GLOW_VERT, fragmentShader: GLOW_FRAG,
    uniforms: { uI: { value: 0 }, uCol: { value: new THREE.Color(color) }, uTime: { value: 0 }, uRays: { value: rays } },
    transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m);
  mesh.frustumCulled = false;
  mesh.renderOrder = 10;
  return mesh;
}

export function setGlow(mesh, camera, intensity, size, t) {
  mesh.visible = intensity > 0.001;
  if (!mesh.visible) return;
  mesh.material.uniforms.uI.value = intensity;
  mesh.material.uniforms.uTime.value = t;
  mesh.scale.setScalar(size);
  // orientamento rispetto alla camera anche se il genitore è ruotato
  const pq = new THREE.Quaternion();
  if (mesh.parent) mesh.parent.getWorldQuaternion(pq);
  mesh.quaternion.copy(pq.invert().multiply(camera.quaternion));
}

// sfera stellare con granulazione animata
const STAR_VERT = /* glsl */ `
  varying vec3 vN; varying vec3 vP; varying vec3 vView;
  void main() {
    vN = normalize(normalMatrix * normal); vP = position;
    vec4 mv = modelViewMatrix * vec4(position, 1.0); vView = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;
const STAR_FRAG = /* glsl */ `
  ${NOISE3D}
  uniform vec3 uA, uB; uniform float uI, uTime, uLava;
  varying vec3 vN; varying vec3 vP; varying vec3 vView;
  void main() {
    vec3 p = normalize(vP);
    float n = snoise(p * 3.0 + uTime * 0.15) * 0.5 + snoise(p * 9.0 - uTime * 0.3) * 0.3 + snoise(p * 22.0 + uTime * 0.5) * 0.2;
    float limb = pow(max(dot(vN, vView), 0.0), 0.45);
    vec3 col = mix(uB, uA, clamp(0.55 + n * 0.6, 0.0, 1.0));
    // modalità lava (protopianeta): crepe luminose su crosta scura
    float cr = smoothstep(0.15, 0.0, abs(n));
    vec3 lava = mix(vec3(0.08, 0.03, 0.02), uA * 1.6, cr) + uB * 0.15;
    col = mix(col * (0.6 + 0.6 * limb), lava * (0.5 + 0.5 * limb), uLava);
    gl_FragColor = vec4(col * uI, 1.0);
  }
`;

export function makeStarSphere(colA, colB, segments = 64) {
  const m = new THREE.ShaderMaterial({
    vertexShader: STAR_VERT, fragmentShader: STAR_FRAG,
    uniforms: { uA: { value: new THREE.Color(colA) }, uB: { value: new THREE.Color(colB) },
                uI: { value: 1 }, uTime: { value: 0 }, uLava: { value: 0 } },
  });
  return new THREE.Mesh(new THREE.SphereGeometry(1, segments, Math.round(segments * 0.75)), m);
}

// rumore a valori 3D deterministico (per generare geometrie in JS)
export function valueNoise3(seed = 1) {
  const perm = new Uint8Array(512);
  let s = seed >>> 0;
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const p = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
  const vals = new Float32Array(256).map(() => rnd() * 2 - 1);
  const h = (x, y, z) => vals[perm[(perm[(perm[x & 255] + y) & 511] + z) & 511]];
  const sm = (t) => t * t * (3 - 2 * t);
  const lerp = (a, b, t) => a + (b - a) * t;
  const n3 = (x, y, z) => {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
    const xf = sm(x - xi), yf = sm(y - yi), zf = sm(z - zi);
    return lerp(
      lerp(lerp(h(xi, yi, zi), h(xi + 1, yi, zi), xf), lerp(h(xi, yi + 1, zi), h(xi + 1, yi + 1, zi), xf), yf),
      lerp(lerp(h(xi, yi, zi + 1), h(xi + 1, yi, zi + 1), xf), lerp(h(xi, yi + 1, zi + 1), h(xi + 1, yi + 1, zi + 1), xf), yf), zf);
  };
  return (x, y, z, oct = 4) => {
    let v = 0, a = 0.5, f = 1;
    for (let i = 0; i < oct; i++) { v += a * n3(x * f, y * f, z * f); f *= 2.03; a *= 0.5; }
    return v;
  };
}
