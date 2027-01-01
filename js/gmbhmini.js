/* ---------- Board game: the mini games ----------
   bhMini(kind, teams, ps, cv, hud) plays one on its canvas and resolves to each player's place (0 = first).
   Each belongs to a place on the map (BH_MINIAT in the rules). pillow: the old wing's corridor. bags: 2v2 at the bus stop.
   floor: the ballroom over the old pool. raft: shove everyone off a shrinking raft in the pool. sun: one sunbed too few on the
   beach. spray: jump the sprinklers in the gardens. bhBell(a, b, ...) is the duel: hit the bell when the lamp turns green. */
const BH_PC = ['#e4572e', '#2f6fd6', '#f2b01e', '#8a4fc7'], BH_PD = ['#a33516', '#1c4796', '#b27a06', '#5f2f92'];
// one guest: a peg body with a face and their own hat. f = facing (-1 or 1)
function bhPawn(c, x, y, s, k, o = {}){
  const f = o.f || 1, hop = o.hop || 0; c.save(); c.translate(x, y);
  c.fillStyle = 'rgba(20,30,40,.25)'; c.beginPath(); c.ellipse(0, 0, 20 * s, 8 * s, 0, 0, 7); c.fill();
  c.translate(0, -hop); c.scale(s, s); if (o.rot) c.rotate(o.rot); if (o.sq) c.scale(1 + o.sq, 1 - o.sq);
  c.fillStyle = BH_PD[k]; c.beginPath(); c.ellipse(-7, -2, 7, 5, 0, 0, 7); c.ellipse(7, -2, 7, 5, 0, 0, 7); c.fill();
  const g = c.createLinearGradient(-18, 0, 18, 0); g.addColorStop(0, BH_PC[k]); g.addColorStop(.6, BH_PC[k]); g.addColorStop(1, BH_PD[k]);
  c.fillStyle = g; c.beginPath(); c.moveTo(-17, -5); c.quadraticCurveTo(-16, -34, 0, -38); c.quadraticCurveTo(16, -34, 17, -5); c.quadraticCurveTo(0, 3, -17, -5); c.fill();
  c.fillStyle = '#ffe9a8'; for (const q of [-12, -20, -28]){ c.beginPath(); c.arc(3 * f, q, 1.9, 0, 7); c.fill(); }
  c.fillStyle = ['#f3c9a0', '#b97a4c', '#8a5636', '#eab98d'][k]; c.beginPath(); c.arc(0, -47, 14, 0, 7); c.fill();
  c.fillStyle = '#20252b'; c.beginPath(); c.arc(3 * f - 4, -47, 1.9, 0, 7); c.arc(3 * f + 5, -47, 1.9, 0, 7); c.fill();
  c.strokeStyle = '#20252b'; c.lineWidth = 1.6; c.beginPath(); if (o.sad) c.arc(3 * f, -38, 3.6, 3.5, 6); else c.arc(3 * f, -43.5, 4, .4, 2.8); c.stroke();
  c.fillStyle = BH_PD[k];
  if (k === 0){ c.fillRect(-12, -66, 24, 9); c.fillStyle = '#ffd978'; c.fillRect(-13, -59, 26, 3); }                                   // bellhop cap
  else if (k === 1){ c.fillStyle = '#f6e2b0'; c.beginPath(); c.ellipse(0, -56, 23, 6, 0, 0, 7); c.fill(); c.beginPath(); c.arc(0, -57, 12, Math.PI, 0); c.fill(); c.fillStyle = BH_PC[1]; c.fillRect(-12, -60, 24, 4); }  // sun hat
  else if (k === 2){ c.beginPath(); c.ellipse(-2, -57, 16, 7, -.2, 0, 7); c.fill(); c.beginPath(); c.arc(8, -63, 3, 0, 7); c.fill(); } // beret
  else { c.fillRect(-10, -77, 20, 20); c.fillRect(-16, -59, 32, 4); c.fillStyle = '#ffd978'; c.fillRect(-10, -63, 20, 3); }          // top hat
  c.restore();
}
const bhKeys = {}; let bhHit = 0;
addEventListener('keydown', e => { const k = e.key.toLowerCase(); bhKeys[k] = 1; if (document.body.classList.contains('bh-mini') && [' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault(); if (k === ' ' && !e.repeat) bhHit = performance.now(); });
addEventListener('keyup', e => { delete bhKeys[e.key.toLowerCase()]; });
addEventListener('blur', () => { for (const k in bhKeys) delete bhKeys[k]; });
const bhMove = () => { const K = bhKeys, x = (K.d || K.arrowright ? 1 : 0) - (K.a || K.arrowleft ? 1 : 0), y = (K.s || K.arrowdown ? 1 : 0) - (K.w || K.arrowup ? 1 : 0), d = Math.hypot(x, y) || 1; return [x / d, y / d]; };
const bhTook = () => { const h = bhHit; bhHit = 0; return h && performance.now() - h < 180; };

const BH_TILES = [['#e4572e', 'sun'], ['#2f6fd6', 'wave'], ['#f2b01e', 'star'], ['#2f9e6a', 'leaf'], ['#c04f9c', 'moon']];
function bhSign(c, x, y, r, k){ c.save(); c.translate(x, y); c.fillStyle = '#fff'; c.strokeStyle = '#fff'; c.lineWidth = r * .22; c.lineCap = 'round'; const s = BH_TILES[k][1]; c.beginPath();
  if (s === 'sun'){ c.arc(0, 0, r * .45, 0, 7); c.fill(); for (let i = 0; i < 8; i++){ const a = i * Math.PI / 4; c.beginPath(); c.moveTo(Math.cos(a) * r * .7, Math.sin(a) * r * .7); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); c.stroke(); } }
  else if (s === 'wave'){ for (const q of [-.35, .35]){ c.beginPath(); c.moveTo(-r, r * q); c.bezierCurveTo(-r * .4, r * (q - .7), r * .4, r * (q + .7), r, r * q); c.stroke(); } }
  else if (s === 'star'){ for (let i = 0; i < 10; i++){ const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .45 : r; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.fill(); }
  else if (s === 'leaf'){ c.moveTo(0, -r); c.quadraticCurveTo(r, 0, 0, r); c.quadraticCurveTo(-r, 0, 0, -r); c.fill(); }
  else { c.arc(0, 0, r * .9, .6, 5.1); c.quadraticCurveTo(-r * .2, 0, r * .74, r * .5); c.fill(); }
  c.restore(); }

function bhMini(kind, teams, ps, cv, hud){ return new Promise(done => {
  const W = 1000, H = 600, c = cv.getContext('2d'), R = Math.random; cv.width = W * 1.5; cv.height = H * 1.5; c.setTransform(1.5, 0, 0, 1.5, 0, 0);
  const box = {l: 70, r: 930, t: 110, b: 550}, sz = .95, team = k => teams ? (teams[0].includes(k) ? 0 : 1) : k;
  const spots = [[250, 220], [750, 220], [250, 460], [750, 460]], order = teams ? [teams[0][0], teams[1][0], teams[0][1], teams[1][1]] : [0, 1, 2, 3];
  const A = []; order.forEach((k, i) => { A[k] = {k, x: spots[i][0], y: spots[i][1], vx: 0, vy: 0, fx: i % 2 ? -1 : 1, fy: 0, me: ps[k].me, lives: 3, out: 0, stun: 0, dash: 0, cool: 0, safe: 0, held: null, tx: 500, ty: 330, think: 0, walk: 0, skill: .55 + R() * .4}; });
  const puffs = [], S = {t: 0, end: 0, score: [0, 0]}; let last = 0, over = false;
  const puff = (x, y, col, n = 10) => { for (let i = 0; i < n; i++) puffs.push({x, y, vx: (R() - .5) * 260, vy: -R() * 200, t: .7 + R() * .4, col, r: 3 + R() * 5}); };
  const live = () => A.filter(a => !a.out), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const places = () => { const r = []; A.forEach(a => { r[a.k] = A.filter(b => (b.out || 1e9) > (a.out || 1e9) || (!a.out && !b.out && b.lives > a.lives)).length; }); return r; };
  const go = (a, x, y) => { const d = Math.hypot(x - a.x, y - a.y); return d < 8 ? [0, 0] : [(x - a.x) / d, (y - a.y) / d]; };
  const finish = (res, line) => { if (over) return; over = true; S.end = S.t; hud.line(line); BHS.win(); setTimeout(() => { live0 = false; done(res); }, 2000); };
  let live0 = true;

  // ---- each game: brain(a) gives a direction and whether to act; step(dt); draw(); act(a)
  const games = {
    pillow: (() => {
      const P = Array.from({length: 5}, (_, i) => ({x: 300 + i * 100, y: 330 + (i % 2 ? 60 : -60), vx: 0, vy: 0, by: null, hold: null}));
      return {
        brain(a, dt){
          const fl = P.find(p => p.by != null && p.by !== a.k && Math.hypot(p.x - a.x, p.y - a.y) < 170 && (p.vx * (a.x - p.x) + p.vy * (a.y - p.y)) > 0);
          if (fl && a.skill > a.luck) return [Math.sign(-fl.vy || 1) * .8, Math.sign(fl.vx || 1) * .8 * (a.y > 330 ? -1 : 1), false];
          if (!a.held){ const p = P.filter(p => p.hold == null && p.by == null).sort((p, q) => dist(p, a) - dist(q, a))[0]; return p ? [...go(a, p.x, p.y), false] : [...go(a, a.tx, a.ty), false]; }
          const t = live().filter(b => b !== a).sort((p, q) => dist(p, a) - dist(q, a))[0]; if (!t) return [0, 0, false]; const d = dist(t, a), g = go(a, t.x, t.y);
          if (d < 260 && a.aim <= 0){ a.fx = g[0] + (R() - .5) * (1 - a.skill) * .9; a.fy = g[1] + (R() - .5) * (1 - a.skill) * .9; return [g[0], g[1], true]; }
          return d > 200 ? [...g, false] : [...go(a, a.tx, a.ty), false];
        },
        act(a){ if (!a.held) return; const p = a.held, d = Math.hypot(a.fx, a.fy) || 1; a.held = null; p.hold = null; p.by = a.k; p.life = .75; p.x = a.x + a.fx / d * 26; p.y = a.y + a.fy / d * 26; p.vx = a.fx / d * 560; p.vy = a.fy / d * 560; a.cool = .4; a.aim = .5 + R() * .9; BHS.whoosh(); },
        step(dt){
          for (const p of P){ if (p.hold != null){ const a = A[p.hold]; p.x = a.x + a.fx * 18; p.y = a.y - 22; continue; }
            p.x += p.vx * dt; p.y += p.vy * dt;
            if (p.by != null){ p.life -= dt; const h = live().find(a => a.k !== p.by && !a.safe && Math.hypot(a.x - p.x, a.y - p.y) < 32);
              if (h){ h.lives--; h.stun = .55; h.safe = 1.5; h.vx = p.vx * .5; h.vy = p.vy * .5; if (h.held){ h.held.hold = null; h.held = null; } puff(p.x, p.y - 25, '#fff', 22); BHS.thump(); p.by = null; p.vx *= -.15; p.vy *= -.15; if (!h.lives){ h.out = S.t; puff(h.x, h.y - 20, BH_PC[h.k], 16); } }
              else if (p.life <= 0) p.by = null; }
            if (p.by == null){ p.vx *= Math.pow(.02, dt); p.vy *= Math.pow(.02, dt); if (Math.hypot(p.vx, p.vy) < 90){ const a = live().find(a => !a.held && !a.stun && Math.hypot(a.x - p.x, a.y - p.y) < 30); if (a){ a.held = p; p.hold = a.k; p.vx = p.vy = 0; } } }
            if (p.x < box.l || p.x > box.r){ p.vx *= -.5; p.x = Math.max(box.l, Math.min(box.r, p.x)); p.by = null; } if (p.y < box.t || p.y > box.b){ p.vy *= -.5; p.y = Math.max(box.t, Math.min(box.b, p.y)); p.by = null; } }
          if (live().length <= 1 || S.t > 50) finish(places(), live().length === 1 ? `${ps[live()[0].k].name}${ps[live()[0].k].me ? ' win' : ' wins'} the pillow fight!` : 'Lights out!');
        },
        under(){ c.fillStyle = '#4d3524'; c.fillRect(0, 0, W, H); c.fillStyle = '#6f8f7a'; c.fillRect(0, 0, W, 92); c.fillStyle = '#7f9f8a'; for (let x = 0; x < W; x += 40) c.fillRect(x, 0, 18, 92); c.fillStyle = '#8a5c38'; for (let y = 92; y < H; y += 34){ c.fillRect(0, y, W, 31); } c.fillStyle = '#7d2f45'; c.fillRect(40, 118, W - 80, H - 150); c.strokeStyle = '#e0b35a'; c.lineWidth = 5; c.strokeRect(54, 132, W - 108, H - 178);
          c.fillStyle = 'rgba(255,255,255,.07)'; for (let x = 110; x < 920; x += 90) for (let y = 175; y < 520; y += 90){ c.beginPath(); c.moveTo(x, y - 22); c.lineTo(x + 22, y); c.lineTo(x, y + 22); c.lineTo(x - 22, y); c.fill(); }
          for (let i = 0; i < 6; i++){ const x = 60 + i * 160; c.fillStyle = '#5b3722'; c.fillRect(x, 8, 76, 86); c.fillStyle = '#7a4a2c'; c.fillRect(x + 6, 14, 64, 80); c.fillStyle = '#e0b35a'; c.beginPath(); c.arc(x + 60, 58, 4, 0, 7); c.fill(); c.font = '800 15px "Nunito Sans", sans-serif'; c.textAlign = 'center'; c.fillText(31 + i, x + 38, 36); c.fillStyle = '#ffcf5e'; c.beginPath(); c.arc(x + 118, 34, 9, 0, 7); c.fill(); c.fillStyle = '#ffcf5e22'; c.beginPath(); c.arc(x + 118, 34, 30, 0, 7); c.fill(); } },
        item(){ for (const p of P){ c.save(); c.translate(p.x, p.y - (p.by != null ? 24 : 6)); c.rotate(p.by != null ? S.t * 14 : .3); c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.ellipse(0, p.by != null ? 0 : 7, 20, 8, 0, 0, 7); c.fill(); c.fillStyle = '#fffaf0'; c.strokeStyle = '#c9bfa8'; c.lineWidth = 2; c.beginPath(); c.moveTo(-20, -12); c.quadraticCurveTo(0, -7, 20, -12); c.quadraticCurveTo(15, 0, 20, 12); c.quadraticCurveTo(0, 7, -20, 12); c.quadraticCurveTo(-15, 0, -20, -12); c.fill(); c.stroke(); c.restore(); } },
        side: k => '♥'.repeat(Math.max(0, A[k].lives)) + '♡'.repeat(3 - Math.max(0, A[k].lives))};
    })(),
    bags: (() => {
      const B = []; let next = 0; const cart = [[95, 330], [905, 330]], tc = ['#e07a3a', '#2a9d8f'];
      const add = () => { const big = R() < .2; B.push({x: 500 + (R() - .5) * 60, y: 90, vx: 0, belt: true, team: R() < .5 ? 0 : 1, big, hold: null}); };
      return {
        brain(a){ const t = team(a.k); if (a.held) return [...go(a, cart[t][0], cart[t][1]), false];
          const near = A.find(b => team(b.k) !== t && b.held && dist(a, b) < 85 && !b.stun); if (near && a.skill > a.luck) return [...go(a, near.x, near.y), true];
          const b = B.filter(b => b.team === t && b.hold == null && b.y > 120 && !A.some(o => o !== a && team(o.k) === t && !o.held && o.want === b)).sort((p, q) => dist(p, a) - dist(q, a))[0]; a.want = b; return b ? [...go(a, b.x, b.y + 10), false] : [...go(a, 500 + (t ? 90 : -90), 200), false]; },
        act(a){ if (a.dash || a.cool) return; a.dash = .22; a.cool = 1.1; BHS.whoosh(); },
        step(dt){
          next -= dt; if (next <= 0){ add(); next = .95; }
          for (let i = B.length - 1; i >= 0; i--){ const b = B[i];
            if (b.hold != null){ const a = A[b.hold]; b.x = a.x; b.y = a.y - 4; const t = team(a.k); if (Math.hypot(a.x - cart[t][0], a.y - cart[t][1]) < 75){ S.score[t] += b.big ? 2 : 1; a.held = null; puff(a.x, a.y - 40, tc[t], 9); BHS.ding(); B.splice(i, 1); } continue; }
            if (b.belt){ b.y += 62 * dt; if (b.y > 580){ B.splice(i, 1); continue; } }
            const a = A.find(a => !a.held && !a.stun && !a.cool && team(a.k) === b.team && Math.hypot(a.x - b.x, a.y - b.y) < 34); if (a){ a.held = b; b.hold = a.k; b.belt = false; BHS.tick(); } }
          for (const a of A) if (a.dash) for (const o of A) if (team(o.k) !== team(a.k) && !o.safe && dist(a, o) < 38){ o.stun = .8; o.safe = 1.8; o.vx = a.fx * 420; o.vy = a.fy * 420; if (o.held){ o.held.hold = null; o.held = null; } puff(o.x, o.y - 30, '#fff', 8); BHS.thump(); }
          if (S.t > 40){ const w = S.score[0] === S.score[1] ? (R() < .5 ? 0 : 1) : S.score[0] > S.score[1] ? 0 : 1; const r = A.map(a => team(a.k) === w ? 0 : 1); const nm = teams[w].map(k => ps[k].me ? 'You' : ps[k].name).sort((a, b) => (b === 'You') - (a === 'You')).join(' and '); finish(r, S.score[0] === S.score[1] ? `A tie! ${nm} get it on a coin toss.` : `${nm} win, ${S.score[w]} to ${S.score[1 - w]}!`); }
        },
        under(){ c.fillStyle = '#d9c8a4'; c.fillRect(0, 0, W, H); for (let x = 0; x < W; x += 80) for (let y = 80; y < H; y += 80) if ((x + y) / 80 % 2){ c.fillStyle = '#cdb98f'; c.fillRect(x, y, 80, 80); }
          c.fillStyle = '#6e4a33'; c.fillRect(0, 0, W, 80); c.fillStyle = '#2b3138'; c.fillRect(430, 30, 140, 570); c.fillStyle = '#3c444d'; for (let y = (S.t * 62) % 30 + 50; y < 600; y += 30) c.fillRect(430, y, 140, 3); c.fillStyle = '#8e99a3'; c.fillRect(424, 30, 8, 570); c.fillRect(568, 30, 8, 570); c.fillStyle = '#4b3122'; c.fillRect(410, 0, 180, 62);
          cart.forEach(([x, y], t) => { c.fillStyle = 'rgba(0,0,0,.15)'; c.fillRect(x - 58, y + 34, 120, 14); c.strokeStyle = '#d4a63c'; c.lineWidth = 7; c.beginPath(); c.moveTo(x - 50, y + 36); c.lineTo(x - 50, y - 60); c.quadraticCurveTo(x, y - 105, x + 50, y - 60); c.lineTo(x + 50, y + 36); c.stroke(); c.fillStyle = tc[t]; c.fillRect(x - 56, y + 20, 112, 20); c.fillStyle = '#fff'; c.font = '700 34px Limelight, serif'; c.textAlign = 'center'; c.strokeStyle = tc[t]; c.lineWidth = 8; c.strokeText(S.score[t], x, y - 18); c.fillText(S.score[t], x, y - 18); }); },
        item(){ for (const b of B){ const w = b.big ? 26 : 18, y = b.hold != null ? b.y - 78 : b.y; c.fillStyle = tc[b.team]; c.strokeStyle = '#2b2118'; c.lineWidth = 2; c.beginPath(); c.roundRect(b.x - w, y - w * .75, w * 2, w * 1.5, 5); c.fill(); c.stroke(); c.beginPath(); c.arc(b.x, y - w * .75, 7, Math.PI, 0); c.stroke(); c.fillStyle = 'rgba(255,255,255,.55)'; if (b.team) c.fillRect(b.x - w, y - 3, w * 2, 6); else { c.fillRect(b.x - w * .6, y - w * .75, 5, w * 1.5); c.fillRect(b.x + w * .4, y - w * .75, 5, w * 1.5); } } },
        ring: k => tc[team(k)], clock: 40, side: k => ''};
    })(),
    raft: (() => {
      const cx = 500, cy = 335; let rx = 340, ry = 200; const rad = a => Math.hypot((a.x - cx) / rx, (a.y - cy) / ry);
      return {ease: 2.6, free: true,
        brain(a){ const r = rad(a), foe = live().filter(b => b !== a).sort((p, q) => dist(p, a) - dist(q, a))[0]; if (r > .66 + a.skill * .1) return [...go(a, cx, cy), false]; if (!foe) return [0, 0, false];
          const g = go(a, foe.x, foe.y), out = rad(foe) > r + .05, d = dist(a, foe); return [g[0] * (out ? 1 : .5), g[1] * (out ? 1 : .5), d < 105 && out && !a.cool && a.luck < a.skill * .09]; },
        act(a){ if (a.dash || a.cool) return; a.dash = .2; a.cool = 1; BHS.whoosh(); },
        step(dt){ const f = Math.max(.27, 1 - S.t / 48); rx = 340 * f; ry = 200 * f;
          for (const a of live()) if (a.dash) for (const o of live()) if (o !== a && !o.safe && dist(a, o) < 42){ o.stun = .3; o.safe = .45; o.vx = a.fx * 500; o.vy = a.fy * 500; a.vx *= .3; a.vy *= .3; a.dash = 0; puff(o.x, o.y - 25, '#fff', 7); BHS.thump(); }
          for (const a of live()) if (rad(a) > 1.02){ a.out = S.t; a.fall = .001; puff(a.x, a.y, '#dff6ff', 24); BHS.drop(); }
          A.forEach(a => { if (a.fall) a.fall += dt; }); if (live().length <= 1) finish(places(), live().length ? `${ps[live()[0].k].name}${ps[live()[0].k].me ? ' are' : ' is'} the only one still dry!` : 'Everybody’s wet!'); },
        under(){ c.fillStyle = '#eadfc4'; c.fillRect(0, 0, W, H); c.fillStyle = '#d9cba8'; for (let x = 0; x < W; x += 60) c.fillRect(x, 0, 2, H); for (let y = 0; y < H; y += 60) c.fillRect(0, y, W, 2); c.fillStyle = '#fff'; c.beginPath(); c.roundRect(36, 66, W - 72, H - 96, 70); c.fill(); c.fillStyle = '#2aa9ca'; c.beginPath(); c.roundRect(50, 80, W - 100, H - 124, 60); c.fill();
          c.strokeStyle = '#ffffff55'; c.lineWidth = 4; for (let i = 0; i < 14; i++){ const x = 90 + (i * 211) % 800, y = 110 + (i * 97) % 420, w = Math.sin(S.t * 1.6 + i) * 8; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 22, y - 9 + w, x + 44, y); c.quadraticCurveTo(x + 66, y + 9 - w, x + 88, y); c.stroke(); }
          for (let i = 0; i < 4; i++){ const x = 150 + i * 232; c.fillStyle = '#fff'; c.fillRect(x, 18, 76, 34); c.fillStyle = ['#e4572e', '#2f6fd6', '#f2b01e', '#8a4fc7'][i]; for (let q = 0; q < 76; q += 20) c.fillRect(x + q, 18, 10, 34); }
          const bob = Math.sin(S.t * 2) * 3; c.fillStyle = '#0b5f7a66'; c.beginPath(); c.ellipse(cx, cy + 22, rx + 24, ry + 18, 0, 0, 7); c.fill(); for (let i = 0; i < 24; i++){ c.fillStyle = i % 2 ? '#fff' : '#e4572e'; c.beginPath(); c.moveTo(cx, cy + bob); c.ellipse(cx, cy + bob, rx + 20, ry + 15, 0, i * Math.PI / 12, (i + 1) * Math.PI / 12 + .01); c.fill(); } c.fillStyle = '#ffe08a'; c.beginPath(); c.ellipse(cx, cy + bob, rx, ry, 0, 0, 7); c.fill(); c.strokeStyle = '#f0b93c'; c.lineWidth = 5; for (const q of [.72, .4]){ c.beginPath(); c.ellipse(cx, cy + bob, rx * q, ry * q, 0, 0, 7); c.stroke(); } },
        item(){}, side: k => A[k].out ? 'out' : ''};
    })(),
    sun: (() => {
      let B = [], phase = 'walk', left = 2.6, rd = 0; const COL = ['#e4572e', '#2f6fd6', '#f2b01e', '#8a4fc7'];
      return {
        brain(a, dt){ if (phase === 'walk') { const t = S.t * .7 + a.k * Math.PI / 2; return [...go(a, 500 + Math.cos(t) * 300, 335 + Math.sin(t) * 150).map(v => v * .7), false]; } if (a.seat) return [0, 0, false]; a.slow -= dt; if (a.slow > 0) return [0, 0, false];
          const b = B.filter(b => b.by == null).sort((p, q) => dist(p, a) - dist(q, a))[0]; if (!b) return [0, 0, false]; const foe = live().find(o => o !== a && !o.seat && dist(a, o) < 48); return [...go(a, b.x, b.y), !!foe && a.luck < .02 + a.skill * .03]; },
        act(a){ if (a.dash || a.cool || a.seat) return; a.dash = .18; a.cool = 1.2; BHS.whoosh(); },
        step(dt){ left -= dt; for (const a of live()) if (a.seat){ a.vx = a.vy = 0; a.x = a.seat.x; a.y = a.seat.y + 4; }
          for (const a of live()) if (a.dash) for (const o of live()) if (o !== a && !o.safe && !o.seat && dist(a, o) < 38){ o.stun = .45; o.safe = .9; o.vx = a.fx * 480; o.vy = a.fy * 480; BHS.thump(); }
          if (phase === 'walk'){ S.beat = (S.beat || 0) - dt; if (S.beat <= 0){ S.beat = .34; BHS.note(); } if (left <= 0){ phase = 'run'; rd++; B = []; const n = live().length - 1; for (let t = 0; B.length < n && t < 400; t++){ const b = {x: 130 + R() * 740, y: 170 + R() * 340, by: null, c: COL[(B.length + rd) % 4]}; if (B.every(q => Math.hypot(q.x - b.x, q.y - b.y) > 150) && live().every(a => Math.hypot(a.x - b.x, a.y - b.y) > 90)) B.push(b); } A.forEach(a => { a.slow = .22 + (1 - a.skill) * .5 + R() * .15; }); BHS.bell(); } }
          else if (phase === 'run'){ for (const b of B) if (b.by == null){ const a = live().filter(a => !a.seat && !a.stun && Math.hypot(a.x - b.x, a.y - b.y) < 34).sort((p, q) => dist(p, b) - dist(q, b))[0]; if (a){ b.by = a.k; a.seat = b; BHS.ding(); } } if (B.every(b => b.by != null)){ live().filter(a => !a.seat).forEach(a => { a.out = S.t; puff(a.x, a.y - 20, BH_PC[a.k], 14); }); phase = 'rest'; left = 1.3; if (live().length <= 1) finish(places(), `${ps[live()[0].k].name} ${ps[live()[0].k].me ? 'get' : 'gets'} the last sunbed!`); } }
          else if (left <= 0){ live().forEach(a => { a.seat = null; }); B = []; phase = 'walk'; left = 2 + R() * 2.6; } if (S.t > 90) finish(places(), 'The sun’s gone in!'); },
        under(){ c.fillStyle = '#f0d9a0'; c.fillRect(0, 0, W, H); c.fillStyle = '#e6cb8b'; for (let i = 0; i < 60; i++){ c.beginPath(); c.ellipse((i * 173) % W, 110 + (i * 89) % 480, 14, 4, 0, 0, 7); c.fill(); } c.fillStyle = '#2b93b8'; c.fillRect(0, 0, W, 66); c.fillStyle = '#58b7cc'; c.fillRect(0, 50 + Math.sin(S.t) * 4, W, 24); c.fillStyle = '#fff9'; for (let x = 0; x < W; x += 50){ c.beginPath(); c.ellipse(x + Math.sin(S.t) * 8, 76 + Math.sin(S.t) * 4, 30, 6, 0, 0, 7); c.fill(); }
          for (const b of B){ c.save(); c.translate(b.x, b.y); c.fillStyle = 'rgba(90,60,10,.25)'; c.beginPath(); c.ellipse(4, 8, 48, 22, 0, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.roundRect(-44, -22, 88, 40, 8); c.fill(); c.fillStyle = b.c; for (let q = -38; q < 36; q += 18) c.fillRect(q, -19, 9, 34); c.fillStyle = '#fff'; c.beginPath(); c.roundRect(26, -19, 16, 34, 5); c.fill(); c.restore(); }
          if (phase === 'walk'){ c.fillStyle = '#7a4a2c'; c.font = '700 30px serif'; c.textAlign = 'center'; for (let i = 0; i < 3; i++) c.fillText('♪', 440 + i * 60, 120 + Math.sin(S.t * 5 + i) * 9); } },
        item(){}, side: k => A[k].out ? 'out' : ''};
    })(),
    spray: (() => {
      const P = [[270, 250, 1], [730, 250, -1], [500, 445, 1]].map(([x, y, d], i) => ({x, y, d, a: i * 2.1, sp: .9 + i * .12, flip: 5 + i * 2})), LEN = 265;
      const rel = (p, a) => { let q = Math.atan2(a.y - p.y, a.x - p.x) - p.a; q = ((q * p.d) % 6.2832 + 6.2832) % 6.2832; return q; };
      return {
        brain(a){ let jump = false, mv = go(a, a.tx, a.ty); for (const p of P){ const d = Math.hypot(a.x - p.x, a.y - p.y); if (d < 70) mv = [(a.x - p.x) / d, (a.y - p.y) / d]; if (d < LEN + 12 && rel(p, a) / (p.sp + S.t * .035) < .2 && a.luck < .5 + a.skill * .5) jump = true; } return [mv[0] * .6, mv[1] * .6, jump]; },
        act(a){ if (a.jump || a.cool) return; a.jump = .55; a.cool = .7; BHS.step(); },
        step(dt){ for (const a of A) a.jump = Math.max(0, (a.jump || 0) - dt);
          for (const p of P){ const w = p.sp + S.t * .035, was = p.a; p.a += p.d * w * dt; p.flip -= dt; if (p.flip <= 0){ p.flip = 4 + R() * 5; p.d *= -1; }
            for (const a of live()){ const d = Math.hypot(a.x - p.x, a.y - p.y); if (d > LEN || a.jump > .06 || a.safe) continue; let q = Math.atan2(a.y - p.y, a.x - p.x) - p.a; q = Math.atan2(Math.sin(q), Math.cos(q)); if (Math.abs(q) * d < 15 && Math.abs(q) < 1){ a.lives--; a.stun = .35; a.safe = 1.3; a.vx = (a.x - p.x) / d * 200; a.vy = (a.y - p.y) / d * 200; puff(a.x, a.y - 25, '#bfeaff', 20); BHS.drop(); if (!a.lives){ a.out = S.t; } } } }
          if (live().length <= 1 || S.t > 45) finish(places(), live().length === 1 ? `${ps[live()[0].k].name}${ps[live()[0].k].me ? ' are' : ' is'} the last one dry!` : 'Somebody’s found the tap!'); },
        under(){ c.fillStyle = '#4c9a55'; c.fillRect(0, 0, W, H); c.fillStyle = '#56a75f'; for (let x = 0; x < W; x += 120) c.fillRect(x, 0, 60, H); c.fillStyle = '#2f7a45'; c.beginPath(); c.roundRect(20, 20, W - 40, 62, 20); c.fill(); c.fillRect(20, 50, 34, H); c.fillRect(W - 54, 50, 34, H); for (let i = 0; i < 46; i++){ c.fillStyle = ['#ff8fa8', '#fff', '#ffd25e'][i % 3]; c.beginPath(); c.arc(40 + i * 20.5, 40 + i * 7 % 26, 6, 0, 7); c.fill(); } },
        item(){ for (const p of P){ c.save(); c.translate(p.x, p.y); c.fillStyle = '#26323a'; c.beginPath(); c.ellipse(0, 3, 17, 11, 0, 0, 7); c.fill(); c.fillStyle = '#e0b35a'; c.beginPath(); c.arc(0, -6, 9, 0, 7); c.fill(); c.rotate(p.a); const g = c.createLinearGradient(0, 0, LEN, 0); g.addColorStop(0, '#e9fbff'); g.addColorStop(1, '#8fdcf522'); c.fillStyle = g; c.beginPath(); c.moveTo(6, -4); c.lineTo(LEN, -15); c.lineTo(LEN, 15); c.lineTo(6, 4); c.fill(); c.fillStyle = '#fff'; for (let i = 0; i < 8; i++){ c.beginPath(); c.arc((S.t * 420 + i * 34) % LEN, Math.sin(i * 3 + S.t * 9) * 8, 3, 0, 7); c.fill(); } c.restore(); } },
        early: true, side: k => '♥'.repeat(Math.max(0, A[k].lives)) + '♡'.repeat(3 - Math.max(0, A[k].lives))};
    })(),
    floor: (() => {
      const cols = 6, rows = 4, tw = (box.r - box.l) / cols, th = (box.b - box.t) / rows; let T = [], call = 0, phase = 'look', left = 0, n = 0;
      const deal = () => { T = Array.from({length: cols * rows}, (_, i) => i % BH_TILES.length).sort(() => R() - .5); call = Math.floor(R() * BH_TILES.length); phase = 'run'; n++; if (n > 3){ const same = T.map((t, i) => t === call ? i : -1).filter(i => i >= 0), keep = Math.max(1, n > 7 ? 1 : n > 5 ? 2 : 3); same.slice(keep).forEach(i => { T[i] = (call + 1 + Math.floor(R() * 4)) % 5; }); } left = Math.max(1.35, 3.6 - n * .26); S.full = left; A.forEach(a => { a.goal = null; a.slow = .25 + R() * (1.15 - a.skill) * (left * .55); }); BHS.ding(); };
      const at = a => Math.min(cols - 1, Math.max(0, Math.floor((a.x - box.l) / tw))) + cols * Math.min(rows - 1, Math.max(0, Math.floor((a.y - box.t) / th)));
      const mid = i => [box.l + (i % cols + .5) * tw, box.t + (Math.floor(i / cols) + .5) * th];
      return {
        brain(a, dt){ if (phase !== 'run') return [...go(a, a.goal != null ? mid(a.goal)[0] : a.x, a.goal != null ? mid(a.goal)[1] : a.y), phase === 'drop' && R() < .006];
          a.slow -= dt; if (a.slow > 0) return [...go(a, a.tx, a.ty), false]; if (a.goal == null){ const c2 = T.map((t, i) => t === call ? i : -1).filter(i => i >= 0).sort((p, q) => Math.hypot(mid(p)[0] - a.x, mid(p)[1] - a.y) - Math.hypot(mid(q)[0] - a.x, mid(q)[1] - a.y)); a.goal = c2[0]; }
          const [x, y] = mid(a.goal), o = live().find(b => b !== a && dist(a, b) < 45); return [...go(a, x + (a.k - 1.5) * 20, y + (a.k % 2 ? 14 : -10)), !!o && R() < .012]; },
        act(a){ if (a.dash || a.cool) return; a.dash = .2; a.cool = 1.3; BHS.whoosh(); },
        step(dt){ if (!n) deal(); left -= dt;
          for (const a of live()) if (a.dash) for (const o of live()) if (o !== a && !o.safe && dist(a, o) < 38){ o.stun = .35; o.safe = .9; o.vx = a.fx * 520; o.vy = a.fy * 520; BHS.thump(); }
          if (phase === 'run' && left <= 0){ phase = 'drop'; left = 1.3; BHS.drop(); }
          else if (phase === 'drop'){ for (const a of live()) if (T[at(a)] !== call){ a.out = S.t; a.fall = .001; puff(a.x, a.y - 20, BH_PC[a.k], 10); } if (left <= 0 && live().length > 1) deal(); }
          A.forEach(a => { if (a.fall) a.fall += dt; });
          if (live().length <= 1 || S.t > 70) finish(places(), live().length === 1 ? `${ps[live()[0].k].name}${ps[live()[0].k].me ? ' are' : ' is'} the last one dancing!` : 'Everybody fell in!'); },
        under(){ c.fillStyle = '#1d2b46'; c.fillRect(0, 0, W, H); c.fillStyle = '#2a7f96'; c.fillRect(box.l - 20, box.t - 10, box.r - box.l + 40, box.b - box.t + 40); c.fillStyle = 'rgba(255,255,255,.12)'; for (let i = 0; i < 12; i++) c.fillRect(box.l + (i * 173 + S.t * 30) % 800, box.t + 20 + i * 37, 70, 4);
          T.forEach((t, i) => { const drop = phase === 'drop' && t !== call, x = box.l + i % cols * tw, y = box.t + Math.floor(i / cols) * th; if (drop) return; c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(x + 3, y + 10, tw - 6, th - 6); c.fillStyle = BH_TILES[t][0]; c.beginPath(); c.roundRect(x + 3, y + 3, tw - 6, th - 8, 8); c.fill(); c.globalAlpha = .85; bhSign(c, x + tw / 2, y + th / 2, 24, t); c.globalAlpha = 1; });
          c.fillStyle = BH_TILES[call][0]; c.strokeStyle = '#e0b35a'; c.lineWidth = 6; c.beginPath(); c.roundRect(445, 8, 110, 84, 12); c.fill(); c.stroke(); bhSign(c, 500, 48, 27, call); if (phase === 'run'){ const f = Math.max(0, left / S.full); c.fillStyle = '#ffffff33'; c.fillRect(570, 44, 250, 12); c.fillRect(180, 44, 250, 12); c.fillStyle = '#ffe9a8'; c.fillRect(570, 44, 250 * f, 12); c.fillRect(430 - 250 * f, 44, 250 * f, 12); } },
        item(){}, side: k => A[k].out ? 'out' : ''};
    })()};
  const g = games[kind]; bhHit = 0;
  function frame(now){
    if (!live0) return; requestAnimationFrame(frame); let dt = Math.min(.04, (now - (last || now)) / 1000); last = now;
    // once you're out, the rest plays out faster
    const me = A.find(a => a.me), reps = me && me.out && !over ? 3 : 1;
    for (let q = 0; q < reps; q++) tick(dt); draw(); hud.side(A.map((a, k) => g.side(k))); hud.clock(g.clock ? Math.max(0, Math.ceil(g.clock - S.t)) : '');
  }
  function tick(dt){
    S.t += dt;
    for (const a of A){ if (a.out) continue; for (const q of ['stun', 'dash', 'cool', 'safe']) a[q] = Math.max(0, a[q] - dt); a.aim = Math.max(0, (a.aim ?? .8) - dt); a.think -= dt; if (a.think <= 0){ a.think = .5 + R(); a.tx = box.l + 60 + R() * 740; a.ty = box.t + 50 + R() * 340; a.luck = R(); }
      let mx = 0, my = 0, act = false; if (!over && !a.stun){ if (a.me){ [mx, my] = bhMove(); act = bhTook(); } else [mx, my, act] = g.brain(a, dt); }
      if (mx || my){ if (!(act && !a.me && kind === 'pillow')){ a.fx = mx; a.fy = my; } a.walk += dt * 13; } else a.walk = 0;
      if (act) g.act(a);
      const sp = a.stun ? 0 : a.dash ? 620 : (a.me ? 235 : 190 + a.skill * 40) * (a.held && a.held.big ? .62 : 1), ease = a.stun ? 4 : a.dash ? 14 : g.ease || 14, tx = a.dash ? a.fx * sp : mx * sp, ty = a.dash ? a.fy * sp : my * sp;
      a.vx += (tx - a.vx) * Math.min(1, ease * dt); a.vy += (ty - a.vy) * Math.min(1, ease * dt); a.x += a.vx * dt; a.y += a.vy * dt; if (!g.free){ a.x = Math.max(box.l, Math.min(box.r, a.x)); a.y = Math.max(box.t + 10, Math.min(box.b, a.y)); } }
    for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++){ const a = A[i], b = A[j]; if (a.out || b.out) continue; const d = dist(a, b) || 1; if (d < 30){ const m = (30 - d) / 2; a.x -= (b.x - a.x) / d * m; a.y -= (b.y - a.y) / d * m; b.x += (b.x - a.x) / d * m; b.y += (b.y - a.y) / d * m; } }
    if (!over) g.step(dt);
    for (let i = puffs.length - 1; i >= 0; i--){ const p = puffs[i]; p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 420 * dt; p.vx *= .97; if (p.t <= 0) puffs.splice(i, 1); }
  }
  function draw(){
    g.under(); if (kind === 'pillow' || g.early) g.item();
    [...A].sort((a, b) => a.y - b.y).forEach(a => { if (a.fall){ if (a.fall < .6) bhPawn(c, a.x, a.y + a.fall * 90, sz * (1 - a.fall * 1.4), a.k, {sad: 1}); return; } if (a.out) return;
      if (g.ring || a.me){ c.strokeStyle = g.ring ? g.ring(a.k) : '#fff'; c.lineWidth = 4; c.beginPath(); c.ellipse(a.x, a.y, 25, 11, 0, 0, 7); c.stroke(); } if (a.safe && Math.floor(S.t * 14) % 2 && !a.stun) c.globalAlpha = .45;
      bhPawn(c, a.x, a.y, sz, a.k, {f: a.fx < 0 ? -1 : 1, hop: a.jump ? Math.sin(a.jump / .55 * Math.PI) * 62 : a.seat ? 8 : Math.abs(Math.sin(a.walk)) * 7, rot: a.stun ? Math.sin(S.t * 22) * .25 : 0, sad: a.stun > 0}); c.globalAlpha = 1;
      if (a.me){ c.fillStyle = '#fff'; c.beginPath(); c.moveTo(a.x - 8, a.y - 88); c.lineTo(a.x + 8, a.y - 88); c.lineTo(a.x, a.y - 77); c.fill(); } });
    if (kind !== 'pillow' && !g.early) g.item(); for (const p of puffs){ c.globalAlpha = Math.min(1, p.t * 2); c.fillStyle = p.col; c.beginPath(); c.arc(p.x, p.y, p.r, 0, 7); c.fill(); } c.globalAlpha = 1;
  }
  draw(); hud.ready().then(() => { bhHit = 0; last = 0; requestAnimationFrame(frame); });
}); }

// the front desk duel: first to three. Red and yellow lamps are fakes; hitting the bell on one gives the point away.
function bhBell(a, b, ps, cv, hud){ return new Promise(done => {
  const W = 1000, H = 600, c = cv.getContext('2d'), R = Math.random; cv.width = W * 1.5; cv.height = H * 1.5; c.setTransform(1.5, 0, 0, 1.5, 0, 0);
  const who = [a, b], sc = [0, 0]; let lamp = 'off', lit = 0, plan = [], t0 = 0, open = false, botAt = [0, 0], on = true, hit = [0, 0], msg = ''; const names = who.map(k => ps[k].me ? 'You' : ps[k].name);
  const deal = () => { open = true; lamp = 'off'; hit = [0, 0]; msg = ''; hud.line(''); plan = []; let t = 900 + R() * 1200; const fakes = Math.floor(R() * 3); for (let i = 0; i < fakes; i++){ plan.push([t, R() < .5 ? 'red' : 'gold']); t += 420 + R() * 300; plan.push([t, 'off']); t += 350 + R() * 800; } plan.push([t, 'green']); t0 = performance.now(); bhHit = 0; who.forEach((k, i) => { botAt[i] = ps[k].me ? 0 : t + 300 + R() * 230; if (!ps[k].me && fakes && R() < .13) botAt[i] = plan[0][0] + 260; }); };
  const press = i => { if (!open) return; open = false; hit[i] = 1; BHS.bell(); const good = lamp === 'green', w = good ? i : 1 - i; sc[w]++; msg = good ? `${names[i]} got it!` : `Too early! ${names[w]} get${names[w] === 'You' ? '' : 's'} the point.`; hud.line(msg); setTimeout(() => { if (sc[w] >= 3){ hud.line(`${names[w]} win${names[w] === 'You' ? '' : 's'} the duel!`); BHS.win(); setTimeout(() => { on = false; cv.onclick = null; done(who[w]); }, 1700); } else deal(); }, 1400); };
  cv.onclick = () => { const i = who.findIndex(k => ps[k].me); if (i >= 0) press(i); };
  function frame(now){ if (!on) return; requestAnimationFrame(frame); const t = now - t0;
    if (open){ while (plan.length && t >= plan[0][0]){ lamp = plan.shift()[1]; if (lamp !== 'off') BHS.tick(); } const mi = who.findIndex(k => ps[k].me); if (mi >= 0 && bhTook()) press(mi); who.forEach((k, i) => { if (open && botAt[i] && t >= botAt[i]) press(i); }); }
    c.fillStyle = '#1f4f4a'; c.fillRect(0, 0, W, H); c.fillStyle = '#286660'; for (let x = 0; x < W; x += 100) c.fillRect(x, 0, 50, 330); c.fillStyle = '#5b3722'; c.fillRect(300, 50, 400, 190); c.fillStyle = '#3d2415'; for (let i = 0; i < 24; i++){ const x = 316 + i % 8 * 47, y = 64 + Math.floor(i / 8) * 57; c.fillRect(x, y, 40, 48); c.fillStyle = '#e0b35a'; if (i * 7 % 5) c.fillRect(x + 17, y + 12, 5, 17); c.fillStyle = '#3d2415'; }
    const col = {off: '#56636b', red: '#e8402c', gold: '#ffc02e', green: '#3fe07a'}[lamp]; if (lamp !== 'off'){ const g = c.createRadialGradient(500, 270, 10, 500, 270, 230); g.addColorStop(0, col); g.addColorStop(1, 'transparent'); c.globalAlpha = .5; c.fillStyle = g; c.fillRect(200, 40, 600, 460); c.globalAlpha = 1; }
    who.forEach((k, i) => bhPawn(c, i ? 760 : 240, 470, 2.7, k, {f: i ? -1 : 1, hop: hit[i] ? 20 : Math.abs(Math.sin(now / 500 + i)) * 3, sad: sc[1 - i] >= 3}));
    c.fillStyle = '#7a4a2c'; c.fillRect(0, 430, W, 170); c.fillStyle = '#95603b'; c.fillRect(0, 418, W, 24); c.fillStyle = '#e0b35a'; c.fillRect(0, 442, W, 5);
    c.fillStyle = '#d4a63c'; c.fillRect(492, 300, 16, 60); c.fillStyle = col; c.beginPath(); c.arc(500, 275, 42, 0, 7); c.fill(); c.strokeStyle = '#d4a63c'; c.lineWidth = 7; c.stroke(); c.fillStyle = '#fff6'; c.beginPath(); c.arc(486, 260, 11, 0, 7); c.fill();
    if (lamp === 'red'){ c.fillStyle = '#fff'; c.fillRect(480, 269, 40, 12); } if (lamp === 'green'){ c.strokeStyle = '#fff'; c.lineWidth = 9; c.beginPath(); c.moveTo(482, 276); c.lineTo(496, 290); c.lineTo(520, 260); c.stroke(); }
    c.fillStyle = '#e9c65e'; c.beginPath(); c.arc(500, 425, 62, Math.PI, 0); c.fill(); c.fillStyle = '#fff5'; c.beginPath(); c.ellipse(478, 392, 10, 20, .6, 0, 7); c.fill(); c.fillStyle = '#b98b2c'; c.fillRect(428, 420, 144, 13); c.beginPath(); c.arc(500, hit[0] || hit[1] ? 366 : 358, 9, 0, 7); c.fill();
    who.forEach((k, i) => { for (let j = 0; j < 3; j++){ c.fillStyle = j < sc[i] ? '#ffe08a' : '#0005'; c.strokeStyle = '#e0b35a'; c.lineWidth = 3; c.beginPath(); c.arc((i ? 700 : 180) + j * 60, 530, 20, 0, 7); c.fill(); c.stroke(); } });
  }
  requestAnimationFrame(frame); hud.ready().then(deal);
}); }
