/* ---------- Kingdom battles: the lane fight (no drawing here, so it can be simulated) ----------
   Your castle on the left, the enemy's on the right, one road between. Troops you send walk the road on their own,
   stop to fight whatever they meet, and attack the far wall if they reach it.
   - Orders come only from right answers: 25, plus 5 for each right answer already in a row, up to 50. You start with
     60 (more with a Watchtower) and can hold 300.
   - A raid: raiders march out of their camp on a timer that starts near 10 s and speeds up to one every 5.5 s; every
     fifth is a brute. A wrong answer sends an extra raider out of the fog.
   - A war (Part 4): the rival buys its own troops from a war chest that fills at 8 orders a second; a wrong answer
     gives it 40 more.
   - The trebuchet fires once 5 stones are loaded by right answers in a row. It hits everything on the field and
     knocks it back. A wrong answer drops the stone.
   - Troop stats come from the Barracks drills: Strength (attack, or healing), Speed and Toughness, levels 1 to 5. */
const KGB = (() => {
  // the shared roster: 12 troops. at: where they are trained; sig: a rival's signature troop, won in war
  const ROSTER = {
    scout: {name: 'Scouts', at: 'watch', cost: 25, cd: 2, hp: 32, atk: 5, range: 40, spd: 70, rate: .8, job: 'Cheap and fast. Good for soaking up hits.'},
    reaver: {name: 'Reavers', at: 'barracks', sig: 'kharn', cost: 40, cd: 3, hp: 40, atk: 11, range: 42, spd: 55, rate: .9, job: 'Hit hard, die fast.'},
    shield: {name: 'Shieldbearers', at: 'watch', cost: 50, cd: 5, hp: 320, atk: 4, range: 44, spd: 18, rate: 1.4, job: 'A wall of oak.'},
    sbrute: {name: 'Shield brutes', at: 'barracks', sig: 'kharn', cost: 70, cd: 7, hp: 300, atk: 8, range: 50, spd: 17, rate: 1.5, knock: 1, job: 'Slow. Each hit knocks the enemy back.'},
    spear: {name: 'Spearmen', at: 'barracks', cost: 75, cd: 6, hp: 130, atk: 15, range: 50, spd: 30, rate: 1, vsBig: 2, job: 'Double damage to brutes, riders and knights.'},
    archer: {name: 'Archers', at: 'watch', cost: 35, cd: 3, hp: 45, atk: 9, range: 150, spd: 26, rate: 1.3, job: 'Steady, long range.'},
    thrower: {name: 'Axe throwers', at: 'range', sig: 'kharn', cost: 45, cd: 4, hp: 45, atk: 14, range: 120, spd: 24, rate: 1.4, job: 'Short range, heavy hits.'},
    crossbow: {name: 'Crossbowmen', at: 'range', cost: 100, cd: 8, hp: 55, atk: 32, range: 235, spd: 20, rate: 2.4, job: 'Heavy bolts, very long range.'},
    knight: {name: 'Knights', at: 'stables', cost: 150, cd: 12, hp: 260, atk: 30, range: 46, spd: 50, rate: 1.2, big: 1, job: 'Armored and tough.'},
    rider: {name: 'War riders', at: 'stables', sig: 'kharn', cost: 110, cd: 10, hp: 170, atk: 26, range: 48, spd: 78, rate: 1.1, big: 1, job: 'The fastest charge, lightly armored.'},
    friar: {name: 'Friars', at: 'chapel', cost: 90, cd: 10, hp: 70, atk: 0, heal: 14, range: 150, spd: 24, rate: 1.5, job: 'Heal the troops around them. Never attack.'},
    ballista: {name: 'Ballista', at: 'siege', cost: 200, cd: 18, hp: 140, atk: 46, range: 310, spd: 12, rate: 3.2, splash: 70, job: 'Each bolt hits a group.'}};
  const RAIDER = {raider: {name: 'Raider', hp: 90, atk: 10, range: 46, spd: 26, rate: 1.1}, brute: {name: 'Raider brute', hp: 280, atk: 24, range: 54, spd: 17, rate: 1.6, big: 1}};
  // how long a strike's four painted frames take to play
  const SWING = .4;
  const GATE = 186, CAMP = 1094, CAP = 300, ECAP = 300, EINC = 8;
  // a troop's fighting numbers at its drilled levels
  function stats(k, lv){
    const b = ROSTER[k], l = lv || {str: 1, spd: 1, tgh: 1};
    return {...b, atk: b.atk * (1 + .15 * (l.str - 1)), heal: (b.heal || 0) * (1 + .15 * (l.str - 1)), spd: b.spd * (1 + .12 * (l.spd - 1)), hp: Math.round(b.hp * (1 + .2 * (l.tgh - 1)))};
  }
  // o: {line: [troop keys], lv: {k: {str, spd, tgh}}, orders, mode: 'raid' | 'war', foeLine, foeLv, castle, camp}
  function make(o){
    const T = {}; o.line.forEach(k => { T[k] = stats(k, o.lv && o.lv[k]); });
    const E = {}; (o.foeLine || []).forEach(k => { E[k] = stats(k, o.foeLv && o.foeLv[k]); });
    return {mode: o.mode || 'raid', T, E, line: o.line.slice(), foeLine: (o.foeLine || []).slice(), t: 0, over: '', orders: o.orders || 60, streak: 0, charge: 0,
      castle: o.castle || 1200, castleMax: o.castle || 1200, camp: o.camp || 1300, campMax: o.camp || 1300, us: [], them: [], shots: [], fx: [], cds: Object.fromEntries(o.line.map(k => [k, 0])),
      next: 2, spawned: 0, ew: 50, ecd: Object.fromEntries((o.foeLine || []).map(k => [k, 0])), think: 1, saving: false, nid: 1, boom: 0, log: ''};
  }
  const foeStat = (s, f) => s.mode === 'war' ? s.E[f.k] : RAIDER[f.k];
  function spawnFoe(s, k){ const F = s.mode === 'war' ? s.E[k] : RAIDER[k]; s.them.push({id: s.nid++, k, x: CAMP - 24, hp: F.hp, max: F.hp, at: .4, hit: 0, lunge: 0, moving: true, lane: (s.nid % 3)}); s.spawned++;
    if (s.mode === 'war'){ s.ew -= F.cost; s.ecd[k] = F.cd; } }
  // the rival's captains buy what the war chest allows, and now and then save up for their most costly troop
  function think(s){
    const ok = k => s.ew >= s.E[k].cost && s.ecd[k] <= 0, dear = s.foeLine.slice().sort((a, b) => s.E[b].cost - s.E[a].cost)[0];
    if (s.saving){ if (ok(dear)){ spawnFoe(s, dear); s.saving = false; } return; }
    if (s.ew >= s.E[dear].cost && Math.random() < .35){ s.saving = true; return; }
    const pick = s.foeLine.filter(k => k !== dear && ok(k));
    if (pick.length && (s.them.length <= s.us.length || Math.random() < .5)) spawnFoe(s, pick[Math.floor(Math.random() * pick.length)]);
  }
  function send(s, k){
    const U = s.T[k]; if (!U || s.over || s.orders < U.cost || s.cds[k] > 0) return false;
    s.orders -= U.cost; s.cds[k] = U.cd; s.us.push({id: s.nid++, k, x: GATE - 10, hp: U.hp, at: .3, hit: 0, lunge: 0, glow: 0, moving: true, lane: (s.nid % 3)});
    s.log = U.name + ' march out of the gate.'; return true;
  }
  function tick(s, dt){
    if (s.over) return;
    s.t += dt; s.boom = Math.max(0, s.boom - dt * 1.5); s.shots = s.shots.filter(a => (a.t -= dt) > 0);
    Object.keys(s.cds).forEach(k => s.cds[k] = Math.max(0, s.cds[k] - dt));
    if (s.mode === 'war'){ s.ew = Math.min(ECAP, s.ew + EINC * dt); Object.keys(s.ecd).forEach(k => s.ecd[k] = Math.max(0, s.ecd[k] - dt)); s.think -= dt; if (s.think <= 0){ think(s); s.think = .8; } }
    else { s.next -= dt; if (s.next <= 0){ spawnFoe(s, s.spawned % 5 === 4 ? 'brute' : 'raider'); s.next = Math.max(5.5, 10 - s.t * .025); } }
    for (const u of s.us){
      const U = s.T[u.k]; u.hit = Math.max(0, u.hit - dt); u.lunge = Math.max(0, u.lunge - dt); u.sw = Math.max(0, (u.sw || 0) - dt); u.at -= dt; u.glow = Math.max(0, u.glow - dt);
      const ahead = s.them.filter(f => f.x >= u.x - 20).sort((a, b) => a.x - b.x)[0], gap = ahead ? ahead.x - u.x : 9999;
      if (u.k === 'friar'){
        if (u.at <= 0){ const hurt = s.us.filter(o => o !== u && Math.abs(o.x - u.x) <= U.range && o.hp < s.T[o.k].hp);
          if (hurt.length){ hurt.forEach(o => { o.hp = Math.min(s.T[o.k].hp, o.hp + U.heal); o.glow = .5; }); u.at = U.rate; u.lunge = .2; u.sw = SWING; } }
        if (gap <= 200 || u.x + 200 >= CAMP) u.moving = false; else { u.moving = true; u.x += U.spd * dt; }
        continue;
      }
      if (ahead && gap <= U.range){ u.moving = false; if (u.at <= 0){
          const F = foeStat(s, ahead), dmg = U.atk * (U.vsBig && F.big ? U.vsBig : 1) * (u.crit ? 1.5 : 1);
          if (U.splash) s.them.filter(f => Math.abs(f.x - ahead.x) <= U.splash).forEach(f => { f.hp -= dmg; f.hit = .2; });
          else { ahead.hp -= dmg; ahead.hit = .15; if (U.knock) ahead.x = Math.min(CAMP - 20, ahead.x + 14); }
          u.at = U.rate; u.lunge = .15; u.sw = SWING;
          if (U.range > 100) s.shots.push({x0: u.x + 20, x1: ahead.x, t: .35, d: .35, k: u.k, side: 1}); } }
      else if (u.x + U.range >= CAMP + 10){ u.moving = false; if (u.at <= 0){ s.camp -= U.atk; u.at = U.rate; u.lunge = .15; u.sw = SWING; if (U.range > 100) s.shots.push({x0: u.x + 20, x1: CAMP + 30, t: .35, d: .35, k: u.k, side: 1}); } }
      else { u.moving = true; u.x += U.spd * dt; }
    }
    for (const f of s.them){
      const F = foeStat(s, f); f.hit = Math.max(0, f.hit - dt); f.lunge = Math.max(0, f.lunge - dt); f.sw = Math.max(0, (f.sw || 0) - dt); f.at -= dt;
      const ahead = s.us.filter(u => u.x <= f.x + 20).sort((a, b) => b.x - a.x)[0], gap = ahead ? f.x - ahead.x : 9999;
      if (f.k === 'friar'){ if (f.at <= 0){ s.them.filter(o => o !== f && Math.abs(o.x - f.x) <= F.range && o.hp < o.max).forEach(o => { o.hp = Math.min(o.max, o.hp + F.heal); }); f.at = F.rate; f.sw = SWING; }
        if (gap <= 200 || f.x - 200 <= GATE) f.moving = false; else { f.moving = true; f.x -= F.spd * dt; } continue; }
      if (ahead && gap <= F.range){ f.moving = false; if (f.at <= 0){ const U = s.T[ahead.k], dmg = F.atk * (F.vsBig && U.big ? F.vsBig : 1);
          if (F.splash) s.us.filter(u => Math.abs(u.x - ahead.x) <= F.splash).forEach(u => { u.hp -= dmg; u.hit = .2; }); else { ahead.hp -= dmg; ahead.hit = .15; if (F.knock) ahead.x = Math.max(GATE, ahead.x - 14); }
          f.at = F.rate; f.lunge = .15; f.sw = SWING; if (F.range > 100) s.shots.push({x0: f.x - 20, x1: ahead.x, t: .35, d: .35, k: f.k, side: -1}); } }
      else if (f.x - F.range <= GATE){ f.moving = false; if (f.at <= 0){ s.castle -= F.atk; f.at = F.rate; f.lunge = .15; f.sw = SWING; } }
      else { f.moving = true; f.x -= F.spd * dt; }
    }
    const fell = s.them.filter(f => f.hp <= 0), lost = s.us.filter(u => u.hp <= 0);
    fell.concat(lost).forEach(u => s.fx.push({x: u.x, t: .6, side: s.them.includes(u) ? -1 : 1}));
    s.fx = s.fx.filter(e => (e.t -= dt) > 0);
    if (fell.length) s.log = fell.some(f => f.k === 'brute' || (s.E[f.k] && s.E[f.k].big)) ? 'A brute falls! The road opens.' : s.mode === 'war' ? 'An enemy soldier falls.' : 'A raider falls.';
    s.them = s.them.filter(f => f.hp > 0); s.us = s.us.filter(u => u.hp > 0);
    s.castle = Math.max(0, s.castle); s.camp = Math.max(0, s.camp);
    if (s.camp <= 0) s.over = 'win'; else if (s.castle <= 0) s.over = 'lose';
  }
  // an answer: right ones bring orders and load the trebuchet; wrong ones help the enemy
  function answer(s, ok){
    if (ok){ const g = Math.min(50, 25 + 5 * s.streak); s.orders = Math.min(CAP, s.orders + g); s.streak++; s.charge = Math.min(5, s.charge + 1); return g; }
    s.streak = 0; s.charge = 0;
    if (s.mode === 'war') s.ew = Math.min(ECAP, s.ew + 40); else spawnFoe(s, 'raider');
    return 0;
  }
  function fire(s){ if (s.charge < 5 || s.over) return false; s.charge = 0; s.boom = 1; s.them.forEach(f => { f.hp -= 90; f.hit = .4; f.x = Math.min(CAMP - 20, f.x + 70); }); return true; }
  return {ROSTER, RAIDER, GATE, CAMP, CAP, SWING, stats, make, tick, send, answer, fire};
})();
if (typeof module !== 'undefined') module.exports = KGB;
