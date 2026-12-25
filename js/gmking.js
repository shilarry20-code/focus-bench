/* ---------- Kingdom: a realm built from your questions ----------
   Part 1: founding, the world map and the Council. Part 2 (js/gmking2.js): the provinces.
   - Founding: the questions you bring become lands. About 5 lands at 100 questions, 9 at 200, 12 at 400, 16 at 700 and
     20 at 1,000. Questions are grouped by what they ask you to review (or by quiz), and each group of topics becomes a
     land; inside a land, each topic is a place (an area) with its own name.
   - Mastery is real: it comes from how you answer each question, here or anywhere in the app (the question's own
     record). A land is claimed at 60% mastery and developed at 85%. Your seat is claimed from the start. A land in fog
     is discovered once a claimed land borders it.
   - The Council: pick a land and hold council. Your advisors bring petitions, each one a question from that land,
     shown word for word inside the advisor's framing. Right answers fill the treasury and win favor; wrong ones cost
     favor, and the explanation is shown word for word. A royal decree stakes three times as much on one petition.
     Each council is one season, and claimed lands pay their dues at its end.
   The realm is saved per guide in 'fb.king'. */

const KG_STEPS = [[0, 3], [100, 5], [200, 9], [400, 12], [700, 16], [1000, 20]];
// how many lands a question bank makes
function kgLandsFor(q){
  if (q >= 1000) return 20;
  const j = KG_STEPS.findIndex(([x]) => x > q), [x0, y0] = KG_STEPS[j - 1], [x1, y1] = KG_STEPS[j];
  return Math.max(3, Math.min(20, Math.round(y0 + (y1 - y0) * (q - x0) / (x1 - x0))));
}
// a question's mastery, 0 to 1: from its record (right answers in a row count most)
function kgQM(q, own){
  const st = q.src ? q.src.st : own;
  if (!st || !st.seen) return 0;
  if (!st.lastOk) return Math.min(.25, .08 * st.right);
  return st.streak >= 3 ? 1 : st.streak === 2 ? .85 : .65;
}

GB['kingdom'] = (() => {
  const KEY = 'fb.king', PER = 5, HR = 34, SQ3 = Math.sqrt(3);
  // the painted art (assets/kingdom, sizes in js/gmkingart.js). The map art is drawn in a raised view, so the hex grid is
  // squashed: rows sit 181 px apart for every 258 px between columns (SQY), and a tile's face is 192 of its 231 px.
  const ART = p => KGA.base + p + '.webp', ASZ = p => KGA.size[p] || [100, 100];
  const SQY = (181 / 258) * 1.5 / SQ3, OCEAN = 988 / 1024;      // OCEAN: how tall the painted sea tile is for its width
  // an <image> standing with its bottom middle at (x, y), h tall (or w wide when h is null)
  const spr = (p, x, y, h, o = {}) => { const [sw, sh] = ASZ(p), H = h != null ? h : o.w * sh / sw, W = H * sw / sh;
    const img = `<image href="${ART(p)}" x="${(x - W / 2).toFixed(1)}" y="${(y - H).toFixed(1)}" width="${W.toFixed(1)}" height="${H.toFixed(1)}"${o.cls ? ` class="${o.cls}"` : ''}${o.st ? ` style="${o.st}"` : ''}${o.id ? ` id="${o.id}"` : ''} preserveAspectRatio="none"/>`;
    // a mirrored sprite is flipped by a group around it, so the sprite's own animations (which set its transform) don't undo the flip
    return o.flip ? `<g transform="translate(${(2 * x).toFixed(1)} 0) scale(-1 1)">${img}</g>` : img; };
  // a map tile: its face centred on (x, y), at the scale where one column step is cs
  const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
  const PAL = [['#9ccc6a', 'tree'], ['#c8c27a', 'hill'], ['#a9cc6e', 'field'], ['#8fb59a', 'reed'], ['#cfd58a', 'field'], ['#b8b27a', 'peak'], ['#9ab87a', 'tree'], ['#d6c48a', 'hill']];
  const PRE = ['Tally', 'Ledger', 'Coin', 'Quill', 'Stone', 'Ash', 'Mill', 'Brook', 'Thorn', 'Gold', 'Iron', 'Elder', 'Wren', 'Fen', 'Oak', 'Raven', 'Marrow', 'Salt', 'Copper', 'Amber', 'Briar', 'Hollow', 'Crown', 'Silver', 'Moss', 'Lark'];
  const SUF = ['ford', 'mere', 'wick', 'holm', 'gate', 'vale', 'crest', 'well', 'moor', 'haven', 'reach', 'field', 'burn', 'stead', 'fall', 'march', 'dale', 'cross'];
  // lands get names of their own; the topic they hold shows beside the name
  const LANDN = ['Eldmark', 'Westmoor', 'Duskmere', 'Highcrest', 'Ravenhold', 'Sunvale', 'Greywatch', 'Brightwater', 'Stormreach', 'Oakhollow',
    'Frostmarch', 'Mistfen', 'Ironhold', 'Kingsreach', 'Hawkridge', 'Willowmere', 'Redcliff', 'Lowmarsh', 'Starfall', 'Emberdale',
    'Northwold', 'Glenhaven', 'Cinderfell', 'Larkspur', 'Dawnmoor', 'Wolfden', 'Seabright', 'Harrowgate'];
  const WV = 2;   // the world's version: realms drawn by an older version get the new map when they open
  let R, S, K, V, G;
  // the later parts of the game (provinces, battles, rivals: js/gmking2-4.js) plug in here
  const KG = window.KG = window.KG || {};
  KG.on = KG.on || {act: [], panel: [], season: [], start: [], bar: [], summary: [], map: [], petition: []};

  /* ---- saving ---- */
  const loadAll = () => store.get(KEY, {}) || {};
  const save = () => { if (!G || !K) return; const all = loadAll(); all[G.id] = K; store.set(KEY, all); };

  /* ---- a tiny seeded random, so the same realm draws the same map ---- */
  function rng(seed){ let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }

  /* ---- questions: keys, topics, mastery ---- */
  const qkey = q => gmQKey(q);
  const own = () => K.own || (K.own = {});
  const qm = q => kgQM(q, own()[qkey(q)]);
  // what a question is about: its "review" line, cleaned ("Ch 4, Revenue recognition" -> "Revenue recognition"), or its quiz
  function topicOf(q){
    const raw = String(q.src && q.src.review || q.review || '').trim();
    const sec = /^the\s+[“"](.+?)[”"]\s+section of the guide$/i.exec(raw);
    const t = sec ? sec[1].trim() : raw.replace(/^(ch(apter)?|unit|module|lesson|week|section)\s*[\dIVX.]+\s*[,:·\-–]\s*/i, '').replace(/[.;]+$/, '').trim();
    return t && t.length <= 70 ? t[0].toUpperCase() + t.slice(1) : (q.tag || 'Your studies');
  }
  // the pool split into lands: topics kept together, lands of about equal size, in quiz order
  // a world of the size picked at the cartographer's table: lands are places now, not piles of questions (every question is
  // in the realm's one deck), so each is just a name, a few towns and a size on the map
  const SIZES = {small: 6, medium: 10, large: 14, vast: 20};
  function makeLands(n, seed){
    const r = rng(seed), used = new Set(), names = shuffled(LANDN, seed);
    names.forEach(x => used.add(x));
    const place = () => { for (let i = 0; i < 40; i++){ const p = PRE[Math.floor(r() * PRE.length)] + SUF[Math.floor(r() * SUF.length)]; if (!used.has(p)){ used.add(p); return p; } } return 'Newstead'; };
    return Array.from({length: n}, (_, i) => ({id: 'l' + i, name: names[i % names.length] + (i >= names.length ? ' ' + 'II III IV'.split(' ')[Math.floor(i / names.length) - 1] : ''),
      col: i % PAL.length, w: .8 + r() * .5, areas: Array.from({length: 2 + Math.floor(r() * 3)}, () => ({name: place()}))}));
  }
  function buildLands(pool, seed){
    const tops = new Map();
    pool.forEach(q => { const t = topicOf(q), k = t.toLowerCase(); if (!tops.has(k)) tops.set(k, {k, name: t, quiz: q.tag || '', keys: []}); tops.get(k).keys.push(qkey(q)); });
    let list = [...tops.values()];
    const n = Math.min(kgLandsFor(pool.length), Math.max(1, Math.floor(pool.length / 3))), target = pool.length / n;
    // a topic far bigger than a land is split in parts; with fewer topics than lands, the biggest ones split too
    const split = (t, parts) => { const sz = Math.ceil(t.keys.length / parts); return [...Array(parts)].map((_, i) => ({...t, k: t.k + '#' + i, name: `${t.name} (${i + 1})`, keys: t.keys.slice(i * sz, (i + 1) * sz)})).filter(x => x.keys.length); };
    list = list.flatMap(t => t.keys.length > target * 1.5 ? split(t, Math.round(t.keys.length / target)) : [t]);
    while (list.length < n){ const big = list.reduce((m, t) => t.keys.length > m.keys.length ? t : m, list[0]); if (big.keys.length < 2) break; list.splice(list.indexOf(big), 1, ...split(big, 2)); }
    // fill lands in order, about the same size each
    const lands = []; let cur = null, done = 0;
    list.forEach((t, i) => {
      const leftT = list.length - i, leftL = n - lands.length;
      if (!cur || (leftL > 0 && (cur.count + t.keys.length / 2 > target || leftT <= leftL))){ cur = {topics: [], count: 0}; lands.push(cur); }
      cur.topics.push(t); cur.count += t.keys.length; done += t.keys.length;
    });
    const r = rng(seed), used = new Set(), names = shuffled(LANDN, seed);
    names.forEach(x => used.add(x));
    const place = () => { for (let i = 0; i < 40; i++){ const p = PRE[Math.floor(r() * PRE.length)] + SUF[Math.floor(r() * SUF.length)]; if (!used.has(p)){ used.add(p); return p; } } return 'Newstead'; };
    return lands.map((L, i) => {
      // a land holds at most 5 places; small topics share one
      let areas = L.topics.slice().sort((a, b) => b.keys.length - a.keys.length);
      while (areas.length > 5){ const a = areas.pop(), b = areas[areas.length - 1]; areas[areas.length - 1] = {...b, k: b.k + '+' + a.k, name: b.name + ' · ' + a.name, keys: b.keys.concat(a.keys)}; }
      // a land of one or two topics still has a few places: its biggest topics are shared out between them
      const want = Math.min(4, Math.max(1, Math.round(L.count / 7)));
      while (areas.length < want){ const big = areas.reduce((m, a) => a.keys.length > m.keys.length ? a : m, areas[0]); if (big.keys.length < 6) break;
        const h = Math.ceil(big.keys.length / 2); areas.splice(areas.indexOf(big), 1, {...big, keys: big.keys.slice(0, h)}, {...big, keys: big.keys.slice(h)}); }
      const big = areas[0];
      return {id: 'l' + i, name: names[i % names.length] + (i >= names.length ? ' ' + 'II III IV'.split(' ')[Math.floor(i / names.length) - 1] : ''),
        topic: plain(big.name.replace(/ · .*/, '')), col: i % PAL.length,
        areas: areas.map(a => ({name: place(), topic: plain(a.name), tk: a.k, keys: a.keys}))};
    });
  }
  const plain = t => t.split(' · ').map(x => x.replace(/ \(\d+\)$/, '')).filter((x, i, a) => a.indexOf(x) === i).join(' · ');
  // a topic as shown: each part cleaned ("the “X” section of the guide" -> X), the first kept (cut to n characters),
  // and the rest counted, so a place that holds many topics still has a short label
  const secOf = t => t.trim().replace(/^the\s+[“"](.+?)[”"]\s+section of the guide$/i, '$1').replace(/ \(\d+\)$/, '');
  const tparts = t => String(t || '').split(' · ').map(secOf).filter((x, i, a) => x && a.indexOf(x) === i);
  function tlabel(t, n = 34){ const ps = tparts(t); if (!ps.length) return ''; const f = ps[0].length > n ? ps[0].slice(0, n - 1).trimEnd() + '…' : ps[0];
    return ps.length > 1 ? `${f} +${ps.length - 1} more` : f; }
  const tfull = t => tparts(t).join(' · ');
  function shuffled(arr, seed){ const r = rng(seed * 13 + 5), a = arr.slice(); for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  // the questions of a land (and of each place in it), from the pool as it is now; questions added since founding join
  // the land whose topic they share, or the smallest land
  function index(){
    const by = new Map(R.pool.map(q => [qkey(q), q])), tk = new Map();
    K.lands.forEach(L => L.areas.forEach(a => { a.keys = a.keys || []; a.qs = a.keys.map(k => by.get(k)).filter(Boolean); a.topics = (a.tk || '').split('+'); a.topics.forEach(t => tk.set(t.replace(/#\d+$/, ''), a)); }));
    const known = new Set(K.lands.flatMap(L => L.areas.flatMap(a => a.keys)));
    if (K.alg) return K.lands.forEach(L => { L.qs = L.areas.flatMap(a => a.qs); });
    R.pool.forEach(q => { if (known.has(qkey(q))) return; const t = topicOf(q).toLowerCase(), a = tk.get(t) || K.lands.slice().sort((x, y) => x.areas.reduce((s, b) => s + b.qs.length, 0) - y.areas.reduce((s, b) => s + b.qs.length, 0))[0].areas[0];
      a.keys.push(qkey(q)); a.qs.push(q); });
    K.lands.forEach(L => { L.qs = L.areas.flatMap(a => a.qs); });
  }
  const mOf = qs => qs.length ? Math.round(100 * qs.reduce((s, q) => s + qm(q), 0) / qs.length) : 0;
  // allegiance, 0 to 100: won in council with right answers, lost a little with wrong ones. 60 and a land kneels, 85 and
  // it flourishes. A realm founded before allegiance starts each land at the mastery it had.
  const landM = L => Math.round(K.alg && K.alg[L.id] != null ? K.alg[L.id] : mOf(L.qs || []));
  const alg = landM;
  // a land's towns join one by one as its allegiance climbs from 60 to 85
  const joinAt = (L, j) => L.areas.length < 2 ? 60 : Math.round(60 + 25 * j / (L.areas.length - 1));
  const joined = (L, j) => L.seat && j === 0 || alg(L) >= joinAt(L, j) || !!(K.kept && K.kept[L.id] && K.kept[L.id].includes(j));
  // how well you know a unit: the mastery of every question in the deck from that topic
  const unitM = t => mOf(R.pool.filter(q => topicOf(q) === t));
  const claimed = L => !L.rv && (L.seat || alg(L) >= 60);      // rv: the rival holding it (js/gmking4.js)
  const developed = L => !L.rv && alg(L) >= 85;
  const known = L => L.seat || claimed(L) || K.seen[L.id] || L.nb.some(j => claimed(K.lands[j]));
  const status = L => !known(L) ? 'fog' : L.rv ? 'rival' : developed(L) ? 'dev' : claimed(L) ? 'claim' : 'seen';

  /* ---- the world: a hex map that grows with the number of lands ---- */
  const hx = (c, r) => [c * HR * 1.5, (r + (c & 1) / 2) * HR * SQ3 * SQY];
  const tile = (name, x, y, cs) => { const k = cs / 258; return `<image href="${ART('map/tiles/tile-' + name)}" x="${(x - 169.5 * k).toFixed(1)}" y="${(y - 122 * k).toFixed(1)}" width="${(339 * k).toFixed(1)}" height="${(231 * k).toFixed(1)}" preserveAspectRatio="none"/>`; };
  const nbr = (c, r) => (c & 1 ? [[0, -1], [0, 1], [-1, 0], [-1, 1], [1, 0], [1, 1]] : [[0, -1], [0, 1], [-1, -1], [-1, 0], [1, -1], [1, 0]]).map(([a, b]) => [c + a, r + b]);
  // One continent: a noisy, roughly oval landmass with as many cells as the lands need, its coast smoothed, with no
  // stray islands or lakes. It is then shared out between the lands, each grown from a seed so they come out about the
  // size their questions call for, in compact shapes, and every land borders another.
  function genWorld(lands, seed){
    const r = rng(seed * 7 + 3), n = lands.length, size = L => L.w || L.areas.reduce((x, a) => x + (a.keys || []).length, 0), total = lands.reduce((s2, L) => s2 + size(L), 0);
    const want = lands.map(L => 13 + Math.round(14 * size(L) / (total / n) * .6)), T = want.reduce((a, b) => a + b, 0);
    const Rw = Math.ceil(Math.sqrt(T / .45 / 1.6)) + 6, C = Math.ceil(Rw * 1.6) + 6;
    const key = (c, rr) => c + ',' + rr, inG = (c, rr) => c >= 0 && rr >= 0 && c < C && rr < Rw;
    // value noise, a few octaves
    const lat = new Map(), lv = (i, j, o) => { const k = i + ',' + j + ',' + o; if (!lat.has(k)) lat.set(k, r()); return lat.get(k); };
    const vn = (x, y, o) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
      const a = lv(i, j, o), b = lv(i + 1, j, o), c = lv(i, j + 1, o), d = lv(i + 1, j + 1, o); return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy; };
    const fbm = (x, y) => vn(x, y, 0) * .55 + vn(x * 2.1 + 7, y * 2.1 + 3, 1) * .3 + vn(x * 4.3 + 1, y * 4.3 + 9, 2) * .15;
    const [W, H] = hx(C, Rw), sc = HR * 6, all = [];
    for (let c = 0; c < C; c++) for (let rr = 0; rr < Rw; rr++){
      const [x, y] = hx(c, rr), u = (x - W / 2) / (W / 2), v = (y - H / 2) / (H / 2), d = Math.sqrt(u * u + v * v);
      all.push([c, rr, 1 - d + (fbm(x / sc, y / sc) - .5) * .85]); }
    all.sort((a, b) => b[2] - a[2]);
    const edgeOk = (c, rr) => c >= 2 && rr >= 2 && c < C - 2 && rr < Rw - 2;
    let land = new Set(), take = T;
    const comp = set => { // the biggest piece of land
      const seen = new Set(); let best = [];
      set.forEach(s0 => { if (seen.has(s0)) return; const q = [s0], part = []; seen.add(s0);
        while (q.length){ const cur = q.pop(); part.push(cur); const [c, rr] = cur.split(',').map(Number);
          nbr(c, rr).forEach(([a, b]) => { const k = key(a, b); if (set.has(k) && !seen.has(k)){ seen.add(k); q.push(k); } }); }
        if (part.length > best.length) best = part; });
      return new Set(best); };
    for (let tries = 0; tries < 12; tries++){
      land = new Set(all.filter(([c, rr]) => edgeOk(c, rr)).slice(0, take).map(([c, rr]) => key(c, rr)));
      // smooth the coast: no one-cell spits, no one-cell inlets
      for (let pass = 0; pass < 2; pass++){
        const add = [], del = [];
        for (let c = 1; c < C - 1; c++) for (let rr = 1; rr < Rw - 1; rr++){
          const k = key(c, rr), m = nbr(c, rr).filter(([a, b]) => land.has(key(a, b))).length;
          if (land.has(k) && m <= 1) del.push(k); else if (!land.has(k) && m >= 5 && edgeOk(c, rr)) add.push(k); }
        del.forEach(k => land.delete(k)); add.forEach(k => land.add(k)); }
      land = comp(land);
      if (land.size >= T) break;
      take += T - land.size;
    }
    // fill lakes: sea that the open ocean can't reach
    const sea = new Set(), q = [];
    for (let c = 0; c < C; c++) for (let rr = 0; rr < Rw; rr++) if ((c === 0 || rr === 0 || c === C - 1 || rr === Rw - 1) && !land.has(key(c, rr))){ sea.add(key(c, rr)); q.push([c, rr]); }
    while (q.length){ const [c, rr] = q.pop(); nbr(c, rr).forEach(([a, b]) => { const k = key(a, b); if (inG(a, b) && !land.has(k) && !sea.has(k)){ sea.add(k); q.push([a, b]); } }); }
    for (let c = 0; c < C; c++) for (let rr = 0; rr < Rw; rr++){ const k = key(c, rr); if (!sea.has(k)) land.add(k); }
    const cellsL = [...land].map(k => k.split(',').map(Number)), px = cellsL.map(([c, rr]) => hx(c, rr));
    const d2 = (i, j) => (px[i][0] - px[j][0]) ** 2 + (px[i][1] - px[j][1]) ** 2, idx = new Map(cellsL.map(([c, rr], i) => [key(c, rr), i]));
    // seeds spread out over the continent, then each land grown from its seed, the land furthest behind its size first,
    // nearest cells first so it stays compact; twice over, moving each seed to the middle of its land
    let seeds = [Math.floor(r() * cellsL.length)];
    while (seeds.length < n){ let bi = 0, bd = -1; cellsL.forEach((_, i) => { const d = Math.min(...seeds.map(s0 => d2(i, s0))); if (d > bd){ bd = d; bi = i; } }); seeds.push(bi); }
    let own;
    for (let it = 0; it < 3; it++){
      own = new Array(cellsL.length).fill(-1); const cnt = new Array(n).fill(1), front = seeds.map(sd => [sd]);
      seeds.forEach((sd, k) => { own[sd] = k; });
      for (let step = 0; step < cellsL.length * 3; step++){
        let k = -1, kr = 1e9; for (let j = 0; j < n; j++) if (front[j].length && cnt[j] / want[j] < kr){ kr = cnt[j] / want[j]; k = j; }
        if (k < 0) break;
        // the free cell next to this land that is closest to its seed
        let best = -1, bd = 1e18;
        front[k] = front[k].filter(i => { const [c, rr] = cellsL[i]; let free = false;
          nbr(c, rr).forEach(([a, b]) => { const j = idx.get(key(a, b)); if (j != null && own[j] < 0){ free = true; const d = d2(j, seeds[k]) * (.8 + r() * .4); if (d < bd){ bd = d; best = j; } } });
          return free; });
        if (best < 0) continue;
        own[best] = k; cnt[k]++; front[k].push(best);
      }
      if (it < 2) seeds = seeds.map((sd, k) => { const mine = own.map((o, i) => o === k ? i : -1).filter(i => i >= 0);
        const mx = mine.reduce((s0, i) => s0 + px[i][0], 0) / mine.length, my = mine.reduce((s0, i) => s0 + px[i][1], 0) / mine.length;
        return mine.reduce((b, i) => (px[i][0] - mx) ** 2 + (px[i][1] - my) ** 2 < (px[b][0] - mx) ** 2 + (px[b][1] - my) ** 2 ? i : b, mine[0]); });
    }
    const cells = lands.map(() => []); own.forEach((k, i) => cells[k].push(cellsL[i]));
    // places inside each land: the first at its middle, the rest spread apart
    const places = cells.map((cs, k) => { const A = lands[k].areas.length, sd = [cellsL[seeds[k]]];
      while (sd.length < A){ let best = null, bd = -1; cs.forEach(p => { const d = Math.min(...sd.map(s0 => (hx(...s0)[0] - hx(...p)[0]) ** 2 + (hx(...s0)[1] - hx(...p)[1]) ** 2)); if (d > bd){ bd = d; best = p; } }); sd.push(best); }
      return sd; });
    const nb = lands.map(() => new Set());
    own.forEach((k, i) => { const [c, rr] = cellsL[i]; nbr(c, rr).forEach(([a, b]) => { const j = idx.get(key(a, b)); if (j != null && own[j] !== k) nb[k].add(own[j]); }); });
    lands.forEach((L, k) => { L.nb = [...nb[k]]; });
    // colors: no two neighbors alike, most-bordered lands first
    const col = new Array(n).fill(-1), off = Math.floor(r() * PAL.length);
    lands.map((L, k) => k).sort((a, b) => lands[b].nb.length - lands[a].nb.length).forEach(k => {
      const free = [...Array(PAL.length).keys()].map(t => (off + t * 3) % PAL.length).filter(c => !lands[k].nb.some(j => col[j] === c));
      col[k] = free.length ? free.reduce((b, c) => col.filter(x => x === c).length < col.filter(x => x === b).length ? c : b, free[0]) : k % PAL.length;
      lands[k].col = col[k]; });
    return {C, R: Rw, cells: cellsL.map(([c, rr], i) => [c, rr, own[i]]), places};
  }

  /* ---- drawing ---- */
  const poly = (x, y, s) => [0, 1, 2, 3, 4, 5].map(i => `${(x + s * Math.cos(Math.PI / 3 * i)).toFixed(1)},${(y + s * Math.sin(Math.PI / 3 * i) * SQY).toFixed(1)}`).join(' ');
  const OL = '#3a2e20';
  // what each cell of the continent looks like: smooth noise for height and wetness, the same every time for a realm
  function terrains(){
    const W = K.world, h = (a, b, o) => { let v = (a * 374761393 + b * 668265263 + (K.seed + o) * 1442695041) | 0; v = Math.imul(v ^ (v >>> 13), 1274126177); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };
    const vn = (x, y, o) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
      const a = h(i, j, o), b = h(i + 1, j, o), c = h(i, j + 1, o), d = h(i + 1, j + 1, o); return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy; };
    const land = new Set(W.cells.map(([c, rr]) => c + ',' + rr)), T = new Map(), O = W.off || [0, 0], old = W.on ? new Set(W.cells.slice(0, W.on).map(([c, rr]) => c + ',' + rr)) : land;
    // rival lands grown on later shift the grid: a cell of the old continent keeps the ground it always had
    W.cells.forEach(([c0, r0, lk], ci) => { const c = c0 + O[0], rr = r0 + O[1], fl = K.lands[lk].fl;
      const coast = nbr(c0, r0).some(([a, b]) => !(W.on && ci < W.on ? old : land).has(a + ',' + b)), e = vn(c / 4.2, rr / 3.4, 1) * .7 + vn(c / 1.7, rr / 1.4, 2) * .3 + (fl === 'hill' ? .17 : 0), m = vn(c / 3.6 + 40, rr / 3 + 40, 3) * .75 + vn(c / 1.5, rr / 1.3, 4) * .25 + (fl === 'wood' ? .24 : fl === 'hill' ? -.08 : 0);
      T.set(c0 + ',' + r0, !coast && e > .7 ? 'mountain' : e > .6 ? 'hills' : !coast && e < .2 && m > .55 ? 'lake' : m > .6 ? 'forest' : m < .27 ? 'marsh' : m < .42 ? 'plains' : 'grassland'); });
    // a settlement sits on open ground: the capital on its own paved tile
    K.lands.forEach((L, k) => W.places[k].forEach(([c, rr], i) => T.set(c + ',' + rr, (L.seat || L.cap) && i === 0 ? 'townhall' : 'grassland')));
    return T;
  }
  // the settlement drawn on a place: your capital, a town on a land's first place, villages and landmarks on the rest
  const VILL = ['village-barn', 'village-fishing', 'village-garden', 'village-hall', 'village-hamlet', 'village-stone', 'village-thatch', 'village-walled', 'village-well', 'village-windmill'];
  const TOWN = ['town-church', 'town-churches', 'town-clock', 'town-guild', 'town-market', 'town-timber', 'town-tower'];
  const MARK = ['landmark-chapel', 'landmark-forge', 'landmark-gatehouse', 'landmark-smalltower', 'landmark-watchtower'];
  function settle(L, k, i){
    const v = (k * 7 + i * 13 + K.seed) >>> 0;
    if (L.seat && i === 0) return 'castle-capital';
    if (L.home) return i === 0 && L.cap ? (ASZ('map/settlements/capital-' + L.home)[0] !== 100 ? 'capital-' + L.home : 'castle-capital') : i === 0 ? TOWN[v % TOWN.length] : VILL[v % VILL.length];
    if (i === 0) return developed(L) ? TOWN[v % TOWN.length] : VILL[v % VILL.length];
    return i % 3 === 2 ? MARK[v % MARK.length] : developed(L) && i === 1 ? TOWN[(v + 3) % TOWN.length] : VILL[(v + i) % VILL.length];
  }
  const LSTATE = {dev: 'flourishing', claim: 'claimed', seen: 'unclaimed', fog: 'unclaimed'};
  function worldSvg(){
    const W = K.world, byLand = K.lands.map(() => []), CS = HR * 1.5, T = terrains();
    W.cells.forEach(([c, rr, k]) => byLand[k].push([c, rr]));
    const [w, h] = hx(W.C, W.R), out = [], land = new Set(W.cells.map(([c, rr]) => c + ',' + rr));
    // open sea beyond the coast tiles: your painted ocean, repeated (one copy is about 7 hexes wide)
    const OT = CS * 10, OH = OT * OCEAN;
    out.push(`<defs><pattern id="kgOcean" width="${OT}" height="${OH}" patternUnits="userSpaceOnUse"><image href="${ART('backgrounds/ocean-tile')}" width="${OT}" height="${OH}"/></pattern></defs>
      <rect x="-2000" y="-2000" width="${w + 4000}" height="${h + 4000}" fill="url(#kgOcean)"/><g id="kgArt" pointer-events="none">`);
    // the sea near the coast as hex tiles, then the land, top to bottom so each row covers the edge of the one behind
    const near = new Set(); W.cells.forEach(([c, rr]) => nbr(c, rr).forEach(([a, b]) => { nbr(a, b).forEach(([e, f]) => near.add(e + ',' + f)); near.add(a + ',' + b); }));
    const cellsAll = [...near].map(k => k.split(',').map(Number)).filter(([c, rr]) => c >= 0 && rr >= 0 && c < W.C && rr < W.R);
    cellsAll.forEach(([c, rr]) => { if (!land.has(c + ',' + rr)) T.set(c + ',' + rr, 'sea'); });
    cellsAll.map(([c, rr]) => [c, rr, ...hx(c, rr)]).sort((a, b) => a[3] - b[3] || a[2] - b[2]).forEach(([c, rr, x, y]) => out.push(tile(T.get(c + ',' + rr), x, y, CS)));
    // each land in its own colour, faintly, so you can tell them apart (the hit areas for clicking come after the art)
    const hits = [];
    K.lands.forEach((L, k) => {
      const [col] = PAL[L.col], st = status(L), ps = byLand[k].map(([c, rr]) => { const [x, y] = hx(c, rr); return poly(x, y, HR + .6); });
      const tn = KG.rivals && KG.rivals.tint(L) || [col, .16]; if (st !== 'fog') out.push(`<g opacity="${tn[1]}">${ps.map(p => `<polygon points="${p}" fill="${tn[0]}"/>`).join('')}</g>`);
      hits.push(`<g class="kg-land" data-l="${k}">${ps.map(p => `<polygon points="${p}" fill="#fff4cf" opacity="0"/>`).join('')}</g>`);
    });
    const cell = new Map(W.cells.map(([c, rr, k]) => [c + ',' + rr, k]));
    const edges = {in: [], own: []}, realm = {};      // realm: the border around each rival's lands
    W.cells.forEach(([c, rr, k]) => { const [x, y] = hx(c, rr);
      nbr(c, rr).forEach(([a, b], i) => { const o = cell.get(a + ',' + b); if (o === k) return;
        // the shared edge of the two hexes
        const ang = [-90, 90, -150, 150, -30, 30][i] * Math.PI / 180, mx = x + Math.cos(ang) * HR * SQ3 / 2, my = y + Math.sin(ang) * HR * SQ3 / 2 * SQY, px = -Math.sin(ang) * HR / 2, py = Math.cos(ang) * HR / 2 * SQY;
        const seg = `M${(mx - px).toFixed(1)} ${(my - py).toFixed(1)}L${(mx + px).toFixed(1)} ${(my + py).toFixed(1)}`;
        const mine = claimed(K.lands[k]);
        const rv = status(K.lands[k]) === 'rival' && K.lands[k].rv; if (rv && (o == null || K.lands[o].rv !== rv)){ (realm[rv] = realm[rv] || []).push(seg); return; }
        if (mine && (o == null || !claimed(K.lands[o]))) edges.own.push(seg); else if (o == null) return; else if (status(K.lands[k]) === 'fog' && status(K.lands[o]) === 'fog') return; else if (k < o) edges.in.push(seg); }); });
    out.push(`<path d="${edges.in.join('')}" fill="none" stroke="#4a3a24" stroke-width="2.6" stroke-dasharray="7 5" stroke-linecap="round" opacity=".8" pointer-events="none"/>`);
    Object.entries(realm).forEach(([rv, d]) => out.push(`<path d="${d.join('')}" fill="none" stroke="#f3e3b5" stroke-width="6" stroke-linecap="round" pointer-events="none"/><path d="${d.join('')}" fill="none" stroke="${KG.RV[rv].col}" stroke-width="3.4" stroke-linecap="round" pointer-events="none"/>`));
    out.push(`<path d="${edges.own.join('')}" fill="none" stroke="#e8b93a" stroke-width="4.5" stroke-linecap="round" pointer-events="none"/><path d="${edges.own.join('')}" fill="none" stroke="#7a4a10" stroke-width="1.2" stroke-linecap="round" pointer-events="none"/>`);
    // settlements on the places, a pale veil over lands only discovered
    const sets = [];
    K.lands.forEach((L, k) => {
      const st = status(L);
      if (st === 'fog') return;
      if (st === 'seen') out.push(`<g opacity=".3" pointer-events="none">${byLand[k].map(([c, rr]) => { const [x, y] = hx(c, rr); return `<polygon points="${poly(x, y, HR + .6)}" fill="#eef0f2"/>`; }).join('')}</g>`);
      W.places[k].forEach(([c, rr], i) => { const [x, y] = hx(c, rr), n = settle(L, k, i), [sw] = ASZ('map/settlements/' + n);
        sets.push([y, `<g pointer-events="none"${st === 'seen' ? ' opacity=".75"' : ''}>${spr('map/settlements/' + n, x, y + CS * .3, null, {w: Math.min(sw, 340) / 258 * CS * (n === 'castle-capital' ? 1 : n.startsWith('capital-') ? 1.15 : .9)})}</g>`]); });
    });
    out.push(sets.sort((a, b) => a[0] - b[0]).map(x => x[1]).join(''));
    // the painted art above is copied into one picture once it has loaded (bakeWorld), which keeps zooming smooth
    out.push(`</g><image id="kgBake" pointer-events="none" preserveAspectRatio="none" style="display:none"/>`, hits.join(''));
    out.push(mist(byLand));
    out.push(`<g id="kgSel" pointer-events="none"></g>`);
    // labels: a land's name shows only while you point at it or have it selected (showNames), and closer in its places too
    const lab = [];
    K.lands.forEach((L, k) => {
      const st = status(L), pl = W.places[k], [x, y] = hx(...pl[0]);
      if (st === 'fog'){ lab.push(`<g class="kg-q">${spr('icons/icon-land-unclaimed', x, y + 16, 32)}<text x="${x}" y="${y + 6}" text-anchor="middle" class="kg-qt">?</text></g>`); return; }
      const tag = {dev: 'Flourishing', claim: 'Claimed', seen: 'Discovered · ' + landM(L) + '%', rival: ''}[st] + (L.seat ? ' · your seat' : ''), t4 = KG.rivals ? KG.rivals.tag(L) : '';
      lab.push(`<g class="kg-ll" data-n="${k}"><text x="${x}" y="${y - 52}" text-anchor="middle" class="kg-lt">${esc(L.name)}</text><text x="${x}" y="${y - 36}" text-anchor="middle" class="kg-ls">${[tag, t4].filter(Boolean).join(' · ')}</text></g>`);
      L.areas.forEach((a, i) => { const [px, py] = hx(...pl[i]); lab.push(`<g class="kg-pl" data-n="${k}"><text x="${px}" y="${py + 26}" text-anchor="middle" class="kg-pt">${esc(a.name)}</text>${L.rv || joined(L, i) ? '' : `<text x="${px}" y="${py + 38}" text-anchor="middle" class="kg-ps">joins at ${joinAt(L, i)}%</text>`}</g>`); });
    });
    return `<svg id="kgSvg" class="kg-svg" xmlns="http://www.w3.org/2000/svg" aria-label="Map of the realm" data-n="${K.lands.length > 10 ? 'many' : 'few'}">${out.join('')}${KG.rivals ? KG.rivals.marks() : ''}${lab.join('')}</svg>`;
  }
  // Fog over the lands not yet discovered: soft mist painted once onto a canvas (so panning stays smooth), thick in the
  // middle of a fogged land, thinning at its edges so the land shows faintly through, with a lighter layer that drifts
  let mistCache = null;
  function mist(byLand){
    const fk = K.lands.map((L, k) => status(L) === 'fog' ? k : -1).filter(k => k >= 0);
    if (!fk.length) return '';
    const id = K.seed + ':' + fk.join(',');
    if (mistCache && mistCache.id === id) return mistCache.svg;
    const cells = fk.flatMap(k => byLand[k]).map(([c, rr]) => hx(c, rr)), pad = HR * 3;
    const x0 = Math.min(...cells.map(p => p[0])) - pad, y0 = Math.min(...cells.map(p => p[1])) - pad;
    const x1 = Math.max(...cells.map(p => p[0])) + pad, y1 = Math.max(...cells.map(p => p[1])) + pad, sc = .5;
    const paint = (fn) => { const cv = document.createElement('canvas'); cv.width = Math.ceil((x1 - x0) * sc); cv.height = Math.ceil((y1 - y0) * sc);
      const ctx = cv.getContext('2d'); if (!ctx) return ''; ctx.scale(sc, sc); ctx.translate(-x0, -y0); fn(ctx); return cv.toDataURL(); };
    const puff = (ctx, x, y, rad, a, col) => { const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
      g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(.55, `rgba(${col},${(a * .65).toFixed(3)})`); g.addColorStop(1, `rgba(${col},0)`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rad, 0, 7); ctx.fill(); };
    const r = rng(K.seed + 29);
    const base = paint(ctx => {
      cells.forEach(([x, y]) => { for (let i = 0; i < 3; i++) puff(ctx, x + (r() - .5) * HR, y + (r() - .5) * HR, HR * (1.1 + r() * .45), .5, '238,241,244'); });
      // shading: blue-grey hollows and bright crowns, so it reads as cloud and not as paint
      cells.forEach(([x, y]) => { if (r() < .4) puff(ctx, x + (r() - .5) * HR, y + (r() - .5) * HR, HR * (.8 + r() * .7), .2, '178,190,205');
        if (r() < .45) puff(ctx, x + (r() - .5) * HR, y + (r() - .5) * HR, HR * (.7 + r() * .6), .45, '255,255,255'); });
    });
    const wisp = paint(ctx => { cells.forEach(([x, y]) => { if (r() < .3) puff(ctx, x + (r() - .5) * HR * 2, y + (r() - .5) * HR, HR * (1.4 + r()), .32, '255,255,255'); }); });
    const at = `x="${x0.toFixed(0)}" y="${y0.toFixed(0)}" width="${(x1 - x0).toFixed(0)}" height="${(y1 - y0).toFixed(0)}" preserveAspectRatio="none"`;
    // painted mist drifting over each fogged land
    const drift = fk.map((k, j) => { const cs = byLand[k].map(([c, rr]) => hx(c, rr)), mx = cs.reduce((a, p) => a + p[0], 0) / cs.length, my = cs.reduce((a, p) => a + p[1], 0) / cs.length;
      return [1, 2, 3].map(i => { const n = ['mist-1-thin', 'mist-2-puffy', 'mist-3-broken', 'mist-4-low-left', 'mist-5-low-right'][(j + i) % 5];
        return spr('map/fog-layers/' + n, mx + (i - 2) * HR * 1.4, my + (i - 2) * HR * .8, null, {w: HR * 9}); }).join(''); }).join('');
    const svgStr = base ? `<g class="kg-fog" pointer-events="none"><image href="${base}" ${at}/>${wisp ? `<image class="kg-wisp" href="${wisp}" ${at}/>` : ''}${drift}</g>` : '';
    mistCache = {id, svg: svgStr};
    return svgStr;
  }
  // the selected land glows gold
  let hov = -1;
  function showNames(){ S.querySelectorAll('#kgSvg [data-n].kg-ll,#kgSvg [data-n].kg-pl').forEach(g => { const n = +g.dataset.n; g.classList.toggle('show', n === hov || n === V.sel); g.classList.toggle('hov', n === hov); }); }
  function drawSel(){
    showNames();
    const g = S.querySelector('#kgSel'); if (!g) return; const k = V.sel;
    g.innerHTML = K.world.cells.filter(c => c[2] === k).map(([c, rr]) => { const [x, y] = hx(c, rr); return `<polygon points="${poly(x, y, HR)}" fill="#ffe08a" opacity=".28"/>`; }).join('');
  }

  /* ---- the map view: pan and zoom ---- */
  function fitView(){
    const [w, h] = hx(K.world.C, K.world.R), xs = [], ys = [];
    K.world.cells.forEach(([c, rr]) => { const [x, y] = hx(c, rr); xs.push(x); ys.push(y); });
    const x0 = Math.min(...xs) - 120, x1 = Math.max(...xs) + 120, y0 = Math.min(...ys) - 120, y1 = Math.max(...ys) + 120;
    return {x: x0, y: y0, w: x1 - x0, h: y1 - y0, W: w, H: h};
  }
  // where the map opens: on your own continent, so the rivals' fog doesn't shrink it; the round button shows the whole world
  function homeView(){
    const cs = K.world.cells.filter(c => !K.lands[c[2]].home), f = V.fit; if (!cs.length || cs.length === K.world.cells.length) return {x: f.x, y: f.y, w: f.w, h: f.h};
    const ps = cs.map(([c, rr]) => hx(c, rr)), xs = ps.map(p => p[0]), ys = ps.map(p => p[1]), x0 = Math.min(...xs) - 150, y0 = Math.min(...ys) - 150;
    return {x: x0, y: y0, w: Math.max(...xs) + 150 - x0, h: Math.max(...ys) + 150 - y0};
  }
  // copy the painted map (tiles, colours, borders, settlements) into one picture: the browser then moves one image
  // when you zoom or drag, instead of redrawing hundreds. Kept while the realm looks the same.
  let BAKE = {};
  function bakeWorld(){
    const svg = S.querySelector('#kgSvg'), art = svg && svg.querySelector('#kgArt'), img = svg && svg.querySelector('#kgBake'); if (!art || !img) return;
    const key = K.seed + '|' + K.lands.map(L => status(L) + (L.rv || '')).join('') + '|' + K.lands.map(developed).join('') + '|' + K.lands.findIndex(L => L.seat);
    const show = b => { if (!S.contains(img)) return; img.setAttribute('href', b.url); ['x', 'y', 'width', 'height'].forEach((a, i) => img.setAttribute(a, b.box[i])); img.style.display = ''; art.remove(); };
    if (BAKE.key === key && BAKE.url) return show(BAKE);
    const els = [...art.querySelectorAll('image,polygon,path')], urls = [...new Set(els.filter(e => e.tagName === 'image').map(e => e.getAttribute('href')))];
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    els.filter(e => e.tagName === 'image').forEach(e => { const x = +e.getAttribute('x'), y = +e.getAttribute('y'); x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x + +e.getAttribute('width')); y1 = Math.max(y1, y + +e.getAttribute('height')); });
    // line the picture up with the ocean pattern behind it, so the two meet without a seam
    const OT = HR * 15, OH = OT * OCEAN; x0 = Math.floor(x0 / OT) * OT; y0 = Math.floor(y0 / OH) * OH; x1 = Math.ceil(x1 / OT) * OT; y1 = Math.ceil(y1 / OH) * OH;
    const big = K.lands.length > 22 ? 6144 : 4096, k = Math.min(4, big / (x1 - x0), big / (y1 - y0));
    Promise.all(urls.concat([ART('backgrounds/ocean-tile')]).map(u => new Promise(res => { const im = new Image(); im.onload = () => res([u, im]); im.onerror = () => res([u, null]); im.src = u; }))).then(list => {
      if (!S.contains(art)) return;
      const ims = new Map(list), cv = document.createElement('canvas'); cv.width = Math.round((x1 - x0) * k); cv.height = Math.round((y1 - y0) * k);
      const c = cv.getContext('2d'); c.setTransform(k, 0, 0, k, -x0 * k, -y0 * k); c.imageSmoothingQuality = 'high';
      const oc = ims.get(ART('backgrounds/ocean-tile')); if (oc) for (let x = x0; x < x1; x += OT) for (let y = y0; y < y1; y += OH) c.drawImage(oc, x, y, OT, OH);
      const alpha = e => { let a = 1; for (let n = e; n && n !== art; n = n.parentNode) if (n.getAttribute && n.getAttribute('opacity') != null) a *= +n.getAttribute('opacity'); return a; };
      els.forEach(e => { c.globalAlpha = alpha(e); const t = e.tagName;
        if (t === 'image'){ const im = ims.get(e.getAttribute('href')); if (im) c.drawImage(im, +e.getAttribute('x'), +e.getAttribute('y'), +e.getAttribute('width'), +e.getAttribute('height')); }
        else if (t === 'polygon'){ c.fillStyle = e.getAttribute('fill'); c.fill(new Path2D('M' + e.getAttribute('points').trim().split(/\s+/).join('L') + 'Z')); }
        else { const d = e.getAttribute('d'); if (!d) return; c.strokeStyle = e.getAttribute('stroke'); c.lineWidth = +e.getAttribute('stroke-width') || 1; c.lineCap = e.getAttribute('stroke-linecap') || 'butt';
          c.setLineDash((e.getAttribute('stroke-dasharray') || '').split(/[\s,]+/).filter(Boolean).map(Number)); c.stroke(new Path2D(d)); c.setLineDash([]); } });
      cv.toBlob(b => { if (!b) return; if (BAKE.url) URL.revokeObjectURL(BAKE.url); BAKE = {key, url: URL.createObjectURL(b), box: [x0, y0, x1 - x0, y1 - y0]}; show(BAKE); }, 'image/jpeg', .9);
    });
  }
  // the box actually shown, widened or heightened around its centre to keep the window's shape
  function vbFix(vb, box){ const asp = box.width / Math.max(1, box.height); let w = vb.w, h = vb.h; if (w / h < asp) w = h * asp; else h = w / asp; return {x: vb.x + (vb.w - w) / 2, y: vb.y + (vb.h - h) / 2, w, h}; }
  // the map is one baked picture, so it is simply drawn at the new view once a frame while you zoom or drag; the
  // labels' size (--k) catches up a moment after you stop, so text isn't re-laid out on every frame
  let viewT = 0, viewQ = 0;
  function applyView(){
    if (!viewQ) viewQ = requestAnimationFrame(() => { viewQ = 0; applyViewNow(true); });
    clearTimeout(viewT); viewT = setTimeout(() => applyViewNow(), 160);
  }
  function applyViewNow(moving){
    const svg = S.querySelector('#kgSvg'); if (!svg) return;
    if (!moving && viewQ){ cancelAnimationFrame(viewQ); viewQ = 0; }
    if (!V || !V.vb || !V.fit) return; const box = svg.parentNode.getBoundingClientRect(), bw = box.width, bh = box.height, f = vbFix(V.vb, box);
    svg.setAttribute('viewBox', `${f.x.toFixed(1)} ${f.y.toFixed(1)} ${f.w.toFixed(1)} ${f.h.toFixed(1)}`);
    V.shown = f; if (moving) return;
    const k = f.w / Math.max(1, bw); svg.style.setProperty('--k', k.toFixed(3));
    svg.dataset.z = k < 1.05 ? "near" : "far";
  }
  function zoom(f, cx, cy){
    const vb = V.vb, nw = Math.max(V.fit.w * .12, Math.min(V.fit.w * 1.3, vb.w * f)), nh = nw * vb.h / vb.w;
    const px = cx == null ? .5 : cx, py = cy == null ? .5 : cy;
    V.vb = {x: vb.x + (vb.w - nw) * px, y: vb.y + (vb.h - nh) * py, w: nw, h: nh}; applyView();
  }
  function bindMap(){
    const svg = S.querySelector('#kgSvg'); if (!svg) return; let drag = null;
    svg.addEventListener('wheel', e => { e.preventDefault(); const b = svg.parentNode.getBoundingClientRect(); zoom(Math.exp(e.deltaY * .0015), (e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height); }, {passive: false});
    hov = -1; showNames();
    svg.addEventListener('pointerover', e => { if (drag) return; const l = e.target.closest('.kg-land'), n = l ? +l.dataset.l : -1; if (n !== hov){ hov = n; showNames(); } });
    svg.addEventListener('pointerleave', () => { if (!drag && hov >= 0){ hov = -1; showNames(); } });
    svg.addEventListener('dragstart', e => e.preventDefault());
    svg.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); drag = {x: e.clientX, y: e.clientY, vb: {...V.vb}, moved: false}; svg.setPointerCapture(e.pointerId); });
    svg.addEventListener('pointermove', e => { if (!drag) return; const b = svg.parentNode.getBoundingClientRect(), k = V.shown ? V.shown.w / b.width : (parseFloat(svg.style.getPropertyValue('--k')) || 1), dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 5) drag.moved = true; if (drag.moved){ V.vb = {...drag.vb, x: drag.vb.x - dx * k, y: drag.vb.y - dy * k}; applyView(); } });
    svg.addEventListener('pointerup', e => { const d = drag; drag = null; if (!d || d.moved) return;
      // the pointer is captured for dragging, so the event's target is the map itself: find what lies under the pointer
      const under = document.elementFromPoint(e.clientX, e.clientY), land = under && under.closest('.kg-land'); if (land){ V.sel = +land.dataset.l; drawSel(); panel(); if (KG.fx) KG.fx('tap'); } });
    window.addEventListener('resize', applyView);
  }

  /* ---- the top bar ---- */
  function bar(){
    const n = K.lands.filter(claimed).length;
    return `<div class="kg-bar">
      <div class="kg-title"><b>${esc(K.realm)}</b><small><img class="kg-sea" src="${ART('icons/icon-season-' + SEASONS[K.season].toLowerCase())}" alt="">Year ${K.year} · Month ${K.month} · ${SEASONS[K.season]}${K.golden ? ' · ' + esc(K.golden.title) : ''}</small></div><span class="g-bar-sp"></span>
      <div class="kg-res"><span class="kg-chip"><i class="kg-gold"></i><b>${K.gold}</b> Gold</span><span class="kg-chip"><i class="kg-fav"></i><b>${K.favor}%</b> Favor</span>${KG.on.bar.map(f => f() || '').join('')}<span class="kg-chip"><i class="kg-flag"></i><b>${n} of ${K.lands.length}</b> lands${KG.swornN && KG.swornN() ? ` · ${KG.swornN()} sworn` : ''}</span></div></div>`;
  }

  /* ---- founding: the cartographer's table is the game's start scene (GM_MENU['kingdom'] below) ---- */
  function found(){
    const seed = Math.floor(Math.random() * 1e9), size = kgSizeNow(), lands = makeLands(SIZES[size], seed);
    K = {v: 1, size, alg: {}, seed, realm: 'The Kingdom of ' + (G.title || 'Your Studies').replace(/^the /i, ''), gold: 120, favor: 60, season: 0, month: 1, t: 4, year: 1, seen: {}, own: {}, log: [], greeted: 0, decrees: 0, lands};
    K.world = genWorld(K.lands, seed); K.wv = WV;
    // your seat: the land you know best
    index(); const best = 0; K.lands[best].seat = true; K.alg[K.lands[best].id] = 60; V = {sel: best};
    KG.on.start.forEach(f => f());
    save();
    const fog = S.querySelector('#kgFog'), seal = S.querySelector('.kg-dseal');
    // the wax is pressed into a seal, then the chart flies into the fog
    if (seal) seal.classList.add('pressed'); if (KG.fx) KG.fx('wax');
    if (fog && gbMot()) setTimeout(() => { if (GMR !== R) return; fog.classList.add('go'); flyFog(S.querySelector('#kgSea'), () => { mapScreen(best); arrive(); }); }, 520); else mapScreen(best);
  }
  // Founding: the whole screen flies into the fog. Clouds billow out from the chart until they fill it, then they
  // thin and part, drifting away to the edges, while the continent comes up from far below.
  function flyFog(from, then){
    const b = from ? from.getBoundingClientRect() : {left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0};
    const cx = b.left + b.width / 2, cy = b.top + b.height / 2, W = innerWidth, H = innerHeight, r = rng(Date.now() & 0xffff), puffs = [];
    // mist closes in from every edge until the screen is all fog, holds while the map is drawn underneath, then parts from
    // the middle outward and rushes past, as if you flew through it
    for (let row = 0; row < 5; row++) for (let col = 0; col < 6; col++){
      const x = (col + .5 + (r() - .5) * .5) * W / 6, y = (row + .5 + (r() - .5) * .5) * H / 5, sz = Math.max(W, H) * (.5 + r() * .25), ex = x - W / 2, ey = y - H / 2;
      puffs.push(`<img src="${ART('map/fog-layers/' + ['mist-1-thin', 'mist-2-puffy', 'mist-3-broken', 'mist-4-low-left', 'mist-5-low-right'][(row * 6 + col + row) % 5])}" alt="" style="--x:${x.toFixed(0)}px;--y:${y.toFixed(0)}px;--s:${sz.toFixed(0)}px;--ix:${(ex * .9).toFixed(0)}px;--iy:${(ey * .9).toFixed(0)}px;--ox:${(ex * 1.4).toFixed(0)}px;--oy:${(ey * 1.4).toFixed(0)}px;transition-delay:${(r() * .2).toFixed(2)}s">`); }
    const el = document.createElement('div'); el.className = 'kg-flyfog'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = '<b></b>' + puffs.join('');
    document.body.appendChild(el); if (KG.fx) KG.fx('fog');
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('in')));
    setTimeout(() => { if (GMR === R) then(); }, 1250);
    setTimeout(() => { el.classList.remove('in'); el.classList.add('out'); }, 1450);
    setTimeout(() => el.remove(), 3700);
  }
  // coming out of the fog: the view starts far above the continent and settles on the whole realm
  function arrive(){
    const f = homeView(), c = {x: f.x + f.w / 2, y: f.y + f.h / 2}, t0 = performance.now(), D = 2000;
    const step = now => { if (GMR !== R || !S.querySelector('#kgSvg')) return; const p = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - p, 3), k = 3 - 2 * e;
      V.vb = {w: f.w * k, h: f.h * k, x: c.x - f.w * k / 2, y: c.y - f.h * k / 2}; applyView(); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }

  /* ---- the map screen ---- */
  function mapScreen(sel){
    index();
    V = {screen: 'map', sel: sel != null ? sel : (V && V.sel != null ? V.sel : K.lands.findIndex(L => L.seat))};
    S.innerHTML = `<div class="kg kg-map">${bar()}<div class="kg-body"><div class="kg-view" id="kgView">${worldSvg()}
      <div class="kg-zoom"><button class="kg-mapbtn" data-kg="zfit" aria-label="The whole realm">⤢</button></div><button class="kg-go kg-mapend" data-kg="endss" title="Collect the harvest and move on without holding a council">End the month</button></div>
      <aside class="kg-side" id="kgSide"></aside></div></div>`;
    V.fit = fitView(); V.vb = homeView();
    applyViewNow(); bindMap(); drawSel(); panel(); bakeWorld();
    requestAnimationFrame(applyView);
    KG.on.map.forEach(f => f());
  }
  function panel(){
    const L = K.lands[V.sel], st = status(L), m = landM(L), side = S.querySelector('#kgSide'); if (!side) return;
    const greet = !K.greeted ? `<div class="kg-advice">${face('Aldric', 44)}<p>“Welcome home, Your Majesty. This is ${esc(K.lands.find(x => x.seat).name)}, your seat. Past our borders it’s all fog for now. Rule well and our riders will push it back.” <i>Chancellor Aldric</i></p></div>` : '';
    const warn = KG.rivals ? KG.rivals.alerts() : '';
    if (st === 'rival'){ side.innerHTML = greet + warn + KG.rivals.panel(L); return; }
    if (st === 'fog'){ side.innerHTML = `${greet}${warn}<small class="kg-kick">Under fog</small><h2>Uncharted land</h2>
      <div class="kg-advice">${face('Vex', 44)}<p>“Nothing my riders send into that fog comes back with a map, Your Majesty. Not yet.” <i>Spymaster Vex</i></p></div>`; return; }
    side.innerHTML = `${greet}${warn}<small class="kg-kick"><img class="kg-lsi" src="${ART(L.seat ? 'icons/icon-capital' : 'icons/icon-land-' + LSTATE[st])}" alt="">${{dev: 'Flourishing province', claim: 'Province', seen: 'Discovered'}[st]}${L.seat ? ' · your seat' : ''}</small><h2>${esc(L.name)}</h2>
      <div class="kg-mb"><div><span>Allegiance</span><b>${m}%</b></div><div class="kg-bar2"><i style="width:${m}%"></i><em style="left:60%"></em><em style="left:85%"></em></div>
      <small>${st === 'seen' ? 'Hold council here: wise rulings win its people over. They kneel at 60%.' : st === 'claim' ? 'It flourishes at 85%.' : 'It flourishes.'}</small></div>
      ${KG.on.panel.map(f => f(L, st) || '').join('')}
      <button class="kg-go kg-council" data-kg="council" ${R.pool.length ? '' : 'disabled'}><img src="${ART('icons/icon-council')}" alt="">Hold council on ${esc(L.name)}</button><small class="kg-turnnote">${R.pool.length ? `${Math.min(PER, R.pool.length)} questions. The month ends when the council closes.` : 'You have no questions to bring here yet.'}</small>
      <small class="kg-kick">Places</small><div class="kg-places">${L.areas.map((a, i) => { const jn = joined(L, i), at = joinAt(L, i), f = Math.min(100, Math.round(100 * m / at)); return `<button class="kg-place" data-kg="fly" data-i="${i}"><span><b>${esc(a.name)}</b><em>${jn ? 'Joined' : 'At ' + at + '%'}</em></span><small>${jn ? 'Its fields are yours to build on.' : `Joins you when the allegiance reaches ${at}%.`}</small><i><u style="width:${jn ? 100 : f}%;background:${jn ? '#6f9a45' : '#b8a070'}"></u></i></button>`; }).join('')}</div>`;
  }
  // to a land from anywhere on the map: select it and bring it to the middle
  function goLand(k){ V.sel = k; drawSel(); panel(); const [x, y] = hx(...K.world.places[k][0]), svg = S.querySelector('#kgSvg'); V.vb = {...V.vb, x: x - V.vb.w / 2, y: y - V.vb.h / 2}; svg.classList.add('kg-ease'); applyView(); gmLater(() => svg.classList.remove('kg-ease'), 500); }
  function flyTo(i){
    const [x, y] = hx(...K.world.places[V.sel][i]), w = V.fit.w * .3, h = w * V.vb.h / V.vb.w;
    V.vb = {x: x - w / 2, y: y - h / 2, w, h}; const svg = S.querySelector('#kgSvg'); svg.classList.add('kg-ease'); applyView(); gmLater(() => svg.classList.remove('kg-ease'), 500);
  }

  /* ---- advisors ---- */
  const FACES = {
    Hesta: `<rect width="40" height="40" fill="#e8c9a0"/><path d="M4 40 q0 -10 16 -12 q16 2 16 12z" fill="#a8693f" stroke="${OL}" stroke-width="1.5"/><circle cx="20" cy="19" r="9" fill="#d9a878" stroke="${OL}" stroke-width="1.5"/><path d="M10 18 q0 -11 10 -11 q10 0 10 11 q-4 -5 -10 -5 q-6 0 -10 5z" fill="#8a3a2a" stroke="${OL}" stroke-width="1.5"/><circle cx="17" cy="20" r="1.2" fill="${OL}"/><circle cx="23" cy="20" r="1.2" fill="${OL}"/><path d="M17 24 q3 2 6 0" stroke="${OL}" stroke-width="1.2" fill="none"/>`,
    Coin: `<rect width="40" height="40" fill="#f3e3b5"/><path d="M4 40 q0 -10 16 -12 q16 2 16 12z" fill="#c9a24a" stroke="${OL}" stroke-width="1.5"/><circle cx="20" cy="35" r="2.5" fill="#e8b93a" stroke="${OL}" stroke-width="1"/><circle cx="20" cy="18" r="9.5" fill="#f0cfa8" stroke="${OL}" stroke-width="1.5"/><path d="M10.5 17 q1 -4 3 -5 M29.5 17 q-1 -4 -3 -5" stroke="#9a8a7a" stroke-width="2.5" fill="none"/><circle cx="16.5" cy="18" r="2.6" fill="none" stroke="${OL}" stroke-width="1.2"/><circle cx="23.5" cy="18" r="2.6" fill="none" stroke="#c9a24a" stroke-width="1.6"/><path d="M15 23 q5 3 10 0 q-2 2 -5 2 q-3 0 -5 -2z" fill="#9a8a7a" stroke="${OL}" stroke-width="1"/>`,
    Maren: `<rect width="40" height="40" fill="#d8e8c8"/><path d="M4 40 q0 -10 16 -12 q16 2 16 12z" fill="#5a8f3c" stroke="${OL}" stroke-width="1.5"/><path d="M8 30 Q6 8 20 6 Q34 8 32 30 Q28 16 20 15 Q12 16 8 30Z" fill="#4a7a30" stroke="${OL}" stroke-width="1.5"/><circle cx="20" cy="20" r="8.5" fill="#f0cfa8" stroke="${OL}" stroke-width="1.5"/><path d="M12 20 q1 -8 8 -8 q7 0 8 8 q-3 -4 -8 -4 q-5 0 -8 4z" fill="#3a2a20"/><circle cx="17" cy="21" r="1.1" fill="${OL}"/><circle cx="23" cy="21" r="1.1" fill="${OL}"/><path d="M18 25 q2 1.4 4 0" stroke="${OL}" stroke-width="1.1" fill="none"/>`,
    Vex: `<rect width="40" height="40" fill="#3a3046"/><path d="M4 40 q0 -10 16 -12 q16 2 16 12z" fill="#2a2234" stroke="#140f14" stroke-width="1.5"/><path d="M7 32 Q5 6 20 4 Q35 6 33 32 Q28 18 20 17 Q12 18 7 32Z" fill="#4a3a5c" stroke="#140f14" stroke-width="1.5"/><path d="M12 30 q0 -12 8 -12 q8 0 8 12 q-4 2 -8 2 q-4 0 -8 -2z" fill="#c8a888" stroke="#140f14" stroke-width="1.2"/><path d="M12 22 q8 -4 16 0 v3 q-8 -3 -16 0z" fill="#2a2234"/><circle cx="23.5" cy="24.5" r="1.3" fill="#e8f0ff"/><path d="M17 29 q3 1.2 6 -.5" stroke="#140f14" stroke-width="1.1" fill="none"/>`,
    Aldric: `<rect width="40" height="40" fill="#c8d4e8"/><path d="M4 40 q0 -10 16 -12 q16 2 16 12z" fill="#3f6aa8" stroke="${OL}" stroke-width="1.5"/><path d="M14 30 q6 3 12 0" stroke="#c9a24a" stroke-width="2" fill="none"/><circle cx="20" cy="17" r="9" fill="#f0cfa8" stroke="${OL}" stroke-width="1.5"/><path d="M11 15 q1 -8 9 -8 q8 0 9 8 q-4 -4 -9 -4 q-5 0 -9 4z" fill="#a8a8a8" stroke="#6a6a6a" stroke-width="1.2"/><path d="M13 21 q7 12 14 0 q-3 3 -7 3 q-4 0 -7 -3z" fill="#d8d8d8" stroke="#8a8a8a" stroke-width="1.2"/><circle cx="16.5" cy="17" r="1.2" fill="${OL}"/><circle cx="23.5" cy="17" r="1.2" fill="${OL}"/>`,
  };
  const TITLE = {Aldric: 'Chancellor Aldric', Coin: 'Treasurer Coin', Maren: 'Scholar Maren', Vex: 'Spymaster Vex', Hesta: 'Master Builder Hesta'};
  const face = (n, s) => `<img class="kg-face" src="${ART('portrait-' + n.toLowerCase())}" width="${s}" height="${s}" alt="" aria-hidden="true">`;
  /* ---- the throne room: the court seen from your throne ---- */
  // a person, standing, feet at (x, y), drawn at scale k: a long robe, arms, a head with hair, and what they hold
  function pp(x, y, k, o){
    const sk = o.skin || '#f0cfa8', ol = OL, h = o.hair || '#6a4a2a';
    const hold = {scroll: '<rect x="14" y="-62" width="9" height="26" rx="4" fill="#f6ecd0" stroke="#7a5a2a" stroke-width="2"/><path d="M16 -50 h5" stroke="#a8322d" stroke-width="2"/>',
      ledger: '<rect x="8" y="-60" width="20" height="24" rx="2" fill="#8a3a2a" stroke="#4a1a10" stroke-width="2"/><path d="M12 -54 h12 M12 -48 h9" stroke="#e8c35a" stroke-width="1.6"/>',
      book: '<path d="M4 -58 L18 -54 L32 -58 V-38 L18 -34 L4 -38Z" fill="#f6ecd0" stroke="#5a3a1a" stroke-width="2"/><path d="M18 -54 V-34" stroke="#5a3a1a" stroke-width="1.5"/>',
      letter: '<path d="M10 -58 h20 v14 h-20z" fill="#f0e6d0" stroke="#3a2e40" stroke-width="2"/><path d="M10 -58 l10 8 l10 -8" fill="none" stroke="#3a2e40" stroke-width="1.6"/><circle cx="20" cy="-46" r="2.5" fill="#a8322d"/>',
      spear: '<path d="M20 -150 V4" stroke="#6a4a2a" stroke-width="3.5"/><path d="M20 -168 L26 -148 L14 -148Z" fill="#c8ccd4" stroke="#4a4e58" stroke-width="2"/>',
      quill: '<path d="M14 -52 Q26 -72 30 -80 Q24 -66 18 -50Z" fill="#fff" stroke="#6a6a6a" stroke-width="1.4"/>'}[o.item] || '';
    const head = o.helm ? `<path d="M-13 -102 Q-13 -120 0 -121 Q13 -120 13 -102 Z" fill="#9aa0aa" stroke="#4a4e58" stroke-width="2"/><path d="M0 -121 V-130" stroke="#a8322d" stroke-width="4" stroke-linecap="round"/>`
      : o.hood ? `<path d="M-17 -84 Q-19 -122 0 -124 Q19 -122 17 -84 Q10 -104 0 -105 Q-10 -104 -17 -84Z" fill="${o.hood}" stroke="${ol}" stroke-width="2"/>`
      : `<path d="M-13 -102 Q-12 -119 0 -119 Q12 -119 13 -102 Q7 -110 0 -110 Q-7 -110 -13 -102Z" fill="${h}" stroke="${ol}" stroke-width="1.6"/>`;
    const crown = o.circlet ? '<path d="M-10 -114 L-6 -121 L0 -115 L6 -121 L10 -114Z" fill="#e8b93a" stroke="#8a6512" stroke-width="1.4"/>' : '';
    return `<g class="kg-pp${o.cls ? ' ' + o.cls : ''}" transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) scale(${k.toFixed(3)})"${o.d != null ? ` style="animation-delay:${o.d}s"` : ''}>
      <ellipse cy="2" rx="24" ry="6" fill="#000" opacity=".22"/>
      <path d="M-5.5 -88 V-74 H5.5 V-88Z" fill="${sk}" stroke="${ol}" stroke-width="1.6"/><path d="M-15 -76 Q0 -84 15 -76" fill="none" stroke="${o.trim || ol}" stroke-width="${o.trim ? 3 : 0}"/>
      <path d="M-20 0 L-15 -76 Q0 -84 15 -76 L20 0Z" fill="${o.robe}" stroke="${ol}" stroke-width="2.2" stroke-linejoin="round"/>
      ${o.trim ? `<path d="M0 -80 V0" stroke="${o.trim}" stroke-width="5"/><path d="M-20 -3 H20" stroke="${o.trim}" stroke-width="4"/>` : ''}
      <path d="M-15 -72 Q-24 -52 -12 -42" stroke="${o.robe}" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M15 -72 Q24 -56 18 -44" stroke="${o.robe}" stroke-width="9" fill="none" stroke-linecap="round"/>
      ${o.item === 'spear' ? `<g transform="translate(-2 0)">${hold}</g>` : ''}
      <circle cx="-12" cy="-42" r="4.5" fill="${sk}" stroke="${ol}" stroke-width="1.4"/><circle cx="18" cy="-44" r="4.5" fill="${sk}" stroke="${ol}" stroke-width="1.4"/>
      ${o.item && o.item !== 'spear' ? hold : ''}
      <circle cy="-98" r="14" fill="${sk}" stroke="${ol}" stroke-width="2"/>${head}${crown}
      <circle cx="-5" cy="-97" r="1.8" fill="${ol}"/><circle cx="5" cy="-97" r="1.8" fill="${ol}"/><path d="${o.helm ? 'M-4 -90 H4' : 'M-4 -91 Q0 -88 4 -91'}" stroke="${ol}" stroke-width="1.6" fill="none" stroke-linecap="round"/>${o.helm ? `<path d="M-13 -103 V-92 M13 -103 V-92" stroke="#9aa0aa" stroke-width="4" stroke-linecap="round"/><path d="M-8 -101 H8" stroke="#6a5a4a" stroke-width="2" opacity=".6"/>` : ''}
      ${o.beard ? `<path d="M-9 -92 Q0 -76 9 -92 Q0 -86 -9 -92Z" fill="${o.beard}" stroke="${ol}" stroke-width="1.2"/>` : ''}
    </g>`;
  }
  // each advisor in full, matching their portraits
  const BODY = {Aldric: {robe: '#3f6aa8', trim: '#c9a24a', hair: '#a8a8a8', beard: '#c8c8c8', item: 'scroll'},
    Coin: {robe: '#c9a24a', trim: '#8a6512', hair: '#9a8a7a', item: 'ledger'},
    Maren: {robe: '#5a8f3c', hood: '#4a7a30', item: 'book'},
    Vex: {robe: '#2a2234', hood: '#4a3a5c', skin: '#c8a888', item: 'letter'},
    Hesta: {robe: '#a8693f', hair: '#8a3a2a', item: 'scroll'}};
  // the great hall, seen from your throne: the advisor bringing this petition on the carpet before you, two nobles at a
  // time along the sides, guards flanking them, petitioners from the land waiting front right, the scribe front left
  function court(L, who, i = 0){
    const W = 1376, H = 768, n = who.toLowerCase(), r = rng(K.seed + 77 + i), out = [];
    out.push(`<image href="${ART('backgrounds/great-hall')}" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice"/>`);
    // a banner in the colour of the land holding council
    out.push(`<g transform="translate(688 66)"><path d="M-26 0 H26 V110 L0 94 L-26 110Z" fill="${PAL[L.col][0]}" stroke="#2b2418" stroke-width="3"/><path d="M0 30 l12 22 l-12 22 l-12 -22z" fill="#e8b93a" stroke="#8a6512" stroke-width="2"/></g>`);
    // the court around the carpet (the advisor speaking stands in front of all this, over the text box)
    const at = [], nob = [(i * 2) % 4, (i * 2 + 1) % 4], pet = [(i + 1) % 3, (i + 2) % 3];
    at.push([540, spr('court/noble-' + (nob[0] + 1), 520, 540, 260, {cls: 'kg-crowd'})], [540, spr('court/noble-' + (nob[1] + 1), 856, 540, 260, {cls: 'kg-crowd', flip: 1})]);
    at.push([600, spr('guards/guard-' + (i % 3 + 1), 360, 600, 340, {cls: 'kg-guard'})], [600, spr('guards/guard-' + ((i + 1) % 3 + 1), 1016, 600, 340, {cls: 'kg-guard', flip: 1})]);
    at.push([680, spr('court/petitioner-' + (pet[0] + 1), 1150, 700, 440, {cls: 'kg-crowd kg-peti', flip: 1})], [690, spr('court/petitioner-' + (pet[1] + 1), 1275, 712, 460, {cls: 'kg-crowd kg-peti', flip: 1})]);
    at.push([700, spr('court/scribe', 170, 720, 460, {cls: 'kg-scribe'})]);
    out.push(at.sort((a, b) => a[0] - b[0]).map(x => x[1]).join(''));
    return `<svg class="kg-courtsc" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-label="The great hall: your court gathered along the carpet, ${TITLE[who]} before the throne, and petitioners from ${esc(L.name)} waiting">${out.join('')}</svg>`;
  }
  // what the advisors say when they bring a petition, a set of lines for each advisor and kind of petition (n is the
  // town that sends it). Lines are dealt like the questions: from a shuffled deck kept in the save, so the same words
  // only come back once the others have all been said, and never twice in a row.
  const SAY = {
    tf: [[n => '“Your Majesty, the guild insists that…”', n => '“They beg you to make it law.”'],
      [n => `“The elders of ${n} hold this to be true:”`, n => '“Shall it stand, Your Majesty?”'],
      [n => `“A crier in ${n} has been shouting this in the square all week:”`, n => '“Is he right?”'],
      [n => `“The guild of ${n} wants this written into the town charter:”`, n => '“Is it true, or do I tear it up?”'],
      [n => `“Someone nailed this to every door in ${n}:”`, n => '“Do we let it stay up, Your Majesty?”'],
      [n => `“Two magistrates of ${n} have argued over this for a month:”`, n => '“True or false? Your word ends it.”'],
      [n => `“The town council of ${n} would like it made law that…”`, n => '“I said I’d ask you first.”']],
    vexOdd: [n => '“My spies bring word, Your Majesty, but one report rings false. Judge it:”',
      n => `“Most of what came back from ${n} is true. Not all of it. Judge:”`,
      n => `“Someone in ${n} is feeding my people bad news. Which part doesn’t hold?”`,
      n => `“A forger in ${n} slipped something in with the honest reports. Pick it out:”`,
      n => `“My people in ${n} can’t tell which of these is wrong, Your Majesty. Can you?”`,
      n => '“One of my informants is lying to me. I’d like to know which story is his:”'],
    maren: [n => `“The scholars of ${n} put a question to the throne:”`,
      n => `“The school at ${n} has argued over this all winter, Your Majesty. They want your answer:”`,
      n => `“A letter from the library at ${n}. They’ve asked the crown to settle it:”`,
      n => `“Your Majesty, the students of ${n} can’t agree on this, and neither can their masters:”`,
      n => `“I found this in the margin of a manuscript from ${n}. I’d like your reading of it:”`,
      n => `“The tutors of ${n} sent this under seal. They’ll teach whatever you rule:”`,
      n => `“The archive keepers at ${n} have a gap in their records, Your Majesty. Help me fill it:”`,
      n => `“I’ll admit I want to hear you answer this one myself. It came from ${n}:”`],
    aldric: [n => `“A matter from ${n} awaits your judgment, Your Majesty:”`,
      n => `“The elders of ${n} have come to the hall. They’ll wait as long as it takes:”`,
      n => `“Your Majesty, the magistrates of ${n} have passed this one up to the throne:”`,
      n => `“${n} asks for a ruling. I told them you’d hear it today:”`,
      n => `“One more from ${n}, Your Majesty. The reeve rode two days to bring it:”`,
      n => `“The court has heard both sides from ${n}. Now they want yours:”`,
      n => `“I’ve read this petition from ${n} twice, Your Majesty. Better you hear it plainly:”`,
      n => `“${n} has been patient about this one. Let’s not make them wait longer:”`],
    coinSum: [n => '“The ledgers will not balance until this is settled, Your Majesty:”',
      n => `“I’ve run the sums from ${n} three times and got three answers. Your Majesty?”`,
      n => `“The counting house of ${n} needs a figure, and they need it right:”`,
      n => `“Numbers from ${n}, Your Majesty. Get these wrong and someone pays twice:”`,
      n => `“The tax rolls of ${n} are waiting on this one figure:”`,
      n => `“A merchant from ${n} swears by his numbers. I don’t. Check them for me:”`],
    coin: [n => `“Before I loosen the purse for ${n}, Your Majesty, settle this:”`,
      n => `“${n} wants silver for this. I want an answer first:”`,
      n => `“Every coin I send to ${n} should buy something wise. Rule on this:”`,
      n => `“The guildmasters of ${n} have their hands out again, Your Majesty. Answer them:”`,
      n => `“I’ll open the strongbox for ${n} once this is decided:”`,
      n => `“${n} keeps asking the treasury this. Perhaps they’ll take it better from you:”`,
      n => `“It costs less to rule well now than to fix it later, Your Majesty. From ${n}:”`],
    vex: [n => `“My spies bring word from ${n}, Your Majesty. Judge what they found:”`,
      n => `“Someone in ${n} has been asking questions. Here’s one of them:”`,
      n => `“I had a man listening in a tavern in ${n}. He came back with this:”`,
      n => `“Quietly, Your Majesty. This came out of ${n} sewn into a boot:”`,
      n => `“My people in ${n} want to know which way to lean. Tell them:”`,
      n => `“A letter from ${n} we weren’t meant to read. It asks this:”`,
      n => `“${n} is whispering about this. I’d rather they heard the truth from you:”`],
    good: ['Wisely judged.', 'The hall applauds.', 'A sound ruling.', 'The scribe writes it down with a flourish.', 'The court nods along.', 'Well ruled, Your Majesty.'],
    bad: ['The court murmurs.', 'Someone at the back of the hall coughs.', 'The scribe hesitates before writing it down.', 'A few nobles trade a look.', 'The hall goes quiet.', 'That will be talked about.']
  };
  function sayPick(key){
    const n = SAY[key].length, D = K.say || (K.say = {}), d = D[key] = (D[key] || []).filter(i => i < n);
    if (!d.length){ d.push(...shuffled([...Array(n).keys()], Math.random() * 1e9 | 0)); if (n > 1 && d[0] === D['l' + key]) d.push(d.shift()); }
    return D['l' + key] = d.shift();
  }
  // a petition's words are picked once, so going back to it (or checking who brings the next one) keeps them
  function said(key, slot){ const M = V.said || (V.said = {}), k = slot + '|' + key; if (M[k] == null) M[k] = sayPick(key); return SAY[key][M[k]]; }
  // who brings a question, and how they frame it (the question itself is never changed)
  function framing(q, a, i = V && V.qs ? V.qs.indexOf(q) : -1){
    const t = gmPlain(q.q), isTF = q.ch.length === 2 && q.ch.every(c => /^(true|false)$/i.test(gmPlain(c)));
    const plan = isTF ? ['Aldric', 'tf', 'The guild petitions'] : /\b(not|except|false|least likely|incorrect)\b/i.test(t) ? ['Vex', 'vexOdd', 'The spymaster reports']
      : [['Maren', 'maren', 'The scholars ask'], ['Aldric', 'aldric', 'The chancellor brings'], ['Coin', q.ch.some(c => /[$%]|\d/.test(gmPlain(c))) ? 'coinSum' : 'coin', 'The treasury asks'],
        ['Vex', 'vex', 'The spymaster reports']][(V && V.adv || [0, 1, 2, 3])[(i < 0 ? 0 : i) % 4]];
    const [who, key, kind] = plan;
    return {who, kind, key, words: () => { const w = said(key, i); return Array.isArray(w) ? {pre: w[0](a.name), post: w[1](a.name)} : {pre: w(a.name), post: ''}; }};
  }

  /* ---- the Council: five petitions from one land ---- */
  // every council draws from one deck holding all the realm's questions, shuffled; the whole deck is asked before any
  // question comes round again, then it is shuffled anew. A missed question goes back in a dozen petitions on.
  function pickQs(n = PER){
    const by = new Map(R.pool.map(q => [qkey(q), q])), out = [];
    K.deck = (K.deck || []).filter(k => by.has(k));
    while (out.length < Math.min(n, by.size)){
      if (!K.deck.length) K.deck = shuffled([...by.keys()], Math.random() * 1e9 | 0).filter(k => !out.some(q => qkey(q) === k));
      if (!K.deck.length) break;
      const k = K.deck.shift(); if (!out.some(q => qkey(q) === k)) out.push(typeof gmShuffleQ === 'function' ? gmShuffleQ(by.get(k)) : by.get(k)); }
    save(); return out;
  }
  function reDeal(q){ const k = qkey(q); K.deck = (K.deck || []).filter(x => x !== k); K.deck.splice(Math.min(12, K.deck.length), 0, k); save(); }
  function council(){
    const L = K.lands[V.sel]; if (!R.pool.length) return;
    const qs = pickQs(), units = [...new Set(qs.map(topicOf))];
    const before = {land: alg(L), joined: L.areas.map((a, j) => joined(L, j)), units: units.map(t => [t, unitM(t)]), st: status(L), stAll: K.lands.map(status)};
    V = {...V, screen: 'council', said: {}, L, qs, adv: shuffled([0, 1, 2, 3], Math.random() * 1e9 | 0), i: 0, decree: false, decreeUsed: false, got: {gold: 0, favor: 0}, right: 0, before, ans: null};
    K.greeted = 1; V.enter = 1; keepSitting(); petition();
  }
  // a council left halfway is picked up at the same petition when you come back (K.sit)
  function keepSitting(done){ K.sit = {l: V.sel, keys: V.qs.map(qkey), i: V.i + (done ? 1 : 0), adv: V.adv, used: V.decreeUsed, got: V.got, right: V.right, before: V.before}; save(); }
  function resume(){
    const s = K.sit, by = s && new Map(R.pool.map(q => [qkey(q), q])), L = s && K.lands[s.l]; if (!s) return false;
    const qs = s.keys.map(k => by.get(k)); if (!L || qs.some(q => !q)){ K.sit = null; save(); return false; }
    V = {screen: 'council', sel: s.l, L, qs: qs.map(q => typeof gmShuffleQ === 'function' ? gmShuffleQ(q) : q), adv: s.adv, i: s.i, decree: false, decreeUsed: s.used, got: s.got, right: s.right, before: s.before, ans: null};
    if (V.i >= V.qs.length) endCouncil(); else { V.enter = 1; petition(); } return true;
  }
  // which of the land's towns sends a petition: the same town for the same question, so it reads the same each time
  function areaOf(L, q){ const k = qkey(q); let h = 0; for (let i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) | 0; return L.areas[Math.abs(h) % L.areas.length]; }
  function petition(){
    const L = V.L, q = V.qs[V.i], a = areaOf(L, q), f = framing(q, a, V.i); Object.assign(f, f.words()); gmSeen(q);
    V.who = f.who; const enter = V.enter; V.enter = 0;
    // like a visual novel: the hall blurs behind, the advisor stands full height over the text box at the bottom
    S.innerHTML = `<div class="kg kg-court">${bar()}<div class="kg-scene kg-vn">${court(L, f.who, V.i)}
      <img class="kg-vnchar${enter ? ' kg-enter' : ''}" id="kgAdv" src="${ART('advisors/' + f.who.toLowerCase() + '-neutral')}" alt="${TITLE[f.who]}">
      <div class="kg-hall">
      <div class="kg-pet kg-vnbox">
        <div class="kg-vnname"><b>${TITLE[f.who]}</b><small>${f.kind} · ${esc(a.name)}</small></div><small class="kg-pn">Petition ${V.i + 1} of ${V.qs.length}</small><div class="kg-vnscroll">
        <p class="kg-frame">${f.pre}</p>
        <div class="kg-qbox">${typeof qInline === 'function' ? qInline(q.q) : esc(gmPlain(q.q))}</div>
        ${f.post ? `<p class="kg-frame">${f.post}</p>` : ''}
        <div class="kg-ch" id="kgCh">${q.ch.map((c, k) => `<button class="kg-c" data-kg="ans" data-k="${k}">${typeof qInline === 'function' ? qInline(c) : esc(gmPlain(c))}</button>`).join('')}</div>
        <div class="kg-pfoot"><button class="kg-decree${V.decree ? ' on' : ''}" data-kg="decree" ${V.decreeUsed && !V.decree ? 'disabled' : ''}><img src="${ART('gui/seal-decree')}" alt="">${V.decree ? 'Decree sealed: triple stakes' : V.decreeUsed ? 'Decree spent this council' : 'Seal a royal decree'}</button>
          <span class="g-bar-sp"></span><small class="kg-stake">${V.decree ? 'Right: +' + gain(q, true).gold + ' Gold, +' + gain(q, true).favor + '% Favor · Wrong: −20 Gold, −12% Favor' : 'Right: +' + gain(q).gold + ' Gold, +' + gain(q).favor + '% Favor · Wrong: −3% Favor'}</small></div>
        <div id="kgRes"></div>
      </div></div></div></div></div>`;
    KG.on.petition.forEach(f => f(q, L));
  }
  const gain = (q, d) => { const base = 8 + Math.min(4, V.right) * 2; return d ? {gold: base * 3, favor: 6} : {gold: base, favor: 2}; };
  function answer(k){
    if (V.ans != null) return; const q = V.qs[V.i], t = topicOf(q), uB = unitM(t), aB = alg(V.L);
    // a question you got wrong before wins more people over when you get it right now
    const was = q.src && typeof inMistakes === 'function' ? inMistakes(q.src) : (own()[qkey(q)] || {}).lastOk === false;
    const ok = gmRecord(q, k); if (KG.tally) KG.tally(ok); if (!ok) reDeal(q); const d = V.decree;
    const dA = (ok ? 5 + (was ? 3 : 0) : -3) * (d ? 3 : 1); K.alg = K.alg || {}; K.alg[V.L.id] = Math.max(0, Math.min(100, aB + dA)); if (V.L.seat) K.alg[V.L.id] = Math.max(60, K.alg[V.L.id]);
    if (!q.src){ const o = own()[qkey(q)] || (own()[qkey(q)] = {seen: 0, right: 0, streak: 0, lastOk: null}); o.seen++; o.lastOk = ok; if (ok){ o.right++; o.streak++; } else o.streak = 0; }
    const held = KG.holdUp ? KG.holdUp(V.L, (ok ? 6 : -2) * (d ? 3 : 1)) : '';
    V.ans = k;
    // the court reacts: a cheer for a wise judgement, a murmur for a poor one
    const hall = S.querySelector('.kg-scene'); if (hall){ hall.classList.remove('kg-cheer', 'kg-gasp'); void hall.offsetWidth; hall.classList.add(ok ? 'kg-cheer' : 'kg-gasp'); }
    // the advisor is pleased or not
    const adv = S.querySelector('#kgAdv'); if (adv && V.who) adv.src = ART('advisors/' + V.who.toLowerCase() + (ok ? '-pleased' : '-displeased'));
    let line;
    if (ok){ const g = gain(q, d); V.right++; K.gold += g.gold; K.favor = Math.min(100, K.favor + g.favor); V.got.gold += g.gold; V.got.favor += g.favor;
      line = `<b class="kg-good">${d ? 'The decree is proclaimed!' : said('good', V.i)}</b> +${g.gold} Gold, +${g.favor}% Favor.`; }
    else { const lg = d ? 20 : 0, lf = d ? 12 : 3; K.gold = Math.max(0, K.gold - lg); K.favor = Math.max(0, K.favor - lf); V.got.gold -= lg; V.got.favor -= lf;
      line = `<b class="kg-bad">${d ? 'The decree is struck down.' : said('bad', V.i)}</b> ${lg ? `−${lg} Gold, ` : ''}−${lf}% Favor.`; }
    if (d){ V.decree = false; V.decreeUsed = true; }
    const aA = alg(V.L), uA = unitM(t);
    S.querySelectorAll('.kg-c').forEach((b, j) => { b.disabled = true; if (j === q.ok) b.classList.add('ok'); else if (j === k) b.classList.add('no'); });
    const why = q.why ? `<div class="kg-why"><small>Why</small>${typeof qInline === 'function' ? qInline(q.why) : esc(gmPlain(q.why))}</div>` : '';
    const rev = !ok && (q.review || (q.src && q.src.review)) ? `<p class="kg-note">The scribes note it for study: ${esc(gmPlain(q.review || q.src.review))}</p>` : '';
    S.querySelector('#kgRes').innerHTML = `<div class="kg-result ${ok ? 'good' : 'bad'}"><p>${line} <span class="kg-mch">Allegiance of ${esc(V.L.name)}: ${aB}% → ${aA}%${ok && was ? ' (a past mistake, put right)' : ''}</span>${held ? `<span class="kg-mch">${esc(held)}</span>` : ''}<span class="kg-mch">${esc(tlabel(t, 40))}: ${uB}% → ${uA}% known</span></p>
      ${ok ? '' : `<div class="kg-ansbox"><small>The answer</small>${typeof qInline === 'function' ? qInline(q.ch[q.ok]) : esc(gmPlain(q.ch[q.ok]))}</div>`}${why}${rev}
      <div class="kg-btns"><button class="kg-go" data-gnext>${V.i + 1 < V.qs.length ? 'Next petition' : 'Close the council'}</button></div></div>`;
    S.querySelector('.kg-decree').disabled = true;
    const sc = S.querySelector('.kg-vnscroll'), rs = S.querySelector('#kgRes'); if (sc && rs) sc.scrollTop = rs.offsetTop - sc.offsetTop - 8;
    keepSitting(1);
  }
  // the advisor who spoke walks off to the left; the next one walks in to the centre
  function next(){
    if (V.leaving) return;
    const adv = S.querySelector('#kgAdv'), more = V.i + 1 < V.qs.length;
    // the same advisor bringing the next petition too just stays where they are
    const nq = more && V.qs[V.i + 1], same = more && framing(nq, areaOf(V.L, nq), V.i + 1).who === V.who;
    if (more && same){ V.ans = null; V.i++; petition(); return; }
    if (more && adv && gbMot()){ V.leaving = 1; adv.classList.remove('kg-enter'); adv.classList.add('kg-exit'); if (KG.snd) KG.snd.steps(5);
      setTimeout(() => { V.leaving = 0; if (GMR !== R || !S.contains(adv)) return; V.ans = null; V.i++; V.enter = 1; petition(); }, 420); return; }
    V.ans = null; if (++V.i < V.qs.length){ V.enter = 1; petition(); } else endCouncil();
  }
  function endCouncil(){
    const L = V.L, B = V.before; K.sit = null;
    const {dues, news, extra} = endSeason(B.stAll);
    gmRec('kingdom', x => { x.best = Math.max(x.best || 0, K.lands.filter(claimed).length); });
    save();
    V.screen = 'summary';
    S.innerHTML = `<div class="kg kg-sum">${bar()}<div class="kg-sumwrap"><div class="kg-sumcard">
      <small class="kg-kick">The council closes · Month ${(K.month + 10) % 12 + 1} ends</small><h2>${esc(L.name)}</h2>
      <p class="kg-big">${V.right} of ${V.qs.length} petitions judged well</p>
      <div class="kg-mrow"><div><small>Allegiance of ${esc(L.name)}</small><b>${B.land}% → ${alg(L)}%</b></div><div><small>The treasury</small><b>${V.got.gold >= 0 ? '+' : ''}${V.got.gold} Gold</b></div><div><small>Dues from your provinces</small><b>+${dues} Gold</b></div><div><small>Favor</small><b>${V.got.favor >= 0 ? '+' : ''}${V.got.favor}%</b></div></div>
      ${L.areas.some((a, j) => joined(L, j) && !B.joined[j]) ? `<p class="kg-txt">${L.areas.filter((a, j) => joined(L, j) && !B.joined[j]).map(a => `<b>${esc(a.name)}</b>`).join(' and ')} ${L.areas.filter((a, j) => joined(L, j) && !B.joined[j]).length > 1 ? 'join' : 'joins'} you.</p>` : ''}
      <small class="kg-kick">What you know</small>
      <div class="kg-areas">${B.units.map(([t, m0]) => `<div><span title="${esc(tfull(t))}">${esc(tlabel(t, 48))}</span><small>${R.pool.filter(q => topicOf(q) === t).length} questions in the deck</small><b>${m0}% → ${unitM(t)}%</b></div>`).join('')}</div>
      ${news.length ? `<ul class="kg-news">${news.join('')}</ul>` : ''}${extra}
      ${gmMissedHtml(GMR.log.slice(-V.qs.length), 'kg-missed')}
      <div class="kg-btns">${claimed(L) && typeof KG.openProvince === 'function' ? `<button class="kg-go" data-kg="pv" data-l="${K.lands.indexOf(L)}">Return to ${esc(L.name)}</button><button class="kg-btn" data-kg="map">World map</button>` : `<button class="kg-go" data-kg="map">Return to the map</button>`}</div></div></div></div>`;
  }
  // a month passes (one council, or "End the month"); every third month the season changes, and K.t counts them all.
  // the names in the code still say season (endSeason, KG.on.season): claimed lands pay their dues, the lands that changed are announced, and the later parts of the
  // game (the provinces' harvests, raids, rivals) have their say. Used by the council and by "End the season".
  function endSeason(stBefore){
    const dues = K.lands.reduce((s, x) => s + (KG.contested && KG.contested(x) ? 0 : developed(x) ? 30 : claimed(x) ? 15 : 0), 0); K.gold += dues;
    const was = K.season; K.month = K.month % 12 + 1; K.t++; K.season = Math.floor((K.month - 1) / 3); if (K.month === 1) K.year++;
    const news = [];
    if (K.season !== was) news.push(`<li class="kg-n-seen"><b>${SEASONS[K.season]} begins.</b> ${['The fields are green again.', 'Long days and dry roads.', 'Winter is three months off. Fill the granaries.', 'For three months the fields give half, and your people eat twice as much.'][K.season]}</li>`);
    K.lands.forEach((x, j) => { const was = stBefore[j], now = status(x);
      if (was === now) return;
      if (now === 'dev') news.push(`<li class="kg-n-dev"><b>${esc(x.name)} flourishes!</b> Its people raise your banner over every hall.</li>`);
      else if (now === 'claim' && was !== 'dev') news.push(`<li class="kg-n-claim"><b>${esc(x.name)} kneels to the crown!</b> The province is yours.</li>`);
      else if (now === 'seen' && was === 'fog'){ K.seen[x.id] = 1; news.push(`<li class="kg-n-seen"><b>The fog lifts over ${esc(x.name)}.</b> Your riders have charted a new land.</li>`); }
      else if (now === 'rival' && was === 'fog') K.seen[x.id] = 1;
      else if (was === 'claim' && now === 'seen') news.push(`<li class="kg-n-lost"><b>${esc(x.name)} wavers.</b> Its people no longer answer to the crown.</li>`); });
    const extra = KG.on.season.map(f => f(news, was) || '').join('');
    K.lands.forEach(x => { if (x.rv && known(x)) K.seen[x.id] = 1; });
    if (KG.snd) KG.snd.bell();
    save();
    return {dues, news, extra};
  }

  // a realm founded before lands had names of their own, or drawn on the old map: same lands and mastery, new names and map
  function renew(){
    if (K.wv === WV) return;
    const names = shuffled(LANDN, K.seed), placesN = new Set(K.lands.flatMap(L => L.areas.map(a => a.name)));
    const free = names.filter(x => !placesN.has(x));
    K.lands.forEach((L, i) => { if (!L.topic){ L.topic = plain(String(L.name).replace(/^the\s+[“"](.+?)[”"]\s+section of the guide$/i, '$1')); L.name = free[i % free.length] || ('Land ' + (i + 1)); }
      L.areas.forEach(a => { a.topic = plain(String(a.topic).replace(/^the\s+[“"](.+?)[”"]\s+section of the guide/i, '$1')); }); });
    K.world = genWorld(K.lands, K.seed); K.wv = WV; save();
  }

  /* ---- beginning anew: the realm ends, and the cartographer's table opens again ---- */
  function anewAsk(){
    if (S.querySelector('.kg-modal')) return;
    S.insertAdjacentHTML('beforeend', `<div class="kg-modal" role="dialog" aria-label="Begin anew"><div class="kg-mcard">${face('Aldric', 56)}
      <small class="kg-kick">Begin anew</small><h2>Found a new realm?</h2>
      <p>“Start over, Your Majesty? Then ${esc(K.realm)} ends here. The lands, the ${K.gold} gold, all of it.”</p>
      <p>“Ilse will draw you a new map from whatever you bring her. What you’ve learned stays with you, though, so the lands you know will come back to you quickly.”</p>
      <div class="kg-mbtns"><button class="kg-leave kg-keep" data-kg="keep">Keep my realm</button><button class="kg-go" data-kg="anew2">Begin anew</button></div></div></div>`);
  }
  function anew(){
    const all = loadAll(); delete all[G.id]; store.set(KEY, all);
    K = null; V = null; mistCache = null;
    gmSetup(G, 'kingdom', S);
  }

  /* ---- start ---- */
  function start(r, st){
    R = r; S = st; G = guideById(r.gid); K = loadAll()[G.id] || null; V = null;
    st.classList.add('kg-stage');
    r.mood = () => V && V.screen === 'council' ? 'council' : (V && KG.mood && KG.mood(V.screen)) || 'main';
    if (!K || !K.lands || !K.world) found(); else { if (K.month == null){ K.t = K.year * 4 + K.season; K.month = K.season * 3 + 1; }      // a realm from when every turn was a whole month
      if (K.lands.every(L => !L.seat)) K.lands[0].seat = true; renew();
      // a realm from before allegiance: each land starts at the mastery it had, and the towns you held stay yours
      if (!K.alg){ index(); K.alg = {}; K.kept = {}; K.lands.forEach(L => { K.alg[L.id] = L.seat ? Math.max(60, mOf(L.qs)) : mOf(L.qs); K.kept[L.id] = L.areas.map((a, j) => mOf(a.qs) >= 60 ? j : -1).filter(j => j >= 0); }); save(); }
      index(); KG.on.start.forEach(f => f()); if (!resume()) mapScreen(); }
  }
  // buttons
  function act(e){
    const b = e.target.closest('[data-kg]'); if (!b || !S || !S.contains(b)) return; const a = b.dataset.kg;
    if (a === 'anew') anewAsk();
    else if (a === 'keep'){ const m = S.querySelector('.kg-modal'); if (m) m.remove(); }
    else if (a === 'anew2') anew();
    else if (a === 'zfit'){ V.vb = {x: V.fit.x, y: V.fit.y, w: V.fit.w, h: V.fit.h}; applyView(); }
    else if (a === 'fly') flyTo(+b.dataset.i);
    else if (a === 'council') council();
    else if (a === 'decree'){ if (!V.decreeUsed){ V.decree = !V.decree; petition(); } }
    else if (a === 'ans') answer(+b.dataset.k);
    else if (a === 'map') mapScreen(V.sel != null ? V.sel : null);
    else KG.on.act.forEach(f => f(a, b, e));
  }
  document.addEventListener('click', e => { if (R && GMR === R && S && S.contains(e.target)) act(e); });
  Object.assign(KG, {alg, joinAt, joined, unitM, topicOf, reDeal: q => reDeal(q), ART, ASZ, spr, tile, SQY, SEASONS, OL, PAL, pp, BODY, FACES, TITLE, face, rng, shuffled, qkey, qm, own, mOf, landM, claimed, developed, known, status, index, save, bar, mapScreen, panel, pickQs, endSeason, tlabel, tfull, hx, nbr, goLand, anew});
  // live views of the game's state (Object.assign would copy them once, so they are defined as getters)
  Object.defineProperties(KG, {K: {get: () => K, configurable: true}, R: {get: () => R, configurable: true}, S: {get: () => S, configurable: true},
    G: {get: () => G, configurable: true}, V: {get: () => V, set: v => { V = v; }, configurable: true}});
  return {start, act(){}, answer(){}, next(){ if (V && V.screen === 'council' && V.ans != null) next(); }};
})();

// What Kingdom is: ruling a realm that grows out of what you study. Its start, in words: the royal cartographer's
// table by candlelight, seen from above; a great chart of sea and fog, your chronicles (quizzes) rolled up beside it,
// Ilse the cartographer's note pinned to the corner, and a wax seal that founds the realm. The fog on the chart grows
// with the chronicles you bring. A realm already founded skips the table and opens on the map.
// the size of the world, picked with the brass survey markers on the chart (kept for next time)
// (the count includes the rivals' lands: js/gmking4.js)
const KG_SIZES = [['small', 'Small', 10], ['medium', 'Medium', 20], ['large', 'Large', 26], ['vast', 'Vast', 38]];
function kgSizeNow(){ const s = store.get('fb.kingsize', 'medium'); return KG_SIZES.some(x => x[0] === s) ? s : 'medium'; }
const kgFogFor = n => (.58 + n * .018).toFixed(2);
document.addEventListener('click', e => {
  const b = e.target.closest('.kg-desk [data-kgsize]'); if (!b) return;
  store.set('fb.kingsize', b.dataset.kgsize); const st = b.closest('.kg-desk'), n = KG_SIZES.find(x => x[0] === b.dataset.kgsize)[2];
  st.querySelectorAll('[data-kgsize]').forEach(x => x.classList.toggle('on', x === b));
  const f = st.querySelector('#kgFog'), d = st.querySelector('#kgDl'); if (f) f.style.setProperty('--s', kgFogFor(n)); if (d) d.textContent = `${n} lands lie in the fog`;
  if (typeof gsPlay === 'function') gsPlay('tap');
});
GM_MENU['kingdom'] = g => {
  const L = KG_SIZES.find(x => x[0] === kgSizeNow())[2], A = p => KGA.base + p + '.webp';
  const scroll = `<img src="${A('props/obj-scroll')}" alt="">`;
  // the table is painted at 2559 x 1438: Ilse's note, the chart and the chronicles sit where the painting leaves room
  return `<div class="kg kg-desk"><div class="kg-dstage">${['l', 'r', 't', 'b'].map(k => `<i class="kg-dwood ${k}" aria-hidden="true"></i>`).join('')}
    <div class="kg-dtop"><button class="kg-leave" data-gx="leave">← Back</button><b>The cartographer’s table</b></div>
    <div class="kg-dnote"><img class="kg-dpin" src="${A('props/pin')}" alt=""><b>Royal cartographer Ilse</b>
      <p>“Set the markers to how far the chart should reach, Your Majesty, and bring the chronicles to study from.”</p>
      <p>“Win each land in council. It kneels at 60% allegiance and flourishes at 85%.”</p></div>
    <div class="kg-dchart"><div class="kg-dcart"><b id="kgDl">${L} lands lie in the fog</b><small id="gsN" data-unit="questions charted" data-few="Bring chronicles with at least # questions"></small>
      <div class="kg-dsizes" role="group" aria-label="Size of the world">${KG_SIZES.map(([k, nm, n]) => `<button class="kg-dsize${k === kgSizeNow() ? ' on' : ''}" data-kgsize="${k}"><b>${nm}</b><small>${n} lands</small></button>`).join('')}</div></div>
      <div class="kg-fsea" id="kgSea" style="background-image:url(${A('backgrounds/sea-chart')})"><div class="kg-fog-big" id="kgFog" style="--s:${kgFogFor(L)}"><img class="kg-fogimg" src="${A('map/map-fog')}" alt="">
        ${['mist-1-thin', 'mist-2-puffy', 'mist-3-broken', 'mist-4-low-left', 'mist-5-low-right'].map((m, i) => `<img class="kg-dmist" src="${A('map/fog-layers/' + m)}" alt="" style="--i:${i}">`).join('')}</div><div class="kg-fwhite" id="kgWhite"></div></div>
      <button class="kg-dseal" data-gsgo><img class="kg-wax kg-wsoft" src="${A('props/wax-soft')}" alt=""><img class="kg-wax kg-wpress" src="${A('props/wax-pressed')}" alt=""><span>Found the realm</span></button></div>
    ${window.KG && KG.chest ? KG.chest(g) : ''}
    <div class="kg-drolls" id="gsSrc"><b class="gm-mh"><img src="${A('icons/icon-quiz')}" alt="">Your chronicles</b>${gmMenuSrc(g, {ic: scroll, all: ['Bring every chronicle', 'Roll them all back up']})}</div>
  </div></div>`;
};
GM_MENU['kingdom'].skip = g => { const all = store.get('fb.king', {}) || {}, K = all[g.id]; return !!(K && K.lands && K.world); };
// the chronicles only decide the questions now; the markers decide the size
GM_MENU['kingdom'].upd = (st, n) => { const d = st.querySelector('#kgDl'), L = KG_SIZES.find(x => x[0] === kgSizeNow())[2]; if (d) d.textContent = n < 4 ? 'The chart is still empty' : `${L} lands lie in the fog`; };

GM_PLAYS['kingdom'] = () => GB['kingdom'];
GM_LEN['kingdom'] = [];
GM_HOW['kingdom'] = 'Your questions become a realm. Pick how big the world is on the cartographer’s table: 10, 20, 26 or 38 lands, some of them held by rival realms. You start with your seat, and the other lands lie in fog. Rivals press the lands on your border, and a land’s Hold slips until you steady it in council; under 30% it is contested and pays no dues, and at 0% it falls. Their envoys bring offers and demands, and you can send your own; or march on their lands and fight for them on the hex field. Once every land is yours or sworn to you, call the Grand Council: pass it and your reign ends in a Golden Age. If Favor stays at zero for two months, the realm falls. Either way your heir carries a relic into the next one. Pick a land on the map and hold council there: your advisors bring petitions, each a question from your whole deck, and every question comes up once before any repeats. Right answers fill the treasury, win favor and win the land’s allegiance (a question you got wrong before wins it over faster); wrong ones lose a little. A land kneels to the crown at 60% allegiance and flourishes at 85%, and the fog lifts from every land that borders yours. After each council you see how well you know each unit you were asked about. Seal a royal decree to stake three times as much on one petition. Each council is a month, and your provinces pay their dues when it ends. Your realm is saved, so you can stop any time. Every land you claim is a province you can visit: a valley of hex tiles, whose towns join you one by one as its allegiance climbs toward 85%. Your workers farm the best tiles. Spend gold and stone with Master Builder Hesta on farms, mines, markets and more, and her crew builds one step for every question you get right. Pick a governor for each province, and end the month from the valley or at council: harvests come in, your people eat, and winter is hard.';
// What Kingdom is: ruling a medieval realm, riding out to win lands from the fog, and sitting in court to judge petitions.
// The map, in words: pastoral, rustic, folk, a village fair, a lilting 6/8 jig, D Dorian; recorder over a lute, a drone
//   like a hurdy-gurdy, frame drum and tambourine. No piano-like bells or synth pads, which the other games use.
// The council, in words: courtly, solemn, candlelit, deliberate; a lone lute in D minor, slow 4/4, a low reed drone,
//   one soft frame-drum beat a bar, like a herald waiting on the king's word.
// The cartographer's table, in words: candlelit, quiet, thoughtful, a quill scratching and maps unrolling, the hush
//   before something begins; slow harp runs and a low recorder over a soft drone, D minor, unhurried, no drums.
// The battlefield, in words: boots on wet ground, a line that has to hold, brave but not cheerful; a hurdy-gurdy tune in
//   D minor over its own low drone, frame drum driving hard, tambourine on the off-beats, a plucked low string underneath.
// The Grand Council, in words: past midnight, one long table, everybody tired and nobody leaving; a low recorder in
//   D minor with a slow climbing harp, and a frame drum like a heartbeat.
// The Golden Age, in words: every bell and window open, a feast day at first light; a hammered dulcimer over a harp in
//   D major, a broad 6/8, frame drum and tambourine dancing.
// The fallen realm, in words: snow falling indoors, nobody there; a single recorder over a far-off drone, long silences.
// The title, in words: first light on the castle, banners going up, a long view and a proud but unhurried walk toward it;
//   a hammered dulcimer over harp in G Mixolydian (the flat seventh keeps it old rather than grand), a deep open drone,
//   and a frame drum pacing like a slow procession.
GM_MUSIC['kingdom'] = {
  title: {   // recorded: "Sunrise Over Stone", Google Flow Music (Dec 24)
    file: 'assets/kingdom/music/title.mp3', from: 0, to: 121.03, fileVol: .45,
    bpm: 72, lead: 'dulcimer', leadVol: .9, vol: .9,
    drone: {notes: ['G2', 'D3'], v: .022, lp: 480},
    arp: {at: [0, 2, 4, 6, 8, 10, 12, 14], lo: 48, v: .042, voice: 'harp', up: 1},
    chords: ['G', 'G', 'F', 'C', 'G', 'Dm', 'F', 'G', 'C', 'G', 'F', 'Dm', 'C', 'F', 'G', 'G'],
    mel: ['D4:4 G4:6 A4:2 B4:4', 'D5:10 B4:2 A4:4', 'C5:6 A4:2 F4:8', 'G4:4 E4:4 G4:8', 'D4:4 G4:4 B4:4 D5:4', 'F5:8 E5:4 D5:4', 'C5:6 D5:2 A4:8', 'G4:12 r:4',
      'E5:6 D5:2 C5:4 G4:4', 'B4:4 D5:4 G5:8', 'F5:6 E5:2 C5:4 A4:4', 'D5:8 A4:8', 'E5:4 G5:4 E5:4 C5:4', 'A4:6 C5:2 F5:8', 'D5:4 B4:4 A4:4 G4:4', 'G4:12 r:4'],
    drums: {f: 'X.......x...x...'}, drumVol: .4,
  },
  war: {   // recorded: "Cold Ground", Google Flow Music (Dec 24)
    file: 'assets/kingdom/music/battle.mp3', from: 0.65, to: 172.19, fileVol: .45, fresh: 1,
    bpm: 126, lead: 'hurdy', leadVol: .85, vol: .85,
    drone: {notes: ['D2', 'A2'], v: .03, lp: 460},
    chords: ['Dm', 'Dm', 'C', 'Dm', 'Bb', 'C', 'Gm', 'A', 'Dm', 'F', 'C', 'Dm', 'Bb', 'Gm', 'A', 'Dm'],
    mel: ['D4:4 D4:2 F4:2 A4:4 G4:2 F4:2', 'D4:4 A4:4 A4:2 Bb4:2 A4:4', 'G4:4 E4:2 G4:2 C5:4 Bb4:2 G4:2', 'A4:8 r:4 A4:4',
      'Bb4:4 D5:2 C5:2 Bb4:4 F4:4', 'C5:4 E5:2 D5:2 C5:4 G4:4', 'Bb4:4 A4:2 G4:2 D5:6 Bb4:2', 'A4:4 C#5:4 E5:8',
      'D5:4 D5:2 F5:2 D5:4 A4:4', 'C5:4 A4:2 C5:2 F5:4 C5:4', 'E5:4 D5:2 C5:2 G4:4 C5:4', 'D5:6 A4:2 F4:4 A4:4',
      'D5:2 C5:2 Bb4:4 F4:4 Bb4:4', 'G4:2 Bb4:2 D5:4 G5:4 F5:2 D5:2', 'E5:4 C#5:4 A4:4 C#5:4', 'D5:10 r:6'],
    bass: [[0, 0, 3], [4, 0, 2], [8, 7, 3], [12, 0, 2]], bassType: 'tri',
    drums: {f: 'X..x..x.X..x..x.', j: '....x.......x...'}, drumVol: .6,
  },
  grand: {   // recorded: "Midnight Council", Google Flow Music (Dec 24)
    file: 'assets/kingdom/music/grand.mp3', from: 0, to: 179.55, fileVol: .45, fresh: 1,
    bpm: 58, lead: 'recorder', leadVol: .8, vol: .85,
    drone: {notes: ['D2', 'A2'], v: .024, lp: 360},
    arp: {at: [0, 2, 4, 6, 8, 10, 12, 14], lo: 45, v: .04, voice: 'harp', up: 1},
    chords: ['Dm', 'Bb', 'Gm', 'A', 'Dm', 'F', 'Gm', 'A', 'Bb', 'C', 'Dm', 'Dm'],
    mel: ['r:4 D4:4 F4:4 A4:4', 'Bb4:8 A4:4 F4:4', 'G4:6 A4:2 Bb4:8', 'A4:12 r:4', 'D5:6 C5:2 A4:8', 'C5:4 A4:4 F4:8', 'Bb4:4 A4:4 G4:4 D4:4', 'E4:8 C#4:8',
      'D4:4 F4:4 Bb4:8', 'C5:4 E5:4 G4:8', 'F4:4 E4:4 D4:8', 'r:16'],
    drums: {f: 'x.x.............'}, drumVol: .5,
  },
  golden: {   // recorded: "Realm of Joy", Google Flow Music (Dec 24)
    file: 'assets/kingdom/music/golden.mp3', from: 0.5, to: 119.66, fileVol: .45, fresh: 1,
    bpm: 98, n: 12, lead: 'dulcimer', leadVol: .95, vol: .9,
    drone: {notes: ['D3', 'A3'], v: .018, lp: 620},
    arp: {at: [0, 2, 4, 6, 8, 10], lo: 50, v: .05, voice: 'harp', up: 1},
    chords: ['D', 'G', 'D', 'A', 'D', 'G', 'A', 'D', 'G', 'D', 'Em', 'A', 'G', 'D', 'A', 'D'],
    mel: ['A4:4 D5:2 F#5:4 E5:2', 'D5:4 B4:2 G4:6', 'F#5:4 E5:2 D5:4 F#5:2', 'E5:6 A4:6', 'A5:4 F#5:2 D5:4 F#5:2', 'G5:4 F#5:2 E5:4 D5:2', 'C#5:4 E5:2 A5:4 G5:2', 'F#5:6 D5:6',
      'B5:4 A5:2 G5:4 B5:2', 'A5:4 F#5:2 D5:6', 'G5:4 E5:2 B4:4 E5:2', 'C#5:6 E5:6', 'D5:2 E5:2 F#5:2 G5:6', 'F#5:4 A5:2 D6:6', 'C#6:4 B5:2 A5:4 E5:2', 'D5:9 r:3'],
    drums: {f: 'x.....x.....', j: 'x...x.x...x.'}, drumVol: .45,
  },
  fallen: {   // recorded: "Empty Hall", Google Flow Music (Dec 24)
    file: 'assets/kingdom/music/fallen.mp3', from: 0.65, to: 117.63, fileVol: .36, fresh: 1,
    bpm: 50, lead: 'recorder', leadVol: .75, vol: .75,
    drone: {notes: ['D2'], v: .02, lp: 300},
    chords: ['Dm', 'Dm', 'Bb', 'Dm', 'Gm', 'Dm', 'A', 'Dm'],
    mel: ['A4:8 G4:4 F4:4', 'D4:12 r:4', 'F4:6 G4:2 D4:8', 'r:16', 'Bb4:8 A4:4 G4:4', 'F4:12 r:4', 'E4:6 F4:2 C#4:8', 'D4:12 r:4'],
  },
  menu: {   // recorded: "Royal Cartography", Google Flow Music (Dec 24)
    file: 'assets/kingdom/music/setup.mp3', from: 0.95, to: 114.94, fileVol: .4,
    bpm: 66, lead: 'recorder', leadVol: .7, vol: .8,
    drone: {notes: ['D2', 'A2'], v: .02, lp: 380},
    arp: {at: [0, 2, 4, 6, 8, 10, 12, 14], lo: 50, v: .04, voice: 'harp', up: 1},
    chords: ['Dm', 'F', 'C', 'Dm', 'Bb', 'F', 'Gm', 'A'],
    mel: ['A4:8 D5:8', 'C5:6 A4:2 F4:8', 'E5:8 G5:4 E5:4', 'D5:16', 'F5:6 D5:2 Bb4:8', 'A4:4 C5:4 F5:8', 'G5:6 F5:2 D5:8', 'E5:8 C#5:8'],
  },
  main: {   // recorded: "Hilltop Kingdom", Google Flow Music (Dec 24), the whole song, prepared with tools/loop-song.py
    file: 'assets/kingdom/music/map.mp3', from: 0, to: 179.38, fileVol: .45,
    bpm: 104, n: 12, lead: 'recorder', leadVol: .9, vol: .9,
    drone: {notes: ['D3', 'A3'], v: .022},
    arp: {at: [0, 2, 4, 6, 8, 10], lo: 50, v: .055},
    chords: ['Dm', 'C', 'Dm', 'Am', 'Dm', 'C', 'G', 'Am', 'F', 'C', 'G', 'Dm', 'F', 'G', 'Am', 'Dm'],
    mel: ['A4:2 D5:2 D5:2 F5:2 E5:2 D5:2', 'E5:2 G5:2 G5:2 E5:2 D5:2 C5:2', 'A4:2 D5:2 F5:2 A5:4 G5:2', 'E5:6 r:2 C5:2 E5:2',
      'F5:2 A5:2 A5:2 G5:2 F5:2 E5:2', 'G5:2 E5:2 C5:2 E5:2 G5:2 C6:2', 'B5:4 A5:2 G5:2 D5:2 B4:2', 'A4:6 r:6',
      'C5:2 F5:2 A5:2 C6:4 A5:2', 'G5:2 E5:2 C5:2 G5:4 E5:2', 'D5:2 G5:2 B5:2 D6:4 B5:2', 'A5:6 F5:4 E5:2',
      'F5:2 A5:2 C6:2 A5:2 F5:2 A5:2', 'G5:2 B5:2 D6:2 B5:2 G5:2 E5:2', 'E5:2 A5:2 C6:2 B5:2 A5:2 E5:2', 'D5:8 r:4'],
    drums: {f: 'x.....x.....', j: '...x.....x.x'}, drumVol: .5,
  },
  // A province, in words: a green valley at work, morning, unhurried and content; a hammered dulcimer over a harp, in
  // G Mixolydian (bright, with a folk flat seventh), a lilting 6/8, frame drum on one and four.
  prov: {   // recorded: "Green Valley Morning", Google Flow Music (Dec 24)
    file: 'assets/kingdom/music/province.mp3', from: 0.7, to: 177.43, fileVol: .45,
    bpm: 84, n: 12, lead: 'dulcimer', leadVol: .85, vol: .85,
    drone: {notes: ['G2', 'D3'], v: .02, lp: 420},
    arp: {at: [0, 3, 6, 9], lo: 55, v: .045, voice: 'harp'},
    chords: ['G', 'F', 'G', 'C', 'G', 'F', 'Am', 'D', 'C', 'G', 'F', 'G'],
    mel: ['D5:3 B4:3 G4:3 B4:3', 'C5:3 A4:3 F4:6', 'G4:3 B4:3 D5:3 G5:3', 'E5:6 C5:6',
      'D5:3 G5:3 F5:3 D5:3', 'C5:3 F5:3 A5:6', 'E5:3 C5:3 A4:6', 'F#5:6 D5:6',
      'E5:3 G5:3 C6:3 G5:3', 'D5:3 B4:3 G4:6', 'A4:3 C5:3 F5:3 E5:3', 'D5:6 G4:6'],
    drums: {f: 'x.....x.....', j: '...x.....x..'}, drumVol: .38,
  },
  // Hesta's site, in words: honest work, steady and stubborn, a little proud; a hurdy-gurdy tune in D Dorian over its own
  // drone, the mason's hammer keeping time in 4/4, no hurry, every beat a stone set.
  build: {   // recorded: "Stone Mason's Work", Google Flow Music (Dec 24)
    file: 'assets/kingdom/music/site.mp3', from: 0.45, to: 175.40, fileVol: .45,
    bpm: 92, lead: 'hurdy', leadVol: .8, vol: .8,
    drone: {notes: ['D2', 'A2'], v: .028, lp: 500},
    chords: ['Dm', 'C', 'Dm', 'Am', 'Dm', 'G', 'C', 'Dm'],
    mel: ['D4:4 F4:2 G4:2 A4:4 G4:4', 'E4:4 G4:4 C5:6 B4:2', 'A4:4 D5:4 C5:2 A4:2 G4:4', 'E4:8 r:8',
      'F4:4 A4:2 C5:2 D5:4 C5:4', 'B4:4 G4:4 D4:6 E4:2', 'G4:4 C5:4 E5:4 D5:2 C5:2', 'D5:8 A4:4 D4:4'],
    bass: [[0, 0, 8], [8, 7, 8]], bassType: 'tri',
    drums: {a: 'x...x...x...x...', f: 'x.......x.......'}, drumVol: .45,
  },
  council: {   // recorded: "Throne Room", Google Flow Music (Dec 24)
    file: 'assets/kingdom/music/council.mp3', from: 0.85, to: 184.02, fileVol: .45,
    bpm: 62, lead: 'lute', leadVol: 1.1, vol: .8,
    drone: {notes: ['D2', 'A2'], v: .026, lp: 420},
    chords: ['Dm', 'Bb', 'C', 'A', 'Dm', 'Gm', 'A', 'Dm'],
    mel: ['D5:4 F5:4 A5:6 G5:2', 'F5:4 D5:4 Bb4:8', 'C5:4 E5:4 G5:6 F5:2', 'E5:8 C#5:8',
      'A5:4 G5:2 F5:2 E5:4 D5:4', 'Bb5:6 A5:2 G5:8', 'A5:4 E5:4 C#5:4 E5:4', 'D5:12 r:4'],
    bass: [[0, 0, 16]], bassType: 'tri',
    drums: {f: 'x...............'}, drumVol: .4,
  },
};
// Each rival has its own battle song; drills and raids keep 'war', whose notes are also the backup for these.
// The Kharn Warhold, in words: smoke on cold hills, a proud army that has never backed down, harsh but in no hurry; low rough
//   bagpipes in A Phrygian over their own drone, a jaw harp, a heavy frame drum like marching boots.
// Vel Marrow, in words: silk, gold and harbor lamps, a queen who would rather outsmart you, a courtly dance with a knife
//   behind its back; a cittern in E harmonic minor, 3/4, a mellow shawm answering, light frame drum, finger cymbals like coins.
// The Thornwood Covenant, in words: mist between old trees, storytellers who win towns without an army, patient and watching;
//   a nyckelharpa in B Dorian, slow 4/4, a hollow log drum, a seed rattle like dry leaves.
Object.assign(GM_MUSIC['kingdom'], {
  warkharn: {...GM_MUSIC['kingdom'].war, file: 'assets/kingdom/music/war-kharn.mp3', from: .5, to: 178.26, fileVol: .45},   // "Iron Banners", Google Flow Music (Dec 24)
  warmarrow: {...GM_MUSIC['kingdom'].war, file: 'assets/kingdom/music/war-marrow.mp3', from: 0, to: 174.88, fileVol: .45},   // "Battle Tactics", Google Flow Music (Dec 24)
  warthorn: {...GM_MUSIC['kingdom'].war, file: 'assets/kingdom/music/war-thorn.mp3', from: 0, to: 175.05, fileVol: .45},   // "Misty Forest Battle", Google Flow Music (Dec 24)
});
