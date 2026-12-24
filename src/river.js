// Capitolo 9 — «Torniamo subito»: grotta, due uomini con la canna che partono, foresta e fiume lontano, due donne sulla soglia. Scena immaginata.
import * as THREE from 'three';
import { mulberry32 } from './rng.js';
import { strands } from './hominid.js';
import { NOISE3D } from './glsl.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hs = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
const vn = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = (t) => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), w = f(z - k), l = (a, b, t) => a + (b - a) * t;
  return l(l(l(hs(i, j, k), hs(i + 1, j, k), u), l(hs(i, j + 1, k), hs(i + 1, j + 1, k), u), v), l(l(hs(i, j, k + 1), hs(i + 1, j, k + 1), u), l(hs(i, j + 1, k + 1), hs(i + 1, j + 1, k + 1), u), v), w); };
const fb = (x, y, z) => 0.55 * vn(x, y, z) + 0.28 * vn(x * 2.1, y * 2.1, z * 2.1) + 0.17 * vn(x * 4.3, y * 4.3, z * 4.3);

// geografia: coordinate (u, w) = avanti / di lato rispetto alla direzione in cui partono gli uomini
const O = [0, -5], D = [0.82, -0.572];
const toXZ = (u, w) => [O[0] + D[0] * u - D[1] * w, O[1] + D[1] * u + D[0] * w];
const toUW = (x, z) => [(x - O[0]) * D[0] + (z - O[1]) * D[1], -(x - O[0]) * D[1] + (z - O[1]) * D[0]];
const riverU = (w) => 66 + 8 * Math.sin(w * 0.055 + 0.6) + 3.5 * Math.sin(w * 0.14);
const riverW = (w) => 8.5 + 1.8 * Math.sin(w * 0.09 + 2);
const MOUTH = { x: -4.3, rx: 1.45, ry: 2.35 }, WALL = -6.8;

function rockMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;\n${NOISE3D}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float g1 = snoise(vW * 2.3), g2 = snoise(vW * 11.0), band = snoise(vec3(vW.x * 0.25, vW.y * 2.6 + g1 * 0.5, vW.z * 0.25));
        diffuseColor.rgb *= 1.0 + 0.16 * g1 + 0.13 * g2 + 0.18 * band;`);
  };
  return m;
}

function cliff() {
  const NX = 420, NV = 260, pos = [], col = [], idx = [];
  const rock = new THREE.Color('#8d7a63'), dark = new THREE.Color('#5b4c3d'), moss = new THREE.Color('#5d6134');
  for (let j = 0; j <= NV; j++) for (let i = 0; i <= NX; i++) {
    const x = -19 + 18.6 * i / NX, v = 1.45 * j / NV;
    const H = (5.4 + 1.6 * fb(x * 0.35, 1, 2) + 1.2 * ss(-6, -14, x)) * (0.12 + 0.88 * ss(-0.4, -3.1, x));
    let y = Math.min(1, v) * H, z = WALL;
    const big = fb(x * 0.55, y * 0.75, 3) - 0.5, ridge = 1 - Math.abs(vn(x * 1.3, y * 1.9, 7) * 2 - 1);
    z += big * 2.1 + ridge * 0.38 + (fb(x * 2.6, y * 3.4, 11) - 0.5) * 0.35;
    z -= Math.pow(Math.min(1, v), 2.4) * 1.9 + Math.max(0, v - 1) * 14 + Math.pow(ss(-3.0, -0.4, x), 2) * 3.2;
    y -= Math.max(0, v - 1) * 1.5;
    // imbocco: cavità irregolare
    const e = Math.hypot((x - MOUTH.x) / MOUTH.rx, y / MOUTH.ry) + (fb(x * 1.7, y * 1.7, 5) - 0.5) * 0.45;
    const inn = v > 1 ? 0 : 1 - ss(0.72, 1.2, e), lip = v > 1 ? 0 : ss(1.65, 1.15, e) * ss(0.72, 1.15, e);
    z += lip * 0.55; z -= inn * 4.2;
    pos.push(x, Math.max(-0.05, y), z);
    const c = rock.clone().lerp(dark, fb(x * 0.9, y * 1.4, 13) * 1.2 - 0.2);
    if (v > 0.92) c.lerp(moss, ss(0.92, 1.05, v) * (0.5 + 0.7 * vn(x * 1.5, v * 20, 1)));
    c.multiplyScalar(1 - 0.96 * ss(0.0, 0.75, inn));
    col.push(c.r, c.g, c.b);
    if (i < NX && j < NV) { const a = j * (NX + 1) + i, b = a + NX + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, rockMaterial()); m.castShadow = m.receiveShadow = true; m.material.side = THREE.DoubleSide; m.material.shadowSide = THREE.BackSide; return m;
}

function boulderGeo(seed) {
  const g = new THREE.IcosahedronGeometry(1, 9), P = g.attributes.position, col = [], c = new THREE.Color();
  for (let i = 0; i < P.count; i++) { const p = V(P.getX(i), P.getY(i), P.getZ(i)).normalize(), k = 0.55 + 0.8 * fb(p.x * 1.6 + seed, p.y * 1.6, p.z * 1.6) + 0.2 * (1 - Math.abs(vn(p.x * 3.5, p.y * 3.5, p.z * 3.5 + seed) * 2 - 1)) + 0.08 * vn(p.x * 9, p.y * 9, p.z * 9);
    P.setXYZ(i, p.x * k, p.y * k * 0.68, p.z * k); c.set('#8a7a66').multiplyScalar(0.75 + 0.5 * vn(p.x * 3 + seed, p.y * 3, p.z * 3)); col.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
}

// ------------------------------------------------------------ foresta di latifoglie (tipo quercia), creata in codice
function treeProto(seed, leaves, leafSize, bush) {
  const r = mulberry32(seed), pos = [], nor = [], col = [], c = new THREE.Color();
  const tri = (a, b, d, n, k) => { for (const v of [a, b, d]) { pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); col.push(k.r, k.g, k.b); } };
  const branch = (a, b, ra, rb) => {
    const ax = b.clone().sub(a).normalize(), s = V(1, 0, 0).cross(ax).lengthSq() > 0.01 ? V(1, 0, 0).cross(ax).normalize() : V(0, 0, 1), t = ax.clone().cross(s);
    for (let i = 0; i < 6; i++) { const q = [i, i + 1].map((j) => s.clone().multiplyScalar(Math.cos(j * 1.047)).addScaledVector(t, Math.sin(j * 1.047)));
      const p0 = a.clone().addScaledVector(q[0], ra), p1 = a.clone().addScaledVector(q[1], ra), p2 = b.clone().addScaledVector(q[0], rb), p3 = b.clone().addScaledVector(q[1], rb);
      c.set('#4b3a2a').multiplyScalar(0.7 + 0.6 * r()); tri(p0, p1, p2, q[0], c); tri(p1, p3, p2, q[1], c); }
  };
  // albero alto 1; cespuglio: solo chioma a terra
  const top = V((r() - 0.5) * 0.08, bush ? 0.2 : 0.42, (r() - 0.5) * 0.08), clumps = [];
  if (!bush) branch(V(0, -0.02, 0), top, 0.045, 0.028);
  const nc = bush ? 7 : 13;
  for (let i = 0; i < nc; i++) {
    const a = i * 2.4 + r(), d = (bush ? 0.45 : 0.3) * Math.sqrt(r()), y = bush ? 0.2 + 0.5 * r() : 0.5 + 0.38 * r() * (1 - d);
    const e = V(Math.cos(a) * d, y, Math.sin(a) * d); clumps.push([e, (bush ? 0.28 : 0.17) * (0.75 + 0.5 * r())]);
    if (!bush && i < 7) branch(top, e, 0.018, 0.005);
  }
  for (let i = 0; i < leaves; i++) {
    const [e, R] = clumps[i % clumps.length], n = V(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), k = 0.55 + 0.45 * Math.pow(r(), 0.4);
    const p = e.clone().add(V(n.x * R * k, n.y * R * k * 0.75, n.z * R * k));
    const u = n.clone().cross(V(r() - 0.5, r() - 0.5, r() - 0.5)).normalize(), v = n.clone().cross(u), s = leafSize * (0.7 + 0.6 * r());
    // più scuro in basso e all'interno: dà volume alla chioma
    const light = 0.45 + 0.55 * Math.min(1, Math.max(0, (p.y - (bush ? 0 : 0.4)) / 0.55)) + 0.2 * (n.y > 0 ? n.y : 0);
    c.setHSL(0.2 + 0.07 * r(), 0.42, 0.2).multiplyScalar(light * k);
    const nn = p.clone().sub(V(0, bush ? 0.2 : 0.6, 0)).normalize().add(V(0, 0.6, 0)).normalize();
    const q0 = p.clone().addScaledVector(u, -s), q1 = p.clone().addScaledVector(v, s * 0.55), q2 = p.clone().addScaledVector(u, s), q3 = p.clone().addScaledVector(v, -s * 0.55);
    tri(q0, q1, q2, nn, c); tri(q0, q2, q3, nn, c);
  }
  const g = new THREE.BufferGeometry(), A = (k, a) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3));
  A('position', pos); A('normal', nor); A('color', col); return g;
}

// percorsi dei due uomini: la foresta lascia libero il sentiero
const WAY = [
  [[-4.2, -8.2], [-4.1, -5.9], [-2.6, -4.6], [1.5, -4.2], [6.5, -6.4], [11.5, -9.6], [13.2, -13.0], [13.0, -18.0]],
  [[-4.6, -8.8], [-4.3, -6.1], [-2.8, -5.4], [1.2, -5.5], [5.6, -7.5], [10.4, -10.6], [11.8, -13.8], [11.2, -18.6]],
];
const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], f = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a[0] - dx * f, z - a[1] - dz * f); };
const pathD = (x, z) => Math.min(...WAY.flatMap((p) => p.slice(1).map((b, i) => segD(x, z, p[i], b))));

function forest(preset) {
  const G = new THREE.Group(), r = mulberry32(8123), o = new THREE.Object3D(), c = new THREE.Color();
  const k = Math.max(0.45, Math.min(1, preset.particle_scale));
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide });
  const near = [[11, 3600, 0.017], [29, 3600, 0.017], [47, 3600, 0.018]].map(([s, n, l]) => treeProto(s, Math.round(n * k), l, false));
  const far = [[53, 700, 0.038], [71, 700, 0.038], [97, 700, 0.04]].map(([s, n, l]) => treeProto(s, Math.round(n * 1.3 * k), l * 1.15, false));
  const bush = [treeProto(5, Math.round(900 * k), 0.05, true), treeProto(9, Math.round(900 * k), 0.055, true)];
  const inst = (protos, list, cast) => protos.forEach((g, i) => {
    const L = list.filter((_, j) => j % protos.length === i), im = new THREE.InstancedMesh(g, mat, L.length);
    L.forEach(([x, z, h, wide, rot, tint], j) => { o.position.set(x, 0, z); o.scale.set(h * wide, h, h * wide); o.rotation.set(0, rot, 0); o.updateMatrix(); im.setMatrixAt(j, o.matrix); im.setColorAt(j, c.setRGB(tint, tint, tint * 0.92)); });
    im.frustumCulled = false; im.castShadow = cast; im.receiveShadow = cast; G.add(im);
  });
  const nearT = [], farT = [], nearB = [], farB = [];
  const item = (x, z, h) => [x, z, h, 0.85 + 0.4 * r(), r() * 6.28, 0.75 + 0.55 * r()];
  // alberi su griglia sfalsata, dal margine della radura fino al fiume (e oltre, più radi)
  for (let u = 8; u < 140; u += 3.5) for (let w = -85; w < 85; w += 3.5) {
    const uu = u + (r() - 0.5) * 2.8, ww = w + (r() - 0.5) * 2.8, [x, z] = toXZ(uu, ww), over = uu - riverU(ww);
    if (Math.abs(over) < riverW(ww) + 3 || (over > 0 && r() < 0.5)) continue;
    if (x < 3 && z > -9) continue;                                   // radura e grotta
    if (uu < 13 && r() < (13 - uu) / 5) continue;                    // margine irregolare
    const d = pathD(x, z), shut = Math.hypot(x - 12.5, z + 19) < 3;
    if (d < 2.2 && !shut) continue;
    const near_ = uu < 30 && Math.abs(ww) < 26;
    (near_ ? nearT : farT).push(item(x, z, (uu < 16 ? 4.2 : 5.5) + 3.6 * r()));
  }
  // quinta di alberi e cespugli che nasconde l'ultimo tratto del sentiero
  for (const [x, z, h] of [[9.6, -7.0, 4.6], [14.6, -9.4, 5.6], [15.8, -13.5, 6.8], [15.4, -18.0, 7.2], [13.0, -21.0, 6.5], [9.0, -17.5, 6.2], [8.2, -13.2, 5.0]]) nearT.push(item(x, z, h));
  for (const [x, z, h] of [[9.0, -13.0, 2.6], [9.6, -15.0, 2.9], [10.3, -12.6, 1.5], [14.8, -11.6, 2.2], [15.2, -15.8, 2.6], [12.4, -20.4, 2.8]]) nearB.push(item(x, z, h));
  // sottobosco
  for (let i = 0; i < 2600; i++) { const uu = 9 + Math.pow(r(), 1.3) * 62, ww = (r() - 0.5) * (30 + uu * 1.6), [x, z] = toXZ(uu, ww);
    if (Math.abs(uu - riverU(ww)) < riverW(ww) + 2 || pathD(x, z) < 1.7 || (x < 3 && z > -9)) continue; (uu < 28 ? nearB : farB).push(item(x, z, 0.6 + 1.3 * r())); }
  // cespugli sulle sponde
  for (let i = 0; i < 260; i++) { const ww = (r() - 0.5) * 170, side = r() < 0.5 ? -1 : 1, [x, z] = toXZ(riverU(ww) + side * (riverW(ww) + 1.2 + r() * 2.5), ww); farB.push(item(x, z, 0.5 + 1.4 * r())); }
  inst(near, nearT, true); inst(far, farT, false); inst(bush, nearB, true); inst([bush[1]], farB, false);
  // suolo scuro sotto gli alberi
  const g = new THREE.BufferGeometry(), p = [], col = [], idx = [], NU = 70, NW = 80, base = new THREE.Color('#2c2a16');
  for (let j = 0; j <= NW; j++) for (let i = 0; i <= NU; i++) {
    const ww = -100 + 200 * j / NW, u0 = 9, u1 = riverU(ww) - riverW(ww) - 3, uu = u0 + (u1 - u0) * i / NU, [x, z] = toXZ(uu, ww);
    p.push(x, 0.006, z); col.push(base.r, base.g, base.b, 0.88 * ss(9, 17, uu) * (1 - ss(u1 - 5, u1, uu)) * (0.65 + 0.35 * vn(x * 0.3, z * 0.3, 1)));
    if (i < NU && j < NW) { const a = j * (NU + 1) + i, b = a + NU + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(idx); g.computeVertexNormals();
  const floor = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, depthWrite: false, roughness: 1, side: THREE.DoubleSide })); floor.receiveShadow = true; G.add(floor);
  return G;
}

export class RiverSet {
  constructor(scene, skyU, grass, preset) {
    const r = mulberry32(4471), G = this.group = new THREE.Group(); scene.add(G); G.visible = false;
    G.add(cliff());
    const fill = new THREE.PointLight('#ffd9b0', 5, 7, 1.6); fill.position.set(-3.6, 2.0, -3.6); G.add(fill);
    const mat = rockMaterial(), geos = [1, 5, 9, 14].map(boulderGeo), o = new THREE.Object3D();
    const rocks = geos.map((g) => { const im = new THREE.InstancedMesh(g, mat, 160); im.count = 0; im.castShadow = im.receiveShadow = true; im.frustumCulled = false; G.add(im); return im; });
    const put = (x, z, s, y = 0) => { const im = rocks[Math.floor(r() * 4)]; if (im.count >= 160) return; o.position.set(x, y + s * 0.18, z); o.scale.setScalar(s); o.rotation.set(r() * 0.4, r() * 6.3, r() * 0.4); o.updateMatrix(); im.setMatrixAt(im.count++, o.matrix); };
    // massi ai piedi della parete e ai lati dell'imbocco
    put(-6.25, -6.0, 0.62); put(-2.35, -6.15, 0.5); put(-7.4, -5.7, 0.95); put(-9.3, -5.4, 0.7); put(-1.1, -7.4, 1.1); put(-11.8, -5.8, 1.6);
    for (let i = 0; i < 90; i++) { const x = -15 + r() * 15, z = -6.4 + r() * 1.3 - Math.pow(ss(-3, -0.4, x), 2) * 2.5; if (Math.abs(x - MOUTH.x) < 1.7) continue; put(x, z, 0.06 + Math.pow(r(), 3) * 0.3); }
    // sassi delle rive
    for (let i = 0; i < 420; i++) { const w = (r() - 0.5) * 90, side = r() < 0.5 ? -1 : 1, [x, z] = toXZ(riverU(w) + side * (riverW(w) + (r() - 0.35) * 0.9), w); put(x, z, 0.12 + Math.pow(r(), 3) * 0.6, -0.05); }
    put(3.1, -1.6, 0.16);
    G.add(forest(preset));
    // acqua
    const NZ = 500, p = [], u = [], ix = [];
    for (let j = 0; j <= NZ; j++) { const w = -170 + 340 * j / NZ, c = riverU(w), h = riverW(w);
      p.push(...[c - h, c + h].flatMap((q) => { const [x, z] = toXZ(q, w); return [x, 0.03, z]; })); u.push(0, w, 1, w); if (j < NZ) { const a = j * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); wg.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); wg.setIndex(ix);
    this.wU = { uT: { value: 0 }, uTop: skyU.uTop, uHor: skyU.uHor, uSun: skyU.uSun, uSunC: skyU.uSunC, uFog: { value: scene.fog.color }, uDens: { value: 0.016 }, uHit: { value: [V(0, 0, 0), V(0, 0, 0)] }, uHitK: { value: 0 } };
    const water = new THREE.Mesh(wg, new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: this.wU,
      vertexShader: 'varying vec3 w; varying vec2 u; void main(){ u = uv; vec4 p = modelMatrix * vec4(position, 1.0); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
      fragmentShader: `${NOISE3D} varying vec3 w; varying vec2 u; uniform float uT, uDens, uHitK; uniform vec3 uTop, uHor, uSun, uSunC, uFog; uniform vec3 uHit[2];
        float h(vec2 p){ return snoise(vec3(p.x * 1.6, p.y * 0.8 + uT * 0.55, uT * 0.12)) * 0.6 + snoise(vec3(p.x * 4.4, p.y * 2.6 + uT * 1.1, uT * 0.3)) * 0.3 + snoise(vec3(p * 11.0 + vec2(0.0, uT * 2.0), 2.0)) * 0.1; }
        void main(){ vec2 q = w.xz; float e = 0.05, h0 = h(q);
          float ring = 0.0; for (int i = 0; i < 2; i++) { float d = length(q - uHit[i].xz); ring += sin(d * 34.0 - uT * 7.0) * exp(-d * 3.2) * uHitK; }
          vec3 N = normalize(vec3(-(h(q + vec2(e, 0.0)) - h0) / e * 0.045 + ring * 0.12, 1.0, -(h(q + vec2(0.0, e)) - h0) / e * 0.045 + ring * 0.12));
          vec3 E = normalize(cameraPosition - w), R = reflect(-E, N); float F = 0.06 + 0.94 * pow(1.0 - max(dot(E, N), 0.0), 3.5);
          vec3 sky = mix(uHor, uTop, smoothstep(0.0, 0.5, R.y)), deep = vec3(0.012, 0.055, 0.05);
          vec3 c = mix(mix(deep, sky, clamp(F + 0.12, 0.0, 1.0)), vec3(0.075, 0.22, 0.31) + 0.05 * h0, 0.8 * smoothstep(6.0, 24.0, cameraPosition.y)) + uSunC * pow(max(dot(R, normalize(uSun)), 0.0), 220.0) * 2.0 + vec3(0.18) * max(ring, 0.0);
          float edge = smoothstep(0.0, 0.14, u.x) * smoothstep(1.0, 0.86, u.x); c = mix(vec3(0.05, 0.035, 0.02), c, smoothstep(0.0, 0.8, edge));
          float fd = length(cameraPosition - w) * uDens; c = mix(c, uFog, 1.0 - exp(-fd * fd));
          gl_FragColor = vec4(c, mix(0.55, 1.0, edge)); }` }));
    water.frustumCulled = false; G.add(water);
    // erba: quella della savana, tolta dalla grotta e rada sul sentiero
    const M = new THREE.Matrix4(), col = new THREE.Color(), P = V(0, 0, 0), keep = [];
    for (let i = 0; i < grass.count; i++) { grass.getMatrixAt(i, M); P.setFromMatrixPosition(M);
      const [pu, pw] = toUW(P.x, P.z);
      if (Math.abs(pu - riverU(pw)) < riverW(pw) + 0.6 || (P.x < -0.3 && P.z < -5.7) || (pathD(P.x, P.z) < 0.9 && r() < 0.85) || (P.x > -5.5 && P.x < 7.2 && P.z < -2.4 && P.z > -7 && r() < 0.8) || (P.z > -1.5 && r() < 0.5)) continue;
      grass.getColorAt(i, col); keep.push([M.clone(), col.clone()]); }
    for (let i = 0; i < 2200; i++) { const w = (r() - 0.5) * 110, side = r() < 0.5 ? -1 : 1, [x, z] = toXZ(riverU(w) + side * (riverW(w) + 0.5 + r() * 2), w);
      o.position.set(x, 0, z); o.rotation.set(0, r() * 6.3, 0); o.scale.set(3, 0.8 + r() * 0.8, 3); o.updateMatrix(); keep.push([o.matrix.clone(), new THREE.Color().setHSL(0.19, 0.4, 0.22 + r() * 0.1)]); }
    const im = new THREE.InstancedMesh(grass.geometry, grass.material, keep.length); keep.forEach(([m, c], i) => { im.setMatrixAt(i, m); im.setColorAt(i, c); }); im.frustumCulled = false; im.receiveShadow = true; G.add(im);
    // canne: ramo leggermente curvo e lenza di fibra
    const wood = new THREE.MeshStandardMaterial({ color: '#6a4a2c', roughness: 0.9 }), fiber = new THREE.MeshStandardMaterial({ color: '#d8c9a0', roughness: 1, emissive: '#3a3020' });
    this.rods = [0, 1].map((k) => {
      const L = 2.3, c = new THREE.CatmullRomCurve3([V(0, 0, -0.28), V(0.01, 0.02, 0.4), V(-0.01, 0.015, 1.2), V(0.005, -0.06, L - 0.28)]);
      const tg = new THREE.TubeGeometry(c, 40, 1, 7, false), tp = tg.attributes.position;
      for (let i = 0; i <= 40; i++) for (let j = 0; j <= 7; j++) { const n = i * 8 + j, q = c.getPointAt(i / 40), w = (0.024 - 0.012 * i / 40) * (1 + 0.25 * hs(i, k, 3));
        tp.setXYZ(n, q.x + (tp.getX(n) - q.x) * w, q.y + (tp.getY(n) - q.y) * w, q.z + (tp.getZ(n) - q.z) * w); }
      tg.computeVertexNormals();
      const rod = new THREE.Mesh(tg, wood); rod.castShadow = true; rod.userData.tip = c.getPoint(1); G.add(rod);
      const seg = new THREE.CylinderGeometry(0.0045, 0.0045, 1, 5).translate(0, 0.5, 0);
      const line = Array.from({ length: 10 }, () => { const m = new THREE.Mesh(seg, fiber); G.add(m); return m; });
      return { rod, line };
    });
  }
  // lenza: dalla punta a "end", con un po' di pancia
  line(k, tip, end, sag) {
    const R = this.rods[k], n = R.line.length, pt = (i) => { const f = i / n; return tip.clone().lerp(end, f).setY(tip.y + (end.y - tip.y) * f - sag * Math.sin(f * Math.PI)); };
    R.line.forEach((m, i) => { const a = pt(i), d = pt(i + 1).sub(a); m.position.copy(a); m.scale.set(1, d.length(), 1); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); });
  }
}

// ------------------------------------------------------------ attori
const path = (pts) => { const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return { pts, L, len: L[L.length - 1] }; };
function along(P, d) {
  let i = 1; while (i < P.pts.length - 1 && d > P.L[i]) i++;
  const a = P.pts[i - 1], b = P.pts[i], f = Math.min(1, Math.max(0, (d - P.L[i - 1]) / (P.L[i] - P.L[i - 1])));
  return { x: a[0] + (b[0] - a[0]) * f, z: a[1] + (b[1] - a[1]) * f, yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) };
}
// 0,1 uomini; 2,3 donne
const CAST = [
  { t0: 0.8, v: 1.45, face: 1.25, path: path(WAY[0]), sz: 1.0 },
  { t0: 1.9, v: 1.45, face: 1.45, path: path(WAY[1]), sz: 0.96 },
  { t0: 2.4, v: 0.85, face: 0.95, path: path([[-4.6, -9.6], [-4.7, -6.9], [-5.35, -5.35]]), sz: 0.95 },
  { t0: 3.6, v: 0.85, face: 0.75, path: path([[-4.0, -10.0], [-3.9, -7.0], [-3.05, -5.75]]), sz: 0.92 },
];
const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), pa = V(0, 0, 0), pb = V(0, 0, 0);
// ruota l'osso perché punti (verso il figlio) nella direzione voluta, data nel riferimento del personaggio
function aim(G, bone, child, dir, k) {
  if (!bone || !child || k <= 0) return;
  G.updateMatrixWorld(true);
  bone.getWorldPosition(pa); child.getWorldPosition(pb); const cur = pb.sub(pa).normalize(), want = V(...dir).normalize().applyQuaternion(G.quaternion);
  qa.setFromUnitVectors(cur, want); bone.getWorldQuaternion(qb); qa.multiply(qb); bone.parent.getWorldQuaternion(qb).invert(); qa.premultiply(qb);
  bone.quaternion.slerp(qa, k);
}

export function actRiver(set, actors, scaleH, cycle, T, t) {
  set.wU.uT.value = t;
  actors.forEach((g, i) => {
    const c = CAST[i], B = g.userData.bones, sc = scaleH * c.sz, total = c.path.len, d = Math.min(total, Math.max(0, (T - c.t0) * c.v));
    const arr = c.t0 + total / c.v, k = i < 2 ? 0 : ss(arr - 0.35, arr + 0.55, T), q = along(c.path, d);
    g.visible = T > c.t0 - 0.05 && (i >= 2 || T < 18);   // a 18 s sono già coperti dagli alberi
    g.scale.setScalar(sc); g.position.set(q.x, 0, q.z);
    g.rotation.y = q.yaw + Math.atan2(Math.sin(c.face - q.yaw), Math.cos(c.face - q.yaw)) * k;
    g.userData.walkStill('Walk', d / (cycle * c.sz * (c.v < 1 ? 0.85 : 1)) + i * 0.37, k);
    const sway = Math.sin(t * 5 + i * 2);
    if (i < 2) {
      // in cammino la destra porta la canna, la lenza pende dalla punta
      aim(g, B.Arm_R, B.ForeArm_R, [-0.18, -1, 0.12], 1);
      aim(g, B.ForeArm_R, B.Hand_R, [0.12, 0.25, 1], 1);
      g.updateMatrixWorld(true);
      const R = set.rods[i], hand = B.Fingers_R.getWorldPosition(V(0, 0, 0)).lerp(B.Hand_R.getWorldPosition(pa), 0.5);
      const dir = V(-0.05, 0.85 + sway * 0.012, 0.55).normalize().applyQuaternion(g.quaternion);
      R.rod.visible = g.visible; R.rod.position.copy(hand); R.rod.quaternion.setFromUnitVectors(V(0, 0, 1), dir); R.rod.updateMatrixWorld(true);
      const tip = R.rod.localToWorld(R.rod.userData.tip.clone());
      R.line.forEach((m) => (m.visible = g.visible));
      set.line(i, tip, V(tip.x + sway * 0.03, tip.y - 0.42, tip.z), 0);
    } else if (i === 2) {
      // mani sui fianchi
      aim(g, B.Arm_L, B.ForeArm_L, [0.62, -0.75, -0.18], k); aim(g, B.ForeArm_L, B.Hand_L, [-0.72, -0.66, 0.16], k);
      aim(g, B.Arm_R, B.ForeArm_R, [-0.62, -0.75, -0.18], k); aim(g, B.ForeArm_R, B.Hand_R, [0.72, -0.66, 0.16], k);
    } else {
      // l'altra accenna un richiamo con il braccio, poi lo lascia cadere
      const w = ss(arr + 0.5, arr + 1.1, T) * (1 - ss(arr + 3.6, arr + 4.3, T));
      aim(g, B.Arm_R, B.ForeArm_R, [-0.75, 0.25, 0.3], w); aim(g, B.ForeArm_R, B.Hand_R, [-0.15 + 0.35 * Math.sin(t * 7), 1, 0.2], w);
    }
  });
  set.wU.uHitK.value = 0;
}

// ------------------------------------------------------------ vestiti di pelle: i triangoli del corpo in una fascia, scostati lungo la normale
export function hide(body, { y0, y1, x, color, seed }) {
  const g = body.geometry, P = g.attributes.position, N = g.attributes.normal, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, I = g.index;
  const pos = [], nor = [], col = [], si = [], sw = [], c = new THREE.Color(color);
  for (let t = 0; t < I.count; t += 3) {
    const v = [I.getX(t), I.getX(t + 1), I.getX(t + 2)];
    const cy = (P.getY(v[0]) + P.getY(v[1]) + P.getY(v[2])) / 3, cx = (P.getX(v[0]) + P.getX(v[1]) + P.getX(v[2])) / 3, cz = (P.getZ(v[0]) + P.getZ(v[1]) + P.getZ(v[2])) / 3;
    const rag = (vn(cx * 38, cz * 38, seed) - 0.5) * 0.09;
    if (Math.abs(cx) > x || cy < y0 + rag || cy > y1 + rag * 0.4 + cx * 0.25) continue;
    for (const i of v) {
      const px = P.getX(i), py = P.getY(i), pz = P.getZ(i), off = 0.016 + 0.008 * vn(px * 60, py * 60, pz * 60);
      pos.push(px + N.getX(i) * off, py + N.getY(i) * off, pz + N.getZ(i) * off); nor.push(N.getX(i), N.getY(i), N.getZ(i));
      const k = 0.55 + 0.9 * fb(px * 22 + seed, py * 14, pz * 22); col.push(c.r * k, c.g * k, c.b * k);
      for (let j = 0; j < 4; j++) { si.push(SI.getComponent(i, j)); sw.push(SW.getComponent(i, j)); }
    }
  }
  const f = new THREE.BufferGeometry(), A = (n, a, k, C = THREE.Float32BufferAttribute) => f.setAttribute(n, new C(a, k));
  A('position', pos, 3); A('normal', nor, 3); A('color', col, 3); A('skinIndex', si, 4, THREE.Uint16BufferAttribute); A('skinWeight', sw, 4);
  const m = new THREE.SkinnedMesh(f, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide }));
  m.position.copy(body.position); m.quaternion.copy(body.quaternion); m.scale.copy(body.scale); m.bind(body.skeleton, body.bindMatrix);
  m.frustumCulled = false; m.receiveShadow = true; body.parent.add(m);
  f.setIndex([...Array(pos.length / 3).keys()]);
  const tones = ['#8a6a45', '#5c4028', '#3a2818', '#a8875c'];
  strands(m, { count: Math.round(pos.length / 9 * 2.2), seed, tones, segs: 2, rule: () => ({ len: 0.05, w: 0.0022, lift: 0.3, jitter: 0.7, clump: 18, dir: V(0, -1, 0) }) });
}

// corporatura femminile: fianchi più larghi, vita e spalle più strette (nella posa di riposo)
export function reshape(body) {
  const g = body.geometry.clone();
  ['position', 'normal', 'skinWeight'].forEach((k) => { const a = g.attributes[k], o = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let c = 0; c < a.itemSize; c++) o[i * a.itemSize + c] = a.getComponent(i, c); g.setAttribute(k, new THREE.BufferAttribute(o, a.itemSize)); });
  const P = g.attributes.position, Col = g.attributes.color.clone();
  for (let i = 0; i < P.count; i++) {
    let x = P.getX(i), z = P.getZ(i); const y = P.getY(i), ax = Math.abs(x), band = (c, w) => Math.exp(-Math.pow((y - c) / w, 2));
    if (ax < 0.2) { x *= 1 + 0.16 * band(0.86, 0.1) - 0.12 * band(1.06, 0.09); z *= 1 + 0.08 * band(0.86, 0.1) - 0.08 * band(1.06, 0.09); }
    if (y < 1.4 && y > 0.6) x -= Math.sign(x) * 0.022 * ss(1.1, 1.3, y) * ss(0.06, 0.16, ax);
    if (z > 0) z += 0.045 * band(1.2, 0.05) * Math.exp(-Math.pow((ax - 0.065) / 0.045, 2));
    // volto: arcata sopraccigliare e muso meno sporgenti, mandibola e naso più stretti, fronte più piena, niente ombra di barba
    if (y > 1.39) {
      const by = (c, w) => Math.exp(-Math.pow((y - c) / w, 2)), bx = (w) => Math.exp(-Math.pow(x / w, 2)), front = ss(-0.01, 0.035, z);
      z -= front * (0.0085 * by(1.53, 0.011) + 0.0055 * by(1.452, 0.024) * bx(0.04) + 0.005 * by(1.42, 0.015));
      z += front * 0.006 * by(1.556, 0.016);
      x *= 1 - 0.15 * ss(1.485, 1.44, y) - 0.14 * by(1.474, 0.014) * bx(0.024) * front;
      z -= front * 0.004 * by(1.476, 0.012) * bx(0.018);
      // cute scura sotto l'attaccatura dei capelli; altrove niente ombra di barba
      const line = 1.546 - 0.55 * Math.max(0, 0.02 - z) - (z < 0.0 ? 0.03 : 0);
      Col.setY(i, ss(line - 0.004, line + 0.006, y));
      const lip = Math.exp(-Math.pow((y - 1.4475) / 0.0075, 2) - Math.pow(x / 0.022, 4)) * ss(0.02, 0.035, P.getZ(i));
      Col.setZ(i, Math.max(Col.getZ(i), Math.min(1, lip * 1.6)));
    }
    P.setX(i, x); P.setZ(i, z);
  }
  smoothFace(g, 6);
  g.setAttribute('color', Col); Col.needsUpdate = true;
  g.computeVertexNormals(); body.geometry = g;
}

// media con i vicini sui vertici del volto (le posizioni coincidenti contano come una)
function smoothFace(g, iter) {
  const P = g.attributes.position, I = g.index, key = new Map(), id = new Int32Array(P.count), nb = [], own = [];
  for (let i = 0; i < P.count; i++) { const k = `${P.getX(i).toFixed(4)},${P.getY(i).toFixed(4)},${P.getZ(i).toFixed(4)}`; let n = key.get(k); if (n === undefined) { n = own.length; key.set(k, n); own.push([P.getX(i), P.getY(i), P.getZ(i)]); nb.push(new Set()); } id[i] = n; }
  for (let t = 0; t < I.count; t += 3) { const a = id[I.getX(t)], b = id[I.getX(t + 1)], c = id[I.getX(t + 2)]; nb[a].add(b).add(c); nb[b].add(a).add(c); nb[c].add(a).add(b); }
  // non si toccano occhi e naso: la palpebra deve restare attorno al bulbo
  const w = own.map(([x, y, z]) => (y > 1.40 && y < 1.60 && z > -0.01 ? 0.6 * (1 - Math.exp(-Math.pow((Math.abs(x) - 0.0305) / 0.017, 2) - Math.pow((y - 1.511) / 0.012, 2))) : 0));
  let cur = own;
  for (let k = 0; k < iter; k++) cur = cur.map((p, n) => { if (!w[n] || !nb[n].size) return p; const m = [0, 0, 0]; nb[n].forEach((j) => { m[0] += cur[j][0]; m[1] += cur[j][1]; m[2] += cur[j][2]; }); return p.map((v, c) => v + (m[c] / nb[n].size - v) * w[n]); });
  for (let i = 0; i < P.count; i++) P.setXYZ(i, ...cur[id[i]]);
}

// capelli lunghi a ciocche: partono dal cranio e ricadono per gravità, fuori dal volto
export function locks(root, body, seed) {
  const r = mulberry32(seed), bones = body.skeleton.bones, hi = bones.findIndex((b) => b.name === 'Head'), H = V(0, 0, 0).setFromMatrixPosition(body.skeleton.boneInverses[hi].clone().invert());
  const P = body.geometry.attributes.position, N = body.geometry.attributes.normal, roots = [];
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
    const line = 1.544 - 0.55 * Math.max(0, 0.02 - z) - (z < 0.0 ? 0.03 : 0);
    if (y > line && Math.abs(x) < 0.09) roots.push(i);
  }
  const pos = [], nor = [], col = [], ind = [], tones = ['#140c08', '#1f130c', '#0e0907', '#2a1a10'].map((c) => new THREE.Color(c));
  const C = V(0, 1.5, -0.01), R = V(0.079, 0.092, 0.092), n = 2600, K = 12;
  for (let s = 0; s < n; s++) {
    const i = roots[Math.floor(r() * roots.length)];
    const p = V(P.getX(i) + (r() - 0.5) * 0.006, P.getY(i), P.getZ(i) + (r() - 0.5) * 0.006);
    const side = p.x < 0 ? -1 : 1, d = V(side * (0.45 + 0.4 * r()), 0.15, -0.55 - 0.3 * r()).normalize();
    const L = 0.2 + 0.11 * r(), step = L / K, tone = tones[Math.floor(r() * tones.length)], shade = 0.7 + 0.8 * r(), w = 0.0022 + 0.0016 * r(), base = pos.length / 3, ph = r() * 6.28;
    for (let k = 0; k <= K; k++) {
      // fuori dall'ellissoide della testa; davanti al volto si scosta di lato
      const q = p.clone().sub(C).divide(R), l = q.length(), lift = 1.03 + 0.09 * (s % 7) / 7;
      if (l < lift) p.copy(q.multiplyScalar(lift / Math.max(l, 1e-4)).multiply(R).add(C));
      if (p.z > -0.005 && p.y < 1.54 && Math.abs(p.x) < 0.072) p.x = side * 0.072;
      if (p.y < 1.37 && p.z < 0 && p.z > -0.085) p.z = -0.085;      // dietro le spalle, non dentro
      const out = p.clone().sub(C).normalize(), sv = V(0, 0, 0).crossVectors(d, out).normalize(), ww = w * (1 - 0.75 * k / K);
      for (const sg of [1, -1]) { const v = p.clone().addScaledVector(sv, ww * sg); pos.push(v.x - H.x, v.y - H.y, v.z - H.z); nor.push(out.x, out.y + 0.2, out.z); const sh = shade * (0.75 + 0.5 * k / K); col.push(tone.r * sh, tone.g * sh, tone.b * sh); }
      if (k) { const o = base + k * 2; ind.push(o - 2, o - 1, o, o - 1, o + 1, o); }
      d.lerp(V(0, -1, 0), 0.22).normalize();
      d.x += Math.sin(k * 1.5 + ph) * 0.09; d.z += Math.cos(k * 1.5 + ph) * 0.09; d.normalize();
      p.addScaledVector(d, step);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ind);
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide }));
  m.frustumCulled = false; m.receiveShadow = false; m.castShadow = true;
  let head; root.traverse((o) => { if (o.isBone && o.name === 'Head') head = o; }); head.add(m);
  // sopracciglia: peli corti lungo l'arcata, appoggiati sulla pelle
  {
    const bp = [], bn = [], bi = [];
    for (const sd of [-1, 1]) for (let s = 0; s < 220; s++) {
      const f = r(), ex = sd * (0.011 + 0.04 * f), ey = 1.5245 + 0.0045 * Math.sin(f * 2.6) + (r() - 0.5) * 0.0035;
      let zz = -1; for (let i = 0; i < P.count; i++) if (Math.abs(P.getX(i) - ex) < 0.005 && Math.abs(P.getY(i) - ey) < 0.005 && P.getZ(i) > zz) zz = P.getZ(i);
      if (zz < 0) continue;
      const b = bp.length / 3, L = 0.007, w = 0.00035;
      bp.push(ex - H.x, ey - H.y - w, zz - H.z + 0.0012, ex - H.x, ey - H.y + w, zz - H.z + 0.0012, ex - H.x + sd * L, ey - H.y + 0.0012, zz - H.z - 0.0006);
      bn.push(0, 0, 1, 0, 0, 1, 0, 0, 1); bi.push(b, b + 1, b + 2);
    }
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); bg.setAttribute('normal', new THREE.Float32BufferAttribute(bn, 3)); bg.setIndex(bi);
    head.add(new THREE.Mesh(bg, new THREE.MeshStandardMaterial({ color: '#160d08', roughness: 0.9, side: THREE.DoubleSide })));
  }
  // niente denti a vista (il muso è rientrato); occhi meno lucidi
  root.traverse((o) => { if (o.name === 'denti') o.visible = false; });
  head.children.forEach((o) => { if (o.material?.clearcoat) { o.material = o.material.clone(); o.material.color.set('#7d716a'); o.material.roughness = 0.45; o.material.clearcoat = 0.35; o.material.clearcoatRoughness = 0.3; } });
}
