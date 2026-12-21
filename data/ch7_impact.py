"""ORIGINS — Capitolo 7: Il giorno dell'impatto (Chicxulub). Dati di regia."""
import copy
import math
from common import chord
import ch6_meso as m6
from ch6_meso import cam, look, merge, cut, fades, k0, ZONES, BLOOM_LOW

SOURCES = {
    "depalma2019": {
        "label": "DePalma et al. (2019), A seismically induced onshore surge deposit at the KPg boundary, North Dakota, PNAS 116, 8190",
        "url": "https://doi.org/10.1073/pnas.1817407116"},
    "alvarez1980": {
        "label": "Alvarez, Alvarez, Asaro, Michel (1980), Extraterrestrial cause for the Cretaceous-Tertiary extinction, Science 208, 1095",
        "url": "https://doi.org/10.1126/science.208.4448.1095"},
    "collins2020": {
        "label": "Collins et al. (2020), A steeply-inclined trajectory for the Chicxulub impact, Nature Communications 11, 1480",
        "url": "https://doi.org/10.1038/s41467-020-15269-x"},
    "range2022": {
        "label": "Range et al. (2022), The Chicxulub impact produced a powerful global tsunami, AGU Advances 3, e2021AV000627",
        "url": "https://doi.org/10.1029/2021AV000627"},
    "senel2023": {
        "label": "Senel et al. (2023), Chicxulub impact winter sustained by fine silicate dust, Nature Geoscience 16, 1033",
        "url": "https://doi.org/10.1038/s41561-023-01290-4"},
}

KX, KZ = ZONES["cretaceous"]

def _norm(v):
    l = math.sqrt(sum(c * c for c in v))
    return [round(c / l, 4) for c in v]

# scena: stessa terraferma del capitolo 6, con radure per le nuove inquadrature e quattro atmosfere in più
SCENE = copy.deepcopy(m6.SCENE)
SCENE["moods"] += [
    # 12 ultimo mattino · 13 cielo incandescente · 14 inverno da impatto · 15 alba dopo il buio
    {"sky_top": "#4a78b0", "sky_hor": "#e8c090", "sun": "#ffdcac", "sun_i": 1.05, "sun_dir": [-0.55, 0.35, -0.75], "hemi_sky": "#a0b8d0", "hemi_gr": "#4a3a22", "fog": "#d0b490", "fog_d": 0.0035, "ga": "#5a5a2a", "gb": "#7a6a3a", "water": "#3a6070", "green": 0.9},
    {"sky_top": "#3a0e08", "sky_hor": "#ff7a20", "sun": "#ff7030", "sun_i": 0.9, "sun_dir": [-0.4, 0.3, -0.85], "hemi_sky": "#c05020", "hemi_gr": "#2a1008", "fog": "#a03c14", "fog_d": 0.0085, "ga": "#4a2a14", "gb": "#6a3a1a", "water": "#5a2010", "green": 0.35},
    {"sky_top": "#242019", "sky_hor": "#75644f", "sun": "#b0987c", "sun_i": 0.7, "sun_dir": [-0.3, 0.6, -0.6], "hemi_sky": "#a89880", "hemi_gr": "#2c241a", "fog": "#5e5244", "fog_d": 0.018, "ga": "#3a342c", "gb": "#4a443a", "water": "#1a1814", "green": 0.0},
    {"sky_top": "#48505c", "sky_hor": "#b09a80", "sun": "#f4d8b4", "sun_i": 1.25, "sun_dir": [-0.55, 0.28, -0.7], "hemi_sky": "#d0d4e0", "hemi_gr": "#6a5a44", "fog": "#8a8074", "fog_d": 0.012, "ga": "#4a4636", "gb": "#625a46", "water": "#3a444a", "green": 0.25},
]
SCENE["corridors"] += [[KX - 34, KZ + 6, KX + 16, KZ + 20]]  # passaggio del T. rex
SCENE["clear"] += [[KX - 6, KZ - 5, 7], [KX - 6, KZ + 4, 7], [KX + 24, KZ - 6, 2.5]]
SCENE.update({
    "trex": {"len": 12, "z": KZ + 13, "cycle_m": 4.6, "walk_clip": "02_Walk", "attack_clip": "04_Attack", "yaw": math.pi / 2},
    "space": {"impact_dir": _norm([0.32, 0.28, 0.9]), "approach_dir": _norm([0.75, 0.55, 0.45]), "approach_len": 150,
              "asteroid_r": 3.4, "planet_seed": 9.3, "ejecta": 2600},
    "wave": {"height": 23, "from_z": -190, "to_z": -22},
    "survivor": {"mammal_at": [KX + 24, KZ - 4], "birds": 9},
    "ash": 4500, "embers": 700,
})

DEFAULTS = {
    "i_set": 0.0, "i_trex": 0.0, "i_trex_x": KX - 18.0, "i_attack": 0.0, "i_attack_t": 0.0,
    "i_ast": 0.0, "i_astv": 0.0, "i_hit": 0.0, "i_embers": 0.0, "i_ash": 0.0, "i_wither": 0.0,
    "i_wave": 0.0, "i_zoom": 0.0, "i_mammal": 0.0, "i_birds": 0.0,
}

OFF6 = dict(m6.OFF)
def only(**kv):
    d = dict(OFF6)
    d.update(dict(i_trex=0, i_attack=0, i_astv=0, i_embers=0, i_ash=0, i_mammal=0, i_birds=0))
    d.update(kv)
    return k0(**d)

def ramp(a, b, va=0.0, vb=1.0, ease="linear"):
    return [[a, va, "linear"], [b, vb, ease]]

BEATS = [
    {"id": "titolo7", "dur": 8, "date": "", "certainty": None, "caption": None,
     "title_card": {"kicker": "Capitolo 7", "title": "Il giorno dell'impatto", "sub": "Chicxulub"},
     "keys": merge(cut([KX - 10, 1.0, KZ + 8], [KX - 14, 14, KZ + 30]), BLOOM_LOW,
                   only(r_meteor=1, r_flowers=1), k0(r_set=0, r_mood=6, i_set=0),
                   {"fade": [[0.0, 1, "linear"], [0.2, 0.35, "inOutSine"], [0.8, 0.35, "linear"], [1.0, 1, "inOutSine"]],
                    "title": [[0.1, 0, "linear"], [0.3, 1, "inOutSine"], [0.8, 1, "linear"], [1.0, 0, "inOutSine"]],
                    "bloom_threshold": [[0.0, 0.3, "linear"]], "drift": [[0.0, 0.2, "linear"]]})},

    {"id": "ultimo_giorno", "dur": 14,
     "date": "66 milioni di anni fa: Nord America", "certainty": "misurato",
     "caption": {"title": "L'ultimo giorno",
                 "text": "È un mattino come tanti. Nel Nord America, a circa tremila chilometri dallo Yucatán, un Tyrannosaurus attraversa la pianura. È lungo dodici metri, uno dei più grandi predatori terrestri mai vissuti. Non sa che gli restano poche ore."},
     "deep": "Tyrannosaurus rex visse nel Nord America occidentale negli ultimi due milioni di anni circa del Cretaceo, accanto a Triceratops. La scena è una ricostruzione: non sappiamo che cosa stessero facendo quei singoli animali il giorno dell'impatto. Il modello 3D è di Animal Animator, che dichiara di usare strumenti assistiti da intelligenza artificiale.",
     "sources": ["renne2013"],
     "keys": merge(cut([KX - 3, 1.7, KZ - 6], [KX - 12, 2.8, KZ + 13]), only(i_trex=1, r_trike=1, r_flowers=1), k0(r_set=0, r_mood=12, fov=40, bloom_threshold=0.85, bloom_strength=0.3),
                   {"i_trex_x": [[0.0, KX - 19, "linear"], [1.0, KX - 1, "linear"]], "r_trike_x": [[0.0, KX - 6, "linear"], [1.0, KX + 1, "linear"]],
                    "drift": [[0.0, 0.2, "linear"]]},
                   cam(1.0, [KX - 1, 1.4, KZ - 3]), look(1.0, [KX - 4, 2.8, KZ + 13]), fades())},

    {"id": "arrivo", "dur": 14,
     "date": "Gli ultimi secondi: circa 20 km al secondo", "certainty": "modello",
     "caption": {"title": "Arriva dal cielo",
                 "text": "È una roccia larga circa dieci chilometri, più alta dell'Everest. Viaggia a circa venti chilometri al secondo, decine di volte più veloce di un proiettile. Punta su un mare poco profondo, dove oggi c'è la penisola dello Yucatán."},
     "deep": "Le dimensioni (circa 10 km) derivano dalla quantità di iridio nello strato di confine e dalla grandezza del cratere. Velocità e direzione vengono da simulazioni numeriche. Nell'immagine l'asteroide è molto ingrandito e la geografia del globo è simbolica.",
     "sources": ["alvarez1980", "collins2020"],
     "keys": merge(cut([60, 90, 290], [5, 15, 0]), only(i_astv=1), k0(i_set=3, fov=40), BLOOM_LOW,
                   {"i_ast": ramp(0.0, 1.0, 0.0, 0.985, "inQuad"), "i_hit": [[0.0, 0, "linear"]], "drift": [[0.0, 1.0, "linear"]]},
                   cam(1.0, [110, 75, 235]), look(1.0, [22, 22, 60]), fades())},

    {"id": "impatto", "dur": 12,
     "date": "L'istante dell'impatto", "certainty": "modello",
     "caption": {"title": "Chicxulub", "text": "Il lampo è più luminoso del Sole. In pochi minuti si apre un cratere largo quasi duecento chilometri. Roccia vaporizzata e detriti vengono scagliati oltre l'atmosfera."},
     "deep": "Il cratere di Chicxulub ha un diametro di circa 180-200 km. Le simulazioni confrontate con i dati geofisici indicano una traiettoria inclinata, di circa 45-60 gradi sull'orizzonte: tra le più efficaci nel liberare gas e polveri dalle rocce colpite, ricche di carbonati e solfati.",
     "sources": ["collins2020"],
     "keys": merge(cut([105, 55, 165], [30, 27, 86]), only(), k0(i_set=3, fov=40),
                   {"i_ast": [[0.0, 0.985, "linear"], [0.07, 1.0, "linear"]], "i_astv": [[0.0, 1, "linear"], [0.07, 1, "linear"], [0.08, 0, "linear"]],
                    "i_hit": [[0.07, 0, "linear"], [1.0, 1, "linear"]],
                    "flash": [[0.06, 0, "linear"], [0.09, 0.9, "outQuad"], [0.32, 0, "outCubic"]],
                    "shake": [[0.06, 0, "linear"], [0.1, 0.6, "linear"], [0.7, 0, "outSine"]],
                    "bloom_threshold": [[0.0, 0.6, "linear"]], "bloom_strength": [[0.0, 0.8, "linear"]], "drift": [[0.0, 0.6, "linear"]]},
                   cam(1.0, [130, 85, 215]), look(1.0, [30, 27, 86]), fades(0.02))},

    {"id": "prime_ore", "dur": 16,
     "date": "Pochi minuti dopo, a 3000 km", "certainty": "stima",
     "caption": {"title": "Il cielo brucia",
                 "text": "Prima arriva il terremoto. Poi il cielo si fa incandescente: miliardi di frammenti, lanciati nello spazio, ricadono e si arroventano attraversando l'aria. Per gli animali allo scoperto non c'è riparo."},
     "deep": "Nel sito di Tanis, in North Dakota, sferule vetrose prodotte dall'impatto si trovano insieme a pesci morti per onde innescate, secondo gli autori dello studio, dalle scosse sismiche. Quanto intenso fosse il calore al suolo, e quanto estesi gli incendi, è ancora discusso.",
     "sources": ["depalma2019"],
     "keys": merge(cut([KX - 4, 1.3, KZ - 3], [KX - 8, 3.0, KZ + 13]), only(i_trex=1, i_attack=1, i_embers=1, r_trike=1), k0(i_set=0, r_mood=13, fov=42),
                   {"i_trex_x": [[0.0, KX - 8, "linear"]], "r_trike_x": [[0.0, KX + 1, "linear"], [1.0, KX + 12, "linear"]],
                    "i_attack_t": ramp(0.2, 0.7, 0.0, 1.0),
                    "shake": [[0.0, 0.1, "linear"], [0.12, 0.7, "linear"], [0.4, 0.1, "outSine"], [1.0, 0.05, "linear"]],
                    "bloom_threshold": [[0.0, 0.45, "linear"]], "drift": [[0.0, 0.2, "linear"]]},
                   cam(1.0, [KX - 1, 1.1, KZ - 1]), look(1.0, [KX - 9, 4.0, KZ + 14]), fades())},

    {"id": "tsunami", "dur": 14,
     "date": "Circa un'ora dopo: Golfo del Messico", "certainty": "modello",
     "caption": {"title": "Il mare si alza",
                 "text": "Intorno al cratere l'oceano è stato spostato con violenza. Nel Golfo del Messico, secondo le simulazioni, onde alte centinaia di metri corrono verso le coste. Il maremoto raggiunge tutti gli oceani."},
     "deep": "Range e colleghi (2022) hanno simulato il maremoto su scala globale: circa un'ora dopo l'impatto le onde al largo nel Golfo del Messico superavano i 300 metri, e l'energia iniziale era fino a 30.000 volte quella del maremoto del 2004 nell'Oceano Indiano. L'altezza dell'onda nell'immagine non è in scala.",
     "sources": ["range2022"],
     "keys": merge(cut([0, 5.5, 34], [0, 9, -60]), only(), k0(i_set=4, fov=52),
                   {"i_wave": ramp(0.0, 1.0, 0.0, 1.0, "linear"), "shake": [[0.0, 0.05, "linear"], [1.0, 0.45, "inQuad"]], "drift": [[0.0, 0.3, "linear"]]},
                   cam(1.0, [0, 4, 30]), look(1.0, [0, 13, -50]), fades())},

    {"id": "buio", "dur": 18,
     "date": "Nei mesi successivi", "certainty": "modello",
     "caption": {"title": "L'inverno da impatto",
                 "text": "Polvere finissima, fuliggine e zolfo oscurano il Sole. La temperatura media crolla, forse di quindici gradi. Per quasi due anni la fotosintesi si ferma. Senza piante muoiono gli erbivori, poi chi li cacciava."},
     "deep": "Secondo il modello di Senel e colleghi (2023) la polvere silicatica fine potrebbe essere rimasta in atmosfera fino a circa 15 anni, con un raffreddamento globale fino a 15 °C e il blocco della fotosintesi per quasi due anni. Il peso relativo di polvere, zolfo e fuliggine è ancora discusso.",
     "sources": ["senel2023"],
     "keys": merge(cut([KX - 14, 2.4, KZ - 4], [KX - 4, 2.0, KZ + 16]), only(i_ash=1), k0(i_set=0, r_mood=14, fov=46, i_wither=1),
                   {"drift": [[0.0, 0.2, "linear"]], "fog": [[0.0, 0.0, "linear"], [1.0, 0.1, "linear"]]},
                   cam(1.0, [KX - 8, 1.6, KZ - 2]), look(1.0, [KX + 2, 1.6, KZ + 18]), fades())},

    {"id": "chi_resta", "dur": 14,
     "date": "Anni dopo", "certainty": "misurato",
     "caption": {"title": "Chi resta",
                 "text": "Scompare circa il 75 per cento delle specie. Tra i dinosauri sopravvivono solo gli uccelli. Restano anche coccodrilli, tartarughe e piccoli mammiferi: animali che potevano nascondersi e mangiare poco. Tra loro ci sono i nostri antenati."},
     "deep": "L'estinzione di massa del Cretaceo-Paleogene cancellò i dinosauri non aviani, gli pterosauri, i plesiosauri e le ammoniti. Perché alcuni gruppi siano sopravvissuti è ancora studiato: piccola taglia, tane, dieta flessibile e catene alimentari basate sui detriti sono le spiegazioni più citate.",
     "sources": ["renne2013"],
     "keys": merge(cut([KX + 24.26, 0.09, KZ - 3.7], [KX + 24.0, 0.03, KZ - 4.0]), only(i_mammal=1, i_birds=1), k0(i_set=0, r_mood=15, fov=40, fog=0),
                   {"i_wither": [[0.0, 0.6, "linear"]], "drift": [[0.0, 0.02, "linear"]]},
                   cam(1.0, [KX + 24.42, 0.2, KZ - 3.5]), look(1.0, [KX + 23.95, 0.07, KZ - 4.1]), fades())},

    {"id": "traccia", "dur": 14,
     "date": "Oggi: il confine Cretaceo-Paleogene nella roccia", "certainty": "misurato",
     "caption": {"title": "Una riga nella roccia",
                 "text": "Di quel giorno resta un sottile strato di argilla, riconosciuto in tutto il mondo. Contiene molto iridio, raro sulla crosta terrestre e comune negli asteroidi. Sotto ci sono i dinosauri. Sopra, comincia il nostro mondo."},
     "deep": "Nel 1980 il gruppo di Luis e Walter Alvarez scoprì l'anomalia di iridio nello strato di confine e propose l'impatto di un asteroide. Il cratere di Chicxulub fu riconosciuto circa dieci anni dopo. Le eruzioni dei Trappi del Deccan, in India, erano in corso nello stesso periodo: quanto abbiano contribuito è ancora discusso.",
     "sources": ["alvarez1980", "renne2013"],
     "keys": merge(cut([-3, 1.2, 17], [0, 0.2, 0]), only(), k0(i_set=5, fov=38, bloom_strength=0.08, bloom_threshold=0.95),
                   {"i_zoom": ramp(0.3, 0.85, 0.0, 1.0, "inOutSine"), "drift": [[0.0, 0.08, "linear"]],
                    "fade": [[0.0, 1, "linear"], [0.12, 0, "inOutSine"], [0.88, 0, "linear"], [1.0, 1, "inSine"]]},
                   cam(0.85, [0.6, 0.25, 3.6]), look(0.85, [0.2, -0.02, 0]))},
]

AUDIO = [
    {"type": "drone", "at": ["titolo7", 0.0], "dur": 24, "gain": 0.12, "attack": 4, "release": 3,
     "freqs": chord("D2", "A2", "D#3"), "detune": 5, "wave": "sine", "cutoff": [260, 600]},
    {"type": "pad", "at": ["ultimo_giorno", 0.0], "dur": 13, "gain": 0.08, "attack": 3, "release": 3,
     "freqs": chord("D3", "A3", "F4"), "cutoff": 1800},
    {"type": "riser", "at": ["arrivo", 2.0], "dur": 12.6, "gain": 0.3, "f0": 40, "f1": 700, "q": 6},
    {"type": "boom", "at": ["impatto", 0.85], "dur": 9, "gain": 0.95, "f0": 80, "f1": 20},
    {"type": "noise_swell", "at": ["impatto", 0.85], "dur": 12, "gain": 0.45, "attack": 0.05, "release": 9, "cutoff": [7000, 250]},
    {"type": "crackle", "at": ["prime_ore", 1.0], "dur": 14, "gain": 0.2, "density": [8, 45, 12]},
    {"type": "boom", "at": ["prime_ore", 1.8], "dur": 6, "gain": 0.55, "f0": 55, "f1": 28},
    {"type": "noise_swell", "at": ["tsunami", 0.0], "dur": 15, "gain": 0.3, "attack": 10, "release": 3, "cutoff": [300, 2400]},
    {"type": "drone", "at": ["buio", 0.0], "dur": 19, "gain": 0.13, "attack": 5, "release": 5,
     "freqs": chord("D1", "A1", "D2", "F2"), "detune": 7, "wave": "sine", "cutoff": [200, 140]},
    {"type": "pad", "at": ["chi_resta", 1.0], "dur": 14, "gain": 0.09, "attack": 5, "release": 4,
     "freqs": chord("D3", "A3", "E4", "F#4"), "cutoff": 2600},
    {"type": "pad", "at": ["traccia", 0.0], "dur": 14, "gain": 0.1, "attack": 3, "release": 6,
     "freqs": chord("D3", "A3", "D4", "F#4"), "cutoff": 3000},
]
