/* ---------- Balloon race: steer by height ----------
   The countryside seen from above. Every height has its own wind, shown in the panel beside the map. A right answer
   lets you climb, hold or drop into the wind you want (three in a row: two heights at once); a wrong one cools the air
   and you sink a height. After each question every balloon drifts with the wind at its height. Warm fields lift low
   balloons, the storm cloud knocks high ones down, and the winds change every few rounds (the panel shows the change a
   round early). Drop from the lowest height to land. When the rounds run out, anyone still up comes down where they
   are. The landing closest to the target wins. No timer. */
const GM_BALLOON = (() => {
  const W = 1200, H = 600, TOP = 5, GAP = 4;                 // map size, heights, rounds between wind changes
  const M_PX = 10;                                          // metres per map unit
  const STR = [['Light', .75], ['Steady', 1], ['Strong', 1.3]];
  let R0, ST, $;
  const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const clampX = x => Math.max(44, Math.min(W - 44, x)), clampY = y => Math.max(58, Math.min(H - 60, y));
  const km = u => { const m = u * M_PX; return m >= 1000 ? `${(m / 1000).toFixed(1)} km` : `${Math.max(0, Math.round(m / 10) * 10)} m`; };
  const deg = a => a * 180 / Math.PI;

  /* ---- the world: start, target, warm fields, the storm and the winds ---- */
  function world(N){
    const s = {x: 130, y: rnd(240, 360)};
    let t; do { t = {x: rnd(960, 1090), y: rnd(110, 490)}; } while (dist(s, t) < 860);
    const th = Math.atan2(t.y - s.y, t.x - s.x), nx = -Math.sin(th), ny = Math.cos(th);
    const therm = [.3, .52, .74].map((f, k) => { const o = (k % 2 ? 1 : -1) * rnd(70, 150); return {x: clampX(s.x + (t.x - s.x) * f + nx * o), y: clampY(s.y + (t.y - s.y) * f + ny * o), r: 62}; });
    const storm = {x: rnd(480, 700), y: Math.random() < .5 ? rnd(80, 160) : rnd(440, 520), r: 84};
    const D = 1750 / N;                                     // how far a steady wind carries you in one round
    return {s, t, th, therm, storm, D, winds: winds(th)};
  }
  // five winds, one per height: at least one blows roughly toward the target, the rest across or back
  function winds(th){
    const offs = gmShuffle([-150, -95, -45, 0, 45, 95, 150]).slice(0, 5);
    if (!offs.some(o => Math.abs(o) <= 45)) offs[Math.floor(Math.random() * 5)] = pick([-30, 0, 30]);
    return offs.map((o, k) => { const st = k >= 3 ? pick(STR.slice(1)) : pick(STR); return {a: th + (o + rnd(-14, 14)) * Math.PI / 180, s: st[1], w: st[0]}; });
  }

  /* ---- drawing ---- */
  function ground(G){
    const f = [], P = ['#9fd07a', '#b5d98a', '#d9cf7a', '#8bc46a', '#c7dd8e', '#a8cf6e', '#e3d58f', '#bcd67e'];
    for (let i = 0; i < 11; i++) for (let j = 0; j < 6; j++){
      const x = i * 112 - 20 + rnd(-8, 8), y = j * 104 - 10 + rnd(-8, 8), w = rnd(96, 112), h = rnd(88, 102);
      f.push(`<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="${w.toFixed(0)}" height="${h.toFixed(0)}" rx="7" fill="${pick(P)}" stroke="#7fae5c" stroke-width="3"/>`);
      if (Math.random() < .4) f.push(`<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="${w.toFixed(0)}" height="${h.toFixed(0)}" rx="7" fill="url(#blFurrow)" opacity=".35"/>`);
    }
    // the river runs top to bottom, a road crosses it on a bridge
    const rx = rnd(520, 700); let rv = `M${rx} -20`; for (let y = 80; y <= 640; y += 100) rv += ` Q${(rx + rnd(-90, 90)).toFixed(0)} ${y - 50} ${(rx + rnd(-50, 50)).toFixed(0)} ${y}`;
    const ry = rnd(150, 450);
    const road = `M-20 ${ry.toFixed(0)} C300 ${(ry + rnd(-120, 120)).toFixed(0)} 700 ${(ry + rnd(-120, 120)).toFixed(0)} 1220 ${(ry + rnd(-80, 80)).toFixed(0)}`;
    const forest = () => { const cx = rnd(60, 1140), cy = rnd(50, 550); if (dist({x: cx, y: cy}, G.t) < 170 || dist({x: cx, y: cy}, G.s) < 120) return ''; return Array.from({length: 9}, () => { const x = cx + rnd(-46, 46), y = cy + rnd(-34, 34), r = rnd(13, 20); return `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${r.toFixed(0)}" fill="#3f8a3a" stroke="#2a6128" stroke-width="2.5"/><circle cx="${(x - r * .3).toFixed(0)}" cy="${(y - r * .3).toFixed(0)}" r="${(r * .4).toFixed(0)}" fill="#5aa84a"/>`; }).join(''); };
    const village = () => { const cx = rnd(150, 1050), cy = rnd(70, 530); if (dist({x: cx, y: cy}, G.t) < 170 || dist({x: cx, y: cy}, G.s) < 130) return ''; return Array.from({length: 6}, (_, k) => { const x = cx + (k % 3) * 34 + rnd(-5, 5), y = cy + Math.floor(k / 3) * 34 + rnd(-5, 5), c = pick(['#c0392b', '#2f6fd6', '#d97706', '#8a5a3a']); return `<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="24" height="20" rx="2" fill="${c}" stroke="#3a2414" stroke-width="2"/><path d="M${x.toFixed(0)} ${(y + 10).toFixed(0)} h24" stroke="#3a2414" stroke-width="2" opacity=".5"/>`; }).join(''); };
    const pond = () => { const x = rnd(100, 1100), y = rnd(60, 540); if (dist({x, y}, G.t) < 150) return ''; return `<ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="${rnd(28, 46).toFixed(0)}" ry="${rnd(18, 28).toFixed(0)}" fill="#5ab4ea" stroke="#3a86c0" stroke-width="3"/>`; };
    return `<rect width="${W}" height="${H}" fill="#8cc66a"/>${f.join('')}
      <path d="${road}" stroke="#a88a5a" stroke-width="18" fill="none"/><path d="${road}" stroke="#ecd9a8" stroke-width="12" fill="none"/>
      <path d="${rv}" stroke="#3a86c0" stroke-width="34" fill="none" stroke-linecap="round"/><path d="${rv}" stroke="#5ab4ea" stroke-width="26" fill="none" stroke-linecap="round"/><path d="${rv}" class="bl-river" stroke="#bfe6ff" stroke-width="3" fill="none" stroke-dasharray="14 22" opacity=".8"/>
      ${pond()}${pond()}${forest()}${forest()}${forest()}${forest()}${village()}${village()}`;
  }
  function target(t){
    return `<g transform="translate(${t.x.toFixed(0)} ${t.y.toFixed(0)})"><circle r="112" fill="#d8eeb0" stroke="#a9cf7c" stroke-width="4"/>
      <circle r="88" fill="#fff" stroke="#e5383b" stroke-width="6"/><circle r="62" fill="#e5383b"/><circle r="38" fill="#fff"/><circle r="16" fill="#e5383b"/>
      <path d="M-70 -70 L70 70 M70 -70 L-70 70" stroke="#fff" stroke-width="7" opacity=".55"/>
      ${[[-100, -60], [100, -60], [-100, 60], [100, 60]].map(([x, y]) => `<g transform="translate(${x} ${y})"><path d="M0 0 V-26" stroke="#3a2414" stroke-width="3"/><path class="bl-pen" d="M0 -26 L16 -20 L0 -14Z" fill="#ffd34d" stroke="#3a2414" stroke-width="1.5"/></g>`).join('')}
      <text y="136" text-anchor="middle" class="bl-lbl">TARGET</text></g>`;
  }
  function launch(s){
    return `<g transform="translate(${s.x.toFixed(0)} ${s.y.toFixed(0)})"><circle r="62" fill="#d8eeb0" stroke="#a9cf7c" stroke-width="4"/><circle r="44" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="8 8"/>
      <rect x="-82" y="40" width="30" height="16" rx="3" fill="#fff" stroke="#3a2414" stroke-width="2"/><rect x="-62" y="44" width="10" height="9" rx="2" fill="#8fd3ff"/><text y="108" text-anchor="middle" class="bl-lbl">START</text></g>`;
  }
  const thermal = t => `<g transform="translate(${t.x.toFixed(0)} ${t.y.toFixed(0)})" class="bl-th"><circle r="${t.r}" fill="url(#blHeat)" stroke="#ffb347" stroke-width="3" stroke-dasharray="10 9"/>
    ${[[-22, 10], [0, -8], [22, 10]].map(([x, y], k) => `<path class="bl-up" style="animation-delay:${k * .4}s" d="M${x - 9} ${y + 6} L${x} ${y - 4} L${x + 9} ${y + 6}" stroke="#e07a1f" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`).join('')}
    <text y="${t.r + 20}" text-anchor="middle" class="bl-lbl sm">WARM AIR</text></g>`;
  const storm = () => `<g class="bl-cloud">${[[-46, 6, 34], [-14, -14, 42], [26, -6, 38], [52, 14, 28], [0, 20, 36], [-40, 26, 26]].map(([x, y, r]) => `<circle cx="${x}" cy="${y + 8}" r="${r}" fill="#3a3f4f"/>`).join('')}
    ${[[-46, 6, 34], [-14, -14, 42], [26, -6, 38], [52, 14, 28], [0, 20, 36], [-40, 26, 26]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#6b7287"/>`).join('')}
    <path class="bl-bolt" d="M4 6 L-12 40 L2 38 L-8 68 L22 28 L8 30 L18 6Z" fill="#ffd34d" stroke="#a36a00" stroke-width="2" stroke-linejoin="round"/>
    <text y="-62" text-anchor="middle" class="bl-lbl sm dark">STORM · HEIGHT 4 AND UP</text></g>`;
  // a balloon from above: eight panels in its colour and white, a crown on top, its height in the corner
  function balloon(p, i){
    const c = RC_COLS[i];
    if (p.landed) return `<g><path d="M-30 4 Q-34 -10 -14 -10 L26 -6 Q34 0 26 6 L-14 10 Q-32 14 -30 4Z" fill="${c}" stroke="#2b2f3a" stroke-width="2.5"/><path d="M-20 -8 L-18 8 M-6 -9 L-4 9 M8 -8 L10 8" stroke="#fff" stroke-width="3" opacity=".7"/>
      <rect x="28" y="-7" width="13" height="13" rx="2" fill="#a8723f" stroke="#3a2414" stroke-width="2"/><path d="M-2 -10 V-40" stroke="#3a2414" stroke-width="2.5"/><path d="M-2 -40 L18 -34 L-2 -28Z" fill="${c}" stroke="#2b2f3a" stroke-width="1.5"/></g>`;
    const r = 24, seg = Array.from({length: 8}, (_, k) => { const a0 = k * Math.PI / 4, a1 = (k + 1) * Math.PI / 4; return `<path d="M0 0 L${(r * Math.cos(a0)).toFixed(1)} ${(r * Math.sin(a0)).toFixed(1)} A${r} ${r} 0 0 1 ${(r * Math.cos(a1)).toFixed(1)} ${(r * Math.sin(a1)).toFixed(1)}Z" fill="${k % 2 ? '#fff' : c}"/>`; }).join('');
    return `<g class="bl-env">${seg}<circle r="${r}" fill="none" stroke="#2b2f3a" stroke-width="3"/><ellipse cx="-8" cy="-9" rx="9" ry="6" fill="#fff" opacity=".35"/><circle r="5.5" fill="#f3f5fa" stroke="#2b2f3a" stroke-width="2"/></g>`;
  }
  const scale = h => .78 + h * .1;
  const arrow = (a, s, ghost) => `<svg class="bl-arw${ghost ? ' bl-gh' : ''}" viewBox="-20 -20 40 40" aria-hidden="true"><circle r="18" fill="${ghost ? 'none' : '#fff'}" stroke="${ghost ? '#8aa0b8' : '#2b2f3a'}" stroke-width="2.5"${ghost ? ' stroke-dasharray="4 3"' : ''}/><g transform="rotate(${deg(a).toFixed(0)})"><path d="M${(-10 * s).toFixed(1)} 0 H${(9 * s).toFixed(1)} M${(3 * s).toFixed(1)} -6 L${(10 * s).toFixed(1)} 0 L${(3 * s).toFixed(1)} 6" stroke="${ghost ? '#8aa0b8' : '#1f5aa8'}" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g></svg>`;

  /* ---- a game ---- */
  function start(r, st){
    R0 = r; ST = st; $ = s => st.querySelector(s);
    r.N = r.len || 14; r.k = 0; r.right = 0; r.G = world(r.N);
    const G = r.G, bots = gmBots(3);
    r.ps = [bots[0], {me: true, name: 'You'}, bots[1], bots[2]].map((p, i) => ({...p, i, x: G.s.x + [-44, 44, -44, 44][i], y: G.s.y + [-40, -40, 44, 44][i], h: 2, streak: 0, landed: false, trail: [], right: 0}));
    r.ps.forEach(p => p.trail.push([p.x, p.y]));
    st.innerHTML = `<div class="bl-top"><div class="bl-mapw">
        <svg class="bl-map" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" aria-label="Map of the countryside with the balloons, the warm fields, the storm and the target">
          <defs><pattern id="blFurrow" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M0 0 H10" stroke="#6b8a3a" stroke-width="3"/></pattern>
          <radialGradient id="blHeat"><stop offset="0" stop-color="#ffe08a" stop-opacity=".85"/><stop offset="1" stop-color="#ffb347" stop-opacity=".25"/></radialGradient></defs>
          <g>${ground(G)}</g>${launch(G.s)}${target(G.t)}<g>${G.therm.map(thermal).join('')}</g>
          <g id="blTrails"></g><g id="blShadows">${r.ps.map((p, i) => `<ellipse class="bl-sh" data-s="${i}" rx="20" ry="13" fill="#000"/>`).join('')}</g>
          <g id="blStorm" class="bl-storm">${storm()}</g>
          <g id="blPrev"></g>
          <g id="blBalloons">${r.ps.map((p, i) => [p, i]).sort((a, b) => a[0].me - b[0].me).map(([p, i]) => `<g class="bl-b${p.me ? ' me' : ''}" data-b="${i}"><g class="bl-bi"></g><g class="bl-tagw"><rect class="bl-tagbg" x="-36" y="30" width="72" height="20" rx="10" fill="${p.me ? RC_COLS[i] : 'rgba(10,20,40,.72)'}" stroke="${RC_COLS[i]}" stroke-width="2"/><text class="bl-tag${p.me ? ' me' : ''}" y="44" text-anchor="middle">${p.me ? 'You' : esc(p.name.split(' ')[0].slice(0, 8))}</text></g><g class="bl-hb"><circle cx="22" cy="-22" r="11" fill="#1b1d24" stroke="#fff" stroke-width="2"/><text class="bl-hn" x="22" y="-17" text-anchor="middle"></text></g></g>`).join('')}</g>
          <g class="bl-sky">${[[160, 120, 1], [700, 60, .8], [1000, 380, 1.1], [420, 470, .9]].map(([x, y, s], k) => `<g class="bl-puff" style="animation-delay:${-k * 9}s"><g transform="translate(${x} ${y}) scale(${s})"><ellipse rx="60" ry="22" fill="#fff" opacity=".5"/><ellipse cx="-24" cy="-12" rx="30" ry="20" fill="#fff" opacity=".5"/><ellipse cx="18" cy="-14" rx="34" ry="22" fill="#fff" opacity=".5"/></g></g>`).join('')}</g>
        </svg>
        <div class="rc-hud"><button class="rc-back" data-gx="leave">← Pack up the balloon</button><span class="g-bar-sp"></span><div class="rc-score"><b id="blRound"></b><small>round</small></div><div class="rc-score"><b id="rcRight">0/0</b><small>right</small></div><div class="rc-place" id="rcPlace">1st</div></div>
      </div>
      <div class="bl-winds"><div class="bl-wh"><b>Winds by height</b><small id="blShift"></small></div><div id="blRows"></div>
        <div class="bl-key"><span><i class="bl-dot warm"></i>Warm air lifts you a height (heights 1 and 2)</span><span><i class="bl-dot storm"></i>The storm drops you 2 heights (heights 4 and 5)</span></div></div></div>
      <div class="rc-main"><div class="rc-board"><div class="rc-bh"><span id="rcTag"></span><span id="blHint"></span></div><p id="rcQ"></p></div>
        <div class="rc-ans" id="rcAns"></div>
        <div class="rc-foot"><div class="rc-meter" id="rcMeter"></div><div class="rc-feed" id="rcFeed">Every height has its own wind. Answer right to climb, hold or drop into the one that carries you to the target. Land closest to win.</div></div></div>`;
    r.cur = null; place(true); round();
  }
  const me = () => R0.ps.find(p => p.me);
  const toT = p => dist(p, R0.G.t);
  const order = () => R0.ps.slice().sort((a, b) => toT(a) - toT(b) || (a.me ? -1 : 1));
  const placeOf = p => order().indexOf(p) + 1;
  function feed(h){ const f = $('#rcFeed'); if (f) f.innerHTML = h; }

  /* ---- rounds ---- */
  function round(){
    const r = R0; if (r.done) return;
    r.k++;
    if (r.k > r.N){ comeDown(); return; }
    if (r.nextW && r.k % GAP === 1){ r.G.winds = r.nextW; r.nextW = null; r.shifted = true; } else r.shifted = false;
    if (r.k % GAP === 0 && r.k < r.N) r.nextW = winds(r.G.th);
    $('#blRound').textContent = `${Math.min(r.k, r.N)}/${r.N}`;
    draw();
    if (me().landed){ watch(); return; }
    ask();
    if (r.shifted) feed('<b>The winds have changed.</b> Check the winds panel before you pick a height.');
    else if (r.nextW) feed('<b>The winds change after this round.</b> The dashed arrows show where each height will blow next.');
  }
  function ask(){
    const r = R0; r.q = gmNextQ(); r.locked = false; r.stage = 'q';
    $('#rcTag').textContent = r.q.tag; $('#blHint').textContent = 'Answer to steer';
    $('#rcQ').innerHTML = qInline(r.q.q);
    $('#rcAns').innerHTML = r.q.ch.map((c, i) => `<button class="rc-a" data-gans="${i}"><span class="rc-k">${'ABCD'[i]}</span><span>${qInline(c)}</span></button>`).join('');
  }
  function answer(i){
    const r = R0, m = me(); if (r.locked || r.done || r.stage !== 'q') return; r.locked = true;
    const ok = gmRecord(r.q, i);
    $$ans().forEach((b, k) => { b.disabled = true; if (k === r.q.ok) b.classList.add('right'); else if (k === i) b.classList.add('wrong'); });
    if (ok){ r.right++; m.right++; m.streak++; r.stage = 'pick'; gmLater(() => options(gmFeedHtml(r.q, i)), 700); }
    else {
      m.streak = 0; r.stage = 'wrong';
      const from = m.h; if (m.h > 1) m.h--;
      feed(gmFeedHtml(r.q, i) + (from > 1 ? ` <b class="rc-bad">The air in your balloon cools and you sink to height ${m.h}.</b>` : ' <b class="rc-bad">You skim along at height 1.</b>'));
      $('#rcAns').insertAdjacentHTML('beforeend', '<button class="rc-next" data-gnext>Drift on →</button>'); draw();
    }
    $('#rcRight').textContent = `${r.right}/${r.log.length}`;
  }
  const $$ans = () => [...ST.querySelectorAll('[data-gans]')];
  // after a right answer: the heights you can reach, each with its wind; land when you can reach the ground
  function reach(p){ const k = p.streak >= 3 ? 2 : 1, out = []; for (let h = Math.min(TOP, p.h + k); h >= p.h - k; h--) if (h >= 0) out.push(h); return out; }
  function options(fb){
    const r = R0, m = me(), G = r.G, k = m.streak >= 3 ? 2 : 1;
    $('#blHint').textContent = 'Pick your height';
    $('#rcAns').innerHTML = `<div class="bl-opts">${reach(m).map(h => {
      if (h === 0) return `<button class="bl-opt land" data-blh="0"><span class="bl-ic">${blIcon('land')}</span><span><b>Land here</b><small>Touch down ${km(toT(m))} from the target</small></span></button>`;
      const w = G.winds[h - 1], verb = h > m.h ? (h - m.h > 1 ? 'Big burn to' : 'Climb to') : h < m.h ? (m.h - h > 1 ? 'Vent down to' : 'Drop to') : 'Stay at';
      return `<button class="bl-opt" data-blh="${h}"><span class="bl-ic">${blIcon(h > m.h ? 'up' : h < m.h ? 'down' : 'hold')}</span><span><b>${verb} height ${h}</b><small>${w.w} wind · ${km(toT(after(m, h)))} away after</small></span>${arrow(w.a, w.s)}</button>`;
    }).join('')}</div>`;
    feed(fb + (k > 1 ? ' <b class="rc-good">Three in a row: you can move two heights at once.</b>' : ''));
  }
  function blIcon(k){
    const d = {up: 'M12 19V5M6 11l6-6 6 6', down: 'M12 5v14M6 13l6 6 6-6', hold: 'M5 12h14', land: 'M4 19h16M8 15l4 4 4-4M12 5v14'}[k];
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  }
  // where a balloon would be after drifting one round at height h (ignoring warm air and the storm)
  function after(p, h){ const w = R0.G.winds[h - 1], d = R0.G.D * w.s; return {x: clampX(p.x + Math.cos(w.a) * d), y: clampY(p.y + Math.sin(w.a) * d)}; }
  function preview(h){
    const g = $('#blPrev'); if (!g) return; const m = me();
    if (h == null || h === 0 || m.landed){ g.innerHTML = ''; return; }
    const a = after(m, h); g.innerHTML = `<path d="M${m.x.toFixed(0)} ${m.y.toFixed(0)} L${a.x.toFixed(0)} ${a.y.toFixed(0)}" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".7"/><path d="M${m.x.toFixed(0)} ${m.y.toFixed(0)} L${a.x.toFixed(0)} ${a.y.toFixed(0)}" stroke="${RC_COLS[1]}" stroke-width="4" stroke-dasharray="10 8" stroke-linecap="round"/><circle cx="${a.x.toFixed(0)}" cy="${a.y.toFixed(0)}" r="10" fill="none" stroke="${RC_COLS[1]}" stroke-width="4"/>`;
  }
  function choose(h){
    const r = R0, m = me(); if (r.stage !== 'pick' || r.done) return; r.stage = 'drift';
    const was = m.h;
    if (h === 0){ m.landed = true; m.h = 0; m.landRound = r.k; }
    else m.h = h;
    preview(null);
    $('#rcAns').innerHTML = '';
    resolve(h === 0 ? `<b class="rc-good">You touch down ${km(toT(m))} from the target.</b>` : h === was ? `You hold at height ${h}.` : `You ${h > was ? 'fire the burner and climb' : 'open the vent and drop'} to height ${h}.`);
  }
  // the others answer too: a right answer lets them pick the height that brings them closest, a wrong one sinks them
  function botMove(p){
    const r = R0, G = r.G; if (p.landed) return;
    if (Math.random() >= p.acc){ p.streak = 0; if (p.h > 1) p.h--; return; }
    p.right++; p.streak++;
    const cur = toT(p), opts = reach(p), near = cur < G.D * 2.5;
    let best = null, bv = 1e9;
    opts.forEach(h => { if (!h) return; const v = dist(after(p, h), G.t) + (near ? (h - 1) * G.D * .3 : 0); if (v < bv){ bv = v; best = h; } });
    const left = r.N - r.k;
    if (opts.includes(0) && (cur < 70 || (cur < G.D * 1.6 && cur <= bv) || (left <= 0 && cur <= bv))){ p.landed = true; p.h = 0; p.landRound = r.k; return; }
    if (Math.random() < .16) best = pick(opts.filter(h => h > 0));
    p.h = best;
  }
  function resolve(note){
    const r = R0, G = r.G, m = me();
    r.ps.forEach(p => { if (!p.me) botMove(p); });
    // everyone still up drifts; the storm drifts with the top wind and bounces off the edges
    r.ps.forEach(p => { if (p.landed) return; const a = after(p, p.h); p.x = a.x; p.y = a.y; p.trail.push([p.x, p.y]); });
    const tw = G.winds[TOP - 1], sd = G.D * .55;
    let sx = G.storm.x + Math.cos(tw.a) * sd, sy = G.storm.y + Math.sin(tw.a) * sd;
    if (sx < 90 || sx > W - 90) sx = G.storm.x - Math.cos(tw.a) * sd; if (sy < 100 || sy > H - 70) sy = G.storm.y - Math.sin(tw.a) * sd;
    G.storm.x = Math.max(90, Math.min(W - 90, sx)); G.storm.y = Math.max(100, Math.min(H - 70, sy));
    draw();
    const was = placeOf(m);
    gmLater(() => {
      if (r.done) return;
      const ev = [];
      r.ps.forEach(p => {
        if (p.landed) return;
        if (p.h <= 2 && G.therm.some(t => dist(p, t) < t.r)){ p.h++; if (p.me) ev.push(`<b class="rc-good">Warm air lifts you to height ${p.h}!</b>`); }
        else if (p.h >= 4 && dist(p, G.storm) < G.storm.r){ p.h = Math.max(1, p.h - 2); const a = Math.random() * Math.PI * 2; p.x = clampX(p.x + Math.cos(a) * 50); p.y = clampY(p.y + Math.sin(a) * 50); p.trail.push([p.x, p.y]); ev.push(p.me ? `<b class="rc-bad">Caught in the storm! You drop to height ${p.h}.</b>` : `${esc(p.name)} got caught in the storm.`); }
      });
      const lands = r.ps.filter(p => !p.me && p.landed && p.landRound === r.k);
      lands.forEach(p => ev.push(`${esc(p.name)} landed ${km(toT(p))} from the target.`));
      draw();
      const now = placeOf(m);
      const tail = m.landed ? '' : ` ${km(toT(m))} to the target.${now < was ? ` You moved up to ${gmOrd(now)}!` : ''}`;
      feed(`${note}${ev.length ? ' ' + ev.join(' ') : ''}${tail}`);
      if (r.ps.every(p => p.landed)){ gmLater(finish, 1400); return; }
      gmLater(round, m.landed ? 1000 : 1500);
    }, 1450);
  }
  // you have landed: the others fly on, a round at a time, unless you skip to the end
  function watch(){
    const r = R0; r.stage = 'watch';
    $('#rcTag').textContent = 'Landed'; $('#blHint').textContent = '';
    $('#rcQ').textContent = `You landed ${km(toT(me()))} from the target. The others are still flying.`;
    if (!$('#rcAns [data-gnext]')) $('#rcAns').innerHTML = '<button class="rc-next" data-gnext>Skip to the end →</button>';
    resolve('');
  }
  function comeDown(){
    const r = R0; if (r.done) return;
    const up = r.ps.filter(p => !p.landed);
    up.forEach(p => { p.landed = true; p.h = 0; });
    $('#blRound').textContent = `${r.N}/${r.N}`;
    if (up.length){ draw(); feed(`<b>Out of fuel.</b> ${up.some(p => p.me) ? 'You come' : 'Everyone still up comes'} down where ${up.some(p => p.me) ? 'you are' : 'they are'}.`); }
    $('#rcAns').innerHTML = ''; gmLater(finish, up.length ? 1600 : 300);
  }
  function skip(){
    const r = R0; if (r.done) return;
    // fly the remaining rounds at once
    while (!r.done && r.ps.some(p => !p.landed) && r.k < r.N){
      r.k++; if (r.nextW && r.k % GAP === 1){ r.G.winds = r.nextW; r.nextW = null; } if (r.k % GAP === 0 && r.k < r.N) r.nextW = winds(r.G.th);
      r.ps.forEach(p => { if (!p.me) botMove(p); }); r.ps.forEach(p => { if (p.landed) return; const a = after(p, p.h); p.x = a.x; p.y = a.y; p.trail.push([p.x, p.y]); });
    }
    r.timers.forEach(f => f()); r.timers.length = 0;
    r.k = r.N + 1; comeDown();
  }

  function draw(){
    const r = R0; if (!r || !ST.isConnected) return;
    const G = r.G;
    r.ps.forEach((p, i) => {
      const b = ST.querySelector(`.bl-b[data-b="${i}"]`), s = ST.querySelector(`.bl-sh[data-s="${i}"]`); if (!b) return;
      b.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`;
      const inner = b.querySelector('.bl-bi'), key = p.landed ? 'l' : 'f';
      if (inner.dataset.k !== key){ inner.innerHTML = balloon(p, i); inner.dataset.k = key; }
      inner.style.transform = `scale(${p.landed ? 1 : scale(p.h)})`;
      b.querySelector('.bl-hn').textContent = p.landed ? '✓' : p.h;
      b.classList.toggle('landed', p.landed);
      const h = p.landed ? 0 : p.h;
      s.style.transform = `translate(${(p.x + h * 9).toFixed(1)}px, ${(p.y + h * 11).toFixed(1)}px) scale(${(1 - h * .06).toFixed(2)})`;
      s.style.opacity = p.landed ? 0 : (.34 - h * .04).toFixed(2);
    });
    $('#blTrails').innerHTML = r.ps.map((p, i) => p.trail.length > 1 ? `<polyline points="${p.trail.map(([x, y]) => `${x.toFixed(0)},${y.toFixed(0)}`).join(' ')}" fill="none" stroke="${RC_COLS[i]}" stroke-width="${p.me ? 5 : 3.5}" stroke-dasharray="${p.me ? '12 8' : '8 8'}" stroke-linecap="round" opacity="${p.me ? .95 : .75}"/>` : '').join('');
    $('#blStorm').style.transform = `translate(${G.storm.x.toFixed(1)}px, ${G.storm.y.toFixed(1)}px)`;
    // the winds panel: each height's wind, who is flying there, and (a round early) where it will blow next
    const m = me();
    $('#blRows').innerHTML = Array.from({length: TOP}, (_, k) => TOP - k).map(h => { const w = G.winds[h - 1], nx = r.nextW && r.nextW[h - 1];
      return `<div class="bl-row${!m.landed && m.h === h ? ' me' : ''}${h >= 4 ? ' hi' : h <= 2 ? ' lo' : ''}"><span class="bl-h">${h}</span>${arrow(w.a, w.s)}<span class="bl-ws">${w.w}</span><span class="bl-who">${r.ps.map((p, i) => !p.landed && p.h === h ? `<i style="background:${RC_COLS[i]}" title="${p.me ? 'You' : esc(p.name)}">${p.me ? 'You' : ''}</i>` : '').join('')}</span>${nx ? `<span class="bl-nx" title="After this round">${arrow(nx.a, nx.s, true)}</span>` : ''}</div>`; }).join('')
      + `<div class="bl-row gr"><span class="bl-h">0</span><span class="bl-gl">Ground: land from height 1</span><span class="bl-who">${r.ps.map((p, i) => p.landed ? `<i style="background:${RC_COLS[i]}">${p.me ? 'You' : ''}</i>` : '').join('')}</span></div>`;
    const left = r.N - Math.min(r.k, r.N);
    $('#blShift').textContent = r.nextW ? 'The winds change after this round' : r.k >= r.N ? 'Last round' : `${left} round${left === 1 ? '' : 's'} of fuel left`;
    place();
    const mt = $('#rcMeter');
    if (mt) mt.innerHTML = m.landed ? `<span>Landed ${km(toT(m))} from the target</span>` : `<span>Height ${m.h}</span><span class="rc-bars">${[0, 1, 2].map(k => `<i class="${k < Math.min(3, m.streak) ? 'on' : ''}"></i>`).join('')}</span><span>${m.streak >= 3 ? 'Big burn ready' : `${3 - m.streak} more in a row to move 2 heights`}</span><span>· ${km(toT(m))} to go</span>`;
  }
  function place(){ const e = $('#rcPlace'); if (e) e.textContent = `${gmOrd(placeOf(me()))} place`; }
  function finish(){
    const r = R0; if (r.done) return; r.done = true;
    const ord = order(), pl = placeOf(me()), secs = Math.round((Date.now() - r.t0) / 1000), m = me(), mm = Math.round(toT(m) * M_PX);
    gmRec('balloon-race', x => { x.best = x.best ? Math.min(x.best, pl) : pl; if (pl === 1) x.wins = (x.wins || 0) + 1; x.close = x.close ? Math.min(x.close, mm) : mm; });
    const bull = toT(m) < 16 ? ' Bullseye!' : toT(m) < 62 ? ' Right on the red ring.' : toT(m) < 88 ? ' On the target.' : '';
    $('.rc-main').innerHTML = `<div class="rc-res"><div class="rc-medal p${pl}">${gmOrd(pl)}</div><h2>${pl === 1 ? 'Closest to the target. You won!' : `You came ${gmOrd(pl)}.`}</h2>
      <p>You landed ${km(toT(m))} from the target.${bull} ${r.right} right out of ${r.log.length} · ${gmClock(secs)}</p>
      <ol class="rc-podium">${ord.map((p, k) => `<li class="${p.me ? 'me' : ''}"><span class="rc-pl">${gmOrd(k + 1)}</span>${p.me ? myAvatar('gm-av') : `<button data-bot="${p.w}" class="gm-avb">${gmAv(p)}</button>`}<b>${p.me ? 'You' : esc(p.name)}</b><small>${km(toT(p))} away</small></li>`).join('')}</ol>
      ${gmMissedHtml(r.log, 'rc-paper')}
      <div class="rc-btns"><button class="rc-back" data-gx="done">Back to games</button><button class="rc-back" data-gx="copy">Copy results</button><button class="rc-go" data-gx="again">Fly again</button></div></div>`;
  }
  document.addEventListener('click', e => {
    if (!GMR || GMR.id !== 'balloon-race' || !e.target.closest('#gmStage')) return;
    const a = e.target.closest('[data-gans]'); if (a){ answer(+a.dataset.gans); return; }
    const o = e.target.closest('[data-blh]'); if (o){ choose(+o.dataset.blh); return; }
    const n = e.target.closest('[data-gnext]'); if (n){ const r = R0; if (r.stage === 'wrong'){ r.stage = 'drift'; n.remove(); resolve(''); } else if (r.stage === 'watch') skip(); }
  });
  document.addEventListener('mouseover', e => {
    if (!GMR || GMR.id !== 'balloon-race' || !R0 || R0.stage !== 'pick') return;
    const o = e.target.closest && e.target.closest('[data-blh]'); preview(o ? +o.dataset.blh : null);
  });
  return {start};
})();
GM_PLAYS['balloon-race'] = () => GM_BALLOON;
GM_LEN['balloon-race'] = [['Short', 10], ['Normal', 14], ['Long', 18]];
GM_HOW['balloon-race'] = 'Steer by height. Every height has its own wind, and the winds panel beside the map shows which way each one blows. Answer right to climb, hold or drop into the wind you want; three right in a row lets you move two heights at once. A wrong answer cools the air and you sink a height. After every question all the balloons drift. Warm fields lift low balloons, the storm cloud knocks high ones down, and the winds change every few rounds (the panel shows the change a round early). From height 1 you can choose to land. When the fuel runs out, anyone still up comes down where they are. The landing closest to the target wins. No timer.';
