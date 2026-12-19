// Libreria di creature e piante procedurali (low-poly stilizzate, regia "documentaria").
// Ogni costruttore restituisce un THREE.Group con userData.animate(t, k) per il movimento.
import * as THREE from 'three';

// materiali condivisi per colore: permettono di unire le geometrie (poche chiamate di disegno)
const MATS = new Map();
const std = (color, o = {}) => {
  const key = color + JSON.stringify(o);
  if (!MATS.has(key)) { const { rough, ...rest } = o; MATS.set(key, new THREE.MeshStandardMaterial({ color, roughness: rough ?? 0.75, metalness: 0, ...rest })); }
  return MATS.get(key);
};
const mesh = (g, m, pos, rot, scl) => {
  const x = new THREE.Mesh(g, m);
  if (pos) x.position.set(...pos);
  if (rot) x.rotation.set(...rot);
  if (scl) x.scale.set(...scl);
  return x;
};
const SPH = new THREE.SphereGeometry(1, 20, 14);
const CAP = new THREE.CapsuleGeometry(1, 1, 6, 12);
const CYL = new THREE.CylinderGeometry(1, 1, 1, 10);
const CONE = new THREE.ConeGeometry(1, 1, 10);

// profilo fusiforme lungo z (testa a +z)
function fusiform(len, rad, n = 16, tail = 0.08) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const r = rad * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.8)), 0.9) + (t > 0.9 ? 0 : tail * rad * (1 - t));
    pts.push(new THREE.Vector2(Math.max(0.001, r), (t - 0.5) * len));
  }
  const g = new THREE.LatheGeometry(pts, 18);
  g.rotateX(Math.PI / 2);
  return g;
}

function finGeo(w, h) {
  const s = new THREE.Shape();
  s.moveTo(0, 0); s.quadraticCurveTo(w * 0.2, h * 0.9, w, h); s.quadraticCurveTo(w * 0.7, h * 0.3, w * 0.9, 0); s.lineTo(0, 0);
  return new THREE.ShapeGeometry(s, 6);
}

// ------------------------------------------------------------------ trilobite
export function trilobite(color = '#7a6450') {
  const G = new THREE.Group(), m = std(color, { rough: 0.6 }), dark = std('#3a2e24');
  G.add(mesh(SPH, m, [0, 0.08, 0.95], null, [0.75, 0.2, 0.5]));               // cefalo
  G.add(mesh(SPH, dark, [0.32, 0.22, 1.05], null, [0.09, 0.07, 0.09]));        // occhi
  G.add(mesh(SPH, dark, [-0.32, 0.22, 1.05], null, [0.09, 0.07, 0.09]));
  for (let i = 0; i < 9; i++) {                                                 // torace segmentato
    const w = 0.62 - i * 0.025;
    const s = mesh(CAP, m, [0, 0.08, 0.55 - i * 0.13], [0, 0, Math.PI / 2], [0.07, w, 0.07]);
    G.add(s);
    G.add(mesh(SPH, m, [0, 0.14, 0.55 - i * 0.13], null, [0.13, 0.08, 0.07]));  // asse centrale
  }
  G.add(mesh(SPH, m, [0, 0.07, -0.75], null, [0.42, 0.13, 0.3]));              // pigidio
  [-1, 1].forEach((sx) => G.add(mesh(CONE, m, [0.66 * sx, 0.05, 0.62], [-Math.PI / 2, 0, 0.25 * sx], [0.05, 0.6, 0.05]))); // spine genali
  G.userData.animate = (t) => { G.children.forEach((c, i) => { if (i > 2 && i < 21) c.position.y = 0.08 + Math.sin(t * 6 + i) * 0.005; }); };
  return G;
}

// ------------------------------------------------------------------ anomalocaride
export function anomalocaris(color = '#a8543a') {
  const G = new THREE.Group(), m = std(color, { rough: 0.55 }), flapM = std('#c87a5a', { side: THREE.DoubleSide, rough: 0.5 });
  const segs = [], flaps = [];
  for (let i = 0; i < 11; i++) {
    const t = i / 10, r = 0.32 * (1 - t * 0.55);
    const s = mesh(SPH, m, [0, 0, 1.4 - i * 0.3], null, [r * 1.25, r * 0.55, 0.22]);
    G.add(s); segs.push(s);
    [-1, 1].forEach((sx) => {
      const f = new THREE.Mesh(new THREE.CircleGeometry(1, 16), flapM);
      f.scale.set(0.42 * (1 - t * 0.4), 0.16, 1); f.position.set(sx * (r * 1.2 + 0.3), 0, 1.4 - i * 0.3);
      f.rotation.x = -Math.PI / 2; f.userData = { sx, i };
      G.add(f); flaps.push(f);
    });
  }
  G.add(mesh(SPH, m, [0, 0.05, 1.75], null, [0.32, 0.22, 0.3]));               // testa
  [-1, 1].forEach((sx) => {
    G.add(mesh(CYL, m, [sx * 0.28, 0.25, 1.8], [0, 0, sx * 0.6], [0.03, 0.3, 0.03]));
    G.add(mesh(SPH, std('#1a1410'), [sx * 0.4, 0.36, 1.8], null, [0.1, 0.1, 0.1]));    // occhi peduncolati
    const arm = new THREE.Group();                                                     // appendici frontali
    for (let k = 0; k < 9; k++) arm.add(mesh(SPH, m, [0, -k * k * 0.012, k * 0.11], null, [0.06 - k * 0.003, 0.06 - k * 0.003, 0.08]));
    arm.position.set(sx * 0.15, -0.08, 1.95); arm.rotation.x = 0.3;
    G.add(arm); G.userData['arm' + sx] = arm;
  });
  [[-1, 0.2], [1, 0.2], [-1, -0.2], [1, -0.2]].forEach(([sx, a]) => {                // ventaglio caudale
    const f = new THREE.Mesh(new THREE.CircleGeometry(1, 12), flapM);
    f.scale.set(0.18, 0.4, 1); f.position.set(sx * 0.15, a * 0.2, -1.75); f.rotation.set(-Math.PI / 2, 0, sx * 0.5);
    G.add(f);
  });
  G.userData.animate = (t) => {
    flaps.forEach((f) => { const { sx, i } = f.userData; f.rotation.y = sx * Math.sin(t * 5 - i * 0.6) * 0.45; f.position.y = Math.sin(t * 5 - i * 0.6) * 0.05; });
    segs.forEach((s, i) => (s.position.x = Math.sin(t * 2.5 - i * 0.35) * 0.04 * i));
    [-1, 1].forEach((sx) => (G.userData['arm' + sx].rotation.x = 0.3 + Math.sin(t * 1.3) * 0.25));
  };
  return G;
}

// ------------------------------------------------------------------ pesci
export function fish(o = {}) {
  const len = o.len || 2, rad = o.rad || 0.32, G = new THREE.Group();
  const m = std(o.color || '#8a9aa0', { rough: 0.45, metalness: 0.15 });
  const body = new THREE.Mesh(fusiform(len, rad), m); G.add(body);
  const finM = std(o.fin || '#5a6a70', { side: THREE.DoubleSide, transparent: true, opacity: 0.85 });
  const tail = new THREE.Mesh(finGeo(len * 0.35, len * 0.25), finM);
  tail.geometry.translate(0, -len * 0.12, 0);
  const tailPivot = new THREE.Group(); tailPivot.position.z = -len * 0.48; tail.rotation.set(0, -Math.PI / 2, 0); tailPivot.add(tail); G.add(tailPivot);
  const dorsal = new THREE.Mesh(finGeo(len * 0.25, len * 0.18), finM); dorsal.rotation.y = -Math.PI / 2; dorsal.position.set(0, rad * 0.8, 0.0); G.add(dorsal);
  [-1, 1].forEach((sx) => { const p = new THREE.Mesh(finGeo(len * 0.18, len * 0.1), finM); p.rotation.set(0.4, sx * 2.2, 0); p.position.set(sx * rad * 0.8, -rad * 0.4, len * 0.18); G.add(p); });
  if (o.armor) {                                                                // placche cefaliche (Dunkleosteus)
    const am = std(o.armor, { rough: 0.5 });
    G.add(mesh(SPH, am, [0, 0.03 * len, len * 0.3], null, [rad * 1.08, rad * 1.0, len * 0.24]));
    G.add(mesh(SPH, std('#1a1614'), [rad * 0.7, rad * 0.35, len * 0.38], null, [0.06 * len, 0.06 * len, 0.06 * len]));
    G.add(mesh(SPH, std('#1a1614'), [-rad * 0.7, rad * 0.35, len * 0.38], null, [0.06 * len, 0.06 * len, 0.06 * len]));
    const jaw = mesh(SPH, am, [0, -rad * 0.5, len * 0.34], null, [rad * 0.9, rad * 0.35, len * 0.16]); G.add(jaw); G.userData.jaw = jaw;
  } else {
    G.add(mesh(SPH, std('#101010'), [rad * 0.6, rad * 0.25, len * 0.36], null, [0.04 * len, 0.04 * len, 0.04 * len]));
    G.add(mesh(SPH, std('#101010'), [-rad * 0.6, rad * 0.25, len * 0.36], null, [0.04 * len, 0.04 * len, 0.04 * len]));
  }
  G.userData.animate = (t, k = 1) => {
    tailPivot.rotation.y = Math.sin(t * 6 * k) * 0.45;
    body.rotation.y = Math.sin(t * 6 * k + 1.2) * 0.06;
    if (G.userData.jaw) G.userData.jaw.rotation.x = Math.max(0, Math.sin(t * 0.9)) * 0.35;
  };
  return G;
}

// geometria unica per banchi istanziati
export function fishGeometry(len = 0.6, rad = 0.09) {
  const body = fusiform(len, rad, 10);
  const tail = finGeo(len * 0.35, len * 0.25); tail.translate(0, -len * 0.12, 0); tail.rotateY(-Math.PI / 2); tail.translate(0, 0, -len * 0.48);
  const pos = [...body.toNonIndexed().attributes.position.array, ...tail.toNonIndexed().attributes.position.array];
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  return g;
}

// ------------------------------------------------------------------ Tiktaalik
export function tiktaalik(color = '#6a7a54') {
  const G = new THREE.Group(), m = std(color, { rough: 0.6 }), belly = std('#a8a07a');
  const body = new THREE.Mesh(fusiform(2.6, 0.32, 18, 0.12), m); body.scale.set(1.15, 0.75, 1); G.add(body);
  G.add(mesh(SPH, m, [0, 0.0, 1.35], null, [0.42, 0.17, 0.48]));                 // testa piatta da coccodrillo
  G.add(mesh(SPH, belly, [0, -0.13, 1.3], null, [0.36, 0.08, 0.42]));
  [-1, 1].forEach((sx) => G.add(mesh(SPH, std('#14120e'), [sx * 0.2, 0.15, 1.5], null, [0.06, 0.06, 0.06])));   // occhi in alto
  const front = [], back = [];
  [-1, 1].forEach((sx) => {
    const f = new THREE.Group(); f.position.set(sx * 0.36, -0.12, 0.75);
    f.add(mesh(CAP, m, [sx * 0.18, -0.08, 0.05], [0.3, 0, sx * 1.1], [0.07, 0.22, 0.07]));
    f.add(mesh(SPH, m, [sx * 0.42, -0.2, 0.12], null, [0.16, 0.04, 0.12]));
    G.add(f); front.push(f);
    const b = new THREE.Group(); b.position.set(sx * 0.26, -0.12, -0.45);
    b.add(mesh(SPH, m, [sx * 0.18, -0.06, -0.05], null, [0.18, 0.04, 0.1]));
    G.add(b); back.push(b);
  });
  const tail = new THREE.Mesh(finGeo(0.9, 0.5), std('#5a6a48', { side: THREE.DoubleSide }));
  tail.rotation.y = -Math.PI / 2; tail.position.z = -1.25; tail.geometry.translate(0, -0.25, 0); G.add(tail);
  G.userData.animate = (t, push = 1) => {
    const s = Math.sin(t * 1.4);
    front.forEach((f, i) => (f.rotation.x = -0.4 + s * 0.35 * push * (i ? 1 : -1)));
    body.rotation.y = Math.sin(t * 1.4) * 0.05;
    tail.rotation.x = Math.sin(t * 2) * 0.15;
  };
  return G;
}

// ------------------------------------------------------------------ libellula gigante (Meganeura)
const WING_MAT = new THREE.ShaderMaterial({
  side: THREE.DoubleSide, transparent: true, depthWrite: false,
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: `varying vec2 vUv; void main(){ vec2 q = vUv; float e = 1.0 - pow(abs(q.y - 0.5) * 2.0, 2.0) / max(1.0 - pow(q.x, 3.0), 0.01);
    if (e < 0.0) discard; float v = smoothstep(0.03, 0.0, abs(fract(q.x * 14.0) - 0.5) * 0.2) + smoothstep(0.015, 0.0, abs(fract(q.y * 7.0 + q.x * 3.0) - 0.5) * 0.1);
    gl_FragColor = vec4(vec3(0.75, 0.72, 0.6) + v * 0.2, 0.22 + v * 0.35); }`,
});
export function meganeura() {
  const G = new THREE.Group(), m = std('#3a4a3a', { rough: 0.4, metalness: 0.2 });
  G.add(mesh(SPH, m, [0, 0, 0.1], null, [0.09, 0.09, 0.16]));
  G.add(mesh(SPH, std('#2a5a4a', { rough: 0.2, metalness: 0.3 }), [0, 0.02, 0.3], null, [0.1, 0.08, 0.08]));
  for (let i = 0; i < 9; i++) G.add(mesh(CYL, m, [0, 0, -0.05 - i * 0.1], [Math.PI / 2, 0, 0], [0.035 - i * 0.002, 0.1, 0.035 - i * 0.002]));
  const wings = [];
  [[1, 0.14], [-1, 0.14], [1, 0.0], [-1, 0.0]].forEach(([sx, z], k) => {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.08), WING_MAT);
    w.geometry.translate(0.18, 0, 0);
    const piv = new THREE.Group(); piv.position.set(sx * 0.06, 0.06, z); piv.add(w); piv.rotation.x = -Math.PI / 2; piv.scale.x = sx;
    G.add(piv); wings.push([piv, k]);
  });
  G.scale.setScalar(2.2); // scena in decimetri: ~70 cm di apertura alare × fattore regia
  G.userData.animate = (t) => wings.forEach(([p, k]) => (p.rotation.y = Math.sin(t * 22 + (k > 1 ? 1.3 : 0)) * 0.6));
  return G;
}

// ------------------------------------------------------------------ Dimetrodon
export function dimetrodon() {
  const G = new THREE.Group(), m = std('#7a5a3e', { rough: 0.7 }), sailM = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `varying vec2 vUv; void main(){ float spine = smoothstep(0.08, 0.0, abs(fract(vUv.x * 16.0) - 0.5));
      float top = sin(vUv.x * 3.14159) * 0.95; if (vUv.y > top) discard;
      vec3 c = mix(vec3(0.55, 0.28, 0.16), vec3(0.85, 0.55, 0.32), vUv.y) * (0.75 + 0.35 * spine);
      gl_FragColor = vec4(c, 1.0); }`,
  });
  const body = new THREE.Mesh(fusiform(2.2, 0.38, 16, 0.1), m); body.scale.set(1, 0.85, 1); body.position.y = 0.55; G.add(body);
  const sail = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.25, 16, 4), sailM);
  sail.geometry.translate(0, 0.62, 0); sail.rotation.y = Math.PI / 2; sail.position.set(0, 0.8, -0.05); G.add(sail);
  G.add(mesh(SPH, m, [0, 0.62, 1.3], null, [0.24, 0.24, 0.36]));
  G.add(mesh(SPH, m, [0, 0.5, 1.45], null, [0.18, 0.12, 0.3]));
  const tail = new THREE.Group(); tail.position.set(0, 0.5, -1.05);
  for (let i = 0; i < 10; i++) tail.add(mesh(SPH, m, [0, -i * 0.02, -i * 0.16], null, [0.13 - i * 0.011, 0.13 - i * 0.011, 0.12]));
  G.add(tail);
  const legs = [];
  [[1, 0.55], [-1, 0.55], [1, -0.55], [-1, -0.55]].forEach(([sx, z], k) => {
    const L = new THREE.Group(); L.position.set(sx * 0.3, 0.45, z);
    L.add(mesh(CAP, m, [sx * 0.22, -0.02, 0], [0, 0, sx * 1.2], [0.08, 0.15, 0.08]));
    L.add(mesh(CAP, m, [sx * 0.42, -0.22, 0], [0, 0, 0], [0.07, 0.14, 0.07]));
    G.add(L); legs.push([L, k]);
  });
  G.userData.animate = (t) => {
    legs.forEach(([L, k]) => (L.rotation.y = Math.sin(t * 2.2 + (k === 0 || k === 3 ? 0 : Math.PI)) * 0.35));
    tail.rotation.y = Math.sin(t * 2.2) * 0.12; body.rotation.y = Math.sin(t * 2.2 + 1) * 0.04;
  };
  return G;
}

// ------------------------------------------------------------------ piante
export function cooksonia() {
  const G = new THREE.Group(), m = std('#4a6a2a'), sp = std('#8a7a3a');
  const branch = (x, y, z, h, a, lvl) => {
    G.add(mesh(CYL, m, [x + Math.sin(a) * h / 2, y + Math.cos(a) * h / 2, z], [0, 0, -a], [0.012, h, 0.012]));
    const ex = x + Math.sin(a) * h, ey = y + Math.cos(a) * h;
    if (lvl > 0) { branch(ex, ey, z, h * 0.8, a + 0.35, lvl - 1); branch(ex, ey, z, h * 0.8, a - 0.35, lvl - 1); }
    else G.add(mesh(SPH, sp, [ex, ey + 0.012, z], null, [0.016, 0.022, 0.016]));
  };
  branch(0, 0, 0, 0.1, 0, 2);
  return G;
}

const BARK = new THREE.ShaderMaterial({
  uniforms: { uFog: { value: new THREE.Color('#5a6a4a') }, uFogD: { value: 0.01 } },
  vertexShader: 'varying vec2 vUv; varying vec3 vW; varying vec3 vN; void main(){ vUv = uv; vN = normalize(mat3(modelMatrix)*normal); vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
  fragmentShader: `uniform vec3 uFog; uniform float uFogD; varying vec2 vUv; varying vec3 vW; varying vec3 vN;
    void main(){ vec2 q = vec2(vUv.x * 18.0, vW.y * 1.6); q.x += q.y * 0.5;
      vec2 f = abs(fract(q) - 0.5); float d = smoothstep(0.42, 0.48, max(f.x, f.y));
      vec3 c = mix(vec3(0.22, 0.25, 0.16), vec3(0.1, 0.1, 0.07), d);
      float l = max(dot(normalize(vN), normalize(vec3(0.4, 0.8, 0.3))), 0.0) * 0.7 + 0.35;
      float fd = length(vW - cameraPosition);
      gl_FragColor = vec4(mix(c * l, uFog, 1.0 - exp(-pow(uFogD * fd, 2.0))), 1.0); }`,
});
export const BARK_MAT = BARK;
export function lycopsid(h = 28, rng = Math.random) {
  const G = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.8, h, 14, 1), BARK); trunk.position.y = h / 2; G.add(trunk);
  const leafM = std('#3e5a26', { rough: 0.9 });
  const fork = (x, y, z, len, ax, az, lvl) => {
    const dir = new THREE.Vector3(Math.sin(az) * Math.cos(ax), Math.cos(az), Math.sin(az) * Math.sin(ax)).normalize();
    const mid = new THREE.Vector3(x, y, z).addScaledVector(dir, len / 2);
    const b = new THREE.Mesh(CYL, BARK); b.position.copy(mid); b.scale.set(0.12 * (lvl + 1) * 0.6, len, 0.12 * (lvl + 1) * 0.6);
    b.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); G.add(b);
    const end = new THREE.Vector3(x, y, z).addScaledVector(dir, len);
    if (lvl > 0) { fork(end.x, end.y, end.z, len * 0.75, ax + 0.6, az + 0.35, lvl - 1); fork(end.x, end.y, end.z, len * 0.75, ax - 0.6 + Math.PI, az + 0.35, lvl - 1); }
    else { const tuft = mesh(CONE, leafM, [end.x, end.y + 0.6, end.z], null, [0.55, 1.6, 0.55]); G.add(tuft); }
  };
  const a0 = rng() * Math.PI;
  fork(0, h, 0, 3.2, a0, 0.45, 2); fork(0, h, 0, 3.2, a0 + Math.PI, 0.45, 2);
  return G;
}

const FROND = new THREE.ShaderMaterial({
  side: THREE.DoubleSide, uniforms: { uCol: { value: new THREE.Color('#3f6a2a') }, uTime: { value: 0 } },
  vertexShader: `uniform float uTime; varying vec2 vUv; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0);
    w.x += sin(uTime + w.z * 0.3 + w.x * 0.2) * 0.08 * uv.y;
    gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `uniform vec3 uCol; varying vec2 vUv; void main(){ float x = abs(vUv.x - 0.5) * 2.0; float w = (1.0 - vUv.y) * 0.9 + 0.1;
    float leaflet = step(fract(vUv.y * 22.0), 0.75) * step(x, w) ; float rachis = step(x, 0.04);
    if (leaflet + rachis < 0.5) discard; gl_FragColor = vec4(uCol * (0.6 + 0.5 * vUv.y), 1.0); }`,
});
export const FROND_MAT = FROND;
export function fernClump(size = 1, n = 7, rng = Math.random) {
  const G = new THREE.Group();
  for (let i = 0; i < n; i++) {
    const g = new THREE.PlaneGeometry(0.5 * size, 1.8 * size, 1, 8); g.translate(0, 0.9 * size, 0);
    const gp = g.attributes.position;  // curvatura "cotta" nella geometria (resta corretta anche dopo l'unione)
    for (let v = 0; v < gp.count; v++) { const yn = gp.getY(v) / (1.8 * size); gp.setZ(v, gp.getZ(v) - yn * yn * 1.2 * size); }
    g.computeVertexNormals();
    const f = new THREE.Mesh(g, FROND);
    f.rotation.set(-0.5 - rng() * 0.4, (i / n) * Math.PI * 2 + rng() * 0.3, 0, 'YXZ');
    G.add(f);
  }
  return G;
}
export function treeFern(h = 7, rng = Math.random) {
  const G = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.4, h, 10), std('#3a3022')); trunk.position.y = h / 2; G.add(trunk);
  const crown = fernClump(2.4, 10, rng); crown.position.y = h; G.add(crown);
  return G;
}
export function conifer(h = 8) {
  const G = new THREE.Group(), m = std('#2e4a2a', { rough: 0.9 });
  G.add(mesh(CYL, std('#4a3424'), [0, h * 0.2, 0], null, [0.2, h * 0.4, 0.2]));
  for (let i = 0; i < 4; i++) G.add(mesh(CONE, m, [0, h * (0.35 + i * 0.16), 0], null, [h * (0.22 - i * 0.04), h * 0.3, h * (0.22 - i * 0.04)]));
  return G;
}
export function sponge(h = 1, color = '#c8a06a') {
  const pts = []; for (let k = 0; k <= 8; k++) { const t = k / 8; pts.push(new THREE.Vector2(0.15 + 0.25 * Math.sin(t * 2.6), t * h)); }
  return new THREE.Mesh(new THREE.LatheGeometry(pts, 14), std(color, { side: THREE.DoubleSide, rough: 0.9 }));
}
