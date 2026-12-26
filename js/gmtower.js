/* ---------- Tower: the rough version ----------
   Plain blocks, to find out whether the game is any good before there's art. Not in the app yet: it runs from
   tools/tower-test. The rules are in js/gmtowrules.js. Three modes, one way to build:
   answer, pick a floor (or have it picked for you), then let go of it as it swings.
   Battle (two builders, one tower), Climb (alone) and Skyline (a lobby of eight, everyone on their own tower). */
{
const $ = s => document.querySelector(s), cv = $('#cv'), cx = cv.getContext('2d');
const FW = 160, SH = 23, ST = 25, CALM = matchMedia('(prefers-reduced-motion:reduce)').matches;
const COL = {Homes: '#e79a5b', Food: '#d9584a', Work: '#6d8fb3', Nature: '#5f9f62', Fun: '#d670a0', Odd: '#8368b3'};
const rnd = Math.random, lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wait = ms => new Promise(r => setTimeout(r, ms));
const store = {get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch(e){ return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){} }};
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const NAMES = ["sarah_bernier", "sher13", "corduroy_canvas", "bauble.jamison", "process.ptsd", "window.pastel", "SpudTiny", "graphic_raccoon", "akuvalis", "maidatorp02", "meredith.h4", "Cyclonez7", "KingTorris793", "larry.eigenvalue", "lil_turkey", "idellahirthe", "xX_Alexanne_Xx", "Chukwub413", "itsclotilde", "supplyruinedme02", "xX_Mavshade_Xx", "krebs_d2205", "freudian_m07", "Daxrin02TTV", "friesicebreaker", "raspberry.lox", "XxTroyxX", "jack_b07", "nachocod11", "CyranTTV", "filmenjoyer06", "dotinghustle", "Ozzyfeta", "shany.marquardt", "tempuraknuckle39", "skimmed_it_all", "parfaitquail", "lunar_cinema", "modernruinedme", "Ploofendive", "Eldzar3k_TTV", "faint_velocity", "grizzledelver", "3amsnack"];   // a few of the app's players, for the test page
let W = 0, H = 0, G = null, save = Object.assign({city: [], acc: [], seen: {}, climb: 0, wins: 0, sky: 0}, store.get('tw.v3', {}));
const keep = () => store.set('tw.v3', save), floorsN = n => `${n} floor${n === 1 ? '' : 's'}`, storyN = n => `${n} ${n === 1 ? 'story' : 'stories'}`;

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
const look = () => ({lean: 0, tilt: 0, shake: 0, bits: null, drop: null, puff: [], roof: 0});
const myAcc = () => save.acc.length > 5 ? save.acc.reduce((a, b) => a + b, 0) / save.acc.length : .72;
const near = d => clamp(myAcc() - .02 + (rnd() - .5) * d, .5, .92);
function start(mode){
  const nm = NAMES.slice().sort(() => rnd() - .5);
  G = {mode, t: null, v: look(), deck: [], hov: -1, phase: '', busy: true, sc: 1.05, zone: 0, missed: [], back: [], turn: 0, asked: 0, right: 0, over: false, note: null, pick: null, score: [0, 0], round: 0, first: rnd() < .5 ? 0 : 1, top: 0};
  if (mode === 'battle') G.foe = {n: nm[0], acc: near(.16), hand: .06 + rnd() * .07, fuzz: .05 + rnd() * .35};
  if (mode === 'sky') G.lobby = nm.slice(0, TB.lobby - 1).map(n => ({n, g: tbNew(rnd, {}, true), acc: near(.3), hand: .06 + rnd() * .09, greed: .7 + rnd() * 1.6, v: look()}));
  document.body.dataset.mode = mode; raise();
}
function raise(){
  const g = G, solo = g.mode !== 'battle', b = solo ? {} : TB_BLOCKS[g.round]; g.t = tbNew(rnd, b, solo, solo ? 0 : (g.first + g.round) % 2); g.v = look(); g.hov = -1; g.phase = ''; g.busy = true; hud();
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

/* ---- turns: a question, then whoever has earned it picks the floor ---- */
async function myTurn(g){
  g.busy = true; g.phase = 'ask'; g.turn++; hud(); await wait(g.turn > 1 ? 250 : 0); if (G !== g) return; await hear(g, 'ask'); if (G !== g) return;
  const old = g.back.length && g.back[0].at <= g.turn ? g.back.shift() : null, q = old ? old.q : nextQ(), ok = await ask(q, old ? 'You missed this one before' : ''); if (G !== g) return; let i;
  if (ok){ g.busy = false; g.phase = 'mine'; hud(); i = await new Promise(r => { g.pick = r; }); if (G !== g) return; g.pick = null; g.busy = true; g.phase = ''; if (i === 'roof') return roof(g); }
  else { g.back.push({q, at: g.turn + TB.back}); g.phase = ''; i = g.foe ? tbThink(g.t, 1, g.foe.acc, .09, g.foe.fuzz, rnd) : tbWindPick(g.t); say(g.foe ? 'They pick for you' : 'The wind picks for you', 1700); await wait(700); if (G !== g) return; g.hov = i; hud(); await wait(1000); if (G !== g) return; }
  await put(g, i, ok); if (G === g) after(g);
}
async function foeTurn(g){
  const t = g.t, F = g.foe; g.busy = true; g.phase = ''; hud(); await wait(1100); if (G !== g) return; const ok = rnd() < F.acc; let i;
  if (ok){ say('They got it right', 1300); await wait(650); if (G !== g) return; i = tbThink(t, 1, myAcc(), F.hand, F.fuzz, rnd); g.v.foe = t.hands[1][i]; await wait(700); }
  else { fx.crack(); g.busy = false; g.phase = 'theirs'; hud(); say('They got it wrong!', 1700); i = await new Promise(r => { g.pick = r; }); if (G !== g) return; g.pick = null; g.busy = true; g.phase = ''; }
  if (G !== g) return; await put(g, i, ok); g.v.foe = null; if (G === g) after(g);
}
/* It swings until someone lets go: you, by clicking (whenever you like), or the rival, as near to where they were aiming as
   their hand allows. Then it comes down and the tower takes the weight */
const sway = w => { const S = TB.swing, x = ((performance.now() - w.t0) / 1000 * w.sp + w.at) % (4 * S); return x < 2 * S ? x - S : 3 * S - x; };
async function put(g, i, mine){
  const t = g.t, me = t.who, f = t.hands[me][i], tight = tbLooks(t, f, mine) === 1; g.hov = -1; g.v.foe = null; const w = g.v.sway = {f, mine, t0: performance.now(), sp: tbSpeed(t, mine), at: rnd() * 4 * TB.swing}; let sw;
  if (me){ hud(); const to = tbLetGo(tbAim(t, i, mine, myAcc(), g.foe.hand).aim, tbMiss(t, mine, g.foe.hand, rnd)); await wait(900 + rnd() * 700); for (let k = 0; k < 400 && G === g && Math.abs(sway(w) - to) > .3; k++) await wait(8); sw = to; }
  else { g.busy = false; g.phase = 'swing'; hud(); sw = Math.round(await new Promise(r => { g.drop = () => { if (performance.now() - w.t0 > 220){ g.drop = null; r(sway(w)); } }; })); g.busy = true; g.phase = ''; }
  if (G !== g) return; g.v.sway = null; g.v.drop = {f, y: 1, sw}; hud(); await tween(420, k => { g.v.drop.y = 1 - k * k; }); if (G !== g) return;
  const r = tbPlace(t, i, mine, rnd, sw); g.v.drop = null; fx.thud(Math.min(3, f.w)); g.v.shake = .2 * f.w; g.v.puff.push({k: 0}); hud();
  if (r.pow) g.note = {s: {skip: me ? 'You miss a turn' : 'They miss a turn', shake: me ? 'Your next one swings fast' : 'Their next one swings fast', send: r.extra && (me ? `They sent you: ${r.extra.n}` : `Sent them: ${r.extra.n}`), settle: 'Steadied'}[r.pow], at: 0}; else if (tight && !r.fell) g.note = {s: 'Saved it!', at: 0};
  await wait(r.pow ? 1100 : 650); if (G === g && r.fell) await topple(g);
}
async function topple(g){
  const d = Math.sign(g.t.lean) || 1; fx.crack(); say(['Whoa…', 'Hold on…', 'Oh no…'][Math.floor(rnd() * 3)], 900); await tween(1100, k => { g.v.tilt = d * (.1 * k + .02 * Math.sin(k * 22)); }); if (G !== g) return; await tween(420, k => { g.v.tilt = d * (.1 + .2 * k * k); }); if (G !== g) return;
  collapse(g.t, g.v, cxOf(), g.sc); await wait(1900);
}
function after(g){
  if (g.mode === 'sky') return lobbyGo(g);
  if (g.t.over) return ended(g);
  if (g.mode === 'climb') return myTurn(g);
  const sk = tbNext(g.t); hud(); if (sk){ say(g.t.who ? 'You miss a turn' : 'They miss a turn', 1300); setTimeout(() => { if (G === g) g.t.who ? foeTurn(g) : myTurn(g); }, 1000); return; } g.t.who ? foeTurn(g) : myTurn(g);
}
async function roof(g){
  g.hov = -1; hud(); g.v.drop = {roof: 1, y: 1}; await tween(800, k => { g.v.drop.y = 1 - k; }); if (G !== g) return; tbRoof(g.t);
  g.v.drop = null; g.v.roof = 1; fx.thud(3); g.v.shake = .5; say('The roof is on!', 1600); hud(); await wait(1300); if (G === g) after(g);
}

/* ---- Skyline: everyone else takes their turn at once ---- */
const best = g => { let b = null; for (const x of all(g)) if (x.g.over && x.g.over.roof && (!b || x.g.h > b.g.h || (x.g.h === b.g.h && x.at < b.at))) b = x; return b; };
const all = g => [g.me = Object.assign(g.me || {n: 'You', me: 1}, {g: g.t}), ...g.lobby];
async function lobbyGo(g){
  g.busy = true; g.phase = ''; if (g.t.over && !g.me.at) g.me.at = g.turnN || 1; g.turnN = (g.turnN || 1) + 1; const b = best(g), top = b ? b.g.h : 0, news = [];
  for (const x of g.lobby){ if (x.g.over) continue; tbLobbyTurn(x, top, rnd); const o = x.g.over; if (o){ x.at = g.turnN; if (o.fell){ collapse(x.g, x.v, x.x || 0, MINI()); news.push(`${x.n} came down`); } else if (o.roof){ x.v.roof = 1; news.push(`${x.n} finished at ${x.g.h}`); } else news.push(`${x.n} ran out of time`); } }
  hud(); if (news.length) say(news.length > 1 ? `${news.length} more are done` : news[0], 1500);
  if (!g.t.over){ await wait(news.length ? 900 : 200); if (G === g) myTurn(g); return; }
  const more = g.lobby.some(x => !x.g.over); await wait(more ? 700 : 1400); if (G !== g) return; if (more) return lobbyGo(g); ended(g);
}

/* ---- the end of a tower ---- */
const go = (a, s, alt) => `<button class="go${alt ? ' alt' : ''}" data-a="${a}">${s}</button>`;
const missedL = g => g.missed.length ? `<ul>${g.missed.map(q => `<li>${esc(q.q)} <b>${esc(q.ch[0])}</b></li>`).join('')}</ul>` : '';
const built = (g, ok) => { save.city = [...save.city, ok ? {c: g.t.floors.flatMap(f => Array(f.w).fill(f.kind))} : {r: 1}].slice(-14); keep(); };
function ended(g){
  g.over = true; hud(); const t = g.t, n = t.h, nums = `<div class="nums"><div><b>${n}</b>${n === 1 ? 'story' : 'stories'}</div><div><b>${g.right} of ${g.asked}</b>answered right</div></div>`;
  if (g.mode === 'battle'){
    const w = t.over.win; g.score[w]++; const F = esc(g.foe.n), h = w ? (t.over.fell ? 'You brought it down' : `${F} got all their floors up first`) : (t.over.fell ? `${F} brought it down!` : 'All your floors are up!');
    if (g.score[w] < TB.wins){ g.round++; g.over = false; return card(`<h1>${h}</h1><div class="vs"><div class="${w ? '' : 'up'}"><b>${g.score[0]}</b>You</div><div class="${w ? 'up' : ''}"><b>${g.score[1]}</b>${F}</div></div><p>First to ${TB.wins} takes the match.</p>${go('go', `On to ${TB_BLOCKS[g.round].n}`)}`, raise); }
    if (!w){ save.wins++; built(g, 1); } return card(`<h1>${w ? `${F} takes the match` : 'You win the match!'}</h1><p>${h}${h.endsWith('!') ? '' : '.'}</p><div class="vs"><div class="${w ? '' : 'up'}"><b>${g.score[0]}</b>You</div><div class="${w ? 'up' : ''}"><b>${g.score[1]}</b>${F}</div></div><p>You got ${g.right} of ${g.asked} right.</p>${missedL(g)}${go('battle', 'Rematch')}${go('menu', 'Pick another mode', 1)}`);
  }
  const ok = !!t.over.roof; built(g, ok);
  if (g.mode === 'climb'){ const rec = ok && n > save.climb; if (rec) save.climb = n; keep(); return card(`<h1>${ok ? 'The roof is on' : t.over.late ? 'Out of time' : 'It all came down'}</h1>${nums}<p>${rec ? 'That’s your tallest one yet.' : ok ? `Your tallest is ${save.climb}.` : `No roof, so it doesn’t count.${save.climb ? ` Your tallest is still ${save.climb}.` : ''}`}</p>${missedL(g)}${go('climb', 'Build another')}${go('menu', 'Pick another mode', 1)}`); }
  const b = best(g); if (b && b.me){ save.sky++; keep(); }
  card(`<h1>${!b ? 'Nobody got a roof on' : b.me ? 'Tallest on the skyline!' : `${esc(b.n)} wins`}</h1><p>${!b ? 'Eight towers and not one of them finished.' : b.me ? `Your ${n} stories beat everyone.` : `They finished at ${b.g.h} stories. ${ok ? `Yours stopped at ${n}.` : t.over.late ? 'You never got your roof on.' : `Yours came down at ${n}.`}`}</p>${board(g)}<p>You got ${g.right} of ${g.asked} right.</p>${missedL(g)}${go('sky', 'Play again')}${go('menu', 'Pick another mode', 1)}`);
}
let onGo = null;
function card(h, f){ $('#card').innerHTML = h; onGo = f || null; $('#over').classList.add('on'); $('#over').scrollTop = 0; tip(); const b = $('#card .go'); if (b) b.focus({preventScroll: true}); }
$('#card').onclick = e => { const a = e.target.closest('[data-a]'); if (!a) return; const k = a.dataset.a; if (k === 'menu') return menu(); $('#over').classList.remove('on'); const f = onGo; onGo = null; if (k === 'tips'){ save.seen = {}; keep(); } if (['battle', 'climb', 'sky'].includes(k)) start(k); else if (k === 'go' && f) f(); tip(); cv.focus({preventScroll: true}); };
function menu(){
  const bl = (c, n, st, x = 0) => `<span class="mb" style="--x:${x}">${c.slice(0, n).map((k, i) => `<i style="background:${COL[k]};margin-left:${(i % 2 ? 7 : -3)}px"></i>`).join('')}${st ? '<u></u>' : ''}</span>`, K = ['Work', 'Food', 'Fun', 'Homes', 'Nature', 'Odd', 'Food', 'Work'];
  card(`<div class="who"><div class="face">👷‍♀️</div><div><h1>Tower</h1>“What are we building today?”</div></div><div class="modes">
    <button data-a="battle"><span class="pic">${bl(K, 5)}</span><b>Battle</b>Two builders, one tower. Whoever knocks it over loses.<em>${save.wins ? `${save.wins} won` : 'First to 3 towers'}</em></button>
    <button data-a="sky"><span class="pic">${bl(K, 3, 1)}${bl(K.slice(2), 6, 1)}${bl(K.slice(1), 4, 1)}</span><b>Skyline</b>Eight builders, a tower each, twelve turns. The tallest one with a roof on wins.<em>${save.sky ? `${save.sky} won` : 'No roof, you’re out'}</em></button>
    <button data-a="climb"><span class="pic">${bl(K, 7, 1)}</span><b>Climb</b>Just you and twelve turns. Go as high as you dare, then get the roof on.<em>${save.climb ? `Tallest: ${save.climb}` : 'Nothing built yet'}</em></button></div>`);
}
$('#bMenu').onclick = menu2; function menu2(){ card(`<h1>Leave this one?</h1><p>The tower you’re on won’t be saved.</p>${go('x', 'Keep building')}${go('menu', 'Leave', 1)}${go('tips', 'Explain it to me again', 1)}`, onGo); }
const sndB = () => { $('#bSnd').textContent = snd ? 'Sound on' : 'Sound off'; }; $('#bSnd').onclick = () => { snd = !snd; store.set('tw.snd', snd); sndB(); }; sndB();

/* ---- the panels ---- */
function board(g){
  const dead = x => x.g.over && !x.g.over.roof ? 1 : 0, L = all(g).slice().sort((a, b) => dead(a) - dead(b) || b.g.h - a.g.h || (a.at || 99) - (b.at || 99));
  return `<ol class="brd">${L.map(x => { const o = x.g.over; return `<li class="${x.me ? 'me' : ''}${dead(x) ? ' out' : ''}"><i class="${o ? (o.roof ? 'rf' : 'dn') : ''}"></i><span>${esc(x.n)}</span><b>${o && o.fell ? 'fell' : o && o.late ? 'no roof' : x.g.h}</b></li>`; }).join('')}</ol>`;
}
const arrow = d => `<svg class="ar" viewBox="0 0 20 20" aria-label="${d < 0 ? 'left' : 'right'}"><path d="${d < 0 ? 'M13 2L4 10L13 18Z' : 'M7 2L16 10L7 18Z'}" fill="currentColor"/></svg>`, num = f => f.d < 0 ? arrow(-1) + f.w : f.w + arrow(1);
// what each floor would do right now, or after the one being pointed at has gone up
function ahead(){
  const g = G, t = g.t, who = t.who, i = g.hov, f = i >= 0 && t.hands[who][i], mine = g.phase !== 'theirs';
  const l = f ? tbLand(t, f, mine) : t.lean, h = t.h + (f ? f.w : 0), mark = (e, v) => { e.classList.toggle('bad', v === 2); e.classList.toggle('tight', v === 1); };
  document.querySelectorAll('#bar .tk').forEach((e, k) => { const x = t.hands[+e.dataset.w][k]; e.classList.toggle('sel', k === i || !!x && !!g.v.sway && x === g.v.sway.f); mark(e, x && !t.over && +e.dataset.w === who ? tbLooks(t, x, mine) : 0); });
  document.querySelectorAll('#side .chip').forEach((e, k) => { const x = t.hands[+e.dataset.w][k]; mark(e, x ? tbLooks(t, x, true, l, h) : 0); });
}
function hud(){
  const g = G, t = g.t; if (!t) return; const solo = t.solo, w = g.phase === 'theirs' ? 1 : 0, on = !g.busy && (g.phase === 'mine' || g.phase === 'theirs'), h = t.hands[w]; document.body.dataset.pick = on ? (w ? 'theirs' : 'mine') : '';
  $('#bar').innerHTML = h.map((f, i) => `<button class="tk${g.hov === i && !w ? ' sel' : ''}${f.pow ? ' pw' : ''}" data-t="${i}" data-w="${w}" style="--k:${COL[f.kind]}"${on ? '' : ' disabled'}><strong>${num(f)}</strong><em>${f.ic}</em><b>${f.n}</b>${f.pow && !w ? `<small>${f.say}</small>` : ''}</button>`).join('') + (solo ? `<button id="roof"${on && tbCanRoof(t) ? '' : ' disabled'}>Put the roof on${t.floors.length < TB.roof ? `<small>from ${TB.roof} floors</small>` : ''}</button>` : '');
  const s = $('#side'), o = 1 - w; if (g.mode === 'battle') s.innerHTML = `<h2>${o ? esc(g.foe.n) : 'Your floors'}</h2><div class="chips">${t.hands[o].map(f => `<span class="chip${f.pow ? ' pw' : ''}" data-w="${o}" title="${f.n}">${num(f)}</span>`).join('')}</div><div class="vs sm"><div><b>${g.score[0]}</b>You</div><div><b>${g.score[1]}</b>Them</div></div>`;
  else if (g.mode === 'sky') s.innerHTML = board(g); else s.innerHTML = `<div class="nums"><div><b>${save.climb}</b>your tallest so far</div></div>`; s.style.display = g.mode === 'climb' && !save.climb ? 'none' : '';
  const wd = t.wind; $('#turn').innerHTML = (g.over || t.over ? '' : solo ? `<span>${g.phase === 'swing' ? 'Click to let go' : storyN(t.h)}</span><span class="tn">turn ${Math.min(TB.turns, t.turn + 1)} of ${TB.turns}</span>` : w ? 'Pick one of their floors' : g.phase === 'mine' ? 'Pick a floor' : g.phase === 'swing' ? 'Click to let go' : t.who ? `${esc(g.foe.n)}’s turn` : 'Your turn') + (wd ? `<span class="wind"><svg viewBox="0 0 44 44"><g transform="${wd < 0 ? 'translate(44 0) scale(-1 1)' : ''}"><path d="M8 40V5" stroke="#33434f" stroke-width="4" stroke-linecap="round"/><path d="M10 7Q20 2 27 7T42 8L38 15L42 22Q34 25 27 21T10 22Z" fill="#cf3f32"/></g></svg>wind ${Math.abs(wd)}</span>` : ''); $('#turn').style.display = $('#turn').textContent ? '' : 'none';
  ahead();
  tip();
}
$('#bar').onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled || !G.pick) return; if (b.id === 'roof') return G.pick('roof'); G.pick(+b.dataset.t); };
const point = i => { if (!G || !G.t || G.busy || !['mine', 'theirs'].includes(G.phase) || G.hov === i) return; G.hov = i; ahead(); };
$('#bar').onpointerover = e => { const b = e.target.closest('.tk'); point(b && !b.disabled ? +b.dataset.t : -1); }; $('#bar').onpointerleave = () => point(-1);
$('#bar').addEventListener('focusin', e => { const b = e.target.closest('.tk'); if (b) point(+b.dataset.t); });
document.addEventListener('pointerdown', e => { if (G && G.drop && !e.target.closest('#tip, #rnd, #over')) G.drop(); });
document.addEventListener('keydown', e => { if (G && G.drop && (e.key === ' ' || e.key === 'Enter') && !e.repeat && !e.target.closest('#tip, #rnd, #over')){ e.preventDefault(); G.drop(); } });
// the floor on the hook, whether its builder picked it, and how far it has swung
const hook = () => { const g = G, t = g.t, v = g.v; return v.drop ? v.drop.f : v.sway ? v.sway.f : v.foe || (g.hov >= 0 ? t.hands[t.who][g.hov] : null); }, own = () => G.v.sway ? G.v.sway.mine : G.phase === 'mine' || !!G.v.foe, swung = () => G.v.sway ? sway(G.v.sway) : G.v.drop ? G.v.drop.sw || 0 : 0;

/* ---- the level: one notch for every story. Green holds, red falls. The arrow is where the needle would go,
   and it swings with the floor on the hook ---- */
const CELL = 14, NMAX = 16;
function level(){
  const g = G, t = g.t, X = v => clamp(v, -NMAX, NMAX) * CELL, f = !g.v.drop && !t.over ? hook() : null, lim = tbHolds(t, t.h + (f ? f.w : 0));
  let h = '<rect x="-236" y="38" width="472" height="38" rx="9" fill="#33434f"/>';
  for (let v = -NMAX; v <= NMAX; v++) h += `<rect x="${v * CELL - CELL / 2 + .8}" y="44" width="${CELL - 1.6}" height="26" rx="2.5" fill="${Math.abs(v) <= lim ? (v ? '#8fd0a3' : '#e9f7ec') : '#d9574a'}"/>`;
  if (f){ const S = TB.swing, to = tbLand(t, f, own(), null, swung()), x = X(to), c = Math.abs(G.v.sway ? Math.round(to) : to) > lim ? '#cf3f32' : '#2d8a58', a = X(tbLand(t, f, own(), null, -S)), b = X(tbLand(t, f, own(), null, S)); h += `<path d="M${a} 28V38M${b} 28V38M${a} 33H${b}" stroke="#fffdf6" stroke-width="4" stroke-linecap="round" fill="none"/>`; h += `<path d="M${x - 6} 33H${x + 6}L${x} 43Z" fill="${c}"/><circle cx="${x}" cy="18" r="16" fill="${c}" stroke="#fffdf6" stroke-width="2.5"/><path transform="translate(${x} 18)" d="M0 -7V6M-6 0L0 7L6 0" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`; }
  const n = X(g.v.lean); h += `<path d="M${n} 36V78" stroke="#24303a" stroke-width="9" stroke-linecap="round"/><path d="M${n} 36V78" stroke="#ffd36b" stroke-width="4.5" stroke-linecap="round"/>`;
  const el = $('#lev'); if (el._h !== h){ el._h = h; el.innerHTML = h; }
}

/* ---- Dolores, on the job: she says each thing once, when it first comes up ----
   'ask' ones come before a question and wait for "Got it"; the rest sit beside the floors while you pick */
const TIPS = [
  ['startB', 'ask', () => G.mode === 'battle', () => 'You and them, same building. Every turn starts with a question. Get it right and you choose which of your floors goes up.', '#bar'],
  ['startS', 'ask', () => G.mode !== 'battle', () => 'Every turn starts with a question. Get it right and you choose which floor goes up. You’ve got twelve turns, and it needs a roof by the end.', '#bar'],
  ['wrong', 'ask', () => G.turn > 1, () => G.foe ? 'Get one wrong and they choose for you, out of your floors, and it swings a lot faster. Works the other way round too.' : 'Get one wrong and the wind chooses for you. It takes the worst one you’ve got, and it swings a lot faster.', '#bar'],
  ['wind', 'ask', () => G.t.wind, () => 'Wind’s up. It pushes the building one notch every time a floor goes on, whichever way that flag’s blowing.', '#turn'],
  ['green', 'ask', () => G.t.h >= 10, () => 'Notice the green getting smaller? The taller the building, the less it can lean.', '#lev'],
  ['theirs', 'theirs', () => 1, () => 'They got it wrong, so these are their floors and you’re choosing. They’ve still got to set it down, so give them a bad one.', '#bar'],
  ['num', 'mine', () => 1, () => 'Point at a floor before you click it. A 4 with an arrow left is four stories tall, and it pulls the needle four notches left. Yellow ones need a good drop. Red ones, nobody could save.', '#bar,#lev'],
  ['swing', 'swing', () => 1, () => 'Click anywhere to let go. See the arrow on the level swinging with it? Wherever that is when you let go, that’s where the needle ends up. Take your time.', '#lev'],
  ['chips', 'mine', () => G.foe, () => 'Those are the floors they’ve got left. Yellow ones would be tricky for them. Red ones would bring it down.', '#side'],
  ['pow', 'mine', () => G.t.hands[0].some(f => f.pow), () => 'The ones with the gold edge do something extra, but only when you’re the one who picks them.', '.pw'],
  ['roof', 'mine', () => tbCanRoof(G.t), () => 'You can put the roof on now if you like, instead of a floor. That finishes it, so be sure it’s tall enough.', '#roof'],
  ['lobby', 'mine', () => G.mode === 'sky' && G.turn > 2, () => 'That’s everyone else. A red roof means they’re finished, and that’s the height you’ve got to beat.', '#side']];
let tipNow = null, heard = null;
const lookAt = q => { document.querySelectorAll('.look').forEach(e => e.classList.remove('look')); if (q) document.querySelectorAll(q).forEach(e => e.classList.add('look')); };
const done = () => { if (tipNow){ save.seen[tipNow] = 1; tipNow = null; keep(); } };
function tip(){
  const el = $('#tip'); if (heard) return; const g = G, ok = g && g.t && !g.busy && !g.over && ['mine', 'theirs', 'swing'].includes(g.phase) && !$('#over').classList.contains('on');
  if (!ok){ el.classList.remove('on'); lookAt(); if (g && g.busy) done(); return; }
  const at = TIPS.find(x => x[0] === tipNow && x[1] === g.phase) || (done(), 0) || TIPS.find(x => x[1] === g.phase && !save.seen[x[0]] && x[2]()); if (!at){ tipNow = null; el.classList.remove('on'); lookAt(); return; }
  tipNow = at[0]; $('#tipT').textContent = at[3](); el.classList.add('on'); lookAt(at[4]);
}
// says anything that has to be heard before the question, one at a time
async function hear(g, at){ const x = TIPS.find(x => x[1] === at && !save.seen[x[0]] && x[2]()); if (!x) return; $('#tipT').textContent = x[3](); $('#tip').classList.add('on'); lookAt(x[4]); await new Promise(r => { heard = r; }); heard = null; save.seen[x[0]] = 1; keep(); $('#tip').classList.remove('on'); lookAt(); }
$('#tipX').onclick = () => { if (heard) return heard(); done(); tip(); };

/* ---- drawing ---- */
const gy = () => H - 252, cxOf = () => W * .58, off = f => f.d * (.1 + .4 * f.w) + (f.sw || 0) * .5, FHT = f => f.w * SH, MINI = () => clamp((gy() - 170) / (44 * SH), .16, .36);
// where every floor of a tower is, bent by its lean
function place(t, v, x0, k){
  const n = t.floors.length, A = clamp(v.lean, -16, 16) / 12 * .15, tall = Math.max(10, t.h), out = []; let x = x0, y = gy(), up = 0;
  for (let i = 0; i < n; i++){ const f = t.floors[i], fh = FHT(f) * k; up += f.w; const a = A * up / tall + v.tilt * (1 + up / tall), mx = x + Math.sin(a) * fh / 2, my = y - Math.cos(a) * fh / 2;
    out.push({x: mx + Math.cos(a) * off(f) * ST * k, y: my + Math.sin(a) * off(f) * ST * k, a, f, i}); x += Math.sin(a) * fh; y -= Math.cos(a) * fh; }
  v.top = {x, y, a: out.length ? out[out.length - 1].a : 0}; return out;
}
function block(p, f, k, ghost){
  const h = FHT(f), sd = f.d; cx.save(); cx.translate(p.x, p.y); cx.rotate(p.a); cx.scale(k, k); if (ghost) cx.globalAlpha = ghost;
  cx.fillStyle = COL[f.kind]; cx.fillRect(-FW / 2, -h / 2, FW, h); cx.fillStyle = '#ffffff30'; cx.fillRect(-FW / 2, -h / 2, FW, 4); cx.fillStyle = f.by == null || !G.foe ? '#0000002b' : f.by ? '#7a1f17' : '#17506b'; cx.fillRect(-FW / 2 - 3, h / 2 - 5, FW + 6, 5);
  if (f.pow){ cx.strokeStyle = '#ffd36b'; cx.lineWidth = 3; cx.strokeRect(-FW / 2 + 1.5, -h / 2 + 1.5, FW - 3, h - 7); }
  cx.fillStyle = '#00000038'; cx.fillRect(sd > 0 ? FW / 2 - 40 : -FW / 2, -h / 2, 40, h - 5);
  cx.fillStyle = G && G.zone > 1.6 ? '#ffe08a' : '#fff6d8'; for (let j = 0; j < f.w; j++) for (const wx of j || f.w === 1 ? [-66, -48] : [-66, -48, -30, -12, 8]) if (k > .3 || wx < -40) cx.fillRect(sd * wx - 5, -h / 2 + 6 + j * SH, 10, 11);
  if (k > .3){ const z = f.w === 1 ? 16 : f.w === 2 ? 24 : 30; cx.font = z + 'px serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillStyle = '#000'; cx.fillText(f.ic, sd * 60, -2); }
  if (k > .5){ cx.font = '700 14px "Barlow Condensed", sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillStyle = '#fff'; cx.fillText(f.n, sd * 2, f.w === 1 ? -1 : f.w === 2 ? h / 2 - 16 : 8, 72); }
  cx.restore();
}
function roofAt(p, k, al = 1){ cx.save(); cx.globalAlpha = al; cx.translate(p.x, p.y); cx.rotate(p.a); cx.scale(k, k); cx.fillStyle = '#a93227'; cx.beginPath(); cx.moveTo(-FW / 2 - 12, 0); cx.lineTo(-30, -42); cx.lineTo(30, -42); cx.lineTo(FW / 2 + 12, 0); cx.fill(); cx.strokeStyle = '#33434f'; cx.lineWidth = 3; cx.beginPath(); cx.moveTo(0, -42); cx.lineTo(0, -78); cx.stroke(); cx.fillStyle = '#ffd36b'; cx.beginPath(); cx.moveTo(0, -78); cx.lineTo(30, -69); cx.lineTo(0, -60); cx.fill(); cx.restore(); }
// breaks a tower into its floors, each flying off from where it was
function collapse(t, v, x0, k){
  if (k > .4) fx.fall(); const P = place(t, v, x0, k), d = Math.sign(v.tilt || t.lean) || 1, n = P.length;
  v.bits = P.map((p, i) => ({...p, vx: d * (30 + 330 * i / n) * (.7 + rnd() * .6) * k, vy: -40 * rnd(), vr: d * (.3 + 2 * rnd()), flat: (rnd() - .5) * .3, rest: (i % 3) * 26 * k * rnd()})); v.shake = CALM ? 0 : k > .4 ? 2 : 0; v.tilt = 0;
}
function tower(t, v, x0, k, dt, goal){
  v.shake = Math.max(0, v.shake - dt * 2); v.lean += (goal - v.lean) * Math.min(1, dt * 7); const sh = CALM ? 0 : Math.sin(G.time * 55) * 5 * v.shake;
  if (v.bits){ for (const b of v.bits){ b.vy += 1300 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.vr * dt; const fl = gy() - FHT(b.f) / 2 * k - b.rest; if (b.y > fl){ b.y = fl; b.vy *= -.22; b.vx *= .72; b.vr *= .5; if (Math.abs(b.vy) < 40){ b.vy = 0; b.vx *= .8; b.vr = 0; } b.a += (Math.round(b.a / Math.PI) * Math.PI + b.flat - b.a) * Math.min(1, dt * 9); } block(b, b.f, k); } return; }
  const P = place(t, v, x0 + sh, k);
  for (const p of P){ if (!p.i) continue; const dx = off(p.f) - off(t.floors[p.i - 1]), d = Math.sign(dx), l = ST * Math.abs(dx); if (!d) continue; cx.save(); cx.translate(p.x, p.y); cx.rotate(p.a); cx.scale(k, k); cx.fillStyle = '#33434f'; cx.beginPath(); const q = FHT(p.f) / 2; cx.moveTo(d * FW / 2, q); cx.lineTo(d * (FW / 2 - l), q); cx.lineTo(d * (FW / 2 - l), q + 14); cx.fill(); cx.restore(); }
  P.forEach(p => block(p, p.f, k)); if (v.roof && P.length) roofAt({x: P[P.length - 1].x + Math.sin(v.top.a) * FHT(P[P.length - 1].f) / 2 * k, y: v.top.y, a: v.top.a}, k);
  v.puff = v.puff.filter(u => (u.k += dt * 2) < 1); for (const u of v.puff){ cx.fillStyle = `rgba(240,232,215,${.7 * (1 - u.k)})`; for (const d of [-1, 1]){ cx.beginPath(); cx.arc(v.top.x + d * (FW / 2 + 40 * u.k) * k, v.top.y + SH * k, (8 + 20 * u.k) * k, 0, 7); cx.fill(); } }
}
const SKY = [['#8fc9e8', '#e6f2ea'], ['#5fa3d6', '#ffd9a8'], ['#3f78bd', '#cfe3f3'], ['#101a3d', '#5a6fb0']];
const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(lerp(parseInt(a.substr(i, 2), 16), parseInt(b.substr(i, 2), 16), t)).toString(16).padStart(2, '0')).join('');
const stars = Array.from({length: 90}, () => [rnd(), rnd() * .8, rnd()]), flakes = Array.from({length: 140}, () => [rnd(), rnd(), .5 + rnd()]);

function scene(dt){
  const n = G && G.t ? G.t.h : 0, z = clamp((n - 6) / 10, 0, 3); if (G) G.zone = lerp(G.zone || 0, z, Math.min(1, dt)); const Z = G ? G.zone : 0, a = Math.floor(Math.min(2.999, Z)), u = Z - a, wind = G && G.t ? G.t.wind : 0;
  if (G){ const want = Math.min(1.05, (gy() - 190) / ((n + 7) * SH)); G.sc += (want - G.sc) * Math.min(1, dt * 2.5); }
  const g = cx.createLinearGradient(0, 0, 0, gy()); g.addColorStop(0, mix(SKY[a][0], SKY[a + 1][0], u)); g.addColorStop(1, mix(SKY[a][1], SKY[a + 1][1], u)); cx.fillStyle = g; cx.fillRect(0, 0, W, H);
  if (Z > 1.8) for (const [x, y, r] of stars){ cx.fillStyle = `rgba(255,255,255,${(Z - 1.8) * r})`; cx.fillRect(x * W, y * gy(), 1 + r * 2, 1 + r * 2); }
  cloud = (cloud || 0) + dt * (8 + wind * 60 * (wind ? 1 : 0)); for (let i = 0; i < 6; i++){ const x = ((i * 317 + cloud * (1 + i * .12)) % (W + 400) + W + 400) % (W + 400) - 200, y = 110 + (i * 97) % Math.max(120, gy() * .5); cx.fillStyle = '#ffffff8c'; for (const [dx, r] of [[-44, 22], [0, 34], [42, 25]]){ cx.beginPath(); cx.arc(x + dx, y, r, 0, 7); cx.fill(); } }
  if (!G || G.mode !== 'sky') save.city.forEach((c, i) => { const x = 40 + i * (W - 80) / 14, k = .24; if (c.r){ cx.fillStyle = '#6d6f6b88'; cx.beginPath(); cx.moveTo(x - 24, gy()); cx.lineTo(x - 8, gy() - 13); cx.lineTo(x + 10, gy() - 9); cx.lineTo(x + 26, gy()); cx.fill(); } else { cx.globalAlpha = .5; c.c.forEach((f, j) => { cx.fillStyle = COL[f]; cx.fillRect(x - 20, gy() - (j + 1) * SH * k, 40, SH * k - .5); }); cx.fillStyle = '#a93227'; cx.beginPath(); cx.moveTo(x - 23, gy() - c.c.length * SH * k); cx.lineTo(x, gy() - c.c.length * SH * k - .52); cx.lineTo(x + 23, gy() - c.c.length * SH * k); cx.fill(); cx.globalAlpha = 1; } });
  cx.fillStyle = '#87927f'; cx.fillRect(0, gy(), W, H - gy()); cx.fillStyle = '#b9b4a4'; cx.fillRect(0, gy(), W, 9);
  if (G && G.t){ cx.fillStyle = '#6e7378'; cx.fillRect(cxOf() - 100 * G.sc, gy() - 5, 200 * G.sc, 14); }
}
let cloud = 0;
function crane(){
  const v = G.v, t = G.t, k = G.sc; if (v.bits || !v.top || v.roof) return; const d = v.drop, sg = swung(), f0 = hook(), f = f0 && {...f0, sw: sg}, hh = f ? FHT(f) * k : 40 * k, mx = cxOf() - 150 - 60 * k, jy = Math.max(84, v.top.y - hh - 78 - 20 * k);
  cx.strokeStyle = '#d99a26'; cx.lineWidth = 9; cx.beginPath(); cx.moveTo(mx, gy()); cx.lineTo(mx, jy - 12); cx.stroke(); cx.lineWidth = 7; cx.beginPath(); cx.moveTo(mx - 40, jy); cx.lineTo(mx + 390, jy); cx.stroke(); cx.fillStyle = '#5d666c'; cx.fillRect(mx - 50, jy - 4, 26, 26);
  cx.strokeStyle = '#a56f12'; cx.lineWidth = 1.5; cx.beginPath(); for (let y = jy; y < gy(); y += 18){ cx.moveTo(mx - 4, y); cx.lineTo(mx + 4, y + 9); cx.lineTo(mx - 4, y + 18); } cx.stroke();
  const L = {x: v.top.x + (f ? Math.cos(v.top.a) * off(f) * ST * k : 0) + Math.sin(v.top.a) * hh / 2, y: v.top.y - hh / 2 + (f ? Math.sin(v.top.a) * off(f) * ST * k : 0), a: v.top.a};
  if (!f && !(d && d.roof)){ const x = mx + 190; cx.strokeStyle = '#33434f'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(x, jy); cx.lineTo(x, jy + 22); cx.stroke(); cx.lineWidth = 4; cx.beginPath(); cx.arc(x - 4, jy + 27, 5, -1, 2.6); cx.stroke(); return; }
  const x = L.x, y = L.y - (d ? d.y * 40 : 40 + Math.sin(G.time * 1.6) * (CALM ? 0 : 2.5)), a = d ? L.a * (1 - d.y) : v.sway ? -sg * .035 : 0, tx = v.sway ? x - sg * .5 * ST * k * .75 : x, ty = y - hh / 2;
  if (f && !d && !v.sway) block(L, f, k, .35);
  cx.strokeStyle = '#33434f'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(tx, jy); cx.lineTo(x, ty - 14 * k); cx.moveTo(x - 60 * k, ty); cx.lineTo(x, ty - 14 * k); cx.lineTo(x + 60 * k, ty); cx.stroke();
  if (d && d.roof) roofAt({x, y: y + hh / 2, a}, k); else block({x, y, a}, {...f, by: t.who}, k);
}
function frame(now){
  const dt = Math.min(.04, (now - (last || now)) / 1000); last = now; const R = devicePixelRatio || 1; if (cv.width !== Math.round(innerWidth * R) || cv.height !== Math.round(innerHeight * R)){ cv.width = Math.round(innerWidth * R); cv.height = Math.round(innerHeight * R); } W = innerWidth; H = innerHeight; cx.setTransform(R, 0, 0, R, 0, 0); scene(dt);
  if (G && G.t){
    G.time = (G.time || 0) + dt; const t = G.t, f = G.v.drop || t.over ? null : hook();
    if (G.lobby){ const k = MINI(); G.lobby.forEach((x, i) => { x.x = W * [.05, .15, .25, .35, .76, .85, .94][i]; cx.globalAlpha = 1; tower(x.g, x.v, x.x, k, dt, x.g.lean); cx.font = '700 15px Barlow, sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillStyle = '#24303a'; cx.fillText(x.n.length > 11 ? x.n.slice(0, 10) + '…' : x.n, x.x, gy() + 24, W * .085); }); }
    tower(t, G.v, cxOf(), G.sc, dt, f && !G.v.sway ? clamp(tbLand(t, f, own()), -16, 16) : t.lean); crane(); level();
    if (G.note && G.v.top){ const N = G.note; N.at += dt; if (N.at > 1.8) G.note = null; else { cx.globalAlpha = Math.min(1, (1.8 - N.at) * 2); cx.font = '800 30px "Barlow Condensed", sans-serif'; cx.textAlign = 'center'; cx.lineWidth = 6; cx.strokeStyle = '#24303a'; const nx = cxOf(), ny = G.v.top.y - 60 - N.at * 24; cx.strokeText(N.s, nx, ny); cx.fillStyle = '#ffe08a'; cx.fillText(N.s, nx, ny); cx.globalAlpha = 1; } }
  }
  requestAnimationFrame(frame);
}
let last = 0;
function tween(ms, fn){ return new Promise(r => { const t0 = performance.now(), g = G; (function go(){ if (G !== g) return r(); const k = Math.min(1, (performance.now() - t0) / ms); fn(k); k < 1 ? requestAnimationFrame(go) : r(); })(); }); }
window.TWT = {get G(){ return G; }};
requestAnimationFrame(frame); menu();
}
