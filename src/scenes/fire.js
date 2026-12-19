// Capitolo 3 — Il pianeta di fuoco: oceano di magma, impatto di Theia, disco di detriti, Luna,
// vista dal suolo (lava, pioggia, fulmini, mare), oceani e bombardamento.
import * as THREE from 'three';
import { mulberry32, gauss, inSphere } from '../rng.js';
import { makeGlow, setGlow, valueNoise3 } from '../fx.js';
import { Planet } from '../planet.js';
import { NOISE3D } from '../glsl.js';

const V3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);

// ------------------------------------------------------------ detriti dell'impatto
const DEB_VERT = /* glsl */ `
  attribute vec3 aV; attribute vec3 aOrb; attribute vec3 aOff; attribute vec4 aSeed;
  uniform vec3 uC, uMoon; uniform float uDeb, uForm, uRingT, uAcc, uMoonS, uSpeed, uSize, uPR, uBright;
  varying vec3 vCol; varying float vA;
  void main() {
    float tau = uDeb * (0.55 + 0.45 * aSeed.x);
    vec3 plume = uC + aV * tau * uSpeed;
    float th = aOrb.y + uRingT * aOrb.z * 5.0;
    vec3 disk = vec3(aOrb.x * cos(th), aOff.y * 6.0, aOrb.x * sin(th));
    float f = smoothstep(aSeed.y * 0.5, aSeed.y * 0.5 + 0.5, uForm);
    vec3 pos = mix(plume, disk, f);
    float g = smoothstep(aSeed.w * 0.7, aSeed.w * 0.7 + 0.3, uAcc);
    pos = mix(pos, uMoon + aOff * max(uMoonS, 4.0) * 0.9, g);
    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = clamp(uSize * uPR * clamp(60.0 / max(-mv.z, 0.01), 0.25, 6.0), 0.0, 30.0 * uPR);
    float heat = 1.0 - clamp(uDeb * 0.6 + uForm * 0.3, 0.0, 0.85);
    vCol = mix(vec3(0.75, 0.32, 0.14), vec3(1.0, 0.78, 0.45), heat * (0.6 + 0.4 * aSeed.z));
    vA = uBright * (0.5 + 0.5 * aSeed.z) * (1.0 - 0.92 * g) * smoothstep(0.0, 0.03, uDeb + uForm);
  }
`;
const DEB_FRAG = /* glsl */ `
  varying vec3 vCol; varying float vA;
  void main() { vec2 d = gl_PointCoord - 0.5; float r2 = dot(d, d) * 4.0; if (r2 > 1.0) discard;
    gl_FragColor = vec4(min(vCol * exp(-r2 * 3.5) * vA, vec3(1.6)), 1.0); }
`;

// ------------------------------------------------------------ vista dal suolo
const TERR_VERT = /* glsl */ `
  varying vec3 vW;
  void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }
`;
const TERR_FRAG = /* glsl */ `
  ${NOISE3D}
  uniform vec3 uSunDir, uSunCol, uHemiSky, uHemiGr, uFogCol; uniform float uSunI, uHemiI, uLava, uFog, uTime, uWet, uFlash;
  varying vec3 vW;
  void main() {
    vec3 n = normalize(cross(dFdx(vW), dFdy(vW)));
    if (n.y < 0.0) n = -n;
    float rock = snoise(vW * 0.02) * 0.5 + snoise(vW * 0.08) * 0.3;
    vec3 base = mix(vec3(0.07, 0.06, 0.055), vec3(0.16, 0.13, 0.11), clamp(rock * 0.6 + 0.5, 0.0, 1.0));
    base *= 1.0 - uWet * 0.45;
    float crack = 1.0 - smoothstep(0.0, 0.05, abs(snoise(vec3(vW.xz * 0.012, 3.0))));
    float crack2 = 1.0 - smoothstep(0.0, 0.035, abs(snoise(vec3(vW.xz * 0.045, 7.0))));
    float lake = smoothstep(-12.0, -26.0, vW.y);
    float pulse = 0.8 + 0.2 * sin(uTime * 1.3 + vW.x * 0.02);
    vec3 lava = mix(vec3(1.0, 0.32, 0.06), vec3(1.0, 0.75, 0.35), crack2) * pulse;
    float glow = clamp(crack * 0.9 + crack2 * 0.5 + lake, 0.0, 1.0) * uLava;
    float nd = max(dot(n, uSunDir), 0.0);
    vec3 hemi = mix(uHemiGr, uHemiSky, n.y * 0.5 + 0.5) * uHemiI;
    vec3 col = base * (uSunCol * nd * uSunI + hemi + uFlash * 0.8) + lava * glow * 1.3;
    float d = length(vW - cameraPosition);
    float fog = 1.0 - exp(-pow(uFog * d, 2.0));
    gl_FragColor = vec4(mix(col, uFogCol, fog), 1.0);
  }
`;
const WATER_FRAG = /* glsl */ `
  ${NOISE3D}
  uniform vec3 uWater, uSky, uSunDir, uSunCol, uFogCol; uniform float uFog, uTime, uRain, uSunI, uFlash;
  varying vec3 vW;
  void main() {
    vec3 v = normalize(cameraPosition - vW);
    float rip = snoise(vec3(vW.xz * 0.05, uTime * 0.6)) * 0.5 + snoise(vec3(vW.xz * 0.4, uTime * 3.0)) * 0.5 * uRain;
    vec3 n = normalize(vec3(rip * 0.18, 1.0, rip * 0.13));
    float fr = pow(1.0 - max(dot(n, v), 0.0), 4.0);
    vec3 col = mix(uWater, uSky, 0.25 + fr * 0.6);
    vec3 h = normalize(uSunDir + v);
    col += uSunCol * pow(max(dot(n, h), 0.0), 120.0) * uSunI * 1.5 + uFlash * 0.4;
    float d = length(vW - cameraPosition);
    float fog = 1.0 - exp(-pow(uFog * d, 2.0));
    gl_FragColor = vec4(mix(col, uFogCol, fog), 1.0);
  }
`;
const SKY_VERT = /* glsl */ `
  varying vec3 vD;
  void main() { vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }
`;
const SKY_FRAG = /* glsl */ `
  ${NOISE3D}
  uniform vec3 uTop, uHor, uSunDir, uSunCol, uFogCol; uniform float uStorm, uTime, uFlash, uSunI;
  varying vec3 vD;
  void main() {
    vec3 d = normalize(vD);
    float y = clamp(d.y, -0.2, 1.0);
    vec3 col = mix(uHor, uTop, pow(max(y, 0.0), 0.55));
    float sd = max(dot(d, uSunDir), 0.0);
    col += uSunCol * (pow(sd, 400.0) * 3.0 + pow(sd, 12.0) * 0.25) * uSunI;
    float cl = snoise(vec3(d.xz / max(d.y + 0.15, 0.05) * 0.8, uTime * 0.02)) * 0.5 + 0.5;
    col = mix(col, uFogCol * (0.5 + 0.6 * cl), uStorm * smoothstep(-0.05, 0.25, d.y));
    col += vec3(0.75, 0.8, 1.0) * uFlash * (0.4 + 0.6 * cl);
    col = mix(uFogCol, col, smoothstep(-0.12, 0.06, d.y));
    gl_FragColor = vec4(col, 1.0);
  }
`;
const RAIN_VERT = /* glsl */ `
  attribute float aEnd; attribute vec4 aSeed;
  uniform vec3 uBox, uCam; uniform float uTime, uSpeed, uLen;
  varying float vA;
  void main() {
    vec3 p = vec3(aSeed.x - 0.5, aSeed.y, aSeed.z - 0.5) * uBox;
    p.y = mod(p.y - uTime * uSpeed * (0.8 + 0.4 * aSeed.w), uBox.y);
    p += vec3(uCam.x, uCam.y - uBox.y * 0.45, uCam.z);
    p += vec3(0.25, -1.0, 0.0) * uLen * aEnd;
    vA = 0.35 + 0.65 * aEnd;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;
const RAIN_FRAG = /* glsl */ `
  uniform float uRain; uniform vec3 uCol; varying float vA;
  void main() { gl_FragColor = vec4(uCol, vA * uRain * 0.35); }
`;

export class FireScene {
  constructor(data, preset, cfg) {
    this.d = data; this.cfg = cfg; this.preset = preset;
    this.k = preset.particle_scale;
    this.rng = mulberry32(cfg.seed);
    this.space = new THREE.Scene(); this.space.background = new THREE.Color(0x000000);
    this.ground = new THREE.Scene(); this.ground.background = new THREE.Color(0x000000);
    this.view = 0;
    this._buildSpace();
    this._buildGround();
  }
  get scene() { return this.view > 0.5 ? this.ground : this.space; }

  // -------------------------------------------------------------- spazio
  _buildSpace() {
    const c = this.cfg, r = this.rng, seg = this.preset.nucleus_segments * 2;
    this.sunDir = V3(c.sun_dir);
    // stelle di sfondo
    const ns = Math.round(5000 * this.k + 1500), sp = new Float32Array(ns * 3);
    for (let i = 0; i < ns; i++) { const d = inSphere(r); const l = Math.hypot(...d) || 1; sp.set(d.map((v) => (v / l) * 3500), i * 3); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    this.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xbfbfbf, size: 1.0, sizeAttenuation: false, transparent: true, opacity: 0.7, depthWrite: false }));
    this.space.add(this.stars);
    this.sunGlow = makeGlow('#fff0d0'); this.sunGlow.material.depthTest = true; this.sunGlow.renderOrder = 0;
    this.sunGlow.position.copy(this.sunDir.clone().multiplyScalar(3200));
    this.space.add(this.sunGlow);

    const pc = c.planet_colors;
    this.earth = new Planet(pc, 1.7, seg);
    this.earth.group.scale.setScalar(c.earth_r);
    this.space.add(this.earth.group);
    this.theia = new Planet({ ...pc, crust: '#3a302a', crust_b: '#6a5a4e' }, 5.3, seg);
    this.theia.group.scale.setScalar(c.theia_r);
    this.space.add(this.theia.group);
    this.moon = new Planet({ ...pc, crust: '#56514a', crust_b: '#8e887e', atmo: '#000000', atmo_late: '#000000' }, 9.1, seg);
    this.space.add(this.moon.group);

    this.cGlow = makeGlow('#ffd9a0');
    this.cGlow.position.fromArray(c.contact_point);
    this.space.add(this.cGlow);

    // detriti
    const D = c.debris, n = Math.max(800, Math.round(D.count * this.k));
    const C = V3(c.contact_point), nrm = C.clone().normalize();
    const aV = new Float32Array(n * 3), aOrb = new Float32Array(n * 3), aOff = new Float32Array(n * 3), aSeed = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const v = new THREE.Vector3(gauss(r), gauss(r), gauss(r)).multiplyScalar(0.55).add(nrm).normalize();
      aV.set([v.x, v.y, v.z], i * 3);
      const rr = D.r_min + Math.pow(r(), 0.8) * (D.r_max - D.r_min);
      aOrb.set([rr, r() * Math.PI * 2, Math.pow(rr / 200, -1.5)], i * 3);
      aOff.set([gauss(r), gauss(r) * 0.5, gauss(r)], i * 3);
      aSeed.set([r(), r(), r(), r()], i * 4);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('aV', new THREE.BufferAttribute(aV, 3)); g.setAttribute('aOrb', new THREE.BufferAttribute(aOrb, 3));
    g.setAttribute('aOff', new THREE.BufferAttribute(aOff, 3)); g.setAttribute('aSeed', new THREE.BufferAttribute(aSeed, 4));
    this.debU = {
      uC: { value: C }, uMoon: { value: new THREE.Vector3() }, uDeb: { value: 0 }, uForm: { value: 0 }, uRingT: { value: 0 },
      uAcc: { value: 0 }, uMoonS: { value: 0 }, uSpeed: { value: D.speed }, uSize: { value: 2.2 }, uPR: { value: 1 }, uBright: { value: 0 },
    };
    this.debris = new THREE.Points(g, new THREE.ShaderMaterial({ vertexShader: DEB_VERT, fragmentShader: DEB_FRAG, uniforms: this.debU,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.debris.frustumCulled = false;
    this.debNorm = Math.pow(c.brightness_ref_particles / n, c.brightness_exponent);
    this.space.add(this.debris);
  }

  // -------------------------------------------------------------- suolo
  _buildGround() {
    const G = this.cfg.ground, nz = valueNoise3(this.cfg.seed + 7);
    const segs = Math.round(G.segments * Math.min(1.5, Math.max(0.6, this.k)));
    const geo = new THREE.PlaneGeometry(G.size, G.size, segs, segs);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      let h = nz(x * 0.0016, 0.5, z * 0.0016, 5) * G.relief * 1.6;
      h += Math.abs(nz(x * 0.006, 2.1, z * 0.006, 3)) * G.relief * 0.35;
      const near = Math.hypot(x, z - 60);
      h = h * Math.min(1, 0.35 + near / 500) - 8; // terreno più basso vicino alla camera
      pos.setY(i, h);
    }
    geo.computeVertexNormals();
    this.terrU = {
      uSunDir: { value: V3(G.sun_dir) }, uSunCol: { value: new THREE.Color() }, uHemiSky: { value: new THREE.Color() }, uHemiGr: { value: new THREE.Color() },
      uFogCol: { value: new THREE.Color() }, uSunI: { value: 1 }, uHemiI: { value: 1 }, uLava: { value: 1 }, uFog: { value: 0.001 },
      uTime: { value: 0 }, uWet: { value: 0 }, uFlash: { value: 0 },
    };
    this.terrain = new THREE.Mesh(geo, new THREE.ShaderMaterial({ vertexShader: TERR_VERT, fragmentShader: TERR_FRAG, uniforms: this.terrU }));
    this.ground.add(this.terrain);
    this.waterU = {
      uWater: { value: new THREE.Color() }, uSky: { value: new THREE.Color() }, uSunDir: this.terrU.uSunDir, uSunCol: this.terrU.uSunCol,
      uFogCol: this.terrU.uFogCol, uFog: this.terrU.uFog, uTime: this.terrU.uTime, uRain: { value: 0 }, uSunI: this.terrU.uSunI, uFlash: this.terrU.uFlash,
    };
    const wgeo = new THREE.PlaneGeometry(G.size, G.size, 1, 1); wgeo.rotateX(-Math.PI / 2);
    this.water = new THREE.Mesh(wgeo, new THREE.ShaderMaterial({ vertexShader: TERR_VERT, fragmentShader: WATER_FRAG, uniforms: this.waterU }));
    this.ground.add(this.water);
    this.skyU = {
      uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uSunDir: this.terrU.uSunDir, uSunCol: this.terrU.uSunCol,
      uFogCol: this.terrU.uFogCol, uStorm: { value: 0 }, uTime: this.terrU.uTime, uFlash: this.terrU.uFlash, uSunI: this.terrU.uSunI,
    };
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(4000, 48, 24), new THREE.ShaderMaterial({
      vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, uniforms: this.skyU, side: THREE.BackSide, depthWrite: false }));
    this.sky.renderOrder = -100;
    this.ground.add(this.sky);
    // Luna in cielo
    this.skyMoon = new Planet({ ...this.cfg.planet_colors, crust: '#4a4440', crust_b: '#7a7268', atmo: '#000000', atmo_late: '#000000' }, 9.1, 64);
    this.skyMoon.group.position.copy(V3(G.moon_dir).multiplyScalar(G.moon_dist));
    this.ground.add(this.skyMoon.group);
    // meteore
    const r = this.rng;
    this.meteors = Array.from({ length: 6 }, (_, i) => {
      const m = makeGlow('#ffd2a0'); this.ground.add(m);
      return { m, a: V3([r() * 2 - 1, 0.5 + r() * 0.4, -1]).normalize(), b: V3([r() * 2 - 1, 0.05 + r() * 0.1, -1]).normalize(), off: r(), per: 2.5 + r() * 3 };
    });
    // pioggia
    const R = this.cfg.rain, nr = Math.max(1500, Math.round(R.count * this.k));
    const rp = new Float32Array(nr * 6), re = new Float32Array(nr * 2), rs = new Float32Array(nr * 8);
    for (let i = 0; i < nr; i++) {
      const sd = [r(), r(), r(), r()];
      for (let e = 0; e < 2; e++) { re[i * 2 + e] = e; rs.set(sd, (i * 2 + e) * 4); }
    }
    const rg = new THREE.BufferGeometry();
    rg.setAttribute('position', new THREE.BufferAttribute(rp, 3));
    rg.setAttribute('aEnd', new THREE.BufferAttribute(re, 1));
    rg.setAttribute('aSeed', new THREE.BufferAttribute(rs, 4));
    this.rainU = { uBox: { value: V3(R.box) }, uCam: { value: new THREE.Vector3() }, uTime: { value: 0 }, uSpeed: { value: R.speed },
      uLen: { value: R.len }, uRain: { value: 0 }, uCol: { value: new THREE.Color('#b8c4cc') } };
    this.rain = new THREE.LineSegments(rg, new THREE.ShaderMaterial({ vertexShader: RAIN_VERT, fragmentShader: RAIN_FRAG, uniforms: this.rainU,
      transparent: true, depthWrite: false }));
    this.rain.frustumCulled = false;
    this.ground.add(this.rain);
  }

  _mood(m) {
    const M = this.cfg.moods, i = Math.min(M.length - 2, Math.max(0, Math.floor(m))), f = Math.min(1, Math.max(0, m - i));
    const a = M[i], b = M[i + 1];
    const c = (k) => new THREE.Color(a[k]).lerp(new THREE.Color(b[k]), f);
    const n = (k) => a[k] + (b[k] - a[k]) * f;
    return { top: c('sky_top'), hor: c('sky_hor'), sun: c('sun'), sunI: n('sun_i'), hs: c('hemi_sky'), hg: c('hemi_gr'), hi: n('hemi_i'), fog: c('fog'), water: c('water') };
  }

  gradeFog() { return new THREE.Color(0x3a2418); }

  update(s, t, camera, pixelRatio, bufferHeight) {
    this.view = s.view;
    const c = this.cfg, pr = bufferHeight / c.point_ref_height;
    if (this.view <= 0.5) {
      const sun = this.sunDir;
      setGlow(this.sunGlow, camera, 1.0, 260, t);
      this.earth.group.rotation.y = t * 0.015;
      this.earth.set({ sun, magma: s.e_magma, crust: s.e_crust, ocean: s.e_ocean, impacts: s.e_impacts, time: t, vis: s.e_vis,
        steam: s.e_steam, atmo: 0.3 + 0.25 * s.e_ocean, atmoMix: s.e_ocean });
      // Theia lungo la sua rotta
      const tp = V3(c.theia_start).lerp(V3(c.theia_contact), s.theia_p);
      this.theia.group.position.copy(tp);
      this.theia.group.rotation.y = t * 0.05;
      this.theia.set({ sun, magma: 0.35, crust: 0.85, ocean: 0, impacts: 0, time: t, vis: s.theia, steam: 0, atmo: 0.25 * s.theia, atmoMix: 0 });
      setGlow(this.cGlow, camera, s.c_flash, 240, t);
      // Luna
      const mp = new THREE.Vector3(s.moon_r * Math.cos(s.moon_ang), 0, s.moon_r * Math.sin(s.moon_ang));
      this.moon.group.position.copy(mp);
      this.moon.group.scale.setScalar(Math.max(0.01, s.moon_size));
      this.moon.group.rotation.y = t * 0.02;
      this.moon.set({ sun, magma: 1 - 0.97 * s.moon_crust, crust: 0.35 + 0.65 * s.moon_crust, ocean: 0, impacts: s.e_impacts * 0.7,
        time: t + 11, vis: s.moon, steam: 0, atmo: 0, atmoMix: 0 });
      // detriti
      const u = this.debU;
      u.uDeb.value = s.debris; u.uForm.value = s.ring_form; u.uRingT.value = s.ring_t; u.uAcc.value = s.accrete;
      u.uMoon.value.copy(mp); u.uMoonS.value = s.moon_size; u.uPR.value = pr;
      u.uBright.value = Math.max(s.debris > 0.001 ? 0.8 : 0, s.ring_form * 0.8) * (1 - s.accrete * 0.7) * this.debNorm * (s.debris > 0.001 || s.ring_form > 0.001 ? 1 : 0);
      this.debris.visible = u.uBright.value > 0.001;
    } else {
      const M = this._mood(s.mood);
      const T = this.terrU;
      T.uSunCol.value.copy(M.sun); T.uSunI.value = M.sunI; T.uHemiSky.value.copy(M.hs); T.uHemiGr.value.copy(M.hg); T.uHemiI.value = M.hi;
      T.uFogCol.value.copy(M.fog); T.uFog.value = s.g_fog; T.uLava.value = s.g_lava; T.uTime.value = t; T.uWet.value = s.g_rain;
      // fulmini: lampo globale e cielo
      T.uFlash.value = s.g_lightning;
      s.flash = Math.max(s.flash, s.g_lightning * 0.35);
      this.skyU.uTop.value.copy(M.top); this.skyU.uHor.value.copy(M.hor); this.skyU.uStorm.value = Math.min(1, s.mood) * Math.max(0, 2 - s.mood);
      this.waterU.uWater.value.copy(M.water); this.waterU.uSky.value.copy(M.hor); this.waterU.uRain.value = s.g_rain;
      const G = c.ground;
      this.water.position.y = G.sea_min + (s.g_sea + 1) * (G.sea_max - G.sea_min);
      this.water.visible = s.g_sea > -0.99;
      // Luna nel cielo
      this.skyMoon.group.scale.setScalar(Math.max(0.01, s.moon_sky * 330));
      this.skyMoon.group.rotation.y = t * 0.01;
      this.skyMoon.set({ sun: V3(G.sun_dir), magma: 0.45, crust: 0.8, ocean: 0, impacts: 0, time: t, vis: s.moon_sky, steam: 0, atmo: 0, atmoMix: 0 });
      // meteore
      this.meteors.forEach((me) => {
        const ph = ((t / me.per) + me.off) % 1;
        const on = s.g_meteor > 0.01 && ph < 0.35;
        const p = me.a.clone().lerp(me.b, ph / 0.35).normalize().multiplyScalar(3000).add(camera.position);
        me.m.position.copy(p);
        setGlow(me.m, camera, on ? s.g_meteor * (1 - ph / 0.35) * 1.2 : 0, 70, t);
      });
      // pioggia
      this.rain.visible = s.g_rain > 0.01;
      this.rainU.uRain.value = s.g_rain; this.rainU.uTime.value = t; this.rainU.uCam.value.copy(camera.position);
    }
  }
}
