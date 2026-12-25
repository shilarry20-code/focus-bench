"""The art of chess's themed modes, made from Gemini sheets (magenta background). Needs pillow and numpy.
  pieces: a 3x2 sheet per side, in the order king, chancellor (rook + knight), champion, wizard, knight, pawn
     python3 tools/chess-theme.py pieces OUT white.png black.png [row line of each sheet, 421 when left out]
  fantasy: its stone squares (3 light, 3 dark), its frame (with the seal in the middle) and the lands around it
     python3 tools/chess-theme.py fantasy OUT tiles.png frame.png scene-white.png [scene-black.png]
Every piece keeps the size it has on its sheet: all twelve are scaled by the same number."""
import random, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
L = Image.LANCZOS

def cut(im):                      # magenta (and its shadows) to see-through, without a pink edge
    a = np.asarray(im.convert('RGB')).astype(float); m = np.clip((np.minimum(a[..., 0], a[..., 2]) - a[..., 1] - 25) / 110, 0, 1); al = 1 - m; al[al < .1] = 0; c = a.copy()
    for i in (0, 2): c[..., i] = np.where((al > 0) & (al < 1), np.minimum(a[..., i], a[..., 1] + 60 * al), a[..., i])
    return Image.fromarray(np.dstack([c, al * 255]).clip(0, 255).astype('uint8'), 'RGBA')

def pieces(out, white, black, rw=421, rb=421):
    P = {}
    for side, f, row in (('w', white, int(rw)), ('b', black, int(rb))):
        o = cut(Image.open(f)); W = o.width // 3
        for n, k in enumerate('kcmznp'):
            q = o.crop((n % 3 * W, n // 3 * row, n % 3 * W + W, row if n < 3 else o.height)); P[side + k] = q.crop(q.getchannel('A').point(lambda v: 255 * (v > 60)).getbbox())
    # one square is 240 pixels and the picture is a quarter bigger all round, because tall heads stick out of their square
    S, C = 240, 300; f = S * 1.12 / max(p.height for p in P.values())
    for n, p in P.items():
        q = p.resize((round(p.width * f), round(p.height * f)), L); al = np.asarray(q.getchannel('A'))[int(q.height * .93):] > 120; xs = np.where(al.any(0))[0]
        mid = ((xs[0] + xs[-1]) / 2 + q.width / 2) / 2; o = Image.new('RGBA', (C, C), (0, 0, 0, 0))
        o.alpha_composite(q, (max(0, round(30 + S / 2 - mid)), max(0, round(50 + min(S / 2 - q.height / 2, S * .955 - q.height))))); o.save(f'{out}/{n}.webp', quality=92, method=6)

def tiles(f, S=150, seed=4):
    t = Image.open(f).convert('RGB'); a = np.asarray(t).astype(int); g = (np.minimum(a[..., 0], a[..., 2]) - a[..., 1]) <= 90
    run = lambda v: [(int(r[0]), int(r[-1]) + 1) for r in np.split(v, np.where(np.diff(v) > 5)[0] + 1)]
    X, Y = run(np.where(g.mean(0) > .3)[0]), run(np.where(g.mean(1) > .3)[0]); T = []
    for n, y in enumerate(Y):
        row = []
        for x in X:
            z = np.asarray(t.crop((x[0] + 2, y[0] + 2, x[1] - 2, y[1] - 2))).astype(int).copy(); z[(np.minimum(z[..., 0], z[..., 2]) - z[..., 1]) > 60] = ((120, 92, 66), (52, 66, 84))[n]
            q = Image.fromarray(z.astype('uint8')).resize((S, S), L); row += [q, q.transpose(Image.FLIP_LEFT_RIGHT)]
        T.append(row)
    random.seed(seed); b = Image.new('RGB', (S * 8, S * 8)); seen = {}
    for r in range(8):
        for c in range(8):
            i = random.choices(range(6), [2, 2, 5, 5, 2, 2])[0]
            while i in (seen.get((r - 1, c - 1)), seen.get((r - 1, c + 1))): i = random.choices(range(6), [2, 2, 5, 5, 2, 2])[0]
            seen[r, c] = i; b.paste(T[(r + c) % 2][i], (c * S, r * S))
    return b

def fantasy(out, tl, fr, scene, scene2=None):
    S = 150; b = tiles(tl); F = Image.open(fr).convert('RGB'); fa = np.asarray(F).astype(float); FK = cut(F); k = .98; rs = lambda q: q.resize((round(q.width * k), round(q.height * k)), L)
    # the seal: only its gold, painted over the four middle squares
    z = FK.crop((380, 380, 644, 644)); za = np.asarray(z).astype(float); gold = np.clip((za[..., 0] - za[..., 2] - 55) / 50, 0, 1) * (za[..., 3] / 255)
    z = Image.fromarray(np.dstack([za[..., 0] * .93, za[..., 1] * .86, za[..., 2] * .6, gold * 200]).astype('uint8'), 'RGBA').resize((round(S * 1.84),) * 2, L); b.paste(z, (S * 4 - z.width // 2,) * 2, z); b.save(f'{out}/board.webp', quality=90, method=6)
    # the frame Gemini drew is far too thick, so a thin one is laid from its blocks, corners and ivy
    top, bot, left, right = [rs(FK.crop(c)) for c in ((438, 38, 856, 149), (163, 877, 627, 987), (38, 514, 149, 864), (876, 172, 987, 580))]
    TH, N, P = top.height, S * 8, 16; W = N + 2 * TH; O = Image.new('RGBA', (W + 2 * P,) * 2, (0, 0, 0, 0)); end = P + TH + N + 30
    def lay(q, at, across):
        x, i = P + TH - 30, 0
        while x < end:
            p = q if i % 2 == 0 else q.transpose(Image.FLIP_LEFT_RIGHT if across else Image.FLIP_TOP_BOTTOM); n = p.width if across else p.height
            O.alpha_composite(p.crop((0, 0, min(n, end - x), p.height) if across else (0, 0, p.width, min(n, end - x))), (x, at) if across else (at, x)); x += n; i += 1
    lay(left, P, 0); lay(right, P + W - right.width, 0); lay(top, P, 1); lay(bot, P + W - bot.height, 1)
    D = ImageDraw.Draw(O); a, e = P + TH - 11, P + TH + N + 10
    D.rectangle((a - 3, a - 3, e + 3, e + 3), outline=(88, 66, 52, 255), width=14); D.rectangle((a, a, e, e), outline=(226, 164, 52, 255), width=8); D.line((a, a + 1, e, a + 1), fill=(255, 214, 110, 255), width=3); D.line((a + 1, a, a + 1, e), fill=(248, 200, 92, 255), width=3)
    cw = TH + P; ca, cb = [rs(FK.crop(c)).resize((cw, cw), L) for c in ((861, 21, 1003, 165), (21, 870, 156, 1004))]; m = O.width - cw; fl = Image.FLIP_LEFT_RIGHT
    for q, at in ((ca.transpose(fl), (0, 0)), (ca, (m, 0)), (cb, (0, m)), (cb.transpose(fl), (m, m))): O.alpha_composite(q, at)
    O.paste((0, 0, 0, 0), (P + TH, P + TH, P + TH + N, P + TH + N))
    r_, g_, b_ = fa[..., 0], fa[..., 1], fa[..., 2]; gr = Image.fromarray((((g_ > r_ + 12) & (g_ > b_ + 18)) * 255).astype('uint8')).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(.7))
    iv = Image.fromarray(np.dstack([fa, np.minimum(np.asarray(gr), np.asarray(FK)[..., 3])]).astype('uint8'), 'RGBA'); s = .8
    a1, a2 = iv.crop((0, 0, 400, 460)), iv.crop((630, 580, 1010, 1012)); a1, a2 = [q.resize((round(q.width * s), round(q.height * s)), L) for q in (a1, a2)]
    O.alpha_composite(a1.crop((9, 9, a1.width, a1.height)), (0, 0)); O.alpha_composite(a2, (O.width - a2.width, O.height - a2.height)); O.save(f'{out}/frame.webp', quality=90, method=6)
    for n, f in (('w', scene), ('b', scene2)):
        if f: q = Image.open(f).convert('RGB'); q.resize((1920, round(q.height * 1920 / q.width)), L).save(f'{out}/scene-{n}.webp', quality=84, method=6)

{'pieces': pieces, 'fantasy': fantasy}[sys.argv[1]](*sys.argv[2:])
