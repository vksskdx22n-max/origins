// Capitolo 9 — Noi. Tre ambienti: 0 savana (scimpanzé, Homo erectus, falò), 1 globo con le vie di diffusione e le luci notturne,
// 2 fotografie a tutto schermo con movimento di macchina e luce di torcia.
import * as THREE from 'three';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { mulberry32 } from '../rng.js';
import { modelRaw } from '../models.js';
import { tex, photo } from '../textures.js';
import { furChimp, dressHomo } from '../hominid.js';
import { falling } from './impact.js';
import { RiverSet, actRiver, hide, reshape, locks } from '../river.js';
import { NOISE3D } from '../glsl.js';

const C3 = (h) => new THREE.Color(h);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); black.needsUpdate = true;

export class HumanScene {
  constructor(data, preset, cfg) {
    this.data = data; this.preset = preset; this.cfg = cfg; this.k = preset.particle_scale;
    this.sets = [new THREE.Scene(), new THREE.Scene(), new THREE.Scene()];
    this.cur = 0; this.r = mulberry32(cfg.seed);
    this._land(); this._actors(); this._camp(); this._globe(); this._plates();
  }
  get scene() { return this.sets[this.cur]; }
  gradeFog() { return new THREE.Color(0x20180f); }
  get wantsAO() { return false; }
  shadowPending() { return this.cur === 0 && this.sun.castShadow && !this.sun.shadow.map; }
  n(b) { return Math.max(80, Math.round(b * Math.min(1, this.k))); }

  // ------------------------------------------------------------ savana
  _land() {
    const S = this.sets[0], cfg = this.cfg, r = this.r;
    S.fog = new THREE.FogExp2('#d4b68c', 0.016);
    this.skyU = { uTop: { value: C3('#5a7fa6') }, uHor: { value: C3('#d9b98c') }, uSun: { value: V(0, 1, 0) }, uSunC: { value: C3('#fff') }, uGlow: { value: 0 }, uStars: { value: 0 }, uTime: { value: 0 } };
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(300, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.skyU,
      vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `${NOISE3D}
        varying vec3 p; uniform vec3 uTop, uHor, uSun, uSunC; uniform float uGlow, uStars, uTime;
        float hs(vec3 q){ return fract(sin(dot(q, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
        void main(){ vec3 d = normalize(p); float h = max(d.y, 0.0);
          vec3 c = mix(uHor, uTop, pow(smoothstep(-0.02, 0.62, h), 0.7));
          float s = max(dot(d, normalize(uSun)), 0.0);
          c += uSunC * uGlow * (pow(s, 900.0) * 5.0 + pow(s, 60.0) * 0.45 + pow(s, 9.0) * 0.28);
          float cl = snoise(vec3(d.xz / (d.y + 0.16) * vec2(0.55, 1.5), 3.0)) * 0.6 + snoise(vec3(d.xz / (d.y + 0.16) * vec2(1.4, 3.6), 9.0)) * 0.4;
          c = mix(c, mix(uHor * 1.15, uSunC, 0.25) , smoothstep(0.1, 0.9, cl) * smoothstep(0.08, 0.35, h) * 0.2 * (1.0 - uStars));
          vec3 g = floor(d * 190.0); float st = step(0.9965, hs(g)); vec3 f = fract(d * 190.0) - 0.5;
          c += vec3(0.85, 0.9, 1.0) * st * smoothstep(0.3, 0.0, length(f)) * uStars * smoothstep(0.02, 0.25, h) * (0.5 + 0.9 * hs(g + 3.0));
          float mw = exp(-pow(dot(d, normalize(vec3(0.75, -0.25, 0.6))) * 3.6, 2.0)); c += vec3(0.10, 0.11, 0.15) * mw * uStars * (0.45 + 0.55 * snoise(d * 7.0)) * smoothstep(0.05, 0.4, h);
          gl_FragColor = vec4(c, 1.0); }` }));
    this.sky.frustumCulled = false; S.add(this.sky);
    this.sun = new THREE.DirectionalLight('#fff', 3); const sm = this.preset.shadow_map; this.sun.castShadow = sm > 0;
    if (sm) { this.sun.shadow.mapSize.set(sm, sm); Object.assign(this.sun.shadow.camera, { left: -7, right: 7, top: 6, bottom: -6, near: 1, far: 70 }); this.sun.shadow.bias = -0.0007; this.sun.shadow.normalBias = 0.012; }
    this.hemi = new THREE.HemisphereLight('#fff', '#888', 1);
    S.add(this.sun, this.sun.target, this.hemi);
    // terreno: texture fotografica secca, variata con rumore
    const g = new THREE.PlaneGeometry(500, 300, 1, 1).rotateX(-Math.PI / 2), map = tex('dry'), nm = tex('dry', 'nor');
    const m = new THREE.MeshStandardMaterial({ color: cfg.ground, roughness: 1 });
    m.onBeforeCompile = (s) => {
      if (map) s.uniforms.uMap = { value: map };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW; ${map ? 'uniform sampler2D uMap;' : ''}
        float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
        float n2(vec2 x){ vec2 i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }`)
        .replace('#include <color_fragment>', `float q = .5*n2(vW.xz*.7)+.3*n2(vW.xz*4.)+.2*n2(vW.xz*23.); diffuseColor.rgb *= .6 + .8*q;
        ${map ? 'vec3 tx = texture2D(uMap, vW.xz*.42).rgb; diffuseColor.rgb *= mix(vec3(1.), .35 + 2.6*vec3(dot(tx, vec3(.33))), .75);' : ''}`);
    };
    const ground = new THREE.Mesh(g, m); ground.receiveShadow = true; S.add(ground);
    // erba
    const G = cfg.grass, P = [], N = [], I = [];
    for (let k = 0; k < 11; k++) { const a = k * 2.4, d = 0.02 + r() * 0.06, x = Math.cos(a) * d, z = Math.sin(a) * d, l = 0.55 + 0.5 * r(), w = 0.0045, b = P.length / 3, bx = Math.cos(a) * (0.08 + r() * 0.14), bz = Math.sin(a) * 0.12;
      P.push(x - w, 0, z, x + w, 0, z, x + bx * 0.4 - w * 0.7, l * 0.6, z + bz * 0.4, x + bx * 0.4 + w * 0.7, l * 0.6, z + bz * 0.4, x + bx, l, z + bz); for (let j = 0; j < 5; j++) N.push(0, 0.8, 0.6); I.push(b, b + 1, b + 2, b + 1, b + 3, b + 2, b + 2, b + 3, b + 4); }
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); bg.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); bg.setIndex(I);
    this.windU = { value: 0 };
    const gm = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 1 });
    gm.onBeforeCompile = (s) => { s.uniforms.uT = this.windU; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec2 o = instanceMatrix[3].xz; transformed.x += (sin(uT*1.3 + o.x*.5 + o.y*.3) * .07 + sin(uT*3.1 + o.x*2.) * .02) * position.y * position.y; }`); };
    const nG = this.n(G.count), im = new THREE.InstancedMesh(bg, gm, nG), o = new THREE.Object3D(), c = new THREE.Color();
    for (let i = 0; i < nG; i++) { const z = G.z[0] + (G.z[1] - G.z[0]) * Math.pow(r(), 1.7), near = r() < 0.05, zz = near ? 1.4 + r() * 2.2 : z, x = (r() - 0.5) * G.x * (1 + Math.abs(zz) * 0.03), s = near ? 0.16 + r() * 0.12 : 0.28 + r() * 0.4;
      // radura attorno al falò
      if (Math.hypot(x, zz + 5.2) < 3.2 && r() < 0.0) continue;
      o.position.set(x, 0, zz); o.scale.set(1.1, s, 1.1); o.rotation.y = r() * 6.28; o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.setHSL(G.color[0] + r() * 0.03, G.color[1], G.color[2] * (0.75 + r() * 0.6))); }
    im.frustumCulled = false; im.receiveShadow = true; this.grass = im; S.add(im);
    // acacie: tronco ramificato e chiome piatte
    const bark = new THREE.MeshStandardMaterial({ color: '#4a3626', roughness: 1 }), leaf = new THREE.MeshStandardMaterial({ color: '#59652f', roughness: 1, side: THREE.DoubleSide });
    const lp = [], ln = [];
    for (let i = 0; i < 1500; i++) { const a = r() * 6.283, d = Math.sqrt(r()), y = (1 - d * d) * 0.34 * (0.4 + r() * 0.8), x = Math.cos(a) * d, z = Math.sin(a) * d, s = 0.035 + r() * 0.05, u = r() * 6.28;
      for (let j = 0; j < 3; j++) { lp.push(x + Math.cos(u + j * 2.1) * s, y + (r() - 0.5) * s * 0.9, z + Math.sin(u + j * 2.1) * s); ln.push(x * 0.4, 0.9, z * 0.4); } }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)); lg.setAttribute('normal', new THREE.Float32BufferAttribute(ln, 3));
    const seg = (a, b, ra, rb) => { const d = b.clone().sub(a), me = new THREE.Mesh(new THREE.CylinderGeometry(rb, ra, d.length(), 7), bark); me.position.copy(a).addScaledVector(d, 0.5); me.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return me; };
    cfg.acacias.forEach(([x, z, s]) => { const T = new THREE.Group(), f = V((r() - 0.5) * 0.5, 1.9, (r() - 0.5) * 0.4); T.add(seg(V(0, -0.1, 0), f, 0.2, 0.14));
      for (let i = 0; i < 5; i++) { const a = i * 1.257 + r() * 0.6, L = 1.5 + r() * 1.2, e = V(f.x + Math.cos(a) * L, 3.7 + r() * 0.9, f.z + Math.sin(a) * L); T.add(seg(f, e, 0.1, 0.035)); const q = new THREE.Mesh(lg, leaf); q.position.copy(e); q.scale.set(1.7 + r() * 0.8, 1.3, 1.6 + r() * 0.7); q.rotation.y = r() * 6; T.add(q); }
      T.position.set(x, 0, z); T.scale.setScalar(s); T.rotation.y = r() * 6; S.add(T); });
    // rilievi lontani
    const hp = [], hi = []; for (let i = 0; i <= 160; i++) { const a = -Math.PI * 1.1 + (i / 160) * Math.PI * 1.2 , R = 190, h = 5 + 6 * Math.abs(Math.sin(i * 0.11 + 1) * Math.sin(i * 0.043)) + Math.sin(i * 0.9) * 0.5; hp.push(Math.cos(a) * R, -1, Math.sin(a) * R, Math.cos(a) * R, h, Math.sin(a) * R); if (i) hi.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2, i * 2 + 1, i * 2 - 1); }
    const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(hp, 3)); hg.setIndex(hi);
    this.hills = new THREE.Mesh(hg, new THREE.MeshBasicMaterial({ color: '#888', side: THREE.DoubleSide, fog: false })); S.add(this.hills);
  }

  // ------------------------------------------------------------ personaggi
  _rig(id, i, tpl) {
    const L = modelRaw(id); if (!L) return null;
    const rig = SkeletonUtils.clone(tpl || L.template), G = new THREE.Group(); G.add(rig);
    const mixer = new THREE.AnimationMixer(rig), acts = Object.fromEntries(L.clips.map((c) => [c.name, mixer.clipAction(c)]));
    let cur = null;
    G.userData.pose = (name, u) => { const a = acts[name]; if (!a) return; if (cur !== a) { cur?.stop(); a.play(); cur = a; } const d = a.getClip().duration; a.time = (((u % 1) + 1) % 1) * d * 0.99999; mixer.update(0); };
    // in piedi: gambe quasi distese (posa di riposo), braccia e busto dalla camminata
    const legs = []; rig.traverse((o) => { if (/^(UpLeg|Leg|Foot|Toe)_[LR]$/.test(o.name)) legs.push(o); if (o.name === 'Hips') G.userData.hips = o; if (o.name === 'Head') G.userData.head = o; });
    const gz = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), this.cfg.camp.gaze);
    G.userData.restY = G.userData.hips?.position.y; const I = new THREE.Quaternion(), headRest = G.userData.head?.quaternion.clone();
    G.userData.stand = (name, u, k) => { G.userData.pose(name, u); legs.forEach((o) => o.quaternion.slerp(I, k)); if (G.userData.hips) { G.userData.hips.position.y += (G.userData.restY - G.userData.hips.position.y) * k; G.userData.hips.quaternion.slerp(I, k * 0.6); } G.userData.head?.quaternion.copy(headRest).multiply(gz); };
    G.userData.bones = {}; rig.traverse((o) => { if (o.isBone) G.userData.bones[o.name] = o; });
    // passo che si ferma: k = 0 cammina, k = 1 in piedi
    G.userData.walkStill = (name, u, k) => { if (cur) { cur.stop(); cur.play(); } G.userData.pose(name, u); legs.forEach((o) => o.quaternion.slerp(I, k)); const h = G.userData.hips; if (h) { h.position.y += (G.userData.restY - h.position.y) * k; h.quaternion.slerp(I, k * 0.6); } G.userData.head?.quaternion.copy(headRest); };
    G.userData.phase = i * 0.37;
    this.sets[0].add(G); return G;
  }
  _actors() {
    const c = this.cfg, dens = (o, keys) => Object.assign({}, o, Object.fromEntries(keys.map((k) => [k, this.n(o[k])])));
    const cl = modelRaw('chimp'), hl = modelRaw('homo');
    if (cl && !cl.dressed) { cl.dressed = true; furChimp(cl.template, dens(c.chimp_look, ['body', 'head'])); }
    let fem = null;
    if (hl && !hl.dressed) {
      hl.dressed = true; fem = SkeletonUtils.clone(hl.template); const look = dens(c.homo_look, ['hair', 'down']);
      const bodyOf = (root) => { let b; root.traverse((o) => { if (o.name === 'corpo') b = o; }); return b; };
      reshape(bodyOf(fem)); dressHomo(hl.template, look); dressHomo(fem, { ...look, female: true, bump: 0.35, hair: look.hair, skin: '#684738', rough: 0.66, down: Math.round(look.down * 0.5) });
      locks(fem, bodyOf(fem), 17);
      hl.fem = fem; hl.male = SkeletonUtils.clone(hl.template);
      hide(bodyOf(hl.male), { y0: 0.7, y1: 0.99, x: 0.22, color: '#3e2b1a', seed: 3 });
      hide(bodyOf(fem), { y0: 0.6, y1: 1.27, x: 0.19, color: '#4a331f', seed: 8 });
    }
    this.chimps = c.chimp.off.map((_, i) => this._rig('chimp', i)).filter(Boolean);
    this.homos = c.homo.off.map((_, i) => this._rig('homo', i)).filter(Boolean);
    // attori della scena del fiume: copie con la pelle addosso
    this.cast = hl ? [0, 1, 2, 3].map((i) => this._rig('homo', i, i < 2 ? hl.male : hl.fem)).filter(Boolean) : [];
    this.cast.forEach((g) => { g.visible = false; });
    this.river = new RiverSet(this.sets[0], this.skyU, this.grass, this.preset);
    if (this.chimps.length) {
      const b = new THREE.Box3(); cl.template.updateMatrixWorld(true);
      cl.template.traverse((o) => { if (o.isSkinnedMesh && /Body|Head/.test(o.material.name)) { o.computeBoundingBox(); b.union(o.boundingBox.clone().applyMatrix4(o.matrixWorld)); } });
      this.chimpK = c.chimp.height / Math.max(1e-6, b.max.y - b.min.y);
      this.feet = this.chimps.map((g) => { const f = []; g.traverse((o) => { if (/DEF-(foot|forefoot|toe_3|hallux)/.test(o.name)) f.push(o); }); return f; });
    }
    this._p = V(0, 0, 0);
  }
  _low(i) { let m = 1e9; this.feet[i].forEach((o) => { m = Math.min(m, o.getWorldPosition(this._p).y); }); return m; }

  // ------------------------------------------------------------ falò
  _camp() {
    const S = this.sets[0], C = this.cfg.camp, r = this.r; this.camp = new THREE.Group(); this.camp.position.set(C.at[0], 0, C.at[1]); S.add(this.camp);
    const stone = new THREE.MeshStandardMaterial({ color: '#5a5048', roughness: 1 }), wood = new THREE.MeshStandardMaterial({ color: '#2a1a10', roughness: 1, emissive: '#ff4a10', emissiveIntensity: 0.12 });
    for (let i = 0; i < 13; i++) { const a = i / 13 * 6.283, g = new THREE.IcosahedronGeometry(0.075 + r() * 0.045, 1), m = new THREE.Mesh(g, stone); m.scale.set(1.2, 0.75, 1); m.position.set(Math.cos(a) * 0.5, 0.03, Math.sin(a) * 0.5); m.rotation.set(r() * 3, r() * 3, 0); this.camp.add(m); }
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + 0.3, m = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.042, 0.62, 8), wood); m.position.set(Math.cos(a) * 0.13, 0.15, Math.sin(a) * 0.13); m.rotation.set(Math.sin(a) * 1.0, 0, -Math.cos(a) * 1.0); m.rotation.order = 'YXZ'; this.camp.add(m); }
    this.fireU = { uT: { value: 0 } };
    const fm = (sd) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uT: this.fireU.uT, uS: { value: sd } },
      vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `${NOISE3D} varying vec2 u; uniform float uT, uS;
        void main(){ vec2 p = vec2((u.x - 0.5) * 2.0, u.y); float n = snoise(vec3(p.x * 1.7, p.y * 1.7 - uT * 1.5, uS + uT * 0.35)) * 0.6 + snoise(vec3(p.x * 4.2, p.y * 3.6 - uT * 2.7, uS * 2.0)) * 0.45;
          p.x += n * 0.55 * p.y; float w = mix(0.62, 0.05, pow(p.y, 0.85)); float d = 1.0 - smoothstep(0.0, w, abs(p.x)); float a = d * smoothstep(1.0, 0.25, p.y + n * 0.35) * smoothstep(0.0, 0.06, p.y);
          vec3 c = mix(vec3(1.0, 0.20, 0.02), vec3(1.0, 0.72, 0.25), smoothstep(0.25, 0.95, a)); gl_FragColor = vec4(c * a * 0.8, 1.0); }` });
    this.flames = [0, 1, 2, 3].map((i) => { const f = new THREE.Mesh(new THREE.PlaneGeometry(0.85 - i * 0.1, 1.35 - i * 0.2).translate(0, 0.62 - i * 0.1, 0), fm(i * 7.3)); f.renderOrder = 5; this.camp.add(f); return f; });
    this.fire = new THREE.PointLight(C.color, 0, 26, 1.7); this.fire.position.set(0, 0.75, 0); this.camp.add(this.fire);
    this.fire2 = new THREE.PointLight(C.color, 0, 14, 1.8); this.fire2.position.set(0.1, 0.35, 0.1); this.camp.add(this.fire2);
    this.embers = falling(this.n(C.embers), r, { box: [2.4, 4.5, 2.4], vel: [0.12, 0.7, 0.05], size: 0.022, color: '#ffa040', additive: true }); S.add(this.embers);
  }

  // ------------------------------------------------------------ globo
  _globe() {
    const S = this.sets[1], day = photo('terra_giorno') || black, night = photo('terra_notte') || black;
    this.gU = { uDay: { value: day }, uNight: { value: night }, uSun: { value: V(0.6, 0.35, 0.8).normalize() }, uN: { value: 0 }, uT: { value: 0 }, uV: { value: 1 } };
    this.globe = new THREE.Group(); S.add(this.globe);
    const vs = 'varying vec2 u; varying vec3 n, w, l; void main(){ u = uv; l = position; vec4 p = modelMatrix * vec4(position, 1.0); w = p.xyz; n = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * p; }';
    const sph = new THREE.SphereGeometry(1, 128, 96);
    this.globe.add(new THREE.Mesh(sph, new THREE.ShaderMaterial({ uniforms: this.gU, vertexShader: vs, fragmentShader: `uniform sampler2D uDay, uNight; uniform vec3 uSun; uniform float uN, uV; varying vec2 u; varying vec3 n, w, l;
      void main(){ vec3 d = texture2D(uDay, u).rgb; float sea = smoothstep(0.012, 0.03, d.b - max(d.r, d.g)); d = mix(d, vec3(0.008, 0.035, 0.085), sea);
        vec3 N = normalize(n), E = normalize(cameraPosition - w); float nl = dot(N, uSun); float lit = smoothstep(-0.12, 0.55, nl) * mix(1.0, 0.035, uN);
        vec3 c = pow(d, vec3(1.12)) * lit * 0.62; vec3 H = normalize(uSun + E); c += sea * pow(max(dot(N, H), 0.0), 160.0) * 0.10 * lit;
        float L = texture2D(uNight, u).r; c += vec3(1.0, 0.72, 0.36) * pow(L, 0.8) * 1.9 * uN; c += d * vec3(0.02, 0.03, 0.06) * uN;
        gl_FragColor = vec4(c * uV, 1.0); }` })));
    const cloud = new THREE.Mesh(sph, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.gU, vertexShader: vs, fragmentShader: `${NOISE3D} uniform vec3 uSun; uniform float uN, uT, uV; varying vec2 u; varying vec3 n, w, l;
      void main(){ vec3 q = l * vec3(2.2, 4.4, 2.2) + uT * 0.01; float a = snoise(q + 0.6 * snoise(l * 3.0)) * 0.55 + snoise(q * 2.7) * 0.3 + snoise(q * 6.1) * 0.15; a = smoothstep(0.18, 0.85, a) * 0.42;
        float lit = smoothstep(-0.12, 0.55, dot(normalize(n), uSun)) * mix(1.0, 0.03, uN); gl_FragColor = vec4(vec3(1.0) * lit * uV, a); }` })); cloud.scale.setScalar(1.008); this.globe.add(cloud);
    const atm = new THREE.Mesh(sph, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending, uniforms: this.gU, vertexShader: vs, fragmentShader: `uniform vec3 uSun; uniform float uN, uV; varying vec2 u; varying vec3 n, w, l;
      void main(){ vec3 N = normalize(n), E = normalize(cameraPosition - w); float f = pow(clamp(dot(N, -E) * 2.4, 0.0, 1.0), 2.6); gl_FragColor = vec4(vec3(0.28, 0.52, 1.0) * f * (0.25 + 0.75 * smoothstep(-0.4, 0.6, dot(N, uSun))) * mix(1.0, 0.4, uN) * uV, 1.0); }` })); atm.scale.setScalar(1.07); this.globe.add(atm);
    // vie di diffusione: tubi sulla sfera che si allungano nel tempo
    const ll = ([la, lo], R) => { const a = la * Math.PI / 180, b = (lo + 180) * Math.PI / 180; return V(-Math.cos(b) * Math.cos(a) * R, Math.sin(a) * R, Math.sin(b) * Math.cos(a) * R); };
    const by = [0, 0]; this.cfg.routes.forEach((q) => { by[q.set]++; }); const seen = [0, 0];
    this.routes = this.cfg.routes.map((q) => {
      const pts = q.pts.map((p) => ll(p, 1)), curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), dense = curve.getPoints(160).map((p) => p.normalize().multiplyScalar(1.012));
      const len = dense.reduce((a, p, i) => a + (i ? p.distanceTo(dense[i - 1]) : 0), 0), g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(dense), 240, 0.0085, 8, false);
      const u = { uP: { value: 0 }, uC: { value: C3(q.color) }, uT: this.gU.uT };
      const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'uniform float uP, uT; uniform vec3 uC; varying vec2 u; void main(){ if (u.x > uP) discard; float h = smoothstep(0.10, 0.0, uP - u.x) * step(uP, 0.999); float w = 0.75 + 0.25 * sin(u.x * 40.0 - uT * 3.0); gl_FragColor = vec4(uC * (w * 1.25 + h * 2.4), 1.0); }' }));
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.02, 16, 12), new THREE.MeshBasicMaterial({ color: q.color })); this.globe.add(m, dot);
      return { set: q.set, u, dot, dense, len, i: seen[q.set]++, n: by[q.set] };
    });
    // stelle
    const N = this.n(5000), p = new Float32Array(N * 3), c = new Float32Array(N * 3); for (let i = 0; i < N; i++) { const z = this.r() * 2 - 1, a = this.r() * 6.283, s = Math.sqrt(1 - z * z), b = Math.pow(this.r(), 5) * 0.9 + 0.12; p.set([Math.cos(a) * s * 80, z * 80, Math.sin(a) * s * 80], i * 3); c.set([b, b, b * 1.08], i * 3); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(p, 3)); sg.setAttribute('color', new THREE.BufferAttribute(c, 3));
    this.stars = new THREE.Points(sg, new THREE.PointsMaterial({ size: 1.2, sizeAttenuation: false, vertexColors: true })); S.add(this.stars);
  }

  // ------------------------------------------------------------ fotografie
  _plates() {
    this.tx = this.cfg.plates.map((p) => photo(p.id) || black);
    this.pU = { uA: { value: black }, uB: { value: black }, uMix: { value: 0 }, uAsp: { value: 1.78 }, uPA: { value: this.cfg.photo_aspect }, uZ: { value: 1 }, uOff: { value: new THREE.Vector2() }, uFA: { value: new THREE.Vector2(0.5, 0.5) }, uFB: { value: new THREE.Vector2(0.5, 0.5) },
      uGA: { value: V(1, 1, 1) }, uGB: { value: V(1, 1, 1) }, uTA: { value: V(1, 1, 1) }, uTB: { value: V(1, 1, 1) }, uTorch: { value: 0 }, uT: { value: 0 }, uG: { value: 1 } };
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: this.pU, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `${NOISE3D} uniform sampler2D uA, uB; uniform float uMix, uAsp, uPA, uZ, uTorch, uT, uG; uniform vec2 uOff, uFA, uFB; uniform vec3 uGA, uGB, uTA, uTB; varying vec2 u;
        // riempie lo schermo, zoom attorno al punto di interesse; mai oltre il bordo della foto
        vec2 map(vec2 f){ vec2 s = uAsp > uPA ? vec2(1.0, uPA / uAsp) : vec2(uAsp / uPA, 1.0); s /= max(uZ, 1.0); vec2 c = vec2(f.x, 1.0 - f.y) + vec2(uOff.x, -uOff.y); c = clamp(c, s * 0.5, 1.0 - s * 0.5); return c + (u - 0.5) * s; }
        vec3 grade(vec3 c, vec3 g, vec3 t){ float l = dot(c, vec3(0.21, 0.72, 0.07)); return max(mix(vec3(l), c, g.y), 0.0) * t * g.x; }
        void main(){ vec3 a = grade(texture2D(uA, map(uFA)).rgb, uGA, uTA), b = grade(texture2D(uB, map(uFB)).rgb, uGB, uTB); vec3 c = mix(a, b, uMix);
          // torcia: pozza di luce che si sposta e tremola
          vec2 p = vec2((u.x - 0.5) * uAsp, u.y - 0.5), k = vec2(sin(uT * 0.23) * 0.42, 0.08 + sin(uT * 0.31 + 1.0) * 0.10); float fl = 0.86 + 0.09 * snoise(vec3(uT * 2.3, 0.0, 1.0)) + 0.06 * snoise(vec3(uT * 6.1, 3.0, 0.0));
          float d = length((p - k) * vec2(0.85, 1.0)); vec3 tl = vec3(1.25, 0.86, 0.52) * fl * (exp(-d * d * 4.2) * 1.5 + 0.10);
          c *= mix(vec3(1.0), tl, uTorch); c *= mix(0.30, 1.0, smoothstep(0.02, 0.42, u.y)) * mix(0.72, 1.0, smoothstep(0.0, 0.22, 1.0 - u.y)); gl_FragColor = vec4(c * uG, 1.0); }` }));
    q.frustumCulled = false; this.sets[2].add(q);
  }

  // ------------------------------------------------------------ aggiornamento
  update(s, t, camera, pr, bh) {
    this.cur = Math.round(s.h_set);
    if (this.cur === 0) this._updLand(s, t, camera, pr * bh / this.cfg.point_ref_height);
    else if (this.cur === 1) this._updGlobe(s, t);
    else this._updPlate(s, t, camera);
  }
  _updPlate(s, t, camera) {
    const U = this.pU, P = this.cfg.plates, i = Math.min(P.length - 1, Math.floor(s.h_plate + 1e-4)), j = Math.min(P.length - 1, i + 1);
    const f = Math.max(0, s.h_plate - i); U.uMix.value = f < 2e-4 ? 0 : f; U.uAsp.value = camera.aspect; U.uZ.value = s.h_zoom; U.uOff.value.set(s.h_px, s.h_py); U.uTorch.value = s.h_torch; U.uT.value = t; U.uG.value = s.h_gain;
    [[i, U.uA, U.uFA, U.uGA, U.uTA], [j, U.uB, U.uFB, U.uGB, U.uTB]].forEach(([k, a, fo, g, ti]) => { a.value = this.tx[k]; fo.value.set(...P[k].at); g.value.set(P[k].gain, P[k].sat, 0); ti.value.set(...P[k].tint); });
  }
  _updGlobe(s, t) {
    this.gU.uN.value = s.h_night; this.gU.uT.value = t; this.gU.uV.value = s.h_gvis;
    // porta il punto (lat, lon) di fronte alla camera, che guarda da +z
    this.globe.rotation.order = 'XYZ'; this.globe.rotation.set(s.h_lat * Math.PI / 180, -(s.h_lon + 90) * Math.PI / 180, 0);
    this.stars.rotation.y = -s.h_lon * 0.0008;
    this.routes.forEach((q) => {
      const p = q.set ? s.h_route1 : s.h_route0, st = q.i / (q.n + 0.6) * 0.75, v = Math.min(1, Math.max(0, (p - st) / (1 - st)));
      q.u.uP.value = v; q.dot.visible = v > 0.002; if (q.dot.visible) q.dot.position.copy(q.dense[Math.min(160, Math.round(v * 160))]);
    });
  }
  _updLand(s, t, camera, pr) {
    const M = this.cfg.moods, i = Math.min(M.length - 1, Math.floor(s.h_mood)), j = Math.min(M.length - 1, i + 1), f = s.h_mood - i, a = M[i], b = M[j], L = (k) => a[k] + (b[k] - a[k]) * f, C = (k) => C3(a[k]).lerp(C3(b[k]), f);
    const U = this.skyU, sd = V(...a.sun_dir).lerp(V(...b.sun_dir), f).normalize(), fogc = C('fog');
    U.uTop.value.copy(C('top')); U.uHor.value.copy(C('hor')); U.uSunC.value.copy(C('sun')); U.uSun.value.copy(sd); U.uGlow.value = L('glow'); U.uStars.value = L('stars'); U.uTime.value = t;
    this.sky.position.copy(camera.position); this.hills.position.set(camera.position.x, 0, camera.position.z); this.hills.material.color.copy(C('hor')).multiplyScalar(0.62);
    const S = this.sets[0]; S.fog.color.copy(fogc); S.fog.density = L('fog_d');
    this.sun.color.copy(C('sun')); this.sun.intensity = L('sun_i'); this.hemi.color.copy(C('hs')); this.hemi.groundColor.copy(C('hg')); this.hemi.intensity = L('hemi');
    const fx = s.h_camp > 0.5 ? this.cfg.camp.at[0] : s.h_x, fz = s.h_camp > 0.5 ? this.cfg.camp.at[1] : -1;
    this.sun.position.set(fx, 0.6, fz).addScaledVector(sd, 30); this.sun.target.position.set(fx, 0.6, fz); this.windU.value = t;
    // scimpanzé
    const cc = this.cfg.chimp, clip = Math.round(s.h_clip);
    this.chimps.forEach((g, k) => {
      g.visible = s.h_chimp > 0.5; if (!g.visible) return;
      const sc = this.chimpK * cc.scale[k], [dx, dz] = cc.off[k]; g.scale.setScalar(sc); g.rotation.y = Math.PI / 2;
      g.userData.pose(cc.clips[clip], (s.h_x + dx) / (cc.cycle_m[clip] * cc.scale[k]) + g.userData.phase);
      g.position.set(s.h_x + dx, 0, dz); g.updateMatrixWorld(true); if (clip === 1) g.position.y = -this._low(k) + 0.004; // piede d'appoggio a terra
    });
    // Homo erectus: in cammino oppure attorno al fuoco
    const hc = this.cfg.homo, F = this.cfg.camp, camp = s.h_camp > 0.5, riv = s.h_riv > 0.5;
    this.river.group.visible = riv; this.grass.visible = !riv; this.cast.forEach((g) => { g.visible = false; });
    const sh = this.sun.shadow.camera, half = riv ? 16 : 7; if (sh.right !== half) { Object.assign(sh, { left: -half, right: half, top: riv ? 10 : 6, bottom: riv ? -10 : -6 }); sh.updateProjectionMatrix(); }
    if (riv) { this.sun.position.set(1.5, 0.6, -5).addScaledVector(sd, 30); this.sun.target.position.set(1.5, 0.6, -5); S.fog.density *= 1 - 0.84 * THREE.MathUtils.smoothstep(s.h_rt, 11, 17); this.river.wU.uDens.value = S.fog.density; actRiver(this.river, this.cast, hc.scale, hc.cycle_m, s.h_rt, t); }
    this.homos.forEach((g, k) => {
      g.visible = !riv && (camp || s.h_homo > 0.5); if (!g.visible) return;
      if (camp) { const [an, d, sz, u] = F.people[k], q = an * Math.PI / 180, x = F.at[0] + Math.cos(q) * d, z = F.at[1] + Math.sin(q) * d; g.scale.setScalar(hc.scale * sz); g.position.set(x, 0, z); g.rotation.y = Math.atan2(F.at[0] - x, F.at[1] - z) + Math.sin(t * 0.21 + k) * 0.05; g.userData.stand('Walk', u + Math.sin(t * 0.5 + k * 2) * 0.012, F.stand); return; }
      const sc = hc.scale * hc.size[k], [dx, dz] = hc.off[k]; g.scale.setScalar(sc); g.rotation.y = Math.PI / 2; g.position.set(s.h_x + dx, 0, dz);
      g.userData.pose('Walk', (s.h_x + dx) / (hc.cycle_m * hc.size[k]) + g.userData.phase);
    });
    this.camp.visible = s.h_fire > 0.01; this.embers.visible = this.camp.visible;
    if (this.camp.visible) {
      const fl = 0.85 + 0.1 * Math.sin(t * 9.1) * Math.sin(t * 5.3) + 0.08 * Math.sin(t * 17.7 + 1) * Math.sin(t * 3.1);
      this.fire.intensity = F.light * fl * s.h_fire; this.fire2.intensity = F.light * 0.35 * fl * s.h_fire; this.fire.position.x = Math.sin(t * 7.3) * 0.04; this.fire.position.z = Math.cos(t * 6.1) * 0.04;
      this.fireU.uT.value = t; this.flames.forEach((m, k) => { m.rotation.y = Math.atan2(camera.position.x - F.at[0], camera.position.z - F.at[1]) + (k - 1.5) * 0.35; });
      const eu = this.embers.material.uniforms; eu.uOp.value = 0.9 * s.h_fire; eu.uTime.value = t; eu.uPR.value = pr; eu.uOrigin.value.set(F.at[0], 2.3, F.at[1]);
    }
  }
}
