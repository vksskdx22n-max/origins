"""ORIGINS — Capitolo 8: Il tempo dei mammiferi (Cenozoico). Dati di regia."""
import copy
from common import chord, hz
import ch6_meso as m6
from ch6_meso import cam, look, merge, cut, fades, k0, ZONES, BLOOM_LOW

SOURCES = {
    "lyson2019": {
        "label": "Lyson et al. (2019), Exceptional continental record of biotic recovery after the Cretaceous-Paleogene mass extinction, Science 366, 977",
        "url": "https://doi.org/10.1126/science.aay2268"},
    "vajda2001": {
        "label": "Vajda, Raine, Hollis (2001), Indication of global deforestation at the Cretaceous-Tertiary boundary by New Zealand fern spike, Science 294, 1700",
        "url": "https://doi.org/10.1126/science.1064706"},
    "vartanyan1993": {
        "label": "Vartanyan, Garutt, Sher (1993), Holocene dwarf mammoths from Wrangel Island in the Siberian Arctic, Nature 362, 337",
        "url": "https://doi.org/10.1038/362337a0"},
    "mcinerney2011": {
        "label": "McInerney e Wing (2011), The Paleocene-Eocene Thermal Maximum, Annu. Rev. Earth Planet. Sci. 39, 489",
        "url": "https://doi.org/10.1146/annurev-earth-040610-133431"},
    "smith2006": {
        "label": "Smith, Rose, Gingerich (2006), Rapid Asia-Europe-North America geographic dispersal of earliest Eocene primate Teilhardina, PNAS 103, 11223",
        "url": "https://doi.org/10.1073/pnas.0511296103"},
    "gingerich1990": {
        "label": "Gingerich, Smith, Simons (1990), Hind limbs of Eocene Basilosaurus: evidence of feet in whales, Science 249, 154",
        "url": "https://doi.org/10.1126/science.249.4965.154"},
    "deng2021": {
        "label": "Deng et al. (2021), An Oligocene giant rhino provides insights into Paraceratherium evolution, Communications Biology 4, 639",
        "url": "https://doi.org/10.1038/s42003-021-02170-6"},
    "cohen2013": {
        "label": "Cohen et al. (2013, agg.), The ICS International Chronostratigraphic Chart",
        "url": "https://stratigraphy.org/chart"},
    "daver2022": {
        "label": "Daver et al. (2022), Postcranial evidence of late Miocene hominin bipedalism in Chad, Nature 609, 94",
        "url": "https://doi.org/10.1038/s41586-022-04901-z"},
}

# il terreno è quello del capitolo 6: le quattro zone cambiano paesaggio
RX, RZ = ZONES["cretaceous"]   # rinascita: felci
FX, FZ = ZONES["jurassic"]     # foresta calda
SX, SZ = ZONES["triassic"]     # spazi aperti: giganti, poi savana
IX, IZ = ZONES["coast"]        # steppa glaciale (terraferma a ovest della costa)
IX -= 70

SCENE = copy.deepcopy(m6.SCENE)
SCENE["zones"]["ice"] = [IX, IZ]  # quinta zona piana per la steppa
L = SCENE["land"]
L.update(conifers_j=190, conifers_t=8, cycads=0, ferns=520, horsetails=0, flowers=300, magnolias=60, fireflies=0, ginkgos=26)
L["ground"]["zone_tex"] = {"triassic": "dry", "jurassic": "litter", "coast": "dry", "cretaceous": "mud"}
SCENE["moods"] += [
    # 12 alba grigia dopo l'impatto · 13 serra umida · 14 giorno fresco · 15 gelo · 16 tramonto in Africa
    {"sky_top": "#50607a", "sky_hor": "#c0ac90", "sun": "#ffe6c4", "sun_i": 1.25, "sun_dir": [0.4, 0.5, 0.6], "hemi_sky": "#c0c4d0", "hemi_gr": "#4a4030", "fog": "#a8a090", "fog_d": 0.008, "ga": "#4a4428", "gb": "#6a6238", "water": "#304a50", "green": 0.4},
    {"sky_top": "#5a90a8", "sky_hor": "#d8dcb8", "sun": "#fff0c8", "sun_i": 0.95, "sun_dir": [0.5, 0.55, 0.55], "hemi_sky": "#b0ccc0", "hemi_gr": "#2a3a1c", "fog": "#b0c0a0", "fog_d": 0.011, "ga": "#3a4a24", "gb": "#586a30", "water": "#2a5048", "green": 0.9},
    {"sky_top": "#4a7ab8", "sky_hor": "#d8ccb0", "sun": "#fff0d4", "sun_i": 1.05, "sun_dir": [-0.5, 0.45, 0.6], "hemi_sky": "#a8bcd0", "hemi_gr": "#5a4428", "fog": "#d0c0a0", "fog_d": 0.0035, "ga": "#8a7440", "gb": "#b09a5c", "water": "#2a5a6a", "green": 0.3},
    {"sky_top": "#5878a8", "sky_hor": "#d0dce8", "sun": "#ffe2bc", "sun_i": 1.35, "sun_dir": [0.45, 0.3, 0.84], "hemi_sky": "#c0d4ec", "hemi_gr": "#70706a", "fog": "#c8d4e0", "fog_d": 0.0055, "ga": "#8a8468", "gb": "#c8c8c0", "water": "#405868", "green": 0.1},
    {"sky_top": "#2a2c58", "sky_hor": "#ff9440", "sun": "#ffa050", "sun_i": 0.8, "sun_dir": [0.0, 0.07, -0.99], "hemi_sky": "#705060", "hemi_gr": "#201008", "fog": "#c06830", "fog_d": 0.0045, "ga": "#6a4a20", "gb": "#8a6a2c", "water": "#503028", "green": 0.2},
]
SCENE["corridors"] = [[SX - 40, SZ - 34, SX + 30, SZ - 8], [IX - 45, IZ - 40, IX + 45, IZ + 12]]
SCENE["clear"] = [[RX, RZ + 8, 5], [FX, FZ + 6, 5], [SX, SZ + 6, 8], [IX, IZ + 14, 8]]
SCENE.update({
    "grass": {"at": [[SX, SZ, 34000], [IX, IZ, 30000]], "radius": 60, "height": 0.34},
    "steppe_tint": {"grass": "#a89858", "frost": "#c8ccb8"},
    "para": {"len": 8, "at": [SX, SZ - 20], "off": [[0, 0], [-11, -6], [12, -10]], "scale": [1.0, 0.92, 0.6], "speed": 1.3, "cycle_m": 3.6},
    "mammoth": {"len": 6, "at": [IX, IZ - 8], "off": [[0, 0], [-9, -7], [8, -9], [-15, 1]], "scale": [1.0, 0.9, 0.95, 0.55], "speed": 0.9, "cycle_m": 2.8},
    "basilo": {"len": 16, "from": [20, 7.0, -13], "to": [-16, 7.6, -5]},
    "hominin": {"at": [SX + 0.35, SZ - 4], "height": 1.15},
    "snow": 5000,
    # mammut ricavato dall'elefante: riquadro del modello originale (m), colori, numero di ciuffi
    "mammoth_fur": {"box": [[-0.94, -0.004, -1.612], [0.937, 3.377, 4.345]], "skin": [0.62, 0.36, 0.22], "ivory": [1.25, 1.12, 0.9],
                    "fur": ["#6a3818", "#85481f", "#9c5a2a", "#4e2a14"], "strands": 36000},
    "fern_ring": {"at": [RX - 0.2, RZ + 7], "count": 90, "r0": 0.5, "r1": 6.0},
})

DEFAULTS = {"z_mam": 0.0, "z_mam_x": 0.0, "z_para": 0.0, "z_para_x": 0.0, "z_mammoth": 0.0, "z_mammoth_x": 0.0,
            "z_basilo": 0.0, "z_basilo_p": 0.0, "z_snow": 0.0, "z_grass": 0.0, "z_hom": 0.0, "z_stand": 0.0, "z_frost": 0.0}

def only(**kv):
    d = dict(m6.OFF)
    d.update({k: 0 for k in ("z_mam", "z_para", "z_mammoth", "z_basilo", "z_snow", "z_grass", "z_hom", "z_frost")})
    d.update(kv)
    return k0(**d)

def ramp(a, b, va, vb, ease="linear"):
    return [[a, va, "linear"], [b, vb, ease]]

BEATS = [
    {"id": "titolo8", "dur": 8, "date": "", "certainty": None, "caption": None,
     "title_card": {"kicker": "Capitolo 8", "title": "Il tempo dei mammiferi", "sub": "Il Cenozoico"},
     "keys": merge(cut([RX - 4, 1.6, RZ + 14], [RX + 2, 1.4, RZ - 12]), BLOOM_LOW, only(), k0(r_set=0, r_mood=12, fov=46),
                   {"fade": [[0.0, 1, "linear"], [0.25, 0.4, "inOutSine"], [0.8, 0.4, "linear"], [1.0, 0, "inOutSine"]],
                    "title": [[0.1, 0, "linear"], [0.3, 1, "inOutSine"], [0.8, 1, "linear"], [1.0, 0, "inOutSine"]],
                    "drift": [[0.0, 0.3, "linear"]]})},

    {"id": "rinascita", "dur": 14,
     "date": "Da 66 a circa 65 milioni di anni fa", "certainty": "misurato",
     "caption": {"title": "La rinascita",
                 "text": "Tra la cenere tornano per prime le felci. I mammiferi sopravvissuti sono piccoli, ma crescono in fretta: in meno di un milione di anni compaiono specie molto più grandi."},
     "deep": "A Corral Bluffs, in Colorado, una successione di rocce documenta il primo milione di anni dopo l'estinzione. Entro circa 100.000 anni la varietà dei mammiferi raddoppiò e la loro taglia massima tornò vicina a quella precedente; poi continuò a crescere. La scena è una ricostruzione.",
     "sources": ["vajda2001", "lyson2019"],
     "keys": merge(cut([RX + 1.2, 0.65, RZ + 9.6], [RX - 0.2, -0.22, RZ + 7]), BLOOM_LOW, only(z_mam=1), k0(r_set=0, r_mood=12, fov=38),
                   {"z_mam_x": ramp(0.0, 1.0, -0.7, 0.5), "drift": [[0.0, 0.05, "linear"]]},
                   cam(1.0, [RX + 0.6, 0.55, RZ + 9.0]), fades())},

    {"id": "serra", "dur": 14,
     "date": "~56 milioni di anni fa", "certainty": "misurato",
     "caption": {"title": "Un pianeta serra",
                 "text": "In poche migliaia di anni la Terra si scalda di 5-8 gradi. Le foreste arrivano fin quasi ai poli. Tra i rami compaiono i primi primati, piccoli come topi: è il nostro ramo di famiglia."},
     "deep": "Il massimo termico tra Paleocene ed Eocene durò circa 200.000 anni, con un aumento della temperatura globale di 5-8 °C dovuto a una grande immissione di carbonio. In quell'intervallo i primi primati di aspetto moderno, come Teilhardina, compaiono in Asia, Europa e Nord America.",
     "sources": ["mcinerney2011", "smith2006"],
     "keys": merge(cut([FX - 5, 1.6, FZ + 12], [FX + 3, 4.0, FZ - 8]), BLOOM_LOW, only(r_dust=1), k0(r_set=0, r_mood=13, fov=46),
                   {"drift": [[0.0, 0.2, "linear"]]}, cam(1.0, [FX - 1, 1.4, FZ + 7]), look(1.0, [FX + 1, 6.5, FZ - 10]), fades())},

    {"id": "balene", "dur": 16,
     "date": "Da 50 a 40 milioni di anni fa", "certainty": "misurato",
     "caption": {"title": "Ritorno al mare",
                 "text": "Alcuni mammiferi fanno il cammino inverso. In circa dieci milioni di anni i loro discendenti diventano balene. Il Basilosaurus, lungo più di quindici metri, ha ancora due minuscole zampe posteriori."},
     "deep": "I cetacei discendono da mammiferi terrestri di circa 50 milioni di anni fa, come Pakicetus. Basilosaurus, vissuto circa 40-34 milioni di anni fa, era completamente acquatico ma conservava arti posteriori ridotti, con dita, inutili per camminare.",
     "sources": ["gingerich1990"],
     "keys": merge(cut([0, 6.2, 9], [1, 7.2, -10]), only(z_basilo=1), k0(r_set=1, fov=50),
                   {"z_basilo_p": ramp(0.0, 1.0, 0.0, 1.0), "drift": [[0.0, 0.2, "linear"]]}, cam(1.0, [-2, 6.8, 8]), fades())},

    {"id": "giganti_nuovi", "dur": 14,
     "date": "Da 34 a 23 milioni di anni fa: Asia", "certainty": "misurato",
     "caption": {"title": "Nuovi giganti",
                 "text": "Il clima si fa più fresco e secco, le foreste si diradano. In Asia vive il Paraceratherium, un parente senza corno dei rinoceronti: uno dei più grandi mammiferi terrestri di sempre."},
     "deep": "Paraceratherium visse in Asia durante l'Oligocene. Per la specie P. linxiaense, di 26,5 milioni di anni fa, gli autori stimano un peso di circa 24 tonnellate; altre stime sul gruppo sono più basse.",
     "sources": ["deng2021"],
     "keys": merge(cut([SX - 4, 2.0, SZ + 2], [SX - 3, 0.6, SZ - 20]), BLOOM_LOW, only(z_para=1, z_grass=0.35, r_dust=1), k0(r_set=0, r_mood=14, fov=44),
                   {"z_para_x": ramp(0.0, 1.0, -9.0, 8.0), "drift": [[0.0, 0.2, "linear"]]},
                   cam(1.0, [SX + 2, 1.8, SZ]), look(1.0, [SX + 4, 0.6, SZ - 20]), fades())},

    {"id": "ghiacci", "dur": 16,
     "date": "Da 2,6 milioni a 12.000 anni fa: Eurasia e Nord America", "certainty": "misurato",
     "caption": {"title": "Le ere glaciali",
                 "text": "I ghiacci avanzano e si ritirano molte volte. Davanti alle calotte si stende una steppa fredda e immensa, percorsa da branchi. Nell'ultima parte di quest'epoca vi domina il mammut lanoso, coperto di pelo, con lunghe zanne curve."},
     "deep": "Il Pleistocene va da 2,58 milioni a 11.700 anni fa. Il mammut lanoso compare solo nella sua parte finale, alcune centinaia di migliaia di anni fa; le ultime popolazioni sopravvissero sull'isola di Wrangel fino a circa 4.000 anni fa.",
     "sources": ["cohen2013", "vartanyan1993"],
     "keys": merge(cut([IX - 5, 1.8, IZ + 14], [IX - 2, 0.5, IZ - 8]), BLOOM_LOW, only(z_mammoth=1, z_grass=1, z_snow=1, z_frost=1), k0(r_set=0, r_mood=15, fov=44),
                   {"z_mammoth_x": ramp(0.0, 1.0, -7.0, 6.0), "drift": [[0.0, 0.2, "linear"]]},
                   cam(1.0, [IX + 3, 1.6, IZ + 9]), look(1.0, [IX + 2, 0.5, IZ - 8]), fades())},

    {"id": "in_piedi", "dur": 16,
     "date": "Torniamo indietro: ~7 milioni di anni fa, Africa", "certainty": "ipotesi",
     "caption": {"title": "In piedi",
                 "text": "Intanto, molto prima dei mammut, in Africa era successo qualcosa. Un primate, forse, aveva cominciato a camminare su due zampe. Da quei passi comincia la nostra storia."},
     "deep": "Sahelanthropus tchadensis, scoperto in Ciad, ha circa 7 milioni di anni. Secondo Daver e colleghi (2022) il femore indica un bipedismo abituale, insieme a una vita ancora legata agli alberi. Altri studiosi ritengono le prove insufficienti: la questione è aperta. La sagoma è simbolica.",
     "sources": ["daver2022"],
     "keys": merge(cut([SX + 0.2, 0.8, SZ + 1.6], [SX + 0.3, 0.12, SZ - 4]), only(z_hom=1, z_grass=1), k0(r_set=0, r_mood=16, fov=36, bloom_strength=0.55, bloom_threshold=0.7),
                   {"z_stand": ramp(0.2, 0.65, 0.0, 1.0, "inOutSine"), "drift": [[0.0, 0.08, "linear"]]},
                   cam(1.0, [SX + 0.3, 0.7, SZ + 0.6]), fades(0.1, 0.9))},
]

AUDIO = [
    {"type": "drone", "at": ["titolo8", 0.0], "dur": 24, "gain": 0.11, "attack": 5, "release": 5,
     "freqs": chord("D2", "A2", "E3"), "detune": 6, "wave": "sine", "cutoff": [220, 700]},
    {"type": "pad", "at": ["rinascita", 1.0], "dur": 24, "gain": 0.09, "attack": 5, "release": 5,
     "freqs": chord("D3", "A3", "F#4", "A4"), "cutoff": 2400},
    {"type": "sparkle", "at": ["serra", 1.0], "dur": 12, "gain": 0.04, "density": 3,
     "scale": chord("D5", "E5", "F#5", "A5", "B5", "D6")},
    {"type": "drone", "at": ["balene", 0.0], "dur": 17, "gain": 0.13, "attack": 4, "release": 4,
     "freqs": chord("D2", "A2", "C3"), "detune": 9, "wave": "sine", "cutoff": [350, 200]},
    {"type": "pad", "at": ["giganti_nuovi", 0.0], "dur": 15, "gain": 0.09, "attack": 3, "release": 4,
     "freqs": chord("G2", "D3", "B3", "D4"), "cutoff": 2200},
    {"type": "noise_swell", "at": ["ghiacci", 0.0], "dur": 16, "gain": 0.12, "attack": 6, "release": 5, "cutoff": [500, 1600]},
    {"type": "pad", "at": ["ghiacci", 1.0], "dur": 15, "gain": 0.07, "attack": 5, "release": 5,
     "freqs": chord("A2", "E3", "C4", "B4"), "cutoff": 1800},
    {"type": "pulse", "at": ["in_piedi", 1.0], "dur": 13, "gain": 0.1, "freq": hz("D2"), "bpm": [44, 66]},
    {"type": "pad", "at": ["in_piedi", 4.0], "dur": 12, "gain": 0.11, "attack": 4, "release": 6,
     "freqs": chord("D3", "A3", "D4", "F#4", "A4"), "cutoff": 3400},
]
