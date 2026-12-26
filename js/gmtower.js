/* ---------- Tower: the rough version ----------
   Plain blocks, to find out whether the game is any good before there's art. Not in the app yet: it runs from
   tools/tower-test. The rules are in js/gmtowrules.js. One turn = build, mend or call for the roof, each a question. */
{
const $ = s => document.querySelector(s), cv = $('#cv'), cx = cv.getContext('2d');
const FW = 160, FH = 40, ST = 25, CALM = matchMedia('(prefers-reduced-motion:reduce)').matches;
const COL = {Homes: '#e79a5b', Food: '#d9584a', Work: '#6d8fb3', Nature: '#5f9f62', Fun: '#d670a0', Odd: '#8368b3'};
const STN = {gale: 'Gale', quake: 'Earthquake', freeze: 'Deep freeze'};
const rnd = Math.random, lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wait = ms => new Promise(r => setTimeout(r, ms));
const store = {get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch(e){ return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){} }};
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
let W = 0, H = 0, G = null, save = Object.assign({best: 0, city: [], acc: [], seen: {}}, store.get('tw.rough', {}));

/* ---- sound: only knocks, cracks and wind, made from noise ---- */
let AC = null, snd = store.get('tw.snd', true);
function noise(dur, f, vol, type = 'lowpass', f2){
  if (!snd) return; try {
    AC = AC || new AudioContext(); if (AC.state === 'suspended') AC.resume();
    const n = AC.sampleRate * dur | 0, b = AC.createBuffer(1, n, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const s = AC.createBufferSource(), l = AC.createBiquadFilter(), g = AC.createGain(), t = AC.currentTime; s.buffer = b; l.type = type; l.frequency.setValueAtTime(f, t); if (f2) l.frequency.linearRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(type === 'bandpass' ? .001 : vol, t); if (type === 'bandpass') g.gain.linearRampToValueAtTime(vol, t + dur * .4); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    s.connect(l).connect(g).connect(AC.destination); s.start(); } catch(e){}
}
const fx = {thud: w => noise(.28, 130 + 60 * (3 - w), .5 + .15 * w), crack: () => { noise(.09, 2600, .35, 'highpass'); setTimeout(() => noise(.2, 900, .4), 60); }, wind: () => noise(2.6, 350, .5, 'bandpass', 900), rumble: () => noise(2.4, 90, .9), fall: () => { for (let i = 0; i < 9; i++) setTimeout(() => noise(.4, 160 + rnd() * 300, .7), 200 + i * 130); }};

/* ---- a game ---- */
const side = t => ({t, lean: 0, tilt: 0, shake: 0, bits: null, drop: null, puff: []});
function fresh(){
  const acc = save.acc.length > 5 ? save.acc.reduce((a, b) => a + b, 0) / save.acc.length : .72;
  G = {me: side(twNew()), ri: side(twNew()), w: {k: 0, turn: 0, dir: rnd() < .5 ? -1 : 1}, offer: twOffer(rnd), deck: [], held: null, pos: 1, busy: false, sc: 1.1, dark: 0, snow: 0, gust: 0, missed: [], asked: 0, right: 0, over: false,
    bot: {acc: clamp(acc - .03 + (rnd() - .5) * .16, .5, .92), roofAfter: 2 + Math.floor(rnd() * 3), nerve: .8 + rnd() * .5, offer: twOffer(rnd)}, note: null};
  hud();
}
const off = f => f.pos * f.out;   // how far out a floor is drawn
const T = () => G.me.t, storm = () => twStorm(G.w.k);
function nextQ(){
  const out = new Set(T().cracks.map(c => c.q && c.q.id));
  G.deck = G.deck.filter(q => !out.has(q.id));
  if (!G.deck.length){ G.deck = TW_TESTQ.filter(q => !out.has(q.id)); for (let i = G.deck.length - 1; i > 0; i--){ const j = Math.floor(rnd() * (i + 1)); [G.deck[i], G.deck[j]] = [G.deck[j], G.deck[i]]; } }
  return G.deck.shift();
}
// shows a question; resolves true or false once it's been answered (and, after a miss, read)
function ask(q, about){
  return new Promise(done => {
    const el = $('#q'), order = [0, 1, 2, 3].sort(() => rnd() - .5);
    el.innerHTML = `<div class="for">${esc(about)}</div><p>${esc(q.q)}</p>${order.map(i => `<button class="an" data-i="${i}">${esc(q.ch[i])}</button>`).join('')}`; el.scrollTop = 0; el.classList.add('on');
    el.onclick = e => {
      const b = e.target.closest('.an'); if (!b || b.disabled) return; const ok = b.dataset.i === '0';
      el.querySelectorAll('.an').forEach(x => { x.disabled = true; if (x.dataset.i === '0') x.classList.add('ok'); }); if (!ok) b.classList.add('no');
      G.asked++; if (ok) G.right++; else { G.lastMiss = q; if (!G.missed.includes(q)) G.missed.push(q); }
      save.acc = [...save.acc, ok ? 1 : 0].slice(-40);
      const end = () => { el.classList.remove('on'); el.onclick = null; done(ok); };
      if (ok){ setTimeout(end, 700); return; }
      el.insertAdjacentHTML('beforeend', `<div class="why">${esc(q.why)}</div><button class="go">Back to the site</button>`); el.querySelector('.go').onclick = end; el.querySelector('.go').focus({preventScroll: true}); el.scrollTop = el.scrollHeight;
    };
  });
}
async function say(s, ms = 1500){ const e = $('#say'); e.textContent = s; e.classList.add('on'); await wait(ms); e.classList.remove('on'); }

/* ---- the three things a turn can be ---- */
async function build(){
  if (G.busy || !G.held) return; G.busy = true; const f = G.held, pos = G.pos, g = G; hud();
  const ok = await ask(nextQ(), `${f.n}, on the ${pos < 0 ? 'left' : 'right'}`); if (G !== g) return;
  if (ok){ G.me.drop = {f, pos, y: 1}; await tween(520, k => { G.me.drop.y = 1 - k * k; }); if (G !== g) return; const r = twAdd(T(), f, pos); G.me.drop = null; G.held = null; thump(G.me, f); G.note = {s: '+$' + r, at: 0, mood: twTop(T()).mood}; }
  else { G.me.drop = {f, pos, y: 1, miss: true, x: 0}; await tween(360, k => { G.me.drop.x = Math.sin(k * Math.PI * .5); }); fx.crack(); G.me.shake = 1;
    twCrack(T(), f.c, G.lastMiss, rnd); cracks(); await tween(520, k => { G.me.drop.fall = k; }); G.me.drop = null; G.held = null; }
  G.offer = twOffer(rnd, T()); await endTurn(g);
}
async function mend(c){
  if (G.busy || c.wait > 0) return; G.busy = true; G.held = null; const g = G; hud();
  const ok = await ask(c.q, 'The crack you’re mending'); if (G !== g) return;
  if (ok){ T().cracks.splice(T().cracks.indexOf(c), 1); G.note = {s: 'Mended', at: 0}; } else c.wait = TW.wait + 1;
  await endTurn(g);
}
async function roof(){
  if (G.busy || T().floors.length < TW.roofAt) return; G.busy = true; G.held = null; const g = G; hud();
  const ok = await ask(nextQ(), 'The roof'); if (G !== g) return;
  if (ok){ G.me.drop = {roof: 1, y: 1, pos: off(twTop(T()))}; await tween(900, k => { G.me.drop.y = 1 - k; }); G.me.drop = null; T().state = 'done'; fx.thud(3); G.me.shake = .4; await say('The roof is on!', 1600); return finish(g); }
  twCrack(T(), 1, G.lastMiss, rnd); fx.crack(); G.me.shake = .8; await endTurn(g);
}
function thump(s, f){ fx.thud(f.w); s.shake = .25 * f.w; s.puff.push({k: 0}); }

/* ---- the end of a turn: the rival goes, the weather moves ---- */
async function endTurn(g){
  hud(); await wait(260); if (G !== g) return;
  rivalGo(); G.w.turn++; twWork(T()); twWork(G.ri.t); hud();
  await wait(420); if (G !== g) return;
  const due = G.w.turn % TW.every === 0; let held = !twOverLimit(T().lean, twLimit(T())), rh = !twOverLimit(G.ri.t.lean, twLimit(G.ri.t));
  if (due){
    G.hit = true;
    const st = storm(), dir = G.w.dir, mine = twHit(T(), st, dir), his = G.ri.t.state === 'up' ? twHit(G.ri.t, st, dir) : null;
    held = mine.held; if (his) rh = his.held; hud();
    say(STN[st.t], 1700); st.t === 'gale' ? fx.wind() : st.t === 'quake' ? fx.rumble() : fx.wind();
    await tween(900, k => { G.dark = k; G.gust = st.t === 'gale' ? dir * k : 0; G.snow = st.t === 'freeze' ? k : 0; }); if (G !== g) return;
    const l0 = T().lean, r0 = G.ri.t.lean, big = to => to.reduce((a, b) => Math.abs(b) > Math.abs(a) ? b : a);
    const path = (l, to, k) => st.t === 'quake' ? l + Math.sin(k * Math.PI * 6) * st.s * Math.sin(k * Math.PI) : l + (to[0] - l) * Math.sin(Math.min(1, k * 1.7) * Math.PI / 2) * (1 + .06 * Math.sin(k * 40));
    await tween(st.t === 'quake' ? 2200 : 1900, k => { G.me.force = path(l0, mine.to, k); if (his) G.ri.force = path(r0, his.to, k); if (st.t === 'quake'){ G.me.shake = Math.max(G.me.shake, .5); } }); if (G !== g) return;
    G.me.peak = big(mine.to); if (his) G.ri.peak = big(his.to);
    if (held){ if (st.t !== 'freeze') twGrow(T()); } if (his && rh && st.t !== 'freeze') twGrow(G.ri.t);
    if (!rh && his) rivalTip(); G.ri.force = null;
    if (held){ G.me.force = null; G.w.k++; G.hit = false; G.w.dir = rnd() < .5 ? -1 : 1; tween(1000, k => { calm(1 - k); }); say('Still standing!', 1300); }
  } else if (!rh && G.ri.t.state === 'up') rivalTip();
  if (!held){
    const lim = Math.max(0, twLimit(T())), over = Math.round(Math.abs(due ? G.me.peak : T().lean) - lim), cr = TW.lim - lim;
    G.why = `${due ? {gale: 'The gale pushed', quake: 'The earthquake shook', freeze: 'The ice dragged'}[storm().t] + ' the needle' : 'The needle went'} ${over} notch${over > 1 ? 'es' : ''} into the red.${cr ? ` Cracks had taken ${cr} of the ${TW.lim} green ones.` : ''}`;
    if (!await lastStand(g)) return; if (G !== g) return;
    if (due){ G.w.k++; G.w.dir = rnd() < .5 ? -1 : 1; tween(1000, k => { calm(1 - k); }); }
  }
  G.busy = false; G.hit = false; hud();
}
function calm(k){ G.dark = Math.min(G.dark, k); G.gust *= k; G.snow = Math.min(G.snow, k); }
function rivalGo(){
  const s = G.ri; if (s.t.state !== 'up') return; const a = twRivalTurn(s.t, G.w, G.bot, T(), rnd);
  if (a.do === 'build' && a.ok) thump(s, a.f); else if (!a.ok){ s.shake = .6; }
  if (s.t.state === 'done') say('They got their roof on, for $' + s.t.rent, 2200);
}
function rivalTip(){
  const s = G.ri, t = s.t; if (!t.stood && rnd() < G.bot.acc ** 3){ twRight(t); s.shake = 1; return; }
  collapse(s); t.state = 'fell'; setTimeout(() => say('Their tower came down!', 2200), 900);
}
async function lastStand(g){
  const t = T(), dir = Math.sign(G.me.peak || t.lean) || 1; G.me.peak = null;
  G.me.force = dir * twLimit(t); tween(900, k => { G.me.tilt = dir * .11 * k; }); fx.crack();
  if (!t.stood){
    const el = $('#stand'), li = [...el.querySelectorAll('i')]; li.forEach(x => x.classList.remove('on')); await wait(1000); if (G !== g) return false; el.classList.add('on');
    const own = t.cracks.filter(c => c.q).sort((a, b) => b.sz - a.sz).map(c => c.q), used = []; let all = true;
    for (let i = 0; i < 3; i++){ let q = own.filter(x => !used.includes(x))[0]; while (!q || used.includes(q)) q = nextQ(); used.push(q);
      if (!await ask(q, ['Hold on!', 'Two more', 'Last one'][i])){ all = false; break; } if (G !== g) return false; li[i].classList.add('on'); G.me.tilt *= .72; G.me.shake = .5; fx.thud(2); }
    if (G !== g) return false; el.classList.remove('on');
    if (all){ twRight(t); G.me.force = null; const t0 = G.me.tilt; await tween(700, k => { G.me.tilt = t0 * (1 - k); }); G.me.tilt = 0; G.me.shake = 1; fx.thud(3); await say('It held!', 1300); return G === g; }
  } else await wait(1200);
  if (G !== g) return false;
  const lost = t.rent; t.state = 'fell'; const t1 = G.me.tilt; await tween(500, k => { G.me.tilt = t1 + dir * .16 * k * k; }); if (G !== g) return false;
  collapse(G.me); hud(); await wait(2600); if (G === g) finish(g, lost); return false;
}
// breaks a tower into its floors, each flying off from where it was
function collapse(s){
  fx.fall(); const P = place(s, s === G.me ? cxOf(0) : cxOf(1)), d = Math.sign(s.tilt || s.force || s.t.lean) || 1, n = P.length;
  s.bits = P.map((p, i) => ({...p, vx: d * (30 + 330 * i / n) * (.7 + rnd() * .6) * G.sc, vy: -40 * rnd(), vr: d * (.3 + 2 * rnd()), flat: (rnd() - .5) * .3, rest: (i % 3) * 26 * G.sc * rnd()})); s.shake = CALM ? 0 : 2; s.tilt = 0; s.force = null; cracks();
}
async function finish(g, lost){
  const me = T(), ri = G.ri.t; G.over = true; hud();
  // the rival plays on until they're finished or down
  for (let i = 0; i < 90 && ri.state === 'up'; i++){
    twRivalTurn(ri, G.w, G.bot, me, rnd); if (ri.state !== 'up') break; G.w.turn++; twWork(ri); let ok = !twOverLimit(ri.lean, twLimit(ri));
    if (G.w.turn % TW.every === 0){ const st = storm(); ok = twHit(ri, st, G.w.dir).held; if (ok && st.t !== 'freeze') twGrow(ri); G.w.k++; G.w.dir = rnd() < .5 ? -1 : 1; }
    if (!ok){ if (!ri.stood && rnd() < G.bot.acc ** 3) twRight(ri); else { ri.state = 'fell'; collapse(G.ri); } }
  }
  if (ri.state === 'up') ri.state = 'done';
  const up = me.state === 'done', n = me.floors.length, m = ri.floors.length, his = ri.state === 'done';
  const vs = up ? (!his ? 'Their tower fell, so the block is yours.' : me.rent > ri.rent ? `Theirs only makes $${ri.rent}, so the block is yours.` : me.rent === ri.rent ? 'Theirs makes exactly the same. Neither of you gets the block.' : `Theirs makes $${ri.rent}, so they take the block.`) : his ? `Across the street, theirs is finished and making $${ri.rent}.` : 'Theirs came down too. The whole block is rubble.';
  const rec = up && me.rent > save.best; if (rec) save.best = me.rent;
  save.city = [...save.city, up ? {c: me.floors.map(f => f.kind)} : {r: 1}].slice(-14); store.set('tw.rough', save); await wait(700); if (G !== g) return;
  card(`<h1>${up ? 'It’s finished' : 'It all came down'}</h1><div class="nums"><div><b>${n}</b>floor${n === 1 ? '' : 's'}</div><div><b>$${up ? me.rent : lost}</b>${up ? 'rent, yours for good' : 'rent, gone'}</div><div><b>${G.right} of ${G.asked}</b>answered right</div></div>${up ? '' : `<p>${G.why || ''}</p>`}<p>${vs}${rec ? ' It’s also your best tower yet.' : save.best ? ` Your best finished tower made $${save.best}.` : ''}</p>${G.missed.length ? `<ul>${G.missed.map(q => `<li>${esc(q.q)} <b>${esc(q.ch[0])}</b></li>`).join('')}</ul>` : ''}<button class="go" data-a="new">Build another</button>`);
}
function card(h){ $('#card').innerHTML = h; $('#over').classList.add('on'); tip(); const b = $('#card .go'); b.focus({preventScroll: true}); }
$('#card').onclick = e => { const a = e.target.closest('[data-a]'); if (!a) return; $('#over').classList.remove('on'); if (a.dataset.a === 'new') fresh(); if (a.dataset.a === 'tips'){ save.seen = {}; store.set('tw.rough', save); } tip(); cv.focus({preventScroll: true}); };
const HOW = `<div class="who"><div class="face">👷‍♀️</div><div><h1>Dolores</h1>Site boss</div></div><ul class="how"><li><b>Build</b>Pick a truck and a side, then answer. Miss it and the load cracks the building.</li><li><b>Mend</b>Click a hammer to answer the question you missed and fix that crack.</li><li><b>Put the roof on</b>From six floors up. One more question, and the rent is yours for good.</li></ul><p>“Every one of those is a turn, and a storm hits every six turns. Keep the needle out of the red and we’ll be fine.”</p>`;
$('#bHow').onclick = () => card(HOW + '<button class="go" data-a="x">Back to the site</button><button class="go alt" data-a="tips">Walk me through it again</button>');
const sndB = () => { $('#bSnd').textContent = snd ? 'Sound on' : 'Sound off'; }; $('#bSnd').onclick = () => { snd = !snd; store.set('tw.snd', snd); sndB(); }; sndB();

/* ---- the panels ---- */
const ICO = {gale: d => `<svg viewBox="0 0 44 44" role="img" aria-label="Blowing ${d > 0 ? 'right' : 'left'}"><g transform="${d < 0 ? 'translate(44 0) scale(-1 1)' : ''}"><path d="M8 40V5" stroke="#33434f" stroke-width="4" stroke-linecap="round"/><path d="M10 7Q20 2 27 7T42 8L38 15L42 22Q34 25 27 21T10 22Z" fill="#cf3f32"/></g></svg>`,
  quake: () => '<svg viewBox="0 0 44 44"><path d="M2 24H9L14 10L21 36L28 6L33 28L36 22H42" fill="none" stroke="#8a4b22" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/></svg>',
  freeze: () => '<svg viewBox="0 0 44 44"><g stroke="#2f83b8" stroke-width="3.6" stroke-linecap="round">' + [0, 60, 120].map(a => `<path transform="rotate(${a} 22 22)" fill="none" d="M22 4V40M16 8L22 14L28 8M16 36L22 30L28 36"/>`).join('') + '</g></svg>'};
function hud(){
  const t = T(), st = storm(), left = TW.every - G.w.turn % TW.every, n = t.floors.length;
  $('#rentN').textContent = '$' + t.rent; $('#rentS').textContent = t.state === 'done' ? 'yours for good' : t.state === 'fell' ? 'gone' : 'yours once the roof is on';
  $('#skyI').innerHTML = ICO[st.t](G.w.dir); $('#skyN').textContent = STN[st.t]; $('#pips').textContent = G.hit ? 'here now' : left === 1 ? 'after this turn' : `in ${left} turns`; $('#pips').classList.toggle('soon', G.hit || left < 3);
  const off = G.busy || G.over;
  $('#bar').innerHTML = G.offer.map((f, i) => `<button class="tk${G.held === f ? ' sel' : ''}" data-t="${i}" style="--k:${COL[f.kind]}"${off ? ' disabled' : ''}><em>${f.ic}</em><b>${f.n}</b><span class="mny${f.special ? ' sp' : ''}">$${twRent(t, f)} rent</span><span class="wt" role="img" aria-label="${f.w} weights">${'<i></i>'.repeat(f.w)}</span></button>`).join('') + `<button id="roof"${off || n < TW.roofAt ? ' disabled' : ''}>Put the roof on${n < TW.roofAt ? `<small>from ${TW.roofAt} floors</small>` : ''}</button>`;
  cracks(); tip();
}
function cracks(){
  const t = T(); $('#cks').innerHTML = t.state === 'fell' || G.me.bits ? '' : t.cracks.map((c, i) => `<button class="ck ${c.wait > 0 ? 'wait' : 'rdy'}" data-c="${i}"${G.busy || c.wait > 0 ? ' disabled' : ''} title="${c.wait > 0 ? `Scaffolding is up in ${c.wait} turn${c.wait > 1 ? 's' : ''}` : 'Mend this crack'}" aria-label="${c.wait > 0 ? `Crack, scaffolding up in ${c.wait}` : 'Mend this crack'}">${c.wait > 0 ? '<svg viewBox="0 0 26 26"><path d="M15 1L8 9L15 13L9 25" fill="none" stroke="#cf3f32" stroke-width="' + (1.6 + c.sz * 1.2) + '" stroke-linejoin="round"/></svg><i>' + c.wait + '</i>' : '<svg viewBox="0 0 26 26"><path d="M3 23L14 11" stroke="#a5692c" stroke-width="4" stroke-linecap="round"/><path d="M9 8L15 2L24 10L18 16Z" fill="#33434f"/></svg>'}</button>`).join('');
}
$('#bar').onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; if (b.id === 'roof') return roof(); const f = G.offer[+b.dataset.t]; G.held = f; hud(); cv.focus({preventScroll: true}); };
$('#cks').onclick = e => { const b = e.target.closest('.ck'); if (b && !b.disabled) mend(T().cracks[+b.dataset.c]); };
const aim = x => { G.pos = x < cxOf(0) ? -1 : 1; };
window.onpointermove = e => { if (G.held && !G.busy) aim(e.clientX); };
cv.onclick = e => { if (G.held && !G.busy){ aim(e.clientX); build(); } };
cv.onkeydown = e => { if (!G.held || G.busy) return; if (e.key === 'ArrowLeft') G.pos = -1; else if (e.key === 'ArrowRight') G.pos = 1; else if (e.key === 'Enter') build(); else return; e.preventDefault(); };

/* ---- the level at the foot of the tower ----
   One notch is one weight. Green is what the tower holds, a cracked notch is one the cracks have taken, red is a fall.
   The storm's own sign sits on the notch where it will push the needle. */
const CELL = 11, NMAX = 20, SGN = {gale: '#24303a', quake: '#8a4b22', freeze: '#2f83b8'};
function level(){
  const t = T(), st = storm(), X = v => clamp(v, -NMAX, NMAX) * CELL, prev = G.held && !G.busy, lean = prev ? t.lean + G.held.w * G.pos : t.lean, lim = Math.max(0, twLimit(t));
  const later = st.t === 'freeze' ? Math.max(0, TW.lim - t.cracks.reduce((a, c) => a + Math.min(2, c.sz + 1), 0)) : lim, to = twReach(lean, st, G.w.dir), show = G.me.force != null ? G.me.force : prev ? G.me.lean : lean;
  let h = '<rect x="-236" y="34" width="472" height="38" rx="9" fill="#33434f"/>';
  for (let v = -NMAX; v <= NMAX; v++){ const a = Math.abs(v); h += `<rect x="${v * CELL - CELL / 2 + .7}" y="40" width="${CELL - 1.4}" height="26" rx="2" fill="${a <= lim ? (v ? '#8fd0a3' : '#e9f7ec') : a <= TW.lim ? '#c98d7f' : '#d9574a'}"/>`; if (a > lim && a <= TW.lim) h += `<path d="M${v * CELL + 1} 40L${v * CELL - 2} 50L${v * CELL + 2} 55L${v * CELL - 1} 66" stroke="#4a201a" stroke-width="1.6" fill="none"/>`; }
  if (!G.over && !G.hit) to.forEach(v => { const bad = twOverLimit(v, later), x = X(v), c = bad ? '#cf3f32' : '#2d8a58', d = Math.sign(v - lean) || 1;
    if (Math.abs(x - X(lean)) > 20) h += `<path d="M${X(lean) + d * 6} 27H${x - d * 17}" stroke="${c}" stroke-width="3" stroke-dasharray="6 4"/>`;
    h += `<path d="M${x - 5} 29H${x + 5}L${x} 38Z" fill="${c}"/><circle cx="${x}" cy="16" r="14.5" fill="#fffdf6" stroke="${c}" stroke-width="3.5"/><g transform="translate(${x - 9.5} 6.5) scale(.43)">${ICO[st.t](G.w.dir).replace(/<\/?svg[^>]*>/g, '')}</g>`; });
  if (prev) h += `<path d="M${X(t.lean)} 38V68" stroke="#24303a" stroke-width="2.5" opacity=".45"/>`;
  h += `<path d="M${X(show)} 32V74" stroke="#24303a" stroke-width="8" stroke-linecap="round"/><path d="M${X(show)} 32V74" stroke="#ffd36b" stroke-width="4" stroke-linecap="round"/>`;
  const el = $('#lev'); if (el._h !== h){ el._h = h; el.innerHTML = h; }
}

/* ---- Dolores, on the job: she says each thing once, when it first comes up ---- */
const way = () => G.w.dir > 0 ? 'right' : 'left';
const TIPS = [
  ['mend', () => T().cracks.some(c => c.wait <= 0), () => 'Scaffolding’s up. Click the hammer and you get another go at the question you missed. Get it right and the crack’s gone.', '#cks'],
  ['crack', () => T().cracks.length, () => 'That load hit the wall and left a crack, so the building can’t lean as far as it could. My guys need three turns to get scaffolding up there.', '#lev'],
  ['side', () => G.held, () => 'Now pick a side and click. It’ll hang out that way, and it pulls the whole building with it.', ''],
  ['truck', () => !T().floors.length, () => 'Morning! Three trucks, three floors. Click the one you want.', '#bar'],
  ['notch', () => T().floors.length, () => 'See the needle? Every weight on a truck moves it one notch. If it ends up in the red, the building goes over.', '#lev'],
  ['gale', () => G.w.turn >= 2 && storm().t === 'gale', () => `There’s a gale coming, blowing ${way()}. The flag is where it’s going to push the needle. If the flag’s in the red when it hits, so are we.`, '#sky,#lev'],
  ['rival', () => G.w.turn >= 3 && G.ri.t.state === 'up', () => 'That’s the other crew across the street. Whoever finishes the building with the most rent gets the whole block.', '#rent'],
  ['roof', () => T().floors.length >= TW.roofAt, () => 'We’re tall enough for a roof. We don’t see any of that rent until it’s on, but more floors would mean more rent. Your call.', '#roof'],
  ['quake', () => storm().t === 'quake', () => 'Earthquake’s next. That one shakes us both ways, so there are two marks to watch.', '#sky,#lev'],
  ['freeze', () => storm().t === 'freeze', () => 'Deep freeze on the way. The ice piles up on whichever side we’re leaning, and it opens up every crack we’ve got.', '#sky,#lev']];
let tipNow = null;
function tip(){
  const el = $('#tip'); document.querySelectorAll('.look').forEach(e => e.classList.remove('look'));
  if (G.busy || G.over || $('#over').classList.contains('on')){ el.classList.remove('on'); if (G.busy && tipNow){ save.seen[tipNow] = 1; tipNow = null; store.set('tw.rough', save); } return; }
  if (tipNow === 'truck' && G.held){ save.seen.truck = 1; tipNow = null; }
  const at = TIPS.find(x => x[0] === tipNow) || TIPS.find(x => !save.seen[x[0]] && x[1]()); if (!at){ el.classList.remove('on'); return; }
  tipNow = at[0]; $('#tipT').textContent = at[2](); el.classList.add('on'); if (at[3]) document.querySelectorAll(at[3]).forEach(e => e.classList.add('look'));
}
$('#tipX').onclick = () => { if (tipNow){ save.seen[tipNow] = 1; tipNow = null; store.set('tw.rough', save); } tip(); };

/* ---- drawing ---- */
const gy = () => H - 212, cxOf = i => i ? W * .85 : W * .55;
// where every floor of a tower is, bent by its lean
function place(s, x0, extra = 0){
  const t = s.t, n = t.floors.length, k = G.sc, A = clamp(s.lean, -26, 26) / 12 * .13, out = []; let x = x0, y = gy();
  for (let i = 0; i < n + extra; i++){ const a = A * (i + 1) / Math.max(4, n) * (n > 3 ? 1 : .8) + s.tilt * (1 + i / Math.max(4, n)), f = t.floors[i]; const mx = x + Math.sin(a) * FH * k / 2, my = y - Math.cos(a) * FH * k / 2;
    out.push({x: mx + (f ? Math.cos(a) * off(f) * ST * k : 0), y: my + (f ? Math.sin(a) * off(f) * ST * k : 0), a, f, i}); x += Math.sin(a) * FH * k; y -= Math.cos(a) * FH * k; }
  return out;
}
function block(p, f, k, ghost){
  cx.save(); cx.translate(p.x, p.y); cx.rotate(p.a); cx.scale(k, k); if (ghost) cx.globalAlpha = ghost;
  cx.fillStyle = COL[f.kind]; cx.fillRect(-FW / 2, -FH / 2, FW, FH); cx.fillStyle = '#ffffff30'; cx.fillRect(-FW / 2, -FH / 2, FW, 5); cx.fillStyle = '#0000002b'; cx.fillRect(-FW / 2 - 3, FH / 2 - 6, FW + 6, 6);
  if (f.special){ cx.strokeStyle = '#ffd36b'; cx.lineWidth = 3; cx.strokeRect(-FW / 2 + 1.5, -FH / 2 + 1.5, FW - 3, FH - 8); }
  cx.fillStyle = G.dark > .4 || G.zone > 2 ? '#ffe08a' : '#fff6d8'; const sd = f.pos < 0 ? -1 : 1; for (const wx of [-44, -66]) cx.fillRect(sd * wx - 6.5, -11, 13, 17);
  cx.fillStyle = '#00000038'; cx.fillRect(sd > 0 ? FW / 2 - 40 : -FW / 2, -FH / 2, 40, FH - 6);   // the heavy end
  cx.font = '22px serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillStyle = '#000'; cx.fillText(f.ic, sd * 60, -2);
  if (k > .62){ cx.font = '700 14px "Barlow Condensed", sans-serif'; cx.textAlign = 'left'; cx.fillStyle = '#fff'; cx.fillText(f.n, sd > 0 ? -34 : -36, -2, 70); }
  cx.restore();
}
function mood(p, m, k){ if (!m) return; cx.save(); cx.translate(p.x + FW * .5 * k + 12, p.y + FH * .5 * k); const z = Math.max(.7, k); cx.scale(z, z); cx.font = '17px serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(m > 0 ? '❤️' : '💢', 0, 0); cx.restore(); }
function crackLines(p, c, k){ cx.save(); cx.translate(p.x, p.y); cx.rotate(p.a); cx.scale(k, k); cx.strokeStyle = '#2a1d18'; cx.lineWidth = 1 + c.sz * 1.3; cx.lineJoin = 'round'; cx.beginPath(); const o = -20 + (c.id % 4) * 14; cx.moveTo(o, -20); [[9, -9], [-3, 0], [11, 9], [2, 19]].forEach(([x, y]) => cx.lineTo(o + x * (.6 + c.sz * .3), y)); cx.stroke();
  if (c.wait < TW.wait + 1){ cx.strokeStyle = '#a5692c'; cx.lineWidth = 3; const h = (TW.wait - Math.max(0, c.wait)) / TW.wait; cx.beginPath(); cx.moveTo(-FW / 2 - 12, 20); cx.lineTo(-FW / 2 - 12, 20 - 44 * Math.max(.25, h)); for (let j = 0; j < Math.round(h * 3); j++){ cx.moveTo(-FW / 2 - 16, 16 - j * 14); cx.lineTo(-FW / 2 + 6, 16 - j * 14); } cx.stroke(); } cx.restore(); }
function roofAt(p, k){ cx.save(); cx.translate(p.x, p.y); cx.rotate(p.a); cx.scale(k, k); cx.fillStyle = '#a93227'; cx.beginPath(); cx.moveTo(-FW / 2 - 12, 0); cx.lineTo(-30, -42); cx.lineTo(30, -42); cx.lineTo(FW / 2 + 12, 0); cx.fill(); cx.strokeStyle = '#33434f'; cx.lineWidth = 3; cx.beginPath(); cx.moveTo(0, -42); cx.lineTo(0, -78); cx.stroke(); cx.fillStyle = '#ffd36b'; cx.beginPath(); cx.moveTo(0, -78); cx.lineTo(30, -69); cx.lineTo(0, -60); cx.fill(); cx.restore(); }
function tower(s, x0, me, dt){
  const k = G.sc, t = s.t; s.shake = Math.max(0, s.shake - dt * 2);
  let goal = s.force != null ? s.force : t.lean; if (me && G.held && !G.busy) goal = t.lean + G.held.w * G.pos;
  s.lean += (goal - s.lean) * Math.min(1, dt * (s.force != null ? 14 : 6));
  const sh = CALM ? 0 : Math.sin(G.time * 55) * 5 * s.shake;
  if (s.bits){ for (const b of s.bits){ b.vy += 1300 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.vr * dt; const fl = gy() - FH / 2 * k - b.rest; if (b.y > fl){ b.y = fl; b.vy *= -.22; b.vx *= .72; b.vr *= .5; if (Math.abs(b.vy) < 40){ b.vy = 0; b.vx *= .8; b.vr = 0; } b.a += (Math.round(b.a / Math.PI) * Math.PI + b.flat - b.a) * Math.min(1, dt * 9); } block(b, b.f, k); } return []; }
  const P = place(s, x0 + sh);
  for (const p of P){ if (p.i && Math.abs(off(p.f) - (p.i ? off(t.floors[p.i - 1]) : 0)) > 0){ const d = Math.sign(off(p.f) - (p.i ? off(t.floors[p.i - 1]) : 0)); cx.save(); cx.translate(p.x, p.y); cx.rotate(p.a); cx.scale(k, k); cx.fillStyle = '#33434f'; cx.beginPath(); cx.moveTo(d * FW / 2, FH / 2); cx.lineTo(d * (FW / 2 - ST * Math.abs(off(p.f) - (p.i ? off(t.floors[p.i - 1]) : 0))), FH / 2); cx.lineTo(d * (FW / 2 - ST * Math.abs(off(p.f) - (p.i ? off(t.floors[p.i - 1]) : 0))), FH / 2 + 17); cx.fill(); cx.restore(); } }
  P.forEach(p => block(p, p.f, k)); if (me) P.forEach(p => mood(p, p.f.mood, k));
  t.cracks.forEach((c, i) => { c.id = c.id ?? Math.floor(rnd() * 99); const p = P[c.at] || {x: x0, y: gy() - 6, a: 0}; crackLines(p, c, k); });
  const top = P[P.length - 1], tx = top ? top.x - Math.cos(top.a) * off(top.f) * ST * k + Math.sin(top.a) * FH / 2 * k : x0, ty = top ? top.y - Math.cos(top.a) * FH / 2 * k : gy(), ta = top ? top.a : 0;
  if (t.state === 'done' && top) roofAt({x: top.x + Math.sin(top.a) * FH / 2 * k, y: ty, a: ta}, k);
  s.puff = s.puff.filter(u => (u.k += dt * 2) < 1); for (const u of s.puff){ cx.fillStyle = `rgba(240,232,215,${.7 * (1 - u.k)})`; for (const d of [-1, 1]){ cx.beginPath(); cx.arc(tx + d * (FW / 2 + 40 * u.k) * k, ty + FH * k, (8 + 20 * u.k) * k, 0, 7); cx.fill(); } }
  s.top = {x: tx, y: ty, a: ta}; return P;
}
const SKY = [['#8fc9e8', '#e6f2ea'], ['#5fa3d6', '#ffd9a8'], ['#3f78bd', '#cfe3f3'], ['#101a3d', '#5a6fb0']];
const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(lerp(parseInt(a.substr(i, 2), 16), parseInt(b.substr(i, 2), 16), t)).toString(16).padStart(2, '0')).join('');
const stars = Array.from({length: 90}, () => [rnd(), rnd() * .8, rnd()]), flakes = Array.from({length: 140}, () => [rnd(), rnd(), .5 + rnd()]);
function scene(dt){
  const n = Math.max(T().floors.length, G.ri.t.floors.length * .999), z = clamp((T().floors.length - 3) / 8, 0, 3); G.zone = lerp(G.zone || 0, z, Math.min(1, dt)); const a = Math.floor(Math.min(2.999, G.zone)), u = G.zone - a;
  const avail = gy() - 205, want = Math.min(1.05, avail / ((n + 2.2) * FH)); G.sc += (want - G.sc) * Math.min(1, dt * 2.5);
  const g = cx.createLinearGradient(0, 0, 0, gy()); g.addColorStop(0, mix(mix(SKY[a][0], SKY[a + 1][0], u), '#26303c', G.dark * .75)); g.addColorStop(1, mix(mix(SKY[a][1], SKY[a + 1][1], u), '#5b6670', G.dark * .75)); cx.fillStyle = g; cx.fillRect(0, 0, W, H);
  if (G.zone > 1.8) for (const [x, y, r] of stars){ cx.fillStyle = `rgba(255,255,255,${(G.zone - 1.8) * r})`; cx.fillRect(x * W, y * gy(), 1 + r * 2, 1 + r * 2); }
  for (let i = 0; i < 6; i++){ const x = ((i * 317 + G.time * (6 + i) * (1 + Math.abs(G.gust) * 40) * (G.gust < 0 ? -1 : 1)) % (W + 400) + W + 400) % (W + 400) - 200, y = 110 + (i * 97) % Math.max(120, gy() * .5); cx.fillStyle = G.dark > .3 ? '#55616b99' : '#ffffff8c'; for (const [dx, r] of [[-44, 22], [0, 34], [42, 25]]){ cx.beginPath(); cx.arc(x + dx, y, r, 0, 7); cx.fill(); } }
  // the towers already standing, far off
  save.city.forEach((c, i) => { const x = 40 + i * (W - 80) / 14, k = .28; if (c.r){ cx.fillStyle = '#6d6f6b88'; cx.beginPath(); cx.moveTo(x - 24, gy()); cx.lineTo(x - 8, gy() - 13); cx.lineTo(x + 10, gy() - 9); cx.lineTo(x + 26, gy()); cx.fill(); } else { cx.globalAlpha = .55; c.c.forEach((f, j) => { cx.fillStyle = COL[f]; cx.fillRect(x - 22, gy() - (j + 1) * FH * k, 44, FH * k - 1); }); cx.fillStyle = '#a93227'; cx.beginPath(); cx.moveTo(x - 25, gy() - c.c.length * FH * k); cx.lineTo(x, gy() - c.c.length * FH * k - 12); cx.lineTo(x + 25, gy() - c.c.length * FH * k); cx.fill(); cx.globalAlpha = 1; } });
  cx.fillStyle = '#87927f'; cx.fillRect(0, gy(), W, H - gy()); cx.fillStyle = '#b9b4a4'; cx.fillRect(0, gy(), W, 9);
  for (const i of [0, 1]){ cx.fillStyle = '#6e7378'; cx.fillRect(cxOf(i) - 100 * G.sc, gy() - 5, 200 * G.sc, 14); }
}
function crane(){
  const s = G.me; if (s.bits || G.over && !s.drop || !s.top) return; const d = s.drop, f = d ? d.f : G.held, k = G.sc, mx = cxOf(0) - 128 - 40 * k, jy = Math.max(86, s.top.y - 108 - 30 * k);
  cx.strokeStyle = '#d99a26'; cx.lineWidth = 9; cx.beginPath(); cx.moveTo(mx, gy()); cx.lineTo(mx, jy - 12); cx.stroke(); cx.lineWidth = 7; cx.beginPath(); cx.moveTo(mx - 46, jy); cx.lineTo(mx + 330, jy); cx.stroke(); cx.fillStyle = '#5d666c'; cx.fillRect(mx - 56, jy - 4, 26, 26);
  cx.strokeStyle = '#a56f12'; cx.lineWidth = 1.5; cx.beginPath(); for (let y = jy; y < gy(); y += 18){ cx.moveTo(mx - 4, y); cx.lineTo(mx + 4, y + 9); cx.lineTo(mx - 4, y + 18); } cx.stroke();
  const pos = d ? d.pos : G.pos, po = f ? pos * f.out : pos; let x, y, a = s.top.a; const land = {x: s.top.x + Math.cos(a) * po * ST * k + Math.sin(a) * FH / 2 * k, y: s.top.y - FH / 2 * k + Math.sin(a) * po * ST * k};
  if (d && d.miss){ const from = {x: land.x + 120, y: land.y - 48}; x = lerp(from.x, s.top.x + (FW * .62) * k, d.x); y = lerp(from.y, s.top.y + FH * .4 * k, d.x); a = -.3 * d.x; if (d.fall){ y += (gy() - y) * d.fall * d.fall; x += 60 * d.fall; a += d.fall * 1.6; cx.globalAlpha = 1 - d.fall * .8; } }
  else { const lift = d ? d.y * 48 : 48 + Math.sin(G.time * 1.6) * (CALM ? 0 : 2.5); x = land.x; y = land.y - lift; a *= d ? 1 - d.y : 0; }
  if (!f && !(d && d.roof)){ x = mx + 150; cx.strokeStyle = '#33434f'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(x, jy); cx.lineTo(x, jy + 22); cx.stroke(); cx.lineWidth = 4; cx.beginPath(); cx.arc(x - 4, jy + 27, 5, -1, 2.6); cx.stroke(); return; }
  if (!d && !G.busy) for (const p of [-1, 1]){ const po2 = p * f.out, gx = s.top.x + Math.cos(s.top.a) * po2 * ST * k + Math.sin(s.top.a) * FH / 2 * k, g2 = s.top.y - FH / 2 * k + Math.sin(s.top.a) * po2 * ST * k, on = p === pos; if (on) block({x: gx, y: g2, a: s.top.a}, {...f, pos: p}, k, .4);
    const ax = s.top.x + p * ((FW / 2 + 2.1 * ST) * k + 34); cx.fillStyle = on ? '#e8a93a' : '#fffdf6'; cx.strokeStyle = '#24303a'; cx.lineWidth = 3; cx.beginPath(); cx.arc(ax, g2, on ? 23 : 19, 0, 7); cx.fill(); cx.stroke(); cx.fillStyle = '#24303a'; cx.beginPath(); cx.moveTo(ax + p * 10, g2); cx.lineTo(ax - p * 6, g2 - 10); cx.lineTo(ax - p * 6, g2 + 10); cx.fill(); }
  if (!(d && d.fall)){ cx.strokeStyle = '#33434f'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(x, jy); cx.lineTo(x, y - (FH / 2 + 14) * k); cx.moveTo(x - 60 * k, y - FH / 2 * k); cx.lineTo(x, y - (FH / 2 + 14) * k); cx.lineTo(x + 60 * k, y - FH / 2 * k); cx.stroke(); }
  if (d && d.roof) roofAt({x, y: y + FH / 2 * k, a}, k); else block({x, y, a}, {...f, pos}, k); cx.globalAlpha = 1;
}
function frame(now){
  const dt = Math.min(.04, (now - (G.last || now)) / 1000); G.last = now; G.time = (G.time || 0) + dt;
  const R = devicePixelRatio || 1; if (cv.width !== Math.round(innerWidth * R) || cv.height !== Math.round(innerHeight * R)){ cv.width = Math.round(innerWidth * R); cv.height = Math.round(innerHeight * R); } W = innerWidth; H = innerHeight; cx.setTransform(R, 0, 0, R, 0, 0);
  scene(dt); tower(G.ri, cxOf(1), false, dt); const P = tower(G.me, cxOf(0), true, dt); crane();
  cx.font = '800 22px "Barlow Condensed", sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; const rn = G.ri.t.floors.length, rs = G.ri.t.state; cx.fillStyle = '#24303a'; cx.fillText(rs === 'fell' ? 'Rival: rubble' : `Rival: $${G.ri.t.rent}${rs === 'done' ? ', finished' : rn ? ` on ${rn} floor${rn === 1 ? '' : 's'}` : ''}`, cxOf(1), gy() + 32);
  if (G.dark > .02 && G.gust){ cx.strokeStyle = `rgba(255,255,255,${.35 * G.dark})`; cx.lineWidth = 2; cx.beginPath(); for (const [x, y, r] of flakes){ const X = ((x * W + G.time * 1500 * r * Math.sign(G.gust)) % W + W) % W; cx.moveTo(X, y * gy()); cx.lineTo(X + 60 * r, y * gy()); } cx.stroke(); }
  if (G.snow > .02){ cx.fillStyle = `rgba(255,255,255,${.9 * G.snow})`; for (const [x, y, r] of flakes){ cx.beginPath(); cx.arc((x * W + Math.sin(G.time + r * 9) * 20 + W) % W, (y + G.time * .28 * r) % 1 * gy(), 1.6 * r + 1, 0, 7); cx.fill(); } }
  if (G.note && G.me.top){ const N = G.note; N.at += dt; if (N.at > 1.4) G.note = null; else { cx.globalAlpha = Math.min(1, (1.4 - N.at) * 2); cx.font = '800 32px "Barlow Condensed", sans-serif'; cx.lineWidth = 6; cx.strokeStyle = '#24303a'; const nx = G.me.top.x + FW * .75 * G.sc + 20, ny = G.me.top.y + 10 - N.at * 34; cx.strokeText(N.s, nx, ny); cx.fillStyle = '#ffe08a'; cx.fillText(N.s, nx, ny); cx.globalAlpha = 1; } }
  // the crack buttons follow the tower, side by side on its left and never on top of each other
  const used = []; [...$('#cks').children].forEach((b, i) => { const c = T().cracks[i], p = c && (P[c.at] || {x: cxOf(0), y: gy() - 20}); if (!p) return; let x = p.x - FW / 2 * G.sc - 38, y = clamp(p.y, 130, gy() - 24); while (used.some(u => Math.abs(u[0] - x) < 48 && Math.abs(u[1] - y) < 48)) y -= 49; if (y < 110){ x -= 50; y = gy() - 24; while (used.some(u => Math.abs(u[0] - x) < 48 && Math.abs(u[1] - y) < 48)) y -= 49; } used.push([x, y]); b.style.left = x + 'px'; b.style.top = y + 'px'; });
  level(); requestAnimationFrame(frame);
}
function tween(ms, fn){ return new Promise(r => { const t0 = performance.now(), g = G; (function go(){ if (G !== g) return r(); const k = Math.min(1, (performance.now() - t0) / ms); fn(k); k < 1 ? requestAnimationFrame(go) : r(); })(); }); }
window.TWT = {get G(){ return G; }, fresh, hud};
fresh(); requestAnimationFrame(frame);
card('<div class="who"><div class="face">👷‍♀️</div><div><h1>Dolores</h1>Site boss</div></div><p>“You’re the new builder? Good. We put up a tower, we get a roof on it before it falls over, and we keep the rent. Come on, I’ll show you as we go.”</p><button class="go" data-a="x">Start building</button>');
}
