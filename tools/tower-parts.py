"""Cuts the sheet of tower parts (lobby, roof, crane hook, arm, tower section, counterweight, on white) into assets/tower/parts.
   python3 tools/tower-parts.py sheet.png"""
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
a = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(float); out = os.path.join(os.path.dirname(__file__), '..', 'assets', 'tower', 'parts')
al = np.clip((255 - a.min(2) - 34) / 80, 0, 1); rgb = np.where(al[..., None] > 0, (a - 255 * (1 - al[..., None])) / np.maximum(al[..., None], .02), 0); im = np.dstack([np.clip(rgb, 0, 255), al * 255]).astype('uint8')   # white becomes see-through
l, n = nd.label(nd.binary_dilation(al > .3, iterations=4)); H, W = al.shape
B = [(s[1].start + 3, s[0].start + 3, s[1].stop - 3, s[0].stop - 3) for s in nd.find_objects(l) if (s[0].stop - s[0].start) * (s[1].stop - s[1].start) > 3000]; print(B)
row = lambda t: sorted([b for b in B if ((b[1] + b[3]) / 2 < H * .47) == t]); lobby, roof, hook = row(True); arm, mast, weight = row(False)
def cut(b, name): x0, y0, x1, y1 = b; c = Image.fromarray(im[y0:y1, x0:x1]); c.save(os.path.join(out, name + '.webp'), quality=92, method=6); print(name, c.size)
cut((lobby[0] + 2, lobby[1] + 2, lobby[2] - 3, lobby[3] - 4), 'lobby'); cut(roof, 'roof'); cut(hook, 'hook'); cut(weight, 'weight')
def period(s):   # how far apart the zigzag repeats
    s = s - s.mean(0); best = min(range(60, 160), key=lambda p: np.abs(s[p:] - s[:-p]).mean()); return best
x0, y0, x1, y1 = mast; m = im[y0 + 30:y1 - 30, x0:x1]; p = period(m[..., 3].astype(float)); print('mast repeats every', p); q = y0 + 45
Image.fromarray(im[q:q + p, x0:x1]).save(os.path.join(out, 'mast.webp'), quality=95, method=6)
x0, y0, x1, y1 = arm; A = im[y0:y1, x0:x1]; p = period(A[:, 130:-130, 3].astype(float).T); print('arm repeats every', p); c = A.shape[1] // 2
big = np.concatenate([A[:, :c]] + [A[:, c - p:c]] * 4 + [A[:, c:]], 1); Image.fromarray(big).save(os.path.join(out, 'arm.webp'), quality=92, method=6); print('arm', big.shape)
