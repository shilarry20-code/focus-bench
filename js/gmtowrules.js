/* ---------- Tower: the rules ----------
   Everything that decides whether the tower stands, with no drawing in it (js/gmtower.js draws). The plan is "Tower design"
   in the notes.
   Every floor has a weight, 1 to 5: that's how big it is (a 1 is three stories tall, a 5 is seven) and how hard it pulls. You pick one,
   it swings on the crane, and you let go. It stays where it lands, and its weight pulls the tower to that side.
   Every turn starts with a question. Get it right and you pick your floor; miss it and someone else picks it for you and it
   swings faster. Nothing has a clock on it.
   Battle: two builders, ONE tower, once; whoever brings it down loses, and whoever uses
   up all their floors first wins. A floor that slides off goes back to its builder, and pushing
   the tower into the yellow costs them an extra floor, so it never pays to just get rid of them. Climb (alone) and Skyline (a lobby of eight): build
   for as long as you dare, but a tower only counts once its roof is on. Those two get harder much faster, since nothing else ends them.
   Everything sideways is measured in notches (8 pixels on screen), from the middle of the tower. */
const TB = {hand: 7, solo: 4, roof: 4, back: 3, lobby: 8, pull: .33, a: 11, w: 1.4, up: .03, fast: 3.2, wide: 1.25, yellow: .5, nerve: .04, w1: 2, up1: .12, fast1: 1.8, max1: 6.5, hold1: 8, tight1: .3, min1: 2.2};
// every kind of floor, by weight (1 to 5): a kind always weighs the same. [name, icon, sort]
const TB_FLOORS = [
  [['Flower shop', '🌷', 3], ['Juice stand', '🧃', 1], ['Tailor', '🧵', 2], ['Student digs', '🎒', 0], ['Beehives', '🐝', 3], ['Studio flat', '🛏️', 0]],
  [['Dentist', '🦷', 2], ['Wizard’s study', '🔮', 5], ['Cat hotel', '🐈', 5], ['Noodle bar', '🍜', 1], ['Grandma’s parlor', '🪑', 0], ['Bakery', '🥐', 1]],
  [['Fancy restaurant', '🍽️', 1], ['Newsroom', '📰', 2], ['Aviary', '🦜', 3], ['Dance studio', '💃', 4], ['Greenhouse', '🪴', 3], ['Family flat', '🧸', 0]],
  [['Pizza kitchen', '🍕', 1], ['Penthouse', '🛁', 0], ['Arcade', '🕹️', 4], ['Haunted hotel', '👻', 5], ['Meteorite museum', '☄️', 5], ['Print shop', '🖨️', 2]],
  [['Whale tank', '🐋', 3], ['Dragon’s nest', '🐉', 5], ['Bowling alley', '🎳', 4], ['Roller coaster', '🎢', 4], ['Cinema', '🎬', 4], ['Clock works', '🕰️', 2]]].flatMap((L, w) => L.map(([n, ic, k]) => ({n, ic, w: w + 1, kind: ['Homes', 'Food', 'Work', 'Nature', 'Fun', 'Odd'][k]})));
const tbHigh = f => f.w + 2, tbWide = f => tbHigh(f) * 3.43;   // how many stories a floor is, and how wide: they're all the same shape, and heavier ones are bigger
const tbUp = g => g.floors.length - 1, tbTall = g => g.floors.reduce((n, f) => n + tbHigh(f), 0) - (g.sunk || 0) + (g.bonus || 0);   // floors added so far, and stories
// o: what a story level changes (see js/gmtowworld.js): tune, pool, local, job, wind, soft, lean, start, fixed
function tbNew(rnd, solo, first, o){
  const g = {solo, slips: 0, maxr: 0, strikes: 0, lean: 0, floors: [{n: 'Lobby', ic: '🛎️', kind: 'Homes', w: 5, o: 0}], turn: 0, who: first || 0, over: null, hands: [[], []], ...o};
  if (g.start) g.floors.push(...g.start.map(f => ({...f}))); tbSky(g, rnd); if (g.fixed){ g.hands[0] = g.fixed.map(f => ({...f})); tbPlan(g, rnd); return g; }
  for (const h of solo ? [0] : [0, 1]) while (g.hands[h].length < (g.ferry || (solo ? TB.solo : TB.hand))) g.hands[h].push(tbFloor(g, h, rnd)); tbPlan(g, rnd); return g;
}
/* ferry: how many floors a boat brings. They've all got to be used before the next one comes, so the last is whatever's left */
function tbBoat(g, h, rnd){ while (g.hands[h].length < g.ferry) g.hands[h].push(tbFloor(g, h, rnd)); }
// a new floor for someone's hand: nothing they've just seen, and never more than two of a weight
function tbFloor(g, h, rnd){
  const want = g.job && tbNeeds(g).find(n => !g.hands[h].some(f => f.n === n)); if (want) return {...tbKind(want)};   // what the order needs is never missing for long
  if (g.ask && g.floors.length <= g.ask.at && !g.hands[h].some(f => f.kind === g.ask.kind)){ const A = [...(g.pool || TB_FLOORS), ...(g.local || [])].filter(f => f.kind === g.ask.kind); if (A.length) return {...A[Math.floor(rnd() * A.length)]}; }   // and there's always one of what the plan wants
  let k = 0, w; do w = 1 + Math.floor(rnd() * 5); while (k++ < 20 && g.hands[h].filter(x => x.w === w).length > 1);
  const held = [...g.hands[0], ...g.hands[1]].map(f => f.n), own = g.local && rnd() < .5 ? g.local.filter(f => f.w === w && !held.includes(f.n)) : [], L = own.length ? own : (g.pool || TB_FLOORS).filter(f => f.w === w), up = g.floors.slice(-6).map(f => f.n), A = L.filter(f => !held.includes(f.n) && !up.includes(f.n)), B = L.filter(f => !held.includes(f.n)), P = A.length ? A : B.length ? B : L; return {...P[Math.floor(rnd() * P.length)]};
}
const tbHolds = (g, n) => { n = n == null ? tbUp(g) : n; if (g.tune) return Math.max(TB.min1, g.tune.hold - n * g.tune.tight); return g.solo ? Math.max(TB.min1, TB.hold1 - n * TB.tight1) : Math.max(3, 5.8 - n * .13); };   // how far it can lean
// the swing for one drop: a: how far either side, w: how fast. ok: the question was answered right
const tbSwing = (g, ok) => { const s = tbSwing0(g, ok); if (g.beat){ s.w *= 1.15; s.beat = 1; } return s; };   // beat: the drums are playing, so it goes quick, quick, slow
const tbSwing0 = (g, ok) => g.tune ? {a: TB.a * (ok ? 1 : 1.1), w: Math.min(TB.max1, g.tune.w * (1 + tbUp(g) * g.tune.up) * (ok ? 1 : TB.fast1))} : ({a: TB.a * (ok ? 1 : g.solo ? 1.1 : TB.wide), w: g.solo ? Math.min(TB.max1, TB.w1 * (1 + tbUp(g) * TB.up1) * (ok ? 1 : TB.fast1)) : TB.w * (1 + Math.min(.6, tbUp(g) * TB.up)) * (ok ? 1 : TB.fast)});
const tbAt = (s, ph) => s.a * Math.sin(ph);
/* ice: it keeps going the way it was swinging once it's down: this far if it was let go at full speed in the middle, and not at all
   from the very end of a swing. tbLand: where it comes to rest */
const tbSkid = (g, ph) => g.ice ? g.ice * Math.cos(ph) : 0, tbLand = (g, s, ph) => tbAt(s, ph) + tbSkid(g, ph);
/* ledge: {side, room, tip}: there's a cliff on that side (1 right, -1 left). A floor that comes down further over than room hits
   the rock and is lost, and the ledge slopes, so the building tips away from the cliff after every floor */
const tbRock = (g, o) => !!g.ledge && o * g.ledge.side > g.ledge.room;
const tbLean = (g, f, o) => g.lean + o * f.w * TB.pull, tbSlips = (g, o) => { const t = g.floors[g.floors.length - 1]; return tbRock(g, o) || Math.abs(o - t.o) > tbWide(t) * (g.slim || 1) / 2; };   // slim: how narrow the houses are here, 1 is the usual   // slips: its middle has nothing under it
const tbSloppy = (g, was, l, n) => !g.solo && Math.abs(l) > tbHolds(g, n) * TB.yellow && Math.abs(l) > Math.abs(was) + .05;   // Battle: left it leaning into the yellow, and worse than they found it
const tbKnock = (g, f, o) => g.lean + (tbRock(g, o) ? -1 : 1) * Math.sign(o) * f.w * .35;
/* floor i (or the roof) comes down o from the middle. Returns {slip, fell} */
function tbDrop(g, i, o, rnd, roof){
  const me = g.who, r = {}, left = g.fixed, was = g.before = g.lean, f = roof ? {w: 1} : g.hands[me][i]; g.turn++;
  if (tbSlips(g, o)){ r.slip = 1; r.rock = tbRock(g, o); if (!me) g.slips++; g.lean = tbKnock(g, f, o); } else { g.lean = tbLean(g, f, o); if (!roof) { g.floors.push({...f, o, by: me}); if (g.feast && g.feast === f.kind){ g.bonus = (g.bonus || 0) + tbHigh(f); r.gold = tbHigh(f); g.floors[g.floors.length - 1].gold = 1; } } }
  if (!roof && !r.slip){ g.hands[me].splice(i, 1); if (g.ferry && !left){ if (!g.hands[me].length){ tbBoat(g, me, rnd); r.boat = 1; } else if (g.job && g.job.tall && tbTall(g) >= g.job.tall) for (const n of tbNeeds(g)) if (!g.hands[me].some(f => f.n === n)) g.hands[me].push({...tbKind(n)}); } /* once it's tall enough, what goes on top needn't wait for a boat */ else if (g.solo && !left) g.hands[me].splice(i, 0, tbFloor(g, me, rnd)); }
  if (Math.abs(g.lean) > tbHolds(g)){ r.fell = 1; g.over = {win: g.solo ? -1 : 1 - me, fell: 1}; return r; }
  if (roof && !r.slip){ g.over = {win: 0, roof: 1}; return r; }
  if (tbSloppy(g, was, g.lean, tbUp(g))){ r.extra = tbFloor(g, me, rnd); g.hands[me].push(r.extra); }
  if (!g.solo && !g.hands[me].length){ g.over = {win: me, out: 1}; return r; }
  if (!g.solo) g.who = 1 - me;
  return r;
}
const tbCanRoof = g => g.solo && !g.over && (g.job ? tbReady(g) : g.floors.length >= TB.roof);

/* ---- story jobs ----
   g.job: {tall, order, level, calm}. An order is a list of things that have to be true of the finished building:
   ['has', X], ['above', X, Y] (X somewhere over Y), ['on', X, Y] (X right on top of Y) and ['top', X] (X is the last floor).
   None of them can be spoiled for good: whatever's still needed keeps coming back to your hand */
const tbKind = n => TB_KINDS[n], TB_KINDS = Object.fromEntries(TB_FLOORS.map(f => [f.n, f]));
function tbMet(g, [k, X, Y]){
  const N = g.floors.map(f => f.n); if (k === 'has') return N.includes(X); if (k === 'top') return N[N.length - 1] === X;
  return N.some((n, i) => n === Y && (k === 'on' ? N[i + 1] === X : N.slice(i + 1).includes(X)));
}
function tbNeeds(g){
  const out = [], N = g.floors.map(f => f.n); for (const c of g.job.order || []) if (!tbMet(g, c)){ const [k, X, Y] = c; if (Y && (k === 'on' ? N[N.length - 1] !== Y : !N.includes(Y))) out.push(Y); out.push(X); } return [...new Set(out)];
}
const tbReady = g => tbTall(g) >= (g.job.tall || 0) && (g.job.order || []).every(c => tbMet(g, c)) && (g.job.level == null || Math.abs(g.lean) <= g.job.level) && (!g.fixed || !g.hands[0].length);
const TB_EDGE = .6, tbRatio = g => Math.abs(g.lean) / tbHolds(g);   // in the story, past this much of what it can take is the yellow
/* What the place does to the tower after a floor lands. wind: {every, f}: a gust every so many floors, and you always know the
   next one. soft: the ground gives on whichever side it's leaning */
function tbGust(g, rnd){ const w = g.wind; g.windN = (g.windN || 0) + 1; g.gust = g.windN % w.every ? null : {d: rnd() < .5 ? -1 : 1, f: w.f * (.8 + rnd() * .4)}; }
/* snow: {every, f}: it weighs f and lands on the top floor, so it pulls toward whichever side that floor sticks out (o: how far) */
/* sink: {every}: the building goes down into the ground, and the heavier the floor that just landed, the further. What's under the
   street doesn't count toward its height any more */
const tbSinks = f => Math.ceil(f.w / 2);
/* fest: {every}: a festival turn, when one kind of floor counts for twice its stories. You know a turn ahead that it's coming, and it's
   always a kind you're holding */
/* fog: {every}: it comes down over the top of the building and the balance bar for one turn, and you know a turn ahead */
function tbSky(g, rnd){ if (g.fest){ g.festN = (g.festN || 0) + 1; const H = g.hands[0]; g.feast = !(g.festN % g.fest.every) && H.length ? H[Math.floor(rnd() * H.length)].kind : null; g.festNext = !((g.festN + 1) % g.fest.every); } if (g.fog){ g.fogN = (g.fogN || 0) + 1; g.mist = !(g.fogN % g.fog.every); g.fogNext = !((g.fogN + 1) % g.fog.every); } if (g.drum){ g.drumN = (g.drumN || 0) + 1; g.beat = !(g.drumN % g.drum.every); } if (g.sink){ g.sinkN = (g.sinkN || 0) + 1; g.down = !(g.sinkN % g.sink.every); } if (g.wind) tbGust(g, rnd); if (g.snow){ g.snowN = (g.snowN || 0) + 1; g.flakes = g.snowN % g.snow.every ? null : {f: g.snow.f}; } }
const tbAfter = (g, l, o) => l - (g.ledge ? g.ledge.side * g.ledge.tip : 0) + (g.flakes ? (o || 0) * g.flakes.f * TB.pull : 0) + (g.gust ? g.gust.d * g.gust.f : 0) + (g.soft && Math.abs(l) > .3 ? Math.sign(l) * g.soft : 0);
/* picky: {every: how many times they'll put up with it}: two floors of the same kind in a row (Homes, Food...) gets a complaint,
   and one too many loses you the job */
const tbSame = (g, f) => !!g.picky && !!f && f.kind === g.floors[g.floors.length - 1].kind;
/* plan: {every}: every so many floors, the building plan says what kind has to go in. ask: {at, kind}: which floor that is, and you
   always know the next one, so you can keep one back. The wrong kind gets sent away again and the turn's gone */
const tbDue = g => !!g.ask && g.floors.length === g.ask.at, tbOff = (g, f) => tbDue(g) && !!f && f.kind !== g.ask.kind;
function tbPlan(g, rnd){
  if (!g.plan) return; const H = g.hands[0], any = () => H[Math.floor(rnd() * H.length)].kind; if (!H.length){ g.ask = null; return; }
  if (!g.ask || g.floors.length > g.ask.at) g.ask = g.fixed && H.length < g.plan.every ? null : {at: g.floors.length - 1 + g.plan.every, kind: any()}; else if ((g.fixed || tbDue(g)) && !H.some(f => f.kind === g.ask.kind)) g.ask.kind = any();
}
function tbTwist(g, rnd){
  const r = {}; if (g.over) return r;
  if (g.ask && g.floors.length - 1 === g.ask.at){ const f = g.floors[g.ask.at]; if (f.kind === g.ask.kind) r.pass = 1; else { r.back = f; r.kind = g.ask.kind; g.floors.pop(); g.lean = g.before; g.sent = (g.sent || 0) + 1; if (g.fixed) g.hands[0].push({...tbKind(f.n)}); tbSky(g, rnd); tbPlan(g, rnd); return r; } }
  if (g.picky && g.floors.length > (g.seenUp || 1)){ const F = g.floors, k = F[F.length - 1].kind; if (k === F[F.length - 2].kind){ r.fuss = g.fuss = (g.fuss || 0) + 1; r.kind = k; if (g.fuss > g.picky.every){ g.over = {win: -1, quit: 1, fussy: 1}; return r; } } } g.seenUp = g.floors.length; const was = g.lean; g.maxr = Math.max(g.maxr, tbRatio(g)); const tp = g.floors[g.floors.length - 1]; g.lean = tbAfter(g, g.lean, tp.o); r.gust = g.gust; if (g.flakes){ r.snow = 1; tp.snow = 1; } r.moved = g.lean - was; if (g.down){ r.sunk = tbSinks(tp); g.sunk = (g.sunk || 0) + r.sunk; } tbSky(g, rnd); tbPlan(g, rnd);
  if (Math.abs(g.lean) > tbHolds(g)){ r.fell = 1; g.over = {win: -1, fell: 1}; return r; }
  g.maxr = Math.max(g.maxr, tbRatio(g)); if (g.job && g.job.calm != null && tbRatio(g) > TB_EDGE){ r.strike = ++g.strikes; if (g.strikes > g.job.calm) g.over = {win: -1, quit: 1}; } return r;
}

/* ---- how the others play ----
   hand: how steady they are, in seconds off (about .05 is sharp, .12 is sloppy) */
const TB_Q = [-1.6, -.9, -.4, 0, .4, .9, 1.6], TB_QW = [.09, .15, .17, .18, .17, .15, .09];
// letting go of f at that point of the swing: the chance it brings the tower down (a slip counts a little), and where it'd leave the lean
function tbRisk(g, f, s, ph, hand){ let bad = 0, l = 0; TB_Q.forEach((q, i) => { const o = tbLand(g, s, ph + s.w * hand * q), sl = tbSlips(g, o), nl0 = sl ? tbKnock(g, f, o) : tbLean(g, f, o); let nl = nl0; if (g.gust || g.soft || g.flakes || g.ledge) nl = tbAfter(g, nl, sl ? g.floors[g.floors.length - 1].o : o); bad += TB_QW[i] * (Math.abs(nl) > tbHolds(g, tbUp(g) + (sl ? 0 : 1)) ? 1 : sl || tbSloppy(g, g.lean, nl, tbUp(g) + 1) ? .15 : 0); l += TB_QW[i] * Math.abs(nl); }); return {bad, l}; }
// the best moment to let go of f. Returns {ph, bad, l}
function tbAim(g, f, s, hand){ let b = null; for (let o = -10; o <= 10; o += .5){ const ph = Math.asin(o / s.a), r = tbRisk(g, f, s, ph, hand), v = r.bad * 10 + r.l * .25; if (!b || v < b.v) b = {ph, v, ...r}; } return b; }
// which floor a builder picks for themselves, and which they'd pick for someone who missed (hand: the hand that has to drop it)
function tbPick(g, s, hand, bold = .5){ let b = -1, v = -1e9; g.hands[g.who].forEach((f, i) => { const r = tbAim(g, f, s, hand), x = (tbSame(g, f) ? -3 : 0) + (!g.ask || f.kind !== g.ask.kind ? (tbDue(g) ? -9 : 0) : tbDue(g) || g.hands[g.who].filter(y => y.kind === f.kind).length > 1 ? 0 : -1.5) + (g.feast && g.feast === f.kind ? tbHigh(f) * .25 : 0) - r.bad * (g.solo ? 14 : 10) - r.l * .25 + f.w * (g.solo ? .35 * bold * 2 : .22); if (x > v){ v = x; b = i; } }); return b; }
function tbSpite(g, s, hand){ let b = -1, v = -1; g.hands[g.who].forEach((f, i) => { const r = tbAim(g, f, s, hand), x = r.bad * 10 + r.l * .25 + f.w * .01; if (x > v){ v = x; b = i; } }); return b; }
const tbSee = (g, hand) => g.mist ? hand * 1.6 : hand;   // how much worse everyone is when they can't see
const tbNoise = (hand, rnd) => hand * (rnd() + rnd() + rnd() - 1.5) * 2;
// one whole turn for someone else, with no crane to watch. b: {g, acc, hand, bold (0 to 1: how much of a chance they'll take)}; top: the tallest finished tower
function tbTurn(b, top, rnd){
  const g = b.g; if (g.over) return null; const ok = rnd() < b.acc, s = tbSwing(g, ok); let i = ok ? tbPick(g, s, b.hand, b.bold) : tbSpite(g, s, b.hand), f = g.hands[0][i], a = tbAim(g, f, s, b.hand), roof = false;
  if (g.job) roof = ok && tbCanRoof(g); else if (ok && tbCanRoof(g) && tbTall(g) > top){ const s2 = tbSwing(g, false), x = tbAim(g, g.hands[0][tbSpite(g, s2, b.hand)], s2, b.hand).bad; roof = b.acc * a.bad + (1 - b.acc) * x > TB.nerve + b.bold * TB.nerve * 2; }   // ahead of everyone finished: stop when going on looks too risky
  if (roof){ i = -1; f = {w: 1}; a = tbAim(g, f, s, b.hand); }
  const r = tbDrop(g, i, tbLand(g, s, a.ph + s.w * tbNoise(tbSee(g, b.hand), rnd)), rnd, roof); if (g.job && !g.over) tbTwist(g, rnd); return {roof, ...r};
}
if (typeof module !== 'undefined') module.exports = {TB, tbLand, tbSkid, tbDue, tbOff, tbPlan, tbSame, tbSee, tbRock, tbSinks, tbNew, tbHolds, tbSwing, tbDrop, tbAt, tbAim, tbPick, tbSpite, tbNoise, tbTurn, tbCanRoof, tbTall, tbHigh, tbLean, tbSlips, tbTwist, tbNeeds, tbMet, tbReady, tbRatio, TB_FLOORS, TB_KINDS, TB_EDGE};
