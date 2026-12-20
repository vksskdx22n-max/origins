"""ORIGINS — registro delle texture fotografiche (terreni), tutte CC0 da Poly Haven.

Ogni voce: pagina della fonte, autore, licenza; i file ottimizzati (WebP) vivono in
docs/assets/textures/<id>_diff.webp e <id>_nor.webp (normal map convenzione OpenGL).
Preparazione: python3 tools/prep_textures.py (legge textures_src/<polyhaven_id>_{diff,nor}.jpg, 1k).
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "docs" / "assets" / "textures"
CC0 = ("CC0", "https://creativecommons.org/publicdomain/zero/1.0/")

TEXTURES = {
    # lettiera di aghi di conifera: suolo della foresta giurassica (l'erba non esisteva ancora)
    "litter": {"src": "forest_leaves_04", "title": "Forest Leaves 04", "url": "https://polyhaven.com/a/forest_leaves_04", "license": CC0, "size": 1024},
    # fango scuro con germogli: Cretaceo, sottobosco umido
    "mud": {"src": "mud_forest", "title": "Mud Forest", "url": "https://polyhaven.com/a/mud_forest", "license": CC0, "size": 1024},
    # terreno secco e ghiaioso: piana triassica, pendii
    "dry": {"src": "forest_ground_04", "title": "Forest Ground 04", "url": "https://polyhaven.com/a/forest_ground_04", "license": CC0, "size": 1024},
    # fango bagnato: rive e zone basse
    "wet": {"src": "brown_mud_02", "title": "Brown Mud 02", "url": "https://polyhaven.com/a/brown_mud_02", "license": CC0, "size": 1024},
}


def runtime():
    """Elenco per il motore (solo le texture presenti) e crediti."""
    out = {k: (ASSETS / f"{k}_diff.webp").exists() and (ASSETS / f"{k}_nor.webp").exists() for k in TEXTURES}
    credits = [{"id": k, "title": v["title"], "author": "Poly Haven", "url": v["url"], "license": v["license"][0]} for k, v in TEXTURES.items() if out[k]]
    return out, credits


if __name__ == "__main__":
    if "--json" in sys.argv:
        print(json.dumps(TEXTURES))
