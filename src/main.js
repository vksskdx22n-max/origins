import * as THREE from 'three';
import { Timeline } from './timeline.js';
import { BigBangScene } from './scenes/bigbang.js';
import { StarsScene } from './scenes/stars.js';
import { FireScene } from './scenes/fire.js';
import { LifeScene } from './scenes/life.js';
import { PaleoScene } from './scenes/paleo.js';
import { MesoScene } from './scenes/meso.js';
import { ImpactScene } from './scenes/impact.js';
import { CenozoicScene } from './scenes/cenozoic.js';
import { HumanScene } from './scenes/human.js';
import { Post } from './post.js';
import { AudioEngine, renderOffline } from './audio.js';
import { UI } from './ui.js';
import { loadModels, modelInfo } from './models.js';
import { loadTextures, loadPhotos } from './textures.js';

const data = JSON.parse(document.getElementById('timeline-data').textContent);
const params = new URLSearchParams(location.search);
const RENDER = params.has('render');
const isMobile = /iPhone|iPad|Android/i.test(navigator.userAgent);
let presetKey = params.get('preset') || (RENDER ? 'cinema' : isMobile ? 'light' : 'high');

const timeline = new Timeline(data);
const canvas = document.getElementById('stage');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: RENDER });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMappingExposure = 1.0;

const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 5000);
let scenes = {}, post, preset;
const sceneFactories = {
  bigbang: (d, p) => new BigBangScene(d, p),
  stars: (d, p, cfg) => new StarsScene(d, p, cfg),
  fire: (d, p, cfg) => new FireScene(d, p, cfg),
  life: (d, p, cfg) => new LifeScene(d, p, cfg),
  paleo: (d, p, cfg) => new PaleoScene(d, p, cfg),
  meso: (d, p, cfg) => new MesoScene(d, p, cfg),
  impact: (d, p, cfg) => new ImpactScene(d, p, cfg),
  cenozoic: (d, p, cfg) => new CenozoicScene(d, p, cfg),
  human: (d, p, cfg) => new HumanScene(d, p, cfg),
};

function size() {
  if (RENDER) return [parseInt(params.get('w') || '1920', 10), parseInt(params.get('h') || '1080', 10)];
  return [window.innerWidth, window.innerHeight];
}

function build() {
  preset = data.presets[presetKey];
  const pr = RENDER ? 1 : Math.min(window.devicePixelRatio || 1, preset.pixel_ratio_max);
  renderer.setPixelRatio(pr);
  const [w, h] = size();
  renderer.setSize(w, h, !RENDER);
  if (RENDER) { canvas.style.width = `${w}px`; canvas.style.height = `${h}px`; }
  // una scena per ogni capitolo pronto
  scenes = {};
  timeline.chapters.forEach((c) => { scenes[c.id] = sceneFactories[c.scene](data, preset, c.scene_cfg); });
  post = new Post(renderer, scenes[timeline.chapters[0].id].scene, camera, w * pr, h * pr, preset.bloom_res, !!preset.ao);
  post.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}

const look = new THREE.Vector3();
function frameAt(t) {
  const { s, loc } = timeline.state(t);
  // camera: posizione + deriva lenta + vibrazione
  const dr = s.drift, d = [Math.sin(t * 0.11) * dr, Math.sin(t * 0.07 + 1) * dr * 0.6, Math.cos(t * 0.09) * dr];
  look.set(s.look_x, s.look_y, s.look_z);
  camera.position.set(s.cam_x + d[0], s.cam_y + d[1], s.cam_z + d[2]);
  const dist = camera.position.distanceTo(look);
  const sh = s.shake * dist * 0.02;
  camera.position.x += (Math.sin(t * 41.3) + 0.5 * Math.sin(t * 23.1)) * sh;
  camera.position.y += (Math.sin(t * 37.7 + 2) + 0.5 * Math.sin(t * 19.3)) * sh;
  camera.lookAt(look);
  if (Math.abs(camera.fov - s.fov) > 1e-3) { camera.fov = s.fov; camera.updateProjectionMatrix(); }
  const ts = loc.beat.scene_t0 != null ? loc.beat.scene_t0 + loc.inBeat : t; // tempo di scena
  const sc = scenes[loc.chapter.id];
  sc.update(s, ts, camera, renderer.getPixelRatio(), renderer.domElement.height);
  post.setScene(sc.scene, !!sc.wantsAO);
  post.update(s, t, sc.gradeFog(s));
  const warm = sc.shadowPending?.();
  post.render();
  // la shadow map nasce al primo render: se mancava, si ripete il fotogramma (stesso t, risultato deterministico)
  if (warm) { sc.update(s, ts, camera, renderer.getPixelRatio(), renderer.domElement.height); post.render(); }
  ui.update(t, s, loc);
}

// ------------------------------------------------------------------ riproduzione
const audio = new AudioEngine(data);
let playing = false, t0 = 0, clockStart = 0, tNow = 0, ended = false;

function currentTime() {
  if (!playing) return tNow;
  const at = audio.time();
  return at != null && !audio.muted ? at : t0 + (performance.now() - clockStart) / 1000;
}
function play() {
  if (tNow >= timeline.duration - 0.05) tNow = 0;
  ended = false;
  playing = true; t0 = tNow; clockStart = performance.now();
  audio.play(timeline, tNow);
  ui.setPlaying(true);
}
function pause() { if (!playing) return; tNow = currentTime(); playing = false; audio.stop(); ui.setPlaying(false); }
function seek(t) {
  tNow = Math.min(Math.max(0, t), timeline.duration - 0.01);
  if (playing) { t0 = tNow; clockStart = performance.now(); audio.play(timeline, tNow); }
  else frameAt(tNow);
}

const handlers = {
  start: () => { ui.hideStart(); audio.ensure(); play(); },
  toggle: () => (playing ? pause() : play()),
  play, pause, seek,
  time: () => currentTime(),
  mute: () => { audio.setMuted(!audio.muted); if (playing) { t0 = currentTime(); clockStart = performance.now(); } ui.setMuted(audio.muted); },
  quality: (k) => { presetKey = k; const keep = currentTime(); location.hash = ''; rebuild(keep); },
};

function rebuild(keepT) {
  Object.values(scenes).forEach((sc) => sc.scene.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); }));
  build();
  tNow = keepT;
  if (playing) { t0 = tNow; clockStart = performance.now(); }
  frameAt(tNow);
}

const ui = new UI(data, timeline, handlers, RENDER);
ui.setLoading(true);
await Promise.all([loadModels(data), loadTextures(data), loadPhotos(data)]);
ui.setLoading(false);
build();
ui.setQualityOptions(Object.keys(data.presets).filter((k) => k !== 'cinema'), presetKey);
ui.setMuted(false);

if (!RENDER) {
  window.addEventListener('resize', () => {
    const [w, h] = size(); renderer.setSize(w, h); post.setSize(w, h);
    camera.aspect = w / h; camera.updateProjectionMatrix(); if (!playing) frameAt(tNow);
  });
  const loop = () => {
    requestAnimationFrame(loop);
    if (playing) {
      tNow = currentTime();
      if (tNow >= timeline.duration) { tNow = timeline.duration - 0.01; pause(); ended = true; ui.showEnd(); }
    }
    frameAt(tNow);
  };
  frameAt(0);
  loop();
}

// ------------------------------------------------------------------ API render MP4
let wav = null;
window.ORIGINS = {
  version: data.meta.version,
  debug: () => ({ post, scenes, renderer, modelInfo, camera }),
  duration: timeline.duration,
  frame: (i, fps) => { frameAt(i / fps); return true; },
  renderAudio: async () => { wav = await renderOffline(data, timeline); return wav.length; },
  audioChunk: (start, len) => {
    const sub = wav.subarray(start, start + len);
    let s = ''; for (let i = 0; i < sub.length; i += 0x8000) s += String.fromCharCode.apply(null, sub.subarray(i, i + 0x8000));
    return btoa(s);
  },
};
if (RENDER) { frameAt(0); window.ORIGINS_READY = true; }
