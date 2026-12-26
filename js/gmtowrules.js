/* ---------- Tower: the rules ----------
   Everything that decides whether a tower stands, with no drawing in it (js/gmtower.js draws). The plan is "Tower design" in
   the notes. No floor sits level: each one hangs out over one side, and you only choose which. The tower leans by all those
   pulls added up. It holds TW.lim of lean, less one for each size of crack. The richer finished tower wins the block. A storm comes every TW.every turns; both towers on the street go through the same ones. */
// near: whether neighbors like or hate each other (off until the basics are easy to follow). Everything counts in whole weights
const TW = {lim: 12, every: 6, roofAt: 6, wait: 3, near: false};
const TW_LIKES = {Homes: ['Food', 'Nature'], Food: ['Homes', 'Work'], Work: ['Food', 'Nature'], Nature: ['Homes', 'Work'], Fun: ['Odd'], Odd: ['Fun']};
const TW_HATES = {Homes: 'Fun', Food: 'Nature', Work: 'Odd', Nature: 'Food', Fun: 'Homes', Odd: 'Work'};
// w: how hard it pulls to its side, r: rent, out: how far it's drawn hanging out (in steps), c: how big a crack it leaves if it hits the tower, p: how often it's on a truck
const TW_TIERS = [{w: 2, r: 10, c: 1, p: .36, out: .6}, {w: 3, r: 16, c: 1, p: .22, out: 1}, {w: 3, r: 18, c: 1, p: .18, out: 1}, {w: 4, r: 28, c: 1, p: .15, out: 1.5}, {w: 6, r: 48, c: 2, p: .09, out: 2.1}];
// each kind: two light, a plain and a fancy medium, a heavy, a special
const TW_FLOORS = {
  Homes: [['Studio flat', '🛏️'], ['Student digs', '🎒'], ['Family flat', '🧸'], ['Artist’s loft', '🎨'], ['Grandma’s parlor', '🪑'], ['Penthouse', '🛁']],
  Food: [['Noodle bar', '🍜'], ['Juice stand', '🧃'], ['Bakery', '🥐'], ['Diner', '🍳'], ['Pizza kitchen', '🍕'], ['Revolving restaurant', '🍽️']],
  Work: [['Post office', '📮'], ['Tailor', '🧵'], ['Newsroom', '📰'], ['Dentist', '🦷'], ['Print shop', '🖨️'], ['Clock tower works', '🕰️']],
  Nature: [['Flower shop', '🌷'], ['Beehives', '🐝'], ['Greenhouse', '🪴'], ['Aviary', '🦜'], ['Koi pond', '🎏'], ['Whale tank', '🐋']],
  Fun: [['Arcade', '🕹️'], ['Dance studio', '💃'], ['Cinema', '🎬'], ['Karaoke bar', '🎤'], ['Bowling alley', '🎳'], ['Roller coaster', '🎢']],
  Odd: [['Lost and found', '🧤'], ['Cat hotel', '🐈'], ['Wizard’s study', '🔮'], ['Haunted hotel', '👻'], ['Meteorite museum', '☄️'], ['Dragon’s nest', '🐉']]};
const twPick = (a, rnd) => a[Math.floor(rnd() * a.length)];
function twFloor(rnd){
  let x = rnd(), t = 0; while (t < TW_TIERS.length - 1 && x >= TW_TIERS[t].p){ x -= TW_TIERS[t].p; t++; }
  const kind = twPick(Object.keys(TW_FLOORS), rnd), [n, ic] = TW_FLOORS[kind][t === 0 ? Math.floor(rnd() * 2) : t + 1];
  return {n, ic, kind, special: t === 4, ...TW_TIERS[t]};
}
// three trucks: never two the same, no special the tower already has, and nothing from its last six floors
function twOffer(rnd, t){
  const o = [], fl = t ? t.floors : [], no = new Set([...fl.filter(f => f.special), ...fl.slice(-6)].map(f => f.n));
  while (o.length < 3){ const f = twFloor(rnd); if (!no.has(f.n)){ no.add(f.n); o.push(f); } } return o;
}
const twNew = () => ({lean: 0, floors: [], cracks: [], rent: 0, stood: false, state: 'up'});
const twLimit = t => TW.lim - t.cracks.reduce((a, c) => a + c.sz, 0);
const twStorm = k => { const t = ['gale', 'quake', 'freeze'][k % 3]; return {t, s: t === 'gale' ? 7 + 2 * k : t === 'quake' ? Math.floor(8 + .5 * k) : 3 + Math.ceil(.5 * k)}; };
const twMood = (a, b) => !a || !TW.near ? 0 : TW_LIKES[a.kind].includes(b.kind) ? 1 : TW_HATES[a.kind] === b.kind ? -1 : 0;
const twTop = t => t.floors[t.floors.length - 1];
const twRent = (t, f) => Math.round(f.r * (1 + .25 * twMood(twTop(t), f)) * (1 + .25 * Math.floor(t.floors.length / 8)));
// where a storm takes the lean: one place for a gale, both ways for a quake, further the way it leans already for a freeze
function twReach(lean, st, dir){
  if (st.t === 'gale') return [lean + dir * st.s];
  if (st.t === 'quake'){ const a = Math.abs(lean) + st.s; return [-a, a]; }
  return [(lean < 0 ? -1 : 1) * (Math.abs(lean) + st.s)];
}
const twOverLimit = (lean, lim) => Math.abs(lean) > lim + 1e-9;
const twGrow = t => t.cracks.forEach(c => { c.sz = Math.min(2, c.sz + 1); });
function twAdd(t, f, pos){ const rent = twRent(t, f), mood = twMood(twTop(t), f); t.floors.push({...f, pos, rent, mood}); t.lean += f.w * pos; t.rent += rent; return rent; }
function twCrack(t, sz, q, rnd){ const c = {sz, wait: TW.wait + 1, q, at: t.floors.length ? Math.max(0, t.floors.length - 1 - Math.floor(rnd() * Math.min(4, t.floors.length))) : 0}; t.cracks.push(c); return c; }
const twWork = t => t.cracks.forEach(c => { if (c.wait > 0) c.wait--; });   // the end of a turn: scaffolding goes up
// the storm hits: a freeze opens the cracks first. Says how far it leaned and whether it held
function twHit(t, st, dir){
  if (st.t === 'freeze') twGrow(t);
  const to = twReach(t.lean, st, dir), held = !to.some(x => twOverLimit(x, twLimit(t))) && !twOverLimit(t.lean, twLimit(t));
  return {to, held};
}
function twRight(t){ t.stood = true; t.lean = Math.trunc(t.lean / 2); t.cracks.sort((a, b) => a.sz - b.sz); t.cracks.length = Math.floor(t.cracks.length / 2); t.cracks.forEach(c => { c.wait = Math.min(c.wait, 2); }); }

/* the rival: one turn at a time, by the same rules. b: {acc, roofAfter, nerve}; you: your tower */
function twRivalPlan(t, w, b, you){
  const st = twStorm(w.k), left = TW.every - w.turn % TW.every, lim = twLimit(t), ready = t.cracks.filter(c => c.wait <= 0);
  const sum = TW.lim - lim, worst = l => Math.max(...twReach(l, st, w.dir).map(Math.abs));
  const n = t.floors.length, want = you.state === 'done' ? t.rent > you.rent || w.k >= 6 : you.state === 'fell' ? true : w.k >= b.roofAfter;
  if (n >= TW.roofAt && want) return {do: 'roof'};
  if (ready.length && (sum >= 2 || (left <= 3 && worst(t.lean) > lim - 2 - (st.t === 'freeze' ? 2 : 0)))) return {do: 'mend', c: ready.sort((a, c) => c.sz - a.sz)[0]};
  let best = null;
  for (const f of b.offer) for (const p of [-1, 1]){
    const nl = t.lean + f.w * p, u = Math.max(0, 1 - (left - 1) / 6), goal = st.t === 'gale' ? -w.dir * st.s * .6 : 0;
    const room = left <= 4 ? lim - worst(nl) : lim - Math.abs(nl) - 3;
    const sc = twRent(t, f) / (1 + .25 * Math.floor(n / 8)) * b.acc * b.nerve - Math.abs(nl - goal * u) * (1.2 + 2 * u) - 25 * Math.max(0, 2 - room);
    if (!best || sc > best.sc) best = {do: 'build', f, p, sc};
  }
  return best;
}
// plays the plan out; says what happened
function twRivalTurn(t, w, b, you, rnd){
  if (t.state !== 'up') return null;
  const a = twRivalPlan(t, w, b, you), ok = rnd() < (a.do === 'mend' ? Math.min(.97, b.acc + .12) : b.acc);
  if (a.do === 'roof'){ if (ok) t.state = 'done'; else twCrack(t, 1, null, rnd); }
  else if (a.do === 'mend'){ if (ok) t.cracks.splice(t.cracks.indexOf(a.c), 1); else a.c.wait = TW.wait + 1; }
  else { if (ok) twAdd(t, a.f, a.p); else twCrack(t, a.f.c, null, rnd); b.offer = twOffer(rnd, t); }
  return {...a, ok};
}
if (typeof module !== 'undefined') module.exports = {TW, twOffer, twNew, twLimit, twStorm, twHit, twOverLimit, twGrow, twWork, twRight, twRivalTurn, TW_FLOORS, twReach, twAdd, twCrack, twRent};
