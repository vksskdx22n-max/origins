"""ORIGINS — Capitolo 9: Noi (evoluzione umana). Dati di regia.
Movimento in campo lungo: modelli 3D. Volti: fotografie di ricostruzioni museali (data/photos.py)."""
from common import chord, hz, melody, LEITMOTIF
from ch6_meso import cam, look, merge, cut, fades, k0, BLOOM_LOW

# fotografie: alone appena percettibile, per non bruciare le luci
BLOOM_PHOTO = {"bloom_strength": [[0.0, 0.12, "linear"]], "bloom_threshold": [[0.0, 0.85, "linear"]], "bloom_radius": [[0.0, 0.4, "linear"]]}
BLOOM_GLOBE = {"bloom_strength": [[0.0, 0.3, "linear"]], "bloom_threshold": [[0.0, 0.7, "linear"]], "bloom_radius": [[0.0, 0.4, "linear"]]}

SOURCES = {
    "leakey1979": {"label": "Leakey e Hay (1979), Pliocene footprints in the Laetolil Beds at Laetoli, northern Tanzania, Nature 278, 317", "url": "https://doi.org/10.1038/278317a0"},
    "masao2016": {"label": "Masao et al. (2016), New footprints from Laetoli provide evidence for marked body size variation in early hominins, eLife 5, e19568", "url": "https://doi.org/10.7554/eLife.19568"},
    "johanson1976": {"label": "Johanson e Taieb (1976), Plio-Pleistocene hominid discoveries in Hadar, Ethiopia, Nature 260, 293", "url": "https://doi.org/10.1038/260293a0"},
    "harmand2015": {"label": "Harmand et al. (2015), 3.3-million-year-old stone tools from Lomekwi 3, West Turkana, Kenya, Nature 521, 310", "url": "https://doi.org/10.1038/nature14464"},
    "brown1985": {"label": "Brown et al. (1985), Early Homo erectus skeleton from west Lake Turkana, Kenya, Nature 316, 788", "url": "https://doi.org/10.1038/316788a0"},
    "ferring2011": {"label": "Ferring et al. (2011), Earliest human occupations at Dmanisi dated to 1.85-1.78 Ma, PNAS 108, 10432", "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC3127884"},
    "berna2012": {"label": "Berna et al. (2012), Microstratigraphic evidence of in situ fire in the Acheulean strata of Wonderwerk Cave, PNAS 109, E1215", "url": "https://doi.org/10.1073/pnas.1117620109"},
    "barnham2025": {"label": "Natural History Museum (2025), Earliest fire-making dating back 400,000 years unearthed in Suffolk", "url": "https://www.nhm.ac.uk/discover/news/2025/december/earliest-fire-making-dating-back-400-000-years-unearthed-in-suffolk-england.html"},
    "hublin2017": {"label": "Hublin et al. (2017), New fossils from Jebel Irhoud, Morocco and the pan-African origin of Homo sapiens, Nature 546, 289", "url": "https://doi.org/10.1038/nature22336"},
    "green2010": {"label": "Green et al. (2010), A draft sequence of the Neandertal genome, Science 328, 710", "url": "https://doi.org/10.1126/science.1188021"},
    "sutikna2016": {"label": "Sutikna et al. (2016), Revised stratigraphy and chronology for Homo floresiensis at Liang Bua, Nature 532, 366", "url": "https://doi.org/10.1038/nature17179"},
    "oktaviana2026": {"label": "Oktaviana et al. (2026), Rock art from at least 67,800 years ago in Sulawesi, Nature", "url": "https://doi.org/10.1038/s41586-025-09968-y"},
    "quiles2016": {"label": "Quiles et al. (2016), A high-precision chronological model for the decorated Upper Paleolithic cave of Chauvet-Pont d'Arc, PNAS 113, 4670", "url": "https://doi.org/10.1073/pnas.1523158113"},
    "apollo11": {"label": "NASA, Apollo 11 Mission Overview", "url": "https://www.nasa.gov/history/apollo-11-mission-overview/"},
    "un2022": {"label": "Nazioni Unite, Day of Eight Billion (15 novembre 2022)", "url": "https://www.un.org/en/dayof8billion"},
}

# ordine delle fotografie: h_plate scorre su questo elenco (1.5 = dissolvenza a metà tra la 1 e la 2)
PLATES = [
    # id, fuoco (u, v dall'alto), guadagno, saturazione, tinta
    {"id": "mani", "at": [0.42, 0.42], "gain": 0.95, "sat": 0.95, "tint": [1.0, 0.93, 0.84]},
    {"id": "chauvet", "at": [0.55, 0.45], "gain": 1.05, "sat": 0.95, "tint": [1.0, 0.94, 0.85]},
    {"id": "laetoli", "at": [0.5, 0.42], "gain": 1.15, "sat": 0.9, "tint": [1.0, 0.95, 0.88]},
    {"id": "orma", "at": [0.56, 0.45], "gain": 0.95, "sat": 0.55, "tint": [1.0, 1.0, 1.0]},
    {"id": "earthrise", "at": [0.55, 0.35], "gain": 1.0, "sat": 1.0, "tint": [1.0, 1.0, 1.0]},
    {"id": "lucy", "at": [0.49, 0.42], "gain": 0.72, "sat": 0.62, "tint": [1.0, 0.93, 0.82]},
    {"id": "amigdala", "at": [0.5, 0.45], "gain": 1.0, "sat": 0.95, "tint": [1.0, 0.98, 0.94]},
    {"id": "erectus", "at": [0.45, 0.42], "gain": 0.8, "sat": 0.66, "tint": [1.0, 0.93, 0.82]},
    {"id": "neander", "at": [0.5, 0.33], "gain": 0.75, "sat": 0.66, "tint": [1.0, 0.95, 0.88]},
    {"id": "cacciatore", "at": [0.47, 0.35], "gain": 0.8, "sat": 0.8, "tint": [1.0, 0.95, 0.88]},
    {"id": "flores", "at": [0.42, 0.45], "gain": 1.1, "sat": 0.9, "tint": [1.0, 0.96, 0.9]},
    {"id": "sapiens", "at": [0.56, 0.42], "gain": 0.78, "sat": 0.62, "tint": [1.0, 0.94, 0.84]},
]
PI = {p["id"]: i for i, p in enumerate(PLATES)}

SCENE = {
    "seed": 909, "point_ref_height": 900, "plates": PLATES, "photo_aspect": 1470 / 802,
    # savana: 0 mattino · 1 tramonto alle spalle del gruppo · 2 notte
    "moods": [
        {"top": "#5a7fa6", "hor": "#d9b98c", "sun": "#ffe2b8", "sun_i": 3.4, "sun_dir": [0.45, 0.62, 0.62], "hs": "#b4c6dc", "hg": "#a07a50", "hemi": 1.9, "fog": "#d4b68c", "fog_d": 0.016, "stars": 0.0, "glow": 0.25},
        {"top": "#3a3f6a", "hor": "#f09a4c", "sun": "#ffab5e", "sun_i": 4.6, "sun_dir": [-0.35, 0.16, -0.92], "hs": "#8a7a90", "hg": "#5a3a24", "hemi": 1.0, "fog": "#d88a4c", "fog_d": 0.013, "stars": 0.0, "glow": 1.0},
        {"top": "#050914", "hor": "#101a2c", "sun": "#7f9ccc", "sun_i": 0.42, "sun_dir": [-0.5, 0.55, -0.4], "hs": "#22304c", "hg": "#0c0a08", "hemi": 0.45, "fog": "#0a101c", "fog_d": 0.03, "stars": 1.0, "glow": 0.0},
    ],
    "ground": "#8a6238", "grass": {"count": 26000, "color": [0.105, 0.42, 0.34], "z": [-1.6, -46], "x": 80},
    "acacias": [[-24, -30, 1.0], [9, -38, 1.25], [31, -27, 0.9], [-46, -46, 1.3], [52, -50, 1.4], [-6, -62, 1.5], [70, -36, 1.1], [-70, -40, 1.2]],
    "chimp": {"height": 1.3, "clips": ["02_KnuckleWalk", "04_BipedalWalk"], "cycle_m": [0.792, 0.792], "off": [[0, 0], [-2.7, -2.0], [2.5, -3.1]], "scale": [1.0, 0.94, 0.86]},
    "homo": {"scale": 1.06, "cycle_m": 1.514, "off": [[0, 0], [-1.7, -1.3], [1.5, -2.2], [-3.4, -0.4], [3.4, -1.0]], "size": [1.0, 0.93, 0.97, 0.9, 0.95]},
    "chimp_look": {"skin": "#1d1815", "face": "#4a3b33", "mouth": "#4c3d35", "eye": "#4a3018", "ref_eye": 0.28, "ref_body": 0.10, "ref_head": 0.10, "ref_mouth": 0.20,
                   "tones": ["#5a4a3d", "#6f5b4a", "#8a7058", "#4a3c32"], "body": 170000, "head": 60000},
    "homo_look": {"skin": "#584238", "rough": 0.62, "sheen": "#8a6a55", "hair_tones": ["#0a0706", "#120c09", "#1a110c"], "hair": 60000, "down": 50000, "down_tones": ["#20140e", "#2a1b12", "#170e0a"],
                  "eyes": [[0.0305, 1.511, 0.0062], [-0.0305, 1.511, 0.0062]], "eye_r": 0.0134},
    # attorno al fuoco: angolo (gradi), distanza (m), statura, istante della camminata usato come posa
    "camp": {"at": [0, -5.2], "stand": 0.88, "people": [[158, 1.7, 1.0, 0.02], [58, 1.75, 0.94, 0.52], [22, 1.9, 0.97, 0.5], [122, 1.85, 0.9, 0.0], [196, 2.0, 0.92, 0.48]], "gaze": 0.42, "light": 26, "color": "#ff8a3c", "embers": 420},
    # vie di diffusione (lat, lon): 0 Homo erectus, 1 Homo sapiens. Percorsi schematici
    "routes": [
        {"set": 0, "color": "#ffae4a", "pts": [[3, 36], [15, 37], [30, 34], [41.3, 44.3]]},
        {"set": 0, "color": "#ffae4a", "pts": [[41.3, 44.3], [35, 60], [28, 78], [30, 100], [39.7, 116]]},
        {"set": 0, "color": "#ffae4a", "pts": [[28, 78], [20, 95], [8, 101], [-7.4, 111]]},
        {"set": 1, "color": "#9fd4ff", "pts": [[8, 38], [14, 45], [24, 56], [22, 74], [16, 98], [0, 113], [-9, 125], [-14, 133]]},
        {"set": 1, "color": "#9fd4ff", "pts": [[14, 45], [31, 36], [40, 32], [47, 18], [47, 2]]},
        {"set": 1, "color": "#9fd4ff", "pts": [[24, 56], [40, 66], [52, 86], [60, 120], [66, 170], [62, 205], [50, 238], [33, 254], [15, 268], [-5, 281], [-33, 289], [-50, 288]]},
    ],
}

DEFAULTS = {"h_set": 0.0, "h_mood": 0.0, "h_chimp": 0.0, "h_clip": 0.0, "h_x": 0.0, "h_homo": 0.0, "h_camp": 0.0, "h_fire": 0.0,
            "h_plate": 0.0, "h_zoom": 1.0, "h_px": 0.0, "h_py": 0.0, "h_torch": 0.0, "h_gain": 1.0,
            "h_lat": 10.0, "h_lon": 30.0, "h_route0": 0.0, "h_route1": 0.0, "h_night": 0.0, "h_gvis": 1.0}

def ramp(p0, p1, v0, v1, e="linear"):
    return [[0.0, v0, "linear"], [p0, v0, "linear"], [p1, v1, e]]
def plate(pid, z0=1.02, z1=1.12, y=(0.0, 0.0), x=(0.0, 0.0), torch=0, gain=1.0):
    """fotografia a tutto schermo con lento avvicinamento"""
    return merge(k0(h_set=2, h_plate=PI[pid], h_torch=torch, h_gain=gain, h_chimp=0, h_homo=0, h_camp=0, h_fire=0, drift=0, shake=0, fov=40), BLOOM_PHOTO,
                 {"h_zoom": [[0.0, z0, "linear"], [1.0, z1, "linear"]], "h_py": [[0.0, y[0], "linear"], [1.0, y[1], "linear"]], "h_px": [[0.0, x[0], "linear"], [1.0, x[1], "linear"]]})
def land(mood, **kv):
    d = dict(h_set=0, h_mood=mood, h_chimp=0, h_clip=0, h_homo=0, h_camp=0, h_fire=0, fov=32); d.update(kv)
    return merge(k0(**d), BLOOM_LOW, {"drift": [[0.0, 0.05, "linear"]]})
def follow(x0, x1, c0, c1, l0, l1):
    """carrellata al passo del soggetto (da x0 a x1), con scostamenti di camera e sguardo relativi"""
    a = lambda v, x: [v[0] + x, v[1], v[2]]
    return merge({"h_x": [[0.0, x0, "linear"], [1.0, x1, "linear"]]}, cut(a(c0, x0), a(l0, x0)), cam(1.0, a(c1, x1), "linear"), look(1.0, a(l1, x1), "linear"))

BEATS = [
    {"id": "titolo9", "dur": 9, "date": "", "certainty": None, "caption": None,
     "title_card": {"kicker": "Capitolo 9", "title": "Noi", "sub": "L'evoluzione umana"},
     "keys": merge(plate("mani", 1.35, 1.2, torch=1, gain=0.6), {"title": [[0.0, 0, "linear"], [0.15, 0, "linear"], [0.35, 1, "inOutSine"], [0.8, 1, "linear"], [0.97, 0, "inOutSine"]]}, fades(0.2, 0.9))},

    {"id": "antenato", "dur": 18, "date": "~7–6 milioni di anni fa, Africa", "certainty": "stima",
     "caption": {"title": "L'antenato comune",
                 "text": "In Africa vive l'ultimo antenato che condividiamo con gli scimpanzé. Non era uno scimpanzé, e non sappiamo che aspetto avesse. Da lì partono due strade: una porta a loro, l'altra a noi."},
     "deep": "Fossili e genetica collocano la separazione tra la nostra linea e quella degli scimpanzé all'incirca tra 7 e 6 milioni di anni fa, con stime anche più ampie. Il suo aspetto e il suo modo di camminare sono discussi. Qui è rappresentato da un modello di scimpanzé: è una scelta visiva, non una ricostruzione.",
     "sources": ["daver2022"],
     "keys": merge(land(0, h_chimp=1), follow(-7, 7, [-0.6, 0.95, 5.0], [1.5, 0.8, 3.9], [0.2, 0.32, -0.6], [0.1, 0.36, -0.4]), fades())},

    {"id": "in_piedi2", "dur": 13, "date": "tra 7 e 4 milioni di anni fa", "certainty": "ipotesi",
     "caption": {"title": "Due gambe",
                 "text": "Qualcuno comincia a camminare in piedi, prima ogni tanto, poi sempre. Le mani restano libere: di portare, di raccogliere, un giorno di costruire."},
     "deep": "Perché i nostri antenati siano diventati bipedi è una domanda aperta. Tra le ipotesi: risparmio di energia negli spostamenti, trasporto del cibo, raccolta dai rami bassi, ambienti a mosaico di bosco e savana. Il passaggio fu lungo, e per milioni di anni camminare e arrampicarsi convissero.",
     "sources": ["daver2022"],
     "keys": merge(land(1, h_chimp=1, h_clip=1), follow(-5, 5, [1.0, 0.75, 4.6], [-0.4, 0.7, 4.0], [0.1, 0.38, -0.6], [0.0, 0.42, -0.6]), fades())},

    {"id": "laetoli", "dur": 18, "date": "3,66 milioni di anni fa, Tanzania", "certainty": "misurato",
     "caption": {"title": "Le impronte di Laetoli",
                 "text": "Un vulcano ha coperto la pianura di cenere bagnata. Alcuni individui la attraversano a piedi. La cenere indurisce, e conserva i loro passi fino a noi: camminavano già dritti."},
     "deep": "La pista fu scoperta nel 1978 dal gruppo di Mary Leakey ed è attribuita ad Australopithecus afarensis, la specie di Lucy. L'alluce è allineato alle altre dita, come nel piede umano. Nel 2016 sono state descritte nuove impronte sullo stesso strato. L'immagine mostra una replica.",
     "sources": ["leakey1979", "masao2016"],
     "keys": merge(plate("laetoli", 1.3, 1.05, x=(-0.05, 0.03)), fades())},

    {"id": "lucy", "dur": 14, "date": "~3,2 milioni di anni fa, Etiopia", "certainty": "modello",
     "caption": {"title": "Lucy",
                 "text": "Alta poco più di un metro, con un cervello grande un terzo del nostro. Di lei abbiamo circa il quaranta per cento dello scheletro. Il volto è una ricostruzione."},
     "deep": "AL 288-1, detta Lucy, fu trovata ad Hadar nel 1974. Bacino e ginocchio mostrano che camminava eretta; braccia lunghe e dita curve suggeriscono che sapesse ancora arrampicarsi. Pelle, peli e colori delle ricostruzioni non si ricavano dai fossili: sono interpretazioni informate. La figura è del Neanderthal Museum.",
     "sources": ["johanson1976"],
     "keys": merge(plate("lucy", 1.0, 1.14, y=(0.0, -0.02)), fades())},

    {"id": "pietra", "dur": 16, "date": "da 3,3 milioni di anni fa", "certainty": "misurato",
     "caption": {"title": "La prima tecnologia",
                 "text": "Una pietra battuta contro un'altra dà un bordo che taglia. È l'inizio di tutto ciò che costruiremo. Nasce prima del genere Homo, e per oltre due milioni di anni sarà il nostro strumento."},
     "deep": "Gli strumenti più antichi noti vengono da Lomekwi 3, in Kenya, e hanno 3,3 milioni di anni. I bifacciali simmetrici, come quello mostrato, compaiono circa 1,76 milioni di anni fa. Quello nell'immagine è molto più recente: viene dalla Francia ed è conservato al Museo di Tolosa, con le etichette dei collezionisti dell'Ottocento.",
     "sources": ["harmand2015"],
     "keys": merge(plate("amigdala", 1.0, 1.16), fades())},

    {"id": "erectus_cammina", "dur": 18, "date": "da ~1,9 milioni di anni fa", "certainty": "modello",
     "caption": {"title": "Homo erectus",
                 "text": "Gambe lunghe, corpo slanciato, passo come il nostro. Homo erectus è fatto per le grandi distanze. Resterà sulla Terra per quasi due milioni di anni: molto più di quanto esistiamo noi."},
     "deep": "Lo scheletro del ragazzo del Turkana, di circa 1,5 milioni di anni, mostra proporzioni del corpo vicine alle nostre. Il corpo dei personaggi è modellato su quel fossile; la camminata è quella di una persona di oggi, registrata in laboratorio. Pelle, capelli e gruppo sono interpretazioni.",
     "sources": ["brown1985", "ferring2011"],
     "keys": merge(land(1, h_homo=1), follow(-9, 9, [2.4, 1.15, 9.4], [-1.2, 1.0, 7.6], [0.0, 0.55, -1.2], [0.0, 0.6, -1.2]), fades())},

    {"id": "erectus_volto", "dur": 12, "date": "~1,5 milioni di anni fa, Kenya", "certainty": "modello",
     "caption": {"title": "Il ragazzo del Turkana",
                 "text": "Morì giovane, vicino a un lago. Il suo scheletro è uno dei più completi mai trovati. Guardarlo negli occhi, anche in una ricostruzione, fa uno strano effetto: è già qualcuno."},
     "deep": "Il fossile KNM-WT 15000 fu scoperto nel 1984 sulla riva occidentale del Lago Turkana. Era un individuo non ancora adulto. La figura è una ricostruzione del Neanderthal Museum: tratti del volto, capelli e indumenti sono in parte ipotetici.",
     "sources": ["brown1985"],
     "keys": merge(plate("erectus", 1.0, 1.16, y=(0.0, -0.01)), fades())},

    {"id": "fuoco", "dur": 20, "date": "da ~1 milione di anni fa", "certainty": "misurato",
     "caption": {"title": "Il fuoco",
                 "text": "Prima lo si raccoglie dagli incendi, poi si impara ad accenderlo. Il fuoco cuoce, scalda, tiene lontani i predatori. E allunga il giorno: attorno alla fiamma c'è tempo per stare insieme."},
     "deep": "Nella grotta di Wonderwerk, in Sudafrica, ci sono tracce di fuoco di circa un milione di anni fa. Saperlo accendere è un'altra cosa: la prova più antica finora nota viene da Barnham, in Inghilterra, e ha circa 400.000 anni. La scena attorno al falò è immaginata.",
     "sources": ["berna2012", "barnham2025"],
     "keys": merge(land(2, h_camp=1, h_fire=1), cut([1.5, 1.0, 2.6], [0.05, 0.62, -5.2]), cam(1.0, [-1.3, 1.1, 1.0], "inOutSine"), look(1.0, [0.0, 0.66, -5.2]),
                   {"bloom_strength": [[0.0, 0.7, "linear"]], "bloom_threshold": [[0.0, 0.45, "linear"]]}, fades())},

    {"id": "fuori_africa", "dur": 24, "date": "da ~1,8 milioni di anni fa · da ~60.000 anni fa", "certainty": "modello",
     "caption": {"title": "Fuori dall'Africa",
                 "text": "Homo erectus arriva nel Caucaso, in Cina, a Giava. Molto più tardi, anche la nostra specie parte dall'Africa: l'Asia, l'Australia, l'Europa, infine le Americhe. A piedi, una generazione dopo l'altra."},
     "deep": "I fossili di Dmanisi, in Georgia, hanno circa 1,8 milioni di anni; in Cina ci sono strumenti attribuiti a più di 2 milioni di anni fa. La grande espansione di Homo sapiens si colloca intorno a 60.000–50.000 anni fa, ma ci furono uscite precedenti. In arancione le vie di Homo erectus, in azzurro quelle di Homo sapiens: i percorsi sono schematici. Il pianeta è mostrato com'è oggi, non con le coste di allora.",
     "sources": ["ferring2011", "hublin2017"],
     "keys": merge(k0(h_set=1, h_chimp=0, h_homo=0, h_camp=0, h_fire=0, h_night=0, h_gvis=1, fov=32), BLOOM_GLOBE, {"drift": [[0.0, 0.02, "linear"]]}, cut([0, 0, 4.6], [0, -0.28, 0]), cam(1.0, [0, 0, 4.2]),
                   {"h_lat": [[0.0, 8, "linear"], [0.4, 24, "inOutSine"], [0.75, 22, "inOutSine"], [1.0, 14, "inOutSine"]],
                    "h_lon": [[0.0, 22, "linear"], [0.42, 78, "inOutSine"], [0.68, 112, "inOutSine"], [1.0, 262, "inOutSine"]],
                    "h_route0": ramp(0.08, 0.42, 0, 1, "inOutSine"), "h_route1": ramp(0.45, 0.98, 0, 1, "inOutSine")}, fades())},

    {"id": "altri_umani", "dur": 24, "date": "fino a ~40.000 anni fa", "certainty": "modello",
     "caption": {"title": "Non eravamo soli",
                 "text": "Per gran parte della nostra storia siamo stati una specie umana fra tante. In Europa i Neanderthal, in Asia i Denisova, sull'isola di Flores un'umanità alta un metro. Li abbiamo incontrati. Un po' di loro vive ancora nel nostro DNA."},
     "deep": "I Neanderthal scompaiono circa 40.000 anni fa. Chi ha antenati fuori dall'Africa porta in media intorno al 2% di DNA neanderthaliano; alcune popolazioni dell'Asia e dell'Oceania hanno anche DNA dei Denisova. I resti di Homo floresiensis hanno tra 100.000 e 60.000 anni. I primi due volti sono ricostruzioni del Neanderthal Museum, il terzo di Cicero Moraes.",
     "sources": ["green2010", "sutikna2016"],
     "keys": merge(plate("neander", 1.0, 1.2, y=(0.0, -0.01)), {"h_plate": [[0.0, PI["neander"], "linear"], [0.31, PI["neander"], "linear"], [0.36, PI["cacciatore"], "inOutSine"], [0.65, PI["cacciatore"], "linear"], [0.70, PI["flores"], "inOutSine"]]}, fades(0.07, 0.95))},

    {"id": "sapiens", "dur": 15, "date": "~300.000 anni fa, Marocco", "certainty": "misurato",
     "caption": {"title": "Homo sapiens",
                 "text": "I fossili più antichi attribuiti alla nostra specie vengono da Jebel Irhoud. Il volto è già il nostro, il cranio non ancora del tutto. Non siamo nati in un solo luogo, ma in tutta l'Africa."},
     "deep": "I resti di Jebel Irhoud sono datati a circa 300.000 anni. Volto e denti sono simili ai nostri, mentre la scatola cranica è ancora allungata. Molti studiosi pensano a un'origine diffusa, in popolazioni africane collegate fra loro. La figura è una ricostruzione del Neanderthal Museum: età e forma vengono dai fossili, pelle e capelli no.",
     "sources": ["hublin2017"],
     "keys": merge(plate("sapiens", 1.0, 1.15, y=(0.0, 0.0)), fades())},

    {"id": "arte", "dur": 26, "date": "da almeno 67.800 anni fa", "certainty": "misurato",
     "caption": {"title": "Io c'ero",
                 "text": "Qualcuno appoggia la mano alla roccia e soffia il colore. Qualcun altro, alla luce di una torcia, disegna cavalli che sembrano correre. Non serve a mangiare, né a difendersi. Serve a dire: io c'ero."},
     "deep": "La più antica impronta di mano datata con sicurezza è in una grotta di Sulawesi, in Indonesia: almeno 67.800 anni. Le mani dell'immagine sono invece della Cueva de las Manos, in Argentina, e hanno migliaia di anni in meno. I cavalli sono della grotta Chauvet, in Francia, dipinti circa 36.000 anni fa: qui è fotografata la replica.",
     "sources": ["oktaviana2026", "quiles2016"],
     "keys": merge(plate("mani", 1.02, 1.2, torch=1), {"h_plate": [[0.0, PI["mani"], "linear"], [0.47, PI["mani"], "linear"], [0.54, PI["chauvet"], "inOutSine"]]}, fades(0.12, 0.95))},

    {"id": "luci", "dur": 18, "date": "da ~11.500 anni fa a oggi", "certainty": "misurato",
     "caption": {"title": "Un pianeta acceso",
                 "text": "Seminiamo, ci fermiamo, costruiamo città. In poche centinaia di generazioni passiamo dal falò alle luci che si vedono dallo spazio. Oggi siamo più di otto miliardi."},
     "deep": "L'agricoltura nasce in modo indipendente in più regioni a partire da circa 11.500 anni fa. Contando 25–30 anni per generazione, da allora ne sono passate circa 400. Secondo le Nazioni Unite gli otto miliardi sono stati raggiunti il 15 novembre 2022. Le luci notturne sono osservazioni satellitari NASA del 2023.",
     "sources": ["un2022"],
     "keys": merge(k0(h_set=1, h_gvis=1, h_route0=0, h_route1=0, h_torch=0, fov=32), {"drift": [[0.0, 0.02, "linear"]]}, cut([0, 0, 3.7], [0, -0.26, 0]), cam(1.0, [0, 0, 4.4]),
                   {"h_night": ramp(0.05, 0.5, 0, 1, "inOutSine"), "h_lat": [[0.0, 30, "linear"], [1.0, 24, "linear"]], "h_lon": [[0.0, -8, "linear"], [1.0, 105, "linear"]],
                    "bloom_strength": [[0.0, 0.3, "linear"], [0.5, 0.75, "linear"]], "bloom_threshold": [[0.0, 0.7, "linear"], [0.5, 0.45, "linear"]], "bloom_radius": [[0.0, 0.4, "linear"]]}, fades())},

    {"id": "due_impronte", "dur": 20, "date": "3,66 milioni di anni fa → 20 luglio 1969", "certainty": "misurato",
     "caption": {"title": "Due impronte", "caption_delay": 1.0,
                 "text": "Un passo nella cenere di un vulcano. Un passo nella polvere di un altro mondo. Tra i due ci sono tre milioni e mezzo di anni, e la stessa curiosità."},
     "deep": "La prima immagine è una replica delle impronte di Laetoli, 3,66 milioni di anni fa. La seconda è l'impronta di Buzz Aldrin sulla Luna, fotografata durante la missione Apollo 11 per studiare il comportamento del suolo lunare.",
     "sources": ["leakey1979", "apollo11"],
     "keys": merge(plate("laetoli", 1.18, 1.02), {"h_plate": [[0.0, PI["laetoli"], "linear"], [0.42, PI["laetoli"], "linear"], [0.52, PI["orma"], "inOutSine"]]}, fades(0.08, 0.95))},

    {"id": "noi", "dur": 30, "date": "oggi", "certainty": "misurato", "caption_delay": 5.0,
     "caption": {"title": "Noi",
                 "text": "Il ferro nel nostro sangue è nato in una stella. L'acqua nel nostro corpo ha miliardi di anni. Tredici miliardi e ottocento milioni di anni dopo la prima luce, su un piccolo pianeta azzurro, l'universo ha cominciato a chiedersi da dove viene."},
     "deep": "Gli atomi più pesanti dell'elio che formano il nostro corpo sono stati prodotti dalle stelle e dalle loro esplosioni; l'idrogeno risale ai primi minuti dell'universo. La fotografia è Earthrise, scattata da Bill Anders durante la missione Apollo 8 il 24 dicembre 1968: fu tra le prime immagini della Terra vista dalla Luna da un essere umano.",
     "sources": ["planck2018", "pdg_bbn"],
     "keys": merge(plate("earthrise", 1.55, 1.0, y=(-0.03, 0.05), x=(0.02, 0.0)), {"fade": [[0.0, 1, "linear"], [0.12, 0, "inOutSine"], [0.88, 0, "linear"], [1.0, 1, "inOutSine"]]})},
]
for b in BEATS:  # caption_delay va sul beat, non nella didascalia
    if b["caption"] and "caption_delay" in b["caption"]:
        b["caption_delay"] = b["caption"].pop("caption_delay")

AUDIO = [
    {"type": "drone", "at": ["titolo9", 0.0], "dur": 28, "gain": 0.11, "attack": 5, "release": 6, "freqs": chord("D2", "A2", "D3"), "detune": 6, "wave": "sine", "cutoff": [220, 800]},
    {"type": "pad", "at": ["antenato", 1.0], "dur": 30, "gain": 0.09, "attack": 5, "release": 6, "freqs": chord("D3", "A3", "C4", "F4"), "cutoff": 2200},
    {"type": "noise_swell", "at": ["antenato", 0.0], "dur": 31, "gain": 0.05, "attack": 5, "release": 6, "cutoff": [500, 1100]},
    {"type": "pulse", "at": ["laetoli", 1.0], "dur": 16, "gain": 0.09, "freq": hz("D2"), "bpm": [48, 56]},
    {"type": "pad", "at": ["laetoli", 0.0], "dur": 33, "gain": 0.09, "attack": 4, "release": 6, "freqs": chord("A2", "E3", "A3", "C4"), "cutoff": 2200},
    {"type": "crackle", "at": ["pietra", 2.0], "dur": 11, "gain": 0.12, "attack": 1, "release": 2, "density": [1, 3, 1]},
    {"type": "drone", "at": ["pietra", 0.0], "dur": 34, "gain": 0.1, "attack": 5, "release": 6, "freqs": chord("G1", "D2", "G2"), "detune": 7, "wave": "sine", "cutoff": [240, 700]},
    {"type": "pulse", "at": ["erectus_cammina", 1.0], "dur": 16, "gain": 0.1, "freq": hz("G1"), "bpm": [66, 72]},
    {"type": "pad", "at": ["erectus_cammina", 0.0], "dur": 30, "gain": 0.1, "attack": 4, "release": 5, "freqs": chord("G2", "D3", "A#3", "D4"), "cutoff": 2600},
    {"type": "crackle", "at": ["fuoco", 0.5], "dur": 19, "gain": 0.22, "attack": 2, "release": 3, "density": [6, 14, 7]},
    {"type": "noise_swell", "at": ["fuoco", 0.0], "dur": 20, "gain": 0.07, "attack": 3, "release": 4, "cutoff": [200, 500]},
    {"type": "pad", "at": ["fuoco", 2.0], "dur": 18, "gain": 0.08, "attack": 5, "release": 5, "freqs": chord("A#2", "F3", "D4"), "cutoff": 1800},
    {"type": "pad", "at": ["fuori_africa", 0.0], "dur": 25, "gain": 0.11, "attack": 5, "release": 5, "freqs": chord("D3", "A3", "D4", "E4"), "cutoff": 3000},
    {"type": "drone", "at": ["fuori_africa", 0.0], "dur": 25, "gain": 0.1, "attack": 5, "release": 5, "freqs": chord("D2", "A2"), "detune": 6, "wave": "sine", "cutoff": [300, 900]},
    {"type": "pad", "at": ["altri_umani", 0.0], "dur": 40, "gain": 0.09, "attack": 5, "release": 6, "freqs": chord("A#2", "F3", "A3", "D4"), "cutoff": 2200},
    {"type": "drone", "at": ["arte", 0.0], "dur": 26, "gain": 0.1, "attack": 5, "release": 5, "freqs": chord("D2", "A2", "F3"), "detune": 8, "wave": "sine", "cutoff": [220, 700]},
    {"type": "crackle", "at": ["arte", 1.0], "dur": 23, "gain": 0.09, "attack": 3, "release": 3, "density": [3, 8, 4]},
    {"type": "melody", "at": ["arte", 4.0], "dur": 20, "gain": 0.1, "notes": melody(LEITMOTIF, 48)},
    {"type": "sparkle", "at": ["luci", 3.0], "dur": 14, "gain": 0.07, "attack": 4, "release": 4, "density": 5, "scale": chord("D5", "G5", "A5", "B5", "D6")},
    {"type": "pad", "at": ["luci", 0.0], "dur": 38, "gain": 0.1, "attack": 5, "release": 6, "freqs": chord("G2", "D3", "B3", "D4"), "cutoff": 2800},
    {"type": "pulse", "at": ["due_impronte", 1.0], "dur": 18, "gain": 0.09, "freq": hz("D2"), "bpm": [54, 60]},
    {"type": "pad", "at": ["noi", 0.0], "dur": 30, "gain": 0.12, "attack": 6, "release": 9, "freqs": chord("D3", "A3", "D4", "F#4", "A4"), "cutoff": 3400},
    {"type": "drone", "at": ["noi", 0.0], "dur": 30, "gain": 0.11, "attack": 6, "release": 9, "freqs": chord("D2", "A2", "D3"), "detune": 5, "wave": "sine", "cutoff": [300, 1000]},
    {"type": "melody", "at": ["noi", 6.0], "dur": 22, "gain": 0.12, "notes": melody([(n.replace("F", "F#") if n.startswith("F") else n, b, d) for n, b, d in LEITMOTIF], 46)},
]
