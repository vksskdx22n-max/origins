// Uscita dall'acqua: nuoto -> passo alto sulla riva -> sosta a fauci aperte.
// Tutto è funzione del tempo di scena h; percorso e tempi arrivano da data/ch5_paleo.py (SCENE.croc).
import * as THREE from 'three';

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };

export class Croc {
  constructor(cfg, obj, ground) {
    this.c = cfg; this.o = obj; this.ground = ground;
    obj.position.set(0, 0, 0); obj.rotation.set(0, 0, 0); obj.scale.setScalar(1); obj.updateMatrixWorld(true);
    const size = new THREE.Box3().setFromObject(obj).getSize(new THREE.Vector3());
    this.scale = cfg.length / Math.max(size.x, size.z);
    obj.scale.setScalar(this.scale);
    this.lift = 0; this.vNat = this._walkSpeed(); this.vWalk = this.vNat * cfg.walk_rate;
  }
  // velocità propria della clip: corsa avanti-indietro di una mano / durata dell'appoggio (così i piedi non scivolano)
  _walkSpeed() {
    const o = this.o; let hand = null;
    o.traverse((n) => { if (!hand && /^Manus\.?L_/.test(n.name)) hand = n; });
    if (!hand || !o.userData.blend) return this.c.walk_speed;
    const d = o.userData.clipDuration('Walk_HighWalk'), v = new THREE.Vector3(); let lo = 1e9, hi = -1e9, low = 1e9;
    for (let i = 0; i < 40; i++) { o.userData.blend([['Walk_HighWalk', (d * i) / 40, 1]]); o.updateMatrixWorld(true); hand.getWorldPosition(v); lo = Math.min(lo, v.z); hi = Math.max(hi, v.z); low = Math.min(low, v.y); }
    this.lift = -low + this.c.sole; // l'origine del gruppo non è sotto le zampe
    return ((hi - lo) / (d * this.c.duty));
  }
  // distanza percorsa (0 = partenza): nuoto a velocità costante, poi passo, con arresto morbido
  dist(h) {
    const c = this.c;
    if (h <= c.walk_at) return c.swim_speed * h;
    const T = c.stop_at - c.walk_at, u = Math.min(h - c.walk_at, T), ease = 0.8;
    const brake = Math.max(0, u - (T - ease));
    return c.swim_speed * c.walk_at + this.vWalk * (u - (brake * brake) / (2 * ease));
  }
  update(h) {
    const c = this.c, o = this.o, s = this.dist(h), yaw = Math.atan2(c.dir[0], c.dir[1]);
    const x = c.start[0] + Math.sin(yaw) * s, z = c.start[1] + Math.cos(yaw) * s;
    const L = c.length * 0.3, gF = this.ground(x + Math.sin(yaw) * L, z + Math.cos(yaw) * L), gB = this.ground(x - Math.sin(yaw) * L, z - Math.cos(yaw) * L);
    const wade = smooth((h - c.walk_at + 0.6) / 2.2), land = (gF + gB) / 2 + this.lift;
    const afloat = c.swim_y + this.lift; // in acqua il fondo non conta: sporgono solo testa e dorso
    o.position.set(x, afloat + (land - afloat) * wade, z);
    o.rotation.set(-Math.atan2(gF - gB, 2 * L) * wade, yaw, 0, 'YXZ');
    const toWalk = smooth((h - c.walk_at) / c.blend), toIdle = smooth((h - c.stop_at + 0.5) / 0.9);
    o.userData.blend?.([
      ['Swim', h, 1 - toWalk],
      ['Walk_HighWalk', Math.max(0, s - c.swim_speed * c.walk_at) / this.vNat, toWalk * (1 - toIdle)],
      ['Idle_Bask_Gape', c.gape_from + Math.max(0, h - c.stop_at), toWalk * toIdle],
    ]);
  }
}
