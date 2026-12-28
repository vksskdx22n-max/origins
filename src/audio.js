// Colonna sonora registrata: un file per capitolo (data/soundtrack.py), agganciato all'orologio del film.
// Ogni file ha una coda che si sovrappone al capitolo seguente: nessun taglio tra capitoli.
const FADE_IN = 0.25, FADE_OUT = 0.3, PRELOAD = 25, PUMP_MS = 400;

export class AudioEngine {
  constructor(data) {
    this.data = data.soundtrack;
    this.ctx = null;
    this.muted = false;
    this.gen = 0;
    this.raw = new Map();      // capitolo -> Promise<ArrayBuffer>
    this.decoded = new Map();  // capitolo -> Promise<AudioBuffer>
    this.sources = [];
  }
  fetch(id) {
    if (!this.raw.has(id)) {
      const p = fetch(this.data.files[id]).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); });
      p.catch((e) => { console.warn('audio non caricato', id, e); this.raw.delete(id); });
      this.raw.set(id, p);
    }
    return this.raw.get(id);
  }
  buffer(id) {
    if (!this.decoded.has(id)) {
      const p = this.fetch(id).then((b) => new Promise((ok, ko) => this.ctx.decodeAudioData(b.slice(0), ok, ko)));
      p.catch(() => this.decoded.delete(id));
      this.decoded.set(id, p);
    }
    return this.decoded.get(id);
  }
  ensure() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AC();
    this.out = this.ctx.createGain();
    this.out.gain.value = this.muted ? 0 : this.data.gain;
    this.out.connect(this.ctx.destination);
  }
  play(timeline, offset) {
    this.ensure();
    this.stop();
    if (this.ctx.state === 'suspended') this.ctx.resume();
    this.timeline = timeline;
    this.startCtx = this.ctx.currentTime + 0.06;
    this.startOffset = offset;
    this.bus = this.ctx.createGain();
    this.bus.connect(this.out);
    this.queued = new Set();
    this.pump();
    this.timer = setInterval(() => this.pump(), PUMP_MS);
  }
  pump() {
    const t = this.time(), gen = this.gen;
    const segs = this.timeline.segments.filter((s) => this.data.files[s.chapter.id]);
    segs.forEach((sg, i) => {
      const id = sg.chapter.id;
      // in memoria restano solo i capitoli vicini: un file decodificato pesa decine di MB
      if (sg.end + 60 < t || sg.start > t + 90) { this.decoded.delete(id); return; }
      if (sg.start - PRELOAD > t || sg.end + 6 <= t || this.queued.has(id)) return;
      this.queued.add(id);
      this.buffer(id).then((buf) => { if (gen === this.gen) this.schedule(sg.start, buf); },
        () => { if (gen === this.gen) this.queued.delete(id); });
    });
  }
  schedule(segStart, buf) {
    const now = this.ctx.currentTime;
    let when = this.startCtx + segStart - this.startOffset, from = 0;
    if (when < now + 0.02) { from = now + 0.02 - when; when = now + 0.02; }
    if (from >= buf.duration) return;
    const src = this.ctx.createBufferSource(), g = this.ctx.createGain();
    src.buffer = buf;
    if (from > 0.05 || this.startOffset > 0.05) { g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(1, when + FADE_IN); }
    src.connect(g); g.connect(this.bus);
    src.start(when, from);
    this.sources.push(src);
    src.onended = () => { this.sources = this.sources.filter((s) => s !== src); };
  }
  stop() {
    clearInterval(this.timer);
    this.gen++;
    if (!this.bus) return;
    const now = this.ctx.currentTime, bus = this.bus;
    bus.gain.setValueAtTime(1, now);
    bus.gain.linearRampToValueAtTime(0, now + FADE_OUT);
    this.sources.forEach((s) => { s.onended = null; try { s.stop(now + FADE_OUT + 0.02); } catch (e) {} });
    this.sources = [];
    this.bus = null;
    setTimeout(() => bus.disconnect(), 800);
  }
  time() {
    // la musica parte con un piccolo ritardo: nel frattempo il film non deve tornare indietro,
    // altrimenti sul cambio capitolo rimbalza fra i due capitoli all'infinito
    return this.ctx ? this.startOffset + Math.max(0, this.ctx.currentTime - this.startCtx) : null;
  }
  setMuted(m) {
    this.muted = m;
    if (this.ctx) this.out.gain.setTargetAtTime(m ? 0 : this.data.gain, this.ctx.currentTime, 0.08);
  }
}
