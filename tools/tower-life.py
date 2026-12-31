"""Cuts the sheet of moving things (on white) into assets/tower/life.   python3 tools/tower-life.py sheet.png"""
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
a = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(float); out = os.path.join(os.path.dirname(__file__), '..', 'assets', 'tower', 'life'); mn, mx = a.min(2), a.max(2)
white = mn > 240; l, n = nd.label(white); edge = np.unique(np.concatenate([l[0], l[-1], l[:, 0], l[:, -1]])); bg = np.isin(l, edge[edge > 0]); size = np.bincount(l.ravel()); hole = white & ~bg & (size[l] > 60)
soft = (mn > 206) & (mx - mn < 14); bg |= nd.binary_dilation(bg, iterations=4, mask=soft | bg)   # the faint shadow around each piece goes too
obj = ~bg; L, n = nd.label(nd.binary_dilation(obj, iterations=9)); S = [s for i, s in enumerate(nd.find_objects(L)) if (obj[s] & (L[s] == i + 1)).sum() > 1500]
S.sort(key=lambda s: (int((s[0].start + s[0].stop) / 2 / (a.shape[0] / 3)), s[1].start)); N = ['car', 'bus', 'bike', 'walker', 'bird-up', 'bird-down', 'balloon', 'plane', 'blimp', 'kite', 'child', 'saucer']; assert len(S) == 12, [(s[1].start, s[0].start, s[1].stop, s[0].stop) for s in S]
for s, name in zip(S, N):
    o, h, c = obj[s], hole[s], a[s].copy(); al = nd.gaussian_filter(nd.binary_erosion(o, iterations=1).astype(float), .6)
    if name in ('car', 'bus'): g = nd.binary_dilation(h, iterations=1); c[g] = (196, 222, 236); al[g] = np.minimum(al[g], .8)   # windows
    elif name in ('bike', 'walker', 'child', 'kite', 'balloon'): al[nd.binary_dilation(h, iterations=1)] = 0
    im = Image.fromarray(np.dstack([c, al * 255]).astype('uint8')); im = im.crop(im.getchannel('A').getbbox()); im.save(os.path.join(out, name + '.webp'), quality=92, method=6); print(name, im.size, end='  ')
