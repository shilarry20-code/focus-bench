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
