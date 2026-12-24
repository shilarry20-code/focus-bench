/* ---------- Kingdom, part 4: how a reign ends ----------
   - The Grand Council: once every land is yours or sworn to you, you can call it. A crisis year in four seasons, twelve
     questions put by the whole court, the ones you have missed most first. Four candles burn on the table and every wrong
     answer puts one out; hold until the end with one still lit and the realm enters its Golden Age.
   - The Golden Age: your reign is remembered with a title. Rule on, or pass the crown to your heir.
   - The fall: Favor at zero for two seasons in a row and the people walk away. Your heir starts over.
   - Relics: an heir takes one treasure into the next realm, and it gives them a start. A crown passed on in a Golden Age
     keeps the older relics too; after a fall only one is saved.
   Saved: K.st (what you did), K.grand {next}, K.golden {t, title}, K.low, K.fallen; and beside the realms in 'fb.king',
   under 'line:' + the guide: {relics, past: [{realm, title, years, lands, end}]}. */
(() => {
  const KG = window.KG, K = () => KG.K, S = () => KG.S, esc5 = x => esc(String(x)), KEY = 'fb.king';
  const RELIC = {
    crown:   {name: 'The First King’s Crown', gives: '+15% Favor', do: k => { k.favor = Math.min(100, k.favor + 15); }},
    compass: {name: 'The Cartographer’s Compass', gives: 'three more lands already charted', do: k => chart(k, 3)},
    lamp:    {name: 'The Scholar’s Lamp', gives: '+40 Lore', do: k => { k.lore = (k.lore || 0) + 40; }},
    scales:  {name: 'The Treasurer’s Scales', gives: '+150 Gold', do: k => { k.gold += 150; }},
    horn:    {name: 'The Captain’s War Horn', gives: 'a second squad of Scouts', do: k => { k.squads = k.squads || {}; k.squads.scouts = Math.max(2, k.squads.scouts || 1); k.lineup = ['scouts', 'scouts']; k.form = null; }},
    sickle:  {name: 'The Golden Sickle', gives: '+100 Grain', do: k => { k.grain = (k.grain || 0) + 100; }}};
  const IDS = Object.keys(RELIC), pic = (id, h) => `<img src="${KG.ART('relics/' + id)}" alt="" style="height:${h}px">`;
  const lineOf = gid => { const a = store.get(KEY, {}) || {}; return a['line:' + gid] || {relics: [], past: []}; };
  const saveLine = L => { const a = store.get(KEY, {}) || {}; a['line:' + KG.G.id] = L; store.set(KEY, a); };
  // the nearest lands still under fog are drawn on the map
  function chart(k, n){
    const at = i => KG.hx(...k.world.places[i][0]), s = at(k.lands.findIndex(L => L.seat));
    k.lands.map((L, i) => ({L, d: Math.hypot(at(i)[0] - s[0], at(i)[1] - s[1])})).filter(x => !x.L.rv && !KG.known(x.L)).sort((a, b) => a.d - b.d).slice(0, n).forEach(x => { k.seen[x.L.id] = 1; });
  }
  // a new realm opens the chest its family left it
  KG.on.start.push(() => { const k = K(); if (!k) return; k.st = k.st || {right: 0, asked: 0};
    if (k.rel) return; const fresh = k.year === 1 && k.month === 1 && !k.greeted, line = lineOf(KG.G.id); k.rel = fresh ? line.relics.slice() : [];
    if (fresh){ k.reign = line.past.length + 1; k.rel.forEach(id => RELIC[id] && RELIC[id].do(k)); } KG.save(); });
  KG.tally = ok => { const k = K(); if (!k) return; k.st = k.st || {right: 0, asked: 0}; k.st.asked++; if (ok) k.st.right++; };

  /* ---- is it time? ---- */
  const united = () => !!K().rvs && K().lands.every(L => KG.claimed(L) || L.rv && K().rvs[L.rv] && K().rvs[L.rv].vassal);
  const canCall = () => united() && !K().golden && KG.R.pool.length >= 4 && KG.turn() >= ((K().grand || {}).next || 0);
  const alerts0 = KG.rivals.alerts;
  KG.rivals.alerts = () => { const k = K(), out = [];
    if (k.favor <= 0 && k.low) out.push(`<div class="kg4-alert bad"><b>Your people are leaving</b><small>If Favor is still at zero when this month ends, the realm falls. Right answers in council win it back.</small></div>`);
    if (canCall()) out.push(`<button class="kg4-alert grand" data-kg="grand"><b>Call the Grand Council</b><small>Every land answers to you. One last test stands between you and a Golden Age.</small></button>`);
    else if (united() && !k.golden && KG.turn() < ((k.grand || {}).next || 0)) out.push(`<div class="kg4-alert"><b>The Grand Council must wait</b><small>It can be called again in ${k.grand.next - KG.turn()} month${k.grand.next - KG.turn() === 1 ? '' : 's'}.</small></div>`);
    return alerts0() + (out.length ? `<div class="kg4-alerts">${out.join('')}</div>` : ''); };
  KG.on.panel.push(L => { const k = K(); if (!L.seat || !(k.rel && k.rel.length || k.golden)) return '';
    return `<div class="kg5-seat">${k.golden ? `<small class="kg-kick">The Golden Age</small><p>You are remembered as <b>${esc5(k.golden.title)}</b>.</p><button class="kg-btn" data-kg="heir">Pass the crown to your heir</button>` : ''}
      ${k.rel && k.rel.length ? `<small class="kg-kick">Relics of your line</small><div class="kg5-rel">${k.rel.map(id => `<span title="${esc5(RELIC[id].name + ': ' + RELIC[id].gives)}">${pic(id, 38)}</span>`).join('')}</div>` : ''}</div>`; });
  // Favor at zero: one season's warning, then the end
  KG.on.season.push(() => { const k = K(); if (k.favor > 0){ k.low = 0; return ''; } k.low = (k.low || 0) + 1; if (k.low >= 2) k.fallen = 1; KG.save();
    return `<div class="kg-harv"><ul class="kg-news"><li class="kg-n-lost"><b>${k.fallen ? 'The last of them have gone.' : 'Favor is at zero.'}</b> ${k.fallen ? 'Nobody came to the gates this morning.' : 'Families are packing their carts. If it’s still at zero when next month ends, the realm falls.'}</li></ul></div>`; });

  /* ---- the Grand Council ---- */
  const YEAR = [
    {name: 'Spring', what: 'The pretender', who: ['vex', 'aldric', 'maren'], lines: [
      '“There’s a man in the north who says he’s your father’s son. He has a ring, a good story, and four thousand people who like him. Tell me we’re better than a good story.”',
      '“The old lords are asking which of you to kneel to, Your Majesty. They’ll take their answer from how you speak today.”',
      '“His proof is a page torn from one of my books. I have the rest of the book. Help me read it properly.”']},
    {name: 'Summer', what: 'The dry wells', who: ['hesta', 'coin', 'osric'], lines: [
      '“No rain since the thaw. I can dig deeper, but only if we dig in the right place. I get one try at this.”',
      '“Bread has tripled. The bakers blame the millers, the millers blame me, and I’m running out of people to blame.”',
      '“The river’s so low the forge wheel stopped. My lads are hauling water by hand. Give them a reason to keep at it.”']},
    {name: 'Autumn', what: 'The empty chest', who: ['coin', 'maren', 'vex'], lines: [
      '“I’ve counted it four times, Your Majesty. There’s enough for the soldiers or enough for the seed. I would very much like to be wrong.”',
      '“People have stopped sending their children to the school. They say there’s no point starting a book they won’t finish.”',
      '“Somebody in this room has been writing to the pretender. No, don’t look around. Just answer me carefully.”']},
    {name: 'Winter', what: 'The long night', who: ['rhea', 'osric', 'aldric'], lines: [
      '“They’re at the foot of the hill. I’ve got every squad we own on that wall, and they’re watching this window to see if the light’s still on.”',
      '“That’s the last of the arrows. After this we’re down to what’s in our heads.”',
      '“I crowned you in this room. I’d like to see morning from it. One more, Your Majesty.”']}];
  const COURT = {vex: ['Spymaster Vex', 7], coin: ['Treasurer Coin', 20], maren: ['Scholar Maren', 33], aldric: ['Chancellor Aldric', 50], hesta: ['Master Builder Hesta', 67], rhea: ['Captain Rhea', 80], osric: ['Armorer Osric', 93]};
  let GC = null;
  // the questions you know least, past mistakes first; what is tied is shuffled
  function hardest(n){
    const qs = KG.R.pool.map(q => { const miss = q.src ? typeof inMistakes === 'function' && inMistakes(q.src) : (KG.own()[KG.qkey(q)] || {}).lastOk === false, st = q.src ? q.src.st : KG.own()[KG.qkey(q)];
      return {q, s: (miss ? 0 : 1) + KG.qm(q) + (st && st.seen ? 0 : .3) + Math.random() * .08}; }).sort((a, b) => a.s - b.s).slice(0, n).map(x => x.q);
    return KG.shuffled(qs, Date.now() & 0xffff).map(q => typeof gmShuffleQ === 'function' ? gmShuffleQ(q) : q);
  }
  // a council left halfway goes on from the same question with the same candles (K.gc)
  function pickUp(){ const s = K().gc, by = s && new Map(KG.R.pool.map(q => [KG.qkey(q), q])), qs = s && s.keys.map(k => by.get(k)); if (!s || qs.some(q => !q)){ K().gc = null; return null; }
    return {qs: qs.map(q => typeof gmShuffleQ === 'function' ? gmShuffleQ(q) : q), i: s.i, lit: s.lit, right: s.right}; }
  function grand(){ if (!canCall()) return; const n = Math.min(12, KG.R.pool.length); GC = pickUp() || {qs: hardest(n), i: 0, lit: 4, right: 0}; KG.V = {screen: 'grand', sel: KG.V && KG.V.sel}; if (KG.fx) KG.fx('fanfare'); if (GC.lit <= 0 || GC.i >= GC.qs.length) grandEnd(); else if (GC.i) ask5(); else opening(); }
  const candles = () => `<div class="kg5-candles" role="img" aria-label="${GC.lit} of 4 candles still lit">${[0, 1, 2, 3].map(i => `<i class="${i < GC.lit ? 'lit' : ''}"></i>`).join('')}</div>`;
  function stage(who, inner, sub, enter){
    S().innerHTML = `<div class="kg kg5-grand">${KG.bar()}<div class="kg-scene kg-vn kg-vnsite"><svg class="kg-sitesc kg5-bg" viewBox="0 0 1376 768" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><image href="${KG.ART('backgrounds/grand-council')}" width="1376" height="768" preserveAspectRatio="xMidYMid slice"/></svg>
      ${Object.entries(COURT).filter(([n]) => n !== who).map(([n, [, x]]) => `<img class="kg5-seated" style="left:${x}%" src="${KG.ART('advisors/' + n + '-neutral')}" alt="">`).join('')}
      <img class="kg-vnchar${enter ? ' kg-enter' : ''}" id="kg5Who" src="${KG.ART('advisors/' + who + '-neutral')}" alt="${COURT[who][0]}">${candles()}
      <div class="kg-hall"><div class="kg-pet kg-vnbox"><div class="kg-vnname"><b>${COURT[who][0]}</b><small>${esc5(sub)}</small></div><div class="kg-vnscroll">${inner}</div></div></div></div></div>`;
  }
  function opening(){
    stage('aldric', `<p class="kg-frame">“This is the whole court, Your Majesty. We’ve never all sat at this table before, and I hoped we never would. There’s a hard year coming. We’ll each bring you what we can’t solve alone.”</p>
      <p class="kg4-tnote">${GC.qs.length} questions, picked from the ones you find hardest. Four candles are lit, and a wrong answer puts one out. If the last one goes dark, the council breaks up. End the year with one still burning and the realm enters its Golden Age.</p>
      <div class="kg-btns"><button class="kg-btn" data-kg="map">Not yet</button><button class="kg-go" data-kg="grandgo">Take your seat</button></div>`, 'The Grand Council', 1);
  }
  function ask5(){
    const n = GC.qs.length, si = Math.min(3, Math.floor(GC.i * 4 / n)), Y = YEAR[si], first = Math.ceil(si * n / 4), j = (GC.i - first) % 3, who = Y.who[j];
    stage(who, `<small class="kg-pn">Question ${GC.i + 1} of ${n}</small><p class="kg-frame">${Y.lines[j]}</p><div id="kg5Q"></div>`, `${Y.name} · ${Y.what}`, 1);
    const host = S().querySelector('#kg5Q'), img = S().querySelector('#kg5Who');
    KG.askFmt(host, 'pick', K().lands.find(L => L.seat), res => {
      img.classList.remove('kg-enter'); img.src = KG.ART(`advisors/${who}-${res.ok ? 'pleased' : 'displeased'}`); if (res.ok) GC.right++; else { GC.lit--; if (KG.fx) KG.fx('toll'); const c = S().querySelector('.kg5-candles'); if (c) c.outerHTML = candles(); }
      GC.i++; const over = GC.lit <= 0, end = over || GC.i >= n; K().gc = {keys: GC.qs.map(KG.qkey), i: GC.i, lit: GC.lit, right: GC.right}; KG.save();
      host.innerHTML = `<div class="kg-result ${res.ok ? 'good' : 'bad'}"><p>${res.ok ? '<b class="kg-good">The table steadies.</b>' : `<b class="kg-bad">A candle goes out.</b> ${GC.lit ? GC.lit + ' left.' : 'The room is dark.'}`}</p>${res.fb || ''}<div class="kg-btns"><button class="kg-go" data-kg="${end ? 'grandend' : 'grandgo'}">${end ? (over ? 'Leave the table' : 'See the morning') : 'Go on'}</button></div></div>`;
      const sc = S().querySelector('.kg-vnscroll'); if (sc) sc.scrollTop = host.offsetTop - sc.offsetTop - 8;
    }, GC.qs[GC.i]);
  }
  function grandEnd(){
    const k = K(), won = GC.lit > 0; k.gc = null;
    if (won){ k.golden = {t: KG.turn(), title: titleFor(GC.lit === 4)}; k.favor = 100; KG.save(); GC = null; if (KG.fx) KG.fx('flourish'); return golden(); }
    k.favor = Math.max(1, k.favor - 15); k.grand = {next: KG.turn() + 3}; KG.save();
    stage('aldric', `<p class="kg-frame">“Go and sleep, Your Majesty. The kingdom’s still there. It’s bruised, that’s all. We’ll sit down again when we’ve learned what this year had to teach us.”</p>
      <p class="kg4-tnote">${GC.right} of ${GC.i} answered right. −15% Favor. You can call the Grand Council again in 3 months.</p><div class="kg-btns"><button class="kg-go" data-kg="map">Return to the map</button></div>`, 'The candles are out', 1);
    S().querySelector('#kg5Who').src = KG.ART('advisors/aldric-displeased'); GC = null;
  }

  /* ---- what you are remembered as ---- */
  function deeds(){
    const k = K(), R = Object.values(k.rvs || {}), built = Object.values(k.prov || {}).reduce((s, p) => s + Object.keys(p.t || {}).length, 0);
    return {years: k.year, lands: k.lands.filter(KG.claimed).length, sworn: KG.swornN(), taken: k.lands.filter(L => L.home && !L.rv).length, won: R.reduce((s, x) => s + (x.lost || 0), 0), vassals: R.filter(x => x.vassal).length, broke: R.reduce((s, x) => s + (x.broke || 0), 0), built, right: k.st.right, asked: k.st.asked};
  }
  function titleFor(flawless){ const d = deeds(), n = K().lands.filter(L => L.home).length || 1;
    return d.broke >= 2 ? 'the Oathbreaker' : flawless ? 'the Wise' : d.taken >= n * .8 ? 'the Conqueror' : d.vassals && d.taken <= n * .5 && !d.broke ? 'the Peacemaker' : d.built >= d.lands * 6 ? 'the Builder' : d.years <= 3 ? 'the Swift' : 'the Steadfast'; }
  const WHY = {'the Oathbreaker': 'You won it all, and nobody ever quite believed your signature.', 'the Wise': 'Not one candle went out.', 'the Conqueror': 'Most of the map was somebody else’s before you marched.', 'the Peacemaker': 'You left your rivals their halls and their names, and they kept their word.',
    'the Builder': 'Wherever you ruled, something new was standing by spring.', 'the Swift': 'Other rulers needed a lifetime. You needed a few good years.', 'the Steadfast': 'You were tested every season, and you were still there every spring.'};
  const deedRow = d => [[d.years, 'year' + (d.years === 1 ? '' : 's') + ' of rule'], [d.lands, 'lands held'], [d.sworn, 'lands sworn to you'], [d.won, 'war battles won'], [d.built, 'things built'], [d.asked ? `${d.right} of ${d.asked}` : 0, 'questions answered right']].filter(x => x[0]).map(([n, t]) => `<span><b>${n}</b>${t}</span>`).join('');
  const ending = (cls, bg, inner) => { S().innerHTML = `<div class="kg kg5-end ${cls}"><svg class="kg5-full" viewBox="0 0 1376 768" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><image href="${KG.ART('backgrounds/' + bg)}" width="1376" height="768" preserveAspectRatio="xMidYMid slice"/></svg><div class="kg5-card"><div class="kg-mcard">${inner}</div></div></div>`; };
  function golden(){ const k = K(); KG.V = {screen: 'golden', sel: k.lands.findIndex(L => L.seat)};
    ending('gold', 'golden-age', `<small class="kg-kick">Year ${k.year}, month ${k.month} · ${esc5(k.realm)}</small><h2>The Golden Age</h2><p class="kg5-title">You will be remembered as <b>${esc5(k.golden.title)}</b></p><p>${WHY[k.golden.title] || ''}</p><div class="kg5-deeds">${deedRow(deeds())}</div>
      <p class="kg-frame">“Every bell in the kingdom, Your Majesty. Listen to that. I told your father you’d manage it.” <i>Chancellor Aldric</i></p><div class="kg-mbtns"><button class="kg-btn" data-kg="map">Rule on</button><button class="kg-go" data-kg="heir">Pass the crown to your heir</button></div>`); }
  function fallen(){ const k = K(); KG.V = {screen: 'fallen', sel: k.lands.findIndex(L => L.seat)};
    ending('gone', 'fallen-realm', `<small class="kg-kick">Year ${k.year}, month ${k.month} · ${esc5(k.realm)}</small><h2>The realm has fallen</h2><p>There was no battle. One family left, then a street, then a town. By the first snow there was nobody left to rule.</p><div class="kg5-deeds">${deedRow(deeds())}</div>
      <p class="kg-frame">“I kept one thing back for your child, Your Majesty. They’ll do better. You’d be surprised how often they do.” <i>Chancellor Aldric</i></p><div class="kg-mbtns"><button class="kg-go" data-kg="heir">See what was saved</button></div>`); if (KG.fx) KG.fx('toll'); }
  // the heir picks one relic. After a Golden Age the older ones come along too; after a fall three were saved to choose from
  function heir(){
    const k = K(), fell = !!k.fallen, line = lineOf(KG.G.id), have = k.rel || []; if (!fell && !k.golden) return;
    if (fell && !k.saved3){ k.saved3 = KG.shuffled(IDS, k.seed + k.year).slice(0, 3); KG.save(); }
    const offer = fell ? k.saved3 : IDS.filter(id => !have.includes(id));
    KG.V = {screen: fell ? 'fallen' : 'golden', sel: 0};
    ending(fell ? 'gone' : 'gold', fell ? 'fallen-realm' : 'golden-age', `<small class="kg-kick">The heir’s chest</small><h2>${offer.length ? 'Choose one relic' : 'The chest is full'}</h2>
      <p>${fell ? `Only one can be saved from the ruins${have.length ? ', and the older relics are lost' : ''}.` : offer.length ? `Your heir takes it into the next realm${have.length ? `, along with ${have.length === 1 ? 'the one' : 'the ' + have.length} your line already carries` : ''}.` : 'Your heir carries all six into the next realm.'}</p>
      <div class="kg5-pick">${offer.map(id => `<button data-kg="relic" data-id="${id}" aria-pressed="false"><span>${pic(id, 92)}</span><b>${esc5(RELIC[id].name)}</b><small>The next realm starts with ${esc5(RELIC[id].gives)}.</small></button>`).join('')}</div>
      <p class="kg5-warn">This ends ${esc5(k.realm)} for good. What you’ve learned stays with you.</p>
      <div class="kg-mbtns">${fell ? '' : '<button class="kg-btn" data-kg="map">Not yet</button>'}<button class="kg-go" data-kg="crownnext" ${offer.length ? 'disabled' : ''}>Begin the next reign</button></div>`);
  }
  let picked = null;
  function next5(){
    const k = K(), fell = !!k.fallen, line = lineOf(KG.G.id), have = k.rel || [], d = deeds(); if (!fell && !k.golden) return; if (!picked && (fell || have.length < IDS.length)) return;
    saveLine({relics: fell ? [picked] : [...new Set([...have, picked].filter(Boolean))], past: [...line.past, {realm: k.realm, title: fell ? 'the Forgotten' : k.golden.title, years: d.years, lands: d.lands, end: fell ? 'fell' : 'golden'}].slice(-12)});
    picked = null; KG.anew();
  }
  // the family's chest and its past rulers, on the cartographer's table
  KG.chest = g => { const L = lineOf(g.id); if (!L.relics.length && !L.past.length) return ''; const last = L.past[L.past.length - 1];
    return `<div class="kg5-chest">${L.relics.length ? `<span>${L.relics.map(id => `<i title="${esc5(RELIC[id].name + ': ' + RELIC[id].gives)}">${pic(id, 34)}</i>`).join('')}</span>` : ''}<small>${last ? `Your line’s last ruler was ${esc5(last.title)}, after ${last.years} year${last.years === 1 ? '' : 's'}.` : ''}${L.relics.length ? ` You bring ${L.relics.length === 1 ? 'this' : 'these'} into the new realm.` : ''}</small></div>`; };

  KG.on.act.push((a, b) => {
    if (a === 'devUnite'){ const k = K(); k.lands.forEach(L => { if (!L.home && !L.rv && !KG.claimed(L)) k.alg[L.id] = 65; if (L.rv && !L.home){ L.rv = null; k.alg[L.id] = 65; } }); Object.values(k.rvs).forEach(x => { if (!x.gone){ x.vassal = 1; x.met = x.met || 1; x.at = null; } }); k.lands.forEach(L => { k.seen[L.id] = 1; }); k.greet = []; k.envoy = k.offer = null; k.golden = null; k.grand = null; KG.save(); return KG.mapScreen(k.lands.findIndex(L => L.seat)); }
    if (a === 'devFall'){ const k = K(); k.favor = 0; k.fallen = 1; KG.save(); return fallen(); }
    if (a === 'grand') grand(); else if (a === 'grandgo') ask5(); else if (a === 'grandend') grandEnd(); else if (a === 'heir'){ picked = null; heir(); } else if (a === 'crownnext') next5();
    else if (a === 'relic'){ picked = b.dataset.id; S().querySelectorAll('.kg5-pick button').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); const g = S().querySelector('[data-kg=crownnext]'); if (g) g.disabled = false; }
    // a fallen realm can't be played on: whatever you press next, this is what you find
    if (a !== 'heir' && a !== 'relic' && a !== 'crownnext' && K() && K().fallen && KG.V && !['fallen', 'council', 'summary'].includes(KG.V.screen) && !S().querySelector('.kg-modal')) fallen(); });
  KG.on.map.push(() => { const k = K(); if (k.fallen) return fallen();
    if (canCall() && !k.told){ k.told = 1; KG.save(); setTimeout(() => { if (KG.V && KG.V.screen === 'map' && !S().querySelector('.kg3-vnov,.kg-modal')) KG.talk4({img: 'advisors/aldric-pleased', who: 'Chancellor Aldric', sub: 'Every land on the map', line: '“I’ve looked twice, Your Majesty. Every land on this map is yours or has sworn to you. There’s nobody left to march on.”', note: 'You can call the Grand Council now, from the panel beside the map. Pass it and the realm enters its Golden Age.', btns: [{t: 'So it’s come to this', go: 1, fn: () => {}}]}); }, 900); } });
  const mood0 = KG.mood; KG.mood = s => ({skirmish: KG.V && KG.V.rid ? 'war:' + KG.V.rid : 'war', grand: 'grand', golden: 'golden', fallen: 'fallen'})[s] || mood0(s);
  Object.assign(KG, {RELIC, united, hardest, deeds, titleFor});
})();
