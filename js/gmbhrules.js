/* ---------- Board game: Grand hotel, the rules ----------
   No drawing in here. The whole game runs through an `io` object, so the same rules drive the real screen and the
   balance test (tools/hotel-sim.mjs).
   A round: everyone in turn answers a question, rolls the regular die (right) or the half die (wrong), moves, and does
   what the space says. Then all four play a mini game. Richest when the season ends wins (cash + what your rooms are worth).
   Money is the same for everyone: a right answer never changes prices or rent, only the die and the mini game prize. */
const BH_FULL = [1, 2, 3, 4, 5, 6], BH_HALF = [1, 1, 1, 2, 2, 3];
const BH_START = 400, BH_PAYDAY = 120, BH_TIP = 50, BH_BILL = 60, BH_MAXLV = 3, BH_RUSH = 3, BH_BONUS = 1.5;
const BH_PRIZE = [150, 80, 40, 0], BH_TEAM = 110, BH_CABLE = 40, BH_FERRY = 40, BH_BUS = 14, BH_BUSCUT = .35;
const BH_RENT = [.5, 1, 1.7, 2.6];            // rent as a share of the building's price, by level
const BH_WINGS = {
  drive: {name: 'The drive', col: '#8a9099'}, garden: {name: 'The gardens', col: '#5b9a3c'}, old: {name: 'The old wing', col: '#9a6a3a'}, cliff: {name: 'The cliff top', col: '#5a6fc0'},
  hotel: {name: 'The main hotel', col: '#c04f7c'}, pool: {name: 'The pool', col: '#1fa79a'}, harbor: {name: 'The harbor', col: '#2b7fb8'}, prom: {name: 'The promenade', col: '#d9793a'}, beach: {name: 'The beach', col: '#d8b13a'}};
// buildings: each has two or so spaces out front, and landing on any of them counts. s = which side of the path it's on
const BH_B = {
  gate: {n: 'Gatehouse', w: 'drive', p: 110, s: 'u'}, stable: {n: 'Old stables', w: 'drive', p: 130, s: 'u'},
  rose: {n: 'Rose cottage', w: 'garden', p: 160, s: 'l'}, fern: {n: 'Fern cottage', w: 'garden', p: 170, s: 'u'}, maze: {n: 'Maze lodge', w: 'garden', p: 190, s: 'r'},
  clock: {n: 'Clock rooms', w: 'old', p: 210, s: 'u'}, lib: {n: 'Library rooms', w: 'old', p: 220, s: 'u'}, obs: {n: 'Observatory', w: 'cliff', p: 300, s: 'u'}, cliff: {n: 'Cliff house', w: 'cliff', p: 320, s: 'u'},
  ball: {n: 'Ballroom suites', w: 'hotel', p: 260, s: 'l'}, royal: {n: 'Royal suite', w: 'hotel', p: 280, s: 'u'}, cab: {n: 'Cabanas', w: 'pool', p: 230, s: 'u'}, slidehouse: {n: 'Pool house', w: 'pool', p: 240, s: 'r'},
  harbor: {n: 'Harbor house', w: 'harbor', p: 170, s: 'd'}, light: {n: 'Lighthouse', w: 'harbor', p: 340, s: 'u'}, promr: {n: 'Promenade rooms', w: 'prom', p: 190, s: 'u'}, band: {n: 'Bandstand rooms', w: 'prom', p: 200, s: 'u'},
  hut: {n: 'Beach huts', w: 'beach', p: 180, s: 'd'}, surf: {n: 'Surf shack', w: 'beach', p: 180, s: 'd'}};
const BH_TN = {desk: 'Front desk', tips: 'Tip jar', bill: 'Something’s broken', bell: 'Service bell', shop: 'Gift shop', duel: 'Race for the bell', fountain: 'Wishing fountain', chest: 'Lost property', cable: 'Cable car', tide: 'Tide bell', honk: 'Bus stop', slide: 'Loose rocks'};
// the map: junctions by name, and paths of spaces between them. Coordinates are in a 3700 x 2400 world.
const BH_J = {L: [1700, 1610, 'desk', 'drive'], C: [1290, 1610, 'cable', 'drive'], W: [860, 1570, 'shop', 'drive'], GF: [600, 1330, 'tips', 'garden'], N1: [1120, 640, 'desk', 'old'], N2: [2020, 570, 'shop', 'old'], T: [2480, 340, 'tips', 'cliff'],
  E1: [2660, 1060, 'tips', 'pool'], H: [2740, 1810, 'desk', 'harbor'], S: [2510, 1870, 'tips', 'prom'], B: [1700, 1865, 'bell', 'prom']};
const BH_PATHS = [
  ['L', 'C', 'drive', [], 'gate gate'], ['C', 'W', 'drive', [], 'stable stable'], ['W', 'GF', 'garden', [], 'honk tips'],
  ['GF', 'N1', 'garden', [[540, 1000], [770, 730]], 'rose rose tips duel fern fern bell'], ['GF', 'N1', 'garden', [[870, 1190], [910, 900]], 'tips maze maze fountain chest', 'maze'],
  ['N1', 'N2', 'old', [[1500, 560]], 'clock clock tips lib lib bill'], ['N2', 'T', 'cliff', [[2280, 400]], 'tips obs obs'], ['T', 'E1', 'cliff', [[2950, 350], [3190, 630], [3000, 900]], 'slide cliff cliff chest bill duel tips chest bell'],
  ['N2', 'E1', 'old', [[2330, 830]], 'tips bell duel tips bill'], ['L', 'E1', 'hotel', [[1700, 1290], [2240, 1200]], 'tips ball ball duel royal royal shop bill'],
  ['E1', 'H', 'pool', [[2990, 1180], [3020, 1470], [2800, 1650]], 'cab cab tips bell slidehouse slidehouse tips'], ['H', 'S', 'harbor', [], 'harbor'],
  ['H', 'S', 'harbor', [[3250, 2010], [3330, 1850], [3500, 1850], [3560, 2000], [3420, 2120], [3270, 2110]], 'chest light light chest shop chest', 'island'],
  ['S', 'B', 'prom', [[1850, 1880]], 'promr promr bill band band tips'], ['S', 'B', 'beach', [[2420, 2100], [1480, 2110], [1400, 1990]], 'chest hut hut tide chest duel surf surf chest tips', 'beach'], ['B', 'L', 'drive', [], 'tips']];
const BH_XY = [], BH_SP = [], BH_ID = {}, BH_SEG = {};
for (const k in BH_J){ const [x, y, t, a] = BH_J[k]; BH_ID[k] = BH_SP.length; BH_XY.push([x, y]); BH_SP.push({t, n: BH_TN[t], a, to: []}); }
BH_PATHS.forEach(([f, t, a, mid, toks, seg]) => {
  const isl = seg === 'island', pts = isl ? mid : [BH_XY[BH_ID[f]], ...mid, BH_XY[BH_ID[t]]], L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const tk = toks.split(' '), n = tk.length; let prev = BH_ID[f];
  tk.forEach((x, j) => { const d = L[L.length - 1] * (isl ? j / (n - 1) : (j + 1) / (n + 1)), k = Math.max(1, L.findIndex(l => l >= d - .01)), u = (d - L[k - 1]) / (L[k] - L[k - 1]); const i = BH_SP.length;
    BH_XY.push([pts[k - 1][0] + (pts[k][0] - pts[k - 1][0]) * u, pts[k - 1][1] + (pts[k][1] - pts[k - 1][1]) * u]); BH_SP.push(BH_B[x] ? {t: 'room', b: x, n: BH_B[x].n, a, to: [], seg} : {t: x, n: BH_TN[x], a, to: [], seg}); BH_SP[prev].to.push(i); prev = i; (BH_SEG[seg || f + t] = BH_SEG[seg || f + t] || []).push(i); });
  BH_SP[prev].to.push(BH_ID[t]); });
BH_SP[BH_ID.C].to.push(BH_ID.T);                                    // the cable car
const BH_ISLE = BH_SEG.island[0], BH_SAND = BH_SEG.beach[0];
// the tour bus keeps to the road
const BH_ROAD = (() => { const r = [], g = BH_SEG, J = BH_ID; return r.concat(J.L, g.LC, J.C, g.CW, J.W, g.WGF, J.GF, g.GFN1, J.N1, g.N1N2, J.N2, g.N2E1, J.E1, g.E1H, J.H, g.HS, J.S, g.SB, J.B, g.BL); })();
// which ways are open right now, and what they cost
const bhCost = (from, to) => from === BH_ID.C && to === BH_ID.T ? BH_CABLE : to === BH_ISLE ? BH_FERRY : 0;
const bhWays = (G, k) => { const p = G.ps[k]; return BH_SP[p.at].to.filter(t => !(t === BH_SAND && G.tide) && !(t === BH_ISLE && !G.ferry) && p.cash >= bhCost(p.at, t)); };
const BH_ITEMS = {
  pick: {n: 'Weighted die', cost: 90, d: 'Choose which side your die lands on.'},
  key: {n: 'Master key', cost: 80, d: 'Pay no rent this turn.'},
  swap: {n: 'Room mix-up', cost: 100, d: 'Trade places with another player.'},
  sign: {n: 'Wet floor sign', cost: 50, d: 'Put it on a space. The next other player to reach it has to stop there.'},
  invoice: {n: 'Room service bill', cost: 110, d: 'Every other player pays you $50.'}};

const bhRoomWorth = (G, b) => Math.round(BH_B[b].p * (1 + .6 * G.rooms[b].lv));
const bhUpCost = b => Math.round(BH_B[b].p * .6 / 10) * 10;
const bhWing = (G, b) => Object.keys(BH_B).every(k => BH_B[k].w !== BH_B[b].w || G.rooms[k].o === G.rooms[b].o);
const bhRent = (G, b) => { const o = G.rooms[b]; return Math.round(BH_B[b].p * BH_RENT[o.lv] * (o.o >= 0 && bhWing(G, b) ? 1.5 : 1) * (o.star ? 2 : 1) * (G.rush ? 2 : 1) / 5) * 5; };
const bhBuyout = (G, b) => bhRoomWorth(G, b) * 2;
const bhOwned = (G, k) => Object.keys(BH_B).filter(b => G.rooms[b].o === k);
const bhWorth = (G, k) => G.ps[k].cash + bhOwned(G, k).reduce((a, i) => a + bhRoomWorth(G, i), 0);
const bhRank = G => G.ps.map((p, k) => k).sort((a, b) => bhWorth(G, b) - bhWorth(G, a) || G.ps[b].cash - G.ps[a].cash);

function bhNew(ps, rounds, rnd){
  const order = ps.map((p, k) => k); for (let i = order.length - 1; i > 0; i--){ const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  return {ps: ps.map(p => ({...p, cash: BH_START, at: BH_ID.L, items: [], right: 0, asked: 0, paid: 0, got: 0, minis: 0})), rooms: Object.fromEntries(Object.keys(BH_B).map(b => [b, {o: -1, lv: 0, star: false}])), tide: false, tideIn: 3, ferry: true, bus: 20,
    signs: {}, pot: 100, round: 1, rounds, rush: false, order, rnd, turn: order[0], lastMini: '', hist: []};
}

// which mini game belongs to which part of the resort
const BH_MINIAT = {drive: 'bags', garden: 'spray', old: 'pillow', cliff: 'pillow', hotel: 'floor', pool: 'raft', harbor: 'raft', prom: 'sun', beach: 'sun'};

async function bhPlay(G, io){
  const R = G.rnd, pick = a => a[Math.floor(R() * a.length)], P = k => G.ps[k];
  const others = k => G.ps.map((p, j) => j).filter(j => j !== k);
  // take money; rooms go back to the hotel for half if the cash runs out. Nobody is ever knocked out.
  async function pay(k, amt, to){
    const p = P(k); let sold = [];
    while (p.cash < amt){ const mine = bhOwned(G, k).sort((a, b) => bhRoomWorth(G, a) - bhRoomWorth(G, b)); if (!mine.length) break;
      const i = mine.find(j => p.cash + bhRoomWorth(G, j) / 2 >= amt) ?? mine[mine.length - 1]; p.cash += Math.round(bhRoomWorth(G, i) / 2); G.rooms[i] = {o: -1, lv: 0, star: false}; sold.push(i); }
    const a = Math.min(p.cash, amt); p.cash -= a; if (to === 'pot') G.pot += a; else if (to != null){ P(to).cash += a; }
    if (sold.length) await io.say(k, 'sold', {rooms: sold}); await io.money(k, -a, to); return a;
  }
  const gain = async (k, a) => { P(k).cash += a; await io.money(k, a); };
  const answer = async (k, why) => { const p = P(k), ok = p.me ? await io.ask(why) : R() < p.acc; p.asked++; if (ok) p.right++; await io.answered(k, ok, why); return ok; };

  async function shop(k){
    const p = P(k), all = Object.keys(BH_ITEMS), stock = []; while (stock.length < 3){ const x = pick(all); if (!stock.includes(x)) stock.push(x); }
    let id = null;
    if (p.me) id = await io.shop(stock, p.items.length >= 3);
    else if (p.items.length < 2 && p.cash > 220 && R() < .7) id = pick(stock.filter(x => BH_ITEMS[x].cost < p.cash - 120)) || null;
    if (id){ p.cash -= BH_ITEMS[id].cost; p.items.push(id); await io.say(k, 'bought-item', {id}); await io.money(k, -BH_ITEMS[id].cost); } else await io.say(k, 'no-item', {});
  }
  async function bell(k){
    const p = P(k), mine = bhOwned(G, k), ev = pick(['wedding', 'inspect', 'drill', 'luggage', 'star', 'paint', 'mixup', 'birthday']);
    if (ev === 'wedding'){ const a = Math.max(60, mine.length * 45); await io.event(k, ev, {a}); await gain(k, a); }
    else if (ev === 'inspect'){ const t = bhRank(G)[0]; await io.event(k, ev, {t}); await pay(t, 100, 'pot'); }
    else if (ev === 'drill'){ await io.event(k, ev, {}); G.ps.forEach(q => { q.at = BH_ID.L; }); await io.teleport(); }
    else if (ev === 'luggage'){ const id = pick(Object.keys(BH_ITEMS)); await io.event(k, ev, {id}); if (p.items.length < 3) p.items.push(id); else await gain(k, BH_ITEMS[id].cost); }
    else if (ev === 'star'){ const own = Object.keys(BH_B).filter(b => G.rooms[b].o >= 0 && !G.rooms[b].star); if (!own.length){ await io.event(k, 'wedding', {a: 60}); return gain(k, 60); } const i = pick(own); G.rooms[i].star = true; await io.event(k, ev, {i}); }
    else if (ev === 'paint'){ const up = mine.filter(i => G.rooms[i].lv < BH_MAXLV); if (!up.length){ await io.event(k, 'wedding', {a: 60}); return gain(k, 60); } const i = pick(up); G.rooms[i].lv++; await io.event(k, ev, {i}); }
    else if (ev === 'mixup'){ const t = pick(others(k)); await io.event(k, ev, {t}); const a = p.at; p.at = P(t).at; P(t).at = a; await io.teleport(); }
    else { await io.event(k, ev, {}); for (const j of others(k)) await pay(j, 30, k); }
  }
  async function duel(k){
    const p = P(k), foes = others(k); let t, bet;
    const cap = j => Math.min(p.cash, P(j).cash);
    if (!foes.some(j => cap(j) >= 20)) { await io.say(k, 'no-duel', {}); return; }
    if (p.me) ({t, bet} = await io.duelPick(foes)); else { t = foes.filter(j => cap(j) >= 20).sort((a, b) => P(b).cash - P(a).cash)[R() < .6 ? 0 : Math.floor(R() * foes.filter(j => cap(j) >= 20).length)]; bet = Math.min(cap(t), pick([50, 100, 150])); }
    if (t == null) return;
    await io.say(k, 'duel', {t, bet}); const w = await io.duel(k, t), l = w === k ? t : k; await io.say(w, 'duel-won', {l, bet}); await pay(l, bet, w);
  }
  async function land(k, free){
    const p = P(k), sp = BH_SP[p.at], i = sp.b, s = i ? BH_B[i] : sp;
    if (s.t === 'desk' || s.t === 'cable') return;
    if (s.t === 'chest'){ const a = pick([40, 60, 80, 120, 200]); await io.say(k, 'chest', {a}); return gain(k, a); }
    if (s.t === 'tide'){ await io.say(k, 'tide', {}); return tide(); }
    if (s.t === 'honk'){ await io.say(k, 'honk', {}); return bus(k); }
    if (s.t === 'slide'){ await io.say(k, 'slide', {}); G.ps.forEach(q => { if (BH_SP[q.at].a === 'cliff') q.at = BH_ID.E1; }); return io.teleport('slide'); }
    if (s.t === 'tips'){ const a = BH_TIP * (G.rush ? 2 : 1); await io.say(k, 'tips', {a}); return gain(k, a); }
    if (s.t === 'bill'){ await io.say(k, 'bill', {a: BH_BILL}); return pay(k, BH_BILL, 'pot'); }
    if (s.t === 'fountain'){ const a = G.pot; G.pot = 50; await io.say(k, 'pot', {a}); return gain(k, a); }
    if (s.t === 'shop') return shop(k);
    if (s.t === 'bell') return bell(k);
    if (s.t === 'duel') return duel(k);
    const o = G.rooms[i];
    if (o.o < 0){
      if (p.cash < s.p) return io.say(k, 'poor', {i});
      const yes = p.me ? await io.offer('buy', i, s.p) : p.cash - s.p >= (G.round > G.rounds - 2 ? 0 : 40);
      if (!yes) return io.say(k, 'pass', {i}); p.cash -= s.p; o.o = k; await io.say(k, 'buy', {i}); return io.money(k, -s.p);
    }
    if (o.o === k){
      const c = bhUpCost(i); if (o.lv >= BH_MAXLV) return io.say(k, 'own', {i}); if (p.cash < c) return io.say(k, 'poor', {i});
      const yes = p.me ? await io.offer('up', i, c) : p.cash - c >= 90; if (!yes) return io.say(k, 'own', {i});
      p.cash -= c; o.lv++; await io.say(k, 'up', {i}); return io.money(k, -c);
    }
    const owner = o.o;
    if (free) await io.say(k, 'key', {i});
    else { const a = bhRent(G, i); await io.say(k, 'rent', {i, a, t: owner}); const got = await pay(k, a, owner); P(owner).got += got; p.paid += got; }
    // buy them out for twice what it's worth, unless it's fully done up
    const c = bhBuyout(G, i); if (G.rooms[i].o !== owner || o.lv >= BH_MAXLV || p.cash < c) return;
    const near = Object.keys(BH_B).every(j => BH_B[j].w !== s.w || j === i || G.rooms[j].o === k), yes = p.me ? await io.offer('out', i, c) : p.cash - c > 150 && (near || R() < .25);
    if (!yes) return; p.cash -= c; P(owner).cash += c; o.o = k; await io.say(k, 'out', {i, t: owner}); return io.money(k, -c, owner);
  }
  async function useItem(k, die){
    const p = P(k); if (!p.items.length) { if (p.me) await io.items(die); return {}; }
    let u = null;
    if (p.me) u = await io.items(die);
    else if (R() < .6){ const id = pick(p.items);
      if (id === 'pick'){ const val = f => { let at = p.at; for (let j = 0; j < f; j++) at = BH_SP[at].to[0]; const s = BH_SP[at], o = s.b && G.rooms[s.b]; return s.t === 'fountain' ? G.pot : o ? (o.o < 0 ? 120 : o.o === k ? 100 : -bhRent(G, s.b)) : s.t === 'bill' ? -60 : 50; }; u = {id, v: [...die].sort((a, b) => val(b) - val(a))[0]}; }
      else if (id === 'swap') u = {id, v: pick(others(k))}; else if (id === 'sign'){ const mine = bhOwned(G, k); u = mine.length ? {id, v: BH_SP.findIndex(s => s.b === mine.sort((a, b) => bhRent(G, b) - bhRent(G, a))[0])} : null; }
      else if (id === 'key') u = {id}; else u = {id}; }
    if (!u) return {};
    p.items.splice(p.items.indexOf(u.id), 1); await io.say(k, 'item', u);
    if (u.id === 'swap'){ const a = p.at; p.at = P(u.v).at; P(u.v).at = a; await io.teleport(); }
    if (u.id === 'sign') G.signs[u.v] = k;
    if (u.id === 'invoice') for (const j of others(k)) await pay(j, 50, k);
    if (p.me && u.id !== 'pick') await io.items(die, true);
    return u.id === 'pick' ? {n: u.v} : {free: u.id === 'key'};
  }
  async function turn(k){
    const p = P(k); G.turn = k; await io.turn(k);
    const ok = await answer(k, 'roll'), die = ok ? BH_FULL : BH_HALF, u = await useItem(k, die);
    const n = u.n || pick(die); await io.roll(k, die, n);
    for (let j = n; j > 0; j--){
      const to = bhWays(G, k); let nx = to[0];
      if (to.length > 1) nx = p.me ? await io.fork(p.at, j, to) : bhCost(p.at, to[1]) ? (p.cash > 160 && R() < .45 ? to[1] : to[0]) : pick(to);
      const fare = bhCost(p.at, nx), ride = fare || (BH_SP[p.at].seg === 'island' && nx === BH_ID.S); if (fare){ p.cash -= fare; await io.money(k, -fare); }
      p.at = nx; await io.step(k, j - 1, ride);
      if (BH_SP[nx].t === 'desk'){ await io.say(k, 'payday', {a: BH_PAYDAY}); await gain(k, BH_PAYDAY); }
      if (G.signs[nx] != null && G.signs[nx] !== k){ delete G.signs[nx]; if (j > 1) await io.say(k, 'slip', {}); break; }
    }
    await land(k, u.free); await io.endTurn(k);
  }
  // the sea comes in over the beach and goes out again
  async function tide(){ G.tide = !G.tide; G.tideIn = 3; const wet = G.tide ? G.ps.map((p, k) => k).filter(k => BH_SP[P(k).at].seg === 'beach') : []; await io.tide(wet); if (wet.length){ wet.forEach(k => { P(k).at = BH_ID.S; }); await io.teleport('wash'); } }
  // the bus drives on, lets guests off at every owned building it passes, and gives a lift to anyone in the road
  async function bus(call){
    const n = BH_ROAD.length; if (call != null){ const at = BH_ROAD.indexOf(P(call).at); if (at >= 0) G.bus = (at - 3 + n) % n; }
    const from = G.bus, path = Array.from({length: BH_BUS}, (_, j) => BH_ROAD[(from + j + 1) % n]), seen = new Set(), pays = []; G.bus = (from + BH_BUS) % n;
    const on = G.ps.map((p, k) => k).filter(k => path.includes(P(k).at));
    path.forEach((i, j) => { const b = BH_SP[i].b; if (!b || seen.has(b)) return; seen.add(b); const o = G.rooms[b].o; if (o >= 0) pays.push({j, b, o, a: Math.round(bhRent(G, b) * BH_BUSCUT / 5) * 5}); });
    await io.bus(from, path, pays, on, call != null); pays.forEach(x => { P(x.o).cash += x.a; }); on.forEach(k => { P(k).at = BH_ROAD[G.bus]; }); await io.busDone();
  }
  async function mini(){
    // it happens where somebody is standing, so the place picks the game
    const at = k => BH_MINIAT[BH_SP[P(k).at].seg === 'beach' ? 'beach' : BH_SP[P(k).at].a], kinds = [0, 1, 2, 3].map(at).filter(x => x !== G.lastMini), kind = kinds.length ? pick(kinds) : pick(Object.values(BH_MINIAT).filter(x => x !== G.lastMini)); G.lastMini = kind;
    const rk = bhRank(G), teams = kind === 'bags' ? [[rk[0], rk[3]], [rk[1], rk[2]]] : null;   // richest with poorest, so sides stay close
    await io.miniIntro(kind, teams);
    const bonus = []; for (let k = 0; k < 4; k++) bonus[k] = await answer(k, 'mini');
    const res = await io.mini(kind, teams), m = G.rush ? 2 : 1, won = [];        // res: each player's place, 0 = first (ties share)
    G.ps.forEach((p, k) => { const base = teams ? (res[k] === 0 ? BH_TEAM : 0) : BH_PRIZE[res[k]]; won[k] = Math.round(base * m * (bonus[k] ? BH_BONUS : 1)); p.cash += won[k]; if (!res[k]) p.minis++; });
    await io.miniDone(kind, teams, res, won, bonus);
  }
  await io.begin();
  for (; G.round <= G.rounds; G.round++){
    if (!G.rush && G.round > G.rounds - BH_RUSH){ G.rush = true; await io.rush(); }
    if (G.round > 1){ G.ferry = !G.ferry; if (--G.tideIn <= 0) await tide(); }
    await io.round();
    for (const k of G.order) await turn(k);
    await bus();
    await mini(); G.hist.push(G.ps.map((p, k) => bhWorth(G, k)));
  }
  G.round = G.rounds; await io.end(bhRank(G));
}
