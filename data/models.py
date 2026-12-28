"""ORIGINS — registro dei modelli 3D esterni (autori, licenze, orientamento, animazione).

Ogni voce descrive come trattare un modello glTF scaricato:
  forward / up  asse del modello che punta in avanti (testa) e in alto, es. "+z", "-x"
  yaw_deg       rotazione extra attorno all'asse verticale dopo l'allineamento
  fit_scale     correzione della dimensione rispetto al segnaposto procedurale (1 = stessa lunghezza)
  anim          swim (ondulazione laterale) | sway (oscillazione dalla base) | walk (quadrupede; walk.biped = bipede) | fly (battito d'ali) | crawl | rigged | static
  fit_axis      asse usato per adattare la scala al segnaposto (default z = lunghezza; x = apertura alare)
  walk          stride (ampiezza angolare del passo, rad), lift (sollevamento del piede, frazione della zampa),
                tail (quota posteriore della lunghezza occupata dalla sola coda, esclusa dalla ricerca dei piedi; default 0.3)
  material      sovrascritture del materiale (colore moltiplicato, rugosità, metallo, mappa)
  max_tris      triangoli massimi dopo la semplificazione
  unskin        true = scarta scheletro e clip e tiene la sola posa di riposo (l'andatura la dà il motore)
  tex           lato massimo delle texture (px)
Il file glb ottimizzato vive in docs/assets/models/<id>.glb: se manca, la scena usa il segnaposto procedurale.
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "docs" / "assets" / "models"

CC_BY = ("CC BY 4.0", "https://creativecommons.org/licenses/by/4.0/")
CC_BY_NC_SA = ("CC BY-NC-SA 4.0", "https://creativecommons.org/licenses/by-nc-sa/4.0/")
CC_BY_NC = ("CC BY-NC 4.0", "https://creativecommons.org/licenses/by-nc/4.0/")

MODELS = {
    "anomalocaris": {
        "species": "Anomalocaris", "title": "Anomalocaris 3D Model", "author": "Skache",
        "url": "https://sketchfab.com/3d-models/anomalocaris-3d-model-dad76e60589a41e18a42db1e979f81f8",
        "license": CC_BY, "chapters": ["c5"],
        "forward": "+x", "up": "+y", "yaw_deg": 0, "fit_scale": 1.0,
        "anim": "swim", "swim": {"amp": 0.05, "freq": 0.8, "waves": 1.2, "head": 0.1},
        "max_tris": 60000, "tex": 1024,
    },
    "dunkleosteus": {
        "species": "Dunkleosteus", "title": "Dunkleosteus - Animated Armored Fish (4K PBR)", "author": "Mr Abraham",
        "url": "https://sketchfab.com/3d-models/dunkleosteus-animated-armored-fish-4k-pbr-a8d7f7c4be91452081734d6f4ff736c0",
        "license": CC_BY, "chapters": ["c5"],
        "forward": "+z", "up": "+y", "yaw_deg": 0, "fit_scale": 1.0,
        "anim": "rigged", "clip": "Swim", "swim": {"freq": 1.0}, "material": {"color_mul": [6.6, 6.8, 7.0], "mul_once": True, "rough": 0.8},
        "max_tris": 70000, "tex": 1024,
    },
    "tiktaalik": {
        # coccodrillo di oggi al posto di Tiktaalik (scelta di Ennio): dichiarato nel testo a schermo
        "species": "Crocodylus niloticus (al posto di Tiktaalik)", "title": "Nile Crocodile (Crocodylus niloticus) Animated", "author": "Animal Animator",
        "url": "https://sketchfab.com/3d-models/e1c06a4e9d7044a1a72f4e5933b1a5a2",
        "license": CC_BY, "chapters": ["c5"],
        "forward": "+z", "up": "+y", "yaw_deg": 0, "fit_scale": 1.0,
        "anim": "rigged", "clip": "Swim", "swim": {"freq": 1.0}, "material": {"color_mul": [1.6, 1.6, 1.6]},
        "max_tris": 60000, "tex": 2048,
    },

    "dimetrodon": {
        "species": "Dimetrodon", "title": "Dimetrodon", "author": "cp4096",
        "url": "https://sketchfab.com/3d-models/dimetrodon-3ac7c6aada5e4c03849f9544bbc1afed",
        "license": CC_BY, "chapters": ["c5"],
        "forward": "+z", "up": "+y", "yaw_deg": 0, "fit_scale": 1.0,
        "anim": "walk", "swim": {"amp": 0.02, "freq": 0.35, "waves": 0.5, "head": 0.3},
        "walk": {"stride": 0.5, "lift": 0.24, "gait": "lateral", "duty": 0.7, "knee": 0.6},
        # texture dipinta a mano: meno saturazione, rilievo della pelle dalla texture, superficie meno lucida
        "material": {"rough": 0.8, "bump_from_map": True, "bump": 1.2, "color_mul": [0.92, 0.88, 0.84]},
        "max_tris": 60000, "tex": 1024,
    },
    "trilobite": {
        "species": "Trilobita", "title": "Trilobite #3", "author": "University of Newcastle (UON)",
        "url": "https://sketchfab.com/3d-models/trilobite-3-5cb18ea7ccbb4fe19342f5bbb86ae89a",
        "license": CC_BY, "chapters": ["c5"],
        "forward": "-z", "up": "+y", "yaw_deg": 0, "fit_scale": 1.0,
        "anim": "crawl", "swim": {"amp": 0.01, "freq": 1.0, "waves": 2.0, "head": 0.5},
        # scansione di un fossile: colore da animale vivo; la texture della pietra diventa solo rilievo (bump)
        "material": {"tint": True, "rough": 0.55, "keep_map": False, "bump_from_map": True, "bump": 3},
        "max_tris": 30000, "tex": 512,
    },
    "charnia": {
        "species": "Charnia masoni", "title": "Charnia masoni",
        "author": "Oxford University Museum of Natural History / Mighty Fossils",
        "url": "https://sketchfab.com/3d-models/charnia-masoni-de3b7168ae394b7dafda1c3e0e252b44",
        "license": CC_BY_NC, "chapters": ["c4"],
        "forward": "+z", "up": "+y", "yaw_deg": 0, "fit_scale": 1.0,
        "anim": "sway", "swim": {"amp": 0.06, "freq": 0.13, "waves": 0.5, "head": 0.0},
        "max_tris": 20000, "tex": 1024,
    },
    # ---- capitolo 6 (Mesozoico): orientamento e scala da verificare all'arrivo dei file
    "coelophysis": {
        "species": "Coelophysis bauri", "title": "Coelophysis", "author": "Matthew Schroyer",
        "url": "https://sketchfab.com/3d-models/coelophysis-c8fee7a21dbc465d8fae98a0df4d190e",
        "license": CC_BY, "chapters": ["c6"],
        "forward": "+z", "up": "+y", "yaw_deg": 0, "fit_scale": 1.0,
        "anim": "walk", "swim": {"amp": 0.02, "freq": 0.5, "waves": 0.6, "head": 0.2},
        "walk": {"stride": 0.5, "lift": 0.2, "biped": True},
        "max_tris": 50000, "tex": 1024,
    },
    "brontosaurus": {
        "species": "Brontosaurus", "title": "Brontosaurus", "author": "PAndras",
        "url": "https://sketchfab.com/3d-models/brontosaurus-d6f0c59430c346c6adcfb07fb5424756",
        "license": CC_BY, "chapters": ["c6"],
        "forward": "+z", "up": "+y", "yaw_deg": 0, "fit_scale": 1.0,
        "anim": "walk", "swim": {"amp": 0.015, "freq": 0.2, "waves": 0.5, "head": 0.3},
        "walk": {"stride": 0.3, "lift": 0.1},
        "max_tris": 70000, "tex": 1024,
        "keep_nodes": r"^Object_1[012]$",  # il file è una scena: terreno, erba, fondale e uccelli esclusi
        "dedup_tris": True,  # la pelle è ripetuta 4 volte (strati con UV diverse ma stessa tessitura)
    },
    "allosaurus": {
        "species": "Allosaurus fragilis", "title": "Allosaurus", "author": "PAndras",
        "url": "https://sketchfab.com/3d-models/allosaurus-6c5142e093a147bdb86e0eeb837b476c",
        "license": CC_BY, "chapters": ["c6"],
        "forward": "+z", "up": "+y", "yaw_deg": 0, "fit_scale": 1.0,
        "anim": "walk", "swim": {"amp": 0.02, "freq": 0.4, "waves": 0.6, "head": 0.2},
        "walk": {"stride": 0.45, "lift": 0.16, "biped": True},
        "max_tris": 60000, "tex": 1024,
    },
    "stegosaurus": {
        "species": "Stegosaurus", "title": "PBR Stegasaurus (Animated)", "author": "Ferocious Industries",
        "url": "https://sketchfab.com/3d-models/pbr-stegasaurus-animated-ec254ea1554941fe8a131f62db0faf3d",
        "license": CC_BY, "chapters": ["c6"],
        "forward": "+z", "up": "+y", "yaw_deg": 0, "fit_scale": 1.0,
        "anim": "rigged", "clip": "Walk", "swim": {"freq": 1.0},
        "max_tris": 30000, "tex": 1024,
    },
    "argentinosaurus": {
        "species": "Argentinosaurus", "title": "Animated Argentinosaurus (Free)", "author": "Anees Animates",
        "url": "https://sketchfab.com/3d-models/animated-argentinosaurus-free-e5f130a58bb04eb18520bc25f9f01576",
        "license": CC_BY, "chapters": ["c6"],
        "forward": "+z", "up": "+y", "yaw_deg": 0, "fit_scale": 1.0,
        "anim": "rigged", "swim": {"freq": 1.0}, "material": {"neutral_specular": True},
        "max_tris": 40000, "tex": 1024,
    },
    "ichthyosaurus": {
        "species": "Ichthyosaurus", "title": "ichthyosaurus", "author": "FreddyFoxFreddy (Julian Johnson-Mortimer)",
        "url": "https://sketchfab.com/3d-models/ichthyosaurus-ef8609f5efa84984bc1800bdb36aac3c",
        "license": CC_BY, "chapters": ["c6"],
        "forward": "+z", "up": "+y", "yaw_deg": 0, "fit_scale": 1.0,
        "anim": "swim", "swim": {"amp": 0.05, "freq": 0.9, "waves": 0.9, "head": 0.05},
        "max_tris": 50000, "tex": 1024,
    },
    "pteranodon": {
        "species": "Pteranodon", "title": "Male Pteranodon - Natural Locomotion Rig", "author": "Animal Animator",
        "url": "https://sketchfab.com/3d-models/male-pteranodon-natural-locomotion-rig-cfc9ae11a807447dbcaece3753ded59f",
        "license": CC_BY, "chapters": ["c6"],
        "forward": "+z", "up": "+y", "yaw_deg": 0, "fit_scale": 1.0, "fit_axis": "x",
        "anim": "rigged", "clip": "05_Soaring_Glide", "swim": {"freq": 1.0},
        "max_tris": 30000, "tex": 1024,
    },
    "archaeopteryx": {
        "species": "Archaeopteryx", "title": "Archaeopteryx", "author": "khata",
        "url": "https://sketchfab.com/3d-models/archaeopteryx-cbec5591c584438392824d13fbef401b",
        "license": CC_BY, "chapters": ["c6"],
        "forward": "+z", "up": "+y", "yaw_deg": 0, "fit_scale": 1.0,
        "anim": "rigged", "clip": "Tilt_head", "swim": {"freq": 1.0}, "material": {"neutral_specular": True},
        "max_tris": 40000, "tex": 1024,
    },
    "triceratops": {
        "species": "Triceratops", "title": "Triceratops dinosaur", "author": "wojciechmiedziocha",
        "url": "https://sketchfab.com/3d-models/triceratops-dinosaur-87527079bad44917ab1b98a456b46c7e",
        "license": CC_BY, "chapters": ["c6"],
        "forward": "+z", "up": "+y", "yaw_deg": 0, "fit_scale": 1.0,
        "anim": "walk", "swim": {"amp": 0.02, "freq": 0.3, "waves": 0.5, "head": 0.1},
        "walk": {"gait": "lateral", "stride": 0.3, "lift": 0.1, "duty": 0.65, "knee": 0.7, "bob": 0.02, "roll": 0.02, "nod": 0.025},
        "max_tris": 40000, "tex": 1024,
    },
    # ---- Animal Animator (CC BY; l'autore dichiara strumenti assistiti da IA)
    "tyrannosaurus": {
        "species": "Tyrannosaurus rex", "title": "Tyrannosaurus rex – Animated", "author": "Animal Animator",
        "url": "https://sketchfab.com/3d-models/tyrannosaurus-rex-animated-3f39bdd3b5ee4e9494700c6addf51c23",
        "license": CC_BY, "chapters": ["c7"],
        "forward": "+z", "up": "+y", "yaw_deg": 0, "fit_scale": 1.0,
        "anim": "rigged", "clip": "01_Idle", "swim": {"freq": 1.0},
        "max_tris": 40000, "tex": 1024,
    },
    "pliosaurus": {
        "species": "Pliosaurus", "title": "Pliosaur (Jurassic Sea Predator) - Animated", "author": "Animal Animator",
        "url": "https://sketchfab.com/3d-models/pliosaur-jurassic-sea-predator-animated-01dfc9e28ce5494181caec4b7d8baa3b",
        "license": CC_BY, "chapters": ["c6"],
        "forward": "+z", "up": "+y", "yaw_deg": 0, "fit_scale": 1.0,
        "anim": "rigged", "clip": "Swim_Slow", "swim": {"freq": 1.0}, "material": {"color_mul": [2.3, 2.4, 2.5]},
        "max_tris": 55000, "tex": 1024,
    },
    "mammoth": {
        "species": "Mammut lanoso (da elefante africano modificato)", "title": "African Elephant Bull - Rigged & Animated", "author": "Animal Animator",
        "url": "https://sketchfab.com/3d-models/african-elephant-bull-rigged-animated-436483857ce84c77bd0f6c76fb3d4d2d",
        "license": CC_BY, "chapters": ["c8"],
        "forward": "+z", "up": "+y", "yaw_deg": 0, "fit_scale": 1.0,
        "anim": "rigged", "clip": "02_Walk", "swim": {"freq": 1.0},
        "max_tris": 45000, "tex": 1024,
    },
    # la clip del file è solo un respiro da fermo: si tiene la posa e il passo è quello del motore
    "paraceratherium": {
        "species": "Paraceratherium", "title": "Paraceratherium", "author": "kenchoo, da un modello di Modbuff (CC BY 4.0)",
        "url": "https://sketchfab.com/3d-models/paraceratherium-869f4f47b43d4ad181daf51bc3d2bff3",
        "license": CC_BY_NC_SA, "chapters": ["c8"], "unskin": True,
        "forward": "+z", "up": "+y", "yaw_deg": 0, "fit_scale": 1.0,
        "anim": "walk", "swim": {"amp": 0.02, "freq": 0.3, "waves": 0.5, "head": 0.1},
        "walk": {"gait": "lateral", "stride": 0.3, "lift": 0.08, "tail": 0.0, "duty": 0.67, "knee": 0.6, "bob": 0.015, "roll": 0.015, "nod": 0.03},
        "material": {"rough": 0.9, "neutral_specular": True, "bump_from_map": True, "bump": 1.0},
        "max_tris": 40000, "tex": 2048,
    },
    # ---- ominidi (cap. 9; "homo" viene da tools/rig_human.py: scheletro, volto scolpito, camminata CMU)
    "chimp": {
        "species": "Antenato comune (da scimpanzé modificato)", "title": "Male Chimpanzee Hairless: Rigged, Animated", "author": "Animal Animator",
        "url": "https://sketchfab.com/3d-models/male-chimpanzee-hairless-rigged-animated-c53e8ca04bb54d5e8649d95b437e2ca3",
        "license": CC_BY, "chapters": ["c9"], "forward": "+z", "up": "+y", "yaw_deg": 0, "fit_scale": 1.0,
        "anim": "rigged", "clip": "04_BipedalWalk", "swim": {"freq": 1.0}, "max_tris": 60000, "tex": 2048,
    },
    "homo": {
        "species": "Homo erectus", "title": "Turkana Boy (Homo erectus) - A-Pose", "author": "Dr. Keith Chan (camminata: CMU Graphics Lab Motion Capture Database)",
        "url": "https://sketchfab.com/3d-models/turkana-boy-homo-erectus-a-pose-c505b065d1d3444392f3279abc398ea0",
        "license": CC_BY, "chapters": ["c9"], "forward": "+z", "up": "+y", "yaw_deg": 0, "fit_scale": 1.0,
        "material": {"keep_vertex_colors": True}, "anim": "rigged", "clip": "Walk", "swim": {"freq": 1.0}, "max_tris": 300000, "tex": 1024,
    },
    # ---- piante (kind "plant"): istanziate a centinaia, base al suolo, altezza normalizzata a 1 nel motore
    "conifer_m": {
        "species": "Conifera", "title": "Conifer (medium-Poly)", "author": "Sereib",
        "url": "https://sketchfab.com/3d-models/conifer-medium-poly-38fb9cc46832422fb9bded278134ad83",
        "license": CC_BY, "chapters": ["c6"], "kind": "plant",
        "forward": "+z", "up": "+y", "yaw_deg": 0, "fit_scale": 1.0, "anim": "static", "swim": None,
        "material": {"alpha_test": 0.45, "rough": 0.9}, "max_tris": 20000, "tex": 512,
    },
    "conifer_h": {
        "species": "Conifera", "title": "Conifer Tree (high-Poly)", "author": "Sereib",
        "url": "https://sketchfab.com/3d-models/conifer-tree-high-poly-1f013f11a5e6499f8285e770adf0e1c5",
        "license": CC_BY, "chapters": ["c6"], "kind": "plant",
        "forward": "+z", "up": "+y", "yaw_deg": 0, "fit_scale": 1.0, "anim": "static", "swim": None,
        "material": {"alpha_test": 0.45, "rough": 0.9}, "max_tris": 26000, "tex": 1024,
    },
    "fern_p": {
        "species": "Felce", "title": "Realistic HD Common polypody fern (25/55)", "author": "PlantCatalog",
        "url": "https://sketchfab.com/3d-models/realistic-hd-common-polypody-fern-2555-899bc51fa8b6440c87f7e74e60c16ef7",
        "license": CC_BY, "chapters": ["c6"], "kind": "plant",
        "forward": "+z", "up": "+y", "yaw_deg": 0, "fit_scale": 1.0, "anim": "static", "swim": None,
        "material": {"alpha_test": 0.45, "rough": 0.8}, "max_tris": 12000, "tex": 1024,
    },
    "fern_s": {
        "species": "Felce", "title": "3D Fern - 01", "author": "SanForge",
        "url": "https://sketchfab.com/3d-models/3d-fern-01-165f3870237f488885faf406d9deddc0",
        "license": CC_BY, "chapters": ["c6"], "kind": "plant",
        "forward": "+z", "up": "+y", "yaw_deg": 0, "fit_scale": 1.0, "anim": "static", "swim": None,
        "material": {"alpha_test": 0.45, "rough": 0.8}, "max_tris": 14000, "tex": 1024,
    },
    "cycas": {
        "species": "Cicade", "title": "Cycas Leaves", "author": "veerubyinc",
        "url": "https://sketchfab.com/3d-models/cycas-leaves-7707b086a9e94003abcdb1e490dbe669",
        "license": CC_BY, "chapters": ["c6"], "kind": "plant",
        "forward": "+z", "up": "+y", "yaw_deg": 0, "fit_scale": 1.0, "anim": "static", "swim": None,
        "material": {"alpha_test": 0.45, "rough": 0.8}, "max_tris": 14000, "tex": 1024,
        "keep_nodes": r"^w\d",  # solo le fronde: vaso e terriccio esclusi
    },
    "ginkgo": {
        "species": "Ginkgo", "title": "Ginkgo Tree Spring/Summer", "author": "PuzzledPapaya",
        "url": "https://sketchfab.com/3d-models/ginkgo-tree-springsummer-2aa9348064c243f8b1f67ba73707c45e",
        "license": CC_BY, "chapters": ["c6"], "kind": "plant",
        "forward": "+z", "up": "+y", "yaw_deg": 0, "fit_scale": 1.0, "anim": "static", "swim": None,
        "material": {"alpha_test": 0.45, "rough": 0.85, "color_mul": [0.62, 0.66, 0.5]}, "max_tris": 25000, "tex": 1024,
    },
}


def runtime(version):
    """Parte del registro che va nel JSON della timeline (solo ciò che serve al motore e ai crediti)."""
    out, credits = {}, []
    for mid, m in MODELS.items():
        f = ASSETS / f"{mid}.glb"
        avail = f.exists()
        out[mid] = {
            "available": avail, "anim": m["anim"], "swim": m["swim"],
            "forward": m["forward"], "up": m["up"], "yaw_deg": m["yaw_deg"], "fit_scale": m["fit_scale"],
            "material": m.get("material"), "clip": m.get("clip"), "walk": m.get("walk"), "fit_axis": m.get("fit_axis"),
            "kind": m.get("kind", "animal"),
        }
        if avail:
            credits.append({
                "id": mid, "species": m["species"], "title": m["title"], "author": m["author"],
                "url": m["url"], "license": m["license"][0], "license_url": m["license"][1],
                "chapters": m["chapters"],
            })
    return out, credits


if __name__ == "__main__":
    if "--json" in sys.argv:
        print(json.dumps({k: {kk: vv for kk, vv in v.items()} for k, v in MODELS.items()}, ensure_ascii=False))


# modelli usati da ogni capitolo: nel browser si tengono in memoria solo quelli del capitolo in corso
CHAPTER_MODELS = {
    "c4": ["charnia"],
    "c5": ["anomalocaris", "trilobite", "dunkleosteus", "tiktaalik", "dimetrodon"],
    "c6": ["cycas", "conifer_h", "conifer_m", "fern_s", "fern_p", "stegosaurus", "triceratops", "argentinosaurus",
           "ichthyosaurus", "pliosaurus", "pteranodon", "archaeopteryx"],
    "c7": ["tyrannosaurus", "triceratops", "conifer_m", "conifer_h", "fern_s", "fern_p", "cycas"],
    "c8": ["mammoth", "paraceratherium", "fern_s", "fern_p", "conifer_m", "conifer_h", "ginkgo"],
    "c9": ["chimp", "homo"],
}
