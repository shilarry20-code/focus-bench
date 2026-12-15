/* ---------- Dungeon run: a roguelike delve ----------
   Pick a hero at the delvers' camp and go down floor by floor, room by room. Each floor is a grid of rooms in the dark:
   fights, elites, traps, chests, campfires, cells with other delvers to free, and the stairs down, with a boss every
   fifth floor. You start alone and build a party of up to three. Fights are a deck of cards made from the party's
   abilities: you draw by answering questions (as many as you like each turn) and play cards with energy while the
   foes show what they'll do next. Each class builds its own resource from how you answer. Normal
   fights give gold, experience and sometimes a stat or an item; elites and bosses give a boon. Each hero wears gear in
   nine slots. The run is saved per guide, so you can stop and pick it up again. */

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
    chief: {n: 'Goblin warchief', kind: 'goblin', col: '#7a3a2a', skin: '#8ab04a', col2: '#4a3a2a', crown: 1, size: 1.15, wep: 'axe', hp: 34, mv: [['atk', 7], ['multi', 3, 3], ['buff', 2]]},
    champ: {n: 'Skeleton champion', kind: 'skel', helm: '#8a8a92', size: 1.2, wep: 'blade', hp: 40, mv: [['atk', 9], ['block', 10], ['multi', 4, 2]]},
    queen: {n: 'Spider queen', body: 'spider', col: '#5a2a4a', col2: '#3a1a30', eye: '#ffd34d', size: 1.3, crown: 1, crownX: 14, crownY: -60, hp: 38, mv: [['poison', 4], ['multi', 3, 3], ['atk', 8]]},
    warlord: {n: 'Orc warlord', kind: 'orc', col: '#3a4a2a', skin: '#6a8a4a', col2: '#2a2a1a', crown: 1, size: 1.25, wep: 'axe', hp: 50, mv: [['atk', 12], ['buff', 3], ['block', 8]]},
    banshee: {n: 'Banshee', body: 'wraith', ghost: 'banshee', col: '#a8b8d8', eye: '#ff8aff', size: 1.15, hp: 36, mv: [['weak', 2], ['multi', 4, 3], ['atk', 8]]},
    // bosses
    ratking: {n: 'The Rat King', body: 'rat', col: '#6a5a4a', crown: 1, crownX: 50, crownY: -42, size: 1.9, hp: 72, boss: 1, mv: [['multi', 3, 4], ['atk', 10], ['buff', 2], ['block', 10]]},
    warden: {n: 'The Bone Warden', kind: 'skel', crown: 1, size: 1.55, wep: 'axe', hp: 110, boss: 1, mv: [['atk', 14], ['block', 14], ['multi', 6, 3], ['buff', 3]]},
    matriarch: {n: 'The Spider Matriarch', body: 'spider', col: '#2a2a3a', col2: '#14141e', eye: '#ff3a3a', crown: 1, crownX: 12, crownY: -68, size: 1.8, hp: 140, boss: 1, mv: [['poison', 6], ['multi', 5, 3], ['atk', 14]]},
    lich: {n: 'The Lich', kind: 'lich', robe: '#2a1e40', crown: 1, wep: 'staff', orb: '#6affd0', size: 1.45, hp: 170, boss: 1, mv: [['atk', 16], ['weak', 3], ['heal', 15], ['multi', 6, 3]]},
    dragon: {n: 'The Ashen Dragon', body: 'dragon', col: '#a8322d', col2: '#6a1a18', eye: '#ffe08a', size: .8, hp: 220, boss: 1, mv: [['atk', 20], ['multi', 7, 3], ['burn', 6], ['block', 15]]},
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
    vamp: {n: 'Vampiric', d: 'Everyone heals 1 for every right answer.', r: 1}, thorns: {n: 'Thorned', d: 'When a foe hits you, it takes 2 back.', r: 0},
    momentum: {n: 'Momentum', d: 'Three right answers in a row: +1 energy (once a turn).', r: 1}, keen: {n: 'Keen eye', d: '+10% critical chance.', r: 0},
    patience: {n: 'Patience', d: 'You have 3 seconds longer to answer fast.', r: 0}, gilded: {n: 'Gilded', d: '+50% gold.', r: 0},
    scholar: {n: 'Scholar’s luck', d: '+2 Insight.', r: 0}, steady: {n: 'Steady hands', d: 'Your first wrong answer each fight still draws a card.', r: 1},
    execute: {n: 'Executioner', d: 'Your hits deal 50% more to foes under a third of their health.', r: 1}, opening: {n: 'Opening move', d: 'The first ability you use each fight costs no energy.', r: 1},
    fortify: {n: 'Fortify', d: 'Block you don’t use carries over to your next turn (up to 10).', r: 1}, venom: {n: 'Venom', d: 'Every hit you land also poisons 1.', r: 1},
    blood: {n: 'Bloodlust', d: 'Each foe you defeat heals you 4.', r: 0}, overflow: {n: 'Overflow', d: 'Energy you don’t use at the end of a turn becomes 3 block each.', r: 2},
    giant: {n: 'Giant’s blood', d: '+15 max health.', r: 1}, echo: {n: 'Echo', d: 'Critical hits deal 2 extra damage.', r: 2},
    // one or two for each class
    w_unbreak: {n: 'Unbreakable', d: 'Each point of Rage also gives the warrior 1 block at the start of a turn.', r: 2, cls: 'warrior'},
    p_zeal: {n: 'Zealot', d: 'Holy power cap +3, and Smite deals 1 more per Holy power.', r: 1, cls: 'paladin'},
    r_twin: {n: 'Twin blades', d: 'Stab hits twice.', r: 1, cls: 'rogue'}, g_falcon: {n: 'Falconer', d: 'The hawk dives on every right answer, not only fast ones.', r: 2, cls: 'ranger'},
    z_pyro: {n: 'Pyromancer', d: 'Burn deals double damage.', r: 1, cls: 'wizard'}, c_martyr: {n: 'Martyr', d: 'Your heals also hurt a random foe for the same amount.', r: 2, cls: 'cleric'},
    d_primal: {n: 'Primal', d: 'Shifting form gives you 5 block.', r: 0, cls: 'druid'}, n_legion: {n: 'Bone legion', d: 'Your skeletons hit 3 harder.', r: 1, cls: 'necro'},
    b_encore: {n: 'Encore', d: 'A wrong answer only halves Tempo instead of ending it.', r: 1, cls: 'bard'}, m_flow: {n: 'Flowing', d: 'The monk’s free blows on fast answers deal 3 more.', r: 1, cls: 'monk'},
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
    const cls = slot === 'weapon' || slot === 'off' ? (Math.random() < .75 ? pick(D.party).cls : pick(DN_CLS_ORDER)) : null;
    const base = slot === 'weapon' ? pick(WEP[cls]) : slot === 'off' ? OFF[cls] : pick(BASE[slot]);
    const stats = {}; stats[MAIN[slot]] = roll(MAIN[slot], fl);
    const extra = Object.keys(DN_STAT).filter(k => k !== MAIN[slot]);
    for (let i = 0; i < [0, 1, 1, 2, 2][ri]; i++){ const k = pick(extra); stats[k] = (stats[k] || 0) + roll(k, fl); }
    if (ri) Object.keys(stats).forEach(k => stats[k] = Math.round(stats[k] * (1 + ri * .25)));
    const fx = ri >= 2 && Math.random() < (ri === 2 ? .45 : 1) ? pick(Object.keys(FX)) : null;
    return {id: 'i' + Date.now().toString(36) + rnd(100, 999), slot, base, name: `${pick(PREF[rar])} ${base.toLowerCase().replace(/^\w/, c => c.toUpperCase())}`, rar, ri, cls, stats, fx, lv: fl};
  }
  /* ---- the party: you start with one hero and meet the others on the way down ----
     A hero carries their own health, level, stats, gear, abilities and (for the druid) form. Gold, the bag and boons
     belong to the whole party. The hero at the front of the line takes most of the blows. */
  const PARTY_MAX = 3;
  const NAMES = ['Aldo', 'Bryn', 'Corin', 'Dagny', 'Edda', 'Fenn', 'Garr', 'Hale', 'Isolde', 'Jory', 'Kestrel', 'Lio', 'Maren', 'Nyx', 'Orrin', 'Pell', 'Quill', 'Rook', 'Sable', 'Thane', 'Ulla', 'Vesk', 'Wren', 'Yara'];
  const gearAll = h => SLOTS.map(s => h.gear[s]).filter(Boolean);
  const partyGear = () => D.party.flatMap(gearAll);
  // a boon the party holds, or an effect on a hero's gear (any hero's if none is named)
  const has = (k, h) => (D.boons || []).includes(k) || (h ? gearAll(h) : partyGear()).some(it => it.fx === k);
  const hasCls = (k, h) => (D.boons || []).includes(k) && BOON[k].cls === h.cls;
  function stat(h, k){ let v = (h.stats[k] || 0); gearAll(h).forEach(it => v += it.stats[k] || 0);
    if (k === 'crit' && has('keen')) v += 10; if (k === 'insight' && has('scholar')) v += 2; return v; }
  const luck = () => D ? Math.max(0, ...D.party.map(h => stat(h, 'luck'))) : 0;
  const maxHp = h => DN_CLS[h.cls].hp + h.lvHp + stat(h, 'vit') + (has('giant') ? 15 : 0);
  const resMax = h => h.cls === 'wizard' ? 6 + stat(h, 'focus') : h.cls === 'druid' ? 0 : DN_CLS[h.cls].max + stat(h, 'focus') + (hasCls('p_zeal', h) ? 3 : 0);
  const up = () => D.party.filter(h => h.hp > 0);
  const heroById = id => D.party.find(h => h.id === id);
  const nameOf = h => `${h.name} the ${DN_CLS[h.cls].n.toLowerCase()}`;
  const xpNeed = h => 20 * h.lv;
  function newHero(cls, lv){
    const used = D && D.party ? D.party.map(h => h.name) : [];
    const h = {id: 'h' + Date.now().toString(36) + rnd(10, 99), cls, name: pick(NAMES.filter(n => !used.includes(n))), lv: 1, xp: 0, lvHp: 0, stats: {}, gear: {}, abilities: DN_CLS[cls].start.slice(), form: 'bear', hp: 0};
    // someone met deeper down has already learned a thing or two
    for (let i = 1; i < (lv || 1); i++){ h.lv++; h.lvHp += 4; const n = DN_CLS[cls].learn.filter(a => !h.abilities.includes(a)); if (n.length && i % 2) h.abilities.push(pick(n)); }
    h.hp = maxHp(h); return h;
  }
  // a run saved before parties existed becomes a party of one
  function migrate(d){
    if (!d || d.party) return d;
    d.party = [{id: 'h1', cls: d.cls, name: pick(NAMES), lv: d.lv, xp: d.xp, lvHp: d.lvHp, stats: d.stats || {}, gear: d.gear || {}, abilities: d.abilities, form: d.form || 'bear', hp: d.hp}];
    ['cls', 'lv', 'xp', 'lvHp', 'stats', 'gear', 'abilities', 'form', 'hp'].forEach(k => delete d[k]); d.v = 2; return d;
  }

  /* ---- gear needs a hero ---- */
  const slotOf = (it, h) => it.slot === 'ring1' ? (h.gear.ring1 && !h.gear.ring2 ? 'ring2' : 'ring1') : it.slot;
  const canWear = (it, h) => !it.cls || it.cls === h.cls;
  const score = it => Object.entries(it.stats).reduce((s, [k, v]) => s + v * ({vit: .3, crit: .4}[k] || 1), 0) + (it.fx ? 3 : 0);
  const better = (it, h) => { if (!canWear(it, h)) return false; const cur = h.gear[slotOf(it, h)]; return !cur || score(it) > score(cur); };
  const anyBetter = it => D.party.some(h => better(it, h));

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
    Object.values(cells).forEach(c => [[1, 0], [0, 1]].forEach(([dx, dy]) => { const n = key(c.x + dx, c.y + dy); if (cells[n] && Math.random() < .18) links.add(lk(key(c.x, c.y), n)); }));
    const nb = k => [...links].filter(l => l.split('|').includes(k)).map(l => l.split('|').find(x => x !== k));
    const dist = {[key(...start)]: 0}, q = [key(...start)];
    while (q.length){ const k = q.shift(); nb(k).forEach(n => { if (dist[n] == null){ dist[n] = dist[k] + 1; q.push(n); } }); }
    const order = Object.keys(cells).sort((a, b) => dist[b] - dist[a]), far = order[0];
    const rooms = {}; Object.keys(cells).forEach(k => rooms[k] = {k, x: cells[k].x, y: cells[k].y, t: 'empty', seen: 0, done: 0});
    rooms[key(...start)].t = 'start'; rooms[key(...start)].done = 1; rooms[key(...start)].seen = 1;
    rooms[far].t = isBossFloor(fl) ? 'boss' : 'stairs';
    const rest = gmShuffle(Object.keys(rooms).filter(k => rooms[k].t === 'empty'));
    // someone to recruit: often early on, always on floors 2 and 4 while there's room in the party
    const room4 = D && D.party && D.party.length < PARTY_MAX;
    const ally = room4 && (fl === 2 || fl === 4 || Math.random() < (fl === 1 ? .5 : .35));
    const plan = [...(ally ? ['ally'] : []), 'fight', 'fight', 'fight', ...(fl > 1 ? ['fight'] : []), ...(fl > 1 || Math.random() < .3 ? ['elite'] : []), 'trap', ...(Math.random() < .6 ? ['trap'] : []), 'chest', ...(Math.random() < .5 ? ['chest'] : []), 'camp'];
    rest.forEach((k, i) => { if (plan[i]) rooms[k].t = plan[i]; });
    return {fl, rooms, links: [...links], at: key(...start)};
  }
  const roomNb = k => D.map.links.filter(l => l.split('|').includes(k)).map(l => l.split('|').find(x => x !== k));
  const reachable = k => !D.map.rooms[k].done && roomNb(k).some(n => D.map.rooms[n].done);
  const known = k => D.map.rooms[k].done || reachable(k);

  /* ---- starting a run ---- */
  function newRun(){
    const cls = DN_CLS[gmXopt(ID, 'cls')] ? gmXopt(ID, 'cls') : 'warrior', dv = gmXopt(ID, 'depth'), depth = dv === 'endless' ? 0 : +dv || 5;
    D = {v: 2, depth, floor: 1, gold: 0, bag: [], boons: [], party: [], kills: 0, rooms: 0, right: 0, seen: 0};
    D.party.push(newHero(cls)); D.map = genFloor(1); save();
  }

  /* ---- the bar along the top ---- */
  const gearLook = h => ({armor: h.gear.armor && h.gear.armor.rar, helm: h.gear.helm && h.gear.helm.rar, wep: h.gear.weapon && h.gear.weapon.rar, off: h.gear.off && h.gear.off.rar});
  const resName = h => h.cls === 'druid' ? {bear: 'Bear form', wolf: 'Wolf form', owl: 'Owl form'}[h.form] : DN_CLS[h.cls].res;
  const face = (h, extra) => `<svg class="dn-face" viewBox="-30 -178 64 64" aria-hidden="true">${dnHero(h.cls, gearLook(h))}</svg>`;
  function hud(){
    return `<div class="dn-hud"><button class="dn-btn dn-leave" data-gx="leave">← Leave</button>
      <div class="dn-plaque"><small>${DN_THEME[Math.min(4, Math.floor((D.floor - 1) / 3))].name}</small><b>${D.depth ? `Floor ${D.floor} <i>of ${D.depth}</i>` : `Floor ${D.floor}`}</b></div>
      <div class="dn-hparty">${D.party.map(h => `<span class="dn-hp1${h.hp <= 0 ? ' down' : ''}" title="${esc(nameOf(h))}">${face(h)}<span class="dn-hpb"><i style="width:${Math.max(0, h.hp) / maxHp(h) * 100}%"></i></span></span>`).join('')}</div>
      <span class="g-bar-sp"></span><span class="dn-gold"><i class="dn-coin"></i>${D.gold}</span>
      <button class="dn-btn" data-dg="gear">Equipment${D.bag.some(anyBetter) ? ' <em>new</em>' : ''}</button></div>`;
  }

  /* ---- the floor map: a top-down plan of the floor, lit where you've been ---- */
  function mapScreen(msg){
    D.state = 'map'; F = null; save();
    const M = D.map, cs = 120, pad = 30, W = GW * cs + pad * 2, H = GH * cs + pad * 2, px = r => pad + r.x * cs + cs / 2, py = r => pad + r.y * cs + cs / 2;
    const T = DN_THEME[Math.min(4, Math.floor((D.floor - 1) / 3))];
    // corridors first, then the chambers on top
    const cor = M.links.map(l => { const [a, b] = l.split('|').map(k => M.rooms[k]); if (!known(a.k) || !known(b.k)) return ''; const lit = a.done && b.done, hz = a.y === b.y;
      const x = Math.min(px(a), px(b)) - (hz ? 0 : 13), y = Math.min(py(a), py(b)) - (hz ? 13 : 0), w = hz ? Math.abs(px(a) - px(b)) : 26, h = hz ? 26 : Math.abs(py(a) - py(b));
      return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${lit ? T.fl : '#16131c'}" stroke="${DN_OL}" stroke-width="3"/>${lit ? `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#dnMapTile)" opacity=".5"/>` : ''}`; }).join('');
    const rooms = Object.values(M.rooms).map(r => { const kn = known(r.k), can = reachable(r.k), here = r.k === M.at;
      if (!kn) return '';
      const s = 84, x = px(r) - s / 2, y = py(r) - s / 2, ic = r.done ? (['stairs', 'boss'].includes(r.t) ? r.t : r.t === 'start' ? 'start' : 'empty') : can ? r.t : '';
      return `<g class="dn-rm${can ? ' can' : ''}${here ? ' here' : ''}${r.done ? ' done' : ''}"${can ? ` data-dg="go" data-k="${r.k}" role="button" tabindex="0" aria-label="${ROOMN[r.t] || 'Room'}"` : ''}>
        ${r.done ? `<circle cx="${px(r)}" cy="${py(r)}" r="70" fill="url(#dnTorchL)"/>` : ''}
        <rect x="${x - 6}" y="${y - 6}" width="${s + 12}" height="${s + 12}" rx="8" fill="${T.wallD}" stroke="${DN_OL}" stroke-width="3"/>
        <rect x="${x}" y="${y}" width="${s}" height="${s}" rx="4" fill="${r.done ? T.fl : '#1c1824'}"/>${r.done ? `<rect x="${x}" y="${y}" width="${s}" height="${s}" fill="url(#dnMapTile)" opacity=".6"/>` : ''}
        ${can ? `<rect class="dn-rmglow" x="${x - 6}" y="${y - 6}" width="${s + 12}" height="${s + 12}" rx="8" fill="none" stroke="#e8b93a" stroke-width="4"/>` : ''}
        ${ic && !here ? `<g transform="translate(${px(r)} ${py(r)}) scale(2)">${DN_ICON[ic] || ''}</g>` : ''}
        ${here ? up().slice(0, 3).map((h, i, a) => `<g transform="translate(${px(r) + (i - (a.length - 1) / 2) * 24} ${py(r) + 32}) scale(.34)">${dnHero(h.cls, gearLook(h))}</g>`).join('') : ''}</g>`; }).join('');
    // fog: soft clouds over everything you haven't found
    // fog: drifting mist over the parts you haven't found (the found rooms cut holes in it)
    const holes = Object.values(M.rooms).filter(r => known(r.k)).map(r => `<circle cx="${px(r)}" cy="${py(r)}" r="${r.done ? 86 : 64}" fill="#000"/>`).join('');
    // fit the plan into the screen beside the party column, and let the stone and fog run out to every edge
    const n = narrow(), sw = innerWidth, sh = innerHeight, side = n ? 0 : 360, top = n ? 0 : 70, avW = sw - side - 40, avH = (n ? sw * .9 : sh - top - 70);
    const k = Math.min(avW / W, avH / H), vbW = n ? W + 20 : sw / k, vbH = n ? H + 20 : sh / k, vbX = n ? -10 : -((avW / k - W) / 2 + 20 / k), vbY = n ? -10 : -((avH / k - H) / 2 + top / k);
    S.innerHTML = `<div class="dn dn-map dn-full">${hud()}<div class="dn-mapw">
      <div class="dn-mapbox"><svg class="dn-mapsvg" viewBox="${vbX.toFixed(1)} ${vbY.toFixed(1)} ${vbW.toFixed(1)} ${vbH.toFixed(1)}" aria-label="The floor. Rooms you can walk into have a gold edge.">
        <defs><pattern id="dnMapTile" width="20" height="20" patternUnits="userSpaceOnUse"><rect width="20" height="20" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="1.5"/></pattern>
          <filter id="dnFogF" x="0" y="0" width="1" height="1" filterUnits="objectBoundingBox"><feTurbulence type="fractalNoise" baseFrequency=".008 .014" numOctaves="4" seed="${D.floor}"/><feColorMatrix values="0 0 0 0 .2  0 0 0 0 .18  0 0 0 0 .26  0 0 0 1.6 -.35"/></filter>
          <radialGradient id="dnHole"><stop offset=".55" stop-color="#000"/><stop offset="1" stop-color="#fff"/></radialGradient>
          <mask id="dnFogM"><rect x="${vbX - 60}" y="${vbY - 60}" width="${vbW + 120}" height="${vbH + 120}" fill="#fff"/>${holes.replace(/fill="#000"/g, 'fill="url(#dnHole)"')}</mask></defs>
        <rect x="${vbX - 10}" y="${vbY - 10}" width="${vbW + 20}" height="${vbH + 20}" fill="#0c0a12"/>${cor}${rooms}<g mask="url(#dnFogM)" pointer-events="none"><rect class="dn-fog" x="${vbX - 60}" y="${vbY - 40}" width="${vbW + 120}" height="${vbH + 80}" filter="url(#dnFogF)"/><rect x="${vbX}" y="${vbY}" width="${vbW}" height="${vbH}" fill="#120e1a" opacity=".35"/></g></svg>
        <p class="dn-say">${msg || floorLine()}</p></div>
      <aside class="dn-side">${D.party.map(partyCard).join('')}${D.party.length < PARTY_MAX ? `<p class="dn-hint">${D.party.length === 1 ? 'You’re on your own for now. Other delvers got stuck down here. Find them and they’ll join you.' : 'Room for one more. Keep an eye out.'}</p>` : ''}
        ${D.boons.length ? `<div class="dn-abl"><small>Boons</small>${D.boons.map(b => `<span class="dn-boon r${BOON[b].r}" title="${esc(BOON[b].d)}">${esc(BOON[b].n)}</span>`).join('')}</div>` : ''}</aside></div></div>`;
  }
  const ROOMN = {fight: 'Something stirs', elite: 'A strong foe', boss: 'The lair', trap: 'A narrow passage', chest: 'A chest', camp: 'A campfire', stairs: 'Stairs down', empty: 'An empty room', start: 'Where you came in', ally: 'Someone calling for help'};
  const floorLine = () => D.floor === 1 ? 'Cold air comes up from below. The torches only reach so far.' : isBossFloor(D.floor) ? 'Something big is breathing at the end of this floor.' : pick(['Water drips somewhere in the dark.', 'Old bones crunch under your boots.', 'You hear claws on stone, then nothing.', 'The air is thicker down here.']);
  function partyCard(h, i){
    const sts = Object.keys(DN_STAT).map(k => [k, stat(h, k)]).filter(([, v]) => v), down = h.hp <= 0;
    return `<div class="dn-pc${down ? ' down' : ''}"><svg class="dn-pcart" viewBox="-70 -200 140 210" aria-hidden="true">${dnHero(h.cls, gearLook(h))}</svg>
      <div class="dn-pcb"><b>${esc(h.name)}</b><small>${DN_CLS[h.cls].n} · level ${h.lv}${i === 0 && !down ? ' · in front' : ''}</small>
        <span class="dn-bar hp"><i style="width:${Math.max(0, h.hp) / maxHp(h) * 100}%"></i><em>${down ? 'Down' : `${h.hp} / ${maxHp(h)}`}</em></span>
        <span class="dn-bar xp" title="Experience"><i style="width:${Math.min(100, h.xp / xpNeed(h) * 100)}%"></i></span>
        ${sts.length ? `<div class="dn-stats">${sts.map(([k, v]) => `<span title="${esc(DN_STAT_D[k])}"><b>${k === 'crit' ? v + '%' : '+' + v}</b>${DN_STAT[k]}</span>`).join('')}</div>` : ''}
        <div class="dn-abl">${h.abilities.map(a => `<span title="${esc(abDesc(h, AB[a]))}">${esc(AB[a].n)}</span>`).join('')}</div>
        ${i > 0 && !down ? `<button class="dn-mini" data-dg="lead" data-h="${h.id}">Put in front</button>` : ''}</div></div>`;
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
    if (r.t === 'ally') return allyRoom(r);
    mapScreen(pick(['Nothing here but dust and an old torch bracket.', 'An empty room. Somebody carved their initials in the wall.', 'Quiet. Too quiet, maybe.']));
  }
  const narrow = () => innerWidth < 760;
  /* ---- the stage: the room's floor seen from above at an angle, everyone on a pad ----
     The party stands on the left (the one in front nearest the foes), the foes on the right. Things further back
     are smaller, and everything is drawn back to front. */
  const HSLOT = [[580, 410], [350, 295], [430, 525]];
  const FSLOT = [null, [[900, 410]], [[870, 305], [1030, 500]], [[860, 410], [1000, 295], [1080, 515]], [[840, 300], [850, 505], [1020, 295], [1100, 490]]];
  const SKSLOT = [[680, 300], [700, 525], [730, 410]];
  const heroK = y => dnDepth(y) * 1.16;
  function partyUnits(opts = {}){
    return (opts.all ? D.party : up()).map((h, i) => { const [x, y] = HSLOT[i] || HSLOT[2];
      return {x, y, id: h.id, h, svg: `<g class="dn-ph${opts.act === h.id ? ' dn-lunge' : ''}${h.hp <= 0 ? ' down' : ''}" transform="translate(${x} ${y}) scale(${heroK(y).toFixed(3)})"><g>${dnHero(h.cls, {...gearLook(h), form: F && h.cls === 'druid' ? h.form : null})}</g></g>`}; });
  }
  const unitAt = (x, y, svg, k) => ({x, y, svg: `<g transform="translate(${x} ${y}) scale(${(k || 1) * dnDepth(y)})">${svg}</g>`});
  // the whole screen is the room: on a computer the picture fills it and everything else sits on top of it;
  // on a phone the room fills the width and the rest sits under it
  function stage(kind, units, bars, pads){
    const n = narrow();
    return `<div class="dn-world"><svg class="dn-scene" viewBox="${n ? '280 110 900 560' : '0 0 1280 760'}" preserveAspectRatio="${n ? 'xMidYMid meet' : 'xMidYMid slice'}" aria-hidden="true">${dnArena(kind, D.floor, pads || units.filter(u => u.h).map(u => ({x: u.x, y: u.y})))}${units.slice().sort((a, b) => a.y - b.y).map(u => u.svg).join('')}${bars || ''}</svg></div>`;
  }
  // a slim health bar under someone's feet, drawn in the picture so it never floats over anyone else
  const svgT = (t, x, y, sz, c, w) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${sz}" font-weight="${w || 800}" fill="${c || '#fff'}" stroke="#0d0a12" stroke-width="3" paint-order="stroke" font-family="Figtree,sans-serif">${esc(String(t))}</text>`;
  function barSvg(x, y, frac, val, foe, block, sts, name){
    const w = 84, st = Object.keys(sts || {}).filter(k => sts[k]).map(k => `${STN[k]} ${sts[k]}`).join(' · ');
    return `<g transform="translate(${x} ${y + 14})" pointer-events="none"><rect x="${-w / 2}" y="0" width="${w}" height="12" rx="6" fill="#1a0e12" stroke="#0d0a12" stroke-width="2.5"/>
      <rect x="${-w / 2 + 2}" y="2" width="${Math.max(0, (w - 4) * frac).toFixed(1)}" height="8" rx="4" fill="${foe ? '#e5484d' : '#5ac85a'}"/>${svgT(val, 0, 10.5, 10.5)}
      ${block ? `<g transform="translate(${-w / 2 - 12} 6)"><path d="M0 -10 L9 -7 V1 Q9 8 0 12 Q-9 8 -9 1 V-7Z" fill="#8fb8e8" stroke="#0d0a12" stroke-width="2"/>${svgT(block, 0, 4.5, 10, '#1a1420')}</g>` : ''}
      ${name ? svgT(name, 0, 27, 12, foe ? '#ffd0c8' : '#f3e6c4', 700) : ''}${st ? svgT(st, 0, name ? 41 : 27, 10.5, '#c8bcd8', 700) : ''}</g>`;
  }
  // the room you're standing in, dimmed, behind rewards and the equipment
  function backdrop(){
    const r = D.map && D.map.rooms[D.map.at], t = r ? r.t : 'fight', kind = ['boss', 'elite', 'camp', 'trap', 'chest', 'stairs'].includes(t) ? t : 'fight';
    return stage(kind, partyUnits({all: true})).replace('class="dn-world"', 'class="dn-world dn-dim"');
  }
  function roomFrame(kind, extra, panel, opts = {}){
    const ps = partyUnits(opts), bars = ps.map(p => barSvg(p.x, p.y, Math.max(0, p.h.hp) / maxHp(p.h), Math.max(0, p.h.hp), false, 0, null, p.h.name)).join('');
    S.innerHTML = `<div class="dn dn-room dn-full">${stage(kind, ps.concat(extra || []), bars)}${hud()}
      <div class="dn-ui"><div class="dn-ui-panel" id="dnPanel">${panel}</div></div></div>`;
  }
  // ask a question in the panel's host; done(res)
  function ask(host, fmt, done, tag){
    const ins = Math.max(0, ...up().map(h => stat(h, 'insight'))), spd = Math.max(0, ...up().map(h => stat(h, 'speed')));
    const it = gfMake(fmt), opts = {tag, fastAdd: spd + (has('patience') ? 3 : 0)};
    D.seen++;
    gfShow(host, it, res => { if (res.ok) D.right++; done(res); }, opts);
    // insight: now and then one wrong choice is ruled out
    if ((it.fmt === 'pick' || (it.fmt === 'tf' && it.real)) && Math.random() < ins * .08){
      const q = it.q, wrong = [...host.querySelectorAll('[data-gfa]')].filter(b => +b.dataset.gfa !== q.ok);
      if (wrong.length > 1){ const b = pick(wrong); b.disabled = true; b.classList.add('dn-cut'); }
    }
  }
  const hasCl = c => up().some(h => h.cls === c);

  function trapRoom(){
    const fmt = pick(['order', 'spot']), dmg = 3 + D.floor;
    let tries = hasCl('rogue') ? 2 : 1;
    const kind = pick(['A pressure plate clicks underfoot. Spikes start to rise.', 'Darts hiss in the walls. Everyone freezes.', 'The floor ahead is cracked through. One wrong step and it goes.']);
    roomFrame('trap', [], `<p class="dn-say">${kind}${tries > 1 ? ` ${esc(up().find(h => h.cls === 'rogue').name)} has done this before: you get two tries.` : ''}</p><div id="dnQ"></div>`);
    const run = () => ask(S.querySelector('#dnQ'), fmt, res => {
      if (res.ok){ const g = rnd(6, 10) + D.floor; addGold(g); mapScreen(`You all get through without a scratch, and find ${g} gold someone else dropped.`); return; }
      if (--tries > 0){ S.querySelector('.dn-say').textContent = 'A foot slips. Steady. Try again.'; setTimeout(() => { if (GMR === R) run(); }, 900); return; }
      up().forEach(h => hurt(h, dmg)); if (!up().length) return death(); mapScreen(`The trap catches everyone: ${dmg} damage each.`);
    }, 'Get past it');
    run();
  }
  function chestRoom(){
    roomFrame('chest', [unitAt(900, 410, dnChest(false), 1.25)], `<p class="dn-say">An old chest, its lock rusted shut.</p><div id="dnQ"></div>`);
    ask(S.querySelector('#dnQ'), 'pick', res => {
      const g = rnd(8, 14) + D.floor * 2;
      if (!res.ok){ addGold(Math.round(g / 2)); mapScreen(`The lock won’t give. You pry a few coins out of the gap: ${Math.round(g / 2)} gold.`); return; }
      addGold(g); const it = makeItem(D.floor, 1); D.bag.push(it); save();
      loot(`The lock clicks open.`, {gold: g, item: it}, () => mapScreen());
    }, 'Pick the lock');
  }
  function campRoom(){
    const down = D.party.filter(h => h.hp <= 0);
    roomFrame('camp', [], `<p class="dn-say">Someone left a fire burning. It’s warm, and it’s quiet.${down.length ? ` ${down.map(h => esc(h.name)).join(' and ')} could get back on their feet here.` : ''}</p>
      <div class="dn-acts"><button class="dn-go" data-dg="rest">Rest <small>everyone heals a third${down.length ? ', the fallen get up' : ''}</small></button><button class="dn-go alt" data-dg="train">Train <small>answer to raise a stat</small></button></div><div id="dnQ"></div>`, {all: true});
  }
  function stairsRoom(){
    if (D.depth && D.floor >= D.depth) return victory();
    roomFrame('stairs', [], `<p class="dn-say">Steps go down into the dark. It gets colder the further they go.</p>
      <div class="dn-acts"><button class="dn-go" data-dg="down">Go down to floor ${D.floor + 1}</button><button class="dn-go alt" data-dg="map">Look around first</button></div>`);
  }
  function descend(){ D.floor++; D.map = genFloor(D.floor); save(); mapScreen(); gmEvent(S, {icon: 'flag', kicker: D.depth ? `Floor ${D.floor} of ${D.depth}` : `Floor ${D.floor}`, title: isBossFloor(D.floor) ? 'A lair floor' : 'Deeper', tone: isBossFloor(D.floor) ? 'gold' : 'info', ms: 1300}); }

  // someone stuck down here: free them and they join
  const PLEA = {
    warrior: 'Get me out and I’ll stand in front of you. That’s what I’m for.',
    paladin: 'The light sent you. Or luck did. Either way, the lock’s on your side.',
    rogue: 'I’d pick it myself, but they took my picks. Funny, that.',
    ranger: 'Three days in here. I can still hit a rat at forty paces. Let me prove it.',
    wizard: 'Careful with that lock. I warded it before they caught me, and I don’t remember how.',
    cleric: 'You’re bleeding. Let me out and I’ll see to it.',
    druid: 'Nothing but stone down here. I can’t hear a single root. Please.',
    necro: 'Don’t look at me like that. The dead down here are on our side, if you let me ask them.',
    bard: 'Free me and I’ll write you a song. A short one. With your names spelled right.',
    monk: 'I sat down to wait for help. It has been a while.',
  };
  function allyRoom(r){
    const have = D.party.map(h => h.cls), cls = r.cls || pick(DN_CLS_ORDER.filter(c => !have.includes(c)));
    r.cls = cls; save();
    if (D.party.length >= PARTY_MAX) return mapScreen('Someone was kept in a cell here. The door hangs open now.');
    const lv = Math.max(1, Math.round(D.party.reduce((s, h) => s + h.lv, 0) / D.party.length) - 1), nh = newHero(cls, lv);
    // the cell: the prisoner behind a row of bars, a padlock on the door
    const cell = unitAt(920, 410, `<g transform="scale(-1.15 1.15)">${dnHero(cls)}</g>${Array.from({length: 7}, (_, i) => `<rect x="${-96 + i * 32}" y="-236" width="9" height="240" rx="3" fill="url(#dnMetal)" stroke="${DN_OL}" stroke-width="2.5"/>`).join('')}${dnN('M-104 -242 H104 V-228 H-104Z', '#5a5662', 3)}${dnN('M-104 -100 H104 V-88 H-104Z', '#5a5662', 3)}<g transform="translate(72 -112)">${dnN('M-10 -4 Q-10 -18 0 -18 Q10 -18 10 -4', 'none', 4)}${dnN('M-13 -4 H13 V14 H-13Z', '#8a6a3a', 2.5)}</g>`);
    roomFrame('fight', [cell], `<p class="dn-say"><b>${esc(nh.name)}, a ${DN_CLS[cls].n.toLowerCase()}:</b> “${esc(PLEA[cls])}”</p><div class="dn-acts"><button class="dn-go" data-dg="free">Pick the lock</button><button class="dn-go alt" data-dg="map">Leave them</button></div><div id="dnQ"></div>`);
    R.ally = nh;
  }

  /* ---- gold, harm and healing ---- */
  function addGold(n){ D.gold += Math.round(n * (1 + (has('gilded') ? .5 : 0) + (has('gold') ? .3 : 0) + luck() * .05)); }
  function hurt(h, n){ h.hp = Math.max(0, h.hp - n); }
  function heal(h, n){ if (h.hp > 0) h.hp = Math.min(maxHp(h), h.hp + n); }

  /* ---- combat: a deck of cards ----
     Every hero's abilities are cards in one shared deck (their first two twice). Each turn you get 3 energy and draw
     3 cards. Answering questions draws more: a quick one (true or false) draws 1, a normal question 2, a hard one
     (match, order or build) 2 and gives 1 energy, and a fast answer draws 1 more and makes your next hit critical.
     You can answer as many as you like before you end the turn: the more you answer, the more you can choose from.
     Playing a card costs its energy; at the end of the turn your hand goes to the discard pile, and when the draw
     pile runs out the discards are shuffled back in. */
  const READY = {tf: {n: 'Quick', c: 1, e: 0, d: 'true or false'}, pick: {n: 'Question', c: 2, e: 0, d: 'pick the answer'}, hard: {n: 'Hard', c: 2, e: 1, d: 'match, order or build'}};
  const HAND_MAX = 10;
  function buildDeck(){
    let n = 0; const cards = [];
    const solo = up().length === 1;
    // a lone hero carries more copies, so a deck is never too thin to draw from
    up().forEach(h => h.abilities.forEach((id, i) => { const k0 = h.cls === 'druid' ? (solo ? 2 : 1) : i < 2 ? (solo ? 3 : 2) : solo ? 2 : 1; for (let k = 0; k < k0; k++) cards.push({c: 'c' + (n++), h: h.id, id}); }));
    return gmShuffle(cards);
  }
  function drawN(n){
    let got = 0;
    for (let i = 0; i < n; i++){
      if (!F.draw.length){ if (!F.disc.length) break; F.draw = gmShuffle(F.disc); F.disc = []; }
      const c = F.draw.pop(); if (F.hand.length >= HAND_MAX){ F.disc.push(c); continue; } F.hand.push(c); got++;
    }
    return got;
  }
  function foe(id, fl){ const b = FOE[id]; return {id, n: b.n, hp: scaleHp(b.hp, fl), max: scaleHp(b.hp, fl), st: {}, mv: 0, intent: null, base: b}; }
  const U = h => F.u[h.id] || (F.u[h.id] = {block: 0, st: {}, res: h.cls === 'necro' ? 2 : h.cls === 'wizard' ? 3 : 0});
  function startFight(kind){
    const fl = D.floor, t = tierOf(fl), list = [], ps = up().length;
    if (kind === 'boss') list.push(foe(BOSSES[Math.min(BOSSES.length - 1, Math.floor((fl - 5) / 5)) % BOSSES.length], fl + Math.max(0, Math.floor((fl - 25) / 5)) * 3));
    else if (kind === 'elite') list.push(foe(pick(ELITES[t]), fl));
    else { const n = Math.min(4, (fl < 2 ? rnd(1, 2) : rnd(1, 3)) + (ps >= 3 ? 1 : 0)); for (let i = 0; i < n; i++) list.push(foe(pick(TIER[t]), fl)); }
    // a bigger party meets tougher foes
    if (ps > 1) list.forEach(f => { f.hp = f.max = Math.round(f.max * (1 + (ps - 1) * (kind === 'fight' ? .25 : .45))); });
    F = {kind, foes: list, u: {}, nrg: 0, turn: 0, tgt: 0, phase: 'act', streak: 0, wrongs: 0, firstUsed: false, firstHit: false, sharp: false, nrgNext: 0, skel: [], draw: [], hand: [], disc: []};
    F.draw = buildDeck();
    up().forEach(h => { const u = U(h); if (has('iron')) u.block += 8; if (has('startblock', h)) u.block += 6; });
    list.forEach(intent);
    D.state = 'fight'; save();
    myTurn(true);
  }
  // what a foe will do next, and to whom: the one in front, or now and then someone further back
  function intent(f){
    const mv = f.base.mv, i = Math.random() < .7 ? f.mv % mv.length : rnd(0, mv.length - 1); f.mv++;
    const [k, n, x] = mv[i], fl = D.floor, u = up();
    f.intent = {k, n: ['atk', 'multi'].includes(k) ? scaleDmg(n, fl) : k === 'block' ? n + Math.floor(fl / 2) : k === 'heal' ? n + fl : n, x,
      who: ['atk', 'multi', 'poison', 'burn', 'weak'].includes(k) && u.length > 1 && Math.random() < .35 ? pick(u.slice(1)).id : 'front'};
  }
  const alive = () => F.foes.filter(f => f.hp > 0);
  const targetOf = f => { const w = f.intent && f.intent.who; const h = w && w !== 'front' ? heroById(w) : null; return h && h.hp > 0 ? h : up()[0]; };
  function myTurn(first){
    F.turn++; F.momentum = false; F.first = !!first; F.phase = 'act'; F.sharp = false; F.acted = null; F.asked = 0;
    for (const h of up()){ const u = U(h);
      if (!has('fortify')) u.block = 0; else u.block = Math.min(10, u.block);
      if (hasCls('w_unbreak', h)) u.block += u.res;
      delete u.st.thorns; u.shifted = false;
      if (h.cls === 'wizard' && !first) u.res = Math.min(resMax(h), u.res + 2);
      if (u.st.poison){ hurt(h, u.st.poison); u.st.poison--; if (!u.st.poison) delete u.st.poison; }
      tick(u, 'weak');
    }
    if (!up().length) return death();
    F.nrg = 3 + (first && (has('quick') || has('nrg1')) ? 1 : 0) + F.nrgNext; F.nrgNext = 0;
    drawN(3);
    fightScreen(first ? fightLine() : '');
  }
  const tick = (u, k) => { if (u.st[k]){ u.st[k]--; if (!u.st[k]) delete u.st[k]; } };
  // answering to draw: as many questions as you like in a turn
  function ready(v){
    if (!F || F.phase !== 'act' || F.busy) return;
    F.phase = 'asking'; F.busy = true;
    const fmt = v === 'hard' ? pick(['match', 'order', 'build']) : v;
    fightScreen(v === 'tf' ? 'Quick, now.' : v === 'pick' ? 'Steady. Think it through.' : 'The hard way. Take your time.');
    ask(S.querySelector('#dnQ'), fmt, res => setTimeout(() => { if (GMR !== R || !F) return; F.busy = false; answered(v, res); }, res.ok ? 700 : 1500), READY[v].n);
  }
  function answered(v, res){
    let note = ''; F.asked++;
    if (res.ok){
      const n = drawN(READY[v].c + (res.fast ? 1 : 0)); F.streak++; if (res.fast) F.sharp = true; F.nrg += READY[v].e;
      note = `${res.fast ? 'Fast and right' : 'Right'}: you draw ${n} card${n === 1 ? '' : 's'}${READY[v].e ? ' and gain 1 energy' : ''}${res.fast ? '. Your next hit is critical' : ''}.`;
      if (has('momentum') && F.streak >= 3 && !F.momentum){ F.momentum = true; F.nrg++; note += ' Momentum: +1 energy.'; }
      if (has('vamp')) up().forEach(h => heal(h, 1));
      up().forEach(h => { if (res.fast && has('fastheal', h)) heal(h, 2); });
    } else {
      F.streak = 0;
      if (has('steady') && !F.wrongs){ drawN(1); note = 'Wrong, but steady hands: you draw a card anyway.'; }
      else note = 'Wrong. Nothing to draw.';
      F.wrongs++;
    }
    F.phase = 'act';
    // class resources build from how you answer, for everyone in the party
    const extra = [];
    up().forEach(h => { const m = onAnswer(h, res); if (m) extra.push(m); });
    if (extra.length) note += ' ' + extra.join(' ');
    save();
    if (!alive().length) return win();
    fightScreen(note);
  }
  function onAnswer(h, res){
    const u = U(h), c = h.cls, mx = resMax(h);
    if (!res.ok){ if (c === 'rogue') u.res = 0; if (c === 'bard') u.res = hasCls('b_encore', h) ? Math.floor(u.res / 2) : 0; return ''; }
    if (c === 'warrior') u.res = Math.min(mx, u.res + 2);
    if (['paladin', 'rogue', 'ranger', 'cleric', 'bard'].includes(c)) u.res = Math.min(mx, u.res + 1);
    if (c === 'monk' && res.fast) u.res = Math.min(mx, u.res + 1);
    if (c === 'ranger' && (res.fast || hasCls('g_falcon', h))){ const t = pick(alive()); if (t){ dealTo(h, t, 4, false, true); return `${h.name}’s hawk dives on ${t.n}.`; } }
    if (c === 'monk' && res.fast){ const t = F.foes[F.tgt] && F.foes[F.tgt].hp > 0 ? F.foes[F.tgt] : alive()[0]; if (t){ dealTo(h, t, 3 + (hasCls('m_flow', h) ? 3 : 0), false, true); return `${h.name} lands a free blow.`; } }
    return '';
  }
  const costOf = a => (has('opening') && !F.firstUsed) ? 0 : a.cost;
  const usable = (h, id) => { const a = AB[id], u = U(h); if (h.hp <= 0 || F.phase !== 'act') return false;
    if (h.cls === 'druid' && a.form && a.form !== h.form) return false;
    if (F.nrg < costOf(a)) return false;
    if (a.mana && u.res < a.mana) return false; if (a.souls && u.res < a.souls) return false;
    if (a.spend && !a.opt && u.res < 1) return false; if (a.summon && F.skel.length >= 3) return false; return true; };

  function fightScreen(note){
    const fs = F.foes, cnt = Math.min(4, fs.length), slots = F.kind === 'boss' ? [[930, 420]] : FSLOT[cnt];
    const ps = partyUnits({act: F.acted});
    const foes = fs.map((f, i) => { if (f.hp <= 0) return null; const [x, y] = slots[i] || slots[0], k = dnDepth(y) * (F.kind === 'boss' ? 1 : 1.12);
      return {x, y, f, i, k, svg: `<g class="dn-f${i === F.tgt ? ' tgt' : ''}" data-dg="tgt" data-i="${i}" role="button" tabindex="0" aria-label="${esc(f.n)}" transform="translate(${x} ${y}) scale(${k.toFixed(3)})"><g class="dn-fb">${dnFoe(f.base)}</g></g>`}; }).filter(Boolean);
    const skel = F.skel.map((s, i) => { const [x, y] = SKSLOT[i]; return {x, y, svg: `<g transform="translate(${x} ${y}) scale(${(dnDepth(y) * .62).toFixed(3)})">${dnFoe({kind: 'skel', wep: 'blade'}).replace(/scale\(-/, 'scale(')}</g>`}; });
    const pads = ps.map(p => ({x: p.x, y: p.y})).concat(foes.map(u => ({x: u.x, y: u.y, foe: 1, on: u.i === F.tgt})));
    // health under everyone's feet, and what each foe is about to do over its head
    const ht = f => (f.base.body === 'dragon' ? 340 : f.base.body === 'blob' || f.base.body === 'rat' || f.base.body === 'spider' ? 90 : f.base.body === 'bat' ? 110 : 185) * (f.base.size || 1);
    const bars = foes.map(u => `<g class="dn-ftap" data-dg="tgt" data-i="${u.i}">${barSvg(u.x, u.y, u.f.hp / u.f.max, u.f.hp, true, u.f.st.block, {...u.f.st, block: 0}, u.f.n)}${intentSvg(u.f, u.x, u.y - ht(u.f) * u.k - 10)}</g>`).join('')
      + ps.map(p => { const u = U(p.h); return barSvg(p.x, p.y, p.h.hp / maxHp(p.h), p.h.hp, false, u.block, u.st, p.h.name); }).join('');
    const scene = stage(F.kind === 'boss' ? 'boss' : F.kind === 'elite' ? 'elite' : 'fight', ps.concat(foes, skel), bars, pads);
    const asking = F.phase === 'asking';
    const strip = up().map(h => { const u = U(h);
      const resBar = h.cls === 'druid' ? `<div class="dn-forms">${['bear', 'wolf', 'owl'].map(fm => `<button class="dn-form${h.form === fm ? ' on' : ''}" data-dg="form" data-h="${h.id}" data-v="${fm}" ${u.shifted || h.form === fm || asking ? 'disabled' : ''}>${{bear: 'Bear', wolf: 'Wolf', owl: 'Owl'}[fm]}</button>`).join('')}</div>`
        : resMax(h) ? `<div class="dn-res" title="${esc(resName(h))}"><small>${resName(h)}</small><span>${Array.from({length: resMax(h)}, (_, i) => `<i class="${i < u.res ? 'on' : ''}"></i>`).join('')}</span></div>` : '';
      return `<div class="dn-chip c-${h.cls}" style="--cc:${DN_CLS[h.cls].col}">${face(h)}<b>${esc(h.name)}</b>${resBar}${h !== up()[0] && D.party.length > 1 ? `<button class="dn-mini" data-dg="front" data-h="${h.id}" ${F.nrg < 1 || asking ? 'disabled' : ''} title="Costs 1 energy">To the front</button>` : ''}</div>`; }).join('');
    const hand = F.hand.map(c => { const h = heroById(c.h), a = AB[c.id], ok = h && !asking && usable(h, c.id), ty = a.dmg ? 'atk' : a.summon ? 'sum' : a.heal ? 'heal' : a.block ? 'def' : 'buf';
      return `<button class="dn-card t-${ty}${h && h.hp <= 0 ? ' gone' : ''}" style="--cc:${h ? DN_CLS[h.cls].col : '#555'}" data-dg="card" data-c="${c.c}" ${ok ? '' : 'disabled'}>
        <span class="dn-cost">${costOf(a)}</span><b>${esc(a.n)}</b><span class="dn-cart">${h ? `<svg viewBox="-34 -182 72 72" aria-hidden="true">${dnHero(h.cls, gearLook(h))}</svg>` : ''}<i>${{atk: '⚔', def: '⛨', heal: '✚', buf: '▲', sum: '☠'}[ty]}</i></span>
        <small>${h ? abDesc(h, a) : ''}</small><em>${h ? esc(h.name) : ''}${a.form ? ` · ${a.form}` : ''}</em></button>`; }).join('');
    const study = `<div class="dn-study"><span class="dn-stl">Answer to draw<small>fast = 1 more${F.asked ? ` · ${F.asked} this turn` : ''}</small></span>${Object.entries(READY).map(([k, r]) => `<button class="dn-rdyb r-${k}" data-dg="ready" data-v="${k}" ${F.busy || asking ? 'disabled' : ''} title="${r.d}"><b>${r.n}</b><span>+${r.c} card${r.c === 1 ? '' : 's'}${r.e ? ' +1 energy' : ''}</span></button>`).join('')}</div>`;
    S.innerHTML = `<div class="dn dn-fight dn-full${F.kind === 'boss' ? ' boss' : ''}">${scene}${hud()}
      <div class="dn-ui">
        <p class="dn-log" id="dnNote">${note || 'Answer to draw, then play your cards.'}</p>
        <div class="dn-ui-party">${strip}</div>
        <div class="dn-ui-bl">${study}<div class="dn-orbw"><div class="dn-orb" title="Energy"><b>${F.nrg}</b><small>energy</small></div><span class="dn-pile" title="Draw pile">▤ ${F.draw.length}<small>draw</small></span><span class="dn-pile" title="Discard pile">▥ ${F.disc.length}<small>discard</small></span></div></div>
        <div class="dn-ui-hand dn-hand">${hand || '<p class="dn-say">No cards in hand. Answer a question to draw some.</p>'}</div>
        <div class="dn-ui-br"><button class="dn-go dn-endt" data-dg="end" ${F.busy ? 'disabled' : ''}>End turn</button></div>
        ${asking ? `<div class="dn-qwrap"><div class="dn-qbox"><p class="dn-say">${note || ''}</p><div id="dnQ"></div></div></div>` : ''}
      </div></div>`;
  }
  // what a foe is about to do, as a badge over its head
  function intentSvg(f, x, y){
    const i = f.intent; if (!i) return '';
    const dm = n => Math.max(0, Math.round((n + (f.st.str || 0)) * (f.st.weak ? .75 : 1)));
    const [txt, col] = f.st.stun ? ['Dazed', '#6a5a9a'] : ({atk: [`⚔ ${dm(i.n)}`, '#a8222a'], multi: [`⚔ ${dm(i.n)}×${i.x}`, '#a8222a'], block: [`⛨ ${i.n}`, '#3f6aa8'], buff: [`▲ Str ${i.n}`, '#c9542a'], poison: [`☠ ${i.n}`, '#3f7a2a'], burn: [`🔥 ${i.n}`, '#c9542a'], weak: ['▼ Weaken', '#5a5a6a'], heal: [`✚ ${i.n}`, '#2a8a5a']}[i.k] || ['', '#333']);
    const who = !f.st.stun && ['atk', 'multi', 'poison', 'burn', 'weak'].includes(i.k) && D.party.length > 1 && targetOf(f) ? `→ ${targetOf(f).name}` : '';
    const w = Math.max(46, txt.length * 9 + 16);
    return `<g transform="translate(${x} ${y})" pointer-events="none"><rect x="${-w / 2}" y="-22" width="${w}" height="22" rx="8" fill="${col}" stroke="#0d0a12" stroke-width="2.5"/>${svgT(txt, 0, -6, 13.5)}${who ? svgT(who, 0, -28, 11.5, '#ffd0c8', 700) : ''}</g>`;
  }
  const fightLine = () => F.kind === 'boss' ? `${F.foes[0].n} rises to meet you. How do you open?` : F.kind === 'elite' ? `${F.foes[0].n} blocks the way.` : F.foes.length > 1 ? `${F.foes.length} of them, and they’ve seen you.` : `A ${F.foes[0].n.toLowerCase()} turns toward the light.`;
  function intentHtml(f){
    const i = f.intent; if (!i) return '';
    if (f.st.stun) return `<span class="dn-i stun">Dazed</span>`;
    const dm = n => Math.max(0, Math.round((n + (f.st.str || 0)) * (f.st.weak ? .75 : 1)));
    const t = ['atk', 'multi', 'poison', 'burn', 'weak'].includes(i.k) && D.party.length > 1 ? `<u>→ ${esc(targetOf(f) ? targetOf(f).name : '')}</u>` : '';
    return ({atk: `<span class="dn-i atk">⚔ ${dm(i.n)}</span>`, multi: `<span class="dn-i atk">⚔ ${dm(i.n)}×${i.x}</span>`, block: `<span class="dn-i blk">⛨ ${i.n}</span>`,
      buff: `<span class="dn-i buf">▲ Strength ${i.n}</span>`, poison: `<span class="dn-i psn">☠ Poison ${i.n}</span>`, burn: `<span class="dn-i psn">🔥 Burn ${i.n}</span>`, weak: `<span class="dn-i deb">▼ Weaken</span>`, heal: `<span class="dn-i heal">✚ ${i.n}</span>`}[i.k] || '') + t;
  }
  const stHtml = st => { const ks = Object.keys(st).filter(k => st[k]); return ks.length ? `<span class="dn-sts">${ks.map(k => `<i style="--c:${STC[k]}" title="${STN[k]}">${STN[k]} ${st[k]}</i>`).join('')}</span>` : ''; };
  // who a support ability reaches: 'all' the party, 'hurt' the most hurt, 'front' whoever's in front, otherwise the user
  const ON = {heal: 'hurt', light: 'hurt', lay: 'hurt', purify: 'hurt', regrow: 'hurt', ward: 'front', hshield: 'front', aegis: 'front', nova: 'all', hymn: 'all', sanct: 'all', valor: 'all', bless: 'all'};
  const onN = {hurt: ' to whoever’s most hurt', front: ' to the one in front', all: ' to everyone'};
  function abDesc(h, a){
    const p = [], on = ON[Object.keys(AB).find(k => AB[k] === a)] || '';
    const rn = resName(h);
    if (a.dmg) p.push(`${a.dmg + stat(h, 'might')}${a.hits ? '×' + a.hits : ''}${a.per ? ` +${a.per}/${rn}` : ''}${a.perKeep ? ` +${a.perKeep}/${rn}` : ''}${a.hitsPer ? ` ×${rn}` : ''}${a.perSkel ? ` +${a.perSkel}/skeleton` : ''} dmg${a.tgt === 'all' ? ' to all' : a.tgt === 'rand' ? ' at random' : ''}`);
    if (a.block) p.push(`${a.block + stat(h, 'guard')} block${on && !a.heal ? onN[on] : ''}`); if (a.heal) p.push(`heal ${a.heal}${a.healPer ? ` +${a.healPer}/${rn}` : ''}${on ? onN[on] : ''}`);
    if (a.st) Object.entries(a.st).forEach(([k, v]) => p.push(`${STN[k]} ${v}`)); if (a.me) Object.entries(a.me).forEach(([k, v]) => p.push(k === 'nrg' ? `+${v} energy next turn` : `${on === 'all' ? 'everyone' : 'self'}: ${STN[k]} ${v}`));
    if (a.summon) p.push(`raise ${a.summon} skeleton${a.summon > 1 ? 's' : ''}`); if (a.mana) p.push(`${a.mana} mana`); if (a.souls) p.push(`${a.souls} souls`); if (a.gain) p.push(`+${a.gain} ${rn}`); if (a.cleanse) p.push('clears poison and weakness');
    return p.join(' · ');
  }

  function useCard(cid){ const c = F.hand.find(x => x.c === cid); if (c) useAbility(c.h, c.id, cid); }
  function useAbility(hid, id, cid){
    const h = heroById(hid); if (!F || F.busy || !h || !usable(h, id)) return false; const a = AB[id], u = U(h);
    F.nrg -= costOf(a); F.firstUsed = true;
    if (a.mana) u.res -= a.mana; if (a.souls) u.res -= a.souls;
    const crit = !!a.dmg && (F.sharp || u.st.sure || (!F.firstHit && has('firstcrit', h)) || Math.random() * 100 < stat(h, 'crit'));
    if (crit && a.dmg){ F.sharp = false; delete u.st.sure; }
    const hi = F.hand.findIndex(c => c.h === hid && c.id === id && (!cid || c.c === cid)); if (hi >= 0) F.disc.push(...F.hand.splice(hi, 1));
    const note = `${h.name}: ${a.n}. ${act(h, id, crit)}`;
    F.acted = h.id; save();
    if (!alive().length) return win();
    fightScreen(note);
  }
  // an ability lands
  function act(h, id, crit){
    const a = AB[id], u = U(h), on = ON[id];
    const tgts = () => a.tgt === 'all' ? alive() : a.tgt === 'rand' ? [pick(alive())] : [F.foes[F.tgt] && F.foes[F.tgt].hp > 0 ? F.foes[F.tgt] : alive()[0]];
    const who = () => on === 'all' ? up() : on === 'hurt' ? [up().slice().sort((x, y) => x.hp / maxHp(x) - y.hp / maxHp(y))[0]] : on === 'front' ? [up()[0]] : [h];
    let spent = 0; if (a.spend){ spent = a.spend === 'all' ? u.res : Math.min(u.res, a.spend); u.res -= spent; }
    const parts = [];
    if (a.dmg){
      const base = a.dmg + (a.per || 0) * spent + Math.floor((a.perKeep || 0) * u.res) + (a.perSkel || 0) * F.skel.length + (hasCls('p_zeal', h) && id === 'smite' ? u.res : 0);
      const hits = a.hitsPer ? Math.max(1, spent) : a.hits || 1; let total = 0;
      for (let i = 0; i < hits; i++) tgts().forEach(t => { if (t && t.hp > 0) total += dealTo(h, t, base, crit); });
      if (id === 'stab' && hasCls('r_twin', h)) tgts().forEach(t => { if (t && t.hp > 0) total += dealTo(h, t, base, crit); });
      parts.push(`${crit ? 'Critical! ' : ''}${total} damage.`);
    }
    if (a.st) tgts().forEach(t => { if (t) Object.entries(a.st).forEach(([s, v]) => t.st[s] = (t.st[s] || 0) + v); });
    if (a.block){ const b = a.block + stat(h, 'guard'); who().forEach(x => { U(x).block += b; }); parts.push(`+${b} block${on === 'all' ? ' each' : on && on !== 'self' ? ` for ${who()[0].name}` : ''}.`); if (has('second', h)) heal(h, 2); }
    if (a.heal){ const n = a.heal + (a.healPer || 0) * spent; who().forEach(x => heal(x, n)); parts.push(`+${n} health${on === 'all' ? ' each' : on ? ` for ${who()[0].name}` : ''}.`);
      if (h.cls === 'cleric') u.res = Math.min(resMax(h), u.res + 1);
      if (hasCls('c_martyr', h)){ const t = pick(alive()); if (t) dealTo(h, t, n, false, true); } }
    if (a.me) Object.entries(a.me).forEach(([s, v]) => { if (s === 'nrg'){ F.nrgNext += v; return; } (on === 'all' ? up() : [h]).forEach(x => { const st = U(x).st; st[s] = (st[s] || 0) + v; }); });
    if (a.gain) u.res = Math.min(resMax(h) || 99, u.res + a.gain);
    if (a.summon){ for (let i = 0; i < a.summon && F.skel.length < 3; i++) F.skel.push({hp: 8}); parts.push(`${a.summon > 1 ? 'Skeletons claw' : 'A skeleton claws'} up out of the floor.`); }
    if (a.cleanse) who().forEach(x => { delete U(x).st.poison; delete U(x).st.weak; });
    return parts.join(' ');
  }
  // the bard's tempo lifts everyone's hits
  const tempo = () => up().filter(h => h.cls === 'bard').reduce((s, h) => s + Math.floor(U(h).res / 2), 0);
  function dealTo(h, t, n, crit, extra){
    const u = U(h);
    let d = n + (extra ? 0 : stat(h, 'might') + (u.st.str || 0) + tempo() + (crit && has('echo') ? 2 : 0));
    if (crit) d *= 1.5; if (t.st.exposed) d *= 1.5; if (t.st.mark && !extra) d += 3; if (u.st.weak) d *= .75;
    if (has('execute', h) && t.hp < t.max / 3) d *= 1.5;
    d = Math.max(0, Math.round(d)); F.firstHit = true;
    const b = Math.min(t.st.block || 0, d); if (b){ t.st.block -= b; if (!t.st.block) delete t.st.block; } d -= b;
    t.hp = Math.max(0, t.hp - d);
    if (!extra){ if (has('venom', h)) t.st.poison = (t.st.poison || 0) + 1; if (crit && (has('ember') || has('burncrit', h))) t.st.burn = (t.st.burn || 0) + 3; if (has('leech', h)) heal(h, 1); }
    if (t.hp <= 0) killed(t);
    return d + b;
  }
  function killed(t){ D.kills++; up().forEach(h => { if (h.cls === 'necro') U(h).res = Math.min(resMax(h), U(h).res + 1); if (has('blood', h)) heal(h, 4); }); F.tgt = Math.max(0, F.foes.findIndex(f => f.hp > 0)); }

  // the foes' turn, one at a time
  function endTurn(){
    if (!F || F.busy || F.phase !== 'act') return; F.busy = true; F.phase = 'foes';
    F.disc.push(...F.hand); F.hand = [];
    if (has('overflow') && F.nrg > 0) up().forEach(h => U(h).block += F.nrg * 3);
    const necro = up().find(h => h.cls === 'necro');
    F.skel.forEach(() => { const t = pick(alive()); if (t) dealTo(necro || up()[0], t, 4 + (necro && hasCls('n_legion', necro) ? 3 : 0), false, true); });
    const order = F.foes.map((f, i) => i).filter(i => F.foes[i].hp > 0);
    let step = 0;
    const one = () => {
      if (GMR !== R || !F) return;
      if (!up().length) return death();
      if (!alive().length) return win();
      if (step >= order.length){ F.busy = false; F.foes.forEach(f => { if (f.hp > 0){ tick(f, 'weak'); tick(f, 'exposed'); tick(f, 'mark'); } }); save(); return myTurn(); }
      const f = F.foes[order[step++]]; if (f.hp <= 0) return one();
      let dot = 0; ['poison', 'burn', 'bleed'].forEach(s => { if (f.st[s]){ const n = s === 'burn' && up().some(h => hasCls('z_pyro', h)) ? f.st[s] * 2 : f.st[s]; dot += n; f.st[s]--; if (!f.st[s]) delete f.st[s]; } });
      if (dot){ f.hp = Math.max(0, f.hp - dot); if (f.hp <= 0){ killed(f); fightScreen(`${f.n} falls to its wounds.`); return setTimeout(one, 700); } }
      let msg = '';
      if (f.st.stun){ delete f.st.stun; msg = `${f.n} is dazed and does nothing.`; }
      else { delete f.st.block; msg = foeAct(f); }
      intent(f); fightScreen(msg);
      const el = S.querySelector('.dn-world'); if (el && / hits | for \d/.test(msg)){ el.classList.remove('dn-shake'); void el.offsetWidth; el.classList.add('dn-shake'); }
      setTimeout(one, 900);
    };
    one();
  }
  function foeAct(f){
    const i = f.intent, dm = n => Math.max(0, Math.round((n + (f.st.str || 0)) * (f.st.weak ? .75 : 1))), h = targetOf(f); if (!h) return '';
    const u = U(h);
    if (i.k === 'atk' || i.k === 'multi'){
      let total = 0, dodged = false;
      for (let x = 0; x < (i.x || 1); x++){
        if (h.hp <= 0) break;
        if (u.st.evade){ u.st.evade--; if (!u.st.evade) delete u.st.evade; dodged = true; continue; }
        // a skeleton takes a hit now and then
        if (F.skel.length && Math.random() < .25){ F.skel.pop(); continue; }
        let d = dm(i.n); const b = Math.min(u.block, d); u.block -= b; d -= b; hurt(h, d); total += d;
        if (h.cls === 'warrior') u.res = Math.min(resMax(h), u.res + 1);
        const th = (has('thorns', h) ? 2 : 0) + (u.st.thorns || 0); if (th){ f.hp = Math.max(0, f.hp - th); if (f.hp <= 0){ killed(f); break; } }
      }
      const fell = h.hp <= 0 ? ` ${h.name} goes down!` : '';
      return dodged && !total ? `${h.name} slips out of the way of ${f.n}.` : `${f.n} hits ${h.name} for ${total}.${fell}`;
    }
    if (i.k === 'block'){ f.st.block = (f.st.block || 0) + i.n; return `${f.n} braces itself.`; }
    if (i.k === 'buff'){ f.st.str = (f.st.str || 0) + i.n; return `${f.n} grows stronger.`; }
    if (i.k === 'poison' || i.k === 'burn'){ u.st.poison = (u.st.poison || 0) + i.n; return i.k === 'burn' ? `Fire washes over ${h.name}.` : `${f.n} bites ${h.name}. Poison seeps in.`; }
    if (i.k === 'weak'){ u.st.weak = (u.st.weak || 0) + i.n + 1; return `${f.n} saps ${h.name}’s strength.`; }
    if (i.k === 'heal'){ const t = alive().sort((a, b) => a.hp / a.max - b.hp / b.max)[0]; t.hp = Math.min(t.max, t.hp + i.n); return `${f.n} mends ${t === f ? 'itself' : t.n}.`; }
    return '';
  }

  /* ---- after a fight ---- */
  function win(){
    const kind = F.kind; F = null;
    D.map.rooms[D.map.at].done = 1;
    const fl = D.floor, gold = (kind === 'boss' ? 40 : kind === 'elite' ? 20 : 6) + fl * (kind === 'fight' ? 2 : 4) + rnd(0, 5);
    addGold(gold);
    // experience is shared: a bigger party learns a little slower each
    const share = [1, 1, .7, .55][up().length] || .55, xp = Math.round(((kind === 'boss' ? 40 : kind === 'elite' ? 22 : 9) + fl * 2) * (has('xp') ? 1.25 : 1) * share);
    up().forEach(h => h.xp += xp);
    const out = {gold, xp};
    if (kind === 'fight'){ if (Math.random() < .22 + luck() * .02) out.item = makeItem(fl); if (Math.random() < .2){ const k = pick(Object.keys(DN_STAT)), h = pick(up()); h.stats[k] = (h.stats[k] || 0) + (k === 'vit' ? 3 : k === 'crit' ? 3 : 1); out.stat = k; out.who = h; } }
    else out.item = makeItem(fl, kind === 'boss' ? 2 : 1);
    // after a boss everyone gets back up
    if (kind === 'boss') D.party.forEach(h => { if (h.hp <= 0) h.hp = 1; heal(h, Math.round(maxHp(h) * .4)); });
    if (out.item) D.bag.push(out.item);
    D.state = 'reward'; save();
    const after = () => kind === 'fight' ? levelCheck(() => mapScreen()) : boonPick(kind, () => levelCheck(() => kind === 'boss' ? stairsRoom() : mapScreen()));
    loot(kind === 'boss' ? 'The lair goes quiet.' : kind === 'elite' ? 'It goes down hard.' : 'The last of them falls.', out, after);
  }
  function loot(head, o, then){
    const wearers = o.item ? D.party.filter(h => canWear(o.item, h)) : [];
    S.innerHTML = `<div class="dn dn-loot dn-full">${backdrop()}${hud()}<div class="dn-ui dn-ui-c"><div class="dn-lootw"><div class="dn-lcard"><svg class="dn-lchest" viewBox="-80 -130 160 140" aria-hidden="true">${o.item ? dnChest(true, DN_RAR_C[o.item.rar]) : dnCoins()}</svg><h2>${head}</h2>
      <div class="dn-lrow">${o.gold ? `<span class="dn-lg"><i class="dn-coin"></i>+${o.gold} gold</span>` : ''}${o.xp ? `<span class="dn-lg">+${o.xp} experience${up().length > 1 ? ' each' : ''}</span>` : ''}${o.stat ? `<span class="dn-lg up">${esc(o.who.name)}: +${o.stat === 'vit' || o.stat === 'crit' ? 3 : 1} ${DN_STAT[o.stat]}</span>` : ''}</div>
      ${o.item ? itemCard(o.item, wearers[0]) : ''}
      <div class="dn-acts">${wearers.map(h => `<button class="dn-go" data-dg="equipnow" data-h="${h.id}" data-id="${o.item.id}">${D.party.length > 1 ? `Give it to ${esc(h.name)}` : 'Put it on'}${better(o.item, h) ? ' ▲' : ''}</button>`).join('')}<button class="dn-go alt" data-dg="cont">${o.item ? 'Keep it in the bag' : 'Onward'}</button></div></div></div></div></div>`;
    R.cont = then;
  }
  function itemCard(it, h){
    const cur = h ? h.gear[slotOf(it, h)] : null, rows = Object.keys(DN_STAT).filter(k => it.stats[k] || (cur && cur.stats[k])).map(k => { const v = it.stats[k] || 0, c = cur ? cur.stats[k] || 0 : null;
      return `<li><span>${DN_STAT[k]}</span><b>${k === 'crit' ? v + '%' : '+' + v}</b>${c != null && v !== c ? `<em class="${v > c ? 'up' : 'down'}">${v > c ? '▲' : '▼'} ${Math.abs(v - c)}</em>` : ''}</li>`; }).join('');
    return `<div class="dn-item" style="--rc:${DN_RAR_C[it.rar]}"><div class="dn-ih"><b>${esc(it.name)}</b><small>${it.rar} ${SLOTN[it.slot].toLowerCase()}${it.cls ? ` · ${DN_CLS[it.cls].n} only` : ''}</small></div><ul>${rows}</ul>${it.fx ? `<p class="dn-fx">${FX[it.fx]}</p>` : ''}${cur && cur !== it ? `<p class="dn-cmp">Compared with ${esc(h.name)}’s ${esc(cur.name)}</p>` : ''}</div>`;
  }
  function boonPick(kind, then){
    const minR = kind === 'boss' ? 1 : 0, deep = D.floor > 5, cls = D.party.map(h => h.cls);
    const pool = Object.keys(BOON).filter(k => !D.boons.includes(k) && (!BOON[k].cls || cls.includes(BOON[k].cls)) && BOON[k].r >= minR && (BOON[k].r < 2 || deep || kind === 'boss'));
    const opts = gmShuffle(pool).slice(0, 3);
    if (!opts.length) return then();
    S.innerHTML = `<div class="dn dn-loot dn-full">${backdrop()}${hud()}<div class="dn-ui dn-ui-c"><div class="dn-lootw"><div class="dn-lcard"><h2>Something lingers where it fell</h2><p class="dn-say">Three lights hang in the air. You can only carry one.</p>
      <div class="dn-boons">${opts.map(k => `<button class="dn-boonc r${BOON[k].r}" data-dg="boon" data-k="${k}"><small>${['Common', 'Rare', 'Legendary'][BOON[k].r]}${BOON[k].cls ? ` · ${DN_CLS[BOON[k].cls].n}` : ''}</small><b>${esc(BOON[k].n)}</b><span>${esc(BOON[k].d)}</span></button>`).join('')}</div></div></div></div></div>`;
    R.cont = then;
  }
  // each hero who has the experience levels up in turn
  function levelCheck(then){
    const h = D.party.find(x => x.hp > 0 && x.xp >= xpNeed(x)); if (!h) return then();
    h.xp -= xpNeed(h); h.lv++; h.lvHp += 4; heal(h, 6); save();
    const opts = gmShuffle(DN_CLS[h.cls].learn.filter(a => !h.abilities.includes(a))).slice(0, 3);
    gmEvent(S, {icon: 'star', kicker: 'Level up', title: `${h.name}: level ${h.lv}`, tone: 'gold', text: '+4 max health.', ms: 1400});
    if (!opts.length || h.abilities.length >= 8){ const k = pick(['might', 'guard', 'crit', 'speed', 'focus']); h.stats[k] = (h.stats[k] || 0) + (k === 'crit' ? 4 : 1); save(); return levelCheck(then); }
    S.innerHTML = `<div class="dn dn-loot dn-full">${backdrop()}${hud()}<div class="dn-ui dn-ui-c"><div class="dn-lootw"><div class="dn-lcard"><svg class="dn-lchest" viewBox="-80 -205 160 215" aria-hidden="true">${dnHero(h.cls, gearLook(h))}</svg><h2>${esc(h.name)} reaches level ${h.lv}</h2><p class="dn-say">Pick something new to bring into the next fight.</p>
      <div class="dn-boons">${opts.map(id => `<button class="dn-boonc" data-dg="learn" data-h="${h.id}" data-k="${id}"><small>${AB[id].cost} energy</small><b>${esc(AB[id].n)}</b><span>${abDesc(h, AB[id])}</span></button>`).join('')}</div></div></div></div></div>`;
    R.cont = () => levelCheck(then);
  }

  /* ---- equipment: one tab per hero, one bag for everyone ---- */
  function gearScreen(sel, hid){
    const back = D.state === 'fight' ? 'fight' : 'map', h = heroById(hid || R.gearH) || D.party[0]; R.gearH = h.id;
    const slot = s => { const it = h.gear[s]; return `<button class="dn-slot s-${s}${it ? ' on' : ''}${sel && it && it.id === sel ? ' sel' : ''}" data-dg="slot" data-s="${s}" style="${it ? `--rc:${DN_RAR_C[it.rar]}` : ''}" title="${it ? esc(it.name) : SLOTN[s]}"><i class="dn-sic">${SLOT_IC[s]}</i><small>${SLOTN[s]}</small>${it ? `<b>${esc(it.name)}</b>` : '<em>Empty</em>'}</button>`; };
    const bag = D.bag.map(it => `<button class="dn-bagi${canWear(it, h) ? '' : ' no'}${sel === it.id ? ' sel' : ''}" data-dg="bagi" data-id="${it.id}" style="--rc:${DN_RAR_C[it.rar]}"><i class="dn-sic">${SLOT_IC[it.slot]}</i><b>${esc(it.name)}</b><small>${SLOTN[it.slot]}${it.cls && it.cls !== h.cls ? ` · ${DN_CLS[it.cls].n}` : ''}</small>${better(it, h) ? '<em>▲</em>' : ''}</button>`).join('');
    const pickIt = sel && (D.bag.find(x => x.id === sel) || gearAll(h).find(x => x.id === sel)), inBag = pickIt && D.bag.includes(pickIt);
    S.innerHTML = `<div class="dn dn-gear dn-full">${backdrop()}${hud()}<div class="dn-ui dn-ui-c"><div class="dn-gearw">
      <div class="dn-gtabs">${D.party.map(x => `<button class="dn-gtab${x === h ? ' on' : ''}" data-dg="gtab" data-h="${x.id}">${face(x)}<b>${esc(x.name)}</b><small>${DN_CLS[x.cls].n}</small></button>`).join('')}<span class="g-bar-sp"></span><button class="dn-go alt" data-dg="${back}">Done</button></div>
      <div class="dn-gbody">
        <div class="dn-doll"><div class="dn-dollc">${['helm', 'amulet', 'armor', 'boots'].map(slot).join('')}</div>
          <div class="dn-dollm"><svg class="dn-dollart" viewBox="-80 -215 160 225" aria-label="${esc(nameOf(h))}">${dnHero(h.cls, gearLook(h))}</svg>${heroStats(h)}</div>
          <div class="dn-dollc">${['weapon', 'off', 'ring1', 'ring2', 'trinket'].map(slot).join('')}</div></div>
        <div class="dn-bagw"><div class="dn-bagh"><b>The bag</b><small>${D.bag.length} item${D.bag.length === 1 ? '' : 's'} · shared</small></div>
          <div class="dn-bag">${bag || '<p class="dn-say">Nothing in the bag yet.</p>'}</div>
          <div class="dn-pick">${pickIt ? itemCard(pickIt, inBag ? h : null) + `<div class="dn-acts">${inBag ? (canWear(pickIt, h) ? `<button class="dn-go" data-dg="equip" data-id="${pickIt.id}">Give to ${esc(h.name)}</button>` : `<p class="dn-say">Only a ${DN_CLS[pickIt.cls].n.toLowerCase()} can use this.</p>`) + `<button class="dn-go alt" data-dg="drop" data-id="${pickIt.id}">Leave it here</button>` : `<button class="dn-go alt" data-dg="unequip" data-id="${pickIt.id}">Take it off</button>`}</div>` : D.bag.length || gearAll(h).length ? `<p class="dn-say">Pick something to look at it.</p>` : ''}</div></div></div></div></div></div>`;
  }
  const SLOT_IC = {weapon: '⚔', off: '⛨', helm: '⛑', armor: '▣', boots: '◣', ring1: '◯', ring2: '◯', amulet: '◈', trinket: '✦'};
  const heroStats = h => `<div class="dn-stats big">${Object.keys(DN_STAT).map(k => `<span title="${esc(DN_STAT_D[k])}"><b>${k === 'vit' ? maxHp(h) : k === 'crit' ? stat(h, k) + '%' : '+' + stat(h, k)}</b>${k === 'vit' ? 'Max health' : DN_STAT[k]}</span>`).join('')}</div>`;
  function equip(id, h){
    const i = D.bag.findIndex(x => x.id === id); if (i < 0) return; const it = D.bag[i]; if (!canWear(it, h)) return;
    const s = slotOf(it, h), old = h.gear[s]; D.bag.splice(i, 1); h.gear[s] = it; if (old) D.bag.push(old);
    h.hp = Math.min(h.hp, maxHp(h)); save();
  }
  function unequip(id, h){ const s = SLOTS.find(x => h.gear[x] && h.gear[x].id === id); if (!s) return; D.bag.push(h.gear[s]); delete h.gear[s]; h.hp = Math.min(h.hp, maxHp(h)); save(); }

  /* ---- the end of a run ---- */
  function death(){ endRun(false); }
  function victory(){ endRun(true); }
  function endRun(won){
    const fl = D.floor, rec = GM.rec[ID] || {}, prev = rec.best || 0, endless = !D.depth;
    gmRec(ID, x => { x.best = Math.max(x.best || 0, fl); if (endless) x.endless = Math.max(x.endless || 0, fl); x.runs = (x.runs || 0) + 1; if (won) x.wins = (x.wins || 0) + 1; });
    const summary = `${D.party.map(h => `${h.name} (${DN_CLS[h.cls].n}, level ${h.lv})`).join(', ')} · ${D.kills} foe${D.kills === 1 ? '' : 's'} beaten · ${D.gold} gold`;
    wipe(); D = null; F = null;
    S.innerHTML = `<div class="dn dn-end"><div class="rc-main" id="gbMain"></div></div>`;
    gbResult(S, R, {medal: fl, cls: won || fl > prev ? 'p1' : '', title: won ? `You reached the bottom: floor ${fl}.` : fl > prev ? `Your deepest delve yet: floor ${fl}.` : `The party fell on floor ${fl}.`, sub: summary, again: 'Back to camp'});
  }

  /* ---- clicks ---- */
  function onClick(e){
    const b = e.target.closest('[data-dg]'); if (!b || !S || !S.contains(b)) return; const a = b.dataset.dg, bh = b.dataset.h && heroById(b.dataset.h);
    const cont = () => { const c = R.cont; R.cont = null; return c ? c() : mapScreen(); };
    if (a === 'go') return go(b.dataset.k);
    if (a === 'map') return mapScreen();
    if (a === 'down') return descend();
    if (a === 'lead' && bh){ D.party.splice(D.party.indexOf(bh), 1); D.party.unshift(bh); save(); return mapScreen(`${bh.name} takes the front.`); }
    if (a === 'rest'){ D.party.forEach(h => { const n = Math.round(maxHp(h) / 3); if (h.hp <= 0) h.hp = n; else heal(h, n); }); save(); return mapScreen('You sleep by the fire, everyone at once for once.'); }
    if (a === 'train'){ const ks = gmShuffle(['might', 'guard', 'vit', 'crit', 'speed', 'focus', 'insight', 'luck']).slice(0, 3), p = S.querySelector('#dnPanel');
      p.innerHTML = `<p class="dn-say">You go through your moves by the fire. What do you work on?</p><div class="dn-acts">${ks.map(k => `<button class="dn-go alt" data-dg="trainst" data-k="${k}">${DN_STAT[k]}<small>${DN_STAT_D[k]}</small></button>`).join('')}</div>`; return; }
    if (a === 'trainst'){ const k = b.dataset.k, p = S.querySelector('#dnPanel'); p.innerHTML = `<p class="dn-say">Get it right and it sticks, for everyone who trains.</p><div id="dnQ"></div>`;
      ask(S.querySelector('#dnQ'), 'build', res => { if (res.ok){ up().forEach(h => h.stats[k] = (h.stats[k] || 0) + (k === 'vit' ? 4 : k === 'crit' ? 4 : 1)); save(); mapScreen(`${DN_STAT[k]} improves.`); } else mapScreen('Not tonight. Nobody sleeps well.'); }, 'Train'); return; }
    if (a === 'free'){ const p = S.querySelector('.dn-acts'); if (p) p.remove();
      ask(S.querySelector('#dnQ'), 'pick', res => { const nh = R.ally; R.ally = null;
        if (res.ok && nh && D.party.length < PARTY_MAX){ D.party.push(nh); save(); gmEvent(S, {icon: 'star', kicker: 'Joins the party', title: nameOf(nh), tone: 'gold', ms: 1500}); mapScreen(`${nh.name} rubs their wrists, picks up their gear, and falls in behind you.`); }
        else mapScreen('The lock holds. “Go on,” they say. “I’ll still be here. Probably.”'); }, 'Pick the lock'); return; }
    if (a === 'cont') return cont();
    if (a === 'equipnow' && bh){ equip(b.dataset.id, bh); return cont(); }
    if (a === 'boon'){ D.boons.push(b.dataset.k); if (b.dataset.k === 'giant') D.party.forEach(h => heal(h, 15)); save(); return cont(); }
    if (a === 'learn' && bh){ bh.abilities.push(b.dataset.k); save(); return cont(); }
    if (a === 'gear') return gearScreen();
    if (a === 'gtab') return gearScreen(null, b.dataset.h);
    if (a === 'fight') return fightScreen();
    if (a === 'bagi' || a === 'slot'){ const h = heroById(R.gearH) || D.party[0], id = a === 'bagi' ? b.dataset.id : h.gear[b.dataset.s] && h.gear[b.dataset.s].id; return gearScreen(id); }
    if (a === 'equip'){ equip(b.dataset.id, heroById(R.gearH) || D.party[0]); return gearScreen(); }
    if (a === 'unequip'){ unequip(b.dataset.id, heroById(R.gearH) || D.party[0]); return gearScreen(); }
    if (a === 'drop'){ D.bag = D.bag.filter(x => x.id !== b.dataset.id); save(); return gearScreen(); }
    if (!F) return;
    if (a === 'tgt'){ if (F.busy) return; F.tgt = +b.dataset.i; return fightScreen(S.querySelector('#dnNote') ? S.querySelector('#dnNote').textContent : ''); }
    if (a === 'ready') return ready(b.dataset.v);
    if (a === 'card') return useCard(b.dataset.c);
    if (a === 'end') return endTurn();
    if (a === 'front' && bh && F.phase === 'act' && F.nrg >= 1){ F.nrg--; D.party.splice(D.party.indexOf(bh), 1); D.party.unshift(bh); save(); return fightScreen(`${bh.name} steps to the front.`); }
    if (a === 'form' && bh){ const u = U(bh); if (u.shifted || F.busy || F.phase !== 'act') return; bh.form = b.dataset.v; u.shifted = true; if (hasCls('d_primal', bh)) u.block += 5; save(); return fightScreen(`${bh.name} shifts into ${bh.form} form.`); }
  }
  document.addEventListener('click', e => { if (R && GMR === R && S && S.contains(e.target)) onClick(e); });

  /* ---- start ---- */
  function start(r, st){
    R = r; S = st; G = guideById(r.gid); D = migrate(loadAll()[G.id] || null); F = null;
    dnDefs(); st.classList.add('dn-stage');
    r.mood = () => { if (S.querySelector('.dn-fight')) return S.querySelector('.dn-fight.boss') ? 'boss' : 'battle'; if (S.querySelector('.dn-room') && D && D.map && D.map.rooms[D.map.at] && D.map.rooms[D.map.at].t === 'camp') return 'rest'; return 'main'; };
    if (!D && r.replay){ gmSetup(G, ID, st); return; }
    if (!D) newRun();
    mapScreen(D.rooms ? 'You pick up where you left off.' : 'You step off the last stair. Behind you, the camp’s light is already gone.');
  }
  GB_DN_AB = id => AB[id] && AB[id].n;
  return {start, act(){}, answer(){}, next(){}, _FOE: FOE};
})();

GM_PLAYS['dungeon-run'] = () => GB['dungeon-run'];
GM_LEN['dungeon-run'] = [];
GM_XOPT['dungeon-run'] = [['depth', 'How deep', [['3 floors', 3], ['5 floors', 5], ['10 floors', 10], ['Endless', 'endless']], 5], ['cls', 'Hero', DN_CLS_ORDER.map(k => [DN_CLS[k].n, k]), 'warrior']];
GM_HOW['dungeon-run'] = 'Pick a hero at the camp and go down floor by floor. Other delvers are stuck in cells on the way: free them and they join, up to three. Each floor is a grid of rooms in the dark: fights, traps, chests, campfires and the stairs down, with a boss every fifth floor. In a fight, your party’s abilities are a deck of cards. Each turn you get 3 energy and draw 3 cards, and every question you answer right draws more: 1 for a quick one, 2 for a normal one, 2 and an energy for a hard one, and 1 more if you’re fast. Then play cards with your energy. Elites and bosses leave a boon behind. Gear you find goes on in nine slots. Your run is saved, so you can stop and come back.';

/* ---- the start scene: the delvers' camp at the dungeon mouth, at night ----
   What it is: a roguelike delve into a dungeon with a hero you pick. Its start, in words: a camp at the mouth of the
   dungeon at night, a crackling fire, ten heroes sitting and standing around it waiting to be picked, an old scarred
   delver telling you what's down there, lanterns on a rack (your quizzes: a lit one comes with you), and the depths
   carved into stone tablets by the stairs down. You start by walking down the stairs. A run in progress skips the camp. */
GM_MENU['dungeon-run'] = g => {
  const id = 'dungeon-run', cls = DN_CLS[gmXopt(id, 'cls')] ? gmXopt(id, 'cls') : 'warrior', dv = gmXopt(id, 'depth'), C = DN_CLS[cls];
  const rec = GM.rec[id] || {};
  // where each hero stands round the fire: [x, y, scale]. Six stand behind the flames, four in front at the sides.
  const SPOT = [[400, 650, 1], [520, 640, .98], [630, 632, .96], [770, 632, .96], [880, 640, .98], [1000, 650, 1], [300, 860, 1.25], [470, 870, 1.28], [930, 870, 1.28], [1090, 860, 1.25]];
  const squeeze = innerWidth < 760 ? .9 : 1;
  const one = (k, [x0, y, s]) => { const x = 700 + (x0 - 700) * squeeze; return `<g class="dn-camph${k === cls ? ' sel' : ''}" data-gsx="cls" data-v="${k}" role="button" tabindex="0" aria-label="${DN_CLS[k].n}" aria-pressed="${k === cls}" transform="translate(${x.toFixed(0)} ${y}) scale(${s}) scale(${x > 700 ? -1 : 1} 1)">
      ${k === cls ? '<ellipse cy="4" rx="56" ry="13" fill="#ffd34d" opacity=".45"/>' : ''}${dnHero(k)}<rect x="-50" y="-215" width="100" height="222" fill="transparent"/></g>`; };
  const placed = DN_CLS_ORDER.map((k, i) => [k, SPOT[[2, 1, 3, 0, 4, 5, 6, 7, 8, 9][i]]]).sort((a, b) => a[1][1] - b[1][1]);
  const back = placed.filter(p => p[1][1] < 700).map(p => one(...p)).join(''), front = placed.filter(p => p[1][1] >= 700).map(p => one(...p)).join('');
  const scene = `<svg class="gm-mscene" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-label="The delvers’ camp in a forest clearing: a fire, ten heroes around it, and an old stone gate leading down">${dnForestCamp(back, front)}</svg>`;
  const lantern = '<svg viewBox="0 0 40 60"><path d="M20 0 V8" stroke="#2a2018" stroke-width="2.5"/><circle cx="20" cy="10" r="3" fill="none" stroke="#2a2018" stroke-width="2"/><path d="M11 14 H29 L32 19 H8Z" fill="#4a3a2a" stroke="#1a1420" stroke-width="1.8"/><circle class="gh" cx="20" cy="32" r="18" fill="#ffd34d" opacity="0"/><rect class="gl" x="10" y="19" width="20" height="26" rx="4" fill="#3a3446" stroke="#1a1420" stroke-width="1.8"/><path d="M10 32 H30 M20 19 V45" stroke="#1a1420" stroke-width="1.4"/><path d="M8 45 H32 L29 51 H11Z" fill="#4a3a2a" stroke="#1a1420" stroke-width="1.8"/></svg>';
  const abl = C.start.map(a => GB_DN_AB(a)).filter(Boolean);
  return `<div class="gm-menu gm-mdun">${scene}
    <div class="gm-mhud"><button class="gm-mback" data-gx="leave">← Back to games</button></div>
    <div class="gm-mat dn-c-bram"><div class="gm-msay gm-mbub"><div><b>Old Bram</b>
      <p>Lost this eye on floor six, so listen. Pick who goes first, then push the gate open. Others got stuck down there. Find them and they’ll join you.</p>
      <p>In a fight you play cards. Answer questions to draw more. Big ones wait every fifth floor.</p></div></div></div>
    <div class="gm-mat dn-c-pick"><small class="dn-c-k">Going down first</small><b>${C.n}</b><span>${esc(C.line)}</span><small>${C.hp} health · ${cls === 'druid' ? 'bear, wolf and owl forms' : C.res} · ${abl.join(', ')}</small></div>
    <div class="gm-mat dn-c-rack" id="gsSrc"><b class="gm-mh">Lanterns to take</b>${gmMenuSrc(g, {ic: lantern, all: ['Light them all', 'Put them all out']})}</div>
    <div class="gm-mat dn-c-depth"><b class="gm-mh">How deep</b><div>${[['3', 'floors', 3], ['5', 'floors', 5], ['10', 'floors', 10], ['∞', 'endless', 'endless']].map(([n, l, v]) => `<button class="dn-tab${String(dv) === String(v) || (dv == null && v === 5) ? ' on' : ''}" data-gsx="depth" data-v="${v}" aria-pressed="${String(dv) === String(v)}"><b>${n}</b><small>${l}</small></button>`).join('')}</div>${rec.best ? `<small class="dn-rec">Deepest so far: floor ${rec.best}${rec.endless ? ` · endless: floor ${rec.endless}` : ''}</small>` : ''}</div>
    <div class="gm-mat dn-c-go"><b>The gate</b><span>Click it to go down</span><small id="gsN" data-unit="questions in the lanterns" data-few="Light lanterns with at least # questions first"></small></div>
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
