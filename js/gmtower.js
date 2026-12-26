/* ---------- Tower: the rough version ----------
   Plain blocks, to find out whether the game is any good before there's art. Not in the app yet: it runs from
   tools/tower-test. The rules are in js/gmtowrules.js. Three modes, one way to build:
   Battle (two builders, one tower), Climb (alone) and Skyline (a lobby of eight, everyone on their own tower). */
{
const $ = s => document.querySelector(s), cv = $('#cv'), cx = cv.getContext('2d');
const FW = 160, FH = 40, ST = 25, CALM = matchMedia('(prefers-reduced-motion:reduce)').matches;
const COL = {Homes: '#e79a5b', Food: '#d9584a', Work: '#6d8fb3', Nature: '#5f9f62', Fun: '#d670a0', Odd: '#8368b3'};
const rnd = Math.random, lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wait = ms => new Promise(r => setTimeout(r, ms));
const store = {get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch(e){ return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){} }};
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const NAMES = ["sarah_bernier", "sher13", "corduroy_canvas", "bauble.jamison", "process.ptsd", "window.pastel", "SpudTiny", "graphic_raccoon", "akuvalis", "maidatorp02", "meredith.h4", "Cyclonez7", "KingTorris793", "larry.eigenvalue", "lil_turkey", "idellahirthe", "xX_Alexanne_Xx", "Chukwub413", "itsclotilde", "supplyruinedme02", "xX_Mavshade_Xx", "krebs_d2205", "freudian_m07", "Daxrin02TTV", "friesicebreaker", "raspberry.lox", "XxTroyxX", "jack_b07", "nachocod11", "CyranTTV", "filmenjoyer06", "dotinghustle", "Ozzyfeta", "shany.marquardt", "tempuraknuckle39", "skimmed_it_all", "parfaitquail", "lunar_cinema", "modernruinedme", "Ploofendive", "Eldzar3k_TTV", "faint_velocity", "grizzledelver", "3amsnack"];   // a few of the app's players, for the test page
let W = 0, H = 0, G = null, save = Object.assign({city: [], acc: [], seen: {}, climb: 0, wins: 0, sky: 0}, store.get('tw.modes', {}));
const keep = () => store.set('tw.modes', save), floorsN = n => `${n} floor${n === 1 ? '' : 's'}`;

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
  G = {mode, t: null, v: look(), deck: [], held: -1, side: 1, busy: true, sc: 1.05, zone: 0, missed: [], back: [], turn: 0, asked: 0, right: 0, over: false, note: null, pick: null, score: [0, 0], round: 0, first: rnd() < .5 ? 0 : 1, top: 0};
  if (mode === 'battle') G.foe = {n: nm[0], acc: near(.16), nerve: .7 + rnd() * .6, back: [], turn: 0};
  if (mode === 'sky') G.lobby = nm.slice(0, TB.lobby - 1).map(n => ({n, g: tbNew(rnd, {}, true), acc: near(.3), goal: 12 + Math.floor(rnd() * 13), nerve: .6 + rnd() * .8, miss: [], v: look()}));
  document.body.dataset.mode = mode; raise();
}
function raise(){
  const g = G, solo = g.mode !== 'battle', b = solo ? {} : TB_BLOCKS[g.round]; g.t = tbNew(rnd, b, solo, solo ? 0 : (g.first + g.round) % 2); g.v = look(); g.held = -1; g.busy = true; hud();
  if (solo){ g.busy = false; hud(); return; }
  card(`<h1>${b.n}</h1><p>${b.say}</p><div class="vs"><div><b>${g.score[0]}</b>You</div><div><b>${g.score[1]}</b>${esc(g.foe.n)}</div></div><p>${g.t.who ? `${esc(g.foe.n)} goes first.` : 'You go first.'}</p>${go('go', 'Start building')}`, () => { if (g.t.who) foeTurn(g); else { g.busy = false; hud(); } });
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
    el.innerHTML = `<div class="for">${esc(about)}</div><p>${esc(q.q)}</p>${order.map(i => `<button class="an" data-i="${i}">${esc(q.ch[i])}</button>`).join('')}`; el.scrollTop = 0; el.classList.add('on');
    el.onclick = e => {
      const b = e.target.closest('.an'); if (!b || b.disabled) return; const ok = b.dataset.i === '0';
      el.querySelectorAll('.an').forEach(x => { x.disabled = true; if (x.dataset.i === '0') x.classList.add('ok'); }); if (!ok) b.classList.add('no');
      G.asked++; if (ok) G.right++; else if (!G.missed.includes(q)) G.missed.push(q);
      save.acc = [...save.acc, ok ? 1 : 0].slice(-40); keep();
      const end = () => { el.classList.remove('on'); el.onclick = null; done(ok); };
      if (ok){ setTimeout(end, 700); return; }
      el.insertAdjacentHTML('beforeend', `<div class="why">${esc(q.why)}</div><button class="go">Back to the site</button>`); el.querySelector('.go').onclick = end; el.querySelector('.go').focus({preventScroll: true}); el.scrollTop = el.scrollHeight;
    };
  });
}
let sayN = 0;
async function say(s, ms = 1500){ const e = $('#say'), n = ++sayN; e.textContent = s; e.classList.add('on'); await wait(ms); if (n === sayN) e.classList.remove('on'); }

/* ---- turns ---- */
const lr = s => s < 0 ? 'left' : 'right';
async function build(){
  const g = G; if (g.busy || g.held < 0) return; g.busy = true; const i = g.held, f = g.t.hands[0][i], side = g.side; g.turn++; hud();
  const old = g.back.length && g.back[0].at <= g.turn ? g.back.shift() : null, q = old ? old.q : nextQ();
  const ok = await ask(q, `${f.n}, on the ${lr(side)}${old ? '. You missed this one before' : ''}`); if (G !== g) return;
  let s = side; if (!ok){ g.back.push({q, at: g.turn + TB.back}); s = tbWorst(g.t, f); say(g.foe ? `They put it on the ${lr(s)}` : `The wind takes it to the ${lr(s)}`, 1500); await wait(700); if (G !== g) return; }
  await put(g, i, s, ok); if (G !== g) return;
  if (old && ok && !g.t.over){ const r = tbReward(g.t, 0); if (r){ g.note = {s: r.gave ? `${r.gave.n} goes to ${g.foe.n}` : 'Steadied', at: 0}; hud(); await wait(1100); if (G !== g) return; } }
  after(g);
}
// lowers a floor, then lets the tower take the weight
async function put(g, i, s, ok){
  const t = g.t, f = t.hands[t.who][i], me = t.who; g.held = -1; g.v.drop = {f, side: s, y: 1}; await tween(480, k => { g.v.drop.y = 1 - k * k; }); if (G !== g) return;
  const r = tbPlace(t, i, s, ok, rnd); g.v.drop = null; fx.thud(Math.min(3, f.w)); g.v.shake = .2 * f.w; g.v.puff.push({k: 0}); hud();
  if (r.pow) g.note = {s: me ? {skip: 'You miss a turn', shake: 'Less green on your turn', send: `They sent you: ${r.extra && r.extra.n}`, settle: 'Steadied'}[r.pow] : {skip: 'They miss a turn', shake: 'Less green on their turn', send: `Sent them: ${r.extra && r.extra.n}`, settle: 'Steadied'}[r.pow], at: 0};
  await wait(r.pow ? 1100 : 650); if (G === g && r.fell) await topple(g);
}
async function topple(g){
  const d = Math.sign(g.t.lean) || 1; fx.crack(); say(['Whoa…', 'Hold on…', 'Oh no…'][Math.floor(rnd() * 3)], 900); await tween(1100, k => { g.v.tilt = d * (.1 * k + .02 * Math.sin(k * 22)); }); if (G !== g) return; await tween(420, k => { g.v.tilt = d * (.1 + .2 * k * k); }); if (G !== g) return;
  collapse(g.t, g.v, cxOf(), g.sc); await wait(1900);
}
function after(g){
  if (g.mode === 'sky') return lobbyGo(g);
  if (g.t.over) return ended(g);
  if (g.mode === 'climb'){ g.busy = false; hud(); return; }
  const sk = tbNext(g.t); hud(); if (g.t.who) return foeTurn(g); if (sk) say('They miss their turn', 1200); g.busy = false; hud();
}
async function foeTurn(g){
  const t = g.t, F = g.foe; g.busy = true; F.turn++; hud(); const m = tbThink(t, F.acc, F.nerve), f = t.hands[1][m.i], old = F.back.length && F.back[0] <= F.turn;
  g.v.foe = {f, side: m.s}; await wait(1500); if (G !== g) return; if (old) F.back.shift();
  const ok = rnd() < (old ? Math.min(.97, F.acc + .12) : F.acc); let s = m.s;
  if (!ok){ F.back.push(F.turn + TB.back); fx.crack(); say('They missed!', 60000); s = await new Promise(r => { g.pick = {f, r}; hud(); }); g.pick = null; sayN++; $('#say').classList.remove('on'); if (G !== g) return; }
  g.v.foe = null; await put(g, m.i, s, ok); if (G !== g) return;
  if (old && ok && !t.over){ const r = tbReward(t, 1); if (r){ g.note = {s: `${g.foe.n} gives you: ${r.gave.n}`, at: 0}; hud(); await wait(1100); if (G !== g) return; } }
  if (t.over) return ended(g); const sk = tbNext(t); hud(); if (sk){ say('You miss a turn', 1200); await wait(900); if (G === g) foeTurn(g); return; } g.busy = false; hud();
}
async function roof(){
  const g = G; if (g.busy || !tbCanRoof(g.t)) return; g.busy = true; g.held = -1; g.turn++; hud(); const q = nextQ(), ok = await ask(q, 'The roof'); if (G !== g) return;
  if (!ok) g.back.push({q, at: g.turn + TB.back}); g.v.drop = {roof: 1, side: 0, y: 1}; await tween(800, k => { g.v.drop.y = 1 - k; }); if (G !== g) return; const r = tbRoof(g.t, ok);
  if (ok){ g.v.drop = null; g.v.roof = 1; fx.thud(3); g.v.shake = .5; say('The roof is on!', 1600); await wait(1300); }
  else { const d = Math.sign(g.t.lean) || 1; say('It slid off!', 1400); fx.crack(); await tween(600, k => { g.v.drop.slip = k * d; }); g.v.drop = null; g.v.shake = .6; await wait(500); if (G === g && r.fell) await topple(g); }
  if (G === g) after(g);
}

/* ---- Skyline: everyone else takes their turn at once ---- */
const best = g => { let b = null; for (const x of all(g)) if (x.g.over && x.g.over.roof && (!b || x.g.floors.length > b.g.floors.length || (x.g.floors.length === b.g.floors.length && x.at < b.at))) b = x; return b; };
const all = g => [g.me = Object.assign(g.me || {n: 'You', me: 1}, {g: g.t}), ...g.lobby];
async function lobbyGo(g){
  g.busy = true; g.held = -1; if (g.t.over && !g.me.at) g.me.at = g.turnN || 1; g.turnN = (g.turnN || 1) + 1; const b = best(g), top = b ? b.g.floors.length : 0;
  for (const x of g.lobby){ if (x.g.over) continue; const r = tbLobbyTurn(x, top, rnd); if (x.g.over){ x.at = g.turnN; if (r.fell || x.g.over.fell){ x.fell = 1; collapse(x.g, x.v, x.x || 0, MINI()); g.news = `${x.n} came down at ${x.g.floors.length}`; } else { x.v.roof = 1; g.news = `${x.n} has a roof on at ${x.g.floors.length}`; } } }
  hud(); if (g.news){ say(g.news, 1500); g.news = ''; }
  if (!g.t.over){ g.busy = false; hud(); return; }
  await wait(g.t.over && g.lobby.some(x => !x.g.over) ? 520 : 1400); if (G !== g) return; if (g.lobby.some(x => !x.g.over)) return lobbyGo(g); ended(g);
}

/* ---- the end of a tower ---- */
const go = (a, s, alt) => `<button class="go${alt ? ' alt' : ''}" data-a="${a}">${s}</button>`;
const missedL = g => g.missed.length ? `<ul>${g.missed.map(q => `<li>${esc(q.q)} <b>${esc(q.ch[0])}</b></li>`).join('')}</ul>` : '';
const built = (g, ok) => { save.city = [...save.city, ok ? {c: g.t.floors.map(f => f.kind)} : {r: 1}].slice(-14); keep(); };
function ended(g){
  g.over = true; hud(); const t = g.t, n = t.floors.length, nums = `<div class="nums"><div><b>${n}</b>floor${n === 1 ? '' : 's'}</div><div><b>${g.right} of ${g.asked}</b>answered right</div></div>`;
  if (g.mode === 'battle'){
    const w = t.over.win; g.score[w]++; const F = esc(g.foe.n), h = w ? (t.over.fell ? 'You brought it down' : `${F} ran out of floors first`) : (t.over.fell ? `${F} brought it down!` : 'All your floors are up!');
    if (g.score[w] < TB.wins){ g.round++; g.over = false; return card(`<h1>${h}</h1><div class="vs"><div class="${w ? '' : 'up'}"><b>${g.score[0]}</b>You</div><div class="${w ? 'up' : ''}"><b>${g.score[1]}</b>${F}</div></div><p>First to ${TB.wins} takes the match.</p>${go('go', `On to ${TB_BLOCKS[g.round].n}`)}`, raise); }
    if (!w){ save.wins++; built(g, 1); } return card(`<h1>${w ? `${F} takes the match` : 'You win the match!'}</h1><p>${h}${h.endsWith('!') ? '' : '.'}</p><div class="vs"><div class="${w ? '' : 'up'}"><b>${g.score[0]}</b>You</div><div class="${w ? 'up' : ''}"><b>${g.score[1]}</b>${F}</div></div><p>You got ${g.right} of ${g.asked} right.</p>${missedL(g)}${go('battle', 'Rematch')}${go('menu', 'Pick another mode', 1)}`);
  }
  const ok = !!t.over.roof; built(g, ok);
  if (g.mode === 'climb'){ const rec = ok && n > save.climb; if (rec) save.climb = n; keep(); return card(`<h1>${ok ? 'The roof is on' : 'It all came down'}</h1>${nums}<p>${rec ? 'That’s your tallest one yet.' : ok ? `Your tallest is ${save.climb}.` : `No roof, so it doesn’t count.${save.climb ? ` Your tallest is still ${save.climb}.` : ''}`}</p>${missedL(g)}${go('climb', 'Build another')}${go('menu', 'Pick another mode', 1)}`); }
  const b = best(g); if (b && b.me){ save.sky++; keep(); }
  card(`<h1>${!b ? 'Nobody got a roof on' : b.me ? 'Tallest on the skyline!' : `${esc(b.n)} wins`}</h1><p>${!b ? 'Eight towers, eight piles of bricks.' : b.me ? `Your ${n} floors beat everyone.` : `They finished at ${b.g.floors.length} floors. ${ok ? `Yours stopped at ${n}.` : `Yours came down at ${n}.`}`}</p>${board(g)}<p>You got ${g.right} of ${g.asked} right.</p>${missedL(g)}${go('sky', 'Play again')}${go('menu', 'Pick another mode', 1)}`);
}
let onGo = null;
function card(h, f){ $('#card').innerHTML = h; onGo = f || null; $('#over').classList.add('on'); $('#over').scrollTop = 0; tip(); const b = $('#card .go'); if (b) b.focus({preventScroll: true}); }
$('#card').onclick = e => { const a = e.target.closest('[data-a]'); if (!a) return; const k = a.dataset.a; if (k === 'menu') return menu(); $('#over').classList.remove('on'); const f = onGo; onGo = null; if (k === 'tips'){ save.seen = {}; keep(); } if (['battle', 'climb', 'sky'].includes(k)) start(k); else if (k === 'go' && f) f(); tip(); cv.focus({preventScroll: true}); };
function menu(){
  const bl = (c, n, st, x = 0) => `<span class="mb" style="--x:${x}">${c.slice(0, n).map((k, i) => `<i style="background:${COL[k]};margin-left:${(i % 2 ? 7 : -3)}px"></i>`).join('')}${st ? '<u></u>' : ''}</span>`, K = ['Work', 'Food', 'Fun', 'Homes', 'Nature', 'Odd', 'Food', 'Work'];
  card(`<div class="who"><div class="face">👷‍♀️</div><div><h1>Tower</h1>“What are we building today?”</div></div><div class="modes">
    <button data-a="battle"><span class="pic">${bl(K, 5)}</span><b>Battle</b>Two builders, one tower. Whoever knocks it over loses.<em>${save.wins ? `${save.wins} won` : 'First to 3 towers'}</em></button>
    <button data-a="sky"><span class="pic">${bl(K, 3, 1)}${bl(K.slice(2), 6, 1)}${bl(K.slice(1), 4, 1)}</span><b>Skyline</b>Eight builders, a tower each. The tallest one with a roof on wins.<em>${save.sky ? `${save.sky} won` : 'No roof, you’re out'}</em></button>
    <button data-a="climb"><span class="pic">${bl(K, 7, 1)}</span><b>Climb</b>Just you. Go as high as you dare, then get the roof on.<em>${save.climb ? `Tallest: ${save.climb}` : 'Nothing built yet'}</em></button></div>`);
}
$('#bMenu').onclick = menu2; function menu2(){ card(`<h1>Leave this one?</h1><p>The tower you’re on won’t be saved.</p>${go('x', 'Keep building')}${go('menu', 'Leave', 1)}${go('tips', 'Explain it to me again', 1)}`, onGo); }
const sndB = () => { $('#bSnd').textContent = snd ? 'Sound on' : 'Sound off'; }; $('#bSnd').onclick = () => { snd = !snd; store.set('tw.snd', snd); sndB(); }; sndB();

/* ---- the panels ---- */
function board(g){
  const L = all(g).slice().sort((a, b) => (!!(b.g.over && b.g.over.fell) ? 0 : 1) - (!!(a.g.over && a.g.over.fell) ? 0 : 1) || b.g.floors.length - a.g.floors.length || (a.at || 99) - (b.at || 99)), w = best(g);
  return `<ol class="brd">${L.map(x => { const o = x.g.over; return `<li class="${x.me ? 'me' : ''}${o && o.fell ? ' out' : ''}"><i class="${o ? (o.roof ? 'rf' : 'dn') : ''}"></i><span>${esc(x.n)}</span><b>${o && o.fell ? 'fell' : x.g.floors.length}</b></li>`; }).join('')}</ol>`;
}
function hud(){
  const g = G, t = g.t; if (!t) return; const off = g.busy || g.over, h = t.hands[0], solo = t.solo;
  $('#bar').innerHTML = h.map((f, i) => `<button class="tk${g.held === i ? ' sel' : ''}${f.pow ? ' pw' : ''}" data-t="${i}" style="--k:${COL[f.kind]}"${off ? ' disabled' : ''}><em>${f.ic}</em><b>${f.n}</b><span class="wt" role="img" aria-label="${f.w} weight${f.w > 1 ? 's' : ''}">${'<i></i>'.repeat(f.w)}</span>${f.pow ? `<small>${f.say}</small>` : ''}</button>`).join('') + (solo ? `<button id="roof"${off || !tbCanRoof(t) ? ' disabled' : ''}>Put the roof on${t.floors.length < TB.roof ? `<small>from ${TB.roof} floors</small>` : ''}</button>` : '');
  const s = $('#side'); if (g.mode === 'battle') s.innerHTML = `<h2>${esc(g.foe.n)}</h2><div class="hand">${'<i></i>'.repeat(t.hands[1].length)}</div><small>${floorsN(t.hands[1].length)} left</small><div class="vs sm"><div><b>${g.score[0]}</b>You</div><div><b>${g.score[1]}</b>Them</div></div>`;
  else if (g.mode === 'sky') s.innerHTML = board(g); else s.innerHTML = `<div class="nums"><div><b>${save.climb}</b>your tallest so far</div></div>`; s.style.display = g.mode === 'climb' && !save.climb ? 'none' : '';
  const w = t.wind; $('#turn').innerHTML = (g.over || t.over ? '' : g.pick ? 'You pick the side' : solo ? floorsN(t.floors.length) : t.who ? `${esc(g.foe.n)} is building` : 'Your turn') + (w ? `<span class="wind"><svg viewBox="0 0 44 44"><g transform="${w < 0 ? 'translate(44 0) scale(-1 1)' : ''}"><path d="M8 40V5" stroke="#33434f" stroke-width="4" stroke-linecap="round"/><path d="M10 7Q20 2 27 7T42 8L38 15L42 22Q34 25 27 21T10 22Z" fill="#cf3f32"/></g></svg>wind ${Math.abs(w)}</span>` : ''); $('#turn').style.display = $('#turn').textContent ? '' : 'none';
  tip();
}
$('#bar').onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; if (b.id === 'roof') return roof(); G.held = +b.dataset.t; hud(); cv.focus({preventScroll: true}); };
const aiming = () => G && G.t && (G.pick || (G.held >= 0 && !G.busy)), aim = x => { G.side = x < cxOf() ? -1 : 1; }, fire = () => { if (G.pick) G.pick.r(G.side); else build(); };
window.onpointermove = e => { if (aiming()) aim(e.clientX); };
cv.onclick = e => { if (aiming()){ aim(e.clientX); fire(); } };
cv.onkeydown = e => { if (!aiming()) return; if (e.key === 'ArrowLeft') G.side = -1; else if (e.key === 'ArrowRight') G.side = 1; else if (e.key === 'Enter') fire(); else return; e.preventDefault(); };

/* ---- the level: one notch is one weight. Green holds, red falls ----
   The tick is where the needle goes if you're right; the cross is where it goes if you miss */
const CELL = 14, NMAX = 16;
function level(){
  const g = G, t = g.t, X = v => clamp(v, -NMAX, NMAX) * CELL, lim = tbLimit(t), f = g.pick ? g.pick.f : g.held >= 0 && !g.busy ? t.hands[0][g.held] : null;
  let h = '<rect x="-236" y="38" width="472" height="38" rx="9" fill="#33434f"/>';
  for (let v = -NMAX; v <= NMAX; v++) h += `<rect x="${v * CELL - CELL / 2 + .8}" y="44" width="${CELL - 1.6}" height="26" rx="2.5" fill="${Math.abs(v) <= lim ? (v ? '#8fd0a3' : '#e9f7ec') : '#d9574a'}"/>`;
  const mark = (v, ic, y) => { const bad = tbFalls(t, v), x = X(v), c = bad ? '#cf3f32' : '#2d8a58'; h += `<path d="M${x - 6} 33H${x + 6}L${x} 43Z" fill="${c}"/><circle cx="${x}" cy="18" r="16" fill="${c}" stroke="#fffdf6" stroke-width="2.5"/>${ic}`.replace('@x', x).replace('@x', x); };
  if (f){ const a = tbLand(t, f, g.side, !g.pick), miss = tbLand(t, f, tbWorst(t, f), false), tk = '<path transform="translate(@x 18)" d="M-7 0L-2 6L8 -6" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>', cr = '<path transform="translate(@x 18)" d="M-6 -6L6 6M6 -6L-6 6" stroke="#fff" stroke-width="4" stroke-linecap="round"/>';
    if (g.pick) mark(a, '<path transform="translate(@x 18)" d="M0 -7V6M-6 0L0 7L6 0" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'); else { if (miss !== a) mark(miss, cr); mark(a, tk); } }
  const n = X(g.v.lean); h += `<path d="M${n} 36V78" stroke="#24303a" stroke-width="9" stroke-linecap="round"/><path d="M${n} 36V78" stroke="#ffd36b" stroke-width="4.5" stroke-linecap="round"/>`;
  const el = $('#lev'); if (el._h !== h){ el._h = h; el.innerHTML = h; }
}

/* ---- Dolores, on the job: she says each thing once, when it first comes up ---- */
const TIPS = [
  ['pick', () => G.pick, () => `They got it wrong, so you get to say where it goes. Click left or right.`, ''],
  ['side', () => G.held >= 0, () => 'Now click the left or the right of the building. It’ll hang out that way and pull everything with it.', ''],
  ['cardB', () => G.mode === 'battle' && !G.t.who, () => 'You and them, same building, one floor at a time. Click one of your floors.', '#bar'],
  ['cardS', () => G.mode !== 'battle', () => 'Three trucks, three floors. Click the one you want.', '#bar'],
  ['notch', () => G.t.floors.length, () => 'See the needle? Every weight on a floor moves it one notch. If it ends up in the red, down she goes.', '#lev'],
  ['marks', () => G.t.floors.length > 1, () => G.foe ? 'The tick is where the needle goes if you’re right. The cross is if you’re wrong, because then they pick the side.' : 'The tick is where the needle goes if you’re right. The cross is if you’re wrong, because then the wind picks the side.', '#lev'],
  ['green', () => G.t.floors.length >= 4, () => 'Notice the green getting smaller? The taller it gets, the less it can lean.', '#lev'],
  ['roof', () => tbCanRoof(G.t), () => 'You can go for the roof now. It’s one question, and the building only counts once it’s on.', '#roof'],
  ['wind', () => G.t.wind, () => 'Wind’s up. It’ll push the building every time a floor goes on, whichever way that flag’s blowing.', '#turn'],
  ['pow', () => G.t.hands[0].some(f => f.pow), () => 'Those ones with the gold edge do something extra when they go up. It’s written on them.', '.pw'],
  ['lobby', () => G.mode === 'sky' && G.t.floors.length >= 3, () => 'That’s everyone else, over on the right. A red roof means they’re finished, and that’s the height you’ve got to beat.', '#side']];
let tipNow = null;
const seen = () => { if (tipNow){ save.seen[tipNow] = 1; tipNow = null; keep(); } };
function tip(){
  const el = $('#tip'); document.querySelectorAll('.look').forEach(e => e.classList.remove('look'));
  if (!G || !G.t || $('#over').classList.contains('on') || G.over || (G.busy && !G.pick)){ el.classList.remove('on'); if (G && G.busy) seen(); return; }
  if ((tipNow === 'cardB' || tipNow === 'cardS') && G.held >= 0) seen(); if (tipNow !== 'pick' && G.pick) tipNow = null; if (tipNow === 'pick' && !G.pick) seen();
  const at = TIPS.find(x => x[0] === tipNow) || TIPS.find(x => !save.seen[x[0]] && x[1]()); if (!at){ el.classList.remove('on'); return; }
  tipNow = at[0]; $('#tipT').textContent = at[2](); el.classList.add('on'); if (at[3]) document.querySelectorAll(at[3]).forEach(e => e.classList.add('look'));
}
$('#tipX').onclick = () => { seen(); tip(); };

/* ---- drawing ---- */
const gy = () => H - 252, cxOf = () => W * .58, off = f => f.pos * f.out, MINI = () => clamp((gy() - 150) / (26 * FH), .16, .34);
// where every floor of a tower is, bent by its lean
function place(t, v, x0, k){
  const n = t.floors.length, A = clamp(v.lean, -16, 16) / 12 * .15, out = []; let x = x0, y = gy();
  for (let i = 0; i < n; i++){ const a = A * (i + 1) / Math.max(4, n) + v.tilt * (1 + i / Math.max(4, n)), f = t.floors[i], mx = x + Math.sin(a) * FH * k / 2, my = y - Math.cos(a) * FH * k / 2;
    out.push({x: mx + Math.cos(a) * off(f) * ST * k, y: my + Math.sin(a) * off(f) * ST * k, a, f, i}); x += Math.sin(a) * FH * k; y -= Math.cos(a) * FH * k; }
  v.top = {x, y, a: out.length ? out[out.length - 1].a : 0}; return out;
}
function block(p, f, k, ghost){
  cx.save(); cx.translate(p.x, p.y); cx.rotate(p.a); cx.scale(k, k); if (ghost) cx.globalAlpha = ghost; const sd = f.pos < 0 ? -1 : 1;
  cx.fillStyle = COL[f.kind]; cx.fillRect(-FW / 2, -FH / 2, FW, FH); cx.fillStyle = '#ffffff30'; cx.fillRect(-FW / 2, -FH / 2, FW, 5); cx.fillStyle = f.by == null || !G.foe ? '#0000002b' : f.by ? '#7a1f17' : '#17506b'; cx.fillRect(-FW / 2 - 3, FH / 2 - 6, FW + 6, 6);
  if (f.pow){ cx.strokeStyle = '#ffd36b'; cx.lineWidth = 3; cx.strokeRect(-FW / 2 + 1.5, -FH / 2 + 1.5, FW - 3, FH - 8); }
  cx.fillStyle = G && G.zone > 1.6 ? '#ffe08a' : '#fff6d8'; for (const wx of [-44, -66]) cx.fillRect(sd * wx - 6.5, -11, 13, 17);
  cx.fillStyle = '#00000038'; cx.fillRect(sd > 0 ? FW / 2 - 40 : -FW / 2, -FH / 2, 40, FH - 6);
  if (k > .3){ cx.font = '22px serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillStyle = '#000'; cx.fillText(f.ic, sd * 60, -2); }
  if (k > .6){ cx.font = '700 14px "Barlow Condensed", sans-serif'; cx.textAlign = 'left'; cx.fillStyle = '#fff'; cx.fillText(f.n, sd > 0 ? -34 : -36, -2, 70); }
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
  if (v.bits){ for (const b of v.bits){ b.vy += 1300 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.vr * dt; const fl = gy() - FH / 2 * k - b.rest; if (b.y > fl){ b.y = fl; b.vy *= -.22; b.vx *= .72; b.vr *= .5; if (Math.abs(b.vy) < 40){ b.vy = 0; b.vx *= .8; b.vr = 0; } b.a += (Math.round(b.a / Math.PI) * Math.PI + b.flat - b.a) * Math.min(1, dt * 9); } block(b, b.f, k); } return; }
  const P = place(t, v, x0 + sh, k);
  for (const p of P){ if (!p.i) continue; const dx = off(p.f) - off(t.floors[p.i - 1]), d = Math.sign(dx), l = ST * Math.abs(dx); if (!d) continue; cx.save(); cx.translate(p.x, p.y); cx.rotate(p.a); cx.scale(k, k); cx.fillStyle = '#33434f'; cx.beginPath(); cx.moveTo(d * FW / 2, FH / 2); cx.lineTo(d * (FW / 2 - l), FH / 2); cx.lineTo(d * (FW / 2 - l), FH / 2 + 17); cx.fill(); cx.restore(); }
  P.forEach(p => block(p, p.f, k)); if (v.roof && P.length) roofAt({x: P[P.length - 1].x + Math.sin(v.top.a) * FH / 2 * k, y: v.top.y, a: v.top.a}, k);
  v.puff = v.puff.filter(u => (u.k += dt * 2) < 1); for (const u of v.puff){ cx.fillStyle = `rgba(240,232,215,${.7 * (1 - u.k)})`; for (const d of [-1, 1]){ cx.beginPath(); cx.arc(v.top.x + d * (FW / 2 + 40 * u.k) * k, v.top.y + FH * k, (8 + 20 * u.k) * k, 0, 7); cx.fill(); } }
}
const SKY = [['#8fc9e8', '#e6f2ea'], ['#5fa3d6', '#ffd9a8'], ['#3f78bd', '#cfe3f3'], ['#101a3d', '#5a6fb0']];
const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(lerp(parseInt(a.substr(i, 2), 16), parseInt(b.substr(i, 2), 16), t)).toString(16).padStart(2, '0')).join('');
const stars = Array.from({length: 90}, () => [rnd(), rnd() * .8, rnd()]), flakes = Array.from({length: 140}, () => [rnd(), rnd(), .5 + rnd()]);

function scene(dt){
  const n = G && G.t ? G.t.floors.length : 0, z = clamp((n - 3) / 8, 0, 3); if (G) G.zone = lerp(G.zone || 0, z, Math.min(1, dt)); const Z = G ? G.zone : 0, a = Math.floor(Math.min(2.999, Z)), u = Z - a, wind = G && G.t ? G.t.wind : 0;
  if (G){ const want = Math.min(1.05, (gy() - 180) / ((n + 2.6) * FH)); G.sc += (want - G.sc) * Math.min(1, dt * 2.5); }
  const g = cx.createLinearGradient(0, 0, 0, gy()); g.addColorStop(0, mix(SKY[a][0], SKY[a + 1][0], u)); g.addColorStop(1, mix(SKY[a][1], SKY[a + 1][1], u)); cx.fillStyle = g; cx.fillRect(0, 0, W, H);
  if (Z > 1.8) for (const [x, y, r] of stars){ cx.fillStyle = `rgba(255,255,255,${(Z - 1.8) * r})`; cx.fillRect(x * W, y * gy(), 1 + r * 2, 1 + r * 2); }
  cloud = (cloud || 0) + dt * (8 + wind * 60 * (wind ? 1 : 0)); for (let i = 0; i < 6; i++){ const x = ((i * 317 + cloud * (1 + i * .12)) % (W + 400) + W + 400) % (W + 400) - 200, y = 110 + (i * 97) % Math.max(120, gy() * .5); cx.fillStyle = '#ffffff8c'; for (const [dx, r] of [[-44, 22], [0, 34], [42, 25]]){ cx.beginPath(); cx.arc(x + dx, y, r, 0, 7); cx.fill(); } }
  if (!G || G.mode !== 'sky') save.city.forEach((c, i) => { const x = 40 + i * (W - 80) / 14, k = .24; if (c.r){ cx.fillStyle = '#6d6f6b88'; cx.beginPath(); cx.moveTo(x - 24, gy()); cx.lineTo(x - 8, gy() - 13); cx.lineTo(x + 10, gy() - 9); cx.lineTo(x + 26, gy()); cx.fill(); } else { cx.globalAlpha = .5; c.c.forEach((f, j) => { cx.fillStyle = COL[f]; cx.fillRect(x - 20, gy() - (j + 1) * FH * k, 40, FH * k - 1); }); cx.fillStyle = '#a93227'; cx.beginPath(); cx.moveTo(x - 23, gy() - c.c.length * FH * k); cx.lineTo(x, gy() - c.c.length * FH * k - 12); cx.lineTo(x + 23, gy() - c.c.length * FH * k); cx.fill(); cx.globalAlpha = 1; } });
  cx.fillStyle = '#87927f'; cx.fillRect(0, gy(), W, H - gy()); cx.fillStyle = '#b9b4a4'; cx.fillRect(0, gy(), W, 9);
  if (G && G.t){ cx.fillStyle = '#6e7378'; cx.fillRect(cxOf() - 100 * G.sc, gy() - 5, 200 * G.sc, 14); }
}
let cloud = 0;
function crane(){
  const v = G.v, t = G.t, k = G.sc; if (v.bits || !v.top || v.roof) return; const d = v.drop, me = G.held >= 0 && !G.busy, f = d ? d.f : G.pick ? G.pick.f : v.foe ? v.foe.f : me || G.held >= 0 ? t.hands[0][G.held] : null;
  const mx = cxOf() - 150 - 60 * k, jy = Math.max(84, v.top.y - 108 - 30 * k), side = d ? d.side : v.foe && !G.pick ? v.foe.side : G.side;
  cx.strokeStyle = '#d99a26'; cx.lineWidth = 9; cx.beginPath(); cx.moveTo(mx, gy()); cx.lineTo(mx, jy - 12); cx.stroke(); cx.lineWidth = 7; cx.beginPath(); cx.moveTo(mx - 40, jy); cx.lineTo(mx + 390, jy); cx.stroke(); cx.fillStyle = '#5d666c'; cx.fillRect(mx - 50, jy - 4, 26, 26);
  cx.strokeStyle = '#a56f12'; cx.lineWidth = 1.5; cx.beginPath(); for (let y = jy; y < gy(); y += 18){ cx.moveTo(mx - 4, y); cx.lineTo(mx + 4, y + 9); cx.lineTo(mx - 4, y + 18); } cx.stroke();
  const at = s => { const po = f ? s * f.out : 0; return {x: v.top.x + Math.cos(v.top.a) * po * ST * k + Math.sin(v.top.a) * FH / 2 * k, y: v.top.y - FH / 2 * k + Math.sin(v.top.a) * po * ST * k, a: v.top.a}; };
  if (!f && !(d && d.roof)){ const x = mx + 190; cx.strokeStyle = '#33434f'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(x, jy); cx.lineTo(x, jy + 22); cx.stroke(); cx.lineWidth = 4; cx.beginPath(); cx.arc(x - 4, jy + 27, 5, -1, 2.6); cx.stroke(); return; }
  const L = at(side); let x = L.x, y = L.y - (d ? d.y * 48 : 48 + Math.sin(G.time * 1.6) * (CALM ? 0 : 2.5)), a = d ? L.a * (1 - d.y) : 0; if (d && d.slip){ x += d.slip * 190 * k; y += Math.abs(d.slip) ** 2 * 130; a = d.slip * .9; }
  if (aiming()) for (const s of [-1, 1]){ const p = at(s), on = s === side; if (on) block(p, {...f, pos: s}, k, .4); const ax = v.top.x + s * ((FW / 2 + 2.1 * ST) * k + 36); cx.fillStyle = on ? '#e8a93a' : '#fffdf6'; cx.strokeStyle = '#24303a'; cx.lineWidth = 3; cx.beginPath(); cx.arc(ax, p.y, on ? 24 : 19, 0, 7); cx.fill(); cx.stroke(); cx.fillStyle = '#24303a'; cx.beginPath(); cx.moveTo(ax + s * 10, p.y); cx.lineTo(ax - s * 6, p.y - 10); cx.lineTo(ax - s * 6, p.y + 10); cx.fill(); }
  if (!(d && d.slip)){ cx.strokeStyle = '#33434f'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(x, jy); cx.lineTo(x, y - (FH / 2 + 14) * k); cx.moveTo(x - 60 * k, y - FH / 2 * k); cx.lineTo(x, y - (FH / 2 + 14) * k); cx.lineTo(x + 60 * k, y - FH / 2 * k); cx.stroke(); }
  if (d && d.roof) roofAt({x, y: y + FH / 2 * k, a}, k); else block({x, y, a}, {...f, pos: side, by: t.who}, k);
}
function frame(now){
  const dt = Math.min(.04, (now - (last || now)) / 1000); last = now; const R = devicePixelRatio || 1; if (cv.width !== Math.round(innerWidth * R) || cv.height !== Math.round(innerHeight * R)){ cv.width = Math.round(innerWidth * R); cv.height = Math.round(innerHeight * R); } W = innerWidth; H = innerHeight; cx.setTransform(R, 0, 0, R, 0, 0); scene(dt);
  if (G && G.t){
    G.time = (G.time || 0) + dt; const t = G.t, f = G.pick ? G.pick.f : G.held >= 0 && !G.busy ? t.hands[0][G.held] : G.v.foe ? G.v.foe.f : null;
    if (G.lobby){ const k = MINI(); G.lobby.forEach((x, i) => { x.x = W * [.05, .15, .25, .35, .76, .85, .94][i]; cx.globalAlpha = 1; tower(x.g, x.v, x.x, k, dt, x.g.lean); cx.font = '700 15px Barlow, sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillStyle = '#24303a'; cx.fillText(x.n.length > 11 ? x.n.slice(0, 10) + '…' : x.n, x.x, gy() + 24, W * .085); }); }
    tower(t, G.v, cxOf(), G.sc, dt, f && aiming() ? clamp(tbLand(t, f, G.side, !G.pick), -16, 16) : t.lean); crane(); level();
    if (G.note && G.v.top){ const N = G.note; N.at += dt; if (N.at > 1.8) G.note = null; else { cx.globalAlpha = Math.min(1, (1.8 - N.at) * 2); cx.font = '800 30px "Barlow Condensed", sans-serif'; cx.textAlign = 'center'; cx.lineWidth = 6; cx.strokeStyle = '#24303a'; const nx = cxOf(), ny = G.v.top.y - 60 - N.at * 24; cx.strokeText(N.s, nx, ny); cx.fillStyle = '#ffe08a'; cx.fillText(N.s, nx, ny); cx.globalAlpha = 1; } }
  }
  requestAnimationFrame(frame);
}
let last = 0;
function tween(ms, fn){ return new Promise(r => { const t0 = performance.now(), g = G; (function go(){ if (G !== g) return r(); const k = Math.min(1, (performance.now() - t0) / ms); fn(k); k < 1 ? requestAnimationFrame(go) : r(); })(); }); }
window.TWT = {get G(){ return G; }};
requestAnimationFrame(frame); menu();
}
