/* ---------- Games: Arcade (part 1) ----------
   In these the answers are part of the action, not a question box between moves: you whack, pop, blast, slice or
   eat the right answer. One try per question: a wrong hit costs a life, and so does letting the right answer get away.
   Every 5 right answers the game speeds up. */

// the shared arcade frame: a play field (the game's world, with the question on a banner at its top), lives, score
function azStart(r, st, o){
  r.lives = 3; r.score = 0; r.streak = 0; r.lvl = 1; r.right = 0; r.spd = 1; r.objs = [];
  gbFrame(st, `<div class="az-field" id="azF">${o.scene}<div class="az-q" id="azQ"></div><div class="az-layer" id="azL"></div></div>`, o.back, '');
  st.querySelector('.rc-top').classList.add('az-top');
  st.querySelector('#gbMain').innerHTML = `${o.below || ''}<div class="rc-foot"><div class="rc-meter" id="gbMeter"></div><div class="rc-feed" id="gbFeed">${o.tip}</div></div>`;
  azChips(r, st);
}
function azChips(r, S){
  S.querySelector('#gbChips').innerHTML = `<div class="rc-score az-hearts">${[0, 1, 2].map(k => `<i class="${k < r.lives ? '' : 'gone'}">${GM_EV_IC.heart ? `<svg viewBox="0 0 120 120">${GM_EV_IC.heart}</svg>` : '♥'}</i>`).join('')}</div>` + gbChip(r.score.toLocaleString(), 'score') + gbChip(r.lvl, 'level');
  gbMeter(S, `<span>Streak</span><b class="gb-big">${r.streak}</b><span>${r.streak >= 5 ? '×2 points' : 'in a row'}</span>`);
}
function azQ(r, S){
  r.q = gmNextQ(); r.qAt = Date.now(); r.res = false;
  const b = S.querySelector('#azQ'); b.innerHTML = `<span class="az-qk">Question ${r.log.length + 1}</span><span class="az-qt">${qInline(r.q.q)}</span>`; b.classList.remove('in'); void b.offsetWidth; b.classList.add('in');
  return r.q;
}
// a hit on answer i: score it, count it, and say so. Returns whether it was right.
function azHit(r, S, i){
  if (r.res) return null; r.res = true; const ok = gmRecord(r.q, i);
  if (ok){ r.right++; r.streak++; const pts = Math.round((100 + Math.max(0, 6000 - (Date.now() - r.qAt)) / 60) * r.lvl * (r.streak >= 5 ? 2 : 1)); r.score += pts;
    gbFeed(S, `<b class="rc-good">Right! +${pts}</b>${r.streak === 5 ? ' Five in a row: double points!' : ''}`);
    if (r.streak === 5) gmEvent(S, {icon: 'burst', kicker: 'Five in a row', title: 'Combo ×2!', tone: 'gold', text: 'Double points until you miss.', ms: 1100});
    if (r.right % 5 === 0){ r.lvl++; r.spd = 1 + (r.lvl - 1) * .16; gmEvent(S, {icon: 'flag', title: `Level ${r.lvl}`, tone: 'info', text: 'Faster now!', ms: 1000}); } }
  else azLose(r, S, gmFeedHtml(r.q, i));
  azChips(r, S); return ok;
}
// the right answer got away
function azMiss(r, S, why){ if (r.res) return; r.res = true; gmRecord(r.q, -1); azLose(r, S, `<b class="rc-bad">${why}</b> The answer was <b>${qInline(r.q.ch[r.q.ok])}</b>.${r.q.review ? ` <span class="gm-rev">Review: ${qInline(r.q.review)}</span>` : ''}`); azChips(r, S); }
function azLose(r, S, html){
  r.streak = 0; r.lives--; gbFeed(S, html);
  const f = S.querySelector('#azF'); f.classList.remove('hurt'); void f.offsetWidth; f.classList.add('hurt');
  if (r.lives === 1) gmEvent(S, {icon: 'heart', title: 'Last life!', tone: 'bad', text: 'One more miss and it’s over.', ms: 1100});
  if (r.lives <= 0) r.over = true;
}
// the game loop: dt in seconds, paused while an event card is up
function azLoop(r, fn){
  let last = performance.now();
  const step = t => { if (GMR !== r || r.done) return; const dt = Math.min(.05, (t - last) / 1000); last = t; if (!gmEvBusy()) fn(dt); requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
function azEnd(r, S, id, o){
  if (r.done) return; r.done = true; const prev = (GM.rec[id] || {}).best || 0;
  gmRec(id, x => { x.best = Math.max(x.best || 0, r.score); });
  gmEvent(S, {icon: 'skull', title: 'Game over', tone: 'bad', text: `${r.right} right · ${r.score.toLocaleString()} points`, ms: 1300});
  gmLater(() => gbResult(S, r, {medal: r.lvl, cls: r.score > prev ? 'p1' : '', title: r.score > prev ? 'New high score!' : `${r.score.toLocaleString()} points`, sub: `Level ${r.lvl} · ${r.right} right out of ${r.log.length}${prev ? ` · your best: ${Math.max(prev, r.score).toLocaleString()}` : ''}`, again: o.again || 'Play again'}), 1400);
}
const azPos = (el, x, y) => { el.style.left = x + '%'; el.style.top = y + '%'; };
const azTxt = t => `<span class="az-t">${qInline(t)}</span>`;
const azRect = el => el.getBoundingClientRect();

/* =========================================================================================
   Whack-a-mole: a backyard garden with nine holes. Moles pop up holding the answers; whack the one that answers the
   question before they duck back down.
   ========================================================================================= */
const WM_HOLES = [[20, 40], [50, 40], [80, 40], [14, 62], [50, 62], [86, 62], [24, 84], [50, 84], [76, 84]];
GB['whack-a-mole'] = (() => {
  let R, S;
  const mole = () => `<svg viewBox="0 0 100 90" class="wm-mole"><ellipse cx="50" cy="60" rx="34" ry="36" fill="#8a5a3a" stroke="#3b200c" stroke-width="4"/><ellipse cx="50" cy="70" rx="20" ry="20" fill="#c49a6c"/><circle cx="38" cy="46" r="5" fill="#1b1d24"/><circle cx="62" cy="46" r="5" fill="#1b1d24"/><circle cx="39" cy="44" r="1.6" fill="#fff"/><circle cx="63" cy="44" r="1.6" fill="#fff"/><ellipse cx="50" cy="56" rx="8" ry="6" fill="#ff8fb1" stroke="#3b200c" stroke-width="2"/><path d="M44 64 h12 v6 h-12z" fill="#fff" stroke="#3b200c" stroke-width="2"/><path d="M30 58 l-14 -2 M30 62 l-14 3 M70 58 l14 -2 M70 62 l14 3" stroke="#3b200c" stroke-width="2"/><g class="wm-dizzy"><path d="M30 30 q6 -8 12 0 M58 30 q6 -8 12 0" stroke="#ffd34d" stroke-width="3" fill="none"/></g></svg>`;
  function start(r, st){
    R = r; S = st;
    azStart(r, st, {back: '← Leave the garden', tip: 'Whack the mole holding the right answer before they all duck back down.', scene: `<svg class="az-bg" viewBox="0 0 1000 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><rect width="1000" height="600" fill="#8fd0ff"/><circle cx="860" cy="70" r="40" fill="#fff3a8"/><path d="M0 170 Q250 120 500 160 T1000 150 V600 H0Z" fill="#6cc04a"/><path d="M0 200 Q300 170 600 200 T1000 190 V600 H0Z" fill="#5aae3c"/>
      ${[[60, 150], [940, 140], [700, 175]].map(([x, y]) => `<g transform="translate(${x} ${y})"><rect x="-6" y="-10" width="12" height="40" fill="#7a4a24"/><circle cy="-24" r="30" fill="#3d8a2a"/><circle cx="-18" cy="-10" r="20" fill="#3d8a2a"/><circle cx="18" cy="-10" r="20" fill="#3d8a2a"/></g>`).join('')}
      <path d="M0 180 H1000" stroke="#fff" stroke-width="0"/>${Array.from({length: 26}, (_, k) => `<rect x="${k * 40}" y="140" width="22" height="60" rx="4" fill="#fff" stroke="#ddd" stroke-width="2"/>`).join('')}<rect y="160" width="1000" height="10" fill="#fff"/></svg>
      ${WM_HOLES.map(([x, y], k) => `<div class="wm-hole" style="left:${x}%;top:${y}%"><i class="wm-dirt"></i><div class="wm-slot" id="wm${k}"></div><i class="wm-front"></i></div>`).join('')}`});
    S.querySelector('.rc-top').classList.add('wm-top');
    gmLater(round, 700);
    azLoop(r, tick);
  }
  function round(){
    const r = R; if (r.done) return; if (r.over){ azEnd(r, S, 'whack-a-mole', {}); return; }
    const q = azQ(r, S), holes = gmShuffle(WM_HOLES.map((_, k) => k)).slice(0, q.ch.length), up = Math.max(2.4, 6.5 / r.spd);
    r.moles = q.ch.map((c, i) => ({i, h: holes[i], at: .5 + Math.random() * .9 * i / Math.max(1, q.ch.length - 1) + Math.random() * .3, up, t: 0, state: 'wait'}));
    r.t = 0;
    r.moles.forEach(m => { const el = S.querySelector('#wm' + m.h); el.innerHTML = `<button class="wm-m" data-gb="m${m.i}">${mole()}<span class="wm-sign">${azTxt(q.ch[m.i])}</span></button>`; el.className = 'wm-slot'; });
  }
  function tick(dt){
    const r = R; if (!r.moles || r.res) return; r.t += dt;
    r.moles.forEach(m => { const el = S.querySelector('#wm' + m.h);
      if (m.state === 'wait' && r.t >= m.at){ m.state = 'up'; el.classList.add('up'); }
      else if (m.state === 'up' && r.t >= m.at + m.up){ m.state = 'down'; el.classList.remove('up'); } });
    if (r.moles.every(m => m.state === 'down')){ azMiss(r, S, 'They all got away!'); after(); }
  }
  function after(){ const r = R; r.moles.forEach(m => { const el = S.querySelector('#wm' + m.h); if (m.i === r.q.ok && r.res && !el.classList.contains('hit')) el.classList.add('up', 'show'); });
    gmLater(() => { r.moles.forEach(m => S.querySelector('#wm' + m.h).className = 'wm-slot'); gmLater(round, 450); }, 1400); }
  function act(a){
    const r = R; if (r.done || r.res || a[0] !== 'm') return; const m = r.moles[+a.slice(1)], el = S.querySelector('#wm' + m.h); if (m.state !== 'up') return;
    const ok = azHit(r, S, m.i); el.classList.add('hit', ok ? 'right' : 'wrong'); after();
  }
  return {start, act, answer(){}, next(){}};
})();

/* =========================================================================================
   Bubble pop: under the sea. The answers float up in bubbles; pop the right one before it drifts off the top.
   ========================================================================================= */
GB['bubble-pop'] = (() => {
  let R, S;
  function start(r, st){
    R = r; S = st;
    azStart(r, st, {back: '← Swim back up', tip: 'Tap the bubble with the right answer before it floats away.', scene: `<svg class="az-bg" viewBox="0 0 1000 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="bpSea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3fc1e8"/><stop offset="1" stop-color="#0b4a7a"/></linearGradient></defs><rect width="1000" height="600" fill="url(#bpSea)"/>
      ${[120, 330, 560, 800].map(x => `<path d="M${x} 0 L${x + 60} 600" stroke="#fff" stroke-width="40" opacity=".06"/>`).join('')}<path d="M0 540 Q200 500 400 540 T800 530 T1000 540 V600 H0Z" fill="#e8d08f"/>
      ${[[90, 540], [180, 548], [860, 536], [930, 545]].map(([x, y], k) => `<path d="M${x} ${y} q-10 -40 4 -80 q-14 30 -4 80 M${x + 8} ${y} q14 -50 -2 -100" stroke="${k % 2 ? '#2f9e4a' : '#3fbf6a'}" stroke-width="8" fill="none" stroke-linecap="round"/>`).join('')}
      <g transform="translate(700 520)"><path d="M0 0 q20 -30 40 0 q20 -30 40 0" fill="#ff8f6b" stroke="#a3442a" stroke-width="4"/></g><g class="bp-fish"><g transform="scale(-1 1)"><path d="M0 0 q30 -20 60 0 q-30 20 -60 0Z M60 0 l18 -12 v24Z" fill="#ffd34d" stroke="#a36a00" stroke-width="3"/><circle cx="16" cy="-3" r="3" fill="#1b1d24"/></g></g></svg>`});
    S.querySelector('.rc-top').classList.add('bp-top');
    gmLater(round, 600); azLoop(r, tick);
  }
  function round(){
    const r = R; if (r.done) return; if (r.over){ azEnd(r, S, 'bubble-pop', {}); return; }
    const q = azQ(r, S), lanes = gmShuffle(Array.from({length: q.ch.length}, (_, k) => 14 + k * (72 / Math.max(1, q.ch.length - 1))));
    const L = S.querySelector('#azL'); L.innerHTML = '';
    r.objs = q.ch.map((c, i) => { const el = document.createElement('button'); el.className = 'bp-b'; el.dataset.gb = 'b' + i; el.innerHTML = `<span class="bp-shine"></span>${azTxt(c)}`; L.appendChild(el);
      return {i, el, x: lanes[i % lanes.length], y: 112 + Math.random() * 22 + i * 4, v: (11 + Math.random() * 5) * r.spd, ph: Math.random() * 6}; });
  }
  function tick(dt){
    const r = R; if (!r.objs.length) return;
    r.objs.forEach(o => { if (o.gone) return; o.y -= o.v * dt; o.ph += dt * 2; azPos(o.el, o.x + Math.sin(o.ph) * 2.5, o.y); });
    const right = r.objs.find(o => o.i === r.q.ok);
    if (!r.res && right && right.y < -12){ azMiss(r, S, 'It floated away!'); clear(); }
    if (r.res && r.objs.every(o => o.gone || o.y < -14)) { r.objs = []; gmLater(round, 300); }
  }
  function clear(){ R.objs.forEach(o => { if (!o.gone){ o.v *= 3; } }); }
  function act(a){
    const r = R; if (r.done || r.res || a[0] !== 'b') return; const o = r.objs.find(x => x.i === +a.slice(1)); if (!o || o.gone) return;
    const ok = azHit(r, S, o.i); o.gone = true; o.el.classList.add('pop', ok ? 'right' : 'wrong');
    if (!ok){ const rt = r.objs.find(x => x.i === r.q.ok); if (rt) rt.el.classList.add('show'); }
    setTimeout(() => o.el.remove(), 400); gmLater(clear, ok ? 300 : 1200);
  }
  return {start, act, answer(){}, next(){}};
})();

/* =========================================================================================
   Space shooter: deep space. Asteroids drift down carrying the answers. Tap one and your ship flies under it and fires.
   Blast the right one before it gets past you.
   ========================================================================================= */
GB['space-shooter'] = (() => {
  let R, S;
  const rock = k => `<svg viewBox="0 0 100 100" class="ss-rock"><path d="${['M20 30 L45 10 L78 18 L92 46 L80 80 L46 92 L14 76 L8 48Z', 'M14 36 L36 12 L70 10 L92 38 L86 74 L58 92 L24 84 L8 60Z', 'M24 18 L62 8 L88 30 L90 66 L66 90 L30 88 L10 62 L12 34Z'][k % 3]}" fill="#7a6a5a" stroke="#3a2f26" stroke-width="5"/><circle cx="36" cy="40" r="9" fill="#5e5044"/><circle cx="64" cy="62" r="12" fill="#5e5044"/><circle cx="62" cy="30" r="5" fill="#5e5044"/></svg>`;
  function start(r, st){
    R = r; S = st; r.shipX = 50;
    azStart(r, st, {back: '← Return to base', tip: 'Tap the asteroid with the right answer to blast it before it gets past your ship.', scene: `<div class="ss-stars"></div><div class="ss-stars far"></div><svg class="az-bg" viewBox="0 0 1000 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <g transform="translate(860 330)"><ellipse rx="92" ry="18" fill="none" stroke="#f3c98a" stroke-width="6" transform="rotate(-14)" opacity=".8"/><circle r="52" fill="#e07a3a"/><path d="M-50 -8 Q0 -22 50 -8 M-46 16 Q0 4 46 16" stroke="#b3502a" stroke-width="7" fill="none"/><circle cx="-18" cy="-24" r="10" fill="#f39a5a"/><path d="M-88 8 Q0 34 88 -36" stroke="#f3c98a" stroke-width="6" fill="none" transform="rotate(-2)"/></g><circle cx="140" cy="260" r="22" fill="#c9ccd2"/><circle cx="134" cy="254" r="5" fill="#9aa3ad"/><circle cx="148" cy="268" r="4" fill="#9aa3ad"/></svg>
      <div class="ss-ship" id="ssShip"><svg viewBox="0 0 80 90"><path d="M40 4 L58 52 L74 70 L54 70 L48 82 L32 82 L26 70 L6 70 L22 52Z" fill="#dfe5ee" stroke="#3b3f48" stroke-width="4" stroke-linejoin="round"/><circle cx="40" cy="38" r="9" fill="#5ad1ff" stroke="#3b3f48" stroke-width="3"/><path class="ss-flame" d="M32 84 L40 100 L48 84Z" fill="#ffb35a"/></svg></div><div class="ss-laser" id="ssLaser"></div>`});
    S.querySelector('.rc-top').classList.add('ss-top');
    gmLater(round, 600); azLoop(r, tick);
  }
  function round(){
    const r = R; if (r.done) return; if (r.over){ azEnd(r, S, 'space-shooter', {}); return; }
    const q = azQ(r, S), n = q.ch.length, lanes = gmShuffle(Array.from({length: n}, (_, k) => 12 + k * (76 / Math.max(1, n - 1))));
    const L = S.querySelector('#azL'); L.innerHTML = '';
    r.objs = q.ch.map((c, i) => { const el = document.createElement('button'); el.className = 'ss-a'; el.dataset.gb = 'a' + i; el.innerHTML = rock(i) + azTxt(c); L.appendChild(el);
      return {i, el, x: lanes[i], y: -10 - Math.random() * 18, v: (7 + Math.random() * 3) * r.spd, rot: Math.random() * 360, vr: (Math.random() - .5) * 60}; });
  }
  function tick(dt){
    const r = R; const ship = S.querySelector('#ssShip'); if (ship) ship.style.left = r.shipX + '%';
    if (!r.objs.length) return;
    r.objs.forEach(o => { if (o.gone) return; o.y += o.v * dt; o.rot += o.vr * dt; azPos(o.el, o.x, o.y); o.el.querySelector('.ss-rock').style.transform = `rotate(${o.rot}deg)`; });
    const right = r.objs.find(o => o.i === r.q.ok);
    if (!r.res && right && right.y > 82){ azMiss(r, S, 'It got past you!'); r.objs.forEach(o => o.v *= 2.5); }
    if (r.res && r.objs.every(o => o.gone || o.y > 112)){ r.objs = []; gmLater(round, 300); }
  }
  function act(a){
    const r = R; if (r.done || r.res || a[0] !== 'a') return; const o = r.objs.find(x => x.i === +a.slice(1)); if (!o || o.gone) return;
    r.shipX = o.x; const ok = azHit(r, S, o.i);
    const las = S.querySelector('#ssLaser'); las.style.left = o.x + '%'; las.style.top = o.y + '%'; las.style.height = (88 - o.y) + '%'; las.classList.remove('on'); void las.offsetWidth; las.classList.add('on');
    o.gone = true; o.el.classList.add('boom', ok ? 'right' : 'wrong');
    if (!ok){ const rt = r.objs.find(x => x.i === r.q.ok); if (rt) rt.el.classList.add('show'); }
    setTimeout(() => o.el.remove(), 500); r.objs.forEach(x => { if (!x.gone) x.v *= ok ? 3 : 1.8; });
  }
  return {start, act, answer(){}, next(){}};
})();

/* =========================================================================================
   Fruit slice: a wooden dojo wall. Fruit is tossed up carrying the answers. Swipe (or tap) the right one; slicing a
   wrong one splatters. Let the right one fall and it’s a miss.
   ========================================================================================= */
const FS_FRUIT = [['#e5383b', '#ffd2d2', 'apple'], ['#f08a00', '#ffd9a8', 'orange'], ['#3fbf6a', '#d8f5cf', 'melon'], ['#8b5cf6', '#e9ddff', 'plum'], ['#ffd34d', '#fff6c8', 'lemon']];
GB['fruit-slice'] = (() => {
  let R, S, trail = [];
  const fruit = f => `<svg viewBox="0 0 100 100" class="fs-f"><circle cx="50" cy="54" r="40" fill="${f[0]}" stroke="rgba(0,0,0,.35)" stroke-width="4"/><ellipse cx="36" cy="38" rx="10" ry="6" fill="#fff" opacity=".45" transform="rotate(-30 36 38)"/>${f[2] === 'melon' ? '<path d="M20 30 Q50 60 30 90 M50 14 Q60 54 50 94 M80 30 Q50 60 70 90" stroke="#2f8a3a" stroke-width="5" fill="none"/>' : '<path d="M50 14 Q54 4 62 2" stroke="#5a3a1a" stroke-width="5" fill="none"/><path d="M54 10 Q70 2 76 14 Q62 18 54 10Z" fill="#3fbf6a"/>'}</svg>`;
  function start(r, st){
    R = r; S = st;
    azStart(r, st, {back: '← Leave the dojo', tip: 'Swipe across (or tap) the fruit with the right answer. Don’t slice the wrong ones!', scene: `<svg class="az-bg" viewBox="0 0 1000 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><rect width="1000" height="600" fill="#a8723f"/>${Array.from({length: 12}, (_, k) => `<rect x="${k * 86}" y="0" width="84" height="600" fill="${k % 2 ? '#9a6436' : '#b07a46'}"/><path d="M${k * 86 + 20} 0 Q${k * 86 + 40} 300 ${k * 86 + 24} 600" stroke="#8a5a2e" stroke-width="3" fill="none"/>`).join('')}
      <rect y="0" width="1000" height="40" fill="#5a3a1a"/><path d="M0 560 H1000 V600 H0Z" fill="#5a3a1a"/></svg><svg class="fs-trail" id="fsTrail" viewBox="0 0 1000 600" preserveAspectRatio="none"><path id="fsPath" d=""/></svg>`});
    S.querySelector('.rc-top').classList.add('fs-top');
    const F = S.querySelector('#azF');
    F.addEventListener('pointerdown', e => { trail = [pt(e)]; F.setPointerCapture && F.setPointerCapture(e.pointerId); });
    F.addEventListener('pointermove', e => { if (!trail.length) return; const p = pt(e); trail.push(p); if (trail.length > 8) trail.shift(); drawTrail(); hitTest(e.clientX, e.clientY); });
    const up = () => { trail = []; drawTrail(); }; F.addEventListener('pointerup', up); F.addEventListener('pointercancel', up); F.addEventListener('pointerleave', up);
    gmLater(round, 600); azLoop(r, tick);
  }
  const pt = e => { const b = S.querySelector('#azF').getBoundingClientRect(); return [(e.clientX - b.left) / b.width * 1000, (e.clientY - b.top) / b.height * 600]; };
  function drawTrail(){ const p = S.querySelector('#fsPath'); if (p) p.setAttribute('d', trail.length > 1 ? 'M' + trail.map(q => q.map(Math.round).join(' ')).join(' L') : ''); }
  function hitTest(x, y){ const r = R; if (r.res) return; const o = r.objs.find(o => !o.gone && o.live && (() => { const b = azRect(o.el.querySelector('.fs-f')); return x > b.left && x < b.right && y > b.top && y < b.bottom; })()); if (o) slice(o); }
  function round(){
    const r = R; if (r.done) return; if (r.over){ azEnd(r, S, 'fruit-slice', {}); return; }
    const q = azQ(r, S), n = q.ch.length, xs = gmShuffle(Array.from({length: n}, (_, k) => 14 + k * (72 / Math.max(1, n - 1))));
    const L = S.querySelector('#azL'); L.innerHTML = '';
    r.objs = q.ch.map((c, i) => { const f = FS_FRUIT[(i + r.log.length) % FS_FRUIT.length], el = document.createElement('button'); el.className = 'fs-o'; el.dataset.gb = 'f' + i; el.innerHTML = fruit(f) + azTxt(c); el.style.setProperty('--c', f[0]); el.style.setProperty('--in', f[1]); L.appendChild(el);
      const x = xs[i]; return {i, el, f, x, y: 118, vx: (50 - x) * .12 * (Math.random() * .6 + .4), vy: -(78 + Math.random() * 10) * Math.sqrt(r.spd), wait: i * .35 + Math.random() * .3, live: false, rot: 0}; });
  }
  function tick(dt){
    const r = R; if (!r.objs.length) return; const g = 52 * r.spd;
    r.objs.forEach(o => { if (o.wait > 0){ o.wait -= dt; return; } o.live = true; o.vy += g * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.rot += (o.vx > 0 ? 90 : -90) * dt; azPos(o.el, o.x, o.y); if (!o.gone) o.el.querySelector('.fs-f').style.transform = `rotate(${o.rot}deg)`; });
    const right = r.objs.find(o => o.i === r.q.ok);
    if (!r.res && right && right.live && right.vy > 0 && right.y > 112){ azMiss(r, S, 'It fell!'); }
    if (r.res && r.objs.every(o => o.y > 115 && o.vy > 0 || (o.gone && o.y > 115))){ r.objs = []; gmLater(round, 300); }
  }
  function slice(o){
    const r = R; if (r.res || o.gone) return; o.gone = true; const ok = azHit(r, S, o.i);
    o.el.classList.add('cut', ok ? 'right' : 'wrong'); if (!ok){ const rt = r.objs.find(x => x.i === r.q.ok); if (rt) rt.el.classList.add('show'); }
    o.vy = Math.min(o.vy, 0) + 10;
  }
  function act(a){ const r = R; if (r.done || a[0] !== 'f') return; const o = r.objs.find(x => x.i === +a.slice(1)); if (o && o.live) slice(o); }
  return {start, act, answer(){}, next(){}};
})();

/* =========================================================================================
   Snake: a pixel-art meadow. The answers lie in the grass as lettered apples; steer into the right one to grow.
   A wrong apple costs a life and shrinks you; so does running into yourself. The walls wrap around.
   ========================================================================================= */
GB['snake'] = (() => {
  let R, S;
  const W = 22, H = 13;
  function start(r, st){
    R = r; S = st;
    azStart(r, st, {back: '← Leave the meadow', tip: 'Arrow keys, WASD, swipe or the pad steer. Eat the apple with the right answer’s letter.', below: '<div class="sn-legend" id="snLeg"></div>',
      scene: `<div class="sn-grid" id="snG" style="--w:${W};--h:${H}"></div><div class="sn-pad"><button data-gb="dU">▲</button><button data-gb="dL">◀</button><button data-gb="dD">▼</button><button data-gb="dR">▶</button></div>`});
    S.querySelector('.rc-top').classList.add('sn-top');
    r.body = [[6, 6], [5, 6], [4, 6]]; r.dir = [1, 0]; r.nd = [1, 0]; r.acc = 0; r.grow = 0;
    const F = S.querySelector('#azF'); let sx = null, sy = null;
    F.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, {passive: true});
    F.addEventListener('touchend', e => { if (sx == null) return; const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; if (Math.max(Math.abs(dx), Math.abs(dy)) > 24) turn(Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)]); sx = null; }, {passive: true});
    food(); draw(); azLoop(r, tick);
  }
  function turn(d){ const r = R; if (d[0] === -r.dir[0] && d[1] === -r.dir[1]) return; r.nd = d; }
  function food(){
    const r = R; if (r.over){ azEnd(r, S, 'snake', {}); return; } const q = azQ(r, S), used = new Set(r.body.map(p => p.join(',')));
    // keep apples off the snake and away from its head
    const [hx, hy] = r.body[0]; r.food = q.ch.map((c, i) => { let p, n = 0; do { p = [Math.floor(Math.random() * W), Math.floor(Math.random() * H)]; n++; } while ((used.has(p.join(',')) || Math.abs(p[0] - hx) + Math.abs(p[1] - hy) < 4) && n < 200); used.add(p.join(',')); return {i, p}; });
    S.querySelector('#snLeg').innerHTML = q.ch.map((c, i) => `<div class="sn-l"><b class="sn-ap a${i}">${'ABCD'[i]}</b>${qInline(c)}</div>`).join('');
  }
  function tick(dt){
    const r = R; if (r.res && !r.wait) return; r.acc += dt; const step = Math.max(.075, .2 / r.spd); if (r.acc < step) return; r.acc = 0;
    if (r.wait){ r.wait = false; r.res = false; food(); return; }
    r.dir = r.nd; const [hx, hy] = r.body[0], nh = [(hx + r.dir[0] + W) % W, (hy + r.dir[1] + H) % H];
    if (r.body.slice(0, -1).some(p => p[0] === nh[0] && p[1] === nh[1])){ r.streak = 0; r.lives--; azChips(r, S); gbFeed(S, '<b class="rc-bad">Ouch, you bit your tail!</b>'); const f = S.querySelector('#azF'); f.classList.remove('hurt'); void f.offsetWidth; f.classList.add('hurt'); r.body = r.body.slice(0, Math.max(3, Math.floor(r.body.length / 2))); if (r.lives <= 0){ r.over = true; azEnd(r, S, 'snake', {}); return; } }
    r.body.unshift(nh); const ate = r.food.find(f => f.p[0] === nh[0] && f.p[1] === nh[1]);
    if (ate){ const ok = azHit(r, S, ate.i); if (ok) r.grow += 2; else { r.body = r.body.slice(0, Math.max(2, r.body.length - 2)); }
      r.food = r.food.filter(f => ok ? false : f.i === r.q.ok).map(f => ({...f, show: true})); draw(); r.wait = true; r.acc = ok ? -.1 : -1.1; if (r.over){ azEnd(r, S, 'snake', {}); } return; }
    if (r.grow > 0) r.grow--; else r.body.pop(); draw();
  }
  function draw(){
    const r = R, cells = Array(W * H).fill(''); r.body.forEach((p, k) => cells[p[1] * W + p[0]] = k ? 'b' : 'h'); (r.food || []).forEach(f => cells[f.p[1] * W + f.p[0]] = 'f' + f.i + (f.show ? 's' : ''));
    const d = r.dir[0] ? (r.dir[0] > 0 ? 0 : 180) : (r.dir[1] > 0 ? 90 : 270);
    S.querySelector('#snG').innerHTML = cells.map(c => c === 'h' ? `<i class="sn-h" style="--d:${d}deg"></i>` : c === 'b' ? '<i class="sn-b"></i>' : c ? `<i class="sn-ap a${c[1]}${c[2] ? ' show' : ''}">${'ABCD'[c[1]]}</i>` : '<i></i>').join('');
  }
  function act(a){ if (a[0] === 'd') turn({U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0]}[a[1]]); }
  document.addEventListener('keydown', e => { if (!GMR || GMR.id !== 'snake' || !R || R.done || e.target.closest('input, textarea, .calc')) return;
    const d = {ArrowUp: [0, -1], w: [0, -1], W: [0, -1], ArrowDown: [0, 1], s: [0, 1], S: [0, 1], ArrowLeft: [-1, 0], a: [-1, 0], A: [-1, 0], ArrowRight: [1, 0], d: [1, 0], D: [1, 0]}[e.key]; if (d){ e.preventDefault(); turn(d); } });
  return {start, act, answer(){}, next(){}};
})();

/* =========================================================================================
   Falling: a valley at sunset. Each question drops on a parachute crate; the answers are signposts on the ground.
   Answer before the crate lands. It keeps getting faster.
   ========================================================================================= */
GB['falling'] = (() => {
  let R, S;
  function start(r, st){
    R = r; S = st;
    azStart(r, st, {back: '← Leave the valley', tip: 'Tap the signpost with the right answer before the crate lands.', scene: `<svg class="az-bg" viewBox="0 0 1000 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="flSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff9a6b"/><stop offset=".6" stop-color="#ffd38a"/><stop offset="1" stop-color="#ffe9b8"/></linearGradient></defs><rect width="1000" height="600" fill="url(#flSky)"/><circle cx="500" cy="420" r="90" fill="#fff3c8"/>
      <path d="M0 380 L160 240 L300 360 L460 200 L620 350 L780 230 L1000 380 V600 H0Z" fill="#b5658a" opacity=".7"/><path d="M0 440 Q250 380 500 430 T1000 420 V600 H0Z" fill="#6a9a4a"/><path d="M0 470 Q300 440 600 470 T1000 465 V600 H0Z" fill="#558a3a"/></svg>
      <div class="fl-crate" id="flC"><svg viewBox="0 0 200 150" class="fl-chute"><path d="M10 70 Q100 -40 190 70 Q170 58 150 70 Q125 56 100 70 Q75 56 50 70 Q30 58 10 70Z" fill="#e5383b" stroke="#7a1416" stroke-width="4"/><path d="M50 70 Q100 -10 150 70 M100 70 V8" stroke="#fff" stroke-width="10" fill="none" opacity=".7"/><path d="M14 70 L80 150 M60 70 L90 150 M140 70 L110 150 M186 70 L120 150" stroke="#5a3a1a" stroke-width="2"/></svg><div class="fl-box"><span id="flQ"></span></div></div>
      <div class="fl-signs" id="flS"></div>`});
    S.querySelector('.rc-top').classList.add('fl-top'); S.querySelector('#azQ').style.display = 'none';
    gmLater(round, 500); azLoop(r, tick);
  }
  function round(){
    const r = R; if (r.done) return; if (r.over){ azEnd(r, S, 'falling', {}); return; }
    const q = azQ(r, S); r.y = -30; r.v = (5.5 + r.lvl * .9); r.x = 30 + Math.random() * 40; r.landed = false;
    const c = S.querySelector('#flC'); c.className = 'fl-crate'; S.querySelector('#flQ').innerHTML = qInline(q.q);
    S.querySelector('#flS').innerHTML = q.ch.map((t, i) => `<button class="fl-sign" data-gb="s${i}" style="--t:${(i - 1.5) * 3}deg"><span>${qInline(t)}</span><i></i></button>`).join('');
  }
  function tick(dt){
    const r = R; const c = S.querySelector('#flC'); if (!c || r.y == null) return;
    if (!r.res){ r.y += r.v * dt; const land = innerWidth < 700 ? 40 : 52; if (r.y >= land){ r.y = land; azMiss(r, S, 'It landed!'); c.classList.add('crash'); S.querySelector(`[data-gb="s${r.q.ok}"]`)?.classList.add('show'); gmLater(round, 1700); } }
    azPos(c, r.x, r.y);
  }
  function act(a){
    const r = R; if (r.done || r.res || a[0] !== 's') return; const i = +a.slice(1), ok = azHit(r, S, i), c = S.querySelector('#flC');
    S.querySelector(`[data-gb="s${i}"]`).classList.add(ok ? 'right' : 'wrong'); if (!ok) S.querySelector(`[data-gb="s${r.q.ok}"]`).classList.add('show');
    c.classList.add(ok ? 'away' : 'crash'); gmLater(round, ok ? 800 : 1800);
  }
  return {start, act, answer(){}, next(){}};
})();

Object.assign(GM_HOW, {
  'whack-a-mole': 'Moles pop up holding answers. Whack the one that answers the question before they all duck back down. One whack per question: a wrong mole, or letting them all get away, costs a life. Three lives; it speeds up every 5 right.',
  'bubble-pop': 'The answers float up in bubbles. Pop the right one before it drifts off the top. Popping a wrong one, or letting the right one go, costs a life. Three lives; it speeds up every 5 right.',
  'space-shooter': 'Asteroids drift down carrying the answers. Tap the right one and your ship flies under it and blasts it. Blasting a wrong one, or letting the right one past, costs a life. Three lives; it speeds up every 5 right.',
  'fruit-slice': 'Fruit is tossed up carrying the answers. Swipe across the right one (or tap it). Slicing a wrong one, or letting the right one fall, costs a life. Three lives; it speeds up every 5 right.',
  'snake': 'Steer with the arrow keys, WASD, a swipe or the pad. The apples are lettered A–D; the answers are listed under the meadow. Eat the right one to grow. A wrong apple, or biting your own tail, costs a life. The walls wrap around.',
  'falling': 'Each question drops on a parachute crate. Tap the signpost with the right answer before it lands. A wrong sign, or a crate that lands, costs a life. Three lives; the crates fall faster every 5 right.'});
['whack-a-mole', 'bubble-pop', 'space-shooter', 'fruit-slice', 'snake', 'falling'].forEach(id => { GM_PLAYS[id] = () => GB[id]; if (!GM_LEN[id]) GM_LEN[id] = []; });
