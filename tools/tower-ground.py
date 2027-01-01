"""Cuts the street and the soil into assets/tower/menu. The soil comes out as a tile that repeats both ways: its own mirror image beside
   it, and a wavy top edge that joins the one above. The roots come off, since they only make sense near the top.
   python3 tools/tower-ground.py sheet.png"""
import sys, os
import numpy as np, cv2
from PIL import Image
out = os.path.join(os.path.dirname(__file__), '..', 'assets', 'tower', 'menu'); rng = np.random.default_rng(6)
a = np.asarray(Image.open(sys.argv[1]).convert('RGB')).copy(); f = a.astype(float)
def save(p, name, k): p = Image.fromarray(np.clip(p, 0, 255).astype('uint8')); p = p.resize((round(p.width * k), round(p.height * k)), Image.LANCZOS); p.save(os.path.join(out, name + '.webp'), quality=86, method=6); print(name, p.size)
# the street: everything standing on the sidewalk, and the sidewalk squared off at the ends
x0, x1, y0, y1 = 102, 1276, 78, 337; c = f[y0:y1, x0:x1]; m = ((c.max(2) - c.min(2) > 30) | (c.min(2) < 110)).astype('uint8'); m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((2, 2))); n, l, s, _ = cv2.connectedComponentsWithStats(m); m = np.isin(l, 1 + np.flatnonzero(s[1:, 4] > 60)).astype('uint8')
al = cv2.GaussianBlur(cv2.erode(m, np.ones((2, 2))).astype(float), (0, 0), .6); al[298 - y0:] = 1; save(np.dstack([c, al * 255]), 'street', 1.6)
# the soil
t = a[447:690, 118:1258].copy(); g = t.astype(float); H, W = t.shape[:2]; yy, xx = np.mgrid[:H, :W]
root = (xx > 680) & (xx < 880) & (yy < 82) & (g[..., 0] - g[..., 2] > 62) & (g[..., 0] > 118); root = cv2.dilate(root.astype('uint8'), np.ones((9, 9))) * ((xx > 675) & (xx < 885) & (yy < 84)).astype('uint8'); t = cv2.inpaint(t, root * 255, 5, cv2.INPAINT_TELEA).astype(float); t += (root[..., None] * cv2.GaussianBlur(rng.normal(0, 7, (H, W)), (0, 0), .8)[..., None])
low = np.median(t[-12:, 30:200].reshape(-1, 3), 0) + cv2.GaussianBlur(rng.normal(0, 7, (H, W)), (0, 0), .8)[..., None]; w = 15 + 9 * np.cos(np.arange(W) / W * np.pi * 3) + 3 * np.cos(np.arange(W) / W * np.pi * 7); d = yy - w[None]
t *= 1 - .28 * np.exp(-np.clip(d, 0, None) / 3)[..., None] * (d >= 0)[..., None]; k = np.clip(.5 - d, 0, 1)[..., None]; t = t * (1 - k) + low * k
row = np.concatenate([t, t[:, ::-1]], 1); save(np.concatenate([row, np.roll(row, 760, 1)], 0), 'soil', 1.2)   # every second row is slid along, so the same things don't stack up
