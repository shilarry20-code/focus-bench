/* ---------- Tower: the town, seen from up high ----------
   The little paper buildings (assets/tower/town) and how to stand them on a canvas. Used by Your towers in the menu and by the
   story's city maps. */
const towerTown = (() => {
  const TOWN = Object.fromEntries(['hq', 'roof', 'lot', 'house-a', 'house-b', 'house-c', 'flats', 'shop', 'teal', 'clock', 'tree', 'pine', 'trees', 'park', 'car', 'boat', 'walls', 'palm', 'cactus', 'snowpine', 'acacia', 'cherry', 'bamboo', 'cypress', 'rocks', 'tilehouse', 'mudhouse', 'japanhouse', 'hut'].map(n => { const i = new Image(); i.src = `assets/tower/town/${n}.webp`; return [n, i]; })), KIND = ['Homes', 'Food', 'Work', 'Nature', 'Fun', 'Odd'];
  const ready = () => Promise.race([Promise.all(Object.values(TOWN).map(i => i.decode().catch(() => 0))), new Promise(r => setTimeout(r, 1500))]);
  // the town around yours is a little faded, so your own towers are what you see first
  const faded = {}, fade = n => { if (faded[n]) return faded[n]; const i = TOWN[n], e = document.createElement('canvas'); e.width = e.naturalWidth = i.naturalWidth; e.height = e.naturalHeight = i.naturalHeight; if (!e.width) return i; const g = e.getContext('2d'); g.drawImage(i, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#cdbfd84f'; g.fillRect(0, 0, e.width, e.height); return faded[n] = e; };
  // h: how many pixels a story is, w: half the width of a tower
  function on(c, h, w){
    const flat = (x, y, a, f) => { c.fillStyle = f; c.beginPath(); c.moveTo(x, y - a / 2); c.lineTo(x + a, y); c.lineTo(x, y + a / 2); c.lineTo(x - a, y); c.fill(); };
    // a cut-out standing on the spot x, y, with its shadow falling to the right
    const put = (n, x, y, z, sh = 1, own = 0) => { const i = own ? TOWN[n] : fade(n), W = i.naturalWidth * z, H = i.naturalHeight * z; if (!W) return; if (sh){ c.fillStyle = '#1b17352e'; c.beginPath(); c.ellipse(x + W * .3, y + W * .02, W * .5, W * .2, 0, 0, 7); c.fill(); } c.drawImage(i, x - W / 2, y + W * .25 - H, W, H); };
    // one painted block for every floor: the same kind in a row is one floor
    const tower = (x, y, kinds) => {
      c.fillStyle = '#1b173533'; c.beginPath(); c.moveTo(x, y + w / 2); c.lineTo(x + w * 2.4, y - w * .5); c.lineTo(x + w * 1.9, y - w); c.lineTo(x, y - w / 2); c.fill();
      let n = 0; while (n < kinds.length){ let e = n + 1; while (e < kinds.length && kinds[e] === kinds[n] && e - n < 7) e++; const H = (e - n) * h, top = y - e * h, q = Math.max(0, KIND.indexOf(kinds[n])) * 160, W = TOWN.walls; c.save(); c.transform(w / 240, w / 480, 0, H / 160, x - w, top); c.drawImage(W, 1, q + 1, 238, 158, 0, 0, 241, 161); c.restore(); c.save(); c.transform(w / 240, -w / 480, 0, H / 160, x, top + w / 2); c.drawImage(W, 241, q + 1, 238, 158, 0, 0, 241, 161); c.restore(); n = e; }
      const z = w * 2 / 238, i = TOWN.roof; c.drawImage(i, x - i.naturalWidth * z / 2, y + w / 2 + 1.5 - kinds.length * h - i.naturalHeight * z, i.naturalWidth * z, i.naturalHeight * z);
    };
    return {flat, put, tower};
  }
  return {TOWN, ready, on};
})();
