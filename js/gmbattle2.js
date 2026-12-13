/* ---------- Games: Battle & adventure, part 2 ----------
   Treasure hunt, Code breaker and Fossil dig: you against three other players for points, on a clock, with a live
   leaderboard across the top (the most points when time runs out wins). Dungeon run, Tower defense and Monster brawl:
   solo games where you see how far you get. All use the shared question panel from gmbattle.js. */

// the live leaderboard across the top of a points game
function gbLb(ps, unit){
  // with a big group: the top few, then you (with your place)
  const all = ps.slice().sort((a, b) => b.pts - a.pts), mi = all.findIndex(p => p.me), top = ps.length > 5 ? 3 : 4;
  const ord = all.slice(0, top).map((p, k) => ({p, k})); if (mi >= top) ord.push({p: all[mi], k: mi});
  return `<div class="gm-lb${ps.length > 5 ? ' big' : ''}">${ord.map(({p, k}) => `<div class="gm-lb-p${p.me ? ' me' : ''}"><span class="gm-lb-k">${k + 1}</span>${p.me ? myAvatar('gm-av') : `<button data-bot="${p.w}" class="gm-avb">${avatar(p.b, 'gm-av')}</button>`}<b>${p.me ? 'You' : esc(p.name)}</b><span class="gm-lb-v">${Math.round(p.pts).toLocaleString()}${unit ? ` <small>${unit}</small>` : ''}</span></div>`).join('')}${ps.length > 5 ? `<div class="gm-lb-n">${gmOrd(mi + 1)} of ${ps.length}</div>` : ''}</div>`;
}
const gbLbDraw = (S, ps, unit) => { const e = S.querySelector('#gbLb'); if (e) e.innerHTML = gbLb(ps, unit); };
// a points game: four players, a clock, and a finish that ranks everyone by points
function gbPointsGame(id, cfg){
  let R, S;
  const me = () => R.ps[0];
  function start(r, st){
    R = r; S = st; r.ps = [{me: true, name: 'You'}, ...gmBots((gmXopt(id, 'n') || 4) - 1)].map((p, k) => ({...p, k, pts: 0, last: null}));
    r.end = Date.now() + (r.len || 3) * 60000; r.stage = 'q';
    if (cfg.init) cfg.init(r, S);
    gbFrame(st, cfg.scene(r) + '<div id="gbLb"></div>', cfg.back, gbChip(gmClock((r.len || 3) * 60), 'left'));
    S.querySelector('.rc-top').classList.add('has-lb');
    gbLbDraw(S, r.ps, cfg.unit);
    // some games have you set something up first (like your password); the clock waits until you have
    if (cfg.setup){ r.stage = 'setup'; cfg.setup(r, S); return; }
    begin();
  }
  function begin(){
    const r = R; r.end = Date.now() + (r.len || 3) * 60000; ask();
    r.ps.forEach(p => { if (!p.me) gmLater(() => bot(p), gmBotDelay(p) + 1200); });
    gmEvery(() => { const R0 = R; if (R0.done) return; const left = Math.max(0, (R0.end - Date.now()) / 1000);
      if (R0.over) return; S.querySelector('#gbChips').innerHTML = gbChip(gmClock(left), 'left'); if (left) return;
      // time's up: no cut-off mid-question. Finish the question (and its pick) you're on, then the game ends
      R0.over = true; if ((R0.stage === 'q' && !R0.locked) || R0.stage === 'pick') S.querySelector('#gbChips').innerHTML = gbChip('Last', 'question'); else finish(); }, 250);
  }
  function ask(){ const r = R; if (r.done) return; if (r.over) return finish(); r.stage = 'q'; gbAsk(r, S); gbFeed(S, cfg.tip); if (cfg.meter) gbMeter(S, cfg.meter(r)); }
  function answer(i){
    const r = R; if (r.locked || r.done || r.stage !== 'q') return;
    const ok = gbMark(r, S, i);
    if (!ok){ gbFeed(S, gmFeedHtml(r.q, i) + (cfg.missNote ? ' ' + cfg.missNote : '')); gbNext(S); return; }
    r.stage = 'pick'; gmLater(() => { if (!R.done) cfg.pick(r, S, me(), done); }, 700);
    gbFeed(S, gmFeedHtml(r.q, i));
  }
  // after a pick: redraw, say what happened, and on to the next question
  function done(msg){ const r = R; if (r.done) return; gbLbDraw(S, r.ps, cfg.unit); gbFeed(S, msg); if (cfg.meter) gbMeter(S, cfg.meter(r)); r.stage = 'wait'; gmLater(() => { if (!R.done) ask(); }, 1600); }
  function bot(p){
    const r = R; if (r.done || r.over) return; if (!gbPaced(r, p)) return gmLater(() => bot(p), 600);
    if (Math.random() < p.acc){ let msg = cfg.botTurn(r, p, S); if (msg && r.ps.length > 4 && !/\byou\b/i.test(msg)) msg = ''; gbLbDraw(S, r.ps, cfg.unit); if (cfg.meter && r.stage !== 'pick') gbMeter(S, cfg.meter(r)); if (msg && cfg.fx) cfg.fx(S, msg); if (msg && r.stage !== 'pick') { const f = S.querySelector('#gbLog'); if (f) f.innerHTML = msg; } }
    gmLater(() => bot(p), gmBotDelay(p));
  }
  function act(a, el){ if (R.stage === 'setup' && cfg.setupAct){ cfg.setupAct(R, S, me(), a, el, begin); return; } if (R.stage === 'pick' && cfg.act) cfg.act(R, S, me(), a, el, done); }
  function finish(){
    const r = R; if (r.done) return; r.done = true;
    const ord = r.ps.slice().sort((a, b) => b.pts - a.pts), pl = ord.indexOf(me()) + 1;
    gmRec(id, x => { if (pl === 1) x.wins = (x.wins || 0) + 1; x.best = x.best ? Math.min(x.best, pl) : pl; x.top = Math.max(x.top || 0, Math.round(me().pts)); });
    gbResult(S, r, {medal: gmOrd(pl), cls: 'p' + pl, title: pl === 1 ? cfg.winTitle : `You came ${gmOrd(pl)}${r.ps.length > 4 ? ` of ${r.ps.length}` : ''}.`, sub: `${Math.round(me().pts).toLocaleString()} ${cfg.unit} · ${r.log.filter(l => l.ok).length} right out of ${r.log.length}`,
      list: ord.map((p, k) => ({...p, rank: k + 1, note: `${Math.round(p.pts).toLocaleString()} ${cfg.unit}`})).filter((p, k) => k < 10 || p.me), again: 'Play again'});
  }
  return {start, answer, act, next: ask};
}
const gbPick = (S, html) => { S.querySelector('#gbAns').innerHTML = `<div class="gb-picks">${html}</div>`; };
const gbOthers = r => r.ps.filter(p => !p.me);
// who you can steal from, hack or inspect: everyone in a small game, the top 6 in a big one
const gbTargets = r => gbOthers(r).slice().sort((a, b) => b.pts - a.pts).slice(0, 6);
const gbRich = r => gbOthers(r).slice().sort((a, b) => b.pts - a.pts)[0];

/* ---- Treasure hunt's chests: what can be buried on the island, how likely each is, and what it does ---- */
const GB_CHESTS = [
  {w: 30, t: 'gold', ic: 'coins', name: 'Gold!', tone: 'good', f: (r, p) => { const g = gbRand(10, 40) * 5; p.pts += g; return `found <b>${g} gold</b>`; }},
  {w: 12, t: 'big', ic: 'pile', name: 'Jackpot!', tone: 'gold', big: true, f: (r, p) => { const g = gbRand(60, 100) * 5; p.pts += g; return `found a <b>huge pile: ${g} gold</b>!`; }},
  {w: 12, t: 'x2', ic: 'x2', name: 'Double gold!', tone: 'good', big: true, f: (r, p) => { const g = p.pts; p.pts *= 2; return g ? `<b>doubled</b> their gold (+${Math.round(g)})` : 'found a doubler… but had nothing to double'; }},
  {w: 12, t: 'lose', ic: 'crab', name: 'Crab attack!', tone: 'bad', f: (r, p) => { const g = Math.round(p.pts * .25); p.pts -= g; return `was <b>robbed by a crab: −${g} gold</b>`; }},
  {w: 14, t: 'steal', ic: 'hand', name: 'Steal!', tone: 'gold', big: true, f: (r, p, v) => { v = v || r.ps.filter(q => q !== p).sort((a, b) => b.pts - a.pts)[0]; const g = Math.round(v.pts * .2); v.pts -= g; p.pts += g; return `<b>stole ${g} gold</b> from ${v.me ? 'you' : esc(v.name)}`; }, pick: true},
  {w: 6, t: 'swap', ic: 'swap', name: 'Swap!', tone: 'info', big: true, f: (r, p, v) => { v = v || r.ps.filter(q => q !== p).sort((a, b) => b.pts - a.pts)[0]; const a = p.pts; p.pts = v.pts; v.pts = a; return `<b>swapped gold</b> with ${v.me ? 'you' : esc(v.name)}`; }, pick: true},
  {w: 8, t: 'none', ic: 'empty', name: 'Empty chest', tone: 'info', f: () => 'found <b>an empty chest</b>'}];
const gbChest = () => { const tot = GB_CHESTS.reduce((n, c) => n + c.w, 0); let x = Math.random() * tot; return GB_CHESTS.find(c => (x -= c.w) < 0) || GB_CHESTS[0]; };
/* ---- Treasure hunt: everyone digs on the same island. Each hole shows how many steps away the X is, a few holes
   hide chests (gold, a doubler, a crab, a steal or a swap), and whoever digs up the X takes the big treasure. ---- */
const GB_TH_C = 8, GB_TH_R = 5;
const gbThD = (i, j) => Math.abs(i % GB_TH_C - j % GB_TH_C) + Math.abs(Math.floor(i / GB_TH_C) - Math.floor(j / GB_TH_C));
// a fresh island: one X, five buried chests (never the jackpot pile, that's the X's job), sand everywhere else
function gbIsland(n){
  const N = GB_TH_C * GB_TH_R, ids = gmShuffle(Array.from({length: N}, (_, k) => k)), x = ids[0], chests = new Set(ids.slice(1, 6));
  const pool = GB_CHESTS.filter(c => c.t !== 'big'), tot = pool.reduce((s, c) => s + c.w, 0);
  const pickC = () => { let v = Math.random() * tot; return pool.find(c => (v -= c.w) < 0) || pool[0]; };
  return {n, x, clue: null, t: Array.from({length: N}, (_, k) => k === x ? {k: 'x'} : chests.has(k) ? {k: 'chest', c: pickC()} : {k: 'sand'})};
}
const gbThClue = c => c.row != null ? `row ${'ABCDE'[c.row]}` : `column ${c.col + 1}`;
const gbThHot = d => d === 1 ? 'The X is <b>1 step away</b>. Red hot!' : `The X is <b>${d} steps away</b>.${d === 2 ? ' Getting warm.' : d >= 6 ? ' Cold.' : ''}`;
// dig one spot for a player; returns what they found (and starts a new island when it's the X)
function gbThDig(r, p, i){
  const isl = r.isl, t = isl.t[i]; t.dug = true; t.by = p.me ? 'You' : p.name;
  if (t.k === 'x'){ const g = gbRand(50, 80) * 5 + 50 * Math.min(isl.n - 1, 4); p.pts += g; r.isl = gbIsland(isl.n + 1); return {k: 'x', g, n: isl.n}; }
  if (t.k === 'sand'){ t.d = gbThD(i, isl.x); p.pts += 10; return {k: 'sand', g: 10, d: t.d}; }
  return {k: 'chest', c: t.c};
}
// the island map: an 8 by 5 grid. Dug holes show their distance (warm colors are close); open spots are buttons when it's your dig
function gbThMap(r, S, live){
  const isl = r.isl, c = isl.clue, a = S.querySelector('#gbAns'); if (!a) return;
  const inClue = i => c && (c.row != null ? Math.floor(i / GB_TH_C) === c.row : i % GB_TH_C === c.col);
  a.innerHTML = `<div class="th-wrap" id="thMap"><div class="th-head"><b>Island ${isl.n}</b><span>${live ? `${r.digs} dig${r.digs === 1 ? '' : 's'} left` : 'Waiting'}${c ? ` · Map scrap: the X is in ${gbThClue(c)}` : ''}</span></div>
    <div class="th-grid" style="--cols:${GB_TH_C}">${isl.t.map((t, i) => { const lab = `${'ABCDE'[Math.floor(i / GB_TH_C)]}${i % GB_TH_C + 1}`;
      if (!t.dug) return `<button class="th-t${inClue(i) ? ' hint' : ''}" ${live ? `data-gb="t${i}"` : 'disabled'} aria-label="Dig at ${lab}"><small>${lab}</small></button>`;
      const who = t.by === 'You' ? 'you' : esc(t.by);
      if (t.k === 'sand') return `<span class="th-t dug h${Math.min(t.d, 5)}" title="${lab}, dug by ${who}: ${t.d} steps from the X"><b>${t.d}</b><small>${t.by === 'You' ? 'you' : esc(t.by.slice(0, 6))}</small></span>`;
      return `<span class="th-t dug ch" title="${lab}, dug by ${who}: a chest">${gmIc(t.c.ic)}<small>${t.by === 'You' ? 'you' : esc(t.by.slice(0, 6))}</small></span>`; }).join('')}</div>
    <div class="th-key"><span class="th-sw h1"></span>1 step <span class="th-sw h3"></span>3 <span class="th-sw h5"></span>5 or more · Numbers count steps across and up or down to the X.</div></div>`;
}
GB['treasure-hunt'] = gbPointsGame('treasure-hunt', {
  back: '← Back to the boat', unit: 'gold', winTitle: 'Richest pirate on the island!',
  tip: 'Answer right to dig on the island. Each hole tells you how many steps away the X is. Find the X for the big treasure.',
  scene: () => { const anim = gbMot(), O = '#3b200c';
    const palm = (x, y, sc, k) => `<g transform="translate(${x} ${y}) scale(${sc})"><path d="M0 0 Q14 -70 -4 -170" stroke="#7a4a24" stroke-width="16" fill="none" stroke-linecap="round"/><path d="M0 0 Q14 -70 -4 -170" stroke="#a06a3a" stroke-width="16" stroke-dasharray="4 14" fill="none"/>
      <g transform="translate(-4 -170)"><g>${anim ? `<animateTransform attributeName="transform" type="rotate" values="-3;3;-3" dur="${4 + k}s" repeatCount="indefinite"/>` : ''}${[[-80, 10], [-50, -36], [0, -50], [50, -34], [84, 14], [-26, 30], [30, 30]].map(([dx, dy]) => `<path d="M0 0 Q${dx * .5} ${dy - 34} ${dx} ${dy}" stroke="#2f8a3a" stroke-width="16" fill="none" stroke-linecap="round"/><path d="M0 0 Q${dx * .5} ${dy - 34} ${dx} ${dy}" stroke="#5cbf4a" stroke-width="5" fill="none" stroke-linecap="round"/>`).join('')}<circle cx="-8" cy="8" r="9" fill="#6b4a2a"/><circle cx="8" cy="10" r="9" fill="#5a3a1a"/><circle cx="0" cy="18" r="8" fill="#6b4a2a"/></g></g></g>`;
    const crab = (x, y, k) => `<g transform="translate(${x} ${y})"><g>${anim ? `<animateTransform attributeName="transform" type="translate" values="0 0;24 0;0 0" dur="${5 + k}s" repeatCount="indefinite"/>` : ''}<path d="M-16 4 l-10 8 M-12 8 l-6 10 M16 4 l10 8 M12 8 l6 10" stroke="#b3362f" stroke-width="3" stroke-linecap="round"/><ellipse cx="0" cy="0" rx="18" ry="11" fill="#e5483b" stroke="#7a1f18" stroke-width="2.5"/><path d="M-12 -6 l-10 -12 M12 -6 l10 -12" stroke="#b3362f" stroke-width="3"/><circle cx="-24" cy="-20" r="6" fill="#e5483b" stroke="#7a1f18" stroke-width="2"/><circle cx="24" cy="-20" r="6" fill="#e5483b" stroke="#7a1f18" stroke-width="2"/><circle cx="-5" cy="-12" r="3" fill="#fff" stroke="#000" stroke-width="1.5"/><circle cx="5" cy="-12" r="3" fill="#fff" stroke="#000" stroke-width="1.5"/></g></g>`;
    return `<svg class="rc-scene" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="thSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5ec4f2"/><stop offset="1" stop-color="#c8efff"/></linearGradient><linearGradient id="thSea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1e9ac4"/><stop offset="1" stop-color="#4fd2e0"/></linearGradient><linearGradient id="thSand" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6dfaa"/><stop offset="1" stop-color="#e8c47e"/></linearGradient></defs>
    <rect width="1440" height="420" fill="url(#thSky)"/><circle cx="1180" cy="84" r="46" fill="#fff6b0"/><circle cx="1180" cy="84" r="70" fill="#fff6b0" opacity=".3"/>
    <g fill="#fff" opacity=".9">${anim ? '<animateTransform attributeName="transform" type="translate" values="0 0;60 0;0 0" dur="40s" repeatCount="indefinite"/>' : ''}<ellipse cx="300" cy="70" rx="70" ry="20"/><ellipse cx="340" cy="56" rx="44" ry="22"/><ellipse cx="820" cy="96" rx="80" ry="18"/><ellipse cx="860" cy="82" rx="40" ry="18"/></g>
    <rect y="168" width="1440" height="100" fill="url(#thSea)"/>
    <path d="M940 172 Q980 140 1020 150 Q1050 128 1090 160 Q1110 166 1130 172Z" fill="#4a9a6a"/><path d="M1010 150 q-2 -16 8 -26 M1006 138 q10 -8 20 -4" stroke="#2a6a3a" stroke-width="3" fill="none"/>
    <g transform="translate(560 168)"><g>${anim ? '<animateTransform attributeName="transform" type="rotate" values="-2;2;-2" dur="5s" repeatCount="indefinite"/>' : ''}<path d="M-50 0 H50 L40 14 H-42Z" fill="#5a3a1a"/><path d="M-6 0 V-58 M20 0 V-40" stroke="#5a3a1a" stroke-width="3"/><path d="M-30 -52 Q-6 -46 16 -52 V-12 Q-6 -16 -30 -12Z" fill="#f4ecd8"/><path d="M22 -38 Q34 -34 44 -38 V-10 Q34 -12 22 -10Z" fill="#f4ecd8"/><path d="M-6 -58 L12 -64 L-6 -70Z" fill="#1f1f24"/></g></g>
    <g stroke="#fff" stroke-width="3" fill="none" opacity=".6" stroke-linecap="round">${anim ? '<animateTransform attributeName="transform" type="translate" values="0 0;-30 0;0 0" dur="6s" repeatCount="indefinite"/>' : ''}<path d="M80 200 q12 -5 24 0 M300 230 q14 -5 28 0 M760 214 q12 -5 24 0 M1240 230 q14 -5 28 0 M1340 196 q12 -5 24 0"/></g>
    <path d="M0 252 Q360 228 720 250 T1440 244 V420 H0Z" fill="url(#thSand)"/>
    <path d="M0 252 Q360 228 720 250 T1440 244 V262 Q1080 254 720 268 T0 268Z" fill="#fff" opacity=".7">${anim ? '<animate attributeName="opacity" values=".7;.35;.7" dur="3.5s" repeatCount="indefinite"/>' : ''}</path>
    <g fill="#d9b36a" opacity=".6">${Array.from({length: 40}, (_, k) => `<circle cx="${(k * 151) % 1440}" cy="${290 + (k * 53) % 120}" r="2"/>`).join('')}</g>
    ${palm(110, 300, 1.1, 0)}${palm(1330, 290, 1.05, 1)}${palm(240, 280, .7, 2)}
    <g transform="translate(260 372)"><path d="M-22 -22 L22 22 M22 -22 L-22 22" stroke="#c0392b" stroke-width="9" stroke-linecap="round"/></g>
    <g transform="translate(1210 360) rotate(18)"><rect x="-4" y="-80" width="8" height="70" rx="3" fill="#8a5a2a" stroke="${O}" stroke-width="2"/><path d="M-16 -12 H16 L12 18 Q0 28 -12 18Z" fill="#9aa3ad" stroke="#4a525c" stroke-width="3"/></g>
    <g transform="translate(1110 320)"><path d="M-16 20 Q-20 -6 0 -10 Q20 -6 16 20Z" fill="#8a5a2a" stroke="${O}" stroke-width="3"/><ellipse cx="0" cy="-10" rx="16" ry="5" fill="#5a3a1a"/><circle cx="-6" cy="-14" r="5" fill="#ffd34d" stroke="#b08a1a" stroke-width="1.5"/><circle cx="6" cy="-16" r="5" fill="#ffd34d" stroke="#b08a1a" stroke-width="1.5"/></g>
    <g transform="translate(1324 140)"><path d="M0 0 Q-14 -6 -10 -26 Q-2 -40 10 -30 Q18 -18 10 0Z" fill="#e5383b" stroke="#7a1f18" stroke-width="2.5"/><path d="M-6 -4 Q-20 8 -14 24 L-2 4Z" fill="#2f7de1"/><path d="M8 -28 Q18 -28 16 -20 Q12 -22 8 -22Z" fill="#ffd34d" stroke="#7a5a1a" stroke-width="1.5"/><circle cx="2" cy="-28" r="2.5" fill="#000"/><path d="M-4 0 L-8 8 M4 0 L6 8" stroke="#7a5a1a" stroke-width="2"/></g>
    ${crab(360, 300, 0)}${crab(1060, 392, 1)}
    <g fill="#f7b6c8" stroke="#c46a84" stroke-width="2"><path d="M620 396 q10 -14 20 0 q-10 6 -20 0Z"/><path d="M860 290 q8 -12 16 0 q-8 5 -16 0Z"/></g>
    <g transform="translate(140 384)"><path d="M0 0 L8 -10 L4 -2 L14 -6 L6 2 L16 4 L4 4 L6 14 L0 4 L-6 14 L-4 4 L-16 4 L-6 2 L-14 -6 L-4 -2 L-8 -10Z" fill="#f28a2e" stroke="#a04a10" stroke-width="2"/></g>
    </svg>`; },
  init: r => { r.isl = gbIsland(1); r.rights = 0; r.digs = 0; },
  pick: (r, S, me, done) => {
    r.rights++;
    // three right in a row: two digs. Every fourth right answer: a map scrap that tells you the X's row or column
    let s = 0; for (let k = r.log.length - 1; k >= 0 && r.log[k].ok; k--) s++;
    r.digs = s && s % 3 === 0 ? 2 : 1;
    let note = r.digs > 1 ? 'Three in a row: <b>two digs</b>! ' : '';
    if (r.rights % 4 === 0 && !r.isl.clue){ const x = r.isl.x; r.isl.clue = r.rights % 8 ? {row: Math.floor(x / GB_TH_C)} : {col: x % GB_TH_C}; note += `You found a <b>map scrap</b>: the X is in ${gbThClue(r.isl.clue)}. `; }
    gbThMap(r, S, true); gbFeed(S, note + '<b>Pick a spot to dig.</b> Each hole tells you how many steps away the X is.');
  },
  act: (r, S, me, a, el, done) => {
    if (a[0] === 't'){
      const i = +a.slice(1), t = r.isl.t[i]; if (r.opening || !t || t.dug || r.digs < 1) return;
      r.digs--; const res = gbThDig(r, me, i), more = r.digs > 0;
      if (res.k === 'x'){ r.digs = 0;
        gmEvent(S, {icon: 'pile', kicker: `Island ${res.n}`, title: 'X marks the spot!', tone: 'gold', text: `You dug up the big treasure: <b>+${res.g} gold</b>. A new island rises from the sea.`, ms: 1900});
        return done(`You found the X: <b>+${res.g} gold</b>! On to island ${r.isl.n}.`); }
      if (res.k === 'sand'){ gbThMap(r, S, more); const m = `You dug up <b>${res.g} gold</b>. ${gbThHot(res.d)}`;
        return more ? gbFeed(S, m + ' <b>Dig once more.</b>') : done(m); }
      // a chest: open it (steal and swap let you choose who)
      const c = res.c;
      if (c.pick && gbOthers(r).some(p => p.pts > 0)){
        r.chest = c; r.opening = true;
        gmEvent(S, {icon: c.ic, kicker: 'A buried chest', title: c.name, text: c.t === 'swap' ? 'Trade all your gold with another player.' : 'Take 20% of another player’s gold.', tone: c.tone, ms: 1400, after: () => { r.opening = false;
          gbPick(S, gbTargets(r).map(p => `<button class="rc-a gb-pick" data-gb="v${p.k}"><span class="rc-k">${c.t === 'swap' ? '⇄' : '✋'}</span><span>${esc(p.name)} · ${Math.round(p.pts)} gold</span></button>`).join(''));
          gbFeed(S, `<b>${c.t === 'swap' ? 'Swap gold with' : 'Steal 20% from'} who?</b>`); }});
        return; }
      const b = me.pts, msg = c.f(r, me), d = Math.round(me.pts - b);
      gmEvent(S, {icon: c.ic, kicker: 'A buried chest', title: c.name, tone: c.tone, text: c.t === 'none' ? 'Nothing inside but sand.' : c.t === 'lose' ? `A crab scuttled off with <b>${-d} gold</b>.` : c.t === 'x2' && !d ? 'But you had nothing to double yet.' : c.pick && !d ? 'But nobody has any gold yet.' : `<b>+${d} gold</b>`, ms: 1500});
      if (more){ gbThMap(r, S, true); gbFeed(S, `You ${msg}. <b>Dig once more.</b>`); } else done(`You ${msg}.`);
    } else if (a[0] === 'v' && r.chest){
      const v = r.ps[+a.slice(1)], c = r.chest, b = me.pts; r.chest = null; const msg = c.f(r, me, v), d = Math.round(me.pts - b);
      gmEvent(S, {icon: c.ic, title: c.t === 'swap' ? 'Swapped!' : 'Stolen!', tone: d >= 0 ? 'good' : 'bad', text: c.t === 'swap' ? `You traded gold with ${esc(v.name)}: <b>${d >= 0 ? '+' : '−'}${Math.abs(d)} gold</b>.` : `You took <b>${d} gold</b> from ${esc(v.name)}.`, ms: 1500});
      if (r.digs > 0){ gbThMap(r, S, true); gbFeed(S, `You ${msg}. <b>Dig once more.</b>`); } else done(`You ${msg}.`);
    }
  },
  botTurn: (r, p, S) => {
    const me = r.ps[0];
    // in a big group not everyone digs on the island at once; the rest pick up loose gold on the beach
    if (Math.random() > Math.min(1, 3 / Math.max(1, r.ps.length - 1))){ p.pts += gbRand(2, 6) * 5; return ''; }
    const open = r.isl.t.map((t, i) => i).filter(i => !r.isl.t[i].dug);
    const fit = open.filter(i => r.isl.t.every((t, j) => !t.dug || t.k !== 'sand' || gbThD(i, j) === t.d));
    const pool = fit.length && Math.random() < .4 ? fit : open, i = pool[Math.floor(Math.random() * pool.length)];
    const b = me.pts, res = gbThDig(r, p, i), msg = res.k === 'chest' ? `${esc(p.name)} ${res.c.f(r, p)}.` : '', d = Math.round(me.pts - b);
    if (r.stage === 'pick' && S.querySelector('#thMap')) gbThMap(r, S, r.digs > 0 && !r.chest);
    if (res.k === 'x'){ gmToast(S, {icon: 'pile', html: `<b>${esc(p.name)}</b> found the X: +${res.g} gold. A new island appears.`, tone: 'gold'}); return `${esc(p.name)} found the X (+${res.g} gold). You’re on island ${r.isl.n} now.`; }
    if (res.k !== 'chest') return '';
    const c = res.c;
    if (d) gmEvent(S, {icon: c.ic, kicker: esc(p.name), title: c.t === 'swap' ? 'Swapped with you!' : 'Stole from you!', tone: d > 0 ? 'good' : 'bad', text: c.t === 'swap' ? `${esc(p.name)} dug up a swap chest and traded gold with you: <b>${d > 0 ? '+' : '−'}${Math.abs(d)} gold</b>.` : `${esc(p.name)} dug up a thief’s chest and took <b>${-d} gold</b> from you.`, ms: 1700});
    return d ? msg : '';
  },
  fx: (S, msg) => { const f = S.querySelector('#gbFeed'); if (f && !S.querySelector('.gb-pick, .th-t[data-gb]:not(:disabled)')) f.innerHTML = msg; },
  meter: r => `<span>Your gold</span><b class="gb-big">${Math.round(r.ps[0].pts).toLocaleString()}</b><span>Island ${r.isl.n} · ${r.isl.t.filter(t => t.dug).length} of ${r.isl.t.length} dug</span>`,
});

/* ---- Code breaker: a hacker's den. Right answers mine coins, or hack another player by guessing their password ---- */
const gbStrong = w => !!w && w.length >= 8 && /\d/.test(w);
// a fresh password no one else in the game is using: a plain word, or a long word with two digits (strong)
function gbNewPw(r, strong){ const used = new Set(r.ps.map(p => (p.pw || '').replace(/\d+$/, ''))), pool = gmShuffle(GB_PW.filter(w => !/\d/.test(w) && !used.has(w) && (!strong || w.length >= 6))); return pool[0] + (strong ? gbRand(10, 99) : ''); }
// the list a hacker picks from: the real password and look-alikes of the same shape (four for a strong one)
function gbLineup(r, pw){ const dig = /\d/.test(pw), long = pw.replace(/\d+$/, '').length >= 6, used = new Set(r.ps.map(p => (p.pw || '').replace(/\d+$/, ''))),
  base = gmShuffle(GB_PW.filter(w => !/\d/.test(w) && !used.has(w) && (!long || w.length >= 6))); return gmShuffle([pw, ...base.slice(0, gbStrong(pw) ? 3 : 2).map(w => dig ? w + gbRand(10, 99) : w)]); }
const GB_PW = ['sunset', 'harbor', 'glacier', 'ripple', 'thunder', 'pebble', 'comet', 'willow', 'saffron', 'atlas', 'kiwi', 'drift', 'canyon', 'ember9', 'nimbus', 'oasis', 'piano', 'rocket', 'sparrow', 'tango', 'bluefish', 'nebula42', 'ember', 'quasar', 'mango', 'pixel', 'lantern', 'zebra7', 'orbit', 'cobalt', 'meadow', 'tundra', 'falcon', 'velvet', 'circuit', 'maple'];
GB['code-breaker'] = gbPointsGame('code-breaker', {
  back: '> logout', unit: 'coins', winTitle: 'Top hacker!',
  tip: 'Answer right, then mine coins or try to hack another player by guessing their password (it steals 25% of their coins).',
  // half the other players use a strong password (a word and two digits)
  init: r => { r.ps.forEach(p => { p.pw = gbNewPw(r, !p.me && Math.random() < .5); }); r.lineups = {}; },
  setup: (r, S) => {
    const used = new Set(r.ps.map(p => p.pw.replace(/\d+$/, ''))), words = gmShuffle(GB_PW.filter(w => !/\d/.test(w) && !used.has(w)));
    const longw = words.filter(w => w.length >= 6), shortw = words.filter(w => w.length < 6 || !longw.slice(0, 2).includes(w));
    r.pwChoices = [shortw[0], shortw[1], longw[0] + gbRand(10, 99), longw[1] + gbRand(10, 99)];
    S.querySelector('#gbTag').textContent = 'Before you start'; S.querySelector('#gbQt').textContent = 'Pick your secret password. The other players will try to guess it to steal your coins.';
    S.querySelector('#gbAns').innerHTML = `<div class="gb-picks">${r.pwChoices.map((w, k) => `<button class="rc-a gb-pick" data-gb="p${k}"><span class="rc-k">${gbStrong(w) ? '🔒' : '·'}</span><span>${esc(w)} <small>${gbStrong(w) ? 'strong' : 'weak'}</small></span></button>`).join('')}
      <div class="cb-own"><input id="cbPwIn" maxlength="12" placeholder="Or type your own" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Your own password"><button class="rc-a gb-pick" data-gb="own"><span>Use mine</span></button></div></div>`;
    const inp = S.querySelector('#cbPwIn'); inp.addEventListener('keydown', e => { if (e.key === 'Enter'){ e.preventDefault(); S.querySelector('[data-gb="own"]').click(); } });
    gbFeed(S, 'A strong password (8 or more letters and numbers, with at least one number) is much harder to hack.');
  },
  setupAct: (r, S, me, a, el, begin) => {
    let w = a === 'own' ? (S.querySelector('#cbPwIn').value || '').toLowerCase().replace(/[^a-z0-9]/g, '') : r.pwChoices[+a.slice(1)];
    if (!w || w.length < 3){ gbFeed(S, '<b class="rc-bad">Use at least 3 letters or numbers.</b>'); return; }
    if (r.ps.some(p => !p.me && p.pw === w)) w += gbRand(1, 9);
    me.pw = w; const t = S.querySelector('#cbMyPw'); if (t) t.textContent = w; gbMeter(S, '');
    gbFeed(S, `Your password is <b>${esc(w)}</b>${gbStrong(w) ? ', a strong one' : ''}. Go!`); begin();
  },
  scene: r => { const anim = gbMot(), M = 'JetBrains Mono, monospace';
    const blink = (d, b) => anim ? `<animate attributeName="opacity" values="1;.2;1" dur="${d}s" begin="${b}s" repeatCount="indefinite"/>` : '';
    const rack = x => `<g transform="translate(${x} 70)"><rect x="0" y="0" width="150" height="300" rx="6" fill="#141a22" stroke="#05070a" stroke-width="4"/>${Array.from({length: 9}, (_, k) => `<rect x="10" y="${12 + k * 31}" width="130" height="24" rx="3" fill="#1e2632" stroke="#0a0e14" stroke-width="2"/><path d="M20 ${18 + k * 31} h60 M20 ${24 + k * 31} h60 M20 ${30 + k * 31} h60" stroke="#0e131a" stroke-width="2"/>${[100, 114, 128].map((lx, j) => `<circle cx="${lx}" cy="${24 + k * 31}" r="3.5" fill="${['#3fff7a', '#ffd34d', '#3fb8ff'][(k + j) % 3]}">${blink(.6 + ((k * 3 + j) % 5) * .35, (k + j) * .2)}</circle>`).join('')}`).join('')}</g>`;
    const side = (x, y, w, h, inner) => `<g transform="translate(${x} ${y})"><rect x="0" y="0" width="${w}" height="${h}" rx="8" fill="#0a0f0c" stroke="#2a3340" stroke-width="6"/><rect x="${w / 2 - 8}" y="${h}" width="16" height="30" fill="#2a3340"/><rect x="${w / 2 - 40}" y="${h + 28}" width="80" height="8" rx="3" fill="#2a3340"/>${inner}</g>`;
    const bars = Array.from({length: 8}, (_, k) => `<rect x="${16 + k * 18}" y="${100 - (20 + (k * 37) % 60)}" width="12" height="${20 + (k * 37) % 60}" fill="#3fb8ff" opacity=".8"/>`).join('');
    return `<svg class="rc-scene" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><radialGradient id="cbGlow" cx=".5" cy=".5" r=".6"><stop offset="0" stop-color="#1f6a3a" stop-opacity=".55"/><stop offset="1" stop-color="#050b07" stop-opacity="0"/></radialGradient><linearGradient id="cbWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1018"/><stop offset="1" stop-color="#121a24"/></linearGradient></defs>
    <rect width="1440" height="420" fill="url(#cbWall)"/>
    <g transform="translate(1200 40)"><rect x="0" y="0" width="200" height="150" fill="#1a1440" stroke="#05070a" stroke-width="6"/>${[[14, 60, 30, 90], [50, 30, 26, 120], [82, 80, 34, 70], [122, 46, 30, 104], [158, 70, 30, 80]].map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#241c5a"/>${Array.from({length: 4}, (_, j) => `<rect x="${x + 6 + (j % 2) * 12}" y="${y + 10 + Math.floor(j / 2) * 18}" width="6" height="8" fill="${j % 3 ? '#ff5ac8' : '#3fe0ff'}" opacity=".8"/>`).join('')}`).join('')}<path d="M100 0 V150 M0 75 H200" stroke="#05070a" stroke-width="6"/><circle cx="170" cy="26" r="12" fill="#e9e4ff" opacity=".8"/></g>
    ${rack(20)}${rack(180)}
    <path d="M40 370 Q120 400 260 380 T480 396" stroke="#0e131a" stroke-width="8" fill="none"/><path d="M1000 380 Q1100 410 1200 392" stroke="#0e131a" stroke-width="8" fill="none"/>
    <ellipse cx="720" cy="205" rx="560" ry="230" fill="url(#cbGlow)"/>
    ${side(1110, 210, 200, 120, `<rect x="12" y="12" width="176" height="96" fill="#07131f"/><g transform="translate(12 12)">${bars}</g><path d="M24 40 L60 26 L96 50 L130 20 L176 34" stroke="#ffd34d" stroke-width="3" fill="none"/>`)}
    <g transform="translate(720 364) scale(.92) translate(-720 -364)">
    <rect x="356" y="46" width="728" height="318" rx="18" fill="#1d242e" stroke="#05070a" stroke-width="5"/><rect x="370" y="60" width="700" height="290" rx="10" fill="#0b1a10" stroke="#3fff7a" stroke-width="3"/>
    <g opacity=".12" fill="#3fff7a">${Array.from({length: 24}, (_, k) => `<rect x="372" y="${96 + k * 10.5}" width="696" height="2"/>`).join('')}</g>
    <rect x="370" y="60" width="700" height="34" rx="10" fill="#123020"/><circle cx="396" cy="77" r="7" fill="#e5383b"/><circle cx="418" cy="77" r="7" fill="#ffd34d"/><circle cx="440" cy="77" r="7" fill="#3fbf6a"/><text x="720" y="83" text-anchor="middle" font-family="${M}" font-size="16" fill="#6fdc94">root@den: ~</text>
    <text x="400" y="140" font-family="${M}" font-size="22" fill="#3fff7a">$ whoami</text><text x="400" y="176" font-family="${M}" font-size="22" fill="#bfffd0">you · password: <tspan fill="#ffd34d" id="cbMyPw">${esc(r.ps[0].pw)}</tspan></text>
    <text x="400" y="230" font-family="${M}" font-size="22" fill="#3fff7a" id="cbLine">$ mine --coins</text><text x="400" y="266" font-family="${M}" font-size="22" fill="#bfffd0" id="cbOut">waiting for a right answer_</text>
    <rect x="400" y="290" width="14" height="24" fill="#3fff7a">${blink(1, 0)}</rect>
    <g transform="translate(980 290)"><circle r="26" fill="none" stroke="#1f6a3a" stroke-width="4"/><path d="M0 -26 A26 26 0 0 1 26 0" stroke="#3fff7a" stroke-width="4" fill="none">${anim ? '<animateTransform attributeName="transform" type="rotate" values="0;360" dur="2s" repeatCount="indefinite"/>' : ''}</path></g></g>
    <rect x="690" y="364" width="60" height="16" fill="#2a3340"/>
    <path d="M0 384 H1440 V420 H0Z" fill="#1a1410"/><path d="M0 384 H1440" stroke="#3a2a20" stroke-width="5"/>
    <g transform="translate(520 382)"><path d="M0 0 L20 -14 H380 L400 0Z" fill="#2a3340" stroke="#05070a" stroke-width="3"/>${Array.from({length: 3}, (_, row) => Array.from({length: 16}, (_, k) => `<rect x="${30 + k * 21 + row * 5}" y="${-12 + row * 4}" width="16" height="3" fill="#3fff7a" opacity="${.25 + ((k + row) % 3) * .15}"/>`).join('')).join('')}</g>
    <g transform="translate(1000 370)"><rect x="-18" y="-28" width="36" height="40" rx="5" fill="#e5383b" stroke="#05070a" stroke-width="3"/><path d="M18 -18 q14 0 14 12 q0 10 -14 10" stroke="#05070a" stroke-width="5" fill="none"/>${anim ? '<path d="M-6 -34 q-6 -10 0 -20 M6 -34 q-6 -10 0 -20" stroke="#8a96a4" stroke-width="3" fill="none" opacity=".6"><animate attributeName="opacity" values=".6;0;.6" dur="3s" repeatCount="indefinite"/></path>' : ''}</g>
    <g transform="translate(420 372)"><ellipse cx="0" cy="6" rx="24" ry="8" fill="#2a3340"/><path d="M-6 0 Q0 -8 6 0" stroke="#3fb8ff" stroke-width="3" fill="none"/></g></svg>`; },
  pick: (r, S) => gbPick(S, `<button class="rc-a gb-pick" data-gb="mine"><span class="rc-k">$</span><span>Mine coins</span></button>${gbTargets(r).map(p => `<button class="rc-a gb-pick" data-gb="h${p.k}"><span class="rc-k">${gbStrong(p.pw) ? '🔒' : '⌁'}</span><span>Hack ${esc(p.name)} · ${Math.round(p.pts)}${gbStrong(p.pw) ? ' <small>strong</small>' : ''}</span></button>`).join('')}`),
  act: (r, S, me, a, el, done) => {
    const line = S.querySelector('#cbLine'), out = S.querySelector('#cbOut');
    if (a === 'mine'){ const g = gbRand(6, 18) * 5; me.pts += g; line.textContent = '$ mine --coins'; out.textContent = `+${g} coins mined`; done(`You mined <b>${g} coins</b>.`); return; }
    if (a[0] === 'h'){ const v = r.ps[+a.slice(1)]; r.target = v; const opts = r.lineups[v.k] = r.lineups[v.k] || gbLineup(r, v.pw);
      line.textContent = `$ hack ${v.name}`; out.textContent = 'password? _';
      gbPick(S, opts.map(w => `<button class="rc-a gb-pick" data-gb="g${w}"><span class="rc-k">?</span><span>${esc(w)}</span></button>`).join('')); gbFeed(S, `<b>Guess ${esc(v.name)}’s password.</b> ${opts.length > 1 ? `One of these ${opts.length} is right.` : 'Only one is left, so it has to be this one.'}${opts.length < (gbStrong(v.pw) ? 4 : 3) ? ' (Your wrong guesses are crossed off.)' : ''}`); return; }
    if (a[0] === 'g' && r.target){ const v = r.target, ok = a.slice(1) === v.pw; r.target = null;
      // a cracked password gets changed; a wrong guess is crossed off for next time
      if (ok){ v.pw = gbNewPw(r, gbStrong(v.pw)); delete r.lineups[v.k]; } else if (r.lineups[v.k]) r.lineups[v.k] = r.lineups[v.k].filter(w => w !== a.slice(1));
      if (ok){ const g = Math.round(v.pts * .25); v.pts -= g; me.pts += g; out.textContent = `ACCESS GRANTED · +${g}`; gmEvent(S, {icon: 'unlock', kicker: `hack ${esc(v.name)}`, title: 'ACCESS GRANTED', tone: 'good', text: g ? `You took <b>${g} coins</b> from ${esc(v.name)}.` : `But ${esc(v.name)} has no coins yet.`}); done(`<b>Hacked!</b> You took ${g} coins from ${esc(v.name)}.`); }
      else { out.textContent = 'ACCESS DENIED'; gmEvent(S, {icon: 'lock', kicker: `hack ${esc(v.name)}`, title: 'ACCESS DENIED', tone: 'bad', text: `That wasn’t it. Next time you hack ${esc(v.name)}, it’s crossed off the list.`}); done(`<b>Wrong password.</b> ${esc(v.name)}’s defenses held, but you’ve narrowed it down.`); } }
  },
  botTurn: (r, p, S) => {
    // mostly they mine; sometimes they try to hack whoever's ahead (a one-in-three guess)
    if (Math.random() < .3){ const pool = r.ps.filter(q => q !== p).sort((a, b) => b.pts - a.pts), v = Math.random() < .5 ? pool[0] : pool[Math.floor(Math.random() * pool.length)]; if (v.pts > 0){ if (Math.random() < (gbStrong(v.pw) ? (v.me ? .2 : .25) : .34)){ const g = Math.round(v.pts * .25); v.pts -= g; p.pts += g; if (!v.me){ v.pw = gbNewPw(r, gbStrong(v.pw)); delete r.lineups[v.k]; } if (v.me) gmEvent(S, {icon: 'alert', kicker: `${esc(p.name)} guessed “${esc(v.pw)}”`, title: 'YOU’VE BEEN HACKED', tone: 'bad', text: `They took <b>${g} coins</b>. Change of plan: hack them back?`, ms: 2000}); else if (Math.random() < Math.min(1, 5 / r.ps.length)) gmToast(S, {icon: 'unlock', html: `${esc(p.name)} hacked ${esc(v.name)} for ${g} coins`, tone: 'info'}); return `<b class="${v.me ? 'rc-bad' : ''}">${esc(p.name)} hacked ${v.me ? 'you' : esc(v.name)} for ${g} coins!</b>`; } return `${esc(p.name)} tried to hack ${v.me ? 'you' : esc(v.name)} and failed.`; } }
    p.pts += gbRand(6, 18) * 5; return '';
  },
  fx: (S, msg) => { if (!msg) return; const f = S.querySelector('#gbFeed'); if (f && !S.querySelector('.gb-pick')) f.innerHTML = msg; },
  meter: r => `<span>Your coins</span><b class="gb-big">${Math.round(r.ps[0].pts).toLocaleString()}</b><span>password: <b>${esc(r.ps[0].pw)}</b></span>`,
});

/* ---- Fossil dig: a desert dig site. Each right answer works on your skeleton, one bone at a time: brush a layer off
   safely, or swing the pickaxe to clear the bone at once and risk cracking it (deeper bones crack more often). Glue
   fixes a crack. A finished skeleton goes to the museum for a bonus (twice as big with no cracks), and the first
   player to bring in each kind of dinosaur gets extra. ---- */
const GB_DINOS = [['Raptor', 4, 20], ['Triceratops', 5, 25], ['Stegosaurus', 5, 30], ['T. rex', 6, 35], ['Brachiosaurus', 7, 40]];
const GB_BONES = ['skull', 'neck', 'ribs', 'front leg', 'back leg', 'tail', 'claws'];
function gbDino(k){ const [name, n, v] = GB_DINOS[k % GB_DINOS.length], lap = Math.floor(k / GB_DINOS.length);
  return {k, name: lap ? `Rare ${name}` : name, sp: name, v: v + lap * 15, b: Array.from({length: n}, (_, j) => ({nm: GB_BONES[j], d: gbRand(1, 3), crack: false, glued: false, done: false})), flawed: false}; }
const gbFdCur = dn => dn.b.find(b => !b.done);
const gbFdCrack = b => [0, .15, .3, .45][b.d] || .45;
// one action on a player's skeleton; returns what happened (and swaps in the next dinosaur when one is finished)
function gbFdAct(r, p, tool){
  const dn = p.dino, b = gbFdCur(dn), out = {bone: b.nm, dino: dn.name};
  if (tool === 'glue'){ const c = dn.b.find(x => x.crack); if (!c) return out; c.crack = false; c.glued = true; out.glued = c.nm; out.g = dn.v - Math.round(dn.v / 2); p.pts += out.g; return out; }
  if (tool === 'brush'){ b.d--; if (b.d > 0){ out.left = b.d; return out; } }
  else { if (!p.steady && Math.random() < gbFdCrack(b)){ b.crack = true; dn.flawed = true; out.cracked = true; } p.steady = false; b.d = 0; }
  b.done = true; const g = b.crack ? Math.round(dn.v / 2) : dn.v; p.pts += g; out.g = g; out.freed = true;
  if (!gbFdCur(dn)){
    const perfect = !dn.flawed, cr = dn.b.filter(x => x.crack).length, bonus = Math.round(dn.v * (perfect ? 4 : 2) * (1 - cr / dn.b.length / 2));
    const first = !r.firsts[dn.name]; if (first) r.firsts[dn.name] = p.me ? 'You' : p.name;
    p.pts += bonus + (first ? 50 : 0); p.museum.push(dn.name); p.dino = gbDino(dn.k + 1);
    Object.assign(out, {museum: true, bonus, perfect, first, next: p.dino.name});
  }
  return out;
}
// the open bones of your skeleton, drawn in the dig squares: dirt over each bone fades as you brush it off
function gbFdSvg(r){
  const dn = r.ps[0].dino, cur = gbFdCur(dn);
  return dn.b.map((b, k) => { const x = 230 + k * 160, on = b === cur, col = b.crack ? '#e9d3b0' : '#fffaf0';
    const shape = b.nm === 'skull' ? `<path d="M-34 8 Q-36 -22 0 -26 Q30 -26 38 -4 L46 4 Q44 14 30 12 L20 18 H-10 Q-30 20 -34 8Z" fill="${col}" stroke="#8a6a4a" stroke-width="3"/><circle cx="6" cy="-8" r="6" fill="#5a3418"/>`
      : b.nm === 'ribs' ? `${[-24, -8, 8, 24].map(dx => `<path d="M${dx} -26 q-10 24 0 46" stroke="${col}" stroke-width="7" fill="none" stroke-linecap="round"/>`).join('')}<path d="M-30 -26 H30" stroke="${col}" stroke-width="8" stroke-linecap="round"/>`
      : b.nm === 'claws' ? [-18, 0, 18].map(dx => `<path d="M${dx - 6} 16 q4 -30 16 -34 q-2 18 -6 34Z" fill="${col}" stroke="#8a6a4a" stroke-width="2.5"/>`).join('')
      : b.nm === 'tail' ? `<path d="M-40 0 Q0 -20 40 -6" stroke="${col}" stroke-width="10" fill="none" stroke-linecap="round"/>${[-24, -8, 8, 24].map(dx => `<circle cx="${dx}" cy="${-8 - dx / 8}" r="5" fill="${col}" stroke="#8a6a4a" stroke-width="2"/>`).join('')}`
      : `<path d="M-30 0 H30" stroke="${col}" stroke-width="10" stroke-linecap="round"/><circle cx="-32" cy="-6" r="7" fill="${col}"/><circle cx="-32" cy="6" r="7" fill="${col}"/><circle cx="32" cy="-6" r="7" fill="${col}"/><circle cx="32" cy="6" r="7" fill="${col}"/>`;
    return `<g transform="translate(${x} 320)" class="fd-b${on ? ' on' : ''}">${shape}${b.crack ? '<path d="M-6 -20 l8 10 -6 6 8 12" stroke="#7a1f18" stroke-width="3" fill="none"/>' : ''}
      <rect x="-62" y="-52" width="124" height="104" rx="4" fill="#a86a34" opacity="${b.done ? 0 : .3 + b.d * .22}" class="fd-dirt"/>
      ${on ? '<rect x="-66" y="-56" width="132" height="112" rx="6" fill="none" stroke="#ffd34d" stroke-width="5"/>' : ''}
      <text y="-34" text-anchor="middle" font-size="15" font-weight="800" fill="${b.done ? '#5a3418' : '#fff'}">${b.done ? (b.crack ? 'cracked' : b.glued ? 'glued' : '✓') : `${b.d} layer${b.d > 1 ? 's' : ''}`}</text></g>`; }).join('')
    + `<g transform="translate(720 244)"><rect x="-150" y="-20" width="300" height="34" rx="17" fill="#5a3418" opacity=".85"/><text y="4" text-anchor="middle" font-size="18" font-weight="800" fill="#ffe9c2">${esc(dn.name)} · museum ${r.ps[0].museum.length}</text></g>`;
}
const gbFdDraw = (r, S) => { const g = S.querySelector('#fdBones'); if (g) g.innerHTML = gbFdSvg(r); };
GB['fossil-dig'] = gbPointsGame('fossil-dig', {
  back: '← Leave the dig', unit: 'points', winTitle: 'Top paleontologist!',
  tip: 'Answer right to work on your skeleton: brush a layer off safely, or use the pickaxe to clear a bone at once and risk cracking it.',
  init: (r, S) => { r.firsts = {}; r.ps.forEach(p => { p.dino = gbDino(0); p.museum = []; p.steady = false; }); },
  scene: r => { const anim = gbMot(), O = '#5a3418', B = '#fbf2dc';
    const cactus = (x, y, sc) => `<g transform="translate(${x} ${y}) scale(${sc})"><path d="M-10 0 V-80 Q-10 -94 0 -94 Q10 -94 10 -80 V0Z M-10 -40 H-26 Q-34 -40 -34 -50 V-64 Q-34 -70 -28 -70 Q-22 -70 -22 -64 V-52 H-10 M10 -30 H24 Q32 -30 32 -40 V-58 Q32 -64 26 -64 Q20 -64 20 -58 V-42 H10" fill="#4a9a5a" stroke="#22502c" stroke-width="3" stroke-linejoin="round"/><path d="M0 -86 V-6" stroke="#3a7a4a" stroke-width="2.5"/></g>`;
    const stake = (x, y) => `<rect x="${x - 3}" y="${y - 16}" width="6" height="20" fill="#8a5a2a" stroke="${O}" stroke-width="1.5"/>`;
    return `<svg class="rc-scene" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="fdSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6a65a"/><stop offset=".6" stop-color="#ffd59a"/><stop offset="1" stop-color="#ffe9c2"/></linearGradient><linearGradient id="fdGr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2ad6c"/><stop offset="1" stop-color="#cf9452"/></linearGradient></defs>
    <rect width="1440" height="420" fill="url(#fdSky)"/><circle cx="1220" cy="74" r="48" fill="#fff4cc"/><circle cx="1220" cy="74" r="74" fill="#fff4cc" opacity=".3"/>
    <g transform="translate(700 70)" fill="none" stroke="#3a2418" stroke-width="3" stroke-linecap="round"><g>${anim ? '<animateTransform attributeName="transform" type="rotate" values="0 60 0;360 60 0" dur="18s" repeatCount="indefinite"/>' : ''}<path d="M0 0 q10 -8 20 0 q10 -8 20 0"/></g></g>
    <path d="M0 150 H80 L100 120 H220 L240 150 H420 L460 110 H560 L590 150 H1440 V230 H0Z" fill="#d88a56" opacity=".55"/>
    <path d="M760 170 L790 104 H960 L990 170Z" fill="#c4744a"/><path d="M790 104 H960 M780 126 H972 M772 148 H982" stroke="#a85e3a" stroke-width="4"/>
    <path d="M0 230 V180 Q60 160 120 176 L200 150 Q280 140 340 164 L420 180 V230Z" fill="#b8683e"/><path d="M0 196 Q100 182 200 168 Q300 160 420 190 M0 214 Q120 200 240 194 Q340 192 420 208" stroke="#9a5434" stroke-width="5" fill="none"/>
    <g transform="translate(180 196)" fill="${B}" stroke="#8a6a4a" stroke-width="2.5"><path d="M-110 6 Q-60 -14 0 -6 Q60 -10 120 6 L116 14 Q60 0 0 4 Q-60 -6 -108 14Z"/>${Array.from({length: 9}, (_, k) => `<path d="M${-80 + k * 18} ${-6 - (k % 2) * 2} q-4 -24 8 -38" fill="none" stroke="${B}" stroke-width="6" stroke-linecap="round"/>`).join('')}<path d="M118 4 q20 -14 44 -6 q10 10 -2 18 q-20 6 -42 -4Z"/><circle cx="146" cy="2" r="4" fill="#5a3418"/><path d="M-108 10 q-30 4 -56 20" fill="none" stroke="${B}" stroke-width="7" stroke-linecap="round"/></g>
    <path d="M0 230 Q360 212 720 226 T1440 222 V420 H0Z" fill="url(#fdGr)"/>
    <g fill="#b97c42" opacity=".5">${Array.from({length: 50}, (_, k) => `<ellipse cx="${(k * 149) % 1440}" cy="${240 + (k * 61) % 170}" rx="${3 + k % 4}" ry="2"/>`).join('')}</g>
    <g transform="translate(1310 228)"><path d="M-70 26 L0 -50 L70 26Z" fill="#e9dcb8" stroke="${O}" stroke-width="3" stroke-linejoin="round"/><path d="M0 -50 L-14 26 H14Z" fill="#5a3418"/><path d="M-70 26 L0 -50" stroke="#c9b88a" stroke-width="6"/><path d="M0 -50 V-90" stroke="#5a3418" stroke-width="4"/><path d="M0 -90 L40 -80 L0 -68Z" fill="#e5383b" stroke="#7a1f18" stroke-width="2">${anim ? '<animateTransform attributeName="transform" type="skewY" values="0;-6;0" dur="1.6s" repeatCount="indefinite"/>' : ''}</path></g>
    ${cactus(1180, 236, .8)}${cactus(60, 250, .9)}${cactus(1410, 300, 1.1)}
    <rect x="150" y="250" width="1120" height="140" fill="#b47838" opacity=".35"/>
    ${Array.from({length: 7}, (_, k) => `<rect x="${160 + k * 160}" y="260" width="140" height="120" rx="4" fill="${k % 2 ? '#c4864a' : '#bd7f44'}" stroke="#8a5428" stroke-width="3"/><path d="M${168 + k * 160} ${292 + (k % 3) * 8} q40 -6 70 4 q30 8 56 -2" stroke="#a86a34" stroke-width="3" fill="none"/>`).join('')}
    <g stroke="#f4f0e4" stroke-width="2.5"><path d="M150 256 H1270 M150 384 H1270"/>${Array.from({length: 8}, (_, k) => `<path d="M${155 + k * 160} 254 V388"/>`).join('')}</g>
    ${Array.from({length: 8}, (_, k) => stake(155 + k * 160, 258) + stake(155 + k * 160, 388)).join('')}
    <g transform="translate(372 318) rotate(-12)" opacity=".85"><path d="M-22 0 H22" stroke="${B}" stroke-width="7" stroke-linecap="round"/><circle cx="-24" cy="-4" r="5" fill="${B}"/><circle cx="-24" cy="4" r="5" fill="${B}"/></g>
    <g transform="translate(1050 340)" opacity=".85"><path d="M0 0 q14 -18 30 -10 q-6 14 -30 10Z" fill="${B}" stroke="#8a6a4a" stroke-width="2"/></g>
    <g id="fdBones">${gbFdSvg(r)}</g>
    <g transform="translate(90 330)"><path d="M0 0 L46 -92" stroke="#7a5a3a" stroke-width="8" stroke-linecap="round"/><path d="M26 -98 Q46 -112 70 -90 Q50 -94 40 -80Z" fill="#9aa3ad" stroke="#4a525c" stroke-width="3"/></g>
    <g transform="translate(1340 372)"><ellipse cx="0" cy="14" rx="44" ry="8" fill="#000" opacity=".12"/><ellipse cx="0" cy="-10" rx="40" ry="12" fill="#c9a96a" stroke="${O}" stroke-width="3"/><ellipse cx="0" cy="-10" rx="32" ry="8" fill="none" stroke="#8a6a4a" stroke-width="2" stroke-dasharray="3 3"/><path d="M-40 -10 V0 Q0 14 40 0 V-10" fill="#c9a96a" stroke="${O}" stroke-width="3"/></g>
    <g transform="translate(1260 388)"><path d="M-16 -26 H16 L12 6 H-12Z" fill="#2f7de1" stroke="#1d3557" stroke-width="3"/><path d="M-14 -26 Q0 -44 14 -26" stroke="#1d3557" stroke-width="3" fill="none"/><path d="M24 -4 l18 -30" stroke="#7a5a3a" stroke-width="4" stroke-linecap="round"/><path d="M38 -40 h10 v-12 h-10Z" fill="#e9c27a" stroke="${O}" stroke-width="2"/></g></svg>`; },
  pick: (r, S, me) => {
    let s = 0; for (let k = r.log.length - 1; k >= 0 && r.log[k].ok; k--) s++;
    if (s && s % 3 === 0 && !me.steady){ me.steady = true; gbFeed(S, 'Three in a row: <b>steady hands</b>. Your next pickaxe swing can’t crack a bone.'); }
    const dn = me.dino, b = gbFdCur(dn), cr = dn.b.find(x => x.crack), pc = me.steady ? 0 : Math.round(gbFdCrack(b) * 100);
    gbPick(S, `<button class="rc-a gb-pick" data-gb="brush"><span class="rc-k">🖌</span><span>Brush the ${b.nm} <small>${b.d > 1 ? `safe, ${b.d - 1} layer${b.d > 2 ? 's' : ''} left after` : 'safe, frees it'}</small></span></button>`
      + `<button class="rc-a gb-pick" data-gb="pick"><span class="rc-k">⛏</span><span>Pickaxe the ${b.nm} <small>frees it now · ${pc ? `${pc}% chance it cracks` : 'can’t crack'}</small></span></button>`
      + (cr ? `<button class="rc-a gb-pick" data-gb="glue"><span class="rc-k">🩹</span><span>Glue the cracked ${cr.nm} <small>back to full points</small></span></button>` : ''));
    if (!(s && s % 3 === 0)) gbFeed(S, `<b>${esc(dn.name)}:</b> ${dn.b.filter(x => x.done).length} of ${dn.b.length} bones out. What’s next?`);
  },
  act: (r, S, me, a, el, done) => {
    if (!['brush', 'pick', 'glue'].includes(a)) return;
    const o = gbFdAct(r, me, a); gbFdDraw(r, S);
    if (o.glued) return done(`You glued the ${o.glued} back together: <b>+${o.g}</b>, so it’s worth full points again.`);
    if (o.left) return done(`You brushed a layer off the ${o.bone}. ${o.left} more to go.`);
    let m = o.cracked ? `<b class="rc-bad">Crack!</b> The ${o.bone} came out broken: <b>+${o.g}</b> (half).` : `The ${o.bone} ${/s$/.test(o.bone) ? 'are' : 'is'} out: <b>+${o.g}</b>.`;
    if (o.museum){ m += ` Your ${esc(o.dino)} goes to the museum: <b>+${o.bonus}</b>${o.perfect ? ' (perfect, no cracks)' : ''}${o.first ? ', and you’re the first to bring one in: <b>+50</b>' : ''}. Next up: ${esc(o.next)}.`;
      gmEvent(S, {icon: 'bone', kicker: 'To the museum', title: `${o.dino} complete!`, tone: 'gold', text: `<b>+${o.bonus + (o.first ? 50 : 0)} points</b>${o.perfect ? ' for a perfect skeleton' : ''}${o.first ? '. First one in the museum!' : ''}`, ms: 1700}); }
    done(m);
  },
  botTurn: (r, p, S) => {
    const dn = p.dino, b = gbFdCur(dn), cr = dn.b.some(x => x.crack);
    const tool = cr && Math.random() < .3 ? 'glue' : Math.random() < (b.d === 1 ? .2 : .45) ? 'pick' : 'brush';
    const o = gbFdAct(r, p, tool);
    if (o.museum && (o.first || Math.random() < Math.min(1, 4 / r.ps.length))){ gmToast(S, {icon: 'bone', html: `<b>${esc(p.name)}</b> put a ${esc(o.dino)} in the museum${o.first ? ' (the first one)' : ''}.`, tone: 'gold'}); return o.first ? `${esc(p.name)} brought the first ${esc(o.dino)} to the museum.` : ''; }
    return '';
  },
  fx: (S, msg) => { if (!msg) return; const f = S.querySelector('#gbFeed'); if (f && !S.querySelector('.gb-pick')) f.innerHTML = msg; },
  meter: r => { const me = r.ps[0], dn = me.dino; return `<span>Your points</span><b class="gb-big">${Math.round(me.pts).toLocaleString()}</b><span>${esc(dn.name)}: ${dn.b.filter(x => x.done).length} of ${dn.b.length} bones · ${me.museum.length} in the museum</span>`; },
});
['treasure-hunt', 'code-breaker', 'fossil-dig'].forEach(id => { GM_LEN[id] = [['2 min', 2], ['3 min', 3], ['5 min', 5]]; GM_XOPT[id] = [['n', 'Players', [['Small group', 4], ['Group', 10], ['Class', 20], ['Big class', 30]], 4]]; });

/* =========================================================================================
   Dungeon run: a torch-lit dungeon. Each floor you pick a door: a monster, a trap, treasure, a shop, a campfire or a
   locked vault (one door may be hidden). Right answers win fights, disarm traps and open chests; your hearts carry
   over, gold buys potions, shields and keys, and every fifth floor has a boss. How deep can you get?
   ========================================================================================= */
GB['dungeon-run'] = (() => {
  let R, S;
  const scene = () => { const anim = gbMot(), O = '#0d0c12', G = '#c9a46a';
    const torch = x => `<g transform="translate(${x} 150)"><circle r="150" cy="-14" fill="#ff9a3d" opacity=".07"/><circle r="80" cy="-14" fill="#ff9a3d" opacity=".08"/><path d="M-16 40 H16 L10 56 H-10Z" fill="#4a4a55" stroke="${O}" stroke-width="3"/><path d="M-6 0 L-10 44 H10 L6 0Z" fill="#6b4a2a" stroke="${O}" stroke-width="3"/><path d="M-12 -2 H12 V6 H-12Z" fill="#4a4a55" stroke="${O}" stroke-width="2"/><path class="dr-flame" d="M0 -46 Q22 -12 0 4 Q-22 -12 0 -46Z" fill="#ff9a3d"/><path d="M0 -26 Q10 -8 0 2 Q-10 -8 0 -26Z" fill="#ffe27a"/></g>`;
    const door = (x, k) => `<g transform="translate(${x} 380)">
      <path d="M-104 0 V-172 Q0 -276 104 -172 V0Z" fill="#4a4856" stroke="${O}" stroke-width="5"/>
      <path d="M-104 -60 H-88 M-104 -120 H-88 M88 -60 H104 M88 -120 H104" stroke="${O}" stroke-width="3"/>
      <path d="M-82 0 V-170 Q0 -258 82 -170 V0Z" fill="#5a3a1a" stroke="#2a1a0a" stroke-width="6"/>
      ${[-54, -18, 18, 54].map(px => `<path d="M${px} -4 V${-196 + Math.abs(px) * .9}" stroke="#3a2410" stroke-width="3"/>`).join('')}
      ${[-150, -86, -26].map(y => `<rect x="-82" y="${y}" width="164" height="14" fill="#3a3a44" stroke="${O}" stroke-width="2.5"/>${[-66, -22, 22, 66].map(sx => `<circle cx="${sx}" cy="${y + 7}" r="3.5" fill="#8a8a96"/>`).join('')}`).join('')}
      <circle cx="50" cy="-110" r="15" fill="none" stroke="${G}" stroke-width="5"/><circle cx="50" cy="-124" r="5" fill="${G}" stroke="#6b4d12" stroke-width="2"/>
      <path d="M-50 -116 a7 7 0 1 1 6 0 l3 16 h-12Z" fill="#1a1208"/>
      <g transform="translate(0 -244)"><circle r="31" fill="#3a3a44" stroke="${O}" stroke-width="3"/><circle r="25" fill="#26242e"/><g id="drDI${k}"></g></g></g>`;
    const eyes = (x, y, d) => !anim ? '' : `<g transform="translate(${x} ${y})"><g fill="#ff4a3a">${anim ? `<animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;.5;.55;.85;.9;1" dur="${d}s" repeatCount="indefinite"/>` : ''}<ellipse cx="-8" cy="0" rx="4" ry="2.5"/><ellipse cx="8" cy="0" rx="4" ry="2.5"/></g></g>`;
    return `<svg class="rc-scene" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><radialGradient id="drDark" cx=".5" cy=".45" r=".7"><stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".7"/></radialGradient></defs><rect width="1440" height="420" fill="#1b1a22"/>
    <g stroke="${O}" stroke-width="3">${Array.from({length: 60}, (_, k) => `<rect x="${(k % 12) * 120 + (Math.floor(k / 12) % 2 ? 60 : 0) - 60}" y="${Math.floor(k / 12) * 66}" width="120" height="66" rx="6" fill="${['#2f2d3a', '#2b2a35', '#34313f', '#292733'][(k * 7) % 4]}"/>`).join('')}</g>
    <g fill="#3f6a3a" opacity=".7">${[[60, 66], [420, 132], [1010, 66], [1300, 198], [180, 264]].map(([x, y]) => `<path d="M${x} ${y} q20 -14 44 -4 q16 8 30 -2 q-6 14 -30 12 q-26 4 -44 -6Z"/>`).join('')}</g>
    <path d="M0 0 L90 0 Q40 30 0 80Z M0 0 L30 60 M0 0 L70 20 M14 30 Q36 24 48 10 M4 52 Q20 46 30 34" fill="none" stroke="#c9c9d6" stroke-width="1.5" opacity=".45"/><path d="M1440 0 L1350 0 Q1400 30 1440 80Z M1440 0 L1410 60 M1440 0 L1370 20 M1426 30 Q1404 24 1392 10 M1436 52 Q1420 46 1410 34" fill="none" stroke="#c9c9d6" stroke-width="1.5" opacity=".45"/>
    ${[150, 1290].map((x, j) => `<g transform="translate(${x} 0)"><g>${anim ? `<animateTransform attributeName="transform" type="rotate" values="-3;3;-3" dur="${3 + j}s" repeatCount="indefinite"/>` : ''}${Array.from({length: 7}, (_, i) => `<ellipse cx="0" cy="${10 + i * 16}" rx="5" ry="9" fill="none" stroke="#6a6a78" stroke-width="3.5"/>`).join('')}<path d="M-12 118 h24 v12 h-24Z" fill="#4a4a55" stroke="${O}" stroke-width="2"/></g></g>`).join('')}
    ${torch(300)}${torch(1140)}
    ${eyes(80, 220, 7)}${eyes(1370, 250, 9)}
    <path d="M0 362 H1440 V420 H0Z" fill="#23212c"/><g stroke="${O}" stroke-width="3" fill="none">${Array.from({length: 13}, (_, k) => `<path d="M${k * 120 - 40} 362 L${k * 130 - 120} 420"/>`).join('')}<path d="M0 362 H1440 M0 392 H1440"/></g>
    <g id="drDoors">${[480, 720, 960].map(door).join('')}</g><g id="drRoom"></g>
    <g transform="translate(200 360)"><ellipse cx="0" cy="2" rx="40" ry="6" fill="#000" opacity=".3"/><path d="M-28 0 Q-34 -40 0 -44 Q34 -40 28 0Z" fill="#7a4a24" stroke="${O}" stroke-width="3"/><path d="M-30 -14 H30 M-30 -32 H30" stroke="#4a4a55" stroke-width="4"/></g>
    <g transform="translate(1250 352)"><ellipse cx="0" cy="10" rx="34" ry="6" fill="#000" opacity=".3"/><path d="M-20 4 Q-24 -26 0 -28 Q24 -26 20 4 L12 2 V10 H-12 V2Z" fill="#e8e2d0" stroke="${O}" stroke-width="3"/><circle cx="-8" cy="-10" r="6" fill="${O}"/><circle cx="8" cy="-10" r="6" fill="${O}"/><path d="M-2 0 L0 -6 L2 0Z" fill="${O}"/><path d="M30 8 l26 -4 M34 2 l4 8 M50 0 l4 8" stroke="#e8e2d0" stroke-width="5" stroke-linecap="round"/></g>
    <g transform="translate(1180 384)"><circle cx="0" cy="0" r="6" fill="#ffd34d" stroke="#8a6a12" stroke-width="2"/><circle cx="12" cy="2" r="6" fill="#ffd34d" stroke="#8a6a12" stroke-width="2"/><circle cx="6" cy="-8" r="6" fill="#ffd34d" stroke="#8a6a12" stroke-width="2"/></g>
    <rect width="1440" height="420" fill="url(#drDark)" pointer-events="none"/>
    <g transform="translate(720 44)"><path d="M-96 -26 H96 L108 0 L96 26 H-96 L-108 0Z" fill="#3a3a44" stroke="${O}" stroke-width="4"/><circle cx="-90" cy="0" r="4" fill="#8a8a96"/><circle cx="90" cy="0" r="4" fill="#8a8a96"/></g>
    <text id="drDepth" x="720" y="56" text-anchor="middle" font-family="Fraunces, serif" font-weight="800" font-size="32" fill="#e8d9b0">Floor 1</text><g id="drFx"></g></svg>`; };
  // the rooms behind the doors: what you see on the door, and the line under it
  const ROOMS = {
    fight: {ic: 'sword', name: 'Monster', hint: 'Beat it for gold'},
    trap: {ic: 'trap', name: 'Trap', hint: 'Disarm it for gold'},
    treasure: {ic: 'pile', name: 'Treasure', hint: 'Gold, maybe a key'},
    shop: {ic: 'coins', name: 'Shop', hint: 'Spend your gold'},
    rest: {ic: 'heart', name: 'Campfire', hint: 'Get your hearts back'},
    vault: {ic: 'lock', name: 'Locked vault', hint: 'Needs a key. Big loot'},
    boss: {ic: 'skull', name: 'Boss', hint: 'Guards the stairs'},
    mystery: {ic: 'alert', name: '???', hint: 'Could be anything'},
  };
  const PRICE = {potion: 30, shield: 40, key: 25};
  const O = '#0d0c12';
  // the monsters, standing on the floor at (0, 0)
  const FOES = {
    slime: {name: 'Slime', art: `<ellipse cx="0" cy="4" rx="92" ry="12" fill="#000" opacity=".35"/><path d="M-82 0 Q-94 -92 0 -112 Q94 -92 82 0Z" fill="#5fd06a" stroke="${O}" stroke-width="5"/><path d="M-50 -62 Q-40 -92 -10 -98" stroke="#c8ffd0" stroke-width="8" fill="none" stroke-linecap="round" opacity=".6"/><ellipse cx="-24" cy="-52" rx="10" ry="14" fill="${O}"/><ellipse cx="24" cy="-52" rx="10" ry="14" fill="${O}"/><circle cx="-21" cy="-57" r="3.5" fill="#fff"/><circle cx="27" cy="-57" r="3.5" fill="#fff"/><path d="M-20 -22 Q0 -8 20 -22" stroke="${O}" stroke-width="5" fill="none" stroke-linecap="round"/>`},
    bat: {name: 'Cave bat', art: `<ellipse cx="0" cy="4" rx="54" ry="8" fill="#000" opacity=".3"/><g transform="translate(0 -132)"><path id="drWing" d="M-22 -8 Q-64 -54 -128 -32 Q-104 -10 -114 12 Q-84 0 -72 22 Q-52 2 -22 12Z" fill="#6a3db8" stroke="${O}" stroke-width="5" stroke-linejoin="round"/><path d="M-22 -8 Q-64 -54 -128 -32 Q-104 -10 -114 12 Q-84 0 -72 22 Q-52 2 -22 12Z" transform="scale(-1 1)" fill="#6a3db8" stroke="${O}" stroke-width="5" stroke-linejoin="round"/><path d="M-22 -26 L-30 -54 L-6 -32Z M22 -26 L30 -54 L6 -32Z" fill="#7a4ac8" stroke="${O}" stroke-width="4" stroke-linejoin="round"/><ellipse rx="32" ry="36" fill="#7a4ac8" stroke="${O}" stroke-width="5"/><circle cx="-12" cy="-6" r="7" fill="#ffe27a" stroke="${O}" stroke-width="2"/><circle cx="12" cy="-6" r="7" fill="#ffe27a" stroke="${O}" stroke-width="2"/><circle cx="-11" cy="-5" r="3" fill="${O}"/><circle cx="13" cy="-5" r="3" fill="${O}"/><path d="M-10 12 L-6 24 L-2 12 M2 12 L6 24 L10 12" fill="#fff" stroke="${O}" stroke-width="2" stroke-linejoin="round"/></g>`},
    skeleton: {name: 'Skeleton', art: `<ellipse cx="0" cy="4" rx="60" ry="9" fill="#000" opacity=".35"/><path d="M-14 -70 L-22 0 M14 -70 L22 0" stroke="#e8e2d0" stroke-width="10" stroke-linecap="round"/><path d="M-30 -2 h18 M12 -2 h18" stroke="#e8e2d0" stroke-width="9" stroke-linecap="round"/><path d="M0 -150 V-66" stroke="#e8e2d0" stroke-width="9"/><g fill="none" stroke="#e8e2d0" stroke-width="7" stroke-linecap="round"><path d="M-24 -136 Q0 -128 24 -136 M-26 -118 Q0 -110 26 -118 M-22 -100 Q0 -92 22 -100"/></g><path d="M-26 -140 L-48 -96 L-40 -64 M26 -140 L54 -110" stroke="#e8e2d0" stroke-width="9" stroke-linecap="round" fill="none"/><g transform="translate(58 -112) rotate(-35)"><rect x="-4" y="-70" width="8" height="70" fill="#c9ccd2" stroke="${O}" stroke-width="3"/><path d="M-14 0 H14" stroke="#7a4a24" stroke-width="8" stroke-linecap="round"/><path d="M0 4 v12" stroke="#7a4a24" stroke-width="6"/></g><g transform="translate(0 -176)"><path d="M0 -34 Q34 -34 34 -4 Q34 12 22 18 V30 H-22 V18 Q-34 12 -34 -4 Q-34 -34 0 -34Z" fill="#f4f0e6" stroke="${O}" stroke-width="5"/><circle cx="-13" cy="-4" r="9" fill="${O}"/><circle cx="13" cy="-4" r="9" fill="${O}"/><circle cx="-13" cy="-4" r="3" fill="#ff4a3a"/><circle cx="13" cy="-4" r="3" fill="#ff4a3a"/><path d="M-12 22 V30 M0 22 V30 M12 22 V30" stroke="${O}" stroke-width="3"/></g>`},
    goblin: {name: 'Goblin', art: `<ellipse cx="0" cy="4" rx="64" ry="9" fill="#000" opacity=".35"/><path d="M-16 -40 L-20 0 M16 -40 L20 0" stroke="#3f7a2e" stroke-width="14" stroke-linecap="round"/><path d="M-36 -2 h20 M16 -2 h20" stroke="#5a3a1a" stroke-width="12" stroke-linecap="round"/><path d="M-36 -110 Q0 -122 36 -110 L30 -36 H-30Z" fill="#8a5a2a" stroke="${O}" stroke-width="5" stroke-linejoin="round"/><path d="M-30 -52 H30" stroke="#5a3a1a" stroke-width="6"/><path d="M34 -100 L66 -70" stroke="#3f7a2e" stroke-width="14" stroke-linecap="round"/><g transform="translate(70 -70) rotate(30)"><path d="M-8 -6 L-12 -76 Q0 -92 12 -76 L8 -6Z" fill="#7a4a24" stroke="${O}" stroke-width="4"/><circle cx="-6" cy="-60" r="3" fill="${O}"/><circle cx="5" cy="-44" r="3" fill="${O}"/></g><path d="M-34 -100 L-56 -66" stroke="#3f7a2e" stroke-width="14" stroke-linecap="round"/><g transform="translate(0 -150)"><path d="M-36 -10 L-80 -34 L-44 8Z M36 -10 L80 -34 L44 8Z" fill="#6cc46a" stroke="${O}" stroke-width="4" stroke-linejoin="round"/><ellipse rx="42" ry="38" fill="#6cc46a" stroke="${O}" stroke-width="5"/><path d="M-26 -10 L-8 -4 M26 -10 L8 -4" stroke="${O}" stroke-width="5" stroke-linecap="round"/><circle cx="-15" cy="4" r="6" fill="#ffe27a" stroke="${O}" stroke-width="2"/><circle cx="15" cy="4" r="6" fill="#ffe27a" stroke="${O}" stroke-width="2"/><path d="M-16 22 Q0 32 16 22" stroke="${O}" stroke-width="4" fill="none"/><path d="M-10 24 l3 -7 l3 8 M4 25 l3 -8 l3 7" fill="#fff" stroke="${O}" stroke-width="1.5"/></g>`},
    golem: {name: 'Stone golem', boss: true, art: `<ellipse cx="0" cy="6" rx="130" ry="14" fill="#000" opacity=".4"/><rect x="-62" y="-60" width="48" height="62" rx="12" fill="#6e6a7a" stroke="${O}" stroke-width="5"/><rect x="14" y="-60" width="48" height="62" rx="12" fill="#6e6a7a" stroke="${O}" stroke-width="5"/><path d="M-96 -200 Q0 -232 96 -200 L84 -56 Q0 -40 -84 -56Z" fill="#8a8698" stroke="${O}" stroke-width="6" stroke-linejoin="round"/><path d="M-60 -170 l20 30 -16 26 M40 -180 l-12 28 20 22 M-10 -120 l14 20" stroke="#5a5666" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="0" cy="-130" r="20" fill="#2a2834" stroke="${O}" stroke-width="4"/><path d="M0 -144 L10 -130 L0 -116 L-10 -130Z" fill="#ff9a3d"/><rect x="-148" y="-204" width="56" height="120" rx="22" fill="#7a7688" stroke="${O}" stroke-width="5"/><rect x="92" y="-204" width="56" height="120" rx="22" fill="#7a7688" stroke="${O}" stroke-width="5"/><rect x="-156" y="-96" width="72" height="56" rx="18" fill="#8a8698" stroke="${O}" stroke-width="5"/><rect x="84" y="-96" width="72" height="56" rx="18" fill="#8a8698" stroke="${O}" stroke-width="5"/><g transform="translate(0 -250)"><rect x="-56" y="-44" width="112" height="84" rx="20" fill="#9a96a8" stroke="${O}" stroke-width="6"/><path d="M-40 -6 H-10 M10 -6 H40" stroke="#2a2834" stroke-width="16" stroke-linecap="round"/><path d="M-36 -6 H-14 M14 -6 H36" stroke="#ff9a3d" stroke-width="8" stroke-linecap="round"/><path d="M-26 22 H26" stroke="#2a2834" stroke-width="6" stroke-linecap="round"/></g>`},
  };
  const small = k => `<g transform="translate(-20 -20) scale(.333)">${GM_EV_IC[k] || ''}</g>`;
  const icB = k => `<span class="rc-k dr-ic">${gmIc(k)}</span>`;
  // a floor's doors: a boss every fifth floor, otherwise three different rooms (one of them maybe hidden)
  function makeFloor(r){
    r.hidden = -1; if (r.floor % 5 === 0) return ['boss'];
    const w = {fight: 5, trap: 2, treasure: 2, shop: r.lastShop >= r.floor - 1 ? 0 : 1.2, rest: r.hp < r.max ? 1.4 : .5, vault: r.floor >= 3 ? 1 : 0}, out = [];
    while (out.length < 3){ const pool = Object.keys(w).filter(k => w[k] && !out.includes(k)), tot = pool.reduce((n, k) => n + w[k], 0); let x = Math.random() * tot; const k = pool.find(k => (x -= w[k]) < 0) || pool[0]; out.push(k); }
    if (!out.some(k => k === 'fight' || k === 'trap' || k === 'treasure')) out[0] = 'fight';
    const doors = gmShuffle(out), can = [0, 1, 2].filter(k => doors[k] !== 'vault');
    if (Math.random() < .4) r.hidden = can[gbRand(0, can.length - 1)];
    return doors;
  }
  function start(r, st){
    R = r; S = st; Object.assign(r, {hp: 3, max: 3, floor: 1, gold: 0, inv: {potion: 1, shield: 0, key: 0}, streak: 0, kills: 0, stage: 'path'});
    gbFrame(st, scene(), '← Flee the dungeon', ''); draw(); path();
  }
  function draw(){
    const r = R; S.querySelector('#drDepth').textContent = `Floor ${r.floor}`;
    const inv = ['potion', 'shield', 'key'].map(k => `<span class="dr-inv">${gmIc(k === 'key' ? 'unlock' : k)}${r.inv[k]}</span>`).join('');
    S.querySelector('#gbChips').innerHTML = gbChip('♥'.repeat(Math.max(0, r.hp)) + '♡'.repeat(Math.max(0, r.max - r.hp)), 'hearts') + gbChip(r.gold, 'gold') + gbChip(inv, 'bag');
    gbMeter(S, `<span>Deepest so far</span><b class="gb-big">${Math.max(r.floor, (GM.rec['dungeon-run'] || {}).best || 0)}</b>${r.room && r.room.foe ? `<span>${esc(r.room.foe.name)}</span>${gbBar(r.room.foe.hp, r.room.foe.max, '#e5383b')}` : ''}`);
  }
  // the item buttons you can use between questions
  const itemBtns = () => R.inv.potion && R.hp < R.max ? `<button class="rc-a gb-pick dr-use" data-gb="potion">${icB('potion')}<span>Drink a potion <small>+1 heart (${R.inv.potion} left)</small></span></button>` : '';
  // pick a door
  function path(){
    const r = R; if (r.done) return; r.doors = makeFloor(r); showPath();
  }
  function showPath(){
    const r = R; r.stage = 'path'; r.room = null;
    S.querySelector('#drDoors').style.display = ''; S.querySelector('#drRoom').innerHTML = '';
    [0, 1, 2].forEach(k => { const d = r.doors.length === 1 ? (k === 1 ? 'boss' : null) : r.doors[k], g = S.querySelector('#drDI' + k); g.innerHTML = d ? small(k === r.hidden ? 'alert' : ROOMS[d].ic) : ''; g.parentNode.parentNode.style.opacity = d ? '' : '.35'; });
    S.querySelector('#gbTag').textContent = `Floor ${r.floor}`;
    S.querySelector('#gbQt').textContent = r.doors.length === 1 ? 'A huge door blocks the stairs. Something big is behind it.' : 'Pick a door.';
    S.querySelector('#gbAns').innerHTML = `<div class="gb-picks">${r.doors.map((d, k) => { const hid = k === r.hidden, x = ROOMS[hid ? 'mystery' : d], lock = d === 'vault' && !r.inv.key && !hid;
      return `<button class="rc-a gb-pick" data-gb="d${k}"${lock ? ' disabled' : ''}>${icB(x.ic)}<span>${x.name} <small>${lock ? 'You need a key' : x.hint}</small></span></button>`; }).join('')}${itemBtns()}</div>`;
    gbFeed(S, r.floor === 1 ? 'Every room is different. Right answers win fights, disarm traps and open chests. Every fifth floor has a boss.' : `Floor ${r.floor}. Choose carefully: your hearts carry over.`);
    draw();
  }
  function enter(d){
    const r = R; if (d === 'vault' && !r.inv.key){ r.stage = 'path'; return path(); }
    S.querySelector('#drFx').innerHTML = '<rect class="dr-wipe" width="1440" height="420" fill="#000"/>';
    r.room = {type: d}; r.stage = 'room';
    gmLater(() => {
      if (R.done) return; S.querySelector('#drDoors').style.display = 'none';
      if (d === 'fight' || d === 'boss'){
        const kinds = r.floor < 3 ? ['slime', 'bat'] : r.floor < 7 ? ['slime', 'bat', 'goblin', 'skeleton'] : ['bat', 'goblin', 'skeleton'], k = d === 'boss' ? 'golem' : kinds[gbRand(0, kinds.length - 1)], f = FOES[k];
        const max = d === 'boss' ? 3 + Math.floor(r.floor / 5) : 2 + Math.floor(r.floor / 6);
        r.room.foe = {k, name: f.name, hp: max, max, boss: !!f.boss, turn: 0};
        S.querySelector('#drRoom').innerHTML = `<g transform="translate(720 372)"><g id="drFoe">${gbMot() ? '<animateTransform attributeName="transform" type="translate" values="0 0;0 -6;0 0" dur="1.6s" repeatCount="indefinite"/>' : ''}${f.art}</g></g>`;
        gmEvent(S, {icon: d === 'boss' ? 'skull' : 'sword', kicker: `Floor ${r.floor}`, title: d === 'boss' ? `Boss: ${f.name}!` : `A ${f.name.toLowerCase()}!`, tone: d === 'boss' ? 'bad' : 'info', text: `It takes <b>${max} hits</b>. ${d === 'boss' ? 'Every third turn it charges for 2 damage.' : 'Each wrong answer lets it hit you.'}`, ms: 1500});
        draw(); fightQ();
      } else if (d === 'shop') shop();
      else if (d === 'rest') rest();
      else {
        S.querySelector('#drRoom').innerHTML = `<g transform="translate(720 250) scale(1.4)">${small(ROOMS[d].ic)}</g>`;
        r.stage = d; ask(d === 'trap' ? 'A pressure plate clicks. Answer right to disarm the trap.' : d === 'treasure' ? 'A chest! Answer right to pick the lock.' : 'You turn the key. Answer right to crack the vault’s inner lock.');
        if (d === 'vault'){ r.inv.key--; draw(); }
      }
    }, 450);
  }
  function ask(tip){ const r = R; if (r.done) return; gbAsk(r, S); gbFeed(S, tip); if (itemBtns()) S.querySelector('#gbAns').insertAdjacentHTML('beforeend', `<div class="gb-picks">${itemBtns()}</div>`); }
  function fightQ(){ const f = R.room.foe, charge = f.boss && f.turn % 3 === 2; R.stage = 'fight'; ask(charge ? `<b class="rc-bad">The ${esc(f.name.toLowerCase())} is charging up!</b> A wrong answer now costs 2 hearts.` : `Answer right to hit the ${esc(f.name.toLowerCase())}. Three right in a row is a critical hit.`); }
  // you take a hit (a shield blocks it)
  function hurt(n, why){
    const r = R; if (r.inv.shield){ r.inv.shield--; gmEvent(S, {icon: 'shield', title: 'Blocked!', tone: 'good', text: `Your shield took the hit. <b>${r.inv.shield}</b> left.`, ms: 1200}); draw(); return false; }
    r.hp -= n; S.querySelector('#drFx').innerHTML = '<rect class="dr-hurt" width="1440" height="420" fill="#e5383b"/>'; draw();
    gmEvent(S, r.hp > 0 ? {icon: 'broken', title: why, tone: 'bad', text: `You lose ${n === 1 ? 'a heart' : n + ' hearts'}. <b>${r.hp}</b> left.`, ms: 1300} : {icon: 'broken', title: 'Last heart gone', tone: 'bad', ms: 1300});
    return true;
  }
  const pop = (txt, c) => { S.querySelector('#drFx').innerHTML = `<g class="gb-pop" transform="translate(720 120)"><text text-anchor="middle" font-family="'Archivo Black', sans-serif" font-size="44" fill="${c}" stroke="${O}" stroke-width="2">${txt}</text></g>`; };
  function answer(i){
    const r = R; if (r.locked || r.done || !['fight', 'trap', 'treasure', 'vault', 'study'].includes(r.stage)) return;
    const ok = gbMark(r, S, i), st = r.stage; S.querySelectorAll('.dr-use').forEach(b => b.remove());
    r.streak = ok ? r.streak + 1 : 0;
    let note = '', cont;
    if (st === 'fight'){
      const f = r.room.foe, charge = f.boss && f.turn % 3 === 2; f.turn++;
      if (ok){ const crit = r.streak >= 3; if (crit) r.streak = 0; const d = crit ? 2 : 1; f.hp -= d; pop(crit ? `CRIT -${d}` : `-${d}`, crit ? '#ffd34d' : '#fff'); draw();
        if (crit) gmEvent(S, {icon: 'burst', kicker: 'Three in a row', title: 'Critical hit!', tone: 'gold', text: 'Double damage.', ms: 1100});
        if (f.hp <= 0){ const g = f.boss ? 60 + r.floor * 4 : gbRand(4, 8) * 5 + r.floor * 2; r.gold += g; r.kills++; S.querySelector('#drRoom').innerHTML = '';
          if (f.boss){ r.max = Math.min(6, r.max + 1); r.hp = Math.min(r.max, r.hp + 1); gmEvent(S, {icon: 'flag', kicker: `Floor ${r.floor}`, title: 'Boss beaten!', tone: 'gold', text: `<b>+${g} gold</b> and <b>+1 max heart</b>.`, ms: 1700}); }
          else if (Math.random() < .2){ r.inv.key++; gmEvent(S, {icon: 'unlock', title: 'It dropped a key!', tone: 'good', text: `<b>+${g} gold</b> too.`, ms: 1300}); }
          draw(); note = ` <b class="rc-good">You beat the ${esc(f.name.toLowerCase())}!</b> +${g} gold.`; cont = down; }
        else { note = ` You hit it. ${f.hp} to go.`; cont = fightQ; } }
      else { note = ' It hits you!'; if (!hurt(charge ? 2 : 1, charge ? 'Crushing charge!' : `The ${f.name.toLowerCase()} hits you`)) note = ' Your shield blocks its attack.'; cont = fightQ; }
    } else if (st === 'trap'){
      if (ok){ const g = gbRand(2, 5) * 5; r.gold += g; note = ` You disarm the trap and find <b>${g} gold</b> in it.`; }
      else { note = ' The trap goes off!'; if (!hurt(1, 'A trap!')) note = ' The trap goes off, but your shield blocks it.'; }
      cont = down;
    } else if (st === 'treasure'){
      const g = ok ? gbRand(4, 12) * 5 : gbRand(1, 3) * 5; r.gold += g; const key = ok && Math.random() < .35; if (key) r.inv.key++;
      note = ok ? ` The lock clicks open: <b>${g} gold</b>${key ? ' and a <b>key</b>' : ''}!` : ` The lock jams. You shake <b>${g} gold</b> loose through a crack.`;
      gmEvent(S, {icon: ok ? 'pile' : 'coins', title: ok ? 'Treasure!' : 'Jammed', tone: ok ? 'good' : 'info', text: `<b>+${g} gold</b>${key ? ' and a key' : ''}`, ms: 1200}); cont = down;
    } else if (st === 'vault'){
      const g = ok ? gbRand(16, 30) * 5 : gbRand(6, 10) * 5, item = ok ? ['potion', 'shield'][gbRand(0, 1)] : null; r.gold += g; if (item) r.inv[item]++;
      note = ok ? ` The vault swings open: <b>${g} gold</b> and a <b>${item}</b>!` : ` You only get the outer shelf open: <b>${g} gold</b>.`;
      gmEvent(S, {icon: 'pile', title: ok ? 'The vault is yours!' : 'Half the vault', tone: ok ? 'gold' : 'info', text: `<b>+${g} gold</b>${item ? ` and a ${item}` : ''}`, ms: 1400}); cont = down;
    } else if (st === 'study'){
      if (ok){ const h = Math.min(2, r.max - r.hp); r.hp += h; r.gold += 20; note = ` Time well spent: <b>+${h} heart${h === 1 ? '' : 's'}</b> and 20 gold.`; } else { note = ' You doze off. You still get some rest: +1 heart.'; r.hp = Math.min(r.max, r.hp + 1); }
      cont = down;
    }
    draw(); gbFeed(S, gmFeedHtml(r.q, i) + note); r.stage = 'wait';
    if (r.hp <= 0){ gmLater(finish, 1500); return; }
    r.cont = cont; if (ok && !gmEvBusy()) gmLater(() => { if (R.cont === cont && !R.done){ R.cont = null; cont(); } }, 1500); else gbNext(S, cont === down ? 'Onward →' : 'Next question →');
  }
  // down the stairs to the next floor
  function down(){ const r = R; if (r.done) return; r.floor++; if (r.floor % 10 === 0) gmEvent(S, {icon: 'flag', title: `Floor ${r.floor}!`, tone: 'gold', text: 'Deeper than most adventurers go.', ms: 1300}); S.querySelector('#drFx').innerHTML = '<rect class="dr-wipe" width="1440" height="420" fill="#000"/>'; gmLater(path, 350); }
  function shop(){
    const r = R; r.stage = 'shop'; r.lastShop = r.floor; S.querySelector('#drRoom').innerHTML = `<g transform="translate(720 250) scale(1.4)">${small('coins')}</g>`;
    S.querySelector('#gbTag').textContent = 'Shop'; S.querySelector('#gbQt').textContent = 'A hooded merchant opens a sack. “See anything you like?”';
    S.querySelector('#gbAns').innerHTML = `<div class="gb-picks">${[['potion', 'potion', 'Potion', '+1 heart when you drink it'], ['shield', 'shield', 'Shield', 'Blocks one hit'], ['key', 'unlock', 'Key', 'Opens a locked vault']].map(([k, ic, n, h]) => `<button class="rc-a gb-pick" data-gb="buy:${k}"${r.gold < PRICE[k] ? ' disabled' : ''}>${icB(ic)}<span>${n} · ${PRICE[k]} gold <small>${h}</small></span></button>`).join('')}<button class="rc-a gb-pick" data-gb="leave">${icB('flag')}<span>Leave the shop</span></button></div>`;
    gbFeed(S, `You have <b>${r.gold} gold</b>.`); draw();
  }
  function rest(){
    const r = R; r.stage = 'rest'; S.querySelector('#drRoom').innerHTML = `<g transform="translate(720 250) scale(1.4)">${small('heart')}</g>`;
    S.querySelector('#gbTag').textContent = 'Campfire'; S.querySelector('#gbQt').textContent = 'A warm fire in a quiet room. How do you spend the time?';
    S.querySelector('#gbAns').innerHTML = `<div class="gb-picks"><button class="rc-a gb-pick" data-gb="rest">${icB('heart')}<span>Rest <small>+1 heart</small></span></button><button class="rc-a gb-pick" data-gb="study">${icB('look')}<span>Study by the fire <small>Answer right: +2 hearts and 20 gold</small></span></button></div>`;
    gbFeed(S, r.hp >= r.max ? 'Your hearts are full, but studying still pays 20 gold.' : `You have ${r.hp} of ${r.max} hearts.`); draw();
  }
  function act(a){
    const r = R; if (r.done) return;
    if (a === 'potion'){ if (!r.inv.potion || r.hp >= r.max) return; r.inv.potion--; r.hp++; draw(); gmEvent(S, {icon: 'potion', title: 'Glug glug', tone: 'good', text: '<b>+1 heart</b>', ms: 1000}); S.querySelectorAll('.dr-use').forEach(b => b.remove()); if (r.stage === 'path') showPath(); return; }
    if (r.stage === 'path' && a[0] === 'd'){ const k = +a.slice(1), d = r.doors[k]; if (d == null) return; enter(d); return; }
    if (r.stage === 'shop'){
      if (a === 'leave'){ down(); return; }
      const k = a.slice(4); if (PRICE[k] && r.gold >= PRICE[k]){ r.gold -= PRICE[k]; r.inv[k]++; gbFeed(S, `You bought a <b>${k}</b>.`); shop(); gbFeed(S, `You bought a <b>${k}</b>. You have <b>${r.gold} gold</b> left.`); } return;
    }
    if (r.stage === 'rest'){
      if (a === 'rest'){ r.hp = Math.min(r.max, r.hp + 1); draw(); gbFeed(S, 'You wake up rested: +1 heart.'); r.stage = 'wait'; r.cont = down; gbNext(S, 'Onward →'); S.querySelectorAll('.gb-picks').forEach(b => b.remove()); return; }
      if (a === 'study'){ r.stage = 'study'; ask('Answer right to heal 2 hearts and earn 20 gold.'); }
    }
  }
  function next(){ const r = R, c = r.cont; r.cont = null; if (c) c(); }
  function finish(){
    const r = R; if (r.done) return; r.done = true; const prev = (GM.rec['dungeon-run'] || {}).best || 0;
    gmRec('dungeon-run', x => { x.best = Math.max(x.best || 0, r.floor); x.gold = Math.max(x.gold || 0, r.gold); });
    gbResult(S, r, {medal: r.floor, cls: r.floor > prev ? 'p1' : '', title: r.floor > prev ? 'A new deepest run!' : `You reached floor ${r.floor}.`, sub: `${r.gold} gold · ${r.kills} monster${r.kills === 1 ? '' : 's'} beaten · ${r.log.filter(l => l.ok).length} right out of ${r.log.length} · your best: floor ${Math.max(prev, r.floor)}`, again: 'Enter again'});
  }
  return {start, answer, act, next};
})();

/* =========================================================================================
   Tower defense: a path through the hills. Right answers pay for towers. Tap an empty spot to pick one of four
   kinds (arrows, frost, cannon, sniper), or a tower to upgrade or sell it. Between waves you get three questions to
   get ready (or start early for a bonus). Runners and armored brutes join later, and every fifth wave brings a boss.
   Survive as many waves as you can.
   ========================================================================================= */
GB['tower-defense'] = (() => {
  let R, S;
  const PATH = [[-40, 300], [260, 300], [260, 140], [620, 140], [620, 320], [980, 320], [980, 120], [1240, 120], [1240, 260], [1480, 260]];
  const SPOTS = [[160, 210], [400, 220], [520, 60], [760, 230], [830, 386], [1100, 220], [1080, 330], [1310, 140]];
  const plen = (() => { let n = 0; for (let k = 1; k < PATH.length; k++) n += Math.hypot(PATH[k][0] - PATH[k - 1][0], PATH[k][1] - PATH[k - 1][1]); return n; })();
  const at = d => { for (let k = 1; k < PATH.length; k++){ const [x1, y1] = PATH[k - 1], [x2, y2] = PATH[k], l = Math.hypot(x2 - x1, y2 - y1); if (d <= l) return [x1 + (x2 - x1) * d / l, y1 + (y2 - y1) * d / l]; d -= l; } return PATH[PATH.length - 1]; };
  // the four kinds of tower: name, cost, range, damage, time between shots, and what it's good at
  const TT = {
    arrow: {nm: 'Arrow tower', ic: '➶', cost: 40, rng: 165, dmg: 11, cd: 420, d: 'Fast shots at one enemy. Weak against armor.'},
    frost: {nm: 'Frost tower', ic: '❄', cost: 50, rng: 135, dmg: 3, cd: 900, d: 'Slows every enemy in range.'},
    cannon: {nm: 'Cannon', ic: '●', cost: 70, rng: 150, dmg: 22, cd: 1300, d: 'Blasts a whole group at once.'},
    sniper: {nm: 'Sniper tower', ic: '◎', cost: 80, rng: 470, dmg: 46, cd: 1900, d: 'Reaches almost anywhere and hits the toughest enemy.'},
  };
  const KINDS = Object.keys(TT), PREP = 3, MAXLV = 3;
  const upCost = t => Math.round(TT[t.k].cost * (t.lv === 1 ? 1.5 : 2.2));
  const stat = t => { const b = TT[t.k], i = t.lv - 1; return {rng: b.rng + (t.k === 'sniper' ? 0 : i * 18), dmg: b.dmg * [1, 1.6, 2.4][i], cd: b.cd * [1, .88, .76][i], slow: [1500, 2100, 2800][i]}; };
  // enemies: grunts, fast runners (from wave 3), armored brutes (from wave 4) and a boss every fifth wave
  const EN = {
    grunt: {hp: 1, sp: 1, c: '#a05cd6', bounty: 3, lives: 1},
    runner: {hp: .55, sp: 1.85, c: '#ff8f3d', bounty: 3, lives: 1},
    brute: {hp: 2.6, sp: .68, c: '#5a6472', bounty: 6, lives: 2, armor: true},
    boss: {hp: 14, sp: .55, c: '#6b3fa0', bounty: 60, lives: 5, boss: true},
  };
  function mk(k, w, d){ const t = EN[k], hp = Math.round((24 + w * 12) * Math.pow(1.14, w - 1) * t.hp); return {k, d: d || 0, hp, max: hp, sp: (1.25 + w * .05 + Math.random() * .25) * t.sp, slowT: 0}; }
  function start(r, st){
    R = r; S = st; r.coins = 70; r.lives = 12; r.wave = 0; r.en = []; r.towers = SPOTS.map(() => null); r.fx = []; r.phase = 'prep'; r.prep = PREP; r.sel = -1; r.q2 = []; r.kills = 0; r.bosses = 0; r.barH = '';
    const anim = gbMot(), O = '#2b3a1d', pd = PATH.map(([x, y], k) => (k ? 'L' : 'M') + x + ' ' + y).join(' ');
    const tree = (x, y, sc, k) => `<g transform="translate(${x} ${y}) scale(${sc})"><ellipse cx="0" cy="26" rx="34" ry="8" fill="#000" opacity=".15"/><rect x="-6" y="0" width="12" height="28" fill="#7a4a24" stroke="#3b200c" stroke-width="2.5"/><g>${anim ? `<animateTransform attributeName="transform" type="rotate" values="-2 0 20;2 0 20;-2 0 20" dur="${3.5 + k * .4}s" repeatCount="indefinite"/>` : ''}<circle cx="-16" cy="-8" r="22" fill="#3f9a4a" stroke="${O}" stroke-width="3"/><circle cx="16" cy="-8" r="22" fill="#3f9a4a" stroke="${O}" stroke-width="3"/><circle cx="0" cy="-26" r="26" fill="#4cab55" stroke="${O}" stroke-width="3"/><circle cx="-8" cy="-34" r="8" fill="#7ad06a" opacity=".7"/>${k % 2 ? '<circle cx="12" cy="-14" r="4" fill="#e5383b"/><circle cx="-14" cy="-4" r="4" fill="#e5383b"/>' : ''}</g></g>`;
    const rock = (x, y, sc) => `<g transform="translate(${x} ${y}) scale(${sc})"><path d="M-22 10 L-16 -10 L0 -16 L18 -8 L24 10Z" fill="#9aa3ad" stroke="#4a525c" stroke-width="3" stroke-linejoin="round"/><path d="M-10 -8 L2 -12 L10 -4" stroke="#c3cad2" stroke-width="3" fill="none"/></g>`;
    const flowers = (x, y) => `<g transform="translate(${x} ${y})">${[[0, 0, '#fff'], [12, 6, '#ffd34d'], [-10, 8, '#ff8fb0'], [6, -8, '#fff']].map(([dx, dy, c]) => `<circle cx="${dx}" cy="${dy}" r="4" fill="${c}" stroke="#5a7a3a" stroke-width="1"/><circle cx="${dx}" cy="${dy}" r="1.5" fill="#f2b625"/>`).join('')}</g>`;
    gbFrame(st, `<svg class="rc-scene td-map" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="tdGr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8ed46a"/><stop offset="1" stop-color="#76c05a"/></linearGradient></defs><rect width="1440" height="420" fill="url(#tdGr)"/>
      <g fill="#6fb552" opacity=".6">${Array.from({length: 46}, (_, k) => `<path d="M${(k * 173) % 1440} ${(k * 89) % 420} l4 -10 l3 9 l4 -8 l3 9Z"/>`).join('')}</g>
      <g transform="translate(500 402)"><ellipse rx="110" ry="30" fill="#3fa3d6" stroke="#2a6a8a" stroke-width="4"/><ellipse rx="96" ry="22" fill="#5cc0ec"/><path d="M-50 -4 q12 -5 24 0 M10 6 q12 -5 24 0" stroke="#d8f2ff" stroke-width="3" fill="none"/><ellipse cx="60" cy="-6" rx="12" ry="5" fill="#4cab55"/></g>
      <path d="${pd}" stroke="#a6845a" stroke-width="66" fill="none" stroke-linejoin="round"/><path d="${pd}" stroke="#dcbd8c" stroke-width="56" fill="none" stroke-linejoin="round"/><path d="${pd}" stroke="#c9a472" stroke-width="4" fill="none" stroke-dasharray="2 22" stroke-linecap="round"/>
      <g fill="#b89a6a">${PATH.slice(1).map(([x, y], k) => { const [px, py] = PATH[k]; return Array.from({length: 4}, (_, j) => `<circle cx="${(px + (x - px) * (j + .5) / 4 + ((j * 7) % 3 - 1) * 12).toFixed(0)}" cy="${(py + (y - py) * (j + .5) / 4 + ((j * 5) % 3 - 1) * 12).toFixed(0)}" r="3"/>`).join(''); }).join('')}</g>
      <g transform="translate(0 300)"><path d="M-10 -70 Q30 -90 60 -60 Q80 -30 70 40 H-10Z" fill="#7a7a86" stroke="#3a3a44" stroke-width="4"/><path d="M-10 -34 Q20 -44 34 -24 Q40 0 36 30 H-10Z" fill="#1b1a22"/><circle cx="14" cy="-8" r="3" fill="#ff4a3a"/><circle cx="24" cy="-8" r="3" fill="#ff4a3a"/></g>
      ${tree(60, 120, 1, 0)}${tree(700, 70, 1.1, 1)}${tree(880, 120, .9, 2)}${tree(150, 380, 1, 3)}${tree(1300, 380, 1.05, 4)}${tree(1020, 40, .8, 5)}${tree(330, 50, .8, 6)}
      ${rock(1010, 392, 1)}${rock(560, 230, .8)}${rock(1200, 330, .9)}${rock(1400, 50, .8)}
      ${flowers(40, 210)}${flowers(320, 380)}${flowers(1060, 300)}${flowers(820, 270)}${flowers(1180, 170)}
      <g transform="translate(1400 262) scale(.85)"><ellipse cx="0" cy="14" rx="60" ry="10" fill="#000" opacity=".18"/><rect x="-44" y="-56" width="88" height="70" fill="#b8bec6" stroke="#4a525c" stroke-width="4"/>${[-44, -22, 0, 22].map(x => `<rect x="${x}" y="-68" width="14" height="14" fill="#b8bec6" stroke="#4a525c" stroke-width="3"/>`).join('')}<path d="M-12 14 V-14 Q0 -28 12 -14 V14Z" fill="#6b4a2a" stroke="#3b200c" stroke-width="3"/><path d="M-44 -30 H44 M-44 -6 H-14 M14 -6 H44" stroke="#9aa3ad" stroke-width="2"/>
        <rect x="12" y="-92" width="28" height="106" fill="#c8ced6" stroke="#4a525c" stroke-width="4"/><path d="M6 -92 L26 -122 L46 -92Z" fill="#2f7de1" stroke="#12264f" stroke-width="3"/><rect x="22" y="-70" width="8" height="16" rx="4" fill="#1b1d24"/>
        <path d="M26 -122 V-150" stroke="#4a525c" stroke-width="3"/><path d="M26 -150 L-2 -142 L26 -134Z" fill="#e5383b">${anim ? '<animateTransform attributeName="transform" type="skewY" values="0;-8;0" dur="1.4s" repeatCount="indefinite"/>' : ''}</path></g>
      <g id="tdRange"></g>
      <g id="tdSpots">${SPOTS.map(([x, y], k) => `<g class="td-spot" data-gb="s${k}" transform="translate(${x} ${y})"></g>`).join('')}</g>
      <g id="tdEn"></g><g id="tdShots"></g></svg><div class="td-bar" id="tdBar"></div>`, '← Leave the hills', '');
    draw(); ask();
    gmEvery(tick, 50);
  }
  // one tower, drawn by kind, with its level on a badge
  function towerSvg(t){
    const O = '#3a4256', base = `<ellipse cx="0" cy="22" rx="30" ry="7" fill="rgba(0,0,0,.2)"/>`;
    const badge = `<circle cx="-16" cy="14" r="9" fill="#fff" stroke="${O}" stroke-width="2"/><text x="-16" y="19" text-anchor="middle" font-size="13" font-weight="800" fill="#1b1d24">${t.lv}</text>`;
    const up = t.lv < MAXLV && R.coins >= upCost(t) ? '<circle cx="22" cy="-44" r="10" fill="#3fbf6a"/><text x="22" y="-39" text-anchor="middle" font-size="14" font-weight="800" fill="#fff">↑</text>' : '';
    const tops = {
      arrow: `<path d="M-20 22 L-18 -22 H18 L20 22Z" fill="#b8a888" stroke="${O}" stroke-width="3.5"/><path d="M-19 0 H19 M-18 -12 H18 M-8 -22 V-12 M8 -12 V0" stroke="${O}" stroke-width="1.5" opacity=".5"/><path d="M-24 -22 H24 V-32 H16 V-26 H8 V-32 H-8 V-26 H-16 V-32 H-24Z" fill="#9a8a6a" stroke="${O}" stroke-width="3"/><rect x="-4" y="-6" width="8" height="18" rx="4" fill="#1b1d24"/><path d="M0 -32 V-52" stroke="${O}" stroke-width="3"/><path d="M0 -52 L18 -46 L0 -40Z" fill="#3fbf6a" stroke="${O}" stroke-width="1.5"/>`,
      frost: `<path d="M-20 22 L-18 -18 H18 L20 22Z" fill="#a9c8e0" stroke="${O}" stroke-width="3.5"/><path d="M-19 2 H19 M-18 -8 H18" stroke="#6a8aa6" stroke-width="1.5"/><path d="M-22 -18 H22 L16 -26 H-16Z" fill="#8ab0cc" stroke="${O}" stroke-width="3"/><path d="M0 -62 L13 -40 L0 -26 L-13 -40Z" fill="#8ee0ff" stroke="#2a5a7a" stroke-width="3"/><path d="M0 -56 L5 -42" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/>`,
      cannon: `<path d="M-24 22 L-21 -4 H21 L24 22Z" fill="#6a6f7a" stroke="${O}" stroke-width="3.5"/><path d="M-22 8 H22" stroke="#4a4f5a" stroke-width="2"/><g transform="rotate(-28 0 -10)"><rect x="-2" y="-18" width="34" height="14" rx="6" fill="#2b2f38" stroke="#12141a" stroke-width="2.5"/><rect x="28" y="-19" width="6" height="16" rx="2" fill="#4a4f5a"/></g><circle cy="-10" r="13" fill="#3a3f4a" stroke="#12141a" stroke-width="3"/><circle cx="-4" cy="-14" r="3" fill="#fff" opacity=".35"/>`,
      sniper: `<path d="M-13 22 L-10 -46 H10 L13 22Z" fill="#c8b48a" stroke="${O}" stroke-width="3.5"/><path d="M-12 0 H12 M-11 -24 H11" stroke="${O}" stroke-width="1.5" opacity=".5"/><path d="M-18 -46 H18 V-54 H-18Z" fill="#9a8a6a" stroke="${O}" stroke-width="3"/><path d="M-6 -58 H14" stroke="#1b1d24" stroke-width="5" stroke-linecap="round"/><circle cx="16" cy="-58" r="4" fill="#e5383b"/>`,
    };
    return base + tops[t.k] + badge + up;
  }
  function draw(){
    const r = R;
    S.querySelector('#gbChips').innerHTML = gbChip(r.coins, 'coins') + gbChip(Math.max(0, r.lives), 'lives') + gbChip(r.wave, 'wave');
    const cheap = Math.min(...KINDS.map(k => TT[k].cost));
    r.towers.forEach((t, k) => { const g = S.querySelector(`.td-spot[data-gb="s${k}"]`), sel = r.sel === k;
      g.innerHTML = (sel ? '<circle r="40" fill="none" stroke="#ffd34d" stroke-width="5"/>' : '') + (t ? towerSvg(t)
        : `<circle r="30" fill="rgba(255,255,255,${r.coins >= cheap ? .55 : .25})" stroke="#fff" stroke-width="3" stroke-dasharray="6 5"/><text y="9" text-anchor="middle" font-size="26" font-weight="800" fill="#2b4a1d">+</text>`);
      g.classList.toggle('can', !t && r.coins >= cheap && !sel); });
    const t = r.towers[r.sel], [sx, sy] = SPOTS[r.sel] || [];
    S.querySelector('#tdRange').innerHTML = t ? `<circle cx="${sx}" cy="${sy}" r="${stat(t).rng}" fill="rgba(255,255,255,.12)" stroke="#fff" stroke-width="3" stroke-dasharray="10 8"/>` : '';
    bar(); meter();
  }
  // the strip under the map: what you can build or do right now
  function bar(){
    const r = R; let h;
    const btn = (gb, ic, title, sub, on, cls) => `<button class="td-b${cls ? ' ' + cls : ''}" data-gb="${gb}"${on ? '' : ' disabled'}><span class="td-ic">${ic}</span><span><b>${title}</b><small>${sub}</small></span></button>`;
    if (r.sel >= 0 && !r.towers[r.sel]){
      h = `<span class="td-lab">Build here</span>${KINDS.map(k => btn('b' + k, TT[k].ic, `${TT[k].nm} · ${TT[k].cost}`, TT[k].d, r.coins >= TT[k].cost)).join('')}${btn('x', '✕', 'Cancel', '', true, 'td-x')}`;
    } else if (r.sel >= 0){
      const t = r.towers[r.sel], refund = Math.floor(t.spent * .6);
      h = `<span class="td-lab">${TT[t.k].nm} · level ${t.lv}</span>${t.lv < MAXLV ? btn('up', '↑', `Upgrade · ${upCost(t)}`, `Level ${t.lv + 1}: more damage${t.k === 'sniper' ? '' : ' and range'}`, r.coins >= upCost(t)) : btn('up', '★', 'Top level', 'Fully upgraded', false)}${btn('sell', '$', `Sell · +${refund}`, 'Get some coins back', true)}${btn('x', '✕', 'Done', '', true, 'td-x')}`;
    } else if (r.phase === 'prep'){
      h = `<span class="td-lab">${r.wave ? `Wave ${r.wave} cleared. ` : ''}Get ready: ${r.prep} question${r.prep === 1 ? '' : 's'} before wave ${r.wave + 1}${(r.wave + 1) % 5 ? '' : ' (a boss!)'}</span>${btn('go', '▶', 'Start the wave now', `+${r.prep * 10} coins for starting early`, true, 'td-go')}`;
    } else h = `<span class="td-lab">Tap a spot on the map to build, or a tower to upgrade it.</span>`;
    if (h !== r.barH){ r.barH = h; S.querySelector('#tdBar').innerHTML = h; }
  }
  function meter(){
    const r = R, left = r.en.length + r.q2.length;
    gbMeter(S, r.phase === 'prep' ? `<span>${r.wave ? 'Between waves' : 'Before the first wave'}</span><b>${r.prep} to go</b>` : `<span>Wave ${r.wave}${r.boss ? ' · boss' : ''}</span><b>${left} enem${left === 1 ? 'y' : 'ies'} left</b>`);
  }
  function ask(){ const r = R; if (r.done) return; gbAsk(r, S); gbFeed(S, r.phase === 'prep' ? 'Right answers earn coins. Build towers before the wave comes.' : 'Right answers earn coins (more for streaks). Build towers to stop the enemies.'); }
  function answer(i){
    const r = R; if (r.locked || r.done) return;
    const ok = gbMark(r, S, i);
    if (ok){ r.streak = (r.streak || 0) + 1; const g = 20 + Math.min(4, r.streak - 1) * 5; r.coins += g; gbFeed(S, gmFeedHtml(r.q, i) + ` <b>+${g} coins.</b>`); gmLater(ask, 900); }
    else { r.streak = 0; gbFeed(S, gmFeedHtml(r.q, i)); gbNext(S); }
    if (r.phase === 'prep' && --r.prep <= 0) startWave(); else draw();
  }
  function startWave(){
    const r = R; if (r.done || r.phase !== 'prep') return;
    r.wave++; r.phase = 'wave'; const w = r.wave, n = 5 + w * 2; r.boss = w % 5 === 0;
    r.q2 = Array.from({length: n}, (_, k) => w >= 4 && k % 4 === 3 ? 'brute' : w >= 3 && k % 3 === 2 ? 'runner' : 'grunt');
    if (r.boss) r.q2.push('boss');
    r.gap = 0; draw();
    if (r.boss) gmEvent(S, {icon: 'skull', kicker: `Wave ${w}`, title: 'A boss is coming!', tone: 'bad', text: `The troll king marches with ${n} enemies. It costs 5 lives if it gets through, and calls for help when it’s hurt.`, ms: 2200});
    else gmToast(S, {icon: 'flag', tone: 'info', html: `<b>Wave ${w}</b> · ${n} enemies${w === 3 ? '. Fast runners join in!' : w === 4 ? '. Armored brutes join in! Arrows barely scratch them.' : ''}`});
  }
  function hit(e, dmg, kind){ e.hp -= kind === 'arrow' && EN[e.k].armor ? dmg * .4 : dmg; }
  function tick(){
    const r = R; if (r.done) return; const now = Date.now();
    if (r.phase === 'wave' && r.q2.length && now - r.gap > Math.max(380, 950 - r.wave * 35)){ r.gap = now; r.en.push(mk(r.q2.shift(), r.wave)); }
    r.en.forEach(e => { e.d += e.sp * 1.8 * (e.slowT > now ? .45 : 1); });
    // the boss calls for help once it's down to half health
    r.en.filter(e => e.k === 'boss' && !e.called && e.hp < e.max / 2).forEach(e => { e.called = true; for (let k = 1; k <= 4; k++) r.en.push(mk('grunt', r.wave, Math.max(0, e.d - k * 34))); gmToast(S, {icon: 'alert', tone: 'bad', html: 'The troll king calls for help! <b>4 more enemies.</b>'}); });
    const gone = r.en.filter(e => e.d >= plen);
    if (gone.length){ r.lives -= gone.reduce((n, e) => n + EN[e.k].lives, 0); r.en = r.en.filter(e => e.d < plen); draw(); if (r.lives <= 0){ finish(); return; } }
    // towers fire
    r.fx = r.fx.filter(f => now - f.t < (f.k === 'cannon' ? 260 : f.k === 'frost' ? 320 : 130));
    r.towers.forEach((t, k) => { if (!t) return; const s = stat(t); if (now - (t.last || 0) < s.cd) return; const [tx, ty] = SPOTS[k];
      const inR = r.en.filter(e => { const [x, y] = at(e.d); return Math.hypot(x - tx, y - ty) < s.rng; }); if (!inR.length) return; t.last = now;
      if (t.k === 'frost'){ inR.forEach(e => { hit(e, s.dmg, 'frost'); e.slowT = now + s.slow; }); r.fx.push({k: 'frost', x: tx, y: ty, rr: s.rng, t: now}); return; }
      const tgt = t.k === 'sniper' ? inR.sort((a, b) => b.hp - a.hp)[0] : inR.sort((a, b) => b.d - a.d)[0], [x, y] = at(tgt.d);
      if (t.k === 'cannon'){ r.en.forEach(e => { const [ex, ey] = at(e.d); if (Math.hypot(ex - x, ey - y) < 75) hit(e, s.dmg, 'cannon'); }); r.fx.push({k: 'cannon', x1: tx, y1: ty - 14, x, y, t: now}); }
      else { hit(tgt, s.dmg, t.k); r.fx.push({k: t.k, x1: tx, y1: ty - (t.k === 'sniper' ? 58 : 30), x, y, t: now}); } });
    const dead = r.en.filter(e => e.hp <= 0);
    if (dead.length){ r.en = r.en.filter(e => e.hp > 0); r.kills += dead.length; r.coins += dead.reduce((n, e) => n + EN[e.k].bounty, 0);
      if (dead.some(e => e.k === 'boss')){ r.bosses++; gmToast(S, {icon: 'sword', tone: 'good', html: '<b>The troll king is down!</b> +60 coins.'}); }
      draw(); }
    if (r.phase === 'wave' && !r.q2.length && !r.en.length){ const b = 15 + r.wave * 3; r.coins += b; r.phase = 'prep'; r.prep = PREP; r.boss = false; draw();
      gmToast(S, {icon: 'shield', tone: 'good', html: `<b>Wave ${r.wave} cleared!</b> +${b} coins. You have ${PREP} questions to get ready.`}); }
    else if (Math.floor(now / 500) !== r.m5){ r.m5 = Math.floor(now / 500); meter(); bar(); }
    S.querySelector('#tdEn').innerHTML = r.en.map(e => { const [x, y] = at(e.d), T = EN[e.k], s = T.boss ? 2.3 : e.k === 'brute' ? 1.35 : e.k === 'runner' ? .85 : 1, cold = e.slowT > now;
      return `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="12" rx="16" ry="5" fill="rgba(0,0,0,.2)"/>${cold ? '<circle r="22" fill="#9fdcff" opacity=".45"/>' : ''}<path d="M-16 10 Q-18 -16 0 -16 Q18 -16 16 10 Q8 14 0 10 Q-8 14 -16 10Z" fill="${T.c}" stroke="${cold ? '#2a6a9a' : '#3a2050'}" stroke-width="3"/>${T.armor ? '<path d="M-14 -4 Q0 -14 14 -4 V4 Q0 -4 -14 4Z" fill="#9aa3ad" stroke="#3a2050" stroke-width="2"/>' : ''}<ellipse cx="-6" cy="-9" rx="4" ry="2.5" fill="#fff" opacity=".5"/><circle cx="-5" cy="-2" r="3.5" fill="#fff"/><circle cx="5" cy="-2" r="3.5" fill="#fff"/><circle cx="-4" cy="-1" r="1.6" fill="#1b1d24"/><circle cx="6" cy="-1" r="1.6" fill="#1b1d24"/>${T.boss ? '<path d="M-10 -15 L-12 -26 L-5 -20 L0 -28 L5 -20 L12 -26 L10 -15Z" fill="#ffd34d" stroke="#3a2050" stroke-width="2"/>' : ''}${e.k === 'runner' ? '<path d="M-22 -2 H-30 M-22 4 H-28" stroke="#fff" stroke-width="2" stroke-linecap="round"/>' : ''}<rect x="-16" y="-${T.boss ? 34 : 26}" width="32" height="5" fill="#3a2050"/><rect x="-16" y="-${T.boss ? 34 : 26}" width="${Math.max(0, 32 * e.hp / e.max)}" height="5" fill="${T.boss ? '#e5383b' : '#3fbf6a'}"/></g>`; }).join('');
    S.querySelector('#tdShots').innerHTML = r.fx.map(f => f.k === 'frost' ? `<circle cx="${f.x}" cy="${f.y}" r="${f.rr * Math.min(1, (now - f.t) / 300)}" fill="rgba(159,220,255,.18)" stroke="#9fdcff" stroke-width="4"/>`
      : f.k === 'cannon' ? `<path d="M${f.x1} ${f.y1} L${f.x} ${f.y}" stroke="#2b2f38" stroke-width="4" stroke-dasharray="6 10"/><circle cx="${f.x}" cy="${f.y}" r="${30 + (now - f.t) / 6}" fill="#ff9a3d" opacity="${Math.max(0, .7 - (now - f.t) / 380)}"/>`
      : `<path d="M${f.x1} ${f.y1} L${f.x} ${f.y}" stroke="${f.k === 'sniper' ? '#e5383b' : '#ffd34d'}" stroke-width="${f.k === 'sniper' ? 3 : 5}" stroke-linecap="round"/>`).join('');
  }
  function act(a){
    const r = R; if (r.done) return;
    if (/^s\d$/.test(a)){ const k = +a.slice(1); r.sel = r.sel === k ? -1 : k; draw(); return; }
    if (a === 'x'){ r.sel = -1; draw(); return; }
    if (a === 'go'){ if (r.phase !== 'prep') return; const b = r.prep * 10; r.coins += b; r.sel = -1; startWave(); return; }
    const t = r.towers[r.sel];
    if (a[0] === 'b' && r.sel >= 0 && !t){ const k = a.slice(1), c = (TT[k] || {}).cost; if (!c || r.coins < c) return; r.coins -= c; r.towers[r.sel] = {k, lv: 1, spent: c, last: 0}; r.sel = -1; draw(); return; }
    if (a === 'up' && t && t.lv < MAXLV){ const c = upCost(t); if (r.coins < c) return; r.coins -= c; t.spent += c; t.lv++; draw(); return; }
    if (a === 'sell' && t){ r.coins += Math.floor(t.spent * .6); r.towers[r.sel] = null; r.sel = -1; draw(); }
  }
  function finish(){
    const r = R; if (r.done) return; r.done = true; const prev = (GM.rec['tower-defense'] || {}).best || 0, w = Math.max(0, r.wave - 1);
    gmRec('tower-defense', x => { x.best = Math.max(x.best || 0, w); });
    const kinds = [...new Set(r.towers.filter(Boolean).map(t => TT[t.k].nm.toLowerCase()))];
    gbResult(S, r, {medal: w, cls: w > prev ? 'p1' : '', title: w > prev ? 'A new record!' : `You held off ${w} wave${w === 1 ? '' : 's'}.`, sub: `${r.kills} enemies stopped${r.bosses ? ` · ${r.bosses} boss${r.bosses === 1 ? '' : 'es'} beaten` : ''} · ${r.towers.filter(Boolean).length} towers${kinds.length ? ` (${kinds.join(', ')})` : ''} · ${r.log.filter(l => l.ok).length} right out of ${r.log.length} · your best: ${Math.max(prev, w)} waves`, again: 'Defend again'});
  }
  return {start, answer, act, next: ask};
})();

/* =========================================================================================
   Monster brawl: an arena at night, turn by turn. Each round a pack of monsters shows what it will do next (bite,
   double bite, heal a friend, wind up a big smash). Right answers build a combo and let you pick a move: slash one
   monster, spin to hit them all, or dodge every attack and counter. Three right in a row unlocks a finisher.
   Clear a pack to pick a reward; every fifth round an ogre boss. How many rounds can you last?
   ========================================================================================= */
GB['monster-brawl'] = (() => {
  let R, S;
  const O = '#1b1726';
  // monster kinds: health, look, and how they choose what to do next
  const FOE = {
    goblin: {nm: 'Goblin', hp: 12, hpR: 2.5, c: '#7dc36b'},
    bat: {nm: 'Bat', hp: 9, hpR: 2, c: '#b98aff'},
    slime: {nm: 'Slime', hp: 18, hpR: 3.5, c: '#3fc6c0'},
    shaman: {nm: 'Shaman', hp: 11, hpR: 2.5, c: '#ff8f3d'},
    ogre: {nm: 'Ogre', hp: 50, hpR: 10, c: '#9a6a4a', boss: true},
  };
  const MOVES = {
    slash: {nm: 'Slash', ic: '⚔', d: 'Hit the monster you picked'},
    spin: {nm: 'Spin attack', ic: '↻', d: 'Hit every monster for a bit less'},
    dodge: {nm: 'Dodge', ic: '↯', d: 'Every attack misses you this turn, and your next slash counters for double'},
    fire: {nm: 'Fireball', ic: '✹', d: 'Set every monster burning for 3 turns'},
    bash: {nm: 'Shield bash', ic: '⛨', d: 'Hit the monster you picked and stun it for a turn'},
    heal: {nm: 'Second wind', ic: '✚', d: 'Heal 18 health'},
    fin: {nm: 'Finisher', ic: '★', d: 'Use your combo for a huge hit on every monster'},
  };
  const LEARN = ['fire', 'bash', 'heal'];
  const alive = () => R.foes.filter(f => f.hp > 0);
  function plan(f){
    const n = R.round, k = f.k, rnd = Math.random(), d = b => b + Math.floor(n * .7);
    if (k === 'ogre'){ const step = (f.step = ((f.step || 0) + 1) % 3); return step === 1 ? {t: 'hit', v: 5 + Math.floor(n * 1.5)} : step === 2 ? {t: 'wind'} : {t: 'smash', v: 14 + Math.floor(n * 2.5)}; }
    if (k === 'bat') return {t: 'hit2', v: 1 + Math.floor(n / 3)};
    if (k === 'slime') return rnd < .35 ? {t: 'grow', v: 4 + n} : {t: 'hit', v: d(2)};
    if (k === 'shaman'){ const hurt = alive().filter(g => g !== f && g.hp < g.max * .7); return hurt.length && rnd < .65 ? {t: 'mend', v: 6 + n * 2} : {t: 'zap', v: d(2)}; }
    return {t: 'hit', v: d(2)};
  }
  function mk(k){ const T = FOE[k], hp = Math.round(T.hp + T.hpR * R.round); const f = {k, hp, max: hp, burn: 0, stun: 0}; f.it = plan(f); return f; }
  function pack(n){
    if (n % 5 === 0) return ['ogre', ...(n >= 10 ? ['shaman'] : ['goblin'])];
    if (n === 1) return ['goblin', 'goblin'];
    if (n === 2) return ['goblin', 'bat'];
    if (n === 3) return ['slime', 'goblin', 'bat'];
    const pool = ['goblin', 'bat', 'slime', 'shaman'], c = Math.min(4, 2 + Math.floor(n / 3));
    return Array.from({length: c}, (_, i) => i === 0 && n >= 4 ? 'shaman' : pool[Math.floor(Math.random() * pool.length)]);
  }
  function start(r, st){
    R = r; S = st; r.hp = 80; r.max = 80; r.atk = 12; r.round = 0; r.combo = 0; r.best = 0; r.known = ['slash', 'spin', 'dodge']; r.counter = false; r.dodging = false; r.tgt = 0; r.kills = 0; r.stage = 'q'; r.foes = []; r.flash = [];
    const anim = gbMot();
    const fans = (y, n, sc, k) => `<g>${anim ? `<animateTransform attributeName="transform" type="translate" values="0 0;0 -3;0 0" dur="${.9 + k * .2}s" repeatCount="indefinite"/>` : ''}${Array.from({length: n}, (_, i) => { const x = (i + .5) * 1440 / n + ((i * 37) % 11 - 5), c = ['#e5383b', '#2f7de1', '#ffd34d', '#4caf6a', '#b98aff', '#ff8f3d'][(i * 5 + k) % 6]; return `<g transform="translate(${x.toFixed(0)} ${y}) scale(${sc})"><path d="M-12 10 Q-12 -6 0 -6 Q12 -6 12 10Z" fill="${c}"/><circle cy="-14" r="8" fill="${['#f1c7a0', '#c68a5a', '#8a5a3a', '#f5d6b8'][(i + k) % 4]}"/>${i % 4 === 0 ? `<path d="M8 -4 L16 -26" stroke="${c}" stroke-width="4" stroke-linecap="round"/>` : ''}</g>`; }).join('')}</g>`;
    const arch = x => `<g transform="translate(${x} 132)"><path d="M-34 0 V-34 Q0 -70 34 -34 V0Z" fill="#1b1726" stroke="#5a4a3a" stroke-width="4"/><path d="M-34 -34 Q0 -70 34 -34" stroke="#8a7458" stroke-width="6" fill="none"/></g>`;
    const banner = (x, c) => `<g transform="translate(${x} 0)"><path d="M-3 0 V112" stroke="#5a4a3a" stroke-width="5"/><path d="M0 8 H36 V70 L18 58 L0 70Z" fill="${c}" stroke="${O}" stroke-width="3">${anim ? `<animateTransform attributeName="transform" type="skewY" values="0;4;0" dur="2.4s" repeatCount="indefinite"/>` : ''}</path><circle cx="18" cy="32" r="8" fill="#ffd34d" stroke="${O}" stroke-width="2"/></g>`;
    const brazier = (x, y) => `<g transform="translate(${x} ${y})"><circle cy="-30" r="70" fill="#ff9a3d" opacity=".1"/><path d="M-20 -10 H20 L14 6 H-14Z" fill="#4a4a55" stroke="${O}" stroke-width="3"/><path d="M-4 6 V34 M4 6 V34 M-14 34 H14" stroke="#4a4a55" stroke-width="5"/><path class="dr-flame" d="M0 -46 Q24 -16 0 -8 Q-24 -16 0 -46Z" fill="#ff9a3d"/><path d="M0 -30 Q10 -14 0 -9 Q-10 -14 0 -30Z" fill="#ffe27a"/></g>`;
    gbFrame(st, `<svg class="rc-scene mb-arena" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMid slice"><defs><radialGradient id="mbSand" cx=".5" cy=".5" r=".55"><stop offset="0" stop-color="#e8c890"/><stop offset="1" stop-color="#c99a5e"/></radialGradient><linearGradient id="mbSky2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2450"/><stop offset="1" stop-color="#6a4a7a"/></linearGradient></defs>
      <rect width="1440" height="420" fill="url(#mbSky2)"/>${Array.from({length: 22}, (_, k) => `<circle cx="${(k * 199) % 1440}" cy="${(k * 61) % 40}" r="2" fill="#fff" opacity=".6"/>`).join('')}
      <path d="M0 40 H1440 V160 H0Z" fill="#8a7458"/><path d="M0 40 H1440 M0 74 H1440 M0 108 H1440" stroke="#5a4a3a" stroke-width="4"/>
      ${fans(66, 48, .9, 0)}${fans(100, 44, 1, 1)}
      <path d="M0 112 H1440 V160 H0Z" fill="#9a8466" stroke="#5a4a3a" stroke-width="4"/>${[120, 360, 600, 840, 1080, 1320].map(arch).join('')}
      ${[300, 520, 920, 1140].map((x, k) => banner(x, ['#e5383b', '#2f7de1', '#2f7de1', '#e5383b'][k])).join('')}
      <ellipse cx="720" cy="310" rx="800" ry="190" fill="#6a5a44"/><ellipse cx="720" cy="314" rx="770" ry="176" fill="url(#mbSand)"/>
      <ellipse cx="720" cy="290" rx="520" ry="100" fill="none" stroke="#b88a52" stroke-width="3" stroke-dasharray="14 12" opacity=".7"/>
      <g fill="#b88a52" opacity=".5">${Array.from({length: 40}, (_, k) => `<ellipse cx="${(k * 157) % 1440}" cy="${170 + (k * 67) % 240}" rx="${3 + k % 3}" ry="2"/>`).join('')}</g>
      ${brazier(60, 220)}${brazier(1380, 220)}
      <g transform="translate(330 300)" id="mbHero"><g id="mbHeroIn">${heroSvg()}</g></g><g id="mbFoes"></g><g id="mbFx2"></g></svg>`, '← Escape the arena', '');
    nextRound();
  }
  function heroSvg(){ return `<ellipse cy="40" rx="34" ry="9" fill="rgba(0,0,0,.3)"/><g transform="scale(1.4)"><path d="M-10 18 V28 M10 18 V28" stroke="#5a6472" stroke-width="7" stroke-linecap="round"/><path d="M-16 -6 Q-18 22 0 22 Q18 22 16 -6Z" fill="#2f7de1" stroke="#12264f" stroke-width="3"/><path d="M-14 -2 H14 L12 10 H-12Z" fill="#c3cad2" stroke="#12264f" stroke-width="2.5"/><path d="M-12 10 H12" stroke="#7a4a24" stroke-width="4"/><circle cx="0" cy="10" r="3" fill="#ffd34d"/>
      <path d="M-30 -10 Q-32 8 -22 18 Q-12 8 -14 -10Z" fill="#e5383b" stroke="#12264f" stroke-width="3"/><path d="M-22 -6 V12 M-28 2 H-16" stroke="#ffd34d" stroke-width="3"/>
      <circle cy="-18" r="14" fill="#f1c7a0" stroke="#12264f" stroke-width="3"/><circle cx="-5" cy="-17" r="2.2" fill="#12264f"/><circle cx="5" cy="-17" r="2.2" fill="#12264f"/><path d="M-4 -10 Q0 -7 4 -10" stroke="#12264f" stroke-width="2" fill="none"/>
      <path d="M-15 -20 Q-16 -36 0 -36 Q16 -36 15 -20 H10 V-26 H-10 V-20Z" fill="#c3cad2" stroke="#12264f" stroke-width="3"/><path d="M0 -36 Q10 -48 22 -40 Q12 -38 6 -32Z" fill="#e5383b" stroke="#12264f" stroke-width="2"/>
      <circle cx="17" cy="4" r="5" fill="#f1c7a0" stroke="#12264f" stroke-width="2.5"/><path d="M18 2 L42 -22" stroke="#dfe6ee" stroke-width="6" stroke-linecap="round"/><path d="M14 -2 L22 6" stroke="#ffd34d" stroke-width="5" stroke-linecap="round"/></g>`; }
  function foeSvg(f){
    const T = FOE[f.k], c = T.c, eyes = `<circle cx="-6" cy="-6" r="4.5" fill="#fff"/><circle cx="6" cy="-6" r="4.5" fill="#fff"/><circle cx="-5" cy="-5" r="2" fill="#1b1d24"/><circle cx="7" cy="-5" r="2" fill="#1b1d24"/>`;
    const body = {
      goblin: `<path d="M-14 -12 L-30 -22 L-14 -4 M14 -12 L30 -22 L14 -4" fill="${c}" stroke="${O}" stroke-width="3"/><path d="M-18 22 Q-20 -22 0 -22 Q20 -22 18 22Z" fill="${c}" stroke="${O}" stroke-width="3"/>${eyes}<path d="M-7 6 L-3 10 L1 6 L5 10" stroke="#fff" stroke-width="2" fill="none"/><path d="M20 10 L34 -14" stroke="#8a6a3a" stroke-width="5" stroke-linecap="round"/>`,
      bat: `<path d="M-12 -2 Q-36 -26 -46 -2 Q-36 -8 -30 4 Q-22 -6 -12 6Z M12 -2 Q36 -26 46 -2 Q36 -8 30 4 Q22 -6 12 6Z" fill="${c}" stroke="${O}" stroke-width="3"/><circle r="16" fill="${c}" stroke="${O}" stroke-width="3"/><path d="M-10 -12 L-12 -24 L-4 -14 M10 -12 L12 -24 L4 -14" fill="${c}" stroke="${O}" stroke-width="2.5"/>${eyes}<path d="M-4 6 L-2 10 L0 6 L2 10 L4 6" stroke="#fff" stroke-width="1.8" fill="none"/>`,
      slime: `<path d="M-26 22 Q-30 -24 0 -26 Q30 -24 26 22 Q14 28 0 22 Q-14 28 -26 22Z" fill="${c}" stroke="${O}" stroke-width="3" opacity=".92"/><ellipse cx="-10" cy="-14" rx="7" ry="4" fill="#fff" opacity=".45"/>${eyes}<path d="M-6 8 Q0 12 6 8" stroke="${O}" stroke-width="2.5" fill="none"/>`,
      shaman: `<path d="M-18 24 L-14 -10 Q0 -20 14 -10 L18 24Z" fill="${c}" stroke="${O}" stroke-width="3"/><path d="M-16 -8 Q0 -40 16 -8 Q0 -16 -16 -8Z" fill="#6b3fa0" stroke="${O}" stroke-width="3"/>${eyes}<path d="M-26 28 L-24 -30" stroke="#7a4a24" stroke-width="5" stroke-linecap="round"/><circle cx="-24" cy="-34" r="7" fill="#7dfcff" stroke="${O}" stroke-width="2.5"/>`,
      ogre: `<path d="M-30 30 Q-36 -30 0 -32 Q36 -30 30 30Z" fill="${c}" stroke="${O}" stroke-width="3.5"/><path d="M-12 -24 L-16 -38 L-6 -28 M12 -24 L16 -38 L6 -28" fill="#f4ecd8" stroke="${O}" stroke-width="2.5"/>${eyes}<path d="M-10 8 H10 M-8 8 V14 M8 8 V14" stroke="#fff" stroke-width="3"/><path d="M30 10 L46 -30" stroke="#6b4a2a" stroke-width="9" stroke-linecap="round"/><circle cx="47" cy="-33" r="10" fill="#6b4a2a" stroke="${O}" stroke-width="3"/>`,
    }[f.k];
    return body;
  }
  // what a monster will do, as a short label
  function intent(f){
    if (f.stun) return {ic: '✦', t: 'Stunned', cls: 'calm'};
    const i = f.it; return i.t === 'hit' ? {ic: '⚔', t: `${i.v}`, cls: 'atk'} : i.t === 'hit2' ? {ic: '⚔', t: `${i.v}×2`, cls: 'atk'} : i.t === 'zap' ? {ic: 'ϟ', t: `${i.v}`, cls: 'atk'} : i.t === 'smash' ? {ic: '!', t: `SMASH ${i.v}`, cls: 'big'}
      : i.t === 'wind' ? {ic: '…', t: 'Winding up', cls: 'warn'} : i.t === 'grow' ? {ic: '▲', t: `Grow ${i.v}`, cls: 'calm'} : {ic: '✚', t: `Heal ${i.v}`, cls: 'calm'};
  }
  const pos = (k, n) => { const xs = n === 1 ? [1020] : n === 2 ? [900, 1140] : n === 3 ? [820, 1020, 1220] : [760, 920, 1080, 1240]; return [xs[k], 300]; };
  function draw(){
    const r = R, fs = r.foes;
    S.querySelector('#gbChips').innerHTML = gbChip(r.round, 'round') + gbChip(r.kills, 'defeated');
    if (!fs[r.tgt] || fs[r.tgt].hp <= 0) r.tgt = Math.max(0, fs.findIndex(f => f.hp > 0));
    S.querySelector('#mbFoes').innerHTML = fs.map((f, k) => { if (f.hp <= 0) return ''; const [x, y] = pos(k, fs.length), T = FOE[f.k], s = T.boss ? 1.7 : 1.25, it = intent(f), sel = k === r.tgt && alive().length > 1;
      return `<g class="mb-foe${sel ? ' tgt' : ''}${r.flash.includes(k) ? ' hit' : ''}" data-gb="f${k}" transform="translate(${x} ${y})" id="mbF${k}"><ellipse cy="${30 * s}" rx="${30 * s}" ry="${8 * s}" fill="rgba(0,0,0,.25)"/>${sel ? `<ellipse cy="${30 * s}" rx="${40 * s}" ry="${12 * s}" fill="none" stroke="#ffd34d" stroke-width="4" stroke-dasharray="10 6"/>` : ''}<g transform="scale(${s})">${foeSvg(f)}</g>
        ${f.burn ? `<path d="M${18 * s} ${-8 * s} q8 -12 0 -22 q14 8 8 22Z" fill="#ff9a3d" stroke="#c2410c" stroke-width="2"/>` : ''}${f.stun ? `<text y="${-40 * s}" text-anchor="middle" font-size="22">✦ ✦</text>` : ''}
        <g transform="translate(0 ${-58 * s - 18})"><rect x="-62" y="-20" width="124" height="34" rx="10" class="mb-int ${it.cls}"/><text y="3" text-anchor="middle" font-size="17" font-weight="800" class="mb-int-t">${it.ic} ${it.t}</text></g>
        <g transform="translate(0 ${42 * s})"><rect x="-44" y="0" width="88" height="10" rx="5" fill="#2b2238"/><rect x="-44" y="0" width="${Math.max(0, 88 * f.hp / f.max)}" height="10" rx="5" fill="${T.boss ? '#e5383b' : '#3fbf6a'}"/><text y="28" text-anchor="middle" font-size="15" font-weight="700" fill="#2b2238">${T.nm} · ${Math.ceil(f.hp)}</text></g></g>`; }).join('');
    r.flash = []; S.querySelector('#mbHeroIn').classList.toggle('mb-dodge', r.dodging);
    gbMeter(S, `<span>Health</span>${gbBar(r.hp, r.max, r.hp > r.max * .35 ? '#3fbf6a' : '#e5383b')}<b>${Math.ceil(r.hp)}</b><span class="mb-combo${r.combo >= 3 ? ' hot' : ''}">Combo ${r.combo}${r.combo >= 3 ? ' · finisher ready' : ''}</span>`);
  }
  function fx(html, ms){ const g = S.querySelector('#mbFx2'), n = (R.fxN = (R.fxN || 0) + 1); g.innerHTML = html; gmLater(() => { if (R.fxN === n) g.innerHTML = ''; }, ms || 450); }
  function nextRound(){
    const r = R; r.round++; r.foes = []; r.foes = pack(r.round).map(mk); r.tgt = 0; r.dodging = false; draw();
    const boss = r.foes.some(f => FOE[f.k].boss);
    if (boss) gmEvent(S, {icon: 'skull', kicker: `Round ${r.round}`, title: 'The ogre enters!', tone: 'bad', text: 'Watch the sign above it. When it winds up, the next turn is a huge smash, so dodge it!', ms: 2200});
    else if (r.round === 1) gmEvent(S, {icon: 'sword', kicker: 'Round 1', title: 'Two goblins', tone: 'info', text: 'The sign above each monster shows what it will do next. Tap a monster to aim at it.', ms: 2200});
    else gmToast(S, {icon: 'sword', tone: 'info', html: `<b>Round ${r.round}:</b> ${r.foes.map(f => FOE[f.k].nm.toLowerCase()).join(', ')}`});
    ask();
  }
  function ask(){ const r = R; if (r.done) return; r.stage = 'q'; gbAsk(r, S); gbFeed(S, r.combo >= 3 ? 'Your finisher is ready. Answer right to use it.' : 'Answer right to pick a move. Three right in a row unlocks a finisher.'); }
  function answer(i){
    const r = R; if (r.locked || r.done || r.stage !== 'q') return;
    const ok = gbMark(r, S, i);
    if (!ok){ r.combo = 0; r.counter = false; draw(); gbFeed(S, gmFeedHtml(r.q, i) + ' <b>You stumble, and the monsters attack.</b>'); r.stage = 'wait'; gmLater(() => { if (enemyTurn() === 'ok'){ R.stage = 'next'; gbNext(S); } }, 700); return; }
    r.combo++; r.best = Math.max(r.best, r.combo); r.stage = 'pick'; draw();
    const list = [...r.known, ...(r.combo >= 3 ? ['fin'] : [])];
    gmLater(() => { if (R.done) return; gbPick(S, list.map(k => { const M = MOVES[k]; return `<button class="rc-a gb-pick${k === 'fin' ? ' mb-sp' : ''}" data-gb="${k}"><span class="rc-k">${M.ic}</span><span><b>${M.nm}</b><small>${moveNote(k)}</small></span></button>`; }).join(''));
      gbFeed(S, gmFeedHtml(r.q, i) + ` <b>Combo ${r.combo}!</b> Pick a move${alive().length > 1 ? ' (tap a monster to aim)' : ''}.`); }, 500);
  }
  const mult = () => 1 + .12 * Math.min(R.combo, 6);
  function moveNote(k){ const r = R, a = Math.round(r.atk * mult()); return k === 'slash' ? `${r.counter ? a * 2 + ' (counter!)' : a} damage to one` : k === 'spin' ? `${Math.round(a * .55)} damage to each` : k === 'dodge' ? 'nothing hits you, then counter' : k === 'fire' ? '4 burn a turn to each, 3 turns' : k === 'bash' ? `${Math.round(a * .7)} damage and stun` : k === 'heal' ? `+18 health` : `${Math.round(a * 1.7)} damage to each`; }
  function hurt(k, v){ const f = R.foes[k]; if (!f || f.hp <= 0) return 0; f.hp -= v; R.flash.push(k); if (f.hp <= 0){ f.hp = 0; R.kills++; } return v; }
  function act(a){
    const r = R; if (r.done) return;
    if (/^f\d$/.test(a)){ const k = +a.slice(1); if (r.foes[k] && r.foes[k].hp > 0){ r.tgt = k; draw(); if (r.stage === 'pick') S.querySelectorAll('.gb-pick small').forEach((s, i) => s.textContent = moveNote([...r.known, ...(r.combo >= 3 ? ['fin'] : [])][i])); } return; }
    if (r.stage === 'reward'){ return reward(a); }
    if (r.stage !== 'pick' || !MOVES[a] || (a === 'fin' && r.combo < 3) || (a !== 'fin' && !r.known.includes(a))) return;
    r.stage = 'wait'; const A = Math.round(r.atk * mult()), [hx, hy] = [330, 280], t = r.tgt, [tx, ty] = pos(t, r.foes.length); let msg = '';
    if (a === 'slash'){ const d = r.counter ? A * 2 : A; hurt(t, d); msg = `${r.counter ? 'Counter! ' : ''}You slash the ${FOE[r.foes[t].k].nm.toLowerCase()} for <b>${d}</b>.`; r.counter = false; fx(`<path d="M${tx - 40} ${ty - 60} L${tx + 40} ${ty + 20}" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity=".9"/>`); }
    else if (a === 'spin'){ const d = Math.round(A * .55); r.foes.forEach((f, k) => hurt(k, d)); msg = `You spin and hit every monster for <b>${d}</b>.`; fx(`<ellipse cx="${hx}" cy="${hy}" rx="150" ry="60" fill="none" stroke="#fff" stroke-width="8" opacity=".8"/>`); }
    else if (a === 'dodge'){ r.dodging = true; r.counter = true; msg = 'You get ready to dodge. Your next slash will counter for double.'; }
    else if (a === 'fire'){ r.foes.forEach(f => { if (f.hp > 0) f.burn = 3; }); msg = 'Fireball! Every monster is burning.'; fx(`<circle cx="${(hx + tx) / 2}" cy="${ty - 30}" r="70" fill="#ff9a3d" opacity=".55"/>`); }
    else if (a === 'bash'){ const d = Math.round(A * .7); hurt(t, d); if (r.foes[t].hp > 0) r.foes[t].stun = 1; msg = `Shield bash for <b>${d}</b>${r.foes[t].hp > 0 ? ', and it’s stunned' : ''}.`; }
    else if (a === 'heal'){ const h = Math.min(18, r.max - r.hp); r.hp += h; msg = `Second wind: <b>+${h} health</b>.`; }
    else if (a === 'fin'){ const d = Math.round(A * 1.7); r.foes.forEach((f, k) => hurt(k, d)); r.combo = 0; msg = `<b>Finisher!</b> ${d} damage to every monster.`; fx(`<rect width="1440" height="420" fill="#ffd34d" opacity=".35"/>`, 300); }
    draw(); gbFeed(S, msg);
    if (!alive().length) return gmLater(cleared, 700);
    gmLater(() => { if (enemyTurn() === 'ok') gmLater(ask, 900); }, 750);
  }
  function enemyTurn(){
    const r = R; if (r.done) return 'dead'; const lines = [];
    r.foes.forEach((f, k) => { if (f.hp > 0 && f.burn){ f.burn--; hurt(k, 4); } });
    let took = 0;
    alive().forEach(f => {
      if (f.stun){ f.stun = 0; lines.push(`The ${FOE[f.k].nm.toLowerCase()} is stunned.`); return; }
      const i = f.it, nm = FOE[f.k].nm.toLowerCase();
      if (i.t === 'hit' || i.t === 'zap' || i.t === 'smash'){ if (r.dodging) lines.push(`You dodge the ${nm}.`); else { took += i.v; } }
      else if (i.t === 'hit2'){ if (r.dodging) lines.push(`You dodge the ${nm}.`); else took += i.v * 2; }
      else if (i.t === 'grow'){ f.max += i.v; f.hp += i.v; lines.push(`The ${nm} grows.`); }
      else if (i.t === 'mend'){ const g = alive().filter(x => x !== f).sort((a, b) => a.hp / a.max - b.hp / b.max)[0] || f; g.hp = Math.min(g.max, g.hp + i.v); lines.push(`The shaman heals the ${FOE[g.k].nm.toLowerCase()}.`); }
      f.it = plan(f);
    });
    r.dodging = false;
    if (took){ r.hp -= took; lines.unshift(`You take <b>${took}</b> damage.`); const h = S.querySelector('#mbHero'); h.classList.remove('hit'); void h.getBoundingClientRect(); h.classList.add('hit'); }
    draw(); if (lines.length) gbFeed(S, lines.join(' '));
    if (r.hp <= 0){ r.hp = 0; draw(); finish(); return 'dead'; }
    if (!alive().length){ gmLater(cleared, 600); return 'clear'; }
    return 'ok';
  }
  function cleared(){
    const r = R; if (r.done || r.stage === 'reward') return; r.stage = 'reward'; r.hp = Math.min(r.max, r.hp + 15); draw();
    const learn = LEARN.filter(k => !r.known.includes(k)), opts = [['atk', '⚔', 'Sharper sword', `+5 damage (now ${r.atk})`], ['max', '♥', 'Tougher', '+15 max health and heal 15'], ['full', '✚', 'Rest', `Heal to full (${r.max})`]];
    if (learn.length){ const k = learn[Math.floor(Math.random() * learn.length)]; opts[Math.floor(Math.random() * 2)] = ['L' + k, MOVES[k].ic, `Learn ${MOVES[k].nm}`, MOVES[k].d]; }
    gbPick(S, opts.map(([k, ic, t, d]) => `<button class="rc-a gb-pick" data-gb="${k}"><span class="rc-k">${ic}</span><span><b>${t}</b><small>${d}</small></span></button>`).join(''));
    gbFeed(S, `<b>Round ${r.round} cleared!</b> +15 health. Pick a reward.`);
  }
  function reward(a){
    const r = R; if (r.stage !== 'reward') return;
    if (a === 'atk') r.atk += 5; else if (a === 'max'){ r.max += 15; r.hp = Math.min(r.max, r.hp + 15); } else if (a === 'full') r.hp = r.max; else if (a[0] === 'L' && MOVES[a.slice(1)]) r.known.push(a.slice(1)); else return;
    r.stage = 'wait'; gmLater(nextRound, 300);
  }
  function finish(){
    const r = R; if (r.done) return; r.done = true; const w = r.round - 1, prev = (GM.rec['monster-brawl'] || {}).rounds || 0;
    gmRec('monster-brawl', x => { x.rounds = Math.max(x.rounds || 0, w); });
    gbResult(S, r, {medal: w, cls: w > prev ? 'p1' : '', title: w > prev ? 'Your best brawl yet!' : `You cleared ${w} round${w === 1 ? '' : 's'}.`, sub: `${r.kills} monsters defeated · best combo ${r.best} · ${r.log.filter(l => l.ok).length} right out of ${r.log.length} · your best: ${Math.max(prev, w)} rounds`, again: 'Brawl again'});
  }
  return {start, answer, act, next: () => { if (R && R.stage === 'next') ask(); }};
})();

Object.assign(GM_HOW, {
  'treasure-hunt': 'Everyone digs on the same island. Each right answer lets you dig one spot (two after three right in a row). Every hole shows how many steps away the X is, so use the numbers, yours and other players’, to close in. Some holes hide chests: gold, a doubler, a crab that steals from you, or a chance to steal from or swap with another player. Whoever digs up the X takes the big treasure and a new island appears. Every fourth right answer finds a map scrap. Most gold when time runs out wins.',
  'code-breaker': 'First pick your secret password, or type your own. A strong one (8 or more characters with a number) is harder to hack. Each right answer lets you mine coins, or hack another player by guessing their password from a short list (four for a strong one); a good guess steals 25% of their coins. They hack too. Most coins when time runs out wins (you always get to finish the question you’re on).',
  'fossil-dig': 'Dig up dinosaur skeletons one bone at a time. Each right answer lets you brush a layer off a bone (safe but slow), swing the pickaxe to free it at once (deeper bones crack more often, and a cracked bone is worth half), or glue a crack. Three right in a row gives steady hands: your next swing can’t crack. Finished skeletons go to the museum for a bonus, twice as big with no cracks, and the first player to bring in each kind of dinosaur gets 50 more. Most points when time runs out wins.',
  'dungeon-run': 'Each floor, pick one of three doors: a monster, a trap, treasure, a shop, a campfire or a locked vault (one door may be hidden). Right answers hit monsters, disarm traps and open chests; wrong ones let monsters and traps hurt you. Your hearts carry over, so spend gold on potions, shields and keys. Every fifth floor has a boss that gives you an extra heart. How deep can you get?',
  'tower-defense': 'Enemies march along the path in waves. Right answers earn coins (streaks earn more). Tap an empty spot on the map to build one of four towers: arrows hit fast, frost slows everything near it, cannons blast groups, and snipers reach almost anywhere. Tap a tower to upgrade or sell it. Between waves you get three questions to get ready, or start early for bonus coins. Fast runners and armored brutes join later, and every fifth wave brings a troll king. Each enemy that gets through costs lives. Survive as many waves as you can.',
  'monster-brawl': 'Fight one pack of monsters at a time. The sign above each monster shows what it will do next. A right answer builds your combo and lets you pick a move: slash the monster you tapped, spin to hit them all, or dodge every attack and counter for double. Three right in a row unlocks a finisher. A wrong answer breaks your combo and the monsters attack. Clear a pack to pick a reward; an ogre boss comes every fifth round. No timer.'});
['treasure-hunt', 'code-breaker', 'fossil-dig', 'dungeon-run', 'tower-defense', 'monster-brawl'].forEach(id => { GM_PLAYS[id] = () => GB[id]; if (!GM_LEN[id]) GM_LEN[id] = []; });
