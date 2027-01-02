/* ---------- Games: Chess ----------
   Answer questions to earn your moves, on a proper chess board: drag or tap, arrows, clocks, captured pieces, the
   opening's name and every move to step back through. Three modes, picked on the New game screen:
   - Turn by turn: normal chess (chess.js keeps the rules). Each turn starts with a question; right = you move, wrong =
     your turn is skipped and they move again. Miss while in check and your king has to run: a move is made for you.
     Checkmate wins. Clocks only run while someone is choosing a move, never while a question is up.
   - Real time: no turns. Answer right, then you have 10 seconds to move any piece that isn't resting; each piece
     rests 8 seconds after it moves. No check rule: take the king to win.
   - 4 players: four armies on a cross-shaped board, always real time. Take a king to knock that player out (their
     pieces leave the board). Last king standing wins.
   You have a chess rating for each mode, and one for all the Worlds together (it starts at 900 and moves with every result), and the other players are real
   players with a chess rating near it, or below or above it if you pick that. In the 2-player modes they play with Stockfish (GPL-3.0,
   assets/stockfish), set weaker or stronger by their rating; Stockfish isn't built for 4 players, so there they play
   by a simple greedy rule. If Stockfish can't load, they fall back to the same rule.
   It opens on a home screen: carry on with a saved game, play, look back at past games, or change the pieces. A
   turn-by-turn game is saved after every move (one per study guide, 'fb.chess'); finished games are kept there too.
   Games can be reviewed afterwards: js/gmchessreview.js does the judging (Stockfish, and for the other two modes
   a Stockfish that was taught their rules), reviewDraw and lrDraw here show it.
   Piece styles, board colors and openings are in js/gmchessdata.js; the look is css/chess.css. In the code side 0 is
   always you and side 1 the other player, whichever color you have (r.mc is your color, 'w' or 'b'). */

/* ---- Stockfish, in a worker, one search at a time ---- */
let SF = null;
function sfGet(){
  if (SF) return SF;
  SF = {q: [], busy: null, stale: 0, dead: false};
  try {
    const w = new Worker('assets/stockfish/stockfish-19-lite-single.js'); SF.w = w;
    w.onmessage = e => {
      const t = String(e.data), sc = SF.busy && !SF.stale && t.match(/\bscore (cp|mate) (-?\d+)/); if (sc) SF.busy.score = sc[1] === 'cp' ? +sc[2] : +sc[2] > 0 ? 10000 : -10000;
      const m = t.match(/^bestmove (\S+)/); if (!m) return;
      if (SF.stale){ SF.stale--; return; }               // the answer to a search we gave up on
      const j = SF.busy; SF.busy = null; if (j){ clearTimeout(j.t); j.cb(m[1] === '(none)' ? null : m[1], j.score); }
      sfNext();
    };
    w.onerror = () => { SF.dead = true; const j = SF.busy; SF.busy = null; if (j) j.cb(null); SF.q.splice(0).forEach(x => x.cb(null)); };
    w.postMessage('uci'); w.postMessage('isready');
  } catch(e){ SF.dead = true; }
  return SF;
}
// skill 0–20; search: only these moves (UCI), for pieces that aren't resting
function sfMove(fen, skill, ms, search, cb){
  const s = sfGet(); if (s.dead) return cb(null);
  s.q.push({fen, skill, ms, search, cb}); if (!s.busy) sfNext();
}
function sfNext(){
  const s = SF, j = s.q.shift(); if (!j) return;
  s.busy = j;
  j.t = setTimeout(() => { if (s.busy === j){ s.busy = null; s.stale++; try { s.w.postMessage('stop'); } catch(e){} j.cb(null); sfNext(); } }, j.ms + 2500);
  s.w.postMessage('setoption name Skill Level value ' + j.skill);
  s.w.postMessage('position fen ' + j.fen);
  s.w.postMessage('go movetime ' + j.ms + (j.search && j.search.length ? ' searchmoves ' + j.search.join(' ') : ''));
}
function sfNewGame(){ const s = sfGet(); if (!s.dead) try { s.w.postMessage('ucinewgame'); } catch(e){} }
// a player's Stockfish strength from their rating (players near the middle play like a casual club player)
const chSkill = p => Math.max(0, Math.min(20, Math.round((p.r - 720) / 82)));
/* Every player has a chess rating of their own, apart from their study rating: always the same for the same person,
   400 to 2600 with most around 1100. It sets how well they play, how often they answer right and how fast. */
function chRatingOf(i){ const rnd = mulberry32((ROSTER_SEED ^ 0x3c6ef372) + i * 15485863), g = Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd()); return Math.round(Math.max(400, Math.min(2600, 1130 + g * 430))); }
function chPlayer(i, pace){ const b = BOTS[i], r = chRatingOf(i), k = Math.max(0, Math.min(1, (r - 600) / 1800));
  return {w: i, b, name: b.name, r, acc: .62 + k * .32, spd: 8.2 - k * 3.2, pace: pace || .8 + Math.random() * .45}; }
// n players as near as can be to this rating
function chFind(n, want){
  const out = [], seen = new Set(); want = Math.max(420, Math.min(2500, want));
  for (let t = 0; out.length < n && t < 20000; t++){ const i = Math.floor(Math.random() * ROSTER_N); if (seen.has(i) || Math.abs(chRatingOf(i) - want) > 60 + t / 40 || !BOTS[i]) continue; seen.add(i); out.push(chPlayer(i)); }
  return out;
}

/* ---- boards for real time and 4 players: no castling, no en passant, pawns become queens ---- */
// B = {n, cells: piece | null | undefined (off the board)}, piece = {k, s (side), rest (time it can move again), moved}
const CC_KN = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
const CC_DIAG = [[-1, -1], [-1, 1], [1, -1], [1, 1]], CC_ORTH = [[-1, 0], [1, 0], [0, -1], [0, 1]];
function chOn(B, r, c){ return r >= 0 && c >= 0 && r < B.n && c < B.n && B.cells[r * B.n + c] !== undefined; }
// squares a piece can move to (attacks only: where it threatens, pawns' diagonals included even if empty)
function chMoves(B, i, attacks){
  const P = B.cells[i]; if (!P) return [];
  const n = B.n, r = Math.floor(i / n), c = i % n, out = [], at = (rr, cc) => B.cells[rr * n + cc];
  const slide = (ds, far) => ds.forEach(([dr, dc]) => { let rr = r + dr, cc = c + dc; while (chOn(B, rr, cc)){ const t = at(rr, cc); if (t){ if (t.s !== P.s || attacks) out.push(rr * n + cc); break; } out.push(rr * n + cc); if (!far) break; rr += dr; cc += dc; } });
  if (P.k === 'n') CC_KN.forEach(([dr, dc]) => { const rr = r + dr, cc = c + dc; if (chOn(B, rr, cc) && (!at(rr, cc) || at(rr, cc).s !== P.s || attacks)) out.push(rr * n + cc); });
  else if (P.k === 'b') slide(CC_DIAG, true);
  else if (P.k === 'r') slide(CC_ORTH, true);
  else if (P.k === 'q') slide(CC_DIAG.concat(CC_ORTH), true);
  else if (P.k === 'k') slide(CC_DIAG.concat(CC_ORTH), false);
  else {
    const [dr, dc] = B.dir[P.s], side = dr ? [[dr, -1], [dr, 1]] : [[-1, dc], [1, dc]];
    side.forEach(([a, b]) => { const rr = r + a, cc = c + b; if (chOn(B, rr, cc) && (attacks || (at(rr, cc) && at(rr, cc).s !== P.s))) out.push(rr * n + cc); });
    if (!attacks){ const r1 = r + dr, c1 = c + dc; if (chOn(B, r1, c1) && !at(r1, c1)){ out.push(r1 * n + c1); const r2 = r1 + dr, c2 = c1 + dc; if (!P.moved && chOn(B, r2, c2) && !at(r2, c2)) out.push(r2 * n + c2); } }
  }
  return out;
}
function chAttacked(B, i, side){
  for (let j = 0; j < B.cells.length; j++){ const P = B.cells[j]; if (P && P.s !== side && !B.out.includes(P.s) && chMoves(B, j, true).includes(i)) return true; }
  return false;
}
// make a move on a custom board; returns the piece taken (if any)
function chDo(B, from, to){
  const P = B.cells[from], T = B.cells[to];
  B.cells[to] = P; B.cells[from] = null; P.moved = true;
  const n = B.n, r = Math.floor(to / n), c = to % n;
  if (P.k === 'p' && B.promo(P.s, r, c)) P.k = 'q';
  return T;
}

/* ---- the board: squares that stay put with the pieces in a layer above them, so moves slide and pieces can be dragged ---- */
// BD = {el, n, flip, off, els: square → {el, key}, marks, arrows}; squares count left to right from the top as White sees it
const chsBoard = (() => {
  let BD = null;
  const at = i => { const n = BD.n, r = Math.floor(i / n), c = i % n; return BD.flip ? [n - 1 - r, n - 1 - c] : [r, c]; };
  const place = (el, i) => { const [r, c] = at(i); el.style.transform = `translate(${c * 100}%, ${r * 100}%)`; if (BD.th) el.style.zIndex = r + 1; };
  const pcs = () => BD.th ? BD.th.set : undefined, what = p => BD.th ? BD.th.names[p.a][p.k] : CHS_NAME[p.k];
  function make(el, n, flip, off, on, th){   // th: a themed mode's entry, for its pieces and board
    BD = {el, n, flip: !!flip, off: off || (() => false), els: new Map(), marks: new Set(), arrows: [], on, th, drag: null};
    el.className = 'chs-board n' + n + (th ? ' th th-' + th.id : ''); el.style.setProperty('--n', n); squares(); if (on) input(); return BD;
  }
  function squares(){
    const n = BD.n, h = [];
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++){
      const i = BD.flip ? (n - 1 - r) * n + n - 1 - c : r * n + c, light = (r + c) % 2 === 0;
      if (BD.off(i)){ h.push('<span class="chs-off"></span>'); continue; }
      const lab = n === 8 ? (c === 0 ? `<i class="chs-rk">${8 - Math.floor(i / 8)}</i>` : '') + (r === 7 ? `<i class="chs-fl">${'abcdefgh'[i % 8]}</i>` : '') : '';
      h.push(BD.on ? `<button class="chs-sq ${light ? 'l' : 'd'}" data-csq="${i}" tabindex="-1">${lab}</button>` : `<span class="chs-sq ${light ? 'l' : 'd'}" data-csq="${i}">${lab}</span>`);
    }
    BD.el.innerHTML = `<div class="chs-sqs">${h.join('')}</div><div class="chs-pcs"></div><svg class="chs-arrows" viewBox="0 0 ${n} ${n}" aria-hidden="true"></svg><div class="chs-over"></div>`;
    BD.sq = new Map([...BD.el.querySelectorAll('[data-csq]')].map(e => [+e.dataset.csq, e])); BD.els.clear(); arrows();
  }
  // o: {pcs: [{a, k, cool: [seconds, share left]} | null], last: [from, to], sel, dots: [], check, anim}
  function set(o){
    const L = BD.el.querySelector('.chs-pcs'), gone = [], add = [], drag = BD.drag;
    o.pcs.forEach((p, i) => { const was = BD.els.get(i), key = p ? p.a + p.k : null; if (was && was.key === key) return; if (was){ gone.push([i, was]); BD.els.delete(i); } if (p) add.push([i, p, key]); });
    add.forEach(([i, p, key]) => {
      // the piece that just moved slides over (a pawn that became something else too); after a jump through the moves,
      // any piece of the same kind that left its square does
      let k = o.last && o.last[1] === i ? gone.findIndex(g => g[0] === o.last[0] && g[1].key[0] === p.a) : -1;
      if (k < 0) k = gone.findIndex(g => g[1].key === key);
      let x;
      if (k >= 0){ x = gone.splice(k, 1)[0][1]; if (x.key !== key){ x.key = key; x.el.querySelector('img').src = chSrc(p.a, p.k, pcs()); } }
      else { const el = document.createElement('div'); el.className = 'chs-p'; el.innerHTML = chPiece(p.a, p.k, pcs()); el.style.transition = 'none'; L.appendChild(el); x = {el, key}; }
      if (o.anim === false || BD.snap) x.el.style.transition = 'none';
      if (!drag || drag.x !== x) place(x.el, i); BD.els.set(i, x);
      if (x.el.style.transition === 'none'){ x.el.offsetWidth; x.el.style.transition = ''; }
      x.el.style.zIndex = BD.th ? 12 : 3; setTimeout(() => { x.el.style.zIndex = BD && BD.th ? at(i)[0] + 1 : ''; }, 200);
    });
    gone.forEach(([, x]) => { if (drag && drag.x === x) dragEnd(); if (o.anim === false) x.el.remove(); else { x.el.classList.add('out'); setTimeout(() => x.el.remove(), 170); } });
    BD.snap = false;
    o.pcs.forEach((p, i) => { const x = p && BD.els.get(i); if (!x) return;
      let c = x.el.querySelector('.chs-cool'); if (!p.cool){ if (c){ c.remove(); x.el.classList.remove('rest'); } return; }
      if (!c){ x.el.classList.add('rest'); x.el.insertAdjacentHTML('beforeend', '<span class="chs-cool"><b></b></span>'); c = x.el.lastChild; }
      c.style.setProperty('--a', Math.round(p.cool[1] * 360) + 'deg'); c.firstChild.textContent = p.cool[0]; });
    const dots = new Set(o.dots || []);
    BD.sq.forEach((e, i) => { const p = o.pcs[i];
      e.classList.toggle('hl', !!o.last && o.last.includes(i)); e.classList.toggle('sel', o.sel === i); e.classList.toggle('chk', o.check === i); e.classList.toggle('mark', BD.marks.has(i));
      e.classList.toggle('dot', dots.has(i) && !p); e.classList.toggle('ring', dots.has(i) && !!p); e.classList.toggle('peek', !!o.peek); e.classList.toggle('grab', !!(o.grab && o.grab(i)));
      if (BD.on){ const nm = (BD.n === 8 ? sqName(i) + ' ' : '') + (p ? what(p) : 'empty'); if (e.getAttribute('aria-label') !== nm) e.setAttribute('aria-label', nm); } });
  }
  const sqName = i => 'abcdefgh'[i % 8] + (8 - Math.floor(i / 8));
  function flip(){ BD.flip = !BD.flip; if (BD.drag) dragEnd(); squares(); }
  /* ---- arrows and marks (right-click) ---- */
  function arrows(){
    const s = BD.el.querySelector('.chs-arrows'); if (!s) return; const w = .2;
    s.innerHTML = BD.arrows.map(([a, b]) => { const [r1, c1] = at(a), [r2, c2] = at(b), x1 = c1 + .5, y1 = r1 + .5, x2 = c2 + .5, y2 = r2 + .5, dx = x2 - x1, dy = y2 - y1;
      // a knight's arrow bends the way a knight moves
      const kn = Math.abs(dx * dy) === 2, mx = kn && Math.abs(dy) > Math.abs(dx) ? x1 : kn ? x2 : x1, my = kn && Math.abs(dy) > Math.abs(dx) ? y2 : y1;
      const ax = kn ? mx : x1, ay = kn ? my : y1, d = Math.hypot(x2 - ax, y2 - ay), ux = (x2 - ax) / d, uy = (y2 - ay) / d, bx = x2 - ux * .36, by = y2 - uy * .36;
      const s0 = Math.hypot(ax - x1, ay - y1) || d, sx = x1 + ((kn ? ax : x2) - x1) / s0 * .3, sy = y1 + ((kn ? ay : y2) - y1) / s0 * .3;
      return `<g><path d="M${sx} ${sy} ${kn ? `L${ax} ${ay}` : ''} L${bx} ${by}" fill="none" stroke-width="${w}" stroke-linejoin="miter"/><path class="h" d="M${x2} ${y2} L${bx - uy * .26} ${by + ux * .26} L${bx + uy * .26} ${by - ux * .26}Z"/></g>`; }).join('');
  }
  // the review's label on the square a move landed on (null takes it away), and its arrow for the better move
  function badge(i, html){ let e = BD.el.querySelector('.chs-badge'); if (e) e.remove(); if (i == null) return; const [r, c] = at(i), n = BD.n; BD.el.insertAdjacentHTML('beforeend', `<span class="chs-badge" style="left:${(c + 1) / n * 100}%;top:${r / n * 100}%">${html}</span>`); }
  function arrow(a, b){ BD.arrows = a == null ? [] : [[a, b]]; arrows(); }
  function clearMarks(){ if (!BD.arrows.length && !BD.marks.size) return; BD.arrows = []; BD.marks.clear(); arrows(); BD.sq.forEach(e => e.classList.remove('mark')); }
  /* ---- pointing, dragging and tapping ---- */
  function sqAt(e){ const b = BD.el.getBoundingClientRect(), n = BD.n, c = Math.floor((e.clientX - b.left) / b.width * n), r = Math.floor((e.clientY - b.top) / b.height * n);
    if (c < 0 || r < 0 || c >= n || r >= n) return -1; const i = BD.flip ? (n - 1 - r) * n + n - 1 - c : r * n + c; return BD.off(i) ? -1 : i; }
  function follow(e){ const b = BD.el.getBoundingClientRect(), s = b.width / BD.n; BD.drag.x.el.style.transform = `translate(${e.clientX - b.left - s / 2}px, ${e.clientY - b.top - s / 2}px)`;
    const o = sqAt(e); if (o !== BD.drag.over){ BD.sq.forEach((q, i) => q.classList.toggle('over', i === o)); BD.drag.over = o; } }
  function dragEnd(){ const d = BD.drag; if (!d) return; BD.drag = null; d.x.el.classList.remove('drag'); BD.sq.forEach(q => q.classList.remove('over')); }
  function input(){
    const el = BD.el, on = BD.on; let from = -1;
    el.oncontextmenu = e => e.preventDefault();
    el.onpointerdown = e => {
      if (e.target.closest('.chs-over > *')) return;
      const i = sqAt(e);
      if (e.button === 2){ from = i; return; }
      if (e.button || i < 0 || BD.drag) return;
      e.preventDefault(); clearMarks();
      const was = on.sel() === i, got = on.down(i);          // 'grab' when it's a piece you can move now
      if (got !== 'grab') return;
      const x = BD.els.get(i); if (!x) return;
      BD.drag = {x, i, was, sx: e.clientX, sy: e.clientY, id: e.pointerId}; try { el.setPointerCapture(e.pointerId); } catch(_){}
    };
    el.onpointermove = e => { const d = BD.drag; if (!d || d.id !== e.pointerId) return;
      if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 5) return;
      if (!d.moved){ d.moved = true; d.x.el.classList.add('drag'); } follow(e); };
    el.onpointerup = e => {
      if (e.button === 2){ const to = sqAt(e); if (from < 0 || to < 0) return;
        if (from === to){ if (!BD.marks.delete(to)) BD.marks.add(to); BD.sq.get(to).classList.toggle('mark', BD.marks.has(to)); }
        else { const k = BD.arrows.findIndex(a => a[0] === from && a[1] === to); if (k >= 0) BD.arrows.splice(k, 1); else BD.arrows.push([from, to]); arrows(); }
        from = -1; return; }
      const d = BD.drag; if (!d || d.id !== e.pointerId) return; const to = sqAt(e); dragEnd();
      if (!d.moved){ if (d.was) on.drop(); return; }
      if (to >= 0 && to !== d.i){ BD.snap = true; if (on.move(d.i, to)) return; BD.snap = false; }
      place(d.x.el, d.i);                                     // not a move: it goes back
    };
    el.onpointercancel = () => { const d = BD.drag; if (d){ dragEnd(); place(d.x.el, d.i); } };
  }
  // the pieces to choose from when a pawn gets to the end
  function promo(to, army, cb){
    const o = BD.el.querySelector('.chs-over'), [r, c] = at(to), down = r === 0;
    o.innerHTML = `<div class="chs-promo" style="left:${c * 100 / BD.n}%;${down ? 'top:0' : 'bottom:0'};flex-direction:${down ? 'column' : 'column-reverse'}">${(BD.th ? BD.th.up : 'qnrb').split('').map(k => `<button data-k="${k}" aria-label="${what({a: army, k})}">${chPiece(army, k, pcs())}</button>`).join('')}<button data-k="" class="x" aria-label="Cancel">✕</button></div>`;
    o.onclick = e => { o.innerHTML = ''; o.onclick = null; const b = e.target.closest('[data-k]'); cb(b ? b.dataset.k : ''); };
    o.firstChild.firstChild.focus({preventScroll: true});
  }
  const promoOff = () => { const o = BD && BD.el.querySelector('.chs-over'); if (o){ o.innerHTML = ''; o.onclick = null; } };
  // a new piece style: the same pieces, new pictures
  function restyle(){ if (BD) BD.els.forEach(x => { x.el.querySelector('img').src = chSrc(x.key[0], x.key[1], pcs()); }); }
  return {make, set, badge, arrow, flipped: () => !!(BD && BD.flip), flip, promo, promoOff, restyle, clearMarks, sqName};
})();

/* ---- how long the other player looks at the board before moving (ms) ----
   Like a person: openings they know go quickly, and so do forced moves and taking back; busy positions take longer, and now and
   then they sink into a long think. The clock sets the pace, and they speed up when it's running out.
   o: {tc: {base, inc} | null, left: ms on their clock, n: moves so far, book, only, retake, check, tense} */
function chThink(p, o){
  const T = o.tc ? o.tc.base * 60 + o.tc.inc * 40 : 540, avg = Math.max(1.1, Math.min(7, T / 56));
  let f = o.only ? .25 : o.retake ? .4 : o.book ? .3 : o.n < 8 ? .5 : o.tense ? 1.35 : o.check ? .8 : 1;
  const g = Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
  if (f >= .8 && Math.random() < .12) f *= 2.3;
  let s = avg * f * (p.pace || 1) * Math.exp(Math.max(-2, Math.min(2, g)) * .5);
  if (o.tc){ const left = o.left / 1000; s = left < 15 ? Math.min(s, .4 + Math.random() * .9) : Math.min(s, left / 12); }
  return Math.max(o.tc && o.left < 15000 ? 350 : 750, Math.min(32, s) * 1000);
}
// in real time there's a 10 second window: spot a move and play it, usually in two or three seconds
const chReact = p => Math.min(8200, (900 + Math.random() * 1500 + (Math.random() < .25 ? Math.random() * 3500 : 0)) * (p.pace || 1));

/* ---- the game ---- */
const gmChess = (() => {
  let R0, ST;
  const MODES = [['turn', 'Turn by turn', 'Checkmate wins'], ['live', 'Real time', 'No turns, take the king'], ['four', '4 players', 'Last king standing'], ...Object.values(CHS_THEMES).map(t => [t.id, t.n, `${t.sides.w} against ${t.sides.b}`])];
  const th = () => CHS_THEMES[R0.mode], plain = () => { if (th()) R0.mode = 'turn'; };
  const REST = 8000, MOVE_WIN = 10000, LIMIT = 15 * 60 * 1000, ARMY4 = 'ruyg';
  // turn by turn time controls: minutes | seconds added after each turn
  const TCS = [['Bullet', [['1 min', '1+0'], ['1 | 1', '1+1'], ['2 | 1', '2+1']]], ['Blitz', [['3 min', '3+0'], ['3 | 2', '3+2'], ['5 min', '5+0']]], ['Rapid', [['10 min', '10+0'], ['15 | 10', '15+10'], ['30 min', '30+0']]]];
  const tcNow = () => GM.opt.chessTC || '10+0', sideNow = () => GM.opt.chessSide || 'w';
  const tcName = t => t === 'none' ? 'No clock' : (TCS.flatMap(([, l]) => l).find(([, v]) => v === t) || [t])[0];
  const offFour = i => { const r = Math.floor(i / 14), c = i % 14; return (r < 3 || r > 10) && (c < 3 || c > 10); };
  const army = s => R0.mode === 'four' ? ARMY4[s] : s === 0 ? R0.mc : R0.mc === 'w' ? 'b' : 'w';
  const sqI = n => (8 - +n[1]) * 8 + 'abcdefgh'.indexOf(n[0]), sqName = chsBoard.sqName;
  const IC = {
    back: '<path d="M15 5l-7 7 7 7"/>', gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 3v2.6M12 18.4V21M3 12h2.6M18.4 12H21M5.6 5.6l1.9 1.9M16.5 16.5l1.9 1.9M18.4 5.6l-1.9 1.9M7.5 16.5l-1.9 1.9"/>', flip: '<path d="M7 4v14M7 4L3.5 7.5M7 4l3.5 3.5M17 20V6M17 20l3.5-3.5M17 20l-3.5-3.5"/>',
    globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c3.2 3 3.2 14 0 17M12 3.5c-3.200 3-3.200 14 0 17"/>', book: '<path d="M12 6.5C9.5 4.8 7 4.5 4 5v13.500c3-.5 5.500-.2 8 1.500 2.500-1.700 5-2 8-1.500V5c-3-.5-5.500-.2-8 1.500zM12 6.500V20"/>',
    first: '<path d="M18 6l-6 6 6 6M12 6l-6 6 6 6"/>', prev: '<path d="M15 6l-6 6 6 6"/>', next: '<path d="M9 6l6 6-6 6"/>', last: '<path d="M6 6l6 6-6 6M12 6l6 6-6 6"/>', flag: '<path d="M6 21V4M6 5c4-2 7 2 12 0v9c-5 2-8-2-12 0"/>', half: '<path d="M8 4v6M6 6l2-2M5 19L19 5M14 15.5c0-3 4.5-3 4.5 0 0 2-4.5 2.5-4.5 5h4.5"/>', board: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M12 4v16M4 12h16"/><path d="M4 6a2 2 0 0 1 2-2h6v8H4zM12 12h8v6a2 2 0 0 1-2 2h-6z" fill="currentColor" stroke="none"/>', home: '<path d="M4 11l8-7 8 7M6 9.5V20h12V9.5M10 20v-6h4v6"/>', plus: '<path d="M12 5v14M5 12h14"/>', clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>', swap: '<path d="M4 8h14l-3-3M20 16H6l3 3"/>'};
  const ic = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[k]}</svg>`;

  function start(r, st){
    R0 = r; ST = st; r.mode = GM.opt.chessMode || 'turn';
    st.classList.add('gm-chess'); if (!CHS_THEMES[r.mode] && !MODES.some(m => m[0] === r.mode)) r.mode = 'turn'; theme();
    CHS_SETS.forEach(s => { if (s === chSet()) 'wb'.split('').forEach(a => 'kqrbnp'.split('').forEach(k => { new Image().src = chSrc(a, k, s); })); });
    // Play again goes straight back into the same mode
    if (r.replay){ begin(); return; }
    const to = NEXT; NEXT = ''; if (to === 'review'){ openGame(0); return; } page(to || 'home');
  }

  /* ---- what's kept: {save: {guide id: the game in progress}, games: the last 100 finished, newest first} ---- */
  let NEXT = '';
  const kept = () => { const k = store.get('fb.chess', null) || {}; return {save: k.save || {}, games: k.games || []}; };
  const keep = fn => { const k = kept(); fn(k); try { store.set('fb.chess', k); } catch(e){} };
  const saved = gid => { const x = kept().save[gid]; return x && BOTS[x.p.w] ? x : null; };
  const foe = p => BOTS[p.w] ? chPlayer(p.w, p.pace) : {...p};
  // your chess rating in a mode, and what a result does to it (new players move faster)
  const LEVELS = [['easy', 'Easier', -300], ['even', 'Even', 0], ['hard', 'Harder', 300]], levelNow = () => LEVELS.find(l => l[0] === GM.opt.chessLevel) || LEVELS[1];
  // all the worlds share one rating, kept as 'worlds'. They used to have one each: until the next game in a world is
  // over, what was won and lost in each of them is added up here
  const rateKey = m => CHS_THEMES[m] ? 'worlds' : m;
  function modeRec(m){ const all = (GM.rec.chess && GM.rec.chess.modes) || {}, k = rateKey(m); if (all[k] || k !== 'worlds') return all[k] || {p: 0, w: 0};
    const old = Object.keys(CHS_THEMES).map(t => all[t]).filter(Boolean), sum = f => old.reduce((t, x) => t + f(x), 0);
    return old.length ? {p: sum(x => x.p), w: sum(x => x.w), n: sum(x => x.n || 0), r: Math.max(100, 900 + sum(x => (x.r || 900) - 900))} : {p: 0, w: 0}; }
  const myRating = m => modeRec(m).r || 900;
  function ratingChange(m, score, foes){ const me = myRating(m), n = modeRec(m).n || 0, K = n < 5 ? 64 : n < 15 ? 40 : 24, exp = foes.reduce((t, p) => t + 1 / (1 + Math.pow(10, (p.r - me) / 400)), 0) / foes.length;
    const d = Math.round(K * (score - exp)); return Math.max(100, me + (score === 1 ? Math.max(1, d) : d)) - me; }
  const slim = p => ({w: p.w, name: p.name, r: p.r, acc: p.acc, spd: p.spd, pace: p.pace});
  function saveGame(){ const r = R0; if (r.done || !chTurns(r.mode) || !r.moves) return;
    keep(k => { k.save[r.gid] = {at: Date.now(), mode: r.mode, p: slim(r.ps[1]), mc: r.mc, tc: r.tc, clock: r.tc ? [clockLeft(0), clockLeft(1)] : null, mv: mvText(r.moves), miss: missText(r.moves), log: r.log, secs: Math.round((Date.now() - r.t0) / 1000), src: r.srcTitle}; }); }
  const dropSave = () => keep(k => { delete k.save[R0.gid]; });
  const mvText = l => l.map(m => m.skip ? '-' : (m.forced ? '?' : '') + m.t), missText = l => l.map((m, k) => m.miss && [k, m.miss.q, m.miss.p, m.miss.a]).filter(Boolean);
  // a game from its moves ('-' = a turn lost to a question, '?' in front = a move forced by one), and the questions you missed in it
  function rebuild(mv, mc, miss, mode){
    const c = chGame(mode), moves = [];
    for (const t of mv){ if (t === '-'){ const me = c.turn() === mc; skipOn(c); moves.push({t: 'missed', skip: true, me, fen: c.fen()}); continue; }
      const forced = t[0] === '?', me = c.turn() === mc, m = c.move(forced ? t.slice(1) : t); if (!m) break; moves.push({t: m.san, fen: c.fen(), from: m.from, to: m.to, ...(forced ? {forced, me} : {})}); }
    (miss || []).forEach(([k, q, p, a]) => { if (moves[k]) moves[k].miss = {q, p, a}; });
    return {c, moves, mode, first: chGame(mode)};
  }

  /* ---- the home screen and the pages beside it ---- */
  const PAGES = [['home', 'Home', 'home'], ['new', 'New game', 'plus'], ['modes', 'Worlds', 'globe'], ['games', 'Review games', 'clock'], ['look', 'Board', 'board']];
  const shell = (on, h, cls) => `<div class="chs chs-hub ${cls || ''}"><nav class="chs-nav" aria-label="Chess"><div class="chs-logo">${chPiece('w', 'n')}<b>Chess</b></div>${PAGES.map(([k, t, i]) => `<button data-cpage="${k}" class="${k === on ? 'on' : ''}"${k === on ? ' aria-current="page"' : ''}>${ic(i)}<span>${t}</span></button>`).join('')}<button class="out" data-gx="leave">${ic('back')}<span>Leave</span></button></nav><div class="chs-pg">${h}</div></div>`;
  function page(k){
    const r = R0; r.page = k; r.show = null;
    if (k === 'home') r.mode = MODES.some(m => m[0] === GM.opt.chessMode) ? GM.opt.chessMode : 'turn'; ST.className = ST.className.replace(/ ?chs-th\S*/g, ''); chSnd.th = null; theme(); if (k === 'new'){ plain(); setup(); } else if (k === 'modes'){ if (!th()) r.mode = CHS_THEMES[GM.opt.chessTheme] ? GM.opt.chessTheme : Object.keys(CHS_THEMES)[0]; themeSetup(); } else if (k === 'games') gamesPage(); else if (k === 'look') lookPage(); else home();
    ST.scrollTop = 0;
  }
  // leaving a game or its results for one of the pages starts the stage over, so nothing from the game keeps running
  const goPage = k => { const r = R0; if (!r.ps) return page(k); saveGame(); NEXT = k; gmStart(guideById(r.gid), 'chess', false); };
  const ago = t => { const d = (Date.now() - t) / 60000; return d < 1 ? 'Just now' : d < 60 ? `${Math.floor(d)} min ago` : d < 1440 ? `${Math.floor(d / 60)} h ago` : new Date(t).toLocaleDateString(undefined, {month: 'short', day: 'numeric'}); };
  const modeName = m => MODES.find(x => x[0] === m)[1], tcKey = tc => tc ? `${tc.base}+${tc.inc}` : 'none';
  const gameRow = (x, i) => { const p = foe(x.p), four = x.mode === 'four', open = x.lg || (chTurns(x.mode) && x.mv.length);
    return `<${open ? `button data-cgame="${i}"` : 'div'} class="chs-row"><i class="${x.won ? 'w' : x.won === null ? 'd' : 'l'}">${x.won ? 'Won' : x.won === null ? 'Draw' : four ? gmOrd(x.place || 2) : 'Lost'}</i><span class="who">${p.b ? gmAv(p) : ''}<b>${esc(p.name)}</b>${four ? '<small>and 2 others</small>' : ''}</span><span class="md">${modeName(x.mode)}${chTurns(x.mode) ? `<small>${tcName(tcKey(x.tc))}</small>` : ''}</span><span class="nm">${x.q[0]}/${x.q[1]}<small>right</small></span><span class="nm">${chTurns(x.mode) ? Math.ceil(x.mv.length / 2) : gmClock(x.secs)}<small>${chTurns(x.mode) ? 'moves' : 'long'}</small></span><span class="dt">${x.d == null ? '' : `<i class="${x.d >= 0 ? 'up' : 'down'}">${x.d >= 0 ? '+' : '−'}${Math.abs(x.d)}</i>`}${ago(x.at)}</span><span class="rv">${open ? 'Review' : ''}</span></${open ? 'button' : 'div'}>`; };
  // what the home board plays: your last few games and the famous ones, taking turns, your newest first
  function playlist(games){
    const own = games.map((x, i) => ({x, i})).filter(o => o.x.mode === 'turn' && o.x.mv.length > 5).slice(0, 6).map(({x, i}) => ({mv: x.mv, mc: x.mc, op: foe(x.p), i}));
    const fam = gmShuffle(CHS_FAMOUS).map(([w, b, at, mv]) => ({mv: mv.split(' '), mc: 'w', w, b, at})), out = [];
    while (own.length || fam.length){ if (own.length) out.push(own.shift()); if (fam.length) out.push(fam.shift()); }
    return out;
  }
  function home(){
    const r = R0, K = kept(), sv = saved(r.gid), m = r.mode, T = CHS_THEMES[m];
    const op = sv ? foe(sv.p) : null, n = sv ? Math.floor(sv.mv.length / 2) + 1 : 0;
    const line = (p, side) => p === 'me' ? myAvatar('gm-av') + '<b>You</b>' : typeof p === 'string' ? chPiece(side, 'k') + `<b>${p}</b>` : gmAv(p) + `<b>${esc(p.name)}</b>`;
    ST.innerHTML = shell('home', `<div class="chs-h1"><div class="chs-col"><button class="chs-hb" id="chHB"><div class="chs-hp"></div><div class="chs-bw"><div id="chBoard"></div></div><div class="chs-hp"></div></button></div>
        <div class="chs-acts">${sv ? `<button class="chs-act hot" data-cx="resume"><span>${gmAv(op)}</span><b>Continue</b><small>${esc(op.name)}, move ${n}${sv.clock ? `, ${clockText(sv.clock[0])} left` : ''}</small></button>` : ''}
          <button class="chs-act${sv ? '' : ' hot'}" data-cx="quick"><span>${T ? chPiece('w', 'k', T.set) : m === 'four' ? chPiece('r', 'k') : chPiece('w', m === 'live' ? 'n' : 'p')}</span><b>Play ${m === 'turn' ? (tcNow() === 'none' ? 'without a clock' : tcName(tcNow())) : T ? T.n : modeName(m).toLowerCase()}</b><small>${m === 'four' ? 'Three players' : 'Someone'} ${{easy: 'below', even: 'near', hard: 'above'}[levelNow()[0]]} your rating</small></button>
          <button class="chs-act" data-cpage="new"><span>${ic('plus')}</span><b>New game</b><small>Mode, clock, color and what you study</small></button>
          <div class="chs-recs">${[...MODES.filter(m => !CHS_THEMES[m[0]]), [T ? m : Object.keys(CHS_THEMES)[0], 'Worlds']].map(([k, t]) => { const x = modeRec(k); return `<div><span>${modeArt(k)}</span><b>${x.p ? myRating(k) : '–'}</b><small>${t}</small><small>${x.p ? `${x.w} of ${x.p} won` : 'Not played yet'}</small></div>`; }).join('')}</div></div></div>
      ${K.games.length ? `<section class="chs-sec"><h2>Past games${K.games.length > 5 ? '<button class="chs-link" data-cpage="games">See all</button>' : ''}</h2><div class="chs-rows">${K.games.slice(0, 5).map(gameRow).join('')}</div></section>` : ''}`, 'chs-home' + (K.games.length ? '' : ' first'));
    const flat = c => c.board().flat().map(p => p ? {a: p.color, k: p.type} : null), at = (k, G, anim) => { const c = k < 0 ? G.first : chGame(G.mode, G.moves[k].fen), l = k < 0 ? null : G.moves[k]; chsBoard.set({pcs: flat(c), last: l && l.from ? [sqI(l.from), sqI(l.to)] : null, anim}); };
    // put a game on the board, from your side if it's yours; pressing the board opens it (or carries on with it)
    const hb = $('#chHB'), names = hb.querySelectorAll('.chs-hp');
    const show = o => { names[0].innerHTML = line(o.op || o.b, 'b'); names[1].innerHTML = o.op ? line('me') : line(o.w, 'w') + `<small>${o.at}</small>`;
      delete hb.dataset.cx; delete hb.dataset.cgame; if (o.save) hb.dataset.cx = 'resume'; else if (o.op) hb.dataset.cgame = o.i;
      hb.disabled = !o.op; hb.setAttribute('aria-label', o.save ? 'Continue your game' : o.op ? `Look at your game against ${o.op.name}` : `${o.w} against ${o.b}, ${o.at}`);
      chsBoard.make($('#chBoard'), 8, o.mc === 'b', null, null, CHS_THEMES[o.mode]); return rebuild(o.mv, o.mc, null, o.mode); };
    if (sv){ const G = show({...sv, op, save: 1}); at(G.moves.length - 1, G, false); return; }
    const list = playlist(K.games); let q = 0, G = show(list[0]);
    if (GT.still || matchMedia('(prefers-reduced-motion: reduce)').matches){ at(G.moves.length - 1, G, false); return; }
    // each game plays through, rests on its last position, then makes way for the next
    let k = -1; at(-1, G, false);
    const run = () => { if (!hb.isConnected) return;
      if (k < G.moves.length - 1){ at(++k, G); gmLater(run, k === G.moves.length - 1 ? 4500 : 1200); return; }
      hb.classList.add('swap'); gmLater(() => { if (!hb.isConnected) return; q = (q + 1) % list.length; G = show(list[q]); k = -1; at(-1, G, false); hb.classList.remove('swap'); gmLater(run, 1500); }, 350); };
    gmLater(run, 1400);
  }
  function gamesPage(){
    const g = kept().games;
    ST.innerHTML = shell('games', `<section class="chs-sec"><h2>Review games</h2>${g.length ? `<div class="chs-rows">${g.map(gameRow).join('')}</div>` : `<div class="chs-none">${chPiece('w', 'p')}<p>No games yet.</p><button class="chs-btn hot" data-cpage="new">New game</button></div>`}</section>`);
  }
  function lookPage(){
    ST.innerHTML = shell('look', `<div class="chs-main"><div class="chs-col"><div class="chs-bw"><div id="chBoard"></div></div></div><div class="chs-side"><div class="chs-scroll">${looks()}</div></div></div>`, 'chs-new');
    const m = R0.mode; R0.mode = 'turn'; preview(); R0.mode = m;
  }
  // stepping through a finished game
  function openGame(i){
    const r = R0, x = kept().games[i]; if (!x) return; if (x.lg) return openLive(x); const G = rebuild(x.mv, x.mc, x.miss, x.mode);
    Object.assign(r, {past: x, mode: x.mode, done: true, phase: 'over', mc: x.mc, tc: null, sel: null, view: null, c: G.c, moves: G.moves, last: G.moves[G.moves.length - 1] || null, fen0: G.first.fen(), ps: [{me: true, name: 'You'}, foe(x.p)]});
    layout('Game review', `${tcName(tcKey(x.tc))} · ${ago(x.at)}`); ST.querySelector('.chs').classList.add('over');
r.gi = i; r.tab = 'over'; $('#chQ').innerHTML = `<div class="chs-rv"><div class="chs-tabs"><button data-ctab="over">Overview</button><button data-ctab="move">Moves</button></div><div id="chGraph"></div><div id="chRv"></div><div id="chMissed"></div></div>`;
    $('.chs-bw', ST).insertAdjacentHTML('afterbegin', '<div class="chs-eval" id="chEval" aria-hidden="true"><i></i><b></b></div>');
    turnDraw(); reviewStart();
  }

  /* ---- the review: Stockfish goes through the game position by position, and the screen fills in as it does ---- */
  function reviewStart(){
    const r = R0, x = r.past, n = r.moves.length, rv = r.rv = {ev: [], j: []};
    if (x.rv && x.rv.length === n + 1){ rv.ev = x.rv.map(([cp, best, cp2, pv]) => ({cp, best, cp2, pv: pv ? pv.split(' ') : null})); judge(); reviewDraw(); return; }
    const E = r.eng = th() ? chtEngine(th()) : chrEngine(), fen = k => k < 0 ? r.fen0 : r.moves[k].fen;
    const step = k => { if (R0 !== r || GMR !== r){ E.stop(); return; }
      if (k > n){ E.stop(); r.eng = null; keep(q => { const g = q.games.find(o => o.at === x.at); if (g) g.rv = rv.ev.map(e => [e.cp, e.best, e.cp2, ...(e.pv ? [e.pv.join(' ')] : [])]); }); chSnd('offer'); reviewDraw(); turnDraw(); return; }
      const got = e => { if (R0 !== r || GMR !== r){ E.stop(); return; } if (!e){ E.stop(); rv.dead = 1; reviewDraw(); return; } rv.ev[k] = e; judge(); reviewDraw(); step(k + 1); };
      const over = chrOver(chGame(r.mode, fen(k - 1))); if (over) setTimeout(() => got(over), 0); else E.look(fen(k - 1), got); };
    reviewDraw(); step(0);
  }
  function judge(){ const r = R0, rv = r.rv; for (let k = rv.j.length; k < r.moves.length && rv.ev[k + 1]; k++) rv.j[k] = chrJudge(r.moves, rv.ev, r.fen0, k, rv.j[k - 1], r.mode); }
  const mineAt = k => { if (R0.lr) return R0.moves[k].s === 0; const f = (k ? R0.moves[k - 1].fen : R0.fen0).split(' ')[1]; return f === R0.mc; };
  const bestSan = k => { const u = R0.rv.ev[k] && R0.rv.ev[k].best; if (!u) return ''; const m = chGame(R0.mode, k ? R0.moves[k - 1].fen : R0.fen0).move(chUci(u)); return m ? m.san : ''; };
  // a move as written; in a themed mode the piece's letter is its picture, and ↓ is a piece being placed
  const sanH = (m, side) => { const T = th(); if (!T || m.skip) return m.t; const a = army(m.s != null ? m.s : side); return m.t.replace(/^[A-Z](?!-)|=[A-Z]/, x => (x[0] === '=' ? '=' : '') + chPiece(a, x[x.length - 1].toLowerCase(), T.set)).replace('@', '↓'); };
  const curMove = () => R0.view == null ? R0.moves.length - 1 : R0.view;
  function reviewDraw(){
    const r = R0, rv = r.rv, el = $('#chRv'); if (!rv || !el) return; const n = r.moves.length, k = curMove(), done = rv.j.length === n && rv.ev.length === n + 1, T = r.retry;
    ST.querySelectorAll('[data-ctab]').forEach(b => { b.classList.toggle('on', b.dataset.ctab === r.tab); b.setAttribute('aria-pressed', b.dataset.ctab === r.tab); });
    // the bar beside the board: how much of it is White's
    const e = rv.ev[T ? T.k : k + 1], bar = $('#chEval'); bar.hidden = !e; bar.classList.toggle('flip', chsBoard.flipped());
    if (e){ bar.style.setProperty('--w', Math.max(3, Math.min(97, chrWin(e.cp))) + '%'); bar.lastChild.textContent = chrScore(e.cp); bar.lastChild.className = e.cp >= 0 ? 'w' : 'b'; }
    // the graph: White's share of the board over the game, with a dot on the moves that turned it
    const X = i => i / Math.max(1, n) * 300, pts = rv.ev.map((v, i) => [X(i), 70 - chrWin(v.cp) * .7]);
    $('#chGraph').innerHTML = pts.length > 1 ? `<svg class="chs-graph" viewBox="0 0 300 70" preserveAspectRatio="none" role="img" aria-label="Who was winning, move by move"><rect width="300" height="70" fill="#12151a"/><path d="M0 70 ${pts.map(p => `L${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ')} L${pts[pts.length - 1][0].toFixed(1)} 70Z" fill="#e9ebee"/><path d="M0 35H300" stroke="#8b93a0" stroke-width="1" stroke-dasharray="3 3" vector-effect="non-scaling-stroke"/></svg>${rv.j.map((j, i) => ['brilliant', 'great', 'miss', 'mistake', 'blunder'].includes(j.l) ? `<i style="left:${(i + 1) / n * 100}%;top:${pts[i + 1][1] / 70 * 100}%;--c:${CHR[j.l][1]}"></i>` : '').join('')}<u style="left:${(k + 1) / n * 100}%"></u>` : '';
    if (rv.dead){ el.innerHTML = '<p class="chs-rvn">Stockfish couldn’t load, so this game can’t be reviewed right now. You can still step through the moves.</p>'; return; }
    const load = done ? '' : `<div class="chs-load"><span>Reviewing move ${Math.min(n, rv.ev.length)} of ${n}</span><i style="--p:${rv.ev.length / (n + 1) * 100}%"></i></div>`;
    let h;
    if (r.tab === 'over'){
      const side = me => rv.j.filter((_, i) => mineAt(i) === me), S = [side(true), side(false)], acc = S.map(chrAccuracy), cnt = (l, s) => S[s].filter(j => j.l === l).length;
      const av = p => p.me ? myAvatar('gm-av') : gmAv(p), x = r.past, lost = rv.j.map((j, i) => [j, i]).filter(([j, i]) => j.l === 'skip' && mineAt(i)).reduce((a, [j]) => a + j.loss, 0);
      h = `<div class="chs-rh ${x.won ? 'win' : x.won === null ? 'draw' : 'lose'}"><div><h2>${x.won ? 'You won' : x.won === null ? 'Draw' : 'You lost'}</h2><p>${x.why}</p></div></div>
        <div class="chs-acc"><div>${av(r.ps[0])}<b>${acc[0] == null ? '–' : acc[0].toFixed(1)}</b></div><span>Accuracy</span><div>${av(r.ps[1])}<b>${acc[1] == null ? '–' : acc[1].toFixed(1)}</b></div></div>
        ${done && rv.j.some((j, i) => CHR_BAD.slice(1).includes(j.l) && mineAt(i)) ? '<button class="chs-btn hot wide" data-crv="first">Go over your mistakes</button>' : ''}
        <div class="chs-cnt">${Object.keys(CHR).filter(l => l !== 'forced' && !(l === 'book' && th())).map(l => { const a = cnt(l, 0), b = cnt(l, 1); return `<button data-clab="${l}:1" ${a ? '' : 'disabled'} style="--c:${CHR[l][1]}">${a}</button><span>${chrIcon(l)}${CHR[l][0]}</span><button data-clab="${l}:0" ${b ? '' : 'disabled'} style="--c:${CHR[l][1]}">${b}</button>`; }).join('')}</div>
        ${done && lost >= 5 ? `<p class="chs-rvn">Missed questions cost you about ${Math.round(lost)}% of your winning chances in total. They don’t count against your accuracy.</p>` : ''}`;
    } else {
      const j = rv.j[k], m = r.moves[k], who = m && (mineAt(k) ? 'You' : esc(r.ps[1].name));
      if (T && T.think) h = '<div class="chs-card"><div class="chs-ct"><b>Checking that move…</b></div></div>';
      else if (T) h = `<div class="chs-card"><div class="chs-ct"><b>${T.ok ? `${sanH({t: T.san, s: 0})} ${T.best ? 'is the best move' : 'works too'}` : T.san ? `${sanH({t: T.san, s: 0})} isn’t it` : 'Find a better move'}</b></div><p>${T.busy ? 'Checking' : T.ok ? (T.best ? 'You found it.' : `Stockfish slightly prefers ${sanH({t: bestSan(T.k), s: 0})}.`) : T.san ? 'Have another go.' : `You played ${sanH(m, 0)} here.`}</p><div class="chs-cb">${T.ok ? '<button class="chs-btn hot" data-crv="next">Next mistake</button>' : '<button class="chs-btn" data-crv="answer">Show the answer</button>'}<button class="chs-btn" data-crv="stop">Back to the game</button></div></div>`;
      else if (k < 0 || !m) h = '<p class="chs-rvn">The starting position.</p>';
      else if (!j) h = '<p class="chs-rvn">Not reviewed yet.</p>';
      else { const bs = bestSan(k), bad = CHR_BAD.includes(j.l), own = mineAt(k);
        h = `<div class="chs-card" style="--c:${CHR[j.l][1]}"><div class="chs-ct">${chrIcon(j.l, 'lg')}<b>${m.skip ? `${who} missed a question` : `${sanH(m, armyOf(k))} ${CHR[j.l][3]}`}</b></div>
          ${m.skip ? `<p>${j.loss >= 2 ? `The lost turn cost ${own ? 'you' : 'them'} about ${Math.round(j.loss)}% of ${own ? 'your' : 'their'} winning chances.` : 'The lost turn didn’t hurt.'}</p>` : j.why ? `<p>${j.why}</p>` : ''}${bad && bs ? `<p>Best was <b>${sanH({t: bs, s: mineAt(k) ? 0 : 1})}</b>.</p>` : ''}
          ${bad && own ? '<div class="chs-cb"><button class="chs-btn hot" data-crv="retry">Try it again</button><button class="chs-btn" data-crv="next">Next mistake</button></div>' : ''}</div>`; }
    }
    h = load + h; if (el._h !== h){ el._h = h; el.innerHTML = h; }
    // on the board: the move's label on its square, and an arrow for what was better
    const j = rv.j[k], m = r.moves[k], b = rv.ev[k] && rv.ev[k].best;
    if (T || r.tab === 'over' || !j || m.skip) chsBoard.badge(null); else chsBoard.badge(sqI(m.to), chrIcon(j.l));
    const put = u => u[1] === '@';
    if (!T && r.tab === 'move' && j && CHR_BAD.includes(j.l) && b && !put(b)) chsBoard.arrow(sqI(b.slice(0, 2)), sqI(b.slice(2, 4))); else if (T && T.show && b && !put(rv.ev[T.k].best)) { const u = rv.ev[T.k].best; chsBoard.arrow(sqI(u.slice(0, 2)), sqI(u.slice(2, 4))); } else chsBoard.arrow(null);
  }
  // your next bad move after k (then round to the first)
  function nextBad(k){ const r = R0, l = r.rv.j.map((j, i) => i).filter(i => mineAt(i) && ['miss', 'mistake', 'blunder'].includes(r.rv.j[i].l)); if (!l.length) return; const to = l.find(i => i > k); r.tab = 'move'; r.retry = null; viewAt(to == null ? l[0] : to); }
  // trying a bad move again: the board goes back to just before it and takes your move
  function retry(k){ const r = R0; if (r.lr) return lrRetry(k); r.retry = {k, c: chGame(r.mode, k ? r.moves[k - 1].fen : r.fen0)}; r.sel = null; turnDraw(); }
  function retryMove(a, b, promotion){
    const r = R0, T = r.retry, res = T.c.move(a[0] === '@' ? {from: '@', drop: a[1], to: sqName(b)} : {from: sqName(a), to: sqName(b), promotion: promotion || (th() ? th().up[0] : 'q')}); if (!res) return false;
    const E0 = r.rv.ev[T.k], uci = chToUci(res), s = r.mc === 'w' ? 1 : -1, win = cp => s > 0 ? chrWin(cp) : 100 - chrWin(cp);
    T.san = res.san; T.last = res; T.show = 0; T.lock = 1; r.sel = null; chSnd(T.c.in_check() ? 'check' : res.captured ? 'take' : 'move');
    const end = (ok, best) => { if (R0 !== r || r.retry !== T) return; T.busy = 0; T.ok = ok; T.best = best; if (ok) chSnd('promo'); else { chSnd('no'); gmLater(() => { if (r.retry === T && !T.ok){ T.c.undo(); T.last = null; T.lock = 0; turnDraw(); } }, 900); } turnDraw(); };
    if (uci === E0.best || T.c.in_checkmate() || (T.c.goal && T.c.goal())) end(true, true);
    else { T.busy = 1; turnDraw(); const E = th() ? chtEngine(th()) : chrEngine(), over = chrOver(T.c), got = e => { E.stop(); end(!!e && win(E0.cp) - win(e.cp) < 4, false); }; if (over) got(over); else E.look(T.c.fen(), got); }
    return true;
  }
  /* ---- the review of a real time or 4 player game: the recording is played back, and the judge labels each move ---- */
  function openLive(x){
    const r = R0, four = x.mode === 'four', g = x.lg;
    Object.assign(r, {past: x, mode: x.mode, done: true, phase: 'over', mc: x.mc, tc: null, sel: null, view: null, retry: null, tab: 'over', only: false, ps: [{me: true, name: 'You'}, ...g.ps.map(foe)]});
    // every position, with the moves, your missed questions and the moves you ran out of time for, in order
    const ev = g.m.split(';').map(z => { const [t, s, from, to] = z.split(',').map(Number); return {t: t * 100, s, from, to}; }).concat(g.q.map(([t, q, p, a]) => ({t: t * 100, s: 0, miss: {q, p, a}})), g.w.map(t => ({t: t * 100, s: 0, slow: 1}))).sort((a, b) => a.t - b.t);
    const B = four ? fourBoard() : liveBoard(), shot = () => chlCopy(B), snaps = [shot()];
    ev.forEach(m => { if (m.from != null && B.cells[m.from]){ const P = B.cells[m.from]; m.k = P.k; m.took = B.cells[m.to] ? {k: B.cells[m.to].k, s: B.cells[m.to].s} : null; chDo(B, m.from, m.to); m.up = P.k !== m.k; P.rest = m.t + REST;
        if (m.took && m.took.k === 'k'){ B.out.push(m.took.s); if (four) B.cells.forEach((q, i) => { if (q && q.s === m.took.s) B.cells[i] = null; }); } }
      snaps.push(shot()); });
    r.moves = ev; r.rv = {j: []}; r.lr = {snaps, end: Math.max(1, x.secs * 1000, ev.length ? ev[ev.length - 1].t : 0), str: [four ? chlPoints(snaps[0], 4) : 50]};
    // how often a player moves in this game, which is what a rest of 8 seconds is measured against
    r.lr.gap = Math.max(3000, Math.min(12000, r.lr.end * r.ps.length / Math.max(1, ev.filter(m => m.from != null).length)));
    layout('Game review', `${modeName(x.mode)} · ${ago(x.at)}`); ST.querySelector('.chs').classList.add('over');
    $('#chQ').innerHTML = `<div class="chs-rv"><div class="chs-tabs"><button data-ctab="over">Overview</button><button data-ctab="move">Moves</button></div><div id="chGraph"></div><div id="chRv"></div></div>`;
    $('.chs-bw').insertAdjacentHTML('afterbegin', `<div class="chs-eval${four ? ' four' : ''}" id="chEval" aria-hidden="true">${four ? '<i></i><i></i><i></i><i></i>' : '<i></i><b></b>'}</div>`);
    const whose = (s, cap) => s === 0 ? (cap ? 'Your' : 'your') : `${esc(r.ps[s].name)}’s`, sq = i => four ? '' : sqName(i);
    // how it stood after move k: White's chance to win, or with 4 players the points each side has left
    const after = (m, j) => four ? chlPoints(snaps[r.rv.j.length], 4) : m.from == null ? r.lr.str[r.lr.str.length - 1] : (m.s === 0) === (r.mc === 'w') ? j.win : 100 - j.win, add = (m, j) => { r.rv.j.push(j); r.lr.str.push(after(m, j)); };
    if (x.rv && x.rv.length === ev.length){ x.rv.forEach((z, k) => add(ev[k], z ? {l: z[0], loss: z[1], why: z[2], best: [z[3], z[4]], cp: z[5], win: z[6]} : {l: 'skip', loss: 0})); r.lr.done = 1; lrDraw(); return; }
    const E = r.eng = chlEngine(), gone = () => { if (R0 === r && GMR === r) return false; E.stop(); return true; };
    const run = () => { if (gone()) return; const k = r.rv.j.length, m = ev[k];
      if (!m){ r.lr.done = 1; E.stop(); r.eng = null; keep(q => { const g = q.games.find(o => o.at === x.at); if (g) g.rv = r.rv.j.map(j => j.l === 'skip' ? 0 : [j.l, +j.loss.toFixed(1), j.why, ...j.best, j.cp, +j.win.toFixed(1)]); q.games.filter(o => o.lg && o.rv).slice(6).forEach(o => { delete o.rv; }); }); chSnd('offer'); lrDraw(); return; }
      if (m.from == null || !m.k){ add(m, {l: 'skip', loss: 0}); return run(); }
      E.look(snaps[k], m, r.lr.gap, four ? (m.s ? [8, 40000] : [9, 80000]) : [10, 90000], a => { if (gone()) return; if (!a){ E.stop(); r.eng = null; r.rv.dead = 1; lrPanel(); return; }
        add(m, chlJudge(snaps[k], m, a, ev[k - 1], sq, whose)); if (!r.retry) curMove() === k ? lrDraw() : lrPanel(); run(); }); };
    lrDraw(); setTimeout(run, 30);
  }
  const clock10 = t => gmClock(Math.floor(t / 1000));
  // a move in words: Nxe5 on the ordinary board, "Queen takes rook" on the big one, which has no square names
  const lrText = m => { if (m.miss) return 'missed a question'; if (m.slow) return 'ran out of time'; const N = CHS_NAME[m.k];
    return R0.mode === 'four' ? N[0].toUpperCase() + N.slice(1) + (m.took ? ` takes ${CHS_NAME[m.took.k]}` : m.up ? ' becomes a queen' : ' moves') : (m.k === 'p' ? (m.took ? sqName(m.from)[0] : '') : m.k.toUpperCase()) + (m.took ? 'x' : '') + sqName(m.to) + (m.up ? '=Q' : ''); };
  const lrDot = s => `<i class="chs-dot" style="--c:${CHS_DOT[army(s)]}"></i>`, lrName = s => s === 0 ? 'You' : esc(R0.ps[s].name);
  function lrDraw(){
    const r = R0, L = r.lr, T = r.retry, k = curMove(), B = T ? T.B : L.snaps[k + 1], m = T ? T.last : r.moves[k], now = T ? T.t : m ? m.t : 0, j = r.rv.j[k];
    const kg = B.cells.findIndex(P => P && P.s === 0 && P.k === 'k'), hit = kg >= 0 && kingHit(B, 0);
    chsBoard.set({pcs: B.cells.map(P => P ? {a: army(P.s), k: P.k, cool: chlRest(P, now) ? [Math.ceil(chlRest(P, now) / 1000), Math.min(1, chlRest(P, now) / REST)] : null} : null), last: m && m.from != null ? [m.from, m.to] : null, sel: r.sel, dots: T && r.sel != null ? targets(r.sel) : [], check: hit ? kg : -1, grab: mine});
    if (B.n === 8) capDraw(B.cells.filter(Boolean).map(P => [P.k, P.s]));
    if (!T && r.tab === 'move' && j && j.l !== 'skip') chsBoard.badge(r.moves[k].to, chrIcon(j.l)); else chsBoard.badge(null);
    const bad = !T && r.tab === 'move' && j && CHR_BAD.includes(j.l), show = bad ? j.best : T && T.show ? r.rv.j[T.k].best : null; if (show) chsBoard.arrow(...show); else chsBoard.arrow(null);
    ST.querySelector('.chs').classList.toggle('viewing', r.view != null);
    const pl = $('#chPlayers'); if (pl) pl.innerHTML = r.ps.map((p, s) => `<div class="chs-pl${B.out.includes(s) ? ' out' : ''}" style="--c:${CHS_DOT[army(s)]}">${p.me ? myAvatar('gm-av') : gmAv(p)}<b>${lrName(s)}</b><small>${B.out.includes(s) ? 'Out' : B.cells.filter(P => P && P.s === s).length}</small></div>`).join('');
    ST.querySelector('.chs').classList.toggle('taball', r.tab === 'over');
    lrPanel();
    // the list: every move with its time; "Only your moves" thins it out, for the arrows too
    const el = $('#chLog'), rows = r.moves.map((x, i) => r.only && x.s ? '' : `<button class="chs-lm${x.from == null ? ' skip' : ''}${i === k ? ' on' : ''}" data-cmv="${i}"><span>${clock10(x.t)}</span>${lrDot(x.s)}<em>${lrText(x)}</em>${r.rv.j[i] && ['great', 'inaccuracy', 'miss', 'mistake', 'blunder'].includes(r.rv.j[i].l) ? chrIcon(r.rv.j[i].l) : ''}</button>`).join('');
    const h = `<button class="chs-only${r.only ? ' on' : ''}" data-conly aria-pressed="${!!r.only}">Only your moves</button><div>${rows}</div>`;
    if (el._h !== h){ const top = el.scrollTop; el._h = h; el.innerHTML = h; el.scrollTop = top; const on = el.querySelector('.on.chs-lm'); if (on) keepSeen(el, on); }
  }
  function lrPanel(){
    const r = R0, L = r.lr, x = r.past, n = r.moves.length, k = curMove(), J = r.rv.j, T = r.retry, four = r.mode === 'four', N = r.ps.length, el = $('#chRv'); if (!el) return;
    ST.querySelectorAll('[data-ctab]').forEach(b => { b.classList.toggle('on', b.dataset.ctab === r.tab); b.setAttribute('aria-pressed', b.dataset.ctab === r.tab); });
    // who stands how strong: the bar beside the board and the graph over time (White's share, or a line for each player)
    const share = v => v, st = L.str[(T ? T.k - 1 : k) + 1], bar = $('#chEval');
    bar.hidden = st == null; if (st && four){ const all = st.reduce((a, b) => a + b, 0) || 1; [...bar.children].forEach((e, s) => { e.style.cssText = `height:${st[s] / all * 100}%;background:${CHS_DOT[ARMY4[s]]};order:${3 - s}`; }); }
    else if (st != null){ bar.classList.toggle('flip', chsBoard.flipped()); bar.style.setProperty('--w', Math.max(0, Math.min(100, share(st))) + '%'); }
    const X = i => (i ? r.moves[i - 1].t : 0) / L.end * 300, top = four ? Math.max(...L.str.flat(), 1) : 100, Y = v => 68 - v / top * 66, G = $('#chGraph'), step = pts => pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
    const body = four ? r.ps.map((_, s) => { const end = L.str.findIndex(v => !v[s]), l = end < 0 ? L.str : L.str.slice(0, end + 1); return `<path d="${step(l.map((v, i) => [X(i), Y(v[s])]))}" fill="none" stroke="${CHS_DOT[ARMY4[s]]}" stroke-width="${s ? 1.6 : 3}" vector-effect="non-scaling-stroke"/>`; }).reverse().join('')
      : (() => { const p = L.str.map((v, i) => [X(i), 70 - share(v) * .7]); return `<path d="${step([[0, 70], ...p, [p[p.length - 1][0], 70]])}Z" fill="#e9ebee"/><path d="M0 35H300" stroke="#8b93a0" stroke-dasharray="3 3" vector-effect="non-scaling-stroke"/>`; })();
    const gh = `<svg class="chs-graph" viewBox="0 0 300 70" preserveAspectRatio="none" role="img" aria-label="How strong each player was over the game"><rect width="300" height="70" fill="#12151a"/>${body}</svg>${J.map((j, i) => r.moves[i].s === 0 && ['great', 'miss', 'mistake', 'blunder'].includes(j.l) ? `<i style="left:${X(i + 1) / 3}%;top:${(four ? Y(L.str[i + 1][0]) : 70 - share(L.str[i + 1]) * .7) / .7}%;--c:${CHR[j.l][1]}"></i>` : '').join('')}<u style="left:${X(k + 1) / 3}%"></u>`;
    if (G._h !== gh){ G._h = gh; G.innerHTML = gh; }
    const load = L.done ? '' : r.rv.dead ? '<p class="chs-rvn">Stockfish didn’t load, so there’s no review of this game right now. You can still go through the moves.</p>' : `<div class="chs-load"><span>Reviewing move ${J.length} of ${n}</span><i style="--p:${J.length / n * 100}%"></i></div>`;
    let h;
    if (r.tab === 'over'){
      const by = r.ps.map((_, s) => J.filter((_, i) => r.moves[i].s === s)), acc = by.map(chrAccuracy), mv = r.ps.map((_, s) => r.moves.filter(m => m.s === s && m.from != null)), last = s => { const o = r.moves.find(m => m.took && m.took.k === 'k' && m.took.s === s); return o ? o.t : L.end; };
      const cell = (l, s) => l === 'skip' ? (s ? x.lg.b[s] : x.lg.q.length) : by[s].filter(j => j.l === l).length, row = (t, f) => `<span>${t}</span>${r.ps.map((_, s) => f(s)).join('')}`;
      h = `<div class="chs-rh ${x.won ? 'win' : 'lose'}"><div><h2>${x.won ? 'You won' : four ? `You came ${gmOrd(x.place || 2)}` : 'You lost'}</h2><p>${x.why}</p></div></div>
        ${L.done && J.some((j, i) => r.moves[i].s === 0 && CHR_BAD.slice(1).includes(j.l)) ? '<button class="chs-btn hot wide" data-crv="first">Go over your mistakes</button>' : ''}
        <div class="chs-tbl" style="--k:${N}">${row('', s => `<div class="av"${four ? ` style="--c:${CHS_DOT[army(s)]}"` : ''} title="${lrName(s)}">${s ? gmAv(r.ps[s]) : myAvatar('gm-av')}</div>`)}
          ${row('Accuracy', s => `<b class="big">${acc[s] == null ? '–' : Math.round(acc[s])}</b>`)}${row('Moves a minute', s => `<b>${(mv[s].length / Math.max(.2, last(s) / 60000)).toFixed(1)}</b>`)}
          ${CHL_LABELS.map(l => row(chrIcon(l) + CHR[l][0], s => { const c = cell(l, s), go = c && (l !== 'skip' || !s); return `<button ${go ? `data-clab="${l}:${s}"` : 'disabled'} class="${c ? 'n' : ''}" style="--c:${CHR[l][1]}">${c}</button>`; })).join('')}</div>
        ${x.lg.w.length ? `<p class="chs-rvn">You ran out of time to move ${x.lg.w.length === 1 ? 'once' : `${x.lg.w.length} times`}.</p>` : ''}`;
    } else {
      const j = J[k], m = r.moves[k];
      if (T) h = `<div class="chs-card"><div class="chs-ct"><b>${T.ok ? `${four ? 'That' : T.san} ${T.best ? 'is the best move' : 'works too'}` : T.san ? `${four ? 'That' : T.san} isn’t it` : 'Find a better move'}</b></div><p>${T.ok ? (T.best ? 'You found it.' : 'It’s about as good as the best one.') : T.san ? 'Have another go.' : `${four ? 'You moved the ' + CHS_NAME[r.moves[T.k].k] : 'You played ' + lrText(r.moves[T.k])} here. Resting pieces can’t move.`}</p><div class="chs-cb">${T.ok ? '<button class="chs-btn hot" data-crv="next">Next mistake</button>' : '<button class="chs-btn" data-crv="answer">Show the answer</button>'}<button class="chs-btn" data-crv="stop">Back to the game</button></div></div>`;
      else if (!m) h = '<p class="chs-rvn">The starting position.</p>';
      else if (m.miss) h = `<div class="chs-mq"><small>${clock10(m.t)}: you missed a question</small><p>${qInline(m.miss.q)}</p><div class="no"><span>You picked</span>${qInline(m.miss.p)}</div><div class="ok"><span>Answer</span>${qInline(m.miss.a)}</div></div>`;
      else if (m.slow) h = `<div class="chs-card"><div class="chs-ct">${chrIcon('skip', 'lg')}<b>You ran out of time</b></div><p>The ten seconds to move were up, so that answer was wasted.</p></div>`;
      else if (!j) h = '<p class="chs-rvn">Not reviewed yet.</p>';
      else { const bad = CHR_BAD.includes(j.l), own = m.s === 0; h = `<div class="chs-card"><div class="chs-ct">${chrIcon(j.l, 'lg')}<b>${lrText(m)} ${four ? `<span class="chs-lw">${CHR[j.l][0]}</span>` : CHR[j.l][3]}</b></div><p class="chs-by">${lrDot(m.s)}${lrName(m.s)}, ${clock10(m.t)}</p>${j.why ? `<p>${j.why}</p>` : ''}${bad ? '<p>The arrow shows a better move.</p>' : ''}${bad && own ? '<div class="chs-cb"><button class="chs-btn hot" data-crv="retry">Try it again</button><button class="chs-btn" data-crv="next">Next mistake</button></div>' : ''}</div>`; }
    }
    h = load + h; if (el._h !== h){ el._h = h; el.innerHTML = h; }
  }
  // trying one of your moves again, with the same pieces resting as there were then
  function lrRetry(k){ const r = R0, S = r.lr.snaps[k]; r.retry = {k, t: r.moves[k].t, B: {...S, out: S.out.slice(), cells: S.cells.map(P => P ? {...P} : P)}}; r.sel = null; lrDraw(); }
  function lrTry(a, b){
    const r = R0, T = r.retry; if (!T) return false; const S = r.lr.snaps[T.k], old = T.B, m = {from: a, to: b, k: old.cells[a].k, took: old.cells[b], t: T.t}, j = r.rv.j[T.k], first = j.best[0] === a && j.best[1] === b;
    T.B = chlCopy(old); chDo(T.B, a, b); m.up = T.B.cells[b].k !== m.k; T.last = m; T.show = 0; T.lock = 1; T.san = ''; T.think = 1; r.sel = null; chSnd(m.took ? 'take' : 'move');
    const got = (ok, best) => { if (r.retry !== T || R0 !== r) return; T.think = 0; T.san = lrText(m); T.ok = ok; T.best = best; if (ok) chSnd('promo'); else { chSnd('no'); gmLater(() => { if (r.retry === T){ T.B = old; T.last = null; T.lock = 0; lrDraw(); } }, 900); } lrDraw(); };
    if (first || (m.took && m.took.k === 'k')) got(true, true);
    else { let E = r.eng2; if (!E){ E = r.eng2 = chlEngine(); const iv = setInterval(() => { if (R0 !== r || GMR !== r){ E.stop(); clearInterval(iv); } }, 2000); } E.look(S, m, r.lr.gap, r.mode === 'four' ? [9, 80000] : [10, 90000], x => { if (R0 !== r || GMR !== r){ E.stop(); return; } const w = x ? chlWin(S, x.best.cp) - chlWin(S, x.got.cp) : 99; got(w < 2, w < .3); }); }
    lrDraw(); return true;
  }
  // carrying on with the saved game
  function resume(){
    const r = R0, x = saved(r.gid), g = guideById(r.gid); if (!x) return page('home');
    const pool = gmPool(g, gmSel(g)); if (pool.length < 4){ toast('Pick at least 4 questions or terms to play.'); return page('new'); }
    const mode = CHS_THEMES[x.mode] ? x.mode : 'turn', G = rebuild(x.mv, x.mc, x.miss, mode);
    Object.assign(r, {mode, pool, next: 0, log: x.log || [], mc: x.mc, tc: x.tc, clock: x.clock, run: null, srcTitle: x.src || '', t0: Date.now() - x.secs * 1000, live: [], ps: [{me: true, name: 'You'}, foe(x.p)],
      c: G.c, moves: G.moves, last: G.moves.length && G.moves[G.moves.length - 1].from ? G.moves[G.moves.length - 1] : null, fen0: G.first.fen(), skips: [0, 1].map(s => G.moves.filter(m => m.skip && !!m.me === !s).length), sel: null, view: null, drawAt: -99, phase: 'wait'});
    if (!th()) sfNewGame(); turnGo();
  }
  function theme(){ const T = th(); if (T && (R0.ps || R0.page === 'modes')){ ST.style.removeProperty('--sq-l'); ST.style.removeProperty('--sq-d'); return; } const b = CHS_BOARDS.find(x => x[0] === chBoardNow()); ST.style.setProperty('--sq-l', b[2]); ST.style.setProperty('--sq-d', b[3]); }

  /* ---- New game: the board as it will look on one side, everything to choose on the other ---- */
  const looks = () => `<div class="chs-opt"><b>Pieces</b><div class="chs-sets">${CHS_SETS.map(s => `<button class="chs-set${s === chSet() ? ' on' : ''}" data-cset="${s.id}" aria-pressed="${s === chSet()}"><span>${chPiece('w', 'k', s)}${chPiece('b', 'q', s)}${chPiece('w', 'n', s)}</span>${s.n}</button>`).join('')}</div></div>
    <div class="chs-opt"><b>Board</b><div class="chs-bds">${CHS_BOARDS.map(([id, n, l, d]) => `<button class="chs-bd${id === chBoardNow() ? ' on' : ''}" data-cbd="${id}" aria-pressed="${id === chBoardNow()}" title="${n}" aria-label="${n}" style="--l:${l};--d:${d}"><i></i></button>`).join('')}</div></div>`;
  const others = () => { const r = R0, n = r.mode === 'four' ? 3 : 1; if (!r.foes || r.foes.length !== n) r.foes = chFind(n, myRating(r.mode) + levelNow()[2]); return r.foes; };
  const seg = (list, cur, attr) => list.map(([v, h]) => `<button class="chs-seg${v === cur ? ' on' : ''}" ${attr}="${v}" aria-pressed="${v === cur}">${h}</button>`).join('');
  const clockOpt = () => `<div class="chs-opt"><b>Clock</b><div class="chs-tcs">${TCS.map(([n, l]) => `<span>${n}</span>${seg(l.map(([a, v]) => [v, a]), tcNow(), 'data-ctc')}`).join('')}<span></span><button class="chs-seg wide${tcNow() === 'none' ? ' on' : ''}" data-ctc="none" aria-pressed="${tcNow() === 'none'}">No clock</button></div></div>`;
  // the look of a themed mode on the whole stage: its lands behind everything, from the side of the army you play
  function dress(){ const T = th(); ST.className = ST.className.replace(/ ?chs-th\S*/g, '') + (T ? ` chs-th chs-th-${T.id}${R0.mc === 'b' ? ' chs-thb' : ''}` : ''); chSnd.th = T ? T.snd : null; theme(); }
  /* ---- Themed modes: the starting board in its own scene; the rule, the pieces and what to choose beside it ---- */
  function themeSetup(){
    const r = R0, T = th(), g = guideById(r.gid), was = ST.querySelector('.chs-scroll'), top = was ? was.scrollTop : 0, s = sideNow(); r.mc = s === 'b' ? 'b' : 'w'; dress();
    ST.innerHTML = shell('modes', `<div class="chs-main"><div class="chs-col"><div class="chs-bw"><div id="chBoard"></div></div></div>
      <div class="chs-side"><div class="chs-scroll">
        <div class="cht-pick">${Object.values(CHS_THEMES).map(t => `<button class="chs-mode${t === T ? ' on' : ''}" data-ctheme="${t.id}" aria-pressed="${t === T}"><span>${modeArt(t.id)}</span><b>${t.n}</b></button>`).join('')}</div>
        <div class="cht-t"><h2>${T.n}</h2><p>${T.sides.w} against ${T.sides.b}, one move at a time.</p></div>
        ${T.rule ? `<div class="cht-rule"><b>${T.rule[0]}</b><p>${T.rule[1]}</p></div>` : ''}
        <div class="chs-opt"><b>Play as</b><div class="chs-segs">${seg([['w', chPiece('w', 'k', T.set) + T.sides.w], ['r', `<span class="chs-half">${chPiece('w', 'k', T.set)}${chPiece('b', 'k', T.set)}</span>Random`], ['b', chPiece('b', 'k', T.set) + T.sides.b]], s, 'data-cside')}</div><small class="cht-n">${T.first} first.</small></div>
        <div class="chs-opt"><b>The pieces</b>${chtGuide(T, r.mc)}</div>
        <div class="chs-opt"><b>Opponent</b><div class="chs-foes">${others().map(p => `<span class="chs-foe">${gmAv(p)}<b>${esc(p.name)}</b><small>${p.r}</small></span>`).join('')}<button class="chs-ib" data-cx="swap" title="Someone else" aria-label="Someone else">${ic('swap')}</button></div></div>
        <div class="chs-opt"><b>Level</b><div class="chs-segs">${seg(LEVELS.map(([k, t]) => [k, t]), levelNow()[0], 'data-clevel')}</div></div>
        ${clockOpt()}
        <div class="chs-opt chs-src gs-opt" id="gsSrc">${gmSrcHtml(g)}</div>
      </div><div class="chs-foot" id="chNF"><button class="chs-go" data-cx="go">Play</button></div></div></div>`, 'chs-new');
    ST.querySelector('.chs-scroll').scrollTop = top;
    // tapping a piece on the board shows where it is in the list
    const c = chGame(r.mode); let on = null; const draw = () => chsBoard.set({pcs: c.board().flat().map(p => p ? {a: p.color, k: p.type} : null), sel: on, anim: false});
    chsBoard.make($('#chBoard'), 8, r.mc === 'b', null, {sel: () => on, drop(){}, move: () => false, down(i){ const p = c.b[i]; on = p ? i : null; draw(); ST.querySelectorAll('.cht-pc').forEach(e => { const hit = !!p && e.dataset.kind === p.type; e.classList.toggle('on', hit); if (hit) e.scrollIntoView({block: 'center', behavior: GT.still ? 'auto' : 'smooth'}); }); return ''; }}, T);
    draw();
  }
  const resetup = () => R0.page === 'modes' ? themeSetup() : setup();
  function setup(){
    const r = R0, g = guideById(r.gid), four = r.mode === 'four', top = ST.querySelector('.chs-side') ? ST.querySelector('.chs-side').scrollTop : 0;
    ST.innerHTML = shell('new', `<div class="chs-main"><div class="chs-col"><div class="chs-bw"><div id="chBoard"></div></div></div>
      <div class="chs-side"><div class="chs-scroll">
        <div class="chs-modes">${MODES.filter(m => !CHS_THEMES[m[0]]).map(([k, t, d]) => `<button class="chs-mode${r.mode === k ? ' on' : ''}" data-cmode="${k}" aria-pressed="${r.mode === k}"><span>${modeArt(k)}</span><b>${t}</b><small>${d}</small></button>`).join('')}</div>
        <div class="chs-opt"><b>${four ? 'Opponents' : 'Opponent'}</b><div class="chs-foes">${others().map((p, i) => `<span class="chs-foe">${gmAv(p)}<b>${esc(p.name)}</b><small>${p.r}</small>${four ? `<i style="--c:${CHS_DOT[ARMY4[i + 1]]}"></i>` : ''}</span>`).join('')}<button class="chs-ib" data-cx="swap" title="Someone else" aria-label="Someone else">${ic('swap')}</button></div></div>
        <div class="chs-opt"><b>Level</b><div class="chs-segs">${seg(LEVELS.map(([k, t]) => [k, t]), levelNow()[0], 'data-clevel')}</div></div>
        ${four ? '' : `<div class="chs-opt"><b>Play as</b><div class="chs-segs">${seg([['w', chPiece('w', 'k') + 'White'], ['r', `<span class="chs-half">${chPiece('w', 'k')}${chPiece('b', 'k')}</span>Random`], ['b', chPiece('b', 'k') + 'Black']], sideNow(), 'data-cside')}</div></div>`}
        ${r.mode === 'turn' ? clockOpt() : ''}
        <div class="chs-opt chs-src gs-opt" id="gsSrc">${gmSrcHtml(g)}</div>
        <p class="chs-credit">Opponents think with <a href="https://stockfishchess.org/" target="_blank" rel="noopener">Stockfish</a> (GPL-3.0, <a href="https://github.com/official-stockfish/Stockfish" target="_blank" rel="noopener">source</a>).</p>
      </div><div class="chs-foot" id="chNF"><button class="chs-go" data-cx="go">Play</button></div></div></div>`, 'chs-new');
    ST.querySelector('.chs-side').scrollTop = top; preview();
  }
  function preview(){
    const r = R0, four = r.mode === 'four'; r.mc = sideNow() === 'b' ? 'b' : 'w';
    const B = four ? fourBoard() : liveBoard();
    chsBoard.make($('#chBoard'), B.n, !four && r.mc === 'b', four ? offFour : null);
    chsBoard.set({pcs: B.cells.map(P => P ? {a: army(P.s), k: P.k} : null), anim: false});
  }
  const modeArt = m => CHS_THEMES[m] ? chPiece('w', 'k', CHS_THEMES[m].set) + chPiece('b', 'k', CHS_THEMES[m].set) : m === 'turn' ? chPiece('w', 'k') + chPiece('b', 'k') : m === 'live' ? chPiece('w', 'n') + chPiece('b', 'n') : ARMY4.split('').map(a => chPiece(a, 'k')).join('');
  const bar = (t, sub, btns) => `<div class="chs-bar"><button class="chs-ib" data-cx="home" title="Chess home" aria-label="Chess home">${ic('back')}</button><div class="chs-t"><b>${t}</b>${sub ? `<small>${sub}</small>` : ''}</div><span class="g-bar-sp"></span>${btns || ''}</div>`;

  /* ---- the game screen: names and clocks around the board; question, moves and buttons beside it ---- */
  function plate(side){
    const r = R0, p = r.ps[side];
    return `<div class="chs-plate" data-plate="${side}">${p.me ? myAvatar('gm-av') : `<button data-bot="${p.w}" class="gm-avb">${gmAv(p)}</button>`}<div class="chs-pn"><b>${p.me ? 'You' : `<button data-bot="${p.w}">${esc(p.name)}</button>`}<small>${p.me ? (r.past ? '' : myRating(r.mode)) : p.r}</small></b><span class="chs-cap" data-cap="${side}"></span></div>${th() && th().checks ? `<span class="cht-ck" data-chk="${side}"></span>` : ''}${th() && th().crew ? `<span class="cht-cr">Pieces<b data-crew="${side}"></b></span>` : ''}<span class="chs-ps" data-pstat="${side}"></span>${chTurns(r.mode) && r.tc ? `<span class="chs-clock ${army(side)}" data-clock="${side}">${clockText(r.clock[side])}</span>` : ''}</div>`;
  }
  function layout(title, sub){
    const r = R0, four = r.mode === 'four', turn = chTurns(r.mode), T = th(), b = (a, t, i) => `<button class="chs-ib" data-cnav="${a}" title="${t}" aria-label="${t}">${ic(i)}</button>`;
    dress(); ST.innerHTML = `<div class="chs chs-play${four ? ' four' : ''}">${bar(title, sub, `<button class="chs-ib" data-cx="flip" title="Flip the board" aria-label="Flip the board">${ic('flip')}</button>${T ? `<button class="chs-ib wd" data-cx="look" title="How the pieces move">${ic('book')}<span>Pieces</span></button>` : `<button class="chs-ib" data-cx="look" title="Pieces and board" aria-label="Pieces and board">${ic('gear')}</button>`}`)}
      <div class="chs-main"><div class="chs-col">${four || T ? '' : plate(1)}<div class="chs-bw"><div id="chBoard"></div></div>${four || T ? '' : plate(0)}</div>
      <div class="chs-side">${T ? plate(1) : ''}<div class="chs-q" id="chQ"></div>${four ? '<div class="chs-players" id="chPlayers"></div>' : ''}
        <div class="chs-mvs">${turn ? '<div class="chs-open" id="chOpen"></div>' : ''}<div id="chLog" class="${turn ? 'chs-moves' : 'chs-live'}"></div></div>
        ${T ? plate(0) : ''}<div class="chs-foot" id="chFoot"></div></div></div></div>`;
    foot(); ST.scrollTop = 0;
    r.peek = null; chsBoard.make($('#chBoard'), four ? 14 : 8, !four && r.mc === 'b', four ? offFour : null, {
      sel: () => r.sel,
      down(i){ if (r.view != null && !r.retry && !r.past){ viewAt(null); return; } if (r.drop){ const k = r.drop, ok = dropAt(k).includes(i); r.drop = null; if (ok){ if (r.retry) retryMove('@' + k, i); else turnMove({from: '@', drop: k, to: sqName(i)}, true); return; } } if (r.sel != null && targets(r.sel).includes(i)){ tryMove(r.sel, i); return; }
        const g = mine(i); if (g && r.sel !== i) chSnd('lift'); r.sel = g ? i : null; r.peek = T && !g && r.peek !== i && shown().b[i] ? i : null;   // in a themed mode, tapping a piece you can't move shows where it goes
        redraw(); return g ? 'grab' : ''; },
      drop(){ r.sel = null; redraw(); },
      move(a, b){ if ((r.view != null && !r.retry) || !mine(a) || !targets(a).includes(b)){ chSnd('no'); return false; } return tryMove(a, b); }}, T);
    r.flipped = false;
  }
  function foot(ask){
    const f = $('#chFoot'), r = R0; if (!f) return; const nav = (a, t) => `<button class="chs-ib" data-cnav="${a}" title="${t}" aria-label="${t}">${ic(a)}</button>`;
    f.innerHTML = ask ? `<span class="chs-ask">${ask === 'resign' ? 'Resign this game?' : ask === 'leave' ? 'Leave this game? It can’t be picked up again.' : `Offer ${esc(r.ps[1].name)} a draw?`}</span><button class="chs-btn" data-cx="no">No</button><button class="chs-btn hot" data-cx="${ask}-yes">Yes</button>`
      : `${chTurns(r.mode) || r.past ? `${nav('first', 'First position')}${nav('prev', 'Back a move (←)')}${nav('next', 'Forward a move (→)')}${nav('last', 'Back to the game')}` : ''}<span class="g-bar-sp"></span>${r.done ? '' : `${chTurns(r.mode) ? `<button class="chs-btn" data-cx="draw">${ic('half')}Draw</button>` : ''}<button class="chs-btn" data-cx="resign">${ic('flag')}Resign</button>`}`;
  }
  // whatever the mode: is this a piece I can move right now, where can it go, and moving it
  const turnMode = () => chTurns(R0.mode);
  function mine(i){ const r = R0; if (r.lr){ const T = r.retry, P = T && T.B.cells[i]; return !!P && P.s === 0 && !T.ok && !T.lock && !chlRest(P, T.t); } if (r.retry){ const p = r.retry.c.get(sqName(i)); return !r.retry.ok && !r.retry.lock && !!p && p.color === r.mc; } if (r.phase !== 'move' || r.done) return false; if (turnMode()){ const p = r.c.get(sqName(i)); return !!p && p.color === r.mc; } const P = r.B.cells[i]; return !!P && P.s === 0 && !resting(P); }
  // castling works both ways: the king two squares over, or the king onto the rook
  const rookOf = m => sqI((m.flags.includes('k') ? 'h' : 'a') + m.from[1]);
  function castleTo(c, a, b){ const m = c.moves({square: sqName(a), verbose: true}).find(x => /[kq]/.test(x.flags) && rookOf(x) === b); return m ? sqI(m.to) : b; }
  function targets(i){ if (!mine(i)) return []; if (R0.lr) return chMoves(R0.retry.B, i); return turnMode() ? [...new Set((R0.retry ? R0.retry.c : R0.c).moves({square: sqName(i), verbose: true}).flatMap(m => /[kq]/.test(m.flags) ? [sqI(m.to), rookOf(m)] : [sqI(m.to)]))] : chMoves(R0.B, i); }
  // a taken piece waiting to be placed (themes with a hand): where it can go
  const handOn = () => { const r = R0, T = r.retry; return !!(th() && th().hand) && (T ? !T.ok && !T.lock : r.phase === 'move' && !r.done && r.view == null); };
  const dropAt = k => handOn() ? shown().list().filter(m => m.drop === k).map(m => sqI(m.to)) : [];
  const redraw = () => turnMode() ? turnDraw() : liveDraw();
  function tryMove(a, b){
    const r = R0;
    if (r.lr) return lrTry(a, b);
    if (turnMode()) b = castleTo(r.retry ? r.retry.c : r.c, a, b);
    if (r.retry){ if (r.retry.c.moves({square: sqName(a), verbose: true}).some(x => x.to === sqName(b) && x.promotion)){ chsBoard.promo(b, r.mc, k => { if (k) retryMove(a, b, k); else turnDraw(); }); return false; } return retryMove(a, b); }
    if (!turnMode()){ liveMove(0, a, b); r.phase = 'wait'; gmLater(liveAsk, 500); return true; }
    const m = {from: sqName(a), to: sqName(b)}, up = r.c.moves({square: m.from, verbose: true}).some(x => x.to === m.to && x.promotion);
    if (!up) return turnMove(m, true);
    r.sel = null; r.phase = 'promo'; turnDraw();
    chsBoard.promo(b, r.mc, k => { if (R0 !== r || r.phase !== 'promo' || r.done) return; r.phase = 'move'; if (k) turnMove({...m, promotion: k}, true); else turnDraw(); });
    return false;
  }
  // a question, or what's going on instead
  function showQ(){
    const q = R0.q;
    $('#chQ').innerHTML = `<div class="chs-qh"><span class="chs-tag">${esc(q.tag)}</span><b id="chVerdict"></b></div>
      <p class="chs-qt">${qInline(q.q)}</p><div class="chs-ans">${q.ch.map((c, i) => `<button class="chs-a cz-a" data-gans="${i}"><span>${'ABCD'[i]}</span><em>${qInline(c)}</em></button>`).join('')}</div><div class="chs-msg" id="chMsg"></div>`;
    $('#chQ').scrollTop = 0;
  }
  const wait = h => { const q = $('#chQ'); if (q) q.innerHTML = `<div class="chs-wait">${gmAv(R0.ps[1])}<span>${h}</span></div>`; };
  function msg(h, cls){ const m = $('#chMsg'); if (m){ m.innerHTML = h; m.className = 'chs-msg' + (cls ? ' ' + cls : ''); } }
  function markAns(i){
    const q = R0.q, ok = i === q.ok;
    ST.querySelectorAll('[data-gans]').forEach((b, k) => { b.disabled = true; if (k === q.ok) b.classList.add('right'); else if (k === i) b.classList.add('wrong'); });
    const v = $('#chVerdict'); if (v){ v.textContent = ok ? 'Correct' : 'Not quite'; v.className = ok ? 'ok' : 'no'; }
  }
  const more = t => { const m = $('#chMsg'); if (m) m.insertAdjacentHTML('beforeend', `<button class="chs-btn hot" data-cx="next" data-gnext>${t}</button>`); };
  function log(h){ const r = R0; r.live.unshift(h); if (r.live.length > 40) r.live.pop(); const el = $('#chLog'); if (el && !chTurns(r.mode)) el.innerHTML = r.live.map(x => `<div>${x}</div>`).join(''); }
  const nm = p => p.me ? '<b class="you">You</b>' : `<b>${esc(p.name)}</b>`;
  function pstat(side, t, cls){ const e = ST.querySelector(`[data-pstat="${side}"]`); if (e){ if (e.textContent !== t) e.textContent = t; e.className = 'chs-ps' + (cls ? ' ' + cls : ''); } }

  // what each side has taken (from the pieces missing off the board) and who's ahead on material
  const CAP_START = {p: 8, n: 2, b: 2, r: 2, q: 1};
  // the pieces each side has taken and can place; yours can be picked up
  function handDraw(c){
    const T = th(), can = handOn() && c.turn() === R0.mc;
    [0, 1].forEach(sd => { const el = ST.querySelector(`[data-cap="${sd}"]`), a = army(sd), h = c.hand[a]; if (!el) return;
      const x = [...T.hand].filter(k => h[k]).map(k => { const pic = chPiece(a, k, T.set) + (h[k] > 1 ? `<b>${h[k]}</b>` : ''); return sd ? `<span class="cht-pk">${pic}</span>` : `<button class="cht-pk${R0.drop === k ? ' on' : ''}" data-pocket="${k}" ${can ? '' : 'disabled'} aria-pressed="${R0.drop === k}" title="Place a ${T.names[a][k]}">${pic}</button>`; }).join('');
      if (el._h !== x){ el._h = x; el.innerHTML = x; } });
  }
  function capDraw(pieces){
    const n = [{}, {}], mat = [0, 0], T = th(), from = T ? T.count : CAP_START, set = T && T.set;
    pieces.forEach(([k, sd]) => { if (k === 'k') return; n[sd][k] = (n[sd][k] || 0) + 1; mat[sd] += CHS_VAL[k]; });
    [0, 1].forEach(sd => {
      const el = ST.querySelector(`[data-cap="${sd}"]`); if (!el) return;
      const foe = 1 - sd, d = mat[sd] - mat[foe], h = Object.keys(from).map(k => { const gone = Math.max(0, from[k] - (n[foe][k] || 0)); return gone ? `<span>${chPiece(army(foe), k, set).repeat(gone)}</span>` : ''; }).join('') + (d > 0 ? `<b>+${d}</b>` : '');
      if (el._h !== h){ el._h = h; el.innerHTML = h; }
    });
  }

  /* =====================================================================
     Turn by turn (chess.js)
     ===================================================================== */
  const clockText = ms => { ms = Math.max(0, ms); const s = ms / 1000; return s < 20 ? `${Math.floor(s / 60)}:${(Math.floor(s % 60 * 10) / 10).toFixed(1).padStart(4, '0')}` : gmClock(Math.ceil(s)); };
  // the clocks run only while a side is choosing its move: stopped for questions, and after a move, which adds the increment
  function clockRun(side){ const r = R0; if (!r.tc) return; clockStop(); r.run = side; r.at = Date.now(); }
  function clockStop(moved){ const r = R0; if (!r.tc || r.run == null) return; r.clock[r.run] -= Date.now() - r.at; if (moved) r.clock[r.run] += r.tc.inc * 1000; r.run = null; }
  const clockLeft = side => R0.clock[side] - (R0.run === side ? Date.now() - R0.at : 0);
  function clockTick(){
    const r = R0; if (r.done || !r.tc) return;
    [0, 1].forEach(sd => { const e = ST.querySelector(`[data-clock="${sd}"]`); if (e){ const ms = clockLeft(sd); e.textContent = clockText(ms); e.classList.toggle('run', r.run === sd); e.classList.toggle('low', ms < 20000); } });
    // your clock can be heard once it's down to the last ten seconds
    if (r.run === 0){ const left = clockLeft(0), s = Math.ceil(left / 1000); if (left < 30000 && !r.lowSaid){ r.lowSaid = 1; chSnd('low'); } else if (s <= 10 && s > 0 && s !== r.tickAt) chSnd('tick'); r.tickAt = s; }
    if (r.run != null && clockLeft(r.run) <= 0){ r.clock[r.run] = 0; finish(r.run === 1, r.run === 1 ? `${esc(r.ps[1].name)} ran out of time.` : 'You ran out of time.'); }
  }
  function turnStart(){
    const r = R0; r.c = chGame(r.mode); r.moves = []; r.skips = [0, 0]; r.phase = 'wait'; r.sel = null; r.last = null;
    r.fen0 = r.c.fen(); r.view = null; r.drawAt = -99;
    const tc = tcNow(); r.tc = tc === 'none' ? null : {base: +tc.split('+')[0], inc: +tc.split('+')[1]}; r.run = null;
    if (r.tc) r.clock = [r.tc.base * 60000, r.tc.base * 60000];
    if (!th()) sfNewGame();
    turnGo();
  }
  function turnGo(){
    const r = R0; layout(modeName(r.mode), `${tcName(tcKey(r.tc))} · ${esc(r.srcTitle)}`); saveGame();
    if (r.tc){ gmEvery(clockTick, 100); gmEvery(saveGame, 5000); }
    if (r.c.turn() === r.mc) turnMine(); else { turnDraw(); turnTheirs(); }
  }
  // looking back at an earlier position (r.view = a move's index, -1 the start; null = the game as it is now)
  function viewAt(k){
    const r = R0, n = r.moves.length; r.retry = null; if (r.past) r.tab = 'move';
    r.view = k == null || k >= n - 1 ? null : Math.max(-1, k);
    if (r.phase === 'promo'){ chsBoard.promoOff(); r.phase = 'move'; }
    r.sel = null; redraw();
  }
  // scroll a move list so the selected move is in view (40: what sits on top of the list)
  function keepSeen(el, on){ const b = el.getBoundingClientRect(), o = on.getBoundingClientRect(), y = o.top - b.top; if (y < 40 || y + o.height > b.height) el.scrollTop += y - b.height / 2; }
  // the position on the screen
  const shown = () => { const r = R0; return r.retry ? r.retry.c : r.view != null ? chGame(r.mode, r.view < 0 ? r.fen0 : r.moves[r.view].fen) : r.c; };
  const armyOf = k => { const f = (k ? R0.moves[k - 1].fen : R0.fen0).split(' ')[1]; return f === R0.mc ? 0 : 1; };   // whose move k was
  function turnDraw(){
    const r = R0, T = r.retry, view = r.view != null, c = shown(); if (r.peek != null && (r.sel != null || !c.b[r.peek])) r.peek = null; if (r.drop && (r.sel != null || r.peek != null || !handOn() || !c.hand[r.mc][r.drop])) r.drop = null;
    const flat = c.board().flat(), last = T ? T.last : view ? (r.view >= 0 ? r.moves[r.view] : null) : r.last;
    const chk = c.in_check() ? flat.findIndex(p => p && p.type === 'k' && p.color === c.turn()) : -1;
    chsBoard.set({pcs: flat.map(p => p ? {a: p.color, k: p.type} : null), last: last && last.from ? [sqI(last.from === '@' ? last.to : last.from), sqI(last.to)] : null, sel: r.peek != null ? r.peek : r.sel, peek: r.peek != null, dots: r.drop ? dropAt(r.drop) : r.peek != null ? c.reach(r.peek) : (view && !T) || r.sel == null ? [] : targets(r.sel), check: chk, grab: i => (!view || T) && mine(i)});
    if (c.hand) handDraw(c); else capDraw(flat.filter(Boolean).map(p => [p.type, p.color === r.mc ? 0 : 1]));
    if (th() && th().crew) [0, 1].forEach(sd => { const e = ST.querySelector(`[data-crew="${sd}"]`), n = flat.filter(p => p && p.color === army(sd)).length; if (e){ e.textContent = n; e.classList.toggle('low', n <= th().crew + 2); } });
    if (c.chk) [0, 1].forEach(sd => { const e = ST.querySelector(`[data-chk="${sd}"]`), n = th().checks, k = Math.min(n, n - c.chk[army(sd)]); if (!e || e._k === k) return; e._k = k; e.title = `Checks given: ${k} of ${n}`; e.setAttribute('aria-label', e.title); e.innerHTML = Array.from({length: n}, (_, i) => `<i class="${i < k ? 'on' : ''}"></i>`).join(''); });
    const el = $('#chLog'); if (!el) return;
    // every move, scrollable; tap one to see the board as it was then
    const cell = k => { const m = r.moves[k]; if (!m) return '<span></span>'; return `<button class="chs-mv${m.skip ? ' skip' : m.forced ? ' forced' : ''}${(view ? r.view : r.moves.length - 1) === k ? ' on' : ''}" data-cmv="${k}"${m.skip || m.forced ? ` title="${m.me ? 'You' : esc(r.ps[1].name)} missed a question"` : ''}>${sanH(m, armyOf(k))}${r.rv && r.rv.j[k] && !['skip', 'forced', 'excellent', 'good', 'best', 'book'].includes(r.rv.j[k].l) ? chrIcon(r.rv.j[k].l) : ''}</button>`; };
    const rows = []; for (let k = 0; k < r.moves.length; k += 2) rows.push(`<span class="n">${k / 2 + 1}</span>${cell(k)}${cell(k + 1)}`);
    const h = rows.join(''); if (el._h !== h){ el._h = h; el.innerHTML = h; }
    const upto = view ? r.moves.slice(0, r.view + 1) : r.moves, sk = upto.findIndex(m => m.skip), name = th() ? '' : chOpening((sk < 0 ? upto : upto.slice(0, sk)).map(m => m.t));
    const o = $('#chOpen'); if (o && name) o.textContent = name; if (o) o.hidden = !(name || o.textContent) || !upto.length;
    ST.querySelector('.chs').classList.toggle('viewing', view); missDraw(view ? r.view : r.moves.length - 1); reviewDraw();
    // last, once the panel above has its new height
    const on = el.querySelector('.on'); if (on && (on !== el._on)){ el._on = on; keepSeen(el, on); }
  }
  // stepping through a past game: the question behind a lost turn, or the list of them
  function missDraw(k){
    const r = R0, el = $('#chMissed'); if (!el) return; el.hidden = !!r.retry; const m = r.moves[k], q = m && m.miss, l = r.moves.map((x, i) => [x, i]).filter(([x]) => x.miss);
    const h = q ? `<div class="chs-mq"><small>Move ${Math.floor(k / 2) + 1}: ${m.skip ? 'you lost this turn' : 'your king had to run'}</small><p>${qInline(q.q)}</p><div class="no"><span>You picked</span>${qInline(q.p)}</div><div class="ok"><span>Answer</span>${qInline(q.a)}</div></div>` : '';
    const list = l.length && r.tab !== 'move' ? `<b class="chs-mh">Questions you missed</b>${l.map(([x, i]) => `<button class="chs-ml${i === k ? ' on' : ''}" data-cmv="${i}"><span>${Math.floor(i / 2) + 1}</span><em>${qInline(x.miss.q)}</em></button>`).join('')}` : '';
    if (el._h !== h + list){ el._h = h + list; el.innerHTML = h + list; }
  }
  function turnMine(){
    const r = R0; if (r.done) return;
    r.phase = 'q'; r.q = gmNextQ(); clockStop(); showQ(); pstat(0, '', ''); pstat(1, ''); turnDraw();
    if (r.c.in_check()) msg('<b>Check!</b>', 'warn');
  }
  function turnAnswer(i){
    const r = R0; if (r.phase !== 'q' || r.done) return;
    const ok = gmRecord(r.q, i); markAns(i);
    if (ok){ r.phase = 'move'; clockRun(0); if (r.view != null) r.view = null; pstat(0, 'Your move', 'go'); msg('<b>Your move.</b>', 'ok'); turnDraw(); return; }
    const miss = {q: r.q.q, p: r.q.ch[i], a: r.q.ch[r.q.ok]};
    r.phase = 'wait'; msg(gmFeedHtml(r.q, i), 'no');
    if (r.c.in_check()){ kingRuns(true, miss); if (!turnOver(true)) more('Continue'); return; }
    r.skips[0]++; turnSkip(); r.moves.push({t: 'missed', skip: true, me: true, miss, fen: r.c.fen()}); r.last = null; r.view = null; turnDraw(); saveGame(); pstat(0, 'Turn lost', 'no');
    more('Continue');
  }
  // a question missed while in check: the king runs wherever it can (or something gets in the way, if it can't move)
  function kingRuns(me, miss){
    const r = R0, all = r.c.moves({verbose: true}), run = all.filter(m => m.piece === 'k' && !(th() && ((th().goal && th().goal.includes(m.to)) || (th().home && m.to[1] === (m.color === 'w' ? '8' : '1'))))), l = run.length ? run : all, res = r.c.move(l[Math.floor(Math.random() * l.length)]);
    r.sel = null; r.view = null; r.last = res; r.moves.push({t: res.san, forced: true, me, miss, fen: r.c.fen(), from: res.from, to: res.to});
    chSnd(res.captured ? 'take' : 'move'); pstat(me ? 0 : 1, run.length ? 'King had to run' : 'Forced to block', 'no'); turnDraw(); saveGame();
  }
  // has the game ended with this move? (mine: whose move it was)
  function turnOver(mine){
    const c = R0.c, end = (w, why) => { gmLater(() => finish(w, why), 700); return true; };
    if (c.goal && c.goal() && !(c.chk && c.in_check() && c.mated())) return end(c.goal() === R0.mc, th().goalWhy);
    if (c.in_checkmate() || (c.chk && c.mated())) return end(mine, 'by checkmate');
    if (c.in_draw() || c.in_stalemate() || c.in_threefold_repetition()) return end(null, c.in_stalemate() ? 'by stalemate' : c.in_threefold_repetition() ? 'by repetition' : c.insufficient_material() ? 'not enough pieces left to mate' : 'fifty moves without a capture');
    return false;
  }
  // skip a turn: the other side moves next (chess.js only needs the side to move changed)
  function skipOn(c){ const f = c.fen().split(' '); f[1] = f[1] === 'w' ? 'b' : 'w'; f[3] = '-'; c.load(f.join(' ')); }
  const turnSkip = () => skipOn(R0.c);
  function turnMove(m, mine){
    const r = R0, res = r.c.move(m); if (!res) return false;
    clockStop(true);
    r.sel = null; r.last = res; r.view = null; r.moves.push({t: res.san, fen: r.c.fen(), from: res.from, to: res.to}); r.phase = 'wait';
    r.peek = r.drop = null; chsBoard.clearMarks(); chSnd(r.c.goal && r.c.goal() ? 'throne' : r.c.in_check() ? 'check' : res.drop ? 'drop' : res.promotion ? 'promo' : res.captured ? 'take' : /[kq]/.test(res.flags) ? 'castle' : 'move');
    if (mine) pstat(0, ''); turnDraw(); saveGame();
    if (turnOver(mine)) return true;
    if (mine) gmLater(turnTheirs, 500); else gmLater(turnMine, 500);
    return true;
  }
  // the opponent's engine: Stockfish, or in a themed mode the one that knows its rules
  function think(fen, sk, ms, cb){ const r = R0, T = th(); if (!T) return sfMove(fen, sk, ms, null, cb); if (!r.eng3){ const E = r.eng3 = chtEngine(T), iv = setInterval(() => { if (R0 !== r || GMR !== r){ E.stop(); clearInterval(iv); } }, 2000); } r.eng3.play(fen, sk, cb); }
  function turnTheirs(){
    const r = R0, p = r.ps[1]; if (r.done || r.phase === 'theirs') return;
    r.phase = 'theirs'; clockStop();
    // their clock doesn't run during a question either, but nobody dawdles over one in a fast game
    const left = r.tc ? clockLeft(1) : Infinity, hurry = ms => !r.tc || r.tc.base > 5 ? ms : Math.min(ms, r.tc.base > 2 ? 6000 : 4000);
    pstat(1, 'Answering', 'go'); pstat(0, ''); wait(`<b>${esc(p.name)}</b> is answering a question`);
    gmLater(() => {
      if (r.done) return;
      if (Math.random() >= p.acc){
        pstat(1, 'Turn lost', 'no');
        if (r.c.in_check()){ kingRuns(false); wait(`<b>${esc(p.name)}</b> got it wrong, so their king had to run`); if (!turnOver(false)) gmLater(turnMine, 1500); return; }
        chSnd('skip'); r.skips[1]++; turnSkip(); r.moves.push({t: 'missed', skip: true, fen: r.c.fen()}); r.last = null; turnDraw(); saveGame();
        wait(`<b>${esc(p.name)}</b> got it wrong and loses the turn`);
        gmLater(turnMine, 1300); return;
      }
      clockRun(1); pstat(1, 'Thinking', 'go'); wait(`<b>${esc(p.name)}</b> is thinking`);
      const sk = chSkill(p), t1 = Date.now();
      think(r.c.fen(), sk, Math.round(r.tc ? Math.min(300 + sk * 60, Math.max(80, left / 60)) : 300 + sk * 60), uci => {
        if (R0 !== r || GMR !== r || r.done) return;
        const legal = r.c.moves({verbose: true});
        let m = uci && legal.find(x => th() ? chToUci(x) === uci : x.from === uci.slice(0, 2) && x.to === uci.slice(2, 4) && (!x.promotion || x.promotion === (uci[4] || (th() ? th().up[0] : 'q'))));
        if (!m) m = legal.slice().sort((a, b) => (b.captured ? CHS_VAL[b.captured] : 0) - (a.captured ? CHS_VAL[a.captured] : 0) || Math.random() - .5)[0];
        if (!m) return;
        const sk0 = r.moves.some(x => x.skip), line = r.moves.map(x => x.t);
        const ms = chThink(p, {tc: r.tc, left: r.tc ? clockLeft(1) : 0, n: r.moves.length, book: !th() && !sk0 && r.moves.length < 12 && !!chOpening(line.concat(m.san)) && chOpening.len === line.length + 1, only: legal.length === 1, retake: !!(m.captured && r.last && r.last.captured && r.last.to === m.to), check: r.c.in_check(), tense: legal.filter(x => x.captured).length > 3});
        gmLater(() => { if (!r.done) turnMove({from: m.from, to: m.to, promotion: m.promotion, drop: m.drop}, false); }, Math.max(0, ms - (Date.now() - t1)));
      });
    }, hurry(gmBotDelay(p)));
  }
  // a draw offer: they take it when Stockfish says they're no better off, and you can't keep asking
  function offerDraw(){
    const r = R0, p = r.ps[1]; if (r.done) return;
    if (r.moves.length - r.drawAt < 10 || r.moves.length < 2){ pstat(1, 'No draw', 'no'); return; }
    chSnd('offer'); r.drawAt = r.moves.length; pstat(1, 'Considering', 'go'); const t1 = Date.now(), fen = r.c.fen(), turn = r.c.turn();
    think(fen, 20, 500, (uci, sc) => gmLater(() => { if (R0 !== r || GMR !== r || r.done) return;
      const theirs = sc == null ? 999 : (turn === r.mc ? -sc : sc);
      if (theirs <= (r.moves.length > 40 ? 40 : -60)) finish(null, 'by agreement'); else pstat(1, 'Declined the draw', 'no'); }, Math.max(0, 1500 + Math.random() * 3500 - (Date.now() - t1))));
  }

  /* =====================================================================
     Real time and 4 players (custom boards)
     ===================================================================== */
  // side 0 is you: at the bottom as White, at the top (with the board flipped) as Black
  function liveBoard(){
    const up = R0.mc !== 'b', me = up ? 0 : 1, B = {n: 8, cells: Array(64).fill(null), dir: up ? [[-1, 0], [1, 0]] : [[1, 0], [-1, 0]], out: [], promo: (s, r) => ((s === 0) === up ? r === 0 : r === 7)};
    'rnbqkbnr'.split('').forEach((k, f) => { B.cells[f] = {k, s: 1 - me}; B.cells[56 + f] = {k, s: me}; B.cells[8 + f] = {k: 'p', s: 1 - me}; B.cells[48 + f] = {k: 'p', s: me}; });
    return B;
  }
  function fourBoard(){
    const n = 14, B = {n, cells: Array(n * n).fill(null), dir: [[-1, 0], [0, 1], [1, 0], [0, -1]], out: [],
      // pawns become queens at the middle of the board
      promo: (s, r, c) => s === 0 ? r <= 6 : s === 1 ? c >= 7 : s === 2 ? r >= 7 : c <= 6};
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if ((r < 3 || r > 10) && (c < 3 || c > 10)) B.cells[r * n + c] = undefined;
    const back = 'rnbqkbnr', backT = 'rnbkqbnr', put = (r, c, k, s) => { B.cells[r * n + c] = {k, s}; };
    for (let i = 0; i < 8; i++){
      put(13, 3 + i, back[i], 0); put(12, 3 + i, 'p', 0);          // red, bottom (you)
      put(3 + i, 0, backT[i], 1); put(3 + i, 1, 'p', 1);           // blue, left
      put(0, 3 + i, backT[i], 2); put(1, 3 + i, 'p', 2);           // yellow, top
      put(3 + i, 13, back[i], 3); put(3 + i, 12, 'p', 3);          // green, right
    }
    return B;
  }
  function liveStart(){
    const r = R0, four = r.mode === 'four';
    r.B = four ? fourBoard() : liveBoard(); r.sel = null; r.phase = 'q'; r.last = null; r.until = 0; r.missed = 0; r.order = []; r.rec = []; r.recQ = []; r.recW = []; r.recB = [0, 0, 0, 0];
    sfNewGame();
    layout(four ? '4 players' : 'Real time', esc(r.srcTitle));
    r.ps.forEach((p, s) => { if (!p.me) gmLater(() => botLive(p, s), gmBotDelay(p) + 900); });
    liveAsk(); gmEvery(liveTick, 250);
  }
  const resting = P => P.rest && P.rest > Date.now();
  function liveAsk(){
    const r = R0; if (r.done) return;
    r.phase = 'q'; r.q = gmNextQ(); r.sel = null; showQ(); liveDraw();
  }
  function liveAnswer(i){
    const r = R0; if (r.phase !== 'q' || r.done) return;
    const ok = gmRecord(r.q, i); markAns(i);
    if (ok){
      const movable = r.B.cells.some((P, k) => P && P.s === 0 && !resting(P) && chMoves(r.B, k).length);
      if (!movable){ r.phase = 'wait'; msg('Every piece you could move is resting.', 'ok'); gmLater(liveAsk, 1200); return; }
      r.phase = 'move'; r.until = Date.now() + MOVE_WIN;
      msg('<b>Your move.</b><b class="chs-win" id="chWin">10</b>', 'ok'); liveDraw(); return;
    }
    r.recQ.push([Math.round((Date.now() - r.t0) / 100), r.q.q, r.q.ch[i], r.q.ch[r.q.ok]]); r.phase = 'wait'; r.missed++; log(`${nm(r.ps[0])} missed a question`); msg(gmFeedHtml(r.q, i), 'no'); more('Next question');
  }
  function liveMove(s, from, to){
    const r = R0, B = r.B, P = B.cells[from], kind = P.k, name = CHS_NAME[P.k], took = chDo(B, from, to);
    r.rec.push([Math.round((Date.now() - r.t0) / 100), s, from, to].join());
    P.rest = Date.now() + REST; r.last = {from, to}; if (s === 0 || r.sel === from || r.sel === to) r.sel = null;
    chSnd(took ? 'take' : P.k !== kind ? 'promo' : 'move');
    const where = r.mode === 'four' ? '' : ` to ${sqName(to)}`;
    log(took ? `${nm(r.ps[s])} took ${took.s === 0 ? 'your' : r.mode === 'four' ? esc(r.ps[took.s].name) + '’s' : 'their'} ${CHS_NAME[took.k]} with a ${name}` : `${nm(r.ps[s])} moved a ${name}${where}`);
    if (took && took.k === 'k'){ chSnd('king'); knockOut(took.s, s); }
    liveDraw();
  }
  function knockOut(side, by){
    const r = R0, B = r.B;
    if (r.mode !== 'four'){ finish(side !== 0, side === 0 ? `${esc(r.ps[by].name)} took your king.` : 'You took their king.'); return; }
    B.out.push(side); r.order.push(side);
    B.cells.forEach((P, k) => { if (P && P.s === side) B.cells[k] = null; });
    log(`${side === 0 ? '<b class="you">You’re</b>' : nm(r.ps[side]) + ' is'} out`);
    if (side === 0){ r.phase = 'wait'; gmLater(() => finish(false, `${esc(r.ps[by].name)} took your king.`), 900); return; }
    if (B.out.length === 3) gmLater(() => finish(true, 'Last king standing.'), 900);
  }
  function liveTick(){
    const r = R0; if (r.done) return;
    if (r.phase === 'move'){
      const left = Math.max(0, r.until - Date.now()), w = $('#chWin'), s = Math.ceil(left / 1000); if (w) w.textContent = s;
      if (s <= 3 && s > 0 && s !== r.tickAt) chSnd('tick'); r.tickAt = s;
      if (!left){ r.recW.push(Math.round((Date.now() - r.t0) / 100)); r.phase = 'wait'; r.sel = null; msg('Too slow. That move is gone.', 'no'); gmLater(liveAsk, 1100); }
    }
    if (Date.now() - r.t0 > LIMIT){ timeUp(); return; }
    liveDraw();
  }
  // after 15 minutes: most pieces (by value) wins
  function timeUp(){
    const r = R0, val = s => r.B.cells.reduce((n, P) => n + (P && P.s === s && P.k !== 'k' ? CHS_VAL[P.k] : 0), 0);
    const alive = r.ps.map((_, s) => s).filter(s => !r.B.out.includes(s)), best = alive.sort((a, b) => val(b) - val(a))[0];
    finish(best === 0, `Time’s up. ${best === 0 ? 'You' : esc(r.ps[best].name)} had the most pieces left.`);
  }
  function liveDraw(){
    if (R0.lr) return lrDraw();
    const r = R0, B = r.B, now = Date.now();
    // your king: red, with a sound the moment it's attacked
    const hit = !r.done && !B.out.includes(0) && kingHit(B, 0); if (hit && !r.hit) chSnd('alarm'); r.hit = hit;
    chsBoard.set({pcs: B.cells.map(P => P ? {a: army(P.s), k: P.k, cool: !r.done && resting(P) ? [Math.ceil((P.rest - now) / 1000), (P.rest - now) / REST] : null} : null),
      last: r.last ? [r.last.from, r.last.to] : null, sel: r.sel, dots: r.sel == null ? [] : targets(r.sel), check: hit ? B.cells.findIndex(P => P && P.s === 0 && P.k === 'k') : -1, grab: mine});
    if (B.n === 8) capDraw(B.cells.filter(Boolean).map(P => [P.k, P.s]));
    const pl = $('#chPlayers');
    if (pl){
      const h = r.ps.map((p, s) => { const out = B.out.includes(s), cnt = B.cells.filter(P => P && P.s === s).length, st = out ? 'Out' : r.done ? '' : p.me ? (hit ? 'King attacked' : r.phase === 'move' ? 'Your move' : '') : p.st === 'Missed a question' ? 'Missed' : '';
        return `<div class="chs-pl${out ? ' out' : ''}" style="--c:${CHS_DOT[ARMY4[s]]}">${p.me ? myAvatar('gm-av') : `<button data-bot="${p.w}" class="gm-avb">${gmAv(p)}</button>`}<b>${p.me ? 'You' : esc(p.name)}</b><small>${st || cnt}</small></div>`; }).join('');
      if (pl._h !== h){ pl._h = h; pl.innerHTML = h; }
    }
    if (r.mode === 'live' && !r.done){ pstat(0, hit ? 'King attacked' : r.phase === 'move' ? 'Your move' : '', hit ? 'no' : 'go'); pstat(1, r.ps[1].st === 'Missed a question' ? 'Missed' : 'Answering', r.ps[1].st === 'Missed a question' ? 'no' : ''); }
  }
  // a player's moves in real time: answer (by their accuracy), then move a piece that isn't resting
  function botLive(p, s){
    const r = R0; if (r.done || r.B.out.includes(s)) return;
    const again = () => gmLater(() => botLive(p, s), gmBotDelay(p) * .7);   // no turns to wait for, so they hurry a little
    if (Math.random() >= p.acc){ p.st = 'Missed a question'; r.recB[s]++; log(`${nm(p)} missed a question`); again(); return; }
    p.st = 'Moving'; gmLater(() => botPick(p, s, again), chReact(p));
  }
  // …once they've had a look at the board as it is by then
  function botPick(p, s, again){
    const r = R0; if (r.done || r.B.out.includes(s)) return;
    const B = r.B; let opts = [];
    B.cells.forEach((P, i) => { if (P && P.s === s && !resting(P)) chMoves(B, i).forEach(t => opts.push([i, t])); });
    if (!opts.length){ p.st = 'Waiting'; again(); return; }
    // a king they can take, they take
    const kill = opts.find(([, t]) => B.cells[t] && B.cells[t].k === 'k');
    const done = mv => { if (r.done || R0 !== r || GMR !== r) return; const P = mv && B.cells[mv[0]]; if (P && P.s === s && !resting(P) && chMoves(B, mv[0]).includes(mv[1])) liveMove(s, mv[0], mv[1]); p.st = 'Answering…'; again(); };
    if (kill){ done(kill); return; }
    // their own king is attacked: they usually see it, and only look at moves that save it
    if (kingHit(B, s) && Math.random() < .5 + p.acc * .5){ const safe = opts.filter(m => !kingHitAfter(B, s, m)); if (safe.length) opts = safe; }
    // Stockfish can't read a board where the king next to be taken is already attacked (by a piece that's resting)
    if (r.mode === 'live' && !kingHit(B, 1 - s)){
      const uci = ([a, b]) => sqName(a) + sqName(b), list = opts.map(uci), sk = chSkill(p);
      sfMove(liveFen(B, s), sk, 200 + sk * 30, list, best => done(best && opts.find(o => uci(o) === best.slice(0, 4)) || greedy(B, s, opts, p)));
    } else done(greedy(B, s, opts, p));
  }
  const kingHit = (B, s) => { const k = B.cells.findIndex(P => P && P.s === s && P.k === 'k'); return k >= 0 && chAttacked(B, k, s); };
  function kingHitAfter(B, s, [a, b]){ const P = B.cells[a], T = B.cells[b]; B.cells[b] = P; B.cells[a] = null; const hit = kingHit(B, s); B.cells[a] = P; B.cells[b] = T; return hit; }
  // the simple player: take the most valuable piece it safely can, avoid leaving a piece hanging, head for the middle
  function greedy(B, s, opts, p){
    const care = p ? p.acc : .7, n = B.n, mid = (n - 1) / 2;
    let best = null, bs = -1e9;
    opts.forEach(([a, b]) => {
      const P = B.cells[a], T = B.cells[b]; let sc = (T ? CHS_VAL[T.k] * 10 : 0) + Math.random() * 3;
      if (Math.random() < care){
        const keep = B.cells[b]; B.cells[b] = P; B.cells[a] = null;
        if (chAttacked(B, b, s)) sc -= CHS_VAL[P.k] * 7;
        if (kingHit(B, s)) sc -= 70;
        B.cells[a] = P; B.cells[b] = keep;
      }
      const rr = Math.floor(b / n), cc = b % n; sc -= (Math.abs(rr - mid) + Math.abs(cc - mid)) * .25;
      if (P.k === 'k') sc -= 4;
      if (sc > bs){ bs = sc; best = [a, b]; }
    });
    return best;
  }
  function liveFen(B, s){
    const w = P => (P.s === 0) === (R0.mc !== 'b'), rows = [];
    for (let r = 0; r < 8; r++){ let row = '', e = 0; for (let f = 0; f < 8; f++){ const P = B.cells[r * 8 + f]; if (!P){ e++; continue; } if (e){ row += e; e = 0; } row += w(P) ? P.k.toUpperCase() : P.k; } rows.push(row + (e || '')); }
    return `${rows.join('/')} ${w({s}) ? 'w' : 'b'} - - 0 1`;
  }

  /* ---- the end ---- */
  const fact = (a, b) => `<span><b>${a}</b><small>${b}</small></span>`;
  function resHead(won, why, four, place){ const ps = R0.ps, av = p => p.me ? myAvatar('gm-av') : gmAv(p);
    return `<div class="chs-rh ${won ? 'win' : won === null ? 'draw' : 'lose'}">${four ? '' : `<span class="${won ? 'up' : ''}">${av(ps[0])}</span>`}<div><h2>${won ? 'You won' : won === null ? 'Draw' : four ? `You came ${gmOrd(place)}` : 'You lost'}</h2><p>${why}</p></div>${four ? '' : `<span class="${won === false ? 'up' : ''}">${av(ps[1])}</span>`}</div>`; }
  function finish(won, why, quit){
    const r = R0; if (r.done) return; r.done = true; r.phase = 'over'; r.sel = null; if (/resign/.test(why)) chSnd('topple');
    const mode = r.mode, four = mode === 'four';
    const out = (r.order || []).indexOf(0), place = !four ? (won ? 1 : 2) : won ? 1 : out >= 0 ? 4 - out : quit ? 4 - r.order.length : 2;   // in 4 players: knocked out first = 4th
    const d = ratingChange(mode, four ? (4 - place) / 3 : won ? 1 : won === null ? .5 : 0, r.ps.slice(1)), now = myRating(mode) + d;
    gmRec('chess', x => { if (won) x.wins = (x.wins || 0) + 1; const m = (x.modes || (x.modes = {}))[rateKey(mode)] = {...modeRec(mode)}; m.p++; if (won) m.w++; m.r = now; m.n = (m.n || 0) + 1; });
    const mv = chTurns(mode) ? mvText(r.moves) : [], right0 = r.log.filter(l => l.ok).length;
    keep(k => { if (chTurns(mode)) delete k.save[r.gid]; k.games.unshift({at: Date.now(), mode, won: won == null ? null : !!won, why, place, p: slim(r.ps[1]), mc: r.mc, tc: chTurns(mode) ? r.tc : null, q: [right0, r.log.length], mv, miss: chTurns(mode) ? missText(r.moves) : [], ...(!chTurns(mode) && r.rec.length > 1 ? {lg: {m: r.rec.join(';'), q: r.recQ, w: r.recW, b: r.recB, ps: r.ps.slice(1).map(slim)}} : {}), d, secs: Math.round((Date.now() - r.t0) / 1000)}); k.games.length = Math.min(k.games.length, 100);
      // the moves of the newest 30 real time and 4 player games are kept, so they can be reviewed
      k.games.filter(g => g.lg).slice(30).forEach(g => { delete g.lg; }); });
    chsBoard.promoOff(); ST.querySelectorAll('[data-pstat]').forEach(e => e.textContent = ''); foot(); redraw();
    const rec = GM.rec.chess, secs = Math.round((Date.now() - r.t0) / 1000), right = r.log.filter(l => l.ok).length, n = chTurns(mode) ? Math.ceil(r.moves.length / 2) : 0;
    $('#chQ').innerHTML = `<div class="chs-res cz-res">${resHead(won, why, four, place)}
      <div class="chs-rate">${th() ? 'Worlds' : modeName(mode)} rating <b>${now}</b><i class="${d >= 0 ? 'up' : 'down'}">${d >= 0 ? '+' : '−'}${Math.abs(d)}</i></div>
      <div class="chs-facts">${fact(`${right}/${r.log.length}`, 'questions right')}${chTurns(mode) ? fact(n, n === 1 ? 'move' : 'moves') : ''}${fact(gmClock(secs), 'played')}${fact(`${rec.wins || 0} of ${rec.plays}`, 'games won')}</div>
      <div class="chs-btns"><button class="chs-go" data-gx="again">Play again</button>${(chTurns(mode) ? r.moves : r.rec).length > 1 ? '<button class="chs-btn wide" data-cx="review">Review game</button>' : ''}<button class="chs-btn" data-cpage="${th() ? 'modes' : 'new'}">New game</button><button class="chs-btn" data-cpage="home">Chess home</button><button class="chs-btn wide" data-gx="copy">Copy results</button></div>
      ${gmMissedHtml(r.log, 'chs-miss')}</div>`;
    $('#chQ').scrollTop = 0; ST.querySelector('.chs').classList.add('over');
    if ($('#chQ').getBoundingClientRect().top > innerHeight - 120) $('#chQ').scrollIntoView({block: 'start', behavior: GT.still ? 'auto' : 'smooth'});
  }

  /* ---- clicks ---- */
  function lookPop(){ const o = $('#chLook'); if (o){ o.remove(); return; } ST.querySelector('.chs-bar').insertAdjacentHTML('beforeend', `<div class="chs-pop" id="chLook" role="dialog" aria-label="${th() ? 'How the pieces move' : 'Pieces and board'}">${th() ? chtGuide(th(), R0.mc) : looks()}</div>`); }
  document.addEventListener('click', e => {
    if (!GMR || GMR.id !== 'chess' || !e.target.closest('#gmStage')) return;
    const r = R0, q = s => e.target.closest(s); let b;
    if ($('#chLook') && !q('#chLook') && !q('[data-cx="look"]')) $('#chLook').remove();
    if ((b = q('[data-cset]')) || (b = q('[data-cbd]'))){
      if (b.dataset.cset) GM.opt.chessPieces = b.dataset.cset; else GM.opt.chessBoard = b.dataset.cbd; gmSave(); theme(); chSnd('move');
      if (!r.ps) return lookPage();
      chsBoard.restyle(); ST.querySelectorAll('[data-cap]').forEach(x => { x._h = null; }); redraw(); $('#chLook').innerHTML = looks(); return; }
    if (b = q('[data-pocket]')){ r.drop = r.drop === b.dataset.pocket ? null : b.dataset.pocket; r.sel = r.peek = null; if (r.drop) chSnd('lift'); return redraw(); }
    if (b = q('[data-ctab]')){ r.tab = b.dataset.ctab; r.retry = null; return redraw(); }
    if (b = q('[data-clab]')){ const [l, me] = b.dataset.clab.split(':'), hit = i => r.lr ? r.moves[i].s === +me : mineAt(i) === (me === '1'), from = r.tab === 'move' ? curMove() : -1; let f = r.rv.j.findIndex((j, i) => i > from && j.l === l && hit(i)); if (f < 0) f = r.rv.j.findIndex((j, i) => j.l === l && hit(i)); if (f >= 0) viewAt(f); return; }
    if (b = q('#chGraph')){ const a = b.getBoundingClientRect(); if (r.lr){ const t = (e.clientX - a.left) / a.width * r.lr.end; let k = -1; r.moves.forEach((m, i) => { if (m.t <= t) k = i; }); return viewAt(k); } return viewAt(Math.round((e.clientX - a.left) / a.width * r.moves.length) - 1); }
    if (q('[data-conly]')){ r.only = !r.only; return redraw(); }
    if (b = q('[data-crv]')){ const a = b.dataset.crv; if (a === 'first') nextBad(-1); else if (a === 'next') nextBad(r.retry ? r.retry.k : curMove()); else if (a === 'retry') retry(curMove()); else if (a === 'stop'){ r.retry = null; redraw(); } else if (a === 'answer'){ r.retry.show = 1; redraw(); } return; }
    if (b = q('[data-cx="review"]')){ NEXT = 'review'; gmStart(guideById(r.gid), 'chess', false); return; }
    if (b = q('[data-cpage]')) return goPage(b.dataset.cpage);
    if (b = q('[data-cgame]')) return openGame(+b.dataset.cgame);
    if (b = q('[data-cmode]')){ r.foes = null; r.mode = GM.opt.chessMode = b.dataset.cmode; gmSave(); return setup(); }
    if (b = q('[data-ctheme]')){ r.foes = null; r.mode = GM.opt.chessTheme = b.dataset.ctheme; gmSave(); chSnd('move'); themeSetup(); ST.querySelector('.chs-scroll').scrollTop = 0; return; }
    if (b = q('[data-clevel]')){ GM.opt.chessLevel = b.dataset.clevel; r.foes = null; gmSave(); return resetup(); }
    if (b = q('[data-cside]')){ GM.opt.chessSide = b.dataset.cside; gmSave(); return resetup(); }
    if (b = q('[data-ctc]')){ GM.opt.chessTC = b.dataset.ctc; gmSave(); return resetup(); }
    if (b = q('[data-cmv]')) return viewAt(+b.dataset.cmv);
    if ((b = q('[data-cnav]')) && r.moves){ const a = b.dataset.cnav, cur = r.view == null ? r.moves.length - 1 : r.view;
      if (r.lr && r.only && (a === 'prev' || a === 'next')){ const st = a === 'next' ? 1 : -1; let k = cur + st; while (k >= 0 && k < r.moves.length && r.moves[k].s) k += st; return viewAt(k); }
      return r.moves.length ? viewAt(a === 'first' ? -1 : a === 'prev' ? cur - 1 : a === 'next' ? cur + 1 : null) : undefined; }
    if (b = q('[data-cx]')){
      const a = b.dataset.cx;
      if (a === 'go' || a === 'go-yes' || a === 'quick'){
        const g = guideById(r.gid), pool = gmPool(g, gmSel(g)), sv = chTurns(r.mode) && saved(r.gid); if (pool.length < 4){ toast('Pick at least 4 questions or terms to play.'); if (a === 'quick') page(th() ? 'modes' : 'new'); return; }
        // starting over drops the game in progress, so ask first
        if (sv && a !== 'go-yes'){ if (a === 'quick') page(th() ? 'modes' : 'new'); $('#chNF').innerHTML = `<span class="chs-ask">This drops your game against ${esc(foe(sv.p).name)}.</span><button class="chs-btn" data-cx="resume">Continue it</button><button class="chs-btn hot" data-cx="go-yes">Play new</button>`; return; }
        if (th()){ GM.opt.chessMode = GM.opt.chessTheme = r.mode; gmSave(); } r.pool = pool; r.next = 0; begin(); }
      else if (a === 'resume') resume();
      else if (a === 'home'){ if (r.past) goPage('games'); else if (!chTurns(r.mode) && r.ps && !r.done) foot('leave'); else goPage('home'); }
      else if (a === 'leave-yes') goPage('home');
      else if (a === 'swap'){ r.foes = null; resetup(); }
      else if (a === 'flip'){ chsBoard.flip(); redraw(); ST.querySelector('.chs').classList.toggle('flipped'); }
      else if (a === 'look') lookPop();
      else if (a === 'draw' || a === 'resign') foot(a);
      else if (a === 'no') foot();
      else if (a === 'draw-yes'){ foot(); offerDraw(); }
      else if (a === 'resign-yes') finish(false, 'by resignation', true);
      else if (a === 'next'){ b.disabled = true; if (chTurns(r.mode)) turnTheirs(); else liveAsk(); }
      return;
    }
    if (b = q('[data-gans]')) return chTurns(r.mode) ? turnAnswer(+b.dataset.gans) : liveAnswer(+b.dataset.gans);
  });
  function begin(){
    const r = R0, g = guideById(r.gid);
    r.srcTitle = gmSources(g).filter(s => gmSel(g).includes(s.key)).map(s => s.title).join(' · ');
    r.t0 = Date.now(); r.log = []; r.live = []; chSnd('start'); r.mc = r.mode === 'four' ? 'w' : sideNow() === 'r' ? (Math.random() < .5 ? 'w' : 'b') : sideNow();
    r.ps = [{me: true, name: 'You'}, ...others()];
    if (chTurns(r.mode)) turnStart(); else liveStart();
  }
  // Esc steps back (out of a box, then to the home screen) instead of closing the game; from the home screen it leaves
  function esc_(){
    const r = R0; if ($('#chLook')){ $('#chLook').remove(); return true; }
    if (r.phase === 'promo'){ chsBoard.promoOff(); r.phase = 'move'; turnDraw(); return true; }
    if (r.ps){ const b = ST.querySelector('.chs-bar [data-cx="home"]'); if (b) b.click(); return true; }
    if (r.page !== 'home'){ page('home'); return true; } return false;
  }
  return {start, esc: esc_};
})();
window.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || !GMR || GMR.id !== 'chess' || e.defaultPrevented || document.querySelector('.calc:not([hidden])')) return;
  if (typeof fsEl !== 'undefined' && !fsEl.hidden && fsEl.contains(document.activeElement)) return;
  if (gmChess.esc()){ e.preventDefault(); e.stopImmediatePropagation(); }
}, true);
GM_PLAYS.chess = () => gmChess;
GM_LEN.chess = [];
// ← and → step through the moves of a turn-by-turn game
document.addEventListener('keydown', e => {
  if (!GMR || GMR.id !== 'chess' || (!chTurns(GMR.mode) && !GMR.lr) || !GMR.moves || (e.target.closest && e.target.closest('input, textarea, .calc'))) return;
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  const b = document.querySelector(`#gmStage [data-cnav="${e.key === 'ArrowLeft' ? 'prev' : 'next'}"]`); if (b){ e.preventDefault(); b.click(); }
});
