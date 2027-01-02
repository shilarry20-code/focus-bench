"""Cuts the town map sheet into assets/tower/town. Also flattens the cream block's two walls and paints them in the
   six floor colors (one row each, left wall then right), which the map stretches to draw your towers.   python3 tools/tower-town.py sheet.png"""
import sys, os
import numpy as np, cv2
from PIL import Image
out = os.path.join(os.path.dirname(__file__), '..', 'assets', 'tower', 'town'); os.makedirs(out, exist_ok=True)
a = np.asarray(Image.open(sys.argv[1]).convert('RGB')).copy(); f = a.astype(float); sat = f.max(2) - f.min(2); CREAM = ('block', 'clock')
BOX = {'hq': (60, 20, 262, 500), 'roof': (680, 45, 950, 262), 'lot': (1010, 65, 1318, 262), 'house-a': (288, 335, 430, 485), 'house-b': (438, 335, 582, 485), 'house-c': (592, 335, 733, 485), 'flats': (745, 282, 890, 486),
  'shop': (900, 325, 1060, 486), 'teal': (1068, 308, 1198, 486), 'clock': (1218, 295, 1312, 486), 'tree': (100, 560, 215, 712), 'pine': (322, 528, 434, 714), 'trees': (512, 562, 656, 714), 'park': (700, 566, 942, 718), 'car': (976, 590, 1120, 710), 'boat': (1178, 556, 1300, 706)}
for n, (x0, y0, x1, y1) in BOX.items():
    c = f[y0:y1, x0:x1]; S, D = sat[y0:y1, x0:x1], c.min(2); m = ((S > (19 if n in CREAM else 26 if n == 'boat' else 40)) | (D < (150 if n in ('boat', 'car', 'pine', 'trees', 'tree') else 192))).astype('uint8'); m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((3, 3))); k, l, s, _ = cv2.connectedComponentsWithStats(m); m = (l == 1 + s[1:, 4].argmax()).astype('uint8')
    if n != 'lot': cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); m = cv2.drawContours(np.zeros_like(m), cs, -1, 1, -1)
    # take off the white around it: from the outside in, as long as it's pale and has no color, and the same in any gap it fills (fences, the crane)
    s2 = c.max(2) - D; pale = (D > (238 if n in CREAM else 198)) & (s2 < (9 if n in CREAM else 20)); low = np.arange(len(m))[:, None] > len(m) * .62; pale |= low & (D > 140) & (s2 < 18) & (n not in ('clock', 'lot', 'hq', 'park', 'roof'))   # and its shadow on the sheet
    gap = (D > 232) & (s2 < 12) if n in ('lot', 'hq', 'roof') else np.zeros_like(pale); m[cv2.morphologyEx(gap.astype('uint8'), cv2.MORPH_OPEN, np.ones((2, 2))) > 0] = 0
    for _ in range(14): m[(cv2.erode(m, np.ones((3, 3)), borderValue=0) == 0) & pale] = 0
    m = cv2.erode(m, cv2.getStructuringElement(cv2.MORPH_CROSS, (3, 3)), borderValue=0) if n not in ('lot',) else m
    # the pixels along the edge take their color from just inside, so none of the white is left mixed in
    from scipy import ndimage as nd
    core = cv2.erode(m, np.ones((3, 3)), borderValue=0) > 0; ix = nd.distance_transform_edt(~core, return_indices=True, return_distances=False); c = np.where(core[..., None], c, c[tuple(ix)]) if n != 'lot' else c
    if n == 'roof': m[11:46, 134:138] = 1; c[29:46, 134:136] = (190, 168, 158); c[29:46, 136:138] = (150, 122, 110)   # the flag's pole is too pale to survive that
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((2, 2))); al = cv2.GaussianBlur(cv2.erode(m, np.ones((2, 2))).astype(float), (0, 0), .6); Y, X = np.where(al > .15); q = np.s_[Y.min():Y.max() + 1, X.min():X.max() + 1]
    Image.fromarray(np.dstack([c, al * 255])[q].clip(0, 255).astype('uint8')).save(os.path.join(out, n + '.webp'), quality=90, method=6); print(n, x0 + X.min(), y0 + Y.min(), X.max() - X.min() + 1, Y.max() - Y.min() + 1)
COL = ['#e79a5b', '#d9584a', '#6d8fb3', '#5f9f62', '#d670a0', '#8368b3']   # Homes, Food, Work, Nature, Fun, Odd, as in gmtower.js
walls = []
for q, shade in [([[358, 114], [477, 178], [477, 254], [358, 193]], 1.06), ([[478, 178], [596, 114], [596, 193], [478, 254]], .84)]:
    w = cv2.warpPerspective(a, cv2.getPerspectiveTransform(np.float32(q), np.float32([[0, 0], [240, 0], [240, 160], [0, 160]])), (240, 160), flags=cv2.INTER_CUBIC).astype(float); pane = cv2.GaussianBlur(cv2.dilate(((w.max(2) - w.min(2)) > 62).astype('uint8'), np.ones((3, 3))).astype(float), (0, 0), .8)[..., None]; lum = w.mean(2, keepdims=True); lum /= np.median(lum); walls.append((w, pane, lum * shade))
rows = [np.concatenate([w * p + np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)]) * l * (1 - p) for w, p, l in walls], 1) for c in COL]
im = Image.fromarray(np.concatenate(rows, 0).clip(0, 255).astype('uint8')); im.save(os.path.join(out, 'walls.webp'), quality=92, method=6); print('walls', im.size)
