"""
Materiale musicale: accordi, temi ed energia di ogni scena. L'orchestrazione è in soundtrack.py.
Energia di una scena: 0 solo arpeggio rado · 1 + archi · 2 + basso e melodia · 3 + percussioni leggere · 4 pieno
"""
from common import NOTE_INDEX
def midi(n): return 12 * (int(n[-1]) + 1) + NOTE_INDEX[n[:-1]]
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

# istante dei colpi sincronizzati, come frazione della scena
EVENTS = {"inflazione": 0.03, "supernova": 0.2, "impatto_theia": 0.12, "grande_morte": 0.12, "arrivo": 0.25, "impatto": 0.07}
