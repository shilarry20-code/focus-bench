"""Cuts the 12 pieces of map scenery (6 across, 2 down, on white with soft shadows) into assets/tower/town.   python3 tools/tower-scenery.py sheet.png"""
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
a = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(float); out = os.path.join(os.path.dirname(__file__), '..', 'assets', 'tower', 'town')
N = ['palm', 'cactus', 'snowpine', 'acacia', 'cherry', 'bamboo', 'cypress', 'rocks', 'tilehouse', 'mudhouse', 'japanhouse', 'hut']
mn, mx = a.min(2), a.max(2); warm = a[..., 0] - a[..., 2]; sm = nd.gaussian_filter(mn, .8); g = np.hypot(nd.sobel(sm, 0), nd.sobel(sm, 1)) / 8
def grow(seed, ok): L, n = nd.label(ok); k = np.unique(L[seed]); return np.isin(L, k[k > 0])
edge = np.zeros(mn.shape, bool); edge[[0, -1]] = True; edge[:, [0, -1]] = True
rock = np.zeros(mn.shape, bool); rock[530:725, 245:445] = True   # gray itself, so it's cut more carefully
pale = np.where(rock, (mn > 196) & (mx - mn < 12) & (warm < 5), (mn > 105) & (mx - mn < 26) & (warm < 24))
bg = grow(edge, pale & ((g < 7) | (mn > 190))); bg |= nd.binary_dilation(bg, iterations=3, mask=pale | (mn > 200) & (mx - mn < 22) & ~rock)
inn, n = nd.label(pale & (mn > 150) & ~bg); sz = np.bincount(inn.ravel()); bg |= (inn > 0) & (sz[inn] > 8)   # sky between branches
obj = ~bg; L, n = nd.label(nd.binary_dilation(obj, iterations=8)); S = [(s, i + 1) for i, s in enumerate(nd.find_objects(L)) if (obj[s] & (L[s] == i + 1)).sum() > 2500]
S.sort(key=lambda q: (q[0][0].start + q[0][0].stop > 768, q[0][1].start)); assert len(S) == 12, [(s[1].start, s[0].start, s[1].stop, s[0].stop) for s, _ in S]
for (s, i), name in zip(S, N):
    o = obj[s] & (L[s] == i); l, n = nd.label(o); z = np.bincount(l.ravel()); o = o & (z[l] > 60); al = nd.gaussian_filter(nd.binary_erosion(o, iterations=1).astype(float), .6)
    im = Image.fromarray(np.dstack([a[s], al * 255]).astype('uint8')); im = im.crop(im.getchannel('A').getbbox()); im.save(os.path.join(out, name + '.webp'), quality=92, method=6); print(name, im.size, end='  ')
