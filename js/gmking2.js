/* ---------- Kingdom, Part 2: the provinces ----------
   Every claimed land is a province you can visit: a hex valley of its own, drawn from the land's seed.
   - Tiles: meadow, forest, hills, mountain, lake and marsh, with a river running through. Each place (area) of the land
     owns a wedge of the valley, and its tiles are yours once that place's topic is 60% mastered; the ring around the
     town hall is always yours.
   - People and workers: one worker for every 4 People. Workers farm the best tiles you own on their own.
   - Improvements (Farm, Mine, Lumber camp, Fishery) go up to level 3. Buildings (Market, Granary, Houses, Library,
     Chapel) take a tile and give more for what stands beside them. The build list shows what a building would give on
     the exact tile you picked.
   - Hesta builds: a project costs Gold and Stone up front, then labor. Each right answer on her site is one step of
     labor (an improvement needs 1 + its level, a building 3 + the buildings already there); a wrong answer knocks a
     step down, and the answer and its Why are shown word for word. One project per province at a time.
   - Governors: each advisor can govern one province, and each does something real there.
   - Seasons still end at council. Then every province brings in its harvest (winter's grain is half), the People grow
     while there is grain, and at the end of winter they eat it. Short of grain, people leave.
   - Events: a merchant, a wedding, a plague, a comet (Maren reads it from one of the land's own questions). */
(() => {
  const KG = window.KG; if (!KG) return;
  const SQ3 = Math.sqrt(3), HS = 58;
  const TER = {
    meadow: {name: 'Grassland', g: 0, s: 0, f: 2, col: '#a9cf72', lip: '#7fa553'},
    plains: {name: 'Plains', g: 1, s: 0, f: 1, col: '#d4cf86', lip: '#aaa463'},
    river: {name: 'River', g: 1, s: 0, f: 1, col: '#86bfdf', lip: '#5a90b2'},
    sea: {name: 'Sea', g: 1, s: 0, f: 1, col: '#6aa4cc', lip: '#4a80a8'},
    forest: {name: 'Forest', g: 1, s: 1, f: 0, col: '#86b462', lip: '#5f8a45'},
    hills: {name: 'Hills', g: 0, s: 2, f: 0, col: '#c7c07a', lip: '#9e975a'},
    mount: {name: 'Mountain', g: 0, s: 1, f: 0, col: '#b5ad9c', lip: '#8a8272'},
    lake: {name: 'Lake', g: 1, s: 0, f: 1, col: '#7fb8d9', lip: '#5a90b2'},
    marsh: {name: 'Marsh', g: 0, s: 0, f: 1, col: '#9fbf8a', lip: '#78966a'},
    town: {name: 'Town hall', g: 3, s: 1, f: 2, col: '#d8c48a', lip: '#ab9a64'}};
  // improvements: what each level adds, where it can go, and its cost for level 1 (higher levels cost more)
  const IMP = {
    farm: {name: 'Farm', on: ['meadow', 'plains', 'marsh'], add: {f: 2}, cost: [20, 5], say: 'Fields of grain. +1 more beside the river.'},
    mine: {name: 'Mine', on: ['hills', 'mount'], add: {s: 2}, addOn: {mount: {s: 3}}, cost: [25, 0], say: 'Stone from the rock.'},
    lumber: {name: 'Lumber camp', on: ['forest'], add: {s: 1, g: 1}, cost: [20, 0], say: 'Timber, some of it sold.'},
    fish: {name: 'Fishery', on: ['lake', 'sea'], add: {f: 2, g: 1}, cost: [25, 5], say: 'Boats and nets.'}};
  // special resources on the hills: they pay once a Mine is dug there
  const SPEC = {silver: {name: 'Silver', add: {g: 3}}, marble: {name: 'Marble', add: {s: 3}}};
  const NOBUILD = ['river', 'lake', 'sea', 'mount', 'town'];
  const BLD = {
    market: {name: 'Market', cost: [60, 30], say: '+2 Gold. +2 more beside the river, +1 for each House beside it.'},
    granary: {name: 'Granary', cost: [40, 25], say: '+1 Grain for each Farm beside it. The province eats 30% less grain in winter.'},
    houses: {name: 'Houses', cost: [30, 20], say: 'Room for 8 more People, and 2 more for each Market beside them.'},
    library: {name: 'Library', cost: [70, 40], say: 'In this land’s questions, one wrong choice is struck out. +1 Gold for each House beside it.'},
    chapel: {name: 'Chapel', cost: [50, 35], say: '+2% Favor each season, +1% for each House beside it. A plague here takes half as many. Its friars march with your army.'},
    barracks: {name: 'Barracks', cost: [60, 40], war: 1, up: 3, say: 'Trains foot soldiers: Spearmen, and drills for every foot troop. Each level adds a slot to your battle lineup and lets drills go higher.'},
    range: {name: 'Archery Range', cost: [50, 30], war: 1, say: 'Trains Crossbowmen, and drills for every bow.'},
    stables: {name: 'Stables', cost: [80, 40], war: 1, say: 'Trains Knights.'},
    watchtower: {name: 'Watchtower', cost: [40, 40], war: 1, say: 'Sees raiders coming: you start a raid on this province with 40 more orders, 60 if it stands on the hills.'},
    siege: {name: 'Siege Workshop', cost: [90, 60], war: 1, say: 'Builds the Ballista. It must stand beside a Lumber camp or a Mine, and needs a Watchtower somewhere in the kingdom.'}};
  // a building that can't go on this tile says why
  function cant(L, kind, t){
    const P = prov(L);
    if (kind === 'watchtower' && !['hills', 'meadow', 'plains', 'forest', 'marsh'].includes(t.ter)) return 'Not on this ground.';
    if (kind === 'siege'){ if (!t.nb.some(j => P.t[j] && (P.t[j].imp === 'lumber' || P.t[j].imp === 'mine'))) return 'Needs a Lumber camp or a Mine beside it.';
      if (!K().lands.some(x => K().prov[x.id] && Object.values(K().prov[x.id].t).some(v => v.b === 'watchtower'))) return 'Needs a Watchtower somewhere in the kingdom first.'; }
    if (BLD[kind].war && kind !== 'watchtower' && Object.values(P.t).some(v => v.b === kind)) return 'This province already has one.';
    return '';
  }
  const GOV = {Aldric: '+3% Favor every season.', Coin: '+25% Gold from the province.',
    Maren: 'Strikes out one more wrong choice in this land’s questions.',
    Vex: 'Sees trouble coming: plague and famine take half as many here.', Hesta: 'Every project here needs one step less labor.'};
  const GOVSAY = {Aldric: '“The people here will hear your name often. I’ll make sure it’s said kindly.”', Coin: '“Leave the accounts to me. Every coin, Your Majesty.”',
    Maren: '“Give me the questions before the masons see them. I’ll cross out what’s plainly wrong.”', Vex: '“Nothing happens there that I won’t hear about first.”', Hesta: '“I know this valley. My crews will waste less time here.”'};
  const esc2 = x => esc(String(x));
  const K = () => KG.K, S = () => KG.S;
  let mood = null;

  /* ---- saving: the new parts of the realm ---- */
  function migrate(){
    const k = K(); if (!k) return;
    if (k.stone == null) k.stone = 40; if (k.grain == null) k.grain = 60;
    k.prov = k.prov || {}; k.govs = k.govs || {};
    k.lands.forEach(L => { if (KG.claimed(L)) prov(L); });
  }
  const prov = L => K().prov[L.id] || (K().prov[L.id] = {pop: 16, t: {}, proj: null, v: 2});
  KG.on.start.push(migrate);
  KG.mood = s => s === 'prov' ? 'prov' : s === 'site' ? 'build' : null;
  KG.on.bar.push(() => !K() || K().stone == null ? '' : `<span class="kg-chip"><i class="kg-stone"></i><b>${K().stone}</b> Stone</span><span class="kg-chip"><i class="kg-grain"></i><b>${K().grain}</b> Grain</span>`);

  /* ---- a province's valley: about 60 hexes around the town hall, each valley its own shape ---- */
  const cache = {};
  const RAD = 6, OLD = 4, AIM = 60;
  // the order tiles were numbered in when every valley was the same hexagon (radius 4): saved buildings used these numbers
  const oldQR = []; for (let q = -OLD; q <= OLD; q++) for (let rr = Math.max(-OLD, -q - OLD); rr <= Math.min(OLD, -q + OLD); rr++) oldQR.push(q + ',' + rr);
  // a valley's outline: a wobbling radius around the town (stretched one way, with a few bays and lobes), widened until it
  // holds about AIM tiles, with no holes and nothing cut off from the town
  function outline(L, keep){
    const li = K().lands.indexOf(L), r = KG.rng(K().seed * 13 + li * 7919 + 11), all = [];
    for (let q = -RAD; q <= RAD; q++) for (let rr = Math.max(-RAD, -q - RAD); rr <= Math.min(RAD, -q + RAD); rr++) all.push([q, rr]);
    const wav = [[2, .12 + r() * .2, r() * 7], [3, r() * .16, r() * 7], [5, r() * .1, r() * 7], [1, r() * .12, r() * 7]];
    const shape = ([q, rr]) => { const x = 1.5 * q, y = SQ3 * (rr + q / 2), d = Math.hypot(x, y) / SQ3, th = Math.atan2(y, x);
      return d / wav.reduce((m, [n, a, p]) => m + a * Math.cos(n * th + p), 1); };
    const ring = ([q, rr]) => Math.max(Math.abs(q), Math.abs(rr), Math.abs(q + rr));
    const sizes = all.map(shape), ord = sizes.slice().sort((a, b) => a - b), cut = ord[Math.min(AIM, ord.length) - 1];
    const inn = new Set(all.filter((c, i) => sizes[i] <= cut || ring(c) <= 1 || keep.has(c.join(','))).map(c => c.join(',')));
    const N = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]], key = (q, rr) => q + ',' + rr;
    // fill holes: whatever outside the shape can't reach the grid's rim is a hole
    const out = new Set(), st = all.filter(c => ring(c) === RAD && !inn.has(c.join(','))).map(c => c.join(','));
    st.forEach(k => out.add(k));
    while (st.length){ const [q, rr] = st.pop().split(',').map(Number); N.forEach(([a, b]) => { const k = key(q + a, rr + b); if (!inn.has(k) && !out.has(k) && all.some(c => c[0] === q + a && c[1] === rr + b)){ out.add(k); st.push(k); } }); }
    all.forEach(c => { const k = c.join(','); if (!out.has(k)) inn.add(k); });
    // keep only what joins up with the town
    const seen = new Set(['0,0']), fr = ['0,0'];
    while (fr.length){ const [q, rr] = fr.pop().split(',').map(Number); N.forEach(([a, b]) => { const k = key(q + a, rr + b); if (inn.has(k) && !seen.has(k)){ seen.add(k); fr.push(k); } }); }
    return all.filter(c => seen.has(c.join(',')));
  }
  function valley(L){
    if (cache[L.id]) return cache[L.id];
    const li = K().lands.indexOf(L), r = KG.rng(K().seed * 7 + li * 977 + 3), tiles = [], at = {}, P = K().prov && K().prov[L.id];
    // a province saved when every valley was a hexagon: its buildings move to the same spot of the new valley by position
    if (P && !P.v){
      const re = i => oldQR[i] || null, t2 = {};
      Object.keys(P.t).forEach(i => { const k = re(+i); if (k) t2[k] = P.t[i]; });
      P.t = t2; if (P.proj) P.proj.t = re(P.proj.t); P.v = 'qr'; }
    const keep = new Set(P && P.v === 'qr' ? [...Object.keys(P.t), P.proj && P.proj.t].filter(Boolean) : P && P.extra || []);
    outline(L, keep).forEach(([q, rr]) => {
      const ring = Math.max(Math.abs(q), Math.abs(rr), Math.abs(q + rr)), x = HS * 1.5 * q, y = HS * SQ3 * (rr + q / 2) * KG.SQY;
      const t = {i: tiles.length, q, r: rr, ring, x, y, ter: 'meadow'}; tiles.push(t); at[q + ',' + rr] = t; });
    // the saved spots are numbered again by the new valley's tiles; the tiles kept for them are remembered, so it stays the same
    if (P && P.v === 'qr'){
      const t2 = {}; Object.keys(P.t).forEach(k => { if (at[k]) t2[at[k].i] = P.t[k]; }); P.t = t2;
      if (P.proj) P.proj.t = P.proj.t && at[P.proj.t] ? at[P.proj.t].i : null; if (P.proj && P.proj.t == null) P.proj = null;
      P.extra = [...keep]; P.v = 2; KG.save(); }
    const nb = t => [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]].map(([a, b]) => at[(t.q + a) + ',' + (t.r + b)]).filter(Boolean);
    tiles.forEach(t => { t.nb = nb(t).map(x => x.i); t.edge = t.nb.length < 6; });
    const edge = tiles.filter(t => t.edge && t.ring >= 2), pick = a => a[Math.floor(r() * a.length)], dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    // a mountain spur on one side
    const mt = pick(edge); mt.ter = 'mount';
    nb(mt).forEach(x => { if (x.ring >= 2){ x.ter = r() < .55 ? 'mount' : 'hills'; nb(x).forEach(y => { if (y.ring >= 3 && y.ter === 'meadow' && r() < .4) y.ter = 'hills'; }); } });
    // water on the far side: a coast of sea in about half the valleys, a lake in the rest
    const far = edge.filter(t => dist(t, mt) > HS * 9), wt = pick(far.length ? far : edge), coast = r() < .5;
    if (coast){ edge.filter(t => dist(t, wt) < HS * 3.2).forEach(t => { t.ter = 'sea'; }); }
    else { wt.ter = 'lake'; nb(wt).forEach(x => { if (x.ring >= 3 && r() < .5) x.ter = r() < .6 ? 'lake' : 'marsh'; }); }
    tiles.forEach(t => { if (t.ter !== 'meadow' || t.ring === 0) return; const v = r();
      t.ter = t.ring === 1 ? (v < .45 ? 'meadow' : v < .7 ? 'plains' : v < .9 ? 'forest' : 'hills')
        : (v < .26 ? 'meadow' : v < .44 ? 'plains' : v < .7 ? 'forest' : v < .86 ? 'hills' : 'marsh'); });
    at['0,0'].ter = 'town';
    // the river: from the mountains, past the town, down to the water. Its tiles are water; the land beside it gains
    let cur = nb(mt).find(x => x.ter !== 'mount') || mt, path = [];
    for (let s = 0; s < 18 && cur; s++){
      path.push(cur); if (s > 2 && (cur.ter === 'lake' || cur.ter === 'sea' || cur.edge)) break;
      const goal = s < 3 ? at['0,0'] : wt, opts = nb(cur).filter(x => !path.includes(x) && x.ter !== 'mount' && x.ter !== 'town' && x.ring > 1);
      if (!opts.length) break;
      opts.sort((a, b) => dist(a, goal) - dist(b, goal));
      cur = r() < .78 ? opts[0] : opts[Math.min(1, opts.length - 1)];
    }
    path.forEach(t => { if (!['lake', 'sea', 'mount'].includes(t.ter)) t.ter = 'river'; });
    tiles.forEach(t => { t.byRiver = t.ter !== 'river' && t.nb.some(j => tiles[j].ter === 'river'); });
    // silver and marble in the hills, one or two of them
    const hills = tiles.filter(t => t.ter === 'hills' && t.ring >= 2);
    [0, 1].slice(0, hills.length > 4 ? 2 : 1).forEach(k => { const h = hills.splice(Math.floor(r() * hills.length), 1)[0]; if (h) h.spec = k ? 'marble' : 'silver'; });
    // each place of the land holds a wedge of the outer rings
    const n = L.areas.length, rot = r() * Math.PI * 2;
    tiles.forEach(t => { t.area = t.ring <= 1 ? -1 : Math.floor((((Math.atan2(t.y, t.x) + rot) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI)) / (2 * Math.PI) * n) % n; });
    return (cache[L.id] = {tiles, path});
  }
  KG.on.start.push(() => { Object.keys(cache).forEach(k => delete cache[k]); });

  /* ---- yields ---- */
  const owned = (L, t) => t.area < 0 || KG.mOf(L.areas[t.area].qs) >= 60;
  const sumY = (a, b, k = 1) => { a.g += (b.g || 0) * k; a.s += (b.s || 0) * k; a.f += (b.f || 0) * k; return a; };
  function tileY(t, st){
    if (st && st.ruin) return {g: 0, s: 0, f: 0};                         // burned: nothing grows until it's rebuilt
    const y = sumY({g: 0, s: 0, f: 0}, TER[t.ter]);
    if (st && st.imp){ const I = IMP[st.imp]; sumY(y, (I.addOn && I.addOn[t.ter]) || I.add, st.lv);
      if (st.imp === 'farm' && t.byRiver) y.f += 1; if (st.imp === 'mine' && t.spec) sumY(y, SPEC[t.spec].add); }
    return y;
  }
  const bAt = (V, P, i) => P.t[i] && P.t[i].b;
  // what a building gives standing on tile t (whether or not it is there yet)
  function bldY(L, kind, t){
    const V = valley(L), P = prov(L), nbB = b => t.nb.filter(j => bAt(V, P, j) === b).length, y = {g: 0, s: 0, f: 0, cap: 0, fav: 0};
    if (kind === 'market'){ y.g = 2 + nbB('houses') + (t.byRiver ? 2 : 0); }
    if (kind === 'granary') y.f = t.nb.filter(j => P.t[j] && P.t[j].imp === 'farm').length;
    if (kind === 'houses') y.cap = 8 + 2 * nbB('market');
    if (kind === 'library') y.g = nbB('houses');
    if (kind === 'chapel') y.fav = 2 + nbB('houses');
    return y;
  }
  const has = (L, kind) => Object.values(prov(L).t).some(x => x.b === kind);
  const cap = L => 24 + valley(L).tiles.reduce((s, t) => s + (bAt(0, prov(L), t.i) === 'houses' ? bldY(L, 'houses', t).cap : 0), 0);
  const workers = L => Math.max(1, Math.floor(prov(L).pop / 4));
  // the tiles your workers farm: the best ones you own, buildings and the town hall aside
  function worked(L){
    const V = valley(L), P = prov(L), val = t => { const y = tileY(t, P.t[t.i]); return y.g * 1.1 + y.s + y.f * (K().grain < 40 ? 1.6 : 1); };
    return V.tiles.filter(t => t.ring > 0 && owned(L, t) && !(P.t[t.i] && (P.t[t.i].b || P.t[t.i].ruin)) && !(P.proj && P.proj.t === t.i && P.proj.b))
      .sort((a, b) => val(b) - val(a)).slice(0, workers(L)).map(t => t.i);
  }
  // a province's harvest for one season
  function harvest(L, winter){
    const V = valley(L), P = prov(L), y = {g: 0, s: 0, f: 0, fav: 0};
    sumY(y, TER.town);
    worked(L).forEach(i => sumY(y, tileY(V.tiles[i], P.t[i])));
    V.tiles.forEach(t => { const b = bAt(V, P, t.i); if (b){ const by = bldY(L, b, t); sumY(y, by); y.fav += by.fav; } });
    if (winter) y.f = Math.floor(y.f / 2);
    if (K().govs.Coin === L.id) y.g = Math.round(y.g * 1.25);
    if (K().govs.Aldric === L.id) y.fav += 3;
    return y;
  }
  // grain the People eat in a season: 1 for every 4, twice that in winter (a Granary spares 30% of winter's)
  const eats = (L, winter) => Math.ceil(prov(L).pop / 4 * (winter ? 2 * (has(L, 'granary') ? .7 : 1) : 1));
  const provinces = () => K().lands.filter(L => KG.claimed(L));

  /* ---- the season turns (called from the council's end) ---- */
  KG.on.season.push((news, was) => {
    const k = K(); migrate();
    const tot = {g: 0, s: 0, f: 0, fav: 0}, winter = was === 3;
    provinces().forEach(L => { const y = harvest(L, winter); sumY(tot, y); tot.fav += y.fav; });
    k.gold += tot.g; k.stone += tot.s; k.grain += tot.f; k.favor = Math.min(100, k.favor + tot.fav);
    const lines = [];
    // the People eat, and grow when there is grain to spare and room for them
    let need = 0; provinces().forEach(L => need += eats(L, winter));
    if (k.grain >= need){ k.grain -= need;
      // newcomers settle only while next season's harvest and the stores can feed them too (twice over if winter comes next)
      let grew = 0; const nextW = was === 2, feeds = () => { let n = 0; provinces().forEach(L => n += eats(L, nextW)); return n <= k.grain + tot.f; };
      if (k.grain >= 10) provinces().forEach(L => { const P = prov(L), g = Math.min(cap(L) - P.pop, 2 + Math.min(2, Math.floor(k.grain / 60)) + (has(L, 'chapel') ? 1 : 0));
        for (let n = 0; n < g; n++){ P.pop++; if (!feeds()){ P.pop--; break; } grew++; } });
      lines.push(winter ? `<li class="kg-n-seen"><b>Winter is over.</b> Your people ate ${need} Grain and came through it${grew ? `, and ${grew} more settled in the towns` : ''}.</li>`
        : grew ? `<li class="kg-n-claim"><b>The towns grow.</b> Your people ate ${need} Grain, and ${grew} more People settled in your provinces.</li>` : ''); }
    else { const short = need - k.grain; k.grain = 0; let lost = 0;
      provinces().forEach(L => { const P = prov(L), share = Math.ceil(short / 2 / provinces().length * (k.govs.Vex === L.id ? .5 : 1)), l = Math.min(P.pop - 8, Math.ceil(P.pop * .12), share); if (l > 0){ P.pop -= l; lost += l; } });
      lines.push(`<li class="kg-n-lost"><b>Famine.</b> The granaries ran ${short} Grain short${winter ? ' this winter' : ''}, and ${lost} People left to find food elsewhere.</li>`); }
    // a chance of something happening somewhere
    const ps = provinces();
    if (ps.length && !k.ev && Math.random() < .4){
      const L = ps[Math.floor(Math.random() * ps.length)], kinds = ['merchant', 'merchant', 'wedding', 'wedding', 'comet', 'comet', 'plague'], kind = kinds[Math.floor(Math.random() * kinds.length)];
      if (kind === 'plague'){ const P = prov(L), cut = Math.ceil(P.pop * .1 * (has(L, 'chapel') ? .5 : 1) * (k.govs.Vex === L.id ? .5 : 1)), l = Math.min(cut, P.pop - 8);
        if (l > 0){ P.pop -= l; lines.push(`<li class="kg-n-lost"><b>Plague in ${esc2(L.name)}.</b> ${l} People were lost${has(L, 'chapel') ? ' (the Chapel’s sisters saved many)' : ''}.</li>`); k.ev = {kind, lid: L.id, lost: l}; } }
      else { k.ev = {kind, lid: L.id}; lines.push(`<li class="kg-n-seen"><b>Word from ${esc2(L.name)}.</b> ${{merchant: 'A merchant has come with stone to sell.', wedding: 'A great wedding is to be held.', comet: 'A comet hangs over the valley.'}[kind]} It waits for you on the map.</li>`); }
    }
    KG.save();
    if (!ps.length) return '';
    return `<div class="kg-harv"><small class="kg-kick">From your provinces</small><div><span><i class="kg-gold"></i>+${tot.g} Gold</span><span><i class="kg-stone"></i>+${tot.s} Stone</span><span><i class="kg-grain"></i>+${tot.f} Grain${winter ? ' (winter)' : ''}</span>${tot.fav ? `<span><i class="kg-fav"></i>+${tot.fav}% Favor</span>` : ''}</div>${lines.filter(Boolean).length ? `<ul class="kg-news">${lines.join('')}</ul>` : ''}</div>`;
  });

  /* ---- the map: a way into each province, and events waiting ---- */
  KG.on.panel.push((L, st) => {
    if (st === 'fog') return '';
    if (!KG.claimed(L)) return `<p class="kg-note">Win this land at 60% mastery and you can build here.</p>`;
    migrate(); const P = prov(L), gv = Object.keys(K().govs).find(n => K().govs[n] === L.id);
    return `<div class="kg-provmini"><span><b>${P.pop}</b> People</span><span><b>${Object.keys(P.t).length}</b> built</span>${gv ? `<span>${KG.face(gv, 22)} ${KG.TITLE[gv].split(' ')[1]}</span>` : ''}${P.proj ? '<span class="kg-pm-site">Building</span>' : ''}</div>
      <button class="kg-btn kg-visit" data-kg="pv" data-l="${K().lands.indexOf(L)}">Visit the province</button>`;
  });
  KG.on.map.push(() => { if (K().ev) eventModal(); });

  /* ---- drawing a tile ---- */
  // the painted map art (assets/kingdom/map): tiles drawn in a raised view, one column step (1.5 HS) to 258 px of art
  const PX = 1.5 * HS / 258, A = p => 'map/' + p;
  const corners = (x, y, s) => [0, 1, 2, 3, 4, 5].map(i => [x + s * Math.cos(i * Math.PI / 3), y + s * Math.sin(i * Math.PI / 3) * KG.SQY]);
  const poly = pts => pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
  const TILEART = {meadow: 'grassland', plains: 'plains', river: 'river', sea: 'sea', forest: 'forest', hills: 'hills', mount: 'mountain', lake: 'lake', marsh: 'marsh', town: 'townhall'};
  // one scale for every level of an improvement, so level 3 is the biggest and still fits its tile
  const IMPART = {farm: ['farm', .68], mine: ['mine', .8], lumber: ['lumber', .69], fish: ['fishery', .72]};
  const at = (p, t, dx, dy, k, o) => KG.spr(p, t.x + dx * PX, t.y + dy * PX, null, {...(o || {}), w: KG.ASZ(p)[0] * k * PX});
  // a painted building if its file is in, otherwise the drawn stand-in (Part 3's war buildings and ruins wait for their art)
  const HASART = p => typeof KGA !== 'undefined' && !!KGA.size[p];
  const bArt = st => st.ruin ? 'buildings/ruins' : st.b === 'barracks' ? 'buildings/barracks-' + Math.min(3, st.lv || 1) : 'buildings/' + st.b;
  function piece(t, st, ghost){
    const o = ghost ? {st: 'opacity:.55'} : {};
    if (st.imp){ const [n, k] = IMPART[st.imp]; return at(A(`improvements/${n}-${st.lv}`), t, 0, 62, k, o); }
    if (st.b || st.ruin){ const p = A(bArt(st)); if (HASART(p)) return at(p, t, 0, 60, Math.min(1, 290 / KG.ASZ(p)[0]), o);
      return `<g transform="translate(${t.x} ${t.y}) scale(1.5) translate(${-t.x} ${-t.y})">${standIn(t, st, ghost)}</g>`; }
    return '';
  }
  function standIn(t, st, ghost){
    const x = t.x, y = t.y + 6, op = ghost ? ' opacity=".55"' : '', wall = '#ead9b0', ol = '#4a3a24';
    if (st.ruin) return `<g${op}><path d="M${x - 26} ${y + 10} l8 -14 l10 6 l8 -12 l12 10 l12 -4 l4 14z" fill="#4a3e36" stroke="#2a2018" stroke-width="1.6"/><path d="M${x - 14} ${y - 2} l10 -22 M${x + 6} ${y - 4} l-4 -20 M${x + 16} ${y} l6 -16" stroke="#2a1e16" stroke-width="3.5" stroke-linecap="round"/><path d="M${x - 2} ${y - 30} q-8 -10 2 -18 q8 -8 0 -16" fill="none" stroke="#8a8a8a" stroke-width="3" opacity=".55" stroke-linecap="round"/></g>`;
    if (st.b === 'barracks') return `<g${op}><rect x="${x - 28}" y="${y - 12}" width="56" height="22" fill="#b89a6a" stroke="${ol}" stroke-width="1.8"/><path d="M${x - 32} ${y - 12} L${x - 22} ${y - 26} H${x + 22} L${x + 32} ${y - 12}Z" fill="#6a4a2a" stroke="${ol}" stroke-width="1.8" stroke-linejoin="round"/><path d="M${x - 6} ${y + 10} v-12 h12 v12" fill="#3a2a1a"/><path d="M${x + 18} ${y - 26} v-16" stroke="${ol}" stroke-width="2"/><path d="M${x + 19} ${y - 42} h12 l-3 4 l3 4 h-12z" fill="#a8322d" stroke="${ol}" stroke-width="1.2"/>${(st.lv || 1) > 1 ? `<path d="M${x - 22} ${y + 10} v-14 M${x - 16} ${y + 10} v-14" stroke="#8a8f9a" stroke-width="2"/>` : ''}${(st.lv || 1) > 2 ? `<rect x="${x - 40}" y="${y - 20}" width="10" height="30" fill="#c8b48a" stroke="${ol}" stroke-width="1.6"/>` : ''}</g>`;
    if (st.b === 'range') return `<g${op}><path d="M${x - 28} ${y + 8} h40" stroke="#8a6a3a" stroke-width="3"/><circle cx="${x + 20}" cy="${y - 6}" r="12" fill="#f3e7c9" stroke="${ol}" stroke-width="1.8"/><circle cx="${x + 20}" cy="${y - 6}" r="7" fill="#c2543a"/><circle cx="${x + 20}" cy="${y - 6}" r="2.5" fill="#f3e7c9"/><path d="M${x + 20} ${y + 6} v8" stroke="#6a4a2a" stroke-width="3"/><path d="M${x - 24} ${y - 2} l30 -4" stroke="#5a3a1a" stroke-width="1.6"/><path d="M${x - 28} ${y - 20} q-8 12 0 24" fill="none" stroke="#6a4a2a" stroke-width="2.4"/></g>`;
    if (st.b === 'stables') return `<g${op}><rect x="${x - 28}" y="${y - 10}" width="56" height="20" fill="#c89a62" stroke="${ol}" stroke-width="1.8"/><path d="M${x - 32} ${y - 10} Q${x} ${y - 30} ${x + 32} ${y - 10}Z" fill="#8a5a2a" stroke="${ol}" stroke-width="1.8"/>${[-16, 0, 16].map(a => `<path d="M${x + a - 5} ${y + 10} v-10 h10 v10" fill="#4a3018"/>`).join('')}<path d="M${x + 30} ${y + 10} h10 M${x + 30} ${y + 3} h10" stroke="#8a6a3a" stroke-width="2"/></g>`;
    if (st.b === 'watchtower') return `<g${op}><path d="M${x - 10} ${y + 10} L${x - 7} ${y - 34} H${x + 7} L${x + 10} ${y + 10}Z" fill="#c8bca0" stroke="${ol}" stroke-width="1.8"/><path d="M${x - 14} ${y - 34} h28 v-8 h-28z" fill="#d6cab0" stroke="${ol}" stroke-width="1.8"/>${[-14, -4, 6].map(a => `<rect x="${x + a}" y="${y - 48}" width="6" height="6" fill="#d6cab0" stroke="${ol}" stroke-width="1.4"/>`).join('')}<rect x="${x - 3}" y="${y - 24}" width="6" height="8" fill="#3a2a1a"/></g>`;
    if (st.b === 'siege') return `<g${op}><rect x="${x - 26}" y="${y - 8}" width="40" height="18" fill="#a8743f" stroke="${ol}" stroke-width="1.8"/><path d="M${x - 30} ${y - 8} l8 -12 h32 l8 12z" fill="#6a4a2a" stroke="${ol}" stroke-width="1.8"/><path d="M${x + 8} ${y + 10} L${x + 28} ${y - 22}" stroke="#5a3a1a" stroke-width="3"/><circle cx="${x + 18}" cy="${y + 12}" r="5" fill="#6a4a2a" stroke="${ol}" stroke-width="1.4"/><circle cx="${x + 30}" cy="${y + 12}" r="5" fill="#6a4a2a" stroke="${ol}" stroke-width="1.4"/></g>`;
    return '';
  }
  // the town hall grows with the province: a hall, a stone keep once the land flourishes, a palace once it is built up
  const hallArt = L => KG.developed(L) && Object.values(prov(L).t).filter(x => x.b).length >= 4 ? 'townhall-3-palace' : KG.developed(L) ? 'townhall-2-keep' : 'townhall-1-hall';
  const hall = (t, L) => at(A('buildings/' + hallArt(L)), t, 0, 62, .85);
  // workers: one in the fields with a pitchfork on each worked farm, one carrying the harvest on the other worked tiles
  // a project under way: scaffolding over the tile and Hesta's builders, one with stone and one with planks
  const scaffold = (t, pr) => at(A('overlays/scaffolding'), t, 0, 66, .78);
  const deposit = t => t.spec ? at(A('overlays/deposit-' + t.spec), t, 70, 70, .46) : '';

  function yieldsSvg(L){
    const V = valley(L), P = prov(L), o = [];
    V.tiles.forEach(t => { if (t.ter === 'town') return; const st = P.t[t.i], y = st && st.b ? bldY(L, st.b, t) : tileY(t, st), bits = [['g', 'gold'], ['s', 'stone'], ['f', 'grain']].filter(([k]) => y[k]);
      o.push(`<g pointer-events="none" class="kg-yv"><rect x="${t.x - 9 - bits.length * 13}" y="${t.y - 13}" width="${18 + bits.length * 26}" height="26" rx="13" fill="#fbf3dc" stroke="#8a6512" stroke-width="1.6" opacity=".95"/>${bits.map(([k, ic], j) => `${KG.spr('icons/icon-' + ic, t.x - bits.length * 13 + 4 + j * 26, t.y + 7, 14)}<text x="${t.x - bits.length * 13 + 13 + j * 26}" y="${t.y + 5}" class="kg-yt">${y[k]}</text>`).join('')}${!bits.length ? `<text x="${t.x}" y="${t.y + 5}" text-anchor="middle" class="kg-yt">${y.cap ? '+' + y.cap : y.fav ? y.fav + '%' : '—'}</text>` : ''}</g>`); });
    return o.join('');
  }
  const selGlow = (L, sel) => { if (sel == null) return ''; const t = valley(L).tiles[sel], pts = poly(corners(t.x, t.y, HS - 2));
    return `<polygon points="${pts}" fill="#ffe08a" opacity=".22"/><polygon points="${pts}" fill="none" stroke="#fff3c4" stroke-width="4"/>`; };
  // the side panel and the footer, redrawn without touching the valley
  function soft(){ const V = KG.V, L = K().lands[V.sel], side = S().querySelector('.kg-pvside'), ft = S().querySelector('.kg-pvfoot'); if (!side || !ft) return draw();
    side.innerHTML = V.tile != null ? tilePanel(L, V.tile) : overview(L); ft.innerHTML = foot(L); }
  // picking a tile only changes the glow and the side panel: the valley (and everyone working in it) carries on
  function pick(i){
    const V = KG.V, L = K().lands[V.sel], g = S().querySelector('#kgPvSel'), side = S().querySelector('.kg-pvside');
    V.tile = i < 0 ? null : i; if (!g || !side) return draw();
    g.innerHTML = selGlow(L, V.tile); side.innerHTML = V.tile != null ? tilePanel(L, V.tile) : overview(L); side.scrollTop = 0;
  }

  /* ---- the villagers: people at work on the worked tiles and the buildings, and townsfolk walking about the valley ---- */
  // frames per villager (files villagers/<n>/<n>-<action>-<k>); the walk loops, the work loops (some hold their last frame)
  const VIL = {farmer: ['walk', 4, 'fork', 4], carrier: ['walk', 2, 'setdown', 4], builder: ['walk', 2, 'hammer', 4], townsman: ['walk', 4, 'haggle', 4],
    townswoman: ['walk', 4, null, 0], fisher: ['walk', 4, 'cast', 4], miner: ['walk', 4, 'swing', 4], woodcutter: ['walk', 4, 'chop', 4],
    friar: ['walk', 4, 'bless', 4], scholar: ['walk', 4, 'study', 4], child: ['walk', 4, 'kick', 4]};
  const HOLD = {setdown: 1200, chop: 1100, swing: 500, kick: 700};          // a beat longer on the last frame (and hides the woodcutter's stump jump)
  const FR = (n, act, k) => `villagers/${n}/${n}-${act}-${k}`;
  const VSC = 40 / 523;                                                      // an adult is 523 px head to feet in the art: 40 units here, about a third of a tile
  const workerOf = (t, st) => { const imp = st && st.imp;
    if (imp === 'mine' || (!imp && (t.ter === 'hills' || t.ter === 'mount'))) return 'miner';
    if (imp === 'lumber' || (!imp && t.ter === 'forest')) return 'woodcutter';
    if (imp === 'fish' || (!imp && ['lake', 'sea', 'river', 'marsh'].includes(t.ter))) return 'fisher';
    return 'farmer'; };
  const BLDFOLK = {market: 'townsman', chapel: 'friar', library: 'scholar', houses: 'child', granary: 'carrier'};
  const FOLK = {};                                                           // per land: the actors, kept across redraws
  let folkRaf = 0;
  function folk(L){
    const V = valley(L), P = prov(L), w = worked(L), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const sig = [w.join(','), Object.entries(P.t).map(([i, x]) => i + (x.b || x.imp)).join(','), P.proj ? P.proj.t : '', Math.min(5, 1 + Math.floor(P.pop / 10))].join('|');
    let F = FOLK[L.id];
    if (!F || F.sig !== sig){
      const old = F ? F.a : [], r = Math.random, town = V.tiles.find(t => t.ter === 'town'), a = [];
      const spot = (t, dx, dy) => ({x: t.x + dx, y: t.y + dy});
      // at work, one on each worked tile and each building that has its own villager
      w.forEach(i => { const t = V.tiles[i]; a.push({n: workerOf(t, P.t[i]), work: 1, tile: i, ...spot(t, 18, 22), flip: r() < .5}); });
      Object.entries(P.t).forEach(([i, x]) => { const n = x.b && BLDFOLK[x.b]; if (n && n !== 'carrier') a.push({n, work: 1, tile: +i, ...spot(V.tiles[i], -26, 26), flip: r() < .5}); });
      if (P.proj){ const t = V.tiles[P.proj.t]; a.push({n: 'builder', work: 1, tile: t.i, ...spot(t, -34, 32), flip: false}); }
      // walking about: townsfolk and a carrier between the town and the land you own
      const walkers = ['townswoman', 'carrier', 'townsman', 'child', 'townswoman', has(L, 'chapel') ? 'friar' : 'carrier'].slice(0, Math.min(5, 1 + Math.floor(P.pop / 10)));
      walkers.forEach((n, k) => a.push({n, walk: 1, tile: town.i, ...spot(town, (r() - .5) * 60, 24 + r() * 14), wait: 300 + k * 700}));
      // villagers who were already there keep where they are and what they were doing
      a.forEach(x => { const o = old.find(y => y.n === x.n && y.work === x.work && y.tile === x.tile && !y.taken); if (o){ o.taken = 1; Object.assign(x, {x: o.x, y: o.y, path: o.path, wait: o.wait, act: o.act, f: o.f, ft: o.ft, flip: o.flip}); } });
      F = FOLK[L.id] = {sig, a}; }
    F.a.forEach(x => { delete x.el; delete x.taken; x.f = x.f || 0; x.ft = x.ft || 0; });
    const g = S().querySelector('#kgPvFolk'); if (!g) return;
    // preload every frame in use, so swapping a frame never flickers
    new Set(F.a.map(x => x.n)).forEach(n => { const [wa, wn, ac, an] = VIL[n]; for (let k = 1; k <= Math.max(wn, an); k++){ if (k <= wn) new Image().src = KG.ART(FR(n, wa, k)); if (ac && k <= an) new Image().src = KG.ART(FR(n, ac, k)); } });
    F.L = L; F.still = still; g.innerHTML = ''; F.a.forEach(x => { x.el = document.createElementNS('http://www.w3.org/2000/svg', 'g'); x.el.innerHTML = '<image preserveAspectRatio="none"/>'; g.appendChild(x.el); paint(x); });
    cancelAnimationFrame(folkRaf); let last = performance.now(), sortT = 0;
    const tick = now => {
      if (!g.isConnected || KG.V.screen !== 'prov' || FOLK[L.id] !== F) return;
      const dt = Math.min(100, now - last); last = now;
      if (!F.still && !document.hidden){ F.a.forEach(x => step(x, dt, V, L)); sortT -= dt; if (sortT <= 0){ sortT = 400; F.a.slice().sort((p, q) => p.y - q.y).forEach(x => g.appendChild(x.el)); } }
      folkRaf = requestAnimationFrame(tick); };
    folkRaf = requestAnimationFrame(tick);
  }
  // what a villager shows now: which frame, where, which way they face, and a little bob on the walk's passing steps
  function paint(x){
    const [wa, wn, ac, an] = VIL[x.n], working = x.work || x.act, act = working && ac ? ac : wa, k = (working && ac ? x.f % an : x.f % wn) + 1, p = FR(x.n, act, k), sz = KG.ASZ(p) || [400, 530];
    const w = sz[0] * VSC, h = sz[1] * VSC, bob = !working && k % 2 === 0 ? -3 * VSC * 4 : 0, img = x.el.firstChild, href = KG.ART(p);
    if (img.getAttribute('href') !== href){ img.setAttribute('href', href); img.setAttribute('width', w.toFixed(1)); img.setAttribute('height', h.toFixed(1)); img.setAttribute('x', (-w / 2).toFixed(1)); img.setAttribute('y', (-h).toFixed(1)); }
    x.el.setAttribute('transform', `translate(${x.x.toFixed(1)} ${(x.y + bob).toFixed(1)})${x.flip ? ' scale(-1 1)' : ''}`);
  }
  // the shortest way over land from one tile to another (no mountains or water), as tile numbers
  function route(V, from, to){
    const ok = t => !['mount', 'lake', 'sea'].includes(t.ter), prev = {[from]: -1}, q = [from];
    while (q.length){ const i = q.shift(); if (i === to) break; V.tiles[i].nb.forEach(j => { if (prev[j] === undefined && ok(V.tiles[j])){ prev[j] = i; q.push(j); } }); }
    if (prev[to] === undefined) return null; const p = []; for (let i = to; i !== -1; i = prev[i]) p.unshift(i); return p;
  }
  function step(x, dt, V, L){
    const [, wn, ac, an] = VIL[x.n], working = x.work || x.act;
    // frames: walks step every 150 ms, work every 230 ms, holding the last work frame a beat for some
    x.ft += dt; const per = working && ac ? 230 + ((x.f % an) === an - 1 ? (HOLD[ac] || 0) : 0) : (wn === 2 ? 240 : 150);
    if (x.ft >= per){ x.ft = 0; x.f++; if (x.act && ac && x.f >= an * (x.reps || 1)){ x.act = 0; x.f = 0; x.wait = 0; } }
    if (x.walk && !x.act){
      if (!x.path || !x.path.length){
        x.wait -= dt; if (x.wait > 0){ if (x.f % 2) x.f = 0; paint(x); return; }
        // somewhere new: an owned tile you can walk to, or back to town
        const town = V.tiles.find(t => t.ter === 'town'), here = V.tiles.reduce((b, t) => Math.hypot(t.x - x.x, t.y - x.y) < Math.hypot(b.x - x.x, b.y - x.y) ? t : b);
        const land = V.tiles.filter(t => t !== here && t.ring <= 3 && !['mount', 'lake', 'sea', 'river'].includes(t.ter)), go = here === town || Math.random() < .4 ? land[Math.floor(Math.random() * land.length)] : town;
        const p = go && route(V, here.i, go.i);
        if (!p){ x.wait = 1500; paint(x); return; }
        x.path = p.slice(1).map(i => { const t = V.tiles[i]; return {x: t.x + (Math.random() - .5) * 46, y: t.y + 14 + Math.random() * 22}; });
        if (!x.path.length){ x.wait = 1200; paint(x); return; } }
      const to = x.path[0], dx = to.x - x.x, dy = to.y - x.y, d = Math.hypot(dx, dy), v = 34 * dt / 1000;
      if (Math.abs(dx) > 1) x.flip = dx < 0;
      if (d <= v){ x.x = to.x; x.y = to.y; x.path.shift();
        if (!x.path.length){ x.wait = 1500 + Math.random() * 3000; if (ac && x.n !== 'townsman' || x.n === 'townsman' && Math.random() < .6){ x.act = 1; x.f = 0; x.reps = x.n === 'carrier' ? 1 : 2; } } }
      else { x.x += dx / d * v; x.y += dy / d * v; } }
    paint(x);
  }

  function valleySvg(L, sel){
    const V = valley(L), P = prov(L), w = worked(L);
    // the painted valley rim, centred on the hexes so its quiet meadow sits behind them
    const out = [`<image href="${KG.ART('map/valley-edge')}" x="-1100" y="-640" width="2200" height="1229" preserveAspectRatio="none"/>`, `<defs><pattern id="kgPvHatch" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0 V10" stroke="#2a2018" stroke-width="2.6" opacity=".3"/></pattern></defs>`];
    // the tiles, back to front so each row covers the base of the one behind; on each, what stands there
    const order = V.tiles.slice().sort((a, b) => a.y - b.y || a.x - b.x);
    order.forEach(t => out.push(KG.tile(TILEART[t.ter], t.x, t.y, 1.5 * HS)));
    // the land you don't own yet is dimmed and hatched; area borders are dashed lines where one place meets another
    out.push(`<g pointer-events="none">${V.tiles.filter(t => !owned(L, t)).map(t => `<polygon points="${poly(corners(t.x, t.y, HS))}" fill="#2a2018" opacity=".32"/><polygon points="${poly(corners(t.x, t.y, HS))}" fill="url(#kgPvHatch)"/>`).join('')}</g>`);
    const edges = [];
    V.tiles.forEach(t => t.nb.forEach(j => { const u = V.tiles[j]; if (j < t.i || u.area === t.area) return;
      const ty = t.y / KG.SQY, uy = u.y / KG.SQY, mx = (t.x + u.x) / 2, my = (ty + uy) / 2, dx = u.x - t.x, dy = uy - ty, l = Math.hypot(dx, dy), h = HS / 2;
      edges.push(`M${(mx - dy / l * h).toFixed(1)} ${((my + dx / l * h) * KG.SQY).toFixed(1)} L${(mx + dy / l * h).toFixed(1)} ${((my - dx / l * h) * KG.SQY).toFixed(1)}`); }));
    out.push(`<path d="${edges.join(' ')}" stroke="#fbf3dc" stroke-width="2.6" stroke-dasharray="6 5" opacity=".9" pointer-events="none"/>`);
    const things = [];
    order.forEach(t => { const st = P.t[t.i], wi = w.indexOf(t.i);
      let g = t.ter === 'town' ? hall(t, L) : st ? piece(t, st) : '';
      if (!st && t.spec) g += deposit(t);
      if (P.proj && P.proj.t === t.i) g += scaffold(t, P.proj.done / P.proj.need);
      if (g) things.push(`<g pointer-events="none">${g}</g>`); });
    out.push(things.join(''));
    // the selected tile glows (its own layer, so picking a tile doesn't redraw the valley)
    // the villagers: their own layer, filled and moved by the folk loop below, so a redraw never restarts them
    out.push('<g id="kgPvFolk" pointer-events="none"></g>');
    out.push(`<g id="kgPvSel" pointer-events="none">${selGlow(L, sel)}</g>`);
    // the yields view: every tile's harvest at once (its own layer, toggled without redrawing the valley)
    out.push(`<g id="kgPvYields" pointer-events="none">${KG.V.yields ? yieldsSvg(L) : ''}</g>`);
    // place names on their wedges, with how far each is mastered
    L.areas.forEach((a, ai) => { const ts = V.tiles.filter(t => t.area === ai); if (!ts.length) return;
      const far = Math.max(...ts.map(t => t.ring)), outer = ts.filter(t => t.ring >= far - 1), c = (outer.length ? outer : ts), cx = c.reduce((s, t) => s + t.x, 0) / c.length, cy = c.reduce((s, t) => s + t.y, 0) / c.length, m = KG.mOf(a.qs), f = Math.hypot(cx, cy) ? 1.12 : 1;
      out.push(`<g class="kg-pvname" pointer-events="none" transform="translate(${(cx * f).toFixed(0)} ${(cy * f).toFixed(0)})"><text class="kg-pvn" text-anchor="middle">${esc2(a.name)}</text><text class="kg-pvm${m >= 60 ? ' ok' : ''}" y="19" text-anchor="middle">${m >= 60 ? 'yours' : m + '% of 60%'}</text></g>`); });
    // what you click: one hex per tile, on top
    out.push(V.tiles.map(t => `<polygon class="kg-hit" points="${poly(corners(t.x, t.y, HS))}" fill="transparent" data-kg="tile" data-t="${t.i}"/>`).join(''));
    return `<svg class="kg-pvsvg" id="kgPv" viewBox="-460 -330 920 660" preserveAspectRatio="xMidYMid meet" aria-label="The province of ${esc2(L.name)}">${out.join('')}</svg>`;
  }

  /* ---- the province screen ---- */
  function open(li, tile){
    migrate();
    const L = K().lands[li]; if (!L || !KG.claimed(L)) return;
    KG.index();
    KG.V = {screen: 'prov', sel: li, tile: tile != null ? tile : null, yields: KG.V && KG.V.yields};
    draw(); if (K().ev) eventModal();
  }
  function draw(){
    const V = KG.V, L = K().lands[V.sel], P = prov(L), ps = provinces();
    S().innerHTML = `<div class="kg kg-prov">${KG.bar()}<div class="kg-pvbody">${valleySvg(L, V.tile)}
      <div class="kg-pvtitle"><small>Province of</small><b>${esc2(L.name)}</b></div>
      <div class="kg-pvtabs">${ps.map(x => { const j = K().lands.indexOf(x); return `<button class="kg-pvtab${j === V.sel ? ' on' : ''}" data-kg="pv" data-l="${j}">${esc2(x.name)}</button>`; }).join('')}</div>
      <aside class="kg-pvside">${V.tile != null ? tilePanel(L, V.tile) : overview(L)}</aside>
      <div class="kg-pvfoot">${foot(L)}</div></div></div>`;
    fit(); folk(L); if (!draw.bound){ draw.bound = 1; window.addEventListener('resize', () => { if (KG.V && KG.V.screen === 'prov') fit(); }); }
  }
  // the valley fills the screen, centred in the part the panel leaves free
  function fit(){
    const svg = S().querySelector('#kgPv'); if (!svg) return; const b = svg.getBoundingClientRect(); if (!b.width) return;
    const phone = b.width < 760, freeW = phone ? b.width : b.width - 400, freeH = phone ? b.height * .58 - 110 : b.height - 80;
    // this valley's own size: the box round its tiles, with room for the art standing above the top row
    const L = K().lands[KG.V.sel], ts = L ? valley(L).tiles : [], xs = ts.map(t => t.x), ys = ts.map(t => t.y);
    const x0 = Math.min(-400, ...xs) - HS * 1.3, x1 = Math.max(400, ...xs) + HS * 1.3, y0 = Math.min(-260, ...ys) - HS * 1.5, y1 = Math.max(260, ...ys) + HS * 1.9;
    const k = Math.min(freeW / (x1 - x0), freeH / (y1 - y0)), w = b.width / k, h = b.height / k;
    const cx = freeW / 2 / k - (x0 + x1) / 2, cy = (phone ? freeH / 2 + 50 : freeH / 2) / k - (y0 + y1) / 2;
    svg.setAttribute('viewBox', `${(-cx).toFixed(0)} ${(-cy).toFixed(0)} ${w.toFixed(0)} ${h.toFixed(0)}`);
    svg.setAttribute('preserveAspectRatio', 'xMinYMin meet');
  }
  // the footer: what next season will bring, and the way to end it
  function foot(L){
    const winter = K().season === 3, tot = {g: 0, s: 0, f: 0, fav: 0}; let need = 0, grow = 0;
    provinces().forEach(x => { const y = harvest(x, winter); sumY(tot, y); tot.fav += y.fav; need += eats(x, winter); grow += Math.max(0, Math.min(cap(x) - prov(x).pop, 2)); });
    const net = tot.f - need;
    return `<div class="kg-pvnext"><small>${KG.SEASONS[K().season]}’s harvest, kingdom-wide</small><div><span><i class="kg-gold"></i>+${tot.g}</span><span><i class="kg-stone"></i>+${tot.s}</span><span class="${net < 0 && K().grain + net < 0 ? 'kg-short' : ''}"><i class="kg-grain"></i>${net >= 0 ? '+' : ''}${net}<em> after ${need} eaten${winter ? ' (winter)' : ''}</em></span>${tot.fav ? `<span><i class="kg-fav"></i>+${tot.fav}%</span>` : ''}${grow && K().grain + net >= 10 ? `<span>+${grow} People</span>` : ''}</div></div>
      <span class="g-bar-sp"></span>${(KG.on.foot || []).map(f => f(L) || '').join('')}<button class="kg-btn${KG.V.yields ? ' on' : ''}" data-kg="yields">Yields</button><button class="kg-btn" data-kg="map">Back to the map</button><button class="kg-go" data-kg="endss">End the season</button>`;
  }
  const yTxt = y => [y.g && `+${y.g} Gold`, y.s && `+${y.s} Stone`, y.f && `+${y.f} Grain`, y.cap && `room for ${y.cap} People`, y.fav && `+${y.fav}% Favor`].filter(Boolean).join(', ') || 'nothing yet';
  const yIc = y => [y.g && `<span><i class="kg-gold"></i>${y.g}</span>`, y.s && `<span><i class="kg-stone"></i>${y.s}</span>`, y.f && `<span><i class="kg-grain"></i>${y.f}</span>`].filter(Boolean).join('') || '<span>—</span>';
  function overview(L){
    const P = prov(L), h = harvest(L, K().season === 3), gv = Object.keys(K().govs).find(n => K().govs[n] === L.id), li = K().lands.indexOf(L);
    const site = P.proj ? `<div class="kg-site"><div class="kg-who">${KG.face('Hesta', 40)}<div><b>${esc2(projName(P.proj))}</b><small>${P.proj.done} of ${P.proj.need} steps of labor</small></div></div>
      <div class="kg-pips">${Array.from({length: P.proj.need}, (_, i) => `<i class="${i < P.proj.done ? 'on' : ''}"></i>`).join('')}</div>
      <button class="kg-go" data-kg="site">Work the site with Hesta</button></div>` : `<p class="kg-say">${KG.face('Hesta', 34)} <span>“Pick a tile and tell me what you want there. I’ll need gold and stone first, then hands.” <i>Master Builder Hesta</i></span></p>`;
    return `<small class="kg-kick">${KG.SEASONS[K().season]} · Year ${K().year}</small><h2>${esc2(L.name)}</h2>
      <div class="kg-pvstats"><div><small>People</small><b>${P.pop}<em> / ${cap(L)}</em></b></div><div><small>Workers</small><b>${workers(L)}</b></div><div><small>They eat</small><b>${eats(L, K().season === 3)}<em> Grain</em></b></div></div>
      <div class="kg-prev"><small>This season’s harvest${K().season === 3 ? ' (winter: half the grain)' : ''}</small><div>${yIc(h)}</div></div>
      ${site}
      <small class="kg-kick">Governor</small>
      ${gv ? `<div class="kg-govnow">${bust(gv)}<div><b>${KG.TITLE[gv]}</b><i>${GOV[gv]}</i><p>${GOVSAY[gv]}</p></div></div>` : '<p class="kg-note">No one governs here yet. Each advisor can govern one province.</p>'}
      <div class="kg-govs">${Object.keys(GOV).map(n => `<button class="kg-gov${gv === n ? ' on' : ''}" data-kg="gov" data-n="${n}" title="${esc2(GOV[n])}">${bust(n)}<span>${n}</span>${K().govs[n] && K().govs[n] !== L.id ? `<em>in ${esc2((K().lands.find(x => x.id === K().govs[n]) || {}).name || '')}</em>` : ''}</button>`).join('')}</div>
      <span class="g-bar-sp"></span><button class="kg-go kg-council" data-kg="pvcouncil" data-l="${li}">Hold council on ${esc2(L.name)}</button>`;
  }
  // an advisor from the waist up: their full figure from the throne room, cut off about halfway down
  const bust = n => `<span class="kg-bust"><img src="${KG.ART('advisors/' + n.toLowerCase() + '-neutral')}" alt=""></span>`;
  const projName = pr => pr.b ? BLD[pr.b].name + (pr.lv ? ' (level ' + pr.lv + ')' : '') : `${IMP[pr.imp].name}${pr.lv > 1 ? ' (level ' + pr.lv + ')' : ''}`;
  const costOf = (L, c, lv = 1) => [c[0] * lv, c[1] * lv];
  // steps of labor: 2 for an improvement, 3 plus the buildings already standing for a building; Hesta as governor saves one
  const labor = (L, kind) => Math.max(1, (kind === 'imp' ? 2 : 3 + Object.values(prov(L).t).filter(x => x.b).length) - (K().govs.Hesta === L.id ? 1 : 0));
  const afford = c => K().gold >= c[0] && K().stone >= c[1];
  const costTxt = c => `<span class="kg-cost${afford(c) ? '' : ' no'}"><i class="kg-gold"></i>${c[0]}${c[1] ? ` <i class="kg-stone"></i>${c[1]}` : ''}</span>`;
  function tilePanel(L, i){
    const V = valley(L), t = V.tiles[i], P = prov(L), st = P.t[i], T = TER[t.ter], li = K().lands.indexOf(L);
    const head = `<button class="kg-x" data-kg="tile" data-t="-1" aria-label="Close">×</button><small class="kg-kick">${t.area >= 0 ? esc2(L.areas[t.area].name) : 'The town’s own fields'}</small><h2>${t.ter === 'town' ? 'Town hall' : st && st.b ? BLD[st.b].name : st && st.ruin ? 'Ruins' : T.name}${t.byRiver ? '<em class="kg-riv"> by the river</em>' : ''}</h2>${t.spec ? `<p class="kg-spec"><b>${SPEC[t.spec].name}</b> in these hills: a Mine here also gives ${yTxt(SPEC[t.spec].add)}.</p>` : ''}`;
    if (t.ter === 'town') return head + `<p class="kg-txt">The seat of the province. It gives ${yTxt(TER.town)} every season, worked or not.</p><div class="kg-btns"><button class="kg-btn" data-kg="tile" data-t="-1">Back</button></div>`;
    if (!owned(L, t)){ const a = L.areas[t.area], m = KG.mOf(a.qs);
      return head + `<p class="kg-txt">These tiles belong to ${esc2(a.name)}, whose people keep the lore of <b>${esc2(KG.tlabel(a.topic, 60))}</b>. They’re yours once you’ve mastered it to 60%.</p>
        <div class="kg-mb"><div><span>Mastery</span><b>${m}%</b></div><div class="kg-bar2"><i style="width:${m}%"></i><em style="left:60%"></em></div></div>
        <p class="kg-note">Hold council on ${esc2(L.name)} and judge its petitions well. ${esc2(a.name)}’s questions come up there.</p><div class="kg-btns"><button class="kg-btn" data-kg="tile" data-t="-1">Back</button></div>`; }
    const busy = P.proj, here = busy && busy.t === i;
    const w = worked(L).includes(i);
    let body = '';
    if (st && st.b){ const B = BLD[st.b], lv = st.lv || 1;
      body = `<p class="kg-txt">${B.say}</p>${B.war ? '' : `<div class="kg-prev"><small>Here it gives</small><div>${esc2(yTxt(bldY(L, st.b, t)))}</div></div>`}`;
      if (B.up){ body += `<p class="kg-txt"><b>Level ${lv} of ${B.up}.</b></p>`;
        if (lv < B.up && !here){ const c = costOf(L, B.cost, lv + 1); body += `<div class="kg-blist"><button class="kg-bopt" data-kg="build" data-k="up:${st.b}" ${busy || !afford(c) ? 'disabled' : ''}><b>Raise it to level ${lv + 1}</b><small>${labor(L, 'b')} steps of labor.</small>${costTxt(c)}</button></div>`; } }
      if (here) body += `<p class="kg-txt">Hesta’s crew is working here: ${projName(busy)}, ${busy.done} of ${busy.need} steps.</p><div class="kg-btns"><button class="kg-go" data-kg="site">Work the site</button></div>`;
      body += (KG.on.bpanel || []).map(f => f(L, t, st) || '').join(''); }
    else {
      const ruin = st && st.ruin;
      if (ruin) body += `<p class="kg-txt">Raiders burned the ${esc2(BLD[ruin] ? BLD[ruin].name : 'building')} that stood here. Nothing grows in the ashes and no one works it until you build here again.</p>`;
      else body += `<div class="kg-prev"><small>${w ? 'Worked this season, it gives' : 'If worked, it would give'}</small><div>${yIc(tileY(t, st))}</div></div>`;
      if (!w && !ruin) body += `<p class="kg-note">Your ${workers(L)} worker${workers(L) > 1 ? 's are' : ' is'} busy on better tiles. One more worker comes with every 4 People.</p>`;
      if (here) body += `<p class="kg-txt">Hesta’s crew is working here: ${projName(busy)}, ${busy.done} of ${busy.need} steps.</p><div class="kg-btns"><button class="kg-go" data-kg="site">Work the site</button><button class="kg-btn" data-kg="drop">Abandon it</button></div>`;
      else {
        const opts = [];
        Object.entries(IMP).forEach(([k, I]) => { if (!I.on.includes(t.ter)) return; const lv = st && st.imp === k ? st.lv + 1 : st && st.imp ? 0 : 1; if (!lv || lv > 3) return;
          const c = costOf(L, I.cost, lv), after = tileY(t, {imp: k, lv}), now = tileY(t, st);
          opts.push(`<button class="kg-bopt" data-kg="build" data-k="imp:${k}" ${busy || !afford(c) ? 'disabled' : ''}><b>${I.name}${lv > 1 ? ' · level ' + lv : ''}</b><small>${I.say} Here: ${yTxt({g: after.g - now.g, s: after.s - now.s, f: after.f - now.f})} a season. ${labor(L, 'imp')} steps of labor.</small>${costTxt(c)}</button>`); });
        if ((!st || ruin) && !NOBUILD.includes(t.ter)){
          Object.entries(BLD).forEach(([k, B]) => { const c = costOf(L, B.cost), y = bldY(L, k, t), lose = tileY(t, null), no = cant(L, k, t);
            opts.push(`<button class="kg-bopt kg-bb${B.war ? ' kg-bwar' : ''}" data-kg="build" data-k="b:${k}" ${busy || no || !afford(c) ? 'disabled' : ''}><b>${B.name}</b><small>${B.say} ${no ? `<u class="kg-why2">${no}</u>` : `<u>On this tile: ${esc2(yTxt(y))}${w ? `, and it is no longer farmed (${yTxt(lose)})` : ''}.</u>`} ${labor(L, 'b')} steps of labor.</small>${costTxt(c)}</button>`); });
        }
        body += busy ? `<p class="kg-note">Hesta’s crew is busy on ${esc2(projName(busy))}. One project at a time in each province.</p>` : '';
        body += opts.length ? `<small class="kg-kick">Build here</small><div class="kg-blist">${opts.join('')}</div>` : (st && st.imp && st.lv >= 3 ? `<p class="kg-note">The ${IMP[st.imp].name} is as big as it gets.</p>` : '');
      }
    }
    return head + body + `<div class="kg-btns"><button class="kg-btn" data-kg="tile" data-t="-1">Back to ${esc2(L.name)}</button></div>`;
  }

  /* ---- Hesta's site: labor comes from right answers ---- */
  function build(L, i, spec){
    const P = prov(L), [kind, k] = spec.split(':'); if (P.proj) return;
    if (kind === 'imp'){ const st = P.t[i], lv = st && st.imp === k ? st.lv + 1 : 1, c = costOf(L, IMP[k].cost, lv); if (!afford(c)) return;
      K().gold -= c[0]; K().stone -= c[1]; P.proj = {t: i, imp: k, lv, need: labor(L, 'imp'), done: 0, c}; }
    else if (kind === 'up'){ const lv = (P.t[i].lv || 1) + 1, c = costOf(L, BLD[k].cost, lv); if (!afford(c)) return; K().gold -= c[0]; K().stone -= c[1];
      P.proj = {t: i, b: k, lv, need: labor(L, 'b'), done: 0, c}; }
    else { const c = costOf(L, BLD[k].cost); if (!afford(c) || cant(L, k, valley(L).tiles[i])) return; K().gold -= c[0]; K().stone -= c[1];
      P.proj = {t: i, b: k, need: labor(L, 'b'), done: 0, c}; }
    KG.save(); site();
  }
  function finish(L){ const P = prov(L), pr = P.proj; if (pr.b) P.t[pr.t] = pr.lv ? {b: pr.b, lv: pr.lv} : {b: pr.b}; else P.t[pr.t] = {imp: pr.imp, lv: pr.lv}; P.proj = null; KG.save(); }
  const HSAY = {start: ['“Right. Gold’s paid, stone’s on the cart. Now I need answers, and they’d better be good ones.”', '“My crew works when you think straight. Ready?”', '“We dig when you get it right. Let’s go.”'],
    ok: ['“That’s it. Next stone.”', '“Good. Keep that up.”', '“Right. The wall goes up.”', '“That’ll hold.”'],
    no: ['“No. We’ll have to pull that course out.”', '“Wrong. Have a look at why, then we go again.”', '“That one cracked. Read this.”']};
  const say = k => HSAY[k][Math.floor(Math.random() * HSAY[k].length)];
  function pickQ(L){
    const V = KG.V, used = V.used || (V.used = []);
    const q = KG.pickQs(1)[0]; used.push(KG.qkey(q)); return q;
  }
  function site(){
    const V0 = KG.V, L = K().lands[V0.sel], P = prov(L); if (!P.proj) return draw();
    if (!L.qs.length) return draw();
    KG.V = {...V0, screen: 'site', q: pickQ(L), ans: null, line: V0.screen === 'site' ? V0.line : say('start'), streak: V0.streak || 0};
    sitePaint();
  }
  // Hesta's site: the work in progress, with her standing in front of it
  // Hesta's site, at eye level: the painted building site, Hesta directing from its open middle
  function siteScene(L, pr){
    const W = 1376, H = 768;
    return `<svg class="kg-sitesc" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><image href="${KG.ART('backgrounds/hesta-building-site')}" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice"/>
</svg>`;
  }
  function strike(q, L, box){
    if (!KG.claimed(L)) return;
    const n = (has(L, 'library') ? 1 : 0) + (K().govs && K().govs.Maren === L.id ? 1 : 0); if (!n || q.ch.length < 3) return;
    const wrong = gmShuffle(q.ch.map((_, j) => j).filter(j => j !== q.ok)).slice(0, Math.min(n, q.ch.length - 2));
    wrong.forEach(j => { const b = box.querySelectorAll('.kg-c')[j]; if (b){ b.disabled = true; b.classList.add('kg-struck'); b.title = 'Struck out by the scholars'; } });
  }
  KG.on.petition.push((q, L) => strike(q, L, S()));
  const qhtml = x => typeof qInline === 'function' ? qInline(x) : esc(gmPlain(x));
  function sitePaint(){
    const V = KG.V, L = K().lands[V.sel], P = prov(L), pr = P.proj, q = V.q; gmSeen(q);
    S().innerHTML = `<div class="kg kg-site-s">${KG.bar()}<div class="kg-scene kg-vn kg-vnsite">${siteScene(L, pr)}
      <img class="kg-vnchar" src="${KG.ART('advisors/hesta-building')}" alt="Master Builder Hesta">
      <div class="kg-hall"><div class="kg-pet kg-sitecard kg-vnbox">
        <div class="kg-vnname"><b>Master Builder Hesta</b><small>${esc2(projName(pr))} · ${esc2(L.name)}</small></div>
        <div class="kg-pips kg-vnpips">${Array.from({length: pr.need}, (_, i) => `<i class="${i < pr.done ? 'on' : ''}"></i>`).join('')}</div><div class="kg-vnscroll">
        <p class="kg-frame">${V.line}</p>
        <div class="kg-qbox">${qhtml(q.q)}</div>
        <div class="kg-ch">${q.ch.map((c, k) => `<button class="kg-c" data-kg="sans" data-k="${k}">${qhtml(c)}</button>`).join('')}</div>
        <div id="kgRes"></div>
        <div class="kg-btns kg-sitefoot"><button class="kg-btn" data-kg="pv" data-l="${V.sel}">Leave the site for now</button></div>
      </div></div></div></div></div>`;
    strike(q, L, S());
  }
  function siteAnswer(k){
    const V = KG.V; if (V.ans != null) return; const L = K().lands[V.sel], P = prov(L), pr = P.proj, q = V.q;
    const ok = gmRecord(q, k); if (!ok) KG.reDeal(q);
    if (!q.src){ const o = KG.own()[KG.qkey(q)] || (KG.own()[KG.qkey(q)] = {seen: 0, right: 0, streak: 0, lastOk: null}); o.seen++; o.lastOk = ok; if (ok){ o.right++; o.streak++; } else o.streak = 0; }
    V.ans = k;
    let line;
    if (ok){ V.streak++; pr.done = Math.min(pr.need, pr.done + 1); if (KG.fx) KG.fx('stone');
      line = `<b class="kg-good">One step of labor.</b>`; V.line = say('ok'); }
    else { if (KG.fx) KG.fx('crumble'); V.streak = 0; const was = pr.done; pr.done = Math.max(0, pr.done - 1); line = `<b class="kg-bad">${was ? 'A step knocked down.' : 'The crew stands idle.'}</b>`; V.line = say('no'); }
    S().querySelectorAll('.kg-c').forEach((b, j) => { b.disabled = true; if (j === q.ok) b.classList.add('ok'); else if (j === k) b.classList.add('no'); });
    const fr = S().querySelector('.kg-sitecard .kg-frame'); if (fr) fr.textContent = V.line;
    const why = q.why ? `<div class="kg-why"><small>Why</small>${qhtml(q.why)}</div>` : '';
    const rev = !ok && (q.review || (q.src && q.src.review)) ? `<p class="kg-note">Hesta chalks it on a beam to look at later: ${esc(gmPlain(q.review || q.src.review))}</p>` : '';
    const done = pr.done >= pr.need;
    if (done){ const nm = projName(pr); finish(L); gsTone(110, 'sine', 0, .3, .3, 60); gsNoise(0, .2, .2, 500, 1); gsTone(1318, 'sine', .25, .6, .12); line += ` <b class="kg-good">The ${esc2(nm)} is finished!</b>`; }
    KG.save();
    S().querySelector('.kg-pips').innerHTML = done ? '' : Array.from({length: pr.need}, (_, i) => `<i class="${i < pr.done ? 'on' : ''}"></i>`).join('');
    S().querySelector('#kgRes').innerHTML = `<div class="kg-result ${ok ? 'good' : 'bad'}"><p>${line} ${done ? '' : `${pr.done} of ${pr.need} steps.`}</p>
      ${ok ? '' : `<div class="kg-ansbox"><small>The answer</small>${qhtml(q.ch[q.ok])}</div>`}${why}${rev}
      <div class="kg-btns">${done ? `<button class="kg-go" data-kg="pv" data-l="${V.sel}" data-t="${V.tileDone = pr.t}">See it in ${esc2(L.name)}</button>` : `<button class="kg-go" data-kg="site">Next stone</button>`}</div></div>`;
    S().querySelector('.kg-sitefoot').remove();
    const sc = S().querySelector('.kg-vnscroll'), rs = S().querySelector('#kgRes'); if (sc && rs) sc.scrollTop = rs.offsetTop - sc.offsetTop - 8;
  }

  // "End the season" from a province: the same turn of the season as a council's end, reported over the valley
  function endSs(){
    const ended = KG.SEASONS[K().season], {dues, news, extra} = KG.endSeason(K().lands.map(KG.status));
    draw();
    S().insertAdjacentHTML('beforeend', `<div class="kg-modal" role="dialog" aria-label="The season ends"><div class="kg-mcard kg-sscard">${KG.face('Coin', 56)}<small class="kg-kick">${ended} ends</small><h2>The season’s accounts</h2>
      <p>“Your provinces paid ${dues} Gold in dues, Your Majesty. Here is the rest of it.”</p>${news.length ? `<ul class="kg-news">${news.join('')}</ul>` : ''}${extra}
      <div class="kg-mbtns"><button class="kg-go" data-kg="ssok">On to ${KG.SEASONS[K().season]}</button></div></div></div>`);
  }

  /* ---- events that wait on the map ---- */
  function eventModal(){
    const ev = K().ev, L = K().lands.find(x => x.id === ev.lid), Sx = S(); if (!L || Sx.querySelector('.kg-modal')) return;
    const li = K().lands.indexOf(L);
    let who, title, text, btns;
    if (ev.kind === 'merchant'){ who = 'Coin'; title = `A merchant in ${esc2(L.name)}`; text = '“He has a barge of cut stone, thirty blocks, and wants forty gold for the lot. It’s a fair price. I checked.”';
      btns = `<button class="kg-btn" data-kg="ev" data-c="0">Send him on</button><button class="kg-go" data-kg="ev" data-c="1" ${K().gold >= 40 ? '' : 'disabled'}>Buy 30 Stone for 40 Gold</button>`; }
    else if (ev.kind === 'wedding'){ who = 'Aldric'; title = `A wedding in ${esc2(L.name)}`; text = '“The miller’s daughter is marrying the reeve’s son. Half the valley is coming. They would be honored by a gift from the crown, or more.”';
      btns = `<button class="kg-btn" data-kg="ev" data-c="1" ${K().gold >= 15 ? '' : 'disabled'}>Send a gift (−15 Gold, +3% Favor)</button><button class="kg-go" data-kg="ev" data-c="2" ${K().grain >= 30 ? '' : 'disabled'}>Pay for the feast (−30 Grain, +8% Favor, +3 People)</button>`; }
    else if (ev.kind === 'plague'){ who = 'Vex'; title = `Plague in ${esc2(L.name)}`; text = `“It came up the river with the barges. ${ev.lost} of our people are gone${has(L, 'chapel') ? ', and it would have been worse without the Chapel’s sisters' : ''}. The rest are holding on.”`;
      btns = `<button class="kg-go" data-kg="ev" data-c="0">Mourn them, and carry on</button>`; }
    else { who = 'Maren'; title = `A comet over ${esc2(L.name)}`; text = '“The farmers are scared of it. I told them we’d read it properly. Help me, Your Majesty: if we get this right, they’ll take it as a good sign.”';
      btns = `<button class="kg-btn" data-kg="ev" data-c="0">Let it pass</button><button class="kg-go" data-kg="ev" data-c="3" ${L.qs.length ? '' : 'disabled'}>Read the comet with Maren</button>`; }
    if (KG.fx) KG.fx({merchant: 'coins', wedding: 'lute', plague: 'toll', comet: 'comet'}[ev.kind]);
    Sx.insertAdjacentHTML('beforeend', `<div class="kg-modal" role="dialog" aria-label="${title}"><div class="kg-mcard kg-evcard"><img class="kg-evart" src="${KG.ART('events/event-' + {merchant: 'merchant-barge', wedding: 'wedding-feast', plague: 'plague', comet: 'comet'}[ev.kind])}" alt="">${KG.face(who, 56)}<small class="kg-kick">${KG.TITLE[who]}</small><h2>${title}</h2><p>${text}</p><div id="kgEv"></div><div class="kg-mbtns">${btns}</div></div></div>`);
  }
  function evChoose(c){
    const ev = K().ev, L = K().lands.find(x => x.id === ev.lid), m = S().querySelector('.kg-modal'); if (!ev) return;
    if (c === 3){ const q = KG.pickQs(1)[0]; KG.V.omen = q; gmSeen(q);
      m.querySelector('.kg-mbtns').remove();
      m.querySelector('#kgEv').innerHTML = `<div class="kg-qbox">${qhtml(q.q)}</div><div class="kg-ch">${q.ch.map((x, k) => `<button class="kg-c" data-kg="omen" data-k="${k}">${qhtml(x)}</button>`).join('')}</div><div id="kgOm"></div>`;
      strike(q, L, m); return; }
    if (c === 1 && ev.kind === 'merchant'){ K().gold -= 40; K().stone += 30; }
    if (c === 1 && ev.kind === 'wedding'){ K().gold -= 15; K().favor = Math.min(100, K().favor + 3); }
    if (c === 2){ K().grain -= 30; K().favor = Math.min(100, K().favor + 8); const P = prov(L); P.pop = Math.min(cap(L) + 3, P.pop + 3); }
    K().ev = null; KG.save(); m.remove(); refresh();
  }
  function omen(k){
    const q = KG.V.omen, m = S().querySelector('.kg-modal'); if (!q || !m || m.dataset.done) return; m.dataset.done = 1;
    const ok = gmRecord(q, k); if (!ok) KG.reDeal(q);
    if (!q.src){ const o = KG.own()[KG.qkey(q)] || (KG.own()[KG.qkey(q)] = {seen: 0, right: 0, streak: 0, lastOk: null}); o.seen++; o.lastOk = ok; if (ok){ o.right++; o.streak++; } else o.streak = 0; }
    m.querySelectorAll('.kg-c').forEach((b, j) => { b.disabled = true; if (j === q.ok) b.classList.add('ok'); else if (j === k) b.classList.add('no'); });
    if (ok){ K().gold += 25; K().stone += 15; }
    K().ev = null; KG.save();
    m.querySelector('#kgOm').innerHTML = `<div class="kg-result ${ok ? 'good' : 'bad'}"><p>${ok ? '<b class="kg-good">A good sign, then.</b> The valley takes heart: +25 Gold, +15 Stone.' : '<b class="kg-bad">Maren frowns at her notes.</b> The farmers mutter, but nothing comes of it.'}</p>
      ${ok ? '' : `<div class="kg-ansbox"><small>The answer</small>${qhtml(q.ch[q.ok])}</div>`}${q.why ? `<div class="kg-why"><small>Why</small>${qhtml(q.why)}</div>` : ''}
      <div class="kg-mbtns"><button class="kg-go" data-kg="evdone">Done</button></div></div>`;
  }
  function refresh(){ const V = KG.V; if (V.screen === 'prov') draw(); else if (V.screen === 'map') KG.mapScreen(V.sel); }

  /* ---- buttons ---- */
  KG.on.act.push((a, b) => {
    const V = KG.V;
    if (a === 'pv'){ open(+b.dataset.l, b.dataset.t != null ? +b.dataset.t : null); }
    else if (a === 'tile') pick(+b.dataset.t);
    else if (a === 'build'){ build(K().lands[V.sel], V.tile, b.dataset.k); }
    else if (a === 'site'){ site(); }
    else if (a === 'sans'){ siteAnswer(+b.dataset.k); }
    else if (a === 'drop'){ const P = prov(K().lands[V.sel]); P.proj = null; KG.save(); draw(); }
    else if (a === 'gov'){ const n = b.dataset.n, L = K().lands[V.sel]; if (K().govs[n] === L.id) delete K().govs[n]; else { Object.keys(K().govs).forEach(x => { if (K().govs[x] === L.id) delete K().govs[x]; }); K().govs[n] = L.id; } KG.save(); soft(); }
    else if (a === 'pvcouncil'){ KG.mapScreen(+b.dataset.l); const c = S().querySelector('[data-kg="council"]'); if (c && !c.disabled) c.click(); }
    else if (a === 'yields'){ V.yields = !V.yields; const g = S().querySelector('#kgPvYields'); if (!g) return draw(); g.innerHTML = V.yields ? yieldsSvg(K().lands[V.sel]) : ''; soft(); }
    else if (a === 'endss'){ endSs(); }
    else if (a === 'ev'){ evChoose(+b.dataset.c); }
    else if (a === 'omen'){ omen(+b.dataset.k); }
    else if (a === 'ssok'){ const m = S().querySelector('.kg-modal'); if (m) m.remove(); if (K().ev) eventModal(); }
    else if (a === 'evdone'){ const m = S().querySelector('.kg-modal'); if (m) m.remove(); refresh(); }
  });
  KG.on.bpanel = KG.on.bpanel || []; KG.on.foot = KG.on.foot || [];
  Object.assign(KG, {prov, valley, harvest, provinces, openProvince: open, has, BLD, drawProvince: () => draw(), eventModal, qhtml, record: (q, k) => { const ok = gmRecord(q, k);
    if (!q.src){ const o = KG.own()[KG.qkey(q)] || (KG.own()[KG.qkey(q)] = {seen: 0, right: 0, streak: 0, lastOk: null}); o.seen++; o.lastOk = ok; if (ok){ o.right++; o.streak++; } else o.streak = 0; }
    return ok; }, strike});
})();
