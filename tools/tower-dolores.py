"""Cuts Dolores's character sheet (on white) into assets/tower/dolores.   python3 tools/tower-dolores.py sheet.png"""
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
a = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(float); out = os.path.join(os.path.dirname(__file__), '..', 'assets', 'tower', 'dolores'); mn, mx = a.min(2), a.max(2)
white = mn > 243; l, n = nd.label(white); edge = np.unique(np.concatenate([l[0], l[-1], l[:, 0], l[:, -1]])); bg = np.isin(l, edge[edge > 0]); size = np.bincount(l.ravel()); size[0] = 0
print('gaps:', [(int(size[i]), [s.start for s in nd.find_objects(l)[i - 1]][::-1]) for i in np.where(size > 90)[0] if i not in edge])
bg |= (size[l] > 420) & white   # gaps between an arm and her side; eyes and teeth are smaller and stay
bg |= nd.binary_dilation(bg, iterations=3, mask=((mn > 212) & (mx - mn < 12)) | bg)
obj = ~bg; L, n = nd.label(obj); S = [(s, i + 1) for i, s in enumerate(nd.find_objects(L)) if (L[s] == i + 1).sum() > 9000]; S.sort(key=lambda t: (t[0][1].start // 330, t[0][0].start)); assert len(S) == 6, S
N = {0: 'stand', 1: 'talk'}; rest = sorted(S[2:], key=lambda t: (t[0][0].start > a.shape[0] / 2, t[0][1].start)); names = ['stand', 'talk', 'cheer', 'uhoh', 'face', 'face-worried']
for (s, i), name in zip(S[:2] + rest, names):
    m = L[s] == i; m = m & ~((size[l[s]] > 60) & white[s]) if name == 'stand' else m   # the sliver by the blueprint
    al = nd.gaussian_filter(nd.binary_erosion(m, iterations=1).astype(float), .6); im = Image.fromarray(np.dstack([a[s], al * 255]).astype('uint8')); im = im.crop(im.getchannel('A').getbbox()); im.save(os.path.join(out, name + '.webp'), quality=92, method=6); print(name, im.size)
