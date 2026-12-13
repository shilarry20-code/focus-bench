/* ---------- Games: Arcade (part 2) ----------
   Tower, Fishing frenzy, Café rush, Brick breaker, Stacker and Basketball use the arcade frame (gmarcade.js): the
   answers are things in the world you drop, catch, serve, hit, stack or shoot at. Speed round is a 60-second
   quick-fire round on a game-show stage. */

const azAns = (r, S, i, el) => { const ok = azHit(r, S, i); if (el) el.classList.add(ok ? 'right' : 'wrong'); return ok; };
const azBar = (S, id, f) => { const b = S.querySelector(id); if (b) b.style.setProperty('--f', Math.max(0, Math.min(1, f))); };

/* =========================================================================================
   Tower: a building site above the city. The crane swings blocks carrying the answers; tap the right one to drop it
   on your tower. A wrong block crashes and the tower wobbles; take too long and the crane moves on.
   ========================================================================================= */
GB['tower'] = (() => {
  let R, S;
  const COL = ['#e5383b', '#f0a500', '#3d7bf0', '#3fbf6a', '#8b5cf6', '#1fa3c9'];
  function start(r, st){
    R = r; S = st; r.h = 0;
    azStart(r, st, {back: '← Climb down', tip: 'Tap the hanging block with the right answer to drop it on your tower. Before the crane’s timer runs out!', scene: `<svg class="az-bg" viewBox="0 0 1000 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="twSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6fc3ff"/><stop offset="1" stop-color="#d8f0ff"/></linearGradient></defs><rect width="1000" height="600" fill="url(#twSky)"/>
      ${[[80, 360, 90], [200, 420, 70], [320, 380, 80], [700, 400, 90], [820, 340, 70], [930, 420, 60]].map(([x, y, w]) => `<rect x="${x - w / 2}" y="${y}" width="${w}" height="${600 - y}" fill="#9bb4cc"/>${Array.from({length: 6}, (_, k) => `<rect x="${x - w / 2 + 10}" y="${y + 16 + k * 30}" width="${w - 20}" height="10" fill="#c9daea"/>`).join('')}`).join('')}
      <rect y="560" width="1000" height="40" fill="#7a8a99"/><path d="M60 110 H940" stroke="#f0a500" stroke-width="14"/><path d="M60 110 H940" stroke="#1b1d24" stroke-width="14" stroke-dasharray="14 14" opacity=".35"/><rect x="40" y="100" width="40" height="500" fill="#f0a500"/><path d="M44 110 L76 150 M44 190 L76 150 M44 190 L76 230 M44 270 L76 230 M44 270 L76 310 M44 350 L76 310 M44 350 L76 390 M44 430 L76 390 M44 430 L76 470 M44 510 L76 470" stroke="#1b1d24" stroke-width="4"/></svg>
      <div class="tw-crane" id="twC"></div><div class="tw-timer"><i id="twT"></i></div><div class="tw-stack" id="twS"></div>`});
    S.querySelector('.rc-top').classList.add('tw-top');
    gmLater(round, 600); azLoop(r, tick);
  }
  function round(){
    const r = R; if (r.done) return; if (r.over){ azEnd(r, S, 'tower', {}); return; }
    const q = azQ(r, S); r.t = 0; r.lim = Math.max(5, 12 / r.spd); r.ph = 0;
    S.querySelector('#twC').innerHTML = gmShuffle(q.ch.map((c, i) => i)).map(i => `<button class="tw-b" data-gb="b${i}" style="--c:${COL[(i + r.h) % COL.length]}"><i class="tw-rope"></i><span class="tw-blk">${azTxt(q.ch[i])}</span></button>`).join('');
  }
  function tick(dt){
    const r = R; if (r.res || r.t == null) return; r.t += dt; r.ph += dt;
    S.querySelector('#twC').style.transform = `translateX(${Math.sin(r.ph * .9) * 3}%)`;
    S.querySelectorAll('.tw-b').forEach((b, k) => b.style.transform = `rotate(${Math.sin(r.ph * 1.6 + k) * 4}deg)`);
    azBar(S, '.tw-timer', 1 - r.t / r.lim);
    if (r.t >= r.lim){ azMiss(r, S, 'The crane moved on!'); S.querySelector(`[data-gb="b${r.q.ok}"]`)?.classList.add('show'); gmLater(round, 1600); }
  }
  function stack(){ const r = R, n = r.h, el = S.querySelector('#twS');
    el.innerHTML = Array.from({length: n}, (_, k) => `<i style="--c:${COL[k % COL.length]};--o:${(((k * 37) % 9) - 4)}px"></i>`).join('');
    el.style.transform = `translate(-50%, ${Math.max(0, n - 7) * 34}px)`; }
  function act(a){
    const r = R; if (r.done || r.res || a[0] !== 'b') return; const i = +a.slice(1), b = S.querySelector(`[data-gb="b${i}"]`), ok = azAns(r, S, i, b);
    b.classList.add(ok ? 'drop' : 'crash');
    if (ok){ r.h++; gmLater(() => { stack(); const top = S.querySelector('#twS i:last-child'); if (top) top.classList.add('land'); }, 450); if (r.h % 10 === 0) gmEvent(S, {icon: 'flag', title: `${r.h} floors!`, tone: 'gold', text: 'Your tower towers over the city.', ms: 1100}); }
    else { S.querySelector(`[data-gb="b${r.q.ok}"]`)?.classList.add('show'); const s = S.querySelector('#twS'); s.classList.remove('wob'); void s.offsetWidth; s.classList.add('wob'); }
    gmLater(round, ok ? 1000 : 1800);
  }
  return {start, act, answer(){}, next(){}};
})();

/* =========================================================================================
   Fishing frenzy: a dock on a lake. Fish swim past carrying the answers; tap the right one to hook it. Golden fish
   weigh three times as much, and every so often a frenzy doubles everything.
   ========================================================================================= */
GB['fishing-frenzy'] = (() => {
  let R, S;
  const fish = (c, gold) => `<svg viewBox="0 0 120 70" class="ff-fish"><path d="M10 35 Q50 0 92 35 Q50 70 10 35Z" fill="${gold ? '#ffc21a' : c}" stroke="${gold ? '#a36a00' : '#1b1d24'}" stroke-width="4"/><path d="M92 35 L116 16 L110 35 L116 54Z" fill="${gold ? '#ffc21a' : c}" stroke="${gold ? '#a36a00' : '#1b1d24'}" stroke-width="4"/><circle cx="28" cy="30" r="5" fill="#fff"/><circle cx="27" cy="30" r="2.5" fill="#1b1d24"/><path d="M50 18 Q60 35 50 52" stroke="rgba(0,0,0,.25)" stroke-width="3" fill="none"/>${gold ? '<path d="M66 12 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3Z" fill="#fff"/>' : ''}</svg>`;
  function start(r, st){
    R = r; S = st; r.lb = 0; r.frenzy = 0;
    azStart(r, st, {back: '← Leave the dock', tip: 'Tap the fish carrying the right answer to hook it before it swims off. Golden fish weigh 3× as much.', scene: `<svg class="az-bg" viewBox="0 0 1000 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><rect width="1000" height="600" fill="#bfe6ff"/><path d="M0 170 L140 80 L260 160 L400 60 L540 160 L700 90 L860 170 L1000 120 V200 H0Z" fill="#5a8a6a"/><path d="M0 190 Q500 170 1000 190 V200 H0Z" fill="#3d6a4a"/>
      <defs><linearGradient id="ffW" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3fa9d9"/><stop offset="1" stop-color="#0b4a7a"/></linearGradient></defs><rect y="200" width="1000" height="400" fill="url(#ffW)"/>${[230, 260, 300].map(y => `<path d="M0 ${y} Q60 ${y - 6} 120 ${y} T240 ${y} T360 ${y} T480 ${y} T600 ${y} T720 ${y} T840 ${y} T960 ${y} T1080 ${y}" stroke="#fff" stroke-width="2" fill="none" opacity=".35"/>`).join('')}
      <rect x="760" y="150" width="240" height="30" fill="#a8723f" stroke="#5a3a1a" stroke-width="4"/>${[790, 860, 930].map(x => `<rect x="${x}" y="180" width="16" height="120" fill="#7a4a24"/>`).join('')}<path d="M840 150 L700 60" stroke="#5a3a1a" stroke-width="6"/><path d="M700 60 Q690 120 690 200" stroke="#fff" stroke-width="1.5" fill="none" id="ffLine"/></svg>
      <div class="ff-bobber" id="ffB"></div>`});
    S.querySelector('.rc-top').classList.add('ff-top');
    gmLater(round, 600); azLoop(r, tick);
  }
  function round(){
    const r = R; if (r.done) return; if (r.over){ azEnd(r, S, 'fishing-frenzy', {}); return; }
    const q = azQ(r, S), lanes = gmShuffle([46, 60, 74, 88]), L = S.querySelector('#azL'); L.innerHTML = '';
    r.gold = Math.random() < .18;
    r.objs = q.ch.map((c, i) => { const dir = Math.random() < .5 ? 1 : -1, el = document.createElement('button'); el.className = 'ff-o' + (dir < 0 ? ' left' : ''); el.dataset.gb = 'f' + i;
      el.innerHTML = fish(['#3d7bf0', '#e5383b', '#8b5cf6', '#3fbf6a'][i], r.gold && i === q.ok) + azTxt(c); L.appendChild(el);
      return {i, el, x: dir > 0 ? -12 - Math.random() * 20 : 112 + Math.random() * 20, y: lanes[i], v: dir * (8 + Math.random() * 4) * r.spd, ph: Math.random() * 6}; });
  }
  function tick(dt){
    const r = R; if (r.frenzy > 0){ r.frenzy -= dt; if (r.frenzy <= 0) S.querySelector('#azF').classList.remove('frenzy'); }
    if (!r.objs.length) return;
    r.objs.forEach(o => { if (o.gone) return; o.x += o.v * dt; o.ph += dt * 3; azPos(o.el, o.x, o.y + Math.sin(o.ph) * 1.2); });
    const rt = r.objs.find(o => o.i === r.q.ok);
    if (!r.res && rt && (rt.x > 116 || rt.x < -16)){ azMiss(r, S, 'It got away!'); }
    if (r.res && r.objs.every(o => o.gone || o.x > 116 || o.x < -16)){ r.objs = []; gmLater(round, 300); }
  }
  function act(a){
    const r = R; if (r.done || r.res || a[0] !== 'f') return; const o = r.objs.find(x => x.i === +a.slice(1)); if (!o || o.gone) return;
    const b = S.querySelector('#ffB'); b.style.left = o.x + '%'; b.style.top = o.y + '%'; b.classList.remove('on'); void b.offsetWidth; b.classList.add('on');
    const sc = r.score, ok = azAns(r, S, o.i, o.el); o.gone = true; o.el.classList.add(ok ? 'reel' : 'snap');
    if (ok){ const lb = Math.round((2 + Math.random() * 6) * (r.gold ? 3 : 1) * (r.frenzy > 0 ? 2 : 1) * 10) / 10; r.lb += lb; r.score = sc + Math.round((r.score - sc) * (r.gold ? 3 : 1) * (r.frenzy > 0 ? 2 : 1)); azChips(r, S);
      gbFeed(S, `<b class="rc-good">Caught a ${lb} lb ${r.gold ? 'golden fish' : 'fish'}!</b> ${r.lb.toFixed(1)} lb in the bucket.`);
      if (r.gold) gmEvent(S, {icon: 'coins', title: 'Golden fish!', tone: 'gold', text: `${lb} lb: triple points!`, ms: 1200});
      if (r.right % 6 === 0){ r.frenzy = 15; S.querySelector('#azF').classList.add('frenzy'); gmEvent(S, {icon: 'wave', title: 'Frenzy!', tone: 'good', text: 'Everything counts double for 15 seconds.', ms: 1300}); } }
    else { const rt = r.objs.find(x => x.i === r.q.ok); if (rt) rt.el.classList.add('show'); gbFeed(S, S.querySelector('#gbFeed').innerHTML.replace('Not quite', 'Snap! Wrong fish')); }
    r.objs.forEach(x => { if (!x.gone) x.v *= ok ? 3 : 1.6; });
  }
  return {start, act, answer(){}, next(){}};
})();

/* =========================================================================================
   Café rush: behind the counter of a little café. Each customer’s order is a question; the dishes on the counter are
   the answers. Serve the right one before they lose patience. Tips grow as you upgrade your menu.
   ========================================================================================= */
GB['caf-rush'] = (() => {
  let R, S;
  const DISH = ['<ellipse cx="50" cy="62" rx="40" ry="12" fill="#fff" stroke="#9aa3ad" stroke-width="3"/><path d="M24 58 Q50 20 76 58Z" fill="#f0a500" stroke="#a36a00" stroke-width="3"/><circle cx="42" cy="46" r="4" fill="#e5383b"/><circle cx="58" cy="50" r="4" fill="#3fbf6a"/>',
    '<path d="M30 30 H70 L64 80 H36Z" fill="#fff" stroke="#9aa3ad" stroke-width="3"/><path d="M33 40 H67 L63 76 H37Z" fill="#6b3a1a"/><path d="M70 42 Q86 46 82 60 Q78 70 66 66" stroke="#9aa3ad" stroke-width="5" fill="none"/><path d="M44 22 q4 -8 0 -14 M56 22 q4 -8 0 -14" stroke="#ccc" stroke-width="3" fill="none"/>',
    '<ellipse cx="50" cy="66" rx="40" ry="12" fill="#fff" stroke="#9aa3ad" stroke-width="3"/><path d="M22 62 Q22 34 50 34 Q78 34 78 62Z" fill="#c98a4b" stroke="#7a4a24" stroke-width="3"/><path d="M24 50 H76" stroke="#3fbf6a" stroke-width="5"/><path d="M24 56 H76" stroke="#e5383b" stroke-width="4"/>',
    '<path d="M28 34 L50 82 L72 34Z" fill="#c98a4b" stroke="#7a4a24" stroke-width="3"/><circle cx="50" cy="28" r="16" fill="#ff8fb1" stroke="#b3366a" stroke-width="3"/><circle cx="44" cy="20" r="3" fill="#e5383b"/>'];
  const guest = n => `<svg viewBox="0 0 120 150" class="cr-g"><path d="M18 150 Q20 92 60 90 Q100 92 102 150Z" fill="${['#3d7bf0', '#e5383b', '#8b5cf6', '#3fbf6a', '#f0a500'][n % 5]}" stroke="#2b1a0e" stroke-width="4"/><circle cx="60" cy="60" r="28" fill="${['#f2c9a0', '#c98b5a', '#8a5a3a', '#f7dcc0'][n % 4]}" stroke="#2b1a0e" stroke-width="4"/><path d="M32 54 Q60 ${22 + n % 3 * 6} 88 54" fill="${['#3b200c', '#1b1d24', '#a36a00', '#7a1416'][n % 4]}" stroke="#2b1a0e" stroke-width="4"/><circle cx="50" cy="62" r="3.5" fill="#2b1a0e"/><circle cx="70" cy="62" r="3.5" fill="#2b1a0e"/><path class="cr-mouth" d="M50 74 Q60 80 70 74" stroke="#2b1a0e" stroke-width="3" fill="none"/></svg>`;
  function start(r, st){
    R = r; S = st; r.tips = 0; r.mult = 1; r.n = 0;
    azStart(r, st, {back: '← Close the café', tip: 'Read the order, then tap the dish with the right answer before the customer’s patience runs out.', scene: `<svg class="az-bg" viewBox="0 0 1000 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><rect width="1000" height="600" fill="#f7e3c8"/>${Array.from({length: 14}, (_, k) => `<rect x="${k * 74}" y="0" width="37" height="330" fill="#f2d6b0"/>`).join('')}
      <rect x="80" y="40" width="240" height="150" rx="8" fill="#2b3a2a" stroke="#7a4a24" stroke-width="10"/><text x="200" y="90" text-anchor="middle" font-family="Caveat, cursive" font-size="38" fill="#fff">Today’s menu</text><path d="M120 120 H280 M120 150 H250" stroke="#fff" stroke-width="3" opacity=".6"/>
      <rect x="680" y="60" width="240" height="130" rx="10" fill="#bfe6ff" stroke="#fff" stroke-width="10"/><path d="M800 60 V190 M680 125 H920" stroke="#fff" stroke-width="6"/>
      <rect y="330" width="1000" height="40" fill="#a8723f"/><rect y="370" width="1000" height="230" fill="#7a4a24"/><path d="M0 370 H1000" stroke="#5a3a1a" stroke-width="6"/></svg>
      <div class="cr-line" id="crLine"></div><div class="cr-pat"><i id="crP"></i></div><div class="cr-counter" id="crC"></div>`});
    S.querySelector('.rc-top').classList.add('cr-top'); S.querySelector('#azQ').classList.add('cr-order');
    gmLater(round, 600); azLoop(r, tick);
  }
  function round(){
    const r = R; if (r.done) return; if (r.over){ azEnd(r, S, 'caf-rush', {}); return; }
    r.n++; const q = azQ(r, S); r.t = 0; r.lim = Math.max(6, 15 / r.spd);
    S.querySelector('#azQ .az-qk').textContent = 'Order up';
    S.querySelector('#crLine').innerHTML = [0, 1, 2].map(k => `<div class="cr-gw${k ? ' wait' : ''}">${guest(r.n + k)}</div>`).join('');
    S.querySelector('#crC').innerHTML = q.ch.map((c, i) => `<button class="cr-d" data-gb="d${i}"><svg viewBox="0 0 100 90">${DISH[(i + r.n) % DISH.length]}</svg>${azTxt(c)}</button>`).join('');
  }
  function tick(dt){
    const r = R; if (r.res || r.t == null) return; r.t += dt; const f = 1 - r.t / r.lim; azBar(S, '.cr-pat', f);
    const g = S.querySelector('.cr-gw'); if (g) g.classList.toggle('mad', f < .35);
    if (f <= 0){ azMiss(r, S, 'The customer walked out!'); g?.classList.add('leave'); S.querySelector(`[data-gb="d${r.q.ok}"]`)?.classList.add('show'); gmLater(round, 1700); }
  }
  function act(a){
    const r = R; if (r.done || r.res || a[0] !== 'd') return; const i = +a.slice(1), el = S.querySelector(`[data-gb="d${i}"]`), left = 1 - r.t / r.lim, ok = azAns(r, S, i, el), g = S.querySelector('.cr-gw');
    if (ok){ const tip = Math.round((2 + left * 6) * r.mult * 100) / 100; r.tips += tip; el.classList.add('served'); g?.classList.add('happy');
      gbFeed(S, `<b class="rc-good">Served! +$${tip.toFixed(2)} tip</b> · $${r.tips.toFixed(2)} in the jar`);
      if (r.right % 5 === 0){ r.mult += .25; gmEvent(S, {icon: 'burst', kicker: `${r.right} served`, title: 'Menu upgrade!', tone: 'gold', text: `Tips are now ×${r.mult.toFixed(2)}.`, ms: 1200}); } }
    else { g?.classList.add('mad', 'leave'); S.querySelector(`[data-gb="d${r.q.ok}"]`)?.classList.add('show'); }
    gmLater(round, ok ? 1000 : 1800);
  }
  return {start, act, answer(){}, next(){}};
})();

/* =========================================================================================
   Brick breaker: a neon arcade cabinet. Bounce the ball with your paddle. Four bricks carry the answers: smash the
   right one for big points and a new question. Wrong-answer bricks are steel and only crack. Drop the ball and you
   lose a life.
   ========================================================================================= */
GB['brick-breaker'] = (() => {
  let R, S;
  function start(r, st){
    R = r; S = st; r.px = 50; r.keys = {};
    azStart(r, st, {back: '← Step away from the cabinet', tip: 'Move the paddle with your mouse, finger or the arrow keys. Smash the brick with the right answer; the others are steel.', scene: `<div class="bb-bg"></div><div class="bb-bricks" id="bbW"></div><div class="bb-ball" id="bbB"></div><div class="bb-pad" id="bbP"></div>`});
    S.querySelector('.rc-top').classList.add('bb-top');
    const F = S.querySelector('#azF'), mv = x => { const b = F.getBoundingClientRect(); r.px = Math.max(8, Math.min(92, (x - b.left) / b.width * 100)); };
    F.addEventListener('pointermove', e => mv(e.clientX)); F.addEventListener('pointerdown', e => { mv(e.clientX); if (r.stuck) launch(); });
    serve(); bricks(); azLoop(r, tick);
  }
  function serve(){ const r = R; r.stuck = true; r.bx = r.px; r.by = 88; r.vx = 0; r.vy = 0; }
  function launch(){ const r = R; r.stuck = false; const sp = 46 * Math.min(1.6, r.spd); r.vx = (Math.random() - .5) * sp * .9; r.vy = -sp; }
  function bricks(){
    const r = R; if (r.over){ azEnd(r, S, 'brick-breaker', {}); return; }
    // never drop a new wall onto the ball: wait until it is back down near the paddle
    if (!r.stuck && r.by < 64){ r.wait = true; return; } r.wait = false;
    const q = azQ(r, S);
    // each column hangs 1 to 3 bricks from the top. An answer is always the lowest brick in its column, with
    // nothing under it, so the ball can reach every answer straight from the paddle.
    const n = q.ch.length, cols = Math.max(4, n), w = 88 / cols, ansCol = gmShuffle([...Array(cols).keys()]).slice(0, n);
    r.bw = w / 2 - 1; r.bricks = []; let k = 0;
    for (let c = 0; c < cols; c++){
      const h = 1 + Math.floor(Math.random() * 3), a = ansCol.indexOf(c);
      for (let row = 0; row < h; row++) r.bricks.push({k: k++, i: row === h - 1 ? a : -1, x: 6 + c * w + w / 2, y: 32 + row * 9, alive: true, crack: 0});
    }
    S.querySelector('#bbW').innerHTML = r.bricks.map(b => `<i class="bb-k${b.i >= 0 ? ' ans' : ''}" id="bk${b.k}" style="left:${b.x}%;top:${b.y}%;width:${w - 2}%">${b.i >= 0 ? azTxt(q.ch[b.i]) : ''}</i>`).join('');
  }
  function tick(dt){
    const r = R; if (r.done) return; if (r.keys.L) r.px = Math.max(8, r.px - 90 * dt); if (r.keys.R) r.px = Math.min(92, r.px + 90 * dt);
    const F = S.querySelector('#azF'); if (!F) return; const W = F.clientWidth, H = F.clientHeight, ar = W / H;
    if (r.wait && (r.stuck || r.by >= 64)) bricks();
    if (r.stuck){ r.bx = r.px; r.by = 88; }
    else {
      r.bx += r.vx * dt / ar; r.by += r.vy * dt;
      if (r.bx < 1.5){ r.bx = 1.5; r.vx = Math.abs(r.vx); } if (r.bx > 98.5){ r.bx = 98.5; r.vx = -Math.abs(r.vx); } if (r.by < 26){ r.by = 26; r.vy = Math.abs(r.vy); }
      // the paddle: where it hits decides the angle
      if (r.vy > 0 && r.by > 88 && r.by < 92 && Math.abs(r.bx - r.px) < 9){ r.vy = -Math.abs(r.vy); r.vx = (r.bx - r.px) / 9 * 50 * Math.min(1.6, r.spd); }
      if (r.by > 102){ r.streak = 0; r.lives--; azChips(r, S); gbFeed(S, '<b class="rc-bad">Dropped the ball!</b>'); F.classList.remove('hurt'); void F.offsetWidth; F.classList.add('hurt'); if (r.lives <= 0){ r.over = true; azEnd(r, S, 'brick-breaker', {}); return; } if (r.lives === 1) gmEvent(S, {icon: 'heart', title: 'Last ball!', tone: 'bad', ms: 1000}); serve(); }
      const bw = r.bw || 10, bh = 4.2;
      for (const b of r.bricks){ if (!b.alive) continue; if (Math.abs(r.bx - b.x) < bw + .8 && Math.abs(r.by - b.y) < bh + .8){
        const dx = (r.bx - b.x) / bw, dy = (r.by - b.y) / bh; if (Math.abs(dx) > Math.abs(dy)) r.vx = Math.sign(dx) * Math.abs(r.vx || 10); else r.vy = Math.sign(dy) * Math.abs(r.vy);
        hit(b); break; } }
    }
    const B = S.querySelector('#bbB'), P = S.querySelector('#bbP'); if (B){ B.style.left = r.bx + '%'; B.style.top = r.by + '%'; } if (P) P.style.left = r.px + '%';
  }
  function hit(b){
    const r = R, el = S.querySelector('#bk' + b.k);
    if (b.i < 0){ b.alive = false; el.classList.add('gone'); r.score += 10; azChips(r, S); return; }
    if (b.i === r.q.ok){ b.alive = false; azAns(r, S, b.i, el); el.classList.add('gone'); r.bricks.forEach(x => { const e = S.querySelector('#bk' + x.k); if (x.alive && x.i >= 0) e.classList.add('fade'); }); gmLater(bricks, 700); r.bricks.forEach(x => { if (x.i >= 0) x.alive = false; }); return; }
    // a wrong answer: steel. The first knock counts as your answer.
    el.classList.add('steel'); el.classList.remove('ping'); void el.offsetWidth; el.classList.add('ping');
    if (!r.res){ azAns(r, S, b.i, el); S.querySelector('#bk' + r.bricks.find(x => x.i === r.q.ok).k).classList.add('show'); r.bricks.forEach(x => { if (x.i >= 0) x.alive = false; }); gmLater(bricks, 1600); }
  }
  const kd = e => { if (!GMR || GMR.id !== 'brick-breaker' || !R || R.done) return; if (e.key === 'ArrowLeft' || e.key === 'ArrowRight'){ e.preventDefault(); R.keys[e.key === 'ArrowLeft' ? 'L' : 'R'] = e.type === 'keydown'; } if (e.type === 'keydown' && e.key === ' ' && R.stuck){ e.preventDefault(); launch(); } };
  document.addEventListener('keydown', kd); document.addEventListener('keyup', kd);
  return {start, act(){}, answer(){}, next(){}};
})();

/* =========================================================================================
   Stacker: a toy-block tower on a playroom floor. A block slides back and forth, showing a different answer each time
   it turns around. Tap to drop it while it shows the right answer, lined up over the block below: whatever hangs over
   the edge falls off. Drop a wrong answer and it lands crooked (a life).
   ========================================================================================= */
GB['stacker'] = (() => {
  let R, S;
  const COL = ['#e5383b', '#f0a500', '#ffd34d', '#3fbf6a', '#1fa3c9', '#3d7bf0', '#8b5cf6'];
  function start(r, st){
    R = r; S = st; r.rows = [{x: 30, w: 40}];
    azStart(r, st, {back: '← Tidy up the blocks', tip: 'Tap to drop the block while it shows the right answer, lined up over the one below.', scene: `<svg class="az-bg" viewBox="0 0 1000 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><rect width="1000" height="600" fill="#fdf0e0"/>${Array.from({length: 10}, (_, k) => `<path d="M${k * 110} 0 V470" stroke="#f6d9b8" stroke-width="40"/>`).join('')}<rect x="760" y="80" width="160" height="120" fill="#bfe6ff" stroke="#fff" stroke-width="10"/><circle cx="160" cy="130" r="50" fill="#ffd34d" opacity=".4"/>
      <rect y="470" width="1000" height="130" fill="#c98a4b"/>${Array.from({length: 10}, (_, k) => `<path d="M${k * 110} 470 V600" stroke="#a8723f" stroke-width="4"/>`).join('')}</svg>
      <div class="st-tower" id="stT"></div><button class="st-drop" data-gb="drop">Drop</button>`});
    S.querySelector('.rc-top').classList.add('st-top');
    gmLater(next, 500); azLoop(r, tick);
  }
  function next(){
    const r = R; if (r.done) return; if (r.over){ azEnd(r, S, 'stacker', {}); return; }
    const q = azQ(r, S), top = r.rows[r.rows.length - 1]; r.cur = {x: 0, w: top.w, dir: 1, k: Math.floor(Math.random() * q.ch.length), v: (24 + r.lvl * 4)}; r.dropping = false; draw();
  }
  function tick(dt){
    const r = R; if (!r.cur || r.dropping || r.res) return; const c = r.cur; c.x += c.dir * c.v * dt;
    if (c.x <= 0 || c.x + c.w >= 100){ c.x = Math.max(0, Math.min(100 - c.w, c.x)); c.dir *= -1; c.k = (c.k + 1) % r.q.ch.length; draw(); return; }
    const el = S.querySelector('.st-cur'); if (el) el.style.left = c.x + '%';
  }
  const rowY = k => k * 46;
  function draw(){
    const r = R, n = r.rows.length, shift = Math.max(0, n - 6) * 46, c = r.cur;
    S.querySelector('#stT').style.transform = `translateY(${shift}px)`;
    S.querySelector('#stT').innerHTML = r.rows.map((b, k) => `<i class="st-b" style="left:${b.x}%;width:${b.w}%;bottom:${rowY(k)}px;--c:${COL[k % COL.length]}"></i>`).join('') +
      (c ? `<button class="st-b st-cur${c.state ? ' ' + c.state : ''}" data-gb="drop" style="left:${c.x}%;width:${c.w}%;bottom:${rowY(n)}px;--c:${COL[n % COL.length]}">${azTxt(r.q.ch[c.k])}</button>` : '');
  }
  function act(a){
    const r = R; if (r.done || a !== 'drop' || !r.cur || r.dropping || r.res) return; r.dropping = true;
    const c = r.cur, top = r.rows[r.rows.length - 1], ok = azHit(r, S, c.k);
    if (ok){ const l = Math.max(c.x, top.x), rr = Math.min(c.x + c.w, top.x + top.w), w = rr - l;
      if (w <= 1){ c.state = 'fall'; draw(); r.streak = 0; r.lives--; azChips(r, S); gbFeed(S, '<b class="rc-bad">Right answer, but it missed the tower!</b>'); if (r.lives <= 0) r.over = true; }
      else { r.rows.push({x: l, w}); c.state = 'land'; gbFeed(S, `<b class="rc-good">Stacked!</b>${w < c.w - .5 ? ` A bit hung over the edge.` : ' Perfectly lined up!'}`);
        if (w >= c.w - .5){ r.score += 100 * r.lvl; azChips(r, S); gmToast(S, {icon: 'burst', html: '<b>Perfect drop!</b> +' + 100 * r.lvl, tone: 'good'}); }
        r.cur = null; draw(); }
    } else { c.state = 'crooked'; draw(); }
    gmLater(next, ok ? 600 : 1700);
  }
  return {start, act, answer(){}, next(){}};
})();

/* =========================================================================================
   Basketball: an indoor court. Four hoops on the wall carry the answers; tap the right hoop to shoot. Every make in a
   row moves you further out and is worth more. Miss three and the game’s over.
   ========================================================================================= */
GB['basketball'] = (() => {
  let R, S;
  const SPOTS = [[16, 50], [39, 44], [61, 44], [84, 50]];
  function start(r, st){
    R = r; S = st; r.dist = 0;
    azStart(r, st, {back: '← Leave the court', tip: 'Tap the hoop with the right answer to shoot. Each make in a row moves you further out. Beat the shot clock!', scene: `<svg class="az-bg" viewBox="0 0 1000 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><rect width="1000" height="600" fill="#2a3a5a"/>${Array.from({length: 7}, (_, k) => `<rect x="${k * 150 - 20}" y="20" width="110" height="60" rx="8" fill="#3a4a6a"/>`).join('')}<rect y="100" width="1000" height="300" fill="#3a4f7a"/>
      <rect y="400" width="1000" height="200" fill="#d9a466"/>${Array.from({length: 14}, (_, k) => `<path d="M${k * 74} 400 V600" stroke="#c48a50" stroke-width="3"/>`).join('')}<path d="M180 600 Q500 380 820 600" stroke="#fff" stroke-width="6" fill="none"/><path d="M380 600 Q500 520 620 600" stroke="#fff" stroke-width="6" fill="none"/></svg>
      ${SPOTS.map(([x, y], k) => `<div class="bk-h" id="bkH${k}" style="left:${x}%;top:${y}%"><svg viewBox="0 0 160 150"><rect x="10" y="4" width="140" height="90" rx="6" fill="#fff" stroke="#c0392b" stroke-width="5"/><rect x="52" y="40" width="56" height="40" fill="none" stroke="#c0392b" stroke-width="4"/><ellipse cx="80" cy="96" rx="34" ry="8" fill="none" stroke="#f08a00" stroke-width="6"/><path d="M48 98 L60 140 M68 102 L72 144 M92 102 L88 144 M112 98 L100 140 M54 118 H106 M60 134 H100" stroke="#fff" stroke-width="3"/></svg><button class="bk-sign" data-gb="h${k}"></button></div>`).join('')}
      <div class="bk-clock"><i id="bkC"></i></div><div class="bk-ball" id="bkB"><svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="27" fill="#f08a00" stroke="#7a3a0a" stroke-width="3"/><path d="M3 30 H57 M30 3 V57 M10 12 Q30 30 10 48 M50 12 Q30 30 50 48" stroke="#7a3a0a" stroke-width="2.5" fill="none"/></svg></div><div class="bk-dist" id="bkD"></div>`});
    S.querySelector('.rc-top').classList.add('bk-top');
    gmLater(round, 600); azLoop(r, tick);
  }
  function round(){
    const r = R; if (r.done) return; if (r.over){ azEnd(r, S, 'basketball', {}); return; }
    const q = azQ(r, S); r.t = 0; r.lim = Math.max(4, 10 / r.spd - r.dist * .3); r.shot = null;
    const spots = gmShuffle([0, 1, 2, 3]); r.map = {};
    [0, 1, 2, 3].forEach(k => { const h = S.querySelector('#bkH' + k); h.className = 'bk-h'; h.hidden = true; });
    q.ch.forEach((c, i) => { const k = spots[i]; r.map[k] = i; const h = S.querySelector('#bkH' + k); h.hidden = false; h.querySelector('.bk-sign').innerHTML = azTxt(c); });
    const b = S.querySelector('#bkB'); b.className = 'bk-ball'; b.style.left = '50%'; b.style.top = (88 - Math.min(6, r.dist) * 2) + '%';
    S.querySelector('#bkD').textContent = r.dist >= 6 ? 'Half court!' : r.dist >= 3 ? '3-point range' : r.dist ? `${r.dist} in a row` : 'Free throw line';
  }
  function tick(dt){
    const r = R; if (r.shot){ const s = r.shot; s.t += dt / .7; const t = Math.min(1, s.t), x = s.x0 + (s.x1 - s.x0) * t, y = s.y0 + (s.y1 - s.y0) * t - Math.sin(t * Math.PI) * 30;
      const b = S.querySelector('#bkB'); b.style.left = x + '%'; b.style.top = y + '%'; b.style.transform = `translate(-50%,-50%) rotate(${t * 540}deg) scale(${1 - t * .35})`;
      if (t >= 1){ r.shot = null; b.classList.add(s.ok ? 'swish' : 'clank'); } return; }
    if (r.res || r.t == null) return; r.t += dt; azBar(S, '.bk-clock', 1 - r.t / r.lim);
    if (r.t >= r.lim){ r.dist = 0; azMiss(r, S, 'Shot clock!'); const k = Object.keys(r.map).find(k => r.map[k] === r.q.ok); S.querySelector('#bkH' + k)?.classList.add('show'); gmLater(round, 1600); }
  }
  function act(a){
    const r = R; if (r.done || r.res || a[0] !== 'h') return; const k = +a.slice(1), i = r.map[k]; if (i == null) return;
    const h = S.querySelector('#bkH' + k), sc = r.score, ok = azAns(r, S, i, h);
    if (ok){ r.dist++; r.score = sc + Math.round((r.score - sc) * (1 + Math.min(6, r.dist - 1) * .25)); azChips(r, S); if (r.dist === 3) gmEvent(S, {icon: 'burst', title: '3-point range!', tone: 'gold', text: 'Shots are worth more from out here.', ms: 1000}); if (r.dist === 6) gmEvent(S, {icon: 'burst', title: 'Half court!', tone: 'gold', text: 'Maximum points per shot.', ms: 1000}); }
    else { r.dist = 0; const kr = Object.keys(r.map).find(x => r.map[x] === r.q.ok); S.querySelector('#bkH' + kr)?.classList.add('show'); }
    const b = S.querySelector('#bkB'), [hx, hy] = SPOTS[k]; r.shot = {t: 0, ok, x0: parseFloat(b.style.left), y0: parseFloat(b.style.top), x1: hx + (ok ? 0 : (Math.random() < .5 ? -6 : 6)), y1: hy + 6};
    gmLater(round, ok ? 1300 : 1900);
  }
  return {start, act, answer(){}, next(){}};
})();

/* =========================================================================================
   Speed round: a game-show stage with a giant clock. As many right as you can in 60 seconds; every 3 in a row adds
   3 seconds. Wrong answers just cost time.
   ========================================================================================= */
GB['speed-round'] = (() => {
  let R, S;
  function start(r, st){
    R = r; S = st; r.end = Date.now() + 60000; r.right = 0; r.streak = 0; r.best = 0;
    gbFrame(st, `<svg class="rc-scene" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="1440" height="420" fill="#140a2e"/>${Array.from({length: 18}, (_, k) => `<path d="M720 420 L${k * 85} 0" stroke="${k % 2 ? '#ff3d9a' : '#3dd6ff'}" stroke-width="10" opacity=".14"/>`).join('')}
      <g transform="translate(720 200)"><circle r="150" fill="#1d0f44" stroke="#ffd34d" stroke-width="12"/><circle r="128" fill="none" stroke="#3dd6ff" stroke-width="6" stroke-dasharray="4 16"/><circle class="sr-ring" r="140" fill="none" stroke="#ff3d9a" stroke-width="14" stroke-dasharray="880" transform="rotate(-90)"/><text id="srT" y="30" text-anchor="middle" font-family="'Archivo Black',sans-serif" font-size="96" fill="#fff">60</text></g>
      ${Array.from({length: 24}, (_, k) => `<circle cx="${40 + k * 60}" cy="400" r="8" fill="${k % 2 ? '#ffd34d' : '#fff'}" class="sr-bulb"/>`).join('')}</svg>`, '← Leave the stage', gbChip(0, 'right') + gbChip(0, 'streak'));
    S.querySelector('#gbMain').innerHTML = gbPanel(); gbAsk(r, S); gbFeed(S, 'As many right as you can. Every 3 in a row adds 3 seconds.');
    gmEvery(() => { const r = R; if (r.done) return; const left = Math.max(0, (r.end - Date.now()) / 1000); const t = S.querySelector('#srT'); if (t) t.textContent = Math.ceil(left); const ring = S.querySelector('.sr-ring'); if (ring) ring.style.strokeDashoffset = 880 * (1 - Math.min(1, left / 60));
      S.querySelector('.rc-top').classList.toggle('sr-hurry', left < 10); if (!left) finish(); }, 100);
  }
  function answer(i){
    const r = R; if (r.locked || r.done) return; const ok = gbMark(r, S, i);
    if (ok){ r.right++; r.streak++; r.best = Math.max(r.best, r.streak); if (r.streak % 3 === 0){ r.end += 3000; gmToast(S, {icon: 'burst', html: `<b>${r.streak} in a row:</b> +3 seconds!`, tone: 'good'}); } gbFeed(S, '<b class="rc-good">Right!</b>'); }
    else { r.streak = 0; gbFeed(S, gmFeedHtml(r.q, i)); }
    S.querySelector('#gbChips').innerHTML = gbChip(r.right, 'right') + gbChip(r.streak, 'streak');
    gmLater(() => { if (!r.done) gbAsk(r, S); }, ok ? 350 : 1600);
  }
  function finish(){
    const r = R; if (r.done) return; r.done = true; const prev = (GM.rec['speed-round'] || {}).best || 0;
    gmRec('speed-round', x => { x.best = Math.max(x.best || 0, r.right); });
    gmEvent(S, {icon: 'alert', title: 'Time!', tone: 'info', text: `${r.right} right`, ms: 1200});
    gmLater(() => gbResult(S, r, {medal: r.right, cls: r.right > prev ? 'p1' : '', title: r.right > prev ? 'New record!' : `${r.right} right in the round`, sub: `${r.log.length} answered · best streak ${r.best}${prev ? ` · your best: ${Math.max(prev, r.right)}` : ''}`, again: 'Go again'}), 1300);
  }
  return {start, answer, act(){}, next(){}};
})();

Object.assign(GM_HOW, {
  'tower': 'The crane swings blocks carrying the answers. Tap the right one to drop it on your tower before the crane’s timer runs out. A wrong block crashes and the tower wobbles: that’s a life. Three lives; it speeds up every 5 right.',
  'fishing-frenzy': 'Fish swim past carrying the answers. Tap the right one to hook it before it swims off. Golden fish are worth triple, and every 6th catch starts a frenzy: double everything for 15 seconds. Hooking a wrong fish, or letting the right one go, costs a life.',
  'caf-rush': 'Each customer’s order is a question; the dishes on the counter are the answers. Serve the right dish before their patience runs out. Faster service, bigger tips, and every 5 served upgrades your menu. A wrong dish or a walk-out costs a life.',
  'brick-breaker': 'Move the paddle with your mouse, finger or the arrow keys; tap or press space to launch. Four bricks carry the answers: smash the right one for big points and a new question. The wrong ones are steel; knocking one first counts as a wrong answer. Drop the ball and you lose a life.',
  'stacker': 'A block slides back and forth, showing a different answer each time it turns around. Tap to drop it while it shows the right answer, lined up over the block below: whatever hangs over the edge falls off. Drop a wrong answer and it lands crooked, which costs a life.',
  'basketball': 'Four hoops carry the answers. Tap the right hoop to shoot before the shot clock runs out. Each make in a row moves you further out and is worth more. Three misses and the game’s over.',
  'speed-round': 'As many right answers as you can in 60 seconds. Every 3 in a row adds 3 seconds to the clock. A wrong answer just costs you time.'});
['tower', 'fishing-frenzy', 'caf-rush', 'brick-breaker', 'stacker', 'basketball', 'speed-round'].forEach(id => { GM_PLAYS[id] = () => GB[id]; if (!GM_LEN[id]) GM_LEN[id] = []; });
