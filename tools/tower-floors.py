"""Cuts a sheet of six floors (three across, two down, on white) into assets/tower/floors.
   Then add the country to TS_DRAWN in js/gmtowworld.js.
   python3 tools/tower-floors.py sheet.png "Pizza kitchen" "Penthouse" ...   (names as in TB_FLOORS, in reading order)"""
import sys, os, unicodedata
import numpy as np
from PIL import Image
from scipy import ndimage as nd
src, names = sys.argv[1], sys.argv[2:]
im = Image.open(src).convert('RGB'); a = np.asarray(im).astype(int); bg = int(np.median(a[:12].min(2)))   # some sheets come back a little gray
m = nd.binary_closing(a.min(2) < min(238, bg - 9), iterations=3); l, n = nd.label(m)
B = [(s[1].start, s[0].start, s[1].stop, s[0].stop) for s in nd.find_objects(l) if s[1].stop - s[1].start > im.width * .15]
B.sort(key=lambda b: (round(b[1] / (im.height * .25)), b[0])); assert len(B) == len(names), B
out = os.path.join(os.path.dirname(__file__), '..', 'assets', 'tower', 'floors')
for (x0, y0, x1, y1), nm in zip(B, names):
    # where the ceiling sticks out past the walls, trim back to the walls
    mid = a[y0 + (y1 - y0) // 5: y1 - (y1 - y0) // 5].min(2)
    white = lambda x: (mid[:, x] > min(243, bg - 5)).mean() > .03   # log ends and the like leave gaps too
    x0 += 2; x1 -= 2
    while white(x0): x0 += 1
    while white(x1 - 1): x1 -= 1
    # the sheet's shadow under the bottom beam and beside the walls is gray, and the beam is brown
    col = lambda v: np.median(v.max(-1) - v.min(-1)); xm = slice(x0 + 20, x1 - 20)
    while col(a[y1 - 1, xm]) < 34: y1 -= 1
    while col(a[y0, xm]) < 34: y0 += 1
    side = lambda x: np.percentile(np.abs(a[y0 + 30:y1 - 30, x] - a[y0 + 30:y1 - 30, x + (4 if x < (x0 + x1) / 2 else -4)]).max(1), 75) > 22   # not the same color as a little further in
    for _ in range(6):
        if side(x0): x0 += 1
        if side(x1 - 1): x1 -= 1
    c = im.crop((x0 + 5, y0 + 4, x1 - 5, y1 - 6));
    if c.width > 430: c = c.resize((400, round(c.height * 400 / c.width)), Image.LANCZOS)   # a room drawn on its own
    c.save(os.path.join(out, ''.join(ch for ch in unicodedata.normalize('NFD', nm.lower()) if not unicodedata.combining(ch)).replace('’', '').replace(' ', '-') + '.webp'), quality=90, method=6); print(nm, c.size, round(c.width / c.height, 2))
