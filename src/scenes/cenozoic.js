// Capitolo 8 — Cenozoico. Riusa la terraferma e il mare del capitolo 6 e aggiunge: erba della steppa, neve,
// Basilosaurus, Paraceratherium, mammut (sagome provvisorie finché mancano i modelli) e l'ominide che si alza.
import * as THREE from 'three';
import { MesoScene } from './meso.js';
import { falling } from './impact.js';
import { mulberry32 } from '../rng.js';
import { creature, plantParts, modelTemplate } from '../models.js';
import { mammothize } from '../mammoth.js';
import { shadowsOn } from '../shadows.js';
import { skin, spine, profile } from '../creatures_meso.js';

const C3 = (h) => new THREE.Color(h);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const std = (color, rough = 0.9) => new THREE.MeshStandardMaterial({ color, roughness: rough });

// segmento affusolato tra due punti, con estremità arrotondate
function limb(a, b, ra, rb, m) {
  const g = new THREE.Group(), d = b.clone().sub(a), len = d.length();
  const c = new THREE.Mesh(new THREE.CylinderGeometry(rb, ra, len, 12, 1, true), m);
  c.position.copy(a).addScaledVector(d, 0.5); c.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
  const s0 = new THREE.Mesh(new THREE.SphereGeometry(ra, 12, 8), m); s0.position.copy(a);
  const s1 = new THREE.Mesh(new THREE.SphereGeometry(rb, 12, 8), m); s1.position.copy(b);
  g.add(c, s0, s1);
  return g;
}

// quadrupede provvisorio (muso verso +z, lungo circa `len`); zampe con perno all'anca
function quadruped(len, o) {
  const G = new THREE.Group(), k = len / 6, m = std(o.color);
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), m);
  body.scale.set(1.05 * k, 1.15 * k, 1.9 * k); body.position.set(0, o.hip * k, 0); G.add(body);
  G.add(limb(V(0, (o.hip + 0.3) * k, 1.4 * k), V(0, o.headY * k, (1.6 + o.neck) * k), 0.65 * k, 0.38 * k, m));
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.55 * k, 16, 12), m);
  head.scale.set(0.85, 1, 1.15); head.position.set(0, o.headY * k, (1.8 + o.neck) * k); G.add(head);
  const legs = [[1, 1.1, 0], [-1, 1.1, Math.PI], [1, -1.1, Math.PI * 1.5], [-1, -1.1, Math.PI * 0.5]].map(([sx, z, ph]) => {
    const p = new THREE.Group(); p.position.set(sx * 0.6 * k, (o.hip - 0.2) * k, z * k);
    p.add(limb(V(0, 0, 0), V(0, -(o.hip - 0.35) * k, 0), 0.36 * k, 0.24 * k, m)); G.add(p); return { p, ph };
  });
  if (o.trunk) {
    const z = (1.8 + o.neck) * k;
    G.add(new THREE.Mesh(spine([V(0, o.headY * k, z + 0.4 * k), V(0, (o.headY - 0.9) * k, z + 0.75 * k), V(0, (o.headY - 1.9) * k, z + 0.55 * k)], (u) => [0.24 * k * (1 - u * 0.65), 0.24 * k * (1 - u * 0.65)], 20, 10), m));
    [-1, 1].forEach((s) => G.add(new THREE.Mesh(spine([V(s * 0.3 * k, (o.headY - 0.4) * k, z + 0.3 * k), V(s * 0.55 * k, (o.headY - 1.5) * k, z + 1.1 * k), V(s * 0.2 * k, (o.headY - 0.9) * k, z + 1.8 * k)], (u) => [0.09 * k * (1 - u * 0.8), 0.09 * k * (1 - u * 0.8)], 24, 8), std('#e0d4b8', 0.5))));
  }
  G.userData.walk = (d, cycle) => legs.forEach(({ p, ph }) => { p.rotation.x = Math.sin((d / cycle) * 6.28318 + ph) * 0.32; });
  return G;
}

// Basilosaurus: corpo serpentiforme, testa allungata, pinne, piccole zampe posteriori, coda orizzontale
function basilosaurus(len) {
  const G = new THREE.Group(), k = len / 16;
  const m = skin('#26343c', '#a8b4b0', { spots: 0.1, scale: 3, y0: -0.5 * k, y1: 0.3 * k, rough: 0.55 });
  const pts = [[-8, 0], [-6, 0], [-3.5, 0], [-0.5, 0], [2.5, 0], [4.8, 0.05], [6.2, 0], [8, -0.1]].map(([z, y]) => V(0, y * k, z * k));
  const prof = profile([[0, 0.06, 0.05], [0.14, 0.24, 0.26], [0.4, 0.6, 0.66], [0.62, 0.78, 0.82], [0.75, 0.58, 0.6], [0.84, 0.5, 0.52], [0.92, 0.26, 0.24], [1, 0.05, 0.05]].map(([u, a, b]) => [u, a * k, b * k]));
  const body = new THREE.Mesh(spine(pts, prof, 100, 20), m); G.add(body);
  const fin = (pts2, x, y, z, ry, rz) => {
    const s = new THREE.Shape(); s.moveTo(0, 0); pts2.forEach(([a, b, c, d]) => s.quadraticCurveTo(a * k, b * k, c * k, d * k));
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.06 * k, bevelEnabled: false }); g.rotateX(Math.PI / 2);
    const f = new THREE.Mesh(g, std('#2a383e', 0.55)); f.position.set(x * k, y * k, z * k); f.rotation.set(0, ry, rz); G.add(f); return f;
  };
  fin([[0.9, 0.2, 1.7, -0.9], [0.7, -0.9, 0, -0.7]], 0.55, -0.35, 3.4, 0, -0.45);
  fin([[0.9, 0.2, 1.7, -0.9], [0.7, -0.9, 0, -0.7]], -0.55, -0.35, 3.4, Math.PI, -0.45);
  // zampette posteriori: raccolte in un gruppo che segue l'onda del corpo, altrimenti si staccano
  const hind = new THREE.Group(); G.add(hind);
  [-1, 1].forEach((s) => hind.add(limb(V(s * 0.45 * k, -0.4 * k, -3.6 * k), V(s * 0.8 * k, -0.9 * k, -4.1 * k), 0.12 * k, 0.04 * k, std('#3a4a50', 0.6))));
  const tail = new THREE.Group();
  [-1, 1].forEach((s) => { const sh = new THREE.Shape(); sh.moveTo(0, 0.2 * k); sh.quadraticCurveTo(s * 0.9 * k, -0.2 * k, s * 1.5 * k, -1.0 * k); sh.quadraticCurveTo(s * 0.6 * k, -0.7 * k, 0, -0.6 * k);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.05 * k, bevelEnabled: false }); g.rotateX(Math.PI / 2); tail.add(new THREE.Mesh(g, std('#26343c', 0.55))); });
  tail.position.set(0, 0, -7.8 * k); G.add(tail);
  [-1, 1].forEach((s) => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.06 * k, 10, 8), std('#050505', 0.1)); e.position.set(s * 0.45 * k, 0.12 * k, 5.9 * k); G.add(e); });
  // nuoto: onda verticale che cresce verso la coda (applicata nel vertex shader, coda compresa)
  const uT = { value: 0 }, amp = 0.55 * k;
  const wave = (z, t) => Math.sin(z * (0.55 / k) + t * 3.0) * amp * Math.pow(Math.min(1, Math.max(0, (6 * k - z) / (14 * k))), 2);
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    prev?.call(m, sh, r); sh.uniforms.uSwim = uT;
    sh.vertexShader = 'uniform float uSwim;\n' + sh.vertexShader.replace('#include <project_vertex>',
      `transformed.y += sin(position.z * ${(0.55 / k).toFixed(4)} + uSwim * 3.0) * ${amp.toFixed(4)} * pow(clamp((${(6 * k).toFixed(3)} - position.z) / ${(14 * k).toFixed(3)}, 0.0, 1.0), 2.0);\n#include <project_vertex>`);
  };
  m.customProgramCacheKey = () => 'basilo';
  G.userData.animate = (t) => { uT.value = t; hind.position.y = wave(-3.75 * k, t); tail.position.y = wave(-7.8 * k, t); tail.rotation.x = Math.cos(-7.8 * k * (0.55 / k) + t * 3.0) * 0.25; };
  return G;
}

// ominide: sagoma simbolica che passa da quattro appoggi alla stazione eretta (p da 0 a 1)
function hominin(h) {
  const G = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: '#1a0f0a', roughness: 1 });
  const parts = new THREE.Group(); G.add(parts);
  const L = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  // [accovacciato, eretto] in unità di altezza, piano x-y (profilo verso +x)
  const J = { hip: [[-0.18, 0.34], [0, 0.48]], chest: [[0.12, 0.45], [0.03, 0.75]], head: [[0.34, 0.52], [0.08, 0.92]],
    knee: [[-0.02, 0.2], [0.04, 0.25]], foot: [[-0.14, 0.02], [0, 0.02]], elbow: [[0.2, 0.24], [0.04, 0.55]], hand: [[0.24, 0.02], [0.11, 0.37]] };
  let last = -1;
  G.userData.pose = (p) => {
    if (Math.abs(p - last) < 0.002) return; last = p;
    parts.children.forEach((c) => c.traverse((o) => o.geometry?.dispose())); parts.clear();
    const q = (n, dx = 0, z = 0) => { const [x, y] = L(J[n][0], J[n][1], p); return V((x + dx) * h, y * h, z * h); };
    parts.add(limb(q('hip'), q('chest'), 0.085 * h, 0.115 * h, m), limb(q('chest'), q('head'), 0.05 * h, 0.042 * h, m));
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.072 * h, 16, 12), m); head.position.copy(q('head', 0.02)); head.scale.set(1.15, 1, 0.95); parts.add(head);
    [-1, 1].forEach((s) => {
      const d = s * 0.05 * p;
      parts.add(limb(q('hip', 0, s * 0.06), q('knee', d, s * 0.07), 0.06 * h, 0.038 * h, m), limb(q('knee', d, s * 0.07), q('foot', d * 1.6, s * 0.075), 0.038 * h, 0.022 * h, m),
        limb(q('foot', d * 1.6, s * 0.075), q('foot', d * 1.6 + 0.08, s * 0.075), 0.022 * h, 0.018 * h, m),
        limb(q('chest', 0, s * 0.13), q('elbow', -d, s * 0.15), 0.042 * h, 0.028 * h, m), limb(q('elbow', -d, s * 0.15), q('hand', -d * 1.5, s * 0.15), 0.028 * h, 0.018 * h, m));
    });
  };
  G.userData.pose(0);
  return G;
}

export class CenozoicScene extends MesoScene {
  constructor(data, preset, cfg) {
    super(data, preset, cfg);
    const S = this.sets[0], r = mulberry32(cfg.seed + 8);
    // erba: ciuffi di lame piegate, istanziati nelle zone aperte
    const G = cfg.grass, blade = [];
    for (let i = 0; i < 7; i++) {
      const a = r() * 6.28, d = r() * 0.12, x = Math.cos(a) * d, z = Math.sin(a) * d, b = (r() - 0.5) * 0.5, c = (r() - 0.5) * 0.5, h = 0.6 + r() * 0.5;
      blade.push(x - 0.012, 0, z, x + 0.012, 0, z, x + b, h, z + c);
    }
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(blade, 3));
    bg.setAttribute('normal', new THREE.Float32BufferAttribute(blade.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    this.grassMat = new THREE.MeshStandardMaterial({ color: cfg.steppe_tint.grass, roughness: 1, side: THREE.DoubleSide });
    this.grass = new THREE.Group();
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = V(0, 0, 0), s = V(0, 0, 0);
    G.at.forEach(([cx, cz, count]) => {
      const n = this.n(count), im = new THREE.InstancedMesh(bg, this.grassMat, n);
      for (let i = 0; i < n; i++) {
        const a = r() * 6.2832, d = Math.pow(r(), 0.75) * G.radius, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
        q.setFromAxisAngle(V(0, 1, 0), r() * 6.28);
        const h = G.height * (0.6 + r() * 0.9);
        im.setMatrixAt(i, m4.compose(v.set(x, this.hAt(x, z) - 0.02, z), q, s.set(h, h, h)));
      }
      im.computeBoundingSphere(); im.receiveShadow = true; this.grass.add(im);
    });
    S.add(this.grass);
    // felci della rinascita, attorno al piccolo mammifero (solo dietro e ai lati)
    const F = cfg.fern_ring;
    this.ferns = new THREE.Group();
    ['fern_p', 'fern_s'].forEach((id) => {
      const parts = plantParts(id); if (!parts) return;
      const list = Array.from({ length: F.count / 2 }, () => {
        const a = Math.PI * (0.75 + r() * 1.3), d = F.r0 + r() * (F.r1 - F.r0), x = F.at[0] + Math.cos(a) * d, z = F.at[1] + Math.sin(a) * d;
        return [x, this.hAt(x, z) - 0.02, z, 0.2 + r() * 0.3, r() * 6.28];
      });
      parts.forEach(({ g, m }) => {
        const im = new THREE.InstancedMesh(g, m, list.length);
        list.forEach(([x, y, z, h, yaw], i) => { q.setFromAxisAngle(V(0, 1, 0), yaw); im.setMatrixAt(i, m4.compose(v.set(x, y, z), q, s.set(h, h, h))); });
        im.computeBoundingSphere(); im.receiveShadow = true; this.ferns.add(im);
      });
    });
    S.add(this.ferns);
    this.snow = falling(this.n(cfg.snow), r, { box: [40, 16, 40], vel: [0.9, -1.1, 0.3], size: 0.07, color: '#f4f8ff' });
    S.add(this.snow);
    // animali
    mammothize(modelTemplate('mammoth'), cfg.mammoth_fur);
    const herd = (id, C, o) => C.off.map((off, i) => {
      const c = creature(id, () => quadruped(C.len, o), { phase: i * 0.31 });
      c.userData.off = off; c.scale.multiplyScalar(C.scale[i]); shadowsOn(c, true, true); S.add(c); return c;
    });
    this.paras = herd('paraceratherium', cfg.para, { color: '#8a7a68', hip: 2.6, headY: 4.4, neck: 1.6 });
    this.mammoths = herd('mammoth', cfg.mammoth, { color: '#3c2a1e', hip: 2.1, headY: 3.2, neck: 0.1, trunk: true });
    this.hom = hominin(cfg.hominin.height); shadowsOn(this.hom, true, true); S.add(this.hom);
    this.basilo = basilosaurus(cfg.basilo.len); this.sets[1].add(this.basilo);
  }

  _herd(list, C, on, x, s) {
    list.forEach((c) => {
      c.visible = on > 0.01; if (!c.visible) return;
      const [dx, dz] = c.userData.off, px = C.at[0] + x + dx, pz = C.at[1] + dz;
      c.position.set(px, this.hAt(px, pz) - 0.05, pz); c.rotation.y = Math.PI / 2;
      const u = c.userData;
      if (u.clipDuration) u.animate((px / (C.cycle_m * c.scale.x)) * u.clipDuration()); else u.walk?.(px + dx, C.cycle_m);
    });
  }

  update(s, t, camera, pixelRatio, bufferHeight) {
    // del capitolo 6 restano terreno, cielo, mare: gli animali mesozoici sono tutti spenti dai dati
    super.update(s, t, camera, pixelRatio, bufferHeight);
    const pr = bufferHeight / this.cfg.point_ref_height;
    if (this.cur === 1) {
      const B = this.cfg.basilo, k = s.z_basilo_p;
      this.ichthys.forEach((c) => { c.visible = false; }); this.plio.visible = false; this.ammos.forEach((a) => { a.visible = false; });
      this.basilo.visible = s.z_basilo > 0.01;
      this.basilo.position.set(...B.from).lerp(V(...B.to), k);
      this.basilo.rotation.set(0, Math.atan2(B.to[0] - B.from[0], B.to[2] - B.from[2]), 0);
      this.basilo.userData.animate(t);
      return;
    }
    this.mammal.visible = s.z_mam > 0.01;
    if (this.mammal.visible) {
      const [KX, KZ] = this.Z.cretaceous, x = KX + s.z_mam_x, z = KZ + 7;
      this.mammal.position.set(x, this.hAt(x, z) - 0.002, z); this.mammal.rotation.y = Math.PI / 2;
      this.mammal.scale.setScalar(4);
      this.mammal.userData.walk?.(s.z_mam_x); this.mammal.userData.animate(t);
      this.mammalEyes.forEach((e) => { e.visible = false; });
    }
    this._herd(this.paras, this.cfg.para, s.z_para, s.z_para_x, s);
    this._herd(this.mammoths, this.cfg.mammoth, s.z_mammoth, s.z_mammoth_x, s);
    this.ferns.visible = s.z_mam > 0.01;
    this.grass.visible = s.z_grass > 0.01;
    this.grassMat.color.set(this.cfg.steppe_tint.grass).lerp(C3(this.cfg.steppe_tint.frost), s.z_frost);
    this.plants.visible = s.z_grass < 0.9; this.veg.visible = s.z_grass < 0.9;
    this.snow.visible = s.z_snow > 0.01;
    const su = this.snow.material.uniforms;
    su.uOp.value = s.z_snow; su.uTime.value = t; su.uPR.value = pr; su.uOrigin.value.set(camera.position.x, s.look_y + 4, camera.position.z - 14);
    this.hom.visible = s.z_hom > 0.01;
    if (this.hom.visible) {
      const [x, z] = this.cfg.hominin.at;
      this.hom.position.set(x, this.hAt(x, z), z); this.hom.userData.pose(s.z_stand);
    }
  }
}
