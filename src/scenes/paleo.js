// Capitolo 5 — Paleozoico: mare cambriano e devoniano, terraferma (prime piante, Tiktaalik, foreste del
// Carbonifero, Meganeura, deserto permiano), Pangea ed estinzione di fine Permiano.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mulberry32, inSphere } from '../rng.js';
import { makeGlow, setGlow, valueNoise3 } from '../fx.js';
import { Planet } from '../planet.js';
import { NOISE3D } from '../glsl.js';
import { particleSystem, floorMat } from './life.js';
import * as CR from '../creatures.js';
import { creature } from '../models.js';
import { SunShadow, SHADOW_PARS, shadowsOn } from '../shadows.js';

const C3 = (h) => new THREE.Color(h);

// unisce i figli di più gruppi per materiale: poche chiamate di disegno anche con centinaia di piante
export function mergeByMaterial(groups) {
  const byMat = new Map();
  groups.forEach((g) => {
    g.updateMatrixWorld(true);
    g.traverse((o) => {
      if (!o.isMesh) return;
      const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      ['uv1', 'uv2'].forEach((a) => geo.deleteAttribute(a));
      geo.applyMatrix4(o.matrixWorld);
      if (!byMat.has(o.material)) byMat.set(o.material, []);
      byMat.get(o.material).push(geo);
    });
  });
  const out = new THREE.Group();
  byMat.forEach((geos, mat) => { const m = new THREE.Mesh(mergeGeometries(geos, false), mat); m.frustumCulled = false; out.add(m); });
  return out;
}

export const TERR_VERT = /* glsl */ `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
// terreno: normali lisce per vertice (le normali da derivate mostravano gli spigoli dei triangoli della griglia)
export const TERRN_VERT = /* glsl */ `varying vec3 vW; varying vec3 vN; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`;
export const TERR_FRAG = /* glsl */ `
  ${NOISE3D}
  uniform vec3 uA, uB, uSunDir, uSunCol, uHs, uHg, uFog; uniform float uSunI, uFogD, uGreen, uAsh, uTime, uSandH;
  varying vec3 vW; varying vec3 vN;
  ${SHADOW_PARS}
  void main() {
    vec3 n = normalize(vN);
    float k = snoise(vW * 0.05) * 0.5 + snoise(vW * 0.3) * 0.3;
    vec3 c = mix(uA, uB, clamp(k + 0.5, 0.0, 1.0));
    float sand = smoothstep(uSandH, uSandH - 0.6, vW.y);
    c = mix(c, vec3(0.62, 0.56, 0.44), sand * 0.6);
    float moss = smoothstep(-0.2, 0.5, snoise(vW * 0.12) + uGreen * 1.2 - 0.6) * uGreen * (1.0 - sand * 0.7);
    c = mix(c, vec3(0.16, 0.3, 0.1) * (0.8 + 0.4 * k), moss);
    c = mix(c, vec3(0.28, 0.27, 0.26) * (0.8 + 0.3 * k), uAsh);
    float nd = max(dot(n, uSunDir), 0.0) * sunShadow(vW + n * 0.05);
    vec3 col = c * (uSunCol * nd * uSunI + mix(uHg, uHs, n.y * 0.5 + 0.5) * 0.9);
    float d = length(vW - cameraPosition);
    gl_FragColor = vec4(mix(col, uFog, 1.0 - exp(-pow(uFogD * d, 2.0))), 1.0);
  }
`;
export const WATER_FRAG = /* glsl */ `
  ${NOISE3D}
  uniform vec3 uWater, uSky, uSunDir, uSunCol, uFog; uniform float uFogD, uTime, uSunI;
  varying vec3 vW;
  void main() {
    vec3 v = normalize(cameraPosition - vW);
    float r = snoise(vec3(vW.xz * 0.3, uTime * 0.5)) * 0.5 + snoise(vec3(vW.xz * 1.1, uTime)) * 0.25;
    vec3 n = normalize(vec3(r * 0.12, 1.0, r * 0.1));
    float fr = pow(1.0 - max(dot(n, v), 0.0), 4.0);
    vec3 col = mix(uWater, uSky, 0.2 + fr * 0.7) + uSunCol * pow(max(dot(n, normalize(uSunDir + v)), 0.0), 140.0) * uSunI;
    float d = length(vW - cameraPosition);
    gl_FragColor = vec4(mix(col, uFog, 1.0 - exp(-pow(uFogD * d, 2.0))), 1.0);
  }
`;
export const SKY_FRAG = /* glsl */ `
  uniform vec3 uTop, uHor, uSunDir, uSunCol, uFog; uniform float uSunI;
  varying vec3 vD;
  void main() { vec3 d = normalize(vD); float y = clamp(d.y, -0.2, 1.0);
    vec3 c = mix(uHor, uTop, pow(max(y, 0.0), 0.5)); float s = max(dot(d, uSunDir), 0.0);
    c += uSunCol * (pow(s, 500.0) * 2.5 + pow(s, 10.0) * 0.2) * uSunI;
    c = mix(uFog, c, smoothstep(-0.1, 0.08, d.y)); gl_FragColor = vec4(c, 1.0); }
`;

export class PaleoScene {
  constructor(data, preset, cfg) {
    this.d = data; this.cfg = cfg; this.preset = preset; this.k = preset.particle_scale;
    this.rng = mulberry32(cfg.seed); this.nz = valueNoise3(cfg.seed);
    this.sets = [new THREE.Scene(), new THREE.Scene(), new THREE.Scene()];
    this.cur = 0;
    this._sea(); this._land(); this._planet();
  }
  get scene() { return this.sets[this.cur]; }
  n(b) { return Math.max(300, Math.round(b * this.k)); }

  // ------------------------------------------------------------ mare
  _sea() {
    const S = this.sets[0], C = this.cfg.sea, r = this.rng, nz = this.nz;
    S.background = C3(C.water_c);
    S.fog = new THREE.FogExp2(C.water_c, 0.03);
    const g = new THREE.PlaneGeometry(C.floor, C.floor, 160, 160); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    this.seaH = (x, z) => nz(x * 0.03, 3, z * 0.03, 3) * 2.2 * Math.min(1, Math.hypot(x, z + 3) / 25);
    for (let i = 0; i < p.count; i++) p.setY(i, this.seaH(p.getX(i), p.getZ(i)));
    g.computeVertexNormals();
    this.seaFloor = new THREE.Mesh(g, floorMat({ a: '#6a604a', b: '#a8987a', fog: C.water_c, light: C.light, fogD: 0.03, caus: 1.3 }));
    S.add(this.seaFloor);
    // ombre sul fondale: luce dall'alto (stessa direzione dell'illuminazione del fondale), morbide sott'acqua
    this.seaSun = new THREE.DirectionalLight('#ffffff', 0); S.add(this.seaSun); S.add(this.seaSun.target);
    this.seaShadow = new SunShadow(this.seaSun, this.preset.shadow_map || 0, 14);
    this.seaShadow.setDir(new THREE.Vector3(0.2, 1.0, 0.1));
    this.seaShadow.uniforms.uShadowDark.value = 0.5;
    Object.assign(this.seaFloor.material.uniforms, this.seaShadow.uniforms);
    S.add(new THREE.AmbientLight('#7ab0b8', 0.9));
    const dl = new THREE.DirectionalLight('#e8f4f0', 1.3); dl.position.set(3, 20, 8); S.add(dl);
    // raggi di luce
    this.rayMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uI: { value: 1 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: 'uniform float uI; varying vec2 vUv; void main(){ float a = pow(vUv.y, 1.5) * (1.0 - pow(abs(vUv.x - 0.5) * 2.0, 2.0)); gl_FragColor = vec4(vec3(0.5, 0.78, 0.74) * a * 0.1 * uI, 1.0); }',
    });
    this.rays = new THREE.Group();
    for (let i = 0; i < 12; i++) {
      const rg = new THREE.PlaneGeometry(2 + r() * 4, 50); rg.translate(0, -25, 0);
      const m = new THREE.Mesh(rg, this.rayMat); m.position.set((r() - 0.5) * 50, C.surface_y, (r() - 0.5) * 40 - 8); m.rotation.set(0.25, r() * Math.PI, 0.15);
      this.rays.add(m);
    }
    S.add(this.rays);
    this.motes = particleSystem(this.n(C.motes), r, null, { mode: 1, speed: 0.2, size: 0.1, color: '#cfe8e0', origin: [0, 10, -6], box: [60, 26, 60], additive: true });
    S.add(this.motes);
    // fauna cambriana
    this.cambrian = new THREE.Group();
    this.trilos = [];
    for (let i = 0; i < C.trilobites; i++) {
      const col = ['#7a6450', '#6a5a48', '#8a7058'][i % 3]; const t = creature('trilobite', () => CR.trilobite(col), { tint: col, phase: i * 0.37 });
      const a = r() * Math.PI * 2, d = 0.6 + Math.pow(r(), 0.9) * 7;
      t.userData.base = new THREE.Vector3(Math.cos(a) * d, 0, Math.sin(a) * d - 3);
      t.userData.dir = r() * Math.PI * 2; t.userData.sp = 0.03 + r() * 0.05; t.scale.setScalar(0.45 + r() * 0.5);
      this.cambrian.add(t); this.trilos.push(t);
    }
    const sponges = [];
    for (let i = 0; i < C.sponges; i++) {
      const s = CR.sponge(0.6 + r() * 1.8, ['#c8a06a', '#b07a5a', '#d8b88a'][i % 3]);
      const a = r() * Math.PI * 2, d = 3 + Math.pow(r(), 0.6) * 18; const sx = Math.cos(a) * d, sz = Math.sin(a) * d - 8; s.position.set(sx, this.seaH(sx, sz) - 0.1, sz);
      if (sz > -4 && Math.abs(sx) < 6) continue;
      sponges.push(s);
    }
    const sg = new THREE.Group(); sponges.forEach((s) => sg.add(s));
    this.cambrian.add(mergeByMaterial([sg]));
    this.anom = creature('anomalocaris', () => CR.anomalocaris()); this.anom.scale.setScalar(1.1);
    this.cambrian.add(this.anom);
    S.add(this.cambrian);
    // fauna devoniana
    this.devon = new THREE.Group();
    this.dunk = creature('dunkleosteus', () => CR.fish({ len: 6, rad: 0.95, color: '#8a8a84', fin: '#5a5a58', armor: '#6a645c' }));
    this.devon.add(this.dunk);
    this.mids = Array.from({ length: 8 }, (_, i) => { const f = CR.fish({ len: 1.2 + r(), rad: 0.2, color: ['#7a8a80', '#8a7a60'][i % 2] }); this.devon.add(f); f.userData.ph = r() * 10; f.userData.rad = 6 + r() * 8; f.userData.h = 2 + r() * 8; return f; });
    const ns = this.n(C.school);
    this.school = new THREE.InstancedMesh(CR.fishGeometry(0.6, 0.08), new THREE.MeshStandardMaterial({ color: '#b8c4c4', metalness: 0.4, roughness: 0.35, side: THREE.DoubleSide }), ns);
    this.school.frustumCulled = false;
    this.schoolData = Array.from({ length: ns }, () => ({ a: r() * Math.PI * 2, r: 3 + r() * 3, y: (r() - 0.5) * 3, w: 0.35 + r() * 0.15, o: [(r() - 0.5) * 2, (r() - 0.5) * 2] }));
    this.devon.add(this.school);
    S.add(this.devon);
    shadowsOn(this.cambrian, true, true); shadowsOn(this.devon, true, true);
    this._m4 = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._e = new THREE.Euler();
  }

  // ------------------------------------------------------------ terraferma
  _land() {
    const S = this.sets[1], L = this.cfg.land, r = this.rng, nz = this.nz;
    const hAt = (x, z) => (z - L.shore_z) * L.slope + nz(x * 0.03, 5, z * 0.03, 4) * 1.6 + nz(x * 0.15, 6, z * 0.15, 2) * 0.25 - 0.15;
    // altezza della mesh reale (triangoli della griglia), non della funzione continua:
    // con celle di alcuni metri la differenza farebbe "galleggiare" animali e piante
    const cell = L.size / L.segments, h0 = -L.size / 2;
    const gAt = (x, z) => {
      const ix = Math.floor((x - h0) / cell), iz = Math.floor((z - h0) / cell);
      const x0 = h0 + ix * cell, z0 = h0 + iz * cell, fx = (x - x0) / cell, fz = (z - z0) / cell;
      const ha = hAt(x0, z0), hb = hAt(x0, z0 + cell), hc = hAt(x0 + cell, z0 + cell), hd = hAt(x0 + cell, z0);
      return fx + fz <= 1 ? ha + (hd - ha) * fx + (hb - ha) * fz : hc + (hb - hc) * (1 - fx) + (hd - hc) * (1 - fz);
    };
    this.hAt = gAt;
    const g = new THREE.PlaneGeometry(L.size, L.size, L.segments, L.segments); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, hAt(p.getX(i), p.getZ(i)));
    g.computeVertexNormals();
    this.tU = { uA: { value: C3('#000') }, uB: { value: C3('#000') }, uSunDir: { value: new THREE.Vector3(0.4, 0.5, 0.75).normalize() }, uSunCol: { value: C3('#fff') },
      uHs: { value: C3('#fff') }, uHg: { value: C3('#000') }, uFog: { value: C3('#fff') }, uSunI: { value: 1 }, uFogD: { value: 0.01 }, uGreen: { value: 0 }, uAsh: { value: 0 }, uTime: { value: 0 }, uSandH: { value: 0.6 } };
    this.sun = new THREE.DirectionalLight('#fff', 1); S.add(this.sun); S.add(this.sun.target);
    this.shadow = new SunShadow(this.sun, this.preset.shadow_map || 0, 16);
    this.shadow.setDir(this.tU.uSunDir.value);
    Object.assign(this.tU, this.shadow.uniforms);
    this.terrain = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: TERRN_VERT, fragmentShader: TERR_FRAG, uniforms: this.tU }));
    S.add(this.terrain);
    const wg = new THREE.PlaneGeometry(L.size, L.size); wg.rotateX(-Math.PI / 2);
    this.wU = { uWater: { value: C3('#000') }, uSky: { value: C3('#fff') }, uSunDir: this.tU.uSunDir, uSunCol: this.tU.uSunCol, uFog: this.tU.uFog, uFogD: this.tU.uFogD, uTime: this.tU.uTime, uSunI: this.tU.uSunI };
    this.water = new THREE.Mesh(wg, new THREE.ShaderMaterial({ vertexShader: TERR_VERT, fragmentShader: WATER_FRAG, uniforms: this.wU }));
    S.add(this.water);
    this.skyU = { uTop: { value: C3('#000') }, uHor: { value: C3('#000') }, uSunDir: this.tU.uSunDir, uSunCol: this.tU.uSunCol, uFog: this.tU.uFog, uSunI: this.tU.uSunI };
    const sky = new THREE.Mesh(new THREE.SphereGeometry(700, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: this.skyU,
      vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix*modelViewMatrix*vec4(position,1.0); gl_Position = p.xyww; }', fragmentShader: SKY_FRAG }));
    sky.renderOrder = -100; S.add(sky);
    this.hemi = new THREE.HemisphereLight('#fff', '#000', 0.8); S.add(this.hemi);
    S.fog = this.landFog = new THREE.FogExp2('#ffffff', 0.01);
    const place = (obj, x, z, sink = 0.05) => { obj.position.set(x, gAt(x, z) - sink, z); return obj; };
    // prime piante
    const cks = [];
    for (let i = 0; i < this.n(L.cooksonia); i++) {
      const x = (r() - 0.5) * 30, z = L.shore_z + 0.4 + Math.pow(r(), 1.3) * 16;
      if (Math.abs(x - 0.5) < 1.6 && z < L.shore_z + 6) continue;
      const c = place(CR.cooksonia(), x, z, 0.0); c.rotation.y = r() * 6; c.scale.setScalar(0.5 + r() * 0.5); cks.push(c);
    }
    this.plants = mergeByMaterial(cks); S.add(this.plants);
    // Tiktaalik
    this.tik = creature('tiktaalik', () => CR.tiktaalik()); this.tik.scale.setScalar(0.85); S.add(this.tik);
    // foresta del Carbonifero
    const trees = [];
    for (let i = 0; i < L.trees; i++) { const x = (r() - 0.5) * 140, z = 4 + Math.pow(r(), 0.8) * 120; if (Math.abs(x) < 3 && z < 14) continue; const t = place(CR.lycopsid(20 + r() * 14, r), x, z, 0.3); trees.push(t); }
    for (let i = 0; i < L.treeferns; i++) { const x = (r() - 0.5) * 80, z = 3 + r() * 60; const t = place(CR.treeFern(4 + r() * 4, r), x, z, 0.2); t.rotation.y = r() * 6; trees.push(t); }
    for (let i = 0; i < L.ferns; i++) { const x = (r() - 0.5) * 60, z = -2 + r() * 50; const t = place(CR.fernClump(0.7 + r() * 0.8, 6, r), x, z, 0.05); trees.push(t); }
    this.forest = mergeByMaterial(trees); S.add(this.forest);
    this.flies = [CR.meganeura(), CR.meganeura()]; this.flies.forEach((f) => S.add(f));
    // deserto permiano
    const cons = [];
    for (let i = 0; i < L.conifers; i++) { const x = (r() - 0.5) * 160, z = 25 + r() * 140; cons.push(place(CR.conifer(5 + r() * 6), x, z, 0.2)); }
    this.conifers = mergeByMaterial(cons); S.add(this.conifers);
    this.dime = creature('dimetrodon', () => CR.dimetrodon()); this.dime.rotation.y = Math.PI / 2; S.add(this.dime);
    // cenere e bagliore vulcanico
    this.ash = particleSystem(this.n(L.ash), r, null, { mode: 1, speed: 0.6, size: 0.08, color: '#b8aca0', origin: [0, 6, 8], box: [40, 14, 40] });
    S.add(this.ash);
    this.vglow = makeGlow('#ff6a2a', 0); this.vglow.position.fromArray(this.cfg.volc_glow_pos); S.add(this.vglow);
    // ombre: animali e vegetazione proiettano, terreno (shader) e animali ricevono
    [this.tik, this.dime, ...this.flies].forEach((o) => shadowsOn(o, true, true));
    [this.plants, this.forest, this.conifers].forEach((o) => shadowsOn(o, true, false));
  }

  // ------------------------------------------------------------ pianeta
  _planet() {
    const S = this.sets[2], r = this.rng;
    const ns = 4000, sp = new Float32Array(ns * 3);
    for (let i = 0; i < ns; i++) { const d = inSphere(r); const l = Math.hypot(...d) || 1; sp.set(d.map((v) => (v / l) * 3500), i * 3); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    S.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xbfbfbf, size: 1.0, sizeAttenuation: false, transparent: true, opacity: 0.7, depthWrite: false })));
    this.sunDir = new THREE.Vector3(...this.cfg.sun_dir).normalize();
    this.sunGlow = makeGlow('#fff0d0'); this.sunGlow.material.depthTest = true; this.sunGlow.renderOrder = 0;
    this.sunGlow.position.copy(this.sunDir.clone().multiplyScalar(3200)); S.add(this.sunGlow);
    this.planet = new Planet(this.cfg.planet_colors, 4.4, this.preset.nucleus_segments * 2);
    this.planet.group.scale.setScalar(100);
    this.planet.surfU.uPCenter.value.set(...this.cfg.pangea_center);
    this.planet.surfU.uVCenter.value.set(...this.cfg.traps_center);
    S.add(this.planet.group);
  }

  _mood(m) {
    const M = this.cfg.moods, i = Math.min(M.length - 2, Math.max(0, Math.floor(m))), f = Math.min(1, Math.max(0, m - i));
    const a = M[i], b = M[i + 1], c = (k) => C3(a[k]).lerp(C3(b[k]), f), n = (k) => a[k] + (b[k] - a[k]) * f;
    const D0 = [0.4, 0.5, 0.75], da = new THREE.Vector3(...(a.sun_dir || D0)), db = new THREE.Vector3(...(b.sun_dir || D0));
    const sunDir = da.normalize().lerp(db.normalize(), f).normalize();
    return { top: c('sky_top'), hor: c('sky_hor'), sun: c('sun'), sunI: n('sun_i'), hs: c('hemi_sky'), hg: c('hemi_gr'), fog: c('fog'), fogD: n('fog_d'), ga: c('ga'), gb: c('gb'), water: c('water'), sunDir };
  }

  gradeFog() { return new THREE.Color(0x2a2a22); }
  get wantsAO() { return this.cur === 1; }
  shadowPending() {
    if (this.cur === 1) return this.shadow.enabled && !this.sun.shadow.map;
    if (this.cur === 0) return this.seaShadow.enabled && !this.seaSun.shadow.map;
    return false;
  }

  update(s, t, camera, pixelRatio, bufferHeight) {
    this.cur = Math.min(2, Math.max(0, Math.round(s.pset)));
    const pr = bufferHeight / this.cfg.point_ref_height;
    const P = (p, op) => { p.visible = op > 0.001; p.material.uniforms.uOp.value = op; p.material.uniforms.uTime.value = t; p.material.uniforms.uPR.value = pr; };

    if (this.cur === 0) {
      this.seaFloor.material.uniforms.uTime.value = t;
      this.seaShadow.follow(camera, 7);
      P(this.motes, 0.35);
      this.cambrian.visible = s.q_cambrian > 0.01;
      if (this.cambrian.visible) {
        this.trilos.forEach((tr) => {
          // percorso chiuso attorno alla posizione di base (indipendente dal tempo assoluto)
          const u = tr.userData, ang = u.dir + t * u.sp * 0.6, R = 0.8 + u.sp * 6;
          const tx = u.base.x + Math.cos(ang) * R, tz = u.base.z + Math.sin(ang) * R;
          tr.position.set(tx, this.seaH(tx, tz) + 0.02, tz);
          tr.rotation.y = -ang; u.animate(t);
        });
        this.anom.visible = s.q_anom > 0.01;
        const a = t * 0.25;
        this.anom.position.set(Math.cos(a) * 3.2, 1.8 + Math.sin(t * 0.4) * 0.4, Math.sin(a) * 3.2 - 2);
        this.anom.rotation.set(0, -a, Math.sin(t * 0.5) * 0.1);
        this.anom.scale.setScalar(1.1 * Math.max(0.001, s.q_anom));
        this.anom.userData.animate(t);
      }
      this.devon.visible = s.q_devon > 0.01;
      if (this.devon.visible) {
        const a = t * 0.12;
        this.dunk.position.set(Math.cos(a) * 6, 4.5 + Math.sin(t * 0.3), Math.sin(a) * 6 - 5);
        this.dunk.rotation.y = -a; this.dunk.userData.animate(t, 0.5);
        this.mids.forEach((f) => { const b = t * 0.3 + f.userData.ph; f.position.set(Math.cos(b) * f.userData.rad, f.userData.h, Math.sin(b) * f.userData.rad - 8); f.rotation.y = -b; f.userData.animate(t); });
        this.schoolData.forEach((f, i) => {
          const ang = f.a + t * f.w;
          const x = Math.cos(ang) * f.r + f.o[0] - 3, z = Math.sin(ang) * f.r + f.o[1] - 3, y = 6 + f.y + Math.sin(t + i) * 0.2;
          this._e.set(0, -ang + Math.sin(t * 8 + i) * 0.15, 0); this._q.setFromEuler(this._e);
          this._m4.compose(new THREE.Vector3(x, y, z), this._q, new THREE.Vector3(1, 1, 1));
          this.school.setMatrixAt(i, this._m4);
        });
        this.school.instanceMatrix.needsUpdate = true;
      }
    }

    if (this.cur === 1) {
      const M = this._mood(s.q_mood);
      const U = this.tU;
      U.uA.value.copy(M.ga); U.uB.value.copy(M.gb); U.uSunCol.value.copy(M.sun); U.uSunI.value = M.sunI; U.uHs.value.copy(M.hs); U.uHg.value.copy(M.hg);
      U.uFog.value.copy(M.fog); U.uFogD.value = M.fogD; U.uGreen.value = s.q_green; U.uAsh.value = s.q_ash; U.uTime.value = t;
      this.wU.uWater.value.copy(M.water); this.wU.uSky.value.copy(M.hor);
      this.water.visible = s.q_desert < 0.5 && s.q_mood < 3.5;
      this.skyU.uTop.value.copy(M.top); this.skyU.uHor.value.copy(M.hor);
      this.landFog.color.copy(M.fog); this.landFog.density = M.fogD;
      this.sun.color.copy(M.sun); this.sun.intensity = M.sunI * 1.6; this.tU.uSunDir.value.copy(M.sunDir); this.shadow.setDir(M.sunDir); this.shadow.follow(camera, 9); this.hemi.color.copy(M.hs); this.hemi.groundColor.copy(M.hg);
      CR.BARK_MAT.uniforms.uFog.value.copy(M.fog); CR.BARK_MAT.uniforms.uFogD.value = M.fogD;
      CR.FROND_MAT.uniforms.uTime.value = t;
      this.plants.visible = s.q_plants > 0.01;
      this.plants.scale.set(1, Math.max(0.01, s.q_plants), 1);
      this.tik.visible = s.q_tik > 0.01;
      if (this.tik.visible) {
        // in acqua bassa il ventre resta appena sotto la superficie (y = 0): testa e torace emergono
        const z = s.q_tik_z, y = Math.max(this.hAt(0.5, z), -0.07);
        this.tik.position.set(0.5, y, z); this.tik.rotation.set(-0.2 + Math.sin(t * 1.4) * 0.03, 0, 0);
        this.tik.userData.animate(t, 1);
      }
      this.forest.visible = s.q_forest > 0.01;
      this.flies.forEach((f, i) => {
        f.visible = s.q_fly > 0.01;
        if (!f.visible) return;
        // volo da libellula: tratti rapidi e rettilinei, brevi soste in hovering, cambi di direzione bruschi.
        // La posizione è una funzione del tempo (deterministica); la direzione segue la derivata.
        const pos = (tt) => {
          const k = tt * (0.35 + i * 0.12) + i * 3.1;
          const sm = k - Math.sin(k * 6.28318) / 6.28318;          // avanza a scatti: veloce, poi quasi fermo
          // la prima pattuglia vicino alla camera (2-4 m: si leggono ali e occhi), la seconda più lontano tra i tronchi
          return i === 0
            ? new THREE.Vector3(1.4 + Math.sin(sm * 1.7) * 1.3, 3.8 + Math.sin(sm * 2.3) * 0.35, 11 + Math.cos(sm * 1.3) * 1.1)
            : new THREE.Vector3(-2 + Math.sin(sm * 1.7) * 5, 5.2 + Math.sin(sm * 2.3) * 0.7, 16 + Math.cos(sm * 1.3) * 4.5);
        };
        const p0 = pos(t), p1 = pos(t + 0.05), d = p1.clone().sub(p0);
        f.position.copy(p0);
        const yaw = Math.atan2(d.x, d.z), sp = d.length() / 0.05;
        f.rotation.set(-Math.min(0.5, sp * 0.06), yaw, Math.max(-0.5, Math.min(0.5, (yaw - (f.userData.yaw ?? yaw)) * 6)));
        f.userData.yaw = yaw;
        f.userData.animate(t);
      });
      this.conifers.visible = s.q_desert > 0.01;
      this.dime.visible = s.q_desert > 0.01;
      if (this.dime.visible) {
        const x = s.q_dime_x, z = 9;
        this.dime.position.set(x, this.hAt(x, z) - 0.02, z); this.dime.userData.animate(t);
        this.dime.userData.walk?.(x);
      }
      P(this.ash, s.q_ash * 0.7);
      setGlow(this.vglow, camera, s.q_vglow * (0.8 + 0.2 * Math.sin(t * 0.7)), 220, t);
    }

    if (this.cur === 2) {
      setGlow(this.sunGlow, camera, 1.0 - 0.6 * s.q_haze, 260, t);
      this.planet.group.rotation.y = Math.sin(t * 0.02) * 0.08;
      this.planet.set({ sun: this.sunDir, magma: 0, crust: 1, ocean: 1, impacts: 0, time: t, vis: s.q_pvis,
        steam: 0.15 + s.q_haze * 0.6, steamCol: C3('#e8e8e8').lerp(C3('#5a3a2a'), s.q_haze),
        atmo: 0.35 * (1 - 0.5 * s.q_haze), atmoMix: 1 - s.q_haze * 0.8, pangea: 1, volc: s.q_volc, rust: 0.4 });
    }
  }
}
