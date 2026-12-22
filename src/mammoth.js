// Mammut lanoso ricavato dal modello dell'elefante africano: orecchie e coda ridotte, cranio a cupola,
// gobba sulle spalle, groppa discendente, zanne lunghe e ricurve, pelle scura e pelliccia a ciuffi.
// Tutto è modificato nella posa di riposo, quindi le clip dello scheletro continuano a funzionare.
import * as THREE from 'three';
import { mulberry32 } from './rng.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const gauss = (p, c, s) => Math.exp(-(((p.x - c[0]) / s[0]) ** 2 + ((p.y - c[1]) / s[1]) ** 2 + ((p.z - c[2]) / s[2]) ** 2));

function sampler(map) {
  const im = map?.image; if (!im) return () => 0;
  const c = document.createElement('canvas'); c.width = c.height = 1024;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, 1024, 1024);
  const d = g.getImageData(0, 0, 1024, 1024).data, uv = new THREE.Vector2(); map.updateMatrix();
  return (u, v) => {
    uv.set(u, v).applyMatrix3(map.matrix);
    const x = Math.min(1023, Math.floor((((uv.x % 1) + 1) % 1) * 1024)), y = Math.min(1023, Math.floor((((uv.y % 1) + 1) % 1) * 1024)), i = (y * 1024 + x) * 4;
    return (0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]) / 255;
  };
}

export function mammothize(root, C) {
  if (!root || root.userData.mammoth) return;
  root.userData.mammoth = true;
  const meshes = []; root.traverse((o) => { if (o.isSkinnedMesh) meshes.push(o); });
  // riquadro del modello originale in metri (x lato, y alto, z avanti) e passaggio dagli attributi a quelle misure
  const box = new THREE.Box3();
  meshes.forEach((m) => { const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) box.expandByPoint(V(p.getX(i), p.getY(i), p.getZ(i))); });
  const k = (C.box[1][1] - C.box[0][1]) / (box.max.y - box.min.y), c0 = box.getCenter(V(0, 0, 0));
  const c1 = V(...C.box[0]).add(V(...C.box[1])).multiplyScalar(0.5);
  const toM = (v) => v.sub(c0).multiplyScalar(k).add(c1), fromM = (v) => v.sub(c1).divideScalar(k).add(c0);
  const body = meshes.reduce((a, b) => (a.geometry.attributes.position.count > b.geometry.attributes.position.count ? a : b));
  let fur = null;
  meshes.forEach((mesh) => {
    const g = mesh.geometry.clone(), P = g.attributes.position, n = P.count, uv = g.attributes.uv;
    const SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, names = mesh.skeleton.bones.map((b) => b.name);
    const weight = (i, re) => { let w = 0; for (let j = 0; j < 4; j++) if (re.test(names[SI.getComponent(i, j)])) w += SW.getComponent(i, j); return w; };
    const lum = mesh === body ? sampler(mesh.material.map) : () => 0;
    const pts = [], orig = [], tusk = new Uint8Array(n), ear = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const p = toM(V(P.getX(i), P.getY(i), P.getZ(i)));
      const s = Math.sign(p.x) || 1;
      orig.push(p.clone());
      ear[i] = weight(i, /ear_/);
      tusk[i] = mesh === body && p.z > 2.55 && p.z < 3.5 && p.y > 1.65 && p.y < 2.3 && Math.abs(p.x) > 0.16 && uv && lum(uv.getX(i), uv.getY(i)) > 0.47 ? 1 : 0;
      if (tusk[i]) {
        // dalla zanna corta e quasi dritta alla curva del mammut: si sposta l'asse e si ingrossa la sezione
        const u = Math.min(1, Math.max(0, (p.z - 2.55) / 0.82));
        const old = V(s * (0.27 + 0.23 * u), 2.14 - 0.3 * u, 2.55 + 0.82 * u);
        const curve = new THREE.CubicBezierCurve3(V(s * 0.27, 2.14, 2.55), V(s * 0.62, 0.75, 3.25), V(s * 1.15, 0.55, 4.55), V(s * 0.22, 1.75, 4.75));
        p.sub(old).multiplyScalar(1.45 - 0.55 * u).add(curve.getPoint(u));
      } else {
        const e = sm(0.15, 0.7, ear[i]);
        if (e > 0) p.lerp(V(s * 0.5, 2.85, 2.1).add(p.clone().sub(V(s * 0.5, 2.85, 2.1)).multiplyScalar(0.36)), e);
        const t = sm(0.2, 0.8, weight(i, /tail_/));
        if (t > 0) p.lerp(V(0, 2.55, -1.45).add(p.clone().sub(V(0, 2.55, -1.45)).multiplyScalar(0.55)), t);
        p.y += 0.34 * gauss(p, [0, 3.3, 2.35], [0.55, 0.45, 0.45]);      // cupola del cranio
        p.y += 0.42 * gauss(p, [0, 3.1, 1.15], [0.8, 0.55, 0.6]);        // gobba
        p.y -= 0.55 * sm(0, 1, (0.7 - p.z) / 2.0) * sm(1.5, 2.9, p.y);    // groppa discendente
      }
      pts.push(p);
    }
    const out = new Float32Array(n * 3), v = V(0, 0, 0);
    pts.forEach((p, i) => { fromM(v.copy(p)); out.set([v.x, v.y, v.z], i * 3); });
    g.setAttribute('position', new THREE.BufferAttribute(out, 3));
    // via i triangoli che lo spostamento delle zanne stira fra zanna e bocca
    const kept = [], old = g.index;
    for (let t = 0; t < old.count; t += 3) {
      const q = [old.getX(t), old.getX(t + 1), old.getX(t + 2)];
      const torn = q.some((i) => tusk[i]) && !q.every((i) => tusk[i]) && q.some((i, j) => { const h = q[(j + 1) % 3], d = pts[i].distanceTo(pts[h]); return d > 0.14 && d > 2.5 * orig[i].distanceTo(orig[h]); });
      if (!torn) kept.push(...q);
    }
    g.setIndex(kept);
    // normali lisce anche attraverso le cuciture UV (vertici nella stessa posizione)
    const idx = g.index, sum = new Map(), key = (i) => `${pts[i].x.toFixed(3)},${pts[i].y.toFixed(3)},${pts[i].z.toFixed(3)}`;
    const a = V(0, 0, 0), b = V(0, 0, 0);
    for (let t = 0; t < idx.count; t += 3) {
      const [i0, i1, i2] = [idx.getX(t), idx.getX(t + 1), idx.getX(t + 2)];
      const fn = a.subVectors(pts[i1], pts[i0]).cross(b.subVectors(pts[i2], pts[i0]));
      [i0, i1, i2].forEach((i) => { const kk = key(i); if (!sum.has(kk)) sum.set(kk, V(0, 0, 0)); sum.get(kk).add(fn); });
    }
    const nor = pts.map((_, i) => (sum.get(key(i)) || V(0, 1, 0)).clone().normalize());
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nor.flatMap((q) => [q.x, q.y, q.z])), 3));
    g.deleteAttribute('tangent');
    mesh.geometry = g;
    if (mesh === body) {
      mesh.material = mesh.material.clone(); mesh.material.roughness = 0.95; mesh.material.normalMap = null; mesh.material.roughnessMap = null;
      // tinta bruna sulla pelle; le zanne (colore di vertice) restano avorio
      const col = new Float32Array(n * 3), skin = new THREE.Color(...C.skin), ivory = new THREE.Color(...C.ivory);
      for (let i = 0; i < n; i++) (tusk[i] ? ivory : skin).toArray(col, i * 3);
      g.setAttribute('color', new THREE.BufferAttribute(col, 3)); mesh.material.vertexColors = true; mesh.material.color.set('#ffffff');
      fur = buildFur(mesh, pts, nor, tusk, ear, fromM, C);
    }
  });
  if (fur) body.parent.add(fur);
}

// ciuffi: nastri affusolati che seguono la pelle e ricadono; ogni ciuffo copia i pesi del vertice da cui nasce
function buildFur(body, pts, nor, tusk, ear, fromM, C) {
  const g = body.geometry, idx = g.index, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, r = mulberry32(1799);
  const names = body.skeleton.bones.map((b) => b.name);
  const area = new Float32Array(idx.count / 3); let tot = 0;
  const a = V(0, 0, 0), b = V(0, 0, 0);
  for (let t = 0; t < area.length; t++) {
    const [i0, i1, i2] = [idx.getX(t * 3), idx.getX(t * 3 + 1), idx.getX(t * 3 + 2)];
    tot += a.subVectors(pts[i1], pts[i0]).cross(b.subVectors(pts[i2], pts[i0])).length(); area[t] = tot;
  }
  const pos = [], norm = [], col = [], si = [], sw = [], ind = [];
  const tones = C.fur.map((h) => new THREE.Color(h));
  for (let s = 0; s < C.strands; s++) {
    const x = r() * tot; let lo = 0, hi = area.length - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (area[m] < x) lo = m + 1; else hi = m; }
    const tri = [idx.getX(lo * 3), idx.getX(lo * 3 + 1), idx.getX(lo * 3 + 2)];
    let u = r(), v = r(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
    const root = pts[tri[0]].clone().multiplyScalar(1 - u - v).addScaledVector(pts[tri[1]], u).addScaledVector(pts[tri[2]], v);
    const src = tri[u > 0.5 ? 1 : v > 0.5 ? 2 : 0];
    if (tri.some((i) => tusk[i])) continue;
    if (root.y < 0.28 || root.z > 3.9 || (Math.abs(root.x) > 0.25 && root.distanceTo(V(Math.sign(root.x) * 0.45, 2.55, 2.72)) < 0.2)) continue; // piedi, punta della proboscide, occhi
    const N = nor[src], trunk = [0, 1, 2, 3].some((j) => SW.getComponent(src, j) > 0.4 && /trunk/.test(names[SI.getComponent(src, j)]));
    // lunghezza: corta su proboscide e testa, lunga su gola, fianchi bassi e ventre
    const low = sm(2.7, 1.6, root.y) * sm(0.7, 1.4, root.y);
    let len = 0.2 + 0.42 * low * (1 - 0.3 * r());
    if (trunk) len = 0.09; else if (ear[src] > 0.3) len = 0.08; else if (root.y > 2.5 && root.z > 2.2) len = 0.14;
    len *= 0.7 + 0.6 * r();
    // direzione: un poco fuori dalla pelle, poi giù per gravità e indietro
    const down = V((r() - 0.5) * 0.35, -1, -0.25 + (r() - 0.5) * 0.35);
    down.addScaledVector(N, -down.dot(N) * 0.8).normalize();
    const p0 = root.clone().addScaledVector(N, -0.01);
    const p1 = p0.clone().addScaledVector(N, len * 0.22).addScaledVector(down, len * 0.5);
    const p2 = p1.clone().addScaledVector(N, len * 0.05).add(V(0, -len * 0.5, -len * 0.06));
    const side = V(0, 0, 0).crossVectors(down, N).normalize().multiplyScalar(0.016 + 0.012 * r());
    const tone = tones[Math.floor(r() * tones.length)], base = pos.length / 3;
    [[p0.clone().add(side), 0.6], [p0.clone().sub(side), 0.6], [p1.clone().addScaledVector(side, 0.55), 0.95], [p1.clone().addScaledVector(side, -0.55), 0.95], [p2, 1.35]].forEach(([p, shade]) => {
      fromM(p); pos.push(p.x, p.y, p.z); norm.push(N.x, N.y, N.z); col.push(tone.r * shade, tone.g * shade, tone.b * shade);
      for (let j = 0; j < 4; j++) { si.push(SI.getComponent(src, j)); sw.push(SW.getComponent(src, j)); }
    });
    ind.push(base, base + 1, base + 2, base + 1, base + 3, base + 2, base + 2, base + 3, base + 4);
  }
  const f = new THREE.BufferGeometry();
  f.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  f.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  f.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  f.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  f.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  f.setIndex(ind);
  const mesh = new THREE.SkinnedMesh(f, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, side: THREE.DoubleSide }));
  mesh.position.copy(body.position); mesh.quaternion.copy(body.quaternion); mesh.scale.copy(body.scale);
  mesh.bind(body.skeleton, body.bindMatrix);
  mesh.frustumCulled = false;
  return mesh;
}
