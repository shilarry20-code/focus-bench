/* ---------- Chess: game review ----------
   Stockfish goes back over a turn-by-turn game: every position gets a score and its best move, every move a label (brilliant
   to blunder), each side an accuracy, and bad moves a short reason. It has its own worker at full strength, so it never mixes
   with the opponents' one. The screen is in js/gmchess.js (reviewDraw). */
const CHR = {   // label: name, color, mark, what the card says
  brilliant: ['Brilliant', '#1fb5a3', '!!', 'is brilliant'], great: ['Great', '#5b8fd6', '!', 'is a great move'], best: ['Best', '#7dab45', '★', 'is the best move'],
  excellent: ['Excellent', '#93b84a', '✓', 'is excellent'], good: ['Good', '#8aa07c', '·', 'is good'], book: ['Book', '#b08a63', 'B', 'is a book move'],
  inaccuracy: ['Inaccuracy', '#e8b93a', '?!', 'is an inaccuracy'], miss: ['Miss', '#e8785a', '×', 'is a missed chance'], mistake: ['Mistake', '#e08a3a', '?', 'is a mistake'], blunder: ['Blunder', '#d8433a', '??', 'is a blunder'],
  forced: ['Forced', '#8b93a0', '–', 'was forced by a missed question'], skip: ['Missed question', '#8b93a0', '–', '']};
const CHR_BAD = ['inaccuracy', 'miss', 'mistake', 'blunder'];
const chrIcon = (l, cls) => `<i class="chr ${cls || ''}" style="--c:${CHR[l][1]}" title="${CHR[l][0]}">${CHR[l][2]}</i>`;
// chance to win, 0 to 100 for White, from a score in hundredths of a pawn (±10000 minus n = mate in n)
const chrWin = cp => cp > 9000 ? 100 : cp < -9000 ? 0 : 50 + 50 * (2 / (1 + Math.exp(-.00368208 * cp)) - 1);
const chrScore = cp => Math.abs(cp) === 10000 ? '' : Math.abs(cp) > 9000 ? 'M' + (10000 - Math.abs(cp)) : (Math.abs(cp) / 100).toFixed(1);

// the worker: one position at a time, its two best lines. Always the same amount of searching, never a time limit: with one, a busy
// computer thinks less and the same game gets different labels each time. done({cp, best, cp2}), scores as White sees them
function chrEngine(){
  let w = null, job = null, dead = false; const q = [];
  const next = () => { if (job || !q.length) return; if (dead){ q.splice(0).forEach(j => j.done(null)); return; }
    job = q.shift(); job.l = {}; job.t = setTimeout(() => { if (w) w.postMessage('stop'); }, 15000); w.postMessage('position fen ' + job.fen); w.postMessage('go depth 12 nodes 600000'); };
  try {
    w = new Worker('assets/stockfish/stockfish-19-lite-single.js');
    w.onmessage = e => { const t = String(e.data); if (!job) return;
      const m = t.match(/ multipv (\d+) .*?score (cp|mate) (-?\d+)(?! \w*bound).*? pv (.+)/);
      if (m){ const v = +m[3]; job.l[m[1]] = {cp: m[2] === 'cp' ? Math.max(-9000, Math.min(9000, v)) : v > 0 ? 10000 - v : -10000 - v, uci: m[4].split(' ')[0], pv: m[4].trim().split(' ').slice(0, 7)}; return; }
      if (!/^bestmove/.test(t)) return;
      const j = job, s = j.fen.split(' ')[1] === 'w' ? 1 : -1, a = j.l[1], b = j.l[2]; job = null; clearTimeout(j.t);
      j.done(a ? {cp: a.cp * s, best: a.uci, cp2: b ? b.cp * s : null, pv: a.pv} : null); next(); };
    w.onerror = () => { dead = true; const j = job; job = null; if (j){ clearTimeout(j.t); j.done(null); } next(); };
    ['uci', 'setoption name MultiPV value 2', 'ucinewgame'].forEach(x => w.postMessage(x));
  } catch(e){ dead = true; }
  return {look(fen, done){ q.push({fen, done}); next(); }, stop(){ q.length = 0; if (job) clearTimeout(job.t); job = null; if (w) w.terminate(); }};
}
// a position nobody needs an engine for: the game is over
function chrOver(c){ return c.in_checkmate() ? {cp: c.turn() === 'w' ? -10000 : 10000, best: null, cp2: null} : c.in_stalemate() || c.insufficient_material() ? {cp: 0, best: null, cp2: null} : null; }

// the piece that just landed can be won for clearly less than it's worth
function chrHangs(c, to){
  const p = c.get(to); if (!p) return 0; let most = 0;
  c.moves({verbose: true}).filter(m => m.to === to && m.captured).forEach(m => { c.move(m); const back = c.moves({verbose: true}).some(x => x.to === to && x.captured); c.undo(); most = Math.max(most, CHS_VAL[p.type] - (back ? CHS_VAL[m.piece] : 0)); });
  return most;
}
const chrBook = sans => { const s = sans.join(' '); return CHS_OPEN.some(([l]) => l === s || l.startsWith(s + ' ')); };
/* label move k. moves as in the game (t, fen, from, to, skip, forced), ev[k] the position before move k, ev[k + 1] after it.
   → {l label, loss (win chance given away, 0 to 100), why} */
function chrJudge(moves, ev, fen0, k, prev){
  const m = moves[k], A = ev[k], B = ev[k + 1], before = k ? moves[k - 1].fen : fen0, c = new Chess(before), mover = c.turn(), s = mover === 'w' ? 1 : -1;
  const wa = s > 0 ? chrWin(A.cp) : 100 - chrWin(A.cp), wb = s > 0 ? chrWin(B.cp) : 100 - chrWin(B.cp), loss = Math.max(0, wa - wb);
  if (m.skip) return {l: 'skip', loss}; if (m.forced) return {l: 'forced', loss};
  const legal = c.moves({verbose: true}), mv = c.move(m.t), uci = mv.from + mv.to + (mv.promotion || ''), isBest = uci === A.best || c.in_checkmate(), out = l => ({l, loss: isBest ? 0 : loss, why: CHR_BAD.includes(l) ? chrWhy(moves, ev, k, c, mv, s) : ''});
  if (k < 14 && !moves.slice(0, k + 1).some(x => x.skip || x.forced) && chrBook(moves.slice(0, k + 1).map(x => x.t.replace(/[+#]/g, '')))) return out('book');
  if (isBest || loss < 1.5){
    const gave = mv.piece !== 'p' && mv.piece !== 'k' && !c.in_checkmate() ? chrHangs(c, mv.to) - (mv.captured ? CHS_VAL[mv.captured] : 0) : 0;
    const w2 = A.cp2 == null ? null : s > 0 ? chrWin(A.cp2) : 100 - chrWin(A.cp2);
    if (gave >= 2 && wb >= 50 && legal.length > 1 && (wa < 96 || (isBest && w2 != null && w2 < 92))) return out('brilliant');   // not when everything wins anyway
    const retake = mv.captured && k && moves[k - 1].to === mv.to;
    if (isBest && !c.in_checkmate() && w2 != null && wa - w2 >= 18 && !retake && w2 < 80 && wa > 25) return out('great');
  }
  if (isBest) return out('best');
  if (loss >= 10 && prev && prev.loss >= 10 && !['skip', 'forced'].includes(prev.l) && wb >= 42) return out('miss');
  return out(loss < 2 ? 'excellent' : loss < 5 ? 'good' : loss < 10 ? 'inaccuracy' : loss < 20 ? 'mistake' : 'blunder');
}
// why a move was bad, in a few words: what the other side gets, or what was there to take
function chrWhy(moves, ev, k, c, mv, s){
  const A = ev[k], B = ev[k + 1], from = u => ({from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4]});
  if (B.cp * s < -9000){ const n = 10000 - Math.abs(B.cp); return n <= 1 ? 'It allows checkmate in one.' : 'It lets the other side force checkmate.'; }
  if (A.cp * s > 9000) return 'There was a forced checkmate here.';
  if (B.best){ const r = c.move(from(B.best));
    if (r){ const back = c.moves({verbose: true}).some(x => x.to === r.to && x.captured), net = r.captured ? CHS_VAL[r.captured] - (back ? CHS_VAL[r.piece] : 0) - (r.to === mv.to && mv.captured ? CHS_VAL[mv.captured] : 0) : 0; c.undo();
      if (net >= 1 && r.captured !== 'p') return r.to === mv.to ? `The ${CHS_NAME[r.captured]} can be taken there.` : `It leaves the ${CHS_NAME[r.captured]} on ${r.to} to be taken.`;
      if (net >= 1) return `It loses the pawn on ${r.to}.`; } }
  c.undo(); const b = A.best && c.move(from(A.best)); if (b) c.undo(); c.move(mv);
  if (b && b.captured && b.captured !== 'p' && b.to !== mv.to && CHS_VAL[b.captured] > (mv.captured ? CHS_VAL[mv.captured] : 0)) return `The ${CHS_NAME[b.captured]} on ${b.to} could have been taken.`;
  // nothing at once: follow Stockfish's line a few moves and see what's gone once the captures stop
  const line = B.pv || [], d = new Chess(c.fen()), me = mv.color; let net = mv.captured ? CHS_VAL[mv.captured] : 0, quiet = net;
  for (const u of line){ const x = d.move(from(u)); if (!x) break; if (x.captured) net += (x.color === me ? 1 : -1) * CHS_VAL[x.captured]; else quiet = net; }
  return quiet <= -8 ? 'It ends up losing the queen.' : quiet <= -5 ? 'It ends up losing a rook.' : quiet <= -3 ? 'It ends up losing a piece.' : quiet <= -2 ? 'It ends up losing material.' : '';
}
// accuracy from the win chance each move gave away; lost turns and forced moves don't count
function chrAccuracy(list){
  const a = list.filter(x => !['skip', 'forced'].includes(x.l)).map(x => Math.max(0, Math.min(100, 103.1668 * Math.exp(-.04354 * x.loss) - 3.1669))); if (!a.length) return null;
  const mean = a.reduce((n, x) => n + x, 0) / a.length, harm = a.length / a.reduce((n, x) => n + 1 / Math.max(x, 5), 0); return Math.round((mean + harm) * 5) / 10;
}

/* ---------- Review for real time and 4 players ----------
   Plain Stockfish only knows turns and checks, so these two modes use one that was taught their rules (assets/stockfish/
   stockfish-live.js): pieces rest after moving, kings are simply taken, and the board can be the big cross. It still thinks in
   turns, so the clock is turned into them: a player makes a move every so often in the game at hand (gap), and a piece sits out as
   many turns as its rest would last at that pace. With 4 players it sees one side against the other three, which make one move
   between them for each of that side's, and the score starts level each time (three armies would always be "winning"). */
const CHL_LABELS = ['great', 'best', 'excellent', 'good', 'inaccuracy', 'miss', 'mistake', 'blunder', 'skip'];
const chlRest = (P, t) => Math.max(0, (P.rest || 0) - t - 150);
function chlEngine(){
  let w = null, id = 0, dead = false; const wait = new Map(), fail = () => { dead = true; wait.forEach(f => f(null)); wait.clear(); };
  try { w = new Worker('assets/stockfish/stockfish-live.js'); w.onmessage = e => { const f = wait.get(e.data.id); wait.delete(e.data.id); if (e.data.dead){ fail(); if (f) f(null); } else if (f) f(e.data.out); }; w.onerror = fail; } catch(e){ dead = true; }
  const ask = (cmds, done) => { if (dead){ setTimeout(() => done(null), 0); return; } wait.set(++id, done); w.postMessage({id, cmds}); };
  /* the best move for whoever moves m on board B, and what m itself is worth. n: [depth, positions to look at]
     → {best: {cp, line: [[from, to]…]}, cp2, got: {cp, line}}, scores as the mover sees them */
  function look(B, m, gap, n, done){
    const P = chlPosition(B, B.cells[m.from].s, m.t, gap), same = l => l.line[0][0] === m.from && l.line[0][1] === m.to;
    // the lines of the last depth it finished, by rank
    const read = o => { let d = 0; const all = {}; o.split('\n').forEach(t => { const x = t.match(/ depth (\d+) .*? multipv (\d+) score (cp|mate) (-?\d+)(?! \w*bound).*? pv (.+)/); if (!x) return; const v = +x[4];
        (all[x[1]] = all[x[1]] || {})[x[2]] = {cp: x[3] === 'cp' ? Math.max(-8900, Math.min(8900, v)) : v > 0 ? 10000 - v : -10000 - v, line: x[5].trim().split(' ').map(P.read)}; if (+x[1] > d && Object.keys(all[x[1]]).length > 1) d = +x[1]; });
      return all[d] || all[Math.max(...Object.keys(all))] || {}; };
    const go = `go ${n[0]} ${n[1]} 2`;
    ask(['variant ' + P.rules, 'fen ' + P.fen, 'rest ' + P.rest, ...(B.n > 8 ? ['level'] : []), go], o => { const l = o && read(o); if (!l || !l[1]) return done(null); const cp2 = l[2] ? l[2].cp : null;
      if (same(l[1])) return done({best: l[1], cp2, got: l[1]});
      // the played move against the best one, side by side in one search so both get the same depth
      ask([`${go} ${P.move(...l[1].line[0])} ${P.move(m.from, m.to)}`], q => { const h = q && read(q); if (!h || !h[1]) return done(null); const got = [h[1], h[2]].find(z => z && same(z)), best = [h[1], h[2]].find(z => z && !same(z)) || l[1];
        done(got ? got.cp >= best.cp ? {best: got, cp2, got} : {best, cp2, got} : null); }); });
  }
  return {look, stop(){ if (w) w.terminate(); wait.clear(); dead = true; }};
}
// a board at time t as the engine reads it, with side s to move. On the cross the board is turned so that s plays up from the bottom
function chlPosition(B, s, t, gap){
  const n = B.n, four = n > 8, up = B.dir[s][0] === -1, turn = i => { const r = Math.floor(i / n), c = i % n; return !four || !s ? i : s === 1 ? (n - 1 - c) * n + r : s === 2 ? n * n - 1 - i : c * n + n - 1 - r; };
  const cells = Array(n * n), from = Array(n * n); B.cells.forEach((P, i) => { cells[turn(i)] = P; from[turn(i)] = i; });
  const name = i => { const j = turn(i); return 'abcdefghijklmn'[j % n] + (n - Math.floor(j / n)); }, back = q => from[(n - +q.slice(1)) * n + 'abcdefghijklmn'.indexOf(q[0])];
  const ch = P => { const rel = four ? (P.s - s + 4) % 4 : up ? (P.s === s ? 0 : 2) : P.s === s ? 2 : 0; return !rel ? P.k.toUpperCase() : P.k === 'p' ? ' apd'[rel] : P.k; }, half = gap / 2, rest = [Math.ceil(CHL_REST / half)], rows = [];
  for (let r = 0; r < n; r++){ let l = '', e = 0; for (let c = 0; c < n; c++){ const P = cells[r * n + c]; if (P === null){ e++; continue; } if (e){ l += e; e = 0; } l += P === undefined ? '*' : ch(P); if (P && chlRest(P, t)) rest.push((n - 1 - r) * 14 + c, Math.ceil(chlRest(P, t) / half)); } rows.push(l + (e || '')); }
  const P0 = B.cells;
  return {rules: four ? 'fbfour' : 'fblive', fen: `${rows.join('/')} ${four || up ? 'w' : 'b'} - - 0 1`, rest: rest.join(' '),
    move: (a, b) => name(a) + name(b) + (P0[a].k === 'p' && B.promo(s, Math.floor(b / n), b % n) ? 'q' : ''), read: u => { const m = u.match(/^([a-n]\d+)([a-n]\d+)/); return [back(m[1]), back(m[2])]; }};
}
const CHL_REST = 8000;
const chlCopy = B => ({...B, out: B.out.slice(), cells: B.cells.map(P => P ? {...P} : P)});
/* label move m on board B (as it was just before) from what the engine said. prev: the move before it, sq: a square's name or '',
   whose: "Sam’s", "your"… → {l, loss (win chance given away, 0 to 100), why, best: [from, to], cp, win} */
// this engine's scores for quiet moves run high, more so on the cross, and there a king that falls many moves on isn't certain
const chlWin = (B, cp) => Math.abs(cp) > 9000 ? B.n > 8 && 10000 - Math.abs(cp) > 2 ? chrWin(Math.sign(cp) * 900) : chrWin(cp) : chrWin(cp * (B.n > 8 ? .45 : .6));
function chlJudge(B, m, x, prev, sq, whose){
  const T = B.cells[m.to], P = B.cells[m.from], A = x.best, G = x.got, wa = chlWin(B, A.cp), wb = Math.min(wa, chlWin(B, G.cp)), loss = wa - wb, isBest = A === G, top = B.cells[A.line[0][1]];
  const out = (l, why) => ({l, loss: isBest ? 0 : loss, why: why || '', best: A.line[0], cp: A.cp, win: wb});
  if (T && T.k === 'k') return {...out('best'), loss: 0, win: 100};
  if (top && top.k === 'k') return out('miss', `${whose(top.s, 1)} king could have been taken.`);
  if (isBest && x.cp2 != null && wa - chlWin(B, x.cp2) >= 18 && chlWin(B, x.cp2) < 80 && wa > 25 && !(T && (CHS_VAL[T.k] >= CHS_VAL[P.k] || (prev && prev.to === m.to)))) return out('great');   // taking something for free is easy to see
  if (isBest) return out('best'); if (loss < 2) return out('excellent'); if (loss < 5) return out('good');
  const won = (top ? CHS_VAL[top.k] : 0) - (T ? CHS_VAL[T.k] : 0), on = i => sq(i) ? ` on ${sq(i)}` : '', missed = top && won >= 2 ? `${whose(top.s, 1)} ${CHS_NAME[top.k]}${on(A.line[0][1])} could have been taken.` : '';
  const why = chlWhy(B, m, G.line, A.line, (A.cp - G.cp) / 85, G.cp, on, whose);
  if (won >= 3 && loss >= 10 && !why) return out('miss', missed);
  const gain = missed || why ? null : chlLine(B, A.line), more = gain && Math.min(gain.net - Math.max(0, chlLine(B, G.line).net), (A.cp - G.cp) / 85);
  const chance = !gain ? '' : gain.king != null ? `There was a way to take ${whose(gain.king, 0)} king here.` : more >= 8 ? 'There was a way to win a queen here.' : more >= 5 ? 'There was a way to win a rook here.' : more >= 3 ? 'There was a way to win a piece here.' : '';
  return out(loss < 10 ? 'inaccuracy' : loss < 20 ? 'mistake' : 'blunder', why || missed || chance);
}
// what a line of moves wins for the side that starts it, once the captures stop
function chlLine(B, line){
  const D = chlCopy(B), me = D.cells[line[0][0]].s; let net = 0, quiet = 0;
  for (const [a, b] of line){ if (a === b) continue; const X = D.cells[b]; if (!D.cells[a]) break; if (X && X.k === 'k') return {net: quiet, king: X.s === me ? null : X.s}; chDo(D, a, b); if (X) net += (X.s === me ? -1 : 1) * CHS_VAL[X.k]; else quiet = net; }
  return {net: quiet, king: null};
}
// what goes wrong after the move: the king, a piece that's taken at once (unless the best move loses it too), or what's gone a few
// moves on. worth: how much worse than the best move it was, in pawns
function chlWhy(B, m, line, best, worth, cp, on, whose){
  const D = chlCopy(B), me = D.cells[m.from].s, by = P => D.n > 8 ? ` ${whose(P.s, 1)} ${CHS_NAME[P.k]} can take it.` : '', hit = i => B.cells.some((P, j) => P && P.s !== me && !B.out.includes(P.s) && chMoves(B, j, true).includes(i)), took = chDo(D, m.from, m.to);
  let net = took ? CHS_VAL[took.k] : 0, quiet = net;
  for (let i = 1; i < line.length; i++){
    const [a, b] = line[i], P = D.cells[a]; if (!P) break; if (a === b) continue; const X = D.cells[b], back = line[i + 1] && line[i + 1][1] === b && line[i + 1][0] !== b;
    if (i === 1 && X && X.s === me){ if (X.k === 'k') return hit(B.cells.findIndex(q => q && q.s === me && q.k === 'k')) ? 'The king was under attack, and this didn’t save it.' : 'It leaves the king open to be taken.';
      if (!(best[1] && best[1][1] === b && b !== m.to) && CHS_VAL[X.k] - (back ? CHS_VAL[P.k] : 0) - (b === m.to && took ? CHS_VAL[took.k] : 0) >= 1) return (b === m.to ? `The ${CHS_NAME[X.k]} can be taken there.` : `It leaves the ${CHS_NAME[X.k]}${on(b)} to be taken.`) + by(P); }
    if (X && X.k === 'k'){ return X.s === me ? 'It ends with the king being taken.' : ''; }
    chDo(D, a, b); if (X) net += (X.s === me ? -1 : 1) * CHS_VAL[X.k]; else quiet = net;
  }
  quiet = Math.max(quiet, -worth); return cp < -9000 ? 'The king can’t get away after this.' : quiet <= -8 ? 'It ends up losing the queen.' : quiet <= -5 ? 'It ends up losing a rook.' : quiet <= -3 ? 'It ends up losing a piece.' : quiet <= -2 ? 'It ends up losing material.' : '';
}
// 4 players: how much each side has left, in points (pawn 1, knight and bishop 3, rook 5, queen 9), 0 once it's out
const chlPoints = (B, sides) => Array.from({length: sides}, (_, s) => B.out.includes(s) ? 0 : 1 + B.cells.reduce((n, P) => n + (P && P.s === s && P.k !== 'k' ? CHS_VAL[P.k] : 0), 0));
