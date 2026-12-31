"""Cuts a sheet of six floors (three across, two down, on white) into assets/tower/floors.
   python3 tools/tower-floors.py sheet.png "Pizza kitchen" "Penthouse" ...   (names as in TB_FLOORS, in reading order)"""
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
src, names = sys.argv[1], sys.argv[2:]
im = Image.open(src).convert('RGB'); a = np.asarray(im).astype(int); m = nd.binary_closing(a.min(2) < 170, iterations=3); l, n = nd.label(m)
B = [(s[1].start, s[0].start, s[1].stop, s[0].stop) for s in nd.find_objects(l) if s[1].stop - s[1].start > im.width * .15]
B.sort(key=lambda b: (round(b[1] / (im.height * .25)), b[0])); assert len(B) == len(names) == 6, B
out = os.path.join(os.path.dirname(__file__), '..', 'assets', 'tower', 'floors')
for (x0, y0, x1, y1), nm in zip(B, names):
    c = im.crop((x0 + 2, y0 + 2, x1 - 2, y1 - 2)); c.save(os.path.join(out, nm.lower().replace('’', '').replace(' ', '-') + '.webp'), quality=90, method=6); print(nm, c.size, round(c.width / c.height, 2))
