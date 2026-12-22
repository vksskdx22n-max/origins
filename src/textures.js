// Texture fotografiche dei terreni (CC0, Poly Haven): caricate una volta prima di costruire le scene.
import * as THREE from 'three';

const LIB = {};

export async function loadTextures(data, base = 'assets/textures/') {
  const ids = Object.entries(data.textures || {}).filter(([, ok]) => ok).map(([id]) => id);
  const loader = new THREE.TextureLoader();
  await Promise.all(ids.flatMap((id) => ['diff', 'nor'].map(async (kind) => {
    try {
      const t = await loader.loadAsync(`${base}${id}_${kind}.webp?v=${data.meta.version}`);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = 8;
      t.colorSpace = kind === 'diff' ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      LIB[`${id}_${kind}`] = t;
    } catch (e) { console.warn(`[textures] ${id}_${kind} non caricata`, e); }
  })));
}

// fotografie (capitolo 9)
const PH = {};
export async function loadPhotos(data, base = 'assets/photos/') {
  const loader = new THREE.TextureLoader();
  await Promise.all((data.photos || []).map(async (id) => {
    try { const t = await loader.loadAsync(`${base}${id}.webp?v=${data.meta.version}`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; PH[id] = t; } catch (e) { console.warn(`[photos] ${id} non caricata`, e); }
  }));
}
export const photo = (id) => PH[id] || null;

// texture (o null se assente: la scena usa il colore procedurale)
export const tex = (id, kind = 'diff') => LIB[`${id}_${kind}`] || null;
export const hasTextures = (...ids) => ids.every((id) => LIB[`${id}_diff`] && LIB[`${id}_nor`]);
