// Colonna sonora generativa: ogni cue del JSON diventa un piccolo grafo Web Audio.
// Lo stesso codice gira su AudioContext (realtime) e OfflineAudioContext (render MP4).
import { mulberry32 } from './rng.js';

function noiseBuffer(ctx, seconds, seed) {
  const rng = mulberry32(seed);
  const len = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const b = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = rng() * 2 - 1;
  return b;
}

function impulse(ctx, seconds, decay, seed) {
  const rng = mulberry32(seed);
  const len = Math.floor(ctx.sampleRate * seconds);
  const b = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c);
    for (let i = 0; i < len; i++) d[i] = (rng() * 2 - 1) * Math.pow(1 - i / len, decay);
  }
  return b;
}

// inviluppo attack/hold/release sul gain, con tempi assoluti (anche nel passato)
function envelope(g, s0, dur, peak, attack, release) {
  const a = Math.min(attack, dur * 0.5), r = Math.min(release, dur - a);
  g.gain.setValueAtTime(0.0001, s0);
  g.gain.linearRampToValueAtTime(peak, s0 + a);
  g.gain.setValueAtTime(peak, s0 + dur - r);
  g.gain.linearRampToValueAtTime(0.0001, s0 + dur);
}

export function buildMix(ctx, master, dest) {
  const out = ctx.createGain();
  out.gain.value = master.gain;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = master.compressor.threshold;
  comp.ratio.value = master.compressor.ratio;
  comp.attack.value = master.compressor.attack;
  comp.release.value = master.compressor.release;
  const rev = ctx.createConvolver();
  rev.buffer = impulse(ctx, master.reverb_seconds, master.reverb_decay, master.seed);
  const wet = ctx.createGain();
  wet.gain.value = master.reverb_mix;
  const dry = ctx.createGain();
  rev.connect(wet); wet.connect(comp); dry.connect(comp); comp.connect(out);
  const lim = ctx.createDynamicsCompressor(), l = master.limiter;
  lim.threshold.value = l.threshold; lim.knee.value = l.knee; lim.ratio.value = l.ratio; lim.attack.value = l.attack; lim.release.value = l.release;
  out.connect(lim); lim.connect(dest);
  return { dry, rev, out, noise: noiseBuffer(ctx, 4, master.seed + 1) };
}

// ------------------------------------------------------------------ strumenti
// ogni nota: inviluppo sul gain, una o più voci, spegnimento certo
function voice(n, type, mul, amp, a, len, curve, detune = 0) {
  const { ctx, t, f, out, startAt } = n;
  const o = ctx.createOscillator(); o.type = type; o.frequency.value = f * mul; o.detune.value = detune;
  const g = ctx.createGain(); g.gain.value = 0;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(amp * n.v, t + a);
  curve(g.gain, t, amp * n.v);
  o.connect(g); g.connect(n.dest || out); startAt(o, t); o.stop(t + len);
  return o;
}
const decay = (len) => (p, t) => p.exponentialRampToValueAtTime(0.0001, t + len);
const hold = (d, r) => (p, t, pk) => { p.setValueAtTime(pk, t + Math.max(0.05, d)); p.linearRampToValueAtTime(0.0001, t + Math.max(0.05, d) + r); };
function lowpass(n, fc) { const lp = n.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = fc; lp.Q.value = 0.3; lp.connect(n.out); n.dest = lp; }
function noiseHit(n, type, fc, q, amp, len) {
  const s = n.ctx.createBufferSource(); s.buffer = n.mix.noise;
  const b = n.ctx.createBiquadFilter(); b.type = type; b.frequency.value = fc; b.Q.value = q;
  const g = n.ctx.createGain(); g.gain.value = 0; g.gain.setValueAtTime(amp * n.v, n.t); g.gain.exponentialRampToValueAtTime(0.0001, n.t + len);
  s.connect(b); b.connect(g); g.connect(n.out); n.startAt(s, n.t, (n.t * 7.3) % 3); s.stop(n.t + len + 0.02);
}
const INSTRUMENTS = {
  piano(n) { const L = Math.min(3.2, 1.1 + 420 / n.f); lowpass(n, 2400 + 3200 * n.v); voice(n, 'triangle', 1, 1, 0.006, L, decay(L)); voice(n, 'sine', 2.001, 0.35, 0.004, L * 0.6, decay(L * 0.6)); voice(n, 'sine', 4.01, 0.1, 0.003, 0.35, decay(0.35)); },
  harp(n) { const L = 2.2; voice(n, 'triangle', 1, 0.95, 0.004, L, decay(L)); voice(n, 'sine', 2, 0.3, 0.003, 0.9, decay(0.9)); },
  pluck(n) { lowpass(n, 2600); voice(n, 'sawtooth', 1, 0.42, 0.004, 0.9, decay(0.9)); voice(n, 'triangle', 1, 0.6, 0.004, 1.2, decay(1.2)); },
  marimba(n) { voice(n, 'sine', 1, 1.15, 0.004, 0.8, decay(0.8)); voice(n, 'sine', 3.93, 0.28, 0.002, 0.16, decay(0.16)); },
  kalimba(n) { voice(n, 'sine', 1, 0.9, 0.004, 1.5, decay(1.5)); voice(n, 'triangle', 2, 0.16, 0.003, 0.6, decay(0.6)); voice(n, 'sine', 5.4, 0.12, 0.002, 0.18, decay(0.18)); },
  strings(n) { lowpass(n, 2800); const a = Math.min(0.45, n.d * 0.3), r = 0.7; [-7, 6].forEach((c) => voice(n, 'sawtooth', 1, 0.5, a, n.d + r + 0.05, hold(n.d, r), c)); },
  horn(n) { lowpass(n, 1900); const a = Math.min(0.09, n.d * 0.3), r = 0.3; voice(n, 'sawtooth', 1, 0.55, a, n.d + r + 0.05, hold(n.d, r), 3); voice(n, 'triangle', 1, 0.5, a, n.d + r + 0.05, hold(n.d, r), -3); },
  flute(n) {
    const a = Math.min(0.08, n.d * 0.3), r = 0.25, len = n.d + r + 0.05;
    const o = voice(n, 'triangle', 1, 0.75, a, len, hold(n.d, r)); voice(n, 'sine', 2, 0.14, a, len, hold(n.d, r));
    const l = n.ctx.createOscillator(), lg = n.ctx.createGain(); l.frequency.value = 5.1; lg.gain.value = 0;
    lg.gain.setValueAtTime(0, n.t + 0.2); lg.gain.linearRampToValueAtTime(9, n.t + 0.6); l.connect(lg); lg.connect(o.detune); n.startAt(l, n.t); l.stop(n.t + len);
  },
  bass(n) { const r = 0.2; voice(n, 'triangle', 1, 0.9, 0.012, n.d + r + 0.05, hold(n.d * 0.7, n.d * 0.3 + r)); voice(n, 'sine', 2, 0.35, 0.01, n.d, decay(n.d)); },
  drum(n) { const o = voice(n, 'sine', 1, 1, 0.003, 0.32, decay(0.3)); o.frequency.setValueAtTime(n.f * 2.4, n.t); o.frequency.exponentialRampToValueAtTime(n.f, n.t + 0.09); noiseHit(n, 'bandpass', 900, 0.8, 0.25, 0.05); },
  shaker(n) { noiseHit(n, 'highpass', 5200, 0.5, 0.9, 0.055); },
};

// Colpi grandi, ognuno con un timbro suo. n(...) = rumore filtrato, o(...) = oscillatore;
// t è relativo al colpo (negativo = prima), att = salita, poi discesa esponenziale.
const SFX = {
  // risucchio, scoppio secco e brillante, coda di campane: acuto, pochi bassi
  supernova({ n, o, k, rng }) {
    n(-1.4, 1.42, 'bandpass', 300, 6000, 1.5, 0.9 * k, 1.37);
    o(-1.4, 1.42, 'sine', 180, 1400, 0.16 * k, 1.37);
    n(0, 0.45, 'highpass', 2500, 2500, 0.5, 1.3 * k, 0.004);
    n(0, 3.5, 'bandpass', 6500, 1800, 0.8, 0.55 * k, 0.02, 0.9);
    o(0, 0.5, 'sine', 190, 60, 0.45 * k, 0.005);
    [587, 1175, 1568, 2093, 2794, 3520, 4699].forEach((f, i) => {
      o(0.02 + i * 0.05, 3 + rng() * 4, 'sine', f, f * 0.995, (0.19 - i * 0.017) * k, 0.008, 0.9);
      o(0.02 + i * 0.05, 2 + rng() * 3, 'sine', f * 1.007, f, 0.07 * k, 0.008, 0.9);
    });
  },
  // due urti sordi, roccia che si frantuma, lungo attrito: medio-basso, ruvido
  theia({ n, o, k, rng }) {
    [[0, 1], [0.38, 0.8]].forEach(([t, a]) => {
      o(t, 0.9, 'triangle', 115, 42, 1.1 * a * k, 0.006);
      n(t, 0.35, 'lowpass', 900, 200, 0.7, 1.2 * a * k, 0.004);
    });
    for (let i = 0; i < 90; i++) {           // schegge: fitte all'inizio, poi sempre più rade
      const t = 0.05 + 4.8 * Math.pow(rng(), 1.8), f = 250 + rng() * 1700;
      n(t, 0.04 + rng() * 0.14, 'bandpass', f, f * 0.6, 4, (0.5 + rng()) * k * (1 - t / 6), 0.003);
    }
    n(0.2, 7.5, 'bandpass', 170, 70, 1.4, 1.1 * k, 0.8);
    o(0.3, 7, 'sawtooth', 46, 31, 0.22 * k, 1.2);
  },
  // sibilo in discesa, schianto, mezzo secondo di vuoto, onda d'urto, detriti che ricadono
  asteroide({ n, o, k, rng }) {
    o(-1.6, 1.6, 'sine', 3200, 500, 0.2 * k, 1.57, 0.2);
    n(-1.6, 1.6, 'bandpass', 4500, 700, 6, 0.9 * k, 1.57, 0.2);
    n(0, 0.16, 'highpass', 900, 900, 0.5, 1.6 * k, 0.002, 0.05);
    o(0, 0.18, 'square', 160, 50, 0.6 * k, 0.002, 0.05);
    n(0.68, 8.2, 'lowpass', 2600, 140, 0.7, 1.25 * k, 0.35);
    o(0.68, 6.5, 'sine', 68, 22, 1.0 * k, 0.12);
    n(0.9, 7.6, 'lowpass', 800, 160, 0.7, 0.42 * k, 4.6);   // il boato continua mentre il primo colpo cala
    for (let i = 0; i < 70; i++) {
      const t = 2.2 + 5.8 * rng(), f = 600 + rng() * 3800;
      n(t, 0.03 + rng() * 0.11, 'bandpass', f, f * 0.7, 3, (0.6 + rng() * 1.4) * k * Math.min(1, (9 - t) / 4), 0.002);
    }
  },
};

// offset = tempo del film da cui parte la riproduzione; when = tempo del contesto corrispondente
export function scheduleCues(ctx, mix, cues, offset, when, seedBase) {
  // dopo un salto, gli eventi già trascorsi avrebbero tempi negativi: li si porta a 'adesso'
  const P = AudioParam.prototype, now0 = ctx.currentTime;
  const orig = {};
  ['setValueAtTime', 'linearRampToValueAtTime', 'exponentialRampToValueAtTime'].forEach((m) => {
    orig[m] = P[m];
    P[m] = function (v, t) { return orig[m].call(this, v, Math.max(t, now0)); };
  });
  try { return _schedule(ctx, mix, cues, offset, when, seedBase); }
  finally { Object.entries(orig).forEach(([m, f]) => (P[m] = f)); }
}

function _schedule(ctx, mix, cues, offset, when, seedBase) {
  const nodes = [];
  const T = (x) => when + (x - offset); // tempo film -> tempo contesto
  const now = ctx.currentTime;
  const startAt = (src, s0, bufOffset = 0) => {
    if (s0 >= now) src.start(s0, bufOffset);
    else src.start(now, bufOffset + (now - s0));
    nodes.push(src);
  };
  const route = (node, send = 0.5) => {
    node.connect(mix.dry);
    const s = ctx.createGain(); s.gain.value = send; node.connect(s); s.connect(mix.rev);
  };
  const panner = (val) => {
    if (!ctx.createStereoPanner) return ctx.createGain();
    const p = ctx.createStereoPanner(); p.pan.value = val; return p;
  };

  cues.forEach((c, ci) => {
    const end = c.start + c.dur;
    if (end <= offset) return;
    const s0 = T(c.start), s1 = T(end);
    const rng = mulberry32(seedBase + (c.idx ?? ci) * 1013);

    if (c.type === 'drone' || c.type === 'pad') {
      const g = ctx.createGain();
      envelope(g, s0, c.dur, c.gain, c.attack, c.release);
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass';
      if (Array.isArray(c.cutoff)) {
        lp.frequency.setValueAtTime(c.cutoff[0], s0);
        lp.frequency.exponentialRampToValueAtTime(c.cutoff[1], s1);
      } else lp.frequency.value = c.cutoff;
      lp.connect(g); route(g, c.type === 'pad' ? 0.8 : 0.45);
      const voices = c.type === 'pad' ? [0] : [-1, 1];
      c.freqs.forEach((f, fi) => {
        voices.forEach((v) => {
          const o = ctx.createOscillator();
          o.type = c.type === 'pad' ? 'triangle' : c.wave;
          o.frequency.value = f;
          o.detune.value = v * (c.detune || 0) + (rng() - 0.5) * 4;
          if (c.type === 'pad') {
            const lfo = ctx.createOscillator(); lfo.frequency.value = 0.15 + rng() * 0.2;
            const lg = ctx.createGain(); lg.gain.value = 5; lfo.connect(lg); lg.connect(o.detune);
            startAt(lfo, s0); lfo.stop(s1 + 0.1);
          }
          const vg = ctx.createGain(); vg.gain.value = 1 / Math.sqrt(c.freqs.length * voices.length);
          const p = panner((fi / Math.max(1, c.freqs.length - 1) - 0.5) * 0.6 + v * 0.15);
          o.connect(vg); vg.connect(p); p.connect(lp);
          startAt(o, s0); o.stop(s1 + 0.1);
        });
      });
    }

    else if (c.type === 'noise_swell' || c.type === 'riser') {
      const src = ctx.createBufferSource(); src.buffer = mix.noise; src.loop = true;
      const f = ctx.createBiquadFilter();
      const g = ctx.createGain();
      if (c.type === 'riser') {
        f.type = 'bandpass'; f.Q.value = c.q;
        f.frequency.setValueAtTime(c.f0, s0); f.frequency.exponentialRampToValueAtTime(c.f1, s1);
        g.gain.setValueAtTime(0.0001, s0);
        g.gain.exponentialRampToValueAtTime(c.gain, s1 - 0.05);
        g.gain.linearRampToValueAtTime(0.0001, s1);
      } else {
        f.type = 'lowpass';
        f.frequency.setValueAtTime(c.cutoff[0], s0); f.frequency.exponentialRampToValueAtTime(c.cutoff[1], s1);
        envelope(g, s0, c.dur, c.gain, c.attack, c.release);
      }
      src.connect(f); f.connect(g); route(g, 0.6);
      startAt(src, s0, rng() * 3); src.stop(s1 + 0.1);
    }

    else if (c.type === 'sfx') {
      const hit = c.start + c.lead;
      const part = (src, head, t, d, peak, att, send) => {
        const e0 = T(hit + t), g = ctx.createGain(); g.gain.value = 0;
        g.gain.setValueAtTime(0.0001, e0);
        g.gain.linearRampToValueAtTime(peak, e0 + att);
        g.gain.exponentialRampToValueAtTime(0.0001, e0 + d);
        head.connect(g); route(g, send);
        startAt(src, e0, src.buffer ? rng() * 3 : 0); src.stop(e0 + d + 0.02);
      };
      const ramp = (p, a, b, t, d) => { p.setValueAtTime(a, T(hit + t)); p.exponentialRampToValueAtTime(b, T(hit + t + d)); };
      SFX[c.kind]({
        k: c.gain, rng,
        n: (t, d, type, f0, f1, q, peak, att, send = 0.4) => {
          if (hit + t + d <= offset) return;
          const src = ctx.createBufferSource(); src.buffer = mix.noise; src.loop = true;
          const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q; ramp(f.frequency, f0, f1, t, d);
          src.connect(f); part(src, f, t, d, peak, att, send);
        },
        o: (t, d, wave, f0, f1, peak, att, send = 0.4) => {
          if (hit + t + d <= offset) return;
          const src = ctx.createOscillator(); src.type = wave; ramp(src.frequency, f0, f1, t, d);
          part(src, src, t, d, peak, att, send);
        },
      });
    }

    else if (c.type === 'boom') {
      const o = ctx.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(c.f0, s0);
      o.frequency.exponentialRampToValueAtTime(c.f1, s0 + c.dur * 0.6);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, s0);
      g.gain.linearRampToValueAtTime(c.gain, s0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, s1);
      const sh = ctx.createWaveShaper();
      g.gain.value = 0;
      const curve = new Float32Array(257);
      for (let i = 0; i < 257; i++) { const x = i / 128 - 1; curve[i] = Math.tanh(x * 2.2); }
      sh.curve = curve;
      o.connect(sh); sh.connect(g); route(g, 0.35);
      startAt(o, s0); o.stop(s1 + 0.1);
      // transiente
      const n = ctx.createBufferSource(); n.buffer = mix.noise;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2500;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(c.gain * 0.6, s0); ng.gain.exponentialRampToValueAtTime(0.0001, s0 + 0.6);
      n.connect(lp); lp.connect(ng); route(ng, 0.6);
      startAt(n, s0); n.stop(s0 + 0.7);
    }

    else if (c.type === 'crackle' || c.type === 'sparkle') {
      // eventi di Poisson generati dall'inizio del cue (deterministici), si suonano solo quelli futuri
      let tt = 0;
      const dens = (x) => {
        if (c.type === 'sparkle') return c.density;
        const [a, b, e] = c.density; const p = x / c.dur;
        return p < 0.5 ? a + (b - a) * (p / 0.5) : b + (e - b) * ((p - 0.5) / 0.5);
      };
      while (tt < c.dur) {
        tt += -Math.log(1 - rng() * 0.999) / Math.max(0.1, dens(tt));
        const r1 = rng(), r2 = rng(), r3 = rng();
        const at = c.start + tt;
        if (tt >= c.dur || at < offset) continue;
        const e0 = T(at);
        const p = panner(r2 * 1.6 - 0.8);
        const g = ctx.createGain();
        if (c.type === 'crackle') {
          const n = ctx.createBufferSource(); n.buffer = mix.noise;
          const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1200 + r1 * 5000; bp.Q.value = 3;
          const d = 0.008 + r3 * 0.03;
          g.gain.setValueAtTime(c.gain * (0.3 + r3), e0); g.gain.exponentialRampToValueAtTime(0.0001, e0 + d);
          n.connect(bp); bp.connect(g); g.connect(p); route(p, 0.5);
          startAt(n, e0, r1 * 3); n.stop(e0 + d + 0.01);
        } else {
          const o = ctx.createOscillator(); o.type = 'sine';
          o.frequency.value = c.scale[Math.floor(r1 * c.scale.length)];
          const d = 1.2 + r3 * 2.2;
          g.gain.setValueAtTime(0.0001, e0); g.gain.linearRampToValueAtTime(c.gain * (0.4 + 0.6 * r3), e0 + 0.004);
          g.gain.exponentialRampToValueAtTime(0.0001, e0 + d);
          o.connect(g); g.connect(p); route(p, 0.9);
          startAt(o, e0); o.stop(e0 + d + 0.05);
        }
      }
    }

    else if (c.type === 'notes') {
      const bus = ctx.createGain(); bus.gain.value = c.gain;
      const p = panner(c.pan || 0); bus.connect(p); route(p, c.send);
      const play = INSTRUMENTS[c.inst];
      c.notes.forEach(([f, off, d, v]) => { if (c.start + off + 0.05 >= offset) play({ ctx, mix, out: bus, f, t: T(c.start + off), d, v, startAt }); });
    }

    else if (c.type === 'melody') {
      // leitmotiv: triangolo + sinusoide all'ottava inferiore, molto riverbero
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = c.cutoff || 2400;
      const bus = ctx.createGain(); bus.gain.value = c.gain;
      lp.connect(bus); route(bus, 0.9);
      c.notes.forEach(([f, off, d]) => {
        const at = c.start + off;
        if (at + d + 1 < offset) return;
        const e0 = T(at), rel = d * 1.3 + 0.6;
        [[1, 'triangle', 1], [0.5, 'sine', 0.6]].forEach(([mul, wave, amp]) => {
          const o = ctx.createOscillator(); o.type = wave; o.frequency.value = f * mul;
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.0001, e0);
          g.gain.linearRampToValueAtTime(amp, e0 + 0.09);
          g.gain.setValueAtTime(amp * 0.85, e0 + d * 0.6);
          g.gain.exponentialRampToValueAtTime(0.0001, e0 + rel);
          o.connect(g); g.connect(lp);
          startAt(o, e0); o.stop(e0 + rel + 0.05);
        });
      });
    }

    else if (c.type === 'pulse') {
      // battito che accelera (lub-dub)
      let tt = 0;
      while (tt < c.dur) {
        const bpm = c.bpm[0] + (c.bpm[1] - c.bpm[0]) * Math.pow(tt / c.dur, 1.6);
        const at = c.start + tt;
        tt += 60 / bpm;
        if (at < offset) continue;
        [0, 0.18].forEach((dd, k) => {
          const e0 = T(at + dd);
          const o = ctx.createOscillator(); o.type = 'sine';
          o.frequency.setValueAtTime(c.freq * (k ? 1.2 : 1.6), e0);
          o.frequency.exponentialRampToValueAtTime(c.freq * 0.7, e0 + 0.25);
          const g = ctx.createGain();
          const amp = c.gain * (k ? 0.55 : 1) * (0.5 + 0.5 * tt / c.dur);
          g.gain.setValueAtTime(0.0001, e0); g.gain.linearRampToValueAtTime(amp, e0 + 0.01);
          g.gain.exponentialRampToValueAtTime(0.0001, e0 + 0.35);
          o.connect(g); route(g, 0.3);
          startAt(o, e0); o.stop(e0 + 0.4);
        });
      }
    }
  });
  return nodes;
}

// I suoni si creano poco prima che servano: programmare tutto il film insieme satura il thread audio.
const LOOKAHEAD = 4, PUMP_MS = 500;

export class AudioEngine {
  constructor(data) {
    this.data = data;
    this.ctx = null;
    this.muted = false;
    this.bus = null;
  }
  ensure() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AC();
    this.mix = buildMix(this.ctx, this.data.audio_master, this.ctx.destination);
    this.mix.out.gain.value = this.muted ? 0 : this.data.audio_master.gain;
  }
  allCues(timeline) {
    const cues = [];
    timeline.segments.forEach((sg) => (sg.chapter.audio || []).forEach((c) => cues.push({ ...c, start: c.start + sg.start, idx: cues.length })));
    return cues;
  }
  play(timeline, offset) {
    this.ensure();
    this.stop();
    if (this.ctx.state === 'suspended') this.ctx.resume();
    const when = this.ctx.currentTime + 0.06;
    this.startCtx = when;
    this.startOffset = offset;
    this.nodes = [];
    this.pending = this.allCues(timeline).filter((c) => c.start + c.dur > offset).sort((a, b) => a.start - b.start);
    this.pump();
    this.timer = setInterval(() => this.pump(), PUMP_MS);
  }
  pump() {
    const horizon = this.time() + LOOKAHEAD;
    const due = [];
    while (this.pending.length && this.pending[0].start <= horizon) due.push(this.pending.shift());
    if (!due.length) return;
    const nodes = scheduleCues(this.ctx, this.mix, due, this.startOffset, this.startCtx, this.data.audio_master.seed);
    nodes.forEach((n) => { this.nodes.push(n); n.onended = () => { const i = this.nodes.indexOf(n); if (i >= 0) this.nodes.splice(i, 1); }; });
  }
  stop() {
    clearInterval(this.timer);
    this.pending = [];
    (this.nodes || []).forEach((n) => { n.onended = null; try { n.stop(); } catch (e) {} });
    this.nodes = [];
  }
  time() {
    return this.ctx ? this.startOffset + (this.ctx.currentTime - this.startCtx) : null;
  }
  setMuted(m) {
    this.muted = m;
    if (this.ctx) this.mix.out.gain.setTargetAtTime(m ? 0 : this.data.audio_master.gain, this.ctx.currentTime, 0.05);
  }
}

// offline: il contesto si ferma ogni pochi secondi per creare solo i suoni imminenti
export function scheduleProgressive(ctx, mix, cues, duration, seed, offset = 0) {
  const list = cues.filter((c) => c.start + c.dur > offset).sort((a, b) => a.start - b.start);
  const upTo = (t) => { const due = []; while (list.length && list[0].start <= offset + t + LOOKAHEAD) due.push(list.shift()); if (due.length) scheduleCues(ctx, mix, due, offset, 0, seed); };
  upTo(0);
  for (let t = 2; t < duration - 0.5; t += 2) ctx.suspend(t).then(() => { upTo(t); ctx.resume(); });
}

// render offline -> WAV PCM 16 bit
export async function renderOffline(data, timeline, sampleRate = 48000) {
  const len = Math.ceil(timeline.duration * sampleRate);
  const ctx = new OfflineAudioContext(2, len, sampleRate);
  const mix = buildMix(ctx, data.audio_master, ctx.destination);
  const eng = new AudioEngine(data);
  scheduleProgressive(ctx, mix, eng.allCues(timeline), timeline.duration, data.audio_master.seed);
  const buf = await ctx.startRendering();
  const L = buf.getChannelData(0), R = buf.getChannelData(1);
  const bytes = new Uint8Array(44 + len * 4);
  const dv = new DataView(bytes.buffer);
  const wstr = (o, s) => [...s].forEach((ch, i) => dv.setUint8(o + i, ch.charCodeAt(0)));
  wstr(0, 'RIFF'); dv.setUint32(4, 36 + len * 4, true); wstr(8, 'WAVE'); wstr(12, 'fmt ');
  dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 2, true);
  dv.setUint32(24, sampleRate, true); dv.setUint32(28, sampleRate * 4, true);
  dv.setUint16(32, 4, true); dv.setUint16(34, 16, true); wstr(36, 'data'); dv.setUint32(40, len * 4, true);
  for (let i = 0; i < len; i++) {
    dv.setInt16(44 + i * 4, Math.max(-1, Math.min(1, L[i])) * 32767, true);
    dv.setInt16(46 + i * 4, Math.max(-1, Math.min(1, R[i])) * 32767, true);
  }
  return bytes;
}
