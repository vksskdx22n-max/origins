// Capitolo 2 — Le prime stelle: prima stella, reionizzazione, supernova, galassie, Via Lattea,
// nube molecolare, nascita del Sole, disco protoplanetario, Sistema Solare.
import * as THREE from 'three';
import { mulberry32, gauss, inSphere } from '../rng.js';
import { makeGlow, setGlow, makeStarSphere, valueNoise3 } from '../fx.js';

const col3 = (hex) => new THREE.Color(hex);

// --------------------------------------------------------------- shader particelle generico
// posizione = mix(aA, aB, f) con f per-particella; colore per attributo; luminosità uniforme
const PTS_VERT = /* glsl */ `
  attribute vec3 aCol; attribute vec4 aSeed;
  uniform float uSize, uPR, uRef, uBright;
  varying vec3 vCol; varying float vA;
  /*DECL*/
  void main() {
    vec3 pos = position;
    /*POS*/
    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    float dist = -mv.z;
    gl_Position = projectionMatrix * mv;
    gl_PointSize = clamp(uSize * uPR * clamp(uRef / max(dist, 0.01), 0.25, 6.0), 0.0, 40.0 * uPR);
    vCol = aCol;
    vA = uBright * (0.55 + 0.45 * aSeed.z) * smoothstep(0.5, 4.0, dist);
    /*ALPHA*/
  }
`;
const PTS_FRAG = /* glsl */ `
  varying vec3 vCol; varying float vA;
  void main() {
    vec2 d = gl_PointCoord - 0.5; float r2 = dot(d, d) * 4.0;
    if (r2 > 1.0) discard;
    gl_FragColor = vec4(min(vCol * exp(-r2 * 3.5) * vA, vec3(1.6)), 1.0);
  }
`;

function points(n, fill, opts = {}) {
  const pos = new Float32Array(n * 3), colA = new Float32Array(n * 3), seed = new Float32Array(n * 4);
  const extra = {};
  (opts.attrs || []).forEach(([name, size]) => (extra[name] = new Float32Array(n * size)));
  for (let i = 0; i < n; i++) fill(i, pos, colA, seed, extra);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aCol', new THREE.BufferAttribute(colA, 3));
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));
  (opts.attrs || []).forEach(([name, size]) => g.setAttribute(name, new THREE.BufferAttribute(extra[name], size)));
  const vs = PTS_VERT.replace('/*DECL*/', opts.decl || '').replace('/*POS*/', opts.pos || '').replace('/*ALPHA*/', opts.alpha || '');
  const uniforms = Object.assign({ uSize: { value: 2 }, uPR: { value: 1 }, uRef: { value: 60 }, uBright: { value: 0 } }, opts.uniforms || {});
  const m = new THREE.ShaderMaterial({
    vertexShader: vs, fragmentShader: PTS_FRAG, uniforms,
    transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
  });
  const p = new THREE.Points(g, m);
  p.frustumCulled = false;
  return p;
}

// --------------------------------------------------------------- bolle di gas ionizzato
const BUB_VERT = /* glsl */ `
  varying vec3 vN; varying vec3 vV;
  void main() {
    mat4 m = modelMatrix;
    #ifdef USE_INSTANCING
    m = modelMatrix * instanceMatrix;
    #endif
    vec4 wp = m * vec4(position, 1.0);
    vN = normalize(mat3(m) * normal);
    vV = normalize(cameraPosition - wp.xyz);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;
const BUB_FRAG = /* glsl */ `
  uniform vec3 uCol; uniform float uI;
  varying vec3 vN; varying vec3 vV;
  void main() {
    float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.2);
    gl_FragColor = vec4(uCol * (f * 0.75 + 0.05) * uI, 1.0);
  }
`;

// --------------------------------------------------------------- nube molecolare (sprite opachi)
const CLOUD_VERT = /* glsl */ `
  attribute vec4 aSeed; attribute vec3 aCol;
  uniform float uC, uPR, uSize, uTime;
  varying vec3 vCol; varying float vA; varying float vLit;
  void main() {
    float k = mix(1.0, 0.12 + 0.1 * aSeed.x, pow(uC, 1.4));
    float ang = uC * (1.5 + aSeed.y * 2.0) * (1.0 - length(position) / 140.0);
    float c = cos(ang), s = sin(ang);
    vec3 p = position;
    p = vec3(c * p.x - s * p.z, p.y * mix(1.0, 0.35, uC), s * p.x + c * p.z) * k;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = clamp(uSize * (0.6 + aSeed.w) * uPR * 300.0 / max(-mv.z, 1.0), 0.0, 220.0 * uPR) * mix(1.0, 0.55, uC);
    vLit = clamp(dot(normalize(position), normalize(vec3(1.0, 0.4, 0.3))) * 0.7 + 0.3, 0.0, 1.0);
    vCol = aCol; vA = 0.4 + 0.3 * aSeed.z;
  }
`;
const CLOUD_FRAG = /* glsl */ `
  uniform vec3 uRim; uniform float uOp;
  varying vec3 vCol; varying float vA; varying float vLit;
  void main() {
    vec2 d = gl_PointCoord - 0.5; float r2 = dot(d, d) * 4.0;
    if (r2 > 1.0) discard;
    float a = exp(-r2 * 2.5) * vA * uOp;
    vec3 c = vCol * (0.18 + 0.5 * vLit) + uRim * pow(vLit, 7.0) * 0.45;
    gl_FragColor = vec4(c, a);
  }
`;

// --------------------------------------------------------------- getti bipolari
const JET_FRAG = /* glsl */ `
  uniform float uI; uniform vec3 uCol; varying vec2 vUv;
  void main() {
    float along = 1.0 - vUv.y;
    float a = pow(1.0 - along, 1.6) * (0.4 + 0.6 * sin(vUv.x * 3.14159)) * uI;
    gl_FragColor = vec4(uCol * a, 1.0);
  }
`;

export class StarsScene {
  constructor(data, preset, cfg) {
    this.d = data; this.cfg = cfg; this.preset = preset;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x000000);
    this.k = preset.particle_scale;
    this.rng = mulberry32(cfg.seed);
    this.noise = valueNoise3(cfg.seed);
    this._norm = (n) => Math.pow(cfg.brightness_ref_particles / n, cfg.brightness_exponent);
    this._bgStars(); this._gas(); this._bubbles(); this._star(); this._sn(); this._proto();
    this._galaxy(); this._marker(); this._cloud(); this._sun(); this._disk(); this._planets();
  }

  n(base) { return Math.max(500, Math.round(base * this.k)); }

  _bgStars() {
    const r = this.rng, n = this.n(6000);
    this.bg = points(n, (i, pos, col, seed) => {
      const d = inSphere(r); const l = Math.hypot(...d) || 1;
      pos.set(d.map((c) => (c / l) * 2500), i * 3);
      const c = col3(r() < 0.2 ? '#ffd9b0' : r() < 0.4 ? '#c8d8ff' : '#ffffff');
      col.set([c.r, c.g, c.b], i * 3); seed.set([r(), r(), r(), r()], i * 4);
    });
    this.bg.material.uniforms.uRef.value = 2500;
    this.scene.add(this.bg);
  }

  _webTargets(G, rng) {
    const nodes = [];
    for (let i = 0; i < G.nodes; i++) nodes.push(inSphere(rng).map((c) => c * G.radius));
    const links = [];
    nodes.forEach((a, i) => {
      nodes.map((b, j) => [j, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])]).filter(([j]) => j !== i)
        .sort((x, y) => x[1] - y[1]).slice(0, G.links).forEach(([j]) => links.push([i, j]));
    });
    return { nodes, links };
  }

  _gas() {
    const G = this.cfg.gas, r = this.rng, n = this.n(G.count);
    const web = this._webTargets(G, r);
    this.webNodes = web.nodes;
    const c = col3(G.color);
    this.gas = points(n, (i, pos, col, seed) => {
      const u = r(); let p;
      if (u < G.frac_fil) {
        const [a, b] = web.links[Math.floor(r() * web.links.length)]; const t = r();
        const A = web.nodes[a], B = web.nodes[b], s = G.sig_fil * G.radius;
        p = [0, 1, 2].map((k) => A[k] + (B[k] - A[k]) * t + gauss(r) * s);
      } else if (u < G.frac_fil + G.frac_node) {
        const N = web.nodes[Math.floor(r() * web.nodes.length)], s = G.sig_node * G.radius;
        p = N.map((v) => v + gauss(r) * s);
      } else p = inSphere(r).map((v) => v * G.radius);
      pos.set(p, i * 3); col.set([c.r, c.g, c.b], i * 3); seed.set([r(), r(), r(), r()], i * 4);
    });
    this.gasNorm = this._norm(n);
    this.scene.add(this.gas);
  }

  _bubbles() {
    const B = this.cfg.bubbles, r = this.rng;
    const mk = (color) => new THREE.ShaderMaterial({
      vertexShader: BUB_VERT, fragmentShader: BUB_FRAG,
      uniforms: { uCol: { value: col3(color) }, uI: { value: 1 } },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    });
    const geo = new THREE.SphereGeometry(1, 40, 30);
    this.bub = new THREE.InstancedMesh(geo, mk(B.color), B.count);
    this.bub.frustumCulled = false;
    this.bubData = [];
    for (let i = 0; i < B.count; i++) {
      const node = this.webNodes[i % this.webNodes.length];
      this.bubData.push({ p: new THREE.Vector3(...node), delay: r() * 0.6, size: 0.35 + r() * 0.65 });
    }
    this.scene.add(this.bub);
    this.bubMain = new THREE.Mesh(geo, mk(B.main_color));
    this.scene.add(this.bubMain);
    this._m4 = new THREE.Matrix4();
  }

  _star() {
    const S = this.cfg.star;
    this.star = makeStarSphere(S.color_a, S.color_b, this.preset.nucleus_segments);
    this.scene.add(this.star);
    this.starGlow = makeGlow(S.color_a);
    this.scene.add(this.starGlow);
  }

  _sn() {
    const S = this.cfg.sn, r = this.rng, n = this.n(S.count);
    const cum = []; let acc = 0; S.elements.forEach(([c, w]) => { acc += w; cum.push([acc, col3(c)]); });
    this.snP = points(n, (i, pos, col, seed, ex) => {
      const d = inSphere(r); const l = Math.hypot(...d) || 1;
      ex.aDir.set(d.map((c) => c / l), i * 3);
      const u = r() * acc; const c = cum.find(([w]) => u <= w)[1];
      col.set([c.r, c.g, c.b], i * 3); seed.set([r(), r(), r(), r()], i * 4);
    }, {
      attrs: [['aDir', 3]],
      decl: 'attribute vec3 aDir; uniform float uR, uT;',
      pos: `float sp = 0.55 + 0.45 * aSeed.x;
            vec3 tw = vec3(sin(aSeed.y * 40.0 + uT), sin(aSeed.z * 33.0 + uT * 0.7), sin(aSeed.w * 27.0)) * uR * 0.04;
            pos = aDir * uR * sp + tw;`,
      uniforms: { uR: { value: 0 }, uT: { value: 0 } },
    });
    this.snNorm = this._norm(n);
    this.scene.add(this.snP);
  }

  _proto() {
    const P = this.cfg.proto, r = this.rng, n = this.n(P.count);
    const centers = [];
    for (let i = 0; i < P.clumps; i++) centers.push(inSphere(r).map((c) => c * P.radius));
    this.protoP = points(n, (i, pos, col, seed, ex) => {
      const ci = i % P.clumps; const C = centers[ci];
      ex.aC.set(C, i * 3);
      ex.aO.set([gauss(r) * P.clump_r, gauss(r) * P.clump_r * 0.6, gauss(r) * P.clump_r], i * 3);
      const c = col3(r() < 0.75 ? '#cfe0ff' : '#ffe2b8');
      col.set([c.r, c.g, c.b], i * 3); seed.set([r(), ci / P.clumps, r(), r()], i * 4);
    }, {
      attrs: [['aC', 3], ['aO', 3]],
      decl: 'attribute vec3 aC; attribute vec3 aO; uniform float uM;',
      pos: `float m = clamp(uM * (1.0 + aSeed.y * 0.6) - aSeed.y * 0.3, 0.0, 1.0);
            float a = m * 2.2; float c = cos(a), s = sin(a);
            vec3 C = aC * (1.0 - 0.92 * m);
            C = vec3(c * C.x - s * C.z, C.y * (1.0 - 0.6 * m), s * C.x + c * C.z);
            pos = C + aO * (1.0 + 0.8 * m);`,
      uniforms: { uM: { value: 0 } },
    });
    this.protoNorm = this._norm(n);
    this.scene.add(this.protoP);
  }

  _galaxy() {
    const G = this.cfg.galaxy, r = this.rng, n = this.n(G.count);
    const R = G.radius, cb = col3(G.col_bulge), ca = col3(G.col_arm), ch = col3(G.col_hii), cd = col3(G.col_disk);
    const diskPos = (bulge) => {
      if (bulge) {
        const p = inSphere(r); return [p[0] * R * 0.14, p[1] * R * 0.08, p[2] * R * 0.14];
      }
      if (r() < G.bar * 0.5) { // barra
        const x = (r() * 2 - 1) * R * G.bar; return [x, gauss(r) * G.thickness, gauss(r) * R * 0.025];
      }
      let rr = R * 2;
      while (rr > R) rr = R * 0.12 + (-Math.log(1 - r() * 0.999)) * R * 0.26;
      const arm = Math.floor(r() * G.arms);
      const th = Math.log(rr / (R * 0.12)) / Math.tan(G.pitch) + (arm * 2 * Math.PI) / G.arms + gauss(r) * G.arm_spread * (r() < 0.25 ? 3.0 : 1);
      return [rr * Math.cos(th), gauss(r) * G.thickness * (1 - rr / R * 0.5), rr * Math.sin(th)];
    };
    this.galP = points(n, (i, pos, col, seed, ex) => {
      const bulge = r() < G.bulge_frac;
      const p = diskPos(bulge);
      pos.set(p, i * 3);
      ex.aS.set(inSphere(r).map((c) => c * R * 0.9), i * 3);
      const rr = Math.hypot(p[0], p[2]) / R;
      let c = bulge ? cb : rr < 0.2 ? cb.clone().lerp(cd, rr / 0.2) : (r() < 0.55 ? ca : cd);
      if (!bulge && r() < G.hii_frac) c = ch;
      col.set([c.r, c.g, c.b], i * 3); seed.set([r(), r(), r(), r()], i * 4);
    }, {
      attrs: [['aS', 3]],
      decl: 'attribute vec3 aS; uniform float uForm, uRot, uRad;',
      pos: `float rr = length(pos.xz) / uRad;
            float a = uRot * 2.4 / (0.22 + rr);
            float c = cos(a), s = sin(a);
            vec3 dp = vec3(c * pos.x - s * pos.z, pos.y, s * pos.x + c * pos.z);
            float f = smoothstep(aSeed.x * 0.5, aSeed.x * 0.5 + 0.5, uForm);
            pos = mix(aS, dp, f);`,
      uniforms: { uForm: { value: 0 }, uRot: { value: 0 }, uRad: { value: R } },
    });
    this.galNorm = this._norm(n);
    this.scene.add(this.galP);
    // corsie di polvere (fusione normale, scure)
    const nd = this.n(G.dust_count), dc = col3(G.col_dust);
    const dpos = new Float32Array(nd * 3), dseed = new Float32Array(nd * 4);
    for (let i = 0; i < nd; i++) {
      const rr = R * 0.15 + r() * R * 0.75, arm = Math.floor(r() * G.arms);
      const th = Math.log(rr / (R * 0.12)) / Math.tan(G.pitch) + (arm * 2 * Math.PI) / G.arms - 0.18 + gauss(r) * 0.12;
      dpos.set([rr * Math.cos(th), gauss(r) * G.thickness * 0.5, rr * Math.sin(th)], i * 3);
      dseed.set([r(), r(), r(), r()], i * 4);
    }
    const dg = new THREE.BufferGeometry();
    dg.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
    dg.setAttribute('aSeed', new THREE.BufferAttribute(dseed, 4));
    this.dustMat = new THREE.ShaderMaterial({
      uniforms: { uRot: { value: 0 }, uRad: { value: R }, uOp: { value: 0 }, uPR: { value: 1 }, uCol: { value: dc } },
      vertexShader: `attribute vec4 aSeed; uniform float uRot, uRad, uPR; varying float vS;
        void main(){ float rr = length(position.xz)/uRad; float a = uRot*2.4/(0.22+rr); float c=cos(a), s=sin(a);
          vec3 p = vec3(c*position.x - s*position.z, position.y, s*position.x + c*position.z);
          vec4 mv = modelViewMatrix*vec4(p,1.0); gl_Position = projectionMatrix*mv;
          gl_PointSize = clamp(9.0*uPR*120.0/max(-mv.z,1.0), 0.0, 60.0*uPR); vS = aSeed.z; }`,
      fragmentShader: `uniform float uOp; uniform vec3 uCol; varying float vS;
        void main(){ vec2 d = gl_PointCoord-0.5; float r2 = dot(d,d)*4.0; if(r2>1.0) discard;
          gl_FragColor = vec4(uCol, exp(-r2*2.0)*0.22*uOp*(0.5+vS)); }`,
      transparent: true, depthWrite: false, depthTest: false,
    });
    this.dust = new THREE.Points(dg, this.dustMat);
    this.dust.frustumCulled = false;
    this.scene.add(this.dust);
  }

  _marker() {
    const M = this.cfg.sun_marker;
    this.markPos = new THREE.Vector3(M.r * Math.cos(M.angle), 0, M.r * Math.sin(M.angle));
    this.markGlow = makeGlow('#fff1c0', 0);
    this.scene.add(this.markGlow);
    this.markRing = new THREE.Mesh(new THREE.RingGeometry(1, 1.12, 96),
      new THREE.MeshBasicMaterial({ color: 0xffe2a0, transparent: true, opacity: 0, depthWrite: false, depthTest: false, side: THREE.DoubleSide }));
    this.markRing.rotation.x = -Math.PI / 2;
    this.scene.add(this.markRing);
  }

  _cloud() {
    const C = this.cfg.cloud, r = this.rng, n = this.n(C.count), nz = this.noise;
    const pos = new Float32Array(n * 3), cols = new Float32Array(n * 3), seed = new Float32Array(n * 4);
    const ca = col3(C.col_a), cb = col3(C.col_b);
    let i = 0, guard = 0;
    while (i < n && guard < n * 40) {
      guard++;
      const p = inSphere(r).map((v) => v * C.radius);
      const dens = nz(p[0] * 0.012 + 3, p[1] * 0.02, p[2] * 0.012, 4) + 0.35 - Math.hypot(...p) / C.radius * 0.5;
      if (dens < r() * 0.5) continue;
      pos.set([p[0], p[1] * 0.6, p[2]], i * 3);
      const c = ca.clone().lerp(cb, r() * 0.6);
      cols.set([c.r, c.g, c.b], i * 3); seed.set([r(), r(), r(), r()], i * 4);
      i++;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aCol', new THREE.BufferAttribute(cols, 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));
    g.setDrawRange(0, i);
    this.cloudMat = new THREE.ShaderMaterial({
      vertexShader: CLOUD_VERT, fragmentShader: CLOUD_FRAG,
      uniforms: { uC: { value: 0 }, uPR: { value: 1 }, uSize: { value: 1 }, uTime: { value: 0 }, uOp: { value: 0 }, uRim: { value: col3(C.rim) } },
      transparent: true, depthWrite: false, depthTest: false,
    });
    this.cloud = new THREE.Points(g, this.cloudMat);
    this.cloud.frustumCulled = false;
    this.nebula = makeGlow(C.backdrop, 0);
    this.nebula.renderOrder = -10;
    this.nebula.position.fromArray(C.backdrop_pos);
    this.scene.add(this.nebula);
    this.scene.add(this.cloud);
  }

  _sun() {
    const S = this.cfg.sun;
    this.sun = makeStarSphere(S.color_a, S.color_b, this.preset.nucleus_segments);
    this.scene.add(this.sun);
    this.sunGlow = makeGlow(S.color_a);
    this.scene.add(this.sunGlow);
    const jm = new THREE.ShaderMaterial({
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: JET_FRAG, uniforms: { uI: { value: 0 }, uCol: { value: col3('#9fc4ff') } },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    });
    const cone = new THREE.ConeGeometry(1, 1, 32, 1, true);
    cone.translate(0, -0.5, 0); // punta all'origine
    this.jets = new THREE.Group();
    const j1 = new THREE.Mesh(cone, jm), j2 = new THREE.Mesh(cone, jm);
    j1.rotation.x = Math.PI; // verso +y
    this.jets.add(j1, j2);
    this.jetMat = jm;
    this.scene.add(this.jets);
    this.light = new THREE.PointLight(0xfff0d0, 0, 0, 0);
    this.scene.add(this.light, new THREE.AmbientLight(0xffffff, 0.06));
  }

  _disk() {
    const D = this.cfg.disk, r = this.rng, n = this.n(D.count), pl = this.cfg.planets;
    const ch = col3(D.col_hot), cr = col3(D.col_rock), ci = col3(D.col_ice);
    this.diskP = points(n, (i, pos, col, seed, ex) => {
      const rr = D.inner + Math.pow(r(), 1.4) * (D.outer - D.inner);
      const th = r() * Math.PI * 2;
      pos.set([rr, gauss(r) * rr * D.thick, th], i * 3); // (raggio, quota, angolo)
      // pianeta di destinazione più vicino
      let best = 0, bd = 1e9;
      pl.forEach((p, k) => { const d = Math.abs(p.a - rr); if (d < bd) { bd = d; best = k; } });
      const P = pl[best];
      ex.aP.set([P.a, P.ph, P.w], i * 3);
      ex.aQ.set([gauss(r) * P.r * 1.4, gauss(r) * P.r * 0.6, gauss(r) * P.r * 1.4], i * 3);
      const c = rr < D.snow_line * 0.45 ? ch.clone().lerp(cr, rr / (D.snow_line * 0.45)) : rr < D.snow_line ? cr : ci;
      col.set([c.r, c.g, c.b], i * 3); seed.set([r(), r(), r(), r()], i * 4);
    }, {
      attrs: [['aP', 3], ['aQ', 3]],
      decl: 'attribute vec3 aP; attribute vec3 aQ; uniform float uRot, uClump;',
      pos: `float rr = position.x;
            float th = position.z + uRot * 3.2 * pow(rr / 19.0, -1.5);
            vec3 dp = vec3(rr * cos(th), position.y, rr * sin(th));
            float pa = aP.y + aP.z * uRot;
            vec3 tp = vec3(aP.x * cos(pa), 0.0, aP.x * sin(pa)) + aQ;
            float f = smoothstep(aSeed.x * 0.6, aSeed.x * 0.6 + 0.4, uClump) * step(aSeed.w, 0.7);
            pos = mix(dp, tp, f);`,
      alpha: 'vA *= 1.0 - 0.85 * smoothstep(0.5, 1.0, uClump) * step(0.7, aSeed.w);',
      uniforms: { uRot: { value: 0 }, uClump: { value: 0 } },
    });
    this.diskNorm = this._norm(n);
    this.scene.add(this.diskP);
  }

  _planets() {
    this.planets = new THREE.Group();
    this.pl = this.cfg.planets.map((P, i) => {
      const seg = this.preset.nucleus_segments;
      let mesh;
      if (P.name === 'Terra') {
        mesh = makeStarSphere('#ff7a2a', '#5a1a0a', seg);
        mesh.material.uniforms.uLava.value = 1;
      } else {
        mesh = new THREE.Mesh(new THREE.SphereGeometry(1, seg, Math.round(seg * 0.75)),
          new THREE.MeshStandardMaterial({ color: P.col, roughness: 0.85, metalness: 0, transparent: true }));
      }
      mesh.scale.setScalar(P.r);
      this.planets.add(mesh);
      if (P.name === 'Saturno') {
        const ring = new THREE.Mesh(new THREE.RingGeometry(1.35, 2.3, 96),
          new THREE.MeshStandardMaterial({ color: '#cdb98f', side: THREE.DoubleSide, transparent: true, opacity: 0.7 }));
        ring.rotation.x = -Math.PI / 2 + 0.45;
        mesh.add(ring);
      }
      const orbit = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(
        Array.from({ length: 180 }, (_, k) => new THREE.Vector3(P.a * Math.cos(k / 180 * Math.PI * 2), 0, P.a * Math.sin(k / 180 * Math.PI * 2)))),
        new THREE.LineBasicMaterial({ color: 0xd9b57a, transparent: true, opacity: 0, depthWrite: false }));
      this.planets.add(orbit);
      return { P, mesh, orbit };
    });
    this.scene.add(this.planets);
  }

  gradeFog() { return new THREE.Color(0x2a2440); }

  update(s, t, camera, pixelRatio, bufferHeight) {
    const pr = bufferHeight / this.cfg.point_ref_height;
    const setP = (p, bright, norm, size = 2.0) => {
      p.visible = bright > 0.001;
      const u = p.material.uniforms;
      u.uBright.value = bright * norm; u.uPR.value = pr; u.uSize.value = size;
    };
    // sfondo stellato: presente dopo la nascita della Via Lattea
    setP(this.bg, Math.max(s.cloud, s.sun, s.disk, s.planets) * 0.8, 1.0, 1.6);
    setP(this.gas, s.gas, this.gasNorm, 2.2);

    // bolle
    this.bub.visible = s.bubbles > 0.001;
    if (this.bub.visible) {
      const B = this.cfg.bubbles;
      this.bubData.forEach((b, i) => {
        const g = Math.min(1, Math.max(0, (s.bubbles - b.delay) / (1 - b.delay)));
        const sc = Math.max(0.0001, B.max_r * b.size * (1 - Math.pow(1 - g, 2)));
        this._m4.makeScale(sc, sc, sc).setPosition(b.p);
        this.bub.setMatrixAt(i, this._m4);
      });
      this.bub.instanceMatrix.needsUpdate = true;
      this.bub.material.uniforms.uI.value = Math.min(1, s.bubbles * 3) * 0.28;
    }
    this.bubMain.visible = s.bubble_main > 0.001;
    this.bubMain.scale.setScalar(Math.max(0.001, s.bubble_main * this.cfg.bubbles.max_r * 0.8));
    this.bubMain.material.uniforms.uI.value = Math.min(1, s.bubble_main * 4) * 0.32;

    // prima stella
    this.star.visible = s.star > 0.001;
    this.star.scale.setScalar(s.star_size);
    this.star.material.uniforms.uI.value = s.star * 0.75;
    this.star.material.uniforms.uTime.value = t;
    setGlow(this.starGlow, camera, s.star * 0.55, s.star_size * 4.0, t);

    // supernova
    setP(this.snP, s.sn, this.snNorm, 2.4);
    this.snP.material.uniforms.uR.value = s.sn_r;
    this.snP.material.uniforms.uT.value = t;

    // protogalassie
    setP(this.protoP, s.proto, this.protoNorm, 2.2);
    this.protoP.material.uniforms.uM.value = s.merge;

    // galassia
    setP(this.galP, s.galaxy, this.galNorm, 2.0);
    this.galP.material.uniforms.uForm.value = s.gal_form;
    this.galP.material.uniforms.uRot.value = s.gal_rot;
    this.dust.visible = s.galaxy > 0.001;
    this.dustMat.uniforms.uRot.value = s.gal_rot;
    this.dustMat.uniforms.uOp.value = s.galaxy * s.gal_form;
    this.dustMat.uniforms.uPR.value = pr;

    // posizione del Sole nella galassia (ruota con il disco)
    const rr = this.markPos.length() / this.cfg.galaxy.radius;
    const a = s.gal_rot * 2.4 / (0.22 + rr);
    const mp = this.markPos.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), -a);
    this.markGlow.position.copy(mp);
    setGlow(this.markGlow, camera, s.marker * (0.8 + 0.2 * Math.sin(t * 3)), 9, t);
    this.markRing.visible = s.marker > 0.001;
    this.markRing.position.copy(mp);
    this.markRing.scale.setScalar(6 + 4 * ((t * 0.6) % 1));
    this.markRing.material.opacity = s.marker * (1 - ((t * 0.6) % 1));
    this.markWorld = mp;

    // nube molecolare
    this.cloud.visible = s.cloud > 0.001;
    const cu = this.cloudMat.uniforms;
    cu.uC.value = s.cloud_c; cu.uOp.value = s.cloud; cu.uPR.value = pr; cu.uTime.value = t; cu.uSize.value = this.cfg.cloud.sprite_size;
    setGlow(this.nebula, camera, s.cloud * this.cfg.cloud.backdrop_i, this.cfg.cloud.backdrop_size, t);

    // Sole e getti
    this.sun.visible = s.sun > 0.001;
    this.sun.scale.setScalar(s.sun_size);
    this.sun.material.uniforms.uI.value = s.sun * 1.3;
    this.sun.material.uniforms.uTime.value = t;
    setGlow(this.sunGlow, camera, Math.max(s.sun, s.cloud_c * 0.4 * s.cloud), (s.sun > 0.01 ? s.sun_size : 2) * 8, t);
    this.light.intensity = s.sun * 1.1;
    this.jets.visible = s.jets > 0.001;
    this.jets.scale.set(4 * s.jets, 60 * s.jets, 4 * s.jets);
    this.jetMat.uniforms.uI.value = s.jets * 0.7;

    // disco
    setP(this.diskP, s.disk, this.diskNorm, 2.2);
    this.diskP.material.uniforms.uRot.value = s.disk_rot;
    this.diskP.material.uniforms.uClump.value = s.disk_clump;

    // pianeti
    this.planets.visible = s.planets > 0.001;
    if (this.planets.visible) {
      const ph = s.disk_rot + s.orbit_phase;
      this.pl.forEach(({ P, mesh, orbit }) => {
        const ang = P.ph + P.w * ph;
        mesh.position.set(P.a * Math.cos(ang), 0, P.a * Math.sin(ang));
        mesh.rotation.y = t * 0.3;
        if (mesh.material.opacity !== undefined && mesh.material.transparent) mesh.material.opacity = s.planets;
        if (mesh.material.uniforms) {
          mesh.material.uniforms.uI.value = s.planets * (0.6 + 0.8 * s.earth_glow);
          mesh.material.uniforms.uTime.value = t;
        }
        orbit.material.opacity = s.planets * 0.22 * (1 - s.earth_glow * 0.7);
      });
    }
  }
}
