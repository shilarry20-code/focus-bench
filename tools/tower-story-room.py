"""Cuts the Story mode room (on white) into assets/tower/menu/story.webp, 624 by 160 at twice the size. Gemini draws it a little tall, so the
   empty left part of the wall is pulled out to fit and the right 336 keeps its shape.   python3 tools/tower-story-room.py room.png"""
import sys, os
import numpy as np
from PIL import Image
im = Image.open(sys.argv[1]).convert('RGB'); a = np.asarray(im).astype(int); blue = a[..., 2] - a[..., 0] > 30
c = np.flatnonzero(blue[300:500].mean(0) > .5); x0, x1 = c[0] + 2, c[-1] - 1; r = np.flatnonzero(blue[:, x0 + 1:x0 + 6].mean(1) > .5); t, b = r[0] + 1, r[-1] + 1
k = (b - t) / 320; mid = x1 - 672 * k; o = Image.new('RGB', (1248, 320))
o.paste(im.resize((672, 320), Image.LANCZOS, box=(mid, t, x1, b)), (576, 0)); o.paste(im.resize((576, 320), Image.LANCZOS, box=(x0, t, mid, b)), (0, 0))
o.save(os.path.join(os.path.dirname(__file__), '..', 'assets', 'tower', 'menu', 'story.webp'), quality=90, method=6); print(x0, t, x1, b, mid)
