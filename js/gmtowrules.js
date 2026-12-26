/* ---------- Tower: the rules ----------
   Everything that decides whether the tower stands, with no drawing in it (js/gmtower.js draws). The plan is "Tower design"
   in the notes.
   A floor has one number and an arrow: a 4 with an arrow left is four stories tall and pulls the needle four notches left.
   Every turn starts with a question. Right: you pick which of your floors goes up. Wrong: the other builder picks it (in
   Climb and Skyline the wind takes the worst one). So the game is what you leave yourself, and them, to pick from.
   Battle: two builders, ONE tower; whoever brings it down loses, whoever runs out of floors first wins.
   Climb (alone) and Skyline (a lobby of eight): twelve turns, and a tower only counts once its roof is on. */
const TB = {hand: 7, solo: 4, turns: 12, roof: 4, wins: 3, back: 3, lobby: 8};
const TB_HOLD = {duel: {lim: 11, per: 8, min: 5}, solo: {lim: 12, per: 10, min: 6}};   // how much lean it takes: one less for every "per" stories
const TB_FLOORS = {   // by stories, 1 to 5
  Homes: [['Studio flat', '🛏️'], ['Student digs', '🎒'], ['Family flat', '🧸'], ['Grandma’s parlor', '🪑'], ['Penthouse', '🛁']],
  Food: [['Juice stand', '🧃'], ['Noodle bar', '🍜'], ['Bakery', '🥐'], ['Pizza kitchen', '🍕'], ['Revolving restaurant', '🍽️']],
  Work: [['Tailor', '🧵'], ['Dentist', '🦷'], ['Newsroom', '📰'], ['Print shop', '🖨️'], ['Clock tower works', '🕰️']],
  Nature: [['Flower shop', '🌷'], ['Beehives', '🐝'], ['Greenhouse', '🪴'], ['Aviary', '🦜'], ['Whale tank', '🐋']],
  Fun: [['Arcade', '🕹️'], ['Dance studio', '💃'], ['Cinema', '🎬'], ['Ice rink', '⛸️'], ['Roller coaster', '🎢']],
  Odd: [['Lost and found', '🧤'], ['Haunted hotel', '👻'], ['Wizard’s study', '🔮'], ['Meteorite museum', '☄️'], ['Dragon’s nest', '🐉']]};
// floors that do something when the builder picks them. Nothing happens if someone else picked
const TB_POWER = {
  skip: {n: 'Cat hotel', ic: '🐈', kind: 'Odd', w: 2, say: 'They miss a turn'},
  shake: {n: 'Bowling alley', ic: '🎳', kind: 'Fun', w: 4, say: 'Less green on their turn'},
  send: {n: 'Post office', ic: '📮', kind: 'Work', w: 1, say: 'They get an extra floor'},
  settle: {n: 'Koi pond', ic: '🎏', kind: 'Nature', w: 3, say: 'Then 3 toward the middle'}};
const TB_BLOCKS = [
  {n: 'Main Street', say: 'A nice flat lot to start on.'},
  {n: 'Market Square', say: 'Some of your floors do something special here.', pow: 1},
  {n: 'Windy Corner', say: 'The wind pushes the building one notch every time a floor goes up.', pow: 1, wind: 1},
  {n: 'Frost Lane', say: 'Everything’s iced over, so the building can’t lean as far.', pow: 1, ice: 2},
  {n: 'Harbor Row', say: 'The ground’s soft, so the building starts out leaning.', pow: 1, tilt: 3}];
const tbPick = (a, rnd) => a[Math.floor(rnd() * a.length)], tbDir = rnd => rnd() < .5 ? -1 : 1;
function tbFloor(rnd, no, d){
  for (;;){ const w = tbPick([1, 2, 2, 3, 3, 4, 5], rnd), kind = tbPick(Object.keys(TB_FLOORS), rnd), [n, ic] = TB_FLOORS[kind][w - 1]; if (!no || !no.includes(n)) return {n, ic, kind, w, d: d || tbDir(rnd)}; }
}
const tbPower = (k, d) => ({...TB_POWER[k], pow: k, d});
const tbSort = h => h.sort((a, b) => a.d * a.w - b.d * b.w);   // hardest left to hardest right, like the level
function tbHand(rnd, block){   // near enough even: three one way, four the other
  const ds = [-1, -1, -1, 1, 1, 1, tbDir(rnd)].sort(() => rnd() - .5), h = [], ks = Object.keys(TB_POWER);
  if (block.pow){ const a = tbPick(ks, rnd); h.push(tbPower(a, ds.pop()), tbPower(tbPick(ks.filter(k => k !== a), rnd), ds.pop())); }
  while (h.length < TB.hand) h.push(tbFloor(rnd, h.map(f => f.n), ds.pop())); return tbSort(h);
}
function tbNew(rnd, block, solo, first){
  const g = {solo, block, lean: (block.tilt || 0) * tbDir(rnd), wind: (block.wind || 0) * tbDir(rnd), floors: [], h: 0, turn: 0, who: first || 0, skip: [0, 0], shake: [0, 0], over: null};
  if (solo){ const h = []; for (const d of [-1, 1, -1, 1]) h.push(tbFloor(rnd, h.map(f => f.n), d)); g.hands = [tbSort(h)]; } else g.hands = [tbHand(rnd, block), tbHand(rnd, block)]; return g;
}
// how far it can lean at a height
function tbHolds(g, h, who){ const H = TB_HOLD[g.solo ? 'solo' : 'duel']; return Math.max(H.min, H.lim - Math.floor(h / H.per)) - (g.block.ice || 0) - (g.shake[who == null ? g.who : who] ? 2 : 0); }
// where the needle ends up with this floor on. mine: picked by whoever is building it, so its power works
function tbLand(g, f, mine, from){ let l = (from == null ? g.lean : from) + f.d * f.w; if (mine && f.pow === 'settle') l = Math.sign(l) * Math.max(0, Math.abs(l) - 3); return l + g.wind; }
const tbDrops = (g, f, mine) => Math.abs(tbLand(g, f, mine)) > tbHolds(g, g.h + f.w);
// the wind's pick: the floor that leaves it leaning furthest past what it holds
const tbWindPick = g => { let b = 0, s = -99; g.hands[0].forEach((f, i) => { const v = Math.abs(tbLand(g, f, false)) - tbHolds(g, g.h + f.w); if (v > s){ s = v; b = i; } }); return b; };
// puts a floor up. Returns {f, fell, pow, extra}
function tbPlace(g, i, mine, rnd){
  const me = g.who, op = 1 - me, h = g.hands[me], fell = tbDrops(g, h[i], mine), f = h.splice(i, 1)[0], r = {f, fell, pow: mine ? f.pow : null};
  g.lean = tbLand(g, f, mine); g.floors.push({...f, by: me}); g.h += f.w; g.turn++; g.shake[me] = 0;
  if (fell){ g.over = {win: g.solo ? -1 : op, fell: 1}; return r; }
  if (g.solo){ h.push(rnd() < .12 ? tbPower('settle', tbDir(rnd)) : tbFloor(rnd, [...g.floors.slice(-5), ...h].map(x => x.n), h.every(x => x.d === h[0].d) ? -h[0].d : 0)); tbSort(h); if (g.turn >= TB.turns) g.over = {win: -1, late: 1}; return r; }
  if (r.pow === 'skip') g.skip[op] = 1; if (r.pow === 'shake') g.shake[op] = 1; if (r.pow === 'send'){ r.extra = tbFloor(rnd, g.hands[op].map(x => x.n)); g.hands[op].push(r.extra); tbSort(g.hands[op]); }
  if (!h.length) g.over = {win: me}; return r;
}
const tbCanRoof = g => g.solo && !g.over && g.floors.length >= TB.roof;
const tbRoof = g => { g.turn++; g.over = {win: 0, roof: 1}; };
function tbNext(g){ if (g.solo || g.over) return; const op = 1 - g.who; if (g.skip[op]){ g.skip[op] = 0; return 'skipped'; } g.who = op; }
/* how the others pick, looking one turn ahead: which of the next builder's floors would bring it down, if they get to pick
   and if they don't. by: who is picking from the hand of whoever is building (g.who). acc: how often the next one is right */
function tbThink(g, by, acc, fuzz, rnd){
  const me = g.who, op = 1 - me, mine = by === me, H = g.hands[me]; let best = 0, bs = -99;
  H.forEach((f, i) => { let v; if (tbDrops(g, f, mine)) v = -1; else if (H.length === 1) v = 1; else {
      const l = tbLand(g, f, mine), h = g.h + f.w, bad = (x, own, w) => Math.abs(tbLand(g, x, own, l)) > tbHolds(g, h + x.w, w) - (w === op && mine && f.pow === 'shake' ? 2 : 0) ? 1 : 0;
      const all = (X, w) => { let lo = 1, hi = 0; X.forEach(x => { lo = Math.min(lo, bad(x, true, w)); hi = Math.max(hi, bad(x, false, w)); }); return [lo, hi]; }, a = all(g.hands[op], op), b = all(H.filter(x => x !== f), me);
      v = acc * a[0] + (1 - acc) * a[1] - .35 * (.75 * b[0] + .25 * b[1]) + (mine && f.pow === 'send' ? .05 : 0) + (mine && f.pow === 'skip' ? .02 - b[0] * .5 : 0); }
    v = (mine ? v : -v) + (rnd() - .5) * fuzz; if (v > bs){ bs = v; best = i; } });
  return best;
}
/* Skyline: one turn for one of the others. b: {g, acc, greed (how much they like tall floors)}; top: the tallest finished
   tower so far, which they have to beat */
function tbLobbyTurn(b, top, rnd){
  const g = b.g; if (g.over) return null; const H = g.hands[0], left = TB.turns - g.turn - 1; if (rnd() >= b.acc) return tbPlace(g, tbWindPick(g), false, rnd);
  const risk = H.some(f => tbDrops(g, f, false)), stuck = H.every(f => tbDrops(g, f, true));
  if (tbCanRoof(g) && (left <= 0 || stuck || (g.h > top && left <= 3 && rnd() < (risk ? .8 : .25) / b.greed))){ tbRoof(g); return {roof: 1}; }
  let bi = 0, bs = -1e9; H.forEach((f, i) => { let v = -99; if (!tbDrops(g, f, true)){ const l = tbLand(g, f, true), h = g.h + f.w, r = H.filter(x => x !== f), bad = r.some(x => Math.abs(tbLand(g, x, false, l)) > tbHolds(g, h + x.w)); v = f.w * b.greed - (bad ? (1 - b.acc) * (h + 8) * .8 : 0) - Math.abs(l) * .12; } if (v > bs){ bs = v; bi = i; } });
  return tbPlace(g, bi, true, rnd);
}
if (typeof module !== 'undefined') module.exports = {TB, TB_BLOCKS, tbNew, tbHolds, tbLand, tbDrops, tbPlace, tbNext, tbThink, tbLobbyTurn, tbRoof, tbCanRoof, tbWindPick};
