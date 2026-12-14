/* ---------- Rocket race: gravity hop ----------
   First the rocket workshop: pick a nose, an engine and fins (and a paint colour). Each part changes how your rocket looks
   and gives it one strength, and the three rivals build their own. Then the race, on a star chart seen from above: you hop
   from world to world toward the far planet. The worlds sit in columns and every one circles its own orbit, so the
   distances keep changing. In orbit, a right answer lets you pick where to burn for: a world in the next column, or two
   columns ahead when your hop speed is high enough. Leaving a world swings you off it, so bigger worlds launch you faster
   (moon +0, planet +1, giant +2), but a giant's deep gravity takes two right answers in a row to climb out of. A wrong
   answer in orbit sends your burn wide, toward a world you didn't pick. In flight, a right answer is a full burn and a
   wrong one drifts you off course (you cover half the distance). Asteroid belts lie across some gaps, with one clear
   channel: a wrong answer while you fly through the rocks dents your hull and slows you by 1.
   At the far planet you land, seen from the side: a right answer lets you brake, steer toward the pad or coast, and
   coasting or a wrong answer lets gravity speed your fall by 1. Touch down at speed 3 or less to land; faster and you have
   to climb back up and try again. Landing off the pad costs 2 rounds for each step you roll over to it. First rocket down
   wins. No timer. */
const GM_ROCKET = (() => {
  const W = 1200, H = 560, X0 = 150, SP = 330, U = 60, ALT = 10, SAFE = 3, GY = 470, LX = 600, LS = 58, LH = 30;
  const COLS = ['#ff7a45', '#3be0ff', '#7dc36b', '#ffd34d', '#b9a7ff', '#ff5d8f'];
  const CNAME = ['Ember orange', 'Ice blue', 'Fern green', 'Solar yellow', 'Lilac', 'Rose'];
  const PART = {
    nose: {needle: {n: 'Needle nose', tip: 'Reach two columns ahead from hop speed 3 instead of 4'},
      dome: {n: 'Dome nose', tip: 'Shrugs off the first asteroid hit on every hop'},
      scoop: {n: 'Scoop nose', tip: 'Every world launches you 1 faster'}},
    engine: {blaze: {n: 'Blaze engine', tip: 'Every hop is 1 faster, but a wrong answer in flight only gets you a quarter of the way'},
      steady: {n: 'Steady engine', tip: 'A wrong answer in flight still gets you three quarters of the way'},
      twin: {n: 'Twin engine', tip: 'Climbing out of a giant takes one right answer, not two'}},
    fins: {grid: {n: 'Grid fins', tip: 'Landing brakes slow you by 3 instead of 2'},
      wide: {n: 'Wide fins', tip: 'Steering moves you 2 steps toward the pad instead of 1'},
      swept: {n: 'Swept fins', tip: 'You come into the planet’s sky 1 slower'}},
  };
  const SLOTS = [['nose', 'Nose'], ['engine', 'Engine'], ['fins', 'Fins']];
  const KIND = {moon: {r: 13, a: 0, n: 'moon'}, planet: {r: 23, a: 1, n: 'planet'}, giant: {r: 38, a: 2, n: 'giant planet'}, home: {r: 34, a: 1, n: 'home'}, dest: {r: 62, a: 0, n: 'planet'}};
  const NAMES = {moon: ['Pip', 'Nib', 'Tock', 'Wisp', 'Fennel', 'Dot', 'Quill', 'Brisk', 'Lumo', 'Sprig'],
    planet: ['Kessa', 'Mirro', 'Pell', 'Zuri', 'Ondo', 'Lyre', 'Teska', 'Varn', 'Corra', 'Isel'],
    giant: ['Vasta', 'Orrum', 'Belloc', 'Tyrian', 'Magnor', 'Halvane', 'Grendal']};
  const PCOL = [['#e9a35c', '#b86a2c'], ['#7cc6a0', '#3f8a68'], ['#c49be8', '#7d55a8'], ['#e8d07a', '#b29433'], ['#e57f8a', '#a8434f'], ['#79a8e8', '#3f66a8']];
  const DEST = [{n: 'Rubra', c: ['#e2704a', '#8c3220'], sky: ['#1a0c1e', '#6a2a2a', '#c4683f'], g: ['#b04a2e', '#6e2818']},
    {n: 'Glacis', c: ['#bfe8ff', '#5a8fc0'], sky: ['#0a1030', '#28406e', '#7fa8d0'], g: ['#d8ecf8', '#8fb0cc']},
    {n: 'Verdana', c: ['#8fd07a', '#3f7a36'], sky: ['#081a1a', '#1f4a40', '#6aa07a'], g: ['#6a9a4a', '#3a5a2a']}];
  let R0, ST, $;
  const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
  const f0 = n => n.toFixed(0), f1 = n => n.toFixed(1);
  const colX = c => X0 + c * SP;
  const BR = b => KIND[b.k].r;
  const me = () => R0.ps.find(p => p.me);
  function feed(h){ const f = $('#rcFeed'); if (f) f.innerHTML = h; }

  /* ---- the rocket, built from its parts (pointing up, about 160 tall, centred on its middle) ---- */
  const flame = (x, y, s) => `<g class="rk-fl"><path d="M${f1(x - 6.5 * s)} ${y} Q${f1(x - 5 * s)} ${f1(y + 18 * s)} ${f1(x)} ${f1(y + 32 * s)} Q${f1(x + 5 * s)} ${f1(y + 18 * s)} ${f1(x + 6.5 * s)} ${y}Z" fill="#ff6a3d"/><path d="M${f1(x - 3.5 * s)} ${y} Q${f1(x - 2.5 * s)} ${f1(y + 12 * s)} ${f1(x)} ${f1(y + 21 * s)} Q${f1(x + 2.5 * s)} ${f1(y + 12 * s)} ${f1(x + 3.5 * s)} ${y}Z" fill="#ffd166"/></g>`;
  function rocketArt(b, c){
    const K = '#2b2f3a', sk = `stroke="${K}" stroke-width="3" stroke-linejoin="round"`;
    const mir = s => `${s}<g transform="scale(-1 1)">${s}</g>`;
    const eng = {
      blaze: `${flame(0, 47, 1.5)}<path d="M-11 33 H11 L17 47 H-17Z" fill="#5b616b" ${sk}/><path d="M-15 43 H15" stroke="#ff8a2a" stroke-width="2.5"/>`,
      steady: `${flame(0, 44, 1.1)}<path d="M-9 33 H9 L12 44 H-12Z" fill="#5b616b" ${sk}/>`,
      twin: `${flame(-8, 43, .8)}${flame(8, 43, .8)}<path d="M-13 33 H-3 L-1 43 H-15Z" fill="#5b616b" ${sk}/><path d="M3 33 H13 L15 43 H1Z" fill="#5b616b" ${sk}/>`,
    }[b.engine];
    const back = {
      swept: mir(`<path d="M-13 4 L-31 34 L-29 43 L-13 32Z" fill="${c}" ${sk}/>`),
      wide: mir(`<path d="M-13 12 L-40 28 L-40 42 L-13 34Z" fill="${c}" ${sk}/>`),
      grid: mir(`<path d="M-13 20 L-23 38 L-13 34Z" fill="${c}" ${sk}/>`),
    }[b.fins];
    const front = b.fins === 'grid' ? mir(`<rect x="-29" y="-16" width="13" height="13" rx="2" fill="none" stroke="${K}" stroke-width="5"/><rect x="-29" y="-16" width="13" height="13" rx="2" fill="none" stroke="${c}" stroke-width="2.6"/><path d="M-22.5 -16 v13 M-29 -9.5 h13" stroke="${c}" stroke-width="1.6"/><path d="M-16 -10 H-13" stroke="${K}" stroke-width="3"/>`) : '';
    const nose = {
      needle: `<path d="M0 -80 V-70" stroke="${K}" stroke-width="2.5" stroke-linecap="round"/><path d="M-14 -20 C-12 -42 -4 -62 0 -72 C4 -62 12 -42 14 -20Z" fill="${c}" ${sk}/><path d="M-6 -40 C-4 -52 -2 -60 0 -64" stroke="#fff" stroke-width="2.5" opacity=".45" fill="none" stroke-linecap="round"/>`,
      dome: `<path d="M-14 -20 C-14 -40 -8 -47 0 -47 C8 -47 14 -40 14 -20Z" fill="${c}" ${sk}/><path d="M-8 -34 C-7 -39 -3 -42 2 -42" stroke="#fff" stroke-width="3" opacity=".5" fill="none" stroke-linecap="round"/>`,
      scoop: `<path d="M-14 -20 C-14 -34 -11 -48 -7 -53 H7 C11 -48 14 -34 14 -20Z" fill="${c}" ${sk}/><ellipse cx="0" cy="-53" rx="7.5" ry="3.2" fill="#1b1d24" stroke="${K}" stroke-width="2"/><path d="M-12.5 -33 H12.5" stroke="${K}" stroke-width="2" opacity=".45"/>`,
    }[b.nose];
    return `<g>${eng}${back}<path d="M-14 -20 C-16 0 -15 18 -13 34 H13 C15 18 16 0 14 -20Z" fill="#f3f5fa" ${sk}/><path d="M7 -19 C10 0 9 18 8 33 H13 C15 18 16 0 14 -20Z" fill="#d3d9e6"/><path d="M-15 20 H15" stroke="${c}" stroke-width="4.5"/><path d="M-14 -20 C-16 0 -15 18 -13 34 H13 C15 18 16 0 14 -20Z" fill="none" ${sk}/><circle cy="-3" r="7.5" fill="#8fd3ff" ${sk}/><path d="M-3.5 -6 q2 -3 5 -2.5" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/>${nose}${front}</g>`;
  }
  const buildText = b => `${PART.nose[b.nose].n}, ${PART.engine[b.engine].n.toLowerCase()}, ${PART.fins[b.fins].n.toLowerCase()}`;

  /* ---- the worlds ---- */
  function bodyArt(b){
    const r = BR(b), id = `rkb${b.id}`;
    if (b.k === 'moon') return `<circle r="${r}" fill="#b9bcc6"/><circle cx="-4" cy="-3" r="3.4" fill="#8f939e"/><circle cx="4" cy="4" r="2.4" fill="#8f939e"/><circle cx="5" cy="-5" r="1.6" fill="#9a9ea8"/><circle r="${r}" fill="url(#rkShade)"/>`;
    if (b.k === 'home') return `<circle r="${r}" fill="#3f86d8"/><path d="M-22 -14 q10 -8 18 -2 q4 8 -6 12 q-10 2 -12 -10Z M6 8 q10 -6 16 2 q-2 12 -12 12 q-8 -4 -4 -14Z M4 -26 q8 2 10 8 q-6 2 -10 -2Z" fill="#6cc26a"/><circle r="${r}" fill="url(#rkShade)"/><circle r="${r + 5}" fill="none" stroke="#8fd3ff" stroke-width="3" opacity=".35"/>`;
    if (b.k === 'dest'){ const d = R0.dest.look; return `<circle r="${r + 14}" fill="${d.c[0]}" opacity=".14"/><circle r="${r}" fill="${d.c[0]}"/><circle cx="-18" cy="-14" r="9" fill="${d.c[1]}" opacity=".45"/><circle cx="20" cy="12" r="13" fill="${d.c[1]}" opacity=".4"/><circle cx="-6" cy="26" r="6" fill="${d.c[1]}" opacity=".45"/><circle r="${r}" fill="url(#rkShade)"/>`; }
    const [c1, c2] = PCOL[b.hue];
    if (b.k === 'planet') return `<circle r="${r}" fill="${c1}"/><path d="M${-r} -4 Q0 4 ${r} -6 L${r} 2 Q0 12 ${-r} 4Z" fill="${c2}" opacity=".45"/><circle r="${r}" fill="url(#rkShade)"/>${b.ring ? `<ellipse rx="${r + 12}" ry="6" fill="none" stroke="${c1}" stroke-width="3" opacity=".8" transform="rotate(-18)"/>` : ''}`;
    // a giant: bands, a storm spot, a faint glow for its deep gravity, and rings
    return `<circle r="${r + 16}" fill="${c1}" opacity=".08"/><circle r="${r + 8}" fill="${c1}" opacity=".1"/><clipPath id="${id}"><circle r="${r}"/></clipPath><g clip-path="url(#${id})"><rect x="${-r}" y="${-r}" width="${2 * r}" height="${2 * r}" fill="${c1}"/>${[-26, -12, 2, 16, 28].map((y, k) => `<path d="M${-r} ${y} Q0 ${y + (k % 2 ? 5 : -5)} ${r} ${y} V${y + 6} Q0 ${y + 6 + (k % 2 ? 5 : -5)} ${-r} ${y + 6}Z" fill="${c2}" opacity="${k % 2 ? .5 : .32}"/>`).join('')}<ellipse cx="12" cy="10" rx="7" ry="4.5" fill="${c2}" opacity=".7"/></g><circle r="${r}" fill="url(#rkShade)"/><ellipse rx="${r + 22}" ry="9" fill="none" stroke="#f3e2c0" stroke-width="3.5" opacity=".7" transform="rotate(-14)"/>`;
  }
  function course(NC){
    const used = new Set(), bodies = [];
    const nm = k => { const l = NAMES[k].filter(n => !used.has(n)), n = pick(l.length ? l : NAMES[k]); used.add(n); return n; };
    for (let c = 1; c <= NC; c++){
      const n = Math.random() < .3 ? 2 : 3, ys = n === 3 ? [118, 280, 442] : [170, 390];
      const kinds = gmShuffle(['moon', 'planet', 'giant', pick(['moon', 'planet'])]).slice(0, n);
      kinds.forEach((k, j) => bodies.push({id: `${c}${j}`, c, k, name: nm(k), ax: colX(c) + rnd(-34, 34), ay: ys[j] + rnd(-24, 24),
        rr: rnd(24, 54), ph: rnd(0, 6.28), w: (Math.random() < .5 ? -1 : 1) * rnd(.32, .62), hue: Math.floor(Math.random() * PCOL.length), ring: Math.random() < .4}));
    }
    const look = pick(DEST);
    const home = {id: 'h', c: 0, k: 'home', name: 'Homeport', ax: X0 - 20, ay: H / 2, rr: 0, ph: 0, w: 0};
    const dest = {id: 'd', c: NC + 1, k: 'dest', name: look.n, look, ax: colX(NC + 1) + 30, ay: H / 2, rr: 0, ph: 0, w: 0};
    // asteroid belts across some of the gaps between columns, each with one clear channel
    const belts = [], gaps = []; for (let c = 1; c < NC; c++) gaps.push(c);
    gmShuffle(gaps).slice(0, Math.max(1, Math.round(gaps.length * .5))).forEach(c => { const gy = rnd(120, H - 240); belts.push({x: colX(c) + SP / 2, seg: [[46, gy], [gy + 120, H - 46]]}); });
    return {NC, bodies, home, dest, belts};
  }
  const tpos = (b, T) => ({x: b.ax + b.rr * Math.cos(b.ph + b.w * T), y: b.ay + b.rr * .75 * Math.sin(b.ph + b.w * T)});
  const inBelt = (x, y) => R0.G.belts.some(b => Math.abs(x - b.x) <= 26 && b.seg.some(([a, z]) => y >= a && y <= z));
  const segBelt = (x1, y1, x2, y2) => { for (let k = 0; k <= 14; k++){ const t = k / 14; if (inBelt(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t)) return true; } return false; };

  /* ---- the rules ---- */
  const hsOf = p => Math.min(6, (p.at.k === 'home' ? 3 : 2 + KIND[p.at.k].a + (p.kit.nose === 'scoop' ? 1 : 0)) + (p.kit.engine === 'blaze' ? 1 : 0));
  const reachOf = p => p.kit.nose === 'needle' ? 3 : 4;
  const deep = p => p.at && p.at.k === 'giant' && p.kit.engine !== 'twin';
  const wrongF = p => p.kit.engine === 'blaze' ? .25 : p.kit.engine === 'steady' ? .75 : .5;
  const brakeOf = p => p.kit.fins === 'grid' ? 3 : 2, steerOf = p => p.kit.fins === 'wide' ? 2 : 1;
  const bodiesIn = c => c === R0.G.NC + 1 ? [R0.G.dest] : R0.G.bodies.filter(b => b.c === c);
  function targets(p){ const c = p.at.c, hs = hsOf(p); let out = bodiesIn(c + 1); if (hs >= reachOf(p) && c + 2 <= R0.G.NC + 1) out = out.concat(bodiesIn(c + 2)); return out; }
  // where p would be after each round of flying at hop speed hs to b, if every answer were right
  function est(p, b, hs, T){
    let x = p.x, y = p.y, belt = false; const path = [[x, y]];
    for (let t = 1; t <= 14; t++){
      const q = tpos(b, T + t), d = Math.hypot(q.x - x, q.y - y), s = hs * U, nx = d <= s ? q.x : x + (q.x - x) / d * s, ny = d <= s ? q.y : y + (q.y - y) / d * s;
      if (segBelt(x, y, nx, ny)) belt = true; x = nx; y = ny; path.push([x, y]);
      if (d <= s) return {t, belt, path};
    }
    return {t: 15, belt, path};
  }
  function fly(p, f, ok){
    const q = tpos(p.tgt, R0.T), d = Math.hypot(q.x - p.x, q.y - p.y), s = p.hs * U * f, ev = [];
    const nx = d <= s ? q.x : p.x + (q.x - p.x) / d * s, ny = d <= s ? q.y : p.y + (q.y - p.y) / d * s;
    if (!ok && segBelt(p.x, p.y, nx, ny)){
      if (p.shield){ p.shield = false; ev.push({k: 'shield'}); }
      else { p.hs = Math.max(1, p.hs - 1); ev.push({k: 'dent'}); }
    }
    p.rot = turn(p.rot, Math.atan2(ny - p.y, nx - p.x) * 180 / Math.PI + 90);
    p.x = nx; p.y = ny;
    if (!ok) ev.push({k: 'drift'});
    if (d <= s) ev.push(arrive(p));
    return ev;
  }
  function arrive(p){
    const b = p.tgt; p.at = b; p.tgt = null; p.climb = 0; p.shield = p.kit.nose === 'dome';
    if (b.k === 'dest'){ p.skyT = R0.T;
      const side = Math.random() < .5 ? -1 : 1;
      p.land = {alt: ALT, vs: Math.max(1, p.hs - (p.kit.fins === 'swept' ? 1 : 0)), off: side * (1 + Math.floor(Math.random() * 3)), act: null};
      return {k: 'sky'};
    }
    return {k: 'orbit', b};
  }
  function launch(p, b){ p.hs = hsOf(p); p.from = p.at; p.at = null; p.tgt = b; p.climb = 0; p.hops = (p.hops || 0) + 1; }
  function orbitStep(p, ok, tgt){
    const b = p.at;
    if (deep(p)){
      if (!ok){ const was = p.climb; p.climb = 0; return [{k: was ? 'slip' : 'stuck', b}]; }
      if (!p.climb){ p.climb = 1; return [{k: 'climb', b}]; }
    }
    if (!ok){
      if (b.k === 'home') return [{k: 'sputter'}];
      if (b.k === 'giant') return [{k: 'stuck', b}];
      const t = pick(bodiesIn(b.c + 1)); launch(p, t);
      return [{k: 'wide', b: t}, ...fly(p, .5, false).filter(e => e.k !== 'drift')];
    }
    launch(p, tgt); return [{k: 'launch', b: tgt}, ...fly(p, 1, true)];
  }
  function landStep(p, ok, act){
    const L = p.land, ev = [];
    L.act = ok ? act : null;
    if (!ok) ev.push({k: 'misfire'});
    else if (act === 'brake') L.vs = Math.max(0, L.vs - brakeOf(p));
    else if (act === 'steer'){ const s = Math.min(Math.abs(L.off), steerOf(p)); L.off -= Math.sign(L.off) * s; }
    L.alt -= L.vs;
    if (L.alt <= 0){
      if (L.vs <= SAFE){
        L.alt = 0; p.fin = true; const roll = 2 * Math.max(0, Math.abs(L.off) - 1);
        p.ft = R0.T + roll + L.vs / 10 + Math.abs(L.off) / 100; p.landT = R0.T; p.roll = roll;
        ev.push({k: 'down', roll, off: L.off, vs: L.vs}); return ev;
      }
      ev.push({k: 'bounce', vs: L.vs}); L.alt = 5; L.vs = 1; p.bounces = (p.bounces || 0) + 1; return ev;
    }
    if (!ok || act === 'coast') L.vs += 1;
    return ev;
  }
  function step(p, ok, choice){
    if (p.land) return landStep(p, ok, choice);
    if (p.tgt) return fly(p, ok ? 1 : wrongF(p), ok);
    return orbitStep(p, ok, choice);
  }
  const turn = (prev, a) => prev == null ? a : prev + ((a - prev + 540) % 360 - 180);

  /* ---- the rivals ---- */
  const PERS = [{belt: 0, boost: .8, n: 'flies straight through the asteroids'}, {belt: 2.2, boost: .7, n: 'stays clear of the asteroids'}, {belt: .7, boost: 1.5, n: 'loves a big slingshot off a giant'}];
  function botPick(p){
    const T = R0.T, hs = hsOf(p), P = PERS[p.pers]; let best = null, bv = -1e9;
    targets(p).forEach(b => {
      const e = est(p, b, hs, T), a = b.k === 'dest' ? 0 : KIND[b.k].a;
      const v = (b.c - p.at.c) * 2.4 - e.t + (b.k === 'dest' ? 2 : 0) + a * P.boost - (b.k === 'giant' && p.kit.engine !== 'twin' ? .9 : 0) - (e.belt ? P.belt : 0) + rnd(-.5, .5);
      if (v > bv){ bv = v; best = b; }
    });
    return best;
  }
  // the bots plan their landing a few rounds ahead, as if every answer were right
  function lsim(p, L, a){
    let {alt, vs, off} = L;
    if (a === 'brake') vs = Math.max(0, vs - brakeOf(p));
    else if (a === 'steer'){ const s = Math.min(Math.abs(off), steerOf(p)); off -= Math.sign(off) * s; }
    alt -= vs;
    if (alt <= 0) return vs <= SAFE ? {done: 1 + 2 * Math.max(0, Math.abs(off) - 1)} : {done: 9};
    return {alt, vs: a === 'coast' ? vs + 1 : vs, off};
  }
  function lcost(p, L, d){
    if (!d) return 2 + L.alt / Math.max(1, L.vs) + Math.max(0, Math.abs(L.off) - 1);
    let best = 99;
    for (const a of ['brake', 'steer', 'coast']){
      if (a === 'steer' && !L.off) continue;
      const n = lsim(p, L, a), c = n.done != null ? n.done : 1 + lcost(p, n, d - 1);
      if (c < best) best = c;
    }
    return best;
  }
  function botLand(p){
    const L = p.land; let best = 'brake', bc = 1e9;
    ['steer', 'brake', 'coast'].forEach(a => { if (a === 'steer' && !L.off) return; const n = lsim(p, L, a), c = (n.done != null ? n.done : 1 + lcost(p, n, 4)) + Math.random() * .2; if (c < bc){ bc = c; best = a; } });
    return best;
  }
  function botTurn(p){
    if (p.fin) return [];
    const ok = Math.random() < p.acc; if (ok) p.right++;
    if (p.land) return step(p, ok, ok ? botLand(p) : null);
    if (p.tgt) return step(p, ok);
    return step(p, ok, ok && !(deep(p) && !p.climb) ? botPick(p) : null);
  }
  function randBuild(){ return {nose: pick(Object.keys(PART.nose)), engine: pick(Object.keys(PART.engine)), fins: pick(Object.keys(PART.fins))}; }

  /* ---- the workshop ---- */
  function start(r, st){
    R0 = r; ST = st; $ = s => st.querySelector(s);
    const NC = [3, 4, 5].includes(+r.len) ? +r.len : 4;
    r.NC = NC; r.T = 0; r.right = 0; r.stage = 'shop';
    let saved = null; try { saved = store.get('fb.rocket', null); } catch(e){}
    r.build = Object.assign({nose: 'needle', engine: 'steady', fins: 'grid', col: 0}, saved || {});
    ['nose', 'engine', 'fins'].forEach(k => { if (!PART[k][r.build[k]]) r.build[k] = Object.keys(PART[k])[0]; });
    if (!(r.build.col >= 0 && r.build.col < COLS.length)) r.build.col = 0;
    const bots = gmBots(3);
    r.bots = bots.map((b, k) => ({...b, kit: randBuild(), pers: k}));
    r.mood = () => { const m = r.ps && me(); return m && m.land && !m.fin ? 'land' : 'main'; };
    shop();
  }
  function botCols(){ const mine = R0.build.col; return COLS.map((c, k) => k).filter(k => k !== mine).slice(0, 3); }
  function shop(){
    const r = R0, b = r.build, bc = botCols();
    const opt = (slot, k) => { const tb = {...b, [slot]: k}, on = b[slot] === k;
      return `<button class="rk-opt${on ? ' on' : ''}" data-rkp="${slot}:${k}" aria-pressed="${on}"><svg viewBox="-46 -86 92 140" aria-hidden="true">${rocketArt(tb, COLS[b.col])}</svg><span><b>${PART[slot][k].n}</b><small>${PART[slot][k].tip}</small></span></button>`; };
    ST.innerHTML = `<div class="rk-shop"><div class="rk-sky" aria-hidden="true">${stars(70, 1200, 700, 1)}</div>
      <div class="rk-shead"><button class="rc-back" data-gx="leave">← Abort mission</button><div><h2>Rocket workshop</h2><p>Pick the parts for your rocket. Each one changes how it looks and gives it one strength for the race to ${esc('the far planet')}.</p></div></div>
      <div class="rk-sbody"><div class="rk-bay"><div class="rk-pad"><svg viewBox="-60 -92 120 170" aria-label="Your rocket">${rocketArt(b, COLS[b.col])}</svg></div>
          <ul class="rk-sum">${SLOTS.map(([s]) => `<li><b>${PART[s][b[s]].n}:</b> ${PART[s][b[s]].tip}</li>`).join('')}</ul>
          <div class="rk-paint"><b>Paint</b><div>${COLS.map((c, k) => `<button class="rk-sw${k === b.col ? ' on' : ''}" data-rkc="${k}" style="--c:${c}" title="${CNAME[k]}" aria-label="${CNAME[k]}" aria-pressed="${k === b.col}"></button>`).join('')}</div></div>
          <button class="rc-go rk-go" data-rk="go">Roll out to the launch pad →</button></div>
        <div class="rk-parts">${SLOTS.map(([s, n]) => `<div class="rk-slot"><h3>${n}</h3><div class="rk-opts">${Object.keys(PART[s]).map(k => opt(s, k)).join('')}</div></div>`).join('')}</div></div>
      <div class="rk-rivals"><b>On the launch pads next to you</b>${r.bots.map((p, k) => `<div class="rk-rival"><svg viewBox="-46 -86 92 140" aria-hidden="true">${rocketArt(p.kit, COLS[bc[k]])}</svg><span><b>${esc(p.name)}</b><small>${buildText(p.kit)}</small></span></div>`).join('')}</div></div>`;
  }
  function stars(n, w, h, big){
    let s = ''; for (let k = 0; k < n; k++){ const r = Math.random() < .12 * big ? rnd(1.4, 2.2) : rnd(.5, 1.3); s += `<circle cx="${f0(rnd(0, w))}" cy="${f0(rnd(0, h))}" r="${f1(r)}" fill="#fff" opacity="${f1(rnd(.35, 1))}"${Math.random() < .15 ? ' class="rk-tw"' : ''}/>`; }
    return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice">${s}</svg>`;
  }

  /* ---- the race ---- */
  function race(){
    const r = R0; r.stage = 'q'; r.t0 = Date.now();
    try { store.set('fb.rocket', r.build); } catch(e){}
    r.G = course(r.NC); r.dest = r.G.dest; r.cap = r.NC * 8 + 18;
    const bc = botCols(), mine = {me: true, name: 'You', acc: 1, kit: {...r.build}, pers: 0, col: COLS[r.build.col]};
    r.ps = [{...r.bots[0], col: COLS[bc[0]]}, mine, {...r.bots[1], col: COLS[bc[1]]}, {...r.bots[2], col: COLS[bc[2]]}]
      .map((p, i) => ({...p, i, at: r.G.home, tgt: null, x: r.G.home.ax + 64, y: r.G.home.ay - 96 + i * 64, rot: 90, hs: 0, climb: 0, shield: p.kit.nose === 'dome', fin: false, right: 0, land: null}));
    const G = r.G, FX = G.dest.ax + 140;
    const belts = G.belts.map(b => b.seg.map(([a, z]) => { let s = ''; for (let y = a; y < z; y += 11){ const n = 1 + (Math.random() < .5); for (let k = 0; k < n; k++){ const x = b.x + rnd(-24, 24), yy = y + rnd(-4, 4), rr = rnd(2.5, 6.5); s += `<path d="M${f1(x - rr)} ${f1(yy)} L${f1(x - rr * .4)} ${f1(yy - rr)} L${f1(x + rr * .7)} ${f1(yy - rr * .8)} L${f1(x + rr)} ${f1(yy + rr * .2)} L${f1(x + rr * .2)} ${f1(yy + rr)} L${f1(x - rr * .7)} ${f1(yy + rr * .7)}Z" fill="${pick(['#8a7f75', '#a1968b', '#6f665e'])}" stroke="#3a332e" stroke-width="1"/>`; } } return s; }).join('')).join('');
    const all = [G.home, ...G.bodies, G.dest];
    const sky = G.dest.look.sky, gr = G.dest.look.g;
    ST.innerHTML = `<div class="bs-top rk-top"><div class="bs-mapw rk-mapw">
        <svg class="rk-map" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-label="The star chart seen from above: the worlds you can hop between, asteroid belts and the rockets">
          <defs><radialGradient id="rkShade" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></radialGradient>
            <radialGradient id="rkNeb1"><stop offset="0" stop-color="#7b4cc9" stop-opacity=".38"/><stop offset="1" stop-color="#7b4cc9" stop-opacity="0"/></radialGradient>
            <radialGradient id="rkNeb2"><stop offset="0" stop-color="#2a8fbf" stop-opacity=".3"/><stop offset="1" stop-color="#2a8fbf" stop-opacity="0"/></radialGradient>
            <linearGradient id="rkSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset=".6" stop-color="${sky[1]}"/><stop offset="1" stop-color="${sky[2]}"/></linearGradient>
            <linearGradient id="rkGround" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${gr[0]}"/><stop offset="1" stop-color="${gr[1]}"/></linearGradient></defs>
          <g id="rkChart">
            <rect width="${W}" height="${H}" fill="#060a22"/>
            <g id="rkFar" class="rk-cam">${Array.from({length: 4}, (_, k) => `<ellipse cx="${f0(rnd(100, FX * .4 + W))}" cy="${f0(rnd(60, H - 60))}" rx="${f0(rnd(220, 360))}" ry="${f0(rnd(120, 200))}" fill="url(#rkNeb${1 + k % 2})"/>`).join('')}${(() => { let s = ''; for (let k = 0; k < 140; k++) s += `<circle cx="${f0(rnd(0, FX * .4 + W))}" cy="${f0(rnd(0, H))}" r="${f1(rnd(.4, 1.1))}" fill="#fff" opacity="${f1(rnd(.25, .7))}"/>`; return s; })()}</g>
            <g id="rkNear" class="rk-cam">${(() => { let s = ''; for (let k = 0; k < 110; k++) s += `<circle cx="${f0(rnd(0, FX * .75 + W))}" cy="${f0(rnd(0, H))}" r="${f1(rnd(.8, 1.9))}" fill="#fff" opacity="${f1(rnd(.4, 1))}"${Math.random() < .2 ? ' class="rk-tw"' : ''}/>`; return s; })()}</g>
            <g id="rkWorld" class="rk-cam">
              <g>${G.bodies.map(b => `<ellipse cx="${f0(b.ax)}" cy="${f0(b.ay)}" rx="${f0(b.rr)}" ry="${f0(b.rr * .75)}" fill="none" stroke="#fff" stroke-width="1.5" stroke-dasharray="3 7" opacity=".16"/>`).join('')}</g>
              <g>${belts}</g>
              <g id="rkBodies">${all.map(b => `<g class="rk-bd" data-bd="${b.id}"><g class="rk-spin">${bodyArt(b)}</g><text class="rk-bn${b.k === 'dest' ? ' big' : ''}" y="${BR(b) + (b.k === 'giant' ? 30 : 17)}" text-anchor="middle">${esc(b.name)}</text></g>`).join('')}</g>
              <g id="rkTrails"></g><g id="rkPrev"></g>
              <g id="rkRockets">${r.ps.map(p => [p]).sort((a, b) => !!a[0].me - !!b[0].me).map(([p]) => `<g class="rk-r${p.me ? ' me' : ''}" data-r="${p.i}"><g class="rk-rot"><g transform="scale(${p.me ? .34 : .29})">${rocketArt(p.kit, p.col)}</g></g><g class="rk-tagw"><rect x="-30" y="26" width="60" height="17" rx="8.5" fill="${p.me ? p.col : 'rgba(6,10,34,.8)'}" stroke="${p.col}" stroke-width="2"/><text class="rk-tag${p.me ? ' me' : ''}" y="38.5" text-anchor="middle">${esc(p.me ? 'You' : p.name.split(' ')[0].slice(0, 9))}</text></g></g>`).join('')}</g>
            </g>
          </g>
          <g id="rkLand" class="rk-off">
            <rect width="${W}" height="${H}" fill="url(#rkSky)"/>
            <g>${(() => { let s = ''; for (let k = 0; k < 90; k++) s += `<circle cx="${f0(rnd(0, W))}" cy="${f0(rnd(0, GY - 160))}" r="${f1(rnd(.5, 1.6))}" fill="#fff" opacity="${f1(rnd(.2, .8))}"/>`; return s; })()}</g>
            <circle cx="1010" cy="90" r="46" fill="#cfd3e0" opacity=".85"/><circle cx="996" cy="80" r="9" fill="#aab0c0"/><circle cx="1024" cy="104" r="6" fill="#aab0c0"/>
            <path d="M0 ${GY - 40} L90 ${GY - 96} L170 ${GY - 58} L260 ${GY - 120} L360 ${GY - 52} L430 ${GY - 80} L470 ${GY - 30} V${H} H0Z" fill="${gr[1]}" opacity=".55"/>
            <path d="M730 ${GY - 30} L800 ${GY - 92} L880 ${GY - 60} L980 ${GY - 132} L1080 ${GY - 70} L1200 ${GY - 104} V${H} H730Z" fill="${gr[1]}" opacity=".55"/>
            <path d="M0 ${GY} Q150 ${GY - 14} 300 ${GY - 4} T560 ${GY} H640 Q800 ${GY - 10} 950 ${GY + 2} T1200 ${GY - 6} V${H} H0Z" fill="url(#rkGround)"/>
            ${[[140, 506, 16], [300, 520, 10], [860, 512, 14], [1040, 528, 9], [420, 540, 7]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * .35}" fill="#000" opacity=".18"/>`).join('')}
            <g><rect x="${LX - LS * 1.5}" y="${GY - 6}" width="${LS * 3}" height="12" rx="3" fill="#3a3f4d" stroke="#1b1d24" stroke-width="2"/><rect x="${LX - LS * .5}" y="${GY - 6}" width="${LS}" height="5" fill="#ffd34d"/>${[-1.5, -.5, .5, 1.5].map(k => `<circle class="rk-blink" cx="${LX + k * LS}" cy="${GY - 8}" r="3.4" fill="#7dff9a"/>`).join('')}<text class="rk-padt" x="${LX}" y="${GY + 30}" text-anchor="middle">LANDING PAD</text></g>
            <g>${Array.from({length: 11}, (_, k) => k - 5).map(k => `<path d="M${LX + k * LS} ${GY + 10} v6" stroke="#fff" stroke-width="2" opacity=".35"/>`).join('')}</g>
            <g class="rk-alt"><rect x="18" y="${GY - 30 - ALT * LH - 14}" width="40" height="${ALT * LH + 30}" rx="20" fill="rgba(6,10,34,.5)" stroke="rgba(255,255,255,.5)" stroke-width="1.5"/>${Array.from({length: ALT / 2 + 1}, (_, k) => k * 2).map(a => `<text x="38" y="${GY - 30 - a * LH + 5}" text-anchor="middle" class="rk-an">${a}</text>`).join('')}<circle id="rkMyAlt" cx="38" cy="${GY - 30}" r="11" fill="${COLS[r.build.col]}" stroke="#fff" stroke-width="2"/></g>
            <g id="rkLGhost"></g>
            <g id="rkLR">${r.ps.map(p => [p]).sort((a, b) => !!a[0].me - !!b[0].me).map(([p]) => `<g class="rk-lr${p.me ? ' me' : ''}" data-lr="${p.i}" style="opacity:0"><g transform="scale(${p.me ? .5 : .36})"><g class="rk-legs"><path d="M-13 26 L-26 46 M13 26 L26 46" stroke="#2b2f3a" stroke-width="4"/><path d="M-31 46 H-21 M21 46 H31" stroke="#2b2f3a" stroke-width="4" stroke-linecap="round"/></g>${rocketArt(p.kit, p.col)}</g><g class="rk-ltag"><rect x="-30" y="${p.me ? 42 : 32}" width="60" height="17" rx="8.5" fill="${p.me ? p.col : 'rgba(6,10,34,.8)'}" stroke="${p.col}" stroke-width="2"/><text class="rk-tag${p.me ? ' me' : ''}" y="${p.me ? 54.5 : 44.5}" text-anchor="middle">${esc(p.me ? 'You' : p.name.split(' ')[0].slice(0, 9))}</text></g></g>`).join('')}</g>
          </g>
        </svg>
        <div class="rc-hud"><button class="rc-back" data-gx="leave">← Abort mission</button><span class="g-bar-sp"></span><div class="rc-score"><b id="rkRound"></b><small>round</small></div><div class="rc-score"><b id="rcRight">0/0</b><small>right</small></div><div class="rc-place" id="rcPlace">1st</div></div>
        <div class="rc-meter rk-meter" id="rcMeter"></div>
      </div>
      <div class="bs-prog"><span class="bs-pl">Homeport</span><div class="bs-track" id="rkTrack"></div><span class="bs-pl">${esc(G.dest.name)}</span></div></div>
      <div class="rc-main"><div class="rc-board"><div class="rc-bh"><span id="rcTag"></span><span id="rkHint"></span></div><p id="rcQ"></p></div>
        <div class="rc-ans" id="rcAns"></div>
        <div class="rc-foot"><div class="rc-feed" id="rcFeed">Hop from world to world to reach ${esc(G.dest.name)}, then land on it. A right answer in orbit lets you pick where to burn for. Bigger worlds launch you faster, but a giant’s deep gravity takes two right answers to climb out of. Every world circles its own orbit, so the best route keeps changing.</div></div></div>`;
    gsPlay('liftoff');
    draw(); round();
    setTimeout(() => { const m = $('.rk-map'); if (m) m.classList.add('rk-live'); }, 80);
  }

  /* ---- rounds ---- */
  function round(){
    const r = R0; if (r.done) return;
    if (r.T >= r.cap){ finish(); return; }
    $('#rkRound').textContent = r.T + 1;
    draw();
    if (me().fin){ watch(); return; }
    ask();
  }
  function ask(){
    const r = R0, m = me(); r.q = gmNextQ(); r.locked = false; r.stage = 'q';
    $('#rcTag').textContent = r.q.tag;
    $('#rkHint').textContent = m.land ? 'Answer to fire your thrusters' : m.tgt ? 'Answer to keep on course' : deep(m) && !m.climb ? 'Answer to climb out' : m.at.k === 'home' ? 'Answer to launch' : 'Answer to aim your burn';
    $('#rcQ').innerHTML = qInline(r.q.q);
    $('#rcAns').innerHTML = r.q.ch.map((c, i) => `<button class="rc-a" data-gans="${i}"><span class="rc-k">${'ABCD'[i]}</span><span>${qInline(c)}</span></button>`).join('');
  }
  function answer(i){
    const r = R0, m = me(); if (r.locked || r.done || r.stage !== 'q') return; r.locked = true;
    const ok = gmRecord(r.q, i), fb = gmFeedHtml(r.q, i);
    [...ST.querySelectorAll('[data-gans]')].forEach((b, k) => { b.disabled = true; if (k === r.q.ok) b.classList.add('right'); else if (k === i) b.classList.add('wrong'); });
    $('#rcRight').textContent = `${r.right + (ok ? 1 : 0)}/${r.log.length}`;
    r.fb = fb;
    if (ok){
      r.right++; m.right++;
      if (m.land){ r.stage = 'pick'; gmLater(() => landOpts(), 700); return; }
      if (m.tgt || (deep(m) && !m.climb)){ r.stage = 'go'; feed(fb); gmLater(() => resolve({ok: true}), 900); return; }
      r.stage = 'pick'; gmLater(() => hopOpts(), 700); return;
    }
    r.stage = 'wrong';
    const what = m.land ? 'Your thrusters misfire, so gravity pulls you down faster this round.' : m.tgt ? `You drift off course and only get ${m.kit.engine === 'blaze' ? 'a quarter' : m.kit.engine === 'steady' ? 'three quarters' : 'half'} of the way this round.` : m.at.k === 'home' ? 'Your engines sputter on the launch pad.' : m.at.k === 'giant' ? `Your burn is too weak to escape ${esc(m.at.name)}.` : 'Your burn goes wide, so you won’t get to pick where you go.';
    feed(`${fb} <b class="rc-bad">${what}</b>`);
    $('#rcAns').insertAdjacentHTML('beforeend', `<button class="rc-next" data-gnext>${m.land ? 'Keep falling →' : 'Fly on →'}</button>`);
  }
  // after a right answer in orbit: the worlds you can burn for
  function hopOpts(){
    const r = R0, m = me(), hs = hsOf(m), list = targets(m).map(b => ({b, e: est(m, b, hs, r.T)})).sort((a, z) => a.b.c - z.b.c || a.e.t - z.e.t);
    $('#rkHint').textContent = 'Pick where to go'; $('#rcQ').textContent = 'Your burn is ready. Which world do you want to fly to?';
    $('#rcAns').innerHTML = `<div class="bl-opts rk-opts2">${list.map(({b, e}) => {
      const nxt = b.k === 'dest' ? 0 : Math.min(6, 2 + KIND[b.k].a + (m.kit.nose === 'scoop' ? 1 : 0) + (m.kit.engine === 'blaze' ? 1 : 0));
      const notes = [b.k === 'dest' ? `<em class="bs-ok">The landing planet</em>` : `Next hop from it: speed ${nxt}${nxt >= reachOf(m) ? ', far enough to skip a column' : ''}`,
        b.k === 'giant' && m.kit.engine !== 'twin' ? '<em class="bs-warn">Deep gravity: two right answers to climb back out</em>' : '',
        e.belt ? '<em class="bs-warn">Through the asteroid belt: a wrong answer there dents your hull</em>' : '',
        b.c - m.at.c > 1 ? '<em class="bs-ok">Skips a column</em>' : ''].filter(Boolean);
      return `<button class="bl-opt rk-hop${e.belt ? ' risk' : ''}" data-rkh="${b.id}"><span class="rk-ic"><svg viewBox="-46 -46 92 92" aria-hidden="true"><g transform="scale(${(40 / (BR(b) + (b.k === 'giant' ? 22 : 12))).toFixed(2)})">${bodyArt(b)}</g></svg></span><span><b>${esc(b.name)}</b><small>${b.k === 'dest' ? 'The far planet' : `A ${KIND[b.k].n}`} · about ${e.t} ${e.t === 1 ? 'round' : 'rounds'} away</small>${notes.map(x => `<small>${x}</small>`).join('')}</span></button>`;
    }).join('')}</div>`;
    feed(`${r.fb} <b class="rc-good">Your burn is ready at hop speed ${hs}.</b> Pick where to go.`);
  }
  // after a right answer while landing: brake, steer or coast, each with what it does to your fall
  function landOpts(){
    const r = R0, m = me(), L = m.land, acts = ['brake', ...(L.off ? ['steer'] : []), 'coast'];
    $('#rkHint').textContent = 'Pick a thruster'; $('#rcQ').textContent = 'Your thrusters are ready. How do you want to fire them?';
    $('#rcAns').innerHTML = `<div class="bl-opts">${acts.map(a => {
      const f = fore(m, a), nm = {brake: 'Brake', steer: 'Steer toward the pad', coast: 'Coast'}[a];
      const sub = a === 'brake' ? `Falling speed ${L.vs} → ${f.vs}` : a === 'steer' ? `${f.off ? `${Math.abs(f.off)} ${Math.abs(f.off) === 1 ? 'step' : 'steps'} from the pad’s center` : 'Right over the pad’s center'}` : 'Let gravity pull you down';
      const out = f.down ? (f.vs <= SAFE ? `<em class="bs-ok">Touches down at speed ${f.vs}${Math.abs(f.off) <= 1 ? ', on the pad' : `, ${Math.abs(f.off) - 1} ${Math.abs(f.off) === 2 ? 'step' : 'steps'} off the pad`}</em>` : `<em class="bs-warn">Too fast: you’d hit at speed ${f.vs} and have to climb back up</em>`) : f.alt === L.alt ? `Hover at height ${L.alt}, then start falling again` : `Height ${L.alt} → ${f.alt}, then falling at ${f.nv}`;
      const ic = {brake: 'M12 19V5M6 11l6-6 6 6', steer: L.off < 0 ? 'M5 12h14M13 6l6 6-6 6' : 'M19 12H5M11 6l-6 6 6 6', coast: 'M12 5v14M6 13l6 6 6-6'}[a];
      return `<button class="bl-opt${f.down && f.vs > SAFE ? ' risk' : ''}" data-rkl="${a}"><span class="bl-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ic}"/></svg></span><span><b>${nm}</b><small>${sub}</small><small>${out}</small></span></button>`;
    }).join('')}</div>`;
    feed(`${r.fb} <b class="rc-good">Your thrusters are ready.</b> Touch down at speed ${SAFE} or less to land safely.`);
  }
  function fore(p, a){
    const L = p.land; let vs = L.vs, off = L.off;
    if (a === 'brake') vs = Math.max(0, vs - brakeOf(p));
    else if (a === 'steer'){ const s = Math.min(Math.abs(off), steerOf(p)); off -= Math.sign(off) * s; }
    const alt = L.alt - vs; return {vs, off, alt: Math.max(0, alt), down: alt <= 0, nv: a === 'coast' ? vs + 1 : vs};
  }
  // a dashed line along the route a hop would take, red where it runs through rocks
  function preview(id){
    const g = $('#rkPrev'); if (!g) return; const m = me();
    if (id == null || !m || m.tgt || m.land){ g.innerHTML = ''; return; }
    const b = [R0.G.dest, ...R0.G.bodies].find(x => x.id === id); if (!b){ g.innerHTML = ''; return; }
    const e = est(m, b, hsOf(m), R0.T), pts = e.path.map(([x, y]) => `${f0(x)},${f0(y)}`).join(' '), end = e.path[e.path.length - 1], c = e.belt ? '#ff5a5a' : m.col;
    g.innerHTML = `<polyline points="${pts}" fill="none" stroke="#fff" stroke-width="7" opacity=".35" stroke-linecap="round" stroke-linejoin="round"/><polyline points="${pts}" fill="none" stroke="${c}" stroke-width="3.5" stroke-dasharray="10 8" stroke-linecap="round" stroke-linejoin="round"/>${e.path.slice(1, -1).map(([x, y]) => `<circle cx="${f0(x)}" cy="${f0(y)}" r="4" fill="${c}"/>`).join('')}<circle cx="${f0(end[0])}" cy="${f0(end[1])}" r="${BR(b) + 9}" fill="none" stroke="${c}" stroke-width="3" stroke-dasharray="6 5"/>`;
  }
  function lghost(a){
    const g = $('#rkLGhost'); if (!g) return; const m = me();
    if (a == null || !m || !m.land){ g.innerHTML = ''; return; }
    const f = fore(m, a), x = LX + f.off * LS, y = GY - f.alt * LH;
    g.innerHTML = `<g transform="translate(${x} ${y - 24}) scale(.5)" opacity=".35">${rocketArt(m.kit, m.col)}</g><path d="M${LX + m.land.off * LS} ${GY - m.land.alt * LH} L${x} ${y}" stroke="${f.down && f.vs > SAFE ? '#ff5a5a' : '#fff'}" stroke-width="3" stroke-dasharray="7 6" opacity=".7"/>`;
  }
  function chooseHop(id){
    const r = R0, m = me(); if (r.stage !== 'pick' || r.done || m.land) return;
    const b = targets(m).find(x => x.id === id); if (!b) return;
    r.stage = 'go'; preview(null); $('#rcAns').innerHTML = ''; resolve({ok: true, c: b});
  }
  function chooseLand(a){
    const r = R0, m = me(); if (r.stage !== 'pick' || r.done || !m.land) return;
    r.stage = 'go'; lghost(null); $('#rcAns').innerHTML = ''; resolve({ok: true, c: a});
  }

  /* ---- everyone moves at once ---- */
  const KN = b => b.k === 'dest' ? b.name : `${b.name}, a ${KIND[b.k].n}`;
  function resolve(act){
    const r = R0, m = me(), was = placeOf(m);
    r.T++;
    const evs = new Map();
    r.ps.forEach(p => { if (p.me){ if (!p.fin){ p.lastOk = act.ok; evs.set(p, step(p, act.ok, act.c)); } } else evs.set(p, botTurn(p)); });
    // anyone in orbit swings round with their world
    r.ps.forEach(p => { if (p.at && !p.tgt && !p.land && p.at.k !== 'home') { const q = orbitXY(p); p.x = q.x; p.y = q.y; } });
    draw();
    const mine = evs.get(m) || [], out = [];
    mine.forEach(e => {
      if (e.k === 'launch') out.push(m.hops === 1 ? `You lift off from Homeport and burn for ${esc(KN(e.b))}.` : `You burn for ${esc(KN(e.b))}.`);
      else if (e.k === 'wide') out.push(`<b class="rc-bad">Your burn goes wide and flings you toward ${esc(KN(e.b))}.</b>`);
      else if (e.k === 'sputter') out.push('<b class="rc-bad">Your engines sputter, and you sit on the launch pad this round.</b>');
      else if (e.k === 'climb') out.push(`<b class="rc-good">You climb out of ${esc(e.b.name)}’s deep gravity.</b> One more right answer breaks you free.`);
      else if (e.k === 'slip') out.push(`<b class="rc-bad">You slip back down into ${esc(e.b.name)}’s gravity.</b> You need two right answers in a row to climb out.`);
      else if (e.k === 'stuck') out.push(`You stay in orbit around ${esc(e.b.name)}.`);
      else if (e.k === 'drift') out.push('You drift off course.');
      else if (e.k === 'dent') out.push(`<b class="rc-bad">An asteroid dents your hull. Your speed drops to ${m.hs}.</b>`);
      else if (e.k === 'shield') out.push('<b class="rc-good">Your dome nose shrugs off an asteroid.</b>');
      else if (e.k === 'orbit') out.push(`<b class="rc-good">You swing into orbit around ${esc(e.b.name)}.</b> It can launch you at speed ${hsOf(m)}.`);
      else if (e.k === 'sky') out.push(`<b class="rc-good">You reach ${esc(r.G.dest.name)}’s sky. Time to land!</b> You’re falling at speed ${m.land.vs}, ${m.land.off ? `${Math.abs(m.land.off)} ${Math.abs(m.land.off) === 1 ? 'step' : 'steps'} ${m.land.off < 0 ? 'left' : 'right'} of the pad’s center` : 'right over the pad’s center'}.`);
      else if (e.k === 'misfire') out.push('Gravity pulls you down faster.');
      else if (e.k === 'down') out.push(e.off === 0 ? '<b class="rc-good">A perfect landing, right in the center of the pad!</b>' : e.roll ? `<b class="rc-good">You touch down safely ${Math.abs(e.off) - 1} ${Math.abs(e.off) === 2 ? 'step' : 'steps'} off the pad.</b> Rolling over to it takes ${e.roll} more rounds.` : '<b class="rc-good">You touch down safely on the pad!</b>');
      else if (e.k === 'bounce') out.push(`<b class="rc-bad">Too fast! You came in at speed ${e.vs}, so you abort and climb back up to try again.</b>`);
    });
    if (m.tgt && act.ok && act.c == null && !mine.length) out.push(`You burn hard toward ${esc(m.tgt.name)}.`);
    if (m.land && !m.fin && act.ok && act.c && !mine.some(e => e.k === 'sky')) out.unshift({brake: 'You fire the retro thrusters.', steer: 'You steer toward the pad.', coast: 'You coast and let gravity pull you down.'}[act.c]);
    r.ps.forEach(p => { if (p.me) return; (evs.get(p) || []).forEach(e => {
      const who = esc(p.name);
      if (e.k === 'sky') out.push(`${who} reaches ${esc(r.G.dest.name)}’s sky.`);
      else if (e.k === 'down') out.push(`${who} lands${e.off === 0 ? ' right in the center of the pad' : ''}.`);
      else if (e.k === 'bounce') out.push(`${who} came in too fast and has to climb back up.`);
      else if (e.k === 'dent' && Math.abs(p.x - m.x) < 500) out.push(`${who} got dented in the asteroid belt.`);
    }); });
    if (mine.some(e => e.k === 'launch' || e.k === 'wide')) gsPlay('liftoff');
    if (mine.some(e => e.k === 'dent')) gsPlay('dent');
    if (mine.some(e => e.k === 'orbit' || e.k === 'sky')) gsPlay('swing');
    if (mine.some(e => e.k === 'down')) gsPlay('touch');
    if (mine.some(e => e.k === 'bounce')) gsPlay('bonk');
    if (act.c === 'brake' || act.c === 'steer') gsPlay('thrust');
    const now = placeOf(m);
    feed(`${act.ok && act.c == null && r.fb && !m.fin ? r.fb + ' ' : !act.ok && r.fb ? r.fb + ' ' : ''}${out.join(' ')}${!m.fin && now < was ? ` <b class="rc-good">You moved up to ${gmOrd(now)}!</b>` : ''}`);
    r.fb = '';
    if (r.ps.every(p => p.fin)){ gmLater(finish, 1600); return; }
    if (!m.fin && r.ps.every(p => p.fin || p.me) && r.T >= r.cap){ gmLater(finish, 1600); return; }
    gmLater(round, m.fin ? 1100 : 1700);
  }
  function watch(){
    const r = R0; r.stage = 'watch';
    $('#rcTag').textContent = 'Landed'; $('#rkHint').textContent = '';
    $('#rcQ').textContent = `You landed in ${gmOrd(placeOf(me()))} place. The others are still on their way down.`;
    if (!$('#rcAns [data-gnext]')) $('#rcAns').innerHTML = '<button class="rc-next" data-gnext>Skip to the end →</button>';
    const live = r.ps.filter(p => !p.fin);
    r.T++; live.forEach(p => botTurn(p)); r.ps.forEach(p => { if (p.at && !p.tgt && !p.land && p.at.k !== 'home'){ const q = orbitXY(p); p.x = q.x; p.y = q.y; } });
    draw();
    if (r.ps.every(p => p.fin) || r.T >= r.cap){ gmLater(finish, 1400); return; }
    gmLater(round, 1200);
  }
  function skip(){
    const r = R0; if (r.done) return;
    r.timers.forEach(f => f()); r.timers.length = 0;
    while (r.ps.some(p => !p.fin) && r.T < r.cap){ r.T++; r.ps.forEach(p => { if (!p.me) botTurn(p); }); }
    finish();
  }

  /* ---- drawing ---- */
  const order = () => R0.ps.slice().sort((a, b) => (b.fin - a.fin) || (a.fin ? a.ft - b.ft : 0) || (!!b.land - !!a.land) || (a.land && b.land ? a.land.alt - b.land.alt : b.x - a.x) || (a.me ? -1 : 1));
  const placeOf = p => order().indexOf(p) + 1;
  function orbitXY(p){
    const b = p.at, q = tpos(b, R0.T), a = p.i * 1.57 + R0.T * .7, rr = BR(b) + (b.k === 'giant' ? 20 : 14);
    p.rot = turn(p.rot, a * 180 / Math.PI + 180);
    return {x: q.x + Math.cos(a) * rr, y: q.y + Math.sin(a) * rr * .8};
  }
  const cam = () => { const r = R0, m = me(), fx = m.fin || m.land ? r.G.dest.ax : m.x; return Math.max(0, Math.min(r.G.dest.ax + 160 - W, fx - 420)); };
  // keeps name tags off each other, off rockets and off world names: each tag takes the first spot in its list that is clear,
  // or the one with the fewest overlaps; tags are placed in turn, yours first
  const hit = (a, b) => a.x1 < b.x2 && b.x1 < a.x2 && a.y1 < b.y2 && b.y1 < a.y2;
  function untangle(tags, fixed){
    const taken = [];
    tags.forEach(t => {
      if (!t.el) return;
      let best = t.opts[0], fewest = Infinity;
      for (const d of t.opts){ const b = t.box(d), n = fixed.filter(o => hit(b, o)).length + taken.filter(o => hit(b, o)).length * 2; if (n < fewest){ best = d; fewest = n; if (!n) break; } }
      t.el.style.transform = best ? `translate(0px,${best}px)` : ''; taken.push(t.box(best));
    });
  }
  function draw(){
    const r = R0, m = me(); if (!$('#rkWorld')) return;
    const cx = cam();
    $('#rkWorld').style.transform = `translate(${-cx}px,0)`; $('#rkNear').style.transform = `translate(${f0(-cx * .5)}px,0)`; $('#rkFar').style.transform = `translate(${f0(-cx * .22)}px,0)`;
    [r.G.home, ...r.G.bodies, r.G.dest].forEach(b => { const el = ST.querySelector(`[data-bd="${b.id}"]`); if (el){ const q = tpos(b, r.T); el.style.transform = `translate(${f1(q.x)}px,${f1(q.y)}px)`; } });
    r.ps.forEach(p => {
      const el = ST.querySelector(`[data-r="${p.i}"]`); if (!el) return;
      el.style.transform = `translate(${f1(p.x)}px,${f1(p.y)}px)`;
      el.querySelector('.rk-rot').style.transform = `rotate(${f1(p.rot)}deg)`;
      el.classList.toggle('gone', !!p.land || p.fin); el.classList.toggle('burn', !!p.tgt);
    });
    if (!m.land && !m.fin){
      const up = r.ps.filter(p => !p.land && !p.fin).sort((a, b) => !!b.me - !!a.me), labels = [r.G.home, ...r.G.bodies, r.G.dest].map(b => {
        const q = tpos(b, r.T), y = q.y + BR(b) + (b.k === 'giant' ? 30 : 17), w = b.name.length * (b.k === 'dest' ? 10 : 7.6) + 6;
        return {x1: q.x - w / 2, x2: q.x + w / 2, y1: y - 13, y2: y + 4};
      });
      untangle(up.map(p => ({el: ST.querySelector(`[data-r="${p.i}"] .rk-tagw`), opts: [0, -69, 20], box: d => ({x1: p.x - 31, x2: p.x + 31, y1: p.y + 26 + d, y2: p.y + 43 + d})})),
        [...up.map(p => ({x1: p.x - 17, x2: p.x + 17, y1: p.y - 18, y2: p.y + 18})), ...labels]);
    }
    $('#rkTrails').innerHTML = r.ps.filter(p => p.tgt).map(p => { const q = tpos(p.tgt, r.T); return `<path d="M${f0(p.x)} ${f0(p.y)} L${f0(q.x)} ${f0(q.y)}" stroke="${p.col}" stroke-width="${p.me ? 3 : 2}" stroke-dasharray="6 8" opacity="${p.me ? .8 : .45}"/>`; }).join('');
    // the landing, seen from the side, once you're in the planet's sky
    const showLand = !!(m.land || m.fin);
    $('#rkLand').classList.toggle('rk-off', !showLand); $('#rkChart').classList.toggle('rk-dim', showLand);
    const spot = {}, meFirst = r.ps.slice().sort((a, b) => !!b.me - !!a.me), lt = [];
    meFirst.forEach(p => {
      const el = ST.querySelector(`[data-lr="${p.i}"]`); if (!el) return;
      if (!p.land){ el.style.opacity = 0; return; }
      // rockets on the same spot stand side by side; one that rolled onto the pad is drawn on it
      const L = p.land, off = p.fin && p.roll ? 0 : L.off, key = `${off}:${L.alt}`, n = spot[key] = (spot[key] || 0) + 1, dx = Math.ceil((n - 1) / 2) * 40 * (n % 2 ? 1 : -1);
      const x = LX + off * LS + dx, y = GY - L.alt * LH - (p.me ? 24 : 17);
      el.style.opacity = 1; el.style.transform = `translate(${f1(x)}px,${f1(y)}px)`;
      el.classList.toggle('burn', !p.fin && !!L.act && L.act !== 'coast'); el.classList.toggle('down', !!p.fin);
      lt.push({p, x, y});
    });
    if (showLand) untangle(lt.map(({p, x, y}) => { const t = y + (p.me ? 42 : 32); return {el: ST.querySelector(`[data-lr="${p.i}"] .rk-ltag`), opts: [0, 20, 40], box: d => ({x1: x - 31, x2: x + 31, y1: t + d, y2: t + d + 17})}; }),
      [...lt.map(({p, x, y}) => p.me ? {x1: x - 20, x2: x + 20, y1: y - 30, y2: y + 23} : {x1: x - 15, x2: x + 15, y1: y - 22, y2: y + 17}), {x1: LX - 48, x2: LX + 48, y1: GY + 18, y2: GY + 34}]);
    const ma = $('#rkMyAlt'); if (ma && m.land) ma.style.transform = `translate(0,${f1(-m.land.alt * LH)}px)`;
    // the bar under the scene: how far everyone has come
    const span = r.G.dest.ax - r.G.home.ax;
    $('#rkTrack').innerHTML = r.ps.map(p => { const f = p.fin ? 1 : p.land ? .9 + .08 * (1 - p.land.alt / ALT) : Math.max(0, Math.min(.88, (p.x - r.G.home.ax) / span * .88)); return `<i class="${p.me ? 'me' : ''}" style="left:${(f * 100).toFixed(1)}%;background:${p.col}" title="${p.me ? 'You' : esc(p.name)}">${p.me ? 'You' : ''}</i>`; }).join('');
    meter(); place();
  }
  function meter(){
    const m = me(), mt = $('#rcMeter'); if (!mt) return;
    const sh = m.kit.nose === 'dome' && !m.land && !m.fin ? `<span class="rk-sh${m.shield ? ' on' : ''}" title="Dome nose: shrugs off the first asteroid hit on every hop">${m.shield ? 'Shield ready' : 'Shield used'}</span>` : '';
    if (m.fin) mt.innerHTML = `<span>${m.roll ? `Landed beside the pad in round ${m.landT}, on it in round ${m.landT + m.roll}` : `Landed in round ${m.landT}`}</span>`;
    else if (m.land) mt.innerHTML = `<span>Height <b>${m.land.alt}</b></span><span class="${m.land.vs > SAFE ? 'rk-hot' : 'rk-cool'}">Falling at <b>${m.land.vs}</b> (safe: ${SAFE} or less)</span><span>${m.land.off ? `${Math.abs(m.land.off)} ${Math.abs(m.land.off) === 1 ? 'step' : 'steps'} ${m.land.off < 0 ? 'left' : 'right'} of the pad’s center` : 'Right over the pad’s center'}</span>`;
    else if (m.tgt) mt.innerHTML = `<span>Flying to <b>${esc(m.tgt.name)}</b></span><span>Speed <span class="rc-bars">${Array.from({length: 6}, (_, k) => `<i class="${k < m.hs ? 'on' : ''}"></i>`).join('')}</span></span>${sh}`;
    else mt.innerHTML = `<span>${m.at.k === 'home' ? 'On the launch pad' : `In orbit around <b>${esc(m.at.name)}</b>`}</span><span>Launch speed <span class="rc-bars">${Array.from({length: 6}, (_, k) => `<i class="${k < hsOf(m) ? 'on' : ''}"></i>`).join('')}</span></span>${deep(m) ? `<span class="rk-hot">${m.climb ? '1 more right answer to break free' : 'Deep gravity: 2 right answers to climb out'}</span>` : ''}${sh}`;
  }
  function place(){ const e = $('#rcPlace'); if (e) e.textContent = `${gmOrd(placeOf(me()))} place`; }
  function finish(){
    const r = R0; if (r.done) return; r.done = true;
    const ord = order(), pl = placeOf(me()), secs = Math.round((Date.now() - r.t0) / 1000), m = me();
    gmRec('rocket-race', x => { x.best = x.best ? Math.min(x.best, pl) : pl; if (pl === 1) x.wins = (x.wins || 0) + 1; if (m.fin){ x.fast = x.fast ? Math.min(x.fast, m.landT) : m.landT; } });
    const where = p => p.fin ? (p.roll ? `Landed beside the pad in round ${p.landT}, on it in round ${p.landT + p.roll}` : `Landed in round ${p.landT}`) : p.land ? `Height ${p.land.alt} above ${esc(r.G.dest.name)}` : p.tgt ? `Flying to ${esc(p.tgt.name)}` : `In orbit around ${esc(p.at.name)}`;
    $('.rc-main').innerHTML = `<div class="rc-res"><div class="rc-medal p${pl}">${gmOrd(pl)}</div><h2>${pl === 1 ? `First rocket down on ${esc(r.G.dest.name)}. You won!` : `You came ${gmOrd(pl)}.`}</h2>
      <p>${m.fin ? (m.roll ? `You landed beside the pad in round ${m.landT} and rolled onto it in round ${m.landT + m.roll}.` : `You landed in round ${m.landT}${m.land && m.land.off === 0 ? ', right in the center of the pad' : ''}.`) : `You didn’t make it down in time.`} ${r.right} right out of ${r.log.length} · ${gmClock(secs)}</p>
      <ol class="rc-podium">${ord.map((p, k) => `<li class="${p.me ? 'me' : ''}"><span class="rc-pl">${gmOrd(k + 1)}</span>${p.me ? myAvatar('gm-av') : `<button data-bot="${p.w}" class="gm-avb">${gmAv(p)}</button>`}<b>${p.me ? 'You' : esc(p.name)}</b><small>${where(p)}</small></li>`).join('')}</ol>
      ${gmMissedHtml(r.log, 'rc-paper')}
      <div class="rc-btns"><button class="rc-back" data-gx="done">Back to games</button><button class="rc-back" data-gx="copy">Copy results</button><button class="rc-go" data-gx="again">Fly again</button></div></div>`;
  }

  /* ---- clicks ---- */
  document.addEventListener('click', e => {
    if (!GMR || GMR.id !== 'rocket-race' || !e.target.closest('#gmStage') || GMR !== R0) return;
    const r = R0;
    if (r.stage === 'shop'){
      const p = e.target.closest('[data-rkp]'); if (p){ const [s, k] = p.dataset.rkp.split(':'); r.build[s] = k; gsPlay('toast'); shop(); return; }
      const c = e.target.closest('[data-rkc]'); if (c){ r.build.col = +c.dataset.rkc; gsPlay('toast'); shop(); return; }
      if (e.target.closest('[data-rk="go"]')){ race(); return; }
      return;
    }
    const a = e.target.closest('[data-gans]'); if (a){ answer(+a.dataset.gans); return; }
    const h = e.target.closest('[data-rkh]'); if (h){ chooseHop(h.dataset.rkh); return; }
    const l = e.target.closest('[data-rkl]'); if (l){ chooseLand(l.dataset.rkl); return; }
    const n = e.target.closest('[data-gnext]'); if (n){ if (r.stage === 'wrong'){ r.stage = 'go'; n.remove(); resolve({ok: false}); } else if (r.stage === 'watch') skip(); }
  });
  const hover = e => {
    if (!GMR || GMR.id !== 'rocket-race' || !R0 || R0.stage !== 'pick' || !e.target.closest) return;
    const h = e.target.closest('[data-rkh]'), l = e.target.closest('[data-rkl]');
    if (me().land) lghost(l ? l.dataset.rkl : null); else preview(h ? h.dataset.rkh : null);
  };
  document.addEventListener('mouseover', hover); document.addEventListener('focusin', hover);
  return {start, _peek: () => R0, _land: () => botLand(me())};
})();
// the race's own sounds
Object.assign(GS, {
  liftoff: () => { gsNoise(0, .9, .32, 260, .6, 'lowpass', 1400); gsTone(80, 'sawtooth', 0, .7, .1, 140); },
  thrust: () => gsNoise(0, .35, .22, 700, .8, 'bandpass', 1300),
  dent: () => { gsTone(140, 'square', 0, .16, .2, 70); gsNoise(0, .12, .3, 1800, 1.4); },
  swing: () => { gsTone(330, 'sine', 0, .5, .16, 660); gsTone(495, 'sine', .08, .45, .1, 990); },
  touch: () => { gsTone(110, 'sine', 0, .25, .4, 60); gsNoise(0, .3, .18, 500, .8, 'lowpass', 200); [784, 988, 1319].forEach((f, k) => gsTone(f, 'triangle', .25 + k * .09, .2, .2)); },
});
GM_PLAYS['rocket-race'] = () => GM_ROCKET;
GM_LEN['rocket-race'] = [['Short', 3], ['Normal', 4], ['Long', 5]];
GM_HOW['rocket-race'] = 'Start in the rocket workshop: pick a nose, an engine and fins. Each part changes how your rocket looks and gives it one strength, and your three rivals build their own. Then race to the far planet across a star chart. You hop from world to world, and every world circles its own orbit, so the distances keep changing. In orbit, a right answer lets you pick where to burn for: a world in the next column, or two columns ahead when your launch speed is 4 or more. Bigger worlds launch you faster (a moon at 2, a planet at 3, a giant at 4), but a giant’s deep gravity takes two right answers in a row to climb out of. A wrong answer in orbit sends your burn wide toward a world you didn’t pick. In flight, a wrong answer drifts you off course, and in an asteroid belt it dents your hull and slows you down. At the far planet you land: a right answer lets you brake, steer toward the pad or coast, and coasting or a wrong answer lets gravity speed up your fall. Touch down at speed 3 or less or you have to climb back up, and landing off the pad costs 2 rounds for each step you roll over to it. First rocket down wins. No timer.';
// music: drifting through space on the star chart, and a tense, quicker version for the landing
GM_MUSIC['rocket-race'] = {
  main: {
    bpm: 92, lead: 'bell', pad: 1, padOct: -12, bassType: 'tri', comp: [0, 3, 6, 10, 13], compV: 'pluck', vol: .9,
    chords: ['Am', 'F', 'C', 'G', 'Am', 'F', 'Dm', 'E', 'F', 'G', 'Em', 'Am', 'Dm', 'F', 'G', 'E'],
    mel: ['E5:6 A5:4 B5:2 C6:4', 'A5:8 F5:4 C5:4', 'G5:6 E5:2 C5:4 E5:4', 'D5:12 r:4', 'E5:4 A5:4 C6:4 E6:4', 'D6:6 C6:2 A5:8', 'F5:4 A5:4 D6:4 C6:4', 'B5:8 G#5:4 E5:4',
      'A5:6 C6:2 F6:4 E6:4', 'D6:6 B5:2 G5:8', 'G5:4 B5:4 E6:4 D6:4', 'C6:8 A5:8', 'F5:4 A5:4 D6:6 C6:2', 'A5:4 C6:4 F6:8', 'G6:4 F6:2 E6:2 D6:4 B5:4', 'G#5:8 B5:4 E6:4'],
    bass: [[0, 0, 6], [8, 7, 6]], drums: {k: 'x.......x.......', h: '..x...x...x...x.'}, drumVol: .5,
  },
  land: {
    bpm: 128, lead: 'pluck', pad: .8, bassType: 'saw', comp: [2, 6, 10, 14], vol: .9, leadVol: .85,
    chords: ['Em', 'C', 'D', 'B', 'Em', 'C', 'Am', 'B'],
    mel: ['E5:2 G5:2 B5:2 E6:2 D6:4 B5:4', 'C6:4 G5:4 E5:4 G5:4', 'F#5:2 A5:2 D6:2 F#6:2 E6:4 D6:4', 'D#6:8 B5:8',
      'E6:2 D6:2 B5:2 G5:2 E5:4 G5:4', 'C6:6 B5:2 G5:8', 'A5:4 C6:4 E6:4 C6:4', 'B5:4 D#6:4 F#6:8'],
    bass: [[0, 0, 1], [2, 0, 1], [4, 12, 1], [6, 0, 1], [8, 0, 1], [10, 0, 1], [12, 7, 1], [14, 0, 1]],
    drums: {k: 'x...x...x...x...', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.'}, drumVol: .75,
  },
};
