"""Cuts the elevator and sign sheet into assets/tower/menu: the board (without its bulbs, which the game draws so they can chase),
   the five letters, the car, its lamp, a door and a piece of shaft that repeats. Places are where things sit on Larry's sheet.
   python3 tools/tower-lift.py sheet.png"""
import sys, os
import numpy as np, cv2
from PIL import Image
out = os.path.join(os.path.dirname(__file__), '..', 'assets', 'tower', 'menu')
a = np.asarray(Image.open(sys.argv[1]).convert('RGB')).copy(); f = a.astype(float); yy, xx = np.mgrid[:a.shape[0], :a.shape[1]]
def save(p, name, k=1): p = Image.fromarray(np.clip(p, 0, 255).astype('uint8')); p = p.resize((round(p.width * k), round(p.height * k)), Image.LANCZOS) if k != 1 else p; p.save(os.path.join(out, name + '.webp'), quality=90, method=6); print(name, p.size)
def cut(x0, y0, x1, y1, name, k=2):    # a colored thing on white, without its soft gray shadow
    c = f[y0:y1, x0:x1]; m = ((c.max(2) - c.min(2) > 46) | (c.min(2) < 120)).astype('uint8'); n, l, s, _ = cv2.connectedComponentsWithStats(m); m = (l == 1 + s[1:, 4].argmax()).astype('uint8'); m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((5, 5))) * ((c.min(2) < 234) & ~((c.max(2) - c.min(2) < 26) & (c.min(2) > 130))).astype('uint8')
    al = cv2.GaussianBlur(cv2.erode(m, np.ones((3, 3))).astype(float), (0, 0), .6); Y, X = np.where(al > .1); save(np.dstack([c, al * 255])[Y.min():Y.max() + 1, X.min():X.max() + 1], name, k)
ring = ~((xx > 209) & (xx < 1167) & (yy > 60) & (yy < 206)); navy = np.array([40, 41, 62]) + cv2.GaussianBlur(np.random.default_rng(4).normal(0, 5, ring.shape), (0, 0), .8)[..., None]   # the bulbs go, and plain navy paper takes their place
clean = np.where(ring[..., None], navy, f); save(clean[42:225, 191:1186], 'sign')
for n, (l, r) in zip('tower', [(226, 350), (404, 546), (602, 778), (847, 961), (1030, 1152)]): cut(l, 244, r, 384, 'letter-' + n)
save(a[448:729, 107:351], 'car'); cut(192, 406, 270, 446, 'car-lamp')
p = Image.fromarray(a[475:727, 562:631]); d = Image.new('RGB', (100, 252))      # the part of the left door with the window, made wide enough to fill half the car
for (l, r), (x, w) in zip([(0, 8), (8, 50), (50, 69)], [(0, 24), (24, 52), (76, 24)]): d.paste(p.crop((l, 0, r, 252)).resize((w, 252), Image.LANCZOS), (x, 0))
d = np.asarray(d); al = np.full((252, 100), 255.); al[18:176, 25:75] = 95; save(np.dstack([d, al]), 'car-door'); save(a[474:678, 1051:1259], 'shaft')
