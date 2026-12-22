// Valutazione deterministica dei parametri di regia dal timeline JSON.

export const EASE = {
  linear: (x) => x,
  inSine: (x) => 1 - Math.cos((x * Math.PI) / 2),
  outSine: (x) => Math.sin((x * Math.PI) / 2),
  inOutSine: (x) => -(Math.cos(Math.PI * x) - 1) / 2,
  inQuad: (x) => x * x,
  outQuad: (x) => 1 - (1 - x) * (1 - x),
  inCubic: (x) => x * x * x,
  outCubic: (x) => 1 - Math.pow(1 - x, 3),
  inOutCubic: (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
  inExpo: (x) => (x === 0 ? 0 : Math.pow(2, 10 * x - 10)),
  outExpo: (x) => (x === 1 ? 1 : 1 - Math.pow(2, -10 * x)),
};

function evalFrames(frames, p) {
  let i = 0;
  for (let k = 0; k < frames.length; k++) if (frames[k][0] <= p) i = k;
  if (i >= frames.length - 1) return frames[frames.length - 1][1];
  const [p0, v0] = frames[i];
  const [p1, v1, ease] = frames[i + 1];
  if (p1 <= p0) return v1;
  const x = Math.min(1, Math.max(0, (p - p0) / (p1 - p0)));
  return v0 + (v1 - v0) * (EASE[ease] || EASE.linear)(x);
}

export class Timeline {
  constructor(data) {
    this.data = data;
    this.chapters = data.chapters.filter((c) => c.status === 'ready');
    // sequenza dei capitoli pronti, concatenati
    let t = 0;
    this.segments = this.chapters.map((c) => {
      const s = { chapter: c, start: t, end: t + c.duration_s };
      t += c.duration_s;
      return s;
    });
    this.duration = t;
    this._buildIntegrals();
  }

  locate(t) {
    t = Math.min(Math.max(t, 0), this.duration - 1e-6);
    const seg = this.segments.find((s) => t >= s.start && t < s.end) || this.segments[this.segments.length - 1];
    const lt = t - seg.start;
    const beats = seg.chapter.beats;
    let bi = 0;
    for (let k = 0; k < beats.length; k++) if (beats[k].start <= lt) bi = k;
    const beat = beats[bi];
    const p = Math.min(1, Math.max(0, (lt - beat.start) / beat.dur));
    return { seg, chapter: seg.chapter, beat, beatIndex: bi, local: lt, p, inBeat: lt - beat.start };
  }

  state(t) {
    const loc = this.locate(t);
    const s = Object.assign({}, loc.beat.base);
    // 'win': si mostra solo una parte del movimento, alla velocità originale (non vale per dissolvenze e titoli)
    const w = loc.beat.win, pw = w ? w[0] + (w[1] - w[0]) * loc.p : loc.p;
    for (const [k, frames] of Object.entries(loc.beat.tracks)) s[k] = evalFrames(frames, k === 'fade' || k === 'title' ? loc.p : pw);
    s.jitter_phase = this.integral('jitter_speed', t);
    return { s, loc };
  }

  // integrale numerico di un parametro (fase continua anche quando la velocità cambia)
  _buildIntegrals() {
    const step = 0.05;
    const n = Math.ceil(this.duration / step) + 2;
    this._step = step;
    this._int = { jitter_speed: new Float64Array(n) };
    let acc = 0;
    for (let i = 1; i < n; i++) {
      const tm = (i - 0.5) * step;
      const loc = this.locate(tm);
      const fr = loc.beat.tracks.jitter_speed;
      const v = fr ? evalFrames(fr, loc.p) : loc.beat.base.jitter_speed;
      acc += v * step;
      this._int.jitter_speed[i] = acc;
    }
  }

  integral(key, t) {
    const arr = this._int[key];
    const x = Math.max(0, t) / this._step;
    const i = Math.min(arr.length - 2, Math.floor(x));
    return arr[i] + (arr[i + 1] - arr[i]) * (x - i);
  }
}
