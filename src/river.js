// Capitolo 9 — «Torniamo subito»: grotta, fiume, due uomini con la canna, due donne sulla soglia. Scena immaginata.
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

export const riverX = (z) => 4.3 + 0.9 * Math.sin(z * 0.17 + 1.1);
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
    for (let i = 0; i < 420; i++) { const z = 6 - Math.pow(r(), 1.4) * 40, side = r() < 0.5 ? -1 : 1, x = riverX(z) + side * (2.05 + (r() - 0.35) * 0.55); put(x, z, 0.05 + Math.pow(r(), 3) * 0.24, -0.03); }
    put(3.0, -0.8, 0.42); put(2.6, -7.6, 0.55); put(5.9, -4.0, 0.36, -0.08); put(4.9, -10.5, 0.5, -0.1);
    // acqua
    const NZ = 500, p = [], u = [], ix = [];
    for (let j = 0; j <= NZ; j++) { const z = 12 - 150 * Math.pow(j / NZ, 1.5), x = riverX(z), w = 2.3 + 0.35 * Math.sin(z * 0.31);
      p.push(x - w, 0.014, z, x + w, 0.014, z); u.push(0, z, 1, z); if (j < NZ) { const a = j * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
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
          vec3 c = mix(deep, sky, clamp(F + 0.12, 0.0, 1.0)) + uSunC * pow(max(dot(R, normalize(uSun)), 0.0), 220.0) * 2.0 + vec3(0.18) * max(ring, 0.0);
          float edge = smoothstep(0.0, 0.14, u.x) * smoothstep(1.0, 0.86, u.x); c = mix(vec3(0.05, 0.035, 0.02), c, smoothstep(0.0, 0.8, edge));
          float fd = length(cameraPosition - w) * uDens; c = mix(c, uFog, 1.0 - exp(-fd * fd));
          gl_FragColor = vec4(c, mix(0.55, 1.0, edge)); }` }));
    water.frustumCulled = false; G.add(water);
    // erba: quella della savana, tolta dal fiume, dalla grotta e rada sul sentiero
    const M = new THREE.Matrix4(), col = new THREE.Color(), P = V(0, 0, 0), keep = [];
    for (let i = 0; i < grass.count; i++) { grass.getMatrixAt(i, M); P.setFromMatrixPosition(M);
      if (Math.abs(P.x - riverX(P.z)) < 2.55 || (P.x < -0.3 && P.z < -5.7) || (P.x > -5.5 && P.x < 2.6 && P.z < -2.4 && P.z > -7 && r() < 0.8) || (P.z > -1.5 && r() < 0.5)) continue;
      grass.getColorAt(i, col); keep.push([M.clone(), col.clone()]); }
    for (let i = 0; i < 700; i++) { const z = 3 - r() * 30, side = r() < 0.5 ? -1 : 1, x = riverX(z) + side * (2.4 + r() * 0.35); if (side < 0 && z > -6.5 && z < -2.5) continue;
      o.position.set(x, 0, z); o.rotation.set(0, r() * 6.3, 0); o.scale.set(1.3, 0.55 + r() * 0.5, 1.3); o.updateMatrix(); keep.push([o.matrix.clone(), new THREE.Color().setHSL(0.19, 0.4, 0.22 + r() * 0.1)]); }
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
  { t0: 0.8, v: 1.3, face: 1.25, path: path([[-4.2, -8.2], [-4.1, -5.9], [-2.6, -4.6], [0.2, -3.6], [2.0, -3.3]]), sz: 1.0 },
  { t0: 1.9, v: 1.3, face: 1.45, path: path([[-4.6, -8.8], [-4.3, -6.1], [-2.8, -5.4], [0.0, -5.6], [1.75, -5.7]]), sz: 0.96 },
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
  let hitK = 0;
  actors.forEach((g, i) => {
    const c = CAST[i], B = g.userData.bones, sc = scaleH * c.sz, total = c.path.len, d = Math.min(total, Math.max(0, (T - c.t0) * c.v));
    const arr = c.t0 + total / c.v, k = ss(arr - 0.35, arr + 0.55, T), q = along(c.path, d);
    g.visible = T > c.t0 - 0.05; g.scale.setScalar(sc); g.position.set(q.x, 0, q.z);
    g.rotation.y = q.yaw + Math.atan2(Math.sin(c.face - q.yaw), Math.cos(c.face - q.yaw)) * k;
    g.userData.walkStill('Walk', d / (cycle * c.sz * (c.v < 1 ? 0.85 : 1)) + i * 0.37, k);
    const sway = Math.sin(t * 0.8 + i * 2);
    if (i < 2) {
      // braccia: in cammino la destra porta la canna, da fermo la tengono entrambe
      aim(g, B.Arm_R, B.ForeArm_R, [-0.18, -1, 0.12 + 0.3 * k], 1);
      aim(g, B.ForeArm_R, B.Hand_R, [0.12 + 0.2 * k, 0.25 - 0.15 * k, 1], 1);
      aim(g, B.Arm_L, B.ForeArm_L, [0.14, -0.9, 0.42], k);
      aim(g, B.ForeArm_L, B.Hand_L, [-0.75, 0.08, 0.72], k);
      g.updateMatrixWorld(true);
      const R = set.rods[i], hand = B.Fingers_R.getWorldPosition(V(0, 0, 0)).lerp(B.Hand_R.getWorldPosition(pa), 0.5);
      const flick = Math.exp(-Math.pow((T - arr - 1.4) * 2.2, 2));
      const dir = V(-0.05, 0.85 - 0.45 * k + 0.55 * flick + sway * 0.015 * k, 0.55 + 0.4 * k - 0.6 * flick).normalize().applyQuaternion(g.quaternion);
      R.rod.visible = g.visible; R.rod.position.copy(hand); R.rod.quaternion.setFromUnitVectors(V(0, 0, 1), dir); R.rod.updateMatrixWorld(true);
      const tip = R.rod.localToWorld(R.rod.userData.tip.clone()), cast = ss(arr + 1.5, arr + 2.3, T);
      const water = V(riverX(q.z) - 0.55 + (i ? 0.5 : 0), 0.02, q.z + (i ? -0.35 : 0.45));
      const hang = V(tip.x, tip.y - 0.42, tip.z);
      R.line.forEach((m) => (m.visible = g.visible));
      set.line(i, tip, hang.lerp(water, cast), 0.22 * cast);
      set.wU.uHit.value[i].copy(water); hitK = Math.max(hitK, ss(arr + 2.2, arr + 2.6, T));
    } else if (i === 2) {
      // mani sui fianchi
      aim(g, B.Arm_L, B.ForeArm_L, [0.62, -0.75, -0.18], k); aim(g, B.ForeArm_L, B.Hand_L, [-0.72, -0.66, 0.16], k);
      aim(g, B.Arm_R, B.ForeArm_R, [-0.62, -0.75, -0.18], k); aim(g, B.ForeArm_R, B.Hand_R, [0.72, -0.66, 0.16], k);
      B.Head?.rotateY(0.12 * sway * k);
    } else {
      // l'altra accenna un richiamo con il braccio, poi lo lascia cadere
      const w = ss(arr + 0.5, arr + 1.1, T) * (1 - ss(arr + 3.6, arr + 4.3, T));
      aim(g, B.Arm_R, B.ForeArm_R, [-0.75, 0.25, 0.3], w); aim(g, B.ForeArm_R, B.Hand_R, [-0.15 + 0.35 * Math.sin(t * 7), 1, 0.2], w);
      B.Head?.rotateY(-0.1 * sway * k);
    }
  });
  set.wU.uHitK.value = hitK;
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
