"""ORIGINS — Capitolo 6: L'era dei giganti (Mesozoico). Dati di regia."""
from common import chord, LEITMOTIF, melody

SOURCES = {
    "brusatte2010": {
        "label": "Brusatte et al. (2010), The origin and early radiation of dinosaurs, Earth-Science Reviews 101, 68",
        "url": "https://doi.org/10.1016/j.earscirev.2010.04.001"},
    "luo2007": {
        "label": "Z.-X. Luo (2007), Transformation and diversification in early mammal evolution, Nature 450, 1011",
        "url": "https://doi.org/10.1038/nature06277"},
    "blackburn2013": {
        "label": "Blackburn et al. (2013), Zircon U-Pb geochronology links the end-Triassic extinction with the Central Atlantic Magmatic Province, Science 340, 941",
        "url": "https://doi.org/10.1126/science.1234204"},
    "tschopp2015": {
        "label": "Tschopp, Mateus, Benson (2015), A specimen-level phylogenetic analysis and taxonomic revision of Diplodocidae, PeerJ 3, e857",
        "url": "https://doi.org/10.7717/peerj.857"},
    "motani2005": {
        "label": "R. Motani (2005), Evolution of fish-shaped reptiles (Reptilia: Ichthyopterygia) in their physical environments and constraints, Annu. Rev. Earth Planet. Sci. 33, 395",
        "url": "https://doi.org/10.1146/annurev.earth.33.092203.122707"},
    "witton2013": {
        "label": "M. Witton (2013), Pterosaurs: Natural History, Evolution, Anatomy, Princeton University Press",
        "url": "https://press.princeton.edu/books/hardcover/9780691150611/pterosaurs"},
    "foth2014": {
        "label": "Foth, Tischlinger, Rauhut (2014), New specimen of Archaeopteryx provides insights into the evolution of pennaceous feathers, Nature 511, 79",
        "url": "https://doi.org/10.1038/nature13467"},
    "sun2002": {
        "label": "Sun et al. (2002), Archaefructaceae, a new basal angiosperm family, Science 296, 899",
        "url": "https://doi.org/10.1126/science.1069439"},
    "carpenter2005": {
        "label": "Carpenter, Sanders, McWhinney, Wood (2005), Evidence for predator-prey relationships: examples for Allosaurus and Stegosaurus, in: K. Carpenter (ed.), The Carnivorous Dinosaurs, Indiana University Press, 325-350",
        "url": "https://iupress.org/9780253345394/the-carnivorous-dinosaurs/"},
    "sellers2013": {
        "label": "Sellers, Margetts, Coria, Manning (2013), March of the Titans: the locomotor capabilities of sauropod dinosaurs, PLoS ONE 8, e78733",
        "url": "https://doi.org/10.1371/journal.pone.0078733"},
    "benson2013": {
        "label": "Benson et al. (2013), A giant pliosaurid skull from the Late Jurassic of England, PLoS ONE 8, e65989",
        "url": "https://doi.org/10.1371/journal.pone.0065989"},
    "renne2013": {
        "label": "Renne et al. (2013), Time scales of critical events around the Cretaceous-Paleogene boundary, Science 339, 684",
        "url": "https://doi.org/10.1126/science.1230492"},
}

LEIT = melody(LEITMOTIF, 60)

# Zone della terraferma (coordinate del mondo, metri). Ogni beat inquadra una zona diversa dello stesso terreno.
ZONES = {
    "triassic": [-150, 0],      # piana arida: Coelophysis, di notte i primi mammiferi
    "jurassic": [0, 0],         # foresta di conifere: sauropodi, Allosaurus e Stegosaurus, Archaeopteryx
    "coast": [150, 0],          # costa: pterosauri sul mare (acqua per x > 170)
    "cretaceous": [0, 160],     # prateria fiorita: primi fiori, Triceratops, il punto luminoso nel cielo
}

SCENE = {
    "seed": 6066,
    "zones": ZONES,
    "land": {"size": 900, "segments": 220, "coast_x": 168, "coast_w": 14,
             "conifers_j": 140, "conifers_t": 28, "cycads": 90, "ferns": 260, "horsetails": 160,
             "flowers": 2600, "magnolias": 24, "dust": 3000, "fireflies": 400, "ginkgos": 0,
             "conifer_h_share": 0.0,
             # larghezza della chioma rispetto al modello: conifere più snelle, come araucarie e sequoie
             "plant_slim": {"conifer_m": 0.55, "conifer_h": 0.5, "ginkgo": 0.8},
             # suolo fotografico (data/textures.py): materiale dominante per zona; l'erba non esisteva ancora
             "ground": {"zone_tex": {"triassic": "dry", "jurassic": "litter", "coast": "wet", "cretaceous": "mud"},
                        "zone_r": 75, "tile_m": 2.4, "tile_far_m": 11.0, "normal": 0.85, "patch": 0.55,
                        "wet_h": 0.35, "slope_dry": 0.22, "tint": 0.25},
             # luce: quota di luce ambiente (più bassa = ombre più profonde) e guadagno del sole
             "light": {"ambient": 0.55, "sun_gain": 1.9}},
    # atmosfere: 0 Triassico arido · 1 notte · 2 Giurassico umido · 3 costa · 4 primavera cretacica · 5 tramonto · 6 crepuscolo
    "moods": [
        {"sky_top": "#5a7eae", "sky_hor": "#d8b892", "sun": "#fff0d4", "sun_i": 1.0, "sun_dir": [-0.6, 0.45, 0.55], "hemi_sky": "#9ab0c8", "hemi_gr": "#5a3422", "fog": "#c4a888", "fog_d": 0.0039, "ga": "#9a6440", "gb": "#c08a5c", "water": "#3a6a7a", "green": 0.12},
        {"sky_top": "#060a18", "sky_hor": "#1a2540", "sun": "#a8c0f0", "sun_i": 0.7, "sun_dir": [0.6, 0.5, 0.6], "hemi_sky": "#3a4a70", "hemi_gr": "#14141c", "fog": "#141c30", "fog_d": 0.03, "ga": "#6a5a4c", "gb": "#7a6650", "water": "#0a1420", "green": 0.2},
        {"sky_top": "#5a86b8", "sky_hor": "#c4ccb8", "sun": "#fff4dc", "sun_i": 0.95, "sun_dir": [-0.35, 0.55, -0.75], "hemi_sky": "#9ab8c8", "hemi_gr": "#2a3420", "fog": "#a8b4a0", "fog_d": 0.005, "ga": "#4e4a34", "gb": "#6a6444", "water": "#2a5a62", "green": 0.85},
        {"sky_top": "#3e78c0", "sky_hor": "#c8d8e0", "sun": "#fff6e0", "sun_i": 1.0, "sun_dir": [-0.3, 0.55, 0.75], "hemi_sky": "#a0c0d8", "hemi_gr": "#3a3a2a", "fog": "#b8c8d0", "fog_d": 0.0028, "ga": "#7a6a50", "gb": "#a08a68", "water": "#2a6a88", "green": 0.5},
        {"sky_top": "#5a8ac0", "sky_hor": "#d8d4c0", "sun": "#fff4d8", "sun_i": 1.0, "sun_dir": [0.5, 0.55, -0.6], "hemi_sky": "#a8c0d0", "hemi_gr": "#34401e", "fog": "#b8c0a8", "fog_d": 0.0039, "ga": "#4a5a2a", "gb": "#6a7a3a", "water": "#2a5a6a", "green": 1.0},
        {"sky_top": "#3a4a78", "sky_hor": "#e8a060", "sun": "#ffc078", "sun_i": 1.05, "sun_dir": [-0.75, 0.16, 0.55], "hemi_sky": "#a8a0b0", "hemi_gr": "#4a3a24", "fog": "#c89870", "fog_d": 0.0033, "ga": "#5a5a2a", "gb": "#7a6a3a", "water": "#4a4a5a", "green": 0.9},
        {"sky_top": "#141a34", "sky_hor": "#a0583a", "sun": "#ff9a5a", "sun_i": 0.45, "sun_dir": [-0.8, 0.05, 0.55], "hemi_sky": "#4a4a68", "hemi_gr": "#1a140c", "fog": "#5a3a30", "fog_d": 0.0044, "ga": "#3a3a1e", "gb": "#4a4228", "water": "#2a2a3a", "green": 0.8},
        # 7: foresta giurassica con il sole dietro la camera della caccia · 8: idem per l'Archaeopteryx
        {"sky_top": "#5a86b8", "sky_hor": "#c4ccb8", "sun": "#fff4dc", "sun_i": 0.95, "sun_dir": [0.6, 0.5, 0.6], "hemi_sky": "#9ab8c8", "hemi_gr": "#2a3420", "fog": "#a8b4a0", "fog_d": 0.005, "ga": "#4e4a34", "gb": "#6a6444", "water": "#2a5a62", "green": 0.85},
        {"sky_top": "#5a86b8", "sky_hor": "#c4ccb8", "sun": "#fff4dc", "sun_i": 0.95, "sun_dir": [-0.55, 0.5, 0.65], "hemi_sky": "#9ab8c8", "hemi_gr": "#2a3420", "fog": "#a8b4a0", "fog_d": 0.005, "ga": "#4e4a34", "gb": "#6a6444", "water": "#2a5a62", "green": 0.85},
        # 9: alba triassica in controluce (pista di impronte) · 10: costa in controluce (pterosauri) · 11: foresta in controluce (Archaeopteryx)
        {"sky_top": "#3a4a78", "sky_hor": "#f0a868", "sun": "#ffb878", "sun_i": 0.9, "sun_dir": [-0.1, 0.12, -0.99], "hemi_sky": "#8a90b0", "hemi_gr": "#4a3022", "fog": "#d8a078", "fog_d": 0.006, "ga": "#8a5a3c", "gb": "#b07a52", "water": "#4a5a6a", "green": 0.1},
        {"sky_top": "#4a74b0", "sky_hor": "#f0d0a0", "sun": "#ffe0b0", "sun_i": 1.0, "sun_dir": [0.85, 0.22, 0.3], "hemi_sky": "#9ab0c8", "hemi_gr": "#3a3a2a", "fog": "#e0c8a8", "fog_d": 0.0035, "ga": "#7a6a50", "gb": "#a08a68", "water": "#3a6a80", "green": 0.5},
        {"sky_top": "#5a86b8", "sky_hor": "#d8d0b0", "sun": "#fff0d0", "sun_i": 0.95, "sun_dir": [0.55, 0.3, -0.75], "hemi_sky": "#9ab8c8", "hemi_gr": "#2a3420", "fog": "#b8b8a0", "fog_d": 0.005, "ga": "#4e4a34", "gb": "#6a6444", "water": "#2a5a62", "green": 0.85},
    ],
    "sea": {"water_top": "#2a7a98", "water_deep": "#0a2a40", "fog_d": 0.022, "light": "#9ad0d8", "school": 260, "ammonites": 9, "motes": 3000,
            # banco: centro che vaga (m), semiassi lungo la rotta / in alto / di lato, distanza di fuga dall'ittiosauro
            "school_c": [4, 7.5, -10], "school_wander": [6, 1.2, 4], "school_axes": [3.2, 1.1, 1.8], "school_flee": 3.5,
            # ittiosauri: corsie che attraversano l'inquadratura durante la scena (da, a, quota, frazione della scena)
            "ichthy_lanes": [[[-14, 5.0, 3], [14, 5.4, 2], [0.15, 0.8]], [[16, 6.5, -4], [-16, 6.0, -5], [0.0, 1.0]],
                             [[-20, 4.0, -12], [20, 4.6, -13], [0.0, 1.0]], [[20, 8.5, -19], [-20, 8.0, -18], [0.3, 1.0]]],
            "ichthy_beat": 1.6,
            # Pliosaurus: attraversa da destra a sinistra (da, a); il morso parte a questa frazione della scena
            "plio": {"len": 10, "from": [15, 7.2, -8], "to": [-12, 8.0, -1], "bite_at": 0.45, "beat_s": 13},
            # ammoniti: poche, a mezz'acqua sotto il banco, avanzano a scatti con la conchiglia in avanti (propulsione a getto)
            "ammo_box": [[-10, 1.0, -14], [10, 4.0, 2]], "ammo_pulse": 0.45, "ammo_step": 0.6},
    "planet_colors": {"crust": "#7a6a48", "crust_b": "#a8925e", "lava_a": "#ff5a12", "lava_b": "#ffd27a",
                      "ocean": "#163c62", "shallow": "#2c7a86", "steam": "#f0f0f0", "atmo": "#8ab8ff", "atmo_late": "#7fb0ff"},
    "sun_dir": [0.8, 0.3, 0.52],
    "pangea_center": [0.95, 0.25, -0.05],
    # piano della spaccatura (normale): separa Nord America da Africa ed Europa, apre l'Atlantico centrale
    "rift_normal": [0.25, 0.1, 0.96],
    "camp_center": [0.9, 0.3, 0.2],
    "meteor_dir": [-0.35, 0.42, 0.84],
    "point_ref_height": 900,
    # pista di impronte tridattili (tipo Grallator, 10-25 cm) nel fango triassico
    "tracks": {"from": [ZONES["triassic"][0] - 1.2, 2.5], "to": [ZONES["triassic"][0] - 5, -30], "count": 34, "gauge": 0.18, "len": 0.22, "color": "#3a2c22", "reflect": 0.75},
    "mammal_eye": "#d8f0c0",
    # Argentinosaurus: lunghezza del segnaposto (m), corsia lungo x a quota z, ciclo della camminata (m per giro di clip)
    "argento": {"len": 32, "z": ZONES["cretaceous"][1] - 24, "off": [[0, 0], [-26, 7]], "scale": [1.0, 0.7], "cycle_m": 8.0},
    # branco di Stegosaurus: camminata nella radura giurassica; caccia: capobranco di spalle alla camera, coda verso la minaccia
    "herd": {"len": 7, "z": ZONES["jurassic"][1] + 30, "off": [[0, 0], [-7, 3], [-13, -2.5], [-19, 1.5]], "scale": [1.0, 0.9, 1.05, 0.6],
             "cycle_m": 2.6, "walk_clip": "Walk", "whip_clip": "TailWhip", "alert_clip": "IdleA",
             "hunt_at": [ZONES["jurassic"][0] + 8, ZONES["jurassic"][1] - 16], "hunt_yaw": -0.785},
    # pterosauri: sagome lontane contro il sole
    "pteros": {"rad0": 15, "rad_step": 6, "h0": 11, "h_step": 3},
    # corridoi senza vegetazione (x0, z0, x1, z1): passaggio degli Argentinosaurus
    "corridors": [[ZONES["cretaceous"][0] - 80, ZONES["cretaceous"][1] - 36, ZONES["cretaceous"][0] + 20, ZONES["cretaceous"][1] - 12], [ZONES["cretaceous"][0] - 30, ZONES["cretaceous"][1] - 14, ZONES["cretaceous"][0] - 16, ZONES["cretaceous"][1] + 11]],
    # nessuna pianta entro questi raggi dalle camere (x, z, r)
    "clear": [[ZONES["triassic"][0] - 4, 20, 5], [ZONES["triassic"][0] - 4, 5, 4], [ZONES["triassic"][0], 5, 4], [ZONES["triassic"][0] + 4, 5, 4], [ZONES["triassic"][0], 8, 4], [ZONES["jurassic"][0] - 1, -26, 2.5],
              [ZONES["cretaceous"][0] - 10, ZONES["cretaceous"][1] + 8, 5], [ZONES["cretaceous"][0] - 23, ZONES["cretaceous"][1] + 13, 5],
              [ZONES["cretaceous"][0], ZONES["cretaceous"][1] - 4, 3], [ZONES["cretaceous"][0] - 21, ZONES["cretaceous"][1] + 8, 6],
              [ZONES["triassic"][0] - 1, 4.5, 3], [ZONES["jurassic"][0] - 18, ZONES["jurassic"][1] + 16, 4]],
}

DEFAULTS = {
    "r_set": 0.0, "r_mood": 0.0, "r_coelo": 0.0, "r_coelo_x": -172.0, "r_mammal": 0.0,
    "r_sauro": 0.0, "r_sauro_x": -30.0, "r_hunt": 0.0, "r_hunt_p": 0.0, "r_ichthy": 0.0, "r_ichthy_p": 0.0, "r_ptero": 0.0,
    "r_archae": 0.0, "r_archae_p": 0.0, "r_flowers": 0.0, "r_trike": 0.0, "r_trike_x": -14.0, "r_meteor": 0.0,
    "r_pvis": 0.0, "r_rift": 0.0, "r_camp": 0.0, "r_dust": 0.0, "r_flies": 0.0,
    "r_plio": 0.0, "r_plio_p": 0.0, "r_tracks": 0.0, "r_coelo_z": 0.0, "r_mammal_run": 0.0, "r_stego": 0.0, "r_stego_x": -30.0,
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
def k0(**kv):
    """Valori costanti per tutto il beat."""
    return {k: [[0.0, v, "linear"]] for k, v in kv.items()}

# tutto spento: ogni beat accende solo ciò che gli serve
OFF = dict(r_coelo=0, r_mammal=0, r_sauro=0, r_hunt=0, r_ichthy=0, r_ptero=0, r_archae=0, r_flowers=0, r_trike=0,
           r_meteor=0, r_pvis=0, r_dust=0, r_flies=0, r_tracks=0, r_stego=0, r_mammal_run=0, r_plio=0)
def only(**kv):
    d = dict(OFF); d.update(kv); return k0(**d)

BLOOM_LOW = {"bloom_strength": [[0.0, 0.45, "linear"]], "bloom_threshold": [[0.0, 0.5, "linear"]], "bloom_radius": [[0.0, 0.45, "linear"]]}

TX, TZ = ZONES["triassic"]
JX, JZ = ZONES["jurassic"]
CX, CZ = ZONES["coast"]
KX, KZ = ZONES["cretaceous"]

BEATS = [
    {"id": "titolo6", "dur": 9, "date": "", "certainty": None, "caption": None,
     "title_card": {"kicker": "Capitolo 6", "title": "L'era dei giganti", "sub": "Il Mesozoico"},
     "keys": merge(cut([TX - 6, 3.2, TZ + 20], [TX + 4, 3.5, TZ - 30]), BLOOM_LOW, only(r_dust=1), k0(r_set=0, r_mood=0),
                   {"fade": [[0.0, 1, "linear"], [0.25, 0.4, "inOutSine"], [0.8, 0.4, "linear"], [1.0, 0, "inOutSine"]],
                    "title": [[0.15, 0, "linear"], [0.35, 1, "inOutSine"], [0.8, 1, "linear"], [1.0, 0, "inOutSine"]],
                    "drift": [[0.0, 0.6, "linear"]]})},

    {"id": "primi_dinosauri", "dur": 16,
     "date": "~230 milioni di anni fa: Triassico superiore", "certainty": "misurato",
     "caption": {"title": "I primi dinosauri",
                 "text": "All'alba, nel fango di una riva, restano impronte a tre dita. Le ha lasciate un animale nuovo: corre su due zampe, leggero e veloce, con le zampe dritte sotto il corpo. È uno dei primi dinosauri. Per ora sono piccoli, e niente fa pensare che domineranno il pianeta."},
     "deep": "I più antichi dinosauri certi, come Eoraptor e Herrerasaurus in Argentina, hanno circa 230 milioni di anni. Per tutto il Triassico restarono una parte minore della fauna, accanto ai parenti dei coccodrilli. Impronte a tre dita lasciate da piccoli teropodi sono comuni nei sedimenti del tardo Triassico. Le sagome in lontananza ricordano Coelophysis, un predatore leggero lungo circa 3 metri, vissuto circa 215–203 milioni di anni fa.",
     "sources": ["brusatte2010"],
     "keys": merge(cut([TX - 0.6, 0.45, TZ + 4.2], [TX - 2.0, 0.0, TZ - 1.0]), only(r_coelo=1, r_tracks=1, r_dust=1), BLOOM_LOW, k0(r_set=0, r_mood=9, fov=30, r_coelo_z=TZ - 26),
                   {"r_coelo_x": [[0.0, TX - 26, "linear"], [1.0, TX + 4, "linear"]], "drift": [[0.0, 0.15, "linear"]]},
                   cam(0.25, [TX - 0.6, 0.45, TZ + 4.2]), look(0.25, [TX - 2.0, 0.0, TZ - 1.0]),
                   cam(1.0, [TX - 1.0, 1.3, TZ + 5.0]), look(1.0, [TX - 5, 1.0, TZ - 26]), fades())},

    {"id": "mammiferi", "dur": 14,
     "date": "~205 milioni di anni fa: i primi mammiferi", "certainty": "misurato",
     "caption": {"title": "Nel buio, i nostri antenati",
                 "text": "Di notte, tra le felci, brillano due occhi. Appartengono a un animale lungo dieci centimetri: ha il pelo, il sangue caldo, e allatta i piccoli. È tra i primi mammiferi. Per i prossimi centoquaranta milioni di anni i suoi discendenti resteranno piccoli, nascosti nell'ombra dei dinosauri."},
     "deep": "I primi mammaliaformi, come Morganucodon, compaiono nel tardo Triassico e nel primo Giurassico, circa 205 milioni di anni fa. Erano piccoli insettivori, probabilmente notturni: diverse caratteristiche del nostro corpo, come l'udito fine e la scarsa visione dei colori, potrebbero risalire a questa lunga vita notturna. Questo collegamento è un'ipotesi discussa. Gli occhi che riflettono la luce sono una licenza visiva: non sappiamo se questi animali li avessero.",
     "sources": ["luo2007"],
     "keys": merge(cut([TX + 0.36, 0.1, TZ + 10.36], [TX - 0.04, 0.05, TZ + 9.98]), only(r_mammal=1, r_flies=1), k0(r_set=0, r_mood=1),
                   {"drift": [[0.0, 0.02, "linear"]], "bloom_threshold": [[0.0, 0.4, "linear"]],
                    "r_mammal_run": [[0.0, 0, "linear"], [0.72, 0, "linear"], [1.0, 1, "inQuad"]]},
                   cam(1.0, [TX + 0.28, 0.085, TZ + 10.3]), look(1.0, [TX - 0.05, 0.045, TZ + 9.96]), fades())},

    {"id": "pangea_spezza", "dur": 15,
     "date": "~201 milioni di anni fa: la Pangea si spezza", "certainty": "misurato",
     "caption": {"title": "Il continente si spezza",
                 "text": "La Pangea comincia a lacerarsi. Dalle fratture risale lava per centinaia di migliaia di anni, e un'altra estinzione colpisce il pianeta. Dove la terra si apre nasce un oceano nuovo: l'Atlantico. I dinosauri, sopravvissuti, ereditano il mondo."},
     "deep": "Circa 201 milioni di anni fa le eruzioni della Provincia Magmatica dell'Atlantico Centrale (CAMP) accompagnarono la frattura della Pangea e coincisero con l'estinzione di fine Triassico, che eliminò molti concorrenti dei dinosauri. L'Atlantico centrale si aprì nel Giurassico inferiore. La forma dei continenti mostrata è simbolica.",
     "sources": ["blackburn2013"],
     "keys": merge(cut([210, 70, 230], [0, 0, 0]), BLOOM_LOW, only(r_pvis=1), k0(r_set=2),
                   {"r_rift": [[0.15, 0, "linear"], [0.95, 1, "inOutSine"]], "r_camp": [[0.1, 0, "linear"], [0.4, 1, "inOutSine"], [0.85, 0, "inOutSine"]],
                    "bloom_threshold": [[0.0, 0.8, "linear"]], "drift": [[0.0, 3.0, "linear"]]},
                   cam(1.0, [140, 80, 270]), fades())},

    {"id": "giurassico", "dur": 16,
     "date": "~150 milioni di anni fa: Giurassico superiore", "certainty": "misurato",
     "caption": {"title": "Il Giurassico",
                 "text": "Le foreste di conifere coprono le terre emerse. Tra i tronchi avanza un gruppo di Stegosaurus: fino a nove metri di lunghezza, grandi placche ossee sul dorso e un cervello sorprendentemente piccolo. Nella stessa pianura vivono sauropodi giganteschi e grandi predatori."},
     "deep": "Stegosaurus visse nel Giurassico superiore, circa 155–150 milioni di anni fa, nella Formazione Morrison degli Stati Uniti occidentali, insieme a sauropodi come Brontosaurus e Diplodocus e al predatore Allosaurus. La funzione delle placche dorsali, esibizione, riconoscimento o termoregolazione, è ancora discussa. Non sappiamo se gli Stegosaurus vivessero in gruppo: la scena è un'ipotesi.",
     "sources": ["carpenter2005"],
     "keys": merge(cut([JX - 22, 1.5, JZ + 16], [JX - 26, 2.0, JZ + 30]), only(r_stego=1), k0(r_set=0, r_mood=2),
                   {"r_stego_x": [[0.0, JX - 40, "linear"], [1.0, JX - 14, "linear"]], "drift": [[0.0, 0.3, "linear"]]},
                   cam(1.0, [JX - 15, 1.4, JZ + 17]), look(1.0, [JX - 19, 1.8, JZ + 30]), fades())},

    {"id": "predatore", "dur": 14,
     "date": "~150 milioni di anni fa: Formazione Morrison", "certainty": "misurato",
     "caption": {"title": "La difesa",
                 "text": "Allosaurus, il grande predatore del Giurassico, cacciava anche gli Stegosaurus. Ma la preda sapeva difendersi: la coda porta quattro spuntoni lunghi quasi un metro. Una vertebra di Allosaurus trafitta da uno di questi spuntoni dimostra che i colpi andavano a segno."},
     "deep": "Carpenter e colleghi (2005) hanno descritto una vertebra della coda di Allosaurus con un foro della forma e delle dimensioni di uno spuntone caudale di Stegosaurus, e una placca di Stegosaurus con un morso compatibile con le mascelle di Allosaurus. Gli scontri tra i due avvenivano davvero. Il predatore qui resta fuori campo.",
     "sources": ["carpenter2005"],
     "keys": merge(cut([JX + 20, 2.0, JZ - 4], [JX + 8, 1.8, JZ - 16]), only(r_hunt=1, r_dust=1), k0(r_set=0, r_mood=7),
                   {"drift": [[0.0, 0.3, "linear"]], "shake": [[0.0, 0, "linear"], [0.45, 0, "linear"], [0.5, 0.25, "linear"], [0.6, 0, "linear"]]},
                   cam(1.0, [JX + 17, 1.6, JZ - 7]), look(1.0, [JX + 8, 1.6, JZ - 16]), fades())},

    {"id": "mari", "dur": 15,
     "date": "Giurassico: i rettili marini", "certainty": "misurato",
     "caption": {"title": "Rettili tornati al mare",
                 "text": "Nei mari del Giurassico nuotano rettili con la forma di un delfino. Gli ittiosauri respirano aria e partoriscono i piccoli vivi, in acqua. I loro antenati camminavano sulla terraferma: sono tornati al mare, come faranno molto più tardi le balene."},
     "deep": "Gli ittiosauri comparvero all'inizio del Triassico e raggiunsero nel Giurassico una forma idrodinamica sorprendentemente simile a quella di delfini e tonni, un classico esempio di evoluzione convergente. Fossili di femmine con embrioni dimostrano che partorivano piccoli vivi. Intorno a loro nuotavano le ammoniti, molluschi con la conchiglia a spirale.",
     "sources": ["motani2005"],
     "keys": merge(cut([0, 4, 14], [0, 5, -4]), only(r_ichthy=1), k0(r_set=1),
                   {"drift": [[0.0, 1.0, "linear"]], "r_ichthy_p": [[0.0, 0, "linear"], [1.0, 1, "linear"]]},
                   cam(1.0, [-6, 5, 9]), look(1.0, [0, 5.5, -6]), fades())},

    {"id": "pliosauro", "dur": 13,
     "date": "~150 milioni di anni fa: Giurassico superiore", "certainty": "misurato",
     "caption": {"title": "Il predatore dei mari",
                 "text": "Dal blu emerge una sagoma enorme. Pliosaurus ha un cranio lungo quanto un uomo è alto, denti robusti e quattro grandi pinne. È al vertice della catena alimentare: caccia pesci e altri rettili marini."},
     "deep": "I pliosauridi furono i grandi predatori marini dal Giurassico medio all'inizio del Cretaceo superiore. Il cranio di Pliosaurus kevani, trovato nel Dorset, è lungo circa 2 metri; la lunghezza del corpo è stimata, perché gli scheletri completi sono rari. L'attacco mostrato è una ricostruzione. Il modello 3D è di Animal Animator, che dichiara di usare strumenti assistiti da intelligenza artificiale.",
     "sources": ["benson2013"],
     "keys": merge(cut([-2, 4.5, 13], [0, 5.5, -4]), only(r_plio=1), k0(r_set=1),
                   {"drift": [[0.0, 0.5, "linear"]], "r_plio_p": [[0.0, 0, "linear"], [1.0, 1, "linear"]]},
                   cam(1.0, [-6, 5, 10]), look(1.0, [-4, 5.5, -4]), fades())},

    {"id": "cielo", "dur": 10,
     "date": "Cretaceo: pterosauri", "certainty": "misurato",
     "caption": {"title": "I padroni del cielo",
                 "text": "Sopra la costa planano gli pterosauri. Non sono dinosauri: sono loro cugini, i primi vertebrati a conquistare il volo. L'ala è una membrana di pelle tesa da un solo dito, lunghissimo. Pteranodon supera i sei metri di apertura alare."},
     "deep": "Gli pterosauri comparvero nel tardo Triassico e furono i primi vertebrati capaci di volo attivo, molto prima degli uccelli e dei pipistrelli. L'ala era sostenuta dal quarto dito, enormemente allungato. Pteranodon visse nel Cretaceo superiore, circa 86–84 milioni di anni fa, e si nutriva di pesci sul mare interno che allora divideva il Nord America.",
     "sources": ["witton2013"],
     "keys": merge(cut([CX - 6, 4.5, CZ - 12], [CX + 12, 6, CZ + 2]), only(r_ptero=1), BLOOM_LOW, k0(r_set=0, r_mood=3),
                   {"drift": [[0.0, 0.8, "linear"]]},
                   cam(1.0, [CX - 2, 5, CZ - 13]), look(1.0, [CX + 16, 7, CZ + 2]), fades())},

    {"id": "piume", "dur": 14,
     "date": "~150 milioni di anni fa: Archaeopteryx", "certainty": "misurato",
     "caption": {"title": "Dinosauri con le piume",
                 "text": "Ha denti, artigli sulle ali e una lunga coda ossea, come un piccolo dinosauro. Ma è coperto di piume, e le sue ali sono già ali vere. Archaeopteryx ci mostra che gli uccelli non sono parenti dei dinosauri: sono dinosauri."},
     "deep": "Archaeopteryx, dai calcari di Solnhofen in Germania (circa 150 milioni di anni fa), unisce caratteri di dinosauro teropode e di uccello. Dagli anni Novanta, in Cina, sono stati scoperti molti dinosauri piumati non volatori: le piume comparvero prima del volo. Che Archaeopteryx sapesse volare battendo le ali o solo planare è ancora discusso.",
     "sources": ["foth2014"],
     "keys": merge(cut([JX - 0.5, 1.5, JZ - 27.1], [JX + 0.8, 1.5, JZ - 29.2]), only(r_archae=1), k0(r_set=0, r_mood=8, fov=24),
                   {"r_archae_p": [[0.0, 0, "linear"], [1.0, 0.6, "linear"]], "drift": [[0.0, 0.15, "linear"]]},
                   cam(1.0, [JX - 0.1, 1.5, JZ - 27.6]), look(1.0, [JX + 0.9, 1.5, JZ - 29.4]), fades())},

    {"id": "fiori", "dur": 14,
     "date": "~125 milioni di anni fa: le prime piante con fiori", "certainty": "misurato",
     "caption": {"title": "Il mondo si colora",
                 "text": "Per trecento milioni di anni le piante sono state verdi e marroni. Ora compare qualcosa di nuovo: il fiore. Attira gli insetti, che trasportano il polline da una pianta all'altra. In pochi milioni di anni i fiori conquistano la Terra."},
     "deep": "Le piante con fiori (angiosperme) compaiono con certezza nei fossili del Cretaceo inferiore, circa 130–125 milioni di anni fa, come Archaefructus in Cina. Alla fine del Cretaceo erano già la vegetazione dominante in molte regioni. L'origine esatta, forse più antica, è uno dei grandi problemi aperti della botanica: Darwin la chiamava un 'abominevole mistero'.",
     "sources": ["sun2002"],
     "keys": merge(cut([KX - 1.5, 0.55, KZ - 4.5], [KX + 2, 0.2, KZ + 1]), only(r_flowers=1), k0(r_set=0, r_mood=4, fov=50),
                   {"r_flowers": [[0.0, 0.0, "linear"], [0.6, 1.0, "inOutSine"]], "drift": [[0.0, 0.1, "linear"]]},
                   cam(1.0, [KX - 0.5, 1.3, KZ - 4]), look(1.0, [KX + 3, 0.5, KZ + 5]), fades())},

    {"id": "giganti", "dur": 14,
     "date": "~95 milioni di anni fa: Cretaceo, Patagonia", "certainty": "stima",
     "caption": {"title": "I giganti",
                 "text": "Nel Cretaceo i sauropodi raggiungono dimensioni mai viste. In Patagonia vive Argentinosaurus: forse trentacinque metri dalla testa alla coda, più pesante di dieci elefanti. È probabilmente l'animale più grande che abbia mai camminato sulla Terra."},
     "deep": "Argentinosaurus, della Formazione Huincul in Argentina (circa 95 milioni di anni fa), è noto solo da poche vertebre, costole e un osso della zampa. Lunghezza e peso sono estrapolati da questi resti e le stime variano molto: decine di tonnellate, forse oltre settanta. Sellers e colleghi (2013) ne hanno simulato al computer la camminata. Il modello 3D è una ricostruzione generica di titanosauro.",
     "sources": ["sellers2013"],
     "keys": merge(cut([KX - 22, 1.6, KZ + 9], [KX - 30, 7, KZ - 24]), only(r_sauro=1), k0(r_set=0, r_mood=3),
                   {"r_sauro_x": [[0.0, KX - 44, "linear"], [1.0, KX - 14, "linear"]], "drift": [[0.0, 0.4, "linear"]]},
                   cam(1.0, [KX - 19, 1.5, KZ + 7]), look(1.0, [KX - 20, 9, KZ - 24]), fades())},

    {"id": "cretaceo", "dur": 14,
     "date": "~68 milioni di anni fa: Cretaceo superiore", "certainty": "misurato",
     "caption": {"title": "L'ultimo tramonto",
                 "text": "Un branco di Triceratops attraversa la pianura al tramonto. Tre corna, un collare osseo, otto metri e sei tonnellate. I dinosauri esistono da oltre centosessanta milioni di anni. Sembra un mondo destinato a durare per sempre."},
     "deep": "Triceratops visse negli ultimi milioni di anni del Cretaceo, circa 68–66 milioni di anni fa, nel Nord America occidentale, insieme a Tyrannosaurus. È uno degli ultimi dinosauri non aviani prima dell'estinzione. I dinosauri, comparsi circa 230 milioni di anni fa, hanno dominato gli ambienti terrestri per circa 135–165 milioni di anni, a seconda di quando si considera iniziato il loro predominio.",
     "sources": ["brusatte2010"],
     "keys": merge(cut([KX - 26, 1.8, KZ + 12], [KX - 6, 2.0, KZ + 26]), only(r_trike=1, r_flowers=1), k0(r_set=0, r_mood=5),
                   {"r_trike_x": [[0.0, KX - 18, "linear"], [1.0, KX + 4, "linear"]], "drift": [[0.0, 0.4, "linear"]]},
                   cam(1.0, [KX - 20, 1.6, KZ + 14]), look(1.0, [KX + 2, 2.2, KZ + 26]), fades())},

    {"id": "fine6", "dur": 12,
     "date": "66 milioni di anni fa", "certainty": "misurato",
     "caption": {"title": "Una nuova stella",
                 "text": "Nel cielo del crepuscolo compare un punto di luce. Ogni notte è un po' più luminoso. Nessun animale sulla Terra può sapere che cosa sia."},
     "deep": "L'impatto di Chicxulub è datato a 66,04 milioni di anni fa, con un'incertezza di poche decine di migliaia di anni. L'asteroide, largo circa 10 km, sarebbe stato visibile in cielo solo nelle ultime ore o giorni prima dell'impatto: la sequenza di notti mostrata qui è una licenza narrativa.",
     "sources": ["renne2013"],
     "keys": merge(cut([KX - 10, 1.4, KZ + 8], [KX - 6, 3.5, KZ + 30]), only(r_trike=1, r_flowers=1), k0(r_set=0),
                   {"r_mood": [[0.0, 5, "linear"], [0.6, 6, "inOutSine"]], "r_trike_x": [[0.0, KX + 4, "linear"], [1.0, KX + 9, "linear"]],
                    "r_meteor": [[0.1, 0, "linear"], [0.95, 1, "inQuad"]], "drift": [[0.0, 0.2, "linear"]], "bloom_threshold": [[0.0, 0.3, "linear"]]},
                   cam(1.0, [KX - 10, 1.0, KZ + 8]), look(1.0, [KX - 14, 14, KZ + 30]),
                   {"fade": [[0.0, 1, "linear"], [0.1, 0, "inOutSine"], [0.88, 0, "linear"], [1.0, 1, "inSine"]]})},
]

AUDIO = [
    {"type": "drone", "at": ["titolo6", 0.0], "dur": 25, "gain": 0.11, "attack": 5, "release": 4,
     "freqs": chord("D2", "A2", "D3"), "detune": 4, "wave": "sine", "cutoff": [300, 700]},
    {"type": "noise_swell", "at": ["titolo6", 0.0], "dur": 25, "gain": 0.05, "attack": 5, "release": 5, "cutoff": [900, 1400]},
    {"type": "pad", "at": ["primi_dinosauri", 0.0], "dur": 16, "gain": 0.09, "attack": 4, "release": 4,
     "freqs": chord("D3", "A3", "E4", "G4"), "cutoff": 2200},
    {"type": "pulse", "at": ["primi_dinosauri", 3.0], "dur": 11, "gain": 0.06, "freq": chord("D2")[0], "bpm": [84, 96]},
    {"type": "drone", "at": ["pliosauro", 0.0], "dur": 13, "gain": 0.12, "attack": 3, "release": 4,
     "freqs": chord("D1", "A1", "D#2"), "detune": 8, "wave": "sine", "cutoff": [220, 420]},
    {"type": "sparkle", "at": ["mammiferi", 1.0], "dur": 12, "gain": 0.03, "density": 2, "scale": chord("A5", "D6", "E6", "A6")},
    {"type": "pad", "at": ["mammiferi", 0.0], "dur": 14, "gain": 0.07, "attack": 4, "release": 4,
     "freqs": chord("D3", "F3", "A3", "D4"), "cutoff": 1400},
    {"type": "drone", "at": ["pangea_spezza", 0.0], "dur": 15, "gain": 0.12, "attack": 3, "release": 4,
     "freqs": chord("D1", "A1", "D2"), "detune": 10, "wave": "sawtooth", "cutoff": [250, 500]},
    {"type": "boom", "at": ["pangea_spezza", 4.0], "dur": 6, "gain": 0.3, "f0": 50, "f1": 22},
    {"type": "pad", "at": ["giganti", 0.0], "dur": 14, "gain": 0.11, "attack": 5, "release": 5,
     "freqs": chord("D2", "A2", "D3", "F#3", "A3"), "cutoff": 1800},
    {"type": "boom", "at": ["giganti", 3.0], "dur": 3, "gain": 0.12, "f0": 40, "f1": 28},
    {"type": "boom", "at": ["giganti", 6.5], "dur": 3, "gain": 0.12, "f0": 40, "f1": 28},
    {"type": "boom", "at": ["giganti", 10.0], "dur": 3, "gain": 0.12, "f0": 40, "f1": 28},
    {"type": "pad", "at": ["giurassico", 0.0], "dur": 16, "gain": 0.1, "attack": 5, "release": 5,
     "freqs": chord("D2", "A2", "D3", "F#3", "A3"), "cutoff": 1600},
    {"type": "pulse", "at": ["predatore", 2.0], "dur": 11, "gain": 0.09, "freq": chord("D2")[0], "bpm": [60, 100]},
    {"type": "drone", "at": ["predatore", 0.0], "dur": 14, "gain": 0.09, "attack": 3, "release": 3,
     "freqs": chord("D2", "G#2", "D3"), "detune": 8, "wave": "sawtooth", "cutoff": [400, 900]},
    {"type": "pad", "at": ["mari", 0.0], "dur": 15, "gain": 0.1, "attack": 4, "release": 5,
     "freqs": chord("D3", "A3", "E4", "A4"), "cutoff": 2000},
    {"type": "noise_swell", "at": ["mari", 0.0], "dur": 15, "gain": 0.05, "attack": 4, "release": 4, "cutoff": [500, 800]},
    {"type": "noise_swell", "at": ["cielo", 0.0], "dur": 10, "gain": 0.07, "attack": 3, "release": 3, "cutoff": [1600, 2400]},
    {"type": "pad", "at": ["cielo", 0.0], "dur": 10, "gain": 0.1, "attack": 4, "release": 4,
     "freqs": chord("D3", "A3", "D4", "E4", "A4"), "cutoff": 2800},
    {"type": "melody", "at": ["piume", 1.5], "gain": 0.13, "notes": LEIT, "cutoff": 2600},
    {"type": "pad", "at": ["piume", 0.0], "dur": 14, "gain": 0.08, "attack": 4, "release": 4,
     "freqs": chord("D3", "A3", "D4", "F4"), "cutoff": 2400},
    {"type": "sparkle", "at": ["fiori", 1.0], "dur": 13, "gain": 0.045, "density": 5, "scale": chord("D5", "E5", "F#5", "A5", "B5", "D6")},
    {"type": "pad", "at": ["fiori", 0.0], "dur": 14, "gain": 0.09, "attack": 4, "release": 4,
     "freqs": chord("D3", "F#3", "A3", "D4", "E4"), "cutoff": 2800},
    {"type": "pad", "at": ["cretaceo", 0.0], "dur": 14, "gain": 0.11, "attack": 5, "release": 5,
     "freqs": chord("D2", "A2", "D3", "E3", "A3"), "cutoff": 1700},
    {"type": "drone", "at": ["fine6", 0.0], "dur": 14, "gain": 0.1, "attack": 4, "release": 5,
     "freqs": chord("D2", "A2", "D#3"), "detune": 9, "wave": "sine", "cutoff": [400, 250]},
    {"type": "melody", "at": ["fine6", 3.0], "gain": 0.08, "notes": LEIT[:3], "cutoff": 1400},
]

for _c in AUDIO:
    if _c["type"] == "melody":
        _c["dur"] = round(max(n[1] + n[2] for n in _c["notes"]) + 3.0, 2)
