#!/usr/bin/env python3
"""ORIGINS — converte le texture CC0 di textures_src/ in WebP per il web (docs/assets/textures/)."""
import sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "data"))
import textures  # noqa: E402

SRC = ROOT / "textures_src"
textures.ASSETS.mkdir(parents=True, exist_ok=True)
for tid, t in textures.TEXTURES.items():
    for kind in ("diff", "nor"):
        f = SRC / f"{t['src']}_{kind}.jpg"
        if not f.exists():
            print(f"-- {tid}: manca {f.name}")
            continue
        im = Image.open(f).convert("RGB").resize((t["size"], t["size"]), Image.LANCZOS)
        out = textures.ASSETS / f"{tid}_{kind}.webp"
        im.save(out, "WEBP", quality=88 if kind == "nor" else 82, method=4)
        print(f"OK {tid}_{kind}: {out.stat().st_size // 1024} KB")
