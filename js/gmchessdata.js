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

/* ---- famous games for the home screen's board: White, Black, where and when, the moves ---- */
const CHS_FAMOUS = [
  ['Paul Morphy', 'Duke Karl and Count Isouard', 'Paris 1858', 'e4 e5 Nf3 d6 d4 Bg4 dxe5 Bxf3 Qxf3 dxe5 Bc4 Nf6 Qb3 Qe7 Nc3 c6 Bg5 b5 Nxb5 cxb5 Bxb5+ Nbd7 O-O-O Rd8 Rxd7 Rxd7 Rd1 Qe6 Bxd7+ Nxd7 Qb8+ Nxb8 Rd8#'],
  ['Adolf Anderssen', 'Lionel Kieseritzky', 'London 1851', 'e4 e5 f4 exf4 Bc4 Qh4+ Kf1 b5 Bxb5 Nf6 Nf3 Qh6 d3 Nh5 Nh4 Qg5 Nf5 c6 g4 Nf6 Rg1 cxb5 h4 Qg6 h5 Qg5 Qf3 Ng8 Bxf4 Qf6 Nc3 Bc5 Nd5 Qxb2 Bd6 Bxg1 e5 Qxa1+ Ke2 Na6 Nxg7+ Kd8 Qf6+ Nxf6 Be7#'],
  ['Adolf Anderssen', 'Jean Dufresne', 'Berlin 1852', 'e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bxb4 c3 Ba5 d4 exd4 O-O d3 Qb3 Qf6 e5 Qg6 Re1 Nge7 Ba3 b5 Qxb5 Rb8 Qa4 Bb6 Nbd2 Bb7 Ne4 Qf5 Bxd3 Qh5 Nf6+ gxf6 exf6 Rg8 Rad1 Qxf3 Rxe7+ Nxe7 Qxd7+ Kxd7 Bf5+ Ke8 Bd7+ Kf8 Bxe7#'],
  ['Georg Rotlewi', 'Akiba Rubinstein', 'Lodz 1907', 'd4 d5 Nf3 e6 e3 c5 c4 Nc6 Nc3 Nf6 dxc5 Bxc5 a3 a6 b4 Bd6 Bb2 O-O Qd2 Qe7 Bd3 dxc4 Bxc4 b5 Bd3 Rd8 Qe2 Bb7 O-O Ne5 Nxe5 Bxe5 f4 Bc7 e4 Rac8 e5 Bb6+ Kh1 Ng4 Be4 Qh4 g3 Rxc3 gxh4 Rd2 Qxd2 Bxe4+ Qg2 Rh3'],
  ['Richard Réti', 'Savielly Tartakower', 'Vienna 1910', 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nf6 Qd3 e5 dxe5 Qa5+ Bd2 Qxe5 O-O-O Nxe4 Qd8+ Kxd8 Bg5+ Kc7 Bd8#'],
  ['Stepan Levitsky', 'Frank Marshall', 'Breslau 1912', 'd4 e6 e4 d5 Nc3 c5 Nf3 Nc6 exd5 exd5 Be2 Nf6 O-O Be7 Bg5 O-O dxc5 Be6 Nd4 Bxc5 Nxe6 fxe6 Bg4 Qd6 Bh3 Rae8 Qd2 Bb4 Bxf6 Rxf6 Rad1 Qc5 Qe2 Bxc3 bxc3 Qxc3 Rxd5 Nd4 Qh5 Ref8 Re5 Rh6 Qg5 Rxh3 Rc5 Qg3'],
  ['Edward Lasker', 'George Thomas', 'London 1912', 'd4 e6 Nf3 f5 Nc3 Nf6 Bg5 Be7 Bxf6 Bxf6 e4 fxe4 Nxe4 b6 Ne5 O-O Bd3 Bb7 Qh5 Qe7 Qxh7+ Kxh7 Nxf6+ Kh6 Neg4+ Kg5 h4+ Kf4 g3+ Kf3 Be2+ Kg2 Rh2+ Kg1 Kd2#'],
  ['Donald Byrne', 'Bobby Fischer', 'New York 1956', 'Nf3 Nf6 c4 g6 Nc3 Bg7 d4 O-O Bf4 d5 Qb3 dxc4 Qxc4 c6 e4 Nbd7 Rd1 Nb6 Qc5 Bg4 Bg5 Na4 Qa3 Nxc3 bxc3 Nxe4 Bxe7 Qb6 Bc4 Nxc3 Bc5 Rfe8+ Kf1 Be6 Bxb6 Bxc4+ Kg1 Ne2+ Kf1 Nxd4+ Kg1 Ne2+ Kf1 Nc3+ Kg1 axb6 Qb4 Ra4 Qxb6 Nxd1 h3 Rxa2 Kh2 Nxf2 Re1 Rxe1 Qd8+ Bf8 Nxe1 Bd5 Nf3 Ne4 Qb8 b5 h4 h5 Ne5 Kg7 Kg1 Bc5+ Kf1 Ng3+ Ke1 Bb4+ Kd1 Bb3+ Kc1 Ne2+ Kb1 Nc3+ Kc1 Rc2#'],
  ['Garry Kasparov', 'Veselin Topalov', 'Wijk aan Zee 1999', 'e4 d6 d4 Nf6 Nc3 g6 Be3 Bg7 Qd2 c6 f3 b5 Nge2 Nbd7 Bh6 Bxh6 Qxh6 Bb7 a3 e5 O-O-O Qe7 Kb1 a6 Nc1 O-O-O Nb3 exd4 Rxd4 c5 Rd1 Nb6 g3 Kb8 Na5 Ba8 Bh3 d5 Qf4+ Ka7 Rhe1 d4 Nd5 Nbxd5 exd5 Qd6 Rxd4 cxd4 Re7+ Kb6 Qxd4+ Kxa5 b4+ Ka4 Qc3 Qxd5 Ra7 Bb7 Rxb7 Qc4 Qxf6 Kxa3 Qxa6+ Kxb4 c3+ Kxc3 Qa1+ Kd2 Qb2+ Kd1 Bf1 Rd2 Rd7 Rxd7 Bxc4 bxc4 Qxh8 Rd3 Qa8 c3 Qa4+ Ke1 f4 f5 Kc1 Rd2 Qa7'],
];

/* ---- the sounds of a match (there's no music in chess): felt-bottomed wooden pieces, a mechanical clock ----
   Right and wrong answers, and the win or loss at the end, use the sounds every game shares (js/gmsfx.js). */
const chSnd = k => { try {
  if (chSnd.th && chSnd.th(k)) return;   // a themed mode's own sound
  // a piece set down: a soft knock from the felt, then the board's own low ring; v loudness, f its pitch
  const knock = (at, v, f) => { f *= .96 + Math.random() * .08; gsNoise(at, .035, .6 * v, f * 6, 1.1); gsNoise(at, .07, .5 * v, f * 2, 2.2); gsTone(f, 'sine', at, .11, .5 * v, f * .72); gsTone(f * 2.7, 'sine', at, .045, .14 * v, f * 2.4); };
  const tick = (at, v) => { gsNoise(at, .02, .4 * v, 3400, 5); gsTone(2100, 'sine', at, .025, .07 * v); };
  if (k === 'start'){ knock(0, .7, 200); knock(.13, .7, 235); tick(.42, 1.2); }                 // the last pieces go down and the clock is pressed
  else if (k === 'lift') gsNoise(0, .05, .1, 1500, .8, 'bandpass', 2600);
  else if (k === 'move') knock(0, 1, 215);
  else if (k === 'take'){ gsNoise(0, .03, .5, 2900, 2); gsTone(940, 'sine', 0, .05, .16, 700); knock(.045, 1.1, 185); }   // one piece knocks the other off
  else if (k === 'castle'){ knock(0, .95, 215); knock(.13, 1, 195); }
  else if (k === 'check'){ knock(0, 1.1, 215); gsTone(622, 'triangle', .05, .16, .2); gsTone(932, 'triangle', .05, .2, .12); }
  else if (k === 'promo'){ knock(0, .9, 235); [659, 880, 1319].forEach((f, i) => gsTone(f, 'sine', .07 + i * .07, .28, .15)); }
  else if (k === 'king'){ knock(.04, 1.2, 150); gsTone(110, 'sine', .04, .5, .45, 62); [0, .16, .27, .35].forEach((d, i) => knock(.2 + d, .5 - i * .11, 260 + i * 25)); }   // a king falls and rattles to rest
  else if (k === 'topple') [0, .17, .29, .37, .42].forEach((d, i) => knock(d, .8 - i * .15, 200 + i * 28));
  else if (k === 'skip'){ tick(0, 1); gsTone(294, 'sine', .02, .16, .12, 220); }
  else if (k === 'no') gsTone(150, 'triangle', 0, .09, .22, 118);
  else if (k === 'alarm'){ gsTone(494, 'triangle', 0, .12, .24); gsTone(370, 'triangle', .12, .22, .24); }   // your king is attacked (no check in real time)
  else if (k === 'offer'){ gsTone(523, 'sine', 0, .16, .15); gsTone(659, 'sine', .11, .22, .13); }
  else if (k === 'low'){ gsTone(880, 'triangle', 0, .11, .2); gsTone(880, 'triangle', .17, .16, .2); }
  else if (k === 'tick') tick(0, 1.2);
} catch(e){} };
