"""Draws the paper the game's panels and buttons are made of, into assets/tower/ui. Each one is a sheet of paper on top of a second,
   colored sheet, with hand-cut edges. They're used as border images: 24 px corners, and a middle that repeats without a seam, so one
   picture fits a panel of any size.   python3 tools/tower-ui.py"""
import os, zlib
import numpy as np, cv2
from PIL import Image
out = os.path.join(os.path.dirname(__file__), '..', 'assets', 'tower', 'ui'); K, C, M = 4, 24, 160; S = (C * 2 + M) * K   # drawn at 4x, saved at 2x
hexc = lambda c: np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], float)
def tile(rng, amp):   # paper grain that repeats every M
    n = np.zeros((M * 2, M * 2))
    for s, a in [(.6, 2.2), (1.6, 1.2), (8, .5)]: g = cv2.GaussianBlur(np.tile(rng.normal(0, 1, n.shape), (3, 3)), (0, 0), s)[M * 2:M * 4, M * 2:M * 4]; n += a * g / g.std()
    return n / n.std() * amp
def sheet(rng, inset, r, wob):   # the cut edge: a rounded square whose sides wander a little, the same way every M
    t = (np.arange(S) / K - C) / M * 2 * np.pi; w = [sum(rng.uniform(.3, 1) * np.sin(k * t + rng.uniform(0, 6.3)) for k in (1, 2, 3, 5)) * wob for _ in range(4)]
    yy, xx = np.mgrid[:S, :S] / K; L = C * 2 + M; d = np.stack([xx - inset[0] - w[0][:, None], L - inset[1] - xx - w[1][:, None], yy - inset[2] - w[2][None], L - inset[3] - yy - w[3][None]])
    dx, dy = np.minimum(d[0], d[1]), np.minimum(d[2], d[3]); q = np.minimum(dx, dy); corner = (dx < r) & (dy < r); q = np.where(corner, r - np.hypot(r - dx, r - dy), q); return np.clip(q * K + .5, 0, 1)
def make(name, top, back=None, r=7, inset=10, lip=4):
    rng = np.random.default_rng(zlib.crc32(name.encode())); rgb = np.zeros((S, S, 3)); al = np.zeros((S, S))
    def lay(m, col, sh):
        nonlocal rgb, al
        for dy, blur, a in sh: s = cv2.GaussianBlur(np.roll(m, int(dy * K), 0), (0, 0), blur * K) * a; rgb = (rgb * al[..., None] * (1 - s[..., None]) + np.array([32, 24, 52]) * s[..., None]); al2 = al * (1 - s) + s; rgb = rgb / np.maximum(al2, 1e-6)[..., None]; al = al2
        g = np.roll(np.tile(cv2.resize(tile(rng, 2.6), (M * K, M * K), interpolation=cv2.INTER_LINEAR), (3, 3)), (C * K, C * K), (0, 1))[:S, :S]; c = hexc(col) + g[..., None]; e = np.clip(m - np.roll(m, 3, 0), 0, 1); c = c + 16 * e[..., None]   # a thin light edge along the top
        rgb = rgb * al[..., None] * (1 - m[..., None]) + c * m[..., None]; al2 = al * (1 - m) + m; rgb = rgb / np.maximum(al2, 1e-6)[..., None]; al = al2
    i = inset
    if back: lay(sheet(rng, (i - lip, i - lip, i - lip + 1, i - lip - 1), r + 2, .22), back, [(1, 1, .28), (3, 2.6, .24)]); lay(sheet(rng, (i, i, i, i), r, .26), top, [(.8, .7, .34), (1.6, 1.8, .2)])
    else: lay(sheet(rng, (i, i, i, i), r, .26), top, [(1, .9, .3), (2.2, 2.2, .2)])
    p = np.dstack([rgb, al * 255]).clip(0, 255).astype('uint8'); Image.fromarray(p).resize((S // 2, S // 2), Image.LANCZOS).save(os.path.join(out, name + '.webp'), quality=90, method=6)
CREAM = '#fff6e2'
for n, t, b in [('you', CREAM, '#3f74ad'), ('foe', CREAM, '#cf4b3d'), ('tip', CREAM, '#f0a93a'), ('card', CREAM, '#ee8244'), ('kraft', '#f0dfbd', None), ('gold', '#ffcf66', '#c07f1f'), ('ok', '#bfe2b6', '#3f9a5f'), ('no', '#f7c1b2', '#cf4b3d'), ('sign', '#2d2e4a', '#d9a441'), ('red', '#dc5040', '#8f2c25'), ('blue', '#3f74ad', None), ('rust', '#b8432f', None)]: make(n, t, b)
g = tile(np.random.default_rng(8), 1); Image.fromarray(np.dstack([np.where(g > 0, 255, 0)] * 3 + [np.abs(g) * 7]).clip(0, 255).astype('uint8')).save(os.path.join(out, 'grain.webp'), quality=80)
