"""Gemini sometimes puts every piece in its own gray box with white lines between. This turns all of it into one white sheet,
   for tower-street.py or tower-people.py to cut: tower-unbox.py sheet.png out.png"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
a = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(float); g = a.min(2); H, W = g.shape
line = nd.binary_opening(g > 251, np.ones((1, W // 8))) & nd.binary_closing(g > 251, np.ones((9, 1))) | nd.binary_opening(g > 251, np.ones((H // 5, 1)))
l, n = nd.label(~nd.binary_dilation(line, iterations=2)); o = np.full_like(a, 255)
for i, s in enumerate(nd.find_objects(l)):
    b = a[s]
    if b.shape[0] < H * .15 or b.shape[1] < W * .1: continue
    h, w = b.shape[:2]; yy, xx = np.mgrid[:h, :w]; sat = b.max(2) - b.min(2); bg = (b.min(2) > 222) & (sat < 12); bg = bg & ~nd.binary_dilation(~bg, iterations=14)
    F = lambda m: np.stack([np.ones(m.sum()), yy[m] / h, xx[m] / w, (yy[m] / h) ** 2, (xx[m] / w) ** 2, yy[m] * xx[m] / h / w], 1)   # the box's own shading
    al = np.ones_like(bg); M = F(al)
    for c in range(3): o[s][..., c] = np.minimum(255, b[..., c] * 255 / (M @ np.linalg.lstsq(F(bg), b[..., c][bg], rcond=None)[0]).reshape(h, w))
Image.fromarray(o.astype('uint8')).save(sys.argv[2]); print(n, 'boxes')
