"""ORIGINS — Capitolo 2: Le prime stelle (galassie e Sistema Solare). Dati di regia."""
import math
from common import hz, chord

# ---------------------------------------------------------------- fonti del capitolo
SOURCES = {
    "bromm2003": {
        "label": "Bromm, Yoshida, Hernquist (2003), The first supernova explosions in the Universe, ApJ 596, L135",
        "url": "https://doi.org/10.1086/379359"},
    "fan2006": {
        "label": "Fan et al. (2006), Constraining the evolution of the ionizing background and the epoch of reionization, AJ 132, 117",
        "url": "https://doi.org/10.1086/504836"},
    "jades_z14": {
        "label": "ESA/Webb (2024) — JADES-GS-z14-0, la galassia più distante conosciuta (z = 14,32)",
        "url": "https://www.esa.int/Science_Exploration/Space_Science/Webb/Webb_finds_most_distant_known_galaxy"},
    "milkyway": {
        "label": "Royal Museums Greenwich — Guida alla Via Lattea (stelle, dimensioni, età)",
        "url": "https://www.rmg.co.uk/stories/space-astronomy/guide-milky-way-our-home-galaxy"},
    "connelly2012": {
        "label": "Connelly et al. (2012), The absolute chronology and thermal processing of solids in the solar protoplanetary disk, Science 338, 651",
        "url": "https://doi.org/10.1126/science.1226919"},
    "connelly2008": {
        "label": "Connelly et al. (2008), Chronology of the Solar System's oldest solids, ApJ 675, L121",
        "url": "https://doi.org/10.1086/533586"},
    "usgs_age": {
        "label": "USGS — Age of the Earth (4,54 miliardi di anni)",
        "url": "https://pubs.usgs.gov/gip/geotime/age.html"},
}

# ---------------------------------------------------------------- grandezze verificate usate per la geometria
MW_DIAMETER_LY = 87400          # Via Lattea, isofota D25 (RMG / letteratura)
SUN_GC_DISTANCE_LY = 26000      # distanza Sole–centro galattico
GALAXY_RADIUS = 200.0           # unità di scena
SUN_R_FRAC = SUN_GC_DISTANCE_LY / (MW_DIAMETER_LY / 2)   # ≈ 0,595 del raggio

# ---------------------------------------------------------------- scena (geometria procedurale)
PLANETS = [  # raggio orbitale, raggio pianeta, colore, velocità angolare relativa, fase iniziale (licenza visiva: non in scala)
    {"name": "Mercurio", "a": 10, "r": 0.45, "col": "#9b8f85", "w": 4.15, "ph": 0.4},
    {"name": "Venere",   "a": 14, "r": 0.85, "col": "#d9b77a", "w": 1.62, "ph": 2.1},
    {"name": "Terra",    "a": 19, "r": 0.95, "col": "#c2401c", "w": 1.00, "ph": 4.2},
    {"name": "Marte",    "a": 25, "r": 0.6,  "col": "#b5562f", "w": 0.53, "ph": 1.0},
    {"name": "Giove",    "a": 42, "r": 3.6,  "col": "#c9a77f", "w": 0.084, "ph": 3.3},
    {"name": "Saturno",  "a": 56, "r": 3.0,  "col": "#dcc79a", "w": 0.034, "ph": 5.4},
    {"name": "Urano",    "a": 70, "r": 1.8,  "col": "#9fd3dc", "w": 0.012, "ph": 0.7},
    {"name": "Nettuno",  "a": 84, "r": 1.75, "col": "#4f73c9", "w": 0.006, "ph": 2.6},
]
EARTH = PLANETS[2]
DISK_ROT_END = 2.6      # valore finale di disk_rot (beat "disco")
ORBIT_PHASE_END = 2.6   # valore finale di orbit_phase (beat "sistema")
GAL_ROT_HOLD = 1.2      # rotazione della galassia, ferma durante il beat "posizione"

def earth_pos(phase):
    a = EARTH["ph"] + EARTH["w"] * phase
    return [EARTH["a"] * math.cos(a), 0.0, EARTH["a"] * math.sin(a)]

SCENE = {
    "seed": 9091,
    "gas": {"count": 120000, "nodes": 80, "radius": 300, "links": 3, "frac_fil": 0.7, "frac_node": 0.2,
            "sig_fil": 0.025, "sig_node": 0.04, "color": "#6b5fa8"},
    "star": {"radius": 4.0, "color_a": "#cfe0ff", "color_b": "#7fa2ff"},
    "bubbles": {"count": 46, "max_r": 55.0, "color": "#7a6be0", "main_color": "#9a7ae8"},
    "sn": {"count": 60000, "elements": [["#ffffff", 0.25], ["#7fd6ff", 0.2], ["#ffb15c", 0.2], ["#ff5a7a", 0.15], ["#b98cff", 0.1], ["#9dffb0", 0.1]]},
    "proto": {"clumps": 14, "count": 40000, "radius": 170, "clump_r": 9},
    "galaxy": {"count": 220000, "radius": GALAXY_RADIUS, "arms": 2, "pitch": 0.26, "bar": 0.22, "bulge_frac": 0.16,
               "thickness": 3.0, "hii_frac": 0.025, "dust_count": 40000, "arm_spread": 0.2,
               "col_bulge": "#ffd9a0", "col_arm": "#bcd4ff", "col_hii": "#ff7fb0", "col_disk": "#e8e0d0", "col_dust": "#2a1a10"},
    "sun_marker": {"r": round(SUN_R_FRAC * GALAXY_RADIUS, 2), "angle": 2.35},
    "cloud": {"count": 2600, "radius": 120.0, "col_a": "#2a1e18", "col_b": "#6a4630", "rim": "#ffc890",
              "backdrop": "#c8603a", "backdrop_pos": [-90, 30, -380], "backdrop_size": 1400, "backdrop_i": 0.4, "sprite_size": 45},
    "sun": {"radius": 3.0, "color_a": "#fff3c4", "color_b": "#ff9a3a"},
    "disk": {"count": 80000, "inner": 6.0, "outer": 95.0, "thick": 0.035, "snow_line": 32.0,
             "col_hot": "#ffcf8a", "col_rock": "#b07a52", "col_ice": "#cfe6ff"},
    "planets": PLANETS,
    "brightness_ref_particles": 120000, "brightness_exponent": 0.5, "point_scale_ref": 60.0, "point_ref_height": 900,
}

# ---------------------------------------------------------------- parametri animabili del capitolo (default)
DEFAULTS = {
    "gas": 0.0, "bubbles": 0.0, "bubble_main": 0.0,
    "star": 0.0, "star_size": 4.0, "sn": 0.0, "sn_r": 0.0,
    "proto": 0.0, "merge": 0.0,
    "galaxy": 0.0, "gal_form": 0.0, "gal_rot": 0.0, "marker": 0.0,
    "cloud": 0.0, "cloud_c": 0.0,
    "sun": 0.0, "sun_size": 3.0, "jets": 0.0,
    "disk": 0.0, "disk_clump": 0.0, "disk_rot": 0.0,
    "planets": 0.0, "orbit_phase": 0.0, "earth_glow": 0.0,
}

# ---------------------------------------------------------------- beat
def cam(p, xyz, ease="inOutSine"):
    return {"cam_x": [[p, xyz[0], ease]], "cam_y": [[p, xyz[1], ease]], "cam_z": [[p, xyz[2], ease]]}

def look(p, xyz, ease="inOutSine"):
    return {"look_x": [[p, xyz[0], ease]], "look_y": [[p, xyz[1], ease]], "look_z": [[p, xyz[2], ease]]}

def merge(*dicts):
    out = {}
    for d in dicts:
        for k, v in d.items():
            out.setdefault(k, []).extend(v)
    for k in out:
        out[k].sort(key=lambda f: f[0])
    return out

def cut(xyz_cam, xyz_look):
    """Stacco netto di camera all'inizio del beat."""
    return merge(cam(0.0, xyz_cam, "linear"), look(0.0, xyz_look, "linear"))

SM = SCENE["sun_marker"]
MARK = [round(SM["r"] * math.cos(SM["angle"]), 2), 0.0, round(SM["r"] * math.sin(SM["angle"]), 2)]
E_END = earth_pos(DISK_ROT_END + ORBIT_PHASE_END)
# il marcatore ruota con il disco: rotazione differenziale identica allo shader (a = rot*2.4/(0.22+r/R))
_a = GAL_ROT_HOLD * 2.4 / (0.22 + SUN_R_FRAC)
MARK = [round(MARK[0] * math.cos(_a) - MARK[2] * math.sin(_a), 2), 0.0, round(MARK[0] * math.sin(_a) + MARK[2] * math.cos(_a), 2)]

BEATS = [
    {"id": "titolo2", "dur": 9, "date": "", "certainty": None, "caption": None,
     "title_card": {"kicker": "Capitolo 2", "title": "Le prime stelle", "sub": "Galassie e Sistema Solare"},
     "keys": merge(cut([0, 6, 60], [0, 0, 0]),
                   {"fade": [[0.0, 1, "linear"], [0.15, 0, "inOutSine"]],
                    "title": [[0.15, 0, "linear"], [0.35, 1, "inOutSine"], [0.8, 1, "linear"], [1.0, 0, "inOutSine"]],
                    "gas": [[0.3, 0, "linear"], [1.0, 0.5, "inOutSine"]],
                    "drift": [[0.0, 1.5, "linear"]]})},

    {"id": "prima_stella", "dur": 16,
     "date": "~100–200 milioni di anni dopo il Big Bang (stima)", "certainty": "stima",
     "caption": {"title": "La prima stella",
                 "text": "Fatta soltanto di idrogeno ed elio, forse cento volte più massiccia del Sole. Brucia così in fretta che vivrà appena pochi milioni di anni."},
     "deep": "Le stelle di popolazione III si formarono in piccoli aloni di materia oscura, da gas privo di elementi pesanti. Le simulazioni suggeriscono masse molto elevate, da decine a centinaia di masse solari, ma nessuna è mai stata osservata direttamente: massa, epoca e durata sono stime da modelli.",
     "sources": ["bromm2003"],
     "keys": merge({"star": [[0.0, 0, "linear"], [0.3, 1, "outSine"], [1.0, 1.1, "linear"]],
                    "star_size": [[0.0, 0.5, "linear"], [0.3, 4.0, "outCubic"]],
                    "gas": [[1.0, 0.45, "linear"]],
                    "bloom_strength": [[0.3, 0.8, "inOutSine"]], "bloom_radius": [[0.3, 0.35, "inOutSine"]],
                    "drift": [[1.0, 2.0, "linear"]]},
                   cam(1.0, [14, 5, 42]), look(1.0, [0, 0, 0]))},

    {"id": "bolla", "dur": 14,
     "date": "~100–200 milioni di anni", "certainty": "modello",
     "caption": {"title": "La luce che strappa",
                 "text": "La sua radiazione ultravioletta è così intensa da strappare gli elettroni al gas tutto intorno. Si apre una bolla di luce: comincia la reionizzazione."},
     "deep": "I fotoni ultravioletti delle prime stelle ionizzarono l'idrogeno neutro circostante, creando regioni ionizzate (regioni HII) in espansione. È l'inizio della reionizzazione, il processo che rese di nuovo ionizzato il gas tra le galassie.",
     "sources": ["fan2006"],
     "keys": merge({"bubble_main": [[0.05, 0, "linear"], [0.9, 1, "outCubic"]],
                    "gas": [[1.0, 0.55, "linear"]],
                    "bloom_strength": [[1.0, 1.2, "linear"]]},
                   cam(1.0, [70, 25, 140]), look(1.0, [0, 0, 0]))},

    {"id": "supernova", "dur": 16,
     "date": "pochi milioni di anni dopo", "certainty": "modello", "caption_delay": 6.5,
     "caption": {"title": "Polvere di stelle",
                 "text": "Esaurito il combustibile, la stella collassa ed esplode. Nel suo cuore si sono forgiati carbonio, ossigeno, ferro: gli atomi di cui un giorno saremo fatti."},
     "deep": "Gli elementi più pesanti dell'elio non nacquero nel Big Bang ma dentro le stelle, e furono dispersi dalle loro esplosioni. Le prime supernove 'inquinarono' il gas primordiale con i primi metalli, rendendo possibili stelle successive più piccole e, molto più tardi, pianeti rocciosi e vita. Il carbonio del nostro corpo ha questa origine.",
     "sources": ["bromm2003"],
     "keys": merge({"star_size": [[0.15, 2.5, "inQuad"], [0.2, 0.6, "inExpo"]],
                    "star": [[0.15, 1.3, "linear"], [0.2, 2.0, "inExpo"], [0.24, 0, "outQuad"]],
                    "flash": [[0.19, 0, "linear"], [0.22, 0.6, "outQuad"], [0.4, 0, "outCubic"]],
                    "shake": [[0.2, 0, "linear"], [0.23, 0.7, "outQuad"], [0.6, 0, "outCubic"]],
                    "sn": [[0.2, 0, "linear"], [0.24, 0.7, "outQuad"], [1.0, 0.45, "inOutSine"]],
                    "sn_r": [[0.2, 0, "linear"], [1.0, 70, "outCubic"]],
                    "bubble_main": [[0.3, 0.35, "inOutSine"]],
                    "bloom_strength": [[0.22, 1.6, "outQuad"], [1.0, 1.0, "inOutSine"]]},
                   cam(0.2, [40, 14, 90]), cam(1.0, [60, 30, 170]), look(1.0, [0, 0, 0]))},

    {"id": "reionizzazione", "dur": 15,
     "date": "fino a circa 1 miliardo di anni", "certainty": "modello",
     "caption": {"title": "Il cosmo si accende",
                 "text": "Migliaia di nuove stelle accendono le loro bolle di luce. Le bolle crescono, si toccano, si fondono. Il velo di gas si dissolve e l'universo diventa trasparente."},
     "deep": "Gli spettri dei quasar più lontani mostrano che la reionizzazione era completa intorno a redshift 6, quando l'universo aveva circa un miliardo di anni. L'epoca precisa del suo inizio e il contributo relativo di stelle e buchi neri sono ancora oggetto di ricerca.",
     "sources": ["fan2006"],
     "keys": merge({"sn": [[0.4, 0, "inOutSine"]], "bubble_main": [[0.4, 0, "inOutSine"]],
                    "bubbles": [[0.1, 0, "linear"], [0.95, 1, "inOutSine"]],
                    "gas": [[0.3, 0.7, "inOutSine"], [1.0, 0.3, "inOutSine"]],
                    "drift": [[1.0, 6.0, "linear"]]},
                   cam(1.0, [260, 160, 560]), look(1.0, [0, 0, 0]))},

    {"id": "prime_galassie", "dur": 15,
     "date": "290 milioni di anni: la galassia più antica osservata", "certainty": "misurato",
     "caption": {"title": "Le prime galassie",
                 "text": "Le stelle si raccolgono in ammassi, gli ammassi in piccole galassie che si attraggono e si fondono. Il telescopio Webb ne ha vista una com'era appena 290 milioni di anni dopo il Big Bang."},
     "deep": "JADES-GS-z14-0, a redshift 14,32, è la galassia più distante confermata spettroscopicamente (ESA/NASA, 2024): la vediamo com'era circa 290 milioni di anni dopo il Big Bang. Le galassie crebbero per fusioni successive lungo i filamenti della ragnatela cosmica.",
     "sources": ["jades_z14"],
     "keys": merge({"bubbles": [[0.3, 0, "inOutSine"]], "gas": [[0.4, 0.12, "inOutSine"]],
                    "proto": [[0.1, 0, "linear"], [0.35, 0.55, "inOutSine"], [0.9, 0.55, "linear"], [1.0, 0.35, "linear"]],
                    "bloom_strength": [[0.3, 0.8, "inOutSine"]],
                    "merge": [[0.2, 0, "linear"], [1.0, 1, "inOutSine"]],
                    "drift": [[1.0, 3.0, "linear"]]},
                   cam(0.0, [200, 120, 420], "linear"), cam(1.0, [120, 90, 300]), look(1.0, [0, 0, 0]))},

    {"id": "via_lattea", "dur": 18,
     "date": "~13 miliardi di anni fa — oggi", "certainty": "stima",
     "caption": {"title": "La Via Lattea",
                 "text": "Da quelle fusioni nasce un disco che ruota lentamente: bracci di stelle giovani, polveri, un nucleo dorato. Tra cento e quattrocento miliardi di stelle. La nostra galassia."},
     "deep": "La Via Lattea è una spirale barrata con un diametro di circa 87.000 anni luce e un disco sottile spesso circa mille anni luce. Il numero di stelle è stimato tra 100 e 400 miliardi: non è possibile contarle direttamente. Le sue stelle più antiche hanno quasi l'età dell'universo.",
     "sources": ["milkyway"],
     "keys": merge({"proto": [[0.25, 0, "inOutSine"]], "gas": [[0.2, 0, "linear"]],
                    "galaxy": [[0.05, 0, "linear"], [0.35, 0.75, "inOutSine"]],
                    "gal_form": [[0.05, 0, "linear"], [0.6, 1, "inOutCubic"]],
                    "gal_rot": [[1.0, GAL_ROT_HOLD, "outSine"]],
                    "bloom_strength": [[1.0, 0.8, "linear"]], "drift": [[1.0, 4.0, "linear"]]},
                   cam(0.4, [0, 330, 260]), cam(1.0, [-120, 210, 300]), look(1.0, [0, 0, 0]))},

    {"id": "posizione", "dur": 14,
     "date": "≈ 9,2 miliardi di anni dopo il Big Bang", "certainty": "misurato",
     "caption": {"title": "Un angolo di periferia",
                 "text": "Lontano dal centro, in un braccio secondario, a circa ventiseimila anni luce dal nucleo. È qui che, nel gas arricchito da miliardi di anni di stelle morte, nascerà il Sole."},
     "deep": "Il Sistema Solare dista circa 26.000 anni luce dal centro galattico. La data indicata deriva dall'età dell'universo (13,787 miliardi di anni) meno l'età del Sistema Solare (4,567 miliardi di anni): è un calcolo, non una misura indipendente. Il Sole potrebbe essersi formato altrove nel disco ed essere poi migrato: è un'ipotesi discussa.",
     "sources": ["milkyway", "connelly2012"],
     "keys": merge({"marker": [[0.2, 0, "linear"], [0.5, 1, "inOutSine"]],
                    "galaxy": [[0.8, 0.75, "linear"], [1.0, 0.0, "inSine"]],
                    "fade": [[0.85, 0, "linear"], [1.0, 1, "inSine"]]},
                   cam(1.0, [MARK[0] * 1.15, 22, MARK[2] * 1.15 + 30]), look(1.0, MARK), {"drift": [[1.0, 0.8, "linear"]]})},

    {"id": "nube", "dur": 16,
     "date": "4,567 miliardi di anni fa", "certainty": "ipotesi",
     "caption": {"title": "La nube madre",
                 "text": "Una nube fredda di gas e polveri, grande decine di anni luce. Forse l'onda d'urto di una supernova vicina la scuote. Lentamente, la gravità comincia a stringerla."},
     "deep": "Il Sole nacque dal collasso di una nube molecolare. Alcuni isotopi radioattivi di breve vita presenti nei meteoriti primitivi, come l'alluminio-26, fanno pensare che una supernova vicina abbia arricchito la nube e forse innescato il collasso. Questa seconda parte è un'ipotesi ancora dibattuta.",
     "sources": ["connelly2008"],
     "keys": merge(cut([0, 40, 260], [0, 0, 0]),
                   {"fade": [[0.0, 1, "linear"], [0.12, 0, "inOutSine"]],
                    "galaxy": [[0.0, 0, "linear"]], "marker": [[0.0, 0, "linear"]],
                    "cloud": [[0.0, 1, "linear"]],
                    "cloud_c": [[0.25, 0, "linear"], [1.0, 0.75, "inCubic"]],
                    "bloom_strength": [[0.0, 0.8, "linear"]],
                    "drift": [[0.0, 3.0, "linear"]]},
                   cam(1.0, [10, 18, 120]))},

    {"id": "sole", "dur": 16,
     "date": "4.567,30 ± 0,16 milioni di anni fa", "certainty": "misurato",
     "caption": {"title": "Nasce il Sole",
                 "text": "Al centro il gas si comprime e si scalda fino ad accendere la fusione dell'idrogeno. Intorno, ciò che resta della nube si appiattisce in un disco rotante."},
     "deep": "Le inclusioni ricche di calcio e alluminio (CAI) dei meteoriti sono i solidi più antichi del Sistema Solare: la datazione piombo-piombo dà un'età media di 4567,30 ± 0,16 milioni di anni, usata convenzionalmente come 'tempo zero' del Sistema Solare. I getti bipolari sono tipici delle protostelle osservate oggi.",
     "sources": ["connelly2012"],
     "keys": merge({"cloud_c": [[0.35, 1.0, "inCubic"]], "cloud": [[0.3, 1, "linear"], [0.7, 0, "inOutSine"]],
                    "sun": [[0.2, 0, "linear"], [0.45, 1, "inExpo"], [1.0, 1, "linear"]],
                    "sun_size": [[0.2, 0.5, "linear"], [0.5, 3.0, "outCubic"]],
                    "flash": [[0.42, 0, "linear"], [0.46, 0.35, "outQuad"], [0.7, 0, "outCubic"]],
                    "jets": [[0.45, 0, "linear"], [0.7, 1, "inOutSine"]],
                    "disk": [[0.4, 0, "linear"], [1.0, 1, "inOutSine"]],
                    "disk_rot": [[1.0, 1.0, "linear"]],
                    "bloom_strength": [[0.46, 1.8, "outQuad"], [1.0, 1.2, "inOutSine"]]},
                   cam(1.0, [0, 70, 150]), look(1.0, [0, 0, 0]))},

    {"id": "disco", "dur": 18,
     "date": "primi milioni di anni", "certainty": "modello",
     "caption": {"title": "Il disco dei mondi",
                 "text": "Nel disco i granelli di polvere si urtano e si attaccano: sassi, rocce, corpi di chilometri. Vicino al Sole fa troppo caldo per il ghiaccio: qui nascono mondi di roccia. Più lontano, i giganti di gas."},
     "deep": "I modelli di formazione planetaria descrivono la crescita dalla polvere ai planetesimi e ai protopianeti. La 'linea del ghiaccio' separa la zona interna, dove condensano solo rocce e metalli, da quella esterna, dove anche il ghiaccio d'acqua è solido: per questo i pianeti interni sono rocciosi e quelli esterni giganti. I dettagli, come la rapidità della formazione di Giove, sono ancora studiati.",
     "sources": ["connelly2012"],
     "keys": merge({"jets": [[0.3, 0, "inOutSine"]], "disk_rot": [[1.0, DISK_ROT_END, "linear"]],
                    "disk_clump": [[0.1, 0, "linear"], [0.95, 1, "inOutSine"]],
                    "drift": [[1.0, 2.5, "linear"]]},
                   cam(0.5, [70, 40, 110]), cam(1.0, [110, 60, 60]), look(1.0, [0, 0, 0]))},

    {"id": "sistema", "dur": 18,
     "date": "4,54 miliardi di anni fa", "certainty": "misurato",
     "caption": {"title": "Un terzo pianeta",
                 "text": "Otto pianeti trovano la loro orbita. Il terzo, a giusta distanza dal Sole, è ancora una sfera incandescente di roccia fusa. Non ha oceani, non ha cielo. Non ancora."},
     "deep": "L'età della Terra, 4,54 ± 0,05 miliardi di anni, è ricavata dalla datazione di meteoriti, rocce lunari e dai rapporti isotopici del piombo. Distanze e dimensioni dei pianeti in scena non sono in scala: in scala reale i pianeti sarebbero invisibili.",
     "sources": ["usgs_age"],
     "keys": merge({"disk_clump": [[0.3, 1, "linear"]], "disk": [[0.35, 0, "inOutSine"]],
                    "planets": [[0.1, 0, "linear"], [0.4, 1, "inOutSine"]],
                    "orbit_phase": [[0.6, ORBIT_PHASE_END, "outSine"]],
                    "earth_glow": [[0.4, 0, "linear"], [0.8, 1, "inOutSine"]],
                    "fade": [[0.88, 0, "linear"], [1.0, 1, "inSine"]],
                    "drift": [[0.5, 0.2, "linear"]]},
                   cam(0.45, [60, 75, 130]), look(0.45, [0, 0, 0]),
                   cam(1.0, [round(E_END[0] + 2.4, 2), 0.9, round(E_END[2] + 3.4, 2)]),
                   look(1.0, [round(c, 2) for c in E_END]))},
]

# ---------------------------------------------------------------- audio
AUDIO = [
    {"type": "drone", "at": ["titolo2", 0.5], "dur": 26, "gain": 0.13, "attack": 5, "release": 5,
     "freqs": chord("D1", "A1", "D2", "F2"), "detune": 4, "wave": "sine", "cutoff": [200, 360]},
    {"type": "noise_swell", "at": ["prima_stella", 2.0], "dur": 8, "gain": 0.12, "attack": 3, "release": 4, "cutoff": [400, 3000]},
    {"type": "pad", "at": ["prima_stella", 4.5], "dur": 26, "gain": 0.1, "attack": 5, "release": 7,
     "freqs": chord("D3", "A3", "E4", "A4"), "cutoff": 2600},
    {"type": "sparkle", "at": ["bolla", 1.0], "dur": 12, "gain": 0.05, "density": 4,
     "scale": chord("A5", "D6", "E6", "A6")},
    {"type": "riser", "at": ["supernova", 0.0], "dur": 3.3, "gain": 0.3, "f0": 60, "f1": 1400, "q": 5},
    {"type": "boom", "at": ["supernova", 3.3], "dur": 8, "gain": 0.95, "f0": 85, "f1": 22},
    {"type": "noise_swell", "at": ["supernova", 3.25], "dur": 12, "gain": 0.4, "attack": 0.05, "release": 11, "cutoff": [8000, 250]},
    {"type": "drone", "at": ["supernova", 5.0], "dur": 22, "gain": 0.11, "attack": 4, "release": 5,
     "freqs": chord("D2", "A2", "D3", "F3"), "detune": 8, "wave": "sawtooth", "cutoff": [900, 300]},
    {"type": "sparkle", "at": ["reionizzazione", 1.0], "dur": 14, "gain": 0.06, "density": 7,
     "scale": chord("D5", "F5", "A5", "C6", "D6", "F6")},
    {"type": "pad", "at": ["prime_galassie", 0.5], "dur": 34, "gain": 0.11, "attack": 6, "release": 8,
     "freqs": chord("D3", "A3", "D4", "F#4", "A4"), "cutoff": 3000},
    {"type": "drone", "at": ["via_lattea", 0.0], "dur": 32, "gain": 0.1, "attack": 6, "release": 6,
     "freqs": chord("D2", "A2", "D3"), "detune": 5, "wave": "sine", "cutoff": [300, 600]},
    {"type": "sparkle", "at": ["via_lattea", 3.0], "dur": 24, "gain": 0.045, "density": 2.5,
     "scale": chord("D6", "E6", "F#6", "A6", "B6", "D7")},
    {"type": "drone", "at": ["nube", 0.0], "dur": 18, "gain": 0.14, "attack": 4, "release": 3,
     "freqs": chord("D1", "A1", "C2"), "detune": 10, "wave": "sawtooth", "cutoff": [160, 420]},
    {"type": "noise_swell", "at": ["nube", 0.0], "dur": 17, "gain": 0.08, "attack": 6, "release": 3, "cutoff": [300, 1200]},
    {"type": "riser", "at": ["sole", 0.0], "dur": 7.2, "gain": 0.22, "f0": 50, "f1": 900, "q": 4},
    {"type": "boom", "at": ["sole", 7.2], "dur": 6, "gain": 0.5, "f0": 70, "f1": 30},
    {"type": "pad", "at": ["sole", 7.2], "dur": 28, "gain": 0.12, "attack": 1.5, "release": 8,
     "freqs": chord("D3", "A3", "D4", "E4", "A4"), "cutoff": 4200},
    {"type": "sparkle", "at": ["disco", 1.0], "dur": 16, "gain": 0.05, "density": 5,
     "scale": chord("D5", "E5", "A5", "B5", "D6", "E6")},
    {"type": "pad", "at": ["sistema", 1.0], "dur": 17, "gain": 0.11, "attack": 4, "release": 6,
     "freqs": chord("D3", "A3", "F4", "A4", "D5"), "cutoff": 2800},
    {"type": "noise_swell", "at": ["sistema", 9.0], "dur": 9, "gain": 0.1, "attack": 4, "release": 3, "cutoff": [200, 700]},
    {"type": "drone", "at": ["sistema", 9.0], "dur": 9, "gain": 0.12, "attack": 4, "release": 3,
     "freqs": chord("D1", "A1"), "detune": 12, "wave": "sawtooth", "cutoff": [150, 300]},
]
