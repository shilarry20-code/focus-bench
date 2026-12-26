/* ---------- Tower: the rules ----------
   Everything that decides whether the tower stands, with no drawing in it (js/gmtower.js draws). The plan is "Tower design"
   in the notes.
   The tower sways side to side under the crane. You let go of the next floor when it's in the right place: land it on the
   light side and the tower balances, land it on the heavy side and it leans further. The more it leans, the more it sways.
   Every turn starts with a question. Miss it and the tower sways harder and faster for that drop. Nothing has a clock on it.
   Battle: two builders, ONE tower; whoever brings it down loses. Climb (alone) and Skyline (a lobby of eight): twelve
   turns, and a tower only counts once its roof is on.
   Everything is measured in notches of the level; a floor is 20 notches wide. */
const TB = {turns: 12, base: 3, roof: 6, wins: 3, back: 3, lobby: 8, slip: 9, pull: 1, even: 1};
const TB_FLOORS = [['Studio flat', '🛏️', 0], ['Student digs', '🎒', 0], ['Family flat', '🧸', 0], ['Grandma’s parlor', '🪑', 0], ['Penthouse', '🛁', 0], ['Juice stand', '🧃', 1], ['Noodle bar', '🍜', 1], ['Bakery', '🥐', 1], ['Pizza kitchen', '🍕', 1], ['Fancy restaurant', '🍽️', 1], ['Tailor', '🧵', 2], ['Dentist', '🦷', 2], ['Newsroom', '📰', 2], ['Print shop', '🖨️', 2], ['Clock tower works', '🕰️', 2], ['Flower shop', '🌷', 3], ['Beehives', '🐝', 3], ['Greenhouse', '🪴', 3], ['Aviary', '🦜', 3], ['Whale tank', '🐋', 3], ['Arcade', '🕹️', 4], ['Dance studio', '💃', 4], ['Cinema', '🎬', 4], ['Bowling alley', '🎳', 4], ['Roller coaster', '🎢', 4], ['Cat hotel', '🐈', 5], ['Haunted hotel', '👻', 5], ['Wizard’s study', '🔮', 5], ['Meteorite museum', '☄️', 5], ['Dragon’s nest', '🐉', 5]].map(([n, ic, k]) => ({n, ic, kind: ['Homes', 'Food', 'Work', 'Nature', 'Fun', 'Odd'][k]}));
// where each tower of a match goes up
const TB_BLOCKS = [
  {n: 'Main Street', say: 'A nice flat lot to start on.'},
  {n: 'Harbor Row', say: 'The ground’s soft, so the building starts out leaning.', tilt: 2.5},
  {n: 'Windy Corner', say: 'The wind pushes the building over a little every time a floor goes up.', wind: .8},
  {n: 'Frost Lane', say: 'Everything’s iced over, so the building can’t lean as far.', ice: .7},
  {n: 'Market Square', say: 'The crane’s loose here, so the floor swings about as well.', loose: 1.6}];
const tbDir = rnd => rnd() < .5 ? -1 : 1;
function tbNew(rnd, block, solo, first){ const g = {solo, block, lean: (block.tilt || 0) * tbDir(rnd), wind: (block.wind || 0) * tbDir(rnd), floors: [], turn: 0, who: first || 0, push: [0, 0], over: null}; for (let i = 0; i < TB.base; i++) g.floors.push(tbFloor(g, rnd)); g.next = tbFloor(g, rnd); return g; }
const tbUp = g => g.floors.length - TB.base;   // floors added since the three it starts with
function tbFloor(g, rnd){ const no = g.floors.slice(-8).map(f => f.n); for (;;){ const f = TB_FLOORS[Math.floor(rnd() * TB_FLOORS.length)]; if (!no.includes(f.n)) return {...f}; } }
// how far it can lean with n floors on
const tbHolds = (g, n) => Math.max(3, 5.5 - (n == null ? tbUp(g) : n) * .12) + (g.solo ? .9 : 0) - (g.block.ice || 0);
/* the sway for one drop. r: where the top rests, a: how far it goes either side, w: how fast. ok: the question was answered right */
function tbSway(g, ok, lean){
  const n = Math.min(26, tbUp(g)), l = lean == null ? g.lean : lean; return {r: l * .5, a: (4.5 + n * .08 + Math.abs(l) * .3) * (ok ? 1 : 1.7), w: (2.4 + n * .03) * (ok ? 1 : 2.5) * (g.push[g.who] ? 1.3 : 1), loose: g.block.loose || 0};
}
const tbLean = (g, o) => g.lean + o * TB.pull + g.wind;   // and what the lean would be then
/* the floor (or the roof) comes down o from the middle. Returns {slip, fell, even, bonus} */
function tbDrop(g, o, ok, rnd, roof){
  const me = g.who, r = {}, f = g.next; g.turn++; g.push[me] = 0;
  if (Math.abs(o) > TB.slip){ r.slip = 1; g.lean += Math.sign(o) * 1.5; }   // misses the top and clips the side on its way down
  else { g.lean = tbLean(g, o); if (!roof){ g.floors.push({...f, o, by: me}); g.next = tbFloor(g, rnd); } r.even = Math.abs(g.lean) <= TB.even; }
  if (Math.abs(g.lean) > tbHolds(g)){ r.fell = 1; g.over = {win: g.solo ? -1 : 1 - me, fell: 1}; return r; }
  if (roof && !r.slip){ g.over = {win: 0, roof: 1}; return r; }
  if (r.even && ok && !roof){ r.bonus = 1; if (g.solo){ g.floors.push({...g.next, o: 0, by: me}); g.next = tbFloor(g, rnd); } else g.push[1 - me] = 1; }   // dead level: a free floor, or a harder one for them
  if (g.solo){ if (g.turn >= TB.turns) g.over = {win: -1, late: 1}; } else g.who = 1 - me;
  return r;
}
const tbCanRoof = g => g.solo && !g.over && g.floors.length >= TB.roof;

/* ---- how the others play ----
   hand: how steady they are, in seconds off (about .04 is sharp, .13 is sloppy). A drop is picked as the lean it's meant to end at */
const TB_Q = [-1.6, -.9, -.4, 0, .4, .9, 1.6], TB_QW = [.09, .15, .17, .18, .17, .15, .09];
// the phase of the sway to let go at so the lean ends up nearest to want, without slipping off
function tbPhase(g, s, want){ const o = Math.max(-TB.slip + 1.2, Math.min(TB.slip - 1.2, (want - g.lean - g.wind) / TB.pull)); return Math.asin(Math.max(-1, Math.min(1, (-o - s.r) / s.a))); }
const tbAt = (s, ph) => -(s.r + s.a * Math.sin(ph));
// the chance that drop goes wrong, and roughly where it leaves the lean
function tbRisk(g, s, ph, hand){ let bad = 0, l = 0; TB_Q.forEach((q, i) => { const o = tbAt(s, ph + s.w * hand * q), nl = tbLean(g, o); if (Math.abs(o) > TB.slip ? Math.abs(g.lean + Math.sign(o) * 1.5) > tbHolds(g) : Math.abs(nl) > tbHolds(g, tbUp(g) + 1)) bad += TB_QW[i]; l += TB_QW[i] * nl; }); return [bad, l]; }
// what a builder goes for. mean (0 to 1): how much they'd rather leave a mess than a level tower. Returns the phase
function tbPlan(g, ok, hand, mean){
  const s = tbSway(g, ok); let best = null; for (const want of g.solo ? [0] : [0, 1.2, -1.2, 2.2, -2.2, 3.2, -3.2]){
    const ph = tbPhase(g, s, want), [bad, l] = tbRisk(g, s, ph, hand); let v = -bad; if (!g.solo && mean){ const t = {...g, lean: l, who: 1 - g.who, floors: {length: g.floors.length + 1}}, s2 = tbSway(t, false); v += mean * (1 - bad) * tbRisk(t, s2, tbPhase(t, s2, 0), .08)[0]; } v -= Math.abs(want) * .002;
    if (!best || v > best.v) best = {v, ph}; } return best.ph;
}
const tbNoise = (hand, rnd) => hand * (rnd() + rnd() + rnd() - 1.5) * 2;
// one whole turn for someone else, with no crane to watch. b: {g, acc, hand, greed (floors they'd be happy with)}; top: the tallest finished tower
function tbTurn(b, top, rnd){
  const g = b.g; if (g.over) return null; const ok = rnd() < b.acc, left = TB.turns - g.turn - 1, n = g.floors.length, s = tbSway(g, ok), ph = tbPlan(g, ok, b.hand, 0), roof = ok && tbCanRoof(g) && (left <= 1 || (n > top && n >= b.greed && rnd() < .5) || (n > top && Math.abs(g.lean) > tbHolds(g) * .7));
  const loose = s.loose * (rnd() * 2 - 1) * .3; return {roof, ...tbDrop(g, tbAt(s, ph + s.w * tbNoise(b.hand, rnd)) + loose, ok, rnd, roof)};
}
if (typeof module !== 'undefined') module.exports = {TB, TB_BLOCKS, tbNew, tbHolds, tbSway, tbDrop, tbPlan, tbAt, tbNoise, tbTurn, tbCanRoof, tbPhase, tbUp};
