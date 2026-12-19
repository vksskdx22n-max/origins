#!/usr/bin/env python3
"""ORIGINS — build completo: dati (Python) -> bundle JS (esbuild) -> HTML versionato autonomo."""
import json, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT / "data"))
import build_timeline as bt  # noqa: E402

def main():
    data = bt.build()
    v = bt.VERSION
    (ROOT / "build").mkdir(exist_ok=True)
    (ROOT / "docs").mkdir(exist_ok=True)
    js = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    (ROOT / "docs" / f"timeline_v{v}.json").write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
    bundle = ROOT / "build" / "origins.bundle.js"
    subprocess.run(["npx", "esbuild", "src/main.js", "--bundle", "--minify", "--format=iife",
                    "--target=es2020", f"--outfile={bundle}"], cwd=ROOT, check=True)
    html = (ROOT / "template.html").read_text(encoding="utf-8")
    html = html.replace("{{TIMELINE_JSON}}", js.replace("</", "<\\/"))
    html = html.replace("{{BUNDLE}}", bundle.read_text(encoding="utf-8").replace("</script", "<\\/script"))
    out = ROOT / "docs" / f"origins_v{v}.html"
    out.write_text(html, encoding="utf-8")
    print(f"OK {out.relative_to(ROOT)} ({out.stat().st_size/1024:.0f} KB)")
    (ROOT / "docs" / ".nojekyll").write_text("", encoding="utf-8")
    # GitHub Pages: index.html punta sempre all'ultima versione
    (ROOT / "docs" / "index.html").write_text(
        f'<!DOCTYPE html><meta charset="utf-8"><title>ORIGINS</title>'
        f'<meta http-equiv="refresh" content="0; url=origins_v{v}.html">'
        f'<a href="origins_v{v}.html">ORIGINS v{v}</a>', encoding="utf-8")

if __name__ == "__main__":
    main()
