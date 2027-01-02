"""Cuts the train, the ferry and the two giraffes (on white) into assets/tower/life.   python3 tools/tower-travel.py sheet.png"""
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
a = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(float).copy(); out = os.path.join(os.path.dirname(__file__), '..', 'assets', 'tower', 'life')
a[:, 1314:] = 255   # the edge of the wall Gemini drew behind the second giraffe's nose
mn, mx = a.min(2), a.max(2); soft = (mn > 150) & (mx - mn < 16); l, n = nd.label(soft); sz = np.bincount(l.ravel()); light = nd.maximum(mn, l, np.arange(n + 1)) > 246
bg = soft & light[l] & (sz[l] > 40); obj = nd.binary_opening(~bg, iterations=1)
for name, (x0, y0, x1, y1) in {'train': (50, 90, 680, 335), 'boat': (100, 375, 630, 705), 'giraffe': (695, 55, 1012, 710), 'giraffe-lean': (968, 88, 1316, 710)}.items():
    o = obj[y0:y1, x0:x1]; L, n = nd.label(nd.binary_dilation(o, iterations=2)); o = o & (L == np.argmax(np.bincount(L.ravel())[1:]) + 1)
    al = nd.gaussian_filter(nd.binary_erosion(o, iterations=1).astype(float), .6); im = Image.fromarray(np.dstack([a[y0:y1, x0:x1], al * 255]).astype('uint8')); im = im.crop(im.getchannel('A').getbbox())
    im.save(os.path.join(out, name + '.webp'), quality=92, method=6); print(name, im.size)
