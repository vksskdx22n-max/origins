"""ORIGINS — Capitolo 3: Il pianeta di fuoco (Adeano, Theia, la Luna, gli oceani). Dati di regia."""
import math
from common import chord, v_norm, v_scale, r3

SOURCES = {
    "barboni2017": {
        "label": "Barboni et al. (2017), Early formation of the Moon 4.51 billion years ago, Science Advances 3, e1602365",
        "url": "https://doi.org/10.1126/sciadv.1602365"},
    "young2016": {
        "label": "Young et al. (2016), Oxygen isotopic evidence for vigorous mixing during the Moon-forming giant impact, Science 351, 493",
        "url": "https://doi.org/10.1126/science.aad0525"},
    "llr": {
        "label": "NASA/JPL — Lunar Laser Ranging: la Luna si allontana di circa 3,8 cm l'anno",
        "url": "https://www.jpl.nasa.gov/news/earth-moon-system/"},
    "wilde2001": {
        "label": "Wilde et al. (2001), Evidence from detrital zircons for the existence of continental crust and oceans on the Earth 4.4 Gyr ago, Nature 409, 175",
        "url": "https://doi.org/10.1038/35051550"},
    "mojzsis2001": {
        "label": "Mojzsis, Harrison, Pidgeon (2001), Oxygen-isotope evidence from ancient zircons for liquid water at the Earth's surface 4,300 Myr ago, Nature 409, 178",
        "url": "https://doi.org/10.1038/35051557"},
    "ics_chart": {
        "label": "International Commission on Stratigraphy — International Chronostratigraphic Chart",
        "url": "https://stratigraphy.org/chart"},
    "gudel2007": {
        "label": "Güdel (2007), The Sun in time: activity and environment, Living Reviews in Solar Physics 4, 3",
        "url": "https://arxiv.org/abs/0712.1763"},
}

# ---------------------------------------------------------------- geometria (Terra R = 100)
R_EARTH_KM = 6371
EARTH_R = 100.0
THEIA_R = round(EARTH_R * 3390 / R_EARTH_KM, 1)       # "grande come Marte": raggio di Marte
MOON_R = round(EARTH_R * 1737 / R_EARTH_KM, 1)        # raggio lunare
MOON_DIST0_KM = 25000                                   # simulazioni: 20.000–30.000 km (valore centrale, stima)
MOON_DIST0 = round(EARTH_R * MOON_DIST0_KM / R_EARTH_KM, 1)
MOON_DIST_END = 900.0                                   # licenza visiva: più lontana, non in scala (oggi 384.400 km)

SUN_DIR = r3(v_norm([1.0, 0.25, 0.45]))
THEIA_START = [-950.0, 140.0, -720.0]
CONTACT_DIR = v_norm([-0.8, 0.12, -0.5])
THEIA_CONTACT = r3(v_scale(CONTACT_DIR, EARTH_R + THEIA_R * 0.92))
CONTACT_POINT = r3(v_scale(CONTACT_DIR, EARTH_R))

MOON_ANG_LUNA = 0.9                                     # angolo orbitale della Luna nel beat "luna"
def moon_pos(r, a):
    return [round(r * math.cos(a), 2), 0.0, round(r * math.sin(a), 2)]
MOON_AT_LUNA = moon_pos(MOON_DIST0, MOON_ANG_LUNA)

# fulmini: istanti (s dall'inizio del beat "pioggia"), condivisi da lampi e tuoni
LIGHTNING = [1.6, 4.9, 6.1, 9.8, 12.4, 14.2]

SCENE = {
    "seed": 3141,
    "earth_r": EARTH_R, "theia_r": THEIA_R, "moon_r": MOON_R, "sun_dir": SUN_DIR,
    "theia_start": THEIA_START, "theia_contact": THEIA_CONTACT, "contact_point": CONTACT_POINT,
    "planet_colors": {"crust": "#2b2522", "crust_b": "#4a3f38", "lava_a": "#ff5a12", "lava_b": "#ffd27a",
                      "ocean": "#12355e", "shallow": "#2a6f8a", "steam": "#d9d4cc", "atmo": "#ff9a60", "atmo_late": "#7fb0ff"},
    "debris": {"count": 60000, "r_min": 125, "r_max": 420, "speed": 380},
    "ground": {"size": 3000, "segments": 220, "relief": 60, "sea_min": -40, "sea_max": 6,
               "moon_dir": r3(v_norm([-0.35, 0.22, -1.0])), "moon_dist": 2600, "sun_dir": r3(v_norm([0.7, 0.18, -0.4]))},
    "rain": {"count": 9000, "box": [400, 260, 400], "speed": 210, "len": 7},
    "moods": [
        {"sky_top": "#180805", "sky_hor": "#a8421a", "sun": "#ffb080", "sun_i": 0.6, "hemi_sky": "#a04020", "hemi_gr": "#1a0604", "hemi_i": 0.7, "fog": "#5a2412", "water": "#3a2a24"},
        {"sky_top": "#121316", "sky_hor": "#3c3a38", "sun": "#8a8a8a", "sun_i": 0.15, "hemi_sky": "#4a4a48", "hemi_gr": "#0e0e0e", "hemi_i": 0.6, "fog": "#2a2a2a", "water": "#1e2a30"},
        {"sky_top": "#36587a", "sky_hor": "#d6b289", "sun": "#ffd6a0", "sun_i": 1.1, "hemi_sky": "#8ab0d0", "hemi_gr": "#1a2a3a", "hemi_i": 0.8, "fog": "#a8a090", "water": "#1f4f6e"},
    ],
    "brightness_ref_particles": 60000, "brightness_exponent": 0.5, "point_scale_ref": 60.0, "point_ref_height": 900,
}

DEFAULTS = {
    "view": 0.0, "mood": 0.0,
    "e_magma": 1.0, "e_crust": 0.0, "e_ocean": 0.0, "e_steam": 0.0, "e_impacts": 0.0, "e_vis": 0.0,
    "theia": 0.0, "theia_p": 0.0, "c_flash": 0.0,
    "debris": 0.0, "ring_form": 0.0, "ring_t": 0.0, "accrete": 0.0,
    "moon": 0.0, "moon_size": 0.0, "moon_r": MOON_DIST0, "moon_ang": 0.0, "moon_crust": 0.0,
    "g_lava": 1.0, "g_sea": -1.0, "g_rain": 0.0, "g_lightning": 0.0, "g_meteor": 0.0, "g_fog": 0.0008, "moon_sky": 0.0,
}

def cam(p, xyz, ease="inOutSine"):
    return {"cam_x": [[p, xyz[0], ease]], "cam_y": [[p, xyz[1], ease]], "cam_z": [[p, xyz[2], ease]]}
def look(p, xyz, ease="inOutSine"):
    return {"look_x": [[p, xyz[0], ease]], "look_y": [[p, xyz[1], ease]], "look_z": [[p, xyz[2], ease]]}
def merge(*ds):
    out = {}
    for d in ds:
        for k, v in d.items():
            out.setdefault(k, []).extend(v)
    for k in out:
        out[k].sort(key=lambda f: f[0])
    return out
def cut(c, l):
    return merge(cam(0.0, c, "linear"), look(0.0, l, "linear"))

def lightning_keys(dur):
    """Lampi brevi agli istanti LIGHTNING (p relativo alla durata del beat)."""
    frames = [[0.0, 0.0, "linear"]]
    for t in LIGHTNING:
        p = t / dur
        frames += [[p, 0.0, "linear"], [p + 0.004, 1.0, "linear"], [p + 0.012, 0.25, "linear"],
                   [p + 0.018, 0.8, "linear"], [p + 0.045, 0.0, "outQuad"]]
    return {"g_lightning": frames}

PIOGGIA_DUR = 16
G_CAM = [0, 28, 140]
G_LOOK = [0, 40, -400]

BEATS = [
    {"id": "titolo3", "dur": 9, "date": "", "certainty": None, "caption": None,
     "title_card": {"kicker": "Capitolo 3", "title": "Il pianeta di fuoco", "sub": "L'eone Adeano"},
     "keys": merge(cut([0, 40, 360], [0, 0, 0]),
                   {"fade": [[0.0, 1, "linear"], [0.15, 0, "inOutSine"]],
                    "title": [[0.15, 0, "linear"], [0.35, 1, "inOutSine"], [0.8, 1, "linear"], [1.0, 0, "inOutSine"]],
                    "e_vis": [[0.0, 1, "linear"]], "e_magma": [[0.0, 1, "linear"]], "e_impacts": [[0.0, 0.5, "linear"]],
                    "bloom_strength": [[0.0, 0.5, "linear"]], "bloom_radius": [[0.0, 0.4, "linear"]], "bloom_threshold": [[0.0, 0.3, "linear"]],
                    "drift": [[0.0, 3.0, "linear"]]})},

    {"id": "magma", "dur": 16,
     "date": "~4,5 miliardi di anni fa", "certainty": "modello",
     "caption": {"title": "Un mondo d'inferno",
                 "text": "La giovane Terra è una sfera di roccia fusa, colpita senza sosta da frammenti rimasti dalla formazione dei pianeti. I geologi chiamano questa età Adeano, dal regno dei morti degli antichi greci."},
     "deep": "L'eone Adeano va dalla formazione della Terra fino a 4,031 miliardi di anni fa, secondo la scala cronostratigrafica internazionale. Non ne restano rocce, solo minuscoli cristalli di zircone: gran parte di ciò che sappiamo viene da modelli e da indizi indiretti. L'energia degli impatti e il calore del decadimento radioattivo mantennero a lungo la superficie fusa, in un 'oceano di magma'.",
     "sources": ["ics_chart"],
     "keys": merge({"e_impacts": [[1.0, 0.8, "linear"]], "drift": [[1.0, 4.0, "linear"]]},
                   cam(1.0, [150, 50, 290]), look(1.0, [0, 0, 0]))},

    {"id": "theia", "dur": 16,
     "date": "~4,5 miliardi di anni fa", "certainty": "modello",
     "caption": {"title": "Theia",
                 "text": "Sulla stessa orbita si muove un altro mondo, grande come Marte. Gli scienziati lo chiamano Theia, come la madre della dea della Luna. La loro rotta è destinata a incrociarsi."},
     "deep": "L'ipotesi dell'impatto gigante è la spiegazione più accettata per l'origine della Luna: un corpo grande all'incirca come Marte avrebbe urtato la proto-Terra. Theia non è mai stata osservata: la sua esistenza è dedotta dalla composizione della Luna, dal momento angolare del sistema Terra-Luna e dalle simulazioni.",
     "sources": ["barboni2017", "young2016"],
     "keys": merge({"theia": [[0.0, 1, "linear"]], "theia_p": [[0.0, 0, "linear"], [1.0, 0.86, "inQuad"]],
                    "e_impacts": [[1.0, 0.4, "linear"]], "drift": [[1.0, 2.0, "linear"]]},
                   cut([-260, 230, 760], [-380, 60, -280]), cam(1.0, [-425, 180, 502]), look(1.0, [-200, 40, -150]))},

    {"id": "impatto_theia", "dur": 14,
     "date": "almeno 4,51 miliardi di anni fa", "certainty": "modello", "caption_delay": 4.5,
     "caption": {"title": "L'impatto",
                 "text": "Lo scontro fonde e vaporizza parte di entrambi i pianeti. Theia scompare, mescolata alla Terra. Un'immensa nube di roccia incandescente viene scagliata nello spazio."},
     "deep": "Le zirconi lunari riportate dalle missioni Apollo indicano che la Luna si era già differenziata 4,51 miliardi di anni fa: l'impatto è quindi avvenuto prima. Le analisi degli isotopi dell'ossigeno mostrano che Terra e Luna sono quasi identiche: secondo alcuni studi l'impatto fu quasi frontale e mescolò a fondo i due corpi. Angolo e velocità restano dibattuti.",
     "sources": ["barboni2017", "young2016"],
     "keys": merge({"theia_p": [[0.12, 1.0, "inQuad"]],
                    "theia": [[0.12, 1, "linear"], [0.22, 0, "inQuad"]],
                    "c_flash": [[0.11, 0, "linear"], [0.14, 1.0, "outQuad"], [0.5, 0.25, "outCubic"], [1.0, 0.05, "linear"]],
                    "flash": [[0.12, 0, "linear"], [0.14, 0.25, "outQuad"], [0.28, 0, "outCubic"]],
                    "shake": [[0.12, 0, "linear"], [0.15, 0.8, "outQuad"], [0.7, 0, "outCubic"]],
                    "debris": [[0.12, 0, "linear"], [1.0, 1, "outCubic"]],
                    "bloom_strength": [[0.15, 1.3, "outQuad"], [1.0, 0.6, "inOutSine"]], "bloom_threshold": [[0.15, 0.0, "outQuad"], [1.0, 0.25, "inOutSine"]],
                    "e_impacts": [[0.2, 0, "linear"]]},
                   cam(1.0, [-360, 210, 600]), look(1.0, [-80, 20, -50]))},

    {"id": "anello", "dur": 16,
     "date": "ore, forse anni dopo l'impatto", "certainty": "modello",
     "caption": {"title": "Un anello di fuoco",
                 "text": "I detriti si dispongono in un disco che ruota attorno alla Terra. Nel disco, i frammenti si urtano e si raccolgono. Da quel caos, un corpo cresce più degli altri."},
     "deep": "Le simulazioni dell'impatto gigante prevedono la formazione di un disco di materiale fuso e vaporizzato attorno alla Terra, da cui la Luna si sarebbe aggregata. I tempi sono molto incerti: secondo alcuni modelli recenti una luna potrebbe essersi formata in poche ore, secondo altri in anni o secoli.",
     "sources": ["barboni2017"],
     "keys": merge({"ring_form": [[0.0, 0, "linear"], [0.6, 1, "inOutSine"]], "ring_t": [[1.0, 1.0, "linear"]],
                    "accrete": [[0.45, 0, "linear"], [1.0, 0.5, "inOutSine"]],
                    "moon": [[0.5, 0, "linear"], [1.0, 1, "inOutSine"]],
                    "moon_size": [[0.5, 0, "linear"], [1.0, MOON_R * 0.6, "inOutSine"]],
                    "moon_ang": [[1.0, MOON_ANG_LUNA * 0.6, "linear"]],
                    "c_flash": [[0.4, 0, "inOutSine"]], "drift": [[1.0, 4.0, "linear"]]},
                   cam(1.0, [0, 560, 620]), look(1.0, [0, 0, 0]))},

    {"id": "luna", "dur": 16,
     "date": "~4,5 miliardi di anni fa", "certainty": "stima",
     "caption": {"title": "La Luna",
                 "text": "È nata la Luna. Incandescente, vicinissima: forse a soli 25.000 chilometri, dieci volte più vicina di oggi. La Terra gira così veloce che un giorno dura poche ore."},
     "deep": "Le simulazioni indicano che subito dopo la formazione la Luna orbitava a circa 20.000–30.000 km dalla Terra, contro i circa 384.000 km attuali, e che il giorno terrestre durava forse 5–6 ore. Le maree hanno poi rallentato la rotazione terrestre e allontanato la Luna: oggi si allontana di circa 3,8 cm l'anno, una misura fatta con i riflettori laser lasciati dalle missioni Apollo.",
     "sources": ["llr"],
     "keys": merge({"accrete": [[0.5, 1, "inOutSine"]], "ring_form": [[0.6, 0, "inOutSine"]], "ring_t": [[1.0, 1.8, "linear"]],
                    "moon_size": [[0.5, MOON_R, "inOutSine"]], "moon_ang": [[1.0, MOON_ANG_LUNA, "linear"]],
                    "debris": [[0.7, 0, "inOutSine"]], "drift": [[1.0, 2.0, "linear"]]},
                   cam(1.0, [-160, 70, 280]), look(1.0, MOON_AT_LUNA))},

    {"id": "superficie", "dur": 16,
     "date": "4,404 miliardi di anni fa: il più antico cristallo terrestre", "certainty": "misurato",
     "caption": {"title": "Una crosta sottile",
                 "text": "Lentamente la superficie si raffredda e si copre di una crosta scura, spezzata da fiumi di lava. Nel cielo, la Luna appare enorme. Il più antico frammento della Terra che possediamo, un cristallo di zircone, viene da quest'epoca."},
     "deep": "Uno zircone delle Jack Hills, in Australia occidentale, ha un'età di 4.404 ± 8 milioni di anni: è il più antico materiale terrestre conosciuto. La sua composizione indica che già allora esisteva una crosta. La Luna in cielo è mostrata più grande del vero per ragioni di regia: a 25.000 km sarebbe apparsa circa quindici volte più larga di oggi.",
     "sources": ["wilde2001"],
     "keys": merge(cut(G_CAM, G_LOOK),
                   {"view": [[0.0, 1, "linear"]], "mood": [[0.0, 0, "linear"]],
                    "g_lava": [[0.0, 1, "linear"], [1.0, 0.6, "linear"]], "g_sea": [[0.0, -1, "linear"]],
                    "moon_sky": [[0.0, 1, "linear"]], "g_meteor": [[0.0, 0.6, "linear"]], "g_fog": [[0.0, 0.00045, "linear"]],
                    "flash": [[0.0, 0.0, "linear"]], "drift": [[0.0, 1.2, "linear"]]},
                   cam(1.0, [30, 34, 110]), look(1.0, [10, 70, -400]))},

    {"id": "pioggia", "dur": PIOGGIA_DUR,
     "date": "~4,4–4,3 miliardi di anni fa", "certainty": "modello",
     "caption": {"title": "La prima pioggia",
                 "text": "Il vapore espulso dai vulcani si condensa in nubi immense. Comincia a piovere: una pioggia bollente che dura un tempo lunghissimo, e che lentamente riempie i bacini."},
     "deep": "L'acqua della Terra potrebbe provenire in parte dal degassamento dell'interno, in parte da asteroidi ricchi d'acqua, simili alle condriti carbonacee: il contributo relativo è ancora discusso. Quando la superficie scese sotto il punto di ebollizione, alle alte pressioni di un'atmosfera densa, il vapore poté condensare e precipitare.",
     "sources": ["mojzsis2001"],
     "keys": merge({"mood": [[0.35, 1, "inOutSine"]], "g_rain": [[0.1, 0, "linear"], [0.4, 1, "inOutSine"]],
                    "g_lava": [[1.0, 0.25, "inOutSine"]], "g_sea": [[0.3, -1, "linear"], [1.0, -0.45, "inOutSine"]],
                    "moon_sky": [[0.35, 0, "inOutSine"]], "g_meteor": [[0.3, 0, "linear"]],
                    "g_fog": [[1.0, 0.0011, "inOutSine"]]},
                   lightning_keys(PIOGGIA_DUR),
                   cam(1.0, [-20, 22, 120]), look(1.0, [0, 30, -400]))},

    {"id": "oceani", "dur": 16,
     "date": "almeno 4,3 miliardi di anni fa", "certainty": "misurato",
     "caption": {"title": "Il pianeta blu",
                 "text": "Dove c'era lava, ora c'è acqua. Gli oceani coprono il pianeta. Gli antichi zirconi conservano la firma chimica di quell'acqua: già 4,3 miliardi di anni fa, la Terra aveva un mare."},
     "deep": "Gli isotopi dell'ossigeno negli zirconi delle Jack Hills indicano che il materiale da cui si formarono aveva interagito con acqua liquida a bassa temperatura: segno di acqua sulla superficie già 4,4–4,3 miliardi di anni fa. È uno degli indizi che ha cambiato l'immagine di un Adeano interamente infernale.",
     "sources": ["wilde2001", "mojzsis2001"],
     "keys": merge(cut([210, 60, 300], [0, 0, 0]),
                   {"view": [[0.0, 0, "linear"]], "g_rain": [[0.0, 0, "linear"]],
                    "e_magma": [[0.0, 0.3, "linear"], [0.7, 0.0, "inOutSine"]], "e_crust": [[0.0, 1, "linear"]],
                    "e_steam": [[0.0, 0.55, "linear"], [1.0, 0.25, "inOutSine"]],
                    "e_ocean": [[0.0, 0.1, "linear"], [0.85, 1.0, "inOutSine"]], "e_impacts": [[0.0, 0.0, "linear"]],
                    "moon_crust": [[0.0, 1, "linear"]], "moon_r": [[0.0, 520, "linear"]], "moon_ang": [[0.0, 2.6, "linear"], [1.0, 2.9, "linear"]],
                    "flash": [[0.0, 0, "linear"]], "drift": [[0.0, 3.0, "linear"]]},
                   cam(1.0, [120, 40, 250]))},

    {"id": "bombardamento", "dur": 14,
     "date": "~4,1–3,8 miliardi di anni fa?", "certainty": "ipotesi",
     "caption": {"title": "Le ultime ferite",
                 "text": "Ma lo spazio non è ancora tranquillo. Altri asteroidi colpiscono la Terra e la Luna, scavando crateri, facendo bollire per un po' gli oceani. Le cicatrici di allora sono ancora visibili sulla faccia della Luna."},
     "deep": "L'ipotesi del 'bombardamento intenso tardivo', un picco di impatti tra circa 4,1 e 3,8 miliardi di anni fa, nacque dalle età delle rocce lunari raccolte dalle missioni Apollo. Oggi è messa in discussione: molti ricercatori pensano a un calo graduale degli impatti piuttosto che a un picco. I grandi crateri e i mari lunari restano comunque la testimonianza di quell'epoca.",
     "sources": ["ics_chart"],
     "keys": merge({"e_impacts": [[0.1, 0, "linear"], [0.3, 0.9, "inOutSine"], [0.85, 0.9, "linear"], [1.0, 0.2, "linear"]],
                    "e_steam": [[0.5, 0.35, "inOutSine"], [1.0, 0.22, "inOutSine"]],
                    "moon_ang": [[1.0, 3.2, "linear"]], "drift": [[1.0, 2.0, "linear"]]},
                   cam(1.0, [70, 120, 220]), look(1.0, [0, 0, 0]))},

    {"id": "fine_adeano", "dur": 15,
     "date": "4,031 miliardi di anni fa: fine dell'Adeano", "certainty": "misurato",
     "caption": {"title": "Un mondo d'acqua",
                 "text": "Il Sole brilla ancora debole, al settanta per cento di oggi. Ma sotto un cielo nebbioso, in un oceano caldo e ricco di minerali, tutti gli ingredienti sono pronti. Qualcosa sta per cominciare."},
     "deep": "Secondo i modelli stellari il Sole giovane emetteva circa il 70–75% della luminosità attuale: con un'atmosfera come quella di oggi la Terra sarebbe stata ghiacciata. Il fatto che avesse oceani liquidi è il cosiddetto paradosso del Sole debole, spiegato con un effetto serra molto più intenso. L'eone Adeano termina convenzionalmente 4,031 miliardi di anni fa, con l'inizio dell'Archeano.",
     "sources": ["gudel2007", "ics_chart"],
     "keys": merge({"e_impacts": [[0.2, 0, "linear"]], "e_steam": [[1.0, 0.18, "inOutSine"]],
                    "moon_r": [[1.0, MOON_DIST_END, "inOutSine"]], "moon_ang": [[1.0, 3.5, "linear"]],
                    "fade": [[0.85, 0, "linear"], [1.0, 1, "inSine"]], "drift": [[1.0, 2.5, "linear"]]},
                   cam(1.0, [-120, 30, 330]), look(1.0, [0, 0, 0]))},
]

def thunder_cues():
    cues = []
    for i, t in enumerate(LIGHTNING):
        cues.append({"type": "boom", "at": ["pioggia", round(t + 0.35 + 0.25 * (i % 3), 2)], "dur": 4.5,
                     "gain": 0.35 + 0.1 * (i % 2), "f0": 60, "f1": 28})
        cues.append({"type": "noise_swell", "at": ["pioggia", round(t + 0.3 + 0.25 * (i % 3), 2)], "dur": 3.5,
                     "gain": 0.18, "attack": 0.05, "release": 3.3, "cutoff": [1400, 120]})
    return cues

AUDIO = [
    {"type": "drone", "at": ["titolo3", 0.5], "dur": 26, "gain": 0.15, "attack": 5, "release": 4,
     "freqs": chord("D1", "A1", "D2"), "detune": 14, "wave": "sawtooth", "cutoff": [180, 420]},
    {"type": "noise_swell", "at": ["titolo3", 1.0], "dur": 24, "gain": 0.12, "attack": 6, "release": 5, "cutoff": [250, 500]},
    {"type": "crackle", "at": ["magma", 0.0], "dur": 16, "gain": 0.12, "density": [3, 10, 4]},
    {"type": "drone", "at": ["theia", 0.0], "dur": 16, "gain": 0.12, "attack": 4, "release": 1,
     "freqs": chord("D2", "G#2", "D3"), "detune": 10, "wave": "sawtooth", "cutoff": [400, 900]},
    {"type": "riser", "at": ["theia", 4.0], "dur": 13.7, "gain": 0.35, "f0": 40, "f1": 1200, "q": 5},
    {"type": "boom", "at": ["impatto_theia", 1.7], "dur": 10, "gain": 1.0, "f0": 75, "f1": 18},
    {"type": "noise_swell", "at": ["impatto_theia", 1.65], "dur": 13, "gain": 0.5, "attack": 0.05, "release": 12, "cutoff": [9000, 200]},
    {"type": "crackle", "at": ["impatto_theia", 2.5], "dur": 11, "gain": 0.2, "density": [30, 15, 3]},
    {"type": "drone", "at": ["anello", 0.0], "dur": 32, "gain": 0.11, "attack": 6, "release": 6,
     "freqs": chord("D2", "A2", "D3", "E3"), "detune": 6, "wave": "sine", "cutoff": [300, 700]},
    {"type": "sparkle", "at": ["anello", 2.0], "dur": 14, "gain": 0.05, "density": 4, "scale": chord("D5", "E5", "A5", "D6")},
    {"type": "pad", "at": ["luna", 2.0], "dur": 16, "gain": 0.11, "attack": 5, "release": 6,
     "freqs": chord("D3", "A3", "F4", "A4"), "cutoff": 2400},
    {"type": "noise_swell", "at": ["superficie", 0.0], "dur": 16, "gain": 0.14, "attack": 2, "release": 3, "cutoff": [300, 600]},
    {"type": "crackle", "at": ["superficie", 0.5], "dur": 15, "gain": 0.16, "density": [6, 12, 6]},
    {"type": "drone", "at": ["superficie", 0.0], "dur": 18, "gain": 0.12, "attack": 3, "release": 4,
     "freqs": chord("D1", "A1", "C2"), "detune": 12, "wave": "sawtooth", "cutoff": [200, 300]},
    {"type": "noise_swell", "at": ["pioggia", 1.0], "dur": 15.5, "gain": 0.22, "attack": 5, "release": 2, "cutoff": [5000, 3500]},
    *thunder_cues(),
    {"type": "pad", "at": ["oceani", 0.5], "dur": 30, "gain": 0.12, "attack": 5, "release": 8,
     "freqs": chord("D3", "A3", "D4", "F#4", "A4"), "cutoff": 3000},
    {"type": "sparkle", "at": ["oceani", 3.0], "dur": 12, "gain": 0.045, "density": 3, "scale": chord("A5", "D6", "F#6", "A6")},
    {"type": "boom", "at": ["bombardamento", 4.5], "dur": 4, "gain": 0.3, "f0": 55, "f1": 25},
    {"type": "boom", "at": ["bombardamento", 7.2], "dur": 4, "gain": 0.25, "f0": 50, "f1": 25},
    {"type": "boom", "at": ["bombardamento", 9.6], "dur": 4, "gain": 0.28, "f0": 60, "f1": 25},
    {"type": "pad", "at": ["fine_adeano", 0.0], "dur": 15, "gain": 0.12, "attack": 4, "release": 5,
     "freqs": chord("D3", "A3", "E4", "A4", "D5"), "cutoff": 3600},
    {"type": "sparkle", "at": ["fine_adeano", 8.0], "dur": 6, "gain": 0.05, "density": 3, "scale": chord("D6", "E6", "A6")},
]
