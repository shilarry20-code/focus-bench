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
    gbLbDraw(S, r.ps, cfg.unit); ask();
    r.ps.forEach(p => { if (!p.me) gmLater(() => bot(p), gmBotDelay(p) + 1200); });
    gmEvery(() => { const R0 = R; if (R0.done) return; const left = Math.max(0, (R0.end - Date.now()) / 1000);
      S.querySelector('#gbChips').innerHTML = gbChip(gmClock(left), 'left'); if (R0.stage === 'q' && gbTimer(R0, S, 25)) answer(-1); if (!left) finish(); }, 250);
  }
  function ask(){ const r = R; if (r.done) return; r.stage = 'q'; gbAsk(r, S); gbFeed(S, cfg.tip); if (cfg.meter) gbMeter(S, cfg.meter(r)); }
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
    const r = R; if (r.done) return;
    if (Math.random() < p.acc){ let msg = cfg.botTurn(r, p); if (msg && r.ps.length > 4 && !/\byou\b/i.test(msg)) msg = ''; gbLbDraw(S, r.ps, cfg.unit); if (cfg.meter && r.stage !== 'pick') gbMeter(S, cfg.meter(r)); if (msg && cfg.fx) cfg.fx(S, msg); if (msg && r.stage !== 'pick') { const f = S.querySelector('#gbLog'); if (f) f.innerHTML = msg; } }
    gmLater(() => bot(p), gmBotDelay(p));
  }
  function act(a, el){ if (R.stage === 'pick' && cfg.act) cfg.act(R, S, me(), a, el, done); }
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

/* ---- Treasure hunt: a tropical beach. Right answers let you open one of three chests ---- */
const GB_CHESTS = [
  {w: 30, t: 'gold', f: (r, p) => { const g = gbRand(10, 40) * 5; p.pts += g; return `found <b>${g} gold</b>`; }},
  {w: 12, t: 'big', f: (r, p) => { const g = gbRand(60, 100) * 5; p.pts += g; return `found a <b>huge pile: ${g} gold</b>!`; }},
  {w: 12, t: 'x2', f: (r, p) => { const g = p.pts; p.pts *= 2; return g ? `<b>doubled</b> their gold (+${Math.round(g)})` : 'found a doubler… but had nothing to double'; }},
  {w: 12, t: 'lose', f: (r, p) => { const g = Math.round(p.pts * .25); p.pts -= g; return `was <b>robbed by a crab: −${g} gold</b>`; }},
  {w: 14, t: 'steal', f: (r, p, v) => { v = v || r.ps.filter(q => q !== p).sort((a, b) => b.pts - a.pts)[0]; const g = Math.round(v.pts * .2); v.pts -= g; p.pts += g; return `<b>stole ${g} gold</b> from ${v.me ? 'you' : esc(v.name)}`; }, pick: true},
  {w: 6, t: 'swap', f: (r, p, v) => { v = v || r.ps.filter(q => q !== p).sort((a, b) => b.pts - a.pts)[0]; const a = p.pts; p.pts = v.pts; v.pts = a; return `<b>swapped gold</b> with ${v.me ? 'you' : esc(v.name)}`; }, pick: true},
  {w: 8, t: 'none', f: () => 'found <b>an empty chest</b>'}];
const gbChest = () => { const tot = GB_CHESTS.reduce((n, c) => n + c.w, 0); let x = Math.random() * tot; return GB_CHESTS.find(c => (x -= c.w) < 0) || GB_CHESTS[0]; };
GB['treasure-hunt'] = gbPointsGame('treasure-hunt', {
  back: '← Back to the boat', unit: 'gold', winTitle: 'Richest pirate on the island!',
  tip: 'Answer right to open a chest. It could be gold, a doubler, a thief, or a swap with another player.',
  scene: () => `<svg class="rc-scene" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="1440" height="420" fill="#8fd9ff"/><circle cx="1180" cy="90" r="50" fill="#fff3a8"/>
    <rect y="170" width="1440" height="90" fill="#2fb6d9"/><path d="M0 250 Q360 230 720 252 T1440 246 V420 H0Z" fill="#f3d9a4"/><path d="M0 258 Q360 240 720 262 T1440 256" stroke="#fff" stroke-width="5" fill="none" opacity=".8"/>
    ${[[120, 250], [1320, 260], [260, 272]].map(([x, y], k) => `<g transform="translate(${x} ${y}) scale(${k === 2 ? .7 : 1})"><path d="M0 0 Q10 -80 -6 -160" stroke="#8a5a2a" stroke-width="12" fill="none"/>${[-60, -20, 20, 60, 100].map(a => `<path d="M-6 -160 q${a} -30 ${a * 1.6} 20" stroke="#3d9a3a" stroke-width="14" fill="none" stroke-linecap="round"/>`).join('')}</g>`).join('')}
    <g id="thChests">${[480, 720, 960].map((x, k) => `<g transform="translate(${x} 330)" class="th-chest" data-c="${k}"><rect x="-54" y="-30" width="108" height="56" rx="6" fill="#a8723f" stroke="#5a3a1a" stroke-width="5"/><path d="M-54 -30 Q0 -76 54 -30Z" fill="#c98a4b" stroke="#5a3a1a" stroke-width="5"/><rect x="-10" y="-18" width="20" height="24" rx="3" fill="#ffd34d" stroke="#5a3a1a" stroke-width="3"/></g>`).join('')}</g></svg>`,
  pick: (r, S, me, done) => {
    gbPick(S, [0, 1, 2].map(k => `<button class="rc-a gb-pick" data-gb="c${k}"><span class="rc-k">${k + 1}</span><span>Open chest ${k + 1}</span></button>`).join(''));
    gbFeed(S, '<b>Pick a chest!</b>'); S.querySelectorAll('.th-chest').forEach(c => { c.classList.remove('open'); c.classList.add('glow'); });
  },
  act: (r, S, me, a, el, done) => {
    if (a[0] === 'c'){
      const c = gbChest(); S.querySelectorAll('.th-chest').forEach(x => x.classList.remove('glow')); S.querySelector(`.th-chest[data-c="${a[1]}"]`).classList.add('open');
      if (c.pick && gbOthers(r).some(p => p.pts > 0)){ r.chest = c; gbPick(S, gbTargets(r).map(p => `<button class="rc-a gb-pick" data-gb="v${p.k}"><span class="rc-k">${c.t === 'swap' ? '⇄' : '✋'}</span><span>${esc(p.name)} · ${Math.round(p.pts)} gold</span></button>`).join('')); gbFeed(S, `<b>${c.t === 'swap' ? 'Swap gold with' : 'Steal 20% from'} who?</b>`); return; }
      done(`You ${c.f(r, me)}.`);
    } else if (a[0] === 'v' && r.chest){ const v = r.ps[+a.slice(1)], c = r.chest; r.chest = null; done(`You ${c.f(r, me, v)}.`); }
  },
  botTurn: (r, p) => `${esc(p.name)} ${gbChest().f(r, p)}.`,
  fx: (S, msg) => { const f = S.querySelector('#gbFeed'); if (f && !S.querySelector('.gb-pick')) f.innerHTML = msg; },
  meter: r => `<span>Your gold</span><b class="gb-big">${Math.round(r.ps[0].pts).toLocaleString()}</b>`,
});

/* ---- Code breaker: a hacker's den. Right answers mine coins, or hack another player by guessing their password ---- */
const GB_PW = ['sunset', 'harbor', 'glacier', 'ripple', 'thunder', 'pebble', 'comet', 'willow', 'saffron', 'atlas', 'kiwi', 'drift', 'canyon', 'ember9', 'nimbus', 'oasis', 'piano', 'rocket', 'sparrow', 'tango', 'bluefish', 'nebula42', 'ember', 'quasar', 'mango', 'pixel', 'lantern', 'zebra7', 'orbit', 'cobalt', 'meadow', 'tundra', 'falcon', 'velvet', 'circuit', 'maple'];
GB['code-breaker'] = gbPointsGame('code-breaker', {
  back: '> logout', unit: 'coins', winTitle: 'Top hacker!',
  tip: 'Answer right, then mine coins or try to hack another player by guessing their password (it steals 25% of their coins).',
  init: r => { const pw = gmShuffle(GB_PW); r.ps.forEach((p, k) => { p.pw = pw[k]; }); },
  scene: r => `<svg class="rc-scene" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="1440" height="420" fill="#050b07"/>
    <g font-family="JetBrains Mono, monospace" font-size="18" fill="#1f6a3a" opacity=".7">${Array.from({length: 46}, (_, k) => `<text x="${(k * 31) % 1440}" y="${(k * 97) % 420}">${['01', '10', '{}', '0x', '//', '<>', 'ff', '42'][k % 8]}</text>`).join('')}</g>
    <rect x="370" y="60" width="700" height="290" rx="14" fill="#0b1a10" stroke="#3fff7a" stroke-width="3"/><rect x="370" y="60" width="700" height="34" rx="14" fill="#123020"/><circle cx="396" cy="77" r="7" fill="#e5383b"/><circle cx="418" cy="77" r="7" fill="#ffd34d"/><circle cx="440" cy="77" r="7" fill="#3fbf6a"/>
    <text x="400" y="140" font-family="JetBrains Mono, monospace" font-size="22" fill="#3fff7a">$ whoami</text><text x="400" y="176" font-family="JetBrains Mono, monospace" font-size="22" fill="#bfffd0">you · password: <tspan fill="#ffd34d">${esc(r.ps[0].pw)}</tspan></text>
    <text x="400" y="230" font-family="JetBrains Mono, monospace" font-size="22" fill="#3fff7a" id="cbLine">$ mine --coins</text><text x="400" y="266" font-family="JetBrains Mono, monospace" font-size="22" fill="#bfffd0" id="cbOut">waiting for a right answer_</text>
    <rect x="590" y="350" width="260" height="40" fill="#1a2a20"/><rect x="520" y="388" width="400" height="16" rx="6" fill="#1a2a20"/></svg>`,
  pick: (r, S) => gbPick(S, `<button class="rc-a gb-pick" data-gb="mine"><span class="rc-k">$</span><span>Mine coins</span></button>${gbTargets(r).map(p => `<button class="rc-a gb-pick" data-gb="h${p.k}"><span class="rc-k">⌁</span><span>Hack ${esc(p.name)} · ${Math.round(p.pts)}</span></button>`).join('')}`),
  act: (r, S, me, a, el, done) => {
    const line = S.querySelector('#cbLine'), out = S.querySelector('#cbOut');
    if (a === 'mine'){ const g = gbRand(6, 18) * 5; me.pts += g; line.textContent = '$ mine --coins'; out.textContent = `+${g} coins mined`; done(`You mined <b>${g} coins</b>.`); return; }
    if (a[0] === 'h'){ const v = r.ps[+a.slice(1)]; r.target = v; const opts = gmShuffle([v.pw, ...gmShuffle(GB_PW.filter(w => w !== v.pw && !r.ps.some(q => q.pw === w))).slice(0, 2)]);
      line.textContent = `$ hack ${v.name}`; out.textContent = 'password? _';
      gbPick(S, opts.map(w => `<button class="rc-a gb-pick" data-gb="g${w}"><span class="rc-k">?</span><span>${esc(w)}</span></button>`).join('')); gbFeed(S, `<b>Guess ${esc(v.name)}’s password.</b> One of these three is right.`); return; }
    if (a[0] === 'g' && r.target){ const v = r.target, ok = a.slice(1) === v.pw; r.target = null;
      if (ok){ const g = Math.round(v.pts * .25); v.pts -= g; me.pts += g; out.textContent = `ACCESS GRANTED · +${g}`; done(`<b>Hacked!</b> You took ${g} coins from ${esc(v.name)}.`); }
      else { out.textContent = 'ACCESS DENIED'; done(`<b>Wrong password.</b> ${esc(v.name)}’s defenses held.`); } }
  },
  botTurn: (r, p) => {
    // mostly they mine; sometimes they try to hack whoever's ahead (a one-in-three guess)
    if (Math.random() < .3){ const pool = r.ps.filter(q => q !== p).sort((a, b) => b.pts - a.pts), v = Math.random() < .5 ? pool[0] : pool[Math.floor(Math.random() * pool.length)]; if (v.pts > 0){ if (Math.random() < .34){ const g = Math.round(v.pts * .25); v.pts -= g; p.pts += g; return `<b class="${v.me ? 'rc-bad' : ''}">${esc(p.name)} hacked ${v.me ? 'you' : esc(v.name)} for ${g} coins!</b>`; } return `${esc(p.name)} tried to hack ${v.me ? 'you' : esc(v.name)} and failed.`; } }
    p.pts += gbRand(6, 18) * 5; return '';
  },
  fx: (S, msg) => { if (!msg) return; const f = S.querySelector('#gbFeed'); if (f && !S.querySelector('.gb-pick')) f.innerHTML = msg; },
  meter: r => `<span>Your coins</span><b class="gb-big">${Math.round(r.ps[0].pts).toLocaleString()}</b><span>password: <b>${esc(r.ps[0].pw)}</b></span>`,
});

/* ---- Fossil dig: a desert dig site. Dig fairly, or cheat for double, but other players can inspect your dig ---- */
GB['fossil-dig'] = gbPointsGame('fossil-dig', {
  back: '← Leave the dig', unit: 'points', winTitle: 'Top paleontologist!',
  tip: 'Answer right, then dig fairly, cheat for double points (but you can be caught), or inspect another player’s dig to catch them cheating.',
  scene: () => `<svg class="rc-scene" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="1440" height="420" fill="#ffd9a0"/><circle cx="1220" cy="80" r="56" fill="#fff1c2"/>
    <path d="M0 200 L200 130 L420 190 L640 120 L900 180 L1140 110 L1440 170 V420 H0Z" fill="#e8b779"/><rect y="230" width="1440" height="190" fill="#d9a466"/>
    ${Array.from({length: 7}, (_, k) => `<rect x="${160 + k * 160}" y="260" width="140" height="120" fill="${k % 2 ? '#c98f55' : '#c48a50'}" stroke="#8a5a2a" stroke-width="3" stroke-dasharray="8 6"/>`).join('')}
    <g id="fdBones"></g><g transform="translate(1290 250)"><rect x="-4" y="-70" width="8" height="80" fill="#7a5a3a"/><path d="M4 -70 L50 -60 L4 -48Z" fill="#e5383b"/></g>
    <g transform="translate(110 300)"><path d="M0 0 L40 -80" stroke="#7a5a3a" stroke-width="8"/><path d="M30 -90 L60 -72 L46 -64Z" fill="#9aa3ad"/></g></svg>`,
  pick: (r, S) => gbPick(S, `<button class="rc-a gb-pick" data-gb="dig"><span class="rc-k">⛏</span><span>Dig fairly</span></button><button class="rc-a gb-pick" data-gb="cheat"><span class="rc-k">✦</span><span>Cheat: double points, risky</span></button>${gbTargets(r).map(p => `<button class="rc-a gb-pick" data-gb="i${p.k}"><span class="rc-k">🔍</span><span>Inspect ${esc(p.name)}</span></button>`).join('')}`),
  act: (r, S, me, a, el, done) => {
    const bone = g => { const b = S.querySelector('#fdBones'); b.insertAdjacentHTML('beforeend', `<g class="gb-pop" transform="translate(${230 + gbRand(0, 6) * 160} ${300 + gbRand(0, 40)})"><path d="M-30 0 H30" stroke="#fffaf0" stroke-width="10" stroke-linecap="round"/><circle cx="-32" cy="-6" r="7" fill="#fffaf0"/><circle cx="-32" cy="6" r="7" fill="#fffaf0"/><circle cx="32" cy="-6" r="7" fill="#fffaf0"/><circle cx="32" cy="6" r="7" fill="#fffaf0"/><text y="-16" text-anchor="middle" font-family="'Archivo Black', sans-serif" font-size="18" fill="#5a3a1a">+${g}</text></g>`); };
    if (a === 'dig' || a === 'cheat'){ const g = gbRand(5, 25) * 2 * (a === 'cheat' ? 2 : 1); me.pts += g; me.last = a; bone(g); done(a === 'cheat' ? `You cheated your way to <b>${g} points</b>. Hope nobody checks…` : `You dug up a fossil worth <b>${g} points</b>.`); return; }
    if (a[0] === 'i'){ const v = r.ps[+a.slice(1)];
      if (v.last === 'cheat'){ const g = Math.round(v.pts * .4); v.pts -= g; me.pts += Math.round(g / 2); v.last = null; done(`<b>Caught ${esc(v.name)} cheating!</b> They lose ${g} points and you get ${Math.round(g / 2)}.`); }
      else { const g = Math.round(me.pts * .1); me.pts -= g; done(`${esc(v.name)} was digging fairly. You lose ${g} points for the false accusation.`); } }
  },
  botTurn: (r, p) => {
    // they inspect you sometimes, especially if you just cheated
    if (r.ps[0].last === 'cheat' && Math.random() < .35 * Math.min(1, 4 / r.ps.length)){ const v = r.ps[0], g = Math.round(v.pts * .4); v.pts -= g; p.pts += Math.round(g / 2); v.last = null; return `<b class="rc-bad">${esc(p.name)} inspected your dig and caught you cheating! −${g} points.</b>`; }
    const cheat = Math.random() < .35; p.last = cheat ? 'cheat' : 'dig'; p.pts += gbRand(5, 25) * 2 * (cheat ? 2 : 1); return '';
  },
  fx: (S, msg) => { if (!msg) return; const f = S.querySelector('#gbFeed'); if (f && !S.querySelector('.gb-pick')) f.innerHTML = msg; },
  meter: r => `<span>Your points</span><b class="gb-big">${Math.round(r.ps[0].pts).toLocaleString()}</b>${r.ps[0].last === 'cheat' ? '<span class="rc-bad">you cheated last dig</span>' : ''}`,
});
['treasure-hunt', 'code-breaker', 'fossil-dig'].forEach(id => { GM_LEN[id] = [['2 min', 2], ['3 min', 3], ['5 min', 5]]; GM_XOPT[id] = [['n', 'Players', [['Small group', 4], ['Group', 10], ['Class', 20], ['Big class', 30]], 4]]; });

/* =========================================================================================
   Dungeon run: a torch-lit dungeon. Every door is a question. Right: go deeper (sometimes finding gold or a potion).
   Wrong: lose a heart. Three hearts. How deep can you get?
   ========================================================================================= */
GB['dungeon-run'] = (() => {
  let R, S;
  const scene = () => `<svg class="rc-scene" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="1440" height="420" fill="#1b1a22"/>
    <g fill="#2b2a35" stroke="#15141b" stroke-width="3">${Array.from({length: 60}, (_, k) => `<rect x="${(k % 12) * 120 + (Math.floor(k / 12) % 2 ? 60 : 0) - 60}" y="${Math.floor(k / 12) * 70}" width="120" height="70"/>`).join('')}</g>
    ${[300, 1140].map(x => `<g transform="translate(${x} 150)"><rect x="-8" y="0" width="16" height="50" fill="#5a3a1a"/><path class="dr-flame" d="M0 -46 Q22 -12 0 4 Q-22 -12 0 -46Z" fill="#ff9a3d"/><path d="M0 -26 Q10 -8 0 2 Q-10 -8 0 -26Z" fill="#ffe27a"/><circle r="90" cy="-14" fill="#ff9a3d" opacity=".08"/></g>`).join('')}
    <g id="drDoors">${[480, 720, 960].map((x, k) => `<g transform="translate(${x} 380)"><path d="M-80 0 V-170 Q0 -250 80 -170 V0Z" fill="#5a3a1a" stroke="#2a1a0a" stroke-width="8"/><path d="M-80 -120 H80 M-80 -60 H80" stroke="#3a2410" stroke-width="5"/><circle cx="50" cy="-90" r="8" fill="#c9a46a"/><text y="-200" text-anchor="middle" font-family="Fraunces, serif" font-weight="800" font-size="36" fill="#c9a46a">${'ABC'[k]}</text></g>`).join('')}</g>
    <text id="drDepth" x="720" y="54" text-anchor="middle" font-family="Fraunces, serif" font-weight="800" font-size="34" fill="#e8d9b0">Floor 1</text><g id="drFx"></g></svg>`;
  function start(r, st){
    R = r; S = st; r.hearts = 3; r.floor = 1; r.gold = 0;
    gbFrame(st, scene(), '← Flee the dungeon', ''); draw(); ask();
    gmEvery(() => { if (!R.done && gbTimer(R, S, 25)) answer(-1); }, 250);
  }
  function draw(){ const r = R; S.querySelector('#drDepth').textContent = `Floor ${r.floor}`; S.querySelector('#gbChips').innerHTML = gbChip('♥'.repeat(r.hearts) + '♡'.repeat(Math.max(0, 3 - r.hearts)), 'hearts') + gbChip(r.gold, 'gold');
    gbMeter(S, `<span>Deepest so far</span><b class="gb-big">${Math.max(r.floor, (GM.rec['dungeon-run'] || {}).best || 0)}</b>`); }
  function ask(){ const r = R; if (r.done) return; gbAsk(r, S); gbFeed(S, 'Answer right to open the door and go deeper. A wrong answer costs a heart.'); }
  function answer(i){
    const r = R; if (r.locked || r.done) return;
    const ok = gbMark(r, S, i), fx = S.querySelector('#drFx');
    if (ok){ r.floor++; let found = '';
      const x = Math.random(); if (x < .22){ const g = gbRand(5, 20) * 5; r.gold += g; found = ` You found <b>${g} gold</b>!`; } else if (x < .3 && r.hearts < 3){ r.hearts++; found = ' You found a <b>potion: +1 heart</b>!'; }
      fx.innerHTML = '<rect class="dr-wipe" width="1440" height="420" fill="#000"/>'; draw();
      gbFeed(S, gmFeedHtml(r.q, i) + ` The door opens: floor ${r.floor}.${found}`); gmLater(ask, 1300); }
    else { r.hearts--; draw(); fx.innerHTML = '<rect class="dr-hurt" width="1440" height="420" fill="#e5383b"/>';
      gbFeed(S, gmFeedHtml(r.q, i) + (r.hearts > 0 ? ' A trap! You lose a heart.' : ' A trap! That was your last heart.'));
      if (r.hearts <= 0){ gmLater(finish, 1500); return; } gbNext(S, 'Try the next door →'); }
  }
  function finish(){
    const r = R; if (r.done) return; r.done = true; const prev = (GM.rec['dungeon-run'] || {}).best || 0;
    gmRec('dungeon-run', x => { x.best = Math.max(x.best || 0, r.floor); });
    gbResult(S, r, {medal: r.floor, cls: r.floor > prev ? 'p1' : '', title: r.floor > prev ? 'A new deepest run!' : `You reached floor ${r.floor}.`, sub: `${r.gold} gold · ${r.log.filter(l => l.ok).length} right out of ${r.log.length} · your best: floor ${Math.max(prev, r.floor)}`, again: 'Enter again'});
  }
  return {start, answer, next: ask};
})();

/* =========================================================================================
   Tower defense: a path through the hills. Right answers pay for towers; tap a spot to build (or upgrade).
   Enemies march in waves; each one that gets through costs a life. Survive as many waves as you can.
   ========================================================================================= */
GB['tower-defense'] = (() => {
  let R, S;
  const PATH = [[-40, 300], [260, 300], [260, 140], [620, 140], [620, 320], [980, 320], [980, 120], [1240, 120], [1240, 260], [1480, 260]];
  const SPOTS = [[160, 210], [400, 220], [520, 60], [760, 230], [880, 400], [1100, 220], [1120, 40], [1350, 180]];
  const plen = (() => { let n = 0; for (let k = 1; k < PATH.length; k++) n += Math.hypot(PATH[k][0] - PATH[k - 1][0], PATH[k][1] - PATH[k - 1][1]); return n; })();
  const at = d => { for (let k = 1; k < PATH.length; k++){ const [x1, y1] = PATH[k - 1], [x2, y2] = PATH[k], l = Math.hypot(x2 - x1, y2 - y1); if (d <= l) return [x1 + (x2 - x1) * d / l, y1 + (y2 - y1) * d / l]; d -= l; } return PATH[PATH.length - 1]; };
  const COST = [50, 60, 80];
  function start(r, st){
    R = r; S = st; r.coins = 60; r.lives = 10; r.wave = 0; r.en = []; r.towers = SPOTS.map(() => 0); r.shots = []; r.nextWave = Date.now() + 4000; r.spawn = 0;
    gbFrame(st, `<svg class="rc-scene td-map" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMid slice"><rect width="1440" height="420" fill="#8fd36a"/>${Array.from({length: 30}, (_, k) => `<circle cx="${(k * 173) % 1440}" cy="${(k * 89) % 420}" r="${10 + k % 4 * 4}" fill="#7cc35a"/>`).join('')}
      <path d="${PATH.map(([x, y], k) => (k ? 'L' : 'M') + x + ' ' + y).join(' ')}" stroke="#d9b98a" stroke-width="58" fill="none" stroke-linejoin="round"/><path d="${PATH.map(([x, y], k) => (k ? 'L' : 'M') + x + ' ' + y).join(' ')}" stroke="#c4a070" stroke-width="4" fill="none" stroke-dasharray="14 14"/>
      <g transform="translate(1400 260)"><rect x="-30" y="-60" width="60" height="70" fill="#9aa3ad" stroke="#5b616b" stroke-width="4"/><path d="M-36 -60 L0 -92 L36 -60Z" fill="#e5383b"/></g>
      <g id="tdSpots">${SPOTS.map(([x, y], k) => `<g class="td-spot" data-gb="s${k}" transform="translate(${x} ${y})"><circle r="30" fill="rgba(255,255,255,.35)" stroke="#fff" stroke-width="3" stroke-dasharray="6 5"/><text y="8" text-anchor="middle" font-size="24" font-weight="800" fill="#fff">+</text></g>`).join('')}</g>
      <g id="tdEn"></g><g id="tdShots"></g></svg>`, '← Leave the hills', '');
    draw(); ask();
    gmEvery(tick, 50);
  }
  function draw(){
    const r = R;
    S.querySelector('#gbChips').innerHTML = gbChip(r.coins, 'coins') + gbChip(Math.max(0, r.lives), 'lives') + gbChip(r.wave, 'wave');
    r.towers.forEach((lv, k) => { const g = S.querySelector(`.td-spot[data-gb="s${k}"]`), cost = COST[lv];
      g.innerHTML = lv ? `<circle r="${150 + lv * 20}" fill="rgba(255,255,255,.06)"/><rect x="-22" y="-30" width="44" height="50" rx="4" fill="${['', '#9aa3ad', '#7a8696', '#ffd34d'][lv]}" stroke="#3a4256" stroke-width="4"/><rect x="-26" y="-40" width="52" height="14" fill="#5b616b"/><text y="6" text-anchor="middle" font-size="18" font-weight="800" fill="#1b1d24">${lv}</text>${cost && r.coins >= cost ? '<circle cx="24" cy="-40" r="10" fill="#3fbf6a"/><text x="24" y="-35" text-anchor="middle" font-size="14" font-weight="800" fill="#fff">↑</text>' : ''}`
        : `<circle r="30" fill="rgba(255,255,255,${r.coins >= cost ? .55 : .25})" stroke="#fff" stroke-width="3" stroke-dasharray="6 5"/><text y="8" text-anchor="middle" font-size="${r.coins >= cost ? 15 : 24}" font-weight="800" fill="#2b4a1d">${r.coins >= cost ? cost : '+'}</text>`;
      g.classList.toggle('can', !!cost && r.coins >= cost); });
    gbMeter(S, `<span>Tap a spot on the map to build a tower (${COST[0]} coins), tap a tower to upgrade it.</span>`);
  }
  function ask(){ const r = R; if (r.done) return; gbAsk(r, S); gbFeed(S, 'Right answers earn coins (more for streaks). Build towers on the map to stop the enemies.'); }
  function answer(i){
    const r = R; if (r.locked || r.done) return;
    const ok = gbMark(r, S, i);
    if (ok){ r.streak = (r.streak || 0) + 1; const g = 30 + Math.min(4, r.streak - 1) * 10; r.coins += g; draw(); gbFeed(S, gmFeedHtml(r.q, i) + ` <b>+${g} coins.</b>`); gmLater(ask, 900); }
    else { r.streak = 0; gbFeed(S, gmFeedHtml(r.q, i)); gbNext(S); }
  }
  function act(a){ const r = R; if (r.done || a[0] !== 's') return; const k = +a.slice(1), lv = r.towers[k], cost = COST[lv]; if (cost == null || r.coins < cost) return; r.coins -= cost; r.towers[k]++; draw(); }
  function tick(){
    const r = R; if (r.done) return; const now = Date.now();
    // waves: more enemies, tougher, a little faster
    if (!r.en.length && r.spawn <= 0 && now > r.nextWave){ r.wave++; r.spawn = 4 + r.wave * 2; r.gap = now; draw(); }
    if (r.spawn > 0 && now - r.gap > Math.max(350, 1000 - r.wave * 40)){ r.spawn--; r.gap = now; const hp = 30 + r.wave * 14; r.en.push({d: 0, hp, max: hp, sp: 1.3 + r.wave * .06 + Math.random() * .3, big: r.wave % 5 === 0 && r.spawn === 0}); if (r.en[r.en.length - 1].big){ const e = r.en[r.en.length - 1]; e.hp = e.max = hp * 6; e.sp *= .7; } if (!r.spawn) r.nextWave = now + 6000; }
    r.en.forEach(e => e.d += e.sp * 1.25);
    const gone = r.en.filter(e => e.d >= plen); if (gone.length){ r.lives -= gone.reduce((n, e) => n + (e.big ? 3 : 1), 0); r.en = r.en.filter(e => e.d < plen); draw(); if (r.lives <= 0){ finish(); return; } }
    // towers fire at the enemy furthest along within range
    r.shots = r.shots.filter(s => now - s.t < 120);
    r.towers.forEach((lv, k) => { if (!lv) return; const [tx, ty] = SPOTS[k], range = 150 + lv * 20; r.tc = r.tc || {}; if (now - (r.tc[k] || 0) < 700 - lv * 120) return;
      const tgt = r.en.filter(e => { const [x, y] = at(e.d); return Math.hypot(x - tx, y - ty) < range; }).sort((a, b) => b.d - a.d)[0]; if (!tgt) return;
      r.tc[k] = now; tgt.hp -= 10 + lv * 9; const [x, y] = at(tgt.d); r.shots.push({x1: tx, y1: ty - 30, x2: x, y2: y, t: now}); });
    const before = r.en.length; r.en = r.en.filter(e => e.hp > 0); if (r.en.length < before){ r.coins += (before - r.en.length) * 3; if (Math.random() < .3) draw(); }
    S.querySelector('#tdEn').innerHTML = r.en.map(e => { const [x, y] = at(e.d), s = e.big ? 1.8 : 1; return `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="12" rx="16" ry="5" fill="rgba(0,0,0,.2)"/><circle r="15" fill="${e.big ? '#6b3fa0' : '#a05cd6'}" stroke="#3a2050" stroke-width="3"/><circle cx="-5" cy="-3" r="3" fill="#fff"/><circle cx="5" cy="-3" r="3" fill="#fff"/><rect x="-16" y="-26" width="32" height="5" fill="#3a2050"/><rect x="-16" y="-26" width="${32 * e.hp / e.max}" height="5" fill="#3fbf6a"/></g>`; }).join('');
    S.querySelector('#tdShots').innerHTML = r.shots.map(s => `<path d="M${s.x1} ${s.y1} L${s.x2} ${s.y2}" stroke="#ffd34d" stroke-width="5" stroke-linecap="round"/>`).join('');
  }
  function finish(){
    const r = R; if (r.done) return; r.done = true; const prev = (GM.rec['tower-defense'] || {}).best || 0, w = Math.max(0, r.wave - 1);
    gmRec('tower-defense', x => { x.best = Math.max(x.best || 0, w); });
    gbResult(S, r, {medal: w, cls: w > prev ? 'p1' : '', title: w > prev ? 'A new record!' : `You held off ${w} wave${w === 1 ? '' : 's'}.`, sub: `${r.towers.filter(Boolean).length} towers · ${r.log.filter(l => l.ok).length} right out of ${r.log.length} · your best: ${Math.max(prev, w)} waves`, again: 'Defend again'});
  }
  return {start, answer, act, next: ask};
})();

/* =========================================================================================
   Monster brawl: an arena at night. Monsters swarm from every side toward your hero, who fights back on their own.
   Right answers power you up (pick one of three). Survive as long as you can.
   ========================================================================================= */
GB['monster-brawl'] = (() => {
  let R, S;
  const W = 1440, H = 420, CX = 720, CY = 230;
  const POWERS = [['dmg', 'Sharper sword', '+40% damage'], ['spd', 'Quicker swings', '+30% attack speed'], ['rng', 'Longer reach', '+25% range'], ['heal', 'Healing potion', 'Restore 40 health'], ['orb', 'Spinning shield', 'An orb circles you and hits monsters'], ['max', 'Tougher', '+25 max health']];
  function start(r, st){
    R = r; S = st; r.hp = 100; r.max = 100; r.dmg = 14; r.cd = 650; r.rng = 170; r.orbs = 0; r.mon = []; r.kills = 0; r.t0b = Date.now(); r.lastHit = 0; r.lastSwing = 0; r.lastSpawn = 0; r.ups = 0;
    gbFrame(st, `<svg class="rc-scene mb-arena" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="1440" height="420" fill="#2a2440"/><ellipse cx="720" cy="240" rx="640" ry="190" fill="#3a3358"/><ellipse cx="720" cy="240" rx="560" ry="160" fill="#463e6b"/>
      ${Array.from({length: 22}, (_, k) => `<circle cx="${(k * 199) % 1440}" cy="${(k * 61) % 90}" r="2" fill="#fff" opacity=".6"/>`).join('')}
      <circle id="mbRange" cx="${CX}" cy="${CY}" r="170" fill="rgba(255,211,77,.06)" stroke="rgba(255,211,77,.25)" stroke-dasharray="8 8"/>
      <g id="mbMon"></g><g id="mbOrbs"></g><g transform="translate(${CX} ${CY})" id="mbHero"><ellipse cy="26" rx="22" ry="6" fill="rgba(0,0,0,.3)"/><rect x="-14" y="-6" width="28" height="30" rx="8" fill="#2f7de1" stroke="#12264f" stroke-width="3"/><circle cy="-16" r="13" fill="#f1c7a0" stroke="#12264f" stroke-width="3"/><path d="M-13 -22 Q0 -36 13 -22Z" fill="#ffd34d" stroke="#12264f" stroke-width="2"/><path id="mbSword" d="M16 4 L40 -20" stroke="#dfe6ee" stroke-width="6" stroke-linecap="round"/></g><g id="mbFx2"></g></svg>`, '← Escape the arena', '');
    draw(); ask();
    gmEvery(tick, 50);
  }
  const alive = () => (Date.now() - R.t0b) / 1000;
  function draw(){ const r = R; S.querySelector('#gbChips').innerHTML = gbChip(gmClock(alive()), 'survived') + gbChip(r.kills, 'defeated');
    gbMeter(S, `<span>Health</span>${gbBar(r.hp, r.max, r.hp > 35 ? '#3fbf6a' : '#e5383b')}<b>${Math.ceil(r.hp)}</b>`); S.querySelector('#mbRange').setAttribute('r', r.rng); }
  function ask(){ const r = R; if (r.done) return; r.stage = 'q'; gbAsk(r, S); gbFeed(S, 'Your hero fights on their own. Answer right to pick a power-up.'); }
  function answer(i){
    const r = R; if (r.locked || r.done || r.stage !== 'q') return;
    const ok = gbMark(r, S, i);
    if (!ok){ gbFeed(S, gmFeedHtml(r.q, i)); gbNext(S); return; }
    r.stage = 'pick'; const opts = gmShuffle(POWERS.filter(p => p[0] !== 'heal' || r.hp < r.max)).slice(0, 3);
    gmLater(() => { if (R.done) return; gbPick(S, opts.map(([k, t, d]) => `<button class="rc-a gb-pick" data-gb="${k}"><span class="rc-k">★</span><span><b>${t}</b><br><small>${d}</small></span></button>`).join('')); gbFeed(S, gmFeedHtml(r.q, i) + ' <b>Pick a power-up!</b>'); }, 600);
  }
  function act(a){
    const r = R; if (r.stage !== 'pick') return; r.ups++;
    if (a === 'dmg') r.dmg *= 1.4; else if (a === 'spd') r.cd = Math.max(160, r.cd / 1.3); else if (a === 'rng') r.rng = Math.min(420, r.rng * 1.25); else if (a === 'heal') r.hp = Math.min(r.max, r.hp + 40); else if (a === 'orb') r.orbs++; else if (a === 'max'){ r.max += 25; r.hp += 25; }
    draw(); r.stage = 'wait'; gbFeed(S, `<b>${(POWERS.find(p => p[0] === a) || [])[1] || 'Power-up'}!</b>`); gmLater(ask, 600);
  }
  function tick(){
    const r = R; if (r.done) return; const now = Date.now(), t = alive();
    // more monsters, faster and tougher, the longer you last
    if (now - r.lastSpawn > Math.max(260, 1300 - t * 14)){ r.lastSpawn = now; const a = Math.random() * Math.PI * 2, hp = 20 + t * 1.4; r.mon.push({x: CX + Math.cos(a) * 760, y: CY + Math.sin(a) * 300, hp, max: hp, sp: 1.1 + Math.min(2.4, t / 45) + Math.random() * .5, c: ['#7dc36b', '#e5383b', '#ffb400', '#b98aff'][Math.floor(Math.random() * 4)]}); }
    r.mon.forEach(m => { const dx = CX - m.x, dy = CY - m.y, d = Math.hypot(dx, dy) || 1; if (d > 30){ m.x += dx / d * m.sp * 1.6; m.y += dy / d * m.sp * 1.6; } else if (now - r.lastHit > 400){ r.hp -= 6; r.lastHit = now; S.querySelector('#mbHero').classList.remove('hit'); void S.querySelector('#mbHero').getBoundingClientRect(); S.querySelector('#mbHero').classList.add('hit'); draw(); } });
    let fx = '';
    if (now - r.lastSwing > r.cd){ const tgt = r.mon.filter(m => Math.hypot(m.x - CX, m.y - CY) < r.rng).sort((a, b) => Math.hypot(a.x - CX, a.y - CY) - Math.hypot(b.x - CX, b.y - CY))[0];
      if (tgt){ r.lastSwing = now; tgt.hp -= r.dmg; fx = `<path d="M${CX} ${CY} L${tgt.x} ${tgt.y}" stroke="#ffd34d" stroke-width="6" stroke-linecap="round" opacity=".9"/>`; } }
    const ang = now / 400, orbs = Array.from({length: r.orbs}, (_, k) => { const a = ang + k * Math.PI * 2 / r.orbs; return [CX + Math.cos(a) * 90, CY + Math.sin(a) * 60]; });
    orbs.forEach(([ox, oy]) => r.mon.forEach(m => { if (Math.hypot(m.x - ox, m.y - oy) < 30) m.hp -= 1.2; }));
    const n = r.mon.length; r.mon = r.mon.filter(m => m.hp > 0); if (r.mon.length < n){ r.kills += n - r.mon.length; if (Math.random() < .3) draw(); }
    S.querySelector('#mbMon').innerHTML = r.mon.map(m => `<g transform="translate(${m.x} ${m.y})"><ellipse cy="14" rx="16" ry="5" fill="rgba(0,0,0,.25)"/><path d="M-16 12 Q-18 -18 0 -18 Q18 -18 16 12 L10 6 L4 12 L-2 6 L-8 12Z" fill="${m.c}" stroke="#1b1d24" stroke-width="3"/><circle cx="-5" cy="-6" r="3" fill="#fff"/><circle cx="5" cy="-6" r="3" fill="#fff"/></g>`).join('');
    S.querySelector('#mbOrbs').innerHTML = orbs.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="13" fill="#3be0ff" stroke="#fff" stroke-width="3"/>`).join('');
    S.querySelector('#mbFx2').innerHTML = fx;
    if (Math.floor(t) !== r.sec){ r.sec = Math.floor(t); draw(); }
    if (r.hp <= 0) finish();
  }
  function finish(){
    const r = R; if (r.done) return; r.done = true; const t = Math.round(alive()), prev = (GM.rec['monster-brawl'] || {}).best || 0;
    gmRec('monster-brawl', x => { x.best = Math.max(x.best || 0, t); });
    gbResult(S, r, {medal: gmClock(t), cls: t > prev ? 'p1' : '', title: t > prev ? 'Your longest brawl yet!' : 'The monsters got you.', sub: `Survived ${gmClock(t)} · ${r.kills} monsters defeated · ${r.ups} power-ups · your best: ${gmClock(Math.max(prev, t))}`, again: 'Brawl again'});
  }
  return {start, answer, act, next: ask};
})();

Object.assign(GM_HOW, {
  'treasure-hunt': 'Three minutes against three other players. Each right answer lets you open one of three chests: gold, a huge pile, a doubler, a crab that steals from you, a chance to steal 20% from someone, or a swap with another player. Most gold when time runs out wins.',
  'code-breaker': 'Everyone has a secret password (yours is on the screen). Each right answer lets you mine coins, or hack another player by guessing their password from three; a good guess steals 25% of their coins. They hack too. Most coins when time runs out wins.',
  'fossil-dig': 'Each right answer lets you dig. Dig fairly, or cheat for double points, but other players inspect digs and catching a cheater costs them 40%. You can inspect them too; a false accusation costs you a little. Most points when time runs out wins.',
  'dungeon-run': 'Every door is a question. Answer right to go deeper (sometimes finding gold or a potion); answer wrong and a trap costs a heart. You have three hearts. How deep can you get?',
  'tower-defense': 'Enemies march along the path in waves. Right answers earn coins (streaks earn more); tap a spot on the map to build a tower, or a tower to upgrade it. Each enemy that gets through costs a life. Survive as many waves as you can.',
  'monster-brawl': 'Monsters swarm from every side and your hero fights back on their own. Each right answer lets you pick a power-up: more damage, faster swings, longer reach, a potion, more health or a spinning shield. Survive as long as you can.'});
['treasure-hunt', 'code-breaker', 'fossil-dig', 'dungeon-run', 'tower-defense', 'monster-brawl'].forEach(id => { GM_PLAYS[id] = () => GB[id]; if (!GM_LEN[id]) GM_LEN[id] = []; });
