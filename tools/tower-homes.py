"""Cuts a sheet of wide floors (stacked on white) into assets/tower/menu, one picture each.   python3 tools/tower-homes.py sheet.png home   (or under, for the basements)
   The last word is what to call them: home-0, home-1 and so on, top to bottom."""
import sys, os
import numpy as np
from PIL import Image
out = os.path.join(os.path.dirname(__file__), '..', 'assets', 'tower', 'menu')
im = Image.open(sys.argv[1]).convert("RGB"); a = np.asarray(im).astype(float); ink = a.min(2) < 225
def runs(m, least): e = np.flatnonzero(np.diff(np.r_[0, m.astype(int), 0])); return [(int(s), int(t)) for s, t in zip(e[::2], e[1::2]) if t - s > least]
x0, x1 = runs(ink.mean(0) > .6, 300)[0]; rows = runs(ink[:, x0:x1].mean(1) > .9, 50); print(x0, x1, rows)
for i, (t, b) in enumerate(rows):
    p = im.crop((x0 + 2, t + 2, x1 - 2, b - 2)); p = p.resize((1100, round(1100 * p.height / p.width)), Image.LANCZOS); p.save(os.path.join(out, f'{sys.argv[2]}-{i}.webp'), quality=86, method=6); print(i, p.size)
