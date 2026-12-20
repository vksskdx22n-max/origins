import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';

const GradeShader = {
  uniforms: {
    tDiffuse: { value: null }, uFog: { value: 0 }, uFogCol: { value: new THREE.Color() },
    uFlash: { value: 0 }, uFade: { value: 0 }, uGrain: { value: 0 }, uVig: { value: 0 },
    uTime: { value: 0 }, uAspect: { value: 1 },
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float uFog, uFlash, uFade, uGrain, uVig, uTime, uAspect; uniform vec3 uFogCol;
    varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
      return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
    float fbm(vec2 p){ float v = 0.0, a = 0.5; for(int i=0;i<5;i++){ v += a*vn(p); p *= 2.1; a *= 0.5; } return v; }
    void main(){
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      vec2 q = vec2((vUv.x - 0.5) * uAspect, vUv.y - 0.5);
      float n = fbm(q * 3.0 + vec2(uTime * 0.03, -uTime * 0.02)) * 0.6 + fbm(q * 7.0 - uTime * 0.05) * 0.4;
      vec3 fogc = uFogCol * (0.55 + 0.7 * n);
      c = mix(c, fogc + c * 0.25, uFog);
      c += vec3(1.0, 0.97, 0.92) * uFlash * 1.6;
      float v = smoothstep(0.95, 0.25, length(q) * 1.15);
      c *= mix(1.0, v, uVig);
      c += (h(vUv * 1000.0 + fract(uTime) * 100.0) - 0.5) * uGrain * 0.35;
      c *= 1.0 - uFade;
      gl_FragColor = vec4(max(c, 0.0), 1.0);
    }`,
};

export class Post {
  constructor(renderer, scene, camera, w, h, bloomRes, aoOn = false) {
    this.composer = new EffectComposer(renderer);
    this.rp = new RenderPass(scene, camera);
    this.composer.addPass(this.rp);
    // occlusione ambientale (GTAO): ombre di contatto sotto zampe, tra pieghe e alla base di tronchi e piante
    this.ao = null;
    if (aoOn) {
      this.ao = new GTAOPass(scene, camera, w, h,
        undefined,
        { radius: 0.9, distanceExponent: 1.6, thickness: 1.5, scale: 1.4, samples: 16, distanceFallOff: 1.0, screenSpaceRadius: false },
        { lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16 });
      this.ao.blendIntensity = 0.9;
      this.ao.enabled = false;
      this.composer.addPass(this.ao);
    }
    this.bloom = new UnrealBloomPass(new THREE.Vector2(w * bloomRes, h * bloomRes), 1.2, 0.6, 0.0);
    this.composer.addPass(this.bloom);
    this.grade = new ShaderPass(GradeShader);
    this.composer.addPass(this.grade);
    this.composer.addPass(new OutputPass());
    this.bloomRes = bloomRes;
  }
  setSize(w, h) {
    this.composer.setSize(w, h);
    this.ao?.setSize(w, h);
    this.bloom.setSize(w * this.bloomRes, h * this.bloomRes);
    this.grade.uniforms.uAspect.value = w / h;
  }
  update(s, t, fogColor) {
    this.bloom.strength = s.bloom_strength;
    this.bloom.radius = s.bloom_radius;
    this.bloom.threshold = s.bloom_threshold;
    const u = this.grade.uniforms;
    u.uFog.value = s.fog; u.uFogCol.value.copy(fogColor);
    u.uFlash.value = s.flash; u.uFade.value = s.fade;
    u.uGrain.value = s.grain; u.uVig.value = s.vignette; u.uTime.value = t;
  }
  setScene(scene, ao = false) { this.rp.scene = scene; if (this.ao) { this.ao.scene = scene; this.ao.enabled = ao; } }
  render() { this.composer.render(); }
}
