"""Cuts Fishing frenzy's painted sheets (made in Gemini, on magenta) into the pieces the game uses.
   python3 tools/fishing-art.py <folder with the sheets>   ->   assets/fishing/"""
import sys, os, json
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as N
SRC, OUT = sys.argv[1], 'assets/fishing/'
for d in ('fish', 'angler', 'gui', 'items', 'bg'): os.makedirs(OUT + d, exist_ok=True)

# how magenta a pixel is (red and blue both above green), against the sheet's own background
def key(path, bg=None):
    s = np.asarray(Image.open(path).convert('RGB')).astype(np.float32)
    bg = np.array(bg, np.float32) if bg else np.median(np.concatenate([s[:6].reshape(-1, 3), s[-6:].reshape(-1, 3)]), 0)
    m = np.minimum(s[..., 0], s[..., 2]) - s[..., 1]; k = m / (min(bg[0], bg[2]) - bg[1])
    a = np.clip((1 - k - .06) / .84, 0, 1)
    c = (s - bg * (1 - a[..., None])) / np.maximum(a[..., None], .2)
    # what's left of the magenta cast near an edge
    near = N.binary_dilation(a < .97, iterations=3); sp = np.clip(np.minimum(c[..., 0], c[..., 2]) - c[..., 1], 0, None) * near
    c[..., 0] -= sp; c[..., 2] -= sp
    return np.dstack([np.clip(c, 0, 255), a * 255]).astype(np.uint8)

# the separate things on a sheet, in reading order; row: how many rows the sheet has
def parts(im, rows, least=900, grow=4):
    a = im[..., 3]; lab, n = N.label(N.binary_dilation(a > 70, iterations=grow)); H = im.shape[0] / rows; out = []
    for i, b in enumerate(N.find_objects(lab)):
        mine = lab[b] == i + 1
        if (mine & (a[b] > 128)).sum() < least: continue
        p = im[b].copy(); p[..., 3] = np.where(mine, p[..., 3], 0); out.append((b, p))
    out.sort(key=lambda o: (int((o[0][0].start + o[0][0].stop) / 2 // H), o[0][1].start))
    return out
def trim(p, pad=2):
    ys, xs = np.where(p[..., 3] > 60); y0, y1, x0, x1 = max(0, ys.min() - pad), ys.max() + pad + 1, max(0, xs.min() - pad), xs.max() + pad + 1
    return p[y0:y1, x0:x1], x0, y0
def save(p, name, q=90, w=None):
    i = Image.fromarray(p) if isinstance(p, np.ndarray) else p
    if w and i.width > w: i = i.resize((w, round(i.height * w / i.width)), Image.LANCZOS)
    i.save(OUT + name + '.webp', quality=q, method=4); return i.size
S = lambda n: os.path.join(SRC, n); meta = {}

for sheet, names in {'pond': 'bluegill perch bass carp bullhead pike', 'river': 'trout grayling salmon walleye eel sturgeon', 'sea': 'mackerel puffer snapper sunfish tuna swordfish', 'ice': 'smelt sculpin char burbot laketrout frostpike',
                     'pond2': 'pumpkinseed shiner goldfish crappie koi bowfin', 'pond-river': 'gar albinocat moonkoi chub darter smallmouth', 'river2': 'whitefish rainbow flathead paddlefish muskie ghost',
                     'pier2': 'sardine clownfish flyingfish lionfish trigger mahi', 'pier-ice': 'moray angler coelacanth cisco stickleback lumpfish', 'ice2': 'icefish cod taimen wolffish oarfish opah'}.items():
    ps = parts(key(S(sheet + '-fish-sheet.png')), 3, 6000); names = names.split(); print(sheet, len(ps)); assert len(ps) == 6
    for (b, p), n in zip(ps, names): meta['fish/' + n] = save(trim(p)[0], 'fish/' + n)
for sheet, names in {'giants1': 'greatwhite hammerhead whaleshark bullshark orca bluewhale', 'giants2': 'snapturtle alligator stingray greenland narwhal beluga'}.items():
    ps = parts(key(S(sheet + '-sheet.png')), 3, 6000); names = names.split(); print(sheet, len(ps)); assert len(ps) == 6
    for (b, p), n in zip(ps, names): meta['fish/' + n] = save(trim(p)[0], 'fish/' + n)
# the anglerfish came with a painted glow around its light: only the light stays, the game adds the glow
a = np.asarray(Image.open(OUT + 'fish/angler.webp')).copy(); y, x = np.mgrid[:a.shape[0], :a.shape[1]]; c = a.astype(int); lit = (c[..., 0] - c[..., 2] > 34) & (c[..., 1] > 200) & (c[..., 3] > 215); r = np.hypot(x - 470, y - 66)
stalk = (c[..., :3].mean(-1) < 150) & (c[..., 3] > 120); a[..., 3] = np.where((r < 46) & ~lit & ~stalk, 0, a[..., 3]); save(a, 'fish/angler')
# the angler: every pose keeps its own feet and rod tip, so poses can be swapped in place
def poses(sheet, want):
    ps = sorted(parts(key(S(sheet)), 1, 6000, 3), key=lambda o: (o[0][1].start + o[0][1].stop)); print(sheet, len(ps), [(o[0][1].start, o[0][1].stop) for o in ps])
    for i, n in want.items():
        p, _, _ = trim(ps[i][1]); h, w = p.shape[:2]; foot = np.where(p[int(h * .93):, :, 3].max(0) > 100)[0]
        meta['angler/' + n] = [w, h, int((foot.min() + foot.max()) / 2)]; save(p, 'angler/' + n)
poses('Angler sheet.png', {1: 'back', 2: 'cast', 3: 'fight', 4: 'cheer'}); poses('Angler sheet 2.png', {0: 'wait', 1: 'reel', 3: 'snap'})
def named(sheet, rows, names, least=900, w=None):
    ps = parts(key(S(sheet)), rows, least); print(sheet, len(ps), len(names.split())); assert len(ps) == len(names.split())
    for (b, p), n in zip(ps, names.split()): meta[n] = save(trim(p)[0], n, w=w)
named('nell-sheet.png', 1, 'nell', 6000)
named('tackle-box-sheet.png', 1, 'gui/box gui/box-open', 6000)
named('menu-objects-sheet.png', 2, 'items/reel items/notebook items/hook items/mug items/pliers items/keys', 1500)
named('gui-sheet.png', 3, 'gui/panel gui/panel-tall gui/plank-navy gui/plank-green gui/plank-red gui/porthole gui/plank gui/tag', 1500)
named('logbook-sheet.png', 1, 'gui/logbook', 6000)
ps = parts(key(S('lures-lunches-sheet.png')), 1, 900); ps.sort(key=lambda o: (o[0][0].stop > 560, o[0][1].start)); print('lures', len(ps)); assert len(ps) == 12
for (b, p), n in zip(ps, 'items/lure0 items/lure1 items/lure2 items/lure3 items/lure4 items/lure5 items/lure6 items/lure7 items/lunch0 items/lunch1 items/lunch2 items/bobber'.split()): meta[n] = save(trim(p)[0], n)
lg = key(S('logo-sheet.png')); meta['gui/logo'] = save(trim(lg)[0], 'gui/logo'); save(trim(lg)[0], 'thumb-logo', w=420)
for n in ('pond', 'river', 'pier', 'ice', 'shop', 'title'): meta['bg/' + n] = save(Image.open(S(n + '.png')).convert('RGB'), 'bg/' + n, 88)
i = Image.open(S('pond.png')).convert('RGB'); save(i.crop((520, 110, 520 + 1045, 672)).resize((560, 301), Image.LANCZOS), 'thumb', 86)
# the aquarium: the cellar with its four windows cut out, the Great Hall, what's behind each pane (the same water you
# fished, below the surface) and the things that stand on the sand
ce = key(S('aquarium.png'), (255, 0, 255)); ys, xs = np.where(ce[..., 3] < 8); lab, n = N.label(ce[..., 3] < 8); print('panes', [(b[1].start, b[0].start, b[1].stop, b[0].stop) for b in N.find_objects(lab) if (b[1].stop - b[1].start) > 200])
save(ce, 'bg/cellar', 90); save(Image.open(S('great-hall.png')).convert('RGB'), 'bg/hall', 90)
for n, (x, y, w, h) in {'pond': (640, 306, 860, 366), 'river': (462, 408, 846, 360), 'pier': (680, 334, 794, 338), 'ice': (520, 448, 752, 320)}.items():
    i = Image.open(S(n + '.png')).convert('RGB').crop((x, y, x + w, y + h)).resize((1760, 749), Image.LANCZOS); save(i.filter(ImageFilter.UnsharpMask(3, 90, 2)), 'bg/tank-' + n, 86)
ps = parts(key(S('decor-sheet.png')), 3, 1500, 9); print('decor', len(ps)); assert len(ps) == 12
os.makedirs(OUT + 'deco', exist_ok=True)
for (b, p), n in zip(ps, 'plants driftwood stones lilies rowboat chest helmet anchor coral arch lighthouse crystals'.split()): meta['deco/' + n] = save(trim(p)[0], 'deco/' + n)
print(json.dumps(meta))
