#!/usr/bin/env python3
"""ORIGINS — colonna sonora: orchestra campionata + pochi ambienti registrati, resa offline per capitolo.
La partitura nasce dalla timeline (durate e istanti delle scene): stesso orologio delle immagini.
Uso:  python3 data/soundtrack.py            tutto il film (campioni in build/audio_src, vedi fetch_samples)
      python3 data/soundtrack.py c3 c7      solo quei capitoli; gli altri restano quelli del manifest
Campioni: VSCO 2 Community Edition (CC0) · ESC-50 di K. J. Piczak (CC BY-NC 3.0)."""
import csv, glob, json, math, os, random, re, subprocess, sys, tempfile
from pathlib import Path
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, fftconvolve, resample_poly, sosfilt

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "data"))
import build_timeline as bt  # noqa: E402
import score  # noqa: E402

AUDIO_VERSION = "0.39"
MIX_GAIN = 0.84          # guadagno unico del film, fisso: un capitolo rifatto da solo resta allo stesso livello
SRC = Path(os.environ.get("ORIGINS_SAMPLES", ROOT / "build" / "audio_src"))
SR, TAIL = 48000, 6.0
PC = {'C':0,'C#':1,'D':2,'D#':3,'E':4,'F':5,'F#':6,'G':7,'G#':8,'A':9,'A#':10,'B':11}
ESC_WANT = {'chirping_birds':6,'water_drops':4,'pouring_water':5,'sea_waves':6,'crickets':3,'wind':6,'crackling_fire':6,'rain':6,'frog':3,'insects':4,'thunderstorm':5,'fireworks':3}

def fetch_samples():
    """clona solo i file che servono (cloni parziali)"""
    vsco = ["/Keys/Upright Piano/Player_dyn1_rr1_*.wav", "/Strings/Harp/*", "/Strings/Violin Section/susVib/*_v1.wav",
            "/Strings/Viola Section/susvib/*_v1_1.wav", "/Strings/Cello Section/susvib/*_v1_1.wav", "/Strings/Cello Section/trem/*_v2_1.wav",
            "/Strings/Solo Contrabass/SusVib/*_v1_rr1.wav", "/Brass/F Horn/sus/*_v1_1.wav", "/Brass/Tuba/sus/*", "/Brass/Tenor Trombone/sus/*",
            "/Woodwinds/Flute/susNV/*_v1_1.wav", "/Woodwinds/Oboe/Sus/*_v1_Main.wav", "/Woodwinds/Clarinet/susLong/*_v1_rr1_sum.wav",
            "/Percussion/Timpani/Timpani?_Hit_v1_rr1_Sum.wav", "/Percussion/Timpani/Rolls/*", "/Percussion/cymbal-crash1_?f_rr1.wav",
            "/Percussion/susCymb1-cresc*", "/Percussion/susCymb1-hit_fff_rr1.wav", "/Percussion/gongHit_*.wav", "/Percussion/BDrumNewhit_v[35]_rr1_Sum.wav"]
    with open(SRC / "esc50.txt", "w") as f: f.write("/meta/*\n")
    def clone(url, name, patterns):
        d = SRC / name
        if not d.exists(): subprocess.run(["git", "clone", "-q", "--filter=blob:none", "--no-checkout", url, str(d)], check=True)
        subprocess.run(["git", "-C", str(d), "sparse-checkout", "set", "--no-cone", "--stdin"], input="\n".join(patterns), text=True, check=True)
        subprocess.run(["git", "-C", str(d), "checkout", "-q", "HEAD"], check=True)
    SRC.mkdir(parents=True, exist_ok=True)
    clone("https://github.com/sgossner/VSCO-2-CE.git", "vsco", vsco)
    clone("https://github.com/karolpiczak/ESC-50.git", "esc", ["/meta/*"])
    clone("https://github.com/karolpiczak/ESC-50.git", "esc", ["/meta/*"] + ["/audio/" + r["filename"] for r in esc_rows()])

def esc_rows():
    left, out = dict(ESC_WANT), []
    for r in csv.DictReader(open(SRC / "esc" / "meta" / "esc50.csv")):
        if left.get(r["category"], 0) > 0: left[r["category"]] -= 1; out.append(r)
    return out

# ---------------------------------------------------------------- campioni
_cache = {}
def load(p):
    if p in _cache: return _cache[p]
    import warnings
    with warnings.catch_warnings():
        warnings.simplefilter("ignore"); r, x = wavfile.read(p)
    if x.dtype == np.uint8: x = (x.astype(np.float32) - 128) / 128
    elif x.dtype.kind == 'i': x = x.astype(np.float32) / np.iinfo(x.dtype).max
    x = x.astype(np.float32)
    if x.ndim == 1: x = np.stack([x, x], 1)
    if r != SR: x = resample_poly(x, SR, r, axis=0).astype(np.float32)
    on = np.argmax(np.abs(x).max(1) > 0.02 * np.abs(x).max())
    _cache[p] = x[max(0, on - 200):]
    return _cache[p]

def f0(x):
    s = x[int(.3*SR):int(.3*SR)+16384].mean(1)
    if len(s) < 16384: s = np.pad(x[:16384].mean(1), (0, max(0, 16384 - len(x[:16384]))))
    ac = np.fft.irfft(np.abs(np.fft.rfft(s, 32768))**2)[:8000]
    lo = SR // 2500; d = np.argmax(ac[lo:] < 0) + lo; pk = ac[d:].max()
    i = d + np.argmax(ac[d:] > 0.85 * pk)
    while i + 1 < len(ac) and ac[i+1] > ac[i]: i += 1
    return SR / i

def bank(pattern, piano=False):
    files = sorted(glob.glob(str(SRC / "vsco" / pattern)))
    if not files: sys.exit("Campioni mancanti: " + pattern)
    if piano: return {21 + 2 * int(p[-7:-4]): p for p in files}
    items = []
    for p in files:
        m = re.search(r'_([A-G]#?)(\d)', os.path.basename(p))
        if m: items.append((12 * (int(m[2]) + 1) + PC[m[1]], p))
    # la convenzione delle ottave cambia da strumento a strumento: si misura
    offs = [int(round((69 + 12*np.log2(f0(load(p))/440) - n) / 12)) * 12 for n, p in items[len(items)//3:len(items)//3+5]]
    off = int(np.median(offs))
    return {n + off: p for n, p in items}

INST, RANGE = {}, {"vln": (55, 93), "vla": (48, 79), "vc": (36, 69), "cb": (28, 50), "horn": (41, 70), "fl": (60, 93), "ob": (58, 86),
                   "cl": (50, 84), "harp": (36, 96), "pno": (36, 90), "tuba": (28, 50), "tbn": (36, 65), "trem": (36, 67)}
def setup():
    S = "Strings/"
    for k, pat in dict(vln=S+"Violin Section/susVib/*.wav", vla=S+"Viola Section/susvib/*.wav", vc=S+"Cello Section/susvib/*.wav",
                       cb=S+"Solo Contrabass/SusVib/*.wav", harp=S+"Harp/*.wav", trem=S+"Cello Section/trem/*.wav", horn="Brass/F Horn/sus/*.wav",
                       tuba="Brass/Tuba/sus/*.wav", tbn="Brass/Tenor Trombone/sus/*.wav", fl="Woodwinds/Flute/susNV/*.wav",
                       ob="Woodwinds/Oboe/Sus/*.wav", cl="Woodwinds/Clarinet/susLong/*.wav").items():
        INST[k] = bank(pat)
    INST["pno"] = bank("Keys/Upright Piano/Player*.wav", True)

_norm = {}
def fit(inst, m):
    lo, hi = RANGE[inst]
    while m < lo: m += 12
    while m > hi: m -= 12
    return m

class Mix:
    def __init__(s, dur):
        s.n = int(dur * SR); s.dry = np.zeros((s.n, 2), np.float32); s.send = np.zeros((s.n, 2), np.float32)
    def add(s, x, t, g, pan=0.0, rv=.35):
        a = int(t * SR)
        if a < 0: x, a = x[-a:], 0
        x = x[:max(0, s.n - a)] * (g * np.array([min(1, 1-pan), min(1, 1+pan)], np.float32))
        s.dry[a:a+len(x)] += x; s.send[a:a+len(x)] += x * rv
    def note(s, inst, m, t, d, g, att=.01, rel=.8, pan=0.0, rv=.45):
        m = fit(inst, m); B = INST[inst]; n = min(B, key=lambda k: abs(k - m)); key = (inst, m)
        if key not in _norm:
            x = load(B[n]); x = x / (np.sqrt(np.mean(x[:2*SR]**2)) + 1e-9) * 0.1
            idx = np.arange(0, len(x) - 1, 2 ** ((m - n) / 12))
            _norm[key] = np.stack([np.interp(idx, np.arange(len(x)), x[:, c]) for c in (0, 1)], 1).astype(np.float32)
        x = _norm[key]
        if d is None: d = max(.3, len(x) / SR - rel)
        L = int((d + rel) * SR)
        if inst in ('pno', 'harp'): L = min(L, len(x))
        while len(x) < L:   # nota tenuta: si prolunga il corpo del suono con dissolvenze incrociate
            f = min(int(.8 * SR), int(len(x) * .3)); cut = int(len(x) * .82); body = x[int(len(x) * .3):cut]
            w = np.linspace(0, 1, f, dtype=np.float32)[:, None]
            head = x[:cut]
            x = np.concatenate([head[:-f], head[-f:] * np.cos(w*np.pi/2) + body[:f] * np.sin(w*np.pi/2), body[f:]])
        x = x[:L].copy(); a = max(1, min(int(att * SR), L // 2)); r = max(1, min(int(rel * SR), L - a))
        x[:a] *= (np.linspace(0, 1, a, dtype=np.float32)[:, None]) ** 1.5
        x[-r:] *= (np.linspace(1, 0, r, dtype=np.float32)[:, None]) ** 1.5
        s.add(x, t, g, pan, rv)
    def hit(s, name, t, g, pan=0.0, rv=.55, pitch=0, fade=1.5, maxd=12.0):
        x = load(str(SRC / "vsco" / "Percussion" / name)); x = x / (np.abs(x).max() + 1e-9)
        if pitch:
            idx = np.arange(0, len(x) - 1, 2 ** (pitch / 12))
            x = np.stack([np.interp(idx, np.arange(len(x)), x[:, c]) for c in (0, 1)], 1).astype(np.float32)
        x = x[:int(maxd * SR)].copy(); r = min(int(fade * SR), len(x))
        x[-r:] *= np.linspace(1, 0, r, dtype=np.float32)[:, None]
        s.add(x, t, g, pan, rv)
    def render(s, secs=3.4):
        t = np.arange(int(secs * SR)) / SR
        ir = np.random.default_rng(3).standard_normal((len(t), 2)) * np.exp(-t * 6.9 / secs)[:, None]
        ir = sosfilt(butter(1, 5000, 'low', fs=SR, output='sos'), ir, axis=0); ir[:int(.014*SR)] = 0; ir /= np.sqrt((ir**2).sum(0))
        y = s.dry + .55 * np.stack([fftconvolve(s.send[:, c], ir[:, c])[:s.n] for c in (0, 1)], 1)
        y = sosfilt(butter(2, 28, 'high', fs=SR, output='sos'), y, axis=0).astype(np.float32)
        y[-SR:] *= np.linspace(1, 0, SR, dtype=np.float32)[:, None]
        return y

# ---------------------------------------------------------------- ambienti registrati
AMB = {}
def ambience(mix, cat, t0, t1, g, pan=0.0, rate=1.0, fade=2.5, rv=.12):
    clips = []
    for p in AMB[cat]:
        c = load(p); c = c / (np.sqrt(np.mean(c**2)) + 1e-9) * 0.1
        if rate != 1.0:
            idx = np.arange(0, len(c) - 1, rate)
            c = np.stack([np.interp(idx, np.arange(len(c)), c[:, i]) for i in (0, 1)], 1).astype(np.float32)
        clips.append(c)
    L = int((t1 - t0) * SR); out = np.zeros((L + 12*SR, 2), np.float32); a = k = 0; f = int(1.4 * SR)
    while a < L:
        c = clips[k % len(clips)].copy(); w = np.linspace(0, 1, f, dtype=np.float32)[:, None]
        c[:f] *= np.sin(w*np.pi/2); c[-f:] *= np.cos(w*np.pi/2)
        out[a:a+len(c)] += c; a += len(c) - f; k += 1
    out = out[:L]; r = int(min(fade, (t1 - t0) / 2.2) * SR)
    w = np.linspace(0, 1, r, dtype=np.float32)[:, None]; out[:r] *= w; out[-r:] *= w[::-1]
    mix.add(out, t0, g, pan, rv)

# scena: [(categoria, volume, pan, velocità)]
SCENE_AMB = {
    "magma": [("crackling_fire", .5, 0, .55)], "superficie": [("crackling_fire", .35, -.2, .6)], "pioggia": [("rain", .55, 0, 1)],
    "oceani": [("sea_waves", .45, 0, 1)], "abisso": [("water_drops", .12, .3, .7)], "tappeti": [("sea_waves", .2, -.2, .8)],
    "palla_di_neve": [("wind", .45, 0, .85)], "cambriano": [("sea_waves", .16, 0, .7)], "tiktaalik": [("frog", .14, .3, .8), ("sea_waves", .15, -.3, 1)],
    "foreste": [("insects", .12, -.3, 1), ("frog", .12, .4, 1)], "meganeura": [("insects", .2, .2, .8)], "mari": [("sea_waves", .18, 0, .75)],
    "cielo": [("wind", .2, 0, 1.15)], "fiori": [("chirping_birds", .18, .3, 1.1), ("insects", .06, -.4, 1)], "prime_ore": [("crackling_fire", .8, 0, .85)],
    "tsunami": [("sea_waves", .85, 0, .75)], "buio": [("wind", .4, 0, .75)], "rinascita": [("chirping_birds", .25, -.3, 1)],
    "balene": [("sea_waves", .28, 0, .85)], "ghiacci": [("wind", .45, 0, 1)], "antenato": [("chirping_birds", .3, -.3, .95)],
    "laetoli": [("crickets", .1, .3, 1)], "erectus_cammina": [("chirping_birds", .2, .3, .9)], "fuoco": [("crackling_fire", .85, 0, 1), ("crickets", .1, .4, 1)],
    "fiume": [("pouring_water", .2, .45, 1, .68), ("chirping_birds", .28, -.4, 1)], "arte": [("crackling_fire", .25, -.2, 1)],
}

def thunder(mix, name, t, g, rate=1.0, pan=0.0):
    """tuono registrato (ESC-50), rallentato per dargli peso"""
    x = load(str(SRC / "esc" / "audio" / name)); x = x / np.abs(x).max()
    idx = np.arange(0, len(x) - 1, rate)
    x = np.stack([np.interp(idx, np.arange(len(x)), x[:, c]) for c in (0, 1)], 1).astype(np.float32)
    f = int(1.8 * SR); x[-f:] *= np.linspace(1, 0, f)[:, None]; x[:480] *= np.linspace(0, 1, 480)[:, None]
    mix.add(x, t, g, pan, .5)

# (file, ritardo dal colpo, volume, velocità, pan)
THUNDER = [("1-23222-B-19.wav", -.6, .95, .8, 0.0), ("1-115521-A-19.wav", 1.6, .6, .65, .3), ("1-23222-A-19.wav", 3.4, .45, .6, -.3)]

def thunder_hit(mix, t, big):
    mix.hit("BDrumNewhit_v5_rr1_Sum.wav", t, .75, 0, .7, pitch=-4)
    for name, dt, g, rate, pan in THUNDER: thunder(mix, name, t + dt, g * big, rate, pan)

# ---------------------------------------------------------------- Big Bang: esplosione tipo ordigno atomico
BLAST = ["1-115545-B-48.wav", "1-115545-C-48.wav", "1-23222-B-19.wav", "1-23222-A-19.wav", "1-115521-A-19.wav"]

def big_bang(y, t, total):
    """schiocco, boato cupo, onda d'urto e coda lunga, su un bus a parte compresso; intanto la musica si abbassa"""
    m = Mix(total + TAIL)
    def rec(name, rate):
        x = load(str(SRC / "esc" / "audio" / name)); x = x / np.abs(x).max()
        idx = np.arange(0, len(x) - 1, rate)
        return np.stack([np.interp(idx, np.arange(len(x)), x[:, i]) for i in (0, 1)], 1).astype(np.float32)
    def put(x, at, g, pan=0.0, att=.005, rel=1.8, lp=None):
        x = x.copy()
        if lp: x = sosfilt(butter(2, lp, 'low', fs=SR, output='sos'), x, axis=0).astype(np.float32); x /= np.abs(x).max() + 1e-9
        a = max(1, int(att * SR)); r = min(int(rel * SR), len(x) - a)
        x[:a] *= np.linspace(0, 1, a)[:, None]; x[-r:] *= np.linspace(1, 0, r)[:, None]
        m.add(x, at, g, pan, .45)
    crack, boom, th1, th2, th3 = BLAST
    put(rec(crack, .8), t, .8, rel=1)
    put(rec(boom, .35), t + .02, .9, rel=2, lp=900)
    for dt, p, g in ((0, -12, 1.0), (.09, -7, .7), (.22, -15, .8)): m.hit("BDrumNewhit_v5_rr1_Sum.wav", t + dt, g, 0, .8, pitch=p)
    put(rec(th1, .5), t, 1.0, rel=3, lp=1500)
    put(rec(th2, .4), t + 1.8, .8, -.3, att=.8, rel=4, lp=700)
    put(rec(th3, .4), t + 3.6, .7, .3, att=1, rel=5, lp=600)
    m.hit("Timpani/Rolls/Timpani1_Roll_v5_rr1_Sum.wav", t + .1, .7, 0, .7, pitch=-7, maxd=11, fade=8)
    wind = np.concatenate([rec(Path(f).name, .55) for f in AMB["wind"][:2]]); wind /= np.abs(wind).max()
    put(wind[:int(8 * SR)], t + .3, .55, att=.9, rel=5, lp=1800)
    e = np.tanh(m.render(4.5) * 1.7) * .85
    n = np.arange(len(y)) / SR
    duck = np.interp(n, [0, t - .8, t - .05, t + 7, t + 11, n[-1]], [1, 1, .2, .2, 1, 1]).astype(np.float32)
    return y * duck[:, None] + e / MIX_GAIN

# ---------------------------------------------------------------- orchestrazione
# per capitolo: strumenti solisti in rotazione e accompagnamenti in rotazione (mai due scene di fila uguali)
COLOR = {
    "c1": (["horn", "fl", "vln", "cl"], ["none", "harp", "none", "piano"]),
    "c2": (["horn", "vln", "fl", "ob"], ["harp", "none", "piano", "harp"]),
    "c3": (["horn", "tbn", "vln", "cl"], ["none", "trem", "none", "harp"]),
    "c4": (["cl", "fl", "ob", "vc"], ["harp", "piano", "harp", "none"]),
    "c5": (["ob", "fl", "horn", "cl"], ["harp", "none", "piano", "none"]),
    "c6": (["horn", "ob", "vln", "vc"], ["none", "harp", "trem", "none"]),
    "c7": (["vc", "cl", "horn", "vln"], ["piano", "none", "trem", "none"]),
    "c8": (["fl", "cl", "horn", "vln"], ["harp", "piano", "none", "harp"]),
    "c9": (["fl", "cl", "vc", "horn", "ob"], ["piano", "harp", "none", "piano"]),
}
LEAD_OCT = {"vc": -12, "tbn": -12, "horn": -12, "fl": 0, "ob": 0, "cl": 0, "vln": 0}
LEAD_GAIN = {"vc": .75, "tbn": .55, "horn": .62, "fl": .5, "ob": .45, "cl": .6, "vln": .5}

def chapter(cid, beats, total, is_last):
    C, rng = score.CH[cid], random.Random(cid + "v029")
    mix = Mix(total + TAIL); leads, accs = COLOR[cid]
    target = 4.2 if C["bpm"] >= 96 else 4.8 if C["bpm"] >= 84 else 5.4
    prev_name, bar_no, scene_no = None, 0, 0
    for bi, b in enumerate(beats):
        th, en = C["beats"][b["id"]]
        for cat, g, pan, rate, *frm in SCENE_AMB.get(b["id"], []):    # quinto valore: entra da quella frazione della scena
            ambience(mix, cat, b["start"] + (frm[0] * b["dur"] if frm else -.6), b["start"] + b["dur"] + 1.2, g, pan, rate)
        events(mix, b)          # i colpi valgono anche nelle scene senza musica (impatto)
        if not th: prev_name = None; continue
        name = th.rstrip("*"); prog, theme = score.THEMES[name]
        if name != prev_name: bar_no = 0
        prev_name = name
        is_title = b["id"].startswith("titolo")
        final = is_last and bi == len(beats) - 1
        n = max(1, round(b["dur"] / target)); L = b["dur"] / n
        lead, acc = leads[scene_no % len(leads)], accs[scene_no % len(accs)]
        scene_no += 1
        loud = [.55, .66, .8, .94, 1.08][en]
        for i in range(n):
            t0 = b["start"] + i * L
            ch = prog[bar_no % len(prog)]
            if final and i >= n - 2: ch = C["tonic"]
            v = score.voicing(ch, 55); bass = 36 + (score.parse(ch)[2] - 36) % 12
            hum = lambda: .9 + .2 * rng.random()
            d, rel = L + .25, 1.5
            att = 1.6 if i == 0 else .9
            # archi: la sezione cresce con l'energia
            mix.note("vc", bass + 12, t0, d, .62 * loud * hum(), att, rel, .2, .35)
            mix.note("vla", v[0], t0 + .05, d, .42 * loud * hum(), att, rel, -.08)
            mix.note("vln", v[1] + 12 if en >= 2 else v[1], t0 + .1, d, .40 * loud * hum(), att + .3, rel, -.35)
            if en >= 2: mix.note("cb", bass, t0, d, .46 * loud, att, rel, .3, .25); mix.note("vla", v[-1], t0, d, .3 * loud, att, rel, .05)
            if en >= 4:
                mix.note("vln", v[-1] + 12, t0, d, .24, att + .4, rel, -.3)
                mix.note("horn", v[0] - 12, t0, d, .24, .5, 1.2, .35, .6); mix.note("horn", v[2] - 12, t0, d, .2, .5, 1.2, .25, .6)
                mix.hit("Timpani/Timpani2_Hit_v1_rr1_Sum.wav" if bar_no % 2 == 0 else "Timpani/Timpani4_Hit_v1_rr1_Sum.wav", t0, .14, .1, .5, maxd=4)
            # accompagnamento
            chordn = score.voicing(ch, 60) + [score.voicing(ch, 60)[0] + 12]
            if (acc == "harp" or is_title or en == 0) and not final:
                order = [0, 1, 2, 3] if bar_no % 2 == 0 else [3, 2, 0, 1]
                step = L / 6 if en >= 3 else L / 4
                for k, p in enumerate(order[:4]):
                    mix.note("harp", chordn[p] + (-12 if k == 0 else 0), t0 + k * step, None, .36 * loud * hum(), .002, .4, .25, .5)
            elif acc == "piano" and en >= 1 and not final:
                mix.note("pno", bass + 12, t0, None, .48 * loud, .002, .4, -.2, .4)
                for k, p in ((2, 1), (3, 2), (5, 3)):
                    if rng.random() < .8: mix.note("pno", chordn[p], t0 + k * L / 7, None, .34 * loud * hum(), .002, .4, -.1, .5)
            elif acc == "trem" and en >= 2:
                mix.note("trem", bass + 19, t0, L, .2 * loud, L * .5, 1.0, -.15, .4)
            # melodia a frasi: respira, non riempie ogni battuta
            phrase = en >= 2 or (en == 1 and i % 2 == 0)
            if n >= 3 and i % 4 == 3: phrase = False
            if phrase and not is_title and not final:
                q = L / 4
                notes = theme[bar_no % len(theme)]
                if en == 1: notes = notes[:2]
                for m, o, dd in notes:
                    mm = m + LEAD_OCT[lead] + (12 if lead == "fl" and m < 67 else 0)
                    mix.note(lead, mm, t0 + o * q, dd * q * 1.02, LEAD_GAIN[lead] * loud * hum(), .12 if lead != "vln" else .3, .45, .12 if lead != "vc" else .25, .6)
                    if en >= 4 and lead != "vln": mix.note("vln", m + 12, t0 + o * q, dd * q, .2, .25, .5, -.3)
            bar_no += 1
        # ingressi: timpano sul cambio di scena, piatto che cresce verso le scene più forti
        if en >= 3: mix.hit("Timpani/Timpani1_Hit_v1_rr1_Sum.wav", b["start"], .24, -.1, .6, maxd=6)
        nxt = beats[bi + 1] if bi + 1 < len(beats) else None
        if nxt and C["beats"][nxt["id"]][1] >= 4 and en < 4:
            mix.hit("susCymb1-cresc-Short_v1.wav", nxt["start"] - 2.6, .13, 0, .5, fade=2.5, maxd=6)
        if is_title:
            for k, m in enumerate(score.voicing(prog[0], 50) + score.voicing(prog[0], 62)):
                mix.note("harp", m, b["start"] + .5 + k * .12, None, .42, .002, .5, .2, .6)
    if is_last: finale(mix, beats[-1], C["tonic"])
    y = mix.render()
    for b in beats:
        if b["id"] == "inflazione": y = big_bang(y, b["start"] + score.EVENTS[b["id"]] * b["dur"], total)
    if is_last:   # chiusura morbida: l'audio finisce in dissolvenza insieme al film
        a, z = int((total - 5.0) * SR), int(total * SR)
        y[a:z] *= (np.clip(np.cos(np.linspace(0, np.pi/2, z - a)), 0, 1) ** 1.5).astype(np.float32)[:, None]; y[z:] = 0
    return y

def chord_hit(mix, t, notes, d, g, inst=("tbn", "horn", "tuba")):
    for inst_, m in zip(inst, notes): mix.note(inst_, m, t, d, g, .04, 2.5, 0, .7)

def events(mix, b):
    """colpi sincronizzati: ogni catastrofe ha un impasto diverso. Istanti in score.EVENTS."""
    at = lambda p: b["start"] + p * b["dur"]
    if b["id"] == "supernova":     # brillante: piatto in crescendo, schianto, violini acuti
        t = at(score.EVENTS[b["id"]])
        mix.hit("susCymb1-cresc-Median_v1.wav", t - 3.2, .22, 0, .6, fade=2, maxd=4.5)
        mix.hit("cymbal-crash1_ff_rr1.wav", t, .65, -.2, .8, pitch=2); mix.hit("Timpani/Timpani5_Hit_v1_rr1_Sum.wav", t, .7, .2, .7)
        for m in (79, 83, 86): mix.note("vln", m, t, 3.5, .38, .05, 2.5, -.2, .8)
        chord_hit(mix, t, [55, 62, 43], 3.0, .55)
    elif b["id"] == "impatto_theia": # tuono vero e grancassa
        thunder_hit(mix, at(score.EVENTS[b["id"]]), 1.0)
    elif b["id"] == "grande_morte":
        t = at(score.EVENTS[b["id"]]); mix.hit("BDrumNewhit_v3_rr1_Sum.wav", t, .55, 0, .8, pitch=-5); mix.hit("gongHit_mf.wav", t, .25, 0, .8, pitch=-5, maxd=9, fade=4)
    elif b["id"] == "arrivo":        # l'asteroide si avvicina: tremolo e rullo che salgono fino al cambio scena
        t = at(score.EVENTS[b["id"]]); d = b["start"] + b["dur"] - t + .5
        for m, g in ((38, .55), (45, .45), (51, .4), (57, .3)): mix.note("trem", m, t, d, g, d * .95, .5, 0, .4)
        mix.hit("Timpani/Rolls/Timpani3_Roll_v3_rr1_Sum.wav", t, .25, 0, .4, fade=.6, maxd=d)
    elif b["id"] == "impatto":       # come Theia, più forte
        thunder_hit(mix, at(score.EVENTS[b["id"]]), 1.25)

def finale(mix, b, tonic):
    """chiusura: glissando d'arpa verso l'alto sull'accordo di tonica tenuto"""
    end = b["start"] + b["dur"]; t = end - 6.2
    scale = [2, 4, 6, 7, 9, 11, 1]   # re maggiore
    notes = [m for m in range(38, 95) if m % 12 in scale]
    x = 0.0
    for k, m in enumerate(notes):
        u = k / (len(notes) - 1)
        mix.note("harp", m, t + x, None, .2 + .16 * math.sin(math.pi * u), .002, .5, -.4 + .8 * u, .6)
        x += .085 - .045 * math.sin(math.pi * u * .8)
    for inst, m, g in (("cb", 38, .5), ("vc", 50, .6), ("vla", 57, .4), ("vla", 64, .3), ("vln", 66, .4), ("vln", 74, .3), ("horn", 50, .3)):
        mix.note(inst, m, t + .3, 6.5, g, 2.0, 1.5, 0, .5)

def amb_credits():
    """attribuzione di ogni registrazione usata (dal file LICENSE di ESC-50)"""
    lic = subprocess.run(["git", "-C", str(SRC / "esc"), "show", "HEAD:LICENSE"], capture_output=True, text=True, check=True).stdout
    used = {c for v in SCENE_AMB.values() for c, *_ in v}
    thunders = {n for n, *_ in THUNDER} | set(BLAST)
    out = {}
    for r in esc_rows():
        if r["category"] not in used and r["filename"] not in thunders: continue
        stem = r["filename"].rsplit("-", 1)[0]
        m = re.search(r"\[" + re.escape(stem) + r"\.\w+\]:\s*clip derived from (.*?) \((http\S+)\) by (.*?) \[(.*?)\]", lic)
        if not m: sys.exit("Attribuzione mancante: " + r["filename"])
        out[m[2]] = {"title": m[1], "url": m[2], "author": m[3], "license": m[4]}
    return list(out.values())

def soft_clip(y, knee=.7, top=.97):
    a = np.abs(y); over = a > knee
    y[over] = np.sign(y[over]) * (knee + (top - knee) * np.tanh((a[over] - knee) / (top - knee)))
    return y

def main(only=None):
    if not (SRC / "vsco").exists(): fetch_samples()
    setup()
    for r in esc_rows(): AMB.setdefault(r["category"], []).append(str(SRC / "esc" / "audio" / r["filename"]))
    data = bt.build()
    ready = [c for c in data["chapters"] if c["status"] == "ready"]
    mpath = ROOT / "data" / "audio_manifest.json"
    old = json.loads(mpath.read_text()) if mpath.exists() else {"files": {}}
    mixes = {}
    for i, c in enumerate(ready):
        if only and c["id"] not in only: continue
        mixes[c["id"]] = chapter(c["id"], c["beats"], c["duration_s"], i == len(ready) - 1)
        print(" ", c["id"], "reso", flush=True)
    out = ROOT / "docs" / "audio" / f"v{AUDIO_VERSION}"; out.mkdir(parents=True, exist_ok=True)
    files = dict(old["files"]) if only else {}
    with tempfile.TemporaryDirectory() as tmp:
        for cid, y in mixes.items():
            y = soft_clip(y * MIX_GAIN); w = os.path.join(tmp, "x.wav")
            wavfile.write(w, SR, (y * 32767).astype(np.int16))
            f = out / f"{cid}_v{AUDIO_VERSION}.mp3"
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", w, "-b:a", "128k", str(f)], check=True)
            files[cid] = f"audio/v{AUDIO_VERSION}/{f.name}"
            print(f"  {cid}: picco {20*math.log10(np.abs(y).max()):.1f} dB, rms {20*math.log10(math.sqrt(float((y**2).mean()))):.1f} dB, {f.stat().st_size/1e6:.1f} MB")
    mpath.write_text(json.dumps({"version": AUDIO_VERSION, "gain": 0.84, "files": files, "credits": amb_credits()}, indent=1, ensure_ascii=False))

if __name__ == "__main__":
    main(set(sys.argv[1:]) or None)
