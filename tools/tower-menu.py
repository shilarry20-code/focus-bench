"""Cuts the menu's four rooms (stacked on white) into assets/tower/menu, with the parts that move in their own pictures.
   python3 tools/tower-menu.py rooms.png
   Each room's a 624 by 160 picture. The game keeps the right 336 at its real shape and stretches the empty wall on the left."""
import sys, os
import numpy as np
from PIL import Image
out = os.path.join(os.path.dirname(__file__), '..', 'assets', 'tower', 'menu')
a = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(float); ink = a.min(2) < 235
def runs(m, least): e = np.flatnonzero(np.diff(np.r_[0, m.astype(int), 0])); return [(s, t) for s, t in zip(e[::2], e[1::2]) if t - s > least]
x0, x1 = runs(ink.mean(0) > .6, 300)[0]; rows = runs(ink[:, x0:x1].mean(1) > .9, 60); assert len(rows) == 4, rows
big = lambda im: im.resize((im.width * 2, im.height * 2), Image.LANCZOS)
def save(p, name): im = big(Image.fromarray(np.clip(p, 0, 255).astype('uint8'))); im.save(os.path.join(out, name + '.webp'), quality=90, method=6); print(name, im.size)
for (t, b), name in zip(rows, ['play', 'how', 'towers', 'set']):
    m = (t + b) // 2; c = (x0 + x1) // 2; r = a[m - 80:m + 80, c - 312:c + 312].copy(); ox, oy = c - 312, m - 80
    if name == 'play':     # the pink block on its hook: lifted off, and the wall behind it filled in from both sides
        X0, X1, Y0, Y1 = 825 - ox, 861 - ox, 100 - oy, 160 - oy; w = np.linspace(0, 1, X1 - X0)[None, :, None]
        L, R = r[Y0:Y1, X0 - 4:X0].mean(1)[:, None], r[Y0:Y1, X1:X1 + 4].mean(1)[:, None]; bg = L * (1 - w) + R * w; box = r[Y0:Y1, X0:X1]
        al = np.clip((np.abs(box - bg).max(2) - 16) / 26, 0, 1); save(np.dstack([box, al * 255]), 'block'); print('block at', X0 - 288, Y0)
        r[Y0:Y1, X0:X1] = bg + np.random.default_rng(1).normal(0, 1.6, bg.shape[:2])[..., None]
    if name == 'towers':   # the two doors
        for n, l, q in [('door-l', 800, 853), ('door-r', 853, 905)]: save(r[429 - oy:538 - oy, l - ox:q - ox], n); print(n, 'at', l - ox - 288, 429 - oy, q - l, 109)
    if name == 'how': print('lamp', 845 - ox - 288, 280 - oy)
    if name == 'set': print('bulb', 845 - ox - 288, 610 - oy)
    save(r, name)
