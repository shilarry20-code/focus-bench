"""Cuts a sheet of customers (four across, three down, on white) into assets/tower/people, each one a square with the head at the
   top, ready for the round frames in the story.   python3 tools/tower-people.py sheet.png alma tom ...   (keys from TS_WHO, in
   reading order). Then add the keys to TS_FACES in js/gmtowworld.js."""
import sys, os
import numpy as np, cv2
from PIL import Image
from scipy import ndimage as nd
src, names = sys.argv[1], sys.argv[2:]; out = os.path.join(os.path.dirname(__file__), '..', 'assets', 'tower', 'people'); os.makedirs(out, exist_ok=True)
a = np.asarray(Image.open(src).convert('RGB')).astype(float); H, W = a.shape[:2]; bg = np.median(a[:8], axis=(0, 1)); d = bg.min() - a.min(2); sat = a.max(2) - a.min(2)
m = ((d > 26) | (sat > 16)).astype('uint8'); m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((3, 3))); cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); m = cv2.drawContours(np.zeros_like(m), cs, -1, 1, -1)
l, n = nd.label(m); big = [i for i in range(1, n + 1) if (l == i).sum() > H * W * .004]; B = [(i, nd.find_objects((l == i).astype(int))[0]) for i in big]; B.sort(key=lambda b: ((b[1][0].start + b[1][0].stop) // 2 // (H // 3), b[1][1].start)); assert len(B) == len(names), len(B)
for (i, (sy, sx)), nm in zip(B, names):
    k = (l == i).astype('uint8')
    yy, xx = np.where(k > 0); lw = xx[yy > yy.max() - 30]; mid = (lw.min() + lw.max()) / 2   # the middle of the shoulders, so of the face
    gap = ((d < 14) & (sat < 9)).astype('uint8') & k; gl, gn = nd.label(gap)   # the sheet showing through a hoop or behind a braid. Teeth and eyes are small
    for g in range(1, gn + 1):
        q = gl == g
        gx = np.where(q)[1].mean()
        if q.sum() > 14 and abs(gx - mid) > 52: k[q] = 0
    for _ in range(6): k[(cv2.erode(k, np.ones((3, 3)), borderValue=1) == 0) & (d < 62) & (sat < 20)] = 0   # the pale rim and shadow, from the outside in
    k = cv2.morphologyEx(k, cv2.MORPH_OPEN, np.ones((2, 2))); k = cv2.erode(k, cv2.getStructuringElement(cv2.MORPH_CROSS, (3, 3)), borderValue=1)
    core = cv2.erode(k, np.ones((3, 3)), borderValue=1) > 0; ix = nd.distance_transform_edt(~core, return_indices=True, return_distances=False); c = np.where(core[..., None], a, a[tuple(ix)]); al = cv2.GaussianBlur(k.astype(float), (0, 0), .7) * 255
    ys, xs = np.where(k > 0); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1; wd = k.sum(1); y1 = int(np.where(wd > .6 * wd[y1 - 40:y1].max())[0].max()) - 1;   # down to the shoulders, not the end of a braid
    low = ys > y1 - 30; cx = (xs[low].min() + xs[low].max()) // 2; S = min(256, max(240, int((x1 - x0) * 1.2))); im = Image.fromarray(np.dstack([c, al]).clip(0, 255).astype('uint8'), 'RGBA'); o = Image.new('RGBA', (S, S)); sub = im.crop((x0, y0, x1, y1)); o.paste(sub, (S // 2 - (cx - x0), max(4, S - (y1 - y0) + 3)), sub)
    o.resize((200, 200), Image.LANCZOS).save(os.path.join(out, nm + '.webp'), quality=90, method=6); print(nm, x1 - x0, y1 - y0)
