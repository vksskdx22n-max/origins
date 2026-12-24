// Capitolo 6 — Mesozoico: terraferma a zone (piana triassica, foresta giurassica, costa, prateria cretacica),
// mare giurassico (ittiosauri e ammoniti), pianeta (spaccatura della Pangea).
import * as THREE from 'three';
import { mulberry32, inSphere } from '../rng.js';
import { makeGlow, setGlow, valueNoise3 } from '../fx.js';
import { Planet } from '../planet.js';
import { particleSystem, floorMat } from './life.js';
import { mergeByMaterial, TERR_VERT, TERRN_VERT, TERR_FRAG, WATER_FRAG, SKY_FRAG } from './paleo.js';
import * as CR from '../creatures.js';
import * as MZ from '../creatures_meso.js';
import { creature, plantParts } from '../models.js';
import { SunShadow, SHADOW_PARS, shadowsOn } from '../shadows.js';
import { NOISE3D } from '../glsl.js';
import { tex, hasTextures } from '../textures.js';

// suolo fotografico: quattro materiali (lettiera, fango, secco, bagnato) pesati per zona, quota e pendenza;
// due scale di campionamento mescolate dal rumore per nascondere la ripetizione; normal map in spazio XZ
const GROUND_FRAG = /* glsl */ `
  ${NOISE3D}
  uniform sampler2D tD0, tN0, tD1, tN1, tD2, tN2, tD3, tN3;
  uniform vec2 uZc0, uZc1, uZc2, uZc3; uniform float uZr, uTile, uTileFar, uNorm, uPatch, uWetH, uSlope, uTint;
  uniform vec3 uA, uB, uSunDir, uSunCol, uHs, uHg, uFog; uniform float uSunI, uFogD, uAmb;
  varying vec3 vW; varying vec3 vN;
  ${SHADOW_PARS}
  vec3 sampleD(sampler2D t, vec2 a, vec2 b, float m) { return mix(texture2D(t, a).rgb, texture2D(t, b).rgb, m); }
  vec3 sampleN(sampler2D t, vec2 a, vec2 b, float m) { return mix(texture2D(t, a).xyz, texture2D(t, b).xyz, m) * 2.0 - 1.0; }
  void main() {
    vec3 gn = normalize(vN);
    float d = length(vW - cameraPosition);
    // coordinate: scala vicina e una seconda ruotata, scelte dal rumore
    vec2 uv = vW.xz / uTile;
    vec2 uv2 = mat2(0.8, -0.6, 0.6, 0.8) * vW.xz / (uTile * 1.37) + 0.37;
    float m = smoothstep(-0.25, 0.25, snoise(vec3(vW.xz * 0.08, 1.7)));
    // pesi delle zone (vicinanza ai centri)
    vec4 w = vec4(exp(-pow(length(vW.xz - uZc0) / uZr, 2.0)), exp(-pow(length(vW.xz - uZc1) / uZr, 2.0)),
                  exp(-pow(length(vW.xz - uZc2) / uZr, 2.0)), exp(-pow(length(vW.xz - uZc3) / uZr, 2.0)));
    // macchie: fango nella foresta, lettiera nel Cretaceo, chiazze secche ovunque
    float pn = snoise(vec3(vW.xz * 0.05, 4.1)) * 0.6 + snoise(vec3(vW.xz * 0.21, 9.3)) * 0.4;
    // canali = zone (0 Triassico, 1 Giurassico, 2 costa, 3 Cretaceo), ognuno con il suo suolo
    vec4 k = w / max(1e-4, w.x + w.y + w.z + w.w);
    float pj = uPatch * smoothstep(0.1, 0.6, pn), pk = uPatch * smoothstep(0.2, 0.7, -pn);
    k = vec4(k.x, k.y * (1.0 - pj) + k.w * pk, k.z, k.w * (1.0 - pk) + k.y * pj);
    // pendii: suolo secco (canale 0); zone basse: suolo bagnato (canale 2)
    float slope = 1.0 - gn.y;
    k = mix(k, vec4(1.0, 0.0, 0.0, 0.0), smoothstep(uSlope, uSlope + 0.12, slope));
    k = mix(k, vec4(0.0, 0.0, 1.0, 0.0), smoothstep(uWetH, uWetH - 0.5, vW.y));
    k /= max(1e-4, k.x + k.y + k.z + k.w);
    vec3 c = sampleD(tD0, uv, uv2, m) * k.x + sampleD(tD1, uv, uv2, m) * k.y + sampleD(tD2, uv, uv2, m) * k.z + sampleD(tD3, uv, uv2, m) * k.w;
    vec3 tn = sampleN(tN0, uv, uv2, m) * k.x + sampleN(tN1, uv, uv2, m) * k.y + sampleN(tN2, uv, uv2, m) * k.z + sampleN(tN3, uv, uv2, m) * k.w;
    // lontano: variazione su grande scala al posto del dettaglio (che sfarfalla)
    vec2 uvf = vW.xz / uTileFar;
    vec3 cf = texture2D(tD0, uvf).rgb * k.x + texture2D(tD1, uvf).rgb * k.y + texture2D(tD2, uvf).rgb * k.z + texture2D(tD3, uvf).rgb * k.w;
    float far = smoothstep(25.0, 90.0, d);
    c = mix(c, mix(c, cf, 0.5), far) * (0.85 + 0.3 * (snoise(vec3(vW.xz * 0.012, 2.0)) * 0.5 + 0.5));
    // tinta dell'atmosfera (colori della mood) in piccola parte
    c = mix(c, c * (uA + uB) * 1.6, uTint);
    vec3 n = normalize(gn + vec3(tn.x, 0.0, tn.y) * uNorm * (1.0 - far * 0.7));
    float nd = max(dot(n, uSunDir), 0.0) * sunShadow(vW + gn * 0.05);
    float ao = mix(1.0, tn.z * 0.5 + 0.5, 0.35);
    vec3 col = c * (uSunCol * nd * uSunI + mix(uHg, uHs, n.y * 0.5 + 0.5) * uAmb * ao);
    gl_FragColor = vec4(mix(col, uFog, 1.0 - exp(-pow(uFogD * d, 2.0))), 1.0);
  }
`;

const C3 = (h) => new THREE.Color(h);
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export class MesoScene {
  constructor(data, preset, cfg) {
    this.d = data; this.cfg = cfg; this.preset = preset; this.k = preset.particle_scale;
    this.rng = mulberry32(cfg.seed); this.nz = valueNoise3(cfg.seed);
    this.Z = cfg.zones;
    this.sets = [new THREE.Scene(), new THREE.Scene(), new THREE.Scene()];
    this.cur = 0;
    this._land(); this._sea(); this._planet();
  }
  get scene() { return this.sets[this.cur]; }
  n(b) { return Math.max(200, Math.round(b * this.k)); }

  // ------------------------------------------------------------ terraferma
  _land() {
    const S = this.sets[0], L = this.cfg.land, r = this.rng, nz = this.nz, Z = this.Z;
    const zones = Object.values(Z);
    // quasi piano attorno ai centri delle zone (la regia usa quote assolute), colline più lontano, costa a est
    const hAt = (x, z) => {
      let dmin = Infinity; zones.forEach(([zx, zz]) => { dmin = Math.min(dmin, Math.hypot(x - zx, z - zz)); });
      const hills = nz(x * 0.012, 1, z * 0.012, 4) * 9 + nz(x * 0.05, 2, z * 0.05, 3) * 1.5;
      const micro = nz(x * 0.35, 3, z * 0.35, 2) * 0.05;
      const coast = ss(L.coast_x - L.coast_w, L.coast_x + L.coast_w, x) * 7;
      return Math.max(-3, hills * ss(28, 90, dmin) + micro + 0.02 - coast);
    };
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
      uHs: { value: C3('#fff') }, uHg: { value: C3('#000') }, uFog: { value: C3('#fff') }, uSunI: { value: 1 }, uFogD: { value: 0.01 }, uGreen: { value: 0 }, uAsh: { value: 0 }, uTime: { value: 0 }, uSandH: { value: -0.25 } };
    this.sun = new THREE.DirectionalLight('#fff', 1); S.add(this.sun); S.add(this.sun.target);
    this.shadow = new SunShadow(this.sun, this.preset.shadow_map || 0, 18);
    this.shadow.setDir(this.tU.uSunDir.value);
    Object.assign(this.tU, this.shadow.uniforms);
    const G = L.ground, LT = L.light || { ambient: 0.9, sun_gain: 1.6 };
    this.light = LT;
    let terrMat;
    // canali dello shader nell'ordine delle zone; il suolo di ciascuna viene dal registro dei dati
    const zk = ['triassic', 'jurassic', 'coast', 'cretaceous'], chan = G ? zk.map((z) => G.zone_tex[z]) : [];
    if (G && hasTextures(...chan)) {
      const zc = zk.map((k) => new THREE.Vector2(...Z[k]));
      Object.assign(this.tU, {
        uZc0: { value: zc[0] }, uZc1: { value: zc[1] }, uZc2: { value: zc[2] }, uZc3: { value: zc[3] },
        uZr: { value: G.zone_r }, uTile: { value: G.tile_m }, uTileFar: { value: G.tile_far_m }, uNorm: { value: G.normal },
        uPatch: { value: G.patch }, uWetH: { value: G.wet_h }, uSlope: { value: G.slope_dry }, uTint: { value: G.tint }, uAmb: { value: LT.ambient },
      });
      chan.forEach((id, i) => { this.tU[`tD${i}`] = { value: tex(id, 'diff') }; this.tU[`tN${i}`] = { value: tex(id, 'nor') }; });
      terrMat = new THREE.ShaderMaterial({ vertexShader: TERRN_VERT, fragmentShader: GROUND_FRAG, uniforms: this.tU });
    } else terrMat = new THREE.ShaderMaterial({ vertexShader: TERRN_VERT, fragmentShader: TERR_FRAG, uniforms: this.tU });
    this.terrain = new THREE.Mesh(g, terrMat);
    S.add(this.terrain);
    const wg = new THREE.PlaneGeometry(L.size, L.size); wg.rotateX(-Math.PI / 2); wg.translate(0, -0.6, 0);
    this.wU = { uWater: { value: C3('#000') }, uSky: { value: C3('#fff') }, uSunDir: this.tU.uSunDir, uSunCol: this.tU.uSunCol, uFog: this.tU.uFog, uFogD: this.tU.uFogD, uTime: this.tU.uTime, uSunI: this.tU.uSunI };
    this.water = new THREE.Mesh(wg, new THREE.ShaderMaterial({ vertexShader: TERR_VERT, fragmentShader: WATER_FRAG, uniforms: this.wU }));
    S.add(this.water);
    this.skyU = { uTop: { value: C3('#000') }, uHor: { value: C3('#000') }, uSunDir: this.tU.uSunDir, uSunCol: this.tU.uSunCol, uFog: this.tU.uFog, uSunI: this.tU.uSunI };
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(700, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: this.skyU,
      vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix*modelViewMatrix*vec4(position,1.0); gl_Position = p.xyww; }', fragmentShader: SKY_FRAG }));
    this.sky.renderOrder = -100; S.add(this.sky);
    // stelle della notte (visibili solo con il cielo scuro)
    const ns = 2500, sp = new Float32Array(ns * 3);
    for (let i = 0; i < ns; i++) { const d = inSphere(r); d[1] = Math.abs(d[1]) + 0.05; const l = Math.hypot(...d) || 1; sp.set(d.map((v) => (v / l) * 650), i * 3); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    this.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xdfe6ff, size: 1.3, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false }));
    this.stars.renderOrder = -99; S.add(this.stars);
    this.hemi = new THREE.HemisphereLight('#fff', '#000', 0.8); S.add(this.hemi);
    S.fog = this.landFog = new THREE.FogExp2('#ffffff', 0.01);
    const place = (obj, x, z, sink = 0.05) => { obj.position.set(x, gAt(x, z) - sink, z); return obj; };
    const hide = (obj) => { obj.visible = false; return obj; };
    const ring = (cx, cz, r0, r1) => { const a = r() * Math.PI * 2, d = r0 + Math.pow(r(), 0.7) * (r1 - r0); return [cx + Math.cos(a) * d, cz + Math.sin(a) * d]; };
    const veg = [], vegNear = [];
    const clear = (this.cfg.clear || []);
    // corridoi senza vegetazione (rettangoli x0, z0, x1, z1) dove passano gli animali
    const corr = this.cfg.corridors || [];
    const open = (x, z, m = 0) => corr.every(([x0, z0, x1, z1]) => x < x0 - m || x > x1 + m || z < z0 - m || z > z1 + m);
    const free = (x, z) => open(x, z) && clear.every(([cx, cz, rr]) => Math.hypot(x - cx, z - cz) > rr);
    const place0 = place;
    // piante da modello (istanziate): se il modello manca si usa il segnaposto procedurale
    const field = {};
    const plant = (id, x, z, h, sink = 0, near = false) => {
      if (!plantParts(id)) return false;
      (field[id] ||= []).push([x, gAt(x, z) - sink, z, h, r() * 6.2832, (r() - 0.5) * 0.08, near]);
      return true;
    };
    const tree = (x, z, h) => plant(r() < this.cfg.land.conifer_h_share ? 'conifer_h' : 'conifer_m', x, z, h, 0.15);
    const fern = (x, z, h) => plant(r() < 0.5 ? 'fern_p' : 'fern_s', x, z, h, 0.02);
    const [TX, TZ] = Z.triassic, [JX, JZ] = Z.jurassic, [CX, CZ] = Z.coast, [KX, KZ] = Z.cretaceous;
    // --- piana triassica: poche conifere, cicadee, equiseti
    for (let i = 0; i < L.conifers_t; i++) { const [x, z] = ring(TX, TZ, 25, 140); const hh = 9 + r() * 8; if (tree(x, z, hh)) continue; const t = place(MZ.araucaria(hh, r), x, z, 0.2); t.rotation.y = r() * 6; veg.push(t); }
    for (let i = 0; i < L.cycads * 0.35; i++) { const [x, z] = ring(TX, TZ, 6, 60); if (Math.abs(z - TZ) < 4) continue; const hh = 0.6 + r() * 1.0; if (plant('cycas', x, z, hh)) continue; const t = place(MZ.cycad(hh, r), x, z, 0.05); t.rotation.y = r() * 6; veg.push(t); }
    for (let i = 0; i < L.horsetails * 0.4; i++) { const [x, z] = ring(TX, TZ, 3, 40); if (Math.abs(z - TZ) < 3) continue; veg.push(place(MZ.horsetail(0.9 + r() * 0.9, r), x, z, 0.0)); }
    // riparo notturno dei primi mammiferi: felci ed equiseti attorno all'inquadratura ravvicinata
    // solo dietro e ai lati dell'animale (la camera guarda da +x, +z)
    for (let i = 0; i < 9; i++) { const a = Math.PI * (0.55 + r() * 1.05), d = 0.7 + r() * 1.4; const fx = TX + Math.cos(a) * d, fz = TZ + 9.9 + Math.sin(a) * d; if (plant('fern_p', fx, fz, 0.35 + r() * 0.25, 0.01, true)) continue; const t = place(CR.fernClump(0.3 + r() * 0.25, 7, r), fx, fz, 0.02); t.rotation.y = r() * 6; vegNear.push(t); }
    for (let i = 0; i < 6; i++) { const a = Math.PI * (0.6 + r() * 0.9), d = 0.8 + r() * 1.2; vegNear.push(place(MZ.horsetail(0.5 + r() * 0.4, r), TX + Math.cos(a) * d, TZ + 9.9 + Math.sin(a) * d, 0)); }
    // --- foresta giurassica: araucarie fitte, radure per i sauropodi (z 18-45) e per la caccia (attorno a x+8, z-16)
    for (let i = 0; i < L.conifers_j; i++) {
      const [x, z] = ring(JX, JZ, 12, 150);
      if (z > JZ + 14 && z < JZ + 48 && x > JX - 60 && x < JX + 20) continue;
      if (Math.hypot(x - (JX + 8), z - (JZ - 15)) < 16) continue;
      if (Math.hypot(x - (JX - 12), z - (JZ + 3)) < 8) continue;
      const hh = 18 + r() * 16; if (tree(x, z, hh)) continue; const t = place(MZ.araucaria(hh, r), x, z, 0.3); t.rotation.y = r() * 6; veg.push(t);
    }
    for (let i = 0; i < L.cycads * 0.45; i++) { const [x, z] = ring(JX, JZ, 4, 70); const hh = 0.8 + r() * 1.4; if (plant('cycas', x, z, hh)) continue; const t = place(MZ.cycad(hh, r), x, z, 0.05); t.rotation.y = r() * 6; veg.push(t); }
    for (let i = 0; i < L.ferns * 0.6; i++) { const [x, z] = ring(JX, JZ, 2, 70); const hh = 0.5 + r() * 0.6; if (fern(x, z, hh)) continue; const t = place(CR.fernClump(hh, 6, r), x, z, 0.03); t.rotation.y = r() * 6; veg.push(t); }
    // ceppo dell'Archaeopteryx
    this.perch = new THREE.Vector3(JX + 0.8, 0, JZ - 29.2); this.perch.y = gAt(this.perch.x, this.perch.z) + 1.35;
    const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.26, 1.4, 14), new THREE.MeshStandardMaterial({ color: '#8a7358', roughness: 0.95 }));
    place(stump, this.perch.x, this.perch.z, -0.7); vegNear.push(stump);
    // --- costa
    for (let i = 0; i < 26; i++) { const [x, z] = ring(CX - 30, CZ, 10, 80); if (x > L.coast_x - 18) continue; const hh = 12 + r() * 10; if (tree(x, z, hh)) continue; const t = place(MZ.araucaria(hh, r), x, z, 0.3); veg.push(t); }
    for (let i = 0; i < L.cycads * 0.2; i++) { const [x, z] = ring(CX - 10, CZ, 2, 30); if (x > L.coast_x - 10) continue; const hh = 0.7 + r() * 1.0; if (plant('cycas', x, z, hh)) continue; veg.push(place(MZ.cycad(hh, r), x, z, 0.05)); }
    // --- prateria cretacica: magnolie, felci, conifere lontane; i fiori sono istanze
    for (let i = 0; i < L.magnolias; i++) { const [x, z] = ring(KX, KZ, 5, 45); if (z > KZ + 18 && z < KZ + 34) continue; const t = place(MZ.magnolia(1.0 + r() * 1.2, r), x, z, 0.05); t.rotation.y = r() * 6; veg.push(t); }
    for (let i = 0; i < 40; i++) { const [x, z] = ring(KX, KZ, 50, 150); const hh = 14 + r() * 12; if (tree(x, z, hh)) continue; veg.push(place(MZ.araucaria(hh, r), x, z, 0.3)); }
    // ginkgo: Giurassico e Cretaceo, isolati ai margini delle radure
    for (let i = 0; i < L.ginkgos; i++) { const [x, z] = i % 2 ? ring(JX, JZ, 30, 90) : ring(KX, KZ, 30, 80); plant('ginkgo', x, z, 10 + r() * 8, 0.1); }
    for (let i = 0; i < L.ferns * 0.3; i++) { const [x, z] = ring(KX, KZ, 3, 50); if (z > KZ + 18 && z < KZ + 34) continue; const hh = 0.4 + r() * 0.5; if (fern(x, z, hh)) continue; const t = place(CR.fernClump(hh, 6, r), x, z, 0.03); t.rotation.y = r() * 6; veg.push(t); }
    this.veg = mergeByMaterial(veg.filter((o) => free(o.position.x, o.position.z))); S.add(this.veg);
    this.vegNear = mergeByMaterial(vegNear); S.add(this.vegNear);
    shadowsOn(this.veg, true, false); shadowsOn(this.vegNear, true, true);
    // istanze delle piante da modello (una InstancedMesh per parte del modello)
    this.plants = new THREE.Group();
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
    Object.entries(field).forEach(([id, list]) => {
      const parts = plantParts(id), slim = (this.cfg.land.plant_slim || {})[id] ?? 1;
      // radure delle camere: conta anche la chioma (raggio del modello × altezza × snellezza)
      const keep = list.filter(([x, , z, h, , , near]) => near || open(x, z, parts.radius * h * slim * 0.8) && clear.every(([cx, cz, rr]) => Math.hypot(x - cx, z - cz) > rr + parts.radius * h * slim * 0.8));
      parts.forEach(({ g, m }) => {
        const im = new THREE.InstancedMesh(g, m, keep.length);
        keep.forEach(([x, y, z, h, yaw, tilt], i) => {
          e.set(tilt, yaw, tilt * 0.7); q.setFromEuler(e);
          im.setMatrixAt(i, m4.compose(v.set(x, y, z), q, sc.set(h * slim, h, h * slim)));
        });
        im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere();
        im.castShadow = true; im.receiveShadow = true;
        this.plants.add(im);
      });
    });
    S.add(this.plants);
    // fiori: istanze con colori diversi, più fitti vicino alla camera del beat "fiori"
    const nf = this.n(L.flowers), fg = MZ.flowerGeometry(0.11);
    this.flowers = new THREE.InstancedMesh(fg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide }), nf);
    this.flowers.frustumCulled = false;
    const pal = ['#f2ead8', '#f0c8d0', '#f4e08a', '#e8eef8', '#d8a8c8'].map(C3);
    this.flowerData = [];
    for (let i = 0; i < nf; i++) {
      const near = i < nf * 0.55;
      const [x, z] = near ? ring(KX + 2, KZ + 1, 0.3, 7) : ring(KX, KZ + 10, 2, 40);
      if (!near && z > KZ + 20 && z < KZ + 32 && Math.abs(x - KX) < 30) continue;
      const y = gAt(x, z), s = 0.7 + r() * 0.8;
      this.flowerData.push({ x, y, z, s, h: 0.12 + r() * 0.22, ph: r() * 6.28, grow: r() * 0.6 });
      this.flowers.setColorAt(this.flowerData.length - 1, pal[Math.floor(r() * pal.length)]);
    }
    this.flowers.count = this.flowerData.length;
    S.add(this.flowers);
    // impronte a tre dita nel fango: una pista che si allontana dalla camera (istanze, piatte sul terreno)
    {
      const T = this.cfg.tracks, sh = new THREE.Shape();
      // dito centrale lungo, laterali divaricati; tallone arrotondato (unità: lunghezza dell'impronta = 1)
      sh.moveTo(0, 0); sh.quadraticCurveTo(-0.16, 0.05, -0.38, 0.62); sh.quadraticCurveTo(-0.36, 0.68, -0.3, 0.64);
      sh.quadraticCurveTo(-0.12, 0.32, -0.05, 0.38); sh.quadraticCurveTo(-0.04, 1.0, 0, 1.02); sh.quadraticCurveTo(0.04, 1.0, 0.05, 0.38);
      sh.quadraticCurveTo(0.12, 0.32, 0.3, 0.64); sh.quadraticCurveTo(0.36, 0.68, 0.38, 0.62); sh.quadraticCurveTo(0.16, 0.05, 0, 0);
      const fg2 = new THREE.ShapeGeometry(sh, 6); fg2.rotateX(-Math.PI / 2); fg2.translate(0, 0, 0); fg2.scale(1, 1, -1);
      // acqua ferma nelle impronte: riflette il cielo dell'alba (colore aggiornato dalla mood)
      const tm = new THREE.MeshBasicMaterial({ color: T.color, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, transparent: true, opacity: 0.85, fog: true });
      const [ax, az] = T.from, [bx, bz] = T.to, n = T.count;
      this.tracks = new THREE.InstancedMesh(fg2, tm, n);
      const dir = Math.atan2(bx - ax, bz - az), m4b = new THREE.Matrix4(), qb = new THREE.Quaternion(), vb = new THREE.Vector3(), sb = new THREE.Vector3();
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1), side = i % 2 ? 1 : -1;
        const x = ax + (bx - ax) * u + Math.cos(dir) * side * T.gauge * 0.5, z = az + (bz - az) * u - Math.sin(dir) * side * T.gauge * 0.5;
        qb.setFromAxisAngle(new THREE.Vector3(0, 1, 0), dir + side * 0.08 + (r() - 0.5) * 0.1);
        this.tracks.setMatrixAt(i, m4b.compose(vb.set(x, gAt(x, z) + 0.004, z), qb, sb.setScalar(T.len * (0.95 + r() * 0.1))));
      }
      this.tracks.instanceMatrix.needsUpdate = true; this.tracks.receiveShadow = true; this.tracks.computeBoundingSphere();
      S.add(this.tracks);
    }
    this._m4 = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._e = new THREE.Euler(); this._v = new THREE.Vector3(); this._s = new THREE.Vector3();
    // ---- animali
    this.coelos = Array.from({ length: 5 }, (_, i) => {
      const c = creature('coelophysis', () => MZ.coelophysis(i % 2 ? { top: '#665034', belly: '#d0bc92' } : {}), { phase: i * 0.31 });
      c.userData.off = [[0, 0], [-3.5, 1.6], [-5.5, -1.2], [-9, 0.6], [-12, -1.8]][i];
      S.add(c); return c;
    });
    this.mammal = creature('mammal', () => MZ.earlyMammal()); S.add(this.mammal);
    // occhi che riflettono la luce della luna (tapetum): due punti luminosi sul muso
    const eyeM = new THREE.MeshBasicMaterial({ color: this.cfg.mammal_eye, toneMapped: false });
    this.mammalEyes = [-1, 1].map((sd) => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.0022, 8, 6), eyeM); e.position.set(sd * 0.0062, 0.0265, 0.056); this.mammal.add(e); return e; });
    const A = this.cfg.argento;
    this.sauros = A.off.map((off, i) => {
      const c = creature('argentinosaurus', () => MZ.sauropod({ len: A.len, hip: A.len * 0.19 }), { phase: i * 0.37 });
      c.userData.off = off; c.scale.setScalar(A.scale[i]);
      S.add(c); return c;
    });
    const H = this.cfg.herd;
    this.stegos = H.off.map((off, i) => {
      const c = creature('stegosaurus', () => MZ.stegosaurus({ len: H.len, hip: H.len * 0.33 }), { phase: i * 0.29 });
      c.userData.off = off; c.scale.setScalar(H.scale[i]);
      S.add(c); return c;
    });
    this.allo = creature('allosaurus', () => MZ.theropod({ len: 8.5, hip: 2.3, rad: 0.62, top: '#5a4a36', belly: '#b8a080', stripes: 0.4, headH: 0.95, headY: 1.22 }));
    // l'Allosaurus resta fuori campo (nessun modello gratuito adeguato): lo Stegosaurus della caccia è il capobranco
    this.allo.visible = false; this.stego = this.stegos[0];
    this.pteros = Array.from({ length: 3 }, (_, i) => { const c = creature('pteranodon', () => MZ.pterosaur({ span: 6 }), { phase: i * 0.27, fitAxis: 'x' }); const PT = this.cfg.pteros; c.userData.ph = i * 2.1; c.userData.rad = PT.rad0 + i * PT.rad_step; c.userData.h = PT.h0 + i * PT.h_step; S.add(c); return c; });
    this.archae = creature('archaeopteryx', () => MZ.archaeopteryx()); S.add(this.archae);
    this.trikes = Array.from({ length: 4 }, (_, i) => {
      const c = creature('triceratops', () => MZ.triceratops({ len: 8, hip: 2.0 }), { phase: i * 0.3 });
      c.userData.off = [[0, 0], [-9, 4], [-15, -2.5], [-22, 2]][i]; c.scale.setScalar([1, 0.95, 0.7, 0.9][i]);
      S.add(c); return c;
    });
    [...this.coelos, this.mammal, ...this.sauros, ...this.stegos, ...this.pteros, this.archae, ...this.trikes].forEach((o) => shadowsOn(o, true, true));
    // polvere e insetti, luna, il punto luminoso
    this.dust = particleSystem(this.n(L.dust), r, null, { mode: 1, speed: 0.15, size: 0.05, color: '#e8d8b8', origin: [0, 3, 0], box: [30, 8, 30] });
    S.add(this.dust);
    this.moon = makeGlow('#cfdcff', 0); S.add(this.moon);
    this.meteor = makeGlow('#fff4e0', 0); S.add(this.meteor);
  }

  // ------------------------------------------------------------ mare giurassico
  _sea() {
    const S = this.sets[1], C = this.cfg.sea, r = this.rng;
    S.fog = new THREE.FogExp2(C.water_top, C.fog_d);
    // sfondo: gradiente verticale (chiaro verso la superficie, scuro verso il fondo), senza bande nette all'orizzonte
    S.add(new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { uTop: { value: C3(C.water_top) }, uDeep: { value: C3(C.water_deep) } },
      vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix*modelViewMatrix*vec4(position,1.0); gl_Position = p.xyww; }',
      fragmentShader: 'varying vec3 vD; uniform vec3 uTop, uDeep; void main(){ float y = vD.y; vec3 c = mix(uDeep, uTop, smoothstep(-0.55, 0.05, y)); c = mix(c, uTop * 1.25, smoothstep(0.05, 0.6, y)); gl_FragColor = vec4(c, 1.0); }' })));
    // fondale lontano (profondità), luce dall'alto
    const fg = new THREE.PlaneGeometry(500, 500, 100, 100); fg.rotateX(-Math.PI / 2);
    const fp = fg.attributes.position;
    for (let i = 0; i < fp.count; i++) fp.setY(i, -9 + this.nz(fp.getX(i) * 0.03, 1, fp.getZ(i) * 0.03, 3) * 3);
    fg.computeVertexNormals();
    this.floor = new THREE.Mesh(fg, floorMat({ a: '#5a5a4a', b: '#8a8468', fog: C.water_top, light: C.light, fogD: C.fog_d, caus: 1.0 }));
    S.add(this.floor);
    S.add(new THREE.AmbientLight('#8ab8c8', 1.0));
    const dl = new THREE.DirectionalLight('#e8f8ff', 1.6); dl.position.set(3, 20, 6); S.add(dl);
    // superficie vista da sotto
    const sg = new THREE.PlaneGeometry(600, 600); sg.rotateX(Math.PI / 2);
    this.surfU = { uTime: { value: 0 }, uFog: { value: C3(C.water_top) }, uFogD: { value: C.fog_d } };
    const surf = new THREE.Mesh(sg, new THREE.ShaderMaterial({ uniforms: this.surfU, side: THREE.DoubleSide, fog: false,
      vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
      fragmentShader: `varying vec3 vW; uniform float uTime, uFogD; uniform vec3 uFog;
        void main(){ float d = length(vW - cameraPosition);
          float r = sin(vW.x * 0.7 + uTime) * sin(vW.z * 0.6 - uTime * 0.8) * 0.5 + 0.5;
          vec3 c = vec3(0.55, 0.85, 0.9) * (0.85 + 0.3 * r);
          // la superficie si perde nella torbidità come tutto il resto (prima finiva con uno stacco netto)
          gl_FragColor = vec4(mix(c, uFog, 1.0 - exp(-pow(uFogD * 0.8 * d, 2.0))), 1.0); }` }));
    surf.position.y = 22; S.add(surf);
    const rayMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: 'varying vec2 vUv; void main(){ float a = pow(vUv.y, 1.5) * (1.0 - pow(abs(vUv.x - 0.5) * 2.0, 2.0)); gl_FragColor = vec4(vec3(0.55, 0.85, 0.85) * a * 0.09, 1.0); }',
    });
    for (let i = 0; i < 14; i++) {
      const rg = new THREE.PlaneGeometry(2 + r() * 4, 40); rg.translate(0, -20, 0);
      const m = new THREE.Mesh(rg, rayMat); m.position.set((r() - 0.5) * 50, 22, (r() - 0.5) * 40 - 6); m.rotation.set(0.25, r() * Math.PI, 0.15); S.add(m);
    }
    this.seaMotes = particleSystem(this.n(C.motes), r, null, { mode: 1, speed: 0.15, size: 0.07, color: '#d8f0f0', origin: [0, 6, -4], box: [50, 24, 50], additive: true });
    S.add(this.seaMotes);
    this.ichthys = Array.from({ length: 4 }, (_, i) => {
      const c = creature('ichthyosaurus', () => MZ.ichthyosaur({ len: 2.6 }), { phase: i * 0.23 });
      c.userData.ph = i * 1.7; c.userData.lane = C.ichthy_lanes[i % C.ichthy_lanes.length];
      S.add(c); return c;
    });
    this.plio = creature('pliosaurus', () => MZ.ichthyosaur({ len: C.plio.len }));
    S.add(this.plio);
    this.ammos = Array.from({ length: C.ammonites }, (_, i) => {
      const a = MZ.ammonite(0.25 + r() * 0.3, ['#b89a6a', '#a8805a', '#c8aa7a'][i % 3]);
      const [lo, hi] = C.ammo_box;
      a.userData.p = new THREE.Vector3(lo[0] + r() * (hi[0] - lo[0]), lo[1] + r() * (hi[1] - lo[1]), lo[2] + r() * (hi[2] - lo[2]));
      a.userData.ph = r() * 6.28; a.userData.dir = r() * Math.PI * 2;
      S.add(a); return a;
    });
    const ns = this.n(C.school);
    this.school = new THREE.InstancedMesh(CR.fishGeometry(0.35, 0.05), new THREE.MeshStandardMaterial({ color: '#c8d4d4', metalness: 0.4, roughness: 0.35, side: THREE.DoubleSide }), ns);
    this.school.frustumCulled = false;
    // posizione di ogni pesce nell'ellissoide del banco (coordinate di rotta: avanti, su, lato), con una piccola deriva propria
    this.schoolData = Array.from({ length: ns }, () => { const d = inSphere(r); return { o: d, ph: r() * 6.28, w: 0.3 + r() * 0.4, k: 0.85 + r() * 0.3 }; });
    S.add(this.school);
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
    this.planet.surfU.uVCenter.value.set(...this.cfg.camp_center);
    this.planet.surfU.uRiftN.value.set(...this.cfg.rift_normal);
    S.add(this.planet.group);
  }

  _mood(m) {
    const M = this.cfg.moods, i = Math.min(M.length - 2, Math.max(0, Math.floor(m))), f = Math.min(1, Math.max(0, m - i));
    const a = M[i], b = M[i + 1], c = (k) => C3(a[k]).lerp(C3(b[k]), f), n = (k) => a[k] + (b[k] - a[k]) * f;
    const sunDir = new THREE.Vector3(...a.sun_dir).normalize().lerp(new THREE.Vector3(...b.sun_dir).normalize(), f).normalize();
    return { top: c('sky_top'), hor: c('sky_hor'), sun: c('sun'), sunI: n('sun_i'), hs: c('hemi_sky'), hg: c('hemi_gr'), fog: c('fog'), fogD: n('fog_d'),
      ga: c('ga'), gb: c('gb'), water: c('water'), green: n('green'), sunDir, night: i === 0 ? f : i === 1 ? 1 - f : 0 };
  }

  gradeFog() { return new THREE.Color(0x2a2a22); }
  get wantsAO() { return this.cur === 0; }
  shadowPending() { return this.cur === 0 && this.shadow.enabled && !this.sun.shadow.map; }

  // cammina lungo x: posizione sul terreno, rivolto verso +x, passo legato alla distanza
  _walkX(o, x, z, k = 1) {
    o.position.set(x, this.hAt(x, z) - 0.02, z); o.rotation.y = Math.PI / 2;
    o.userData.walk?.(x * k); o.userData.animate?.(0);
  }

  update(s, t, camera, pixelRatio, bufferHeight) {
    this.cur = Math.min(2, Math.max(0, Math.round(s.r_set)));
    const pr = bufferHeight / this.cfg.point_ref_height;
    const P = (p, op) => { p.visible = op > 0.001; p.material.uniforms.uOp.value = op; p.material.uniforms.uTime.value = t; p.material.uniforms.uPR.value = pr; };

    if (this.cur === 0) {
      const M = this._mood(s.r_mood), U = this.tU;
      U.uA.value.copy(M.ga); U.uB.value.copy(M.gb); U.uSunCol.value.copy(M.sun); U.uSunI.value = M.sunI; U.uHs.value.copy(M.hs); U.uHg.value.copy(M.hg);
      U.uFog.value.copy(M.fog); U.uFogD.value = M.fogD; U.uGreen.value = M.green; U.uAsh.value = 0; U.uTime.value = t;
      this.wU.uWater.value.copy(M.water); this.wU.uSky.value.copy(M.hor).lerp(M.water, 0.5); // riflesso radente meno bianco: tra gli alberi l'acqua sembrava neve
      this.skyU.uTop.value.copy(M.top); this.skyU.uHor.value.copy(M.hor);
      this.landFog.color.copy(M.fog); this.landFog.density = M.fogD;
      this.sun.color.copy(M.sun); this.sun.intensity = M.sunI * this.light.sun_gain; U.uSunDir.value.copy(M.sunDir); this.shadow.setDir(M.sunDir); this.shadow.follow(camera, 10);
      this.hemi.color.copy(M.hs); this.hemi.groundColor.copy(M.hg); this.hemi.intensity = 0.8 * this.light.ambient / 0.9;
      CR.FROND_MAT.uniforms.uTime.value = t;
      CR.FROND_MAT.uniforms.uCol.value.set('#3f6a2a').multiplyScalar(0.35 + 0.65 * (1 - M.night * 0.8));
      this.stars.material.opacity = M.night * 0.9 + s.r_meteor * 0.5;
      this.stars.position.copy(camera.position);
      this.sky.position.copy(camera.position);
      // luna nella notte triassica
      this.moon.position.copy(camera.position).addScaledVector(M.sunDir, 500);
      setGlow(this.moon, camera, M.night * 0.9, 60, t);
      // il punto luminoso: cresce nel crepuscolo finale
      const md = new THREE.Vector3(...this.cfg.meteor_dir).normalize();
      this.meteor.position.copy(camera.position).addScaledVector(md, 500);
      setGlow(this.meteor, camera, Math.min(1, s.r_meteor * 1.6) * (0.9 + 0.1 * Math.sin(t * 7)), 18 + s.r_meteor * 50, t);
      // polvere: segue l'inquadratura
      this.dust.material.uniforms.uOrigin.value.set(s.look_x, s.look_y, s.look_z);
      P(this.dust, Math.max(s.r_dust * 0.5, s.r_flies * 0.25));
      this.dust.material.uniforms.uCol.value.set(s.r_flies > 0.5 ? '#9ab0d0' : '#e8d8b8');

      this.coelos.forEach((c, i) => {
        c.visible = s.r_coelo > 0.01; if (!c.visible) return;
        const [dx, dz] = c.userData.off, [TX, TZ] = this.Z.triassic;
        this._walkX(c, s.r_coelo_x + dx, s.r_coelo_z + dz, 1); c.userData.walk?.(s.r_coelo_x + dx + i * 0.37); c.userData.animate(t + i);
      });
      this.mammal.visible = s.r_mammal > 0.01;
      if (this.mammal.visible) {
        // avanza piano e si ferma tre volte a fiutare; le zampe seguono la strada percorsa
        const [TX, TZ] = this.Z.triassic, p = s.r_mammal_p, go = (p - Math.sin(p * 6 * Math.PI) / (6 * Math.PI)) * 0.16;
        // alla fine fugge tra le felci (r_mammal_run 0→1): scatto verso -x, lontano dalla camera
        const run = s.r_mammal_run, dash = run * run * 0.9;
        const x = TX - 0.14 + go - dash, z = TZ + 10.02 - go * 0.36 - dash * 0.25;
        this.mammal.position.set(x, this.hAt(x, z) - 0.001 + Math.abs(Math.sin(t * 14)) * 0.003 * run, z);
        this.mammal.rotation.y = (Math.PI / 2 + 0.35 + Math.sin(p * 17) * 0.1) * (1 - run) + (-Math.PI / 2 - 0.25) * run;
        this.mammal.userData.walk?.(go * 1.06 + dash * 0.25); this.mammal.userData.animate(t);
      }
      this.tracks.visible = s.r_tracks > 0.01; this.tracks.material.opacity = 0.8 * s.r_tracks;
      this.tracks.material.color.copy(M.hor).multiplyScalar(this.cfg.tracks.reflect);
      // Argentinosaurus (Cretaceo, Patagonia): camminano lungo x; il ciclo della clip segue la distanza percorsa
      const A = this.cfg.argento;
      this.sauros.forEach((c, i) => {
        c.visible = s.r_sauro > 0.01; if (!c.visible) return;
        const [dx, dz] = c.userData.off, x = s.r_sauro_x + dx, z = A.z + dz;
        c.position.set(x, this.hAt(x, z) - 0.05, z); c.rotation.y = Math.PI / 2;
        const d = c.userData.clipDuration ? c.userData.clipDuration() : 1;
        c.userData.animate((x / (A.cycle_m * c.scale.x)) * d);
      });
      // branco di Stegosaurus (Giurassico): camminano; nella caccia il capobranco frusta la coda, gli altri si fermano in allerta
      const H = this.cfg.herd, hunt = s.r_hunt > 0.01;
      this.stegos.forEach((c, i) => {
        c.visible = s.r_stego > 0.01 || hunt; if (!c.visible) return;
        const [dx, dz] = c.userData.off;
        if (hunt) {
          const [hx, hz] = H.hunt_at, x = hx + dx * 0.45, z = hz + dz * 0.45;
          c.position.set(x, this.hAt(x, z) - 0.03, z);
          c.rotation.y = H.hunt_yaw + (i ? 0.25 * Math.sin(i * 1.7) : 0);
          c.userData.clip?.(i === 0 ? H.whip_clip : H.alert_clip);
          c.userData.animate(t + i * 0.7);
        } else {
          const x = s.r_stego_x + dx, z = H.z + dz;
          c.position.set(x, this.hAt(x, z) - 0.03, z); c.rotation.y = Math.PI / 2;
          c.userData.clip?.(H.walk_clip);
          const d = c.userData.clipDuration ? c.userData.clipDuration() : 1;
          c.userData.animate((x / (H.cycle_m * c.scale.x)) * d);
        }
      });
      this.pteros.forEach((c) => {
        c.visible = s.r_ptero > 0.01; if (!c.visible) return;
        const [CX, CZ] = this.Z.coast, u = c.userData, a = t * (6.5 / u.rad) + u.ph;
        c.position.set(CX + 14 + Math.cos(a) * u.rad, u.h + Math.sin(t * 0.4 + u.ph) * 1.2, CZ + 2 + Math.sin(a) * u.rad);
        c.rotation.set(0, -a, 0); c.rotateZ(-0.3);
        // modello con scheletro: planata, con qualche battuta d'ali a turno
        c.userData.clip?.((t + u.ph * 3) % 13 < 4.5 ? '04_Flapping_Flight' : '05_Soaring_Glide');
        c.userData.animate(t);
      });
      this.archae.visible = s.r_archae > 0.01;
      if (this.archae.visible) {
        const p = s.r_archae_p, P0 = this.perch, k = ss(0.62, 1.0, p);
        const fl = k > 0 ? 1 : 0.35 * Math.max(0, Math.sin(t * 1.3)) * (p > 0.2 ? 1 : 0);
        this.archae.userData.flap = fl;
        this.archae.userData.clip?.(k > 0 || fl > 0.05 ? 'Slap_wings' : 'Tilt_head');
        // sul ceppo, poi decolla verso la foresta (lontano dalla camera)
        this.archae.position.set(P0.x + k * 5, P0.y + k * k * 4 + Math.sin(t * 9) * 0.02 * k, P0.z - k * 6);
        this.archae.rotation.y = -0.4 + Math.sin(t * 0.5) * 0.3 * (1 - k) + k * 2.6;
        this.archae.userData.animate(t);
      }
      this.flowers.visible = s.r_flowers > 0.01;
      if (this.flowers.visible) {
        this.flowerData.forEach((f, i) => {
          const g = ss(f.grow, f.grow + 0.4, s.r_flowers);
          this._e.set(Math.sin(t * 1.2 + f.ph) * 0.08, f.ph, Math.cos(t + f.ph) * 0.06); this._q.setFromEuler(this._e);
          this._v.set(f.x, f.y + f.h * g, f.z); this._s.set(f.s * g + 1e-4, f.h * g + 1e-4, f.s * g + 1e-4);
          // il gambo è lungo 1 nella geometria: scala verticale = altezza; petali appiattiti dal rapporto
          this._m4.compose(this._v, this._q, this._s);
          this.flowers.setMatrixAt(i, this._m4);
        });
        this.flowers.instanceMatrix.needsUpdate = true;
      }
      this.trikes.forEach((c, i) => {
        c.visible = s.r_trike > 0.01; if (!c.visible) return;
        const [dx, dz] = c.userData.off, [KX, KZ] = this.Z.cretaceous;
        this._walkX(c, s.r_trike_x + dx, KZ + 26 + dz, 1); c.userData.animate(t + i * 2);
      });
    }

    if (this.cur === 1) {
      this.floor.material.uniforms.uTime.value = t; this.surfU.uTime.value = t;
      P(this.seaMotes, 0.35);
      const C = this.cfg.sea, ip = [];
      this.ichthys.forEach((c) => {
        c.visible = s.r_ichthy > 0.01; if (!c.visible) return;
        const u = c.userData, [A, B, [p0, p1]] = u.lane, k = Math.min(1, Math.max(0, (s.r_ichthy_p - p0) / (p1 - p0)));
        // traversata con curva dolce e lieve risalita; muso nella direzione del moto
        const bend = Math.sin(k * Math.PI) * 1.5;
        const x = A[0] + (B[0] - A[0]) * k, z = A[2] + (B[2] - A[2]) * k + bend, y = A[1] + (B[1] - A[1]) * k + Math.sin(t * 0.6 + u.ph) * 0.25;
        const dx = B[0] - A[0], dz = (B[2] - A[2]) + Math.cos(k * Math.PI) * Math.PI * 1.5;
        c.position.set(x, y, z);
        c.rotation.set(Math.cos(t * 0.6 + u.ph) * 0.05, Math.atan2(dx, dz), 0);
        c.userData.animate(t, C.ichthy_beat);
        ip.push(c.position);
      });
      this.plio.visible = s.r_plio > 0.01;
      if (this.plio.visible) {
        const Q = C.plio, k = s.r_plio_p, u = this.plio.userData, yaw = Math.atan2(Q.to[0] - Q.from[0], Q.to[2] - Q.from[2]);
        // risale da sotto verso il banco, poi prosegue in quota
        const dive = (q) => -1.8 * (1 - THREE.MathUtils.smoothstep(q, 0.18, Q.close_at));
        this.plio.position.set(...Q.from).lerp(this._v.set(...Q.to), k); this.plio.position.y += dive(k);
        const slope = (dive(k + 0.01) - dive(k - 0.01)) / 0.02 / Math.hypot(Q.to[0] - Q.from[0], Q.to[2] - Q.from[2]);
        this.plio.rotation.set(-Math.atan(slope), yaw, Math.sin(t * 1.1) * 0.05, 'YXZ');
        // il morso è calcolato perché le mascelle si chiudano (a mouth_t s dall'inizio della clip) a close_at, dentro il banco
        const sec = (k - Q.close_at) * Q.beat_s + Q.mouth_t, bite = u.clipDuration ? u.clipDuration('Attack_Bite') : 1;
        if (sec >= 0 && sec < bite) { u.clip?.('Attack_Bite'); u.animate(sec); } else { u.clip?.('Swim_Fast'); u.animate(t); }
        ip.push(this.plio.position);
      }
      this.ammos.forEach((a) => {
        const u = a.userData, q = t * C.ammo_pulse + u.ph / 6.28, adv = (q - Math.sin(q * 6.28318) / 6.28318) * C.ammo_step;
        // conchiglia in avanti: il getto spinge all'indietro rispetto ai tentacoli; la corsa resta limitata (va e torna)
        const run = Math.sin(adv * 0.25) * 2.5, dx = Math.sin(u.dir), dz = Math.cos(u.dir);
        a.position.set(u.p.x + dx * run, u.p.y + Math.sin(t * 0.4 + u.ph) * 0.15, u.p.z + dz * run);
        a.rotation.set(0, u.dir + (Math.cos(adv * 0.25) < 0 ? Math.PI : 0), Math.sin(t * 0.8 + u.ph) * 0.06);
      });
      // banco: il centro vaga lentamente, i pesci seguono la rotta, si aprono attorno agli ittiosauri vicini
      const [cx, cy, cz] = C.school_c, [wx, wy, wz] = C.school_wander, [ax, ay, az] = C.school_axes;
      let cen = this._v.set(cx + wx * Math.sin(t * 0.13), cy + wy * Math.sin(t * 0.21), cz + wz * Math.sin(t * 0.09 + 1)).clone();
      let hx = wx * 0.13 * Math.cos(t * 0.13), hz = wz * 0.09 * Math.cos(t * 0.09 + 1); const hl = Math.hypot(hx, hz) || 1; hx /= hl; hz /= hl;
      const yaw = Math.atan2(hx, hz);
      // con il Pliosaurus il banco sta dove si chiuderanno le mascelle e si apre quando arrivano
      let mouth = null, burst = 0, ax3 = 0, az3 = 1;
      if (s.r_plio > 0.01) {
        const Q = C.plio, k = s.r_plio_p, dx = Q.to[0] - Q.from[0], dz = Q.to[2] - Q.from[2], l = Math.hypot(dx, dz);
        ax3 = dx / l; az3 = dz / l;
        mouth = new THREE.Vector3(...Q.from).lerp(new THREE.Vector3(...Q.to), Q.close_at).add(new THREE.Vector3(ax3 * Q.mouth[1], Q.mouth[0], az3 * Q.mouth[1]));
        cen = mouth.clone().add(new THREE.Vector3(0, Math.sin(t * 0.7) * 0.12, 0));
        burst = THREE.MathUtils.smoothstep(k, Q.close_at - 0.06, Q.close_at + 0.07);
      }
      this.schoolData.forEach((f, i) => {
        const [o0, o1, o2] = f.o, fw = o0 * ax + Math.sin(t * f.w + f.ph) * 0.3, up = o1 * ay + Math.sin(t * f.w * 1.3 + f.ph) * 0.15, sd = o2 * az;
        let x = cen.x + hx * fw + hz * sd, y = cen.y + up, z = cen.z + hz * fw - hx * sd;
        let fy = yaw, eaten = false;
        if (mouth) {
          const ex = x - mouth.x, ey = y - mouth.y, ez = z - mouth.z, along = ex * ax3 + ez * az3;
          // componente di lato rispetto alla rotta del predatore: i pesci scartano in fuori
          const px = ex - ax3 * along, pz = ez - az3 * along, d = Math.hypot(px, ey, pz) || 1, push = burst * 3.2 * Math.exp(-d * 0.45) / d;
          eaten = burst > 0.5 && Math.hypot(ex, ey, ez) < 0.9;
          x += px * push; y += ey * push; z += pz * push; fy += burst * Math.atan2(px, pz) * 0.25;
        }
        ip.forEach((p) => {
          const ex = x - p.x, ey = y - p.y, ez = z - p.z, d = Math.hypot(ex, ey, ez);
          if (d < C.school_flee) { const push = (C.school_flee - d) * 1.1 / (d || 1); x += ex * push; y += ey * push * 0.6; z += ez * push; fy += Math.atan2(ex, ez) * 0.15 * (C.school_flee - d) / C.school_flee; }
        });
        this._e.set(0, fy + Math.sin(t * 9 * f.k + f.ph) * 0.12, 0); this._q.setFromEuler(this._e);
        this._m4.compose(this._v.set(x, y, z), this._q, this._s.set(f.k, f.k, f.k));
        this.school.setMatrixAt(i, this._m4);
      });
      this.school.instanceMatrix.needsUpdate = true;
    }

    if (this.cur === 2) {
      setGlow(this.sunGlow, camera, 1.0, 260, t);
      this.planet.group.rotation.y = Math.sin(t * 0.02) * 0.08;
      this.planet.set({ sun: this.sunDir, magma: 0, crust: 1, ocean: 1, impacts: 0, time: t, vis: s.r_pvis, steam: 0.2,
        steamCol: C3('#eeeeee'), atmo: 0.35, atmoMix: 1, pangea: 1, volc: s.r_camp, rust: 0.25, rift: s.r_rift });
    }
  }
}
