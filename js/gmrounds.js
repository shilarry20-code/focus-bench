/* ---------- Games: question rounds with a crowd ----------
   Classic (points for right and fast, leaderboard after each question), Quiz show (six players; each round someone is
   knocked out) and Battle royale (a big field, three lives each, last one standing). They share one round engine:
   everyone gets the same question, the other players answer in their own time, then the round is scored.
   Also here: Group race (a race against the people in one of your group chats) and the Daily challenge. */

function gzRoundGame(id, cfg){
  let R, S;
  function start(r, st){
    R = r; S = st; const n = cfg.n(r);
    r.ps = [{me: true, name: 'You'}, ...gmBots(n - 1)].map((p, k) => ({...p, k, pts: 0, lives: cfg.lives || 0, out: false, ans: null}));
    r.round = 0; r.wind = cfg.wind || 20;
    gbFrame(st, cfg.scene(r), cfg.back, '');
    S.querySelector('.rc-top').classList.add('rd-top');
    S.querySelector('#gbMain').innerHTML = `<div class="rd-pods" id="rdPods"></div>` + gbPanel();
    if (cfg.init) cfg.init(r, S);
    pods(); gmLater(next, 500);
    gmEvery(() => { if (R.done || R.stage !== 'q') return; if (gbTimer(R, S, R.wind)) answer(-1); }, 200);
  }
  const alive = () => R.ps.filter(p => !p.out);
  function pods(){ const r = R, ps = cfg.podList ? cfg.podList(r) : alive();
    S.querySelector('#rdPods').innerHTML = ps.map(p => `<div class="rd-pod${p.me ? ' me' : ''}${p.out ? ' out' : ''}${p.ans ? ' ' + p.ans : ''}">${p.me ? myAvatar('gm-av') : `<button data-bot="${p.w}" class="gm-avb">${avatar(p.b, 'gm-av')}</button>`}<b>${p.me ? 'You' : esc(p.name)}</b>${cfg.podNote ? `<small>${cfg.podNote(p)}</small>` : ''}</div>`).join('') + (cfg.podMore ? cfg.podMore(r) : '');
    if (cfg.meter) gbMeter(S, cfg.meter(r)); }
  function next(){
    const r = R; if (r.done) return; if (cfg.over(r)){ finish(); return; }
    r.round++; r.ps.forEach(p => { p.ans = null; p.t = null; p.ok = null; }); r.stage = 'q';
    if (cfg.before) cfg.before(r, S);
    gbAsk(r, S); S.querySelector('#gbTag').textContent = cfg.tag(r); pods();
    gbFeed(S, cfg.tip);
    // the others answer in their own time (a bit quicker than in a race: it's a live round)
    alive().filter(p => !p.me).forEach(p => { const d = Math.min(r.wind * 1000 - 300, gmBotDelay(p) * .85); gmLater(() => { if (r.stage !== 'q' || p.ok != null) return; p.ok = Math.random() < p.acc; p.t = d / 1000; p.ans = 'in'; pods(); if (alive().every(q => q.me || q.ok != null) && r.meDone) score(); }, d); });
    if (r.ps[0].out){ r.meDone = true; S.querySelector('#gbAns').innerHTML = '<p class="rd-watch">You’re out. Watching the rest…</p>'; }
    else r.meDone = false;
  }
  function answer(i){
    const r = R; if (r.locked || r.stage !== 'q' || r.ps[0].out) return; const me = r.ps[0], ok = gbMark(r, S, i);
    me.ok = ok; me.t = (Date.now() - r.qAt) / 1000; me.ans = 'in'; r.meDone = true;
    gbFeed(S, gmFeedHtml(r.q, i) + ' <span class="rd-wait">Waiting for the others…</span>'); pods();
    // don't make you wait the whole clock: the slow ones answer now
    gmLater(score, 900);
  }
  function score(){
    const r = R; if (r.stage !== 'q') return; r.stage = 'scored';
    alive().forEach(p => { if (p.ok == null){ p.ok = !p.me && Math.random() < p.acc * .85; p.t = r.wind * (.7 + Math.random() * .3); } p.ans = p.ok ? 'right' : 'wrong'; });
    if (r.ps[0].out && !r.locked){ r.locked = true; S.querySelectorAll('[data-gans]').forEach((b, k) => { b.disabled = true; if (k === r.q.ok) b.classList.add('right'); }); }
    const msg = cfg.score(r, S, alive());
    pods(); if (msg) gbFeed(S, msg);
    gmLater(next, cfg.pause || 2600);
  }
  function finish(){
    const r = R; if (r.done) return; r.done = true; const o = cfg.result(r);
    gmRec(id, x => { if (o.place === 1) x.wins = (x.wins || 0) + 1; x.best = x.best ? Math.min(x.best, o.place) : o.place; });
    gbResult(S, r, {medal: gmOrd(o.place), cls: 'p' + Math.min(o.place, 4), title: o.title, sub: o.sub, list: o.list, again: 'Play again'});
  }
  return {start, answer, act(){}, next(){}};
}

/* ---- Classic: a quiz night on a big screen. Points for right and fast; the leaderboard after every question ---- */
GB['classic'] = gzRoundGame('classic', {
  n: r => gmXopt('classic', 'n') || 10, wind: 20, back: '← Leave quiz night',
  scene: () => `<svg class="rc-scene" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="1440" height="420" fill="#2a0f5c"/>${Array.from({length: 9}, (_, k) => `<path d="M${120 + k * 150} 0 L${60 + k * 165} 420" stroke="#4a2a9a" stroke-width="40" opacity=".35"/>`).join('')}
    <rect x="420" y="40" width="600" height="250" rx="14" fill="#140a2e" stroke="#8b5cf6" stroke-width="10"/><g id="rdScreen"><text x="720" y="160" text-anchor="middle" font-family="'Archivo Black',sans-serif" font-size="60" fill="#fff">QUIZ NIGHT</text><text x="720" y="215" text-anchor="middle" font-family="Lexend,sans-serif" font-size="26" fill="#c9b8ff">get ready…</text></g>
    ${[['#e5383b', 480], ['#3d7bf0', 620], ['#f0a500', 760], ['#3fbf6a', 900]].map(([c, x], k) => `<path d="M${x} 330 l${[24, 0, 24, 0][k]} ${[0, -24, 0, 24][k]} l24 24 l-24 24 l-24 -24Z" fill="${c}" opacity="0"/>`).join('')}
    <rect y="330" width="1440" height="90" fill="#1d0a44"/>${Array.from({length: 30}, (_, k) => `<circle cx="${k * 50 + 20}" cy="${360 + (k % 3) * 18}" r="16" fill="#120630"/>`).join('')}</svg>`,
  tag: r => `Question ${r.round} of ${r.len || 10}`, tip: 'Right and fast scores the most: up to 1,000 points a question.',
  over: r => r.round >= (r.len || 10),
  podList: r => r.ps.slice().sort((a, b) => b.pts - a.pts).slice(0, 5).concat(r.ps.slice().sort((a, b) => b.pts - a.pts).indexOf(r.ps[0]) >= 5 ? [r.ps[0]] : []),
  podNote: p => p.pts.toLocaleString(),
  meter: r => { const pl = r.ps.slice().sort((a, b) => b.pts - a.pts).indexOf(r.ps[0]) + 1; return `<span>You’re</span><b class="gb-big">${gmOrd(pl)}</b><span>of ${r.ps.length}</span>`; },
  before: (r, S) => { const t = S.querySelector('#rdScreen'); if (t) t.innerHTML = `<text x="720" y="150" text-anchor="middle" font-family="'Archivo Black',sans-serif" font-size="44" fill="#fff">QUESTION ${r.round}</text><text x="720" y="205" text-anchor="middle" font-family="Lexend,sans-serif" font-size="24" fill="#c9b8ff">${r.ps.length} players answering</text>`; },
  score: (r, S, ps) => {
    const was = r.ps.slice().sort((a, b) => b.pts - a.pts).indexOf(r.ps[0]);
    ps.forEach(p => { p.gain = p.ok ? Math.round(500 + 500 * Math.max(0, 1 - p.t / r.wind)) : 0; p.pts += p.gain; });
    const ord = r.ps.slice().sort((a, b) => b.pts - a.pts), now = ord.indexOf(r.ps[0]), right = ps.filter(p => p.ok).length;
    if (now === 0 && was > 0) gmEvent(S, {icon: 'burst', title: 'You’re in the lead!', tone: 'gold', ms: 1100});
    const t = S.querySelector('#rdScreen'); if (t) t.innerHTML = `<text x="720" y="110" text-anchor="middle" font-family="'Archivo Black',sans-serif" font-size="30" fill="#ffd34d">LEADERBOARD</text>${ord.slice(0, 3).map((p, k) => `<text x="520" y="${165 + k * 44}" font-family="Lexend,sans-serif" font-weight="700" font-size="28" fill="#fff">${k + 1}. ${esc(p.me ? 'You' : p.name)}</text><text x="920" y="${165 + k * 44}" text-anchor="end" font-family="'Archivo Black',sans-serif" font-size="28" fill="#c9b8ff">${p.pts.toLocaleString()}</text>`).join('')}`;
    return `${r.ps[0].ok ? `<b class="rc-good">+${r.ps[0].gain}</b>` : '<b class="rc-bad">No points this time.</b>'} ${right} of ${r.ps.length} got it. You’re ${gmOrd(now + 1)}.`;
  },
  result: r => { const ord = r.ps.slice().sort((a, b) => b.pts - a.pts), place = ord.indexOf(r.ps[0]) + 1;
    return {place, title: place === 1 ? 'Quiz night champion!' : `You came ${gmOrd(place)} of ${r.ps.length}.`, sub: `${r.ps[0].pts.toLocaleString()} points · ${r.log.filter(l => l.ok).length} right out of ${r.log.length}`, list: ord.map((p, k) => ({...p, rank: k + 1, note: p.pts.toLocaleString()}))}; },
});

/* ---- Quiz show: a TV studio with six lit podiums. Wrong answers are out; if everyone’s right, the slowest is ---- */
GB['quiz-show'] = gzRoundGame('quiz-show', {
  n: () => 6, wind: 15, back: '← Leave the studio', pause: 3000,
  scene: () => `<svg class="rc-scene" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="1440" height="420" fill="#0c1430"/>${Array.from({length: 7}, (_, k) => `<path d="M${200 + k * 170} 0 L${140 + k * 180} 420" stroke="#ffd34d" stroke-width="60" opacity=".05"/>`).join('')}
    <path d="M0 300 Q720 250 1440 300 V420 H0Z" fill="#1a2a6a"/>${[0, 1, 2, 3, 4, 5].map(k => `<g transform="translate(${260 + k * 184} 290)" class="qs-pod" id="qsP${k}"><path d="M-62 0 L62 0 L50 110 L-50 110Z" fill="#2f54d6" stroke="#ffd34d" stroke-width="5"/><rect x="-54" y="14" width="108" height="34" rx="6" fill="#0c1430"/><circle class="qs-light" cy="-14" r="12" fill="#ffd34d"/></g>`).join('')}
    <text x="720" y="110" text-anchor="middle" font-family="'Archivo Black',sans-serif" font-size="74" fill="#ffd34d" letter-spacing="6">QUIZ SHOW</text><text x="720" y="160" text-anchor="middle" font-family="Lexend,sans-serif" font-size="24" fill="#c9d6ff" id="qsSub">six players · one winner</text></svg>`,
  init: (r, S) => { r.outAt = {}; },
  tag: r => `Round ${r.round} · ${r.ps.filter(p => !p.out).length} left`, tip: 'Get it wrong and you’re out. If everyone’s right, the slowest goes.',
  over: r => r.ps.filter(p => !p.out).length <= 1 || (r.ps[0].out && r.round > 0 && r.watchDone),
  podList: r => r.ps, podNote: p => p.out ? 'out' : '',
  before: (r, S) => { r.ps.forEach((p, k) => { const g = S.querySelector('#qsP' + k); if (g) g.classList.toggle('out', p.out); }); if (r.ps.filter(p => !p.out).length === 2 && !r.finalSaid){ r.finalSaid = true; gmEvent(S, {icon: 'flag', title: 'Final two!', tone: 'gold', text: 'Next mistake decides it.', ms: 1300}); } },
  score: (r, S, ps) => {
    let out = ps.filter(p => !p.ok);
    if (out.length === ps.length) out = [];                                     // everyone wrong: nobody goes
    else if (!out.length) out = [ps.slice().sort((a, b) => b.t - a.t)[0]];      // everyone right: the slowest goes
    out.forEach(p => { p.out = true; r.outAt[p.k] = r.round; });
    r.ps.forEach((p, k) => { const g = S.querySelector('#qsP' + k); if (g) g.classList.toggle('out', p.out); });
    if (out.includes(r.ps[0])) gmEvent(S, {icon: 'skull', title: 'You’re out!', tone: 'bad', text: r.ps[0].ok ? 'Everyone was right, and you were the slowest.' : 'That answer knocked you out.', ms: 1600});
    else if (out.length) gmToast(S, {icon: 'skull', html: `<b>${out.map(p => esc(p.name)).join(', ')}</b> ${out.length > 1 ? 'are' : 'is'} out`, tone: 'bad'});
    // once you're out, the show plays out quickly
    if (r.ps[0].out) r.watchDone = true;
    return out.length ? `${out.map(p => p.me ? '<b>You</b>' : esc(p.name)).join(', ')} ${out.length > 1 || out[0].me ? 'are' : 'is'} out.` : 'Everyone got it wrong: nobody goes out this round.';
  },
  result: r => { const left = r.ps.filter(p => !p.out).sort((a, b) => b.acc * Math.random() - a.acc * Math.random()); left.slice(1).forEach((p, k) => { r.outAt[p.k] = r.round + left.length - 1 - k; });
    const order = [...left.slice(0, 1), ...r.ps.filter(p => p !== left[0]).sort((a, b) => r.outAt[b.k] - r.outAt[a.k])], place = order.indexOf(r.ps[0]) + 1;
    return {place, title: place === 1 ? 'You won the quiz show!' : `Out in round ${r.outAt[0]}: you came ${gmOrd(place)}.`, sub: `${r.log.filter(l => l.ok).length} right out of ${r.log.length}`, list: order.map((p, k) => ({...p, rank: k + 1, note: k ? `out in round ${r.outAt[p.k]}` : 'winner'}))}; },
});

/* ---- Battle royale: an island with a closing storm. Three lives each; wrong answers cost one. From round 8 the
   storm closes in and the slowest right answer loses a life too. Last one standing wins. ---- */
GB['battle-royale'] = gzRoundGame('battle-royale', {
  n: r => gmXopt('battle-royale', 'n') || 20, lives: 3, wind: 15, back: '← Leave the island',
  scene: r => `<svg class="rc-scene" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="1440" height="420" fill="#1f7fb0"/>${Array.from({length: 8}, (_, k) => `<path d="M0 ${40 + k * 50} Q60 ${34 + k * 50} 120 ${40 + k * 50} T240 ${40 + k * 50} T360 ${40 + k * 50} T480 ${40 + k * 50} T600 ${40 + k * 50} T720 ${40 + k * 50} T840 ${40 + k * 50} T960 ${40 + k * 50} T1080 ${40 + k * 50} T1200 ${40 + k * 50} T1320 ${40 + k * 50} T1440 ${40 + k * 50}" stroke="#fff" stroke-width="2" fill="none" opacity=".15"/>`).join('')}
    <path d="M420 210 Q440 80 640 70 Q860 50 980 130 Q1080 200 1010 300 Q900 380 700 360 Q470 350 420 210Z" fill="#e8d08f"/><path d="M460 210 Q480 100 650 95 Q850 80 950 145 Q1030 210 970 285 Q880 345 700 335 Q500 330 460 210Z" fill="#5aae3c"/>
    ${[[600, 160], [760, 130], [880, 230], [680, 280], [540, 230]].map(([x, y]) => `<g transform="translate(${x} ${y})"><circle r="22" fill="#3d8a2a"/><circle cx="-14" cy="8" r="14" fill="#3d8a2a"/><circle cx="14" cy="8" r="14" fill="#3d8a2a"/></g>`).join('')}<rect x="740" y="200" width="44" height="34" fill="#a8723f"/><path d="M734 200 L762 180 L790 200Z" fill="#c0392b"/>
    <circle id="brStorm" cx="720" cy="210" r="560" fill="none" stroke="#7a3df0" stroke-width="600" opacity=".42" style="transition:r 1s"/></svg>`,
  tag: r => `Round ${r.round}${r.round >= 8 ? ' · the storm is closing in' : ''}`, tip: 'A wrong answer costs a life. Lose all three and you’re out.',
  over: r => r.ps.filter(p => !p.out).length <= 1 || (r.ps[0].out && r.watchDone),
  podList: r => { const a = r.ps.filter(p => !p.out); return a.length > 8 ? [r.ps[0], ...a.filter(p => !p.me).slice(0, 6)] : r.ps.filter(p => !p.out || p.me); },
  podNote: p => p.out ? 'out' : '♥'.repeat(p.lives), podMore: r => { const a = r.ps.filter(p => !p.out).length; return a > 8 ? `<div class="rd-pod rd-more"><b>+${a - 7}</b><small>more alive</small></div>` : ''; },
  meter: r => `<span>Alive</span><b class="gb-big">${r.ps.filter(p => !p.out).length}</b><span>of ${r.ps.length}</span>`,
  init: r => { r.outAt = {}; },
  before: (r, S) => { const a = r.ps.filter(p => !p.out).length, c = S.querySelector('#brStorm'); if (c) c.setAttribute('r', 300 + 260 * a / r.ps.length + Math.max(0, 8 - r.round) * 10); if (r.round === 8) gmEvent(S, {icon: 'alert', title: 'The storm closes in!', tone: 'bad', text: 'From now on, the slowest right answer loses a life too.', ms: 1500}); },
  score: (r, S, ps) => {
    const hit = ps.filter(p => !p.ok); if (r.round >= 8){ const right = ps.filter(p => p.ok); if (right.length > 1) hit.push(right.sort((a, b) => b.t - a.t)[0]); }
    const me = r.ps[0], wasIn = !me.out;
    hit.forEach(p => { p.lives--; if (p.lives <= 0 && !p.out){ p.out = true; r.outAt[p.k] = r.round; } });
    const gone = hit.filter(p => p.out && r.outAt[p.k] === r.round), a = r.ps.filter(p => !p.out).length;
    if (wasIn && me.out) gmEvent(S, {icon: 'skull', title: 'Eliminated!', tone: 'bad', text: `You finished ${gmOrd(a + 1)} of ${r.ps.length}.`, ms: 1600});
    else if (wasIn && hit.includes(me) && me.lives === 1) gmEvent(S, {icon: 'heart', title: 'Last life!', tone: 'bad', ms: 1100});
    else if (gone.length) gmToast(S, {icon: 'skull', html: `${gone.length} eliminated · <b>${a} left</b>`, tone: 'bad'});
    if (a <= 3 && a > 1 && !r.top3 && !me.out){ r.top3 = true; gmEvent(S, {icon: 'burst', title: `Top ${a}!`, tone: 'gold', ms: 1100}); }
    if (me.out) r.watchDone = true;
    return `${hit.includes(me) && !me.out ? `<b class="rc-bad">You lost a life.</b> ` : ''}${gone.length ? `${gone.length} eliminated. ` : ''}${a} left.`;
  },
  result: r => { const left = r.ps.filter(p => !p.out), order = [...left.sort((a, b) => b.lives - a.lives), ...r.ps.filter(p => p.out).sort((a, b) => r.outAt[b.k] - r.outAt[a.k])], place = order.indexOf(r.ps[0]) + 1;
    return {place, title: place === 1 ? 'Last one standing!' : `You came ${gmOrd(place)} of ${r.ps.length}.`, sub: `Survived ${r.ps[0].out ? r.outAt[0] : r.round} rounds · ${r.log.filter(l => l.ok).length} right out of ${r.log.length}`, list: order.slice(0, 10).map((p, k) => ({...p, rank: order.indexOf(p) + 1, note: p.out ? `out in round ${r.outAt[p.k]}` : `${p.lives} ♥`}))}; },
});

/* ---- Group race: a track race at a stadium, against the members of one of your group chats who are online. Each right
   answer is a stride; three right in a row puts on a burst of speed (an extra stride). ---- */
if (typeof RC !== 'undefined' && typeof RC_SCENE !== 'undefined' && RC_SCENE.track){
  RC['group-race'] = {sp: 'runner', scene: 'track', axis: 'x', wind: 0, back: '← Leave the track', board: 'Scoreboard', boost: true, streakName: 'burst of speed',
    tip: 'Every right answer is a stride. Three right in a row puts on a burst of speed for an extra stride. First across the line wins.'};
  GM_LEN['group-race'] = [['200 m', 10], ['300 m', 15], ['500 m', 25]];
  const g = gmRaceGame('group-race');
  GM_PLAYS['group-race'] = () => ({start(r, st){
    // who's racing: online members of the group you picked, topped up from anyone you both follow
    const pick = gmXopt('group-race', 'g'), grp = typeof GC !== 'undefined' && GC.g[pick];
    const on = grp ? grp.m.filter(w => gcState(w) !== 'off') : [], more = typeof gcMutuals === 'function' ? gcMutuals().filter(w => !on.includes(w)) : [];
    r.only = [...gmShuffle(on), ...gmShuffle(more)];
    g.start(r, st);
  }});
}
Object.defineProperty(GM_XOPT, 'group-race', {enumerable: true, get(){
  const gs = typeof gcList === 'function' ? gcList() : [];
  return [['g', 'Race with', gs.length ? gs.slice(0, 6).map(g => [gcName(g), g.id, `${gcOnline(g).length} online`]) : [['People you follow', 'any', 'no groups yet']], gs.length ? gs[0].id : 'any']];
}});

/* ---- Daily challenge: ten questions, the same all day, from everything in this guide. One scored try a day;
   you see how you rank against other players near your rating, and keep a streak going. ---- */
function dcToday(){ return typeof dayKey === 'function' ? dayKey(Date.now()) : new Date().toISOString().slice(0, 10); }
function dcRec(){ const x = GM.rec['daily-challenge'] || (GM.rec['daily-challenge'] = {days: {}, streak: 0}); x.days = x.days || {}; return x; }
// the other players' scores today: the same for everyone, from the day and the guide
function dcField(gid){ const rnd = mulberry32(fdHash('daily:' + gid + ':' + dcToday())), out = []; const bs = gmBots(39); bs.forEach(b => { let s = 0; for (let k = 0; k < 10; k++) if (rnd() < b.acc) s += Math.round(60 + rnd() * 40); out.push({...b, pts: s}); }); return out; }
function dcBanner(g){
  const x = dcRec(), d = x.days[g.id + ':' + dcToday()];
  return `<div class="dc-banner"><div class="dc-cal"><b>${new Date().toLocaleDateString(undefined, {month: 'short'})}</b><span>${new Date().getDate()}</span></div>
    <div class="dc-txt"><b>Daily challenge</b><span>${d ? `Today: <b>${d.s} points</b>, ${gmOrd(d.p)} of 40` : 'Ten questions from this guide, the same for everyone today. One scored try.'}</span>${x.streak ? `<span class="dc-streak">🔥 ${x.streak}-day streak</span>` : ''}</div>
    <button class="small-btn ${d ? '' : 'accent'}" data-gm="daily">${d ? 'Practice it again' : 'Play today’s'}</button></div>`;
}
GB['daily-challenge'] = (() => {
  let R, S;
  function start(r, st){
    R = r; S = st; const g = guideById(r.gid), key = g.id + ':' + dcToday(), x = dcRec(); r.practice = !!x.days[key]; r.key = key;
    const all = gmPool(g, gmSources(g).map(s => s.key)), rnd = mulberry32(fdHash('daily:' + g.id + ':' + dcToday())), pool = all.slice();
    for (let i = pool.length - 1; i > 0; i--){ const j = Math.floor(rnd() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    r.pool = pool.slice(0, 10); r.next = 0; r.n = 0; r.pts = 0;
    gbFrame(st, `<svg class="rc-scene" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="dcSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb36b"/><stop offset="1" stop-color="#ffe9c8"/></linearGradient></defs><rect width="1440" height="420" fill="url(#dcSky)"/><circle cx="720" cy="300" r="120" fill="#fff3c8"/>${Array.from({length: 16}, (_, k) => `<path d="M720 300 L${720 + Math.cos(Math.PI + k * Math.PI / 15) * 700} ${300 + Math.sin(Math.PI + k * Math.PI / 15) * 700}" stroke="#fff3c8" stroke-width="14" opacity=".35"/>`).join('')}
      <path d="M0 330 Q360 290 720 320 T1440 310 V420 H0Z" fill="#e0905a"/><path d="M0 360 Q400 340 800 360 T1440 350 V420 H0Z" fill="#c0703a"/>
      <g transform="translate(720 140)"><rect x="-110" y="-70" width="220" height="150" rx="16" fill="#fff" stroke="#c0392b" stroke-width="8"/><rect x="-110" y="-70" width="220" height="44" rx="14" fill="#c0392b"/><text y="-38" text-anchor="middle" font-family="'Archivo Black',sans-serif" font-size="24" fill="#fff">${new Date().toLocaleDateString(undefined, {weekday: 'long'}).toUpperCase()}</text><text y="52" text-anchor="middle" font-family="'Archivo Black',sans-serif" font-size="78" fill="#1b1d24">${new Date().getDate()}</text></g></svg>`, '← Back to games', gbChip(0, 'points'));
    S.querySelector('#gbMain').innerHTML = gbPanel(); ask();
    gmEvery(() => { if (!R.done && !R.locked && gbTimer(R, S, 20)) answer(-1); }, 200);
  }
  function ask(){ const r = R; if (r.n >= r.pool.length){ finish(); return; } r.n++; gbAsk(r, S); S.querySelector('#gbTag').textContent = `${r.practice ? 'Practice · ' : ''}Question ${r.n} of ${r.pool.length}`; gbFeed(S, 'Right and fast scores up to 100 points a question.'); }
  function answer(i){
    const r = R; if (r.locked) return; const ok = gbMark(r, S, i), t = (Date.now() - r.qAt) / 1000, p = ok ? Math.round(60 + 40 * Math.max(0, 1 - t / 20)) : 0; r.pts += p;
    S.querySelector('#gbChips').innerHTML = gbChip(r.pts, 'points'); gbFeed(S, gmFeedHtml(r.q, i) + (ok ? ` <b>+${p}</b>` : '')); gbNext(S, r.n < r.pool.length ? 'Next question →' : 'See how you ranked →');
  }
  function finish(){
    const r = R; if (r.done) return; r.done = true; const field = dcField(r.gid), all = [...field, {me: true, name: 'You', pts: r.pts}].sort((a, b) => b.pts - a.pts), place = all.findIndex(p => p.me) + 1, x = dcRec();
    if (!r.practice){ const y = new Date(Date.now() - 864e5), yk = typeof dayKey === 'function' ? dayKey(y.getTime()) : y.toISOString().slice(0, 10);
      x.streak = x.last === yk ? (x.streak || 0) + 1 : x.last === dcToday() ? x.streak : 1; x.last = dcToday(); x.days[r.key] = {s: r.pts, p: place}; gmSave(); }
    if (!r.practice && x.streak > 1) gmEvent(S, {icon: 'burst', title: `${x.streak}-day streak!`, tone: 'gold', text: 'Come back tomorrow to keep it going.', ms: 1400});
    gbResult(S, r, {medal: gmOrd(place), cls: 'p' + Math.min(place, 4), title: r.practice ? `Practice: ${r.pts} points` : place === 1 ? 'Top of today’s board!' : `${gmOrd(place)} of ${all.length} today`, sub: r.practice ? `Your scored try today: ${x.days[r.key].s} points (${gmOrd(x.days[r.key].p)})` : `${r.pts} points · ${r.log.filter(l => l.ok).length} of ${r.log.length} right · new questions tomorrow`, list: all.slice(0, 5).concat(place > 5 ? [all[place - 1]] : []).map(p => ({...p, rank: all.indexOf(p) + 1, note: `${p.pts} pts`})), again: 'Practice again'});
  }
  return {start, answer, act(){}, next: ask};
})();

GM_LEN['classic'] = [['10 questions', 10], ['15 questions', 15], ['20 questions', 20]];
GM_XOPT['classic'] = [['n', 'Players', [['Small group', 4], ['Group', 10], ['Class', 20], ['Big class', 30]], 10]];
GM_XOPT['battle-royale'] = [['n', 'Players', [['Squad', 10], ['Lobby', 20], ['Full island', 30]], 20]];
Object.assign(GM_FOES, {'quiz-show': 5});
Object.assign(GM_HOW, {
  'classic': 'Everyone gets the same question. Right and fast scores the most, up to 1,000 points, and the leaderboard shows after every question. Most points at the end wins.',
  'quiz-show': 'Six players answer each question at once. A wrong answer knocks you out; if everyone’s right, the slowest goes (if everyone’s wrong, nobody does). Last one left wins.',
  'battle-royale': 'A big field, three lives each. Every wrong answer (or running out of time) costs a life; lose all three and you’re out. From round 8 the storm closes in and the slowest right answer loses a life too. Last one standing wins.',
  'group-race': 'A track race at a stadium against the people in one of your group chats who are online right now (topped up with people you follow, if not enough are around). Every right answer is a stride; three in a row puts on a burst of speed.',
  'daily-challenge': 'Ten questions from everything in this guide, the same all day. Your first try each day counts: see how you rank against 39 other players and keep your streak going. Play again any time for practice.'});
['classic', 'quiz-show', 'battle-royale', 'daily-challenge'].forEach(id => { GM_PLAYS[id] = () => GB[id]; if (!GM_LEN[id]) GM_LEN[id] = []; });
if (!GM_LEN['group-race']) GM_LEN['group-race'] = GM_LEN['kart-race'] || [];
