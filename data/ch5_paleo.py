"""ORIGINS — Capitolo 5: L'esplosione della vita (Paleozoico). Dati di regia."""
from common import chord, LEITMOTIF, melody

SOURCES = {
    "paterson2019": {
        "label": "Paterson et al. (2019), Trilobite evolutionary rates constrain the duration of the Cambrian explosion, PNAS 116, 4394",
        "url": "https://doi.org/10.1073/pnas.1819366116"},
    "aria2018": {
        "label": "Aria & Caron (2018), Euarthropod evolution and the Burgess Shale-type record, Science Advances",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC6003487"},
    "plants_ordov": {
        "label": "Wellman & Strother — spore delle prime piante terrestri dell'Ordoviciano (~470 Ma); sintesi",
        "url": "https://en.wikipedia.org/wiki/Evolutionary_history_of_plants"},
    "daeschler2006": {
        "label": "Daeschler, Shubin, Jenkins (2006), A Devonian tetrapod-like fish and the evolution of the tetrapod body plan, Nature 440, 757",
        "url": "https://doi.org/10.1038/nature04639"},
    "berner": {
        "label": "Berner (1999 e successivi) — modelli dell'ossigeno atmosferico nel Fanerozoico; dibattito sul gigantismo degli insetti",
        "url": "https://www.discovermagazine.com/insects-of-the-oxygeniferous-11783"},
    "burgess2014": {
        "label": "Burgess, Bowring, Shen (2014), High-precision timeline for Earth's most severe extinction, PNAS 111, 3316",
        "url": "https://doi.org/10.1073/pnas.1317692111"},
    "dalcorso2022": {
        "label": "Dal Corso et al. (2022), Environmental crises at the Permian–Triassic mass extinction, Nature Reviews Earth & Environment 3, 197",
        "url": "https://doi.org/10.1038/s43017-021-00259-4"},
    "ics_chart": {
        "label": "International Commission on Stratigraphy — International Chronostratigraphic Chart",
        "url": "https://stratigraphy.org/chart"},
}

LEIT = melody(LEITMOTIF, 60)

SCENE = {
    "seed": 5150,
    "sea": {"floor": 600, "trilobites": 34, "sponges": 46, "school": 320, "motes": 3500, "surface_y": 30,
            "water_c": "#0d3a48", "water_d": "#123a52", "light": "#7ab8b0"},
    "land": {"size": 900, "segments": 200, "shore_z": -18, "slope": 0.06, "trees": 70, "treeferns": 40, "ferns": 140,
             "cooksonia": 900, "conifers": 26, "ash": 6000},
    "moods": [
        {"sky_top": "#4a6a90", "sky_hor": "#b4a690", "sun": "#fff0d8", "sun_i": 0.9, "hemi_sky": "#8aa0b8", "hemi_gr": "#3a2e22", "fog": "#a49886", "fog_d": 0.01, "ga": "#5e5246", "gb": "#857462", "water": "#2e5262"},
        {"sky_top": "#3e6a98", "sky_hor": "#b2ae96", "sun": "#fff2d8", "sun_i": 0.9, "hemi_sky": "#8aa4b8", "hemi_gr": "#2e2e1e", "fog": "#9e9c86", "fog_d": 0.012, "ga": "#4e4a36", "gb": "#6e6a4a", "water": "#2a5058"},
        {"sky_top": "#6a8a86", "sky_hor": "#bcc4a2", "sun": "#fff4d0", "sun_i": 0.9, "hemi_sky": "#a0b890", "hemi_gr": "#2a3018", "fog": "#7e8e6c", "fog_d": 0.016, "ga": "#2e3420", "gb": "#4a4a2a", "water": "#2a4434"},
        # deserto permiano: sole radente da sinistra-davanti rispetto alla ripresa, per dare volume all'animale
        {"sky_top": "#5a80b0", "sky_hor": "#d4b48a", "sun": "#fff0d0", "sun_i": 1.0, "sun_dir": [-0.7, 0.42, 0.45], "hemi_sky": "#90a8c0", "hemi_gr": "#5a3020", "fog": "#bca484", "fog_d": 0.008, "ga": "#9a5a36", "gb": "#c48a5a", "water": "#3a6a7a"},
        {"sky_top": "#2a1410", "sky_hor": "#8a3a1a", "sun": "#c86a3a", "sun_i": 0.35, "hemi_sky": "#6a3020", "hemi_gr": "#1a0c08", "fog": "#4a2216", "fog_d": 0.012, "ga": "#3a302c", "gb": "#4a3a32", "water": "#2a1e1a"},
    ],
    "planet_colors": {"crust": "#7a5a3c", "crust_b": "#a8865a", "lava_a": "#ff5a12", "lava_b": "#ffd27a",
                      "ocean": "#163c62", "shallow": "#2c7a86", "steam": "#e8e8e8", "atmo": "#ffa860", "atmo_late": "#7fb0ff"},
    "sun_dir": [0.8, 0.3, 0.52],
    "volc_glow_pos": [80, 8, 340],
    "pangea_center": [0.95, 0.25, -0.05], "traps_center": [0.7, 0.7, 0.1],
    "point_ref_height": 900,
}

DEFAULTS = {
    "pset": 0.0, "q_cambrian": 0.0, "q_anom": 0.0, "q_devon": 0.0,
    "q_mood": 0.0, "q_plants": 0.0, "q_tik": 0.0, "q_tik_z": -20.5, "q_forest": 0.0, "q_fly": 0.0,
    "q_desert": 0.0, "q_dime_x": -7.0, "q_ash": 0.0, "q_vglow": 0.0, "q_green": 0.0,
    "q_pvis": 0.0, "q_volc": 0.0, "q_haze": 0.0,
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
def fades(a=0.1, b=0.93):
    return {"fade": [[0.0, 1, "linear"], [a, 0, "inOutSine"], [b, 0, "linear"], [1.0, 1, "inSine"]]}
def fade_in(p=0.1):
    return {"fade": [[0.0, 1, "linear"], [p, 0, "inOutSine"]]}
def fade_out(p=0.93):
    return {"fade": [[0.0, 0, "linear"], [p, 0, "linear"], [1.0, 1, "inSine"]]}

BLOOM_LOW = {"bloom_strength": [[0.0, 0.45, "linear"]], "bloom_threshold": [[0.0, 0.5, "linear"]], "bloom_radius": [[0.0, 0.45, "linear"]]}

BEATS = [
    {"id": "titolo5", "dur": 9, "date": "", "certainty": None, "caption": None,
     "title_card": {"kicker": "Capitolo 5", "title": "L'esplosione della vita", "sub": "Il Paleozoico"},
     "keys": merge(cut([0, 6, 26], [0, 2, -10]), BLOOM_LOW,
                   {"fade": [[0.0, 1, "linear"], [0.25, 0.4, "inOutSine"], [0.8, 0.4, "linear"], [1.0, 0, "inOutSine"]],
                    "title": [[0.15, 0, "linear"], [0.35, 1, "inOutSine"], [0.8, 1, "linear"], [1.0, 0, "inOutSine"]],
                    "pset": [[0.0, 0, "linear"]], "q_cambrian": [[0.0, 1, "linear"]], "drift": [[0.0, 1.0, "linear"]]})},

    {"id": "cambriano", "dur": 16,
     "date": "538,8 milioni di anni fa: inizia il Cambriano", "certainty": "misurato",
     "caption": {"title": "L'esplosione cambriana",
                 "text": "In un tempo geologicamente brevissimo, il mare si popola di forme nuove: corazze, zampe articolate, occhi. Quasi tutti i grandi gruppi di animali di oggi compaiono adesso. Tra loro, i trilobiti."},
     "deep": "L'esplosione cambriana vide comparire, nei circa 20–30 milioni di anni successivi all'inizio del Cambriano, quasi tutti i principali phyla animali. I trilobiti, artropodi con un esoscheletro mineralizzato, compaiono nei fossili circa 521 milioni di anni fa e si diffondono rapidamente in tutto il mondo. Le cause dell'esplosione, come l'aumento dell'ossigeno o la 'corsa agli armamenti' tra predatori e prede, sono ancora discusse.",
     "sources": ["paterson2019", "aria2018"],
     "keys": merge(cut([0, 1.8, 7], [0, 0.4, -3]), {"drift": [[0.0, 0.5, "linear"]]}, cam(1.0, [-3, 1.1, 3.5]), look(1.0, [0, 0.2, -3]))},

    {"id": "predatori", "dur": 16,
     "date": "~508 milioni di anni fa: Burgess Shale", "certainty": "misurato",
     "caption": {"title": "Il primo predatore",
                 "text": "Lungo fino a un metro, con occhi peduncolati e due appendici uncinate davanti alla bocca, l'anomalocaride domina le acque. Con i predatori nasce la corsa agli armamenti: corazze, spine, rifugi, velocità."},
     "deep": "Anomalocaris, noto soprattutto dagli scisti di Burgess in Canada (circa 508 milioni di anni fa), era un grande predatore del Cambriano: i suoi resti furono inizialmente attribuiti a tre animali diversi. La presenza di predatori attivi è considerata uno dei possibili motori della rapida diversificazione cambriana.",
     "sources": ["aria2018"],
     "keys": merge({"q_anom": [[0.05, 0, "linear"], [0.2, 1, "inOutSine"]], "drift": [[1.0, 1.5, "linear"]]},
                   cam(1.0, [2.5, 1.6, 4.5]), look(1.0, [0, 1.6, -2]), fade_out())},

    {"id": "prime_piante", "dur": 14,
     "date": "~470 milioni di anni fa: le prime spore di piante", "certainty": "misurato",
     "caption": {"title": "Il verde sulla roccia",
                 "text": "Per quattro miliardi di anni le terre emerse sono state nude roccia. Ora, ai margini dell'acqua, piccole piante senza radici né foglie si aggrappano al suolo. Preparano il terreno per tutto ciò che verrà."},
     "deep": "Le più antiche spore attribuibili a piante terrestri risalgono all'Ordoviciano medio, circa 470 milioni di anni fa. Le prime piante con tessuti conduttori, come Cooksonia, compaiono nel Siluriano. Insieme a funghi e microbi, le piante crearono i primi suoli e cambiarono la chimica dell'atmosfera.",
     "sources": ["plants_ordov"],
     "keys": merge(cut([1.5, 0.35, -11], [0, 0.05, -16]),
                   {"pset": [[0.0, 1, "linear"]], "q_cambrian": [[0.0, 0, "linear"]], "q_anom": [[0.0, 0, "linear"]],
                    "q_mood": [[0.0, 0, "linear"]], "q_plants": [[0.1, 0, "linear"], [0.9, 1, "inOutSine"]],
                    "q_green": [[0.1, 0, "linear"], [1.0, 0.35, "inOutSine"]], "drift": [[0.0, 0.4, "linear"]]},
                   cam(1.0, [0.6, 0.28, -12.5]), look(1.0, [-0.5, 0.05, -16.5]), fades())},

    {"id": "pesci", "dur": 16,
     "date": "419–359 milioni di anni fa: il Devoniano", "certainty": "misurato",
     "caption": {"title": "L'età dei pesci",
                 "text": "Nei mari compaiono le mascelle e i pesci si moltiplicano. Il più temuto è Dunkleosteus: una testa corazzata di placche ossee e lame taglienti al posto dei denti."},
     "deep": "Il Devoniano è spesso chiamato 'età dei pesci' per la grande diversificazione dei vertebrati marini e d'acqua dolce: pesci corazzati (placodermi), squali primitivi, pesci con le pinne lobate da cui deriveranno i tetrapodi. Dunkleosteus era un placoderma predatore del tardo Devoniano.",
     "sources": ["ics_chart"],
     "keys": merge(cut([0, 5, 12], [0, 5, -5]),
                   {"pset": [[0.0, 0, "linear"]], "q_devon": [[0.0, 1, "linear"]], "q_plants": [[0.0, 0, "linear"]],
                    "drift": [[0.0, 1.2, "linear"]]},
                   cam(1.0, [-5, 4.5, 8]), look(1.0, [-1, 5.5, -4]), fades())},

    {"id": "tiktaalik", "dur": 16,
     "date": "~375 milioni di anni fa: Tiktaalik", "certainty": "misurato",
     "caption": {"title": "Un pesce con le braccia",
                 "text": "Nelle acque basse dei delta, un pesce dalla testa piatta si solleva sulle pinne robuste e respira l'aria. Dentro quelle pinne ci sono già le ossa di un braccio, di un gomito, di un polso. Le nostre."},
     "deep": "Tiktaalik roseae, scoperto nel 2004 sull'isola di Ellesmere in Canada, visse circa 375 milioni di anni fa. È un pesce con branchie e scaglie, ma con testa piatta, collo mobile e pinne pettorali che contengono omero, radio e ulna: un intermedio tra i pesci a pinne lobate e i primi tetrapodi, comparsi circa 365 milioni di anni fa.",
     "sources": ["daeschler2006"],
     # ripresa di tre quarti dal lato: l'animale emerge in acqua bassa con la parte anteriore fuori, sulle pinne
     "keys": merge(cut([4.2, 0.9, -17.2], [0.4, 0.15, -19.6]),
                   {"pset": [[0.0, 1, "linear"]], "q_devon": [[0.0, 0, "linear"]], "q_mood": [[0.0, 1, "linear"]],
                    "q_plants": [[0.0, 1, "linear"]], "q_green": [[0.0, 0.5, "linear"]],
                    "q_tik": [[0.0, 1, "linear"]], "q_tik_z": [[0.0, -20.5, "linear"], [0.9, -17.6, "inOutSine"]],
                    "drift": [[0.0, 0.25, "linear"]]},
                   cam(1.0, [3.4, 0.75, -15.4]), look(1.0, [0.5, 0.2, -18.0]), fades())},

    {"id": "foreste", "dur": 16,
     "date": "359–299 milioni di anni fa: il Carbonifero", "certainty": "misurato",
     "caption": {"title": "Le foreste del carbone",
                 "text": "Paludi immense, alberi alti trenta metri con la corteccia a squame, felci arboree, aria umida e densa. Quando muoiono, gli alberi sprofondano nel fango senza decomporsi del tutto. Diventeranno carbone."},
     "deep": "Nel Carbonifero vaste foreste paludose di licopsidi giganti (come Lepidodendron), equiseti arborei e felci coprivano le pianure costiere. L'enorme quantità di materia vegetale sepolta formò gran parte dei giacimenti di carbon fossile che l'umanità ha bruciato a partire dalla rivoluzione industriale.",
     "sources": ["ics_chart"],
     "keys": merge(cut([0, 3.5, -2], [0, 10, 40]),
                   {"q_tik": [[0.0, 0, "linear"]], "q_mood": [[0.0, 2, "linear"]], "q_forest": [[0.0, 1, "linear"]],
                    "q_green": [[0.0, 0.9, "linear"]], "drift": [[0.0, 0.8, "linear"]]},
                   cam(1.0, [-4, 2.5, 10]), look(1.0, [4, 14, 45]), fade_in())},

    {"id": "meganeura", "dur": 14,
     "date": "~300 milioni di anni fa: Meganeura", "certainty": "misurato",
     "caption": {"title": "Ali di settanta centimetri",
                 "text": "Tra i tronchi sfreccia una libellula grande come un falco. Forse l'aria ricchissima di ossigeno permette agli insetti di diventare giganti. Nessun altro insetto volante sarà mai più così grande."},
     "deep": "Meganeura monyi, del tardo Carbonifero (circa 300 milioni di anni fa), aveva un'apertura alare di circa 65–75 cm. Secondo alcuni modelli geochimici l'ossigeno atmosferico raggiunse allora circa il 35%, contro il 21% di oggi, e ciò avrebbe favorito il gigantismo degli insetti. Il valore dell'ossigeno è una stima da modelli e il legame con le dimensioni degli insetti è dibattuto.",
     "sources": ["berner"],
     "keys": merge({"q_fly": [[0.0, 1, "linear"]], "drift": [[1.0, 0.6, "linear"]]},
                   cam(1.0, [3, 3.4, 8]), look(1.0, [0, 4.5, 16]), fade_out())},

    {"id": "pangea", "dur": 14,
     "date": "~300 milioni di anni fa (stima): la Pangea", "certainty": "stima",
     "caption": {"title": "Un solo continente",
                 "text": "Lentamente, i continenti si scontrano e si saldano in un'unica immensa terra: la Pangea, circondata da un solo oceano. Il suo interno, lontano dal mare, diventa un deserto."},
     "deep": "La Pangea si assemblò tra il tardo Carbonifero e il Permiano attraverso collisioni continentali durate decine di milioni di anni, e cominciò a frammentarsi nel Giurassico. Le date di inizio e fine dipendono da come si definisce 'completa'; la forma mostrata in scena è simbolica.",
     "sources": ["ics_chart"],
     "keys": merge(cut([180, 90, 260], [0, 0, 0]), BLOOM_LOW,
                   {"pset": [[0.0, 2, "linear"]], "q_forest": [[0.0, 0, "linear"]], "q_fly": [[0.0, 0, "linear"]],
                    "q_pvis": [[0.0, 1, "linear"]], "drift": [[0.0, 3.0, "linear"]], "bloom_threshold": [[0.0, 0.85, "linear"]]},
                   cam(1.0, [110, 60, 290]), fades())},

    {"id": "permiano", "dur": 14,
     "date": "Permiano: 299–252 milioni di anni fa", "certainty": "misurato",
     "caption": {"title": "Il nostro lontano parente",
                 "text": "Nei deserti del Permiano cammina Dimetrodon, con la sua vela sulla schiena. Sembra un rettile, ma non lo è: appartiene ai sinapsidi, il ramo della vita da cui, molto più tardi, nasceranno i mammiferi. Noi."},
     "deep": "Dimetrodon era un sinapside del Permiano inferiore. I sinapsidi sono il gruppo che comprende i mammiferi e i loro antenati estinti: Dimetrodon è più vicino a noi che ai dinosauri o alle lucertole. La funzione della vela, termoregolazione o esibizione, è discussa.",
     "sources": ["ics_chart"],
     # camera sopra il suolo dove cammina l'animale (~2 m) e con il sole alle spalle: l'animale è illuminato
     "keys": merge(cut([0.5, 3.8, 15.8], [0, 2.7, 9]),
                   {"pset": [[0.0, 1, "linear"]], "q_pvis": [[0.0, 0, "linear"]], "q_mood": [[0.0, 3, "linear"]],
                    "q_green": [[0.0, 0.0, "linear"]], "q_plants": [[0.0, 0, "linear"]], "q_desert": [[0.0, 1, "linear"]],
                    "q_dime_x": [[0.0, -7, "linear"], [1.0, 5, "linear"]], "bloom_threshold": [[0.0, 0.5, "linear"]],
                    "drift": [[0.0, 0.3, "linear"]]},
                   cam(1.0, [-1.0, 3.6, 15.0]), look(1.0, [1, 2.6, 9]), fades())},

    {"id": "grande_morte", "dur": 18,
     "date": "251,9 milioni di anni fa", "certainty": "misurato",
     "caption": {"title": "La Grande Moria",
                 "text": "In Siberia la crosta si apre. Per migliaia di anni fiumi di lava e gas soffocano il pianeta: l'aria si scalda, gli oceani si acidificano e perdono ossigeno. Scompare la grande maggioranza delle specie marine. È la peggiore estinzione della storia della Terra."},
     "deep": "L'estinzione di fine Permiano, circa 251,9 milioni di anni fa, è la più grave conosciuta: secondo le stime più recenti scomparve circa l'81–94% delle specie marine e una gran parte di quelle terrestri, in circa 60.000 anni. La causa più probabile sono le immense eruzioni delle Trappole Siberiane, con riscaldamento globale, acidificazione e perdita di ossigeno negli oceani. I dettagli del meccanismo sono ancora studiati.",
     "sources": ["burgess2014", "dalcorso2022"],
     "keys": merge(cut([170, 180, 190], [0, 20, 0]), BLOOM_LOW,
                   {"pset": [[0.0, 2, "linear"]], "q_desert": [[0.0, 0, "linear"]], "q_pvis": [[0.0, 1, "linear"]],
                    "q_volc": [[0.05, 0, "linear"], [0.45, 1, "inOutSine"]], "q_haze": [[0.3, 0, "linear"], [1.0, 1, "inOutSine"]],
                    "bloom_threshold": [[0.0, 0.6, "linear"]], "bloom_strength": [[0.0, 0.7, "linear"]],
                    "drift": [[0.0, 2.0, "linear"]]},
                   cam(1.0, [130, 150, 210]), fades())},

    {"id": "fine5", "dur": 12,
     "date": "inizio del Triassico", "certainty": "misurato",
     "caption": {"title": "Dopo la fine",
                 "text": "Un mondo spoglio, ricoperto di cenere. Per milioni di anni la vita sopravvive appena, in poche forme resistenti. Ma ogni estinzione libera spazio. Su quella terra vuota sta per cominciare l'era dei rettili."},
     "deep": "La ripresa dopo l'estinzione di fine Permiano fu lenta: gli ecosistemi impiegarono milioni di anni per tornare stabili e diversificati. Tra i sopravvissuti c'erano gli antenati dei dinosauri, dei coccodrilli e dei mammiferi.",
     "sources": ["dalcorso2022"],
     "keys": merge(cut([0, 2.2, 2], [0, 2, 40]),
                   {"pset": [[0.0, 1, "linear"]], "q_pvis": [[0.0, 0, "linear"]], "q_mood": [[0.0, 4, "linear"]],
                    "q_ash": [[0.0, 1, "linear"]], "q_vglow": [[0.0, 1, "linear"]], "q_green": [[0.0, 0, "linear"]],
                    "bloom_threshold": [[0.0, 0.3, "linear"]], "drift": [[0.0, 0.4, "linear"]]},
                   cam(1.0, [0, 3, -3]), look(1.0, [0, 4, 40]), {"fade": [[0.0, 1, "linear"], [0.12, 0, "inOutSine"], [0.85, 0, "linear"], [1.0, 1, "inSine"]]})},
]

AUDIO = [
    {"type": "drone", "at": ["titolo5", 0.0], "dur": 25, "gain": 0.12, "attack": 5, "release": 4,
     "freqs": chord("D2", "A2", "D3"), "detune": 5, "wave": "sine", "cutoff": [300, 600]},
    {"type": "noise_swell", "at": ["titolo5", 0.0], "dur": 40, "gain": 0.06, "attack": 5, "release": 5, "cutoff": [800, 1200]},
    {"type": "pad", "at": ["cambriano", 0.0], "dur": 32, "gain": 0.1, "attack": 5, "release": 6,
     "freqs": chord("D3", "A3", "E4", "A4"), "cutoff": 2400},
    {"type": "sparkle", "at": ["cambriano", 2.0], "dur": 14, "gain": 0.04, "density": 4, "scale": chord("D5", "E5", "A5", "B5", "D6")},
    {"type": "pulse", "at": ["predatori", 3.0], "dur": 10, "gain": 0.09, "freq": chord("D2")[0], "bpm": [50, 72]},
    {"type": "noise_swell", "at": ["prime_piante", 0.0], "dur": 14, "gain": 0.06, "attack": 4, "release": 3, "cutoff": [1200, 2200]},
    {"type": "pad", "at": ["prime_piante", 0.5], "dur": 14, "gain": 0.09, "attack": 4, "release": 4,
     "freqs": chord("D3", "A3", "D4", "F#4"), "cutoff": 2600},
    {"type": "drone", "at": ["pesci", 0.0], "dur": 16, "gain": 0.12, "attack": 3, "release": 3,
     "freqs": chord("D2", "A2", "C3"), "detune": 7, "wave": "sawtooth", "cutoff": [500, 900]},
    {"type": "melody", "at": ["tiktaalik", 1.5], "gain": 0.15, "notes": LEIT, "cutoff": 2600},
    {"type": "pad", "at": ["tiktaalik", 0.0], "dur": 16, "gain": 0.1, "attack": 4, "release": 5,
     "freqs": chord("D3", "A3", "D4", "F4", "A4"), "cutoff": 2600},
    {"type": "noise_swell", "at": ["foreste", 0.0], "dur": 30, "gain": 0.08, "attack": 4, "release": 4, "cutoff": [600, 900]},
    {"type": "pad", "at": ["foreste", 0.0], "dur": 30, "gain": 0.1, "attack": 5, "release": 6,
     "freqs": chord("D3", "G3", "A3", "D4", "E4"), "cutoff": 2000},
    {"type": "crackle", "at": ["meganeura", 1.0], "dur": 12, "gain": 0.05, "density": [10, 25, 10]},
    {"type": "drone", "at": ["pangea", 0.0], "dur": 14, "gain": 0.1, "attack": 4, "release": 3,
     "freqs": chord("D2", "A2", "D3"), "detune": 4, "wave": "sine", "cutoff": [400, 700]},
    {"type": "noise_swell", "at": ["permiano", 0.0], "dur": 14, "gain": 0.09, "attack": 3, "release": 3, "cutoff": [1500, 800]},
    {"type": "pad", "at": ["permiano", 1.0], "dur": 13, "gain": 0.08, "attack": 4, "release": 4,
     "freqs": chord("D3", "A3", "C4", "E4"), "cutoff": 1800},
    {"type": "drone", "at": ["grande_morte", 0.0], "dur": 30, "gain": 0.15, "attack": 4, "release": 6,
     "freqs": chord("D1", "A1", "D2", "D#2"), "detune": 14, "wave": "sawtooth", "cutoff": [300, 160]},
    {"type": "boom", "at": ["grande_morte", 3.0], "dur": 6, "gain": 0.4, "f0": 55, "f1": 22},
    {"type": "boom", "at": ["grande_morte", 7.5], "dur": 6, "gain": 0.35, "f0": 50, "f1": 22},
    {"type": "noise_swell", "at": ["grande_morte", 2.0], "dur": 28, "gain": 0.12, "attack": 6, "release": 5, "cutoff": [400, 250]},
    {"type": "melody", "at": ["fine5", 4.0], "gain": 0.09, "notes": LEIT[:3], "cutoff": 1600},
]

for _c in AUDIO:
    if _c["type"] == "melody":
        _c["dur"] = round(max(n[1] + n[2] for n in _c["notes"]) + 3.0, 2)
