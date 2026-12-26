/* ---------- Tower: the rules ----------
   Everything that decides whether the tower stands, with no drawing in it (js/gmtower.js draws). The plan is "Tower design"
   in the notes.
   Battle: two builders, ONE tower. You take turns putting up a floor from your hand; whoever brings it down loses, and
   whoever runs out of floors first wins. Climb: alone, as high as you dare. Skyline: a lobby of eight, each with their own
   tower, and the tallest one with a roof on it wins. In those two, a tower only counts once its roof is on.
   A floor always hangs out left or right and moves the lean by its weight. Answer right and it goes on the side you chose.
   Miss and the other builder (or the wind, in Climb and Skyline) picks the side. The taller the tower, the less lean it can take. */
const TB = {hand: 8, lim: 12, per: 3, min: 4, wins: 3, back: 3, roof: 5, lobby: 8};
const TB_FLOORS = {   // by weight, 1 to 5
  Homes: [['Studio flat', '🛏️'], ['Student digs', '🎒'], ['Family flat', '🧸'], ['Grandma’s parlor', '🪑'], ['Penthouse', '🛁']],
  Food: [['Juice stand', '🧃'], ['Noodle bar', '🍜'], ['Bakery', '🥐'], ['Pizza kitchen', '🍕'], ['Revolving restaurant', '🍽️']],
  Work: [['Tailor', '🧵'], ['Dentist', '🦷'], ['Newsroom', '📰'], ['Print shop', '🖨️'], ['Clock tower works', '🕰️']],
  Nature: [['Flower shop', '🌷'], ['Beehives', '🐝'], ['Greenhouse', '🪴'], ['Aviary', '🦜'], ['Whale tank', '🐋']],
  Fun: [['Arcade', '🕹️'], ['Dance studio', '💃'], ['Cinema', '🎬'], ['Ice rink', '⛸️'], ['Roller coaster', '🎢']],
  Odd: [['Lost and found', '🧤'], ['Haunted hotel', '👻'], ['Wizard’s study', '🔮'], ['Meteorite museum', '☄️'], ['Dragon’s nest', '🐉']]};
// floors that do something when they go up. They do nothing if you miss
const TB_POWER = {
  skip: {n: 'Cat hotel', ic: '🐈', kind: 'Odd', w: 2, say: 'They miss a turn'},
  shake: {n: 'Bowling alley', ic: '🎳', kind: 'Fun', w: 4, say: 'Less green on their turn'},
  send: {n: 'Post office', ic: '📮', kind: 'Work', w: 1, say: 'They get an extra floor'},
  settle: {n: 'Koi pond', ic: '🎏', kind: 'Nature', w: 3, say: 'Needle moves 3 to the middle'}};
// where each tower of a match goes up
const TB_BLOCKS = [
  {n: 'Main Street', say: 'A nice flat lot to start on.'},
  {n: 'Market Square', say: 'Some of your floors do something special here.', pow: 1},
  {n: 'Windy Corner', say: 'The wind pushes the building one notch every time a floor goes up.', pow: 1, wind: 1},
  {n: 'Frost Lane', say: 'Everything’s iced over, so the building can’t lean as far.', pow: 1, ice: 2},
  {n: 'Harbor Row', say: 'The ground’s soft, so the building starts out leaning.', pow: 1, tilt: 4}];
const tbPick = (a, rnd) => a[Math.floor(rnd() * a.length)];
const tbMake = f => ({...f, out: .1 + .4 * f.w});
function tbFloor(rnd, no){
  for (;;){ const w = tbPick([1, 2, 2, 3, 3, 4, 5], rnd), kind = tbPick(Object.keys(TB_FLOORS), rnd), [n, ic] = TB_FLOORS[kind][w - 1]; if (!no || !no.includes(n)) return tbMake({n, ic, kind, w}); }
}
const tbPower = k => tbMake({...TB_POWER[k], pow: k});
function tbHand(rnd, block){
  const h = [], ks = Object.keys(TB_POWER); if (block.pow){ const a = tbPick(ks, rnd); h.push(tbPower(a), tbPower(tbPick(ks.filter(k => k !== a), rnd))); }
  while (h.length < TB.hand) h.push(tbFloor(rnd, h.map(f => f.n))); return h.sort((a, b) => a.w - b.w);
}
// a new tower. solo: Climb. who: 0 is you, 1 is them
function tbNew(rnd, block, solo, first){
  const d = rnd() < .5 ? -1 : 1, g = {solo, block, lean: (block.tilt || 0) * d, wind: (block.wind || 0) * (rnd() < .5 ? -1 : 1), floors: [], who: first || 0, skip: [0, 0], shake: [0, 0], over: null};
  g.hands = solo ? [tbOffer(rnd, g)] : [tbHand(rnd, block), tbHand(rnd, block)]; return g;
}
function tbOffer(rnd, g){ const no = g.floors.slice(-6).map(f => f.n), o = []; if (rnd() < .22) o.push(tbPower('settle')); while (o.length < 3) o.push(tbFloor(rnd, [...no, ...o.map(f => f.n)])); return o; }
// Climb: the wind gets up every eight floors and turns round every four
function tbSky(g){ const n = g.floors.length; g.wind = Math.min(3, Math.floor(n / 8)) * (Math.floor(n / 4) % 2 ? -1 : 1); }
// how far it can lean once the next floor is on
const tbLimit = g => Math.max(TB.min, TB.lim - Math.floor(g.floors.length / (g.solo ? 2 : TB.per)) - (g.block.ice || 0)) - (g.shake[g.who] ? 2 : 0);
// where the needle ends up if this floor goes on that side
function tbLand(g, f, side, ok){ let l = g.lean + f.w * side; if (ok && f.pow === 'settle') l = Math.sign(l) * Math.max(0, Math.abs(l) - 3); return l + g.wind; }
const tbFalls = (g, l) => Math.abs(l) > tbLimit(g);
// the side that's worst for whoever is building
const tbWorst = (g, f) => Math.abs(tbLand(g, f, 1)) >= Math.abs(tbLand(g, f, -1)) ? 1 : -1;
// puts the floor up. Returns what happened: {fell, won, pow, extra}
function tbPlace(g, i, side, ok, rnd){
  const me = g.who, op = 1 - me, h = g.hands[me], f = h.splice(i, 1)[0], l = tbLand(g, f, side, ok), fell = tbFalls(g, l), r = {f, fell, pow: ok ? f.pow : null};
  g.floors.push({...f, pos: side, by: me}); g.lean = l; g.shake[me] = 0;
  if (fell){ g.over = {win: g.solo ? -1 : op, fell: 1}; return r; }
  if (g.solo){ g.hands[0] = tbOffer(rnd, g); tbSky(g); return r; }
  if (r.pow === 'skip') g.skip[op] = 1; if (r.pow === 'shake') g.shake[op] = 1; if (r.pow === 'send'){ r.extra = tbFloor(rnd, g.hands[op].map(x => x.n)); g.hands[op].push(r.extra); }
  if (!h.length){ g.over = {win: me, fell: 0}; return r; }
  return r;
}
// a question you'd missed before, answered right: they get your heaviest floor (Climb: the building settles)
function tbReward(g, who){
  if (g.over) return null; if (g.solo){ g.lean = Math.sign(g.lean) * Math.max(0, Math.abs(g.lean) - 2); return {settled: 1}; }
  const h = g.hands[who]; if (h.length < 2) return null; let k = 0; h.forEach((f, i) => { if (!f.pow && (h[k].pow || f.w > h[k].w)) k = i; }); const f = h.splice(k, 1)[0]; g.hands[1 - who].push(f); return {gave: f};
}
function tbNext(g){ if (g.solo || g.over) return; const op = 1 - g.who; if (g.skip[op]){ g.skip[op] = 0; return 'skipped'; } g.who = op; }
// the roof, in Climb and Skyline: one question. Miss and it slides off the bad side, which can be enough to bring it all down
const TB_ROOF = {w: 2};
const tbCanRoof = g => g.solo && !g.over && g.floors.length >= TB.roof;
function tbRoof(g, ok){ if (ok){ g.over = {win: 0, roof: 1}; return {roof: 1}; } g.lean = tbLand(g, TB_ROOF, tbWorst(g, TB_ROOF), false); const fell = tbFalls(g, g.lean); if (fell) g.over = {win: -1, fell: 1}; return {fell}; }
/* Skyline: one turn for one of the others. b: {g, acc, goal (floors they'd be happy with), nerve, miss}; top: the tallest
   finished tower so far, which they have to beat */
function tbLobbyTurn(b, top, rnd){
  const g = b.g; if (g.over) return null; const n = g.floors.length, m = tbThink(g, b.acc, b.nerve), f = g.hands[0][m.i], risky = tbFalls(g, tbLand(g, f, tbWorst(g, f), false));
  if (tbCanRoof(g) && n > top && (n >= b.goal || (risky && rnd() < b.nerve * .5))) return {roof: 1, ...tbRoof(g, rnd() < b.acc)};
  const back = b.miss.length && b.miss[0] <= n, ok = rnd() < (back ? Math.min(.97, b.acc + .12) : b.acc); if (!ok) b.miss.push(n + TB.back); else if (back){ b.miss.shift(); }
  const r = tbPlace(g, m.i, ok ? m.s : tbWorst(g, f), ok, rnd); if (back && ok) tbReward(g, 0); return r;
}
// what the rival builds: safe if it can, and as awkward for you as it dares. nerve: how much it minds what a miss would do
function tbThink(g, acc, nerve){
  let best = null; g.hands[g.who].forEach((f, i) => { for (const s of [-1, 1]){
    const l = tbLand(g, f, s, true), bad = tbFalls(g, tbLand(g, f, tbWorst(g, f), false)), sc = (tbFalls(g, l) ? -100 : 0) + (g.solo ? -Math.abs(l) : Math.abs(l)) - (bad ? (1 - acc) * 30 * nerve : 0) + (g.solo ? 0 : f.w * .8);
    if (!best || sc > best.sc) best = {i, s, sc}; } }); return best;
}
if (typeof module !== 'undefined') module.exports = {TB, TB_BLOCKS, tbNew, tbLimit, tbLand, tbFalls, tbWorst, tbPlace, tbReward, tbNext, tbThink, tbLobbyTurn, tbRoof, tbCanRoof};
