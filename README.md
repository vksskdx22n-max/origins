# ORIGINS — Dal Big Bang all'uomo

Documentario animato 3D, interattivo nel browser ed esportabile in MP4, con un'unica sorgente.
Stile: documentario scientifico con slanci poetici. Sottotitoli in italiano, colonna sonora orchestrale.

**Stato v0.1** — Milestone M0 (fondamenta) + M1 (Capitolo 1, *La prima luce — Il Big Bang*, 2:59).

## Architettura (data-driven)

```
data/soundtrack.py       genera docs/audio/ (campioni scaricati in build/audio_src)
data/build_timeline.py   Python: unica fonte di verità (durate, regia, camera, testi, audio, fonti)
        │  genera
        ▼
timeline_vX.json         iniettato nell'HTML
        │  letto da
        ▼
src/                     motore JS (Three.js): nessun valore di regia scritto a mano
  main.js                bootstrap, riproduzione, API di render
  timeline.js            valutazione deterministica dei parametri (keyframe + easing)
  scenes/bigbang.js      scena 3D cap.1 (particelle, nucleo di elio, CMB, ragnatela cosmica)
  post.js                bloom, nebbia, lampi, grana, vignettatura
  audio.js               riproduce i file audio per capitolo, agganciati alla timeline
  ui.js                  sottotitoli, data cosmica, timeline del film, approfondimenti, fonti
template.html            layout e stile
build.py                 Python -> esbuild -> docs/origins_vX.html (file unico autonomo)
render/render_mp4.mjs    render deterministico frame per frame + audio dei capitoli + ffmpeg
```

Ogni beat ha un **livello di certezza** visibile a schermo (Misurato / Modello / Ipotesi / Stima)
e un pannello **Approfondisci** con testo esteso e fonti.

## Build

```bash
npm install            # three, esbuild, puppeteer-core
python3 build.py       # -> docs/origins_v0.1.html + docs/index.html + docs/timeline_v0.1.json
```

## Pubblicazione su GitHub Pages

1. Crea il repository `origins` su GitHub e carica il progetto.
2. Settings → Pages → Source: *Deploy from a branch* → branch `main`, cartella `/docs`
   
3. URL: `https://<utente>.github.io/origins/`

## Render MP4 (sul Mac, con GPU)

Requisiti: Node, Google Chrome, ffmpeg (`brew install ffmpeg`).

```bash
node render/render_mp4.mjs --html docs/origins_v0.1.html --w 1920 --h 1080 --fps 30 --preset cinema
# opzioni: --from 30 --to 60 (estratto) · --resume (riprende un render interrotto)
#          --w 3840 --h 2160 (4K) · --stills 20,60,90 (solo fotogrammi di controllo)
```

## Comandi in riproduzione

Spazio: play/pausa · ← →: ±5 s · `i`: approfondisci · `m`: audio · clic sulla timeline: salto al beat.

## Modelli 3D esterni

Le creature dei capitoli 4–5 (e dei successivi) usano modelli glTF di artisti, con licenza Creative Commons.
Registro con autori, licenze, orientamento e animazione: `data/models.py`.

1. Scaricare il modello da Sketchfab in formato **glTF** (zip).
2. `node tools/prep_models.mjs <id> <file.zip>` — semplifica la mesh, converte le texture in WebP,
   comprime con meshopt e scrive `docs/assets/models/<id>.glb`.
3. `python3 build.py` — il modello risulta disponibile, i crediti compaiono in "Fonti" e nella scheda finale.

Se un modello manca, la scena usa il segnaposto procedurale. I modelli si caricano via HTTP:
aprire la pagina da GitHub Pages o da un server locale (`python3 -m http.server -d docs`), non con doppio clic.
