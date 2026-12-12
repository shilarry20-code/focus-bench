/* ---------- Games: Chess ----------
   Answer questions to earn your moves, at a chess club (green felt, wooden board, parchment score sheets).
   Three modes, picked on the setup screen:
   - Turn by turn: normal chess (chess.js keeps the rules). Each turn starts with a question; right = you move, wrong =
     your turn is skipped and they move again. Miss while in check and your king is taken. Checkmate wins.
   - Real time: no turns. Answer right, then you have 10 seconds to move any piece that isn't resting; each piece
     rests 8 seconds after it moves. No check rule: take the king to win.
   - 4 players: four armies on a cross-shaped board, always real time. Take a king to knock that player out (their
     pieces leave the board). Last king standing wins.
   The other players are real players near your rating. In the 2-player modes they play with Stockfish (GPL-3.0,
   assets/stockfish), set weaker or stronger by their rating; Stockfish isn't built for 4 players, so there they play
   by a simple greedy rule. If Stockfish can't load, they fall back to the same rule. */

/* ---- the piece set: our own, bold outlines. White pieces are white, black pieces dark gray, both with a black
   outline; the bishop has a slash cut; the 4-player armies are colored ---- */
const CC_P = {
  p: '<circle cx="22.5" cy="11.8" r="5.4"/><path d="M15.4 32.4 C19.4 28 20.2 22.4 20.4 16.6 L24.6 16.6 C24.8 22.4 25.6 28 29.6 32.4 Z"/>',
  r: '<path d="M13 6.6 h4.4 v4 h3.4 v-4 h3.4 v4 h3.4 v-4 h4.4 v9 h-2.6 v16.8 h-13.8 v-16.8 h-2.6 Z"/>',
  n: '<path d="M14.6 32.4 C14.6 27.8 17.2 25.4 19.6 23.4 C16.6 24.4 13.2 24.6 11.2 23 C9.6 21.6 10.2 19.4 11.8 17.8 C14.8 14.8 17 10.8 21 9.4 L22 6.6 L24.6 8.8 C31.2 9.8 34.6 15.8 34.6 22 C34.6 26.4 32 29.4 31.6 32.4 Z"/>',
  b: '<circle cx="22.5" cy="7" r="3"/><path d="M22.5 10.6 C15.6 15.8 13.6 22 14.2 26.8 C14.6 30.4 17.4 32.4 22.5 32.4 C27.6 32.4 30.4 30.4 30.8 26.8 C31.4 22 29.4 15.8 22.5 10.6 Z"/>',
  q: '<path d="M12.8 32.4 L9.8 15.6 L15 23.4 L18.4 12.4 L22.5 22.2 L26.6 12.4 L30 23.4 L35.2 15.6 L32.2 32.4 Z"/><circle cx="9.8" cy="14.4" r="2.6"/><circle cx="18.4" cy="11" r="2.6"/><circle cx="26.6" cy="11" r="2.6"/><circle cx="35.2" cy="14.4" r="2.6"/>',
  k: '<path d="M20.7 3.4 h3.6 v3.2 h3.2 v3.6 h-3.2 v3.4 h-3.6 v-3.4 h-3.2 v-3.6 h3.2 z"/><path d="M13.2 32.4 C7.6 28 8 15.8 22.5 15.8 C37 15.8 37.4 28 31.8 32.4 Z"/>',
};
const CC_BASE = '<rect x="11.5" y="32" width="22" height="6" rx="3"/>';
// side colors: [fill, outline]. 0/1 = white/black; in 4 players 0–3 = red, blue, yellow, green
const CC_COL2 = [['#ffffff', '#141414'], ['#4b4b4b', '#141414']];
const CC_COL4 = [['#e8523f', '#5a1a12'], ['#3b7be8', '#12264f'], ['#f2c230', '#5a4205'], ['#3fae5c', '#123d1f']];
const CC_SVG = new Map();
function chPiece(k, fill, line){
  const key = k + fill; if (CC_SVG.has(key)) return CC_SVG.get(key);
  const sh = CC_P[k] + CC_BASE, w = 2.6;
  // a thick outline underneath, the fill on top: only the outer edge of the whole shape shows
  let s = `<g fill="${line}" stroke="${line}" stroke-width="${w * 2}" stroke-linejoin="round">${sh}</g><g fill="${fill}">${sh}</g>`;
  if (k === 'b') s += `<path d="M32 12.6 L22.2 23.4" stroke="${line}" stroke-width="${w * 1.2}" stroke-linecap="round" fill="none" clip-path="url(#chBclip)"/>`;
  const out = `<svg viewBox="0 0 45 45" class="cz-pc" aria-hidden="true">${s}</svg>`;
  CC_SVG.set(key, out); return out;
}
const CC_DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><clipPath id="chBclip">${CC_P.b}</clipPath></defs></svg>`;
const CC_NAME = {p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king'};
const CC_VAL = {p: 1, n: 3, b: 3, r: 5, q: 9, k: 100};

/* ---- Stockfish, in a worker, one search at a time ---- */
let SF = null;
function sfGet(){
  if (SF) return SF;
  SF = {q: [], busy: null, stale: 0, dead: false};
  try {
    const w = new Worker('assets/stockfish/stockfish-19-lite-single.js'); SF.w = w;
    w.onmessage = e => {
      const m = String(e.data).match(/^bestmove (\S+)/); if (!m) return;
      if (SF.stale){ SF.stale--; return; }               // the answer to a search we gave up on
      const j = SF.busy; SF.busy = null; if (j){ clearTimeout(j.t); j.cb(m[1] === '(none)' ? null : m[1]); }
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
const chSkill = p => Math.max(0, Math.min(20, Math.round((p.r - 700) / 180)));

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

/* ---- the game ---- */
const gmChess = (() => {
  let R0, ST;
  const MODES = [
    ['turn', 'Turn by turn', '2 players', 'Normal turns. Answer right to move; get it wrong and your turn is skipped. Checkmate wins.'],
    ['live', 'Real time', '2 players', 'No turns. Answer right, then move right away. Each piece rests 8 seconds after it moves. Take the king to win.'],
    ['four', '4 players', 'always real time', 'Four armies on a cross-shaped board, all in real time. Take a king to knock that player out. Last king standing wins.']];
  const REST = 8000, MOVE_WIN = 10000, LIMIT = 15 * 60 * 1000;
  // turn by turn time controls, like chess.com: minutes | seconds added after each turn
  const TCS = [['Bullet', [['1 min', '1+0'], ['1 | 1', '1+1'], ['2 | 1', '2+1']]], ['Blitz', [['3 min', '3+0'], ['3 | 2', '3+2'], ['5 min', '5+0']]], ['Rapid', [['10 min', '10+0'], ['15 | 10', '15+10'], ['30 min', '30+0']]]];
  const tcNow = () => GM.opt.chessTC || '10+0';
  const tcName = t => t === 'none' ? 'No timer' : (TCS.flatMap(([, l]) => l).find(([, v]) => v === t) || [t])[0];

  function start(r, st){
    R0 = r; ST = st; r.mode = GM.opt.chessMode || 'turn';
    st.classList.add('gm-chess');
    // Play again goes straight back into the same mode
    if (r.replay){ begin(); return; }
    setup();
  }
  /* ---- setup: pick a mode ---- */
  function modeArt(m){
    if (m === 'turn') return chPiece('k', '#ffffff', '#141414') + chPiece('k', '#4b4b4b', '#141414');
    if (m === 'live') return chPiece('n', '#ffffff', '#141414') + chPiece('n', '#4b4b4b', '#141414') + '<svg viewBox="0 0 40 40" class="cz-pc" aria-hidden="true"><circle cx="20" cy="22" r="15" fill="#fff" stroke="#2b2420" stroke-width="3"/><path d="M20 22 V13 M20 22 L27 26" stroke="#2b2420" stroke-width="3" stroke-linecap="round"/><rect x="16" y="2" width="8" height="5" rx="1.5" fill="#2b2420"/></svg>';
    return CC_COL4.map(([f, l]) => chPiece('k', f, l)).join('');
  }
  function setup(){
    const r = R0, g = guideById(r.gid), src = gmSources(g).filter(s => gmSel(g).includes(s.key));
    ST.innerHTML = `${CC_DEFS}<div class="cz-wrap"><div class="cz-head"><button class="cz-leave" data-gx="leave">← Leave the table</button></div>
      <div class="cz-setup"><h2>Chess</h2><p class="cz-sub">Answer questions to earn your moves. Pick how you want to play.</p>
        <div class="cz-modes">${MODES.map(([k, t, n, d]) => `<button class="cz-mode${r.mode === k ? ' on' : ''}" data-cmode="${k}" aria-pressed="${r.mode === k}"><span class="cz-mode-art">${modeArt(k)}</span><b>${t}</b><small>${n}</small><span>${d}</span></button>`).join('')}</div>
        ${r.mode === 'turn' ? `<div class="cz-tc"><b>Time control</b><div class="cz-tc-rows">${TCS.map(([n, l]) => `<div class="cz-tc-row"><span>${n}</span>${l.map(([lab, v]) => `<button class="cz-tcb${tcNow() === v ? ' on' : ''}" data-ctc="${v}" aria-pressed="${tcNow() === v}">${lab}</button>`).join('')}</div>`).join('')}<div class="cz-tc-row"><span></span><button class="cz-tcb wide${tcNow() === 'none' ? ' on' : ''}" data-ctc="none" aria-pressed="${tcNow() === 'none'}">No timer</button></div></div><small>Your clock runs while you answer and move. Run out and you lose.</small></div>` : ''}
        <div class="cz-src gs-opt" id="gsSrc">${gmSrcHtml(g)}</div>
        <p class="cz-note">You’ll play ${r.mode === 'four' ? '3 other players' : 'another player'} near your rating.</p>
        <button class="cz-go" data-cx="go">${r.mode === 'turn' ? 'Start turn by turn' : r.mode === 'live' ? 'Start real time' : 'Start 4-player game'}</button>
        <p class="cz-credit">The other players think with <a href="https://stockfishchess.org/" target="_blank" rel="noopener">Stockfish</a>, a free chess engine (GPL-3.0, <a href="https://github.com/official-stockfish/Stockfish" target="_blank" rel="noopener">source</a>).</p></div></div>`;
  }

  /* ---- the shared layout: name plates around the board, question and logs on the right ---- */
  function plate(p, side, note){
    const col = r => r.mode === 'four' ? CC_COL4[side][0] : null;
    return `<div class="cz-plate" data-plate="${side}">${p.me ? myAvatar('gm-av') : `<button data-bot="${p.w}" class="gm-avb">${gmAv(p)}</button>`}<div class="cz-plate-n"><b>${p.me ? 'You' : `<button data-bot="${p.w}">${esc(p.name)}</button>`}</b><small>${note}</small>${R0.mode !== 'four' ? `<span class="cz-cap" data-cap="${side}"></span>` : ''}</div><span class="cz-plate-s" data-pstat="${side}"></span>${R0.mode === 'turn' && R0.tc ? `<span class="cz-clock" data-clock="${side}">${clockText(R0.clock[side])}</span>` : ''}${col(R0) ? `<i class="cz-dot" style="background:${col(R0)}"></i>` : ''}</div>`;
  }
  function layout(title, sub){
    const r = R0;
    const two = r.mode !== 'four';
    ST.innerHTML = `${CC_DEFS}<div class="cz-wrap"><div class="cz-head"><button class="cz-leave" data-gx="leave">← Leave the table</button><div class="cz-title"><b>${title}</b><small>${sub}</small></div><span class="g-bar-sp"></span><div class="cz-stats" id="chStats"></div></div>
      <div class="cz-body"><div class="cz-left">
          ${two ? plate(r.ps[1], 1, r.mode === 'turn' ? 'Black' : 'Black · capture the king to win') : ''}
          <div class="cz-board-wrap"><div class="cz-board ${two ? 'n8' : 'n14'}" id="chBoard"></div></div>
          ${two ? plate(r.ps[0], 0, r.mode === 'turn' ? 'White' : 'White · capture the king to win') : ''}
        </div>
        <div class="cz-right"><div class="cz-card cz-q" id="chQ"></div>
          ${r.mode === 'four' ? `<div class="cz-card"><b class="cz-h">Players</b><div id="chPlayers"></div></div>` : ''}
          ${r.mode !== 'turn' ? '<div class="cz-card"><b class="cz-h">Cooling down</b><div class="cz-cools" id="chCool"></div></div>' : ''}
          <div class="cz-card"><div class="cz-mvh"><b class="cz-h">${r.mode === 'turn' ? 'Moves' : 'Live'}</b>${r.mode === 'turn' ? '<span class="cz-nav"><button data-cnav="first" title="First position" aria-label="First position">⏮</button><button data-cnav="prev" title="Back a move (←)" aria-label="Back a move">◀</button><button data-cnav="next" title="Forward a move (→)" aria-label="Forward a move">▶</button><button data-cnav="last" title="Back to the game" aria-label="Back to the game">⏭</button></span>' : ''}</div><div id="chView"></div><div id="chLog" class="${r.mode === 'turn' ? 'cz-moves' : 'cz-live'}"></div></div>
          <div class="cz-card cz-how"><b class="cz-h">How it works</b><span>${r.mode === 'turn' ? 'Each turn starts with a question. Right answer: you move. Wrong answer: your turn is skipped and they move again. They answer questions too, so they can lose turns as well. Miss while you’re in check and your king is taken.'
            : r.mode === 'live' ? 'No turns. Answer right, then you have 10 seconds to move any piece that isn’t resting. Each piece rests 8 seconds after it moves. There’s no check: take the king to win.'
            : 'Always real time. Answer right, then move within 10 seconds. Each piece rests 8 seconds after it moves. Take a king to knock that player out; their pieces leave the board. Last king standing wins.'}</span></div>
        </div></div></div>`;
    ST.scrollTop = 0;
  }
  // a question card (themed tiles) or the "move now" prompt
  function showQ(){
    const r = R0, q = r.q;
    $('#chQ').innerHTML = `<div class="cz-qh"><span class="cz-tag">${r.mode === 'turn' ? 'Your turn · ' : ''}${esc(q.tag)}</span><b id="chVerdict"></b></div>
      <p class="cz-qt">${qInline(q.q)}</p><div class="cz-ans">${q.ch.map((c, i) => `<button class="cz-a" data-gans="${i}"><span>${'ABCD'[i]}</span>${qInline(c)}</button>`).join('')}</div><div class="cz-msg" id="chMsg"></div>`;
  }
  function msg(h, cls){ const m = $('#chMsg'); if (m){ m.innerHTML = h; m.className = 'cz-msg' + (cls ? ' ' + cls : ''); } }
  function markAns(i){
    const q = R0.q, ok = i === q.ok;
    ST.querySelectorAll('[data-gans]').forEach((b, k) => { b.disabled = true; if (k === q.ok) b.classList.add('right'); else if (k === i) b.classList.add('wrong'); });
    const v = $('#chVerdict'); if (v){ v.textContent = ok ? 'Correct!' : i < 0 ? 'Out of time' : 'Not quite'; v.className = ok ? 'ok' : 'no'; }
  }
  function log(h){ const r = R0; r.live.unshift(h); if (r.live.length > 40) r.live.pop(); const el = $('#chLog'); if (el && r.mode !== 'turn') el.innerHTML = r.live.map(x => `<div>${x}</div>`).join(''); }
  const nm = p => p.me ? '<b class="cz-you">You</b>' : `<b>${esc(p.name)}</b>`;
  const sqName = i => 'abcdefgh'[i % 8] + (8 - Math.floor(i / 8));
  function stats(items){ const s = $('#chStats'); if (s) s.innerHTML = items.map(([v, l, hot]) => `<span><b class="${hot ? 'hot' : ''}">${v}</b><small>${l}</small></span>`).join(''); }

  /* ---- drawing the board (custom boards and chess.js boards both go through cells) ---- */
  // cells: [{piece: svg or '', light, hl, sel, dot, cap, cool: [secs, frac], dim, lab}]
  function drawBoard(cells){
    const b = $('#chBoard'); if (!b) return;
    b.innerHTML = cells.map((c, i) => c.off ? '<span class="cz-off"></span>' : `<button class="cz-sq ${c.light ? 'l' : 'd'}${c.hl ? ' hl' : ''}${c.sel ? ' sel' : ''}${c.dot ? ' can' : ''}" data-csq="${i}" ${c.click ? '' : 'tabindex="-1"'} aria-label="${c.name || ''}">${c.lab || ''}${c.piece ? `<span class="cz-p${c.dim ? ' dim' : ''}">${c.piece}</span>` : ''}${c.cool ? `<span class="cz-cool" style="--a:${Math.round(c.cool[1] * 360)}deg"></span><span class="cz-cs">${c.cool[0]}s</span>` : ''}${c.dot ? (c.cap ? '<span class="cz-capr"></span>' : '<span class="cz-dotm"></span>') : ''}</button>`).join('');
  }
  const ranksLab = (r, f, light, n) => (f === 0 ? `<span class="cz-lab rk ${light ? 'l' : 'd'}">${n - r}</span>` : '') + (r === n - 1 ? `<span class="cz-lab fl ${light ? 'l' : 'd'}">${'abcdefghijklmn'[f]}</span>` : '');

  /* =====================================================================
     Turn by turn (chess.js)
     ===================================================================== */
  // what each side has taken (from the pieces missing off the board) and who's ahead on material, like chess.com
  const CAP_ORDER = ['p', 'n', 'b', 'r', 'q'], CAP_START = {p: 8, n: 2, b: 2, r: 2, q: 1};
  function capDraw(pieces){
    const n = [{}, {}], mat = [0, 0];
    pieces.forEach(([k, sd]) => { if (k === 'k') return; n[sd][k] = (n[sd][k] || 0) + 1; mat[sd] += CC_VAL[k]; });
    [0, 1].forEach(sd => {
      const el = ST.querySelector(`[data-cap="${sd}"]`); if (!el) return;
      const foe = 1 - sd, d = mat[sd] - mat[foe];
      el.innerHTML = CAP_ORDER.map(k => { const gone = Math.max(0, CAP_START[k] - (n[foe][k] || 0)); return gone ? `<span class="cz-capg">${chPiece(k, CC_COL2[foe][0], '#141414').repeat(gone)}</span>` : ''; }).join('') + (d > 0 ? `<b class="cz-adv">+${d}</b>` : '');
    });
  }
  const clockText = ms => { ms = Math.max(0, ms); const s = ms / 1000; return s < 20 ? `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}` : gmClock(Math.ceil(s)); };
  // the clocks: the side to move runs; when a turn ends, its time is taken off and the increment added
  function clockGo(side){
    const r = R0; if (!r.tc) return; const now = Date.now();
    if (r.run != null){ r.clock[r.run] -= now - r.at; r.clock[r.run] += r.tc.inc * 1000; }
    r.run = side; r.at = now;
  }
  const clockLeft = side => R0.clock[side] - (R0.run === side ? Date.now() - R0.at : 0);
  function clockTick(){
    const r = R0; if (r.done || !r.tc) return;
    [0, 1].forEach(sd => { const e = ST.querySelector(`[data-clock="${sd}"]`); if (e){ const ms = clockLeft(sd); e.textContent = clockText(ms); e.classList.toggle('run', r.run === sd); e.classList.toggle('low', ms < 20000); } });
    if (r.run != null && clockLeft(r.run) <= 0){ r.clock[r.run] = 0; finish(r.run === 1, r.run === 1 ? `${esc(r.ps[1].name)} ran out of time.` : 'You ran out of time.'); }
  }
  function turnStart(){
    const r = R0; r.c = new Chess(); r.moves = []; r.skips = [0, 0]; r.phase = 'q'; r.sel = null; r.last = null;
    r.fen0 = r.c.fen(); r.view = null;
    const tc = tcNow(); r.tc = tc === 'none' ? null : {base: +tc.split('+')[0], inc: +tc.split('+')[1]}; r.run = null;
    if (r.tc) r.clock = [r.tc.base * 60000, r.tc.base * 60000];
    sfNewGame();
    layout('Chess · turn by turn', `${r.tc ? tcName(tc) + ' · ' : ''}${esc(r.srcTitle)}`);
    if (r.tc) gmEvery(clockTick, 100);
    turnMine();
  }
  const myTurn = () => R0.c.turn() === 'w';
  function turnStats(){ const r = R0; stats([[`Move ${Math.floor(r.moves.length / 2) + 1}`, myTurn() ? 'your turn' : 'their turn', false], [`${r.log.filter(l => l.ok).length}/${r.log.length}`, 'right'], [r.skips[0], `turn${r.skips[0] === 1 ? '' : 's'} skipped`, r.skips[0] > 0]]); }
  function pstat(side, t, cls){ const e = ST.querySelector(`[data-pstat="${side}"]`); if (e){ e.textContent = t; e.className = 'cz-plate-s' + (cls ? ' ' + cls : ''); } }
  // looking back at an earlier position (r.view = a move's index; null = the game as it is now)
  function viewAt(k){
    const r = R0, n = r.moves.length;
    r.view = k == null || (k >= n - 1 && k !== -1) ? null : Math.max(-1, k);
    if (r.view === -1 && !n) r.view = null;
    r.sel = null; turnDraw();
  }
  function turnDraw(){
    const r = R0, view = r.view != null, vc = view ? new Chess(r.view < 0 ? r.fen0 : r.moves[r.view].fen) : null;
    const bd = (vc || r.c).board(), moves = !view && r.sel ? r.c.moves({square: r.sel, verbose: true}) : [];
    const last = view ? (r.view >= 0 ? r.moves[r.view] : null) : r.last;
    const cells = [];
    for (let ri = 0; ri < 8; ri++) for (let f = 0; f < 8; f++){
      const name = 'abcdefgh'[f] + (8 - ri), p = bd[ri][f], light = (ri + f) % 2 === 0, mv = moves.find(m => m.to === name);
      cells.push({name, light, piece: p ? chPiece(p.type, CC_COL2[p.color === 'w' ? 0 : 1][0], '#141414') : '', hl: last && (last.from === name || last.to === name), sel: r.sel === name, dot: !!mv, cap: mv && !!p, click: r.phase === 'move' || view, lab: ranksLab(ri, f, light, 8)});
    }
    drawBoard(cells);
    capDraw(bd.flat().filter(Boolean).map(p => [p.type, p.color === 'w' ? 0 : 1]));
    const el = $('#chLog');
    if (el){
      // every move, scrollable; tap one to see the board as it was then
      const cell = k => { const m = r.moves[k]; if (!m) return '<span></span>'; return `<button class="cz-mv${m.skip ? ' skip' + (m.me ? ' me' : '') : ''}${r.view === k ? ' on' : ''}" data-cmv="${k}">${m.t}</button>`; };
      const rows = []; for (let k = 0; k < r.moves.length; k += 2) rows.push(`<span class="n">${k / 2 + 1}.</span>${cell(k)}${cell(k + 1)}`);
      const atEnd = el.scrollHeight - el.scrollTop - el.clientHeight < 30;
      el.innerHTML = rows.join('') || '<span class="cz-empty">No moves yet.</span>';
      if (view){ const on = el.querySelector('.cz-mv.on'); if (on) on.scrollIntoView({block: 'nearest'}); } else if (atEnd || r.moves.length !== r.mvN) el.scrollTop = el.scrollHeight;
      r.mvN = r.moves.length;
    }
    const vb = $('#chView'); if (vb) vb.innerHTML = view ? `<div class="cz-viewing">Looking at ${r.view < 0 ? 'the start' : `move ${Math.floor(r.view / 2) + 1}${r.view % 2 ? ' (Black)' : ''}`}. <button data-cnav="last">Back to the game</button></div>` : '';
    turnStats();
  }
  function turnMine(){
    const r = R0; if (r.done) return;
    r.phase = 'q'; r.q = gmNextQ(); clockGo(0); showQ(); pstat(0, 'Answering', 'go'); pstat(1, 'Waiting'); turnDraw();
    if (r.c.in_check()) msg('<b>You’re in check.</b> Answer right to get out of it; miss and your king is taken.', 'warn');
  }
  function turnAnswer(i){
    const r = R0; if (r.phase !== 'q' || r.done) return;
    const ok = gmRecord(r.q, i); markAns(i);
    if (ok){ r.phase = 'move'; pstat(0, 'Your move', 'go'); msg('Make your move: tap a piece, then where it goes.', 'ok'); turnDraw(); return; }
    r.phase = 'wait'; msg(gmFeedHtml(r.q, i) + ' Your turn is skipped.', 'no');
    if (r.c.in_check()){ gmLater(() => finish(false, 'You missed while in check, so your king was taken.'), 1600); return; }
    r.skips[0]++; turnSkip(); r.moves.push({t: 'skipped (you missed)', skip: true, me: true, fen: r.c.fen()}); turnDraw();
    $('#chMsg').insertAdjacentHTML('beforeend', ' <button class="cz-next" data-cx="next">Their turn →</button>');
  }
  // skip a turn: the other side moves next (chess.js only needs the side to move changed)
  function turnSkip(){ const r = R0, f = r.c.fen().split(' '); f[1] = f[1] === 'w' ? 'b' : 'w'; f[3] = '-'; r.c.load(f.join(' ')); }
  function turnClick(sq){
    const r = R0; if (r.view != null){ viewAt(null); return; }      // tapping the board while looking back returns to the game
    if (r.phase !== 'move' || r.done) return;
    const p = r.c.get(sq);
    if (r.sel){
      const mv = r.c.moves({square: r.sel, verbose: true}).find(m => m.to === sq);
      if (mv){ turnMove({from: r.sel, to: sq, promotion: 'q'}, true); return; }
    }
    r.sel = p && p.color === 'w' ? sq : null; turnDraw();
  }
  function turnMove(m, mine){
    const r = R0, res = r.c.move(m); if (!res) return false;
    r.sel = null; r.last = res; r.view = null; r.moves.push({t: res.san, fen: r.c.fen(), from: res.from, to: res.to}); r.phase = 'wait'; turnDraw();
    if (r.c.in_checkmate()){ gmLater(() => finish(mine, mine ? 'Checkmate!' : 'Checkmate.'), 700); return true; }
    if (r.c.in_draw() || r.c.in_stalemate()){ gmLater(() => finish(null, r.c.in_stalemate() ? 'Stalemate: a draw.' : 'A draw.'), 700); return true; }
    if (mine) gmLater(turnTheirs, 500); else gmLater(turnMine, 500);
    return true;
  }
  function turnTheirs(){
    const r = R0, p = r.ps[1]; if (r.done) return;
    clockGo(1);
    // on a clock, they answer and think faster when they're short of time
    const left = r.tc ? clockLeft(1) : Infinity, hurry = ms => r.tc ? Math.min(ms, Math.max(300, left / 30)) : ms;
    pstat(1, 'Answering…', 'go'); pstat(0, 'Waiting'); $('#chQ').innerHTML = `<div class="cz-wait">${gmAv(p)}<b>${esc(p.name)}</b> is answering a question…</div>`; turnStats();
    gmLater(() => {
      if (Math.random() >= p.acc){
        pstat(1, 'Missed a question', 'no');
        if (r.c.in_check()){ finish(true, `${esc(p.name)} missed while in check, so you took their king!`); return; }
        r.skips[1]++; turnSkip(); r.moves.push({t: 'skipped (wrong answer)', skip: true, fen: r.c.fen()}); turnDraw();
        $('#chQ').innerHTML = `<div class="cz-wait">${gmAv(p)}<span><b>${esc(p.name)}</b> got it wrong, so their turn is skipped.</span></div>`;
        gmLater(turnMine, 1300); return;
      }
      pstat(1, 'Thinking…', 'go'); $('#chQ').innerHTML = `<div class="cz-wait">${gmAv(p)}<span><b>${esc(p.name)}</b> answered right and is thinking…</span></div>`;
      const sk = chSkill(p);
      sfMove(r.c.fen(), sk, Math.round(r.tc ? Math.min(300 + sk * 60, Math.max(80, left / 60)) : 300 + sk * 60), null, uci => {
        if (R0 !== r || r.done) return;
        const legal = r.c.moves({verbose: true});
        let m = uci && legal.find(x => x.from === uci.slice(0, 2) && x.to === uci.slice(2, 4));
        if (!m) m = legal.slice().sort((a, b) => (b.captured ? CC_VAL[b.captured] : 0) - (a.captured ? CC_VAL[a.captured] : 0) || Math.random() - .5)[0];
        if (m) turnMove({from: m.from, to: m.to, promotion: 'q'}, false);
      });
    }, hurry(gmBotDelay(p)));
  }

  /* =====================================================================
     Real time and 4 players (custom boards)
     ===================================================================== */
  function liveBoard(){
    const B = {n: 8, cells: Array(64).fill(null), dir: [[-1, 0], [1, 0]], out: [], promo: (s, r) => (s === 0 ? r === 0 : r === 7)};
    'rnbqkbnr'.split('').forEach((k, f) => { B.cells[f] = {k, s: 1}; B.cells[56 + f] = {k, s: 0}; B.cells[8 + f] = {k: 'p', s: 1}; B.cells[48 + f] = {k: 'p', s: 0}; });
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
    r.B = four ? fourBoard() : liveBoard(); r.sel = null; r.phase = 'q'; r.last = null; r.until = 0; r.missed = 0; r.order = [];
    sfNewGame();
    layout(four ? 'Chess · 4 players' : 'Chess · real time', four ? 'Real time · last king standing wins' : 'Answer right, then move right away. Each piece rests 8 seconds after it moves.');
    r.ps.forEach((p, s) => { if (!p.me) gmLater(() => botLive(p, s), gmBotDelay(p) + 900); });
    liveAsk(); gmEvery(liveTick, 250);
    log(four ? 'The game is on. Answer right to move.' : `You’re White against ${nm(r.ps[1])}. Answer right to move.`);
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
      if (!movable){ msg('Right, but every piece you could move is resting. Next question…', 'ok'); gmLater(liveAsk, 1200); return; }
      r.phase = 'move'; r.until = Date.now() + MOVE_WIN; log('You answered right · your move');
      msg(`Move now: pick any ${r.mode === 'four' ? 'red ' : ''}piece that isn’t resting. <b id="chWin">10s</b>`, 'ok'); liveDraw(); return;
    }
    r.missed++; log('You missed a question'); msg(gmFeedHtml(r.q, i), 'no');
    $('#chMsg').insertAdjacentHTML('beforeend', ' <button class="cz-next" data-cx="next">Next question →</button>');
  }
  function liveClick(i){
    const r = R0; if (r.phase !== 'move' || r.done) return;
    const P = r.B.cells[i];
    const mine = r.sel != null && r.B.cells[r.sel] && r.B.cells[r.sel].s === 0 && !resting(r.B.cells[r.sel]);
    if (mine && chMoves(r.B, r.sel).includes(i)){ liveMove(0, r.sel, i); r.phase = 'wait'; gmLater(liveAsk, 500); return; }
    r.sel = P && P.s === 0 && !resting(P) ? i : null; liveDraw();
  }
  function liveMove(s, from, to){
    const r = R0, B = r.B, P = B.cells[from], name = CC_NAME[P.k], took = chDo(B, from, to);
    P.rest = Date.now() + REST; r.last = {from, to}; if (s === 0 || r.sel === from || r.sel === to) r.sel = null;
    const where = r.mode === 'four' ? '' : ` to ${sqName(to)}`;
    log(`${nm(r.ps[s])} moved ${r.mode === 'four' ? '' : s === 0 ? 'your ' : 'their '}${name}${where}${took ? `, taking ${took.s === 0 ? 'your' : r.mode === 'four' ? esc(r.ps[took.s].name) + '’s' : 'their'} ${CC_NAME[took.k]}` : ''}`);
    if (took && took.k === 'k') knockOut(took.s, s);
    liveDraw();
  }
  function knockOut(side, by){
    const r = R0, B = r.B;
    if (r.mode !== 'four'){ finish(side !== 0, side === 0 ? `${esc(r.ps[by].name)} took your king.` : 'You took their king!'); return; }
    B.out.push(side); r.order.push(side);
    B.cells.forEach((P, k) => { if (P && P.s === side) B.cells[k] = null; });
    log(`${nm(r.ps[by])} took ${side === 0 ? 'your' : esc(r.ps[side].name) + '’s'} king · ${side === 0 ? 'you’re' : esc(r.ps[side].name) + ' is'} out`);
    if (side === 0){ gmLater(() => finish(false, `${esc(r.ps[by].name)} took your king.`), 900); return; }
    if (B.out.length === 3) gmLater(() => finish(true, 'Last king standing!'), 900);
  }
  function liveTick(){
    const r = R0; if (r.done) return;
    if (r.phase === 'move'){
      const left = Math.max(0, r.until - Date.now()), w = $('#chWin'); if (w) w.textContent = Math.ceil(left / 1000) + 's';
      if (!left){ r.phase = 'wait'; log('You ran out of time to move'); msg('Out of time: that move is lost. Next question…', 'no'); gmLater(liveAsk, 1100); }
    }
    if (Date.now() - r.t0 > LIMIT){ timeUp(); return; }
    liveDraw(true);
  }
  // after 15 minutes: most pieces (by value) wins
  function timeUp(){
    const r = R0, val = s => r.B.cells.reduce((n, P) => n + (P && P.s === s && P.k !== 'k' ? CC_VAL[P.k] : 0), 0);
    const alive = r.ps.map((_, s) => s).filter(s => !r.B.out.includes(s)), best = alive.sort((a, b) => val(b) - val(a))[0];
    finish(best === 0, `Time’s up. ${best === 0 ? 'You' : esc(r.ps[best].name)} had the most pieces left.`);
  }
  function liveDraw(tickOnly){
    const r = R0, B = r.B, n = B.n, now = Date.now(), cols = n === 8 ? CC_COL2 : CC_COL4;
    const can = r.phase === 'move' && r.sel != null ? chMoves(B, r.sel) : [];
    const cells = B.cells.map((P, i) => {
      if (P === undefined) return {off: true};
      const ri = Math.floor(i / n), f = i % n, light = (ri + f) % 2 === 0;
      const cool = P && resting(P) ? [Math.ceil((P.rest - now) / 1000), (P.rest - now) / REST] : null;
      return {name: n === 8 ? sqName(i) : '', light, piece: P ? chPiece(P.k, cols[P.s][0], cols[P.s][1]) : '', dim: !!cool, cool,
        hl: r.last && (r.last.from === i || r.last.to === i), sel: r.sel === i, dot: can.includes(i), cap: can.includes(i) && !!P, click: r.phase === 'move', lab: n === 8 ? ranksLab(ri, f, light, 8) : ''};
    });
    drawBoard(cells);
    if (n === 8) capDraw(B.cells.filter(Boolean).map(P => [P.k, P.s]));
    const cl = $('#chCool');
    if (cl){
      const list = []; B.cells.forEach((P, i) => { if (P && resting(P)) list.push([P, i]); });
      cl.innerHTML = list.length ? list.sort((a, b) => a[0].rest - b[0].rest).map(([P, i]) => `<span class="cz-cl" style="--c:${r.mode === 'four' ? CC_COL4[P.s][0] : P.s ? '#4b4b4b' : '#fff'}">${P.s === 0 ? 'Your' : r.mode === 'four' ? esc(r.ps[P.s].name) + '’s' : 'Their'} ${CC_NAME[P.k]}${n === 8 ? ' ' + sqName(i) : ''} · ${Math.ceil((P.rest - now) / 1000)}s</span>`).join('') : '<span class="cz-empty">Nothing is resting.</span>';
    }
    const pl = $('#chPlayers');
    if (pl) pl.innerHTML = r.ps.map((p, s) => { const out = B.out.includes(s), cnt = B.cells.filter(P => P && P.s === s).length;
      return `<div class="cz-pl${out ? ' out' : ''}"><i class="cz-dot" style="background:${CC_COL4[s][0]}"></i>${p.me ? myAvatar('gm-av') : `<button data-bot="${p.w}" class="gm-avb">${gmAv(p)}</button>`}<div><b>${p.me ? 'You' : esc(p.name)}</b><small>${['Red', 'Blue', 'Yellow', 'Green'][s]} · ${out ? 'knocked out' : `${cnt} piece${cnt === 1 ? '' : 's'}`}</small></div><span class="cz-plate-s ${p.st === 'Your move' || p.st === 'Moving' ? 'go' : p.st === 'Missed a question' ? 'no' : ''}">${out ? '' : p.me ? (r.phase === 'move' ? 'Your move' : 'Answering') : p.st || 'Answering…'}</span></div>`; }).join('');
    if (r.mode === 'live'){ pstat(0, r.phase === 'move' ? 'Your move' : 'Answering', 'go'); pstat(1, r.ps[1].st || 'Answering…', r.ps[1].st === 'Missed a question' ? 'no' : ''); }
    if (!tickOnly || !r.statT || now - r.statT > 1000){ r.statT = now;
      stats([[r.phase === 'move' ? 'Move!' : 'Answer', r.phase === 'move' ? 'your turn' : 'to move', r.phase === 'move'], [`${r.log.filter(l => l.ok).length}/${r.log.length}`, 'right'], [gmClock((now - r.t0) / 1000), 'played']]); }
  }
  // a player's moves in real time: answer (by their accuracy), then move a piece that isn't resting
  function botLive(p, s){
    const r = R0; if (r.done || r.B.out.includes(s)) return;
    const again = () => gmLater(() => botLive(p, s), gmBotDelay(p));
    if (Math.random() >= p.acc){ p.st = 'Missed a question'; log(`${nm(p)} missed a question`); again(); return; }
    p.st = 'Moving';
    const B = r.B, opts = [];
    B.cells.forEach((P, i) => { if (P && P.s === s && !resting(P)) chMoves(B, i).forEach(t => opts.push([i, t])); });
    if (!opts.length){ p.st = 'Waiting'; again(); return; }
    // a king they can take, they take
    const kill = opts.find(([, t]) => B.cells[t] && B.cells[t].k === 'k');
    const done = mv => { if (r.done || R0 !== r) return; if (mv && B.cells[mv[0]] && B.cells[mv[0]].s === s && !resting(B.cells[mv[0]])){ liveMove(s, mv[0], mv[1]); } p.st = 'Answering…'; again(); };
    if (kill){ done(kill); return; }
    if (r.mode === 'live'){
      const uci = ([a, b]) => sqName(a) + sqName(b), list = opts.map(uci), sk = chSkill(p);
      sfMove(liveFen(B, s), sk, 200 + sk * 30, list, best => done(best && opts.find(o => uci(o) === best.slice(0, 4)) || greedy(B, s, opts, p)));
    } else done(greedy(B, s, opts, p));
  }
  // the simple player: take the most valuable piece it safely can, avoid leaving a piece hanging, head for the middle
  function greedy(B, s, opts, p){
    const care = p ? p.acc : .7, n = B.n, mid = (n - 1) / 2;
    let best = null, bs = -1e9;
    opts.forEach(([a, b]) => {
      const P = B.cells[a], T = B.cells[b]; let sc = (T ? CC_VAL[T.k] * 10 : 0) + Math.random() * 3;
      if (Math.random() < care){
        const keep = B.cells[b]; B.cells[b] = P; B.cells[a] = null;
        if (chAttacked(B, b, s)) sc -= CC_VAL[P.k] * 7;
        B.cells[a] = P; B.cells[b] = keep;
      }
      const rr = Math.floor(b / n), cc = b % n; sc -= (Math.abs(rr - mid) + Math.abs(cc - mid)) * .25;
      if (P.k === 'k') sc -= 4;
      if (sc > bs){ bs = sc; best = [a, b]; }
    });
    return best;
  }
  function liveFen(B, s){
    const rows = [];
    for (let r = 0; r < 8; r++){ let row = '', e = 0; for (let f = 0; f < 8; f++){ const P = B.cells[r * 8 + f]; if (!P){ e++; continue; } if (e){ row += e; e = 0; } row += P.s === 0 ? P.k.toUpperCase() : P.k; } rows.push(row + (e || '')); }
    return `${rows.join('/')} ${s === 0 ? 'w' : 'b'} - - 0 1`;
  }

  /* ---- the end: a score sheet ---- */
  function finish(won, why){
    const r = R0; if (r.done) return; r.done = true;
    const mode = r.mode, four = mode === 'four';
    const out = (r.order || []).indexOf(0), place = !four ? (won ? 1 : 2) : won ? 1 : out >= 0 ? 4 - out : 2;   // in 4 players: knocked out first = 4th
    gmRec('chess', x => { if (won) x.wins = (x.wins || 0) + 1; const m = (x.modes || (x.modes = {}))[mode] || (x.modes[mode] = {p: 0, w: 0}); m.p++; if (won) m.w++; });
    ST.querySelectorAll('[data-pstat]').forEach(e => e.textContent = ''); stats([]);
    const rec = GM.rec.chess, secs = Math.round((Date.now() - r.t0) / 1000), right = r.log.filter(l => l.ok).length;
    $('#chQ').innerHTML = `<div class="cz-res"><div class="cz-trophy ${won ? 'win' : won === null ? 'draw' : 'lose'}">${chPiece('k', won === false ? '#4b4b4b' : '#ffffff', '#141414')}</div>
      <h2>${won ? 'You win!' : won === null ? 'Draw' : four ? `You came ${gmOrd(place)}` : 'You lost'}</h2><p class="cz-why">${why}</p>
      <p>${right} right out of ${r.log.length} · ${gmClock(secs)}${mode === 'turn' ? ((n => ` · ${n} move${n === 1 ? '' : 's'}`)(Math.ceil(r.moves.filter(m => !m.skip).length / 2))) : ''}</p>
      <p class="cz-rec">Chess record: ${rec.wins || 0} won of ${rec.plays}</p>
      ${gmMissedHtml(r.log, 'cz-paper')}
      <div class="cz-btns"><button class="cz-leave" data-gx="done">Back to games</button><button class="cz-leave" data-gx="copy">Copy results</button><button class="cz-go" data-gx="again">Play again</button></div></div>`;
    $('#chQ').scrollIntoView({block: 'nearest', behavior: 'smooth'});
  }

  /* ---- clicks ---- */
  document.addEventListener('click', e => {
    if (!GMR || GMR.id !== 'chess' || !e.target.closest('#gmStage')) return;
    const r = R0;
    const md = e.target.closest('[data-cmode]'); if (md){ r.mode = GM.opt.chessMode = md.dataset.cmode; gmSave(); setup(); return; }
    const mv = e.target.closest('[data-cmv]'); if (mv && r.mode === 'turn'){ const k = +mv.dataset.cmv; viewAt(k === r.moves.length - 1 ? null : k); return; }
    const nv = e.target.closest('[data-cnav]'); if (nv && r.mode === 'turn' && r.moves){ const a = nv.dataset.cnav, cur = r.view == null ? r.moves.length - 1 : r.view;
      viewAt(a === 'first' ? -1 : a === 'prev' ? Math.max(-1, cur - 1) : a === 'next' ? (cur + 1 >= r.moves.length - 1 ? null : cur + 1) : null); return; }
    const tc = e.target.closest('[data-ctc]'); if (tc){ GM.opt.chessTC = tc.dataset.ctc; gmSave(); setup(); return; }
    const cx = e.target.closest('[data-cx]');
    if (cx){
      const a = cx.dataset.cx;
      if (a === 'change'){ gmEnd(true); renderGuides(); gmOpenPick('chess'); }
      else if (a === 'go'){ const g = guideById(r.gid); if (gmPool(g, gmSel(g)).length < 4){ toast('Pick at least 4 questions or terms to play.'); return; } r.pool = gmPool(g, gmSel(g)); r.next = 0; begin(); }
      else if (a === 'next'){ if (r.mode === 'turn') turnTheirs(); else liveAsk(); }
      return;
    }
    const an = e.target.closest('[data-gans]'); if (an){ if (r.mode === 'turn') turnAnswer(+an.dataset.gans); else liveAnswer(+an.dataset.gans); return; }
    const sq = e.target.closest('[data-csq]'); if (sq){ const i = +sq.dataset.csq; if (r.mode === 'turn') turnClick('abcdefgh'[i % 8] + (8 - Math.floor(i / 8))); else liveClick(i); }
  });
  function begin(){
    const r = R0, g = guideById(r.gid);
    r.srcTitle = gmSources(g).filter(s => gmSel(g).includes(s.key)).map(s => s.title).join(' · ');
    r.t0 = Date.now(); r.live = [];
    const bots = gmBots(r.mode === 'four' ? 3 : 1);
    r.ps = [{me: true, name: 'You'}, ...bots];
    if (r.mode === 'turn') turnStart(); else liveStart();
  }
  return {start};
})();
GM_PLAYS.chess = () => gmChess;
GM_LEN.chess = [];
// ← and → step through the moves of a turn-by-turn game
document.addEventListener('keydown', e => {
  if (!GMR || GMR.id !== 'chess' || GMR.mode !== 'turn' || !GMR.moves || (e.target.closest && e.target.closest('input, textarea, .calc'))) return;
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  const b = document.querySelector(`#gmStage [data-cnav="${e.key === 'ArrowLeft' ? 'prev' : 'next'}"]`); if (b){ e.preventDefault(); b.click(); }
});
