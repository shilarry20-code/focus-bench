"""Cuts a sheet of customers (four across, three down, on white) into assets/tower/people, each one a square with the head at the
   top, ready for the round frames in the story.   python3 tools/tower-people.py sheet.png alma tom ...   (keys from TS_WHO, in
   reading order; a + after one means white hair or silver clothes, so it goes by the sheet's own white,
   and a * that the sheet shows through somewhere near the face,
   and a % for tall hair or a tall hat: a bit smaller, and nothing's cut out near the eyes). Then add the keys to TS_FACES in js/gmtowworld.js."""
import sys, os
import numpy as np, cv2
from PIL import Image
from scipy import ndimage as nd
src, names = sys.argv[1], sys.argv[2:]; PALE = {n.rstrip('+*%') for n in names if '+' in n}; HOOP = {n.rstrip('+*%') for n in names if '*' in n}; TALL = {n.rstrip('+*%') for n in names if '%' in n}; names = [n.rstrip('+*%') for n in names]; out = os.path.join(os.path.dirname(__file__), '..', 'assets', 'tower', 'people'); os.makedirs(out, exist_ok=True)
a = np.asarray(Image.open(src).convert('RGB')).astype(float); H, W = a.shape[:2]; bg = np.median(a[:8], axis=(0, 1)); d = bg.min() - a.min(2); sat = a.max(2) - a.min(2)
m = ((d > 26) | (sat > 16)).astype('uint8'); m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((3, 3))); cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); m = cv2.drawContours(np.zeros_like(m), cs, -1, 1, -1)
l, n = nd.label(m); S = [s for i, s in enumerate(nd.find_objects(l)) if (l[s] == i + 1).sum() > H * W * .004]
for p in S:   # a white mustache can split a head from its shoulders: fill in around it from its faint shadow
    for q in S:
        if p is not q and q[0].stop - p[0].start < H * .36 and -12 < q[0].start - p[0].stop < 12 and p[1].start < q[1].stop and q[1].start < p[1].stop:
            o = (slice(p[0].start, q[0].stop), slice(min(p[1].start, q[1].start) - 9, max(p[1].stop, q[1].stop) + 9)); f = cv2.morphologyEx(((d[o] > 11) | (sat[o] > 9)).astype('uint8'), cv2.MORPH_CLOSE, np.ones((5, 5))); cs, _ = cv2.findContours(f, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); f = cv2.drawContours(np.zeros_like(f), cs, -1, 1, -1); f = cv2.morphologyEx(f, cv2.MORPH_OPEN, np.ones((3, 3))); y = p[0].stop - p[0].start; f[:y - 60] = 0; f[y + 25:] = 0; m[o] |= f
l, n = nd.label(m)
for i, o in enumerate(nd.find_objects(l)):   # somebody's braid touching the person below: thin the pair until they come apart
    if o[0].stop - o[0].start > H * .47:
        q = (l[o] == i + 1).astype('uint8'); e = q
        for _ in range(14):
            e = cv2.erode(e, np.ones((3, 3)), borderValue=0); el, en = nd.label(e); bg2 = [j for j in range(1, en + 1) if (el == j).sum() > H * W * .004]
            if len(bg2) > 1: break
        el[~np.isin(el, bg2)] = 0; ix = nd.distance_transform_edt(el == 0, return_indices=True, return_distances=False); near = el[tuple(ix)]; t = m[o]; t[(q > 0) & ((cv2.dilate(near.astype('uint8'), np.ones((3, 3))) != near))] = 0
l, n = nd.label(m); big = [i for i in range(1, n + 1) if (l == i).sum() > H * W * .004]; B = [(i, nd.find_objects((l == i).astype(int))[0]) for i in big]; B.sort(key=lambda b: ((b[1][0].start + b[1][0].stop) // 2 // (H // 3), b[1][1].start)); assert len(B) == len(names), len(B)
for (i, (sy, sx)), nm in zip(B, names):
    if nm == '-': continue   # someone drawn twice
    k = (l == i).astype('uint8')
    if nm in PALE:   # everything the sheet's own white can't reach from outside, then in past the shadow
        top = max([b[0].stop + 3 for _, b in B if b[0].stop <= sy.start + 20 and b[1].start < sx.stop and sx.start < b[1].stop] or [0]); w = (slice(top, min(H, sy.stop + 3)), slice(max(0, sx.start - 12), sx.stop + 12)); v = (cv2.GaussianBlur(d, (0, 0), .8)[w] <= 8).astype('uint8'); vl, _ = nd.label(v); edge = set(np.unique(np.concatenate([vl[0], vl[:, 0], vl[:, -1]]))) - {0}
        f = (~np.isin(vl, list(edge))).astype('uint8'); fl, _ = nd.label(f); f = (fl == np.argmax(np.bincount(fl.ravel())[1:]) + 1).astype('uint8'); f = cv2.morphologyEx(f, cv2.MORPH_OPEN, np.ones((3, 3))); k[:] = 0; k[w] = cv2.erode(f, np.ones((3, 3)), borderValue=1)
    yy, xx = np.where(k > 0); lw = xx[yy > yy.max() - 30]; mid = (lw.min() + lw.max()) / 2   # the middle of the shoulders, so of the face
    gap = ((d < 14) & (sat < 9)).astype('uint8') & k; gl, gn = nd.label(gap)   # the sheet showing through a hoop or behind a braid. Teeth and eyes are small
    for g in range(1, 1 if (nm in TALL or nm in PALE) and nm not in HOOP else gn + 1):
        q = gl == g
        gx = np.where(q)[1].mean()
        if nm in HOOP and q.sum() > 14 and (abs(gx - mid) > 46 or np.ptp(np.where(q)[1]) > 60) or q.sum() > 14 and abs(gx - mid) > 52 or nm not in HOOP and q.sum() > 24 and abs(gx - mid) > 26 and abs(np.where(q)[0].mean() - yy.min() - 95) > 45: k[q] = 0
    full = cv2.erode(k, np.ones((5, 5)), borderValue=1)
    low75 = np.arange(H)[:, None] > yy.max() - 75   # pale sleeves look like the rim, so go easier on the shoulders
    for r in range(0 if nm in PALE else 6): k[(cv2.erode(k, np.ones((3, 3)), borderValue=1) == 0) & (d < 62) & (sat < 20) & (~low75 | (r < 2) | (d < 9))] = 0   # the pale rim and shadow, from the outside in
    notch = cv2.morphologyEx(k, cv2.MORPH_CLOSE, np.ones((17, 5))) & (full | (d > 7) & (sat > 5)); notch[:yy.max() - 75] = 0; k |= notch   # the pale stripes of a shirt, which look like the rim
    k = cv2.morphologyEx(k, cv2.MORPH_OPEN, np.ones((2, 2))); k = cv2.erode(k, cv2.getStructuringElement(cv2.MORPH_CROSS, (3, 3)), borderValue=1)
    core = cv2.erode(k, np.ones((3, 3)), borderValue=1) > 0; ix = nd.distance_transform_edt(~core, return_indices=True, return_distances=False); c = np.where(core[..., None], a, a[tuple(ix)]); al = cv2.GaussianBlur(k.astype(float), (0, 0), .7) * 255
    ys, xs = np.where(k > 0); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1; wd = k.sum(1); y1 = int(np.where(wd > .6 * wd[y1 - 40:y1].max())[0].max()) - 1;   # down to the shoulders, not the end of a braid
    low = ys > y1 - 30; cx = (xs[low].min() + xs[low].max()) // 2; S = 288 if nm in TALL else min(256, max(240, int((x1 - x0) * 1.2))); im = Image.fromarray(np.dstack([c, al]).clip(0, 255).astype('uint8'), 'RGBA'); o = Image.new('RGBA', (S, S)); sub = im.crop((x0, y0, x1, y1)); o.paste(sub, (S // 2 - (cx - x0), max(4, S - (y1 - y0) + 3)), sub)
    o.resize((200, 200), Image.LANCZOS).save(os.path.join(out, nm + '.webp'), quality=90, method=6); print(nm, x1 - x0, y1 - y0)
