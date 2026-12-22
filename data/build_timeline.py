#!/usr/bin/env python3
"""
ORIGINS — build_timeline.py
Genera timeline_vX.json: unica fonte di verità per durate, scene, parametri
visivi, camera, sottotitoli, audio e fonti. Il JS non contiene valori di regia.
"""
import json, math, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))

VERSION = "0.23"
ROOT = Path(__file__).resolve().parent.parent

# ---------------------------------------------------------------- utilità
from common import hz, chord  # noqa: E402
import ch2_stars  # noqa: E402
import ch3_fire  # noqa: E402
import ch4_life  # noqa: E402
import ch5_paleo  # noqa: E402
import ch6_meso  # noqa: E402
import ch7_impact  # noqa: E402
import ch8_cenozoic  # noqa: E402
import ch9_human  # noqa: E402
import photos  # noqa: E402
import models  # noqa: E402
import textures  # noqa: E402

# ---------------------------------------------------------------- fonti
SOURCES = {
    "planck2018": {
        "label": "Planck Collaboration (2020), Planck 2018 results VI — Cosmological parameters, A&A 641, A6",
        "url": "https://arxiv.org/abs/1807.06209"},
    "pdg_bbn": {
        "label": "Fields, Molaro, Sarkar — Big Bang Nucleosynthesis, Review of Particle Physics (PDG 2025)",
        "url": "https://pdg.lbl.gov/2025/reviews/rpp2025-rev-bbang-nucleosynthesis.pdf"},
    "guth1981": {
        "label": "A. Guth (1981), Inflationary universe, Phys. Rev. D 23, 347",
        "url": "https://doi.org/10.1103/PhysRevD.23.347"},
    "alice": {
        "label": "CERN — ALICE: plasma di quark e gluoni ricreato all'LHC",
        "url": "https://home.cern/science/experiments/alice"},
    "yoshida": {
        "label": "Yoshida (2009), Structure formation in the early Universe, arXiv:0906.4372",
        "url": "https://arxiv.org/abs/0906.4372"},
    "nasa_firststars": {
        "label": "NASA APOD (2021-06-30), Simulation: formation of the first stars",
        "url": "https://science.nasa.gov/image-article/apod-2021-june-30-simulation-formation-of-the-first-stars/"},
}

# livelli di certezza mostrati a schermo
CERTAINTY = {
    "misurato": {"label": "Misurato", "hint": "Osservazioni dirette e concordanti"},
    "modello":  {"label": "Modello",  "hint": "Teoria consolidata, coerente con i dati ma non osservata direttamente"},
    "ipotesi":  {"label": "Ipotesi",  "hint": "Fisica non ancora conosciuta: speculazione scientifica"},
    "stima":    {"label": "Stima",    "hint": "Valore incerto, dipende da modelli e simulazioni"},
    "artistico":{"label": "Licenza visiva", "hint": "Rappresentazione simbolica, non in scala"},
}

# ---------------------------------------------------------------- preset render
PRESETS = {
    "light":  {"particles": 90000,  "pixel_ratio_max": 1.25, "bloom_res": 0.5, "nucleus_segments": 24, "particle_scale": 0.4, "shadow_map": 1024, "ao": False},
    "high":   {"particles": 220000, "pixel_ratio_max": 2.0,  "bloom_res": 0.5, "nucleus_segments": 40, "particle_scale": 1.0, "shadow_map": 2048, "ao": True},
    "cinema": {"particles": 450000, "pixel_ratio_max": 1.0,  "bloom_res": 1.0, "nucleus_segments": 64, "particle_scale": 2.0, "shadow_map": 4096, "ao": True},
}

# ---------------------------------------------------------------- parametri di regia
# Valore iniziale di ogni parametro animabile. Ogni beat definisce keyframe
# [p, valore, easing] con p in [0,1] sulla durata del beat.
DEFAULTS = {
    # universo / particelle
    "expand": 0.0, "temp": 1.0, "jitter": 0.0, "jitter_speed": 0.4,
    "cluster": 0.0, "annih": 0.0, "annih_flash": 0.0, "web": 0.0,
    "p_bright": 0.0, "p_size": 2.0,
    # oggetti
    "core": 0.0, "core_size": 2.0, "spark": 0.0, "spark_size": 6.0,
    "nucleus": 0.0, "nucleus_asm": 0.0, "cmb": 0.0, "cmb_amp": 1.0,
    # post
    "fog": 0.0, "flash": 0.0, "fade": 1.0, "grain": 0.06, "vignette": 0.55,
    "bloom_strength": 1.2, "bloom_radius": 0.6, "bloom_threshold": 0.0,
    "shake": 0.0, "title": 0.0,
    # camera
    "cam_x": 0.0, "cam_y": 0.0, "cam_z": 60.0,
    "look_x": 0.0, "look_y": 0.0, "look_z": 0.0,
    "fov": 50.0, "drift": 0.0,
}

# palette temperatura visiva (0 = gas freddo, 1 = plasma primordiale)
TEMP_PALETTE = [
    [0.00, "#7d8fd6"], [0.08, "#5a4a8a"], [0.18, "#7a1f1a"], [0.35, "#e0571f"],
    [0.55, "#ffb347"], [0.75, "#ffe2b0"], [1.00, "#cfe3ff"],
]
CMB_PALETTE = [
    [0.00, "#0b1d6b"], [0.30, "#3d7fd9"], [0.50, "#e8e4c8"],
    [0.70, "#f2a23a"], [1.00, "#b8261c"],
]

# ---------------------------------------------------------------- capitolo 1
# durata in secondi, keyframe dei parametri, testi.
CH1_BEATS = [
    {"id": "titolo", "dur": 10,
     "date": "", "certainty": None,
     "caption": None,
     "keys": {"fade": [[0.0, 1, "linear"], [0.15, 0, "inOutSine"]],
              "title": [[0.15, 0, "linear"], [0.35, 1, "inOutSine"], [0.8, 1, "linear"], [1.0, 0, "inOutSine"]],
              "cam_z": [[1.0, 14, "linear"]]}},

    {"id": "singolarita", "dur": 14,
     "date": "13,787 miliardi di anni fa", "certainty": "misurato",
     "caption": {"title": "Prima della prima luce",
                 "text": "Tutto ciò che esiste — ogni atomo, ogni stella, ogni goccia d'oceano — era racchiuso in uno stato di densità e temperatura inimmaginabili."},
     "deep": "L'età dell'universo, 13,787 ± 0,020 miliardi di anni, è ricavata dalle misure del satellite Planck sulla radiazione cosmica di fondo, nel modello cosmologico standard ΛCDM. Il 'punto' luminoso è una licenza visiva: il Big Bang non avvenne in un luogo preciso dello spazio, ma ovunque. Fu lo spazio stesso a iniziare a espandersi.",
     "sources": ["planck2018"],
     "keys": {"core": [[0.0, 0, "linear"], [0.5, 1, "inOutSine"], [1.0, 1.3, "inSine"]],
              "core_size": [[1.0, 3.0, "inOutSine"]],
              "cam_z": [[1.0, 9, "inOutSine"]], "drift": [[1.0, 0.4, "linear"]]}},

    {"id": "planck", "dur": 9,
     "date": "t ≈ 10⁻⁴³ s", "certainty": "ipotesi",
     "caption": {"title": "Era di Planck",
                 "text": "Il primo istante. Qui le nostre leggi della fisica smettono di funzionare: gravità e meccanica quantistica non si lasciano ancora unificare."},
     "deep": "Il tempo di Planck (circa 5,4 × 10⁻⁴⁴ secondi) è la scala sotto la quale la relatività generale e la meccanica quantistica dovrebbero fondersi in una teoria ancora sconosciuta, la 'gravità quantistica'. Tutto ciò che si dice di questa fase è speculativo.",
     "sources": [],
     "keys": {"core": [[0.7, 1.6, "inQuad"], [1.0, 2.2, "inExpo"]],
              "core_size": [[1.0, 4.2, "inQuad"]],
              "shake": [[0.6, 0, "linear"], [1.0, 0.25, "inQuad"]],
              "cam_z": [[1.0, 7, "inOutSine"]]}},

    {"id": "inflazione", "dur": 14,
     "date": "t ≈ 10⁻³⁶ – 10⁻³² s", "certainty": "modello",
     "caption": {"title": "Inflazione cosmica",
                 "text": "In una frazione infinitesima di secondo lo spazio si dilata di un fattore immenso. Non è un'esplosione nello spazio: è lo spazio stesso che nasce e si espande."},
     "deep": "La teoria dell'inflazione (Guth, 1981) spiega perché l'universo appare così uniforme e piatto. Le minuscole fluttuazioni quantistiche di questa fase, stirate a scale cosmiche, diventano i semi di galassie e ammassi. Il fattore di espansione è stimato in almeno 10²⁶. L'inflazione è coerente con i dati di Planck, ma non è stata osservata direttamente.",
     "sources": ["guth1981", "planck2018"],
     "caption_delay": 3.2,
     "keys": {"flash": [[0.0, 0, "linear"], [0.04, 0.85, "outQuad"], [0.22, 0, "outCubic"]],
              "core": [[0.06, 0, "outQuad"]],
              "expand": [[0.03, 0.0, "linear"], [0.55, 1.0, "outExpo"], [1.0, 1.15, "outSine"]],
              "p_bright": [[0.03, 0, "linear"], [0.1, 0.4, "outQuad"], [1.0, 0.38, "linear"]],
              "p_size": [[1.0, 2.6, "linear"]],
              "temp": [[1.0, 0.95, "linear"]],
              "jitter": [[1.0, 0.6, "linear"]],
              "shake": [[0.04, 1.0, "outQuad"], [0.6, 0.0, "outCubic"]],
              "bloom_strength": [[0.04, 1.6, "outQuad"], [1.0, 0.8, "inOutSine"]],
              "bloom_radius": [[1.0, 0.35, "inOutSine"]],
              "cam_z": [[0.6, 190, "outCubic"], [1.0, 170, "inOutSine"]],
              "cam_y": [[1.0, 25, "inOutSine"]],
              "fov": [[0.05, 70, "outQuad"], [1.0, 55, "inOutSine"]],
              "drift": [[1.0, 3.0, "linear"]]}},

    {"id": "plasma", "dur": 15,
     "date": "t ≈ 10⁻¹² – 10⁻⁶ s", "certainty": "modello",
     "caption": {"title": "Il brodo primordiale",
                 "text": "Oltre mille miliardi di gradi. Quark e gluoni scorrono liberi in un fluido incandescente: non esiste ancora nulla che possa chiamarsi materia."},
     "deep": "Il plasma di quark e gluoni è stato ricreato in piccolissima scala facendo collidere nuclei pesanti negli acceleratori RHIC (Brookhaven) e LHC (CERN, esperimento ALICE). Si comporta come un fluido quasi perfetto. Le temperature indicate sono quelle del modello standard della cosmologia.",
     "sources": ["alice"],
     "keys": {"cam_z": [[1.0, 55, "inOutSine"]], "cam_y": [[1.0, 6, "inOutSine"]],
              "cam_x": [[1.0, 18, "inOutSine"]],
              "jitter": [[1.0, 2.2, "inOutSine"]], "jitter_speed": [[1.0, 1.2, "inOutSine"]],
              "p_bright": [[1.0, 0.55, "inOutSine"]],
              "temp": [[1.0, 0.8, "linear"]],
              "fog": [[1.0, 0.15, "inOutSine"]],
              "drift": [[1.0, 1.5, "linear"]]}},

    {"id": "adroni", "dur": 14,
     "date": "t ≈ 10⁻⁶ s – 1 s", "certainty": "modello",
     "caption": {"title": "Materia contro antimateria",
                 "text": "I quark si legano in protoni e neutroni. Materia e antimateria si annientano in lampi di luce: sopravvive circa una particella su un miliardo. Da quel residuo nasceremo noi."},
     "deep": "Il rapporto tra barioni e fotoni misurato oggi, circa 6 × 10⁻¹⁰, indica che solo una minima frazione della materia è sopravvissuta all'annichilazione con l'antimateria. Perché esistesse questo piccolo eccesso di materia resta uno dei grandi problemi aperti della fisica. In scena la proporzione dei sopravvissuti è simbolica.",
     "sources": ["pdg_bbn", "planck2018"],
     "keys": {"annih": [[0.1, 0, "linear"], [0.85, 0.72, "inOutSine"]],
              "annih_flash": [[0.08, 1, "linear"], [0.85, 1, "linear"], [0.95, 0, "linear"]],
              "temp": [[1.0, 0.72, "linear"]],
              "jitter": [[1.0, 1.4, "inOutSine"]], "jitter_speed": [[1.0, 0.8, "linear"]],
              "p_bright": [[1.0, 0.8, "inOutSine"]],
              "expand": [[1.0, 1.3, "linear"]],
              "cam_z": [[1.0, 42, "inOutSine"]], "cam_x": [[1.0, -10, "inOutSine"]],
              "cam_y": [[1.0, 2, "inOutSine"]]}},

    {"id": "nucleosintesi", "dur": 18,
     "date": "primi minuti", "certainty": "misurato",
     "caption": {"title": "La prima fornace",
                 "text": "In pochi minuti l'intero universo è un reattore nucleare. Protoni e neutroni si fondono: prima il deuterio, poi l'elio. Ne esce un cosmo fatto per tre quarti di idrogeno e per un quarto di elio."},
     "deep": "La nucleosintesi primordiale produce deuterio, elio-3, elio-4 e tracce di litio-7 entro la fine dei primi minuti. La frazione in massa di elio prevista, circa il 25%, concorda con quella misurata nelle galassie più povere di elementi pesanti: è una delle conferme più solide del Big Bang caldo. Gli elementi più pesanti nasceranno solo molto più tardi, nelle stelle.",
     "sources": ["pdg_bbn"],
     "keys": {"cluster": [[0.15, 0, "linear"], [0.8, 1, "inOutSine"]],
              "nucleus": [[0.05, 0, "linear"], [0.15, 1, "outSine"], [0.88, 1, "linear"], [1.0, 0, "inSine"]],
              "nucleus_asm": [[0.15, 0, "linear"], [0.85, 1, "inOutSine"]],
              "temp": [[1.0, 0.58, "linear"]],
              "jitter": [[1.0, 0.8, "inOutSine"]],
              "fog": [[0.2, 0.08, "inOutSine"], [0.9, 0.08, "linear"], [1.0, 0.3, "inOutSine"]],
              "p_bright": [[0.2, 0.35, "inOutSine"], [1.0, 0.45, "linear"]],
              "cam_x": [[0.2, 0, "inOutSine"]], "cam_y": [[0.2, 0, "inOutSine"]],
              "cam_z": [[0.2, 34, "inOutSine"], [1.0, 30, "linear"]],
              "look_z": [[0.2, 12, "inOutSine"]],
              "drift": [[0.2, 0.3, "linear"]]}},

    {"id": "nebbia", "dur": 15,
     "date": "da 20 minuti a ~380.000 anni", "certainty": "misurato",
     "caption": {"title": "Una nebbia incandescente",
                 "text": "Per centinaia di migliaia di anni la luce resta prigioniera. Rimbalza senza sosta sugli elettroni liberi: l'universo è caldo, denso e opaco come l'interno di una stella."},
     "deep": "Finché la temperatura supera qualche migliaio di gradi, gli elettroni non riescono a legarsi ai nuclei. I fotoni vengono continuamente diffusi (scattering Thomson) e non possono propagarsi liberamente. Per questo nessun telescopio potrà mai 'vedere' oltre questa barriera con la luce.",
     "sources": ["planck2018"],
     "keys": {"look_z": [[1.0, 0, "inOutSine"]],
              "fog": [[1.0, 0.82, "inOutSine"]],
              "temp": [[1.0, 0.42, "linear"]],
              "jitter": [[1.0, 0.5, "linear"]],
              "expand": [[1.0, 1.6, "linear"]],
              "p_bright": [[1.0, 0.45, "linear"]],
              "cam_z": [[1.0, 70, "inOutSine"]], "cam_y": [[1.0, 14, "inOutSine"]],
              "drift": [[1.0, 1.0, "linear"]]}},

    {"id": "ricombinazione", "dur": 16,
     "date": "~380.000 anni", "certainty": "misurato",
     "caption": {"title": "Sia la luce",
                 "text": "Sotto i tremila gradi, elettroni e nuclei si uniscono in atomi. Di colpo la nebbia si dissolve e l'universo diventa trasparente. È la luce più antica che possiamo ancora vedere."},
     "deep": "Questa fase, detta ricombinazione o disaccoppiamento, avviene a un redshift di circa 1090 secondo Planck, quando l'universo aveva circa 380.000 anni e una temperatura di circa 3000 K. Da quel momento i fotoni viaggiano liberi fino a noi.",
     "sources": ["planck2018"],
     "caption_delay": 5.5,
     "keys": {"flash": [[0.3, 0, "linear"], [0.36, 0.2, "outQuad"], [0.55, 0, "outCubic"]],
              "fog": [[0.3, 0.82, "linear"], [0.55, 0.0, "inOutSine"]],
              "temp": [[0.6, 0.3, "inOutSine"]],
              "jitter": [[1.0, 0.2, "linear"]],
              "p_bright": [[0.35, 0.8, "outQuad"], [1.0, 0.8, "inOutSine"]],
              "bloom_strength": [[0.36, 1.4, "outQuad"], [1.0, 1.0, "inOutSine"]],
              "cam_z": [[1.0, 120, "inOutSine"]], "cam_y": [[1.0, 30, "inOutSine"]]}},

    {"id": "cmb", "dur": 18,
     "date": "oggi: 2,725 K", "certainty": "misurato",
     "caption": {"title": "L'eco del Big Bang",
                 "text": "Quella luce ci raggiunge ancora, da ogni direzione del cielo, raffreddata a meno di tre gradi sopra lo zero assoluto. Le sue minuscole irregolarità sono i semi di tutte le galassie."},
     "deep": "La radiazione cosmica di fondo a microonde fu scoperta nel 1965 da Penzias e Wilson. La sua temperatura oggi è 2,7255 K. Le anisotropie, circa una parte su centomila, sono state mappate da COBE, WMAP e Planck: le zone leggermente più dense diventeranno galassie e ammassi. La sfera mostrata è una rappresentazione: in realtà quella luce ci circonda e noi siamo al centro.",
     "sources": ["planck2018", "pdg_bbn"],
     "keys": {"p_bright": [[0.3, 0.0, "inOutSine"]],
              "cmb": [[0.15, 0, "linear"], [0.45, 1, "inOutSine"], [0.88, 1, "linear"], [1.0, 0, "inOutSine"]],
              "cmb_amp": [[0.45, 1.0, "linear"], [0.85, 1.6, "inOutSine"]],
              "cam_z": [[0.45, 320, "inOutSine"], [1.0, 290, "linear"]],
              "cam_y": [[0.45, 60, "inOutSine"]],
              "bloom_strength": [[0.45, 0.35, "inOutSine"]],
              "bloom_threshold": [[0.45, 0.55, "inOutSine"], [1.0, 0.55, "linear"]],
              "drift": [[1.0, 4.0, "linear"]]}},

    {"id": "eta_oscure", "dur": 20,
     "date": "da ~380.000 a ~100 milioni di anni", "certainty": "stima",
     "caption": {"title": "Le età oscure",
                 "text": "Poi, il buio. Nessuna stella brilla ancora. Ma la gravità lavora in silenzio: materia oscura e gas si raccolgono lungo filamenti immensi, una ragnatela che attraversa il cosmo."},
     "deep": "Dopo la ricombinazione la luce di fondo scivola nell'infrarosso e l'universo, per occhi umani, diventa completamente buio. Le simulazioni mostrano che le piccole differenze di densità crescono per gravità, guidate dalla materia oscura, formando la 'ragnatela cosmica'. Questa epoca non è ancora stata osservata direttamente.",
     "sources": ["yoshida"],
     "keys": {"temp": [[0.0, 0.04, "linear"]],
              "bloom_threshold": [[0.1, 0.0, "linear"]],
              "web": [[0.05, 0, "linear"], [0.9, 1, "inOutSine"]],
              "p_bright": [[0.05, 0, "linear"], [0.4, 0.6, "inOutSine"], [1.0, 0.75, "linear"]],
              "p_size": [[1.0, 2.4, "linear"]],
              "jitter": [[1.0, 0.1, "linear"]],
              "bloom_strength": [[1.0, 0.7, "linear"]],
              "cam_z": [[0.0, 260, "linear"], [1.0, 130, "inOutSine"]],
              "cam_y": [[1.0, 20, "inOutSine"]],
              "drift": [[1.0, 2.0, "linear"]]}},

    {"id": "scintilla", "dur": 16,
     "date": "~100 milioni di anni (stima)", "certainty": "stima",
     "caption": {"title": "Una scintilla",
                 "text": "In un nodo della ragnatela il gas collassa, si scalda, si comprime. Finché, per la prima volta dopo milioni di anni di oscurità, qualcosa si accende."},
     "deep": "Le prime stelle (popolazione III), fatte solo di idrogeno ed elio, si sarebbero formate forse intorno a 100 milioni di anni dopo il Big Bang. Alcune stime collocano l'alba cosmica fino a qualche centinaio di milioni di anni. Erano probabilmente enormi, decine o centinaia di masse solari, e vissero pochi milioni di anni. Nessuna è stata ancora osservata direttamente.",
     "sources": ["nasa_firststars", "yoshida"],
     "keys": {"spark": [[0.25, 0, "linear"], [0.7, 1, "inExpo"], [1.0, 1.4, "outSine"]],
              "spark_size": [[0.7, 14, "inExpo"], [1.0, 18, "outSine"]],
              "bloom_strength": [[0.7, 1.3, "inQuad"]],
              "look_x": [[0.3, "SPARK_X", "inOutSine"]], "look_y": [[0.3, "SPARK_Y", "inOutSine"]],
              "look_z": [[0.3, "SPARK_Z", "inOutSine"]],
              "cam_x": [[1.0, "SPARK_CAM_X", "inOutSine"]], "cam_y": [[1.0, "SPARK_CAM_Y", "inOutSine"]],
              "cam_z": [[1.0, "SPARK_CAM_Z", "inOutSine"]],
              "fade": [[0.85, 0, "linear"], [1.0, 1, "inSine"]],
              "drift": [[1.0, 0.5, "linear"]]}},
]

# ragnatela cosmica (deterministica, generata nel JS con questo seme)
WEB = {"seed": 1789, "nodes": 70, "radius": 1.25, "links_per_node": 3,
       "frac_filament": 0.68, "frac_node": 0.22, "filament_sigma": 0.022, "node_sigma": 0.035,
       "spark_node": [0.32, 0.08, 0.41]}
SCENE = {"base_radius": 100.0, "seed": 4242, "group_size": 4, "cluster_spread": 2.2,
         "nucleus_pos": [0.0, 0.0, 12.0], "nucleus_scale": 1.4,
         "cmb_radius": 120.0, "cmb_noise_scale": 2.4, "cmb_rotation_speed": 0.03,
         "point_scale_ref": 60.0, "brightness_ref_particles": 90000, "brightness_exponent": 0.5, "point_ref_height": 900}

# ---------------------------------------------------------------- audio cap.1
# ancoraggio: [beat_id, offset_s]. Il builder converte in secondi assoluti.
CH1_AUDIO = [
    {"type": "drone", "at": ["titolo", 1.5], "dur": 22, "gain": 0.16, "attack": 6, "release": 3,
     "freqs": chord("D1", "A1", "D2"), "detune": 6, "wave": "sine", "cutoff": [120, 400]},
    {"type": "riser", "at": ["planck", 0.0], "dur": 9.4, "gain": 0.32, "f0": 40, "f1": 900, "q": 6},
    {"type": "boom", "at": ["inflazione", 0.45], "dur": 7, "gain": 0.9, "f0": 90, "f1": 24},
    {"type": "noise_swell", "at": ["inflazione", 0.4], "dur": 10, "gain": 0.45, "attack": 0.05, "release": 9,
     "cutoff": [9000, 300]},
    {"type": "drone", "at": ["inflazione", 2.0], "dur": 40, "gain": 0.12, "attack": 4, "release": 6,
     "freqs": chord("D2", "A2", "D3", "E3"), "detune": 9, "wave": "sawtooth", "cutoff": [700, 260]},
    {"type": "noise_swell", "at": ["plasma", 0.0], "dur": 16, "gain": 0.09, "attack": 4, "release": 4,
     "cutoff": [1800, 900]},
    {"type": "crackle", "at": ["adroni", 1.0], "dur": 12, "gain": 0.22, "density": [4, 40, 2]},
    {"type": "pad", "at": ["adroni", 6.0], "dur": 30, "gain": 0.09, "attack": 7, "release": 7,
     "freqs": chord("D3", "A3", "F4", "E4"), "cutoff": 1400},
    {"type": "sparkle", "at": ["nucleosintesi", 2.0], "dur": 15, "gain": 0.07, "density": 3.5,
     "scale": chord("D5", "E5", "F5", "A5", "C6", "D6", "E6", "A6")},
    {"type": "drone", "at": ["nebbia", 0.0], "dur": 18, "gain": 0.12, "attack": 5, "release": 4,
     "freqs": chord("D2", "A2", "C3"), "detune": 12, "wave": "sawtooth", "cutoff": [500, 220]},
    {"type": "boom", "at": ["ricombinazione", 4.8], "dur": 5, "gain": 0.35, "f0": 70, "f1": 35},
    {"type": "pad", "at": ["ricombinazione", 4.8], "dur": 32, "gain": 0.11, "attack": 3, "release": 9,
     "freqs": chord("D3", "A3", "D4", "F#4", "A4"), "cutoff": 3200},
    {"type": "sparkle", "at": ["ricombinazione", 5.0], "dur": 10, "gain": 0.05, "density": 6,
     "scale": chord("D6", "F#6", "A6", "D7")},
    {"type": "drone", "at": ["eta_oscure", 0.0], "dur": 36, "gain": 0.14, "attack": 6, "release": 4,
     "freqs": chord("D1", "A1", "D2", "F2"), "detune": 4, "wave": "sine", "cutoff": [180, 320]},
    {"type": "pulse", "at": ["scintilla", 0.0], "dur": 12, "gain": 0.12, "freq": hz("D2"), "bpm": [30, 92]},
    {"type": "pad", "at": ["scintilla", 10.5], "dur": 9, "gain": 0.14, "attack": 0.4, "release": 6,
     "freqs": chord("D3", "A3", "D4", "E4", "A4", "D5"), "cutoff": 5000},
    {"type": "sparkle", "at": ["scintilla", 10.8], "dur": 5, "gain": 0.07, "density": 10,
     "scale": chord("D6", "E6", "A6", "D7", "E7")},
]
DEFAULTS.update(ch2_stars.DEFAULTS)
SOURCES.update(ch2_stars.SOURCES)
DEFAULTS.update(ch3_fire.DEFAULTS)
SOURCES.update(ch3_fire.SOURCES)
DEFAULTS.update(ch4_life.DEFAULTS)
SOURCES.update(ch4_life.SOURCES)
DEFAULTS.update(ch5_paleo.DEFAULTS)
SOURCES.update(ch5_paleo.SOURCES)
DEFAULTS.update(ch6_meso.DEFAULTS)
SOURCES.update(ch6_meso.SOURCES)
DEFAULTS.update(ch7_impact.DEFAULTS)
SOURCES.update(ch7_impact.SOURCES)
DEFAULTS.update(ch8_cenozoic.DEFAULTS)
DEFAULTS.update(ch9_human.DEFAULTS)
SOURCES.update(ch8_cenozoic.SOURCES)
SOURCES.update(ch9_human.SOURCES)

AUDIO_MASTER = {"gain": 0.8, "reverb_seconds": 5.5, "reverb_decay": 2.6, "reverb_mix": 0.42,
                "compressor": {"threshold": -18, "ratio": 3.5, "attack": 0.02, "release": 0.4}, "limiter": {"threshold": -5, "knee": 0, "ratio": 20, "attack": 0.002, "release": 0.15},
                "seed": 777}

# ---------------------------------------------------------------- piano del film
CHAPTERS_PLAN = [
    {"id": "c1", "n": 1, "title": "La prima luce", "subtitle": "Il Big Bang", "status": "ready"},
    {"id": "c2", "n": 2, "title": "Le prime stelle", "subtitle": "Galassie e Sistema Solare", "status": "ready"},
    {"id": "c3", "n": 3, "title": "Il pianeta di fuoco", "subtitle": "Adeano, Theia, la Luna", "status": "ready"},
    {"id": "c4", "n": 4, "title": "Il soffio della vita", "subtitle": "Archeano e Proterozoico", "status": "ready"},
    {"id": "c5", "n": 5, "title": "L'esplosione della vita", "subtitle": "Paleozoico", "status": "ready"},
    {"id": "c6", "n": 6, "title": "L'era dei giganti", "subtitle": "Mesozoico", "status": "ready"},
    {"id": "c7", "n": 7, "title": "Il giorno dell'impatto", "subtitle": "Chicxulub", "status": "ready"},
    {"id": "c8", "n": 8, "title": "Il tempo dei mammiferi", "subtitle": "Cenozoico", "status": "ready"},
    {"id": "c9", "n": 9, "title": "Noi", "subtitle": "L'evoluzione umana", "status": "ready"},
]

# ---------------------------------------------------------------- compilazione
def resolve_symbols(value):
    """Sostituisce simboli legati alla posizione della prima stella."""
    if not isinstance(value, str):
        return value
    r = SCENE["base_radius"] * 1.0  # espansione al momento della scintilla (vedi eta_oscure)
    sx, sy, sz = [c * r * WEB["radius"] for c in WEB["spark_node"]]
    table = {"SPARK_X": sx, "SPARK_Y": sy, "SPARK_Z": sz,
             "SPARK_CAM_X": sx + 10, "SPARK_CAM_Y": sy + 4, "SPARK_CAM_Z": sz + 26}
    return round(table[value], 3)

def compile_chapter(beats, audio, ch_id):
    state = dict(DEFAULTS)
    t = 0.0
    out_beats = []
    index = {}
    for b in beats:
        tracks = {}
        for key, kfs in b["keys"].items():
            if key not in DEFAULTS:
                sys.exit(f"Parametro sconosciuto '{key}' nel beat {b['id']}")
            frames = [[0.0, state[key], "linear"]]
            for p, v, ease in kfs:
                frames.append([p, resolve_symbols(v), ease])
            frames.sort(key=lambda f: f[0])
            tracks[key] = frames
            state[key] = frames[-1][1]
        ob = {"id": b["id"], "start": round(t, 3), "dur": b["dur"],
              "date": b["date"], "certainty": b["certainty"],
              "caption": b["caption"], "deep": b.get("deep"),
              "sources": b.get("sources", []), "tracks": tracks,
              "caption_delay": b.get("caption_delay", 0.7),
              "title_card": b.get("title_card")}
        index[b["id"]] = t
        out_beats.append(ob)
        t += b["dur"]
    # stato iniziale del capitolo = DEFAULTS; ogni beat porta i valori di partenza
    snapshot = dict(DEFAULTS)
    for ob in out_beats:
        ob["base"] = dict(snapshot)
        for key, frames in ob["tracks"].items():
            snapshot[key] = frames[-1][1]
    cues = []
    for c in audio:
        beat_id, off = c["at"]
        cc = {k: v for k, v in c.items() if k != "at"}
        cc["start"] = round(index[beat_id] + off, 3)
        cues.append(cc)
    cues.sort(key=lambda c: c["start"])
    return out_beats, cues, round(t, 3)

READY = {
    "c1": {"beats": CH1_BEATS, "audio": CH1_AUDIO, "scene": "bigbang", "scene_cfg": None},
    "c2": {"beats": ch2_stars.BEATS, "audio": ch2_stars.AUDIO, "scene": "stars", "scene_cfg": ch2_stars.SCENE},
    "c3": {"beats": ch3_fire.BEATS, "audio": ch3_fire.AUDIO, "scene": "fire", "scene_cfg": ch3_fire.SCENE},
    "c4": {"beats": ch4_life.BEATS, "audio": ch4_life.AUDIO, "scene": "life", "scene_cfg": ch4_life.SCENE},
    "c5": {"beats": ch5_paleo.BEATS, "audio": ch5_paleo.AUDIO, "scene": "paleo", "scene_cfg": ch5_paleo.SCENE},
    "c6": {"beats": ch6_meso.BEATS, "audio": ch6_meso.AUDIO, "scene": "meso", "scene_cfg": ch6_meso.SCENE},
    "c7": {"beats": ch7_impact.BEATS, "audio": ch7_impact.AUDIO, "scene": "impact", "scene_cfg": ch7_impact.SCENE},
    "c8": {"beats": ch8_cenozoic.BEATS, "audio": ch8_cenozoic.AUDIO, "scene": "cenozoic", "scene_cfg": ch8_cenozoic.SCENE},
    "c9": {"beats": ch9_human.BEATS, "audio": ch9_human.AUDIO, "scene": "human", "scene_cfg": ch9_human.SCENE},
}

def build():
    chapters = []
    for c in CHAPTERS_PLAN:
        cc = dict(c)
        r = READY.get(c["id"])
        if r and c["status"] == "ready":
            beats, cues, dur = compile_chapter(r["beats"], r["audio"], c["id"])
            cc.update({"duration_s": dur, "scene": r["scene"], "scene_cfg": r["scene_cfg"], "beats": beats, "audio": cues})
        else:
            cc["duration_s"] = c["plan_s"]
        chapters.append(cc)
    total_plan = sum(c["duration_s"] for c in chapters)
    model_cfg, credits = models.runtime(VERSION)
    tex_cfg, tex_credits = textures.runtime()
    photo_ids, photo_credits = photos.runtime()
    data = {
        "meta": {"title": "ORIGINS", "subtitle": "Dal Big Bang all'uomo", "version": VERSION,
                 "lang": "it", "total_planned_s": total_plan,
                 "ready_s": sum(c["duration_s"] for c in chapters if c["status"] == "ready")},
        "presets": PRESETS, "defaults": DEFAULTS,
        "palettes": {"temp": TEMP_PALETTE, "cmb": CMB_PALETTE},
        "scene": SCENE, "web": WEB,
        "audio_master": AUDIO_MASTER,
        "certainty": CERTAINTY, "sources": SOURCES,
        "chapters": chapters,
        "models": model_cfg, "credits": credits,
        "textures": tex_cfg, "texture_credits": tex_credits,
        "photos": photo_ids, "photo_credits": photo_credits,
    }
    return data

if __name__ == "__main__":
    data = build()
    out = ROOT / "build" / f"timeline_v{VERSION}.json"
    out.parent.mkdir(exist_ok=True)
    out.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
    for c in data["chapters"]:
        if c["status"] == "ready":
            print(f"  cap.{c['n']} {c['duration_s']} s, {len(c['beats'])} beat, {len(c['audio'])} cue audio")
    print(f"OK {out.name}: film pianificato {data['meta']['total_planned_s']/60:.1f} min, pronto {data['meta']['ready_s']/60:.1f} min")
