// Ombre del sole: shadow map ortogonale che segue l'inquadratura (alta risoluzione dove guarda la camera)
// e campionamento PCF per gli shader personalizzati (terreno), che non usano le luci di three.js.
import * as THREE from 'three';

export const SHADOW_PARS = /* glsl */ `
  #include <packing>
  uniform sampler2D uShadowMap; uniform mat4 uShadowMat; uniform float uShadowOn, uShadowTexel, uShadowDark;
  float sunShadow(vec3 w) {
    if (uShadowOn < 0.5) return 1.0;
    vec4 sc = uShadowMat * vec4(w, 1.0); sc.xyz /= sc.w;
    vec2 e = min(sc.xy, 1.0 - sc.xy);
    if (e.x < 0.0 || e.y < 0.0 || sc.z > 1.0) return 1.0;
    float s = 0.0;
    for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++)
      s += step(sc.z - 0.0012, unpackRGBAToDepth(texture2D(uShadowMap, sc.xy + vec2(float(i), float(j)) * uShadowTexel)));
    s /= 25.0;
    float fade = smoothstep(0.0, 0.06, min(e.x, e.y));            // nessun bordo netto ai limiti della mappa
    return mix(1.0, mix(1.0 - uShadowDark, 1.0, s), fade);
  }`;

export class SunShadow {
  // half: semilato (m) dell'area coperta dalla mappa attorno al punto inquadrato
  constructor(light, size, half = 16) {
    this.light = light; this.half = half; this.size = size; this.dir = new THREE.Vector3(0, 1, 0);
    this.enabled = size > 0;
    light.castShadow = this.enabled;
    if (this.enabled) {
      const sh = light.shadow, c = sh.camera;
      sh.mapSize.set(size, size);
      c.left = -half; c.right = half; c.top = half; c.bottom = -half; c.near = 1; c.far = 400;
      sh.bias = -0.0004; sh.normalBias = 0.03;
      c.updateProjectionMatrix();
    }
    this.uniforms = {
      uShadowMap: { value: null }, uShadowMat: { value: light.shadow.matrix }, uShadowOn: { value: 0 },
      uShadowTexel: { value: 1 / Math.max(1, size) }, uShadowDark: { value: 0.62 },
    };
    this._c = new THREE.Vector3(); this._f = new THREE.Vector3(); this._m = new THREE.Matrix4(); this._mi = new THREE.Matrix4();
  }
  setDir(v) { this.dir.copy(v).normalize(); }
  // centra la mappa davanti alla camera, con passo pari a un texel (niente tremolio dei bordi d'ombra)
  follow(camera, dist = 9) {
    camera.getWorldDirection(this._f);
    this._c.copy(camera.position).addScaledVector(this._f, dist);
    const texel = (2 * this.half) / Math.max(1, this.size);
    this._m.lookAt(new THREE.Vector3(), this.dir.clone().negate(), new THREE.Vector3(0, 1, 0));
    this._mi.copy(this._m).invert();
    const p = this._c.clone().applyMatrix4(this._mi);
    p.x = Math.round(p.x / texel) * texel; p.y = Math.round(p.y / texel) * texel;
    this._c.copy(p.applyMatrix4(this._m));
    this.light.position.copy(this._c).addScaledVector(this.dir, 150);
    this.light.target.position.copy(this._c);
    this.light.target.updateMatrixWorld();
    const map = this.light.shadow.map;
    this.uniforms.uShadowMap.value = map ? map.texture : null;
    this.uniforms.uShadowOn.value = this.enabled && map ? 1 : 0;
  }
}

// abilita ombre portate e ricevute su tutti i Mesh con materiali standard di un sottoalbero
export function shadowsOn(root, cast = true, receive = true) {
  root.traverse((o) => {
    if (!o.isMesh && !o.isInstancedMesh) return;
    o.castShadow = cast;
    const m = Array.isArray(o.material) ? o.material[0] : o.material;
    o.receiveShadow = receive && !!(m && (m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial));
  });
}
