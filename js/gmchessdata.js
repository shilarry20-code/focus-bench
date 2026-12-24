/* ---------- Chess: the piece styles, the board colors and the openings ---------- */
/* Piece styles. A style is a folder of pictures in assets/chess/<id> with one file per army and piece (wk.webp,
   bq.webp…; armies: w b, and r u y g = red, blue, yellow, green for 4 players). To add one: make the white set on a
   magenta sheet, run tools/chess-pieces.py on it, and add a line to CHS_SETS. The first one is the default. */
const CHS_SETS = [
  {id: 'simple', n: 'Simple'},
  {id: 'tournament', n: 'Tournament'},
  {id: 'castle', n: 'Castle'},
];
const CHS_BOARDS = [   // id, name, light square, dark square
  ['forest', 'Forest', '#ebecd6', '#6f9460'], ['walnut', 'Walnut', '#ecd9b6', '#b0835c'], ['harbor', 'Harbor', '#e3eaf0', '#6d8fae'],
  ['slate', 'Slate', '#d9dbdf', '#7c828d'], ['plum', 'Plum', '#eee3ee', '#94749b'], ['clay', 'Clay', '#f3e0d3', '#bd7358']];
const CHS_NAME = {p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king'};
const CHS_VAL = {p: 1, n: 3, b: 3, r: 5, q: 9, k: 100};
const CHS_DOT = {w: '#fdfbf6', b: '#55514d', r: '#e2574a', u: '#4a86e8', y: '#f0c23a', g: '#47b069'};
const chSet = () => CHS_SETS.find(s => s.id === GM.opt.chessPieces) || CHS_SETS[0];
const chBoardNow = () => (CHS_BOARDS.find(b => b[0] === GM.opt.chessBoard) || CHS_BOARDS[0])[0];

const chSrc = (a, k, set) => `assets/chess/${(set || chSet()).id}/${a}${k}.webp`;
const chPiece = (a, k, set) => `<img class="chs-pc" src="${chSrc(a, k, set)}" alt="" draggable="false">`;

// openings by their moves; the longest one that matches the game so far is the one shown
const CHS_OPEN = `e4=King's Pawn|d4=Queen's Pawn|c4=English Opening|Nf3=Réti Opening|f4=Bird's Opening|b3=Larsen's Opening|g3=King's Fianchetto|b4=Polish Opening|Nc3=Van Geet Opening
e4 e5=King's Pawn Game|e4 e5 Nf3=King's Knight Opening|e4 e5 Nf3 Nc6=King's Knight Opening|e4 e5 Nf3 Nc6 Bb5=Ruy Lopez|e4 e5 Nf3 Nc6 Bb5 a6=Ruy Lopez: Morphy Defense|e4 e5 Nf3 Nc6 Bb5 a6 Bxc6=Ruy Lopez: Exchange Variation|e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7=Ruy Lopez: Closed|e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Nxe4=Ruy Lopez: Open|e4 e5 Nf3 Nc6 Bb5 Nf6=Ruy Lopez: Berlin Defense|e4 e5 Nf3 Nc6 Bb5 f5=Ruy Lopez: Schliemann Defense
e4 e5 Nf3 Nc6 Bc4=Italian Game|e4 e5 Nf3 Nc6 Bc4 Bc5=Italian Game: Giuoco Piano|e4 e5 Nf3 Nc6 Bc4 Bc5 b4=Italian Game: Evans Gambit|e4 e5 Nf3 Nc6 Bc4 Nf6=Italian Game: Two Knights Defense|e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5=Two Knights Defense: Knight Attack|e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Nxd5 Nxf7=Two Knights Defense: Fried Liver Attack|e4 e5 Nf3 Nc6 Bc4 Be7=Italian Game: Hungarian Defense
e4 e5 Nf3 Nc6 d4=Scotch Game|e4 e5 Nf3 Nc6 d4 exd4 Bc4=Scotch Gambit|e4 e5 Nf3 Nc6 c3=Ponziani Opening|e4 e5 Nf3 Nc6 Nc3=Three Knights Opening|e4 e5 Nf3 Nc6 Nc3 Nf6=Four Knights Game|e4 e5 Nf3 Nf6=Petrov's Defense|e4 e5 Nf3 d6=Philidor Defense|e4 e5 Nf3 f5=Latvian Gambit|e4 e5 Nf3 f6=Damiano Defense
e4 e5 f4=King's Gambit|e4 e5 f4 exf4=King's Gambit Accepted|e4 e5 f4 Bc5=King's Gambit Declined|e4 e5 f4 d5=King's Gambit: Falkbeer Countergambit|e4 e5 Nc3=Vienna Game|e4 e5 Nc3 Nf6 f4=Vienna Gambit|e4 e5 Bc4=Bishop's Opening|e4 e5 d4=Center Game|e4 e5 d4 exd4 c3=Danish Gambit|e4 e5 Qh5=Wayward Queen Attack|e4 e5 Qf3=Napoleon Attack
e4 c5=Sicilian Defense|e4 c5 Nf3 d6=Sicilian Defense|e4 c5 Nf3 Nc6=Sicilian Defense: Old Sicilian|e4 c5 Nf3 e6=Sicilian Defense: French Variation|e4 c5 c3=Sicilian Defense: Alapin Variation|e4 c5 Nc3=Sicilian Defense: Closed|e4 c5 d4 cxd4 c3=Sicilian Defense: Smith-Morra Gambit|e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6=Sicilian Defense: Najdorf|e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6=Sicilian Defense: Dragon|e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 Nc6=Sicilian Defense: Classical|e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 e6=Sicilian Defense: Scheveningen|e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 g6=Sicilian Defense: Accelerated Dragon|e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 e5=Sicilian Defense: Sveshnikov|e4 c5 Nf3 e6 d4 cxd4 Nxd4 Nc6=Sicilian Defense: Taimanov|e4 c5 Nf3 e6 d4 cxd4 Nxd4 a6=Sicilian Defense: Kan
e4 e6=French Defense|e4 e6 d4 d5 e5=French Defense: Advance Variation|e4 e6 d4 d5 exd5=French Defense: Exchange Variation|e4 e6 d4 d5 Nd2=French Defense: Tarrasch Variation|e4 e6 d4 d5 Nc3 Bb4=French Defense: Winawer Variation|e4 e6 d4 d5 Nc3 Nf6=French Defense: Classical
e4 c6=Caro-Kann Defense|e4 c6 d4 d5 e5=Caro-Kann Defense: Advance Variation|e4 c6 d4 d5 exd5=Caro-Kann Defense: Exchange Variation|e4 c6 d4 d5 exd5 cxd5 c4=Caro-Kann Defense: Panov Attack|e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5=Caro-Kann Defense: Classical
e4 d5=Scandinavian Defense|e4 d5 exd5 Qxd5=Scandinavian Defense: Mieses-Kotrč|e4 d5 exd5 Nf6=Scandinavian Defense: Modern|e4 Nf6=Alekhine's Defense|e4 d6=Pirc Defense|e4 g6=Modern Defense|e4 b6=Owen's Defense|e4 Nc6=Nimzowitsch Defense
d4 d5=Queen's Pawn Game|d4 d5 c4=Queen's Gambit|d4 d5 c4 dxc4=Queen's Gambit Accepted|d4 d5 c4 e6=Queen's Gambit Declined|d4 d5 c4 e6 Nc3 Nf6 cxd5=Queen's Gambit Declined: Exchange Variation|d4 d5 c4 e6 Nc3 c5=Tarrasch Defense|d4 d5 c4 c6=Slav Defense|d4 d5 c4 c6 Nf3 Nf6 Nc3 e6=Semi-Slav Defense|d4 d5 c4 e5=Albin Countergambit|d4 d5 c4 Nc6=Chigorin Defense|d4 d5 Bf4=London System|d4 d5 Nf3 Nf6 Bf4=London System|d4 Nf6 Bf4=London System|d4 Nf6 Nf3 e6 Bf4=London System|d4 d5 Nf3 Nf6 e3=Colle System|d4 d5 Nc3 Nf6 Bg5=Richter-Veresov Attack|d4 d5 Nc3 Nf6 Bf4=Jobava London System|d4 d5 e4=Blackmar-Diemer Gambit
d4 Nf6=Indian Game|d4 Nf6 c4=Indian Game|d4 Nf6 Bg5=Trompowsky Attack|d4 Nf6 c4 g6=King's Indian Defense|d4 Nf6 c4 g6 Nc3 Bg7 e4 d6=King's Indian Defense|d4 Nf6 c4 g6 Nc3 d5=Grünfeld Defense|d4 Nf6 c4 e6=Indian Game|d4 Nf6 c4 e6 Nc3 Bb4=Nimzo-Indian Defense|d4 Nf6 c4 e6 Nf3 b6=Queen's Indian Defense|d4 Nf6 c4 e6 Nf3 Bb4+=Bogo-Indian Defense|d4 Nf6 c4 e6 g3=Catalan Opening|d4 Nf6 c4 c5=Benoni Defense|d4 Nf6 c4 c5 d5 b5=Benko Gambit|d4 Nf6 c4 e5=Budapest Gambit|d4 f5=Dutch Defense|d4 e5=Englund Gambit|d4 c5=Old Benoni Defense
c4 e5=English Opening: Reversed Sicilian|c4 c5=English Opening: Symmetrical|c4 Nf6=English Opening: Anglo-Indian|Nf3 d5=Réti Opening|Nf3 d5 c4=Réti Gambit|Nf3 d5 g3=King's Indian Attack|f4 d5=Bird's Opening: Dutch Variation|f4 e5=Bird's Opening: From's Gambit`
  .split(/[|\n]/).map(x => { const i = x.indexOf('='); return [x.slice(0, i).replace(/\+/g, ''), x.slice(i + 1)]; });
const CHS_OPENM = new Map(CHS_OPEN);
// the opening's name for these moves (as written, "Nf3"), or '' (chOpening.len: how many moves of it matched)
function chOpening(sans){ const s = sans.slice(0, 14).map(x => x.replace(/[+#]/g, '')); for (let n = s.length; n; n--){ const o = CHS_OPENM.get(s.slice(0, n).join(' ')); if (o){ chOpening.len = n; return o; } } return ''; }

/* ---- sounds: wood on wood ---- */
const chSnd = k => { try {
  const knock = (at, v, f) => { gsNoise(at, .05, .55 * v, f * 5, 1.4); gsTone(f, 'sine', at, .09, .5 * v, f * .6); };
  if (k === 'move') knock(0, 1, 230);
  else if (k === 'take'){ knock(0, 1, 330); knock(.05, .9, 190); }
  else if (k === 'castle'){ knock(0, .9, 230); knock(.12, 1, 210); }
  else if (k === 'check'){ knock(0, 1, 250); gsTone(740, 'triangle', .04, .22, .2); }
  else if (k === 'promo'){ knock(0, .8, 250); [659, 880, 1175].forEach((f, i) => gsTone(f, 'triangle', .06 + i * .07, .2, .2)); }
  else if (k === 'low') gsTone(1180, 'square', 0, .05, .07);
} catch(e){} };
