"""ORIGINS — Capitolo 4: Il soffio della vita (Archeano e Proterozoico). Dati di regia."""
from common import chord, LEITMOTIF, melody

SOURCES = {
    "martin2008": {
        "label": "Martin, Baross, Kelley, Russell (2008), Hydrothermal vents and the origin of life, Nature Reviews Microbiology 6, 805",
        "url": "https://doi.org/10.1038/nrmicro1991"},
    "moody2024": {
        "label": "Moody et al. (2024), The nature of the last universal common ancestor and its impact on the early Earth system, Nature Ecology & Evolution 8, 1654",
        "url": "https://doi.org/10.1038/s41559-024-02461-1"},
    "dresser": {
        "label": "Nutman et al. (2016), Rapid emergence of life shown by discovery of 3,700-million-year-old microbial structures, Nature 537, 535 (discussione su Isua e Dresser)",
        "url": "https://doi.org/10.1038/nature19355"},
    "lyons2014": {
        "label": "Lyons, Reinhard, Planavsky (2014), The rise of oxygen in Earth's early ocean and atmosphere, Nature 506, 307",
        "url": "https://doi.org/10.1038/nature13068"},
    "ucmp_prot": {
        "label": "UCMP Berkeley — The Proterozoic Eon",
        "url": "https://ucmp.berkeley.edu/precambrian/proterozoic.php"},
    "hoffman2017": {
        "label": "Hoffman et al. (2017), Snowball Earth climate dynamics and Cryogenian geology-geobiology, Science Advances 3, e1600983",
        "url": "https://doi.org/10.1126/sciadv.1600983"},
    "ediacara": {
        "label": "Ediacaran biota ed esplosione di Avalon (~575 Ma): sintesi e riferimenti",
        "url": "https://en.wikipedia.org/wiki/Ediacaran_biota"},
    "ics_chart": {
        "label": "International Commission on Stratigraphy — International Chronostratigraphic Chart",
        "url": "https://stratigraphy.org/chart"},
}

LEIT_BPM = 54
LEIT = melody(LEITMOTIF, LEIT_BPM)

SCENE = {
    "seed": 2718,
    "vents": [[0, 0, 0, 34], [-32, 0, -26, 24], [36, 0, -42, 28], [-64, 0, -84, 30], [22, 0, -112, 36]],
    "deep": {"floor": 900, "smoke": 9000, "snow": 6000, "fog": "#061c2a", "glow": "#ff7a2a", "ambient": "#2a4a62"},
    "micro": {"molecules": 2600, "strand": 44, "helix_r": 1.25, "helix_len": 18, "membrane_r": 7.0,
              "cell_r": 10.0, "bg_a": "#03141c", "bg_b": "#0c3a44",
              "base_cols": ["#e8a24a", "#5ab0e8", "#e85a7a", "#8ae86a"]},
    "shallow": {"floor": 700, "strom": 70, "bubbles": 5000, "motes": 4000, "surface_y": 34,
                "fronds": 60, "discs": 40, "water_a": "#0b3a46", "water_b": "#1f7f86", "ediacara_water": "#0a2a4a"},
    "planet_colors": {"crust": "#5a4a3c", "crust_b": "#8a7458", "lava_a": "#ff5a12", "lava_b": "#ffd27a",
                      "ocean": "#183f63", "shallow": "#2c7a86", "steam": "#d8a860", "atmo": "#ffa860", "atmo_late": "#7fb0ff"},
    "sun_dir": [0.82, 0.25, 0.52],
    "brightness_ref_particles": 6000, "brightness_exponent": 0.5, "point_ref_height": 900,
}

DEFAULTS = {
    "set": 0.0, "l_vent": 0.0, "l_snow": 0.0,
    "m_mol": 0.0, "m_strand": 0.0, "m_membrane": 0.0, "m_divide": 0.0, "m_euk": 0.0, "m_engulf": 0.0,
    "s_strom": 0.0, "s_bubbles": 0.0, "s_rays": 0.0, "s_green": 0.0, "s_ediacara": 0.0, "e_fronds": 0.0,
    "p_vis": 0.0, "p_haze": 0.0, "p_ice": 0.0, "p_rust": 0.0, "p_ocean": 1.0,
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
def fade_in(p=0.1):
    return {"fade": [[0.0, 1, "linear"], [p, 0, "inOutSine"]]}
def fade_out(p=0.93):
    return {"fade": [[p, 0, "linear"], [1.0, 1, "inSine"]]}
def fades(a=0.1, b=0.93):
    return {"fade": [[0.0, 1, "linear"], [a, 0, "inOutSine"], [b, 0, "linear"], [1.0, 1, "inSine"]]}

BEATS = [
    {"id": "titolo4", "dur": 9, "date": "", "certainty": None, "caption": None,
     "title_card": {"kicker": "Capitolo 4", "title": "Il soffio della vita", "sub": "Archeano e Proterozoico"},
     "keys": merge(cut([46, 14, 80], [0, 16, -20]),
                   {"fade": [[0.0, 1, "linear"], [0.25, 0.35, "inOutSine"], [0.8, 0.35, "linear"], [1.0, 0, "inOutSine"]],
                    "title": [[0.15, 0, "linear"], [0.35, 1, "inOutSine"], [0.8, 1, "linear"], [1.0, 0, "inOutSine"]],
                    "set": [[0.0, 0, "linear"]], "l_vent": [[0.0, 1, "linear"]], "l_snow": [[0.0, 1, "linear"]],
                    "bloom_strength": [[0.0, 0.7, "linear"]], "bloom_radius": [[0.0, 0.5, "linear"]], "bloom_threshold": [[0.0, 0.1, "linear"]],
                    "drift": [[0.0, 1.5, "linear"]]})},

    {"id": "abisso", "dur": 16,
     "date": "~4 miliardi di anni fa", "certainty": "ipotesi",
     "caption": {"title": "Nel buio degli abissi",
                 "text": "In fondo all'oceano, dove la luce del Sole non arriva, sorgenti calde sgorgano dalla crosta. Acqua ricca di minerali, gradienti di calore ed energia chimica: forse è qui che la materia ha cominciato a organizzarsi."},
     "deep": "I camini idrotermali sono tra gli ambienti proposti per l'origine della vita: forniscono energia chimica, minerali catalizzatori e gradienti naturali. Non è l'unica ipotesi: altri ricercatori propongono sorgenti calde sulla terraferma o pozze soggette a cicli di essiccazione. Come la vita sia nata dalla chimica resta una delle grandi domande aperte della scienza.",
     "sources": ["martin2008"],
     "keys": merge({"drift": [[1.0, 2.0, "linear"]]}, cam(0.9, [26, 10, 46]), look(0.9, [0, 18, -10]), fade_out())},

    {"id": "chimica", "dur": 16,
     "date": "Archeano, oltre 4 miliardi di anni fa?", "certainty": "ipotesi",
     "caption": {"title": "Molecole che si copiano",
                 "text": "Nel brodo di molecole, alcune si legano in catene. Poi, tra infinite combinazioni, ne compare una capace di guidare la costruzione di una copia di sé stessa. È il primo, fragile filo dell'eredità."},
     "deep": "Secondo l'ipotesi del 'mondo a RNA', molecole di RNA avrebbero svolto sia il ruolo di depositarie dell'informazione sia quello di catalizzatori, prima della comparsa di DNA e proteine. È un'ipotesi sostenuta da molti esperimenti di laboratorio, ma nessuno ha ancora ricostruito l'intero percorso dalla chimica alla vita.",
     "sources": ["martin2008"],
     "keys": merge(cut([0, 2, 26], [0, 0, 0]),
                   {"set": [[0.0, 1, "linear"]], "m_mol": [[0.0, 1, "linear"]],
                    "m_strand": [[0.15, 0, "linear"], [0.95, 1, "inOutSine"]],
                    "bloom_strength": [[0.0, 0.8, "linear"]], "drift": [[0.0, 0.6, "linear"]]},
                   cam(1.0, [6, 3, 20]), fades())},

    {"id": "prima_cellula", "dur": 16,
     "date": "~4,2 miliardi di anni fa: LUCA (stima)", "certainty": "stima",
     "caption": {"title": "La prima cellula",
                 "text": "Una sottile membrana racchiude il filo in un piccolo mondo separato. Dentro, la chimica si organizza; fuori, l'oceano. Poi la cellula si divide in due. Da allora, la vita non si è mai interrotta."},
     "deep": "LUCA, l'ultimo antenato comune universale, è il punto della genealogia da cui discendono batteri, archei ed eucarioti. Uno studio del 2024 basato su orologi molecolari e fossili stima che vivesse circa 4,2 miliardi di anni fa e che fosse già un organismo complesso, parte di un ecosistema. LUCA non era necessariamente la prima cellula: è solo l'antenato più recente che tutti condividiamo.",
     "sources": ["moody2024"],
     "keys": merge(cut([0, 3, 30], [0, 0, 0]),
                   {"set": [[0.0, 1, "linear"]], "m_strand": [[0.0, 1, "linear"]], "m_mol": [[0.0, 0.7, "linear"]],
                    "m_membrane": [[0.05, 0, "linear"], [0.4, 1, "inOutSine"]],
                    "m_divide": [[0.5, 0, "linear"], [0.95, 1, "inOutSine"]],
                    "drift": [[0.0, 0.8, "linear"]]},
                   cam(1.0, [0, 6, 40]), fades())},

    {"id": "tappeti", "dur": 16,
     "date": "3,48 miliardi di anni fa: le più antiche tracce condivise", "certainty": "misurato",
     "caption": {"title": "Città di microbi",
                 "text": "In acque basse e tiepide, miliardi di microbi crescono in tappeti sottili. Strato su strato, intrappolano sedimenti e costruiscono rocce viventi: le stromatoliti, i più antichi monumenti della vita."},
     "deep": "Le stromatoliti della Dresser Formation, nella regione di Pilbara in Australia occidentale, datate circa 3,48 miliardi di anni, sono considerate la testimonianza più convincente e condivisa di vita antica. Strutture più vecchie, come quelle di Isua in Groenlandia (circa 3,7 miliardi di anni), sono contestate. Stromatoliti viventi esistono ancora oggi, per esempio a Shark Bay in Australia.",
     "sources": ["dresser"],
     "keys": merge(cut([0, 7, 34], [0, 4, -20]),
                   {"set": [[0.0, 2, "linear"]], "s_strom": [[0.0, 0.5, "linear"], [1.0, 1.0, "inOutSine"]],
                    "bloom_strength": [[0.0, 0.55, "linear"]], "bloom_threshold": [[0.0, 0.45, "linear"]],
                    "s_rays": [[0.0, 1, "linear"]], "s_green": [[0.0, 0.3, "linear"], [1.0, 0.6, "linear"]],
                    "drift": [[0.0, 1.2, "linear"]]},
                   cam(1.0, [10, 6, 22]), look(1.0, [0, 3, -14]), fade_in())},

    {"id": "fotosintesi", "dur": 16,
     "date": "almeno 2,4 miliardi di anni fa", "certainty": "modello",
     "caption": {"title": "Il respiro verde",
                 "text": "Alcuni microbi imparano a catturare la luce del Sole e a spezzare l'acqua. È la fotosintesi. Come scarto, liberano un gas nuovo e pericoloso, che comincia a salire in bolle verso la superficie: l'ossigeno."},
     "deep": "I cianobatteri sono gli organismi che hanno inventato la fotosintesi che produce ossigeno. Quando siano comparsi esattamente è dibattuto: devono essere più antichi della Grande Ossidazione, ma i fossili inequivocabili più antichi sono più recenti. Per centinaia di milioni di anni l'ossigeno prodotto fu assorbito dal ferro disciolto negli oceani e dalle rocce.",
     "sources": ["lyons2014"],
     "keys": merge({"s_strom": [[0.0, 1, "linear"]], "s_green": [[0.4, 1.0, "inOutSine"]],
                    "s_bubbles": [[0.1, 0, "linear"], [0.6, 1, "inOutSine"]], "drift": [[1.0, 1.5, "linear"]]},
                   cam(1.0, [-8, 4, 18]), look(1.0, [0, 9, -10]), fade_out())},

    {"id": "ossidazione", "dur": 16,
     "date": "~2,4 miliardi di anni fa: la Grande Ossidazione", "certainty": "misurato",
     "caption": {"title": "Il cielo cambia colore",
                 "text": "Il ferro degli oceani arrugginisce e si deposita sul fondo in strati rossi. Poi l'ossigeno invade l'aria. Per molti microbi è un veleno mortale; per altri, una nuova, potente fonte di energia."},
     "deep": "La Grande Ossidazione, circa 2,4 miliardi di anni fa, è registrata da più indizi geochimici: la scomparsa di particolari frazionamenti degli isotopi dello zolfo, la comparsa di 'letti rossi' ossidati e la fine della deposizione di molte formazioni di ferro a bande. L'ossigeno atmosferico restò comunque molto più basso di oggi per oltre un miliardo di anni.",
     "sources": ["lyons2014"],
     "keys": merge(cut([210, 70, 260], [0, 0, 0]),
                   {"set": [[0.0, 3, "linear"]], "p_vis": [[0.0, 1, "linear"]],
                    "p_haze": [[0.0, 0.8, "linear"], [0.8, 0.15, "inOutSine"]], "p_rust": [[0.2, 0, "linear"], [0.8, 1, "inOutSine"]],
                    "bloom_strength": [[0.0, 0.45, "linear"]], "bloom_threshold": [[0.0, 0.55, "linear"]], "drift": [[0.0, 3.0, "linear"]]},
                   cam(1.0, [150, 40, 270]), fades())},

    {"id": "eucarioti", "dur": 16,
     "date": "~1,8 miliardi di anni fa: i primi eucarioti fossili", "certainty": "modello",
     "caption": {"title": "Un'alleanza dentro una cellula",
                 "text": "Una cellula più grande ingloba un batterio, ma invece di digerirlo lo ospita. Il batterio diventa una centrale energetica: il mitocondrio. Nasce la cellula complessa, con un nucleo: la cellula di cui siamo fatti anche noi."},
     "deep": "La teoria dell'endosimbiosi, sostenuta da forti prove genetiche, spiega l'origine di mitocondri e cloroplasti da batteri un tempo liberi: hanno ancora un proprio DNA. I fossili di cellule eucariote compaiono intorno a 1,8 miliardi di anni fa, ma l'origine del gruppo potrebbe essere più antica.",
     "sources": ["ucmp_prot"],
     "keys": merge(cut([0, 4, 38], [0, 0, 0]),
                   {"set": [[0.0, 1, "linear"]], "p_vis": [[0.0, 0, "linear"]], "m_mol": [[0.0, 0.5, "linear"]], "bloom_threshold": [[0.0, 0.1, "linear"]], "bloom_strength": [[0.0, 0.8, "linear"]],
                    "m_strand": [[0.0, 0, "linear"]], "m_membrane": [[0.0, 0, "linear"]], "m_divide": [[0.0, 0, "linear"]],
                    "m_euk": [[0.0, 1, "linear"]], "m_engulf": [[0.1, 0, "linear"], [0.85, 1, "inOutSine"]],
                    "drift": [[0.0, 0.8, "linear"]]},
                   cam(1.0, [8, 5, 30]), fades())},

    {"id": "palla_di_neve", "dur": 15,
     "date": "720–635 milioni di anni fa: il Criogeniano", "certainty": "misurato",
     "caption": {"title": "La Terra di ghiaccio",
                 "text": "Il pianeta precipita nel gelo più profondo della sua storia. I ghiacci avanzano dai poli fino all'equatore. Per milioni di anni la Terra è una palla bianca, finché i vulcani riempiono l'aria di anidride carbonica e il ghiaccio cede."},
     "deep": "Nel Criogeniano (720–635 milioni di anni fa) si susseguirono due glaciazioni globali, la Sturtiana e la Marinoana. Se gli oceani fossero completamente ghiacciati ('palla di neve') o conservassero una fascia d'acqua aperta all'equatore ('palla di fango') è ancora discusso. La vita sopravvisse, forse in rifugi sotto il ghiaccio sottile o presso sorgenti calde.",
     "sources": ["hoffman2017"],
     "keys": merge(cut([170, 100, 240], [0, 0, 0]),
                   {"set": [[0.0, 3, "linear"]], "p_vis": [[0.0, 1, "linear"]], "m_euk": [[0.0, 0, "linear"]],
                    "p_rust": [[0.0, 1, "linear"]], "p_haze": [[0.0, 0.1, "linear"]], "bloom_strength": [[0.0, 0.25, "linear"]], "bloom_threshold": [[0.0, 0.9, "linear"]],
                    "p_ice": [[0.0, 0.2, "linear"], [0.55, 1.0, "inOutSine"], [0.8, 1.0, "linear"], [1.0, 0.6, "inOutSine"]],
                    "drift": [[0.0, 3.0, "linear"]]},
                   cam(1.0, [100, 50, 290]), fades())},

    {"id": "ediacara", "dur": 18,
     "date": "~575 milioni di anni fa: il biota di Ediacara", "certainty": "misurato",
     "caption": {"title": "I primi giganti molli",
                 "text": "Nei mari tornati liberi compare qualcosa di mai visto: organismi grandi, fatti di molte cellule. Fronde piumate ancorate al fondo, dischi soffici che scivolano sul sedimento. Non hanno occhi, né bocca, né scheletro."},
     "deep": "Il biota di Ediacara (periodo Ediacarano, 635–538,8 milioni di anni fa) comprende i primi organismi pluricellulari grandi e complessi del registro fossile, con una diversificazione intorno a 575 milioni di anni fa detta 'esplosione di Avalon'. Molte forme, come Charnia e Dickinsonia, sono difficili da collocare nell'albero della vita; alcune sono probabilmente tra i primi animali.",
     "sources": ["ediacara"],
     "keys": merge(cut([0, 4, 26], [0, 4, -16]),
                   {"set": [[0.0, 4, "linear"]], "p_vis": [[0.0, 0, "linear"]], "s_strom": [[0.0, 0.25, "linear"]],
                    "s_rays": [[0.0, 1, "linear"]], "s_green": [[0.0, 0.5, "linear"]], "s_bubbles": [[0.0, 0.1, "linear"]],
                    "s_ediacara": [[0.0, 1, "linear"]], "e_fronds": [[0.0, 0.3, "linear"], [0.6, 1, "inOutSine"]],
                    "bloom_strength": [[0.0, 0.5, "linear"]], "bloom_threshold": [[0.0, 0.5, "linear"]], "drift": [[0.0, 1.0, "linear"]]},
                   cam(1.0, [-12, 5, 16]), look(1.0, [0, 4, -10]), fade_in())},

    {"id": "fine4", "dur": 12,
     "date": "538,8 milioni di anni fa", "certainty": "misurato",
     "caption": {"title": "Alla vigilia",
                 "text": "Tre miliardi di anni di vita microscopica hanno preparato il mondo. Ora c'è ossigeno nell'aria e nell'acqua. In un battito di ciglia geologico, la vita sta per esplodere in forme che nessuno potrebbe immaginare."},
     "deep": "Il limite tra Ediacarano e Cambriano, fissato dalla scala internazionale a 538,8 milioni di anni fa, segna la fine del Proterozoico e l'inizio del Fanerozoico, l''eone della vita visibile'. La data è stata aggiornata nel 2022 da 541 a 538,8 milioni di anni.",
     "sources": ["ics_chart"],
     "keys": merge({"e_fronds": [[1.0, 1, "linear"]], "drift": [[1.0, 1.5, "linear"]]},
                   cam(1.0, [0, 22, 30]), look(1.0, [0, 30, -40]), fade_out(0.82))},
]

AUDIO = [
    {"type": "drone", "at": ["titolo4", 0.0], "dur": 26, "gain": 0.14, "attack": 5, "release": 4,
     "freqs": chord("D1", "A1", "D2"), "detune": 5, "wave": "sine", "cutoff": [160, 260]},
    {"type": "noise_swell", "at": ["titolo4", 0.5], "dur": 24.5, "gain": 0.1, "attack": 5, "release": 4, "cutoff": [180, 320]},
    {"type": "crackle", "at": ["abisso", 0.0], "dur": 16, "gain": 0.08, "density": [5, 8, 5]},
    {"type": "pad", "at": ["chimica", 0.5], "dur": 16, "gain": 0.08, "attack": 5, "release": 4,
     "freqs": chord("D3", "A3", "E4"), "cutoff": 1600},
    {"type": "sparkle", "at": ["chimica", 1.0], "dur": 15, "gain": 0.05, "density": 5, "scale": chord("D5", "E5", "A5", "D6", "E6")},
    # nascita del leitmotiv con la prima cellula
    {"type": "melody", "at": ["prima_cellula", 1.5], "gain": 0.16, "notes": LEIT, "cutoff": 2400},
    {"type": "pad", "at": ["prima_cellula", 0.0], "dur": 32, "gain": 0.1, "attack": 6, "release": 6,
     "freqs": chord("D3", "A3", "D4", "F4"), "cutoff": 2200},
    {"type": "noise_swell", "at": ["tappeti", 0.0], "dur": 32, "gain": 0.06, "attack": 4, "release": 4, "cutoff": [900, 1400]},
    {"type": "sparkle", "at": ["fotosintesi", 2.0], "dur": 14, "gain": 0.05, "density": 6, "scale": chord("A5", "D6", "E6", "A6", "D7")},
    {"type": "pad", "at": ["ossidazione", 0.0], "dur": 16, "gain": 0.11, "attack": 4, "release": 5,
     "freqs": chord("D3", "A3", "D4", "F#4", "A4"), "cutoff": 3000},
    {"type": "drone", "at": ["ossidazione", 0.0], "dur": 16, "gain": 0.08, "attack": 3, "release": 4,
     "freqs": chord("D2", "A2"), "detune": 6, "wave": "sine", "cutoff": [300, 500]},
    {"type": "melody", "at": ["eucarioti", 2.0], "gain": 0.12, "notes": LEIT[:5], "cutoff": 2000},
    {"type": "pad", "at": ["eucarioti", 0.0], "dur": 16, "gain": 0.09, "attack": 4, "release": 5,
     "freqs": chord("D3", "F3", "A3", "E4"), "cutoff": 1800},
    {"type": "drone", "at": ["palla_di_neve", 0.0], "dur": 15, "gain": 0.13, "attack": 3, "release": 4,
     "freqs": chord("D2", "A2", "E3"), "detune": 3, "wave": "sine", "cutoff": [900, 400]},
    {"type": "noise_swell", "at": ["palla_di_neve", 0.0], "dur": 15, "gain": 0.12, "attack": 4, "release": 4, "cutoff": [2500, 1200]},
    {"type": "melody", "at": ["ediacara", 3.0], "gain": 0.15, "notes": LEIT, "cutoff": 2800},
    {"type": "pad", "at": ["ediacara", 0.0], "dur": 30, "gain": 0.11, "attack": 5, "release": 8,
     "freqs": chord("D3", "A3", "D4", "E4", "A4"), "cutoff": 3200},
    {"type": "sparkle", "at": ["fine4", 2.0], "dur": 9, "gain": 0.05, "density": 4, "scale": chord("D6", "E6", "A6", "D7")},
]

# durata dei cue melodici = fine dell'ultima nota + coda di riverbero
for _c in AUDIO:
    if _c["type"] == "melody":
        _c["dur"] = round(max(n[1] + n[2] for n in _c["notes"]) + 3.0, 2)
