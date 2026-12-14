/* ---------- Games: Puzzle & strategy (part 2) ----------
   Board game and Bingo are you against three other players; Kingdom, Factory, Crossword, Sort it and Fill the timeline
   are solo. Every special moment gets an event card (gmevents.js). */

const gzPick = (S, html) => { S.querySelector('#gbAns').innerHTML = html; };

/* =========================================================================================
   Board game: a winding path across a game-night table. Roll, move, and the space you land on decides what happens:
   blue asks a question (right moves you 2 more, wrong back 1), red is a trap (answer right to dodge it, wrong goes back 3),
   gold is a shortcut, green rolls again, purple swaps places with whoever is just ahead. First to the finish wins.
   ========================================================================================= */
const BG_N = 30;
const BG_TYPES = (() => { const t = Array(BG_N).fill('q'); [4, 13, 22].forEach(k => t[k] = 'star'); [7, 16, 25, 28].forEach(k => t[k] = 'trap'); [10, 19].forEach(k => t[k] = 'boost'); [12, 24].forEach(k => t[k] = 'swap'); t[0] = 'start'; t[BG_N - 1] = 'end'; return t; })();
// three rows of ten, snaking back and forth
const bgXY = k => { const row = Math.floor(k / 10), c = k % 10, x = 150 + (row % 2 ? 9 - c : c) * 127; return [x, 110 + row * 170]; };
const BG_COL = {q: '#3d7bf0', trap: '#e5383b', star: '#ffc21a', boost: '#3fbf6a', swap: '#8b5cf6', start: '#fff', end: '#1b1d24'};
const BG_PAWN = ['#2f6fd6', '#e5383b', '#f0a500', '#2f9e4a'];
GB['board-game'] = (() => {
  let R, S;
  function start(r, st){
    R = r; S = st; r.ps = [{me: true, name: 'You', pos: 0}, ...gmBots(3).map(b => ({...b, pos: 0}))]; r.turn = 0; r.round = 1;
    const path = Array.from({length: BG_N - 1}, (_, k) => { const [a, b] = bgXY(k), [c, d] = bgXY(k + 1); return b === d ? `M${a} ${b} L${c} ${d}` : `M${a} ${b} C${a + (a > 700 ? 110 : -110)} ${b} ${c + (c > 700 ? 110 : -110)} ${d} ${c} ${d}`; }).join(' ');
    const ic = {star: '<path d="M0 -14 L4 -4 L14 -4 L6 3 L9 13 L0 7 L-9 13 L-6 3 L-14 -4 L-4 -4Z" fill="#fff"/>', trap: '<path d="M-12 10 L-6 -8 L0 10 L6 -8 L12 10Z" fill="#fff"/>', boost: '<path d="M-10 6 L0 -10 L10 6 M-10 14 L0 -2 L10 14" stroke="#fff" stroke-width="4" fill="none"/>', swap: '<path d="M-12 -4 H10 L4 -10 M12 4 H-10 L-4 10" stroke="#fff" stroke-width="3.5" fill="none"/>', q: '<text y="9" text-anchor="middle" font-family="Archivo Black,sans-serif" font-size="24" fill="#fff">?</text>', start: '<text y="6" text-anchor="middle" font-family="Archivo Black,sans-serif" font-size="13" fill="#1b1d24">START</text>', end: '<path d="M-14 -14 h7 v7 h-7z m14 0 h7 v7 h-7z m-7 7 h7 v7 h-7z m14 0 h7 v7 h-7z m-21 7 h7 v7 h-7z m14 0 h7 v7 h-7z" fill="#fff"/>'};
    gbFrame(st, `<svg class="rc-scene bg-scene" viewBox="0 0 1440 560" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="1440" height="560" fill="#2e8b57"/><rect x="40" y="30" width="1360" height="500" rx="30" fill="#f4ecd8" stroke="#c9b38a" stroke-width="10"/>
      <path d="${path}" stroke="#c9b38a" stroke-width="34" fill="none" stroke-linecap="round"/><path d="${path}" stroke="#fff" stroke-width="4" stroke-dasharray="2 14" fill="none" stroke-linecap="round"/>
      ${BG_TYPES.map((t, k) => { const [x, y] = bgXY(k); return `<g transform="translate(${x} ${y})"><circle r="34" fill="${BG_COL[t]}" stroke="#1b1d24" stroke-width="4"/><circle r="34" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="4" transform="translate(0 -3)"/>${ic[t]}</g>`; }).join('')}
      <g id="bgPawns"></g></svg>`, '← Pack up the board', '');
    S.querySelector('.rc-top').classList.add('bg-top');
    S.querySelector('#gbMain').innerHTML = `<div class="bg-pods" id="bgPods"></div>` + gbPanel();
    draw(); myTurn();
  }
  function draw(){
    const r = R;
    S.querySelector('#bgPawns').innerHTML = r.ps.map((p, k) => { const [x, y] = bgXY(Math.min(p.pos, BG_N - 1)), same = r.ps.filter((q, j) => j < k && q.pos === p.pos).length;
      return `<g class="bg-pawn" style="transform:translate(${x - 22 + (k - 1.5) * 13}px,${y - 44 - same * 6}px)"><ellipse cx="22" cy="38" rx="16" ry="6" fill="#000" opacity=".25"/><path d="M10 38 Q22 4 34 38Z" fill="${BG_PAWN[k]}" stroke="#1b1d24" stroke-width="3"/><circle cx="22" cy="10" r="10" fill="${BG_PAWN[k]}" stroke="#1b1d24" stroke-width="3"/>${p.me ? '<text x="22" y="15" text-anchor="middle" font-family="Archivo Black,sans-serif" font-size="11" fill="#fff">YOU</text>' : ''}</g>`; }).join('');
    S.querySelector('#bgPods').innerHTML = r.ps.map((p, k) => `<div class="bg-pod${r.turn === k ? ' on' : ''}" style="--pc:${BG_PAWN[k]}">${p.me ? myAvatar('gm-av') : `<button data-bot="${p.w}" class="gm-avb">${avatar(p.b, 'gm-av')}</button>`}<b>${p.me ? 'You' : esc(p.name)}</b><span>${p.pos >= BG_N - 1 ? 'Finished' : `space ${p.pos + 1}`}</span></div>`).join('');
  }
  const die = n => `<svg viewBox="0 0 60 60" class="bg-die"><rect x="3" y="3" width="54" height="54" rx="12" fill="#fff" stroke="#1b1d24" stroke-width="4"/>${({1: [[30, 30]], 2: [[18, 18], [42, 42]], 3: [[16, 16], [30, 30], [44, 44]], 4: [[18, 18], [42, 18], [18, 42], [42, 42]], 5: [[16, 16], [44, 16], [30, 30], [16, 44], [44, 44]], 6: [[18, 15], [42, 15], [18, 30], [42, 30], [18, 45], [42, 45]]})[n].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5.5" fill="#1b1d24"/>`).join('')}</svg>`;
  function myTurn(){
    const r = R; if (r.done) return; r.turn = 0; r.stage = 'roll'; draw();
    S.querySelector('#gbTag').textContent = `Round ${r.round}`; S.querySelector('#gbQt').textContent = 'Your turn. Roll the dice!'; S.querySelector('#gbTimer').textContent = '';
    gzPick(S, `<button class="rc-go bg-roll" data-gb="roll">${die(Math.ceil(Math.random() * 6))}<span>Roll</span></button>`);
    gbFeed(S, 'Blue asks a question, red is a trap, gold is a shortcut, green rolls again, purple swaps places.');
  }
  // move a player step by step, then call done
  function walk(p, n, done){ const r = R, step = n > 0 ? 1 : -1; let left = Math.abs(n);
    const go = () => { if (!left || (step > 0 && p.pos >= BG_N - 1) || (step < 0 && p.pos <= 0)){ done(); return; } p.pos += step; left--; draw(); gmLater(go, 190); }; go(); }
  function act(a){
    const r = R; if (r.done) return;
    if (a === 'roll' && r.stage === 'roll'){ r.stage = 'rolling'; const n = Math.ceil(Math.random() * 6), b = S.querySelector('.bg-roll'); b.classList.add('spin');
      let k = 0; const t = setInterval(() => { b.innerHTML = die(Math.ceil(Math.random() * 6)) + '<span>Rolling…</span>'; if (++k > 6){ clearInterval(t); b.innerHTML = die(n) + `<span>${n}!</span>`; b.classList.remove('spin'); gmLater(() => walk(r.ps[0], n, () => land(0)), 350); } }, 80);
      r.timers.push(() => clearInterval(t)); }
  }
  function land(k){
    const r = R, p = r.ps[k], t = BG_TYPES[Math.min(p.pos, BG_N - 1)]; if (won(p)) return;
    if (p.me){
      if (t === 'q' || t === 'trap' || t === 'start'){ r.stage = 'q'; r.trap = t === 'trap';
        const ask = () => { gbAsk(r, S); S.querySelector('#gbTag').textContent = r.trap ? 'Trap! Answer right to dodge it' : 'Question space: right moves you 2 more'; gbFeed(S, r.trap ? 'Wrong sends you back 3 spaces.' : 'Wrong sends you back 1.'); };
        if (r.trap) gmEvent(S, {icon: 'trap', title: 'A trap!', tone: 'bad', text: 'Answer right to dodge it, or go back 3 spaces.', ms: 1500, after: ask}); else ask();
        return; }
      special(k, t); return;
    }
    // other players: answer in their own time
    if (t === 'q' || t === 'trap' || t === 'start'){ gmLater(() => { const ok = Math.random() < p.acc;
      const n = t === 'trap' ? (ok ? 0 : -3) : ok ? 2 : -1; gbFeed(S, `${esc(p.name)} ${ok ? 'got their question right' : 'got their question wrong'}${n ? `: ${n > 0 ? '+' : ''}${n}` : ' and dodged the trap'}.`);
      walk(p, n, () => { if (!won(p)) nextTurn(); }); }, Math.min(3500, gmBotDelay(p) * .5)); return; }
    special(k, t);
  }
  function special(k, t){
    const r = R, p = r.ps[k], me = p.me, who = me ? 'You' : esc(p.name);
    if (t === 'star'){ (me ? gmEvent : (s, o) => gmToast(s, {icon: 'burst', html: `${who} found a <b>shortcut</b>: +3`, tone: 'info'}))(S, {icon: 'burst', title: 'Shortcut!', tone: 'gold', text: 'Jump ahead 3 spaces.', ms: 1300}); gmLater(() => walk(p, 3, () => { if (!won(p)) nextTurn(); }), me ? 1400 : 500); }
    else if (t === 'boost'){ if (me) gmEvent(S, {icon: 'flag', title: 'Roll again!', tone: 'good', text: 'Green space: take another turn.', ms: 1200, after: myTurn}); else { gmToast(S, {icon: 'flag', html: `${who} rolls again`, tone: 'info'}); gmLater(() => botTurn(k), 900); } }
    else if (t === 'swap'){
      const ahead = r.ps.filter(q => q !== p && q.pos > p.pos && q.pos < BG_N - 1).sort((a, b) => a.pos - b.pos)[0];
      if (!ahead){ if (me) gmEvent(S, {icon: 'swap', title: 'Swap!', tone: 'info', text: 'Nobody is ahead of you to swap with.', ms: 1300, after: nextTurn}); else nextTurn(); return; }
      const a = p.pos; p.pos = ahead.pos; ahead.pos = a; draw();
      if (me) gmEvent(S, {icon: 'swap', title: 'Swap!', tone: 'good', text: `You trade places with ${esc(ahead.name)}.`, ms: 1500, after: nextTurn});
      else if (ahead.me) gmEvent(S, {icon: 'swap', kicker: esc(p.name), title: 'Swapped with you!', tone: 'bad', text: `${esc(p.name)} took your place. You’re back on space ${ahead.pos + 1}.`, ms: 1700, after: nextTurn});
      else { gmToast(S, {icon: 'swap', html: `${who} swapped places with ${esc(ahead.name)}`, tone: 'info'}); gmLater(nextTurn, 700); }
    } else nextTurn();
  }
  function answer(i){
    const r = R; if (r.locked || r.stage !== 'q') return; const ok = gbMark(r, S, i), n = r.trap ? (ok ? 0 : -3) : ok ? 2 : -1;
    gbFeed(S, gmFeedHtml(r.q, i) + (r.trap ? (ok ? ' <b>You dodged the trap!</b>' : ' <b>Back 3 spaces.</b>') : ok ? ' <b>Move 2 more!</b>' : ' <b>Back 1.</b>'));
    r.stage = 'moving'; gmLater(() => walk(r.ps[0], n, () => { if (!won(r.ps[0])) nextTurn(); }), ok ? 900 : 2200);
  }
  function nextTurn(){ const r = R; if (r.done) return; r.turn = (r.turn + 1) % r.ps.length; if (!r.turn){ r.round++; myTurn(); return; } botTurn(r.turn); }
  function botTurn(k){
    const r = R, p = r.ps[k]; if (r.done) return; r.turn = k; draw(); gzPick(S, '');
    S.querySelector('#gbTag').textContent = `${p.name}’s turn`; S.querySelector('#gbQt').textContent = `${p.name} is rolling…`;
    gmLater(() => { const n = Math.ceil(Math.random() * 6); S.querySelector('#gbQt').innerHTML = `${esc(p.name)} rolled a <b>${n}</b>.`; walk(p, n, () => land(k)); }, 800);
  }
  function won(p){
    const r = R; if (p.pos < BG_N - 1 || r.done) return false; r.done = true; draw();
    const ord = r.ps.slice().sort((a, b) => b.pos - a.pos), pl = p.me ? 1 : ord.indexOf(r.ps[0]) + 1 + (ord[0] === r.ps[0] ? 1 : 0);
    gmEvent(S, p.me ? {icon: 'flag', title: 'You made it!', tone: 'good', text: 'First to the finish.', ms: 1500} : {icon: 'flag', kicker: esc(p.name), title: 'Finished first', tone: 'bad', ms: 1500});
    gmLater(() => { const order = [p, ...r.ps.filter(q => q !== p).sort((a, b) => b.pos - a.pos)], place = order.indexOf(r.ps[0]) + 1;
      gmRec('board-game', x => { if (place === 1) x.wins = (x.wins || 0) + 1; x.best = x.best ? Math.min(x.best, place) : place; });
      gbResult(S, r, {medal: gmOrd(place), cls: 'p' + place, title: place === 1 ? 'You won the board game!' : `You came ${gmOrd(place)}.`, sub: `${r.round} round${r.round === 1 ? '' : 's'} · ${r.log.filter(l => l.ok).length} right out of ${r.log.length}`, list: order.map((q, j) => ({...q, rank: j + 1, note: q.pos >= BG_N - 1 ? 'finished' : `space ${q.pos + 1}`})), again: 'Play again'}); }, 1600);
    return true;
  }
  return {start, act, answer, next(){}};
})();

/* =========================================================================================
   Kingdom: you sit on the throne. Each day a visitor asks for something. Answer a question first: right and your advisor
   tells you what yes and no would do; wrong and you decide blind. Keep gold, people and happiness above zero.
   ========================================================================================= */
const KD_ASK = [
  ['Farmer', 'My fields flooded. Could the crown pay to rebuild them?', {g: -15, p: 8, h: 6}, {h: -8}],
  ['Merchant', 'Let me open a market in the square. I’ll pay a fee.', {g: 15, h: 4}, {}],
  ['General', 'The army needs new armor.', {g: -20, p: 6}, {p: -10}],
  ['Jester', 'Throw a festival! Everyone loves a festival.', {g: -12, h: 14}, {h: -6}],
  ['Tax collector', 'Shall I raise taxes this year?', {g: 20, h: -12}, {g: -4}],
  ['Doctor', 'Fund a hospital for the village.', {g: -18, p: 12, h: 4}, {p: -8}],
  ['Stranger', 'I have a map to buried treasure… for a price.', {g: 18, h: -4, p: -4}, {}],
  ['Builder', 'A new bridge would bring travellers.', {g: -14, p: 10}, {}],
  ['Baker', 'Bread prices are too high. Lower them?', {g: -8, h: 10}, {h: -6}],
  ['Teacher', 'Build a school for the children.', {g: -12, p: 6, h: 6}, {h: -4}],
  ['Neighbor king', 'Join our alliance. We ask for a gift of gold.', {g: -16, p: 8}, {p: -6, h: -2}],
  ['Miner', 'We found silver! Lend us workers to dig.', {g: 22, p: -8}, {}],
  ['Priest', 'The old temple needs repairs.', {g: -10, h: 10}, {h: -8}],
  ['Inventor', 'Fund my windmill and the farms will thrive.', {g: -15, p: 10, h: 4}, {}],
  ['Guard captain', 'Bandits on the road! Send soldiers?', {p: -6, h: 8, g: 6}, {g: -12, h: -6}],
  ['Noble', 'Host a royal ball for the court.', {g: -14, h: 8}, {h: -4, p: -2}],
];
const KD_STAT = [['g', 'Gold', '#ffc21a'], ['p', 'People', '#3d7bf0'], ['h', 'Happiness', '#ff6b9a']];
GB['kingdom'] = (() => {
  let R, S;
  const hue = n => ['#c0392b', '#2f6fd6', '#2f9e4a', '#8b5cf6', '#d97706', '#0e7490'][n % 6];
  const person = (n, role) => `<svg viewBox="0 0 120 160" class="kd-guest"><ellipse cx="60" cy="154" rx="40" ry="6" fill="#000" opacity=".2"/><path d="M22 154 Q24 92 60 90 Q96 92 98 154Z" fill="${hue(n)}" stroke="#2b1a0e" stroke-width="4"/><circle cx="60" cy="62" r="28" fill="${['#f2c9a0', '#c98b5a', '#8a5a3a', '#f7dcc0'][n % 4]}" stroke="#2b1a0e" stroke-width="4"/>
    ${role === 'General' || role === 'Guard captain' ? '<path d="M30 52 Q60 14 90 52Z" fill="#9aa3ad" stroke="#2b1a0e" stroke-width="4"/>' : role === 'Jester' ? '<path d="M32 50 L22 18 L48 40 L60 12 L72 40 L98 18 L88 50Z" fill="#8b5cf6" stroke="#2b1a0e" stroke-width="4"/>' : role === 'Noble' || role === 'Neighbor king' ? '<path d="M36 44 L36 26 L48 36 L60 22 L72 36 L84 26 L84 44Z" fill="#ffd34d" stroke="#2b1a0e" stroke-width="4"/>' : role === 'Baker' ? '<ellipse cx="60" cy="34" rx="30" ry="16" fill="#fff" stroke="#2b1a0e" stroke-width="4"/>' : `<path d="M30 50 Q60 ${30 + n % 3 * 6} 90 50 L94 42 Q60 20 26 42Z" fill="${hue(n + 2)}" stroke="#2b1a0e" stroke-width="4"/>`}
    <circle cx="50" cy="64" r="3.5" fill="#2b1a0e"/><circle cx="70" cy="64" r="3.5" fill="#2b1a0e"/><path d="M50 76 Q60 82 70 76" stroke="#2b1a0e" stroke-width="3" fill="none"/></svg>`;
  function start(r, st){
    R = r; S = st; r.st = {g: 50, p: 50, h: 50}; r.day = 0; r.days = r.len || 20; r.deck = gmShuffle(KD_ASK.slice());
    gbFrame(st, `<svg class="rc-scene" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="1440" height="420" fill="#5a2a3a"/>
      ${[160, 440, 1000, 1280].map(x => `<rect x="${x - 50}" y="40" width="100" height="220" rx="50" fill="#2b1a3a" stroke="#d4a64a" stroke-width="6"/><path d="M${x} 60 V240 M${x - 46} 150 H${x + 46}" stroke="#d4a64a" stroke-width="3"/>`).join('')}
      ${[300, 1140].map(x => `<path d="M${x - 40} 30 H${x + 40} V200 L${x} 230 L${x - 40} 200Z" fill="#b3263a" stroke="#d4a64a" stroke-width="4"/><path d="M${x - 12} 90 L${x} 70 L${x + 12} 90 L${x} 130Z" fill="#ffd34d"/>`).join('')}
      <path d="M620 250 V110 Q620 70 660 70 H780 Q820 70 820 110 V250" fill="#b3263a" stroke="#d4a64a" stroke-width="8"/><path d="M650 70 L670 30 L700 56 L720 20 L740 56 L770 30 L790 70" fill="#ffd34d" stroke="#a36a00" stroke-width="4"/>
      <rect x="600" y="240" width="240" height="40" rx="8" fill="#d4a64a"/><rect y="280" width="1440" height="140" fill="#7a3a2a"/><path d="M560 280 H880 L940 420 H500Z" fill="#c0392b"/><path d="M580 280 H860 L912 420 H528Z" fill="none" stroke="#ffd34d" stroke-width="4"/></svg>`, '← Leave the throne room', '');
    S.querySelector('#gbMain').innerHTML = `<div class="kd-stats" id="kdStats"></div><div class="kd-court"><div id="kdGuest"></div><div class="kd-talk rc-board"><div class="rc-bh"><span id="kdWho"></span><span id="kdDay"></span></div><p id="kdAsk"></p></div></div>` + gbPanel();
    next();
  }
  function stats(fx){ const r = R; S.querySelector('#kdStats').innerHTML = KD_STAT.map(([k, n, c]) => `<div class="kd-stat${r.st[k] <= 20 ? ' low' : ''}" style="--c:${c}"><b>${n}</b><span class="kd-bar"><i style="width:${r.st[k]}%"></i></span><em>${r.st[k]}${fx && fx[k] ? ` <small class="${fx[k] > 0 ? 'up' : 'dn'}">${fx[k] > 0 ? '+' : ''}${fx[k]}</small>` : ''}</em></div>`).join(''); }
  function next(){
    const r = R; if (r.done) return; r.day++; if (r.day > r.days){ finish(true); return; }
    // every fifth day something happens to the whole kingdom
    if (r.day > 1 && r.day % 5 === 1 && !r.evDay){ r.evDay = true; const e = gmShuffle([[{h: 12, g: 4}, 'burst', 'Harvest festival!', 'good', 'The crops came in. Everyone celebrates.'], [{g: -14, p: -8}, 'alert', 'A dragon attacks!', 'bad', 'It burned the treasury and scared people away.'], [{p: 10}, 'flag', 'Travellers arrive', 'good', 'New families settle in your kingdom.'], [{h: -10}, 'trap', 'A long winter', 'bad', 'Cold and gloomy. Spirits are low.'], [{g: 16}, 'coins', 'Gold in the river!', 'good', 'Lucky panners fill the treasury.']])[0];
      apply(e[0]); gmEvent(S, {icon: e[1], kicker: `Day ${r.day}`, title: e[2], tone: e[3], text: `${e[4]} ${fx(e[0])}`, ms: 2000, after: () => { r.day--; next(); }}); return; }
    r.evDay = false;
    if (!r.deck.length) r.deck = gmShuffle(KD_ASK.slice()); r.cur = r.deck.pop(); r.n = (r.n || 0) + 1; r.stage = 'q';
    S.querySelector('#kdGuest').innerHTML = person(r.n, r.cur[0]); S.querySelector('#kdWho').textContent = `The ${r.cur[0].toLowerCase()}`; S.querySelector('#kdDay').textContent = `Day ${r.day} of ${r.days}`;
    S.querySelector('#kdAsk').textContent = `“${r.cur[1]}”`; stats();
    gbAsk(r, S); S.querySelector('#gbTag').textContent = 'Your advisor asks first';
    gbFeed(S, 'Answer right and your advisor tells you what yes and no would do. Wrong, and you decide blind.');
  }
  const fx = e => Object.entries(e).filter(([, v]) => v).map(([k, v]) => `${KD_STAT.find(s => s[0] === k)[1]} ${v > 0 ? '+' : ''}${v}`).join(', ');
  function chips(e, show){ return show ? (Object.keys(e).filter(k => e[k]).length ? Object.entries(e).filter(([, v]) => v).map(([k, v]) => `<i class="${v > 0 ? 'up' : 'dn'}">${KD_STAT.find(s => s[0] === k)[1]} ${v > 0 ? '+' : ''}${v}</i>`).join('') : '<i>no change</i>') : '<i>?</i>'; }
  function answer(i){
    const r = R; if (r.locked || r.stage !== 'q') return; const ok = gbMark(r, S, i); r.stage = 'pick';
    gbFeed(S, gmFeedHtml(r.q, i) + (ok ? ' <b>Your advisor whispers what each choice would do.</b>' : ' <b>No advice this time: choose carefully.</b>'));
    gmLater(() => { S.querySelector('#gbTag').textContent = 'Your decision'; S.querySelector('#gbQt').textContent = `Do you say yes to the ${r.cur[0].toLowerCase()}?`;
      gzPick(S, `<button class="rc-a kd-yes" data-gb="y"><span class="rc-k">✓</span><span><b>Yes</b><span class="kd-fx">${chips(r.cur[2], ok)}</span></span></button><button class="rc-a kd-no" data-gb="n"><span class="rc-k">✗</span><span><b>No</b><span class="kd-fx">${chips(r.cur[3], ok)}</span></span></button>`); }, ok ? 900 : 2000);
  }
  function apply(e){ const r = R; Object.entries(e).forEach(([k, v]) => { r.st[k] = Math.max(0, Math.min(100, r.st[k] + v)); }); stats(e); }
  function act(a){
    const r = R; if (r.stage !== 'pick' || (a !== 'y' && a !== 'n')) return; r.stage = 'wait';
    const e = a === 'y' ? r.cur[2] : r.cur[3]; apply(e); gzPick(S, '');
    gbFeed(S, `You said <b>${a === 'y' ? 'yes' : 'no'}</b>. ${fx(e) || 'Nothing changed.'}`);
    const dead = KD_STAT.find(([k]) => r.st[k] <= 0);
    if (dead){ gmEvent(S, {icon: 'skull', title: {g: 'The treasury is empty!', p: 'Everyone has left!', h: 'The people revolt!'}[dead[0]], tone: 'bad', text: `${dead[1]} hit zero. Your reign is over.`, ms: 2200, after: () => finish(false)}); return; }
    const low = KD_STAT.find(([k]) => r.st[k] <= 15); if (low) gmToast(S, {icon: 'alert', html: `${low[1]} is getting dangerously low!`, tone: 'bad'});
    gmLater(next, 1300);
  }
  function finish(ok){
    const r = R; if (r.done) return; r.done = true; const days = ok ? r.days : r.day, prev = (GM.rec.kingdom || {}).best || 0;
    gmRec('kingdom', x => { x.best = Math.max(x.best || 0, days); });
    gbResult(S, r, {medal: ok ? '♛' : days, cls: ok ? 'p1' : 'p3', title: ok ? 'Long live the ruler!' : `Your reign lasted ${days} day${days === 1 ? '' : 's'}.`, sub: `Gold ${r.st.g} · People ${r.st.p} · Happiness ${r.st.h} · ${r.log.filter(l => l.ok).length} right out of ${r.log.length}${!ok ? ` · your best: ${Math.max(prev, days)} days` : ''}`, again: 'Rule again'});
  }
  return {start, act, answer, next(){}};
})();

/* =========================================================================================
   Bingo: a bingo hall. Your card is full of answers. The caller reads a question: tap its answer if it’s on your card,
   or say it’s not. Three other players have cards too. First to five in a row (or four, or three on a small card) wins.
   ========================================================================================= */
GB['bingo'] = (() => {
  let R, S;
  const lines = n => { const L = []; for (let i = 0; i < n; i++){ L.push([...Array(n)].map((_, j) => i * n + j)); L.push([...Array(n)].map((_, j) => j * n + i)); } L.push([...Array(n)].map((_, j) => j * n + j)); L.push([...Array(n)].map((_, j) => j * n + n - 1 - j)); return L; };
  const best = (marks, n) => Math.min(...lines(n).map(L => L.filter(k => !marks.has(k)).length));
  function start(r, st){
    R = r; S = st;
    const byA = new Map(); r.pool.forEach(q => { const a = gmPlain(q.ch[q.ok]); if (a.length <= 48 && !byA.has(normAns(a))) byA.set(normAns(a), {a, qs: []}); const e = byA.get(normAns(a)); if (e) e.qs.push(q); });
    const all = [...byA.values()]; r.n = all.length >= 26 ? 5 : all.length >= 18 ? 4 : 3; const cells = r.n * r.n - (r.n % 2 ? 1 : 0);
    gbFrame(st, `<svg class="rc-scene" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="1440" height="420" fill="#3a1f5c"/>${Array.from({length: 40}, (_, k) => `<circle cx="${(k * 97) % 1440}" cy="${(k * 53) % 200 + 10}" r="${3 + k % 4}" fill="#ffd34d" opacity="${.3 + (k % 5) / 10}"/>`).join('')}
      <g transform="translate(720 220)"><circle r="120" fill="#ffd34d" opacity=".15"/><circle r="92" fill="none" stroke="#c9a24a" stroke-width="10"/><circle r="92" fill="rgba(255,255,255,.12)"/>${[[-40, -20, '#e5383b'], [20, -40, '#3d7bf0'], [36, 20, '#3fbf6a'], [-20, 36, '#f0a500'], [0, 0, '#8b5cf6']].map(([x, y, c]) => `<g class="bn-ball" style="--x:${x}px;--y:${y}px"><circle cx="${x}" cy="${y}" r="22" fill="${c}"/><circle cx="${x}" cy="${y}" r="12" fill="#fff"/></g>`).join('')}<rect x="-40" y="90" width="80" height="80" fill="#c9a24a"/></g>
      <rect y="320" width="1440" height="100" fill="#2a1446"/><text x="720" y="380" text-anchor="middle" font-family="'Archivo Black', sans-serif" font-size="44" fill="#ffd34d" letter-spacing="14">BINGO</text></svg>`, '← Leave the hall', '');
    if (all.length < cells + 2){ gzNone(S, 'Bingo'); S.querySelector('#gbMain h2').textContent = 'Not enough different answers'; S.querySelector('#gbMain p').textContent = `Bingo needs at least ${cells + 2} different answers for a card. Pick more quizzes or terms on the start screen.`; r.done = true; return; }
    const card = n => { const pick = gmShuffle(all.slice(0, cells)), out = []; let k = 0; for (let i = 0; i < r.n * r.n; i++) out.push(r.n % 2 && i === (r.n * r.n - 1) / 2 ? null : pick[k++]); return out; };
    r.card = card(); r.marks = new Set(r.n % 2 ? [(r.n * r.n - 1) / 2] : []);
    r.ps = [{me: true, name: 'You'}, ...gmBots(3).map(b => ({...b}))]; r.ps.forEach((p, k) => { if (k){ p.card = card(); p.marks = new Set(r.n % 2 ? [(r.n * r.n - 1) / 2] : []); } });
    // calls: every answer, in a random order, with one of its questions
    r.calls = gmShuffle(all).map(e => ({e, q: e.qs[0]})); r.ci = -1;
    S.querySelector('#gbMain').innerHTML = `<div class="bn-wrap"><div class="bn-caller rc-board"><div class="rc-bh"><span id="bnN"></span><span class="rc-timer" id="gbTimer"></span></div><p id="gbQt"></p></div>
      <div class="bn-card" id="bnCard" style="--n:${r.n}"></div><div class="bn-btns"><button class="rc-back" data-gb="none">Not on my card</button></div>
      <div class="bn-others" id="bnOthers"></div></div><div class="rc-foot"><div class="rc-meter" id="gbMeter"></div><div class="rc-feed" id="gbFeed">Tap the answer if it’s on your card, or press Not on my card. A wrong tap costs you the call.</div></div>`;
    draw(); gmLater(call, 900);
    gmEvery(() => { if (R.done || R.stage !== 'call') return; const left = Math.max(0, R.wind - (Date.now() - R.qAt) / 1000), t = S.querySelector('#gbTimer'); if (t) t.innerHTML = `<i style="--w:${left / R.wind * 100}%"></i>${Math.ceil(left)}s`; if (!left) resolve(null); }, 200);
  }
  function draw(){
    const r = R, n = r.n;
    S.querySelector('#bnCard').innerHTML = ['B', 'I', 'N', 'G', 'O'].slice(0, n).map(c => `<span class="bn-h">${n === 5 ? c : ''}</span>`).join('') + r.card.map((e, k) => e ? `<button class="bn-c${r.marks.has(k) ? ' on' : ''}${r.win && r.win.includes(k) ? ' win' : ''}" data-gb="c${k}">${qInline(e.a)}</button>` : `<span class="bn-c on free">FREE</span>`).join('');
    S.querySelector('#bnOthers').innerHTML = r.ps.slice(1).map(p => { const left = best(p.marks, n); return `<div class="bn-o"><button data-bot="${p.w}" class="gm-avb">${avatar(p.b, 'gm-av')}</button><b>${esc(p.name)}</b><span class="bn-mini" style="--n:${n}">${p.card.map((e, k) => `<i class="${p.marks.has(k) ? 'on' : ''}"></i>`).join('')}</span><small>${left === 1 ? '<b class="rc-bad">1 away!</b>' : `${left} away`}</small></div>`; }).join('');
    gbMeter(S, `<span>You’re</span><b class="gb-big">${best(r.marks, n)}</b><span>away</span>`);
  }
  function call(){
    const r = R; if (r.done) return; r.ci++;
    if (r.ci >= r.calls.length){ finish(null); return; }
    const c = r.calls[r.ci]; r.q = c.q; gmSeen(c.q); r.qAt = Date.now(); r.wind = 12; r.stage = 'call';
    S.querySelector('#bnN').textContent = `Call ${r.ci + 1}`; S.querySelector('#gbQt').innerHTML = qInline(c.q.q);
    S.querySelectorAll('.bn-c').forEach(b => b.classList.remove('miss', 'bad'));
    // the other players daub their cards in their own time
    r.ps.slice(1).forEach(p => { const k = p.card.findIndex(e => e === c.e); if (k >= 0 && Math.random() < p.acc) gmLater(() => { if (r.done || r.ci !== r.calls.indexOf(c)) return; p.marks.add(k); draw(); check(p); }, Math.min(9000, gmBotDelay(p) * .8)); });
  }
  function act(a){
    const r = R; if (r.done || r.stage !== 'call') return;
    if (a === 'none') resolve(-1);
    else if (a[0] === 'c'){ const k = +a.slice(1); if (r.marks.has(k)) return; resolve(k); }
  }
  // k: a cell you tapped, -1 for "not on my card", null when time ran out
  function resolve(k){
    const r = R, c = r.calls[r.ci], at = r.card.findIndex(e => e === c.e), q = c.q; r.stage = 'wait';
    const ok = k === -1 ? at < 0 : k != null && k === at;
    if (at >= 0 || k != null){ const pick = ok ? q.ok : k != null && k >= 0 ? q.ch.findIndex(x => normAns(gmPlain(x)) === normAns(r.card[k].a)) : -1; gmRecord(q, pick === q.ok && !ok ? -1 : pick); }
    if (ok && at >= 0){ r.marks.add(at); draw(); gbFeed(S, `<b class="rc-good">Daub!</b> ${qInline(c.e.a)} is on your card.`); }
    else if (ok){ gbFeed(S, `<b class="rc-good">Right, it’s not on your card.</b> The answer was ${qInline(c.e.a)}.`); }
    else { if (k != null && k >= 0){ const b = S.querySelector(`[data-gb="c${k}"]`); if (b) b.classList.add('bad'); }
      if (at >= 0){ const b = S.querySelector(`[data-gb="c${at}"]`); if (b) b.classList.add('miss'); }
      gbFeed(S, `<b class="rc-bad">${k == null ? 'Time’s up.' : 'Not quite.'}</b> The answer was <b>${qInline(c.e.a)}</b>${at >= 0 ? ', and it was on your card.' : ', which isn’t on your card.'}${q.review ? ` <span class="gm-rev">Review: ${qInline(q.review)}</span>` : ''}`); }
    if (check(r.ps[0])) return;
    gmLater(() => { if (!r.done) call(); }, ok ? 1300 : 2600);
  }
  function check(p){
    const r = R; if (r.done) return true; const marks = p.me ? r.marks : p.marks, L = lines(r.n).find(L => L.every(k => marks.has(k))); if (!L) return false;
    r.done = true; r.stage = 'over'; if (p.me){ r.win = L; draw(); }
    gmEvent(S, p.me ? {icon: 'burst', title: 'BINGO!', tone: 'good', big: true, text: 'A full line. You win!', ms: 1800} : {icon: 'alert', kicker: esc(p.name), title: 'BINGO!', tone: 'bad', text: `${esc(p.name)} completed a line first.`, ms: 1800});
    gmLater(() => finish(p), 2000); return true;
  }
  function finish(w){
    const r = R; r.done = true; const left = p => best(p.me ? r.marks : p.marks, r.n);
    const order = [...(w ? [w] : []), ...r.ps.filter(p => p !== w).sort((a, b) => left(a) - left(b))], place = order.indexOf(r.ps[0]) + 1;
    gmRec('bingo', x => { if (w && w.me) x.wins = (x.wins || 0) + 1; });
    gbResult(S, r, {medal: w && w.me ? '★' : gmOrd(place), cls: 'p' + place, title: w ? (w.me ? 'Bingo! You won!' : `${esc(w.name)} got bingo.`) : 'All the calls are done: no bingo.', sub: `${r.log.filter(l => l.ok).length} right out of ${r.log.length} calls`, list: order.map((p, j) => ({...p, rank: j + 1, note: p === w ? 'BINGO' : `${left(p)} away`})), again: 'New cards'});
  }
  return {start, act, answer(){}, next(){}};
})();

/* =========================================================================================
   Factory: a factory floor. Right answers earn cash; spend it on workers who earn money every second. Glitches happen
   (outages, raccoons, rush hours), and each one gets its own warning. Make as much as you can before the shift ends.
   ========================================================================================= */
const FC_W = [['Intern', 1, 15, '#9fc4e4'], ['Clerk', 3, 50, '#3d7bf0'], ['Welder', 7, 130, '#f0a500'], ['Engineer', 15, 300, '#3fbf6a'], ['Robot', 35, 750, '#8b5cf6'], ['Golden goose', 90, 2000, '#ffc21a']];
GB['factory'] = (() => {
  let R, S;
  const worker = (w, lv) => `<svg viewBox="0 0 80 90" class="fy-w"><rect x="14" y="40" width="52" height="40" rx="10" fill="${w[3]}" stroke="#1b1d24" stroke-width="3"/>${w[0] === 'Robot' ? '<rect x="18" y="8" width="44" height="34" rx="6" fill="#c9ccd2" stroke="#1b1d24" stroke-width="3"/><circle cx="31" cy="24" r="5" fill="#3fff7a"/><circle cx="49" cy="24" r="5" fill="#3fff7a"/><path d="M40 8 V0" stroke="#1b1d24" stroke-width="3"/>' : w[0] === 'Golden goose' ? '<ellipse cx="40" cy="24" rx="20" ry="18" fill="#ffd34d" stroke="#1b1d24" stroke-width="3"/><path d="M58 24 L72 28 L58 32Z" fill="#f08a00" stroke="#1b1d24" stroke-width="2"/><circle cx="46" cy="20" r="3" fill="#1b1d24"/>' : `<circle cx="40" cy="24" r="17" fill="#f2c9a0" stroke="#1b1d24" stroke-width="3"/><path d="M22 20 Q40 0 58 20 Z" fill="#ffd34d" stroke="#1b1d24" stroke-width="3"/><circle cx="34" cy="26" r="2.5" fill="#1b1d24"/><circle cx="46" cy="26" r="2.5" fill="#1b1d24"/>`}<text x="40" y="70" text-anchor="middle" font-family="Archivo Black,sans-serif" font-size="14" fill="#fff">${lv > 1 ? 'Lv' + lv : ''}</text></svg>`;
  function start(r, st){
    R = r; S = st; r.cash = 0; r.made = 0; r.ws = []; r.end = Date.now() + (r.len || 5) * 60000; r.mult = 1; r.multEnd = 0; r.glitchAt = Date.now() + gbRand(25, 35) * 1000;
    gbFrame(st, `<svg class="rc-scene" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="1440" height="420" fill="#4a5260"/>
      ${Array.from({length: 8}, (_, k) => `<path d="M${k * 190} 120 V40 L${k * 190 + 95} 80 L${k * 190 + 190} 40 V120" fill="#5b6472" stroke="#3a404b" stroke-width="4"/>`).join('')}<rect y="120" width="1440" height="10" fill="#ffc21a"/>
      ${[200, 620, 1040].map(x => `<g transform="translate(${x} 150)"><rect width="200" height="110" rx="8" fill="#6b7482" stroke="#2b3038" stroke-width="5"/><circle cx="50" cy="55" r="30" fill="#3a404b"/><g><path d="M50 25 V85 M20 55 H80 M29 34 L71 76 M71 34 L29 76" stroke="#ffc21a" stroke-width="8"/></g><rect x="100" y="25" width="80" height="20" fill="#3fbf6a"/><rect x="100" y="60" width="50" height="20" fill="#e5383b"/></g>`).join('')}
      <rect y="300" width="1440" height="40" fill="#2b3038"/><g class="fy-belt">${Array.from({length: 40}, (_, k) => `<rect x="${k * 40}" y="306" width="20" height="28" fill="#3a404b"/>`).join('')}</g>${[100, 400, 820, 1200].map(x => `<rect class="fy-box" x="${x}" y="276" width="40" height="30" fill="#c98a4b" stroke="#7a4a24" stroke-width="3"/>`).join('')}
      <rect y="340" width="1440" height="80" fill="#3a404b"/><path d="M0 340 H1440" stroke="#ffc21a" stroke-width="8" stroke-dasharray="40 30"/></svg>`, '← Clock out', gbChip('$0', 'cash') + gbChip('$0/s', 'income') + gbChip('', 'left'));
    S.querySelector('#gbMain').innerHTML = `<div class="fy-floor" id="fcFloor"></div>` + gbPanel();
    draw(); gbAsk(r, S); gbFeed(S, 'Answer right to earn cash, then hire workers. They earn money every second.');
    gmEvery(tick, 1000); gmEvery(chips, 250);
  }
  const rate = () => R.ws.reduce((n, w) => n + FC_W[w.t][1] * w.lv, 0);
  const on = () => Date.now() < R.multEnd ? R.mult : 1;
  function chips(){ const r = R; if (r.done) return; const left = Math.max(0, (r.end - Date.now()) / 1000);
    S.querySelector('#gbChips').innerHTML = gbChip('$' + Math.floor(r.cash).toLocaleString(), 'cash') + gbChip(`$${Math.round(rate() * on()).toLocaleString()}/s${on() !== 1 ? (on() > 1 ? ' ⚡' : ' ⏸') : ''}`, 'income') + gbChip(gmClock(left), 'left'); if (!left) finish(); }
  function draw(){ const r = R;
    S.querySelector('#fcFloor').innerHTML = Array.from({length: 10}, (_, k) => { const w = r.ws[k]; return w ? `<div class="fy-slot on" data-k="${k}">${worker(FC_W[w.t], w.lv)}<b>${FC_W[w.t][0]}</b><small>$${FC_W[w.t][1] * w.lv}/s</small></div>` : '<div class="fy-slot"><span>Empty</span></div>'; }).join('');
    gbMeter(S, `<span>Earned</span><b class="gb-big">$${Math.floor(r.made).toLocaleString()}</b>`); }
  function tick(){
    const r = R; if (r.done) return; const g = rate() * on(); r.cash += g; r.made += g;
    if (g) S.querySelectorAll('.fy-slot.on').forEach((el, k) => { if (k % 2 === Math.floor(Date.now() / 1000) % 2){ const w = r.ws[+el.dataset.k]; el.insertAdjacentHTML('beforeend', `<em class="fy-pop">+$${Math.round(FC_W[w.t][1] * w.lv * on() * 2)}</em>`); setTimeout(() => el.querySelector('.fy-pop')?.remove(), 900); } });
    if (Date.now() > r.glitchAt && r.ws.length) glitch();
  }
  function glitch(){
    const r = R; r.glitchAt = Date.now() + gbRand(30, 45) * 1000;
    const all = [
      () => { r.mult = 0; r.multEnd = Date.now() + 10000; return {icon: 'alert', title: 'Power outage!', tone: 'bad', text: 'The machines stop for 10 seconds.'}; },
      () => { r.mult = 2; r.multEnd = Date.now() + 15000; return {icon: 'burst', title: 'Rush order!', tone: 'good', text: 'Double income for 15 seconds!'}; },
      () => { const g = Math.round(r.cash * .2); r.cash -= g; return {icon: 'hand', title: 'Raccoon raid!', tone: 'bad', text: `A raccoon got into the safe: <b>−$${g.toLocaleString()}</b>.`}; },
      () => { r.mult = .5; r.multEnd = Date.now() + 15000; return {icon: 'trap', title: 'Lunch break', tone: 'info', text: 'Half income for 15 seconds.'}; },
      () => { const g = Math.round(rate() * 20); r.cash += g; r.made += g; return {icon: 'coins', title: 'Big contract!', tone: 'good', text: `A client pays up front: <b>+$${g.toLocaleString()}</b>.`}; }];
    gmEvent(S, {kicker: 'Factory glitch', ...all[Math.floor(Math.random() * all.length)](), ms: 2000}); draw();
  }
  function answer(i){
    const r = R; if (r.locked || r.stage === 'shop') return; const ok = gbMark(r, S, i);
    if (!ok){ gbFeed(S, gmFeedHtml(r.q, i) + ' No cash this time.'); gbNext(S); return; }
    const g = Math.max(20, Math.round(rate() * 8)); r.cash += g; r.made += g; draw();
    gbFeed(S, gmFeedHtml(r.q, i) + ` <b>+$${g.toLocaleString()}</b>`); gmLater(shop, 900);
  }
  function shop(){
    const r = R; if (r.done) return; r.stage = 'shop'; const top = Math.min(FC_W.length - 1, Math.floor(Math.log2(1 + r.made / 40)));
    // three offers: hire workers you can nearly afford, or level up one you have
    const offers = []; const ts = gmShuffle([...Array(top + 1).keys()]).slice(0, 2); ts.forEach(t => offers.push({t, cost: FC_W[t][2]}));
    if (r.ws.length){ const k = Math.floor(Math.random() * r.ws.length), w = r.ws[k]; offers.push({up: k, cost: Math.round(FC_W[w.t][2] * w.lv * 1.5)}); } else offers.push({t: 0, cost: FC_W[0][2]});
    r.offers = offers; S.querySelector('#gbTag').textContent = 'Hiring'; S.querySelector('#gbQt').textContent = `You have $${Math.floor(r.cash).toLocaleString()}. Hire someone?`;
    gzPick(S, offers.map((o, k) => { const full = o.up == null && r.ws.length >= 10, can = r.cash >= o.cost && !full, w = FC_W[o.up != null ? r.ws[o.up].t : o.t];
      return `<button class="rc-a fy-offer" data-gb="o${k}" ${can ? '' : 'disabled'}><span class="fy-oi">${worker(w, o.up != null ? r.ws[o.up].lv + 1 : 1)}</span><span><b>${o.up != null ? `Level up ${w[0]}` : `Hire ${w[0]}`}</b><small>${o.up != null ? `$${w[1] * r.ws[o.up].lv}/s → $${w[1] * (r.ws[o.up].lv + 1)}/s` : `$${w[1]}/s`} · costs $${o.cost.toLocaleString()}${full ? ' · floor full' : ''}</small></span></button>`; }).join('') + '<button class="rc-next" data-gb="skip">Save my cash →</button>');
  }
  function act(a){
    const r = R; if (r.done || r.stage !== 'shop') return;
    if (a[0] === 'o'){ const o = r.offers[+a.slice(1)]; if (!o || r.cash < o.cost) return; r.cash -= o.cost;
      if (o.up != null){ r.ws[o.up].lv++; gbFeed(S, `<b>${FC_W[r.ws[o.up].t][0]} leveled up!</b>`); } else { r.ws.push({t: o.t, lv: 1}); gbFeed(S, `<b>You hired a ${FC_W[o.t][0].toLowerCase()}!</b>`); if (o.t >= 4) gmEvent(S, {icon: 'burst', title: `${FC_W[o.t][0]} hired!`, tone: 'gold', text: `+$${FC_W[o.t][1]} every second.`, ms: 1300}); } }
    r.stage = 'q'; draw(); gbAsk(r, S);
  }
  function finish(){
    const r = R; if (r.done) return; r.done = true; const m = Math.floor(r.made), prev = (GM.rec.factory || {}).best || 0;
    gmRec('factory', x => { x.best = Math.max(x.best || 0, m); });
    gbResult(S, r, {medal: '$', cls: m > prev ? 'p1' : '', title: m > prev ? 'Record profits!' : `You made $${m.toLocaleString()}`, sub: `${r.ws.length} worker${r.ws.length === 1 ? '' : 's'} · $${rate()}/s at closing · your best: $${Math.max(prev, m).toLocaleString()}`, again: 'Next shift'});
  }
  return {start, act, answer, next(){ if (R.stage !== 'shop') gbAsk(R, S); }};
})();

/* =========================================================================================
   Crossword: the puzzle page of a newspaper on a café table. Built from your terms and short answers; the meanings
   are the clues. Tap a square (tap again to turn), type or use the keys. Reveal a letter if you’re stuck.
   ========================================================================================= */
function cwBuild(words){
  // place long words first, each crossing one already on the grid; keep the best of a few tries
  let best = null;
  for (let tries = 0; tries < 12; tries++){
    const ws = (tries ? gmShuffle(words) : words.slice()).sort((a, b) => b.a.length - a.a.length + (tries ? (Math.random() - .5) * 4 : 0)), cells = new Map(), placed = [];
    const at = (x, y) => cells.get(x + ',' + y);
    const fits = (w, x, y, d) => { let cross = 0; const dx = d ? 0 : 1, dy = d ? 1 : 0;
      if (at(x - dx, y - dy) || at(x + dx * w.length, y + dy * w.length)) return -1;
      for (let i = 0; i < w.length; i++){ const cx = x + dx * i, cy = y + dy * i, c = at(cx, cy);
        if (c){ if (c !== w[i]) return -1; cross++; }
        else if (at(cx + dy, cy + dx) || at(cx - dy, cy - dx)) return -1; }
      return cross; };
    const put = (e, x, y, d) => { for (let i = 0; i < e.a.length; i++) cells.set((x + (d ? 0 : i)) + ',' + (y + (d ? i : 0)), e.a[i]); placed.push({...e, x, y, d}); };
    put(ws[0], 0, 0, 0);
    ws.slice(1).forEach(e => { if (placed.length >= 10) return; let opt = null;
      placed.forEach(p => { for (let i = 0; i < p.a.length; i++) for (let j = 0; j < e.a.length; j++){ if (p.a[i] !== e.a[j]) continue;
        const d = p.d ? 0 : 1, x = p.d ? p.x - j : p.x + i, y = p.d ? p.y + i : p.y - j, c = fits(e.a, x, y, d); if (c > 0 && (!opt || c > opt.c)) opt = {x, y, d, c}; } });
      if (opt) put(e, opt.x, opt.y, opt.d); });
    if (!best || placed.length > best.length) best = placed;
  }
  const mx = Math.min(...best.map(p => p.x)), my = Math.min(...best.map(p => p.y));
  best.forEach(p => { p.x -= mx; p.y -= my; });
  return best;
}
GB['crossword'] = (() => {
  let R, S;
  function start(r, st){
    R = r; S = st;
    const words = gzWords(r).map(w => ({...w, a: w.word.toUpperCase().replace(/[^A-Z]/g, '')})).filter(w => w.a.length >= 3 && w.a.length <= 13);
    gbFrame(st, `<svg class="rc-scene" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="1440" height="420" fill="#6b4a33"/><rect width="1440" height="420" fill="url(#cwWood)"/><defs><pattern id="cwWood" width="300" height="40" patternUnits="userSpaceOnUse"><path d="M0 20 Q150 10 300 20" stroke="#5e3f2a" stroke-width="3" fill="none"/></pattern></defs>
      <g transform="translate(1180 120)"><ellipse rx="90" ry="28" fill="#f4f0e6"/><path d="M-50 -10 Q-50 60 0 60 Q50 60 50 -10Z" fill="#fff" stroke="#ddd" stroke-width="3"/><ellipse cy="-10" rx="50" ry="14" fill="#6b3a1a"/><path d="M50 4 Q76 6 70 28 Q64 44 46 38" stroke="#fff" stroke-width="10" fill="none"/></g>
      <g transform="translate(150 150) rotate(-12)"><rect width="200" height="130" fill="#f3ead2"/><path d="M14 20 H186 M14 40 H150 M14 60 H180 M14 80 H120" stroke="#b8a888" stroke-width="5"/></g></svg>`, '← Fold the newspaper', gbChip('0:00', 'time'));
    S.querySelector('.rc-top').classList.add('cw-top');
    const P = words.length >= 3 ? cwBuild(words) : [];
    if (P.length < 3){ gzNone(S, 'Crossword'); r.done = true; return; }
    P.forEach(p => gmSeen(p.q));
    // number the starting squares, top to bottom, left to right
    const starts = [...new Set(P.map(p => p.y * 100 + p.x))].sort((a, b) => a - b); P.forEach(p => { p.n = starts.indexOf(p.y * 100 + p.x) + 1; p.got = ''; p.bad = 0; p.rev = 0; p.done = false; });
    r.P = P; r.W = Math.max(...P.map(p => p.x + (p.d ? 1 : p.a.length))); r.H = Math.max(...P.map(p => p.y + (p.d ? p.a.length : 1)));
    r.grid = {}; P.forEach(p => { for (let i = 0; i < p.a.length; i++){ const k = (p.x + (p.d ? 0 : i)) + ',' + (p.y + (p.d ? i : 0)); r.grid[k] = r.grid[k] || {a: p.a[i], v: ''}; } });
    r.sel = P[0]; r.ci = 0; r.reveals = 0;
    S.querySelector('#gbMain').innerHTML = `<div class="cw-paper"><div class="cw-mast"><b>The Daily Study</b><span>Puzzle page</span></div><div class="cw-body"><div class="cw-grid" id="cwGrid" style="--w:${r.W};--h:${r.H}"></div><div class="cw-clues" id="cwClues"></div></div></div>
      <div class="cw-cur rc-board" id="cwCur"></div><div class="fh-keys cw-keys" id="cwKeys"></div><div class="ws-btns"><button class="rc-back" data-gb="rev">Reveal a letter</button><button class="rc-back" data-gb="dir">Switch across / down</button></div>
      <div class="rc-foot"><div class="rc-meter" id="gbMeter"></div><div class="rc-feed" id="gbFeed">Tap a square or a clue, then type or use the keys. A word turns green when it’s right.</div></div>`;
    S.querySelector('#cwKeys').innerHTML = 'QWERTYUIOP ASDFGHJKL ZXCVBNM⌫'.split(' ').map(row => `<div>${[...row].map(c => `<button class="fh-k" data-gb="k${c}">${c}</button>`).join('')}</div>`).join('');
    draw(); gmEvery(() => { if (!R.done) S.querySelector('#gbChips').innerHTML = gbChip(gmClock((Date.now() - R.t0) / 1000), 'time'); }, 250);
  }
  const cellOf = (p, i) => [p.x + (p.d ? 0 : i), p.y + (p.d ? i : 0)];
  function draw(){
    const r = R, on = new Set(r.sel.a.split('').map((_, i) => cellOf(r.sel, i).join(','))), cur = cellOf(r.sel, r.ci).join(','), num = {};
    r.P.forEach(p => num[p.x + ',' + p.y] = p.n);
    let h = ''; for (let y = 0; y < r.H; y++) for (let x = 0; x < r.W; x++){ const k = x + ',' + y, c = r.grid[k];
      h += c ? `<button class="cw-c${on.has(k) ? ' on' : ''}${k === cur ? ' cur' : ''}${c.ok ? ' ok' : ''}${c.rev ? ' rev' : ''}" data-gb="g${x}_${y}">${num[k] ? `<small>${num[k]}</small>` : ''}${c.v}</button>` : '<span class="cw-x"></span>'; }
    S.querySelector('#cwGrid').innerHTML = h;
    S.querySelector('#cwClues').innerHTML = [['Across', 0], ['Down', 1]].map(([t, d]) => { const ps = r.P.filter(p => p.d === d).sort((a, b) => a.n - b.n); return ps.length ? `<b>${t}</b>${ps.map(p => `<button class="cw-cl${p === r.sel ? ' on' : ''}${p.done ? ' ok' : ''}" data-gb="w${r.P.indexOf(p)}"><i>${p.n}</i>${esc(p.clue)} <em>(${p.a.length})</em></button>`).join('')}` : ''; }).join('');
    S.querySelector('#cwCur').innerHTML = `<div class="rc-bh"><span>${r.sel.n} ${r.sel.d ? 'down' : 'across'}</span><span>${r.sel.a.length} letters</span></div><p>${esc(r.sel.clue)}</p>`;
    gbMeter(S, `<span>Words</span><b class="gb-big">${r.P.filter(p => p.done).length}</b><span>of ${r.P.length}</span>`);
  }
  function choose(p, i){ R.sel = p; R.ci = i != null ? i : Math.max(0, p.a.split('').findIndex((_, j) => !R.grid[cellOf(p, j).join(',')].v)); draw(); }
  function type(ch){
    const r = R, p = r.sel; if (r.done) return;
    if (ch === '⌫'){ let k = cellOf(p, r.ci).join(','); if (!r.grid[k].v || r.grid[k].ok) r.ci = Math.max(0, r.ci - 1); k = cellOf(p, r.ci).join(','); if (!r.grid[k].ok) r.grid[k].v = ''; draw(); return; }
    const k = cellOf(p, r.ci).join(','); if (!r.grid[k].ok) r.grid[k].v = ch;
    if (r.ci < p.a.length - 1) r.ci++; checkAll(); draw();
  }
  function checkAll(){
    const r = R; r.P.forEach(p => { if (p.done) return; const got = p.a.split('').map((_, i) => r.grid[cellOf(p, i).join(',')].v).join('');
      if (!p.a.split('').every((_, i) => r.grid[cellOf(p, i).join(',')].v)) return;
      if (got === p.a){ p.done = true; p.a.split('').forEach((_, i) => r.grid[cellOf(p, i).join(',')].ok = true); gzRecord(p, !p.bad && !p.rev); gbFeed(S, `<b class="rc-good">${esc(p.word)}!</b>`);
        const nx = r.P.find(q => !q.done); if (nx && p === r.sel) choose(nx); }
      else if (p === r.sel && got.length === p.a.length && p.a.split('').every((_, i) => r.grid[cellOf(p, i).join(',')].v)){ if (!p.bad) p.bad = 1; gbFeed(S, 'Something in that word isn’t right yet.'); const g = S.querySelector('#cwGrid'); g.classList.remove('shake'); void g.offsetWidth; g.classList.add('shake'); } });
    if (r.P.every(p => p.done)) gmLater(finish, 700);
  }
  function act(a){
    const r = R; if (r.done) return;
    if (a[0] === 'k') type(a.slice(1));
    else if (a[0] === 'w') choose(r.P[+a.slice(1)]);
    else if (a[0] === 'g'){ const [x, y] = a.slice(1).split('_').map(Number), hits = r.P.filter(p => p.d ? p.x === x && y >= p.y && y < p.y + p.a.length : p.y === y && x >= p.x && x < p.x + p.a.length);
      const same = hits.includes(r.sel) && cellOf(r.sel, r.ci).join(',') === x + ',' + y, p = same && hits.length > 1 ? hits.find(q => q !== r.sel) : hits.includes(r.sel) ? r.sel : hits[0];
      choose(p, p.d ? y - p.y : x - p.x); }
    else if (a === 'dir'){ const [x, y] = cellOf(r.sel, r.ci), o = r.P.find(p => p !== r.sel && (p.d ? p.x === x && y >= p.y && y < p.y + p.a.length : p.y === y && x >= p.x && x < p.x + p.a.length)); if (o) choose(o, o.d ? y - o.y : x - o.x); }
    else if (a === 'rev'){ const p = r.sel, i = p.a.split('').findIndex((_, j) => { const c = r.grid[cellOf(p, j).join(',')]; return c.v !== c.a; }); if (i < 0) return;
      const c = r.grid[cellOf(p, i).join(',')]; c.v = c.a; c.rev = true; p.rev++; r.reveals++; r.ci = Math.min(p.a.length - 1, i + 1); checkAll(); draw(); }
  }
  document.addEventListener('keydown', e => { if (!GMR || GMR.id !== 'crossword' || !R || R.done || !R.P || e.target.closest('input, textarea, .calc')) return;
    const k = e.key.toUpperCase(); if (/^[A-Z]$/.test(k)){ e.preventDefault(); type(k); } else if (e.key === 'Backspace'){ e.preventDefault(); type('⌫'); } else if (e.key === ' ' || e.key === 'Tab'){ e.preventDefault(); act('dir'); }
    else if (e.key === 'ArrowRight' || e.key === 'ArrowDown'){ e.preventDefault(); R.ci = Math.min(R.sel.a.length - 1, R.ci + 1); draw(); } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp'){ e.preventDefault(); R.ci = Math.max(0, R.ci - 1); draw(); } });
  function finish(){
    const r = R; if (r.done) return; r.done = true; const t = Math.round((Date.now() - r.t0) / 1000), prev = (GM.rec.crossword || {}).best;
    gmRec('crossword', x => { if (!r.reveals) x.best = x.best ? Math.min(x.best, t) : t; });
    gmEvent(S, {icon: 'burst', title: 'Solved!', tone: 'good', text: `The whole grid in ${gmClock(t)}.`, ms: 1400});
    gbResult(S, r, {medal: gmClock(t), cls: !r.reveals && (!prev || t < prev) ? 'p1' : '', title: r.reveals ? 'Puzzle solved (with help)' : !prev || t < prev ? 'Fastest solve yet!' : 'Puzzle solved!', sub: `${r.P.length} words · ${r.reveals} letter${r.reveals === 1 ? '' : 's'} revealed${prev ? ` · your best: ${gmClock(prev)}` : ''}`, again: 'New puzzle'});
  }
  return {start, act, answer(){}, next(){}};
})();

/* =========================================================================================
   Sort it: a mailroom. Envelopes slide down the chute, each with a term or answer on it. Drop it in the right slot:
   the section or quiz it belongs to. Faster and faster as you go.
   ========================================================================================= */
GB['sort-it'] = (() => {
  let R, S;
  function start(r, st){
    R = r; S = st;
    const by = {}; r.pool.forEach(q => { const g = q.card ? (q.card.h ? gmPlain(q.card.h) : '') : gmPlain(q.tag || ''), t = q.card ? gmPlain(q.card.q) : gmPlain(q.ch[q.ok]); if (!g || t.length > 70) return; (by[g] = by[g] || new Map()).set(normAns(t), {t, q}); });
    let gs = Object.entries(by).map(([g, m]) => ({g, items: [...m.values()]})).filter(x => x.items.length >= 2).sort((a, b) => b.items.length - a.items.length).slice(0, 4);
    gbFrame(st, `<svg class="rc-scene" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="1440" height="420" fill="#d9c7a3"/>
      ${Array.from({length: 6}, (_, c) => Array.from({length: 4}, (_, rr) => `<rect x="${60 + c * 60}" y="${40 + rr * 60}" width="52" height="52" fill="#a8723f" stroke="#6e3d18" stroke-width="3"/><rect x="${66 + c * 60}" y="${70 + rr * 60}" width="40" height="${(c + rr) % 3 ? 16 : 0}" fill="#fff"/>`).join('')).join('')}
      ${Array.from({length: 6}, (_, c) => Array.from({length: 4}, (_, rr) => `<rect x="${1020 + c * 60}" y="${40 + rr * 60}" width="52" height="52" fill="#a8723f" stroke="#6e3d18" stroke-width="3"/><rect x="${1026 + c * 60}" y="${70 + rr * 60}" width="40" height="${(c * rr) % 3 ? 16 : 0}" fill="#f6e2b4"/>`).join('')).join('')}
      <path d="M620 0 H820 L780 300 H660Z" fill="#9aa3ad" stroke="#5b616b" stroke-width="6"/><path d="M640 0 L676 300 M800 0 L764 300" stroke="#c9ccd2" stroke-width="4"/><rect y="330" width="1440" height="90" fill="#8a6a3a"/></svg>`, '← Leave the mailroom', gbChip(0, 'sorted'));
    if (gs.length < 2){ gzNone(S, 'Sort it'); S.querySelector('#gbMain h2').textContent = 'Nothing to sort yet'; S.querySelector('#gbMain p').textContent = 'Sort it needs at least two groups: guide sections with glossary terms in them, or two or more quizzes. Pick more on the start screen.'; r.done = true; return; }
    const at = new Map(r.pool.map((q, i) => [q, i]));
    r.gs = gs; r.items = gmShuffle(gs.flatMap((x, k) => x.items.map(it => ({...it, k}))).sort((a, b) => at.get(a.q) - at.get(b.q)).slice(0, r.len || 16)); r.ii = -1; r.right = 0; r.speed = 9;
    S.querySelector('#gbMain').innerHTML = `<div class="so-chute"><div class="so-env" id="soEnv"></div></div><div class="so-bins" style="--n:${gs.length}">${gs.map((x, k) => `<button class="so-bin" data-gb="b${k}"><span class="so-slot"></span><b>${esc(x.g)}</b><small>${k + 1}</small></button>`).join('')}</div>
      <div class="rc-foot"><div class="rc-meter" id="gbMeter"></div><div class="rc-feed" id="gbFeed">Tap the right slot before the envelope reaches the bottom.</div></div>`;
    next();
    gmEvery(() => { const r = R; if (r.done || r.stage !== 'fall') return; const f = (Date.now() - r.at) / 1000 / r.speed; const e = S.querySelector('#soEnv'); if (e) e.style.setProperty('--f', Math.min(1, f)); if (f >= 1) drop(null); }, 50);
  }
  function next(){
    const r = R; if (r.done) return; r.ii++; if (r.ii >= r.items.length){ finish(); return; }
    const it = r.items[r.ii]; gmSeen(it.q); r.stage = 'fall'; r.at = Date.now(); r.speed = Math.max(4, 9 - r.ii * .35);
    const e = S.querySelector('#soEnv'); e.className = 'so-env'; e.style.setProperty('--f', 0); e.innerHTML = `<span class="so-stamp"></span>${qInline(it.t)}`;
    gbMeter(S, `<span>Envelope</span><b class="gb-big">${r.ii + 1}</b><span>of ${r.items.length}</span>`);
  }
  function drop(k){
    const r = R, it = r.items[r.ii], ok = k === it.k; r.stage = 'wait';
    r.log.push({q: {q: `Which group does “${it.t}” belong to?`, ch: r.gs.map(x => x.g), ok: it.k, review: it.q.review || '', tag: 'Sort it'}, pick: k == null ? -1 : k, ok});
    const e = S.querySelector('#soEnv'); e.classList.add(ok ? 'in' : 'bad');
    const b = S.querySelector(`[data-gb="b${it.k}"]`); b.classList.add('right'); if (!ok && k != null) S.querySelector(`[data-gb="b${k}"]`).classList.add('wrong');
    if (ok){ r.right++; gbFeed(S, `<b class="rc-good">Sorted!</b>`); } else gbFeed(S, `<b class="rc-bad">${k == null ? 'Too slow!' : 'Wrong slot.'}</b> “${qInline(it.t)}” goes in <b>${esc(r.gs[it.k].g)}</b>.`);
    S.querySelector('#gbChips').innerHTML = gbChip(r.right, 'sorted');
    if (ok && r.right % 5 === 0 && r.ii + 1 < r.items.length) gmEvent(S, {icon: 'burst', title: 'Speed up!', tone: 'info', text: 'The envelopes come faster now.', ms: 1100});
    gmLater(() => { S.querySelectorAll('.so-bin').forEach(x => x.classList.remove('right', 'wrong')); next(); }, ok ? 650 : 2000);
  }
  function act(a){ if (R.done || R.stage !== 'fall' || a[0] !== 'b') return; drop(+a.slice(1)); }
  function finish(){
    const r = R; if (r.done) return; r.done = true; const prev = (GM.rec['sort-it'] || {}).best || 0;
    gmRec('sort-it', x => { x.best = Math.max(x.best || 0, r.right); });
    gbResult(S, r, {medal: `${r.right}/${r.items.length}`, cls: r.right === r.items.length ? 'p1' : '', title: r.right === r.items.length ? 'Every envelope in the right slot!' : `${r.right} of ${r.items.length} sorted`, sub: `your best: ${Math.max(prev, r.right)}`, again: 'Sort again'});
  }
  return {start, act, answer(){}, next(){}};
})();

/* =========================================================================================
   Fill the timeline: a corkboard with red string. Index cards with the steps are pinned in a jumble; put them in order.
   Uses the guide’s step-by-step blocks, timelines (@ lines) and numbered lists of 3 or more.
   ========================================================================================= */
function tlSeqs(g){
  const out = [], L = String(g.body || '').split('\n'); let head = '', cur = null, list = null;
  const clean = s => gmPlain(s.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[*_]/g, '')).trim();
  const flush = () => { if (list && list.items.length >= 3 && list.items.length <= 9) out.push(list); list = null; };
  let fence = false;
  L.forEach(l => {
    if (/^\s*(```|~~~)/.test(l)){ fence = !fence; flush(); return; } if (fence) return;
    const h = l.match(/^#{1,6}\s+(.*)/); if (h){ flush(); head = clean(h[1]); return; }
    // an "+++ order:" block is written to be put in order; a "+++ steps:" worked example is not (its steps are often
    // separate cases, like four debts sorted one by one), so it is skipped
    const st = l.match(/^\+\+\+\s*(steps|order):\s*(.*)/i); if (st){ flush(); cur = {t: clean(st[2]) || head, items: [], kind: st[1].toLowerCase()}; return; }
    if (cur){ if (/^\+\+\+\s*$/.test(l)){ if (cur.kind === 'order' && cur.items.length >= 3) out.push(cur); cur = null; return; }
      if (cur.kind === 'order'){ const x = clean(l.replace(/^\s*(?:[-*+]|\d+[.)])\s+/, '')); if (x) cur.items.push(x); } return; }
    const at = l.match(/^@\s*(.+?)\s+[—–-]\s+(.*)/); if (at){ if (!list || list.kind !== 'at') { flush(); list = {t: head ? `${head}` : 'Timeline', items: [], kind: 'at'}; } list.items.push(`${clean(at[1])}: ${clean(at[2])}`); return; }
    const m = l.match(/^\s*\d+[.)]\s+(?!\[[ xX]\])(.*)/); if (m){ if (!list || list.kind !== 'num'){ flush(); list = {t: head || 'Steps', items: [], kind: 'num'}; } list.items.push(clean(m[1])); return; }
    if (l.trim() && list) flush();
  });
  flush(); return out.filter(s => s.items.every(x => x && x.length <= 140));
}
GB['fill-the-timeline'] = (() => {
  let R, S;
  function start(r, st){
    R = r; S = st; const g = guideById(r.gid); r.seqs = gmShuffle(g ? tlSeqs(g) : []).slice(0, r.len || 3); r.si = -1; r.right = 0; r.cards = 0;
    gbFrame(st, `<svg class="rc-scene" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="1440" height="420" fill="#c49a6c"/>${Array.from({length: 120}, (_, k) => `<circle cx="${(k * 131) % 1440}" cy="${(k * 71) % 420}" r="${2 + k % 3}" fill="#a87b4e" opacity=".6"/>`).join('')}
      <rect x="0" y="0" width="1440" height="18" fill="#7a4a24"/><path d="M80 120 Q400 60 720 130 T1360 110" stroke="#c0392b" stroke-width="5" fill="none"/>${[[80, 120], [400, 88], [720, 130], [1040, 100], [1360, 110]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="12" fill="#e5383b" stroke="#7a1416" stroke-width="3"/>`).join('')}
      ${[[200, 200, -6], [560, 230, 4], [900, 210, -3], [1200, 240, 6]].map(([x, y, a]) => `<g transform="translate(${x} ${y}) rotate(${a})"><rect width="150" height="96" fill="#fffdf6"/><path d="M0 22 H150" stroke="#e9a2a2" stroke-width="2"/><path d="M14 44 H130 M14 62 H110 M14 80 H124" stroke="#9fc4e4" stroke-width="2"/><circle cx="75" cy="8" r="7" fill="#3d7bf0"/></g>`).join('')}</svg>`, '← Leave the board', '');
    if (!r.seqs.length){ gzNone(S, 'Fill the timeline'); S.querySelector('#gbMain h2').textContent = 'No steps or timelines in this guide'; S.querySelector('#gbMain p').innerHTML = 'Fill the timeline uses the guide’s own sequences: a step-by-step block (<code>+++ steps: Title</code>), a timeline (lines starting with <code>@ time — what happens</code>), or a numbered list of 3 or more items. Add one to the guide and come back.'; r.done = true; return; }
    S.querySelector('#gbMain').innerHTML = `<div class="rc-board tl-head"><div class="rc-bh"><span id="tlN"></span><span>Put these in order</span></div><p id="tlT"></p></div><div class="tl-board"><ol class="tl-slots" id="tlSlots"></ol><div class="tl-tray" id="tlTray"></div></div><div class="ws-btns" id="tlBtns"></div>
      <div class="rc-foot"><div class="rc-meter" id="gbMeter"></div><div class="rc-feed" id="gbFeed">Tap a card to pin it in the next open spot. Tap a pinned card to take it back.</div></div>`;
    next();
  }
  function next(){
    const r = R; r.si++; if (r.si >= r.seqs.length){ finish(); return; }
    const s = r.seqs[r.si]; r.cur = s; r.slots = Array(s.items.length).fill(null); r.checked = false;
    let ord; do { ord = gmShuffle(s.items.map((_, k) => k)); } while (s.items.length > 2 && ord.every((v, k) => v === k));
    r.tray = ord; S.querySelector('#tlN').textContent = `Board ${r.si + 1} of ${r.seqs.length}`; S.querySelector('#tlT').textContent = s.t; draw();
  }
  function draw(){
    const r = R, s = r.cur;
    S.querySelector('#tlSlots').innerHTML = r.slots.map((v, k) => `<li class="tl-slot${v != null ? ' on' : ''}${r.checked ? (v === k ? ' ok' : ' bad') : ''}"><i>${k + 1}</i>${v != null ? `<button class="tl-card" data-gb="s${k}" ${r.checked ? 'disabled' : ''}>${qInline(s.items[v])}</button>` : '<span class="tl-empty">empty</span>'}${r.checked && v !== k ? `<small>Should be: ${qInline(s.items[k])}</small>` : ''}</li>`).join('');
    S.querySelector('#tlTray').innerHTML = r.tray.filter(v => !r.slots.includes(v)).map(v => `<button class="tl-card loose" data-gb="t${v}" style="--a:${((v * 37) % 7) - 3}deg">${qInline(s.items[v])}</button>`).join('');
    S.querySelector('#tlBtns').innerHTML = r.checked ? `<button class="rc-go" data-gb="next">${r.si + 1 < r.seqs.length ? 'Next board →' : 'See how you did →'}</button>` : `<button class="rc-go" data-gb="check" ${r.slots.includes(null) ? 'disabled' : ''}>Check the order</button>`;
    gbMeter(S, `<span>In place</span><b class="gb-big">${r.right}</b><span>of ${r.cards}</span>`);
  }
  function act(a){
    const r = R; if (r.done) return;
    if (a[0] === 't' && !r.checked){ const i = r.slots.indexOf(null); if (i >= 0){ r.slots[i] = +a.slice(1); draw(); } }
    else if (a[0] === 's' && !r.checked){ r.slots[+a.slice(1)] = null; draw(); }
    else if (a === 'check' && !r.slots.includes(null)){
      r.checked = true; const n = r.slots.filter((v, k) => v === k).length, all = n === r.slots.length; r.right += n; r.cards += r.slots.length;
      r.log.push({q: {q: `Put in order: ${r.cur.t}`, ch: [r.cur.items.join(' → '), r.slots.map(v => r.cur.items[v]).join(' → ')], ok: 0, review: `“${r.cur.t}” in the guide`, tag: 'Timeline'}, pick: all ? 0 : 1, ok: all});
      gbFeed(S, all ? '<b class="rc-good">Perfect order!</b>' : `<b>${n} of ${r.slots.length} in the right spot.</b> The red ones show where they belong.`);
      if (all) gmEvent(S, {icon: 'flag', title: 'Perfect order!', tone: 'good', text: `Every card in “${esc(r.cur.t)}” is in place.`, ms: 1300});
      draw(); }
    else if (a === 'next') next();
  }
  function finish(){
    const r = R; if (r.done) return; r.done = true; const pct = r.cards ? Math.round(r.right / r.cards * 100) : 0, prev = (GM.rec['fill-the-timeline'] || {}).best || 0;
    gmRec('fill-the-timeline', x => { x.best = Math.max(x.best || 0, pct); });
    gbResult(S, r, {medal: pct + '%', cls: pct === 100 ? 'p1' : '', title: pct === 100 ? 'Every card in its place!' : `${r.right} of ${r.cards} cards in place`, sub: `${r.seqs.length} board${r.seqs.length === 1 ? '' : 's'} · your best: ${Math.max(prev, pct)}%`, again: 'Play again'});
  }
  return {start, act, answer(){}, next(){}};
})();

GM_LEN['kingdom'] = [['10 days', 10], ['20 days', 20], ['30 days', 30]];
GM_LEN['factory'] = [['3 min', 3], ['5 min', 5], ['7 min', 7]];
GM_LEN['sort-it'] = [['10 envelopes', 10], ['16 envelopes', 16], ['24 envelopes', 24]];
GM_LEN['fill-the-timeline'] = [['1 board', 1], ['3 boards', 3], ['5 boards', 5]];
Object.assign(GM_FOES, {'board-game': 3, 'bingo': 3});
Object.assign(GM_HOW, {
  'board-game': 'You and three other players race around the board. Roll, move, and the space decides what happens: blue asks a question (right moves you 2 more, wrong back 1), red is a trap (answer right to dodge it, or go back 3), gold is a shortcut, green rolls again, purple swaps places with whoever is just ahead. First to the finish wins.',
  'kingdom': 'You rule a kingdom. Each day a visitor asks for something. Answer your advisor’s question first: right and you see what yes and no would do to your gold, people and happiness; wrong and you decide blind. If any of the three hits zero, your reign is over. Last the whole time to win.',
  'bingo': 'Your card is full of answers. The caller reads a question: tap its answer if it’s on your card, or press Not on my card. A wrong tap costs you the call. Three other players have cards too. First to a full line (across, down or diagonal) wins.',
  'factory': 'Right answers earn cash. Spend it on workers, who earn money every second, or level up the ones you have. Watch out for glitches: outages, raccoons and lunch breaks (and the odd rush order). Make as much as you can before the shift ends.',
  'crossword': 'A crossword built from your terms and short answers; the meanings are the clues. Tap a square or a clue, then type (or use the keys). Tap the same square again, or press space, to switch between across and down. A word turns green when it’s right. Stuck? Reveal a letter.',
  'sort-it': 'Envelopes slide down the chute, each with a term or answer on it. Drop it in the right slot (the guide section or quiz it comes from) by tapping it, before it reaches the bottom. They come faster as you go.',
  'fill-the-timeline': 'Index cards with steps or events are pinned in a jumble. Tap them in order to pin them on the timeline, then check. Uses this guide’s step-by-step blocks, timelines (@ lines) and numbered lists, so it doesn’t need the quizzes ticked below.'});
['board-game', 'kingdom', 'bingo', 'factory', 'crossword', 'sort-it', 'fill-the-timeline'].forEach(id => { GM_PLAYS[id] = () => GB[id]; if (!GM_LEN[id]) GM_LEN[id] = []; });
