/* ---------- Dungeon run: a roguelike delve ----------
   Pick a hero at the delvers' camp and go down floor by floor, room by room. Each floor is a grid of rooms in the dark:
   fights, elites, traps, chests, campfires and the stairs down, with a boss every fifth floor. Combat is answering:
   each turn you have energy and your class's abilities, and every ability asks a question in its own format (quick
   true-or-false, a normal question, or a harder match / order / build); right lands it, fast is a critical hit, wrong
   misses. Foes show what they'll do next. Each class builds its own resource from how you answer. Normal fights give
   gold, experience and sometimes a stat or an item; elites and bosses give a boon. Gear goes in nine slots. The run is
   saved per guide, so you can stop and pick it up again. (Part 1 of 3: relics, curses and more rooms come next, then
   haunted rooms and the Delvers' Guild.) */

const DN_RAR = ['common', 'uncommon', 'rare', 'epic', 'legendary'];
const DN_RAR_C = {common: '#c8ccd4', uncommon: '#5ab04a', rare: '#3f8ae0', epic: '#a855f7', legendary: '#f59e0b'};
const DN_STAT = {might: 'Might', guard: 'Guard', vit: 'Health', crit: 'Crit', speed: 'Speed', luck: 'Luck', focus: 'Focus', insight: 'Insight'};
const DN_STAT_D = {might: '+1 damage per hit', guard: '+1 block when you guard', vit: '+1 max health', crit: '% chance any right answer crits', speed: 's longer to answer fast', luck: 'better loot and gold', focus: '+1 to your class resource cap', insight: 'now and then rules out a wrong choice'};

// the classes: colours for the art, health, their resource, starting abilities and the ones they can learn
const DN_CLS = {
  warrior: {n: 'Warrior', col: '#8a3a2a', trim: '#c9a24a', leg: '#4a3a2a', hp: 42, res: 'Rage', max: 10, line: 'Sword and shield. Gets angrier with every hit.',
    start: ['strike', 'iron', 'cleave', 'rampage'], learn: ['bash', 'cry', 'whirl', 'stand']},
  paladin: {n: 'Paladin', col: '#d8d4cc', trim: '#e8b93a', leg: '#8a8a92', hp: 40, res: 'Holy power', max: 5, line: 'Holy warrior. Smites, shields and heals.',
    start: ['smite', 'hshield', 'lay', 'judge'], learn: ['conse', 'aegis', 'crusade', 'wrath']},
  rogue: {n: 'Rogue', col: '#3a3446', trim: '#a8322d', leg: '#2a2634', hp: 30, res: 'Combo', max: 5, line: 'Quick blades and poison. Chains answers into a finisher.',
    start: ['stab', 'pblade', 'vanish', 'evis'], learn: ['fan', 'shadow', 'garrote', 'backstab']},
  ranger: {n: 'Ranger', col: '#4a6a3a', trim: '#8a5a2a', leg: '#3a3a2a', hp: 32, res: 'Focus', max: 6, line: 'Bow, traps and a hawk that dives on quick answers.',
    start: ['aim', 'mark', 'multi', 'snare'], learn: ['volley', 'dive', 'pierce', 'camo']},
  wizard: {n: 'Wizard', col: '#3a4aa8', trim: '#e8b93a', robe: 1, hp: 26, res: 'Mana', max: 6, line: 'Fire, frost and arcane. Big spells, thin robes.',
    start: ['fireball', 'frost', 'missiles', 'meteor'], learn: ['mshield', 'chain', 'blizzard', 'ignite']},
  cleric: {n: 'Cleric', col: '#f4ead2', trim: '#c9a24a', robe: 1, hp: 34, res: 'Faith', max: 10, line: 'Healer of the party. Faith makes her smites hit harder.',
    start: ['csmite', 'heal', 'bless', 'sanct'], learn: ['nova', 'purify', 'light', 'ward']},
  druid: {n: 'Druid', col: '#5a7a3a', trim: '#8a5a2a', robe: 1, hp: 34, res: 'Form', max: 0, line: 'Shifts between bear, wolf and owl in the middle of a fight.',
    start: ['maul', 'hide', 'rend', 'pounce', 'moonfire', 'starfall'], learn: ['roar', 'frenzy', 'nwrath', 'regrow']},
  necro: {n: 'Necromancer', col: '#2a2234', trim: '#6affd0', robe: 1, hp: 28, res: 'Souls', max: 10, line: 'Raises the fallen to fight beside him.',
    start: ['drain', 'curse', 'raise', 'bone'], learn: ['boom', 'wither', 'army', 'siphon']},
  bard: {n: 'Bard', col: '#c9542a', trim: '#ffd34d', leg: '#3a4aa8', hp: 30, res: 'Tempo', max: 10, line: 'Plays faster the longer the streak runs. Every hit gets stronger.',
    start: ['discord', 'valor', 'lullaby', 'cresc'], learn: ['hymn', 'shatter', 'finale', 'mock']},
  monk: {n: 'Monk', col: '#d9822a', trim: '#8a3a1a', leg: '#d9822a', robe: 1, hp: 34, res: 'Chi', max: 5, line: 'Bare hands. Every quick answer chains another blow.',
    start: ['palm', 'kick', 'counter', 'medit'], learn: ['fists', 'pressure', 'sweep', 'peace']},
};
let GB_DN_AB = () => '';
const DN_CLS_ORDER = ['warrior', 'paladin', 'rogue', 'ranger', 'wizard', 'cleric', 'druid', 'necro', 'bard', 'monk'];

GB['dungeon-run'] = (() => {
  const KEY = 'fb.dun', ID = 'dungeon-run';
  let R, S, G, D, F;   // the run's game state, the stage, the guide, the saved run, the fight in progress
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), pick = a => a[Math.floor(Math.random() * a.length)];
  const loadAll = () => store.get(KEY, {}) || {};
  const save = () => { if (!G || !D) return; const all = loadAll(); all[G.id] = D; store.set(KEY, all); };
  const wipe = () => { const all = loadAll(); delete all[G.id]; store.set(KEY, all); };

  /* ---- abilities: what each does on a right answer. fmt is how it asks: tf quick, pick normal, match/order/build hard ----
     dmg (per hit), hits, tgt ('one' the foe you've picked, 'all', 'rand'), block, heal, st (statuses on the target),
     me (statuses on you), gain (resource), spend ('all' or a number, needs at least 1), per (damage per point spent),
     mana (wizard), souls (necromancer), summon (skeletons), form (druid: which form it belongs to) */
  const AB = {
    strike: {n: 'Strike', cost: 1, fmt: 'pick', dmg: 7}, iron: {n: 'Iron skin', cost: 1, fmt: 'tf', block: 8}, cleave: {n: 'Cleave', cost: 1, fmt: 'pick', dmg: 5, tgt: 'all'},
    rampage: {n: 'Rampage', cost: 2, fmt: 'match', dmg: 6, per: 3, spend: 'all'}, bash: {n: 'Shield bash', cost: 1, fmt: 'tf', dmg: 4, st: {stun: 1}},
    cry: {n: 'Battle cry', cost: 1, fmt: 'tf', me: {str: 2}, gain: 2}, whirl: {n: 'Whirlwind', cost: 2, fmt: 'order', dmg: 6, hits: 2, tgt: 'all'}, stand: {n: 'Last stand', cost: 2, fmt: 'build', block: 12, heal: 6},
    smite: {n: 'Smite', cost: 1, fmt: 'pick', dmg: 7}, hshield: {n: 'Holy shield', cost: 1, fmt: 'tf', block: 7}, lay: {n: 'Lay on hands', cost: 2, fmt: 'pick', heal: 8, healPer: 3, spend: 'all', opt: 1},
    judge: {n: 'Judgement', cost: 2, fmt: 'build', dmg: 5, per: 5, spend: 'all'}, conse: {n: 'Consecrate', cost: 2, fmt: 'match', dmg: 4, tgt: 'all', st: {exposed: 1}},
    aegis: {n: 'Divine aegis', cost: 2, fmt: 'pick', block: 15}, crusade: {n: 'Crusader strike', cost: 1, fmt: 'tf', dmg: 5, gain: 1}, wrath: {n: 'Avenging wrath', cost: 2, fmt: 'order', me: {str: 3}},
    stab: {n: 'Stab', cost: 1, fmt: 'tf', dmg: 5}, pblade: {n: 'Poisoned blade', cost: 1, fmt: 'pick', dmg: 3, st: {poison: 4}}, vanish: {n: 'Vanish', cost: 1, fmt: 'tf', me: {evade: 1}},
    evis: {n: 'Eviscerate', cost: 2, fmt: 'pick', dmg: 4, per: 4, spend: 'all'}, fan: {n: 'Fan of knives', cost: 2, fmt: 'match', dmg: 4, tgt: 'all', st: {bleed: 2}},
    shadow: {n: 'Shadowstep', cost: 1, fmt: 'tf', me: {sure: 1}, block: 3}, garrote: {n: 'Garrote', cost: 1, fmt: 'pick', dmg: 3, st: {bleed: 4}}, backstab: {n: 'Backstab', cost: 2, fmt: 'build', dmg: 16},
    aim: {n: 'Aimed shot', cost: 1, fmt: 'pick', dmg: 8}, mark: {n: 'Hunter’s mark', cost: 1, fmt: 'tf', st: {mark: 3}}, multi: {n: 'Multishot', cost: 2, fmt: 'match', dmg: 5, tgt: 'all'},
    snare: {n: 'Snare', cost: 1, fmt: 'pick', dmg: 2, st: {stun: 1}}, volley: {n: 'Volley', cost: 2, fmt: 'order', dmg: 3, hitsPer: 1, spend: 'all', tgt: 'rand'},
    dive: {n: 'Hawk dive', cost: 1, fmt: 'tf', dmg: 6}, pierce: {n: 'Piercing arrow', cost: 2, fmt: 'build', dmg: 13, st: {exposed: 2}}, camo: {n: 'Camouflage', cost: 1, fmt: 'tf', me: {evade: 1}, block: 4},
    fireball: {n: 'Fireball', cost: 1, mana: 2, fmt: 'pick', dmg: 8, st: {burn: 3}}, frost: {n: 'Frostbolt', cost: 1, mana: 1, fmt: 'tf', dmg: 5, st: {weak: 2}},
    missiles: {n: 'Arcane missiles', cost: 1, fmt: 'tf', dmg: 3, hits: 2, tgt: 'rand'}, meteor: {n: 'Meteor', cost: 2, mana: 4, fmt: 'build', dmg: 15, tgt: 'all'},
    mshield: {n: 'Mana shield', cost: 1, fmt: 'tf', block: 6, gain: 2}, chain: {n: 'Chain lightning', cost: 2, mana: 3, fmt: 'match', dmg: 7, tgt: 'all'},
    blizzard: {n: 'Blizzard', cost: 2, mana: 3, fmt: 'order', dmg: 5, tgt: 'all', st: {weak: 1}}, ignite: {n: 'Ignite', cost: 1, mana: 1, fmt: 'pick', st: {burn: 6}},
    csmite: {n: 'Smite', cost: 1, fmt: 'pick', dmg: 6, perKeep: .5}, heal: {n: 'Heal', cost: 1, fmt: 'tf', heal: 7}, bless: {n: 'Blessing', cost: 1, fmt: 'pick', me: {str: 2}},
    sanct: {n: 'Sanctuary', cost: 2, fmt: 'match', block: 12, heal: 4}, nova: {n: 'Holy nova', cost: 2, fmt: 'order', dmg: 5, tgt: 'all', heal: 5},
    purify: {n: 'Purify', cost: 1, fmt: 'tf', heal: 3, cleanse: 1}, light: {n: 'Divine light', cost: 2, fmt: 'build', heal: 15}, ward: {n: 'Ward', cost: 1, fmt: 'tf', block: 9},
    maul: {n: 'Maul', form: 'bear', cost: 1, fmt: 'pick', dmg: 6, block: 4}, hide: {n: 'Thick hide', form: 'bear', cost: 1, fmt: 'tf', block: 10},
    rend: {n: 'Rend', form: 'wolf', cost: 1, fmt: 'tf', dmg: 4, st: {bleed: 3}}, pounce: {n: 'Pounce', form: 'wolf', cost: 1, fmt: 'pick', dmg: 9},
    moonfire: {n: 'Moonfire', form: 'owl', cost: 1, fmt: 'pick', dmg: 6, st: {burn: 2}}, starfall: {n: 'Starfall', form: 'owl', cost: 2, fmt: 'match', dmg: 7, tgt: 'all'},
    roar: {n: 'Roar', form: 'bear', cost: 1, fmt: 'tf', tgt: 'all', st: {weak: 2}}, frenzy: {n: 'Frenzy', form: 'wolf', cost: 2, fmt: 'order', dmg: 4, hits: 3, tgt: 'rand'},
    nwrath: {n: 'Nature’s wrath', form: 'owl', cost: 2, fmt: 'build', dmg: 15}, regrow: {n: 'Regrowth', cost: 1, fmt: 'pick', heal: 8},
    drain: {n: 'Drain life', cost: 1, fmt: 'pick', dmg: 6, heal: 3}, curse: {n: 'Curse', cost: 1, fmt: 'tf', st: {weak: 2, poison: 3}},
    raise: {n: 'Raise skeleton', cost: 2, souls: 2, fmt: 'pick', summon: 1}, bone: {n: 'Bone spear', cost: 2, fmt: 'match', dmg: 10, perSkel: 2},
    boom: {n: 'Corpse explosion', cost: 1, souls: 3, fmt: 'pick', dmg: 8, tgt: 'all'}, wither: {n: 'Wither', cost: 1, fmt: 'tf', st: {poison: 5}},
    army: {n: 'Army of the dead', cost: 2, souls: 4, fmt: 'order', summon: 2}, siphon: {n: 'Soul siphon', cost: 2, fmt: 'build', dmg: 12, heal: 6},
    discord: {n: 'Discord', cost: 1, fmt: 'pick', dmg: 5, st: {weak: 1}}, valor: {n: 'Ballad of valor', cost: 1, fmt: 'tf', me: {str: 2}},
    lullaby: {n: 'Lullaby', cost: 1, fmt: 'pick', st: {stun: 1}, tgt: 'rand'}, cresc: {n: 'Crescendo', cost: 2, fmt: 'match', dmg: 4, perKeep: 2},
    hymn: {n: 'Rousing hymn', cost: 1, fmt: 'tf', heal: 5, me: {nrg: 1}}, shatter: {n: 'Shatter note', cost: 2, fmt: 'order', dmg: 6, tgt: 'all'},
    finale: {n: 'Grand finale', cost: 2, fmt: 'build', dmg: 5, per: 3, spend: 'all'}, mock: {n: 'Vicious mockery', cost: 1, fmt: 'tf', dmg: 3, st: {exposed: 2}},
    palm: {n: 'Palm strike', cost: 1, fmt: 'tf', dmg: 5}, kick: {n: 'Flying kick', cost: 1, fmt: 'pick', dmg: 8}, counter: {n: 'Counter stance', cost: 1, fmt: 'tf', block: 6, me: {thorns: 3}},
    medit: {n: 'Meditate', cost: 1, fmt: 'pick', heal: 6, gain: 2}, fists: {n: 'Hundred fists', cost: 2, fmt: 'match', dmg: 4, hitsPer: 1, spend: 'all', tgt: 'one'},
    pressure: {n: 'Pressure point', cost: 1, fmt: 'pick', dmg: 3, st: {exposed: 2}}, sweep: {n: 'Leg sweep', cost: 2, fmt: 'order', dmg: 5, tgt: 'all', st: {weak: 1}}, peace: {n: 'Inner peace', cost: 2, fmt: 'build', heal: 12, block: 6},
  };
  const FMTN = {tf: 'Quick', pick: 'Question', match: 'Match', order: 'Order', build: 'Build', spot: 'Spot'};

  /* ---- statuses ---- */
  const STN = {block: 'Block', str: 'Strength', weak: 'Weak', exposed: 'Exposed', poison: 'Poison', burn: 'Burn', bleed: 'Bleed', stun: 'Stunned', mark: 'Marked', evade: 'Evade', sure: 'Sure strike', thorns: 'Thorns', nrg: 'Energy'};
  const STC = {block: '#8fb8e8', str: '#ff8a5a', weak: '#9aa0aa', exposed: '#ffd34d', poison: '#6abf4a', burn: '#ff8a2a', bleed: '#e5383b', stun: '#c8a8ff', mark: '#ffb347', evade: '#a8e8ff', sure: '#ffe08a', thorns: '#c88a5a', nrg: '#ffe08a'};

  /* ---- the foes ---- */
  const FOE = {
    rat: {n: 'Sewer rat', body: 'rat', col: '#8a7a6a', hp: 10, mv: [['atk', 3], ['atk', 4], ['multi', 2, 2]]},
    bat: {n: 'Cave bat', body: 'bat', col: '#5a4a6a', col2: '#3a2a4a', hp: 8, mv: [['multi', 2, 2], ['atk', 3]]},
    slime: {n: 'Green slime', body: 'blob', col: '#6abf4a', hp: 16, mv: [['atk', 4], ['block', 5], ['poison', 2]]},
    skel: {n: 'Skeleton', kind: 'skel', wep: 'blade', hp: 15, mv: [['atk', 5], ['block', 5], ['atk', 4]]},
    goblin: {n: 'Goblin', kind: 'goblin', col: '#6a7a3a', skin: '#8ab04a', col2: '#4a3a2a', wep: 'blade', hp: 12, mv: [['atk', 4], ['multi', 2, 3]]},
    orc: {n: 'Orc brute', kind: 'orc', col: '#5a6a3a', skin: '#6a8a4a', col2: '#3a2a1a', wep: 'axe', hp: 26, mv: [['atk', 8], ['buff', 2], ['atk', 6]]},
    zombie: {n: 'Zombie', kind: 'zombie', col: '#4a5a6a', skin: '#8aa07a', col2: '#3a3a4a', hp: 24, mv: [['atk', 5], ['poison', 3], ['atk', 6]]},
    spider: {n: 'Giant spider', body: 'spider', col: '#4a3a4a', col2: '#2a2030', eye: '#ff5a4a', hp: 18, mv: [['poison', 3], ['atk', 5], ['multi', 2, 3]]},
    cult: {n: 'Dark cultist', kind: 'mage', robe: '#3a2a5a', hood: '#2a1e40', col: '#3a2a5a', skin: '#c8a888', wep: 'staff', hp: 18, mv: [['atk', 7], ['weak', 2], ['heal', 6]]},
    wraith: {n: 'Wraith', body: 'wraith', col: '#8a9ab8', eye: '#8affd0', hp: 20, mv: [['multi', 3, 2], ['weak', 1], ['atk', 6]]},
    ogre: {n: 'Ogre', kind: 'ogre', col: '#8a7a5a', skin: '#a89a6a', col2: '#4a3a2a', size: 1.25, wep: 'club', hp: 42, mv: [['atk', 12], ['block', 8], ['atk', 9]]},
    garg: {n: 'Gargoyle', kind: 'garg', col: '#6a6a72', skin: '#7a7a82', col2: '#4a4a52', wings: 1, horns: 1, hp: 32, mv: [['block', 10], ['atk', 9], ['multi', 4, 2]]},
    knight: {n: 'Shadow knight', kind: 'knight', col: '#2a2a3a', helm: '#3a3a4a', skin: '#2a2a3a', col2: '#1a1a2a', wep: 'blade', eye: '#ff5a4a', hp: 34, mv: [['atk', 10], ['block', 9], ['buff', 2]]},
    mino: {n: 'Minotaur', kind: 'mino', col: '#6a4a3a', skin: '#7a5a4a', col2: '#3a2a1a', horns: 1, size: 1.2, wep: 'axe', hp: 40, mv: [['atk', 11], ['multi', 5, 2], ['buff', 2]]},
    // elites
    chief: {n: 'Goblin warchief', kind: 'goblin', col: '#7a3a2a', skin: '#8ab04a', col2: '#4a3a2a', crown: 1, crownY: -120, size: 1.15, wep: 'axe', hp: 34, mv: [['atk', 7], ['multi', 3, 3], ['buff', 2]]},
    champ: {n: 'Skeleton champion', kind: 'skel', helm: '#8a8a92', size: 1.2, wep: 'blade', hp: 40, mv: [['atk', 9], ['block', 10], ['multi', 4, 2]]},
    queen: {n: 'Spider queen', body: 'spider', col: '#5a2a4a', col2: '#3a1a30', eye: '#ffd34d', size: 1.3, crown: 1, crownY: -44, hp: 38, mv: [['poison', 4], ['multi', 3, 3], ['atk', 8]]},
    warlord: {n: 'Orc warlord', kind: 'orc', col: '#3a4a2a', skin: '#6a8a4a', col2: '#2a2a1a', crown: 1, size: 1.25, wep: 'axe', hp: 50, mv: [['atk', 12], ['buff', 3], ['block', 8]]},
    banshee: {n: 'Banshee', body: 'wraith', col: '#c8d4ec', eye: '#ff8aff', size: 1.15, hp: 36, mv: [['weak', 2], ['multi', 4, 3], ['atk', 8]]},
    // bosses
    ratking: {n: 'The Rat King', body: 'rat', col: '#6a5a4a', crown: 1, crownY: -44, size: 1.9, hp: 72, boss: 1, mv: [['multi', 3, 4], ['atk', 10], ['buff', 2], ['block', 10]]},
    warden: {n: 'The Bone Warden', kind: 'skel', crown: 1, size: 1.55, wep: 'axe', hp: 110, boss: 1, mv: [['atk', 14], ['block', 14], ['multi', 6, 3], ['buff', 3]]},
    matriarch: {n: 'The Spider Matriarch', body: 'spider', col: '#2a2a3a', col2: '#14141e', eye: '#ff3a3a', crown: 1, crownY: -44, size: 1.8, hp: 140, boss: 1, mv: [['poison', 6], ['multi', 5, 3], ['atk', 14]]},
    lich: {n: 'The Lich', kind: 'lich', robe: '#2a1e40', crown: 1, wep: 'staff', orb: '#6affd0', size: 1.45, hp: 170, boss: 1, mv: [['atk', 16], ['weak', 3], ['heal', 15], ['multi', 6, 3]]},
    dragon: {n: 'The Ashen Dragon', body: 'dragon', col: '#a8322d', col2: '#6a1a18', eye: '#ffe08a', size: 1.35, hp: 220, boss: 1, mv: [['atk', 20], ['multi', 7, 3], ['burn', 6], ['block', 15]]},
  };
  const TIER = [['rat', 'bat', 'slime', 'skel', 'goblin'], ['orc', 'zombie', 'spider', 'cult', 'wraith', 'skel', 'goblin'], ['ogre', 'garg', 'knight', 'mino', 'orc', 'wraith', 'cult']];
  const ELITES = [['chief', 'champ'], ['queen', 'banshee', 'champ'], ['warlord', 'banshee', 'queen']];
  const BOSSES = ['ratking', 'warden', 'matriarch', 'lich', 'dragon'];
  const tierOf = fl => fl <= 3 ? 0 : fl <= 6 ? 1 : 2;
  const scaleHp = (hp, fl) => Math.round(hp * (1 + .13 * (fl - 1)));
  const scaleDmg = (n, fl) => n + Math.floor((fl - 1) / 2);

  /* ---- boons (elites and bosses only) and gear effects ---- */
  const BOON = {
    ember: {n: 'Ember edge', d: 'Your critical hits burn for 3.', r: 0}, second: {n: 'Second wind', d: 'Guarding also heals 2.', r: 0},
    iron: {n: 'Iron will', d: 'Start each fight with 8 block.', r: 0}, quick: {n: 'Quickened', d: '+1 energy on your first turn of each fight.', r: 0},
    vamp: {n: 'Vampiric', d: 'Heal 1 for every right answer.', r: 1}, thorns: {n: 'Thorned', d: 'When a foe hits you, it takes 2 back.', r: 0},
    momentum: {n: 'Momentum', d: 'Three right answers in a row: +1 energy (once a turn).', r: 1}, keen: {n: 'Keen eye', d: '+10% critical chance.', r: 0},
    patience: {n: 'Patience', d: 'You have 3 seconds longer to answer fast.', r: 0}, gilded: {n: 'Gilded', d: '+50% gold.', r: 0},
    scholar: {n: 'Scholar’s luck', d: '+2 Insight.', r: 0}, steady: {n: 'Steady hands', d: 'Your first wrong answer each fight still lands at half strength.', r: 1},
    execute: {n: 'Executioner', d: 'Your hits deal 50% more to foes under a third of their health.', r: 1}, opening: {n: 'Opening move', d: 'The first ability you use each fight costs no energy.', r: 1},
    fortify: {n: 'Fortify', d: 'Block you don’t use carries over to your next turn (up to 10).', r: 1}, venom: {n: 'Venom', d: 'Every hit you land also poisons 1.', r: 1},
    blood: {n: 'Bloodlust', d: 'Each foe you defeat heals you 4.', r: 0}, overflow: {n: 'Overflow', d: 'Energy you don’t use at the end of a turn becomes 3 block each.', r: 2},
    giant: {n: 'Giant’s blood', d: '+15 max health.', r: 1}, echo: {n: 'Echo', d: 'Your fast answers deal 2 extra damage per hit.', r: 2},
    // one or two for each class
    w_unbreak: {n: 'Unbreakable', d: 'Each point of Rage also gives 1 block at the start of your turn.', r: 2, cls: 'warrior'},
    p_zeal: {n: 'Zealot', d: 'Holy power cap +3, and Smite deals 1 more per Holy power.', r: 1, cls: 'paladin'},
    r_twin: {n: 'Twin blades', d: 'Stab hits twice.', r: 1, cls: 'rogue'}, g_falcon: {n: 'Falconer', d: 'Your hawk dives on every right answer, not only fast ones.', r: 2, cls: 'ranger'},
    z_pyro: {n: 'Pyromancer', d: 'Burn deals double damage.', r: 1, cls: 'wizard'}, c_martyr: {n: 'Martyr', d: 'Your heals also hurt a random foe for the same amount.', r: 2, cls: 'cleric'},
    d_primal: {n: 'Primal', d: 'Shifting form gives you 5 block.', r: 0, cls: 'druid'}, n_legion: {n: 'Bone legion', d: 'Your skeletons hit 3 harder.', r: 1, cls: 'necro'},
    b_encore: {n: 'Encore', d: 'A wrong answer only halves your Tempo instead of ending it.', r: 1, cls: 'bard'}, m_flow: {n: 'Flowing', d: 'Your chain hits deal 3 more.', r: 1, cls: 'monk'},
  };
  const FX = {
    burncrit: 'Critical hits burn for 3', firstcrit: 'Your first hit each fight is critical', fastheal: 'Heal 2 on every fast answer',
    startblock: 'Start each fight with 6 block', gold: '+30% gold', thorns: 'When hit, deal 2 back', leech: 'Heal 1 for each hit you land',
    nrg1: '+1 energy on your first turn', venom: 'Your hits also poison 1', xp: '+25% experience', execute: '+50% damage to foes under a third of their health',
  };

  /* ---- gear ---- */
  const SLOTS = ['weapon', 'off', 'helm', 'armor', 'boots', 'ring1', 'ring2', 'amulet', 'trinket'];
  const SLOTN = {weapon: 'Weapon', off: 'Off-hand', helm: 'Helm', armor: 'Armor', boots: 'Boots', ring1: 'Ring', ring2: 'Ring', amulet: 'Amulet', trinket: 'Trinket'};
  const WEP = {warrior: ['Sword', 'Axe', 'Greatsword'], paladin: ['Mace', 'Warhammer'], rogue: ['Dagger', 'Kris'], ranger: ['Longbow', 'Shortbow'], wizard: ['Staff', 'Wand'],
    cleric: ['Mace', 'Scepter'], druid: ['Totem', 'Gnarled staff'], necro: ['Scythe', 'Bone wand'], bard: ['Lute', 'Lyre'], monk: ['Hand wraps', 'Knuckles']};
  const OFF = {warrior: 'Shield', paladin: 'Tower shield', rogue: 'Buckler', ranger: 'Quiver', wizard: 'Spellbook', cleric: 'Holy symbol', druid: 'Seed pouch', necro: 'Grimoire', bard: 'Songbook', monk: 'Prayer beads'};
  const BASE = {helm: ['Cap', 'Helm', 'Circlet', 'Hood'], armor: ['Jerkin', 'Mail', 'Robe', 'Breastplate'], boots: ['Boots', 'Greaves', 'Sandals'], ring1: ['Ring', 'Band', 'Signet'], amulet: ['Amulet', 'Pendant', 'Talisman'], trinket: ['Charm', 'Idol', 'Lucky coin', 'Rune stone']};
  const PREF = {common: ['Plain', 'Worn', 'Sturdy'], uncommon: ['Fine', 'Hunter’s', 'Tempered'], rare: ['Runed', 'Gleaming', 'Warden’s'], epic: ['Stormforged', 'Duskwoven', 'Kingsguard'], legendary: ['Dragonbone', 'Starfallen', 'Eternal']};
  const MAIN = {weapon: 'might', off: 'guard', helm: 'vit', armor: 'vit', boots: 'speed', ring1: 'crit', amulet: 'focus', trinket: 'luck'};
  const roll = (k, fl) => ({might: rnd(1, 2) + Math.floor(fl / 4), guard: rnd(1, 2) + Math.floor(fl / 4), vit: rnd(3, 6) + fl, crit: rnd(3, 6) + Math.floor(fl / 3), speed: 1 + Math.floor(fl / 6), luck: rnd(1, 2), focus: 1 + Math.floor(fl / 6), insight: 1 + Math.floor(fl / 5)})[k];
  function rarity(fl, floor0){ const l = luck(), r = Math.random() * 100 - l * 3 - fl * 1.5;
    let i = r < 3 ? 4 : r < 10 ? 3 : r < 28 ? 2 : r < 58 ? 1 : 0; return Math.max(floor0 || 0, fl < 4 ? Math.min(i, 2) : fl < 7 ? Math.min(i, 3) : i); }
  function makeItem(fl, minRar){
    const slot = pick(['weapon', 'weapon', 'off', 'helm', 'armor', 'boots', 'ring1', 'amulet', 'trinket']), ri = rarity(fl, minRar), rar = DN_RAR[ri];
    const cls = slot === 'weapon' || slot === 'off' ? (Math.random() < .7 ? D.cls : pick(DN_CLS_ORDER)) : null;
    const base = slot === 'weapon' ? pick(WEP[cls]) : slot === 'off' ? OFF[cls] : pick(BASE[slot]);
    const stats = {}; stats[MAIN[slot]] = roll(MAIN[slot], fl);
    const extra = Object.keys(DN_STAT).filter(k => k !== MAIN[slot]);
    for (let i = 0; i < [0, 1, 1, 2, 2][ri]; i++){ const k = pick(extra); stats[k] = (stats[k] || 0) + roll(k, fl); }
    if (ri) Object.keys(stats).forEach(k => stats[k] = Math.round(stats[k] * (1 + ri * .25)));
    const fx = ri >= 2 && Math.random() < (ri === 2 ? .45 : 1) ? pick(Object.keys(FX)) : null;
    return {id: 'i' + Date.now().toString(36) + rnd(100, 999), slot, base, name: `${pick(PREF[rar])} ${base.toLowerCase().replace(/^\w/, c => c.toUpperCase())}`, rar, ri, cls, stats, fx, lv: fl};
  }
  const slotOf = it => it.slot === 'ring1' ? (D.gear.ring1 && !D.gear.ring2 ? 'ring2' : 'ring1') : it.slot;
  const canWear = it => !it.cls || it.cls === D.cls;

  /* ---- your numbers: base + stat bumps + gear + boons ---- */
  const gearAll = () => SLOTS.map(s => D.gear[s]).filter(Boolean);
  function stat(k){ let v = (D.stats[k] || 0); gearAll().forEach(it => v += it.stats[k] || 0);
    if (k === 'crit' && has('keen')) v += 10; if (k === 'insight' && has('scholar')) v += 2; return v; }
  const luck = () => D ? stat('luck') : 0;
  const has = k => (D.boons || []).includes(k) || gearAll().some(it => it.fx === k);
  const maxHp = () => DN_CLS[D.cls].hp + D.lvHp + stat('vit') + (has('giant') ? 15 : 0);
  const resMax = () => D.cls === 'wizard' ? 6 + stat('focus') : D.cls === 'druid' ? 0 : DN_CLS[D.cls].max + stat('focus') + (D.cls === 'paladin' && has('p_zeal') ? 3 : 0);

  /* ---- the floor: a grid of rooms in the dark ---- */
  const GW = 5, GH = 4;
  const isBossFloor = fl => fl % 5 === 0;
  function genFloor(fl){
    const cells = {}, key = (x, y) => x + ',' + y, start = [0, rnd(0, GH - 1)], want = rnd(10, 13), links = new Set(), lk = (a, b) => [a, b].sort().join('|');
    cells[key(...start)] = {x: start[0], y: start[1]};
    while (Object.keys(cells).length < want){
      const from = pick(Object.values(cells)), dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => { const x = from.x + dx, y = from.y + dy; return x >= 0 && y >= 0 && x < GW && y < GH && !cells[key(x, y)]; });
      if (!dirs.length) continue; const [dx, dy] = pick(dirs), c = {x: from.x + dx, y: from.y + dy}; cells[key(c.x, c.y)] = c; links.add(lk(key(from.x, from.y), key(c.x, c.y)));
    }
    // a loop or two, so there's more than one way round
    Object.values(cells).forEach(c => [[1, 0], [0, 1]].forEach(([dx, dy]) => { const n = key(c.x + dx, c.y + dy); if (cells[n] && Math.random() < .18) links.add(lk(key(c.x, c.y), n)); }));
    const nb = k => [...links].filter(l => l.split('|').includes(k)).map(l => l.split('|').find(x => x !== k));
    // the stairs (or the boss) go in the room furthest from the start
    const dist = {[key(...start)]: 0}, q = [key(...start)];
    while (q.length){ const k = q.shift(); nb(k).forEach(n => { if (dist[n] == null){ dist[n] = dist[k] + 1; q.push(n); } }); }
    const order = Object.keys(cells).sort((a, b) => dist[b] - dist[a]), far = order[0];
    const rooms = {}; Object.keys(cells).forEach(k => rooms[k] = {k, x: cells[k].x, y: cells[k].y, t: 'empty', seen: 0, done: 0});
    rooms[key(...start)].t = 'start'; rooms[key(...start)].done = 1; rooms[key(...start)].seen = 1;
    rooms[far].t = isBossFloor(fl) ? 'boss' : 'stairs';
    const rest = gmShuffle(Object.keys(rooms).filter(k => rooms[k].t === 'empty'));
    const plan = ['fight', 'fight', 'fight', ...(fl > 1 ? ['fight'] : []), ...(fl > 1 || Math.random() < .3 ? ['elite'] : []), 'trap', ...(Math.random() < .6 ? ['trap'] : []), 'chest', ...(Math.random() < .5 ? ['chest'] : []), 'camp'];
    rest.forEach((k, i) => { if (plan[i]) rooms[k].t = plan[i]; });
    return {fl, rooms, links: [...links], at: key(...start)};
  }
  const roomNb = k => D.map.links.filter(l => l.split('|').includes(k)).map(l => l.split('|').find(x => x !== k));
  const reachable = k => !D.map.rooms[k].done && roomNb(k).some(n => D.map.rooms[n].done);
  const known = k => D.map.rooms[k].done || reachable(k);

  /* ---- starting a run ---- */
  function newRun(){
    const cls = DN_CLS[gmXopt(ID, 'cls')] ? gmXopt(ID, 'cls') : 'warrior', dv = gmXopt(ID, 'depth'), depth = dv === 'endless' ? 0 : +dv || 5;
    D = {v: 1, cls, depth, floor: 1, hp: 0, lvHp: 0, gold: 0, xp: 0, lv: 1, stats: {}, gear: {}, bag: [], boons: [], abilities: DN_CLS[cls].start.slice(), kills: 0, rooms: 0, right: 0, seen: 0, form: 'bear'};
    D.hp = maxHp(); D.map = genFloor(1); save();
  }

  /* ---- screens ---- */
  const resName = () => D.cls === 'druid' ? {bear: 'Bear form', wolf: 'Wolf form', owl: 'Owl form'}[D.form] : DN_CLS[D.cls].res;
  const gearLook = () => ({armor: D.gear.armor && D.gear.armor.rar, helm: D.gear.helm && D.gear.helm.rar, wep: D.gear.weapon && D.gear.weapon.rar, off: D.gear.off && D.gear.off.rar});
  function hud(){
    const hp = Math.max(0, D.hp), mx = maxHp(), xpNeed = 20 * D.lv;
    return `<div class="dn-hud"><button class="dn-btn dn-leave" data-gx="leave">← Leave the dungeon</button>
      <div class="dn-hh"><b>${D.depth ? `Floor ${D.floor} of ${D.depth}` : `Floor ${D.floor}`}</b><small>${DN_CLS[D.cls].n} · level ${D.lv}</small></div>
      <div class="dn-bars"><span class="dn-hp"><i style="width:${hp / mx * 100}%"></i><b>${hp} / ${mx}</b></span><span class="dn-xp" title="Experience"><i style="width:${Math.min(100, D.xp / xpNeed * 100)}%"></i></span></div>
      <span class="dn-gold"><i></i>${D.gold}</span><span class="g-bar-sp"></span>
      <button class="dn-btn" data-dg="gear">Equipment${D.bag.some(it => canWear(it) && better(it)) ? ' <em>new</em>' : ''}</button></div>`;
  }
  const better = it => { const cur = D.gear[slotOf(it)]; return !cur || score(it) > score(cur); };
  const score = it => Object.entries(it.stats).reduce((s, [k, v]) => s + v * ({vit: .3, crit: .4}[k] || 1), 0) + (it.fx ? 3 : 0);

  function mapScreen(msg){
    D.state = 'map'; F = null; save();
    const M = D.map, cs = 96, pad = 40, W = GW * cs + pad * 2, H = GH * cs + pad * 2, px = r => pad + r.x * cs + cs / 2, py = r => pad + r.y * cs + cs / 2;
    const links = M.links.map(l => { const [a, b] = l.split('|').map(k => M.rooms[k]); if (!known(a.k) || !known(b.k)) return ''; const done = a.done && b.done;
      return `<path d="M${px(a)} ${py(a)} L${px(b)} ${py(b)}" stroke="${done ? '#8a7a5a' : '#4a4456'}" stroke-width="${done ? 14 : 10}" stroke-linecap="round"/>`; }).join('');
    const rooms = Object.values(M.rooms).map(r => { const kn = known(r.k), can = reachable(r.k), here = r.k === M.at;
      if (!kn) return '';
      const ic = r.done && !['stairs', 'boss'].includes(r.t) ? (r.t === 'start' ? 'start' : 'empty') : r.t;
      return `<g class="dn-rm${can ? ' can' : ''}${here ? ' here' : ''}${r.done ? ' done' : ''}"${can ? ` data-dg="go" data-k="${r.k}" role="button" tabindex="0" aria-label="${ROOMN[r.t] || 'Room'}"` : ''}>
        <rect x="${px(r) - 36}" y="${py(r) - 36}" width="72" height="72" rx="12" fill="${r.done ? '#3a3446' : '#2a2634'}" stroke="${can ? '#e8b93a' : here ? '#e8e0d0' : '#56506a'}" stroke-width="${can || here ? 4 : 2.5}"/>
        <g transform="translate(${px(r)} ${py(r)}) scale(1.6)">${r.done && r.t !== 'stairs' ? (DN_ICON[ic] || '') : can || r.t === 'stairs' || r.t === 'boss' ? (DN_ICON[r.t] || '') : ''}</g>
        ${here ? `<g transform="translate(${px(r)} ${py(r) + 30}) scale(.32)">${dnHero(D.cls, gearLook())}</g>` : ''}</g>`; }).join('');
    S.innerHTML = `<div class="dn dn-map">${hud()}<div class="dn-mapw">
      <div class="dn-mapbox"><svg class="dn-mapsvg" viewBox="0 0 ${W} ${H}" aria-label="The floor: rooms you can reach glow at the edges">${links}${rooms}</svg>
        <p class="dn-say">${msg || floorLine()}</p></div>
      <aside class="dn-side">${heroCard()}</aside></div></div>`;
  }
  const ROOMN = {fight: 'Something stirs', elite: 'A strong foe', boss: 'The lair', trap: 'A narrow passage', chest: 'A chest', camp: 'A campfire', stairs: 'Stairs down', empty: 'An empty room', start: 'Where you came in'};
  const floorLine = () => D.floor === 1 ? 'Cold air comes up from below. The torches only reach so far.' : isBossFloor(D.floor) ? 'Something big is breathing at the end of this floor.' : pick(['Water drips somewhere in the dark.', 'Old bones crunch under your boots.', 'You hear claws on stone, then nothing.', 'The air is thicker down here.']);
  function heroCard(){
    const sts = Object.keys(DN_STAT).map(k => [k, stat(k)]).filter(([, v]) => v);
    return `<div class="dn-card"><svg class="dn-cardart" viewBox="-70 -190 140 200" aria-hidden="true">${dnHero(D.cls, gearLook())}</svg>
      <div><b>${DN_CLS[D.cls].n}</b><small>Level ${D.lv} · ${D.kills} foe${D.kills === 1 ? '' : 's'} beaten</small></div></div>
      ${sts.length ? `<div class="dn-stats">${sts.map(([k, v]) => `<span title="${esc(DN_STAT_D[k])}"><b>${k === 'crit' ? v + '%' : '+' + v}</b>${DN_STAT[k]}</span>`).join('')}</div>` : ''}
      <div class="dn-abl"><small>Abilities</small>${D.abilities.map(a => `<span>${esc(AB[a].n)}<em>${FMTN[AB[a].fmt]}</em></span>`).join('')}</div>
      ${D.boons.length ? `<div class="dn-abl"><small>Boons</small>${D.boons.map(b => `<span class="dn-boon r${BOON[b].r}" title="${esc(BOON[b].d)}">${esc(BOON[b].n)}</span>`).join('')}</div>` : ''}`;
  }

  /* ---- entering a room ---- */
  function go(k){
    const r = D.map.rooms[k]; if (!r || !reachable(k)) return;
    D.map.at = k; D.rooms++;
    if (r.t === 'fight' || r.t === 'elite' || r.t === 'boss') return startFight(r.t);
    r.done = 1;
    if (r.t === 'trap') return trapRoom();
    if (r.t === 'chest') return chestRoom();
    if (r.t === 'camp') return campRoom();
    if (r.t === 'stairs') return stairsRoom();
    mapScreen(pick(['Nothing here but dust and an old torch bracket.', 'An empty room. Somebody carved their initials in the wall.', 'Quiet. Too quiet, maybe.']));
  }
  // a room scene with a panel under it for its question or choices
  function roomFrame(kind, scene, panel){
    S.innerHTML = `<div class="dn dn-room">${hud()}<div class="dn-roomw"><svg class="dn-scene" viewBox="${innerWidth < 760 ? '300 0 680' : '0 0 1280'} 420" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${dnRoom(kind, D.floor)}${scene}</svg>
      <div class="dn-panel" id="dnPanel">${panel}</div></div></div>`;
  }
  const heroAt = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k || 1.15})">${dnHero(D.cls, gearLook())}</g>`;
  // ask a question in the panel's host; done(res)
  function ask(host, fmt, done, tag){
    const it = gfMake(fmt), opts = {tag, fastAdd: stat('speed') + (has('patience') ? 3 : 0)};
    D.seen++;
    gfShow(host, it, res => { if (res.ok) D.right++; done(res); }, opts);
    // insight: now and then one wrong choice is ruled out
    if ((it.fmt === 'pick' || (it.fmt === 'tf' && it.real)) && Math.random() < stat('insight') * .08){
      const q = it.q, wrong = [...host.querySelectorAll('[data-gfa]')].filter(b => +b.dataset.gfa !== q.ok);
      if (wrong.length > 1){ const b = pick(wrong); b.disabled = true; b.classList.add('dn-cut'); }
    }
  }

  function trapRoom(){
    const fmt = pick(['order', 'spot']), dmg = 4 + D.floor;
    let tries = D.cls === 'rogue' ? 2 : 1;
    const kind = pick(['A pressure plate clicks under your foot. Spikes start to rise.', 'Darts hiss in the walls. You freeze.', 'The floor ahead is cracked through. One wrong step and it goes.']);
    roomFrame('trap', heroAt(380, 372), `<p class="dn-say">${kind}</p><div id="dnQ"></div>`);
    const run = () => ask(S.querySelector('#dnQ'), fmt, res => {
      if (res.ok){ const g = rnd(6, 10) + D.floor; addGold(g); mapScreen(`You get through without a scratch, and find ${g} gold someone else dropped.`); return; }
      if (--tries > 0){ S.querySelector('.dn-say').textContent = 'You slip, catch yourself, and try again.'; setTimeout(() => { if (GMR === R) run(); }, 900); return; }
      hurt(dmg); if (D.hp <= 0) return death(); mapScreen(`The trap gets you: ${dmg} damage.`);
    }, 'Get past it');
    run();
  }
  function chestRoom(){
    roomFrame('chest', heroAt(380, 372) + `<g transform="translate(760 372)">${dnChest(false)}</g>`, `<p class="dn-say">An old chest, its lock rusted shut.</p><div id="dnQ"></div>`);
    ask(S.querySelector('#dnQ'), 'pick', res => {
      const g = rnd(8, 14) + D.floor * 2;
      if (!res.ok){ addGold(Math.round(g / 2)); mapScreen(`The lock won’t give. You pry a few coins out of the gap: ${Math.round(g / 2)} gold.`); return; }
      addGold(g); const it = makeItem(D.floor, 1); D.bag.push(it); save();
      loot(`The lock clicks open.`, {gold: g, item: it}, () => mapScreen());
    }, 'Pick the lock');
  }
  function campRoom(){
    roomFrame('camp', heroAt(470, 372), `<p class="dn-say">Someone left a fire burning. It’s warm, and it’s quiet.</p>
      <div class="dn-acts"><button class="dn-go" data-dg="rest">Rest <small>heal ${Math.round(maxHp() * .3)}</small></button><button class="dn-go alt" data-dg="train">Train <small>answer to raise a stat</small></button></div><div id="dnQ"></div>`);
  }
  function stairsRoom(){
    if (D.depth && D.floor >= D.depth) return victory();
    roomFrame('stairs', heroAt(380, 372), `<p class="dn-say">Steps go down into the dark. It gets colder the further they go.</p>
      <div class="dn-acts"><button class="dn-go" data-dg="down">Go down to floor ${D.floor + 1}</button><button class="dn-go alt" data-dg="map">Look around first</button></div>`);
  }
  function descend(){ D.floor++; D.map = genFloor(D.floor); save(); mapScreen(); gmEvent(S, {icon: 'flag', kicker: D.depth ? `Floor ${D.floor} of ${D.depth}` : `Floor ${D.floor}`, title: isBossFloor(D.floor) ? 'A lair floor' : 'Deeper', tone: isBossFloor(D.floor) ? 'gold' : 'info', ms: 1300}); }

  /* ---- gold, harm and healing ---- */
  function addGold(n){ D.gold += Math.round(n * (1 + (has('gilded') ? .5 : 0) + (has('gold') ? .3 : 0) + luck() * .05)); }
  function hurt(n){ D.hp = Math.max(0, D.hp - n); }
  function healMe(n){ D.hp = Math.min(maxHp(), D.hp + n); }

  /* ---- combat ---- */
  function foe(id, fl){ const b = FOE[id]; return {id, n: b.n, hp: scaleHp(b.hp, fl), max: scaleHp(b.hp, fl), st: {}, mv: 0, intent: null, base: b}; }
  function startFight(kind){
    const fl = D.floor, t = tierOf(fl), list = [];
    if (kind === 'boss') list.push(foe(BOSSES[Math.min(BOSSES.length - 1, Math.floor((fl - 5) / 5)) % BOSSES.length], fl + Math.max(0, Math.floor((fl - 25) / 5)) * 3));
    else if (kind === 'elite') list.push(foe(pick(ELITES[t]), fl));
    else { const n = fl < 2 ? rnd(1, 2) : rnd(1, 3); for (let i = 0; i < n; i++) list.push(foe(pick(TIER[t]), fl)); }
    F = {kind, foes: list, me: {block: 0, st: {}}, nrg: 0, turn: 0, tgt: 0, streak: 0, wrongs: 0, firstUsed: false, firstHit: false, momentum: false, res: D.cls === 'necro' ? 2 : D.cls === 'wizard' ? 3 : 0, skel: [], log: []};
    if (has('iron')) F.me.block += 8; if (has('startblock')) F.me.block += 6;
    list.forEach(intent);
    D.state = 'fight'; save();
    myTurn(true);
  }
  // what a foe will do next: it cycles through its moves, with a little randomness
  function intent(f){
    const mv = f.base.mv, i = Math.random() < .7 ? f.mv % mv.length : rnd(0, mv.length - 1); f.mv++;
    const [k, n, x] = mv[i], fl = D.floor; f.intent = {k, n: ['atk', 'multi'].includes(k) ? scaleDmg(n, fl) : k === 'block' ? n + Math.floor(fl / 2) : k === 'heal' ? n + fl : n, x};
  }
  const alive = () => F.foes.filter(f => f.hp > 0);
  function myTurn(first){
    F.turn++; F.momentum = false; F.shifted = false;
    if (!has('fortify')) F.me.block = 0; else F.me.block = Math.min(10, F.me.block);
    if (has('w_unbreak') && D.cls === 'warrior') F.me.block += F.res;
    if (F.me.st.thorns) delete F.me.st.thorns;
    F.nrg = 3 + (first && (has('quick') || has('nrg1')) ? 1 : 0) + (F.me.st.nrg || 0); delete F.me.st.nrg;
    if (D.cls === 'wizard' && !first) F.res = Math.min(resMax(), F.res + 2);
    // poison on you
    if (F.me.st.poison){ hurt(F.me.st.poison); F.me.st.poison--; if (!F.me.st.poison) delete F.me.st.poison; if (D.hp <= 0) return death(); }
    tick(F.me, 'weak');
    fightScreen();
  }
  const tick = (u, k) => { if (u.st[k]){ u.st[k]--; if (!u.st[k]) delete u.st[k]; } };
  const usable = id => { const a = AB[id]; if (D.cls === 'druid' && a.form && a.form !== D.form) return false;
    const cost = (has('opening') && !F.firstUsed) ? 0 : a.cost; if (F.nrg < cost) return false;
    if (a.mana && F.res < a.mana) return false; if (a.souls && F.res < a.souls) return false;
    if (a.spend && !a.opt && F.res < 1) return false; if (a.summon && F.skel.length >= 3) return false; return true; };

  function fightScreen(note){
    // on a narrow screen the fight is framed closer: a 620-wide slice of the room, hero and foes moved in
    const narrow = innerWidth < 760, VX = narrow ? 330 : 0, VW = narrow ? 620 : 1280, HX = narrow ? 420 : 400;
    const fs = F.foes, n = fs.length, xs = fs.map((_, i) => narrow ? (n === 1 ? 800 : 700 + i * (200 / Math.max(1, n - 1))) : n === 1 ? 900 : 760 + i * (420 / Math.max(1, n - 1)) * (n > 2 ? 1 : .8));
    const foesSvg = fs.map((f, i) => f.hp <= 0 ? '' : `<g class="dn-f${i === F.tgt ? ' tgt' : ''}" data-dg="tgt" data-i="${i}" role="button" tabindex="0" aria-label="${esc(f.n)}" transform="translate(${xs[i]} 372)"><g class="dn-fb">${dnFoe({...f.base, size: (f.base.size || 1) * (n > 2 ? .82 : 1) * (narrow ? .8 : 1)})}</g></g>`).join('');
    const skel = F.skel.map((s, i) => `<g transform="translate(${(narrow ? 360 : 140) + i * (narrow ? 40 : 70)} 372) scale(.55)">${dnFoe({kind: 'skel', wep: 'blade'})}</g>`).join('').replace(/scale\(-/g, 'scale(');
    const scene = `${heroAt(HX, 372, narrow ? .95 : 1.15)}${skel}${foesSvg}`;
    const tags = fs.map((f, i) => f.hp <= 0 ? '' : `<div class="dn-ftag${i === F.tgt ? ' tgt' : ''}" style="left:${((xs[i] - VX) / VW * 100).toFixed(1)}%" data-dg="tgt" data-i="${i}">
      <div class="dn-int">${intentHtml(f)}</div><b>${esc(f.n)}</b><span class="dn-fhp"><i style="width:${f.hp / f.max * 100}%"></i><em>${f.hp}</em></span>${stHtml(f.st)}</div>`).join('');
    const me = `<div class="dn-mytag" style="left:${((HX - VX) / VW * 100).toFixed(1)}%"><span class="dn-fhp me"><i style="width:${D.hp / maxHp() * 100}%"></i><em>${D.hp} / ${maxHp()}</em></span>${F.me.block ? `<span class="dn-blk">${F.me.block}</span>` : ''}${stHtml(F.me.st)}</div>`;
    const resBar = D.cls === 'druid' ? `<div class="dn-forms">${['bear', 'wolf', 'owl'].map(fm => `<button class="dn-form${D.form === fm ? ' on' : ''}" data-dg="form" data-v="${fm}" ${F.shifted || D.form === fm ? 'disabled' : ''}>${{bear: 'Bear', wolf: 'Wolf', owl: 'Owl'}[fm]}</button>`).join('')}</div>`
      : `<div class="dn-res"><small>${resName()}</small><span>${Array.from({length: resMax()}, (_, i) => `<i class="${i < F.res ? 'on' : ''}"></i>`).join('')}</span></div>`;
    const cards = D.abilities.filter(id => D.cls !== 'druid' || !AB[id].form || AB[id].form === D.form).map(id => { const a = AB[id], ok = usable(id), c = (has('opening') && !F.firstUsed) ? 0 : a.cost;
      return `<button class="dn-ab f-${a.fmt}" data-dg="ab" data-id="${id}" ${ok && !F.busy ? '' : 'disabled'}><span class="dn-cost">${c}</span><b>${esc(a.n)}</b><small>${abDesc(a)}</small><em>${FMTN[a.fmt]}</em></button>`; }).join('');
    S.innerHTML = `<div class="dn dn-fight${F.kind === 'boss' ? ' boss' : ''}">${hud()}<div class="dn-roomw">
      <div class="dn-stagew"><svg class="dn-scene" viewBox="${VX} 0 ${VW} 420" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${dnRoom(F.kind === 'boss' ? 'boss' : 'fight', D.floor)}${scene}</svg>${tags}${me}</div>
      <div class="dn-panel" id="dnPanel">
        <div class="dn-turn"><div class="dn-nrg"><small>Energy</small><span>${Array.from({length: Math.max(3, F.nrg)}, (_, i) => `<i class="${i < F.nrg ? 'on' : ''}"></i>`).join('')}</span></div>${resBar}<span class="g-bar-sp"></span><button class="dn-go alt" data-dg="end" ${F.busy ? 'disabled' : ''}>End turn</button></div>
        <p class="dn-say" id="dnNote">${note || (F.turn === 1 ? fightLine() : 'Your move.')}</p>
        <div id="dnQ"></div>
        <div class="dn-abs" id="dnAbs">${cards}</div>
      </div></div></div>`;
  }
  const fightLine = () => F.kind === 'boss' ? `${F.foes[0].n} rises to meet you.` : F.kind === 'elite' ? `${F.foes[0].n} blocks the way.` : F.foes.length > 1 ? `${F.foes.length} of them, and they’ve seen you.` : `A ${F.foes[0].n.toLowerCase()} turns toward the light.`;
  function intentHtml(f){
    const i = f.intent; if (!i) return '';
    if (f.st.stun) return `<span class="dn-i stun">Dazed</span>`;
    const dm = n => Math.max(0, Math.round((n + (f.st.str || 0)) * (f.st.weak ? .75 : 1)));
    return {atk: `<span class="dn-i atk">⚔ ${dm(i.n)}</span>`, multi: `<span class="dn-i atk">⚔ ${dm(i.n)}×${i.x}</span>`, block: `<span class="dn-i blk">⛨ ${i.n}</span>`,
      buff: `<span class="dn-i buf">▲ Strength ${i.n}</span>`, poison: `<span class="dn-i psn">☠ Poison ${i.n}</span>`, burn: `<span class="dn-i psn">🔥 Burn ${i.n}</span>`, weak: `<span class="dn-i deb">▼ Weaken</span>`, heal: `<span class="dn-i heal">✚ ${i.n}</span>`}[i.k] || '';
  }
  const stHtml = st => { const ks = Object.keys(st).filter(k => st[k]); return ks.length ? `<span class="dn-sts">${ks.map(k => `<i style="--c:${STC[k]}" title="${STN[k]}">${STN[k]} ${st[k]}</i>`).join('')}</span>` : ''; };
  function abDesc(a){
    const p = [];
    if (a.dmg) p.push(`${a.dmg + stat('might')}${a.hits ? '×' + a.hits : ''}${a.per ? ` +${a.per}/${resName()}` : ''}${a.perKeep ? ` +${a.perKeep}/${resName()}` : ''}${a.hitsPer ? ` ×${resName()}` : ''}${a.perSkel ? ` +${a.perSkel}/skeleton` : ''} dmg${a.tgt === 'all' ? ' to all' : a.tgt === 'rand' ? ' at random' : ''}`);
    if (a.block) p.push(`${a.block + stat('guard')} block`); if (a.heal) p.push(`heal ${a.heal}${a.healPer ? ` +${a.healPer}/${resName()}` : ''}`);
    if (a.st) Object.entries(a.st).forEach(([k, v]) => p.push(`${STN[k]} ${v}`)); if (a.me) Object.entries(a.me).forEach(([k, v]) => p.push(k === 'nrg' ? `+${v} energy next turn` : `you: ${STN[k]} ${v}`));
    if (a.summon) p.push(`raise ${a.summon} skeleton${a.summon > 1 ? 's' : ''}`); if (a.mana) p.push(`${a.mana} mana`); if (a.souls) p.push(`${a.souls} souls`); if (a.gain) p.push(`+${a.gain} ${resName()}`); if (a.cleanse) p.push('clears poison and weakness');
    return p.join(' · ');
  }

  function useAbility(id){
    if (!F || F.busy || !usable(id)) return; const a = AB[id];
    const cost = (has('opening') && !F.firstUsed) ? 0 : a.cost; F.firstUsed = true; F.nrg -= cost;
    if (a.mana) F.res -= a.mana; if (a.souls) F.res -= a.souls;
    F.busy = true; fightScreen(`${a.n}: ${FMTN[a.fmt] === 'Quick' ? 'answer quickly' : 'answer to land it'}.`);
    S.querySelector('#dnAbs').classList.add('dn-dim');
    ask(S.querySelector('#dnQ'), a.fmt, res => { setTimeout(() => { if (GMR !== R || !F) return; F.busy = false; resolve(id, res); }, res.ok ? 650 : 1500); }, a.n);
  }
  function resolve(id, res){
    const a = AB[id], crit = res.ok && (res.fast || F.me.st.sure || (!F.firstHit && has('firstcrit')) || Math.random() * 100 < stat('crit'));
    let note = '';
    if (res.ok){
      F.streak++; onRight(res.fast);
      if (F.me.st.sure && crit) delete F.me.st.sure;
      note = act(a, crit, 1);
      if (has('vamp')) healMe(1);
      if (res.fast && has('fastheal')) healMe(2);
      if (has('momentum') && F.streak >= 3 && !F.momentum){ F.momentum = true; F.nrg++; note += ' Momentum: +1 energy.'; }
    } else {
      F.streak = 0; onWrong();
      if (has('steady') && !F.wrongs){ F.wrongs++; note = 'Steady hands: it still lands, at half strength. ' + act(a, false, .5); }
      else { F.wrongs++; note = `${a.n} misses.`; }
    }
    save();
    if (!alive().length) return win();
    fightScreen(note);
  }
  // class resources from answering
  function onRight(fast){
    const c = D.cls, mx = resMax();
    if (c === 'warrior') F.res = Math.min(mx, F.res + 2);
    if (['paladin', 'rogue', 'ranger', 'cleric', 'bard'].includes(c)) F.res = Math.min(mx, F.res + 1);
    if (c === 'monk' && fast) F.res = Math.min(mx, F.res + 1);
    if (c === 'ranger' && (fast || has('g_falcon'))){ const t = pick(alive()); if (t) dealTo(t, 4, false, true); }
    if (c === 'monk' && fast){ const t = alive()[F.tgt] || alive()[0]; if (t) dealTo(t, 3 + (has('m_flow') ? 3 : 0), false, true); }
  }
  function onWrong(){ const c = D.cls; if (c === 'rogue') F.res = 0; if (c === 'bard') F.res = has('b_encore') ? Math.floor(F.res / 2) : 0; }
  // an ability lands (k scales it: half strength for Steady hands)
  function act(a, crit, k){
    const tgts = () => a.tgt === 'all' ? alive() : a.tgt === 'rand' ? [pick(alive())] : [F.foes[F.tgt] && F.foes[F.tgt].hp > 0 ? F.foes[F.tgt] : alive()[0]];
    let spent = 0; if (a.spend){ spent = a.spend === 'all' ? F.res : Math.min(F.res, a.spend); F.res -= spent; }
    const parts = [];
    if (a.dmg){
      let base = a.dmg + (a.per || 0) * spent + Math.floor((a.perKeep || 0) * F.res) + (a.perSkel || 0) * F.skel.length + (D.cls === 'paladin' && has('p_zeal') && a === AB.smite ? F.res : 0);
      const hits = a.hitsPer ? Math.max(1, spent) : a.hits || 1; let total = 0;
      for (let h = 0; h < hits; h++) tgts().forEach(t => { if (t && t.hp > 0) total += dealTo(t, base * k, crit); });
      if (D.cls === 'rogue' && a === AB.stab && has('r_twin')) tgts().forEach(t => { if (t && t.hp > 0) total += dealTo(t, base * k, crit); });
      parts.push(`${crit ? 'A critical hit! ' : ''}${total} damage.`);
    }
    if (a.st) tgts().forEach(t => { if (t) Object.entries(a.st).forEach(([s, v]) => t.st[s] = (t.st[s] || 0) + Math.round(v * k)); });
    if (a.block){ const b = Math.round((a.block + stat('guard')) * k); F.me.block += b; parts.push(`+${b} block.`); if (has('second')) healMe(2); }
    if (a.heal){ const h = Math.round((a.heal + (a.healPer || 0) * spent) * k); healMe(h); parts.push(`+${h} health.`); if (D.cls === 'cleric') F.res = Math.min(resMax(), F.res + 1);
      if (has('c_martyr')){ const t = pick(alive()); if (t) dealTo(t, h, false, true); } }
    if (a.me) Object.entries(a.me).forEach(([s, v]) => { F.me.st[s] = (F.me.st[s] || 0) + v; });
    if (a.gain) F.res = Math.min(resMax() || 99, F.res + a.gain);
    if (a.summon){ for (let i = 0; i < a.summon && F.skel.length < 3; i++) F.skel.push({hp: 8}); parts.push(`${a.summon > 1 ? 'Skeletons claw' : 'A skeleton claws'} up out of the floor.`); }
    if (a.cleanse){ delete F.me.st.poison; delete F.me.st.weak; }
    return parts.join(' ') || `${a.n}.`;
  }
  // damage to a foe: might, strength, crit, exposed, mark, executioner, and the bard's tempo
  function dealTo(t, n, crit, extra){
    let d = n + (extra ? 0 : stat('might') + (F.me.st.str || 0) + (D.cls === 'bard' ? Math.floor(F.res / 2) : 0) + (crit && has('echo') ? 2 : 0));
    if (crit) d *= 1.5; if (t.st.exposed) d *= 1.5; if (t.st.mark && !extra) d += 3; if (F.me.st.weak) d *= .75;
    if ((has('execute')) && t.hp < t.max / 3) d *= 1.5;
    d = Math.max(0, Math.round(d)); F.firstHit = true;
    const b = Math.min(t.st.block || 0, d); if (b){ t.st.block -= b; if (!t.st.block) delete t.st.block; } d -= b;
    t.hp = Math.max(0, t.hp - d);
    if (!extra){ if (has('venom')) t.st.poison = (t.st.poison || 0) + 1; if (crit && (has('ember') || has('burncrit'))) t.st.burn = (t.st.burn || 0) + 3; if (has('leech')) healMe(1); }
    if (t.hp <= 0) killed(t);
    return d + b;
  }
  function killed(t){ D.kills++; if (D.cls === 'necro') F.res = Math.min(resMax(), F.res + 1); if (has('blood')) healMe(4); F.tgt = Math.max(0, F.foes.findIndex(f => f.hp > 0)); }

  // the foes' turn, one at a time
  function endTurn(){
    if (!F || F.busy) return; F.busy = true;
    if (has('overflow') && F.nrg > 0) F.me.block += F.nrg * 3;
    // your skeletons strike first
    F.skel.forEach(() => { const t = pick(alive()); if (t) dealTo(t, 4 + (has('n_legion') ? 3 : 0), false, true); });
    const order = F.foes.map((f, i) => i).filter(i => F.foes[i].hp > 0);
    let step = 0;
    const one = () => {
      if (GMR !== R || !F) return;
      if (D.hp <= 0) return death();
      if (!alive().length) return win();
      if (step >= order.length){ F.busy = false; F.foes.forEach(f => f.hp > 0 && f.st && tick(f, 'weak')); F.foes.forEach(f => f.hp > 0 && tick(f, 'exposed')); F.foes.forEach(f => f.hp > 0 && tick(f, 'mark')); save(); return myTurn(); }
      const f = F.foes[order[step++]]; if (f.hp <= 0) return one();
      // burns, bleeds and poison first
      let dot = 0; ['poison', 'burn', 'bleed'].forEach(s => { if (f.st[s]){ const n = s === 'burn' && has('z_pyro') ? f.st[s] * 2 : f.st[s]; dot += n; f.st[s]--; if (!f.st[s]) delete f.st[s]; } });
      if (dot){ f.hp = Math.max(0, f.hp - dot); if (f.hp <= 0){ killed(f); fightScreen(`${f.n} falls to its wounds.`); return setTimeout(one, 700); } }
      let msg = '';
      if (f.st.stun){ delete f.st.stun; msg = `${f.n} is dazed and does nothing.`; }
      else { delete f.st.block; msg = foeAct(f); }
      intent(f); fightScreen(msg);
      const el = S.querySelector('.dn-stagew'); if (el && /hits|bites|claws|damage/.test(msg)){ el.classList.remove('dn-shake'); void el.offsetWidth; el.classList.add('dn-shake'); }
      setTimeout(one, 900);
    };
    one();
  }
  function foeAct(f){
    const i = f.intent, dm = n => Math.max(0, Math.round((n + (f.st.str || 0)) * (f.st.weak ? .75 : 1)));
    if (i.k === 'atk' || i.k === 'multi'){
      let total = 0, dodged = false;
      for (let h = 0; h < (i.x || 1); h++){
        if (F.me.st.evade){ F.me.st.evade--; if (!F.me.st.evade) delete F.me.st.evade; dodged = true; continue; }
        let d = dm(i.n); const b = Math.min(F.me.block, d); F.me.block -= b; d -= b; hurt(d); total += d;
        if (D.cls === 'warrior') F.res = Math.min(resMax(), F.res + 1);
        const th = (has('thorns') ? 2 : 0) + (F.me.st.thorns || 0); if (th){ f.hp = Math.max(0, f.hp - th); if (f.hp <= 0){ killed(f); break; } }
        // a skeleton takes a hit for you now and then
        if (F.skel.length && Math.random() < .25){ F.skel.pop(); }
      }
      return dodged && !total ? `You slip out of the way of ${f.n}.` : `${f.n} hits you for ${total}.`;
    }
    if (i.k === 'block'){ f.st.block = (f.st.block || 0) + i.n; return `${f.n} braces itself.`; }
    if (i.k === 'buff'){ f.st.str = (f.st.str || 0) + i.n; return `${f.n} grows stronger.`; }
    if (i.k === 'poison' || i.k === 'burn'){ F.me.st.poison = (F.me.st.poison || 0) + i.n; return i.k === 'burn' ? `Fire washes over you. You’re burning.` : `${f.n} bites. Poison seeps in.`; }
    if (i.k === 'weak'){ F.me.st.weak = (F.me.st.weak || 0) + i.n + 1; return `${f.n} saps your strength.`; }
    if (i.k === 'heal'){ const t = alive().sort((a, b) => a.hp / a.max - b.hp / b.max)[0]; t.hp = Math.min(t.max, t.hp + i.n); return `${f.n} mends ${t === f ? 'itself' : t.n}.`; }
    return '';
  }

  /* ---- after a fight ---- */
  function win(){
    const kind = F.kind; F = null;
    D.map.rooms[D.map.at].done = 1;
    const fl = D.floor, gold = (kind === 'boss' ? 40 : kind === 'elite' ? 20 : 6) + fl * (kind === 'fight' ? 2 : 4) + rnd(0, 5);
    addGold(gold); const xp = Math.round(((kind === 'boss' ? 40 : kind === 'elite' ? 22 : 9) + fl * 2) * (has('xp') ? 1.25 : 1)); D.xp += xp;
    const out = {gold, xp};
    if (kind === 'fight'){ if (Math.random() < .22 + luck() * .02) out.item = makeItem(fl); if (Math.random() < .2){ const k = pick(Object.keys(DN_STAT)); D.stats[k] = (D.stats[k] || 0) + (k === 'vit' ? 3 : k === 'crit' ? 3 : 1); out.stat = k; } }
    else out.item = makeItem(fl, kind === 'boss' ? 2 : 1);
    if (kind === 'boss') healMe(Math.round(maxHp() * .4));
    if (out.item) D.bag.push(out.item);
    D.state = 'reward'; save();
    const after = () => kind === 'fight' ? levelCheck(() => mapScreen()) : boonPick(kind, () => levelCheck(() => kind === 'boss' ? stairsRoom() : mapScreen()));
    loot(kind === 'boss' ? 'The lair goes quiet.' : kind === 'elite' ? 'It goes down hard.' : 'The last of them falls.', out, after);
  }
  function loot(head, o, then){
    S.innerHTML = `<div class="dn dn-loot">${hud()}<div class="dn-lootw"><div class="dn-lcard"><h2>${head}</h2>
      <div class="dn-lrow">${o.gold ? `<span class="dn-lg"><i class="dn-coin"></i>+${o.gold} gold</span>` : ''}${o.xp ? `<span class="dn-lg">+${o.xp} experience</span>` : ''}${o.stat ? `<span class="dn-lg up">+${o.stat === 'vit' || o.stat === 'crit' ? 3 : 1} ${DN_STAT[o.stat]}</span>` : ''}</div>
      ${o.item ? itemCard(o.item, true) : ''}
      <div class="dn-acts">${o.item && canWear(o.item) ? `<button class="dn-go" data-dg="equipnow" data-id="${o.item.id}">Put it on</button><button class="dn-go alt" data-dg="cont">Keep it in the bag</button>` : `<button class="dn-go" data-dg="cont">Onward</button>`}</div></div></div></div>`;
    R.cont = then;
  }
  function itemCard(it, cmp){
    const cur = D.gear[slotOf(it)], rows = Object.keys(DN_STAT).filter(k => it.stats[k] || (cmp && cur && cur.stats[k])).map(k => { const v = it.stats[k] || 0, c = cmp && cur ? cur.stats[k] || 0 : null;
      return `<li><span>${DN_STAT[k]}</span><b>${k === 'crit' ? v + '%' : '+' + v}</b>${c != null && v !== c ? `<em class="${v > c ? 'up' : 'dn'}">${v > c ? '▲' : '▼'} ${Math.abs(v - c)}</em>` : ''}</li>`; }).join('');
    return `<div class="dn-item" style="--rc:${DN_RAR_C[it.rar]}"><div class="dn-ih"><b>${esc(it.name)}</b><small>${it.rar} ${SLOTN[it.slot].toLowerCase()}${it.cls ? ` · ${DN_CLS[it.cls].n} only` : ''}</small></div><ul>${rows}</ul>${it.fx ? `<p class="dn-fx">${FX[it.fx]}</p>` : ''}${cmp && cur ? `<p class="dn-cmp">Wearing: ${esc(cur.name)}</p>` : ''}</div>`;
  }
  function boonPick(kind, then){
    const minR = kind === 'boss' ? 1 : 0, deep = D.floor > 5;
    const pool = Object.keys(BOON).filter(k => !D.boons.includes(k) && (!BOON[k].cls || BOON[k].cls === D.cls) && BOON[k].r >= minR && (BOON[k].r < 2 || deep || kind === 'boss'));
    const opts = gmShuffle(pool).slice(0, 3);
    if (!opts.length) return then();
    S.innerHTML = `<div class="dn dn-loot">${hud()}<div class="dn-lootw"><div class="dn-lcard"><h2>Something lingers where it fell</h2><p class="dn-say">Three lights hang in the air. You can only carry one.</p>
      <div class="dn-boons">${opts.map(k => `<button class="dn-boonc r${BOON[k].r}" data-dg="boon" data-k="${k}"><small>${['Common', 'Rare', 'Legendary'][BOON[k].r]}</small><b>${esc(BOON[k].n)}</b><span>${esc(BOON[k].d)}</span></button>`).join('')}</div></div></div></div>`;
    R.cont = then;
  }
  function levelCheck(then){
    if (D.xp < 20 * D.lv) return then();
    D.xp -= 20 * D.lv; D.lv++; D.lvHp += 4; healMe(6); save();
    const opts = gmShuffle(DN_CLS[D.cls].learn.filter(a => !D.abilities.includes(a))).slice(0, 3);
    gmEvent(S, {icon: 'star', kicker: 'Level up', title: `Level ${D.lv}`, tone: 'gold', text: '+4 max health.', ms: 1400});
    if (!opts.length || D.abilities.length >= 8){ const k = pick(['might', 'guard', 'crit', 'speed', 'focus']); D.stats[k] = (D.stats[k] || 0) + (k === 'crit' ? 4 : 1); save(); return then(); }
    S.innerHTML = `<div class="dn dn-loot">${hud()}<div class="dn-lootw"><div class="dn-lcard"><h2>Level ${D.lv}</h2><p class="dn-say">You’re getting the hang of this. Pick something new to bring into the next fight.</p>
      <div class="dn-boons">${opts.map(id => `<button class="dn-boonc" data-dg="learn" data-k="${id}"><small>${FMTN[AB[id].fmt]} · ${AB[id].cost} energy</small><b>${esc(AB[id].n)}</b><span>${abDesc(AB[id])}</span></button>`).join('')}</div></div></div></div>`;
    R.cont = then;
  }

  /* ---- equipment ---- */
  function gearScreen(sel){
    const back = D.state === 'fight' ? 'fight' : 'map';
    const slot = s => { const it = D.gear[s]; return `<button class="dn-slot s-${s}${it ? ' on' : ''}" data-dg="slot" data-s="${s}" style="${it ? `--rc:${DN_RAR_C[it.rar]}` : ''}" title="${it ? esc(it.name) : SLOTN[s]}"><small>${SLOTN[s]}</small>${it ? `<b>${esc(it.name)}</b>` : '<em>Empty</em>'}</button>`; };
    const bag = D.bag.map(it => `<button class="dn-bagi${canWear(it) ? '' : ' no'}${sel === it.id ? ' sel' : ''}" data-dg="bagi" data-id="${it.id}" style="--rc:${DN_RAR_C[it.rar]}"><b>${esc(it.name)}</b><small>${SLOTN[it.slot]}${it.cls && it.cls !== D.cls ? ` · ${DN_CLS[it.cls].n}` : ''}</small>${canWear(it) && better(it) ? '<em>▲</em>' : ''}</button>`).join('');
    const pickIt = sel && (D.bag.find(x => x.id === sel) || gearAll().find(x => x.id === sel));
    S.innerHTML = `<div class="dn dn-gear">${hud()}<div class="dn-gearw">
      <div class="dn-doll">${['helm', 'amulet', 'weapon', 'armor', 'off', 'ring1', 'ring2', 'boots', 'trinket'].map(slot).join('')}
        <svg class="dn-dollart" viewBox="-80 -190 160 200" aria-label="Your ${DN_CLS[D.cls].n}">${dnHero(D.cls, gearLook())}</svg></div>
      <div class="dn-bagw"><div class="dn-bagh"><b>Your bag</b><small>${D.bag.length} item${D.bag.length === 1 ? '' : 's'}</small><span class="g-bar-sp"></span><button class="dn-go alt" data-dg="${back}">Done</button></div>
        <div class="dn-bag">${bag || '<p class="dn-say">Nothing in the bag yet.</p>'}</div>
        <div class="dn-pick">${pickIt ? itemCard(pickIt, D.bag.includes(pickIt)) + `<div class="dn-acts">${D.bag.includes(pickIt) ? (canWear(pickIt) ? `<button class="dn-go" data-dg="equip" data-id="${pickIt.id}">Equip</button>` : `<p class="dn-say">Only a ${DN_CLS[pickIt.cls].n.toLowerCase()} can use this.</p>`) + `<button class="dn-go alt" data-dg="drop" data-id="${pickIt.id}">Leave it here</button>` : `<button class="dn-go alt" data-dg="unequip" data-id="${pickIt.id}">Take it off</button>`}</div>` : D.bag.length || gearAll().length ? `<p class="dn-say">Pick something to look at it.</p>` : ''}</div>
        ${heroStats()}</div></div></div>`;
  }
  const heroStats = () => `<div class="dn-stats big">${Object.keys(DN_STAT).map(k => `<span title="${esc(DN_STAT_D[k])}"><b>${k === 'vit' ? maxHp() : k === 'crit' ? stat(k) + '%' : '+' + stat(k)}</b>${k === 'vit' ? 'Max health' : DN_STAT[k]}</span>`).join('')}</div>`;
  function equip(id){
    const i = D.bag.findIndex(x => x.id === id); if (i < 0) return; const it = D.bag[i]; if (!canWear(it)) return;
    const s = slotOf(it), old = D.gear[s]; D.bag.splice(i, 1); D.gear[s] = it; if (old) D.bag.push(old);
    D.hp = Math.min(D.hp, maxHp()); save();
  }
  function unequip(id){ const s = SLOTS.find(x => D.gear[x] && D.gear[x].id === id); if (!s) return; D.bag.push(D.gear[s]); delete D.gear[s]; D.hp = Math.min(D.hp, maxHp()); save(); }

  /* ---- the end of a run ---- */
  function death(){ endRun(false); }
  function victory(){ endRun(true); }
  function endRun(won){
    const fl = D.floor, rec = GM.rec[ID] || {}, prev = rec.best || 0, endless = !D.depth;
    gmRec(ID, x => { x.best = Math.max(x.best || 0, fl); if (endless) x.endless = Math.max(x.endless || 0, fl); x.runs = (x.runs || 0) + 1; if (won) x.wins = (x.wins || 0) + 1; });
    const summary = `${DN_CLS[D.cls].n} · level ${D.lv} · ${D.kills} foe${D.kills === 1 ? '' : 's'} beaten · ${D.gold} gold`;
    wipe(); const dd = D; D = null; F = null;
    S.innerHTML = `<div class="dn dn-end"><div class="rc-main" id="gbMain"></div></div>`;
    gbResult(S, R, {medal: fl, cls: won || fl > prev ? 'p1' : '', title: won ? `You reached the bottom: floor ${fl}.` : fl > prev ? `Your deepest delve yet: floor ${fl}.` : `You fell on floor ${fl}.`, sub: summary, again: 'Back to camp'});
    void dd;
  }

  /* ---- clicks ---- */
  function onClick(e){
    const b = e.target.closest('[data-dg]'); if (!b || !S || !S.contains(b)) return; const a = b.dataset.dg;
    if (a === 'go') return go(b.dataset.k);
    if (a === 'map') return mapScreen();
    if (a === 'down') return descend();
    if (a === 'rest'){ const h = Math.round(maxHp() * .3); healMe(h); save(); return mapScreen(`You sleep by the fire. +${h} health.`); }
    if (a === 'train'){ const ks = gmShuffle(['might', 'guard', 'vit', 'crit', 'speed', 'focus', 'insight', 'luck']).slice(0, 3), p = S.querySelector('#dnPanel');
      p.innerHTML = `<p class="dn-say">You go through your moves by the fire. What do you work on?</p><div class="dn-acts">${ks.map(k => `<button class="dn-go alt" data-dg="trainst" data-k="${k}">${DN_STAT[k]}<small>${DN_STAT_D[k]}</small></button>`).join('')}</div>`; return; }
    if (a === 'trainst'){ const k = b.dataset.k, p = S.querySelector('#dnPanel'); p.innerHTML = `<p class="dn-say">Get it right and it sticks.</p><div id="dnQ"></div>`;
      ask(S.querySelector('#dnQ'), 'build', res => { if (res.ok){ D.stats[k] = (D.stats[k] || 0) + (k === 'vit' ? 4 : k === 'crit' ? 4 : 1); save(); mapScreen(`Your ${DN_STAT[k].toLowerCase()} improves.`); } else mapScreen('Not tonight. You sleep badly.'); }, 'Train'); return; }
    if (a === 'cont'){ const c = R.cont; R.cont = null; return c ? c() : mapScreen(); }
    if (a === 'equipnow'){ equip(b.dataset.id); const c = R.cont; R.cont = null; return c ? c() : mapScreen(); }
    if (a === 'boon'){ D.boons.push(b.dataset.k); if (b.dataset.k === 'giant') healMe(15); save(); const c = R.cont; R.cont = null; return c ? c() : mapScreen(); }
    if (a === 'learn'){ D.abilities.push(b.dataset.k); save(); const c = R.cont; R.cont = null; return c ? c() : mapScreen(); }
    if (a === 'gear') return gearScreen();
    if (a === 'fight') return fightScreen();
    if (a === 'bagi' || a === 'slot'){ const id = a === 'bagi' ? b.dataset.id : D.gear[b.dataset.s] && D.gear[b.dataset.s].id; return gearScreen(id); }
    if (a === 'equip'){ equip(b.dataset.id); return gearScreen(); }
    if (a === 'unequip'){ unequip(b.dataset.id); return gearScreen(); }
    if (a === 'drop'){ D.bag = D.bag.filter(x => x.id !== b.dataset.id); save(); return gearScreen(); }
    if (!F) return;
    if (a === 'tgt'){ if (F.busy) return; F.tgt = +b.dataset.i; return fightScreen(S.querySelector('#dnNote') ? S.querySelector('#dnNote').innerHTML : ''); }
    if (a === 'ab') return useAbility(b.dataset.id);
    if (a === 'end') return endTurn();
    if (a === 'form'){ if (F.shifted || F.busy) return; D.form = b.dataset.v; F.shifted = true; if (has('d_primal')) F.me.block += 5; save(); return fightScreen(`You shift into ${D.form} form.`); }
  }
  document.addEventListener('click', e => { if (R && GMR === R && S && S.contains(e.target)) onClick(e); });

  /* ---- start ---- */
  function start(r, st){
    R = r; S = st; G = guideById(r.gid); D = loadAll()[G.id] || null; F = null;
    st.classList.add('dn-stage');
    r.mood = () => { if (S.querySelector('.dn-fight')) return S.querySelector('.dn-fight.boss') ? 'boss' : 'battle'; if (S.querySelector('.dn-room') && D && D.map && D.map.rooms[D.map.at] && D.map.rooms[D.map.at].t === 'camp') return 'rest'; return 'main'; };
    // after a run ends, Back to camp opens the camp again
    if (!D && r.replay){ gmSetup(G, ID, st); return; }
    if (!D) newRun();
    // a fight in progress starts over (the room is still there)
    mapScreen(D.rooms ? 'You pick up where you left off.' : 'You step off the last stair. Behind you, the camp’s light is already gone.');
  }
  GB_DN_AB = id => AB[id] && AB[id].n;
  return {start, act(){}, answer(){}, next(){}};
})();

GM_PLAYS['dungeon-run'] = () => GB['dungeon-run'];
GM_LEN['dungeon-run'] = [];
GM_XOPT['dungeon-run'] = [['depth', 'How deep', [['3 floors', 3], ['5 floors', 5], ['10 floors', 10], ['Endless', 'endless']], 5], ['cls', 'Hero', DN_CLS_ORDER.map(k => [DN_CLS[k].n, k]), 'warrior']];
GM_HOW['dungeon-run'] = 'Pick a hero at the camp and go down floor by floor. Each floor is a grid of rooms in the dark: fights, traps, chests, campfires and the stairs down, with a boss every fifth floor. In a fight you have energy and your class’s abilities, and every ability asks a question its own way. Right lands it, fast is a critical hit, wrong misses. Elites and bosses leave a boon behind. Gear you find goes on in nine slots. Your run is saved, so you can stop and come back.';

/* ---- the start scene: the delvers' camp at the dungeon mouth, at night ----
   What it is: a roguelike delve into a dungeon with a hero you pick. Its start, in words: a camp at the mouth of the
   dungeon at night, a crackling fire, ten heroes sitting and standing around it waiting to be picked, an old scarred
   delver telling you what's down there, lanterns on a rack (your quizzes: a lit one comes with you), and the depths
   carved into stone tablets by the stairs down. You start by walking down the stairs. A run in progress skips the camp. */
GM_MENU['dungeon-run'] = g => {
  const id = 'dungeon-run', cls = DN_CLS[gmXopt(id, 'cls')] ? gmXopt(id, 'cls') : 'warrior', dv = gmXopt(id, 'depth'), C = DN_CLS[cls];
  const rec = GM.rec[id] || {};
  // where each hero stands round the fire: [x, y, scale]
  const SPOT = [[610, 690, .7], [705, 676, .68], [800, 670, .66], [895, 676, .68], [990, 690, .7], [520, 762, .85], [1080, 762, .85], [600, 862, 1], [1000, 862, 1], [1170, 836, .95]];
  const order = DN_CLS_ORDER.map((k, i) => [k, SPOT[[2, 1, 3, 0, 4, 5, 6, 7, 8, 9][i]]]).sort((a, b) => a[1][1] - b[1][1]);
  const squeeze = innerWidth < 760 ? .8 : 1;
  const heroes = order.map(([k, [x0, y, s]]) => { const x = 800 + (x0 - 800) * squeeze; return `<g class="dn-camph${k === cls ? ' sel' : ''}" data-gsx="cls" data-v="${k}" role="button" tabindex="0" aria-label="${DN_CLS[k].n}" aria-pressed="${k === cls}" transform="translate(${x} ${y}) scale(${s}) scale(${x > 800 ? -1 : 1} 1)">
      ${k === cls ? '<ellipse cy="4" rx="50" ry="12" fill="#ffd34d" opacity=".35"/>' : ''}${dnHero(k)}<rect x="-46" y="-180" width="92" height="186" fill="transparent"/></g>`; }).join('');
  const bram = `<g transform="translate(200 846)"><path d="M-70 0 L70 -10 L72 6 L-68 14Z" fill="#5a3a1e" stroke="${DN_OL}" stroke-width="3"/>
    <g transform="translate(0 -6)"><path d="M-20 -6 Q-22 -60 0 -64 Q22 -60 20 -6Z" fill="#5a4a3a" stroke="${DN_OL}" stroke-width="3"/><path d="M-12 -4 L-30 6 M12 -4 L34 8" stroke="#3a2e24" stroke-width="10" stroke-linecap="round"/>
    <path d="M-6 -72 V-62 H6 V-72Z" fill="#d9a878" stroke="${DN_OL}" stroke-width="2"/><circle cy="-86" r="16" fill="#d9a878" stroke="${DN_OL}" stroke-width="3"/><path d="M-12 -80 Q0 -56 12 -80 Q0 -72 -12 -80Z" fill="#b8b8b8" stroke="${DN_OL}" stroke-width="2"/>
    <path d="M-2 -96 L-12 -82" stroke="${DN_OL}" stroke-width="2.5"/><circle cx="-7" cy="-88" r="4" fill="${DN_OL}"/><circle cx="6" cy="-88" r="2" fill="${DN_OL}"/><path d="M-15 -94 Q0 -110 15 -94" fill="#8a8a8a" stroke="${DN_OL}" stroke-width="2"/>
    <path d="M18 -52 Q34 -40 40 -30" stroke="#5a4a3a" stroke-width="9" fill="none" stroke-linecap="round"/><g transform="translate(44 -26)"><path d="M-8 -10 H8 V10 H-8Z" fill="#ffd34d" opacity=".9" stroke="${DN_OL}" stroke-width="2.5"/><path d="M-6 -14 H6" stroke="${DN_OL}" stroke-width="3"/><circle r="30" fill="#ffd34d" opacity=".12"/></g></g></g>`;
  const fire = `<g transform="translate(800 790)"><circle cy="-30" r="260" fill="#ff9a3d" opacity=".1"/><circle cy="-30" r="140" fill="#ffb347" opacity=".12"/>
    <path d="M-52 6 L52 -8 M-52 -8 L52 6" stroke="#5a3a1e" stroke-width="13" stroke-linecap="round"/>${[-40, -20, 0, 20, 40].map((x, i) => `<circle cx="${x}" cy="${i % 2 ? 10 : 12}" r="9" fill="#6a6a72" stroke="${DN_OL}" stroke-width="2"/>`).join('')}
    <path class="dn-fl" d="M0 -90 C34 -46 28 -12 0 -4 C-28 -12 -34 -46 0 -90Z" fill="#ff7a2a"/><path class="dn-fl" d="M0 -60 C16 -36 14 -16 0 -10 C-14 -16 -16 -36 0 -60Z" fill="#ffd34d"/>
    ${[0, 1, 2, 3, 4].map(i => `<circle class="dn-spark" cx="${-20 + i * 10}" cy="-60" r="2.5" fill="#ffd34d" style="animation-delay:${-i * .5}s"/>`).join('')}</g>`;
  const scene = `<svg class="gm-mscene" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-label="The delvers’ camp at the dungeon mouth: a fire, ten heroes around it, and stairs going down into the dark">
    <defs><linearGradient id="dnSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a0c1e"/><stop offset=".7" stop-color="#1c2240"/><stop offset="1" stop-color="#2a2a44"/></linearGradient></defs>
    <rect width="1600" height="900" fill="url(#dnSky)"/>${Array.from({length: 60}, (_, i) => `<circle cx="${(i * 263) % 1600}" cy="${(i * 97) % 420}" r="${i % 5 ? 1.3 : 2.2}" fill="#e8ecff" opacity="${.4 + (i % 3) * .2}"/>`).join('')}
    <circle cx="300" cy="140" r="44" fill="#f4f0dc"/><circle cx="318" cy="128" r="40" fill="#141a34"/>
    ${Array.from({length: 22}, (_, i) => { const x = i * 80 - 20, h = 140 + (i * 37) % 90; return `<path d="M${x} 640 L${x + 40} ${640 - h} L${x + 80} 640Z" fill="#0e1424"/>`; }).join('')}
    <path d="M1180 900 L1240 420 Q1320 300 1460 330 Q1580 360 1600 420 V900Z" fill="#2a2a36" stroke="#14141e" stroke-width="5"/>
    <path d="M1330 640 V520 Q1400 440 1470 520 V640Z" fill="#06060c" stroke="#4a4a5a" stroke-width="8"/>
    ${[0, 1, 2, 3, 4].map(i => `<rect x="${1300 - i * 22}" y="${640 + i * 26}" width="${200 + i * 44}" height="26" fill="${i % 2 ? '#3a3a48' : '#46465a'}" stroke="#14141e" stroke-width="3"/>`).join('')}
    <path d="M0 900 V700 Q400 650 800 680 Q1100 700 1240 690 L1200 900Z" fill="#1e2a1e"/><path d="M0 900 V760 Q500 720 1300 760 V900Z" fill="#243220"/>
    ${fire}${bram}${heroes}</svg>`;
  const lantern = '<svg viewBox="0 0 32 40"><path d="M16 1 V5" stroke="#3a2a1a" stroke-width="2"/><path d="M10 6 H22 L24 10 H8Z" fill="#4a3a2a" stroke="#1a1420" stroke-width="1.5"/><rect class="gl" x="9" y="10" width="14" height="20" rx="3" fill="#ffd34d" stroke="#1a1420" stroke-width="1.5"/><path d="M8 30 H24 L22 34 H10Z" fill="#4a3a2a" stroke="#1a1420" stroke-width="1.5"/></svg>';
  const abl = C.start.map(a => GB_DN_AB(a)).filter(Boolean);
  return `<div class="gm-menu gm-mdun">${scene}
    <div class="gm-mhud"><button class="gm-mback" data-gx="leave">← Back to games</button></div>
    <div class="gm-mat dn-c-bram"><div class="gm-msay gm-mbub"><div><b>Old Bram</b>
      <p>Pull up a log. Lost this eye on floor six, so listen. Down there you fight with what you know. Get it right and your blow lands. Get it right fast and it lands hard. Get it wrong and you leave yourself open.</p>
      <p>Pick who’s going down. Grab the lanterns you want lit. And watch for the big ones every fifth floor.</p></div></div></div>
    <div class="gm-mat dn-c-pick"><b>${C.n}</b><span>${esc(C.line)}</span><small>${C.hp} health · ${cls === 'druid' ? 'bear, wolf and owl forms' : C.res} · ${abl.join(', ')}</small></div>
    <div class="gm-mat dn-c-rack" id="gsSrc"><b class="gm-mh">Lanterns</b>${gmMenuSrc(g, {ic: lantern, all: ['Light them all', 'Put them all out']})}</div>
    <div class="gm-mat dn-c-depth"><b class="gm-mh">How deep</b><div>${[['3 floors', 3], ['5 floors', 5], ['10 floors', 10], ['Endless', 'endless']].map(([l, v]) => `<button class="dn-tab${String(dv) === String(v) || (dv == null && v === 5) ? ' on' : ''}" data-gsx="depth" data-v="${v}" aria-pressed="${String(dv) === String(v)}">${l}</button>`).join('')}</div>${rec.best ? `<small>Your deepest: floor ${rec.best}${rec.endless ? ` · Endless record: floor ${rec.endless}` : ''}</small>` : ''}</div>
    <div class="gm-mat dn-c-go gm-mgo"><button class="gm-mstart" data-gsgo>Walk down the stairs</button><small id="gsN" data-unit="questions lit" data-few="Light lanterns with at least # questions"></small></div>
  </div>`;
};
GM_MENU['dungeon-run'].skip = g => { const all = store.get('fb.dun', {}) || {}; return !!all[g.id]; };

// What Dungeon run is: a roguelike delve, room by room, with a hero you pick. Its music, one song for each place:
// The camp, in words: warm, crackling, old stories by the fire with danger at the edges; a lone cello over a hand-drum
//   heartbeat, D minor, a slow 3/4.
// Exploring, in words: wary, echoing, footsteps in the dark; a plucked cello walking over a low bowed bass, water
//   dripping, A phrygian (the dark flat second), slow and sparse.
// A fight, in words: determined, steady, a duel by torchlight, calm enough to think; a bowed cello figure and timpani,
//   C minor, a medium walking pace.
// A boss, in words: dread and grandeur; a high cello line, a gong at each turn of the phrase, timpani rolls over a
//   bowed bass, G minor, a heavy 6/8.
// A campfire room, in words: relief, a breath between fights; gentle plucked cello and hand drum, F major.
GM_MUSIC['dungeon-run'] = {
  menu: {
    bpm: 76, n: 12, lead: 'cello', leadVol: .9, vol: .85, bassType: 'bow', bass: [[0, 0, 12]],
    chords: ['Dm', 'Bb', 'C', 'A', 'Dm', 'Gm', 'A', 'Dm'],
    mel: ['A4:6 D5:3 F5:3', 'F5:6 D5:3 Bb4:3', 'C5:4 E5:4 G5:4', 'E5:9 r:3', 'F5:3 E5:3 D5:3 A4:3', 'Bb4:6 D5:3 G5:3', 'E5:4 C#5:4 A4:4', 'D5:12'],
    drums: {H: 'x.....x..x..'}, drumVol: .5,
  },
  main: {
    bpm: 68, lead: 'pizz', leadVol: 1.1, vol: .85, bassType: 'bow', bass: [[0, 0, 16]],
    chords: ['Am', 'Bb', 'Am', 'G', 'Am', 'Bb', 'Dm', 'E'],
    mel: ['A3:4 C4:4 E4:4 C4:4', 'D4:4 F4:4 Bb3:8', 'A3:4 E4:4 C4:4 A3:4', 'G3:4 B3:4 D4:8', 'E4:4 C4:4 A3:4 E3:4', 'F3:4 Bb3:4 D4:8', 'F4:4 D4:4 A3:4 F3:4', 'E3:4 G#3:4 B3:8'],
    drums: {D: '.....x.......x..'}, drumVol: .7,
  },
  battle: {
    bpm: 104, lead: 'cello', leadVol: .85, vol: .9, bassType: 'bow', bass: [[0, 0, 8], [8, 7, 8]],
    arp: {at: [0, 2, 4, 6, 8, 10, 12, 14], lo: 48, v: .05, voice: 'pizz'},
    chords: ['Cm', 'Ab', 'Bb', 'G', 'Cm', 'Fm', 'Ab', 'G'],
    mel: ['G4:4 C5:4 Eb5:6 D5:2', 'C5:4 Ab4:4 F4:8', 'Bb4:4 D5:4 F5:6 Eb5:2', 'D5:8 B4:8', 'Eb5:4 G5:4 C5:8', 'F5:4 Ab5:4 C5:8', 'Eb5:4 C5:4 Ab4:8', 'B4:4 D5:4 G5:8'],
    drums: {T: 'x.......x.......'}, drumVol: .7,
  },
  boss: {
    bpm: 92, n: 12, lead: 'cello', leadVol: .95, vol: .95, bassType: 'bow', bass: [[0, 0, 6], [6, 7, 6]],
    chords: ['Gm', 'Eb', 'Cm', 'D', 'Gm', 'Eb', 'Ab', 'D'],
    mel: ['G5:6 Bb5:3 D6:3', 'Eb6:6 D6:3 Bb5:3', 'C6:3 Eb6:3 G6:6', 'F#6:9 r:3', 'G6:3 F6:3 D6:3 Bb5:3', 'Bb5:6 G5:3 Eb5:3', 'C6:3 Eb6:3 Ab6:6', 'F#6:6 D6:6'],
    drums: {G: 'x...........', T: 'x..x..x.xxx.'}, drumVol: .75,
  },
  rest: {
    bpm: 80, lead: 'pizz', leadVol: 1, vol: .8, bassType: 'bow', bass: [[0, 0, 16]],
    chords: ['F', 'C', 'Dm', 'Bb', 'F', 'C', 'Bb', 'F'],
    mel: ['A4:4 C5:4 F5:4 C5:4', 'G4:4 C5:4 E5:8', 'F4:4 A4:4 D5:4 A4:4', 'Bb4:4 D5:4 F5:8', 'C5:4 F5:4 A5:4 F5:4', 'E5:4 G5:4 C5:8', 'D5:4 Bb4:4 F4:4 D5:4', 'C5:16'],
    drums: {H: 'x.......x...x...'}, drumVol: .4,
  },
};
