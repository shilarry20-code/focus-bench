"""Cut a Gemini chess set out of its magenta sheet and color it for every army.
   python3 tools/chess-pieces.py sheet.png style-id
The sheet is a 3 x 2 grid of the white set: king, queen, rook / bishop, knight, pawn. Writes
assets/chess/<style-id>/<color><piece>.webp: w and b for two players, r u y g (red, blue, yellow, green) for four."""
import sys, os
import numpy as np
from PIL import Image
SIZE = 224
ARMIES = {  # outline, shadow, middle, highlight
    'b': ('#120f0d', '#2b2725', '#4d4743', '#8a817a'),
    'r': ('#3f0f0b', '#8f2a20', '#d9503f', '#ffa08f'),
    'u': ('#0f1f45', '#234f9c', '#4583e6', '#a5c9ff'),
    'y': ('#4a3203', '#a87a12', '#efbd2f', '#ffe996'),
    'g': ('#0d3219', '#24703c', '#43a961', '#a5e6b4'),
}
rgb = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)
src, style = sys.argv[1], sys.argv[2]
im = np.asarray(Image.open(src).convert('RGB')).astype(float)
H, W = im.shape[:2]; cw, ch = W // 3, H // 2
cut = {}
for i, k in enumerate('kqrbnp'):
    c = im[(i // 3) * ch:(i // 3 + 1) * ch, (i % 3) * cw:(i % 3 + 1) * cw][3:-3, 3:-3]
    edge = np.concatenate([c[:12].reshape(-1, 3), c[-12:].reshape(-1, 3), c[:, :12].reshape(-1, 3)])
    bg = np.median(edge, axis=0)
    mag = lambda p: np.minimum(p[..., 0], p[..., 2]) - p[..., 1]
    a = 1 - np.clip((mag(c) / mag(bg) - .06) / .82, 0, 1)
    col = np.clip((c - (1 - a[..., None]) * bg) / np.maximum(a[..., None], .05), 0, 255)
    # what's left of the background's pink in the edge goes neutral
    m = np.clip(np.minimum(col[..., 0], col[..., 2]) - col[..., 1], 0, None); col[..., 0] -= m; col[..., 2] -= m
    a[a < .04] = 0
    ys, xs = np.where(a > .3); y0, y1, x0, x1 = ys.min() - 1, ys.max() + 2, xs.min() - 1, xs.max() + 2
    cut[k] = (col[y0:y1, x0:x1], a[y0:y1, x0:x1])
scale = SIZE * .97 / max(max(a.shape) for _, a in cut.values())   # one scale for the whole set
out = f'assets/chess/{style}'; os.makedirs(out, exist_ok=True)
def save(col, a, name):
    pm = np.dstack([col * a[..., None], a * 255])   # shrink with the colors already multiplied, so edges stay clean
    h, w = a.shape; nw, nh = round(w * scale), round(h * scale)
    ch4 = [np.asarray(Image.fromarray(pm[..., j].astype('float32')).resize((nw, nh), Image.LANCZOS)) for j in range(4)]
    al = np.clip(ch4[3], 0, 255); c = np.dstack([np.clip(ch4[j] / np.maximum(al / 255, .01), 0, 255) for j in range(3)])
    im = Image.fromarray(np.dstack([c, al]).round().astype('uint8'), 'RGBA')
    S = Image.new('RGBA', (SIZE, SIZE)); S.paste(im, ((SIZE - nw) // 2, SIZE - nh - 3)); S.save(f'{out}/{name}.webp', quality=90, method=6)
lum = lambda c: c @ np.array([.3, .59, .11])
body = np.concatenate([lum(c)[a > .95] for c, a in cut.values()])
lo, mid, hi = np.percentile(body, 2), np.percentile(body, 55), np.percentile(body, 99.5)
sh = lo + (mid - lo) * .62
for k, (c, a) in cut.items():
    save(c, a, 'w' + k); L = lum(c)
    for army, cs in ARMIES.items():
        save(np.dstack([np.interp(L, [lo, sh, mid, hi], [rgb(x)[j] for x in cs]) for j in range(3)]), a, army + k)
