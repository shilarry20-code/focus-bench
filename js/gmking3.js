/* ---------- Kingdom, Part 3: Research, Armory, Barracks & Tactical Hex Skirmish ---------- */
(() => {
  const KG = window.KG; if (!KG) return;
  const K = () => KG.K, S = () => KG.S;
  const esc2 = x => esc(String(x));

  /* ---- 12-troop shared roster (each with its own visual-novel character) ---- */
  const TROOPS = [
    {id: 'scouts',        name: 'Scouts',        bld: 'barracks', ic: '🗡',  hp: 22, atk: 6,  move: 2, range: 1, tech: 'charter', who: 'Scout Lyra',        col: '#4a7c59', say: 'Fast flanker; ignores forest penalty.', line: '“I’ve mapped their flank, Your Majesty. Give the word and we strike!”'},
    {id: 'shieldbearers', name: 'Shieldbearers', bld: 'barracks', ic: '🛡',  hp: 40, atk: 7,  move: 1, range: 1, tech: 'shieldwall', who: 'Shieldbearer Brom', col: '#4a628a', say: 'High-HP wall; adjacent allies take −25% dmg.', line: '“Lock shields and hold the line! Nothing gets past us.”'},
    {id: 'spearmen',      name: 'Spearmen',      bld: 'barracks', ic: '🔱', hp: 28, atk: 9,  move: 2, range: 1, tech: 'pike', who: 'Spearman Kael',     col: '#8a5a36', anti: 1, say: '2× dmg vs cavalry & brutes; holds fords.', line: '“Pikes leveled, Your Majesty. Let their riders come!”'},
    {id: 'reavers',       name: 'Reavers',       bld: 'barracks', ic: '🪓', hp: 24, atk: 12, move: 2, range: 1, tech: 'heavy', who: 'Reaver Torin',      col: '#8f3b32', say: 'High-damage shock infantry.', line: '“Axes ready! Point me at their weakest flank.”'},
    {id: 'brutes',        name: 'Shield brutes', bld: 'barracks', ic: '🔨', hp: 36, atk: 10, move: 1, range: 1, tech: 'heavy', who: 'Brute Garrik',      col: '#5e4b3c', brute: 1, say: 'Heavy melee; knocks foes back 1 hex.', line: '“One good swing and they’ll fly back a league.”'},
    {id: 'archers',       name: 'Archers',       bld: 'archery',  ic: '🏹', hp: 20, atk: 8,  move: 2, range: 3, tech: 'bowyers', who: 'Archer Wren',       col: '#3f7a4d', hillR: 1, say: 'Range 3 (+1 on Hills).', line: '“The wind is steady from the ridge. Ready to loose on your command.”'},
    {id: 'axethrowers',   name: 'Axe throwers',  bld: 'archery',  ic: '🎯', hp: 22, atk: 9,  move: 2, range: 2, tech: 'hatchet', who: 'Skirmisher Dax',    col: '#7d4b34', pierce: 1, say: 'Range 2; ignores Brace & Shield cover.', line: '“No shield’s thick enough to stop a flying hatchet.”'},
    {id: 'crossbowmen',   name: 'Crossbowmen',   bld: 'archery',  ic: '🏹', hp: 22, atk: 11, move: 1, range: 3, tech: 'crossbow', who: 'Crossbowman Holt',  col: '#4b5568', pierce: 1, say: 'Range 3; heavy armor-piercing bolts.', line: '“Bolts cranked and sighted, Your Majesty.”'},
    {id: 'warriders',     name: 'War riders',    bld: 'stables',  ic: '🐺', hp: 26, atk: 9,  move: 3, range: 1, tech: 'horse', who: 'Outrider Vance',    col: '#7a5638', cav: 1, say: 'Move 3; fastest cavalry flanker.', line: '“Saddles tight! We’ll ride circles around them.”'},
    {id: 'knights',       name: 'Knights',       bld: 'stables',  ic: '🐎', hp: 34, atk: 11, move: 2, range: 1, tech: 'knight', who: 'Knight Ser Rowan',  col: '#967432', cav: 1, charge: 1, say: 'Armored cavalry; +4 dmg after moving 2+ hexes.', line: '“Lances lowered, Your Majesty. For the crown!”'},
    {id: 'friars',        name: 'Friars',        bld: 'chapel',   ic: '✨', hp: 22, atk: 10, move: 2, range: 2, tech: 'holy', who: 'Friar Anselm',      col: '#5b4e78', heal: 1, say: 'Heals wounded friendly squads at Range 1–2.', line: '“Steady, brothers. Let us tend the wounded.”'},
    {id: 'ballista',      name: 'Ballista',      bld: 'siege',    ic: '⚙',  hp: 18, atk: 12, move: 1, range: 4, tech: 'siege', who: 'Siege Master Orin', col: '#5d544c', splash: 1, minR: 2, say: 'Range 2–4; splash dmg to target & adjacent foes.', line: '“Windlass drawn, range set. Say the word and we’ll shatter their line!”'},
    // the three newer troops stay out of the game until their painted characters are in (needArt)
    {id: 'halberdiers',    name: 'Halberdiers',   bld: 'barracks', ic: '⚔',  hp: 30, atk: 10, move: 1, range: 2, tech: 'heavy', needArt: 1, who: 'Halberdier Maud', col: '#6b5a48', say: 'Polearm reach: strikes from 2 hexes away.', line: '“Halberds down! Nothing crosses this line.”'},
    {id: 'longbowmen',     name: 'Longbowmen',    bld: 'archery',  ic: '🏹', hp: 20, atk: 10, move: 1, range: 4, tech: 'longbow', needArt: 1, hillR: 1, who: 'Longbowman Ashby', col: '#3b6a45', say: 'Range 4 (+1 on Hills); the longest reach on foot.', line: '“Draw to the ear. Let them see the ridge bristle.”'},
    {id: 'lancers',        name: 'Lancers',       bld: 'stables',  ic: '🐎', hp: 28, atk: 10, move: 3, range: 1, tech: 'lancer', needArt: 1, cav: 1, charge: 1, who: 'Lancer Isolde', col: '#8a6a2e', say: 'Move 3 cavalry; +4 dmg after moving 2+ hexes.', line: '“Lances couched. Point me at the line.”'}
  ];
  const troopArtOk = T => !T.needArt || KG.ASZ('troops/' + T.id + '-neutral')[0] !== 100;

  // the painted troop characters: neutral while they wait, pleased or displeased once the question is answered
  const troopArt = (T, pose) => KG.ART('troops/' + T.id + '-' + (pose || 'neutral'));
  const troopArts = T => ({neutral: troopArt(T), pleased: troopArt(T, 'pleased'), displeased: troopArt(T, 'displeased')});
  const advArts = (name, first) => ({neutral: KG.ART('advisors/' + (first || name + '-neutral')), pleased: KG.ART('advisors/' + name + '-pleased'), displeased: KG.ART('advisors/' + name + '-displeased')});

  /* A question asked visual-novel style: the character stands over the text box and reacts to the answer.
     Studying, drills and battle orders use this; the buildings use the other layout (the person on the left,
     a wide panel of things to do on the right). */
  function vnAsk(o){
    const ov = document.createElement('div'); ov.className = 'kg3-vnov';
    ov.innerHTML = `<div class="kg-scene kg-vn kg-vnsite">${vnScene(o.bg)}
      <img class="kg-vnchar kg-enter" src="${o.art.neutral}" alt="${esc2(o.who)}">
      <div class="kg-hall"><div class="kg-pet kg-vnbox kg3-vnbox">
        <div class="kg-vnname"><b>${esc2(o.who)}</b><small>${esc2(o.sub)}</small></div>
        <div class="kg-vnscroll">
          <p class="kg-frame">${o.line}</p>
          <div id="kg3AskQ"></div>
        </div>
      </div></div></div>`;
    S().appendChild(ov);
    const host = ov.querySelector('#kg3AskQ'), img = ov.querySelector('.kg-vnchar');
    askFmt(host, o.fmt || 'pick', o.L, res => { img.classList.remove('kg-enter'); img.src = res.ok ? o.art.pleased : o.art.displeased; o.done(res, host, ov); });
    return ov;
  }

  /* ---- Research tree (Scholar Maren inside Library) ---- */
  // 37 techs in six lanes and eight tiers (plus the free Royal Charter). A solid card unlocks something; a dashed card (buff) only strengthens.
  // pic: ['t', troop id] a troop's portrait, ['b', building] a building's picture, ['i', emoji] an icon
  const TIER_COST = [10, 15, 25, 35, 45, 60, 75, 95];
  // painted icon if it has art, else the emoji it replaces
  const IC = (n, e) => KG.ASZ('icons/icon-' + n)[0] !== 100 ? `<img class="kg-ico" src="${KG.ART('icons/icon-' + n)}" alt="">` : e;
  const LANES = [['archery', 'Archery', '🏹'], ['infantry', 'Infantry', '🛡'], ['smith', 'Smith & siege', '⚒'], ['cavalry', 'Cavalry', '🐎'], ['economy', 'Economy', '🌾'], ['civic', 'Civic', '📜']];
  const TD = [
    ['archery', 1, 'bowyers',   'Bowyers',           [],                     'Archery Range & Archers.', ['b', 'archery']],
    ['archery', 2, 'fletching', 'Fletching',         ['bowyers'],            '+1 attack for all ranged troops.', ['i', '🪶'], 1],
    ['archery', 3, 'hatchet',   'Hatchet Craft',     ['fletching'],          'Axe throwers.', ['t', 'axethrowers']],
    ['archery', 4, 'crossbow',  'Crossbow Guild',    ['hatchet'],            'Crossbowmen.', ['t', 'crossbowmen']],
    ['archery', 5, 'steady',    'Steady Aim',        ['crossbow'],           '+2 HP for all ranged troops.', ['i', '🎯'], 1],
    ['archery', 6, 'longbow',   'Longbow Mastery',   ['steady'],             'Longbowmen: Range 4.', ['t', 'longbowmen']],
    ['archery', 7, 'master',    'Master Bowyers',    ['longbow'],            '+1 attack for Archers and Longbowmen.', ['i', '🏹'], 1],
    ['infantry', 1, 'shieldwall', 'Shield Wall',     [],                     'Shieldbearers & the War Horn.', ['t', 'shieldbearers']],
    ['infantry', 2, 'quilted',  'Quilted Armor',     ['shieldwall'],         '+3 HP for foot soldiers.', ['i', '🧥'], 1],
    ['infantry', 3, 'pike',     'Pike Drill',        ['quilted'],            'Spearmen.', ['t', 'spearmen']],
    ['infantry', 4, 'iron',     'Iron Discipline',   ['pike'],               '+1 attack for foot soldiers.', ['i', '⚔'], 1],
    ['infantry', 5, 'heavy',    'Heavy Arms',        ['iron'],               'Reavers, Shield brutes & Halberdiers.', ['t', 'reavers']],
    ['infantry', 6, 'mail',     'Mail Hauberks',     ['heavy'],              '+4 HP for foot soldiers.', ['i', '⛓'], 1],
    ['smith', 2, 'forge',       'Forgecraft',        ['shieldwall'],         'Smithy & the Field Barricade.', ['b', 'smithy']],
    ['smith', 3, 'temper',      'Tempered Steel',    ['forge'],              '+2 HP for every troop.', ['i', '🔩'], 1],
    ['smith', 4, 'alch',        'Alchemical Fire',   ['temper'],             'Blueprint: Fire Pot.', ['i', '🔥']],
    ['smith', 6, 'siege',       'Siege Engineering', ['heavy', 'alch'],      'Siege Workshop & Ballista.', ['b', 'siege']],
    ['smith', 7, 'frames',      'Reinforced Frames', ['siege'],              '+2 HP for Ballista.', ['i', '🪵'], 1],
    ['smith', 8, 'tactical',    'Tactical Command',  ['frames', 'lancer'],   '+25% flanking damage in a skirmish.', ['i', '🚩'], 1],
    ['cavalry', 1, 'horse',     'Horse Breeding',    [],                     'Stables & War riders.', ['b', 'stables']],
    ['cavalry', 2, 'sturdy',    'Sturdy Mounts',     ['horse'],              '+3 HP for cavalry.', ['i', '🐴'], 1],
    ['cavalry', 3, 'knight',    'Knighthood',        ['sturdy'],             'Knights.', ['t', 'knights']],
    ['cavalry', 4, 'spurs',     'Spurs and Saddles', ['knight'],             '+1 attack for cavalry.', ['i', '🏇'], 1],
    ['cavalry', 5, 'lancer',    'Lancer Drill',      ['spurs'],              'Lancers.', ['t', 'lancers']],
    ['economy', 1, 'crops',     'Crop Rotation',     [],                     '+1 Grain from every Farm.', ['i', '🌾'], 1],
    ['economy', 2, 'mill',      'Millwright',        ['crops'],              'Windmill.', ['b', 'windmill']],
    ['economy', 3, 'ledgers',   'Granary Ledgers',   ['mill'],               '+1 Grain from every Granary.', ['b', 'granary'], 1],
    ['economy', 4, 'mason',     'Masonry',           ['ledgers'],            'Mason’s Lodge.', ['b', 'masons']],
    ['economy', 5, 'quarry',    'Deep Quarrying',    ['mason'],              '+1 Stone from every Mine.', ['i', '⛏'], 1],
    ['economy', 6, 'sea',       'Seafaring',         ['quarry'],             'Harbor.', ['b', 'harbor']],
    ['economy', 7, 'trade',     'Trade Charters',    ['sea'],                '+1 Gold from every Market.', ['b', 'market'], 1],
    ['civic', 1, 'signal',      'Signal Towers',     [],                     'Watchtower: early warning of raids, and more at higher levels.', ['b', 'watchtower']],
    ['civic', 2, 'holy',        'Holy Orders',       ['signal'],             'Chapel, Friars & Healing Salve.', ['b', 'chapel']],
    ['civic', 3, 'lecture',     'Lecture Halls',     ['holy'],               '+2 Lore a month from each Library.', ['b', 'library'], 1],
    ['civic', 4, 'hall',        'Common Hall',       ['lecture'],            'Tavern & Courthouse.', ['b', 'tavern']],
    ['civic', 5, 'blessed',     'Blessed Banners',   ['hall'],               'Friars heal 2 more.', ['i', '✨'], 1],
    ['civic', 7, 'archives',    'Royal Archives',    ['blessed', 'sea'],     'The Library strikes one more wrong choice in battle.', ['b', 'library']]
  ];
  const TECHS = TD.map(([lane, tier, id, name, req, desc, pic, buff]) => ({id, lane: LANES.findIndex(l => l[0] === lane), tier, req, name, desc, pic, buff: !!buff, cost: TIER_COST[tier - 1]}));
  KG.TECHS = TECHS;
  const hasTech = id => !!(K() && K().tech && K().tech[id]);
  KG.hasTech = hasTech;

  // buff techs: which troops they strengthen and by how much
  const CLS = {inf: T => T.bld === 'barracks' && T.id !== 'scouts', rng: T => T.bld === 'archery', cav: T => T.bld === 'stables', all: () => true};
  const BUFFS = {quilted: {c: 'inf', hp: 3}, iron: {c: 'inf', atk: 1}, mail: {c: 'inf', hp: 4}, fletching: {c: 'rng', atk: 1}, steady: {c: 'rng', hp: 2},
    master: {ids: ['archers', 'longbowmen'], atk: 1}, sturdy: {c: 'cav', hp: 3}, spurs: {c: 'cav', atk: 1}, temper: {c: 'all', hp: 2},
    frames: {ids: ['ballista'], hp: 2}, blessed: {ids: ['friars'], atk: 2}};
  const buffOf = T => { const o = {hp: 0, atk: 0}; Object.entries(BUFFS).forEach(([id, b]) => { if (hasTech(id) && (b.ids ? b.ids.includes(T.id) : CLS[b.c](T))){ o.hp += b.hp || 0; o.atk += b.atk || 0; } }); return o; };

  /* ---- Battle Utilities (crafted in Armory) ---- */
  const UTILS = {
    barricade: {name: 'Field Barricade', ic: '🪵', tech: 'forge', cost: [20, 15], desc: 'Place on an empty Plains/Ford hex to block movement.'},
    firepot:   {name: 'Fire Pot',        ic: '🔥', tech: 'alch', cost: [35, 10], desc: 'Throw at an enemy for 10 splash dmg to target & adjacent foes.'},
    salve:     {name: 'Healing Salve',   ic: '🧪', tech: 'holy', cost: [25, 0],  desc: 'Instant +12 HP heal on any friendly squad.'},
    horn:      {name: 'War Horn',        ic: '📯', tech: 'shieldwall', cost: [30, 5],  desc: '+25% damage for all friendly squads this turn.'}
  };

  /* drawn icons for the battle utilities (16-unit box, painted-flat colours, dark outline) */
  const UT_ICO = {
    barricade: '<g stroke="#3b2a14" stroke-width=".9" stroke-linejoin="round"><path d="M2.3 14.5V5.6L4 2.8l1.7 2.8v8.9z" fill="#b98545"/><path d="M6.3 14.5V5.6L8 2.8l1.7 2.8v8.9z" fill="#c8944f"/><path d="M10.3 14.5V5.6L12 2.8l1.7 2.8v8.9z" fill="#b98545"/><rect x="1.2" y="7.4" width="13.6" height="2.1" rx=".7" fill="#8a5a2b"/><rect x="1.2" y="11.4" width="13.6" height="2" rx=".7" fill="#7a4c22"/></g>',
    firepot: '<g stroke="#3b2a14" stroke-width=".9" stroke-linejoin="round"><path d="M3.8 8.6h8.4c.9 1 1.3 2.3 1.1 3.4-.3 1.6-2.3 2.7-5.3 2.7s-5-1.1-5.3-2.7c-.2-1.1.2-2.4 1.1-3.4z" fill="#b5613a"/><rect x="4.8" y="7.3" width="6.4" height="1.5" rx=".7" fill="#7f4426"/><path d="M8 .9c.5 1.5 2.5 2.4 2.5 4.4A2.5 2.5 0 0 1 8 7.4a2.5 2.5 0 0 1-2.5-2.1c0-1.1.7-1.6 1.1-2.5.3.7.6 1 1.1 1.1.1-1.1.1-2.2.3-3z" fill="#f59e0b"/></g><path d="M8 4.2c.6.9 1.2 1.3 1.2 2.1A1.2 1.2 0 0 1 8 7.4a1.2 1.2 0 0 1-1.2-1.1c0-.8.7-1.2 1.2-2.1z" fill="#fde047"/>',
    salve: '<g stroke="#3b2a14" stroke-width=".9" stroke-linejoin="round"><path d="M6.2 2.6h3.6v3l3.1 5.5c.9 1.7-.2 3.6-2.1 3.6H5.2c-1.9 0-3-1.9-2.1-3.6l3.1-5.5z" fill="#e6eee2"/><path d="M4.2 10.2h7.6l1 1.7c.7 1.3-.1 2.4-1.9 2.4H5.1c-1.8 0-2.6-1.1-1.9-2.4z" fill="#4ade80"/><rect x="5.6" y="1" width="4.8" height="1.9" rx=".7" fill="#b07a3e"/></g><path d="M7.3 11.2h1.4M8 10.5v1.4" stroke="#14532d" stroke-width=".8" stroke-linecap="round"/>',
    horn: '<g stroke="#3b2a14" stroke-width=".9" stroke-linejoin="round"><path d="M2.4 2.2c2.8-.5 5 .7 6.3 3.3 1.3 2.4 2.5 3.2 4.6 3.3l1.2 5.4c-4.7 1.3-9.4-.7-11.5-4.7C1.7 7.4 1.6 4.6 2.4 2.2z" fill="#f1e2bd"/><path d="M12 8.6l1.6 5.6" stroke="#c9a24a" stroke-width="2.2" fill="none"/><ellipse cx="14.2" cy="11.6" rx="1.2" ry="2.6" transform="rotate(-12 14.2 11.6)" fill="#5b3b1e"/><path d="M1.6 2.2l1.9-.7.8 2.3-2.2.6z" fill="#c9a24a"/><path d="M6.6 4.9l1.9 1.9" stroke="#c9a24a" stroke-width="1.5" fill="none"/></g>'
  };
  const utArt = k => KG.ASZ('gui/util-' + k)[0] !== 100;
  const utIco = k => utArt(k) ? `<img class="kg3-uico" src="${KG.ART('gui/util-' + k)}" alt="">` : UT_ICO[k] ? `<svg class="kg3-uico" viewBox="0 0 16 16" aria-hidden="true">${UT_ICO[k]}</svg>` : (UTILS[k] ? UTILS[k].ic : '');

  function migrate3(){
    const k = K(); if (!k) return;
    if (k.lore == null) k.lore = 0;
    if (!k.techV){      // saves from the old ten-tech tree: grant what they had paid for (and everything it stands on), plus what they have already built
      const OLD = {t1: ['shieldwall', 'pike', 'hatchet'], t2: ['heavy', 'horse', 'knight', 'forge'], t3: ['crossbow', 'siege'], t4: ['crops'], t5: ['alch'], t6: ['tactical'], t7: ['signal'], t8: ['holy'], t9: ['archives']};
      const nt = {charter: 1}, grant = id => { const t = TECHS.find(x => x.id === id); if (!t || nt[id]) return; nt[id] = 1; t.req.forEach(grant); };
      Object.keys(k.tech || {}).forEach(o => (OLD[o] || []).forEach(grant));
      if (k.tech && k.tech.t0){ grant('bowyers'); grant('horse'); }     // the old Charter already gave Archers and War riders
      try { Object.entries({archery: 'bowyers', stables: 'horse', watchtower: 'signal', chapel: 'holy', siege: 'siege'}).forEach(([b, id]) => { if (maxBldLv(b) > 0) grant(id); }); } catch (e) {}
      k.tech = nt; k.techV = 2;
    }
    k.tech = k.tech || {charter: 1};
    k.utils = k.utils || {barricade: 0, firepot: 0, salve: 0, horn: 0};
    k.eqUtils = k.eqUtils || [];
    k.lineup = k.lineup || ['scouts', 'shieldbearers', 'archers'].filter(id => unlockedTroop(id));
    if (!k.lineup.length) k.lineup = ['scouts'];
    k.drills = k.drills || {}; k.squads = k.squads || {};      // squads: how many of each troop you have trained, 1 if it isn't listed
  }
  KG.on.start.push(migrate3);
  // the page closed in the middle of a war: the army is back home with its Grain, and can march again
  KG.on.start.push(() => { const k = K(); if (k.fight){ k.grain += k.fight.grain || 0; k.march = null; k.fight = null; KG.save(); } });
  const isLocal = typeof location !== 'undefined' && (location.hostname === 'localhost' || location.hostname === '127.0.0.1');
  KG.on.bar.push(() => {
    if (!K() || K().lore == null) return '';
    const lore = `<span class="kg-chip">${IC('lore', '📜')} <b>${K().lore}</b> Lore</span>`;
    if (!isLocal) return lore;
    return lore + `<details class="kg3-devbar"><summary>Test</summary><div>
      <button class="kg3-btn" data-kg="devRes" title="Add resources & Lore">+Res</button>
      <button class="kg3-btn" data-kg="devUnl" title="Unlock all techs, troops & utilities">Unlock All</button>
      <button class="kg3-btn" data-kg="devAlg" title="Claim/flourish current land (+25% allegiance)">+Alg</button>
      <button class="kg3-btn" data-kg="devBuild" title="Finish active Hesta construction">Finish Build</button>
      <button class="kg3-btn" data-kg="devRaid" title="Spawn & open a Raid skirmish">Raid</button>
      <button class="kg3-btn" data-kg="devUnite" title="Every land yours or sworn: opens the Grand Council">Unite</button>
      <button class="kg3-btn" data-kg="devFall" title="Favor to zero and two months pass: the realm falls">Fall</button>
      <button class="kg3-btn" data-kg="devEv" title="Trigger a random province event (Merchant, etc.)">Event</button>
      <button class="kg3-btn" data-kg="devBigSk" title="Launch a 25×19 Skirmish">25×19</button>
      <button class="kg3-btn" data-kg="open3" data-s="research">Research</button>
      <button class="kg3-btn" data-kg="open3" data-s="armory">Armory</button>
      <button class="kg3-btn" data-kg="open3" data-s="barracks">Barracks</button>
    </div></details>`;
  });

  const maxBldLv = kind => KG.provinces().reduce((m, L) => Math.max(m, KG.bldLv(L, kind)), 0);
  const unlockedTroop = id => {
    const T = TROOPS.find(x => x.id === id); if (!T) return false;
    const hasB = T.bld === 'barracks' && (id === 'scouts' || maxBldLv('barracks') > 0)
      || T.bld === 'archery' && (id === 'archers' || maxBldLv('archery') > 0)
      || T.bld === 'stables' && (id === 'warriders' || maxBldLv('stables') > 0)
      || maxBldLv(T.bld) > 0;
    return hasB && !!(K().tech && K().tech[T.tech]) && troopArtOk(T);
  };
  const smithyDisc = () => 1 - .05 * maxBldLv('smithy');
  const maxSlots = () => Math.min(6, 3 + maxBldLv('barracks'));
  const maxUtilSlots = () => Math.max(1, maxBldLv('armory'));
  const drillOf = id => K().drills[id] || (K().drills[id] = {str: 0, spd: 0, tgh: 0});
  const drillCap = T => Math.max(3, Math.min(5, 2 + maxBldLv(T.bld)));

  // squads of one troop: the first comes with the building, each one after that is trained. A better building trains more.
  const SQ_MAX = 4, squadsOf = id => Math.max(1, (K().squads || {})[id] || 1), squadCap = T => Math.min(SQ_MAX, 1 + maxBldLv(T.bld)), squadCost = id => [25 * squadsOf(id), 20];

  /* ---- Season hooks: Lore from Libraries & Raids ---- */
  KG.on.season.push((news, was) => {
    const k = K(); migrate3();
    const libPts = KG.provinces().reduce((s, L) => s + KG.bldLv(L, 'library') * 3 + (KG.bldLv(L, 'library') && hasTech('lecture') ? 2 : 0), 0);
    if (libPts){ k.lore += libPts; }
    KG.save();
    return libPts ? `<div class="kg-harv"><small class="kg-kick">From your libraries</small><div><span>${IC('lore', '📜')} +${libPts} Lore</span></div></div>` : '';
  });

  KG.on.panel.push((L, st) => {
    if (st === 'fog' || !KG.claimed(L)) return '';
    migrate3();
    const li = K().lands.indexOf(L), raid = K().raid && K().raid.lid === L.id;
    return raid ? `<button class="kg-go kg-raidbtn" data-kg="skirmish" data-l="${li}" data-raid="1">⚔ Defend Raid in ${esc2(L.name)}</button>` : '';
  });

  /* ---- The question, asked just like a petition in the throne room: the question in its box, the choices as
     the same parchment buttons, and the answer, the reason and the study note in the same result block ---- */
  function askFmt(host, fmt, L, done, given){
    const q = given || KG.pickQs(1)[0];
    if (!q) return done({ok: true, fmt: 'pick', item: {}});
    if (typeof gmSeen === 'function') gmSeen(q);
    const qi = t => typeof qInline === 'function' ? qInline(t) : esc2(typeof gmPlain === 'function' ? gmPlain(t) : t);
    host.innerHTML = `<div class="kg-qbox">${qi(q.q)}</div><div class="kg-ch">${q.ch.map((c, k) => `<button class="kg-c" data-fmc="${k}">${qi(c)}</button>`).join('')}</div>`;
    const btns = [...host.querySelectorAll('[data-fmc]')];
    // a Library of level 2 strikes out one wrong choice and the Royal Archives one more; two choices always stay
    const cut = L ? Math.min(q.ch.length - 2, (KG.bldLv(L, 'library') >= 2 ? 1 : 0) + (hasTech('archives') ? 1 : 0)) : 0;
    if (cut > 0) KG.shuffled(btns.filter((_, j) => j !== q.ok), Math.random() * 1e9 | 0).slice(0, cut).forEach(b => { b.disabled = true; b.classList.add('kg-struck'); });
    btns.forEach(b => b.onclick = () => {
      if (b.disabled) return;
      const k = +b.dataset.fmc, ok = gmRecord(q, k); if (KG.tally) KG.tally(ok); if (!ok) KG.reDeal(q);
      btns.forEach((x, j) => { x.disabled = true; if (j === q.ok) x.classList.add('ok'); else if (j === k) x.classList.add('no'); });
      const why = q.why ? `<div class="kg-why"><small>Why</small>${qi(q.why)}</div>` : '';
      const rv = !ok && (q.review || (q.src && q.src.review)) ? `<p class="kg-note">The scribes note it for study: ${esc2(typeof gmPlain === 'function' ? gmPlain(q.review || q.src.review) : (q.review || q.src.review))}</p>` : '';
      const fb = `${ok ? '' : `<div class="kg-ansbox"><small>The answer</small>${qi(q.ch[q.ok])}</div>`}${why}${rv}`;
      done({ok, fmt: 'pick', q, item: {q}, fb});
    });
  }

  /* ---- The building panel: a framed board with a name plaque, the person's line in its own banner, a row of
     actions, and then separate sections whose things (squads, utilities, research) are each a card of their own ---- */
  const bPanel = (name, sub, say, bar, body) => `<div class="kg-bldpanel">
        <div class="kg-bname"><b>${name}</b><small>${sub}</small></div>
        <div class="kg-bscroll">
          <div class="kg-bsay"><p>${say}</p></div>
          <div class="kg-bbar">${bar}</div>
          ${body}
        </div>
      </div>`;
  const bSec = (title, note, inner) => `<section class="kg-bsec"><header class="kg-bsech"><h3>${title}</h3>${note ? `<small>${note}</small>` : ''}</header>${inner}</section>`;

  // studying for Lore is limited: a few sessions each season (more with a better Library), so the Lore has to be earned over time
  const studyKey = () => 't' + K().t;
  const studyCap = L => 2 + Math.max(1, KG.bldLv(L, 'library'));
  const studyLeft = L => { const st = K().loreStudy; return Math.max(0, studyCap(L) - (st && st.k === studyKey() ? st.n : 0)); };
  const studyUsed = () => { const st = K().loreStudy; K().loreStudy = st && st.k === studyKey() ? {k: st.k, n: st.n + 1} : {k: studyKey(), n: 1}; };

  /* ---- The painted interiors: library, armory and barracks ---- */
  function vnScene(kind){
    const W = 1376, H = 768;
    return `<svg class="kg-sitesc" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><image href="${KG.ART('backgrounds/interior-' + kind)}" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice"/></svg>`;
  }

  /* ---- Screen 1: Library Research Tree ---- */
  function openResearch(li){
    migrate3();
    const L = K().lands[li]; KG.V = {screen: 'research', sel: li};
    const byId = Object.fromEntries(TECHS.map(t => [t.id, t]));
    const TIERS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
    const heads = LANES.map((l, i) => `<div class="kg3-lane" style="grid-column:${i + 2};grid-row:1"><span>${IC('lane-' + l[0], l[2])}</span>${l[1]}</div>`).join('')
      + TIERS.map((n, i) => `<div class="kg3-tr" style="grid-column:1;grid-row:${i + 2}"><span>${n}</span><small>${TIER_COST[i]} Lore</small></div>`).join('');
    const pic = t => {
      const big = 'map/research/' + t.id; if (KG.ASZ(big)[0] !== 100) return `<img class="kg3-big" src="${KG.ART(big)}" alt="">`;
      if (t.pic[0] === 't'){ const T = TROOPS.find(x => x.id === t.pic[1]); return T && troopArtOk(T) ? `<img src="${troopArt(T)}" alt="">` : `<span class="kg3-tic">${T ? T.ic : '⚔'}</span>`; }
      if (t.pic[0] === 'b') return KG.bPic ? KG.bPic(t.pic[1], 1) : '';
      return `<span class="kg3-tic">${t.pic[1]}</span>`;
    };
    const nodes = TECHS.map(t => {
      const done = !!K().tech[t.id], unl = t.req.every(p => K().tech[p]), can = !done && unl && K().lore >= t.cost;
      const missing = t.req.filter(p => !K().tech[p]).map(p => byId[p].name);
      const foot = done ? `<span class="kg3-ok">${IC('researched', '✓')} Researched</span>`
        : !unl ? `<span class="kg3-need">${IC('tag-locked', '🔒')} First research ${esc2(missing.join(' and '))}</span>`
        : `<button class="kg-go" data-kg="tech" data-id="${t.id}" ${can ? '' : 'disabled'}>${can ? 'Research' : `Need ${t.cost - K().lore} more Lore`}</button>`;
      return `<div class="kg3-n ${t.buff ? 'buff ' : ''}${done ? 'done' : unl ? 'rdy' : 'lock'}" data-t="${t.id}" style="grid-column:${t.lane + 2};grid-row:${t.tier + 1}">
        <div class="kg3-timg${KG.ASZ('map/research/' + t.id)[0] !== 100 ? ' big' : ''}">${pic(t)}</div>
        <header><b>${esc2(t.name)}</b>${done ? '' : `<span class="kg3-cost">${t.cost}</span>`}</header>
        <p>${t.buff ? '<em>Buff</em> · ' : ''}${esc2(t.desc)}</p>
        ${foot}
      </div>`;
    }).join('');
    const charter = `<div class="kg3-charter">${KG.ASZ('map/research/charter')[0] !== 100 ? `<img src="${KG.ART('map/research/charter')}" alt="">` : ''}<b>Royal Charter</b> <span>free, always yours: Scouts, Barracks, Armory, Market, Granary, Houses and the Library. Solid cards unlock things; dashed cards only make you stronger.</span></div>`;
    S().innerHTML = `<div class="kg kg-site-s">${KG.bar()}<div class="kg-scene kg-bld kg3-resv">${vnScene('library')}
      <img class="kg-bldchar" src="${KG.ART('advisors/maren-neutral')}" alt="Scholar Maren">
      ${bPanel('Scholar Maren', `Library · ${esc2(L.name)}`, '“Every question answered adds to our lore, Your Majesty. Choose what we study next.”',
        `<button class="kg-go" data-kg="studyLore" data-l="${li}" ${KG.R.pool.length && studyLeft(L) ? '' : 'disabled'}>${studyLeft(L) ? 'Study for Lore (+5 / +10)' : 'No more study this month'}</button><span class="kg-bchip">Study sessions left <b>${studyLeft(L)} / ${studyCap(L)}</b></span><span class="g-bar-sp"></span><button class="kg-btn" data-kg="pv" data-l="${li}">Back to ${esc2(L.name)}</button>`,
        bSec('Research tree', `${K().lore} Lore to spend`, `${charter}<div class="kg3-treewrap"><div class="kg3t kg3t2"><svg class="kg3-tsvg"></svg>${heads}${nodes}</div></div>`))}
    </div></div>`;
    drawTreeLines();
  }

  // connectors between the cards: gold where both are researched, bright where the next one can be researched, dashed where it is still locked
  function drawTreeLines(){
    const tree = S().querySelector('.kg3t'); if (!tree) return;
    const w = tree.offsetWidth, h = tree.offsetHeight, svg = tree.querySelector('.kg3-tsvg');
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`); svg.setAttribute('width', w); svg.setAttribute('height', h);
    let out = '';
    TECHS.forEach(t => t.req.forEach(pid => {
      const a = tree.querySelector(`[data-t="${pid}"]`), b = tree.querySelector(`[data-t="${t.id}"]`); if (!a || !b) return;
      const x1 = a.offsetLeft + a.offsetWidth / 2, y1 = a.offsetTop + a.offsetHeight, x2 = b.offsetLeft + b.offsetWidth / 2, y2 = b.offsetTop, my = (y1 + y2) / 2;
      const act = K().tech[pid] && K().tech[t.id], rdy = K().tech[pid] && !K().tech[t.id];
      const c = act ? '#e8be5a' : rdy ? '#fff4d0' : '#a59272';
      out += `<path d="M${x1} ${y1} C${x1} ${my}, ${x2} ${my}, ${x2} ${y2}" fill="none" stroke="${c}" stroke-width="${act || rdy ? 3.5 : 2.5}" ${act || rdy ? '' : 'stroke-dasharray="6 6"'} stroke-linecap="round"/><circle cx="${x2}" cy="${y2}" r="4.5" fill="${c}"/>`;
    }));
    svg.innerHTML = out;
  }

  function studyLore(li){
    const L = K().lands[li];
    if (!studyLeft(L)) return openResearch(li);
    vnAsk({bg: 'library', art: advArts('maren'), who: 'Scholar Maren', sub: `Library · ${L.name}`, L, fmt: 'pick',
      line: '“Let us see what you have learned, Your Majesty.”',
      done: (res, host) => {
        const miss = res.item && res.item.q && res.item.q.src && typeof inMistakes === 'function' && inMistakes(res.item.q.src);
        const gain = res.ok ? (miss ? 10 : 5) : 0;
        studyUsed(); if (gain) K().lore += gain; KG.save();
        host.innerHTML = `<div class="kg-result ${res.ok ? 'good' : 'bad'}"><p>${res.ok ? `<b>Wisely studied!</b> +${gain} Lore${miss ? ' (2× mistake-bank bonus)' : ''}. ${studyLeft(L)} study session${studyLeft(L) === 1 ? '' : 's'} left this month.` : `<b>Not quite.</b> Look over the answer below. ${studyLeft(L)} study session${studyLeft(L) === 1 ? '' : 's'} left this month.`}</p>${res.fb || ''}<div class="kg-btns"><button class="kg-go" data-kg="open3" data-s="research" data-l="${li}">Continue</button></div></div>`;
      }});
  }

  /* ---- Screen 2: Armory Crafting ---- */
  function openArmory(li){
    migrate3();
    const L = K().lands[li], lv = Math.max(1, KG.bldLv(L, 'armory')), disc = [1, 1, .85, .7][lv] * smithyDisc();
    KG.V = {screen: 'armory', sel: li};
    const rows = Object.entries(UTILS).map(([k, U]) => {
      const unl = !!(K().tech && K().tech[U.tech]), g = Math.round(U.cost[0] * disc), s = Math.round(U.cost[1] * disc);
      const can = unl && K().gold >= g && K().stone >= s, eq = K().eqUtils.includes(k);
      return `<div class="kg-bcard kg-brow${unl ? '' : ' lock'}">
        <div class="kg-bicon">${utIco(k)}</div>
        <div class="kg-binfo"><b>${U.name}</b><span class="kg-btag">Owned ${K().utils[k] || 0}</span><p>${U.desc}</p></div>
        ${unl ? `<div class="kg-bbtns">
          <button class="kg-btn" data-kg="eqUtil" data-k="${k}" ${K().utils[k] > 0 || eq ? '' : 'disabled'}>${eq ? 'Equipped ✓' : 'Equip'}</button>
          <button class="kg-go" data-kg="craft" data-k="${k}" ${can ? '' : 'disabled'}>Craft · ${g} Gold${s ? ` · ${s} Stone` : ''}</button>
        </div>` : `<div class="kg-blocked">${IC('tag-locked', '🔒')} Research <b>${esc2((TECHS.find(t => t.id === U.tech) || {}).name || '')}</b> in the Library</div>`}
      </div>`;
    }).join('');
    S().innerHTML = `<div class="kg kg-site-s">${KG.bar()}<div class="kg-scene kg-bld">${vnScene('armory')}
      <img class="kg-bldchar" src="${KG.ART('advisors/osric-neutral')}" alt="Armorer Osric">
      ${bPanel('Armorer Osric', `Armory Lv ${lv} · ${esc2(L.name)}`, '“Bring me Maren’s blueprints and stone from the hills, Your Majesty, and I’ll forge whatever the army needs.”',
        `<span class="kg-bchip">Equipped <b>${K().eqUtils.length} / ${maxUtilSlots()}</b></span><span class="kg-bchip">Discount <b>${Math.round((1 - disc) * 100)}%</b></span><span class="g-bar-sp"></span><button class="kg-btn" data-kg="pv" data-l="${li}">Back to ${esc2(L.name)}</button>`,
        bSec('Battle utilities', 'Craft them here, equip them before a battle', `<div class="kg-bgrid one">${rows}</div>`))}
    </div></div>`;
  }

  /* ---- Screen 3: the Barracks. Your line is a field with a front rank and a back rank: squads are dragged (or sent)
     onto it from the muster below, and stand in battle where they stand here ---- */
  // K.form: six spots, 0-2 the front rank and 3-5 the back, each a troop or nothing. K.lineup is the same squads as a list.
  const isBack = T => T.range >= 2 || T.heal;
  function formNow(){
    const k = K(); let f = Array.isArray(k.form) && k.form.length === 6 ? k.form.slice() : null;
    if (!f){ f = Array(6).fill(null);
      (k.lineup || []).slice(0, maxSlots()).forEach(id => { const T = TROOPS.find(x => x.id === id); if (!T) return; const want = isBack(T) ? [4, 3, 5, 1, 0, 2] : [1, 0, 2, 4, 3, 5], p = want.find(i => !f[i]); if (p != null) f[p] = id; }); }
    let n = 0; const seen = {}; f = f.map(id => id && TROOPS.some(T => T.id === id) && (seen[id] = (seen[id] || 0) + 1) <= squadsOf(id) && n++ < maxSlots() ? id : null);
    if (!f.some(Boolean)) f[1] = 'scouts';
    k.form = f; k.lineup = f.filter(Boolean); return f;
  }
  const saveForm = f => { K().form = f; K().lineup = f.filter(Boolean); KG.save(); };
  const inLine = (f, id) => f.filter(x => x === id).length, spare = (f, id) => squadsOf(id) - inLine(f, id);
  const troop = id => TROOPS.find(T => T.id === id);
  // Captain Rhea looks over the line and says the one thing that matters most
  function rheaSays(f){
    const on = f.filter(Boolean).map(troop), front = f.slice(0, 3).filter(Boolean).map(troop), have = TROOPS.filter(T => unlockedTroop(T.id)), idle = have.filter(T => !f.includes(T.id));
    const soft = front.find(isBack);
    if (V3().full){ return '“That’s every squad we can feed and arm, Your Majesty. Someone has to stand down first.”'; }
    if (soft && f.slice(3).some(x => x && !isBack(troop(x)))) return `“${soft.name} up front, with good steel standing behind them? They’d not last the first charge.”`;
    if (!front.length) return '“Nobody in front? Then the back rank is the front, and they won’t thank you for it.”';
    if (idle.length && on.length < maxSlots()) return `“There’s room in that line yet. The ${idle[0].name.toLowerCase()} are asking to stand in it.”`;
    if (!on.some(T => T.range >= 3) && idle.some(T => T.range >= 3)) return '“Not one bow in that line. They’ll stand on the hills and pick us apart.”';
    if (!on.some(T => T.anti) && idle.some(T => T.anti)) return '“Their riders will like the look of that. I’d want spears in it.”';
    if (!on.some(T => T.heal) && idle.some(T => T.heal)) return '“Good fighters. No one to stitch them up afterwards, mind.”';
    return on.length >= 3 ? '“Now that’s a line I’d stand in, Your Majesty.”' : '“It’s a small line, Your Majesty. But it’s ours.”';
  }
  const V3 = () => KG.V.lu || (KG.V.lu = {sel: null});
  const sqImg = (T, c) => `<img class="${c || ''}" src="${KG.ART('troops/' + T.id + '-squad')}" alt="" draggable="false">`;
  function openBarracks(li){
    migrate3();
    const L = K().lands[li], was = KG.V && KG.V.lu; KG.V = {screen: 'barracks', sel: li, lu: was || {sel: null}};
    const f = formNow(); if (!V3().sel || !troop(V3().sel)) V3().sel = f.find(Boolean); V3().spot = null;
    S().innerHTML = `<div class="kg kg-site-s">${KG.bar()}<div class="kg-scene kg-bld">${vnScene('barracks')}
      <img class="kg-bldchar" src="${KG.ART('advisors/rhea-neutral')}" alt="Captain Rhea">
      ${bPanel('Captain Rhea', `Barracks &amp; Military · ${esc2(L.name)}`, '<span id="luSay"></span>',
        `<span id="luBan"></span><span class="g-bar-sp"></span><button class="kg-go" data-kg="skirmish" data-l="${li}">⚔ Skirmish Drill</button><button class="kg-btn" data-kg="pv" data-l="${li}">Back to ${esc2(L.name)}</button>`,
        '<div class="lu"><div class="lu-field" id="luField"></div><div class="lu-low"><div class="lu-muster" id="luMus"></div><div class="lu-card" id="luCard"></div></div></div>')}
    </div></div>`;
    KG.save(); luPaint(); luDrag();
  }
  function luPaint(land){
    const f = formNow(), v = V3(), n = f.filter(Boolean).length, max = maxSlots(), q = x => S().querySelector(x); if (!q('#luField')) return;
    q('#luSay').innerHTML = rheaSays(f); v.full = 0;
    // a banner for every squad you can field: raised, still furled, or not yet earned
    q('#luBan').innerHTML = `<span class="lu-bans" title="${n} of ${max} squads">${[0, 1, 2, 3, 4, 5].map(i => `<i class="${i < n ? 'up' : i < max ? 'free' : 'no'}"></i>`).join('')}</span>`;
    const foe = (id, x, y) => `<img class="lu-foe" style="left:${x}%;top:${y}%" src="${KG.ART('troops/' + id + '-squad')}" alt="">`;
    q('#luField').innerHTML = `<b class="lu-rank" style="left:16.5%">Back rank</b><b class="lu-rank" style="left:43%">Front rank</b>${foe('reavers', 84, 47)}${foe('warriders', 92, 66)}${foe('brutes', 82, 86)}`
      + f.map((id, p) => { const T = id && troop(id), row = p % 3, x = (p < 3 ? 37 : 10.5) + (row === 1 ? 12 : 0), y = 35 + row * 23.5;
        return `<button class="lu-spot${id ? ' has' : ''}${id && (v.spot != null && f[v.spot] === v.sel ? p === v.spot : id === v.sel) ? ' sel' : ''}${land === p ? ' land' : ''}" data-kg="luSpot" data-p="${p}" ${id ? `data-tp="${id}"` : ''} style="left:${x}%;top:${y}%;z-index:${row + 1}" aria-label="${p < 3 ? 'Front' : 'Back'} rank, ${['top', 'middle', 'bottom'][row]}: ${T ? T.name : 'empty'}"><img class="lu-tile" src="${KG.ART('map/tiles/tile-sk-plains')}" alt="" draggable="false">${T ? sqImg(T, 'lu-sq') + `<span>${T.name}</span>` : ''}</button>`; }).join('');
    const rank = T => f.includes(T.id) ? 0 : unlockedTroop(T.id) ? 1 : 2;
    q('#luMus').innerHTML = TROOPS.filter(troopArtOk).slice().sort((a, b) => rank(a) - rank(b)).map(T => { const r = rank(T);
      return `<button class="lu-t${r === 2 ? ' lock' : ''}${r === 0 ? ' on' : ''}${T.id === v.sel ? ' sel' : ''}" data-kg="luSel" data-id="${T.id}" ${r < 2 ? `data-tp="${T.id}"` : ''}>${sqImg(T)}<b>${T.name}</b>${r < 2 && squadsOf(T.id) > 1 ? `<em class="lu-n" title="In the line, of all you have trained">${inLine(f, T.id)} of ${squadsOf(T.id)}</em>` : ''}${r === 2 ? `<i>${IC('tag-locked', '🔒')}</i>` : ''}</button>`; }).join('');
    luCard();
  }
  const troopWide = T => { const [w, h] = KG.ASZ('troops/' + T.id + '-neutral'); return w / h; };      // a long halberd makes a wide picture: it gets the room, so the soldier stands as tall as the rest
  function luCard(){
    const v = V3(), T = troop(v.sel), el = S().querySelector('#luCard'); if (!T || !el) return;
    const f = formNow(), on = f.includes(T.id), free = spare(f, T.id) > 0, n = squadsOf(T.id), nmax = squadCap(T), sc = squadCost(T.id), unl = unlockedTroop(T.id), d = drillOf(T.id), cap = drillCap(T), tech = TECHS.find(t => t.id === T.tech), has = K().tech && K().tech[T.tech], bld = maxBldLv(T.bld) > 0 || T.id === 'scouts';
    const stat = (k, x) => `<span><small>${k}</small><b>${x}</b></span>`;
    const pips = (k, n) => `<div><small>${k}</small><u>${[1, 2, 3, 4, 5].map(i => `<i class="${i <= n ? 'on' : i <= cap ? '' : 'no'}"></i>`).join('')}</u></div>`;
    const more = unl ? `<div class="lu-sqd"><span><b>${n} squad${n === 1 ? '' : 's'}</b> of ${T.name}${on ? `, ${inLine(f, T.id)} in the line` : ''}</span>${n < nmax ? `<button class="kg-go" data-kg="raiseSq" data-id="${T.id}" ${K().gold >= sc[0] && K().grain >= sc[1] ? '' : 'disabled'}>Train another · ${sc[0]} Gold, ${sc[1]} Grain</button>` : `<small>${n >= SQ_MAX ? 'That is as many as you can train.' : `${maxBldLv(T.bld) ? 'Upgrade the' : 'Build a'} ${KG.BLD[T.bld].name} to train more.`}</small>`}</div>` : '';
    el.innerHTML = `<div class="lu-who" style="width:clamp(30%, ${Math.round(250 * troopWide(T))}px, 46%)">${troopArtOk(T) ? `<img src="${troopArt(T)}" alt="">` : ''}</div><div class="lu-info"><h3>${T.name}</h3><em>${esc2(T.who)}</em>
      <div class="kg-bstats">${stat('HP', T.hp + d.tgh * 4 + buffOf(T).hp)}${stat(T.heal ? 'Heal' : 'Atk', T.atk + d.str * 2 + buffOf(T).atk)}${stat('Move', T.move + (d.spd >= 3 ? 1 : 0))}${stat('Range', T.range)}</div>
      <p>${T.say}</p>
      ${unl ? `<div class="lu-pips">${pips('Strength', d.str)}${pips('Speed', d.spd)}${pips('Toughness', d.tgh)}</div>
        <div class="lu-btns"><button class="kg-go" data-kg="drill" data-id="${T.id}" ${K().grain >= 20 && (d.str < cap || d.spd < cap || d.tgh < cap) ? '' : 'disabled'}>Drill · 20 Grain</button>${free ? `<button class="kg-btn" data-kg="luSend" data-id="${T.id}">Join the line</button>` : ''}${on ? `<button class="kg-btn" data-kg="luOff" data-id="${T.id}">Stand down</button>` : ''}</div>`
        : `<div class="lu-need">${[!bld && `Build ${/^[aeiou]/i.test(KG.BLD[T.bld].name) ? 'an' : 'a'} ${KG.BLD[T.bld].name}`, !has && tech && `Research ${tech.name}`].filter(Boolean).map(x => `<span>${IC('tag-locked', '🔒')} ${x}</span>`).join('')}</div>`}</div>${more}`;
  }
  // put a squad on a spot. From another spot, it moves (or trades places); from the muster, a squad that isn't in the line
  // yet steps in, and if they all are, one of them moves there
  function luPut(id, p, src){
    const f = formNow(), v = V3(); if (!unlockedTroop(id)) return; v.sel = id;
    const from = src != null && f[src] === id ? src : spare(f, id) > 0 ? -1 : f.indexOf(id);
    if (from === p || (from < 0 && f[p] === id)){ v.spot = p; return luPaint(); }
    if (from < 0 && !f[p] && f.filter(Boolean).length >= maxSlots()){ v.full = 1; if (KG.fx) KG.fx('tap'); return luPaint(); }
    const there = f[p]; f[p] = id; if (from >= 0) f[from] = there || null; v.spot = p;
    saveForm(f); if (KG.fx) KG.fx('wood'); luPaint(p);
  }
  function luOut(id, at){ const f = formNow(), i = at != null && f[at] === id ? at : f.lastIndexOf(id); if (i < 0 || f.filter(Boolean).length < 2) return luPaint(); f[i] = null; V3().spot = null; saveForm(f); if (KG.fx) KG.fx('page'); luPaint(); }
  function luAct(a, b){
    const v = V3(); if (v.dragged && Date.now() - v.dragged < 250) return;
    if (a === 'luSel'){ v.sel = b.dataset.id; v.spot = null; luPaint(); }
    else if (a === 'luSpot'){ const p = +b.dataset.p, id = formNow()[p]; if (id){ v.sel = id; v.spot = p; luPaint(); } else if (v.sel && unlockedTroop(v.sel)) luPut(v.sel, p, v.spot); }
    else if (a === 'luOff') luOut(b.dataset.id, v.spot);
    else if (a === 'luSend'){ const T = troop(b.dataset.id), f = formNow(), p = (isBack(T) ? [4, 3, 5, 1, 0, 2] : [1, 0, 2, 4, 3, 5]).find(i => !f[i]); if (p != null) luPut(T.id, p); else { v.full = 1; luPaint(); } }
  }
  // dragging, with the mouse or a finger: the squad follows the pointer and the spot under it lights up
  function luDrag(){
    const root = S().querySelector('.lu'); if (!root) return; let d = null;
    const spotAt = (x, y) => { let best = null, bd = 1e9; root.querySelectorAll('.lu-spot').forEach(s => { const r = s.getBoundingClientRect(), dx = (x - r.left - r.width / 2) / r.width, dy = (y - r.top - r.height / 2) / r.height, q = dx * dx + dy * dy; if (q < bd){ bd = q; best = s; } }); return bd < .5 ? best : null; };
    const end = drop => { if (!d) return; const x = d; d = null; if (!x.g) return; x.g.remove(); root.classList.remove('drag'); V3().dragged = Date.now();
      const s = drop && spotAt(x.x, x.y); if (s) luPut(x.id, +s.dataset.p, x.p); else if (drop && x.on) luOut(x.id, x.p); else luPaint(); };
    root.addEventListener('pointerdown', e => { const t = e.target.closest('[data-tp]'); if (!t || e.button) return; d = {id: t.dataset.tp, on: t.classList.contains('lu-spot'), p: t.dataset.p != null ? +t.dataset.p : null, sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY, t}; });
    const move = e => { if (!root.isConnected){ window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); return; } if (!d) return; d.x = e.clientX; d.y = e.clientY;
      if (!d.g){ if (Math.hypot(d.x - d.sx, d.y - d.sy) < 6) return; d.g = document.createElement('img'); d.g.className = 'lu-ghost'; d.g.src = KG.ART('troops/' + d.id + '-squad'); document.body.appendChild(d.g); root.classList.add('drag'); d.t.classList.add('gone'); }
      d.g.style.transform = `translate(${d.x}px,${d.y}px) translate(-50%,-72%)`; const s = spotAt(d.x, d.y); root.querySelectorAll('.lu-spot.over').forEach(q => q !== s && q.classList.remove('over')); if (s) s.classList.add('over'); };
    const up = () => end(true);
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); root.addEventListener('pointercancel', () => end(false));
  }

  function runDrill(li, tid){
    const T = TROOPS.find(x => x.id === tid), d = drillOf(tid), cap = drillCap(T), L = K().lands[li];
    const stat = d.str <= d.tgh && d.str < cap ? 'str' : d.tgh <= d.spd && d.tgh < cap ? 'tgh' : 'spd';
    if (K().grain < 20 || d[stat] >= cap) return;
    K().grain -= 20; KG.save();
    vnAsk({bg: 'barracks', art: troopArts(T), who: T.who || T.name, sub: `${T.name} drill · ${L.name}`, L, fmt: 'pick', line: T.line,
      done: (res, host) => {
        if (res.ok){ d[stat]++; KG.save(); }
        host.innerHTML = `<div class="kg-result ${res.ok ? 'good' : 'bad'}"><p>${res.ok ? `<b>${T.name} drilled!</b> +1 ${stat.toUpperCase()} (${d[stat]}/${cap}).` : '<b>Drill faltered.</b>'}</p>${res.fb || ''}<div class="kg-btns"><button class="kg-go" data-kg="open3" data-s="barracks" data-l="${li}">Done</button></div></div>`;
      }});
  }

  // raising one more squad of a troop: paid for, then earned with one right answer
  function trainSquad(li, tid){
    const T = troop(tid), L = K().lands[li], [g, gr] = squadCost(tid);
    if (!T || !unlockedTroop(tid) || squadsOf(tid) >= squadCap(T) || K().gold < g || K().grain < gr) return;
    K().grain -= gr; KG.save();
    vnAsk({bg: 'barracks', art: troopArts(T), who: T.who || T.name, sub: `A new squad of ${T.name} · ${L.name}`, L, fmt: 'pick', line: '“Fresh faces, Your Majesty. Let’s see if they’re ready.”',
      done: (res, host) => {
        if (res.ok){ K().gold -= g; K().squads[tid] = squadsOf(tid) + 1; KG.save(); }
        host.innerHTML = `<div class="kg-result ${res.ok ? 'good' : 'bad'}"><p>${res.ok ? `<b>A new squad of ${T.name} is ready!</b> You have ${squadsOf(tid)} now. −${g} Gold, −${gr} Grain.` : `<b>They aren’t ready yet.</b> You keep your ${g} Gold, but the ${gr} Grain is eaten.`}</p>${res.fb || ''}<div class="kg-btns"><button class="kg-go" data-kg="open3" data-s="barracks" data-l="${li}">Done</button></div></div>`;
      }});
  }

  /* ---- Screen 4: Tactical Hex Skirmish (9x9, 11x9, 13x11, 15x11) ---- */
  let SK = null;
  function gridDims(L){
    const P = KG.prov(L), n = Object.keys(P.t).length + L.areas.filter((_, j) => KG.joined(L, j)).length * 6;
    if (n >= 42) return [25, 19];
    if (n >= 28) return [21, 17];
    if (n >= 16) return [19, 15];
    return [15, 13];
  }
  const hexDist = (c1, r1, c2, r2) => {
    const toC = (c, r) => [c, r - (c - (c & 1)) / 2];
    const [x1, z1] = toC(c1, r1), [x2, z2] = toC(c2, r2), y1 = -x1 - z1, y2 = -x2 - z2;
    return Math.max(Math.abs(x1 - x2), Math.abs(y1 - y2), Math.abs(z1 - z2));
  };

  // Terrain: hills −15% damage taken (+1 range for archers and longbows); forest −20% damage taken but +1 move to enter (scouts ignore it);
  // ford +15% damage taken (spearmen hold fords); mountains and lakes are walls; forests hide squads (see skSeen).
  const skMoveCost = (tk, u) => tk === 'forest' && u.id !== 'scouts' ? 1 : 0;
  const skTerrDef = (tk, u) => tk === 'hills' ? .85 : tk === 'forest' ? .8 : tk === 'ford' && u.id !== 'spearmen' ? 1.15 : 1;
  const skBlocked = tk => tk === 'river' || tk === 'mountain' || tk === 'lake' || tk === 'void';
  // Concealment: a squad standing in a forest is hidden from the other side unless an enemy is within 2 hexes (scouts see 3, a watchtower adds 1 for you).
  // Attacking reveals a squad for a short while.
  const skSeen = (u, S2) => {
    if (S2.map[u.r][u.c] !== 'forest' || (u.revealT != null && u.revealT >= S2.turn)) return true;
    return S2.units.some(v => v.hp > 0 && v.side !== u.side && hexDist(v.c, v.r, u.c, u.r) <= (v.id === 'scouts' ? 3 : 2) - (S2.weather === 'fog' || S2.weather === 'snow' ? 1 : 0) + (v.side === 'ally' && S2.watchtower ? 1 : 0));
  };
  // Weather (rolled per battle from the season): rain = ranged attacks −20%; fog = ranged range −1 and sight −1; snow = cavalry move −1 and sight −1.
  const SK_WX = {clear: {ic: '☀', ico: 'sun', ban: 'Fair skies, no effect', name: 'Clear', txt: 'Fair skies, no effect.'}, rain: {ic: '🌧', ico: 'rain', ban: 'Ranged damage −20%', name: 'Rain', txt: 'Ranged attacks deal 20% less damage.'},
    fog: {ic: '🌫', ico: 'fog', ban: 'Ranged reach −1 · sight −1', name: 'Fog', txt: 'Ranged squads reach 1 hex less, and every squad sees 1 hex less (forests hide even better).'}, snow: {ic: '❄', ico: 'snow', ban: 'Cavalry move −1 · sight −1', name: 'Snow', txt: 'Cavalry move 1 less, and every squad sees 1 hex less.'}};
  const skPickWeather = (season, rng) => { const v = rng(), T = [{rain: .3, fog: .15}, {rain: .15, fog: .05}, {rain: .3, fog: .3}, {snow: .45, fog: .15}][season % 4] || {};
    let a = 0; for (const k of Object.keys(T)){ a += T[k]; if (v < a) return k; } return 'clear'; };
  const skRange = (u, S2) => Math.max(1, u.range + (u.hillR && S2.map[u.r][u.c] === 'hills' ? 1 : 0) - (S2.weather === 'fog' && u.range >= 2 ? 1 : 0));
  const skMove = (u, S2) => Math.max(1, u.move - (S2.weather === 'snow' && u.cav ? 1 : 0));
  const skWall = tk => tk === 'mountain' || tk === 'lake' || tk === 'void';
  // In-world effect feedback: small badges on squads (terrain/weather affecting them) and callout tags when a hit lands
  const skPips = (u, tk, S2) => {
    const p = [];
    if (tk === 'forest') p.push(['tree', '#3f7a3a']); else if (tk === 'hills') p.push(['hill', '#8a7a3a']); else if (tk === 'ford' && u.id !== 'spearmen') p.push(['wave', '#b91c1c']);
    if (S2.weather === 'snow' && u.cav) p.push(['snow', '#5b8bb5']);
    if (S2.weather === 'fog' && u.range >= 2) p.push(['fog', '#7b8794']);
    if (S2.weather === 'rain' && u.range >= 2) p.push(['rain', '#4b6a8a']);
    return p;
  };
  const WXP = {sun: 'wx-clear', rain: 'wx-rain', fog: 'wx-fog', snow: 'wx-snow', tree: 'tag-cover', hill: 'tag-high', wave: 'tag-exposed'};
  const SK_ICO = {
    tree: '<path d="M0-5 L4 0 H2 L5 4 H-5 L-2 0 H-4 Z" fill="#e8f5d0"/>',
    hill: '<path d="M-5 4 L-1 -4 L1.5 0 L3 -2 L5.5 4 Z" fill="#fff4cf"/>',
    wave: '<path d="M-5 -1 q2.5 -3 5 0 t5 0 M-5 3 q2.5 -3 5 0 t5 0" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>',
    snow: '<path d="M0-5V5M-4.3-2.5L4.3 2.5M-4.3 2.5L4.3-2.5" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/>',
    fog: '<path d="M-5-3H3M-3 0H5M-5 3H2" stroke="#fff" stroke-width="1.7" stroke-linecap="round"/>',
    sun: '<circle r="3.2" fill="#fff3b0"/><path d="M0-7V-5M0 5V7M-7 0H-5M5 0H7M-5-5L-3.6-3.6M5 5L3.6 3.6M-5 5L-3.6 3.6M5-5L3.6-3.6" stroke="#fff3b0" stroke-width="1.4" stroke-linecap="round"/>',
    rain: '<path d="M-3-4L-4 0M1-4L0 0M5-4L4 0M-1 1L-2 5M3 1L2 5" stroke="#dbeafe" stroke-width="1.6" stroke-linecap="round"/>'};
  const skLogCls = l => /^F\|/.test(l) ? 'c-foe' : /^Victory|healed|Heal/.test(l) ? 'c-heal' : /^Defeat/.test(l) ? 'c-foe' : /Ambush|faltered|can.t reach|already moved/.test(l) ? 'c-warn' : /Salve|Fire Pot|Horn|Barricade/.test(l) ? 'c-util' : /braced/.test(l) ? 'c-brace' : / hit /.test(l) ? 'c-move' : '';
  const SK_TIP = {
    tree: ['Forest', 'Takes 20% less damage. Costs 1 extra move to enter (scouts ignore it), though any squad can take one step in. Hidden from enemies more than 2 hexes away (scouts spot at 3).'],
    hill: ['Hills', 'Takes 15% less damage. Archers and longbows reach 1 hex farther from here.'],
    wave: ['Ford', 'Takes 15% more damage while wading. Spearmen hold fords without the penalty.'],
    snow: ['Snow', 'Cavalry move 1 hex less in the snow.'],
    fog: ['Fog', 'Ranged squads reach 1 hex less in the fog.'],
    rain: ['Rain', 'Ranged attacks deal 20% less damage in the rain.']};
  const skHitTags = (att, tgt, S2) => {
    const t = [], d = skTerrDef(S2.map[tgt.r][tgt.c], tgt), tk = S2.map[tgt.r][tgt.c];
    if (d < 1) t.push([tk === 'forest' ? '🌲 Cover' : '⛰ High ground', '#86efac']); else if (d > 1) t.push(['🌊 Exposed', '#fca5a5']);
    if (S2.weather === 'rain' && att.range >= 2) t.push(['🌧 Muffled', '#93c5fd']);
    if (att.charge && (att.went || 0) >= 2) t.push(['🐎 Charge +4', '#fde047']);
    if (att.anti && (tgt.cav || tgt.brute)) t.push(['🔱 Double', '#fde047']);
    if (skCovered(tgt, S2)) t.push(att.pierce ? ['🎯 Pierced', '#fde047'] : ['🛡 Shielded', '#93c5fd']); else if (tgt.braced && att.pierce) t.push(['🎯 Pierced', '#fde047']);
    return t;
  };

  // One blow, for either side: every ability a troop's card promises is worked out here.
  // charge: +4 after riding 2 hexes or more this turn. anti: double against cavalry and brutes. pierce: goes through Brace and
  // the cover of Shieldbearers. Shieldbearers: squads next to them take 25% less. Brutes: what they hit is pushed back a hex.
  const skDmg = (att, tgt, S2, k = 1) => {
    const mine = att.side === 'ally', T = K().tech || {}; let d = (att.atk + (att.charge && (att.went || 0) >= 2 ? 4 : 0)) * (mine ? S2.allyBuff : S2.foeBuff) * k;
    if (S2.weather === 'rain' && att.range >= 2) d *= .8;
    if (att.anti && (tgt.cav || tgt.brute)) d *= 2;
    if (mine && T.tactical && S2.units.some(a => a.side === 'ally' && a.hp > 0 && a.k !== att.k && hexDist(a.c, a.r, tgt.c, tgt.r) <= 1)) d *= 1.25;
    if (!mine && S2.tower >= 3 && att.range >= 2) d *= .8;
    if (!att.pierce){ if (tgt.braced) d *= .6; if (skCovered(tgt, S2)) d *= .75; }
    return Math.max(1, Math.round(d * skTerrDef(S2.map[tgt.r][tgt.c], tgt)));
  };
  const skCovered = (u, S2) => S2.units.some(a => a.id === 'shieldbearers' && a.side === u.side && a.hp > 0 && a.k !== u.k && hexDist(a.c, a.r, u.c, u.r) <= 1);
  // everyone the blow reaches: the target, and with a Ballista the enemies beside it (60%)
  function skStrike(att, tgt){
    const tags = skHitTags(att, tgt, SK), near = att.splash ? SK.units.filter(f => f.side === tgt.side && f.hp > 0 && f !== tgt && hexDist(tgt.c, tgt.r, f.c, f.r) <= 1) : [], dmg = skDmg(att, tgt, SK), side = near.map(t => [t, skDmg(att, t, SK, .6)]);
    tgt.hp = Math.max(0, tgt.hp - dmg); side.forEach(([t, n]) => { t.hp = Math.max(0, t.hp - n); });
    if (att.brute && tgt.hp > 0){ const from = hexDist(att.c, att.r, tgt.c, tgt.r); for (let k = 0; k < 6; k++){ const [c, r] = skStep(tgt.c, tgt.r, k);
      if (c < 0 || r < 0 || c >= SK.COLS || r >= SK.ROWS || hexDist(att.c, att.r, c, r) <= from || skBlocked(SK.map[r][c]) || SK.barricades.some(x => x.c === c && x.r === r) || SK.units.some(x => x.hp > 0 && x.c === c && x.r === r)) continue;
      tgt.c = c; tgt.r = r; tags.push(['💥 Pushed back', '#fdba74']); break; } }
    return {dmg, tags};
  }

  // Walking: mountains are walls, so squads path around them. skWalk returns the cheapest walking cost to every hex (forest costs extra).
  const skWalk = (map, COLS, ROWS, c0, r0, u, maxCost) => {
    const D = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]], key = (c, r) => c + ',' + r, best = new Map([[key(c0, r0), 0]]), q = [[c0, r0]];
    while (q.length){
      q.sort((a, b) => best.get(key(a[0], a[1])) - best.get(key(b[0], b[1])));
      const [c, r] = q.shift(), cc = best.get(key(c, r)), qa = c, ra = r - (c - (c & 1)) / 2;
      for (const [dq, dr] of D){
        const nq = qa + dq, nr = ra + dr, nc = nq, nrow = nr + (nq - (nq & 1)) / 2;
        if (nc < 0 || nc >= COLS || nrow < 0 || nrow >= ROWS) continue;
        const tk = map[nrow][nc]; if (skWall(tk)) continue;
        let nx = cc + 1 + (u ? skMoveCost(tk, u) : 0); if (u && !cc) nx = Math.min(nx, maxCost); if (nx > maxCost) continue;      // one step is always possible, so slow squads aren't walled in by trees
        const k = key(nc, nrow); if (!best.has(k) || nx < best.get(k)){ best.set(k, nx); q.push([nc, nrow]); }
      }
    }
    return best;
  };

  // Battlefield layouts: valley (winding river + fords), mountain pass (ridge with gaps), lakeland (lakes with land bridges); clustered
  // forests and hills, flank ridges, and a ragged outline (void hexes) so the field isn't a plain rectangle.
  const skNoise = (gw, gh, rng) => {
    const g = Array.from({length: gh + 2}, () => Array.from({length: gw + 2}, () => rng()));
    return (x, y) => { const gx = x * gw, gy = y * gh, ix = Math.floor(gx), iy = Math.floor(gy), fx = gx - ix, fy = gy - iy, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
      const a = g[iy][ix], b = g[iy][ix + 1], c2 = g[iy + 1][ix], d = g[iy + 1][ix + 1]; return a + (b - a) * sx + (c2 - a) * sy + (a - b - c2 + d) * sx * sy; };
  };
  const SK_DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
  const skStep = (c, r, k) => { const q = c, ar = r - (c - (c & 1)) / 2, nq = q + SK_DIRS[k][0], nr = ar + SK_DIRS[k][1]; return [nq, nr + (nq - (nq & 1)) / 2]; };
  function buildSkMap(COLS, ROWS, rng, spawns){
    const mid = Math.floor(COLS / 2);
    const gen = () => {
      const nF = skNoise(Math.max(3, Math.ceil(COLS / 5)), Math.max(3, Math.ceil(ROWS / 5)), rng), nH = skNoise(Math.max(3, Math.ceil(COLS / 5)), Math.max(3, Math.ceil(ROWS / 5)), rng), nE = skNoise(4, 4, rng);
      const arche = Math.floor(rng() * 3), edgeP = 3 + rng() * 2, thr = 1.15 + rng() * .3, phase = rng() * 6.28;
      const map = [];
      for (let r = 0; r < ROWS; r++){
        const row = [];
        for (let c = 0; c < COLS; c++){
          const u = c / (COLS - 1), w = r / (ROWS - 1), h = nH(u, w), f = nF(u, w);
          row.push(h > .7 ? 'hills' : f > .64 ? 'forest' : rng() < .04 ? (rng() < .5 ? 'forest' : 'hills') : 'plains');
        }
        map.push(row);
      }
      const inb = (c, r) => c >= 0 && c < COLS && r >= 0 && r < ROWS, put = (c, r, t) => { if (inb(c, r)) map[r][c] = t; };
      const free = (c, r) => inb(c, r) && c >= 3 && c <= COLS - 4 && !['river', 'ford', 'lake', 'mountain'].includes(map[r][c]);
      const ridge = (c0, r0, len, t) => { let c = c0, r = r0, k = Math.floor(rng() * 6); for (let i = 0; i < len; i++){ if (free(c, r)) put(c, r, t); if (rng() < .35) k = (k + (rng() < .5 ? 1 : 5)) % 6; [c, r] = skStep(c, r, k); } };
      // a vertical band of cells following column function cf(r), filled so it has no diagonal gaps
      const band = (cf, t, skipRows) => { for (let r = 0; r < ROWS; r++){ const a = cf(r), b = cf(Math.min(ROWS - 1, r + 1)); if (skipRows && skipRows(r)) continue; for (let c = Math.min(a, b); c <= Math.max(a, b); c++) put(c, r, t); } };
      const flank = n => { for (let i = 0; i < n; i++){ const left = rng() < .5, c0 = left ? 3 + Math.floor(rng() * Math.max(1, mid - 6)) : mid + 3 + Math.floor(rng() * Math.max(1, COLS - mid - 7)); ridge(c0, Math.floor(rng() * ROWS), 3 + Math.floor(rng() * 5), 'mountain'); } };
      if (arche === 0){          // valley: winding river with fords
        const amp = Math.max(1, Math.floor(COLS / 9)), freq = .35 + rng() * .3, cf = r => Math.max(4, Math.min(COLS - 5, mid + Math.round(Math.sin(r * freq + phase) * amp)));
        band(cf, 'river');
        const nFords = 2 + (ROWS >= 17 ? 1 : 0); for (let i = 0; i < nFords; i++){ const fr = Math.round((i + .5) * ROWS / nFords + (rng() - .5) * 2); for (let c = 0; c < COLS; c++) if (inb(c, fr) && map[fr][c] === 'river') map[fr][c] = 'ford'; }
        flank(2 + Math.floor(COLS / 10));
      } else if (arche === 1){   // pass: a mountain ridge across the field with gaps
        const amp = Math.max(1, Math.floor(COLS / 14)), freq = .3 + rng() * .3, cf = r => Math.max(5, Math.min(COLS - 6, mid + Math.round(Math.sin(r * freq + phase) * amp)));
        const gaps = [Math.round(ROWS * (.2 + rng() * .15)), Math.round(ROWS * (.62 + rng() * .15))], inGap = r => gaps.some(g => r >= g - 1 && r <= g + 1);
        band(cf, 'mountain', inGap);
        for (let r = 0; r < ROWS; r++) for (const dc of [-1, 1]) { const c = cf(r) + dc * 2; if (inb(c, r) && map[r][c] === 'plains') map[r][c] = 'hills'; }
        flank(1 + Math.floor(COLS / 14));
      } else {                   // lakeland: lakes with land bridges between them
        const n = 2 + (ROWS >= 17 ? 1 : 0);
        for (let i = 0; i < n; i++){
          const lc = mid + Math.round((rng() - .5) * 5), lr = Math.round((i + .5) * ROWS / n + (rng() - .5) * 2), rad = 1 + Math.floor(rng() * (ROWS >= 17 ? 3 : 2));
          for (let r = 0; r < ROWS; r++) for (let c = 4; c <= COLS - 5; c++) if (hexDist(c, r, lc, lr) <= rad) map[r][c] = 'lake';
        }
        flank(2 + Math.floor(COLS / 10));
      }
      // ragged outline
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++){
        const x = c / (COLS - 1) * 2 - 1, y = r / (ROWS - 1) * 2 - 1, v = Math.pow(Math.abs(x), edgeP) + Math.pow(Math.abs(y), edgeP) + (nE(c / (COLS - 1), r / (ROWS - 1)) - .5) * .5;
        if (v > thr) map[r][c] = 'void'; else if (c === 0) map[r][c] = 'gate';
      }
      // spawns stay open
      spawns.forEach(([sc, sr]) => { for (let k = -1; k < 6; k++){ const [c, r] = k < 0 ? [sc, sr] : skStep(sc, sr, k); if (inb(c, r) && (skWall(map[r][c]) || map[r][c] === 'river')) map[r][c] = c === 0 ? 'gate' : 'plains'; } });
      return map;
    };
    const ok = m => { const w = skWalk(m, COLS, ROWS, spawns[0][0], spawns[0][1], null, 9999); return spawns.every(s => w.has(s[0] + ',' + s[1])); };
    for (let t = 0; t < 8; t++){ const m = gen(); if (ok(m)) return m; }
    const m = gen(); m.forEach(row => row.forEach((tk, c) => { if (skWall(tk)) row[c] = c === 0 ? 'gate' : 'plains'; })); return m;
  }

  // enemy squads never miss and yours only act on a right answer, so theirs are a little weaker: [health, attack]
  // (set by playing thousands of battles with a bot that answers 60% and 80% right)
  const EASE = {drill: [.45, .65], raid: [.5, .7], war: [.6, .75]};
  function startSkirmish(li, isRaid, forceDims, war){
    migrate3();
    const L = K().lands[li], [COLS, ROWS] = forceDims || gridDims(L), rng = KG.rng(K().seed + K().t * 31 + li);
    const base = war ? war.from : L, chapelLv = KG.bldLv(base, 'chapel');      // a war is fought from the province the army marched out of
    // your squads stand where you put them in the Barracks: the front rank two hexes ahead of the back, three rows deep
    const allies = formNow().map((id, p) => ({id, p})).filter(x => x.id).map(({id: tid, p}, i) => {
      const T = TROOPS.find(x => x.id === tid) || TROOPS[0], d = drillOf(T.id), hp = T.hp + d.tgh * 4 + buffOf(T).hp;
      return {k: 'a' + i, side: 'ally', ...T, hp, maxHp: hp, atk: T.atk + d.str * 2 + buffOf(T).atk, move: T.move + (d.spd >= 3 ? 1 : 0),
        c: p < 3 ? 2 : 0, r: Math.max(0, Math.min(ROWS - 1, Math.floor(ROWS / 2) + (p % 3 - 1) * 3)), moved: false, acted: false, braced: false};
    });
    // an ally's squad stands between your two ranks
    if (KG.helpers && (war || isRaid)) KG.helpers(war).forEach(({id, of}, i) => { const T = TROOPS.find(x => x.id === id); if (T) allies.push({k: 'h' + i, side: 'ally', ...T, who: `${T.name} of ${of}`, maxHp: T.hp, c: 1, r: Math.max(0, Math.min(ROWS - 1, Math.floor(ROWS / 2) + [0, 3, -3][i])), moved: false, acted: false, braced: false}); });
    // drills and raids bring as many squads as you field, so a first line of scouts isn't thrown against an army
    const foeTemplates = war ? war.foes : ['archers', 'reavers', 'spearmen', 'warriders', 'axethrowers', 'brutes'].slice(0, Math.max(1, formNow().filter(Boolean).length));
    const ease = war ? EASE.war : isRaid ? EASE.raid : EASE.drill;
    const spF = Math.min(3, Math.max(1, Math.floor((ROWS - 2) / Math.max(1, foeTemplates.length - 1))));
    const missQs = KG.R.pool.filter(q => q.src && typeof inMistakes === 'function' && inMistakes(q.src));
    const foes = foeTemplates.map((id, i) => {
      const T = TROOPS.find(x => x.id === id) || TROOPS[3];
      return {k: 'e' + i, side: 'foe', ...T, hp: Math.round(T.hp * ease[0] * (war ? war.hp : 1)), maxHp: Math.round(T.hp * ease[0] * (war ? war.hp : 1)), atk: Math.max(1, Math.round(T.atk * ease[1])), revealT: 2, c: COLS - 2 - (i % 2), r: Math.max(0, Math.min(ROWS - 1, Math.round(ROWS / 2 - (foeTemplates.length - 1) * spF / 2) + i * spF)), q: missQs[i] || null};
    });
    if (chapelLv) allies.forEach(u => { u.hp += 3 * chapelLv; u.maxHp += 3 * chapelLv; });      // blessed before the battle
    const map = buildSkMap(COLS, ROWS, rng, [...allies, ...foes].map(u => [u.c, u.r])), weather = skPickWeather(K().season, rng);
    const utils = {};
    K().eqUtils.slice(0, maxUtilSlots()).forEach(k => { if (K().utils[k] > 0) utils[k] = K().utils[k]; });
    SK = {li, L, base, war, isRaid, COLS, ROWS, map, weather, turn: 1, foeBuff: 1, allyBuff: 1,
      watchtower: KG.bldLv(base, 'watchtower') >= 2, tower: KG.bldLv(base, 'watchtower'), chapelLv,
      cam: {x: 0, y: 0, z: 1, auto: 1}, drag: 0,
      utils, activeUtil: null, barricades: [], units: [...allies, ...foes], sel: allies[0].k, log: [war ? `The army reaches ${L.name}.` : isRaid ? `Raiders are sighted near ${L.name}.` : 'The drill begins.'], over: false};
    KG.V = {screen: 'skirmish', sel: li, rid: war && war.rid};
    drawSkirmish();
  }

  /* The weather frame: the painted corners, and between them the painted beams at their own size, laid end to end with
     every other one mirrored so the carving always meets, instead of one beam stretched to the length of the screen. */
  const FRAME_OUT = {clear: [8, 9], rain: [3, 5], fog: [4, 5], snow: [2, 8]}, frameImg = {};   // how far it reaches past the edge: [up and down, sideways]
  function drawFrame(){
    const box = S() && S().querySelector('.kg3-wxframe'); if (!box || !SK) return;
    const w = SK.weather, im = frameImg[w] || (frameImg[w] = Object.assign(new Image(), {src: KG.ART('map/weather/frame-' + w)}));
    if (!im.complete || !im.naturalWidth){ im.onload = drawFrame; return; }
    const cv = box.firstChild, [oy, ox] = FRAME_OUT[w] || [0, 0], W = box.clientWidth + ox * 2, H = box.clientHeight + oy * 2, d = Math.min(2, window.devicePixelRatio || 1);
    if (W < 200 || H < 200) return;
    cv.width = Math.round(W * d); cv.height = Math.round(H * d); cv.style.cssText = `left:${-ox}px;top:${-oy}px;width:${W}px;height:${H}px`;
    const c = cv.getContext('2d'); c.scale(d, d); c.imageSmoothingQuality = 'high';
    const N = 215, B = Math.max(80, Math.min(118, W * .052)), k = B / N, iw = im.naturalWidth, ih = im.naturalHeight, ew = iw - 2 * N, eh = ih - 2 * N;
    // an odd number of beams, so the first and the last both meet their corner the way they were painted
    const odd = x => { let n = Math.max(1, Math.round(x)); if (n % 2 === 0) n += x > n ? 1 : -1; return Math.max(1, n); };
    const nx = odd((W - 2 * B) / (ew * k)), ny = odd((H - 2 * B) / (eh * k)), lx = (W - 2 * B) / nx, ly = (H - 2 * B) / ny;
    const part = (sx, sy, sw, sh, x, y, w2, h2, fx, fy) => { c.save(); c.translate(x + w2 / 2, y + h2 / 2); c.scale(fx ? -1 : 1, fy ? -1 : 1); c.drawImage(im, sx, sy, sw, sh, -w2 / 2 - .3, -h2 / 2 - .3, w2 + .6, h2 + .6); c.restore(); };
    for (let i = 0; i < nx; i++){ part(N, 0, ew, N, B + i * lx, 0, lx, B, i % 2, 0); part(N, ih - N, ew, N, B + i * lx, H - B, lx, B, i % 2, 0); }
    for (let i = 0; i < ny; i++){ part(0, N, N, eh, 0, B + i * ly, B, ly, 0, i % 2); part(iw - N, N, N, eh, W - B, B + i * ly, B, ly, 0, i % 2); }
    part(0, 0, N, N, 0, 0, B, B); part(iw - N, 0, N, N, W - B, 0, B, B); part(0, ih - N, N, N, 0, H - B, B, B); part(iw - N, ih - N, N, N, W - B, H - B, B, B);
  }
  window.addEventListener('resize', () => { if (KG.V && KG.V.screen === 'skirmish') drawFrame(); });

  // Captain Rhea on the field: what she sees, never how to play
  function fieldSay(){
    const us = SK.units.filter(u => u.side === 'ally' && u.hp > 0), them = SK.units.filter(u => u.side === 'foe' && u.hp > 0), seen = them.filter(u => skSeen(u, SK)), hurt = us.find(u => u.hp <= u.maxHp * .4), lost = SK.units.some(u => u.side === 'ally' && u.hp <= 0);
    const near = seen.length && Math.min(...us.flatMap(u => seen.map(f => hexDist(u.c, u.r, f.c, f.r))));
    if (them.length === 1 && seen.length) return '“One left, Your Majesty. Let’s finish it.”';
    if (hurt) return `“${hurt.who || hurt.name} can’t take much more of this.”`;
    if (lost && us.length < them.length) return '“We’re losing this. I’ll hold as long as you ask me to.”';
    if (!seen.length) return SK.turn === 1 ? {rain: '“Wet strings and mud. I’ve had better mornings.”', fog: '“I can’t see past my own horse in this.”', snow: '“Snow’s deep. It’ll slow them as much as us.”'}[SK.weather] || '“They’re out there somewhere. It’s too quiet.”' : '“I don’t like not seeing them.”';
    if (near <= 2) return '“Here they are. Shields up!”';
    return seen.length < them.length ? '“That’s some of them. Where are the rest?”' : '“I can see all of them now.”';
  }
  function drawSkirmish(){
    if (!SK || !KG.V || KG.V.screen !== 'skirmish') return;
    const {L, COLS, ROWS, map, units, sel, turn, watchtower, barricades, utils, activeUtil, log, over} = SK;
    const SQY = KG.SQY || .64, R = 36, W = 1.5 * R, H = Math.sqrt(3) * R * SQY;
    // flat-topped hexes, like the province map: columns step 1.5 radii, odd columns sit half a row lower
    const ctr = (c, r) => [56 + c * W, 46 + r * H + (c % 2 ? H / 2 : 0)];
    const pts = (cx, cy, rad, dy = 0) => Array.from({length: 6}, (_, i) => { const a = Math.PI / 180 * (60 * i); return `${(cx + rad * Math.cos(a)).toFixed(1)},${(cy + dy + rad * Math.sin(a) * SQY).toFixed(1)}`; }).join(' ');
    const TCOL = {plains: ['#a9cf72', '#7fa553'], hills: ['#c7c07a', '#9e975a'], forest: ['#76a354', '#547c39'], river: ['#72afd4', '#4d88ad'], ford: ['#b8c9b0', '#5d8ca8'], lake: ['#72afd4', '#4d88ad'], mountain: ['#9a948a', '#6e675d'], gate: ['#d8c48a', '#9b874d']};
    // the same painted tiles the province map uses (raised view, with a slab edge)
    const TILEN = {plains: ['sk-plains'], hills: ['sk-hills'], forest: ['sk-forest'], river: ['sk-river-1', 'sk-river-2'], ford: ['sk-ford-1', 'sk-ford-2', 'sk-ford-3'], gate: ['sk-plains'], mountain: ['mountain'], lake: ['sk-river-1', 'sk-river-2']};
    const tileImg = (k, c, r, x, y) => { const L2 = TILEN[k] || ['plains'], n = L2[(c * 7 + r * 13) % L2.length]; return KG.tile(n, x, y, 1.5 * R); };
    const uAt = (c, r) => units.find(u => u.hp > 0 && u.c === c && u.r === r && (u.side === 'ally' || skSeen(u, SK)));
    const selU = units.find(u => u.k === sel && u.hp > 0);
    const reach = selU && selU.side === 'ally' && !selU.moved && !over ? skWalk(map, COLS, ROWS, selU.c, selU.r, selU, skMove(selU, SK)) : null;
    const effRng = u => skRange(u, SK);
    const svgW = Math.round(112 + (COLS - 1) * W + 2 * R), svgH = Math.round(92 + ROWS * H + H);
    const cam = SK.cam || (SK.cam = {x: 0, y: 0, z: 1, auto: 1}); SK.svgW = svgW; SK.svgH = svgH;

    const seenF = units.filter(u => u.side === 'foe' && u.hp > 0 && skSeen(u, SK)), wasSeen = SK.vis; SK.vis = new Set(seenF.map(u => u.k));
    seenF.forEach(u => { u.last = [u.c, u.r]; u.gone = 0; });
    const hidF = units.filter(u => u.side === 'foe' && u.hp > 0 && !SK.vis.has(u.k)), fresh = u => u.side === 'foe' && wasSeen && !wasSeen.has(u.k);
    // a squad that slipped into the trees leaves a mark where it was, until one of yours gets near enough to look
    hidF.forEach(u => { if (u.last && units.some(a => a.side === 'ally' && a.hp > 0 && hexDist(a.c, a.r, u.last[0], u.last[1]) <= 1)) u.gone = 1; });

    let hexes = '';
    const timgs = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++){
      if (map[r][c] === 'void') continue;
      const tk = map[r][c], [fc, sc] = TCOL[tk], [x, y] = ctr(c, r), art = KG.ASZ('map/tiles/tile-' + (TILEN[tk] || ['plains'])[0])[0] !== 100, occ = uAt(c, r), bar = barricades.some(b => b.c === c && b.r === r);
      const d = selU ? hexDist(selU.c, selU.r, c, r) : 99;
      const mv = !over && reach && !occ && !bar && !skBlocked(tk) && reach.has(c + ',' + r);
      const act = !over && selU && selU.side === 'ally' && !selU.acted && occ && d <= effRng(selU) && d >= (selU.minR || 1)
        && ((selU.heal && occ.side === 'ally' && occ.hp < occ.maxHp) || (!selU.heal && occ.side === 'foe'));
      if (art) timgs.push([y, tileImg(tk, c, r, x, y)]);
      let st = art ? 'rgba(50,38,15,.3)' : sc, sw = art ? 1 : 1.8;
      if (activeUtil === 'barricade' && !occ && !bar && (tk === 'plains' || tk === 'ford')){ st = '#f59e0b'; sw = 3; }
      else if (act){ st = selU.heal ? '#16a34a' : '#b91c1c'; sw = 2.5; }
      else if (mv){ st = '#1d4ed8'; sw = 2.5; }
      hexes += `<g class="kg3-hex" data-c="${c}" data-r="${r}">
        ${!art && r === ROWS - 1 ? `<polygon points="${pts(x, y, R, 7)}" fill="${sc}" opacity=".85"/>` : ''}
        <polygon points="${pts(x, y, R)}" fill="${art ? 'transparent' : fc}" stroke="${st}" stroke-width="${sw}"/>
        ${mv ? `<polygon points="${pts(x, y, R)}" fill="#2563eb" fill-opacity=".34" pointer-events="none"/><polygon points="${pts(x, y, R * .72)}" fill="none" stroke="#fff" stroke-width="2.2" stroke-dasharray="5 4" opacity=".9" pointer-events="none"/><circle cx="${x}" cy="${(y + 2).toFixed(1)}" r="${(R * .13).toFixed(1)}" fill="#fff" opacity=".95" pointer-events="none"/>` : ''}
        ${act ? `<polygon points="${pts(x, y, R)}" fill="${selU.heal ? '#22c55e' : '#ef4444'}" fill-opacity=".34" pointer-events="none"/><polygon points="${pts(x, y, R * .72)}" fill="none" stroke="#fff" stroke-width="2.2" stroke-dasharray="5 4" opacity=".9" pointer-events="none"/>` : ''}
        ${bar ? (utArt('barricade') ? `<ellipse cx="${x}" cy="${y + R * .42}" rx="${R * .62}" ry="${R * .15}" fill="#000" opacity=".28" pointer-events="none"/><image href="${KG.ART('gui/util-barricade')}" x="${x - R * .72}" y="${y - R * .72}" width="${R * 1.44}" height="${R * 1.44}" pointer-events="none"/>` : `<text x="${x}" y="${y + 4}" text-anchor="middle" font-size="16">🪵</text>`) : ''}</g>`;
    }
    hexes = timgs.sort((a, b) => a[0] - b[0]).map(t => t[1]).join('') + hexes;
    let arrows = '';
    if (watchtower){
      units.filter(u => u.side === 'foe' && u.hp > 0 && skSeen(u, SK)).forEach(f => {
        const tgt = units.filter(a => a.side === 'ally' && a.hp > 0).sort((a, b) => hexDist(f.c, f.r, a.c, a.r) - hexDist(f.c, f.r, b.c, b.r))[0];
        if (!tgt) return; const [x1, y1] = ctr(f.c, f.r), [x2, y2] = ctr(tgt.c, tgt.r);
        arrows += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#ef4444" stroke-width="2" stroke-dasharray="5 4" opacity=".55" pointer-events="none"/>`;
      });
    }
    const lostSvg = hidF.filter(u => u.last && !u.gone && !uAt(u.last[0], u.last[1])).map(u => { const [x, y] = ctr(u.last[0], u.last[1]), p = 'troops/' + u.id + '-squad', z = KG.ASZ(p), h = R * 1.2, w = h * z[0] / z[1];
      return `<g class="kg3-lost" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})" pointer-events="none">${z[0] !== 100 ? `<image href="${KG.ART(p)}" x="${(-w / 2).toFixed(1)}" y="${(10 - h).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" transform="scale(-1 1)"/>` : ''}<circle cx="0" cy="${(-h * .55).toFixed(1)}" r="10" fill="#7a1d1d" stroke="#fff8e1" stroke-width="1.6"/><text x="0" y="${(-h * .55 + 5).toFixed(1)}" text-anchor="middle" font-size="14" font-weight="800" fill="#fff8e1">?</text></g>`; }).join('');
    const uSvg = units.filter(u => u.hp > 0 && (u.side === 'ally' || skSeen(u, SK))).sort((a, b) => a.r - b.r).map(u => {
      const [x, y] = ctr(u.c, u.r), pct = Math.max(0, u.hp / u.maxHp), rad = Math.round(R * .44);
      const sqp = 'troops/' + u.id + '-squad', sqz = KG.ASZ(sqp);
      if (sqz[0] !== 100){      // painted squad: a group of soldiers standing on a team-colored ring, foes turned to face left
        let hh = R * 1.35, ww = hh * sqz[0] / sqz[1]; if (ww > R * 1.45){ ww = R * 1.45; hh = ww * sqz[1] / sqz[0]; } const  me = selU && selU.k === u.k, tc = u.side === 'ally' ? '#2563eb' : '#dc2626', bw = Math.min(ww * .9, R * 1.7);
        return `<g class="kg3-unit${fresh(u) ? ' in' : ''}" data-u="${u.k}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">
          ${me ? `<polygon points="${pts(0, 0, R - 2)}" fill="#facc15" fill-opacity=".18" stroke="#facc15" stroke-width="3" pointer-events="none"/>` : ''}<ellipse cx="0" cy="8" rx="${(R * .5).toFixed(1)}" ry="${(R * .15).toFixed(1)}" fill="#000" opacity=".3"/>
          ${(() => { const d = u.side === 'ally' ? 1 : -1, px = -d * ww * .28, top = 10 - hh * 1.02, fw = 19, fh = 15, fc2 = u.side === 'ally' ? '#2563eb' : '#b91c1c';
            const fp = 'troops/' + u.id + '-flag-' + u.side, fz = KG.ASZ(fp);
            if (fz[0] !== 100){ const fH = hh * .75, fW = fH * fz[0] / fz[1]; return `<g transform="translate(${px.toFixed(1)} 8) scale(${-d} 1)"><image href="${KG.ART(fp)}" x="0" y="${(-fH).toFixed(1)}" width="${fW.toFixed(1)}" height="${fH.toFixed(1)}"/></g>`; }
            return `<line x1="${px.toFixed(1)}" y1="${(top - 2).toFixed(1)}" x2="${px.toFixed(1)}" y2="7" stroke="#4a3320" stroke-width="2.2" stroke-linecap="round"/><path d="M${px.toFixed(1)} ${top.toFixed(1)} h${(-d * fw).toFixed(1)} l${(d * 5).toFixed(1)} ${(fh / 2).toFixed(1)} l${(-d * 5).toFixed(1)} ${(fh / 2).toFixed(1)} h${(d * fw).toFixed(1)} z" fill="${fc2}" stroke="#1f1408" stroke-width="1.4" stroke-linejoin="round"/><text x="${(px - d * (fw / 2 + 1)).toFixed(1)}" y="${(top + fh / 2 + 4).toFixed(1)}" text-anchor="middle" font-size="10">${u.ic}</text>`; })()}
          <g transform="scale(${u.side === 'ally' ? 1 : -1} 1)"><image href="${KG.ART(sqp)}" x="${(-ww / 2).toFixed(1)}" y="${(10 - hh).toFixed(1)}" width="${ww.toFixed(1)}" height="${hh.toFixed(1)}"/></g>
          <rect x="${(-bw / 2).toFixed(1)}" y="13" width="${bw.toFixed(1)}" height="4" rx="2" fill="#111"/><rect x="${(-bw / 2).toFixed(1)}" y="13" width="${(bw * pct).toFixed(1)}" height="4" rx="2" fill="${u.side === 'ally' ? '#4ade80' : '#f87171'}"/></g>`;
      }
      return `<g class="kg3-unit${fresh(u) ? ' in' : ''}" data-u="${u.k}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">
        <ellipse cx="0" cy="5" rx="${rad + 2}" ry="${Math.round(rad * .48)}" fill="#000" opacity=".28"/>
        <circle cx="0" cy="-7" r="${rad}" fill="${u.side === 'ally' ? '#1d4ed8' : '#b91c1c'}" stroke="${selU && selU.k === u.k ? '#facc15' : '#fff'}" stroke-width="${selU && selU.k === u.k ? 3 : 1.8}"/>
        <text x="0" y="-1" text-anchor="middle" font-size="${Math.round(R * .42)}">${u.ic}</text>
        <rect x="${-rad}" y="${rad - 5}" width="${rad * 2}" height="4" rx="2" fill="#111"/><rect x="${-rad}" y="${rad - 5}" width="${(rad * 2 * pct).toFixed(1)}" height="4" rx="2" fill="${u.side === 'ally' ? '#4ade80' : '#f87171'}"/></g>`;
    }).join('');

    const pipsSvg = units.filter(u => u.hp > 0 && (u.side === 'ally' || skSeen(u, SK))).map(u => {
      const [x, y] = ctr(u.c, u.r), ps = skPips(u, map[u.r][u.c], SK); if (!ps.length) return '';
      return `<g transform="translate(${(x + R * .62).toFixed(1)} ${(y - R * .78).toFixed(1)})">${ps.map((q, i) => `<circle class="kg3-pip" data-tip="${q[0]}" cx="0" cy="${i * 17}" r="9" fill="${q[1]}" stroke="#fff8e1" stroke-width="1.4"/><g transform="translate(0 ${i * 17})" pointer-events="none">${WXP[q[0]] && KG.ASZ('icons/icon-' + WXP[q[0]])[0] !== 100 ? `<image href="${KG.ART('icons/icon-' + WXP[q[0]])}" x="-8" y="-8" width="16" height="16"/>` : SK_ICO[q[0]]}</g>`).join('')}</g>`;
    }).join('');
    const utilBtns = Object.entries(utils).filter(([, n]) => n > 0).map(([k, n]) =>
      `<button class="kg3-utbtn${activeUtil === k ? ' on' : ''}" data-kg="skUtil" data-k="${k}" aria-label="${UTILS[k].name}">${utIco(k)}<i>${n}</i><span class="kg3-uttip"><b>${UTILS[k].name}</b>${esc2(UTILS[k].desc)}</span></button>`).join('');

    S().innerHTML = `<div class="kg kg-prov kg3-bat" style="${KG.ASZ('map/battle-bg')[0] !== 100 ? `background:#1f2a22 url(${KG.ART('map/battle-bg')}) center/cover` : 'background:#1f2a22'}">${KG.bar()}<div class="kg-pvbody kg3-full"${KG.ASZ('map/battle-bg')[0] !== 100 ? ` style="background-image:url(${KG.ART('map/battle-bg')});background-size:cover;background-position:center"` : ''}>
      <svg class="kg-pvsvg kg3-fullsvg" id="kg3Hex" viewBox="0 0 ${svgW} ${svgH}" preserveAspectRatio="xMidYMid meet"><g id="kg3Cam" transform="translate(${cam.x.toFixed(1)} ${cam.y.toFixed(1)}) scale(${cam.z.toFixed(3)})">${hexes}${arrows}${lostSvg}${uSvg}${pipsSvg}</g></svg>
      ${KG.ASZ('map/weather/frame-' + SK.weather)[0] !== 100 ? '<div class="kg3-wxframe" aria-hidden="true"><canvas></canvas></div>' : ''}
      ${(() => { const w = SK_WX[SK.weather], art = KG.ASZ('map/weather/banner')[0] !== 100; return `<div class="kg3-wxbanner kg3-wxb-${SK.weather}${art ? ' art' : ''}${SK.shown ? ' still' : ''}" ${art ? `style="background-image:url(${KG.ART('map/weather/banner')})"` : ''}>${KG.ASZ('icons/icon-wx-' + SK.weather)[0] !== 100 ? `<img class="kg3-wxico kg3-wxart" src="${KG.ART('icons/icon-wx-' + SK.weather)}" alt="">` : `<svg class="kg3-wxico" viewBox="-8 -8 16 16" aria-hidden="true">${SK_ICO[w.ico]}</svg>`}<div><b>${w.name}</b><span>${w.ban}</span></div></div>`; })()}
      <div class="kg-pvtitle"><small>${SK.war ? esc2(SK.war.title) : SK.isRaid ? 'Defending Raid' : 'Skirmish'} · ${COLS}×${ROWS}</small><b>${esc2(L.name)}</b></div>
      <div class="kg-zoom kg3-skzoom"><button class="kg-mapbtn" data-kg="skZoom" data-z="0" aria-label="Reset view">⤢</button></div>
      <aside class="kg-pvside">
        <div class="kg3-pills"><span class="kg-chip">Turn <b>${turn}</b></span><span class="kg-chip">Enemy <b>${seenF.length}</b> in sight${hidF.length ? ` · <b class="c-hid">${hidF.length}</b> hidden` : ''}</span>${SK.allyBuff > 1 ? '<span class="kg-chip">📯 +25% Atk</span>' : ''}${SK.foeBuff > 1 ? `<span class="kg-chip">${IC('tag-foe', '⚠')} Foe +10%</span>` : ''}</div>
        <small class="kg-kick">Your Squad</small>
        ${selU ? `<p class="kg-note"><b>${selU.who || selU.name}</b> (${selU.name})<br>HP ${selU.hp}/${selU.maxHp} · ${selU.heal ? 'Heal' : 'Atk'} ${selU.atk} · Move ${skMove(selU, SK)} · Rng ${effRng(selU)}<br>${selU.moved ? '<span class="c-dim">Moved</span>' : '<span class="c-move">Can move</span>'} · ${selU.acted ? '<span class="c-dim">Acted</span>' : '<span class="c-heal">Can act</span>'}</p>` : '<p class="kg-note">Waiting for orders.</p>'}
        ${over ? '' : `<div class="kg3-rhea"><i class="kg3-rface" style="background-image:url(${KG.ART('advisors/rhea-neutral')})" aria-hidden="true"></i><p>${esc2(fieldSay())}</p></div>`}
        <small class="kg-kick">Battle Log</small>
        <ul class="kg3-log">${log.slice(0, 10).map(l => `<li class="${skLogCls(l)}">${esc2(l.replace(/^F\|/, ''))}</li>`).join('')}</ul>
      </aside>
      <div class="kg-pvfoot">
        <div class="kg3-footinfo">${selU ? `<b>${selU.ic} ${selU.who || selU.name}</b> · ${selU.moved ? 'Moved' : 'Can move'} · ${selU.acted ? 'Acted' : 'Can act'}` : 'Your squads are waiting for orders.'}</div>
        ${utilBtns ? `<div class="kg3-utils">${utilBtns}</div>` : ''}
        <span class="g-bar-sp"></span>
        <button class="kg-btn" data-kg="skBrace" ${!over && selU && selU.side === 'ally' && !selU.acted ? '' : 'disabled'}>${IC('tag-brace', '')}Brace</button>
        <button class="kg-go" data-kg="skEnd" ${over ? 'disabled' : ''}>End Turn →</button>
        <button class="kg-btn" data-kg="${!over ? 'skQuit' : SK.war ? 'map' : 'pv'}" data-l="${SK.li}">${over ? (SK.war ? 'Return to the map' : 'Return to ' + esc2(L.name)) : 'Retreat'}</button>
      </div>
    </div></div>`;

    units.filter(fresh).forEach(u => { if (!u.amb) animPop(u.c, u.r, '👁 Spotted!', '#fde047'); u.amb = 0; });
    SK.shown = 1; drawFrame();      // the banner drops in once, when the battle opens
    const svgEl = S().querySelector('#kg3Hex'), camEl = S().querySelector('#kg3Cam');
    const applyCam = () => { if (camEl) camEl.setAttribute('transform', `translate(${cam.x.toFixed(1)} ${cam.y.toFixed(1)}) scale(${cam.z.toFixed(3)})`); };
    if (svgEl && cam.auto){
      // big maps open zoomed in on your side (about 13 columns wide), not shrunk to fit
      cam.auto = 0;
      const r0 = svgEl.getBoundingClientRect();
      if (r0.width > 0 && r0.height > 0){
        const per = Math.min(r0.width / svgW, r0.height / svgH), visW = r0.width / per, visH = r0.height / per;
        const z0 = COLS <= 15 ? 1 : Math.max(1, svgW / (13 * W + 112));
        const al = units.filter(u => u.side === 'ally' && u.hp > 0), my = al.length ? al.reduce((t, u) => t + u.r, 0) / al.length : ROWS / 2;
        const wy = Math.max(0, Math.min(svgH - visH / z0, 46 + my * H - visH / z0 / 2));
        const vx0 = visW > svgW ? -(visW - svgW) / 2 : 0, vy0 = visH > svgH ? -(visH - svgH) / 2 : 0;
        cam.z = z0; cam.x = z0 === 1 ? 0 : vx0 + 110 / per; cam.y = z0 === 1 ? 0 : vy0 - z0 * wy;
        applyCam();
      }
    }
    if (svgEl){
      // hover (or tap) a squad's terrain/weather badge for a small popup saying what it does
      const body = S().querySelector('.kg3-full'); let tipEl = null;
      const hideTip = () => { if (tipEl){ tipEl.remove(); tipEl = null; } };
      const showTip = e => {
        const pip = e.target.closest && e.target.closest('.kg3-pip'); if (!pip || !SK_TIP[pip.dataset.tip]){ hideTip(); return; }
        const t = SK_TIP[pip.dataset.tip], br = body.getBoundingClientRect(), pr = pip.getBoundingClientRect();
        if (!tipEl){ tipEl = document.createElement('div'); tipEl.className = 'kg3-tip'; body.appendChild(tipEl); }
        tipEl.innerHTML = `<b>${t[0]}</b>${t[1]}`;
        const left = Math.min(br.width - 236, Math.max(6, pr.left - br.left + pr.width + 8)), top = Math.max(6, pr.top - br.top - 6);
        tipEl.style.left = left + 'px'; tipEl.style.top = top + 'px';
      };
      svgEl.addEventListener('pointerover', showTip); svgEl.addEventListener('pointerout', e => { if (e.target.closest && e.target.closest('.kg3-pip')) hideTip(); });
      svgEl.addEventListener('pointerdown', e => { if (!(e.target.closest && e.target.closest('.kg3-pip'))) hideTip(); });
      let pan = null;
      svgEl.onpointerdown = e => { if (e.button !== 0) return; pan = {sx: e.clientX, sy: e.clientY, cx: cam.x, cy: cam.y, moved: false}; };
      svgEl.onpointermove = e => {
        if (!pan) return;
        const dx = e.clientX - pan.sx, dy = e.clientY - pan.sy;
        if (!pan.moved && Math.hypot(dx, dy) > 5) pan.moved = true;
        if (!pan.moved) return;
        const r = svgEl.getBoundingClientRect(), uPerPx = Math.max(svgW / Math.max(1, r.width), svgH / Math.max(1, r.height));
        cam.x = pan.cx + dx * uPerPx; cam.y = pan.cy + dy * uPerPx;
        applyCam();
      };
      const endPan = () => { if (pan && pan.moved) SK.drag = Date.now(); pan = null; };
      svgEl.onpointerup = endPan; svgEl.onpointercancel = endPan;
      svgEl.onwheel = e => {
        e.preventDefault();
        const f = e.deltaY < 0 ? 1.15 : 0.87, nz = Math.max(1, Math.min(3.6, cam.z * f));
        const r = svgEl.getBoundingClientRect(), uPerPx = Math.max(svgW / Math.max(1, r.width), svgH / Math.max(1, r.height));
        const mx = (e.clientX - r.left) * uPerPx, my = (e.clientY - r.top) * uPerPx;
        cam.x = mx - (mx - cam.x) * (nz / cam.z); cam.y = my - (my - cam.y) * (nz / cam.z); cam.z = nz;
        applyCam();
      };
    }

    S().querySelectorAll('.kg3-hex').forEach(el => el.onclick = () => { if (Date.now() - (SK.drag || 0) < 120) return; onSkHex(+el.dataset.c, +el.dataset.r); });
    S().querySelectorAll('.kg3-unit').forEach(el => el.onclick = e => { e.stopPropagation(); if (Date.now() - (SK.drag || 0) < 120) return; onSkUnit(el.dataset.u); });
  }

  function skHexPos(c, r){
    const SQY = KG.SQY || .64, R = 36, W = 1.5 * R, H = Math.sqrt(3) * R * SQY;
    return [56 + c * W, 46 + r * H + (c % 2 ? H / 2 : 0)];
  }
  function animGlide(uid, c0, r0, c1, r1, done){
    const el = S().querySelector(`.kg3-unit[data-u="${uid}"]`);
    if (!el){ done(); return; }
    const [x0, y0] = skHexPos(c0, r0), [x1, y1] = skHexPos(c1, r1), t0 = performance.now(), dur = 260;
    SK.anim = true;
    const step = now => {
      const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.setAttribute('transform', `translate(${(x0 + (x1 - x0) * e).toFixed(1)} ${(y0 + (y1 - y0) * e).toFixed(1)})`);
      if (p < 1) requestAnimationFrame(step);
      else { SK.anim = false; done(); }
    };
    requestAnimationFrame(step);
  }
  const POPIC = {'🔥': 'tag-burn', '👁': 'tag-ambush', '🌲': 'tag-cover', '⛰': 'tag-high', '🌊': 'tag-exposed', '🌧': 'wx-rain'};
  function animPop(c, r, text, col, dy, delay){
    if (delay){ setTimeout(() => animPop(c, r, text, col, dy), delay); return; }
    const camEl = S().querySelector('#kg3Cam'); if (!camEl) return;
    const [x, y] = skHexPos(c, r), ns = 'http://www.w3.org/2000/svg', g = document.createElementNS(ns, 'text');
    g.setAttribute('x', x); g.setAttribute('y', y - 22 - (dy || 0)); g.setAttribute('text-anchor', 'middle');
    g.setAttribute('class', 'kg3-pop'); g.setAttribute('fill', col || '#fde047'); g.textContent = text;
    // a leading symbol becomes its painted icon, set just left of the words
    const ic = POPIC[[...text][0]];
    if (ic && KG.ASZ('icons/icon-' + ic)[0] !== 100){
      const w = document.createElementNS(ns, 'g'), im = document.createElementNS(ns, 'image'), words = [...text].slice(1).join('').trim();
      g.textContent = words; g.removeAttribute('class'); g.setAttribute('x', x + 9);
      im.setAttribute('href', KG.ART('icons/icon-' + ic)); im.setAttribute('width', 20); im.setAttribute('height', 20);
      im.setAttribute('x', x + 9 - words.length * 4.3 - 23); im.setAttribute('y', y - 22 - (dy || 0) - 16);
      w.setAttribute('class', 'kg3-pop'); w.appendChild(im); w.appendChild(g); camEl.appendChild(w); setTimeout(() => w.remove(), 850); return; }
    camEl.appendChild(g); setTimeout(() => g.remove(), 850);
  }
  /* battlefield effects for the utilities: the painted item pops onto the map with a burst of its own */
  function animUtil(kind, c, r, delay){
    if (delay){ setTimeout(() => animUtil(kind, c, r), delay); return; }
    const camEl = S().querySelector('#kg3Cam'); if (!camEl || !utArt(kind)) return;
    const [x, y] = skHexPos(c, r), ns = 'http://www.w3.org/2000/svg', g = document.createElementNS(ns, 'g'), SQY = KG.SQY || .64, R = 36;
    g.setAttribute('class', 'kg3-fx kg3-fx-' + kind); g.setAttribute('transform', `translate(${x} ${y})`); g.setAttribute('pointer-events', 'none');
    const vx = i => [R * Math.cos(Math.PI / 3 * i), R * Math.sin(Math.PI / 3 * i) * SQY];
    const hexP = k => Array.from({length: 6}, (_, i) => { const [a, b] = vx(i); return `${(a * k).toFixed(1)},${(b * k).toFixed(1)}`; }).join(' ');
    const hex = (cls, fill, stroke, w, k) => `<polygon class="kg3-fxhex ${cls}" points="${hexP(k || 1)}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round"/>`;
    // little shapes placed around the hex edge: at every corner and every edge midpoint
    const ring = (f, front) => Array.from({length: 12}, (_, n) => { const a = vx(n >> 1), b = vx(((n >> 1) + 1) % 6), [px, py] = n % 2 ? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] : a; return (py >= 5) === !!front ? f(px, py, n) : ''; }).join('');
    const flame = (px, py, n) => `<g transform="translate(${px.toFixed(1)} ${(py + 3).toFixed(1)})"><g class="kg3-fxflame" style="animation-delay:${(n % 4) * .07}s"><path d="M0 0C-6-5-5-12 0-19 5-12 6-5 0 0z" fill="#f97316" stroke="#7c2d12" stroke-width=".8"/><path d="M0 0C-3-3-2.5-7 0-11 2.5-7 3-3 0 0z" fill="#fde047"/></g></g>`;
    const star = col => (px, py, n) => `<g transform="translate(${px.toFixed(1)} ${py.toFixed(1)})"><path class="kg3-fxstar" style="animation-delay:${(n % 6) * .08}s" d="M0-7L1.9-1.9 7 0 1.9 1.9 0 7-1.9 1.9-7 0-1.9-1.9z" fill="${col}" stroke="#3b2a14" stroke-width=".6"/></g>`;
    const img = (sz, cls, dy) => `<image class="${cls}" href="${KG.ART('gui/util-' + kind)}" x="${-sz / 2}" y="${-sz / 2 + dy}" width="${sz}" height="${sz}"/>`;
    // the glow, flames and sparkles sit on the ground behind the squads; only the little painted item floats in front
    const fl = (px, py, n) => n % 2 ? '' : flame(px, py, n), sp = star(kind === 'salve' ? '#bbf7d0' : '#fde68a');
    const back = kind === 'firepot'
      ? `${hex('kg3-fxflash', '#f97316', '#fbbf24', 4)}${hex('kg3-fxexp', 'none', '#fb923c', 3)}${hex('kg3-fxexp kg3-fxexp2', 'none', '#fde047', 2)}${ring(fl)}`
      : kind === 'salve'
      ? `${hex('kg3-fxflash kg3-fxsoft', '#4ade80', '#86efac', 4)}${hex('kg3-fxexp', 'none', '#86efac', 3)}${ring(star('#bbf7d0'))}`
      : `${hex('kg3-fxflash kg3-fxsoft', '#fbbf24', '#fde68a', 4)}${hex('kg3-fxexp', 'none', '#fde68a', 3)}${hex('kg3-fxexp kg3-fxexp2', 'none', '#fbbf24', 2.5)}${ring(star('#fde68a'))}`;
    g.innerHTML = back;
    const gt = document.createElementNS(ns, 'g');
    gt.setAttribute('class', 'kg3-fx kg3-fx-top'); gt.setAttribute('transform', `translate(${x} ${y})`); gt.setAttribute('pointer-events', 'none');
    gt.innerHTML = (kind === 'firepot' ? ring(fl, true) : ring(sp, true)) + (kind === 'firepot' ? img(38, 'kg3-fxdrop', -8) : img(30, 'kg3-fxrise', -26));
    const firstUnit = camEl.querySelector('.kg3-unit');
    if (firstUnit) camEl.insertBefore(g, firstUnit); else camEl.appendChild(g);
    camEl.appendChild(gt); setTimeout(() => { g.remove(); gt.remove(); }, 1700);
  }
  function animLunge(uid, tc, tr, done){
    const el = S().querySelector(`.kg3-unit[data-u="${uid}"]`), u = SK && SK.units.find(x => x.k === uid);
    if (!el || !u){ done(); return; }
    const [x0, y0] = skHexPos(u.c, u.r), [tx, ty] = skHexPos(tc, tr), dx = (tx - x0) * .28, dy = (ty - y0) * .28;
    const t0 = performance.now(), dur = 220;
    const step = now => {
      const p = Math.min(1, (now - t0) / dur), k = Math.sin(p * Math.PI);
      el.setAttribute('transform', `translate(${(x0 + dx * k).toFixed(1)} ${(y0 + dy * k).toFixed(1)})`);
      if (p < 1) requestAnimationFrame(step); else done();
    };
    requestAnimationFrame(step);
  }

  // Visual-novel troop action overlay: each troop has its own character, line, and question below
  function skActionScene(sel, kind, target){
    if (!SK || SK.over || sel.acted || SK.anim || SK.busy) return;
    const actionLabel = kind === 'brace' ? 'Hold the line (Brace)' : kind === 'heal' ? `Tend ${target.name}` : `Strike ${target.name}`;
    const fmt = (sel.minR || sel.splash) ? 'pick' : ['pick', 'tf', 'pick', 'spot'][Math.floor(Math.random() * 4)];
    const base = TROOPS.find(x => x.who === sel.who) || sel;
    const ov = document.createElement('div'); ov.className = 'kg3-vnov';
    ov.innerHTML = `<div class="kg-scene kg-vn kg-vnsite">${vnScene('barracks')}
      <img class="kg-vnchar kg-enter" src="${troopArt(base)}" alt="${esc2(sel.who || sel.name)}">
      <div class="kg-hall"><div class="kg-pet kg-vnbox kg3-vnbox">
        <div class="kg-vnname"><b>${esc2(sel.who || sel.name)}</b><small>${esc2(sel.name)} · ${esc2(actionLabel)}</small></div>
        <div class="kg-vnscroll">
          <p class="kg-frame">${sel.line || '“Ready on your command, Your Majesty!”'}</p>
          <div id="kg3ActQ"></div>
        </div>
      </div></div></div>`;
    S().appendChild(ov);
    const host = ov.querySelector('#kg3ActQ'), chImg = ov.querySelector('.kg-vnchar');
    const mine = SK.isRaid && target && target.side === 'foe' && target.q; if (mine) target.q = null;      // in a raid each enemy squad carries one of your past mistakes, asked the first time you strike it
    askFmt(host, fmt, SK.base || SK.L, res => {
      chImg.classList.remove('kg-enter'); chImg.src = troopArt(base, res.ok ? 'pleased' : 'displeased');
      sel.acted = true; SK.asked = (SK.asked || 0) + 1; if (res.ok) SK.right = (SK.right || 0) + 1;
      let msg;
      if (res.ok){
        if (kind === 'brace'){
          sel.braced = true;
          msg = `<b>${esc2(sel.who || sel.name)} braces!</b> (−40% incoming damage until next turn.)`;
          SK.log.unshift(`${sel.name} braced.`);
        } else if (kind === 'heal'){
          const before = target.hp; target.hp = Math.min(target.maxHp, target.hp + sel.atk);
          SK.healed = target.hp - before; msg = `<b>Healed ${esc2(target.name)}!</b> (+${target.hp - before} HP.)`;
          SK.log.unshift(`${sel.name} healed ${target.name} (+${target.hp - before} HP).`);
        } else {
          sel.revealT = SK.turn;
          const {dmg, tags} = skStrike(sel, target);
          msg = `<b>${esc2(sel.name)} hits ${esc2(target.name)} for ${dmg} damage!</b>${target.hp === 0 ? ' (Defeated!)' : ''}`;
          SK.log.unshift(`${sel.name} hit ${target.name} for ${dmg} dmg!`); SK.lastHit = {dmg, tags};
          checkSkEnd();
        }
      } else {
        if (SK.isRaid) SK.foeBuff = 1.1;
        msg = `<b>The order falters!</b> ${esc2(sel.name)} misses their chance this turn.`;
        SK.log.unshift(`${sel.name}’s action faltered.`);
      }
      host.innerHTML = `<div class="kg-result ${res.ok ? 'good' : 'bad'}"><p>${msg}</p>${res.fb || ''}<div class="kg-btns"><button class="kg-go" id="kg3ActDone">Back to the field</button></div></div>`;
      host.querySelector('#kg3ActDone').onclick = () => {
        ov.remove(); if (!KG.V || KG.V.screen !== 'skirmish') return; drawSkirmish();
        if (res.ok){
          if (kind === 'brace') animPop(sel.c, sel.r, '🛡 Braced!', '#93c5fd');
          else if (kind === 'heal') animLunge(sel.k, target.c, target.r, () => animPop(target.c, target.r, `+${SK.healed}`, '#4ade80'));
          else animLunge(sel.k, target.c, target.r, () => { const lh = SK.lastHit || {dmg: 0, tags: []}; animPop(target.c, target.r, lh.dmg ? `−${lh.dmg}` : 'Hit!', '#f87171'); lh.tags.forEach((t, i) => animPop(target.c, target.r, t[0], t[1], 16 + i * 15, 200 + i * 160)); });
        }
      };
    }, mine ? (typeof gmShuffleQ === 'function' ? gmShuffleQ(mine) : mine) : null);
  }

  function onSkUnit(id){
    if (!SK || SK.over || SK.busy || SK.anim) return;
    const u = SK.units.find(x => x.k === id && x.hp > 0); if (!u) return;
    if (SK.activeUtil === 'salve' && u.side === 'ally'){
      SK.utils.salve--; K().utils.salve = Math.max(0, K().utils.salve - 1); SK.activeUtil = null;
      u.hp = Math.min(u.maxHp, u.hp + 12); SK.log.unshift(`Healing Salve healed ${u.name} (+12 HP).`); KG.save(); drawSkirmish(); animUtil('salve', u.c, u.r); animPop(u.c, u.r, '+12', '#86efac', 18, 350); return;
    }
    if (SK.activeUtil === 'firepot' && u.side === 'foe'){
      SK.utils.firepot--; K().utils.firepot = Math.max(0, K().utils.firepot - 1); SK.activeUtil = null; const burned = [];
      SK.units.filter(f => f.side === 'foe' && f.hp > 0 && hexDist(u.c, u.r, f.c, f.r) <= 1).forEach(f => {
        f.hp = Math.max(0, f.hp - 10); SK.log.unshift(`Fire Pot burned ${f.name} for 10 dmg!`); burned.push(f);
      });
      KG.save(); checkSkEnd(); drawSkirmish(); animUtil('firepot', u.c, u.r); burned.forEach(f => animPop(f.c, f.r, '−10 🔥', '#fb923c', 0, 420)); return;
    }
    const sel = SK.units.find(x => x.k === SK.sel && x.hp > 0);
    if (sel && sel.k !== u.k && !sel.acted){
      const d = hexDist(sel.c, sel.r, u.c, u.r), mr = skRange(sel, SK);
      if (d <= mr && d >= (sel.minR || 1)){
        if (sel.heal && u.side === 'ally' && u.hp < u.maxHp){ skActionScene(sel, 'heal', u); return; }
        if (!sel.heal && u.side === 'foe'){ skActionScene(sel, 'atk', u); return; }
      }
    }
    if (u.side === 'ally'){ SK.sel = u.k; drawSkirmish(); }
  }

  function onSkHex(c, r){
    if (!SK || SK.over || SK.busy || SK.anim) return;
    const occ = SK.units.find(u => u.hp > 0 && u.c === c && u.r === r);
    if (occ && occ.side === 'foe' && !skSeen(occ, SK)){ occ.amb = 1; occ.revealT = SK.turn; SK.log.unshift('Ambush! A squad was hiding in the forest there.'); drawSkirmish(); animPop(c, r, '👁 Ambush!', '#fde047'); return; }
    if (occ) return onSkUnit(occ.k);
    const tk = SK.map[r][c], bar = SK.barricades.some(b => b.c === c && b.r === r);
    if (SK.activeUtil === 'barricade' && !bar && (tk === 'plains' || tk === 'ford')){
      SK.utils.barricade--; K().utils.barricade = Math.max(0, K().utils.barricade - 1); SK.activeUtil = null;
      SK.barricades.push({c, r}); SK.log.unshift('Placed Field Barricade.'); KG.save(); drawSkirmish(); return;
    }
    const sel = SK.units.find(x => x.k === SK.sel && x.hp > 0);
    if (!sel || sel.side !== 'ally'){ return; }
    if (sel.moved){ SK.log.unshift(`${sel.name} already moved this turn.`); drawSkirmish(); return; }
    if (skBlocked(tk) || bar) return;
    if (skWalk(SK.map, SK.COLS, SK.ROWS, sel.c, sel.r, sel, skMove(sel, SK)).has(c + ',' + r)){
      const c0 = sel.c, r0 = sel.r;
      sel.moved = true; sel.went = hexDist(c0, r0, c, r); sel.c = c; sel.r = r;
      animGlide(sel.k, c0, r0, c, r, () => drawSkirmish());
    }
    else { SK.log.unshift(`${sel.name} ${hexDist(sel.c, sel.r, c, r) > skMove(sel, SK) ? 'can’t march that far in one turn' : /river|lake/.test(SK.map[r][c]) ? 'can’t cross the water there' : 'can’t find a way through to there'}.`); drawSkirmish(); }
  }

  function endSkTurn(){
    if (!SK || SK.over || SK.anim || SK.busy) return;
    const me = SK, here = () => SK === me && KG.V && KG.V.screen === 'skirmish'; SK.busy = 1; SK.activeUtil = null; S().classList.add('kg3-foeturn');
    SK.units.forEach(u => { if (u.side === 'foe') u.went = 0; });
    const foes = SK.units.filter(u => u.side === 'foe' && u.hp > 0);
    let idx = 0;
    const stepFoe = () => {
      if (!here()){ S().classList.remove('kg3-foeturn'); return; }
      if (SK.over || idx >= foes.length){
        SK.busy = 0; S().classList.remove('kg3-foeturn'); if (SK.over) return drawSkirmish();
        SK.turn++; SK.foeBuff = 1; SK.allyBuff = 1;
        SK.units.forEach(u => { if (u.side === 'ally'){ u.moved = false; u.acted = false; u.braced = false; u.went = 0; } });
        checkSkEnd(); drawSkirmish(); return;
      }
      const f = foes[idx++]; if (f.hp <= 0) return stepFoe();
      const allA = SK.units.filter(a => a.side === 'ally' && a.hp > 0), seenA = allA.filter(a => skSeen(a, SK)), poolA = seenA.length ? seenA : allA;
      const tgt = poolA.sort((a, b) => hexDist(f.c, f.r, a.c, a.r) - hexDist(f.c, f.r, b.c, b.r))[0];
      if (!tgt) return stepFoe();
      let d = hexDist(f.c, f.r, tgt.c, tgt.r), movedFrom = null; const hid = !skSeen(f, SK);
      if (d > skRange(f, SK) || !skSeen(tgt, SK) && d > 1){      // in reach but out of sight: come closer and look
        const reachF = skWalk(SK.map, SK.COLS, SK.ROWS, f.c, f.r, f, skMove(f, SK)), toT = skWalk(SK.map, SK.COLS, SK.ROWS, tgt.c, tgt.r, null, 99);
        let best = null, bd = toT.has(f.c + ',' + f.r) ? toT.get(f.c + ',' + f.r) : 99;
        reachF.forEach((cost, k) => {
          const [c, r] = k.split(',').map(Number);
          if (SK.barricades.some(b => b.c === c && b.r === r) || SK.units.some(u => u.hp > 0 && u.c === c && u.r === r)) return;
          const nd = toT.has(k) ? toT.get(k) : 99; if (nd < bd){ bd = nd; best = {c, r}; }
        });
        if (best){ movedFrom = [f.c, f.r]; f.went = hexDist(f.c, f.r, best.c, best.r); f.c = best.c; f.r = best.r; d = hexDist(f.c, f.r, tgt.c, tgt.r); }
      }
      const afterMove = () => {
        if (!here()) return stepFoe();
        if (d <= skRange(f, SK) && d >= (f.minR || 1) && skSeen(tgt, SK)){
          f.revealT = SK.turn + 1;
          const {dmg, tags} = skStrike(f, tgt);
          SK.log.unshift(`F|${f.name} hit ${tgt.name} for ${dmg} dmg!`);
          const hc = tgt.c, hr = tgt.r; animLunge(f.k, hc, hr, () => {
            if (!here()) return stepFoe(); drawSkirmish(); if (tgt.hp <= 0) checkSkEnd();
            animPop(tgt.c, tgt.r, `−${dmg}`, '#f87171'); tags.forEach((t, i) => animPop(tgt.c, tgt.r, t[0], t[1], 16 + i * 15, 200 + i * 160));
            setTimeout(stepFoe, 240);
          });
        } else {
          drawSkirmish();
          setTimeout(stepFoe, 140);
        }
      };
      const go = () => { if (movedFrom) animGlide(f.k, movedFrom[0], movedFrom[1], f.c, f.r, afterMove); else afterMove(); };
      if (hid && (skSeen(f, SK) || d <= skRange(f, SK) && skSeen(tgt, SK))){
        const to = [f.c, f.r]; if (movedFrom){ f.c = movedFrom[0]; f.r = movedFrom[1]; }
        f.amb = 1; f.revealT = SK.turn + 1; SK.log.unshift(`F|Ambush! ${f.name} broke cover from the trees.`); drawSkirmish(); animPop(f.c, f.r, '👁 Ambush!', '#fde047');
        SK.anim = true; setTimeout(() => { if (!here()) return stepFoe(); SK.anim = false; f.c = to[0]; f.r = to[1]; go(); }, 620);
      } else go();
    };
    stepFoe();
  }

  // walking away from a raid or a war loses it; a drill can be left at any time
  const inFight = () => SK && !SK.over && KG.V && KG.V.screen === 'skirmish' && (SK.war || SK.isRaid);
  function quitAsk(leave){
    if (S().querySelector('.kg-modal')) return;
    const cost = SK.war ? (SK.war.kind === 'take' ? 'You lose 5% Favor, and the Grain is already eaten.' : `You lose 5% Favor, and ${SK.L.name}’s Hold slips by 10%.`) : `The raiders reach ${SK.L.name}, and they burn or steal what they can.`;
    S().insertAdjacentHTML('beforeend', `<div class="kg-modal" role="dialog" aria-label="Retreat"><div class="kg-mcard">${KG.face('Aldric', 56)}<small class="kg-kick">Retreat</small><h2>Leave the field?</h2>
      <p>${leave ? 'A battle can’t be saved halfway, so leaving now counts as a retreat. ' : ''}Retreating counts as a defeat. ${esc2(cost)}</p>
      <div class="kg-mbtns"><button class="kg-btn" data-q="1">${leave ? 'Retreat and leave' : 'Sound the retreat'}</button><button class="kg-go" data-q="0">Keep fighting</button></div></div></div>`);
    const m = S().querySelector('.kg-modal:last-child'); m.querySelectorAll('[data-q]').forEach(x => x.onclick = e => { e.stopPropagation(); m.remove(); if (x.dataset.q === '0' || !SK || SK.over) return;
      SK.fled = 1; const vn = S().querySelector('.kg3-vnov'); if (vn) vn.remove(); finishSk(false, leave); const g = guideById(GMR.gid); if (leave === 'title') gtFade(() => gmStart(g, 'kingdom', false, true)); else if (leave) gtFade(() => gmEnd()); else drawSkirmish(); });
    m.querySelector('.kg-go').focus({preventScroll: true});
  }
  // leaving from the pause menu in the middle of a raid or a war is a retreat too
  KG.inFight = () => !!inFight();
  document.addEventListener('click', e => { const l = e.target.closest && e.target.closest('#gtPause [data-gt=leave], #gtPause [data-gt=title]'); if (l && S() && inFight()){ e.preventDefault(); e.stopPropagation(); const k = l.dataset.gt; gtResume(); quitAsk(k); } }, true);
  function checkSkEnd(){
    if (!SK || SK.over) return;
    const foes = SK.units.some(u => u.side === 'foe' && u.hp > 0), allies = SK.units.some(u => u.side === 'ally' && u.hp > 0);
    if (foes && allies) return;
    finishSk(!foes);
  }
  function finishSk(won, silent){
    SK.over = true; K().fight = null; KG.save(); const end = {won, line: '', got: []};
    if (SK.war) Object.assign(end, KG.warEnd(won, SK));
    else if (!SK.isRaid) end.line = won ? 'The drill is won. Drills are practice, so there is nothing to collect.' : 'Your squads fell back. It was only a drill, so nothing is lost.';
    else if (won){
      if (K().raid && K().raid.lid === SK.L.id) K().raid = null;
      K().gold += 30; K().lore += 8; const hd = KG.holdUp ? KG.holdUp(SK.L, 15) : ''; KG.save();
      end.line = `The raiders are beaten back from ${SK.L.name}.` + (hd ? ` ${hd}.` : ''); end.got = ['+30 Gold', '+8 Lore'];
    } else { end.line = 'The raiders broke through.'; if (K().raid && K().raid.lid === SK.L.id && KG.burn){ end.line += ' ' + KG.burn(SK.L); K().raid = null; KG.save(); } }
    SK.log.unshift([won ? 'Victory!' : 'Defeat!', end.line, end.got.join(', ')].filter(Boolean).join(' '));
    // the result opens over the field, once the last question has been read and closed and the last blow has landed
    const mine = SK, wait = n => setTimeout(() => { if (SK !== mine || !KG.V || KG.V.screen !== 'skirmish') return; if (S().querySelector('.kg3-vnov')) return wait(1); if (n) return wait(0); endPop(end); }, n ? 250 : 800); if (!silent) wait(1);
  }
  // won or lost: what came of it, who is still standing on both sides, and how the orders went
  function endPop(end){
    if (S().querySelector('.kg3-end')) return;
    const side = s => SK.units.filter(u => u.side === s).map(u => `<span class="${u.hp > 0 ? '' : 'out'}"><img src="${KG.ART('troops/' + u.id + '-squad')}" alt=""><small>${esc2(u.name)}</small>${u.hp > 0 ? `<i><u style="width:${Math.round(100 * u.hp / u.maxHp)}%"></u></i>` : '<em>Fallen</em>'}</span>`).join('');
    const up = s => SK.units.filter(u => u.side === s && u.hp > 0).length, all = s => SK.units.filter(u => u.side === s).length, A = SK.asked || 0;
    const what = SK.war ? SK.war.title : SK.isRaid ? 'Raid' : 'Skirmish drill';
    const btns = SK.war ? `<button class="kg-go" data-end="next">Hear what ${esc2(end.who)} has to say</button>`
      : `${SK.isRaid ? '' : `<button class="kg-btn" data-kg="skirmish" data-l="${SK.li}">Drill again</button>`}<button class="kg-go" data-kg="pv" data-l="${SK.li}">Return to ${esc2(SK.L.name)}</button>`;
    S().insertAdjacentHTML('beforeend', `<div class="kg-modal kg3-end ${end.won ? 'won' : 'lost'}" role="dialog" aria-label="${end.won ? 'Victory' : 'Defeat'}"><div class="kg-mcard">
      <div class="kg3-endb"><b>${end.won ? 'Victory' : 'Defeat'}</b></div><small class="kg-kick">${esc2(what)} · ${esc2(SK.L.name)}</small>
      <p class="kg3-endl">${esc2(end.line)}</p>${end.got.length ? `<div class="kg3-got">${end.got.map(g => `<span class="${g[0] === '−' ? 'bad' : ''}">${esc2(g)}</span>`).join('')}</div>` : ''}
      <div class="kg3-sides"><section><small class="kg-kick">Your squads · ${up('ally')} of ${all('ally')} standing</small><div>${side('ally')}</div></section><section><small class="kg-kick">Enemy squads · ${up('foe')} of ${all('foe')} standing</small><div>${side('foe')}</div></section></div>
      <p class="kg3-tally"><span><b>${SK.turn}</b> turn${SK.turn === 1 ? '' : 's'}</span>${A ? `<span><b>${SK.right || 0} of ${A}</b> orders answered right</span>` : ''}</p>
      <div class="kg-mbtns">${btns}</div></div></div>`);
    const p = S().querySelector('.kg3-end'), nx = p.querySelector('[data-end]'); if (nx) nx.onclick = () => { p.remove(); end.next(); };
    if (KG.fx) KG.fx(end.won ? 'fanfare' : 'toll');
  }


  KG.skirmish = startSkirmish; KG.askFmt = askFmt; KG.lineN = () => formNow().filter(Boolean).length; KG.troopName = id => (TROOPS.find(T => T.id === id) || {name: id}).name;

  /* ---- Actions router ---- */
  KG.on.act.push((a, b) => {
    const V = KG.V || {}, li = b.dataset.l != null ? +b.dataset.l : V.sel;
    if (a === 'open3'){ const s = b.dataset.s; if (s === 'research') openResearch(li); else if (s === 'armory') openArmory(li); else if (s === 'barracks') openBarracks(li); }
    else if (a === 'devRes'){ K().gold += 500; K().stone += 200; K().grain += 200; K().lore += 150; KG.save(); if (KG.V && KG.V.screen === 'prov' && KG.drawProv) KG.drawProv(); else if (KG.V && KG.V.screen === 'research') openResearch(li); else if (KG.V && KG.V.screen === 'armory') openArmory(li); else if (KG.V && KG.V.screen === 'barracks') openBarracks(li); else KG.mapScreen(li); }
    else if (a === 'devUnl'){ TECHS.forEach(t => K().tech[t.id] = 1); Object.keys(UTILS).forEach(k => K().utils[k] = Math.max(3, K().utils[k] || 0)); K().eqUtils = ['barricade', 'firepot', 'salve']; K().lineup = ['shieldbearers', 'spearmen', 'archers', 'knights', 'friars', 'ballista']; K().form = null; KG.save(); if (KG.V && KG.V.screen === 'research') openResearch(li); else if (KG.V && KG.V.screen === 'armory') openArmory(li); else if (KG.V && KG.V.screen === 'barracks') openBarracks(li); else KG.mapScreen(li); }
    else if (a === 'devAlg'){ const L = K().lands[li]; if (L){ K().alg = K().alg || {}; K().alg[L.id] = Math.min(100, (K().alg[L.id] || 0) + 25); KG.save(); if (KG.V && KG.V.screen === 'prov' && KG.drawProv) KG.drawProv(); else KG.mapScreen(li); } }
    else if (a === 'devBuild'){ const L = K().lands[li], P = L && KG.prov(L); if (P && P.proj){ if (P.proj.b) P.t[P.proj.t] = {b: P.proj.b, lv: P.proj.lv || 1}; else P.t[P.proj.t] = {imp: P.proj.imp, lv: P.proj.lv}; P.proj = null; KG.save(); if (KG.V && KG.V.screen === 'prov' && KG.drawProv) KG.drawProv(); else KG.openProvince(li); } }
    else if (a === 'devRaid'){ const L = K().lands[li]; if (L && KG.claimed(L)){ K().raid = {lid: L.id, due: KG.turn ? KG.turn() : null}; KG.save(); startSkirmish(li, true); } }
    else if (a === 'devEv'){ const ps = KG.provinces(); if (ps.length){ const L = KG.claimed(K().lands[li]) ? K().lands[li] : ps[0], kinds = KG.evKinds || ['merchant', 'wedding', 'comet', 'plague'], kind = kinds[Math.floor(Math.random() * kinds.length)]; K().ev = {kind, lid: L.id, offer: Math.floor(Math.random() * 4), lost: 2}; KG.save(); KG.mapScreen(K().lands.indexOf(L)); } }
    else if (a === 'devBigSk'){ startSkirmish(li, false, [25, 19]); }
    else if (a === 'studyLore') studyLore(li);
    else if (a === 'tech'){ const t = TECHS.find(x => x.id === b.dataset.id); if (t && !K().tech[t.id] && t.req.every(p => K().tech[p]) && K().lore >= t.cost){ K().lore -= t.cost; K().tech[t.id] = 1; KG.save(); openResearch(li); } }
    else if (a === 'craft'){ const k = b.dataset.k, U = UTILS[k], lv = Math.max(1, KG.bldLv(K().lands[li], 'armory')), disc = [1, 1, .85, .7][lv] * smithyDisc(), g = Math.round(U.cost[0] * disc), s = Math.round(U.cost[1] * disc); if (K().gold >= g && K().stone >= s){ K().gold -= g; K().stone -= s; K().utils[k] = (K().utils[k] || 0) + 1; KG.save(); openArmory(li); } }
    else if (a === 'eqUtil'){ const k = b.dataset.k, eq = K().eqUtils; if (eq.includes(k)) K().eqUtils = eq.filter(x => x !== k); else if (eq.length < maxUtilSlots()) eq.push(k); KG.save(); openArmory(li); }
    else if (a && a.startsWith('lu')) luAct(a, b);
    else if (a === 'drill') runDrill(li, b.dataset.id);
    else if (a === 'raiseSq') trainSquad(li, b.dataset.id);
    else if (a === 'skirmish') startSkirmish(li, !!b.dataset.raid);
    else if (a === 'skBrace'){ const sel = SK && SK.units.find(u => u.k === SK.sel && u.hp > 0); if (sel && !sel.acted) skActionScene(sel, 'brace', sel); }
    else if (a === 'skEnd') endSkTurn();
    else if (a === 'skQuit'){ if (inFight()) quitAsk(); else if (SK) KG.openProvince(SK.li); }
    else if (a === 'skZoom'){ if (!SK) return; const z = +b.dataset.z; if (!z){ SK.cam = {x: 0, y: 0, z: 1, auto: 1}; } else {
        const cm = SK.cam, nz = Math.max(1, Math.min(3.6, cm.z * z)), el = S().querySelector('#kg3Hex'), r = el && el.getBoundingClientRect();
        if (r && r.width){ const W2 = SK.svgW, H2 = SK.svgH, per = Math.min(r.width / W2, r.height / H2), cx = r.width / per / 2 - (r.width / per - W2) / 2 * 0, cy = r.height / per / 2;
          const vx0 = r.width / per > W2 ? -(r.width / per - W2) / 2 : 0, vy0 = r.height / per > H2 ? -(r.height / per - H2) / 2 : 0, px = vx0 + r.width / per / 2, py = vy0 + r.height / per / 2;
          cm.x = px - (px - cm.x) * (nz / cm.z); cm.y = py - (py - cm.y) * (nz / cm.z); }
        cm.z = nz; } drawSkirmish(); }
    else if (a === 'skUtil'){ const k = b.dataset.k; if (!SK || SK.over || SK.busy || !SK.utils[k] || k === 'horn' && SK.allyBuff > 1) return; if (k === 'horn'){ SK.utils.horn--; K().utils.horn = Math.max(0, K().utils.horn - 1); SK.allyBuff = 1.25; SK.log.unshift('War Horn! +25% ally dmg this turn.'); KG.save(); drawSkirmish(); SK.units.filter(x => x.side === 'ally' && x.hp > 0).forEach((x, i) => { animUtil('horn', x.c, x.r, i * 90); }); } else { SK.activeUtil = SK.activeUtil === k ? null : k; drawSkirmish(); } }
  });
})();
