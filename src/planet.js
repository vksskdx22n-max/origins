// Pianeta procedurale riutilizzabile: oceano di magma, crosta, oceani, nubi di vapore, atmosfera, impatti.
import * as THREE from 'three';
import { NOISE3D } from './glsl.js';

const VERT = /* glsl */ `
  varying vec3 vN; varying vec3 vP; varying vec3 vView;
  void main() {
    vP = position;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vN = normalize(mat3(modelMatrix) * normal);
    vView = normalize(cameraPosition - wp.xyz);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SURF = /* glsl */ `
  ${NOISE3D}
  uniform vec3 uSun; uniform float uMagma, uCrust, uOcean, uImpacts, uTime, uVis, uSeed, uImpRate, uIce, uRust, uPangea, uVolc, uRift;
  uniform vec3 uPCenter, uVCenter, uRiftN;
  uniform vec3 cCrust, cCrustB, cLavaA, cLavaB, cOcean, cShallow;
  varying vec3 vN; varying vec3 vP; varying vec3 vView;
  float fbm(vec3 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * snoise(p); p *= 2.02; a *= 0.5; } return v; }
  float hash(float n) { return fract(sin(n) * 43758.5453); }
  void main() {
    vec3 p = normalize(vP);
    float h = fbm(p * 2.0 + uSeed);
    // supercontinente unico (Pangea): massa di terra attorno a un centro
    float pg = (dot(p, normalize(uPCenter)) - 0.42) * 1.1 + fbm(p * 3.0 + 7.0) * 0.28;
    // spaccatura della Pangea: un canale che si allarga lungo un piano (nasce un oceano)
    float rd = abs(dot(p, normalize(uRiftN)) + fbm(p * 5.0 + 3.0) * 0.05);
    pg -= uRift * (1.0 - smoothstep(0.0, 0.02 + 0.14 * uRift, rd)) * 1.4;
    h = mix(h, pg + 0.28, uPangea);
    float cells = snoise(p * 4.5 + vec3(0.0, uTime * 0.04, uSeed));
    float crackW = mix(0.6, 0.06, uCrust);
    float cracks = 1.0 - smoothstep(0.0, crackW, abs(snoise(p * 6.5 + uSeed * 2.0)));
    vec3 lava = mix(cLavaA, cLavaB, clamp(cells * 0.6 + 0.5, 0.0, 1.0));
    vec3 crust = mix(cCrust, cCrustB, clamp(h * 1.4 + 0.5, 0.0, 1.0));
    crust = mix(crust, vec3(0.55, 0.22, 0.12) * (0.7 + 0.5 * h), uRust * 0.7);
    float molten = mix(1.0, cracks, uCrust);
    vec3 emis = lava * molten * uMagma * 0.85;
    vec3 albedo = mix(lava * 0.25, crust, uCrust);
    float sea = mix(-1.2, 0.28, uOcean);
    float water = smoothstep(sea + 0.015, sea - 0.015, h) * step(0.001, uOcean);
    albedo = mix(albedo, mix(cShallow, cOcean, clamp((sea - h) * 5.0, 0.0, 1.0)), water);
    emis *= 1.0 - water;
    float ice = smoothstep(0.0, 0.08, abs(p.y) + snoise(p * 5.0) * 0.12 - (1.0 - uIce * 1.12)) * step(0.001, uIce);
    albedo = mix(albedo, mix(vec3(0.26, 0.3, 0.36), vec3(0.46, 0.5, 0.54), clamp(snoise(p * 9.0) * 0.5 + 0.5 + h * 0.4, 0.0, 1.0)), ice);
    water *= 1.0 - ice;
    vec3 n = normalize(vN);
    float nd = max(dot(n, uSun), 0.0);
    vec3 col = albedo * (nd * 1.15 + 0.025) + emis;
    vec3 hl = normalize(uSun + normalize(vView));
    col += water * pow(max(dot(n, hl), 0.0), 70.0) * 0.9 * nd;
    // provincia vulcanica (Trappole Siberiane): colate luminose in una regione
    float vd = acos(clamp(dot(p, normalize(uVCenter)), -1.0, 1.0));
    float vcr = 1.0 - smoothstep(0.0, 0.12, abs(snoise(p * 18.0 + uTime * 0.03)));
    float vmask = smoothstep(0.26, 0.05, vd) * vcr;
    col = mix(col, col * vec3(0.35, 0.3, 0.28), smoothstep(0.3, 0.1, vd) * uVolc);
    col += vec3(1.0, 0.36, 0.08) * vmask * uVolc * 1.3;
    for (int k = 0; k < 8; k++) {
      float fk = float(k);
      float tt = uTime * uImpRate + fk * 0.137;
      float id = floor(tt), age = fract(tt);
      vec3 c = normalize(vec3(hash(id * 3.1 + fk * 13.7) - 0.5, hash(id * 1.7 + fk * 5.3) - 0.5, hash(id * 2.3 + fk * 7.9) - 0.5));
      float d = acos(clamp(dot(p, c), -1.0, 1.0));
      float g = exp(-pow(d / (0.02 + 0.06 * age), 2.0)) * pow(1.0 - age, 2.0) * uImpacts;
      col += vec3(1.0, 0.62, 0.28) * g * 3.0;
    }
    gl_FragColor = vec4(col * uVis, 1.0);
  }
`;

const CLOUD = /* glsl */ `
  ${NOISE3D}
  uniform vec3 uSun, cSteam; uniform float uSteam, uTime, uVis;
  varying vec3 vN; varying vec3 vP; varying vec3 vView;
  void main() {
    vec3 p = normalize(vP);
    float n = snoise(p * 3.0 + vec3(uTime * 0.01, 0.0, 0.0)) * 0.6 + snoise(p * 7.0 - uTime * 0.015) * 0.3 + snoise(p * 15.0) * 0.1;
    float a = smoothstep(0.35 - uSteam * 0.9, 0.7, n * 0.5 + 0.5) * uSteam;
    float nd = max(dot(normalize(vN), uSun), 0.0);
    gl_FragColor = vec4(cSteam * (nd * 0.95 + 0.03) * uVis, a * uVis);
  }
`;

const ATMO = /* glsl */ `
  uniform vec3 uSun, cA, cB; uniform float uMix, uI;
  varying vec3 vN; varying vec3 vP; varying vec3 vView;
  void main() {
    vec3 n = normalize(vN);
    float f = pow(1.0 - max(dot(n, normalize(vView)), 0.0), 3.0);
    float day = clamp(dot(n, uSun) * 0.8 + 0.4, 0.0, 1.0);
    gl_FragColor = vec4(mix(cA, cB, uMix) * f * day * uI, 1.0);
  }
`;

export class Planet {
  constructor(colors, seed, segments = 96) {
    const C = (h) => new THREE.Color(h);
    this.group = new THREE.Group();
    this.surfU = {
      uSun: { value: new THREE.Vector3(1, 0, 0) }, uMagma: { value: 1 }, uCrust: { value: 0 }, uOcean: { value: 0 },
      uImpacts: { value: 0 }, uTime: { value: 0 }, uVis: { value: 1 }, uSeed: { value: seed }, uImpRate: { value: 0.35 }, uIce: { value: 0 }, uRust: { value: 0 }, uPangea: { value: 0 }, uVolc: { value: 0 }, uRift: { value: 0 }, uRiftN: { value: new THREE.Vector3(0, 0, 1) },
      uPCenter: { value: new THREE.Vector3(0.3, 0.1, 1) }, uVCenter: { value: new THREE.Vector3(0.2, 0.75, 0.6) },
      cCrust: { value: C(colors.crust) }, cCrustB: { value: C(colors.crust_b) }, cLavaA: { value: C(colors.lava_a) },
      cLavaB: { value: C(colors.lava_b) }, cOcean: { value: C(colors.ocean || '#12355e') }, cShallow: { value: C(colors.shallow || '#2a6f8a') },
    };
    const geo = new THREE.SphereGeometry(1, segments, Math.round(segments * 0.75));
    this.surf = new THREE.Mesh(geo, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: SURF, uniforms: this.surfU }));
    this.cloudU = { uSun: this.surfU.uSun, cSteam: { value: C(colors.steam || '#d9d4cc') }, uSteam: { value: 0 }, uTime: this.surfU.uTime, uVis: this.surfU.uVis };
    this.cloud = new THREE.Mesh(geo, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: CLOUD, uniforms: this.cloudU, transparent: true, depthWrite: false }));
    this.cloud.scale.setScalar(1.018);
    this.atmoU = { uSun: this.surfU.uSun, cA: { value: C(colors.atmo || '#ff9a60') }, cB: { value: C(colors.atmo_late || '#7fb0ff') }, uMix: { value: 0 }, uI: { value: 0 } };
    this.atmo = new THREE.Mesh(geo, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: ATMO, uniforms: this.atmoU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.atmo.scale.setScalar(1.06);
    this.group.add(this.surf, this.cloud, this.atmo);
  }
  set(o) {
    const u = this.surfU;
    if (o.sun) u.uSun.value.copy(o.sun).normalize();
    if (o.steamCol) this.cloudU.cSteam.value.set(o.steamCol);
    ['magma', 'crust', 'ocean', 'impacts', 'time', 'vis', 'ice', 'rust', 'pangea', 'volc', 'rift'].forEach((k) => {
      if (o[k] !== undefined) u['u' + k[0].toUpperCase() + k.slice(1)].value = o[k];
    });
    if (o.steam !== undefined) this.cloudU.uSteam.value = o.steam;
    if (o.atmo !== undefined) this.atmoU.uI.value = o.atmo;
    if (o.atmoMix !== undefined) this.atmoU.uMix.value = o.atmoMix;
    this.group.visible = (o.vis ?? u.uVis.value) > 0.001;
  }
}
