// Plays many all-bot Grand hotel games to check the balance: node tools/hotel-sim.mjs
import fs from 'fs'; import vm from 'vm';
const c = vm.createContext({Math, console}); vm.runInContext(fs.readFileSync(new URL('../js/gmbhrules.js', import.meta.url), 'utf8') + ';this.X={bhNew,bhPlay,bhWorth,bhRank,bhOwned,BH_MAXLV,BH_SP,BH_XY}', c); const X = c.X;
console.log('spaces', X.BH_SP.length, Object.entries(X.BH_SP.reduce((a, s) => { a[s.t] = (a[s.t] || 0) + 1; return a; }, {})).join(' '), 'closest', Math.round(Math.min(...X.BH_XY.flatMap((a, i) => X.BH_XY.slice(i + 1).map(b => Math.hypot(a[0] - b[0], a[1] - b[1]))))));
async function run(accs, rounds, N){
  const wins = [0, 0, 0, 0], W = [0, 0, 0, 0]; let rent = 0, rents = 0, sold = 0, lead = 0, gap = 0, rooms = 0, outs = 0, pays = 0, bad = 0, by = {};
  for (let g = 0; g < N; g++){
    const G = X.bhNew(accs.map((acc, k) => ({name: 'p' + k, acc})), rounds, Math.random), io = new Proxy({}, {get: (_, k) => async (...a) => {
      if (G.ps.some(p => p.cash < 0 || !Number.isFinite(p.cash))) bad++;
      if (k === 'say'){ by[a[1]] = (by[a[1]] || 0) + 1; if (a[1] === 'rent'){ rents++; rent += a[2].a; } if (a[1] === 'sold') sold++; if (a[1] === 'out') outs++; if (a[1] === 'payday') pays++; }
      if (k === 'bus') a[2].forEach(x => { by.bus = (by.bus || 0) + x.a; });
      if (k === 'mini') by['mini ' + a[0]] = (by['mini ' + a[0]] || 0) + 1;
      if (k === 'step' && a[2]) by.ride = (by.ride || 0) + 1;
      if (k === 'duel') return Math.random() < .5 ? a[0] : a[1];
      if (k === 'mini'){ if (a[1]){ const w = Math.random() < .5 ? 0 : 1, r = []; a[1].forEach((t, i) => t.forEach(p => r[p] = i === w ? 0 : 1)); return r; } const o = [0, 1, 2, 3]; for (let i = 3; i; i--){ const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; }
    }});
    await X.bhPlay(G, io); const r = X.bhRank(G); wins[r[0]]++; G.ps.forEach((p, k) => W[k] += X.bhWorth(G, k)); gap += X.bhWorth(G, r[0]) / X.bhWorth(G, r[1]);
    const h = G.hist[Math.floor(rounds / 2)]; if (h.indexOf(Math.max(...h)) === r[0]) lead++; rooms += Object.values(G.rooms).filter(x => x.o >= 0).length;
  }
  const f = x => (x / N).toFixed(1);
  console.log(`${rounds} rounds, right ${accs}: wins ${wins.map(w => Math.round(w / N * 100) + '%')} worth ${W.map(w => Math.round(w / N))} | rents/game ${f(rents)} avg $${Math.round(rent / rents)} | buyouts ${f(outs)} sold ${f(sold)} paydays ${f(pays)} rooms owned ${f(rooms)} | halfway leader wins ${Math.round(lead / N * 100)}% | 1st/2nd ${(gap / N).toFixed(2)} | bad ${bad}`); return by;
}
for (const r of [10, 15, 20]){ await run([.75, .75, .75, .75], r, 3000); await run([.95, .75, .75, .5], r, 3000); }
await run([1, .5, .5, .5], 15, 3000); console.log(await run([0, .75, .75, .75], 15, 3000));
