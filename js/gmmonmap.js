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
const MB_LEG_CHANCE = .05;   // how often a fresh map has a stop for a legendary that's still waiting in its region (1 in 20)
function mbRng(s){ return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const mbPickR = (R, a) => a[Math.floor(R() * a.length)];
const mbPickWild = (R, a) => { const w = a.map(sp => mbRare(sp) ? 1 : 3); let x = R() * w.reduce((p, q) => p + q, 0); return a.find((_, i) => (x -= w[i]) < 0) || a[a.length - 1]; };

// ---- the generator: paths climb from the bottom, each step up-left, up or up-right, never crossing another ----
// deep = 0: a region's main map (14 floors, 6 paths, the boss at the top); 1, 2, …: a side area (6 floors, 3 paths,
// an alpha at the top, 3 levels harder each time). leg: a legendary still waiting in the region gets a stop on about 1 map in 20.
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
    if (n.f === 0){ const x = R(); n.t = x < .5 ? 'wild' : x < .8 ? 'mystery' : 'trainer'; }   // the first floor: wild, an event or a trainer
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
  { const first = all().filter(([, n]) => n.f === 0);                   // at least one way in starts with a wild monster to catch,
    if (!first.some(([, n]) => n.t === 'wild')) mbPickR(R, first)[1].t = 'wild';   // and not every way in does
    if (first.length > 1 && first.every(([, n]) => n.t === 'wild')) mbPickR(R, first)[1].t = R() < .6 ? 'mystery' : 'trainer'; }
  if (!deep && !all().some(([, n]) => n.t === 'shop')){                // always at least one shop
    const c = all().filter(([, n]) => n.f >= 4 && n.f <= 11 && (n.t === 'wild' || n.t === 'mystery'));
    if (c.length) mbPickR(R, c)[1].t = 'shop';
  }
  // at least two elites on a main map, one in a side area (never too early, never next to another elite)
  for (let tries = 0; tries < 60 && all().filter(([, n]) => n.t === 'elite').length < ELITES; tries++){
    const c = mbPickR(R, all().filter(([, n]) => n.f >= ELITE_FROM && n.f <= FLOORS - 2 && n.f !== TREASURE && (n.t === 'wild' || n.t === 'mystery')));
    if (c && !parents(c[0]).concat(kids(c[0])).some(k => nodes[k].t === 'elite')) c[1].t = 'elite';
  }
  // a legendary still waiting here turns up on about 1 map in 20, off to one side high up the main map
  if (!deep && leg && R() < MB_LEG_CHANCE){ const c = all().filter(([, n]) => n.f >= 8 && n.f <= 11 && n.f !== TREASURE && (n.t === 'wild' || n.t === 'mystery' || n.t === 'trainer'));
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
  if (ri === 5){ // Summit City: streets and rooftops from above, lit windows; brighter by day, glowing by night
    const g = v ? ['#232a44', '#141826'] : ['#6c7894', '#47506a'], road = v ? '#1a1f33' : '#3a4258', roof = v ? ['#2e3654', '#38406a', '#2a2f48'] : ['#8a94ae', '#9aa4bc', '#7c86a2', '#a8b0c4'], lit = v ? .9 : .45;
    o.push(`<defs>${grad('a', g[0], g[1])}</defs><rect width="${W}" height="${H}" fill="${U('a')}"/>`);
    if (v) o.push(`${glow(560, 60, 90, '#f4f0ff', .4)}<circle cx="560" cy="60" r="26" fill="#f4f0ff"/>`);
    // the street grid
    for (let y = TOP - 30; y < H; y += 120) o.push(`<rect y="${y}" width="${W}" height="22" fill="${road}"/><path d="M0 ${y + 11} H${W}" stroke="#ffe27a" stroke-width="2" stroke-dasharray="12 14" opacity=".35"/>`);
    for (const x of [60, 330, 600]) o.push(`<rect x="${x - 11}" y="${TOP - 40}" width="22" height="${H}" fill="${road}"/>`);
    // blocks of rooftops
    for (let i = 0; i < 70; i++){ const x = any(), y = ys(), w = 26 + R() * 40, h = 20 + R() * 30, c = pick(roof);
      o.push(`<rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="3" fill="${c}" stroke="rgba(0,0,0,.35)" stroke-width="2"/><rect x="${x - w / 2 + 5}" y="${y - h / 2 + 5}" width="${w * .3}" height="${h * .3}" fill="rgba(255,255,255,.12)"/>`);
      if (R() < .6) o.push(`<rect x="${x - 2}" y="${y - 2}" width="4" height="4" fill="#ffe27a" opacity="${lit}"/>`); }
    // a few little parks
    for (let i = 0; i < 6; i++){ const x = side(), y = ys(); o.push(`<rect x="${x - 30}" y="${y - 20}" width="60" height="40" rx="8" fill="${v ? '#24402e' : '#6aa05a'}"/>${[0, 1, 2].map(j => `<circle cx="${x - 16 + j * 16}" cy="${y - 2 + (j % 2) * 6}" r="8" fill="${v ? '#1c3424' : '#4e8a42'}"/>`).join('')}`); }
    // street lights
    for (let i = 0; i < (v ? 40 : 18); i++){ const x = any(), y = ys(); o.push(v ? `${glow(x, y, 14, '#ffe27a', .7)}<circle cx="${x}" cy="${y}" r="2" fill="#fff6c8"/>` : `<circle cx="${x}" cy="${y}" r="2.5" fill="#fff6c8" opacity=".6"/>`); }
    // the city's stadium waits at the top
    o.push(`<ellipse cx="${W / 2}" cy="104" rx="230" ry="66" fill="${v ? '#2a3050' : '#c9cfdc'}" stroke="#141826" stroke-width="3" opacity=".9"/><ellipse cx="${W / 2}" cy="104" rx="190" ry="48" fill="${v ? '#3a6a4a' : '#7cbf6a'}" opacity=".8"/>`);
  }
  // numbers to one decimal keep the drawing small enough to save with the page
  return o.join('').replace(/(\d+\.\d)\d+/g, '$1') + `<defs>${[...GL].map(c => `<radialGradient id="${id}gl${c.slice(1)}"><stop offset="0" stop-color="${c}" stop-opacity=".9"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`).join('')}</defs>`;
}

// ---- the region map: stops you can reach glow and carry data-gb="go<stop>"; your lead stands where you are ----
// the map of a region. about(k): a line on what's at a stop, shown when you point at it.
// Stops you can still reach from where you are stay bright; the rest of the map, and the trails to it, fade out.
const MB_START = ['Pebbleford', 'Harbor dock', 'Cave mouth', 'Ash camp', 'Forest gate', 'City gate'];
function mbMapSvg(M, lead, about){
  const W = MBM.W, H = MBM.TOP + M.floors * MBM.GAP + 96, bx = W / 2, by = 92, dark = MB_DARK[M.ri], sy = H - 58;
  const P = k => mbMapXY(M.nodes[k], M), reach = mbMapReach(M), path = M.path || [], won = !!M.won;
  const walked = new Set(path.slice(1).map((k, i) => path[i] + '>' + k)), first = path[0];
  // every stop still ahead of you
  const fut = new Set();
  if (!won && M.pos !== 'boss'){ const q = M.pos === null ? Object.keys(M.nodes).filter(k => M.nodes[k].f === 0) : mbMapKids(M, M.pos).filter(k => k !== 'boss');
    while (q.length){ const k = q.pop(); if (fut.has(k)) continue; fut.add(k); mbMapKids(M, k).forEach(x => q.push(x)); } }
  const bossAhead = !won;
  const cls = (a, b, on) => on ? ' on' : a === M.pos && (b === 'boss' ? reach.includes('boss') : fut.has(b)) ? ' nx' : (fut.has(a) && (b === 'boss' ? bossAhead : fut.has(b))) ? '' : ' shut';
  const curve = (x1, y1, x2, y2, c) => `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)} Q${((x1 + x2) / 2 + (x2 - x1) * .1).toFixed(1)} ${((y1 + y2) / 2).toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}" class="mb-ed${c}"/>`;
  const edges = M.E.map(([a, b]) => { const [x1, y1] = P(a), [x2, y2] = P(b); return curve(x1, y1, x2, y2, cls(a, b, walked.has(a + '>' + b))); }).join('')
    + Object.keys(M.nodes).filter(k => M.nodes[k].f === M.floors - 1).map(k => { const [x, y] = P(k); return curve(x, y, bx, by + 50, cls(k, 'boss', walked.has(k + '>boss'))); }).join('')
    // from the start up to the first row
    + Object.keys(M.nodes).filter(k => M.nodes[k].f === 0).map(k => { const [x, y] = P(k); return curve(bx, sy - 20, x, y, first === k ? ' on' : M.pos === null && !won ? ' nx' : ' shut'); }).join('');
  const nodes = Object.entries(M.nodes).map(([k, n]) => { const [x, y] = P(k), t = MB_NT[n.t], rr = n.t === 'elite' || n.t === 'legend' ? 21 : 17, can = reach.includes(k), done = path.includes(k), shut = !done && !fut.has(k);
    const tip = esc(about ? about(k) : t.n);
    return `<g class="mb-nd${can ? ' can' : ''}${done ? ' done' : ''}${shut ? ' shut' : ''}${M.pos === k ? ' here' : ''}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"${can ? ` data-gb="go${k}" role="button" tabindex="0" aria-label="${tip}"` : ''}><title>${tip}</title>
      ${can ? `<circle r="${rr + 8}" class="mb-ring" stroke="${dark ? '#fff' : t.c}"/>` : ''}<g class="mb-ndi"><circle r="${rr}" fill="${done ? t.c : '#fff'}" stroke="${t.c}" stroke-width="3.5"/>
      <g fill="${done ? '#fff' : t.c}" transform="scale(${rr > 17 ? 1.15 : .95})">${MB_ICON[n.t]}</g></g>${can ? `<g class="mb-ndl" transform="translate(0 ${rr + 20})"><rect x="${-t.n.length * 3.6 - 9}" y="-11" width="${t.n.length * 7.2 + 18}" height="20" rx="10"/><text y="4" text-anchor="middle">${t.n}</text></g>` : ''}</g>`; }).join('');
  const T = M.boss.team, mini = M.boss.mini, bossCan = reach.includes('boss'), btip = esc(about ? about('boss') : M.boss.n);
  const boss = `<g class="mb-nd boss${bossCan ? ' can' : ''}${won ? ' won' : ''}" transform="translate(${bx} ${by})"${bossCan ? ` data-gb="goboss" role="button" tabindex="0" aria-label="${btip}"` : ''}><title>${btip}</title><rect x="${mini ? -100 : -150}" y="-70" width="${mini ? 200 : 300}" height="122" rx="18" fill="${won ? '#fff4c2' : 'rgba(255,255,255,.92)'}" stroke="${bossCan ? '#ffd34d' : '#2a2230'}" stroke-width="${bossCan ? 6 : 4}"/>
    ${T.map(([sp, lv], i) => `<g transform="translate(${mini ? 0 : -92 + i * 92} -8) scale(${mini ? .42 : .36})">${mbArt(sp, mbStageAt(sp, lv), {idle: false})}</g>`).join('')}
    <text y="40" text-anchor="middle" class="mb-bossn">${won ? '★ ' : ''}${esc(M.boss.n)}</text></g>`;
  let me = '';
  if (lead){ const [x, y] = M.pos && M.pos !== 'boss' ? P(M.pos) : M.pos === 'boss' ? [bx + (mini ? 120 : 170), by + 10] : [bx + 70, sy];
    me = `<g class="mb-me" transform="translate(${x.toFixed(1)} ${(y - 30).toFixed(1)}) scale(.3)"><g transform="scale(-1 1)">${mbArt(lead.sp, lead.evo)}</g></g>`; }
  return `<svg viewBox="0 0 ${W} ${H}" class="mb-rmap${dark ? ' dark' : ''}" role="group" aria-label="Map">${mbMapScenery(M, H)}${mbMapStart(M, H)}${edges}${boss}${nodes}${me}</svg>`;
}
// where the trail begins, at the foot of the map: the town of Pebbleford in the meadow, the city gate in Summit City
function mbMapStart(M, H){
  const W = MBM.W, x = W / 2, y = H - 58, ri = M.ri, deep = !!M.deep, name = deep ? 'Deep trail' : MB_START[ri] || 'Trailhead';
  const house = (hx, hy, k, wall, roof) => `<g transform="translate(${hx} ${hy}) scale(${k})"><rect x="-16" y="-14" width="32" height="24" fill="${wall}" stroke="#2a2230" stroke-width="2"/><path d="M-21 -13 L0 -32 L21 -13Z" fill="${roof}" stroke="#2a2230" stroke-width="2"/><rect x="-4" y="-1" width="8" height="11" fill="#6b4a2e"/><rect x="-13" y="-8" width="6" height="6" fill="#ffe9a8"/><rect x="7" y="-8" width="6" height="6" fill="#ffe9a8"/></g>`;
  const tower = (tx, ty, w, h, c) => `<rect x="${tx - w / 2}" y="${ty - h}" width="${w}" height="${h}" fill="${c}" stroke="#141826" stroke-width="2"/>${Array.from({length: Math.floor(h / 14)}, (_, r) => [0, 1].map(j => `<rect x="${tx - w / 2 + 5 + j * (w / 2 - 2)}" y="${ty - h + 6 + r * 14}" width="${w / 2 - 10}" height="6" fill="#ffe27a" opacity="${(r + j) % 3 ? .85 : .3}"/>`).join('')).join('')}`;
  let art = '';
  if (ri === 0 && !deep) art = `<ellipse cx="${x}" cy="${y + 10}" rx="230" ry="44" fill="#d9c79a" opacity=".85"/>${house(x - 150, y + 6, 1.1, '#f4ead2', '#c0563a')}${house(x - 80, y - 8, 1, '#efe2c4', '#3f7ac0')}${house(x + 88, y - 6, 1.05, '#f6eedc', '#8a4ab0')}${house(x + 160, y + 8, 1.1, '#efe2c4', '#c0563a')}
      <g transform="translate(${x + 20} ${y + 16})"><circle r="9" fill="#9aa3ad" stroke="#2a2230" stroke-width="2"/><circle r="5" fill="#4a8fd0"/></g>`;
  else if (ri === 5 && !deep) art = `<g>${tower(x - 170, y + 26, 40, 70, '#3c4664')}${tower(x - 120, y + 26, 36, 96, '#4a5678')}${tower(x + 120, y + 26, 38, 88, '#4a5678')}${tower(x + 172, y + 26, 42, 64, '#3c4664')}</g>
      <path d="M${x - 70} ${y + 26} V${y - 18} Q${x} ${y - 62} ${x + 70} ${y - 18} V${y + 26} H${x + 42} V${y - 4} Q${x} ${y - 36} ${x - 42} ${y - 4} V${y + 26}Z" fill="#c9cfdc" stroke="#141826" stroke-width="3"/>`;
  return `${art}<g class="mb-startl" transform="translate(${x} ${H - 16})"><rect x="${-name.length * 5 - 14}" y="-15" width="${name.length * 10 + 28}" height="26" rx="13"/><text y="4" text-anchor="middle">${esc(name)}</text></g>`;
}

// ---- the world map: Pebbleford and six islands on the sea, joined by a dotted route that ends at Summit City ----
const MB_ISL = [[150, 440], [360, 380], [250, 220], [520, 250], [720, 400], [800, 190]];
const MB_TOWN = [62, 292];   // Pebbleford, where the journey starts
function mbBlob(cx, cy, rx, ry, s){ const R = mbRng(s); let d = ''; for (let i = 0; i <= 12; i++){ const a = i / 12 * Math.PI * 2, k = .82 + R() * .3; d += `${i ? 'L' : 'M'}${(cx + Math.cos(a) * rx * k).toFixed(0)} ${(cy + Math.sin(a) * ry * k).toFixed(0)}`; } return d + 'Z'; }
// open: how many regions are unlocked; badges: region ids beaten; here: the region you're in
// the little island of Pebbleford: the start of the journey, and its catching lesson (now: it's the stop to visit)
function mbTownIsl(now){
  const [x, y] = MB_TOWN, h = (dx, dy, c) => `<g transform="translate(${x + dx} ${y + dy})"><rect x="-9" y="-8" width="18" height="14" fill="#f4ead2" stroke="#2a2230" stroke-width="2"/><path d="M-12 -7 L0 -19 L12 -7Z" fill="${c}" stroke="#2a2230" stroke-width="2"/></g>`;
  return `<g class="mb-isl town ${now ? 'current here' : 'cleared'}" data-gb="town" role="button" tabindex="0" aria-label="Pebbleford"><title>Pebbleford · ${now ? 'start here' : 'your home town'}</title>
    <path d="${mbBlob(x, y + 5, 54, 34, 77)}" fill="rgba(0,0,0,.18)"/><path class="mb-land" d="${mbBlob(x, y, 52, 32, 77)}" fill="#8fd26a" stroke="${now ? '#ffd34d' : '#2a2230'}" stroke-width="${now ? 6 : 3}"/>
    ${h(-22, 2, '#c0563a')}${h(0, -8, '#3f7ac0')}${h(22, 4, '#8a4ab0')}
    <g transform="translate(${x} ${y + 44})"><rect x="-58" y="-14" width="116" height="34" rx="9" fill="#fff" stroke="#2a2230" stroke-width="2.5"/><text y="2" text-anchor="middle" class="mb-isn">Pebbleford</text><text y="15" text-anchor="middle" class="mb-isl2">${now ? 'Start here' : 'Home'}</text></g></g>`;
}
// what each region's island looks like on the world map, drawn around its middle (x, y)
function mbIslArt(i, x, y){
  const P = (d, f, s, w) => `<path d="${d}" fill="${f}"${s ? ` stroke="${s}" stroke-width="${w || 2}" stroke-linejoin="round"` : ''}/>`;
  const C = (dx, dy, r, f, o) => `<circle cx="${x + dx}" cy="${y + dy}" r="${r}" fill="${f}"${o ? ` opacity="${o}"` : ''}/>`;
  const T = (dx, dy) => `translate(${x + dx} ${y + dy})`, ink = '#2a2230';
  if (i === 0){   // Sunny Meadow: soft grass, round trees, flowers and butterflies
    const tree = (dx, dy, s) => `<g transform="${T(dx, dy)} scale(${s})"><rect x="-4" y="0" width="8" height="16" rx="2" fill="#8a5a34" stroke="${ink}" stroke-width="2"/><circle cy="-6" r="16" fill="#4e9a3a" stroke="${ink}" stroke-width="2.5"/><circle cx="-5" cy="-11" r="5" fill="#7cc35a"/></g>`;
    const fl = [[-50, 10, '#ff8fb5'], [-34, 24, '#fff'], [-18, 6, '#ffd34d'], [8, 22, '#ff8fb5'], [26, 8, '#fff'], [44, 20, '#ffd34d'], [-62, 26, '#ffd34d'], [60, 4, '#ff8fb5'], [-6, 32, '#fff']];
    return `<ellipse cx="${x - 10}" cy="${y + 12}" rx="58" ry="22" fill="#9bd877"/><ellipse cx="${x + 30}" cy="${y - 10}" rx="34" ry="14" fill="#9bd877"/>
      ${tree(-46, -22, 1)}${tree(46, -26, .85)}${tree(64, -6, .7)}
      ${fl.map(([dx, dy, c]) => `${C(dx, dy, 5, c)}${C(dx, dy, 2, '#e08a1e')}`).join('')}
      ${[[-8, -26, '#ffb02e'], [24, -34, '#b48cff']].map(([dx, dy, c]) => `<g transform="${T(dx, dy)}"><ellipse cx="-4" rx="4" ry="6" fill="${c}" stroke="${ink}" stroke-width="1.2" transform="rotate(-20)"/><ellipse cx="4" rx="4" ry="6" fill="${c}" stroke="${ink}" stroke-width="1.2" transform="rotate(20)"/><rect x="-1" y="-5" width="2" height="10" fill="${ink}"/></g>`).join('')}`;
  }
  if (i === 1){   // Coral Beach: a sandy island in a turquoise lagoon, a palm tree, coral and a starfish
    const coral = (dx, dy, c, s) => `<g transform="${T(dx, dy)} scale(${s})">${P('M0 0 V-18 M0 -8 L-9 -16 V-24 M0 -12 L8 -20 V-28 M-9 -16 L-15 -20', 'none', c, 5)}</g>`;
    return `<path d="M${x - 64} ${y + 30} Q${x} ${y + 46} ${x + 64} ${y + 30}" fill="none" stroke="#fff" stroke-width="3" opacity=".8"/>
      <ellipse cx="${x + 24}" cy="${y + 8}" rx="34" ry="16" fill="#7fd6e0" stroke="#4fb0c0" stroke-width="2"/>
      <g transform="${T(-30, 14)}">${P('M0 0 Q-4 -26 8 -50', 'none', '#8a5a34', 7)}${P('M8 -50 Q-14 -58 -30 -44 Q-12 -50 8 -50Z', '#3fa046', ink)}${P('M8 -50 Q28 -62 44 -44 Q24 -50 8 -50Z', '#3fa046', ink)}${P('M8 -50 Q-6 -70 -18 -70 Q0 -62 8 -50Z', '#4cb453', ink)}${P('M8 -50 Q22 -72 36 -66 Q18 -60 8 -50Z', '#4cb453', ink)}<circle cx="4" cy="-46" r="4" fill="#7a4a24"/><circle cx="11" cy="-45" r="4" fill="#7a4a24"/></g>
      ${coral(-60, 30, '#ff6f91', 1)}${coral(54, 34, '#ff9a4a', .9)}${coral(70, 22, '#ff6f91', .7)}${coral(12, 32, '#b36cff', .7)}
      <g transform="${T(22, 8)}">${P('M0 -10 L3 -3 L10 -3 L4 1 L6 9 L0 4 L-6 9 L-4 1 L-10 -3 L-3 -3Z', '#ff9a4a', ink, 1.5)}</g>
      <g transform="${T(-2, 26)}">${P('M-7 0 Q0 -10 7 0Z', '#ffe0ea', ink, 1.5)}</g>`;
  }
  if (i === 2){   // Crystal Caves: a rocky hill with a dark cave mouth, crystals growing out of it
    const cr = (dx, dy, h, c, a) => `<g transform="${T(dx, dy)} rotate(${a})">${P(`M-6 0 L-6 ${-h + 8} L0 ${-h} L6 ${-h + 8} L6 0Z`, c, ink, 2)}${P(`M-2 -3 L-2 ${-h + 9} L0 ${-h + 5}`, 'none', '#fff', 2)}</g>`;
    return `${P(`M${x - 72} ${y + 26} L${x - 52} ${y - 18} L${x - 20} ${y - 40} L${x + 18} ${y - 36} L${x + 54} ${y - 14} L${x + 74} ${y + 26}Z`, '#6f819e', ink, 3)}
      ${P(`M${x - 40} ${y - 6} L${x - 20} ${y - 28} L${x + 4} ${y - 26} L${x - 6} ${y - 12}Z`, '#8799b8')}
      ${P(`M${x - 26} ${y + 26} V${y + 4} Q${x} ${y - 26} ${x + 26} ${y + 4} V${y + 26}Z`, '#1d2233', ink, 3)}
      ${cr(-56, 22, 30, '#7fe3ff', -14)}${cr(-46, 24, 20, '#b48cff', 8)}${cr(46, 24, 34, '#b48cff', 10)}${cr(58, 22, 22, '#7fe3ff', 22)}${cr(-4, -32, 22, '#7fe3ff', -6)}${cr(8, -30, 16, '#b48cff', 14)}${cr(-6, 24, 14, '#7fe3ff', -10)}${cr(6, 24, 12, '#b48cff', 12)}
      ${C(-8, 8, 2, '#ffe27a')}${C(8, 8, 2, '#ffe27a')}`;
  }
  if (i === 3){   // Ember Volcano: a smoking cone with a glowing crater and lava running down
    return `${[[-6, -64, 10], [8, -76, 13], [-2, -92, 9]].map(([dx, dy, r]) => C(dx, dy, r, '#8a8590', .75)).join('')}
      ${P(`M${x - 62} ${y + 30} L${x - 16} ${y - 46} L${x + 16} ${y - 46} L${x + 62} ${y + 30}Z`, '#5a3328', ink, 3)}
      ${P(`M${x - 40} ${y + 6} L${x - 16} ${y - 34} L${x - 6} ${y - 34} L${x - 28} ${y + 10}Z`, '#6e4234')}
      <ellipse cx="${x}" cy="${y - 46}" rx="17" ry="6" fill="#ffb02e" stroke="${ink}" stroke-width="2.5"/>
      ${P(`M${x - 6} ${y - 44} Q${x - 10} ${y - 20} ${x - 24} ${y - 4} Q${x - 30} ${y + 8} ${x - 22} ${y + 26}`, 'none', '#ff6a2a', 6)}
      ${P(`M${x + 6} ${y - 44} Q${x + 14} ${y - 24} ${x + 10} ${y - 6} Q${x + 8} ${y + 12} ${x + 26} ${y + 26}`, 'none', '#ff8a2a', 5)}
      ${P(`M${x + 6} ${y - 44} Q${x + 14} ${y - 24} ${x + 10} ${y - 6}`, 'none', '#ffd34d', 2)}
      <ellipse cx="${x - 64}" cy="${y + 20}" rx="12" ry="5" fill="#ff7a2a" stroke="${ink}" stroke-width="1.5"/><ellipse cx="${x + 66}" cy="${y + 16}" rx="9" ry="4" fill="#ff7a2a" stroke="${ink}" stroke-width="1.5"/>
      ${C(-8, -58, 3, '#ffd34d')}${C(10, -62, 2.5, '#ff8a2a')}`;
  }
  if (i === 4){   // Shadow Woods: dark pine trees, mist, glowing eyes, fireflies and toadstools
    const pine = (dx, dy, s, c) => `<g transform="${T(dx, dy)} scale(${s})"><rect x="-3" y="-2" width="6" height="10" fill="#3a2a22"/>${P('M0 -44 L-14 -22 L-8 -22 L-18 -6 L18 -6 L8 -22 L14 -22Z', c, ink, 2)}</g>`;
    const eyes = (dx, dy) => `${C(dx - 4, dy, 2.6, '#ffe27a')}${C(dx + 4, dy, 2.6, '#ffe27a')}`;
    const shroom = (dx, dy, c) => `<g transform="${T(dx, dy)}"><rect x="-2" y="-6" width="4" height="7" fill="#efe6ff"/>${P('M-8 -5 Q0 -15 8 -5Z', c, ink, 1.5)}<circle cx="-2" cy="-9" r="1.4" fill="#fff"/></g>`;
    return `${pine(-60, 16, .9, '#2c2350')}${pine(-36, 2, 1.2, '#3a2f6a')}${pine(-10, 18, .95, '#2c2350')}${pine(14, -2, 1.3, '#3a2f6a')}${pine(40, 14, 1, '#2c2350')}${pine(62, 4, .85, '#3a2f6a')}
      <ellipse cx="${x - 10}" cy="${y + 26}" rx="62" ry="9" fill="#d8ccff" opacity=".35"/><ellipse cx="${x + 34}" cy="${y + 20}" rx="30" ry="6" fill="#d8ccff" opacity=".3"/>
      ${eyes(-24, 10)}${eyes(28, 2)}${shroom(-46, 28, '#b04ad8')}${shroom(4, 30, '#7a4ad8')}${shroom(56, 26, '#b04ad8')}
      ${[[-48, -14], [-20, -30], [30, -24], [52, -34], [6, -12]].map(([dx, dy]) => `${C(dx, dy, 5, '#ffe27a', .25)}${C(dx, dy, 1.8, '#fff6c0')}`).join('')}`;
  }
  // Summit City: towers with lit windows under a storm cloud, a snowy peak behind
  const tower = (dx, w, h, c) => `<g transform="${T(dx, 26)}"><rect x="${-w / 2}" y="${-h}" width="${w}" height="${h}" fill="${c}" stroke="${ink}" stroke-width="2.5"/>${Array.from({length: Math.floor((h - 10) / 12)}, (_, r) => [-1, 1].map(s => `<rect x="${s * w / 4 - 3}" y="${-h + 8 + r * 12}" width="6" height="6" fill="${(r + s + dx) % 3 ? '#ffe27a' : '#5a6480'}"/>`).join('')).join('')}</g>`;
  return `${P(`M${x - 50} ${y + 10} L${x + 6} ${y - 70} L${x + 66} ${y + 10}Z`, '#b9c2d6', ink, 3)}${P(`M${x - 10} ${y - 46} L${x + 6} ${y - 70} L${x + 24} ${y - 44} L${x + 14} ${y - 38} L${x + 6} ${y - 48} L${x - 2} ${y - 38}Z`, '#fff')}
    ${tower(-48, 24, 48, '#4a5678')}${tower(-22, 26, 72, '#3c4664')}${tower(4, 22, 58, '#56628a')}${tower(30, 28, 84, '#3c4664')}${tower(56, 22, 44, '#4a5678')}
    <rect x="${x + 28}" y="${y - 70}" width="4" height="14" fill="${ink}"/>
    <g transform="${T(-56, -44)}"><ellipse rx="26" ry="11" fill="#4b4f66" stroke="${ink}" stroke-width="2"/><ellipse cx="-14" cy="-6" rx="13" ry="10" fill="#5a5f7a"/><ellipse cx="10" cy="-8" rx="15" ry="11" fill="#5a5f7a"/>${P('M2 8 L-6 22 L1 22 L-5 34 L10 16 L3 16 L8 8Z', '#ffd34d', ink, 1.5)}</g>`;
}
// open -1: only Pebbleford is open, before Warden Hazel's lesson
function mbWorldSvg(open, badges, here){
  const route = [MB_TOWN, ...MB_ISL].map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join('');
  const isl = MB_ISL.map(([x, y], i) => { const r = MB_REG[i], st = i > open ? 'locked' : badges.includes(r.id) ? 'cleared' : 'current', can = i <= open;
    return `<g class="mb-isl ${st}${i === here ? ' here' : ''}"${can ? ` data-gb="reg${i}" role="button" tabindex="0" aria-label="${r.v[0].n}"` : ''}><title>${r.v[0].n} · level ${r.lv[0]}–${r.lv[1]}${st === 'cleared' ? ' · badge earned' : st === 'locked' ? ' · locked' : ''}</title><path d="${mbBlob(x, y + 6, 92, 58, i * 9 + 3)}" fill="rgba(0,0,0,.18)"/><path class="mb-land" d="${mbBlob(x, y, 90, 56, i * 9 + 3)}" fill="${r.land}" stroke="${i === here ? '#ffd34d' : '#2a2230'}" stroke-width="${i === here ? 6 : 3}"/>
      ${mbIslArt(i, x, y)}
      <g transform="translate(${x} ${y + 64})"><rect x="-86" y="-15" width="172" height="42" rx="10" fill="#fff" stroke="#2a2230" stroke-width="2.5"/>
      <text y="2" text-anchor="middle" class="mb-isn">${r.v[0].n}</text><text y="19" text-anchor="middle" class="mb-isl2">Lv ${r.lv[0]}–${r.lv[1]}${st === 'cleared' ? ' · ★ badge' : st === 'locked' ? ' · locked' : ''}</text></g></g>`; }).join('');
  return `<svg viewBox="0 0 1000 600" class="mb-world" role="group" aria-label="World map"><defs><pattern id="mbWv" width="40" height="20" patternUnits="userSpaceOnUse"><path d="M0 10 Q10 4 20 10 T40 10" stroke="rgba(255,255,255,.25)" fill="none" stroke-width="2"/></pattern></defs>
    <rect width="1000" height="600" fill="#5fb3e6"/><rect width="1000" height="600" fill="url(#mbWv)"/>
    <path d="${route}" stroke="#fff" stroke-width="5" stroke-dasharray="2 12" stroke-linecap="round" fill="none"/>${mbTownIsl(open < 0)}${isl}</svg>`;
}
