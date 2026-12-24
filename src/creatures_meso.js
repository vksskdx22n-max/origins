// Creature e piante del Mesozoico (capitolo 6): segnaposto procedurali con proporzioni reali (metri).
// Il corpo è un'unica superficie continua lungo la colonna vertebrale (coda -> muso), con sezione ellittica;
// la pelle ha controombreggiatura e macchie procedurali. Quando arriva il modello glTF, ne prende l'ingombro.
// API come creatures.js: userData.animate(t), userData.walk(dist) per chi cammina.
import * as THREE from 'three';
import { NOISE3D } from './glsl.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------------------------------------------------------------- pelle
const SKINS = new Map();
export function skin(top, belly, o = {}) {
  const key = [top, belly, o.spots ?? 0.3, o.stripes ?? 0, o.rough ?? 0.8, o.scale ?? 1, o.y0 ?? 0, o.y1 ?? 1, o.bump ?? 1].join('|');
  if (SKINS.has(key)) return SKINS.get(key);
  const m = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: o.rough ?? 0.8, metalness: 0, side: THREE.DoubleSide, sheen: 0.25, sheenRoughness: 0.6, sheenColor: new THREE.Color(belly) });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTop = { value: new THREE.Color(top) }; sh.uniforms.uBelly = { value: new THREE.Color(belly) };
    sh.uniforms.uSk = { value: new THREE.Vector4(o.spots ?? 0.3, o.stripes ?? 0, o.scale ?? 1, o.bump ?? 1) };
    sh.uniforms.uYr = { value: new THREE.Vector2(o.y0 ?? 0, o.y1 ?? 1) };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSkP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSkP = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vSkP; uniform vec3 uTop, uBelly; uniform vec4 uSk; uniform vec2 uYr;
      ${NOISE3D}
      vec3 hash3(vec3 p) { p = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6))); return fract(sin(p) * 43758.5453); }
      // squame: celle di Worley 3D (F2 - F1 = distanza dal bordo della squama)
      vec2 worley(vec3 p) {
        vec3 i = floor(p), f = fract(p); float f1 = 9.0, f2 = 9.0;
        for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
          vec3 g = vec3(float(x), float(y), float(z)); vec3 r = g + hash3(i + g) * 0.85 - f; float d = dot(r, r);
          if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d; }
        return vec2(sqrt(f1), sqrt(f2));
      }
      float skScale, skGroove, skCell;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      {
        vec3 q = vSkP * uSk.z;
        float h = smoothstep(uYr.x, uYr.y, vSkP.y + snoise(q * 1.3) * 0.06 * (uYr.y - uYr.x));
        vec3 c = mix(uBelly, uTop, h);
        float sp = smoothstep(0.35, 0.75, snoise(q * 3.0) * 0.5 + snoise(q * 9.0) * 0.25 + 0.3);
        c *= 1.0 - sp * uSk.x * h;
        float st = smoothstep(0.55, 0.9, sin(q.z * 7.0 + snoise(q * 2.0) * 2.0) * 0.5 + 0.5);
        c *= 1.0 - st * uSk.y * h;
        // squame più grandi sul dorso, minute sul ventre
        skCell = 1.0 / (uSk.z * mix(26.0, 16.0, h));
        vec3 sp3 = q * mix(26.0, 16.0, h);
        vec2 w = worley(sp3);
        float edge = w.y - w.x;
        float fw = length(fwidth(sp3));
        float amp = 1.0 - smoothstep(0.25, 0.9, fw);              // niente sfarfallio da lontano
        skGroove = (1.0 - smoothstep(0.0, 0.22, edge)) * amp;
        skScale = smoothstep(0.0, 0.5, edge) * 0.7 + 0.3 * hash3(floor(sp3)).x;
        c *= mix(1.0, 0.62, skGroove) * (0.92 + 0.16 * hash3(floor(sp3) + 3.0).y * amp);
        diffuseColor.rgb *= c;
      }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor * (0.78 + 0.45 * skGroove) - 0.12 * skScale, 0.2, 1.0);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {
        // rilievo delle squame: perturbazione della normale dalle derivate dell'altezza (come una bump map)
        float hb = (skScale - skGroove * 0.8) * 0.35 * skCell * uSk.w;
        vec2 dH = vec2(dFdx(hb), dFdy(hb));
        vec3 sX = dFdx(-vViewPosition), sY = dFdy(-vViewPosition);
        vec3 R1 = cross(sY, normal), R2 = cross(normal, sX);
        float det = dot(sX, R1) * faceDirection;
        vec3 grad = sign(det) * (dH.x * R1 + dH.y * R2);
        normal = normalize(abs(det) * normal - grad);
      }`);
  };
  m.customProgramCacheKey = () => 'skin-' + key;
  SKINS.set(key, m);
  return m;
}
const plain = (color, rough = 0.8) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0 });

// ---------------------------------------------------------------- geometria: tubo a sezione variabile
// pts: punti della colonna (Vector3), prof(u) -> [rx, ry] raggio orizzontale e verticale lungo il tubo
export function spine(pts, prof, seg = 64, rad = 18) {
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const g = new THREE.TubeGeometry(curve, seg, 1, rad, false);
  const p = g.attributes.position;
  for (let i = 0; i <= seg; i++) {
    const u = i / seg, c = curve.getPointAt(u), [rx, ry] = prof(u);
    for (let j = 0; j <= rad; j++) {
      const k = i * (rad + 1) + j;
      const dx = p.getX(k) - c.x, dy = p.getY(k) - c.y, dz = p.getZ(k) - c.z;
      p.setXYZ(k, c.x + dx * rx, c.y + dy * ry, c.z + dz * rx);
    }
  }
  // chiude le estremità con un punto
  g.computeVertexNormals();
  return g;
}
// profilo morbido da una tabella [u, rx, ry]
export function profile(table) {
  return (u) => {
    let i = 0; while (i < table.length - 2 && table[i + 1][0] < u) i++;
    const [u0, a0, b0] = table[i], [u1, a1, b1] = table[i + 1];
    const f = Math.min(1, Math.max(0, (u - u0) / Math.max(1e-6, u1 - u0))), s = f * f * (3 - 2 * f);
    return [a0 + (a1 - a0) * s, b0 + (b1 - b0) * s];
  };
}
// zampa: tubo affusolato dall'anca al piede, dentro un pivot all'anca (per la camminata)
function leg(m, hip, pts, r0, r1, foot) {
  const piv = new THREE.Group(); piv.position.copy(hip);
  const g = spine(pts, (u) => { const r = r0 + (r1 - r0) * u; return [r, r]; }, 16, 10);
  piv.add(new THREE.Mesh(g, m));
  if (foot) { const f = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), m); f.scale.set(foot[0], foot[1], foot[2]); f.position.copy(pts[pts.length - 1]).add(V(0, foot[1] * 0.4, foot[2] * 0.35)); piv.add(f); }
  return piv;
}

// camminata generica: pivot delle zampe con fase alternata; il passo segue la distanza percorsa
function walker(G, legs, o) {
  const step = 2 * o.legLen * Math.sin(o.stride);
  let ph = 0;
  const pose = () => legs.forEach(({ piv, off }) => { piv.rotation.x = Math.sin(ph + off) * o.stride; });
  G.userData.walk = (dist) => { ph = (dist / Math.max(1e-4, step * G.scale.x)) * Math.PI * 2; pose(); };
  return () => ph;
}

// ---------------------------------------------------------------- teropode (Coelophysis, Allosaurus)
export function theropod(o = {}) {
  const L = o.len ?? 3, H = o.hip ?? 0.8, R = o.rad ?? L * 0.07;
  const G = new THREE.Group(), m = skin(o.top ?? '#6a5a3a', o.belly ?? '#c8b48a', { spots: 0.35, stripes: o.stripes ?? 0.25, scale: 3 / L, y0: H * 0.8, y1: H * 1.15 });
  const pts = [V(0, H * 0.75, -L * 0.55), V(0, H * 0.95, -L * 0.3), V(0, H * 1.04, -L * 0.08), V(0, H * 1.0, L * 0.1),
    V(0, H * (o.neckUp ?? 1.12), L * 0.22), V(0, H * (o.headY ?? 1.28), L * 0.33), V(0, H * ((o.headY ?? 1.28) - 0.06), L * 0.45)];
  const body = new THREE.Mesh(spine(pts, profile([[0, 0.02 * R, 0.02 * R], [0.25, 0.45 * R, 0.5 * R], [0.45, 0.95 * R, 1.15 * R], [0.62, 0.8 * R, 1.0 * R],
    [0.74, 0.38 * R, 0.42 * R], [0.86, 0.45 * R, (o.headH ?? 0.75) * R], [0.97, 0.3 * R, 0.4 * R], [1, 0.05 * R, 0.1 * R]]), 80, 20), m);
  G.add(body);
  // mandibola leggermente aperta e occhio
  const eye = new THREE.Mesh(new THREE.SphereGeometry(R * 0.09, 10, 8), plain('#1a1208', 0.25));
  const hy = H * (o.headY ?? 1.28);
  [-1, 1].forEach((sx) => { const e = eye.clone(); e.position.set(sx * R * 0.36, hy + R * 0.18, L * 0.37); G.add(e); });
  // zampe posteriori (coscia robusta, tibia, metatarso) e braccia corte
  const legs = [];
  [-1, 1].forEach((sx, k) => {
    const piv = leg(m, V(sx * R * 0.6, H, 0), [V(0, 0, 0), V(sx * R * 0.15, -H * 0.45, L * 0.04), V(sx * R * 0.12, -H * 0.82, -L * 0.03), V(sx * R * 0.1, -H * 0.98, L * 0.02)],
      R * 0.55, R * 0.12, [R * 0.22, R * 0.08, R * 0.55]);
    G.add(piv); legs.push({ piv, off: k * Math.PI });
    const arm = leg(m, V(sx * R * 0.6, H * 0.92, L * 0.15), [V(0, 0, 0), V(sx * R * 0.2, -H * 0.12, L * 0.03), V(sx * R * 0.15, -H * 0.2, L * 0.07)], R * 0.18, R * 0.06);
    G.add(arm);
  });
  walker(G, legs, { legLen: H, stride: o.stride ?? 0.45 });
  G.userData.animate = (t) => { body.rotation.y = Math.sin(t * 1.7) * 0.025; };
  G.userData.walk(0);
  return G;
}

// ---------------------------------------------------------------- sauropode (Brontosaurus)
export function sauropod(o = {}) {
  const L = o.len ?? 22, H = o.hip ?? 4.2, R = o.rad ?? 1.45;
  const G = new THREE.Group(), m = skin(o.top ?? '#6a6456', o.belly ?? '#a49a84', { spots: 0.25, stripes: 0.1, scale: 0.35, y0: H * 0.6, y1: H * 1.35 });
  const pts = [V(0, H * 0.35, -L * 0.52), V(0, H * 0.7, -L * 0.36), V(0, H * 1.08, -L * 0.16), V(0, H * 1.12, 0), V(0, H * 1.02, L * 0.12),
    V(0, H * 1.25, L * 0.24), V(0, H * 1.5, L * 0.34), V(0, H * 1.6, L * 0.43), V(0, H * 1.52, L * 0.48)];
  const body = new THREE.Mesh(spine(pts, profile([[0, 0.03, 0.03], [0.12, 0.18 * R, 0.2 * R], [0.3, 0.55 * R, 0.6 * R], [0.45, 1.0 * R, 1.1 * R], [0.55, 0.95 * R, 1.08 * R],
    [0.63, 0.5 * R, 0.6 * R], [0.8, 0.28 * R, 0.32 * R], [0.94, 0.2 * R, 0.24 * R], [0.98, 0.24 * R, 0.24 * R], [1, 0.08 * R, 0.08 * R]]), 120, 22), m);
  G.add(body);
  const legs = [];
  [[1, L * 0.1, 0], [-1, L * 0.1, Math.PI], [1, -L * 0.09, Math.PI], [-1, -L * 0.09, 0]].forEach(([sx, z, off], k) => {
    const hy = k < 2 ? H * 0.98 : H * 1.02;
    const piv = leg(m, V(sx * R * 0.62, hy, z), [V(0, 0, 0), V(sx * 0.05, -hy * 0.5, k < 2 ? 0.05 : -0.1), V(0, -hy * 0.98, 0)], R * 0.42, R * 0.26, [R * 0.3, R * 0.12, R * 0.34]);
    G.add(piv); legs.push({ piv, off });
  });
  walker(G, legs, { legLen: H, stride: o.stride ?? 0.26 });
  G.userData.animate = (t) => { body.rotation.y = Math.sin(t * 0.6) * 0.012; };
  G.userData.walk(0);
  return G;
}

// ---------------------------------------------------------------- Stegosaurus
export function stegosaurus(o = {}) {
  const L = o.len ?? 7, H = o.hip ?? 2.3, R = 0.75;
  const G = new THREE.Group(), m = skin('#6a6040', '#b0a07a', { spots: 0.3, stripes: 0.2, scale: 0.8, y0: H * 0.5, y1: H * 1.2 });
  const pts = [V(0, H * 0.55, -L * 0.5), V(0, H * 0.95, -L * 0.26), V(0, H * 1.15, -L * 0.05), V(0, H * 0.95, L * 0.15), V(0, H * 0.55, L * 0.32), V(0, H * 0.45, L * 0.45)];
  const body = new THREE.Mesh(spine(pts, profile([[0, 0.03, 0.03], [0.2, 0.3 * R, 0.35 * R], [0.45, 0.95 * R, 1.1 * R], [0.65, 0.65 * R, 0.8 * R], [0.85, 0.22 * R, 0.25 * R], [0.95, 0.18 * R, 0.17 * R], [1, 0.04, 0.04]]), 80, 20), m);
  G.add(body);
  // placche dorsali alternate su due file e quattro spuntoni sulla coda (thagomizer)
  const plateM = new THREE.MeshStandardMaterial({ color: '#8a5a3a', roughness: 0.6, side: THREE.DoubleSide });
  const curve = new THREE.CatmullRomCurve3(pts);
  for (let i = 0; i < 17; i++) {
    const u = 0.12 + i * 0.042, c = curve.getPointAt(u), sz = 0.25 + 0.55 * Math.sin(Math.PI * Math.min(1, (u - 0.1) / 0.62));
    const sh = new THREE.Shape(); sh.moveTo(-0.5, 0); sh.quadraticCurveTo(-0.45, 0.7, 0, 1); sh.quadraticCurveTo(0.45, 0.7, 0.5, 0); sh.lineTo(-0.5, 0);
    const pl = new THREE.Mesh(new THREE.ShapeGeometry(sh, 6), plateM);
    pl.scale.set(sz * 0.9, sz, 1); pl.rotation.y = Math.PI / 2; pl.rotation.x = (i % 2 ? 0.12 : -0.12);
    const ry = profile([[0, 0.03, 0.03], [0.2, 0.3 * R, 0.35 * R], [0.45, 0.95 * R, 1.1 * R], [0.65, 0.65 * R, 0.8 * R], [0.85, 0.22 * R, 0.25 * R]])(u)[1];
    pl.position.set((i % 2 ? 0.08 : -0.08), c.y + ry * 0.8, c.z); G.add(pl);
  }
  const spk = new THREE.ConeGeometry(0.06, 0.8, 8);
  const tail = curve.getPointAt(0.06);
  [[-1, 0.2], [1, 0.2], [-1, -0.15], [1, -0.15]].forEach(([sx, dz]) => { const s = new THREE.Mesh(spk, plain('#d8c8a0', 0.5)); s.position.set(sx * 0.25, tail.y + 0.15, tail.z + dz); s.rotation.set(0.5, 0, -sx * 1.1); G.add(s); });
  const legs = [];
  [[1, L * 0.18, H * 0.68, 0], [-1, L * 0.18, H * 0.68, Math.PI], [1, -L * 0.06, H, Math.PI], [-1, -L * 0.06, H, 0]].forEach(([sx, z, hy, off]) => {
    const piv = leg(m, V(sx * 0.45, hy, z), [V(0, 0, 0), V(sx * 0.05, -hy * 0.5, 0.04), V(0, -hy * 0.98, 0)], 0.26, 0.15, [0.2, 0.08, 0.24]);
    G.add(piv); legs.push({ piv, off });
  });
  walker(G, legs, { legLen: H * 0.85, stride: 0.3 });
  G.userData.animate = (t) => { body.rotation.y = Math.sin(t * 0.9) * 0.02; };
  G.userData.walk(0);
  return G;
}

// ---------------------------------------------------------------- Triceratops
export function triceratops(o = {}) {
  const L = o.len ?? 8, H = o.hip ?? 2.0, R = 1.0;
  const G = new THREE.Group(), m = skin(o.top ?? '#5e5a44', o.belly ?? '#a89a78', { spots: 0.3, stripes: 0.15, scale: 0.6, y0: H * 0.5, y1: H * 1.3 });
  const pts = [V(0, H * 0.8, -L * 0.5), V(0, H * 1.05, -L * 0.28), V(0, H * 1.2, -L * 0.05), V(0, H * 1.05, L * 0.18), V(0, H * 0.8, L * 0.32), V(0, H * 0.6, L * 0.46)];
  const body = new THREE.Mesh(spine(pts, profile([[0, 0.04, 0.04], [0.2, 0.32 * R, 0.36 * R], [0.45, 1.0 * R, 1.08 * R], [0.66, 0.82 * R, 0.9 * R], [0.8, 0.45 * R, 0.55 * R], [0.93, 0.32 * R, 0.4 * R], [1, 0.05, 0.08]]), 80, 20), m);
  G.add(body);
  const head = curve(pts).getPointAt(0.82);
  // collare osseo
  const frillG = new THREE.CircleGeometry(1.05, 24, 0, Math.PI); frillG.rotateZ(-Math.PI / 2 + Math.PI / 2);
  const frill = new THREE.Mesh(frillG, skin('#6a5a3e', '#8a6a48', { spots: 0.5, stripes: 0.3, scale: 1.5, y0: -1, y1: 1 }));
  frill.position.set(0, head.y + 0.35, head.z - 0.2); frill.rotation.x = -0.55; G.add(frill);
  const horn = plain('#d8ccb0', 0.45);
  [-1, 1].forEach((sx) => { const h = new THREE.Mesh(new THREE.ConeGeometry(0.09, 1.0, 10), horn); h.position.set(sx * 0.3, head.y + 0.55, head.z + 0.45); h.rotation.set(1.05, 0, 0); G.add(h); });
  const nh = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.35, 10), horn); nh.position.set(0, head.y + 0.2, head.z + 1.2); nh.rotation.x = 0.5; G.add(nh);
  const legs = [];
  [[1, L * 0.2, H * 0.85, 0], [-1, L * 0.2, H * 0.85, Math.PI], [1, -L * 0.08, H, Math.PI], [-1, -L * 0.08, H, 0]].forEach(([sx, z, hy, off]) => {
    const piv = leg(m, V(sx * 0.6, hy, z), [V(0, 0, 0), V(sx * 0.1, -hy * 0.5, 0.05), V(sx * 0.05, -hy * 0.98, 0)], 0.36, 0.22, [0.26, 0.1, 0.3]);
    G.add(piv); legs.push({ piv, off });
  });
  walker(G, legs, { legLen: H * 0.9, stride: 0.3 });
  G.userData.animate = (t) => { body.rotation.y = Math.sin(t * 0.8) * 0.015; };
  G.userData.walk(0);
  return G;
}
function curve(pts) { return new THREE.CatmullRomCurve3(pts, false, 'centripetal'); }

// ---------------------------------------------------------------- ittiosauro
export function ichthyosaur(o = {}) {
  const L = o.len ?? 2.6, R = L * 0.11;
  const G = new THREE.Group(), m = skin('#3a4a58', '#c8ccc4', { spots: 0.1, stripes: 0.0, scale: 2, y0: -R * 0.3, y1: R * 0.5, rough: 0.45 });
  const pts = [V(0, 0, -L * 0.5), V(0, 0, -L * 0.25), V(0, 0, 0), V(0, 0, L * 0.25), V(0, 0, L * 0.4), V(0, -0.02, L * 0.5)];
  G.add(new THREE.Mesh(spine(pts, profile([[0, 0.02, 0.06 * R], [0.2, 0.22 * R, 0.3 * R], [0.55, 0.85 * R, 1.0 * R], [0.75, 0.75 * R, 0.85 * R], [0.82, 0.4 * R, 0.45 * R], [0.9, 0.12 * R, 0.15 * R], [1, 0.03, 0.04]]), 64, 18), m));
  // coda a mezzaluna verticale, pinna dorsale, quattro pinne
  const fin = (w, h) => { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(w * 0.3, h * 0.9, w, h); s.quadraticCurveTo(w * 0.6, h * 0.3, w * 0.85, 0); s.lineTo(0, 0); return new THREE.ShapeGeometry(s, 8); };
  const fm = new THREE.MeshStandardMaterial({ color: '#34404c', roughness: 0.5, side: THREE.DoubleSide });
  const t1 = new THREE.Mesh(fin(L * 0.12, L * 0.2), fm); t1.rotation.y = -Math.PI / 2; t1.position.set(0, 0, -L * 0.47); G.add(t1);
  const t2 = t1.clone(); t2.scale.y = -0.85; G.add(t2);
  const d = new THREE.Mesh(fin(L * 0.14, L * 0.1), fm); d.rotation.y = -Math.PI / 2; d.position.set(0, R * 0.85, L * 0.02); G.add(d);
  [[1, L * 0.2, 0.18], [-1, L * 0.2, 0.18], [1, -L * 0.1, 0.1], [-1, -L * 0.1, 0.1]].forEach(([sx, z, s]) => { const f = new THREE.Mesh(fin(L * s, L * s * 0.35), fm); f.rotation.set(Math.PI / 2, 0, sx > 0 ? -0.5 : Math.PI + 0.5); f.position.set(sx * R * 0.7, -R * 0.5, z); G.add(f); });
  const eye = new THREE.Mesh(new THREE.SphereGeometry(R * 0.16, 12, 8), plain('#101418', 0.2));
  [-1, 1].forEach((sx) => { const e = eye.clone(); e.position.set(sx * R * 0.42, R * 0.15, L * 0.34); G.add(e); });
  G.userData.animate = (t) => { t1.rotation.x = Math.sin(t * 6) * 0.25; t2.rotation.x = t1.rotation.x; };
  return G;
}

// ---------------------------------------------------------------- ammonite
export function ammonite(d = 0.4, color = '#b89a6a') {
  const pts = [];
  for (let i = 0; i <= 160; i++) { const a = i / 160 * Math.PI * 6, r = d * 0.5 * Math.exp((a - Math.PI * 6) * 0.11); pts.push(V(Math.cos(a) * r, Math.sin(a) * r, 0)); }
  const m = skin(color, '#e8dcc0', { spots: 0, stripes: 0.6, scale: 30 / d, y0: -d, y1: d, rough: 0.45 });
  const g = spine(pts, (u) => { const r = d * 0.5 * Math.exp((u * Math.PI * 6 - Math.PI * 6) * 0.11) * 0.45; return [r, r]; }, 160, 12);
  return new THREE.Mesh(g, m);
}

// ---------------------------------------------------------------- pterosauro (Pteranodon)
export function pterosaur(o = {}) {
  const S = o.span ?? 6.0;
  const G = new THREE.Group(), m = skin('#5a4e44', '#d8d0c0', { spots: 0.1, stripes: 0, scale: 3, y0: -0.1, y1: 0.15 });
  const B = S * 0.13;
  const pts = [V(0, 0, -B * 0.5), V(0, 0.02, 0), V(0, 0.06, B * 0.45), V(0, 0.1, B * 0.75), V(0, 0.12, B * 1.45)];
  G.add(new THREE.Mesh(spine(pts, profile([[0, 0.02, 0.02], [0.2, 0.09 * B, 0.1 * B], [0.45, 0.06 * B, 0.07 * B], [0.6, 0.05 * B, 0.06 * B], [0.66, 0.06 * B, 0.09 * B], [1, 0.005, 0.01]]), 48, 12), m));
  // cresta
  const cr = new THREE.Shape(); cr.moveTo(0, 0); cr.quadraticCurveTo(-B * 0.5, B * 0.2, -B * 0.75, B * 0.08); cr.lineTo(0, -0.02);
  const crest = new THREE.Mesh(new THREE.ShapeGeometry(cr, 6), new THREE.MeshStandardMaterial({ color: '#a8583a', roughness: 0.6, side: THREE.DoubleSide }));
  crest.rotation.y = -Math.PI / 2; crest.position.set(0, 0.16, B * 0.72); G.add(crest);
  // ali: membrana dal fianco alla punta del quarto dito, con avambraccio sul bordo d'attacco
  const memM = new THREE.MeshStandardMaterial({ color: '#7a6250', roughness: 0.7, side: THREE.DoubleSide, transparent: true, opacity: 0.96 });
  const wings = [];
  [-1, 1].forEach((sx) => {
    const piv = new THREE.Group(); piv.position.set(sx * 0.06, 0.06, B * 0.3);
    const sh = new THREE.Shape(); const W = S * 0.5;
    sh.moveTo(0, B * 0.12); sh.lineTo(W * 0.35, B * 0.2); sh.quadraticCurveTo(W * 0.7, B * 0.05, W, -B * 0.2);
    sh.quadraticCurveTo(W * 0.55, -B * 0.25, W * 0.2, -B * 0.55); sh.quadraticCurveTo(W * 0.05, -B * 0.6, 0, -B * 0.55); sh.lineTo(0, B * 0.12);
    const g = new THREE.ShapeGeometry(sh, 10); g.rotateX(-Math.PI / 2);
    const inner = new THREE.Group(); inner.scale.x = sx; inner.add(new THREE.Mesh(g, memM));
    const arm = new THREE.Mesh(spine([V(0, 0, 0), V(W * 0.35, 0, -B * 0.2), V(W, 0, B * 0.2)], (u) => [0.035 * (1 - u * 0.7), 0.035 * (1 - u * 0.7)], 16, 6), m);
    inner.add(arm);
    piv.add(inner); G.add(piv); wings.push(piv);
  });
  G.userData.animate = (t, k = 1) => {
    // planata con battiti lenti e rari
    const ph = t * (o.flap ?? 1.4) * k, a = Math.sin(ph) * 0.35 * (0.5 + 0.5 * Math.sin(t * 0.3));
    wings[0].rotation.z = -a; wings[1].rotation.z = a;
  };
  return G;
}

// ---------------------------------------------------------------- Archaeopteryx
export function archaeopteryx() {
  const L = 0.5;
  const G = new THREE.Group(), m = skin('#2a2a2a', '#8a7a62', { spots: 0.2, stripes: 0.3, scale: 20, y0: 0.1, y1: 0.2 });
  const pts = [V(0, 0.16, -0.06), V(0, 0.2, 0.05), V(0, 0.26, 0.12), V(0, 0.27, 0.18)];
  G.add(new THREE.Mesh(spine(pts, profile([[0, 0.03, 0.035], [0.35, 0.045, 0.05], [0.7, 0.02, 0.022], [0.85, 0.024, 0.024], [1, 0.004, 0.006]]), 32, 12), m));
  // coda ossea con piume laterali
  const featherM = new THREE.MeshStandardMaterial({ color: '#2a2622', roughness: 0.85, side: THREE.DoubleSide });
  const tail = new THREE.Mesh(new THREE.PlaneGeometry(0.07, L * 0.5), featherM); tail.rotation.x = -Math.PI / 2 + 0.1; tail.position.set(0, 0.16, -0.06 - L * 0.25); G.add(tail);
  const wings = [];
  [-1, 1].forEach((sx) => {
    const piv = new THREE.Group(); piv.position.set(sx * 0.03, 0.21, 0.07);
    const sh = new THREE.Shape(); sh.moveTo(0, 0.02); sh.lineTo(0.28, 0.0); sh.quadraticCurveTo(0.24, -0.08, 0.1, -0.13); sh.lineTo(0, -0.08); sh.lineTo(0, 0.02);
    const g = new THREE.ShapeGeometry(sh, 8); g.rotateX(-Math.PI / 2);
    const inner = new THREE.Group(); inner.scale.x = sx; inner.add(new THREE.Mesh(g, featherM)); piv.add(inner); G.add(piv); wings.push(piv);
  });
  const legs = [];
  [-1, 1].forEach((sx, k) => { const p = leg(plain('#4a3a2a'), V(sx * 0.025, 0.15, 0.0), [V(0, 0, 0), V(0, -0.07, 0.02), V(0, -0.15, 0)], 0.014, 0.006); G.add(p); legs.push({ piv: p, off: k * Math.PI }); });
  G.userData.flap = 0;
  G.userData.animate = (t) => {
    const a = G.userData.flap * Math.sin(t * 18) * 0.9;
    wings[0].rotation.z = -a - 0.1 * G.userData.flap; wings[1].rotation.z = a + 0.1 * G.userData.flap;
    wings.forEach((w) => { w.scale.setScalar(0.25 + 0.75 * Math.min(1, G.userData.flap + 0.15)); });
  };
  walker(G, legs, { legLen: 0.15, stride: 0.5 });
  return G;
}

// ---------------------------------------------------------------- primo mammifero (Morganucodon, ~10 cm)
export function earlyMammal() {
  const G = new THREE.Group(), m = skin('#4a3a2a', '#9a8a70', { spots: 0.15, stripes: 0, scale: 60, y0: 0.012, y1: 0.03, rough: 0.95 });
  const pts = [V(0, 0.012, -0.05), V(0, 0.02, -0.03), V(0, 0.022, 0.0), V(0, 0.02, 0.03), V(0, 0.018, 0.05), V(0, 0.014, 0.065)];
  const body = new THREE.Mesh(spine(pts, profile([[0, 0.007, 0.008], [0.3, 0.016, 0.016], [0.55, 0.015, 0.015], [0.75, 0.01, 0.011], [0.9, 0.006, 0.006], [1, 0.001, 0.0015]]), 40, 14), m);
  G.add(body);
  const tail = new THREE.Mesh(spine([V(0, 0.012, -0.05), V(0.004, 0.008, -0.08), V(0.012, 0.006, -0.11)], (u) => [0.003 * (1 - u * 0.8), 0.003 * (1 - u * 0.8)], 16, 6), plain('#7a6a5a', 0.9));
  G.add(tail);
  const eyeM = new THREE.MeshStandardMaterial({ color: '#000000', roughness: 0.05, emissive: '#223040', emissiveIntensity: 0.6 });
  [-1, 1].forEach((sx) => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.0022, 10, 8), eyeM); e.position.set(sx * 0.0068, 0.0215, 0.047); G.add(e); });
  [-1, 1].forEach((sx) => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.004, 10, 8), plain('#8a6a5a', 0.9)); e.scale.set(1, 1, 0.3); e.position.set(sx * 0.008, 0.028, 0.036); G.add(e); });
  // corpo, coda, occhi e orecchie alzati: sotto restano in vista zampe e piedi
  G.children.forEach((c) => (c.position.y += 0.005));
  // zampe articolate con cinque dita: in appoggio il piede resta fermo sul terreno, poi si solleva e avanza
  const skinToe = plain('#b58a7a', 0.85), up = V(0, 1, 0), DUTY = 0.65, STEP = 0.012;
  const bone = (r0, r1, mat) => { const x = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, 1, 8).translate(0, 0.5, 0), mat); G.add(x); return x; };
  const place = (x, p, q) => { const d = q.clone().sub(p); x.position.copy(p); x.scale.set(1, d.length(), 1); x.quaternion.setFromUnitVectors(up, d.normalize()); };
  const legs = [[1, 0.03, 0], [-1, 0.03, 0.5], [1, -0.028, 0.75], [-1, -0.028, 0.25]].map(([sx, z, off]) => {
    const front = z > 0, foot = new THREE.Group(); G.add(foot);
    for (let i = 0; i < 5; i++) {
      const a = (i - 2) * 0.42, len = 0.0062 - Math.abs(i - 2) * 0.0007, toe = new THREE.Mesh(new THREE.CylinderGeometry(0.00025, 0.00075, len, 6).translate(0, len / 2, 0), skinToe);
      toe.quaternion.setFromUnitVectors(up, V(Math.sin(a), -0.04, Math.cos(a)).normalize()); foot.add(toe);
    }
    const pad = new THREE.Mesh(new THREE.SphereGeometry(0.0017, 8, 6), skinToe); pad.scale.set(1, 0.6, 1.1); foot.add(pad);
    foot.scale.setScalar(1.6);
    return { sx, z, off, front, foot, thigh: bone(0.0052, 0.003, m), shin: bone(0.003, 0.0015, m) };
  });
  // dist = strada percorsa in unità del mondo
  G.userData.walk = (dist) => {
    const ph = dist / Math.max(1e-6, (STEP / DUTY) * G.scale.x);
    legs.forEach((L) => {
      const q = (((ph + L.off) % 1) + 1) % 1, sw = (q - DUTY) / (1 - DUTY);
      const dz = q < DUTY ? STEP * (0.5 - q / DUTY) : STEP * (-0.5 + sw * sw * (3 - 2 * sw)), dy = q < DUTY ? 0 : 0.0042 * Math.sin(Math.PI * sw);
      const hip = V(L.sx * 0.01, 0.0205, L.z), end = V(L.sx * 0.021, 0.0012 + dy, L.z + 0.003 + dz);
      // gomito all'indietro nelle anteriori, ginocchio in avanti nelle posteriori
      const knee = hip.clone().lerp(end, 0.5).add(V(L.sx * 0.004, 0.0012, L.front ? -0.0055 : 0.006));
      place(L.thigh, hip, knee); place(L.shin, knee, end); L.foot.position.copy(end);
    });
  };
  G.userData.animate = (t) => { body.rotation.x = Math.sin(t * 9) * 0.015; tail.rotation.y = Math.sin(t * 2.3) * 0.2; };
  G.userData.walk(0);
  return G;
}

// ---------------------------------------------------------------- piante
const BARK = plain('#5a4632', 0.95);
const NEEDLE = new THREE.MeshStandardMaterial({ color: '#2c4428', roughness: 0.9, side: THREE.DoubleSide });
// conifera tipo Araucaria: tronco dritto, palchi di rami orizzontali, chioma in cima
export function araucaria(h = 24, rng = Math.random) {
  const G = new THREE.Group();
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(h * 0.012, h * 0.03, h, 9), BARK); tr.position.y = h / 2; G.add(tr);
  const tiers = 7;
  for (let i = 0; i < tiers; i++) {
    const y = h * (0.55 + i * 0.065), len = h * (0.2 - i * 0.022);
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2 + i * 0.6 + rng() * 0.3;
      const b = new THREE.Mesh(new THREE.ConeGeometry(h * 0.025, len, 6), NEEDLE);
      b.geometry.translate(0, len / 2, 0);
      b.position.set(0, y, 0); b.rotation.set(0, a, -Math.PI / 2 + 0.15, 'YXZ');
      G.add(b);
    }
  }
  const top = new THREE.Mesh(new THREE.ConeGeometry(h * 0.05, h * 0.12, 8), NEEDLE); top.position.y = h * 1.02; G.add(top);
  return G;
}
// equiseto gigante: fusti segmentati
export function horsetail(h = 1.6, rng = Math.random) {
  const G = new THREE.Group(), m = plain('#5a6a34', 0.8), node = plain('#3a3a22', 0.8);
  for (let s = 0; s < 4; s++) {
    const x = (rng() - 0.5) * 0.3, z = (rng() - 0.5) * 0.3, hh = h * (0.6 + rng() * 0.5);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.025, hh, 6), m); st.position.set(x, hh / 2, z); G.add(st);
    for (let k = 1; k < 6; k++) { const n = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.015, 6), node); n.position.set(x, hh * k / 6, z); G.add(n); }
  }
  return G;
}
// cicadea: tronco corto a barile, corona di foglie rigide
export function cycad(h = 1.4, rng = Math.random) {
  const G = new THREE.Group();
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, h, 9), plain('#5a4a32', 0.95)); tr.position.y = h / 2; G.add(tr);
  const lm = new THREE.MeshStandardMaterial({ color: '#3e5a2a', roughness: 0.8, side: THREE.DoubleSide });
  for (let i = 0; i < 12; i++) {
    const g = new THREE.PlaneGeometry(0.35, 1.5, 1, 6); g.translate(0, 0.75, 0);
    const p = g.attributes.position; for (let v = 0; v < p.count; v++) { const yn = p.getY(v) / 1.5; p.setZ(v, -yn * yn * 0.6); p.setX(v, p.getX(v) * (1 - yn * 0.8)); }
    g.computeVertexNormals();
    const f = new THREE.Mesh(g, lm); f.position.y = h; f.rotation.set(-0.7 - rng() * 0.3, (i / 12) * Math.PI * 2, 0, 'YXZ'); G.add(f);
  }
  return G;
}
// arbusto fiorito (tipo magnolia arcaica)
export function magnolia(h = 2.2, rng = Math.random) {
  const G = new THREE.Group();
  const lm = new THREE.MeshStandardMaterial({ color: '#3a5a2a', roughness: 0.7 });
  const pm = new THREE.MeshStandardMaterial({ color: '#f4ece0', roughness: 0.5, emissive: '#2a2018', side: THREE.DoubleSide });
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, h * 0.5, 6), BARK); tr.position.y = h * 0.25; G.add(tr);
  for (let i = 0; i < 9; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(h * 0.22, 8, 6), lm); s.position.set((rng() - 0.5) * h * 0.5, h * (0.55 + rng() * 0.35), (rng() - 0.5) * h * 0.5); s.scale.y = 0.7; G.add(s); }
  for (let i = 0; i < 14; i++) {
    const fl = new THREE.Group(); const a = rng() * Math.PI * 2, r = h * (0.25 + rng() * 0.15);
    fl.position.set(Math.cos(a) * r, h * (0.6 + rng() * 0.35), Math.sin(a) * r);
    for (let k = 0; k < 6; k++) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 4), pm); p.scale.set(0.5, 0.15, 1); p.position.set(Math.cos(k) * 0.05, 0.02, Math.sin(k) * 0.05); p.rotation.y = -k; p.rotation.x = 0.6; fl.add(p); }
    G.add(fl);
  }
  return G;
}
// geometria di un fiore piccolo (per InstancedMesh): 5 petali e il centro
export function flowerGeometry(d = 0.06) {
  const parts = [];
  for (let k = 0; k < 5; k++) {
    const g = new THREE.SphereGeometry(d * 0.5, 6, 4); g.scale(0.45, 0.12, 1); g.translate(0, 0, d * 0.45); g.rotateX(-0.35); g.rotateY((k / 5) * Math.PI * 2);
    parts.push(g.toNonIndexed());
  }
  const c = new THREE.SphereGeometry(d * 0.18, 6, 4).toNonIndexed(); parts.push(c);
  const st = new THREE.CylinderGeometry(0.004, 0.005, 1, 4).toNonIndexed(); st.translate(0, -0.5, 0); parts.push(st);
  const pos = []; const col = [];
  parts.forEach((g, i) => { const p = g.attributes.position; for (let v = 0; v < p.count; v++) { pos.push(p.getX(v), p.getY(v), p.getZ(v)); const c2 = i < 5 ? [1, 1, 1] : i === 5 ? [1.0, 0.8, 0.3] : [0.25, 0.4, 0.15]; col.push(...c2); } });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

// ---------------------------------------------------------------- Coelophysis (procedurale dettagliato)
// Proporzioni da ricostruzioni scheletriche: 3 m di lunghezza, anca a ~0,75 m, collo lungo a S, cranio stretto
// di ~27 cm. Zampe digitigrade articolate (anca, ginocchio, caviglia, dita), braccia a tre dita.
export function coelophysis(o = {}) {
  const G = new THREE.Group();
  const m = skin(o.top ?? '#6e5636', o.belly ?? '#d8c49a', { spots: 0.25, stripes: 0.45, scale: 7, y0: 0.62, y1: 0.86, rough: 0.72 });
  const dark = plain('#2a2016', 0.6), claw = plain('#1c1812', 0.35);
  // stessa pelle con la fascia dorso/ventre riferita alle coordinate locali di coda, collo, testa e zampe
  const sk = (y0, y1) => skin(o.top ?? '#6e5636', o.belly ?? '#d8c49a', { spots: 0.25, stripes: 0.45, scale: 7, y0, y1, rough: 0.72 });
  const mTail = sk(-0.07, 0.05), mNeck = sk(-0.05, 0.06), mHead = sk(-0.02, 0.04), mLeg = sk(-0.9, -0.3);
  const prof = (tab) => profile(tab);
  // tronco (dall'anca al petto)
  const trunk = new THREE.Mesh(spine([V(0, 0.77, -0.22), V(0, 0.79, -0.02), V(0, 0.75, 0.24), V(0, 0.71, 0.44), V(0, 0.76, 0.6)],
    prof([[0, 0.085, 0.1], [0.2, 0.115, 0.135], [0.5, 0.125, 0.16], [0.78, 0.1, 0.13], [1, 0.065, 0.075]]), 48, 20), m);
  G.add(trunk);
  // coda: pivot all'anca, oscilla in controfase al passo
  const tailP = new THREE.Group(); tailP.position.set(0, 0.77, -0.18); G.add(tailP);
  tailP.add(new THREE.Mesh(spine([V(0, 0, 0.02), V(0, 0.005, -0.4), V(0, -0.005, -0.85), V(0, -0.02, -1.3), V(0, -0.025, -1.55)],
    prof([[0, 0.088, 0.1], [0.2, 0.07, 0.08], [0.5, 0.04, 0.045], [0.8, 0.018, 0.02], [1, 0.004, 0.004]]), 56, 14), mTail));
  // collo e testa: pivot alla base del collo
  const neckP = new THREE.Group(); neckP.position.set(0, 0.75, 0.56); G.add(neckP);
  neckP.add(new THREE.Mesh(spine([V(0, 0, -0.02), V(0, 0.08, 0.12), V(0, 0.2, 0.2), V(0, 0.3, 0.32), V(0, 0.33, 0.42)],
    prof([[0, 0.068, 0.078], [0.3, 0.05, 0.058], [0.7, 0.04, 0.046], [1, 0.042, 0.05]]), 40, 14), mNeck));
  const head = new THREE.Group(); head.position.set(0, 0.33, 0.41); head.rotation.x = 0.12; neckP.add(head);
  // cranio stretto e allungato, muso basso; finestra antorbitale accennata da una zona più scura
  head.add(new THREE.Mesh(spine([V(0, 0.02, -0.01), V(0, 0.035, 0.06), V(0, 0.025, 0.15), V(0, 0.008, 0.24), V(0, -0.002, 0.28)],
    prof([[0, 0.04, 0.05], [0.25, 0.042, 0.055], [0.55, 0.03, 0.04], [0.85, 0.018, 0.024], [1, 0.006, 0.008]]), 36, 16), mHead));
  const jawP = new THREE.Group(); jawP.position.set(0, -0.005, 0.02); jawP.rotation.x = 0.06; head.add(jawP);
  jawP.add(new THREE.Mesh(spine([V(0, -0.01, -0.02), V(0, -0.022, 0.08), V(0, -0.02, 0.18), V(0, -0.012, 0.25)],
    prof([[0, 0.032, 0.022], [0.4, 0.026, 0.017], [0.8, 0.014, 0.01], [1, 0.005, 0.004]]), 28, 12), m));
  const mouth = new THREE.Mesh(spine([V(0, -0.006, 0.0), V(0, -0.012, 0.12), V(0, -0.008, 0.23)], (u) => [0.026 * (1 - u * 0.7), 0.006], 16, 10), plain('#5a2a22', 0.6));
  head.add(mouth);
  const eyeM = new THREE.MeshStandardMaterial({ color: '#c89a3a', roughness: 0.15, metalness: 0 });
  [-1, 1].forEach((sx) => {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.013, 14, 10), eyeM); e.position.set(sx * 0.033, 0.048, 0.06); head.add(e);
    const pu = new THREE.Mesh(new THREE.SphereGeometry(0.006, 10, 8), dark); pu.scale.set(0.5, 1, 1); pu.position.set(sx * 0.045, 0.048, 0.063); head.add(pu);
    const brow = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 6), m); brow.material = mHead; brow.scale.set(0.8, 0.45, 1.1); brow.position.set(sx * 0.03, 0.064, 0.06); head.add(brow);
    const fen = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 6), plain('#4a3624', 0.8)); fen.scale.set(0.3, 0.55, 1.4); fen.position.set(sx * 0.03, 0.03, 0.125); head.add(fen);
    const nos = new THREE.Mesh(new THREE.SphereGeometry(0.004, 8, 6), dark); nos.position.set(sx * 0.011, 0.012, 0.255); head.add(nos);
  });
  // zampe posteriori articolate
  const legs = [];
  [-1, 1].forEach((sx, k) => {
    const hip = new THREE.Group(); hip.position.set(sx * 0.085, 0.76, -0.03); G.add(hip);
    const thighMus = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), mLeg); thighMus.scale.set(0.07, 0.13, 0.11); thighMus.position.set(sx * 0.004, -0.05, 0.02); hip.add(thighMus);
    hip.add(new THREE.Mesh(spine([V(0, 0, 0), V(sx * 0.01, -0.15, 0.06), V(0, -0.3, 0.1)], (u) => [0.055 - u * 0.025, 0.055 - u * 0.025], 14, 10), mLeg));
    const knee = new THREE.Group(); knee.position.set(0, -0.3, 0.1); hip.add(knee);
    knee.add(new THREE.Mesh(spine([V(0, 0, 0), V(0, -0.15, -0.03), V(0, -0.3, -0.07)], (u) => [0.03 - u * 0.012, 0.034 - u * 0.014], 14, 10), mLeg));
    const ankle = new THREE.Group(); ankle.position.set(0, -0.3, -0.07); knee.add(ankle);
    ankle.add(new THREE.Mesh(spine([V(0, 0, 0), V(0, -0.08, 0.015), V(0, -0.155, 0.035)], (u) => [0.016 - u * 0.004, 0.016 - u * 0.004], 10, 8), mLeg));
    const ball = new THREE.Group(); ball.position.set(0, -0.155, 0.035); ankle.add(ball);
    [[-0.35, 0.07], [0, 0.09], [0.35, 0.065]].forEach(([a, l]) => {
      const toe = new THREE.Mesh(spine([V(0, 0, 0), V(Math.sin(a) * l * 0.5, -0.004, Math.cos(a) * l * 0.5), V(Math.sin(a) * l, -0.006, Math.cos(a) * l)], (u) => [0.009 * (1 - u * 0.6), 0.008 * (1 - u * 0.6)], 8, 6), mLeg);
      ball.add(toe);
      const c = new THREE.Mesh(new THREE.ConeGeometry(0.004, 0.018, 6), claw); c.position.set(Math.sin(a) * l * 1.08, -0.007, Math.cos(a) * l * 1.08); c.rotation.set(Math.PI / 2 + 0.3, 0, -a); ball.add(c);
    });
    legs.push({ hip, knee, ankle, ball, off: k * Math.PI });
  });
  // braccia corte con tre dita
  const arms = [];
  [-1, 1].forEach((sx) => {
    const sh = new THREE.Group(); sh.position.set(sx * 0.075, 0.68, 0.47); sh.rotation.set(0.5, 0, sx * 0.15); G.add(sh); arms.push({ sh, sx });
    sh.add(new THREE.Mesh(spine([V(0, 0, 0), V(sx * 0.01, -0.06, 0.01), V(sx * 0.012, -0.11, 0.0)], (u) => [0.017 - u * 0.006, 0.017 - u * 0.006], 8, 8), mLeg));
    const el = new THREE.Group(); el.position.set(sx * 0.012, -0.11, 0.0); el.rotation.x = -1.2; sh.add(el); arms[arms.length - 1].el = el;
    el.add(new THREE.Mesh(spine([V(0, 0, 0), V(0, -0.05, 0.005), V(0, -0.09, 0.01)], (u) => [0.011 - u * 0.004, 0.011 - u * 0.004], 8, 6), mLeg));
    [-0.25, 0, 0.25].forEach((a) => { const f = new THREE.Mesh(new THREE.ConeGeometry(0.0045, 0.045, 6), mLeg); f.position.set(Math.sin(a) * 0.01, -0.11, 0.01); f.rotation.set(Math.PI, 0, a); el.add(f); });
  });
  // ciclo del passo con cinematica inversa: in appoggio il piede resta fermo a terra mentre il corpo avanza
  // (scorre all'indietro nel riferimento del corpo), in volo si solleva e torna avanti; anca e ginocchio
  // si ricavano dalla posizione della caviglia (due segmenti), il metatarso si inclina con la fase.
  const cycle = o.cycle ?? 1.3, duty = 0.58, lift = 0.09, S = cycle * duty;  // S: corsa del piede in appoggio = avanzamento del corpo
  const L1 = Math.hypot(0.3, 0.1), L2 = Math.hypot(0.3, 0.07), L3 = Math.hypot(0.155, 0.035);
  const rT = Math.atan2(0.1, 0.3), rS = Math.atan2(-0.07, 0.3), rM = Math.atan2(0.035, 0.155);
  const sm = (x) => x * x * (3 - 2 * x);
  let ph = 0;
  const pose = () => {
    const bob = 0.012 * Math.cos(2 * ph + 0.6), hipY = 0.76 + bob;
    legs.forEach(({ hip, knee, ankle, ball, off }) => {
      hip.position.y = hipY;
      const u = (((ph + off) / (Math.PI * 2)) % 1 + 1) % 1;
      let bz, by, mA, toe;
      if (u < duty) {                                   // appoggio
        const k = u / duty;
        bz = 0.06 + S * (0.5 - k); by = -hipY + 0.009;
        mA = -0.05 + 0.75 * sm(Math.max(0, (k - 0.55) / 0.45));   // il tallone si alza prima dello stacco
        toe = Math.PI / 2;
      } else {                                          // volo
        const k = (u - duty) / (1 - duty);
        bz = 0.06 + S * (-0.5 + sm(k)); by = -hipY + 0.009 + lift * Math.sin(Math.PI * k);
        mA = 0.7 * (1 - sm(k)) + 0.05 * sm(k) + 0.35 * Math.sin(Math.PI * k);
        toe = Math.PI / 2 - 0.55 * Math.sin(Math.PI * Math.min(1, k * 1.2));
      }
      // caviglia dietro e sopra la "palla" del piede, inclinata di mA
      const az = bz - L3 * Math.sin(rM + mA), ay = by + L3 * Math.cos(rM + mA);
      let d = Math.hypot(az, ay); d = Math.min(d, L1 + L2 - 1e-3);
      const th = Math.atan2(az, -ay);                   // angolo dalla verticale verso l'avanti
      const al = Math.acos(Math.min(1, Math.max(-1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d))));
      const phT = th + al;                              // ginocchio in avanti
      const kz = L1 * Math.sin(phT), ky = -L1 * Math.cos(phT);
      const phS = Math.atan2(az - kz, -(ay - ky));
      const phM = Math.atan2(bz - az, -(by - ay));
      const R1 = phT - rT, R2 = phS - rS - R1, R3 = phM - rM - R1 - R2, R4 = toe - Math.PI / 2 - R1 - R2 - R3;
      hip.rotation.x = -R1; knee.rotation.x = -R2; ankle.rotation.x = -R3; ball.rotation.x = -R4;
    });
    trunk.position.y = bob; tailP.position.y = 0.77 + bob; neckP.position.y = 0.75 + bob;
    arms.forEach(({ sh, el, sx }) => { sh.position.y = 0.68 + bob; sh.rotation.x = 0.5 + 0.18 * Math.sin(ph + (sx > 0 ? Math.PI : 0)); el.rotation.x = -1.2 - 0.15 * Math.sin(ph + (sx > 0 ? Math.PI : 0) + 0.8); });
    // il corpo ondeggia sul piede d'appoggio; coda e collo controbilanciano
    trunk.rotation.z = 0.025 * Math.sin(ph); trunk.rotation.y = 0.02 * Math.sin(ph);
    tailP.rotation.y = -0.07 * Math.sin(ph - 0.5); tailP.rotation.x = -0.12 + 0.02 * Math.cos(2 * ph);
    neckP.rotation.y = 0.035 * Math.sin(ph + 0.4); neckP.rotation.x = -0.03 * Math.cos(2 * ph + 1.0);
  };
  G.userData.walk = (dist) => { ph = (dist / Math.max(1e-4, cycle * G.scale.x)) * Math.PI * 2; pose(); };
  G.userData.animate = (t) => { jawP.rotation.x = 0.05 + 0.04 * Math.max(0, Math.sin(t * 0.7)); head.rotation.z = Math.sin(t * 0.9) * 0.04; };
  G.userData.walk(0);
  return G;
}
