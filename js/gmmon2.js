/* ---------- Monster battle, part 2: the journey ----------
   Pick a starter, then travel six regions (Meadow, Coral Beach, Crystal Caves, Ember Volcano, Shadow Woods, Summit
   City), each in one of two versions, linked by a world map (js/gmmonmap.js). Each visit to a region is a fresh
   14-floor map, Slay the Spire style: wild monsters (catch them with capture orbs), rival trainers, elites,
   camps, shops, treasure, mysteries, and a boss at the top; then on to the next region, or deeper into this one.
   Your team's health carries between stops, and the journey is one for every guide, saved in 'fb.mon' under 'one'.
   Battles: each monster fights with up to 5 moves it has learned (js/gmmonmv.js has every move, how each animates and
   sounds, and who learns what at which level). Pick a move, then answer to land it; the kind of move decides how you
   answer (js/gmfmt.js): a quick move is a true-or-false and goes first, a strike a normal question, a technique a match
   / order / spot / build, a special (needs a full Focus meter) a build-it, and each type's three mind moves use your
   answers their own way. A wrong answer fizzles the move; a fast right answer is a critical hit; right answers in a row
   make attacks 5% stronger each, up to 25%. Teams of up to three, switching, eight types, statuses, weather, items,
   levels, and evolution (most lines at levels 16 and 32). */

GB['monster-battle'] = (() => {
  let R, S, J, B;
  const KEY = 'fb.mon';
  // small pictures for the battle and map buttons, so each one is easy to spot
  const MB_IC = {
    fight: '<path d="M5 4l9 9M4 5l1-1M19 4l-9 9M20 5l-1-1M8 14l-3 3M16 14l3 3M4 18l2 2M20 18l-2 2M6 16l2 2M18 16l-2 2" stroke-width="2.4"/>',
    swap: '<path d="M4 9h13l-3.5-3.5M20 15H7l3.5 3.5" stroke-width="2.4"/>',
    bag: '<path d="M6 9a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v10a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1z" fill="#c98a43"/><path d="M9 7V5.5a3 3 0 0 1 6 0V7M8 13h8v4H8z" stroke-width="2"/>',
    orb: '<path d="M3.5 12a8.5 8.5 0 0 1 17 0z" fill="#e5383b"/><path d="M3.5 12a8.5 8.5 0 0 0 17 0z" fill="#fff"/><circle cx="12" cy="12" r="8.5" stroke-width="2"/><path d="M3.5 12h5.5M15 12h5.5" stroke-width="2"/><circle cx="12" cy="12" r="2.6" fill="#fff" stroke-width="2"/>',
    run: '<path d="M10 4H5v16h5" stroke-width="2.2"/><path d="M11 12h9M16.5 8.5L20 12l-3.5 3.5" stroke-width="2.4"/>',
    team: '<g fill="currentColor" stroke="none"><ellipse cx="12" cy="16" rx="4.6" ry="3.8"/><circle cx="6" cy="10.5" r="2"/><circle cx="9.3" cy="6.6" r="2"/><circle cx="14.7" cy="6.6" r="2"/><circle cx="18" cy="10.5" r="2"/></g>',
    dex: '<path d="M5 4.5h10.5a3 3 0 0 1 3 3v12H8a3 3 0 0 1-3-3z" fill="#e5383b"/><path d="M5 16.5a3 3 0 0 1 3-3h10.5M9 8h6" stroke-width="2"/>',
    world: '<circle cx="12" cy="12" r="8.5" fill="#5fb3e6"/><path d="M7 7.5c2 1 1.5 3 3.5 3.5s1 3 2.5 3M15 5c-.5 2 1.5 3 3.5 3M13.5 20c.5-2 2.5-3 4-3" stroke-width="1.8"/><circle cx="12" cy="12" r="8.5" stroke-width="2"/>',
    review: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 2h5.2c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z" fill="#ffd34d" stroke-width="2"/>',
  };
  const mbIc = k => `<svg class="mb-ic mb-ic-${k}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${MB_IC[k]}</svg>`;
  // one journey across every study guide. Saves from when each guide had its own journey stay where they are; the
  // first time, the one you're furthest along in becomes the shared journey.
  const ONE = 'one';
  const far = j => !j || !j.mons || !j.mons.length ? -1 : (j.ng || 0) * 1e6 + (j.badges || []).length * 1e4 + (j.open || 0) * 1e3 + (j.reg || 0) * 100 + (j.map && j.map.path ? j.map.path.length : 0) + (j.mons.length / 1000);
  const load = () => { const all = store.get(KEY, {}) || {}; if (Object.prototype.hasOwnProperty.call(all, ONE)) return all[ONE] || null;
    const best = Object.keys(all).map(k => all[k]).filter(j => far(j) >= 0).sort((a, b) => far(b) - far(a))[0] || null;
    if (best){ all[ONE] = best; store.set(KEY, all); } return best; };
  const save = () => { if (!R || !J) return; const all = store.get(KEY, {}) || {}; all[ONE] = J; store.set(KEY, all); };
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = a => a[Math.floor(Math.random() * a.length)];
  // the region you're in, in the version this visit drew (its name, weather, wild monsters and boss)
  const reg = () => { const M = J.map, r = MB_REG[Math.min(J.reg, MB_REG.length - 1)], vi = M && M.variant || 0, v = r.v[vi];
    return {...r, ...v, wild: r.wild[vi], lv: M && M.lv || r.lv, boss: M && M.boss || v.boss}; };
  const monById = id => J.mons.find(m => m.id === id);
  const team = () => J.team.map(monById).filter(Boolean);
  const alive = m => m && m.hp > 0;
  const lvAdd = () => (J.ng || 0) * 6;      // a second journey is tougher
  // items were tagged by the old four regions (meadow, beach, volcano, storm); the caves sell what the volcano did, the woods what the peak did
  const tier = () => [0, 1, 2, 2, 3, 3][J.reg] || 0;
  function mkMon(sp, lv, own){
    const m = {id: own ? 'm' + (J.nextId = (J.nextId || 1) + 1) : 'f' + Math.random().toString(36).slice(2, 8), sp, lv, xp: 0, evo: mbStageAt(sp, lv), mv: mbDefaultMoves(sp, lv), nat: pick(MB_NATS)};
    m.hp = mbStats(m).max; return m;
  }
  function addMon(m){ J.mons.push(m); J.seen[m.sp] = 1; (J.caught = J.caught || {})[m.sp] = 1; if (J.team.length < 3) J.team.push(m.id); R.dexNew = (R.dexNew || []).concat(dexCheck()); }
  // the Dex: every line you've seen and caught. Catching more lines earns rewards at these counts
  const DEX_R = [[5, {charm: 3}, 0], [10, {silver: 2}, 50], [15, {gold: 1}, 100], [25, {silver: 3, gold: 1}, 200], [35, {gold: 2}, 300], [45, {gold: 3}, 500], [56, {gold: 5}, 1000]];
  const dexRw = (it, co) => [...Object.entries(it).map(([k, v]) => `${v} ${MB_ITEMS[k].n}${v > 1 ? 's' : ''}`), ...(co ? [`${co} coins`] : [])].join(' and ');
  function dexCheck(){
    const n = Object.keys(J.caught || {}).length, out = [];
    while ((J.dexr || 0) < DEX_R.length && n >= DEX_R[J.dexr || 0][0]){ const [c, it, co] = DEX_R[J.dexr || 0];
      Object.entries(it).forEach(([k, v]) => J.bag[k] = (J.bag[k] || 0) + v); J.coins += co; J.dexr = (J.dexr || 0) + 1; out.push(`Dex: ${c} caught! You get ${dexRw(it, co)}.`); }
    return out;
  }
  const dexNote = () => { const d = R.dexNew || []; R.dexNew = []; return d.length ? `<div class="mb-joined mb-dexgot">${mbItemIcon('gold', false, 48)}<div>${d.map(x => `<b>${x}</b>`).join('')}</div></div>` : ''; };

  /* ---- a fresh map of a region (deep: how far past the boss), in a version picked now unless given ---- */
  function newMap(ri, deep, variant){
    J.reg = ri; J.map = mbGenMap(ri, Math.floor(Math.random() * 1e9), deep || 0, variant, deep ? null : legLeft(ri)[0]);
  }
  // going to another region: the trail you leave is kept (J.maps, by region) unless you finished it, and a trail you
  // left in the region you're heading to is picked up where you were. Returns true when there was one to pick up.
  function travel(i){
    J.maps = J.maps || {};
    if (J.map && !J.map.won) J.maps[J.reg] = J.map; else delete J.maps[J.reg];
    const kept = J.maps[i]; delete J.maps[i];
    if (kept && !kept.won){ J.reg = i; J.map = kept; return true; }
    return false;
  }
  // the region's legendaries you haven't recruited yet
  function legLeft(ri){ return (MB_REG[ri].leg || []).filter(sp => !(J && J.mons || []).some(m => m.sp === sp)); }
  function newJourney(sp){
    J = {v: 2, rv: 1, seed: Math.floor(Math.random() * 1e9), reg: 0, open: 0, coins: 60, bag: {potion: 2, charm: 5}, mons: [], team: [], nextId: 1, seen: {}, caught: {}, dexr: 0, badges: [], wins: 0, ng: 0, tut: 1};
    addMon(mkMon(sp, 3, true)); newMap(0); save();
  }

  /* ---- start ---- */
  function start(r, st){
    R = r; S = st; J = load(); B = null;
    // which music fits: the region's map theme, a fight, or a boss or legendary
    r.mood = () => !B ? `map:${J && J.reg || 0}` : (B.kind === 'boss' || (B.op && B.op.boss) || B.legend) ? 'boss' : `battle:${J && J.reg || 0}`;
    if (J && (!J.map || !J.mons || !J.mons.length)) J = null;
    // monsters from before natures get one now
    if (J && J.mons.some(m => !MB_NAT[m.nat])){ J.mons.forEach(m => { if (!MB_NAT[m.nat]){ m.nat = pick(MB_NATS); m.hp = Math.min(m.hp, mbStats(m).max); } }); save(); }
    // monsters from before the full roster: the three-form lines have two evolutions now (old evo 1 was the last form)
    if (J && !J.rv){ J.mons.forEach(m => { const e = MB_SP[m.sp] && MB_SP[m.sp].evo || [];
        if (m.evo && e.length > 1) m.evo = ['pebble', 'puff', 'splash'].includes(m.sp) ? 2 : mbStageAt(m.sp, m.lv) || 1; else m.evo = Math.min(m.evo || 0, e.length);
        m.hp = Math.min(m.hp, mbStats(m).max); }); J.rv = 1; save(); }
    // a finished journey: start again from the meadow, tougher, keeping every monster
    // a journey from before the world map: four regions became six (the old ones keep their badges), and the
    // trail becomes a fresh map of the first region without a badge
    if (J && (!J.v || J.v < 2)){ const old = ['meadow', 'beach', 'volcano', 'storm'];
      J.badges = (J.badges || []).filter(b => old.includes(b)); let o = 0; while (o < MB_REG.length - 1 && J.badges.includes(MB_REG[o].id)) o++;
      J.open = o; delete J.row; delete J.at; J.v = 2; J.maps = {}; newMap(o); save(); }
    if (J && !J.caught){ J.caught = {}; J.mons.forEach(m => J.caught[m.sp] = 1); J.dexr = 0; save(); }
    if (J && J.done){ J.ng = (J.ng || 0) + 1; J.badges = []; J.open = 0; J.done = false; J.maps = {}; newMap(0); J.mons.forEach(m => m.hp = mbStats(m).max); save(); }
    if (!J) starter(); else if (J.tut) worldScreen(); else if (!resumeStop()) mapScreen();
  }
  const frame = (scene, vs) => { gbFrame(S, scene, '← Save and leave', '', vs || ''); S.querySelector('#gbMain').innerHTML = `<div class="mb-pan" id="mbPan"></div>`; S.querySelector('.rc-top').classList.add('mb-top');
    MB_REG.forEach((_, k) => S.classList.toggle('mb-r' + k, k === (J ? J.reg : 0))); S.classList.toggle('mb-v1', !!(J && J.map && J.map.variant)); };   // the ground below the scene matches the region
  const pan = h => { S.querySelector('#mbPan').innerHTML = h; };

  /* ---- choosing your first monster ---- */
  function starter(){
    const st = ['ember', 'splash', 'sprout'];
    frame(`<svg class="rc-scene mb-arena" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${mbBgTown()}<g transform="translate(190 380)">${mbGuide(1.05)}</g>${st.map((sp, k) => `<g transform="translate(${500 + k * 300} 250)"><ellipse cy="64" rx="92" ry="20" fill="#c9b48a" stroke="#7a6440" stroke-width="5"/><ellipse cy="58" rx="92" ry="20" fill="#e8d9b0" stroke="#7a6440" stroke-width="5"/><g transform="scale(1.15) scale(-1 1)">${mbArt(sp, 0, {d: -k * .4})}</g></g>`).join('')}</svg>`);
    pan(`<div class="mb-card mb-tut">${hazel('<p>Hello there! I’m Warden Hazel, and I look after young monsters until they find a trainer.</p><p>Nobody heads out on a journey alone. These three are ready for a partner. Which one will travel with you?</p>')}</div>
      <div class="mb-card"><h2>Choose your first monster</h2><p>It’ll travel with you across six regions. You’ll meet and recruit more along the way.</p>
      <div class="mb-start">${st.map(sp => { const s = MB_SP[sp]; return `<button class="mb-pickm" data-gb="st${sp}">${mbThumb({sp, evo: 0}, 76)}<span><b>${s.n[0]}</b> ${mbTypeChips({sp, evo: 0})}<small>${esc(s.about)}</small><small class="mb-sw">Strong against ${MB_STRONG[s.type].map(t => MB_TN[t]).join(' and ')} · weak against ${mbWeakTo(s.type).map(t => MB_TN[t]).join(' and ')}</small></span></button>`; }).join('')}</div>
      <details class="mb-how"><summary>How battles work</summary><p>Each monster fights with up to 5 moves and learns new ones as it levels up. Pick a move, then answer to land it. Each kind of move asks in its own way: a <b>quick move</b> is a true-or-false and goes first, a <b>strike</b> is a normal question, a <b>technique</b> is a match, order, spot-the-wrong-one or build question, and a <b>special</b> (needs a full Focus meter) asks you to build the answer. Every type also has <b>mind moves</b> that use your answers in their own way. A wrong answer and the move fizzles. A fast right answer is a <b>critical hit</b>. Every right answer fills your Focus meter, and right answers in a row make your attacks 5% stronger each, up to 25%.</p><p>Every type is strong against two others and weak against two. Super-effective hits do 50% more.</p></details></div>`);
  }

  /* ---- Pebbleford, where the journey starts: Warden Hazel shows you how to catch a monster ---- */
  const hazel = (h, s) => `<div class="mb-guide"><svg viewBox="-70 -200 140 210" width="${s || 92}" height="${(s || 92) * 1.5}" aria-hidden="true">${mbGuide()}</svg><div class="mb-say"><b>Warden Hazel</b>${h}</div></div>`;
  function townScreen(){
    const m = team()[0];
    frame(`<svg class="rc-scene mb-arena mb-town" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${mbBgTown()}<g transform="translate(560 360)">${mbGuide(1.1)}</g><g transform="translate(820 350) scale(.9)"><g transform="scale(-1 1)">${mbArt(m.sp, m.evo)}</g></g>
      <g transform="translate(720 52)"><rect x="-150" y="-24" width="300" height="48" rx="24" fill="rgba(20,16,30,.6)"/><text y="9" text-anchor="middle" class="mb-rt">Pebbleford</text></g></svg>`);
    pan(`<div class="mb-card mb-tut">${hazel(`<p>Welcome to Pebbleford! ${esc(mbName(m))} looks happy to be here.</p><p>Out in Sunny Meadow you’ll meet wild monsters, and any of them could join your team. There’s one rummaging in my garden right now. Come on, I’ll show you how to catch it.</p>`)}
      <div class="mb-btns"><button class="mb-go1" data-gb="tutgo">Show me how</button><button class="mb-b" data-gb="tutskip">I know how already</button></div></div>`);
  }
  // back in town after the lesson: Hazel waves you on
  function townVisit(){
    const m = team()[0];
    frame(`<svg class="rc-scene mb-arena mb-town" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${mbBgTown()}<g transform="translate(560 360)">${mbGuide(1.1)}</g><g transform="translate(820 350) scale(.9)"><g transform="scale(-1 1)">${mbArt(m.sp, m.evo)}</g></g></svg>`);
    pan(`<div class="mb-card mb-tut">${hazel(`<p>Back already? ${esc(mbName(m))} is looking strong. You’ve caught ${Object.keys(J.caught || {}).length} kinds of monster so far. Keep going!</p>`)}</div><div class="mb-btns"><button class="mb-go1" data-gb="world">Back to the world map</button></div>`);
  }
  // the garden visitor: a common meadow monster at level 2 that won't faint, so the lesson always ends with a catch
  function tutBattle(){
    const st = team()[0], wild = (MB_REG[0].wild[J.map.variant || 0] || []).filter(sp => !mbRare(sp) && sp !== st.sp && !MB_LEG.includes(sp));
    if (!J.bag.charm) J.bag.charm = 1;
    battle('wild', {sp: wild[0] || 'puff', lv: 2, tut: 1});
  }
  // what Hazel says during the lesson, by how it's going
  function tutTip(){
    const f = fo(), weak = f.hp <= mbStats(f).max * .6;
    return `<div class="mb-card mb-tut">${hazel(weak ? `<p>See how worn out it is? Now’s your chance. Pick <b>Capture orb</b> and throw one.</p>` : `<p>A healthy monster slips out of an orb easily, so weaken it first. Pick <b>Fight</b>, choose a move, and answer the question to land it.</p>`, 60)}</div>`;
  }

  /* ---- the map ---- */
  // the banner over the map: just the region's scenery (the card below names the place)
  function mapBanner(){
    const M = J.map;
    return `<svg class="rc-scene mb-arena mb-banner" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${mbBg(J.reg, true, M.variant)}</svg>`;
  }
  const stopName = k => k === 'boss' ? J.map.boss.n : MB_NT[J.map.nodes[k].t].n;
  const stopAbout = k => { if (k === 'boss') return J.map.boss.t;
    const n = J.map.nodes[k], d = n.d || {};
    if (n.t === 'wild' && MB_SP[d.sp]) return `${MB_SP[d.sp].n[mbStageAt(d.sp, d.lv)]} · level ${d.lv}`;
    if (n.t === 'elite' && (d.ace || MB_SP[d.sp])) return d.alpha ? `Alpha ${MB_SP[d.sp].n[mbStageAt(d.sp, d.lv)]} · level ${d.lv}` : `An ace trainer · 3 monsters · level ${d.lv}`;
    if (n.t === 'trainer' && d.size) return `${d.size} monster${d.size > 1 ? 's' : ''} · level ${d.lv}`;
    if (n.t === 'legend' && MB_SP[d.sp]) return `${MB_SP[d.sp].n[0]} · level ${d.lv}`;
    return MB_NT[n.t].about; };
  const stopIcon = k => { const t = k === 'boss' ? null : MB_NT[J.map.nodes[k].t];
    return t ? `<svg viewBox="-22 -22 44 44" width="40" height="40"><circle r="19" fill="#fff" stroke="${t.c}" stroke-width="3.5"/><g fill="${t.c}">${MB_ICON[J.map.nodes[k].t]}</g></svg>` : mbBadge(J.reg, 40); };
  function mapScreen(msg){
    B = null; R.atCamp = false; if (!team().some(alive)){ J.mons.forEach(m => m.hp = mbStats(m).max); save(); }
    if (J.learnQ && J.learnQ.length){ learnScreen(msg); return; }
    frame(mapBanner());
    const M = J.map, rg = reg(), nx = mbMapReach(M), T = M.boss.team, lead = team().find(alive) || team()[0], mini = M.boss.mini;
    const weak = [...new Set(T.flatMap(([sp]) => mbWeakTo(MB_SP[sp].type)))];
    const after = M.won ? `<div class="mb-card mb-win mb-after">${mini ? `<h2>${esc(M.boss.n)} is down!</h2><p>The deep trail goes on, and it gets harder.</p>` : `<div class="mb-badge">${mbBadge(J.reg)}<div><b>${MB_BADGE[J.reg]} badge</b><small>${esc(M.boss.n)}: “You earned this. The road ahead is tougher.”</small></div></div>`}
      <div class="mb-btns"><button class="mb-go1" data-gb="nextreg">${J.reg >= MB_REG.length - 1 ? 'Finish the journey' : `Next region: ${esc(MB_REG[J.reg + 1].v[0].n)}`}</button><button class="mb-b" data-gb="deeper">Venture deeper</button></div></div>` : '';
    pan(`<div class="mb-card mb-maphead"><div><small class="mb-kick">Level ${M.lv[0]}–${M.lv[1]}${M.deep ? ` · deep trail ${M.deep}` : ''}</small><h2>${esc(M.deep ? `${rg.n}: deep trail` : rg.n)}</h2><p>${esc(M.deep ? 'Off the main trail, the monsters get bigger.' : rg.flavor)} ${esc(rg.sky)}.</p></div><div class="mb-purse"><b>${J.coins}</b><small>coins</small></div></div>
      ${msg ? `<div class="mb-note">${msg}</div>` : ''}${after}
      <div class="mb-rv"><div class="mb-mapcol"><div class="mb-mapw${MB_DARK[J.reg] ? ' dark' : ''}" id="mbMapW">${mbMapSvg(M, lead, k => `${stopName(k)}: ${stopAbout(k)}`)}</div></div>
      <div class="mb-side">
        <div class="mb-card"><small class="mb-kick">${mini ? 'Deep inside' : 'At the top'}</small><h3>${esc(M.boss.n)}</h3>
          <div class="mb-brow${mini ? ' one' : ''}">${T.map(([sp, lv]) => { const e = mbStageAt(sp, lv); return `<div class="mb-bmon">${mbThumb({sp, evo: e}, 60)}<b>${MB_SP[sp].n[e]}</b><small>Lv ${lv}</small>${mbTypeChips({sp, evo: e})}</div>`; }).join('')}</div>
          <p class="mb-weak">Weak to: ${weak.map(t => `<span class="mb-type" style="--tc:${MB_TC[t]}">${MB_TN[t]}</span>`).join(' ')}</p></div>
        ${teamStrip()}
        <div class="mb-btns"><button class="mb-b mb-bi" data-gb="team">${mbIc('team')}Team and Den (${J.mons.length})</button><button class="mb-b mb-bi" data-gb="dex">${mbIc('dex')}Dex (${Object.keys(J.caught || {}).length})</button><button class="mb-b mb-bi" data-gb="bag">${mbIc('bag')}Bag</button><button class="mb-b mb-bi" data-gb="world">${mbIc('world')}World map</button><button class="mb-b mb-bi" data-gb="review">${mbIc('review')}What to review</button></div>
      </div></div>`);
    // bring where you are into view
    const at = S.querySelector('.mb-nd.can') || S.querySelector('.mb-me'); if (at && at.scrollIntoView && J.map.pos !== null) try { at.scrollIntoView({block: 'center', behavior: 'smooth'}); } catch (e) {}
  }
  function teamStrip(){
    return `<div class="mb-team">${team().map((m, k) => { const s = mbStats(m); return `<div class="mb-tm${alive(m) ? '' : ' out'}">${mbThumb(m, 52)}<div><b>${esc(mbName(m))}</b> <small>Lv ${m.lv}</small>${mbTypeChips(m)}${gbBar(m.hp, s.max, m.hp > s.max * .3 ? '#3fae5c' : '#e5383b')}<small>${Math.max(0, m.hp)} / ${s.max} HP${k === 0 ? ' · leads' : ''}</small></div></div>`; }).join('')}</div>`;
  }
  // the world map: every unlocked region can be visited again; the one you're in picks up where you left off
  function worldScreen(msg){
    B = null; frame(`<svg class="rc-scene mb-arena mb-banner" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="1440" height="420" fill="#5fb3e6"/>${Array.from({length: 30}, (_, k) => `<path d="M${(k * 173) % 1440} ${40 + (k * 61) % 360} q12 -7 24 0 t24 0" stroke="#fff" stroke-width="3" fill="none" opacity=".4"/>`).join('')}
      <g transform="translate(720 210)"><rect x="-190" y="-34" width="380" height="68" rx="34" fill="rgba(20,16,30,.55)"/><text y="12" text-anchor="middle" class="mb-rt">The world</text></g></svg>`);
    const open = J.open || 0;
    pan(`<div class="mb-card mb-maphead"><div><h2>World map</h2><p>${J.badges.length} of ${MB_REG.length} badges</p></div><div class="mb-purse"><b>${J.coins}</b><small>coins</small></div></div>
      ${msg ? `<div class="mb-note">${msg}</div>` : ''}
      <div class="mb-card mb-wcard">${mbWorldSvg(J.tut ? -1 : open, J.badges, J.tut ? -1 : J.reg)}</div>
      ${!J.tut && (J.map.pos !== null || J.map.won) ? `<div class="mb-btns"><button class="mb-go1" data-gb="map">Back to ${esc(reg().n)}</button></div>` : ''}
      <div class="mb-btns mb-redo"><button class="mb-quiet" data-gb="restart">Start over</button></div>`);
  }
  // starting over wipes the journey, so it asks first
  function restartAsk(){
    const n = J.mons.length;
    pan(`<div class="mb-card mb-ask"><h2>Start over?</h2><p>This deletes your whole journey: ${n} monster${n === 1 ? '' : 's'}, ${J.badges.length} badge${J.badges.length === 1 ? '' : 's'}, your bag and ${J.coins} coins. You'll meet Warden Hazel again and pick a new first monster. This can't be undone.</p>
      <div class="mb-btns"><button class="mb-quiet" data-gb="world">Keep my journey</button><button class="mb-go1" data-gb="restartyes">Yes, start over</button></div></div>`);
  }
  function restart(){
    const all = store.get(KEY, {}) || {}; all[ONE] = null; store.set(KEY, all);
    J = null; B = null; starter();
  }
  function enterRegion(i){
    if (J.tut || i > (J.open || 0) || !MB_REG[i]) return;
    // the region you're already on: pick up the trail where you left it, a deep trail included
    if (i === J.reg && !J.map.won && (J.map.pos !== null || J.map.deep)){ if (!resumeStop()) mapScreen(); return; }
    if (i !== J.reg && travel(i)){ save();
      if (!resumeStop()) mapScreen(`You’re back in <b>${esc(reg().n)}</b>, on the trail right where you left it.`);
      gmEvent(S, {icon: 'flag', kicker: `Level ${reg().lv[0]}–${reg().lv[1]}`, title: reg().n, tone: 'gold', text: 'Back on your trail.', ms: 1400});
      return; }
    if (!(i === J.reg && !J.map.won)) newMap(i); save(); mapScreen(`You arrive at <b>${esc(reg().n)}</b>. ${esc(reg().flavor)}`);
    gmEvent(S, {icon: 'flag', kicker: `Level ${reg().lv[0]}–${reg().lv[1]}`, title: reg().n, tone: 'gold', text: reg().sky + '.', ms: 1600});
  }
  function go(k){
    const M = J.map; if (!mbMapReach(M).includes(k)) return;
    M.path.push(k); M.pos = k; M.cur = k; delete M.tres; save(); enterStop(k);
  }
  // a stop counts as done only once its outcome is in (M.cur is cleared then), so leaving halfway and coming back reopens it
  function enterStop(k){
    const M = J.map;
    if (k === 'boss'){ battle('boss'); return; }
    const n = M.nodes[k], d = n.d || {};
    if (n.t === 'wild') battle('wild', d.hid && MB_SP[d.hid] ?   /* maps saved while legendaries hid in wild stops */ {sp: d.hid, lv: d.hlv || d.lv, legend: 1} : d); else if (n.t === 'legend') battle('wild', {...d, legend: 1}); else if (n.t === 'trainer' || n.t === 'elite') battle(d.ace ? 'trainer' : n.t === 'elite' ? 'wild' : 'trainer', {...d, elite: n.t === 'elite' ? 1 : 0});
    else if (n.t === 'camp') camp(); else if (n.t === 'shop') shop(); else if (n.t === 'mystery') event(d.ev); else if (n.t === 'treasure') treasure();
  }
  const stopDone = () => { if (J && J.map) delete J.map.cur; };
  const finishStop = msg => { stopDone(); if (J && J.map) delete J.map.tres; save(); mapScreen(msg); };
  // an unfinished stop from last time, if there is one: true if it was reopened
  const resumeStop = () => { const M = J.map, k = M && M.cur; if (!k || (k !== 'boss' && !M.nodes[k]) || M.pos !== k || (k === 'boss' && M.won)){ if (M) delete M.cur; return false; } enterStop(k); return true; };
  // a chest halfway up: coins, and a held item or something for the bag
  function treasure(){
    const M = J.map;
    if (!M.tres){ const coins = 30 + J.reg * 20 + (M.deep || 0) * 15, h = Math.random() < .6 ? pick(heldPool()) : pick(['gold', 'super', 'revive', 'snack']);
      M.tres = {coins, h}; J.coins += coins; J.bag[h] = (J.bag[h] || 0) + 1; save(); }
    const {coins, h} = M.tres; gsPlay('coin');
    frame(eventScene('chest', J.reg, J.map && J.map.variant));
    pan(`<div class="mb-card"><h2>Treasure</h2><p>You dig the chest out and lift the lid.</p><div class="mb-joined">${mbItemIcon(h, false, 56)}<div><b>${coins} coins and a ${MB_ITEMS[h].n}</b><small>${MB_ITEMS[h].tip}.</small></div></div><div class="mb-btns"><button class="mb-go1" data-gb="evdone">Back to the trail</button></div></div>`);
  }

  /* ---- team and collection ---- */
  // a stat on the Team screen, green if its nature raises it and red if it lowers it
  const stl = (m, k, t) => { const n = MB_NAT[m.nat]; return n && n[0] !== n[1] && (n[0] === k || n[1] === k) ? `<span class="mb-nat${n[0] === k ? 'up' : 'dn'}">${t}</span>` : t; };
  const natTr = m => { const tr = MB_TRAITS[MB_SP[m.sp].trait];
    return `${MB_NAT[m.nat] ? `<small class="mb-natl"><b>${mbNatName(m.nat)}</b> nature: ${mbNatLine(m.nat)}</small>` : ''}${tr ? `<small class="mb-trl"><b>${tr.n}:</b> ${tr.tip}.</small>` : ''}`; };
  function teamScreen(sel){
    const others = J.mons.filter(m => !J.team.includes(m.id)), camp = !!R.atCamp;
    const card = m => { const s = mbStats(m), sp = MB_SP[m.sp], mv = kit(m); return `<div class="mb-mcard${sel === m.id ? ' sel' : ''}">${mbThumb(m, 70)}<div><b>${esc(mbName(m))}</b> ${mbTypeChips(m)}<small>Level ${m.lv} · ${m.xp} / ${mbXpNeed(m.lv)} XP${mbNextEvo(m) != null ? ` · evolves at level ${mbNextEvo(m)}` : ''}</small>${gbBar(m.hp, s.max, m.hp > s.max * .3 ? '#3fae5c' : '#e5383b')}<small>${Math.max(0, m.hp)} / ${stl(m, 'max', s.max + ' HP')} · ${stl(m, 'atk', 'attack ' + Math.round(s.atk))} · ${stl(m, 'def', 'defense ' + Math.round(s.def))} · ${stl(m, 'spd', 'speed ' + Math.round(s.spd))}</small>${natTr(m)}<small class="mb-mvl">${mv.map(x => `<span style="--tc:${MB_TC[x.type]}">${esc(x.name)}${x.sig ? ' ★' : ''}</span>`).join(' · ')}</small>${m.held && MB_ITEMS[m.held] ? `<small class="mb-held">${mbItemIcon(m.held, false, 18)} Holding ${MB_ITEMS[m.held].n}${m.held === 'badge' && m.badgeF ? ` (${MB_FMTN[m.badgeF]})` : ''}</small>` : ''}</div></div>`; };
    pan(`<div class="mb-card"><h2>${camp ? 'Team and Den' : 'Your team'}</h2><p>${camp ? 'Three travel with you and the first one leads. Swap them with the Den here.' : `Three travel with you and the first one leads.${others.length ? ' The rest wait in your Den, and you can swap them at a camp.' : ''}`}</p>
      <div class="mb-list">${team().map((m, k) => `<div class="mb-row">${card(m)}<div class="mb-rb">${k ? `<button class="mb-b sm" data-gb="lead${m.id}">Make lead</button>` : '<span class="mb-lead">Leads</span>'}<button class="mb-b sm" data-gb="moves${m.id}">Moves</button><button class="mb-b sm" data-gb="hold${m.id}">Item</button>${camp && J.team.length > 1 ? `<button class="mb-b sm" data-gb="bench${m.id}">To the Den</button>` : ''}</div></div>`).join('')}</div>
      ${others.length ? `<h3>Den (${others.length})</h3><div class="mb-list">${others.map(m => `<div class="mb-row">${card(m)}<div class="mb-rb"><button class="mb-b sm" data-gb="moves${m.id}">Moves</button><button class="mb-b sm" data-gb="hold${m.id}">Item</button>${camp ? `<button class="mb-b sm" data-gb="join${m.id}"${J.team.length >= 3 ? ' disabled title="Your team is full: send one to the Den first"' : ''}>Join the team</button>` : ''}</div></div>`).join('')}</div>` : ''}
      <div class="mb-btns"><button class="mb-go1" data-gb="${camp ? 'campback' : 'map'}">${camp ? 'Back to the fire' : 'Back to the map'}</button></div></div>`);
  }
  function dexScreen(){
    const all = [...MB_SPS, ...MB_LEG], got = all.filter(sp => J.caught[sp]).length, seen = all.filter(sp => J.seen[sp]).length, d = J.dexr || 0;
    const cell = sp => J.caught[sp] ? `<span class="mb-logm${MB_LEG.includes(sp) ? ' leg' : ''}" title="${MB_SP[sp].n[0]}">${mbThumb({sp, evo: 0}, 44)}<small>${MB_SP[sp].n[0]}</small></span>`
      : J.seen[sp] ? `<span class="mb-logm sil" title="${MB_SP[sp].n[0]}">${mbThumb({sp, evo: 0}, 44)}<small>${MB_SP[sp].n[0]}</small></span>`
      : '<span class="mb-logm unk"><svg viewBox="0 0 40 40" width="44" height="44"><circle cx="20" cy="20" r="16" fill="#d7d2c6"/><text x="20" y="27" text-anchor="middle" font-size="20" fill="#8a8478">?</text></svg><small>???</small></span>';
    pan(`<div class="mb-card"><h2>Dex</h2><p class="mb-logn"><b>${got}</b> caught · ${seen} seen · ${all.length} in all</p>
      <div class="mb-dexr">${DEX_R.map(([c, it, co], k) => `<span class="mb-dexm${k < d ? ' got' : k === d ? ' next' : ''}"><b>${k < d ? '✓ ' : ''}${c}</b><small>${dexRw(it, co)}</small></span>`).join('')}</div>
      <div class="mb-log">${all.map(cell).join('')}</div>
      <div class="mb-btns"><button class="mb-go1" data-gb="map">Back to the map</button></div></div>`);
  }
  // a monster's moves: it fights with up to 5, picked from every move it has learned so far
  const mvCard = (x, on, act) => `<button class="mb-mv k-${x.k}${x.sig ? ' sig' : ''}${on ? ' on' : ''}" data-gb="${act}" style="--tc:${MB_TC[x.type]}"><b>${esc(x.name)}${x.sig ? ' ★' : ''}</b><span class="mb-fmt">${MB_KINDN[x.k]} · ${x.el ? esc(x.ask) : MB_FMTN[x.fmt]}</span><small>${x.pw ? `Power ${x.pw}${x.fx.hits ? ` × ${x.fx.hits}` : ''} · ` : ''}${esc(x.tip)}</small></button>`;
  function movesScreen(id){
    const m = monById(id); if (!m) return; const known = mbKnown(m), more = mbCanKnow(m).filter(n => !known.includes(n)), soon = mbLearnset(m.sp).filter(([l]) => l > m.lv).slice(0, 2);
    pan(`<div class="mb-card"><h2>${esc(mbName(m))}’s moves</h2><p>It fights with up to ${MB_SLOTS} moves. Tap one to take it out, or tap a move it has learned to put it back in.</p>
      <h3>In battle (${known.length} of ${MB_SLOTS})</h3><div class="mb-moves">${known.map(n => mvCard(mbMove(n), 1, `mt${m.id}|${n}`)).join('')}</div>
      ${more.length ? `<h3>Also learned</h3><div class="mb-moves">${more.map(n => mvCard(mbMove(n), 0, `mt${m.id}|${n}`)).join('')}</div>` : ''}
      ${soon.length ? `<p class="mb-soon">Next: ${soon.map(([l, n]) => `<b>${esc(n)}</b> at level ${l}`).join(', ')}.</p>` : ''}
      <div class="mb-btns"><button class="mb-go1" data-gb="team">Back to the team</button></div></div>`);
  }
  // a monster's held item: one at a time, given and taken back on the trail; the old one goes back in the bag
  const tipOf = k => MB_ITEMS[k].tip.replace(/^(Held|On a question): /, '');
  function heldScreen(id, msg){
    const m = monById(id); if (!m) return; const have = MB_HELD.filter(k => J.bag[k]), h = m.held && MB_ITEMS[m.held];
    pan(`<div class="mb-card"><h2>${esc(mbName(m))}’s held item</h2>${msg ? `<p class="mb-out">${msg}</p>` : ''}
      <p>${h ? `It holds a <b>${h.n}</b>${m.held === 'badge' && m.badgeF ? ` for ${MB_FMTN[m.badgeF]} questions` : ''}: ${tipOf(m.held)}.` : 'It isn’t holding anything.'} A monster holds one item at a time; give it a new one and the old one goes back in your bag.</p>
      ${have.length ? `<div class="mb-shop">${have.map(k => `<div class="mb-item">${mbItemIcon(k)}<div><b>${MB_ITEMS[k].n} ×${J.bag[k]}</b><small>${tipOf(k)}</small></div><button class="mb-b sm" data-gb="give${k}:${m.id}">Give</button></div>`).join('')}</div>` : '<p>You have no held items in your bag. Shops from Coral Beach on sell a few, and each region boss gives you one.</p>'}
      <div class="mb-btns">${h ? `<button class="mb-b" data-gb="take${m.id}">Take it back</button>` : ''}<button class="mb-go1" data-gb="team">Back to the team</button></div></div>`);
  }
  // the Specialist badge works for one way of asking, picked when it's given
  function badgeScreen(id){
    const m = monById(id); if (!m) return;
    pan(`<div class="mb-card"><h2>Specialist badge for ${esc(mbName(m))}</h2><p>Pick the way of asking it specializes in. Its moves hit 20% harder whenever the question is asked that way.</p>
      <div class="mb-next">${Object.entries(MB_FMTN).map(([f, n]) => `<button class="mb-go" data-gb="bdg${f}:${m.id}" style="--nc:#7b52c4"><span><b>${n}</b></span></button>`).join('')}</div>
      <div class="mb-btns"><button class="mb-b" data-gb="hold${m.id}">Back</button></div></div>`);
  }
  function giveHeld(k, id, f){
    const m = monById(id); if (!m || !J.bag[k] || MB_ITEMS[k].kind !== 'held') return;
    const old = m.held; if (old) J.bag[old] = (J.bag[old] || 0) + 1;
    J.bag[k]--; if (!J.bag[k]) delete J.bag[k]; m.held = k; if (f) m.badgeF = f; else delete m.badgeF; save(); gsPlay('ok');
    heldScreen(id, `${esc(mbName(m))} now holds the <b>${MB_ITEMS[k].n}</b>.${old ? ` The ${MB_ITEMS[old].n} went back in your bag.` : ''}`);
  }
  // a Move scroll teaches a move from its own list before it reaches that level
  const scrollMoves = m => { const t = m.taught || [], seen = new Set(mbCanKnow(m)), out = []; mbLearnset(m.sp).forEach(([l, n]) => { if (l > m.lv && !t.includes(n) && !seen.has(n)){ seen.add(n); out.push([l, n]); } }); return out; };
  function scrollScreen(id){
    const m = monById(id); if (!m) return; const list = scrollMoves(m);
    pan(`<div class="mb-card"><h2>Move scroll: teach ${esc(mbName(m))}</h2><p>Pick a move from its list to learn now, before its level.${mbKnown(m).length >= MB_SLOTS ? ` It already fights with ${MB_SLOTS} moves, so the new one goes to its learned moves; swap it in from Moves.` : ''}</p>
      <div class="mb-moves">${list.map(([l, n]) => mvCard(mbMove(n), 0, `sl${m.id}|${n}`).replace('</small></button>', ` · learns it at level ${l}</small></button>`)).join('')}</div>
      <div class="mb-btns"><button class="mb-b" data-gb="bag">Cancel</button></div></div>`);
  }
  // a Mood herb: pick any nature from the table
  function herbScreen(id){
    const m = monById(id); if (!m) return; const st = Object.keys(MB_NATN);
    const cell = k => `<button class="mb-natc${m.nat === k ? ' on' : ''}" data-gb="nt${k}:${m.id}"${m.nat === k ? ' disabled' : ''}><b>${mbNatName(k)}</b><small>${mbNatLine(k)}</small></button>`;
    pan(`<div class="mb-card"><h2>Mood herb: ${esc(mbName(m))}</h2><p>It’s ${mbNatName(m.nat || 'balanced')} now (${mbNatLine(m.nat || 'balanced')}). Pick its new nature: the row is the stat that goes up, the column the stat that goes down.</p>
      <div class="mb-natg"><span></span>${st.map(k => `<span class="mb-nath">${MB_NATN[k]} ↓</span>`).join('')}${st.map(u => `<span class="mb-nath">${MB_NATN[u]} ↑</span>${st.map(d => cell(MB_NATS.find(k => MB_NAT[k][0] === u && MB_NAT[k][1] === d))).join('')}`).join('')}</div>
      <div class="mb-btns"><button class="mb-b" data-gb="bag">Cancel</button></div></div>`);
  }
  // a monster that already knows 5 moves levelled up and wants to learn another
  function learnScreen(msg){
    const q = J.learnQ[0], m = monById(q.id); if (!m){ J.learnQ.shift(); mapScreen(msg); return; }
    frame(mapBanner()); const nw = mbMove(q.mv);
    pan(`${msg ? `<div class="mb-note">${msg}</div>` : ''}<div class="mb-card"><div class="mb-learn">${mbThumb(m, 70)}<div><h2>${esc(mbName(m))} wants to learn ${esc(q.mv)}</h2><p>It already knows ${MB_SLOTS} moves. Pick one to forget, or don’t learn it (you can still teach it later from Team).</p></div></div>
      <div class="mb-moves">${mvCard(nw, 1, 'none')}</div><h3>Forget one</h3><div class="mb-moves">${mbKnown(m).map((n, k) => mvCard(mbMove(n), 0, `lf${k}`)).join('')}</div>
      <div class="mb-btns"><button class="mb-b" data-gb="lskip">Don’t learn it</button></div></div>`);
  }
  function bagScreen(msg){
    const ks = Object.keys(MB_ITEMS).filter(k => J.bag[k]), I = MB_ITEMS;
    const how = k => ['potion', 'super', 'revive', 'snack', 'scroll', 'herb'].includes(k) ? `<button class="mb-b sm" data-gb="use${k}">Use</button>` : `<small class="mb-inb">${I[k].kind === 'held' ? 'Give it on Team' : I[k].kind === 'q' ? 'On a question' : 'In battle'}</small>`;
    pan(`${msg ? `<div class="mb-note">${msg}</div>` : ''}<div class="mb-card"><h2>Bag</h2>${ks.length ? `<div class="mb-shop">${ks.map(k => `<div class="mb-item">${mbItemIcon(k)}<div><b>${I[k].n} ×${J.bag[k]}</b><small>${I[k].tip}</small></div>${how(k)}</div>`).join('')}</div>` : '<p>Your bag is empty. Shops sell potions, revives and orbs.</p>'}
      <div class="mb-btns"><button class="mb-go1" data-gb="map">Back to the map</button></div></div>`);
  }
  // choose who gets a potion (on the map or in battle)
  // what a Cure-all tonic clears
  const BAD = ['burn', 'curse', 'sleep', 'skip', 'trap', 'slow', 'blind', 'soak', 'defDown', 'gaze', 'dread', 'grumble', 'stare', 'noGuard'];
  const sick = m => !!(B && B.st[m.id] && (BAD.some(k => B.st[m.id][k] > 0) || (B.st[m.id].smolder || []).length));
  function useOn(k, then){
    const train = MB_ITEMS[k].kind === 'train';
    const can = (train ? J.mons : team()).filter(m => k === 'revive' ? !alive(m) : k === 'tonic' ? alive(m) && sick(m) : k === 'snack' || k === 'herb' ? true : k === 'scroll' ? scrollMoves(m).length : alive(m) && m.hp < mbStats(m).max);
    if (!can.length){ gmEvent(S, {icon: 'flag', title: {revive: 'No one needs reviving', tonic: 'No one needs curing', scroll: 'No one has a move to learn early'}[k] || 'Everyone’s at full health', tone: 'info', ms: 1100}); return false; }
    pan(`<div class="mb-card"><h2>${MB_ITEMS[k].n}: who gets it?</h2><div class="mb-list">${can.map(m => `<button class="mb-pickm" data-gb="on${k}:${m.id}">${mbThumb(m, 56)}<span><b>${esc(mbName(m))}</b><small>${train ? `Level ${m.lv} · ${m.xp} / ${mbXpNeed(m.lv)} XP` : `${Math.max(0, m.hp)} / ${mbStats(m).max} HP`}</small></span></button>`).join('')}</div><div class="mb-btns"><button class="mb-b" data-gb="${then}">Cancel</button></div></div>`);
    return true;
  }
  function applyItem(k, id){
    const m = monById(id); if (!m || !J.bag[k]) return ''; const max = mbStats(m).max; J.bag[k]--; if (!J.bag[k]) delete J.bag[k];
    if (k === 'potion'){ const h = Math.min(max - m.hp, Math.round(max * .4)); m.hp += h; return `${mbName(m)} healed ${h}.`; }
    if (k === 'super'){ const h = max - m.hp; m.hp = max; return `${mbName(m)} healed ${h}.`; }
    if (k === 'revive'){ m.hp = Math.round(max / 2); return `${mbName(m)} is back on its feet!`; }
    if (k === 'tonic'){ const s = stOf(m); BAD.forEach(x => s[x] = 0); s.smolder = []; s.trapD = 0; s.coil = 0; s.skipWhy = ''; return `${mbName(m)} drinks a Cure-all tonic and shakes off everything on it.`; }
    if (k === 'snack'){ const msgs = grantXp(m, 150); return `${esc(mbName(m))} eats a Brain snack: +${m.held === 'glasses' ? 188 : 150} XP.${msgs.length ? ' ' + msgs.join(' ') : ''}`; }
    return '';
  }

  /* ---- camp, shop, events ---- */
  // how much the camp fire heals: fully in the first two regions, less from then on, and less again on deep trails
  const campHeal = () => Math.max(.4, [1, 1, .8, .7, .6, .5][J.reg] - (J.map.deep || 0) * .1);
  // healing items cost more as the journey goes on
  const priceOf = k => ['potion', 'super', 'revive', 'tonic'].includes(k) ? Math.round(MB_ITEMS[k].price * (1 + .2 * J.reg) / 5) * 5 : MB_ITEMS[k].price;
  function camp(){
    R.atCamp = true; frame(campScene());
    pan(`<div class="mb-card"><h2>Camp</h2><p>A quiet spot by a fire. You have time for one thing.</p>
      <div class="mb-next"><button class="mb-go" data-gb="rest" style="--nc:#d07a12"><span><b>Rest by the fire</b><small>${campHeal() >= 1 ? 'Everyone heals fully, knocked-out monsters too.' : `Everyone gets back ${Math.round(campHeal() * 100)}% of their health, knocked-out monsters too.`}</small></span></button>
      <button class="mb-go" data-gb="train" style="--nc:#2f86e0"><span><b>Study session</b><small>Answer 3 questions (in different ways) to train one monster: 25 XP each right answer.</small></span></button></div>
      ${teamStrip()}<div class="mb-btns"><button class="mb-b mb-bi" data-gb="den">${mbIc('team')}Team and Den (${J.mons.length})</button></div></div>`);
  }
  function train(id){
    const m = monById(id); let n = 0, right = 0; const fm = ['tf', 'match', 'pick'];
    const one = () => {
      if (n >= 3){ const msgs = grantXp(m, right * 25); finishStop(`<b>${esc(mbName(m))}</b> trained: ${right} of 3 right, +${right * 25} XP.${msgs.length ? ' ' + msgs.join(' ') : ''}`); return; }
      const it = gfMake(fm[n]); n++;
      pan(`<div class="mb-card"><h2>Study session with ${esc(mbName(m))}</h2><p>Question ${n} of 3</p><div id="mbQ"></div><div id="mbQf" class="mb-fb"></div></div>`);
      gfShow(S.querySelector('#mbQ'), it, res => { if (res.ok) right++; S.querySelector('#mbQf').innerHTML = res.fb + `<div class="mb-btns"><button class="mb-go1" data-gb="tnext">${n < 3 ? 'Next question' : 'Finish training'}</button></div>`; R.tnext = one; });
    };
    one();
  }
  // a random held item from those sold so far (or from Coral Beach's, early on)
  const heldPool = () => MB_HELD.filter(k => MB_ITEMS[k].reg <= Math.max(1, tier()));
  const shuffle = a => a.map(x => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
  function shop(){
    frame(shopScene());
    const stock = Object.keys(MB_ITEMS).filter(k => MB_ITEMS[k].kind !== 'held' && MB_ITEMS[k].reg <= tier());
    const held = J.reg >= 1 ? shuffle(heldPool()).slice(0, Math.random() < .5 ? 2 : 3) : [];
    R.shopStock = stock.concat(held);
    // each item is a card on the shelf: tap it to buy, its price on a tag underneath
    const ware = (k, rare) => { const it = MB_ITEMS[k], price = priceOf(k), have = J.bag[k] || 0, poor = J.coins < price;
      return `<button class="mb-ware${rare ? ' rare' : ''}${poor ? ' poor' : ''}" data-gb="buy${k}"${poor ? ' disabled' : ''} title="${esc(it.tip)}" aria-label="Buy ${esc(it.n)} for ${price} coins">
        ${have ? `<span class="mb-wh">×${have}</span>` : ''}${rare ? '<span class="mb-wr">Rare</span>' : ''}
        <span class="mb-wi">${mbItemIcon(k, false, 46)}</span><b>${esc(it.n)}</b><small>${esc(it.tip)}</small>
        <span class="mb-tag"><i></i>${price}</span></button>`; };
    const draw = msg => pan(`<div class="mb-card mb-store"><div class="mb-awn"></div><div class="mb-maphead"><div><h2>Shop</h2><p class="mb-shopmsg">${msg || 'Prices are fair. Mostly.'}</p></div><div class="mb-purse"><b>${J.coins}</b><small>coins</small></div></div>
      <h3 class="mb-shoph">Supplies</h3><div class="mb-shelf">${stock.map(k => ware(k)).join('')}</div>
      ${held.length ? `<h3 class="mb-shoph">Held items this visit</h3><div class="mb-shelf">${held.map(k => ware(k, 1)).join('')}</div>` : ''}
      <div class="mb-btns"><button class="mb-go1" data-gb="leaveshop">Leave the shop</button></div></div>`);
    R.shopDraw = draw; draw();
  }
  const EVENTS = {
    egg: {t: 'A mystery egg', d: 'An egg sits in the grass, wobbling. Build the right answer to keep it warm and it might hatch.', fmt: 'build'},
    cave: {t: 'A dark cave', d: 'Three paths lead in, and one is a trap. Spot the wrong statement to find the safe way through. There might be treasure.', fmt: 'spot'},
    sage: {t: 'A wandering sage', d: '“Answer me three true-or-false questions, traveller, and your team will learn from it.”', fmt: 'tf'},
    berries: {t: 'A berry bush', d: 'Ripe berries, free for the taking. Your team eats well.'},
    satchel: {t: 'A lost satchel', d: 'A satchel lies by the trail, buckled shut with a puzzle lock. Match the pairs to open it.', fmt: 'match'},
  };
  function event(ev){
    const k = EVENTS[ev] ? ev : pick(Object.keys(EVENTS)), e = EVENTS[k]; frame(eventScene(k, J.reg, J.map && J.map.variant));
    if (k === 'berries'){ if (!J.map.tres){ team().forEach(m => { if (alive(m)) m.hp = Math.min(mbStats(m).max, m.hp + Math.round(mbStats(m).max * .3)); }); J.map.tres = {berries: 1}; save(); }
      pan(`<div class="mb-card"><h2>${e.t}</h2><p>${e.d} Everyone on your team heals 30%.</p>${teamStrip()}<div class="mb-btns"><button class="mb-go1" data-gb="evdone">Back to the trail</button></div></div>`); return; }
    let n = 0, right = 0; const rounds = k === 'sage' ? 3 : 1;
    const one = () => {
      const it = gfMake(e.fmt); n++;
      pan(`<div class="mb-card"><h2>${e.t}</h2><p>${e.d}${rounds > 1 ? ` (${n} of ${rounds})` : ''}</p><div id="mbQ"></div><div id="mbQf" class="mb-fb"></div></div>`);
      gfShow(S.querySelector('#mbQ'), it, res => {
        if (res.ok) right++;
        if (n < rounds){ S.querySelector('#mbQf').innerHTML = res.fb + '<div class="mb-btns"><button class="mb-go1" data-gb="tnext">Next</button></div>'; R.tnext = one; return; }
        let out = '';
        if (k === 'egg'){ if (res.ok){ const sp = pick(MB_SPS), m = mkMon(sp, reg().lv[0] + lvAdd(), true); addMon(m); out = `The egg cracks open: it’s a <b>${MB_SP[sp].n[0]}</b>! It joins ${J.team.includes(m.id) ? 'your team' : 'your Den'}.${(R.dexNew || []).length ? ' ' + R.dexNew.splice(0).join(' ') : ''}`; gsPlay('win'); }
          else out = 'The egg rolls away into the bushes. Maybe next time.'; }
        if (k === 'cave'){ if (res.ok){ const h = pick(heldPool()); J.coins += 40; J.bag[h] = (J.bag[h] || 0) + 1; out = `You found the safe path, and a chest: <b>40 coins and a ${MB_ITEMS[h].n}</b>. Give it to a monster on the Team screen.`; gsPlay('coin'); }
          else { team().forEach(m => { if (alive(m)) m.hp = Math.max(1, m.hp - Math.round(mbStats(m).max * .15)); }); out = 'Rocks fall on the wrong path! Your team loses 15% health.'; } }
        if (k === 'satchel'){ if (res.ok){ const g = J.reg >= 1 && Math.random() < .5 ? 'scroll' : 'snack'; J.bag[g] = (J.bag[g] || 0) + 1; out = `The buckles click open. Inside: a <b>${MB_ITEMS[g].n}</b>. ${MB_ITEMS[g].tip}.`; gsPlay('coin'); }
          else out = 'The lock stays shut. You leave the satchel for its owner.'; }
        if (k === 'sage'){ const msgs = []; team().forEach(m => msgs.push(...grantXp(m, right * 12))); out = `${right} of 3 right: your team gains <b>${right * 12} XP</b> each.${msgs.length ? ' ' + msgs.join(' ') : ''}`; }
        stopDone(); save(); S.querySelector('#mbQf').innerHTML = res.fb + `<p class="mb-out">${out}</p><div class="mb-btns"><button class="mb-go1" data-gb="evdone">Back to the trail</button></div>`;
      });
    };
    one();
  }

  /* ---- levels and evolution ---- */
  function grantXp(m, n){
    const msgs = []; if (!n) return msgs; if (m.held === 'glasses') n = Math.round(n * 1.25); m.xp += n;
    while (m.lv < MB_MAXLV && m.xp >= mbXpNeed(m.lv)){ m.xp -= mbXpNeed(m.lv); const before = mbStats(m).max; m.lv++; m.hp = Math.min(mbStats(m).max, m.hp + (mbStats(m).max - before) + 4);
      msgs.push(`<b>${esc(mbName(m))}</b> reached level ${m.lv}!`);
      const known = mbKnown(m);
      mbNewAt(m.sp, m.lv).filter(n => !known.includes(n) && !(m.taught || []).includes(n)).forEach(n => { if (known.length < MB_SLOTS){ known.push(n); msgs.push(`<b>${esc(mbName(m))}</b> learned <b class="mb-newmv">${esc(n)}</b>!`); }
        else { (J.learnQ = J.learnQ || []).push({id: m.id, mv: n}); msgs.push(`<b>${esc(mbName(m))}</b> wants to learn <b class="mb-newmv">${esc(n)}</b>.`); } });
      const to = mbStageAt(m.sp, m.lv);
      if (to > (m.evo || 0)){ const was = mbName(m), from = m.evo || 0; m.evo = to; m.hp = Math.min(mbStats(m).max, m.hp + 18); msgs.push(`<b class="mb-evo">${esc(was)} evolved into ${esc(mbName(m))}!</b>`); (R.evos = R.evos || []).push([m.id, from, was]); } }
    if (m.lv >= MB_MAXLV) m.xp = 0;
    return msgs;
  }

  /* =========================== battles =========================== */
  // d: the stop on the map (its monster and level, how many a trainer has, an alpha or an ace, a legendary)
  function battle(kind, d){
    d = d || {}; const rg = reg(), L = rg.lv, ad = lvAdd(), leg = d.legend ? d.sp : null;
    let foes, op = null, acc;
    if (kind === 'wild' && leg){ foes = [mkMon(leg, (d.lv || L[1] + 2) + ad)]; acc = Math.min(.92, .66 + J.reg * .05); }
    else if (kind === 'wild'){ const sp = d.sp || pick(rg.wild); foes = [mkMon(sp, (d.lv || (Math.random() < .7 ? L[0] : L[1])) + ad)]; acc = Math.min(.9, .52 + J.reg * .06 + (d.alpha ? .08 : 0));
      if (d.alpha){ foes[0].alpha = 1; foes[0].mv = mbDefaultMoves(sp, foes[0].lv); } }
    else if (kind === 'trainer'){ const b = gmBots(1)[0]; op = d.ace ? {...b, name: `Ace ${b.name}`} : b;
      const n = d.size || (J.reg === 0 ? (Math.random() < .4 ? 2 : 1) : Math.min(3, 1 + J.reg));
      const lv = d.lv || rnd(L[0], L[1]);
      foes = Array.from({length: Math.max(1, Math.min(3, n))}, (_, k) => mkMon(pick(Math.random() < .6 ? rg.wild : MB_SPS), Math.max(2, lv - (k < n - 1 ? rnd(0, 1) : 0)) + ad));
      acc = Math.min(.92, op.acc + (d.ace ? .06 : 0)); }
    else { op = {name: rg.boss.n, boss: true}; foes = rg.boss.team.map(([sp, lv]) => mkMon(sp, lv + ad)); if (rg.boss.mini) foes.forEach(f => f.alpha = 1); acc = rg.boss.acc; }
    foes.forEach(f => J.seen[f.sp] = 1);
    const lead = team().findIndex(alive);
    B = {kind, op, acc, foes, fi: 0, mi: lead < 0 ? 0 : lead, st: {}, focus: [0, 0], fought: new Set(), turn: 0, busy: false, lines: [], streak: 0, fstreak: 0,
      side: [{mist: 0, spikes: 0}, {mist: 0, spikes: 0}], wx: null, last: [null, null], free: 0, windN: 0, held: null,
      // answers this battle (yours, then theirs): the newer mind moves read them
      askN: 0, rightN: 0, missN: 0, missQ: [], lastOk: null, faskN: 0, frightN: 0, fmissN: 0, flastOk: null, fcast: null,
      // items: Calm tea answers left, Puzzle dust on them, a Review card waiting, the Mistake journal's count, a Narrowing glass's cut, the Soft scarf used
      tea: 0, dust: 0, review: 0, jn: 0, jnNow: 0, glassCut: 0, scarfUsed: 0,
      // the roster's signature moves: who was hit this turn, a monster's first turn out, a legend's second wind
      legend: !!leg, elite: !!(d.elite || d.alpha || d.ace), hitT: [-1, -1], freshNow: 0, rise: {}, tut: !!d.tut};
    if (B.tut) B.acc = .3;
    B.fought.add(team()[B.mi].id);
    if (hold(team()[B.mi], 'lens')) B.focus[0] = 1;
    frame(arena(), op && !op.boss ? gmVs(op) : '');
    if (op && !op.boss) gmVsSet(1, `<b>${foes.length}</b> monster${foes.length > 1 ? 's' : ''}`);
    drawBoxes(); sendOut(1, true); sendOut(0, true);
    const intro = B.tut ? `A wild <b>${esc(mbName(foes[0]))}</b> pops out of the garden!` : kind === 'wild' ? `${B.legend ? `The legendary <b>${esc(mbName(foes[0]))}</b> rises to meet you!` : d.alpha ? `A huge <b>${esc(mbName(foes[0]))}</b> blocks the trail!` : `A wild <b>${esc(mbName(foes[0]))}</b> appears!`}`
      : kind === 'boss' ? (rg.boss.mini ? `<b>${esc(rg.boss.n)}</b> rules the deep trail, and it won’t let you pass!` : `<b>${esc(rg.boss.n)}</b>, ${esc(rg.boss.t.toLowerCase())}, wants to battle! They have ${foes.length} monsters.`)
      : `<b>${esc(op.name)}</b> challenges you with ${foes.length} monster${foes.length > 1 ? 's' : ''}!`;
    if (leg) gmEvent(S, {icon: 'burst', kicker: 'Legendary', title: mbName(foes[0]), tone: 'gold', text: MB_SP[leg].about, ms: 2000});
    if (kind === 'boss') gmEvent(S, {icon: 'burst', kicker: rg.boss.mini ? 'Deep trail' : 'Region boss', title: rg.boss.n, tone: 'gold', text: rg.boss.mini ? `Level ${foes[0].lv}.` : `${rg.boss.t}. ${foes.length} monsters, and they rarely miss.`, ms: 1800});
    else if (d.alpha || d.ace) gmEvent(S, {icon: 'burst', kicker: d.alpha ? 'Alpha' : 'Ace trainer', title: d.alpha ? mbName(foes[0]) : op.name, tone: 'gold', text: d.alpha ? `Level ${foes[0].lv}.` : `${foes.length} monsters, level ${foes[0].lv}.`, ms: 1500});
    B.lines = [intro]; menu(); battleIntro(kind === 'wild' && !leg && !d.alpha ? 'rustle' : 'sweep');
  }
  const fo = () => B.foes[B.fi], me = () => team()[B.mi];
  // held items: only your monsters hold them
  const hold = (m, k) => !!(m && m.held === k && J.mons.includes(m));
  const streakCap = () => hold(me(), 'band') ? 7 : 5;
  const trait = (m, k) => !!(m && MB_SP[m.sp].trait === k && J.mons.includes(m));
  const fastS = fmt => GF_FAST[fmt] + (hold(me(), 'cap') ? 5 : 0) + (trait(me(), 'cool') ? 3 : 0);
  // what a monster has on it in battle. Counted in turns unless noted; most are cleared when it switches out
  const stOf = m => B.st[m.id] || (B.st[m.id] = {burn: 0, curse: 0, guard: 0, atkUp: 0, soak: 0, slow: 0, skip: 0, skipWhy: '', sleep: 0, tail: 0, trap: 0, trapD: 0, coil: 0,
    defUp: 0, defDown: 0, noGuard: 0, sfield: 0, farmor: 0, first: 0, gaze: 0, blind: 0, root: 0, smolder: [], seed: 0, bank: null, arc: 0, cling: 0, forecast: 0, spring: 0, dread: 0, grumble: 0, stare: 0, limber: 0, cry: 0,
    dig: 0, fly: 0, fort: 0, wire: 0, nut: 0, shell: 0, screech: 0, sear: 0, fresh: 0, staticM: 0});
  const LEAVE = ['guard', 'atkUp', 'soak', 'tail', 'trap', 'trapD', 'coil', 'defUp', 'defDown', 'noGuard', 'sfield', 'farmor', 'first', 'gaze', 'blind', 'root', 'seed', 'arc', 'cling', 'forecast', 'spring', 'dread', 'grumble', 'stare', 'limber', 'cry', 'dig', 'fly', 'fort', 'wire', 'shell', 'screech', 'staticM'];
  const leaveFx = m => { if (!m || !B.st[m.id]) return; const s = B.st[m.id]; LEAVE.forEach(k => s[k] = 0); s.bank = null; };
  const kit = m => mbKnown(m).map(mbMove).filter(Boolean);
  const canHeal = m => { const s = B && B.st[m.id]; return !(s && s.sear && s.burn); };
  const andList = a => a.length > 1 ? `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}` : a[0] || '';
  // the start of a battle: the grass rustles and a wild monster jumps out, or the screen sweeps open for a trainer, a boss, an alpha or a legendary
  const MB_GRASS = ['#4e9a3a', '#3fa046', '#6f819e', '#6e4234', '#3a2f6a', '#56628a'];
  function battleIntro(how){
    const fx = S.querySelector('#mbFx'), foe = S.querySelector('#mbFoe'); if (!fx || !foe) return;
    if (how === 'rustle'){
      const c = MB_GRASS[B.tut ? 0 : J.reg] || MB_GRASS[0], blade = 'M-16 0 Q-14 -24 -8 -38 Q-5 -18 -2 0 Q2 -30 6 -50 Q8 -24 10 0 Q14 -22 20 -34 Q18 -14 18 0Z';
      const tufts = [[-78, 6, .9], [-40, 10, 1.15], [0, 4, 1.3], [42, 10, 1.1], [80, 6, .9]].map(([dx, dy, k], j) => `<g transform="translate(${1010 + dx} ${262 + dy}) scale(${k})"><path class="mb-tuft" style="animation-delay:${j % 2 ? 60 : 0}ms" d="${blade}" fill="${c}" stroke="#1d2a1a" stroke-width="2.5" stroke-linejoin="round"/></g>`).join('');
      const bits = [-50, -20, 10, 36, 60].map((dx, j) => `<ellipse class="mb-rleaf" style="--dx:${dx}px;--dy:${-60 - j % 3 * 18}px;--r:${j * 70}deg" cx="1010" cy="232" rx="6" ry="3" fill="${c}"/>`).join('');
      fx.insertAdjacentHTML('beforeend', `<g class="mb-rustle">${tufts}${bits}</g>`); foe.classList.add('pop'); gsPlay('whoosh');
    } else { fx.insertAdjacentHTML('beforeend', `<g class="mb-sweep"><rect class="t" x="0" y="0" width="1440" height="211" fill="#141826"/><rect class="b" x="0" y="209" width="1440" height="211" fill="#141826"/></g>`); }
    gmLater(() => { const g = fx.querySelector('.mb-rustle, .mb-sweep'); if (g) g.remove(); foe.classList.remove('pop'); }, 1400);
  }
  function arena(){
    return `<svg class="rc-scene mb-arena" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${B && B.tut ? mbBgTown() : mbBg(J.reg, false, J.map && J.map.variant)}
      ${mbPad(1010, 262, 150, 34, J.reg)}${mbPad(430, 372, 200, 42, J.reg)}
      <g id="mbFxU"></g><g transform="translate(1010 214)"><g id="mbFoe" class="mb-slot"></g></g><g transform="translate(430 300)"><g id="mbMine" class="mb-slot"></g></g>
      <g id="mbWx"></g><g id="mbFx"></g></svg>
      <div class="gb-mb-box them mb-box" id="mbBoxB"></div><div class="gb-mb-box you mb-box" id="mbBoxA"></div>`;
  }
  function sendOut(side, quiet){
    const m = side ? fo() : me(), el = S.querySelector(side ? '#mbFoe' : '#mbMine'); if (!el) return;
    const k = side ? 1 : 1.25; stOf(m).fresh = 1;
    el.innerHTML = `<g class="mb-in${quiet ? ' q' : ''}"><g transform="scale(${side ? k : -k} ${k})">${mbArt(m.sp, m.evo, {d: side ? 0 : -.7})}</g></g>`;
    drawBoxes();
  }
  // a monster comes in on a side with spikes on the ground
  function spikeIn(side){
    const sd = B.side[side], m = side ? fo() : me(), st = stOf(m); let out = '';
    if (sd.spikes){ const d = Math.max(1, Math.round(mbStats(m).max * .1)); m.hp -= d; out += ` The spikes on the ground hurt ${who(side)} (−${d}).`; }
    if (sd.embers && canStatus(side) && !st.burn){ st.burn = 3; out += ` The embers on the ground set ${who(side)} burning.`; }
    if (sd.web && canStatus(side) && !st.trap){ st.trap = 2; st.trapD = .05; out += ` ${Who(side)} walks into the web and is caught.`; }
    return out;
  }
  function drawBoxes(){
    [0, 1].forEach(side => {
      const m = side ? fo() : me(), e = S.querySelector(side ? '#mbBoxB' : '#mbBoxA'); if (!e || !m) return;
      const s = mbStats(m), st = stOf(m), list = side ? B.foes : team(), sm = st.smolder.length;
      const tags = [st.burn ? 'burning' : '', sm ? `smoldering ×${sm}` : '', st.curse ? 'jinxed' : '', st.sleep ? 'asleep' : '', st.skip ? (st.skipWhy === 'frozen' ? 'frozen' : 'stunned') : '', st.trap ? 'trapped' : '',
        st.guard ? `walled${st.guard > 1 ? ' ×' + st.guard : ''}` : '', st.atkUp ? 'heated up' : '', st.defUp ? 'defense up' : '', st.defDown ? 'defense down' : '', st.soak ? 'soaked' : '', st.slow ? 'chilled' : '',
        st.blind ? 'in smoke' : '', st.tail ? 'slipstream' : '', st.first ? 'updraft' : '', st.root ? 'rooted' : '', st.seed ? 'seeded' : '', st.gaze ? 'dreading' : '', st.sfield ? 'static field' : '',
        st.farmor ? 'frost armor' : '', st.noGuard ? 'magnetized' : '', st.bank != null ? `bank ${st.bank}` : '', st.cling ? 'static cling' : '', st.forecast ? 'forecast' : '', st.spring ? 'wellspring' : '', st.dread ? `creeping dread ×${st.dread}` : '', st.grumble ? `attack down ×${st.grumble}` : '', st.stare ? `stared down ×${st.stare}` : '', st.limber ? `limbered up ×${st.limber}` : '', st.cry ? 'battle cry' : '', st.dig ? 'underground' : '', st.fly ? 'in the air' : '', st.fort ? 'fortress' : '', st.wire ? 'live wire' : '', st.nut ? 'acorn stored' : '', st.shell ? 'island shell' : '', st.screech ? 'ears ringing' : '', st.sear ? 'seared' : '',
        B.side[side].mist ? 'mist' : '', B.side[side].spikes ? 'spikes' : '', B.side[side].embers ? 'embers' : '', B.side[side].web ? 'web' : '',
        !side && B.tea ? `calm tea ×${B.tea}` : '', !side && B.review ? 'review card ready' : '', side && B.dust ? 'puzzle dust' : ''].filter(Boolean);
      e.innerHTML = `<b>${side && B.kind !== 'wild' ? esc(B.op.name) + '’s ' : side ? (B.legend ? 'Legendary ' : 'Wild ') : ''}${esc(mbName(m))} <small>Lv ${m.lv}</small> ${mbTypeChips(m)}${!side && m.held && MB_ITEMS[m.held] ? `<span class="mb-hold" title="Holding ${MB_ITEMS[m.held].n}">${mbItemIcon(m.held, false, 18)}</span>` : ''}</b>${gbBar(m.hp, s.max, m.hp > s.max * .3 ? '#3fae5c' : m.hp > 0 ? '#e5383b' : '#999')}
        <small>${Math.max(0, m.hp)} / ${s.max} HP${tags.length ? ' · ' + tags.join(', ') : ''}</small>
        <span class="mb-pips">${list.map(x => `<i class="${alive(x) ? '' : 'out'}${x === m ? ' on' : ''}"></i>`).join('')}${side ? '' : `<span class="mb-focus" title="Focus: fills with right answers; specials need it full">${[0, 1, 2].map(k => `<i class="${k < B.focus[0] ? 'on' : ''}"></i>`).join('')} Focus</span>${B.streak >= 2 ? `<span class="mb-streak" title="Right answers in a row: each makes your attacks 5% stronger, up to ${streakCap() * 5}%">${B.streak} in a row · +${Math.min(streakCap(), B.streak) * 5}%</span>` : ''}`}</span>`;
    });
    if (B.op && !B.op.boss) gmVsSet(1, `<b>${B.foes.filter(alive).length}</b> left`);
    drawWx();
  }
  // snow or rain over the arena while it lasts
  function drawWx(){
    const g = S.querySelector('#mbWx'); if (!g) return; const k = B.wx ? B.wx.k : '';
    if (g.dataset.k === k) return; g.dataset.k = k;
    g.innerHTML = !k ? '' : `<rect width="1440" height="420" fill="${({snow: '#e8f6ff', rain: '#5a7ea8', storm: '#1c2036', sand: '#d8b878'})[k]}" opacity="${k === 'storm' ? .3 : k === 'sand' ? .22 : .16}"/>` + (k === 'storm' ? '<path class="mb-wxbolt" d="M980 0 L950 90 L985 96 L930 210" stroke="#fff6a8" stroke-width="7" fill="none"/>' : '') + Array.from({length: 46}, (_, i) => { const x = (i * 131) % 1440, d = (i % 7) * .4, y = (i * 53) % 400;
      return k === 'sand' ? `<path class="mb-sand" d="M${x - 1440} ${y} h${30 + i % 5 * 14}" stroke="${i % 3 ? '#c49a52' : '#f0dcb0'}" stroke-width="${2 + i % 3}" stroke-linecap="round" style="animation-delay:-${d / 2}s"/>` : k === 'snow' ? `<circle class="mb-snow" cx="${x}" cy="-10" r="${2 + i % 4}" fill="#fff" style="animation-delay:-${d}s"/>` : `<path class="mb-rain" d="M${x} -20 l-8 26" stroke="#d8ecff" stroke-width="2.5" style="animation-delay:-${d / 3}s"/>`; }).join('');
  }
  // what happened: your answer's feedback stays at the top (so a wrong answer always shows the right one), then the moves
  const feed = () => `<div class="mb-feed">${B.fb ? `<p class="mb-fbl">${B.fb}</p>` : ''}${B.lines.slice(-4).map(l => `<p>${l}</p>`).join('')}</div>`;
  function menu(){
    if (!B || B.over) return; B.busy = false; drawBoxes();
    const ms = stOf(me());
    if (ms.dig === 1 && !ms.skip && !ms.sleep){ pan(`${feed()}<div class="mb-card"><p><b>Your ${esc(mbName(me()))} is underground, and the lava is ready.</b></p><div class="mb-btns"><button class="mb-go1" data-gb="dig">Burst out</button></div></div>`); return; }
    if (ms.skip || ms.sleep){ pan(`${feed()}<div class="mb-card"><p><b>Your ${esc(mbName(me()))} is ${ms.sleep ? 'fast asleep' : ms.skipWhy === 'frozen' ? 'frozen solid' : 'stunned'} and can’t move this turn.</b></p><div class="mb-btns"><button class="mb-go1" data-gb="stunned">Continue</button></div></div>`); return; }
    const m = me(), others = team().filter((x, k) => k !== B.mi && alive(x)), stuck = ms.trap ? 'It’s trapped' : ms.root ? 'It’s rooted in place' : '';
    let fc = '';
    if (ms.forecast && !B.free && alive(fo())){ if (!B.fcast) B.fcast = foeChoose(); const c = B.fcast;
      fc = `<div class="mb-note mb-extra">Forecast: ${c.kind === 'fswap' ? `${esc(B.op.name)} is about to switch out.` : `${who(1)} is about to use <b>${esc(c.mv.name)}</b>.`}</div>`; }
    if (B.tut && !orbN()) J.bag.charm = 1;
    pan(`${B.tut ? tutTip() : ''}${feed()}${fc}${B.free ? `<div class="mb-note mb-extra">Second wind! You get another turn before they move, and it asks a harder way.</div>` : ''}<div class="mb-acts"><button class="mb-act fight" data-gb="fight">${mbIc('fight')}<span><b>Fight</b><small>Pick a move, then answer</small></span></button>
      <button class="mb-act" data-gb="swap"${others.length && !stuck ? '' : ' disabled'}>${mbIc('swap')}<span><b>Switch</b><small>${stuck || (others.length ? `${others.length} ready` : 'No one else can fight')}</small></span></button>
      <button class="mb-act" data-gb="bbag">${mbIc('bag')}<span><b>Bag</b><small>${Object.values(J.bag).reduce((a, b) => a + b, 0)} items</small></span></button>
      ${B.kind === 'wild' ? `<button class="mb-act charm${B.tut && fo().hp <= mbStats(fo()).max * .6 ? ' glow' : ''}" data-gb="orb"${orbN() ? '' : ' disabled'}>${mbIc('orb')}<span><b>Capture orb</b><small>${orbN() ? `${orbN()} in the bag` : 'None left'}</small></span></button>${B.elite || B.tut ? '' : `<button class="mb-act" data-gb="run">${mbIc('run')}<span><b>Run</b><small>Leave this one</small></span></button>`}` : ''}</div>`);
  }
  // why a move can't be picked right now ('' if it can)
  function lockOf(m, x, side){
    const st = stOf(m), f = B.focus[side || 0];
    if (x.focus && f < x.focus) return `needs a full Focus meter (${f}/3)`;
    if (x.k === 'util' && st.gaze) return 'too full of dread for techniques';
    if ((x.k === 'util' || x.k === 'sp') && st.screech) return 'ears still ringing: strikes and quick moves only';
    return '';
  }
  // what a move's button says about its power right now
  function powNote(m, x){
    const st = stOf(m);
    if (x.el === 'spark') return st.bank == null ? 'Opens the bank' : `Let out ${st.bank} power`;
    if (x.el === 'shadow') return `Power ${Math.min(40, 8 * Math.min(5, B.streak + 1))} now`;
    if (x.el === 'water') return '12 power per right answer';
    if (x.el === 'fire' || x.el === 'rock') return '';
    if (ELX.has(x.el)){ const acc = B.askN ? B.rightN / B.askN : 0;
      return {flash: 'Power 15, 25 or 40', backdraft: B.missN ? `Power ${Math.min(40, 8 * B.missN)} now` : 'No misses to burn yet', landfall: 'Up to 50 power', mosaic: 'Up to 36 power',
        refreeze: B.missQ.length ? 'Power 30 now' : 'Power 18 now', hoard: `Power ${Math.min(45, 3 * (B.rightN + 1))} if right`, bloom: B.askN ? `${Math.round(acc * 100)}% right: heals ${Math.round(acc * 50)}%` : '',
        twin: '', rush: '6 power per right answer', cling: st.cling ? 'Clinging now' : '', forecast: st.forecast ? 'Forecast on' : '', vane: 'Power 22, or 44 if sure',
        ebb: B.lastOk === false ? 'Power 30 now' : 'Heals 25% now', spring: st.spring ? 'Spring stored' : '', wager: 'Power 36', dread: '', double: 'Power 20, or 10 on a second try'}[x.el] || ''; }
    const more = (x.fx.stamp ? x.fx.stamp * team().filter(y => y !== m && alive(y)).length : 0) + (x.fx.hay ? Math.min(15, x.fx.hay * (B.turn + 1)) : 0);
    return x.pw ? `Power ${x.pw + more + (x.k === 'sp' && m.evo ? 6 : 0)}${x.fx.hits ? ` × ${x.fx.hits}` : ''}${x.fx.ramp && st.arc ? ` (+${Math.min(5, st.arc) * x.fx.ramp} in a row)` : ''}` : '';
  }
  function moveMenu(){
    const m = me();
    pan(`${feed()}<div class="mb-moves">${kit(m).map((x, k) => { const lock = lockOf(m, x), eff = x.pw || x.el ? mbEffOn(x.type, fo()) : 1, pn = powNote(m, x);
      return `<button class="mb-mv k-${x.k}${x.sig ? ' sig' : ''}" data-gb="mv${k}" style="--tc:${MB_TC[x.type]}"${lock ? ' disabled' : ''}><b>${esc(x.name)}${x.sig ? ' ★' : ''}</b><span class="mb-fmt">${MB_KINDN[x.k]} · ${x.el ? esc(x.ask) : MB_FMTN[x.fmt]}</span><small>${pn}${pn && (eff !== 1 && (x.pw || EL_HIT.has(x.el))) ? (eff > 1 ? ' · <em class="sup">super effective</em>' : ' · <em class="weak">not very effective</em>') : ''}${pn ? ' · ' : ''}${esc(x.tip)}${lock ? ` · ${lock}` : ''}</small></button>`; }).join('')}</div>
      <div class="mb-btns"><button class="mb-b" data-gb="back">Back</button></div>`);
  }
  // the heading over a question
  const askHead = (mv, it, note) => `<div class="mb-askh" style="--tc:${MB_TC[mv.type]}"><b>${esc(mv.name)}</b> ${mbTypeChip(mv.type)} <small>${note || (mv.pw ? `Answer right to land it${GF_FAST[it.fmt] ? `, within ${fastS(it.fmt)} seconds for a critical hit` : ''}.` : 'Answer right to use it.')}${B.free ? ' Extra turn: a harder question.' : ''}</small></div>`;
  // an extra turn from Second wind asks a harder way
  const HARDER = {tf: 'pick', pick: 'match', match: 'build', spot: 'match', order: 'order', build: 'build'};
  // right answers in a row make your attacks stronger (5% each, up to 25%); a miss resets it. A right answer also feeds
  // a Static bank and lets a Seedbed heal you.
  // a wrong answer is counted (for the mind moves, Review cards and the Mistake journal) whether or not the streak breaks
  function missed(){
    B.askN++; B.lastOk = false; B.missN++;
    const it = gfShow.last, q = it && it.q; if (q && q.ch && q.ok != null && !B.missQ.includes(q)) B.missQ = B.missQ.concat([q]).slice(-8);
    if (q && q.q && q.ch && q.ok != null) J.missQ = (J.missQ || []).filter(x => x !== q.q).concat([q.q]).slice(-30);
    if (hold(me(), 'journal') && B.jn < 3){ B.jn++; B.lines.push(`Your mistake journal notes it: your next right answer hits ${B.jn * 10}% harder.`); }
  }
  function streakUp(ok, mv){
    const tea = B.tea > 0; if (tea) B.tea--;
    if (!ok){ missed();
      if (tea){ if (B.streak) B.lines.push(`The calm tea keeps your streak of ${B.streak} alive.`); return; }
      // a Battle cry keeps the streak alive through a miss
      if (stOf(me()).cry){ if (B.streak) B.lines.push(`Your battle cry keeps your streak of ${B.streak} alive.`); return; }
      const fs = alive(fo()) && stOf(fo()); if (fs && fs.dread){ fs.dread = 0; B.lines.push('Your streak breaks, and the dread on them lifts.'); }
      if (B.streak >= 3) B.lines.push(`Your streak of ${B.streak} ends.`); B.streak = 0; return; }
    B.askN++; B.lastOk = true;
    if (B.jn){ B.jnNow = B.jn; B.jn = 0; }
    const was = B.streak; B.rightN++; B.streak += mv && mv.fx && mv.fx.bump ? 2 : 1;
    if (B.streak - was > 1) B.lines.push(`Shoulder bump counts twice: ${B.streak} in a row.`);
    if (was < 3 && B.streak >= 3 && B.streak < 5) gmEvent(S, {icon: 'burst', kicker: 'Streak', title: 'On a roll!', tone: 'gold', text: '3 right in a row: your attacks are 15% stronger. Keep it going!', ms: 1300});
    if (was < 5 && B.streak >= 5 && B.streak < 7) gmEvent(S, {icon: 'burst', kicker: 'Streak', title: 'Unstoppable!', tone: 'gold', text: `5 right in a row: your attacks are 25% stronger.${streakCap() > 5 ? ' Your streak band can take it to 35%.' : ''}`, ms: 1400});
    if (was < 7 && B.streak >= 7 && streakCap() > 5) gmEvent(S, {icon: 'burst', kicker: 'Streak band', title: 'Seven in a row!', tone: 'gold', text: 'Your attacks are 35% stronger.', ms: 1400});
    const m = me(), st = stOf(m), max = mbStats(m).max;
    if (trait(m, 'photo') && alive(m) && m.hp < max && canHeal(m)){ const h = Math.min(max - m.hp, Math.max(1, Math.round(max * .04))); m.hp += h; B.lines.push(`Photosynthesis: your ${esc(mbName(m))} soaks up the light and heals ${h}.`); }
    if (st.bank != null && !(mv && mv.el === 'spark') && st.bank < 48){ st.bank = Math.min(48, st.bank + 8); B.lines.push(`The static bank crackles: ${st.bank} power stored.`); }
    if (st.seed && m.hp < max && canHeal(m)){ const h = Math.min(max - m.hp, Math.round(max * .06)); m.hp += h; B.lines.push(`The seedbed heals your ${esc(mbName(m))} ${h}.`); }
    const f = fo(); if (st.cling && alive(f) && f.hp > 1){ const d = Math.min(f.hp - 1, Math.max(1, Math.round(mbStats(f).max * .05))); f.hp -= d; B.lines.push(`Static cling zaps ${who(1)} (−${d}).`); }
  }
  // the same for the other side's answers
  function foeAnswered(ok, cry){
    B.faskN++; B.flastOk = ok;
    if (ok){ B.frightN++; const m = me(); if (stOf(fo()).cling && alive(m) && m.hp > 1){ const d = Math.min(m.hp - 1, Math.max(1, Math.round(mbStats(m).max * .05))); m.hp -= d; B.lines.push(`Static cling zaps your ${esc(mbName(m))} (−${d}).`); } }
    else { B.fmissN++; const s = stOf(me()), f = fo(); if (trait(me(), 'mind') && alive(f) && f.hp > 1){ const d = Math.min(f.hp - 1, Math.max(1, Math.round(mbStats(f).max * .05))); f.hp -= d; B.lines.push(`Mind game: your ${esc(mbName(me()))} rattles ${who(1)} into hurting itself (−${d}).`); } if (s.dread && !cry){ s.dread = 0; B.lines.push('Their streak breaks, and the dread on you lifts.'); } }
  }
  // a question you missed earlier in the journey, for a Review card (they're kept by their wording)
  const reviewQ = () => { const pool = (GMR && GMR.pool) || [], keep = (J.missQ || []).filter(t => pool.some(x => x.q === t && x.ch)); J.missQ = keep;
    const t = keep[Math.floor(Math.random() * keep.length)]; return t ? pool.find(x => x.q === t && x.ch) : null; };
  // you picked a move: answer to land it
  function useMove(k){
    if (B.busy) return; const m = me(), mv = kit(m)[k]; if (!mv || lockOf(m, mv)) return;
    B.busy = true;
    if (mv.el){ (ELX.has(mv.el) ? elMove2 : elMove)(mv); return; }
    let it = gfMake(B.free ? HARDER[mv.fmt] || mv.fmt : mv.fmt), rq = null, note = '';
    // a Review card: a strike asks a question you got wrong before, and a right answer makes it 50% stronger
    if (B.review && mv.pw){ B.review = 0; rq = reviewQ(); if (rq){ it = {fmt: 'pick', q: rq}; note = 'Review card: a question you got wrong earlier. Get it right this time and this strike is 50% stronger.'; } }
    pan(askHead(mv, it, note) + '<div id="mbQ"></div>');
    askQ(S.querySelector('#mbQ'), it, res => { if (rq && res.ok){ J.missQ = (J.missQ || []).filter(t => t !== rq.q); res = {...res, review: 1}; } turn({kind: 'move', mv, res}); }, {tag: mv.name, noSwap: !!rq});
  }
  // the question items: used on a one-question move while it's up, one per question, without using your turn
  const QITEMS = ['glass', 'second', 'hourglass', 'swap'];
  // a Swap token trades the question for an easier way of asking
  const EASIER = {build: 'pick', order: 'match', match: 'pick', spot: 'tf', pick: 'tf'};
  const canGlass = it => ['pick', 'spot', 'match', 'order'].includes(it.fmt) || (it.fmt === 'build' && it.kind !== 'num');
  // a Narrowing glass on the question on screen: it crosses out half the wrong choices (or does half the work); false if it can't now
  function narrow(host, it){
    const all = sel => [...host.querySelectorAll(sel)], click = el => el && el.click();
    if (it.fmt === 'pick'){ const bad = shuffle(all('[data-gfa]').filter(b => +b.dataset.gfa !== it.q.ok && !b.disabled)); if (!bad.length) return false;
      bad.slice(0, Math.ceil(bad.length / 2)).forEach(b => { b.disabled = true; b.classList.add('gf-cut'); }); return true; }
    if (it.fmt === 'spot'){ const ok = all('[data-gfs]').filter(b => +b.dataset.gfs !== it.bad); if (!ok.length) return false; const b = pick(ok); b.disabled = true; b.classList.add('gf-cut'); return true; }
    if (it.fmt === 'match'){ const left = all('[data-gml]').filter(b => !b.classList.contains('done')), n = Math.max(1, Math.floor(it.pairs.length / 2));
      if (left.length < 2) return false;
      shuffle(left).slice(0, Math.min(n, left.length - 1)).forEach(b => { const i = b.dataset.gml; click(host.querySelector(`[data-gml="${i}"]`)); click(host.querySelector(`[data-gmr="${i}"]`)); }); return true; }
    if (it.fmt === 'order'){ if (host.querySelector('[data-gos]')) return false; const n = Math.max(1, Math.floor(it.items.length / 2));
      for (let k = 0; k < n; k++) click(host.querySelector(`[data-got="${k}"]`)); return true; }
    if (it.fmt === 'build'){ if (it.slots.some(c => c && typeof c === 'object')) return false; const W = it.word.toUpperCase(), idx = [...W].map((c, j) => j).filter(j => /[A-Z]/.test(W[j]));
      idx.slice(0, Math.max(1, Math.floor(idx.length / 2))).forEach(j => { const t = all('[data-gwt]').find(b => !b.disabled && b.textContent === W[j]); click(t); }); return true; }
    return false;
  }
  // your question in battle, with the question items you carry under it
  function askQ(host, it, done, o){
    o = o || {}; const opts = {tag: o.tag, fastAdd: hold(me(), 'cap') ? 5 : 0};
    let cur = it, used = '', usedNote = '', second = false, over = false;
    const bar = document.createElement('div'); bar.className = 'mb-qbar'; host.after(bar);
    const can = k => J.bag[k] && (k === 'glass' ? canGlass(cur) : k === 'swap' ? !o.noSwap && !!EASIER[cur.fmt] : true);
    const draw = () => { if (over) return; const ks = QITEMS.filter(can);
      bar.innerHTML = used ? `<small class="mb-qused">${mbItemIcon(used, false, 20)} ${usedNote}</small>` : ks.length ? `<small>Use an item on this question (it won’t use your turn):</small><span>${ks.map(k => `<button class="mb-qi" data-gb="qi${k}" title="${esc(tipOf(k))}">${mbItemIcon(k, false, 22)}<span>${MB_ITEMS[k].n} ×${J.bag[k]}</span></button>`).join('')}</span>` : ''; };
    const spend = k => { J.bag[k]--; if (!J.bag[k]) delete J.bag[k]; used = k; save(); gsPlay('tap'); };
    const fin = res => {
      res = {...res, fmt: cur.fmt};
      if (!res.ok && second){ second = false; missed(); drawBoxes();
        bar.innerHTML = `<p class="mb-out">Second look: that miss won’t break your streak. One more try, with a new question.</p><div class="mb-btns"><button class="mb-go1" data-gb="qiretry">Try again</button></div>`;
        R.qRetry = () => { R.qRetry = null; cur = gfMake(cur.fmt); usedNote = 'Second try.'; draw(); gfShow(host, cur, fin, opts); };
        return; }
      over = true; bar.remove(); R.qNow = null; done(res); };
    R.qNow = {use(k){
      if (used || over || !QITEMS.includes(k) || !can(k)) return;
      if (k === 'glass'){ if (!narrow(host, cur)){ gmEvent(S, {icon: 'flag', title: 'Use it before you start answering', tone: 'info', ms: 1100}); return; } B.glassCut = 1; spend(k); usedNote = 'Narrowing glass: half the wrong choices are gone, and this move does 25% less.'; }
      else if (k === 'second'){ second = true; spend(k); usedNote = 'Second look: if you miss, you get one more try.'; }
      else if (k === 'hourglass'){ opts.fast = true; spend(k); usedNote = 'Steady hourglass: a right answer counts as fast, so it’s a critical hit.'; }
      else if (k === 'swap'){ const nw = gfMake(EASIER[cur.fmt]); if (!nw || nw.fmt === cur.fmt) return; cur.over = true; cur = nw; spend(k); usedNote = `Swap token: now it’s ${MB_FMTN[cur.fmt]}${GF_FAST[cur.fmt] ? `, fast within ${fastS(cur.fmt)} seconds` : ''}.`; gfShow(host, cur, fin, opts); }
      draw(); }};
    gfShow(host, cur, fin, opts); draw();
  }
  // the mind moves: each type uses your answers its own way
  function elMove(mv){
    const t = mv.el, st = stOf(me());
    if (t === 'fire' || t === 'rock' || t === 'water'){
      const all = t === 'water'; let n = 0, k = 0;
      const say = () => t === 'fire' ? `${n} burn stack${n === 1 ? '' : 's'}` : t === 'rock' ? `${n} stone layer${n === 1 ? '' : 's'}` : `${n} right: power ${n * 12}`;
      const bar = () => `<div class="mb-chainbar">${[0, 1, 2].map(j => `<i class="${j < k ? (j < n || all && R.elHit && R.elHit[j] ? 'on' : 'off') : j === k ? 'now' : ''}"></i>`).join('')}</div>`;
      R.elHit = [];
      const ask = () => {
        const it = gfMake(t === 'water' ? (B.free ? 'match' : 'pick') : (B.free ? 'pick' : 'tf'));
        pan(`${askHead(mv, it, `Question ${k + 1} of 3${k ? ` · ${say()} so far` : ''}. ${all ? 'All 3 are asked, right or wrong: 12 power for each right answer, and all 3 right washes away their boosts and shields.' : t === 'fire' ? 'Each right answer in a row adds a burn stack; a miss stops it.' : 'Each right answer in a row adds a stone layer; a miss stops it.'}`)}${bar()}<div id="mbQ"></div><div id="mbQf" class="mb-fb"></div>`);
        gfShow(S.querySelector('#mbQ'), it, res => {
          R.elHit[k] = res.ok; k++; streakUp(res.ok, mv); if (res.ok){ n++; B.focus[0] = Math.min(3, B.focus[0] + 1); } drawBoxes();
          const bw = S.querySelector('.mb-chainbar'); if (bw) bw.outerHTML = bar();
          const go = () => turn({kind: 'move', mv, res: {ok: n > 0, n, fb: res.fb, streaked: 1}});
          if (k >= 3 || (!all && !res.ok)){ S.querySelector('#mbQf').innerHTML = res.fb + `<p class="mb-out">${n ? `${say()}${t === 'water' && n === 3 ? ', and the wash takes their boosts' : ''}.` : 'Not one right, so it fizzles.'}</p><div class="mb-btns"><button class="mb-go1" data-gb="elgo">${n ? {fire: 'Set them smoldering', rock: 'Raise the layers', water: 'Pull them under'}[t] : 'Continue'}</button></div>`; R.elGo = go; return; }
          if (res.ok){ gmLater(ask, 750); return; }
          S.querySelector('#mbQf').innerHTML = res.fb + `<div class="mb-btns"><button class="mb-go1" data-gb="elgo">Next question</button></div>`; R.elGo = ask;
        }, {tag: mv.name});
      };
      ask(); return;
    }
    const base = {ice: 'build', leaf: 'pick', spark: 'tf', wind: 'tf', shadow: 'pick'}[t], it = gfMake(B.free ? HARDER[base] : base);
    const note = {ice: `Build it within ${fastS(it.fmt)} seconds to freeze them for 2 turns; right but slower freezes them for 1.`,
      leaf: 'Answer right to plant seeds: for 5 turns, every right answer you give heals you 6%.',
      spark: st.bank == null ? 'Answer right to open the bank: every right answer after this adds 8 power, up to 48.' : `Answer right to let out all ${st.bank} power at once; a miss lets out half.`,
      wind: 'Answer right to hit and take another turn at once.',
      shadow: `Answer right to spend your streak: ${Math.min(40, 8 * Math.min(5, B.streak + 1))} power, and you heal half the damage.`}[t];
    pan(`${askHead(mv, it, note)}${t === 'ice' ? `<div class="mb-clock" style="--s:${fastS(it.fmt)}s"><i></i></div>` : ''}<div id="mbQ"></div>`);
    askQ(S.querySelector('#mbQ'), it, res => turn({kind: 'move', mv, res}), {tag: mv.name});
  }
  // the newer mind moves (two more per type): each asks its own way, then the turn runs as usual
  const ELX = new Set(['flash', 'backdraft', 'landfall', 'mosaic', 'refreeze', 'hoard', 'bloom', 'twin', 'rush', 'cling', 'forecast', 'vane', 'ebb', 'spring', 'wager', 'dread', 'double']);
  const EL_HIT = new Set(['water', 'shadow', 'spark', 'flash', 'backdraft', 'landfall', 'mosaic', 'refreeze', 'hoard', 'twin', 'rush', 'vane', 'ebb', 'wager', 'double']);
  function elMove2(mv){
    const t = mv.el, st = stOf(me()), hard = f => B.free ? HARDER[f] || f : f;
    const fin = (res, extra) => turn({kind: 'move', mv, res: {...res, ...(extra || {})}});
    const show = (it, note, extra) => { pan(`${askHead(mv, it, note)}<div id="mbQ"></div>`); askQ(S.querySelector('#mbQ'), it, res => fin(res, typeof extra === 'function' ? extra(res) : extra), {tag: mv.name, noSwap: ['flash', 'mosaic', 'refreeze'].includes(t)}); };
    const one = (fmt, note, extra) => show(gfMake(hard(fmt)), note, extra);
    const pick = (list, f) => { R.elPick = j => { R.elPick = null; f(j); }; return `<div class="mb-btns">${list.map((lab, j) => `<button class="${j ? 'mb-b' : 'mb-go1'}" data-gb="elc${j}">${lab}</button>`).join('')}</div>`; };
    const choose = (note, list, f) => pan(`${askHead(mv, {fmt: 'pick'}, note)}${pick(list, f)}`);
    // after an answer in a run of questions: its feedback, a line, and what to do next
    const after = (fb, out, list) => { const e = S.querySelector('#mbQf'); if (e) e.innerHTML = fb + (out ? `<p class="mb-out">${out}</p>` : '') + pick(list.map(x => x[0]), j => list[j][1]()); };
    const end = (fb, extra) => turn({kind: 'move', mv, res: {fb, streaked: 1, ...extra}});
    const chain = (count, fmt, noteOf, then) => { let k = 0; const hits = [];
      const bar = () => `<div class="mb-chainbar">${Array.from({length: count}, (_, j) => `<i class="${j < k ? (hits[j] ? 'on' : 'off') : j === k ? 'now' : ''}"></i>`).join('')}</div>`;
      const ask = () => { const it = gfMake(hard(fmt)); pan(`${askHead(mv, it, noteOf(k, hits))}${bar()}<div id="mbQ"></div><div id="mbQf" class="mb-fb"></div>`);
        gfShow(S.querySelector('#mbQ'), it, res => { hits[k] = res.ok; k++; streakUp(res.ok, mv); if (res.ok) B.focus[0] = Math.min(3, B.focus[0] + 1); drawBoxes();
          const bw = S.querySelector('.mb-chainbar'); if (bw) bw.outerHTML = bar(); then(res, k, hits, ask); }, {tag: mv.name}); };
      ask(); };
    if (t === 'flash'){
      const tough = gfBuild('build') || gfBuild('match') || gfBuild('order'), K = [['tf', 'True or false'], ['pick', 'Pick one']];
      if (tough) K.push([tough, {build: 'Build it', match: 'Match them', order: 'Put them in order'}[tough.fmt]]);
      const POW = f => ({tf: 15, pick: 25, spot: 25}[f] || 40);
      choose('Choose how you’ll answer first: the harder the way, the bigger the blast.', K.map(([f, n]) => `${n} · ${POW(typeof f === 'string' ? f : f.fmt)} power`), j => {
        const it = typeof K[j][0] === 'string' ? gfMake(K[j][0]) : K[j][0], pw = POW(it.fmt); show(it, `${K[j][1]}: answer right for ${pw} power.`, {pw}); });
      return; }
    if (t === 'backdraft'){ const c = B.missN;
      one('pick', c ? `Answer right to blast back ${c} missed question${c > 1 ? 's' : ''}: ${Math.min(40, 8 * c)} power, and the count clears.` : 'No missed questions to burn yet, so it has no power. Answer right to use it anyway.'); return; }
    if (t === 'landfall'){
      chain(5, 'tf', k => `Question ${k + 1}${k ? ` · ${10 * k} power so far` : ''}. Each right answer adds 10 power, up to 50. Throw it whenever you like; a miss drops it all.`, (res, k, hits, ask) => {
        if (!res.ok){ after(res.fb, 'The ground gives way: it all drops.', [['Continue', () => end(res.fb, {ok: false, n: 0})]]); return; }
        const pw = 10 * k, go = () => end(res.fb, {ok: true, n: k});
        if (k >= 5){ after(res.fb, `${pw} power: as big as it gets.`, [['Bring it down', go]]); return; }
        after(res.fb, `${pw} power built up.`, [[`Throw it (${pw} power)`, go], ['Keep going', ask]]); });
      return; }
    if (t === 'mosaic'){ const fs = Math.random() < .5 ? ['order', 'match'] : ['match', 'order'], it = gfBuild(fs[0]) || gfBuild(fs[1]);
      if (it) show(it, `${it.fmt === 'order' ? 'Put them in order' : 'Match them'}: every part you get right adds power, up to 36.`);
      else one('pick', 'Answer right for 24 power.', {plain: 1});
      return; }
    if (t === 'refreeze'){ const q = B.missQ.shift();
      if (q) show({fmt: 'pick', q}, 'A question you missed earlier, asked again: get it right this time to hit for 30 and chill them.', res => { if (!res.ok) B.missQ.push(q); return {re: 1}; });
      else one('pick', 'You haven’t missed a question yet, so it asks a new one: 18 power if right.', {re: 0});
      return; }
    if (t === 'hoard'){ one('pick', `Answer right: 3 power for every right answer this battle, ${Math.min(45, 3 * (B.rightN + 1))} with this one.`); return; }
    if (t === 'bloom'){ const acc = B.askN ? B.rightN / B.askN : 0;
      one('pick', B.askN ? `Answer right to heal by how well you’ve answered: ${Math.round(acc * 100)}% right so far.` : 'Answer right to heal by how well you’ve answered this battle.'); return; }
    if (t === 'twin'){
      chain(2, 'pick', (k, hits) => k ? `Question 2 of 2: right hits for 20${hits[0] ? ', or 30 since the first was right too' : ''}.` : 'Question 1 of 2: right heals you 15%. Get both right and both are 50% stronger.', (res, k, hits, ask) => {
        if (k < 2){ after(res.fb, '', [['Next question', ask]]); return; }
        const ok = hits[0] || hits[1]; after(res.fb, hits[0] && hits[1] ? 'Both right: both bloom 50% stronger!' : ok ? 'One of the two blooms.' : 'Neither one blooms.', [[ok ? 'Let it bloom' : 'Continue', () => end(res.fb, {ok, h1: hits[0], h2: hits[1]})]]); });
      return; }
    if (t === 'rush'){ const t0 = Date.now(); let n = 0;
      const ask = () => { const el = (Date.now() - t0) / 1000, it = gfMake('tf');
        pan(`${askHead(mv, it, `${n} right so far: ${6 * n} power. Keep answering until time runs out; a miss ends it.`)}<div class="mb-clock" style="--s:10s"><i style="animation-delay:-${el.toFixed(2)}s"></i></div><div id="mbQ"></div><div id="mbQf" class="mb-fb"></div>`);
        gfShow(S.querySelector('#mbQ'), it, res => { const late = Date.now() - t0 > 10000, good = res.ok && !late;
          streakUp(res.ok, mv); if (good){ n++; B.focus[0] = Math.min(3, B.focus[0] + 1); } drawBoxes();
          if (good && n < 8 && Date.now() - t0 < 9500){ gmLater(ask, 250); return; }
          const why = !res.ok ? 'A miss ends the round.' : late ? 'Time ran out before that answer.' : n >= 8 ? 'As fast as lightning gets.' : 'Time’s up.';
          after(res.fb, `${why} ${n} right: ${6 * n} power.`, [[n ? 'Let it strike' : 'Continue', () => end(res.fb, {ok: n > 0, n})]]); }, {tag: mv.name}); };
      ask(); return; }
    if (t === 'cling'){ one('tf', 'Answer right to charge them up: for 3 turns, every right answer you give zaps them for 5% of their health.'); return; }
    if (t === 'forecast'){ one('tf', 'Answer right to read the sky: for 3 turns you see their next move before you choose yours.'); return; }
    if (t === 'vane'){
      choose('How sure are you that you’ll get this one right? Sure and right hits twice as hard; sure and wrong, the hit comes back at you.', ['I’m sure · 44 power', 'Not sure · 22 power'],
        j => one('pick', j ? 'Not sure: answer right for 22 power.' : 'You’re sure: answer right for 44 power, but a wrong answer turns the hit back on you.', {sure: !j}));
      return; }
    if (t === 'ebb'){ const prev = B.lastOk;
      one('pick', prev === false ? 'Your last answer was a miss, so the tide hits: answer right for 30 power.' : 'Your last answer was right, so the tide heals: answer right to heal 25%.', {prev}); return; }
    if (t === 'spring'){ one('pick', 'Answer right to store a spring: your next wrong answer on any move still lands at full power.'); return; }
    if (t === 'wager'){
      chain(2, 'pick', k => k ? 'Question 2 of 2: get this one right too for 36 power.' : 'Two questions, and both have to be right for 36 power. One miss and the wager is lost.', (res, k, hits, ask) => {
        if (!res.ok){ after(res.fb, 'The wager is lost.', [['Continue', () => end(res.fb, {ok: false})]]); return; }
        if (k < 2){ after(res.fb, 'One down, one to go.', [['Next question', ask]]); return; }
        after(res.fb, 'Both right: the wager pays off!', [['Collect', () => end(res.fb, {ok: true})]]); });
      return; }
    if (t === 'double'){ const ask = (k, it) => { pan(`${askHead(mv, it, k ? 'Second try, with a new question: answer right for 10 power.' : 'Answer right for 20 power. A miss gets one more try with a new question, for 10.')}<div id="mbQ"></div><div id="mbQf" class="mb-fb"></div>`);
        gfShow(S.querySelector('#mbQ'), it, res => { streakUp(res.ok, mv); if (res.ok) B.focus[0] = Math.min(3, B.focus[0] + 1); drawBoxes();
          if (res.ok || k) return end(res.fb, {ok: res.ok, fast: !k && res.fast, quality: res.quality, half: k});
          after(res.fb, 'A double take: one more try, with a new question.', [['Try again', () => ask(1, gfMake(hard('pick')))]]); }, {tag: mv.name}); };
      ask(0, gfMake(hard('pick'))); return; }
    if (t === 'dread'){ one('pick', 'Answer right to plant a creeping dread: it hurts them more each turn while your streak lasts.'); return; }
    one('pick');
  }
  // how soon an action goes: switching and items first, then quick moves (and priority moves before them), strikes,
  // and moves that always go last; ties go to the faster monster
  function prio(side, a){
    if (!a) return -99; if (a.kind === 'dig') return 0; if (a.kind !== 'move') return 9;
    const st = stOf(side ? fo() : me()), fx = a.mv.fx;
    return (a.mv.k === 'quick' ? 1 : 0) + (fx.prio || 0) - (fx.last ? 4 : 0) + (st.first ? 3 : 0) + (fx.tailFirst && st.tail ? 3 : 0);
  }
  // one full turn: your action and theirs, in order
  function turn(mine){
    const free = B.free; B.free = 0; if (!free) B.windN = 0;
    const fcast = B.fcast; B.fcast = null;
    B.turn++; B.lines = []; B.fb = mine.res ? mine.res.fb : '';
    if (mine.kind === 'move' && mine.res){ B.prevF = B.curF; B.curF = mine.res.fmt || mine.mv.fmt; }
    if (mine.kind === 'move' && !mine.res.streaked){ streakUp(mine.res.ok, mine.mv); if (mine.res.ok) B.focus[0] = mine.mv.focus ? 0 : Math.min(3, B.focus[0] + 1); }
    else if (mine.kind === 'move' && mine.res.ok && mine.mv.focus) B.focus[0] = 0;
    if (mine.kind === 'move' && mine.res.ok && mine.res.fast && hold(me(), 'pin') && B.focus[0] < 3){ B.focus[0]++; B.lines.push('Fast and right: your scholar’s pin adds 1 Focus.'); }
    let order, acts;
    if (free){ acts = {0: mine, 1: B.held}; order = B.held ? [0, 1] : [0]; B.held = null; }
    else {
      acts = {0: mine, 1: fcast || foeChoose()};
      const p0 = prio(0, mine), p1 = prio(1, acts[1]), s0 = mbStats(me()).spd, s1 = mbStats(fo()).spd;
      order = p0 > p1 || (p0 === p1 && (s0 > s1 || (s0 === s1 && Math.random() < .5))) ? [0, 1] : [1, 0];
      if (B.turn === 1 && trait(me(), 'tail') && mine.kind === 'move' && order[0] === 1 && p1 < 9){ order = [0, 1]; B.lines.push(`Tailwind! Your ${esc(mbName(me()))} moves first.`); }
    }
    let i = 0, extraFoe = false;
    const wait = () => pan(feed() + '<div class="mb-wait"><span></span><span></span><span></span></div>');
    const step = () => {
      if (!B || B.over) return;
      if (i >= order.length){ endTurn(); return; }
      const side = order[i++];
      if (side === 1 && !alive(fo())){ step(); return; }
      if (side === 0 && !alive(me())){ step(); return; }
      const r = act(side, acts[side]);
      if (r.line) B.lines.push(r.line); drawBoxes(); wait();
      // the foe's Second wind: it acts again at once
      if (r.again && !extraFoe){ extraFoe = true; acts[1] = foeChoose(true); order.splice(i, 0, 1); }
      // your Second wind: another turn for you before they move (up to 2 in a row)
      if (r.wind && B.windN < 2){ B.windN++; B.free = 1; B.held = order.slice(i).includes(1) ? acts[1] : null;
        gmLater(() => { if (faintCheck(menu)) return; gmEvent(S, {icon: 'burst', kicker: 'Second wind', title: 'Another turn!', tone: 'gold', ms: 1000}); menu(); }, r.wait || 1100); return; }
      gmLater(() => { if (faintCheck(step)) return; step(); }, r.wait || 1100);
    };
    wait();
    gmLater(step, mine.res ? 900 : 300);
  }
  // after both acted: burns, jinxes and traps tick, roots heal, and timed effects run down; then back to the menu
  function endTurn(){
    if (!B || B.over) return;
    [me(), fo()].forEach((m, side) => { if (!alive(m)) return; const s = stOf(m), max = mbStats(m).max, o = side ? me() : fo();
      const hurt = (f, line) => { const d = Math.max(1, Math.round(max * f)); m.hp -= d; B.lines.push(line.replace('#', d)); };
      if (s.burn){ hurt(.06, `${Who(side)} is hurt by its burn (−#).`); s.burn--; }
      if (s.smolder.length){ const k = s.smolder.length; hurt(.04 * k, `${k} smoldering burn${k > 1 ? 's' : ''} sear${k > 1 ? '' : 's'} ${who(side)} (−#).`); s.smolder = s.smolder.map(x => x - 1).filter(x => x > 0); }
      if (s.curse){ hurt(.07, `The jinx drains ${who(side)} (−#).`); s.curse--; }
      if (s.trap){ hurt(s.trapD || .05, `${Who(side)} is caught in the trap (−#).`);
        if (s.coil && alive(o) && canHeal(o)){ const om = mbStats(o).max, h = Math.min(om - o.hp, Math.round(om * s.coil)); if (h > 0){ o.hp += h; B.lines.push(`${Who(1 - side)} squeezes and heals ${h}.`); } }
        if (!--s.trap){ s.trapD = 0; s.coil = 0; B.lines.push(`${Who(side)} breaks free.`); } }
      if (s.dread){ hurt(.04 * Math.pow(2, s.dread - 1), `Creeping dread grips ${who(side)} (−#).`); s.dread = Math.min(3, s.dread + 1); }
      if (s.root && m.hp > 0 && m.hp < max && canHeal(m)){ const h = Math.min(max - m.hp, Math.round(max * .08)); m.hp += h; B.lines.push(`${Who(side)}’s roots heal it ${h}.`); }
      const heal = (f, line) => { if (m.hp <= 0 || m.hp >= max || !canHeal(m)) return; const h = Math.min(max - m.hp, Math.max(1, Math.round(max * f))); m.hp += h; B.lines.push(line.replace('#', h)); };
      if (!s.burn) s.sear = 0;
      if (s.fort) heal(.08, `${Who(side)}’s fortress lets it rest and heal #.`);
      if (s.shell){ if (s.guard > 0) heal(.1, `The island shell shelters ${who(side)}: it heals #.`); else { s.shell = 0; B.lines.push(`${Who(side)}’s island shell is worn away.`); } }
      if (s.fly){ s.fly = 0; heal(.2, `${Who(side)} glides back down and heals #.`); }
      if (s.dig === 2) s.dig = 1;
      if (B.wx && B.wx.by != null && B.wx.by !== side){ const ty = mbTypes(m);
        if (B.wx.k === 'snow' && B.wx.decree && !ty.includes('ice')) hurt(.05, `The emperor’s snow bites ${who(side)} (−#).`);
        if (B.wx.k === 'sand' && !ty.includes('rock') && !ty.includes('wind')) hurt(.06, `The sandstorm scours ${who(side)} (−#).`); }
      if (B.wx && B.wx.bless && B.wx.by === side) heal(.06, `The blessed rain heals ${who(side)} #.`);
      if (trait(m, 'roots')) ['burn', 'curse', 'slow', 'trap'].forEach(k => { if (s[k] > 0 && !--s[k] && k === 'trap'){ s.trapD = 0; s.coil = 0; } });
      if (!side && hold(m, 'mix') && m.hp > 0 && m.hp < max && canHeal(m)){ const h = Math.min(max - m.hp, Math.max(1, Math.round(max * .05))); m.hp += h; B.lines.push(`Your ${esc(mbName(m))} snacks on its trail mix and heals ${h}.`); }
      ['defDown', 'noGuard', 'sfield', 'farmor', 'first', 'gaze', 'seed', 'cling', 'forecast', 'cry', 'fort', 'wire', 'screech'].forEach(k => { if (s[k] > 0) s[k]--; }); });
    [0, 1].forEach(sd => { if (B.side[sd].mist > 0) B.side[sd].mist--; });
    B.glassCut = 0; B.jnNow = 0;
    if (B.wx && !--B.wx.n){ B.lines.push({snow: 'The snow stops falling.', rain: 'The rain stops.', storm: 'The thunderstorm passes.', sand: 'The sandstorm dies down.'}[B.wx.k] || ''); B.wx = null; }
    drawBoxes(); save();
    if (faintCheck(menu)) return; menu();
  }
  const who = side => side ? (B.kind === 'wild' ? `the ${B.legend ? 'legendary' : 'wild'} ${mbName(fo())}` : `${esc(B.op.name)}’s ${mbName(fo())}`) : `your ${mbName(me())}`;
  const Who = side => { const w = who(side); return w[0].toUpperCase() + w.slice(1); };
  // the other side picks from the moves it knows, like a player would, and answers at its own accuracy
  function foeChoose(again){
    const A = B.dust ? Math.max(.05, 1 - 2 * (1 - B.acc)) : B.acc; B.dust = 0;
    const f = fo(), st = stOf(f), max = mbStats(f).max, ms = stOf(me());
    if (st.dig === 1) return {kind: 'dig'};
    // a trainer sometimes switches out of a bad matchup
    if (!again && B.kind !== 'wild' && mbBestEff(me(), f) > 1 && !st.trap && !st.root && Math.random() < .3){ const k = B.foes.findIndex((x, j) => j !== B.fi && alive(x) && mbBestEff(me(), x) <= 1); if (k >= 0) return {kind: 'fswap', to: k}; }
    const ks = kit(f).filter(x => !lockOf(f, x, 1) && !(again && x.el === 'wind'));
    const pointless = fx => (fx.atkUp && st.atkUp) || (fx.guard && (st.guard || st.noGuard)) || (fx.tail && st.tail) || (fx.focus && B.focus[1] >= 2) || (fx.first && st.first) || (fx.root && st.root)
      || (fx.wx && B.wx && B.wx.k === fx.wx) || (fx.mist && B.side[1].mist) || (fx.spikes && B.side[0].spikes) || (fx.burn && !fx.onBurn && ms.burn) || (fx.curse && ms.curse) || (fx.soak && ms.soak) || (fx.chill && !fx.prio && ms.slow)
      || (fx.sleep && (ms.sleep || ms.skip)) || (fx.gaze && ms.gaze) || (fx.blind && ms.blind) || (fx.defUp && st.defUp) || (fx.sfield && st.sfield) || (fx.magnet && !ms.guard) || (fx.copy && !B.last[0]) || (fx.clear && !busy(st) && !busy(ms) && !B.wx)
      || (fx.limber && st.limber >= 3) || (fx.grumble && ms.grumble >= 3) || (fx.stare && ms.stare >= 3) || (fx.cry && st.cry) || (fx.sig && SIGNO[fx.sig] && SIGNO[fx.sig](st, ms, f, max)) || (fx.shake && !SHAKE.some(([k]) => k === 'smolder' ? st.smolder.length : st[k] > 0));
    const score = x => { const fx = x.fx; let w;
      if (x.el){ w = 1.6;
        if (x.el === 'spark') w = st.bank == null ? 1.4 : st.bank >= 32 ? 7 : .05;
        if (x.el === 'shadow') w = B.fstreak >= 3 ? 4 : .4;
        if (x.el === 'leaf' && st.seed) w = .05;
        if (x.el === 'rock' && (st.guard >= 2 || st.noGuard)) w = .05;
        if (x.el === 'fire' && ms.smolder.length >= 3) w = .05;
        const E2 = {backdraft: B.fmissN >= 3 ? 4 : .3, hoard: B.frightN >= 8 ? 4 : .6, bloom: f.hp < max * .55 ? 4 : .05, twin: f.hp < max * .7 ? 2.2 : 1, cling: st.cling ? .05 : 1.3, forecast: st.forecast ? .05 : 1,
          spring: st.spring ? .05 : 1, dread: ms.dread ? .05 : 1.3, ebb: B.flastOk === false ? 2.4 : f.hp < max * .6 ? 1.6 : .3, refreeze: B.fmissN ? 2 : 1.2, double: 1.4};
        if (x.el in E2) w = E2[x.el];
        return w; }
      if (x.k === 'sp') return 6;
      if (fx.heal || fx.team) return f.hp < max * .45 ? 5 : fx.team ? 2 : .05;
      if (x.k === 'util') return pointless(fx) ? .03 : 1.1;
      w = (2 + x.pw / 12) * mbEffOn(x.type, me()); if (x.k === 'quick') w *= .8; if (pointless(fx)) w *= .5; return w; };
    let m = ks[0], tot = ks.reduce((a, x) => a + score(x), 0), r = Math.random() * tot;
    for (const x of ks){ r -= score(x); if (r <= 0){ m = x; break; } }
    const hard = {quick: 1, main: .92, util: .88, sp: .8, el: .9}[m.k];
    const a = {kind: 'move', mv: m, ok: Math.random() < A * hard, crit: Math.random() < .06, fast: Math.random() < .35};
    // mind moves that ask more than one question
    if (m.el === 'fire' || m.el === 'rock'){ let n = 0; while (n < 3 && Math.random() < A) n++; a.n = n; a.ok = n > 0; }
    if (m.el === 'water'){ let n = 0; for (let j = 0; j < 3; j++) if (Math.random() < A) n++; a.n = n; a.ok = n > 0; }
    const roll = () => Math.random() < A;
    if (m.el === 'flash'){ const j = Math.floor(Math.random() * 3); a.pw = [15, 25, 40][j]; a.ok = Math.random() < A * [1, .92, .8][j]; }
    if (m.el === 'landfall'){ const want = 2 + Math.floor(Math.random() * 3); let n = 0; while (n < want){ if (roll()) n++; else { n = 0; break; } } a.n = n; a.ok = n > 0; }
    if (m.el === 'mosaic') a.q = a.ok ? (Math.random() < .6 ? 1 : .5) : 0;
    if (m.el === 'refreeze') a.re = B.fmissN ? 1 : 0;
    if (m.el === 'twin'){ a.h1 = roll(); a.h2 = roll(); a.ok = a.h1 || a.h2; }
    if (m.el === 'rush'){ let n = 0; while (n < 6 && roll()) n++; a.n = n; a.ok = n > 0; }
    if (m.el === 'vane') a.sure = A >= .75 || Math.random() < .3;
    if (m.el === 'ebb') a.prev = B.flastOk;
    if (m.el === 'wager') a.ok = roll() && roll();
    if (m.el === 'double' && !a.ok){ a.ok = roll(); a.half = a.ok ? 1 : 0; }
    return a;
  }
  // signature techniques that would do nothing right now
  const SIGNO = {tunnel: s => s.dig, fort: s => s.fort, stack: s => s.guard >= 3 || s.noGuard, nut: s => s.nut, wire: s => s.wire, cotton: s => s.guard || s.noGuard, ishell: s => s.shell,
    glide: (s, ms, f, max) => f.hp >= max * .8, chime: (s, ms, f, max) => f.hp >= max * .85 && !s.burn && !s.curse && !s.slow && !s.trap, screech: (s, ms) => ms.screech, web: (s, ms) => ms.trap,
    vigil: (s, ms) => ms.burn && ms.curse, soot: (s, ms) => ms.blind && ms.burn, spore: (s, ms) => ms.sleep, ink: (s, ms) => ms.blind && ms.curse, cdust: (s, ms) => ms.sleep, bulb: (s, ms) => ms.blind};
  // what Shake off throws back: the state's key and how it reads in a line
  const SHAKE = [['burn', 'burn'], ['smolder', 'smoldering burns'], ['curse', 'jinx'], ['slow', 'chill'], ['blind', 'smoke'], ['soak', 'soaking'], ['defDown', 'lowered defense'], ['stare', 'stare-down'], ['grumble', 'grumbles'], ['noGuard', 'magnetism'], ['gaze', 'dread'], ['dread', 'creeping dread'], ['trap', 'trap']];
  const busy = s => Object.keys(s).some(k => k !== 'skipWhy' && (Array.isArray(s[k]) ? s[k].length : s[k] != null && s[k] !== 0));
  // can a status land on this side (Mist veil keeps them off)
  const canStatus = side => !B.side[side].mist;
  const MOTE = side => S.querySelector(side ? '#mbFoe' : '#mbMine');
  const ground = side => side ? 262 : 372;
  // play a move's own animation and sounds; returns when it lands and ends
  function play(side, name, type, extra){
    const L = S.querySelector('#mbFx'); if (!L) return {hit: 300, end: 600};
    return mbAnim(L, name, {a: pos(side), b: pos(1 - side), ga: ground(side), gb: ground(1 - side), t: type, self: MOTE(side), foe: MOTE(1 - side), dir: side ? -1 : 1, U: S.querySelector('#mbFxU'), ...(extra || {})});
  }
  // one side acts; returns the line to show and how long the animation takes
  function act(side, a){
    const m = side ? fo() : me(), o = side ? me() : fo(), st = stOf(m), osd = 1 - side;
    if (a.kind === 'swapped') return {line: a.line, wait: 900};
    if (a.kind === 'item') return {line: a.line, wait: 700};
    if (a.kind === 'fswap'){ leaveFx(fo()); B.fi = a.to; sendOut(1); gsPlay('whoosh'); return {line: `${esc(B.op.name)} calls back their monster and sends out <b>${esc(mbName(fo()))}</b>!${spikeIn(1)}`, wait: 1200}; }
    B.freshNow = st.fresh ? 1 : 0; st.fresh = 0;
    if (a.kind === 'dig' || (st.dig === 1 && a.kind === 'move')){ st.dig = 0; const lb = mbMove('Lava burst');
      return strike(side, lb, side ? {...a, kind: 'move', mv: lb, ok: true, crit: false, fast: false} : {...a, kind: 'move', mv: lb, res: {ok: true, fast: false, quality: 1}}, {}, `${Who(side)} bursts up out of the ground! `); }
    if (st.sleep){ st.sleep--; return {line: st.sleep ? `${Who(side)} is fast asleep.` : `${Who(side)} sleeps through its turn, then wakes up.`, wait: 900}; }
    if (st.skip){ st.skip--; return {line: `${Who(side)} is ${st.skipWhy === 'frozen' ? 'frozen solid' : 'stunned'} and can’t move!`, wait: 900}; }
    if (a.kind === 'stunned') return {line: '', wait: 300};
    let mv = a.mv, ok = side ? a.ok : a.res.ok, pre = '';
    if (side){ B.fstreak = ok ? (B.fstreak || 0) + (mv.fx.bump ? 2 : 1) : st.cry ? B.fstreak || 0 : 0; foeAnswered(ok, st.cry); }
    // a stored Wellspring: a wrong answer still lands at full power
    if (!ok && st.spring && !mv.el){ st.spring = 0; ok = true; pre = `The wellspring carries ${side ? 'its' : 'your'} miss through! `; a = side ? {...a, ok: true} : {...a, res: {...a.res, ok: true, quality: 1, fast: false}}; }
    if (!side && !ok && mv.pw && !mv.el && hold(m, 'scarf') && !B.scarfUsed){ B.scarfUsed = 1; ok = true; pre += 'Your soft scarf catches the miss: it lands at half power. '; a = {...a, res: {...a.res, ok: true, quality: .5, fast: false}}; }
    if (mv.name !== 'Arc lash') st.arc = 0;
    // a Static bank lets out half on a miss, so it doesn't fizzle
    if (!ok) st.arc = 0;
    if (!ok && !side && trait(m, 'rekindle')) B.rk = 1;
    if (!ok && !side && trait(m, 'calm') && alive(m) && canHeal(m)){ const mx = mbStats(m).max, h = Math.min(mx - m.hp, Math.max(1, Math.round(mx * .03))); if (h > 0){ m.hp += h; pre += `Calm: it steadies itself and heals ${h}. `; } }
    if (!ok && !(mv.el === 'spark' && st.bank != null) && !(mv.el === 'vane' && (side ? a.sure : a.res.sure))) return {line: pre + (side ? `${Who(side)} tries <b>${esc(mv.name)}</b>, but it misses.` : `Your <b>${esc(mv.name)}</b> fizzles.`), wait: 800};
    // smoke and frost make the other side slip
    if (side && (st.slow || st.blind)){ const why = st.blind ? 'loses you in the smoke' : 'slips on the frost'; if (st.blind) st.blind--; else st.slow--; if (Math.random() < .35) return {line: `${Who(side)} ${why} and misses!`, wait: 900}; }
    if (mv.pw && B.wx && B.wx.k === 'sand' && B.wx.by !== side && !mbTypes(m).some(x => x === 'rock' || x === 'wind') && Math.random() < .15) return {line: `${Who(side)} loses sight of ${who(osd)} in the sand and misses!`, wait: 900};
    if (mv.pw && st.staticM){ st.staticM = 0; if (Math.random() < .3) return {line: `Static crackles through ${who(side)}, and its <b>${esc(mv.name)}</b> goes wide!`, wait: 900}; }
    if (side && mv.pw && trait(o, 'feet') && Math.random() < .1) return {line: `Quick feet! ${Who(osd)} side-steps the <b>${esc(mv.name)}</b>.`, wait: 900};
    if (!side && mv.pw && stOf(o).forecast && Math.random() < .25) return {line: `${Who(1)} saw your <b>${esc(mv.name)}</b> coming and dodges it!`, wait: 900};
    if (side) B.focus[1] = mv.focus ? 0 : Math.min(3, B.focus[1] + 1);
    if (side && st.bank != null && mv.el !== 'spark' && st.bank < 48) st.bank = Math.min(48, st.bank + 8);
    // Mirror trick: their last move, as yours
    if (mv.fx.copy){ const ln = B.last[osd], cm = ln && mbMove(ln);
      if (!cm || cm.el || cm.fx.copy){ play(side, mv.name, mv.type); return {line: `${Who(side)} tries <b>${esc(mv.name)}</b>, but there’s nothing to copy.`, wait: 1000}; }
      pre = `${Who(side)} copies <b>${esc(cm.name)}</b>! `; mv = cm; a = {...a, mv: cm, res: {ok: true, fast: false}}; }
    B.last[side] = mv.name;
    if (mv.el) return elAct(side, mv, a, pre);
    if (!mv.pw) return util(side, mv, a, pre);
    return strike(side, mv, a, {}, pre);
  }
  // a technique: no damage, an effect instead
  function util(side, mv, a, pre){
    const m = side ? fo() : me(), o = side ? me() : fo(), st = stOf(m), ost = stOf(o), osd = 1 - side, fx = mv.fx, max = mbStats(m).max;
    const r = play(side, mv.name, mv.type, {}), done = s => ({line: `${pre}${Who(side)} uses <b>${esc(mv.name)}</b>. ${s}`, wait: Math.max(1000, r.end + 400)});
    const onThem = (s, f) => { if (!canStatus(osd)) return done(`The mist around ${who(osd)} keeps it off.`); f(); return done(s); };
    if (fx.sig){ const r2 = sigUtil(side, mv, a, done, onThem); if (r2) return r2; }
    if (fx.limber){ if (st.limber >= 3) return done('It’s as limber as it gets: its attacks stay 45% stronger.'); st.limber++; return done(`Its attacks are ${st.limber * 15}% stronger while it stays in.`); }
    if (fx.cry){ st.cry = fx.cry + 1; return done(side ? 'For 3 turns, its misses won’t break its streak.' : 'For 3 turns, a wrong answer won’t break your streak.'); }
    if (fx.grumble || fx.stare){ const k = fx.grumble ? 'grumble' : 'stare', what = fx.grumble ? 'attacks are' : 'defense is';
      if (ost[k] >= 3) return done(`${Who(osd)}’s ${what} already as low as this goes.`);
      return onThem(`${Who(osd)}’s ${what} ${(ost[k] + 1) * 15}% ${fx.grumble ? 'weaker' : 'lower'} while it stays in.`, () => ost[k]++); }
    if (fx.shake){ const got = SHAKE.filter(([k]) => k === 'smolder' ? st.smolder.length : st[k] > 0);
      if (!got.length) return done('It shakes, but it has nothing to shake off.');
      const pass = canStatus(osd), names = got.map(x => x[1]);
      got.forEach(([k]) => { if (pass){ if (k === 'smolder') ost.smolder = ost.smolder.concat(st.smolder).slice(-3); else if (k === 'grumble' || k === 'stare') ost[k] = Math.min(3, ost[k] + st[k]); else ost[k] = Math.max(ost[k], st[k]); if (k === 'trap'){ ost.trapD = st.trapD; ost.coil = 0; } }
        if (k === 'smolder') st.smolder = []; else st[k] = 0; if (k === 'trap'){ st.trapD = 0; st.coil = 0; } });
      const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0];
      return done(pass ? `It shakes off its ${list}, and ${names.length > 1 ? 'they land' : 'it lands'} on ${who(osd)}!` : `It shakes off its ${list}, but the mist around ${who(osd)} keeps ${names.length > 1 ? 'them' : 'it'} away.`); }
    if (fx.atkUp){ st.atkUp = fx.atkUp; return done('Its next 2 attacks hit 50% harder.'); }
    if (fx.guard){ if (st.noGuard) return done('But it’s magnetized and can’t put up a guard!'); st.guard = Math.max(st.guard, fx.guard); if (fx.farmor) st.farmor = fx.farmor + 1; return done(fx.farmor ? 'Frost armor: it takes half damage from the next 2 hits, and attackers get chilled.' : 'A stone wall rises: half damage from the next 2 hits.'); }
    if (fx.defUp){ st.defUp = 1; return done('Its defense is up for the rest of the battle.'); }
    if (fx.spikes){ B.side[osd].spikes = 1; return done(`Spikes cover the ground on ${side ? 'your' : 'their'} side.`); }
    if (fx.heal){ if (!canHeal(m)) return done('But its searing burn won’t let it heal.'); const h = Math.min(max - m.hp, Math.round(max * fx.heal * (side ? 1 : (a.res.quality || 1)))); m.hp += h; return done(`It heals ${h}.`); }
    if (fx.focus){ B.focus[side] = Math.min(3, B.focus[side] + fx.focus); return done('Focus +2!'); }
    if (fx.tail){ st.tail = fx.tail; return done(side ? 'Its next 2 hits will be critical hits.' : 'Your next 2 right answers are critical hits.'); }
    if (fx.first){ st.first = fx.first + 1; return done('It moves first for the next 3 turns.'); }
    if (fx.clear){ [m, o].forEach(x => { delete B.st[x.id]; }); B.wx = null; B.side = [{mist: 0, spikes: 0}, {mist: 0, spikes: 0}]; return done('The wind blows every status and boost away, on both sides.'); }
    if (fx.wx){ B.wx = {k: fx.wx, n: 5}; return done(fx.wx === 'snow' ? 'Snow starts to fall: Ice moves hit 20% harder for 5 turns.' : 'Rain pours down: Water moves hit 20% harder for 5 turns.'); }
    if (fx.mist){ B.side[side].mist = fx.mist + 1; return done(`A mist settles over ${side ? 'their' : 'your'} side: no statuses for 3 turns.`); }
    if (fx.root){ st.root = 1; return done('It puts down roots: it heals 8% each turn, but can’t switch out.'); }
    if (fx.sfield){ st.sfield = fx.sfield + 1; return done('A static field hums around it: strikes against it may stun the attacker.'); }
    if (fx.magnet){ const had = ost.guard; ost.guard = 0; ost.noGuard = fx.magnet + 1; return done(`${had ? 'Its wall breaks apart! ' : ''}${Who(osd)} can’t put up a guard for 2 turns.`); }
    if (fx.chill) return onThem(`${Who(osd)} is chilled${osd ? ' and may slip' : ': no critical hits for a while'}.`, () => ost.slow = fx.chill);
    if (fx.blind) return onThem(`Smoke fills the air around ${who(osd)}${osd ? ': its next 2 moves may miss' : ': no critical hits for a while'}.`, () => ost.blind = fx.blind);
    if (fx.burn) return onThem(`${Who(osd)} is burning!`, () => ost.burn = fx.burn);
    if (fx.sleep){ if (ost.sleep) return done(`${Who(osd)} is already asleep.`); return onThem(`${Who(osd)} falls asleep!`, () => ost.sleep = fx.sleep); }
    if (fx.soak) return onThem(`${Who(osd)} is soaked: its attacks are a third weaker for 2 turns.`, () => ost.soak = fx.soak);
    if (fx.curse) return onThem(`${Who(osd)} is jinxed.`, () => ost.curse = fx.curse);
    if (fx.gaze) return onThem(`${Who(osd)} is gripped by dread: no techniques for 2 turns.`, () => ost.gaze = fx.gaze + 1);
    return done('');
  }
  // the roster's signature techniques
  function sigUtil(side, mv, a, done, onThem){
    const m = side ? fo() : me(), o = side ? me() : fo(), st = stOf(m), ost = stOf(o), osd = 1 - side, fx = mv.fx, max = mbStats(m).max, k = fx.sig;
    const wall = n => { if (st.noGuard) return false; st.guard = Math.max(st.guard, n); return true; };
    if (['vigil', 'soot', 'spore', 'ink', 'cdust'].includes(k)){ if (!canStatus(osd)) return done(`The mist around ${who(osd)} keeps it off.`); const got = [];
      if (fx.burn){ ost.burn = Math.max(ost.burn, fx.burn); got.push('burning'); }
      if (fx.curse){ ost.curse = Math.max(ost.curse, fx.curse); got.push('jinxed'); }
      if (fx.blind){ ost.blind = Math.max(ost.blind, fx.blind); got.push(osd ? 'lost in the dark, so its next moves may miss' : 'lost in the dark, so no critical hits for a while'); }
      if (fx.sleep && !ost.sleep){ ost.sleep = fx.sleep; got.push('fast asleep'); }
      if (fx.chill){ ost.slow = Math.max(ost.slow, fx.chill); got.push('chilled'); }
      return done(`${Who(osd)} is ${andList(got)}.`); }
    if (k === 'tunnel'){ st.dig = 2; return done('It tunnels into the ground: it can’t be hit until it bursts back up next turn.'); }
    if (k === 'fort'){ st.fort = 4; return done('A mossy fortress rises: every hit on it does half damage for 3 turns, and it heals 8% a turn.'); }
    if (k === 'stack'){ if (!wall(Math.min(3, st.guard + 1))) return done('But it’s magnetized and the stones won’t stay up!'); return done(`One more stone balances on the stack: half damage from the next ${st.guard} hit${st.guard > 1 ? 's' : ''}.`); }
    if (k === 'cotton'){ if (!wall(fx.guard)) return done('But it’s magnetized and the cotton won’t gather!'); return done('Soft cotton piles up around it: half damage from the next 3 hits.'); }
    if (k === 'ishell'){ if (!wall(fx.guard)) return done('But it’s magnetized and the shell won’t close!'); st.shell = 1; return done('The sea rises into an island shell: half damage from the next 3 hits, and it heals 10% a turn while the shell holds.'); }
    if (k === 'nut'){ st.nut = 1; return done('It buries an acorn: the next hit that would knock it out leaves it standing, and it eats the acorn.'); }
    if (k === 'wire'){ st.wire = 4; return done('A live wire coils around it: for 3 turns, whoever strikes it may be stunned.'); }
    if (k === 'bulb') return onThem(`A blinding flash! ${Who(osd)} can’t see straight, and ${side ? 'its' : 'your'} Focus fills by 1.`, () => { ost.blind = Math.max(ost.blind, fx.blind); B.focus[side] = Math.min(3, B.focus[side] + 1); });
    if (k === 'glide'){ st.fly = 1; return done('It rises high on the wind: nothing can reach it this turn, and it heals when it lands.'); }
    if (k === 'decree'){ B.wx = {k: 'snow', n: 5, by: side, decree: 1}; return done(`By the emperor’s word, snow falls for 5 turns: Ice moves hit 20% harder, and ${side ? 'your' : 'their'} monsters that aren’t Ice lose 5% a turn.`); }
    if (k === 'storm'){ B.wx = {k: 'storm', n: 5, by: side}; return done('Storm clouds roll in for 5 turns: Spark moves hit 20% harder, and any hit may stun.'); }
    if (k === 'sand'){ B.wx = {k: 'sand', n: 5, by: side}; return done(`A sandstorm blows for 5 turns: ${side ? 'your' : 'their'} monsters that aren’t Rock or Wind lose 6% a turn and may miss.`); }
    if (k === 'bless'){ B.wx = {k: 'rain', n: 5, by: side, bless: 1}; return done(`A blessed rain falls for 5 turns: Water moves hit 20% harder, and ${side ? 'their' : 'your'} side heals 6% a turn.`); }
    if (k === 'chime'){ const list = (side ? B.foes : team()).filter(alive);
      list.forEach(x => { const s2 = stOf(x); ['burn', 'curse', 'slow', 'blind', 'soak', 'sleep', 'skip', 'trap', 'trapD', 'coil', 'defDown', 'gaze', 'dread', 'screech', 'sear', 'grumble', 'stare', 'noGuard'].forEach(q => s2[q] = 0); s2.smolder = []; });
      const h = canHeal(m) ? Math.min(max - m.hp, Math.round(max * .15)) : 0; m.hp += h;
      return done(`The chime rings out and clears every status on ${side ? 'their' : 'your'} team${h ? `. It heals ${h}` : ''}.`); }
    if (k === 'screech'){ if (ost.screech) return done(`${Who(osd)}’s ears are still ringing.`); return onThem(`${Who(osd)}’s ears ring: no techniques or specials for 2 turns.`, () => ost.screech = 3); }
    if (k === 'web'){ if (ost.trap) return done(`${Who(osd)} is already caught.`);
      return onThem(`A web snares ${who(osd)}: it’s trapped and slowed, and the web stays for anyone who switches in.`, () => { ost.trap = fx.trap; ost.trapD = .05; ost.coil = 0; ost.slow = Math.max(ost.slow, 2); B.side[osd].web = 1; }); }
    return null;
  }
  // the mind moves, once answered
  function elAct(side, mv, a, pre){
    const m = side ? fo() : me(), o = side ? me() : fo(), st = stOf(m), ost = stOf(o), osd = 1 - side, n = side ? a.n : (a.res && a.res.n), use = `${pre}${Who(side)} uses <b>${esc(mv.name)}</b>`;
    if (mv.el === 'fire'){ const r = play(side, mv.name, mv.type, {n});
      if (!canStatus(osd)) return {line: `${use}, but the mist keeps the embers off.`, wait: Math.max(1100, r.end + 300)};
      for (let j = 0; j < n; j++) ost.smolder.push(3); ost.smolder = ost.smolder.slice(-3);
      return {line: `${use}! ${n} burn stack${n > 1 ? 's' : ''} settle on ${who(osd)}: ${ost.smolder.length * 4}% a turn for 3 turns.`, wait: Math.max(1200, r.end + 400)}; }
    if (mv.el === 'rock'){ const r = play(side, mv.name, mv.type, {n});
      if (st.noGuard) return {line: `${use}, but it’s magnetized and the stones won’t hold.`, wait: 1100};
      st.guard = Math.min(3, st.guard + n); return {line: `${use}! ${n} stone layer${n > 1 ? 's' : ''} go up: each halves one hit (${st.guard} now).`, wait: Math.max(1200, r.end + 400)}; }
    if (mv.el === 'leaf'){ const r = play(side, mv.name, mv.type); st.seed = 6;
      return {line: `${use}! Seeds take root: for 5 turns, ${side ? 'each of its right answers' : 'every right answer you give'} heals it 6%.`, wait: Math.max(1200, r.end + 300)}; }
    if (mv.el === 'spark'){
      if (st.bank == null){ const r = play(side, mv.name, mv.type, {n: 8}); st.bank = 0; return {line: `${use}! A static bank opens: every right answer from now adds 8 power.`, wait: Math.max(1000, r.end + 300)}; }
      const ok = side ? a.ok : a.res.ok, pw = ok ? st.bank : Math.floor(st.bank / 2); st.bank = null;
      if (!pw) return {line: `${use}, but the bank is empty.`, wait: 900};
      return strike(side, {...mv, pw, fx: {}}, {...a, res: a.res && {...a.res, ok: true}}, {bigAn: 'bolt', note: ok ? '' : ' Only half gets out.'}, pre); }
    if (ELX.has(mv.el)) return elAct2(side, mv, a, pre);
    if (mv.el === 'ice') return strike(side, mv, a, {freezeEl: 1}, pre);
    if (mv.el === 'wind') return strike(side, mv, a, {wind: 1}, pre);
    if (mv.el === 'water') return strike(side, {...mv, pw: 12 * n}, a, {wash: n === 3}, pre);
    if (mv.el === 'shadow'){ const s = side ? B.fstreak : B.streak, pw = Math.min(40, 8 * Math.min(5, s)); if (side) B.fstreak = 0; else B.streak = 0;
      return strike(side, {...mv, pw, fx: {drain: 1}}, a, {note: ` It spends a streak of ${s}.`}, pre); }
    return {line: use + '.', wait: 900};
  }
  function elAct2(side, mv, a, pre){
    const m = side ? fo() : me(), o = side ? me() : fo(), st = stOf(m), ost = stOf(o), osd = 1 - side, R2 = side ? a : (a.res || {}), use = `${pre}${Who(side)} uses <b>${esc(mv.name)}</b>`;
    const hit = (pw, fx, ex) => strike(side, {...mv, pw, fx: fx || {}}, a, ex || {}, pre);
    const solo = (s, o2) => { const r = play(side, mv.name, mv.type, o2); return {line: `${use}! ${s}`, wait: Math.max(1150, r.end + 350)}; };
    const healBy = f => { if (!canHeal(m)) return 0; const mx = mbStats(m).max, h = Math.max(0, Math.min(mx - m.hp, Math.round(mx * f))); m.hp += h; return h; };
    const t = mv.el;
    if (t === 'flash') return hit(R2.pw || 25);
    if (t === 'backdraft'){ const c = side ? B.fmissN : B.missN, pw = Math.min(40, 8 * c);
      if (!pw) return solo('But there are no misses to burn, so the flames die down.');
      if (side) B.fmissN = 0; else B.missN = 0;
      return hit(pw, {}, {note: ` It burns ${c} missed question${c > 1 ? 's' : ''} for fuel.`}); }
    if (t === 'landfall') return hit(10 * (R2.n || 1), {}, {note: ` ${R2.n > 1 ? `${R2.n} layers of rock come` : 'A layer of rock comes'} down.`});
    if (t === 'mosaic'){ const q = side ? a.q : R2.plain ? 1 : R2.quality == null ? 1 : R2.quality, pw = R2.plain ? 24 : Math.max(12, Math.round(36 * q));
      return strike(side, {...mv, pw, fx: {}}, side ? a : {...a, res: {...a.res, quality: 1}}, {note: q < 1 ? ' Some pieces were out of place.' : ''}, pre); }
    if (t === 'refreeze') return R2.re ? hit(30, {chill: 2}, {note: ' The old mistake freezes over.'}) : hit(18);
    if (t === 'hoard'){ const c = side ? B.frightN : B.rightN; return hit(Math.min(45, Math.max(3, 3 * c)), {}, {note: ` ${c} right answer${c === 1 ? '' : 's'} hoarded.`}); }
    if (t === 'bloom'){ const acc = side ? (B.faskN ? B.frightN / B.faskN : B.acc) : (B.askN ? B.rightN / B.askN : 1), h = healBy(.5 * acc);
      return solo(`${h ? `It heals ${h}` : 'It’s already at full health'}, with ${Math.round(acc * 100)}% right this battle.`); }
    if (t === 'twin'){ const both = R2.h1 && R2.h2, h = R2.h1 ? healBy(both ? .225 : .15) : 0;
      if (!R2.h2) return solo(h ? `It heals ${h}.` : 'It’s already at full health.', {style: 'heal'});
      return hit(both ? 30 : 20, {}, {note: `${h ? ` It heals ${h} first.` : ''}${both ? ' Both bloom 50% stronger!' : ''}`}); }
    if (t === 'rush') return hit(6 * (R2.n || 1), {}, {note: ` ${R2.n || 1} right in 10 seconds.`});
    if (t === 'cling'){ st.cling = 4; return solo(`Static clings to ${who(osd)}: for 3 turns, ${side ? 'each of its right answers zaps you' : 'every right answer you give zaps them'} for 5% of ${side ? 'your' : 'their'} health.`); }
    if (t === 'forecast'){ st.forecast = 4;
      return solo(side ? 'It reads the sky: for 3 turns, it may see your attacks coming and dodge them.' : 'The sky clears: for 3 turns you see their next move before you choose yours.'); }
    if (t === 'vane'){ const sure = R2.sure, ok = side ? a.ok : a.res.ok;
      if (sure && !ok){ const A = mbStats(m), d = Math.max(1, Math.round(22 * (.55 + .45 * A.atk / A.def) * (1 + m.lv * .06) * (.9 + Math.random() * .2)));
        m.hp -= d; const r = play(side, mv.name, mv.type, {b: pos(side), gb: ground(side), foe: MOTE(side)}); fxHit(side, d, false, 1, mv.type, r.hit, true);
        return {line: `${use}, sure of the answer, but it was wrong: the wind turns and hits ${who(side)} (−${d}).`, wait: Math.max(1200, r.end + 550)}; }
      return hit(sure ? 44 : 22, {}, {note: sure ? ' Sure, and right: twice as hard!' : ''}); }
    if (t === 'ebb'){ if (R2.prev === false) return hit(30, {}, {note: ' The tide rides back in on the miss.'});
      const h = healBy(.25); return solo(h ? `The tide flows back and heals it ${h}.` : 'The tide flows back, but it’s already at full health.', {style: 'heal'}); }
    if (t === 'spring'){ st.spring = 1; return solo(`A spring wells up: ${side ? 'its' : 'your'} next wrong answer on any move still lands at full power.`); }
    if (t === 'wager') return hit(36, {}, {note: ' The wager pays off!'});
    if (t === 'double') return R2.half ? hit(10, {}, {note: ' A double take: the second try lands at half power.'}) : hit(20);
    if (t === 'dread'){ if (!canStatus(osd)){ play(side, mv.name, mv.type); return {line: `${use}, but the mist keeps the dread away.`, wait: 1100}; }
      ost.dread = 1; return solo(`A creeping dread takes hold of ${who(osd)}: it hurts more each turn while ${side ? 'its' : 'your'} streak lasts.`); }
    return {line: use + '.', wait: 900};
  }
  // an attack: damage, then whatever else the move does
  function strike(side, mv, a, ex, pre){
    const m = side ? fo() : me(), o = side ? me() : fo(), st = stOf(m), ost = stOf(o), osd = 1 - side, fx = mv.fx, A = mbStats(m), D = mbStats(o);
    const eff = mbEffOn(mv.type, o), res = side ? null : a.res, user = Who(side);
    // underground or up in the air: nothing reaches it
    if (ost.dig || ost.fly){ play(side, mv.name, mv.type, {n: fx.hits || 1}); if (ost.dig === 2) ost.dig = 1;
      return {line: `${pre}${Who(side)} uses <b>${esc(mv.name)}</b>, but ${who(osd)} is ${ost.dig ? 'underground' : 'up in the air'} and it can’t reach!`, wait: 1100}; }
    let crit = side ? (a.crit || st.tail > 0 || (fx.hiCrit && Math.random() < .2) || (fx.critOk && Math.random() < .5)) : ((res.fast || st.tail > 0 || fx.critOk || (fx.hiCrit && Math.random() < .3)) && !st.slow && !st.blind);
    if (fx.dark && tier() >= 2) crit = true;
    // Leaf blade and Lance charge: a first-try right answer is always a critical hit
    if (fx.firstCrit && (side ? Math.random() < .5 : res.ok && !B.glassCut && (res.quality == null || res.quality >= 1))) crit = true;   // Moonlit ambush under the dark skies of the volcano and the peak
    let oc = '';
    if (!side && trait(m, 'clock') && !B.ocUsed){ B.ocUsed = 1; if (!crit){ crit = true; oc = ' Overclock makes it a critical hit!'; } }
    if (st.tail && crit) st.tail--;
    if (!side && (st.slow || st.blind)){ if (st.blind) st.blind--; else st.slow--; }
    const atk = fx.defPow ? A.def * (st.defUp ? 1.5 : 1) * 1.15 : A.atk, def = D.def * (ost.defUp ? 1.5 : 1) * (ost.defDown ? .67 : 1) * (1 - .15 * ost.stare);
    let pw = mv.pw + (mv.k === 'sp' && m.evo ? 6 : 0) + (fx.ramp ? Math.min(5, st.arc) * fx.ramp : 0);
    // Stampede: the rest of the team runs with it; Haymaker: the longer the battle, the bigger the swing
    const herd = fx.stamp ? (side ? B.foes : team()).filter(x => x !== m && alive(x)).length : 0;
    pw += herd * (fx.stamp || 0) + (fx.hay ? Math.min(15, fx.hay * B.turn) : 0);
    if (fx.hpPow) pw *= .4 + .6 * Math.max(0, m.hp) / A.max;
    let n = pw * (.55 + .45 * atk / def) * (1 + m.lv * .06) * 1.02 * eff, boost = '';
    if (reg().boost === mv.type) n *= 1.2;
    if (B.wx && ((B.wx.k === 'snow' && mv.type === 'ice') || (B.wx.k === 'rain' && mv.type === 'water'))){ n *= 1.2; boost += B.wx.k === 'snow' ? ' (snow +20%)' : ' (rain +20%)'; }
    if (fx.grit && m.hp / A.max < o.hp / D.max){ n *= 1.5; boost += ' (grit +50%)'; }
    if (st.limber) n *= 1 + .15 * st.limber;
    if (st.grumble) n *= 1 - .15 * st.grumble;
    const skull = crit && trait(o, 'skull');
    if (crit && !skull) n *= 1.5;
    if (B.wx && B.wx.k === 'storm' && mv.type === 'spark'){ n *= 1.2; boost += ' (storm +20%)'; }
    if (fx.avenge && B.hitT[side] === B.turn){ n *= 1.5; boost += ' (avalanche +50%)'; }
    if (fx.onSoak && ost.soak){ n *= 2; boost += ' (soaked ×2)'; }
    if (fx.fresh && B.freshNow){ n *= 2; boost += ' (surprise ×2)'; }
    if (!side && B.rk){ B.rk = 0; n *= 1.2; boost += ' (rekindled +20%)'; }
    if (!side && trait(m, 'sneak') && o.hp >= D.max){ n *= 1.2; boost += ' (sneak +20%)'; }
    if (st.atkUp){ n *= 1.5; st.atkUp--; }
    if (st.soak){ n *= .67; st.soak--; }
    if (fx.onBurn && (ost.burn || ost.smolder.length)){ n *= 1.5; boost += ' (on the burn +50%)'; }
    if (fx.night && (ost.sleep || ost.skip || ost.curse)){ n *= 2; boost += ' (nightmare ×2)'; }
    if (res && res.quality != null && res.quality < 1) n *= Math.max(.5, res.quality);
    if (!side && B.streak >= 2){ const c = Math.min(streakCap() * 5, B.streak * (trait(m, 'hot') ? 10 : 5)); n *= 1 + c / 100; boost += ` (${trait(m, 'hot') ? 'hot ' : ''}streak +${c}%)`; }
    if (!side && trait(m, 'adapt') && B.prevF && B.curF && B.curF !== B.prevF){ n *= 1.1; boost += ' (adaptable +10%)'; }
    if (!side && hold(m, 'crest') && mbTypes(m).includes(mv.type)){ n *= 1.15; boost += ' (crest +15%)'; }
    if (!side && hold(m, 'badge') && m.badgeF && ((res && res.fmt) || mv.fmt) === m.badgeF){ n *= 1.2; boost += ' (badge +20%)'; }
    if (!side && B.jnNow){ n *= 1 + .1 * B.jnNow; boost += ` (journal +${B.jnNow * 10}%)`; B.jnNow = 0; }
    if (!side && res && res.review){ n *= 1.5; boost += ' (review +50%)'; }
    if (!side && B.glassCut){ n *= .75; boost += ' (narrowed −25%)'; B.glassCut = 0; }
    if (side && hold(o, 'hide') && eff > 1){ n *= .8; boost += ' (thick hide −20%)'; }
    if (fx.ramp) st.arc++;
    let note = (ex.note || '') + oc + (skull ? ` ${Who(osd)}’s thick skull takes the critical hit like any other.` : '');
    const breaks = fx.pierce || fx.wreck;
    if (breaks && ost.guard){ ost.guard = 0; note += ' It smashes through the wall!'; }
    if (breaks && ost.fort){ ost.fort = 0; note += ' The fortress crumbles!'; }
    const hits = (fx.hits || 1) + (!side && mv.k === 'quick' && trait(m, 'tail') ? 1 : 0), parts = [];
    for (let h = 0; h < hits; h++){ let d = n;
      if (ost.guard && !breaks && !fx.unguard){ d *= .5; ost.guard--; if (!note.includes('wall')) note += ' The wall takes half.'; }
      if (ost.fort && !breaks && !fx.unguard){ d *= .5; if (!note.includes('fortress')) note += ' The fortress takes half.'; }
      parts.push(Math.max(1, Math.round(d * (.9 + Math.random() * .2)))); }
    const tot = parts.reduce((x, y) => x + y, 0);
    // Cyclone blows them out first, and the hit lands on whoever comes in
    let blown = '';
    if (fx.blow && mv.k === 'sp') blown = blowOut(osd);
    const tgt = side ? me() : fo(), tst = stOf(tgt), full = tgt.hp >= mbStats(tgt).max;
    tgt.hp -= tot;
    if (side && tgt.hp <= 0 && full && trait(tgt, 'sturdy') && !B.sturdyUsed){ B.sturdyUsed = 1; tgt.hp = 1; note += ` Sturdy keeps your ${esc(mbName(tgt))} standing at 1 HP!`; }
    if (tgt.hp <= 0 && tst.nut){ tst.nut = 0; const tm = mbStats(tgt).max, h = canHeal(tgt) ? Math.round(tm * .25) : 0; tgt.hp = 1 + h; note += ` ${Who(osd)} hangs on and eats its stored acorn (+${h}).`; }
    else if (tgt.hp <= 0 && B.rise[tgt.id] === 1){ B.rise[tgt.id] = 2; tgt.hp = Math.round(mbStats(tgt).max / 2); note += ` ${Who(osd)} rises again like the sun, at half health!`; }
    if (tot > 0) B.hitT[osd] = B.turn;
    if (tst.sleep){ tst.sleep = 0; note += ` ${Who(osd)} wakes up!`; }
    // the show: its own animation, then the damage where it lands
    const r = play(side, mv.name, mv.type, {n: hits, herd, ...(ex.bigAn ? {style: ex.bigAn, o: {big: 1}} : {})});
    const beats = r.beats && r.beats.length === hits ? r.beats : parts.map((_, h) => r.hit + h * 200);
    parts.forEach((d, h) => fxHit(osd, h === parts.length - 1 ? tot : d, crit && h === parts.length - 1, eff, mv.type, beats[h], h === parts.length - 1));
    let after = '';
    const st2 = (s, f) => { if (!alive(tgt)) return; if (!canStatus(osd)){ if (!after.includes('mist')) after += ' The mist keeps statuses off.'; return; } f(); after += s; };
    if (fx.burnC && Math.random() < fx.burnC) st2(' It’s burning!', () => tst.burn = 3);
    if (fx.burn) st2(' It’s burning!', () => tst.burn = fx.burn);
    if (fx.stunC && Math.random() < fx.stunC) st2(' It’s stunned!', () => { tst.skip = 1; tst.skipWhy = 'stunned'; });
    if (fx.stun) st2(' It’s stunned!', () => { tst.skip = 1; tst.skipWhy = 'stunned'; });
    if (fx.stunEach && parts.some(() => Math.random() < fx.stunEach)) st2(' A quill leaves it stunned!', () => { tst.skip = 1; tst.skipWhy = 'stunned'; });
    if (fx.freezeC && Math.random() < fx.freezeC) st2(' It’s frozen solid!', () => { tst.skip = 1; tst.skipWhy = 'frozen'; });
    if (fx.freeze) st2(' It’s frozen solid!', () => { tst.skip = 1; tst.skipWhy = 'frozen'; });
    if (fx.zero){ if (tst.slow) st2(' The cold locks it in ice for 2 turns!', () => { tst.skip = 2; tst.skipWhy = 'frozen'; tst.slow = 0; }); else st2(' It’s chilled to the bone.', () => tst.slow = 2); }
    if (ex.freezeEl){ const fast = side ? a.fast : res.fast; st2(fast ? ' Frozen solid for 2 turns!' : ' Frozen solid!', () => { tst.skip = fast ? 2 : 1; tst.skipWhy = 'frozen'; }); }
    if (fx.chillC && Math.random() < fx.chillC) st2(' It’s chilled.', () => tst.slow = 2);
    if (fx.chill) st2(' It’s chilled.', () => tst.slow = fx.chill);
    if (fx.soakC && Math.random() < fx.soakC) st2(' It’s soaked!', () => tst.soak = 2);
    if (fx.defDown) st2(' Its defense drops!', () => tst.defDown = fx.defDown + 1);
    if (fx.curse) st2(fx.curse > 9 ? ' It’s jinxed for the rest of the battle!' : ' It’s jinxed!', () => tst.curse = fx.curse);
    if (fx.sear) st2(' It can’t heal while it burns.', () => tst.sear = 1);
    if (fx.chillEach && parts.some(() => Math.random() < fx.chillEach)) st2(' A snowflake leaves it chilled.', () => tst.slow = 2);
    if (B.wx && B.wx.k === 'storm' && !tst.skip && Math.random() < .15) st2(' Lightning from the storm stuns it!', () => { tst.skip = 1; tst.skipWhy = 'stunned'; });
    if (!side && res && res.fast && trait(m, 'bite') && Math.random() < .25) st2(' Frostbite chills it!', () => tst.slow = 2);
    if (fx.cbreath){ if (mbTypes(tgt).includes('ice')) st2(' The crystal cracks its icy armor: its defense drops for the battle!', () => tst.defDown = 99); else st2(' It’s sealed in crystal!', () => { tst.skip = 1; tst.skipWhy = 'frozen'; }); }
    if (fx.eclipse) st2(' The eclipse takes its next turn and all of its Focus!', () => { tst.skip = 1; tst.skipWhy = 'stunned'; B.focus[osd] = 0; });
    if (fx.trap && !tst.trap) st2(fx.coil ? ' It’s caught in a coil!' : ' It’s trapped!', () => { tst.trap = fx.trap; tst.trapD = fx.trapD || 0; tst.coil = fx.coil || 0; });
    if ((ex.wash || fx.wash) && alive(tgt)){ ['atkUp', 'guard', 'defUp', 'tail', 'first', 'farmor', 'sfield', 'root'].forEach(k => tst[k] = 0); tst.bank = null; B.side[osd].mist = 0; after += ' The undertow washes away its boosts and shields!'; }
    // a static field or frost armor bites back
    if (alive(m) && tst.sfield && Math.random() < .3 && canStatus(side)){ st.skip = 1; st.skipWhy = 'stunned'; after += ` The static field stuns ${who(side)}!`; }
    if (alive(m) && tst.farmor && canStatus(side)){ st.slow = Math.max(st.slow, 1); after += ` The frost armor chills ${who(side)}.`; }
    if (alive(m) && alive(tgt) && tst.wire && Math.random() < .5 && canStatus(side)){ st.skip = 1; st.skipWhy = 'stunned'; after += ` The live wire stuns ${who(side)}!`; }
    if (side && alive(tgt) && trait(tgt, 'static')) st.staticM = 1;
    if (fx.recoil){ const rc = Math.max(1, Math.round(tot * fx.recoil)); m.hp -= rc; after += ` It takes ${rc} recoil.`; }
    if (fx.drain && alive(m) && canHeal(m)){ const h = Math.min(A.max - m.hp, Math.round(tot / 2)); m.hp += h; if (h) after += ` ${side ? 'It' : 'Yours'} drains ${h} health.`; }
    if (fx.team){ const list = (side ? B.foes : team()).filter(alive); list.forEach(x => { if (!canHeal(x)) return; const xm = mbStats(x).max; x.hp = Math.min(xm, x.hp + Math.round(xm * fx.team)); if (fx.teamGuard && !stOf(x).noGuard) stOf(x).guard = Math.max(stOf(x).guard, 1); });
      after += ` ${side ? 'Their' : 'Your'} whole team heals ${Math.round(fx.team * 100)}%${fx.teamGuard ? ' and gets a guard' : ''}.`; }
    if (fx.focusUp && alive(m)){ B.focus[side] = Math.min(3, B.focus[side] + 1); after += ` ${side ? 'Its' : 'Your'} Focus fills by 1.`; }
    if (fx.firstNext && alive(m)){ st.first = Math.max(st.first, 2); after += ' It’ll move first next turn.'; }
    if (fx.embers && alive(tgt)){ B.side[osd].embers = 1; after += ` Embers glow on the ground on ${side ? 'your' : 'their'} side.`; }
    if (fx.rise && alive(m) && !B.rise[m.id]){ B.rise[m.id] = 1; after += ` ${Who(side)} glows like the sun: once this battle, it will rise again.`; }
    if (fx.hop && alive(m) && !st.trap && !st.root){ const list = side ? B.foes : team(), cur = side ? B.fi : B.mi, opts = list.map((x, j) => [x, j]).filter(([x, j]) => j !== cur && alive(x));
      if (opts.length){ opts.sort((p, q) => mbBestEff(q[0], tgt) - mbBestEff(p[0], tgt)); const [nx, j] = opts[0], was = mbName(m); leaveFx(m);
        if (side) B.fi = j; else { B.mi = j; B.fought.add(nx.id); }
        const nm = mbStats(nx).max, h = canHeal(nx) ? Math.min(nm - nx.hp, Math.round(nm * .15)) : 0; nx.hp += h; stOf(nx).fresh = 1;
        gmLater(() => { if (B && !B.over) sendOut(side); }, r.end);
        after += ` ${esc(was)} hops away and <b>${esc(mbName(nx))}</b> comes in${h ? `, healing ${h}` : ''}!${spikeIn(side)}`; } }
    if (fx.root && alive(m) && (side ? fo() : me()) === m){ st.root = 1; after += ' It puts down roots.'; }
    if (fx.blow && mv.k !== 'sp' && alive(tgt)) blown = blowOut(osd);
    const sup = eff > 1 ? ' <b class="mb-sup">Super effective!</b>' : eff < 1 ? ' <span class="mb-weak">Not very effective.</span>' : '';
    if (eff > 1 || mv.k === 'sp' || mv.pw >= 30){ const g = S.closest('#gmStage') || S; setTimeout(() => { g.classList.remove('mb-shake'); void g.offsetWidth; g.classList.add('mb-shake'); setTimeout(() => g.classList.remove('mb-shake'), 450); }, r.hit); }
    const out = {line: `${pre}${user} uses <b>${esc(mv.name)}</b>${crit ? ' — <b class="mb-crit">critical hit!</b>' : ''} −${tot}${hits > 1 ? ` (${hits} hits)` : ''}${boost}.${sup}${note}${after}${blown}`, wait: Math.max(1150, r.end + 550)};
    if (ex.wind && alive(fo()) && alive(me())){ if (side) out.again = true; else out.wind = true; }
    return out;
  }
  // Dust devil and Cyclone: the target is blown out and another of its team comes in
  function blowOut(side){
    const list = side ? B.foes : team(), cur = side ? B.fi : B.mi, k = list.findIndex((x, j) => j !== cur && alive(x));
    if (k < 0) return ` ${Who(side)} holds its ground.`;
    const was = side ? fo() : me(); leaveFx(was);
    if (side) B.fi = k; else { B.mi = k; B.fought.add(me().id); }
    sendOut(side);
    return ` ${Who(side)} is blown in: ${esc(mbName(was))} is swept out!${spikeIn(side)}`;
  }
  // after an action: did anyone go down? returns true if it took over the flow (then calls cont when ready)
  function faintCheck(cont){
    if (!B || B.over) return true;
    if (B.tut){ if (!alive(fo())){ fo().hp = 1; B.lines.push(`${Who(1)} can barely stand!`); } if (!alive(me())) me().hp = 1; }
    if (!alive(fo())){
      const f = fo(); fo().hp = 0; drawBoxes(); faintFx(1);
      const xp = Math.round((20 + f.lv * 12) * (B.kind === 'boss' ? 1.5 : B.elite || B.legend ? 1.3 : 1)); (B.xp = B.xp || []).push(xp);
      B.lines.push(`${Who(1)} is knocked out!`);
      const nx = B.foes.findIndex(alive);
      if (nx < 0){ gmLater(() => win(), 1100); return true; }
      B.free = 0; B.held = null;
      gmLater(() => { B.fi = nx; delete B.st[f.id]; B.focus[1] = 0; sendOut(1); gsPlay('whoosh'); B.lines.push(`${esc(B.op.name)} sends out <b>${esc(mbName(fo()))}</b>!${spikeIn(1)}`); drawBoxes(); if (faintCheck(menu)) return; menu(); }, 1300);
      return true;
    }
    if (!alive(me())){
      me().hp = 0; drawBoxes(); faintFx(0); B.lines.push(`Your ${esc(mbName(me()))} is knocked out!`); B.free = 0; B.held = null; save();
      if (!team().some(alive)){ gmLater(() => lose(), 1200); return true; }
      gmLater(() => swapMenu(true), 1200); return true;
    }
    return false;
  }
  function swapMenu(forced){
    const c = team().map((m, k) => [m, k]).filter(([m, k]) => k !== B.mi && alive(m));
    pan(`${feed()}<div class="mb-card"><h3>${forced ? 'Who goes in next?' : 'Switch to…'}</h3><div class="mb-list">${c.map(([m, k]) => { const eff = mbBestEff(m, fo()), weak = mbBestEff(fo(), m);
      return `<button class="mb-pickm" data-gb="sw${k}${forced ? 'f' : ''}">${mbThumb(m, 56)}<span><b>${esc(mbName(m))}</b> ${mbTypeChips(m)}<small>Lv ${m.lv} · ${m.hp} / ${mbStats(m).max} HP${eff > 1 ? ' · <em class="sup">strong against it</em>' : ''}${weak > 1 ? ' · <em class="weak">weak against it</em>' : ''}</small></span></button>`; }).join('')}</div>
      ${forced ? '' : '<div class="mb-btns"><button class="mb-b" data-gb="back">Back</button></div>'}</div>`);
  }
  function doSwap(k, forced){
    const was = me(); leaveFx(was); B.mi = k; B.fought.add(me().id); sendOut(0); gsPlay('whoosh');
    const line = (forced ? `Go, <b>${esc(mbName(me()))}</b>!` : `You call back ${esc(mbName(was))}. Go, <b>${esc(mbName(me()))}</b>!`) + spikeIn(0);
    if (forced){ B.lines = [line]; drawBoxes(); if (faintCheck(menu)) return; menu(); return; }
    B.busy = true; turn({kind: 'swapped', line});
  }
  /* ---- capture orbs: throw one, then answer. Each right answer is a shake, but the monster can still break out
     on any shake, more likely the healthier it is. Enough shakes and it's caught. A wrong answer lets it break
     free (a Gold orb holds through one, except against a legendary). ---- */
  const ORBS = ['charm', 'silver', 'gold'];
  const orbN = () => ORBS.reduce((n, k) => n + (J.bag[k] || 0), 0);
  // shakes to catch: 3 for common lines, 4 for rare lines and alphas, 5 for legendaries
  function shakesFor(f){ return B.legend || MB_LEG.includes(f.sp) ? 5 : mbRare(f.sp) || f.alpha ? 4 : 3; }
  // the chance the whole throw ends in a catch if every answer is right: low at full health, much better once it's
  // weak, better still with a status or a better orb, lower for rare lines, alphas and legendaries
  function catchChance(f, k){
    if (B.tut) return 1;
    const s = mbStats(f), hp = Math.max(0, f.hp) / s.max, leg = B.legend || MB_LEG.includes(f.sp);
    const c = (.12 + .63 * (1 - hp)) * (sick(f) ? 1.5 : 1) * (k === 'gold' ? 2 : k === 'silver' ? 1.5 : 1) * (leg ? .35 : f.alpha ? .5 : mbRare(f.sp) ? .6 : 1);
    return Math.min(.95, c);
  }
  const chanceWord = c => c >= .75 ? 'Great chance' : c >= .5 ? 'Good chance' : c >= .25 ? 'Fair chance' : 'Slim chance';
  function orbMenu(){
    if (B.busy || B.kind !== 'wild' || !alive(fo())) return; const have = ORBS.filter(k => J.bag[k]);
    if (!have.length) return;
    pan(`${feed()}<div class="mb-card"><h3>Throw an orb at ${esc(mbName(fo()))}</h3><div class="mb-shop">${have.map(k => { const n = shakesFor(fo()), c = catchChance(fo(), k);
      return `<div class="mb-item">${mbItemIcon(k)}<div><b>${MB_ITEMS[k].n} ×${J.bag[k]}</b><small><b class="mb-odds">${chanceWord(c)}: about ${Math.round(c * 100)}%</b> if you get all ${n} right${k === 'gold' && !B.legend ? ', and it holds through one wrong answer' : ''}</small></div><button class="mb-b sm" data-gb="orbt${k}">Throw</button></div>`; }).join('')}</div>
      ${catchChance(fo(), 'charm') < .5 ? `<p class="mb-soon">The healthier it is, the more likely it breaks out. Weaken it or give it a status first for better odds.</p>` : ''}
      <div class="mb-btns"><button class="mb-b" data-gb="back">Back</button></div></div>`);
  }
  const MB_AUTO_MS = 2500;   // how long a right answer's result stays up before the next shake
  function throwOrb(k){
    if (B.busy || !J.bag[k] || B.kind !== 'wild' || !alive(fo())) return;
    B.busy = true; R.orbK = k; J.bag[k]--; if (!J.bag[k]) delete J.bag[k]; save();
    const f = fo(), need = shakesFor(f), per = Math.pow(catchChance(f, k), 1 / need), fmts = ['pick', 'tf', 'spot', 'match', 'order'], hits = [], tc = k === 'gold' ? '#d4a017' : k === 'silver' ? '#7d8a99' : '#2f9bd0';
    let n = 0, hold = k === 'gold' && !B.legend;
    const bar = () => `<div class="mb-chainbar">${Array.from({length: need}, (_, j) => `<i class="${j < n ? 'on' : j === n ? 'now' : ''}"></i>`).join('')}</div>`;
    const ask = () => { const it = gfMake(fmts[hits.length % fmts.length]);
      pan(`${B.tut && !hits.length ? `<div class="mb-card mb-tut">${hazel('<p>Now answer. Every right answer makes the orb shake, and when the bar fills, it’s caught. Get one wrong and it breaks free, but you can throw again.</p>', 60)}</div>` : ''}<div class="mb-askh" style="--tc:${tc}"><b>${MB_ITEMS[k].n}</b> <small>Shake ${n + 1} of ${need}</small></div>${bar()}<div id="mbQ"></div><div id="mbQf" class="mb-fb"></div>`);
      gfShow(S.querySelector('#mbQ'), it, res => { hits.push(res.ok); streakUp(res.ok, null); drawBoxes();
        let line = '', go, lab = 'Continue';
        if (res.ok && (globalThis.mbCatchRoll || Math.random)() >= per){ orbFx('free'); line = `Right, but ${esc(mbName(f))} burst out on shake ${n + 1}! ${f.hp > mbStats(f).max * .5 ? 'It’s still strong. Weaken it first.' : 'So close.'}`; go = () => turn({kind: 'item', line: `${mbName(f)} broke out of the orb!`}); res = {...res, ok: false, broke: 1}; }
        else if (res.ok){ n++; orbFx('shake'); if (n >= need){ line = `<b>Click!</b> ${esc(mbName(f))} is caught!`; go = caught; } else { line = `The orb shakes… ${n} of ${need}.`; lab = 'Next shake'; go = ask; } }
        else if (hold){ hold = false; orbFx('hold'); line = 'The gold orb trembles, but it holds!'; lab = 'Keep going'; go = ask; }
        else { orbFx('free'); line = `${esc(mbName(f))} breaks free!`; go = () => turn({kind: 'item', line}); }
        const bw = S.querySelector('.mb-chainbar'); if (bw) bw.outerHTML = bar();
        // a right answer moves on by itself after a short pause; a break-free waits so you can read why
        const auto = (res.ok || go === ask) && !res.broke;
        S.querySelector('#mbQf').innerHTML = res.fb + `<p class="mb-orbl">${line}</p>` + (auto ? `<div class="mb-autobar" style="--ms:${MB_AUTO_MS}ms"><i></i></div>` : `<div class="mb-btns"><button class="mb-go1" data-gb="elgo">${lab}</button></div>`);
        R.elGo = go; if (auto) gmLater(() => { if (R.elGo === go){ R.elGo = null; go(); } }, MB_AUTO_MS); }, {tag: MB_ITEMS[k].n}); };
    const caught = () => { orbFx('caught'); B.over = true; B.lines.push(`<b>${esc(mbName(f))}</b> is caught!`);
      gmLater(() => { const m = {...f, id: 'm' + (J.nextId = (J.nextId || 1) + 1)}; m.hp = Math.max(1, m.hp); addMon(m); B.joined = m; win(true); }, 1100); };
    orbFx('in'); gmLater(ask, 700);
  }
  function bagMenu(){
    const ks = ['potion', 'super', 'revive', 'focus', 'tonic', 'review', 'tea', 'dust', 'recall'].filter(k => J.bag[k]), qs = QITEMS.filter(k => J.bag[k]);
    const off = k => k === 'review' && !reviewQ() ? 'You haven’t missed a question yet on this journey' : k === 'review' && B.review ? 'One is already waiting' : k === 'tea' && B.tea ? 'You’re already calm' : k === 'dust' && B.dust ? 'They’re already dusted' : '';
    pan(`${feed()}<div class="mb-card"><h3>Bag</h3>${ks.length ? `<div class="mb-shop">${ks.map(k => { const why = off(k); return `<div class="mb-item">${mbItemIcon(k)}<div><b>${MB_ITEMS[k].n} ×${J.bag[k]}</b><small>${MB_ITEMS[k].tip}. Uses your turn.${why ? ` <em>${why}.</em>` : ''}</small></div><button class="mb-b sm" data-gb="bu${k}"${why ? ' disabled' : ''}>Use</button></div>`; }).join('')}</div>` : '<p>Nothing to use from the bag in battle.</p>'}
      ${qs.length ? `<p class="mb-soon">${qs.map(k => MB_ITEMS[k].n).join(', ')}: these show under a question when you pick a move, and don’t use your turn.</p>` : ''}<div class="mb-btns"><button class="mb-b" data-gb="back">Back</button></div></div>`);
  }
  // a Recall deck: your turn goes on 3 quick true-or-false questions, each right one heals 10% and adds to your streak
  function recall(){
    if (B.busy || !J.bag.recall) return; B.busy = true; J.bag.recall--; if (!J.bag.recall) delete J.bag.recall; save();
    let k = 0, n = 0, h = 0; const hits = [];
    const bar = () => `<div class="mb-chainbar">${[0, 1, 2].map(j => `<i class="${j < k ? (hits[j] ? 'on' : 'off') : j === k ? 'now' : ''}"></i>`).join('')}</div>`;
    const ask = () => { const it = gfMake('tf');
      pan(`<div class="mb-askh" style="--tc:#2f86e0"><b>Recall deck</b> <small>Question ${k + 1} of 3: each right answer heals ${esc(mbName(me()))} 10%.</small></div>${bar()}<div id="mbQ"></div><div id="mbQf" class="mb-fb"></div>`);
      gfShow(S.querySelector('#mbQ'), it, res => { hits[k] = res.ok; k++; streakUp(res.ok, null);
        if (res.ok){ n++; const m = me(), max = mbStats(m).max, d = Math.min(max - m.hp, Math.round(max * .1)); m.hp += d; h += d; }
        drawBoxes(); const bw = S.querySelector('.mb-chainbar'); if (bw) bw.outerHTML = bar();
        const done = k >= 3, line = `You flip through a recall deck: ${n} of 3 right${h ? `, and your ${esc(mbName(me()))} heals ${h}` : ''}.`;
        S.querySelector('#mbQf').innerHTML = res.fb + `<div class="mb-btns"><button class="mb-go1" data-gb="elgo">${done ? 'Continue' : 'Next card'}</button></div>`;
        R.elGo = done ? () => turn({kind: 'item', line}) : ask; }, {tag: 'Recall deck'}); };
    ask();
  }

  /* ---- winning, losing ---- */
  function win(joined){
    if (B.done) return; B.done = B.over = true;
    const rg = reg(), ids = [...B.fought], lucky = team().some(m => ids.includes(m.id) && hold(m, 'coin'));
    const mini = B.kind === 'boss' && rg.boss.mini, boss = B.kind === 'boss' && !mini;
    const coins = Math.round((B.kind === 'wild' ? 8 + rg.lv[0] * 2 : B.kind === 'trainer' ? 20 + B.foes.length * 10 + J.reg * 10 : mini ? 50 + J.reg * 20 : 60 + J.reg * 30) * (B.elite ? 1.5 : 1) * (lucky ? 1.4 : 1));
    J.coins += coins; J.wins++; const xp = (B.xp || []).reduce((a, b) => a + b, 0) || 10;
    const msgs = []; R.evos = [];
    // the ones that fought get it all (half if they went down); the rest of the team watched and learned half
    team().forEach(m => { const f = ids.includes(m.id); msgs.push(...grantXp(m, Math.round(f && alive(m) ? xp : xp / 2))); });
    team().forEach(m => { if (alive(m)) m.hp = Math.min(mbStats(m).max, m.hp + Math.round(mbStats(m).max * .15)); });   // they catch their breath
    let extra = '';
    if (B.kind === 'boss'){ J.map.won = 1; J.map.pos = 'boss'; }
    if (mini){ J.bag.gold = (J.bag.gold || 0) + 1; extra = `<div class="mb-joined">${mbItemIcon('gold', false, 56)}<div><b>${esc(rg.boss.n)} dropped a Gold orb!</b><small>${MB_ITEMS.gold.tip}.</small></div></div>`; }
    if (boss && !J.badges.includes(rg.id)) J.badges.push(rg.id);
    if (boss){ J.open = Math.max(J.open || 0, Math.min(MB_REG.length - 1, J.reg + 1)); extra = `<div class="mb-badge">${mbBadge(J.reg)}<div><b>${MB_BADGE[J.reg]} badge!</b><small>You beat ${esc(rg.boss.n)}.</small></div></div>`; gmRec('monster-battle', x => { x.best = Math.max(x.best || 0, J.badges.length); x.wins = (x.wins || 0) + 1; }); }
    if (B.kind === 'trainer' && Math.random() < .25){ const k = pick(Object.keys(MB_ITEMS).filter(x => ['bag', 'q'].includes(MB_ITEMS[x].kind) && MB_ITEMS[x].reg <= tier())); J.bag[k] = (J.bag[k] || 0) + 1;
      extra += `<div class="mb-joined">${mbItemIcon(k, false, 56)}<div><b>${esc(B.op.name)} left you a ${MB_ITEMS[k].n}!</b><small>${MB_ITEMS[k].tip}.</small></div></div>`; }
    if (boss){ R.bossPick = shuffle(heldPool()).slice(0, 3);
      extra += `<div class="mb-bpick"><b>${esc(rg.boss.n)} offers you a reward. Pick one:</b>${R.bossPick.map(k => `<button class="mb-item mb-pickit" data-gb="bp${k}">${mbItemIcon(k)}<div><b>${MB_ITEMS[k].n}</b><small>${MB_ITEMS[k].tip}</small></div></button>`).join('')}</div>`; }
    if (joined && B.joined) extra += `<div class="mb-joined">${mbThumb(B.joined, 80)}<div><b>${esc(mbName(B.joined))} joined you!</b><small>${J.team.includes(B.joined.id) ? 'It’s on your team.' : 'It’s waiting in your Den.'}</small></div></div>${dexNote()}`;
    const tut = B.tut; if (tut){ J.tut = 0; J.bag.charm = (J.bag.charm || 0) + 3; R.toWorld = 1;
      extra += `<div class="mb-card mb-tut">${hazel(`<p>Well done! That’s all there is to it. Three monsters can travel with you, and the rest wait in your Den. You can swap them whenever you rest at a camp.</p><p>Take these 3 capture orbs. Sunny Meadow is just north of here, your first real stop. Good luck out there!</p>`, 60)}</div>`; }
    stopDone(); gsPlay('win'); save();
    const last = J.reg >= MB_REG.length - 1, wait = boss ? ' disabled title="Pick a reward first"' : '';
    pan(`<div class="mb-card mb-win"><h2>${joined ? 'New friend!' : boss ? 'Region boss beaten!' : mini ? 'Alpha beaten!' : 'You won!'}</h2><p>+${coins} coins${lucky ? ' (lucky coin +40%)' : ''} · +${xp} XP to each monster that fought, half to the rest of your team · your team catches its breath (+15% health)</p>${extra}${msgs.length ? `<ul class="mb-msgs">${msgs.map(x => `<li>${x}</li>`).join('')}</ul>` : ''}
      <div class="mb-btns">${B.kind === 'boss' ? `<button class="mb-go1" data-gb="nextreg"${wait}>${last ? 'Finish the journey' : `Next region: ${esc(MB_REG[J.reg + 1].v[0].n)}`}</button><button class="mb-b" data-gb="deeper"${wait}>Venture deeper</button>` : `<button class="mb-go1" data-gb="won">${tut ? 'Set out' : 'Back to the map'}</button>`}</div></div>`);
    if (R.evos.length){ const [id, from] = Array.isArray(R.evos[0]) ? R.evos[0] : [R.evos[0], 0], m = monById(id); if (m) gmLater(() => evoFx(m, from), 500); }
  }
  function lose(){
    if (B.done) return; B.done = B.over = true; const lost = Math.floor(J.coins / 2); J.coins -= lost;
    J.mons.forEach(m => m.hp = mbStats(m).max); newMap(J.reg); save(); gsPlay('lose');
    pan(`<div class="mb-card"><h2>Your team is worn out</h2><p>You head back to the entrance of ${esc(MB_REG[J.reg].v[0].n)} to rest. You dropped ${lost} coins on the way. Your team is healed, and the trail has changed.</p><div class="mb-btns"><button class="mb-go1" data-gb="map">Back to the entrance</button></div></div>`);
  }
  function nextRegion(){
    if (J.reg >= MB_REG.length - 1){ journeyDone(); return; }
    const nx = J.reg + 1; J.open = Math.max(J.open || 0, nx); if (!travel(nx)) newMap(nx); J.mons.forEach(m => m.hp = mbStats(m).max); save();
    mapScreen(`Welcome to <b>${esc(reg().n)}</b>! ${esc(reg().sky)}. Your team is rested.`);
    gmEvent(S, {icon: 'flag', kicker: `Region ${J.reg + 1} of ${MB_REG.length}`, title: reg().n, tone: 'gold', text: reg().sky + '.', ms: 1800});
  }
  // past the boss: a short side trail, 3 levels tougher each time, with an alpha at the end. No rest first.
  function deeper(){
    const d = (J.map.deep || 0) + 1; newMap(J.reg, d, J.map.variant); save();
    mapScreen(`You leave the main trail and head deeper into <b>${esc(reg().n)}</b>. The monsters here are bigger.`);
    gmEvent(S, {icon: 'flag', kicker: `Deep trail ${d}`, title: reg().n, tone: 'gold', text: `Level ${J.map.lv[0]}–${J.map.lv[1]}.`, ms: 1600});
  }
  function journeyDone(){
    J.done = true; save(); gmRec('monster-battle', x => { x.best = MB_REG.length; x.champs = (x.champs || 0) + 1; });
    gbResult(S, R, {medal: '★', cls: 'p1', title: 'Champion of all six regions!', sub: `${J.badges.length} badges · ${J.mons.length} monsters collected · ${J.wins} battles won`, again: 'New journey (keep your monsters)',
      extra: `<div class="mb-team">${team().map(m => `<div class="mb-tm">${mbThumb(m, 64)}<div><b>${esc(mbName(m))}</b><small>Level ${m.lv}</small></div></div>`).join('')}</div>`});
  }
  function review(){
    gbResult(S, R, {medal: `${J.badges.length}/${MB_REG.length}`, cls: '', title: 'Journey saved', sub: `${esc(reg().n)} · ${J.mons.length} monsters · ${J.coins} coins. Pick up where you left off any time.`, again: 'Back to the journey'});
  }

  /* ---- effects ---- */
  const pos = side => side ? [1010, 170] : [430, 250];
  // where a hit lands: the target flinches and the damage pops up (a small number for each hit of a combo, the total last)
  function fxHit(side, n, crit, eff, type, at, last){
    setTimeout(() => {
      const fx = S.querySelector('#mbFx'), [x, y] = pos(side); if (!fx || !B) return;
      const t = S.querySelector(side ? '#mbFoe' : '#mbMine'); if (t){ t.classList.remove('hit'); void t.getBoundingClientRect(); t.classList.add('hit'); }
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.setAttribute('class', 'gb-pop mb-dmg'); g.setAttribute('transform', `translate(${x + (last ? 0 : (Math.random() - .5) * 80)} ${y - (last ? 60 : 20)})`);
      g.innerHTML = last ? `<path d="M0 -40 L12 -12 L42 -10 L18 8 L26 38 L0 20 L-26 38 L-18 8 L-42 -10 L-12 -12Z" fill="${crit || eff > 1 ? '#ffd34d' : '#fff'}" stroke="${MB_TC[type]}" stroke-width="5"/><text y="9" text-anchor="middle" font-family="'Archivo Black', sans-serif" font-size="24" fill="#2a2230">-${n}</text>${crit ? '<text y="62" text-anchor="middle" font-family="\'Archivo Black\', sans-serif" font-size="20" fill="#fff" stroke="#c0392b" stroke-width="4" paint-order="stroke">CRITICAL!</text>' : ''}`
        : `<text text-anchor="middle" font-family="'Archivo Black', sans-serif" font-size="22" fill="#fff" stroke="${MB_TC[type]}" stroke-width="5" paint-order="stroke">-${n}</text>`;
      fx.appendChild(g); setTimeout(() => g.remove(), last ? 1000 : 600);
    }, at || 0);
  }
  // the orb in the arena: it flies to the wild monster, takes it in, then sits on the ground and shakes
  const MB_THROW_MS = 760;   // how long the orb is in the air
  function orbFx(step){
    const fx = S.querySelector('#mbFx'), foe = S.querySelector('#mbFoe'); if (!fx) return;
    const [x] = pos(1), y = ground(1) - 6, o = fx.querySelector('#mbOrb'), i = o && o.querySelector('.mb-orbi');
    const again = (el, c) => { if (!el) return; el.classList.remove(c); setTimeout(() => el.classList.add(c), 10); };
    if (step === 'in'){ gsPlay('whoosh'); if (o) o.remove();
      // thrown, not fired: it rises from your side, arcs over and drops onto the foe, spinning as it goes
      // (the across and the up-and-down are separate layers, so the path bends)
      const top = Math.min(250, y) - 170;
      fx.insertAdjacentHTML('beforeend', `<g class="mb-orbfly" style="--x0:380px;--x1:${x}px"><g class="mb-orbup" style="--y0:300px;--yt:${top}px;--y1:${y}px"><g class="mb-orbspin"><g transform="scale(1.4)">${mbItemIcon(R.orbK || 'charm', true)}</g></g></g></g>`);
      setTimeout(() => { const s1 = fx.querySelector('.mb-orbfly'); if (s1) s1.remove(); if (foe) foe.classList.add('inorb');
        fx.insertAdjacentHTML('beforeend', `<g id="mbOrb" transform="translate(${x} ${y})"><g class="mb-orbi land"><g transform="scale(1.4)">${mbItemIcon(R.orbK || 'charm', true)}</g></g></g>`); gsPlay('tap');
        gmLater(() => { const l = fx.querySelector('.mb-orbi.land'); if (l) l.classList.remove('land'); }, 420); }, MB_THROW_MS); return; }
    if (step === 'shake'){ again(i, 'shake'); gsPlay('tap'); return; }
    if (step === 'hold'){ again(i, 'shake'); again(i, 'held'); gsPlay('ding'); return; }
    if (step === 'free'){ if (o) o.remove(); if (foe){ foe.classList.remove('inorb'); again(foe, 'hit'); } gsPlay('wrong');
      fx.insertAdjacentHTML('beforeend', `<g class="mb-orbpop" transform="translate(${x} ${y})">${[0, 1, 2, 3, 4, 5].map(j => `<circle r="5" fill="#fff" style="--a:${j * 60}deg"/>`).join('')}</g>`);
      setTimeout(() => { const p = fx.querySelector('.mb-orbpop'); if (p) p.remove(); }, 700); return; }
    if (step === 'caught'){ if (i) i.classList.add('caught'); gsPlay('win'); }
  }
  function faintFx(side){ const e = S.querySelector(side ? '#mbFoe' : '#mbMine'); if (e) e.classList.add('faint'); gsPlay('lose'); setTimeout(() => e && e.classList.remove('faint'), 1300); }
  function evoFx(m, from){ evoShow(m, from); const e = S.querySelector('.mb-win'); if (e) e.insertAdjacentHTML('afterbegin', `<div class="mb-evof">${mbThumb({sp: m.sp, evo: from || 0}, 90)}<span>→</span>${mbThumb({sp: m.sp, evo: m.evo}, 110)}</div>`); }
  // the evolution itself, over the whole screen: it glows, flickers between its old and new shapes, then bursts into the new one
  function evoShow(m, from){
    const was = MB_SP[m.sp].n[from || 0], now = mbName(m);
    const ov = document.createElement('div'); ov.className = 'mb-evoov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Evolution');
    ov.innerHTML = `<div class="mb-evobox"><div class="mb-evostage"><div class="mb-evorays"></div><div class="mb-evoa">${mbThumb({sp: m.sp, evo: from || 0}, 170)}</div><div class="mb-evob">${mbThumb({sp: m.sp, evo: m.evo}, 170)}</div><div class="mb-evoflash"></div></div>
      <p class="mb-evot1">What? <b>${esc(was)}</b> is evolving!</p><p class="mb-evot2"><b>${esc(was)}</b> evolved into <b>${esc(now)}</b>!</p><button class="mb-go1" data-gb="evook">Nice!</button></div>`;
    S.appendChild(ov); gsPlay('whoosh');
    gmLater(() => { ov.classList.add('done'); gsPlay('win'); }, 3600);
  }

  /* ---- clicks ---- */
  function actClick(a){
    if (!J){ if (a.startsWith('st')){ newJourney(a.slice(2)); gmEvent(S, {icon: 'flag', title: `${MB_SP[a.slice(2)].n[0]} joins you!`, tone: 'gold', text: 'Warden Hazel is waiting for you in Pebbleford.', ms: 1600}); worldScreen(); } return; }
    if (a.startsWith('go')){ if (B && !B.over) return; go(a.slice(2)); return; }
    if (a === 'map'){ if (!B || B.over ? !resumeStop() : true) mapScreen(); return; }
    if (a === 'tutgo'){ if (J.tut) tutBattle(); return; }
    if (a === 'town'){ if (B && !B.over) return; if (J.tut) townScreen(); else townVisit(); return; }
    if (a === 'tutskip'){ J.tut = 0; save(); worldScreen(`You set out from Pebbleford with ${J.bag.charm} capture orbs in your bag.`); return; }
    if (a === 'world'){ if (B && !B.over) return; worldScreen(); return; }
    if (a === 'evook'){ const o = S.querySelector('.mb-evoov'); if (o) o.remove(); return; }
    if (a === 'restart'){ if (B && !B.over) return; restartAsk(); return; }
    if (a === 'restartyes'){ if (B && !B.over) return; restart(); return; }
    if (a.startsWith('reg')){ if (B && !B.over) return; enterRegion(+a.slice(3)); return; }
    if (a === 'nextreg' && J.map.won && !R.bossPick){ B = null; nextRegion(); return; }
    if (a === 'deeper' && J.map.won && !R.bossPick){ B = null; deeper(); return; }
    if (a === 'team'){ teamScreen(); return; }
    if (a === 'dex'){ dexScreen(); return; }
    if (a === 'den'){ if (R.atCamp) teamScreen(); return; }
    if (a === 'campback'){ if (R.atCamp) camp(); return; }
    if (a === 'bag'){ bagScreen(); return; }
    if (a === 'review'){ review(); return; }
    if (a.startsWith('lead')){ const id = a.slice(4); J.team = [id, ...J.team.filter(x => x !== id)]; save(); teamScreen(id); return; }
    if (a.startsWith('bench')){ const id = a.slice(5); if (R.atCamp && J.team.length > 1) J.team = J.team.filter(x => x !== id); save(); teamScreen(); return; }
    if (a.startsWith('join')){ const id = a.slice(4); if (R.atCamp && J.team.length < 3 && !J.team.includes(id)) J.team.push(id); save(); teamScreen(id); return; }
    if (a.startsWith('use') && (!B || B.over)){ const k = a.slice(3); if (!useOn(k, 'bag')) return; return; }
    if (a.startsWith('on')){ const [k, id] = a.slice(2).split(':'); if (k === 'scroll'){ if (J.bag.scroll) scrollScreen(id); return; } if (k === 'herb'){ if (J.bag.herb) herbScreen(id); return; }
      const line = applyItem(k, id); if (!line) return; save();
      if (B && !B.over){ B.busy = true; turn({kind: 'item', line}); } else bagScreen(line); return; }
    if (a.startsWith('nt')){ const [k, id] = a.slice(2).split(':'), m = monById(id); if (!m || !J.bag.herb || !MB_NAT[k] || m.nat === k) return;
      const was = m.nat, mx0 = mbStats(m).max; J.bag.herb--; if (!J.bag.herb) delete J.bag.herb; m.nat = k; const mx = mbStats(m).max; m.hp = Math.max(m.hp > 0 ? 1 : 0, Math.min(mx, m.hp + (mx - mx0))); save(); gsPlay('ok');
      bagScreen(`<b>${esc(mbName(m))}</b> chews the Mood herb and goes from ${mbNatName(was)} to <b>${mbNatName(k)}</b> (${mbNatLine(k)}).`); return; }
    if (a.startsWith('sl')){ const [id, n] = a.slice(2).split('|'), m = monById(id); if (!m || !J.bag.scroll || !scrollMoves(m).some(x => x[1] === n)) return;
      J.bag.scroll--; if (!J.bag.scroll) delete J.bag.scroll; m.taught = (m.taught || []).concat([n]); const known = mbKnown(m), inB = known.length < MB_SLOTS; if (inB) known.push(n); save(); gsPlay('ok');
      bagScreen(`<b>${esc(mbName(m))}</b> learned <b class="mb-newmv">${esc(n)}</b> from the scroll!${inB ? ' It’s in its moves for battle.' : ' Swap it in from Team → Moves.'}`); return; }
    if (a.startsWith('hold')){ heldScreen(a.slice(4)); return; }
    if (a.startsWith('give')){ const [k, id] = a.slice(4).split(':'); if (k === 'badge'){ if (J.bag.badge) badgeScreen(id); return; } giveHeld(k, id); return; }
    if (a.startsWith('bdg')){ const [f, id] = a.slice(3).split(':'); if (MB_FMTN[f]) giveHeld('badge', id, f); return; }
    if (a.startsWith('take')){ const m = monById(a.slice(4)); if (!m || !m.held) return; const k = m.held; J.bag[k] = (J.bag[k] || 0) + 1; delete m.held; delete m.badgeF; save(); gsPlay('tap'); heldScreen(m.id, `The ${MB_ITEMS[k].n} went back in your bag.`); return; }
    if (a === 'rest'){ const h = campHeal(); J.mons.forEach(m => { const mx = mbStats(m).max; m.hp = !J.team.includes(m.id) || h >= 1 ? mx : Math.min(mx, Math.max(0, m.hp) + Math.round(mx * h)); }); gsPlay('ok');
      finishStop(h >= 1 ? 'Your team rests by the fire. Everyone is back to full health.' : `Your team rests by the fire and gets back ${Math.round(h * 100)}% of their health.`); return; }
    if (a === 'train'){ pan(`<div class="mb-card"><h2>Who trains?</h2><div class="mb-list">${team().map(m => `<button class="mb-pickm" data-gb="tr${m.id}">${mbThumb(m, 56)}<span><b>${esc(mbName(m))}</b><small>Level ${m.lv} · ${m.xp} / ${mbXpNeed(m.lv)} XP</small></span></button>`).join('')}</div></div>`); return; }
    if (a.startsWith('tr')){ train(a.slice(2)); return; }
    if (a === 'tnext'){ const f = R.tnext; R.tnext = null; if (f) f(); return; }
    if (a.startsWith('buy')){ const k = a.slice(3), it = MB_ITEMS[k] && {...MB_ITEMS[k], price: priceOf(k)}; if (!it || J.coins < it.price || !(R.shopStock || []).includes(k)) return; J.coins -= it.price; J.bag[k] = (J.bag[k] || 0) + 1; save(); gsPlay('coin'); R.shopDraw(`Bought a ${it.n}.`); return; }
    if (a === 'leaveshop' || a === 'evdone'){ finishStop(); return; }
    if (a.startsWith('lf')){ const q = J.learnQ && J.learnQ[0], m = q && monById(q.id); if (m){ const k = +a.slice(2), old = mbKnown(m)[k]; m.mv[k] = q.mv; J.learnQ.shift(); save(); gsPlay('ok'); mapScreen(`<b>${esc(mbName(m))}</b> forgot ${esc(old)} and learned <b>${esc(q.mv)}</b>!`); } return; }
    if (a === 'lskip'){ const q = J.learnQ && J.learnQ.shift(), m = q && monById(q.id); save(); mapScreen(m ? `${esc(mbName(m))} didn’t learn ${esc(q.mv)}. You can teach it any time from Team.` : ''); return; }
    if (a.startsWith('moves')){ movesScreen(a.slice(5)); return; }
    if (a.startsWith('mt')){ const [id, n] = a.slice(2).split('|'), m = monById(id); if (!m) return; const mv = mbKnown(m), k = mv.indexOf(n);
      if (k >= 0){ if (mv.length > 1) mv.splice(k, 1); } else if (mv.length < MB_SLOTS && mbCanKnow(m).includes(n)) mv.push(n);
      save(); gsPlay('tap'); movesScreen(id); return; }
    // battle
    if (!B) return;
    if (a === 'won'){ if (R.toWorld){ R.toWorld = 0; save(); worldScreen(`You set out from Pebbleford with ${J.bag.charm} capture orbs in your bag.`); return; } finishStop(); return; }
    if (a.startsWith('bp')){ const k = a.slice(2); if (!R.bossPick || !R.bossPick.includes(k)) return; R.bossPick = null; J.bag[k] = (J.bag[k] || 0) + 1; save(); gsPlay('coin');
      const e = S.querySelector('.mb-bpick'); if (e) e.innerHTML = `<div class="mb-joined">${mbItemIcon(k, false, 56)}<div><b>You took the ${MB_ITEMS[k].n}.</b><small>Give it to a monster on the Team screen.</small></div></div>`;
      S.querySelectorAll('[data-gb="nextreg"],[data-gb="deeper"]').forEach(b => { b.disabled = false; b.removeAttribute('title'); }); return; }
    if (B.over) return;
    if (a === 'fight' && !B.busy){ moveMenu(); return; }
    if (a === 'back' && !B.busy){ menu(); return; }
    if (a.startsWith('mv')){ useMove(+a.slice(2)); return; }
    if (a === 'elgo'){ const f = R.elGo; R.elGo = null; if (f) f(); return; }
    if (a.startsWith('elc')){ const f = R.elPick; if (f) f(+a.slice(3)); return; }
    if (a === 'qiretry'){ const f = R.qRetry; if (f) f(); return; }
    if (a.startsWith('qi')){ const q = R.qNow; if (q) q.use(a.slice(2)); return; }
    if (a === 'swap' && !B.busy){ swapMenu(false); return; }
    if (a.startsWith('sw')){ const forced = a.endsWith('f'); doSwap(parseInt(a.slice(2)), forced); return; }
    if (a === 'bbag' && !B.busy){ bagMenu(); return; }
    if (a.startsWith('bu') && !B.busy){ const k = a.slice(2);
      if (!J.bag[k]) return;
      const spend = (line, f) => { J.bag[k]--; if (!J.bag[k]) delete J.bag[k]; if (f) f(); save(); B.busy = true; turn({kind: 'item', line}); };
      if (k === 'focus'){ spend('You drink a Focus drink. Your special is ready!', () => B.focus[0] = 3); return; }
      if (k === 'tea'){ if (!B.tea) spend('You sip a calm tea. For your next 2 answers, a miss won’t break your streak.', () => B.tea = 2); return; }
      if (k === 'dust'){ if (!B.dust) spend(`You toss puzzle dust at ${who(1)}. Its next answer is twice as likely to be wrong.`, () => B.dust = 1); return; }
      if (k === 'review'){ if (!B.review && reviewQ()) spend('You pull out a review card. Your next strike asks a question you got wrong before.', () => B.review = 1); return; }
      if (k === 'recall'){ recall(); return; }
      if (ORBS.includes(k)){ orbMenu(); return; }
      if (['potion', 'super', 'revive', 'tonic'].includes(k)) useOn(k, 'back'); return; }
    if (a === 'orb'){ orbMenu(); return; }
    if (a.startsWith('orbt')){ throwOrb(a.slice(4)); return; }
    if (a === 'stunned' && !B.busy){ B.busy = true; turn({kind: 'stunned'}); return; }
    if (a === 'dig' && !B.busy){ B.busy = true; turn({kind: 'dig'}); return; }
    if (a === 'run' && !B.busy && B.kind === 'wild' && !B.elite && !B.tut){ B.over = true; save(); finishStop(`You slipped away from the wild ${esc(mbName(fo()))}.`); return; }
  }
  return {start, act: actClick, answer(){}, next(){}, peek: () => ({J, B})};   // peek: read-only look for automated play tests
})();

/* ---- scenery ---- */
// the six regions' backdrops (also behind the map, a little calmer there), with each region's second version
// laid over its first: mist on the meadow, a storm on the shore, the echo caves' violet dark, ash in the air, the
// moon over the grove, and the spire's crackling sky
function mbBg(ri, map, v){
  if (ri === 5) return mbBgCity(map, v);
  const base = ri === 2 ? mbBgCaves(map) : ri === 4 ? mbBgWoods(map) : mbBgOld([0, 1, 0, 2, 0, 3][ri] || 0, map);
  return base + (v ? mbBgV1(ri, map) : '');
}
function mbBgCaves(map){
  return `<defs><linearGradient id="mbS4c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#14202e"/><stop offset="1" stop-color="#2e4a5e"/></linearGradient><linearGradient id="mbG4c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a5a6a"/><stop offset="1" stop-color="#2a3442"/></linearGradient></defs>
    <rect width="1440" height="420" fill="url(#mbS4c)"/>
    <path d="M0 0 H1440 V70 ${Array.from({length: 18}, (_, k) => `L${1440 - k * 80 - 40} ${70 + (k % 3 + 1) * 26} L${1440 - k * 80 - 80} 70`).join(' ')} Z" fill="#0e1620"/>
    <path d="M0 200 L120 150 L260 196 L380 140 L520 200 L660 160 L800 206 L960 150 L1100 200 L1240 156 L1440 196 V240 H0Z" fill="#22303e"/>
    ${[[180, 196, 1], [430, 186, .8], [760, 200, 1.1], [1060, 190, .9], [1320, 196, 1]].map(([x, y, s], k) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0 L-16 -44 L-4 -70 L8 -46 L18 0Z" fill="#4fc3e8" opacity=".9"/><path d="M-4 -70 L8 -46 L2 0 L0 0Z" fill="#bff0ff" opacity=".8"/><path d="M14 0 L24 -30 L32 -4Z" fill="#7cd8f2"/><ellipse cy="2" rx="40" ry="10" fill="#4fc3e8" opacity=".25" class="${k % 2 ? 'rc-tw' : ''}"/></g>`).join('')}
    <path d="M0 222 Q360 204 720 226 T1440 218 V420 H0Z" fill="url(#mbG4c)"/>
    <g>${Array.from({length: 26}, (_, k) => { const x = (k * 163) % 1440, y = 250 + (k * 59) % 160; return k % 3 ? `<ellipse cx="${x}" cy="${y}" rx="${10 + k % 4 * 5}" ry="4" fill="#3a4856"/>` : `<path d="M${x} ${y} l6 -18 l6 18Z" fill="#7cd8f2" opacity=".85"/>`; }).join('')}</g>
    ${map ? '' : Array.from({length: 10}, (_, k) => `<circle class="mb-ember" style="--lx:${80 + k * 140}px;animation-delay:${-k * .9}s" r="2" fill="#bff0ff"/>`).join('')}`;
}
function mbBgWoods(map){
  return `<defs><linearGradient id="mbS5w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c1430"/><stop offset="1" stop-color="#4a3a6a"/></linearGradient><linearGradient id="mbG5w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a3a4a"/><stop offset="1" stop-color="#22202e"/></linearGradient></defs>
    <rect width="1440" height="420" fill="url(#mbS5w)"/>
    ${Array.from({length: 30}, (_, k) => `<circle cx="${(k * 137) % 1440}" cy="${(k * 41) % 140}" r="${k % 5 ? 1.2 : 2.4}" fill="#e8dcff" class="${k % 6 ? '' : 'rc-tw'}"/>`).join('')}
    <g fill="#2a2240">${Array.from({length: 14}, (_, k) => { const x = k * 110 + 20, h = 120 + (k * 37) % 60; return `<path d="M${x} 220 L${x + 50} ${220 - h} L${x + 100} 220Z"/>`; }).join('')}</g>
    <g>${Array.from({length: 11}, (_, k) => { const x = 60 + k * 136, y = 214 + (k % 2) * 8; return `<g transform="translate(${x} ${y})"><rect x="-7" y="-10" width="14" height="40" fill="#2e2030"/><path d="M0 -110 L-44 -6 L44 -6Z M0 -140 L-34 -56 L34 -56Z" fill="#3a2e58"/></g>`; }).join('')}</g>
    <path d="M0 226 Q360 208 720 230 T1440 222 V420 H0Z" fill="url(#mbG5w)"/>
    <g>${Array.from({length: 18}, (_, k) => { const x = (k * 157) % 1440, y = 256 + (k * 61) % 150; return k % 3 ? `<path d="M${x} ${y} q3 -10 6 0 q3 -12 6 0" stroke="#4a4060" stroke-width="2.5" fill="none"/>` : `<g transform="translate(${x} ${y})"><rect x="-2" y="-8" width="4" height="10" fill="#d8cce8"/><ellipse cy="-9" rx="9" ry="5" fill="#9b6ae0"/><circle cx="-3" cy="-10" r="1.4" fill="#fff"/></g>`; }).join('')}</g>
    ${map ? '' : `<g>${[[300, 150], [880, 140], [1180, 160]].map(([x, y], k) => `<g class="rc-tw" style="animation-delay:${-k}s"><circle cx="${x}" cy="${y}" r="3" fill="#ffe36a"/><circle cx="${x + 12}" cy="${y}" r="3" fill="#ffe36a"/></g>`).join('')}</g>`}`;
}
function mbBgV1(ri, map){
  if (ri === 0) return `<rect width="1440" height="420" fill="#eef3f6" opacity=".38"/>${[120, 200, 290].map((y, k) => `<path class="rc-sway" d="M-40 ${y} Q360 ${y - 24} 720 ${y} T1480 ${y}" stroke="#fff" stroke-width="${30 - k * 6}" fill="none" opacity=".35"/>`).join('')}`;
  if (ri === 1) return `<rect width="1440" height="420" fill="#1e2a44" opacity=".42"/>${map ? '' : `<g class="mb-rain" stroke="#c8d8f0" stroke-width="2" opacity=".5">${Array.from({length: 50}, (_, k) => `<path d="M${(k * 97) % 1440} ${(k * 61) % 400} l-10 24"/>`).join('')}</g><path class="mb-bolt" d="M300 0 L280 70 L300 70 L262 160 L320 60 L300 60 L326 0Z" fill="#fff6a8"/>`}`;
  if (ri === 2) return `<rect width="1440" height="420" fill="#3a1a5a" opacity=".38"/>${[200, 640, 1100].map((x, k) => `<circle cx="${x}" cy="${150 + k * 20}" r="${60 + k * 10}" fill="none" stroke="#b89cff" stroke-width="2" opacity=".25" class="rc-tw"/>`).join('')}`;
  if (ri === 3) return `<rect width="1440" height="420" fill="#6a6466" opacity=".4"/>${map ? '' : Array.from({length: 26}, (_, k) => `<circle class="mb-leaf" style="--lx:${(k * 59) % 1440}px;animation-delay:${-k * .5}s" r="2.5" fill="#bdb6b2"/>`).join('')}`;
  if (ri === 4) return `<rect width="1440" height="420" fill="#1a2a5a" opacity=".3"/><circle cx="1180" cy="80" r="46" fill="#f4f0ff"/><circle cx="1180" cy="80" r="80" fill="#f4f0ff" opacity=".15"/><circle cx="1166" cy="70" r="8" fill="#d8d0ee"/>`;
  return `<rect width="1440" height="420" fill="#ffd34d" opacity=".12"/>${map ? '' : '<path class="mb-bolt" d="M420 0 L390 90 L420 90 L370 200 L450 80 L420 80 L460 0Z" fill="#fff6a8"/>'}`;
}
function mbBgOld(ri, map){
  if (ri === 0) return `<defs><linearGradient id="mbS0" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7cc8ff"/><stop offset="1" stop-color="#e6f7ff"/></linearGradient><linearGradient id="mbG0" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9edb6e"/><stop offset="1" stop-color="#5fae45"/></linearGradient></defs>
    <rect width="1440" height="420" fill="url(#mbS0)"/><circle cx="1260" cy="64" r="40" fill="#fff6c0"/><circle cx="1260" cy="64" r="64" fill="#fff6c0" opacity=".3"/>
    ${rcClouds([[200, 60, .9], [700, 40, .7], [1050, 80, .8]])}${map ? '' : rcFlock(500, 60, -4)}
    <path d="M0 170 Q180 110 380 160 T780 150 T1180 140 T1440 160 V240 H0Z" fill="#b6e08e"/><path d="M0 200 Q240 160 520 196 T1040 186 T1440 196 V260 H0Z" fill="#8fcf6a"/>
    <g>${Array.from({length: 16}, (_, k) => { const x = 40 + k * 92, y = 196 + (k % 3) * 6; return `<g transform="translate(${x} ${y})"><rect x="-4" y="-6" width="8" height="22" fill="#6e4c2e"/><g class="rc-sway" style="animation-delay:${-k * .3}s"><circle cy="-22" r="22" fill="#4c9a36"/><circle cx="-12" cy="-12" r="14" fill="#56a83e"/><circle cx="12" cy="-14" r="15" fill="#62b84a"/></g></g>`; }).join('')}</g>
    <path d="M0 220 Q360 200 720 222 T1440 216 V420 H0Z" fill="url(#mbG0)"/>
    <g>${Array.from({length: 40}, (_, k) => { const x = (k * 151) % 1440, y = 240 + (k * 67) % 170; return k % 3 ? `<path d="M${x} ${y} q3 -10 6 0 q3 -12 6 0" stroke="#4f9a3a" stroke-width="2.5" fill="none"/>` : `<circle cx="${x}" cy="${y}" r="4" fill="${['#ff7aa8', '#ffd34d', '#fff'][k % 3]}"/>`; }).join('')}</g>
    ${map ? '' : Array.from({length: 7}, (_, k) => `<path class="mb-leaf" style="--lx:${100 + k * 200}px;animation-delay:${-k * 1.3}s" d="M0 -8 Q8 0 0 8 Q-8 0 0 -8Z" fill="#7fd35a"/>`).join('')}`;
  if (ri === 1) return `<defs><linearGradient id="mbS1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#66c2ff"/><stop offset="1" stop-color="#fff1d6"/></linearGradient><linearGradient id="mbW1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2aa6d8"/><stop offset="1" stop-color="#6fd6e8"/></linearGradient></defs>
    <rect width="1440" height="420" fill="url(#mbS1)"/><circle cx="1180" cy="70" r="44" fill="#fff4c2"/>${rcClouds([[260, 70, .8], [880, 50, .9]])}${map ? '' : rcFlock(620, 80, -9)}
    <path d="M980 160 Q1040 110 1100 150 Q1130 130 1170 160Z" fill="#5aa86a"/><rect y="156" width="1440" height="80" fill="url(#mbW1)"/>
    <g class="mb-wave">${Array.from({length: 24}, (_, k) => `<path d="M${k * 80 - 240} ${176 + (k % 2) * 18} q20 -8 40 0 t40 0" stroke="#fff" stroke-width="3" fill="none" opacity=".7"/>`).join('')}</g>
    <path d="M0 230 Q360 206 720 226 T1440 222 V420 H0Z" fill="#f4dca0"/><path d="M0 236 Q360 214 720 232 T1440 228" stroke="#fff" stroke-width="6" fill="none" opacity=".7"/>
    <g transform="translate(110 250)"><path d="M0 0 Q14 -80 4 -160" stroke="#8a5a2e" stroke-width="14" fill="none" stroke-linecap="round"/><g class="rc-sway">${[-60, -20, 20, 60, 100].map(a => `<path d="M4 -160 Q${(Math.cos(a * Math.PI / 180) * 70).toFixed(0)} ${(-160 - Math.sin(a * Math.PI / 180) * 40).toFixed(0)} ${(Math.cos(a * Math.PI / 180) * 110).toFixed(0)} ${(-140 + Math.abs(Math.sin(a * Math.PI / 180)) * 10).toFixed(0)}" stroke="#3f9a3a" stroke-width="12" fill="none" stroke-linecap="round"/>`).join('')}</g></g>
    <g>${Array.from({length: 24}, (_, k) => { const x = (k * 173) % 1440, y = 270 + (k * 53) % 140; return k % 4 ? `<circle cx="${x}" cy="${y}" r="2.5" fill="#d9b874"/>` : `<path d="M${x} ${y} q8 -10 16 0 q-8 6 -16 0Z" fill="#ffb3a8" stroke="#c0625a" stroke-width="1.5"/>`; }).join('')}</g>`;
  if (ri === 2) return `<defs><linearGradient id="mbS2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a1a2e"/><stop offset="1" stop-color="#c2552a"/></linearGradient><linearGradient id="mbG2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a3a36"/><stop offset="1" stop-color="#2a2020"/></linearGradient></defs>
    <rect width="1440" height="420" fill="url(#mbS2)"/>
    <path d="M520 220 L700 40 L760 40 L940 220Z" fill="#3a2a2a"/><path d="M690 52 Q730 30 770 52 L760 40 L700 40Z" fill="#ff7a2e"/><path d="M700 40 Q718 120 690 220 M760 40 Q748 130 780 220" stroke="#ff8a2e" stroke-width="10" fill="none" opacity=".85"/>
    ${[0, 1, 2].map(k => `<circle class="rc-puff" style="animation-delay:${-k * .8}s;animation-duration:3s" cx="730" cy="20" r="${18 + k * 6}" fill="#6a5a5a" opacity=".7"/>`).join('')}
    <path d="M0 200 L160 130 L300 190 L420 150 L560 220 Z" fill="#4a3434"/><path d="M900 220 L1040 140 L1180 200 L1300 150 L1440 190 V220Z" fill="#4a3434"/>
    <path d="M0 220 Q360 200 720 224 T1440 216 V420 H0Z" fill="url(#mbG2)"/>
    <path d="M60 300 Q300 280 420 330 T760 340 Q900 300 1100 360 T1440 330" stroke="#ff6a1e" stroke-width="10" fill="none" opacity=".75"/><path d="M60 300 Q300 280 420 330 T760 340 Q900 300 1100 360 T1440 330" stroke="#ffd34d" stroke-width="3" fill="none"/>
    ${map ? '' : Array.from({length: 14}, (_, k) => `<circle class="mb-ember" style="--lx:${60 + k * 100}px;animation-delay:${-k * .7}s" r="${2 + (k % 3)}" fill="#ffb02e"/>`).join('')}`;
  return `<defs><linearGradient id="mbS3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1e2a44"/><stop offset="1" stop-color="#5a6a8c"/></linearGradient><linearGradient id="mbG3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7d8798"/><stop offset="1" stop-color="#4a5262"/></linearGradient></defs>
    <rect width="1440" height="420" fill="url(#mbS3)"/>
    ${map ? '' : '<path class="mb-bolt" d="M900 0 L870 80 L900 80 L850 190 L930 70 L900 70 L940 0Z" fill="#fff6a8"/>'}
    <g fill="#3a4258">${[[160, 40], [520, 30], [940, 46], [1240, 36]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="170" ry="40"/><ellipse cx="${x + 70}" cy="${y + 20}" rx="120" ry="34"/>`).join('')}</g>
    <path d="M0 220 L140 110 L260 180 L420 80 L560 190 L700 120 L840 200 L1000 90 L1140 180 L1300 110 L1440 170 V240 H0Z" fill="#59627a"/>
    <path d="M420 80 L380 116 L410 112 L440 120Z M1000 90 L966 120 L1000 116 L1030 124Z M140 110 L112 134 L146 130Z M1300 110 L1270 134 L1306 132Z" fill="#eef3ff"/>
    <path d="M0 226 Q360 206 720 228 T1440 222 V420 H0Z" fill="url(#mbG3)"/>
    <g fill="#eef3ff" opacity=".8">${Array.from({length: 18}, (_, k) => `<ellipse cx="${(k * 181) % 1440}" cy="${250 + (k * 47) % 160}" rx="${14 + k % 4 * 6}" ry="4"/>`).join('')}</g>
    ${map ? '' : `<g class="mb-rain" stroke="#b8c8e8" stroke-width="2" opacity=".55">${Array.from({length: 60}, (_, k) => `<path d="M${(k * 97) % 1440} ${(k * 61) % 400} l-8 22"/>`).join('')}</g>`}`;
}
function mbPad(x, y, rx, ry, ri){
  const c = [['#7cc35a', '#4f9a3a'], ['#f6e2b0', '#c9a868'], ['#4a5a6a', '#4fc3e8'], ['#5a4a46', '#ff7a2e'], ['#3a3048', '#7b52c4'], ['#9aa4b8', '#eef3ff']][ri] || ['#7cc35a', '#4f9a3a'];
  return `<g transform="translate(${x} ${y})"><ellipse cy="10" rx="${rx + 10}" ry="${ry + 8}" fill="rgba(0,0,0,.25)"/><ellipse rx="${rx}" ry="${ry}" fill="${c[0]}" stroke="${c[1]}" stroke-width="6"/><ellipse cx="${-rx * .25}" cy="${-ry * .2}" rx="${rx * .5}" ry="${ry * .4}" fill="#fff" opacity=".18"/></g>`;
}
function campScene(){ return `<svg class="rc-scene" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="1440" height="420" fill="#1e2440"/>${Array.from({length: 40}, (_, k) => `<circle cx="${(k * 137) % 1440}" cy="${(k * 53) % 200}" r="${k % 5 ? 1.5 : 3}" fill="#fff" class="${k % 6 ? '' : 'rc-tw'}"/>`).join('')}<path d="M0 260 Q720 220 1440 262 V420 H0Z" fill="#2e4a2a"/>
  <g transform="translate(560 300)"><path d="M-120 40 L0 -120 L120 40Z" fill="#d07a12" stroke="#5a3408" stroke-width="6"/><path d="M-20 40 L0 -20 L20 40Z" fill="#3a2008"/></g>
  <g transform="translate(860 330)"><path d="M-40 20 L40 0 M-40 0 L40 20" stroke="#6e4c2e" stroke-width="12" stroke-linecap="round"/><g class="mb-fire">${mbFlame(0, -24, 2.4, '#ff8a2e', '#ffe066')}</g><circle r="160" fill="#ffb02e" opacity=".08"/></g></svg>`; }
// the shop: shelves of goods on the back wall, a shopkeeper behind the counter and a sign over their head
function shopScene(){
  const ink = '#2a2230', shelf = (x0, y, goods) => `<rect x="${x0}" y="${y}" width="400" height="14" rx="3" fill="#8a5a2e" stroke="${ink}" stroke-width="3"/><path d="M${x0 + 20} ${y + 14} v16 h14 M${x0 + 380} ${y + 14} v16 h-14" stroke="${ink}" stroke-width="4" fill="none"/>
    ${goods.map((k, n) => `<g transform="translate(${x0 + 44 + n * 78} ${y - 24}) scale(1.5)">${mbItemIcon(k, true)}</g>`).join('')}`;
  const jar = (x, y, c) => `<g transform="translate(${x} ${y})"><rect x="-14" y="-34" width="28" height="34" rx="6" fill="${c}" opacity=".85" stroke="${ink}" stroke-width="3"/><rect x="-16" y="-40" width="32" height="8" rx="2" fill="#8a5a2e" stroke="${ink}" stroke-width="2.5"/></g>`;
  const plant = x => `<g transform="translate(${x} 336)"><path d="M-22 0 L-18 -34 H18 L22 0Z" fill="#c0563a" stroke="${ink}" stroke-width="3"/>${[-34, -12, 10, 30].map((a, n) => `<path d="M0 -34 Q${a} ${-80 - n % 2 * 20} ${a * 1.6} ${-60 - n * 6}" stroke="#3f8a2e" stroke-width="9" fill="none" stroke-linecap="round"/>`).join('')}</g>`;
  return `<svg class="rc-scene" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <rect width="1440" height="420" fill="#f3e2c0"/>${Array.from({length: 24}, (_, k) => `<rect x="${k * 60}" y="0" width="30" height="236" fill="#ead3a8" opacity=".5"/>`).join('')}
  <rect y="236" width="1440" height="100" fill="#d9b98a"/><rect y="232" width="1440" height="8" fill="#a8784a"/>
  <rect y="336" width="1440" height="84" fill="#b07a48"/>${Array.from({length: 12}, (_, k) => `<rect x="${k * 120}" y="336" width="118" height="84" fill="${k % 2 ? '#a06c3c' : '#b07a48'}"/>`).join('')}
  <path d="M0 0 H1440 V34 H0Z" fill="#c0392b"/>${Array.from({length: 16}, (_, k) => `<path d="M${k * 90} 34 q45 26 90 0" fill="${k % 2 ? '#fff7e6' : '#c0392b'}" stroke="#8a2318" stroke-width="2"/>`).join('')}
  <rect x="80" y="66" width="440" height="150" rx="6" fill="#c9a06a" opacity=".55"/><rect x="920" y="66" width="440" height="150" rx="6" fill="#c9a06a" opacity=".55"/>
  ${shelf(100, 130, ['potion', 'super', 'snack', 'focus', 'charm'])}${shelf(100, 210, ['revive', 'gold', 'silver', 'potion', 'snack'])}
  ${shelf(940, 130, ['charm', 'silver', 'super', 'revive', 'potion'])}${jar(980, 210, '#ffb3c8')}${jar(1040, 210, '#9fd8ff')}${jar(1100, 210, '#c8f0a0')}${jar(1160, 210, '#ffe08a')}${jar(1220, 210, '#d8c4ff')}${jar(1280, 210, '#ffb3c8')}
  <path d="M690 0 V70 M750 0 V70" stroke="#5a3408" stroke-width="4"/>
  <g transform="translate(720 96)"><rect x="-96" y="-30" width="192" height="60" rx="10" fill="#8a5a2e" stroke="${ink}" stroke-width="4"/><rect x="-86" y="-20" width="172" height="40" rx="6" fill="#ffe9a8"/>
    <text y="12" text-anchor="middle" font-family="'Baloo 2',Fredoka,sans-serif" font-weight="800" font-size="32" fill="#c0392b" stroke="${ink}" stroke-width="1.5">SHOP</text></g>
  <g transform="translate(720 250)"><path d="M-70 40 Q-70 -40 0 -46 Q70 -40 70 40Z" fill="#3f7ac0" stroke="${ink}" stroke-width="4"/><path d="M-36 40 V-10 Q0 -22 36 -10 V40Z" fill="#fff7e6" stroke="${ink}" stroke-width="3"/>
    <circle cy="-82" r="40" fill="#f3d2b0" stroke="${ink}" stroke-width="4"/><path d="M-44 -96 Q0 -150 44 -96 Q0 -112 -44 -96Z" fill="#c0392b" stroke="${ink}" stroke-width="3.5"/><rect x="-50" y="-100" width="100" height="10" rx="5" fill="#8a2318"/>
    <circle cx="-14" cy="-84" r="4.5" fill="${ink}"/><circle cx="14" cy="-84" r="4.5" fill="${ink}"/><path d="M-14 -66 Q0 -54 14 -66" stroke="${ink}" stroke-width="3.5" fill="none" stroke-linecap="round"/><circle cx="-26" cy="-70" r="6" fill="#ff9aa8" opacity=".6"/><circle cx="26" cy="-70" r="6" fill="#ff9aa8" opacity=".6"/></g>
  <rect x="360" y="262" width="720" height="22" rx="6" fill="#a8784a" stroke="${ink}" stroke-width="4"/><rect x="376" y="284" width="688" height="70" fill="#8a5a2e" stroke="${ink}" stroke-width="4"/>
  ${[0, 1, 2, 3].map(n => `<rect x="${396 + n * 168}" y="296" width="148" height="46" rx="6" fill="#7a4e26" stroke="#5a3408" stroke-width="3"/>`).join('')}
  <g transform="translate(470 262)"><rect x="-44" y="-46" width="88" height="46" rx="6" fill="#56628a" stroke="${ink}" stroke-width="3.5"/><rect x="-32" y="-38" width="64" height="16" rx="3" fill="#bfe8c0"/><text x="0" y="-25" text-anchor="middle" font-family="monospace" font-weight="700" font-size="13" fill="#2a5a2e">$$$</text>${[0, 1, 2].map(n => `<rect x="${-30 + n * 22}" y="-16" width="16" height="10" rx="2" fill="#e8e2d0"/>`).join('')}</g>
  <g transform="translate(980 262)"><ellipse cy="-2" rx="22" ry="5" fill="#8a6a2a"/><path d="M-18 -4 Q-18 -30 0 -30 Q18 -30 18 -4Z" fill="#ffd34d" stroke="${ink}" stroke-width="3"/><circle cy="-34" r="4" fill="#ffd34d" stroke="${ink}" stroke-width="2.5"/></g>
  <g transform="translate(880 262) scale(1.4)">${mbItemIcon('charm', true)}</g>
  ${plant(70)}${plant(1370)}</svg>`; }
function eventScene(k, ri, v){ return `<svg class="rc-scene" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${mbBg(ri || 0, true, v)}<g transform="translate(720 280)">${{
  egg: '<ellipse cy="10" rx="90" ry="18" fill="#000" opacity=".2"/><path d="M0 -110 Q70 -100 70 -10 Q70 30 0 30 Q-70 30 -70 -10 Q-70 -100 0 -110Z" fill="#fff6e4" stroke="#2a2230" stroke-width="6"/><path d="M-40 -60 l20 10 l14 -14 l18 14 l20 -10" stroke="#e0457a" stroke-width="6" fill="none"/><circle cx="30" cy="-20" r="10" fill="#7cc8ff"/><circle cx="-26" cy="-2" r="8" fill="#ffd34d"/>',
  cave: '<path d="M-240 40 Q-200 -160 0 -170 Q200 -160 240 40Z" fill="#5a5a66" stroke="#2a2230" stroke-width="6"/><path d="M-90 40 Q-80 -90 0 -96 Q80 -90 90 40Z" fill="#1a1620"/><circle cx="-30" cy="-40" r="6" fill="#ffe27a"/><circle cx="30" cy="-40" r="6" fill="#ffe27a"/>',
  sage: '<ellipse cy="40" rx="80" ry="14" fill="#000" opacity=".2"/><path d="M-50 40 L-30 -80 L30 -80 L50 40Z" fill="#4b3f8a" stroke="#2a2230" stroke-width="6"/><circle cy="-110" r="34" fill="#f3d2b0" stroke="#2a2230" stroke-width="6"/><path d="M-30 -96 Q0 -40 30 -96" fill="#fff" stroke="#2a2230" stroke-width="4"/><path d="M-46 -130 L0 -200 L46 -130Z" fill="#4b3f8a" stroke="#2a2230" stroke-width="6"/><path d="M70 40 L90 -140" stroke="#8a5a2e" stroke-width="10" stroke-linecap="round"/><circle cx="92" cy="-146" r="14" fill="#7cc8ff" stroke="#2a2230" stroke-width="4"/>',
  satchel: '<ellipse cy="40" rx="110" ry="14" fill="#000" opacity=".2"/><path d="M-60 -70 Q0 -130 60 -70" stroke="#6e4c2e" stroke-width="10" fill="none"/><rect x="-90" y="-70" width="180" height="110" rx="18" fill="#a0683a" stroke="#2a2230" stroke-width="6"/><path d="M-90 -40 Q0 0 90 -40 V-60 Q90 -70 80 -70 H-80 Q-90 -70 -90 -60Z" fill="#c98a4a" stroke="#2a2230" stroke-width="6"/><rect x="-18" y="-34" width="36" height="30" rx="6" fill="#ffd34d" stroke="#2a2230" stroke-width="5"/><circle cy="-21" r="5" fill="#2a2230"/>',
  berries: '<circle r="110" cy="-40" fill="#3f8a2e" stroke="#2a2230" stroke-width="6"/>' + Array.from({length: 14}, (_, i) => `<circle cx="${Math.round(Math.cos(i * 2.4) * 70)}" cy="${Math.round(-40 + Math.sin(i * 2.4) * 70)}" r="12" fill="#c0306a" stroke="#2a2230" stroke-width="3"/>`).join(''),
}[k]}</g></svg>`; }
const mbItemIcon = (k, raw, size) => { const s = {
  potion: '<path d="M-6 -16 h12 v6 l8 10 v14 q0 4 -4 4 h-20 q-4 0 -4 -4 v-14 l8 -10Z" fill="#ff7aa8" stroke="#2a2230" stroke-width="2.5"/><rect x="-7" y="-20" width="14" height="5" fill="#8a5a2e"/>',
  super: '<path d="M-6 -16 h12 v6 l8 10 v14 q0 4 -4 4 h-20 q-4 0 -4 -4 v-14 l8 -10Z" fill="#7b52c4" stroke="#2a2230" stroke-width="2.5"/><rect x="-7" y="-20" width="14" height="5" fill="#ffd34d"/><path d="M-4 4 h8 M0 0 v8" stroke="#fff" stroke-width="3"/>',
  revive: '<path d="M0 -16 L5 -5 L17 -4 L8 4 L11 16 L0 10 L-11 16 L-8 4 L-17 -4 L-5 -5Z" fill="#ffd34d" stroke="#2a2230" stroke-width="2.5"/>',
  focus: '<rect x="-9" y="-16" width="18" height="32" rx="5" fill="#2f86e0" stroke="#2a2230" stroke-width="2.5"/><path d="M2 -8 l-6 9 h6 l-4 9" stroke="#ffe14d" stroke-width="3" fill="none"/>',
  charm: '<circle r="14" cy="2" fill="#8fd8f4" stroke="#2a2230" stroke-width="2.5"/><path d="M0 -12 Q-8 2 0 16 M0 -12 Q8 2 0 16" fill="none" stroke="#3a8fb8" stroke-width="2"/><ellipse cx="-5" cy="-4" rx="4" ry="2.6" fill="#fff" opacity=".85"/><rect x="-6" y="-17" width="12" height="6" rx="2" fill="#5a6b7a" stroke="#2a2230" stroke-width="2"/><circle cy="-14" r="1.8" fill="#fff"/>',
  silver: '<circle r="14" cy="2" fill="#dfe5ec" stroke="#2a2230" stroke-width="2.5"/><path d="M0 -12 Q-8 2 0 16 M0 -12 Q8 2 0 16" fill="none" stroke="#8794a3" stroke-width="2"/><ellipse cx="-5" cy="-4" rx="4" ry="2.6" fill="#fff" opacity=".85"/><rect x="-6" y="-17" width="12" height="6" rx="2" fill="#4c5a69" stroke="#2a2230" stroke-width="2"/><circle cy="-14" r="1.8" fill="#fff"/>',
  tonic: '<path d="M-5 -17 h10 v7 q9 4 9 14 q0 13 -14 13 q-14 0 -14 -13 q0 -10 9 -14Z" fill="#3fc1a8" stroke="#2a2230" stroke-width="2.5"/><rect x="-6" y="-21" width="12" height="5" rx="1" fill="#e8e0cc" stroke="#2a2230" stroke-width="2.5"/><path d="M-6 3 h12 M0 -3 v12" stroke="#fff" stroke-width="3"/>',
  review: '<rect x="-15" y="-12" width="30" height="24" rx="3" fill="#fff6e4" stroke="#2a2230" stroke-width="2.5" transform="rotate(-8)"/><path d="M-9 -3 h14 M-9 3 h10" stroke="#8a8478" stroke-width="2.5" transform="rotate(-8)"/><path d="M5 2 q8 -8 10 4 l-3 -1 m3 1 l2 -3" stroke="#e5383b" stroke-width="3" fill="none" stroke-linecap="round"/>',
  tea: '<path d="M-14 -6 h22 v8 q0 12 -11 12 q-11 0 -11 -12Z" fill="#9bd47a" stroke="#2a2230" stroke-width="2.5"/><path d="M8 -2 q8 0 8 6 q0 6 -9 6" stroke="#2a2230" stroke-width="2.5" fill="none"/><path d="M-8 -11 q3 -4 0 -8 M-1 -11 q3 -4 0 -8" stroke="#8a8478" stroke-width="2" fill="none"/><rect x="-16" y="14" width="26" height="3" rx="1.5" fill="#2a2230"/>',
  gold: '<circle r="14" cy="2" fill="#ffd54a" stroke="#2a2230" stroke-width="2.5"/><path d="M0 -12 Q-8 2 0 16 M0 -12 Q8 2 0 16" fill="none" stroke="#b07a10" stroke-width="2"/><ellipse cx="-5" cy="-4" rx="4" ry="2.6" fill="#fff" opacity=".85"/><rect x="-6" y="-17" width="12" height="6" rx="2" fill="#7a4a08" stroke="#2a2230" stroke-width="2"/><circle cy="-14" r="1.8" fill="#fff"/><path d="M11 -12 l2 -4 l2 4 l4 2 l-4 2 l-2 4 l-2 -4 l-4 -2Z" fill="#fff"/>',
  dust: '<path d="M-10 -14 h20 l-3 8 q8 4 8 12 q0 10 -15 10 q-15 0 -15 -10 q0 -8 8 -12Z" fill="#c9a6ff" stroke="#2a2230" stroke-width="2.5"/><circle cx="-5" cy="4" r="1.8" fill="#fff"/><circle cx="3" cy="8" r="1.8" fill="#fff"/><circle cx="6" cy="0" r="1.8" fill="#fff"/><circle cx="-1" cy="-2" r="1.8" fill="#fff"/><circle cx="-7" cy="10" r="1.8" fill="#fff"/>',
  recall: '<rect x="-12" y="-15" width="22" height="28" rx="3" fill="#7cc8ff" stroke="#2a2230" stroke-width="2.5" transform="rotate(10 0 0)"/><rect x="-14" y="-14" width="22" height="28" rx="3" fill="#2f86e0" stroke="#2a2230" stroke-width="2.5"/><path d="M-6 -3 h8 M-2 -7 v8" stroke="#fff" stroke-width="3"/><path d="M-8 8 h12" stroke="#fff" stroke-width="2.5"/>',
  glass: '<circle cx="-4" cy="-4" r="11" fill="#d8f0ff" stroke="#2a2230" stroke-width="2.5"/><path d="M4 4 l11 11" stroke="#2a2230" stroke-width="5" stroke-linecap="round"/><path d="M-10 -4 h12" stroke="#e5383b" stroke-width="2.5"/>',
  second: '<circle cx="-7" cy="0" r="7" fill="#fff" stroke="#2a2230" stroke-width="2.5"/><circle cx="8" cy="0" r="7" fill="#fff" stroke="#2a2230" stroke-width="2.5"/><circle cx="-6" cy="1" r="3" fill="#2a2230"/><circle cx="9" cy="1" r="3" fill="#2a2230"/><path d="M-12 -12 a14 14 0 0 1 22 -2 l2 -5 m-2 5 l-5 -1" stroke="#2f86e0" stroke-width="2.5" fill="none" stroke-linecap="round"/>',
  hourglass: '<path d="M-11 -16 h22 M-11 16 h22" stroke="#8a5a2e" stroke-width="4" stroke-linecap="round"/><path d="M-8 -14 q0 10 8 14 q-8 4 -8 14 h16 q0 -10 -8 -14 q8 -4 8 -14Z" fill="#fff6e4" stroke="#2a2230" stroke-width="2.5"/><path d="M-5 13 q5 -6 10 0Z" fill="#ffb02e"/><path d="M-5 -10 h10 q-2 5 -5 7 q-3 -2 -5 -7Z" fill="#ffb02e"/>',
  swap: '<circle r="15" fill="#ffb02e" stroke="#2a2230" stroke-width="2.5"/><path d="M-7 -4 h12 l-4 -4 M7 4 h-12 l4 4" stroke="#2a2230" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  crest: '<path d="M0 -17 L15 -10 V2 Q15 13 0 18 Q-15 13 -15 2 V-10Z" fill="#e0457a" stroke="#2a2230" stroke-width="2.5"/><path d="M0 -8 L4 0 L0 8 L-4 0Z" fill="#fff"/>',
  band: '<ellipse rx="16" ry="9" fill="none" stroke="#2a2230" stroke-width="8"/><ellipse rx="16" ry="9" fill="none" stroke="#ffd34d" stroke-width="4.5"/><path d="M-4 -12 l6 -6 l-2 6 h5 l-7 7 l2 -6Z" fill="#e5383b" stroke="#2a2230" stroke-width="2.5" stroke-width="1.5"/>',
  scarf: '<path d="M-15 -8 q15 -8 30 0 v6 q-15 -8 -30 0Z" fill="#ff7aa8" stroke="#2a2230" stroke-width="2.5"/><path d="M4 -4 l3 18 l6 -2 l-3 -14" fill="#ff7aa8" stroke="#2a2230" stroke-width="2.5"/><path d="M5 6 h6 M6 11 h6" stroke="#fff" stroke-width="2"/>',
  mix: '<path d="M-13 -8 h26 l-3 22 h-20Z" fill="#c98a4a" stroke="#2a2230" stroke-width="2.5"/><path d="M-13 -8 l4 -6 h18 l4 6" fill="#e8c08a" stroke="#2a2230" stroke-width="2.5"/><circle cx="-5" cy="2" r="3" fill="#6e4c2e"/><circle cx="4" cy="6" r="3" fill="#ffd34d"/><circle cx="3" cy="-2" r="2.5" fill="#e5383b"/>',
  lens: '<circle r="14" fill="#7b52c4" stroke="#2a2230" stroke-width="2.5"/><circle r="8" fill="#c9b6ff" stroke="#2a2230" stroke-width="2.5"/><circle cx="-3" cy="-3" r="2.5" fill="#fff"/><path d="M0 -14 v-4 M0 14 v4 M-14 0 h-4 M14 0 h4" stroke="#2a2230" stroke-width="2.5"/>',
  hide: '<path d="M-15 -10 Q0 -18 15 -10 L13 10 Q0 18 -13 10Z" fill="#a07a52" stroke="#2a2230" stroke-width="2.5"/><path d="M-8 -6 q3 3 0 6 M2 -8 q3 4 0 8 M8 0 q2 3 0 6" stroke="#6e4c2e" stroke-width="2" fill="none"/>',
  coin: '<circle r="15" fill="#ffd34d" stroke="#2a2230" stroke-width="2.5"/><circle r="10" fill="none" stroke="#d4a017" stroke-width="2"/><path d="M0 -6 c4 -4 9 0 0 8 c-9 -8 -4 -12 0 -8Z" fill="#3f8f3a" stroke="#2a2230" stroke-width="1.5"/><path d="M0 2 v6" stroke="#2a2230" stroke-width="2"/>',
  glasses: '<circle cx="-8" cy="2" r="7" fill="#d8f0ff" stroke="#2a2230" stroke-width="2.5"/><circle cx="8" cy="2" r="7" fill="#d8f0ff" stroke="#2a2230" stroke-width="2.5"/><path d="M-1 1 q1 -2 2 0 M-15 0 l-4 -4 M15 0 l4 -4" stroke="#2a2230" stroke-width="2.5" fill="none"/><path d="M-11 -1 l3 -2 M5 -1 l3 -2" stroke="#fff" stroke-width="2"/>',
  journal: '<rect x="-12" y="-16" width="24" height="32" rx="3" fill="#c0392b" stroke="#2a2230" stroke-width="2.5"/><rect x="-12" y="-16" width="6" height="32" fill="#8a2318" stroke="#2a2230" stroke-width="2.5"/><path d="M-2 -6 l8 8 M6 -6 l-8 8" stroke="#fff" stroke-width="2.5"/>',
  pin: '<path d="M0 -16 L14 -8 L0 0 L-14 -8Z" fill="#2a2230" stroke="#2a2230" stroke-width="2"/><path d="M-8 -5 v8 q8 5 16 0 v-8" fill="#4a4258" stroke="#2a2230" stroke-width="2.5"/><path d="M12 -7 v10" stroke="#ffd34d" stroke-width="2.5"/><circle cx="12" cy="5" r="3" fill="#ffd34d"/>',
  badge: '<path d="M-8 6 l-5 12 l6 -2 l3 5 l4 -10 M8 6 l5 12 l-6 -2 l-3 5 l-4 -10" fill="#2f86e0" stroke="#2a2230" stroke-width="2.5" stroke-width="2"/><circle cy="-3" r="12" fill="#ffd34d" stroke="#2a2230" stroke-width="2.5"/><path d="M0 -10 l2 5 h5 l-4 3 l2 5 l-5 -3 l-5 3 l2 -5 l-4 -3 h5Z" fill="#fff"/>',
  cap: '<path d="M-14 6 q0 -20 14 -20 q14 0 14 20Z" fill="#4caf3f" stroke="#2a2230" stroke-width="2.5"/><path d="M-18 6 h36" stroke="#2a2230" stroke-width="4" stroke-linecap="round"/><circle cy="-15" r="3" fill="#ffd34d" stroke="#2a2230" stroke-width="2.5" stroke-width="1.5"/><path d="M-4 -4 q2 -4 4 0 q2 4 4 0" stroke="#fff" stroke-width="2" fill="none"/>',
  snack: '<path d="M-14 -4 q0 -12 14 -12 q14 0 14 12 q0 16 -14 16 q-14 0 -14 -16Z" fill="#ff9ec0" stroke="#2a2230" stroke-width="2.5"/><path d="M-6 -6 q-3 6 2 10 M4 -8 q4 6 -1 12 M-8 4 q8 4 16 0" stroke="#d0608a" stroke-width="2" fill="none"/>',
  herb: '<path d="M0 14 Q-2 0 0 -14" stroke="#3f7a35" stroke-width="2.5" fill="none"/><path d="M0 -2 Q-14 -6 -15 -16 Q-4 -14 0 -2Z" fill="#7cc46a" stroke="#2a2230" stroke-width="2"/><path d="M0 4 Q13 -1 15 -11 Q4 -10 0 4Z" fill="#a5d98a" stroke="#2a2230" stroke-width="2"/><path d="M0 -10 Q-6 -18 0 -20 Q6 -18 0 -10Z" fill="#c48ad8" stroke="#2a2230" stroke-width="2"/><path d="M-8 15 H8" stroke="#2a2230" stroke-width="2.5" stroke-linecap="round"/>',
  scroll: '<rect x="-11" y="-13" width="22" height="26" fill="#fff1c8" stroke="#2a2230" stroke-width="2.5"/><rect x="-15" y="-17" width="30" height="6" rx="3" fill="#c98a4a" stroke="#2a2230" stroke-width="2.5"/><rect x="-15" y="11" width="30" height="6" rx="3" fill="#c98a4a" stroke="#2a2230" stroke-width="2.5"/><path d="M-6 -4 h12 M-6 1 h12 M-6 6 h7" stroke="#8a8478" stroke-width="2"/>',
}[k] || ''; return raw ? s : `<svg viewBox="-22 -22 44 44" width="${size || 40}" height="${size || 40}" aria-hidden="true">${s}</svg>`; };
const MB_BADGE = ['Meadow', 'Coral', 'Crystal', 'Ember', 'Shadow', 'Summit'];
const mbBadge = (ri, sz) => `<svg viewBox="-30 -30 60 60" width="${sz || 56}" height="${sz || 56}" aria-hidden="true"><path d="M0 -26 L22 -13 L22 13 L0 26 L-22 13 L-22 -13Z" fill="${['#4caf3f', '#2f86e0', '#4fc3e8', '#f0652f', '#7b52c4', '#e8b414'][ri] || '#4caf3f'}" stroke="#2a2230" stroke-width="3"/><path d="M0 -14 L4 -4 L14 -4 L6 3 L9 13 L0 7 L-9 13 L-6 3 L-14 -4 L-4 -4Z" fill="#fff"/></svg>`;

GM_PLAYS['monster-battle'] = () => GB['monster-battle']; GM_LEN['monster-battle'] = [];
GM_FOES['monster-battle'] = 0;
GM_HOW['monster-battle'] = 'A journey across six regions with your own team of monsters, from the town of Pebbleford to Summit City. Pick your first monster, learn how to catch one from Warden Hazel, then choose a region on the world map and pick your path up its map: wild monsters to catch, rival trainers, tough alphas and aces, camps, shops, treasure, mysteries, and a boss at the top. To catch a wild monster, throw a capture orb and answer: each right answer is a shake, and a wrong one lets it break free. Weaker monsters and better orbs need fewer shakes, and rare ones need more. Three monsters travel on your team; the rest wait in your Den, and you swap them at camps. Catch more kinds to fill your Dex and earn rewards. Beat the boss to open the next region on the world map, or venture deeper for harder fights. Each visit draws a fresh map. Each monster starts with two moves and learns more as it levels up, up to 5 at a time, and most evolve at levels 16 and 32. In battle, pick a move, then answer to land it: quick moves are true or false, strikes a normal question, techniques a match, order, spot or build question, specials (with a full Focus meter) ask you to build the answer, and each type’s mind moves use your answers their own way. Fast right answers are critical hits, and right answers in a row make attacks stronger. Your journey is saved, so you can stop any time.';

// Summit City, the last region: a skyline of towers over a busy street (v: by night, lit up)
function mbBgCity(map, v){
  const sky = v ? ['#0e1124', '#2a2f56'] : ['#8cc4ee', '#e4f0f8'], far = v ? '#1c2142' : '#9aa8c2', near = v ? ['#262c50', '#2e3560', '#20264a'] : ['#5e6a88', '#6c7898', '#54607e'], win = v ? '#ffe27a' : '#dff0ff';
  const tw = (x, w, h, c, k) => `<rect x="${x}" y="${232 - h}" width="${w}" height="${h}" fill="${c}"/>${Array.from({length: Math.floor((h - 16) / 22)}, (_, r) => Array.from({length: Math.floor((w - 10) / 18)}, (_, j) => `<rect x="${x + 8 + j * 18}" y="${232 - h + 12 + r * 22}" width="9" height="12" fill="${win}" opacity="${(r * 7 + j * 3 + k) % 5 ? (v ? .85 : .55) : .15}"/>`).join('')).join('')}`;
  const far1 = Array.from({length: 24}, (_, k) => `<rect x="${k * 62 - 10}" y="${120 - (k * 37) % 70}" width="${44 + (k * 13) % 26}" height="${130 + (k * 37) % 70}" fill="${far}"/>`).join('');
  const near1 = [[20, 90, 150], [130, 70, 190], [220, 110, 120], [360, 80, 170], [470, 60, 210], [560, 120, 140], [720, 90, 180], [830, 70, 130], [930, 100, 200], [1060, 80, 150], [1170, 110, 175], [1310, 100, 135]].map(([x, w, h], k) => tw(x, w, h, near[k % 3], k)).join('');
  return `<defs><linearGradient id="mbSc${v ? 1 : 0}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient></defs>
    <rect width="1440" height="420" fill="url(#mbSc${v ? 1 : 0})"/>
    ${v ? `${Array.from({length: 40}, (_, k) => `<circle cx="${(k * 131) % 1440}" cy="${(k * 47) % 110}" r="${1 + k % 2}" fill="#fff" opacity=".7"/>`).join('')}<circle cx="1200" cy="70" r="34" fill="#f4f0ff"/><circle cx="1200" cy="70" r="60" fill="#f4f0ff" opacity=".12"/>` : `<circle cx="1220" cy="66" r="38" fill="#fff6c0"/>${rcClouds([[260, 60, .8], [820, 44, .7]])}`}
    <path d="M640 40 L660 40 L664 120 L636 120Z" fill="${far}"/><circle cx="650" cy="36" r="6" fill="#ff5a4a"/>
    ${far1}${near1}
    <rect y="232" width="1440" height="30" fill="${v ? '#3a4060' : '#b8bfcc'}"/><rect y="262" width="1440" height="158" fill="${v ? '#1c2034' : '#5a6070'}"/>
    <path d="M0 340 H1440" stroke="${v ? '#ffe27a' : '#f4f0e0'}" stroke-width="5" stroke-dasharray="46 34" opacity=".7"/>
    ${[100, 420, 760, 1100, 1380].map(x => `<g transform="translate(${x} 262)"><rect x="-3" y="-64" width="6" height="64" fill="#2a2f40"/><rect x="-3" y="-64" width="24" height="5" fill="#2a2f40"/><circle cx="20" cy="-58" r="6" fill="${v ? '#fff2a8' : '#e8e8e8'}"/>${v ? '<circle cx="20" cy="-50" r="30" fill="#fff2a8" opacity=".12"/>' : ''}</g>`).join('')}
    ${map ? '' : Array.from({length: 8}, (_, k) => `<circle class="mb-leaf" style="--lx:${(k * 191) % 1440}px;animation-delay:${-k * .8}s" r="2" fill="${v ? '#ffe27a' : '#fff'}" opacity=".6"/>`).join('')}`;
}
// Pebbleford, the town where the journey starts: cottages, a well and the road out to the meadow
function mbBgTown(){
  const house = (x, y, k, wall, roof) => `<g transform="translate(${x} ${y}) scale(${k})"><rect x="-60" y="-70" width="120" height="70" fill="${wall}" stroke="#4a3a2a" stroke-width="4"/><path d="M-76 -66 L0 -124 L76 -66Z" fill="${roof}" stroke="#4a3a2a" stroke-width="4"/><rect x="-14" y="-40" width="28" height="40" fill="#7a5232" stroke="#4a3a2a" stroke-width="3"/><rect x="-48" y="-56" width="22" height="20" fill="#ffeeb0" stroke="#4a3a2a" stroke-width="3"/><rect x="26" y="-56" width="22" height="20" fill="#ffeeb0" stroke="#4a3a2a" stroke-width="3"/><rect x="34" y="-118" width="14" height="30" fill="#9a6a4a" stroke="#4a3a2a" stroke-width="3"/></g>`;
  return `<defs><linearGradient id="mbTnS" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7cc8ff"/><stop offset="1" stop-color="#e6f7ff"/></linearGradient><linearGradient id="mbTnG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd26a"/><stop offset="1" stop-color="#5fae45"/></linearGradient></defs>
    <rect width="1440" height="420" fill="url(#mbTnS)"/><circle cx="1260" cy="64" r="40" fill="#fff6c0"/>${rcClouds([[220, 60, .9], [760, 44, .7]])}
    <path d="M0 190 Q240 140 520 180 T1040 170 T1440 186 V240 H0Z" fill="#b6e08e"/>
    ${house(180, 236, 1, '#f4ead2', '#c0563a')}${house(420, 226, .85, '#efe2c4', '#3f7ac0')}${house(1040, 230, .9, '#f6eedc', '#8a4ab0')}${house(1290, 238, 1, '#efe2c4', '#c0563a')}
    <path d="M0 236 Q360 222 720 236 T1440 232 V420 H0Z" fill="url(#mbTnG)"/>
    <path d="M620 420 Q680 330 700 236 L760 236 Q790 330 860 420Z" fill="#e6d3a2"/>
    <g>${Array.from({length: 14}, (_, k) => k > 5 && k < 9 ? '' : `<g transform="translate(${40 + k * 100} 268)"><rect x="-4" y="-30" width="8" height="34" fill="#a07a50"/><rect x="-50" y="-22" width="100" height="6" fill="#c09a6a"/><rect x="-50" y="-10" width="100" height="6" fill="#c09a6a"/></g>`).join('')}</g>
    <g transform="translate(940 318)"><ellipse cy="28" rx="46" ry="12" fill="#000" opacity=".12"/><rect x="-36" y="-10" width="72" height="38" rx="6" fill="#9aa3ad" stroke="#4a4a52" stroke-width="4"/><path d="M-44 -64 L0 -86 L44 -64Z" fill="#c0563a" stroke="#4a3a2a" stroke-width="4"/><rect x="-30" y="-64" width="6" height="56" fill="#7a5232"/><rect x="24" y="-64" width="6" height="56" fill="#7a5232"/><ellipse cy="-10" rx="30" ry="8" fill="#4a8fd0"/></g>
    <g>${Array.from({length: 30}, (_, k) => { const x = (k * 151) % 1440, y = 290 + (k * 67) % 120; return k % 3 ? `<path d="M${x} ${y} q3 -10 6 0 q3 -12 6 0" stroke="#4f9a3a" stroke-width="2.5" fill="none"/>` : `<circle cx="${x}" cy="${y}" r="5" fill="${['#ff8fbd', '#fff', '#ffd34d'][k % 3]}"/>`; }).join('')}</g>`;
}
// Warden Hazel, who looks after the young monsters of Pebbleford: wide hat, green coat, a capture orb in hand
function mbGuide(s){
  return `<g transform="scale(${s || 1})"><ellipse cy="4" rx="46" ry="10" fill="#000" opacity=".15"/>
    <path d="M-20 0 L-16 -60 L16 -60 L20 0Z" fill="#4a3a2a"/><path d="M-34 -50 Q-36 -118 0 -122 Q36 -118 34 -50 L24 -40 L-24 -40Z" fill="#3f7a4a" stroke="#22402a" stroke-width="4"/>
    <path d="M-6 -118 L0 -44 L6 -118Z" fill="#e8dcc0"/><rect x="-34" y="-74" width="68" height="8" fill="#7a5232"/>
    <path d="M30 -104 Q52 -86 48 -64" stroke="#3f7a4a" stroke-width="14" fill="none" stroke-linecap="round"/><g transform="translate(50 -60)"><circle r="12" fill="#e9f6fc" stroke="#2f9bd0" stroke-width="4"/><path d="M-12 0 H12" stroke="#2f9bd0" stroke-width="3"/><circle r="4" fill="#fff" stroke="#2f9bd0" stroke-width="3"/></g>
    <path d="M-30 -104 Q-44 -84 -36 -66" stroke="#3f7a4a" stroke-width="14" fill="none" stroke-linecap="round"/>
    <circle cy="-142" r="24" fill="#f2c9a0" stroke="#7a5232" stroke-width="3"/><path d="M-22 -150 Q-26 -128 -16 -122 M22 -150 Q26 -128 16 -122" stroke="#8a5a3a" stroke-width="8" fill="none" stroke-linecap="round"/>
    <circle cx="-8" cy="-142" r="3" fill="#2a2230"/><circle cx="8" cy="-142" r="3" fill="#2a2230"/><path d="M-7 -132 Q0 -126 7 -132" stroke="#2a2230" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    <ellipse cy="-160" rx="54" ry="12" fill="#a07a50" stroke="#5a4028" stroke-width="4"/><path d="M-26 -162 Q-24 -188 0 -190 Q24 -188 26 -162Z" fill="#b8905e" stroke="#5a4028" stroke-width="4"/><rect x="-26" y="-170" width="52" height="7" fill="#c0563a"/></g>`;
}
