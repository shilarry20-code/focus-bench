"""Cuts a sheet of street pieces or landmarks (on plain white) into assets/tower/street/<country>.
   python3 tools/tower-street.py sheet.png us rowhouse flats ... watertank* ...   names in reading order; - skips a piece, and a *
   means the sheet shows through it (legs, arches, spokes), so those gaps are cut out too; a + means it's pale gray itself, a % that it's brightly colored all over, a ! that it's a plain building nearly as white as the sheet. --rows 3 if there aren't three rows"""
import sys, os
import numpy as np, cv2
from PIL import Image
from scipy import ndimage as nd
A = sys.argv[1:]; R = 3
if '--rows' in A: i = A.index('--rows'); R = int(A[i + 1]); del A[i:i + 2]
src, land, names = A[0], A[1], A[2:]; out = os.path.join(os.path.dirname(__file__), '..', 'assets', 'tower', 'street', land); os.makedirs(out, exist_ok=True)
a = np.asarray(Image.open(src).convert('RGB')).astype(float); H, W = a.shape[:2]; bg = np.median(np.concatenate([a[:8].reshape(-1, 3), a[-8:].reshape(-1, 3)]), axis=0); d = np.abs(a - bg).max(2); sat = a.max(2) - a.min(2); C = (len(names) + R - 1) // R
m = ((d > 26) | (sat > 18)).astype('uint8'); m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((3, 3))); l, n = nd.label(m); obj = nd.find_objects(l)
# every piece belongs to the cell its middle is in, so loose bits stay with it
cell = {}
for i, o in enumerate(obj):
    if (l[o] == i + 1).sum() < 40: continue
    cy, cx = (o[0].start + o[0].stop) / 2, (o[1].start + o[1].stop) / 2; cell.setdefault((int(cy / H * R), int(cx / W * C)), []).append(i + 1)
if '@' in names[0]:   # name@x,y: when the sheet ignored the grid, each piece is whatever is at that spot
    at = [tuple(map(int, n.split('@')[1].split(','))) for n in names]; names = [n.split('@')[0] for n in names]; big = np.where(np.isin(l, 1 + np.where(nd.sum(m, l, range(1, n + 1)) > 600)[0]), l, 0); near = big[tuple(nd.distance_transform_edt(big == 0, return_indices=True, return_distances=False))]; cell = {(0, i): [near[y, x]] for i, (x, y) in enumerate(at)}; used = {c[0] for c in cell.values()}; assert len(used) == len(at), sorted(cell.values())
    for i, o in enumerate(obj):
        if i + 1 not in used and (l[o] == i + 1).sum() >= 40:
            for c in cell.values():
                q = obj[c[0] - 1]
                if all(q[a].start - 4 <= o[a].start and o[a].stop <= q[a].stop + 4 for a in (0, 1)): c.append(i + 1); break
K = sorted(cell); assert len(K) == len(names), (len(K), K)
for key, nm in zip(K, names):
    if nm == '-': continue
    cut = 0
    if '/' in nm: nm, cut = nm.split('/'); cut = int(cut)   # name/9 takes 9 pixels off the bottom: a strip it was standing on
    op = '*' in nm; pale = '+' in nm; vivid = '%' in nm; box = nm.count('!'); nm = nm.rstrip('*+%!'); k = np.isin(l, cell[key]).astype('uint8'); raw = k.copy(); cs, _ = cv2.findContours(k, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); k = cv2.drawContours(np.zeros_like(k), cs, -1, 1, -1)
    if op:
        gl, gn = nd.label(k & ((d < (14 if pale else 30)) & (sat < 12)).astype('uint8'))
        sz = nd.sum(np.ones_like(gl), gl, range(1, gn + 1)) if gn else []; k[np.isin(gl, [g + 1 for g, s in enumerate(sz) if s > 5])] = 0
    if vivid: k[(sat < 62) & (a.min(2) > 95)] = 0
    if cut: k[np.where(k.any(1))[0].max() - cut + 1:] = 0
    if box > 1: k = cv2.morphologyEx(k, cv2.MORPH_CLOSE, np.ones((61, 1)))   # name!!: and mend a wall with a bite out of it
    if box: k = cv2.erode(k, np.ones((3, 3)), iterations=2)   # name!: nearly the color of the sheet, so just take an even edge off
    for _ in range(0 if box else 6): k[(cv2.erode(k, np.ones((3, 3)), borderValue=1) == 0) & (d < (46 if pale else 105)) & (sat < 20) & (a.min(2) > 120)] = 0   # the pale rim and the shadow on the sheet
    k = cv2.morphologyEx(k, cv2.MORPH_OPEN, np.ones((2, 2))); k = k if op else cv2.erode(k, cv2.getStructuringElement(cv2.MORPH_CROSS, (3, 3)), borderValue=1)
    core = cv2.erode(k, np.ones((3, 3)), borderValue=1) > 0; core = core if core.sum() > 50 else k > 0; ix = nd.distance_transform_edt(~core, return_indices=True, return_distances=False); thin = nd.distance_transform_edt(~core) > 2.2; c = np.where((core | thin)[..., None], a, a[tuple(ix)]); al = cv2.GaussianBlur(k.astype(float), (0, 0), .6)
    ys, xs = np.where(k > 0); q = np.s_[max(0, ys.min() - 1):ys.max() + 1, max(0, xs.min() - 1):xs.max() + 2]; im = Image.fromarray(np.dstack([c, al * 255])[q].clip(0, 255).astype('uint8')); im.save(os.path.join(out, nm + '.webp'), quality=90, method=6); print(nm, *im.size)
