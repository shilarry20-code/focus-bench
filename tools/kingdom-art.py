"""Kingdom art: turns the Gemini PNGs (Kingdom-art/) into the WebP files the game loads (assets/kingdom/).
Each image is shrunk to about the largest size it is shown at, so the game stays light.
Run: python3 tools/kingdom-art.py <path to Kingdom-art> """
import os, sys, glob
from PIL import Image
SRC, OUT = sys.argv[1], os.path.join(os.path.dirname(__file__), '..', 'assets', 'kingdom')
# folder or file -> (max width, max height)
SIZE = {'advisors': (520, 760), 'court': (420, 640), 'guards': (560, 640), 'events': (1100, 620), 'backgrounds': (1600, 900),
  'backgrounds/start-screen-bg.png': (1920, 1080), 'backgrounds/ocean-deep.png': (512, 512),
  'gui/box-text.png': (1000, 300), 'gui/top-bar.png': (1600, 180), 'gui/side-panel.png': (420, 870), 'gui/panel-parchment.png': (900, 456),
  'gui/portrait-frame.png': (320, 320), 'gui/mapbtn-normal.png': (140, 140), 'gui/mapbtn-hover.png': (140, 140), 'gui/seal-decree.png': (300, 346),
  'gui/plaque-normal.png': (480, 220), 'gui/plaque-on.png': (480, 220), 'gui': (760, 130), 'icons': (112, 112), 'props': (320, 320), 'props/wax-pressed.png': (360, 386), 'props/wax-soft.png': (330, 294),
  'villagers': (420, 300), 'troops': (700, 420), 'battle': (640, 820), 'map/valley-edge.png': (1600, 900), 'map/map-fog.png': (1214, 406), 'map/hexgrid-test.png': None, 'map': (480, 600)}
SKIP = {'map/hexgrid-test.png', 'map/map-castle.png', 'map/map-town.png', 'map/map-village.png'}
total = 0
for f in sorted(glob.glob(os.path.join(SRC, '**', '*.png'), recursive=True)):
    rel = os.path.relpath(f, SRC).replace(os.sep, '/')
    if rel in SKIP: continue
    key = rel if rel in SIZE else next((k for k in sorted(SIZE, key=len, reverse=True) if rel.startswith(k + '/')), None)
    im = Image.open(f); im = im.convert('RGBA') if im.mode in ('RGBA', 'LA', 'P') else im.convert('RGB')
    if key and SIZE[key]: im.thumbnail(SIZE[key], Image.LANCZOS)
    dst = os.path.join(OUT, rel[:-4] + '.webp'); os.makedirs(os.path.dirname(dst), exist_ok=True)
    im.save(dst, 'WEBP', quality=82, method=4)
    total += os.path.getsize(dst)
print(f'{total / 1e6:.1f} MB')

# portraits: a square off the top of each advisor's neutral sprite (side = a fraction of the sprite's height, centred
# on the head), set inside the portrait frame's opening
import numpy as np
FR = {'aldric': .30, 'coin': .30, 'maren': .27, 'vex': .29, 'hesta': .27}
frame_png = os.path.join(SRC, 'gui', 'portrait-frame.png')
frame = Image.open(frame_png).convert('RGBA') if os.path.exists(frame_png) else None
for n, f in FR.items():
    if frame is None or not os.path.exists(os.path.join(SRC, 'advisors', n + '-neutral.png')): continue
    im = Image.open(os.path.join(SRC, 'advisors', n + '-neutral.png')).convert('RGBA'); a = np.array(im)[:, :, 3]
    side = int(f * im.height); top = int(np.where(a.max(1) > 128)[0][0]) - int(side * .06)
    band = a[max(0, top):top + side]; cx = int((band.sum(0) * np.arange(a.shape[1])).sum() / max(1, band.sum()))
    sq = Image.new('RGBA', (side, side), (58, 72, 92, 255)); crop = im.crop((cx - side // 2, top, cx + side // 2, top + side))
    sq.alpha_composite(crop.resize((side, side)))
    out = frame.copy(); inner = sq.resize((846 - 102, 844 - 99), Image.LANCZOS); out.alpha_composite(inner, (102, 99))
    out.thumbnail((160, 160), Image.LANCZOS); out.save(os.path.join(OUT, 'portrait-' + n + '.webp'), 'WEBP', quality=86, method=4)

# the sizes of the source art, so the game can place each sprite before it loads. A zip may hold only part of the art
# (say Part 3's), so the sizes already known are kept for every picture still in assets/kingdom.
import re, json
ART_JS = os.path.join(os.path.dirname(__file__), '..', 'js', 'gmkingart.js')
sizes = {}
if os.path.exists(ART_JS):
    m = re.search(r'size: (\{.*\})\};', open(ART_JS).read())
    if m: sizes = {k: v for k, v in json.loads(m.group(1)).items() if os.path.exists(os.path.join(OUT, k + '.webp'))}
for f in sorted(glob.glob(os.path.join(SRC, '**', '*.png'), recursive=True)):
    rel = os.path.relpath(f, SRC).replace(os.sep, '/')[:-4]
    if rel + '.png' in SKIP: continue
    w, h = Image.open(f).size; sizes[rel] = [w, h]
sizes = dict(sorted(sizes.items()))
with open(ART_JS, 'w') as fh:
    fh.write('/* Kingdom art: where it lives and the size each picture was drawn at (made by tools/kingdom-art.py) */\n')
    fh.write("const KGA = {base: 'assets/kingdom/', size: " + json.dumps(sizes, separators=(',', ':')) + '};\n')
