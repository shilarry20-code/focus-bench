"""Splits the street picture into the sky (street-sky), everything standing in front of it (street-front, see-through above
   the roofs) and a loose cloud to drift by (cloud), all in assets/tower/bg.   python3 tools/tower-street.py street.png"""
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
im = Image.open(sys.argv[1]).convert('RGB'); a = np.asarray(im).astype(float); H, W = a.shape[:2]; out = os.path.join(os.path.dirname(__file__), '..', 'assets', 'tower', 'bg')
top = int(H * 430 / 768); light = a.min(2) > 212; light[:top] = True
l, n = nd.label(light); sky = l == l[0, 0]; l, n = nd.label(~sky); front = l == l[H - 1, W // 2]   # what's joined to the ground
front = nd.binary_fill_holes(nd.binary_opening(front, iterations=1)); al = nd.gaussian_filter(nd.binary_erosion(front, iterations=1).astype(float), .7); al[H - 3:] = 1; al[top + 60:, :2] = front[top + 60:, :2]; al[top + 60:, -2:] = front[top + 60:, -2:]
Image.fromarray(np.dstack([a, al * 255]).astype('uint8')).crop((0, top - 6, W, H)).save(os.path.join(out, 'street-front.webp'), quality=90, method=6)
s = a.copy(); big = nd.binary_dilation(front, iterations=9)
for x in range(W):   # behind the town the sky just carries on down
    y = np.argmax(big[:, x]); s[y:, x] = a[max(0, y - 14):y - 2, x].mean(0)
b = np.dstack([nd.gaussian_filter1d(s[..., c], 9, axis=1) for c in range(3)]); s = np.where(big[..., None], b, s)
haze = a[int(H * .54):int(H * .55), W // 2 - 60:W // 2 + 60].reshape(-1, 3).mean(0); t = np.clip((np.arange(H) - H * .57) / (H * .2), 0, 1)[:, None, None]; s = s * (1 - t) + haze * t   # and melts into haze lower down
Image.fromarray(s.astype('uint8')).save(os.path.join(out, 'street-sky.webp'), quality=88, method=6)
k = W / 1376; x0, y0, x1, y1 = [int(v * k) for v in (70, 254, 206, 312)]; c = a[y0:y1, x0:x1]; w = np.clip((c.min(2) - 196) / 40, 0, 1); l, n = nd.label(w > .5); m = l == np.argmax(np.bincount(l.ravel())[1:]) + 1; w = nd.gaussian_filter(nd.binary_fill_holes(m).astype(float), .6)
Image.fromarray(np.dstack([c, w * 255]).astype('uint8')).save(os.path.join(out, 'cloud.webp'), quality=92, method=6)
print(W, H, 'front from', top - 6)
