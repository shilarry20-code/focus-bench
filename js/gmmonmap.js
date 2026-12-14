/* ---------- Monster battle: the world map and the region maps ----------
   A world map links the six regions (js/gmmon.js MB_REG); you unlock them in order by beating each boss and can go
   back into any unlocked one. Every visit to a region draws a fresh map, Slay the Spire style: 14 floors climbed
   from the bottom, paths that split and merge, and the boss at the top. Each step goes up-left, up or up-right.
   After a boss you can venture deeper: a short side area (6 floors, 3 paths) with an alpha at the top, 3 levels
   harder each time. Loaded after js/gmmonsp.js and before js/gmmon2.js, which plays the stops. */

const MBM = {COLS: 7, W: 660, TOP: 190, GAP: 74};
// what can be at a stop
const MB_NT = {
  wild: {n: 'Wild monster', c: '#4caf3f', about: 'Battle it, then try to recruit it'},
  trainer: {n: 'Trainer', c: '#2f86e0', about: 'A rival with a team. Coins if you win'},
  elite: {n: 'Elite', c: '#e5383b', about: 'An alpha monster or an ace trainer, 3 levels higher'},
  camp: {n: 'Camp', c: '#f08a24', about: 'Rest your team, or train one monster'},
  shop: {n: 'Shop', c: '#d9a400', about: 'Potions, revives, orbs and more'},
  treasure: {n: 'Treasure', c: '#a0702a', about: 'A chest, half buried'},
  mystery: {n: 'Mystery', c: '#7b52c4', about: 'Could be good, could be trouble'},
  legend: {n: 'Legendary', c: '#1f9e96', about: 'A rare monster. Strong, and hard to recruit'},
};
const MB_ICON = {
  wild: '<ellipse cx="0" cy="4" rx="6.5" ry="5.5"/><circle cx="-7" cy="-3" r="2.6"/><circle cx="-2.6" cy="-7.5" r="2.6"/><circle cx="2.6" cy="-7.5" r="2.6"/><circle cx="7" cy="-3" r="2.6"/>',
  trainer: '<circle cx="0" cy="-5" r="5"/><path d="M-9 10 Q-9 1 0 1 Q9 1 9 10Z"/>',
  elite: '<path d="M-10 7 L-10 -6 L-5 0 L0 -10 L5 0 L10 -6 L10 7Z"/>',
  camp: '<path d="M-11 8 L0 -10 L11 8Z"/><path d="M-3 8 L0 2 L3 8Z" fill="#fff"/>',
  shop: '<circle r="9"/><circle r="5.5" fill="none" stroke="#fff" stroke-width="2"/>',
  treasure: '<rect x="-10" y="-3" width="20" height="11" rx="2"/><path d="M-10 -3 Q-10 -10 0 -10 Q10 -10 10 -3Z"/><rect x="-2" y="-2" width="4" height="5" fill="#fff"/>',
  mystery: '<text y="7" text-anchor="middle" font-size="20" font-weight="900" font-family="system-ui,sans-serif">?</text>',
  legend: '<path d="M0 -11 L3 -4 L11 -4 L5 1 L7 9 L0 5 L-7 9 L-5 1 L-11 -4 L-3 -4Z"/>',
};
const MB_EVENTS = ['egg', 'cave', 'sage', 'berries', 'satchel'];
function mbRng(s){ return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const mbPickR = (R, a) => a[Math.floor(R() * a.length)];
const mbPickWild = (R, a) => { const w = a.map(sp => mbRare(sp) ? 1 : 3); let x = R() * w.reduce((p, q) => p + q, 0); return a.find((_, i) => (x -= w[i]) < 0) || a[a.length - 1]; };

// ---- the generator: paths climb from the bottom, each step up-left, up or up-right, never crossing another ----
// deep = 0: a region's main map (14 floors, 6 paths, the boss at the top); 1, 2, …: a side area (6 floors, 3 paths,
// an alpha at the top, 3 levels harder each time). leg: a legendary still waiting in the region gets a stop.
function mbGenMap(ri, seed, deep, variant, leg){
  const R = mbRng(seed), r = MB_REG[ri], COLS = MBM.COLS;
  if (variant == null) variant = R() < .5 ? 0 : 1;
  const FLOORS = deep ? 6 : 14, PATHS = deep ? 3 : 6, TREASURE = deep ? -1 : 7, ELITE_FROM = deep ? 2 : 4, ELITES = deep ? 1 : 2;
  const edges = new Set(), nodes = {}, starts = [];
  const crosses = (f, c, nc) => nc !== c && edges.has(`${f}:${nc}>${c}`);
  for (let p = 0; p < PATHS; p++){
    let c = Math.floor(R() * COLS);
    while (p === 1 && c === starts[0]) c = Math.floor(R() * COLS);
    starts.push(c); nodes[`0,${c}`] = {f: 0, c};
    for (let f = 0; f < FLOORS - 1; f++){
      let nc, t = 0;
      do { nc = Math.min(COLS - 1, Math.max(0, c + Math.floor(R() * 3) - 1)); } while (++t < 20 && crosses(f, c, nc));
      if (crosses(f, c, nc)) nc = c;
      edges.add(`${f}:${c}>${nc}`); nodes[`${f + 1},${nc}`] = {f: f + 1, c: nc}; c = nc;
    }
  }
  const E = [...edges].sort().map(e => { const [f, rest] = e.split(':'), [a, b] = rest.split('>'); return [`${f},${a}`, `${+f + 1},${b}`]; });
  const kids = k => E.filter(e => e[0] === k).map(e => e[1]), parents = k => E.filter(e => e[1] === k).map(e => e[0]);
  // ---- what's at each stop: weighted, with rules so every map is fair ----
  const RARE = ['camp', 'shop', 'elite'], all = () => Object.entries(nodes);
  const byFloor = all().sort((a, b) => a[1].f - b[1].f || a[1].c - b[1].c);
  for (const [k, n] of byFloor){
    if (n.f === 0) n.t = 'wild';                                      // the first floor is always wild
    else if (n.f === FLOORS - 1) n.t = 'camp';                       // a camp right before the boss
    else if (n.f === TREASURE) n.t = 'treasure';                     // a treasure floor halfway up
    else {
      const ban = new Set();
      parents(k).forEach(p => { const pt = nodes[p].t; if (RARE.includes(pt)) ban.add(pt);     // no two camps/shops/elites in a row
        kids(p).forEach(s => { const st = nodes[s].t; if (st && RARE.includes(st)) ban.add(st); }); });   // or side by side
      const w = {wild: 36, mystery: deep ? 26 : 20, trainer: 18, camp: !deep && n.f >= 4 && n.f !== FLOORS - 2 ? 9 : 0, shop: n.f >= (deep ? 1 : 3) ? 6 : 0, elite: n.f >= ELITE_FROM ? (deep ? 18 : 13) : 0};
      ban.forEach(b => w[b] = 0);
      let x = R() * Object.values(w).reduce((a, b) => a + b, 0);
      n.t = Object.keys(w).find(t => (x -= w[t]) < 0) || 'wild';
    }
  }
  if (!deep && !all().some(([, n]) => n.t === 'shop')){                // always at least one shop
    const c = all().filter(([, n]) => n.f >= 4 && n.f <= 11 && (n.t === 'wild' || n.t === 'mystery'));
    if (c.length) mbPickR(R, c)[1].t = 'shop';
  }
  // at least two elites on a main map, one in a side area (never too early, never next to another elite)
  for (let tries = 0; tries < 60 && all().filter(([, n]) => n.t === 'elite').length < ELITES; tries++){
    const c = mbPickR(R, all().filter(([, n]) => n.f >= ELITE_FROM && n.f <= FLOORS - 2 && n.f !== TREASURE && (n.t === 'wild' || n.t === 'mystery')));
    if (c && !parents(c[0]).concat(kids(c[0])).some(k => nodes[k].t === 'elite')) c[1].t = 'elite';
  }
  // a legendary still waiting here rests off to one side, high up the main map
  if (!deep && leg){ const c = all().filter(([, n]) => n.f >= 8 && n.f <= 11 && n.f !== TREASURE && (n.t === 'wild' || n.t === 'mystery' || n.t === 'trainer'));
    if (c.length){ const x = c.sort((a, b) => Math.abs(b[1].c - 3) - Math.abs(a[1].c - 3))[0]; x[1].t = 'legend'; x[1].d = {sp: leg}; } }
  const pool = r.wild[variant], L = r.lv.map(x => x + deep * 3);
  for (const n of Object.values(nodes)){
    const lv = Math.round(L[0] + (L[1] - L[0]) * n.f / (FLOORS - 1));
    if (n.t === 'wild') n.d = {sp: mbPickWild(R, pool), lv};
    if (n.t === 'elite') n.d = R() < .5 ? {sp: mbPickR(R, pool), lv: lv + 3, alpha: 1} : {lv: lv + 3, size: 3, ace: 1};
    if (n.t === 'trainer') n.d = {lv, size: 1 + Math.floor(R() * Math.min(3, 1 + n.f / 5))};
    if (n.t === 'mystery') n.d = {ev: mbPickR(R, MB_EVENTS)};
    if (n.t === 'legend') n.d.lv = L[1] + 2;
  }
  const vv = r.v[variant], ap = mbPickR(R, pool), last = MB_SP[ap].n.length - 1;
  const boss = deep ? {n: `Alpha ${MB_SP[ap].n[last]}`, mini: 1, t: 'The alpha of the deep trail', acc: Math.min(.92, vv.boss.acc + .02), team: [[ap, L[1] + 3]]}
    : {n: vv.boss.n, t: vv.boss.t, acc: vv.boss.acc, coat: vv.boss.coat, team: vv.boss.team.map(([sp, up]) => [sp, L[1] + up])};
  return {ri, variant, deep, seed, floors: FLOORS, lv: L, nodes, E, boss, pos: null, path: []};
}
const mbMapKids = (M, k) => M.E.filter(e => e[0] === k).map(e => e[1]);
// the stops you can go to next
function mbMapReach(M){
  if (M.won) return [];
  if (M.pos === null) return Object.keys(M.nodes).filter(k => M.nodes[k].f === 0);
  if (M.pos === 'boss') return [];
  return M.nodes[M.pos].f === M.floors - 1 ? ['boss'] : mbMapKids(M, M.pos);
}
const mbMapXY = (n, M) => { const j = mbRng(M.seed + n.f * 31 + n.c * 7); return [70 + n.c * ((MBM.W - 140) / (MBM.COLS - 1)) + (j() - .5) * 22, MBM.TOP + (M.floors - 1 - n.f) * MBM.GAP + 30 + (j() - .5) * 14]; };
const MB_DARK = [0, 0, 1, 1, 1, 1];   // regions whose scenery is dark get light paths

// ---- scenery: every region gets its own drawn background, different for each version ----
function mbMapScenery(M, H){
  const R = mbRng(M.seed + 999), v = M.variant, ri = M.ri, o = [], W = MBM.W, TOP = MBM.TOP, pick = a => mbPickR(R, a), id = 'mm' + ri + v;
  const side = () => R() < .5 ? R() * 52 : W - R() * 52, any = () => R() * W, ys = () => TOP - 20 + R() * (H - TOP);
  const grad = (k, a, b) => `<linearGradient id="${id}${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`, U = k => `url(#${id}${k})`;
  const tree = (x, y, k, c) => `<rect x="${x - 3 * k}" y="${y}" width="${6 * k}" height="${14 * k}" fill="#6b4a2e"/><circle cx="${x}" cy="${y - 6 * k}" r="${16 * k}" fill="${c}"/><circle cx="${x - 9 * k}" cy="${y + 2 * k}" r="${10 * k}" fill="${c}"/><circle cx="${x + 9 * k}" cy="${y + 2 * k}" r="${10 * k}" fill="${c}"/>`;
  const pine = (x, y, k, c) => [0, 1, 2].map(i => `<path d="M${x - (22 - i * 5) * k} ${y - i * 16 * k} L${x} ${y - (30 + i * 16) * k} L${x + (22 - i * 5) * k} ${y - i * 16 * k}Z" fill="${c}"/>`).join('') + `<rect x="${x - 3 * k}" y="${y}" width="${6 * k}" height="${10 * k}" fill="${c}"/>`;
  const cloud = (x, y, k, c, op) => `<g fill="${c}" opacity="${op}"><circle cx="${x}" cy="${y}" r="${18 * k}"/><circle cx="${x + 20 * k}" cy="${y - 8 * k}" r="${22 * k}"/><circle cx="${x + 42 * k}" cy="${y}" r="${16 * k}"/><rect x="${x}" y="${y}" width="${42 * k}" height="${16 * k}"/></g>`;
  const GL = new Set(), glow = (x, y, r, c, op) => { GL.add(c); return `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${id}gl${c.slice(1)})" opacity="${op}"/>`; };
  if (ri === 0){ // meadow
    const sky = v ? ['#d8e2e6', '#eef2f2'] : ['#8fd0ff', '#e2f5ff'], gr = v ? ['#a9c4ae', '#5e8268'] : ['#a6dc7c', '#5fae45'];
    o.push(`<defs>${grad('a', sky[0], sky[1])}${grad('b', gr[0], gr[1])}</defs><rect width="${W}" height="${TOP + 30}" fill="${U('a')}"/><rect y="${TOP - 10}" width="${W}" height="${H}" fill="${U('b')}"/>`);
    if (!v) o.push(`<circle cx="590" cy="56" r="30" fill="#fff3b0"/>${glow(590, 56, 70, '#fff3b0', .6)}`);
    o.push(cloud(40, 60, 1, '#fff', .9), cloud(500, 120, .8, '#fff', .8));
    for (let y = TOP; y < H; y += 150) o.push(`<path d="M0 ${y} Q165 ${y - 34} 330 ${y} T660 ${y} V${y + 150} H0Z" fill="${(y / 150) % 2 ? '#000' : '#fff'}" opacity=".06"/>`);
    for (let i = 0; i < 90; i++){ const x = any(), y = ys(); o.push(R() < .7 ? `<path d="M${x} ${y} l3 -8 l3 8 l3 -6" stroke="#2f6b25" stroke-width="1.6" fill="none" opacity=".45"/>` : `<circle cx="${x}" cy="${y}" r="3" fill="${pick(['#ff8fbd', '#fff', '#ffd34d'])}" opacity=".85"/>`); }
    for (let i = 0; i < 18; i++) o.push(tree(side(), ys(), .8 + R() * .5, v ? '#5e8a66' : pick(['#3f8a2e', '#4e9a3a', '#5aa846'])));
    if (v) for (let i = 0; i < 10; i++) o.push(`<ellipse cx="${any()}" cy="${ys()}" rx="${120 + R() * 120}" ry="${18 + R() * 16}" fill="#fff" opacity=".28"/>`);
  }
  if (ri === 1){ // beach
    const sand = v ? ['#d6d2c4', '#9a958a'] : ['#fbe7b5', '#e2c27c'], sea = v ? '#4a5f78' : '#3aa6e0';
    o.push(`<defs>${grad('a', sand[0], sand[1])}${grad('b', v ? '#6a7488' : '#8fd0ff', v ? '#a8b0bc' : '#e2f5ff')}</defs><rect width="${W}" height="${H}" fill="${U('a')}"/><rect width="${W}" height="70" fill="${U('b')}"/><rect y="70" width="${W}" height="${TOP - 80}" fill="${sea}"/>`);
    o.push(`<path d="M0 ${TOP - 10} ${Array.from({length: 12}, (_, i) => `Q${i * 55 + 27} ${TOP + (i % 2 ? 6 : -14)} ${(i + 1) * 55} ${TOP - 10}`).join(' ')} V70 H0Z" fill="${sea}"/>`);
    let d = `M0 ${TOP}`; for (let y = TOP; y < H; y += 60) d += ` Q${(30 + R() * 22).toFixed(0)} ${y + 30} ${(18 + R() * 20).toFixed(0)} ${y + 60}`; o.push(`<path d="${d} L0 ${H}Z" fill="${sea}"/><path d="${d}" stroke="#fff" stroke-width="4" fill="none" opacity=".6"/>`);
    for (let i = 0; i < 14; i++){ const y = 80 + R() * (TOP - 100), x = any(); o.push(`<path d="M${x} ${y} q8 -5 16 0 q8 5 16 0" stroke="#fff" stroke-width="2.4" fill="none" opacity=".55"/>`); }
    for (let i = 0; i < 40; i++){ const x = any(), y = ys(); o.push(`<path d="M${x} ${y} q10 -5 20 0" stroke="${v ? '#7a7568' : '#c9a45e'}" stroke-width="2" fill="none" opacity=".5"/>`); }
    for (let i = 0; i < 14; i++){ const x = any(), y = ys(); o.push(R() < .5 ? `<path d="M${x} ${y} l2 -6 l2 6 l6 0 l-5 4 l2 6 l-5 -4 l-5 4 l2 -6 l-5 -4Z" fill="#ff8a5c" opacity=".85"/>` : `<path d="M${x - 6} ${y} Q${x} ${y - 12} ${x + 6} ${y}Z" fill="#fff0e6" stroke="#d9a084" stroke-width="1.2"/>`); }
    for (let i = 0; i < 9; i++){ const x = W - R() * 40, y = ys(), k = .8 + R() * .4; o.push(`<path d="M${x} ${y} q${-8 * k} ${-30 * k} ${4 * k} ${-60 * k}" stroke="#8a5a2e" stroke-width="${7 * k}" fill="none" stroke-linecap="round"/>${[-50, -10, 30, 140, 190].map(a => `<path d="M${x + 4 * k} ${y - 60 * k} q${(Math.cos(a * Math.PI / 180) * 20 * k).toFixed(1)} ${(Math.sin(a * Math.PI / 180) * 20 * k - 8 * k).toFixed(1)} ${(Math.cos(a * Math.PI / 180) * 34 * k).toFixed(1)} ${(Math.sin(a * Math.PI / 180) * 34 * k + 6 * k).toFixed(1)}" stroke="${v ? '#4e6a4e' : '#3f9a3a'}" stroke-width="${6 * k}" fill="none" stroke-linecap="round"/>`).join('')}`); }
    if (v){ o.push(cloud(40, 30, 1.2, '#4e5668', .9), cloud(380, 24, 1.4, '#4e5668', .9)); for (let i = 0; i < 70; i++){ const x = any(), y = R() * H; o.push(`<path d="M${x} ${y} l-6 16" stroke="#fff" stroke-width="1.5" opacity=".35"/>`); } }
  }
  if (ri === 2){ // caves
    const b = v ? ['#5e5a78', '#262238'] : ['#6f7e9c', '#2f3650'], c = v ? ['#c9a6ff', '#9a7cff'] : ['#9fe7ff', '#7fd0f2'];
    o.push(`<defs>${grad('a', b[0], b[1])}</defs><rect width="${W}" height="${H}" fill="${U('a')}"/>`);
    o.push(`<path d="M0 0 H${W} V40 ${Array.from({length: 16}, (_, i) => `L${W - i * 44 - 22} ${(40 + 14 + R() * 40).toFixed(0)} L${W - (i + 1) * 44} 40`).join(' ')} Z" fill="#1c2030"/>`);
    for (let i = 0; i < 12; i++){ const x = side(), y = ys(), r = 30 + R() * 40; o.push(`<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * .7}" fill="#1c2030" opacity=".7"/>`); }
    for (let i = 0; i < 14; i++){ const x = R() < .7 ? side() : any(), y = ys(), k = .7 + R() * .7, cc = pick(c);
      o.push(glow(x, y - 14 * k, 40 * k, cc, .45) + [-12, 0, 12].map((dx, j) => `<path d="M${x + dx * k - 6 * k} ${y} L${x + dx * k - 5 * k} ${y - (22 + j % 2 * 14) * k} L${x + dx * k} ${y - (30 + j % 2 * 14) * k} L${x + dx * k + 5 * k} ${y - (22 + j % 2 * 14) * k} L${x + dx * k + 6 * k} ${y}Z" fill="${cc}" stroke="#fff" stroke-width="1.2" opacity=".95"/>`).join('')); }
    for (let i = 0; i < 40; i++) o.push(`<circle cx="${any()}" cy="${ys()}" r="${1 + R() * 2.5}" fill="#fff" opacity="${.15 + R() * .3}"/>`);
    if (v) for (let i = 0; i < 14; i++){ const x = any(), y = ys(); o.push(`<path d="M${x - 8} ${y} L${x} ${y + 26} L${x + 8} ${y}Z" fill="#1c1a2c" opacity=".7"/><circle cx="${x}" cy="${y + 34}" r="2" fill="#c9a6ff" opacity=".7"/>`); }
  }
  if (ri === 3){ // volcano
    const b = v ? ['#8a8078', '#3a3632'] : ['#5a3a30', '#1e1212'], lava = v ? '#c0622c' : '#ff7a1c';
    o.push(`<defs>${grad('a', b[0], b[1])}${grad('b', v ? '#6a6460' : '#7a2a1c', v ? '#8a8078' : '#5a3a30')}</defs><rect width="${W}" height="${H}" fill="${U('a')}"/><rect width="${W}" height="${TOP}" fill="${U('b')}"/>`);
    o.push(`${glow(330, 30, 120, lava, .5)}<path d="M80 ${TOP + 10} L270 26 L390 26 L580 ${TOP + 10}Z" fill="${v ? '#3a3632' : '#2a1414'}"/><path d="M270 26 Q330 10 390 26 L380 34 Q330 22 280 34Z" fill="${lava}"/><path d="M300 30 Q290 80 250 120 Q236 150 220 ${TOP} M360 30 Q376 90 400 130" stroke="${lava}" stroke-width="5" fill="none" opacity=".9"/>`);
    if (!v) o.push(cloud(270, -6, 1.4, '#3a2a2a', .8));
    for (const x0 of [26, W - 26]){ let d = `M${x0} ${TOP}`; for (let y = TOP; y < H; y += 80) d += ` Q${(x0 + (R() - .5) * 40).toFixed(0)} ${y + 40} ${(x0 + (R() - .5) * 20).toFixed(0)} ${y + 80}`; o.push(`<path d="${d}" stroke="${lava}" stroke-width="22" fill="none" opacity=".35"/><path d="${d}" stroke="${lava}" stroke-width="9" fill="none"/><path d="${d}" stroke="#ffd34d" stroke-width="3" fill="none" opacity=".8"/>`); }
    for (let i = 0; i < 4; i++){ const x = 120 + R() * 420, y = TOP + 120 + R() * (H - TOP - 200); o.push(`${glow(x, y, 50, lava, .4)}<ellipse cx="${x}" cy="${y}" rx="${20 + R() * 14}" ry="${8 + R() * 5}" fill="${lava}" opacity=".7"/>`); }
    for (let i = 0; i < 16; i++){ const x = side(), y = ys(), r = 14 + R() * 22; o.push(`<path d="M${x - r} ${y} L${x - r * .6} ${y - r * .8} L${x + r * .3} ${y - r} L${x + r} ${y - r * .2} L${x + r * .8} ${y}Z" fill="#140c0c" opacity=".75"/>`); }
    for (let i = 0; i < 60; i++) o.push(`<circle cx="${any()}" cy="${R() * H}" r="${1 + R() * 2.2}" fill="${v ? '#e8e4de' : '#ffb347'}" opacity="${.3 + R() * .5}"/>`);
    if (v) for (let i = 0; i < 8; i++){ const x = side(), y = ys(); o.push(`<path d="M${x} ${y} V${y - 40} M${x} ${y - 24} l-12 -12 M${x} ${y - 30} l10 -14" stroke="#2a2624" stroke-width="3" fill="none" stroke-linecap="round"/>`); }
  }
  if (ri === 4){ // woods
    const b = v ? ['#3e5a7a', '#162236'] : ['#4a3d72', '#1a1430'], tc = v ? '#0f1a2a' : '#140e26';
    o.push(`<defs>${grad('a', b[0], b[1])}</defs><rect width="${W}" height="${H}" fill="${U('a')}"/>`, `${glow(580, 60, 90, '#fff6d0', .5)}<circle cx="580" cy="60" r="30" fill="#fff6d0"/>`);
    if (!v) o.push(`<circle cx="592" cy="52" r="26" fill="${b[0]}"/>`);
    for (let x = -10; x < W + 20; x += 34) o.push(pine(x, 150 + R() * 30, .9 + R() * .5, tc));
    if (v) for (let i = 0; i < 5; i++){ const x = 80 + R() * 500; o.push(`<path d="M${x} 0 L${x + 40} 0 L${x + 120} ${H} L${x + 40} ${H}Z" fill="#fff" opacity=".05"/>`); }
    for (let i = 0; i < 26; i++) o.push(pine(side(), ys(), .8 + R() * .8, tc));
    for (let i = 0; i < 12; i++){ const x = R() < .6 ? side() : any(), y = ys(), c = v ? '#7fd3f2' : '#b07cff'; o.push(`${glow(x, y - 6, 20, c, .6)}<rect x="${x - 2}" y="${y - 6}" width="4" height="8" fill="#e8e0ff"/><path d="M${x - 9} ${y - 5} Q${x} ${y - 18} ${x + 9} ${y - 5}Z" fill="${c}"/>`); }
    for (let i = 0; i < (v ? 50 : 30); i++){ const x = any(), y = ys(); o.push(v ? `${glow(x, y, 7, '#ffe27a', .8)}<circle cx="${x}" cy="${y}" r="1.6" fill="#fff6a8"/>` : `<circle cx="${x}" cy="${y}" r="1.4" fill="#fff" opacity="${.2 + R() * .3}"/>`); }
  }
  if (ri === 5){ // storm peak
    const b = v ? ['#8a84a8', '#2c2844'] : ['#aab4c8', '#4a5266'], m = v ? '#3c3858' : '#5a6478';
    o.push(`<defs>${grad('a', b[0], b[1])}</defs><rect width="${W}" height="${H}" fill="${U('a')}"/>`);
    o.push(cloud(-20, 30, 1.8, '#3c4252', .9), cloud(200, 10, 2, '#4a5060', .9), cloud(460, 34, 1.7, '#3c4252', .9));
    const bolt = (x, y, k) => `<path d="M${x} ${y} l${-10 * k} ${24 * k} l${10 * k} 0 l${-8 * k} ${26 * k} l${22 * k} ${-34 * k} l${-11 * k} 0 l${8 * k} ${-16 * k}Z" fill="#ffe14d" stroke="#fff" stroke-width="1.5"/>`;
    o.push(bolt(150, 60, 1.4), bolt(520, 74, 1.1));
    if (v) for (let i = 0; i < 6; i++) o.push(bolt(R() < .5 ? R() * 40 + 10 : W - 40 + R() * 20, ys(), .8));
    for (let i = 0; i < 14; i++){ const x = side(), y = ys(), r = 40 + R() * 50; o.push(`<path d="M${x - r} ${y} L${x} ${y - r * 1.2} L${x + r} ${y}Z" fill="${m}" opacity=".85"/><path d="M${x - r * .3} ${y - r * .84} L${x} ${y - r * 1.2} L${x + r * .3} ${y - r * .84} L${x + r * .12} ${y - r * .78} L${x} ${y - r * .9} L${x - r * .14} ${y - r * .76}Z" fill="#fff"/>`); }
    for (let i = 0; i < 28; i++){ const x = any(), y = ys(); o.push(`<path d="M${x} ${y} q20 -8 40 0" stroke="#fff" stroke-width="2" fill="none" opacity=".3"/>`); }
    for (let i = 0; i < 60; i++) o.push(`<circle cx="${any()}" cy="${R() * H}" r="${1 + R() * 2}" fill="#fff" opacity="${.3 + R() * .5}"/>`);
  }
  // numbers to one decimal keep the drawing small enough to save with the page
  return o.join('').replace(/(\d+\.\d)\d+/g, '$1') + `<defs>${[...GL].map(c => `<radialGradient id="${id}gl${c.slice(1)}"><stop offset="0" stop-color="${c}" stop-opacity=".9"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`).join('')}</defs>`;
}

// ---- the region map: stops you can reach glow and carry data-gb="go<stop>"; your lead stands where you are ----
function mbMapSvg(M, lead){
  const W = MBM.W, H = MBM.TOP + M.floors * MBM.GAP + 40, bx = W / 2, by = 92, dark = MB_DARK[M.ri];
  const P = k => mbMapXY(M.nodes[k], M), reach = mbMapReach(M), path = M.path || [];
  const walked = new Set(path.slice(1).map((k, i) => path[i] + '>' + k)), won = !!M.won;
  const curve = (x1, y1, x2, y2, on) => `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)} Q${((x1 + x2) / 2 + (x2 - x1) * .1).toFixed(1)} ${((y1 + y2) / 2).toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}" class="mb-ed${on ? ' on' : ''}"/>`;
  const edges = M.E.map(([a, b]) => { const [x1, y1] = P(a), [x2, y2] = P(b); return curve(x1, y1, x2, y2, walked.has(a + '>' + b)); }).join('')
    + Object.keys(M.nodes).filter(k => M.nodes[k].f === M.floors - 1).map(k => { const [x, y] = P(k); return curve(x, y, bx, by + 50, walked.has(k + '>boss')); }).join('');
  const nodes = Object.entries(M.nodes).map(([k, n]) => { const [x, y] = P(k), t = MB_NT[n.t], rr = n.t === 'elite' || n.t === 'legend' ? 21 : 17, can = reach.includes(k), done = path.includes(k);
    return `<g class="mb-nd${can ? ' can' : ''}${done ? ' done' : ''}${M.pos === k ? ' here' : ''}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"${can ? ` data-gb="go${k}" role="button" tabindex="0" aria-label="${t.n}"` : ''}>
      ${can ? `<circle r="${rr + 7}" class="mb-ring" style="stroke:${dark ? '#fff' : t.c}"/>` : ''}<circle r="${rr}" fill="${done ? t.c : '#fff'}" stroke="${t.c}" stroke-width="3.5"/>
      <g fill="${done ? '#fff' : t.c}" transform="scale(${rr > 17 ? 1.15 : .95})">${MB_ICON[n.t]}</g></g>`; }).join('');
  const T = M.boss.team, mini = M.boss.mini, bossCan = reach.includes('boss');
  const boss = `<g class="mb-nd boss${bossCan ? ' can' : ''}${won ? ' won' : ''}" transform="translate(${bx} ${by})"${bossCan ? ` data-gb="goboss" role="button" tabindex="0" aria-label="${esc(M.boss.n)}"` : ''}><rect x="${mini ? -100 : -150}" y="-70" width="${mini ? 200 : 300}" height="122" rx="18" fill="${won ? '#fff4c2' : 'rgba(255,255,255,.92)'}" stroke="${bossCan ? '#ffd34d' : '#2a2230'}" stroke-width="${bossCan ? 6 : 3}"/>
    ${T.map(([sp, lv], i) => `<g transform="translate(${mini ? 0 : -92 + i * 92} -8) scale(${mini ? .42 : .36})">${mbArt(sp, mbStageAt(sp, lv), {idle: false})}</g>`).join('')}
    <text y="40" text-anchor="middle" class="mb-bossn">${won ? '★ ' : ''}${esc(M.boss.n)}</text></g>`;
  let me = '';
  if (lead){ const [x, y] = M.pos && M.pos !== 'boss' ? P(M.pos) : M.pos === 'boss' ? [bx + (mini ? 120 : 170), by + 10] : [W / 2, H - 46];
    me = `<g class="mb-me" transform="translate(${x.toFixed(1)} ${(y - 30).toFixed(1)}) scale(.3)"><g transform="scale(-1 1)">${mbArt(lead.sp, lead.evo)}</g></g>`; }
  return `<svg viewBox="0 0 ${W} ${H}" class="mb-rmap${dark ? ' dark' : ''}" role="group" aria-label="Map">${mbMapScenery(M, H)}${edges}${boss}${nodes}${me}
    <text x="${W / 2}" y="${H - 12}" text-anchor="middle" class="mb-start">START</text></svg>`;
}

// ---- the world map: six islands on the sea, joined by a dotted route to the Summit League ----
const MB_ISL = [[150, 440], [360, 380], [250, 220], [520, 250], [720, 400], [800, 190]], MB_SUM = [610, 80];
function mbBlob(cx, cy, rx, ry, s){ const R = mbRng(s); let d = ''; for (let i = 0; i <= 12; i++){ const a = i / 12 * Math.PI * 2, k = .82 + R() * .3; d += `${i ? 'L' : 'M'}${(cx + Math.cos(a) * rx * k).toFixed(0)} ${(cy + Math.sin(a) * ry * k).toFixed(0)}`; } return d + 'Z'; }
// open: how many regions are unlocked; badges: region ids beaten; here: the region you're in
function mbWorldSvg(open, badges, here){
  const route = [...MB_ISL, MB_SUM].map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join('');
  const isl = MB_ISL.map(([x, y], i) => { const r = MB_REG[i], st = i > open ? 'locked' : badges.includes(r.id) ? 'cleared' : 'current', can = i <= open;
    return `<g class="mb-isl ${st}${i === here ? ' here' : ''}"${can ? ` data-gb="reg${i}" role="button" tabindex="0" aria-label="${r.v[0].n}"` : ''}><path d="${mbBlob(x, y + 6, 92, 58, i * 9 + 3)}" fill="rgba(0,0,0,.18)"/><path d="${mbBlob(x, y, 90, 56, i * 9 + 3)}" fill="${r.land}" stroke="${i === here ? '#ffd34d' : '#2a2230'}" stroke-width="${i === here ? 6 : 3}"/>
      <g transform="translate(${x} ${y - 4}) scale(.42)"${can ? '' : ' opacity=".35"'}>${mbArt(r.mascot, 0, {idle: false})}</g>
      <g transform="translate(${x} ${y + 64})"><rect x="-86" y="-15" width="172" height="42" rx="10" fill="#fff" stroke="#2a2230" stroke-width="2.5"/>
      <text y="2" text-anchor="middle" class="mb-isn">${r.v[0].n}</text><text y="19" text-anchor="middle" class="mb-isl2">Lv ${r.lv[0]}–${r.lv[1]}${st === 'cleared' ? ' · ★ badge' : st === 'locked' ? ' · locked' : ''}</text></g></g>`; }).join('');
  return `<svg viewBox="0 0 1000 600" class="mb-world" role="group" aria-label="World map"><defs><pattern id="mbWv" width="40" height="20" patternUnits="userSpaceOnUse"><path d="M0 10 Q10 4 20 10 T40 10" stroke="rgba(255,255,255,.25)" fill="none" stroke-width="2"/></pattern></defs>
    <rect width="1000" height="600" fill="#5fb3e6"/><rect width="1000" height="600" fill="url(#mbWv)"/>
    <path d="${route}" stroke="#fff" stroke-width="5" stroke-dasharray="2 12" stroke-linecap="round" fill="none"/>${isl}
    <g class="mb-isl locked"><path d="M${MB_SUM[0] - 60} ${MB_SUM[1] + 34} L${MB_SUM[0]} ${MB_SUM[1] - 50} L${MB_SUM[0] + 60} ${MB_SUM[1] + 34}Z" fill="#dfe6f2" stroke="#2a2230" stroke-width="3"/><path d="M${MB_SUM[0] - 20} ${MB_SUM[1] - 22} L${MB_SUM[0]} ${MB_SUM[1] - 50} L${MB_SUM[0] + 20} ${MB_SUM[1] - 22} L${MB_SUM[0] + 8} ${MB_SUM[1] - 14} L${MB_SUM[0]} ${MB_SUM[1] - 24} L${MB_SUM[0] - 8} ${MB_SUM[1] - 14}Z" fill="#fff"/>
      <text x="${MB_SUM[0] + 74}" y="${MB_SUM[1] + 4}" class="mb-isn">Summit League</text></g></svg>`;
}
