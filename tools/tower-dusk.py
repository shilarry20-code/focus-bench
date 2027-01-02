"""Cuts the evening scenery sheet into assets/tower/menu: moon, three clouds, the cloud bank, and the skyline in two layers so they can
   move apart.   python3 tools/tower-dusk.py sheet.png"""
import sys, os
import numpy as np, cv2
from PIL import Image
out = os.path.join(os.path.dirname(__file__), '..', 'assets', 'tower', 'menu')
a = np.asarray(Image.open(sys.argv[1]).convert('RGB')).copy(); f = a.astype(float); sat = f.max(2) - f.min(2)
def save(rgb, al, name, k=2): p = Image.fromarray(np.dstack([rgb, al * 255]).clip(0, 255).astype('uint8')); p = p.resize((round(p.width * k), round(p.height * k)), Image.LANCZOS); p.save(os.path.join(out, name + '.webp'), quality=86, method=6); print(name, p.size)
def soft(m): return cv2.GaussianBlur(cv2.erode(m.astype('uint8'), np.ones((3, 3))).astype(float), (0, 0), .7)
def cut(x0, y0, x1, y1, name, k=2, low=20):
    c = f[y0:y1, x0:x1]; m = (sat[y0:y1, x0:x1] > low).astype('uint8'); n, l, s, _ = cv2.connectedComponentsWithStats(m); m = (l == 1 + s[1:, 4].argmax()).astype('uint8'); cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); m = cv2.drawContours(np.zeros_like(m), cs, -1, 1, -1)
    al = soft(m); Y, X = np.where(al > .1); q = np.s_[Y.min():Y.max() + 1, X.min():X.max() + 1]; save(c[q], al[q], name, k)
cut(50, 25, 300, 265, 'moon', 2, 40); cut(320, 55, 715, 235, 'puff-a'); cut(742, 72, 976, 217, 'puff-b'); cut(1004, 104, 1336, 184, 'puff-c'); cut(50, 275, 1328, 425, 'bank', 1.5)
# the skyline: the dark front row, then the pale back row carried on down behind it
x0, x1, y0, y1 = 52, 1325, 458, 729; c = f[y0:y1, x0:x1]; dark = (c[..., 0] < 125) & (c.min(2) < 125); S = sat[y0:y1, x0:x1]; yel = (c[..., 0] > 190) & (c[..., 2] < 150)
front = cv2.morphologyEx((dark | yel).astype('uint8'), cv2.MORPH_CLOSE, np.ones((5, 5))); n, l, s, _ = cv2.connectedComponentsWithStats(front); front = (l == 1 + s[1:, 4].argmax()).astype('uint8'); front = cv2.morphologyEx(front, cv2.MORPH_OPEN, np.ones((2, 2))); front[100:132, 1228:1252] *= (c[100:132, 1228:1252, 0] < 125).astype('uint8'); front *= ((c.min(2) < 120) | yel).astype('uint8')   # one window there belongs to the back row
save(c, soft(front), 'city-front', 1.5)
back = ((S > 22) & (c[..., 0] > 130) & ~(cv2.dilate(front, np.ones((7, 7))) > 0)).astype('uint8'); back = cv2.morphologyEx(back, cv2.MORPH_OPEN, np.ones((2, 2))); H, W = back.shape; top = np.where(back.any(0), back.argmax(0), H)
seen = top < H; xs = np.arange(W); top = np.where(seen, top, np.interp(xs, xs[seen], top[seen])); gap = ~seen
for s0, e0 in zip(*(lambda e: (e[::2], e[1::2]))(np.flatnonzero(np.diff(np.r_[0, gap.astype(int), 0])))): top[s0:e0] = max(top[max(0, s0 - 2)], top[min(W - 1, e0 + 1)])
mask = (np.arange(H)[:, None] >= top[None]).astype('uint8'); mauve = np.median(c[back > 0], 0); paint = np.where((back > 0)[..., None] & (cv2.erode(back, np.ones((3, 3))) > 0)[..., None], c, mauve + cv2.GaussianBlur(np.random.default_rng(5).normal(0, 6, (H, W)), (0, 0), .9)[..., None])
save(paint, soft(mask), 'city-back', 1.5)
