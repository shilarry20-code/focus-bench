"""The art of chess's themed modes, made from Gemini sheets (magenta background). Needs pillow and numpy.
  pieces: a 3x2 sheet per side, in the order king, chancellor (rook + knight), champion, wizard, knight, pawn
     python3 tools/chess-theme.py pieces OUT white.png black.png [row line of each sheet, 421 when left out] [the pieces' letters in
     sheet order, kcmznp when left out; Superheroes: 437 439 kasgbp, Cyberpunk: 421 446 kqrhip, Pirates: 440 440 kcrtop, Space: 437 437 kurvyp]
  fantasy: its stone squares (3 light, 3 dark), its frame (with the seal in the middle) and the lands around it
     python3 tools/chess-theme.py fantasy OUT tiles.png frame.png scene-white.png [scene-black.png]
  heroes: its comic squares, its frame and the city around it
     python3 tools/chess-theme.py heroes OUT tiles.png frame.png scene-white.png [scene-black.png]
  cyber: its metal and glass squares, its frame and the city seen from above, whose halves are swapped for the other side
     python3 tools/chess-theme.py cyber OUT tiles.png frame.png scene.png
  pirates: its deck planks, its ship frame and the two coasts; the Ghost crew's side is put together here with a new shoreline
     python3 tools/chess-theme.py pirates OUT tiles.png frame.png scene.png
  space: its moon rock and glass squares, its frame and the two halves of space, swapped here for the Aliens' side
     python3 tools/chess-theme.py space OUT tiles.png frame.png scene.png
Pieces stay inside their square: all twelve are scaled by the same number, then the tall ones a little more until they fit."""
import random, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
L = Image.LANCZOS

def cut(im):                      # magenta (and its shadows) to see-through, without a pink edge
    a = np.asarray(im.convert('RGB')).astype(float); m = np.clip((np.minimum(a[..., 0], a[..., 2]) - a[..., 1] - 25) / 110, 0, 1); al = 1 - m; al[al < .1] = 0; c = a.copy()
    for i in (0, 2): c[..., i] = np.where((al > 0) & (al < 1), np.minimum(a[..., i], a[..., 1] + 60 * al), a[..., i])
    return Image.fromarray(np.dstack([c, al * 255]).clip(0, 255).astype('uint8'), 'RGBA')

def pieces(out, white, black, rw=421, rb=421, order='kcmznp'):
    P = {}
    for side, f, row in (('w', white, int(rw)), ('b', black, int(rb))):
        o = cut(Image.open(f)); W = o.width // 3
        for n, k in enumerate(order):
            q = o.crop((n % 3 * W, n // 3 * row, n % 3 * W + W, row if n < 3 else o.height)); P[side + k] = q.crop(q.getchannel('A').point(lambda v: 255 * (v > 60)).getbbox())
    # one square is 240 pixels and the picture is a quarter bigger all round, because tall heads stick out of their square
    S, C = 240, 300; big = S * 1.03 / max(p.height for p in P.values())
    for n, p in P.items():
        f = min(big, S * .955 / p.height); q = p.resize((round(p.width * f), round(p.height * f)), L); al = np.asarray(q.getchannel('A'))[int(q.height * .93):] > 120; xs = np.where(al.any(0))[0]
        mid = ((xs[0] + xs[-1]) / 2 + q.width / 2) / 2; o = Image.new('RGBA', (C, C), (0, 0, 0, 0))
        o.alpha_composite(q, (max(0, round(30 + S / 2 - mid)), max(0, round(50 + min(S / 2 - q.height / 2 + S * .02, S * .975 - q.height))))); o.save(f'{out}/{n}.webp', quality=92, method=6)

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
    scenes(out, scene, scene2)

def scenes(out, scene, scene2):
    for n, f in (('w', scene), ('b', scene2)):
        if f: q = Image.open(f).convert('RGB'); q.resize((1920, round(q.height * 1920 / q.width)), L).save(f'{out}/scene-{n}.webp', quality=84, method=6)

def heroes(out, tl, fr, scene, scene2=None):
    # the tiles came out wide, so a square is cut from each end of them; the ink lines between squares are drawn here
    t = Image.open(tl).convert('RGB'); S, N, M = 150, 1200, 125; X, Y, T = [(112, 468), (520, 890), (943, 1296)], [(66, 354), (412, 702)], []
    for r, (y0, y1) in enumerate(Y):
        h = y1 - y0; at = [(x0, y0) for x0, _ in X] + [(x1 - h, y0) for c, (_, x1) in enumerate(X) if r or c < 2] + [((X[2][0] + X[2][1] - h) // 2, y0)]; T.append([t.crop((x, y, x + h, y + h)).resize((S, S), L) for x, y in at])
    random.seed(11); b = Image.new('RGB', (N, N)); seen = {}
    for r in range(8):
        for c in range(8):
            P = T[(r + c) % 2]; near = {seen.get(k) for k in ((r - 1, c - 1), (r - 1, c + 1), (r - 2, c), (r, c - 2))}; i = random.choice([i for i in range(len(P)) if i not in near]); seen[r, c] = i; b.paste(P[i], (c * S, r * S))
    d = ImageDraw.Draw(b)
    for i in range(9): p = min(i * S, N - 1); d.line((p, 0, p, N), fill=(20, 18, 20), width=5); d.line((0, p, N, p), fill=(20, 18, 20), width=5)
    b.save(f'{out}/board.webp', quality=90, method=6)
    # the frame made thinner: smaller all over, with the plain red between bolts and corners stretched to reach round the board
    F = cut(Image.open(fr)); k = .77; W = N + 2 * M; sh = round(197 * k - M); full = W + 2 * sh; O = Image.new('RGBA', (W, W), (0, 0, 0, 0))
    def side(im, ax):
        a, m, e = round(430 * k), round(90 * k), round(424 * k); g1 = round(full / 2 - 44 * k - a); o = Image.new('RGBA', (full, round(im.height * k)) if ax else (round(im.width * k), full)); x = 0
        for u, v, l in ((0, 430, a), (436, 442, g1), (470, 560, m), (585, 591, full - a - m - e - g1), (600, 1024, e)):
            o.paste(im.crop((u, 0, v, im.height) if ax else (0, u, im.width, v)).resize((l, o.height) if ax else (o.width, l), L), (x, 0) if ax else (0, x)); x += l
        return o
    def put(q, x, y): O.alpha_composite(q.crop((max(0, -x), max(0, -y), min(q.width, W - x), min(q.height, W - y))), (max(0, x), max(0, y)))
    l, r, u, v = side(F.crop((0, 0, 300, 1024)), 0), side(F.crop((724, 0, 1024, 1024)), 0), side(F.crop((0, 0, 1024, 300)), 1), side(F.crop((0, 724, 1024, 1024)), 1)
    put(l, -sh, -sh); put(r, full - sh - r.width, -sh); put(u, -sh, -sh); put(v, -sh, full - sh - v.height)
    O.paste((0, 0, 0, 0), (M, M, M + N, M + N)); O.save(f'{out}/frame.webp', quality=90, method=6); scenes(out, scene, scene2)

def longer(F, out, k, inner, deep, at):
    """a drawn frame made to fit round the board: k its size, inner where its opening starts, deep how much of each side to take,
    at the two spots of plain material on the left, right, top and bottom where it's made longer (the middle piece stays in the middle)"""
    N, M = 1200, 125; W = N + 2 * M; sh = round(inner * k - M); full = W + 2 * sh; O = Image.new('RGBA', (W, W), (0, 0, 0, 0)); d = 1024 - deep
    def side(im, ax, c1, c2):
        a, m, e = round(c1 * k), round((c2 - c1) * k), round((1024 - c2) * k); g1 = round(full / 2 - (512 - c1) * k - a); o = Image.new('RGBA', (full, round(im.height * k)) if ax else (round(im.width * k), full)); x = 0
        for u, v, l in ((0, c1, a), (c1 - 1, c1, g1), (c1, c2, m), (c2 - 1, c2, full - a - m - e - g1), (c2, 1024, e)):
            o.paste(im.crop((u, 0, v, im.height) if ax else (0, u, im.width, v)).resize((l, o.height) if ax else (o.width, l), L), (x, 0) if ax else (0, x)); x += l
        return o
    def put(q, x, y): O.alpha_composite(q.crop((max(0, -x), max(0, -y), min(q.width, W - x), min(q.height, W - y))), (max(0, x), max(0, y)))
    l, r, u, v = side(F.crop((0, 0, deep, 1024)), 0, *at[0]), side(F.crop((d, 0, 1024, 1024)), 0, *at[1]), side(F.crop((0, 0, 1024, deep)), 1, *at[2]), side(F.crop((0, d, 1024, 1024)), 1, *at[3])
    put(l, -sh, -sh); put(r, full - sh - r.width, -sh); put(u, -sh, -sh); put(v, -sh, full - sh - v.height)
    O.paste((0, 0, 0, 0), (M, M, M + N, M + N)); O.save(f'{out}/frame.webp', quality=90, method=6)

def cyber(out, tl, fr, scene):
    t = Image.open(tl).convert('RGB'); a = np.asarray(t).astype(int); g = (np.minimum(a[..., 0], a[..., 2]) - a[..., 1]) <= 90; S, N, M = 150, 1200, 125
    run = lambda v: [(int(r[0]), int(r[-1]) + 1) for r in np.split(v, np.where(np.diff(v) > 5)[0] + 1)]
    X, Y = run(np.where(g.mean(0) > .3)[0]), run(np.where(g.mean(1) > .3)[0]); T = [[t.crop((x[0] + 3, y[0] + 3, x[1] - 3, y[1] - 3)).resize((S, S), L) for x in X] for y in Y]
    # turned so the circuits aren't always in the same corner; the light on the metal always runs the same way, so those only flip across it
    T = [[q for p in T[0] for q in (p, p.transpose(Image.TRANSPOSE))], [q for p in T[1] for q in (p, p.transpose(Image.ROTATE_90), p.transpose(Image.ROTATE_180), p.transpose(Image.ROTATE_270))]]
    W = [[2] * 6, [1] * 4 + [2] * 4 + [3] * 4]; random.seed(6); b = Image.new('RGB', (N, N)); seen = {}
    for r in range(8):
        for c in range(8):
            k = (r + c) % 2; n = 4 if k else 2; near = {seen.get(q) for q in ((r - 1, c - 1), (r - 1, c + 1))}; o = [i for i in range(len(T[k])) if i // n not in near] or list(range(len(T[k])))
            i = random.choices(o, [W[k][j] for j in o])[0]; seen[r, c] = i // n; b.paste(T[k][i], (c * S, r * S))
    b.save(f'{out}/board.webp', quality=90, method=6)
    # the frame made longer where the metal is plain and the cables run straight
    F = cut(Image.open(fr)); longer(F, out, .965, 157, 215, [(390, 620), (390, 620), (440, 585), (390, 712)])
    a = Image.open(scene).convert('RGB'); w, h = a.size; o = Image.new('RGB', (w, h)); y = 0
    for p, q in ((449, h), (297, 449), (0, 297)): o.paste(a.crop((0, p, w, q)), (0, y)); y += q - p     # houses, street, houses
    o.paste(o.crop((1255, 446, 1281, 466)).transpose(Image.FLIP_LEFT_RIGHT), (1283, 446))               # the tip of an antenna left on the street
    for n, q in (('w', a), ('b', o)): q.resize((1920, round(h * 1920 / w)), L).save(f'{out}/scene-{n}.webp', quality=84, method=6)

def pirates(out, tl, fr, scene):
    t = Image.open(tl).convert('RGB'); a = np.asarray(t).astype(int); g = (np.minimum(a[..., 0], a[..., 2]) - a[..., 1]) <= 90; S, N, M = 150, 1200, 125; T = []
    run = lambda v: [(int(r[0]), int(r[-1]) + 1) for r in np.split(v, np.where(np.diff(v) > 5)[0] + 1)]
    X, Y = run(np.where(g.mean(0) > .3)[0]), run(np.where(g.mean(1) > .3)[0])
    for r, y in enumerate(Y):
        row = []
        for c, x in enumerate(X):
            if r or c != 2: q = t.crop((x[0] + 3, y[0] + 3, x[1] - 3, y[1] - 3)).resize((S, S), L); row += [q, q.transpose(Image.FLIP_LEFT_RIGHT)]     # the third sandy tile has planks both ways
        T.append(row)
    W = [[3, 3, 2, 2, 1, 1], [3, 3, 1, 1, 5, 5, 1, 1]]; random.seed(9); b = Image.new('RGB', (N, N)); seen = {}
    for r in range(8):
        for c in range(8):
            k = (r + c) % 2; near = {seen.get(q) for q in ((r - 1, c - 1), (r - 1, c + 1), (r, c - 2))}; kinds = {n // 2 for n in near if n is not None}
            o = [i for i in range(len(T[k])) if i not in near and (i // 2 not in kinds or (k and i // 2 == 2))] or list(range(len(T[k]))); i = random.choices(o, [W[k][j] for j in o])[0]; seen[r, c] = i; b.paste(T[k][i], (c * S, r * S))
    b.save(f'{out}/board.webp', quality=90, method=6)
    F = cut(Image.open(fr)); longer(F, out, .84, 194, 206, [(400, 625)] * 4)
    # the Ghost crew's side: the island with a shoreline where the picture ended, open sea, and the haunted coast
    a = Image.open(scene).convert('RGB'); w, h = a.size; top, night = a.crop((0, 432, w, h)), a.crop((0, 0, w, 338)); y0, K = top.height, 3; sea = a.crop((0, 338, w, 430)).transpose(Image.FLIP_TOP_BOTTOM)
    o = Image.new('RGB', (w, h)); o.paste(sea.resize((w, h - night.height - y0 + 86), L), (0, y0 - 46)); X = np.arange(w); shore = y0 - 20 + 7 * np.sin(X / 61 + .6) + 5 * np.sin(X / 27 + 2) + 4 * np.sin(X / 140)
    small = lambda q: q.resize((w, h), L)
    m = Image.new('L', (w * K, h * K), 0); ImageDraw.Draw(m).polygon([(0, 0), (w * K, 0)] + [(x * K, shore[x] * K) for x in range(w - 1, -1, -1)], fill=255); land = Image.new('RGB', (w, h)); land.paste(top, (0, 0))
    q = Image.new('L', (w, h), 0); ImageDraw.Draw(q).line([(x, shore[x] + 4) for x in range(0, w, 3)], fill=150, width=34); o.paste((112, 224, 196), (0, 0, w, h), q.filter(ImageFilter.GaussianBlur(9)))
    for off, wd, al, gap in ((9, 4, 225, 0), (22, 3, 150, 97)):
        q = Image.new('L', (w * K, h * K), 0); d = ImageDraw.Draw(q); seg = []
        for x in list(range(0, w, 2)) + [None]:
            if x is not None and not (gap and (x // gap) % 3 == 1): seg.append((x * K, (shore[x] + off + 1.5 * np.sin(x / 19)) * K)); continue
            if len(seg) > 1: d.line(seg, fill=al, width=wd * K, joint='curve')
            seg = []
        o.paste((236, 255, 247), (0, 0, w, h), small(q))
    o.paste(land, (0, 0), small(m)); q = Image.new('L', (w * K, h * K), 0); ImageDraw.Draw(q).line([(x * K, shore[x] * K) for x in range(0, w, 2)], fill=235, width=3 * K, joint='curve'); o.paste((96, 62, 34), (0, 0, w, h), small(q))
    g = np.full((night.height, w), 255.); g[:38] = np.linspace(0, 255, 38)[:, None]; o.paste(night, (0, h - night.height), Image.fromarray(g.astype('uint8')))
    for n, q in (('w', a), ('b', o)): q.resize((1920, round(h * 1920 / w)), L).save(f'{out}/scene-{n}.webp', quality=84, method=6)

def space(out, tl, fr, scene):
    t = Image.open(tl).convert('RGB'); a = np.asarray(t).astype(int); g = (np.minimum(a[..., 0], a[..., 2]) - a[..., 1]) <= 90; S, N, T = 150, 1200, []
    run = lambda v: [(int(r[0]), int(r[-1]) + 1) for r in np.split(v, np.where(np.diff(v) > 5)[0] + 1)]
    X, Y = run(np.where(g.mean(0) > .3)[0]), run(np.where(g.mean(1) > .3)[0])
    for y in Y:
        row = []
        for x in X:
            z = a[y[0] + 4:y[1] - 4, x[0] + 4:x[1] - 4].copy(); z[(np.minimum(z[..., 0], z[..., 2]) - z[..., 1]) > 40] = (52, 28, 18)     # behind the round corners
            q = Image.fromarray(z.astype('uint8')).resize((S, S), L); row += [q, q.transpose(Image.FLIP_LEFT_RIGHT)]
        T.append(row)
    W = [[2] * 8, [3, 3, 1, 1, 4, 4, 1, 1]]; random.seed(3); b = Image.new('RGB', (N, N)); seen = {}
    for r in range(8):
        for c in range(8):
            k = (r + c) % 2; near = {seen.get(q) for q in ((r - 1, c - 1), (r - 1, c + 1), (r, c - 2), (r - 2, c))}; kinds = {n // 2 for n in near if n is not None}
            o = [i for i in range(8) if i // 2 not in kinds] or [i for i in range(8) if i not in near]; i = random.choices(o, [W[k][j] for j in o])[0]; seen[r, c] = i; b.paste(T[k][i], (c * S, r * S))
    b.save(f'{out}/board.webp', quality=90, method=6); longer(cut(Image.open(fr)), out, .68, 258, 258, [(385, 635)] * 4)
    # the scene without the thin border it was drawn with; for the Aliens the blue half goes on top, with a soft change of color between
    a = Image.open(scene).convert('RGB'); a = a.crop((9, 6, a.width - 9, a.height - 6)); w, h = a.size; A = np.asarray(a).astype(float); blue, green = A[425:], A[:318]
    def fade(top, bot, n): t = np.linspace(0, 1, n)[:, None, None]; t = t * t * (3 - 2 * t); return np.vstack([top[:-n], top[-n:] * (1 - t) + bot[:n] * t, bot[n:]])
    n = h + 120 - len(blue) - len(green); t = np.linspace(0, 1, n)[:, None, None]; band = blue[-60:].mean((0, 1)) * (1 - t) + green[:30].mean((0, 1)) * t + np.array([8, 34, 26]) * np.sin(np.pi * t) ** 2; o = fade(fade(blue, np.repeat(band, w, 1), 60), green, 60)
    o = (o + np.random.default_rng(1).uniform(-.7, .7, o.shape)).clip(0, 255)                                                                # a touch of noise, so the dark colors don't show as stripes
    for n, q in (('w', a), ('b', Image.fromarray(o.astype('uint8')))): q.resize((1920, round(h * 1920 / w)), L).save(f'{out}/scene-{n}.webp', quality=86, method=6)

{'pieces': pieces, 'fantasy': fantasy, 'heroes': heroes, 'cyber': cyber, 'pirates': pirates, 'space': space}[sys.argv[1]](*sys.argv[2:])
