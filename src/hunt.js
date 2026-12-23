// Caccia del Dunkleosteus: percorso, animazioni (nuoto -> attacco -> nuoto) e banco che si apre.
// Tutto è funzione del tempo di scena h; i valori arrivano da data/ch5_paleo.py (SCENE.hunt).
import * as THREE from 'three';

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => x * x * (3 - 2 * x);

export class Hunt {
  constructor(cfg, dunk, rng, n) {
    this.c = cfg; this.dunk = dunk;
    this.curve = new THREE.CatmullRomCurve3(cfg.path.map((p) => new THREE.Vector3(p[1], p[2], p[3])), false, 'centripetal');
    const S = cfg.school;
    this.fish = Array.from({ length: n }, () => ({ a: rng() * Math.PI * 2, r: S.r[0] + rng() * (S.r[1] - S.r[0]), y: (rng() - 0.5) * S.height, w: 0.35 + rng() * 0.2, o: [(rng() - 0.5) * 1.6, (rng() - 0.5) * 1.6] }));
    this.p = new THREE.Vector3(); this.q = new THREE.Vector3(); this.m = new THREE.Vector3(); this.away = new THREE.Vector3();
    this.dir = new THREE.Vector3(); this.mat = new THREE.Matrix4(); this.quat = new THREE.Quaternion(); this.eu = new THREE.Euler();
    this.one = new THREE.Vector3(1, 1, 1);
  }
  // posizione sul percorso al tempo h
  at(h, out) {
    const P = this.c.path, n = P.length - 1;
    let i = 0; while (i < n - 1 && h > P[i + 1][0]) i++;
    const u = clamp01((h - P[i][0]) / (P[i + 1][0] - P[i][0]));
    return this.curve.getPoint((i + u) / n, out);
  }
  heading(h) { this.at(h + 0.12, this.q); this.at(h - 0.12, this.p); this.q.sub(this.p); return Math.atan2(this.q.x, this.q.z); }
  mouth(h, out) { const yaw = this.heading(h), L = this.c.length * 0.4; this.at(h, out); out.x += Math.sin(yaw) * L; out.z += Math.cos(yaw) * L; return out; }

  update(h, school) {
    const c = this.c, d = this.dunk;
    const yaw = this.heading(h);
    let turn = this.heading(h + 0.35) - this.heading(h - 0.35); turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    this.at(h, d.position); d.scale.setScalar(c.length / 6); // il modello è adattato al segnaposto lungo 6
    d.rotation.order = 'YXZ';
    d.rotation.set(0, yaw, -turn * 0.45); // si inclina nelle virate
    const swim = h * c.swim_rate;
    if (d.userData.blend) {
      const dur = d.userData.clipDuration('Attack'), a = h - c.attack_at;
      const w = smooth(clamp01(a / c.blend)) * smooth(clamp01((dur - a) / c.blend));
      d.userData.blend([['Swim', swim, 1 - w], ['Attack', Math.min(dur - 1e-3, Math.max(0, a)), w]]);
    } else d.userData.animate(h, 0.5);
    this._school(h, school);
  }

  _school(h, mesh) {
    const C = this.c.school.center, K = this.c.scatter;
    const mouths = [];
    for (let k = 0; k < 8; k++) mouths.push(this.mouth(h - k * 0.22, new THREE.Vector3()));
    this.fish.forEach((f, i) => {
      const ang = f.a + h * f.w;
      const x = C[0] + Math.cos(ang) * f.r + f.o[0], z = C[2] + Math.sin(ang) * f.r * 0.7 + f.o[1], y = C[1] + f.y + Math.sin(h + i) * 0.2;
      // spinta: il passaggio più vicino del predatore negli ultimi istanti, che poi si attenua
      let best = 0; this.away.set(0, 0, 0);
      for (let k = 0; k < mouths.length; k++) {
        const m = mouths[k], dx = x - m.x, dy = y - m.y, dz = z - m.z, dist = Math.hypot(dx, dy, dz);
        const near = clamp01(1 - dist / K.radius), w = smooth(near) * Math.exp(-k * 0.22 / K.memory) * clamp01(k / 1.5 + 0.35);
        if (w > best) { best = w; this.away.set(dx, dy, dz).divideScalar(Math.max(0.2, dist)); }
      }
      this.dir.set(-Math.sin(ang), 0, Math.cos(ang) * 0.7).normalize().lerp(this.away, clamp01(best * 1.6)).normalize();
      this.p.set(x, y, z).addScaledVector(this.away, best * K.push);
      const wig = Math.sin(h * (8 + best * 14) + i) * (0.15 + best * 0.2);
      this.eu.set(-Math.asin(Math.max(-0.7, Math.min(0.7, this.dir.y))), Math.atan2(this.dir.x, this.dir.z) + wig, 0, 'YXZ');
      this.quat.setFromEuler(this.eu);
      this.mat.compose(this.p, this.quat, this.one);
      mesh.setMatrixAt(i, this.mat);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }
}
