/* ---------- Tower ----------
   It's a page of its own (tower.html) that the app shows in a frame while you play. The questions, the other players, the
   saves and the sound settings come from the app through APP (js/gmtowapp.js). Without it (the test page, made by
   tools/tower-test/build.sh) it uses general questions instead. The rules are in js/gmtowrules.js. Three modes, one way to build:
   answer, pick a floor (or have it picked for you), then let go of it as it swings on the crane.
   Battle (two builders, one tower), Climb (alone) and Skyline (a lobby of eight, everyone on their own tower).
   Story is Climb with a job to do: its levels are in js/gmtowworld.js and its maps in js/gmtowstory.js. */
{
const $ = s => document.querySelector(s), cv = $('#cv'), cx = cv.getContext('2d');
const NP = 8, SH = 20, PX = f => tbWide(f) * NP * (G && G.t && G.t.slim || 1), HT = f => tbHigh(f) * SH, FALL = .2;
const COL = {Homes: '#e79a5b', Food: '#d9584a', Work: '#6d8fb3', Nature: '#5f9f62', Fun: '#d670a0', Odd: '#8368b3'};
const rnd = Math.random, lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wait = ms => new Promise(r => setTimeout(r, ms));
let APP = null; try { if (parent !== window) APP = parent.TOWER_APP || null; } catch(e){}   // another site's page can't be looked into
if (APP){ document.body.classList.add('app'); document.head.insertAdjacentHTML('afterbegin', '<link rel="stylesheet" href="assets/katex/katex.min.css">'); }
const store = APP ? {get: (k, d) => APP.get(k, d), set: (k, v) => APP.set(k, v)} : {get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch(e){ return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){} }};
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const NAMES = ["sarah_bernier", "sher13", "corduroy_canvas", "bauble.jamison", "process.ptsd", "window.pastel", "SpudTiny", "graphic_raccoon", "akuvalis", "maidatorp02", "meredith.h4", "Cyclonez7", "KingTorris793", "larry.eigenvalue", "lil_turkey", "idellahirthe", "xX_Alexanne_Xx", "Chukwub413", "itsclotilde", "supplyruinedme02", "xX_Mavshade_Xx", "krebs_d2205", "freudian_m07", "Daxrin02TTV", "friesicebreaker", "raspberry.lox", "XxTroyxX", "jack_b07", "nachocod11", "CyranTTV", "filmenjoyer06", "dotinghustle", "Ozzyfeta", "shany.marquardt", "tempuraknuckle39", "skimmed_it_all", "parfaitquail", "lunar_cinema", "modernruinedme", "Ploofendive", "Eldzar3k_TTV", "faint_velocity", "grizzledelver", "3amsnack"];   // a few of the app's players, for the test page
let W = 0, H = 0, G = null, save = Object.assign({city: [], acc: [], seen: {}, climb: 0, wins: 0, sky: 0, story: {}}, store.get('tw.v5', {}));
let CALM = store.get('tw.calm', matchMedia('(prefers-reduced-motion:reduce)').matches);
window.twReload = () => { Object.assign(save, store.get('tw.v5', {})); };   // another device's progress came in
const keep = () => store.set('tw.v5', save), storyN = n => `${n} stories`;

/* ---- sound: only knocks, cracks and wind, made from noise ---- */
let AC = null, snd = store.get('tw.snd', true); const sndOn = () => APP ? APP.vol() > 0 : snd;
function noise(dur, f, vol, type = 'lowpass', f2){
  if (!sndOn()) return; if (APP) vol = Math.max(.0015, vol * APP.vol()); try {
    AC = AC || new AudioContext(); if (AC.state === 'suspended') AC.resume();
    const n = AC.sampleRate * dur | 0, b = AC.createBuffer(1, n, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const s = AC.createBufferSource(), l = AC.createBiquadFilter(), g = AC.createGain(), t = AC.currentTime; s.buffer = b; l.type = type; l.frequency.setValueAtTime(f, t); if (f2) l.frequency.linearRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(type === 'bandpass' ? .001 : vol, t); if (type === 'bandpass') g.gain.linearRampToValueAtTime(vol, t + dur * .4); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    s.connect(l).connect(g).connect(AC.destination); s.start(); } catch(e){}
}
const fx = {thud: w => noise(.28, 130 + 60 * (3 - w), .5 + .15 * w), crack: () => { noise(.09, 2600, .35, 'highpass'); setTimeout(() => noise(.2, 900, .4), 60); }, wind: () => noise(2.6, 350, .5, 'bandpass', 900), rumble: () => noise(2.4, 90, .9), fall: () => { for (let i = 0; i < 9; i++) setTimeout(() => noise(.4, 160 + rnd() * 300, .7), 200 + i * 130); }};


/* ---- starting ----
   G is one sitting: the mode, the questions and the other builders. G.t is the tower going up now (gmtowrules),
   G.v how it looks at this moment. */
const look = () => ({ld: 0, tilt: 0, shake: 0, bits: null, drop: null, puff: [], roof: 0, sw: null, loosebit: null});   // ld: the lean as it's drawn. sw: the swing going on (tbSwing), ph how far through it is
const myAcc = () => save.acc.length > 5 ? save.acc.reduce((a, b) => a + b, 0) / save.acc.length : .72;
const near = d => clamp(myAcc() - .02 + (rnd() - .5) * d, .5, .92);
// floors from the countries you've finished a landmark in turn up in the other modes too
const pool = () => [...TB_FLOORS, ...TS_LANDS.filter(l => l.cities.some(c => TS_LEVELS[c.id] && save.story[`${c.id}/7`] && c.id !== 'hometown')).flatMap(l => l.floors)];
function start(mode, lv){
  if (mode === 'story' && !lv) return ST.show();
  dress(lv ? lv.city : null);
  const nm = APP ? APP.names(TB.lobby) : NAMES.slice().sort(() => rnd() - .5); if (APP) APP.begin();
  G = {mode, t: null, v: look(), deck: [], hov: -1, pick: null, phase: '', busy: true, cam: 0, zone: 0, missed: [], back: [], turn: 0, asked: 0, right: 0, over: false, note: null, lv, pool: pool()};
  if (mode === 'battle') G.foe = {n: nm[0], acc: near(.16), hand: .06 + rnd() * .06};
  if (lv){ G.L = TS_LEVELS[lv.city][lv.i]; const r = G.L.rival; if (r) G.lobby = [{n: r.n || TS_WHO[r.who][0], g: tbNew(rnd, true, 0, tsOpts(lv.city, lv.i, true)), acc: r.acc, hand: r.hand, bold: .5, v: look()}]; }
  if (mode === 'sky') G.lobby = nm.slice(0, TB.lobby - 1).map(n => ({n, g: tbNew(rnd, true, 0, {pool: G.pool}), acc: near(.3), hand: .05 + rnd() * .08, bold: .2 + rnd() * .8, v: look()}));
  document.body.dataset.mode = mode; raise();
}
function raise(){
  const g = G, solo = g.mode !== 'battle'; g.t = tbNew(rnd, solo, solo || rnd() < .5 ? 0 : 1, g.lv ? tsOpts(g.lv.city, g.lv.i) : {pool: g.pool}); g.v = look(); g.cam = g.eye = g.pan = g.panTo = 0; g.q = 1; whole(false); wide(false); g.hov = -1; g.phase = ''; g.busy = true; hud();
  if (solo){ myTurn(g); return; }
  card(`<h1>You against ${esc(g.foe.n)}</h1><p>One tower, and you take turns building it. Use up all your floors first to win. Knock it over and you lose.</p><p>${g.t.who ? `${esc(g.foe.n)} goes first.` : 'You go first.'}</p>${go('go', 'Start building')}`, () => { if (g.t.who) foeTurn(g); else myTurn(g); }, 'face');
}

/* ---- questions ---- */
function nextQ(){
  const out = new Set(G.back.map(b => b.q.id)); if (APP) return APP.next(out); G.deck = G.deck.filter(q => !out.has(q.id));
  if (!G.deck.length){ G.deck = TW_TESTQ.filter(q => !out.has(q.id)); for (let i = G.deck.length - 1; i > 0; i--){ const j = Math.floor(rnd() * (i + 1)); [G.deck[i], G.deck[j]] = [G.deck[j], G.deck[i]]; } }
  return G.deck.shift();
}
function ask(q, about){
  return new Promise(done => {
    const el = $('#q'); if (APP) q = APP.again(q); const right = APP ? q.ok : 0, order = APP ? q.ch.map((_, i) => i) : [0, 1, 2, 3].sort(() => rnd() - .5);   // the app has shuffled its own already
    el.innerHTML = `${about ? `<div class="for">${esc(about)}</div>` : ''}<p>${APP ? q.html : esc(q.q)}</p>${order.map(i => `<button class="an" data-i="${i}">${APP ? q.chHtml[i] : esc(q.ch[i])}</button>`).join('')}`; el.scrollTop = 0; el.classList.add('on');
    el.onclick = e => {
      const b = e.target.closest('.an'); if (!b || b.disabled) return; const ok = +b.dataset.i === right;
      el.querySelectorAll('.an').forEach(x => { x.disabled = true; if (+x.dataset.i === right) x.classList.add('ok'); }); if (!ok) b.classList.add('no'); if (APP) APP.answer(q, +b.dataset.i);
      G.asked++; if (ok) G.right++; else if (!G.missed.some(m => m.id === q.id)) G.missed.push(q);
      save.acc = [...save.acc, ok ? 1 : 0].slice(-40); keep();
      const end = () => { el.classList.remove('on'); el.onclick = null; done(ok); };
      if (ok){ setTimeout(end, 700); return; }
      el.insertAdjacentHTML('beforeend', `<div class="why">${APP ? APP.why(q, +b.dataset.i) : esc(q.why)}</div><button class="go">${G.foe ? 'Let them pick' : 'Let the wind pick'}</button>`); el.querySelector('.go').onclick = end; el.querySelector('.go').focus({preventScroll: true}); el.scrollTop = el.scrollHeight;
    };
  });
}
let sayN = 0;
async function say(s, ms = 1500){ const e = $('#say'), n = ++sayN; e.textContent = s; e.classList.add('on'); await wait(ms); if (n === sayN) e.classList.remove('on'); }

/* ---- turns: a question, a floor, then the drop ---- */
async function myTurn(g){
  g.busy = true; g.phase = 'ask'; g.turn++; hud(); await wait(g.turn > 1 ? 250 : 0); if (G !== g) return; await hear(g); if (G !== g) return;
  const old = g.back.length && g.back[0].at <= g.turn ? g.back.shift() : null, q = old ? old.q : nextQ(), ok = await ask(q, old ? 'You missed this one before' : ''); if (G !== g) return; let i;
  if (!ok && !g.t.hands[0].length){ g.back.push({q, at: g.turn + TB.back}); say('You lose a turn', 1400); await wait(1100); if (G === g) after(g); return; }   // nothing left to pick but the roof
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
  whole(false); const t = g.t, me = t.who, v = g.v, S = tbSwing(t, ok), roof = i === 'roof', f = roof ? {w: 1, n: ''} : t.hands[me][i]; g.hov = -1; v.hook = f; v.asRoof = roof; v.sw = S; v.ph = rnd() < .5 ? 0 : Math.PI;
  if (me){
    hud(); const to = tbLand(t, S, tbAim(t, f, S, g.foe.hand).ph); await wait(1100 + rnd() * 1000); let was = null;
    for (let k = 0; k < 900 && G === g; k++){ const d = tbLand(t, S, v.ph + S.w * .2) - to; if (Math.abs(d) < .12 || (was != null && d * was < 0)) break; was = d; await wait(8); }
    await wait(200 + 1000 * tbNoise(g.foe.hand, rnd));
  } else { g.busy = false; g.phase = 'drop'; hud(); const t0 = performance.now(); await new Promise(r => { g.drop = () => { if (performance.now() - t0 > 250){ g.drop = null; r(); } }; }); g.busy = true; g.phase = ''; }
  if (G !== g) return; const o0 = tbAt(S, v.ph), o = tbLand(t, S, v.ph); v.drop = {f, roof, o: o0, y: 1}; v.sw = null; hud(); await tween(FALL * 1000, k => { v.drop.y = 1 - k * k; }); if (G !== g) return;
  if (Math.abs(o - o0) > .15){ noise(.35, 2600, .1, 'highpass'); await tween(260 + 130 * Math.abs(o - o0), k => { v.drop.o = o0 + (o - o0) * (1 - (1 - k) * (1 - k)); }); if (G !== g) return; }   // ice: it slides on
  const top = v.top, r = tbDrop(t, i, o, rnd, roof); v.drop = null; v.hook = null;
  if (r.slip){ v.loosebit = {f: roof ? null : f, x: top.x + o * NP, y: top.y - HT(f) / 2, a: 0, vx: Math.sign(o) * 130, vy: 60, vr: Math.sign(o) * 2.4}; fx.crack(); g.note = {s: r.rock ? 'It hit the rock!' : 'It slid off!', at: 0}; if (!me && !r.fell) pop('face-worried', 1500); } else { if (r.gold){ v.conf = {k: 0}; say(`+${r.gold} extra stories!`, 1500); [523, 659, 784].forEach((h, q) => setTimeout(() => noise(.08, h * 2, .16), q * 90)); } fx.thud(f.w); v.puff.push({k: 0}); v.roof = roof ? {o} : 0; }
  v.shake = .2 * f.w; hud(); if (r.extra && !r.fell){ g.note = null; say(`${r.slip ? 'It slid off! ' : 'Too crooked! '}${me ? 'They' : 'You'} get an extra floor`, 2000); } await wait(r.extra ? 1700 : r.slip ? 1100 : 750); if (G !== g) return;
  if (r.fell) return topple(g);
  if (g.lv && !t.over){ await place2(g); if (G !== g) return; if (t.over && t.over.fell) return topple(g); }
  if (roof && !r.slip){ say('The roof is on!', 1600); pop('cheer', 2800); if (g.lobby && !g.lv) wide(true); else whole(true); await wait(3000); }   // and a look at the whole thing, or at everybody's
}
// Story: what the place does to your tower once the floor's down, and what the customer thinks of it
const KINDS = {Homes: 'homes', Food: 'food', Work: 'work', Nature: 'nature', Fun: 'fun', Odd: 'something odd'};
async function place2(g){
  const at0 = {...g.v.top}, r = tbTwist(g.t, rnd); if (r.pass){ [784, 1047].forEach((h, q) => setTimeout(() => noise(.09, h * 2, .15), q * 110)); say(['Just like the plan!', 'That’s on the plan!', 'Approved!'][Math.floor(rnd() * 3)], 1200); await wait(900); if (G !== g) return; }
  if (r.back){ g.v.loft = {f: r.back, x: at0.x, y: at0.y + HT(r.back) / 2, a: at0.a, v: 0}; fx.crack(); pop('face-worried', 1700); say(`The plan says ${KINDS[r.kind]}. Take it back!`, 2000); await wait(1700); }
  else if (r.gust){ G.gustN = {d: r.gust.d, k: 0}; fx.wind(); say(r.gust.d < 0 ? 'A gust to the left!' : 'A gust to the right!', 1500); g.v.shake = .5; await wait(1300); } else if (r.fuss){ fx.crack(); pop('face-worried', 1500); say(`“${{Homes: 'Another home', Food: 'More food', Work: 'More work', Nature: 'More nature', Fun: 'More fun', Odd: 'Another odd one'}[r.kind]}? Really?”`, 1900); await wait(1600); } else if (r.sunk){ noise(1.3, 110, .7, 'lowpass'); if (!CALM) G.v.shake = .6; say(`It sank ${r.sunk === 1 ? 'a story' : r.sunk + ' stories'}`, 1700); await wait(1400); } else if (r.snow){ G.snowN = {k: 0}; noise(.9, 900, .12, 'lowpass'); say(Math.abs(r.moved) < .8 ? 'Snow! It settled nicely' : r.moved < 0 ? 'Snow! It’s pulling left' : 'Snow! It’s pulling right', 1700); await wait(1400); } else if (g.t.soft && Math.abs(r.moved) > .05){ noise(.5, 110, .4); g.note = {s: 'The ground gives…', at: 0}; await wait(700); }
  if (G !== g) return; hud(); if (r.strike && !r.fell){ pop('face-worried', 1900); say(g.t.over ? 'That’s it, they’re leaving!' : g.t.job.calm > r.strike ? 'Too wobbly!' : 'Too wobbly! One more and they’ll walk away', 2100); await wait(1700); }
}
async function topple(g){
  const d = Math.sign(g.t.lean) || 1; fx.crack(); say(['Whoa…', 'Hold on…', 'Oh no…'][Math.floor(rnd() * 3)], 900); await tween(1000, k => { g.v.tilt = d * (2 * k + .4 * Math.sin(k * 22)); }); if (G !== g) return; await tween(420, k => { g.v.tilt = d * (2 + 6 * k * k); }); if (G !== g) return;
  pop(g.foe && g.t.over.win === 0 ? 'cheer' : 'uhoh'); collapse(g.t, g.v, cxOf(), 1, g.eye / g.K); await wait(1900);
}
// Story, against somebody: they take their turn when yours is over, and the first roof on wins
async function rivalGo(g){
  const x = g.lobby[0]; if (g.t.over || x.g.over) return g.t.over ? ended(g) : myTurn(g); g.busy = true; const was = tbTall(x.g), r = tbTurn(x, 0, rnd), o = x.g.over; hud();
  if (o && o.fell){ collapse(x.g, x.v, x.x || 0, g.K, g.eye); say(`${x.n} knocked it over!`, 2000); await wait(1700); if (G === g) myTurn(g); return; }
  if (o && o.roof){ x.v.roof = {o: 0}; g.t.over = {win: -1, late: 1}; say(`${x.n} finished first`, 2200); pop('uhoh', 2400); await wait(2300); if (G === g) ended(g); return; }
  await wait(500); if (G === g) myTurn(g);
}
function after(g){ if (g.lv && g.lobby) return rivalGo(g); if (g.mode === 'sky') return lobbyGo(g); if (g.t.over) return ended(g); hud(); g.t.who ? foeTurn(g) : myTurn(g); }

/* ---- Skyline: everyone else takes their turn at once ---- */
const best = g => { let b = null; for (const x of all(g)) if (x.g.over && x.g.over.roof && (!b || tbTall(x.g) > tbTall(b.g) || (tbTall(x.g) === tbTall(b.g) && x.at < b.at))) b = x; return b; };
const all = g => [g.me = Object.assign(g.me || {n: 'You', me: 1}, {g: g.t}), ...g.lobby];
async function lobbyGo(g){
  g.busy = true; g.phase = ''; if (g.t.over && !g.me.at) g.me.at = g.turnN || 1; g.turnN = (g.turnN || 1) + 1; const b = best(g), top = b ? tbTall(b.g) : 0, news = [];
  for (const x of g.lobby){ if (x.g.over) continue; tbTurn(x, top, rnd); const o = x.g.over; if (o){ x.at = g.turnN; if (o.fell){ collapse(x.g, x.v, x.x || 0, g.K, g.eye); news.push(`${x.n} came down`); } else if (o.roof){ x.v.roof = {o: 0}; news.push(`${x.n} finished at ${tbTall(x.g)}`); } } }
  hud(); if (news.length) say(news.length > 1 ? `${news.length} more are done` : news[0], 1500);
  if (!g.t.over){ await wait(news.length ? 900 : 200); if (G === g) myTurn(g); return; }
  const more = g.lobby.some(x => !x.g.over); await wait(more ? 380 : 1400); if (G !== g) return; if (more) return lobbyGo(g); ended(g);
}

/* ---- the end of a tower ---- */
const go = (a, s, alt) => `<button class="go${alt ? ' alt' : ''}" data-a="${a}">${s}</button>`;
const missedL = g => (g.missed.length ? `<ul>${g.missed.map(q => APP ? `<li>${q.html} <b>${q.chHtml[q.ok]}</b>${q.review ? `<small>Review: ${q.review}</small>` : ''}</li>` : `<li>${esc(q.q)} <b>${esc(q.ch[0])}</b></li>`).join('')}</ul>` : '') + (APP && g.asked ? '<button class="lnk" data-a="copy">Copy results</button><br>' : '');
const built = (g, ok) => { save.city = [...save.city, ok ? {c: g.t.floors.flatMap(f => Array(tbHigh(f)).fill(f.kind))} : {r: 1}].slice(-14); keep(); };
function ended(g){
  g.over = true; hud(); const t = g.t, n = tbTall(t); if (APP) APP.done({mode: g.mode, n: t.over.roof ? n : 0, won: g.mode === 'battle' ? t.over.win === 0 : g.mode === 'sky' ? !!(best(g) || {}).me : !!t.over.roof}); const nums = `<div class="nums"><div><b>${n}</b>stories</div><div><b>${g.right} of ${g.asked}</b>answered right</div></div>`;
  if (g.mode === 'battle'){
    const w = t.over.win, F = esc(g.foe.n), h = t.over.out ? (w ? `${F} used up their floors first` : 'You used up all your floors!') : w ? 'You brought it down' : `${F} brought it down!`;
    if (!w){ save.wins++; built(g, 1); } return card(`<h1>${w ? `${F} wins` : 'You win!'}</h1><p>${h}${h.endsWith('!') ? '' : '.'}</p><p>You got ${g.right} of ${g.asked} right.</p>${missedL(g)}${go('battle', 'Rematch')}${go('menu', 'Pick another mode', 1)}`, null, w ? 'uhoh' : 'cheer');
  }
  const ok = !!t.over.roof; if (g.lv) return storyEnd(g, ok, n); built(g, ok);
  if (g.mode === 'climb'){ const rec = ok && n > save.climb; if (rec) save.climb = n; keep(); return card(`<h1>${ok ? 'The roof is on' : 'It all came down'}</h1>${nums}<p>${rec ? 'That’s your tallest one yet.' : ok ? `Your tallest is ${save.climb}.` : `No roof, so it doesn’t count.${save.climb ? ` Your tallest is still ${save.climb}.` : ''}`}</p>${missedL(g)}${go('climb', 'Build another')}${go('menu', 'Pick another mode', 1)}`, null, ok ? 'cheer' : 'uhoh'); }
  const b = best(g); if (b && b.me){ save.sky++; keep(); }
  card(`<h1>${!b ? 'Nobody got a roof on' : b.me ? 'Tallest on the skyline!' : `${esc(b.n)} wins`}</h1><p>${!b ? 'Eight towers and not one of them finished.' : b.me ? `Your ${n} stories beat everyone.` : `They finished at ${tbTall(b.g)} stories. ${ok ? `Yours stopped at ${n}.` : `Yours came down at ${n}.`}`}</p>${board(g)}<p>You got ${g.right} of ${g.asked} right.</p>${missedL(g)}${go('sky', 'Play again')}${go('menu', 'Pick another mode', 1)}`, null, b && b.me ? 'cheer' : ok ? 'face' : 'uhoh');
}
function storyEnd(g, ok, n){
  const {city, i} = g.lv, L = g.L, k = `${city}/${i}`, old = save.story[k], o = g.t.over, s = [ok, ...L.stars.map(x => ok && tsGot(x, {g: g.t, missed: g.asked - g.right}))], last = i === 7;
  if (ok){ const c = g.t.floors.flatMap(f => Array(tbHigh(f)).fill(f.kind)); save.story[k] = {s: s.map((x, j) => x || !!(old && old.s[j])), t: Math.max(n, old ? old.t : 0), c: old && old.t > n ? old.c : c}; keep(); }
  const land = tsLand(tsCity(city).land), first = ok && !old && last && city !== 'hometown', why = o.late ? `${g.lobby[0].n} got a roof on first.` : o.fussy ? 'There was too much of the same thing, so they found another builder.' : o.quit ? 'It wobbled too much, so they found another builder.' : 'It all came down.';
  card(`<div class="big3">${s.map(x => ST.star(x)).join('')}</div><h1>${ok ? last && !old ? `${tsCity(city).n} is finished!` : 'Job done!' : 'No luck this time'}</h1><p>${ok ? `${n} stories, and you got ${g.right} of ${g.asked} questions right.` : `${why} You got ${g.right} of ${g.asked} right.`}</p>${ok ? `<ul class="gl end">${L.stars.map((x, j) => `<li>${ST.star(s[j + 1])}<span>${esc(TS_STAR[x[0]](x[1]))}</span></li>`).join('')}</ul>` : ''}${first ? `<p class="unl"><b>New floors for every mode:</b> ${land.floors.map(f => `${f.ic} ${f.n}`).join(', ')}</p>` : ''}${ok && !old && L.after ? ST.lines(L.after) : ''}${missedL(g)}${ok ? go('map', !old && ST.here() !== city ? `On to ${tsCity(ST.here()).n}` : ST.next(city) > i ? 'Next job' : 'Back to the map') + go('again', 'Build it again', 1) : go('again', 'Try again') + go('map', 'Back to the map', 1)}`, null, ok ? 'cheer' : 'uhoh');
}
let onGo = null;
const DOL = n => `assets/tower/dolores/${n}.webp`; ['cheer', 'uhoh', 'face', 'face-worried', 'talk'].forEach(n => { new Image().src = DOL(n); });
// Dolores pops up from the bottom of the screen when something big happens
let popT = 0; function pop(n, ms = 2200){ const e = $('#pop'); e.src = DOL(n); e.classList.add('on'); clearTimeout(popT); popT = setTimeout(() => e.classList.remove('on'), ms); }
// who: Dolores on top of the card
function card(h, f, who){ $('#pop').classList.remove('on'); $('#card').innerHTML = (who ? `<img class="dol" src="${DOL(who)}" alt="">` : '') + h; $('#over').classList.toggle('with', !!who); onGo = f || null; $('#over').classList.add('on'); $('#over').scrollTop = 0; tip(); const b = $('#card .go'); if (b) b.focus({preventScroll: true}); }
$('#card').onclick = e => { const a = e.target.closest('[data-a]'); if (!a) return; const k = a.dataset.a; if (k === 'copy') return APP.copy($('#card h1').textContent, t => { a.textContent = t; }); if (k === 'menu'){ if (!TM.covers()) menu(); return; } if (k === 'map') return toMap(); $('#over').classList.remove('on'); const f = onGo; onGo = null; if (k === 'tips'){ save.seen = {}; keep(); } if (k === 'again') start('story', G.lv); else if (['battle', 'climb', 'sky'].includes(k)) start(k); else if (k === 'go' && f) f(); tip(); cv.focus({preventScroll: true}); };
// what the questions come from: the guide's quizzes and terms, as ticks on a clipboard
function study(){
  const el = $('#study'), was = document.activeElement, count = () => { const n = APP.count(), e = el.querySelector('.stn'); e.textContent = n < 4 ? 'Pick at least 4 questions.' : `${n} questions ready`; e.classList.toggle('few', n < 4); };
  const L = APP.sources(); el.querySelector('.stl').innerHTML = L.length ? L.map(s => `<label><input type="checkbox" value="${esc(s.key)}"${s.on ? ' checked' : ''}><span>${esc(s.title)}</span><small>${esc(s.note)}</small></label>`).join('') : '<p>This guide has no quizzes or terms yet. Import a quiz in Practice quizzes, or add glossary terms (Term :: meaning) to the guide.</p>';
  const shut = () => { el.hidden = true; if (was && was.focus) was.focus({preventScroll: true}); const b = document.querySelector('.tm-study'); if (b) b.textContent = `Questions: ${APP.count()}`; };
  el.hidden = false; count(); el.querySelector('input, .go').focus(); el.onchange = () => { APP.pick([...el.querySelectorAll('input:checked')].map(i => i.value)); count(); };
  el.querySelector('form').onsubmit = e => { e.preventDefault(); shut(); }; el.onclick = e => { if (e.target === el) shut(); }; el.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') shut(); if (e.key === 'Tab'){ const F = [...el.querySelectorAll('input, .go')], i = F.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === F.length - 1){ e.preventDefault(); F[e.shiftKey ? F.length - 1 : 0].focus(); } } };
}
let TM = null;   // the main menu (js/gmtowmenu.js)
const clearG = () => { $('#over').classList.remove('on'); $('#q').classList.remove('on'); $('#hand').classList.remove('on'); $('#hand')._k = ''; delete document.body.dataset.mode; G = null; tip(); };
// the story's maps, and going back to them from a level
const ST = towerStory({save: () => save, keep, noise, calm: () => CALM, start: (city, i) => { start('story', {city, i}); ST.hide(); }, leave: () => { menu(); setTimeout(() => ST.hide(), 430); }});
async function toMap(){ const {city, i} = G.lv; await towerTown.ready(); ST.show(city, i); setTimeout(clearG, 60); }
function menu(){
  if (!TM) TM = towerMenu({save: () => save, start, snd: sndOn, setSnd: () => APP ? APP.mute() : $('#bSnd').click(), quit: APP ? () => APP.quit() : null, study: APP ? study : null, questions: () => APP.count(), ready: () => !APP || APP.count() >= 4, tips: () => { save.seen = {}; keep(); }, calm: () => CALM, setCalm: () => { CALM = !CALM; store.set('tw.calm', CALM); }, noise, COL});
  else TM.show(); setTimeout(() => { clearG(); }, G ? 460 : 0);
}
$('#bMenu').onclick = menu2; function menu2(){ card(`<h1>Leave this one?</h1><p>The tower you’re on won’t be saved.</p>${go('x', 'Keep building')}${go(G && G.lv ? 'map' : 'menu', G && G.lv ? 'Back to the map' : 'Leave', 1)}${go('tips', 'Explain it to me again', 1)}`, onGo, 'face-worried'); }
// look up and down the tower: the mouse wheel, the arrow keys, or the button (and V) for all the way down to the street and back
function whole(on){ if (!G) return; G.panTo = on ? G.cam : 0; panB(); }
// the round buttons: their name, and which of their two pictures shows
const lab = (q, t, alt) => { const b = $(q); if (b.getAttribute('aria-label') !== t){ b.setAttribute('aria-label', t); b.classList.toggle('alt', !!alt); } };
const panB = () => { const up = G && G.panTo > G.cam * .5 && G.cam > 5; lab('#bAll', up ? 'Back up' : 'Look down', up); }, canPan = () => G && G.t && !G.over && !(TM && TM.covers()), pan = d => { G.panTo = clamp(Math.min(G.panTo, G.cam) + d, 0, G.cam); panB(); };
$('#bAll').onclick = () => { if (canPan()) whole(G.panTo <= G.cam * .5); $('#bAll').blur(); };
const mouse = {x: -99}; addEventListener('pointermove', e => { mouse.x = e.clientX; }, {passive: true});
// zoom the whole street out and back in: the button, Z, or Ctrl and the wheel
function wide(on){ if (!G) return; G.wide = on; lab('#bWide', on ? 'Zoom in' : 'Zoom out', on); }
$('#bWide').onclick = () => { if (canPan()) wide(!G.wide); $('#bWide').blur(); };
addEventListener('wheel', e => { if (e.ctrlKey && canPan()){ e.preventDefault(); if (Math.abs(e.deltaY) > 1) wide(e.deltaY > 0); } }, {passive: false});
addEventListener('wheel', e => { if (!e.ctrlKey && canPan() && !(e.target.closest && e.target.closest('#q, #lft, #rgt, #over'))) pan(e.deltaY * (e.deltaMode ? 40 : 1.3)); }, {passive: true});
addEventListener('keydown', e => { if (!canPan() || e.ctrlKey || e.metaKey) return; if ((e.key === 'z' || e.key === 'Z') && !e.repeat) wide(!G.wide); if ((e.key === 'v' || e.key === 'V') && !e.repeat) whole(G.panTo <= G.cam * .5); if (e.key === 'ArrowDown' || e.key === 'ArrowUp'){ e.preventDefault(); pan(e.key === 'ArrowDown' ? 160 : -160); } });
const sndB = () => { lab('#bSnd', snd ? 'Sound on' : 'Sound off', !snd); }; $('#bSnd').onclick = () => { snd = !snd; store.set('tw.snd', snd); sndB(); }; sndB();

/* ---- the panels ---- */
function board(g){
  const dead = x => x.g.over && !x.g.over.roof ? 1 : 0, L = all(g).slice().sort((a, b) => dead(a) - dead(b) || tbTall(b.g) - tbTall(a.g) || (a.at || 99) - (b.at || 99));
  return `<ol class="brd">${L.map(x => { const o = x.g.over; return `<li class="${x.me ? 'me' : ''}${dead(x) ? ' out' : ''}"><i class="${o ? (o.roof ? 'rf' : 'dn') : ''}"></i><span>${esc(x.n)}</span><b>${o && o.fell ? 'fell' : tbTall(x.g)}</b></li>`; }).join('')}</ol>`;
}
// Story: the order, ticked off as you go, and what the wind's about to do
function jobs(g){
  const t = g.t, J = t.job, n = tbTall(t), x = g.lobby && g.lobby[0], li = (ok, s, c = '') => `<li class="${ok ? 'ok' : ''} ${c}"><i></i><span>${s}</span></li>`, miss = g.asked - g.right;
  const star = ([k, v]) => { const bad = k === 'slip' ? t.slips : k === 'steady' ? t.maxr > TB_EDGE : k === 'smart' ? miss > v : k === 'few' ? t.floors.length - 1 - (t.start ? t.start.length : 0) > v : 0; return `<li class="s${bad ? ' bad' : ''}">${ST.star(!bad && (k !== 'tall' || n >= v))}<span>${esc(TS_STAR[k](v))}</span></li>`; };
  return `<ul class="jl">${t.fixed ? li(!t.hands[0].length, `${t.hands[0].length} floor${t.hands[0].length === 1 ? '' : 's'} left to use`) : ''}${J.tall ? li(n >= J.tall, `${Math.min(n, 999)} of ${J.tall} stories`) : ''}${(J.order || []).map(c => li(tbMet(t, c), esc(tsSay(c)))).join('')}${J.level != null ? li(Math.abs(t.lean) <= J.level, 'Standing straight') : ''}${J.calm != null ? li(0, t.strikes ? 'In the yellow once already' : 'Into the yellow once at most', t.strikes ? 'warn' : 'note') : ''}</ul>${x ? `<p class="riv"><b>${esc(x.n)}</b>${x.g.over && x.g.over.fell ? 'fell down' : `${tbTall(x.g)} of ${x.g.job.tall}`}</p>` : ''}<ul class="jl st2">${g.L.stars.map(star).join('')}</ul>${t.wind ? `<p class="wnd${t.gust ? ' up' : ''}">${t.gust ? `<svg viewBox="0 0 24 24" aria-hidden="true"${t.gust.d < 0 ? ' style="transform:scaleX(-1)"' : ''}><path d="M4 12H19M13 6L19.5 12L13 18"/></svg>Gust to the ${t.gust.d < 0 ? 'left' : 'right'} after this floor` : 'No wind this turn'}</p>` : ''}${t.fest ? `<p class="wnd${t.feast || t.festNext ? ' up' : ''}">${t.feast ? `Festival! ${t.feast} counts double` : t.festNext ? 'Festival next turn' : 'No festival yet'}</p>` : ''}${t.picky ? `<p class="wnd${t.fuss >= t.picky.every ? ' up' : ''}">Top floor: ${t.floors[t.floors.length - 1].kind}. ${t.fuss ? `${t.fuss} complaint${t.fuss > 1 ? 's' : ''}, ${t.picky.every - t.fuss ? `${t.picky.every - t.fuss} more allowed` : 'no more allowed'}` : `${t.picky.every} complaint${t.picky.every > 1 ? 's' : ''} allowed`}</p>` : ''}${t.ask ? `<p class="wnd${t.floors.length >= t.ask.at ? ' up' : ''}">${t.floors.length >= t.ask.at ? `The plan says ${KINDS[t.ask.kind]} next` : `On the plan: ${KINDS[t.ask.kind]}, after ${t.ask.at - t.floors.length} more floor${t.ask.at - t.floors.length > 1 ? 's' : ''}`}</p>` : ''}${t.fog ? `<p class="wnd${t.fogNext || t.mist ? ' up' : ''}">${t.fogNext || t.mist ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8H17M7 12H21M3 16H15"/></svg>' : ''}${t.mist ? 'Fog this turn' : t.fogNext ? 'Fog after this floor' : 'No fog coming'}</p>` : ''}${t.ledge ? `<p class="wnd up"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${t.ledge.side > 0 ? 'M21 12H4M10 6L4 12L10 18' : 'M3 12H20M14 6L20 12L14 18'}"/></svg>Tips ${t.ledge.side > 0 ? 'left' : 'right'} after each floor</p>` : ''}${t.drum ? `<p class="wnd${t.beat ? ' up' : ''}">${t.beat ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9C4 6 20 6 20 9V17C20 20 4 20 4 17ZM4 9C4 12 20 12 20 9M8 11.5V19M16 11.5V19"/></svg>Drums: quick, quick, slow' : 'No drums this turn'}</p>` : ''}${t.ferry && !t.fixed ? `<p class="wnd">${t.hands[0].length > 1 ? `${t.hands[0].length} floors left from this ferry` : 'The next ferry’s on its way'}</p>` : ''}${t.ice ? '<p class="wnd up">Icy: floors slide the way they were swinging</p>' : ''}${t.sink ? `<p class="wnd${t.down ? ' up' : ''}">${t.down ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3V17M6 11L12 17L18 11M4 21H20"/></svg>Sinks after this floor' : 'Not sinking this turn'}</p>` : ''}${t.snow ? `<p class="wnd${t.flakes ? ' up' : ''}">${t.flakes ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3V21M4.2 7.5L19.8 16.5M19.8 7.5L4.2 16.5"/></svg>Snow after this floor' : 'No snow this turn'}</p>` : ''}`;
}
// a floor as a button, drawn to size
// the floors' pictures (assets/tower/floors), by name; the ones that aren't drawn yet stay plain blocks
const ART = Object.fromEntries(['Whale tank', 'Dragon’s nest', 'Bowling alley', 'Roller coaster', 'Cinema', 'Clock works', 'Pizza kitchen', 'Penthouse', 'Arcade', 'Haunted hotel', 'Meteorite museum', 'Print shop', 'Fancy restaurant', 'Newsroom', 'Aviary', 'Dance studio', 'Greenhouse', 'Family flat', 'Dentist', 'Wizard’s study', 'Cat hotel', 'Noodle bar', 'Grandma’s parlor', 'Bakery', 'Flower shop', 'Juice stand', 'Tailor', 'Student digs', 'Beehives', 'Studio flat'].map(n => { const im = new Image(); im.src = tsPic(n); return [n, im]; }));
// the lobby, the roof and the crane (assets/tower/parts)
const PART = Object.fromEntries(['lobby', 'roof', 'hook', 'weight', 'mast', 'arm'].map(n => { const im = new Image(); im.src = `assets/tower/parts/${n}.webp`; return [n, im]; })); ART.Lobby = PART.lobby;
for (const l of TS_LANDS) for (const f of l.floors) if (TS_DRAWN.includes(l.id)){ ART[f.n] = new Image(); ART[f.n].src = tsPic(f.n); } else if (TS_CITIES.some(c => tsCity(c).land === l.id)) ART[f.n] = towerRoom(f, TS_PAL[f.kind]);   // the countries' floors, or a stand-in until they're drawn
const pic = (im, x, y, w, h) => { if (im.naturalWidth) cx.drawImage(im, x, y, w, h); };
const roofW = f => PX(f) + 22, roofH = f => roofW(f) * .33;   // the roof fits whatever floor it lands on; its height without the flag
const tk = (f, i, live) => `<button class="tk${G && G.t.picky ? tbSame(G.t, f) ? ' again' : ' pk' : G && G.t.ask ? tbOff(G.t, f) ? ' again' : tbDue(G.t) ? ' pk due' : ' pk' : ''}" data-t="${i}"${live ? '' : ' disabled'}><i style="width:${PX(f) * .4}px;height:${HT(f) * .4}px;background:${ART[f.n] ? `url(&quot;${ART[f.n].src}&quot;) 0 0/100% 100%` : COL[f.kind]}"></i><span><strong>${f.w}</strong>${f.n}</span>${G && G.t.feast === f.kind ? '<u class="x2">×2</u>' : ''}${G && (G.t.picky || G.t.ask) ? `<u style="--k:${COL[f.kind]}">${f.kind}${tbSame(G.t, f) ? ' again' : ''}</u>` : ''}</button>`;
function hud(){
  const g = G, t = g.t; if (!t) return; const dr = g.phase === 'drop', pk = g.phase === 'mine' || g.phase === 'theirs', s = $('#side'), F = g.foe && esc(g.foe.n), H = $('#hand');
  if (g.lv) s.innerHTML = jobs(g); else if (g.mode === 'battle') s.innerHTML = `<div class="left">${[0, 1].map(k => `<p>${k ? F : 'You'}<b>${t.hands[k].length}</b></p><div>${t.hands[k].slice().sort((a, b) => a.w - b.w).map(f => `<b class="c${k}">${f.w}</b>`).join('')}</div>`).join('')}</div>`; else if (g.mode === 'sky') s.innerHTML = board(g); else s.innerHTML = `<div class="nums"><div><b>${save.climb}</b>your tallest so far</div></div>`; s.style.display = g.mode === 'climb' && !save.climb ? 'none' : ''; s.classList.toggle('job', !!g.lv);
  $('#turn').innerHTML = (g.over || t.over ? '' : (dr ? '<span>Click to drop it</span>' : pk ? `<span>${g.phase === 'mine' ? 'Pick a floor' : 'Pick one of their floors'}</span>` : t.solo ? `<span>${storyN(tbTall(t))}</span>` : `<span>${t.who ? (g.v.hook ? `${F} is dropping this one` : `${F}’s turn`) : 'Your turn'}</span>`) + (t.solo ? `${dr || pk ? `<span class="tn">${storyN(tbTall(t))}</span>` : ''}` : '')); $('#turn').style.display = $('#turn').textContent ? '' : 'none';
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
  const t = G.t, v = G.v, S = t.tune ? 22 : 26, lim = tbHolds(t), X = x => clamp(x, -231 / S, 231 / S) * S; v.nd = lerp(v.nd || 0, t.lean, .12);
  // three strips of paper, each laid over the last: red, yellow, then green, in a brass frame with a pointer riding over it
  const n = X(v.nd), strip = (w, c) => `<rect x="${-w}" y="15.5" width="${w * 2}" height="32" rx="3" fill="#201a34" opacity=".28"/><rect x="${-w}" y="14" width="${w * 2}" height="32" rx="3" fill="${c}"/><rect x="${-w + 1}" y="14.6" width="${w * 2 - 2}" height="1.4" fill="#fff" opacity=".35"/>`;
  // Story: the yellow shows when the job's about staying out of it, and a pale pointer shows where the coming gust would push it
  const yel = G.L && (t.job.calm != null || G.L.stars.some(x => x[0] === 'steady')), gx = t.gust && !t.over ? X(v.nd + t.gust.d * t.gust.f) : 0, ghost = t.gust && !t.over ? `<path d="M${n} 30H${gx}" stroke="#2d2e4a" stroke-width="3" stroke-dasharray="1 6" stroke-linecap="round"/><path d="M${gx - 9} 9H${gx + 9}L${gx + 3} 19V44H${gx - 3}V19Z" fill="#fff6e2" stroke="#2d2e4a" stroke-width="1.6" opacity=".92"/>` : '';
  let h = `<rect x="-240" y="9" width="480" height="47" rx="11" fill="#201a34" opacity=".3"/><rect x="-240" y="5" width="480" height="48" rx="11" fill="#8f5d10"/><rect x="-240" y="4" width="480" height="47" rx="11" fill="#e3ab3f"/><rect x="-233" y="11" width="466" height="36" rx="6" fill="#8f5d10"/><rect x="-231" y="13" width="462" height="33" rx="4" fill="#d9574a"/>${strip(X(lim), t.solo && !yel ? '#86c98f' : '#f6c750')}${t.solo && !yel ? '' : strip(X(lim * (t.solo ? TB_EDGE : TB.yellow)), '#86c98f')}${ghost}<path d="M0 14V21M0 39V46" stroke="#2c2a45" stroke-width="3" stroke-linecap="round" opacity=".55"/><g transform="translate(${n.toFixed(1)} 0)"><path d="M-13 1H13L4 17V46L0 52L-4 46V17Z" transform="translate(1 2.5)" fill="#201a34" opacity=".35"/><path d="M-13 -1H13L4 15V46L0 52L-4 46V15Z" fill="#2d2e4a"/><path d="M-9 1.5H9L2.2 13V44L0 47L-2.2 44V13Z" fill="#ffcf66"/></g>`;
  const el = $('#lev'); if (t.mist && (G.fogA || 0) > .5) h = h.replace(/<g transform="translate\(.*<\/g>/, '') + '<rect x="-231" y="13" width="462" height="33" rx="4" fill="#eef1f3"/><text x="0" y="36" text-anchor="middle" style="font:600 19px Fredoka,Nunito,sans-serif;fill:#5b6672">Can’t see it for the fog</text>';
  if (el._h !== h){ el._h = h; el.innerHTML = h; }
}

/* ---- Dolores, on the job: she says each thing once, when it first comes up ----
   'ask' ones come before a question and wait for "Got it"; the rest sit beside the tower while you wait to drop */
const TIPS = [
  ['gust', 'ask', () => G.t.gust, () => `The wind’s about to push the whole building ${G.t.gust.d < 0 ? 'left' : 'right'}. Land your floor on the other side and it’ll even out. The pale pointer shows where it’d end up if you did nothing.`, '#lev'],
  ['fest', 'mine', () => G.t.feast, () => `It’s a festival! This turn, ${{Homes: 'home', Food: 'food', Work: 'work', Nature: 'nature', Fun: 'fun', Odd: 'odd'}[G.t.feast]} floors count for twice as many stories. A heavy one’s worth the most, if the building can take it.`, '#hand'],
  ['picky', 'mine', () => G.t.picky, () => `They don’t like two floors of the same kind in a row. The colored tag on each one says what kind it is, so pick something that’s different from the top floor. They’ll put up with it ${G.t.picky.every === 1 ? 'once' : 'twice'}, and then they’ll find another builder.`, '#hand'],
  ['fog', 'ask', () => G.t.fogNext || G.t.mist, () => `${G.t.mist ? 'Here’s the fog' : 'There’s fog coming in after this floor'}. It covers the top of the building and the balance bar, so you’ll have to remember which way it was leaning. ${G.t.mist ? 'It opens up for a moment each time a floor lands.' : 'Have a good look first.'}`, '#lev'],
  ['ledge', 'ask', () => G.t.ledge, () => `This ledge slopes, so after every floor the building tips a little to the ${G.t.ledge.side > 0 ? 'left' : 'right'}, away from the cliff. Land your floors near the rock to pull it back, but not too near, or they’ll hit it and break.`, '#lev'],
  ['drum', 'drop', () => G.t.beat, () => 'Hear the drums? The floor’s swinging in time with them: quick, quick, slow. Let the quick ones go by, and drop it on the slow one.'],
  ['sink', 'ask', () => G.t.down, () => 'The building’s going to sink after this one, and a heavy floor pushes it down further. A 1 or a 2 only costs you a story. A 5 costs you three. Whatever’s under the street doesn’t count.', '#hand'],
  ['snow', 'ask', () => G.t.flakes, () => 'It’s about to snow. The snow lands on the top floor and weighs it down, so if that floor’s sticking out to one side, the whole building gets pulled that way. Put this one as close to the middle as you can.', '#lev'],
  ['soft', 'ask', () => G.t.soft, () => 'The ground’s soft here. Whichever way the building’s leaning, it sinks a little more after every floor. Get it back to the middle before it goes too far.', '#lev'],
  ['order', 'mine', () => G.lv && tbNeeds(G.t).length, () => 'That’s what the customer asked for, up in the corner. The floors you need for it keep coming back until you’ve used them.', '#side'],
  ['start', 'ask', () => !G.lv, () => (G.foe ? 'You two are building the same tower. Use up all your floors before they do, and don’t be the one who knocks it over.' : 'Build as high as you dare. It only counts once the roof’s on, and it gets harder every floor.') + ' You answer a question before every floor.'],
  ['pick', 'mine', () => 1, () => 'You got it right, so you choose. The number’s how heavy the floor is. Heavy ones are bigger and pull the building harder.', '#hand'],
  ['drop', 'drop', () => 1, () => 'Click when the floor’s where you want it, and it’ll drop straight down. There’s no rush, it’ll keep swinging.'],
  ['lean', 'drop', () => !G.t.mist && (Math.abs(G.t.lean) > 1), () => `See how the building’s leaning ${G.t.lean < 0 ? 'left' : 'right'}? Land this one ${G.t.lean < 0 ? 'right' : 'left'} of the middle and its weight will pull it back.`, '#lev'],
  ['yellow', 'ask', () => G.foe && G.turn > 1, () => 'Don’t just get rid of your floors any old way. If you push the needle into the yellow, you have to take an extra floor. Same goes for them.', '#lev'],
  ['bad', 'ask', () => G.back.length, () => `When you get one wrong, ${G.foe ? 'they choose your floor' : 'the wind chooses your floor'} and it swings a lot faster.${G.foe ? ' It works the other way round too.' : ''}`],
  ['theirs', 'theirs', () => 1, () => 'They got it wrong, so you get to choose which of their floors they have to drop. Give them a hard one.', '#hand'],
  ['plan', 'mine', () => G.t.ask, () => 'They’ve got a plan, and every few floors it says what kind has to go in next. Look over there to see what’s coming, and keep one back for it. If it’s the wrong kind, it has to come out again.', '#side'],
  ['ferry', 'mine', () => G.t.ferry && !G.t.fixed, () => 'Everything comes on the ferry here. It brings a few floors, and you’ve got to use every one before the next boat comes. So don’t leave yourself a heavy one that you don’t want.', '#hand'],
  ['ice', 'drop', () => G.t.ice, () => 'It’s icy up here, so a floor keeps sliding the way it was swinging. Let go a little early, or wait for the very end of the swing, when it’s hardly moving.'],
  ['slim', 'mine', () => G.t.slim, () => 'The houses are really narrow here, so a floor slides off a lot sooner. A big one gives you more room for the next, and a little one leaves you hardly any.', '#hand'],
  ['small', 'drop', () => !G.t.mist && (G.t.floors[G.t.floors.length - 1].w < 3), () => 'Careful, that top floor’s a small one. If the middle of yours misses it, it’ll slide right off.'],
  ['whole', 'ask', () => G.cam > 60, () => 'Want to see the rest of the building? Scroll down and have a look. You can zoom out and see the whole street too.', '#bAll'],
  ['green', 'ask', () => !G.lv && tbUp(G.t) >= (G.foe ? 6 : 4), () => 'Notice the green getting smaller? The taller the building, the less it can lean before it goes.', '#lev'],
  ['rooft', 'mine', () => G.lv && tbCanRoof(G.t), () => 'That’s everything they wanted. Put the roof on and you’re done, or keep going if you’re after another star.', '#roof'],
  ['roof', 'mine', () => !G.lv && tbCanRoof(G.t), () => 'You can put the roof on now if you like, instead of a floor. Once it’s on you’re finished, so be sure it’s tall enough.', '#roof'],
  ['lobby', 'ask', () => G.mode === 'sky' && G.turn > 2, () => 'That’s everyone else over there. A red roof means they’re finished, and that’s the height you’ve got to beat.', '#side']];
let tipNow = null, heard = null;
const lookAt = q => { document.querySelectorAll('.look').forEach(e => e.classList.remove('look')); if (q) document.querySelectorAll(q).forEach(e => e.classList.add('look')); };
const done = () => { if (tipNow){ save.seen[tipNow] = 1; tipNow = null; keep(); } };
const mood = k => { const s = DOL(['bad', 'yellow', 'green', 'small'].includes(k) ? 'face-worried' : 'face'), e = $('#tipF'); if (e.getAttribute('src') !== s) e.src = s; };
function tip(){
  const el = $('#tip'); if (heard) return; const g = G, ok = g && g.t && !g.busy && !g.over && ['mine', 'theirs', 'drop'].includes(g.phase) && !$('#over').classList.contains('on');
  if (!ok){ el.classList.remove('on'); lookAt(); if (g && g.busy) done(); return; }
  const at = TIPS.find(x => x[0] === tipNow && x[1] === g.phase) || (done(), 0) || TIPS.find(x => x[1] === g.phase && !save.seen[x[0]] && x[2]()); if (!at){ tipNow = null; el.classList.remove('on'); lookAt(); return; }
  tipNow = at[0]; mood(at[0]); $('#tipT').textContent = at[3](); el.classList.add('on'); lookAt(at[4]);
}
// says anything that has to be heard before the question, one at a time
async function hear(g){ const x = TIPS.find(x => x[1] === 'ask' && !save.seen[x[0]] && x[2]()); if (!x) return; mood(x[0]); $('#tipT').textContent = x[3](); $('#tip').classList.add('on'); lookAt(x[4]); await new Promise(r => { heard = r; }); heard = null; save.seen[x[0]] = 1; keep(); $('#tip').classList.remove('on'); lookAt(); }
$('#tipX').onclick = () => { if (heard) return heard(); done(); tip(); };

/* ---- drawing ---- */
const gy = () => H - 118, cxOf = () => W * .58, tallPx = t => t.floors.reduce((n, f) => n + HT(f), 0) - (t.sunkV || 0) * SH;
// where every floor of a tower is, bent by its lean. cam: how far the picture has scrolled up
function place(t, v, x0, k, cam){
  const T = (v.ld * 1.1 + v.tilt * 4) * NP * k, all = Math.max(260, tallPx(t)) * k, out = [], X = y => T * Math.pow(Math.max(0, y) / all, 1.5); let y = -(t.sunkV || 0) * SH * k;   // what's sunk is under the street
  t.floors.forEach((f, i) => { const h = HT(f) * k, a = Math.atan2(X(y + h) - X(y), h); out.push({x: x0 + X(y + h / 2) + (f.o || 0) * NP * k, y: gy() + cam - y - h / 2, a, f, i}); y += h; });
  v.top = {x: x0 + X(y), y: gy() + cam - y, a: out[out.length - 1].a}; return out;
}
// a narrow floor: a strip of back wall comes out on each side first, so what's in the room keeps more of its shape
function thin(c, im, x, y, w, h){
  const W = im.naturalWidth, N = im.naturalHeight, e = .14, cut = .09, u = w / (1 - cut * 2); let at = x;
  for (const [a, b] of [[0, e], [e + cut, 1 - e - cut], [1 - e, 1]]){ c.drawImage(im, a * W, 0, (b - a) * W, N, at, y, (b - a) * u + (b < 1 ? .6 : 0), h); at += (b - a) * u; }
}
function block(p, f, k){
  const w = PX(f), h = HT(f); cx.save(); cx.translate(p.x, p.y); cx.rotate(p.a); cx.scale(k, k); const im = ART[f.n], side = f.by == null || !G.foe ? '' : f.by ? '#cf4b3d' : '#3f74ad';
  if (im && im.naturalWidth){ cx.imageSmoothingQuality = 'high'; if (w / h < 1.25) thin(cx, im, -w / 2, -h / 2, w, h); else cx.drawImage(im, -w / 2, -h / 2, w, h); if (side){ cx.fillStyle = side; cx.fillRect(-w / 2, h / 2 - 8, w, 8); } if (f.snow){ cx.fillStyle = '#fffdf6'; cx.beginPath(); cx.moveTo(-w / 2 - 3, -h / 2 + 3); cx.quadraticCurveTo(-w / 2, -h / 2 - 7, -w / 3, -h / 2 - 7); cx.lineTo(w / 3, -h / 2 - 7); cx.quadraticCurveTo(w / 2, -h / 2 - 7, w / 2 + 3, -h / 2 + 3); for (let i = 0; i < 9; i++) cx.quadraticCurveTo(w / 2 + 3 - (i + .5) * (w + 6) / 9, -h / 2 + 7 + i * 5 % 4 * 2.4, w / 2 + 3 - (i + 1) * (w + 6) / 9, -h / 2 + 3); cx.fill(); } cx.restore(); return; }   // in a battle, the strip shows whose it is
  cx.fillStyle = COL[f.kind]; cx.fillRect(-w / 2, -h / 2, w, h); cx.fillStyle = '#ffffff30'; cx.fillRect(-w / 2, -h / 2, w, 4); cx.fillStyle = f.by == null || !G.foe ? '#0000002b' : f.by ? '#cf4b3d' : '#3f74ad'; cx.fillRect(-w / 2 - 3, h / 2 - 5, w + 6, 5);
  cx.fillStyle = G && G.zone > 1.6 ? '#ffe08a' : '#fff6d8'; for (let r = 0; r < tbHigh(f) - 1; r++) for (const d of [-1, 1]) cx.fillRect(d * (w / 2 - 13) - 5, -h / 2 + 9 + r * SH, 10, 15);
  if (k > .5){ cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillStyle = '#000'; cx.font = [0, 24, 30, 36, 42, 48][f.w] + 'px serif'; cx.fillText(f.ic, 0, -9); cx.font = '700 14px Fredoka, Nunito, sans-serif'; cx.fillStyle = '#fff'; cx.fillText(f.n, 0, h / 2 - 14, w - 44); }
  cx.restore();
}
function roofAt(p, k, f){ const w = roofW(f), h = w * 266 / 562; cx.save(); cx.translate(p.x, p.y); cx.rotate(p.a); cx.scale(k, k); cx.imageSmoothingQuality = 'high'; pic(PART.roof, -w / 2, -h + 2, w, h); cx.restore(); }
// breaks a tower into its floors, each flying off from where it was
function collapse(t, v, x0, k, cam){
  const mine = v === G.v; if (mine) fx.fall(); const P = place(t, v, x0, k, cam), d = Math.sign(v.tilt || t.lean) || 1, n = P.length;
  v.bits = P.map((p, i) => ({...p, vx: d * (30 + 330 * i / n) * (.7 + rnd() * .6) * k, vy: -40 * rnd(), vr: d * (.3 + 2 * rnd()), flat: (rnd() - .5) * .3, rest: (i % 3) * 26 * k * rnd()})); v.shake = CALM ? 0 : mine ? 2 : 0; v.bc = cam; v.tilt = 0;
}
function tower(t, v, x0, k, dt, cam){
  if (t.sunk){ t.sunkV = t.sunkV || 0; t.sunkV += Math.sign(t.sunk - t.sunkV) * Math.min(Math.abs(t.sunk - t.sunkV), dt * 2.4); const gx = PX(t.floors[0]) * k, y = gy() + cam + 2; cx.save(); cx.beginPath(); cx.rect(-9999, -9999, 99999, y + 9999); cx.clip(); try { towerOn(t, v, x0, k, dt, cam); } finally { cx.restore(); } if (y < H + 30){ cx.fillStyle = '#a98d70'; for (const d of [-1, 1]) for (let i = 0; i < 4; i++){ cx.beginPath(); cx.ellipse(x0 + d * (gx * .5 + (i - 1.4) * 17 * k), y + 1, (17 - i * 2) * k, (9 - Math.abs(i - 1) * 2) * k, 0, Math.PI, 0); cx.fill(); } } return; }
  towerOn(t, v, x0, k, dt, cam);
}
// fog over the top of the building. It opens for a moment when a floor lands, so you see how it came down
function fogBank(t, v, dt){
  const on = t.mist && !v.drop && !v.bits && !t.over && (v.sw || ['ask', 'mine', 'drop'].includes(G.phase)); G.fogA = clamp((G.fogA || 0) + (on ? dt : -dt) * 2.2, 0, 1); const a = G.fogA, top = v.top; if (!a || !top || !BG.cloud.naturalWidth) return;
  const r = BG.cloud.naturalHeight / BG.cloud.naturalWidth; cx.save(); cx.globalAlpha = a; const go = (1 - a) * 260, T = performance.now() / 1000; cx.save(); cx.translate(top.x, top.y + 105); cx.scale(1.5, 1); const gr = cx.createRadialGradient(0, 0, 60, 0, 0, 190); gr.addColorStop(0, '#eef1f3'); gr.addColorStop(.62, '#eef1f3'); gr.addColorStop(1, '#eef1f300'); cx.fillStyle = gr; cx.fillRect(-190, -190, 380, 380); cx.restore();
  for (let i = 0; i < 17; i++){ const s = i % 2 ? 1 : -1, w = 230 + i * 53 % 120, x = top.x + s * (28 + i * 37 % 170 + go) + (CALM ? 0 : Math.sin(T * .5 + i * 1.9) * 9), y = top.y - 58 + i * 71 % 268; cx.drawImage(BG.cloud, x - w / 2, y, w, w * r); }
  cx.restore();
}
// the cliff beside a ledge: three layers of torn paper, going up as far as you do
function cliff(t, x0, cam){
  const d = t.ledge.side, e = t.ledge.room * NP + 88, B = gy() + cam + 4, S = 54, n0 = Math.max(0, Math.floor((B - gy() - 40) / S) - Math.ceil(gy() / S / G.K) - 2), top = Math.ceil((B + H) / S / Math.min(1, G.K)) + 3, h = (i, q) => { const r = Math.sin(i * 127.1 + q * 311.7) * 43758.5453; return r - Math.floor(r); };
  cx.save(); cx.shadowColor = '#201a3455'; cx.shadowBlur = 12; cx.shadowOffsetX = -d * 4; cx.shadowOffsetY = 3;
  [['#8f6a52', 0, 30], ['#a87f62', 34, 34], ['#c09a78', 84, 40]].forEach(([c, inn, jag], q) => { cx.fillStyle = c; cx.beginPath(); cx.moveTo(x0 + d * (e + 400), B); cx.lineTo(x0 + d * (e + inn), B); for (let i = 1; i <= top; i++) cx.lineTo(x0 + d * (e + inn + h(i, q) * jag), B - i * S + h(i, q + 7) * 22); cx.lineTo(x0 + d * (e + 250 + h(top, 3) * 60), B - top * S); for (let i = top; i > 0; i--) cx.lineTo(x0 + d * (e + 270 + q * -16 + h(i, q + 3) * 62), B - i * S); cx.closePath(); cx.fill(); });
  cx.shadowColor = 'transparent'; for (let i = 1; i < top; i++) if (h(i, 11) < .34){ const x = x0 + d * (e + 40 + h(i, 12) * 170), y = B - i * S; cx.fillStyle = '#7f9a5a'; cx.beginPath(); cx.ellipse(x, y, 26 + h(i, 13) * 16, 9, 0, Math.PI, 0); cx.fill(); cx.fillStyle = '#6a4d3c66'; cx.fillRect(x - 34, y, 68, 4); }
  cx.restore();
}
function towerOn(t, v, x0, k, dt, cam){
  v.ld += (t.lean - v.ld) * Math.min(1, dt * 5); v.shake = Math.max(0, v.shake - dt * 2); const sh = CALM ? 0 : Math.sin(G.time * 55) * 4 * v.shake;
  if (v.bits){ for (const b of v.bits){ b.y += cam - v.bc; b.vy += 1300 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.vr * dt; const fl = gy() + cam - HT(b.f) / 2 * k - b.rest; if (b.y > fl){ b.y = fl; b.vy *= -.22; b.vx *= .72; b.vr *= .5; if (Math.abs(b.vy) < 40){ b.vy = 0; b.vx *= .8; b.vr = 0; } b.a += (Math.round(b.a / Math.PI) * Math.PI + b.flat - b.a) * Math.min(1, dt * 9); } block(b, b.f, k); } v.bc = cam; return; }
  const P = place(t, v, x0 + sh, k, cam), L = P[P.length - 1]; P.forEach(p => { if (p.y < H + 80) block(p, p.f, k); }); if (v.roof) roofAt({x: v.top.x + (v.roof.o || L.f.o) * NP * k, y: v.top.y, a: v.top.a}, k, L.f);
  v.puff = v.puff.filter(u => (u.k += dt * 2) < 1); for (const u of v.puff){ cx.fillStyle = `rgba(240,232,215,${.7 * (1 - u.k)})`; for (const d of [-1, 1]){ cx.beginPath(); cx.arc(L.x + d * (PX(L.f) / 2 + 30 * u.k) * k, L.y + HT(L.f) / 2 * k, (8 + 20 * u.k) * k, 0, 7); cx.fill(); } }
  const u = v.loft; if (u){ u.v += 620 * dt; u.y -= u.v * dt; u.a *= .92; cx.strokeStyle = '#4a4660'; cx.lineWidth = 3; cx.beginPath(); cx.moveTo(u.x, -20); cx.lineTo(u.x, u.y - HT(u.f) / 2); cx.stroke(); if (u.y < -160) v.loft = null; else block(u, u.f, 1); }   // the crane takes back what isn't on the plan
  const b = v.loosebit; if (b){ b.vy += 1300 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.vr * dt; if (b.y > H + 100) v.loosebit = null; else if (b.f) block(b, b.f, 1); else roofAt(b, 1, t.floors[t.floors.length - 1]); }
}
const SKY = [['#8fc9e8', '#e6f2ea'], ['#5fa3d6', '#ffd9a8'], ['#3f78bd', '#cfe3f3'], ['#101a3d', '#5a6fb0']];
const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(lerp(parseInt(a.substr(i, 2), 16), parseInt(b.substr(i, 2), 16), t)).toString(16).padStart(2, '0')).join('');
const stars = Array.from({length: 90}, () => [rnd(), rnd() * .8, rnd()]), flakes = Array.from({length: 140}, () => [rnd(), rnd(), .5 + rnd()]);

/* The sky has four parts, from the street up to the night: they fade into each other as your tower grows. The street is its
   own picture in front, gets the light of whatever sky it's under, and drops away below as you build. A sky with no picture
   yet is a plain fade */
const BG = {sky: ['street-sky', 'sunset', 'clouds', 'night'], tint: [null, '#f2b79a', '#b9c4e6', '#56609e']}, bgPic = n => { const im = new Image(); im.src = `assets/tower/bg/${n}.webp`; return im; };
BG.pic = BG.sky.map(n => n && bgPic(n)); BG.front = bgPic('street-front'); BG.cloud = bgPic('cloud'); BG.lit = [];
let smoke = true; BG.home = BG.front; BG.top = 424;
// a story city's own street and skyline
function dress(city){ const im = city && city !== 'hometown' ? towerScene(city) : BG.home; if (BG.front === im) return; BG.front = im; BG.top = im === BG.home ? 424 : 124; BG.lit = []; smoke = im === BG.home; }
function street(i){   // the street in the light of sky i
  const im = BG.front; if (!i) return im; if (BG.lit[i]) return BG.lit[i]; const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = im.naturalWidth; c.height = im.naturalHeight; x.drawImage(im, 0, 0); x.globalCompositeOperation = 'multiply'; x.fillStyle = BG.tint[i]; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'destination-in'; x.drawImage(im, 0, 0); return BG.lit[i] = c;
}
function sky(i, al){
  if (al <= 0) return; cx.globalAlpha = al; const im = BG.pic[i]; if (im && im.naturalWidth){ const k = Math.max(W / im.naturalWidth, H / im.naturalHeight), w = im.naturalWidth * k; cx.drawImage(im, (W - w) / 2, 0, w, im.naturalHeight * k); }
  else { const g = cx.createLinearGradient(0, 0, 0, gy()); g.addColorStop(0, SKY[i][0]); g.addColorStop(1, SKY[i][1]); cx.fillStyle = g; cx.fillRect(0, 0, W, H); } cx.globalAlpha = 1;
}
function scene(dt){
  // one camera for everyone. K is the scale of the whole street: in Skyline it's smaller, so all eight towers fit side by side
  if (G){
    // zoomed out (wide): everything shrinks together, until the tallest tower on the street fits
    const B = G.B = G.mode === 'sky' ? clamp(W / 1366 * .59, .43, .85) : 1, all = [G.t, ...(G.lobby || []).filter(x => !x.v.bits).map(x => x.g)], fit = clamp((gy() - 96) / ((Math.max(...all.map(tallPx)) + 250) * B), .14, .6), to = G.wide ? fit : 1;
    G.q = G.q || 1; const still = Math.abs(to - G.q) < .004; G.q = still ? to : lerp(G.q, to, Math.min(1, dt * 5)); G.K = B * G.q; const want = G.v.bits ? 0 : Math.max(0, tallPx(G.t) * G.K - (gy() - 84 - 246 * G.K)); if (!still) G.cam += (want - G.cam) * Math.min(1, dt * 9);
    G.cam += (want - G.cam) * Math.min(1, dt * (G.v.bits ? 5 : 2.5));
    G.pan += (Math.min(G.panTo, G.cam) - G.pan) * Math.min(1, dt * 4); G.eye = Math.max(0, G.cam - G.pan); if (!G.panTo !== G._pb){ G._pb = !G.panTo; panB(); }
  }
  // the sky goes by how high up you're looking, so it's always daytime on the street
  const z = G && G.t ? clamp((G.eye / (SH * G.K) - 2) / 14, 0, 3) : 0; if (G) G.zone = lerp(G.zone || 0, z, Math.min(1, dt * 4)); const Z = G ? G.zone : 0, a = Math.floor(Math.min(2.999, Z)), u = Z - a;
  cx.imageSmoothingQuality = 'high'; sky(a, 1); sky(a + 1, u);
  if (Z > 2.05 && BG.pic[3] && !CALM) nightLife(clamp((Z - 2.05) / .6, 0, 1));
  if (Z > 1.8 && !BG.pic[3]) for (const [x, y, r] of stars){ cx.fillStyle = `rgba(255,255,255,${(Z - 1.8) * r})`; cx.fillRect(x * W, y * gy(), 1 + r * 2, 1 + r * 2); }
  cloud = (cloud || 0) + dt * 8; if (BG.cloud.naturalWidth) for (let i = 0; i < 4; i++){ const w = [150, 110, 180, 130][i], x = ((i * 430 + cloud * (1 + i * .14)) % (W + 400) + W + 400) % (W + 400) - 200, y = 90 + (i * 127) % Math.max(120, gy() * .45); cx.globalAlpha = .85 * (1 - clamp(Z - 2, 0, 1) * .7); cx.drawImage(BG.cloud, x, y, w, w * BG.cloud.naturalHeight / BG.cloud.naturalWidth); } cx.globalAlpha = 1;
  // the pavement (612 down the 768 of the picture) lines up with the bottom of the tower. Everyone's tower stands on it
  if (G) skyLife(dt);
  const im = BG.front, drop = G ? G.eye : 0, q = G ? G.q || 1 : 1, mid = cxOf(); if (im.naturalWidth && drop < H){
    const k0 = Math.max(W / 1376, gy() / 612, (H - gy()) / 150), x0 = clamp(mid - 685 * k0, W - 1376 * k0, 0), k = k0 * q, w = 1376 * k, X0 = mid + (x0 - mid) * q, y = gy() - (612 - BG.top) * k + drop, h = im.naturalHeight / (im.naturalWidth / 1376) * k;
    if (y + h < H){ cx.fillStyle = '#94b18d'; cx.fillRect(0, y + h - 2, W, H - y - h + 3); }
    for (let n = Math.floor(-X0 / w); X0 + n * w < W; n++){   // zoomed out, the town carries on to both sides
      const x = X0 + n * w, flip = n & 1; cx.save(); if (flip){ cx.translate(2 * x + w, 0); cx.scale(-1, 1); } cx.drawImage(street(a), x - .5, y, w + 1, h); if (u > .01){ cx.globalAlpha = u; cx.drawImage(street(a + 1), x - .5, y, w + 1, h); } cx.restore();
      // smoke from the chimneys
      if (smoke && !CALM && BG.cloud.naturalWidth) for (const [X, Y, o] of [[84, 484, 0], [262, 470, .4], [456, 474, .7], [872, 492, .2], [1062, 470, .55], [1290, 478, .85]]) for (let i = 0; i < 3; i++){ const t = (cloud * .02 + o + i / 3) % 1, m = (10 + 26 * t) * k; cx.globalAlpha = .75 * Math.min(1, t * 6) * (1 - t); cx.drawImage(BG.cloud, x + (flip ? 1376 - X : X) * k + (t * t * 34 + Math.sin(t * 7 + o * 9) * 3) * k - m / 2, y + (Y - 424 - t * 62) * k - m * .4, m, m * .5); } cx.globalAlpha = 1;
    }
    if (G) streetLife(dt, drop);
  }
  if (G && G.t && G.eye < H){ cx.fillStyle = '#8f8a92'; cx.fillRect(cxOf() - 104 * G.K, gy() - 1 + G.eye, 208 * G.K, 9); }
}
// the paper stars twinkle, and now and then one falls
const TWINKLE = [[83, 51], [268, 48], [144, 98], [466, 79], [492, 154], [376, 106], [600, 104], [797, 37], [962, 52], [875, 139], [930, 175], [738, 165], [1228, 42], [1310, 96], [1334, 213], [1267, 267], [1327, 304], [62, 212], [122, 281], [278, 253], [45, 370], [1205, 396]];
function nightLife(al){
  const im = BG.pic[3], k = Math.max(W / 1376, H / 768), x0 = (W - 1376 * k) / 2, t = cloud / 8; if (!im.naturalWidth) return;
  TWINKLE.forEach(([X, Y], i) => { const g = Math.pow(Math.max(0, Math.sin(t * (.9 + i % 5 * .17) + i * 2.4)), 4); if (g < .03) return; const x = x0 + X * k, y = Y * k, r = 26 * k * (.7 + g * .4), q = cx.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(255,240,190,${.62 * g * al})`); q.addColorStop(1, 'rgba(255,240,190,0)'); cx.fillStyle = q; cx.fillRect(x - r, y - r, r * 2, r * 2); });
  const s = (t % 11) / .9; if (s < 1){ const n = Math.floor(t / 11), x = W * (.15 + (n * .37) % .6) + s * 260, y = H * (.08 + (n * .23) % .2) + s * 110, q = cx.createLinearGradient(x - 90, y - 38, x, y); q.addColorStop(0, 'rgba(255,240,200,0)'); q.addColorStop(1, `rgba(255,246,220,${al * Math.sin(s * Math.PI)})`); cx.strokeStyle = q; cx.lineWidth = 3; cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(x - 90, y - 38); cx.lineTo(x, y); cx.stroke(); cx.lineCap = 'butt'; }
}
let cloud = 0;
/* Everything that's alive in the background (assets/tower/life). Along the street: cars, a bus, bikes, people out walking.
   In the air: birds, a kite, a plane, a balloon, a blimp, and very high up something else. Each keeps to its own height in
   stories, a bit slower than the towers go by, so you meet different things on the way up */
const LIFE = Object.fromEntries(['car', 'bus', 'bike', 'walker', 'child', 'bird-up', 'bird-down', 'balloon', 'plane', 'blimp', 'kite', 'saucer'].map(n => { const im = new Image(); im.src = `assets/tower/life/${n}.webp`; return [n, im]; }));
// what, how wide, how fast, how far up the pavement its feet are
const WALK = [['car', 74, 62, 15], ['bus', 142, 44, 15], ['bike', 48, 34, 9], ['walker', 44, 15, 5], ['child', 25, 11, 3], ['car', 74, -54, 13], ['walker', 44, -14, 4], ['bike', 48, -38, 8], ['child', 25, -12, 2], ['car', 74, 70, 14], ['walker', 44, 13, 2]].map(([n, w, v, f], i) => ({n, w, v, f, x: (i * .381 + .12) % 1, p: i * 1.7}));
// what, how wide, how fast, from which story to which
const FLY = [['bird', 46, 46, 10, 44], ['bird', 38, 52, 10, 50], ['bird', 42, -48, 14, 56], ['bird', 34, -41, 16, 48], ['bird', 40, 44, 20, 64], ['plane', 116, 92, 30, 52], ['balloon', 96, 9, 26, 40], ['balloon', 70, -7, 52, 70], ['blimp', 176, -20, 46, 62], ['blimp', 120, 16, 74, 88], ['saucer', 84, 58, 92, 120]].map(([n, w, v, lo, hi], i) => ({n, w, v, lo, hi, x: (i * .618 + .2) % 1, h: lo + (hi - lo) * ((i * .37) % 1), p: i * 2.3}));
function sprite(im, x, y, w, flip, a = 0){ if (!im.naturalWidth) return; const h = w * im.naturalHeight / im.naturalWidth; cx.save(); cx.translate(x, y); if (a) cx.rotate(a); if (flip) cx.scale(-1, 1); cx.drawImage(im, -w / 2, -h, w, h); cx.restore(); }   // y: its feet
function streetLife(dt, drop){
  if (gy() + drop > H + 40) return; const L = 2.5 * W / G.B, k = G.K * (G.mode === 'sky' ? 1.25 : 1);
  for (const o of WALK){ if (!CALM){ o.x = (o.x + o.v * dt / L + 1) % 1; o.p += dt * Math.abs(o.v) * (o.n === 'walker' || o.n === 'child' ? .55 : .3); } const legs = o.n === 'walker' || o.n === 'child', x = cxOf() + (o.x - .5) * L * G.K; if (x < -100 || x > W + 100) continue; sprite(LIFE[o.n], x, gy() + drop - o.f * k - Math.abs(Math.sin(o.p)) * (legs ? 1.8 : .7) * k, o.w * k, o.v < 0, legs ? Math.sin(o.p) * .035 : 0); }
}
function skyLife(dt){
  const eye = G.eye / (SH * G.K), size = lerp(.45, 1, clamp((G.q - .14) / .86, 0, 1)), st = 12.5 * lerp(.6, 1, size), L = 1.9 * W, at = h => gy() + (eye - h) * st;
  const ky = at(17) + Math.sin(cloud * .11) * 14 * size, kx = W * .2 + Math.sin(cloud * .07) * 34 * size; if (ky < H + 100 && LIFE.kite.naturalWidth){ cx.strokeStyle = '#ffffffb0'; cx.lineWidth = 1.3; cx.beginPath(); cx.moveTo(kx + 8 * size, ky - 34 * size); cx.quadraticCurveTo(kx - 10, lerp(ky, gy() + G.eye, .6), kx - 70 * size, gy() + G.eye); cx.stroke(); sprite(LIFE.kite, kx, ky, 74 * size, false, Math.sin(cloud * .13) * .16); }
  for (const o of FLY){
    if (!CALM){ const was = o.x; o.x += o.v * dt / L; if (o.x > 1 || o.x < 0){ o.x = (o.x + 1) % 1; o.h = o.lo + (o.hi - o.lo) * rnd(); } o.p += dt; }
    const w = o.w * size, x = (o.x - .5) * L + W / 2; let y = at(o.h), n = o.n, a = 0; if (n === 'bird'){ const glide = Math.sin(o.p * .7) > .55; n = glide || Math.sin(o.p * 11) > 0 ? 'bird-up' : 'bird-down'; y += Math.sin(o.p * .9) * 10; if (glide) a = .06 * Math.sign(o.v); } else if (n === 'saucer'){ y += Math.sin(o.p * 1.9) * 26; a = Math.sin(o.p * 1.9) * .18; } else if (n === 'plane'){ y += Math.sin(o.p * .8) * 9; a = Math.cos(o.p * .8) * .05; } else { y += Math.sin(o.p * .5) * 9; a = Math.sin(o.p * .4) * .03; }
    if (y > -40 && y < H + 240 && x > -200 && x < W + 200) sprite(LIFE[n], x, y, w, o.v < 0 && o.n !== 'balloon', a);
  }
}
// the crane hangs over the middle of the tower, and the floor swings side to side under it
function crane(){
  const v = G.v, d = v.drop, t = G.t, cp = v.top; if (v.bits || v.roof || !cp) return; const hov = !v.hook && G.hov >= 0 ? t.hands[t.who][G.hov] : null, f = v.hook || hov, roof = v.asRoof && !!v.hook, last = t.floors[t.floors.length - 1], h = roof ? roofH(last) : f ? HT(f) : 40;
  if (v.sw){ let m = 1; if (v.sw.beat){ const n = Math.floor((v.ph + Math.PI / 2) / Math.PI), b = ((n % 3) + 3) % 3; m = b === 2 ? .62 : 1.28; if (n !== v.bn){ v.bn = n; if (b === 2) noise(.3, 95, .55, 'lowpass'); else { noise(.09, 260, .4, 'lowpass'); setTimeout(() => noise(.06, 420, .2, 'lowpass'), 110); } } } v.ph += v.sw.w * m * G.dt; } { const base = gy() + G.eye / G.K, to = Math.max(gy() + (98 - gy() - G.pan) / G.K, cp.y - 330) - base; G.jr = lerp(G.jr ?? to, to, Math.min(1, G.dt * 4)); G.jy = base + G.jr; }   /* the arm rides with the building, not the screen */ G.jx = lerp(G.jx || cp.x, cp.x, Math.min(1, G.dt * 6)); const mx = cxOf() - 270, jy = G.jy, o = d ? d.o : v.sw ? tbAt(v.sw, v.ph) : 0, x = cp.x + o * NP, by = cp.y - 40, hy = by - h - 22;
  cx.imageSmoothingQuality = 'high'; for (let y = jy - 6; y < gy() + (H - gy()) / G.K; y += 35) pic(PART.mast, mx - 17, y, 34, 35.5); pic(PART.weight, mx - 62, jy - 4, 46, 49); pic(PART.arm, mx - 64, jy - 26, 540, 47);
  // the cable, the hook, and whatever's on it
  const w = roof ? roofW(last) : f ? PX(f) : 0, a = d ? 0 : -o * .012, y = d ? by + 40 * (1 - d.y) : by, ex = f && !d ? x : cp.x, ey = f && !d ? hy : jy + 96, tilt = Math.atan2(cp.x - ex, ey - jy); cx.strokeStyle = '#4a4d50'; cx.lineWidth = 2.5;
  cx.beginPath(); for (const s of [-1, 1]){ cx.moveTo(cp.x + s * 9, jy + 14); cx.lineTo(ex + Math.sin(tilt) * 58 + s * 9, ey - Math.cos(tilt) * 58); } cx.stroke();
  if (f && !d){ const top = roof ? h * .96 : h, lx = w * (roof ? .3 : .42), c = Math.cos(a), sn = Math.sin(a); cx.beginPath(); for (const s of [-1, 1]){ cx.moveTo(x, hy - 6); cx.lineTo(x + s * lx * c + top * sn, y + s * lx * sn - top * c); } cx.stroke(); }
  if (f){ if (roof) roofAt({x, y, a}, 1, last); else block({x, y: y - h / 2, a}, {...f, by: t.who}, 1); }
  cx.save(); cx.translate(ex, ey); cx.rotate(tilt); pic(PART.hook, -11.5, -62, 23, 64); cx.restore(); if (!f) return;
  if (G.foe && v.hook){ const s = t.who ? G.foe.n : 'You'; cx.font = '600 18px Fredoka, Nunito, sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; const q = cx.measureText(s).width + 22; cx.fillStyle = t.who ? '#cf4b3d' : '#3f74ad'; cx.beginPath(); cx.roundRect(cp.x - q / 2, jy - 18, q, 28, 6); cx.fill(); cx.fillStyle = '#fff'; cx.fillText(s, cp.x, jy - 3); }
}
function frame(now){
  if ((TM && TM.covers()) || ST.covers()){ last = 0; return requestAnimationFrame(frame); }
  const dt = Math.min(.04, (now - (last || now)) / 1000); last = now; const R = devicePixelRatio || 1; if (cv.width !== Math.round(innerWidth * R) || cv.height !== Math.round(innerHeight * R)){ cv.width = Math.round(innerWidth * R); cv.height = Math.round(innerHeight * R); } W = innerWidth; H = innerHeight; cx.setTransform(R, 0, 0, R, 0, 0); scene(dt);
  if (G && G.t){
    G.time = (G.time || 0) + dt; G.dt = dt; const t = G.t;
    if (G.lobby){ const k = G.K; G.lobby.forEach((x, i) => {
      x.x = cxOf() + (W * (G.lv ? .895 : [.05, .15, .25, .35, .76, .85, .94][i]) - cxOf()) * G.q; tower(x.g, x.v, x.x, k, dt, G.eye); const top = x.v.bits ? gy() + G.eye - 60 : (x.v.top ? x.v.top.y : 0) - (x.v.roof ? 62 : 14) * k - 4; if (top < -20 || top > H + 20 || (G.q < .75 && Math.abs(mouse.x - x.x) > W * .045 * G.q)) return;   // zoomed out they'd run into each other, so only the one you point at
      const n = x.n.length > 13 ? x.n.slice(0, 12) + '…' : x.n; cx.font = '700 14px Fredoka, Nunito, sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; const w = Math.min(G.q < .75 ? 200 : W * .094, cx.measureText(n).width + 14); cx.fillStyle = '#fffdf6e6'; cx.beginPath(); cx.roundRect(x.x - w / 2, top - 20, w, 22, 6); cx.fill(); cx.fillStyle = '#24303a'; cx.fillText(n, x.x, top - 8, w - 8); }); }
    cx.save(); cx.translate(cxOf(), gy()); cx.scale(G.K, G.K); cx.translate(-cxOf(), -gy()); if (t.ledge) cliff(t, cxOf(), G.eye / G.K); tower(t, G.v, cxOf(), 1, dt, G.eye / G.K); fogBank(t, G.v, dt); crane(); cx.restore(); level();
    // a gust: pale streaks across the whole street
    if (G.gustN){ const N = G.gustN; N.k += dt / 1.3; if (N.k > 1) G.gustN = null; else { cx.lineCap = 'round'; for (let i = 0; i < 26; i++){ const q = clamp(N.k * 1.9 - (i * .37 % .9), 0, 1); if (q <= 0 || q >= 1) continue; const x = N.d > 0 ? q * (W + 400) - 300 : W + 300 - q * (W + 400), y = (i * 97.3) % (H - 90) + 20; cx.strokeStyle = `rgba(255,255,255,${.75 * Math.sin(q * Math.PI)})`; cx.lineWidth = 2 + i % 3; cx.beginPath(); cx.moveTo(x, y); cx.quadraticCurveTo(x + 90, y - 10 + i % 5 * 5, x + 130 + i % 4 * 40, y); cx.stroke(); } cx.lineCap = 'butt'; } }
    // snow: paper flakes coming down over everything
    if (G.snowN){ const N = G.snowN; N.k += dt / 2.1; if (N.k > 1) G.snowN = null; else { cx.fillStyle = '#fffdf6'; for (let i = 0; i < 90; i++){ const sp = .7 + i * .37 % .6, y = (N.k * 1.7 * sp - i * .013 % .5) * (H + 60) - 30; if (y < -20 || y > H) continue; const x = (i * 131.7 % 1 * W + i * 97.3 + Math.sin(N.k * 7 + i) * 22) % W; cx.globalAlpha = Math.min(1, (1 - N.k) * 4) * .9; cx.beginPath(); cx.arc(x, y, 2.5 + i % 4 * 1.3, 0, 7); cx.fill(); } cx.globalAlpha = 1; } }
    // a festival: paper confetti
    if (G.v.conf && G.v.top){ const C = G.v.conf; C.k += dt / 1.8; if (C.k > 1) G.v.conf = null; else { const c0 = cxOf(), y0 = gy() + (G.v.top.y - gy()) * G.K, pal = ['#d9584a', '#f6c750', '#5f9f62', '#6d8fb3', '#d670a0', '#e8793a']; for (let i = 0; i < 70; i++){ const an = -Math.PI * (.12 + i * .618 % .76), sp = 190 + i * 53 % 260, x = c0 + Math.cos(an) * sp * C.k * 1.5, y = y0 + Math.sin(an) * sp * C.k * 1.9 + 520 * C.k * C.k; cx.save(); cx.globalAlpha = Math.min(1, (1 - C.k) * 3); cx.translate(x, y); cx.rotate(C.k * 9 + i); cx.fillStyle = pal[i % 6]; cx.fillRect(-5, -3.5 * Math.abs(Math.cos(C.k * 12 + i)), 10, 7 * Math.abs(Math.cos(C.k * 12 + i)) + 1); cx.restore(); } } }
    if (G.note && G.v.top){ const N = G.note; N.at += dt; if (N.at > 1.8) G.note = null; else { cx.globalAlpha = Math.min(1, (1.8 - N.at) * 2); cx.font = '700 32px Fredoka, Nunito, sans-serif'; cx.textAlign = 'center'; cx.lineWidth = 9; cx.lineJoin = 'round'; cx.strokeStyle = '#e8793a'; const nx = cxOf(), ny = gy() + (G.v.top.y - gy()) * G.K + 80 - N.at * 24; cx.strokeText(N.s, nx, ny); cx.fillStyle = '#fff1cf'; cx.fillText(N.s, nx, ny); cx.globalAlpha = 1; } }
  }
  requestAnimationFrame(frame);
}
let last = 0;
function tween(ms, fn){ return new Promise(r => { const t0 = performance.now(), g = G; (function go(){ if (G !== g) return r(); const k = Math.min(1, (performance.now() - t0) / ms); fn(k); k < 1 ? requestAnimationFrame(go) : r(); })(); }); }
// where you are, for the music: the main menu, a map, or building (by how high you've got, or against somebody)
window.twPlace = () => TM && TM.covers() ? 'title' : ST.covers() ? 'map' : !G || !G.t ? 'title' : G.foe || (G.lv && G.lobby) ? 'battle' : (z => z > 2 ? 'night' : z > .8 ? 'sunset' : 'day')((G.cam / SH - 2) / 14);
window.TWT = {get G(){ return G; }, ST, start};
if (APP){ APP.at(''); new MutationObserver(() => APP.at(document.body.dataset.mode || '')).observe(document.body, {attributes: true, attributeFilter: ['data-mode']}); addEventListener('pointerdown', () => APP.touched(), true);
  addEventListener('keydown', e => { if (e.altKey && !e.ctrlKey && !e.metaKey && (e.code === 'KeyC' || e.code === 'KeyS')){ e.preventDefault(); APP.key(e.code); } if (e.key === 'Escape' && canPan() && !$('#over').classList.contains('on')){ e.preventDefault(); menu2(); } }); }
requestAnimationFrame(frame); menu();
}
