"""Cuts the boiler room sheet (boiler room, Back up, blank board) into assets/tower/menu, with the parts that move in their own pictures.
   Places are where things sit on Larry's sheet.   python3 tools/tower-boiler.py sheet.png"""
import sys, os
import numpy as np, cv2
from PIL import Image
out = os.path.join(os.path.dirname(__file__), '..', 'assets', 'tower', 'menu')
im = Image.open(sys.argv[1]).convert('RGB'); a = np.asarray(im).copy()
def save(p, name, k=1, q=90): p = Image.fromarray(np.clip(p, 0, 255).astype('uint8')); p = p.resize((round(p.width * k), round(p.height * k)), Image.LANCZOS) if k != 1 else p; p.save(os.path.join(out, name + '.webp'), quality=q, method=6); print(name, p.size)
def fill(mask, r=5): a[:] = cv2.inpaint(a, mask.astype('uint8') * 255, r, cv2.INPAINT_TELEA)
yy, xx = np.mgrid[:a.shape[0], :a.shape[1]]; f = a.astype(float)
# the needles come off the gauges (the game draws its own, so they can move)
for cx in (416, 488, 561): d = np.hypot(xx - cx, yy - 486); fill((d < 21) & (cv2.dilate(((f.min(2) < 215) & (d < 19)).astype('uint8'), np.ones((5, 5))) > 0))
# the fire
m = (xx > 196) & (xx < 276) & (yy > 538) & (yy < 617) & (f[..., 0] > 205) & (f[..., 1] > 85); m = cv2.morphologyEx(m.astype('uint8'), cv2.MORPH_CLOSE, np.ones((5, 5))); al = cv2.GaussianBlur(m.astype(float), (0, 0), .7)
save(np.dstack([a, al * 255])[536:620, 194:278], 'fire', 2); hole = cv2.dilate(m, np.ones((7, 7))) * (yy < 617)
for y in range(538, 617): c = np.median(f[min(y, 585), 268:280], 0) * np.interp(y, [585, 617], [1, .55]); a[y][hole[y] > 0] = c
a[536:619, 192:280] = np.where(cv2.dilate(hole, np.ones((3, 3)))[536:619, 192:280, None] > 0, cv2.GaussianBlur(a[536:619, 192:280], (0, 0), 1.2), a[536:619, 192:280])
save(a[76:691, 61:659], 'boiler', 1.6, 86)
# the way back up: its arrow and the fan's blades, then the room made long and low by stretching the empty wall
box = a[118:292, 1070:1162].astype(float); w = np.linspace(0, 1, 92)[None, :, None]; bg = box[:, :3].mean(1)[:, None] * (1 - w) + box[:, -3:].mean(1)[:, None] * w; al = np.clip((np.abs(box - bg).max(2) - 46) / 22, 0, 1)
 P = np.array([[1116, 122], [1158, 186], [1134.5, 186], [1134.5, 288], [1097, 288], [1097, 186], [1074.5, 186]]) - [1070, 118]   # its outline, since the gold's too close to the wall's orange to find by color
al = np.zeros((174 * 4, 92 * 4), 'uint8'); cv2.fillPoly(al, [(P * 4).round().astype(int)], 255); al = cv2.resize(al, (92, 174), interpolation=cv2.INTER_AREA) / 255; save(np.dstack([box, al * 255]), 'arrow-up'); a[118:292, 1070:1162] = np.clip(bg + np.random.default_rng(3).normal(0, 2, bg.shape[:2])[..., None], 0, 255)
d = np.hypot(xx - 1196.5, yy - 230.5); g = ((d < 21.5) & (f.max(2) - f.min(2) < 42)).astype('uint8'); al = cv2.GaussianBlur(g.astype(float), (0, 0), .6); save(np.dstack([a, al * 255])[206:255, 1172:1221], 'fan', 2); fill(cv2.dilate(g, np.ones((5, 5))) * (d < 22.5) > 0, 3)
r = Image.fromarray(a[76:344, 718:1317]).resize((715, 320), Image.LANCZOS); n = Image.new('RGB', (1248, 320)); n.paste(r.crop((60, 0, 300, 320)).resize((560, 320), Image.LANCZOS), (60, 0)); n.paste(r.crop((0, 0, 61, 320)), (0, 0)); n.paste(r.crop((43, 0, 715, 320)), (576, 0)); save(np.asarray(n), 'up')
save(a[420:693, 824:1216], 'board')
