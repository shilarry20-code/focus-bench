"""Puts Tower's small pictures together, so the game asks for a few big files and not hundreds of little ones.
   assets/tower/people/*.webp   -> assets/tower/faces/<n>.webp, 12 to a picture, in the order of TS_FACES (js/gmtowworld.js)
   assets/tower/street/<land>/* -> assets/tower/streets/<land>.webp, and where each piece is goes in js/gmtowcuts.js
   Run it after tower-people.py or tower-street.py. The single files are only what these are made from; the game doesn't load them."""
import glob, json, os, re
from PIL import Image
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); A = os.path.join(R, 'assets/tower')
for d in ('faces', 'streets'): os.makedirs(os.path.join(A, d), exist_ok=True)
def old(out, srcs): return not os.path.exists(out) or os.path.getmtime(out) < max(map(os.path.getmtime, srcs))   # only what has changed is saved again
keys = re.findall(r"'(\w+)'", re.search(r'TS_FACES = \[(.*?)\]', open(os.path.join(R, 'js/gmtowworld.js'), encoding='utf-8').read(), re.S)[1])
for n in range(0, len(keys), 12):
    if not old(f'{A}/faces/{n // 12}.webp', [f'{A}/people/{k}.webp' for k in keys[n:n + 12]]): continue
    o = Image.new('RGBA', (800, 600))
    for i, k in enumerate(keys[n:n + 12]): o.paste(Image.open(f'{A}/people/{k}.webp').convert('RGBA'), (i % 4 * 200, i // 4 * 200))
    o.save(f'{A}/faces/{n // 12}.webp', quality=90, method=6)
cuts = {}
for d in sorted(glob.glob(f'{A}/street/*/')):
    land = os.path.basename(d[:-1]); L = sorted(((Image.open(f).convert('RGBA'), os.path.basename(f)[:-5]) for f in glob.glob(d + '*.webp')), key=lambda p: (-p[0].height, p[1])); x = y = h = 0; at = {}
    for im, k in L:
        if x + im.width > 1400: x, y, h = 0, y + h + 4, 0
        at[k] = [x, y, im.width, im.height]; x += im.width + 4; h = max(h, im.height)
    cuts[land] = at
    if not old(f'{A}/streets/{land}.webp', glob.glob(d + '*.webp')): continue
    o = Image.new('RGBA', (max(a[0] + a[2] for a in at.values()), y + h))
    for im, k in L: o.paste(im, tuple(at[k][:2]))
    o.save(f'{A}/streets/{land}.webp', quality=92, method=6)
open(os.path.join(R, 'js/gmtowcuts.js'), 'w', encoding='utf-8').write('/* Where each street piece is in assets/tower/streets/<land>.webp: [x, y, w, h]. Made by tools/tower-pack.py, not by hand */\nconst TS_CUTS = {\n' + ',\n'.join(f'  {k}: {json.dumps(v)}' for k, v in cuts.items()) + '\n};\n')
print(len(keys), 'faces', {k: len(v) for k, v in cuts.items()})
