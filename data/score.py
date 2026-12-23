"""
Colonna sonora v0.24: per ogni capitolo tempo, accordi, tema e strumenti propri.
La musica è scritta qui battuta per battuta; il JS (audio.js, cue "notes") si limita a suonarla.
Energia di una scena: 0 solo arpeggio rado · 1 + archi · 2 + basso e melodia · 3 + percussioni leggere · 4 pieno
"""
import math, random
from common import NOTE_INDEX, hz

NAMES = {v: k for k, v in NOTE_INDEX.items()}
def midi(n): return 12 * (int(n[-1]) + 1) + NOTE_INDEX[n[:-1]]
def f_of(m): return round(440.0 * 2 ** ((m - 69) / 12), 3)
QUAL = {"": (0, 4, 7), "m": (0, 3, 7), "maj7": (0, 4, 7, 11), "m7": (0, 3, 7, 10), "7": (0, 4, 7, 10), "sus": (0, 5, 7), "add9": (0, 4, 7, 14)}
def parse(ch):
    bass = None
    if "/" in ch: ch, bass = ch.split("/")
    root = ch[:2] if len(ch) > 1 and ch[1] == "#" else ch[:1]
    r = NOTE_INDEX[root]
    return r, [r + i for i in QUAL[ch[len(root):]]], NOTE_INDEX[bass] if bass else r
def voicing(ch, lo):
    """note dell'accordo nel registro che parte da 'lo', in posizione stretta"""
    _, pcs, _ = parse(ch)
    return sorted(lo + (p - lo) % 12 for p in pcs)

def T(*bars):
    """tema: ogni battuta è 'NOTA:inizio:durata ...' in quarti"""
    return [[(midi(a.split(":")[0]), float(a.split(":")[1]), float(a.split(":")[2])) for a in b.split()] for b in bars]

THEMES = {
 "meraviglia": (["Dmaj7", "Bm7", "Gmaj7", "A", "Dmaj7", "F#m", "Gmaj7", "A"],
    T("F#4:0:2 A4:2:2", "D5:0:3 C#5:3:1", "B4:0:2 D5:2:2", "C#5:0:2 E5:2:2", "F#5:0:2 E5:2:1 D5:3:1", "C#5:0:2 A4:2:2", "B4:0:1 D5:1:1 F#5:2:2", "E5:0:4")),
 "attesa": (["Gmaj7", "D", "Em7", "A"],
    T("B4:0:3 A4:3:1", "F#4:0:4", "G4:0:1 B4:1:1 E5:2:2", "C#5:0:2 E5:2:2")),
 "stelle": (["G", "D/F#", "Em", "C", "G", "D/F#", "Am7", "D"],
    T("B4:0:1 D5:1:1 G5:2:2", "F#5:0:1.5 E5:1.5:0.5 D5:2:2", "E5:0:1 G5:1:1 B5:2:1 A5:3:1", "G5:0:3 E5:3:1", "D5:0:2 B4:2:2", "A4:0:1 B4:1:1 D5:2:2", "C5:0:1 E5:1:1 A5:2:2", "F#5:0:2 D5:2:2")),
 "fuoco": (["Em", "C", "G", "D", "Em", "C", "Am", "B"],
    T("E4:0:1 G4:1:1 B4:2:2", "C5:0:1.5 B4:1.5:0.5 G4:2:2", "B4:0:1 D5:1:1 G5:2:2", "F#5:0:1 E5:1:1 D5:2:2", "E5:0:2 D5:2:2", "C5:0:2 E5:2:2", "A4:0:1 C5:1:1 E5:2:2", "D#5:0:3 B4:3:1")),
 "acqua": (["G", "Em", "C", "D"],
    T("D5:0:3 B4:3:1", "G4:0:2 B4:2:2", "C5:0:1 D5:1:1 E5:2:2", "D5:0:2 A4:2:2")),
 "vita": (["F", "Am", "A#", "C", "F", "Dm", "A#", "C"],
    T("C5:0:0.5 A4:0.5:0.5 F4:1:1 A4:2:1 C5:3:1", "E5:0:1.5 C5:1.5:0.5 A4:2:2", "D5:0:0.5 F5:0.5:0.5 D5:1:1 A#4:2:2", "C5:0:1 D5:1:1 E5:2:2",
      "F5:0:1 E5:1:0.5 C5:1.5:0.5 A4:2:2", "D5:0:1 F5:1:1 A5:2:2", "F5:0:1 D5:1:1 A#4:2:2", "G4:0:1 C5:1:3")),
 "mare": (["C", "G", "Am", "F", "C", "G", "F", "G"],
    T("G4:0:1 C5:1:1 E5:2:2", "D5:0:1.5 B4:1.5:0.5 G4:2:2", "A4:0:1 C5:1:1 E5:2:1 D5:3:1", "C5:0:3 A4:3:1", "G4:0:1 E5:1:2 D5:3:1", "D5:0:1 B4:1:1 D5:2:2", "F5:0:1 E5:1:1 C5:2:2", "D5:0:4")),
 "perdita": (["Am", "F", "Dm", "E"],
    T("E5:0:2 C5:2:2", "A4:0:4", "F5:0:2 D5:2:2", "B4:0:4")),
 "giganti": (["D", "A", "Bm", "G", "D", "A", "G", "A"],
    T("D4:0:1 F#4:1:0.5 A4:1.5:1.5 D5:3:1", "C#5:0:2 A4:2:2", "B4:0:1 D5:1:0.5 F#5:1.5:2.5", "D5:0:1 B4:1:1 G4:2:2", "A4:0:1 D5:1:0.5 F#5:1.5:1.5 E5:3:1", "E5:0:2 C#5:2:2", "D5:0:1 B4:1:1 D5:2:2", "E5:0:3 C#5:3:1")),
 "minaccia": (["Bm", "G", "Em", "F#"],
    T("B4:0:2 F#5:2:2", "D5:0:3 B4:3:1", "E5:0:1 G5:1:1 E5:2:2", "C#5:0:2 A#4:2:2")),
 "speranza": (["D", "A", "Bm", "G"],
    T("F#4:0:2 A4:2:2", "C#5:0:3 B4:3:1", "D5:0:2 F#5:2:2", "D5:0:4")),
 "rinascita": (["A", "E", "F#m", "D", "A", "E", "D", "E"],
    T("C#5:0:0.5 E5:0.5:1.5 A4:2:2", "B4:0:1 E5:1:1 G#4:2:2", "A4:0:1 C#5:1:1 F#5:2:2", "F#5:0:1 E5:1:1 D5:2:2", "E5:0:2 C#5:2:2", "B4:0:1.5 C#5:1.5:0.5 B4:2:2", "A4:0:1 D5:1:1 F#5:2:2", "E5:0:4")),
 "noi": (["D", "G", "Bm", "A", "D", "G", "Em", "A"],
    T("D4:0:1.5 A4:1.5:1.5 F#4:3:1", "B4:0:2 A4:2:1 G4:3:1", "F#4:0:1.5 D5:1.5:1.5 C#5:3:1", "E5:0:2 C#5:2:2", "D5:0:1.5 F#5:1.5:1.5 E5:3:1", "D5:0:2 B4:2:2", "G4:0:1 B4:1:1 E5:2:2", "C#5:0:2 E5:2:2")),
}

# scene: (tema, energia). Un tema che si ripete continua, uno nuovo riparte dalla prima battuta
CH = {
 "c1": dict(bpm=72, tonic="Dadd9", arp="harp", lead="flute", second="strings", beats=dict(
    titolo=("meraviglia", 0), singolarita=("meraviglia", 1), inflazione=("meraviglia*", 3), plasma=("meraviglia*", 3), adroni=("meraviglia*", 2), nucleosintesi=("meraviglia*", 2),
    nebbia=("meraviglia*", 1), ricombinazione=("meraviglia", 3), cmb=("meraviglia", 2), eta_oscure=("attesa", 1), scintilla=("attesa", 2))),
 "c2": dict(bpm=84, tonic="G", arp="piano", lead="horn", second="strings", beats=dict(
    titolo2=("stelle", 0), prima_stella=("stelle", 1), bolla=("stelle", 2), supernova=("stelle*", 3), reionizzazione=("stelle*", 3), prime_galassie=("stelle*", 2), via_lattea=("stelle*", 4),
    nube=("acqua", 1), sole=("stelle", 3), disco=("stelle", 3), sistema=("stelle", 2))),
 "c3": dict(bpm=92, tonic="G", arp="piano", lead="horn", second="strings", beats=dict(
    titolo3=("fuoco", 0), magma=("fuoco*", 3), theia=("fuoco*", 3), impatto_theia=("fuoco*", 4), anello=("acqua", 1), luna=("acqua", 2), superficie=("acqua", 2), pioggia=("acqua", 3), oceani=("acqua", 3))),
 "c4": dict(bpm=80, tonic="F", arp="marimba", lead="kalimba", second="flute", beats=dict(
    titolo4=("vita", 0), abisso=("vita", 1), chimica=("vita*", 2), prima_cellula=("vita*", 2), tappeti=("vita*", 3), fotosintesi=("vita*", 3), ossidazione=("vita*", 2), eucarioti=("vita*", 2), palla_di_neve=("vita*", 1), ediacara=("vita", 3))),
 "c5": dict(bpm=100, tonic="Am", arp="pluck", lead="flute", second="strings", beats=dict(
    titolo5=("mare", 0), cambriano=("mare*", 3), predatori=("mare*", 3), pesci=("mare*", 4), tiktaalik=("mare*", 2), foreste=("mare", 2), meganeura=("mare", 3), permiano=("mare", 3), grande_morte=("perdita", 1))),
 "c6": dict(bpm=108, tonic="Bm", arp="piano", lead="horn", second="strings", beats=dict(
    titolo6=("giganti", 1), primi_dinosauri=("giganti*", 3), mammiferi=("speranza", 1), giurassico=("giganti", 4), mari=("giganti", 2), pliosauro=("giganti", 3), cielo=("speranza*", 3), piume=("speranza*", 2),
    fiori=("speranza*", 2), giganti=("giganti", 4), cretaceo=("giganti", 3), fine6=("attesa", 1))),
 "c7": dict(bpm=88, tonic="D", arp="piano", lead="strings", second="horn", beats=dict(
    titolo7=("minaccia", 0), ultimo_giorno=("minaccia*", 2), arrivo=("minaccia*", 3), impatto=(None, 0), prime_ore=("minaccia", 4), tsunami=("minaccia", 4), buio=("perdita", 0), traccia=("speranza", 2))),
 "c8": dict(bpm=96, tonic="A", arp="pluck", lead="flute", second="strings", beats=dict(
    titolo8=("rinascita", 0), rinascita=("rinascita*", 2), balene=("rinascita*", 2), giganti_nuovi=("rinascita*", 4), ghiacci=("rinascita*", 3))),
 "c9": dict(bpm=84, tonic="Dadd9", arp="piano", lead="flute", second="strings", beats=dict(
    titolo9=("noi", 0), antenato=("noi*", 1), laetoli=("noi*", 1), lucy=("noi*", 2), pietra=("noi*", 2), erectus_cammina=("noi*", 3), erectus_volto=("noi*", 2), fuoco=("speranza", 2), fiume=("speranza", 2), fuori_africa=("noi", 4),
    neander=("noi", 2), flores=("noi", 2), sapiens=("noi", 3), arte=("speranza*", 2), luci=("noi", 3), due_impronte=("noi", 4), noi=("noi*", 3))),
}
def half_bar(cid): return 120.0 / CH[cid]["bpm"]

# effetti: (scena, frazione della scena, cue). Pochi, e solo dove l'immagine li chiede
def swell(d, g, c, a=1.5, r=2.0): return {"type": "noise_swell", "dur": d, "gain": g, "attack": a, "release": r, "cutoff": c}
def boom(g, f0=75, f1=28, d=5): return {"type": "boom", "dur": d, "gain": g, "f0": f0, "f1": f1}
# effetti composti (src/audio.js): "lead" = secondi prima del colpo, che resta all'istante della scena
def sfx(kind, g, d, lead=0.0): return {"type": "sfx", "kind": kind, "gain": g, "dur": d + lead, "lead": lead}
def burn(d, g, dens): return {"type": "crackle", "dur": d, "gain": g, "density": dens}
FX = [
 ("inflazione", 0.03, boom(0.45)), ("inflazione", 0.03, swell(6, 0.18, [7000, 300], 0.05, 5)),
 ("supernova", 0.2, sfx("supernova", 0.8, 8, 1.4)),
 ("magma", 0.0, burn(7, 0.07, [3, 8, 4])), ("impatto_theia", 0.12, sfx("theia", 0.95, 8)),
 ("superficie", 0.0, burn(7, 0.06, [4, 8, 4])), ("pioggia", 0.0, swell(8, 0.09, [5000, 3500], 1.5, 1.5)), ("oceani", 0.0, swell(8, 0.05, [500, 900])),
 ("tappeti", 0.0, swell(14, 0.035, [700, 1100])), ("palla_di_neve", 0.0, swell(7, 0.05, [1800, 1000])),
 ("cambriano", 0.0, swell(16, 0.03, [600, 900])), ("grande_morte", 0.12, boom(0.3)),
 ("mari", 0.0, swell(16, 0.035, [500, 800])), ("cielo", 0.0, swell(8, 0.05, [1500, 2200])),
 ("arrivo", 0.3, {"type": "riser", "dur": 5, "gain": 0.1, "f0": 80, "f1": 700, "q": 4}), ("impatto", 0.07, sfx("asteroide", 0.75, 9, 1.6)),
 ("prime_ore", 0.0, burn(8, 0.1, [8, 26, 10])), ("tsunami", 0.0, swell(8, 0.16, [300, 2400], 5, 2)),
 ("balene", 0.0, swell(9, 0.035, [500, 800])), ("ghiacci", 0.0, swell(9, 0.06, [600, 1400])),
 ("fiume", 0.0, swell(20, 0.05, [900, 1300])), ("antenato", 0.0, swell(7, 0.03, [700, 1200])), ("fuoco", 0.0, burn(7, 0.16, [6, 12, 6])), ("arte", 0.0, burn(8, 0.05, [3, 6, 3])),
]

def compose(cid, beats, total):
    C, rng = CH[cid], random.Random(cid)
    q = 60.0 / C["bpm"]; bar = 4 * q
    # sezioni: scene consecutive con lo stesso tema ("*" = stesso filo, melodia che prosegue)
    secs, prev = [], None
    for b in beats:
        th, en = C["beats"][b["id"]]
        name = th.rstrip("*") if th else None
        if prev and prev["name"] == name: prev["spans"].append((b["start"], b["start"] + b["dur"], en)); prev["end"] = b["start"] + b["dur"]
        else:
            prev = {"name": name, "start": b["start"], "end": b["start"] + b["dur"], "spans": [(b["start"], b["start"] + b["dur"], en)]}; secs.append(prev)
    cues = []
    def put(inst, t0, notes, gain, send=0.35, pan=0.0):
        notes = [[f_of(m), round(o, 3), round(max(0.08, d), 3), round(v, 2)] for m, o, d, v in notes]
        if notes: cues.append({"type": "notes", "inst": inst, "start": round(t0, 3), "dur": round(max(o + d for _, o, d, _ in notes) + 2.5, 3), "gain": gain, "send": send, "pan": pan, "notes": notes})
    for si, s in enumerate(secs):
        if not s["name"]: continue
        prog, theme = THEMES[s["name"]]
        n = math.ceil((s["end"] - s["start"]) / bar - 1e-6)
        for i in range(n):
            t0 = s["start"] + i * bar
            L = min(bar, s["end"] - t0)                       # l'ultima battuta può essere mezza
            en = next((e for a, z, e in s["spans"] if a - 1e-3 <= t0 < z - 1e-3), s["spans"][-1][2])
            last = si == len(secs) - 1 and i == n - 1
            ch = C["tonic"] if last else prog[i % len(prog)]
            hum = lambda v: v * (0.86 + 0.28 * rng.random())
            ring = 2.2 if last else 1.0
            # archi: accordo legato
            if en >= 1 or last:
                put("strings", t0, [(m, 0, L * ring, 0.8) for m in voicing(ch, 55)], 0.05 + 0.008 * en, 0.5)
            # arpeggio: più fitto quando l'energia sale
            v = voicing(ch, 60) + [voicing(ch, 60)[0] + 12]
            pat = [0, 2, 1, 2] if en == 0 else [0, 1, 2, 3, 2, 1, 2, 1] if en <= 2 else [0, 2, 3, 2, 1, 2, 3, 2]
            step = 4 / len(pat)
            arp = [(v[p % len(v)], k * step * q, step * q * 1.6, hum(0.95 if k % 4 == 0 else 0.68)) for k, p in enumerate(pat) if k * step * q < L - 0.01]
            if last: arp = [(m, 0.09 * k, L * 1.5, 0.8) for k, m in enumerate(v)]
            put(C["arp"], t0, arp, 0.21 if en else 0.25, 0.4, -0.22)
            # basso
            if en >= 2 or last:
                r = 36 + (parse(ch)[2] - 36) % 12
                bs = [(r, 0, 1.8 * q, 1)] + ([(r + (12 if r < 40 else 7 if en < 4 else 12), 2 * q, 1.6 * q, 0.75)] if L > 2 * q + 0.01 and not last else [])
                if en >= 4 and L > 3.5 * q: bs.append((r + 7, 3.5 * q, 0.5 * q, 0.6))
                put("bass", t0, bs, 0.115, 0.08)
            # melodia
            if en >= 2 and not last:
                mel = [(m, o * q, d * q * 0.96, hum(0.9)) for m, o, d in theme[i % len(theme)] if o * q < L - 0.01]
                mel = [(m, o, min(d, L - o + 0.2), vv) for m, o, d, vv in mel]
                put(C["lead"], t0, mel, {"flute": 0.19, "horn": 0.17, "kalimba": 0.28, "strings": 0.13}[C["lead"]], 0.45, 0.15)
                if en >= 4: put(C["second"], t0, [(m + (12 if C["second"] == "strings" else -12), o, d, vv * 0.8) for m, o, d, vv in mel], 0.05, 0.5, -0.1)
            # percussioni
            if en >= 3 and not last:
                bt = [(36, 0, 0.3, 1.0), (36, 2 * q, 0.3, 0.8)] + ([(36, 1.5 * q, 0.3, 0.5), (43, 3 * q, 0.3, 0.7), (43, 3.5 * q, 0.3, 0.55)] if en >= 4 else [])
                put("drum", t0, [x for x in bt if x[1] < L - 0.01], 0.17 if en >= 4 else 0.115, 0.2)
                put("shaker", t0, [(60, k * q / 2, 0.06, hum(1.0 if k % 2 else 0.5)) for k in range(8) if k * q / 2 < L - 0.01], 0.05 if en >= 4 else 0.035, 0.1, 0.3)
    at = {b["id"]: b for b in beats}
    for bid, p, c in FX:
        if bid in at: cues.append({**c, "start": round(at[bid]["start"] + p * at[bid]["dur"] - c.get("lead", 0), 3)})
    return sorted(cues, key=lambda c: c["start"])
