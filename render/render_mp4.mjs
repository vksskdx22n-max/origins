#!/usr/bin/env node
// ORIGINS — render deterministico in MP4.
// Uso:  node render/render_mp4.mjs --html docs/origins_v0.1.html [--w 1920 --h 1080 --fps 30 --preset cinema]
//       [--from 0 --to 179] [--out docs/origins_v0.1.mp4] [--stills 12,30,60 --stilldir build/stills]
//       [--chrome "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"]
import puppeteer from 'puppeteer-core';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';

const args = Object.fromEntries(process.argv.slice(2).reduce((a, v, i, arr) => {
  if (v.startsWith('--')) a.push([v.slice(2), arr[i + 1] && !arr[i + 1].startsWith('--') ? arr[i + 1] : true]);
  return a;
}, []));
const W = +(args.w || 1920), H = +(args.h || 1080), FPS = +(args.fps || 30);
const preset = args.preset || 'cinema';
const html = path.resolve(args.html || 'docs/origins_v0.1.html');
const out = path.resolve(args.out || html.replace(/\.html$/, '.mp4'));
const defaultChrome = process.platform === 'darwin'
  ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : '/usr/bin/google-chrome';
const gpuFlags = process.platform === 'darwin' ? ['--use-angle=metal'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];

const browser = await puppeteer.launch({
  executablePath: args.chrome || defaultChrome,
  headless: 'new',
  args: ['--no-sandbox', '--hide-scrollbars', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', ...gpuFlags],
  defaultViewport: { width: W, height: H, deviceScaleFactor: 1 },
});
const page = await browser.newPage();
page.on('console', (m) => { if (m.type() === 'error') console.error('[page]', m.text()); });
page.on('pageerror', (e) => console.error('[pageerror]', e.message));
// server HTTP locale: i modelli glb si caricano via fetch, che non funziona con file://
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg' };
const docRoot = path.dirname(html);
const server = http.createServer((req, res) => {
  const p = path.normalize(path.join(docRoot, decodeURIComponent(req.url.split('?')[0])));
  if (!p.startsWith(docRoot) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;
await page.goto(`http://127.0.0.1:${port}/${path.basename(html)}?render=1&w=${W}&h=${H}&preset=${preset}`, { waitUntil: 'load' });
await page.waitForFunction('window.ORIGINS_READY === true', { timeout: 120000 });
const duration = await page.evaluate(() => window.ORIGINS.duration);
const version = await page.evaluate(() => window.ORIGINS.version);

async function shot(t, file) {
  await page.evaluate((tt) => window.ORIGINS.frame(tt, 1), t);
  await page.screenshot({ path: file, type: 'jpeg', quality: 92 });
}

if (args.stills) {
  const dir = path.resolve(args.stilldir || 'build/stills');
  fs.mkdirSync(dir, { recursive: true });
  for (const t of String(args.stills).split(',').map(Number)) {
    const f = path.join(dir, `t${String(t).padStart(6, '0')}.jpg`);
    const s = Date.now(); await shot(t, f);
    console.log(`still t=${t}s -> ${path.basename(f)} (${Date.now() - s} ms)`);
  }
  await browser.close(); server.close();
  process.exit(0);
}

const from = +(args.from || 0), to = Math.min(+(args.to || duration), duration);
const frames = Math.round((to - from) * FPS);
const tmp = path.resolve(`build/frames_v${version}`);
if (!args.resume) fs.rmSync(tmp, { recursive: true, force: true });
fs.mkdirSync(tmp, { recursive: true });

// audio: gli stessi file della pagina, messi in fila con ffmpeg
const tracks = args.noaudio ? [] : await page.evaluate(() => window.ORIGINS.soundtrack());
const wavPath = path.join(tmp, 'audio.wav');
if (tracks.length) await new Promise((res, rej) => {
  const inputs = tracks.flatMap((t) => ['-i', path.join(path.dirname(html), t.file)]);
  const delayed = tracks.map((t, i) => `[${i}]adelay=${Math.round(t.start * 1000)}:all=1[a${i}]`).join(';');
  const mix = `${tracks.map((_, i) => `[a${i}]`).join('')}amix=inputs=${tracks.length}:normalize=0,volume=${tracks[0].gain}`;
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', ...inputs, '-filter_complex', `${delayed};${mix}`, wavPath], { stdio: 'inherit' });
  ff.on('exit', (c) => (c === 0 ? res() : rej(new Error('ffmpeg ' + c))));
});

console.log(`Render video: ${frames} frame ${W}x${H} @${FPS}fps, preset ${preset}`);
const t0 = Date.now();
for (let i = 0; i < frames; i++) {
  const fp = path.join(tmp, `f${String(i).padStart(6, '0')}.jpg`);
  if (args.resume && fs.existsSync(fp)) continue;
  await shot(from + i / FPS, fp);
  if (i % FPS === 0) {
    const el = (Date.now() - t0) / 1000, eta = (el / (i + 1)) * (frames - i - 1);
    process.stdout.write(`\r  ${i}/${frames}  ${(el / (i + 1) * 1000).toFixed(0)} ms/frame  ETA ${Math.round(eta / 60)} min   `);
  }
}
await browser.close(); server.close();
console.log('\nEncoding…');
await new Promise((res, rej) => {
  const ff = spawn('ffmpeg', ['-y', '-framerate', String(FPS), '-i', path.join(tmp, 'f%06d.jpg'),
    ...(args.noaudio ? [] : ['-ss', String(from), '-t', String(to - from), '-i', wavPath]),
    '-c:v', 'libx264', '-preset', args.x264 || 'veryfast', '-crf', '20', '-maxrate', '14M', '-bufsize', '28M', '-pix_fmt', 'yuv420p',
    ...(args.noaudio ? [] : ['-af', 'loudnorm=I=-18:TP=-1.5:LRA=14', '-ar', '48000', '-c:a', 'aac', '-b:a', '256k', '-shortest']), '-movflags', '+faststart', out], { stdio: 'inherit' });
  ff.on('exit', (c) => (c === 0 ? res() : rej(new Error('ffmpeg ' + c))));
});
console.log(`OK ${out}`);
