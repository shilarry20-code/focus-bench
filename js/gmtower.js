/* ---------- Tower: the rough version ----------
   Plain blocks, to find out whether the game is any good before there's art. Not in the app yet: it runs from
   tools/tower-test. The rules are in js/gmtowrules.js. Three modes, one way to build:
   answer, pick a floor (or have it picked for you), then let go of it as it swings on the crane.
   Battle (two builders, one tower), Climb (alone) and Skyline (a lobby of eight, everyone on their own tower). */
{
const $ = s => document.querySelector(s), cv = $('#cv'), cx = cv.getContext('2d');
const NP = 8, SH = 24, PX = f => tbWide(f) * NP, HT = f => 12 + f.w * SH, FALL = .2, CALM = matchMedia('(prefers-reduced-motion:reduce)').matches;
const COL = {Homes: '#e79a5b', Food: '#d9584a', Work: '#6d8fb3', Nature: '#5f9f62', Fun: '#d670a0', Odd: '#8368b3'};
const rnd = Math.random, lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wait = ms => new Promise(r => setTimeout(r, ms));
const store = {get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch(e){ return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){} }};
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const NAMES = ["sarah_bernier", "sher13", "corduroy_canvas", "bauble.jamison", "process.ptsd", "window.pastel", "SpudTiny", "graphic_raccoon", "akuvalis", "maidatorp02", "meredith.h4", "Cyclonez7", "KingTorris793", "larry.eigenvalue", "lil_turkey", "idellahirthe", "xX_Alexanne_Xx", "Chukwub413", "itsclotilde", "supplyruinedme02", "xX_Mavshade_Xx", "krebs_d2205", "freudian_m07", "Daxrin02TTV", "friesicebreaker", "raspberry.lox", "XxTroyxX", "jack_b07", "nachocod11", "CyranTTV", "filmenjoyer06", "dotinghustle", "Ozzyfeta", "shany.marquardt", "tempuraknuckle39", "skimmed_it_all", "parfaitquail", "lunar_cinema", "modernruinedme", "Ploofendive", "Eldzar3k_TTV", "faint_velocity", "grizzledelver", "3amsnack"];   // a few of the app's players, for the test page
let W = 0, H = 0, G = null, save = Object.assign({city: [], acc: [], seen: {}, climb: 0, wins: 0, sky: 0}, store.get('tw.v5', {}));
const keep = () => store.set('tw.v5', save), storyN = n => `${n} stories`;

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


/* ---- starting ----
   G is one sitting: the mode, the questions, and for a battle the score. G.t is the tower going up now (gmtowrules),
   G.v how it looks at this moment. */
const look = () => ({ld: 0, tilt: 0, shake: 0, bits: null, drop: null, puff: [], roof: 0, sw: null, loosebit: null});   // ld: the lean as it's drawn. sw: the swing going on (tbSwing), ph how far through it is
const myAcc = () => save.acc.length > 5 ? save.acc.reduce((a, b) => a + b, 0) / save.acc.length : .72;
const near = d => clamp(myAcc() - .02 + (rnd() - .5) * d, .5, .92);
function start(mode){
  const nm = NAMES.slice().sort(() => rnd() - .5);
  G = {mode, t: null, v: look(), deck: [], hov: -1, pick: null, phase: '', busy: true, cam: 0, zone: 0, missed: [], back: [], turn: 0, asked: 0, right: 0, over: false, note: null, score: [0, 0], round: 0, first: rnd() < .5 ? 0 : 1};
  if (mode === 'battle') G.foe = {n: nm[0], acc: near(.16), hand: .06 + rnd() * .06};
  if (mode === 'sky') G.lobby = nm.slice(0, TB.lobby - 1).map(n => ({n, g: tbNew(rnd, {}, true), acc: near(.3), hand: .05 + rnd() * .08, bold: .2 + rnd() * .8, greed: 26 + rnd() * 14, v: look()}));
  document.body.dataset.mode = mode; raise();
}
function raise(){
  const g = G, solo = g.mode !== 'battle', b = solo ? {} : TB_BLOCKS[g.round]; g.t = tbNew(rnd, b, solo, solo ? 0 : (g.first + g.round) % 2); g.v = look(); g.cam = 0; g.hov = -1; g.phase = ''; g.busy = true; hud();
  if (solo){ myTurn(g); return; }
  card(`<h1>${b.n}</h1><p>${b.say}</p><div class="vs"><div><b>${g.score[0]}</b>You</div><div><b>${g.score[1]}</b>${esc(g.foe.n)}</div></div><p>${g.t.who ? `${esc(g.foe.n)} goes first.` : 'You go first.'}</p>${go('go', 'Start building')}`, () => { if (g.t.who) foeTurn(g); else myTurn(g); });
}

/* ---- questions ---- */
function nextQ(){
  const out = new Set(G.back.map(b => b.q.id)); G.deck = G.deck.filter(q => !out.has(q.id));
  if (!G.deck.length){ G.deck = TW_TESTQ.filter(q => !out.has(q.id)); for (let i = G.deck.length - 1; i > 0; i--){ const j = Math.floor(rnd() * (i + 1)); [G.deck[i], G.deck[j]] = [G.deck[j], G.deck[i]]; } }
  return G.deck.shift();
}
function ask(q, about){
  return new Promise(done => {
    const el = $('#q'), order = [0, 1, 2, 3].sort(() => rnd() - .5);
    el.innerHTML = `${about ? `<div class="for">${esc(about)}</div>` : ''}<p>${esc(q.q)}</p>${order.map(i => `<button class="an" data-i="${i}">${esc(q.ch[i])}</button>`).join('')}`; el.scrollTop = 0; el.classList.add('on');
    el.onclick = e => {
      const b = e.target.closest('.an'); if (!b || b.disabled) return; const ok = b.dataset.i === '0';
      el.querySelectorAll('.an').forEach(x => { x.disabled = true; if (x.dataset.i === '0') x.classList.add('ok'); }); if (!ok) b.classList.add('no');
      G.asked++; if (ok) G.right++; else if (!G.missed.includes(q)) G.missed.push(q);
      save.acc = [...save.acc, ok ? 1 : 0].slice(-40); keep();
      const end = () => { el.classList.remove('on'); el.onclick = null; done(ok); };
      if (ok){ setTimeout(end, 700); return; }
      el.insertAdjacentHTML('beforeend', `<div class="why">${esc(q.why)}</div><button class="go">${G.foe ? 'Let them pick' : 'Let the wind pick'}</button>`); el.querySelector('.go').onclick = end; el.querySelector('.go').focus({preventScroll: true}); el.scrollTop = el.scrollHeight;
    };
  });
}
let sayN = 0;
async function say(s, ms = 1500){ const e = $('#say'), n = ++sayN; e.textContent = s; e.classList.add('on'); await wait(ms); if (n === sayN) e.classList.remove('on'); }

/* ---- turns: a question, a floor, then the drop ---- */
async function myTurn(g){
  g.busy = true; g.phase = 'ask'; g.turn++; hud(); await wait(g.turn > 1 ? 250 : 0); if (G !== g) return; await hear(g); if (G !== g) return;
  const old = g.back.length && g.back[0].at <= g.turn ? g.back.shift() : null, q = old ? old.q : nextQ(), ok = await ask(q, old ? 'You missed this one before' : ''); if (G !== g) return; let i;
  if (ok) i = await choose(g, 'mine'); else { g.back.push({q, at: g.turn + TB.back}); i = await sent(g, tbSpite(g.t, tbSwing(g.t, false), .09), g.foe ? 'They pick for you' : 'The wind picks for you'); }
  if (G !== g) return; await drop(g, i, ok); if (G === g) after(g);
}
async function foeTurn(g){
  g.busy = true; g.phase = ''; hud(); await wait(1000); if (G !== g) return; const ok = rnd() < g.foe.acc; let i;
  if (ok){ say('They got it right', 1300); await wait(300); if (G !== g) return; i = await sent(g, tbPick(g.t, tbSwing(g.t, true), g.foe.hand)); } else { fx.crack(); say('They got it wrong!', 1700); i = await choose(g, 'theirs'); }
  if (G !== g) return; await drop(g, i, ok); if (G === g) after(g);
}
// you pick a floor: one of yours, or one of theirs when they missed
async function choose(g, ph){ g.busy = false; g.hov = -1; g.phase = ph; hud(); const i = await new Promise(r => { g.pick = r; }); if (G !== g) return; g.pick = null; g.busy = true; g.phase = ''; return i; }
async function sent(g, i, s){ g.phase = 'sent'; g.hov = -1; hud(); if (s) say(s, 1700); await wait(700); if (G !== g) return; g.hov = i; hud(); await wait(1100); g.phase = ''; return i; }
/* It swings until someone lets go: you, by clicking (whenever you like), or the rival, as near to the moment they wanted
   as their hand allows. Then it drops straight down */
async function drop(g, i, ok){
  const t = g.t, me = t.who, v = g.v, S = tbSwing(t, ok), roof = i === 'roof', f = roof ? {w: 1, n: ''} : t.hands[me][i]; g.hov = -1; v.hook = f; v.asRoof = roof; v.sw = S; v.ph = rnd() < .5 ? 0 : Math.PI;
  if (me){
    hud(); const to = tbAt(S, tbAim(t, f, S, g.foe.hand).ph); await wait(1100 + rnd() * 1000); let was = null;
    for (let k = 0; k < 900 && G === g; k++){ const d = tbAt(S, v.ph + S.w * .2) - to; if (Math.abs(d) < .12 || (was != null && d * was < 0)) break; was = d; await wait(8); }
    await wait(200 + 1000 * tbNoise(g.foe.hand, rnd));
  } else { g.busy = false; g.phase = 'drop'; hud(); const t0 = performance.now(); await new Promise(r => { g.drop = () => { if (performance.now() - t0 > 250){ g.drop = null; r(); } }; }); g.busy = true; g.phase = ''; }
  if (G !== g) return; const o = tbAt(S, v.ph); v.drop = {f, roof, o, y: 1}; v.sw = null; hud(); await tween(FALL * 1000, k => { v.drop.y = 1 - k * k; }); if (G !== g) return;
  const top = v.top, r = tbDrop(t, i, o, rnd, roof); v.drop = null; v.hook = null;
  if (r.slip){ v.loosebit = {f: roof ? null : f, x: top.x + o * NP, y: top.y - HT(f) / 2, a: 0, vx: Math.sign(o) * 130, vy: 60, vr: Math.sign(o) * 2.4}; fx.crack(); g.note = {s: 'It slid off!', at: 0}; } else { fx.thud(f.w); v.puff.push({k: 0}); v.roof = roof ? {o} : 0; }
  v.shake = .2 * f.w; hud(); if (r.extra && !r.fell){ g.note = null; say(`${r.slip ? 'It slid off! ' : 'Too crooked! '}${me ? 'They' : 'You'} get an extra floor`, 2000); } await wait(r.extra ? 1700 : r.slip ? 1100 : 750); if (G !== g) return;
  if (r.fell) return topple(g);
  if (roof && !r.slip){ say('The roof is on!', 1600); await wait(1300); }
}
async function topple(g){
  const d = Math.sign(g.t.lean) || 1; fx.crack(); say(['Whoa…', 'Hold on…', 'Oh no…'][Math.floor(rnd() * 3)], 900); await tween(1000, k => { g.v.tilt = d * (2 * k + .4 * Math.sin(k * 22)); }); if (G !== g) return; await tween(420, k => { g.v.tilt = d * (2 + 6 * k * k); }); if (G !== g) return;
  collapse(g.t, g.v, cxOf(), 1, g.cam); await wait(1900);
}
function after(g){ if (g.mode === 'sky') return lobbyGo(g); if (g.t.over) return ended(g); hud(); g.t.who ? foeTurn(g) : myTurn(g); }

/* ---- Skyline: everyone else takes their turn at once ---- */
const best = g => { let b = null; for (const x of all(g)) if (x.g.over && x.g.over.roof && (!b || tbTall(x.g) > tbTall(b.g) || (tbTall(x.g) === tbTall(b.g) && x.at < b.at))) b = x; return b; };
const all = g => [g.me = Object.assign(g.me || {n: 'You', me: 1}, {g: g.t}), ...g.lobby];
async function lobbyGo(g){
  g.busy = true; g.phase = ''; if (g.t.over && !g.me.at) g.me.at = g.turnN || 1; g.turnN = (g.turnN || 1) + 1; const b = best(g), top = b ? tbTall(b.g) : 0, news = [];
  for (const x of g.lobby){ if (x.g.over) continue; tbTurn(x, top, rnd); const o = x.g.over; if (o){ x.at = g.turnN; if (o.fell){ collapse(x.g, x.v, x.x || 0, MINI(), 0); news.push(`${x.n} came down`); } else if (o.roof){ x.v.roof = {o: 0}; news.push(`${x.n} finished at ${tbTall(x.g)}`); } else news.push(`${x.n} ran out of time`); } }
  hud(); if (news.length) say(news.length > 1 ? `${news.length} more are done` : news[0], 1500);
  if (!g.t.over){ await wait(news.length ? 900 : 200); if (G === g) myTurn(g); return; }
  const more = g.lobby.some(x => !x.g.over); await wait(more ? 700 : 1400); if (G !== g) return; if (more) return lobbyGo(g); ended(g);
}

/* ---- the end of a tower ---- */
const go = (a, s, alt) => `<button class="go${alt ? ' alt' : ''}" data-a="${a}">${s}</button>`;
const missedL = g => g.missed.length ? `<ul>${g.missed.map(q => `<li>${esc(q.q)} <b>${esc(q.ch[0])}</b></li>`).join('')}</ul>` : '';
const built = (g, ok) => { save.city = [...save.city, ok ? {c: g.t.floors.flatMap(f => Array(f.w).fill(f.kind))} : {r: 1}].slice(-14); keep(); };
function ended(g){
  g.over = true; hud(); const t = g.t, n = tbTall(t), nums = `<div class="nums"><div><b>${n}</b>stories</div><div><b>${g.right} of ${g.asked}</b>answered right</div></div>`;
  if (g.mode === 'battle'){
    const w = t.over.win; g.score[w]++; const F = esc(g.foe.n), h = t.over.out ? (w ? `${F} used up their floors first` : 'You used up all your floors!') : w ? 'You brought it down' : `${F} brought it down!`;
    if (g.score[w] < TB.wins){ g.round++; g.over = false; return card(`<h1>${h}</h1><div class="vs"><div class="${w ? '' : 'up'}"><b>${g.score[0]}</b>You</div><div class="${w ? 'up' : ''}"><b>${g.score[1]}</b>${F}</div></div><p>First to ${TB.wins} takes the match.</p>${go('go', `On to ${TB_BLOCKS[g.round].n}`)}`, raise); }
    if (!w){ save.wins++; built(g, 1); } return card(`<h1>${w ? `${F} takes the match` : 'You win the match!'}</h1><p>${h}${h.endsWith('!') ? '' : '.'}</p><div class="vs"><div class="${w ? '' : 'up'}"><b>${g.score[0]}</b>You</div><div class="${w ? 'up' : ''}"><b>${g.score[1]}</b>${F}</div></div><p>You got ${g.right} of ${g.asked} right.</p>${missedL(g)}${go('battle', 'Rematch')}${go('menu', 'Pick another mode', 1)}`);
  }
  const ok = !!t.over.roof; built(g, ok);
  if (g.mode === 'climb'){ const rec = ok && n > save.climb; if (rec) save.climb = n; keep(); return card(`<h1>${ok ? 'The roof is on' : t.over.late ? 'Out of time' : 'It all came down'}</h1>${nums}<p>${rec ? 'That’s your tallest one yet.' : ok ? `Your tallest is ${save.climb}.` : `No roof, so it doesn’t count.${save.climb ? ` Your tallest is still ${save.climb}.` : ''}`}</p>${missedL(g)}${go('climb', 'Build another')}${go('menu', 'Pick another mode', 1)}`); }
  const b = best(g); if (b && b.me){ save.sky++; keep(); }
  card(`<h1>${!b ? 'Nobody got a roof on' : b.me ? 'Tallest on the skyline!' : `${esc(b.n)} wins`}</h1><p>${!b ? 'Eight towers and not one of them finished.' : b.me ? `Your ${n} stories beat everyone.` : `They finished at ${tbTall(b.g)} stories. ${ok ? `Yours stopped at ${n}.` : t.over.late ? 'You never got your roof on.' : `Yours came down at ${n}.`}`}</p>${board(g)}<p>You got ${g.right} of ${g.asked} right.</p>${missedL(g)}${go('sky', 'Play again')}${go('menu', 'Pick another mode', 1)}`);
}
let onGo = null;
function card(h, f){ $('#card').innerHTML = h; onGo = f || null; $('#over').classList.add('on'); $('#over').scrollTop = 0; tip(); const b = $('#card .go'); if (b) b.focus({preventScroll: true}); }
$('#card').onclick = e => { const a = e.target.closest('[data-a]'); if (!a) return; const k = a.dataset.a; if (k === 'menu') return menu(); $('#over').classList.remove('on'); const f = onGo; onGo = null; if (k === 'tips'){ save.seen = {}; keep(); } if (['battle', 'climb', 'sky'].includes(k)) start(k); else if (k === 'go' && f) f(); tip(); cv.focus({preventScroll: true}); };
function menu(){
  const bl = (c, n, st, x = 0) => `<span class="mb" style="--x:${x}">${c.slice(0, n).map((k, i) => `<i style="background:${COL[k]};margin-left:${(i % 2 ? 7 : -3)}px"></i>`).join('')}${st ? '<u></u>' : ''}</span>`, K = ['Work', 'Food', 'Fun', 'Homes', 'Nature', 'Odd', 'Food', 'Work'];
  card(`<div class="who"><div class="face">👷‍♀️</div><div><h1>Tower</h1>“What are we building today?”</div></div><div class="modes">
    <button data-a="battle"><span class="pic">${bl(K, 5)}</span><b>Battle</b>Two builders, one tower. Use up your floors first, and don’t knock it over.<em>${save.wins ? `${save.wins} won` : 'First to 3 towers'}</em></button>
    <button data-a="sky"><span class="pic">${bl(K, 3, 1)}${bl(K.slice(2), 6, 1)}${bl(K.slice(1), 4, 1)}</span><b>Skyline</b>Eight builders, a tower each, twelve turns. The tallest one with a roof on wins.<em>${save.sky ? `${save.sky} won` : 'No roof, you’re out'}</em></button>
    <button data-a="climb"><span class="pic">${bl(K, 7, 1)}</span><b>Climb</b>Just you and twelve turns. Go as high as you dare, then get the roof on.<em>${save.climb ? `Tallest: ${save.climb}` : 'Nothing built yet'}</em></button></div>`);
}
$('#bMenu').onclick = menu2; function menu2(){ card(`<h1>Leave this one?</h1><p>The tower you’re on won’t be saved.</p>${go('x', 'Keep building')}${go('menu', 'Leave', 1)}${go('tips', 'Explain it to me again', 1)}`, onGo); }
const sndB = () => { $('#bSnd').textContent = snd ? 'Sound on' : 'Sound off'; }; $('#bSnd').onclick = () => { snd = !snd; store.set('tw.snd', snd); sndB(); }; sndB();

/* ---- the panels ---- */
function board(g){
  const dead = x => x.g.over && !x.g.over.roof ? 1 : 0, L = all(g).slice().sort((a, b) => dead(a) - dead(b) || tbTall(b.g) - tbTall(a.g) || (a.at || 99) - (b.at || 99));
  return `<ol class="brd">${L.map(x => { const o = x.g.over; return `<li class="${x.me ? 'me' : ''}${dead(x) ? ' out' : ''}"><i class="${o ? (o.roof ? 'rf' : 'dn') : ''}"></i><span>${esc(x.n)}</span><b>${o && o.fell ? 'fell' : o && o.late ? 'no roof' : tbTall(x.g)}</b></li>`; }).join('')}</ol>`;
}
// a floor as a button, drawn to size
const tk = (f, i, live) => `<button class="tk" data-t="${i}"${live ? '' : ' disabled'}><i style="width:${PX(f) * .5}px;height:${HT(f) * .5}px;background:${COL[f.kind]}"></i><span><strong>${f.w}</strong>${f.n}</span></button>`;
function hud(){
  const g = G, t = g.t; if (!t) return; const dr = g.phase === 'drop', pk = g.phase === 'mine' || g.phase === 'theirs', s = $('#side'), F = g.foe && esc(g.foe.n), H = $('#hand');
  if (g.mode === 'battle') s.innerHTML = `<div class="vs sm"><div><b>${g.score[0]}</b>You</div><div><b>${g.score[1]}</b><span>${F}</span></div></div><div class="left">${[0, 1].map(k => `<p>${k ? 'Their' : 'Your'} floors left</p><div>${t.hands[k].slice().sort((a, b) => a.w - b.w).map(f => `<b class="c${k}">${f.w}</b>`).join('')}</div>`).join('')}</div>`; else if (g.mode === 'sky') s.innerHTML = board(g); else s.innerHTML = `<div class="nums"><div><b>${save.climb}</b>your tallest so far</div></div>`; s.style.display = g.mode === 'climb' && !save.climb ? 'none' : '';
  const wd = t.wind; $('#turn').innerHTML = (g.over || t.over ? '' : (dr ? '<span>Click to drop it</span>' : pk ? `<span>${g.phase === 'mine' ? 'Pick a floor' : 'Pick one of their floors'}</span>` : t.solo ? `<span>${storyN(tbTall(t))}</span>` : `<span>${t.who ? (g.v.hook ? `${F} is dropping this one` : `${F}’s turn`) : 'Your turn'}</span>`) + (t.solo ? `<span class="tn">turn ${Math.min(TB.turns, t.turn + 1)} of ${TB.turns}</span>` : '')) + (wd && !t.over ? `<span class="wind"><svg viewBox="0 0 44 44"><g transform="${wd < 0 ? 'translate(44 0) scale(-1 1)' : ''}"><path d="M8 40V5" stroke="#33434f" stroke-width="4" stroke-linecap="round"/><path d="M10 7Q20 2 27 7T42 8L38 15L42 22Q34 25 27 21T10 22Z" fill="#cf3f32"/></g></svg></span>` : ''); $('#turn').style.display = $('#turn').textContent ? '' : 'none';
  const show = pk || g.phase === 'sent', key = show ? g.phase + t.hands[t.who].map(f => f.n).join() : ''; H.classList.toggle('on', show); H.classList.toggle('foe', !!t.who);
  if (show){ const box = t.who ? $('#rgt') : $('#lft'); if (t.who) box.style.top = s.getBoundingClientRect().bottom + 12 + 'px'; if (H.parentNode !== box) box.prepend(H); }   // your floors on the left, theirs on the right
  if (H._k !== key){ H._k = key; if (show) H.innerHTML = t.hands[t.who].map((f, i) => [f, i]).sort((a, b) => a[0].w - b[0].w).map(([f, i]) => tk(f, i, pk)).join('') + (g.phase === 'mine' && tbCanRoof(t) ? '<button id="roof">Put the roof on</button>' : ''); }
  H.querySelectorAll('.tk').forEach(e => e.classList.toggle('sel', +e.dataset.t === g.hov)); document.body.dataset.drop = dr ? 1 : ''; tip();
}
$('#hand').onclick = e => { const b = e.target.closest('button'); if (b && !b.disabled && G.pick) G.pick(b.id === 'roof' ? 'roof' : +b.dataset.t); };
const point = e => { const b = e.target.closest('.tk'); if (G && G.pick){ G.hov = b ? +b.dataset.t : -1; hud(); } };
$('#hand').onpointerover = point; $('#hand').onpointerleave = () => { if (G && G.pick){ G.hov = -1; hud(); } }; $('#hand').addEventListener('focusin', point);
const UI = '#tip, #rnd, #over, #hand, #side';
document.addEventListener('pointerdown', e => { if (!G || e.button || e.target.closest(UI)) return; if (G.drop) G.drop(); else if (G.foe && G.t.who && G.v.sw) say('This one’s theirs to drop', 1300); });
document.addEventListener('keydown', e => { if (G && G.drop && (e.key === ' ' || e.key === 'Enter') && !e.repeat && !e.target.closest(UI) && !$('#over').classList.contains('on')){ e.preventDefault(); G.drop(); } });

/* ---- the level: how far the tower leans. In the red, it falls ---- */
function level(){
  const t = G.t, v = G.v, S = 26, lim = tbHolds(t), X = x => clamp(x, -9, 9) * S; v.nd = lerp(v.nd || 0, t.lean, .12);
  const n = X(v.nd), h = `<rect x="-240" y="8" width="480" height="44" rx="10" fill="#33434f"/><rect x="-234" y="14" width="468" height="32" rx="6" fill="#d9574a"/><rect x="${X(-lim)}" y="14" width="${X(lim) * 2}" height="32" fill="${t.solo ? '#8fd0a3' : '#f2c94c'}"/>${t.solo ? '' : `<rect x="${X(-lim * TB.yellow)}" y="14" width="${X(lim * TB.yellow) * 2}" height="32" fill="#8fd0a3"/>`}<rect x="-1.5" y="14" width="3" height="32" fill="#33434f88"/><path d="M${n} 5V55" stroke="#24303a" stroke-width="11" stroke-linecap="round"/><path d="M${n} 5V55" stroke="#ffd36b" stroke-width="6" stroke-linecap="round"/>`;
  const el = $('#lev'); if (el._h !== h){ el._h = h; el.innerHTML = h; }
}

/* ---- Dolores, on the job: she says each thing once, when it first comes up ----
   'ask' ones come before a question and wait for "Got it"; the rest sit beside the tower while you wait to drop */
const TIPS = [
  ['start', 'ask', () => 1, () => (G.foe ? 'You two are building the same tower. Use up all your floors before they do, and don’t be the one who knocks it over.' : 'You’ve got twelve turns, and it needs a roof on by the end or it doesn’t count.') + ' You answer a question before every floor.'],
  ['pick', 'mine', () => 1, () => 'You got it right, so you choose. The number’s how heavy the floor is. Heavy ones are bigger and pull the building harder.', '#hand'],
  ['drop', 'drop', () => 1, () => 'Click when the floor’s where you want it, and it’ll drop straight down. There’s no rush, it’ll keep swinging.'],
  ['lean', 'drop', () => Math.abs(G.t.lean) > 1, () => `See how the building’s leaning ${G.t.lean < 0 ? 'left' : 'right'}? Land this one ${G.t.lean < 0 ? 'right' : 'left'} of the middle and its weight will pull it back.`, '#lev'],
  ['yellow', 'ask', () => G.foe && G.turn > 1, () => 'Don’t just get rid of your floors any old way. If you push the needle into the yellow, you have to take an extra floor. Same goes for them.', '#lev'],
  ['bad', 'ask', () => G.back.length, () => `When you get one wrong, ${G.foe ? 'they choose your floor' : 'the wind chooses your floor'} and it swings a lot faster.${G.foe ? ' It works the other way round too.' : ''}`],
  ['theirs', 'theirs', () => 1, () => 'They got it wrong, so you get to choose which of their floors they have to drop. Give them a hard one.', '#hand'],
  ['small', 'drop', () => G.t.floors[G.t.floors.length - 1].w < 3, () => 'Careful, that top floor’s a small one. If the middle of yours misses it, it’ll slide right off.'],
  ['wind', 'ask', () => G.t.wind, () => 'Wind’s up. It pushes the building over a little every time a floor goes on, whichever way that flag’s blowing.', '#turn'],
  ['green', 'ask', () => tbUp(G.t) >= 6, () => 'Notice the green getting smaller? The taller the building, the less it can lean before it goes.', '#lev'],
  ['roof', 'mine', () => tbCanRoof(G.t), () => 'You can put the roof on now if you like, instead of a floor. Once it’s on you’re finished, so be sure it’s tall enough.', '#roof'],
  ['lobby', 'ask', () => G.mode === 'sky' && G.turn > 2, () => 'That’s everyone else over there. A red roof means they’re finished, and that’s the height you’ve got to beat.', '#side']];
let tipNow = null, heard = null;
const lookAt = q => { document.querySelectorAll('.look').forEach(e => e.classList.remove('look')); if (q) document.querySelectorAll(q).forEach(e => e.classList.add('look')); };
const done = () => { if (tipNow){ save.seen[tipNow] = 1; tipNow = null; keep(); } };
function tip(){
  const el = $('#tip'); if (heard) return; const g = G, ok = g && g.t && !g.busy && !g.over && ['mine', 'theirs', 'drop'].includes(g.phase) && !$('#over').classList.contains('on');
  if (!ok){ el.classList.remove('on'); lookAt(); if (g && g.busy) done(); return; }
  const at = TIPS.find(x => x[0] === tipNow && x[1] === g.phase) || (done(), 0) || TIPS.find(x => x[1] === g.phase && !save.seen[x[0]] && x[2]()); if (!at){ tipNow = null; el.classList.remove('on'); lookAt(); return; }
  tipNow = at[0]; $('#tipT').textContent = at[3](); el.classList.add('on'); lookAt(at[4]);
}
// says anything that has to be heard before the question, one at a time
async function hear(g){ const x = TIPS.find(x => x[1] === 'ask' && !save.seen[x[0]] && x[2]()); if (!x) return; $('#tipT').textContent = x[3](); $('#tip').classList.add('on'); lookAt(x[4]); await new Promise(r => { heard = r; }); heard = null; save.seen[x[0]] = 1; keep(); $('#tip').classList.remove('on'); lookAt(); }
$('#tipX').onclick = () => { if (heard) return heard(); done(); tip(); };

/* ---- drawing ---- */
const gy = () => H - 118, cxOf = () => W * .58, MINI = () => clamp((gy() - 170) / (48 * SH), .14, .4), tallPx = t => t.floors.reduce((n, f) => n + HT(f), 0);
// where every floor of a tower is, bent by its lean. cam: how far the picture has scrolled up
function place(t, v, x0, k, cam){
  const T = (v.ld * 1.1 + v.tilt * 4) * NP * k, all = Math.max(260, tallPx(t)) * k, out = [], X = y => T * Math.pow(y / all, 1.5); let y = 0;
  t.floors.forEach((f, i) => { const h = HT(f) * k, a = Math.atan2(X(y + h) - X(y), h); out.push({x: x0 + X(y + h / 2) + (f.o || 0) * NP * k, y: gy() + cam - y - h / 2, a, f, i}); y += h; });
  v.top = {x: x0 + X(y), y: gy() + cam - y, a: out[out.length - 1].a}; return out;
}
function block(p, f, k){
  const w = PX(f), h = HT(f); cx.save(); cx.translate(p.x, p.y); cx.rotate(p.a); cx.scale(k, k);
  cx.fillStyle = COL[f.kind]; cx.fillRect(-w / 2, -h / 2, w, h); cx.fillStyle = '#ffffff30'; cx.fillRect(-w / 2, -h / 2, w, 4); cx.fillStyle = f.by == null || !G.foe ? '#0000002b' : f.by ? '#7a1f17' : '#17506b'; cx.fillRect(-w / 2 - 3, h / 2 - 5, w + 6, 5);
  cx.fillStyle = G && G.zone > 1.6 ? '#ffe08a' : '#fff6d8'; for (let r = 0; r < f.w; r++) for (const d of [-1, 1]) cx.fillRect(d * (w / 2 - 13) - 5, -h / 2 + 9 + r * SH, 10, 15);
  if (k > .5){ cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillStyle = '#000'; if (f.w > 1){ cx.font = [0, 0, 20, 30, 38, 46][f.w] + 'px serif'; cx.fillText(f.ic, 0, -11); } cx.font = '700 14px "Barlow Condensed", sans-serif'; cx.fillStyle = '#fff'; cx.fillText(f.n, 0, f.w > 1 ? h / 2 - 15 : -2, w - 46); }
  cx.restore();
}
function roofAt(p, k, al = 1){ cx.save(); cx.globalAlpha = al; cx.translate(p.x, p.y); cx.rotate(p.a); cx.scale(k, k); cx.fillStyle = '#a93227'; cx.beginPath(); cx.moveTo(-70 - 12, 0); cx.lineTo(-30, -42); cx.lineTo(30, -42); cx.lineTo(70 + 12, 0); cx.fill(); cx.strokeStyle = '#33434f'; cx.lineWidth = 3; cx.beginPath(); cx.moveTo(0, -42); cx.lineTo(0, -78); cx.stroke(); cx.fillStyle = '#ffd36b'; cx.beginPath(); cx.moveTo(0, -78); cx.lineTo(30, -69); cx.lineTo(0, -60); cx.fill(); cx.restore(); }
// breaks a tower into its floors, each flying off from where it was
function collapse(t, v, x0, k, cam){
  if (k > .5) fx.fall(); const P = place(t, v, x0, k, cam), d = Math.sign(v.tilt || t.lean) || 1, n = P.length;
  v.bits = P.map((p, i) => ({...p, vx: d * (30 + 330 * i / n) * (.7 + rnd() * .6) * k, vy: -40 * rnd(), vr: d * (.3 + 2 * rnd()), flat: (rnd() - .5) * .3, rest: (i % 3) * 26 * k * rnd()})); v.shake = CALM ? 0 : k > .5 ? 2 : 0; v.tilt = 0;
}
function tower(t, v, x0, k, dt, cam){
  v.ld += (t.lean - v.ld) * Math.min(1, dt * 5); v.shake = Math.max(0, v.shake - dt * 2); const sh = CALM ? 0 : Math.sin(G.time * 55) * 4 * v.shake;
  if (v.bits){ for (const b of v.bits){ b.vy += 1300 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.vr * dt; const fl = gy() + cam - HT(b.f) / 2 * k - b.rest; if (b.y > fl){ b.y = fl; b.vy *= -.22; b.vx *= .72; b.vr *= .5; if (Math.abs(b.vy) < 40){ b.vy = 0; b.vx *= .8; b.vr = 0; } b.a += (Math.round(b.a / Math.PI) * Math.PI + b.flat - b.a) * Math.min(1, dt * 9); } block(b, b.f, k); } return; }
  const P = place(t, v, x0 + sh, k, cam), L = P[P.length - 1]; P.forEach(p => { if (p.y < H + 80) block(p, p.f, k); }); if (v.roof) roofAt({x: v.top.x + (v.roof.o || L.f.o) * NP * k, y: v.top.y, a: v.top.a}, k);
  v.puff = v.puff.filter(u => (u.k += dt * 2) < 1); for (const u of v.puff){ cx.fillStyle = `rgba(240,232,215,${.7 * (1 - u.k)})`; for (const d of [-1, 1]){ cx.beginPath(); cx.arc(L.x + d * (PX(L.f) / 2 + 30 * u.k) * k, L.y + HT(L.f) / 2 * k, (8 + 20 * u.k) * k, 0, 7); cx.fill(); } }
  const b = v.loosebit; if (b){ b.vy += 1300 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.vr * dt; if (b.y > H + 100) v.loosebit = null; else if (b.f) block(b, b.f, 1); else roofAt(b, 1); }
}
const SKY = [['#8fc9e8', '#e6f2ea'], ['#5fa3d6', '#ffd9a8'], ['#3f78bd', '#cfe3f3'], ['#101a3d', '#5a6fb0']];
const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(lerp(parseInt(a.substr(i, 2), 16), parseInt(b.substr(i, 2), 16), t)).toString(16).padStart(2, '0')).join('');
const stars = Array.from({length: 90}, () => [rnd(), rnd() * .8, rnd()]), flakes = Array.from({length: 140}, () => [rnd(), rnd(), .5 + rnd()]);

function scene(dt){
  const n = G && G.t ? tbTall(G.t) : 0, z = clamp((n - 14) / 14, 0, 3); if (G) G.zone = lerp(G.zone || 0, z, Math.min(1, dt)); const Z = G ? G.zone : 0, a = Math.floor(Math.min(2.999, Z)), u = Z - a, wind = G && G.t ? G.t.wind : 0;
  if (G){ const want = G.v.bits ? 0 : Math.max(0, tallPx(G.t) - (gy() - 330)); G.cam += (want - G.cam) * Math.min(1, dt * (G.v.bits ? 5 : 2.5)); }
  const g = cx.createLinearGradient(0, 0, 0, gy()); g.addColorStop(0, mix(SKY[a][0], SKY[a + 1][0], u)); g.addColorStop(1, mix(SKY[a][1], SKY[a + 1][1], u)); cx.fillStyle = g; cx.fillRect(0, 0, W, H);
  if (Z > 1.8) for (const [x, y, r] of stars){ cx.fillStyle = `rgba(255,255,255,${(Z - 1.8) * r})`; cx.fillRect(x * W, y * gy(), 1 + r * 2, 1 + r * 2); }
  cloud = (cloud || 0) + dt * (8 + wind * 60 * (wind ? 1 : 0)); for (let i = 0; i < 6; i++){ const x = ((i * 317 + cloud * (1 + i * .12)) % (W + 400) + W + 400) % (W + 400) - 200, y = 110 + (i * 97) % Math.max(120, gy() * .5); cx.fillStyle = '#ffffff8c'; for (const [dx, r] of [[-44, 22], [0, 34], [42, 25]]){ cx.beginPath(); cx.arc(x + dx, y, r, 0, 7); cx.fill(); } }
  if (!G || G.mode !== 'sky') save.city.forEach((c, i) => { const x = 40 + i * (W - 80) / 14, CH = 9; if (c.r){ cx.fillStyle = '#6d6f6b88'; cx.beginPath(); cx.moveTo(x - 24, gy()); cx.lineTo(x - 8, gy() - 13); cx.lineTo(x + 10, gy() - 9); cx.lineTo(x + 26, gy()); cx.fill(); } else { cx.globalAlpha = .5; c.c.forEach((f, j) => { cx.fillStyle = COL[f]; cx.fillRect(x - 20, gy() - (j + 1) * CH, 40, CH - .5); }); cx.fillStyle = '#a93227'; cx.beginPath(); cx.moveTo(x - 23, gy() - c.c.length * CH); cx.lineTo(x, gy() - c.c.length * CH - 13); cx.lineTo(x + 23, gy() - c.c.length * CH); cx.fill(); cx.globalAlpha = 1; } });
  cx.fillStyle = '#87927f'; cx.fillRect(0, gy(), W, H - gy()); cx.fillStyle = '#b9b4a4'; cx.fillRect(0, gy(), W, 9);
  if (G && G.t){ cx.fillStyle = '#6e7378'; cx.fillRect(cxOf() - 100, gy() - 5 + G.cam, 200, 14); }
}
let cloud = 0;
// the crane hangs over the middle of the tower, and the floor swings side to side under it
function crane(){
  const v = G.v, d = v.drop, t = G.t, cp = v.top; if (v.bits || v.roof || !cp) return; const hov = !v.hook && G.hov >= 0 ? t.hands[t.who][G.hov] : null, f = v.hook || hov, roof = v.asRoof && !!v.hook, h = roof ? 42 : f ? HT(f) : 40;
  if (v.sw) v.ph += v.sw.w * G.dt; G.jy = lerp(G.jy || 80, Math.max(70, cp.y - 330), Math.min(1, G.dt * 4)); G.jx = lerp(G.jx || cp.x, cp.x, Math.min(1, G.dt * 6)); const mx = cxOf() - 270, jy = G.jy, o = d ? d.o : v.sw ? tbAt(v.sw, v.ph) : 0, x = cp.x + o * NP, by = cp.y - 40, hy = by - h - 14;
  cx.strokeStyle = '#d99a26'; cx.lineWidth = 9; cx.beginPath(); cx.moveTo(mx, H); cx.lineTo(mx, jy - 12); cx.stroke(); cx.lineWidth = 7; cx.beginPath(); cx.moveTo(mx - 30, jy); cx.lineTo(mx + 430, jy); cx.stroke(); cx.fillStyle = '#5d666c'; cx.fillRect(mx - 40, jy - 4, 26, 26); cx.fillRect(cp.x - 13, jy - 5, 26, 12);
  cx.strokeStyle = '#a56f12'; cx.lineWidth = 1.5; cx.beginPath(); for (let y = jy; y < H; y += 18){ cx.moveTo(mx - 4, y); cx.lineTo(mx + 4, y + 9); cx.lineTo(mx - 4, y + 18); } cx.stroke(); cx.strokeStyle = '#33434f'; cx.lineWidth = 2;
  if (!f || d){ const q = d ? x : cp.x; cx.beginPath(); cx.moveTo(cp.x, jy); cx.lineTo(q, jy + 60); cx.stroke(); cx.lineWidth = 4; cx.beginPath(); cx.arc(q - 4, jy + 65, 5, -1, 2.6); cx.stroke(); if (!f) return; }
  const w = roof ? 90 : PX(f), a = d ? 0 : -o * .012, y = d ? by + 40 * (1 - d.y) : by; if (!d){ cx.beginPath(); cx.moveTo(cp.x, jy); cx.lineTo(x, hy); cx.moveTo(x - w * .4, by - (roof ? 20 : h)); cx.lineTo(x, hy); cx.lineTo(x + w * .4, by - (roof ? 20 : h)); cx.stroke(); }
  if (roof) roofAt({x, y, a}, 1); else block({x, y: y - h / 2, a}, {...f, by: t.who}, 1);
  if (G.foe && v.hook){ const s = t.who ? G.foe.n : 'You'; cx.font = '700 17px Barlow, sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; const q = cx.measureText(s).width + 22; cx.fillStyle = t.who ? '#7a1f17' : '#17506b'; cx.beginPath(); cx.roundRect(cp.x - q / 2, jy + 12, q, 28, 6); cx.fill(); cx.fillStyle = '#fff'; cx.fillText(s, cp.x, jy + 27); }
}
function frame(now){
  const dt = Math.min(.04, (now - (last || now)) / 1000); last = now; const R = devicePixelRatio || 1; if (cv.width !== Math.round(innerWidth * R) || cv.height !== Math.round(innerHeight * R)){ cv.width = Math.round(innerWidth * R); cv.height = Math.round(innerHeight * R); } W = innerWidth; H = innerHeight; cx.setTransform(R, 0, 0, R, 0, 0); scene(dt);
  if (G && G.t){
    G.time = (G.time || 0) + dt; G.dt = dt; const t = G.t;
    if (G.lobby){ const k = MINI(); G.lobby.forEach((x, i) => { x.x = W * [.05, .15, .25, .35, .76, .85, .94][i]; tower(x.g, x.v, x.x, k, dt, 0); cx.font = '700 15px Barlow, sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillStyle = '#24303a'; cx.fillText(x.n.length > 11 ? x.n.slice(0, 10) + '…' : x.n, x.x, gy() + 24, W * .085); }); }
    tower(t, G.v, cxOf(), 1, dt, G.cam); crane(); level();
    if (G.note && G.v.top){ const N = G.note; N.at += dt; if (N.at > 1.8) G.note = null; else { cx.globalAlpha = Math.min(1, (1.8 - N.at) * 2); cx.font = '800 30px "Barlow Condensed", sans-serif'; cx.textAlign = 'center'; cx.lineWidth = 6; cx.strokeStyle = '#24303a'; const nx = cxOf(), ny = G.v.top.y + 80 - N.at * 24; cx.strokeText(N.s, nx, ny); cx.fillStyle = '#ffe08a'; cx.fillText(N.s, nx, ny); cx.globalAlpha = 1; } }
  }
  requestAnimationFrame(frame);
}
let last = 0;
function tween(ms, fn){ return new Promise(r => { const t0 = performance.now(), g = G; (function go(){ if (G !== g) return r(); const k = Math.min(1, (performance.now() - t0) / ms); fn(k); k < 1 ? requestAnimationFrame(go) : r(); })(); }); }
window.TWT = {get G(){ return G; }};
requestAnimationFrame(frame); menu();
}
