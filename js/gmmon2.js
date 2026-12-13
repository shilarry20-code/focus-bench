/* ---------- Monster battle, part 2: the journey ----------
   Pick a starter, then travel four regions (Sunny Meadow, Coral Beach, Ember Volcano, Storm Peak). Each region is a
   branching trail of stops: wild monsters (recruit them with a Bond charm), rival trainers (real players near your
   rating, with teams), camps, shops, events, and a boss at the end. Your team's health carries between stops, and the
   whole journey is saved per guide ('fb.mon').
   Battles: pick a move, then answer to land it. The move decides how you answer (js/gmfmt.js): a quick move is a
   true-or-false, the main move a normal question, the type move a match / order / spot / build, the special (needs a
   full Focus meter) a build-it. A wrong answer fizzles the move; a fast right answer is a critical hit. Teams of up to
   three, switching, eight types, statuses, items, levels, and evolution at level 5. */

GB['monster-battle'] = (() => {
  let R, S, J, B;
  const KEY = 'fb.mon';
  const load = gid => { const all = store.get(KEY, {}) || {}; return all[gid] || null; };
  const save = () => { if (!R || !J) return; const all = store.get(KEY, {}) || {}; all[R.gid] = J; store.set(KEY, all); };
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const reg = () => MB_REG[Math.min(J.reg, MB_REG.length - 1)];
  const monById = id => J.mons.find(m => m.id === id);
  const team = () => J.team.map(monById).filter(Boolean);
  const alive = m => m && m.hp > 0;
  const lvAdd = () => (J.ng || 0) * 6;      // a second journey is tougher
  function mkMon(sp, lv, own){
    const m = {id: own ? 'm' + (J.nextId = (J.nextId || 1) + 1) : 'f' + Math.random().toString(36).slice(2, 8), sp, lv, xp: 0, evo: lv >= MB_EVO ? 1 : 0};
    m.hp = mbStats(m).max; return m;
  }
  function addMon(m){ J.mons.push(m); J.seen[m.sp] = 1; if (J.team.length < 3) J.team.push(m.id); }

  /* ---- the map of a region: rows of stops, each joined to one or two in the next row ---- */
  function genMap(ri, seed){
    const rr = mulberry32(seed + ri * 977), rows = [[{t: 'start'}]];
    const kinds = () => { const x = rr(); return x < .36 ? 'wild' : x < .62 ? 'trainer' : x < .78 ? 'event' : x < .89 ? 'shop' : 'camp'; };
    for (let i = 1; i <= 4; i++){
      const n = 2 + (rr() < .5 ? 1 : 0), row = [];
      for (let k = 0; k < n; k++) row.push({t: kinds()});
      if (i === 1){ row[0].t = 'wild'; if (ri === 0) row.forEach(x => { if (x.t !== 'wild') x.t = rr() < .5 ? 'wild' : 'event'; }); }
      if (i === 2 && !row.some(x => x.t === 'shop')) row[n - 1].t = 'shop';
      if (i === 4){ row[0].t = 'camp'; if (n > 1 && row[1].t === 'camp') row[1].t = 'trainer'; }
      if (i === 3 && !row.some(x => x.t === 'trainer')) row[0].t = 'trainer';
      rows.push(row);
    }
    rows.push([{t: 'boss'}]);
    // positions and links
    rows.forEach((row, i) => row.forEach((nd, k) => { nd.x = 110 + i * 236; nd.y = row.length === 1 ? 236 : row.length === 2 ? [168, 306][k] + (i % 2 ? 10 : -10) : [112, 236, 356][k]; nd.to = []; nd.done = false; }));
    for (let i = 0; i < rows.length - 1; i++){
      const a = rows[i], b = rows[i + 1];
      a.forEach((nd, k) => { const t = a.length === 1 ? null : Math.round(k * (b.length - 1) / (a.length - 1)); if (t == null) nd.to = b.map((_, j) => j); else { nd.to = [t]; if (rr() < .55 && t + (k % 2 ? -1 : 1) >= 0 && t + (k % 2 ? -1 : 1) < b.length) nd.to.push(t + (k % 2 ? -1 : 1)); } });
      b.forEach((_, j) => { if (!a.some(nd => nd.to.includes(j))){ let best = 0; a.forEach((nd, k) => { if (Math.abs(nd.y - b[j].y) < Math.abs(a[best].y - b[j].y)) best = k; }); a[best].to.push(j); } });
    }
    return rows;
  }
  function newJourney(sp){
    J = {v: 1, seed: Math.floor(Math.random() * 1e9), reg: 0, row: 0, at: 0, coins: 60, bag: {potion: 2, charm: 3}, mons: [], team: [], nextId: 1, seen: {}, badges: [], wins: 0, ng: 0};
    addMon(mkMon(sp, 3, true)); J.map = genMap(0, J.seed); save();
  }

  /* ---- start ---- */
  function start(r, st){
    R = r; S = st; J = load(r.gid); B = null;
    if (J && (!J.map || !J.mons || !J.mons.length)) J = null;
    // a finished journey: start again from the meadow, tougher, keeping every monster
    if (J && J.done){ J.reg = 0; J.ng = (J.ng || 0) + 1; J.badges = []; J.done = false; J.map = genMap(0, J.seed + J.ng * 31); J.row = 0; J.at = 0; J.mons.forEach(m => m.hp = mbStats(m).max); save(); }
    if (!J) starter(); else mapScreen();
  }
  const frame = (scene, vs) => { gbFrame(S, scene, '← Save and leave', '', vs || ''); S.querySelector('#gbMain').innerHTML = `<div class="mb-pan" id="mbPan"></div>`; S.querySelector('.rc-top').classList.add('mb-top');
    [0, 1, 2, 3].forEach(k => S.classList.toggle('mb-r' + k, k === (J ? Math.min(J.reg, 3) : 0))); };   // the ground below the scene matches the region
  const pan = h => { S.querySelector('#mbPan').innerHTML = h; };

  /* ---- choosing your first monster ---- */
  function starter(){
    const st = ['ember', 'splash', 'sprout'];
    frame(`<svg class="rc-scene mb-arena" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${mbBg(0)}${st.map((sp, k) => `<g transform="translate(${420 + k * 300} 250)"><ellipse cy="64" rx="92" ry="20" fill="#c9b48a" stroke="#7a6440" stroke-width="5"/><ellipse cy="58" rx="92" ry="20" fill="#e8d9b0" stroke="#7a6440" stroke-width="5"/><g transform="scale(1.15) scale(-1 1)">${mbArt(sp, 0, {d: -k * .4})}</g></g>`).join('')}</svg>`);
    pan(`<div class="mb-card"><h2>Choose your first monster</h2><p>It’ll travel with you across four regions. You’ll meet and recruit more along the way.</p>
      <div class="mb-start">${st.map(sp => { const s = MB_SP[sp]; return `<button class="mb-pickm" data-gb="st${sp}">${mbThumb({sp, evo: 0}, 76)}<span><b>${s.n[0]}</b> ${mbTypeChip(s.type)}<small>${esc(s.about)}</small><small class="mb-sw">Strong against ${MB_STRONG[s.type].map(t => MB_TN[t]).join(' and ')} · weak against ${mbWeakTo(s.type).map(t => MB_TN[t]).join(' and ')}</small></span></button>`; }).join('')}</div>
      <details class="mb-how"><summary>How battles work</summary><p>Pick a move, then answer to land it. Each move asks in its own way: a <b>quick move</b> is a true-or-false, the <b>main move</b> a normal question, the <b>type move</b> a match, order, spot-the-wrong-one or build question, and the <b>special</b> (needs a full Focus meter) asks you to build the answer. A wrong answer and the move fizzles. A fast right answer is a <b>critical hit</b>. Every right answer fills your Focus meter.</p><p>Every type is strong against two others and weak against two. Super-effective hits do 50% more.</p></details></div>`);
  }

  /* ---- the map ---- */
  const NODE = {
    start: ['Trailhead', 'Where this region starts'], wild: ['Wild monster', 'Battle it, then try to recruit it'], trainer: ['Rival trainer', 'A player with a team. Coins if you win'],
    camp: ['Camp', 'Rest your team, or train one monster'], shop: ['Shop', 'Potions, revives, charms'], event: ['Something odd', 'Could be good, could be trouble'], boss: ['Region boss', 'Beat them to move on'],
  };
  const nodeIcon = t => ({
    start: '<path d="M-6 12 V-14 M-6 -14 L12 -8 L-6 -2" stroke="#fff" stroke-width="4" fill="#fff" stroke-linejoin="round"/>',
    wild: '<g fill="#fff"><ellipse cx="0" cy="6" rx="9" ry="7"/><circle cx="-10" cy="-6" r="4"/><circle cx="-3" cy="-11" r="4"/><circle cx="5" cy="-11" r="4"/><circle cx="11" cy="-5" r="4"/></g>',
    trainer: '<g fill="#fff"><circle cy="-8" r="7"/><path d="M-12 14 Q-12 0 0 0 Q12 0 12 14Z"/></g>',
    camp: '<path d="M-14 12 L0 -12 L14 12Z" fill="#fff"/><path d="M-3 12 L0 4 L3 12Z" fill="#f0652f"/>',
    shop: '<path d="M-11 -4 H11 L9 13 H-9Z" fill="#fff"/><path d="M-6 -4 Q-6 -14 0 -14 Q6 -14 6 -4" stroke="#fff" stroke-width="3" fill="none"/>',
    event: '<text y="9" text-anchor="middle" font-family="\'Archivo Black\', sans-serif" font-size="26" fill="#fff">?</text>',
    boss: '<path d="M-16 10 L-16 -10 L-8 -2 L0 -14 L8 -2 L16 -10 L16 10Z" fill="#ffd34d" stroke="#7a5a10" stroke-width="2"/>',
  })[t];
  const nodeCol = {start: '#6b7a8a', wild: '#4caf3f', trainer: '#2f86e0', camp: '#d07a12', shop: '#9a5fd0', event: '#e0457a', boss: '#c0392b'};
  const nexts = () => J.row >= J.map.length - 1 ? [] : J.map[J.row][J.at].to.map(j => [J.row + 1, j]);
  function mapScene(){
    const rows = J.map, nx = nexts(), lead = team().find(alive) || team()[0];
    const links = rows.flatMap((row, i) => row.flatMap(nd => nd.to.map(j => { const b = rows[i + 1][j], on = i === J.row && nd === rows[J.row][J.at], used = nd.done && b.done || (i < J.row && b.done && nd.done);
      return `<path d="M${nd.x} ${nd.y} C${nd.x + 110} ${nd.y} ${b.x - 110} ${b.y} ${b.x} ${b.y}" stroke="${on ? '#fff' : used ? '#ffe9a8' : 'rgba(255,255,255,.55)'}" stroke-width="${on || used ? 7 : 5}" stroke-dasharray="${on || used ? '0' : '2 14'}" stroke-linecap="round" fill="none"/>`; })));
    const nodes = rows.flatMap((row, i) => row.map((nd, k) => { const here = i === J.row && k === J.at, can = nx.some(([a, b]) => a === i && b === k), big = nd.t === 'boss';
      return `<g class="mb-node${can ? ' can' : ''}${nd.done && !here ? ' done' : ''}" transform="translate(${nd.x} ${nd.y})"${can ? ` data-gb="go${i}_${k}" role="button" tabindex="0" aria-label="${NODE[nd.t][0]}"` : ''}>
        ${can ? `<circle r="${big ? 50 : 40}" fill="none" stroke="#fff" stroke-width="4" class="mb-ring"/>` : ''}
        <circle r="${big ? 40 : 30}" fill="${nodeCol[nd.t]}" stroke="#2a2230" stroke-width="4"/><g transform="scale(${big ? 1.5 : 1})">${nodeIcon(nd.t)}</g>
        ${nd.done && !here ? '<circle r="12" cx="22" cy="-22" fill="#3fae5c" stroke="#fff" stroke-width="3"/><path d="M16 -22 l4 4 l8 -8" stroke="#fff" stroke-width="3" fill="none" transform="translate(0 0)"/>' : ''}
        <text y="${big ? 66 : 54}" text-anchor="middle" class="mb-nl">${big ? esc(reg().boss.n) : NODE[nd.t][0]}</text></g>`; }));
    const me = rows[J.row][J.at];
    return `<div class="mb-mapwrap" id="mbMapW"><svg class="rc-scene mb-map" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMid meet" aria-hidden="false">${mbBg(J.reg, true)}${links.join('')}${nodes.join('')}
      ${lead ? `<g transform="translate(${me.x} ${me.y - 58}) scale(.55)"><g transform="scale(-1 1)">${mbArt(lead.sp, lead.evo)}</g></g>` : ''}
      <g transform="translate(720 30)"><rect x="${-(reg().n.length * 8 + 80)}" y="-20" width="${reg().n.length * 16 + 160}" height="40" rx="20" fill="rgba(20,16,30,.55)"/><text y="7" text-anchor="middle" class="mb-rt">Region ${J.reg + 1} of 4 · ${esc(reg().n)}</text></g></svg></div>`;
  }
  function teamStrip(){
    return `<div class="mb-team">${team().map((m, k) => { const s = mbStats(m); return `<div class="mb-tm${alive(m) ? '' : ' out'}">${mbThumb(m, 52)}<div><b>${esc(mbName(m))}</b> <small>Lv ${m.lv}</small>${mbTypeChip(MB_SP[m.sp].type)}${gbBar(m.hp, s.max, m.hp > s.max * .3 ? '#3fae5c' : '#e5383b')}<small>${Math.max(0, m.hp)} / ${s.max} HP${k === 0 ? ' · leads' : ''}</small></div></div>`; }).join('')}</div>`;
  }
  function mapScreen(msg){
    B = null; if (!team().some(alive)){ J.mons.forEach(m => m.hp = mbStats(m).max); save(); }
    frame(mapScene());
    const nx = nexts(), mw = S.querySelector('#mbMapW'); if (mw && mw.scrollWidth > mw.clientWidth) mw.scrollLeft = Math.max(0, J.map[J.row][J.at].x / 1440 * mw.scrollWidth - mw.clientWidth / 3);
    pan(`<div class="mb-card mb-maphead"><div><h2>${esc(reg().n)}</h2><p>${esc(reg().sky)}. ${J.row === 0 ? 'Pick where to go first.' : 'Pick your next stop.'}</p></div><div class="mb-purse"><b>${J.coins}</b><small>coins</small></div></div>
      ${msg ? `<div class="mb-note">${msg}</div>` : ''}
      ${teamStrip()}
      <div class="mb-next">${nx.map(([i, k]) => { const nd = J.map[i][k]; return `<button class="mb-go" data-gb="go${i}_${k}" style="--nc:${nodeCol[nd.t]}"><svg viewBox="-20 -20 40 40" width="40" height="40"><circle r="19" fill="${nodeCol[nd.t]}"/>${nodeIcon(nd.t)}</svg><span><b>${nd.t === 'boss' ? esc(reg().boss.n) : NODE[nd.t][0]}</b><small>${NODE[nd.t][1]}</small></span></button>`; }).join('')}</div>
      <div class="mb-btns"><button class="mb-b" data-gb="team">Team and collection (${J.mons.length})</button><button class="mb-b" data-gb="bag">Bag</button><button class="mb-b" data-gb="review">What to review</button></div>`);
  }
  function go(i, k){
    if (!nexts().some(([a, b]) => a === i && b === k)) return;
    J.row = i; J.at = k; save(); const nd = J.map[i][k];
    if (nd.t === 'wild') battle('wild'); else if (nd.t === 'trainer') battle('trainer'); else if (nd.t === 'boss') battle('boss');
    else if (nd.t === 'camp') camp(); else if (nd.t === 'shop') shop(); else if (nd.t === 'event') event();
  }
  const finishStop = msg => { J.map[J.row][J.at].done = true; save(); mapScreen(msg); };

  /* ---- team and collection ---- */
  function teamScreen(sel){
    const others = J.mons.filter(m => !J.team.includes(m.id));
    const card = m => { const s = mbStats(m), sp = MB_SP[m.sp], mv = mbMoves(sp.type); return `<div class="mb-mcard${sel === m.id ? ' sel' : ''}">${mbThumb(m, 70)}<div><b>${esc(mbName(m))}</b> ${mbTypeChip(sp.type)}<small>Level ${m.lv} · ${m.xp} / ${mbXpNeed(m.lv)} XP${!m.evo ? ` · evolves at level ${MB_EVO}` : ''}</small>${gbBar(m.hp, s.max, m.hp > s.max * .3 ? '#3fae5c' : '#e5383b')}<small>${Math.max(0, m.hp)} / ${s.max} HP · attack ${Math.round(s.atk)} · defense ${Math.round(s.def)} · speed ${Math.round(s.spd)}</small><small class="mb-mvl">${mv.map(x => `${esc(x.name)} <i>(${MB_FMTN[x.fmt]})</i>`).join(' · ')}</small></div>`; };
    pan(`<div class="mb-card"><h2>Your team</h2><p>Up to three travel with you and fight; the first one leads. ${others.length ? 'Tap a monster in your collection to bring it onto the team.' : 'Recruit wild monsters with a Bond charm to grow your collection.'}</p>
      <div class="mb-list">${team().map((m, k) => `<div class="mb-row">${card(m)}<div class="mb-rb">${k ? `<button class="mb-b sm" data-gb="lead${m.id}">Make lead</button>` : '<span class="mb-lead">Leads</span>'}${J.team.length > 1 && others.length ? `<button class="mb-b sm" data-gb="bench${m.id}">To collection</button>` : ''}</div></div>`).join('')}</div>
      ${others.length ? `<h3>Collection</h3><div class="mb-list">${others.map(m => `<div class="mb-row">${card(m)}<div class="mb-rb"><button class="mb-b sm" data-gb="join${m.id}"${J.team.length >= 3 ? ' disabled title="Your team is full: send one to the collection first"' : ''}>Add to team</button></div></div>`).join('')}</div>` : ''}
      <h3>Monster log</h3><div class="mb-log">${MB_SPS.map(sp => J.seen[sp] ? `<span class="mb-logm" title="${MB_SP[sp].n[0]}">${mbThumb({sp, evo: 0}, 40)}<small>${MB_SP[sp].n[0]}</small></span>` : '<span class="mb-logm unk"><svg viewBox="0 0 40 40" width="40" height="40"><circle cx="20" cy="20" r="16" fill="#d7d2c6"/><text x="20" y="27" text-anchor="middle" font-size="20" fill="#8a8478">?</text></svg><small>Not met</small></span>').join('')}</div>
      <div class="mb-btns"><button class="mb-go1" data-gb="map">Back to the map</button></div></div>`);
  }
  function bagScreen(){
    const ks = Object.keys(MB_ITEMS).filter(k => J.bag[k]);
    pan(`<div class="mb-card"><h2>Bag</h2>${ks.length ? `<div class="mb-shop">${ks.map(k => `<div class="mb-item">${mbItemIcon(k)}<div><b>${MB_ITEMS[k].n} ×${J.bag[k]}</b><small>${MB_ITEMS[k].tip}</small></div>${['potion', 'super', 'revive'].includes(k) ? `<button class="mb-b sm" data-gb="use${k}">Use</button>` : '<small class="mb-inb">In battle</small>'}</div>`).join('')}</div>` : '<p>Your bag is empty. Shops sell potions, revives and charms.</p>'}
      <div class="mb-btns"><button class="mb-go1" data-gb="map">Back to the map</button></div></div>`);
  }
  // choose who gets a potion (on the map or in battle)
  function useOn(k, then){
    const can = team().filter(m => k === 'revive' ? !alive(m) : alive(m) && m.hp < mbStats(m).max);
    if (!can.length){ gmEvent(S, {icon: 'flag', title: k === 'revive' ? 'No one needs reviving' : 'Everyone’s at full health', tone: 'info', ms: 1100}); return false; }
    pan(`<div class="mb-card"><h2>${MB_ITEMS[k].n}: who gets it?</h2><div class="mb-list">${can.map(m => `<button class="mb-pickm" data-gb="on${k}:${m.id}">${mbThumb(m, 56)}<span><b>${esc(mbName(m))}</b><small>${Math.max(0, m.hp)} / ${mbStats(m).max} HP</small></span></button>`).join('')}</div><div class="mb-btns"><button class="mb-b" data-gb="${then}">Cancel</button></div></div>`);
    return true;
  }
  function applyItem(k, id){
    const m = monById(id); if (!m || !J.bag[k]) return ''; const max = mbStats(m).max; J.bag[k]--; if (!J.bag[k]) delete J.bag[k];
    if (k === 'potion'){ const h = Math.min(max - m.hp, Math.round(max * .4)); m.hp += h; return `${mbName(m)} healed ${h}.`; }
    if (k === 'super'){ const h = max - m.hp; m.hp = max; return `${mbName(m)} healed ${h}.`; }
    if (k === 'revive'){ m.hp = Math.round(max / 2); return `${mbName(m)} is back on its feet!`; }
    return '';
  }

  /* ---- camp, shop, events ---- */
  function camp(){
    frame(campScene());
    pan(`<div class="mb-card"><h2>Camp</h2><p>A quiet spot by a fire. You have time for one thing.</p>
      <div class="mb-next"><button class="mb-go" data-gb="rest" style="--nc:#d07a12"><span><b>Rest by the fire</b><small>Everyone heals fully, knocked-out monsters too.</small></span></button>
      <button class="mb-go" data-gb="train" style="--nc:#2f86e0"><span><b>Study session</b><small>Answer 3 questions (in different ways) to train one monster: 25 XP each right answer.</small></span></button></div>
      ${teamStrip()}</div>`);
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
  function shop(){
    frame(shopScene());
    const draw = msg => pan(`<div class="mb-card mb-maphead"><div><h2>Shop</h2><p>${msg || 'Prices are fair. Mostly.'}</p></div><div class="mb-purse"><b>${J.coins}</b><small>coins</small></div></div>
      <div class="mb-shop">${Object.entries(MB_ITEMS).map(([k, it]) => `<div class="mb-item">${mbItemIcon(k)}<div><b>${it.n}</b> <small>You have ${J.bag[k] || 0}</small><small>${it.tip}</small></div><button class="mb-b sm" data-gb="buy${k}"${J.coins < it.price ? ' disabled' : ''}>${it.price} coins</button></div>`).join('')}</div>
      <div class="mb-btns"><button class="mb-go1" data-gb="leaveshop">Leave the shop</button></div>`);
    R.shopDraw = draw; draw();
  }
  const EVENTS = {
    egg: {t: 'A mystery egg', d: 'An egg sits in the grass, wobbling. Build the right answer to keep it warm and it might hatch.', fmt: 'build'},
    cave: {t: 'A dark cave', d: 'Three paths lead in, and one is a trap. Spot the wrong statement to find the safe way through. There might be treasure.', fmt: 'spot'},
    sage: {t: 'A wandering sage', d: '“Answer me three true-or-false questions, traveller, and your team will learn from it.”', fmt: 'tf'},
    berries: {t: 'A berry bush', d: 'Ripe berries, free for the taking. Your team eats well.'},
  };
  function event(){
    const k = pick(Object.keys(EVENTS)), e = EVENTS[k]; frame(eventScene(k));
    if (k === 'berries'){ team().forEach(m => { if (alive(m)) m.hp = Math.min(mbStats(m).max, m.hp + Math.round(mbStats(m).max * .3)); }); save();
      pan(`<div class="mb-card"><h2>${e.t}</h2><p>${e.d} Everyone on your team heals 30%.</p>${teamStrip()}<div class="mb-btns"><button class="mb-go1" data-gb="evdone">Back to the trail</button></div></div>`); return; }
    let n = 0, right = 0; const rounds = k === 'sage' ? 3 : 1;
    const one = () => {
      const it = gfMake(e.fmt); n++;
      pan(`<div class="mb-card"><h2>${e.t}</h2><p>${e.d}${rounds > 1 ? ` (${n} of ${rounds})` : ''}</p><div id="mbQ"></div><div id="mbQf" class="mb-fb"></div></div>`);
      gfShow(S.querySelector('#mbQ'), it, res => {
        if (res.ok) right++;
        if (n < rounds){ S.querySelector('#mbQf').innerHTML = res.fb + '<div class="mb-btns"><button class="mb-go1" data-gb="tnext">Next</button></div>'; R.tnext = one; return; }
        let out = '';
        if (k === 'egg'){ if (res.ok){ const sp = pick(MB_SPS), m = mkMon(sp, reg().lv[0] + lvAdd(), true); addMon(m); out = `The egg cracks open: it’s a <b>${MB_SP[sp].n[0]}</b>! It joins ${J.team.includes(m.id) ? 'your team' : 'your collection'}.`; gsPlay('win'); }
          else out = 'The egg rolls away into the bushes. Maybe next time.'; }
        if (k === 'cave'){ if (res.ok){ J.coins += 40; J.bag.charm = (J.bag.charm || 0) + 1; out = 'You found the safe path, and a chest: <b>40 coins and a Bond charm</b>.'; gsPlay('coin'); }
          else { team().forEach(m => { if (alive(m)) m.hp = Math.max(1, m.hp - Math.round(mbStats(m).max * .15)); }); out = 'Rocks fall on the wrong path! Your team loses 15% health.'; } }
        if (k === 'sage'){ const msgs = []; team().forEach(m => msgs.push(...grantXp(m, right * 12))); out = `${right} of 3 right: your team gains <b>${right * 12} XP</b> each.${msgs.length ? ' ' + msgs.join(' ') : ''}`; }
        save(); S.querySelector('#mbQf').innerHTML = res.fb + `<p class="mb-out">${out}</p><div class="mb-btns"><button class="mb-go1" data-gb="evdone">Back to the trail</button></div>`;
      });
    };
    one();
  }

  /* ---- levels and evolution ---- */
  function grantXp(m, n){
    const msgs = []; if (!n) return msgs; m.xp += n;
    while (m.xp >= mbXpNeed(m.lv)){ m.xp -= mbXpNeed(m.lv); const before = mbStats(m).max; m.lv++; m.hp = Math.min(mbStats(m).max, m.hp + (mbStats(m).max - before) + 4);
      msgs.push(`<b>${esc(mbName(m))}</b> reached level ${m.lv}!`);
      if (m.lv >= MB_EVO && !m.evo){ const was = mbName(m); m.evo = 1; m.hp = Math.min(mbStats(m).max, m.hp + 18); msgs.push(`<b class="mb-evo">${esc(was)} evolved into ${esc(mbName(m))}!</b>`); (R.evos = R.evos || []).push(m.id); } }
    return msgs;
  }

  /* =========================== battles =========================== */
  function battle(kind){
    const rg = reg(), L = rg.lv, ad = lvAdd();
    let foes, op = null, acc;
    if (kind === 'wild'){ const sp = pick(rg.wild); foes = [mkMon(sp, (Math.random() < .7 ? L[0] : L[1]) + ad)]; acc = .52 + J.reg * .06; }
    else if (kind === 'trainer'){ op = gmBots(1)[0]; const n = J.reg === 0 ? (Math.random() < .4 ? 2 : 1) : Math.min(3, 1 + J.reg + (Math.random() < .4 ? 1 : 0));
      foes = Array.from({length: Math.max(1, n)}, () => mkMon(pick(MB_SPS), rnd(L[0], L[1]) + ad)); acc = Math.min(.9, op.acc); }
    else { op = {name: rg.boss.n, boss: true}; foes = rg.boss.team.map(([sp, lv]) => mkMon(sp, lv + ad)); acc = rg.boss.acc; }
    foes.forEach(f => J.seen[f.sp] = 1);
    const lead = team().findIndex(alive);
    B = {kind, op, acc, foes, fi: 0, mi: lead < 0 ? 0 : lead, st: {}, focus: [0, 0], fought: new Set(), turn: 0, busy: false, lines: [], streak: 0};
    B.fought.add(team()[B.mi].id);
    frame(arena(), op && !op.boss ? gmVs(op) : '');
    if (op && !op.boss) gmVsSet(1, `<b>${foes.length}</b> monster${foes.length > 1 ? 's' : ''}`);
    drawBoxes(); sendOut(1, true); sendOut(0, true);
    const intro = kind === 'wild' ? `A wild <b>${MB_SP[foes[0].sp].n[foes[0].evo]}</b> appears!` : kind === 'boss' ? `<b>${esc(rg.boss.n)}</b>, ${esc(rg.boss.t.toLowerCase())}, wants to battle! They have ${foes.length} monsters.` : `<b>${esc(op.name)}</b> challenges you with ${foes.length} monster${foes.length > 1 ? 's' : ''}!`;
    if (kind === 'boss') gmEvent(S, {icon: 'burst', kicker: 'Region boss', title: rg.boss.n, tone: 'gold', text: `${rg.boss.t}. ${foes.length} monsters, and they rarely miss.`, ms: 1800});
    B.lines = [intro]; menu();
  }
  const fo = () => B.foes[B.fi], me = () => team()[B.mi];
  const stOf = m => B.st[m.id] || (B.st[m.id] = {burn: 0, curse: 0, guard: 0, atkUp: 0, soak: 0, slow: 0, skip: 0, tail: 0, charge: 0});
  function arena(){
    return `<svg class="rc-scene mb-arena" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${mbBg(J.reg)}
      ${mbPad(1010, 262, 150, 34, J.reg)}${mbPad(430, 372, 200, 42, J.reg)}
      <g transform="translate(1010 214)"><g id="mbFoe" class="mb-slot"></g></g><g transform="translate(430 300)"><g id="mbMine" class="mb-slot"></g></g>
      <g id="mbFx"></g></svg>
      <div class="gb-mb-box them mb-box" id="mbBoxB"></div><div class="gb-mb-box you mb-box" id="mbBoxA"></div>`;
  }
  function sendOut(side, quiet){
    const m = side ? fo() : me(), el = S.querySelector(side ? '#mbFoe' : '#mbMine'); if (!el) return;
    const k = side ? (m.evo ? .92 : 1.08) : (m.evo ? 1.12 : 1.38);
    el.innerHTML = `<g class="mb-in${quiet ? ' q' : ''}"><g transform="scale(${side ? k : -k} ${k})">${mbArt(m.sp, m.evo, {d: side ? 0 : -.7})}</g></g>`;
    drawBoxes();
  }
  function drawBoxes(){
    [0, 1].forEach(side => {
      const m = side ? fo() : me(), e = S.querySelector(side ? '#mbBoxB' : '#mbBoxA'); if (!e || !m) return;
      const s = mbStats(m), st = stOf(m), list = side ? B.foes : team();
      const tags = [!side && st.charge ? `<b class="mb-chg">charged ×${st.charge}</b>` : '', st.burn ? `burning` : '', st.curse ? 'hexed' : '', st.guard ? 'walled' : '', st.atkUp ? 'heated up' : '', st.soak ? 'soaked' : '', st.slow ? 'chilled' : '', st.skip ? 'stunned' : '', st.tail ? 'tailwind' : ''].filter(Boolean);
      e.innerHTML = `<b>${side && B.kind !== 'wild' ? esc(B.op.name) + '’s ' : side ? 'Wild ' : ''}${esc(mbName(m))} <small>Lv ${m.lv}</small> ${mbTypeChip(MB_SP[m.sp].type)}</b>${gbBar(m.hp, s.max, m.hp > s.max * .3 ? '#3fae5c' : m.hp > 0 ? '#e5383b' : '#999')}
        <small>${Math.max(0, m.hp)} / ${s.max} HP${tags.length ? ' · ' + tags.join(', ') : ''}</small>
        <span class="mb-pips">${list.map(x => `<i class="${alive(x) ? '' : 'out'}${x === m ? ' on' : ''}"></i>`).join('')}${side ? '' : `<span class="mb-focus" title="Focus: fills with right answers; the special needs it full">${[0, 1, 2].map(k => `<i class="${k < B.focus[0] ? 'on' : ''}"></i>`).join('')} Focus</span>${B.streak >= 2 ? `<span class="mb-streak" title="Right answers in a row: each makes your attacks 10% stronger, up to 50%">${B.streak} in a row · +${Math.min(5, B.streak) * 10}%</span>` : ''}`}</span>`;
    });
    if (B.op && !B.op.boss) gmVsSet(1, `<b>${B.foes.filter(alive).length}</b> left`);
  }
  // what happened: your answer's feedback stays at the top (so a wrong answer always shows the right one), then the moves
const feed = () => `<div class="mb-feed">${B.fb ? `<p class="mb-fbl">${B.fb}</p>` : ''}${B.lines.slice(-3).map(l => `<p>${l}</p>`).join('')}</div>`;
  function menu(){
    if (!B || B.over) return; B.busy = false; drawBoxes();
    if (stOf(me()).skip){ pan(`${feed()}<div class="mb-card"><p><b>Your ${esc(mbName(me()))} is ${MB_SP[fo().sp].type === 'ice' ? 'frozen' : 'stunned'} and can’t move this turn.</b></p><div class="mb-btns"><button class="mb-go1" data-gb="stunned">Continue</button></div></div>`); return; }
    const m = me(), others = team().filter((x, k) => k !== B.mi && alive(x));
    pan(`${feed()}<div class="mb-acts"><button class="mb-act fight" data-gb="fight"><b>Fight</b><small>Pick a move, then answer</small></button>
      <button class="mb-act" data-gb="swap"${others.length ? '' : ' disabled'}><b>Switch</b><small>${others.length ? `${others.length} ready` : 'No one else can fight'}</small></button>
      <button class="mb-act" data-gb="bbag"><b>Bag</b><small>${Object.values(J.bag).reduce((a, b) => a + b, 0)} items</small></button>
      ${B.kind === 'wild' ? `<button class="mb-act charm" data-gb="charm"${J.bag.charm ? '' : ' disabled'}><b>Bond charm</b><small>${J.bag.charm ? `${J.bag.charm} left · weaker = likelier` : 'None left'}</small></button><button class="mb-act" data-gb="run"><b>Run</b><small>Leave this one</small></button>` : ''}</div>`);
  }
  // two moves every monster has, built on answering several in a row
  // every type has its own name for the two chain moves (like each Pokémon type's version of a move); they work the same
  const CHAIN_N = {fire: ['Flame flurry', 'Kindle'], rock: ['Rock barrage', 'Stone focus'], ice: ['Hail flurry', 'Frost focus'], leaf: ['Leaf storm', 'Sun soak'],
    spark: ['Chain lightning', 'Charge up'], wind: ['Gust barrage', 'Tailwind'], water: ['Wave barrage', 'Rising tide'], shadow: ['Shadow flurry', 'Gather gloom']};
  const chainName = (k, t) => CHAIN_N[t][k];
  const CHAIN = [
    {k: 'rush', name: 'Combo rush', fmt: 'chain', tip: 'Answer up to 5 in a row: every right answer adds a harder hit. Stop when you like; a miss breaks the chain and the hits land at half power'},
    {k: 'power', name: 'Power up', fmt: 'chain', tip: 'Answer up to 3 in a row: each right answer makes your next attack 30% stronger (up to +90%). Uses your turn'}];
  const RUSH = [6, 8, 10, 12, 14];
  function moveMenu(){
    const t = MB_SP[me().sp].type, mv = mbMoves(t), ev = me().evo, st = stOf(me());
    pan(`${feed()}<div class="mb-moves">${mv.map((x, k) => { const lock = x.focus && B.focus[0] < x.focus, eff = x.pw ? mbEff(x.type, MB_SP[fo().sp].type) : 1;
      return `<button class="mb-mv${x.k === 'sp' ? ' sp' : ''}" data-gb="mv${k}" style="--tc:${MB_TC[x.type]}"${lock ? ' disabled' : ''}><b>${esc(x.name)}${x.k === 'sp' && ev ? ' ★' : ''}</b><span class="mb-fmt">${MB_FMTN[x.fmt]}</span><small>${x.pw ? `Power ${x.pw + (x.k === 'sp' && ev ? 6 : 0)}${eff > 1 ? ' · <em class="sup">super effective</em>' : eff < 1 ? ' · <em class="weak">not very effective</em>' : ''}` : ''}${x.pw && x.fx ? ' · ' : ''}${x.fx ? esc(x.tip) : ''}${lock ? ` · needs a full Focus meter (${B.focus[0]}/3)` : ''}</small></button>`; }).join('')}
      ${CHAIN.map((x, k) => `<button class="mb-mv chain" data-gb="mv${4 + k}" style="--tc:${MB_TC[t]}"${x.k === 'power' && st.charge >= 3 ? ' disabled' : ''}><b>${chainName(k, t)}</b><span class="mb-fmt">Answers in a row</span><small>${esc(x.tip)}${x.k === 'power' && st.charge ? ` · charged ×${st.charge} now` : ''}</small></button>`).join('')}</div>
      <div class="mb-btns"><button class="mb-b" data-gb="back">Back</button></div>`);
  }
  // a chain: answer one question after another. Combo rush banks a harder hit for each right answer (stop when you like,
  // a miss breaks it and the hits land at half power); Power up stores a charge for your next attack per right answer.
  function chain(k){
    const t = MB_SP[me().sp].type, c = {...CHAIN[k], name: chainName(k, t)}, max = c.k === 'rush' ? 5 : 3; let n = 0, last = null;
    B.busy = true;
    const bank = () => c.k === 'rush' ? `${n} hit${n === 1 ? '' : 's'} banked (power ${RUSH.slice(0, n).reduce((a, b) => a + b, 0)})` : `${n} charge${n === 1 ? '' : 's'} (+${n * 30}%)`;
    const ask = () => {
      const it = gfMake(n % 2 ? 'pick' : (Math.random() < .5 ? 'tf' : 'pick'));
      pan(`<div class="mb-askh" style="--tc:${MB_TC[t]}"><b>${c.name}</b> ${mbTypeChip(t)} <small>Question ${n + 1} of ${max}${n ? ` · ${bank()}` : ''}. ${c.k === 'rush' ? 'Each right answer adds a harder hit.' : 'Each right answer adds 30% to your next attack.'}</small></div><div class="mb-chainbar">${Array.from({length: max}, (_, j) => `<i class="${j < n ? 'on' : j === n ? 'now' : ''}"></i>`).join('')}</div><div id="mbQ"></div><div id="mbQf" class="mb-fb"></div>`);
      gfShow(S.querySelector('#mbQ'), it, res => { last = res;
        if (res.ok){ n++; B.focus[0] = Math.min(3, B.focus[0] + 1); streakUp(true); }
        else streakUp(false);
        drawBoxes();
        if (!res.ok){ S.querySelector('#mbQf').innerHTML = res.fb + `<p class="mb-out">${n ? (c.k === 'rush' ? `The chain breaks! Your ${n} banked hit${n === 1 ? '' : 's'} land at half power.` : `That ends it: you keep ${n} charge${n === 1 ? '' : 's'}.`) : 'The chain breaks before it starts.'}</p><div class="mb-btns"><button class="mb-go1" data-gb="chgo">Continue</button></div>`; R.chainGo = () => turn({kind: 'chain', sub: c.k, n, broken: true, res: {fb: res.fb}}); return; }
        if (n >= max){ S.querySelector('#mbQf').innerHTML = res.fb + `<p class="mb-out">Perfect chain: ${bank()}!</p><div class="mb-btns"><button class="mb-go1" data-gb="chgo">${c.k === 'rush' ? 'Unleash it' : c.name}</button></div>`; R.chainGo = () => turn({kind: 'chain', sub: c.k, n, broken: false, res: {fb: res.fb}}); return; }
        S.querySelector('#mbQf').innerHTML = res.fb + `<p class="mb-out">${bank()}. Keep going for more, or ${c.k === 'rush' ? 'unleash it now' : 'stop here'}?</p><div class="mb-btns"><button class="mb-b" data-gb="chstop">${c.k === 'rush' ? `Unleash ${n} hit${n === 1 ? '' : 's'}` : `Stop at +${n * 30}%`}</button><button class="mb-go1" data-gb="chmore">Keep going</button></div>`;
        R.chainGo = () => turn({kind: 'chain', sub: c.k, n, broken: false, res: {fb: res.fb}}); R.chainMore = ask;
      }, {tag: c.name});
    };
    ask();
  }
  // right answers in a row make your attacks stronger (10% each, up to 50%); a miss resets it
  function streakUp(ok){
    if (!ok){ if (B.streak >= 3) B.lines.push(`Your streak of ${B.streak} ends.`); B.streak = 0; return; }
    B.streak++;
    if (B.streak === 3) gmEvent(S, {icon: 'burst', kicker: 'Streak', title: 'On a roll!', tone: 'gold', text: '3 right in a row: your attacks are 30% stronger. Keep it going!', ms: 1300});
    if (B.streak === 5) gmEvent(S, {icon: 'burst', kicker: 'Streak', title: 'Unstoppable!', tone: 'gold', text: '5 right in a row: your attacks are 50% stronger.', ms: 1400});
  }
  // you picked a move: answer to land it
  function useMove(k){
    if (B.busy) return; if (k >= 4){ chain(k - 4); return; } const mv = mbMoves(MB_SP[me().sp].type)[k]; if (mv.focus && B.focus[0] < mv.focus) return;
    B.busy = true;
    const it = gfMake(mv.fmt);
    pan(`<div class="mb-askh" style="--tc:${MB_TC[mv.type]}"><b>${esc(mv.name)}</b> ${mbTypeChip(mv.type)} <small>Answer right to land it${GF_FAST[it.fmt] ? `, within ${GF_FAST[it.fmt]} seconds for a critical hit` : ''}.</small></div><div id="mbQ"></div>`);
    gfShow(S.querySelector('#mbQ'), it, res => turn({kind: 'move', mv, res}), {tag: `${mv.name}`});
  }
  // one full turn: your action and theirs, the faster monster first
  function turn(mine){
    B.turn++; B.lines = []; B.fb = mine.res ? mine.res.fb : '';
    if (mine.kind === 'move') streakUp(mine.res.ok);
    if (mine.kind === 'move' && mine.res.ok){ if (mine.mv.focus) B.focus[0] = 0; B.focus[0] = Math.min(3, B.focus[0] + (mine.mv.focus ? 0 : 1)); }
    const foeAct = foeChoose(), mySpd = mbStats(me()).spd, foSpd = mbStats(fo()).spd;
    const order = mine.kind === 'move' && (mySpd > foSpd || (mySpd === foSpd && Math.random() < .5)) || mine.kind !== 'move' ? [0, 1] : [1, 0];
    const acts = {0: mine, 1: foeAct}; let i = 0;
    const step = () => {
      if (!B || B.over) return;
      if (i >= order.length){ endTurn(); return; }
      const side = order[i++];
      if (side === 1 && !alive(fo())){ step(); return; }
      if (side === 0 && !alive(me())){ step(); return; }
      const r = act(side, acts[side]);
      if (r.line) B.lines.push(r.line); drawBoxes(); pan(feed() + '<div class="mb-wait"><span></span><span></span><span></span></div>');
      gmLater(() => { if (faintCheck(step)) return; step(); }, r.wait || 1100);
    };
    pan(feed() + '<div class="mb-wait"><span></span><span></span><span></span></div>');
    gmLater(step, mine.res ? 900 : 300);
  }
  // after both acted: burns and hexes tick, then back to the menu
  function endTurn(){
    if (!B || B.over) return;
    [me(), fo()].forEach((m, side) => { if (!alive(m)) return; const s = stOf(m), max = mbStats(m).max;
      if (s.burn){ const d = Math.max(1, Math.round(max * .06)); m.hp -= d; s.burn--; B.lines.push(`${who(side)} is hurt by its burn (−${d}).`); }
      if (s.curse){ const d = Math.max(1, Math.round(max * .07)); m.hp -= d; s.curse--; B.lines.push(`The hex drains ${who(side)} (−${d}).`); } });
    drawBoxes(); save();
    if (faintCheck(menu)) return; menu();
  }
  const who = side => side ? (B.kind === 'wild' ? `the wild ${mbName(fo())}` : `${esc(B.op.name)}’s ${mbName(fo())}`) : `your ${mbName(me())}`;
  const Who = side => { const w = who(side); return w[0].toUpperCase() + w.slice(1); };
  // the other side picks a move like a player would
  function foeChoose(){
    const f = fo(), t = MB_SP[f.sp].type, mv = mbMoves(t), st = stOf(f), myT = MB_SP[me().sp].type, max = mbStats(f).max;
    // a trainer sometimes switches out of a bad matchup
    if (B.kind !== 'wild' && mbEff(myT, t) > 1 && Math.random() < .3){ const k = B.foes.findIndex((x, j) => j !== B.fi && alive(x) && mbEff(myT, MB_SP[x.sp].type) <= 1); if (k >= 0) return {kind: 'fswap', to: k}; }
    let m = mv[1];
    if (B.focus[1] >= 3 && Math.random() < .85) m = mv[3];
    else if (mv[2].fx === 'heal' && f.hp < max * .45) m = mv[2];
    else if (Math.random() < .22 && !((mv[2].fx === 'atkUp' && st.atkUp) || (mv[2].fx === 'guard' && st.guard) || (mv[2].fx === 'tail' && st.tail) || mv[2].fx === 'heal' || (mv[2].fx === 'focus' && B.focus[1] >= 2))) m = mv[2];
    else if (Math.random() < .3) m = mv[0];
    const hard = {quick: 1, main: .92, util: .88, sp: .8}[m.k];
    return {kind: 'move', mv: m, ok: Math.random() < B.acc * hard, crit: Math.random() < .06};
  }
  // one side acts; returns the line to show and how long the animation takes
  function act(side, a){
    const m = side ? fo() : me(), o = side ? me() : fo(), st = stOf(m), ost = stOf(o);
    if (a.kind === 'swapped') return {line: a.line, wait: 900};
    if (a.kind === 'item') return {line: a.line, wait: 700};
    if (a.kind === 'fswap'){ B.fi = a.to; sendOut(1); gsPlay('whoosh'); return {line: `${esc(B.op.name)} calls back their monster and sends out <b>${esc(mbName(fo()))}</b>!`, wait: 1200}; }
    if (a.kind === 'charm') return charmThrow(a);
    if (a.kind === 'stunned'){ st.skip = 0; return {line: `${Who(0)} can’t move!`, wait: 700}; }
    if (a.kind === 'chain' && a.sub === 'power'){ if (!a.n) return {line: 'Nothing to power up with.', wait: 700}; st.charge = Math.min(3, st.charge + a.n); fxCast(0, MB_SP[m.sp].type); return {line: `${Who(0)} powers up! Its next attack is <b>+${st.charge * 30}%</b> stronger.`, wait: 1000}; }
    if (a.kind === 'chain' && a.sub === 'rush'){ if (!a.n) return {line: `Your ${chainName(0, MB_SP[m.sp].type)} fizzles.`, wait: 700};
      a = {kind: 'move', mv: {name: `${a.n}-hit ${chainName(0, MB_SP[m.sp].type)}`, type: MB_SP[m.sp].type, k: 'rush', pw: RUSH.slice(0, a.n).reduce((x, y) => x + y, 0), hits: a.n}, res: {ok: true, fast: false, quality: a.broken ? .5 : 1}}; }
    if (st.skip){ st.skip = 0; return {line: `${Who(side)} can’t move!`, wait: 900}; }
    const mv = a.mv, ok = side ? a.ok : a.res.ok;
    if (!ok){ return {line: side ? `${Who(side)} tries <b>${esc(mv.name)}</b>, but it misses.` : `Your <b>${esc(mv.name)}</b> fizzles.`, wait: 800}; }
    if (side && st.slow && Math.random() < .35){ st.slow--; return {line: `${Who(side)} slips on the frost and misses!`, wait: 900}; }
    if (side && st.slow) st.slow--;
    if (side) B.focus[1] = mv.focus ? 0 : Math.min(3, B.focus[1] + 1);
    // effects without damage
    if (!mv.pw){
      fxCast(side, mv.type);
      const max = mbStats(m).max;
      if (mv.fx === 'atkUp'){ st.atkUp = 2; return {line: `${Who(side)} heats up! Its next 2 attacks hit harder.`}; }
      if (mv.fx === 'guard'){ st.guard = 2; return {line: `${Who(side)} raises a stone wall.`}; }
      if (mv.fx === 'heal'){ const h = Math.min(max - m.hp, Math.round(max * .35 * (side ? 1 : (a.res.quality || 1)))); m.hp += h; return {line: `${Who(side)} regrows and heals ${h}.`}; }
      if (mv.fx === 'focus'){ B.focus[side] = Math.min(3, B.focus[side] + 2); return {line: `${Who(side)} charges up. Focus +2!`}; }
      if (mv.fx === 'tail'){ st.tail = 2; return {line: `A tailwind picks up behind ${who(side)}.`}; }
      if (mv.fx === 'slow'){ ost.slow = 2; return {line: side ? `${Who(0)} is chilled: no critical hits for 2 turns.` : `${Who(1)} is chilled and may slip.`}; }
      if (mv.fx === 'soak'){ ost.soak = 2; return {line: `${Who(1 - side)} is soaked: its attacks are weaker.`}; }
      if (mv.fx === 'curse'){ ost.curse = 3; return {line: `${Who(1 - side)} is hexed.`}; }
      return {line: ''};
    }
    // attacks
    const crit = side ? a.crit : ((a.res.fast || st.tail > 0) && !st.slow);
    if (!side && st.tail && a.res.ok) st.tail--;
    if (!side && st.slow) st.slow--;
    const eff = mbEff(mv.type, MB_SP[o.sp].type);
    let n = mv.pw + (mv.k === 'sp' && m.evo ? 6 : 0);
    const A = mbStats(m), D = mbStats(o);
    n = n * (.55 + .45 * A.atk / D.def) * (1 + m.lv * .06) * 1.02 * eff;
    if (reg().boost === mv.type) n *= 1.2;
    if (crit) n *= 1.5;
    if (st.atkUp){ n *= 1.5; st.atkUp--; }
    if (st.soak){ n *= .67; }
    if (!side && a.res.quality != null && a.res.quality < 1) n *= Math.max(.5, a.res.quality);
    let boost = '';
    if (!side && B.streak >= 2){ n *= 1 + Math.min(5, B.streak) * .1; boost += ` (streak +${Math.min(5, B.streak) * 10}%)`; }
    if (!side && st.charge){ n *= 1 + st.charge * .3; boost += ` (charged +${st.charge * 30}%)`; st.charge = 0; }
    let note = '';
    if (ost.guard && mv.fx !== 'pierce'){ n *= .5; ost.guard--; note = ' The wall takes half.'; }
    if (mv.fx === 'pierce' && ost.guard){ ost.guard = 0; note = ' It smashes through the wall!'; }
    n = Math.max(1, Math.round(n * (.9 + Math.random() * .2)));
    o.hp -= n; if (st.soak) st.soak--;
    fxAttack(side, mv.type, mv.k === 'sp' || mv.hits >= 3, n, crit, eff, mv.hits);
    let fx = '';
    if (alive(o)){
      if (mv.fx === 'burn'){ ost.burn = 3; fx = ' It’s burning!'; }
      if (mv.fx === 'stun' || mv.fx === 'freeze'){ ost.skip = 1; fx = mv.fx === 'freeze' ? ' It’s frozen solid!' : ' It’s stunned!'; }
    }
    if (mv.fx === 'drain'){ const h = Math.min(A.max - m.hp, Math.round(n / 2)); m.hp += h; if (h) fx += ` ${side ? 'It' : 'Yours'} drains ${h} health.`; }
    const sup = eff > 1 ? ' <b class="mb-sup">Super effective!</b>' : eff < 1 ? ' <span class="mb-weak">Not very effective.</span>' : '';
    if (eff > 1 || mv.k === 'sp'){ const g = S.closest('#gmStage') || S; g.classList.remove('mb-shake'); void g.offsetWidth; g.classList.add('mb-shake'); setTimeout(() => g.classList.remove('mb-shake'), 450); }
    return {line: `${Who(side)} uses <b>${esc(mv.name)}</b>${crit ? ' — <b class="mb-crit">critical hit!</b>' : ''} −${n}${boost}.${sup}${note}${fx}`, wait: mv.hits ? 900 + mv.hits * 260 : mv.k === 'sp' ? 1500 : 1150};
  }
  // after an action: did anyone go down? returns true if it took over the flow (then calls cont when ready)
  function faintCheck(cont){
    if (!B || B.over) return true;
    if (!alive(fo())){
      const f = fo(); fo().hp = 0; drawBoxes(); faintFx(1);
      const xp = Math.round((8 + f.lv * 7) * (B.kind === 'boss' ? 1.5 : 1)); (B.xp = B.xp || []).push(xp);
      B.lines.push(`${Who(1)} is knocked out!`);
      const nx = B.foes.findIndex(alive);
      if (nx < 0){ gmLater(() => win(), 1100); return true; }
      gmLater(() => { B.fi = nx; Object.keys(B.st).forEach(k => { if (k === f.id) delete B.st[k]; }); B.focus[1] = 0; sendOut(1); gsPlay('whoosh'); B.lines.push(`${esc(B.op.name)} sends out <b>${esc(mbName(fo()))}</b>!`); drawBoxes(); menu(); }, 1300);
      return true;
    }
    if (!alive(me())){
      me().hp = 0; drawBoxes(); faintFx(0); B.lines.push(`Your ${esc(mbName(me()))} is knocked out!`); save();
      if (!team().some(alive)){ gmLater(() => lose(), 1200); return true; }
      gmLater(() => swapMenu(true), 1200); return true;
    }
    return false;
  }
  function swapMenu(forced){
    const c = team().map((m, k) => [m, k]).filter(([m, k]) => k !== B.mi && alive(m));
    pan(`${feed()}<div class="mb-card"><h3>${forced ? 'Who goes in next?' : 'Switch to…'}</h3><div class="mb-list">${c.map(([m, k]) => { const eff = mbEff(MB_SP[m.sp].type, MB_SP[fo().sp].type), weak = mbEff(MB_SP[fo().sp].type, MB_SP[m.sp].type);
      return `<button class="mb-pickm" data-gb="sw${k}${forced ? 'f' : ''}">${mbThumb(m, 56)}<span><b>${esc(mbName(m))}</b> ${mbTypeChip(MB_SP[m.sp].type)}<small>Lv ${m.lv} · ${m.hp} / ${mbStats(m).max} HP${eff > 1 ? ' · <em class="sup">strong against it</em>' : ''}${weak > 1 ? ' · <em class="weak">weak against it</em>' : ''}</small></span></button>`; }).join('')}</div>
      ${forced ? '' : '<div class="mb-btns"><button class="mb-b" data-gb="back">Back</button></div>'}</div>`);
  }
  function doSwap(k, forced){
    const was = me(); B.mi = k; B.fought.add(me().id); sendOut(0); gsPlay('whoosh');
    const line = forced ? `Go, <b>${esc(mbName(me()))}</b>!` : `You call back ${esc(mbName(was))}. Go, <b>${esc(mbName(me()))}</b>!`;
    if (forced){ B.lines = [line]; menu(); return; }
    B.busy = true; turn({kind: 'swapped', line});
  }
  // a Bond charm: answer to throw it well, then it may join you
  function charm(){
    if (B.busy || !J.bag.charm) return; B.busy = true; const it = gfMake('pick');
    pan(`<div class="mb-askh" style="--tc:#e0457a"><b>Throw a Bond charm</b> <small>Answer right to throw it true.</small></div><div id="mbQ"></div>`);
    gfShow(S.querySelector('#mbQ'), it, res => { J.bag.charm--; if (!J.bag.charm) delete J.bag.charm; turn({kind: 'charm', res}); }, {tag: 'Bond charm'});
  }
  function charmThrow(a){
    const f = fo(), s = mbStats(f), st = stOf(f);
    if (!a.res.ok) return {line: 'The charm flies wide and lands in the grass.', wait: 900};
    const ch = Math.min(.95, .25 + .7 * (1 - f.hp / s.max) + (st.burn || st.curse || st.skip || st.slow ? .1 : 0));
    fxCharm();
    if (Math.random() < ch){
      gmLater(() => { const m = {...f, id: 'm' + (J.nextId = (J.nextId || 1) + 1)}; m.hp = Math.max(1, m.hp); addMon(m); B.joined = m; win(true); }, 1500);
      B.over = true; return {line: `The charm glows… <b>${esc(mbName(f))}</b> wants to join you!`, wait: 1400};
    }
    return {line: `The charm glows… but ${esc(mbName(f))} shakes it off! (${Math.round(ch * 100)}% chance${ch < .5 ? ': weaken it more first' : ''})`, wait: 1300};
  }
  function bagMenu(){
    const ks = ['potion', 'super', 'revive', 'focus'].filter(k => J.bag[k]);
    pan(`${feed()}<div class="mb-card"><h3>Bag</h3>${ks.length ? `<div class="mb-shop">${ks.map(k => `<div class="mb-item">${mbItemIcon(k)}<div><b>${MB_ITEMS[k].n} ×${J.bag[k]}</b><small>${MB_ITEMS[k].tip}. Uses your turn.</small></div><button class="mb-b sm" data-gb="bu${k}">Use</button></div>`).join('')}</div>` : '<p>Nothing to use in battle.</p>'}<div class="mb-btns"><button class="mb-b" data-gb="back">Back</button></div></div>`);
  }

  /* ---- winning, losing ---- */
  function win(joined){
    if (B.done) return; B.done = B.over = true;
    const rg = reg(), coins = B.kind === 'wild' ? 8 + rg.lv[0] * 2 : B.kind === 'trainer' ? 20 + B.foes.length * 10 + J.reg * 10 : 60 + J.reg * 30;
    J.coins += coins; J.wins++; const xp = (B.xp || []).reduce((a, b) => a + b, 0) || 10, ids = [...B.fought];
    const msgs = []; R.evos = [];
    team().forEach(m => { if (!ids.includes(m.id)) return; msgs.push(...grantXp(m, alive(m) ? xp : Math.round(xp / 2))); });
    team().forEach(m => { if (alive(m)) m.hp = Math.min(mbStats(m).max, m.hp + Math.round(mbStats(m).max * .15)); });   // they catch their breath
    let extra = '';
    if (B.kind === 'boss'){ J.badges.push(rg.id); extra = `<div class="mb-badge">${mbBadge(J.reg)}<div><b>${esc(rg.n)} badge!</b><small>You beat ${esc(rg.boss.n)}.</small></div></div>`; gmRec('monster-battle', x => { x.best = Math.max(x.best || 0, J.badges.length); x.wins = (x.wins || 0) + 1; }); }
    if (joined && B.joined) extra += `<div class="mb-joined">${mbThumb(B.joined, 80)}<div><b>${esc(mbName(B.joined))} joined you!</b><small>${J.team.includes(B.joined.id) ? 'It’s on your team.' : 'It went to your collection: swap it in from Team.'}</small></div></div>`;
    gsPlay('win'); save();
    pan(`<div class="mb-card mb-win"><h2>${joined ? 'New friend!' : B.kind === 'boss' ? 'Region boss beaten!' : 'You won!'}</h2><p>+${coins} coins · +${xp} XP to each monster that fought · your team catches its breath (+15% health)</p>${extra}${msgs.length ? `<ul class="mb-msgs">${msgs.map(x => `<li>${x}</li>`).join('')}</ul>` : ''}
      <div class="mb-btns"><button class="mb-go1" data-gb="${B.kind === 'boss' ? 'nextreg' : 'won'}">${B.kind === 'boss' ? (J.reg >= MB_REG.length - 1 ? 'Finish the journey' : `On to ${esc(MB_REG[J.reg + 1].n)}`) : 'Back to the map'}</button></div></div>`);
    if (R.evos.length){ const m = monById(R.evos[0]); gmLater(() => { gmEvent(S, {icon: 'flag', kicker: 'Evolution', title: `${MB_SP[m.sp].n[0]} evolved into ${MB_SP[m.sp].n[1]}!`, tone: 'gold', text: 'Bigger, stronger, and its special hits harder.', ms: 2200}); evoFx(m); }, 500); }
  }
  function lose(){
    if (B.done) return; B.done = B.over = true; const lost = Math.floor(J.coins / 3); J.coins -= lost;
    J.mons.forEach(m => m.hp = mbStats(m).max); J.map = genMap(J.reg, J.seed + (J.wins || 0) * 13 + 7); J.row = 0; J.at = 0; save(); gsPlay('lose');
    pan(`<div class="mb-card"><h2>Your team is worn out</h2><p>You head back to the start of ${esc(reg().n)} to rest. You dropped ${lost} coins on the way. Your team is healed, and the trail has changed.</p><div class="mb-btns"><button class="mb-go1" data-gb="map">Back to the trailhead</button></div></div>`);
  }
  function nextRegion(){
    if (J.reg >= MB_REG.length - 1){ journeyDone(); return; }
    J.reg++; J.map = genMap(J.reg, J.seed); J.row = 0; J.at = 0; J.mons.forEach(m => m.hp = mbStats(m).max); save();
    mapScreen(`Welcome to <b>${esc(reg().n)}</b>! ${esc(reg().sky)}. Your team is rested.`);
    gmEvent(S, {icon: 'flag', kicker: `Region ${J.reg + 1} of 4`, title: reg().n, tone: 'gold', text: reg().sky + '.', ms: 1800});
  }
  function journeyDone(){
    J.done = true; save(); gmRec('monster-battle', x => { x.best = 4; x.champs = (x.champs || 0) + 1; });
    gbResult(S, R, {medal: '★', cls: 'p1', title: 'Champion of all four regions!', sub: `${J.badges.length} badges · ${J.mons.length} monsters collected · ${J.wins} battles won`, again: 'New journey (keep your monsters)',
      extra: `<div class="mb-team">${team().map(m => `<div class="mb-tm">${mbThumb(m, 64)}<div><b>${esc(mbName(m))}</b><small>Level ${m.lv}</small></div></div>`).join('')}</div>`});
  }
  function review(){
    gbResult(S, R, {medal: `${J.badges.length}/4`, cls: '', title: 'Journey saved', sub: `${esc(reg().n)} · ${J.mons.length} monsters · ${J.coins} coins. Pick up where you left off any time.`, again: 'Back to the journey'});
  }

  /* ---- effects ---- */
  const pos = side => side ? [1010, 170] : [430, 250];
  function fxAttack(side, type, big, n, crit, eff, hits){
    const fx = S.querySelector('#mbFx'), [x0, y0] = pos(side), [x1, y1] = pos(1 - side); if (!fx) return;
    // a combo: a quick volley of small shots first, then the last big one carries the total
    if (hits > 1){ for (let h = 1; h < hits; h++) setTimeout(() => { const id = 'v' + Math.random().toString(36).slice(2, 7); fx.insertAdjacentHTML('beforeend', `<g id="${id}" class="mb-shot" style="--x0:${x0}px;--y0:${y0}px;--x1:${x1}px;--y1:${y1 - 20 + h * 12}px"><circle r="12" fill="${MB_TC[type]}" stroke="#fff" stroke-width="3"/></g>`); gsPlay('swish'); setTimeout(() => { const g = fx.querySelector('#' + id); if (g) g.remove(); const t = S.querySelector(side ? '#mbMine' : '#mbFoe'); if (t){ t.classList.remove('hit'); void t.getBoundingClientRect(); t.classList.add('hit'); } }, 500); }, (h - 1) * 230);
      setTimeout(() => fxAttack(side, type, big, n, crit, eff, 0), (hits - 1) * 230); return; }
    const shape = {
      fire: `<circle r="${big ? 30 : 18}" fill="#ffb02e"/><circle r="${big ? 18 : 10}" fill="#fff2a8"/>`,
      water: `<path d="M0 -${big ? 30 : 18} Q${big ? 22 : 13} 0 0 ${big ? 18 : 11} Q-${big ? 22 : 13} 0 0 -${big ? 30 : 18}Z" fill="#5ab4ff" stroke="#fff" stroke-width="3"/>`,
      leaf: `<g fill="#6cc84a" stroke="#2f6a1e" stroke-width="2">${[0, 120, 240].map(a => `<path transform="rotate(${a}) translate(0 -14)" d="M0 -12 Q10 0 0 12 Q-10 0 0 -12Z"/>`).join('')}</g>`,
      rock: `<path d="M-${big ? 26 : 16} 0 L-6 -${big ? 24 : 14} L${big ? 22 : 14} -6 L${big ? 16 : 10} ${big ? 20 : 12} L-8 ${big ? 18 : 12}Z" fill="#a8977f" stroke="#4e3e2e" stroke-width="3"/>`,
      spark: `<path d="M-6 -${big ? 36 : 22} L${big ? 14 : 8} -4 L0 -2 L${big ? 10 : 6} ${big ? 34 : 20} L-${big ? 14 : 8} 4 L0 2Z" fill="#ffe14d" stroke="#8a6a10" stroke-width="2.5"/>`,
      ice: `<g fill="#bff0ff" stroke="#2fa6d6" stroke-width="2.5">${[0, 60, 120].map(a => `<path transform="rotate(${a})" d="M0 -${big ? 28 : 18} L5 0 L0 ${big ? 28 : 18} L-5 0Z"/>`).join('')}</g>`,
      wind: `<path d="M-20 0 A20 20 0 1 1 0 20" stroke="#fff" stroke-width="${big ? 9 : 6}" fill="none" stroke-linecap="round"/><path d="M-10 0 A10 10 0 1 1 0 10" stroke="#cfdcf6" stroke-width="4" fill="none"/>`,
      shadow: `<circle r="${big ? 28 : 17}" fill="#3a2660"/><circle r="${big ? 20 : 12}" fill="#7b52c4" opacity=".8"/><circle r="${big ? 8 : 5}" fill="#ffe27a"/>`,
    }[type];
    const id = 'p' + Math.random().toString(36).slice(2, 7);
    fx.insertAdjacentHTML('beforeend', `<g id="${id}"><g class="mb-shot" style="--x0:${x0}px;--y0:${y0}px;--x1:${x1}px;--y1:${y1}px"><g class="mb-spin">${shape}</g></g></g>`);
    gsPlay(big ? 'thud' : 'whoosh');
    setTimeout(() => {
      const g = fx.querySelector('#' + id); if (g) g.remove();
      const t = S.querySelector(side ? '#mbMine' : '#mbFoe'); if (t){ t.classList.remove('hit'); void t.getBoundingClientRect(); t.classList.add('hit'); }
      fx.insertAdjacentHTML('beforeend', `<g class="gb-pop mb-dmg" transform="translate(${x1} ${y1 - 60})"><path d="M0 -40 L12 -12 L42 -10 L18 8 L26 38 L0 20 L-26 38 L-18 8 L-42 -10 L-12 -12Z" fill="${crit || eff > 1 ? '#ffd34d' : '#fff'}" stroke="${MB_TC[type]}" stroke-width="5"/><text y="9" text-anchor="middle" font-family="'Archivo Black', sans-serif" font-size="24" fill="#2a2230">-${n}</text>${crit ? '<text y="62" text-anchor="middle" font-family="\'Archivo Black\', sans-serif" font-size="20" fill="#fff" stroke="#c0392b" stroke-width="4" paint-order="stroke">CRITICAL!</text>' : ''}</g>`);
      gsPlay('hit');
      setTimeout(() => { const p = fx.querySelector('.mb-dmg'); if (p) p.remove(); }, 1000);
    }, 520);
  }
  function fxCast(side, type){
    const fx = S.querySelector('#mbFx'), [x, y] = pos(side); if (!fx) return;
    fx.insertAdjacentHTML('beforeend', `<g class="mb-cast" transform="translate(${x} ${y})"><circle r="70" fill="none" stroke="${MB_TC[type]}" stroke-width="8"/><circle r="40" fill="${MB_TC[type]}" opacity=".25"/></g>`);
    gsPlay('ding'); setTimeout(() => { const c = fx.querySelector('.mb-cast'); if (c) c.remove(); }, 900);
  }
  function fxCharm(){
    const fx = S.querySelector('#mbFx'); if (!fx) return; gsPlay('whoosh');
    fx.insertAdjacentHTML('beforeend', `<g class="mb-shot mb-charmfx" style="--x0:430px;--y0:250px;--x1:1010px;--y1:170px"><circle r="18" fill="#ff7aa8" stroke="#fff" stroke-width="4"/><path d="M-6 0 h12 M0 -6 v12" stroke="#fff" stroke-width="3"/></g>`);
    setTimeout(() => { const c = fx.querySelector('.mb-charmfx'); if (c) c.remove(); const f = S.querySelector('#mbFoe'); if (f) f.classList.add('glow'); setTimeout(() => f && f.classList.remove('glow'), 900); }, 600);
  }
  function faintFx(side){ const e = S.querySelector(side ? '#mbFoe' : '#mbMine'); if (e) e.classList.add('faint'); gsPlay('lose'); setTimeout(() => e && e.classList.remove('faint'), 1300); }
  function evoFx(m){ const e = S.querySelector('.mb-win'); if (e) e.insertAdjacentHTML('afterbegin', `<div class="mb-evof">${mbThumb({sp: m.sp, evo: 0}, 90)}<span>→</span>${mbThumb({sp: m.sp, evo: 1}, 110)}</div>`); }

  /* ---- clicks ---- */
  function actClick(a){
    if (!J){ if (a.startsWith('st')){ newJourney(a.slice(2)); gmEvent(S, {icon: 'flag', title: `${MB_SP[a.slice(2)].n[0]} joins you!`, tone: 'gold', text: 'Your journey begins in the Sunny Meadow.', ms: 1600}); mapScreen(`Your journey begins! Head for a <b>wild monster</b> first: weaken it, then throw a Bond charm to recruit it. You have ${J.bag.charm}.`); } return; }
    if (a.startsWith('go')){ const [i, k] = a.slice(2).split('_').map(Number); go(i, k); return; }
    if (a === 'map'){ mapScreen(); return; }
    if (a === 'team'){ teamScreen(); return; }
    if (a === 'bag'){ bagScreen(); return; }
    if (a === 'review'){ review(); return; }
    if (a.startsWith('lead')){ const id = a.slice(4); J.team = [id, ...J.team.filter(x => x !== id)]; save(); teamScreen(id); return; }
    if (a.startsWith('bench')){ const id = a.slice(5); if (J.team.length > 1) J.team = J.team.filter(x => x !== id); save(); teamScreen(); return; }
    if (a.startsWith('join')){ const id = a.slice(4); if (J.team.length < 3 && !J.team.includes(id)) J.team.push(id); save(); teamScreen(id); return; }
    if (a.startsWith('use') && !B){ const k = a.slice(3); if (!useOn(k, 'bag')) return; return; }
    if (a.startsWith('on')){ const [k, id] = a.slice(2).split(':'); const line = applyItem(k, id); save();
      if (B && !B.over){ B.busy = true; turn({kind: 'item', line}); } else { bagScreen(); gmEvent(S, {icon: 'flag', title: line, tone: 'good', ms: 1100}); } return; }
    if (a === 'rest'){ J.mons.forEach(m => m.hp = mbStats(m).max); gsPlay('ok'); finishStop('Your team rests by the fire. Everyone is back to full health.'); return; }
    if (a === 'train'){ pan(`<div class="mb-card"><h2>Who trains?</h2><div class="mb-list">${team().map(m => `<button class="mb-pickm" data-gb="tr${m.id}">${mbThumb(m, 56)}<span><b>${esc(mbName(m))}</b><small>Level ${m.lv} · ${m.xp} / ${mbXpNeed(m.lv)} XP</small></span></button>`).join('')}</div></div>`); return; }
    if (a.startsWith('tr')){ train(a.slice(2)); return; }
    if (a === 'tnext'){ const f = R.tnext; R.tnext = null; if (f) f(); return; }
    if (a.startsWith('buy')){ const k = a.slice(3), it = MB_ITEMS[k]; if (!it || J.coins < it.price) return; J.coins -= it.price; J.bag[k] = (J.bag[k] || 0) + 1; save(); gsPlay('coin'); R.shopDraw(`Bought a ${it.n}.`); return; }
    if (a === 'leaveshop' || a === 'evdone'){ finishStop(); return; }
    // battle
    if (!B) return;
    if (a === 'won'){ finishStop(); return; }
    if (a === 'nextreg'){ J.map[J.row][J.at].done = true; nextRegion(); return; }
    if (B.over) return;
    if (a === 'fight' && !B.busy){ moveMenu(); return; }
    if (a === 'back' && !B.busy){ menu(); return; }
    if (a.startsWith('mv')){ useMove(+a.slice(2)); return; }
    if (a === 'chmore'){ const f = R.chainMore; R.chainMore = null; if (f) f(); return; }
    if (a === 'chstop' || a === 'chgo'){ const f = R.chainGo; R.chainGo = null; R.chainMore = null; if (f) f(); return; }
    if (a === 'swap' && !B.busy){ swapMenu(false); return; }
    if (a.startsWith('sw')){ const forced = a.endsWith('f'); doSwap(parseInt(a.slice(2)), forced); return; }
    if (a === 'bbag' && !B.busy){ bagMenu(); return; }
    if (a.startsWith('bu') && !B.busy){ const k = a.slice(2);
      if (k === 'focus'){ J.bag.focus--; if (!J.bag.focus) delete J.bag.focus; B.focus[0] = 3; save(); B.busy = true; turn({kind: 'item', line: 'You drink a Focus drink. Your special is ready!'}); return; }
      useOn(k, 'back'); return; }
    if (a === 'charm'){ charm(); return; }
    if (a === 'stunned' && !B.busy){ B.busy = true; turn({kind: 'stunned'}); return; }
    if (a === 'run' && !B.busy && B.kind === 'wild'){ B.over = true; save(); finishStop(`You slipped away from the wild ${esc(mbName(fo()))}.`); return; }
  }
  return {start, act: actClick, answer(){}, next(){}};
})();

/* ---- scenery ---- */
// the four regions' backdrops (also behind the map, a little calmer there)
function mbBg(ri, map){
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
    <g class="mb-wave">${Array.from({length: 22}, (_, k) => `<path d="M${k * 80 - 80} ${176 + (k % 2) * 18} q20 -8 40 0 t40 0" stroke="#fff" stroke-width="3" fill="none" opacity=".7"/>`).join('')}</g>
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
  const c = [['#7cc35a', '#4f9a3a'], ['#f6e2b0', '#c9a868'], ['#5a4a46', '#ff7a2e'], ['#9aa4b8', '#eef3ff']][ri] || ['#7cc35a', '#4f9a3a'];
  return `<g transform="translate(${x} ${y})"><ellipse cy="10" rx="${rx + 10}" ry="${ry + 8}" fill="rgba(0,0,0,.25)"/><ellipse rx="${rx}" ry="${ry}" fill="${c[0]}" stroke="${c[1]}" stroke-width="6"/><ellipse cx="${-rx * .25}" cy="${-ry * .2}" rx="${rx * .5}" ry="${ry * .4}" fill="#fff" opacity=".18"/></g>`;
}
function campScene(){ return `<svg class="rc-scene" viewBox="0 0 1440 420" aria-hidden="true"><rect width="1440" height="420" fill="#1e2440"/>${Array.from({length: 40}, (_, k) => `<circle cx="${(k * 137) % 1440}" cy="${(k * 53) % 200}" r="${k % 5 ? 1.5 : 3}" fill="#fff" class="${k % 6 ? '' : 'rc-tw'}"/>`).join('')}<path d="M0 260 Q720 220 1440 262 V420 H0Z" fill="#2e4a2a"/>
  <g transform="translate(560 300)"><path d="M-120 40 L0 -120 L120 40Z" fill="#d07a12" stroke="#5a3408" stroke-width="6"/><path d="M-20 40 L0 -20 L20 40Z" fill="#3a2008"/></g>
  <g transform="translate(860 330)"><path d="M-40 20 L40 0 M-40 0 L40 20" stroke="#6e4c2e" stroke-width="12" stroke-linecap="round"/><g class="mb-fire">${mbFlame(0, -24, 2.4, '#ff8a2e', '#ffe066')}</g><circle r="160" fill="#ffb02e" opacity=".08"/></g></svg>`; }
function shopScene(){ return `<svg class="rc-scene" viewBox="0 0 1440 420" aria-hidden="true"><rect width="1440" height="420" fill="#f3e2c0"/><rect y="300" width="1440" height="120" fill="#b07a48"/>${Array.from({length: 12}, (_, k) => `<rect x="${k * 120}" y="300" width="118" height="120" fill="${k % 2 ? '#a06c3c' : '#b07a48'}"/>`).join('')}
  <path d="M220 60 H1220 L1180 130 H260Z" fill="#c0392b"/>${Array.from({length: 10}, (_, k) => `<path d="M${260 + k * 92} 130 q46 30 92 0" fill="${k % 2 ? '#fff' : '#c0392b'}" stroke="#8a2318" stroke-width="2"/>`).join('')}
  <rect x="300" y="200" width="840" height="110" rx="8" fill="#8a5a2e" stroke="#5a3408" stroke-width="6"/>${Object.keys(MB_ITEMS).map((k, i) => `<g transform="translate(${400 + i * 160} 186) scale(1.8)">${mbItemIcon(k, true)}</g>`).join('')}</svg>`; }
function eventScene(k){ return `<svg class="rc-scene" viewBox="0 0 1440 420" aria-hidden="true">${mbBg(0, true)}<g transform="translate(720 280)">${{
  egg: '<ellipse cy="10" rx="90" ry="18" fill="#000" opacity=".2"/><path d="M0 -110 Q70 -100 70 -10 Q70 30 0 30 Q-70 30 -70 -10 Q-70 -100 0 -110Z" fill="#fff6e4" stroke="#2a2230" stroke-width="6"/><path d="M-40 -60 l20 10 l14 -14 l18 14 l20 -10" stroke="#e0457a" stroke-width="6" fill="none"/><circle cx="30" cy="-20" r="10" fill="#7cc8ff"/><circle cx="-26" cy="-2" r="8" fill="#ffd34d"/>',
  cave: '<path d="M-240 40 Q-200 -160 0 -170 Q200 -160 240 40Z" fill="#5a5a66" stroke="#2a2230" stroke-width="6"/><path d="M-90 40 Q-80 -90 0 -96 Q80 -90 90 40Z" fill="#1a1620"/><circle cx="-30" cy="-40" r="6" fill="#ffe27a"/><circle cx="30" cy="-40" r="6" fill="#ffe27a"/>',
  sage: '<ellipse cy="40" rx="80" ry="14" fill="#000" opacity=".2"/><path d="M-50 40 L-30 -80 L30 -80 L50 40Z" fill="#4b3f8a" stroke="#2a2230" stroke-width="6"/><circle cy="-110" r="34" fill="#f3d2b0" stroke="#2a2230" stroke-width="6"/><path d="M-30 -96 Q0 -40 30 -96" fill="#fff" stroke="#2a2230" stroke-width="4"/><path d="M-46 -130 L0 -200 L46 -130Z" fill="#4b3f8a" stroke="#2a2230" stroke-width="6"/><path d="M70 40 L90 -140" stroke="#8a5a2e" stroke-width="10" stroke-linecap="round"/><circle cx="92" cy="-146" r="14" fill="#7cc8ff" stroke="#2a2230" stroke-width="4"/>',
  berries: '<circle r="110" cy="-40" fill="#3f8a2e" stroke="#2a2230" stroke-width="6"/>' + Array.from({length: 14}, (_, i) => `<circle cx="${Math.round(Math.cos(i * 2.4) * 70)}" cy="${Math.round(-40 + Math.sin(i * 2.4) * 70)}" r="12" fill="#c0306a" stroke="#2a2230" stroke-width="3"/>`).join(''),
}[k]}</g></svg>`; }
const mbItemIcon = (k, raw) => { const s = {
  potion: '<path d="M-6 -16 h12 v6 l8 10 v14 q0 4 -4 4 h-20 q-4 0 -4 -4 v-14 l8 -10Z" fill="#ff7aa8" stroke="#2a2230" stroke-width="2.5"/><rect x="-7" y="-20" width="14" height="5" fill="#8a5a2e"/>',
  super: '<path d="M-6 -16 h12 v6 l8 10 v14 q0 4 -4 4 h-20 q-4 0 -4 -4 v-14 l8 -10Z" fill="#7b52c4" stroke="#2a2230" stroke-width="2.5"/><rect x="-7" y="-20" width="14" height="5" fill="#ffd34d"/><path d="M-4 4 h8 M0 0 v8" stroke="#fff" stroke-width="3"/>',
  revive: '<path d="M0 -16 L5 -5 L17 -4 L8 4 L11 16 L0 10 L-11 16 L-8 4 L-17 -4 L-5 -5Z" fill="#ffd34d" stroke="#2a2230" stroke-width="2.5"/>',
  focus: '<rect x="-9" y="-16" width="18" height="32" rx="5" fill="#2f86e0" stroke="#2a2230" stroke-width="2.5"/><path d="M2 -8 l-6 9 h6 l-4 9" stroke="#ffe14d" stroke-width="3" fill="none"/>',
  charm: '<circle r="15" fill="#ff7aa8" stroke="#2a2230" stroke-width="2.5"/><path d="M-15 0 h30" stroke="#2a2230" stroke-width="2.5"/><circle r="5" fill="#fff" stroke="#2a2230" stroke-width="2.5"/>',
}[k]; return raw ? s : `<svg viewBox="-22 -22 44 44" width="40" height="40" aria-hidden="true">${s}</svg>`; };
const mbBadge = ri => `<svg viewBox="-30 -30 60 60" width="56" height="56" aria-hidden="true"><path d="M0 -26 L22 -13 L22 13 L0 26 L-22 13 L-22 -13Z" fill="${['#4caf3f', '#2f86e0', '#f0652f', '#e8b414'][ri]}" stroke="#2a2230" stroke-width="3"/><path d="M0 -14 L4 -4 L14 -4 L6 3 L9 13 L0 7 L-9 13 L-6 3 L-14 -4 L-4 -4Z" fill="#fff"/></svg>`;

GM_PLAYS['monster-battle'] = () => GB['monster-battle']; GM_LEN['monster-battle'] = [];
GM_FOES['monster-battle'] = 0;
GM_HOW['monster-battle'] = 'A journey across four regions with your own team of monsters. Pick a starter, then choose your path: wild monsters to recruit, rival trainers, camps, shops, surprises, and a boss at the end of each region. In battle, pick a move, then answer to land it: quick moves are true or false, main moves a normal question, type moves a match, order, spot or build question, and specials (with a full Focus meter) ask you to build the answer. Fast right answers are critical hits. Your journey is saved, so you can stop any time.';
