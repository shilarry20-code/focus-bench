/* ---------- Tower: the rules ----------
   Everything that decides whether the tower stands, with no drawing in it (js/gmtower.js draws). The plan is "Tower design"
   in the notes.
   A floor has one number and an arrow: a 4 with an arrow left is four stories tall and pulls the needle four notches left.
   Every turn starts with a question. Right: you pick which of your floors goes up. Wrong: the other builder picks it (in
   Climb and Skyline the wind takes the worst one). Either way you set it down yourself: it swings on the crane, and
   letting go off-center moves the needle up to TB.swing notches that way. There's no clock on it. If someone else picked, it
   swings faster. So it's what you know, what you leave yourself (and them) to pick from, and a steady hand.
   Battle: two builders, ONE tower; whoever brings it down loses, whoever runs out of floors first wins.
   Climb (alone) and Skyline (a lobby of eight): twelve turns, and a tower only counts once its roof is on. */
const TB = {hand: 7, solo: 4, turns: 12, roof: 4, wins: 3, back: 3, lobby: 8, swing: 3};
const TB_HOLD = {duel: {lim: 9, per: 8, min: 4}, solo: {lim: 8, per: 10, min: 3}};   // how much lean it takes: one less for every "per" stories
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
  shake: {n: 'Bowling alley', ic: '🎳', kind: 'Fun', w: 4, say: 'Their next one swings fast'},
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
function tbHolds(g, h){ const H = TB_HOLD[g.solo ? 'solo' : 'duel']; return Math.max(H.min, H.lim - Math.floor(h / H.per)) - (g.block.ice || 0); }
// where the needle ends up with this floor on. mine: picked by whoever is building it, so its power works
// sw: how far off center it was let go
function tbLand(g, f, mine, from, sw){ let l = (from == null ? g.lean : from) + f.d * f.w + (sw || 0); if (mine && f.pow === 'settle') l = Math.sign(l) * Math.max(0, Math.abs(l) - 3); return l + g.wind; }
const tbDrops = (g, f, mine, sw) => Math.abs(tbLand(g, f, mine, null, sw)) > tbHolds(g, g.h + f.w);
// how it looks before it's dropped: 0 fine, 1 only with a good drop, 2 can't be saved. from, h: after something else has gone up
function tbLooks(g, f, mine, from, h){ const hold = tbHolds(g, (h == null ? g.h : h) + f.w), at = sw => Math.abs(tbLand(g, f, mine, from, sw)) <= hold; if (at(0)) return 0; for (let k = -TB.swing; k <= TB.swing; k++) if (at(k)) return 1; return 2; }
// how fast the hook swings, in notches a second: quicker the taller it is, and when someone else picked the floor
const tbSpeed = (g, mine) => (mine ? 6.5 : 9.5) * (1 + Math.min(.5, g.h / 80)) * (g.shake[g.who] ? 1.5 : 1);
// the wind's pick: the floor that leaves it leaning furthest past what it holds
const tbWindPick = g => { let b = 0, s = -99; g.hands[0].forEach((f, i) => { const v = Math.abs(tbLand(g, f, false)) - tbHolds(g, g.h + f.w); if (v > s){ s = v; b = i; } }); return b; };
// puts a floor up. Returns {f, fell, pow, extra}
function tbPlace(g, i, mine, rnd, sw = 0){
  const me = g.who, op = 1 - me, h = g.hands[me], fell = tbDrops(g, h[i], mine, sw), f = h.splice(i, 1)[0], r = {f, fell, pow: mine ? f.pow : null};
  g.lean = tbLand(g, f, mine, null, sw); g.floors.push({...f, by: me, sw}); g.h += f.w; g.turn++; g.shake[me] = 0;
  if (fell){ g.over = {win: g.solo ? -1 : op, fell: 1}; return r; }
  if (g.solo){ h.push(rnd() < .12 ? tbPower('settle', tbDir(rnd)) : tbFloor(rnd, [...g.floors.slice(-5), ...h].map(x => x.n), h.every(x => x.d === h[0].d) ? -h[0].d : 0)); tbSort(h); if (g.turn >= TB.turns) g.over = {win: -1, late: 1}; return r; }
  if (r.pow === 'skip') g.skip[op] = 1; if (r.pow === 'shake') g.shake[op] = 1; if (r.pow === 'send'){ r.extra = tbFloor(rnd, g.hands[op].map(x => x.n)); g.hands[op].push(r.extra); tbSort(g.hands[op]); }
  if (!h.length) g.over = {win: me}; return r;
}
const tbCanRoof = g => g.solo && !g.over && g.floors.length >= TB.roof;
const tbRoof = g => { g.turn++; g.over = {win: 0, roof: 1}; };
function tbNext(g){ if (g.solo || g.over) return; const op = 1 - g.who; if (g.skip[op]){ g.skip[op] = 0; return 'skipped'; } g.who = op; }
/* ---- how the others play ----
   hand: how steady they are, in seconds off (about .05 is sharp, .15 is sloppy) */
const tbTail = z => 1 / (1 + Math.exp(1.7 * z));   // near enough the chance of being more than z off on one side
// the chance floor f brings it down from lean l at height h, when it's aimed as safely as it can be. e: notches off
function tbRisk(g, f, mine, l, h, e){ const hold = tbHolds(g, h + f.w), at = Math.abs(tbLand(g, f, mine, l, 0)); return tbTail((hold + .5 - Math.max(0, at - TB.swing)) / Math.max(.3, e)); }
const tbMiss = (g, mine, hand, rnd) => { const e = tbSpeed(g, mine) * hand; return e * (rnd() + rnd() + rnd() - 1.5) * 2; };
// how good it would be to leave the needle at l with these floors left. acc: how often the next one is right
function tbLeaves(g, l, h, mineLeft, theirs, acc, hand, shook){
  const all = (X, k) => { let lo = 1, hi = 0; for (const x of X){ lo = Math.min(lo, tbRisk(g, x, true, l, h, 7.5 * hand * k)); hi = Math.max(hi, tbRisk(g, x, false, l, h, 11 * hand * k)); } return [lo, hi]; }, a = all(theirs, shook ? 1.5 : 1), b = all(mineLeft, 1);
  return acc * a[0] + (1 - acc) * a[1] - .35 * (.75 * b[0] + .25 * b[1]);
}
// where to aim a floor in a battle, and how good that is
function tbAim(g, i, mine, acc, hand){
  const me = g.who, H = g.hands[me], f = H[i], h = g.h + f.w, hold = tbHolds(g, h), e = Math.max(.3, tbSpeed(g, mine) * hand); let best = {aim: 0, v: -9};
  for (let k = -TB.swing; k <= TB.swing; k++){ const l = tbLand(g, f, mine, null, k), p = tbTail((hold + .5 - Math.abs(l)) / e), v = -p + (1 - p) * (H.length === 1 ? 1 : tbLeaves(g, l, h, H.filter(x => x !== f), g.hands[1 - me], acc, hand, mine && f.pow === 'shake')); if (v > best.v) best = {aim: k, v}; }
  return best;
}
// which floor to pick from the hand of whoever is building. by: who is picking
function tbThink(g, by, acc, hand, fuzz, rnd){
  const mine = by === g.who; let best = 0, bs = -99; g.hands[g.who].forEach((f, i) => { const v = (mine ? 1 : -1) * tbAim(g, i, mine, acc, hand).v + (rnd() - .5) * fuzz; if (v > bs){ bs = v; best = i; } }); return best;
}
const tbLetGo = (aim, miss) => { let x = aim + miss; const S = TB.swing; if (x > S) x = 2 * S - x; if (x < -S) x = -2 * S - x; return Math.max(-S, Math.min(S, Math.round(x))); };   // past the end of the swing it's on its way back
/* Skyline: one turn for one of the others. b: {g, acc, hand, greed (how much they like tall floors)}; top: the tallest
   finished tower so far, which they have to beat */
function tbLobbyTurn(b, top, rnd){
  const g = b.g; if (g.over) return null; const H = g.hands[0], left = TB.turns - g.turn - 1, drop = (i, mine) => { const f = H[i], l = tbLand(g, f, mine, null, 0), aim = Math.max(-TB.swing, Math.min(TB.swing, -l)); return tbPlace(g, i, mine, rnd, tbLetGo(aim, tbMiss(g, mine, b.hand, rnd))); };
  if (rnd() >= b.acc) return drop(tbWindPick(g), false);
  const e = tbSpeed(g, true) * b.hand, R = H.map(f => tbRisk(g, f, true, g.lean, g.h, e)), worst = Math.max(...H.map(f => tbRisk(g, f, false, g.lean, g.h, e * 1.45))), stuck = Math.min(...R) > .35;
  if (tbCanRoof(g) && (left <= 0 || stuck || (g.h > top && left <= 3 && rnd() < (worst > .3 ? .8 : .25) / b.greed))){ tbRoof(g); return {roof: 1}; }
  let bi = 0, bs = -1e9; H.forEach((f, i) => { const l0 = tbLand(g, f, true, null, 0), l = Math.sign(l0) * Math.max(0, Math.abs(l0) - TB.swing), h = g.h + f.w, nx = Math.max(...H.filter(x => x !== f).map(x => tbRisk(g, x, false, l, h, e * 1.45))), v = f.w * b.greed - (R[i] + (1 - b.acc) * nx) * (h + 8) * .8; if (v > bs){ bs = v; bi = i; } });
  return drop(bi, true);
}
if (typeof module !== 'undefined') module.exports = {TB, TB_BLOCKS, tbNew, tbHolds, tbLand, tbDrops, tbPlace, tbNext, tbThink, tbLobbyTurn, tbRoof, tbCanRoof, tbWindPick, tbAim, tbMiss, tbLetGo, tbSpeed};
