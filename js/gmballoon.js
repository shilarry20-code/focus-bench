/* ---------- Balloon race: ride the winds ----------
   The race seen from the side. The sky is split into five heights, and every height blows forward at its own speed;
   the speeds change every stretch of the course, and the flowing streaks and chevrons show how hard each one blows. A
   right answer lets you climb, hold or drop one height (three in a row: two heights) and adds burner fuel; climbing burns
   fuel, so you can't stay in the fastest wind for free. A wrong one cools the air and you sink one. After each question
   every balloon drifts forward with the wind at its height, give or take a gust, and balloons sharing a height close
   together share its wind and go slower. Everyone picks at once. Hills block the low heights, storm clouds up high knock
   you down and stop you, and warm air over the wheat fields lifts low balloons and warms their burner. Power-ups float at
   some heights along the way (a fuel can, a tailwind kite, a spark for a free climb, a storm brolly): the first balloon to
   drift through one at its height grabs it. First balloon across the finish line wins. No timer. */
const GM_BALLOON = (() => {
  const W = 1200, H = 540, TOP = 5, BH = 76, Y0 = 66, GY = Y0 + TOP * BH;   // view, heights, band height, ground line
  const D = 220, S = 440, X0 = 160, HM = 26;                 // px per round at speed 1, stretch length, start, hill margin
  const LV = [{n: 'Light', s: .6, c: 1}, {n: 'Steady', s: .9, c: 2}, {n: 'Brisk', s: 1.2, c: 3}, {n: 'Strong', s: 1.5, c: 4}];
  const FMAX = 5, F0 = 3, G_LO = .75, G_HI = 1.25, CR = 150;   // fuel tank, starting fuel, gusts, how close counts as sharing
  const M_PX = 400 / D;                                      // metres per px
  let R0, ST, $;
  const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
  const bandY = h => GY - (h - .5) * BH;
  const km = px => { const m = Math.max(0, px) * M_PX; return m >= 1000 ? `${(m / 1000).toFixed(1)} km` : `${Math.round(m / 10) * 10} m`; };
  const f0 = n => n.toFixed(0);
  const cost = (p, h) => h > p.h && !p.spark ? (h - p.h > 1 ? 3 : 2) : 0;     // fuel a climb burns (none with a spark)
  const shareOf = k => Math.max(.55, 1 - .2 * k);              // how much wind you keep with k others beside you
  // power-ups: what each is called, its colour, what it does, how much a bot wants it, and its little picture (about 24 px, centred)
  const PU = {
    fuel: {n: 'fuel can', c: '#e5383b', tip: '+2 burner fuel', v: 45,
      art: '<rect x="-8" y="-8" width="16" height="18" rx="3" fill="#e5383b" stroke="#8c1d22" stroke-width="1.5"/><path d="M-5 -8 v-3 h6 v3" stroke="#8c1d22" stroke-width="2" fill="none"/><path d="M5 -8 l4 -4" stroke="#8c1d22" stroke-width="2.4" stroke-linecap="round"/><path d="M0 -3 C3 1 4 3 4 5 A4 4 0 0 1 -4 5 C-4 3 -3 1 0 -3Z" fill="#fff"/>'},
    kite: {n: 'tailwind kite', c: '#3fb6e0', tip: 'your next drift goes 50% farther', v: 50,
      art: '<path d="M0 -12 L8 -3 L0 7 L-8 -3Z" fill="#4cc9f0" stroke="#1d6f8c" stroke-width="1.5" stroke-linejoin="round"/><path d="M0 -12 V7 M-8 -3 H8" stroke="#1d6f8c" stroke-width="1"/><path d="M0 7 q4 2.5 0 5 q-4 2.5 0 5" stroke="#f72585" stroke-width="1.8" fill="none" stroke-linecap="round"/>'},
    spark: {n: 'spark', c: '#ff8a2a', tip: 'your next climb burns no fuel', v: 35,
      art: '<path d="M0 -12 C7 -5 9 1 6 7 C4 11 -4 11 -6 7 C-9 1 -5 -2 -2 -6 C-2 -2 0 0 2 -1 C3 -5 1 -9 0 -12Z" fill="#ff8a2a" stroke="#b34700" stroke-width="1.4" stroke-linejoin="round"/><path d="M0 1 C3 3 3 7 0 8.5 C-3 7 -3 3 0 1Z" fill="#ffe066"/>'},
    brolly: {n: 'storm brolly', c: '#9d4edd', tip: 'the next storm cloud can\u2019t knock you down', v: 30,
      art: '<path d="M-11 -2 A11 10 0 0 1 11 -2 Q8 -4 5.5 -2 Q3 -4 0 -2 Q-3 -4 -5.5 -2 Q-8 -4 -11 -2Z" fill="#9d4edd" stroke="#3c096c" stroke-width="1.4" stroke-linejoin="round"/><path d="M0 -12 V-14 M0 -2 V8 q0 3 -3 3 q-3 0 -3 -3" stroke="#3c096c" stroke-width="2" fill="none" stroke-linecap="round"/>'},
  };
  const puIcon = (k, cls = '') => `<svg class="bl-pu${cls}" viewBox="-14 -14 28 28" aria-hidden="true">${PU[k].art}</svg>`;

  /* ---- the course ---- */
  function course(N){
    const FX = Math.round(X0 + D * N * .85), ns = Math.ceil((FX + W) / S);
    // each stretch: the five heights get Light, Steady, Brisk, Brisk and Strong, higher ones usually faster
    const lv = Array.from({length: ns}, () => {
      const sc = [1, 2, 3, 4, 5].map(b => ({b, v: b * .55 + rnd(0, 2.6)})).sort((a, b) => a.v - b.v), out = [];
      [0, 1, 2, 2, 3].forEach((l, k) => { out[sc[k].b - 1] = l; });
      return out;
    });
    // hills and warm fields take turns along the ground; storms sit up high, sometimes right over a hill
    const hills = [], warm = [], storms = [];
    let x = X0 + 430, k = 0;
    const kinds = gmShuffle(['hill', 'hill', 'warm', 'hill', 'warm']);
    while (x < FX - 300){
      const kind = kinds[k++ % kinds.length];
      if (kind === 'hill'){ const w = rnd(110, 170); hills.push({x0: x, x1: x + w, h: Math.random() < .62 ? 1 : 2, t: Math.random()}); x += w; }
      else { const w = rnd(160, 220); warm.push({x0: x, x1: x + w}); x += w; }
      x += rnd(230, 380);
    }
    let sx = X0 + rnd(650, 900);
    while (sx < FX - 260){ const w = rnd(130, 180); storms.push({x0: sx, x1: sx + w, b: pick([[5], [4, 5], [4, 5], [4]])}); sx += w + rnd(560, 900); }
    // power-ups float here and there at one height: never inside a hill or a storm cloud
    const pups = [], kinds2 = ['fuel', 'fuel', 'kite', 'kite', 'spark', 'brolly'];
    for (let px = X0 + rnd(280, 380); px < FX - 160; px += rnd(250, 420)){
      const fl = hills.reduce((m, hl) => px >= hl.x0 - HM - 24 && px <= hl.x1 + HM + 24 ? Math.max(m, hl.h) : m, 0);
      const ok = [1, 2, 3, 4, 5].filter(h => h > fl && !storms.some(s => s.b.includes(h) && px >= s.x0 - HM - 30 && px <= s.x1 + 30));
      if (ok.length && Math.random() < .8) pups.push({x: px, h: pick(ok), k: pick(kinds2), by: null});
    }
    return {N, FX, lv, hills, warm, storms, pups};
  }
  const stretch = x => Math.max(0, Math.min(R0.G.lv.length - 1, Math.floor(x / S)));
  const wind = (x, h) => LV[R0.G.lv[stretch(x)][h - 1]];
  // the lowest height you can fly at over x: one above any hill under you
  const floorAt = x => R0.G.hills.reduce((m, hl) => x >= hl.x0 - HM && x <= hl.x1 + HM ? Math.max(m, hl.h) : m, 0);
  // one round of drifting at height h, with a gust g and keeping a share c of the wind: where you end up, what happened, and your height afterwards
  function sim(p, h, g = 1, c = 1){
    const G = R0.G, x = p.x;
    if (p.stall) return {x, h, h2: h, ev: 'stall', pu: [], shield: false};
    const d = D * wind(x, h).s * g * c * (p.kite ? 1.5 : 1); let to = x + d, ev = null, h2 = h, hit = null, shield = false;
    G.hills.forEach(hl => { const at = hl.x0 - HM; if (h <= hl.h && at > x - .5 && at <= to && (!hit || at < hit.at)) hit = {at, ev: 'hill'}; });
    // a storm brolly carries you through any storm cloud in your way this drift
    const st = G.storms.filter(s => s.b.includes(h) && s.x1 > x && s.x0 - HM <= to).map(s => Math.max(x, s.x0 - HM));
    if (!p.brolly) st.forEach(at => { if (!hit || at < hit.at) hit = {at, ev: 'storm'}; });
    if (hit){ to = hit.at; ev = hit.ev; if (ev === 'storm') h2 = Math.max(floorAt(to) + 1, h - 2); }
    else if (h <= 2 && G.warm.some(w => to >= w.x0 && to <= w.x1)){ h2 = h + 1; ev = 'warm'; }
    if (p.brolly) shield = st.some(at => at < to);
    const fin = to >= G.FX && x < G.FX;
    // the power-ups at this height that you drift through on the way
    const pu = (G.pups || []).filter(u => u.by == null && u.h === h && u.x > x && u.x <= to);
    return {x: to, h, h2, ev, fin, t: fin ? (G.FX - x) / d : 0, pu, shield};
  }

  /* ---- drawing ---- */
  const chev = (x, y, c, col = '#fff') => Array.from({length: c}, (_, k) => `<path d="M${f0(x + k * 9)} ${f0(y - 7)} l6 7 l-6 7" stroke="${col}" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
  // a soft wave from x0 to x1 around y
  function wave(x0, x1, y, a){
    const n = Math.max(2, Math.round((x1 - x0) / 90)), st = (x1 - x0) / n; let d = `M${f0(x0)} ${f0(y)}`;
    for (let k = 0; k < n; k++) d += ` Q${f0(x0 + k * st + st / 2)} ${f0(y + (k % 2 ? a : -a))} ${f0(x0 + (k + 1) * st)} ${f0(y)}`;
    return d;
  }
  // the wind: flowing streams, more and faster where it blows harder, and its chevrons where each stretch begins
  function winds(G){
    const out = [];
    G.lv.forEach((row, si) => {
      const x0 = si * S;
      if (si) out.push(`<path d="M${x0} ${Y0 + 4} V${GY - 4}" stroke="url(#bsDivG)" stroke-width="2"/>`);
      row.forEach((l, b) => {
        const v = LV[l], y = bandY(b + 1), dur = (4.8 / v.s).toFixed(2), dash = 34 + Math.round(v.s * 34);
        for (let k = 0; k < v.c; k++){
          const yy = y - 22 + (k + .5) * 44 / v.c + rnd(-4, 4);
          out.push(`<path class="bs-flow" style="--d:${dur}s;animation-delay:${(-rnd(0, 5)).toFixed(2)}s" d="${wave(x0 + 6, x0 + S - 6, yy, 3 + v.s * 2.5)}" stroke="#fff" stroke-width="${(1.3 + v.s * .9).toFixed(1)}" stroke-dasharray="${dash} ${240 - dash}" fill="none" stroke-linecap="round"/>`);
        }
        const cx = x0 + 34 + ((b * 137 + si * 61) % 140);
        out.push(`<g transform="translate(${f0(cx)} ${f0(y)})" opacity=".9">${chev(1, 2, v.c, 'rgba(20,60,120,.3)')}${chev(0, 0, v.c)}</g>`);
      });
    });
    return out.join('');
  }
  const cloud = (x, y, s, o) => `<g transform="translate(${f0(x)} ${f0(y)}) scale(${s.toFixed(2)})" opacity="${o.toFixed(2)}"><g class="bs-drift" style="animation-delay:${(-rnd(0, 40)).toFixed(1)}s"><ellipse cy="9" rx="60" ry="13" fill="#d6e6f5"/><circle cx="-32" r="20" fill="#fff"/><circle cx="-5" cy="-13" r="27" fill="#fff"/><circle cx="25" cy="-3" r="21" fill="#fff"/><circle cx="44" cy="5" r="12" fill="#fff"/><ellipse cy="5" rx="58" ry="12" fill="#fff"/></g></g>`;
  function clouds(len){
    const out = []; for (let x = -100; x < len * .06 + W + 200; x += rnd(170, 300)) out.push(cloud(x, rnd(20, Y0 + BH * 1.6), rnd(.45, 1), rnd(.55, .85)));
    return out.join('');
  }
  // far mountains, lit from the left, with snow on the tall ones and haze at their feet
  function mountains(len){
    const out = [], w = len * .12 + W + 300;
    for (let x = -150; x < w; x += rnd(130, 220)){
      const hw = rnd(120, 200), h = rnd(105, 200), b = GY + 6;
      out.push(`<path d="M${f0(x - hw)} ${b} L${f0(x)} ${f0(GY - h)} L${f0(x + hw * .12)} ${b}Z" fill="#b4c7e5"/><path d="M${f0(x)} ${f0(GY - h)} L${f0(x + hw)} ${b} L${f0(x + hw * .12)} ${b}Z" fill="#97aed4"/>`);
      if (h > 150) out.push(`<path d="M${f0(x - hw * .26)} ${f0(GY - h * .74)} L${f0(x)} ${f0(GY - h)} L${f0(x + hw * .26)} ${f0(GY - h * .74)} L${f0(x + hw * .12)} ${f0(GY - h * .69)} L${f0(x + hw * .02)} ${f0(GY - h * .77)} L${f0(x - hw * .1)} ${f0(GY - h * .69)}Z" fill="#f4f8ff"/>`);
    }
    out.push(`<rect x="-300" y="${GY - 120}" width="${f0(w + 600)}" height="130" fill="url(#bsHaze)"/>`);
    return out.join('');
  }
  // nearer rolling hills, with little woods along the tops
  function far(len){
    const w = len * .3 + W + 400, out = [];
    [['#a9d0bd', 42, 92, 150], ['#8dc193', 22, 58, 110]].forEach(([col, lo, hi, step], li) => {
      let d = `M-300 ${GY + 8}`; const tops = [];
      for (let x = -300; x < w; x += step){ const h = rnd(lo, hi); d += ` Q${f0(x + step / 2)} ${f0(GY - 2 * h)} ${f0(x + step)} ${GY}`; tops.push([x + step / 2, GY - h]); }
      out.push(`<path d="${d} V${GY + 12} H-300Z" fill="${col}"/>`);
      if (li) tops.forEach(([x, y]) => { if (Math.random() < .6) for (let k = 0; k < 3; k++) out.push(`<circle cx="${f0(x + (k - 1) * 9 + rnd(-3, 3))}" cy="${f0(y + 4 + Math.abs(k - 1) * 3)}" r="${f0(rnd(5, 8))}" fill="#6ea77a"/>`); });
    });
    out.push(`<rect x="-300" y="${GY - 40}" width="${f0(w + 600)}" height="50" fill="url(#bsHaze)" opacity=".6"/>`);
    return out.join('');
  }
  function tree(x, y, s){
    const t = Math.random(), sh = `<ellipse cx="${f0(x + 4)}" cy="${f0(y + 2)}" rx="${f0(13 * s)}" ry="3.5" fill="#000" opacity=".12"/>`;
    if (t < .35) return `${sh}<g transform="translate(${f0(x)} ${f0(y)}) scale(${s.toFixed(2)})"><rect x="-2.5" y="-10" width="5" height="11" fill="#6b4226"/><path d="M0 -44 L13 -20 H6 L15 -8 H-15 L-6 -20 H-13Z" fill="#2f7040"/><path d="M0 -44 L-13 -20 H-6 L-15 -8 H0Z" fill="#3e8a4f"/></g>`;
    return `${sh}<g transform="translate(${f0(x)} ${f0(y)}) scale(${s.toFixed(2)})"><rect x="-3" y="-14" width="6" height="15" fill="#6b4226"/><circle cy="-24" r="15" fill="#3c7d35"/><circle cx="-9" cy="-18" r="10" fill="#3c7d35"/><circle cx="9" cy="-17" r="10" fill="#357030"/><circle cx="-4" cy="-28" r="9" fill="#58a447"/><circle cx="-7" cy="-31" r="4" fill="#7cc35e"/></g>`;
  }
  function house(x, y){
    const t = Math.random();
    if (t < .4) return `<g transform="translate(${f0(x)} ${f0(y)})"><rect x="-16" y="-24" width="32" height="25" fill="#c8453a"/><path d="M-19 -24 L-12 -36 H12 L19 -24Z" fill="#5a2a24"/><path d="M-6 1 V-13 H6 V1 M-6 -13 L6 1 M6 -13 L-6 1" stroke="#fff" stroke-width="2" fill="none"/><path d="M-6 -13 H6 V1 H-6Z" stroke="#fff" stroke-width="2" fill="none"/><g transform="translate(24 0)"><rect x="-6" y="-34" width="12" height="35" fill="#cfd6df"/><path d="M-6 -34 Q0 -44 6 -34Z" fill="#9aa6b5"/><path d="M-6 -24 H6 M-6 -14 H6" stroke="#aab4c2" stroke-width="1.5"/></g></g>`;
    const roof = pick(['#b8443a', '#3a6fb8', '#7a5a8a', '#3d7a5a']);
    return `<g transform="translate(${f0(x)} ${f0(y)})"><rect x="-15" y="-18" width="30" height="19" fill="#f7ecd6"/><rect x="5" y="-34" width="5" height="10" fill="#8a6a5a"/><path d="M-19 -17 L0 -32 L19 -17Z" fill="${roof}"/><rect x="-10" y="-12" width="6" height="6" fill="#ffd66b"/><rect x="4" y="-12" width="6" height="6" fill="#ffd66b"/><rect x="-3" y="-8" width="6" height="9" fill="#8a5a3a"/></g>`;
  }
  function ground(G){
    const end = G.lv.length * S, L = -400, Rr = end + 400, out = [`<rect x="${L}" y="${GY}" width="${Rr - L}" height="${H - GY}" fill="url(#bsGrass)"/><path d="M${L} ${GY + 1} H${Rr}" stroke="#a7dc72" stroke-width="3"/>`];
    // a strip of fields in perspective, with hedges between them
    for (let x = L; x < Rr; ){ const w = rnd(100, 190); out.push(`<path d="M${f0(x)} ${GY + 16} H${f0(x + w)} L${f0(x + w + 16)} ${GY + 48} H${f0(x + 16)}Z" fill="url(#${pick(['bsCropA', 'bsCropB', 'bsCropC', 'bsCropA', 'bsPlow'])})"/><path d="M${f0(x + w)} ${GY + 16} L${f0(x + w + 16)} ${GY + 48}" stroke="#4f8a3c" stroke-width="4" stroke-linecap="round"/>`); x += w; }
    out.push(`<path d="M${L} ${GY + 15} H${Rr}" stroke="#4f8a3c" stroke-width="5" stroke-linecap="round"/><path d="M${L} ${GY + 49} H${Rr}" stroke="#4f8a3c" stroke-width="4"/>`);
    // a river winding along the front, with flowers in the grass
    const rv = wave(L, Rr, GY + 66, 6);
    out.push(`<path d="${rv}" stroke="#5f9a45" stroke-width="22" fill="none"/><path d="${rv}" stroke="#5aaee0" stroke-width="16" fill="none"/><path d="${rv}" stroke="#bfe7fb" stroke-width="2.5" stroke-dasharray="22 48" fill="none" class="bs-glint"/>`);
    for (let x = L; x < Rr; x += rnd(26, 60)) out.push(`<circle cx="${f0(x)}" cy="${f0(GY + rnd(80, 92))}" r="2.4" fill="${pick(['#fff', '#ffd54a', '#ff8fb1', '#fff'])}"/>`);
    // trees, farmhouses and barns along the far edge
    // (none where a hill stands, so nothing pokes out from under it)
    const underHill = x => G.hills.some(hl => x > hl.x0 - HM - 110 && x < hl.x1 + HM + 70);
    for (let x = -200; x < end; x += rnd(55, 120)) if (!underHill(x)) out.push(Math.random() < .16 ? house(x, GY + 10) : [0, 1, 2].slice(0, 1 + Math.floor(Math.random() * 3)).map(k => tree(x + k * 15, GY + 10 - (k % 2) * 3, rnd(.75, 1.1))).join(''));
    // warm air: a golden wheat field set into the strip of fields like the others (same slant, hedges on both
    // ends), with a soft haze and heat shimmer rising out of it into the two lowest heights
    G.warm.forEach(w => {
      const wd = w.x1 - w.x0, T = GY + 16, B = GY + 48, sl = y => (y - T) / (B - T) * 16;
      out.push(`<path d="M${f0(w.x0 - 4)} ${T} C${f0(w.x0 - 14)} ${f0(GY - BH * .9)} ${f0(w.x0 + wd * .2)} ${f0(GY - BH * 1.7)} ${f0(w.x0 + wd / 2 + 8)} ${f0(GY - BH * 1.7)} C${f0(w.x1 - wd * .2 + 16)} ${f0(GY - BH * 1.7)} ${f0(w.x1 + 30)} ${f0(GY - BH * .9)} ${f0(w.x1 + 20)} ${T}Z" fill="url(#bsHeat)" filter="url(#bsSoft)"/>
        <path d="M${f0(w.x0)} ${T} H${f0(w.x1)} L${f0(w.x1 + 16)} ${B} H${f0(w.x0 + 16)}Z" fill="url(#bsWheat)"/>
        ${[T + 6, T + 15, T + 25].map((y, r) => { const s = .8 + r * .25, step = 8 + r * 2; return Array.from({length: Math.floor((wd - 8) / step)}, (_, k) => { const x = w.x0 + 6 + sl(y) + k * step; return `<path d="M${f0(x)} ${f0(y + 4 * s)} v${f0(-6 * s)}" stroke="#b8891c" stroke-width="${(1.2 * s).toFixed(1)}"/><ellipse cx="${f0(x)}" cy="${f0(y - 3 * s)}" rx="${(1.8 * s).toFixed(1)}" ry="${(3.4 * s).toFixed(1)}" fill="#f7d566"/>`; }).join(''); }).join('')}
        <path d="M${f0(w.x0)} ${T} L${f0(w.x0 + 16)} ${B} M${f0(w.x1)} ${T} L${f0(w.x1 + 16)} ${B}" stroke="#4f8a3c" stroke-width="4" stroke-linecap="round"/>
        ${Array.from({length: Math.max(2, Math.floor(wd / 40))}, (_, k) => { const x = w.x0 + 24 + k * (wd - 40) / Math.max(1, Math.floor(wd / 40) - 1); return `<path class="bs-heat" style="animation-delay:${(-(k * .7) % 2.4).toFixed(2)}s" d="M${f0(x)} ${GY + 6} q6 -10 0 -20 q-6 -10 0 -20 q6 -10 0 -20" stroke="#ffa94d" stroke-width="2.6" fill="none" stroke-linecap="round"/>`; }).join('')}`);
    });
    // hills: steep sides, so a balloon too low stops at the foot. Each is a rounded mound standing in the front fields: its
    // base curves toward you over the field strip, it is lit from the left and shaded on the right, and crop rows wrap over it
    G.hills.forEach((hl, hi) => {
      const w = hl.x1 - hl.x0, xm = (hl.x0 + hl.x1) / 2, top = GY - hl.h * BH + 12, P0 = [hl.x0 + w * .14, top + 20], C = [xm, top - 22], P2 = [hl.x1 - w * .14, top + 20];
      const BS = GY + 18, BF = GY + 52;   // where the base meets the ground at the sides, and how far its front comes toward you
      const L = hl.x0 - HM - 44, Rr = hl.x1 + HM + 44, rim = `M${f0(L)} ${BS} C${f0(L + 46)} ${BS - 6} ${f0(hl.x0 - 8)} ${f0(top + 50)} ${f0(P0[0])} ${f0(P0[1])} Q${f0(C[0])} ${f0(C[1])} ${f0(P2[0])} ${f0(P2[1])} C${f0(hl.x1 + 8)} ${f0(top + 50)} ${f0(Rr - 46)} ${BS - 6} ${f0(Rr)} ${BS}`;
      const front = `Q${f0(xm)} ${f0(2 * BF - BS)} ${f0(L)} ${BS}`, d = `${rim} ${front}Z`, cid = `bsHC${hi}`;
      const on = u => [0, 1].map(i => (1 - u) * (1 - u) * P0[i] + 2 * u * (1 - u) * C[i] + u * u * P2[i]);
      // crop rows: each one curves toward you less the higher it sits, so they read as wrapping round the mound
      const rows = Array.from({length: 7}, (_, k) => { const t = (k + 1) / 8, y = BS - t * (BS - top - 26), b = (BF - BS) * (1 - t) * 1.05 + 4; return `<path d="M${f0(L - 10)} ${f0(y)} Q${f0(xm)} ${f0(y + 2 * b)} ${f0(Rr + 10)} ${f0(y)}" stroke="${k % 2 ? '#3f7a2e' : '#c4ea95'}" stroke-width="${k % 2 ? 2 : 7}" fill="none" opacity="${k % 2 ? .28 : .22}"/>`; }).join('');
      out.push(`<ellipse cx="${f0(xm + 26)}" cy="${f0(BF - 6)}" rx="${f0((Rr - L) / 2 + 10)}" ry="12" fill="#1f3d14" opacity=".22"/>
        <clipPath id="${cid}"><path d="${d}"/></clipPath>
        <path d="${d}" fill="url(#${hl.h > 1 ? 'bsHillB' : 'bsHillA'})"/>
        <g clip-path="url(#${cid})">${rows}<rect x="${f0(L)}" y="${f0(top - 30)}" width="${f0(Rr - L)}" height="${f0(BF - top + 40)}" fill="url(#bsHillLit)"/><rect x="${f0(L)}" y="${f0(top - 30)}" width="${f0(Rr - L)}" height="${f0(BF - top + 40)}" fill="url(#bsHillShade)"/></g>
        <path d="${rim}" stroke="#40702e" stroke-width="2.5" stroke-linejoin="round" fill="none"/><path d="M${f0(Rr)} ${BS} ${front}" stroke="#4a8236" stroke-width="2" fill="none" opacity=".8"/>
        <path d="M${f0(hl.x0 + w * .12)} ${f0(top + 40)} Q${f0(xm - w * .1)} ${f0(top + 2)} ${f0(xm + w * .15)} ${f0(top + 10)}" stroke="#d4f3a8" stroke-width="5" fill="none" opacity=".55" stroke-linecap="round"/>
        ${[.22, .7, .84].map(u => { const [x, y] = on(u); return tree(x, y + 6, .5); }).join('')}
        <g transform="translate(${f0(xm + (hl.t - .5) * w * .3)} ${f0(top + 4)})"><path d="M0 0 V-26" stroke="#3a2414" stroke-width="3"/><path d="M0 -26 L16 -20 L0 -14Z" fill="#e5383b" stroke="#3a2414" stroke-width="1.5"/></g>`);
    });
    // start and finish
    out.push(`<g transform="translate(${X0 - 70} ${GY})"><ellipse cx="40" cy="6" rx="70" ry="7" fill="#d9c79a"/><path d="M0 4 V-70" stroke="#7a4a24" stroke-width="5"/><rect x="-26" y="-92" width="70" height="28" rx="7" fill="#f6e7c8" stroke="#8a5a35" stroke-width="3"/><text x="9" y="-73" text-anchor="middle" class="bs-sign">START</text></g>`);
    const fx = G.FX, sq = Array.from({length: Math.ceil((GY - Y0 + 20) / 16)}, (_, k) => `<rect x="${k % 2 ? 0 : 8}" y="${Y0 - 20 + k * 16}" width="8" height="16" fill="#1b1d24"/>`).join('');
    const bunt = [], bx0 = fx, by0 = Y0 - 4, bx1 = fx + 190, by1 = GY - 2, bc = [fx + 120, Y0 + 150];
    for (let k = 0; k < 11; k++){ const u = (k + .5) / 11, x = (1 - u) ** 2 * bx0 + 2 * u * (1 - u) * bc[0] + u * u * bx1, y = (1 - u) ** 2 * by0 + 2 * u * (1 - u) * bc[1] + u * u * by1; bunt.push(`<path d="M${f0(x - 7)} ${f0(y)} h14 l-7 15Z" fill="${['#e5383b', '#f2c14e', '#3a86ff', '#2ec4b6', '#ff7f50'][k % 5]}"/>`); }
    out.push(`<path d="M${bx0} ${by0} Q${bc[0]} ${bc[1]} ${bx1} ${by1}" stroke="#5a4030" stroke-width="1.5" fill="none"/>${bunt.join('')}
      <g transform="translate(${fx - 8} 0)"><rect y="${Y0 - 20}" width="16" height="${GY - Y0 + 20}" fill="#fff" stroke="#1b1d24" stroke-width="2"/>${sq}<circle cx="8" cy="${Y0 - 26}" r="7" fill="#f2c14e" stroke="#a87a12" stroke-width="2"/></g>
      <g transform="translate(${fx} ${Y0 - 20})"><path d="M8 0 h88 l-11 17 l11 17 h-88Z" fill="#e5383b" stroke="#f2c14e" stroke-width="2.5" stroke-linejoin="round"/><text x="48" y="23" text-anchor="middle" class="bs-sign light">FINISH</text></g>
      <rect x="${fx - 60}" y="${GY + 2}" width="120" height="14" fill="url(#bsCheck)" stroke="#1b1d24" stroke-width="2"/>`);
    return out.join('');
  }
  // storm clouds fill their heights: puffy tops lit from above, a dark underside, rain and lightning
  function storms(G){
    return G.storms.map((s, si) => {
      const top = GY - Math.max(...s.b) * BH + 4, bot = GY - (Math.min(...s.b) - 1) * BH - 8, w = s.x1 - s.x0, hh = bot - top, xm = (s.x0 + s.x1) / 2;
      // a wide, flat-bottomed thunderhead: a rounded body, puffs along its top that never stick out past its sides, scallops under it
      const bt = top + hh * .36, bb = bot - 14, bh = bb - bt, n = Math.max(3, Math.round(w / 42)), pr = Math.min(w / n * .62, hh * .3);
      const puffs = Array.from({length: n}, (_, k) => { const u = (k + .5) / n, sn = Math.sin(u * Math.PI), r = pr * (.72 + .38 * sn) * rnd(.9, 1.1); return [s.x0 + pr * .7 + u * (w - pr * 1.4) + rnd(-5, 5), bt + r * .25 - sn * hh * .1 + rnd(-3, 3), r]; });
      [[s.x0 + bh * .5, bt + bh * .45, bh * .52], [s.x1 - bh * .5, bt + bh * .42, bh * .55]].forEach(q => puffs.push(q));
      const ns = Math.max(3, Math.round(w / 26));
      const shape = `${puffs.map(([x, y, r]) => `<circle cx="${f0(x)}" cy="${f0(y)}" r="${f0(r)}"/>`).join('')}<rect x="${f0(s.x0 + bh * .3)}" y="${f0(bt)}" width="${f0(w - bh * .6)}" height="${f0(bh)}" rx="${f0(bh * .5)}"/>${Array.from({length: ns}, (_, k) => `<circle cx="${f0(s.x0 + bh * .5 + k * (w - bh) / (ns - 1))}" cy="${f0(bb - 2)}" r="${f0(rnd(10, 14))}"/>`).join('')}`;
      return `<g class="bs-storm"><defs><linearGradient id="bsSG${si}" gradientUnits="userSpaceOnUse" x1="0" y1="${f0(top)}" x2="0" y2="${f0(bot)}"><stop offset="0" stop-color="#aab0c3"/><stop offset=".5" stop-color="#727a91"/><stop offset="1" stop-color="#454b60"/></linearGradient></defs>
        ${Array.from({length: Math.round(w / 14)}, (_, k) => `<path class="bs-rain" style="animation-delay:${(-rnd(0, .9)).toFixed(2)}s" d="M${f0(s.x0 + 8 + k * 14 + rnd(-4, 4))} ${f0(bot - 4 + rnd(0, 8))} l-6 22" stroke="#a7b8d8" stroke-width="2" stroke-linecap="round"/>`).join('')}
        <path class="bs-bolt" d="M${f0(s.x0 + w * .45)} ${f0(bb - 6)} l-14 34 h12 l-8 30 l26 -42 h-12 l8 -22Z" fill="#ffe066" stroke="#c48a00" stroke-width="2" stroke-linejoin="round"/>
        <g fill="#2c3042" opacity=".3" transform="translate(5 8)">${shape}</g><g fill="url(#bsSG${si})">${shape}</g>
        <g fill="#d3d8e4" opacity=".5">${puffs.map(([x, y, r]) => `<circle cx="${f0(x - r * .25)}" cy="${f0(y - r * .32)}" r="${f0(r * .5)}"/>`).join('')}</g>
        <ellipse cx="${f0(xm)}" cy="${f0(bot - 12)}" rx="${f0(w * .4)}" ry="8" fill="#2f3346" opacity=".4"/>
        <g class="bs-flash" fill="#fff">${shape}</g></g>`;
    }).join('');
  }
  const balloon = (p, i) => `<g class="bs-env">${RC_SPR.balloon(RC_COLS[i])}</g>`;

  /* ---- a game ---- */
  function start(r, st){
    R0 = r; ST = st; $ = s => st.querySelector(s);
    r.N = r.len || 14; r.k = 0; r.right = 0; r.G = course(r.N);
    const G = r.G, bots = gmBots(3);
    r.ps = [bots[0], {me: true, name: 'You'}, bots[1], bots[2]].map((p, i) => ({...p, i, x: X0, h: [3, 2, 1, 4][i], streak: 0, fin: false, right: 0, fuel: F0}));
    st.innerHTML = `<div class="bs-top"><div class="bs-mapw">
        <svg class="bs-map" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-label="The race from the side: five heights of wind, the balloons, hills, storms, warm air and the finish line">
          <defs><linearGradient id="bsSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3d8bd9"/><stop offset=".45" stop-color="#78b8ee"/><stop offset=".8" stop-color="#c9e6fb"/><stop offset="1" stop-color="#fde6c4"/></linearGradient>
          <radialGradient id="bsSun"><stop offset="0" stop-color="#fffbe8"/><stop offset=".22" stop-color="#fff2bd" stop-opacity=".9"/><stop offset="1" stop-color="#ffe9a0" stop-opacity="0"/></radialGradient>
          <linearGradient id="bsHaze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e6f2fb" stop-opacity="0"/><stop offset="1" stop-color="#e6f2fb" stop-opacity=".85"/></linearGradient>
          <linearGradient id="bsHeat" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffb04a" stop-opacity=".34"/><stop offset=".55" stop-color="#ffd27a" stop-opacity=".14"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></linearGradient>
          <linearGradient id="bsGrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fcb5f"/><stop offset="1" stop-color="#5a9a40"/></linearGradient>
          <linearGradient id="bsHillA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#97d26b"/><stop offset="1" stop-color="#5e9b44"/></linearGradient>
          <linearGradient id="bsHillB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#84bd5d"/><stop offset="1" stop-color="#4b8136"/></linearGradient>
          <linearGradient id="bsHillShade" x1="0" y1="0" x2="1" y2="0"><stop offset=".45" stop-color="#1f3d14" stop-opacity="0"/><stop offset="1" stop-color="#1f3d14" stop-opacity=".38"/></linearGradient>
          <radialGradient id="bsHillLit" cx=".36" cy=".18" r=".62"><stop offset="0" stop-color="#f4ffd8" stop-opacity=".45"/><stop offset="1" stop-color="#f4ffd8" stop-opacity="0"/></radialGradient>
          <linearGradient id="bsDivG" gradientUnits="userSpaceOnUse" x1="0" y1="${Y0}" x2="0" y2="${GY}"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
          <linearGradient id="bsMineG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".38"/><stop offset=".5" stop-color="#fff" stop-opacity=".14"/><stop offset="1" stop-color="#fff" stop-opacity=".05"/></linearGradient>
          ${[['bsCropA', '#a6d16b', '#93c05a'], ['bsCropB', '#cfe08a', '#bcd277'], ['bsCropC', '#7fbf5f', '#6dae50'], ['bsPlow', '#c9a26b', '#b48c57'], ['bsWheat', '#f0c75a', '#d9aa3a']].map(([id, a, b]) => `<pattern id="${id}" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(28)"><rect width="9" height="9" fill="${a}"/><rect width="3" height="9" fill="${b}"/></pattern>`).join('')}
          <pattern id="bsCheck" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="14" fill="#fff"/><rect width="7" height="7" fill="#1b1d24"/><rect x="7" y="7" width="7" height="7" fill="#1b1d24"/></pattern>
          <filter id="bsSoft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="7"/></filter>
          <linearGradient id="bsEdgeG" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="60" y2="0"><stop offset=".7" stop-color="#000"/><stop offset="1" stop-color="#fff"/></linearGradient>
          <mask id="bsEdge" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="url(#bsEdgeG)"/></mask></defs>
          <rect width="${W}" height="${H}" fill="url(#bsSky)"/>
          <g transform="translate(1010 78)"><circle r="160" fill="url(#bsSun)"/><circle r="30" fill="#fffaf0"/></g>
          <g id="bsClouds" class="bs-cam">${clouds(G.FX)}</g>
          <g id="bsMts" class="bs-cam">${mountains(G.FX)}</g>
          <g id="bsFar" class="bs-cam">${far(G.FX)}</g>
          <g id="bsBands">${[2, 4].map(k => `<rect y="${GY - k * BH}" width="${W}" height="${BH}" fill="#fff" opacity=".06"/>`).join('')}${[1, 2, 3, 4].map(k => `<path d="M0 ${GY - k * BH} H${W}" stroke="#fff" stroke-width="1.5" opacity=".22"/>`).join('')}<rect id="bsMine" x="0" width="${W}" height="${BH}" fill="url(#bsMineG)"/></g>
          <g mask="url(#bsEdge)"><g id="bsWinds" class="bs-cam">${winds(G)}</g></g>
          <g id="bsWorld" class="bs-cam">
            <g>${ground(G)}</g>
            <g>${storms(G)}</g>
            <g id="bsPups"></g>
            <g id="bsPrev"></g>
            <g id="bsBalloons">${r.ps.map((p, i) => [p, i]).sort((a, b) => !!a[0].me - !!b[0].me).map(([p, i]) => `<g class="bs-b${p.me ? ' me' : ''}" data-b="${i}"><g transform="scale(.5)">${balloon(p, i)}</g><g class="bs-tagw"><rect x="-32" y="34" width="64" height="18" rx="9" fill="${p.me ? RC_COLS[i] : 'rgba(10,20,40,.72)'}" stroke="${RC_COLS[i]}" stroke-width="2"/><text class="bs-tag${p.me ? ' me' : ''}" y="47" text-anchor="middle"></text></g></g>`).join('')}</g>
          </g>
          <g class="bs-hts"><rect x="8" y="${Y0 + 4}" width="30" height="${TOP * BH - 8}" rx="15" fill="rgba(16,42,84,.36)" stroke="rgba(255,255,255,.6)" stroke-width="1.5"/><circle id="bsMyH" cx="23" cy="${bandY(2)}" r="12" fill="${RC_COLS[1]}" stroke="#fff" stroke-width="2"/>${[1, 2, 3, 4, 5].map(h => `<text x="23" y="${bandY(h) + 5}" text-anchor="middle" class="bs-hn">${h}</text>`).join('')}</g>
        </svg>
        <div class="rc-hud"><button class="rc-back" data-gx="leave">← Pack up the balloon</button><span class="g-bar-sp"></span><div class="rc-score"><b id="blRound"></b><small>round</small></div><div class="rc-score"><b id="rcRight">0/0</b><small>right</small></div><div class="rc-place" id="rcPlace">1st</div></div>
        <div class="rc-meter bs-meter" id="rcMeter"></div>
      </div>
      <div class="bs-prog"><span class="bs-pl">Start</span><div class="bs-track" id="bsTrack"></div><span class="bs-pl">Finish</span></div></div>
      <div class="rc-main"><div class="rc-board"><div class="rc-bh"><span id="rcTag"></span><span id="blHint"></span></div><p id="rcQ"></p></div>
        <div class="rc-ans" id="rcAns"></div>
        <div class="rc-foot"><div class="rc-feed" id="rcFeed">Every height blows at its own speed, and more chevrons mean a stronger wind. Right answers add burner fuel and let you change height, but climbing burns fuel. Balloons flying close together at one height share its wind and go slower.</div></div></div>`;
    place(); round();
  }
  const me = () => R0.ps.find(p => p.me);
  const left = p => R0.G.FX - p.x;
  const order = () => R0.ps.slice().sort((a, b) => (b.fin - a.fin) || (a.fin ? a.ft - b.ft : b.x - a.x) || (a.me ? -1 : 1));
  const placeOf = p => order().indexOf(p) + 1;
  function feed(h){ const f = $('#rcFeed'); if (f) f.innerHTML = h; }

  /* ---- rounds ---- */
  function round(){
    const r = R0; if (r.done) return;
    r.k++;
    if (r.k > r.N * 3){ finish(); return; }
    $('#blRound').textContent = r.k;
    r.h0 = new Map(r.ps.map(p => [p, p.h]));
    draw();
    if (me().fin){ watch(); return; }
    ask();
  }
  function ask(){
    const r = R0; r.q = gmNextQ(); r.locked = false; r.stage = 'q';
    $('#rcTag').textContent = r.q.tag; $('#blHint').textContent = 'Answer to steer';
    $('#rcQ').innerHTML = qInline(r.q.q);
    $('#rcAns').innerHTML = r.q.ch.map((c, i) => `<button class="rc-a" data-gans="${i}"><span class="rc-k">${'ABCD'[i]}</span><span>${qInline(c)}</span></button>`).join('');
  }
  // a wrong answer cools the air: down one height, unless a hill is right under you (then you scrape it and stall)
  function sink(p){
    if (p.h <= 1) return 'skim';
    if (p.h - 1 <= floorAt(p.x)){ p.stall = true; return 'scrape'; }
    p.h--; return 'sink';
  }
  function answer(i){
    const r = R0, m = me(); if (r.locked || r.done || r.stage !== 'q') return; r.locked = true;
    const ok = gmRecord(r.q, i);
    [...ST.querySelectorAll('[data-gans]')].forEach((b, k) => { b.disabled = true; if (k === r.q.ok) b.classList.add('right'); else if (k === i) b.classList.add('wrong'); });
    if (ok){ r.right++; m.right++; m.streak++; m.fuel = Math.min(FMAX, m.fuel + 1); r.stage = 'pick'; gmLater(() => options(gmFeedHtml(r.q, i)), 700); }
    else {
      m.streak = 0; r.stage = 'wrong';
      const s = sink(m);
      feed(gmFeedHtml(r.q, i) + ' ' + (s === 'sink' ? `<b class="rc-bad">The air in your balloon cools and you sink to height ${m.h}.</b>` : s === 'scrape' ? '<b class="rc-bad">You sink onto the hilltop and scrape to a stop for this round.</b>' : '<b class="rc-bad">You skim along at height 1.</b>'));
      $('#rcAns').insertAdjacentHTML('beforeend', '<button class="rc-next" data-gnext>Drift on →</button>'); draw();
    }
    $('#rcRight').textContent = `${r.right}/${r.log.length}`;
  }
  // after a right answer: the heights you can reach, never into a hill
  // heights you can pick: never down into a hill, but holding or climbing is always allowed, even at a hill's foot, so there is always a choice
  function reach(p){ const k = p.streak >= 3 ? 2 : 1, fl = floorAt(p.x), out = []; for (let h = Math.min(TOP, p.h + k); h >= Math.max(1, p.h - k); h--) if (h >= p.h || h > fl) out.push(h); return out; }
  // balloons flying at height h close to p right now (they may still move)
  const near = (p, h, hs) => R0.ps.filter(q => q !== p && !q.fin && (hs ? hs.get(q) : q.h) === h && Math.abs(q.x - p.x) < CR).length;
  function options(fb){
    const r = R0, m = me(), k = m.streak >= 3 ? 2 : 1;
    $('#blHint').textContent = 'Pick your height';
    $('#rcAns').innerHTML = `<div class="bl-opts">${reach(m).map(h => {
      const w = wind(m.x, h), lo = sim(m, h, G_LO), hi = sim(m, h, G_HI), c = cost(m, h), can = c <= m.fuel, n = near(m, h, r.h0);
      const verb = h > m.h ? (h - m.h > 1 ? 'Big burn to' : 'Climb to') : h < m.h ? (m.h - h > 1 ? 'Vent down to' : 'Drop to') : 'Stay at';
      const ev = (e, sure, maybe) => lo.ev === e ? sure : hi.ev === e ? maybe : '';
      const what = [lo.fin ? '<em class="bs-ok">Crosses the finish line!</em>' : hi.fin ? '<em class="bs-ok">A gust could carry you over the finish line</em>' : '',
        ev('hill', '<em class="bs-warn">You would fly into the hill and stop</em>', '<em class="bs-warn">A strong gust could push you into the hill</em>'),
        ev('storm', '<em class="bs-warn">Storm: you would drop 2 heights and stop</em>', '<em class="bs-warn">A strong gust could push you into the storm</em>'),
        lo.ev === 'warm' && hi.ev === 'warm' ? '<em class="bs-ok">Warm air lifts you a height and adds fuel</em>' : lo.ev === 'warm' || hi.ev === 'warm' ? '<em class="bs-ok">You might land in warm air</em>' : '',
        lo.shield ? '<em class="bs-ok">Your storm brolly gets you through the storm</em>' : '',
        ...lo.pu.map(u => `<em class="bs-ok">Grab the ${PU[u.k].n} on the way</em>`),
        ...hi.pu.filter(u => !lo.pu.includes(u)).map(u => `<em class="bs-ok">A gust could carry you to the ${PU[u.k].n}</em>`)].filter(Boolean);
      const a = km(lo.x - m.x), z = km(hi.x - m.x), dist = lo.ev === 'hill' || lo.ev === 'storm' || a === z ? a : a.slice(-2) === z.slice(-2) && a.endsWith(' m') === z.endsWith(' m') ? `${a.replace(/ k?m$/, '')} to ${z}` : `${a} to ${z}`;
      const fuel = c ? `Burns ${c} fuel` : h > m.h ? 'Free climb with your spark' : 'No fuel', crowd = n ? ` · ${n === 1 ? '1 balloon' : `${n} balloons`} there now` : '';
      return `<button class="bl-opt${/bs-warn/.test(what.join('')) ? ' risk' : ''}${can ? '' : ' off'}" data-blh="${h}"${can ? '' : ' disabled'}><span class="bl-ic">${blIcon(h > m.h ? 'up' : h < m.h ? 'down' : 'hold')}</span><span><b>${verb} height ${h}</b><small>${w.n} wind · ${dist}</small><small>${can ? fuel + crowd : `<em class="bs-warn">Needs ${c} fuel, you have ${m.fuel}</em>`}</small>${can ? what.map(x => `<small>${x}</small>`).join('') : ''}</span><svg class="bs-chv" viewBox="0 0 44 18" aria-hidden="true">${chev(4, 9, w.c, '#1f5aa8')}</svg></button>`;
    }).join('')}</div>`;
    feed(fb + ` <b class="rc-good">+1 fuel.</b>` + (k > 1 ? ' <b class="rc-good">Three in a row: you can move two heights at once.</b>' : ' Pick a height.'));
  }
  function blIcon(k){
    const d = {up: 'M12 19V5M6 11l6-6 6 6', down: 'M12 5v14M6 13l6 6 6-6', hold: 'M5 12h14'}[k];
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  }
  // a dashed line from your balloon to where a height would carry you, and the stretch a gust could add or take away
  function preview(h){
    const g = $('#bsPrev'); if (!g) return; const m = me();
    if (h == null || m.fin){ g.innerHTML = ''; return; }
    const lo = sim(m, h, G_LO), hi = sim(m, h, G_HI), y0 = bandY(m.h) - 8, y1 = bandY(h) - 8, bad = lo.ev === 'hill' || lo.ev === 'storm', c = bad ? '#e5383b' : RC_COLS[1];
    const mid = m.x + Math.min(60, (lo.x - m.x) / 2), path = `M${f0(m.x)} ${f0(y0)} C${f0(mid)} ${f0(y0)} ${f0(mid)} ${f0(y1)} ${f0(Math.max(mid, lo.x))} ${f0(y1)}`;
    g.innerHTML = `${hi.x > lo.x + 2 ? `<path d="M${f0(lo.x)} ${f0(y1)} H${f0(hi.x)}" stroke="#fff" stroke-width="14" stroke-linecap="round" opacity=".5"/><path d="M${f0(lo.x)} ${f0(y1)} H${f0(hi.x)}" stroke="${hi.ev === 'hill' || hi.ev === 'storm' ? '#e5383b' : c}" stroke-width="8" stroke-linecap="round" opacity=".55"/>` : ''}
      <path d="${path}" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" opacity=".75"/><path d="${path}" stroke="${c}" stroke-width="4" stroke-dasharray="10 8" fill="none" stroke-linecap="round"/>
      ${bad ? `<path d="M${f0(lo.x - 9)} ${f0(y1 - 9)} l18 18 M${f0(lo.x + 9)} ${f0(y1 - 9)} l-18 18" stroke="${c}" stroke-width="5" stroke-linecap="round"/>` : ''}`;
  }
  function choose(h){
    const r = R0, m = me(); if (r.stage !== 'pick' || r.done || cost(m, h) > m.fuel) return; r.stage = 'drift';
    const was = m.h; m.fuel -= cost(m, h); if (h > was) m.spark = false; m.h = h;
    preview(null);
    $('#rcAns').innerHTML = '';
    resolve(h === was ? `You hold at height ${h}.` : `You ${h > was ? 'fire the burner and climb' : 'open the vent and drop'} to height ${h}.`);
  }
  // the others answer too, at the same time as you: a right answer adds fuel and lets them pick the height that looks best,
  // weighing distance against fuel, crowds and the risk of a gust
  function botMove(p){
    if (p.fin) return;
    if (Math.random() >= p.acc){ p.streak = 0; sink(p); return; }
    p.right++; p.streak++; p.fuel = Math.min(FMAX, p.fuel + 1);
    const opts = reach(p).filter(h => cost(p, h) <= p.fuel);
    let best = p.h, bv = -1e9;
    opts.forEach(h => {
      const s = sim(p, h, 1, shareOf(near(p, h, R0.h0))), hi = sim(p, h, G_HI);
      const v = s.x - cost(p, h) * rnd(25, 50) + s.pu.reduce((a, u) => a + PU[u.k].v, 0) + (s.ev === 'warm' ? 50 : 0) - (s.ev === 'storm' ? 90 : 0) - (hi.ev === 'storm' || hi.ev === 'hill' ? 25 : 0) + rnd(-25, 25);
      if (v > bv){ bv = v; best = h; }
    });
    if (opts.length && Math.random() < .12) best = pick(opts);
    p.fuel -= cost(p, best); if (best > p.h) p.spark = false; p.h = best;
  }
  // everyone drifts: each height gets its own gust this round, and balloons close together at one height share its wind
  function moveAll(){
    const r = R0, res = new Map(), live = r.ps.filter(p => !p.fin), gust = [1, 2, 3, 4, 5, 6].map(() => rnd(G_LO, G_HI));
    live.forEach(p => { const k = live.filter(q => q !== p && q.h === p.h && Math.abs(q.x - p.x) < CR).length, s = sim(p, p.h, gust[p.h - 1], shareOf(k)); s.g = gust[p.h - 1]; s.k = k; res.set(p, s); });
    // a power-up goes to the first balloon to reach it
    (r.G.pups || []).forEach(u => {
      let best = null, bt = 1e9;
      res.forEach((s, p) => { if (!s.pu || !s.pu.includes(u)) return; const t = (u.x - p.x) / Math.max(1, s.x - p.x) + Math.random() * 1e-3; if (t < bt){ bt = t; best = p; } });
      if (best) (res.get(best).got = res.get(best).got || []).push(u);
    });
    res.forEach((s, p) => {
      if (s.ev !== 'stall' && p.kite){ p.kite = false; s.kited = true; }
      if (s.shield){ p.brolly = false; }
      if (s.fin){ p.fin = true; p.ft = r.k - 1 + s.t; }
      p.x = p.fin ? Math.min(s.x, r.G.FX + 90 + p.i * 14) : s.x; p.stall = false;
    });
    return res;
  }
  function settle(res){ res.forEach((s, p) => {
    p.h = s.h2; if (s.ev === 'warm') p.fuel = Math.min(FMAX, p.fuel + 1);
    (s.got || []).forEach(u => { u.by = p.i; if (u.k === 'fuel') p.fuel = Math.min(FMAX, p.fuel + 2); else p[u.k] = true; });
  }); }
  function resolve(note){
    const r = R0, m = me(), was = placeOf(m);
    r.ps.forEach(p => { if (!p.me) botMove(p); });
    const x0 = m.x, h0 = r.h0 ? r.h0.get(m) : m.h;
    const res = moveAll();
    draw();
    // the sounds of the drift: wind, burner or vent, creaking ropes and whatever you fly into
    const sm = res.get(m);
    if (sm && typeof gsBalloon === 'function') gsBalloon({dist: sm.x - x0, climb: m.h > h0, drop: m.h < h0, ev: sm.ev, shield: sm.shield, fin: sm.fin});
    gmLater(() => {
      if (r.done) return;
      settle(res);
      const ev = [];
      res.forEach((s, p) => {
        const who = esc(p.name);
        if (s.fin) ev.push(p.me ? '<b class="rc-good">You cross the finish line!</b>' : `${who} crosses the finish line.`);
        else if (s.ev === 'hill') ev.push(p.me ? '<b class="rc-bad">You fly into the hill and stop at its foot. Climb higher to get over it.</b>' : `${who} ran into a hill.`);
        else if (s.ev === 'storm') ev.push(p.me ? `<b class="rc-bad">The storm knocks you down to height ${p.h}.</b>` : `${who} got caught in a storm.`);
        else if (s.ev === 'warm' && p.me) ev.push(`<b class="rc-good">Warm air lifts you to height ${p.h} and warms your burner (+1 fuel)!</b>`);
        else if (s.ev === 'stall' && p.me) ev.push('You sit on the hilltop this round.');
        if (p.me && s.shield) ev.push('<b class="rc-good">Your storm brolly carries you safely through the storm.</b>');
        if (p.me && s.kited && !s.fin) ev.push('Your tailwind kite pulls you farther.');
        (s.got || []).forEach(u => ev.push(p.me ? `<b class="rc-good">You grab the ${PU[u.k].n}: ${PU[u.k].tip}!</b>` : `${who} grabs the ${PU[u.k].n}.`));
        if (p.me && !s.fin && s.ev !== 'stall' && s.ev !== 'hill' && s.ev !== 'storm'){ if (s.k) ev.push(`You shared the wind with ${s.k === 1 ? 'another balloon' : `${s.k} other balloons`}, which slowed you down.`); if (s.g > 1.15) ev.push('A gust carried you further.'); else if (s.g < .85) ev.push('The wind eased off.'); }
      });
      draw();
      if ((res.get(m) || {}).got) gsPlay('grab');
      const now = placeOf(m);
      const tail = m.fin ? '' : ` ${km(left(m))} to the finish.${now < was ? ` You moved up to ${gmOrd(now)}!` : ''}`;
      feed(`${note}${ev.length ? ' ' + ev.join(' ') : ''}${tail}`);
      if (r.ps.every(p => p.fin)){ gmLater(finish, 1400); return; }
      if (!m.fin && r.ps.every(p => p.fin || p.me)){ feed(`${note}${ev.length ? ' ' + ev.join(' ') : ''} <b>Everyone else is across the line.</b>`); gmLater(finish, 1800); return; }
      gmLater(round, m.fin ? 1100 : 1500);
    }, 1450);
  }
  // you are across: the others fly on, a round at a time, unless you skip to the end
  function watch(){
    const r = R0; r.stage = 'watch';
    $('#rcTag').textContent = 'Finished'; $('#blHint').textContent = '';
    $('#rcQ').textContent = `You crossed the finish line in ${gmOrd(placeOf(me()))} place. The others are still flying.`;
    if (!$('#rcAns [data-gnext]')) $('#rcAns').innerHTML = '<button class="rc-next" data-gnext>Skip to the end →</button>';
    resolve('');
  }
  function skip(){
    const r = R0; if (r.done) return;
    r.timers.forEach(f => f()); r.timers.length = 0;
    while (r.ps.some(p => !p.fin) && r.k < r.N * 3){ r.k++; r.h0 = new Map(r.ps.map(p => [p, p.h])); r.ps.forEach(p => { if (!p.me) botMove(p); }); settle(moveAll()); }
    draw(); finish();
  }

  function cam(){
    const r = R0, m = me(), up = r.ps.filter(p => !p.fin);
    const fx = m.fin ? (up.length ? Math.max(...up.map(p => p.x)) : m.x) : m.x;
    return Math.max(0, Math.min(r.G.FX + 300 - W, fx - 340));
  }
  // balloons at the same height and almost the same spot fan out side by side, and every other name tag drops a line, so each one can be read
  // side by side: balloons at one height stay at least GAP apart (each crowd centred on where its balloons really are),
  // and each name tag drops to a lower row when it would touch the tag before it
  function spread(ps, tws){
    const out = ps.map(p => ({ x: p.x, low: false })), GAP = 46;
    [...new Set(ps.map(p => p.h))].forEach(h => {
      const row = ps.map((p, i) => i).filter(i => ps[i].h === h).sort((a, b) => ps[a].x - ps[b].x || a - b), bl = [];
      row.forEach(i => {
        bl.push({ ids: [i], sum: ps[i].x });
        while (bl.length > 1){
          const a = bl[bl.length - 2], b = bl[bl.length - 1], st = c => c.sum / c.ids.length - (c.ids.length - 1) / 2 * GAP;
          if (st(a) + a.ids.length * GAP <= st(b)) break;
          bl.splice(-2, 2, { ids: [...a.ids, ...b.ids], sum: a.sum + b.sum });
        }
      });
      bl.forEach(c => { const s0 = c.sum / c.ids.length - (c.ids.length - 1) / 2 * GAP; c.ids.forEach((i, j) => { out[i].x = s0 + j * GAP; }); });
      let hiR = -1e9, loR = -1e9;
      row.forEach(i => {
        const w = (tws && tws[i]) || 64, l = out[i].x - w / 2, r = out[i].x + w / 2;
        if (l >= hiR + 4 || l - hiR >= l - loR) hiR = r; else { out[i].low = true; loR = r; }
      });
    });
    return out;
  }
  function draw(){
    const r = R0; if (!r || !ST.isConnected) return;
    const cx = cam(), m = me(), ord = order();
    $('#bsWorld').style.transform = `translate(${-cx}px, 0px)`;
    $('#bsWinds').style.transform = `translate(${-cx}px, 0px)`;
    $('#bsFar').style.transform = `translate(${f0(-cx * .3)}px, 0px)`;
    $('#bsMts').style.transform = `translate(${f0(-cx * .12)}px, 0px)`;
    $('#bsClouds').style.transform = `translate(${f0(-cx * .06)}px, 0px)`;
    // balloons that have crossed park in a row past the line, in the order they finished
    const fins = r.ps.filter(p => p.fin).sort((a, b) => a.ft - b.ft);
    const tags = r.ps.map(p => (p.me ? 'You' : p.name.split(' ')[0].slice(0, 7)) + (p.fin ? ` · ${gmOrd(ord.indexOf(p) + 1)}` : '')),
      tws = tags.map(t => Math.max(64, Math.round(t.length * 6.6 + 16)));
    const lay = spread(r.ps.map(p => p.fin ? {...p, x: r.G.FX + 56 + fins.indexOf(p) * 62} : p), tws);
    r.ps.forEach((p, i) => {
      const b = ST.querySelector(`.bs-b[data-b="${i}"]`); if (!b) return;
      b.style.transform = `translate(${lay[i].x.toFixed(1)}px, ${(bandY(p.h) - 8).toFixed(1)}px)`;
      b.querySelector('.bs-tagw').style.transform = lay[i].low ? 'translate(0px, 19px)' : '';
      b.classList.toggle('fin', p.fin);
      const tag = tags[i], tw = tws[i];
      b.querySelector('.bs-tag').textContent = tag;
      const rc = b.querySelector('.bs-tagw rect'); rc.setAttribute('width', tw); rc.setAttribute('x', -tw / 2);
    });
    const pg = $('#bsPups');
    if (pg) pg.innerHTML = (r.G.pups || []).filter(u => u.by == null).map(u => `<g transform="translate(${f0(u.x)} ${f0(bandY(u.h) - 8)})"><g class="bs-pu"><circle r="26" fill="${PU[u.k].c}" opacity=".22"/><circle r="18" fill="#fff" stroke="${PU[u.k].c}" stroke-width="3"/>${PU[u.k].art}</g></g>`).join('');
    const mine = $('#bsMine'); mine.setAttribute('y', GY - m.h * BH); mine.style.opacity = m.fin ? 0 : '';
    const mh = $('#bsMyH'); mh.setAttribute('cy', bandY(m.h)); mh.style.opacity = m.fin ? 0 : '';
    $('#bsTrack').innerHTML = r.ps.map((p, i) => `<i class="${p.me ? 'me' : ''}" style="left:${Math.min(100, Math.max(0, (p.x - X0) / (r.G.FX - X0) * 100)).toFixed(1)}%;background:${RC_COLS[i]}" title="${p.me ? 'You' : esc(p.name)}">${p.me ? 'You' : ''}</i>`).join('');
    place();
    const mt = $('#rcMeter');
    if (mt) mt.innerHTML = m.fin ? `<span>Across the line in round ${Math.ceil(m.ft)}</span>` : `<span class="bs-fuel" title="Burner fuel: right answers add 1, climbing burns 2 (a big burn 3)">Fuel <span class="rc-bars">${Array.from({length: FMAX}, (_, k) => `<i class="${k < m.fuel ? 'on' : ''}"></i>`).join('')}</span></span>${['kite', 'spark', 'brolly'].filter(k => m[k]).map(k => `<span class="bl-held" title="${PU[k].n[0].toUpperCase() + PU[k].n.slice(1)}: ${PU[k].tip}">${puIcon(k)}</span>`).join('')}<span>Height ${m.h} · ${wind(m.x, m.h).n} wind</span><span class="rc-bars">${[0, 1, 2].map(k => `<i class="${k < Math.min(3, m.streak) ? 'on' : ''}"></i>`).join('')}</span><span>${m.streak >= 3 ? 'Big burn ready' : `${3 - m.streak} more in a row to move 2 heights`}</span><span>· ${km(left(m))} to go</span>`;
  }
  function place(){ const e = $('#rcPlace'); if (e) e.textContent = `${gmOrd(placeOf(me()))} place`; }
  function finish(){
    const r = R0; if (r.done) return; r.done = true;
    const ord = order(), pl = placeOf(me()), secs = Math.round((Date.now() - r.t0) / 1000), m = me();
    gmRec('balloon-race', x => { x.best = x.best ? Math.min(x.best, pl) : pl; if (pl === 1) x.wins = (x.wins || 0) + 1; if (m.fin){ const k = Math.ceil(m.ft); x.fast = x.fast ? Math.min(x.fast, k) : k; } });
    $('.rc-main').innerHTML = `<div class="rc-res"><div class="rc-medal p${pl}">${gmOrd(pl)}</div><h2>${pl === 1 ? 'First across the finish line. You won!' : `You came ${gmOrd(pl)}.`}</h2>
      <p>${m.fin ? `You crossed the line in round ${Math.ceil(m.ft)}.` : `You were ${km(left(m))} from the finish.`} ${r.right} right out of ${r.log.length} · ${gmClock(secs)}</p>
      <ol class="rc-podium">${ord.map((p, k) => `<li class="${p.me ? 'me' : ''}"><span class="rc-pl">${gmOrd(k + 1)}</span>${p.me ? myAvatar('gm-av') : `<button data-bot="${p.w}" class="gm-avb">${gmAv(p)}</button>`}<b>${p.me ? 'You' : esc(p.name)}</b><small>${p.fin ? `Round ${Math.ceil(p.ft)}` : `${km(left(p))} to go`}</small></li>`).join('')}</ol>
      ${gmMissedHtml(r.log, 'rc-paper')}
      <div class="rc-btns"><button class="rc-back" data-gx="done">Back to games</button><button class="rc-back" data-gx="copy">Copy results</button><button class="rc-go" data-gx="again">Fly again</button></div></div>`;
  }
  document.addEventListener('click', e => {
    if (!GMR || GMR.id !== 'balloon-race' || !e.target.closest('#gmStage')) return;
    const a = e.target.closest('[data-gans]'); if (a){ answer(+a.dataset.gans); return; }
    const o = e.target.closest('[data-blh]'); if (o){ choose(+o.dataset.blh); return; }
    const n = e.target.closest('[data-gnext]'); if (n){ const r = R0; if (r.stage === 'wrong'){ r.stage = 'drift'; n.remove(); resolve(''); } else if (r.stage === 'watch') skip(); }
  });
  const hover = e => {
    if (!GMR || GMR.id !== 'balloon-race' || !R0 || R0.stage !== 'pick') return;
    const o = e.target.closest && e.target.closest('[data-blh]'); preview(o ? +o.dataset.blh : null);
  };
  document.addEventListener('mouseover', hover); document.addEventListener('focusin', hover);
  return {start};
})();
GM_PLAYS['balloon-race'] = () => GM_BALLOON;
GM_LEN['balloon-race'] = [['Short', 10], ['Normal', 14], ['Long', 18]];
GM_HOW['balloon-race'] = 'Watch the race from the side. The sky has five heights, and each one blows you forward at its own speed: more chevrons and faster streams mean a stronger wind, and the speeds change every stretch. Answer right to add burner fuel and climb, hold or drop a height. Climbing burns fuel (2 for a height, 3 for a big burn of two after three right in a row), so you can’t always sit in the fastest wind. A wrong answer cools the air and you sink a height. Everyone picks at the same time, then all the balloons drift. Gusts make each height blow a bit harder or softer than its forecast, and balloons close together at one height share its wind and go slower. Hills block the low heights, storm clouds up high knock you down 2 heights, and warm air over the wheat fields lifts low balloons and adds fuel. Power-ups float at some heights along the way, and the first balloon to drift through one at its height grabs it: a fuel can adds 2 fuel, a tailwind kite makes your next drift go 50% farther, a spark makes your next climb free, and a storm brolly carries you through the next storm cloud. First balloon across the finish line wins. No timer.';
