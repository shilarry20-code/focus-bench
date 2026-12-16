/* ---------- Kingdom: a realm built from your questions ----------
   Part 1: founding, the world map and the Council. Part 2 (js/gmking2.js): the provinces. Part 3 (js/gmking3.js, js/gmkingbt.js): the Barracks and battles.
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
    K.lands.forEach(L => L.areas.forEach(a => { a.qs = a.keys.map(k => by.get(k)).filter(Boolean); a.topics = (a.tk || '').split('+'); a.topics.forEach(t => tk.set(t.replace(/#\d+$/, ''), a)); }));
    const known = new Set(K.lands.flatMap(L => L.areas.flatMap(a => a.keys)));
    R.pool.forEach(q => { if (known.has(qkey(q))) return; const t = topicOf(q).toLowerCase(), a = tk.get(t) || K.lands.slice().sort((x, y) => x.areas.reduce((s, b) => s + b.qs.length, 0) - y.areas.reduce((s, b) => s + b.qs.length, 0))[0].areas[0];
      a.keys.push(qkey(q)); a.qs.push(q); });
    K.lands.forEach(L => { L.qs = L.areas.flatMap(a => a.qs); });
  }
  const mOf = qs => qs.length ? Math.round(100 * qs.reduce((s, q) => s + qm(q), 0) / qs.length) : 0;
  const landM = L => mOf(L.qs);
  const claimed = L => L.seat || landM(L) >= 60;
  const developed = L => landM(L) >= 85;
  const known = L => L.seat || claimed(L) || K.seen[L.id] || L.nb.some(j => claimed(K.lands[j]));
  const status = L => !known(L) ? 'fog' : developed(L) ? 'dev' : claimed(L) ? 'claim' : 'seen';

  /* ---- the world: a hex map that grows with the number of lands ---- */
  const hx = (c, r) => [c * HR * 1.5, (r + (c & 1) / 2) * HR * SQ3];
  const nbr = (c, r) => (c & 1 ? [[0, -1], [0, 1], [-1, 0], [-1, 1], [1, 0], [1, 1]] : [[0, -1], [0, 1], [-1, -1], [-1, 0], [1, -1], [1, 0]]).map(([a, b]) => [c + a, r + b]);
  // One continent: a noisy, roughly oval landmass with as many cells as the lands need, its coast smoothed, with no
  // stray islands or lakes. It is then shared out between the lands, each grown from a seed so they come out about the
  // size their questions call for, in compact shapes, and every land borders another.
  function genWorld(lands, seed){
    const r = rng(seed * 7 + 3), n = lands.length, size = L => L.areas.reduce((x, a) => x + a.keys.length, 0), total = lands.reduce((s2, L) => s2 + size(L), 0);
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
  const poly = (x, y, s) => [0, 1, 2, 3, 4, 5].map(i => `${(x + s * Math.cos(Math.PI / 3 * i)).toFixed(1)},${(y + s * Math.sin(Math.PI / 3 * i)).toFixed(1)}`).join(' ');
  const OL = '#3a2e20';
  function icon(kind, x, y){
    x = Math.round(x); y = Math.round(y);
    if (kind === 'seat') return `<g stroke="${OL}" stroke-width="2.4"><rect x="${x - 22}" y="${y - 22}" width="44" height="28" fill="#efe4c8"/><rect x="${x - 32}" y="${y - 34}" width="14" height="40" fill="#efe4c8"/><rect x="${x + 18}" y="${y - 34}" width="14" height="40" fill="#efe4c8"/><path d="M${x - 35} ${y - 34} l10 -15 l10 15z M${x + 15} ${y - 34} l10 -15 l10 15z" fill="#b8453a"/><rect x="${x - 8}" y="${y - 40}" width="16" height="18" fill="#efe4c8"/><path d="M${x - 10} ${y - 40} l10 -14 l10 14z" fill="#b8453a"/><path d="M${x} ${y - 54} v-16"/><path d="M${x} ${y - 70} h16 l-4 5 l4 5 h-16z" fill="#3f6aa8"/><path d="M${x - 6} ${y + 6} v-12 q6 -8 12 0 v12z" fill="#5a4030"/></g>`;
    if (kind === 'town') return [[-16, 4, '#b8453a'], [8, -3, '#3f6aa8'], [20, 10, '#c9a24a']].map(([dx, dy, c]) => `<g stroke="${OL}" stroke-width="2"><rect x="${x + dx - 9}" y="${y + dy - 9}" width="18" height="14" fill="#efe4c8"/><path d="M${x + dx - 12} ${y + dy - 9} l12 -11 l12 11z" fill="${c}"/></g>`).join('');
    if (kind === 'tower') return `<g stroke="${OL}" stroke-width="2.2"><rect x="${x - 8}" y="${y - 28}" width="16" height="36" fill="#d8d0c0"/><path d="M${x - 11} ${y - 28} h22 v-6 h-4 v3 h-4 v-3 h-6 v3 h-4 v-3 h-4z" fill="#d8d0c0"/><rect x="${x - 3}" y="${y - 18}" width="6" height="8" rx="3" fill="#3a3040"/></g>`;
    if (kind === 'mine') return `<g stroke="${OL}" stroke-width="2.2"><path d="M${x - 30} ${y + 10} l20 -34 l12 13 l8 -9 l20 30z" fill="#9a948a"/><path d="M${x - 7} ${y + 10} v-9 q7 -8 14 0 v9z" fill="#2a2420"/></g>`;
    return [[-12, 0], [12, 7]].map(([dx, dy]) => `<g stroke="${OL}" stroke-width="2"><rect x="${x + dx - 8}" y="${y + dy - 7}" width="16" height="12" fill="#e8d6a8"/><path d="M${x + dx - 11} ${y + dy - 7} l11 -10 l11 10z" fill="#c9a24a"/></g>`).join('');
  }
  function deco(kind, x, y, r){
    if (r() > .55) return '';
    x += (r() - .5) * 20; y += (r() - .5) * 16;
    if (kind === 'tree') return `<path d="M${x.toFixed(0)} ${(y + 8).toFixed(0)} l-7 0 l7 -14 l7 14z" fill="#3f7a34" stroke="${OL}" stroke-width="1"/>`;
    if (kind === 'hill') return `<path d="M${(x - 12).toFixed(0)} ${(y + 5).toFixed(0)} q12 -14 24 0" fill="#a09a62" stroke="${OL}" stroke-width="1.2"/>`;
    if (kind === 'peak') return `<path d="M${(x - 12).toFixed(0)} ${(y + 7).toFixed(0)} l12 -20 l12 20z" fill="#8a8278" stroke="${OL}" stroke-width="1.2"/><path d="M${(x - 4).toFixed(0)} ${(y - 6).toFixed(0)} l4 -7 l4 7z" fill="#fff"/>`;
    if (kind === 'reed') return `<path d="M${x.toFixed(0)} ${(y + 6).toFixed(0)} v-10 M${(x + 4).toFixed(0)} ${(y + 6).toFixed(0)} v-7" stroke="#3a5a2a" stroke-width="1.8"/>`;
    return `<path d="M${(x - 10).toFixed(0)} ${y.toFixed(0)} h20 M${(x - 6).toFixed(0)} ${(y + 5).toFixed(0)} h18" stroke="#c8b85a" stroke-width="2.2"/>`;
  }
  function worldSvg(){
    const W = K.world, r = rng(K.seed + 11), byLand = K.lands.map(() => []);
    W.cells.forEach(([c, rr, k]) => byLand[k].push([c, rr]));
    const [w, h] = hx(W.C, W.R), out = [];
    out.push(`<rect x="-400" y="-400" width="${w + 800}" height="${h + 800}" fill="#5f9cc6"/>`);
    for (let i = 0; i < 26; i++){ const x = r() * w, y = r() * h; out.push(`<path d="M${x.toFixed(0)} ${y.toFixed(0)} q15 -8 30 0 t30 0" fill="none" stroke="#8cc0e4" stroke-width="3" opacity=".7"/>`); }
    // coast, then land, then the borders between lands (never inside one)
    out.push(`<g fill="#e8d6a0">${W.cells.map(([c, rr]) => { const [x, y] = hx(c, rr); return `<polygon points="${poly(x, y, HR + 9)}"/>`; }).join('')}</g>`);
    K.lands.forEach((L, k) => {
      const st = status(L), [col, dk] = PAL[L.col];
      out.push(`<g class="kg-land" data-l="${k}">${byLand[k].map(([c, rr]) => { const [x, y] = hx(c, rr); return `<polygon points="${poly(x, y, HR + .6)}" fill="${col}"/>`; }).join('')}`);
      if (st !== 'fog') out.push(byLand[k].map(([c, rr]) => { const [x, y] = hx(c, rr); return deco(dk, x, y, r); }).join(''));
      out.push('</g>');
    });
    const cell = new Map(W.cells.map(([c, rr, k]) => [c + ',' + rr, k]));
    const edges = {in: [], own: []};
    W.cells.forEach(([c, rr, k]) => { const [x, y] = hx(c, rr);
      nbr(c, rr).forEach(([a, b], i) => { const o = cell.get(a + ',' + b); if (o === k) return;
        // the shared edge of the two hexes
        const ang = [-90, 90, -150, 150, -30, 30][i] * Math.PI / 180, mx = x + Math.cos(ang) * HR * SQ3 / 2, my = y + Math.sin(ang) * HR * SQ3 / 2, px = -Math.sin(ang) * HR / 2, py = Math.cos(ang) * HR / 2;
        const seg = `M${(mx - px).toFixed(1)} ${(my - py).toFixed(1)}L${(mx + px).toFixed(1)} ${(my + py).toFixed(1)}`;
        const mine = claimed(K.lands[k]);
        if (mine && (o == null || !claimed(K.lands[o]))) edges.own.push(seg); else if (o != null && status(K.lands[k]) === 'fog' && status(K.lands[o]) === 'fog') return; else if (o == null || k < o) edges.in.push(seg); }); });
    out.push(`<path d="${edges.in.join('')}" fill="none" stroke="${OL}" stroke-width="4" stroke-linecap="round"/>`);
    out.push(`<path d="${edges.own.join('')}" fill="none" stroke="#e8b93a" stroke-width="6" stroke-linecap="round"/><path d="${edges.own.join('')}" fill="none" stroke="#7a4a10" stroke-width="1.6" stroke-linecap="round"/>`);
    // places, fog, and selection
    K.lands.forEach((L, k) => {
      const st = status(L);
      if (st === 'fog') return;
      if (st === 'seen') out.push(`<g opacity=".42">${byLand[k].map(([c, rr]) => { const [x, y] = hx(c, rr); return `<polygon points="${poly(x, y, HR + .6)}" fill="#eef0f2"/>`; }).join('')}</g>`);
      W.places[k].forEach(([c, rr], i) => { const [x, y] = hx(c, rr); out.push(icon(L.seat && i === 0 ? 'seat' : i === 0 ? 'town' : ['village', 'tower', 'mine', 'village'][i - 1] || 'village', x, y)); });
    });
    out.push(mist(byLand));
    out.push(`<g id="kgSel"></g>`);
    // labels: lands, and (closer in) their places and topics
    const lab = [];
    K.lands.forEach((L, k) => {
      const st = status(L), pl = W.places[k], [x, y] = hx(...pl[0]);
      if (st === 'fog'){ lab.push(`<g class="kg-q"><circle cx="${x}" cy="${y}" r="15" fill="#fbf3dc" stroke="#8a6512" stroke-width="2.5" class="kg-sc"/><text x="${x}" y="${y + 6}" text-anchor="middle" class="kg-qt">?</text></g>`); return; }
      const tag = {dev: 'Developed', claim: 'Claimed', seen: 'Discovered · ' + landM(L) + '%'}[st] + (L.seat ? ' · your seat' : '');
      lab.push(`<g class="kg-ll"><text x="${x}" y="${y - 58}" text-anchor="middle" class="kg-lt">${esc(L.name)}</text><text x="${x}" y="${y - 40}" text-anchor="middle" class="kg-ls">${tag}</text></g>`);
      L.areas.forEach((a, i) => { const [px, py] = hx(...pl[i]); lab.push(`<g class="kg-pl"><text x="${px}" y="${py + 26}" text-anchor="middle" class="kg-pt">${esc(a.name)}</text><text x="${px}" y="${py + 40}" text-anchor="middle" class="kg-ps">${esc(tlabel(a.topic, 26))} · ${mOf(a.qs)}%</text></g>`); });
    });
    return `<svg id="kgSvg" class="kg-svg" xmlns="http://www.w3.org/2000/svg" aria-label="Map of the realm" data-n="${K.lands.length > 10 ? 'many' : 'few'}">${out.join('')}${lab.join('')}</svg>`;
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
    const svgStr = base ? `<g class="kg-fog" pointer-events="none"><image href="${base}" ${at}/>${wisp ? `<image class="kg-wisp" href="${wisp}" ${at}/>` : ''}</g>` : '';
    mistCache = {id, svg: svgStr};
    return svgStr;
  }
  // the selected land glows gold
  function drawSel(){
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
  function applyView(){
    const svg = S.querySelector('#kgSvg'); if (!svg) return;
    const box = svg.getBoundingClientRect(), vb = V.vb, asp = box.width / Math.max(1, box.height);
    // keep the aspect of the window: widen or heighten the box around its centre
    let w = vb.w, h = vb.h; if (w / h < asp) w = h * asp; else h = w / asp;
    const x = vb.x + (vb.w - w) / 2, y = vb.y + (vb.h - h) / 2;
    svg.setAttribute('viewBox', `${x.toFixed(1)} ${y.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`);
    const k = w / Math.max(1, box.width); svg.style.setProperty('--k', k.toFixed(3));
    svg.dataset.z = k < 1.05 ? "near" : "far";
  }
  function zoom(f, cx, cy){
    const vb = V.vb, nw = Math.max(V.fit.w * .12, Math.min(V.fit.w * 1.3, vb.w * f)), nh = nw * vb.h / vb.w;
    const px = cx == null ? .5 : cx, py = cy == null ? .5 : cy;
    V.vb = {x: vb.x + (vb.w - nw) * px, y: vb.y + (vb.h - nh) * py, w: nw, h: nh}; applyView();
  }
  function bindMap(){
    const svg = S.querySelector('#kgSvg'); if (!svg) return; let drag = null;
    svg.addEventListener('wheel', e => { e.preventDefault(); const b = svg.getBoundingClientRect(); zoom(Math.exp(e.deltaY * .0015), (e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height); }, {passive: false});
    svg.addEventListener('pointerdown', e => { drag = {x: e.clientX, y: e.clientY, vb: {...V.vb}, moved: false}; svg.setPointerCapture(e.pointerId); });
    svg.addEventListener('pointermove', e => { if (!drag) return; const b = svg.getBoundingClientRect(), k = parseFloat(svg.style.getPropertyValue('--k')) || 1, dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 5) drag.moved = true; if (drag.moved){ V.vb = {...drag.vb, x: drag.vb.x - dx * k, y: drag.vb.y - dy * k}; applyView(); } });
    svg.addEventListener('pointerup', e => { const d = drag; drag = null; if (!d || d.moved) return;
      const land = e.target.closest('.kg-land'); if (land){ V.sel = +land.dataset.l; drawSel(); panel(); } });
    window.addEventListener('resize', applyView);
  }

  /* ---- the top bar ---- */
  function bar(){
    const n = K.lands.filter(claimed).length;
    return `<div class="kg-bar"><button class="kg-leave" data-gx="leave">← Save and leave</button>${V && V.screen === 'map' ? '<button class="kg-leave kg-anew" data-kg="anew">Begin anew</button>' : ''}
      <div class="kg-title"><b>${esc(K.realm)}</b><small>${SEASONS[K.season]} · Year ${K.year} of your reign</small></div><span class="g-bar-sp"></span>
      <div class="kg-res"><span class="kg-chip"><i class="kg-gold"></i><b>${K.gold}</b> Gold</span><span class="kg-chip"><i class="kg-fav"></i><b>${K.favor}%</b> Favor</span>${KG.on.bar.map(f => f() || '').join('')}<span class="kg-chip"><i class="kg-flag"></i><b>${n} of ${K.lands.length}</b> lands</span></div></div>`;
  }

  /* ---- founding: the cartographer's table is the game's start scene (GM_MENU['kingdom'] below) ---- */
  function found(){
    const seed = Math.floor(Math.random() * 1e9), lands = buildLands(R.pool, seed);
    K = {v: 1, seed, realm: 'The Kingdom of ' + (G.title || 'Your Studies').replace(/^the /i, ''), gold: 120, favor: 60, season: 0, year: 1, seen: {}, own: {}, log: [], greeted: 0, decrees: 0, lands};
    K.world = genWorld(K.lands, seed); K.wv = WV;
    // your seat: the land you know best
    index(); const best = K.lands.map((L, i) => [i, landM(L)]).sort((a, b) => b[1] - a[1])[0][0]; K.lands[best].seat = true; V = {sel: best};
    KG.on.start.forEach(f => f());
    save();
    const fog = S.querySelector('#kgFog');
    if (fog && gbMot()){ fog.classList.add('go'); flyFog(S.querySelector('#kgSea'), () => { mapScreen(best); arrive(); }); } else mapScreen(best);
  }
  // Founding: the whole screen flies into the fog. Clouds billow out from the chart until they fill it, then they
  // thin and part, drifting away to the edges, while the continent comes up from far below.
  function flyFog(from, then){
    const b = from ? from.getBoundingClientRect() : {left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0};
    const cx = b.left + b.width / 2, cy = b.top + b.height / 2, W = innerWidth, H = innerHeight, r = rng(Date.now() & 0xffff), puffs = [];
    for (let row = 0; row < 4; row++) for (let col = 0; col < 5; col++){
      const x = (col + .5 + (r() - .5) * .6) * W / 5, y = (row + .5 + (r() - .5) * .6) * H / 4, sz = Math.max(W, H) * (.42 + r() * .2);
      puffs.push(`<i style="--x:${x.toFixed(0)}px;--y:${y.toFixed(0)}px;--s:${sz.toFixed(0)}px;--dx:${(cx - x).toFixed(0)}px;--dy:${(cy - y).toFixed(0)}px;--ox:${((x - W / 2) * .9).toFixed(0)}px;--oy:${((y - H / 2) * .9).toFixed(0)}px;transition-delay:${(r() * .25).toFixed(2)}s"></i>`); }
    const el = document.createElement('div'); el.className = 'kg-flyfog'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = puffs.join('') + '<b></b>';
    document.body.appendChild(el);
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('in')));
    setTimeout(() => { if (GMR === R) then(); el.classList.remove('in'); el.classList.add('out'); }, 1650);
    setTimeout(() => el.remove(), 3700);
  }
  // coming out of the fog: the view starts far above the continent and settles on the whole realm
  function arrive(){
    const f = V.fit, c = {x: f.x + f.w / 2, y: f.y + f.h / 2}, t0 = performance.now(), D = 2000;
    const step = now => { if (GMR !== R || !S.querySelector('#kgSvg')) return; const p = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - p, 3), k = 3 - 2 * e;
      V.vb = {w: f.w * k, h: f.h * k, x: c.x - f.w * k / 2, y: c.y - f.h * k / 2}; applyView(); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }

  /* ---- the map screen ---- */
  function mapScreen(sel){
    index();
    V = {screen: 'map', sel: sel != null ? sel : (V && V.sel != null ? V.sel : K.lands.findIndex(L => L.seat))};
    S.innerHTML = `<div class="kg kg-map">${bar()}<div class="kg-body"><div class="kg-view" id="kgView">${worldSvg()}
      <div class="kg-zoom"><button data-kg="zin" aria-label="Zoom in">+</button><button data-kg="zout" aria-label="Zoom out">−</button><button data-kg="zfit" aria-label="The whole realm">⤢</button></div></div>
      <aside class="kg-side" id="kgSide"></aside></div></div>`;
    V.fit = fitView(); V.vb = {x: V.fit.x, y: V.fit.y, w: V.fit.w, h: V.fit.h};
    applyView(); bindMap(); drawSel(); panel();
    requestAnimationFrame(applyView);
    KG.on.map.forEach(f => f());
  }
  function panel(){
    const L = K.lands[V.sel], st = status(L), m = landM(L), side = S.querySelector('#kgSide'); if (!side) return;
    const greet = !K.greeted ? `<div class="kg-advice">${face('Aldric', 44)}<p>“Welcome home, Your Majesty. This is ${esc(K.lands.find(x => x.seat).name)}, your seat. Past our borders it’s all fog for now. Rule well and our riders will push it back.” <i>Chancellor Aldric</i></p></div>` : '';
    if (st === 'fog'){ side.innerHTML = `${greet}<small class="kg-kick">Under fog</small><h2>Uncharted land</h2>
      <div class="kg-advice">${face('Vex', 44)}<p>“Nothing my riders send into that fog comes back with a map, Your Majesty. Not yet.” <i>Spymaster Vex</i></p></div>`; return; }
    side.innerHTML = `${greet}<small class="kg-kick">${{dev: 'Developed province', claim: 'Province', seen: 'Discovered'}[st]}${L.seat ? ' · your seat' : ''}</small><h2>${esc(L.name)}</h2>
      ${L.topic ? `<p class="kg-lore">Its scholars keep the lore of <b>${esc(tlabel(L.topic, 60))}</b>.</p>` : ''}
      <div class="kg-mb"><div><span>Mastery</span><b>${m}%</b></div><div class="kg-bar2"><i style="width:${m}%"></i><em style="left:60%"></em><em style="left:85%"></em></div>
      <small>${st === 'seen' ? 'Its people kneel at 60%.' : st === 'claim' ? 'It flourishes at 85%.' : 'It flourishes.'}</small></div>
      <small class="kg-kick">Places</small><div class="kg-places">${L.areas.map((a, i) => { const am = mOf(a.qs); return `<button class="kg-place" data-kg="fly" data-i="${i}"><span><b>${esc(a.name)}</b><em>${am}%</em></span><small title="${esc(tfull(a.topic))}">${esc(tlabel(a.topic, 40))} · ${a.qs.length} question${a.qs.length === 1 ? '' : 's'}</small><i><u style="width:${am}%;background:${am >= 85 ? '#c9a24a' : am >= 60 ? '#6f9a45' : '#b8a070'}"></u></i></button>`; }).join('')}</div>
      ${KG.on.panel.map(f => f(L, st) || '').join('')}
      <span class="g-bar-sp"></span><button class="kg-go kg-council" data-kg="council" ${L.qs.length ? '' : 'disabled'}>Hold council on ${esc(L.name)}</button>`;
  }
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
  const face = (n, s) => `<svg class="kg-face" width="${s}" height="${s}" viewBox="0 0 40 40" aria-hidden="true">${FACES[n]}</svg>`;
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
  function court(L, who){
    const r = rng(K.seed + 77), VP = 640, HZ = 236, W = 1280, H = 460;
    const depth = t => ({y: HZ + (H - HZ) * t, k: .32 + .9 * t});    // t: 0 at the back wall, 1 at your throne
    const out = [];
    // the hall: back wall of stone blocks, stained glass with light falling across the floor, a doorway at the end
    out.push(`<defs><linearGradient id="kgCtW" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a3c32"/><stop offset="1" stop-color="#6a5646"/></linearGradient>
      <linearGradient id="kgCtF" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a4a3c"/><stop offset="1" stop-color="#3a2e24"/></linearGradient>
      <linearGradient id="kgCtB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff2c0" stop-opacity=".38"/><stop offset="1" stop-color="#fff2c0" stop-opacity="0"/></linearGradient>
      <linearGradient id="kgCtC" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a2a24"/><stop offset="1" stop-color="#a8322d"/></linearGradient></defs>
      <rect width="${W}" height="${H}" fill="url(#kgCtW)"/>`);
    out.push(`<g stroke="#3a2e24" stroke-width="2" opacity=".55">${[50, 100, 150, 200].map(y => `<path d="M0 ${y} H${W}"/>`).join('')}${Array.from({length: 26}, (_, i) => { const row = i % 4, x = (Math.floor(i / 4) * 210 + (row % 2) * 105) % W; return `<path d="M${x} ${50 * row} v50"/>`; }).join('')}</g>`);
    const win = (x, c1, c2) => `<g transform="translate(${x} 34)"><path d="M-34 150 V30 Q0 -14 34 30 V150Z" fill="#2a2230" stroke="#c9a24a" stroke-width="5"/>
      <path d="M-28 146 V32 Q0 -6 28 32 V146Z" fill="${c1}"/><path d="M0 -2 V146 M-28 70 H28 M-28 108 H28" stroke="#2a2230" stroke-width="4"/><path d="M-28 32 Q0 -6 28 32 L0 70Z" fill="${c2}" opacity=".9"/><circle cy="40" r="9" fill="#ffe08a" stroke="#2a2230" stroke-width="3"/></g>`;
    out.push(win(300, '#3f6aa8', '#a8322d') + win(980, '#5a8f3c', '#c9a24a'));
    out.push(`<path d="M590 ${HZ} V120 Q640 76 690 120 V${HZ}Z" fill="#2a1e18" stroke="#c9a24a" stroke-width="5"/><path d="M600 ${HZ} V126 Q640 90 680 126 V${HZ}Z" fill="#f6dfa0" opacity=".55"/>`);
    // banners: the realm's own, and one for the land holding council
    const [lc] = PAL[L.col];
    out.push([[440, '#3f6aa8'], [840, lc]].map(([x, c]) => `<g transform="translate(${x} 0)"><path d="M-6 0 H6" stroke="#8a6512" stroke-width="6"/><path d="M-30 0 H30 V150 L0 130 L-30 150Z" fill="${c}" stroke="#2b2418" stroke-width="3"/><path d="M0 40 l14 26 l-14 26 l-14 -26z" fill="#e8b93a" stroke="#8a6512" stroke-width="2"/></g>`).join(''));
    // floor and the carpet up the middle
    out.push(`<path d="M0 ${HZ} H${W} V${H} H0Z" fill="url(#kgCtF)"/>`);
    out.push(`<g stroke="#2a2018" stroke-width="1.5" opacity=".5">${Array.from({length: 15}, (_, i) => { const x = -400 + i * 150; return `<path d="M${VP + (x - VP) * .18} ${HZ} L${x} ${H}"/>`; }).join('')}${[.12, .28, .48, .74].map(t => `<path d="M0 ${depth(t).y} H${W}"/>`).join('')}</g>`);
    out.push(`<path d="M612 ${HZ} H668 L860 ${H} H420Z" fill="url(#kgCtC)" stroke="#c9a24a" stroke-width="4"/><path d="M626 ${HZ} H654 L800 ${H} H480Z" fill="none" stroke="#e8b93a" stroke-width="2" stroke-dasharray="10 8" opacity=".6"/>`);
    // light from the windows across the floor
    out.push(`<path d="M276 180 L324 180 L520 ${H} L360 ${H}Z" fill="url(#kgCtB)"/><path d="M956 180 L1004 180 L920 ${H} L760 ${H}Z" fill="url(#kgCtB)"/>`);
    // pillars with torches, three a side, nearer ones bigger
    const pillar = (x, t) => { const d = depth(t), w = 34 * d.k + 10, bot = d.y, ty = bot * .42, tk = d.k + .25;
      return `<g><rect x="${x - w / 2}" y="0" width="${w}" height="${bot}" fill="#8a7a66" stroke="#4a3c30" stroke-width="3"/><rect x="${x - w / 2 - 6}" y="${bot - 16 * d.k - 6}" width="${w + 12}" height="${16 * d.k + 6}" fill="#7a6a58" stroke="#4a3c30" stroke-width="3"/>
        <path d="M${x - w / 2 + w * .3} 0 V${bot - 16 * d.k - 6}" stroke="#a89880" stroke-width="${3 * d.k + 1}" opacity=".6"/>
        <g transform="translate(${x} ${ty}) scale(${tk})"><circle cy="-10" r="30" fill="#ffcf7a" opacity=".14"/><rect x="-7" y="-2" width="14" height="22" rx="2" fill="#3a2e24"/><path d="M-9 -4 H9 L6 8 H-6Z" fill="#4a3c30" stroke="#2a2018" stroke-width="1.5"/><path class="kg-torch" d="M0 -26 C8 -14 7 -6 0 -4 C-7 -6 -8 -14 0 -26Z" fill="#ffb347"/><path d="M0 -17 C3 -11 3 -7 0 -6 C-3 -7 -3 -11 0 -17Z" fill="#fff0b0"/></g></g>`; };
    const pillars = [];
    [[.18, 470], [.48, 330], [.86, 120]].forEach(([t, dx]) => { const y = depth(t).y + .5; pillars.push([y, pillar(VP - dx - 30 * t * 6, t)], [y, pillar(VP + dx + 30 * t * 6, t)]); });
    // the court: nobles and guards along both sides of the carpet, petitioners from the land waiting by the door
    const NOB = ['#7a2a5a', '#2a5a7a', '#5a3a7a', '#7a5a2a', '#2a6a4a', '#8a4a2a'], SK = ['#f0cfa8', '#d9a878', '#a8704a', '#e8bf98', '#8a5a3a'], HR = ['#3a2a1a', '#6a4a2a', '#a8a8a8', '#1a1410', '#8a3a2a', '#c9a24a'];
    const crowd = [];
    [[.22, -1], [.22, 1], [.36, -1], [.36, 1], [.55, -1], [.55, 1]].forEach(([t, side], i) => {
      const d = depth(t), base = VP + side * (90 + 260 * t);
      [0, 1].forEach(j => { const x = base + side * (j * 54 * d.k + r() * 10), d2 = {...d, y: d.y + j * 6};
        crowd.push([d2.y, pp(x, d2.y, d2.k * .9, {robe: NOB[(i * 2 + j) % NOB.length], trim: r() < .5 ? '#c9a24a' : null, skin: SK[Math.floor(r() * SK.length)], hair: HR[Math.floor(r() * HR.length)], circlet: r() < .25, cls: 'kg-crowd', d: -r() * 2})]); }); });
    [[.7, -1], [.7, 1]].forEach(([t, side]) => { const d = depth(t); crowd.push([d.y, pp(VP + side * 215, d.y, d.k, {robe: '#4a4e58', trim: '#a8322d', helm: 1, item: 'spear', cls: 'kg-guard'})]); });
    // the scribe at a writing desk, front left
    const sd = depth(.8);
    crowd.push([sd.y, `<g transform="translate(250 ${sd.y})">${pp(0, 0, sd.k * .95, {robe: '#6a5a4a', hair: '#3a2a1a', item: 'quill', cls: 'kg-scribe'})}<g transform="translate(46 -20) scale(${sd.k})"><rect x="-38" y="-40" width="76" height="12" fill="#7a5232" stroke="#3a2614" stroke-width="2.5"/><path d="M-32 -28 V0 M32 -28 V0" stroke="#3a2614" stroke-width="5"/><rect x="-26" y="-50" width="40" height="12" fill="#f6ecd0" stroke="#8a6512" stroke-width="1.5" transform="rotate(-6)"/></g></g>`]);
    const pc = PAL[L.col][0];
    [0, 1, 2].forEach(i => { const d = depth(.02 + i * .03); crowd.push([d.y, pp(VP - 30 + i * 30, d.y, d.k * .9, {robe: i === 1 ? pc : ['#8a6a4a', '#6a7a5a', '#7a5a4a'][i], skin: SK[(i * 2) % SK.length], hair: HR[(i + 1) % HR.length], cls: 'kg-crowd kg-peti', d: -i * .7})]); });
    // the advisor bringing this petition, on the carpet before you
    const ad = depth(.56);
    crowd.push([ad.y, pp(VP, ad.y, ad.k * 1.12, {...BODY[who], cls: 'kg-adv'})]);
    out.push(crowd.concat(pillars).sort((a, b) => a[0] - b[0]).map(c => c[1]).join(''));
    // your throne: its arms at the edges of your sight
    out.push(`<path d="M0 ${H} V372 Q0 352 22 350 H96 Q118 352 120 374 L134 ${H}Z" fill="#8a2a24" stroke="#2b2418" stroke-width="4"/><path d="M0 362 Q50 342 118 362" stroke="#e8b93a" stroke-width="8" fill="none"/><circle cx="118" cy="364" r="12" fill="#e8b93a" stroke="#8a6512" stroke-width="3"/>
      <path d="M${W} ${H} V372 Q${W} 352 ${W - 22} 350 H${W - 96} Q${W - 118} 352 ${W - 120} 374 L${W - 134} ${H}Z" fill="#8a2a24" stroke="#2b2418" stroke-width="4"/><path d="M${W} 362 Q${W - 50} 342 ${W - 118} 362" stroke="#e8b93a" stroke-width="8" fill="none"/><circle cx="${W - 118}" cy="364" r="12" fill="#e8b93a" stroke="#8a6512" stroke-width="3"/>`);
    return `<svg class="kg-courtsc" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-label="The throne room: your court gathered on both sides of the carpet, ${TITLE[who]} before the throne, and petitioners from ${esc(L.name)} waiting by the door">${out.join('')}</svg>`;
  }
  // who brings a question, and how they frame it (the question itself is never changed)
  function framing(q, a){
    const t = gmPlain(q.q), isTF = q.ch.length === 2 && q.ch.every(c => /^(true|false)$/i.test(gmPlain(c)));
    if (isTF) return {who: 'Aldric', pre: '“Your Majesty, the guild insists that…”', post: '“They beg you to make it law.”', kind: 'The guild petitions'};
    if (/\b(not|except|false|least likely|incorrect)\b/i.test(t)) return {who: 'Vex', pre: '“My spies bring word, Your Majesty, but one report rings false. Judge it:”', post: '', kind: 'The spymaster reports'};
    if (q.ch.some(c => /[$%]|\d/.test(gmPlain(c)))) return {who: 'Coin', pre: '“The ledgers will not balance until this is settled, Your Majesty:”', post: '', kind: 'The treasury asks'};
    return {who: 'Maren', pre: `“The scholars of ${a.name} put a question to the throne:”`, post: '', kind: 'The scholars ask'};
  }

  /* ---- the Council: five petitions from one land ---- */
  function pickQs(L){
    const now = Date.now(), seen = GM.seen[G.id] || {};
    // questions you haven't mastered come first, then ones you haven't seen in a while; missed ones get a push
    const w = q => { const m = qm(q), t = seen[qkey(q)] || 0, age = t ? (now - t) / 864e5 : 30; return (1.2 - m) * 3 + Math.min(age, 30) / 10 + (q.src && inMistakes(q.src) ? 1.5 : 0) + Math.random() * .6; };
    return L.qs.map(q => [q, w(q)]).sort((a, b) => b[1] - a[1]).slice(0, PER).map(x => x[0]);
  }
  function council(){
    const L = K.lands[V.sel]; if (!L.qs.length) return;
    const before = {land: landM(L), areas: L.areas.map(a => mOf(a.qs)), st: status(L), stAll: K.lands.map(status)};
    V = {...V, screen: 'council', L, qs: pickQs(L), i: 0, decree: false, decreeUsed: false, got: {gold: 0, favor: 0}, right: 0, before, ans: null};
    K.greeted = 1; petition();
  }
  function areaOf(L, q){ return L.areas.find(a => a.qs.includes(q)) || L.areas[0]; }
  function petition(){
    const L = V.L, q = V.qs[V.i], a = areaOf(L, q), f = framing(q, a); gmSeen(q);
    S.innerHTML = `<div class="kg kg-court">${bar()}<div class="kg-hall">
      ${court(L, f.who)}
      <div class="kg-pet">
        <div class="kg-who">${face(f.who, 64)}<div><b>${TITLE[f.who]}</b><small>${f.kind} · ${esc(a.name)}</small></div><span class="g-bar-sp"></span><small class="kg-pn">Petition ${V.i + 1} of ${V.qs.length}</small></div>
        <p class="kg-frame">${f.pre}</p>
        <div class="kg-qbox">${typeof qInline === 'function' ? qInline(q.q) : esc(gmPlain(q.q))}</div>
        ${f.post ? `<p class="kg-frame">${f.post}</p>` : ''}
        <div class="kg-ch" id="kgCh">${q.ch.map((c, k) => `<button class="kg-c" data-kg="ans" data-k="${k}">${typeof qInline === 'function' ? qInline(c) : esc(gmPlain(c))}</button>`).join('')}</div>
        <div class="kg-pfoot"><button class="kg-decree${V.decree ? ' on' : ''}" data-kg="decree" ${V.decreeUsed && !V.decree ? 'disabled' : ''}>${V.decree ? 'Decree sealed: triple stakes' : V.decreeUsed ? 'Decree spent this council' : 'Seal a royal decree'}</button>
          <span class="g-bar-sp"></span><small class="kg-stake">${V.decree ? 'Right: +' + gain(q, true).gold + ' Gold, +' + gain(q, true).favor + '% Favor · Wrong: −20 Gold, −12% Favor' : 'Right: +' + gain(q).gold + ' Gold, +' + gain(q).favor + '% Favor · Wrong: −3% Favor'}</small></div>
        <div id="kgRes"></div>
      </div></div></div>`;
    KG.on.petition.forEach(f => f(q, L));
  }
  const gain = (q, d) => { const base = 8 + Math.min(4, V.right) * 2; return d ? {gold: base * 3, favor: 6} : {gold: base, favor: 2}; };
  function answer(k){
    if (V.ans != null) return; const q = V.qs[V.i], ok = gmRecord(q, k), d = V.decree, a = areaOf(V.L, q), before = mOf(a.qs);
    if (!q.src){ const o = own()[qkey(q)] || (own()[qkey(q)] = {seen: 0, right: 0, streak: 0, lastOk: null}); o.seen++; o.lastOk = ok; if (ok){ o.right++; o.streak++; } else o.streak = 0; }
    V.ans = k;
    // the court reacts: a cheer for a wise judgement, a murmur for a poor one
    const hall = S.querySelector('.kg-hall'); if (hall){ hall.classList.remove('kg-cheer', 'kg-gasp'); void hall.offsetWidth; hall.classList.add(ok ? 'kg-cheer' : 'kg-gasp'); }
    let line;
    if (ok){ const g = gain(q, d); V.right++; K.gold += g.gold; K.favor = Math.min(100, K.favor + g.favor); V.got.gold += g.gold; V.got.favor += g.favor;
      line = `<b class="kg-good">${d ? 'The decree is proclaimed!' : 'Wisely judged.'}</b> +${g.gold} Gold, +${g.favor}% Favor.`; }
    else { const lg = d ? 20 : 0, lf = d ? 12 : 3; K.gold = Math.max(0, K.gold - lg); K.favor = Math.max(0, K.favor - lf); V.got.gold -= lg; V.got.favor -= lf;
      line = `<b class="kg-bad">${d ? 'The decree is struck down.' : 'The court murmurs.'}</b> ${lg ? `−${lg} Gold, ` : ''}−${lf}% Favor.`; }
    if (d){ V.decree = false; V.decreeUsed = true; }
    const after = mOf(a.qs);
    S.querySelectorAll('.kg-c').forEach((b, j) => { b.disabled = true; if (j === q.ok) b.classList.add('ok'); else if (j === k) b.classList.add('no'); });
    const why = q.why ? `<div class="kg-why"><small>Why</small>${typeof qInline === 'function' ? qInline(q.why) : esc(gmPlain(q.why))}</div>` : '';
    const rev = !ok && (q.review || (q.src && q.src.review)) ? `<p class="kg-note">The scribes note it for study: ${esc(gmPlain(q.review || q.src.review))}</p>` : '';
    S.querySelector('#kgRes').innerHTML = `<div class="kg-result ${ok ? 'good' : 'bad'}"><p>${line} <span class="kg-mch">${esc(a.name)}: ${before}% → ${after}%</span></p>
      ${ok ? '' : `<div class="kg-ansbox"><small>The answer</small>${typeof qInline === 'function' ? qInline(q.ch[q.ok]) : esc(gmPlain(q.ch[q.ok]))}</div>`}${why}${rev}
      <div class="kg-btns"><button class="kg-go" data-gnext>${V.i + 1 < V.qs.length ? 'Next petition' : 'Close the council'}</button></div></div>`;
    S.querySelector('.kg-decree').disabled = true;
    save();
  }
  function next(){ V.ans = null; if (++V.i < V.qs.length) petition(); else endCouncil(); }
  function endCouncil(){
    const L = V.L, B = V.before;
    const {dues, news, extra} = endSeason(B.stAll);
    gmRec('kingdom', x => { x.best = Math.max(x.best || 0, K.lands.filter(claimed).length); });
    save();
    V.screen = 'summary';
    S.innerHTML = `<div class="kg kg-sum">${bar()}<div class="kg-sumwrap"><div class="kg-sumcard">
      <small class="kg-kick">The council closes · ${SEASONS[(K.season + 3) % 4]} ends</small><h2>${esc(L.name)}</h2>
      <p class="kg-big">${V.right} of ${V.qs.length} petitions judged well</p>
      <div class="kg-mrow"><div><small>Mastery of ${esc(L.name)}</small><b>${B.land}% → ${landM(L)}%</b></div><div><small>The treasury</small><b>${V.got.gold >= 0 ? '+' : ''}${V.got.gold} Gold</b></div><div><small>Dues from your provinces</small><b>+${dues} Gold</b></div><div><small>Favor</small><b>${V.got.favor >= 0 ? '+' : ''}${V.got.favor}%</b></div></div>
      <div class="kg-areas">${L.areas.map((a, i) => `<div><span>${esc(a.name)}</span><small title="${esc(tfull(a.topic))}">${esc(tlabel(a.topic, 48))}</small><b>${B.areas[i]}% → ${mOf(a.qs)}%</b></div>`).join('')}</div>
      ${news.length ? `<ul class="kg-news">${news.join('')}</ul>` : ''}${extra}
      ${gmMissedHtml(GMR.log.slice(-V.qs.length), 'kg-missed')}
      <div class="kg-btns"><button class="kg-go" data-kg="map">Return to the map</button></div></div></div></div>`;
  }
  // the season turns: claimed lands pay their dues, the lands that changed are announced, and the later parts of the
  // game (the provinces' harvests, raids, rivals) have their say. Used by the council and by "End the season".
  function endSeason(stBefore){
    const dues = K.lands.reduce((s, x) => s + (developed(x) ? 30 : claimed(x) ? 15 : 0), 0); K.gold += dues;
    const was = K.season; K.season = (K.season + 1) % 4; if (!K.season) K.year++;
    const news = [];
    K.lands.forEach((x, j) => { const was = stBefore[j], now = status(x);
      if (was === now) return;
      if (now === 'dev') news.push(`<li class="kg-n-dev"><b>${esc(x.name)} flourishes!</b> Its people raise your banner over every hall.</li>`);
      else if (now === 'claim' && was !== 'dev') news.push(`<li class="kg-n-claim"><b>${esc(x.name)} kneels to the crown!</b> The province is yours.</li>`);
      else if (now === 'seen' && was === 'fog'){ K.seen[x.id] = 1; news.push(`<li class="kg-n-seen"><b>The fog lifts over ${esc(x.name)}.</b> Your riders have charted a new land.</li>`); }
      else if (was === 'claim' && now === 'seen') news.push(`<li class="kg-n-lost"><b>${esc(x.name)} wavers.</b> Its people no longer answer to the crown.</li>`); });
    const extra = KG.on.season.map(f => f(news, was) || '').join('');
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
    if (!K || !K.lands || !K.world) found(); else { if (K.lands.every(L => !L.seat)) K.lands[0].seat = true; renew(); index(); KG.on.start.forEach(f => f()); mapScreen(); }
  }
  // buttons
  function act(e){
    const b = e.target.closest('[data-kg]'); if (!b || !S || !S.contains(b)) return; const a = b.dataset.kg;
    if (a === 'anew') anewAsk();
    else if (a === 'keep'){ const m = S.querySelector('.kg-modal'); if (m) m.remove(); }
    else if (a === 'anew2') anew();
    else if (a === 'zin') zoom(1 / 1.4); else if (a === 'zout') zoom(1.4); else if (a === 'zfit'){ V.vb = {x: V.fit.x, y: V.fit.y, w: V.fit.w, h: V.fit.h}; applyView(); }
    else if (a === 'fly') flyTo(+b.dataset.i);
    else if (a === 'council') council();
    else if (a === 'decree'){ if (!V.decreeUsed){ V.decree = !V.decree; petition(); } }
    else if (a === 'ans') answer(+b.dataset.k);
    else if (a === 'map') mapScreen(V.sel != null ? V.sel : null);
    else KG.on.act.forEach(f => f(a, b, e));
  }
  document.addEventListener('click', e => { if (R && GMR === R && S && S.contains(e.target)) act(e); });
  Object.assign(KG, {SEASONS, OL, PAL, pp, BODY, FACES, TITLE, face, rng, shuffled, qkey, qm, own, mOf, landM, claimed, developed, known, status, index, save, bar, mapScreen, panel, pickQs, endSeason, tlabel, tfull, hx, nbr});
  // live views of the game's state (Object.assign would copy them once, so they are defined as getters)
  Object.defineProperties(KG, {K: {get: () => K, configurable: true}, R: {get: () => R, configurable: true}, S: {get: () => S, configurable: true},
    G: {get: () => G, configurable: true}, V: {get: () => V, set: v => { V = v; }, configurable: true}});
  return {start, act(){}, answer(){}, next(){ if (V && V.screen === 'council' && V.ans != null) next(); }};
})();

// What Kingdom is: ruling a realm that grows out of what you study. Its start, in words: the royal cartographer's
// table by candlelight, seen from above; a great chart of sea and fog, your chronicles (quizzes) rolled up beside it,
// Ilse the cartographer's note pinned to the corner, and a wax seal that founds the realm. The fog on the chart grows
// with the chronicles you bring. A realm already founded skips the table and opens on the map.
GM_MENU['kingdom'] = g => {
  const pool = gmPool(g, gmSel(g)), n = pool.length, L = Math.min(kgLandsFor(n), Math.max(1, Math.floor(n / 3)));
  const scroll = '<svg viewBox="0 0 32 32"><rect x="6" y="9" width="20" height="14" fill="#f3e3b5" stroke="#7a5a2a" stroke-width="2"/><rect x="3" y="7" width="5" height="18" rx="2.5" fill="#d9b98a" stroke="#7a5a2a" stroke-width="2"/><rect x="24" y="7" width="5" height="18" rx="2.5" fill="#d9b98a" stroke="#7a5a2a" stroke-width="2"/><path d="M11 13h10M11 17h7" stroke="#8a6512" stroke-width="1.8" stroke-linecap="round"/><circle cx="21" cy="21" r="3" fill="#a8322d"/></svg>';
  const candle = '<svg viewBox="0 0 60 120" aria-hidden="true"><ellipse cx="30" cy="112" rx="26" ry="7" fill="#7a5a2a"/><rect x="18" y="44" width="24" height="68" rx="3" fill="#f4ead2" stroke="#a89060" stroke-width="2"/><path d="M30 44 V36" stroke="#2a2230" stroke-width="2"/><path class="kg-dflame" d="M30 8 C40 22 38 34 30 38 C22 34 20 22 30 8Z" fill="#ffb347"/><path d="M30 20 C34 28 33 34 30 36 C27 34 26 28 30 20Z" fill="#fff3b0"/></svg>';
  const compass = '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44" fill="#d9b98a" stroke="#6a4522" stroke-width="4"/><circle cx="50" cy="50" r="34" fill="#f3e3b5" stroke="#8a6512" stroke-width="2"/><path d="M50 18 L58 50 L50 82 L42 50Z" fill="#a8322d"/><path d="M50 50 L58 50 L50 82Z" fill="#2c3a2e"/><path d="M18 50 L50 44 L82 50 L50 56Z" fill="#8a6512" opacity=".55"/><circle cx="50" cy="50" r="4" fill="#2b2418"/></svg>';
  return `<div class="kg kg-desk">
    <div class="kg-dtop"><button class="kg-leave" data-gx="leave">← Back</button><b>The cartographer’s table</b></div>
    <span class="kg-dcandle">${candle}</span><span class="kg-dcompass">${compass}</span>
    <div class="kg-dnote"><b>Royal cartographer Ilse</b>
      <p>“Put your chronicles on the table, Your Majesty, and I’ll draw you the land inside them. Each topic gets a town, and a few towns make a land. Bring more and the map gets bigger.”</p>
      <p>“You’ll start in the land you know best. The rest stays under fog until your rule gets there. Sit with your council, hear what each land asks of you, and judge well. A land kneels at 60% mastery and flourishes at 85%.”</p></div>
    <div class="kg-dchart"><div class="kg-dcart"><b id="kgDl">${L} ${L === 1 ? 'land lies' : 'lands lie'} in the fog</b><small id="gsN" data-unit="questions charted" data-few="Bring chronicles with at least # questions"></small></div>
      <div class="kg-fsea" id="kgSea"><div class="kg-fog-big" id="kgFog" style="--s:${(.55 + L * .036).toFixed(2)}">${[...Array(11)].map((_, i) => `<i style="--i:${i}"></i>`).join('')}</div><div class="kg-fwhite" id="kgWhite"></div></div>
      <button class="kg-dseal" data-gsgo><span>Found the realm</span></button></div>
    <div class="kg-drolls" id="gsSrc"><b class="gm-mh">Your chronicles</b>${gmMenuSrc(g, {ic: scroll, all: ['Bring every chronicle', 'Roll them all back up']})}</div>
  </div>`;
};
GM_MENU['kingdom'].skip = g => { const all = store.get('fb.king', {}) || {}, K = all[g.id]; return !!(K && K.lands && K.world); };
GM_MENU['kingdom'].upd = (st, n) => { const L = n < 4 ? 0 : Math.min(kgLandsFor(n), Math.max(1, Math.floor(n / 3))), f = st.querySelector('#kgFog'), d = st.querySelector('#kgDl');
  if (f) f.style.setProperty('--s', (.55 + L * .036).toFixed(2)); if (d) d.textContent = L ? `${L} ${L === 1 ? 'land lies' : 'lands lie'} in the fog` : 'The chart is still empty'; };

GM_PLAYS['kingdom'] = () => GB['kingdom'];
GM_LEN['kingdom'] = [];
GM_HOW['kingdom'] = 'Your questions become a realm. Each group of topics is a land, and each topic a place within it; the more questions you bring, the bigger the world. You start with your seat, and the other lands lie in fog. Pick a land on the map and hold council there: your advisors bring petitions, each one a question from that land. Right answers fill the treasury and win favor, and the mastery you build is your own, the same as anywhere in the app. A land kneels to the crown at 60% mastery and flourishes at 85%, and the fog lifts from every land that borders yours. Seal a royal decree to stake three times as much on one petition. Each council is a season, and your provinces pay their dues when it ends. Your realm is saved, so you can stop any time. Every land you claim is a province you can visit: a valley of hex tiles, where each place owns the tiles you have mastered to 60%. Your workers farm the best of them. Spend gold and stone with Master Builder Hesta on farms, mines, markets and more, and her crew builds one step for every question you get right. Pick a governor for each province, and end the season from the valley or at council: harvests come in, your people eat, and winter is hard. Build a Barracks and Captain Rhea drills your troops with questions, and you pick your battle lineup there. In summer and winter raiders come out of the fog carrying the questions you got wrong: meet them at the walls before the season ends. Right answers bring orders to send troops down the road; wrong ones bring more raiders. Lose, or ignore them, and they burn a building.';
// What Kingdom is: ruling a medieval realm, riding out to win lands from the fog, and sitting in court to judge petitions.
// The map, in words: pastoral, rustic, folk, a village fair, a lilting 6/8 jig, D Dorian; recorder over a lute, a drone
//   like a hurdy-gurdy, frame drum and tambourine. No piano-like bells or synth pads, which the other games use.
// The council, in words: courtly, solemn, candlelit, deliberate; a lone lute in D minor, slow 4/4, a low reed drone,
//   one soft frame-drum beat a bar, like a herald waiting on the king's word.
// The cartographer's table, in words: candlelit, quiet, thoughtful, a quill scratching and maps unrolling, the hush
//   before something begins; slow harp runs and a low recorder over a soft drone, D minor, unhurried, no drums.
GM_MUSIC['kingdom'] = {
  menu: {
    bpm: 66, lead: 'recorder', leadVol: .7, vol: .8,
    drone: {notes: ['D2', 'A2'], v: .02, lp: 380},
    arp: {at: [0, 2, 4, 6, 8, 10, 12, 14], lo: 50, v: .04, voice: 'harp', up: 1},
    chords: ['Dm', 'F', 'C', 'Dm', 'Bb', 'F', 'Gm', 'A'],
    mel: ['A4:8 D5:8', 'C5:6 A4:2 F4:8', 'E5:8 G5:4 E5:4', 'D5:16', 'F5:6 D5:2 Bb4:8', 'A4:4 C5:4 F5:8', 'G5:6 F5:2 D5:8', 'E5:8 C#5:8'],
  },
  main: {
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
  prov: {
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
  build: {
    bpm: 92, lead: 'hurdy', leadVol: .8, vol: .8,
    drone: {notes: ['D2', 'A2'], v: .028, lp: 500},
    chords: ['Dm', 'C', 'Dm', 'Am', 'Dm', 'G', 'C', 'Dm'],
    mel: ['D4:4 F4:2 G4:2 A4:4 G4:4', 'E4:4 G4:4 C5:6 B4:2', 'A4:4 D5:4 C5:2 A4:2 G4:4', 'E4:8 r:8',
      'F4:4 A4:2 C5:2 D5:4 C5:4', 'B4:4 G4:4 D4:6 E4:2', 'G4:4 C5:4 E5:4 D5:2 C5:2', 'D5:8 A4:4 D4:4'],
    bass: [[0, 0, 8], [8, 7, 8]], bassType: 'tri',
    drums: {a: 'x...x...x...x...', f: 'x.......x.......'}, drumVol: .45,
  },
  // The Barracks, in words: discipline, sweat, a captain's count, sturdy and plain; a shawm call over a hurdy-gurdy drone
  // in A Aeolian, a marching 2/4 on the nakers, the mason's hammer gone and a drill's left-right in its place.
  drill: {
    bpm: 100, lead: 'shawm', leadVol: .6, vol: .8,
    drone: {notes: ['A2', 'E3'], v: .022, lp: 460},
    chords: ['Am', 'G', 'Am', 'E', 'Am', 'C', 'G', 'Am'],
    mel: ['A4:4 A4:2 B4:2 C5:4 A4:4', 'B4:4 G4:4 D5:6 B4:2', 'C5:4 E5:4 D5:2 C5:2 B4:4', 'E5:8 B4:8',
      'A4:4 C5:2 D5:2 E5:4 A5:4', 'G5:4 E5:4 C5:6 D5:2', 'B4:4 D5:4 G5:4 F5:2 D5:2', 'E5:4 C5:4 A4:8'],
    bass: [[0, 0, 8], [8, 7, 8]], bassType: 'tri',
    drums: {n: 'x...x...x...x...', f: 'x.......x.......'}, drumVol: .4,
  },
  // A raid, in words: danger at the gate, steady nerves, a herald's call to hold the line; shawm and lute in D Phrygian
  // (the dark flat second), a slow war march at 84 so there's room to think, nakers and frame drum, no rush.
  battle: {
    bpm: 84, lead: 'shawm', leadVol: .55, vol: .8,
    drone: {notes: ['D2', 'A2'], v: .03, lp: 420},
    arp: {at: [0, 4, 8, 12], lo: 50, v: .04, voice: 'lute'},
    chords: ['Dm', 'Eb', 'Dm', 'C', 'Bb', 'C', 'Dm', 'A'],
    mel: ['D5:6 Eb5:2 D5:8', 'C5:4 Bb4:4 G4:8', 'A4:4 D5:4 F5:6 E5:2', 'E5:8 C5:8',
      'F5:6 G5:2 F5:4 D5:4', 'E5:4 G5:4 C5:8', 'D5:4 F5:4 A5:6 G5:2', 'E5:8 C#5:8'],
    bass: [[0, 0, 16]], bassType: 'bow',
    drums: {n: 'x...x...x.x.x...', f: 'x.......x.......'}, drumVol: .45,
  },
  council: {
    bpm: 62, lead: 'lute', leadVol: 1.1, vol: .8,
    drone: {notes: ['D2', 'A2'], v: .026, lp: 420},
    chords: ['Dm', 'Bb', 'C', 'A', 'Dm', 'Gm', 'A', 'Dm'],
    mel: ['D5:4 F5:4 A5:6 G5:2', 'F5:4 D5:4 Bb4:8', 'C5:4 E5:4 G5:6 F5:2', 'E5:8 C#5:8',
      'A5:4 G5:2 F5:2 E5:4 D5:4', 'Bb5:6 A5:2 G5:8', 'A5:4 E5:4 C#5:4 E5:4', 'D5:12 r:4'],
    bass: [[0, 0, 16]], bassType: 'tri',
    drums: {f: 'x...............'}, drumVol: .4,
  },
};
