/* ---------- Tower: the rules ----------
   Everything that decides whether the tower stands, with no drawing in it (js/gmtower.js draws). The plan is "Tower design"
   in the notes.
   Every floor has a weight, 1 to 5: that's how many stories tall it is, how big it is, and how hard it pulls. You pick one,
   it swings on the crane, and you let go. It stays where it lands, and its weight pulls the tower to that side.
   Every turn starts with a question. Get it right and you pick your floor; miss it and someone else picks it for you and it
   swings faster. Nothing has a clock on it.
   Battle: two builders, ONE tower; whoever brings it down loses, and whoever uses
   up all their floors first wins. A floor that slides off goes back to its builder, and pushing
   the tower into the yellow costs them an extra floor, so it never pays to just get rid of them. Climb (alone) and Skyline (a lobby of eight): build
   for as long as you dare, but a tower only counts once its roof is on. Those two get harder much faster, since nothing else ends them.
   Everything sideways is measured in notches (8 pixels on screen), from the middle of the tower. */
const TB = {hand: 7, solo: 4, roof: 4, wins: 3, back: 3, lobby: 8, pull: .33, a: 11, w: 1.4, up: .03, fast: 3.2, wide: 1.25, yellow: .5, nerve: .04, w1: 2, up1: .12, fast1: 1.8, max1: 6.5, hold1: 8, tight1: .3, min1: 2.2};
const TB_FLOORS = [['Studio flat', '🛏️', 0], ['Student digs', '🎒', 0], ['Family flat', '🧸', 0], ['Grandma’s parlor', '🪑', 0], ['Penthouse', '🛁', 0], ['Juice stand', '🧃', 1], ['Noodle bar', '🍜', 1], ['Bakery', '🥐', 1], ['Pizza kitchen', '🍕', 1], ['Fancy restaurant', '🍽️', 1], ['Tailor', '🧵', 2], ['Dentist', '🦷', 2], ['Newsroom', '📰', 2], ['Print shop', '🖨️', 2], ['Clock tower works', '🕰️', 2], ['Flower shop', '🌷', 3], ['Beehives', '🐝', 3], ['Greenhouse', '🪴', 3], ['Aviary', '🦜', 3], ['Whale tank', '🐋', 3], ['Arcade', '🕹️', 4], ['Dance studio', '💃', 4], ['Cinema', '🎬', 4], ['Bowling alley', '🎳', 4], ['Roller coaster', '🎢', 4], ['Cat hotel', '🐈', 5], ['Haunted hotel', '👻', 5], ['Wizard’s study', '🔮', 5], ['Meteorite museum', '☄️', 5], ['Dragon’s nest', '🐉', 5]].map(([n, ic, k]) => ({n, ic, kind: ['Homes', 'Food', 'Work', 'Nature', 'Fun', 'Odd'][k]}));
// where each tower of a match goes up
const TB_BLOCKS = [
  {n: 'Main Street', say: 'A nice flat lot to start on.'},
  {n: 'Harbor Row', say: 'The ground’s soft, so the building starts out leaning.', tilt: 2.5},
  {n: 'Windy Corner', say: 'The wind pushes the building over a little every time a floor goes up.', wind: .8},
  {n: 'Frost Lane', say: 'Everything’s iced over, so the building can’t lean as far.', ice: 1},
  {n: 'Market Square', say: 'This crane’s an old one, and it swings faster.', quick: 1.3}];
const tbDir = rnd => rnd() < .5 ? -1 : 1, tbWide = f => 12.5 + (f.w - 1) * 2.75;   // how wide a floor is
const tbUp = g => g.floors.length - 1, tbTall = g => g.floors.reduce((n, f) => n + f.w, 0);   // floors added so far, and stories
function tbNew(rnd, block, solo, first){
  const g = {solo, block, lean: (block.tilt || 0) * tbDir(rnd), wind: (block.wind || 0) * tbDir(rnd), floors: [{n: 'Lobby', ic: '🛎️', kind: 'Homes', w: 5, o: 0}], turn: 0, who: first || 0, over: null, hands: [[], []]};
  for (const h of solo ? [0] : [0, 1]) while (g.hands[h].length < (solo ? TB.solo : TB.hand)) g.hands[h].push(tbFloor(g, h, rnd)); return g;
}
// a new floor for someone's hand: nothing they've just seen, and never more than two of a weight
function tbFloor(g, h, rnd){
  const no = [...g.floors.slice(-6), ...g.hands[0], ...g.hands[1]].map(f => f.n); let f, w; do f = TB_FLOORS[Math.floor(rnd() * TB_FLOORS.length)]; while (no.includes(f.n));
  let k = 0; do w = 1 + Math.floor(rnd() * 5); while (k++ < 20 && g.hands[h].filter(x => x.w === w).length > 1); return {...f, w};
}
const tbHolds = (g, n) => { n = n == null ? tbUp(g) : n; return g.solo ? Math.max(TB.min1, TB.hold1 - n * TB.tight1) : Math.max(3, 5.8 - n * .13) - (g.block.ice || 0); };   // how far it can lean
// the swing for one drop: a: how far either side, w: how fast. ok: the question was answered right
const tbSwing = (g, ok) => ({a: TB.a * (ok ? 1 : g.solo ? 1.1 : TB.wide), w: g.solo ? Math.min(TB.max1, TB.w1 * (1 + tbUp(g) * TB.up1) * (ok ? 1 : TB.fast1)) : TB.w * (1 + Math.min(.6, tbUp(g) * TB.up)) * (ok ? 1 : TB.fast) * (g.block.quick || 1)});
const tbAt = (s, ph) => s.a * Math.sin(ph);
const tbLean = (g, f, o) => g.lean + o * f.w * TB.pull + g.wind, tbSlips = (g, o) => { const t = g.floors[g.floors.length - 1]; return Math.abs(o - t.o) > tbWide(t) / 2; };   // slips: its middle has nothing under it
const tbSloppy = (g, was, l, n) => !g.solo && Math.abs(l) > tbHolds(g, n) * TB.yellow && Math.abs(l) > Math.abs(was) + .05;   // Battle: left it leaning into the yellow, and worse than they found it
const tbKnock = (g, f, o) => g.lean + Math.sign(o) * f.w * .35;
/* floor i (or the roof) comes down o from the middle. Returns {slip, fell} */
function tbDrop(g, i, o, rnd, roof){
  const me = g.who, r = {}, was = g.lean, f = roof ? {w: 1} : g.hands[me][i]; g.turn++;
  if (tbSlips(g, o)){ r.slip = 1; g.lean = tbKnock(g, f, o); } else { g.lean = tbLean(g, f, o); if (!roof) g.floors.push({...f, o, by: me}); }
  if (!roof && !r.slip){ g.hands[me].splice(i, 1); if (g.solo) g.hands[me].splice(i, 0, tbFloor(g, me, rnd)); }
  if (Math.abs(g.lean) > tbHolds(g)){ r.fell = 1; g.over = {win: g.solo ? -1 : 1 - me, fell: 1}; return r; }
  if (roof && !r.slip){ g.over = {win: 0, roof: 1}; return r; }
  if (tbSloppy(g, was, g.lean, tbUp(g))){ r.extra = tbFloor(g, me, rnd); g.hands[me].push(r.extra); }
  if (!g.solo && !g.hands[me].length){ g.over = {win: me, out: 1}; return r; }
  if (!g.solo) g.who = 1 - me;
  return r;
}
const tbCanRoof = g => g.solo && !g.over && g.floors.length >= TB.roof;

/* ---- how the others play ----
   hand: how steady they are, in seconds off (about .05 is sharp, .12 is sloppy) */
const TB_Q = [-1.6, -.9, -.4, 0, .4, .9, 1.6], TB_QW = [.09, .15, .17, .18, .17, .15, .09];
// letting go of f at that point of the swing: the chance it brings the tower down (a slip counts a little), and where it'd leave the lean
function tbRisk(g, f, s, ph, hand){ let bad = 0, l = 0; TB_Q.forEach((q, i) => { const o = tbAt(s, ph + s.w * hand * q), sl = tbSlips(g, o), nl = sl ? tbKnock(g, f, o) : tbLean(g, f, o); bad += TB_QW[i] * (Math.abs(nl) > tbHolds(g, tbUp(g) + (sl ? 0 : 1)) ? 1 : sl || tbSloppy(g, g.lean, nl, tbUp(g) + 1) ? .15 : 0); l += TB_QW[i] * Math.abs(nl); }); return {bad, l}; }
// the best moment to let go of f. Returns {ph, bad, l}
function tbAim(g, f, s, hand){ let b = null; for (let o = -10; o <= 10; o += .5){ const ph = Math.asin(o / s.a), r = tbRisk(g, f, s, ph, hand), v = r.bad * 10 + r.l * .25; if (!b || v < b.v) b = {ph, v, ...r}; } return b; }
// which floor a builder picks for themselves, and which they'd pick for someone who missed (hand: the hand that has to drop it)
function tbPick(g, s, hand, bold = .5){ let b = -1, v = -1e9; g.hands[g.who].forEach((f, i) => { const r = tbAim(g, f, s, hand), x = -r.bad * (g.solo ? 14 : 10) - r.l * .25 + f.w * (g.solo ? .35 * bold * 2 : .22); if (x > v){ v = x; b = i; } }); return b; }
function tbSpite(g, s, hand){ let b = -1, v = -1; g.hands[g.who].forEach((f, i) => { const r = tbAim(g, f, s, hand), x = r.bad * 10 + r.l * .25 + f.w * .01; if (x > v){ v = x; b = i; } }); return b; }
const tbNoise = (hand, rnd) => hand * (rnd() + rnd() + rnd() - 1.5) * 2;
// one whole turn for someone else, with no crane to watch. b: {g, acc, hand, bold (0 to 1: how much of a chance they'll take)}; top: the tallest finished tower
function tbTurn(b, top, rnd){
  const g = b.g; if (g.over) return null; const ok = rnd() < b.acc, s = tbSwing(g, ok); let i = ok ? tbPick(g, s, b.hand, b.bold) : tbSpite(g, s, b.hand), f = g.hands[0][i], a = tbAim(g, f, s, b.hand), roof = false;
  if (ok && tbCanRoof(g) && tbTall(g) > top){ const s2 = tbSwing(g, false), x = tbAim(g, g.hands[0][tbSpite(g, s2, b.hand)], s2, b.hand).bad; roof = b.acc * a.bad + (1 - b.acc) * x > TB.nerve + b.bold * TB.nerve * 2; }   // ahead of everyone finished: stop when going on looks too risky
  if (roof){ i = -1; f = {w: 1}; a = tbAim(g, f, s, b.hand); }
  return {roof, ...tbDrop(g, i, tbAt(s, a.ph + s.w * tbNoise(b.hand, rnd)), rnd, roof)};
}
if (typeof module !== 'undefined') module.exports = {TB, TB_BLOCKS, tbNew, tbHolds, tbSwing, tbDrop, tbAt, tbAim, tbPick, tbSpite, tbNoise, tbTurn, tbCanRoof, tbTall, tbLean, tbSlips};
