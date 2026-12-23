/* ---------- Kingdom, part 4: rivals ----------
   Other realms share your world. Each world size adds rival lands around your own continent; they lie in fog until one of
   your lands borders them.
   - Hold: how firmly you keep a land, 0 to 100. Once a rival has met you, it presses one of your border lands at a time and
     that land's Hold drains every month. Holding council there (or building there) steadies it. Under 30 a land is
     contested and pays no dues; at 0 it falls to the rival. Your seat can never be taken.
   - A fallen land remembers you: win its people back to 60% allegiance in council and it returns. Lands that were always a
     rival's can only be taken by war: see "war" below.
   - Raids: sighted as a season begins, and they strike when it ends. Ignored or lost, they burn something in the province.
   Saved in the realm: K.rvs (each rival: when you met, which land it presses, since when), K.hold, K.raid {lid, due},
   K.envoy (someone waiting at the gate). */
(() => {
  const KG = window.KG, K = () => KG.K, S = () => KG.S, esc4 = x => esc(String(x));
  const RV = {
    kharn:  {name: 'The Kharn Warhold', short: 'Kharn', ruler: 'Warlord Brannoc', col: '#a8301a', fl: 'hill', sea: 0, push: 14, way: 'raids and attacks',
      say: '“Warlord Brannoc takes what isn’t held tightly, Your Majesty. He respects very little else.”', press: 'Kharn outriders are camped on the border of',
      lands: ['Skarnhold', 'Vargmoor', 'Grimfell', 'Bloodmere', 'Ashfang', 'Ironscar'], towns: ['Brannoc’s Hall', 'Wolfgate', 'Hammerfoot', 'Redkiln', 'Boar’s Rest', 'Chainwick', 'Skullford', 'Broken Tusk', 'Coldforge', 'Axemarket', 'Stagfall', 'Rookspire']},
    marrow: {name: 'Vel Marrow', short: 'Vel Marrow', ruler: 'Queen Odile', col: '#7a3f8f', fl: '', sea: 1, push: 8, way: 'trades and bribes',
      say: '“Queen Odile never sends soldiers first, Your Majesty. She sends silk, then a bill.”', press: 'Vel Marrow coin is changing hands in',
      lands: ['Port Odile', 'Saltreach', 'Gullhaven', 'Coinwater', 'Pearlquay', 'Tidemark'], towns: ['The Glass Quay', 'Mastwick', 'Silkmarket', 'Lantern Bay', 'Old Customs', 'Nettlepier', 'Brinefold', 'Shellgate', 'Anchorstead', 'Spicewharf', 'Lowtide', 'Velmouth']},
    thorn:  {name: 'The Thornwood Covenant', short: 'Thornwood', ruler: 'The Archivist', col: '#1f6a5a', fl: 'wood', sea: 0, push: 10, way: 'spreads quiet influence',
      say: '“The Archivist’s people don’t march, Your Majesty. They tell stories, and one morning a town believes them.”', press: 'Covenant storytellers are gathering crowds in',
      lands: ['Heartgrove', 'Fernhollow', 'Mosswarden', 'Briarwatch', 'Silverleaf', 'Rootmere'], towns: ['The Archive', 'Owlstead', 'Hazelring', 'Nightbloom', 'Staghorn', 'Deepbark', 'Whisperglen', 'Lichgate', 'Foxglove', 'Elmsong', 'Thistledown', 'Greenveil']}};
  // how many lands each world size adds, and whose; the smallest world has one rival, picked by the realm's own seed
  const PLAN = {small: [['any', 4]], medium: [['kharn', 5], ['marrow', 5]], large: [['kharn', 6], ['marrow', 6]], vast: [['kharn', 6], ['marrow', 6], ['thorn', 6]]};
  const LOW = 30;
  const turn = () => K().t;      // months since the start
  const holdOf = L => { const h = K().hold || {}; return h[L.id] == null ? 100 : h[L.id]; };
  const setHold = (L, v) => { K().hold = K().hold || {}; K().hold[L.id] = Math.max(0, Math.min(100, Math.round(v))); };
  const lands = () => K().lands, byId = id => lands().find(L => L.id === id);
  const yours = L => !L.home || !!L.mine;      // a land that was yours before a rival took it
  const holder = L => L.rv ? RV[L.rv] : null;
  // the rivals whose lands touch this one
  const touching = L => [...new Set((L.nb || []).map(j => lands()[j]).filter(x => x && x.rv && !(K().rvs && K().rvs[x.rv] && K().rvs[x.rv].vassal)).map(x => x.rv))];
  const pressedBy = L => Object.keys((K() && K().rvs) || {}).filter(r => RV[r] && K().rvs[r].at === L.id);
  const contested = L => !!(K().rvs && !L.seat && KG.claimed(L) && holdOf(L) < LOW && touching(L).length);

  /* ---- the rival countries: grown onto the edge of the continent that is already there ---- */
  // Your own lands keep their shape, their places and their ground. Each rival grows as one blob past the coast, opposite
  // your seat first; Vel Marrow keeps a strait of two cells between you.
  function grow(k, plan){
    const {hx, nbr} = KG, r = KG.rng(k.seed * 13 + 5), key = (c, rr) => c + ',' + rr, W = k.world, n0 = k.lands.length, PAD = 60;   // an even shift keeps the hex rows lined up
    let cells = W.cells.map(([c, rr, l]) => [c + PAD, rr + PAD, l]); const places = W.places.map(p => p.map(([c, rr]) => [c + PAD, rr + PAD]));
    const taken = new Map(cells.map(([c, rr, l]) => [key(c, rr), l])), P = (c, rr) => hx(c, rr);
    const mid = cells.reduce((s, [c, rr]) => { const p = P(c, rr); return [s[0] + p[0] / cells.length, s[1] + p[1] / cells.length]; }, [0, 0]);
    const lat = new Map(), lv = (i, j) => { const q = i + ',' + j; if (!lat.has(q)) lat.set(q, r()); return lat.get(q); };
    const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j; return (lv(i, j) * (1 - fx) + lv(i + 1, j) * fx) * (1 - fy) + (lv(i, j + 1) * (1 - fx) + lv(i + 1, j + 1) * fx) * fy; };
    const per = cells.length / n0, seat = Math.max(0, k.lands.findIndex(L => L.seat)), sp = P(...places[seat][0]), a0 = Math.atan2(mid[1] - sp[1], mid[0] - sp[0]);
    const colW = hx(1, 0)[0], cellAt = (x, y) => { const c = Math.round(x / colW); let best = null, bd = 1e9; for (let a = c - 1; a <= c + 1; a++){ const y0 = P(a, 0)[1], st = P(a, 1)[1] - y0, b = Math.round((y - y0) / st), p = P(a, b), d = (p[0] - x) ** 2 + (p[1] - y) ** 2; if (d < bd){ bd = d; best = [a, b]; } } return best; };
    const area = Math.abs(colW * (P(0, 1)[1] - P(0, 0)[1])), out4 = [];
    plan.forEach(([rid, n], ri) => {
      const R = RV[rid], want = Math.round(per * n), gap = R.sea ? 2 : 0, an = a0 + [0, 2.1, -2.1][ri] * (plan.length === 2 ? 1.15 : 1), dir = [Math.cos(an), Math.sin(an)], base = new Set(taken.keys());
      const near = (c, rr, d) => { let f = [[c, rr]]; const seen = new Set([key(c, rr)]); for (let i = 0; i < d; i++){ const nx = []; for (const [a, b] of f) for (const [e, g] of nbr(a, b)){ const q = key(e, g); if (base.has(q)) return true; if (!seen.has(q)){ seen.add(q); nx.push([e, g]); } } f = nx; } return false; };
      let t = 0; for (let s = 0; s < 4000; s += 10) if (base.has(key(...cellAt(mid[0] + dir[0] * s, mid[1] + dir[1] * s)))) t = s;
      const rad = Math.sqrt(want * area / Math.PI), cx = mid[0] + dir[0] * (t + rad * (R.sea ? 1.15 : .72)), cy = mid[1] + dir[1] * (t + rad * (R.sea ? 1.15 : .72));
      const start = cellAt(cx, cy), cand = [], seen = new Set([key(...start)]), q = [start];
      while (q.length && cand.length < want * 5){ const [c, rr] = q.shift(); cand.push([c, rr]); nbr(c, rr).forEach(([a, b]) => { const z = key(a, b); if (!seen.has(z)){ seen.add(z); q.push([a, b]); } }); }
      const sc = cand.filter(([c, rr]) => !base.has(key(c, rr)) && !(gap && near(c, rr, gap))).map(([c, rr]) => { const [x, y] = P(c, rr); return [c, rr, Math.hypot(x - cx, y - cy) / rad + (vn(x / 150, y / 150) - .5) * .8]; }).sort((a, b) => a[2] - b[2]);
      // best cells first, always touching what is there, so there are no stray islands; then one-cell holes are filled
      const pick = new Set([key(sc[0][0], sc[0][1])]), got = [[sc[0][0], sc[0][1]]], pool = sc.slice(1), tch = ([a, b]) => pick.has(key(a, b)) || (!gap && base.has(key(a, b)));
      while (got.length < want && pool.length){ const i = pool.findIndex(([c, rr]) => nbr(c, rr).filter(([a, b]) => pick.has(key(a, b))).length && nbr(c, rr).filter(tch).length >= (got.length < 6 ? 1 : 2)); if (i < 0) break; const [c, rr] = pool.splice(i, 1)[0]; pick.add(key(c, rr)); got.push([c, rr]); }
      for (let z = 0; z < 2; z++) sc.forEach(([c, rr]) => { if (!pick.has(key(c, rr)) && nbr(c, rr).filter(tch).length >= 5){ pick.add(key(c, rr)); got.push([c, rr]); } });
      // shared out between its lands: seeds spread apart, every cell to the nearest, the seeds moved to the middles
      const px = got.map(([c, rr]) => P(c, rr)), d2 = (i, j) => (px[i][0] - px[j][0]) ** 2 + (px[i][1] - px[j][1]) ** 2, away = i => (px[i][0] - mid[0]) * dir[0] + (px[i][1] - mid[1]) * dir[1];
      let seeds = [got.reduce((b, _, i) => away(i) > away(b) ? i : b, 0)], own;
      while (seeds.length < n){ let bi = 0, bd = -1; got.forEach((_, i) => { const d = Math.min(...seeds.map(s => d2(i, s))); if (d > bd){ bd = d; bi = i; } }); seeds.push(bi); }
      for (let it = 0; it < 6; it++){ own = got.map((_, i) => seeds.reduce((b, s, j) => d2(i, s) < d2(i, seeds[b]) ? j : b, 0));
        if (it < 5) seeds = seeds.map((s, j) => { const m = own.map((o, i) => o === j ? i : -1).filter(i => i >= 0), x = m.reduce((a, i) => a + px[i][0], 0) / m.length, y = m.reduce((a, i) => a + px[i][1], 0) / m.length; return m.reduce((b, i) => (px[i][0] - x) ** 2 + (px[i][1] - y) ** 2 < (px[b][0] - x) ** 2 + (px[b][1] - y) ** 2 ? i : b, m[0]); }); }
      // the capital is the land furthest from you
      const ord = seeds.map((_, j) => j).sort((a, b) => away(seeds[b]) - away(seeds[a])), first = n0 + out4.length;
      const lname = KG.shuffled(R.lands.slice(1), k.seed + ri), tname = KG.shuffled(R.towns.slice(1), k.seed + ri), used = new Set(k.lands.map(L => L.name));
      ord.forEach((j, o) => { const id = first + o, cs = got.filter((_, i) => own[i] === j); cs.forEach(([c, rr]) => { cells.push([c, rr, id]); taken.set(key(c, rr), id); });
        const pl = [got[seeds[j]]]; { let b = null, bd = -1; cs.forEach(p => { const d = (P(...p)[0] - P(...pl[0])[0]) ** 2 + (P(...p)[1] - P(...pl[0])[1]) ** 2, inn = nbr(...p).every(([a, e]) => taken.get(key(a, e)) === id); if (d > bd && (inn || cs.length < 12)){ bd = d; b = p; } }); if (b && bd > 0) pl.push(b); }
        places.push(pl); let nm = o ? lname[o - 1] : R.lands[0]; if (used.has(nm)) nm = 'Old ' + nm;
        out4.push({id: 'r' + rid + o, name: nm, col: id % KG.PAL.length, w: 1, home: rid, rv: rid, fl: R.fl, cap: o ? undefined : 1, nb: [], areas: pl.map((_, i) => ({name: o || i ? tname[(o * 2 + i) % tname.length] : R.towns[0], keys: []}))}); });
    });
    const mc = Math.min(...cells.map(c => c[0])), mr = Math.min(...cells.map(c => c[1])), sc = (mc - 3) & ~1, sr = mr - 3;
    cells = cells.map(([c, rr, l]) => [c - sc, rr - sr, l]);
    k.lands.push(...out4);
    k.world = {C: Math.max(...cells.map(c => c[0])) + 4, R: Math.max(...cells.map(c => c[1])) + 4, cells, places: places.map(p => p.map(([c, rr]) => [c - sc, rr - sr])),
      on: W.cells.length, off: [sc - PAD, sr - PAD]};      // the first cells are the old continent; its ground is read at its old spot
    // who borders whom: by land, and across the strait for the lands that face each other over it
    const at = new Map(cells.map(([c, rr, l]) => [key(c - sc, rr - sr), l])), link = (a, b) => { const A = k.lands[a], B = k.lands[b]; if (!A.nb.includes(b)) A.nb.push(b); if (!B.nb.includes(a)) B.nb.push(a); };
    const at2 = new Map(cells.map(([c, rr, l]) => [key(c, rr), l]));
    cells.forEach(([c, rr, l]) => nbr(c, rr).forEach(([a, b]) => { const o = at2.get(key(a, b)); if (o != null && o !== l) link(l, o); }));
    plan.filter(([rid]) => RV[rid].sea).forEach(([rid]) => {
      const mine = cells.filter(c => k.lands[c[2]].home === rid).map(c => [...P(c[0], c[1]), c[2]]), his = cells.filter(c => !k.lands[c[2]].home).map(c => [...P(c[0], c[1]), c[2]]), best = new Map();
      mine.forEach(a => his.forEach(b => { const d = Math.hypot(a[0] - b[0], a[1] - b[1]), z = a[2] + ':' + b[2]; if (d < (best.has(z) ? best.get(z) : 1e9)) best.set(z, d); }));
      const lst = [...best].sort((a, b) => a[1] - b[1]), lim = Math.max(lst[0][1] * 1.02, colW * 4.2);
      lst.filter(x => x[1] <= lim).forEach(([z]) => link(...z.split(':').map(Number))); });
  }
  function addRivals(){
    const k = K(); if (!k || k.rvs || !k.world) return;
    const n = k.lands.length, size = k.size || (n <= 7 ? 'small' : n <= 11 ? 'medium' : n <= 16 ? 'large' : 'vast');
    const plan = PLAN[size].map(([r, c]) => [r === 'any' ? (KG.rng(k.seed * 3 + 1)() < .5 ? 'kharn' : 'marrow') : r, c]);
    grow(k, plan);
    k.rvs = {}; plan.forEach(([r]) => { k.rvs[r] = {met: null, at: null, since: 0, rest: 0}; }); k.hold = k.hold || {};
    k.lands.forEach(L => { if (L.rv) k.alg[L.id] = 0; });
    KG.save();
  }
  KG.on.start.push(addRivals);

  /* ---- a season of pressure ---- */
  const govOf = L => Object.keys(K().govs || {}).find(n => K().govs[n] === L.id);
  const drainOf = (L, rid) => Math.max(2, Math.round(RV[rid].push * (govOf(L) ? .5 : 1)) - 2 * (KG.bldLv ? KG.bldLv(L, 'watchtower') : 0));
  function fall(L, rid, news){
    const k = K(); L.rv = rid; k.alg[L.id] = 20; k.seen[L.id] = 1; delete k.hold[L.id];
    Object.keys(k.govs || {}).forEach(n => { if (k.govs[n] === L.id) delete k.govs[n]; });
    if (k.raid && k.raid.lid === L.id) k.raid = null; if (k.ev && k.ev.lid === L.id) k.ev = null;
    Object.values(k.rvs).forEach(x => { if (x.at === L.id) x.at = null; }); k.rvs[rid].rest = turn() + 4;
    news.push(`<li class="kg-n-lost"><b>${esc4(L.name)} has fallen to ${esc4(RV[rid].short)}.</b> Its people still speak your name. Hold council there and win them back to 60%.</li>`);
  }
  function pressure(news){
    const k = K(), T = turn(), mineAt = () => new Set(Object.values(k.rvs).map(x => x.at).filter(Boolean));
    // a land won back in council
    k.lands.forEach(L => { if (L.rv && yours(L) && KG.alg(L) >= 60){ const was = L.rv; L.rv = null; setHold(L, 50); news.push(`<li class="kg-n-claim"><b>${esc4(L.name)} throws out ${esc4(RV[was].short)}!</b> The province is yours again, though its Hold is only 50%.</li>`); } });
    Object.entries(k.rvs).forEach(([rid, X]) => {
      const R = RV[rid]; if (!R || X.gone || X.vassal) return;
      if (X.met == null){ if (k.lands.some(L => L.rv === rid && KG.known(L))){ X.met = T; k.greet = [...(k.greet || []), rid]; news.push(`<li class="kg-n-seen">${crest(rid, 22)} <b>Your border now meets ${esc4(R.name)}.</b> ${esc4(R.ruler)} rules there, and ${R.way}. Watch the Hold of the lands beside it.</li>`); } return; }
      if (T - X.met < 2 || T < X.rest || peace(rid)) return;
      const taken = mineAt(), edge = k.lands.filter(L => KG.claimed(L) && !L.seat && touching(L).includes(rid));
      let L = X.at && edge.find(x => x.id === X.at);
      if (!L || T - X.since >= 6){ if (L) taken.delete(L.id);
        const free = edge.filter(x => !taken.has(x.id) && !(edge.length > 1 && T - X.since >= 6 && x.id === X.at)); if (!free.length){ X.at = null; return; }
        const lo = Math.min(...free.map(holdOf)), pick = free.filter(x => holdOf(x) <= lo + 10); L = pick[Math.floor(Math.random() * pick.length)];
        X.at = L.id; X.since = T; news.push(`<li class="kg-n-lost">${crest(rid, 22)} <b>${esc4(R.press)} ${esc4(L.name)}.</b> Its Hold will slip each month until you steady it.</li>`); return; }
      const h0 = holdOf(L), h1 = Math.max(0, h0 - drainOf(L, rid)); setHold(L, h1);
      if (h1 <= 0) return fall(L, rid, news);
      if (h1 < LOW && h0 >= LOW) news.push(`<li class="kg-n-lost"><b>${esc4(L.name)} is contested.</b> Its Hold is down to ${h1}%, and it pays no dues until you steady it.</li>`);
      else news.push(`<li class="kg-n-seen"><b>${esc4(R.short)} presses ${esc4(L.name)}.</b> Hold ${h0}% → ${h1}%.</li>`); });
    // a land nobody presses settles again on its own
    k.lands.forEach(L => { if (KG.claimed(L) && k.hold[L.id] != null && !mineAt().has(L.id)){ setHold(L, holdOf(L) + 4); if (holdOf(L) >= 100) delete k.hold[L.id]; } });
  }
  // steadying a land: council and building there
  function holdUp(L, d){ if (!K().rvs || L.seat || !KG.claimed(L) || (holdOf(L) >= 100 && d > 0) || !(touching(L).length || holdOf(L) < 100)) return ''; const a = holdOf(L); setHold(L, a + d); const b = holdOf(L); return a === b ? '' : `Hold of ${L.name}: ${a}% → ${b}%`; }

  /* ---- raids ---- */
  const raiders = L => touching(L).includes('kharn') && !peace('kharn') ? 'Kharn reavers' : 'Raiders from the hills';
  // a building in the province loses a level, or burns down if it has only one
  function burn(L){
    const P = KG.prov(L), ks = Object.keys(P.t); let line;
    if (ks.length){ const i = ks[Math.floor(Math.random() * ks.length)], st = P.t[i], nm = KG.stName(st);
      if ((st.lv || 1) > 1){ st.lv--; line = `The ${nm} burned and is back to level ${st.lv}.`; } else { delete P.t[i]; line = `The ${nm} burned to the ground.`; }
      // work under way on that tile is lost with it
      if (P.proj && String(P.proj.t) === String(i)) P.proj = null; }
    else { const g = Math.min(20, K().gold), l = Math.min(4, Math.max(0, P.pop - 8)); K().gold -= g; P.pop -= l; line = `They made off with ${g} Gold${l ? `, and ${l} People fled` : ''}.`; }
    if (!L.seat && touching(L).length) setHold(L, Math.max(1, holdOf(L) - 10));
    return line;
  }
  function raids(news, was){
    const k = K(), T = turn();
    if (k.raid){ const L = byId(k.raid.lid); if (k.raid.due == null) k.raid.due = T;
      if (!L || !KG.claimed(L)) k.raid = null;
      else if (T > k.raid.due){ const who = raiders(L), line = burn(L); k.raid = null; news.push(`<li class="kg-n-lost"><b>${who} struck ${esc4(L.name)}, and no one met them.</b> ${esc4(line)}</li>`); return; }
      else news.push(`<li class="kg-n-lost"><b>The raiders are at ${esc4(L.name)}.</b> Meet them before this month ends.</li>`);
      return; }
    const ps = KG.provinces(); if (!ps.length || T < 7 || (was !== 1 && was !== 3) || Math.random() >= .45) return;
    // the border is raided more often than the heartland
    const bag = ps.flatMap(L => Array(1 + (touching(L).length ? 1 : 0) + (touching(L).includes('kharn') && !peace('kharn') ? 2 : 0)).fill(L)), L = bag[Math.floor(Math.random() * bag.length)], early = KG.bldLv(L, 'watchtower') >= 1;
    k.raid = {lid: L.id, due: T + (early ? 1 : 0)};
    news.push(`<li class="kg-n-lost"><b>${raiders(L)} are sighted near ${esc4(L.name)}.</b> ${early ? 'Your Watchtower saw them early: you have two months to meet them.' : 'Meet them before this month ends, or something burns.'}</li>`);
  }
  KG.on.season.push((_, was) => {
    if (!K().rvs) return ''; const news = []; diplomacy(news); pressure(news);
    Object.entries(K().rvs).forEach(([rid, X]) => { if (!X.vassal) return; const g = heldBy(rid).length * 15; K().gold += g; news.push(`<li class="kg-n-claim">${crest(rid, 22)} <b>${esc4(RV[rid].short)} pays its tribute.</b> +${g} Gold.</li>`); }); raids(news, was); KG.save();
    return news.length ? `<div class="kg-harv"><small class="kg-kick">From the borders</small><ul class="kg-news">${news.join('')}</ul></div>` : '';
  });

  /* ---- war ---- */
  // Each season you can march once: onto a rival land that borders yours, or to drive off whoever presses one of your own.
  // Both are fought on the hex field against that rival's own squads. A capital can only be taken once it stands alone.
  // K.march: the season you last marched. A rival's record: lost (battles lost to you), vassal, asked (when it last offered).
  const ARMY = {kharn: ['reavers', 'axethrowers', 'brutes', 'warriders', 'reavers', 'brutes'], marrow: ['shieldbearers', 'crossbowmen', 'knights', 'spearmen', 'crossbowmen', 'ballista'],
    thorn: ['longbowmen', 'scouts', 'halberdiers', 'archers', 'scouts', 'longbowmen']};
  const LINES = {
    kharn: {meet: '“I speak for Brannoc of the Kharn. He saw your banner go up on his border and wanted to know whose it was. Now he knows. Hold it well. He’ll be watching whether you do.”',
      beat: ['“Hah! So there’s iron in you after all. Keep the land. I’ll want it back.”', '“My best were on that field. Yours were better. I don’t say that often, so remember it.”'],
      won: ['“That was it? My grandmother held a line longer than that, and she had one leg.”', '“Go home. Feed your people. Come back when you have an army.”'],
      last: '“My hall. You stood in my own hall and you won. There’s no shame in losing to that. The Kharn are done. The hill is yours.”',
      offer: '“Brannoc won’t say this himself, so I will. We’ve buried enough. Leave him his hall and his name, and the Kharn will ride under your banner and pay for the honor.”',
      yes: '“Good. He’ll shout for a day, and then he’ll keep his word. The Kharn always do.”', no: '“Then we’ll meet you at the gate. Bring everyone. We will.”'},
    marrow: {meet: '“Queen Odile of Vel Marrow sends her warmest greetings to a new neighbor. Such charming little harbors you have. She does hope we’ll be friends. Friendship is so much cheaper.”',
      beat: ['“Those soldiers were on a very expensive contract. Do enjoy the town. I’ll be adding it to your bill.”', '“Well played. I had that land insured, naturally, but it stings all the same.”'],
      won: ['“Did you think I only bought silk? Do send your captain my regards.”', '“You marched a long way to lose, Majesty. Shall I sell you the boats home?”'],
      last: '“Forty years I’ve run this harbor, and I never once made a deal I couldn’t get out of. Until now. The keys, Majesty. Mind the third step on the pier.”',
      offer: '“Her Majesty has been looking over the accounts, and this war is a dreadful investment. She proposes better terms. Vel Marrow keeps its queen, and you keep a share of everything that sails.”',
      yes: '“Splendid. She’ll be insufferable about how clever this was. The first chest is already on its way.”', no: '“A pity. She does so hate to be told no. I’ll see myself out.”'},
    thorn: {meet: '“The Archivist sends no gifts, Your Majesty. Only a page. It has your name at the top, and the rest is empty. She’d like to see what you put there.”',
      beat: ['“You fought for that town. I wonder if you’ll listen to it now. I’ll be reading along.”', '“So that’s how the chapter ends. I’d written it differently.”'],
      won: ['“The forest knew you were coming before you did. You march very loudly.”', '“I’ll write that you were brave. It’s kinder than what happened.”'],
      last: '“Every book here outlived the ones who wrote it. They’ll outlive you too. Promise me you won’t burn them, and the Heartgrove is yours.”',
      offer: '“She’s tired, Your Majesty. We all are. Let the Covenant keep its trees and its books, and we’ll tell your story the way it happened. That’s worth more than it sounds.”',
      yes: '“Thank you. She’s already started a new page. This one has both our names on it.”', no: '“Then she’ll write that down too.”'}};
  const FELL = {n: 0}, pickL = a => a[(FELL.n++) % a.length];
  const heldBy = rid => lands().filter(L => L.rv === rid), sworn = rid => !!(K().rvs && K().rvs[rid] && K().rvs[rid].vassal);
  const homeN = rid => lands().filter(L => L.home === rid).length, takenN = rid => lands().filter(L => L.home === rid && L.rv !== rid).length;
  // the squads waiting in a land: four at first, more and tougher as you push deeper, the most at a capital
  function army(rid, cap){ const n = takenN(rid); return {ids: ARMY[rid].slice(0, Math.min(6, 4 + (n >= 2 ? 1 : 0) + (cap ? 2 : n >= 4 ? 1 : 0))), hp: 1 + Math.min(.3, n * .06) + (cap ? .15 : 0)}; }
  const FARE = {take: 30, drive: 15};
  function whyNot(L, kind){
    const k = K(), X = k.rvs[kind === 'drive' ? pressedBy(L)[0] : L.rv];
    if (kind === 'take'){
      if (!(L.nb || []).some(j => KG.claimed(lands()[j]))) return 'None of your provinces border it yet.';
      if (L.cap && heldBy(L.rv).filter(x => x.home).length > 1) return `The capital stands behind ${heldBy(L.rv).filter(x => x.home).length - 1} other land${heldBy(L.rv).filter(x => x.home).length === 2 ? '' : 's'}. Take those first.`; }
    if (!X) return 'Nobody presses it now.';
    if (k.march === turn()) return 'Your army has already marched this month.';
    if (k.grain < FARE[kind]) return `Your army needs ${FARE[kind]} Grain to march, and you have ${k.grain}.`;
    return '';
  }
  function march(li, kind, sure){
    const k = K(), L = lands()[li]; if (!L || whyNot(L, kind)) return;
    if (kind === 'take' && dealsOn(L.rv).length && !sure){ const r = L.rv, nm = {trade: 'trade', truce: 'truce', ally: 'alliance'}, had = dealsOn(r).map(d => nm[d]).join(' and ');
      return talk({img: 'advisors/aldric-displeased', who: 'Chancellor Aldric', sub: 'A word before you march', line: `“We have ${had[0] === 'a' ? 'an' : 'a'} ${had} with ${esc4(RV[r].short)}, Your Majesty. Your name is on it. If we march now, every court on the map will know what your name is worth.”`,
        note: `This breaks your word. Every deal with ${RV[r].short} ends, its regard drops by 40, the other rivals trust you less, you lose 8% Favor, and later deals with ${RV[r].short} get harder for good.`, btns: [{t: 'Break our word and march', fn: () => { breakWord(r); march(li, kind, 1); }}, {t: 'Keep our word', go: 1, fn: () => {}}]}); }
    const rid = kind === 'drive' ? pressedBy(L)[0] : L.rv, A = army(rid, kind === 'take' && L.cap), near = (L.nb || []).map(j => lands()[j]).filter(KG.claimed);
    // the province the army marches from lends its Watchtower, Chapel and Library
    const from = kind === 'drive' ? L : near.sort((a, b) => ['watchtower', 'chapel', 'library'].reduce((s, x) => s + KG.bldLv(b, x) - KG.bldLv(a, x), 0))[0];
    if (kind === 'drive' && A.ids.length > 4) A.ids.length = 4;
    k.grain -= FARE[kind]; k.march = turn(); k.fight = {grain: FARE[kind]}; KG.save();
    KG.skirmish(li, false, L.cap && kind === 'take' ? [21, 17] : [19, 15], {kind, rid, foes: A.ids, hp: A.hp, from, title: kind === 'take' ? (L.cap ? 'The capital of ' + RV[rid].short : 'War with ' + RV[rid].short) : 'Driving off ' + RV[rid].short});
  }
  // the battle is over (called by the field): what it changed, what it paid, and the ruler's answer
  function warEnd(won, SK){
    const k = K(), {kind, rid} = SK.war, L = SK.L, X = k.rvs[rid], R = RV[rid]; let line, scene, got;
    if (won){ X.lost = (X.lost || 0) + 1; k.gold += kind === 'take' ? 60 : 30; k.lore += kind === 'take' ? 12 : 6; k.favor = Math.min(100, k.favor + (kind === 'take' ? 5 : 3));
      if (kind === 'take'){ shift(rid, rid === 'kharn' ? -3 : -8); L.rv = null; L.mine = 1; k.alg[L.id] = 60; setHold(L, 60); k.seen[L.id] = 1; KG.prov(L);
        if (!heldBy(rid).some(x => x.home)){ X.gone = 1; X.at = null; heldBy(rid).forEach(x => { x.rv = null; k.alg[x.id] = Math.max(60, KG.alg(x)); setHold(x, 60); }); }
        line = `${L.name} is yours.` + (X.gone ? ` ${R.name} has no lands left.` : ''); got = ['+60 Gold', '+12 Lore', '+5% Favor']; }
      else { if (rid === 'kharn') shift(rid, 3); setHold(L, holdOf(L) + 40); X.at = null; X.rest = turn() + 4; line = `${R.short} pulls back from ${L.name}. Its Hold is ${holdOf(L)}% now.`; got = ['+30 Gold', '+6 Lore', '+3% Favor']; }
      scene = {pose: X.gone ? 'neutral' : 'displeased', line: X.gone ? LINES[rid].last : pickL(LINES[rid].beat), sub: X.gone ? `${R.name} has fallen` : `After the battle for ${L.name}`};
      if (!X.gone && X.lost >= 3 && heldBy(rid).filter(x => x.home).length <= Math.ceil(homeN(rid) / 2) && turn() - (X.asked == null ? -99 : X.asked) >= 6){ k.offer = rid; X.asked = turn(); } }
    else { k.favor = Math.max(0, k.favor - 5); if (kind === 'drive') setHold(L, Math.max(1, holdOf(L) - 10));
      line = `Your army falls back${kind === 'drive' ? `, and ${L.name}’s Hold slips to ${holdOf(L)}%` : ''}.`; got = ['−5% Favor']; scene = {pose: 'pleased', line: pickL(LINES[rid].won), sub: `After the battle for ${L.name}`}; }
    KG.save();
    // the result shows first (js/gmking3.js), then the ruler has a word
    const li = lands().indexOf(L);
    return {line, got, who: R.ruler, next: () => talk({img: `rulers/${rid}-${scene.pose}`, who: R.ruler, sub: scene.sub, line: scene.line, btns: [{t: 'Return to the map', go: 1, fn: () => KG.mapScreen(li)}]})};
  }
  // someone from another court, standing in your great hall
  function talk(o){
    const ov = document.createElement('div'); ov.className = 'kg3-vnov kg4-talk'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', o.who);
    ov.innerHTML = `<div class="kg-scene kg-vn kg-vnsite"><svg class="kg-sitesc" viewBox="0 0 1376 768" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><image href="${KG.ART('backgrounds/' + (o.bg || 'great-hall'))}" width="1376" height="768" preserveAspectRatio="xMidYMid slice"/></svg>
      <img class="kg-vnchar kg-enter" src="${KG.ART(o.img)}" alt="${esc4(o.who)}">
      <div class="kg-hall"><div class="kg-pet kg-vnbox kg3-vnbox"><div class="kg-vnname"><b>${esc4(o.who)}</b><small>${esc4(o.sub)}</small></div>
        <div class="kg-vnscroll"><p class="kg-frame">${o.line}</p>${o.note ? `<p class="kg4-tnote">${esc4(o.note)}</p>` : ''}<div class="kg-btns">${o.btns.map((b, i) => `<button class="${b.go ? 'kg-go' : 'kg-btn'}" data-i="${i}" ${b.off ? 'disabled' : ''}>${esc4(b.t)}</button>`).join('')}</div></div></div></div></div>`;
    S().appendChild(ov); ov.querySelectorAll('[data-i]').forEach(b => b.onclick = e => { e.stopPropagation(); const f = o.btns[+b.dataset.i]; if (!f.stay) ov.remove(); f.fn(ov); });
    const g = ov.querySelector('.kg-go') || ov.querySelector('button'); if (g) g.focus({preventScroll: true}); if (KG.fx) KG.fx('page');
    return ov;
  }
  // a rival's envoy at your door: the first meeting, and the offer to serve you once they have lost enough
  function callers(){
    const k = K(); if (!k.rvs || k.ev || S().querySelector('.kg3-vnov,.kg-modal')) return;
    if (k.offer && RV[k.offer] && !sworn(k.offer) && !k.rvs[k.offer].gone){ const rid = k.offer, R = RV[rid], n = heldBy(rid).length, pay = n * 15;
      const done = (pose, line, note) => talk({img: `envoys/${rid}-${pose}`, who: `The envoy of ${R.short}`, sub: R.name, line, note, btns: [{t: 'Return to the map', go: 1, fn: () => KG.mapScreen()}]});
      return talk({img: `envoys/${rid}-neutral`, who: `The envoy of ${R.short}`, sub: 'An offer to swear to you', line: LINES[rid].offer,
        note: `If you accept, ${R.name} becomes your vassal: ${n} land${n === 1 ? ' counts' : 's count'} as sworn to you, you get ${pay} Gold a month, and ${R.short} never presses you again. If you refuse, the war goes on until you take the capital.`,
        btns: [{t: 'Refuse. The war goes on.', fn: () => { k.offer = null; KG.save(); done('displeased', LINES[rid].no); }}, {t: 'Accept their oath', go: 1, fn: () => { k.offer = null; swear(rid); done('pleased', LINES[rid].yes, `${R.name} is sworn to you.`); }}]}); }
    if (k.greet && k.greet.length){ const rid = k.greet.shift(), R = RV[rid]; KG.save();
      talk({img: `envoys/${rid}-neutral`, who: `The envoy of ${R.short}`, sub: `Your border now meets ${R.name}`, line: LINES[rid].meet, note: `${R.ruler} rules ${homeN(rid)} lands. Watch the Hold of your provinces beside them, or march on theirs from the map.`, btns: [{t: 'Receive the message', go: 1, fn: callers}]}); return; }
    if (k.envoy && !k.envoy.shown){ k.envoy.shown = 1; KG.save(); audience(); }
  }
  function swear(rid){ const k = K(), X = k.rvs[rid]; X.vassal = 1; X.at = null; X.trade = X.truce = X.ally = null; if (k.envoy && k.envoy.rid === rid) k.envoy = null; heldBy(rid).forEach(L => { if (yours(L)){ L.rv = null; k.alg[L.id] = 60; setHold(L, 60); } else k.seen[L.id] = 1; }); k.favor = Math.min(100, k.favor + 8); KG.save(); }
  KG.on.map.push(() => setTimeout(() => { if (KG.V && KG.V.screen === 'map' && KG.K && !S().querySelector('.kg-flyfog')) callers(); }, 700));
  // the way to war on a rival land's panel: who waits there, and the march
  function warBox(L){
    const A = army(L.rv, L.cap), why = whyNot(L, 'take');
    return `<div class="kg4-war"><small class="kg-kick">Holding this land</small><div class="kg4-army">${A.ids.map(id => `<img src="${KG.ART('troops/' + id + '-squad')}" alt="${esc4(KG.troopName(id))}" title="${esc4(KG.troopName(id))}">`).join('')}</div>
      <p>${A.ids.length} squads${A.hp > 1 ? `, ${Math.round((A.hp - 1) * 100)}% tougher than usual` : ''}. Win the battle and the land is yours. You bring ${KG.lineN()} squad${KG.lineN() === 1 ? '' : 's'}: set your lineup in a Barracks.${KG.lineN() < A.ids.length ? ` <b class="kg-bad">You’re outnumbered, so this will be a hard fight.</b>` : ''}</p>
      ${why ? `<p class="kg-upwhy">${esc4(why)}</p>` : ''}<button class="kg-go" data-kg="march" data-l="${lands().indexOf(L)}" data-k="take" ${why ? 'disabled' : ''}>March on ${esc4(L.name)} · ${FARE.take} Grain</button></div>`;
  }

  /* ---- envoys and deals ---- */
  // Every rival has a regard for you (X.regard, 0 to 100). Envoys come with offers and demands, and you can send your own.
  // Deals run for a number of seasons and are kept as the season they end: X.trade {until, give, get}, X.truce, X.ally.
  // Marching on a rival you have a deal with breaks your word: every deal with them ends, their regard drops hard, the
  // others hear of it, and X.broke counts it for good, which makes every later deal harder to win.
  const REGARD = {kharn: 35, marrow: 50, thorn: 45};
  const TRADE = {marrow: {give: ['grain', 12], get: ['gold', 24]}, kharn: {give: ['grain', 14], get: ['stone', 14]}, thorn: {give: ['gold', 12], get: ['lore', 8]}};
  const TOLL = {marrow: ['gold', 50], kharn: ['grain', 40], thorn: ['lore', 20]};
  const HELP = {kharn: 'reavers', marrow: 'knights', thorn: 'longbowmen'};
  const RES = {gold: 'Gold', grain: 'Grain', stone: 'Stone', lore: 'Lore'}, amt = ([r, n]) => `${n} ${RES[r]}`;
  const SPEAK = {
    marrow: {trade: '“Such a lot of grain you grow, Your Majesty, and such a lot of gold we have. It seems a shame to keep them apart. Shall we introduce them?”',
      truce: '“War is so bad for the shipping. Her Majesty suggests we both put it away for a while and see how much nicer everything gets.”',
      ally: '“Her Majesty doesn’t say this often. She’d like Vel Marrow to stand beside you. In public. With knights.”',
      toll: '“There’s a small matter of the harbor fee. For the strait, Your Majesty. The one you’ve been looking at. Looking is included.”',
      yes: ['“A pleasure, as always. I’ll have it copied out in the nice ink.”', '“Marvelous. Her Majesty will pretend she expected it.”'], no: ['“Ah. Well. I’ll tell her you’re thinking it over. It’s kinder.”', '“How disappointing. The wine here was so good, too.”'],
      up: '“You drive a hard bargain. I rather enjoyed that. Very well.”', down: '“Oh dear, no. I’m afraid that makes it a little more expensive.”',
      recall: '“Forgive me if I read this one twice, Your Majesty. The last paper you signed for us didn’t hold up very well.”'},
    kharn: {trade: '“You’ve got bread. We’ve got a mountain. Send carts up full, and we’ll send them down heavy.”',
      truce: '“Brannoc wants a few quiet months. Don’t ask why. Put your hand on it, and no Kharn blade crosses your border.”',
      ally: '“He’s watched you fight. He says you’ll do. Call for us, and the Kharn will come. That isn’t said lightly on the hill.”',
      toll: '“Winter was hard, and you’re fat with grain. Send some up, and we stay home. It’s a fair trade. You’d hate the other one.”',
      yes: ['“Good. A short talk is a good talk.”', '“Done, then. He’ll be pleased. You won’t be able to tell.”'], no: ['“Thought not. Sharpen something.”', '“That’s an answer. I’ll carry it up the hill.”'],
      up: '“Hm. You don’t scare easily. Fine. Your way.”', down: '“You talk like a man selling a lame horse. The price just went up.”',
      recall: '“You broke your word to us once. The Kharn cut that kind of thing into stone, so we won’t forget where to look.”'},
    thorn: {trade: '“We have more books than readers, Your Majesty. Help us keep the roof on, and you may borrow a few.”',
      truce: '“The forest is tired of listening for boots. Would you walk around it, for a while?”',
      ally: '“She let me read ahead a little. In the version where we stand together, more people live. I liked that one.”',
      toll: '“She’d like something from your library. Nothing rare. Only something true. She gets restless without it, and then stories start to spread.”',
      yes: ['“I’ll remember you said yes quickly. She likes that kind of detail.”', '“Then it’s written. Thank you.”'], no: ['“I see. I’ll leave the page blank, in case you change your mind.”', '“All right. She did say you might.”'],
      up: '“That was well argued. I’ll change the wording.”', down: '“I don’t think you believed that yourself. I’ll have to ask for more.”',
      recall: '“She keeps your last promise in the hall, Your Majesty. Under B, for broken.”'}};
  const rvOf = rid => K().rvs[rid], live = rid => { const X = K().rvs && K().rvs[rid]; return !!X && X.met != null && !X.vassal && !X.gone; };
  const regard = rid => { const X = rvOf(rid); if (X.regard == null) X.regard = REGARD[rid]; return X.regard; };
  const shift = (rid, d) => { rvOf(rid).regard = Math.max(0, Math.min(100, regard(rid) + d)); };
  const mood4 = n => n >= 80 ? 'Trusts you' : n >= 60 ? 'Friendly' : n >= 40 ? 'Watchful' : n >= 20 ? 'Cold' : 'Hostile';
  const on = (rid, k) => { const v = rvOf(rid)[k]; return v ? (k === 'trade' ? v.until : v) > turn() : false; };
  const leftOf = (rid, k) => { const v = rvOf(rid)[k]; return (k === 'trade' ? v.until : v) - turn(); };
  const peace = rid => live(rid) && (on(rid, 'truce') || on(rid, 'ally'));
  const seasons = n => `${n} month${n === 1 ? '' : 's'}`;
  const inHand = ([r, n]) => K()[r] >= n;
  function seal(rid, kind, t){
    const X = rvOf(rid), T = turn();
    if (kind === 'trade') X.trade = {until: T + t.len, give: t.give, get: t.get};
    else if (kind === 'truce'){ X.truce = T + t.len; X.at = null; }
    else if (kind === 'ally'){ X.ally = T + t.len; X.at = null; }
    else if (kind === 'toll'){ K()[t.give[0]] -= t.give[1]; X.at = null; X.rest = Math.max(X.rest || 0, T + 4); }
    shift(rid, {trade: 6, truce: 6, ally: 10, toll: 6}[kind]); KG.save();
  }
  // what a deal means, in one line
  const terms = (rid, kind, t) => { const S4 = RV[rid].short; return kind === 'trade' ? `Trade for ${seasons(t.len)}: you send ${amt(t.give)} and get ${amt(t.get)} every month.`
    : kind === 'truce' ? `Truce for ${seasons(t.len)}: ${S4} doesn’t press your lands or raid you, and you don’t march on theirs.`
    : kind === 'ally' ? `Alliance for ${seasons(t.len)}: a truce, and a squad of their ${KG.troopName(HELP[rid])} joins you when you defend a land or fight another rival.`
    : `They want ${amt(t.give)}. Pay, and they leave your lands alone for four months. Refuse, and they press you at once.`; };
  const base4 = (rid, kind) => kind === 'trade' ? {len: 8, give: TRADE[rid].give.slice(), get: TRADE[rid].get.slice()} : kind === 'truce' ? {len: 6} : kind === 'ally' ? {len: 12}
    : {give: rid === 'thorn' && K().lore < 20 ? ['gold', 35] : TOLL[rid].slice()};
  // one right answer betters the terms, a wrong one worsens them
  function haggle(kind, t, ok){ if (kind === 'trade') t.get[1] = Math.round(t.get[1] * (ok ? 1.35 : .8)); else if (kind === 'truce') t.len = ok ? 9 : 4; else t.give[1] = Math.round(t.give[1] * (ok ? .5 : 1.25)); return t; }
  const envoyArt = (rid, pose) => `envoys/${rid}-${pose}`, envoyOf = rid => `The envoy of ${RV[rid].short}`;
  // a question put in the middle of the talk: the envoy reacts, the answer and the reason show, then on you go
  function pose4(rid, o){
    const ov = talk({img: envoyArt(rid, 'neutral'), who: envoyOf(rid), sub: o.sub, line: o.line, btns: []}), host = document.createElement('div'), img = ov.querySelector('.kg-vnchar');
    ov.querySelector('.kg-btns').replaceWith(host);
    KG.askFmt(host, 'pick', lands().find(L => L.seat), res => { img.classList.remove('kg-enter'); img.src = KG.ART(envoyArt(rid, res.ok ? 'pleased' : 'displeased'));
      host.innerHTML = `<div class="kg-result ${res.ok ? 'good' : 'bad'}"><p>${o.say(res.ok)}</p>${res.fb || ''}<div class="kg-btns"><button class="kg-go">Go on</button></div></div>`;
      host.querySelector('.kg-go').onclick = e => { e.stopPropagation(); ov.remove(); o.then(res.ok); }; });
  }
  // an envoy standing in your hall with something to say
  function audience(){
    const E = K().envoy; if (!E || !live(E.rid)){ K().envoy = null; return; } const {rid, kind, t} = E, X = rvOf(rid), toll = kind === 'toll', L4 = SPEAK[rid];
    const end = (pose, line, note) => { K().envoy = null; KG.save(); talk({img: envoyArt(rid, pose), who: envoyOf(rid), sub: RV[rid].name, line, note, btns: [{t: 'Return to the map', go: 1, fn: () => KG.mapScreen()}]}); };
    const yes = () => { seal(rid, kind, t); end('pleased', pickL(L4.yes), toll ? `You paid ${amt(t.give)}. ${RV[rid].short} leaves your lands alone for four months.` : terms(rid, kind, t)); };
    const no = () => { shift(rid, toll ? -8 : -3); let note = '';
      if (toll){ const edge = lands().filter(L => KG.claimed(L) && !L.seat && touching(L).includes(rid) && !peace(rid)); if (edge.length){ const L = edge.reduce((a, b) => holdOf(b) < holdOf(a) ? b : a); X.at = L.id; X.since = turn(); X.rest = 0; setHold(L, Math.max(1, holdOf(L) - 10)); note = `${RV[rid].short} turns on ${L.name}. Its Hold drops to ${holdOf(L)}%.`; } }
      end('displeased', pickL(L4.no), note); };
    const btns = [{t: 'Let them wait', fn: () => {}}, {t: toll ? 'Refuse to pay' : 'Turn it down', fn: no}];
    if (kind !== 'ally' && !E.talked && KG.R.pool.length) btns.push({t: 'Bargain (1 question)', fn: () => pose4(rid, {sub: 'Bargaining', line: '“You want better terms? Then convince me.”', say: ok => ok ? L4.up : L4.down, then: ok => { E.talked = 1; haggle(kind, t, ok); shift(rid, ok ? 2 : -2); KG.save(); audience(); }})});
    btns.push({t: toll ? `Pay ${amt(t.give)}` : 'Accept', go: 1, off: toll && !inHand(t.give), fn: yes});
    talk({img: envoyArt(rid, 'neutral'), who: envoyOf(rid), sub: `${RV[rid].name} · ${mood4(regard(rid))}`, line: (X.broke && !E.talked ? L4.recall + ' ' : '') + L4[kind], note: terms(rid, kind, t), btns});
  }
  // your own envoy: three questions, and enough of them right to win the deal
  const needOf = (rid, kind) => Math.min(3, (kind === 'ally' ? 3 : 2) + (regard(rid) < 30 ? 1 : 0) + (rvOf(rid).broke ? 1 : 0) - (regard(rid) >= 75 ? 1 : 0));
  function whyNoTalk(rid, kind){
    const k = K(); if (on(rid, kind)) return `${seasons(leftOf(rid, kind))} left`; if (kind === 'truce' && on(rid, 'ally')) return 'your alliance covers it';
    if (kind === 'ally' && regard(rid) < 60) return 'they must be Friendly first'; if (!KG.R.pool.length) return 'you have no questions'; if (k.sent === turn()) return 'your envoy is away this month'; if (k.gold < 15) return 'an envoy costs 15 Gold'; return ''; }
  function parley(rid, kind){
    if (!live(rid) || whyNoTalk(rid, kind)) return; const k = K(), need = needOf(rid, kind), what = {trade: 'a trade', truce: 'a truce', ally: 'an alliance'}[kind]; k.gold -= 15; k.sent = turn(); KG.save();
    let n = 0, right = 0; const X = rvOf(rid), L4 = SPEAK[rid];
    const round = () => { if (right >= need || right + 3 - n < need) return done();
      pose4(rid, {sub: `You ask for ${what} · question ${n + 1} of 3, ${need} right wins it`, line: n ? '“Go on.”' : X.broke ? L4.recall : '“You called for me, Your Majesty. I’m listening.”', say: ok => ok ? '<b class="kg-good">A good point.</b> They nod.' : '<b class="kg-bad">That didn’t land.</b> They wait for something better.', then: ok => { n++; if (ok) right++; round(); }}); };
    const done = () => { const ok = right >= need, t = base4(rid, kind); shift(rid, ok ? 2 : -2); if (ok) seal(rid, kind, t); KG.save();
      talk({img: envoyArt(rid, ok ? 'pleased' : 'displeased'), who: envoyOf(rid), sub: RV[rid].name, line: pickL(ok ? L4.yes : L4.no), note: ok ? terms(rid, kind, t) : `No deal: ${right} right, and it took ${need}. You can try again next month.`, btns: [{t: 'Return to the map', go: 1, fn: () => KG.mapScreen(KG.V.sel)}]}); };
    round();
  }
  const dealsOn = rid => ['trade', 'truce', 'ally'].filter(x => on(rid, x));
  function breakWord(rid){
    const X = rvOf(rid), had = dealsOn(rid); if (!had.length) return; X.trade = X.truce = X.ally = null; X.broke = (X.broke || 0) + 1; shift(rid, -40);
    Object.keys(K().rvs).forEach(r => { if (r !== rid && live(r)) shift(r, -12); }); K().favor = Math.max(0, K().favor - 8); KG.save();
  }
  // each season: goods change hands, deals run out, and now and then someone comes to the gate
  function diplomacy(news){
    const k = K(), T = turn();
    Object.keys(k.rvs).forEach(rid => { if (!live(rid)) return; const X = rvOf(rid), R = RV[rid];
      if (X.trade && X.trade.until >= T){ const t = X.trade;
        if (inHand(t.give)){ k[t.give[0]] -= t.give[1]; k[t.get[0]] += t.get[1]; shift(rid, 1); news.push(`<li class="kg-n-claim">${crest(rid, 22)} <b>Trade with ${esc4(R.short)}.</b> −${amt(t.give)}, +${amt(t.get)}.</li>`); }
        else { X.trade = null; shift(rid, -6); news.push(`<li class="kg-n-lost">${crest(rid, 22)} <b>The carts for ${esc4(R.short)} stood empty.</b> You were short of ${amt(t.give)}, so the trade is off.</li>`); } }
      if (on(rid, 'ally')) shift(rid, 1); else if (!on(rid, 'trade') && regard(rid) !== REGARD[rid]) shift(rid, regard(rid) < REGARD[rid] ? 1 : -1);
      [['trade', 'The trade'], ['truce', 'The truce'], ['ally', 'The alliance']].forEach(([d, nm]) => { if (!X[d]) return; const l = leftOf(rid, d); if (l <= 0){ X[d] = null; news.push(`<li class="kg-n-seen">${crest(rid, 22)} <b>${nm} with ${esc4(R.short)} has run out.</b></li>`); } else if (l === 1) news.push(`<li class="kg-n-seen">${crest(rid, 22)} <b>${nm} with ${esc4(R.short)} ends after this month.</b></li>`); }); });
    if (k.envoy){ if (!live(k.envoy.rid)) k.envoy = null; else if (T - k.envoy.came >= 2){ shift(k.envoy.rid, -4); news.push(`<li class="kg-n-seen">${crest(k.envoy.rid, 22)} <b>${esc4(envoyOf(k.envoy.rid))} grew tired of waiting and went home.</b></li>`); k.envoy = null; } return; }
    if (k.offer || T < (k.envoyNext || 0) || Math.random() >= .4) return;
    const who = Object.keys(k.rvs).filter(r => live(r) && T - rvOf(r).met >= 2); if (!who.length) return;
    const rid = who[Math.floor(Math.random() * who.length)], g = regard(rid), W = {marrow: {trade: 5, truce: 2, toll: 2}, kharn: {trade: 2, truce: 3, toll: 5}, thorn: {trade: 4, truce: 3, toll: 2}}[rid], bag = [];
    if (!on(rid, 'trade')) bag.push(...Array(W.trade).fill('trade')); if (!peace(rid)){ bag.push(...Array(W.truce).fill('truce'), ...Array(W.toll + (g < 30 ? 3 : 0)).fill('toll')); } if (g >= 70 && !on(rid, 'ally')) bag.push('ally', 'ally', 'ally', 'ally');
    if (!bag.length) return; const kind = bag[Math.floor(Math.random() * bag.length)];
    k.envoy = {rid, kind, t: base4(rid, kind), came: T}; k.envoyNext = T + 3; news.push(`<li class="kg-n-seen">${crest(rid, 22)} <b>${esc4(envoyOf(rid))} is at the gate.</b> They wait for you on the map.</li>`);
  }
  // allies who send a squad: when a land of yours is attacked, or when you fight somebody else
  const helpers = war => K().rvs ? Object.keys(K().rvs).filter(r => live(r) && on(r, 'ally') && !(war && war.rid === r)).map(r => ({id: HELP[r], of: RV[r].short})) : [];
  function dealBox(rid){
    if (!live(rid)) return ''; const g = regard(rid), X = rvOf(rid), have = dealsOn(rid);
    const row = (kind, nm) => { const why = whyNoTalk(rid, kind); return `<button class="kg-btn" data-kg="parley" data-r="${rid}" data-k="${kind}" ${why ? 'disabled' : ''}>${nm}</button><small>${why ? esc4(why[0].toUpperCase() + why.slice(1)) : `Needs ${needOf(rid, kind)} of 3 right`}</small>`; };
    return `<div class="kg-mb kg4-deal"><div><span>Their regard for you</span><b>${mood4(g)}</b></div><div class="kg-bar2"><i style="width:${g}%"></i><em style="left:60%"></em></div>
      ${X.broke ? `<small class="kg4-broke">You broke your word to them ${X.broke === 1 ? 'once' : X.broke === 2 ? 'twice' : X.broke + ' times'}. They haven’t forgotten.</small>` : ''}
      ${have.length ? `<ul>${have.map(d => `<li>${esc4(d === 'trade' ? `Trade: −${amt(X.trade.give)}, +${amt(X.trade.get)} a month` : d === 'truce' ? 'Truce' : `Alliance: their ${KG.troopName(HELP[rid])} fight for you`)} <b>${seasons(leftOf(rid, d))} left</b></li>`).join('')}</ul>` : ''}
      <small class="kg-kick">Send an envoy · 15 Gold</small><div class="kg4-ask">${row('trade', 'Ask for a trade')}${row('truce', 'Ask for a truce')}${row('ally', 'Ask for an alliance')}</div></div>`;
  }

  /* ---- what you see ---- */
  // each rival's crest: the painted one once there is one, a plain shield in its colour until then
  const SIGN = {kharn: '<path d="M12 25 L20 9 M28 25 L20 9" stroke="#f3e3b5" stroke-width="2.6" stroke-linecap="round"/><path d="M9 12 Q14 6 18 11 L13 17 Q9 16 9 12Z M31 12 Q26 6 22 11 L27 17 Q31 16 31 12Z" fill="#f3e3b5"/>',
    marrow: '<path d="M20 7 V22 M20 8 Q30 13 28 21 H20Z M19 11 Q12 15 13 21 H19Z" fill="#f3e3b5" stroke="#f3e3b5" stroke-width="1.2"/><path d="M9 24 Q20 33 31 24Z" fill="#f3e3b5"/>',
    thorn: '<path d="M20 31 V19" stroke="#f3e3b5" stroke-width="3" stroke-linecap="round"/><path d="M20 6 Q30 11 28 18 Q25 24 20 21 Q15 24 12 18 Q10 11 20 6Z" fill="#f3e3b5"/>'};
  const shield = rid => `<path d="M5 4 H35 V20 Q34 32 20 38 Q6 32 5 20Z" fill="${RV[rid].col}" stroke="#2b2418" stroke-width="2.4" stroke-linejoin="round"/><path d="M8 7 H32 V20 Q31 30 20 35 Q9 30 8 20Z" fill="none" stroke="#e8b93a" stroke-width="1.6"/>${SIGN[rid]}`;
  const painted = rid => KG.ASZ('icons/crest-' + rid)[0] !== 100;
  const crest = (rid, s) => painted(rid) ? `<img class="kg4-crest" src="${KG.ART('icons/crest-' + rid)}" height="${Math.round(s * 1.2)}" alt="">` : `<svg class="kg4-crest" viewBox="0 0 40 41" width="${s}" height="${s}" aria-hidden="true">${shield(rid)}</svg>`;
  // the marks on the map: a crest over rival capitals and lost lands, and a warning over lands that are pressed or raided
  const mark = (x, y, inner) => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><g class="kg4-mark">${inner}</g></g>`;
  function marks(){
    const k = K(); if (!k.rvs) return ''; const out = [];
    k.lands.forEach((L, i) => { const st = KG.status(L); if (st === 'fog') return; const [x, y] = KG.hx(...k.world.places[i][0]);
      if (L.rv && (L.cap || yours(L))) out.push(mark(x, y - 50, `<g transform="translate(-20 -62)">${painted(L.rv) ? `<image href="${KG.ART('icons/crest-' + L.rv)}" x="3" y="-6" width="34" height="47"/>` : shield(L.rv)}</g>`));
      const by = pressedBy(L), raid = k.raid && k.raid.lid === L.id; if (L.rv || !(by.length || raid)) return;
      const low = contested(L), h = holdOf(L), c = low || raid ? '#c0281a' : '#b8791a', ln = 2 * Math.PI * 15;
      out.push(mark(x, y - 50, `<g transform="translate(0 -40)"${low || raid ? ' class="kg4-pulse"' : ''}><circle r="19" fill="#fbf3dc" stroke="#2b2418" stroke-width="2"/><circle r="15" fill="none" stroke="#e2d3a8" stroke-width="4"/><circle r="15" fill="none" stroke="${c}" stroke-width="4" stroke-dasharray="${(ln * h / 100).toFixed(1)} ${ln.toFixed(1)}" transform="rotate(-90)"/><image href="${KG.ART('icons/icon-' + (low || raid ? 'contested' : 'hold'))}" x="-13.5" y="-13.5" width="27" height="27"/></g>`)); });
    return out.join('');
  }
  // the coloured border of each rival's realm
  const tint = L => L.rv ? [RV[L.rv].col, sworn(L.rv) ? .12 : .22] : null;
  const tag = L => L.rv ? RV[L.rv].name + (sworn(L.rv) ? ' · sworn to you' : '') : K().rvs && !L.seat && touching(L).length ? `Hold ${holdOf(L)}%` : '';
  // what needs you, wherever you are on the map
  function alerts(){
    const k = K(); if (!k.rvs) return ''; const out = [], go = (L, cls, t, s) => out.push(`<button class="kg4-alert ${cls}" data-kg="goland" data-l="${k.lands.indexOf(L)}"><b>${esc4(t)}</b><small>${esc4(s)}</small></button>`);
    if (k.raid){ const L = byId(k.raid.lid); if (L && KG.claimed(L)) go(L, 'bad', `Raiders near ${L.name}`, k.raid.due > turn() ? 'They strike at the end of next month' : 'They strike when this month ends'); }
    if (k.envoy && live(k.envoy.rid)) out.push(`<button class="kg4-alert envoy" data-kg="audience">${crest(k.envoy.rid, 26)}<span><b>${esc4(envoyOf(k.envoy.rid))} is waiting</b><small>Hear them out</small></span></button>`);
    Object.entries(k.rvs).forEach(([rid, X]) => { const L = X.at && byId(X.at); if (L && KG.claimed(L)) go(L, contested(L) ? 'bad' : '', contested(L) ? `${L.name} is contested` : `${RV[rid].short} presses ${L.name}`, `Hold ${holdOf(L)}%, −${drainOf(L, rid)}% a month`); });
    return out.length ? `<div class="kg4-alerts">${out.join('')}</div>` : '';
  }
  // the panel of a land that isn't yours but a rival's
  function rivalPanel(L){
    const R = holder(L), m = KG.alg(L), n = lands().filter(x => x.rv === L.rv).length, back = yours(L), vas = sworn(L.rv);
    return `<small class="kg-kick kg4-rk">${crest(L.rv, 26)}${esc4(R.name)}${L.cap ? ' · the capital' : ''}</small><h2>${esc4(L.name)}</h2>
      <p class="kg-txt">${back ? `This land was yours. It answers to ${esc4(R.ruler)} now, but its people remember you.` : `${esc4(R.ruler)} rules here, with ${n} land${n === 1 ? '' : 's'} in all.`}</p>
      ${back ? `<div class="kg-mb"><div><span>Allegiance to you</span><b>${m}%</b></div><div class="kg-bar2"><i style="width:${m}%"></i><em style="left:60%"></em></div><small>Win it back to 60% in council and it returns when the month ends.</small></div>
        <button class="kg-go kg-council" data-kg="council" ${KG.R.pool.length ? '' : 'disabled'}><img src="${KG.ART('icons/icon-council')}" alt="">Hold council on ${esc4(L.name)}</button>`
        : vas ? `<p class="kg-note">${esc4(R.short)} is sworn to you. It keeps its ruler and pays you ${n * 15} Gold every month.</p>`
        : `<div class="kg-advice">${KG.face('Vex', 44)}<p>${R.say} <i>Spymaster Vex</i></p></div>${dealBox(L.rv)}${warBox(L)}`}
      <small class="kg-kick">Places</small><div class="kg-places">${L.areas.map((a, i) => `<button class="kg-place" data-kg="fly" data-i="${i}"><span><b>${esc4(a.name)}</b><em>${esc4(R.short)}</em></span></button>`).join('')}</div>`;
  }
  // Hold, on the panel of a border land of yours
  KG.on.panel.unshift(L => {
    if (!K().rvs || !KG.claimed(L)) return ''; const t = touching(L), h = holdOf(L);
    if (L.seat) return t.length ? '<p class="kg-note">Your seat can never be taken.</p>' : '';
    if (!t.length && h >= 100) return '';
    const by = pressedBy(L), low = contested(L), d = by.reduce((s, r) => s + drainOf(L, r), 0), help = [govOf(L) ? '' : 'a governor halves the pressure', KG.bldLv(L, 'watchtower') < 3 ? 'each Watchtower level takes 2% off it' : ''].filter(Boolean).join(', and ');
    return `<div class="kg-mb kg4-hold${low ? ' low' : ''}"><div><span class="kg4-hl"><img src="${KG.ART('icons/icon-' + (low ? 'contested' : 'hold'))}" alt="">Hold${low ? ' · contested' : ''}</span><b>${h}%</b></div><div class="kg-bar2"><i style="width:${h}%"></i><em style="left:${LOW}%"></em></div>
      <small>${by.length ? `${by.map(r => RV[r].short).join(' and ')} takes ${d}% each month. Right answers in council here win back 6% each${help ? '; ' + help : ''}.` : t.length ? `Beside ${t.map(r => RV[r].short).join(' and ')}. Nobody presses it now.` : 'It is settling again.'}${low ? ' It pays no dues while contested.' : ''}</small>${by.length ? (() => { const why = whyNot(L, 'drive'); return `<button class="kg-btn" data-kg="march" data-l="${lands().indexOf(L)}" data-k="drive" ${why ? 'disabled' : ''}>Drive ${esc4(RV[by[0]].short)} off in battle · ${FARE.drive} Grain</button>${why ? `<small>${esc4(why)}</small>` : ''}`; })() : ''}</div>`;
  });
  KG.on.act.push((a, b) => { if (a === 'goland' && KG.goLand) KG.goLand(+b.dataset.l); else if (a === 'march') march(+b.dataset.l, b.dataset.k); else if (a === 'parley') parley(b.dataset.r, b.dataset.k); else if (a === 'audience') audience(); });

  Object.assign(KG, {helpers, regard, warEnd, warMarch: march, swornN: () => K().rvs ? lands().filter(L => L.rv && sworn(L.rv)).length : 0, talk4: talk, RV, holdOf, contested, touching, pressedBy, holdUp, burn, turn, rivals: {marks, tint, tag, alerts, panel: rivalPanel, crest}});
})();
