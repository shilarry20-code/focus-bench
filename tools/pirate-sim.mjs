// Plays thousands of Pirate battle sea fights with simple captains, to check the numbers in js/gmpirfight.js.
// Run: node tools/pirate-sim.mjs
import {readFileSync} from 'fs';
const m = {exports: {}}; new Function('module', readFileSync(new URL('../js/gmpirfight.js', import.meta.url), 'utf8'))(m); const PF = m.exports;
// how much harder or easier each way of answering is than picking one of four
const HARD = {nest: .07, guns: 0, helm: -.08, carpenter: -.06};
// captains: each returns [station, options, how many loaded guns before firing]
const CAP = {
  // only ever loads round shot and fires at once: the lazy routine that shouldn't win everything
  'one trick': () => ['guns', {shot: 'round'}, 1],
  // plays to each ship's weakness and looks after the hull
  'thinks': F => {
    const y = F.you, k = F.kind, e = F.foe;
    if (y.hull < 45 && F.water) return ['carpenter', {}, 1];
    if (y.hull < 30) return ['carpenter', {}, 1];
    if (k === 'merchant') return e.sails > e.smax * .3 ? ['guns', {shot: 'chain'}, 2] : F.range > 1 ? ['helm', {to: -1}, 4] : ['guns', {shot: 'grape'}, 4];
    if (k === 'smuggler') return F.range > 1 ? ['helm', {to: -1}, 4] : ['guns', {shot: 'grape'}, 2];
    if (k === 'navy') return F.range > 1 ? ['helm', {to: -1}, 4] : ['guns', {shot: 'round'}, 4];
    if (k === 'raider') return F.range === 0 && y.crew < 6 ? ['helm', {to: 1}, 2] : ['guns', {shot: F.range > 1 ? 'round' : 'grape'}, 2];
  },
};
function play(kind, cap, acc){
  const F = PF.start(kind); let q = 0;
  while (!F.end && F.turn < 40){ const [st, o, n] = CAP[cap](F); q++; PF.act(F, st, Math.random() < Math.min(.99, acc + HARD[st]), o);
    const need = Math.min(n, F.you.slots); if (F.you.loaded.length >= need) PF.fire(F); PF.theirs(F); }
  return {end: F.end || 'long', q, cargo: PF.cargo(F) / PF.FOE[kind].cargo, hull: Math.max(0, F.you.hull)};
}
const N = 6000, pc = x => (x * 100).toFixed(0).padStart(3) + '%';
console.log('ship      captain    right   win  sunk struck away  lost | questions  cargo  hull left');
for (const k of Object.keys(PF.FOE)) for (const c of Object.keys(CAP)) for (const a of [.6, .8, .95]){
  const R = Array.from({length: N}, () => play(k, c, a)), n = e => R.filter(r => r.end === e).length / N, av = f => R.reduce((s, r) => s + r[f], 0) / N;
  console.log(k.padEnd(9), c.padEnd(10), pc(a), ' ', pc(n('sunk') + n('struck')), pc(n('sunk')), pc(n('struck')), pc(n('away')), pc(n('lost')), '|', av('q').toFixed(1).padStart(6), '   ', pc(av('cargo')), '  ', av('hull').toFixed(0));
}
