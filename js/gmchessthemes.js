/* ---------- Chess: the themed modes ----------
   A theme is chess played turn by turn with its own two armies, board and one extra rule; checkmate always wins. Everything about a
   theme is in its entry of CHS_THEMES: names, how the pieces move, the extra rule, the art folder and the engine's rules. ChsGame
   plays by an entry and has the same functions as chess.js, so the match and review code can use either (chGame picks). The
   opponents and the review use the modified Fairy-Stockfish (assets/stockfish/stockfish-live.js), which reads each theme's rules.
   Art is made with tools/chess-theme.py. The screens are in js/gmchess.js, the look at the end of css/chess.css. */

// every square a jump of a by b can land on
const chtJump = (a, b) => [...new Set([[a, b], [b, a]].flatMap(([x, y]) => [[x, y], [-x, y], [x, -y], [-x, -y]]).map(String))].map(s => s.split(',').map(Number));
const CHT_ORTH = chtJump(1, 0), CHT_DIAG = chtJump(1, 1);
// how each kind of piece moves: jumps (and single steps), and lines it slides along. Pawns are written out in ChsGame
const CHT_MOVES = {
  k: {jump: [...CHT_ORTH, ...CHT_DIAG]}, n: {jump: chtJump(2, 1)}, r: {slide: CHT_ORTH}, b: {slide: CHT_DIAG},
  m: {jump: [...CHT_ORTH, ...chtJump(2, 0), ...chtJump(2, 2)]},      // champion
  z: {jump: [...CHT_DIAG, ...chtJump(3, 1)]},                        // wizard
  c: {jump: chtJump(2, 1), slide: CHT_ORTH},                         // chancellor: rook and knight
  s: {jump: [...chtJump(2, 1), ...chtJump(2, 0), ...chtJump(2, 2)]}, // squirrel: every square exactly two away
  g: {jump: [...CHT_ORTH, ...CHT_DIAG]},                             // guard: a king that can be taken
  a: {jump: chtJump(2, 1), slide: CHT_DIAG},                         // archbishop: bishop and knight
  q: {slide: [...CHT_ORTH, ...CHT_DIAG]}, i: {slide: chtJump(2, 1)}, // nightrider: a knight that can keep going
  u: {slide: [...CHT_DIAG, ...chtJump(2, 1)]}, y: {jump: chtJump(3, 2)},   // unicorn: bishop and nightrider; zebra
  v: {jump: [...CHT_ORTH, ...CHT_DIAG, ...chtJump(2, 0), ...chtJump(2, 2)]},                 // floater: one or two squares, over anything
  t: {shoot: CHT_ORTH},                                              // cannon: moves like a rook, takes over exactly one piece
  o: {jump: chtJump(3, 1)},                                          // camel
  h: {hop: [...CHT_ORTH, ...CHT_DIAG]}};                             // grasshopper: over the first piece in its way, landing right behind it
Object.assign(CHS_NAME, {m: 'champion', z: 'wizard', c: 'chancellor', s: 'squirrel', g: 'guard', a: 'archbishop', i: 'nightrider', h: 'grasshopper', t: 'cannon', o: 'camel', u: 'unicorn', y: 'zebra', v: 'floater'}); Object.assign(CHS_VAL, {m: 4, z: 4, c: 8, s: 6, g: 4, a: 8, i: 5, h: 3, t: 4, o: 3, u: 9, y: 3, v: 6});

const CHS_THEMES = {
  fantasy: {
    id: 'fantasy', n: 'Fantasy', sides: {w: 'Kingdom', b: 'Monsters'}, set: {id: 'fantasy'}, first: 'The Kingdom moves',
    // the king's knight and wizard trade places: then no wizard starts on a square color it can check the enemy king on (with them the
    // usual way round it's checkmate in two moves, too easy when a missed question costs a turn)
    back: 'mnzcknzm', corner: 'm', up: 'czmn', count: {p: 8, n: 2, z: 2, m: 2, c: 1}, goal: ['d4', 'e4', 'd5', 'e5'],
    rule: ['The throne', 'Get your king onto one of the four middle squares and you win. Checkmate wins too.'], goalWhy: 'by taking the throne',
    names: {w: {k: 'king', c: 'griffin', m: 'tree guardian', z: 'wizard', n: 'unicorn', p: 'squire'}, b: {k: 'lich king', c: 'dragon', m: 'minotaur', z: 'witch', n: 'werewolf', p: 'goblin'}},
    how: [['k', 'One square in any direction.'], ['c', 'Any distance in a straight line, or a knight’s jump.'], ['m', 'One square straight, or a jump of exactly two in any direction.'], ['z', 'One square diagonally, or a jump of three squares and one to the side.'], ['n', 'Jumps two squares and one to the side.'], ['p', 'One square forward, or two from its starting square. Takes diagonally. On the last row it becomes one of your other pieces.']],
    ini: `[fantasy:chess]
rook = -
bishop = -
queen = -
customPiece1 = c:RN
customPiece2 = m:WAD
customPiece3 = z:FC
castlingRookPieces = m
promotionPieceTypes = cmzn
startFen = mnzcknzm/pppppppp/8/8/8/8/PPPPPPPP/MNZCKNZM w KQkq - 0 1
flagPiece = k
flagRegionWhite = d4 e4 d5 e5
flagRegionBlack = d4 e4 d5 e5`,
    // stone under the pieces, steel when one is taken, a horn for check. false: chess's own sound
    snd(k){
      const stone = (at, v, f) => { f *= .96 + Math.random() * .08; gsNoise(at, .03, .55 * v, f * 9, 1.4); gsNoise(at, .09, .4 * v, f * 3, 1.2); gsTone(f, 'sine', at, .1, .5 * v, f * .6); };
      const steel = (at, v) => { gsNoise(at, .05, .35 * v, 5200, 1.5); [1870, 2790, 4130].forEach((f, i) => gsTone(f * (.98 + Math.random() * .04), 'triangle', at, .32 - i * .08, (.13 - i * .035) * v, f * .985)); };
      const horn = (at, f, d, v) => { gsTone(f, 'sawtooth', at, d, .11 * v, f * 1.01); gsTone(f * 2, 'triangle', at, d, .09 * v); gsTone(f / 2, 'sine', at, d, .2 * v); };
      if (k === 'start'){ horn(0, 294, .22, .8); horn(.24, 392, .5, 1); }
      else if (k === 'move') stone(0, 1, 150);
      else if (k === 'take'){ steel(0, 1); stone(.09, 1.1, 125); }
      else if (k === 'castle'){ stone(0, .95, 150); stone(.14, 1.05, 132); }
      else if (k === 'check'){ stone(0, 1, 150); horn(.07, 349, .3, .9); }
      else if (k === 'promo'){ stone(0, .9, 160); [784, 988, 1175, 1568, 1976].forEach((f, i) => gsTone(f, 'sine', .06 + i * .055, .34, .12)); }
      else if (k === 'throne'){ stone(0, 1.2, 110); [[262, .05, .2], [330, .24, .2], [392, .43, .2], [523, .62, .75]].forEach(([f, t, d]) => horn(t, f, d, 1)); }
      else return false;
      return true;
    }},
  heroes: {
    id: 'heroes', n: 'Superheroes', sides: {w: 'Heroes', b: 'Villains'}, set: {id: 'heroes'}, first: 'The Heroes move',
    back: 'sbgakgbs', corner: 's', up: 'asgb', count: {p: 8, b: 2, g: 2, s: 2, a: 1}, pawn: 'diagonal', checks: 3,
    rule: ['Knockout', 'Put the other king in check three times and you win. Checkmate wins too.'], goalWhy: 'by knockout, with the third check',
    names: {w: {k: 'hero king', a: 'team leader', s: 'sky hero', g: 'rock golem', b: 'speedster', p: 'sidekick'}, b: {k: 'villain king', a: 'mastermind', s: 'moth', g: 'furnace', b: 'racer', p: 'henchman'}},
    how: [['k', 'One square in any direction.'], ['a', 'Any distance diagonally, or a knight’s jump.'], ['s', 'Flies to any square exactly two away, over anything in between.'], ['g', 'One square in any direction, like a king, but it can be taken.'], ['b', 'Any distance diagonally.'], ['p', 'One square diagonally forward, or two from its starting square. Takes straight ahead. On the last row it becomes one of your other pieces.']],
    ini: `[heroes:chess]
pawn = -
rook = -
queen = -
archbishop = a
customPiece1 = p:mfFcfWimfB2
customPiece2 = s:NAD
customPiece3 = g:WF
promotionPawnTypes = p
nMoveRuleTypes = p
enPassantRegion = -
castlingRookPieces = s
promotionPieceTypes = asgb
checkCounting = true
startFen = sbgakgbs/pppppppp/8/8/8/8/PPPPPPPP/SBGAKGBS w KQkq - 3+3 0 1`,
    // punches, brass hits and power-ups
    snd(k){
      const thud = (at, v, f) => { f *= .96 + Math.random() * .08; gsTone(f, 'sine', at, .13, .7 * v, f * .45); gsNoise(at, .04, .45 * v, 900, .8); };
      const punch = (at, v) => { gsNoise(at, .05, .7 * v, 1500, .7); gsNoise(at + .02, .13, .5 * v, 420, .8); gsTone(170, 'triangle', at, .16, .7 * v, 48); };
      const brass = (at, l, d, v) => l.forEach(f => { gsTone(f, 'sawtooth', at, d, .075 * v, f); gsTone(f * 1.005, 'square', at, d, .03 * v, f); });
      if (k === 'start'){ brass(0, [262, 330, 392], .13, 1); brass(.17, [262, 330, 392], .13, 1); brass(.34, [349, 440, 523], .5, 1.1); }
      else if (k === 'move') thud(0, .9, 190);
      else if (k === 'take') punch(0, 1.1);
      else if (k === 'castle'){ thud(0, .9, 190); gsNoise(.04, .14, .22, 1300, .8, 'bandpass', 3600); thud(.16, 1, 160); }
      else if (k === 'check'){ punch(0, .9); brass(.08, [311, 370, 440], .28, 1); }
      else if (k === 'promo'){ thud(0, .8, 210); gsTone(260, 'sawtooth', .05, .42, .1, 1240); gsTone(520, 'triangle', .05, .42, .12, 2080); [1568, 2093].forEach((f, i) => gsTone(f, 'sine', .46 + i * .08, .3, .12)); }
      else if (k === 'throne'){ punch(0, 1.3); punch(.16, 1); brass(.34, [262, 330, 392], .16, 1.1); brass(.54, [349, 440, 523, 698], .8, 1.2); }
      else return false;
      return true;
    }},
  cyber: {
    id: 'cyber', n: 'Cyberpunk', sides: {w: 'Rebels', b: 'Megacorp'}, set: {id: 'cyber'}, first: 'The Rebels move',
    back: 'rihqkhir', corner: 'r', up: 'qrih', count: {p: 8, h: 2, i: 2, r: 2, q: 1}, pawn: 'steward', hand: 'pihrq',
    rule: ['Hacked', 'Pieces you take join your side. Instead of moving, you can put one of them on any empty square.'],
    names: {w: {k: 'rebel leader', q: 'AI core', r: 'mech', i: 'biker', h: 'hacker', p: 'drone'}, b: {k: 'CEO', q: 'overseer', r: 'enforcer', i: 'robot hound', h: 'cyber ninja', p: 'security bot'}},
    how: [['k', 'One square in any direction.'], ['q', 'Any distance in any direction.'], ['r', 'Any distance in a straight line.'], ['i', 'A knight’s jump, and it can keep jumping the same way while the squares are empty.'], ['h', 'Hops over the first piece in its way, in any direction, and lands right behind it. It can’t move without something to hop over.'], ['p', 'One square straight in any direction, or two forward from its starting square. Takes diagonally in any direction. On the last row it becomes one of your other pieces.']],
    ini: `[cyber:crazyhouse]
pawn = -
knight = -
bishop = -
customPiece1 = p:mWcFimfR2
customPiece2 = i:NN
customPiece3 = h:gQ
dropLoop = true
promotionPawnTypes = p
nMoveRuleTypes = p
enPassantRegion = -
castlingRookPieces = r
promotionPieceTypes = qrih
startFen = rihqkhir/pppppppp/8/8/8/8/PPPPPPPP/RIHQKHIR[] w KQkq - 0 1`,
    // servos, relays and warning tones
    snd(k){
      const clunk = (at, v, f) => { f *= .97 + Math.random() * .06; gsTone(f, 'square', at, .05, .11 * v, f * .7); gsNoise(at, .05, .4 * v, 2300, 1.6); gsTone(f * .5, 'sine', at, .12, .5 * v, f * .33); };
      const servo = (at, a, b, d, v) => gsTone(a, 'sawtooth', at, d, .05 * v, b);
      const zap = (at, v) => { gsTone(1500, 'sawtooth', at, .16, .13 * v, 90); gsNoise(at, .12, .5 * v, 3800, .7, 'bandpass', 700); };
      if (k === 'start'){ servo(0, 90, 420, .5, 1.6); [523, 784, 1047].forEach((f, i) => gsTone(f, 'square', .42 + i * .1, .09, .07)); }
      else if (k === 'move'){ servo(0, 310, 380, .06, 1); clunk(.05, .9, 210); }
      else if (k === 'take'){ zap(0, 1); clunk(.12, 1.1, 165); }
      else if (k === 'drop'){ gsTone(180, 'sawtooth', 0, .16, .08, 1250); gsNoise(0, .16, .2, 900, .9, 'bandpass', 4600); clunk(.15, 1.1, 190); }
      else if (k === 'castle'){ clunk(0, .9, 210); servo(.05, 260, 420, .1, 1); clunk(.17, 1, 180); }
      else if (k === 'check'){ clunk(0, .9, 210); [0, .13].forEach(t => { gsTone(988, 'square', .07 + t, .08, .1); gsTone(740, 'square', .07 + t, .08, .06); }); }
      else if (k === 'promo'){ clunk(0, .8, 220); [440, 554, 659, 880, 1109, 1319].forEach((f, i) => gsTone(f, 'square', .06 + i * .05, .07, .065)); servo(.06, 200, 900, .34, 1.2); }
      else return false;
      return true;
    }},
  pirates: {
    id: 'pirates', n: 'Pirates', sides: {w: 'Pirates', b: 'Ghost crew'}, set: {id: 'pirates'}, first: 'The Pirates move',
    // the only lineup without a checkmate in the first three moves, counting turns lost to missed questions
    back: 'rtotkocr', corner: 'r', up: 'crto', count: {p: 8, o: 2, t: 2, r: 2, c: 1}, home: true,
    rule: ['Treasure', 'Get your captain to the other side’s first row and you take their treasure and win. Checkmate wins too.'], goalWhy: 'by taking the treasure',
    names: {w: {k: 'captain', c: 'first mate', r: 'ship', t: 'cannon', o: 'parrot', p: 'deckhand'}, b: {k: 'ghost captain', c: 'sea witch', r: 'ghost ship', t: 'haunted cannon', o: 'ghost raven', p: 'drowned sailor'}},
    how: [['k', 'One square in any direction.'], ['c', 'Any distance in a straight line, or a knight’s jump.'], ['r', 'Any distance in a straight line.'], ['t', 'Moves any distance in a straight line. To take, it has to shoot over exactly one piece standing in between.'], ['o', 'Jumps three squares and one to the side.'], ['p', 'One square forward, or two from its starting square. Takes diagonally. On the last row it becomes one of your other pieces.']],
    ini: `[pirates:chess]
knight = -
bishop = -
queen = -
chancellor = c
cannon = t
customPiece1 = o:C
castlingRookPieces = r
promotionPieceTypes = crto
startFen = rtotkocr/pppppppp/8/8/8/8/PPPPPPPP/RTOTKOCR w KQkq - 0 1
flagPiece = k
flagRegionWhite = *8
flagRegionBlack = *1`,
    // creaking planks, cannon fire and the ship's bell
    snd(k){
      const plank = (at, v, f) => { f *= .95 + Math.random() * .1; gsTone(f, 'triangle', at, .07, .5 * v, f * .62); gsNoise(at, .05, .5 * v, 640, 2.2); gsTone(f * .5, 'sine', at, .13, .45 * v, f * .36); };
      const creak = (at, d, v) => { gsTone(190, 'sawtooth', at, d, .035 * v, 262); gsTone(196, 'square', at + .02, d, .018 * v, 240); };
      const boom = (at, v) => { gsNoise(at, .06, .9 * v, 900, .6); gsNoise(at, .5, .75 * v, 210, .6, 'lowpass', 60); gsTone(96, 'sine', at, .42, .95 * v, 32); };
      const bell = (at, v) => [1245, 2490, 3480].forEach((f, i) => gsTone(f, 'sine', at, .95 - i * .25, (.2 - i * .055) * v, f * .998));
      if (k === 'start'){ creak(0, .3, 1); bell(.28, 1); bell(.5, 1); }
      else if (k === 'move') plank(0, 1, 230);
      else if (k === 'take'){ boom(0, .9); plank(.13, .9, 190); }
      else if (k === 'castle'){ plank(0, .9, 230); creak(.06, .12, 1.3); plank(.2, 1, 200); }
      else if (k === 'check'){ plank(0, 1, 230); bell(.06, .9); bell(.2, .9); }
      else if (k === 'promo'){ plank(0, .8, 240); [784, 988, 1175, 1568].forEach((f, i) => gsTone(f, 'triangle', .07 + i * .07, .22, .13)); }
      else if (k === 'throne'){ bell(0, 1); for (let i = 0; i < 14; i++) gsTone(2300 + Math.random() * 2300, 'sine', .12 + i * .05 + Math.random() * .03, .12, .075); [392, 494, 587, 784].forEach((f, i) => gsTone(f, 'triangle', .25 + i * .12, i < 3 ? .16 : .7, .2)); }
      else return false;
      return true;
    }},
  space: {
    id: 'space', n: 'Space', sides: {w: 'Astronauts', b: 'Aliens'}, set: {id: 'space'}, first: 'The Astronauts move',
    // a capsule and an astronaut trade places on the king's side: that leaves 3 ways to checkmate in three moves instead of 47
    back: 'ryvukyvr', corner: 'r', up: 'urvy', count: {p: 8, y: 2, v: 2, r: 2, u: 1}, pawn: 'footman', crew: 5,
    rule: ['Evacuate', 'A side that’s down to 5 pieces has to leave, and the other side wins. The leader counts as one of them. Checkmate wins too.'], goalWhy: 'by evacuation, with 5 pieces left',
    names: {w: {k: 'commander', u: 'space station', r: 'rocket', v: 'astronaut', y: 'space capsule', p: 'robot'}, b: {k: 'alien emperor', u: 'mothership', r: 'alien fighter', v: 'alien guard', y: 'egg pod', p: 'space slug'}},
    how: [['k', 'One square in any direction.'], ['u', 'Any distance diagonally, or a knight’s jump that can keep going the same way while the squares are empty.'], ['r', 'Any distance in a straight line.'], ['v', 'One or two squares in any direction, over anything in between.'], ['y', 'Jumps three squares and two to the side.'], ['p', 'One square forward or sideways, and it takes the same way. Two forward from its starting square. On the last row it becomes one of your other pieces.']],
    ini: `[space:chess]
pawn = -
knight = -
bishop = -
queen = -
customPiece1 = p:fsWimfR2
customPiece2 = u:BNN
customPiece3 = v:WFDA
customPiece4 = y:Z
promotionPawnTypes = p
nMoveRuleTypes = p
enPassantRegion = -
castlingRookPieces = r
promotionPieceTypes = urvy
extinctionValue = loss
extinctionPieceTypes = *
extinctionPieceCount = 5
startFen = ryvukyvr/pppppppp/8/8/8/8/PPPPPPPP/RYVUKYVR w KQkq - 0 1`,
    // soft thrusters, radio beeps and laser shots
    snd(k){
      const puff = (at, v) => { gsNoise(at, .1, .28 * v, 1700, .7, 'bandpass', 520); gsTone(330, 'sine', at, .09, .32 * v, 205); gsTone(118, 'sine', at + .03, .12, .5 * v, 82); };
      const beep = (at, f, d, v) => { gsTone(f, 'sine', at, d, .2 * v); gsTone(f * 2, 'sine', at, d, .045 * v); };
      const laser = (at, v) => { gsTone(2350, 'square', at, .15, .085 * v, 230); gsTone(2650, 'sine', at, .17, .17 * v, 190); };
      if (k === 'start'){ [0, .26, .52].forEach(t => beep(t, 587, .1, 1)); beep(.8, 1175, .4, 1); gsNoise(.8, .8, .32, 260, .6, 'lowpass', 1100); }
      else if (k === 'move') puff(0, 1);
      else if (k === 'take'){ laser(0, 1); gsNoise(.1, .2, .5, 620, .7, 'bandpass', 150); gsTone(120, 'sine', .1, .17, .55, 52); }
      else if (k === 'castle'){ puff(0, .9); puff(.16, 1); }
      else if (k === 'check'){ puff(0, .9); beep(.07, 1319, .08, 1); beep(.18, 988, .08, 1); beep(.29, 1319, .13, 1); }
      else if (k === 'promo'){ puff(0, .8); gsTone(196, 'sine', .04, .6, .2, 1568); gsTone(294, 'triangle', .04, .6, .08, 2349); beep(.62, 1568, .26, .9); }
      else return false;
      return true;
    }}};

/* the rules. Squares are counted 0 to 63 from a8, as chess.js's board() lists them */
class ChsGame {
  constructor(T, fen){ this.T = T; this.load(fen || `${T.back}/pppppppp/8/8/8/8/PPPPPPPP/${T.back.toUpperCase()}${T.hand ? '[]' : ''} w KQkq - ${T.checks ? `${T.checks}+${T.checks} ` : ''}0 1`); }
  static sq(i){ return 'abcdefgh'[i % 8] + (8 - (i >> 3)); }
  static ix(s){ return (8 - +s[1]) * 8 + 'abcdefgh'.indexOf(s[0]); }
  load(fen){
    const f = fen.split(' '), pk = f[0].match(/\[(.*)\]/); this.b = Array(64).fill(null); let i = 0;
    if (this.T.hand){ this.hand = {w: {}, b: {}}; [...(pk ? pk[1] : '')].forEach(ch => { const h = this.hand[ch === ch.toLowerCase() ? 'b' : 'w'], k = ch.toLowerCase(); h[k] = (h[k] || 0) + 1; }); }   // pieces waiting to be placed
    for (const ch of f[0].split('[')[0]){ if (ch === '/') continue; if (ch > '0' && ch < '9'){ i += +ch; continue; } this.b[i++] = {type: ch.toLowerCase(), color: ch === ch.toLowerCase() ? 'b' : 'w'}; }
    if (this.T.checks){ const l = (f[4] || '').includes('+') ? f.splice(4, 1)[0].split('+') : [this.T.checks, this.T.checks]; this.chk = {w: +l[0], b: +l[1]}; }   // checks each side still has to give
    this.t = f[1]; this.cr = f[2] === '-' ? '' : f[2]; this.ep = f[3] === '-' ? -1 : ChsGame.ix(f[3]); this.half = +f[4] || 0; this.full = +f[5] || 1; this.log = []; return true;
  }
  fen(){
    const rows = []; for (let r = 0; r < 8; r++){ let l = '', e = 0; for (let c = 0; c < 8; c++){ const p = this.b[r * 8 + c]; if (!p){ e++; continue; } if (e){ l += e; e = 0; } l += p.color === 'w' ? p.type.toUpperCase() : p.type; } rows.push(l + (e || '')); }
    const pk = this.hand ? '[' + ['w', 'b'].map(s => [...this.T.hand].map(k => (s === 'w' ? k.toUpperCase() : k).repeat(this.hand[s][k] || 0)).join('')).join('') + ']' : '';
    return `${rows.join('/')}${pk} ${this.t} ${this.cr || '-'} ${this.ep < 0 ? '-' : ChsGame.sq(this.ep)} ${this.chk ? `${this.chk.w}+${this.chk.b} ` : ''}${this.half} ${this.full}`;
  }
  turn(){ return this.t; }
  get(s){ return this.b[ChsGame.ix(s)]; }
  board(){ return Array.from({length: 8}, (_, r) => this.b.slice(r * 8, r * 8 + 8)); }
  // where the piece on i can go, kings' safety aside (attack: only what it threatens, so a pawn's diagonals even when empty)
  reach(i, attack){
    const p = this.b[i]; if (!p) return []; const r = i >> 3, c = i & 7, out = [], free = j => !this.b[j], foe = j => this.b[j] && this.b[j].color !== p.color;
    if (p.type === 'p'){
      const d = p.color === 'w' ? -1 : 1, r1 = r + d; if ((r1 < 0 || r1 > 7) && this.T.pawn !== 'steward') return out;
      if (this.T.pawn === 'footman'){       // walks and takes forward or sideways
        for (const j of [r1 * 8 + c, ...(c ? [i - 1] : []), ...(c < 7 ? [i + 1] : [])]) if (attack || free(j) || foe(j)) out.push(j);
        if (!attack && r === (d < 0 ? 6 : 1) && free(r1 * 8 + c) && free((r1 + d) * 8 + c)) out.push((r1 + d) * 8 + c); return out;
      }
      if (this.T.pawn === 'steward'){       // walks straight any way, takes diagonally any way
        for (const [y, x] of CHT_DIAG){ const j = (r + y) * 8 + c + x; if (r + y >= 0 && r + y < 8 && c + x >= 0 && c + x < 8 && (attack || foe(j))) out.push(j); }
        if (!attack){ for (const [y, x] of CHT_ORTH){ const j = (r + y) * 8 + c + x; if (r + y >= 0 && r + y < 8 && c + x >= 0 && c + x < 8 && free(j)) out.push(j); } if (r === (d < 0 ? 6 : 1) && free(r1 * 8 + c) && free((r1 + d) * 8 + c)) out.push((r1 + d) * 8 + c); }
        return out;
      }
      if (this.T.pawn === 'diagonal'){      // walks diagonally, takes straight ahead
        if (attack || foe(r1 * 8 + c)) out.push(r1 * 8 + c);
        if (!attack) [-1, 1].forEach(x => { if (c + x < 0 || c + x > 7 || !free(r1 * 8 + c + x)) return; out.push(r1 * 8 + c + x); const c2 = c + 2 * x; if (r === (d < 0 ? 6 : 1) && c2 >= 0 && c2 < 8 && free((r1 + d) * 8 + c2)) out.push((r1 + d) * 8 + c2); });
        return out;
      }
      [c - 1, c + 1].forEach(x => { const j = r1 * 8 + x; if (x >= 0 && x < 8 && (attack || foe(j) || j === this.ep)) out.push(j); });
      if (!attack && free(r1 * 8 + c)){ out.push(r1 * 8 + c); if (r === (d < 0 ? 6 : 1) && free((r1 + d) * 8 + c)) out.push((r1 + d) * 8 + c); }
      return out;
    }
    const M = CHT_MOVES[p.type], go = (dr, dc, far) => { let y = r + dr, x = c + dc; while (y >= 0 && x >= 0 && y < 8 && x < 8){ const j = y * 8 + x; if (attack || free(j) || foe(j)) out.push(j); if (!far || !free(j)) break; y += dr; x += dc; } };
    (M.jump || []).forEach(([a, b]) => go(a, b)); (M.slide || []).forEach(([a, b]) => go(a, b, true));
    (M.shoot || []).forEach(([a, b]) => { let y = r + a, x = c + b, over = false; for (; y >= 0 && x >= 0 && y < 8 && x < 8; y += a, x += b){ const j = y * 8 + x; if (!over){ if (free(j)){ if (!attack) out.push(j); } else over = true; } else { if (attack || foe(j)) out.push(j); if (!free(j)) break; } } });
    (M.hop || []).forEach(([a, b]) => { let y = r + a, x = c + b; while (y >= 0 && x >= 0 && y < 8 && x < 8){ if (!free(y * 8 + x)){ y += a; x += b; const j = y * 8 + x; if (y >= 0 && x >= 0 && y < 8 && x < 8 && (attack || free(j) || foe(j))) out.push(j); break; } y += a; x += b; } });
    return out;
  }
  hit(i, by){ for (let j = 0; j < 64; j++) if (this.b[j] && this.b[j].color === by && this.reach(j, true).includes(i)) return true; return false; }
  safe(color){ const k = this.b.findIndex(p => p && p.type === 'k' && p.color === color); return k < 0 || !this.hit(k, color === 'w' ? 'b' : 'w'); }
  // who has won by the theme's extra rule (a king on the throne, the third check), or ''
  goal(){ if (this.chk) return this.chk.w <= 0 ? 'w' : this.chk.b <= 0 ? 'b' : ''; if (this.T.crew){ const n = {w: 0, b: 0}; for (const p of this.b) if (p) n[p.color]++; return n.b <= this.T.crew ? 'w' : n.w <= this.T.crew ? 'b' : ''; } if (this.T.home){ const k = this.b.findIndex((p, i) => p && p.type === 'k' && (p.color === 'w' ? i < 8 : i > 55)); return k < 0 ? '' : this.b[k].color; } if (!this.T.goal) return ''; for (const s of this.T.goal){ const p = this.get(s); if (p && p.type === 'k') return p.color; } return ''; }
  play(m){
    const b = this.b, a = m.drop ? -1 : ChsGame.ix(m.from), z = ChsGame.ix(m.to), p = b[a], home = m.color === 'w' ? 56 : 0;
    this.log.push({m, b: b.slice(), t: this.t, cr: this.cr, ep: this.ep, half: this.half, full: this.full, chk: this.chk && {...this.chk}, hand: this.hand && {w: {...this.hand.w}, b: {...this.hand.b}}});
    if (m.drop){ b[z] = {type: m.drop, color: m.color}; this.hand[m.color][m.drop]--; this.ep = -1; this.half++; if (this.t === 'b') this.full++; this.t = this.t === 'w' ? 'b' : 'w'; return; }
    if (this.hand && m.captured){ const h = this.hand[m.color]; h[m.captured] = (h[m.captured] || 0) + 1; }
    b[z] = m.promotion ? {type: m.promotion, color: m.color} : p; b[a] = null;
    if (m.flags.includes('e')) b[z + (m.color === 'w' ? 8 : -8)] = null;
    if (m.flags.includes('k')){ b[home + 5] = b[home + 7]; b[home + 7] = null; } if (m.flags.includes('q')){ b[home + 3] = b[home]; b[home] = null; }
    // castling is gone once the king or that corner has moved, or the corner was taken
    const lost = {60: 'KQ', 63: 'K', 56: 'Q', 4: 'kq', 7: 'k', 0: 'q'}; [a, z].forEach(i => { if (lost[i]) this.cr = [...this.cr].filter(x => !lost[i].includes(x)).join(''); });
    this.ep = m.flags.includes('b') ? (a + z) / 2 : -1; this.half = p.type === 'p' || m.captured ? 0 : this.half + 1; if (this.t === 'b') this.full++; this.t = this.t === 'w' ? 'b' : 'w';
    if (this.chk && this.in_check()) this.chk[m.color]--;
  }
  undo(){ const h = this.log.pop(); if (!h) return null; ['b', 't', 'cr', 'ep', 'half', 'full', 'chk', 'hand'].forEach(k => { this[k] = h[k]; }); return h.m; }
  // the legal moves, without their names
  list(from, any){      // any: stop at the first one
    const out = [], me = this.t, foe = me === 'w' ? 'b' : 'w'; if (this.goal()) return out;
    const add = m => { this.play(m); if (this.safe(me)) out.push(m); this.undo(); };
    for (let i = 0; i < 64; i++){ if (any && out.length) return out; const p = this.b[i]; if (!p || p.color !== me || (from != null && i !== from)) continue;
      for (const j of this.reach(i)){
        const T = this.b[j], ep = p.type === 'p' && j === this.ep && !T, base = {color: me, from: ChsGame.sq(i), to: ChsGame.sq(j), piece: p.type, flags: ep ? 'e' : T ? 'c' : p.type === 'p' && Math.abs(i - j) === 16 ? 'b' : 'n'};
        if (T || ep) base.captured = ep ? 'p' : T.type;
        if (p.type === 'p' && (me === 'w' ? j < 8 : j > 55)) for (const k of this.T.up) add({...base, flags: base.flags === 'n' ? 'np' : 'cp', promotion: k}); else add(base);
      }
      const h = me === 'w' ? 56 : 0; if (p.type !== 'k' || i !== h + 4) continue;
      const can = me === 'w' ? this.cr : this.cr.toUpperCase().split('').filter((_, n) => this.cr[n] === this.cr[n].toLowerCase()).join(''), mine = j => this.b[j] && this.b[j].color === me && this.b[j].type === this.T.corner, open = l => l.every(j => !this.b[h + j]), calm = l => l.every(j => !this.hit(h + j, foe));
      if (can.includes('K') && mine(h + 7) && open([5, 6]) && calm([4, 5, 6])) add({color: me, from: ChsGame.sq(i), to: ChsGame.sq(h + 6), piece: 'k', flags: 'k'});
      if (can.includes('Q') && mine(h) && open([1, 2, 3]) && calm([4, 3, 2])) add({color: me, from: ChsGame.sq(i), to: ChsGame.sq(h + 2), piece: 'k', flags: 'q'});
    }
    // placing a taken piece: anywhere empty, front pieces not on the first or last row
    if (this.hand && from == null) for (const k of this.T.hand) if (this.hand[me][k]) for (let j = 0; j < 64; j++){ if (any && out.length) return out; if (!this.b[j] && (k !== 'p' || (j > 7 && j < 56))) add({color: me, from: '@', to: ChsGame.sq(j), piece: k, drop: k, flags: 'd'}); }
    return out;
  }
  name(m, all){
    if (m.flags === 'k' || m.flags === 'q') return this.tail(m, m.flags === 'k' ? 'O-O' : 'O-O-O');
    if (m.drop) return this.tail(m, m.drop.toUpperCase() + '@' + m.to);
    const x = m.captured ? 'x' : ''; if (m.piece === 'p' && ['steward', 'footman'].includes(this.T.pawn)){ const l = (all || this.list()).filter(o => o.piece === 'p' && !o.drop && o.to === m.to && o.from !== m.from); return this.tail(m, (l.length || x ? m.from : '') + x + m.to + (m.promotion ? '=' + m.promotion.toUpperCase() : '')); }
    if (m.piece === 'p' && this.T.pawn){ const more = !x && (all || this.list()).some(o => o.piece === 'p' && !o.captured && o.to === m.to && o.from !== m.from); return this.tail(m, x + (more ? m.from[0] : '') + m.to + (m.promotion ? '=' + m.promotion.toUpperCase() : '')); }
    if (m.piece === 'p') return this.tail(m, (x ? m.from[0] + 'x' : '') + m.to + (m.promotion ? '=' + m.promotion.toUpperCase() : ''));
    const twin = (all || this.list()).filter(o => o.piece === m.piece && !o.drop && o.to === m.to && o.from !== m.from);
    const who = !twin.length ? '' : !twin.some(o => o.from[0] === m.from[0]) ? m.from[0] : !twin.some(o => o.from[1] === m.from[1]) ? m.from[1] : m.from;
    return this.tail(m, m.piece.toUpperCase() + who + x + m.to);
  }
  tail(m, s){ if (this.bare) return s; this.play(m); const e = this.in_check() ? this.goal() || !this.list(null, true).length ? '#' : '+' : ''; this.undo(); return s + e; }
  // with verbose the moves come without their names (san): naming hundreds of them is slow and nobody asks for it
  moves(o = {}){ const l = this.list(o.square ? ChsGame.ix(o.square) : null); return o.verbose ? l : l.map(m => this.name(m, l)); }
  move(x){
    const all = this.list(), str = typeof x === 'string' ? x.replace(/[+#]/g, '') : '';
    const m = str ? (() => { this.bare = true; const f = all.find(o => str.includes(o.to) || /^O/.test(str) ? this.name(o, all) === str : false); this.bare = false; return f; })() : all.find(o => o.from === x.from && o.to === x.to && o.drop === x.drop && (!o.promotion || o.promotion === (x.promotion || this.T.up[0])));
    if (!m) return null; m.san = this.name(m, all); this.play(m); return m;
  }
  history(){ return this.log.map(h => h.m.san); }
  in_check(){ return !this.safe(this.t); }
  mated(){ const k = this.chk; if (k) this.chk = {w: 9, b: 9}; const m = this.in_checkmate(); if (k) this.chk = k; return m; }     // checkmate that is also the last check
  in_checkmate(){ return !this.goal() && this.in_check() && !this.list(null, true).length; }
  in_stalemate(){ return !this.goal() && !this.in_check() && !this.list(null, true).length; }
  insufficient_material(){ return !this.T.goal && !this.T.home && !this.T.crew && !(this.hand && [this.hand.w, this.hand.b].some(h => Object.values(h).some(Boolean))) && this.b.filter(Boolean).length < 3; }     // two kings alone can still race for the throne
  in_threefold_repetition(){ const key = o => o.b.map(p => p ? p.color + p.type : '-').join('') + o.t + o.cr + o.ep + (o.chk ? o.chk.w + '+' + o.chk.b : '') + (o.hand ? JSON.stringify([...'pihrq'].map(k => [o.hand.w[k] || 0, o.hand.b[k] || 0])) : ''), now = key(this); return this.log.filter(h => key(h) === now).length >= 2; }
  in_draw(){ return this.half >= 100 || this.in_stalemate() || this.insufficient_material() || this.in_threefold_repetition(); }
}
// a move as the engine writes it (e2e4, e7e8q, or Q@e4 for a piece being placed)
const chUci = u => u[1] === '@' ? {from: '@', drop: u[0].toLowerCase(), to: u.slice(2, 4)} : {from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4]};
const chToUci = m => m.drop ? m.drop.toUpperCase() + '@' + m.to : m.from + m.to + (m.promotion || '');
// a game in this mode: chess.js, or the theme's own rules
const chGame = (mode, fen) => CHS_THEMES[mode] ? new ChsGame(CHS_THEMES[mode], fen) : fen ? new Chess(fen) : new Chess();
const chTurns = mode => mode === 'turn' || !!CHS_THEMES[mode];
const chName = (mode, k, color) => { const T = CHS_THEMES[mode]; return T ? T.names[color][k] : CHS_NAME[k]; };

/* the engine for a theme. look: a position's score and best moves, for the review (same shape as chrEngine's, always the same amount
   of searching); play: a move at a player's strength */
function chtEngine(T){
  let w = null, id = 0, dead = false; const wait = new Map(), fail = () => { dead = true; wait.forEach(f => f(null)); wait.clear(); };
  try { w = new Worker('assets/stockfish/stockfish-live.js'); w.onmessage = e => { const f = wait.get(e.data.id); wait.delete(e.data.id); if (e.data.dead){ fail(); if (f) f(null); } else if (f) f(e.data.out); }; w.onerror = fail; } catch(e){ dead = true; }
  const ask = (cmds, done) => { if (dead){ setTimeout(() => done(null), 0); return; } wait.set(++id, done); w.postMessage({id, cmds}); };
  if (!dead) ask(['rules ' + T.ini.replace(/\n/g, ';')], () => {});
  const best = o => { const m = o && o.match(/bestmove (\S+)/); return m && m[1] !== '(none)' && m[1] !== '0000' ? m[1] : null; };
  const read = o => { const l = {}; o.split('\n').forEach(t => { const m = t.match(/ multipv (\d+) .*?score (cp|mate) (-?\d+)(?! \w*bound).*? pv (.+)/); if (!m) return; const v = +m[3];
    l[m[1]] = {cp: m[2] === 'cp' ? Math.max(-8900, Math.min(8900, Math.round(v * .7))) : v > 0 ? 10000 - v : -10000 - v, uci: m[4].split(' ')[0], pv: m[4].trim().split(' ').slice(0, 7)}; }); return l; };   // this engine's scores run high, so .7
  return {
    look(fen, done){ ask(['variant ' + T.id, 'fen ' + fen, 'skill 20', 'go 12 400000 2'], o => { const l = o && read(o), s = fen.split(' ')[1] === 'w' ? 1 : -1; done(l && l[1] ? {cp: l[1].cp * s, best: l[1].uci, cp2: l[2] ? l[2].cp * s : null, pv: l[1].pv} : null); }); },
    play(fen, skill, done){ ask(['variant ' + T.id, 'fen ' + fen, 'skill ' + skill, `go ${Math.min(12, 2 + Math.round(skill * .6))} ${20000 + skill * 14000} 1`], o => { const l = o && read(o); done(best(o), l && l[1] ? l[1].cp : null); }); },
    stop(){ if (w) w.terminate(); wait.clear(); dead = true; }};
}

/* how a piece moves, drawn on a small piece of the board: it stands in the middle, dots are where it can go, arrows go on */
function chtHow(T, k, a){
  const at = (x, y) => `${3.5 + x} ${3.5 + y}`, dot = (x, y) => `<circle cx="${3.5 + x}" cy="${3.5 + y}" r=".24"/>`; let h = '';
  for (let r = 0; r < 7; r++) for (let c = 0; c < 7; c++) h += `<rect x="${c}" y="${r}" width="1" height="1" fill="${(r + c) % 2 ? 'var(--sq-d)' : 'var(--sq-l)'}"/>`;
  const M = CHT_MOVES[k], cross = l => l.map(([x, y]) => `<path class="x" d="M${3.28 + x} ${3.28 + y}l.44.44m0-.44l-.44.44"/>`).join('');
  const hops = l => l.map(([y, x]) => `<path class="t" d="M${at(x * .35, y * .35)}L${at(x * 1.75, y * 1.75)}"/>` + dot(x, y)).join(''), ray = ([y, x]) => `<path d="M${at(x * .65, y * .65)}L${at(x * 3, y * 3)}"/>`;
  const g = k === 'u' ? CHT_DIAG.map(ray).join('') + hops(chtJump(2, 1)) : k === 'p' && T.pawn === 'footman' ? [[-1, 0], [0, -1], [0, 1]].map(([y, x]) => dot(x, y)).join('') + '<circle cx="3.5" cy="1.5" r=".19" class="o"/>' : k === 'p' && T.pawn === 'steward' ? CHT_ORTH.map(([y, x]) => dot(x, y)).join('') + '<circle cx="3.5" cy="1.5" r=".19" class="o"/>' + cross(CHT_DIAG)
    : k === 't' ? M.shoot.map(([y, x]) => `<path d="M${at(x * .65, y * .65)}L${at(x * 1.5, y * 1.5)}"/><rect class="b" x="${3.24 + 2 * x}" y="${3.24 + 2 * y}" width=".52" height=".52" rx=".1"/>`).join('') + cross(M.shoot.map(([y, x]) => [3 * x, 3 * y]))
    : M && M.hop ? M.hop.map(([y, x]) => `<rect class="b" x="${3.24 + 2 * x}" y="${3.24 + 2 * y}" width=".52" height=".52" rx=".1"/><path d="M${at(x * .7, y * .7)}L${at(x * 1.55, y * 1.55)}"/>` + dot(x * 3, y * 3)).join('')
    : k === 'i' ? hops(M.slide)
    : k === 'p' && T.pawn ? dot(-1, -1) + dot(1, -1) + [-2, 2].map(x => `<circle cx="${3.5 + x}" cy="1.5" r=".19" class="o"/>`).join('') + '<path class="x" d="M3.28 2.28l.44.44m0-.44l-.44.44"/>' : k === 'p' ? dot(0, -1) + `<circle cx="3.5" cy="1.5" r=".19" class="o"/>` + [-1, 1].map(x => `<path class="x" d="M${3.28 + x} 2.28l.44.44m0-.44l-.44.44"/>`).join('')
    : (M.jump || []).map(([y, x]) => dot(x, y)).join('') + (M.slide || []).map(([y, x]) => `<path d="M${at(x * .65, y * .65)}L${at(x * 3, y * 3)}"/><path class="h" d="M${at(x * 3.42, y * 3.42)}L${at(x * 2.95 + y * .28, y * 2.95 + x * .28)}L${at(x * 2.95 - y * .28, y * 2.95 - x * .28)}Z"/>`).join('');
  return `<svg class="cht-how" viewBox="0 0 7 7" aria-hidden="true">${h}<g>${g}</g><image href="${chSrc(a, k, T.set)}" x="2.8" y="2.65" width="1.4" height="1.4"/></svg>`;
}
// every piece of both armies with its moves
const chtGuide = (T, mine) => { const a = mine === 'b' ? 'b' : 'w', o = a === 'w' ? 'b' : 'w', cap = x => x[0].toUpperCase() + x.slice(1); return `<div class="cht-guide">${T.how.map(([k, t]) => `<div class="cht-pc" data-kind="${k}">${chtHow(T, k, a)}<div><b>${chPiece(a, k, T.set)}${cap(T.names[a][k])}</b><b class="o">${chPiece(o, k, T.set)}${cap(T.names[o][k])}</b><p>${t}</p></div></div>`).join('')}</div>`; };
