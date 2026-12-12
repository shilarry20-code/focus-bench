/* ---------- Games: Puzzle & strategy (part 1) ----------
   Word scramble, Flower hangman and Memory flip are solo; Tic-tac-toe and Connect four are you against another
   player (answer right to make your move); Jeopardy board is you and two other players at a TV quiz board.
   The word games use short answers: a guide's terms, and quiz answers that are a word or short phrase. */

// words for the word games: {clue, word, q}; the word is what you spell, the clue is its meaning or question
function gzWords(r){
  const out = [], seen = new Set();
  r.pool.forEach(q => {
    let word, clue;
    if (q.card && q.card.kind === 'term'){ word = gmPlain(q.card.q); clue = gmPlain(q.card.a); }
    else { word = gmPlain(q.ch[q.ok]); clue = gmPlain(q.q); }
    word = word.trim().replace(/\s+/g, ' ');
    if (/^(true|false|yes|no)$/i.test(word)) return;
    if (!/^[A-Za-z][A-Za-z '\-]{1,17}$/.test(word) || word.replace(/[^A-Za-z]/g, '').length < 3) return;
    const k = word.toLowerCase(); if (seen.has(k)) return; seen.add(k); out.push({clue, word, q});
  });
  return gmShuffle(out);
}
// count a word-game answer toward the quiz question it came from
function gzRecord(w, ok){ const q = w.q; if (q.src) gmRecord(q, ok ? q.ok : -1); else GMR.log.push({q, pick: ok ? q.ok : -1, ok}); }
const gzNone = (S, what) => { S.querySelector('#gbMain').innerHTML = `<div class="rc-res"><h2>Not enough short answers</h2><p>${what} needs answers that are a single word or short phrase, like glossary terms (Term :: meaning). Pick more quizzes or terms on the start screen, or try another game.</p><div class="rc-btns"><button class="rc-back" data-gx="done">Back to games</button></div></div>`; };
const gzLetters = w => w.toUpperCase().split('');

/* =========================================================================================
   Word scramble: a word-game table. A term's letters are jumbled on a wooden rack; read the clue and unscramble it.
   As many as you can before the clock runs out.
   ========================================================================================= */
GB['word-scramble'] = (() => {
  let R, S;
  function start(r, st){
    R = r; S = st; r.words = gzWords(r); r.wi = -1; r.solved = 0; r.score = 0; r.end = Date.now() + (r.len || 2) * 60000;
    gbFrame(st, `<svg class="rc-scene" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="1440" height="420" fill="#2f6b45"/><rect width="1440" height="420" fill="url(#wsFelt)"/><defs><pattern id="wsFelt" width="8" height="8" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="#2a6040"/></pattern></defs>
      <rect x="250" y="40" width="940" height="340" rx="10" fill="#efe4c6" stroke="#b8925e" stroke-width="6"/>
      <g stroke="#d9c79c" stroke-width="2">${Array.from({length: 16}, (_, k) => `<path d="M${250 + k * 62.6} 40 V380"/>`).join('')}${Array.from({length: 6}, (_, k) => `<path d="M250 ${40 + k * 68} H1190"/>`).join('')}</g>
      ${[[0, 0, '#e9a2a2'], [14, 0, '#e9a2a2'], [7, 2, '#e9a2a2'], [0, 4, '#e9a2a2'], [14, 4, '#e9a2a2'], [3, 1, '#9fc4e4'], [11, 1, '#9fc4e4'], [3, 3, '#9fc4e4'], [11, 3, '#9fc4e4']].map(([c, rr, f]) => `<rect x="${253 + c * 62.6}" y="${43 + rr * 68}" width="57" height="62" fill="${f}"/>`).join('')}
      ${[['FOCUS', 1, 2, 0], ['NOTE', 2, 1, 1], ['QUIZ', 4, 1, 1], ['RECALL', 8, 1, 0], ['TERM', 9, 0, 1], ['LIST', 13, 1, 1]].map(([w, c, rr, down]) => w.split('').map((ch, k) => { const x = 255 + (c + (down ? 0 : k)) * 62.6, y = 45 + (rr + (down ? k : 0)) * 68; return y > 330 || x > 1150 ? '' : `<g><rect x="${x}" y="${y}" width="53" height="58" rx="5" fill="#f6e2b4" stroke="#a07a42" stroke-width="2"/><text x="${x + 26}" y="${y + 41}" text-anchor="middle" font-family="'Archivo Black', sans-serif" font-size="30" fill="#2b2015">${ch}</text></g>`; }).join('')).join('')}
      <text x="720" y="410" text-anchor="middle" font-family="'Archivo Black', sans-serif" font-size="22" fill="#cfe3d3" opacity=".7">WORD SCRAMBLE</text></svg>`, '← Pack up the tiles', '');
    if (r.words.length < 3){ gzNone(S, 'Word scramble'); r.done = true; return; }
    S.querySelector('#gbMain').innerHTML = `<div class="ws-clue rc-board"><div class="rc-bh"><span>Clue</span><span class="rc-timer" id="wsT"></span></div><p id="wsClue"></p></div>
      <div class="ws-slots" id="wsSlots"></div><div class="ws-rack" id="wsRack"></div>
      <div class="ws-btns"><button class="rc-back" data-gb="clear">Clear</button><button class="rc-back" data-gb="skip">Skip (reveal)</button></div>
      <div class="rc-foot"><div class="rc-meter" id="gbMeter"></div><div class="rc-feed" id="gbFeed">Tap the letters (or type) to spell the word. As many as you can before time runs out.</div></div>`;
    next();
    gmEvery(() => { const left = Math.max(0, (R.end - Date.now()) / 1000); const t = S.querySelector('#wsT'); if (t) t.textContent = gmClock(left) + ' left'; if (!left) finish(); }, 250);
  }
  function next(){
    const r = R; if (r.done) return; r.wi++; if (r.wi >= r.words.length){ r.words = gmShuffle(r.words); r.wi = 0; }
    const w = r.words[r.wi], L = gzLetters(w.word); r.cur = w; r.slots = L.map(c => /[A-Z]/.test(c) ? null : c);
    let tiles = L.map((c, k) => ({c, k})).filter(t => /[A-Z]/.test(t.c)); do { tiles = gmShuffle(tiles); } while (tiles.length > 2 && tiles.map(t => t.c).join('') === L.filter(c => /[A-Z]/.test(c)).join(''));
    r.tiles = tiles.map(t => ({c: t.c, used: false}));
    S.querySelector('#wsClue').textContent = w.clue; draw();
  }
  function draw(){
    const r = R;
    // a space is a gap, a hyphen or apostrophe is printed, the rest are slots (empty, or holding a tile)
    S.querySelector('#wsSlots').innerHTML = r.slots.map((s, k) => s === ' ' ? '<i class="ws-gap"></i>' : typeof s === 'string' ? `<span class="ws-fixed">${s}</span>` : `<button class="ws-slot${s ? ' on' : ''}" data-gb="o${k}">${s ? s.c : ''}</button>`).join('');
    S.querySelector('#wsRack').innerHTML = r.tiles.map((t, k) => `<button class="ws-tile" data-gb="t${k}" ${t.used ? 'disabled' : ''}>${t.c}<small>${'AEIOULNSTR'.includes(t.c) ? 1 : 'DG'.includes(t.c) ? 2 : 'BCMP'.includes(t.c) ? 3 : 'FHVWY'.includes(t.c) ? 4 : 'K' === t.c ? 5 : 'JX'.includes(t.c) ? 8 : 10}</small></button>`).join('');
    gbMeter(S, `<span>Solved</span><b class="gb-big">${r.solved}</b><span>Score ${r.score}</span>`);
  }
  function place(k){ const r = R, t = r.tiles[k]; if (!t || t.used) return; const i = r.slots.findIndex(s => s === null); if (i < 0) return; r.slots[i] = {c: t.c, k}; t.used = true; draw(); check(); }
  function check(){
    const r = R; if (r.slots.some(s => s === null)) return;
    const got = r.slots.map(s => typeof s === 'string' ? s : s.c).join(''), want = gzLetters(r.cur.word).join('');
    if (got === want){ r.solved++; r.score += want.replace(/[^A-Z]/g, '').length * 10; gzRecord(r.cur, true); gbFeed(S, `<b class="rc-good">Yes! ${esc(r.cur.word)}.</b>`); S.querySelector('#wsSlots').classList.add('win'); gmLater(() => { S.querySelector('#wsSlots').classList.remove('win'); next(); }, 800); }
    else { const el = S.querySelector('#wsSlots'); el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); gbFeed(S, 'Not quite. Tap a letter to take it back, or Clear.'); }
  }
  function act(a){
    const r = R; if (r.done) return;
    if (a[0] === 't') place(+a.slice(1));
    else if (a[0] === 'o'){ const i = +a.slice(1), s = r.slots[i]; if (s && typeof s === 'object'){ r.tiles[s.k].used = false; r.slots[i] = null; draw(); } }
    else if (a === 'clear'){ r.slots = r.slots.map(s => s && typeof s === 'object' ? (r.tiles[s.k].used = false, null) : s); draw(); }
    else if (a === 'skip'){ gzRecord(r.cur, false); gbFeed(S, `It was <b>${esc(r.cur.word)}</b>.${r.cur.q.review ? ` <span class="gm-rev">Review: ${qInline(r.cur.q.review)}</span>` : ''}`); next(); }
  }
  // typing works too
  document.addEventListener('keydown', e => { if (!GMR || GMR.id !== 'word-scramble' || R.done || e.target.closest('input, textarea, .calc')) return;
    const k = e.key.toUpperCase(); if (/^[A-Z]$/.test(k)){ const i = R.tiles.findIndex(t => !t.used && t.c === k); if (i >= 0){ e.preventDefault(); place(i); } }
    else if (e.key === 'Backspace'){ const i = R.slots.map((s, j) => s && typeof s === 'object' ? j : -1).filter(j => j >= 0).pop(); if (i != null){ e.preventDefault(); act('o' + i); } } });
  function finish(){
    const r = R; if (r.done) return; r.done = true; const prev = (GM.rec['word-scramble'] || {}).best || 0;
    gmRec('word-scramble', x => { x.best = Math.max(x.best || 0, r.score); });
    gbResult(S, r, {medal: r.solved, cls: r.score > prev ? 'p1' : '', title: r.score > prev ? 'New high score!' : `${r.solved} word${r.solved === 1 ? '' : 's'} unscrambled`, sub: `Score ${r.score} · your best: ${Math.max(prev, r.score)}`, again: 'Play again'});
  }
  return {start, act, answer(){}, next(){}};
})();

/* =========================================================================================
   Flower hangman: a flower pot on the windowsill. Guess the term letter by letter from its meaning; every wrong letter
   costs a petal. Solve as many words as you can.
   ========================================================================================= */
GB['flower-hangman'] = (() => {
  let R, S;
  const flower = n => `<g transform="translate(720 250)">${Array.from({length: 6}, (_, k) => `<ellipse class="fh-pet${k < n ? '' : ' gone'}" cx="0" cy="-46" rx="20" ry="36" transform="rotate(${k * 60})" fill="${['#ff8fb1', '#ffb35a', '#ff8fb1', '#ffb35a', '#ff8fb1', '#ffb35a'][k]}" stroke="#b3366a" stroke-width="3"/>`).join('')}<circle r="22" fill="#ffd34d" stroke="#b38a00" stroke-width="3"/><circle cx="-7" cy="-4" r="3" fill="#5a3a1a"/><circle cx="7" cy="-4" r="3" fill="#5a3a1a"/><path d="M-7 6 Q0 ${n > 2 ? 13 : 2} 7 6" stroke="#5a3a1a" stroke-width="3" fill="none"/></g>`;
  function start(r, st){
    R = r; S = st; r.words = gzWords(r).slice(0, r.len || 5); r.wi = -1; r.solved = 0;
    gbFrame(st, `<svg class="rc-scene" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="1440" height="420" fill="#fbe7d6"/><rect x="460" y="20" width="520" height="330" fill="#bfe6ff" stroke="#fff" stroke-width="16"/><path d="M720 20 V350 M460 185 H980" stroke="#fff" stroke-width="10"/><circle cx="860" cy="90" r="34" fill="#fff3a8"/>
      <rect y="340" width="1440" height="80" fill="#d9a466"/><rect y="334" width="1440" height="12" fill="#c48a50"/><path d="M720 264 V340" stroke="#3d8a2a" stroke-width="8"/><path d="M720 310 q-40 -10 -50 -36 q30 0 50 26 M720 300 q40 -10 50 -36 q-30 0 -50 26" fill="#62b84a"/>
      <path d="M660 340 L680 410 H760 L780 340Z" fill="#c4583a" stroke="#8a3a22" stroke-width="4"/><rect x="650" y="330" width="140" height="18" rx="4" fill="#d9683f" stroke="#8a3a22" stroke-width="4"/><g id="fhFlower">${flower(6)}</g></svg>`, '← Leave the windowsill', '');
    if (r.words.length < 2){ gzNone(S, 'Flower hangman'); r.done = true; return; }
    S.querySelector('#gbMain').innerHTML = `<div class="rc-board"><div class="rc-bh"><span id="fhN"></span><span id="fhP"></span></div><p id="fhClue"></p></div>
      <div class="fh-word" id="fhWord"></div><div class="fh-keys" id="fhKeys"></div>
      <div class="rc-foot"><div class="rc-meter" id="gbMeter"></div><div class="rc-feed" id="gbFeed">Guess the word from its meaning, one letter at a time (tap or type). Each wrong letter costs a petal.</div></div>`;
    next();
  }
  function next(){
    const r = R; r.wi++; if (r.wi >= r.words.length){ finish(); return; }
    r.cur = r.words[r.wi]; r.petals = 6; r.guess = new Set(); r.over = false;
    S.querySelector('#fhClue').textContent = r.cur.clue; draw();
  }
  function draw(){
    const r = R, L = gzLetters(r.cur.word);
    S.querySelector('#fhFlower').innerHTML = flower(r.petals);
    S.querySelector('#fhN').textContent = `Word ${r.wi + 1} of ${r.words.length}`; S.querySelector('#fhP').textContent = `${r.petals} petal${r.petals === 1 ? '' : 's'} left`;
    S.querySelector('#fhWord').innerHTML = L.map(c => c === ' ' ? '<i class="ws-gap"></i>' : /[A-Z]/.test(c) ? `<span class="fh-l${r.guess.has(c) || r.over ? ' on' : ''}${r.over && !r.guess.has(c) ? ' miss' : ''}">${r.guess.has(c) || r.over ? c : ''}</span>` : `<span class="fh-l on">${c}</span>`).join('');
    S.querySelector('#fhKeys').innerHTML = 'QWERTYUIOP ASDFGHJKL ZXCVBNM'.split(' ').map(row => `<div>${row.split('').map(c => `<button class="fh-k${r.guess.has(c) ? (L.includes(c) ? ' hit' : ' miss') : ''}" data-gb="k${c}" ${r.guess.has(c) || r.over ? 'disabled' : ''}>${c}</button>`).join('')}</div>`).join('');
    gbMeter(S, `<span>Solved</span><b class="gb-big">${r.solved}</b><span>of ${r.words.length}</span>`);
  }
  function guess(c){
    const r = R; if (r.over || r.done || r.guess.has(c)) return; r.guess.add(c);
    const L = gzLetters(r.cur.word); if (!L.includes(c)) r.petals--;
    const won = L.filter(x => /[A-Z]/.test(x)).every(x => r.guess.has(x));
    if (won || r.petals <= 0){ r.over = true; if (won) r.solved++; gzRecord(r.cur, won);
      gbFeed(S, won ? `<b class="rc-good">You got it: ${esc(r.cur.word)}!</b>` : `<b class="rc-bad">Out of petals.</b> It was <b>${esc(r.cur.word)}</b>.${r.cur.q.review ? ` <span class="gm-rev">Review: ${qInline(r.cur.q.review)}</span>` : ''}`);
      draw(); S.querySelector('#fhKeys').insertAdjacentHTML('beforeend', `<button class="rc-next" data-gb="next">${r.wi + 1 < r.words.length ? 'Next word →' : 'See how you did →'}</button>`); return; }
    draw();
  }
  function act(a){ if (a === 'next') next(); else if (a[0] === 'k') guess(a[1]); }
  document.addEventListener('keydown', e => { if (!GMR || GMR.id !== 'flower-hangman' || !R || R.done || e.target.closest('input, textarea, .calc')) return; const k = e.key.toUpperCase(); if (/^[A-Z]$/.test(k)){ e.preventDefault(); guess(k); } else if (e.key === 'Enter' && R.over){ e.preventDefault(); next(); } });
  function finish(){
    const r = R; if (r.done) return; r.done = true; const prev = (GM.rec['flower-hangman'] || {}).best || 0;
    gmRec('flower-hangman', x => { x.best = Math.max(x.best || 0, r.solved); });
    gbResult(S, r, {medal: `${r.solved}/${r.words.length}`, cls: r.solved === r.words.length ? 'p1' : '', title: r.solved === r.words.length ? 'Every word, and the flower lived!' : `${r.solved} of ${r.words.length} words`, sub: `your best: ${Math.max(prev, r.solved)} words`, again: 'Play again'});
  }
  return {start, act, answer(){}, next(){}};
})();

/* =========================================================================================
   Memory flip: cards face down on a tablecloth. Flip two at a time; a term and its meaning make a pair.
   ========================================================================================= */
GB['memory-flip'] = (() => {
  let R, S;
  function start(r, st){
    R = r; S = st;
    const fits = q => gmPlain(q.pairL || q.q).length <= 110 && gmPlain(q.pairR || q.ch[q.ok]).length <= 110;
    const base = gmShuffle(r.pool.filter(fits).length >= r.len ? r.pool.filter(fits) : r.pool), seen = new Set(), pick = [];
    base.forEach(q => { const k = normAns(gmPlain(q.pairR || q.ch[q.ok])); if (!seen.has(k) && pick.length < r.len){ seen.add(k); pick.push(q); } });
    r.pairs = pick.map((q, k) => ({k, q, l: q.pairL || q.q, rt: q.pairR || q.ch[q.ok], miss: 0, done: false}));
    r.cards = gmShuffle(r.pairs.flatMap(p => [{p: p.k, side: 'l'}, {p: p.k, side: 'r'}])).map((c, i) => ({...c, i, up: false}));
    r.flips = 0; r.open = [];
    gbFrame(st, '', '← Put the cards away', gbChip('0:00', 'time') + gbChip(0, 'flips'));
    S.querySelector('.rc-top').classList.add('mf-top');
    S.querySelector('#gbMain').innerHTML = `<div class="mf-board" id="mfBoard"></div><div class="rc-foot"><div class="rc-meter" id="gbMeter"></div><div class="rc-feed" id="gbFeed">Flip two cards. A term and its meaning (or a question and its answer) are a pair.</div></div>`;
    draw(); gmEvery(() => { if (!R.done) S.querySelector('#gbChips').innerHTML = gbChip(gmClock((Date.now() - R.t0) / 1000), 'time') + gbChip(R.flips, 'flips'); }, 250);
  }
  function draw(){
    const r = R;
    S.querySelector('#mfBoard').innerHTML = r.cards.map(c => { const p = r.pairs[c.p]; return `<button class="mf-card${c.up || p.done ? ' up' : ''}${p.done ? ' got' : ''} ${c.side}" data-gb="c${c.i}" ${p.done ? 'disabled' : ''}><span class="mf-in"><span class="mf-back"></span><span class="mf-face">${qInline(c.side === 'l' ? p.l : p.rt)}</span></span></button>`; }).join('');
    gbMeter(S, `<span>Pairs</span><b class="gb-big">${r.pairs.filter(p => p.done).length}</b><span>of ${r.pairs.length}</span>`);
  }
  function act(a){
    const r = R; if (r.done || a[0] !== 'c' || r.open.length >= 2) return;
    const c = r.cards[+a.slice(1)]; if (c.up || r.pairs[c.p].done) return;
    c.up = true; r.open.push(c); r.flips++; draw();
    if (r.open.length < 2) return;
    const [a1, b1] = r.open, txt = x => normAns(gmPlain(x.side === 'l' ? r.pairs[x.p].l : r.pairs[x.p].rt));
    // a pair: the same pair, or two cards that read the same as the right partners
    const same = a1.side !== b1.side && (a1.p === b1.p || (a1.side === 'r' ? txt(a1) === txt(r.cards.find(x => x.p === b1.p && x.side === 'r')) : txt(b1) === txt(r.cards.find(x => x.p === a1.p && x.side === 'r'))));
    if (same){ const P = r.pairs[a1.side === 'l' ? a1.p : b1.p]; P.done = true; r.pairs[a1.p].done = r.pairs[b1.p].done = true;
      [a1, b1].forEach(x => { const pp = r.pairs[x.p]; if (!pp.rec){ pp.rec = true; if (pp.q.src) gmRecord(pp.q, pp.miss ? -1 : pp.q.ok); else r.log.push({q: pp.q, pick: pp.miss ? -1 : pp.q.ok, ok: !pp.miss}); } });
      r.open = []; draw(); gbFeed(S, '<b class="rc-good">A pair!</b>'); if (r.pairs.every(p => p.done)) gmLater(finish, 700); }
    else { r.pairs[a1.p].miss++; r.pairs[b1.p].miss++; gbFeed(S, 'Not a pair. Remember where they were…'); gmLater(() => { a1.up = b1.up = false; r.open = []; draw(); }, 1100); }
  }
  function finish(){
    const r = R; if (r.done) return; r.done = true; const t = Math.round((Date.now() - r.t0) / 1000), prev = (GM.rec['memory-flip'] || {}).best;
    gmRec('memory-flip', x => { x.best = x.best ? Math.min(x.best, t) : t; });
    gbResult(S, r, {medal: gmClock(t), cls: !prev || t < prev ? 'p1' : '', title: !prev || t < prev ? 'Best time yet!' : 'All pairs found!', sub: `${r.pairs.length} pairs · ${r.flips} flips${prev ? ` · your best: ${gmClock(Math.min(prev, t))}` : ''}`, again: 'Deal again'});
  }
  return {start, act, answer(){}, next(){}};
})();

/* =========================================================================================
   Tic-tac-toe: marker on notebook paper. Pick a square, then answer its question to claim it. A wrong answer and your
   turn passes. The other player does the same. Three in a row wins.
   ========================================================================================= */
const GZ_LINES3 = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
GB['tic-tac-toe'] = (() => {
  let R, S;
  const X = '<svg viewBox="0 0 100 100"><path d="M22 22 L78 78 M78 22 L22 78" stroke="#2f54d6" stroke-width="12" stroke-linecap="round"/></svg>';
  const O = '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="30" stroke="#e5383b" stroke-width="12" fill="none"/></svg>';
  function start(r, st){
    R = r; S = st; r.op = gmBots(1)[0]; r.b = Array(9).fill(null); r.turn = 0; r.stage = 'pick'; r.sel = null;
    gbFrame(st, `<div class="tt-wrap"><div class="tt-board" id="ttBoard"></div></div>`, '← Close the notebook', '', gmVs(r.op, ['<b>X</b>', '<b>O</b>']));
    S.querySelector('.rc-top').classList.add('tt-top');
    S.querySelector('#gbMain').innerHTML = gbPanel(); draw(); myTurn();
  }
  function draw(){ const r = R; S.querySelector('#ttBoard').innerHTML = r.b.map((v, k) => `<button class="tt-sq${r.sel === k ? ' sel' : ''}" data-gb="s${k}" ${v || r.turn || r.stage !== 'pick' ? 'tabindex="-1"' : ''}>${v === 'x' ? X : v === 'o' ? O : ''}</button>`).join(''); }
  function myTurn(){ const r = R; if (r.done) return; r.turn = 0; r.stage = 'pick'; r.sel = null; draw(); S.querySelector('#gbAns').innerHTML = ''; S.querySelector('#gbQt').textContent = 'Your turn: pick a square.'; S.querySelector('#gbTag').textContent = 'You are X'; gbFeed(S, 'Pick an empty square, then answer its question to claim it.'); gmVsThink(false); }
  function act(a){
    const r = R; if (r.done || r.turn || r.stage !== 'pick' || a[0] !== 's') return; const k = +a.slice(1); if (r.b[k]) return;
    r.sel = k; r.stage = 'q'; draw(); gbAsk(r, S);
  }
  function answer(i){
    const r = R; if (r.locked || r.stage !== 'q') return; const ok = gbMark(r, S, i);
    if (ok){ r.b[r.sel] = 'x'; gbFeed(S, gmFeedHtml(r.q, i) + ' The square is yours.'); } else gbFeed(S, gmFeedHtml(r.q, i) + ' Your turn passes.');
    r.sel = null; r.stage = 'wait'; draw(); if (!end()) gmLater(theirTurn, ok ? 1100 : 2200);
  }
  // their move: win if they can, block you if they must, else the middle, a corner, anything
  function choose(){ const r = R, free = r.b.map((v, k) => v ? -1 : k).filter(k => k >= 0), line = who => free.find(k => GZ_LINES3.some(L => L.includes(k) && L.filter(j => j !== k).every(j => r.b[j] === who)));
    const smart = Math.random() < .4 + r.op.acc * .5; return (smart && (line('o') ?? line('x'))) ?? (free.includes(4) && smart ? 4 : free[Math.floor(Math.random() * free.length)]); }
  function theirTurn(){
    const r = R; if (r.done) return; r.turn = 1; gmVsThink(true); S.querySelector('#gbAns').innerHTML = ''; S.querySelector('#gbQt').textContent = `${r.op.name} is picking a square…`; S.querySelector('#gbTag').textContent = 'Their turn';
    const k = choose(); gmLater(() => { r.sel = k; draw(); S.querySelector('#gbQt').textContent = `${r.op.name} is answering…`;
      gmLater(() => { const ok = Math.random() < r.op.acc; gmVsThink(false); if (ok) r.b[k] = 'o'; r.sel = null; draw(); gbFeed(S, ok ? `<b class="rc-bad">${esc(r.op.name)} took a square.</b>` : `${esc(r.op.name)} got it wrong; the square stays open.`); if (!end()) gmLater(myTurn, 900); }, gmBotDelay(r.op)); }, 900);
  }
  function end(){
    const r = R, w = GZ_LINES3.find(L => r.b[L[0]] && L.every(j => r.b[j] === r.b[L[0]]));
    if (w){ w.forEach(j => S.querySelector(`[data-gb="s${j}"]`).classList.add('win')); gmLater(() => finish(r.b[w[0]] === 'x' ? true : false), 900); return true; }
    if (r.b.every(Boolean)){ gmLater(() => finish(null), 700); return true; }
    return false;
  }
  function finish(won){
    const r = R; if (r.done) return; r.done = true;
    gmRec('tic-tac-toe', x => { if (won) x.wins = (x.wins || 0) + 1; });
    gbResult(S, r, {medal: won ? '★' : won === null ? '=' : '2', cls: won ? 'p1' : 'p2', title: won ? 'Three in a row!' : won === null ? 'A draw.' : `${esc(r.op.name)} got three in a row.`, sub: `${r.log.filter(l => l.ok).length} right out of ${r.log.length}`, again: 'Rematch'});
  }
  return {start, act, answer, next: myTurn};
})();

/* =========================================================================================
   Connect four: the classic blue board on a game-night table. Answer right, then drop your disc in a column.
   Four in a row wins.
   ========================================================================================= */
GB['connect-four'] = (() => {
  let R, S;
  const C = 7, ROWS = 6;
  function start(r, st){
    R = r; S = st; r.op = gmBots(1)[0]; r.g = Array.from({length: C}, () => []); r.stage = 'q'; r.last = null;
    gbFrame(st, `<div class="c4-wrap"><div class="c4-board" id="c4"></div></div>`, '← Pack up the game', '', gmVs(r.op, ['<i class="c4-dot red"></i>', '<i class="c4-dot yel"></i>']));
    S.querySelector('.rc-top').classList.add('c4-top');
    S.querySelector('#gbMain').innerHTML = gbPanel(); draw(); myTurn();
  }
  const cell = (c, rr) => R.g[c][rr] || null;
  function draw(pickable){
    const r = R; let h = '';
    for (let rr = ROWS - 1; rr >= 0; rr--) for (let c = 0; c < C; c++){ const v = cell(c, rr); h += `<button class="c4-c${pickable && r.g[c].length < ROWS ? ' pick' : ''}${r.last && r.last[0] === c && r.last[1] === rr ? ' drop' : ''}" data-gb="c${c}" ${pickable ? '' : 'tabindex="-1"'}>${v ? `<i class="c4-dot ${v === 'r' ? 'red' : 'yel'}${r.win && r.win.some(([x, y]) => x === c && y === rr) ? ' win' : ''}"></i>` : ''}</button>`; }
    S.querySelector('#c4').innerHTML = h;
  }
  function myTurn(){ const r = R; if (r.done) return; r.stage = 'q'; gmVsThink(false); draw(false); gbAsk(r, S); gbFeed(S, 'Answer right, then drop your disc in a column.'); }
  function answer(i){
    const r = R; if (r.locked || r.stage !== 'q') return; const ok = gbMark(r, S, i);
    if (ok){ r.stage = 'drop'; draw(true); gbFeed(S, gmFeedHtml(r.q, i) + ' <b>Tap a column to drop your disc.</b>'); }
    else { r.stage = 'wait'; gbFeed(S, gmFeedHtml(r.q, i) + ' Your turn passes.'); gmLater(theirTurn, 2200); }
  }
  function drop(c, who){ const r = R; if (r.g[c].length >= ROWS) return false; r.g[c].push(who); r.last = [c, r.g[c].length - 1]; draw(false); return true; }
  function act(a){ const r = R; if (r.stage !== 'drop' || a[0] !== 'c') return; const c = +a.slice(1); if (!drop(c, 'r')) return; r.stage = 'wait'; if (!end()) gmLater(theirTurn, 700); }
  const four = who => { for (let c = 0; c < C; c++) for (let rr = 0; rr < ROWS; rr++) for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]){ const L = [0, 1, 2, 3].map(k => [c + dx * k, rr + dy * k]); if (L.every(([x, y]) => x >= 0 && x < C && y >= 0 && y < ROWS && cell(x, y) === who)) return L; } return null; };
  // their column: win, block, avoid handing you a win, prefer the middle
  function choose(){
    const r = R, free = [...Array(C).keys()].filter(c => r.g[c].length < ROWS), smart = Math.random() < .45 + r.op.acc * .5;
    const tryCol = (c, who) => { r.g[c].push(who); const w = four(who); r.g[c].pop(); return !!w; };
    if (smart){ const win = free.find(c => tryCol(c, 'y')); if (win != null) return win; const block = free.find(c => tryCol(c, 'r')); if (block != null) return block;
      const safe = free.filter(c => { r.g[c].push('y'); const bad = free.some(d => r.g[d].length < ROWS && tryCol(d, 'r')); r.g[c].pop(); return !bad; });
      const opts = safe.length ? safe : free; return opts.sort((a, b) => Math.abs(a - 3) - Math.abs(b - 3) + (Math.random() - .5) * 1.5)[0]; }
    return free[Math.floor(Math.random() * free.length)];
  }
  function theirTurn(){
    const r = R; if (r.done) return; gmVsThink(true); S.querySelector('#gbAns').innerHTML = ''; S.querySelector('#gbQt').textContent = `${r.op.name} is answering…`; S.querySelector('#gbTag').textContent = 'Their turn';
    gmLater(() => { gmVsThink(false); if (Math.random() < r.op.acc){ drop(choose(), 'y'); gbFeed(S, `<b class="rc-bad">${esc(r.op.name)} dropped a disc.</b>`); } else gbFeed(S, `${esc(r.op.name)} got their question wrong; no disc this turn.`); if (!end()) gmLater(myTurn, 900); }, gmBotDelay(r.op));
  }
  function end(){
    const r = R, a = four('r'), b = four('y');
    if (a || b){ r.win = a || b; draw(false); gmLater(() => finish(!!a), 1000); return true; }
    if (r.g.every(col => col.length >= ROWS)){ gmLater(() => finish(null), 700); return true; }
    return false;
  }
  function finish(won){
    const r = R; if (r.done) return; r.done = true;
    gmRec('connect-four', x => { if (won) x.wins = (x.wins || 0) + 1; });
    gbResult(S, r, {medal: won ? '★' : won === null ? '=' : '2', cls: won ? 'p1' : 'p2', title: won ? 'Four in a row!' : won === null ? 'The board is full: a draw.' : `${esc(r.op.name)} connected four.`, sub: `${r.log.filter(l => l.ok).length} right out of ${r.log.length}`, again: 'Rematch'});
  }
  return {start, act, answer, next: myTurn};
})();

/* =========================================================================================
   Jeopardy board: a TV studio. Categories come from your quizzes and terms, worth 100 to 500. Whoever's in control
   picks a square and answers it: right adds the value and keeps control, wrong takes it away and passes control on.
   ========================================================================================= */
GB['jeopardy-board'] = (() => {
  let R, S;
  function start(r, st){
    R = r; S = st; const bots = gmBots(2); r.ps = [{me: true, name: 'You', pts: 0}, ...bots.map(b => ({...b, pts: 0}))]; r.ctl = 0;
    // up to 5 categories (one per quiz or term set; a single big source is split), five squares each
    const by = {}; r.pool.forEach(q => (by[q.tag] = by[q.tag] || []).push(q));
    let cats = Object.entries(by).map(([t, qs]) => ({t, qs: gmShuffle(qs)}));
    if (cats.length < 3){ const all = gmShuffle(r.pool.slice()), n = Math.min(4, Math.max(2, Math.floor(all.length / 3))); cats = Array.from({length: n}, (_, k) => ({t: n > 1 ? `${cats.length === 1 ? cats[0].t : 'Mixed'} ${k + 1}` : 'Mixed', qs: all.filter((_, j) => j % n === k)})); }
    r.cats = cats.slice(0, 5).map(c => ({t: c.t, sq: [100, 200, 300, 400, 500].map((v, k) => c.qs[k] ? {v, q: c.qs[k], open: true} : null)}));
    // one hidden Daily Double, worth twice its value
    const big = r.cats.flatMap(c => c.sq.filter(q => q && q.v >= 300)); if (big.length) big[Math.floor(Math.random() * big.length)].dd = true;
    gbFrame(st, `<div class="jb-studio"><div class="jb-board" id="jb" style="--cols:${r.cats.length}"></div></div>`, '← Leave the studio', '');
    S.querySelector('.rc-top').classList.add('jb-top');
    S.querySelector('#gbMain').innerHTML = `<div class="jb-pods" id="jbPods"></div>` + gbPanel();
    draw(); turn();
  }
  function draw(pickable){
    const r = R;
    S.querySelector('#jb').innerHTML = r.cats.map(c => `<div class="jb-h">${esc(c.t)}</div>`).join('') + [0, 1, 2, 3, 4].map(k => r.cats.map((c, ci) => { const s = c.sq[k]; return s && s.open ? `<button class="jb-sq${pickable ? ' pick' : ''}" data-gb="q${ci}_${k}" ${pickable ? '' : 'tabindex="-1"'}>$${s.v}</button>` : '<span class="jb-sq gone"></span>'; }).join('')).join('');
    S.querySelector('#jbPods').innerHTML = r.ps.map((p, k) => `<div class="jb-pod${r.ctl === k ? ' ctl' : ''}${p.me ? ' me' : ''}">${p.me ? myAvatar('gm-av') : `<button data-bot="${p.w}" class="gm-avb">${avatar(p.b, 'gm-av')}</button>`}<b>${p.me ? 'You' : esc(p.name)}</b><span class="jb-score${p.pts < 0 ? ' neg' : ''}">$${p.pts.toLocaleString()}</span></div>`).join('');
  }
  const left = () => R.cats.flatMap(c => c.sq.filter(s => s && s.open));
  function turn(){
    const r = R; if (r.done) return; if (!left().length){ gmLater(finish, 600); return; }
    S.querySelector('#gbAns').innerHTML = '';
    if (r.ctl === 0){ draw(true); S.querySelector('#gbTag').textContent = 'You’re in control'; S.querySelector('#gbQt').textContent = 'Pick a square on the board.'; gbFeed(S, 'Right adds the value and you keep control. Wrong takes it away and control passes on.'); r.stage = 'pick'; return; }
    const p = r.ps[r.ctl]; draw(false); S.querySelector('#gbTag').textContent = `${p.name} is in control`; S.querySelector('#gbQt').textContent = `${p.name} is choosing…`; r.stage = 'wait';
    gmLater(() => { const opts = r.cats.flatMap((c, ci) => c.sq.map((s, k) => s && s.open ? [ci, k] : null).filter(Boolean)), [ci, k] = opts[Math.floor(Math.random() * opts.length)], s = r.cats[ci].sq[k];
      s.open = false; s.val = s.dd ? s.v * 2 : s.v; if (s.dd) gmEvent(S, {icon: 'dd', kicker: esc(p.name), title: 'Daily Double!', tone: 'info', text: `${esc(p.name)} found it: <b>$${s.val}</b> on the line.`, ms: 1700}); draw(false); S.querySelector('#gbQt').innerHTML = `${esc(p.name)} picked <b>${esc(r.cats[ci].t)} for $${s.v}</b>: ${qInline(s.q.q)}`;
      gmLater(() => { const ok = Math.random() < p.acc; p.pts += ok ? s.val : -s.val; gbFeed(S, ok ? `${esc(p.name)} got it right: <b>+$${s.val}</b>. The answer was ${qInline(s.q.ch[s.q.ok])}.` : `${esc(p.name)} got it wrong: <b>−$${s.val}</b>. The answer was ${qInline(s.q.ch[s.q.ok])}.`);
        if (!ok) r.ctl = (r.ctl + 1) % r.ps.length; draw(false); gmLater(turn, 1800); }, gmBotDelay(p) + (s.dd ? 1700 : 0)); }, 1200);
  }
  function act(a){
    const r = R; if (r.stage !== 'pick' || a[0] !== 'q') return; const [ci, k] = a.slice(1).split('_').map(Number), s = r.cats[ci].sq[k]; if (!s || !s.open) return;
    s.open = false; r.cur = s; r.stage = 'q'; draw(false); s.val = s.dd ? s.v * 2 : s.v;
    if (s.dd) gmEvent(S, {icon: 'dd', kicker: `${esc(r.cats[ci].t)} · $${s.v}`, title: 'Daily Double!', tone: 'gold', text: `This one is worth <b>$${s.val}</b>. Right doubles it, wrong costs it.`, ms: 2000});
    r.q = s.q; r.qAt = Date.now(); r.locked = false;
    S.querySelector('#gbTag').textContent = `${r.cats[ci].t} · $${s.val}${s.dd ? ' · Daily Double' : ''}`; S.querySelector('#gbQt').innerHTML = qInline(s.q.q);
    S.querySelector('#gbAns').innerHTML = s.q.ch.map((c, i) => `<button class="rc-a" data-gans="${i}"><span class="rc-k">${'ABCD'[i]}</span><span>${qInline(c)}</span></button>`).join('');
  }
  function answer(i){
    const r = R; if (r.locked || r.stage !== 'q') return; const ok = gbMark(r, S, i), v = r.cur.val;
    r.ps[0].pts += ok ? v : -v; gbFeed(S, gmFeedHtml(r.q, i) + (ok ? ` <b>+$${v}</b>. You keep control.` : ` <b>−$${v}</b>. Control passes on.`));
    if (!ok) r.ctl = 1; r.stage = 'wait'; draw(false); gmLater(turn, ok ? 1300 : 2600);
  }
  function finish(){
    const r = R; if (r.done) return; r.done = true; const ord = r.ps.slice().sort((a, b) => b.pts - a.pts), pl = ord.indexOf(r.ps[0]) + 1;
    gmRec('jeopardy-board', x => { if (pl === 1) x.wins = (x.wins || 0) + 1; x.best = x.best ? Math.min(x.best, pl) : pl; });
    gbResult(S, r, {medal: gmOrd(pl), cls: 'p' + pl, title: pl === 1 ? 'Today’s champion!' : `You came ${gmOrd(pl)}.`, sub: `$${r.ps[0].pts.toLocaleString()} · ${r.log.filter(l => l.ok).length} right out of ${r.log.length}`, list: ord.map((p, k) => ({...p, rank: k + 1, note: `$${p.pts.toLocaleString()}`})), again: 'Play again'});
  }
  return {start, act, answer, next: turn};
})();

GM_LEN['word-scramble'] = [['1 min', 1], ['2 min', 2], ['3 min', 3]];
GM_LEN['flower-hangman'] = [['5 words', 5], ['8 words', 8], ['12 words', 12]];
GM_LEN['memory-flip'] = [['6 pairs', 6], ['8 pairs', 8], ['10 pairs', 10]];
Object.assign(GM_FOES, {'tic-tac-toe': 1, 'connect-four': 1, 'jeopardy-board': 2});
Object.assign(GM_HOW, {
  'word-scramble': 'A term’s letters are jumbled on the rack. Read the clue (its meaning, or the question it answers), then tap the tiles or type to spell it. Skip if you’re stuck. As many as you can before time runs out.',
  'flower-hangman': 'Guess the word from its meaning, one letter at a time (tap or type). Every wrong letter costs the flower a petal; six and it wilts. How many words can you get?',
  'memory-flip': 'All the cards are face down. Flip two at a time: a term and its meaning (or a question and its answer) make a pair and stay up. Find every pair in as few flips and as little time as you can.',
  'tic-tac-toe': 'You’re X. Pick a square, then answer its question to claim it; a wrong answer and your turn passes. The other player does the same. Three in a row wins.',
  'connect-four': 'Answer right, then drop your disc in a column. A wrong answer and your turn passes. The other player does the same. Four in a row (across, down or diagonal) wins.',
  'jeopardy-board': 'You and two other players at a quiz board. Categories come from your quizzes and terms, worth $100 to $500. Whoever’s in control picks a square: right adds the value and keeps control, wrong takes it away and passes control on. One square hides a Daily Double, worth twice as much. Most money when the board is clear wins.'});
['word-scramble', 'flower-hangman', 'memory-flip', 'tic-tac-toe', 'connect-four', 'jeopardy-board'].forEach(id => { GM_PLAYS[id] = () => GB[id]; if (!GM_LEN[id]) GM_LEN[id] = []; });
