"""ORIGINS — registro dei modelli 3D esterni (autori, licenze, orientamento, animazione).

Ogni voce descrive come trattare un modello glTF scaricato:
  forward / up  asse del modello che punta in avanti (testa) e in alto, es. "+z", "-x"
  yaw_deg       rotazione extra attorno all'asse verticale dopo l'allineamento
  fit_scale     correzione della dimensione rispetto al segnaposto procedurale (1 = stessa lunghezza)
  anim          swim (ondulazione laterale) | sway (oscillazione dalla base) | walk (quadrupede) | crawl | rigged | static
  walk          stride (ampiezza angolare del passo, rad), lift (sollevamento del piede, frazione della zampa)
  material      sovrascritture del materiale (colore moltiplicato, rugosità, metallo, mappa)
  max_tris      triangoli massimi dopo la semplificazione
  tex           lato massimo delle texture (px)
Il file glb ottimizzato vive in docs/assets/models/<id>.glb: se manca, la scena usa il segnaposto procedurale.
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "docs" / "assets" / "models"

CC_BY = ("CC BY 4.0", "https://creativecommons.org/licenses/by/4.0/")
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
        "species": "Dunkleosteus", "title": "Dunkleosteus", "author": "Urbilateria",
        "url": "https://sketchfab.com/3d-models/dunkleosteus-67481ecabaec4575a640404f993d4f1c",
        "license": CC_BY, "chapters": ["c5"],
        "forward": "-z", "up": "+y", "yaw_deg": 0, "fit_scale": 1.4,
        "anim": "swim", "swim": {"amp": 0.07, "freq": 0.5, "waves": 0.9, "head": 0.05},
        "max_tris": 60000, "tex": 1024,
    },
    "tiktaalik": {
        "species": "Tiktaalik roseae", "title": "Tiktaalik posed sculpted", "author": "RickStikkelorum",
        "url": "https://sketchfab.com/3d-models/tiktaalik-posed-sculpted-76f5ef700ffc431e966d85f4bc18512e",
        "license": CC_BY, "chapters": ["c5"],
        "forward": "+z", "up": "+y", "yaw_deg": 0, "fit_scale": 1.1,
        "anim": "swim", "swim": {"amp": 0.03, "freq": 0.22, "waves": 0.8, "head": 0.1},
        "max_tris": 40000, "tex": 1024,
    },
    "dimetrodon": {
        "species": "Dimetrodon", "title": "Dimetrodon", "author": "cp4096",
        "url": "https://sketchfab.com/3d-models/dimetrodon-3ac7c6aada5e4c03849f9544bbc1afed",
        "license": CC_BY, "chapters": ["c5"],
        "forward": "+z", "up": "+y", "yaw_deg": 0, "fit_scale": 1.0,
        "anim": "walk", "swim": {"amp": 0.02, "freq": 0.35, "waves": 0.5, "head": 0.3},
        "walk": {"stride": 0.42, "lift": 0.18},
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
            "material": m.get("material"), "clip": m.get("clip"), "walk": m.get("walk"),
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
