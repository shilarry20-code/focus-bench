/* ---------- Balloon race: ride the winds ----------
   The race seen from the side. The sky is split into five heights, and every height blows forward at its own speed;
   the speeds change every stretch of the course, and the moving streaks and chevrons show how hard each one blows. A
   right answer lets you climb, hold or drop one height (three in a row: two heights); a wrong one cools the air and you
   sink one. After each question every balloon drifts forward with the wind at its height. Hills block the low heights
   (fly into one and you stop at its foot), storm clouds in the high heights knock you down and stop you, and warm air
   over the fields lifts low balloons. The course ahead is in view. First balloon across the finish line wins. No timer. */
const GM_BALLOON = (() => {
  const W = 1200, H = 540, TOP = 5, BH = 76, Y0 = 66, GY = Y0 + TOP * BH;   // view, heights, band height, ground line
  const D = 220, S = 440, X0 = 160, HM = 26;                 // px per round at speed 1, stretch length, start, hill margin
  const LV = [{n: 'Light', s: .6, c: 1}, {n: 'Steady', s: .9, c: 2}, {n: 'Brisk', s: 1.2, c: 3}, {n: 'Strong', s: 1.5, c: 4}];
  const M_PX = 400 / D;                                      // metres per px
  let R0, ST, $;
  const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
  const bandY = h => GY - (h - .5) * BH;
  const km = px => { const m = Math.max(0, px) * M_PX; return m >= 1000 ? `${(m / 1000).toFixed(1)} km` : `${Math.round(m / 10) * 10} m`; };
  const f0 = n => n.toFixed(0);

  /* ---- the course ---- */
  function course(N){
    const FX = Math.round(X0 + D * N * 1.15), ns = Math.ceil((FX + W) / S);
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
    return {N, FX, lv, hills, warm, storms};
  }
  const stretch = x => Math.max(0, Math.min(R0.G.lv.length - 1, Math.floor(x / S)));
  const wind = (x, h) => LV[R0.G.lv[stretch(x)][h - 1]];
  // the lowest height you can fly at over x: one above any hill under you
  const floorAt = x => R0.G.hills.reduce((m, hl) => x >= hl.x0 - HM && x <= hl.x1 + HM ? Math.max(m, hl.h) : m, 0);
  // one round of drifting at height h: where you end up, what happened, and your height afterwards
  function sim(p, h){
    const G = R0.G, x = p.x;
    if (p.stall) return {x, h, h2: h, ev: 'stall'};
    const d = D * wind(x, h).s; let to = x + d, ev = null, h2 = h, hit = null;
    G.hills.forEach(hl => { const at = hl.x0 - HM; if (h <= hl.h && at > x - .5 && at <= to && (!hit || at < hit.at)) hit = {at, ev: 'hill'}; });
    G.storms.forEach(s => { if (s.b.includes(h) && s.x1 > x && s.x0 - HM <= to){ const at = Math.max(x, s.x0 - HM); if (!hit || at < hit.at) hit = {at, ev: 'storm'}; } });
    if (hit){ to = hit.at; ev = hit.ev; if (ev === 'storm') h2 = Math.max(floorAt(to) + 1, h - 2); }
    else if (h <= 2 && G.warm.some(w => to >= w.x0 && to <= w.x1)){ h2 = h + 1; ev = 'warm'; }
    const fin = to >= G.FX && x < G.FX;
    return {x: to, h, h2, ev, fin, t: fin ? (G.FX - x) / d : 0};
  }

  /* ---- drawing ---- */
  const chev = (x, y, c, col = '#fff') => Array.from({length: c}, (_, k) => `<path d="M${f0(x + k * 9)} ${f0(y - 7)} l6 7 l-6 7" stroke="${col}" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
  function winds(G){
    const out = [];
    G.lv.forEach((row, si) => {
      const x0 = si * S;
      if (si) out.push(`<path d="M${x0} ${Y0} V${GY}" stroke="#fff" stroke-width="2" stroke-dasharray="4 10" opacity=".35"/>`);
      row.forEach((l, b) => {
        const v = LV[l], y = bandY(b + 1), len = 16 + v.s * 22, dur = (2.4 / v.s).toFixed(2);
        out.push(`<g opacity=".8"><rect x="${x0 + 44}" y="${f0(y - 12)}" width="${10 + v.c * 9}" height="24" rx="12" fill="#1f5aa8" opacity=".35"/>${chev(x0 + 50, y, v.c)}</g>`);
        for (let k = 0; k < 2 + v.c; k++){
          const sx = x0 + 100 + rnd(0, S - 150), sy = y + rnd(-26, 26);
          out.push(`<path class="bs-ws" style="--d:${dur}s;animation-delay:${(-rnd(0, 2.4 / v.s)).toFixed(2)}s" d="M${f0(sx)} ${f0(sy)} h${f0(len)}" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`);
        }
      });
    });
    return out.join('');
  }
  function ground(G){
    const end = G.lv.length * S, out = [`<rect x="-400" y="${GY}" width="${end + 800}" height="${H - GY}" fill="#86c25f"/><rect x="-400" y="${GY}" width="${end + 800}" height="7" fill="#6aa646"/>`];
    // fields, trees and houses along the way
    for (let x = -200; x < end; x += rnd(80, 150)){
      const r = Math.random();
      if (r < .35) out.push(`<rect x="${f0(x)}" y="${GY + 22}" width="${f0(rnd(70, 120))}" height="${f0(rnd(18, 30))}" rx="4" fill="${pick(['#a8cf6e', '#c7dd8e', '#9fd07a'])}" stroke="#7fae5c" stroke-width="2"/>`);
      else if (r < .7) out.push(`<g transform="translate(${f0(x)} ${GY + 10})"><rect x="-3" y="-4" width="6" height="16" fill="#7a4a24"/><circle cy="-14" r="15" fill="#3f8a3a" stroke="#2a6128" stroke-width="2.5"/><circle cx="-5" cy="-19" r="5" fill="#5aa84a"/></g>`);
      else if (r < .82) out.push(`<g transform="translate(${f0(x)} ${GY + 4})"><rect x="-14" y="-16" width="28" height="20" fill="#f4e6c8" stroke="#3a2414" stroke-width="2"/><path d="M-18 -16 L0 -30 L18 -16Z" fill="${pick(['#c0392b', '#2f6fd6', '#d97706'])}" stroke="#3a2414" stroke-width="2" stroke-linejoin="round"/><rect x="-4" y="-8" width="8" height="12" fill="#8a5a3a"/></g>`);
    }
    out.push(`<path d="M-400 ${GY + 62} H${end + 400}" stroke="#ecd9a8" stroke-width="12"/><path d="M-400 ${GY + 62} H${end + 400}" stroke="#a88a5a" stroke-width="2" stroke-dasharray="18 14" opacity=".6"/>`);
    // warm air: golden wheat with heat rising into the two lowest heights
    G.warm.forEach(w => {
      const wd = w.x1 - w.x0;
      out.push(`<rect x="${f0(w.x0)}" y="${GY - 2 * BH}" width="${f0(wd)}" height="${2 * BH}" fill="url(#bsHeat)"/>
        <rect x="${f0(w.x0)}" y="${GY}" width="${f0(wd)}" height="34" rx="4" fill="#f2c94c" stroke="#c99a1f" stroke-width="2.5"/>${Array.from({length: Math.floor(wd / 14)}, (_, k) => `<path d="M${f0(w.x0 + 7 + k * 14)} ${GY + 30} v-22" stroke="#c99a1f" stroke-width="2"/>`).join('')}
        ${Array.from({length: Math.floor(wd / 55)}, (_, k) => { const x = w.x0 + 28 + k * 55; return [0, 1].map(j => `<path class="bs-up" style="animation-delay:${((k + j) * .5) % 1.6}s" d="M${f0(x - 10)} ${f0(GY - 30 - j * 70)} l10 -11 l10 11" stroke="#e07a1f" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`).join(''); }).join('')}`);
    });
    // hills: steep sides, so a balloon too low stops at the foot
    G.hills.forEach(hl => {
      const w = hl.x1 - hl.x0, xm = (hl.x0 + hl.x1) / 2, top = GY - hl.h * BH + 12;
      const d = `M${f0(hl.x0)} ${GY} L${f0(hl.x0 + w * .14)} ${f0(top + 20)} Q${f0(xm)} ${f0(top - 22)} ${f0(hl.x1 - w * .14)} ${f0(top + 20)} L${f0(hl.x1)} ${GY}Z`;
      out.push(`<path d="${d}" fill="${hl.h > 1 ? '#6f9a52' : '#7fb35a'}" stroke="#3f6a2a" stroke-width="4" stroke-linejoin="round"/>
        <path d="M${f0(hl.x0 + w * .2)} ${f0(top + 34)} Q${f0(xm)} ${f0(top + 4)} ${f0(hl.x1 - w * .2)} ${f0(top + 34)}" stroke="#a6d47c" stroke-width="5" fill="none" opacity=".6" stroke-linecap="round"/>
        <g transform="translate(${f0(xm + (hl.t - .5) * w * .3)} ${f0(top + 4)})"><path d="M0 0 V-26" stroke="#3a2414" stroke-width="3"/><path d="M0 -26 L16 -20 L0 -14Z" fill="#e5383b" stroke="#3a2414" stroke-width="1.5"/></g>`);
    });
    // start and finish
    out.push(`<g transform="translate(${X0 - 70} ${GY})"><rect x="-40" y="0" width="150" height="14" rx="3" fill="#d9c79a" stroke="#8a6a3a" stroke-width="2"/><path d="M0 0 V-90" stroke="#3a2414" stroke-width="4"/><path d="M0 -90 h46 v24 h-46Z" fill="#fff" stroke="#3a2414" stroke-width="2.5"/><text x="23" y="-73" text-anchor="middle" class="bs-sign">START</text></g>`);
    const fx = G.FX, sq = Array.from({length: Math.ceil((GY - Y0 + 20) / 16)}, (_, k) => `<rect x="${k % 2 ? 0 : 8}" y="${Y0 - 20 + k * 16}" width="8" height="16" fill="#1b1d24"/>`).join('');
    out.push(`<g transform="translate(${fx - 8} 0)"><rect y="${Y0 - 20}" width="16" height="${GY - Y0 + 20}" fill="#fff" stroke="#1b1d24" stroke-width="2"/>${sq}</g>
      <g transform="translate(${fx} ${Y0 - 20})"><path d="M8 0 h76 v34 h-76Z" fill="#e5383b" stroke="#7a1d1f" stroke-width="2.5"/><text x="46" y="23" text-anchor="middle" class="bs-sign light">FINISH</text></g>
      <rect x="${fx - 60}" y="${GY + 2}" width="120" height="14" fill="url(#bsCheck)" stroke="#1b1d24" stroke-width="2"/>`);
    return out.join('');
  }
  // storm clouds fill their heights; rain and lightning below
  function storms(G){
    return G.storms.map(s => {
      const top = GY - Math.max(...s.b) * BH + 6, bot = GY - (Math.min(...s.b) - 1) * BH - 6, w = s.x1 - s.x0, n = Math.max(3, Math.round(w / 34));
      const blobs = [];
      const rows = Math.max(2, Math.round((bot - top) / 34));
      for (let j = 0; j < rows; j++) for (let k = 0; k < n - (j % 2); k++){ const x = s.x0 + 16 + (k + (j % 2) * .5) * (w - 32) / (n - 1), yy = top + 20 + j * (bot - top - 40) / (rows - 1); blobs.push([x + rnd(-9, 9), yy + rnd(-7, 7), rnd(19, 33)]); }
      return `<g class="bs-storm">${Array.from({length: Math.round(w / 18)}, (_, k) => `<path class="bs-rain" style="animation-delay:${(-k * .13).toFixed(2)}s" d="M${f0(s.x0 + 10 + k * 18)} ${f0(bot)} l-6 22" stroke="#8aa0c8" stroke-width="2.5" stroke-linecap="round"/>`).join('')}
        ${blobs.map(([x, y, r]) => `<circle cx="${f0(x)}" cy="${f0(y + 6)}" r="${f0(r)}" fill="#3a3f4f"/>`).join('')}${blobs.map(([x, y, r]) => `<circle cx="${f0(x)}" cy="${f0(y)}" r="${f0(r)}" fill="#6b7287"/>`).join('')}${blobs.filter(b => b[1] < top + 30).map(([x, y, r]) => `<circle cx="${f0(x - r * .3)}" cy="${f0(y - r * .35)}" r="${f0(r * .45)}" fill="#8a91a6"/>`).join('')}
        <path class="bs-bolt" d="M${f0(s.x0 + w * .45)} ${f0(bot - 20)} l-14 30 h12 l-8 28 l26 -38 h-12 l8 -20Z" fill="#ffd34d" stroke="#a36a00" stroke-width="2" stroke-linejoin="round"/></g>`;
    }).join('');
  }
  function far(){
    let d = `M-200 ${GY}`; for (let x = -200; x <= 2600; x += 160) d += ` Q${x + 80} ${f0(GY - rnd(50, 130))} ${x + 160} ${GY}`;
    let d2 = `M-200 ${GY}`; for (let x = -200; x <= 2600; x += 110) d2 += ` Q${x + 55} ${f0(GY - rnd(25, 70))} ${x + 110} ${GY}`;
    return `<path d="${d} V${GY + 10} H-200Z" fill="#b9d8ee"/><path d="${d2} V${GY + 10} H-200Z" fill="#a3cbb0"/>`;
  }
  const balloon = (p, i) => `<g class="bs-env">${RC_SPR.balloon(RC_COLS[i])}</g>`;

  /* ---- a game ---- */
  function start(r, st){
    R0 = r; ST = st; $ = s => st.querySelector(s);
    r.N = r.len || 14; r.k = 0; r.right = 0; r.G = course(r.N);
    const G = r.G, bots = gmBots(3);
    r.ps = [bots[0], {me: true, name: 'You'}, bots[1], bots[2]].map((p, i) => ({...p, i, x: X0, h: [3, 2, 1, 4][i], streak: 0, fin: false, right: 0}));
    st.innerHTML = `<div class="bs-top"><div class="bs-mapw">
        <svg class="bs-map" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-label="The race from the side: five heights of wind, the balloons, hills, storms, warm air and the finish line">
          <defs><linearGradient id="bsSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5aa9ea"/><stop offset=".75" stop-color="#bfe3ff"/><stop offset="1" stop-color="#fff1d6"/></linearGradient>
          <linearGradient id="bsHeat" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffb347" stop-opacity=".55"/><stop offset="1" stop-color="#ffd37a" stop-opacity="0"/></linearGradient>
          <pattern id="bsCheck" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="14" fill="#fff"/><rect width="7" height="7" fill="#1b1d24"/><rect x="7" y="7" width="7" height="7" fill="#1b1d24"/></pattern>
          <linearGradient id="bsEdgeG" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="60" y2="0"><stop offset=".62" stop-color="#000"/><stop offset="1" stop-color="#fff"/></linearGradient>
          <mask id="bsEdge" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="url(#bsEdgeG)"/></mask></defs>
          <rect width="${W}" height="${H}" fill="url(#bsSky)"/>
          <g id="bsFar" class="bs-cam">${far()}</g>
          <g id="bsBands">${[1, 2, 3, 4].map(k => `<path d="M0 ${GY - k * BH} H${W}" stroke="#fff" stroke-width="2" stroke-dasharray="3 9" opacity=".55"/>`).join('')}<rect id="bsMine" x="0" width="${W}" height="${BH}" fill="#fff" opacity=".16"/></g>
          <g mask="url(#bsEdge)"><g id="bsWinds" class="bs-cam">${winds(G)}</g></g>
          <g id="bsWorld" class="bs-cam">
            <g>${ground(G)}</g>
            <g>${storms(G)}</g>
            <g id="bsPrev"></g>
            <g id="bsBalloons">${r.ps.map((p, i) => [p, i]).sort((a, b) => !!a[0].me - !!b[0].me).map(([p, i]) => `<g class="bs-b${p.me ? ' me' : ''}" data-b="${i}"><g transform="scale(.5)">${balloon(p, i)}</g><g class="bs-tagw"><rect x="-32" y="34" width="64" height="18" rx="9" fill="${p.me ? RC_COLS[i] : 'rgba(10,20,40,.72)'}" stroke="${RC_COLS[i]}" stroke-width="2"/><text class="bs-tag${p.me ? ' me' : ''}" y="47" text-anchor="middle"></text></g></g>`).join('')}</g>
          </g>
          <g class="bs-hts">${[1, 2, 3, 4, 5].map(h => `<g transform="translate(22 ${bandY(h)})"><circle r="13" fill="#1f5aa8" stroke="#fff" stroke-width="2.5"/><text y="5" text-anchor="middle" class="bs-hn">${h}</text></g>`).join('')}</g>
        </svg>
        <div class="rc-hud"><button class="rc-back" data-gx="leave">← Pack up the balloon</button><span class="g-bar-sp"></span><div class="rc-score"><b id="blRound"></b><small>round</small></div><div class="rc-score"><b id="rcRight">0/0</b><small>right</small></div><div class="rc-place" id="rcPlace">1st</div></div>
      </div>
      <div class="bs-prog"><span class="bs-pl">Start</span><div class="bs-track" id="bsTrack"></div><span class="bs-pl">Finish</span></div></div>
      <div class="rc-main"><div class="rc-board"><div class="rc-bh"><span id="rcTag"></span><span id="blHint"></span></div><p id="rcQ"></p></div>
        <div class="rc-ans" id="rcAns"></div>
        <div class="rc-foot"><div class="rc-meter" id="rcMeter"></div><div class="rc-feed" id="rcFeed">Every height blows at its own speed, and more chevrons mean a stronger wind. Answer right to move into the fastest wind, fly over the hills and keep clear of the storms.</div></div></div>`;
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
    if (ok){ r.right++; m.right++; m.streak++; r.stage = 'pick'; gmLater(() => options(gmFeedHtml(r.q, i)), 700); }
    else {
      m.streak = 0; r.stage = 'wrong';
      const s = sink(m);
      feed(gmFeedHtml(r.q, i) + ' ' + (s === 'sink' ? `<b class="rc-bad">The air in your balloon cools and you sink to height ${m.h}.</b>` : s === 'scrape' ? '<b class="rc-bad">You sink onto the hilltop and scrape to a stop for this round.</b>' : '<b class="rc-bad">You skim along at height 1.</b>'));
      $('#rcAns').insertAdjacentHTML('beforeend', '<button class="rc-next" data-gnext>Drift on →</button>'); draw();
    }
    $('#rcRight').textContent = `${r.right}/${r.log.length}`;
  }
  // after a right answer: the heights you can reach, never into a hill
  function reach(p){ const k = p.streak >= 3 ? 2 : 1, lo = Math.max(1, floorAt(p.x) + 1, p.h - k), out = []; for (let h = Math.min(TOP, p.h + k); h >= lo; h--) out.push(h); return out; }
  function options(fb){
    const r = R0, m = me(), k = m.streak >= 3 ? 2 : 1;
    $('#blHint').textContent = 'Pick your height';
    $('#rcAns').innerHTML = `<div class="bl-opts">${reach(m).map(h => {
      const w = wind(m.x, h), s = sim(m, h), verb = h > m.h ? (h - m.h > 1 ? 'Big burn to' : 'Climb to') : h < m.h ? (m.h - h > 1 ? 'Vent down to' : 'Drop to') : 'Stay at';
      const what = s.fin ? '<em class="bs-ok">Crosses the finish line!</em>' : s.ev === 'hill' ? '<em class="bs-warn">You would fly into the hill and stop</em>' : s.ev === 'storm' ? '<em class="bs-warn">Storm: you would drop 2 heights and stop</em>' : s.ev === 'warm' ? '<em class="bs-ok">Warm air lifts you a height</em>' : '';
      return `<button class="bl-opt${s.ev === 'hill' || s.ev === 'storm' ? ' risk' : ''}" data-blh="${h}"><span class="bl-ic">${blIcon(h > m.h ? 'up' : h < m.h ? 'down' : 'hold')}</span><span><b>${verb} height ${h}</b><small>${w.n} wind · ${km(s.x - m.x)} forward</small>${what ? `<small>${what}</small>` : ''}</span><svg class="bs-chv" viewBox="0 0 44 18" aria-hidden="true">${chev(4, 9, w.c, '#1f5aa8')}</svg></button>`;
    }).join('')}</div>`;
    feed(fb + (k > 1 ? ' <b class="rc-good">Three in a row: you can move two heights at once.</b>' : ' Pick a height.'));
  }
  function blIcon(k){
    const d = {up: 'M12 19V5M6 11l6-6 6 6', down: 'M12 5v14M6 13l6 6 6-6', hold: 'M5 12h14'}[k];
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  }
  // a dashed line from your balloon to where a height would carry you
  function preview(h){
    const g = $('#bsPrev'); if (!g) return; const m = me();
    if (h == null || m.fin){ g.innerHTML = ''; return; }
    const s = sim(m, h), y0 = bandY(m.h) - 8, y1 = bandY(h) - 8, bad = s.ev === 'hill' || s.ev === 'storm', c = bad ? '#e5383b' : RC_COLS[1];
    const mid = m.x + Math.min(60, (s.x - m.x) / 2);
    g.innerHTML = `<path d="M${f0(m.x)} ${f0(y0)} C${f0(mid)} ${f0(y0)} ${f0(mid)} ${f0(y1)} ${f0(Math.max(mid, s.x))} ${f0(y1)}" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" opacity=".75"/><path d="M${f0(m.x)} ${f0(y0)} C${f0(mid)} ${f0(y0)} ${f0(mid)} ${f0(y1)} ${f0(Math.max(mid, s.x))} ${f0(y1)}" stroke="${c}" stroke-width="4" stroke-dasharray="10 8" fill="none" stroke-linecap="round"/>
      ${bad ? `<path d="M${f0(s.x - 9)} ${f0(y1 - 9)} l18 18 M${f0(s.x + 9)} ${f0(y1 - 9)} l-18 18" stroke="${c}" stroke-width="5" stroke-linecap="round"/>` : `<circle cx="${f0(s.x)}" cy="${f0(y1)}" r="10" fill="none" stroke="${c}" stroke-width="4"/>`}`;
  }
  function choose(h){
    const r = R0, m = me(); if (r.stage !== 'pick' || r.done) return; r.stage = 'drift';
    const was = m.h; m.h = h;
    preview(null);
    $('#rcAns').innerHTML = '';
    resolve(h === was ? `You hold at height ${h}.` : `You ${h > was ? 'fire the burner and climb' : 'open the vent and drop'} to height ${h}.`);
  }
  // the others answer too: a right answer lets them pick the height that carries them furthest
  function botMove(p){
    if (p.fin) return;
    if (Math.random() >= p.acc){ p.streak = 0; sink(p); return; }
    p.right++; p.streak++;
    const opts = reach(p);
    let best = p.h, bv = -1e9;
    opts.forEach(h => { const s = sim(p, h); const v = s.x + (s.ev === 'warm' ? 40 : 0) - (s.ev === 'storm' ? 60 : 0) + rnd(-25, 25); if (v > bv){ bv = v; best = h; } });
    if (Math.random() < .14) best = pick(opts);
    p.h = best;
  }
  function moveAll(){
    const r = R0, res = new Map();
    r.ps.forEach(p => {
      if (p.fin) return;
      const s = sim(p, p.h); res.set(p, s);
      if (s.fin){ p.fin = true; p.ft = r.k - 1 + s.t; }
      p.x = p.fin ? Math.min(s.x, r.G.FX + 90 + p.i * 14) : s.x; p.stall = false;
    });
    return res;
  }
  function settle(res){ res.forEach((s, p) => { p.h = s.h2; }); }
  function resolve(note){
    const r = R0, m = me(), was = placeOf(m);
    r.ps.forEach(p => { if (!p.me) botMove(p); });
    const res = moveAll();
    draw();
    gmLater(() => {
      if (r.done) return;
      settle(res);
      const ev = [];
      res.forEach((s, p) => {
        const who = esc(p.name);
        if (s.fin) ev.push(p.me ? '<b class="rc-good">You cross the finish line!</b>' : `${who} crosses the finish line.`);
        else if (s.ev === 'hill') ev.push(p.me ? '<b class="rc-bad">You fly into the hill and stop at its foot. Climb higher to get over it.</b>' : `${who} ran into a hill.`);
        else if (s.ev === 'storm') ev.push(p.me ? `<b class="rc-bad">The storm knocks you down to height ${p.h}.</b>` : `${who} got caught in a storm.`);
        else if (s.ev === 'warm' && p.me) ev.push(`<b class="rc-good">Warm air lifts you to height ${p.h}!</b>`);
        else if (s.ev === 'stall' && p.me) ev.push('You sit on the hilltop this round.');
      });
      draw();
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
    while (r.ps.some(p => !p.fin) && r.k < r.N * 3){ r.k++; r.ps.forEach(p => { if (!p.me) botMove(p); }); settle(moveAll()); }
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
    const mine = $('#bsMine'); mine.setAttribute('y', GY - m.h * BH); mine.style.opacity = m.fin ? 0 : '';
    $('#bsTrack').innerHTML = r.ps.map((p, i) => `<i class="${p.me ? 'me' : ''}" style="left:${Math.min(100, Math.max(0, (p.x - X0) / (r.G.FX - X0) * 100)).toFixed(1)}%;background:${RC_COLS[i]}" title="${p.me ? 'You' : esc(p.name)}">${p.me ? 'You' : ''}</i>`).join('');
    place();
    const mt = $('#rcMeter');
    if (mt) mt.innerHTML = m.fin ? `<span>Across the line in round ${Math.ceil(m.ft)}</span>` : `<span>Height ${m.h} · ${wind(m.x, m.h).n} wind</span><span class="rc-bars">${[0, 1, 2].map(k => `<i class="${k < Math.min(3, m.streak) ? 'on' : ''}"></i>`).join('')}</span><span>${m.streak >= 3 ? 'Big burn ready' : `${3 - m.streak} more in a row to move 2 heights`}</span><span>· ${km(left(m))} to go</span>`;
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
GM_HOW['balloon-race'] = 'Watch the race from the side. The sky has five heights, and each one blows you forward at its own speed: more chevrons and faster streaks mean a stronger wind, and the speeds change every stretch. Answer right to climb, hold or drop a height; three right in a row lets you move two. A wrong answer cools the air and you sink a height. After every question all the balloons drift forward. Hills block the low heights, so fly into one and you stop at its foot. Storm clouds up high knock you down 2 heights and stop you. Warm air over the golden fields lifts low balloons. The first balloon across the finish line wins. No timer.';
