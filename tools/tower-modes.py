"""Cuts the top four rooms (Climb, Skyline, Battle, Back down, stacked on white) into assets/tower/menu, with the parts that move
   in their own pictures. Same shape as tower-menu.py: 624 by 160, the right 336 keeps its shape.   python3 tools/tower-modes.py rooms.png"""
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
out = os.path.join(os.path.dirname(__file__), '..', 'assets', 'tower', 'menu')
im = Image.open(sys.argv[1]).convert('RGB'); a = np.asarray(im).astype(float); ink = a.min(2) < 226
def runs(m, least): e = np.flatnonzero(np.diff(np.r_[0, m.astype(int), 0])); return [(s, t) for s, t in zip(e[::2], e[1::2]) if t - s > least]
x0, x1 = runs(ink.mean(0) > .6, 300)[0]; rows = runs(ink[:, x0:x1].mean(1) > .9, 60); print(x0, x1, rows); assert len(rows) == 4
rng = np.random.default_rng(2)
def save(p, name): Image.fromarray(np.clip(p, 0, 255).astype('uint8')).save(os.path.join(out, name + '.webp'), quality=90, method=6)
def lift(r, name, X0, Y0, X1, Y1, lo=12):   # takes one thing off the wall (numbers are in the 336 by 160 part) and fills in behind it
    x, X, y, Y = (X0 + 288) * 2, (X1 + 288) * 2, Y0 * 2, Y1 * 2; w = np.linspace(0, 1, X - x)[None, :, None]; L, R = r[y:Y, x - 8:x].mean(1)[:, None], r[y:Y, X:X + 8].mean(1)[:, None]
    L, R = nd.gaussian_filter1d(L, 2, axis=0), nd.gaussian_filter1d(R, 2, axis=0); bg = L * (1 - w) + R * w; box = r[y:Y, x:X]; d = np.abs(box - bg).max(2); al = np.clip((d - lo) / 22, 0, 1)
    save(np.dstack([box, al * 255]), name); r[y:Y, x:X] = bg + nd.gaussian_filter(rng.normal(0, 4, bg.shape[:2]), .8)[..., None]; print(name, X0, Y0, X1 - X0, Y1 - Y0)
for (t, b), name in zip(rows, ['climb', 'sky', 'battle', 'down']):
    t, b, l, q = t + 2, b - 2, x0 + 2, x1 - 2; h = (q - l) / 3.9; m = (t + b) / 2; h = min(h, b - t)
    r = np.asarray(im.resize((1248, 320), Image.LANCZOS, box=(l, m - h / 2, q, m + h / 2))).astype(float).copy()
    if '--raw' in sys.argv: save(r, 'raw-' + name); continue
    PARTS = {'climb': [('cloud-a', -7, 9, 38, 77), ('cloud-b', 44, 9, 97, 55), ('cloud-c', 97, 9, 132, 70), ('cloud-d', 239, 9, 293, 66)], 'battle': [('stack', 173, 65, 211, 120)], 'down': [('arrow', 103, 32, 155, 110)]}
    for p in PARTS.get(name, []): lift(r, *p)
    if name == 'sky':       # the lit windows, so they can go on and off
        yel = (r[..., 0] > 190) & (r[..., 1] > 150) & (r[..., 2] < 120); yel[:, :576 + 30] = 0; yel = nd.binary_opening(yel, iterations=2); X = np.arange(1248)[None, :]; lb, n = nd.label(yel); keep = np.zeros_like(yel)
        for i, s in enumerate(nd.find_objects(lb)):
            if s[0].stop - s[0].start < 30 and s[1].stop - s[1].start < 24: keep |= lb == i + 1
        al = nd.gaussian_filter(nd.binary_dilation(keep, iterations=2).astype(float), .7); k = al[..., None]
        for part, (u, v) in {'lit-a': (0, .5), 'lit-b': (.5, 1)}.items(): c = nd.label(keep)[0] % 2 == (part == 'lit-b'); g = nd.gaussian_filter(nd.binary_dilation(c & keep, iterations=2).astype(float), .7); save(np.dstack([r, g * 255])[:, 576:], part)
        r = r * (1 - k) + np.array([74, 60, 62]) * k
    save(r, name)
