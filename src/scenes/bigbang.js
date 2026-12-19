import * as THREE from 'three';
import { mulberry32, gauss, inSphere } from '../rng.js';
import { NOISE3D } from '../glsl.js';

function hexToVec3(hex) {
  const c = new THREE.Color(hex);
  return new THREE.Vector3(c.r, c.g, c.b);
}

export function paletteUniforms(pal) {
  return {
    cols: pal.map((p) => hexToVec3(p[1])),
    pos: pal.map((p) => p[0]),
  };
}

export function samplePalette(pal, x) {
  x = Math.min(1, Math.max(0, x));
  for (let i = 0; i < pal.length - 1; i++) {
    const [p0, c0] = pal[i];
    const [p1, c1] = pal[i + 1];
    if (x <= p1) {
      const t = (x - p0) / (p1 - p0 || 1);
      return new THREE.Color(c0).lerp(new THREE.Color(c1), t);
    }
  }
  return new THREE.Color(pal[pal.length - 1][1]);
}

const PARTICLE_VERT = /* glsl */ `
  attribute vec3 aDir;
  attribute vec3 aOff;
  attribute vec4 aSeed;
  attribute vec3 aWeb;
  uniform float uAFlash;
  uniform float uR, uCluster, uSpread, uJitter, uPhase, uAnnih, uWeb, uSize, uPR, uScaleRef, uTemp, uBright;
  uniform vec3 uPal[7];
  uniform float uPalPos[7];
  varying vec3 vColor;
  varying float vAlpha;

  vec3 ramp(float x) {
    x = clamp(x, 0.0, 1.0);
    vec3 c = uPal[0];
    for (int i = 0; i < 6; i++) {
      float t = clamp((x - uPalPos[i]) / max(uPalPos[i + 1] - uPalPos[i], 1e-4), 0.0, 1.0);
      c = mix(c, uPal[i + 1], t);
    }
    return c;
  }

  void main() {
    float spread = mix(1.0, 0.12, uCluster);
    vec3 sphere = aDir * uR + aOff * uSpread * spread;
    float ph = uPhase * 6.2831853;
    vec3 jit = vec3(
      sin(ph * (0.6 + aSeed.y) + aSeed.z * 50.0),
      sin(ph * (0.5 + aSeed.z) + aSeed.w * 31.0),
      sin(ph * (0.7 + aSeed.w) + aSeed.y * 23.0)) * uJitter;
    float w = smoothstep(aSeed.y * 0.5, aSeed.y * 0.5 + 0.5, uWeb);
    vec3 pos = mix(sphere + jit, aWeb + jit * 0.3, w);

    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    float dist = -mv.z;
    gl_Position = projectionMatrix * mv;
    gl_PointSize = clamp(uSize * uPR * clamp(uScaleRef / max(dist, 0.01), 0.25, 6.0), 0.0, 40.0 * uPR);

    // annichilazione: chi ha seme < soglia scompare, con un lampo al passaggio
    float alive = step(uAnnih, aSeed.x);
    float band = uAnnih - aSeed.x;
    float flash = (band > 0.0 && band < 0.035) ? (1.0 - band / 0.035) * 1.6 * uAFlash : 0.0;

    vec3 col = ramp(uTemp + (aSeed.w - 0.5) * 0.1);
    col = mix(col, vec3(1.0), clamp(flash, 0.0, 1.0));
    float nearFade = smoothstep(1.5, 6.0, dist);
    vColor = col;
    vAlpha = uBright * (0.55 + 0.45 * aSeed.z) * (alive + flash) * nearFade * mix(1.0, 0.8 + 0.6 * aSeed.x, w);
  }
`;

const PARTICLE_FRAG = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec2 d = gl_PointCoord - 0.5;
    float r2 = dot(d, d) * 4.0;
    if (r2 > 1.0) discard;
    float a = exp(-r2 * 3.5) * vAlpha;
    gl_FragColor = vec4(min(vColor * a, vec3(1.6)), 1.0);
  }
`;

const GLOW_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;
const GLOW_FRAG = /* glsl */ `
  uniform float uI; uniform vec3 uCol; uniform float uTime;
  varying vec2 vUv;
  void main() {
    vec2 d = vUv - 0.5;
    float r = length(d) * 2.0;
    float core = exp(-r * r * 60.0) * 1.2;
    float halo = exp(-r * 6.0) * 0.45;
    float ang = atan(d.y, d.x);
    float rays = pow(abs(cos(ang * 2.0)), 40.0) * exp(-r * 3.0) * 0.6;
    float a = (core + halo + rays) * uI * (0.94 + 0.06 * sin(uTime * 7.0));
    a *= 1.0 - smoothstep(0.6, 1.0, r);
    gl_FragColor = vec4(min(uCol * a, vec3(2.0)), 1.0);
  }
`;

const CMB_VERT = /* glsl */ `
  varying vec3 vN; varying vec3 vView;
  void main() {
    vN = normalize(position);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vView = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;
const CMB_FRAG = /* glsl */ `
  ${NOISE3D}
  uniform float uOp, uAmp, uScale, uRot;
  uniform vec3 uPal[5]; uniform float uPalPos[5];
  varying vec3 vN; varying vec3 vView;
  vec3 ramp(float x) {
    x = clamp(x, 0.0, 1.0);
    vec3 c = uPal[0];
    for (int i = 0; i < 4; i++) {
      float t = clamp((x - uPalPos[i]) / max(uPalPos[i + 1] - uPalPos[i], 1e-4), 0.0, 1.0);
      c = mix(c, uPal[i + 1], t);
    }
    return c;
  }
  void main() {
    float c = cos(uRot), s = sin(uRot);
    vec3 n = vec3(c * vN.x + s * vN.z, vN.y, -s * vN.x + c * vN.z);
    float v = 0.0, a = 0.55, f = uScale;
    for (int i = 0; i < 6; i++) { v += a * snoise(n * f); f *= 2.03; a *= 0.52; }
    float x = 0.5 + 0.45 * v * uAmp;
    vec3 col = ramp(x);
    float rim = pow(1.0 - max(dot(normalize(vN), vView), 0.0), 2.5);
    col *= 0.85 + 0.15 * (1.0 - rim);
    col += vec3(0.9, 0.7, 0.5) * rim * 0.12;
    gl_FragColor = vec4(col * uOp * 0.5, uOp);
  }
`;

export class BigBangScene {
  constructor(data, preset) {
    this.data = data;
    this.preset = preset;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x000000);
    this._buildParticles();
    this._buildGlows();
    this._buildNucleus();
    this._buildCMB();
  }

  _buildWebTargets(rng) {
    const W = this.data.web;
    const R = this.data.scene.base_radius * W.radius;
    const nodes = [W.spark_node.map((c) => c * R)];
    while (nodes.length < W.nodes) nodes.push(inSphere(rng).map((c) => c * R));
    const links = [];
    for (let i = 0; i < nodes.length; i++) {
      const d = nodes
        .map((n, j) => [j, Math.hypot(n[0] - nodes[i][0], n[1] - nodes[i][1], n[2] - nodes[i][2])])
        .filter(([j]) => j !== i)
        .sort((a, b) => a[1] - b[1]);
      for (let k = 0; k < W.links_per_node; k++) links.push([i, d[k][0]]);
    }
    return { nodes, links, R };
  }

  _buildParticles() {
    const S = this.data.scene;
    const W = this.data.web;
    const G = S.group_size;
    const N = Math.floor(this.preset.particles / G) * G;
    const rng = mulberry32(S.seed);
    const wrng = mulberry32(W.seed);
    const web = this._buildWebTargets(wrng);
    this.web = web;
    const aDir = new Float32Array(N * 3), aOff = new Float32Array(N * 3);
    const aSeed = new Float32Array(N * 4), aWeb = new Float32Array(N * 3);
    for (let g = 0; g < N / G; g++) {
      const d = inSphere(rng);
      for (let m = 0; m < G; m++) {
        const i = g * G + m;
        aDir.set(d, i * 3);
        aOff.set([gauss(rng), gauss(rng), gauss(rng)], i * 3);
        aSeed.set([rng(), rng(), rng(), rng()], i * 4);
        // destinazione nella ragnatela cosmica
        const u = wrng();
        let p;
        if (u < W.frac_filament) {
          const [a, b] = web.links[Math.floor(wrng() * web.links.length)];
          const t = wrng();
          const A = web.nodes[a], B = web.nodes[b];
          const s = W.filament_sigma * web.R;
          p = [A[0] + (B[0] - A[0]) * t + gauss(wrng) * s,
               A[1] + (B[1] - A[1]) * t + gauss(wrng) * s,
               A[2] + (B[2] - A[2]) * t + gauss(wrng) * s];
        } else if (u < W.frac_filament + W.frac_node) {
          const n = web.nodes[Math.floor(wrng() * web.nodes.length)];
          const s = W.node_sigma * web.R;
          p = [n[0] + gauss(wrng) * s, n[1] + gauss(wrng) * s, n[2] + gauss(wrng) * s];
        } else {
          p = inSphere(wrng).map((c) => c * web.R);
        }
        aWeb.set(p, i * 3);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    geo.setAttribute('aDir', new THREE.BufferAttribute(aDir, 3));
    geo.setAttribute('aOff', new THREE.BufferAttribute(aOff, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(aSeed, 4));
    geo.setAttribute('aWeb', new THREE.BufferAttribute(aWeb, 3));
    const pal = paletteUniforms(this.data.palettes.temp);
    this.pMat = new THREE.ShaderMaterial({
      vertexShader: PARTICLE_VERT, fragmentShader: PARTICLE_FRAG,
      uniforms: {
        uR: { value: 0 }, uCluster: { value: 0 }, uSpread: { value: S.cluster_spread },
        uJitter: { value: 0 }, uPhase: { value: 0 }, uAnnih: { value: 0 }, uWeb: { value: 0 },
        uSize: { value: 2 }, uPR: { value: 1 }, uScaleRef: { value: S.point_scale_ref },
        uTemp: { value: 1 }, uBright: { value: 0 }, uAFlash: { value: 0 },
        uPal: { value: pal.cols }, uPalPos: { value: pal.pos },
      },
      transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
    });
    this.brightNorm = Math.pow(S.brightness_ref_particles / N, S.brightness_exponent);
    this.points = new THREE.Points(geo, this.pMat);
    this.points.frustumCulled = false;
    this.scene.add(this.points);
  }

  _glow(color) {
    const m = new THREE.ShaderMaterial({
      vertexShader: GLOW_VERT, fragmentShader: GLOW_FRAG,
      uniforms: { uI: { value: 0 }, uCol: { value: new THREE.Color(color) }, uTime: { value: 0 } },
      transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m);
    mesh.frustumCulled = false;
    this.scene.add(mesh);
    return mesh;
  }

  _buildGlows() {
    this.core = this._glow('#fff4e0');
    this.spark = this._glow('#cfe0ff');
    this.spark.position.fromArray(this.web.nodes[0]);
  }

  _buildNucleus() {
    const S = this.data.scene;
    const seg = this.preset.nucleus_segments;
    const geo = new THREE.SphereGeometry(0.5, seg, Math.round(seg * 0.75));
    const mk = (col) => new THREE.MeshStandardMaterial({
      color: col, emissive: col, emissiveIntensity: 0.35, roughness: 0.35, metalness: 0.0, transparent: true,
    });
    this.nucleus = new THREE.Group();
    this.nucleus.position.fromArray(S.nucleus_pos);
    this.nucleus.scale.setScalar(S.nucleus_scale);
    const P = mk('#ff6a55'), Nn = mk('#a9c4e8');
    this.nucleons = [
      new THREE.Mesh(geo, P), new THREE.Mesh(geo, Nn),
      new THREE.Mesh(geo, P), new THREE.Mesh(geo, Nn),
    ];
    this.nucleons.forEach((m) => this.nucleus.add(m));
    this.nucleusMats = [P, Nn];
    // posizioni: libere -> deuterio (coppie) -> elio-4 (tetraedro)
    const k = 0.36;
    this.nPos = {
      free: [[-6, 2.2, -1], [-3.8, -2.4, 1], [6, -2, 1], [3.6, 2.6, -1]],
      deut: [[-2.4, 0.42, 0], [-2.4, -0.42, 0], [2.4, -0.42, 0], [2.4, 0.42, 0]],
      he: [[k, k, k], [-k, -k, k], [-k, k, -k], [k, -k, -k]],
    };
    this.nFlash = this._glow('#ffffff');
    this.nucleus.add(this.nFlash);
    this.scene.remove(this.nFlash);
    this.nucleus.add(this.nFlash);
    this.scene.add(this.nucleus);
    this.scene.add(new THREE.AmbientLight(0xffffff, 0.5));
    const dl = new THREE.DirectionalLight(0xfff0dd, 2.2);
    dl.position.set(3, 5, 8);
    this.scene.add(dl);
  }

  _buildCMB() {
    const S = this.data.scene;
    const pal = paletteUniforms(this.data.palettes.cmb);
    this.cmbMat = new THREE.ShaderMaterial({
      vertexShader: CMB_VERT, fragmentShader: CMB_FRAG,
      uniforms: {
        uOp: { value: 0 }, uAmp: { value: 1 }, uScale: { value: S.cmb_noise_scale }, uRot: { value: 0 },
        uPal: { value: pal.cols }, uPalPos: { value: pal.pos },
      },
      transparent: true, depthWrite: false,
    });
    this.cmb = new THREE.Mesh(new THREE.SphereGeometry(S.cmb_radius, 128, 96), this.cmbMat);
    this.scene.add(this.cmb);
  }

  gradeFog(s) { return samplePalette(this.data.palettes.temp, s.temp).multiplyScalar(0.9); }

  update(s, t, camera, pixelRatio, bufferHeight) {
    const S = this.data.scene;
    const u = this.pMat.uniforms;
    u.uR.value = s.expand * S.base_radius;
    u.uCluster.value = s.cluster;
    u.uJitter.value = s.jitter;
    u.uPhase.value = s.jitter_phase;
    u.uAnnih.value = s.annih;
    u.uAFlash.value = s.annih_flash;
    u.uWeb.value = s.web;
    u.uSize.value = s.p_size;
    u.uPR.value = bufferHeight / S.point_ref_height;
    u.uTemp.value = s.temp;
    u.uBright.value = s.p_bright * this.brightNorm;
    this.points.visible = s.p_bright > 0.001;

    // singolarità e prima stella (billboard)
    const bill = (mesh, inten, size) => {
      mesh.visible = inten > 0.001;
      mesh.material.uniforms.uI.value = inten;
      mesh.material.uniforms.uTime.value = t;
      mesh.scale.setScalar(size);
      mesh.quaternion.copy(camera.quaternion);
    };
    bill(this.core, s.core, s.core_size);
    bill(this.spark, s.spark, s.spark_size);

    // nucleo di elio
    this.nucleus.visible = s.nucleus > 0.001;
    if (this.nucleus.visible) {
      const a = s.nucleus_asm;
      const st1 = Math.min(1, a / 0.5), st2 = Math.max(0, (a - 0.5) / 0.5);
      const sm = (x) => x * x * (3 - 2 * x);
      this.nucleons.forEach((m, i) => {
        const f = this.nPos.free[i], d = this.nPos.deut[i], h = this.nPos.he[i];
        const e1 = sm(st1), e2 = sm(st2);
        const p = [0, 1, 2].map((c) => (f[c] + (d[c] - f[c]) * e1) * (1 - e2) + h[c] * e2);
        // agitazione termica che si smorza nel legame
        const j = (1 - e1 * 0.7 - e2 * 0.3) * 0.18;
        m.position.set(p[0] + Math.sin(t * 9 + i) * j, p[1] + Math.cos(t * 8 + i * 2) * j, p[2] + Math.sin(t * 7 + i * 3) * j);
      });
      this.nucleus.rotation.set(t * 0.15, t * 0.22, 0);
      this.nucleusMats.forEach((m) => (m.opacity = s.nucleus));
      // lampo gamma al formarsi di deuterio (a=0.5) e di elio (a=1)
      const fl = Math.max(Math.exp(-Math.pow((a - 0.5) / 0.03, 2)), Math.exp(-Math.pow((a - 0.985) / 0.03, 2)));
      this.nFlash.visible = fl > 0.01;
      this.nFlash.material.uniforms.uI.value = fl * 0.9 * s.nucleus;
      this.nFlash.material.uniforms.uTime.value = t;
      this.nFlash.scale.setScalar(4);
      this.nFlash.position.set(0, 0, 0);
      const inv = this.nucleus.quaternion.clone().invert();
      this.nFlash.quaternion.copy(inv.multiply(camera.quaternion));
    }

    // radiazione cosmica di fondo
    this.cmb.visible = s.cmb > 0.001;
    this.cmbMat.uniforms.uOp.value = s.cmb;
    this.cmbMat.uniforms.uAmp.value = s.cmb_amp;
    this.cmbMat.uniforms.uRot.value = t * S.cmb_rotation_speed;
  }
}
