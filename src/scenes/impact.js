// Capitolo 7 — L'impatto. Riusa la terraferma del capitolo 6 (MesoScene) e aggiunge:
// T. rex, braci e cenere, lo spazio con asteroide e impatto, il maremoto, lo strato di confine nella roccia.
import * as THREE from 'three';
import { MesoScene } from './meso.js';
import { mulberry32, inSphere } from '../rng.js';
import { makeGlow, setGlow } from '../fx.js';
import { Planet } from '../planet.js';
import { NOISE3D } from '../glsl.js';
import { creature, sessile } from '../models.js';
import { shadowsOn } from '../shadows.js';
import * as MZ from '../creatures_meso.js';

const C3 = (h) => new THREE.Color(h);
const V = (a) => new THREE.Vector3(...a);

// particelle che cadono in un volume periodico attorno a uOrigin (braci incandescenti o cenere)
export function falling(n, rng, o) {
  const pos = new Float32Array(n * 3), seed = new Float32Array(n);
  for (let i = 0; i < n; i++) { pos.set([rng(), rng(), rng()], i * 3); seed[i] = rng(); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  const u = { uTime: { value: 0 }, uOrigin: { value: new THREE.Vector3() }, uBox: { value: V(o.box) }, uVel: { value: V(o.vel) },
    uSize: { value: o.size }, uPR: { value: 1 }, uOp: { value: 0 }, uCol: { value: C3(o.color) } };
  const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: o.additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    vertexShader: `attribute float aSeed; uniform float uTime, uSize, uPR; uniform vec3 uOrigin, uBox, uVel; varying float vS;
      void main(){ vec3 p = mod(position * uBox + uVel * uTime * (0.6 + 0.8 * aSeed), uBox) - uBox * 0.5 + uOrigin;
        p.x += sin(uTime * 0.8 + aSeed * 40.0) * 0.25; vS = aSeed;
        vec4 mv = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(uSize * uPR * (0.5 + aSeed) * 300.0 / -mv.z, 1.0, 14.0); }`,
    fragmentShader: `uniform float uOp; uniform vec3 uCol; varying float vS;
      void main(){ float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard;
        gl_FragColor = vec4(uCol * (0.6 + 0.8 * vS), smoothstep(0.5, 0.1, d) * uOp); }` });
  const p = new THREE.Points(g, m); p.frustumCulled = false;
  return p;
}

export class ImpactScene extends MesoScene {
  constructor(data, preset, cfg) {
    super(data, preset, cfg);
    this.sets.push(new THREE.Scene(), new THREE.Scene(), new THREE.Scene());
    this.r7 = mulberry32(cfg.seed + 7);
    this._ground7(); this._space(); this._ocean(); this._rock();
  }

  // ------------------------------------------------------------ aggiunte alla terraferma
  _ground7() {
    const S = this.sets[0], T = this.cfg.trex, r = this.r7;
    this.trex = creature('tyrannosaurus', () => MZ.theropod({ len: T.len, hip: T.len * 0.27, rad: 0.9, headH: 1.3, headY: 1.2 }));
    shadowsOn(this.trex, true, true); S.add(this.trex);
    this.embers = falling(this.n(this.cfg.embers), r, { box: [60, 26, 60], vel: [2.5, -11, 1.0], size: 0.2, color: '#ff9a30', additive: true });
    this.ash = falling(this.n(this.cfg.ash), r, { box: [34, 14, 34], vel: [0.25, -0.55, 0.1], size: 0.06, color: '#9a928a' });
    S.add(this.embers, this.ash);
    // uccelli: sagome piccole e lontane
    const bm = new THREE.MeshStandardMaterial({ color: '#1c1814', roughness: 0.9, side: THREE.DoubleSide });
    const wing = new THREE.BufferGeometry();
    wing.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0.09, 0.42, 0, -0.04, 0, 0, -0.08]), 3));
    wing.computeVertexNormals();
    this.birds = Array.from({ length: this.cfg.survivor.birds }, () => {
      const g = new THREE.Group(), body = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), bm);
      body.scale.set(1, 0.9, 2.4);
      const wr = new THREE.Mesh(wing, bm), wl = new THREE.Mesh(wing, bm); wl.scale.x = -1;
      g.add(body, wr, wl); g.userData = { wr, wl, ph: r() * 6.28, dx: (r() - 0.5) * 9, dy: r() * 2.2, dz: (r() - 0.5) * 6 };
      S.add(g); return g;
    });
    // le piante di questo capitolo hanno materiali propri: possono ingrigire senza toccare il capitolo 6
    this.leaves = [];
    this.plants.children.forEach((im) => {
      const src = Array.isArray(im.material) ? im.material : [im.material];
      const copies = src.map((m) => {
        const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey;
        if (c.color) this.leaves.push({ m: c, base: c.color.clone() });
        return c;
      });
      im.material = Array.isArray(im.material) ? copies : copies[0];
    });
  }

  // ------------------------------------------------------------ spazio: asteroide e impatto
  _space() {
    const S = this.sets[3], P = this.cfg.space, r = this.r7;
    const ns = 3000, sp = new Float32Array(ns * 3);
    for (let i = 0; i < ns; i++) { const d = inSphere(r); const l = Math.hypot(...d) || 1; sp.set(d.map((v) => (v / l) * 3000), i * 3); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    S.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xbfbfbf, size: 1.0, sizeAttenuation: false, transparent: true, opacity: 0.7, depthWrite: false })));
    this.spaceSun = V(this.cfg.sun_dir).normalize();
    const dl = new THREE.DirectionalLight('#fff0dc', 2.6); dl.position.copy(this.spaceSun); S.add(dl, new THREE.AmbientLight('#405070', 0.5));
    this.earth = new Planet(this.cfg.planet_colors, P.planet_seed, this.preset.nucleus_segments * 2);
    this.earth.group.scale.setScalar(100);
    S.add(this.earth.group);
    this.hitDir = V(P.impact_dir).normalize();
    this.appDir = V(P.approach_dir).normalize();
    // asteroide: roccia irregolare
    const ag = new THREE.IcosahedronGeometry(P.asteroid_r, 5), ap = ag.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < ap.count; i++) {
      v.fromBufferAttribute(ap, i).normalize();
      const k = 1 + 0.28 * this.nz(v.x * 1.6, v.y * 1.6, v.z * 1.6, 3) + 0.1 * this.nz(v.x * 6, v.y * 6, v.z * 6, 2);
      v.multiplyScalar(P.asteroid_r * k); ap.setXYZ(i, v.x, v.y, v.z);
    }
    ag.computeVertexNormals();
    this.ast = new THREE.Mesh(ag, new THREE.MeshStandardMaterial({ color: '#6a5c50', roughness: 0.95, flatShading: true }));
    S.add(this.ast);
    this.trail = makeGlow('#ffb060', 0); this.trail.material.depthTest = true; S.add(this.trail);
    this.fire = makeGlow('#ffd8a0'); this.fire.material.depthTest = false; S.add(this.fire);
    // onda, cratere incandescente e velo di polvere disegnati su una calotta appena sopra le nubi
    this.scarU = { uC: { value: this.hitDir }, uK: { value: 0 }, uSun: { value: this.spaceSun } };
    this.scar = new THREE.Mesh(new THREE.SphereGeometry(102.2, 160, 120), new THREE.ShaderMaterial({ uniforms: this.scarU, transparent: true, depthWrite: false,
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: `${NOISE3D}
        uniform vec3 uC, uSun; uniform float uK; varying vec3 vP;
        void main(){ vec3 p = normalize(vP); float d = acos(clamp(dot(p, uC), -1.0, 1.0));
          float n = snoise(p * 14.0) * 0.5 + snoise(p * 40.0) * 0.25;
          float on = step(0.0001, uK);
          float dustR = 0.04 + 0.75 * pow(uK, 0.8);
          float dust = smoothstep(dustR, dustR * 0.45, d + n * 0.12) * min(1.0, uK * 5.0);
          float ringR = 1.5 * uK;
          float ring = exp(-pow((d - ringR) / 0.012, 2.0)) * (1.0 - uK);
          float core = smoothstep(0.07, 0.0, d + n * 0.03) * (1.0 - 0.6 * uK);
          float day = clamp(dot(p, uSun) * 0.8 + 0.35, 0.12, 1.0);
          vec3 col = vec3(0.2, 0.15, 0.11) * day * (0.8 + 0.5 * n);
          col = mix(col, vec3(2.4, 1.1, 0.35), clamp(core * 1.4, 0.0, 1.0));
          col += vec3(2.0, 1.5, 1.0) * ring;
          gl_FragColor = vec4(col, clamp(dust * 0.93 + core + ring * 0.9, 0.0, 1.0) * on); }` }));
    S.add(this.scar);
    // detriti: ventaglio balistico attorno alla verticale del punto d'impatto
    const n = this.n(P.ejecta), dir = new Float32Array(n * 3), seed = new Float32Array(n);
    const a = new THREE.Vector3(0, 1, 0).cross(this.hitDir).normalize(), b = this.hitDir.clone().cross(a);
    for (let i = 0; i < n; i++) {
      const th = r() * 6.28318, el = 0.25 + r() * 1.0;
      v.copy(this.hitDir).multiplyScalar(Math.sin(el)).addScaledVector(a, Math.cos(el) * Math.cos(th)).addScaledVector(b, Math.cos(el) * Math.sin(th));
      dir.set([v.x, v.y, v.z], i * 3); seed[i] = r();
    }
    const eg = new THREE.BufferGeometry();
    eg.setAttribute('position', new THREE.BufferAttribute(dir, 3));
    eg.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    this.ejU = { uK: { value: 0 }, uC: { value: this.hitDir.clone().multiplyScalar(101) }, uUp: { value: this.hitDir }, uPR: { value: 1 } };
    this.ejecta = new THREE.Points(eg, new THREE.ShaderMaterial({ uniforms: this.ejU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute float aSeed; uniform float uK, uPR; uniform vec3 uC, uUp; varying float vH;
        void main(){ float t = uK * (0.7 + 1.1 * aSeed); float v = 18.0 + 55.0 * aSeed * aSeed;
          vec3 p = uC + position * v * t - uUp * 26.0 * t * t; vH = 1.0 - uK * (0.6 + 0.4 * aSeed);
          if (length(p) < 101.0) p = normalize(p) * 101.0;
          vec4 mv = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = (1.0 + 3.0 * aSeed) * uPR * 1.4; }`,
      fragmentShader: `varying float vH; void main(){ float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard;
          gl_FragColor = vec4(mix(vec3(0.7, 0.2, 0.05), vec3(1.0, 0.8, 0.45), clamp(vH, 0.0, 1.0)), clamp(vH, 0.0, 1.0) * 0.85); }` }));
    this.ejecta.frustumCulled = false; S.add(this.ejecta);
  }

  // ------------------------------------------------------------ maremoto
  _ocean() {
    const S = this.sets[4], W = this.cfg.wave, r = this.r7;
    const horizon = C3('#8a4a2a'), top = C3('#1c1210');
    S.fog = new THREE.FogExp2(horizon, 0.0035);
    S.add(new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { uTop: { value: top }, uHor: { value: horizon } },
      vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix*modelViewMatrix*vec4(position,1.0); gl_Position = p.xyww; }',
      fragmentShader: `${NOISE3D} varying vec3 vD; uniform vec3 uTop, uHor;
        void main(){ float y = max(vD.y, 0.0); float n = snoise(vD * vec3(3.0, 9.0, 3.0)) * 0.5 + snoise(vD * vec3(8.0, 22.0, 8.0)) * 0.25;
          vec3 c = mix(uHor, uTop, smoothstep(0.0, 0.45, y + n * 0.12)); gl_FragColor = vec4(c, 1.0); }` })));
    const g = new THREE.PlaneGeometry(900, 520, 360, 420); g.rotateX(-Math.PI / 2); g.translate(0, 0, -250);
    this.seaU = { uTime: { value: 0 }, uZ: { value: W.from_z }, uH: { value: W.height }, uHor: { value: horizon } };
    const sea = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.seaU, fog: false,
      vertexShader: `${NOISE3D} uniform float uTime, uZ, uH; varying vec3 vW; varying float vF;
        float height(vec2 p){
          float d = p.y - (uZ + 14.0 * snoise(vec3(p.x * 0.012, 0.0, uTime * 0.05)));
          float w = d > 0.0 ? 7.0 : 34.0;
          float crest = exp(-pow(d / w, 2.0));
          return uH * crest * (0.85 + 0.25 * snoise(vec3(p.x * 0.03, 2.0, uTime * 0.15)))
            + 0.45 * snoise(vec3(p * 0.09, uTime * 0.5)) + 0.18 * snoise(vec3(p * 0.3, uTime * 0.9)); }
        void main(){ vec3 p = position; float h = height(p.xz); p.y = h; vF = h / uH; vW = p;
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
      fragmentShader: `${NOISE3D} uniform float uTime; uniform vec3 uHor; varying vec3 vW; varying float vF;
        void main(){ vec3 n = normalize(cross(dFdx(vW), dFdy(vW))); if (n.y < 0.0) n = -n;
          vec3 v = normalize(cameraPosition - vW); float fr = pow(1.0 - max(dot(n, v), 0.0), 3.0);
          vec3 c = mix(vec3(0.015, 0.05, 0.055), uHor * 0.9, fr * 0.8);
          c += vec3(0.02, 0.11, 0.1) * clamp(vF, 0.0, 1.0);
          float foam = smoothstep(0.62, 0.95, vF + 0.22 * snoise(vec3(vW.xz * 0.22, uTime * 0.6)));
          foam = max(foam, smoothstep(0.55, 0.8, snoise(vec3(vW.x * 0.12, vW.y * 0.5 - uTime, vW.z * 0.12))) * smoothstep(0.25, 0.7, vF) * 0.6);
          c = mix(c, vec3(0.62, 0.55, 0.48), foam);
          float d = length(vW - cameraPosition);
          gl_FragColor = vec4(mix(c, uHor, 1.0 - exp(-pow(0.0032 * d, 2.0))), 1.0); }` }));
    sea.frustumCulled = false; S.add(sea);
    // costa in primo piano con conifere, per dare la misura dell'onda
    const sg = new THREE.PlaneGeometry(240, 40, 120, 30); sg.rotateX(-Math.PI / 2);
    const sp = sg.attributes.position;
    for (let i = 0; i < sp.count; i++) {
      const x = sp.getX(i), z = sp.getZ(i) + 18;
      sp.setXYZ(i, x, -1.4 + Math.max(0, z - 4) * 0.13 + 0.7 * this.nz(x * 0.08, 0.5, z * 0.08, 3), z);
    }
    sg.computeVertexNormals();
    S.add(new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ color: '#4a3a28', roughness: 1 })));
    const dl = new THREE.DirectionalLight('#ffa060', 1.6); dl.position.set(-4, 3, 2); S.add(dl, new THREE.HemisphereLight('#a06040', '#201410', 0.9));
    for (let i = 0; i < 46; i++) {
      const side = i % 2 ? 1 : -1, x = side * (5 + r() * 34), z = 5 + r() * 19, h = 2.5 + r() * 4.5;
      const t = sessile('conifer_m', h);
      if (!t) break;
      t.position.set(x, -1.4 + Math.max(0, z - 4) * 0.13, z); t.rotation.y = r() * 6.28; S.add(t);
    }
  }

  // ------------------------------------------------------------ strato di confine
  _rock() {
    const S = this.sets[5], r = this.r7;
    S.background = C3('#100c0a');
    const g = new THREE.PlaneGeometry(60, 34, 600, 420);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i);
      // strati duri sporgono, teneri rientrano: la riga di argilla è incassata
      const yy = y + 0.25 * this.nz(x * 0.15, 0.3, 0.7, 3);
      const bed = 0.45 * this.nz(0.4, yy * 1.3, 0.2, 2);
      const clay = Math.exp(-Math.pow((yy - 0.02) / 0.16, 2));
      p.setZ(i, bed + 0.55 * this.nz(x * 0.45, y * 0.6, 0.1, 4) + 0.12 * this.nz(x * 3, y * 3, 0.5, 3) - 0.4 * clay);
    }
    g.computeVertexNormals();
    S.add(new THREE.Mesh(g, new THREE.ShaderMaterial({
      vertexShader: 'varying vec3 vW; varying vec3 vN; void main(){ vW = position; vN = normal; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: `${NOISE3D} varying vec3 vW; varying vec3 vN;
        void main(){ float y = vW.y + 0.25 * snoise(vec3(vW.x * 0.15, 0.3, 0.7)) + 0.025 * snoise(vec3(vW.xy * 4.0, 1.0));
          float band = snoise(vec3(0.3, y * 2.2, 5.0)) * 0.6 + snoise(vec3(vW.x * 0.05, y * 7.0, 2.0)) * 0.4;
          vec3 below = mix(vec3(0.19, 0.12, 0.065), vec3(0.34, 0.24, 0.13), band * 0.5 + 0.5);
          vec3 above = mix(vec3(0.06, 0.048, 0.04), vec3(0.17, 0.13, 0.095), band * 0.5 + 0.5);
          vec3 c = mix(below, above, smoothstep(0.1, 0.16, y));
          float clay = smoothstep(-0.14, -0.1, y) * (1.0 - smoothstep(0.1, 0.14, y));
          c = mix(c, vec3(0.33, 0.29, 0.235), clay);
          c = mix(c, vec3(0.36, 0.13, 0.04), exp(-pow((y + 0.075) / 0.028, 2.0)));
          float grain = snoise(vec3(vW.xy * 22.0, 3.0)) * 0.5 + snoise(vec3(vW.xy * 70.0, 4.0)) * 0.3;
          c *= 1.0 + grain * 0.28;
          vec3 n = normalize(vN + 0.35 * vec3(snoise(vec3(vW.xy * 9.0, 7.0)), snoise(vec3(vW.xy * 9.0, 11.0)), 0.0));
          float nd = max(dot(n, normalize(vec3(-0.5, 0.65, 0.55))), 0.0);
          gl_FragColor = vec4(c * (0.25 + 0.95 * nd), 1.0); }` })));
  }

  gradeFog(s) { return this.cur === 0 ? new THREE.Color(s.r_mood > 13.5 ? 0x2c261f : 0x2a2a22) : new THREE.Color(0x2a2018); }

  update(s, t, camera, pixelRatio, bufferHeight) {
    const set = Math.round(s.i_set), pr = bufferHeight / this.cfg.point_ref_height;
    if (set === 0) {
      super.update({ ...s, r_set: 0 }, t, camera, pixelRatio, bufferHeight);
      this._updateLand(s, t, camera, pr);
      return;
    }
    this.cur = set;
    if (set === 3) this._updateSpace(s, t, camera, pr);
    if (set === 4) {
      const W = this.cfg.wave;
      this.seaU.uTime.value = t; this.seaU.uZ.value = W.from_z + (W.to_z - W.from_z) * s.i_wave;
    }
  }

  _updateLand(s, t, camera, pr) {
    const T = this.cfg.trex;
    this.trex.visible = s.i_trex > 0.01;
    if (this.trex.visible) {
      const x = s.i_trex_x, u = this.trex.userData;
      this.trex.position.set(x, this.hAt(x, T.z) - 0.06, T.z); this.trex.rotation.y = T.yaw;
      if (s.i_attack > 0.5) {
        this.trex.rotation.y = T.yaw + 0.45;
        u.clip?.(T.attack_clip);
        const d = u.clipDuration ? u.clipDuration() : 1;
        u.animate?.(Math.min(0.999, s.i_attack_t) * d);
      } else {
        u.clip?.(T.walk_clip);
        const d = u.clipDuration ? u.clipDuration() : 1;
        u.animate?.((x / T.cycle_m) * d);
      }
    }
    const [lx, ly, lz] = [s.look_x, s.look_y, s.look_z];
    [[this.embers, s.i_embers, [lx, ly + 8, lz]], [this.ash, s.i_ash, [(lx + camera.position.x) / 2, ly + 3, (lz + camera.position.z) / 2]]].forEach(([p, op, o]) => {
      p.visible = op > 0.001; const u = p.material.uniforms;
      u.uOp.value = op; u.uTime.value = t; u.uPR.value = pr; u.uOrigin.value.set(...o);
    });
    // vegetazione ingrigita
    this.leaves.forEach(({ m, base }) => m.color.copy(base).lerp(C3('#4a4038'), s.i_wither * 0.8));
    if (s.i_wither > 0.01) this.flowers.visible = false;
    // il mammifero superstite e gli uccelli
    if (s.i_mammal > 0.01) {
      const [mx, mz] = this.cfg.survivor.mammal_at, k = t * 0.9, sm = k - Math.sin(k * 6.28318) / 6.28318;
      const x = mx + Math.sin(sm * 0.45) * 0.07;
      this.mammal.visible = true;
      this.mammal.position.set(x, this.hAt(x, mz) - 0.002, mz);
      this.mammal.rotation.y = 0.55 + Math.sin(t * 0.7) * 0.25;
      this.mammal.userData.walk?.(sm * 0.07); this.mammal.userData.animate?.(t);
      // inquadratura ravvicinata: quote della camera riferite al terreno sotto l'animale
      const gy = this.hAt(mx, mz);
      camera.position.y += gy; camera.lookAt(s.look_x, s.look_y + gy, s.look_z);
    }
    this.mammalEyes.forEach((e) => { e.visible = s.i_mammal < 0.01; });
    this.birds.forEach((b) => {
      b.visible = s.i_birds > 0.01; if (!b.visible) return;
      const u = b.userData, [mx, mz] = this.cfg.survivor.mammal_at;
      b.position.set(mx - 16 + u.dx + ((t * 1.4) % 14), 3.6 + u.dy + Math.sin(t * 0.7 + u.ph) * 0.3, mz - 17 + u.dz);
      b.rotation.y = Math.PI / 2;
      const a = Math.sin(t * 9 + u.ph) * 0.7; u.wr.rotation.z = a; u.wl.rotation.z = -a;
    });
  }

  _updateSpace(s, t, camera, pr) {
    const P = this.cfg.space, k = s.i_ast, hit = s.i_hit;
    setGlow(this.trail, camera, 0, 1, t);
    this.earth.set({ sun: this.spaceSun, magma: 0, crust: 1, ocean: 1, impacts: 0, time: t, vis: 1, steam: 0.25,
      steamCol: C3('#eeeeee'), atmo: 0.4, atmoMix: 1, pangea: 0 });
    this.ast.visible = s.i_astv > 0.5;
    const p = this.hitDir.clone().multiplyScalar(101).addScaledVector(this.appDir, (1 - k) * P.approach_len);
    this.ast.position.copy(p); this.ast.rotation.set(t * 0.3, t * 0.5, 0);
    // ingresso in atmosfera: l'asteroide si accende
    const hot = Math.min(1, Math.max(0, (k - 0.55) / 0.45));
    if (this.ast.visible) setGlow(this.trail, camera, 0.15 + hot * 0.9, 9 + hot * 14, t);
    this.trail.position.copy(p).addScaledVector(this.appDir, 2.5);
    this.scarU.uK.value = hit;
    this.fire.position.copy(this.hitDir).multiplyScalar(108);
    setGlow(this.fire, camera, hit > 0.0001 ? Math.max(0, 1 - hit * 1.3) : 0, 30 + 90 * Math.sqrt(hit), t);
    this.ejecta.visible = hit > 0.0001; this.ejU.uK.value = hit; this.ejU.uPR.value = pr;
  }
}
