"""Unisce i pezzi video registrati a parte, aggiunge la schermata dei crediti e la colonna sonora.
Uso: python3 render/assemble.py <cartella pezzi> <timeline.json> <uscita.mp4>"""
import json, subprocess, sys, tempfile, textwrap
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

parts_dir, data, out = Path(sys.argv[1]), json.loads(Path(sys.argv[2]).read_text()), Path(sys.argv[3])
W, H, FPS, CARD_S = 1280, 720, 30, 8
tmp = Path(tempfile.mkdtemp())
run = lambda *a: subprocess.run(['ffmpeg', '-v', 'error', '-y', *a], check=True)

# crediti (le licenze CC BY richiedono l'attribuzione anche nel video)
def names(items):
    return ' · '.join(dict.fromkeys(f"{c.get('species') or c.get('title')}: {c['author']} ({c['license']})" for c in items))
sound = data['soundtrack']['credits']
blocks = [('Modelli 3D', names(data['credits'])), ('Fotografie', names(data['photo_credits'])),
          ('Texture', names(data['texture_credits'])),
          ('Audio', 'VSCO 2 CE (CC0) · ESC-50 (CC BY-NC): ' + ', '.join(dict.fromkeys(f"{c['author']} ({c['license']})" for c in sound)))]
font = lambda n: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', n)
def card(size):
    im = Image.new('RGB', (W, H), 'black'); d = ImageDraw.Draw(im)
    y = 24; d.text((W / 2, y), f"ORIGINS · v{data['meta']['version']} · uso non commerciale", font=font(size + 6), fill='#e8dcc0', anchor='ma'); y += size * 3
    for head, body in blocks:
        d.text((40, y), head, font=font(size + 2), fill='#c9a86a'); y += int(size * 1.6)
        for line in textwrap.wrap(body, int((W - 80) / (size * 0.56))):
            d.text((40, y), line, font=font(size), fill='#bbb'); y += int(size * 1.3)
        y += size // 2
    return im, y
for size in range(15, 7, -1):
    im, height = card(size)
    if height <= H: break
assert height <= H, 'i crediti non stanno in una schermata'
im.save(tmp / 'card.png')
run('-loop', '1', '-framerate', str(FPS), '-t', str(CARD_S), '-i', str(tmp / 'card.png'),
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', str(tmp / 'card.mp4'))

parts = sorted(parts_dir.glob('part_*.mp4'))
(tmp / 'list.txt').write_text(''.join(f"file '{p.resolve()}'\n" for p in [*parts, tmp / 'card.mp4']))
run('-f', 'concat', '-safe', '0', '-i', str(tmp / 'list.txt'), '-c', 'copy', str(tmp / 'video.mp4'))

start, tracks = 0, []
for c in data['chapters']:
    f = data['soundtrack']['files'].get(c['id'])
    if f: tracks.append((Path('docs') / f, start))
    start += c['duration_s']
total = start + CARD_S
inputs = [x for f, _ in tracks for x in ('-i', str(f))]
delayed = ';'.join(f"[{i}]adelay={round(s * 1000)}:all=1[a{i}]" for i, (_, s) in enumerate(tracks))
mix = ''.join(f'[a{i}]' for i in range(len(tracks))) + f"amix=inputs={len(tracks)}:normalize=0,volume={data['soundtrack']['gain']}"
run(*inputs, '-filter_complex', f'{delayed};{mix}', str(tmp / 'audio.wav'))
run('-i', str(tmp / 'video.mp4'), '-i', str(tmp / 'audio.wav'), '-c:v', 'copy',
    '-af', f'loudnorm=I=-18:TP=-1.5:LRA=14,apad', '-ar', '48000', '-c:a', 'aac', '-b:a', '192k',
    '-t', str(total), '-movflags', '+faststart', str(out))
print(out, f'{len(parts)} pezzi', f'{out.stat().st_size / 1e6:.0f} MB')
