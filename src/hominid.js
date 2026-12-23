// Ominidi: pelo a ciuffi legato allo scheletro e pelle con grana procedurale.
// I ciuffi copiano pesi e ossa del vertice da cui nascono, quindi seguono ogni clip.
import * as THREE from 'three';
import { mulberry32 } from './rng.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
const vnoise = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = (t) => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), w = f(z - k), l = (a, b, t) => a + (b - a) * t;
  return l(l(l(hash(i, j, k), hash(i + 1, j, k), u), l(hash(i, j + 1, k), hash(i + 1, j + 1, k), u), v), l(l(hash(i, j, k + 1), hash(i + 1, j, k + 1), u), l(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), u), v), w); };

// rule(p, n, bone, r) -> null | { len, w, dir: Vector3, lift, tone } nello spazio della posa di riposo
export function strands(mesh, { count, seed = 7, tones, rule, segs = 3, rough = 0.6 }) {
  const g = mesh.geometry, P = g.attributes.position, N = g.attributes.normal, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight;
  const r = mulberry32(seed), names = mesh.skeleton.bones.map((b) => b.name), idx = g.index;
  const pt = (i) => V(P.getX(i), P.getY(i), P.getZ(i)), nn = (i) => V(N.getX(i), N.getY(i), N.getZ(i));
  const nt = idx.count / 3, cum = new Float64Array(nt); let tot = 0;
  for (let t = 0; t < nt; t++) { const a = pt(idx.getX(t * 3)); tot += pt(idx.getX(t * 3 + 1)).sub(a).cross(pt(idx.getX(t * 3 + 2)).sub(a)).length(); cum[t] = tot; }
  const pos = [], nor = [], col = [], si = [], sw = [], ind = [], T = tones.map((h) => new THREE.Color(h));
  for (let s = 0; s < count; s++) {
    const x = r() * tot; let lo = 0, hi = nt - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < x) lo = m + 1; else hi = m; }
    const q = [0, 1, 2].map((k) => idx.getX(lo * 3 + k)); let u = r(), v = r(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
    const b = [1 - u - v, u, v], root = V(0, 0, 0), n = V(0, 0, 0); q.forEach((i, k) => { root.addScaledVector(pt(i), b[k]); n.addScaledVector(nn(i), b[k]); }); n.normalize();
    const src = q[b.indexOf(Math.max(...b))]; let bw = -1, bone = '';
    for (let j = 0; j < 4; j++) if (SW.getComponent(src, j) > bw) { bw = SW.getComponent(src, j); bone = names[SI.getComponent(src, j)]; }
    const R = rule(root, n, bone, r); if (!R) continue;
    const d = R.dir.clone(); d.addScaledVector(n, -d.dot(n)); if (d.lengthSq() < 1e-4) continue; d.normalize();
    const j = R.jitter ?? 0.3; d.x += (r() - 0.5) * j; d.y += (r() - 0.5) * j; d.z += (r() - 0.5) * j; d.addScaledVector(n, -d.dot(n)).normalize();
    if (R.clump) { const q = root.clone().multiplyScalar(R.clump); d.x += (vnoise(q.x, q.y, q.z) - 0.5) * 0.9; d.y += (vnoise(q.x + 31, q.y, q.z) - 0.5) * 0.9; d.z += (vnoise(q.x, q.y + 57, q.z) - 0.5) * 0.9; d.addScaledVector(n, -d.dot(n)).normalize(); }
    const shade = R.clump ? (0.6 + 0.8 * vnoise(root.x * R.clump * 1.3 + 9, root.y * R.clump * 1.3, root.z * R.clump * 1.3)) * (0.75 + 0.5 * r()) : 1;
    const side = V(0, 0, 0).crossVectors(d, n).normalize(), tone = T[Math.floor(r() * T.length)].clone().multiplyScalar(shade), base = pos.length / 3, L = R.len * (0.7 + 0.6 * r());
    const put = (p, sh) => { pos.push(p.x, p.y, p.z); nor.push(n.x * 0.8 + d.x * 0.2, n.y * 0.8 + d.y * 0.2, n.z * 0.8 + d.z * 0.2); col.push(tone.r * sh, tone.g * sh, tone.b * sh); for (let k = 0; k < 4; k++) { si.push(SI.getComponent(src, k)); sw.push(SW.getComponent(src, k)); } };
    for (let k = 0; k < segs; k++) {
      const f = k / segs, c = root.clone().addScaledVector(d, L * f).addScaledVector(n, L * R.lift * Math.sin(f * 2.2) - 0.001), w = R.w * (1 - 0.6 * f);
      put(c.clone().addScaledVector(side, w), 0.55 + 0.6 * f); put(c.addScaledVector(side, -w), 0.55 + 0.6 * f);
      if (k) { const o = base + k * 2; ind.push(o - 2, o - 1, o, o - 1, o + 1, o); }
    }
    put(root.clone().addScaledVector(d, L).addScaledVector(n, L * R.lift * 0.6), 1.25);
    const o = base + segs * 2; ind.push(o - 2, o - 1, o);
  }
  const f = new THREE.BufferGeometry(), A = (n, a, k, C = THREE.Float32BufferAttribute) => f.setAttribute(n, new C(a, k));
  A('position', pos, 3); A('normal', nor, 3); A('color', col, 3); A('skinIndex', si, 4, THREE.Uint16BufferAttribute); A('skinWeight', sw, 4); f.setIndex(ind);
  const m = new THREE.SkinnedMesh(f, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough, side: THREE.DoubleSide }));
  m.position.copy(mesh.position); m.quaternion.copy(mesh.quaternion); m.scale.copy(mesh.scale); m.bind(mesh.skeleton, mesh.bindMatrix); m.frustumCulled = false;
  m.castShadow = false; m.receiveShadow = true; mesh.parent.add(m); // l'ombra la dà il corpo: il pelo costerebbe il doppio
  return m;
}

// geometria in virgola mobile (i glb ottimizzati sono quantizzati)
function floatGeo(mesh) {
  const g = mesh.geometry.clone();
  ['position', 'normal', 'skinWeight'].forEach((k) => { const a = g.attributes[k]; if (!a) return; const o = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let c = 0; c < a.itemSize; c++) o[i * a.itemSize + c] = a.getComponent(i, c); g.setAttribute(k, new THREE.BufferAttribute(o, a.itemSize)); });
  mesh.geometry = g; return mesh;
}

// ---- scimpanzé: pelo scuro ovunque tranne volto, orecchie, palmi, dita e piante
export function furChimp(root, C) {
  const ms = []; root.traverse((o) => { if (o.isSkinnedMesh) ms.push(o); });
  ms.forEach((m) => { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; });
  // unità della posa di riposo: metri = attributo * k + c
  // stesso colore di pelle su testa, muso e corpo: si tiene il dettaglio della texture, non la sua tinta rosa
  const unify = (m, ref, tint) => { m.color.set('#ffffff'); m.roughness = 0.62; m.roughnessMap = null; m.onBeforeCompile = (s) => { s.uniforms.uTint = { value: new THREE.Color(tint) }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uTint;')
    .replace('#include <map_fragment>', `#include <map_fragment>\n{ float l = dot(diffuseColor.rgb, vec3(.21,.72,.07)) / ${ref.toFixed(3)}; diffuseColor.rgb = uTint * clamp(pow(l, .75), .25, 1.7); }`); }; m.customProgramCacheKey = () => 'unify' + ref; };
  ms.filter((m) => /Eye/.test(m.material.name)).forEach((m) => { m.material = m.material.clone(); unify(m.material, C.ref_eye, C.eye); m.material.roughness = 0.18; });
  ms.filter((m) => /Mouth/.test(m.material.name)).forEach((m) => { m.material = m.material.clone(); unify(m.material, C.ref_mouth, C.mouth); });
  const skinMeshes = ms.filter((m) => /Body|Head/.test(m.material.name));
  skinMeshes.forEach((m) => {
    floatGeo(m); const inv = m.skeleton.boneInverses; const bones = m.skeleton.bones;
    const at = (re) => { const i = bones.findIndex((b) => re.test(b.name)); return V(0, 0, 0).setFromMatrixPosition(inv[i].clone().invert()).applyMatrix4(m.bindMatrix.clone().invert()); };
    const head = at(/DEF-head/), sh = at(/upper_arm.?L/), ha = at(/DEF-hand.?L/), eye = at(/DEF-eye.?L/), hip = at(/thigh.?L/), foot = at(/DEF-foot.?L/), S = head.distanceTo(foot) / 0.8;
    const arm = ha.clone().sub(sh).normalize(), isHead = /Head/.test(m.material.name);
    m.material = m.material.clone(); unify(m.material, isHead ? C.ref_head : C.ref_body, isHead ? C.face : C.skin);
    strands(m, { count: isHead ? C.head : C.body, seed: isHead ? 11 : 5, tones: C.tones, rule: (p, n, b, r) => {
      const s = p.x < 0 ? -1 : 1;
      if (/DEF-(ear|eye|lid|lip|nos|brow|jaw|chin|tongue|cheek)/.test(b) && p.z > eye.z - 0.075 * S && p.y < eye.y + 0.022 * S) return null;
      if (/DEF-ear/.test(b)) return null;
      if (isHead || /head|neck/.test(b)) {
        // volto nudo: attaccatura alta sulla fronte, guance libere fin davanti alle orecchie
        const fy = (p.y - eye.y) / S, fz = (p.z - eye.z) / S, ax = Math.abs(p.x) / S;
        const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
        const edge = -0.05 - 0.012 * ss(-0.08, -0.03, fy) + (0.092 - ax * 0.42) * ss(0.012, 0.05, fy);
        if (ax > 0.074 && fy > -0.03) return null;
        const inn = (edge - fz) / 0.035 + (vnoise(p.x / S * 60, p.y / S * 60, 3) - 0.5) * 0.35; if (inn < 0 || r() > 0.35 + inn * 1.6) return null;
        const grow = Math.min(1, 0.3 + 0.7 * inn);
        return { len: (fy > 0.0 ? 0.022 : 0.036) * S * grow, w: 0.0009 * S, lift: 0.16, clump: 38 / S, jitter: 0.2, dir: V(p.x * 1.2, fy > 0.03 ? 0.15 : -1, -1) };
      }
      if (/f_|thumb|toe|hallux|forefoot|mc_/.test(b)) return null;
      const w = 0.00095 * S, base = { w, lift: 0.2, clump: 26 / S, jitter: 0.16 }, out = V(arm.x * s, arm.y, arm.z);
      if (/hand/.test(b)) return n.y < 0.1 ? null : { ...base, len: 0.013 * S, dir: out };
      if (/foot/.test(b)) return n.y < 0.35 || p.y < 0.045 * S ? null : { ...base, len: 0.012 * S, dir: V(0, -0.4, 1) };
      const wrist = Math.min(1, Math.max(0.35, (ha.x - Math.abs(p.x)) / (0.09 * S)));
      if (/forearm|brachio/.test(b)) return { ...base, len: 0.036 * S * wrist, dir: out.add(V(0, -0.35, -0.15)) };
      if (/arm|bicep|tricep|deltoid/.test(b)) return { ...base, len: 0.040 * S, dir: out.add(V(0, -0.4, -0.2)) };
      const ank = Math.min(1, Math.max(0.35, (p.y - foot.y) / (0.09 * S)));
      const front = n.z > 0.35 && p.y > hip.y; if (front && r() < 0.45) return null;
      return { ...base, len: (front ? 0.024 : p.y > hip.y ? 0.042 : 0.034) * S * ank, dir: V(p.x * 0.6, -1, -0.15) };
    } });
  });
}

// ---- Homo: pelle scura con grana, occhi, capelli corti e ricci, barba rada, peluria
const NOISE = `
  float h3(vec3 p){ p = fract(p*0.3183099+.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
  float n3(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
    return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
  float fbm(vec3 p){ return .5*n3(p)+.25*n3(p*2.1)+.125*n3(p*4.3)+.0625*n3(p*8.7); }`;
export function skinMaterial(C) {
  const m = new THREE.MeshPhysicalMaterial({ color: C.skin, roughness: C.rough, sheen: 0.35, sheenRoughness: 0.6, sheenColor: new THREE.Color(C.sheen), vertexColors: true });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vRest;${NOISE}
      vec3 bumpN(vec3 N, vec3 P, float h, float k){ vec3 a=dFdx(P), b=dFdy(P); vec3 r1=cross(b,N), r2=cross(N,a); float d=dot(a,r1); vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2); return normalize(abs(d)*N-k*g); }`)
      .replace('#include <color_fragment>', `
        float ao = vColor.r; float mot = fbm(vRest*14.), fine = fbm(vRest*70.);
        diffuseColor.rgb *= mix(.72, 1.22, mot) * mix(.86, 1.1, fine);
        // palmi e piante più chiari, labbra e ginocchia più scure
        diffuseColor.rgb *= mix(vec3(.30,.21,.18), vec3(1.), smoothstep(.12,.80,ao)) * (1. + .35*max(0.,ao-.95));
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*vec3(.86,.52,.50), vColor.b*.5);
        float stub = vColor.g * mix(.72, 1., fine);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.012,.008,.006), stub*.9);
        // polvere della savana su piedi e stinchi
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.36,.24,.14), .55*smoothstep(.34,.0,vRest.y)*mix(.5,1.,mot));`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + (fine-.45)*.35 + vColor.g*.4, .3, 1.);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        float hh = (fbm(vRest*150.)*.0009 + fbm(vRest*vec3(40.,75.,40.))*.0022 + fbm(vRest*16.)*.004) * ${(C.bump ?? 1).toFixed(2)};
        normal = bumpN(normal, -vViewPosition, hh, 1.);`);
  };
  m.customProgramCacheKey = () => 'skin' + (C.bump ?? 1);
  return m;
}

export function dressHomo(root, C) {
  let body; root.traverse((o) => { if (o.isSkinnedMesh) { o.frustumCulled = false; o.castShadow = o.receiveShadow = true; if (o.name === 'corpo') body = o; else { o.material = o.material.clone(); o.material.color.set('#1c0b08'); o.material.roughness = 0.9; } } });
  body.material = skinMaterial(C); body.material.side = THREE.DoubleSide;
  const bones = Object.fromEntries(body.skeleton.bones.map((b) => [b.name, b])), H = V(0, 0, 0).setFromMatrixPosition(body.skeleton.boneInverses[body.skeleton.bones.indexOf(bones.Head)].clone().invert());
  // occhi
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const g = cv.getContext('2d');
  g.fillStyle = '#b8a48e'; g.fillRect(0, 0, 512, 256); const cx = 128, cy = 128; let gr = g.createRadialGradient(cx, cy, 8, cx, cy, 42); gr.addColorStop(0, '#050302'); gr.addColorStop(0.42, '#050302'); gr.addColorStop(0.46, '#3a1c0c'); gr.addColorStop(0.9, '#1e0e06'); gr.addColorStop(1, '#4a382a');
  g.fillStyle = gr; g.beginPath(); g.ellipse(cx, cy, 42, 42, 0, 0, 7); g.fill(); const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace;
  C.eyes.forEach(([x, y, z]) => { const e = new THREE.Mesh(new THREE.SphereGeometry(C.eye_r, 32, 24), new THREE.MeshPhysicalMaterial({ map, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08 })); e.position.set(x, y, z).sub(H); e.receiveShadow = false; bones.Head.add(e); });
  const S = H.y, limb = V(0.5, -0.86, 0);
  // capelli
  strands(body, { count: C.hair, seed: 21, tones: C.hair_tones, segs: 3, rule: (p, n, b, r) => {
    if (!/Head|Neck/.test(b) || p.y < H.y - 0.01) return null; const ax = Math.abs(p.x);
    const line = 1.553 - 0.55 * Math.max(0, 0.02 - p.z) - (p.z < 0.0 ? 0.03 : 0) - (p.z < -0.045 ? 0.09 : 0); // attaccatura: alta sulla fronte, scende dietro le orecchie
    if (p.y < line + (r() - 0.5) * 0.008 || (ax > 0.066 && p.y < 1.535 )) return null;
    return { len: 0.0075, w: 0.0004, lift: 0.7, jitter: 3.2, dir: V(p.x, -0.2, -0.6) };
  } });
  // barba, sopracciglia e peluria
  strands(body, { count: C.down, seed: 33, tones: C.down_tones, segs: 2, rule: (p, n, b, r) => {
    const ax = Math.abs(p.x), s = p.x < 0 ? -1 : 1;
    if (/Head/.test(b)) {
      if (p.y > 1.527 && p.y < 1.538 && ax > 0.012 && ax < 0.05 && p.z > 0.004) return { len: C.female ? 0.005 : 0.007, w: C.female ? 0.00018 : 0.0003, lift: 0.3, dir: V(s, 0.15, 0) };
      const beard = p.y < 1.450 + Math.max(0, 0.05 - p.z) * 0.3 && p.y > 1.405 && p.z > -0.03 && !(ax < 0.030 && p.y > 1.430);
      return beard && !C.female && r() < 0.8 ? { len: 0.008, w: 0.0003, lift: 0.4, jitter: 1.8, dir: V(0, -1, 0.1) } : null;
    }
    if (/Fingers|Toe|Hand|Foot/.test(b)) return null;
    const pub = p.y < 0.90 && p.y > 0.79 && ax < 0.075 && p.z > -0.09;
    if (pub) return r() < 0.4 ? null : { len: 0.02, w: 0.0004, lift: 0.45, jitter: 1.8, dir: V(0, -1, 0.2) };
    const chest = !C.female && n.z > 0.4 && p.y > 0.93 && p.y < 1.33 && ax < 0.10 * (0.4 + 2 * Math.abs(p.y - 1.05));
    if (r() > (chest ? 0.28 : /Leg|ForeArm/.test(b) ? 0.45 : 0.08)) return null;
    return { len: 0.014, w: 0.00022, lift: 0.18, jitter: 0.8, dir: /Arm/.test(b) ? limb.clone().setX(limb.x * s) : V(0, -1, 0) };
  } });
}
