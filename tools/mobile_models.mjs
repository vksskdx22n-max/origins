#!/usr/bin/env node
// Copie dei modelli con texture ridotte per telefoni e tablet (meno memoria).
// Uso: node tools/mobile_models.mjs   ->  docs/assets/models/mobile/<id>.glb
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { textureCompress } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import sharp from 'sharp';
import fs from 'node:fs';

// lato massimo delle texture; 512 dove il capitolo (il 6) somma molti modelli
const LIMITS = {
  tiktaalik: 1024, chimp: 1024, paraceratherium: 1024,
  conifer_h: 512, fern_p: 512, stegosaurus: 512, argentinosaurus: 512,
  pliosaurus: 512, pteranodon: 512, archaeopteryx: 512,
};
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
fs.mkdirSync('docs/assets/models/mobile', { recursive: true });
for (const [id, max] of Object.entries(LIMITS)) {
  const doc = await io.read(`docs/assets/models/${id}.glb`);
  await doc.transform(textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [max, max], quality: 90 }));
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  await io.write(`docs/assets/models/mobile/${id}.glb`, doc);
  console.log(id, max);
}
