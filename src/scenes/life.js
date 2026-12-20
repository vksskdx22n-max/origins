// Capitolo 4 — Il soffio della vita: camini idrotermali, mondo microscopico (molecole, filo, membrana,
// divisione, endosimbiosi), mare basso (stromatoliti, ossigeno, Ediacara), pianeta (ossidazione, palla di neve).
import * as THREE from 'three';
import { SunShadow, SHADOW_PARS, shadowsOn } from '../shadows.js';
import { sessile } from '../models.js';
import { mulberry32, gauss, inSphere } from '../rng.js';
import { makeGlow, setGlow, valueNoise3 } from '../fx.js';
import { Planet } from '../planet.js';
import { NOISE3D } from '../glsl.js';

const C3 = (h) => new THREE.Color(h);

// ---------------------------------------------------------------- particelle generiche (fumo, neve, bolle)
const P_VERT = /* glsl */ `
  attribute vec4 aSeed;
  uniform float uTime, uSpeed, uH, uSize, uPR, uMode, uSpread;
  uniform vec3 uOrigin, uBox;
  varying float vA; varying float vS;
  void main() {
    vec3 p;
    if (uMode < 0.5) {               // colonna che sale (fumo / bolle) da un'origine per-particella
      float life = fract(aSeed.x + uTime * uSpeed * (0.6 + 0.6 * aSeed.y));
      float r = uSpread * (0.3 + life * 1.8) * aSeed.z;
      float a = aSeed.w * 6.2831 + uTime * 0.3;
      p = position + vec3(cos(a) * r, life * uH, sin(a) * r);
      vA = smoothstep(0.0, 0.08, life) * (1.0 - smoothstep(0.7, 1.0, life));
      vS = 1.0 + life * 2.5;
    } else {                         // particelle sospese che scendono lentamente in una scatola
      p = (vec3(aSeed.x, aSeed.y, aSeed.z) - 0.5) * uBox + uOrigin;
      p.y = uOrigin.y - uBox.y * 0.5 + mod(p.y - uOrigin.y + uBox.y * 0.5 - uTime * uSpeed * (0.5 + aSeed.w), uBox.y);
      p.x += sin(uTime * 0.3 + aSeed.w * 20.0) * 0.6;
      vA = 1.0; vS = 0.6 + aSeed.w;
    }
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = clamp(uSize * vS * uPR * 60.0 / max(-mv.z, 0.5), 0.0, 60.0 * uPR);
  }
`;
const P_FRAG = /* glsl */ `
  uniform vec3 uCol; uniform float uOp, uRing;
  varying float vA; varying float vS;
  void main() {
    vec2 d = gl_PointCoord - 0.5; float r = length(d) * 2.0; if (r > 1.0) discard;
    float a = mix(exp(-r * r * 2.5), smoothstep(0.6, 0.9, r) * (1.0 - smoothstep(0.9, 1.0, r)) + 0.1, uRing);
    gl_FragColor = vec4(uCol, a * vA * uOp);
  }
`;
export function particleSystem(n, rng, origins, opts) {
  const pos = new Float32Array(n * 3), seed = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const o = origins ? origins[i % origins.length] : [0, 0, 0];
    pos.set(o, i * 3); seed.set([rng(), rng(), rng(), rng()], i * 4);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));
  const u = {
    uTime: { value: 0 }, uSpeed: { value: opts.speed }, uH: { value: opts.h || 10 }, uSize: { value: opts.size },
    uPR: { value: 1 }, uMode: { value: opts.mode }, uSpread: { value: opts.spread || 1 },
    uOrigin: { value: new THREE.Vector3(...(opts.origin || [0, 0, 0])) }, uBox: { value: new THREE.Vector3(...(opts.box || [1, 1, 1])) },
    uCol: { value: C3(opts.color) }, uOp: { value: 0 }, uRing: { value: opts.ring || 0 },
  };
  const m = new THREE.ShaderMaterial({ vertexShader: P_VERT, fragmentShader: P_FRAG, uniforms: u, transparent: true, depthWrite: false,
    blending: opts.additive ? THREE.AdditiveBlending : THREE.NormalBlending });
  const p = new THREE.Points(g, m); p.frustumCulled = false;
  return p;
}

// ---------------------------------------------------------------- membrana iridescente
const MEM_VERT = /* glsl */ `
  varying vec3 vN; varying vec3 vV; varying vec3 vP;
  void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = position;
    vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }
`;
const MEM_FRAG = /* glsl */ `
  ${NOISE3D}
  uniform vec3 uCol; uniform float uI, uTime;
  varying vec3 vN; varying vec3 vV; varying vec3 vP;
  void main() {
    float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.0);
    float n = snoise(normalize(vP) * 3.0 + uTime * 0.2);
    vec3 irid = 0.5 + 0.5 * cos(6.2831 * (vec3(0.0, 0.33, 0.67) + f * 1.5 + n * 0.3));
    vec3 c = mix(uCol, irid, 0.35) * (f * 0.9 + 0.06);
    gl_FragColor = vec4(c * uI, 1.0);
  }
`;
export function membrane(color, seg = 64) {
  const u = { uCol: { value: C3(color) }, uI: { value: 0 }, uTime: { value: 0 } };
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, seg, Math.round(seg * 0.75)),
    new THREE.ShaderMaterial({ vertexShader: MEM_VERT, fragmentShader: MEM_FRAG, uniforms: u, transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  m.userData.u = u;
  return m;
}

// ---------------------------------------------------------------- fondale marino con caustiche
const FLOOR_VERT = /* glsl */ `
  varying vec3 vW; varying vec3 vN;
  void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }
`;
const FLOOR_FRAG = /* glsl */ `
  ${NOISE3D}
  uniform vec3 uA, uB, uFog, uLight, uGlowCol; uniform float uFogD, uTime, uCaus, uBands, uGreen, uGlow;
  uniform vec3 uVents[5];
  varying vec3 vW; varying vec3 vN;
  ${SHADOW_PARS}
  void main() {
    float n = snoise(vW * 0.08) * 0.5 + snoise(vW * 0.5) * 0.25;
    vec3 col = mix(uA, uB, clamp(n + 0.5, 0.0, 1.0));
    // bande delle stromatoliti (strati)
    float band = sin(vW.y * 9.0 + n * 2.0) * 0.5 + 0.5;
    n = clamp(n, -1.0, 1.0);
    col *= mix(1.0, 0.75 + 0.35 * band, uBands);
    col = mix(col, vec3(0.16, 0.36, 0.14) * (0.7 + 0.6 * n), uGreen * smoothstep(0.3, 0.9, vN.y) * uBands);
    // caustiche
    vec2 q = vW.xz * 0.18;
    float c1 = snoise(vec3(q, uTime * 0.5)), c2 = snoise(vec3(q * 1.7 + 4.0, uTime * 0.6));
    float caus = pow(max(1.0 - abs(c1 + c2) * 0.6, 0.0), 6.0);
    float lit = max(dot(normalize(vN), normalize(vec3(0.2, 1.0, 0.1))), 0.0);
    float shd = sunShadow(vW + vN * 0.05);
    vec3 c = col * (uLight * (0.25 + 0.75 * lit * shd) + caus * uCaus * lit * shd);
    // bagliore dei camini
    float g = 0.0;
    for (int i = 0; i < 5; i++) { float d = length(vW.xz - uVents[i].xz); g += exp(-d * 0.09); }
    c += uGlowCol * g * uGlow * (0.5 + 0.5 * lit) * 0.6;
    float fd = length(vW - cameraPosition);
    gl_FragColor = vec4(mix(c, uFog, 1.0 - exp(-pow(uFogD * fd, 2.0))), 1.0);
  }
`;
export function floorMat(o) {
  return new THREE.ShaderMaterial({
    vertexShader: FLOOR_VERT, fragmentShader: FLOOR_FRAG,
    uniforms: {
      uA: { value: C3(o.a) }, uB: { value: C3(o.b) }, uFog: { value: C3(o.fog) }, uLight: { value: C3(o.light) }, uGlowCol: { value: C3(o.glow || '#000000') },
      uFogD: { value: o.fogD }, uTime: { value: 0 }, uCaus: { value: o.caus || 0 }, uBands: { value: o.bands || 0 }, uGreen: { value: 0 }, uGlow: { value: 0 },
      uVents: { value: (o.vents || []).concat(Array(5).fill([0, -999, 0])).slice(0, 5).map((v) => new THREE.Vector3(v[0], v[1], v[2])) },
      uShadowMap: { value: null }, uShadowMat: { value: new THREE.Matrix4() }, uShadowOn: { value: 0 }, uShadowTexel: { value: 0.001 }, uShadowDark: { value: 0.5 },
    },
  });
}

export class LifeScene {
  constructor(data, preset, cfg) {
    this.d = data; this.cfg = cfg; this.preset = preset; this.k = preset.particle_scale;
    this.rng = mulberry32(cfg.seed); this.nz = valueNoise3(cfg.seed);
    this.sets = [new THREE.Scene(), new THREE.Scene(), new THREE.Scene(), new THREE.Scene()];
    this.sets.forEach((s) => (s.background = new THREE.Color(0x000000)));
    this.cur = 0;
    this._deep(); this._micro(); this._shallow(); this._planet();
  }
  get scene() { return this.sets[this.cur]; }
  shadowPending() { return this.cur === 2 && this.shShadow.enabled && !this.shSun.shadow.map; }
  n(b) { return Math.max(400, Math.round(b * this.k)); }

  _terrain(size, segs, amp, fx) {
    const g = new THREE.PlaneGeometry(size, size, segs, segs); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, fx ? fx(x, z) : this.nz(x * 0.01, 1, z * 0.01, 4) * amp); }
    g.computeVertexNormals();
    return g;
  }

  // ------------------------------------------------------------ abisso
  _deep() {
    const S = this.sets[0], D = this.cfg.deep, r = this.rng;
    S.background = C3(D.fog);
    const vents = this.cfg.vents;
    this.deepFloor = new THREE.Mesh(this._terrain(D.floor, 160, 6),
      floorMat({ a: '#141618', b: '#2c2824', fog: D.fog, light: '#1c3a50', glow: D.glow, fogD: 0.010, vents }));
    S.add(this.deepFloor);
    // camini: profili frastagliati
    const mat = new THREE.MeshStandardMaterial({ color: '#2a2622', roughness: 0.95, emissive: '#3a1004', emissiveIntensity: 0.0 });
    this.ventMat = mat;
    vents.forEach((v, vi) => {
      const pts = [];
      const H = v[3];
      for (let k = 0; k <= 14; k++) {
        const y = (k / 14) * H;
        const rr = (4.2 - 3.0 * (k / 14)) * (0.8 + 0.4 * r()) + (k === 14 ? -0.6 : 0);
        pts.push(new THREE.Vector2(Math.max(0.5, rr), y));
      }
      const lathe = new THREE.LatheGeometry(pts, 18);
      const pp = lathe.attributes.position;
      for (let i = 0; i < pp.count; i++) {
        const x = pp.getX(i), y = pp.getY(i), z = pp.getZ(i);
        const k = 1 + this.nz(x * 0.4 + vi, y * 0.3, z * 0.4, 3) * 0.5;
        pp.setXYZ(i, x * k, y, z * k);
      }
      lathe.computeVertexNormals();
      const m = new THREE.Mesh(lathe, mat); m.position.set(v[0], v[1], v[2]);
      S.add(m);
      const L = new THREE.PointLight(D.glow, 0, 60, 1.6); L.position.set(v[0], v[1] + H + 1, v[2]);
      S.add(L); (this.ventLights = this.ventLights || []).push(L);
    });
    S.add(new THREE.AmbientLight(D.ambient, 1.6));
    const dh = new THREE.DirectionalLight('#5a8aa8', 0.5); dh.position.set(-10, 40, 30); S.add(dh);
    this.deepFog = new THREE.FogExp2(D.fog, 0.010); S.fog = this.deepFog;
    // fumo nero e neve marina
    this.smoke = particleSystem(this.n(D.smoke), r, vents.map((v) => [v[0], v[1] + v[3], v[2]]),
      { mode: 0, speed: 0.12, h: 45, size: 1.6, spread: 3.0, color: '#0a0806' });
    S.add(this.smoke);
    this.smokeGlow = particleSystem(this.n(D.smoke * 0.3), r, vents.map((v) => [v[0], v[1] + v[3], v[2]]),
      { mode: 0, speed: 0.25, h: 6, size: 1.0, spread: 1.0, color: '#ff8a3a', additive: true });
    S.add(this.smokeGlow);
    this.snow = particleSystem(this.n(D.snow), r, null, { mode: 1, speed: 1.2, size: 0.14, color: '#9ab8c8', origin: [0, 30, -40], box: [160, 70, 180], additive: true });
    S.add(this.snow);
  }

  // ------------------------------------------------------------ microscopico
  _micro() {
    const S = this.sets[1], M = this.cfg.micro, r = this.rng;
    const bg = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      uniforms: { uA: { value: C3(M.bg_a) }, uB: { value: C3(M.bg_b) } },
      vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 uA, uB; varying vec3 vD; void main(){ gl_FragColor = vec4(mix(uA, uB, smoothstep(-0.6, 0.8, vD.y)), 1.0); }',
    }));
    S.add(bg);
    // molecole sparse (mondo "brodo")
    const nm = this.n(M.molecules);
    const geo = new THREE.SphereGeometry(0.22, 10, 8);
    this.mols = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.1 }), nm);
    this.molData = [];
    const cols = M.base_cols.map(C3).concat([C3('#c8c8c8'), C3('#9a9aff')]);
    for (let i = 0; i < nm; i++) {
      this.molData.push({ p: new THREE.Vector3(...inSphere(r).map((v) => v * 40)), s: 0.5 + r() * 1.2, ph: r() * 10 });
      this.mols.setColorAt(i, cols[i % cols.length]);
    }
    this.mols.frustumCulled = false;
    S.add(this.mols);
    // filo (catena elicoidale) e sua copia
    const mkStrand = () => {
      const sm = new THREE.InstancedMesh(new THREE.SphereGeometry(0.38, 16, 12), new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.15 }), M.strand);
      for (let i = 0; i < M.strand; i++) sm.setColorAt(i, C3(M.base_cols[i % 4]));
      sm.frustumCulled = false; S.add(sm);
      return sm;
    };
    this.strandA = mkStrand(); this.strandB = mkStrand();
    this.strandScatter = Array.from({ length: M.strand }, () => new THREE.Vector3(...inSphere(r).map((v) => v * 18)));
    this.memA = membrane('#8ae0d0'); this.memB = membrane('#8ae0d0');
    S.add(this.memA, this.memB);
    // eucariote: cellula grande, nucleo, batterio inglobato
    this.cell = membrane('#b8e08a'); S.add(this.cell);
    this.nucleus = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 30), new THREE.MeshStandardMaterial({ color: '#6a4a8a', roughness: 0.5, transparent: true, emissive: '#2a1440', emissiveIntensity: 0.6 }));
    S.add(this.nucleus);
    this.bact = new THREE.Mesh(new THREE.CapsuleGeometry(0.9, 2.2, 8, 16), new THREE.MeshStandardMaterial({ color: '#d87a3a', roughness: 0.45, emissive: '#5a2008', emissiveIntensity: 0.5, transparent: true }));
    S.add(this.bact);
    S.add(new THREE.AmbientLight('#9fd0d8', 0.6));
    const dl = new THREE.DirectionalLight('#ffffff', 1.6); dl.position.set(5, 8, 10); S.add(dl);
    this._m4 = new THREE.Matrix4(); this._v = new THREE.Vector3();
  }

  // ------------------------------------------------------------ mare basso / Ediacara
  _shallow() {
    const S = this.sets[2], H = this.cfg.shallow, r = this.rng, nz = this.nz;
    this.shFogCol = C3(H.water_a);
    S.background = this.shFogCol.clone();
    this.shFloor = new THREE.Mesh(this._terrain(H.floor, 180, 0, (x, z) => nz(x * 0.02, 2, z * 0.02, 3) * 2.5),
      floorMat({ a: '#8a7a5a', b: '#c8b58a', fog: H.water_a, light: '#7ab8b0', fogD: 0.018, caus: 1.6 }));
    S.add(this.shFloor);
    // stromatoliti: cupole e colonne con bande
    this.strom = new THREE.Group();
    const sm = floorMat({ a: '#5a4a30', b: '#8a7650', fog: H.water_a, light: '#7ab8b0', fogD: 0.018, caus: 1.2, bands: 1 });
    this.stromMat = sm;
    for (let i = 0; i < H.strom; i++) {
      const h = 1.2 + r() * 4.5, w = 1.2 + r() * 3.2;
      const pts = []; for (let k = 0; k <= 10; k++) { const t = k / 10; pts.push(new THREE.Vector2(w * Math.sqrt(1 - Math.pow(t, 2.2)) + 0.05, t * h)); }
      const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 20), sm);
      const a = r() * Math.PI * 2, d = 3 + Math.pow(r(), 0.7) * 60;
      m.position.set(Math.cos(a) * d, -0.3, Math.sin(a) * d - 15);
      m.userData.h = h;
      this.strom.add(m);
    }
    S.add(this.strom);
    // fronde e dischi di Ediacara
    this.edia = new THREE.Group();
    const frondMat = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: { uFog: { value: C3(H.ediacara_water) }, uTime: { value: 0 } },
      vertexShader: `varying vec2 vUv; varying vec3 vW; uniform float uTime;
        void main(){ vUv = uv; vec3 p = position; p.x += sin(uTime * 0.8 + position.y * 0.5 + modelMatrix[3].x) * 0.25 * uv.y * uv.y;
          vec4 w = modelMatrix * vec4(p, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform vec3 uFog; varying vec2 vUv; varying vec3 vW;
        void main(){ float rib = abs(sin(vUv.y * 60.0)) ; float edge = 1.0 - pow(abs(vUv.x - 0.5) * 2.0, 3.0);
          float shape = (1.0 - pow(abs(vUv.x - 0.5) * 2.0 / max(sin(vUv.y * 3.14159), 0.05), 2.0));
          if (shape < 0.0) discard;
          vec3 c = mix(vec3(0.26, 0.2, 0.16), vec3(0.46, 0.36, 0.27), rib * 0.5 + 0.3) * (0.6 + 0.4 * edge);
          float fd = length(vW - cameraPosition);
          gl_FragColor = vec4(mix(c, uFog, 1.0 - exp(-pow(0.02 * fd, 2.0))), 1.0); }`,
    });
    this.frondMat = frondMat;
    for (let i = 0; i < H.fronds; i++) {
      const h = 2.5 + r() * 6, w = h * 0.32;
      const real = sessile('charnia', h + 0.6, { phase: i * 0.61 });
      let m;
      if (real) m = real;
      else { const g = new THREE.PlaneGeometry(w, h, 1, 12); g.translate(0, h / 2 + 0.6, 0); m = new THREE.Mesh(g, frondMat); }
      const a = r() * Math.PI * 2, d = 2 + Math.pow(r(), 0.8) * 40;
      m.position.set(Math.cos(a) * d, 0, Math.sin(a) * d - 12); m.rotation.y = r() * Math.PI;
      m.userData.h = h;
      this.edia.add(m);
      if (real) continue;
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.8, 6), new THREE.MeshStandardMaterial({ color: '#7a6048' }));
      stalk.position.set(m.position.x, 0.3, m.position.z); this.edia.add(stalk);
      const hold = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#8a6a50' }));
      hold.position.set(m.position.x, 0, m.position.z); this.edia.add(hold);
    }
    const discMat = new THREE.ShaderMaterial({
      uniforms: { uFog: { value: C3(H.ediacara_water) } },
      vertexShader: 'varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
      fragmentShader: `uniform vec3 uFog; varying vec2 vUv; varying vec3 vW;
        void main(){ vec2 q = vUv - 0.5; float r = length(q) * 2.0; if (r > 1.0) discard;
          float rib = abs(sin(q.y * 50.0)); float mid = smoothstep(0.03, 0.0, abs(q.x));
          vec3 c = mix(vec3(0.3, 0.22, 0.17), vec3(0.45, 0.34, 0.26), rib) * (1.0 - 0.3 * r) * (1.0 - 0.4 * mid);
          float fd = length(vW - cameraPosition);
          gl_FragColor = vec4(mix(c, uFog, 1.0 - exp(-pow(0.02 * fd, 2.0))), 1.0); }`,
    });
    for (let i = 0; i < H.discs; i++) {
      const s = 0.8 + r() * 2.2;
      const m = new THREE.Mesh(new THREE.CircleGeometry(1, 40), discMat);
      m.rotation.x = -Math.PI / 2; m.rotation.z = r() * Math.PI;
      m.scale.set(s * 0.7, s, 1);
      const a = r() * Math.PI * 2, d = 2 + Math.pow(r(), 0.8) * 35;
      m.position.set(Math.cos(a) * d, 0.12, Math.sin(a) * d - 10);
      this.edia.add(m);
    }
    S.add(this.edia);
    // ombre delle fronde sul fondale (luce dall'alto, come la direzione d'illuminazione del fondale)
    this.shSun = new THREE.DirectionalLight('#ffffff', 0); S.add(this.shSun); S.add(this.shSun.target);
    this.shShadow = new SunShadow(this.shSun, this.preset.shadow_map || 0, 14);
    this.shShadow.setDir(new THREE.Vector3(0.2, 1.0, 0.1));
    this.shShadow.uniforms.uShadowDark.value = 0.45;
    Object.assign(this.shFloor.material.uniforms, this.shShadow.uniforms);
    shadowsOn(this.edia, true, true);
    // superficie dell'acqua vista da sotto e raggi di luce
    this.surf = new THREE.Mesh(new THREE.PlaneGeometry(800, 800, 1, 1), new THREE.ShaderMaterial({
      side: THREE.DoubleSide, transparent: true, depthWrite: false,
      uniforms: { uTime: { value: 0 }, uCol: { value: C3(H.water_b) } },
      vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
      fragmentShader: `${NOISE3D} uniform float uTime; uniform vec3 uCol; varying vec3 vW;
        void main(){ float n = snoise(vec3(vW.xz * 0.05, uTime * 0.3)) * 0.5 + snoise(vec3(vW.xz * 0.2, uTime * 0.7)) * 0.25;
          float d = length(vW.xz - cameraPosition.xz);
          float a = exp(-d * 0.012);
          gl_FragColor = vec4(uCol * (0.9 + n * 0.6) + pow(max(n, 0.0), 3.0) * 0.8, a * 0.85); }`,
    }));
    this.surf.rotation.x = Math.PI / 2; this.surf.position.y = H.surface_y;
    S.add(this.surf);
    this.rays = new THREE.Group();
    const rayMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { uI: { value: 0 }, uTime: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: 'uniform float uI, uTime; varying vec2 vUv; void main(){ float a = pow(vUv.y, 1.5) * (1.0 - pow(abs(vUv.x - 0.5) * 2.0, 2.0)); gl_FragColor = vec4(vec3(0.55, 0.8, 0.75) * a * uI * 0.12, 1.0); }',
    });
    this.rayMat = rayMat;
    for (let i = 0; i < 14; i++) {
      const g = new THREE.PlaneGeometry(3 + r() * 5, 60); g.translate(0, -30, 0);
      const m = new THREE.Mesh(g, rayMat);
      m.position.set((r() - 0.5) * 70, H.surface_y, (r() - 0.5) * 50 - 15);
      m.rotation.set(0.25, r() * Math.PI, 0.15);
      this.rays.add(m);
    }
    S.add(this.rays);
    // bolle di ossigeno e particelle sospese
    const tops = this.strom.children.map((m) => [m.position.x, m.userData.h - 0.3, m.position.z]);
    this.bubbles = particleSystem(this.n(H.bubbles), r, tops, { mode: 0, speed: 0.09, h: H.surface_y, size: 0.35, spread: 0.4, color: '#dff6ff', ring: 1, additive: true });
    S.add(this.bubbles);
    this.motes = particleSystem(this.n(H.motes), r, null, { mode: 1, speed: 0.25, size: 0.12, color: '#cfe8e0', origin: [0, 15, -15], box: [90, 34, 90], additive: true });
    S.add(this.motes);
    S.add(new THREE.AmbientLight('#7ab8c0', 0.6));
    const dl = new THREE.DirectionalLight('#e8f6f0', 1.2); dl.position.set(4, 20, 6); S.add(dl);
    this.shFog = new THREE.FogExp2(H.water_a, 0.018); S.fog = this.shFog;
  }

  // ------------------------------------------------------------ pianeta
  _planet() {
    const S = this.sets[3], r = this.rng;
    const ns = 4000, sp = new Float32Array(ns * 3);
    for (let i = 0; i < ns; i++) { const d = inSphere(r); const l = Math.hypot(...d) || 1; sp.set(d.map((v) => (v / l) * 3500), i * 3); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    S.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xbfbfbf, size: 1.0, sizeAttenuation: false, transparent: true, opacity: 0.7, depthWrite: false })));
    this.sunDir = new THREE.Vector3(...this.cfg.sun_dir).normalize();
    this.sunGlow = makeGlow('#fff0d0'); this.sunGlow.material.depthTest = true; this.sunGlow.renderOrder = 0; this.sunGlow.position.copy(this.sunDir.clone().multiplyScalar(3200)); S.add(this.sunGlow);
    this.planet = new Planet(this.cfg.planet_colors, 2.4, this.preset.nucleus_segments * 2);
    this.planet.group.scale.setScalar(100);
    S.add(this.planet.group);
  }

  gradeFog() { return new THREE.Color(0x06202a); }

  update(s, t, camera, pixelRatio, bufferHeight) {
    const set = Math.round(s.set);
    this.cur = set === 4 ? 2 : Math.min(3, set);
    const pr = bufferHeight / this.cfg.point_ref_height;
    const P = (p, op) => { p.visible = op > 0.001; p.material.uniforms.uOp.value = op; p.material.uniforms.uTime.value = t; p.material.uniforms.uPR.value = pr; };

    if (this.cur === 0) {
      this.deepFloor.material.uniforms.uTime.value = t;
      this.deepFloor.material.uniforms.uGlow.value = s.l_vent;
      this.ventLights.forEach((L, i) => (L.intensity = s.l_vent * (80 + 20 * Math.sin(t * 2 + i))));
      this.ventMat.emissiveIntensity = s.l_vent * 0.6;
      P(this.smoke, s.l_vent * 0.55); P(this.smokeGlow, s.l_vent * 0.5); P(this.snow, s.l_snow * 0.5);
    }

    if (this.cur === 1) {
      const M = this.cfg.micro;
      // molecole: moto browniano
      this.mols.visible = s.m_mol > 0.001;
      this.molData.forEach((m, i) => {
        this._v.copy(m.p).add(new THREE.Vector3(Math.sin(t * 0.7 + m.ph) * 1.2, Math.cos(t * 0.5 + m.ph * 1.3) * 1.2, Math.sin(t * 0.6 + m.ph * 0.7) * 1.2));
        this._m4.makeScale(m.s * s.m_mol, m.s * s.m_mol, m.s * s.m_mol).setPosition(this._v);
        this.mols.setMatrixAt(i, this._m4);
      });
      this.mols.instanceMatrix.needsUpdate = true;
      // filo: assemblaggio e divisione
      const div = s.m_divide, sep = div * M.membrane_r * 1.25;
      const place = (sm, dx, show) => {
        sm.visible = show > 0.001;
        for (let i = 0; i < M.strand; i++) {
          const f = Math.min(1, Math.max(0, s.m_strand * 1.3 - (i / M.strand) * 0.3));
          const a = i * 0.55 + t * 0.3, x = (i / (M.strand - 1) - 0.5) * M.helix_len * (1 - 0.55 * s.m_membrane);
          const helix = new THREE.Vector3(x, Math.cos(a) * M.helix_r, Math.sin(a) * M.helix_r);
          // dentro la membrana il filo si raccoglie su sé stesso
          const coil = new THREE.Vector3(Math.cos(i * 0.9 + t * 0.2) * 2.2, Math.sin(i * 0.37) * 2.2, Math.sin(i * 0.9 + t * 0.2) * 2.2);
          helix.lerp(coil, s.m_membrane * 0.8);
          const pos = this.strandScatter[i].clone().lerp(helix, f * f * (3 - 2 * f));
          pos.x += dx;
          const sc = show * (0.4 + 0.6 * f);
          this._m4.makeScale(sc, sc, sc).setPosition(pos);
          sm.setMatrixAt(i, this._m4);
        }
        sm.instanceMatrix.needsUpdate = true;
      };
      place(this.strandA, -sep, s.m_strand > 0 && s.m_euk < 0.5 ? 1 : 0);
      place(this.strandB, sep, div > 0.02 && s.m_euk < 0.5 ? Math.min(1, div * 3) : 0);
      const memR = M.membrane_r * (0.85 + 0.15 * Math.sin(t * 1.2) * 0.1);
      [[this.memA, -sep, 1], [this.memB, sep, div > 0.02 ? 1 : 0]].forEach(([m, dx, on]) => {
        const v = s.m_membrane * on * (s.m_euk < 0.5 ? 1 : 0);
        m.visible = v > 0.001; m.position.set(dx, 0, 0);
        const squash = 1 - 0.25 * Math.sin(Math.min(1, div) * Math.PI);
        m.scale.set(memR * (div > 0.02 ? 0.82 : 1) * (2 - squash), memR * squash * (div > 0.02 ? 0.82 : 1), memR * squash * (div > 0.02 ? 0.82 : 1));
        m.userData.u.uI.value = v; m.userData.u.uTime.value = t;
      });
      // eucariote
      const E = s.m_euk;
      this.cell.visible = E > 0.001; this.nucleus.visible = E > 0.001; this.bact.visible = E > 0.001;
      this.cell.scale.setScalar(M.cell_r); this.cell.userData.u.uI.value = E; this.cell.userData.u.uTime.value = t;
      this.nucleus.scale.setScalar(3.2); this.nucleus.position.set(-1.5, 0.5, 0); this.nucleus.material.opacity = E;
      const e = s.m_engulf, ee = e * e * (3 - 2 * e);
      this.bact.position.set(THREE.MathUtils.lerp(17, 4.5, ee), THREE.MathUtils.lerp(4, -3, ee), THREE.MathUtils.lerp(2, 1, ee));
      this.bact.rotation.set(t * 0.4, t * 0.3, 0.6);
      this.bact.material.opacity = E;
      this.bact.material.color.set(e > 0.85 ? '#e8a24a' : '#d87a3a');
    }

    if (this.cur === 2) {
      const ed = s.s_ediacara;
      this.shShadow.follow(camera, 8);
      const fogCol = this.shFogCol.clone().lerp(C3(this.cfg.shallow.ediacara_water), ed);
      this.shFog.color.copy(fogCol); this.sets[2].background.copy(fogCol);
      [this.shFloor.material, this.stromMat].forEach((m) => {
        m.uniforms.uTime.value = t; m.uniforms.uFog.value.copy(fogCol); m.uniforms.uGreen.value = s.s_green;
      });
      this.strom.children.forEach((m) => { m.scale.set(1, Math.max(0.05, s.s_strom), 1); });
      this.strom.visible = s.s_strom > 0.01;
      this.edia.visible = ed > 0.5;
      this.edia.children.forEach((m) => { if (m.userData.h) m.scale.setScalar(Math.max(0.01, s.e_fronds)); });
      this.frondMat.uniforms.uTime.value = t;
      this.edia.children.forEach((m) => m.userData.isModel && m.userData.animate(t));
      this.surf.material.uniforms.uTime.value = t;
      this.rays.visible = s.s_rays > 0.01;
      this.rayMat.uniforms.uI.value = s.s_rays * (0.8 + 0.2 * Math.sin(t * 0.7));
      this.rays.children.forEach((m, i) => (m.rotation.z = 0.15 + Math.sin(t * 0.2 + i) * 0.05));
      P(this.bubbles, s.s_bubbles * 0.8); P(this.motes, 0.35);
    }

    if (this.cur === 3) {
      setGlow(this.sunGlow, camera, 1.0, 260, t);
      this.planet.group.rotation.y = t * 0.02;
      this.planet.set({ sun: this.sunDir, magma: 0, crust: 1, ocean: s.p_ocean, impacts: 0, time: t, vis: s.p_vis,
        steam: 0.12 + s.p_haze * 0.45, steamCol: C3('#e8e8e8').lerp(C3('#d8a860'), Math.min(1, s.p_haze * 1.25)),
        atmo: 0.35, atmoMix: 1 - s.p_haze, ice: s.p_ice, rust: s.p_rust });
    }
  }
}
