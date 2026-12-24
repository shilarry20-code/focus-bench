/* ---------- Fishing frenzy: the aquarium ----------
   Under Nell's shop: a cellar with a tank for each water, and through the arch the Great Hall, where the giants live.
   Every fish in here is one you caught and took home (ffPets in js/gmfishing.js), at its own size and with its own name.
   Going into a tank isn't another screen: the view moves up to the glass until the water fills the window, and since a
   tank is wider than that you can look along it. It's only for looking at: nothing here is needed for the fishing, no
   fish gets hungry, and nothing ever dies. Each tank can be decorated with things the logbook unlocks (rec.deco). */
const FF_DECO = [['plants', 'Water plants', 3], ['stones', 'River stones', 6], ['driftwood', 'Driftwood', 10], ['lilies', 'Lily pads', 14], ['coral', 'Orange coral', 18], ['anchor', 'Anchor', 23],
  ['arch', 'Stone arch', 28], ['rowboat', 'Sunken rowboat', 34], ['helmet', 'Diving helmet', 41], ['lighthouse', 'Lighthouse', 48], ['crystals', 'Ice crystals', 55], ['chest', 'Treasure chest', 60]];
const ffDeco = w => { const r = ffRec(); r.deco = r.deco || {}; return r.deco[w] || (r.deco[w] = {l: []}); };
const FFA = (() => {
  let O = null, C, X, A = null, IM = {}, SK = {}, was = null, mine = null;
  const rnd = (a, b) => a + Math.random() * (b - a), cl = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, $a = q => O && O.querySelector(q);
  const load = p => IM[p] || (IM[p] = new Promise(ok => { const i = new Image(); i.onload = i.onerror = () => ok(i); i.src = FF_DIR + p + '.webp'; }).then(i => (IM[p] = i)));
  // each room: its painting, where the panes are in it, and how the water behind each pane is measured
  const ROOM = {cellar: {W: 1408, H: 768, img: 'bg/cellar', panes: {pond: [107, 97, 408, 175], river: [631, 97, 408, 175], pier: [107, 380, 408, 175], ice: [631, 380, 408, 175]}}, hall: {W: 1408, H: 768, img: 'bg/hall', panes: {hall: [121, 106, 1159, 477]}}};
  const TW = k => k === 'hall' ? 1159 : 880, TH = k => k === 'hall' ? 477 : 377, name = k => k === 'hall' ? 'The Great Hall' : ffW(k).n;
  const LOW = 'bullhead sculpin flathead burbot moray wolffish lumpfish stickleback darter albinocat snapturtle stingray sturgeon'.split(' '), HIGH = 'alligator sunfish flyingfish shiner sardine gar'.split(' ');

  /* ---- the fish ---- */
  function fish(p){
    const F = FF_FISH[p.f], k = A.at0(p.w), W = TW(k), H = TH(k), u = cl(ffU(p.f, p.lb), 0, 1.6), L = (k === 'hall' ? 40 + F.len * .56 : 24 + F.len * .4) * (.84 + u * .32), low = LOW.includes(p.f), high = HIGH.includes(p.f);
    const f = {id: p.id, p, sp: p.f, L, y0: H * (low ? .7 : high ? .13 : .16), y1: H * (low ? .86 : high ? .4 : .76), x: rnd(W * .08, W * .92), v: k === 'hall' ? rnd(15, 22) : rnd(11, 22), ph: rnd(0, 6), ph0: rnd(0, 9), z: rnd(0, 1), dir: Math.random() < .5 ? 1 : -1, vx: 0, vy: 0, rest: 0, fast: 0, full: 0};
    f.y = rnd(f.y0, f.y1); f.turn = f.dir; goal(f, k); f.x = f.gx; f.y = f.gy; goal(f, k); return f;
  }
  // somewhere new to swim to: of a few spots, the one with the most room around it, so they use the whole tank
  function goal(f, k){ const W = TW(k), m = Math.min(W * .3, f.L * .5 + 14), o = A.tank[k].fish; let best = -1; for (let i = 0; i < 7; i++){ const x = rnd(m, W - m), y = rnd(f.y0, f.y1), far = Math.min(1, Math.abs(x - f.x) / (W * .25)), d = Math.min(400, ...o.filter(q => q !== f).map(q => Math.min(Math.hypot((q.x - x) * .8, (q.y - y) * 1.7), Math.hypot((q.gx - x) * .8, (q.gy - y) * 1.7)))) * (.35 + far); if (d > best){ best = d; f.gx = x; f.gy = y; } } f.gt = rnd(9, 26); }
  function stock(k){ const T = A.tank[k], ps = ffTank(k); T.fish = ps.map(p => { const o = T.fish.find(f => f.id === p.id); if (o){ o.p = p; return o; } const f = fish(p); T.fish.push(f); return f; }); }
  function swim(k, dt){
    const T = A.tank[k], W = TW(k), H = TH(k);
    T.food.forEach(c => { c.y += c.v * dt; c.x += Math.sin(A.t * 2 + c.ph) * 6 * dt; if (c.y > H * .93) c.v = 0, c.l -= dt; }); T.food = T.food.filter(c => c.l > 0);
    T.fish.forEach(f => {
      const F = FF_FISH[f.sp]; let sp = f.v, bite = null;
      if (f.full > 0) f.full -= dt; else if (T.food.length && k !== 'hall'){ let b = 1e9; T.food.forEach(c => { const d = Math.hypot(c.x - f.x, (c.y - f.y) * 1.3) + ((c.ph * 97 + f.ph0 * 53) % 1) * 170; if (d < b){ b = d; bite = c; } }); }
      if (bite){ const L = f.L * .46; f.gx = bite.x - Math.sign(bite.x - f.x || 1) * L * .7; f.gy = bite.y; sp = f.v * 4.2; f.fast += (1 - f.fast) * Math.min(1, dt * 3); if (Math.hypot(bite.x - (f.x + f.dir * L), bite.y - f.y) < 11 + f.L * .06){ bite.l = 0; f.full = rnd(.4, 1.6); T.bits.push({x: bite.x, y: bite.y, r: 1.4, v: 26, l: 3}); goal(f, k); } }
      else { f.fast *= 1 - Math.min(1, dt * 1.5); f.gt -= dt;
        // the little ones of a kind keep together, behind whichever came first
        const lead = F.r === 'C' && T.fish.find(o => o.sp === f.sp); if (lead && lead !== f){ const n = T.fish.filter(o => o.sp === f.sp).indexOf(f); f.gx = cl(lead.x - lead.dir * (20 + n * 26), 30, W - 30); f.gy = cl(lead.y + (n % 2 ? 16 : -16) * (1 + (n >> 1) * .5), f.y0, f.y1); sp = Math.abs(f.gx - f.x) > 60 ? f.v * 1.5 : f.v; }
        else if (f.gt < 0 || Math.abs(f.gx - f.x) < 12) goal(f, k); }
      const dx = f.gx - f.x, dy = f.gy - f.y, d = Math.hypot(dx, dy) || 1, sl = Math.min(1, d / 30); f.vx += (dx / d * sp * sl - f.vx) * Math.min(1, dt * (bite ? 2.4 : .7)); f.vy += (dy / d * sp * .55 * sl - f.vy) * Math.min(1, dt * (bite ? 2.4 : .7));
      f.x += f.vx * dt; f.y += f.vy * dt; if (Math.abs(f.vx) > 2.5) f.dir = Math.sign(f.vx); f.turn += (f.dir - f.turn) * Math.min(1, dt * (k === 'hall' ? 1.6 : 3.4)); if (Math.abs(f.turn) < .1) f.turn = f.dir * .1; f.ph += dt * (1.8 + Math.abs(f.vx) * .09 + f.fast * 5);
    });
    if (Math.random() < dt * .8) T.bits.push({x: rnd(20, W - 20), y: H * .95, r: rnd(.8, 2.4), v: rnd(18, 40), l: 14});
    T.bits.forEach(b => { b.y -= b.v * dt; b.x += Math.sin(b.y * .1 + b.r * 9) * .25; b.l -= dt; if (b.y < 3) b.l = 0; }); T.bits = T.bits.filter(b => b.l > 0);
  }
  function skin(p){ const im = IM['fish/' + p.f], key = p.f + (p.v || ''); if (!im || !im.width) return null; return SK[key] || (SK[key] = ffSkin(im, p.v, ffBig(p.f) ? [14, 54, 104] : ffW(p.w).water, ffBig(p.f) ? .26 : .1)); }

  /* ---- painting a tank into its pane ---- */
  function tank(k, near){
    const [x, y, w, h] = ROOM[A.room].panes[k], T = A.tank[k], W = TW(k), H = TH(k), t = A.t; X.save(); X.beginPath(); X.rect(x, y, w, h); X.clip(); X.translate(x, y); X.scale(w / W, h / H);
    if (k !== 'hall') X.drawImage(IM['bg/tank-' + k], 0, 0, W, H);
    const D = k === 'hall' ? [] : ffDeco(k).l.slice().sort((a, b) => a.y - b.y); D.filter(d => d.y < .87).forEach(d => deco(d, W, H));
    T.fish.slice().sort((a, b) => a.z - b.z).forEach(f => { const im = skin(f.p); if (!im) return; const F = FF_FISH[f.sp], fw = f.L * (.86 + f.z * .2), fh = fw * im.height / im.width, still = GT.still ? .3 : 1, dy = GT.still ? 0 : Math.sin(t * .8 + f.z * 9) * 2.2;
      X.save(); X.translate(f.x, f.y + dy); X.rotate(cl(f.vy / (Math.abs(f.vx) + 14), -.4, .4) * f.dir * .6); X.scale(f.turn, 1); ffStrip(X, im, fw, fh, near ? Math.max(12, Math.min(44, Math.round(fw / 5))) : 9, f.ph, F.wag, fw * .045 * F.wag * still * (1 + f.fast * .7)); ffExtras(X, f.sp, f.p.v, fw, fh, t + f.z * 5); X.restore(); });
    D.filter(d => d.y >= .87).forEach(d => deco(d, W, H));
    T.food.forEach(c => { X.fillStyle = c.c; X.globalAlpha = Math.min(1, c.l); X.beginPath(); X.ellipse(c.x, c.y, 2.1, 1.5, c.ph, 0, 7); X.fill(); }); X.globalAlpha = 1;
    T.bits.forEach(b => { X.strokeStyle = 'rgba(228,250,252,.6)'; X.lineWidth = .7; X.beginPath(); X.arc(b.x, b.y, b.r, 0, 7); X.stroke(); });
    if (!GT.still){ X.globalCompositeOperation = 'screen'; for (let i = 0; i < 5; i++){ const bx = (i + .5) * W / 5 + Math.sin(t * .14 + i * 1.7) * 30, a = .045 + .04 * Math.sin(t * .45 + i * 2.1), g = X.createLinearGradient(0, 0, 0, H * .85); g.addColorStop(0, `rgba(200,250,250,${a})`); g.addColorStop(1, 'rgba(200,250,250,0)'); X.fillStyle = g; X.beginPath(); X.moveTo(bx, 0); X.lineTo(bx + 40, 0); X.lineTo(bx - 40, H * .85); X.lineTo(bx - 130, H * .85); X.fill(); }
      X.globalCompositeOperation = 'source-over'; for (let i = 0; i < 26; i++){ const px = (i * 97 + Math.sin(t * .1 + i) * 20 + t * (1 + i % 3)) % W, py = (i * 53 + t * 1.4 * (1 + i % 2)) % (H * .9); X.fillStyle = `rgba(230,250,250,${.12 + .1 * Math.sin(t + i)})`; X.beginPath(); X.arc(px, py, .9, 0, 7); X.fill(); } }
    const s = A.sel && T.fish.find(f => f.id === A.sel); if (s && near && !A.edit) tag(s, W);
    X.restore();
  }
  function tag(f, W){ const n = f.p.nm || FF_FISH[f.sp].n, im = skin(f.p), y = f.y - f.L * im.height / im.width / 2 - 10; X.font = '600 11px "Source Serif 4",Georgia,serif'; X.textAlign = 'center'; const w = X.measureText(n).width / 2 + 9, x = cl(f.x, w + 4, W - w - 4); X.fillStyle = 'rgba(251,245,228,.94)'; X.beginPath(); X.roundRect(x - w, Math.max(4, y - 15), w * 2, 18, 9); X.fill(); X.fillStyle = '#2b2a2e'; X.fillText(n, x, Math.max(4, y - 15) + 12.8); }
  const dSize = d => { const im = IM['deco/' + d.k], s = .42 * (.55 + (d.y - .7) * 1.9); return [im.width * s, im.height * s]; };
  function deco(d, W, H){ const im = IM['deco/' + d.k]; if (!im || !im.width) return; const [w, h] = dSize(d), sway = GT.still || !/plants|lilies/.test(d.k) ? 0 : Math.sin(A.t * .9 + d.x * 9) * .05;
    X.save(); X.translate(d.x * W, d.y * H); X.fillStyle = 'rgba(8,20,26,.28)'; X.beginPath(); X.ellipse(0, -1, w * .42, Math.max(2, h * .035), 0, 0, 7); X.fill(); X.transform(d.f ? -1 : 1, 0, sway, 1, 0, 0); X.drawImage(im, -w / 2, -h, w, h); X.restore();
    if (A.edit && A.pick === d){ X.strokeStyle = '#ffd77a'; X.lineWidth = 1.4; X.setLineDash([5, 4]); X.strokeRect(d.x * W - w / 2 - 3, d.y * H - h - 3, w + 6, h + 6); X.setLineDash([]); } }

  /* ---- where you're standing ---- */
  function shotOf(at){ const {w, h} = A, R = ROOM[A.room]; if (!at){ const full = Math.max(w / R.W, h / R.H), k = w < h ? Math.min(full, w / 500) : A.room === 'cellar' ? Math.min(full, w / 1290) : full, vw = w / k, vh = h / k; return {k, x0: 0, x1: Math.max(0, R.W - vw), y: vh > R.H ? (R.H - vh) * .42 : (R.H - vh) / 2, W: R.W, o: 0}; }
    const [x, y, pw, ph] = R.panes[at].map((v, i) => v + (at === 'hall' ? 0 : i < 2 ? 4 : -8)), k = Math.max(w / pw, h / ph); return {k, x0: x, x1: x + pw - w / k, y: y + (ph - h / k) / 2, W: pw, o: x}; }
  function go(at){ if (A.mv) return; const from = {...A.cam}; close(); A.edit = false; A.pick = null; A.sel = null; O.dataset.at = 'move'; A.pan = at || w0() ? .5 : 0; const to = shotOf(at); A.mv = {from, to: {k: to.k, x: lerp(to.x0, to.x1, A.pan), y: to.y}, t: 0, at}; hot(); ui(); try { gsNoise(0, 1.1, at ? .16 : .1, 500, .7, 'bandpass', at ? 180 : 900); } catch(e){} }
  const w0 = () => A.w >= A.h;
  function room(r){ gtFade(() => { if (!A) return; A.room = r; A.at = null; A.sel = null; A.edit = false; A.pan = .5; const s = shotOf(null); A.pan = w0() || r === 'hall' ? .5 : 0; A.cam = {k: s.k, x: lerp(s.x0, s.x1, A.pan), y: s.y}; O.dataset.room = r; O.dataset.at = 'room'; if (typeof GMUS === 'object') GMUS.sync && GMUS.sync(); hot(); ui(); }); }

  function tick(dt){
    A.t += dt; const vis = A.at ? [A.at] : Object.keys(ROOM[A.room].panes); vis.forEach(k => swim(k, dt));
    if (A.mv){ const m = A.mv; m.t = Math.min(1, m.t + dt / (GT.still ? .01 : 1.25)); const u = ease(m.t), k = m.from.k * Math.pow(m.to.k / m.from.k, u), q = m.from.k === m.to.k ? u : (k - m.from.k) / (m.to.k - m.from.k), v = q * m.to.k / k;
      // keep the spot being walked to steady while the view closes in on it
      A.cam = {k, x: lerp(m.from.x, m.to.x, v), y: lerp(m.from.y, m.to.y, v)}; if (m.t >= 1){ A.at = m.at; A.mv = null; O.dataset.at = m.at ? 'tank' : 'room'; hot(); ui(); } return; }
    const s = shotOf(A.at), e = A.edge * (A.edit || A.sel ? .0 : 1); A.pan = cl(A.pan + (e + A.key) * dt * .55 * Math.min(2, (A.w / s.k) / Math.max(1, s.x1 - s.x0)), 0, 1);
    // following the fish you picked
    if (A.at && A.sel && !A.edit){ const f = A.tank[A.at].fish.find(q => q.id === A.sel); if (f){ const [px, , pw] = ROOM[A.room].panes[A.at], fx = px + f.x * pw / TW(A.at), side = A.w > 900 ? .36 : .5; A.pan += (cl((fx - A.w / s.k * side - s.x0) / Math.max(1, s.x1 - s.x0), 0, 1) - A.pan) * Math.min(1, dt * 1.2); } }
    const x = lerp(s.x0, s.x1, A.pan); A.cam.k = s.k; A.cam.y = s.y; A.cam.x += (x - A.cam.x) * Math.min(1, dt * 6);
    if (O.dataset.at === 'room') place();
  }
  function draw(){
    const R = ROOM[A.room], c = A.cam, d = A.d, im = IM[R.img]; X.setTransform(1, 0, 0, 1, 0, 0); X.fillStyle = A.room === 'hall' ? '#070d14' : '#0d1a1c'; X.fillRect(0, 0, C.width, C.height); X.setTransform(c.k * d, 0, 0, c.k * d, -c.x * c.k * d, -c.y * c.k * d);
    const list = A.at ? [A.at] : Object.keys(R.panes);
    if (A.room === 'hall'){ X.drawImage(im, 0, 0, R.W, R.H); tank('hall', 1); if (!A.at) floor(); return; }
    list.forEach(k => tank(k, A.at || A.mv && A.mv.at === k)); X.drawImage(im, 0, 0, R.W, R.H);
    if (!A.at){ X.save(); X.globalCompositeOperation = 'screen'; [[45, 285], [573, 285], [1097, 285]].forEach(([x, y], i) => { const a = .3 + (GT.still ? 0 : Math.sin(A.t * 6 + i * 2) * .02 + Math.sin(A.t * 2.3 + i) * .03), g = X.createRadialGradient(x, y, 0, x, y, 120); g.addColorStop(0, `rgba(255,190,100,${a})`); g.addColorStop(1, 'rgba(255,190,100,0)'); X.fillStyle = g; X.fillRect(x - 120, y - 120, 240, 240); });
      const g = X.createRadialGradient(1256, 330, 0, 1256, 330, 210), a = .16 + (GT.still ? 0 : Math.sin(A.t * .7) * .06); g.addColorStop(0, `rgba(60,160,255,${a})`); g.addColorStop(1, 'rgba(60,160,255,0)'); X.fillStyle = g; X.fillRect(1040, 120, 430, 430); X.restore();
      X.font = '700 13.5px "Source Serif 4",Georgia,serif'; X.textAlign = 'center'; X.fillStyle = '#ffe9b0'; X.shadowColor = '#2a1a04'; X.shadowBlur = 3; X.shadowOffsetY = 1; [['pond', 311, 327], ['river', 836, 327], ['pier', 311, 612], ['ice', 836, 612]].forEach(([k, x, y]) => X.fillText(name(k), x, y)); X.shadowColor = 'transparent'; X.shadowBlur = X.shadowOffsetY = 0; }
  }
  // the light from the window, moving on the hall's floor
  function floor(){ if (GT.still) return; X.save(); X.globalCompositeOperation = 'screen'; for (let i = 0; i < 7; i++){ const x = 160 + i * 180 + Math.sin(A.t * .4 + i * 1.3) * 40, a = .05 + .04 * Math.sin(A.t * .8 + i * 2); X.fillStyle = `rgba(70,150,230,${a})`; X.beginPath(); X.ellipse(x, 705 + Math.sin(i * 3) * 20, 120, 11, 0, 0, 7); X.fill(); } X.restore(); }

  /* ---- buttons over the panes ---- */
  function hot(){
    const b = $a('.aq-hot'); if (O.dataset.at !== 'room'){ b.innerHTML = ''; return; } const P = ROOM[A.room].panes;
    b.innerHTML = Object.keys(P).map(k => { const n = A.tank[k].fish.length; return `<button data-aq="in:${k}" data-r="${P[k].join()}" aria-label="${esc(k === 'hall' ? 'Go up to the glass' : `Go into the ${name(k)} tank`)}"><span>${k === 'hall' ? (n ? 'Go up to the glass' : '') : n ? `${n} fish` : 'Empty'}</span></button>`; }).join('') + (A.room === 'cellar' ? '<button class="arch" data-aq="hall" data-r="1163,130,190,520"><span>The Great Hall</span></button>' : ''); place();
  }
  function place(){ const c = A.cam; O.querySelectorAll('.aq-hot button').forEach(b => { const [x, y, w, h] = b.dataset.r.split(',').map(Number); b.style.cssText = `width:${w * c.k}px;height:${h * c.k}px;transform:translate(${(x - c.x) * c.k}px,${(y - c.y) * c.k}px)`; }); }

  /* ---- the words and the panels ---- */
  function ui(){
    if (!O) return; const at = A.at, mv = !!A.mv, T = at && A.tank[at], n = T ? T.fish.length : 0; const h = $a('.aq-top h2'); h.textContent = mv ? '' : at ? name(at) : A.room === 'hall' ? 'The Great Hall' : 'Nell’s aquarium'; $a('[data-aq=back]').textContent = at ? 'Step back' : A.room === 'hall' ? 'Back upstairs' : 'Leave';
    $a('.aq-n').textContent = mv ? '' : at && at !== 'hall' ? `${n} of ${FF_CAP} fish` : '';
    const say = mv ? '' : at && !n ? (at === 'hall' ? 'It’s all ready for somebody very big.' : `Nobody lives here yet. Catch something at ${name(at)} and take it home.`) : !at && A.room === 'hall' && !A.tank.hall.fish.length ? 'It’s all ready for somebody very big.' : ''; $a('.aq-say').innerHTML = say ? `<p>${esc(say)}</p>` : '';
    const quiz = GMR.pool && GMR.pool.length >= 4;
    $a('.aq-bar').innerHTML = mv || A.edit ? '' : at ? `${n ? `<button class="ff-btn" data-aq="who">Who’s here</button>` : ''}${at !== 'hall' && n ? `<button class="ff-btn green" data-aq="feed">Feed them</button>${quiz ? '<button class="ff-btn navy" data-aq="quiz">Quiz while they eat</button>' : ''}` : ''}${at !== 'hall' ? '<button class="ff-btn" data-aq="edit">Decorate</button>' : ''}` : '';
  }
  function close(){ const p = $a('.aq-panel'); if (p){ p.remove(); O.classList.remove('aqside'); } A.quiz = false; }
  function panel(h, cls){ const had = !!$a('.aq-panel'); close(); const cut = h.lastIndexOf('<div class="aq-b">'); if (cls !== 'deco') h = `<div class="aq-in">${h.slice(0, cut)}</div>${h.slice(cut)}`; O.insertAdjacentHTML('beforeend', `<div class="aq-panel ff-sail ${cls || ''}"${had ? ' style="animation:none"' : ''}>${h}</div>`); O.classList.add('aqside'); return $a('.aq-panel'); }
  function who(){ const l = A.tank[A.at].fish; panel(`<h3>${A.at === 'hall' ? 'In the hall' : 'In this tank'}</h3><ul class="aq-who">${l.map(f => `<li><button data-aq="fish:${f.id}">${ffFPic(f.sp, f.p.v)}<b>${esc(f.p.nm || FF_FISH[f.sp].n)}</b><small>${ffLb(f.p.lb)}</small></button></li>`).join('')}</ul><div class="aq-b"><button class="ff-btn" data-aq="x">Close</button></div>`, 'who').querySelector('button').focus({preventScroll: true}); A.sel = null; }
  function show(id){
    const f = A.tank[A.at].fish.find(q => q.id === id); if (!f) return; const p = f.p, F = FF_FISH[p.f]; A.sel = id; call(f);
    panel(`${ffFPic(p.f, p.v, 'pic')}<label class="aq-nm"><span>Name</span><input maxlength="24" autocomplete="off" value="${esc(p.nm || '')}" placeholder="${esc(F.n)}"></label><p class="aq-kind">${esc(F.n)}, ${ffLb(p.lb)}</p>${ffChips(p.f, p.lb, p.v)}<p class="ff-note">${F.d}</p><p class="aq-when">You caught it on ${ffDate(p.t)}${p.day ? {a: ' at dawn', d: '', s: ' at sunset', n: ' at night'}[p.day] : ''}.</p>${p.q ? `<div class="ff-with"><small>Caught with</small><p>${qInline(p.q)}</p><p><b>${qInline(p.a || '')}</b></p></div>` : ''}<div class="aq-b">${A.at === 'hall' ? '<button class="ff-btn" data-ffx="wall">Its photo</button>' : '<button class="ff-btn red" data-aq="free">Let it go</button>'}<button class="ff-btn navy" data-aq="x">Close</button></div>`, 'one');
    const i = $a('.aq-nm input'); i.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') i.blur(); }); i.addEventListener('input', () => { const o = ffPets()[id], v = i.value.trim(); if (!o) return; if (v) o.nm = v; else delete o.nm; f.p.nm = v; }); i.addEventListener('change', gmSave);
  }
  // what each one sounds like when you say hello
  function call(f){ try { if (/whale|beluga|orca|narwhal/.test(f.sp)){ const b = f.sp === 'bluewhale' ? 60 : f.sp === 'beluga' ? 900 : 380; gsTone(b, 'sine', 0, 1.6, .22, b * 1.5); gsTone(b * 1.5, 'sine', 1.1, 1.7, .16, b * .8); } else { gsTone(520, 'sine', 0, .08, .1, 780); gsTone(700, 'sine', .09, .08, .08, 980); } } catch(e){} }
  function feed(n = 26, x){ const k = A.at, T = A.tank[k], H = TH(k), v = A.w / A.cam.k / ROOM.cellar.panes[k][2] * TW(k), x0 = (A.cam.x - ROOM.cellar.panes[k][0]) / ROOM.cellar.panes[k][2] * TW(k); const cx = x == null ? x0 + v * (O.classList.contains('aqside') && A.w > 900 ? .33 : rnd(.35, .65)) : x; for (let i = 0; i < n; i++) T.food.push({x: cl(cx + rnd(-170, 170), 12, TW(k) - 12), y: rnd(-40, 2), v: rnd(17, 34), l: 3, ph: rnd(0, 6), c: ['#d98a3a', '#b8542c', '#e6b45a', '#8fa04a'][Math.random() * 4 | 0]}); T.food = T.food.slice(-90); T.fish.forEach(f => { f.full = rnd(0, .8); }); try { for (let i = 0; i < 6; i++) gsNoise(i * .05, .03, .08, 3400, 3); } catch(e){} }
  // supper with questions: every right answer is another handful
  function quiz(){ const p = panel('<h3>Supper time</h3><p class="aq-qn"></p><div id="ffQ"></div><div class="aq-fb" aria-live="polite"></div><div class="aq-b"><button class="ff-btn" data-aq="x">That’s enough</button></div>', 'ff-ask quiz'); A.quiz = true; A.sel = null; A.right = 0; p.classList.add('in'); ask(); }
  function ask(){ const fb = $a('.aq-fb'); if (!fb) return; fb.innerHTML = ''; gfShow($a('#ffQ'), gfMake(Math.random() < .3 ? 'tf' : 'pick'), res => { if (!A || !$a('.aq-fb')) return; if (res.ok){ A.right++; feed(20); } $a('.aq-qn').textContent = A.right ? `${A.right} handful${A.right === 1 ? '' : 's'} so far` : ''; $a('.aq-fb').innerHTML = `<div class="ff-fb">${res.fb || ''}</div><button class="ff-btn navy" data-aq="more">Another one</button>`; const b = $a('.aq-fb .ff-btn'); b.focus({preventScroll: true}); b.scrollIntoView({block: 'nearest'}); }); }

  /* ---- decorating ---- */
  function edit(){ close(); A.edit = true; A.sel = null; A.pick = null; ui(); const n = ffKinds(), nx = FF_DECO.find(d => d[2] > n);
    const p = panel(`<div class="aq-row">${FF_DECO.map(([k, t, need]) => `<button ${need > n ? 'disabled' : ''} data-aq="add:${k}" title="${need > n ? `${need} kinds in your logbook` : esc(t)}" aria-label="${esc(t)}${need > n ? `, opens at ${need} kinds` : ''}">${ffImg('deco/' + k)}${need > n ? `<small>${need} kinds</small>` : ''}</button>`).join('')}</div><div class="aq-b"><span class="aq-tip"></span><button class="ff-btn" data-aq="flip" disabled>Turn it around</button><button class="ff-btn red" data-aq="out" disabled>Take it out</button><button class="ff-btn navy" data-aq="done">Done</button></div>`, 'deco'); O.classList.remove('aqside'); O.classList.add('editing'); tipE(nx, n); }
  function tipE(nx, n){ const e = $a('.aq-tip'); if (e) e.textContent = ffDeco(A.at).l.length ? 'Drag things where you want them. Closer to the glass looks bigger.' : 'Pick something to put in the tank.'; }
  function sel(d){ A.pick = d; O.querySelectorAll('[data-aq=flip],[data-aq=out]').forEach(b => { b.disabled = !d; }); }
  function keepDeco(){ ffDeco(A.at).t = Date.now(); gmSave(); }

  /* ---- hands ---- */
  const world = e => { const b = C.getBoundingClientRect(), [px, py, pw, ph] = ROOM[A.room].panes[A.at], c = A.cam; return [((e.clientX - b.left) / c.k + c.x - px) / pw * TW(A.at), ((e.clientY - b.top) / c.k + c.y - py) / ph * TH(A.at)]; };
  function hit(x, y){ const l = A.tank[A.at].fish.slice().sort((a, b) => a.L - b.L), pad = 9; return l.find(f => { const im = skin(f.p); return im && Math.abs(x - f.x) < f.L * .5 + pad && Math.abs(y - f.y) < f.L * im.height / im.width * .46 + pad; }); }
  function down(e){ if (!A || A.mv) return; A.dn = {x: e.clientX, y: e.clientY, px: A.pan, far: 0, mouse: e.pointerType === 'mouse'}; if (A.at && A.edit){ const [x, y] = world(e), W = TW(A.at), H = TH(A.at); const d = ffDeco(A.at).l.slice().sort((a, b) => b.y - a.y).find(d => { const [w, h] = dSize(d); return Math.abs(x - d.x * W) < w / 2 && y < d.y * H + 4 && y > d.y * H - h; }); sel(d || null); if (d){ A.drag = {d, ox: d.x * W - x, oy: d.y * H - y}; C.setPointerCapture(e.pointerId); } } }
  function move(e){ if (!A) return; const b = C.getBoundingClientRect(), u = (e.clientX - b.left) / b.width; if (e.pointerType === 'mouse') A.edge = u > .86 ? (u - .86) / .14 : u < .14 ? -(.14 - u) / .14 : 0;
    if (A.drag){ const [x, y] = world(e), W = TW(A.at), H = TH(A.at); A.drag.d.x = cl((x + A.drag.ox) / W, .04, .96); A.drag.d.y = cl((y + A.drag.oy) / H, .72, .985); return; }
    if (A.dn && !(A.dn.mouse && !(e.buttons & 1))){ A.dn.far = Math.max(A.dn.far, Math.hypot(e.clientX - A.dn.x, e.clientY - A.dn.y)); if (A.dn.far > 8 && !A.edit){ const s = shotOf(A.at); A.pan = cl(A.dn.px - (e.clientX - A.dn.x) / Math.max(1, (s.x1 - s.x0) * s.k), 0, 1); if (A.sel && A.dn.far > 30){ A.sel = null; } } }
    else if (A.at && !A.edit){ const f = hit(...world(e)); C.style.cursor = f ? 'pointer' : ''; } else C.style.cursor = ''; }
  function up(){ if (!A) return; const d = A.dn; A.dn = null; if (A.drag){ A.drag = null; keepDeco(); return; } if (d && d.far <= 8 && A.at && !A.edit && !A.mv && !A.quiz){ const f = hit(...world({clientX: d.x, clientY: d.y})); if (f) show(f.id); else if (A.sel){ A.sel = null; close(); } } }

  function act(a){
    if (!A || A.mv) return; const [k, v] = a.split(':');
    if (k === 'back') return back(); if (k === 'in') return go(v); if (k === 'hall') return room('hall');
    if (k === 'who') return who(); if (k === 'fish') return show(v); if (k === 'x'){ close(); A.sel = null; const b = $a('.aq-bar button'); if (b) b.focus({preventScroll: true}); return; }
    if (k === 'feed') return feed(); if (k === 'quiz') return quiz(); if (k === 'more') return ask(); if (k === 'edit') return edit();
    if (k === 'done'){ A.edit = false; sel(null); O.classList.remove('editing'); close(); return ui(); }
    if (k === 'add'){ const D = ffDeco(A.at); if (D.l.length >= 12){ $a('.aq-tip').textContent = 'That’s as much as fits in here. Take something out first.'; return; } const [px, , pw] = ROOM.cellar.panes[A.at], c = cl((A.cam.x + A.w / A.cam.k / 2 - px) / pw + rnd(-.08, .08), .06, .94), d = {k: v, x: c, y: rnd(.86, .93)}; D.l.push(d); sel(d); tipE(); keepDeco(); gsPlay('card'); return; }
    if (k === 'flip' && A.pick){ A.pick.f = A.pick.f ? 0 : 1; return keepDeco(); }
    if (k === 'out' && A.pick){ const D = ffDeco(A.at); D.l = D.l.filter(d => d !== A.pick); sel(null); tipE(); return keepDeco(); }
    if (k === 'free'){ const f = A.tank[A.at].fish.find(q => q.id === A.sel), b = $a('.aq-panel .aq-b'); if (f) b.innerHTML = `<p>Put ${esc(f.p.nm || 'this one')} back in the water? It stays in your logbook.</p><button class="ff-btn red" data-aq="freed">Yes, let it go</button><button class="ff-btn" data-aq="fish:${f.id}">Keep it</button>`; return; }
    if (k === 'freed'){ delete ffPets()[A.sel]; gmSave(); A.sel = null; close(); stock(A.at); return ui(); }
  }
  function back(){ if (!A || A.mv) return; if (A.edit) return act('done'); if ($a('.aq-panel')) return act('x'); if (A.at) return go(null); if (A.room === 'hall') return room('cellar'); gtFade(shut); }
  function shut(){ if (!A) return; cancelAnimationFrame(A.raf); A.ro.disconnect(); O.remove(); O = null; A = null; if (GMR && GMR === mine){ if (was) GMR.mood = was; else delete GMR.mood; const n = document.querySelector('.ff-snaps, .ff-down, .gt-menu button'); if (n) n.focus({preventScroll: true}); } was = null; }

  async function open(at){
    const st = $('#gmStage'); if (!st || O) return; was = GMR.mood || null; mine = GMR; if (!GMR.pool || !GMR.pool.length){ const g = guideById(GMR.gid); GMR.pool = gmPool(g, gmSel(g)); GMR.next = 0; }
    st.insertAdjacentHTML('beforeend', `<div class="ff-aq" data-room="cellar" data-at="load" role="dialog" aria-label="Nell’s aquarium"><canvas aria-hidden="true"></canvas><div class="aq-hot"></div><div class="aq-top"><button class="ff-btn wood" data-aq="back">Leave</button><h2></h2><span class="aq-n"></span></div><div class="aq-say" aria-live="polite"></div><div class="aq-bar"></div></div>`);
    O = st.lastElementChild; C = O.querySelector('canvas'); X = C.getContext('2d'); const me = O;
    A = {t: 0, room: 'cellar', at: null, pan: .5, edge: 0, key: 0, cam: null, tank: {}, at0: k => k}; GMR.mood = () => A && A.room === 'hall' ? 'hall' : 'aquarium';
    const ps = Object.values(ffPets()); await Promise.all(['bg/cellar', 'bg/hall', ...FF_WATERS.map(w => 'bg/tank-' + w.k), ...new Set(ps.map(p => 'fish/' + p.f)), ...FF_DECO.map(d => 'deco/' + d[0])].map(load)); if (O !== me) return;
    [...FF_WATERS.map(w => w.k), 'hall'].forEach(k => { A.tank[k] = {fish: [], food: [], bits: []}; stock(k); });
    const size = () => { if (!A) return; const w = O.clientWidth, h = O.clientHeight, d = Math.min(1.75, devicePixelRatio || 1); if (!w || !h) return; A.w = w; A.h = h; A.d = d; C.width = Math.round(w * d); C.height = Math.round(h * d); X.imageSmoothingQuality = 'high'; const s = shotOf(A.at); A.cam = {k: s.k, x: lerp(s.x0, s.x1, A.pan), y: s.y}; if (O.dataset.at === 'room') place(); }; size(); if (!w0()){ A.pan = 0; size(); }
    A.ro = new ResizeObserver(size); A.ro.observe(O); C.addEventListener('pointerdown', down); C.addEventListener('pointermove', move); C.addEventListener('pointerup', up); C.addEventListener('pointercancel', () => { if (A) A.dn = A.drag = null; }); C.addEventListener('pointerleave', () => { if (A) A.edge = 0; });
    O.addEventListener('click', e => { const b = e.target.closest('[data-aq]'); if (b){ e.stopPropagation(); act(b.dataset.aq); } });
    O.dataset.at = 'room'; hot(); ui(); $a('.aq-hot button').focus({preventScroll: true}); if (at) go(at);
    let last = performance.now(); const loop = now => { if (!A || O !== me) return; if (!O.isConnected) return shut(); const dt = Math.min(.05, (now - last) / 1000); last = now; tick(dt); draw(); A.raf = requestAnimationFrame(loop); }; A.raf = requestAnimationFrame(loop);
  }
  // the keyboard belongs to the aquarium while it's open
  window.addEventListener('keydown', e => { if (!O || document.querySelector('.ff-over')) return; const typing = /INPUT/.test(e.target.tagName); if (e.key === 'Escape'){ e.preventDefault(); e.stopImmediatePropagation(); if (typing) e.target.blur(); back(); } else if (!typing && /^Arrow(Left|Right)$/.test(e.key)){ e.preventDefault(); e.stopImmediatePropagation(); A.key = e.key === 'ArrowLeft' ? -1 : 1; if (A.sel) A.sel = null; } else if (!typing && /^Arrow|^Enter$|^ $/.test(e.key)) e.stopPropagation(); }, true);
  window.addEventListener('keyup', e => { if (A && /^Arrow/.test(e.key)) A.key = 0; });
  return {open, act, back, get A(){ return A; }, isOpen: () => !!O};
})();
