// Modelli 3D esterni (glTF): caricamento, normalizzazione, animazione deterministica, fallback procedurale.
// Un modello sostituisce il segnaposto procedurale prendendone ingombro e posizione:
// le scene non cambiano regia, posa e scala.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';

const LIB = {};
const AXES = { '+x': [1, 0, 0], '-x': [-1, 0, 0], '+y': [0, 1, 0], '-y': [0, -1, 0], '+z': [0, 0, 1], '-z': [0, 0, -1] };

// modelli richiesti da una scena ma non caricati: segnala un elenco di capitolo incompleto
export const misses = new Set();
let available = {};
const get = (id) => { if (!LIB[id] && available[id]) misses.add(id); return LIB[id]; };

// libera i modelli non in elenco (geometrie, materiali e texture, compresa l'immagine decodificata)
export function unloadModels(keep = []) {
  Object.keys(LIB).filter((id) => !keep.includes(id)).forEach((id) => {
    const L = LIB[id], mats = [], geos = [];
    L.template?.traverse((o) => { if (o.isMesh) { geos.push(o.geometry); mats.push(o.material); } });
    (L.parts || []).forEach(({ g, m }) => { geos.push(g); mats.push(m); });
    (L.plant || []).forEach(({ g }) => geos.push(g));
    geos.forEach((g) => g.dispose());
    mats.flat().forEach((m) => {
      Object.values(m).forEach((v) => { if (v?.isTexture) { v.dispose(); v.source?.data?.close?.(); } });
      m.dispose();
    });
    delete LIB[id];
  });
}

// telefoni e tablet: copia con texture ridotte, se esiste
export const modelPath = (cfg, id, mobile) => `${mobile && cfg.mobile ? 'mobile/' : ''}${id}.glb`;

export async function loadModels(data, ids = null, mobile = false, onModel = null, base = 'assets/models/') {
  available = Object.fromEntries(Object.entries(data.models || {}).map(([id, m]) => [id, !!m.available]));
  const list = Object.entries(data.models || {}).filter(([id, m]) => m.available && !LIB[id] && (!ids || ids.includes(id)));
  if (!list.length) return [];
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const ok = [];
  await Promise.all(list.map(async ([id, cfg]) => {
    try {
      const g = await loader.loadAsync(`${base}${modelPath(cfg, id, mobile)}?v=${data.meta.version}`);
      LIB[id] = prepare(g, cfg);
      ok.push(id);
      onModel?.(id, true);
    } catch (e) { console.warn(`[models] ${id} non caricato, uso il segnaposto`, e); onModel?.(id, false); }
  }));
  return ok;
}

export const hasModel = (id) => !!get(id);
export const modelRaw = (id) => get(id) || null;
export const modelTemplate = (id) => get(id)?.template;

// pianta: parti (geometria + materiale) con la base al suolo in (0, 0, 0) e altezza 1;
// la scena le istanzia con InstancedMesh (una per parte)
export function plantParts(id) {
  const L = get(id);
  if (!L || !L.parts) return null;
  if (!L.plant) {
    const b = L.box, h = Math.max(1e-6, b.max.y - b.min.y), cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2;
    const M = new THREE.Matrix4().makeScale(1 / h, 1 / h, 1 / h).multiply(new THREE.Matrix4().makeTranslation(-cx, -b.min.y, -cz));
    L.plant = L.parts.map(({ g, m }) => ({ g: g.clone().applyMatrix4(M), m }));
    L.plant.radius = Math.max(b.max.x - b.min.x, b.max.z - b.min.z) / 2 / h;
  }
  return L.plant;
}

// matrice che porta l'asse "forward" del modello su +z e "up" su +y
function axisMatrix(cfg) {
  const f = new THREE.Vector3(...AXES[cfg.forward || '+z']);
  const u = new THREE.Vector3(...AXES[cfg.up || '+y']);
  const x = new THREE.Vector3().crossVectors(u, f);
  const basis = new THREE.Matrix4().makeBasis(x, u, f).transpose(); // righe = assi del modello
  return basis;
}

function fixMaterial(mat, cfg) {
  const m = mat.isMeshStandardMaterial ? mat : new THREE.MeshStandardMaterial({ map: mat.map || null, color: mat.color || 0xffffff });
  const o = cfg.material || {};
  if (!o.keep_metal) { m.metalness = 0; m.metalnessMap = null; }
  // trasmissione (vetro/pelle traslucida) senza il passaggio dedicato rende nero: si spegne
  if (m.transmission) { m.transmission = 0; m.transmissionMap = null; }
  // KHR_materials_specular di alcuni export (colore speculare nero/grigio, sheen, clearcoat) scurisce la pelle: valori neutri
  if (m.isMeshPhysicalMaterial && o.neutral_specular) {
    m.specularIntensity = 1; m.specularColor?.set(0xffffff); m.specularIntensityMap = null; m.specularColorMap = null;
    m.sheen = 0; m.clearcoat = 0; m.iridescence = 0;
  }
  if (m.vertexColors && !o.keep_vertex_colors) m.vertexColors = false;
  if (o.rough != null) { m.roughness = o.rough; m.roughnessMap = null; }
  if (o.bump_from_map && m.map) { m.bumpMap = m.map; m.bumpScale = o.bump ?? 2; }
  // mul_once: il materiale è condiviso da più mesh e va schiarito una volta sola
  if (o.color_mul && !(o.mul_once && m.userData.mul)) { m.color.multiply(new THREE.Color(...o.color_mul)); m.userData.mul = true; }
  if (o.env != null) m.envMapIntensity = o.env;
  if (o.keep_map === false) m.map = null;
  if (o.alpha_test != null) {
    // fronde e aghi: ritaglio netto al posto della trasparenza (niente problemi di ordinamento tra centinaia di istanze)
    m.transparent = false; m.depthWrite = true; m.alphaTest = o.alpha_test;
  }
  m.side = THREE.DoubleSide;
  m.needsUpdate = true;
  return m;
}

function prepare(gltf, cfg) {
  const root = gltf.scene;
  root.updateMatrixWorld(true);
  const A = axisMatrix(cfg);
  let skinned = false;
  root.traverse((o) => { if (o.isSkinnedMesh) skinned = true; });
  const L = { cfg, clips: gltf.animations || [], skinned };
  if (skinned) {
    const holder = new THREE.Group();
    holder.matrixAutoUpdate = false; holder.matrix.copy(A);
    holder.add(root);
    root.traverse((o) => { if (o.isMesh) { o.material = fixMaterial(o.material, cfg); o.frustumCulled = false; } });
    holder.updateMatrixWorld(true);
    L.template = holder;
    L.box = new THREE.Box3().setFromObject(holder);
  } else {
    // geometrie "cotte" nello spazio normalizzato: asse del corpo = z, testa verso +z
    L.parts = [];
    root.traverse((o) => {
      if (!o.isMesh) return;
      const g = o.geometry.clone();
      g.applyMatrix4(o.matrixWorld).applyMatrix4(A);
      if (!g.attributes.normal) g.computeVertexNormals();
      const mats = Array.isArray(o.material) ? o.material.map((m) => fixMaterial(m, cfg)) : fixMaterial(o.material, cfg);
      L.parts.push({ g, m: mats });
    });
    L.box = new THREE.Box3();
    L.parts.forEach(({ g }) => { g.computeBoundingBox(); L.box.union(g.boundingBox); });
  }
  L.size = L.box.getSize(new THREE.Vector3());
  L.center = L.box.getCenter(new THREE.Vector3());
  if (cfg.anim === 'walk' && L.parts) L.legs = cfg.walk?.biped ? analyseBiped(L) : analyseLegs(L);
  return L;
}

// zampe di un quadrupede (testa verso +z): piedi = vertici più bassi fuori dalla coda,
// divisi in due gruppi lungo z; anca = fondo del ventre tra i due gruppi
function analyseLegs(L) {
  const { box, size } = L, len = size.z, y0 = box.min.y;
  const feet = [], all = [];
  L.parts.forEach(({ g }) => {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i += 2) {
      const y = p.getY(i), z = p.getZ(i);
      all.push([y, z, p.getX(i)]);
      if (y < y0 + size.y * 0.05 && z > box.min.z + len * (L.cfg.walk?.tail ?? 0.3)) feet.push(z);
    }
  });
  if (feet.length < 8) return null;
  feet.sort((a, b) => a - b);
  let c0 = feet[Math.floor(feet.length * 0.2)], c1 = feet[Math.floor(feet.length * 0.8)];
  for (let k = 0; k < 10; k++) {
    let s0 = 0, n0 = 0, s1 = 0, n1 = 0;
    feet.forEach((z) => { if (Math.abs(z - c0) < Math.abs(z - c1)) { s0 += z; n0++; } else { s1 += z; n1++; } });
    if (n0) c0 = s0 / n0; if (n1) c1 = s1 / n1;
  }
  const front = Math.max(c0, c1), rear = Math.min(c0, c1), mid = (front + rear) / 2;
  // ventre: punto più basso sulla linea mediana (le zampe stanno ai lati; un arto a metà passo
  // sotto il centro del corpo non va scambiato per la pancia)
  const band = all.filter(([, z]) => Math.abs(z - mid) < len * 0.04);
  const xs = band.map((v) => v[2]).sort((a, b) => a - b), cx = xs.length ? xs[xs.length >> 1] : 0;
  let belly = Infinity;
  band.forEach(([y, , x]) => { if (Math.abs(x - cx) < size.x * 0.08) belly = Math.min(belly, y); });
  if (!isFinite(belly)) belly = y0 + size.y * 0.2;
  const legLen = Math.max(1e-4, belly - y0);
  return { front, rear, hip: belly + legLen * 0.1, legLen, width: Math.min(len * 0.14, (front - rear) * 0.42) };
}

// zampe di un bipede (teropode, testa verso +z): i piedi sono i vertici più bassi; l'anca sta sopra di loro,
// a circa 3/4 dell'altezza del dorso in quel punto
function analyseBiped(L) {
  const { box, size } = L, len = size.z, y0 = box.min.y;
  const feet = [];
  L.parts.forEach(({ g }) => {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i += 2) if (p.getY(i) < y0 + size.y * 0.05) feet.push(p.getZ(i));
  });
  if (feet.length < 4) return null;
  feet.sort((a, b) => a - b);
  const hipZ = feet[Math.floor(feet.length / 2)];
  let top = -Infinity;
  L.parts.forEach(({ g }) => {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i += 2) if (Math.abs(p.getZ(i) - hipZ) < len * 0.05) top = Math.max(top, p.getY(i));
  });
  if (!isFinite(top)) top = box.max.y;
  const hip = y0 + (top - y0) * 0.74;
  return { front: hipZ, rear: hipZ, hip, legLen: Math.max(1e-4, hip - y0), width: len * 0.13, biped: true };
}

// deformazione nel vertex shader: ondulazione laterale (nuoto/andatura) o oscillazione dalla base (fronde)
function deformable(mat, U) { return injectDeform(mat.clone(), U); }
// stessa deformazione nella mappa d'ombra: l'ombra segue zampe e corpo
function deformDepth(U) { return injectDeform(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), U, 'origins-deform-depth'); }
function injectDeform(m, U, key = 'origins-deform') {
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        uniform float uDfPh, uDfAmp, uDfWaves, uDfHead, uDfZ0, uDfLen, uDfY0, uDfH, uDfMode;
        uniform vec2 uLegZ; uniform float uLegW, uHipY, uStride, uLift, uBiped, uMidX, uShoulder, uWingY;
        uniform float uGait, uDuty, uKnee, uBob, uRoll, uNod, uLateral;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        if (uDfMode > 3.5) {
          // battito d'ali: le parti oltre la spalla ruotano attorno all'asse del corpo (z)
          float dx = transformed.x - uMidX, ax = abs(dx);
          if (ax > uShoulder) {
            float a = uDfAmp * sin(uDfPh) * smoothstep(uShoulder, uShoulder * 2.0, ax), c = cos(a), s = sin(a);
            vec2 q = vec2(ax - uShoulder, transformed.y - uWingY);
            q = vec2(c * q.x - s * q.y, s * q.x + c * q.y);
            transformed.x = uMidX + sign(dx) * (uShoulder + q.x); transformed.y = uWingY + q.y;
          }
          float sN = clamp((uDfZ0 - transformed.z) / uDfLen, 0.0, 1.0);
          transformed.y += uDfHead * uDfLen * 0.1 * sin(uDfPh - sN * 3.0) * sN;
        } else if (uDfMode > 2.5 && uLateral < 0.5) {
          // passo classico: bipede alternato o quadrupede a diagonali, zampe ruotate all'anca
          float left = transformed.x < uMidX ? 1.0 : 0.0;
          float dF = abs(transformed.z - uLegZ.x), dR = abs(transformed.z - uLegZ.y);
          float isF = dF < dR ? 1.0 : 0.0;
          float zone = 1.0 - smoothstep(uLegW * 0.55, uLegW, min(dF, dR));
          float w = clamp((uHipY - transformed.y) / max(uHipY - uDfY0, 1e-5), 0.0, 1.0) * zone;
          float ph = uDfPh + (uBiped > 0.5 ? left * 3.14159 : (abs(isF - left) < 0.5 ? 0.0 : 3.14159));
          float pz = isF > 0.5 ? uLegZ.x : uLegZ.y;
          float a = uStride * sin(ph) * w, c = cos(a), s = sin(a);
          vec2 q = vec2(transformed.z - pz, transformed.y - uHipY);
          q = vec2(c * q.x - s * q.y, s * q.x + c * q.y);
          transformed.z = pz + q.x; transformed.y = uHipY + q.y + max(0.0, cos(ph)) * uLift * w;
          float sN = clamp((uDfZ0 - transformed.z) / uDfLen, 0.0, 1.0);
          transformed.x += uDfAmp * uDfLen * (uDfHead + (1.0 - uDfHead) * sN * sN) * sin(uDfPh - sN * uDfWaves * 6.28318);
        } else if (uDfMode > 2.5) {
          // quadrupede: passo a quattro tempi a sequenza laterale (posteriore sx, anteriore sx, posteriore dx, anteriore dx),
          // appoggio per ~2/3 del ciclo con il piede che arretra a velocità costante (fermo rispetto al suolo),
          // ritorno in volo con ginocchio flesso; corpo che sale e scende a ogni appoggio, rollio e cenno del capo
          float left = transformed.x < uMidX ? 1.0 : 0.0;
          float dF = abs(transformed.z - uLegZ.x), dR = abs(transformed.z - uLegZ.y);
          float isF = dF < dR ? 1.0 : 0.0;
          float zone = 1.0 - smoothstep(uLegW * 0.55, uLegW, min(dF, dR));
          float w = clamp((uHipY - transformed.y) / max(uHipY - uDfY0, 1e-5), 0.0, 1.0) * zone;
          float off = (left > 0.5 ? 0.0 : 0.5) + (isF > 0.5 ? 0.25 : 0.0);
          float u = fract(uGait / 6.28318 + off);
          float st = u < uDuty ? 1.0 : 0.0;
          float sw = clamp((u - uDuty) / (1.0 - uDuty), 0.0, 1.0);
          // angolo all'anca: +stride (avanti) -> -stride in appoggio (lineare), ritorno morbido in volo
          float ang = st > 0.5 ? mix(1.0, -1.0, u / uDuty) : mix(-1.0, 1.0, 0.5 - 0.5 * cos(sw * 3.14159));
          float lift = st > 0.5 ? 0.0 : sin(sw * 3.14159);
          float pz = isF > 0.5 ? uLegZ.x : uLegZ.y;
          float legL = uHipY - uDfY0;
          // ginocchio (polso/garretto): la parte bassa si piega all'indietro durante il volo
          float kneeY = uDfY0 + legL * 0.42;
          float wk = (1.0 - smoothstep(kneeY - legL * 0.08, kneeY + legL * 0.08, transformed.y)) * zone;
          float b = -uKnee * lift * wk, cb = cos(b), sb = sin(b);
          vec2 qk = vec2(transformed.z - pz, transformed.y - kneeY);
          qk = vec2(cb * qk.x - sb * qk.y, sb * qk.x + cb * qk.y);
          transformed.z = mix(transformed.z, pz + qk.x, wk); transformed.y = mix(transformed.y, kneeY + qk.y, wk);
          float a = uStride * ang * w, c = cos(a), s = sin(a);
          vec2 q = vec2(transformed.z - pz, transformed.y - uHipY);
          q = vec2(c * q.x - s * q.y, s * q.x + c * q.y);
          transformed.z = pz + q.x; transformed.y = uHipY + q.y + lift * uLift * w;
          // corpo: due abbassamenti per mezzo ciclo (quattro appoggi), rollio verso la zampa a terra; i piedi non si muovono
          float body = 1.0 - w;
          float gp = uGait;
          transformed.y += body * uBob * legL * (0.5 + 0.5 * cos(gp * 4.0));
          float roll = uRoll * sin(gp) * body;
          vec2 qr = vec2(transformed.x - uMidX, transformed.y - uHipY);
          transformed.x = uMidX + qr.x * cos(roll) - qr.y * sin(roll);
          transformed.y = uHipY + qr.x * sin(roll) + qr.y * cos(roll);
          // capo: oltre le zampe anteriori, cenno e lieve oscillazione laterale
          float hz = clamp((transformed.z - uLegZ.x) / max(uDfZ0 - uLegZ.x, 1e-5), 0.0, 1.0) * body;
          transformed.y += uNod * legL * hz * sin(gp * 2.0 + 0.6);
          transformed.x += uNod * 0.6 * legL * hz * sin(gp + 1.2);
          // coda: oscillazione che segue il passo
          float sN = clamp((uLegZ.y - transformed.z) / max(uLegZ.y - (uDfZ0 - uDfLen), 1e-5), 0.0, 1.0) * body;
          transformed.x += uDfAmp * uDfLen * sN * sN * sin(gp - sN * 2.0);
        } else if (uDfMode < 1.5) {
          float sN = clamp((uDfZ0 - transformed.z) / uDfLen, 0.0, 1.0);
          float env = uDfHead + (1.0 - uDfHead) * sN * sN;
          transformed.x += uDfAmp * uDfLen * env * sin(uDfPh - sN * uDfWaves * 6.28318);
        } else {
          float hN = clamp((transformed.y - uDfY0) / uDfH, 0.0, 1.0);
          transformed.x += uDfAmp * uDfH * hN * hN * sin(uDfPh + hN * uDfWaves * 3.14159);
          transformed.z += uDfAmp * 0.4 * uDfH * hN * hN * sin(uDfPh * 0.7 + 1.3);
        }`);
  };
  m.customProgramCacheKey = () => key;
  return m;
}

// tinta "da animale vivo" per le scansioni di fossili (moltiplica la texture del rilievo)
function tintMaterial(m, color, gain) {
  if (color && m.isMeshStandardMaterial) m.color = new THREE.Color(color).multiplyScalar(m.map ? (gain || 1.6) : 1.0);
  return m;
}

// istanza di un modello, adattata all'ingombro di un riferimento (Box3) e animata da animate(t, k)
function instance(id, ref, opts = {}) {
  const L = LIB[id], cfg = L.cfg, sw = cfg.swim || {};
  const W = new THREE.Group();
  let inner, animate;
  if (L.skinned) {
    // il modello clonato ha la matrice d'asse fissa (matrixAutoUpdate off): scala e posizione vanno su un gruppo esterno
    const rig = SkeletonUtils.clone(L.template);
    inner = new THREE.Group(); inner.add(rig);
    const mixer = new THREE.AnimationMixer(rig);
    // tutte le clip pronte; ne suona una alla volta (default: cfg.clip o la prima), con tempo deterministico
    const acts = Object.fromEntries(L.clips.map((c) => [c.name, mixer.clipAction(c)]));
    const def = (opts.clip && acts[opts.clip] ? opts.clip : null) || (cfg.clip && acts[cfg.clip] ? cfg.clip : null) || L.clips[0]?.name;
    Object.values(acts).forEach((a) => { a.play(); a.enabled = false; });
    const ph = opts.phase || 0;
    let cur = def;
    W.userData.clip = (name) => { if (acts[name]) cur = name; };
    W.userData.clipDuration = (name) => acts[name || cur]?.getClip().duration || 1;
    W.userData.clips = Object.keys(acts);
    // pose miste: [[clip, secondi, peso], ...] per passare da un movimento all'altro senza scatti
    W.userData.blend = (list) => {
      Object.values(acts).forEach((x) => { x.enabled = false; x.setEffectiveWeight(1); });
      list.forEach(([name, time, weight]) => {
        const a = acts[name]; if (!a || weight <= 0) return;
        const d = a.getClip().duration;
        a.enabled = true; a.setEffectiveWeight(weight); a.time = ((time % d) + d) % d;
      });
      mixer.update(0);
    };
    animate = (t, k = 1) => {
      const a = acts[cur]; if (!a) return;
      Object.values(acts).forEach((x) => { x.enabled = x === a; x.setEffectiveWeight(1); });
      const d = a.getClip().duration;
      a.time = ((t * k * (sw.freq || 1) + ph * d) % d + d) % d;
      mixer.update(0);
    };
  } else {
    inner = new THREE.Group();
    const legs = cfg.anim === 'walk' ? L.legs : null;
    const mode = cfg.anim === 'fly' ? 4 : cfg.anim === 'sway' ? 2 : legs ? 3 : 1;
    const amp = cfg.anim === 'static' ? 0 : (sw.amp ?? 0.05);
    const U = {
      uDfPh: { value: 0 }, uDfAmp: { value: amp }, uDfWaves: { value: sw.waves ?? 1 }, uDfHead: { value: sw.head ?? 0.1 },
      uDfZ0: { value: L.box.max.z }, uDfLen: { value: Math.max(1e-6, L.size.z) },
      uDfY0: { value: L.box.min.y }, uDfH: { value: Math.max(1e-6, L.size.y) }, uDfMode: { value: mode },
      uLegZ: { value: new THREE.Vector2(legs?.front ?? 0, legs?.rear ?? 0) }, uLegW: { value: legs?.width ?? 1 },
      uHipY: { value: legs?.hip ?? 0 }, uStride: { value: cfg.walk?.stride ?? 0.4 }, uLift: { value: (legs?.legLen ?? 0) * (cfg.walk?.lift ?? 0.15) },
      uBiped: { value: legs?.biped ? 1 : 0 }, uMidX: { value: L.center.x },
      uShoulder: { value: L.size.x * (cfg.fly?.shoulder ?? 0.07) }, uWingY: { value: L.center.y },
      uGait: { value: 0 }, uDuty: { value: cfg.walk?.duty ?? 0.65 }, uKnee: { value: cfg.walk?.knee ?? 0.6 },
      uBob: { value: cfg.walk?.bob ?? 0.025 }, uRoll: { value: cfg.walk?.roll ?? 0.025 }, uNod: { value: cfg.walk?.nod ?? 0.03 },
      uLateral: { value: legs && !legs.biped && cfg.walk?.gait === 'lateral' ? 1 : 0 },
    };
    L.parts.forEach(({ g, m }) => {
      const mm = Array.isArray(m) ? m.map((x) => tintMaterial(deformable(x, U), cfg.material?.tint && opts.tint, cfg.material?.tint_gain))
        : tintMaterial(deformable(m, U), cfg.material?.tint && opts.tint, cfg.material?.tint_gain);
      const me = new THREE.Mesh(g, mm);
      me.customDepthMaterial = deformDepth(U); me.castShadow = true; me.receiveShadow = true;
      inner.add(me);
    });
    const ph = (opts.phase || 0) * 6.28318, f = (sw.freq ?? 1) * 6.28318;
    // fase del passo (uGait) separata dall'ondulazione (uDfPh): animate(t) non deve sovrascrivere il passo dato da walk(dist)
    let walked = false;
    const lateral = U.uLateral.value > 0.5;
    animate = (t, k = 1) => { U.uDfPh.value = t * f * k + ph; if (!walked) U.uGait.value = U.uDfPh.value; };
    if (legs && !lateral) {
      // passo classico (capitoli precedenti, comportamento invariato)
      const stepLen = () => 2 * legs.legLen * inner.scale.x * W.scale.x * Math.sin(U.uStride.value);
      W.userData.walk = (dist) => { U.uDfPh.value = (dist / Math.max(1e-4, stepLen())) * 6.28318 + ph; };
    } else if (legs) {
      // il passo segue la distanza percorsa (in unità del mondo): i piedi in appoggio non scivolano.
      // quadrupede: in appoggio il piede copre 2·L·sin(stride) in una frazione "duty" del ciclo
      const stepLen = () => 2 * legs.legLen * inner.scale.x * W.scale.x * Math.sin(U.uStride.value) / U.uDuty.value;
      W.userData.walk = (dist) => { walked = true; U.uGait.value = (dist / Math.max(1e-4, stepLen())) * 6.28318 + ph; };
    }
  }
  // adattamento: stessa lunghezza (asse z) del riferimento, appoggiato alla sua base, centrato
  const ax = opts.fitAxis || cfg.fit_axis || 'z';
  const s = ((ref.max[ax] - ref.min[ax]) / Math.max(1e-6, L.size[ax])) * (cfg.fit_scale || 1);
  const rc = ref.getCenter(new THREE.Vector3());
  inner.scale.setScalar(s);
  inner.position.set(-L.center.x * s, -L.box.min.y * s, -L.center.z * s);
  // rotazione di regia (yaw) attorno al centro della base, dopo l'adattamento
  const pivot = new THREE.Group();
  pivot.position.set(rc.x, ref.min.y, rc.z);
  pivot.rotation.y = THREE.MathUtils.degToRad(cfg.yaw_deg || 0);
  pivot.add(inner);
  W.add(pivot);
  W.userData.animate = animate;
  W.userData.isModel = id;
  return W;
}

// creatura: modello reale se disponibile, altrimenti il segnaposto procedurale restituito da fallback()
export function creature(id, fallback, opts = {}) {
  const fb = fallback();
  if (!get(id)) return fb;
  fb.updateMatrixWorld(true);
  const ref = new THREE.Box3().setFromObject(fb);
  return instance(id, ref, opts);
}

// pianta/organismo sessile: modello alto h con la base nell'origine
export function sessile(id, h, opts = {}) {
  const L = get(id);
  if (!L) return null;
  const k = h / Math.max(1e-6, L.size.y);
  const ref = new THREE.Box3(new THREE.Vector3(-L.size.x * k / 2, 0, -L.size.z * k / 2), new THREE.Vector3(L.size.x * k / 2, h, L.size.z * k / 2));
  return instance(id, ref, { ...opts, fitAxis: 'y' });
}

// diagnostica (render/debug): ingombro e zampe calcolate
export const modelInfo = (id) => (LIB[id] ? { size: LIB[id].size.toArray(), box: [LIB[id].box.min.toArray(), LIB[id].box.max.toArray()], legs: LIB[id].legs || null } : null);
