/* ---------- Pirate battle: the rules of a sea fight ----------
   Rules only: nothing here draws or asks a question, so the same code runs the game and the balance test
   (tools/pirate-sim.mjs). The screen asks the question, then calls PF.act with whether it was answered right.
   A turn: you work one station (one question), you may then fire what's loaded, and then they take their turn.
     guns       pick one        right: loads two guns with the shot you chose
     nest       true or false   right: shows their aim for two turns, and the crew braces for the next hit (half damage)
     helm       build it        right: moves one range step (or holds), and the next shot at you probably misses
     carpenter  order or match  right: patches the hull and pumps out the water
   Shots: round hurts the hull, chain the sails, grape the crew (grape only near or alongside).
   A fight ends with their ship sunk (half the cargo), their colours struck (all of it), them gone, or yours sunk. */
const PF = (() => {
  const RANGE = ['alongside', 'near', 'far'];
  const FMT = {guns: 'pick', nest: 'tf', helm: 'build', carpenter: 'order'};
  const SHOT = {
    round: {hull: 8, sails: 0, crew: .25},
    chain: {hull: 1.5, sails: 15, crew: 0},
    grape: {hull: 1, sails: 0, crew: 1.15},
  };
  const AT = {round: [1.15, 1, .8], chain: [1, 1, .8], grape: [1.25, 1, 0]};   // how well each shot does alongside, near, far
  const YOU = {hull: 100, sails: 60, crew: 10, guns: 4};
  // the ships you meet. dmg: their usual hit. flee: turns until they start to run. rush: closes in to board. dodge: how often
  // shots miss it at long range. plate: damage its hull shrugs off per broadside. aim: where they shoot
  const FOE = {
    merchant: {name: 'Merchant', hull: 60, sails: 40, crew: 6, dmg: 6, flee: 5, range: 2, aim: {hull: 5, sails: 2}, cargo: 3},
    smuggler: {name: 'Smuggler', hull: 48, sails: 55, crew: 7, dmg: 10, flee: 7, range: 2, dodge: .8, aim: {sails: 4, hull: 3, guns: 1}, cargo: 4},
    navy: {name: 'Navy ship', hull: 62, sails: 60, crew: 12, dmg: 14, range: 2, plate: 9, aim: {hull: 5, guns: 1, sails: 2, hold: 1}, cargo: 5},
    raider: {name: 'Raider', hull: 108, sails: 50, crew: 14, dmg: 11, rush: true, range: 2, aim: {crew: 5, hull: 3}, cargo: 5},
  };
  const roll = (R, o) => { let n = R() * Object.values(o).reduce((a, b) => a + b, 0); for (const k in o) if ((n -= o[k]) < 0) return k; return Object.keys(o)[0]; };
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));

  function start(kind, you, R = Math.random){
    const f = FOE[kind], me = {...YOU, ...(you || {})};
    const F = {kind, turn: 1, range: f.range, R, end: null, log: [], see: 0, brace: false, dodge: false, water: 0, lost: 0,
      you: {hull: me.hull, max: me.hull, sails: me.sails, smax: me.sails, crew: me.crew, cmax: me.crew, slots: me.guns, loaded: []},
      foe: {hull: f.hull, max: f.hull, sails: f.sails, smax: f.sails, crew: f.crew, cmax: f.crew}};
    F.next = plan(F); return F;
  }
  // what they'll do on their next turn (the crow's nest shows it)
  function plan(F){
    const f = FOE[F.kind], s = F.foe.sails / F.foe.smax;
    if (f.flee && F.turn >= f.flee && s > .3) return {do: 'run'};
    if (f.rush && F.range === 0) return {do: 'swarm'};
    if (f.rush && s > .2 && F.turn % 2 === 0) return {do: 'close'};
    return {do: 'fire', at: roll(F.R, f.aim)};
  }
  // work a station. o: {shot} for the guns, {to: -1 closer | 0 hold | 1 away} for the helm
  function act(F, station, ok, o = {}){
    if (F.end) return F; const y = F.you; F.acted = {station, ok};
    if (!ok) return F;
    if (station === 'guns') for (let k = 0; k < 2 && y.loaded.length < y.slots; k++) y.loaded.push(o.shot || 'round');
    else if (station === 'nest'){ F.see = 2; F.brace = true; }
    else if (station === 'helm'){ F.range = cl(F.range + (o.to || 0), 0, 2); F.dodge = true; }
    else if (station === 'carpenter'){ y.hull = Math.min(y.max, y.hull + 18); F.water = 0; }
    return F;
  }
  // fire everything loaded. A bigger broadside hits harder per gun
  function fire(F){
    const y = F.you, e = F.foe, f = FOE[F.kind], n = y.loaded.length; if (F.end || !n) return null;
    const out = {n, hull: 0, sails: 0, crew: 0, miss: 0}, big = 1 + .1 * (n - 1);
    y.loaded.forEach(s => {
      if (f.dodge && F.R() < f.dodge * (e.sails / e.smax) * [0, .35, 1][F.range]){ out.miss++; return; }
      const m = AT[s][F.range] * big * (.85 + F.R() * .3); out.hull += SHOT[s].hull * m; out.sails += SHOT[s].sails * m; out.crew += SHOT[s].crew * m; });
    if (f.plate) out.hull = Math.max(0, out.hull - f.plate);   // thick planking shrugs off part of every broadside
    e.hull -= out.hull; e.sails = Math.max(0, e.sails - out.sails); e.crew = Math.max(0, e.crew - out.crew); y.loaded = [];
    if (e.hull <= 0) F.end = 'sunk'; else if (e.crew < e.cmax * .3) F.end = 'struck';
    return out;
  }
  function theirs(F){
    if (F.end) return null; const f = FOE[F.kind], y = F.you, e = F.foe, p = F.next, out = {...p, dmg: 0}, edge = e.crew / e.cmax;
    const water = F.water; y.hull -= water * 2; out.water = water * 2;
    if (p.do === 'run'){ F.range++; if (F.range > 2){ F.end = 'away'; return out; } }
    else if (p.do === 'close') F.range = Math.max(0, F.range - 1);
    else if (p.do === 'swarm'){ const k = F.brace ? .5 : 1; out.dmg = 3 * edge * k; y.crew -= out.dmg; }
    else {
      // water in the hull makes the helm sluggish, so dodging works less well
      if (F.dodge && F.R() < .7 - water * .12) out.miss = true;
      else { let d = f.dmg * (.6 + .4 * edge) * (.8 + F.R() * .4) * [1.15, 1, .85][F.range]; if (F.brace) d *= .5; out.dmg = d;
        y.hull -= p.at === 'hull' ? d : d * .5;
        if (p.at === 'hull') F.water = Math.min(3, F.water + 1);
        else if (p.at === 'sails') y.sails = Math.max(0, y.sails - d);
        else if (p.at === 'crew') y.crew -= d * .12;
        else if (p.at === 'guns') y.loaded.pop();
        else if (p.at === 'hold') F.lost++; }
    }
    F.dodge = false; F.brace = false; F.see = Math.max(0, F.see - 1);
    if (y.hull <= 0 || y.crew < 1) F.end = 'lost';
    F.turn++; F.next = plan(F); return out;
  }
  // how much of their cargo you come away with
  const cargo = F => F.end === 'struck' ? FOE[F.kind].cargo : F.end === 'sunk' ? Math.ceil(FOE[F.kind].cargo / 2) : 0;
  return {RANGE, FMT, SHOT, FOE, YOU, start, act, fire, theirs, cargo};
})();
if (typeof module === 'object') module.exports = PF;
