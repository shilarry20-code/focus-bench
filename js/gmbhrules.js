/* ---------- Board game: Grand hotel, the rules ----------
   No drawing in here. The whole game runs through an `io` object, so the same rules drive the real screen and the
   balance test (tools/hotel-sim.mjs).
   A round: everyone in turn answers a question, rolls the regular die (right) or the half die (wrong), moves, and does
   what the space says. Then all four play a mini game. Richest when the season ends wins (cash + what your rooms are worth).
   Money is the same for everyone: a right answer never changes prices or rent, only the die and the mini game prize. */
const BH_FULL = [1, 2, 3, 4, 5, 6], BH_HALF = [1, 1, 1, 2, 2, 3];
const BH_START = 400, BH_PAYDAY = 150, BH_TIP = 60, BH_BILL = 60, BH_MAXLV = 3, BH_RUSH = 3, BH_BONUS = 1.5;
const BH_PRIZE = [150, 80, 40, 0], BH_TEAM = 110;
const BH_RENT = [.5, 1, 1.7, 2.6];            // rent as a share of the room's price, by level
const BH_WINGS = {
  street: {name: 'Street side', col: '#8a9099'}, garden: {name: 'Garden wing', col: '#5b9a3c'}, sea: {name: 'Sea view', col: '#2b7fb8'},
  pool: {name: 'Poolside', col: '#1fa79a'}, court: {name: 'Courtyard suites', col: '#c04f7c'}};
// 0-19 go around the grounds, 20-26 cross the courtyard
const BH_SP = [
  {t: 'lobby', n: 'Lobby', to: [1]}, {t: 'room', n: 'Room 11', w: 'street', p: 100, to: [2]}, {t: 'room', n: 'Room 12', w: 'street', p: 110, to: [3]},
  {t: 'bell', n: 'Service bell', to: [4]}, {t: 'room', n: 'Rose room', w: 'garden', p: 150, to: [5]}, {t: 'tips', n: 'Tip jar', to: [6, 20]},
  {t: 'room', n: 'Fern room', w: 'garden', p: 170, to: [7]}, {t: 'duel', n: 'Front desk', to: [8]}, {t: 'room', n: 'Lighthouse room', w: 'sea', p: 230, to: [9]},
  {t: 'room', n: 'Gull room', w: 'sea', p: 240, to: [10]}, {t: 'shop', n: 'Gift shop', to: [11, 25]}, {t: 'room', n: 'Captain’s room', w: 'sea', p: 260, to: [12]},
  {t: 'bell', n: 'Service bell', to: [13]}, {t: 'room', n: 'Cabana 1', w: 'pool', p: 190, to: [14]}, {t: 'room', n: 'Cabana 2', w: 'pool', p: 200, to: [15]},
  {t: 'tips', n: 'Tip jar', to: [16]}, {t: 'room', n: 'Cabana 3', w: 'pool', p: 210, to: [17]}, {t: 'bill', n: 'Leaky pipe', to: [18]},
  {t: 'duel', n: 'Front desk', to: [19]}, {t: 'room', n: 'Room 13', w: 'street', p: 120, to: [0]},
  {t: 'room', n: 'Orchid suite', w: 'court', p: 300, to: [21]}, {t: 'bell', n: 'Service bell', to: [22]}, {t: 'fountain', n: 'Fountain', to: [23, 26]},
  {t: 'room', n: 'Palm suite', w: 'court', p: 320, to: [24]}, {t: 'shop', n: 'Gift shop', to: [15]}, {t: 'room', n: 'Terrace suite', w: 'court', p: 340, to: [22]},
  {t: 'bill', n: 'Broken lamp', to: [0]}];
const BH_ITEMS = {
  pick: {n: 'Weighted die', cost: 90, d: 'Choose which side your die lands on.'},
  key: {n: 'Master key', cost: 80, d: 'Pay no rent this turn.'},
  swap: {n: 'Room mix-up', cost: 100, d: 'Trade places with another player.'},
  sign: {n: 'Wet floor sign', cost: 50, d: 'Put it on a space. The next other player to reach it has to stop there.'},
  invoice: {n: 'Room service bill', cost: 110, d: 'Every other player pays you $50.'}};

const bhRoomWorth = (G, i) => { const o = G.rooms[i], p = BH_SP[i].p; return Math.round(p * (1 + .6 * o.lv)); };
const bhUpCost = i => Math.round(BH_SP[i].p * .6 / 10) * 10;
const bhWing = (G, i) => { const w = BH_SP[i].w, o = G.rooms[i].o; return BH_SP.every((s, k) => s.w !== w || G.rooms[k].o === o); };
const bhRent = (G, i) => { const o = G.rooms[i]; return Math.round(BH_SP[i].p * BH_RENT[o.lv] * (o.o >= 0 && bhWing(G, i) ? 1.5 : 1) * (o.star ? 2 : 1) * (G.rush ? 2 : 1) / 5) * 5; };
const bhBuyout = (G, i) => bhRoomWorth(G, i) * 2;
const bhOwned = (G, k) => BH_SP.map((s, i) => i).filter(i => G.rooms[i] && G.rooms[i].o === k);
const bhWorth = (G, k) => G.ps[k].cash + bhOwned(G, k).reduce((a, i) => a + bhRoomWorth(G, i), 0);
const bhRank = G => G.ps.map((p, k) => k).sort((a, b) => bhWorth(G, b) - bhWorth(G, a) || G.ps[b].cash - G.ps[a].cash);

function bhNew(ps, rounds, rnd){
  const order = ps.map((p, k) => k); for (let i = order.length - 1; i > 0; i--){ const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  return {ps: ps.map(p => ({...p, cash: BH_START, at: 0, items: [], right: 0, asked: 0, paid: 0, got: 0, minis: 0})), rooms: BH_SP.map(s => s.t === 'room' ? {o: -1, lv: 0, star: false} : null),
    signs: {}, pot: 100, round: 1, rounds, rush: false, order, rnd, turn: order[0], lastMini: '', hist: []};
}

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
    else if (ev === 'drill'){ await io.event(k, ev, {}); G.ps.forEach(q => { q.at = 0; }); await io.teleport(); }
    else if (ev === 'luggage'){ const id = pick(Object.keys(BH_ITEMS)); await io.event(k, ev, {id}); if (p.items.length < 3) p.items.push(id); else await gain(k, BH_ITEMS[id].cost); }
    else if (ev === 'star'){ const own = BH_SP.map((s, i) => i).filter(i => G.rooms[i] && G.rooms[i].o >= 0 && !G.rooms[i].star); if (!own.length){ await io.event(k, 'wedding', {a: 60}); return gain(k, 60); } const i = pick(own); G.rooms[i].star = true; await io.event(k, ev, {i}); }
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
    const p = P(k), i = p.at, s = BH_SP[i];
    if (s.t === 'lobby') return io.say(k, 'lobby', {});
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
    const near = BH_SP.every((x, j) => x.w !== s.w || j === i || G.rooms[j].o === k), yes = p.me ? await io.offer('out', i, c) : p.cash - c > 150 && (near || R() < .25);
    if (!yes) return; p.cash -= c; P(owner).cash += c; o.o = k; await io.say(k, 'out', {i, t: owner}); return io.money(k, -c, owner);
  }
  async function useItem(k, die){
    const p = P(k); if (!p.items.length) { if (p.me) await io.items(die); return {}; }
    let u = null;
    if (p.me) u = await io.items(die);
    else if (R() < .6){ const id = pick(p.items);
      if (id === 'pick'){ const val = f => { let at = p.at; for (let j = 0; j < f; j++) at = BH_SP[at].to[0]; const s = BH_SP[at], o = G.rooms[at]; return s.t === 'fountain' ? G.pot : o ? (o.o < 0 ? 120 : o.o === k ? 100 : -bhRent(G, at)) : 20; }; u = {id, v: [...die].sort((a, b) => val(b) - val(a))[0]}; }
      else if (id === 'swap') u = {id, v: pick(others(k))}; else if (id === 'sign'){ const mine = bhOwned(G, k); u = mine.length ? {id, v: mine.sort((a, b) => bhRent(G, b) - bhRent(G, a))[0]} : null; }
      else if (id === 'key') u = bhOwned(G, k).length < BH_SP.filter(s => s.w).length / 2 ? {id} : null; else u = {id}; }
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
      const to = BH_SP[p.at].to; let nx = to[0];
      if (to.length > 1) nx = p.me ? await io.fork(p.at, j) : R() < (to[1] === 26 ? .5 : .45) ? to[1] : to[0];
      p.at = nx; await io.step(k, j - 1);
      if (nx === 0){ await io.say(k, 'payday', {a: BH_PAYDAY}); await gain(k, BH_PAYDAY); }
      if (G.signs[nx] != null && G.signs[nx] !== k){ delete G.signs[nx]; if (j > 1) await io.say(k, 'slip', {}); break; }
    }
    await land(k, u.free); await io.endTurn(k);
  }
  async function mini(){
    const kinds = ['pillow', 'bags', 'floor'].filter(x => x !== G.lastMini), kind = pick(kinds); G.lastMini = kind;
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
    await io.round();
    for (const k of G.order) await turn(k);
    await mini(); G.hist.push(G.ps.map((p, k) => bhWorth(G, k)));
  }
  G.round = G.rounds; await io.end(bhRank(G));
}
