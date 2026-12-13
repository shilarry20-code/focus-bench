/* ---------- Games: question rounds with a crowd ----------
   Classic (points for right and fast, leaderboard after each question), Quiz show (six players, lifelines, a betting
   final) and Battle royale (an island, a closing storm, three lives each); those two are their own modules below. Classic uses the shared round engine:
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
  scene: () => { const anim = gbMot(), O = '#0a0418';
    const beam = (x, c, k) => `<g transform="translate(${x} 30)"><g transform="rotate(${k % 2 ? -10 : 10})">${anim ? `<animateTransform attributeName="transform" type="rotate" values="${k % 2 ? '-18;14;-18' : '16;-16;16'}" dur="${5 + k}s" repeatCount="indefinite"/>` : ''}<path d="M-8 0 L-90 420 H90 L8 0Z" fill="${c}" opacity=".13"/></g></g>`;
    const lamp = (x, c) => `<g transform="translate(${x} 26)"><rect x="-14" y="-10" width="28" height="22" rx="5" fill="#2a2440" stroke="${O}" stroke-width="3"/><circle cy="12" r="8" fill="${c}"/></g>`;
    const speaker = x => `<g transform="translate(${x} 150)"><rect x="-44" y="-80" width="88" height="200" rx="8" fill="#1b1430" stroke="${O}" stroke-width="4"/><circle cy="-40" r="22" fill="#2a2440" stroke="#4a3a70" stroke-width="4"/><circle cy="-40" r="8" fill="#4a3a70"/><circle cy="40" r="34" fill="#2a2440" stroke="#4a3a70" stroke-width="4"/><circle cy="40" r="12" fill="#4a3a70">${anim ? '<animate attributeName="r" values="12;15;12" dur=".5s" repeatCount="indefinite"/>' : ''}</circle></g>`;
    const crowd = (y, n, sc, k) => `<g>${anim ? `<animateTransform attributeName="transform" type="translate" values="0 0;0 -4;0 0" dur="${1 + k * .25}s" repeatCount="indefinite"/>` : ''}${Array.from({length: n}, (_, i) => { const x = (i + .5) * 1440 / n + ((i * 31) % 13 - 6); return `<g transform="translate(${x.toFixed(0)} ${y}) scale(${sc})"><path d="M-22 40 Q-22 4 0 4 Q22 4 22 40Z" fill="#160a30"/><circle cy="-12" r="15" fill="#160a30"/>${i % 5 === 1 ? '<path d="M16 8 L30 -30" stroke="#160a30" stroke-width="8" stroke-linecap="round"/>' : ''}${i % 7 === 3 ? '<rect x="24" y="-34" width="10" height="16" rx="2" fill="#160a30"/><rect x="26" y="-32" width="6" height="11" fill="#9be7ff" opacity=".8"/>' : ''}</g>`; }).join('')}</g>`;
    return `<svg class="rc-scene" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="clBg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a0840"/><stop offset="1" stop-color="#3a1478"/></linearGradient><radialGradient id="clGlow" cx=".5" cy=".4" r=".5"><stop offset="0" stop-color="#8b5cf6" stop-opacity=".45"/><stop offset="1" stop-color="#8b5cf6" stop-opacity="0"/></radialGradient></defs>
    <rect width="1440" height="420" fill="url(#clBg)"/><ellipse cx="720" cy="170" rx="520" ry="220" fill="url(#clGlow)"/>
    <g fill="#ffd34d" opacity=".5">${Array.from({length: 40}, (_, k) => `<circle cx="${(k * 97) % 1440}" cy="${(k * 53) % 300}" r="${1 + k % 3}">${anim ? `<animate attributeName="opacity" values="1;.2;1" dur="${1.4 + (k % 5) * .4}s" repeatCount="indefinite"/>` : ''}</circle>`).join('')}</g>
    ${beam(160, '#ff5ac8', 0)}${beam(420, '#3fe0ff', 1)}${beam(1020, '#ffd34d', 2)}${beam(1280, '#3fe0ff', 3)}
    <path d="M0 14 H1440" stroke="#3a3458" stroke-width="10"/><path d="M0 22 H1440" stroke="#2a2440" stroke-width="4" stroke-dasharray="10 10"/>${[160, 420, 600, 840, 1020, 1280].map((x, k) => lamp(x, ['#ff5ac8', '#3fe0ff', '#ffd34d', '#ffd34d', '#ffd34d', '#3fe0ff'][k])).join('')}
    ${speaker(300)}${speaker(1140)}
    <g fill="none" stroke-width="5" stroke-linecap="round" opacity=".7"><path d="M120 80 l12 -12 M180 60 l-6 14 M1300 90 l10 10 M1250 60 l-12 6 M380 260 l8 -12 M1080 250 l-10 -8" stroke="#ff5ac8"/><path d="M90 140 l14 4 M1360 150 l-12 8 M220 220 l4 14 M1210 210 l12 -6" stroke="#3fe0ff"/></g>
    <rect x="404" y="24" width="632" height="282" rx="22" fill="#2a2440" stroke="${O}" stroke-width="5"/><rect x="420" y="40" width="600" height="250" rx="14" fill="#140a2e" stroke="#8b5cf6" stroke-width="10"/>
    <g opacity=".08" fill="#fff">${Array.from({length: 22}, (_, k) => `<rect x="426" y="${48 + k * 11}" width="588" height="2"/>`).join('')}</g>
    <g id="rdScreen"><text x="720" y="160" text-anchor="middle" font-family="'Archivo Black',sans-serif" font-size="60" fill="#fff">QUIZ NIGHT</text><text x="720" y="215" text-anchor="middle" font-family="Lexend,sans-serif" font-size="26" fill="#c9b8ff">get ready…</text></g>
    ${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(k => `<circle cx="${436 + k * 51.6}" cy="300" r="5" fill="${['#ff5ac8', '#3fe0ff', '#ffd34d'][k % 3]}">${anim ? `<animate attributeName="opacity" values="1;.25;1" dur="1.2s" begin="${(k % 3) * .4}s" repeatCount="indefinite"/>` : ''}</circle>`).join('')}
    <path d="M330 330 H1110 L1150 360 H290Z" fill="#2a1a50" stroke="${O}" stroke-width="4"/><path d="M290 360 H1150" stroke="#8b5cf6" stroke-width="4"/>
    ${crowd(350, 22, .95, 0)}${crowd(386, 18, 1.15, 1)}
</svg>`; },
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

const QS_SCENE = () => { const anim = gbMot(), O = '#060a1c', G = '#ffd34d';
    const search = (x, k) => `<g transform="translate(${x} 0)"><g>${anim ? `<animateTransform attributeName="transform" type="rotate" values="${k % 2 ? '-22;22;-22' : '22;-22;22'}" dur="${6 + k}s" repeatCount="indefinite"/>` : ''}<path d="M-6 0 L-110 420 H110 L6 0Z" fill="#9fd0ff" opacity=".08"/></g></g>`;
    const pod = k => { const c = ['#e5383b', '#2f7de1', '#4caf6a', '#f2b625', '#b98aff', '#ff8f3d'][k]; const sk = ['#f1c7a0', '#8d5a3b', '#e0ac7e', '#c68a5e', '#f3d2b5', '#6b4226'][k], hr = ['#3b2a20', '#1b1b22', '#c9822b', '#6b3a1e', '#e6c35a', '#1b1b22'][k];
      return `<g transform="translate(${260 + k * 184} 290)" class="qs-pod" id="qsP${k}"><ellipse cx="0" cy="112" rx="70" ry="10" fill="#000" opacity=".3"/>
      <g class="qs-who"><path d="M-40 4 Q-40 -46 0 -48 Q40 -46 40 4Z" fill="${c}" stroke="${O}" stroke-width="4"/><path d="M-10 -48 L0 -34 L10 -48" fill="#fff" stroke="${O}" stroke-width="3" stroke-linejoin="round"/><circle cy="-74" r="24" fill="${sk}" stroke="${O}" stroke-width="4"/><path d="M-24 -78 Q-22 -102 0 -100 Q22 -102 24 -78 Q12 -90 0 -88 Q-12 -90 -24 -78Z" fill="${hr}" stroke="${O}" stroke-width="3" stroke-linejoin="round"/><circle cx="-8" cy="-72" r="3" fill="${O}"/><circle cx="8" cy="-72" r="3" fill="${O}"/><path d="M-7 -62 Q0 -57 7 -62" stroke="${O}" stroke-width="3" fill="none" stroke-linecap="round"/></g>
      <path d="M-64 0 L64 0 L52 110 L-52 110Z" fill="#1c2a70" stroke="${G}" stroke-width="5" stroke-linejoin="round"/><path d="M-58 64 H58" stroke="${c}" stroke-width="10"/><path d="M-56 80 H56" stroke="${c}" stroke-width="3" opacity=".6"/>
      <rect x="-54" y="14" width="108" height="34" rx="6" fill="#0c1430" stroke="#3a4a9a" stroke-width="2"/><text x="0" y="40" text-anchor="middle" font-family="'Archivo Black',sans-serif" font-size="22" fill="${c}" id="qsS${k}">0</text>
      <path d="M-70 -4 H70 V4 H-70Z" fill="#2a3a8a" stroke="${G}" stroke-width="3"/><rect x="46" y="-20" width="10" height="16" fill="#3a3a44"/><circle class="qs-light" cx="51" cy="-22" r="11" fill="${G}"/><circle cx="48" cy="-26" r="4" fill="#fff" opacity=".6"/></g>`; };
    return `<svg class="rc-scene" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><radialGradient id="qsBg" cx=".5" cy=".3" r=".7"><stop offset="0" stop-color="#26367a"/><stop offset="1" stop-color="#070b20"/></radialGradient><linearGradient id="qsFl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c2a6a"/><stop offset="1" stop-color="#0a1238"/></linearGradient></defs>
    <rect width="1440" height="420" fill="url(#qsBg)"/>
    <g transform="translate(720 140)" fill="none">${[300, 250, 200].map((rr, k) => `<circle r="${rr}" stroke="${['#2a3a8a', '#3a4ab0', '#4a5ad0'][k]}" stroke-width="${16 - k * 4}"/>`).join('')}<g>${anim ? '<animateTransform attributeName="transform" type="rotate" values="0;360" dur="30s" repeatCount="indefinite"/>' : ''}${Array.from({length: 24}, (_, k) => `<circle cx="${(250 * Math.cos(k * Math.PI / 12)).toFixed(1)}" cy="${(250 * Math.sin(k * Math.PI / 12)).toFixed(1)}" r="6" fill="${k % 2 ? G : '#9fd0ff'}"/>`).join('')}</g></g>
    ${[110, 1330].map(x => `<g transform="translate(${x} 40)"><rect x="-50" y="0" width="100" height="250" rx="8" fill="#0c1430" stroke="#3a4ab0" stroke-width="5"/>${Array.from({length: 6}, (_, k) => `<rect x="-38" y="${14 + k * 38}" width="76" height="26" rx="4" fill="${['#e5383b', '#2f7de1', '#4caf6a', '#f2b625', '#b98aff', '#ff8f3d'][k]}" opacity=".6">${anim ? `<animate attributeName="opacity" values=".6;.15;.6" dur="2.4s" begin="${k * .3}s" repeatCount="indefinite"/>` : ''}</rect>`).join('')}</g>`).join('')}
    ${search(300, 0)}${search(1140, 1)}${search(720, 2)}
    <g transform="translate(1250 250)"><path d="M0 0 L-90 -150" stroke="#3a3a44" stroke-width="10"/><path d="M-110 -170 h50 v34 h-50Z" fill="#1b1b22" stroke="${O}" stroke-width="3"/><circle cx="-110" cy="-153" r="12" fill="#2a2a34" stroke="#9fd0ff" stroke-width="3"/><circle cx="-56" cy="-166" r="4" fill="#e5383b">${anim ? '<animate attributeName="opacity" values="1;.2;1" dur="1s" repeatCount="indefinite"/>' : ''}</circle><path d="M-20 0 H20 L14 30 H-14Z" fill="#3a3a44"/></g>
    <path d="M0 290 Q720 238 1440 290 V420 H0Z" fill="url(#qsFl)"/><path d="M0 290 Q720 238 1440 290" stroke="${G}" stroke-width="4" fill="none"/>
    <g stroke="#3a4ab0" stroke-width="2" opacity=".5" fill="none">${Array.from({length: 9}, (_, k) => `<path d="M${720 + (k - 4) * 90} 262 L${720 + (k - 4) * 260} 420"/>`).join('')}<path d="M0 340 Q720 300 1440 340 M0 384 Q720 350 1440 384"/></g>
    ${[0, 1, 2, 3, 4, 5].map(pod).join('')}
    <path d="M360 40 Q720 -6 1080 40 L1060 172 Q720 140 380 172Z" fill="#0c1430" stroke="${G}" stroke-width="6" stroke-linejoin="round"/>
    ${Array.from({length: 18}, (_, k) => { const t = k / 17, x = 370 + t * 700, y = 40 - Math.sin(t * Math.PI) * 22 + 4; return `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="5" fill="${G}">${anim ? `<animate attributeName="opacity" values="1;.2;1" dur="1s" begin="${(k % 2) * .5}s" repeatCount="indefinite"/>` : ''}</circle>`; }).join('')}
    <text x="720" y="110" text-anchor="middle" font-family="'Archivo Black',sans-serif" font-size="70" fill="${G}" letter-spacing="6" stroke="#7a4a00" stroke-width="2">QUIZ SHOW</text><text x="720" y="152" text-anchor="middle" font-family="Lexend,sans-serif" font-size="22" fill="#c9d6ff" id="qsSub">six players · one winner</text></svg>`; };
/* ---- Quiz show: a TV studio with six lit podiums and no clock. Every right answer banks the round's points (they go
   up as the show goes on). After rounds 3 and 6 the lowest score is eliminated. You have three lifelines, once
   each: remove two wrong answers, ask the audience, or swap the question. Then the final: bet some or all of your
   points on one last question, knowing only its topic. Most points wins. ---- */
GB['quiz-show'] = (() => {
  let R, S;
  const ROUNDS = 8, CUT = [3, 6], val = n => n <= 3 ? 100 : n <= 6 ? 200 : 300;
  const LIFE = {l50: ['50:50', 'Remove two wrong answers'], laud: ['Ask the audience', 'See what the crowd thinks'], lswap: ['Swap question', 'Get a different question']};
  const alive = () => R.ps.filter(p => !p.out);
  const me = () => R.ps[0];
  function start(r, st){
    R = r; S = st;
    r.ps = [{me: true, name: 'You'}, ...gmBots(5)].map((p, k) => ({...p, k, pts: 0, right: 0, out: false, ans: null}));
    r.round = 0; r.life = {l50: true, laud: true, lswap: true}; r.outAt = {}; r.stage = 'wait';
    gbFrame(st, QS_SCENE(r), '← Leave the studio', '');
    S.querySelector('.rc-top').classList.add('rd-top');
    S.querySelector('#gbMain').innerHTML = `<div class="rd-pods" id="rdPods"></div>` + gbPanel();
    pods(); gmLater(next, 500);
  }
  function pods(){
    const r = R;
    S.querySelector('#rdPods').innerHTML = r.ps.map(p => `<div class="rd-pod${p.me ? ' me' : ''}${p.out ? ' out' : ''}${p.ans ? ' ' + p.ans : ''}">${p.me ? myAvatar('gm-av') : `<button data-bot="${p.w}" class="gm-avb">${avatar(p.b, 'gm-av')}</button>`}<b>${p.me ? 'You' : esc(p.name)}</b><small class="qs-pts">${p.out ? 'out' : p.pts.toLocaleString()}</small></div>`).join('');
    r.ps.forEach((p, k) => { const g = S.querySelector('#qsP' + k); if (g) g.classList.toggle('out', p.out); const t = S.querySelector('#qsS' + k); if (t) t.textContent = p.out ? '—' : p.pts; });
  }
  const sub = h => { const t = S.querySelector('#qsSub'); if (t) t.textContent = h; };
  function lifeBar(){
    const r = R, on = r.stage === 'q' && !r.final;
    gbMeter(S, `<div class="qs-life"><span>Lifelines</span>${Object.entries(LIFE).map(([k, [n, d]]) => `<button class="qs-lb${r.life[k] ? '' : ' used'}" data-gb="${k}" title="${d}" ${r.life[k] && on ? '' : 'disabled'}>${n}</button>`).join('')}</div>`);
  }
  // put a question on the board (the same look as the other games)
  function show(q){
    const r = R; r.q = q; r.qAt = Date.now(); r.locked = false;
    S.querySelector('#gbTag').textContent = r.final ? `Final · ${q.tag}` : `Round ${r.round} of ${ROUNDS} · ${val(r.round)} points${CUT.includes(r.round) ? ' · elimination after this round' : ''}`;
    S.querySelector('#gbQt').innerHTML = qInline(q.q);
    S.querySelector('#gbAns').innerHTML = q.ch.map((c, i) => `<button class="rc-a" data-gans="${i}"><span class="rc-k">${'ABCD'[i]}</span><span>${qInline(c)}</span></button>`).join('');
  }
  function next(){
    const r = R; if (r.done) return;
    if (r.round >= ROUNDS){ return betStage(); }
    r.round++; r.ps.forEach(p => { p.ans = null; p.ok = null; }); r.stage = 'q';
    show(gmNextQ()); pods(); lifeBar(); sub(`round ${r.round} · ${val(r.round)} points`);
    gbFeed(S, r.round === 1 ? 'No clock: take your time. Every right answer banks the points. Your three lifelines can each be used once.' : `${alive().length} players left.`);
    botsLockIn();
  }
  // the others lock in their answers one by one (just for show: no one is racing you)
  function botsLockIn(){ const r = R, rnd = r.round; alive().filter(p => !p.me).forEach(p => gmLater(() => { if (r.round !== rnd || r.stage !== 'q' || p.ans) return; p.ans = 'in'; pods(); }, 900 + Math.random() * 4000)); }
  function act(a){
    const r = R; if (r.done) return;
    if (r.stage === 'bet' && /^b[0-3]$/.test(a)) return placeBet(+a[1]);
    if (r.stage !== 'q' || r.locked || r.final || !LIFE[a] || !r.life[a]) return;
    r.life[a] = false;
    if (a === 'l50'){ const wrong = r.q.ch.map((_, i) => i).filter(i => i !== r.q.ok); gmShuffle(wrong).slice(0, 2).forEach(i => { const b = S.querySelector(`[data-gans="${i}"]`); if (b){ b.disabled = true; b.classList.add('qs-gone'); } }); gbFeed(S, 'Two wrong answers are gone.'); }
    else if (a === 'laud'){
      // the crowd usually leans the right way, but not always
      const vis = r.q.ch.map((_, i) => i).filter(i => !S.querySelector(`[data-gans="${i}"]`).classList.contains('qs-gone')), wrong = vis.filter(i => i !== r.q.ok);
      const top = Math.random() < .85 || !wrong.length ? r.q.ok : wrong[Math.floor(Math.random() * wrong.length)], pct = r.q.ch.map(() => 0);
      pct[top] = (vis.length <= 2 ? 55 : 38) + Math.floor(Math.random() * 28); let left = 100 - pct[top];
      const rest = vis.filter(i => i !== top); rest.forEach((i, k) => { const v = k === rest.length - 1 ? left : Math.floor(Math.random() * (left + 1) * .6); pct[i] = v; left -= v; });
      S.querySelectorAll('[data-gans]').forEach((b, i) => { if (!b.classList.contains('qs-gone')) b.insertAdjacentHTML('beforeend', `<span class="qs-aud"><i style="width:${pct[i]}%"></i><em>${pct[i]}%</em></span>`); });
      gbFeed(S, 'The audience voted. They’re usually right, but not always.');
    }
    else if (a === 'lswap'){ show(gmNextQ()); gbFeed(S, 'New question. The points are the same.'); }
    lifeBar();
  }
  function answer(i){
    const r = R; if (r.locked || r.stage !== 'q') return;
    const m = me(), ok = gbMark(r, S, i); m.ok = ok; r.stage = 'reveal';
    alive().forEach(p => { if (!p.me) p.ok = Math.random() < p.acc; p.ans = p.ok ? 'right' : 'wrong'; });
    if (r.final) return finalReveal(i);
    const v = val(r.round); alive().forEach(p => { if (p.ok){ p.pts += v; p.right++; } });
    lifeBar(); pods();
    const got = alive().filter(p => p.ok).length;
    gbFeed(S, gmFeedHtml(r.q, i) + ` ${ok ? `<b class="rc-good">+${v}</b>` : '<b class="rc-bad">No points this round.</b>'} ${got} of ${alive().length} got it.`);
    if (CUT.includes(r.round)) gmLater(cut, 900); else gbNext(S);
  }
  // the lowest score goes (a tie goes to whoever has fewer right answers, then it's a coin flip)
  function cut(){
    const r = R, low = alive().slice().sort((a, b) => a.pts - b.pts || a.right - b.right || Math.random() - .5)[0];
    low.out = true; r.outAt[low.k] = r.round; pods();
    if (low.me){ gmEvent(S, {icon: 'skull', kicker: `After round ${r.round}`, title: 'You’re eliminated', tone: 'bad', text: `You had the lowest score (${low.pts}).`, ms: 2000, after: () => { playOut(); finish(); }}); return; }
    gmEvent(S, {icon: 'skull', kicker: `After round ${r.round}`, title: `${esc(low.name)} is eliminated`, tone: 'info', text: `Lowest score: ${low.pts}. You’re still in with ${me().pts}.`, ms: 1800});
    gbFeed(S, `<b>${esc(low.name)}</b> had the lowest score and is out. ${alive().length} left.`); gbNext(S);
  }
  // once you're out, the rest of the show plays out off camera
  function playOut(){
    const r = R;
    while (r.round < ROUNDS){ r.round++; alive().forEach(p => { if (Math.random() < p.acc){ p.pts += val(r.round); p.right++; } });
      if (CUT.includes(r.round)){ const low = alive().sort((a, b) => a.pts - b.pts || Math.random() - .5)[0]; low.out = true; r.outAt[low.k] = r.round; } }
    alive().forEach(p => { const w = botBet(p); p.bet = w; if (Math.random() < p.acc) p.pts += w; else p.pts -= w; });
  }
  // the leader bets just enough to stay ahead if the runner-up doubles; everyone else takes a risk
  function botBet(p){ const others = alive().filter(q => q !== p).map(q => q.pts), second = others.length ? Math.max(...others) : 0;
    if (p.pts > second) return Math.max(0, Math.min(p.pts, 2 * second - p.pts + 10));
    return Math.round(p.pts * (Math.random() < .5 ? 1 : .5)); }
  const betAmts = () => { const p = me().pts; return [0, Math.round(p / 4), Math.round(p / 2), p]; };
  function betStage(){
    const r = R; r.stage = 'bet'; r.final = true; r.ps.forEach(p => { p.ans = null; p.ok = null; }); pods(); lifeBar();
    r.fq = gmNextQ(); sub('the final');
    const a = betAmts(), lead = alive().slice().sort((x, y) => y.pts - x.pts);
    S.querySelector('#gbTag').textContent = 'The final';
    S.querySelector('#gbQt').innerHTML = `One last question, on <b>${esc(r.fq.tag)}</b>. How much will you bet?`;
    S.querySelector('#gbAns').innerHTML = `<div class="gb-picks">${['Bet nothing', 'Bet a quarter', 'Bet half', 'Bet everything'].map((t, k) => `<button class="rc-a gb-pick" data-gb="b${k}" ${k && !a[k] ? 'disabled' : ''}><span class="rc-k">${['0', '¼', '½', 'All'][k]}</span><span><b>${t}</b><small>${a[k].toLocaleString()} points: right adds it, wrong takes it away</small></span></button>`).join('')}</div>`;
    gbFeed(S, `You have <b>${me().pts.toLocaleString()}</b>. ${lead[0].pts === lead[1].pts && (lead[0].me || lead[1].me) ? 'You’re tied for the lead.' : lead[0].me ? `You’re in the lead by ${(lead[0].pts - lead[1].pts).toLocaleString()}.` : `${esc(lead[0].name)} leads with ${lead[0].pts.toLocaleString()}.`}`);
    gmEvent(S, {icon: 'flag', kicker: 'Final round', title: 'Place your bet', tone: 'gold', text: 'Bet some or all of your points on one last question. You only know its topic.', ms: 1900});
  }
  function placeBet(k){
    const r = R; if (r.stage !== 'bet') return; r.myBet = betAmts()[k];
    alive().forEach(p => { if (!p.me) p.bet = botBet(p); }); r.stage = 'q';
    show(r.fq); gbFeed(S, `You bet <b>${r.myBet.toLocaleString()}</b>. Take your time.`); botsLockIn();
  }
  function finalReveal(i){
    const r = R; alive().forEach(p => { const w = p.me ? r.myBet : p.bet; p.pts += p.ok ? w : -w; }); pods();
    gbFeed(S, gmFeedHtml(r.q, i) + ` ${me().ok ? `<b class="rc-good">+${r.myBet.toLocaleString()}</b>` : r.myBet ? `<b class="rc-bad">−${r.myBet.toLocaleString()}</b>` : 'You bet nothing.'} ` + alive().filter(p => !p.me).map(p => `${esc(p.name)} bet ${p.bet.toLocaleString()} and ${p.ok ? 'got it' : 'missed'}`).join(' · '));
    gmLater(finish, 2600);
  }
  function finish(){
    const r = R; if (r.done) return; r.done = true;
    const order = [...alive().sort((a, b) => b.pts - a.pts), ...r.ps.filter(p => p.out).sort((a, b) => r.outAt[b.k] - r.outAt[a.k] || b.pts - a.pts)], place = order.indexOf(me()) + 1;
    gmRec('quiz-show', x => { if (place === 1) x.wins = (x.wins || 0) + 1; x.best = x.best ? Math.min(x.best, place) : place; });
    gbResult(S, r, {medal: gmOrd(place), cls: 'p' + Math.min(place, 4), title: place === 1 ? 'You won the quiz show!' : me().out ? `Eliminated after round ${r.outAt[0]}: you came ${gmOrd(place)}.` : `You came ${gmOrd(place)} with ${me().pts.toLocaleString()} points.`,
      sub: `${me().pts.toLocaleString()} points · ${r.log.filter(l => l.ok).length} right out of ${r.log.length}`, list: order.map((p, k) => ({...p, rank: k + 1, note: p.out ? `out after round ${r.outAt[p.k]}` : `${p.pts.toLocaleString()} points`})), again: 'Play again'});
  }
  return {start, answer, act, next(){ if (R && R.stage === 'reveal' && !R.done && !R.final) next(); }};
})();

const BR_SCENE = r => { const anim = gbMot(), O = '#1d3a1a';
    const isle = 'M420 210 Q430 90 620 64 Q860 40 990 126 Q1090 200 1020 300 Q910 384 700 366 Q460 356 420 210Z';
    const tree = (x, y, sc) => `<g transform="translate(${x} ${y}) scale(${sc})"><circle cx="2" cy="4" r="16" fill="#000" opacity=".15"/><circle r="16" fill="#2f7a2a" stroke="${O}" stroke-width="2"/><circle cx="-4" cy="-4" r="7" fill="#4aa83a"/></g>`;
    const house = (x, y, c, rot) => `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="-17" y="-13" width="38" height="30" fill="#000" opacity=".18"/><rect x="-20" y="-16" width="40" height="30" fill="${c}" stroke="#3a2a1a" stroke-width="2.5"/><path d="M-20 -1 H20" stroke="#3a2a1a" stroke-width="2"/><path d="M-20 -16 L20 14 M20 -16 L-20 14" stroke="#000" stroke-width="1" opacity=".15"/></g>`;
    const crate = (x, y) => `<g transform="translate(${x} ${y})"><circle r="18" fill="#ffd34d" opacity=".35">${anim ? '<animate attributeName="r" values="12;20;12" dur="1.6s" repeatCount="indefinite"/>' : ''}</circle><rect x="-9" y="-9" width="18" height="18" fill="#c98a3a" stroke="#5a3a1a" stroke-width="2.5"/><path d="M-9 -9 L9 9 M9 -9 L-9 9" stroke="#5a3a1a" stroke-width="2"/></g>`;
    const chute = (x, y, d, b, c) => `<g transform="translate(${x} ${y})"><g>${anim ? `<animateTransform attributeName="transform" type="translate" values="0 -40;10 40" dur="${d}s" begin="-${b}s" repeatCount="indefinite"/>` : ''}<path d="M-14 0 Q0 -18 14 0Z" fill="${c}" stroke="#fff" stroke-width="1.5"/><path d="M-13 0 L0 14 L13 0" stroke="#fff" stroke-width="1" fill="none"/><circle cy="16" r="3.5" fill="#1b1d24"/></g></g>`;
    return `<svg class="rc-scene" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><radialGradient id="brSea" cx=".5" cy=".5" r=".7"><stop offset="0" stop-color="#2aa6d6"/><stop offset="1" stop-color="#0f5a8a"/></radialGradient><pattern id="brWave" width="80" height="40" patternUnits="userSpaceOnUse"><path d="M0 20 q20 -8 40 0 t40 0" stroke="#fff" stroke-width="2" fill="none" opacity=".14"/></pattern></defs>
    <rect width="1440" height="420" fill="url(#brSea)"/><rect width="1440" height="420" fill="url(#brWave)">${anim ? '<animateTransform attributeName="transform" type="translate" values="0 0;-80 0" dur="8s" repeatCount="indefinite"/>' : ''}</rect>
    <path d="${isle}" fill="#7fd3e0" opacity=".55" transform="translate(720 215) scale(1.12) translate(-720 -215)"/>
    <path d="${isle}" fill="#ecd48f" stroke="#c9a85a" stroke-width="3"/>
    <path d="M460 210 Q470 104 640 90 Q850 72 952 142 Q1034 208 974 284 Q884 348 702 338 Q498 330 460 210Z" fill="#5aae3c" stroke="#3a7a2a" stroke-width="3"/>
    <g fill="#4a9a32" opacity=".7"><ellipse cx="560" cy="160" rx="60" ry="30"/><ellipse cx="870" cy="270" rx="70" ry="30"/><ellipse cx="720" cy="300" rx="50" ry="20"/></g>
    <path d="M820 96 L860 70 L900 92 L930 120 L880 128 L840 124Z" fill="#8a8a96" stroke="#4a4a55" stroke-width="3" stroke-linejoin="round"/><path d="M860 70 L870 92 L900 92 M860 70 L846 104" stroke="#c3cad2" stroke-width="3" fill="none"/>
    <path d="M870 126 Q840 170 800 190 Q770 214 740 214" stroke="#3fa3d6" stroke-width="10" fill="none" stroke-linecap="round"/><ellipse cx="730" cy="216" rx="24" ry="14" fill="#3fa3d6" stroke="#2a6a8a" stroke-width="2"/>
    <path d="M500 230 Q600 240 660 220 T800 250 Q860 260 940 230" stroke="#c9b48a" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M660 220 Q650 160 700 130" stroke="#c9b48a" stroke-width="7" fill="none" stroke-linecap="round"/>
    ${house(620, 206, '#d9573a', -8)}${house(668, 196, '#3a8ad9', 4)}${house(642, 248, '#e9c27a', 2)}${house(900, 218, '#9aa3ad', 10)}<g transform="translate(780 270) rotate(6)"><rect x="-34" y="-20" width="68" height="40" fill="#7a8696" stroke="#3a4256" stroke-width="2.5"/><path d="M-34 0 H34" stroke="#3a4256" stroke-width="2"/></g>
    ${[[560, 140], [590, 120], [520, 180], [540, 280], [580, 300], [760, 120], [790, 140], [700, 100], [960, 180], [990, 250], [880, 310], [840, 320], [500, 240], [740, 330], [940, 290]].map(([x, y], k) => tree(x, y, .8 + (k % 3) * .15)).join('')}
    <g transform="translate(990 330) rotate(20)"><rect x="0" y="-6" width="70" height="12" fill="#8a5a2a" stroke="#4a2e18" stroke-width="2"/><path d="M10 -6 V6 M24 -6 V6 M38 -6 V6 M52 -6 V6" stroke="#4a2e18" stroke-width="1.5"/></g>
    <g transform="translate(1080 360)"><path d="M-20 0 H20 L14 10 H-14Z" fill="#e5383b" stroke="#7a1f18" stroke-width="2"/><path d="M-26 6 q-12 4 -24 0" stroke="#fff" stroke-width="2" fill="none" opacity=".6"/></g>
    ${chute(640, 60, 7, 0, '#ff8f3d')}${chute(780, 40, 8, 3, '#2f7de1')}${chute(900, 70, 6.5, 5, '#e5383b')}${chute(520, 90, 7.5, 2, '#4caf6a')}
    <g><g transform="translate(240 0)">${anim ? '<animateTransform attributeName="transform" type="translate" values="-200 0;1640 0" dur="14s" repeatCount="indefinite"/>' : ''}<g transform="translate(0 46) rotate(-4)"><path d="M-40 0 Q-30 -8 30 -6 Q46 -4 50 0 Q46 4 30 6 Q-30 8 -40 0Z" fill="#c3cad2" stroke="#4a525c" stroke-width="2.5"/><path d="M-2 -6 L-16 -40 H-4 L14 -6Z M-2 6 L-16 40 H-4 L14 6Z" fill="#9aa3ad" stroke="#4a525c" stroke-width="2.5"/><path d="M-38 0 L-50 -14 H-40 L-30 -2Z" fill="#e5383b" stroke="#4a525c" stroke-width="2"/></g></g></g>
    <circle id="brStorm" cx="720" cy="210" r="560" fill="none" stroke="#7a3df0" stroke-width="600" opacity=".42" style="transition:r 1s"/>
    <circle id="brEdge" cx="720" cy="210" r="260" fill="none" stroke="#c9a8ff" stroke-width="5" stroke-dasharray="18 10" style="transition:r 1s">${anim ? '<animate attributeName="stroke-dashoffset" values="0;56" dur="2s" repeatCount="indefinite"/>' : ''}</circle><g id="brSpots"></g></svg>`; };
/* ---- Battle royale: an island of eight places and a storm that closes in from the edge. No clock. Pick where to land,
   then every round everyone answers: a wrong answer costs a life. A right answer lets you act: move to a place next
   door, or search where you are for supplies (a medkit gives a life back, a shield blocks the next hit). The storm
   warns a round ahead before it covers a place, and anyone in the storm at the end of a round loses a life. Last one
   standing wins. ---- */
GB['battle-royale'] = (() => {
  let R, S;
  const SPOT = [['Docks', 1000, 316], ['Peak', 872, 112], ['Village', 642, 222], ['Lake', 734, 216], ['Farm', 548, 290], ['Forest', 556, 150], ['Warehouse', 790, 296], ['Ridge', 960, 206]];
  const NEAR = [[6, 7], [7, 3, 5], [5, 3, 4], [2, 1, 6, 7], [2, 6], [2, 1], [3, 4, 0], [0, 1, 3]];
  // when each place falls to the storm (it's announced the round before)
  const CLOSE = {4: [0, 5], 7: [1, 4], 10: [7, 2], 13: [6], 16: [3]};
  const alive = () => R.ps.filter(p => !p.out), me = () => R.ps[0];
  const closedAt = k => +Object.keys(CLOSE).find(n => CLOSE[n].includes(k));
  const isClosed = (k, n) => closedAt(k) <= (n == null ? R.round : n);
  function start(r, st){
    R = r; S = st; const n = gmXopt('battle-royale', 'n') || 20;
    r.ps = [{me: true, name: 'You'}, ...gmBots(n - 1)].map((p, k) => ({...p, k, lives: 3, shield: 0, out: false, at: Math.floor(Math.random() * 8), right: 0}));
    r.crate = SPOT.map(() => Math.random() < .6); r.round = 0; r.outAt = {}; r.stage = 'land';
    gbFrame(st, BR_SCENE(r), '← Leave the island', '');
    S.querySelector('.rc-top').classList.add('rd-top');
    S.querySelector('#gbMain').innerHTML = `<div class="rd-pods" id="rdPods"></div>` + gbPanel();
    draw(); pods();
    S.querySelector('#gbTag').textContent = 'Drop in';
    S.querySelector('#gbQt').innerHTML = 'Where do you want to land? Tap a place on the map. The storm closes in from the edge, and the Lake is the last place it covers.';
    gbPick(S, SPOT.map(([nm], k) => `<button class="rc-a gb-pick" data-gb="m${k}"><span class="rc-k">${k + 1}</span><span><b>${nm}</b><small>${r.crate[k] ? 'supplies here' : 'no supplies'} · storm in round ${closedAt(k)}</small></span></button>`).join(''));
    gbFeed(S, 'No clock: take your time on every question.');
  }
  function draw(){
    const r = R, m = me(), here = {};
    alive().forEach(p => { if (!p.me) here[p.at] = (here[p.at] || 0) + 1; });
    const can = r.stage === 'land' ? SPOT.map((_, k) => k) : r.stage === 'act' ? NEAR[m.at] : [];
    S.querySelector('#brSpots').innerHTML = SPOT.map(([nm, x, y], k) => { const shut = isClosed(k), warn = !shut && isClosed(k, r.round + 1), go = can.includes(k);
      return `<g class="br-spot${shut ? ' shut' : warn ? ' warn' : ''}${go ? ' go' : ''}" ${go ? `data-gb="m${k}"` : ''} transform="translate(${x} ${y})">
        ${shut ? '<circle r="70" fill="#5a2db0" opacity=".55"/>' : ''}<circle r="${go ? 34 : 28}" class="br-dot"/>${r.crate[k] && !shut ? '<g transform="translate(18 -22)"><rect x="-9" y="-9" width="18" height="18" fill="#c98a3a" stroke="#5a3a1a" stroke-width="2.5"/><path d="M-9 -9 L9 9 M9 -9 L-9 9" stroke="#5a3a1a" stroke-width="2"/></g>' : ''}
        <text y="6" text-anchor="middle" font-size="18" font-weight="800" class="br-n">${here[k] || ''}</text>
        <text y="50" text-anchor="middle" font-size="17" font-weight="800" class="br-lab">${nm}${warn ? ' · storm next' : ''}</text>
        ${!m.out && m.at === k && r.stage !== 'land' ? '<g transform="translate(-26 -34)"><path d="M0 0 Q-16 -22 0 -32 Q16 -22 0 0Z" fill="#ffd34d" stroke="#7a4a00" stroke-width="3"/><text y="-17" text-anchor="middle" font-size="12" font-weight="900" fill="#7a4a00">YOU</text></g>' : ''}</g>`; }).join('');
    // the storm ring shrinks as places fall
    const shut = SPOT.filter((_, k) => isClosed(k)).length, c = S.querySelector('#brStorm'), ed = S.querySelector('#brEdge'), cr = 300 + 260 * (1 - shut / 8);
    if (c) c.setAttribute('r', cr); if (ed) ed.setAttribute('r', Math.max(0, cr - 300));
    const a = alive().length;
    S.querySelector('#gbChips').innerHTML = gbChip(a, 'alive') + gbChip(r.round || '–', 'round');
    gbMeter(S, m.out ? '' : `<span>You</span><b class="br-hearts">${'♥'.repeat(m.lives)}${m.shield ? ' <span class="br-sh">🛡 shield</span>' : ''}</b><span>at the ${SPOT[m.at][0]}${isClosed(m.at) ? ' (in the storm!)' : isClosed(m.at, r.round + 1) ? ' (storm next round)' : ''}</span>`);
  }
  function pods(){
    const r = R, a = alive(), show = a.length > 8 ? [me(), ...a.filter(p => !p.me).slice(0, 6)] : r.ps.filter(p => !p.out || p.me);
    S.querySelector('#rdPods').innerHTML = show.map(p => `<div class="rd-pod${p.me ? ' me' : ''}${p.out ? ' out' : ''}${p.ans ? ' ' + p.ans : ''}">${p.me ? myAvatar('gm-av') : `<button data-bot="${p.w}" class="gm-avb">${avatar(p.b, 'gm-av')}</button>`}<b>${p.me ? 'You' : esc(p.name)}</b><small>${p.out ? 'out' : '♥'.repeat(p.lives) + (p.shield ? ' 🛡' : '')}</small></div>`).join('') + (a.length > 8 ? `<div class="rd-pod rd-more"><b>+${a.length - 7}</b><small>more alive</small></div>` : '');
  }
  // lose a life (a shield takes the hit instead)
  function hurt(p){ if (p.shield){ p.shield = 0; return 'shield'; } p.lives--; if (p.lives <= 0 && !p.out){ p.out = true; R.outAt[p.k] = R.round; } return 'life'; }
  function loot(p){ const k = p.at; if (!R.crate[k] || isClosed(k)) return null; R.crate[k] = false; if (Math.random() < .5 && p.lives < 4){ p.lives++; return 'medkit'; } p.shield = 1; return 'shield'; }
  function next(){
    const r = R; if (r.done) return;
    if (alive().length <= 1 || me().out){ if (me().out) playOut(); return finish(); }
    r.round++; r.stage = 'q'; r.ps.forEach(p => { p.ans = null; p.ok = null; });
    // a supply drop every third round, somewhere the storm hasn't reached
    if (r.round % 3 === 0){ const open = SPOT.map((_, k) => k).filter(k => !isClosed(k) && !r.crate[k]); if (open.length){ const k = open[Math.floor(Math.random() * open.length)]; r.crate[k] = true; gmToast(S, {icon: 'potion', tone: 'info', html: `A supply drop landed at the <b>${SPOT[k][0]}</b>`}); } }
    if (CLOSE[r.round + 1]) gmEvent(S, {icon: 'alert', kicker: `Round ${r.round}`, title: `The storm is coming for the ${CLOSE[r.round + 1].map(k => SPOT[k][0]).join(' and the ')}`, tone: 'bad', text: 'Anyone still there at the end of next round loses a life. Answer right to move.', ms: 2300});
    gbAsk(r, S); S.querySelector('#gbTag').textContent = `Round ${r.round} · ${alive().length} left`;
    draw(); pods(); gbFeed(S, 'Answer right to move or search for supplies. A wrong answer costs a life.');
  }
  function answer(i){
    const r = R; if (r.locked || r.stage !== 'q') return;
    const m = me(), ok = gbMark(r, S, i); m.ok = ok; m.ans = ok ? 'right' : 'wrong'; if (ok) m.right++;
    if (!ok){ const h = hurt(m); gbFeed(S, gmFeedHtml(r.q, i) + ` <b class="rc-bad">${h === 'shield' ? 'Your shield took the hit.' : 'You lost a life.'}</b>`); r.stage = 'wait'; gmLater(endRound, 900); return; }
    r.stage = 'act'; draw();
    const opts = NEAR[m.at].map(k => `<button class="rc-a gb-pick" data-gb="m${k}"><span class="rc-k">➜</span><span><b>Move to the ${SPOT[k][0]}</b><small>${isClosed(k) ? 'in the storm!' : isClosed(k, r.round + 1) ? 'storm next round' : `safe until round ${closedAt(k)}`}${r.crate[k] && !isClosed(k) ? ' · supplies there' : ''}</small></span></button>`);
    if (r.crate[m.at] && !isClosed(m.at)) opts.unshift(`<button class="rc-a gb-pick" data-gb="loot"><span class="rc-k">⬚</span><span><b>Search for supplies</b><small>a medkit (a life back) or a shield (blocks one hit)</small></span></button>`);
    opts.push(`<button class="rc-a gb-pick" data-gb="stay"><span class="rc-k">■</span><span><b>Stay at the ${SPOT[m.at][0]}</b><small>${isClosed(m.at) ? 'you’ll lose a life to the storm' : 'nothing happens'}</small></span></button>`);
    gmLater(() => { if (R.stage === 'act'){ gbPick(S, opts.join('')); gbFeed(S, gmFeedHtml(r.q, i) + ' What do you do?'); } }, 450);
  }
  function act(a){
    const r = R; if (r.done) return; const m = me();
    if (r.stage === 'land' && /^m\d$/.test(a)){ m.at = +a[1]; r.stage = 'wait'; draw(); gmToast(S, {icon: 'flag', tone: 'info', html: `You dropped onto the <b>${SPOT[m.at][0]}</b>`}); return gmLater(next, 500); }
    if (r.stage !== 'act') return;
    let msg = '';
    if (/^m\d$/.test(a)){ const k = +a[1]; if (!NEAR[m.at].includes(k)) return; m.at = k; msg = `You head to the ${SPOT[k][0]}.`; }
    else if (a === 'loot'){ const g = loot(m); if (!g) return; msg = g === 'medkit' ? 'You found a <b>medkit</b>: a life back.' : 'You found a <b>shield</b>: it blocks the next hit.'; }
    else if (a === 'stay') msg = `You stay at the ${SPOT[m.at][0]}.`;
    else return;
    r.stage = 'wait'; draw(); gbFeed(S, msg); gmLater(endRound, 600);
  }
  // the others answer and act, then the storm hits whoever is in it
  function endRound(){
    const r = R; if (r.done) return; const lines = [];
    alive().filter(p => !p.me).forEach(p => {
      p.ok = Math.random() < p.acc; p.ans = p.ok ? 'right' : 'wrong';
      if (!p.ok){ hurt(p); return; } p.right++;
      const danger = isClosed(p.at, r.round + 1) || isClosed(p.at);
      if (danger || Math.random() < .25){ const opts = NEAR[p.at].filter(k => !isClosed(k, r.round + 1)); const pick = (opts.length ? opts : NEAR[p.at]).slice(); p.at = (Math.random() < .9 ? pick.sort((a, b) => closedAt(b) - closedAt(a))[0] : pick[Math.floor(Math.random() * pick.length)]); }
      else if (r.crate[p.at] && Math.random() < .6) loot(p);
    });
    let stormMe = false;
    alive().forEach(p => { if (isClosed(p.at)){ const h = hurt(p); if (p.me) stormMe = h; } });
    const gone = r.ps.filter(p => p.out && r.outAt[p.k] === r.round && !p.me), a = alive().length;
    if (stormMe) lines.push(`<b class="rc-bad">${stormMe === 'shield' ? 'The storm broke your shield.' : 'The storm cost you a life.'}</b>`);
    if (gone.length) lines.push(`${gone.length} eliminated.`); lines.push(`${a} left.`);
    draw(); pods(); gbFeed(S, (S.querySelector('#gbFeed').innerHTML || '') + ' ' + lines.join(' '));
    if (me().out && r.outAt[0] === r.round) return gmEvent(S, {icon: 'skull', title: 'Eliminated!', tone: 'bad', text: `You finished ${gmOrd(a + 1)} of ${r.ps.length}.`, ms: 1800, after: () => { playOut(); finish(); }});
    if (!me().out && me().lives === 1 && !me().shield && !r.lastSaid){ r.lastSaid = true; gmToast(S, {icon: 'heart', tone: 'bad', html: '<b>Last life!</b> Look for a medkit.'}); }
    if (a <= 1) return gmLater(finish, 1200);
    if (a <= 3 && !r.top3){ r.top3 = true; gmEvent(S, {icon: 'burst', title: `Top ${a}!`, tone: 'gold', ms: 1200}); }
    r.stage = 'next'; gbNext(S);
  }
  // once you're out, the rest of the match plays out quickly
  function playOut(){ const r = R; let guard = 0;
    while (alive().length > 1 && guard++ < 60){ r.round++; alive().forEach(p => { if (Math.random() < p.acc){ const o = NEAR[p.at].filter(k => !isClosed(k, r.round + 1)); if (o.length && (isClosed(p.at, r.round + 1) || isClosed(p.at))) p.at = o[0]; } else hurt(p); });
      alive().forEach(p => { if (isClosed(p.at)) hurt(p); }); } }
  function finish(){
    const r = R; if (r.done) return; r.done = true;
    const order = [...alive().sort((a, b) => b.lives - a.lives), ...r.ps.filter(p => p.out).sort((a, b) => r.outAt[b.k] - r.outAt[a.k] || b.right - a.right || (b.me ? 1 : 0) - (a.me ? 1 : 0))], place = order.indexOf(me()) + 1;
    gmRec('battle-royale', x => { if (place === 1) x.wins = (x.wins || 0) + 1; x.best = x.best ? Math.min(x.best, place) : place; });
    gbResult(S, r, {medal: gmOrd(place), cls: 'p' + Math.min(place, 4), title: place === 1 ? 'Last one standing!' : `You came ${gmOrd(place)} of ${r.ps.length}.`,
      sub: `Survived ${me().out ? r.outAt[0] : r.round} rounds · ${r.log.filter(l => l.ok).length} right out of ${r.log.length}`, list: order.slice(0, 10).map((p, k) => ({...p, rank: k + 1, note: p.out ? `out in round ${r.outAt[p.k]}` : '♥'.repeat(p.lives)})), again: 'Play again'});
  }
  return {start, answer, act, next(){ if (R && R.stage === 'next') next(); }};
})();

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
    gbTimer(r, st, 0);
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
  'quiz-show': 'Six players, eight rounds and no clock. Every right answer banks the round’s points (100, then 200, then 300). After rounds 3 and 6 the lowest score is eliminated. Use each lifeline once: 50:50 removes two wrong answers, Ask the audience shows what the crowd thinks, and Swap question gives you a new one. In the final you bet some or all of your points on one last question, knowing only its topic. Most points wins.',
  'battle-royale': 'Pick where to land on an island of eight places. There’s no clock. Every round everyone answers, and a wrong answer costs a life. A right answer lets you move to a place next door or search for supplies: a medkit gives a life back and a shield blocks the next hit. The storm closes in from the edge and warns you a round ahead. Anyone in the storm at the end of a round loses a life. Last one standing wins.',
  'group-race': 'A track race at a stadium against the people in one of your group chats who are online right now (topped up with people you follow, if not enough are around). Every right answer is a stride; three in a row puts on a burst of speed.',
  'daily-challenge': 'Ten questions from everything in this guide, the same all day. Your first try each day counts: see how you rank against 39 other players and keep your streak going. Play again any time for practice.'});
['classic', 'quiz-show', 'battle-royale', 'daily-challenge'].forEach(id => { GM_PLAYS[id] = () => GB[id]; if (!GM_LEN[id]) GM_LEN[id] = []; });
if (!GM_LEN['group-race']) GM_LEN['group-race'] = GM_LEN['kart-race'] || [];
