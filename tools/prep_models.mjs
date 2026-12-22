#!/usr/bin/env node
// ORIGINS — ottimizza i modelli glTF scaricati per il web.
// Uso:  node tools/prep_models.mjs <id> <file .zip | .glb | .gltf | cartella>
//       node tools/prep_models.mjs --all            (elabora models/<id>.zip|glb|cartella per ogni voce del registro)
// Uscita: docs/assets/models/<id>.glb  (semplificato, texture WebP ridimensionate, compressione meshopt)
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { dedup, prune, weld, simplify, textureCompress, resample, flatten, join, metalRough } from '@gltf-transform/functions';
import { MeshoptSimplifier, MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import sharp from 'sharp';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const REG = JSON.parse(execFileSync('python3', [path.join(ROOT, 'data/models.py'), '--json'], { encoding: 'utf8' }));
const OUT = path.join(ROOT, 'docs/assets/models');
fs.mkdirSync(OUT, { recursive: true });

function findModel(p) {
  const st = fs.statSync(p);
  if (st.isFile() && /\.(glb|gltf)$/i.test(p)) return p;
  let dir = p;
  if (st.isFile() && /\.zip$/i.test(p)) {
    dir = path.join(ROOT, 'build/models_src', path.basename(p, '.zip'));
    fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(dir, { recursive: true });
    execFileSync('unzip', ['-q', '-o', p, '-d', dir]);
  }
  const all = [];
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) => {
    const f = path.join(d, e.name);
    if (e.isDirectory()) walk(f); else if (/\.(glb|gltf)$/i.test(e.name)) all.push(f);
  });
  walk(dir);
  if (!all.length) throw new Error(`nessun .glb/.gltf in ${p}`);
  return all.sort((a, b) => fs.statSync(b).size - fs.statSync(a).size)[0];
}

function countTris(doc) {
  let n = 0;
  for (const m of doc.getRoot().listMeshes()) for (const pr of m.listPrimitives()) {
    const idx = pr.getIndices(), pos = pr.getAttribute('POSITION');
    n += (idx ? idx.getCount() : pos.getCount()) / 3;
  }
  return Math.round(n);
}

// alcuni export ripetono la stessa superficie più volte (strati sovrapposti con UV diverse):
// si tiene la prima copia di ogni triangolo, altrimenti il semplificatore non riesce a ridurre nulla
function dropDuplicateTris(doc) {
  let removed = 0;
  for (const m of doc.getRoot().listMeshes()) for (const pr of m.listPrimitives()) {
    const pos = pr.getAttribute('POSITION'), idx = pr.getIndices();
    if (!idx) continue;
    const key = (i) => pos.getElement(i, []).map((x) => x.toFixed(4)).join(',');
    const seen = new Set(), keep = [];
    for (let t = 0; t < idx.getCount(); t += 3) {
      const ii = [idx.getScalar(t), idx.getScalar(t + 1), idx.getScalar(t + 2)];
      const k = ii.map(key).sort().join('|');
      if (seen.has(k)) { removed++; continue; }
      seen.add(k); keep.push(...ii);
    }
    idx.setArray(new Uint32Array(keep));
  }
  return removed;
}

async function prep(id, input) {
  const cfg = REG[id];
  if (!cfg) throw new Error(`id sconosciuto: ${id} (registro: ${Object.keys(REG).join(', ')})`);
  await MeshoptDecoder.ready; await MeshoptEncoder.ready; await MeshoptSimplifier.ready;
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
    'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder,
  });
  const src = findModel(input);
  const doc = await io.read(src);
  // sorgenti che sono scene intere (terreno, fondali, comparse): si tengono solo i nodi dell'animale
  if (cfg.keep_nodes) {
    const keep = new RegExp(cfg.keep_nodes);
    for (const n of doc.getRoot().listNodes()) if (n.getMesh() && !keep.test(n.getName())) n.setMesh(null);
  }
  if (cfg.unskin) {
    const root = doc.getRoot(), scene = root.listScenes()[0];
    root.listAnimations().forEach((a) => a.dispose());
    for (const n of root.listNodes()) {
      const mesh = n.getMesh(); if (!mesh || !n.getSkin()) continue;
      for (const pr of mesh.listPrimitives()) {
        pr.listTargets().forEach((t) => pr.removeTarget(t));
        pr.setAttribute('JOINTS_0', null); pr.setAttribute('WEIGHTS_0', null);
      }
      mesh.setWeights([]); n.setMesh(null); n.setSkin(null);
      scene.addChild(doc.createNode(id).setMesh(mesh));
    }
    root.listSkins().forEach((s) => s.dispose());
  }
  const before = countTris(doc);
  const skinned = doc.getRoot().listSkins().length > 0;
  // three.js non legge più KHR_materials_pbrSpecularGlossiness: conversione a metallic-roughness
  await doc.transform(metalRough(), dedup(), prune(), resample());
  if (!skinned) await doc.transform(flatten(), join());
  if (cfg.dedup_tris) console.log(`   triangoli duplicati rimossi: ${dropDuplicateTris(doc)}`);
  await doc.transform(weld());
  const tris = countTris(doc);
  if (tris > cfg.max_tris) {
    // normali per faccia impediscono la saldatura dei vertici: si tolgono (il motore le ricalcola lisce)
    for (const m of doc.getRoot().listMeshes()) for (const pr of m.listPrimitives()) { pr.setAttribute('NORMAL', null); pr.setAttribute('TANGENT', null); }
    await doc.transform(weld());
    // il rapporto si applica a ogni primitiva; si ripete finché si rientra nel budget
    for (let k = 0; k < 4 && countTris(doc) > cfg.max_tris; k++) {
      const ratio = Math.max(0.005, cfg.max_tris / countTris(doc));
      await doc.transform(simplify({ simplifier: MeshoptSimplifier, ratio, error: 0.002 + k * 0.004, lockBorder: false }));
      if (process.env.PREP_DEBUG) console.log(`   simplify ${k}: ${countTris(doc)}`);
    }
  }
  await doc.transform(
    textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [cfg.tex, cfg.tex], quality: 82 }),
    prune(), dedup(),
  );
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  const out = path.join(OUT, `${id}.glb`);
  await io.write(out, doc);
  const anims = doc.getRoot().listAnimations().map((a) => a.getName() || '(senza nome)');
  console.log(`OK ${id}: ${path.relative(ROOT, src)} -> ${path.relative(ROOT, out)}`);
  console.log(`   triangoli ${before} -> ${countTris(doc)}, ${(fs.statSync(out).size / 1024).toFixed(0)} KB, scheletro: ${skinned ? 'sì' : 'no'}, animazioni: ${anims.length ? anims.join(', ') : 'nessuna'}`);
}

const argv = process.argv.slice(2);
if (argv[0] === '--all') {
  for (const id of Object.keys(REG)) {
    const cand = ['zip', 'glb', 'gltf', ''].map((e) => path.join(ROOT, 'models', e ? `${id}.${e}` : id)).find((f) => fs.existsSync(f));
    if (cand) await prep(id, cand); else console.log(`-- ${id}: nessun sorgente in models/`);
  }
} else if (argv.length === 2) {
  await prep(argv[0], path.resolve(argv[1]));
} else {
  console.log('Uso: node tools/prep_models.mjs <id> <sorgente> | --all');
  process.exit(1);
}
