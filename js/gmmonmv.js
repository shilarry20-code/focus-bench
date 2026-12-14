/* ---------- Monster battle, part 3: moves ----------
   Every type has a library of 10 moves, every line its own signature move (★), and every type one mind move that
   uses your answers in a way no other type does. A monster knows up to 5 moves and learns new ones as it levels up
   (when it already knows 5, you pick one to forget). How you answer depends on the kind of move:
     quick   a true-or-false, and it acts before strikes and techniques
     strike  a normal question (pick one)
     technique  a match, put-in-order, spot-the-wrong-one or build-it question; no damage, an effect instead
     special a build-it question, and it needs a full Focus meter
     mind    its own way of answering (see MB_EL)
   Each move has its own animation (MB_ANIM) and sound (MB_SND) so no two look or sound the same.
   Like the classic monster games, a monster starts out with two plain moves (Ram and Grumble) and learns the rest
   as it levels up, about one every few levels, across the whole journey to level 50 (mbLearnset). */

// fx: what a move does. Chances are 0..1. See act() in js/gmmon2.js for how each one works.
// an: its animation [style, options], sd: its sounds [on cast, on impact]
const MB_LIB = {
  // Fire
  'Ember snap':   {t: 'fire', k: 'quick', pw: 12, fx: {burnC: .1}, tip: '10% chance to burn', an: ['orb', {sz: .7}], sd: ['whoosh', 'crackle']},
  'Flare dash':   {t: 'fire', k: 'quick', pw: 14, fx: {prio: 1}, tip: 'Goes before other quick moves', an: ['lunge', {trail: 1}], sd: ['dash', 'crackle']},
  'Flame fang':   {t: 'fire', k: 'main', pw: 18, fx: {}, tip: 'A solid hit', an: ['bite', {}], sd: ['crackle', 'crunch']},
  'Ring of fire':    {t: 'fire', k: 'main', pw: 16, fx: {trap: 2}, tip: 'Traps them for 2 turns', an: ['firering', {}], sd: ['roar', 'crackle']},
  'Blaze rush':   {t: 'fire', k: 'main', pw: 26, fx: {recoil: .1}, tip: 'You lose a tenth of the damage as recoil', an: ['comet', {}], sd: ['dash', 'boom']},
  'Heat up':      {t: 'fire', k: 'util', fmt: 'match', fx: {atkUp: 2}, tip: 'Your next 2 attacks hit 50% harder', an: ['aura', {}], sd: ['rise', 'crackle']},
  'Smoke cloak':  {t: 'fire', k: 'util', fmt: 'spot', fx: {blind: 2}, tip: 'Their next 2 moves may miss', an: ['cloud', {col: '#6b6470'}], sd: ['hiss', null]},
  'Scorch':       {t: 'fire', k: 'util', fmt: 'order', fx: {burn: 3}, tip: 'Burns them for 3 turns', an: ['scorch', {}], sd: ['roar', 'crackle']},
  'Firestorm':      {t: 'fire', k: 'sp', pw: 32, fx: {burn: 3}, tip: 'Burns them for 3 turns', an: ['rain', {big: 1}], sd: ['roar', 'boom']},
  'Magma burst':     {t: 'fire', k: 'sp', pw: 38, fx: {hpPow: 1}, tip: 'Hits harder the more health you have left', an: ['erupt', {big: 1, n: 7}], sd: ['rumble', 'boom']},
  // Rock
  'Pebble toss':  {t: 'rock', k: 'quick', pw: 12, fx: {}, tip: 'A quick hit', an: ['skip', {}], sd: ['swish', 'thud']},
  'Gravel spray': {t: 'rock', k: 'quick', pw: 6, fx: {hits: 2}, tip: 'Hits twice', an: ['volley', {n: 6, sz: .45}], sd: ['clatter', 'thud']},
  'Rubble punch':   {t: 'rock', k: 'main', pw: 18, fx: {defDown: 2}, tip: 'Lowers their defense for 2 turns', an: ['punch', {}], sd: ['dash', 'crack']},
  'Boulder bash': {t: 'rock', k: 'main', pw: 22, fx: {stunC: .2}, tip: '20% chance to stun', an: ['boulder', {}], sd: ['rumble', 'boom']},
  'Jagged spire':   {t: 'rock', k: 'main', pw: 20, fx: {critOk: 1}, tip: 'A critical hit whenever you answer right', an: ['erupt', {n: 3, spike: 1}], sd: ['crack', 'thud']},
  'Stone wall':   {t: 'rock', k: 'util', fmt: 'order', fx: {guard: 2}, tip: 'Half damage from the next 2 hits', an: ['shield', {wall: 1}], sd: ['rumble', 'thud']},
  'Bedrock':      {t: 'rock', k: 'util', fmt: 'build', fx: {defUp: 1}, tip: 'Raises your defense for the rest of the battle', an: ['bedrock', {}], sd: ['rumble', 'ring']},
  'Spike field':  {t: 'rock', k: 'util', fmt: 'match', fx: {spikes: 1}, tip: 'Whoever they send in next takes damage', an: ['scatter', {}], sd: ['clatter', null]},
  'Landslide':    {t: 'rock', k: 'sp', pw: 32, fx: {stun: 1}, tip: 'Stuns them', an: ['landslide', {}], sd: ['rumble', 'boom']},
  'Quake':        {t: 'rock', k: 'sp', pw: 36, fx: {pierce: 1}, tip: 'Breaks through guards and walls', an: ['quake', {}], sd: ['rumble', 'boom']},
  // Ice
  'Frost nip':    {t: 'ice', k: 'quick', pw: 12, fx: {chillC: .1}, tip: '10% chance to chill', an: ['frostnip', {}], sd: ['glint', 'crack']},
  'Icicle dart':    {t: 'ice', k: 'quick', pw: 14, fx: {prio: 1}, tip: 'Goes before other quick moves', an: ['needle', {}], sd: ['swish', 'crack']},
  'Frost fang':     {t: 'ice', k: 'main', pw: 18, fx: {freezeC: .1}, tip: '10% chance to freeze', an: ['bite', {ice: 1}], sd: ['glint', 'crunch']},
  'Hail barrage': {t: 'ice', k: 'main', pw: 8, fx: {hits: 3}, tip: 'Hits 3 times', an: ['hail', {}], sd: ['glint', 'crack']},
  'Glacier crash': {t: 'ice', k: 'main', pw: 28, fx: {last: 1}, tip: 'Always goes last', an: ['rain', {one: 1}], sd: ['howl', 'boom']},
  'Chill':        {t: 'ice', k: 'util', fmt: 'spot', fx: {chill: 2}, tip: 'Their next 2 moves may slip and miss', an: ['chill', {}], sd: ['howl', 'glint']},
  'Frost armor':  {t: 'ice', k: 'util', fmt: 'match', fx: {guard: 2, farmor: 2}, tip: 'Half damage from the next 2 hits, and attackers get chilled', an: ['armor', {}], sd: ['glint', 'ring']},
  'Snowfall':     {t: 'ice', k: 'util', fmt: 'order', fx: {wx: 'snow'}, tip: 'Snow for 5 turns: Ice moves hit 20% harder', an: ['weather', {wx: 'snow'}], sd: ['howl', 'chime']},
  'Whiteout':     {t: 'ice', k: 'sp', pw: 32, fx: {freeze: 1}, tip: 'Freezes them: they lose their next turn', an: ['whiteout', {}], sd: ['howl', 'crack']},
  'Absolute zero': {t: 'ice', k: 'sp', pw: 36, fx: {zero: 1}, tip: 'Freezes for 2 turns if they were already chilled', an: ['freezeover', {}], sd: ['howl', 'crack']},
  // Leaf
  'Leaf flick':   {t: 'leaf', k: 'quick', pw: 12, fx: {}, tip: 'A quick hit', an: ['flick', {}], sd: ['swish', 'rustle']},
  'Seed spray':   {t: 'leaf', k: 'quick', pw: 6, fx: {hits: 2}, tip: 'Hits twice', an: ['seedspray', {}], sd: ['pluck', 'pop']},
  'Vine lash':    {t: 'leaf', k: 'main', pw: 18, fx: {}, tip: 'A solid hit', an: ['whip', {}], sd: ['swish', 'crack']},
  'Leech vine':   {t: 'leaf', k: 'main', pw: 16, fx: {drain: 1}, tip: 'Heals you by half the damage', an: ['drain', {}], sd: ['rustle', 'shimmer']},
  'Log slam':  {t: 'leaf', k: 'main', pw: 26, fx: {recoil: .1}, tip: 'You lose a tenth of the damage as recoil', an: ['log', {}], sd: ['dash', 'thud']},
  'Regrow':       {t: 'leaf', k: 'util', fmt: 'match', fx: {heal: .35}, tip: 'Heals 35% of your health', an: ['heal', {}], sd: ['shimmer', null]},
  'Sleep spores': {t: 'leaf', k: 'util', fmt: 'spot', fx: {sleep: 2}, tip: 'Puts them to sleep until they are hit or 2 turns pass', an: ['spores', {}], sd: ['whisper', null]},
  'Root down':    {t: 'leaf', k: 'util', fmt: 'order', fx: {root: 1}, tip: 'Heals 8% every turn, but you can’t switch', an: ['roots', {}], sd: ['rustle', 'shimmer']},
  'Sun ray':   {t: 'leaf', k: 'sp', pw: 32, fx: {drain: 1}, tip: 'Heals you by half the damage', an: ['beam', {big: 1, sun: 1}], sd: ['rise', 'boom']},
  'Overgrowth':   {t: 'leaf', k: 'sp', pw: 38, fx: {team: .2}, tip: 'Also heals your whole team 20%', an: ['erupt', {big: 1, n: 6, vines: 1}], sd: ['rustle', 'shimmer']},
  // Spark
  'Static zap':   {t: 'spark', k: 'quick', pw: 12, fx: {stunC: .1}, tip: '10% chance to stun', an: ['zap', {}], sd: ['zap', null]},
  'Volt dash':    {t: 'spark', k: 'quick', pw: 14, fx: {prio: 1}, tip: 'Goes before other quick moves', an: ['lunge', {trail: 1, zig: 1}], sd: ['zap', 'pop']},
  'Charge bolt':  {t: 'spark', k: 'main', pw: 18, fx: {}, tip: 'A solid hit', an: ['bolt', {}], sd: ['zap', 'crack']},
  'Arc lash':     {t: 'spark', k: 'main', pw: 18, fx: {ramp: 6}, tip: 'Gains 6 power each time you use it in a row', an: ['beam', {arc: 1}], sd: ['buzz', 'zap']},
  'Power surge':  {t: 'spark', k: 'main', pw: 26, fx: {recoil: .1}, tip: 'You lose a tenth of the damage as recoil', an: ['surge', {}], sd: ['buzz', 'boom']},
  'Overcharge':   {t: 'spark', k: 'util', fmt: 'build', fx: {focus: 2}, tip: 'Fills your Focus meter by 2', an: ['charge', {}], sd: ['buzz', 'rise']},
  'Magnetize':    {t: 'spark', k: 'util', fmt: 'spot', fx: {magnet: 2}, tip: 'Breaks their guards, and they can’t put up new ones for 2 turns', an: ['magnet', {}], sd: ['buzz', 'ring']},
  'Static field': {t: 'spark', k: 'util', fmt: 'match', fx: {sfield: 3}, tip: 'For 3 turns, strikes against you may stun the attacker', an: ['field', {}], sd: ['buzz', 'zap']},
  'Thunderstorm': {t: 'spark', k: 'sp', pw: 32, fx: {stun: 1}, tip: 'Stuns them', an: ['bolt', {big: 1, n: 4}], sd: ['rumble', 'zap']},
  'Megavolt':     {t: 'spark', k: 'sp', pw: 38, fx: {}, tip: 'The biggest Spark hit', an: ['megavolt', {}], sd: ['buzz', 'boom']},
  // Wind
  'Flutter':         {t: 'wind', k: 'quick', pw: 12, fx: {}, tip: 'A quick hit', an: ['wave', {gust: 1}], sd: ['whoosh', null]},
  'Aerial dart':  {t: 'wind', k: 'quick', pw: 14, fx: {prio: 1}, tip: 'Goes before other quick moves', an: ['dart', {}], sd: ['dash', 'swish']},
  'Wind blade':    {t: 'wind', k: 'main', pw: 18, fx: {hiCrit: 1}, tip: 'High chance of a critical hit', an: ['slash', {n: 2}], sd: ['swish', 'swish']},
  'Dust devil':      {t: 'wind', k: 'main', pw: 16, fx: {blow: 1}, tip: 'Blows them out: they must switch', an: ['spiral', {tall: 1}], sd: ['howl', null]},
  'Gale strike':  {t: 'wind', k: 'main', pw: 26, fx: {}, tip: 'A heavy hit', an: ['gale', {}], sd: ['dash', 'boom']},
  'Slipstream':   {t: 'wind', k: 'util', fmt: 'spot', fx: {tail: 2}, tip: 'Your next 2 right answers are critical hits', an: ['aura', {streaks: 1}], sd: ['whoosh', 'chime']},
  'Updraft':      {t: 'wind', k: 'util', fmt: 'match', fx: {first: 3}, tip: 'You move first for 3 turns', an: ['updraft', {}], sd: ['rise', 'whoosh']},
  'Clear skies':  {t: 'wind', k: 'util', fmt: 'order', fx: {clear: 1}, tip: 'Wipes every status and boost on both sides', an: ['clearskies', {}], sd: ['whoosh', 'chime']},
  'Tornado':      {t: 'wind', k: 'sp', pw: 32, fx: {pierce: 1}, tip: 'Breaks through guards and walls', an: ['tornado', {}], sd: ['howl', 'boom']},
  'Cyclone':      {t: 'wind', k: 'sp', pw: 34, fx: {blow: 1}, tip: 'Blows them out and hits whoever comes in', an: ['cyclone', {}], sd: ['howl', 'boom']},
  // Water
  'Splash jab':   {t: 'water', k: 'quick', pw: 12, fx: {}, tip: 'A quick hit', an: ['jab', {}], sd: ['swish', 'splash']},
  'Bubble burst': {t: 'water', k: 'quick', pw: 10, fx: {soakC: .2}, tip: '20% chance to soak', an: ['volley', {n: 5, sz: .5, bubbles: 1}], sd: ['pop', 'pop']},
  'Water jet':    {t: 'water', k: 'main', pw: 18, fx: {}, tip: 'A solid hit', an: ['beam', {}], sd: ['gush', 'splash']},
  'Riptide':    {t: 'water', k: 'main', pw: 16, fx: {trap: 2}, tip: 'Traps them for 2 turns', an: ['spiral', {flat: 1}], sd: ['gush', null]},
  'Aqua crush':   {t: 'water', k: 'main', pw: 24, fx: {defDown: 2}, tip: 'Lowers their defense for 2 turns', an: ['crush', {}], sd: ['gush', 'boom']},
  'Drench':         {t: 'water', k: 'util', fmt: 'order', fx: {soak: 2}, tip: 'Their attacks are a third weaker for 2 turns', an: ['drench', {}], sd: ['splash', null]},
  'Rainfall':     {t: 'water', k: 'util', fmt: 'match', fx: {wx: 'rain'}, tip: 'Rain for 5 turns: Water moves hit 20% harder', an: ['weather', {wx: 'rain'}], sd: ['gush', 'splash']},
  'Mist veil':    {t: 'water', k: 'util', fmt: 'spot', fx: {mist: 3}, tip: 'Statuses can’t touch your team for 3 turns', an: ['cloud', {col: '#d8f0ff', self: 1}], sd: ['whisper', 'chime']},
  'Tidal wave':   {t: 'water', k: 'sp', pw: 38, fx: {}, tip: 'The biggest Water hit', an: ['wave', {big: 1}], sd: ['gush', 'boom']},
  'Maelstrom':    {t: 'water', k: 'sp', pw: 30, fx: {trap: 3, trapD: .06}, tip: 'Traps them and drains 6% a turn for 3 turns', an: ['vortex', {}], sd: ['gush', 'rumble']},
  // Shadow
  'Shade swipe':  {t: 'shadow', k: 'quick', pw: 12, fx: {}, tip: 'A quick hit', an: ['swipe', {}], sd: ['swish', null]},
  'Sneak attack': {t: 'shadow', k: 'quick', pw: 14, fx: {prio: 1}, tip: 'Goes before other quick moves', an: ['blink', {}], sd: ['whisper', 'swish']},
  'Night bite':   {t: 'shadow', k: 'main', pw: 18, fx: {stunC: .1}, tip: '10% chance to stun', an: ['nightbite', {}], sd: ['drone', 'crunch']},
  'Night claws':  {t: 'shadow', k: 'main', pw: 22, fx: {hiCrit: 1}, tip: 'High chance of a critical hit', an: ['claws', {}], sd: ['swish', 'swish']},
  'Dread wave':   {t: 'shadow', k: 'main', pw: 26, fx: {}, tip: 'A heavy hit', an: ['wave', {ring: 1}], sd: ['drone', 'boom']},
  'Jinx':          {t: 'shadow', k: 'util', fmt: 'build', fx: {curse: 3}, tip: 'They lose 7% health every turn for 3 turns', an: ['curse', {}], sd: ['whisper', 'drone']},
  'Mirror trick':      {t: 'shadow', k: 'util', fmt: 'spot', fx: {copy: 1}, tip: 'Uses the last move they used, as yours', an: ['mirror', {}], sd: ['whisper', 'ring']},
  'Dread gaze':   {t: 'shadow', k: 'util', fmt: 'match', fx: {gaze: 2}, tip: 'They can’t use techniques for 2 turns', an: ['gaze', {}], sd: ['drone', null]},
  'Eclipse':      {t: 'shadow', k: 'sp', pw: 32, fx: {drain: 1}, tip: 'Heals you by half the damage', an: ['eclipse', {}], sd: ['drone', 'boom']},
  'Night terror':    {t: 'shadow', k: 'sp', pw: 34, fx: {night: 1}, tip: 'Double damage if they are asleep, stunned or jinxed', an: ['terror', {}], sd: ['drone', 'boom']},
  // signature moves (★), one per line
  'Wildfire fang':   {t: 'fire', k: 'main', pw: 26, sig: 1, fx: {burn: 3, onBurn: 1.5}, tip: 'Burns them, and hits 50% harder if they are already burning', an: ['bite', {big: 1, fire: 1, blaze: 1}], sd: ['roar', 'crunch']},
  'Landmass':        {t: 'rock', k: 'main', pw: 24, sig: 1, fx: {defPow: 1}, tip: 'Hits harder the higher your defense is', an: ['landmass', {}], sd: ['rumble', 'boom']},
  'Frostbite pounce': {t: 'ice', k: 'quick', pw: 18, sig: 1, fx: {prio: 1, chill: 2}, tip: 'Goes before other quick moves and chills them', an: ['lunge', {fly: 1, trail: 1, claws: 1}], sd: ['glint', 'crack']},
  'Old growth':      {t: 'leaf', k: 'sp', pw: 28, sig: 1, fx: {team: .3, root: 1}, tip: 'Heals your whole team 30% and roots you in place', an: ['oldgrowth', {}], sd: ['rustle', 'shimmer']},
  'Quill storm':     {t: 'spark', k: 'main', pw: 8, sig: 1, fx: {hits: 3, stunEach: .15}, tip: 'Hits 3 times, and each hit may stun', an: ['volley', {n: 3, quills: 1}], sd: ['zap', 'zap']},
  'Storm dive':      {t: 'wind', k: 'main', pw: 28, sig: 1, fx: {tailFirst: 1}, tip: 'Goes first if you have Slipstream', an: ['dive', {}], sd: ['howl', 'boom']},
  'Tidal coil':      {t: 'water', k: 'main', pw: 26, sig: 1, fx: {trap: 3, coil: .1}, tip: 'Traps them, and heals you 10% each turn they stay trapped', an: ['serpent', {}], sd: ['gush', 'crunch']},
  'Moonlit ambush':  {t: 'shadow', k: 'quick', pw: 18, sig: 1, fx: {prio: 1, dark: 1}, tip: 'Goes before other quick moves; a critical hit under the dark skies of Ember Volcano and Summit City', an: ['ambush', {}], sd: ['whisper', 'crunch']},
};
// mind moves: three per type, each using your answers its own way (the battle runs them: elMove in js/gmmon2.js)
const MB_EL = {
  fire:   {n: 'Smolder', pw: 0, ask: 'Up to 3 in a row', tip: 'Each right answer in a row puts a burn stack on them (up to 3). Each stack burns 4% of their health every turn for 3 turns', an: ['motes', {}], sd: ['crackle', 'roar']},
  rock:   {n: 'Bulwark', pw: 0, ask: 'Up to 3 in a row', tip: 'Each right answer in a row adds a stone layer, and each layer halves one hit you take', an: ['bulwark', {}], sd: ['thud', 'ring']},
  ice:    {n: 'Flash freeze', pw: 14, ask: 'Build it, fast', tip: 'Answer fast enough for a critical hit and they freeze for 2 turns; right but slower, 1 turn', an: ['flashfreeze', {}], sd: ['glint', 'crack']},
  leaf:   {n: 'Seedbed', pw: 0, ask: 'Pick one', tip: 'Plants seeds: for 5 turns, every right answer you give heals you 6%', an: ['seeds', {}], sd: ['pluck', 'shimmer']},
  spark:  {n: 'Static bank', pw: 0, ask: 'True or false', tip: 'Opens a bank: every right answer on your later moves adds 8 power (up to 48). Use it again to let it all out in one hit; a miss lets out half', an: ['bank', {}], sd: ['buzz', 'boom']},
  wind:   {n: 'Second wind', pw: 16, ask: 'True or false', tip: 'A right answer gives you another turn right away (up to 2), and those turns ask a harder way', an: ['lunge', {fly: 1, trail: 1, twice: 1}], sd: ['whoosh', 'swish']},
  water:  {n: 'Undertow', pw: 0, ask: '3 questions', tip: 'Always asks 3, and a miss doesn’t stop it: 12 power for each right answer. All 3 right also washes away their boosts and shields', an: ['undertow', {}], sd: ['gush', 'splash']},
  shadow: {n: 'Soul siphon', pw: 0, ask: 'Pick one', tip: 'Spends your whole streak: 8 power for each right answer in it (up to 40), and heals you half the damage', an: ['siphon', {}], sd: ['drone', 'shimmer']},
};
MB_TYPES.forEach(t => { const e = MB_EL[t]; MB_LIB[e.n] = {t, k: 'el', pw: e.pw, fx: {}, tip: e.tip, an: e.an, sd: e.sd, el: t, ask: e.ask}; });
// two more mind moves for each type, each using your answers another way (el is the battle's key for the rule)
const MB_EL2 = [
  ['fire', 'flash', 'Flashpoint', 0, 'You choose how', 'Before the question, you choose how to answer it: true or false for 15 power, pick one for 25, or build it for 40', ['fuse', {}], ['crackle', 'boom']],
  ['fire', 'backdraft', 'Backdraft', 0, 'Pick one', '8 power for every question you have missed this battle (up to 40). Using it clears the count', ['backdraft', {}], ['roar', 'boom']],
  ['rock', 'landfall', 'Landfall', 0, 'Keep going or throw', 'Keep answering: each right answer adds 10 power (up to 50). Throw it whenever you like; a miss drops it all', ['strata', {}], ['rumble', 'boom']],
  ['rock', 'mosaic', 'Mosaic', 36, 'Match or put in order', 'A match or put-in-order question: every part you get right adds power, up to 36', ['mosaic', {}], ['clatter', 'crunch']],
  ['ice', 'refreeze', 'Refreeze', 30, 'A question you missed', 'Asks again a question you missed this battle: right hits for 30 and chills them. With nothing missed, a new question for 18', ['rewind', {}], ['glint', 'crack']],
  ['ice', 'hoard', 'Icicle hoard', 0, 'Pick one', '3 power for every right answer you have given this battle (up to 45)', ['hoard', {}], ['chime', 'crack']],
  ['leaf', 'bloom', 'Bloom', 0, 'Pick one', 'Heals you by how well you have answered this battle: 90% right heals 45% of your health', ['blossom', {}], ['rustle', 'shimmer']],
  ['leaf', 'twin', 'Twin bloom', 20, '2 questions', 'The first question heals you 15% if right, the second hits for 20 if right. Both right makes both 50% stronger', ['twin', {}], ['pluck', 'shimmer']],
  ['spark', 'rush', 'Lightning round', 0, 'True or false, fast', 'As many true-or-false questions as you can answer in 10 seconds: 6 power for each right one. A miss ends it', ['rapid', {}], ['zap', 'zap']],
  ['spark', 'cling', 'Static cling', 0, 'True or false', 'For 3 turns, every right answer you give on any move zaps them for 5% of their health', ['cling', {}], ['buzz', 'zap']],
  ['wind', 'forecast', 'Forecast', 0, 'True or false', 'Answer right and, for 3 turns, you see their next move before you choose yours', ['forecast', {}], ['chime', 'whoosh']],
  ['wind', 'vane', 'Weathervane', 22, 'Say how sure you are', 'Say how sure you are first. Sure and right hits twice as hard; sure and wrong, the hit comes back at you; not sure is normal power', ['vane', {}], ['howl', 'boom']],
  ['water', 'ebb', 'Ebb and flow', 30, 'Pick one', 'After a missed answer it hits for 30; after a right answer it heals you 25% instead', ['tide', {}], ['gush', 'splash']],
  ['water', 'spring', 'Wellspring', 0, 'Pick one', 'Answer right to store a spring: your next wrong answer on any move still lands at full power', ['spring', {}], ['splash', 'chime']],
  ['shadow', 'wager', 'Dark wager', 36, '2 questions', 'Two questions: both right hits for 36. One miss and it does nothing', ['dice', {}], ['drone', 'boom']],
  ['shadow', 'dread', 'Creeping dread', 0, 'Pick one', 'Hurts them every turn while your streak lasts: 4%, then 8%, then 16%. Your first miss ends it', ['creep', {}], ['whisper', 'drone']],
];
MB_EL2.forEach(([t, el, n, pw, ask, tip, an, sd]) => { MB_LIB[n] = {t, k: 'el', pw, fx: {}, tip, an, sd, el, ask}; });
// common moves: no element, so every line learns them. They hit every type for normal damage and weather leaves them alone
const MB_COMMON = {
  'Ram':           {t: 'common', k: 'main', pw: 16, fx: {}, tip: 'A plain, dependable hit', an: ['ram', {}], sd: ['whoosh', 'thud']},
  'Grumble':       {t: 'common', k: 'util', fmt: 'match', fx: {grumble: 1}, tip: 'Their attacks get 15% weaker while they stay in; stacks up to 3 times', an: ['grumble', {}], sd: ['drone', 'hiss']},
  'Shoulder bump': {t: 'common', k: 'quick', pw: 12, fx: {bump: 1}, tip: 'A right answer counts twice toward your streak', an: ['bump', {}], sd: ['dash', 'pop']},
  'Stare down':    {t: 'common', k: 'util', fmt: 'spot', fx: {stare: 1}, tip: 'Their defense drops 15% while they stay in; stacks up to 3 times', an: ['staredown', {}], sd: ['glint', 'crack']},
  'Battle cry':    {t: 'common', k: 'util', fmt: 'order', fx: {cry: 3}, tip: 'For 3 turns, a wrong answer doesn’t break your streak', an: ['battlecry', {}], sd: ['howl', 'ring']},
  'Limber up':     {t: 'common', k: 'util', fmt: 'build', fx: {limber: 1}, tip: 'Your attacks get 15% stronger while you stay in; stacks up to 3 times', an: ['limber', {}], sd: ['rise', 'pluck']},
  'Grit strike':   {t: 'common', k: 'main', pw: 18, fx: {grit: 1}, tip: 'Hits 50% harder when you have less of your health left than they do', an: ['grit', {}], sd: ['rumble', 'crunch']},
  'Shake off':     {t: 'common', k: 'util', fmt: 'spot', fx: {shake: 1}, tip: 'Throws your burns, chills, jinxes and other statuses back onto them', an: ['shakeoff', {}], sd: ['rustle', 'swish']},
  'Stampede':      {t: 'common', k: 'main', pw: 14, fx: {stamp: 8}, tip: '8 more power for each other monster on your team still standing', an: ['stampede', {}], sd: ['clatter', 'boom']},
  'Double take':   {t: 'common', k: 'el', el: 'double', pw: 20, ask: 'Pick one, two tries', fx: {}, tip: 'A wrong answer gets one more try with a new question, at half power', an: ['doubletake', {}], sd: ['chime', 'thud']},
  'Haymaker':      {t: 'common', k: 'sp', pw: 30, fx: {hay: 3}, tip: '3 more power for every turn the battle has gone on (up to 45)', an: ['haymaker', {}], sd: ['roar', 'boom']},
};
Object.assign(MB_LIB, MB_COMMON);
// when each line learns them, on the plan's level scale
const MB_COMMON_LV = [[1, 'Ram'], [1, 'Grumble'], [6, 'Shoulder bump'], [10, 'Stare down'], [14, 'Battle cry'], [18, 'Limber up'], [22, 'Grit strike'], [26, 'Shake off'], [30, 'Stampede'], [36, 'Double take'], [42, 'Haymaker']];
const MB_KINDN = {quick: 'Quick', main: 'Strike', util: 'Technique', sp: 'Special', el: 'Mind'};
// the plan's learn levels (to 44, for the longer journey) for each line in the game. The mind moves come at 19, 24 and 34.
const MB_LEARN = {
  ember:  [[1, 'Ember snap'], [1, 'Flame fang'], [5, 'Heat up'], [9, 'Blaze rush'], [13, 'Smoke cloak'], [16, 'Flare dash'], [19, 'Smolder'], [22, 'Ring of fire'], [24, 'Flashpoint'], [26, 'Scorch'], [30, 'Firestorm'], [32, 'Wildfire fang'], [34, 'Backdraft'], [38, 'Magma burst']],
  pebble: [[1, 'Pebble toss'], [1, 'Rubble punch'], [5, 'Stone wall'], [9, 'Boulder bash'], [13, 'Bedrock'], [16, 'Gravel spray'], [19, 'Bulwark'], [22, 'Jagged spire'], [24, 'Landfall'], [26, 'Spike field'], [30, 'Landslide'], [32, 'Landmass'], [34, 'Mosaic'], [38, 'Quake']],
  frost:  [[1, 'Frost nip'], [1, 'Frost fang'], [5, 'Chill'], [9, 'Icicle dart'], [13, 'Frost armor'], [17, 'Hail barrage'], [19, 'Flash freeze'], [20, 'Frostbite pounce'], [23, 'Glacier crash'], [24, 'Icicle hoard'], [27, 'Snowfall'], [31, 'Whiteout'], [34, 'Refreeze'], [38, 'Absolute zero']],
  sprout: [[1, 'Leaf flick'], [1, 'Vine lash'], [5, 'Regrow'], [9, 'Leech vine'], [13, 'Sleep spores'], [16, 'Seed spray'], [19, 'Seedbed'], [22, 'Log slam'], [24, 'Twin bloom'], [26, 'Root down'], [30, 'Sun ray'], [32, 'Old growth'], [34, 'Bloom'], [38, 'Overgrowth']],
  zap:    [[1, 'Static zap'], [1, 'Charge bolt'], [5, 'Magnetize'], [9, 'Power surge'], [13, 'Overcharge'], [17, 'Volt dash'], [19, 'Static bank'], [20, 'Quill storm'], [23, 'Arc lash'], [24, 'Static cling'], [27, 'Static field'], [31, 'Thunderstorm'], [34, 'Lightning round'], [38, 'Megavolt']],
  puff:   [[1, 'Flutter'], [1, 'Wind blade'], [5, 'Slipstream'], [9, 'Aerial dart'], [13, 'Updraft'], [16, 'Dust devil'], [19, 'Second wind'], [22, 'Gale strike'], [24, 'Forecast'], [26, 'Clear skies'], [30, 'Tornado'], [32, 'Storm dive'], [34, 'Weathervane'], [38, 'Cyclone']],
  splash: [[1, 'Splash jab'], [1, 'Water jet'], [5, 'Drench'], [9, 'Riptide'], [13, 'Mist veil'], [16, 'Bubble burst'], [19, 'Undertow'], [22, 'Aqua crush'], [24, 'Ebb and flow'], [26, 'Rainfall'], [30, 'Tidal wave'], [32, 'Tidal coil'], [34, 'Wellspring'], [38, 'Maelstrom']],
  shade:  [[1, 'Shade swipe'], [1, 'Night bite'], [5, 'Mirror trick'], [9, 'Sneak attack'], [13, 'Jinx'], [17, 'Night claws'], [19, 'Soul siphon'], [20, 'Moonlit ambush'], [23, 'Dread wave'], [24, 'Dark wager'], [27, 'Dread gaze'], [31, 'Eclipse'], [34, 'Creeping dread'], [38, 'Night terror']],
};
const MB_SLOTS = 5;
// its own element's moves: the plan's first two come at levels 4 and 8 (so it starts with only Ram and Grumble), the rest 3 levels after the plan's
const mbOwnLv = (L, k) => L <= 1 ? [4, 8][k] || 8 : L + 3;
const MB_LS = {};
const mbLearnset = sp => MB_LS[sp] || (MB_LS[sp] = MB_LEARN[sp] ? MB_LEARN[sp].map(([L, n], k) => [mbOwnLv(L, k), n, k]).concat(MB_COMMON_LV.map(([L, n], k) => [L, n, 100 + k])).sort((x, y) => x[0] - y[0] || x[2] - y[2]).map(([l, n]) => [l, n]) : []);
// what a monster knows at its level when nobody has chosen (wild monsters, rivals, saves from before moves could be
// learned): a mix, newest first: a quick move, two strikes, a technique, and its special or mind move, then any others
function mbDefaultMoves(sp, lv){
  const all = mbLearnset(sp).filter(([l]) => l <= lv).map(x => x[1]).reverse(), out = [];
  // its own element's moves come first; common moves fill whatever slots are left
  const take = (test, n) => all.filter(x => !out.includes(x) && test(MB_LIB[x])).slice(0, n).forEach(x => out.push(x)), own = d => d.t !== 'common';
  take(d => own(d) && d.k === 'quick', 1); take(d => own(d) && d.k === 'main', 2); take(d => own(d) && d.k === 'util', 1); take(d => own(d) && (d.k === 'sp' || d.k === 'el'), 1);
  take(own, MB_SLOTS - out.length); take(() => true, MB_SLOTS - out.length);
  return all.filter(x => out.includes(x)).reverse();
}
// every move it has learned by its level (it fights with up to 5 of them)
// every move it has learned: its list up to its level, and any taught early with a Move scroll
const mbCanKnow = m => { const a = mbLearnset(m.sp).filter(([l]) => l <= m.lv).map(x => x[1]); (m.taught || []).forEach(n => { if (MB_LIB[n] && !a.includes(n)) a.push(n); }); return a; };
// moves it learns on reaching a level
const mbNewAt = (sp, lv) => mbLearnset(sp).filter(([l]) => l === lv).map(x => x[1]);
const MB_RENAMED = {'Fire spin': 'Ring of fire', 'Smokescreen': 'Smoke cloak', 'Inferno': 'Firestorm', 'Eruption': 'Magma burst', 'Rock smash': 'Rubble punch', 'Stone edge': 'Jagged spire', 'Ice fang': 'Frost fang', 'Ice shard': 'Icicle dart', 'Blizzard': 'Whiteout', 'Vine whip': 'Vine lash', 'Wood hammer': 'Log slam', 'Solar beam': 'Sun ray', 'Thunderbolt': 'Charge bolt', 'Wild charge': 'Power surge', 'Gust': 'Flutter', 'Air slash': 'Wind blade', 'Twister': 'Dust devil', 'Whirlpool': 'Riptide', 'Soak': 'Drench', 'Hex': 'Jinx', 'Copycat': 'Mirror trick', 'Shadow claw': 'Night claws', 'Nightmare': 'Night terror', 'Moonlit pounce': 'Moonlit ambush'};
const mbKnown = m => { if (!m.mv || !m.mv.length) m.mv = mbDefaultMoves(m.sp, m.lv); m.mv = m.mv.map(n => MB_RENAMED[n] || n).filter((n, k, a) => MB_LIB[n] && a.indexOf(n) === k); if (!m.mv.length) m.mv = mbDefaultMoves(m.sp, Math.max(m.lv, 1)); return m.mv; };
// a move ready for battle: how it's answered, its power
function mbMove(n){
  const d = MB_LIB[n]; if (!d) return null;
  const fmt = d.k === 'quick' ? 'tf' : d.k === 'main' ? 'pick' : d.k === 'sp' ? 'build' : d.k === 'util' ? d.fmt : ({ice: 'build', fire: 'tf', rock: 'tf', water: 'pick', wind: 'tf', spark: 'tf', rush: 'tf', cling: 'tf', forecast: 'tf', landfall: 'tf', mosaic: 'match'}[d.el] || 'pick');
  return {name: n, type: d.t, k: d.k, pw: d.pw || 0, fmt, fx: d.fx || {}, tip: d.tip, sig: d.sig, el: d.el, ask: d.ask, focus: d.k === 'sp' ? 3 : 0, an: d.an, sd: d.sd};
}

/* ---------- sounds: every move has its own, made from these on the fly ---------- */
const MB_PITCH = {fire: 1, rock: .7, ice: 1.5, leaf: 1.15, spark: 1.3, wind: 1.1, water: .9, shadow: .6, common: .85};
const MB_SND = {
  whoosh: p => gsNoise(0, .28, .32, 500 * p, 1.2, 'bandpass', 2600 * p),
  dash: p => { gsNoise(0, .32, .34, 300 * p, .8, 'lowpass', 2200 * p); gsTone(180 * p, 'triangle', 0, .25, .12, 90 * p); },
  swish: p => gsNoise(0, .14, .3, 2600 * p, 3, 'bandpass', 4200 * p),
  crackle: p => { for (let i = 0; i < 7; i++) gsNoise(i * .045 + Math.random() * .02, .03, .32, 3000 * p + Math.random() * 1500, 2, 'bandpass'); gsNoise(0, .35, .14, 700, 1, 'lowpass'); },
  roar: p => { gsNoise(0, .6, .38, 250 * p, .9, 'lowpass', 1400 * p); gsTone(70 * p, 'sawtooth', 0, .5, .08, 110 * p); },
  boom: p => { gsTone(140 * p, 'sine', 0, .55, .5, 38); gsNoise(0, .45, .4, 400, .8, 'lowpass', 90); },
  crunch: p => { gsNoise(0, .05, .42, 1800 * p, 2); gsNoise(.07, .06, .38, 1400 * p, 2); gsTone(220 * p, 'square', 0, .06, .1, 120 * p); },
  rise: p => { gsTone(300 * p, 'sine', 0, .45, .22, 950 * p); gsTone(450 * p, 'triangle', .05, .4, .12, 1400 * p); },
  hiss: p => gsNoise(0, .7, .28, 4200, .7, 'highpass', 2000),
  rumble: p => { gsNoise(0, .9, .42, 140 * p, .7, 'lowpass', 70); gsTone(55, 'sine', 0, .8, .25, 40); },
  thud: p => { gsTone(95 * p, 'sine', 0, .25, .45, 45); gsNoise(0, .14, .3, 260, .8, 'lowpass'); },
  crack: p => { gsNoise(0, .07, .42, 5200, 1, 'highpass'); gsTone(2400 * p, 'sine', 0, .08, .14, 1200 * p); },
  clatter: p => { for (let i = 0; i < 6; i++) gsNoise(i * .05 + Math.random() * .02, .04, .3, 900 * p + Math.random() * 600, 3); },
  glint: p => { gsTone(2200 * p, 'triangle', 0, .14, .16); gsTone(3300 * p, 'sine', .07, .16, .1); },
  howl: p => gsNoise(0, .75, .32, 600 * p, 6, 'bandpass', 1700 * p),
  ring: p => { gsTone(880 * p, 'sine', 0, .6, .16); gsTone(1320 * p, 'sine', .02, .5, .08); },
  chime: p => [0, .08, .16].forEach((d, i) => gsTone([1046, 1318, 1568][i] * Math.min(1.2, p), 'sine', d, .5, .14)),
  shimmer: p => [0, .06, .12, .18, .24].forEach((d, i) => gsTone(660 * Math.pow(1.19, i) * Math.min(1.2, p), 'sine', d, .35, .1)),
  rustle: p => { for (let i = 0; i < 5; i++) gsNoise(i * .07, .09, .2, 3400 * p, 2); },
  pluck: p => { gsTone(660 * p, 'triangle', 0, .22, .2); gsTone(990 * p, 'triangle', .05, .2, .12); },
  pop: p => { gsTone(700 * p, 'sine', 0, .09, .25, 220 * p); gsTone(900 * p, 'sine', .08, .08, .18, 300 * p); },
  zap: p => { for (let i = 0; i < 3; i++) gsTone(1200 * p - i * 200, 'square', i * .06, .07, .1, 180); gsNoise(0, .2, .2, 5000, 1, 'highpass'); },
  buzz: p => { gsTone(110 * p, 'sawtooth', 0, .45, .14); gsTone(113 * p, 'sawtooth', 0, .45, .12); },
  splash: p => { gsNoise(0, .35, .38, 1400 * p, 1, 'bandpass', 350); [0, .06, .13].forEach(d => gsTone(700 + Math.random() * 600, 'sine', d, .07, .1, 1500)); },
  gush: p => gsNoise(0, .75, .38, 1100 * p, .8, 'lowpass', 300),
  whisper: p => gsNoise(0, .6, .24, 1500 * p, 8, 'bandpass', 900 * p),
  drone: p => { gsTone(65, 'sawtooth', 0, .7, .12, 52); gsTone(98, 'sawtooth', .05, .6, .08, 78); gsNoise(0, .6, .1, 300, 2); },
};
function mbSound(name, type, at){ if (!name || !MB_SND[name] || typeof gsNoise !== 'function') return; const f = () => { try { MB_SND[name](MB_PITCH[type] || 1); } catch(e){} }; at ? setTimeout(f, at) : f(); }

/* ---------- animations: each move plays its own, in the arena's effects layer ---------- */
const MB_PAL = {fire: ['#e8461c', '#ffb02e', '#fff2a8'], rock: ['#7a6450', '#b8a68c', '#e8dcc8'], ice: ['#2fa6d6', '#9fe4ff', '#ffffff'], leaf: ['#2f8a24', '#7fd35a', '#e2f9c0'],
  spark: ['#d99a00', '#ffe14d', '#fffbe0'], wind: ['#7b96d6', '#cfdcf6', '#ffffff'], water: ['#1f6fd0', '#5ab4ff', '#d8f0ff'], shadow: ['#2a1a48', '#7b52c4', '#ffe27a'], common: ['#6f6458', '#b9ad9e', '#f3ede3']};
// a small piece of a type: a flame, a rock, a crystal, a leaf, a bolt, a gust, a drop, a dark orb (centred on 0,0)
function mbBit(t, s, c){
  const P = MB_PAL[t], f = c || P[1], o = P[0];
  const d = {
    fire: `<path d="M0 ${-16 * s} C${9 * s} ${-6 * s} ${10 * s} ${4 * s} 0 ${10 * s} C${-10 * s} ${4 * s} ${-9 * s} ${-6 * s} 0 ${-16 * s}Z" fill="${f}" stroke="${o}" stroke-width="2"/><circle cy="${3 * s}" r="${4 * s}" fill="${P[2]}"/>`,
    rock: `<path d="M${-12 * s} ${2 * s} L${-5 * s} ${-11 * s} L${10 * s} ${-8 * s} L${12 * s} ${6 * s} L${-2 * s} ${11 * s}Z" fill="${f}" stroke="${o}" stroke-width="2.5"/>`,
    ice: `<path d="M0 ${-14 * s} L${5 * s} 0 L0 ${14 * s} L${-5 * s} 0Z M${-14 * s} 0 L0 ${-4 * s} L${14 * s} 0 L0 ${4 * s}Z" fill="${f}" stroke="${o}" stroke-width="2"/>`,
    leaf: `<path d="M0 ${-14 * s} Q${11 * s} 0 0 ${14 * s} Q${-11 * s} 0 0 ${-14 * s}Z" fill="${f}" stroke="${o}" stroke-width="2"/><path d="M0 ${-12 * s} V${12 * s}" stroke="${o}" stroke-width="1.5"/>`,
    spark: `<path d="M${-3 * s} ${-16 * s} L${7 * s} ${-2 * s} L${1 * s} ${-1 * s} L${5 * s} ${15 * s} L${-7 * s} ${1 * s} L${-1 * s} 0Z" fill="${f}" stroke="${o}" stroke-width="2"/>`,
    wind: `<path d="M${-14 * s} 0 A${12 * s} ${12 * s} 0 1 1 0 ${12 * s}" stroke="${f}" stroke-width="${4 * s}" fill="none" stroke-linecap="round"/><path d="M${-7 * s} 0 A${6 * s} ${6 * s} 0 1 1 0 ${6 * s}" stroke="${P[2]}" stroke-width="${2.5 * s}" fill="none" stroke-linecap="round"/>`,
    water: `<path d="M0 ${-15 * s} Q${11 * s} ${2 * s} 0 ${11 * s} Q${-11 * s} ${2 * s} 0 ${-15 * s}Z" fill="${f}" stroke="${o}" stroke-width="2"/><circle cx="${-3 * s}" cy="${2 * s}" r="${3 * s}" fill="${P[2]}"/>`,
    shadow: `<circle r="${12 * s}" fill="${o}"/><circle r="${8 * s}" fill="${f}" opacity=".85"/><circle r="${3 * s}" fill="${P[2]}"/>`,    common: `<circle cx="${-6 * s}" cy="${2 * s}" r="${8 * s}" fill="${f}" stroke="${o}" stroke-width="2"/><circle cx="${6 * s}" cy="${3 * s}" r="${7 * s}" fill="${f}" stroke="${o}" stroke-width="2"/><circle cy="${-5 * s}" r="${8 * s}" fill="${P[2]}" stroke="${o}" stroke-width="2"/>`,
  };
  return d[t] || d.shadow;
}
const MBA = {
  reduce: () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches,
  add(L, html){ L.insertAdjacentHTML('beforeend', `<g>${html}</g>`); return L.lastElementChild; },
  // animate an svg group through transforms/opacities; removes it at the end
  go(el, kf, ms, o){ if (!el) return; const ease = (o && o.ease) || 'ease-out', delay = (o && o.delay) || 0;
    if (el.animate){ el.style.opacity = kf[0].opacity != null ? kf[0].opacity : ''; const a = el.animate(kf, {duration: ms, delay, easing: ease, fill: 'both'}); if (!(o && o.keep)) a.onfinish = () => el.remove(); }
    else if (!(o && o.keep)) setTimeout(() => el.remove(), ms + delay); },
  T: (x, y, r, s) => `translate(${x}px, ${y}px) rotate(${r || 0}deg) scale(${s == null ? 1 : s})`,
  flash(L, col, ms, op){ MBA.go(MBA.add(L, `<rect x="-200" y="-200" width="1840" height="820" fill="${col}"/>`), [{opacity: op || .45}, {opacity: 0}], ms || 380); },
};
// each style: (L = effects layer, c = {a: attacker centre, b: target centre, ga/gb: their ground lines, t: type, o: options,
// self: the attacker's slot, foe: the target's slot, dir: 1 when the attacker is on the left}) → {hit: ms to impact, end: ms}
const MB_ANIM = {
  orb(L, c){ const {a, b, t, o} = c, sz = o.sz || 1, ms = o.fast ? 340 : 520, el = MBA.add(L, `<g>${mbBit(t, 1.5 * sz)}</g>`), mid = [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - (o.arc ? 150 : 30)];
    MBA.go(el, [{transform: MBA.T(a[0], a[1], 0, .6)}, {transform: MBA.T(mid[0], mid[1], o.spin ? 360 : 90, 1), offset: .5}, {transform: MBA.T(b[0], b[1], o.spin ? 720 : 180, 1.1)}], ms, {ease: 'ease-in'});
    // a little trail of sparks behind it
    for (let i = 1; i < 4; i++){ const tr = MBA.add(L, `<g opacity=".6">${mbBit(t, .6 * sz, MB_PAL[t][2])}</g>`); MBA.go(tr, [{transform: MBA.T(a[0], a[1], 0, .4), opacity: .7}, {transform: MBA.T(mid[0], mid[1], 0, .5), opacity: .5, offset: .5}, {transform: MBA.T(b[0], b[1], 0, .2), opacity: 0}], ms, {ease: 'ease-in', delay: i * 55}); }
    return {hit: ms, end: ms + 250}; },
  volley(L, c){ const {a, b, t, o} = c, n = o.n || 3, step = 120;
    for (let i = 0; i < n; i++){ const dy = (i % 3 - 1) * 26, el = MBA.add(L, o.bubbles ? `<circle r="${12 + i % 3 * 4}" fill="${MB_PAL[t][1]}" fill-opacity=".55" stroke="#fff" stroke-width="3"/><circle cx="-4" cy="-4" r="3" fill="#fff"/>` : o.quills ? `<path d="M-20 0 L16 -4 L22 0 L16 4Z" fill="${MB_PAL[t][1]}" stroke="${MB_PAL[t][0]}" stroke-width="2"/>` : mbBit(t, o.sz || .7));
      const ang = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI;
      MBA.go(el, [{transform: MBA.T(a[0], a[1] + dy, o.quills ? ang : 0, .5)}, {transform: MBA.T(b[0] + (i % 2 ? 14 : -14), b[1] + dy * .6, o.quills ? ang : 240, 1)}], 380, {ease: 'ease-in', delay: i * step});
      mbSound(o.bubbles ? 'pop' : 'swish', t, i * step); }
    return {hit: 380 + (n - 1) * step, end: 520 + (n - 1) * step, beats: Array.from({length: n}, (_, i) => 380 + i * step)}; },
  beam(L, c){ const {a, b, t, o} = c, P = MB_PAL[t], w = o.big ? 34 : 18, ang = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI, len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let path = `M0 0 L${len} 0`;
    if (o.arc){ path = 'M0 0'; for (let i = 1; i <= 10; i++) path += ` L${len * i / 10} ${i === 10 ? 0 : (i % 2 ? -1 : 1) * (10 + Math.random() * 18)}`; }
    const el = MBA.add(L, `<g transform="translate(${a[0]} ${a[1]}) rotate(${ang})"><path d="${path}" stroke="${P[0]}" stroke-width="${w + 10}" stroke-linecap="round" fill="none" opacity=".5"/><path d="${path}" stroke="${o.sun ? '#fff6a8' : P[1]}" stroke-width="${w}" stroke-linecap="round" fill="none"/><path d="${path}" stroke="${P[2]}" stroke-width="${w / 3}" stroke-linecap="round" fill="none"/></g>`);
    const p = el.querySelectorAll('path'); p.forEach(x => { x.style.strokeDasharray = len + 40; x.style.strokeDashoffset = len + 40; if (x.animate) x.animate([{strokeDashoffset: len + 40}, {strokeDashoffset: 0}], {duration: 260, easing: 'ease-out', fill: 'forwards'}); });
    MBA.go(el, [{opacity: 1}, {opacity: 1, offset: .7}, {opacity: 0}], o.big ? 900 : 620);
    if (o.gust) for (let i = 0; i < 10; i++){ const s = MBA.add(L, mbBit(t, .7)); MBA.go(s, [{transform: MBA.T(a[0], a[1] + (Math.random() - .5) * 60, 0, .4)}, {transform: MBA.T(b[0] + (Math.random() - .5) * 80, b[1] + (Math.random() - .5) * 80, 300, 1)}], 420, {delay: i * 40, ease: 'ease-in'}); }
    if (o.sun) MBA.flash(L, '#fff6c0', 520, .35);
    return {hit: 260, end: o.big ? 900 : 640}; },
  slash(L, c){ const {b, t, o} = c, n = o.n || 1, P = MB_PAL[t], r = o.big ? 110 : o.small ? 60 : 80;
    for (let i = 0; i < n; i++){ const rot = -35 + i * 30 + (i % 2 ? 180 : 0), el = MBA.add(L, `<g transform="translate(${b[0]} ${b[1]}) rotate(${rot})"><path d="M${-r} ${-r * .3} Q0 ${r * .5} ${r} ${-r * .3}" stroke="${P[2]}" stroke-width="${o.big ? 14 : 9}" fill="none" stroke-linecap="round"/><path d="M${-r} ${-r * .3} Q0 ${r * .5} ${r} ${-r * .3}" stroke="${P[1]}" stroke-width="${o.big ? 6 : 4}" fill="none" stroke-linecap="round"/></g>`);
      el.querySelectorAll('path').forEach(x => { x.style.strokeDasharray = 3 * r; x.style.strokeDashoffset = 3 * r; if (x.animate) x.animate([{strokeDashoffset: 3 * r}, {strokeDashoffset: 0}], {duration: 160, delay: i * 140, fill: 'forwards'}); });
      MBA.go(el, [{opacity: 1}, {opacity: 1, offset: .6}, {opacity: 0}], 420, {delay: i * 140}); if (i) mbSound('swish', t, i * 140); }
    return {hit: 120, end: 420 + (n - 1) * 140, beats: Array.from({length: n}, (_, i) => 120 + i * 140)}; },
  bite(L, c){ const {b, t, o} = c, P = MB_PAL[t], s = o.big ? 1.4 : o.small ? .8 : 1.1, jaw = d => `<path d="M-60 ${d * 6} Q0 ${d * 60} 60 ${d * 6} L48 ${d * 18} L36 ${d * 4} L24 ${d * 22} L12 ${d * 6} L0 ${d * 24} L-12 ${d * 6} L-24 ${d * 22} L-36 ${d * 4} L-48 ${d * 18}Z" fill="${o.fire ? P[1] : o.ice ? '#d8f4ff' : '#fff'}" stroke="${P[0]}" stroke-width="4"/>`;
    const top = MBA.add(L, `<g transform="translate(${b[0]} ${b[1]}) scale(${s})"><g>${jaw(-1)}</g></g>`), bot = MBA.add(L, `<g transform="translate(${b[0]} ${b[1]}) scale(${s})"><g>${jaw(1)}</g></g>`);
    MBA.go(top.firstElementChild.firstElementChild, [{transform: 'translate(0px,-70px)', opacity: 0}, {transform: 'translate(0px,-60px)', opacity: 1, offset: .4}, {transform: 'translate(0px,-4px)', opacity: 1, offset: .7}, {transform: 'translate(0px,-4px)', opacity: 0}], 520, {keep: 1});
    MBA.go(bot.firstElementChild.firstElementChild, [{transform: 'translate(0px,70px)', opacity: 0}, {transform: 'translate(0px,60px)', opacity: 1, offset: .4}, {transform: 'translate(0px,4px)', opacity: 1, offset: .7}, {transform: 'translate(0px,4px)', opacity: 0}], 520, {keep: 1});
    setTimeout(() => { top.remove(); bot.remove(); }, 560);
    if (o.fire) MB_ANIM.burst(L, {...c, o: {n: 8}}, 360);
    if (o.ice) MB_ANIM.freezeover(L, {...c, o: {fast: 1}});
    if (o.blaze) setTimeout(() => MB_ANIM.scorch(L, c), 320);
    return {hit: 360, end: 600}; },
  lunge(L, c){ const {a, b, t, o, self, dir} = c, dx = (b[0] - a[0]) * .62, dy = (b[1] - a[1]) * .62, P = MB_PAL[t], up = o.fly ? 60 : 0;
    // one dash: wind up, then forward; with twice, two dashes in one smooth motion
    const dash = (s, e) => [{transform: `translate(${-dir * 26}px,6px)`, offset: s + (e - s) * .25}, {transform: `translate(${dx}px,${dy - up}px)`, offset: s + (e - s) * .55}, {transform: `translate(${dx * .9}px,${dy}px)`, offset: s + (e - s) * .65}];
    const ms = o.twice ? 1400 : 720, runs = o.twice ? [[0, .5], [.5, 1]] : [[0, 1]];
    if (self && self.animate) self.animate([{transform: 'translate(0px,0px)'}, ...runs.flatMap(([s0, e]) => [...dash(s0, e), ...(e < 1 ? [{transform: 'translate(0px,0px)', offset: e}] : [])]), {transform: 'translate(0px,0px)'}], {duration: ms, easing: 'ease-in-out'});
    // the trail starts once the monster moves forward and follows just behind it
    const hits = runs.map(([s0, e]) => Math.round(ms * (s0 + (e - s0) * .55)));
    runs.forEach(([s0, e]) => { const go = ms * (s0 + (e - s0) * .25), arrive = ms * (s0 + (e - s0) * .55);
      if (o.trail) for (let i = 0; i < 8; i++){ const f = i / 8, s = MBA.add(L, o.zig ? `<path d="M-8 -10 L4 -2 L-2 0 L8 10" stroke="${P[1]}" stroke-width="5" fill="none"/>` : mbBit(t, .8, i % 2 ? P[1] : P[2]));
        MBA.go(s, [{transform: MBA.T(a[0] + dx * f, a[1] + (dy - up) * f, 0, 1), opacity: .9}, {transform: MBA.T(a[0] + dx * f - dir * 30, a[1] + (dy - up) * f + 20, 90, .3), opacity: 0}], 420, {delay: go + (arrive - go) * (f + .08)}); } });
    hits.forEach(h => { if (o.claws) setTimeout(() => MB_ANIM.claws(L, c), h - 40); else MB_ANIM.burst(L, {...c, o: {n: o.big ? 12 : 7, big: o.big}}, h); });
    return {hit: hits[0], end: ms + 40, ...(hits.length > 1 ? {beats: hits} : {})}; },
  spiral(L, c){ const {b, t, o, gb} = c, P = MB_PAL[t], n = o.big ? 16 : 10, h = o.tall ? 220 : 110, cy = o.flat ? gb - 10 : b[1];
    for (let i = 0; i < n; i++){ const el = MBA.add(L, `<g transform="translate(${b[0]} ${cy})"><g>${mbBit(t, o.coil ? 1 : .9, [P[0], P[1], P[2]][i % 3])}</g></g>`), ph = i / n * 360, rx = o.flat ? 110 : 80;
      const kf = Array.from({length: 9}, (_, k) => { const ang = (ph + k * 90) * Math.PI / 180, y = o.flat ? Math.sin(ang) * 26 : (k / 8 - .5) * h * -1; return {transform: `translate(${(Math.cos(ang) * rx * (o.coil ? 1 - k / 12 : 1)).toFixed(1)}px, ${y.toFixed(1)}px) rotate(${k * 90}deg)`}; });
      MBA.go(el.firstElementChild.firstElementChild, kf, o.big ? 1000 : 820, {delay: i * 25, ease: 'linear'}); setTimeout(() => el.remove(), (o.big ? 1000 : 820) + i * 25 + 40); }
    if (o.coil) MB_ANIM.bite(L, {...c, o: {small: 1}});
    return {hit: 300, end: o.big ? 1100 : 900}; },
  erupt(L, c){ const {b, t, o, gb} = c, P = MB_PAL[t], n = o.n || 5;
    for (let i = 0; i < n; i++){ const x = b[0] + (i - (n - 1) / 2) * (o.big ? 46 : 38), hgt = (o.big ? 170 : 120) * (.7 + Math.random() * .5), w = o.spike ? 26 : 22, col = o.vines || o.tree ? P[0] : P[1];
      const shape = o.spike || t === 'rock' ? `<path d="M${-w} 0 L0 ${-hgt} L${w} 0Z" fill="${P[1]}" stroke="${P[0]}" stroke-width="4"/>` : o.vines || o.tree ? `<path d="M0 0 Q${-20} ${-hgt / 2} ${8} ${-hgt}" stroke="${col}" stroke-width="12" fill="none" stroke-linecap="round"/><g transform="translate(8 ${-hgt})">${mbBit('leaf', 1.2)}</g>` : `<path d="M${-w} 0 Q${-w * .6} ${-hgt * .6} 0 ${-hgt} Q${w * .6} ${-hgt * .6} ${w} 0Z" fill="${col}" stroke="${P[0]}" stroke-width="3"/><path d="M${-w / 2} 0 Q0 ${-hgt * .7} ${w / 2} 0Z" fill="${P[2]}"/>`;
      const el = MBA.add(L, `<g transform="translate(${x} ${gb + 6})"><g>${shape}</g></g>`);
      MBA.go(el.firstElementChild.firstElementChild, [{transform: 'scale(1, 0)'}, {transform: 'scale(1, 1.08)', offset: .35}, {transform: 'scale(1, 1)', offset: .7}, {transform: 'scale(.8, 0)'}], 760, {delay: i * 60, keep: 1}); setTimeout(() => el.remove(), 800 + i * 60); }
    if (o.big) MB_ANIM.burst(L, {...c, o: {n: 10}}, 300);
    return {hit: 260, end: 760 + n * 60}; },
  rain(L, c){ const {b, t, o} = c, P = MB_PAL[t], n = o.one ? 1 : o.big ? 14 : 9;
    for (let i = 0; i < n; i++){ const x = b[0] + (o.one ? 0 : (Math.random() - .5) * 200), s = o.one ? 3 : o.rocks ? 1.6 : 1, el = MBA.add(L, o.soft ? `<path d="M0 -18 Q10 0 0 10 Q-10 0 0 -18Z" fill="${P[1]}" opacity=".8"/>` : mbBit(o.rocks ? 'rock' : t, s));
      MBA.go(el, [{transform: MBA.T(x - 60, b[1] - 360, 0, s > 2 ? .6 : 1), opacity: 0}, {transform: MBA.T(x - 30, b[1] - 220, 60, 1), opacity: 1, offset: .3}, {transform: MBA.T(x, b[1] + (Math.random() - .5) * 30, 140, 1)}], o.one ? 600 : 520, {ease: 'ease-in', delay: o.one ? 0 : i * 45}); }
    if (o.big || o.one) MB_ANIM.burst(L, {...c, o: {n: 10, big: 1}}, o.one ? 600 : 520);
    return {hit: o.one ? 600 : 520, end: o.one ? 800 : 520 + n * 45 + 100}; },
  wave(L, c){ const {a, b, t, o, ga, gb, dir} = c, P = MB_PAL[t], h = o.big ? 200 : o.ring ? 120 : 90;
    if (o.ring){ const el = MBA.add(L, `<g transform="translate(${a[0]} ${a[1]})"><circle r="40" fill="none" stroke="${P[1]}" stroke-width="14"/><circle r="40" fill="none" stroke="${P[0]}" stroke-width="5"/></g>`);
      MBA.go(el.firstElementChild.parentNode, [{opacity: 1}, {opacity: 0}], 700); el.querySelectorAll('circle').forEach(ci => ci.animate && ci.animate([{r: 40}, {r: Math.hypot(b[0] - a[0], b[1] - a[1]) + 60}], {duration: 600, easing: 'ease-out', fill: 'forwards'}));
      return {hit: 480, end: 720}; }
    const crest = o.gust ? `<g>${[0, 1, 2].map(k => `<path d="M${-60 + k * 30} ${-h * .3 - k * 26} q40 -30 80 0" stroke="${P[k % 2 ? 1 : 2]}" stroke-width="8" fill="none" stroke-linecap="round"/>`).join('')}</g>`
      : `<path d="M-90 0 Q-70 ${-h} 20 ${-h * .9} Q70 ${-h * .8} 60 ${-h * .45} Q30 ${-h * .65} 10 ${-h * .4} Q60 ${-h * .2} 90 0Z" fill="${P[1]}" stroke="${P[0]}" stroke-width="5"/><path d="M-40 ${-h * .5} Q0 ${-h * .85} 40 ${-h * .7}" stroke="${P[2]}" stroke-width="8" fill="none" stroke-linecap="round"/>`;
    const el = MBA.add(L, `<g><g transform="scale(${dir} 1)">${crest}</g></g>`), y0 = o.gust ? a[1] : ga, y1 = o.gust ? b[1] : gb;
    MBA.go(el, [{transform: MBA.T(a[0] - dir * 40, y0, 0, .5), opacity: .2}, {transform: MBA.T((a[0] + b[0]) / 2, (y0 + y1) / 2, 0, 1), opacity: 1, offset: .5}, {transform: MBA.T(b[0] + dir * 60, y1, 0, 1.15), opacity: 0}], o.pull ? 900 : 700, {ease: 'ease-in'});
    if (o.pull) setTimeout(() => MB_ANIM.spiral(L, {...c, o: {flat: 1}}), 520);
    return {hit: o.pull ? 520 : 460, end: o.pull ? 1300 : 720}; },
  bolt(L, c){ const {b, t, o} = c, P = MB_PAL[t], n = o.n || 1;
    for (let i = 0; i < n; i++){ const x = b[0] + (n > 1 ? (i - (n - 1) / 2) * 50 : 0); let d = `M${x + 20} -20`; for (let y = 20; y < b[1]; y += 40) d += ` L${x + (Math.random() - .5) * (o.small ? 30 : 60)} ${y}`; d += ` L${x} ${b[1]}`;
      const el = MBA.add(L, `<path d="${d}" stroke="${P[0]}" stroke-width="${o.big ? 18 : o.small ? 8 : 12}" fill="none" stroke-linejoin="bevel"/><path d="${d}" stroke="${P[2]}" stroke-width="${o.big ? 7 : 4}" fill="none"/>`);
      MBA.go(el, [{opacity: 0}, {opacity: 1, offset: .1}, {opacity: .2, offset: .3}, {opacity: 1, offset: .45}, {opacity: 0}], 420, {delay: i * 110}); }
    MBA.flash(L, '#fffbe0', 300, o.big ? .55 : .25);
    MB_ANIM.burst(L, {...c, o: {n: 6}}, 120);
    return {hit: 120, end: 420 + (n - 1) * 110, beats: n > 1 ? Array.from({length: n}, (_, i) => 120 + i * 110) : null}; },
  burst(L, c, delay){ const {b, t, o} = c, n = o.n || 8, P = MB_PAL[t];
    setTimeout(() => { const ring = MBA.add(L, `<circle cx="${b[0]}" cy="${b[1]}" r="20" fill="${P[2]}" opacity=".7"/>`); MBA.go(ring, [{opacity: .8, transform: `translate(${b[0]}px,${b[1]}px) scale(.4) translate(${-b[0]}px,${-b[1]}px)`}, {opacity: 0, transform: `translate(${b[0]}px,${b[1]}px) scale(${o.big ? 4 : 2.6}) translate(${-b[0]}px,${-b[1]}px)`}], 380);
      for (let i = 0; i < n; i++){ const ang = i / n * Math.PI * 2 + Math.random() * .4, dist = (o.big ? 120 : 80) * (.7 + Math.random() * .5), el = MBA.add(L, mbBit(t, .6, P[i % 3]));
        MBA.go(el, [{transform: MBA.T(b[0], b[1], 0, 1)}, {transform: MBA.T(b[0] + Math.cos(ang) * dist, b[1] + Math.sin(ang) * dist, 180, .3), opacity: 0}], 480, {ease: 'cubic-bezier(.2,.8,.4,1)'}); } }, delay || 0);
    return {hit: 0, end: 480 + (delay || 0)}; },
  aura(L, c){ const {a, t, o, self, ga} = c, P = MB_PAL[t];
    const ring = MBA.add(L, `<g transform="translate(${a[0]} ${a[1]})"><ellipse rx="90" ry="22" cy="${ga - a[1] - 4}" fill="none" stroke="${P[1]}" stroke-width="6"/><ellipse rx="90" ry="22" cy="${ga - a[1] - 4}" fill="${P[1]}" opacity=".2"/></g>`);
    MBA.go(ring, [{opacity: 0}, {opacity: 1, offset: .2}, {opacity: 0}], 900);
    for (let i = 0; i < 12; i++){ const x = a[0] + (Math.random() - .5) * 150, el = MBA.add(L, o.mirror ? `<rect x="-8" y="-12" width="16" height="24" rx="3" fill="${P[2]}" stroke="${P[1]}" stroke-width="3"/>` : o.streaks ? `<path d="M0 0 v-30" stroke="${P[2]}" stroke-width="4" stroke-linecap="round"/>` : o.sparks ? `<path d="M-6 -8 L4 -1 L-1 1 L6 9" stroke="${P[1]}" stroke-width="4" fill="none"/>` : mbBit(t, .7, P[i % 3]));
      MBA.go(el, [{transform: MBA.T(x, ga - 10, 0, .5), opacity: 0}, {transform: MBA.T(x, ga - 60, 0, 1), opacity: 1, offset: .3}, {transform: MBA.T(x + (Math.random() - .5) * 30, o.sink ? ga : a[1] - 130, o.streaks ? 0 : 120, .6), opacity: 0}], 820, {delay: i * 40}); }
    if (self && self.animate) self.animate(o.lift ? [{transform: 'translate(0,0)'}, {transform: 'translate(0px,-30px)', offset: .5}, {transform: 'translate(0,0)'}] : [{filter: 'none'}, {filter: `drop-shadow(0 0 16px ${P[1]})`, offset: .5}, {filter: 'none'}], {duration: 900});
    return {hit: 300, end: 900}; },
  shield(L, c){ const {a, t, o, ga} = c, P = MB_PAL[t], k = o.layers ? (c.n || 1) : 1;
    for (let j = 0; j < k; j++){ const r = 95 + j * 18, el = MBA.add(L, o.wall ? `<g transform="translate(${a[0] + c.dir * 90} ${ga})">${Array.from({length: 3}, (_, i) => `<rect x="${-22}" y="${-56 - i * 44 - j * 8}" width="44" height="40" rx="6" fill="${P[1]}" stroke="${P[0]}" stroke-width="4"/>`).join('')}</g>`
      : `<g transform="translate(${a[0]} ${a[1]})"><path d="M${-r} 40 A${r} ${r * 1.1} 0 0 1 ${r} 40" fill="${P[2]}" fill-opacity=".25" stroke="${P[1]}" stroke-width="6"/>${o.sparks ? `<path d="M-40 -60 l12 18 l-8 2 l14 20 M40 -50 l-10 16 l8 2 l-12 18" stroke="${P[0]}" stroke-width="4" fill="none"/>` : ''}</g>`);
      MBA.go(el, [{opacity: 0, transform: o.wall ? 'translate(0px,60px)' : 'scale(.98)'}, {opacity: 1, transform: 'translate(0px,0px)', offset: .3}, {opacity: 1, offset: .75}, {opacity: 0}], 1000, {delay: j * 160}); }
    return {hit: 300, end: 1000 + k * 160}; },
  cloud(L, c){ const {a, b, t, o} = c, at = o.self ? a : b, col = o.col || MB_PAL[t][2];
    for (let i = 0; i < 9; i++){ const el = MBA.add(L, `<circle r="${30 + Math.random() * 26}" fill="${col}" opacity=".75"/>${o.spores ? `<circle r="5" cx="${(Math.random() - .5) * 40}" cy="${(Math.random() - .5) * 40}" fill="#ffe27a"/>` : ''}`), x = at[0] + (Math.random() - .5) * 140, y = at[1] + (Math.random() - .5) * 90;
      MBA.go(el, [{transform: MBA.T(o.self ? x : (a[0] + x) / 2, o.self ? y + 40 : (a[1] + y) / 2, 0, .3), opacity: 0}, {transform: MBA.T(x, y, 0, 1), opacity: .85, offset: .4}, {transform: MBA.T(x + (Math.random() - .5) * 40, y - 20, 0, 1.3), opacity: 0}], 1000, {delay: i * 40}); }
    return {hit: 420, end: 1100}; },
  drain(L, c){ const {a, b, t, o} = c, n = o.big ? 12 : 8, P = MB_PAL[t];
    if (o.big) MB_ANIM.curse(L, {...c, o: {}});
    for (let i = 0; i < n; i++){ const el = MBA.add(L, `<circle r="${o.big ? 10 : 8}" fill="${i % 2 ? P[1] : '#7fe08a'}" stroke="#fff" stroke-width="2"/>`), mid = [(a[0] + b[0]) / 2 + (Math.random() - .5) * 120, Math.min(a[1], b[1]) - 60 - Math.random() * 80];
      MBA.go(el, [{transform: MBA.T(b[0], b[1], 0, .4)}, {transform: MBA.T(mid[0], mid[1], 0, 1), offset: .5}, {transform: MBA.T(a[0], a[1], 0, .5), opacity: .2}], 700, {delay: 300 + i * 50, ease: 'ease-in-out'}); }
    return {hit: 260, end: 1000 + n * 50}; },
  heal(L, c){ const {a, t} = c, P = MB_PAL[t];
    for (let i = 0; i < 10; i++){ const x = a[0] + (Math.random() - .5) * 140, el = MBA.add(L, i % 2 ? `<path d="M-4 -12 h8 v8 h8 v8 h-8 v8 h-8 v-8 h-8 v-8 h8Z" fill="#7fe08a" stroke="#fff" stroke-width="2"/>` : mbBit('leaf', .7, P[1]));
      MBA.go(el, [{transform: MBA.T(x, a[1] + 60, 0, .4), opacity: 0}, {transform: MBA.T(x, a[1], 30, 1), opacity: 1, offset: .4}, {transform: MBA.T(x, a[1] - 110, 60, .6), opacity: 0}], 900, {delay: i * 50}); }
    return {hit: 200, end: 1100}; },
  curse(L, c){ const {b, t, o} = c, P = MB_PAL[t], n = o.big ? 10 : 7;
    for (let i = 0; i < n; i++){ const ang = i / n * Math.PI * 2, el = MBA.add(L, `<g transform="translate(${b[0]} ${b[1]})"><g>${o.rings ? `<circle r="16" fill="none" stroke="${P[1]}" stroke-width="5"/>` : o.frost ? mbBit('ice', .7) : o.eyes ? `<ellipse rx="12" ry="7" fill="${P[2]}"/><circle r="4" fill="${P[0]}"/>` : `<path d="M-8 -8 L8 8 M8 -8 L-8 8 M0 -12 V12" stroke="${P[1]}" stroke-width="4" stroke-linecap="round"/>`}</g></g>`);
      const kf = Array.from({length: 7}, (_, k) => { const g = ang + k * .6, rr = 110 - k * 14; return {transform: `translate(${(Math.cos(g) * rr).toFixed(1)}px, ${(Math.sin(g) * rr * .6).toFixed(1)}px) rotate(${k * 40}deg)`, opacity: k === 6 ? 0 : 1}; });
      MBA.go(el.firstElementChild.firstElementChild, kf, 900, {delay: i * 40, ease: 'linear'}); setTimeout(() => el.remove(), 960 + i * 40); }
    if (o.big) MBA.flash(L, P[0], 600, .4);
    return {hit: 600, end: 1000}; },
  motes(L, c){ const {b, t} = c, n = c.n || 1; for (let j = 0; j < n; j++) setTimeout(() => MB_ANIM.orb(L, {...c, o: {sz: .9, arc: 1}}), j * 150);
    for (let j = 0; j < n; j++) setTimeout(() => MB_ANIM.erupt(L, {...c, o: {n: 2 + j}}), 500 + j * 160);
    return {hit: 520, end: 900 + n * 160}; },
  seeds(L, c){ const {a, b, t, ga} = c, P = MB_PAL[t];
    for (let i = 0; i < 5; i++){ const x = a[0] + (i - 2) * 34, el = MBA.add(L, `<ellipse rx="6" ry="9" fill="#8a5a2e" stroke="#4e3420" stroke-width="2"/>`); MBA.go(el, [{transform: MBA.T(a[0], a[1] - 60, 0, .6)}, {transform: MBA.T(x, a[1] - 140, 90, 1), offset: .4}, {transform: MBA.T(x, ga - 4, 180, 1)}], 620, {delay: i * 60, ease: 'ease-in'});
      setTimeout(() => { const sp = MBA.add(L, `<g transform="translate(${x} ${ga - 4})"><g><path d="M0 0 Q-2 -18 4 -28" stroke="${P[0]}" stroke-width="4" fill="none"/><g transform="translate(4 -28) rotate(30)">${mbBit('leaf', .6)}</g></g></g>`); MBA.go(sp.firstElementChild.firstElementChild, [{transform: 'scale(0)'}, {transform: 'scale(1.1)', offset: .4}, {transform: 'scale(1)', offset: .8}, {transform: 'scale(1)', opacity: 0}], 900, {keep: 1}); setTimeout(() => sp.remove(), 950); }, 620 + i * 60); }
    return {hit: 600, end: 1500}; },
  bank(L, c){ const {a, t} = c, P = MB_PAL[t], r = 20 + Math.min(30, (c.n || 8) / 2);
    const el = MBA.add(L, `<circle r="${r}" fill="${P[1]}" stroke="${P[0]}" stroke-width="5"/><path d="M-10 -14 L6 -2 L-2 0 L10 14" stroke="#fff" stroke-width="5" fill="none"/>`);
    MBA.go(el, [{opacity: 0, transform: MBA.T(a[0], a[1], 0, .3)}, {opacity: 1, transform: MBA.T(a[0], a[1] - 110, 180, 1.1), offset: .5}, {opacity: 0, transform: MBA.T(a[0], a[1] - 120, 360, 1)}], 800);
    for (let i = 0; i < 6; i++){ const s = MBA.add(L, `<path d="M-6 -8 L4 -1 L-1 1 L6 9" stroke="${P[1]}" stroke-width="4" fill="none"/>`), g = i / 6 * Math.PI * 2;
      MBA.go(s, [{transform: MBA.T(a[0] + Math.cos(g) * 90, a[1] - 110 + Math.sin(g) * 60, 0, 1), opacity: 1}, {transform: MBA.T(a[0], a[1] - 110, 90, .3), opacity: 0}], 500, {delay: 100 + i * 40}); }
    return {hit: 300, end: 800}; },
  weather(L, c){ const {t, o} = c; MBA.flash(L, o.wx === 'snow' ? '#e8f6ff' : '#9fc8f0', 700, .5);
    for (let i = 0; i < 30; i++){ const x = Math.random() * 1440, el = MBA.add(L, o.wx === 'snow' ? `<circle r="${3 + Math.random() * 4}" fill="#fff"/>` : `<path d="M0 0 l-6 20" stroke="#cfe6ff" stroke-width="3"/>`);
      MBA.go(el, [{transform: MBA.T(x, -20, 0, 1)}, {transform: MBA.T(x - 60, 420, 0, 1)}], o.wx === 'snow' ? 1400 : 700, {delay: i * 25, ease: 'linear'}); }
    return {hit: 400, end: 1300}; },
  flash(L, c){ MBA.flash(L, '#ffffff', 700, .7); MB_ANIM.wave(L, {...c, o: {gust: 1}}); return {hit: 300, end: 800}; },
  freezeover(L, c){ const {b, t, o} = c, P = MB_PAL[t];
    for (let i = 0; i < 8; i++){ const ang = i / 8 * Math.PI * 2, el = MBA.add(L, mbBit('ice', 1.2)); MBA.go(el, [{transform: MBA.T(b[0] + Math.cos(ang) * 160, b[1] + Math.sin(ang) * 110, 0, .5), opacity: 0}, {transform: MBA.T(b[0] + Math.cos(ang) * 50, b[1] + Math.sin(ang) * 36, 180, 1), opacity: 1}], o.fast ? 340 : 520, {ease: 'ease-in', delay: i * 20}); }
    setTimeout(() => { const blk = MBA.add(L, `<rect x="${b[0] - 80}" y="${b[1] - 90}" width="160" height="170" rx="18" fill="${P[1]}" fill-opacity=".45" stroke="#fff" stroke-width="5"/><path d="M${b[0] - 50} ${b[1] - 60} l30 40 M${b[0] + 30} ${b[1] - 70} l-20 50" stroke="#fff" stroke-width="4" opacity=".8"/>`); MBA.go(blk, [{opacity: 0}, {opacity: 1, offset: .2}, {opacity: 1, offset: .7}, {opacity: 0}], 900); }, o.fast ? 340 : 520);
    MBA.flash(L, '#e8f6ff', 500, .3);
    return {hit: o.fast ? 360 : 540, end: 1300}; },
  quake(L, c){ const {b, t, o, gb, foe, self} = c, P = MB_PAL['rock'];
    const g = L.closest('svg'); if (g && g.animate) g.animate([{transform: 'translate(0,0)'}, {transform: 'translate(-10px,4px)'}, {transform: 'translate(9px,-3px)'}, {transform: 'translate(-6px,2px)'}, {transform: 'translate(0,0)'}], {duration: 600, iterations: 1});
    if (o.lift && self && self.animate) self.animate([{transform: 'translate(0,0)'}, {transform: 'translate(0px,-50px)', offset: .4}, {transform: 'translate(0,0)', offset: .55}, {transform: 'translate(0,0)'}], {duration: 700});
    for (let i = 0; i < 7; i++){ const x = b[0] - 160 + i * 52, el = MBA.add(L, `<path d="M${x} ${gb + 8} l10 -18 l12 10 l10 -22 l12 14" stroke="${P[0]}" stroke-width="5" fill="none"/>`); MBA.go(el, [{opacity: 0}, {opacity: 1, offset: .2}, {opacity: 0}], 800, {delay: 200 + i * 30}); }
    MB_ANIM.erupt(L, {...c, t: 'rock', o: {n: 4, spike: 1}});
    return {hit: 360, end: 900}; },
  whip(L, c){ const {a, b, t} = c, P = MB_PAL[t], mx = (a[0] + b[0]) / 2, my = Math.min(a[1], b[1]) - 120, d = `M${a[0]} ${a[1]} Q${mx} ${my} ${b[0]} ${b[1]}`, len = Math.hypot(b[0] - a[0], b[1] - a[1]) * 1.3;
    const el = MBA.add(L, `<path d="${d}" stroke="${P[0]}" stroke-width="14" fill="none" stroke-linecap="round"/><path d="${d}" stroke="${P[1]}" stroke-width="7" fill="none" stroke-linecap="round"/>`);
    el.querySelectorAll('path').forEach(x => { x.style.strokeDasharray = len; x.style.strokeDashoffset = len; if (x.animate) x.animate([{strokeDashoffset: len}, {strokeDashoffset: 0, offset: .5}, {strokeDashoffset: -len}], {duration: 640, fill: 'forwards'}); });
    MBA.go(el, [{opacity: 1}, {opacity: 1}], 660);
    MB_ANIM.slash(L, {...c, o: {n: 1, small: 1}});
    return {hit: 330, end: 680}; },
  scatter(L, c){ const {b, t, gb} = c; for (let i = 0; i < 9; i++){ const x = b[0] + (Math.random() - .5) * 260, el = MBA.add(L, `<path d="M-10 0 L0 -18 L10 0Z" fill="${MB_PAL.rock[1]}" stroke="${MB_PAL.rock[0]}" stroke-width="3"/>`);
      MBA.go(el, [{transform: MBA.T(c.a[0], c.a[1], 0, .5)}, {transform: MBA.T((c.a[0] + x) / 2, Math.min(c.a[1], b[1]) - 120, 180, 1), offset: .5}, {transform: MBA.T(x, gb + 4 + Math.random() * 14, 360, 1)}, ], 700, {delay: i * 40, keep: 1}); setTimeout(() => el.remove(), 1800); }
    return {hit: 600, end: 1100}; },
  roots(L, c){ const {a, t, ga} = c, P = MB_PAL[t]; for (let i = 0; i < 6; i++){ const x = a[0] + (i - 2.5) * 30, el = MBA.add(L, `<path d="M${x} ${ga - 30} q${(i % 2 ? 1 : -1) * 20} 30 ${(i % 2 ? 1 : -1) * 10} 60" stroke="${P[0]}" stroke-width="8" fill="none" stroke-linecap="round"/>`);
      MBA.go(el, [{opacity: 0}, {opacity: 1, offset: .3}, {opacity: 1, offset: .8}, {opacity: 0}], 1000, {delay: i * 50}); } MB_ANIM.heal(L, c); return {hit: 300, end: 1100}; },
  gaze(L, c){ const {a, b, t} = c, P = MB_PAL[t];
    const eyes = MBA.add(L, `<g transform="translate(${a[0]} ${a[1] - 120})"><ellipse cx="-26" rx="20" ry="10" fill="${P[2]}"/><ellipse cx="26" rx="20" ry="10" fill="${P[2]}"/><circle cx="-26" r="5" fill="${P[0]}"/><circle cx="26" r="5" fill="${P[0]}"/></g>`);
    MBA.go(eyes, [{opacity: 0}, {opacity: 1, offset: .3}, {opacity: 1, offset: .8}, {opacity: 0}], 1000);
    MBA.flash(L, P[0], 700, .35); MB_ANIM.curse(L, {...c, o: {eyes: 1}}); return {hit: 500, end: 1000}; },
  blink(L, c){ const {a, b, t, o, self, dir} = c, P = MB_PAL[t];
    if (self && self.animate) self.animate([{opacity: 1}, {opacity: 0, offset: .15}, {opacity: 0, transform: `translate(${(b[0] - a[0]) * .7}px, ${(b[1] - a[1]) * .7}px)`, offset: .3}, {opacity: 1, transform: `translate(${(b[0] - a[0]) * .7}px, ${(b[1] - a[1]) * .7}px)`, offset: .45}, {opacity: 1, transform: `translate(${(b[0] - a[0]) * .7}px, ${(b[1] - a[1]) * .7}px)`, offset: .6}, {opacity: 0, offset: .75}, {opacity: 1, transform: 'translate(0,0)'}], {duration: 900});
    [a, b].forEach((p, k) => { const el = MBA.add(L, `<ellipse cx="${p[0]}" cy="${p[1]}" rx="70" ry="80" fill="${P[0]}" opacity=".7"/>`); MBA.go(el, [{opacity: 0}, {opacity: .8, offset: .3}, {opacity: 0}], 400, {delay: k * 250}); });
    if (o.moon){ const m = MBA.add(L, `<circle cx="${b[0] + 80}" cy="${b[1] - 140}" r="36" fill="#fff6c0"/><circle cx="${b[0] + 96}" cy="${b[1] - 150}" r="32" fill="${P[0]}"/>`); MBA.go(m, [{opacity: 0}, {opacity: 1, offset: .3}, {opacity: 0}], 1000); }
    MB_ANIM.slash(L, {...c, o: {n: 2}}); return {hit: 420, end: 920}; },
  dive(L, c){ const {a, b, t, self} = c;
    if (self && self.animate) self.animate([{transform: 'translate(0,0)'}, {transform: 'translate(0px,-420px)', offset: .3}, {transform: `translate(${b[0] - a[0]}px, -420px)`, offset: .45}, {transform: `translate(${(b[0] - a[0]) * .9}px, ${b[1] - a[1]}px)`, offset: .62}, {transform: 'translate(0,0)'}], {duration: 1200, easing: 'ease-in-out'});
    setTimeout(() => MB_ANIM.burst(L, {...c, o: {n: 14, big: 1}}), 740); MB_ANIM.wave(L, {...c, o: {gust: 1}}); return {hit: 740, end: 1250}; },
  eclipse(L, c){ const {b, t} = c, P = MB_PAL[t];
    const s = MBA.add(L, `<circle cx="${b[0]}" cy="${b[1] - 150}" r="50" fill="#fff6c0"/>`), m = MBA.add(L, `<circle cx="${b[0] - 100}" cy="${b[1] - 150}" r="50" fill="${P[0]}"/>`);
    MBA.go(s, [{opacity: 0}, {opacity: 1, offset: .2}, {opacity: 1, offset: .8}, {opacity: 0}], 1100); MBA.go(m, [{transform: 'translate(0px,0px)'}, {transform: 'translate(100px,0px)', offset: .5}, {transform: 'translate(100px,0px)', opacity: 0}], 1100);
    setTimeout(() => { MBA.flash(L, P[0], 600, .55); MB_ANIM.drain(L, c); }, 520); return {hit: 620, end: 1700}; },
};
// more styles, so that no two moves look the same
// pin: a shape placed at x,y whose own transform can be animated around that point; run: animate it, then clear it away
MBA.pin = (L, x, y, html, rot) => MBA.add(L, `<g transform="translate(${x} ${y})${rot ? ` rotate(${rot})` : ''}"><g>${html}</g></g>`).firstElementChild.firstElementChild;
MBA.run = (el, kf, ms, o) => { if (!el) return; const top = el.parentNode.parentNode; MBA.go(el, kf, ms, {...(o || {}), keep: 1}); setTimeout(() => top.remove(), ms + ((o && o.delay) || 0) + 40); };
MBA.shake = (L, ms, delay, k) => { const g = L.closest && L.closest('svg'), s = k || 8; if (g && g.animate) g.animate([{transform: 'translate(0,0)'}, {transform: `translate(${-s}px,${s / 2}px)`}, {transform: `translate(${s}px,${-s / 3}px)`}, {transform: `translate(${-s / 2}px,${s / 4}px)`}, {transform: 'translate(0,0)'}], {duration: ms || 400, delay: delay || 0}); };
MBA.rings = (L, p, col, n, delay, R) => { for (let i = 0; i < n; i++){ const el = MBA.add(L, `<circle cx="${p[0]}" cy="${p[1]}" r="10" fill="none" stroke="${col}" stroke-width="6"/>`), ci = el.firstElementChild;
  MBA.go(el, [{opacity: 1}, {opacity: 0}], 600, {delay: (delay || 0) + i * 120}); if (ci && ci.animate) ci.animate([{r: 10}, {r: R || 110}], {duration: 600, delay: (delay || 0) + i * 120, fill: 'both', easing: 'ease-out'}); } };
MBA.glow = (self, col, ms, k) => { if (self && self.animate) self.animate([{filter: 'none'}, {filter: `drop-shadow(0 0 ${k || 16}px ${col}) brightness(1.3)`, offset: .4}, {filter: 'none'}], {duration: ms || 900}); };
const mbZig = (a, b, n, amp) => { let d = `M${a[0]} ${a[1]}`; for (let i = 1; i < n; i++) d += ` L${(a[0] + (b[0] - a[0]) * i / n).toFixed(1)} ${(a[1] + (b[1] - a[1]) * i / n + (i % 2 ? -amp : amp) * (.6 + Math.random() * .6)).toFixed(1)}`; return d + ` L${b[0]} ${b[1]}`; };
const mbPetals = (n, r, col, edge, mid) => Array.from({length: n}, (_, i) => `<ellipse cx="0" cy="${-r}" rx="${r * .45}" ry="${r}" fill="${col}" stroke="${edge}" stroke-width="3" transform="rotate(${i * 360 / n})"/>`).join('') + `<circle r="${r * .45}" fill="${mid}" stroke="${edge}" stroke-width="3"/>`;
Object.assign(MB_ANIM, {
  /* ---- strikes ---- */
  // Blaze rush: the attacker becomes a comet with a long flame tail
  comet(L, c){ const {a, b, t, self, dir} = c, P = MB_PAL[t], dx = b[0] - a[0], dy = b[1] - a[1];
    if (self && self.animate) self.animate([{transform: 'translate(0,0)', filter: 'none'}, {transform: `translate(${-dir * 40}px,0px)`, filter: `drop-shadow(0 0 18px ${P[1]})`, offset: .3}, {transform: `translate(${dx * .7}px,${dy * .7}px)`, filter: `drop-shadow(0 0 26px ${P[0]})`, offset: .55}, {transform: 'translate(0,0)', filter: 'none'}], {duration: 900, easing: 'ease-in-out'});
    for (let i = 0; i < 14; i++){ const f = i / 14, el = MBA.add(L, `<circle r="${30 - i * 1.5}" fill="${P[i % 3]}" opacity=".85"/>`);
      MBA.go(el, [{transform: MBA.T(a[0] + dx * f * .7, a[1] + dy * f * .7, 0, 1), opacity: .9}, {transform: MBA.T(a[0] + dx * f * .7 - dir * 60, a[1] + dy * f * .7 - 30, 0, .2), opacity: 0}], 520, {delay: 290 + f * 225}); }
    MB_ANIM.burst(L, {...c, o: {n: 12, big: 1}}, 500); return {hit: 500, end: 950}; },
  // Rubble punch: a fist of rock flies out and slams in
  punch(L, c){ const {a, b, dir} = c, P = MB_PAL.rock;
    const el = MBA.pin(L, a[0], a[1], `<g transform="scale(${dir} 1)"><rect x="-34" y="-28" width="54" height="56" rx="14" fill="${P[1]}" stroke="${P[0]}" stroke-width="5"/>${[0, 1, 2].map(k => `<rect x="12" y="${-26 + k * 18}" width="24" height="16" rx="6" fill="${P[1]}" stroke="${P[0]}" stroke-width="4"/>`).join('')}<rect x="-30" y="14" width="22" height="14" rx="5" fill="${P[2]}" stroke="${P[0]}" stroke-width="3"/></g>`);
    MBA.run(el, [{transform: 'translate(0px,0px) scale(.4)', opacity: 0}, {transform: `translate(${dir * 50}px,-10px) scale(1)`, opacity: 1, offset: .3}, {transform: `translate(${b[0] - a[0] - dir * 40}px,${b[1] - a[1]}px) scale(1.25)`, opacity: 1, offset: .75}, {transform: `translate(${b[0] - a[0] - dir * 30}px,${b[1] - a[1]}px) scale(1.1)`, opacity: 0}], 560, {ease: 'ease-in'});
    MBA.shake(L, 300, 420); MB_ANIM.burst(L, {...c, t: 'rock', o: {n: 8}}, 420); return {hit: 420, end: 700}; },
  // Log slam: a log swings over like a hammer and lands across them
  log(L, c){ const {b, gb, dir} = c, P = MB_PAL.leaf;
    const el = MBA.pin(L, b[0] - dir * 130, gb - 6, `<rect x="-22" y="-230" width="44" height="222" rx="14" fill="#8a5a2e" stroke="#4e3420" stroke-width="5"/><ellipse cy="-230" rx="22" ry="9" fill="#c9965c" stroke="#4e3420" stroke-width="4"/><path d="M-8 -170 v70 M7 -120 v60" stroke="#4e3420" stroke-width="3"/><g transform="translate(18 -150) rotate(40)">${mbBit('leaf', .7, P[1])}</g>`);
    MBA.run(el, [{transform: `rotate(${-dir * 110}deg)`, opacity: 0}, {transform: `rotate(${-dir * 95}deg)`, opacity: 1, offset: .3}, {transform: `rotate(${dir * 82}deg)`, offset: .62}, {transform: `rotate(${dir * 74}deg)`, offset: .72}, {transform: `rotate(${dir * 76}deg)`, offset: .9}, {transform: `rotate(${dir * 76}deg)`, opacity: 0}], 900, {ease: 'ease-in'});
    MBA.shake(L, 320, 560, 10); MB_ANIM.burst(L, {...c, t: 'leaf', o: {n: 10}}, 560); return {hit: 560, end: 950}; },
  // Power surge: the attacker crackles, then a thick current runs straight into them
  surge(L, c){ const {a, b, t, self} = c, P = MB_PAL[t], d = mbZig(a, b, 8, 30);
    MBA.glow(self, P[1], 700, 22);
    const el = MBA.add(L, `<path d="${d}" stroke="${P[0]}" stroke-width="24" fill="none" stroke-linejoin="round" opacity=".55"/><path d="${d}" stroke="${P[2]}" stroke-width="9" fill="none" stroke-linejoin="round"/>`);
    MBA.go(el, [{opacity: 0}, {opacity: 1, offset: .2}, {opacity: .25, offset: .4}, {opacity: 1, offset: .6}, {opacity: 0}], 620, {delay: 250});
    MBA.rings(L, b, P[1], 3, 400, 120); MBA.flash(L, P[2], 300, .3); return {hit: 420, end: 950}; },
  // Aerial dart: the attacker swoops up high and darts down at a steep angle
  dart(L, c){ const {a, b, t, self, dir} = c, P = MB_PAL[t], dx = b[0] - a[0], dy = b[1] - a[1];
    if (self && self.animate) self.animate([{transform: 'translate(0,0)'}, {transform: `translate(${dx * .35}px,-190px)`, offset: .35}, {transform: `translate(${dx * .82}px,${dy * .82}px)`, offset: .55}, {transform: 'translate(0,0)'}], {duration: 880, easing: 'ease-in-out'});
    for (let i = 0; i < 6; i++){ const el = MBA.pin(L, b[0] - dir * (30 + i * 12), b[1] - 40 - i * 22, `<path d="M0 0 L${-dir * 130} -90" stroke="${P[i % 2 ? 2 : 1]}" stroke-width="6" stroke-linecap="round"/>`);
      MBA.run(el, [{transform: 'scale(0)', opacity: 1}, {transform: 'scale(1)', opacity: .9, offset: .5}, {transform: 'scale(1)', opacity: 0}], 360, {delay: 330 + i * 18}); }
    MB_ANIM.burst(L, {...c, o: {n: 6}}, 480); return {hit: 480, end: 900}; },
  // Hail barrage: big hailstones lob high and crash down one after another
  hail(L, c){ const {a, b, t} = c, P = MB_PAL[t], n = 3;
    for (let i = 0; i < n; i++){ const x = b[0] + (i - 1) * 46, el = MBA.add(L, `<circle r="26" fill="${P[2]}" stroke="${P[0]}" stroke-width="5"/><circle cx="-8" cy="-8" r="7" fill="#fff"/><path d="M-12 8 q12 8 24 0" stroke="${P[1]}" stroke-width="4" fill="none"/>`);
      MBA.go(el, [{transform: MBA.T(a[0], a[1], 0, .4)}, {transform: MBA.T((a[0] + x) / 2, Math.min(a[1], b[1]) - 230, 160, 1), offset: .55}, {transform: MBA.T(x, b[1] + 10, 300, 1.1)}], 640, {ease: 'ease-in', delay: i * 200});
      MB_ANIM.burst(L, {...c, b: [x, b[1]], o: {n: 6}}, 640 + i * 200); }
    return {hit: 640, end: 1200, beats: [640, 840, 1040]}; },
  // Seed spray: seeds scatter in a wide cone and sprout where they land
  seedspray(L, c){ const {a, b, gb, t} = c, P = MB_PAL[t];
    for (let i = 0; i < 9; i++){ const x = b[0] + (i - 4) * 26, y = b[1] + ((i * 37) % 60) - 30, el = MBA.add(L, `<ellipse rx="6" ry="9" fill="#a8743e" stroke="#4e3420" stroke-width="2"/>`);
      MBA.go(el, [{transform: MBA.T(a[0], a[1], 0, .5)}, {transform: MBA.T(x, y, 360, 1)}], 360, {ease: 'ease-in', delay: i * 30});
      const sp = MBA.pin(L, x, Math.min(gb, y + 40), `<path d="M0 0 Q-3 -16 3 -26" stroke="${P[0]}" stroke-width="4" fill="none"/><g transform="translate(3 -26) rotate(35)">${mbBit('leaf', .5)}</g>`);
      MBA.run(sp, [{transform: 'scale(0)'}, {transform: 'scale(1.2)', offset: .3}, {transform: 'scale(1)', offset: .8}, {transform: 'scale(0)'}], 700, {delay: 380 + i * 30}); }
    return {hit: 380, end: 1150}; },
  // Ring of fire: a ring of flames rises from the ground all around them
  firering(L, c){ const {b, gb, t} = c, P = MB_PAL[t], n = 12;
    for (let i = 0; i < n; i++){ const g = i / n * Math.PI * 2, x = b[0] + Math.cos(g) * 110, y = gb - 10 + Math.sin(g) * 26, s = .8 + (Math.sin(g) + 1) * .25;
      const el = MBA.pin(Math.sin(g) < 0 && c.U || L, x, y, `<path d="M-14 0 Q-16 -40 0 -66 Q16 -40 14 0Z" fill="${P[1]}" stroke="${P[0]}" stroke-width="3"/><path d="M-6 0 Q0 -30 6 0Z" fill="${P[2]}"/>`);
      MBA.run(el, [{transform: `scale(${s}, 0)`}, {transform: `scale(${s}, 1.15)`, offset: .3}, {transform: `scale(${s}, .9)`, offset: .55}, {transform: `scale(${s}, 1.05)`, offset: .8}, {transform: `scale(${s}, 0)`}], 1000, {delay: i * 35}); }
    return {hit: 420, end: 1450}; },
  // Tornado: a funnel cloud sweeps across the field and swallows them
  tornado(L, c){ const {a, b, ga, gb, t} = c, P = MB_PAL[t];
    const el = MBA.pin(L, a[0], ga, Array.from({length: 8}, (_, k) => `<ellipse cy="${-k * 32}" rx="${18 + k * 13}" ry="${7 + k * 3}" fill="none" stroke="${P[k % 2 ? 1 : 2]}" stroke-width="7" opacity="${.5 + k * .06}"/>`).join(''));
    MBA.run(el, [{transform: 'translate(0px,0px) skewX(0deg)', opacity: 0}, {transform: 'translate(0px,0px) skewX(-10deg)', opacity: 1, offset: .2}, {transform: `translate(${(b[0] - a[0]) / 2}px,${(gb - ga) / 2}px) skewX(12deg)`, offset: .5}, {transform: `translate(${b[0] - a[0]}px,${gb - ga}px) skewX(-8deg)`, opacity: 1, offset: .85}, {transform: `translate(${b[0] - a[0]}px,${gb - ga}px) skewX(6deg)`, opacity: 0}], 1200, {ease: 'ease-in-out'});
    for (let i = 0; i < 8; i++){ const d = MBA.add(L, mbBit('rock', .45)); MBA.go(d, [{transform: MBA.T(b[0] + (Math.random() - .5) * 60, gb, 0, 1)}, {transform: MBA.T(b[0] + (Math.random() - .5) * 220, gb - 200 - Math.random() * 60, 540, .6), opacity: 0}], 600, {delay: 820 + i * 30}); }
    return {hit: 900, end: 1400}; },
  // Maelstrom: a whirlpool opens under them and drags everything down into it
  vortex(L, c){ const {b, gb, t} = c, P = MB_PAL[t];
    for (let k = 0; k < 4; k++){ const el = MBA.pin(c.U || L, b[0], gb - 6, `<ellipse rx="${150 - k * 30}" ry="${36 - k * 7}" fill="${k ? 'none' : P[0]}" fill-opacity=".35" stroke="${P[k % 2 ? 2 : 1]}" stroke-width="7" stroke-dasharray="${60 - k * 10} 24"/>`);
      MBA.run(el, [{transform: 'rotate(0deg) scale(1.3)', opacity: 0}, {transform: 'rotate(80deg) scale(1)', opacity: 1, offset: .25}, {transform: `rotate(${360 + k * 60}deg) scale(.35)`, opacity: .9, offset: .85}, {transform: `rotate(${420 + k * 60}deg) scale(.1)`, opacity: 0}], 1300, {delay: k * 60}); }
    for (let i = 0; i < 10; i++){ const g = i / 10 * Math.PI * 2, el = MBA.add(L, mbBit('water', .5));
      MBA.go(el, [{transform: MBA.T(b[0] + Math.cos(g) * 170, gb - 10 + Math.sin(g) * 40, 0, 1)}, {transform: MBA.T(b[0] + Math.cos(g + 2) * 60, gb - 10 + Math.sin(g + 2) * 16, 200, .7), offset: .6}, {transform: MBA.T(b[0], gb - 6, 400, .1), opacity: 0}], 1000, {delay: 200 + i * 30, ease: 'ease-in'}); }
    MBA.shake(L, 500, 700, 6); return {hit: 700, end: 1500}; },
  // Tidal coil: a water serpent swims across and wraps around them
  serpent(L, c){ const {a, b, t} = c, P = MB_PAL[t], d = `M${a[0]} ${a[1]} ${Array.from({length: 4}, (_, k) => { const x = a[0] + (b[0] - a[0]) * (k + .5) / 4, y = a[1] + (b[1] - a[1]) * (k + .5) / 4 + (k % 2 ? 60 : -60); return `Q${x.toFixed(0)} ${y.toFixed(0)} ${(a[0] + (b[0] - a[0]) * (k + 1) / 4).toFixed(0)} ${(a[1] + (b[1] - a[1]) * (k + 1) / 4).toFixed(0)}`; }).join(' ')}`, len = Math.hypot(b[0] - a[0], b[1] - a[1]) * 1.5;
    const el = MBA.add(L, `<path d="${d}" stroke="${P[0]}" stroke-width="26" fill="none" stroke-linecap="round"/><path d="${d}" stroke="${P[1]}" stroke-width="14" fill="none" stroke-linecap="round"/><path d="${d}" stroke="${P[2]}" stroke-width="4" fill="none" stroke-dasharray="6 14"/>`);
    el.querySelectorAll('path').forEach(x => { x.style.strokeDasharray = `${len * .5} ${len}`; x.style.strokeDashoffset = len * .5; if (x.animate) x.animate([{strokeDashoffset: len * .5}, {strokeDashoffset: -len}], {duration: 700, fill: 'forwards', easing: 'ease-in'}); });
    MBA.go(el, [{opacity: 1}, {opacity: 1}], 720);
    const coil = MBA.pin(L, b[0], b[1], `<ellipse rx="86" ry="30" cy="-20" fill="none" stroke="${P[1]}" stroke-width="14"/><ellipse rx="86" ry="30" cy="30" fill="none" stroke="${P[1]}" stroke-width="14"/><circle cx="86" cy="-22" r="16" fill="${P[1]}" stroke="${P[0]}" stroke-width="4"/><circle cx="92" cy="-26" r="4" fill="#fff"/>`);
    MBA.run(coil, [{transform: 'scale(1.6, 1.6)', opacity: 0}, {transform: 'scale(1, 1)', opacity: 1, offset: .3}, {transform: 'scale(.85, .9)', opacity: 1, offset: .8}, {transform: 'scale(.8, .9)', opacity: 0}], 800, {delay: 600});
    return {hit: 760, end: 1450}; },
  // Boulder bash: a huge boulder rolls along the ground and runs them over
  boulder(L, c){ const {a, b, ga, gb} = c, P = MB_PAL.rock, r = 48;
    const el = MBA.pin(L, a[0], ga - r, `<circle r="${r}" fill="${P[1]}" stroke="${P[0]}" stroke-width="6"/><path d="M-20 -24 l14 10 M10 8 l18 -6 M-14 20 l8 12" stroke="${P[0]}" stroke-width="5"/><circle cx="-16" cy="-18" r="9" fill="${P[2]}"/>`);
    MBA.run(el, [{transform: 'translate(0px,0px) rotate(0deg)', opacity: 0}, {transform: 'translate(0px,0px) rotate(0deg)', opacity: 1, offset: .1}, {transform: `translate(${b[0] - a[0]}px,${gb - ga}px) rotate(${(b[0] - a[0]) * 1.2}deg)`, opacity: 1, offset: .8}, {transform: `translate(${(b[0] - a[0]) * 1.08}px,${gb - ga}px) rotate(${(b[0] - a[0]) * 1.3}deg)`, opacity: 0}], 900, {ease: 'ease-in'});
    MBA.shake(L, 200, 100, 4); MBA.shake(L, 350, 720, 10); MB_ANIM.burst(L, {...c, t: 'rock', o: {n: 10, big: 1}}, 720); return {hit: 720, end: 1000}; },
  // Icicle dart: one long needle of ice flies straight and fast, leaving a frost line
  needle(L, c){ const {a, b, t} = c, P = MB_PAL[t], ang = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI;
    const el = MBA.add(L, `<path d="M-46 0 L30 -7 L54 0 L30 7Z" fill="${P[2]}" stroke="${P[0]}" stroke-width="3"/><path d="M-30 0 L40 0" stroke="${P[1]}" stroke-width="2"/>`);
    MBA.go(el, [{transform: MBA.T(a[0], a[1], ang, .6)}, {transform: MBA.T(b[0], b[1], ang, 1)}], 280, {ease: 'linear'});
    const trail = MBA.add(L, `<path d="M${a[0]} ${a[1]} L${b[0]} ${b[1]}" stroke="${P[1]}" stroke-width="5" stroke-dasharray="4 10" opacity=".8"/>`); MBA.go(trail, [{opacity: .9}, {opacity: .9, offset: .4}, {opacity: 0}], 700);
    MB_ANIM.burst(L, {...c, t: 'ice', o: {n: 6}}, 280); return {hit: 280, end: 720}; },
  // Leaf flick: a leaf spins out like a boomerang, cuts them, and curves back
  flick(L, c){ const {a, b, t} = c, P = MB_PAL[t], up = Math.min(a[1], b[1]) - 120, lo = Math.max(a[1], b[1]) + 60, mx = (a[0] + b[0]) / 2;
    const el = MBA.add(L, mbBit(t, 1.3, P[1]));
    MBA.go(el, [{transform: MBA.T(a[0], a[1], 0, .7)}, {transform: MBA.T(mx, up, 400, 1.1), offset: .3}, {transform: MBA.T(b[0], b[1], 800, 1.2), offset: .5}, {transform: MBA.T(mx, lo, 1200, 1), offset: .75}, {transform: MBA.T(a[0], a[1], 1600, .6), opacity: 0}], 1000, {ease: 'linear'});
    MB_ANIM.slash(L, {...c, o: {n: 1, small: 1}}); return {hit: 500, end: 1050}; },
  // Splash jab: a short punch of water that bursts into a splash crown
  jab(L, c){ const {a, b, t, dir} = c, P = MB_PAL[t], ang = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI;
    const el = MBA.add(L, `<path d="M-50 -10 Q0 -22 26 -14 Q44 0 26 14 Q0 22 -50 10Z" fill="${P[1]}" stroke="${P[0]}" stroke-width="4"/><path d="M-30 -4 Q0 -10 20 -6" stroke="${P[2]}" stroke-width="4" fill="none"/>`);
    MBA.go(el, [{transform: MBA.T(a[0] + dir * 40, a[1], ang, .5), opacity: 0}, {transform: MBA.T(b[0] - dir * 30, b[1], ang, 1.1), opacity: 1, offset: .8}, {transform: MBA.T(b[0] - dir * 20, b[1], ang, .8), opacity: 0}], 360, {ease: 'ease-in'});
    const cr = MBA.pin(L, b[0], b[1] + 30, Array.from({length: 7}, (_, k) => `<path d="M0 0 Q${(k - 3) * 10} -40 ${(k - 3) * 22} ${-50 - (k % 2) * 20}" stroke="${P[k % 2 ? 1 : 2]}" stroke-width="7" fill="none" stroke-linecap="round"/>`).join(''));
    MBA.run(cr, [{transform: 'scale(.2, 0)', opacity: 1}, {transform: 'scale(1, 1)', opacity: 1, offset: .5}, {transform: 'scale(1.2, .9)', opacity: 0}], 500, {delay: 330}); return {hit: 340, end: 850}; },
  // Scorch: the ground under them blackens while embers and smoke rise
  scorch(L, c){ const {b, gb, t} = c, P = MB_PAL[t];
    const mark = MBA.pin(c.U || L, b[0], gb, `<ellipse rx="120" ry="24" fill="#2a1a12" opacity=".7"/><ellipse rx="80" ry="15" fill="${P[0]}" opacity=".6"/>`);
    MBA.run(mark, [{transform: 'scale(.1)', opacity: 0}, {transform: 'scale(1)', opacity: 1, offset: .3}, {transform: 'scale(1.05)', opacity: .8, offset: .8}, {transform: 'scale(1.1)', opacity: 0}], 1300);
    for (let i = 0; i < 12; i++){ const x = b[0] + (Math.random() - .5) * 200, el = MBA.add(L, i % 3 ? `<circle r="${3 + Math.random() * 3}" fill="${P[1 + i % 2]}"/>` : `<circle r="${18 + Math.random() * 12}" fill="#5b5058" opacity=".6"/>`);
      MBA.go(el, [{transform: MBA.T(x, gb, 0, .5), opacity: 0}, {transform: MBA.T(x + (Math.random() - .5) * 30, gb - 60, 0, 1), opacity: 1, offset: .3}, {transform: MBA.T(x + (Math.random() - .5) * 60, b[1] - 140, 0, 1.4), opacity: 0}], 1000, {delay: 150 + i * 45}); }
    return {hit: 300, end: 1400}; },
  // Old growth: an old tree shoots up behind them and its heavy canopy comes down
  oldgrowth(L, c){ const {b, gb, t, dir} = c, P = MB_PAL[t], x = b[0] + dir * 90;
    const tr = MBA.pin(c.U || L, x, gb, `<path d="M-20 0 Q-14 -120 -6 -220 L8 -220 Q14 -120 22 0Z" fill="#7a4f2a" stroke="#4e3420" stroke-width="5"/><path d="M-2 -150 Q-40 -170 -60 -200 M2 -120 Q36 -140 56 -170" stroke="#4e3420" stroke-width="8" fill="none" stroke-linecap="round"/>${[[-60, -230, 60], [20, -260, 70], [70, -210, 55], [-10, -200, 60]].map(([cx, cy, r]) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${P[1]}" stroke="${P[0]}" stroke-width="5"/>`).join('')}`);
    MBA.run(tr, [{transform: 'scale(1, 0)', opacity: 1}, {transform: 'scale(1, 1.05)', offset: .35}, {transform: 'scale(1, 1) rotate(0deg)', offset: .5}, {transform: `rotate(${-dir * 38}deg)`, offset: .75}, {transform: `rotate(${-dir * 40}deg)`, opacity: 0}], 1300, {ease: 'ease-in'});
    for (let i = 0; i < 10; i++){ const el = MBA.add(L, mbBit('leaf', .8, P[i % 3])); MBA.go(el, [{transform: MBA.T(b[0] + (Math.random() - .5) * 180, b[1] - 220, 0, 1), opacity: 0}, {transform: MBA.T(b[0] + (Math.random() - .5) * 160, gb, 360, 1), opacity: 1}], 700, {delay: 900 + i * 40, ease: 'ease-in'}); }
    MBA.shake(L, 400, 980, 10); return {hit: 980, end: 1700}; },
  // Landslide: rocks come tumbling down a slope from high on their side
  landslide(L, c){ const {b, gb, dir} = c, P = MB_PAL.rock;
    for (let i = 0; i < 10; i++){ const s = .9 + (i % 3) * .5, sx = b[0] + dir * (300 + (i % 4) * 30), sy = -40 - (i % 3) * 30, ex = b[0] + (i - 5) * 18, el = MBA.add(L, mbBit('rock', s));
      MBA.go(el, [{transform: MBA.T(sx, sy, 0, s > 1.5 ? .8 : 1)}, {transform: MBA.T((sx + ex) / 2, gb - 140, -dir * 300, 1), offset: .55}, {transform: MBA.T(ex, gb - 20 - (i % 3) * 20, -dir * 600, 1)}], 720, {ease: 'ease-in', delay: i * 50}); }
    MBA.shake(L, 700, 600, 8); MB_ANIM.burst(L, {...c, t: 'rock', o: {n: 10, big: 1}}, 720); return {hit: 720, end: 1300}; },
  // Aqua crush: two walls of water clap together on them
  crush(L, c){ const {b, gb, t} = c, P = MB_PAL[t], wall = s => `<path d="M0 0 Q${s * 10} -100 ${s * 40} -180 Q${s * 70} -200 ${s * 80} -170 Q${s * 50} -120 ${s * 70} 0Z" fill="${P[1]}" stroke="${P[0]}" stroke-width="5" opacity=".9"/><path d="M${s * 30} -150 Q${s * 50} -170 ${s * 66} -160" stroke="${P[2]}" stroke-width="7" fill="none" stroke-linecap="round"/>`;
    [-1, 1].forEach(s => { const el = MBA.pin(L, b[0] + s * 160, gb, wall(-s));
      MBA.run(el, [{transform: 'translate(0px,0px) scale(1, 0)', opacity: 0}, {transform: 'translate(0px,0px) scale(1, 1)', opacity: 1, offset: .35}, {transform: `translate(${-s * 120}px,0px) scale(1, 1.05)`, opacity: 1, offset: .7}, {transform: `translate(${-s * 130}px,0px) scale(1.3, .2)`, opacity: 0}], 900, {ease: 'ease-in'}); });
    MB_ANIM.burst(L, {...c, o: {n: 12, big: 1}}, 640); MBA.shake(L, 300, 640); return {hit: 640, end: 1000}; },
  // Drench: a dark rain cloud gathers over them and pours down
  drench(L, c){ const {b, gb, t} = c, P = MB_PAL[t];
    const cl = MBA.pin(L, b[0], b[1] - 170, `${[[-60, 0, 40], [-10, -20, 52], [50, -4, 42], [10, 14, 40]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#6c7a8c" stroke="#4a5666" stroke-width="4"/>`).join('')}`);
    MBA.run(cl, [{transform: 'scale(.3)', opacity: 0}, {transform: 'scale(1)', opacity: 1, offset: .2}, {transform: 'scale(1)', opacity: 1, offset: .85}, {transform: 'scale(1.1)', opacity: 0}], 1300);
    for (let i = 0; i < 24; i++){ const x = b[0] + (Math.random() - .5) * 170, el = MBA.add(L, `<path d="M0 0 l-4 22" stroke="${P[1]}" stroke-width="4" stroke-linecap="round"/>`);
      MBA.go(el, [{transform: MBA.T(x, b[1] - 140, 0, 1), opacity: 0}, {transform: MBA.T(x - 6, b[1] - 120, 0, 1), opacity: 1, offset: .1}, {transform: MBA.T(x - 30, gb - 10, 0, 1), opacity: .8}], 420, {delay: 250 + i * 32, ease: 'linear'}); }
    return {hit: 450, end: 1350}; },
  // Cyclone: huge rings of wind spin up around them and blow outward
  cyclone(L, c){ const {b, t} = c, P = MB_PAL[t];
    for (let k = 0; k < 5; k++){ const el = MBA.pin(L, b[0], b[1], `<path d="M${-60 - k * 22} 0 A${60 + k * 22} ${30 + k * 10} 0 0 1 ${60 + k * 22} 0" stroke="${P[k % 2 ? 1 : 2]}" stroke-width="${10 - k}" fill="none" stroke-linecap="round"/><path d="M${60 + k * 22} 8 A${60 + k * 22} ${30 + k * 10} 0 0 1 ${-60 - k * 22} 8" stroke="${P[0]}" stroke-width="5" fill="none" stroke-linecap="round" opacity=".7"/>`);
      MBA.run(el, [{transform: `rotate(${k * 40}deg) scale(.3)`, opacity: 0}, {transform: `rotate(${k * 40 + 180}deg) scale(1)`, opacity: 1, offset: .4}, {transform: `rotate(${k * 40 + 540}deg) scale(1.5)`, opacity: 0}], 1100, {delay: k * 70, ease: 'ease-out'}); }
    MBA.shake(L, 600, 300, 7); return {hit: 400, end: 1450}; },
  // Frost nip: a breath of cold air, and frost crystals grow over them
  frostnip(L, c){ const {a, b, t} = c, P = MB_PAL[t], ang = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI;
    // a spray of small ice shards, each pointing where it flies
    for (let i = 0; i < 7; i++){ const dy = (i % 3 - 1) * 22 + (Math.random() - .5) * 12, el = MBA.add(L, `<path d="M-16 0 L-2 -6 L18 0 L-2 6Z" fill="#eefaff" stroke="${P[0]}" stroke-width="2.5"/><path d="M-2 -6 L18 0 L-2 0Z" fill="${P[2]}"/>`);
      MBA.go(el, [{transform: MBA.T(a[0], a[1] - 10 + dy * .3, ang, .4), opacity: 0}, {transform: MBA.T(a[0] + (b[0] - a[0]) * .2, a[1] + (b[1] - a[1]) * .2 - 10 + dy * .5, ang, 1), opacity: 1, offset: .2}, {transform: MBA.T(b[0] + (Math.random() - .5) * 30, b[1] - 10 + dy, ang, 1), opacity: 1}], 380, {delay: i * 40, ease: 'ease-in'});
      mbSound('glint', t, 380 + i * 40); }
    // a thin glittering frost trail behind the shards
    for (let i = 0; i < 8; i++){ const f = (i + 1) / 9, el = MBA.add(L, `<path d="M0 -5 L1.5 -1.5 L5 0 L1.5 1.5 L0 5 L-1.5 1.5 L-5 0 L-1.5 -1.5Z" fill="#fff"/>`);
      MBA.go(el, [{transform: MBA.T(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f - 10, 0, 0), opacity: 1}, {transform: MBA.T(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f - 4, 90, 1.2), opacity: 1, offset: .4}, {transform: MBA.T(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f + 6, 180, 0), opacity: 0}], 500, {delay: 60 + f * 320}); }
    // frost crystals bloom where the shards stick
    for (let i = 0; i < 6; i++){ const g = i / 6 * Math.PI * 2, el = MBA.pin(L, b[0] + Math.cos(g) * 40, b[1] + Math.sin(g) * 36, mbBit('ice', .55));
      MBA.run(el, [{transform: 'scale(0) rotate(0deg)'}, {transform: 'scale(1) rotate(45deg)', offset: .4}, {transform: 'scale(1) rotate(45deg)', offset: .8}, {transform: 'scale(.6) rotate(45deg)', opacity: 0}], 700, {delay: 420 + i * 30}); }
    return {hit: 400, end: 1200}; },
  // Night bite: a mouth opens in the dark beside them, eyes first, then the fangs snap shut
  nightbite(L, c){ const {b, t} = c, P = MB_PAL[t];
    const dark = MBA.pin(L, b[0], b[1], `<ellipse rx="110" ry="90" fill="${P[0]}" opacity=".7"/><ellipse cx="-34" cy="-56" rx="14" ry="7" fill="${P[2]}"/><ellipse cx="34" cy="-56" rx="14" ry="7" fill="${P[2]}"/>`);
    MBA.run(dark, [{transform: 'scale(.4)', opacity: 0}, {transform: 'scale(1)', opacity: 1, offset: .3}, {transform: 'scale(1)', opacity: 1, offset: .8}, {transform: 'scale(1.1)', opacity: 0}], 900);
    const fang = s => `<path d="M-70 0 ${Array.from({length: 7}, (_, k) => `L${-60 + k * 20} ${s * (k % 2 ? 34 : 4)}`).join(' ')} L70 0Z" fill="#f4ecff" stroke="${P[1]}" stroke-width="4"/>`;
    [-1, 1].forEach(s => { const el = MBA.pin(L, b[0], b[1] + s * 10, fang(-s));
      MBA.run(el, [{transform: `translate(0px,${s * 60}px)`, opacity: 0}, {transform: `translate(0px,${s * 56}px)`, opacity: 1, offset: .45}, {transform: 'translate(0px,0px)', opacity: 1, offset: .65}, {transform: 'translate(0px,0px)', opacity: 0}], 700, {delay: 200}); });
    return {hit: 640, end: 950}; },
  // Magnetize: a magnet hangs over them and pulls them in with its field lines
  magnet(L, c){ const {b, t} = c, P = MB_PAL[t];
    const m = MBA.pin(L, b[0], b[1] - 170, `<path d="M-40 -30 V10 A40 40 0 0 0 40 10 V-30 H18 V10 A18 18 0 0 1 -18 10 V-30Z" fill="#d84a3a" stroke="#5a1e18" stroke-width="5"/><rect x="-40" y="-44" width="22" height="16" fill="#e8e8f0" stroke="#5a1e18" stroke-width="4"/><rect x="18" y="-44" width="22" height="16" fill="#e8e8f0" stroke="#5a1e18" stroke-width="4"/>`, 180);
    MBA.run(m, [{transform: 'translate(0px,-60px)', opacity: 0}, {transform: 'translate(0px,0px)', opacity: 1, offset: .25}, {transform: 'translate(0px,6px)', opacity: 1, offset: .5}, {transform: 'translate(0px,0px)', opacity: 1, offset: .75}, {transform: 'translate(0px,-20px)', opacity: 0}], 1200);
    for (let i = 0; i < 4; i++){ const el = MBA.pin(L, b[0], b[1] - 80, `<path d="M${-40 - i * 20} -60 Q0 ${40 + i * 30} ${40 + i * 20} -60" stroke="${P[1]}" stroke-width="4" fill="none" stroke-dasharray="8 8"/>`);
      MBA.run(el, [{opacity: 0}, {opacity: 1, offset: .3}, {opacity: 0}], 700, {delay: 300 + i * 90}); }
    return {hit: 500, end: 1250}; },
  // Night terror: a huge shadow shape looms up behind them, all eyes and teeth
  terror(L, c){ const {b, gb, t} = c, P = MB_PAL[t];
    const el = MBA.pin(c.U || L, b[0], gb, `<path d="M-130 0 Q-150 -200 -60 -280 Q0 -320 60 -280 Q150 -200 130 0 Q90 -30 60 0 Q30 -30 0 0 Q-30 -30 -60 0 Q-90 -30 -130 0Z" fill="${P[0]}" opacity=".92"/><ellipse cx="-44" cy="-200" rx="22" ry="12" fill="${P[2]}"/><ellipse cx="44" cy="-200" rx="22" ry="12" fill="${P[2]}"/><path d="M-60 -140 L-40 -118 L-20 -140 L0 -118 L20 -140 L40 -118 L60 -140" stroke="${P[2]}" stroke-width="6" fill="none"/>`);
    MBA.run(el, [{transform: 'scale(.6, .1)', opacity: 0}, {transform: 'scale(1, 1.05)', opacity: 1, offset: .4}, {transform: 'scale(1.05, 1)', opacity: 1, offset: .75}, {transform: 'scale(1.2, 1.1)', opacity: 0}], 1300, {ease: 'ease-out'});
    MBA.flash(L, P[0], 900, .5); return {hit: 600, end: 1350}; },
  // Whiteout: the whole field goes white as snow blows sideways through it
  whiteout(L, c){ const {t, dir} = c, P = MB_PAL[t]; MBA.flash(L, '#f4fbff', 1300, .75);
    for (let i = 0; i < 40; i++){ const y = Math.random() * 420, el = MBA.add(L, i % 3 ? `<circle r="${3 + Math.random() * 4}" fill="#fff"/>` : `<path d="M0 0 h${-dir * 60}" stroke="${P[1]}" stroke-width="3" stroke-linecap="round"/>`);
      MBA.go(el, [{transform: MBA.T(dir > 0 ? -40 : 1480, y, 0, 1)}, {transform: MBA.T(dir > 0 ? 1480 : -40, y + 40, 0, 1)}], 700 + Math.random() * 400, {delay: i * 20, ease: 'linear'}); }
    return {hit: 600, end: 1400}; },
  // Megavolt: one huge bolt jumps across and splits into forks all around them
  megavolt(L, c){ const {a, b, t, self} = c, P = MB_PAL[t], d = mbZig(a, b, 9, 34); MBA.glow(self, P[1], 600, 26);
    const forks = [0, 1, 2, 3].map(k => mbZig(b, [b[0] + Math.cos(k * 1.6 + .4) * 140, b[1] + Math.sin(k * 1.6 + .4) * 100], 4, 14)).map(f => `<path d="${f}" stroke="${P[2]}" stroke-width="5" fill="none"/>`).join('');
    const el = MBA.add(L, `<path d="${d}" stroke="${P[0]}" stroke-width="30" fill="none" stroke-linejoin="bevel" opacity=".6"/><path d="${d}" stroke="${P[2]}" stroke-width="12" fill="none" stroke-linejoin="bevel"/>${forks}`);
    MBA.go(el, [{opacity: 0}, {opacity: 1, offset: .15}, {opacity: .2, offset: .3}, {opacity: 1, offset: .45}, {opacity: .3, offset: .6}, {opacity: 1, offset: .75}, {opacity: 0}], 800, {delay: 200});
    MBA.flash(L, '#fffbe0', 500, .65); MBA.shake(L, 400, 260, 8); return {hit: 300, end: 1050}; },
  // Gale strike: one huge blade of wind spins across the field
  gale(L, c){ const {a, b, t} = c, P = MB_PAL[t];
    const el = MBA.pin(L, a[0], a[1], `<path d="M-90 -30 Q0 70 90 -30 Q0 30 -90 -30Z" fill="${P[2]}" stroke="${P[1]}" stroke-width="6"/><path d="M-60 -12 Q0 40 60 -12" stroke="${P[0]}" stroke-width="3" fill="none"/>`);
    MBA.run(el, [{transform: 'translate(0px,0px) rotate(0deg) scale(.4)', opacity: 0}, {transform: 'translate(0px,0px) rotate(90deg) scale(1)', opacity: 1, offset: .2}, {transform: `translate(${b[0] - a[0]}px,${b[1] - a[1]}px) rotate(720deg) scale(1.1)`, opacity: 1, offset: .8}, {transform: `translate(${(b[0] - a[0]) * 1.15}px,${b[1] - a[1]}px) rotate(800deg) scale(1.2)`, opacity: 0}], 760, {ease: 'ease-in'});
    MB_ANIM.burst(L, {...c, o: {n: 10, big: 1}}, 600); return {hit: 600, end: 900}; },
  // Night claws: three claw marks rake down across them, one after another
  claws(L, c){ const {b, t, dir} = c, P = MB_PAL[t];
    for (let i = 0; i < 3; i++){ const el = MBA.pin(L, b[0] + (i - 1) * 34, b[1], `<path d="M${dir * 40} -80 Q${dir * 10} 0 ${-dir * 36} 80" stroke="${P[2]}" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M${dir * 40} -80 Q${dir * 10} 0 ${-dir * 36} 80" stroke="${P[1]}" stroke-width="4" fill="none" stroke-linecap="round"/>`);
      el.querySelectorAll('path').forEach(x => { x.style.strokeDasharray = 220; x.style.strokeDashoffset = 220; if (x.animate) x.animate([{strokeDashoffset: 220}, {strokeDashoffset: 0}], {duration: 150, delay: i * 60, fill: 'forwards'}); });
      MBA.run(el, [{opacity: 1}, {opacity: 1, offset: .6}, {opacity: 0}], 600, {delay: i * 60}); }
    MBA.flash(L, P[0], 400, .3); return {hit: 150, end: 720, beats: [150, 210, 270]}; },
  // Sleep spores: a mushroom pops up beside them and puffs out drowsy spores
  spores(L, c){ const {b, gb, t, dir} = c, P = MB_PAL[t], x = b[0] - dir * 110;
    const mu = MBA.pin(L, x, gb, `<rect x="-12" y="-46" width="24" height="46" rx="8" fill="#f4ead6" stroke="#6b5a48" stroke-width="4"/><path d="M-50 -40 Q-48 -96 0 -98 Q48 -96 50 -40Z" fill="#b679d8" stroke="#5a3570" stroke-width="5"/><circle cx="-20" cy="-70" r="8" fill="#f4ead6"/><circle cx="16" cy="-80" r="6" fill="#f4ead6"/>`);
    MBA.run(mu, [{transform: 'scale(1, 0)'}, {transform: 'scale(1.1, 1.15)', offset: .2}, {transform: 'scale(1, 1)', offset: .3}, {transform: 'scale(1.1, .85)', offset: .4}, {transform: 'scale(1, 1)', offset: .5}, {transform: 'scale(1, 1)', offset: .85}, {transform: 'scale(1, 0)'}], 1500);
    for (let i = 0; i < 14; i++){ const el = MBA.add(L, i % 4 ? `<circle r="${4 + Math.random() * 4}" fill="#e6c8ff" opacity=".85"/>` : `<text font-size="26" font-weight="700" fill="#e6c8ff" stroke="#5a3570" stroke-width="1.5">z</text>`);
      MBA.go(el, [{transform: MBA.T(x, gb - 90, 0, .5), opacity: 0}, {transform: MBA.T((x + b[0]) / 2 + (Math.random() - .5) * 60, b[1] - 60, 0, 1), opacity: 1, offset: .5}, {transform: MBA.T(b[0] + (Math.random() - .5) * 120, b[1] - 100 - Math.random() * 60, 0, 1.2), opacity: 0}], 1000, {delay: 450 + i * 40}); }
    return {hit: 800, end: 1600}; },
  // Static zap: a little spark hops off its fur and jumps across
  zap(L, c){ const {a, b, t} = c, P = MB_PAL[t], hop = [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - 70];
    const s = MBA.add(L, `<circle r="9" fill="${P[2]}" stroke="${P[1]}" stroke-width="4"/>`);
    MBA.go(s, [{transform: MBA.T(a[0], a[1] - 40, 0, .5)}, {transform: MBA.T(hop[0], hop[1], 0, 1.2), offset: .5}, {transform: MBA.T(b[0], b[1], 0, .8)}], 380, {ease: 'ease-in-out'});
    const el = MBA.add(L, `<path d="${mbZig(hop, b, 4, 10)}" stroke="${P[1]}" stroke-width="5" fill="none"/>`); MBA.go(el, [{opacity: 0}, {opacity: 1, offset: .3}, {opacity: 0}], 260, {delay: 260});
    MBA.rings(L, b, P[2], 1, 380, 50); return {hit: 380, end: 700}; },
  // Landmass: a slab of ground heaves up under them and drops back down
  landmass(L, c){ const {b, gb, self} = c, P = MB_PAL.rock;
    const el = MBA.pin(c.U || L, b[0], gb + 6, `<path d="M-130 0 L-110 -40 L100 -48 L130 0 L100 40 L-120 34Z" fill="${P[1]}" stroke="${P[0]}" stroke-width="6"/><path d="M-110 -40 L-120 34 M100 -48 L100 40" stroke="${P[0]}" stroke-width="4"/><path d="M-60 -20 l20 10 l20 -8 M30 -26 l16 12" stroke="${P[0]}" stroke-width="4" fill="none"/>`);
    MBA.run(el, [{transform: 'translate(0px,30px) rotate(0deg)', opacity: 0}, {transform: 'translate(0px,0px) rotate(0deg)', opacity: 1, offset: .15}, {transform: 'translate(0px,-110px) rotate(-8deg)', offset: .5}, {transform: 'translate(0px,0px) rotate(0deg)', offset: .75}, {transform: 'translate(0px,10px) rotate(0deg)', opacity: 0}], 1100, {ease: 'ease-in-out'});
    if (c.foe && c.foe.animate) c.foe.animate([{transform: 'translate(0,0)'}, {transform: 'translate(0px,-110px)', offset: .5}, {transform: 'translate(0,0)', offset: .75}, {transform: 'translate(0,0)'}], {duration: 1100, easing: 'ease-in-out'});
    MBA.shake(L, 400, 800, 12); MB_ANIM.burst(L, {...c, t: 'rock', o: {n: 10, big: 1}}, 820); return {hit: 820, end: 1200}; },
  // Moonlit ambush: the field dims, a moon comes up, and it drops on them from above
  ambush(L, c){ const {a, b, t, self} = c, P = MB_PAL[t]; MBA.flash(L, '#0c0820', 1100, .55);
    const m = MBA.pin(L, b[0] + 60, b[1] - 170, `<circle r="40" fill="#fff6c0"/><circle cx="16" cy="-10" r="36" fill="#1c1430"/>`);
    MBA.run(m, [{transform: 'translate(0px,40px)', opacity: 0}, {transform: 'translate(0px,0px)', opacity: 1, offset: .35}, {transform: 'translate(0px,0px)', opacity: 1, offset: .8}, {opacity: 0}], 1100);
    if (self && self.animate) self.animate([{opacity: 1, transform: 'translate(0,0)'}, {opacity: 0, transform: 'translate(0,0)', offset: .2}, {opacity: 0, transform: `translate(${b[0] - a[0]}px,${b[1] - a[1] - 200}px)`, offset: .45}, {opacity: 1, transform: `translate(${b[0] - a[0]}px,${b[1] - a[1] - 200}px)`, offset: .5}, {opacity: 1, transform: `translate(${(b[0] - a[0]) * .85}px,${(b[1] - a[1]) * .85}px)`, offset: .65}, {opacity: 0, transform: `translate(${(b[0] - a[0]) * .85}px,${(b[1] - a[1]) * .85}px)`, offset: .8}, {opacity: 0, transform: 'translate(0,0)', offset: .9}, {opacity: 1, transform: 'translate(0,0)'}], {duration: 1200});
    setTimeout(() => MB_ANIM.slash(L, {...c, o: {n: 1, big: 1}}), 720); return {hit: 800, end: 1250}; },
  // Pebble toss: a pebble skips twice along the ground before it hits
  skip(L, c){ const {a, b, ga, gb, t} = c, el = MBA.add(L, mbBit('rock', .9)), pt = f => [a[0] + (b[0] - a[0]) * f, ga + (gb - ga) * f - 14];
    const kf = [0, .17, .33, .5, .67, .83, 1].map((f, k) => { const p = pt(f); return {transform: MBA.T(p[0], k === 6 ? b[1] : p[1] - (k % 2 ? 60 - k * 6 : 0), k * 120, 1)}; });
    MBA.go(el, kf, 620, {ease: 'linear'});
    [.33, .67].forEach((f, k) => { const p = pt(f), r = MBA.pin(L, p[0], p[1] + 12, `<ellipse rx="24" ry="6" fill="none" stroke="${MB_PAL.rock[0]}" stroke-width="3"/>`); MBA.run(r, [{transform: 'scale(.3)', opacity: 1}, {transform: 'scale(1.4)', opacity: 0}], 320, {delay: 200 + k * 210}); mbSound('thud', 'rock', 200 + k * 210); });
    MB_ANIM.burst(L, {...c, t: 'rock', o: {n: 5}}, 620); return {hit: 620, end: 900}; },
  // Chill: a thermometer over them drops as frost forms
  chill(L, c){ const {b, t} = c, P = MB_PAL[t];
    const th = MBA.pin(L, b[0] + 90, b[1] - 90, `<rect x="-12" y="-70" width="24" height="100" rx="12" fill="#fff" stroke="#3a4a5a" stroke-width="4"/><circle cy="36" r="18" fill="${P[0]}" stroke="#3a4a5a" stroke-width="4"/>${[-50, -30, -10, 10].map(y => `<path d="M12 ${y} h8" stroke="#3a4a5a" stroke-width="3"/>`).join('')}`);
    MBA.run(th, [{opacity: 0, transform: 'translate(0px,20px)'}, {opacity: 1, transform: 'translate(0px,0px)', offset: .2}, {opacity: 1, offset: .85}, {opacity: 0}], 1300);
    const lvl = MBA.pin(L, b[0] + 90, b[1] - 90 + 30, `<rect x="-6" y="-90" width="12" height="90" rx="6" fill="${P[0]}"/>`);
    MBA.run(lvl, [{transform: 'scale(1, 1)', opacity: 0}, {transform: 'scale(1, 1)', opacity: 1, offset: .2}, {transform: 'scale(1, .15)', opacity: 1, offset: .75}, {transform: 'scale(1, .15)', opacity: 0}], 1300, {ease: 'ease-in'});
    MBA.flash(L, '#d8f4ff', 900, .35); setTimeout(() => MB_ANIM.frostnip(L, {...c, a: [b[0], b[1] - 160]}), 400); return {hit: 700, end: 1400}; },
  // Shade swipe: its shadow streaks across them and leaves one cut
  swipe(L, c){ const {b, t, dir} = c, P = MB_PAL[t];
    const sm = MBA.pin(L, b[0], b[1], `<ellipse rx="70" ry="26" fill="${P[0]}" opacity=".75"/>`);
    MBA.run(sm, [{transform: `translate(${-dir * 200}px,-20px) scale(.6, 1)`, opacity: 0}, {transform: 'translate(0px,0px) scale(1.4, .8)', opacity: .9, offset: .5}, {transform: `translate(${dir * 200}px,20px) scale(.6, 1)`, opacity: 0}], 420, {ease: 'ease-in-out'});
    setTimeout(() => MB_ANIM.slash(L, {...c, o: {n: 1, small: 1}}), 200); return {hit: 260, end: 640}; },
  /* ---- on itself ---- */
  // Bedrock: slabs of rock push up out of the ground around its feet
  bedrock(L, c){ const {a, ga, self} = c, P = MB_PAL.rock;
    for (let i = 0; i < 6; i++){ const x = a[0] + (i - 2.5) * 34, h = 50 + (i % 3) * 20, el = MBA.pin(L, x, ga + 4, `<path d="M-16 0 L-12 ${-h} L12 ${-h + 8} L16 0Z" fill="${P[1]}" stroke="${P[0]}" stroke-width="4"/>`);
      MBA.run(el, [{transform: 'translate(0px,30px) scale(1, 0)'}, {transform: 'translate(0px,0px) scale(1, 1)', offset: .3}, {transform: 'translate(0px,0px) scale(1, 1)', offset: .8}, {transform: 'translate(0px,20px) scale(1, 0)'}], 1000, {delay: i * 50}); }
    MBA.shake(L, 260, 150, 5); if (self && self.animate) self.animate([{filter: 'none'}, {filter: 'sepia(.6) brightness(.85)', offset: .4}, {filter: 'none'}], {duration: 1000});
    return {hit: 300, end: 1300}; },
  // Overcharge: rings of current spin around it while it flickers with power
  charge(L, c){ const {a, t, self} = c, P = MB_PAL[t], on = `brightness(1.8) drop-shadow(0 0 12px ${P[1]})`;
    const el = MBA.pin(L, a[0], a[1], `<ellipse rx="95" ry="34" fill="none" stroke="${P[1]}" stroke-width="5" stroke-dasharray="18 12"/><ellipse rx="70" ry="95" fill="none" stroke="${P[2]}" stroke-width="4" stroke-dasharray="10 14"/>`);
    MBA.run(el, [{transform: 'rotate(0deg) scale(.4)', opacity: 0}, {transform: 'rotate(120deg) scale(1)', opacity: 1, offset: .3}, {transform: 'rotate(360deg) scale(1)', opacity: 1, offset: .8}, {transform: 'rotate(420deg) scale(1.2)', opacity: 0}], 1000);
    if (self && self.animate) self.animate([{filter: 'none'}, {filter: on, offset: .2}, {filter: 'none', offset: .3}, {filter: on, offset: .5}, {filter: 'none', offset: .6}, {filter: on, offset: .8}, {filter: 'none'}], {duration: 1000});
    return {hit: 300, end: 1050}; },
  // Updraft: rings of rising air lift it off the ground
  updraft(L, c){ const {a, t, ga, self} = c, P = MB_PAL[t];
    for (let i = 0; i < 8; i++){ const el = MBA.add(L, `<ellipse rx="${70 - i * 4}" ry="12" fill="none" stroke="${P[i % 2 ? 1 : 2]}" stroke-width="5"/>`);
      MBA.go(el, [{transform: MBA.T(a[0], ga, 0, .6), opacity: 0}, {transform: MBA.T(a[0], ga - 60, 0, 1), opacity: 1, offset: .3}, {transform: MBA.T(a[0], a[1] - 170, 0, .7), opacity: 0}], 700, {delay: i * 70}); }
    if (self && self.animate) self.animate([{transform: 'translate(0,0)'}, {transform: 'translate(0px,-60px)', offset: .5}, {transform: 'translate(0px,-50px)', offset: .7}, {transform: 'translate(0,0)'}], {duration: 1100, easing: 'ease-in-out'});
    return {hit: 300, end: 1250}; },
  // Mirror trick: a mirror rises in front of it, a shine crosses it, and it flickers between two places
  mirror(L, c){ const {a, t, dir, self} = c, P = MB_PAL[t];
    const el = MBA.pin(L, a[0] + dir * 110, a[1], `<rect x="-36" y="-84" width="72" height="168" rx="32" fill="${P[2]}" fill-opacity=".2" stroke="${P[1]}" stroke-width="6"/><path d="M-20 -50 l24 -18 M-20 -20 l38 -30" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".85"/>`);
    MBA.run(el, [{transform: 'scale(1, 0)', opacity: 0}, {transform: 'scale(1, 1)', opacity: 1, offset: .25}, {transform: 'scale(1, 1)', opacity: 1, offset: .8}, {transform: 'scale(1, 0)', opacity: 0}], 1100);
    if (self && self.animate) self.animate([{opacity: 1, transform: 'translate(0,0)'}, {opacity: .3, transform: `translate(${dir * 30}px,0px)`, offset: .35}, {opacity: 1, transform: 'translate(0,0)', offset: .5}, {opacity: .3, transform: `translate(${-dir * 30}px,0px)`, offset: .65}, {opacity: 1, transform: 'translate(0,0)'}], {duration: 1100});
    return {hit: 300, end: 1150}; },
  // Frost armor: plates of ice fly in and lock together around it
  armor(L, c){ const {a, t, self} = c, P = MB_PAL[t], hex = `<path d="M0 -22 L19 -11 L19 11 L0 22 L-19 11 L-19 -11Z" fill="${P[2]}" fill-opacity=".6" stroke="${P[0]}" stroke-width="3"/>`;
    for (let i = 0; i < 8; i++){ const g = i / 8 * Math.PI * 2, x = a[0] + Math.cos(g) * 74, y = a[1] + Math.sin(g) * 80, el = MBA.add(L, hex);
      MBA.go(el, [{transform: MBA.T(a[0] + Math.cos(g) * 240, a[1] + Math.sin(g) * 200, 0, .5), opacity: 0}, {transform: MBA.T(x, y, 90, 1), opacity: 1, offset: .4}, {transform: MBA.T(x, y, 90, 1), opacity: 1, offset: .8}, {transform: MBA.T(x, y, 90, 1.2), opacity: 0}], 1100, {delay: i * 40, ease: 'ease-out'}); }
    MBA.glow(self, P[1], 1100, 14); return {hit: 450, end: 1450}; },
  // Static field: a dome of crackling lines forms over it
  field(L, c){ const {a, ga, t} = c, P = MB_PAL[t], r = 120;
    const el = MBA.pin(L, a[0], ga, `<path d="M${-r} 0 A${r} ${r} 0 0 1 ${r} 0" fill="${P[2]}" fill-opacity=".15" stroke="${P[1]}" stroke-width="5"/>${[-60, -20, 20, 60].map(x => `<path d="M${x} ${-Math.sqrt(r * r - x * x).toFixed(0)} Q${x * 1.1} -40 ${x * 1.25} 0" stroke="${P[1]}" stroke-width="2" fill="none" opacity=".7"/>`).join('')}<ellipse cy="-60" rx="${(r * .82).toFixed(0)}" ry="14" fill="none" stroke="${P[1]}" stroke-width="2" opacity=".7"/>`);
    MBA.run(el, [{transform: 'scale(.2)', opacity: 0}, {transform: 'scale(1)', opacity: 1, offset: .3}, {transform: 'scale(1)', opacity: .6, offset: .45}, {transform: 'scale(1)', opacity: 1, offset: .6}, {transform: 'scale(1)', opacity: 1, offset: .85}, {transform: 'scale(1.05)', opacity: 0}], 1200);
    for (let i = 0; i < 5; i++){ const g = Math.PI * (.15 + i * .17), p = [a[0] + Math.cos(g) * r, ga - Math.sin(g) * r], s = MBA.add(L, `<path d="${mbZig(p, [p[0] + 20, p[1] - 26], 3, 6)}" stroke="${P[2]}" stroke-width="4" fill="none"/>`);
      MBA.go(s, [{opacity: 0}, {opacity: 1, offset: .2}, {opacity: 0}], 300, {delay: 300 + i * 140}); }
    return {hit: 350, end: 1250}; },
  // Bulwark: curved plates of stone stack up in front of it, one per layer
  bulwark(L, c){ const {a, dir} = c, P = MB_PAL.rock, k = Math.max(1, Math.min(3, c.n || 1));
    for (let j = 0; j < k; j++){ const el = MBA.pin(L, a[0] + dir * (80 + j * 22), a[1], `<path d="M${-dir * 10} -100 Q${dir * 40} 0 ${-dir * 10} 100 L${-dir * 34} 92 Q${dir * 10} 0 ${-dir * 34} -92Z" fill="${P[1 + (j % 2)]}" stroke="${P[0]}" stroke-width="5"/><path d="M${dir * 6} -50 l${dir * 10} 12 M${dir * 8} 30 l${dir * 10} -10" stroke="${P[0]}" stroke-width="4"/>`);
      MBA.run(el, [{transform: 'translate(0px,140px)', opacity: 0}, {transform: 'translate(0px,-8px)', opacity: 1, offset: .3}, {transform: 'translate(0px,0px)', opacity: 1, offset: .4}, {transform: 'translate(0px,0px)', opacity: 1, offset: .85}, {transform: 'translate(0px,0px)', opacity: 0}], 1100, {delay: j * 200});
      mbSound('thud', 'rock', 330 + j * 200); }
    return {hit: 330, end: 1150 + k * 200}; },
  // Soul siphon: a dark whirl opens on them and wisps twist across into it
  siphon(L, c){ const {a, b, t} = c, P = MB_PAL[t];
    const v = MBA.pin(L, b[0], b[1], `<circle r="60" fill="${P[0]}" opacity=".6"/><path d="M0 0 m-50 0 a50 50 0 1 1 100 0 a40 40 0 1 1 -80 0 a30 30 0 1 1 60 0" stroke="${P[1]}" stroke-width="6" fill="none"/>`);
    MBA.run(v, [{transform: 'rotate(0deg) scale(.3)', opacity: 0}, {transform: 'rotate(-180deg) scale(1)', opacity: 1, offset: .3}, {transform: 'rotate(-720deg) scale(.8)', opacity: 1, offset: .85}, {transform: 'rotate(-800deg) scale(.2)', opacity: 0}], 1400);
    for (let i = 0; i < 9; i++){ const el = MBA.add(L, `<path d="M0 0 q8 -14 0 -28 q-8 -14 0 -28" stroke="${i % 2 ? P[1] : P[2]}" stroke-width="5" fill="none" stroke-linecap="round"/>`), mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + (i % 2 ? -80 : 80)];
      MBA.go(el, [{transform: MBA.T(b[0], b[1], 0, .6), opacity: 0}, {transform: MBA.T(mid[0], mid[1], 180, 1), opacity: 1, offset: .5}, {transform: MBA.T(a[0], a[1], 360, .4), opacity: 0}], 800, {delay: 400 + i * 60, ease: 'ease-in-out'}); }
    return {hit: 300, end: 1400}; },
  // Clear skies: grey clouds slide apart and the sun fans its rays down
  clearskies(L, c){ const {t} = c, P = MB_PAL[t];
    [-1, 1].forEach(s => { const el = MBA.pin(L, 720 + s * 120, 60, [[-80, 0, 50], [-20, -20, 60], [50, 0, 48]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#8a94a6"/>`).join(''));
      MBA.run(el, [{transform: 'translate(0px,0px)', opacity: .9}, {transform: 'translate(0px,0px)', opacity: .9, offset: .2}, {transform: `translate(${s * 700}px,0px)`, opacity: 0}], 1100, {ease: 'ease-in'}); });
    const sun = MBA.pin(L, 720, 40, `${Array.from({length: 12}, (_, k) => `<path d="M0 0 L${(Math.cos(k * .52) * 900).toFixed(0)} ${(Math.abs(Math.sin(k * .52)) * 900 + 40).toFixed(0)}" stroke="#fff6c0" stroke-width="26" opacity=".25"/>`).join('')}<circle r="54" fill="#fff6c0"/><circle r="40" fill="#ffe27a"/>`);
    MBA.run(sun, [{transform: 'scale(.2)', opacity: 0}, {transform: 'scale(.2)', opacity: 0, offset: .25}, {transform: 'scale(1)', opacity: 1, offset: .6}, {transform: 'scale(1.05)', opacity: 1, offset: .85}, {transform: 'scale(1.1)', opacity: 0}], 1400);
    MBA.flash(L, '#fff6c0', 900, .3); return {hit: 700, end: 1450}; },
  // Undertow: three bands of current sweep out and drag back toward it
  undertow(L, c){ const {b, gb, t, foe} = c, P = MB_PAL[t], U = c.U || L;
    // a whirlpool opens at their feet, under them
    for (let k = 0; k < 3; k++){ const el = MBA.pin(U, b[0], gb - 4, `<ellipse rx="${130 - k * 34}" ry="${30 - k * 8}" fill="${k ? 'none' : P[0]}" fill-opacity=".45" stroke="${P[k % 2 ? 2 : 1]}" stroke-width="7" stroke-dasharray="${50 - k * 10} 20"/>`);
      MBA.run(el, [{transform: 'scale(.2) rotate(0deg)', opacity: 0}, {transform: 'scale(1) rotate(-120deg)', opacity: 1, offset: .2}, {transform: 'scale(1) rotate(-560deg)', opacity: 1, offset: .85}, {transform: 'scale(.6) rotate(-680deg)', opacity: 0}], 1400, {delay: k * 60, ease: 'linear'}); }
    // three curls of water wrap up over them and pull down
    [300, 560, 820].forEach((at, i) => { const s = i % 2 ? -1 : 1, el = MBA.pin(L, b[0] + s * 70, gb - 6, `<path d="M0 0 Q${-s * 10} -90 ${-s * 70} -120 Q${-s * 110} -126 ${-s * 120} -96" stroke="${P[1]}" stroke-width="18" fill="none" stroke-linecap="round"/><path d="M0 0 Q${-s * 10} -90 ${-s * 70} -120" stroke="${P[2]}" stroke-width="6" fill="none" stroke-linecap="round"/>`);
      MBA.run(el, [{transform: 'scale(1,0)', opacity: 0}, {transform: 'scale(1,1)', opacity: 1, offset: .5}, {transform: 'scale(1,.2) translate(0px,40px)', opacity: 0}], 420, {delay: at - 200, ease: 'ease-in'});
      for (let d = 0; d < 4; d++){ const dr = MBA.add(L, `<circle r="${5 + d}" fill="${P[2]}"/>`), x = b[0] + (Math.random() - .5) * 120;
        MBA.go(dr, [{transform: MBA.T(x, gb - 20, 0, 1), opacity: 1}, {transform: MBA.T(x + (Math.random() - .5) * 40, gb - 70 - Math.random() * 40, 0, 1), opacity: 1, offset: .4}, {transform: MBA.T(x, gb, 0, .5), opacity: 0}], 500, {delay: at}); } });
    // they get dragged down a little with each pull
    if (foe && foe.animate) foe.animate([{transform: 'translate(0,0)'}, ...[300, 560, 820].flatMap(at => [{transform: 'translate(0px,22px) rotate(-4deg)', offset: at / 1300}, {transform: 'translate(0px,6px)', offset: (at + 160) / 1300}]), {transform: 'translate(0,0)'}], {duration: 1300, easing: 'ease-in-out'});
    return {hit: 300, end: 1450, beats: [300, 560, 820]}; },
  // Flash freeze: one blinding white flash and they are locked in a star of ice that then shatters
  flashfreeze(L, c){ const {b, t} = c, P = MB_PAL[t]; MBA.flash(L, '#ffffff', 300, .85);
    const st = MBA.pin(L, b[0], b[1], `${Array.from({length: 8}, (_, k) => `<path d="M0 0 L${k % 2 ? 26 : 40} -6 L${k % 2 ? 70 : 110} 0 L${k % 2 ? 26 : 40} 6Z" fill="${P[2]}" stroke="${P[0]}" stroke-width="3" transform="rotate(${k * 45})"/>`).join('')}<circle r="34" fill="${P[1]}" fill-opacity=".6" stroke="#fff" stroke-width="4"/>`);
    MBA.run(st, [{transform: 'scale(0) rotate(0deg)', opacity: 1}, {transform: 'scale(1.1) rotate(10deg)', opacity: 1, offset: .2}, {transform: 'scale(1) rotate(10deg)', opacity: 1, offset: .7}, {transform: 'scale(1.6) rotate(20deg)', opacity: 0}], 900);
    setTimeout(() => MB_ANIM.burst(L, {...c, t: 'ice', o: {n: 12, big: 1}}), 620); return {hit: 160, end: 1100}; },
  /* ---- mind moves ---- */
  // Flashpoint: a fuse burns along the ground to them, then a white-hot blast
  fuse(L, c){ const {a, b, ga, gb, t} = c, P = MB_PAL[t], d = `M${a[0]} ${ga - 8} Q${(a[0] + b[0]) / 2} ${(ga + gb) / 2 + 40} ${b[0]} ${gb - 8}`, len = Math.hypot(b[0] - a[0], gb - ga) * 1.1;
    const line = MBA.add(L, `<path d="${d}" stroke="#3a2a22" stroke-width="5" fill="none" stroke-dasharray="10 6"/>`); MBA.go(line, [{opacity: .9}, {opacity: .9, offset: .7}, {opacity: 0}], 900);
    const q = f => { const u = 1 - f, mx = (a[0] + b[0]) / 2, my = (ga + gb) / 2 + 40; return [u * u * a[0] + 2 * u * f * mx + f * f * b[0], u * u * (ga - 8) + 2 * u * f * my + f * f * (gb - 8)]; };
    const sp = MBA.add(L, `<circle r="12" fill="${P[2]}"/>${[0, 60, 120, 180, 240, 300].map(r => `<path d="M0 0 L18 0" stroke="${P[1]}" stroke-width="4" transform="rotate(${r})"/>`).join('')}`);
    MBA.go(sp, Array.from({length: 9}, (_, k) => { const p = q(k / 8); return {transform: MBA.T(p[0], p[1], k * 60, k % 2 ? 1.2 : .9)}; }), 560, {ease: 'linear'});
    setTimeout(() => { MBA.flash(L, '#fffbe0', 500, .8); const bl = MBA.pin(L, b[0], b[1], `<circle r="40" fill="#fff"/><circle r="70" fill="none" stroke="${P[1]}" stroke-width="16"/><circle r="100" fill="none" stroke="${P[0]}" stroke-width="8"/>`);
      MBA.run(bl, [{transform: 'scale(.2)', opacity: 1}, {transform: 'scale(1.3)', opacity: 0}], 500); }, 560);
    MB_ANIM.burst(L, {...c, o: {n: 14, big: 1}}, 580); return {hit: 600, end: 1150}; },
  // Backdraft: the flames are sucked back into it, then roll out in one blast
  backdraft(L, c){ const {a, b, t, self} = c, P = MB_PAL[t];
    for (let i = 0; i < 12; i++){ const g = i / 12 * Math.PI * 2, el = MBA.add(L, mbBit(t, .8, P[i % 3]));
      MBA.go(el, [{transform: MBA.T(a[0] + Math.cos(g) * 160, a[1] + Math.sin(g) * 110, 0, 1), opacity: 0}, {transform: MBA.T(a[0] + Math.cos(g) * 140, a[1] + Math.sin(g) * 100, 0, 1), opacity: 1, offset: .2}, {transform: MBA.T(a[0], a[1], 240, .3), opacity: .3}], 520, {delay: i * 20, ease: 'ease-in'}); }
    MBA.glow(self, P[0], 800, 24);
    const ball = MBA.pin(L, a[0], a[1], `<circle r="70" fill="${P[0]}" opacity=".7"/><circle r="50" fill="${P[1]}"/><circle r="26" fill="${P[2]}"/>`);
    MBA.run(ball, [{transform: 'translate(0px,0px) scale(.1)', opacity: 0}, {transform: 'translate(0px,0px) scale(.1)', opacity: 0, offset: .35}, {transform: 'translate(0px,0px) scale(.8)', opacity: 1, offset: .5}, {transform: `translate(${b[0] - a[0]}px,${b[1] - a[1]}px) scale(1.6)`, opacity: 1, offset: .85}, {transform: `translate(${b[0] - a[0]}px,${b[1] - a[1]}px) scale(2.2)`, opacity: 0}], 1200, {ease: 'ease-in'});
    MB_ANIM.burst(L, {...c, o: {n: 14, big: 1}}, 1000); MBA.shake(L, 300, 1000); return {hit: 1020, end: 1350}; },
  // Landfall: layers of rock stack up over them, one band per right answer, then all come down
  strata(L, c){ const {b, gb} = c, P = MB_PAL.rock, n = Math.max(1, Math.min(5, c.n || 3)), cols = ['#8a6e54', '#a8916f', '#6e5844', '#c2ad8c', '#7a6450'];
    const sl = MBA.pin(L, b[0], b[1] - 190, Array.from({length: n}, (_, k) => `<path d="M-110 ${-k * 26} L110 ${-k * 26 - 4} L104 ${-k * 26 + 22} L-104 ${-k * 26 + 24}Z" fill="${cols[k]}" stroke="${P[0]}" stroke-width="4"/>`).join(''));
    MBA.run(sl, [{transform: 'translate(0px,-160px)', opacity: 0}, {transform: 'translate(0px,0px)', opacity: 1, offset: .4}, {transform: 'translate(0px,-12px)', opacity: 1, offset: .55}, {transform: `translate(0px,${gb - b[1] + 170}px)`, opacity: 1, offset: .8}, {transform: `translate(0px,${gb - b[1] + 176}px) scale(1.1, .6)`, opacity: 0}], 1100, {ease: 'ease-in'});
    MBA.shake(L, 400, 880, 6 + n * 2); MB_ANIM.burst(L, {...c, t: 'rock', o: {n: 8 + n * 2, big: 1}}, 880); return {hit: 880, end: 1250}; },
  // Mosaic: square tiles fly in from everywhere, snap into a picture over them, and shatter
  mosaic(L, c){ const {b, t} = c, P = MB_PAL[t], cols = ['#c9a36a', '#7b96d6', '#e0705a', '#7fd35a', '#e8dcc8', '#9a7ad0'];
    for (let i = 0; i < 16; i++){ const gx = (i % 4 - 1.5) * 34, gy = (Math.floor(i / 4) - 1.5) * 34, g = i * 2.4, el = MBA.add(L, `<rect x="-15" y="-15" width="30" height="30" rx="4" fill="${cols[i % 6]}" stroke="${P[0]}" stroke-width="3"/>`);
      MBA.go(el, [{transform: MBA.T(b[0] + Math.cos(g) * 400, b[1] + Math.sin(g) * 260, 180, .5), opacity: 0}, {transform: MBA.T(b[0] + gx, b[1] + gy, 0, 1), opacity: 1, offset: .45}, {transform: MBA.T(b[0] + gx, b[1] + gy, 0, 1), opacity: 1, offset: .65}, {transform: MBA.T(b[0] + gx * 4, b[1] + gy * 4, i * 40, .6), opacity: 0}], 1100, {delay: i * 20, ease: 'ease-out'}); }
    MBA.flash(L, '#fff', 300, .25); return {hit: 760, end: 1300}; },
  // Refreeze: a clock of ice over them winds back, then the frost closes in again
  rewind(L, c){ const {b, t} = c, P = MB_PAL[t];
    const face = MBA.pin(L, b[0], b[1] - 10, `<circle r="80" fill="${P[2]}" fill-opacity=".3" stroke="${P[1]}" stroke-width="6"/>${Array.from({length: 12}, (_, k) => `<path d="M0 -70 v12" stroke="${P[0]}" stroke-width="4" transform="rotate(${k * 30})"/>`).join('')}`);
    MBA.run(face, [{transform: 'scale(.3)', opacity: 0}, {transform: 'scale(1)', opacity: 1, offset: .2}, {transform: 'scale(1)', opacity: 1, offset: .75}, {transform: 'scale(.6)', opacity: 0}], 1300);
    const hand = MBA.pin(L, b[0], b[1] - 10, `<path d="M0 6 L-5 0 L0 -62 L5 0Z" fill="${P[0]}"/><circle r="7" fill="${P[0]}"/>`);
    MBA.run(hand, [{transform: 'rotate(0deg)', opacity: 0}, {transform: 'rotate(0deg)', opacity: 1, offset: .2}, {transform: 'rotate(-540deg)', opacity: 1, offset: .7}, {transform: 'rotate(-560deg)', opacity: 0}], 1300, {ease: 'ease-in-out'});
    setTimeout(() => MB_ANIM.freezeover(L, {...c, o: {fast: 1}}), 820); return {hit: 1180, end: 1700}; },
  // Icicle hoard: icicles hang in a row over it, one for each right answer, then all fire at once
  hoard(L, c){ const {a, b, t} = c, P = MB_PAL[t], n = 7, ang = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI;
    for (let i = 0; i < n; i++){ const x = a[0] + (i - 3) * 28, y = a[1] - 130 - Math.abs(i - 3) * 6, el = MBA.add(L, `<path d="M-6 0 L6 0 L0 40Z" fill="${P[2]}" stroke="${P[0]}" stroke-width="3"/>`);
      MBA.go(el, [{transform: MBA.T(x, y - 30, 0, 0), opacity: 0}, {transform: MBA.T(x, y, 0, 1), opacity: 1, offset: .35}, {transform: MBA.T(x, y, ang - 90, 1), opacity: 1, offset: .6}, {transform: MBA.T(b[0] + (i - 3) * 12, b[1] + (i - 3) * 6, ang - 90, 1), opacity: 1}], 1100, {delay: i * 50, ease: 'ease-in'}); }
    MB_ANIM.burst(L, {...c, o: {n: 10}}, 1150); return {hit: 1150, end: 1450}; },
  // Bloom: one great flower opens around it and lets its petals drift up
  blossom(L, c){ const {a, t, self} = c, P = MB_PAL[t];
    const f = MBA.pin(L, a[0], a[1], mbPetals(8, 60, '#ffb8d8', '#c0507e', '#ffe27a'));
    MBA.run(f, [{transform: 'scale(0) rotate(-90deg)', opacity: 0}, {transform: 'scale(1.2) rotate(0deg)', opacity: .9, offset: .4}, {transform: 'scale(1.3) rotate(20deg)', opacity: .8, offset: .75}, {transform: 'scale(1.6) rotate(40deg)', opacity: 0}], 1300);
    for (let i = 0; i < 10; i++){ const x = a[0] + (Math.random() - .5) * 160, el = MBA.add(L, `<ellipse rx="7" ry="12" fill="#ffb8d8" stroke="#c0507e" stroke-width="2"/>`);
      MBA.go(el, [{transform: MBA.T(x, a[1], 0, .5), opacity: 0}, {transform: MBA.T(x + 20, a[1] - 80, 120, 1), opacity: 1, offset: .5}, {transform: MBA.T(x + 50, a[1] - 170, 300, .8), opacity: 0}], 1000, {delay: 500 + i * 40}); }
    MBA.glow(self, '#7fe08a', 1300, 18); return {hit: 500, end: 1600}; },
  // Twin bloom: a flower opens on it, then a second bursts open on them
  twin(L, c){ const {a, b, t} = c, P = MB_PAL[t];
    [[a, 0, '#ffe27a'], [b, 500, '#fff2a8']].forEach(([p, d, mid], k) => { const f = MBA.pin(L, p[0], p[1] - 10, mbPetals(5, 40, k ? '#e8f6b0' : '#ffd0a0', k ? P[0] : '#c07030', mid));
      MBA.run(f, [{transform: 'scale(0) rotate(0deg)', opacity: 0}, {transform: 'scale(1.2) rotate(72deg)', opacity: 1, offset: .4}, {transform: 'scale(1) rotate(90deg)', opacity: 1, offset: .7}, {transform: `scale(${k ? 2 : 1.4}) rotate(120deg)`, opacity: 0}], 800, {delay: d}); });
    const vine = MBA.add(L, `<path d="M${a[0]} ${a[1]} Q${(a[0] + b[0]) / 2} ${Math.min(a[1], b[1]) - 100} ${b[0]} ${b[1]}" stroke="${P[0]}" stroke-width="8" fill="none" stroke-dasharray="14 10"/>`); MBA.go(vine, [{opacity: 0}, {opacity: .9, offset: .3}, {opacity: 0}], 700, {delay: 250});
    MB_ANIM.burst(L, {...c, o: {n: 10}}, 820); return {hit: 840, end: 1350}; },
  // Lightning round: a clock ring runs down around them while quick bolts strike from every side
  rapid(L, c){ const {b, t} = c, P = MB_PAL[t], n = Math.max(3, Math.min(8, c.n || 5)), circ = 2 * Math.PI * 92;
    const ring = MBA.add(L, `<circle cx="${b[0]}" cy="${b[1]}" r="92" fill="none" stroke="${P[1]}" stroke-width="7" stroke-dasharray="${circ}" transform="rotate(-90 ${b[0]} ${b[1]})"/>`), rc = ring.firstElementChild;
    if (rc && rc.animate) rc.animate([{strokeDashoffset: 0}, {strokeDashoffset: circ}], {duration: 200 + n * 110, fill: 'both', easing: 'linear'}); MBA.go(ring, [{opacity: 1}, {opacity: 1, offset: .9}, {opacity: 0}], 260 + n * 110);
    for (let i = 0; i < n; i++){ const g = i * 2.4, from = [b[0] + Math.cos(g) * 170, b[1] + Math.sin(g) * 130], el = MBA.add(L, `<path d="${mbZig(from, b, 4, 12)}" stroke="${P[2]}" stroke-width="5" fill="none"/>`);
      MBA.go(el, [{opacity: 0}, {opacity: 1, offset: .2}, {opacity: 0}], 160, {delay: 120 + i * 110}); }
    return {hit: 140, end: 300 + n * 110, beats: Array.from({length: n}, (_, i) => 140 + i * 110)}; },
  // Static cling: little sparks fly onto it and stick to its outline, crackling
  cling(L, c){ const {a, t, self} = c, P = MB_PAL[t];
    for (let i = 0; i < 9; i++){ const g = i / 9 * Math.PI * 2, x = a[0] + Math.cos(g) * 62, y = a[1] + Math.sin(g) * 70, el = MBA.add(L, `<circle r="7" fill="${P[2]}" stroke="${P[1]}" stroke-width="3"/><path d="M-12 0 h24 M0 -12 v24" stroke="${P[1]}" stroke-width="2"/>`);
      MBA.go(el, [{transform: MBA.T(a[0] + Math.cos(g) * 220, a[1] - 140, 0, .5), opacity: 0}, {transform: MBA.T(x, y, 0, 1), opacity: 1, offset: .35}, {transform: MBA.T(x, y, 45, .7), opacity: .4, offset: .5}, {transform: MBA.T(x, y, 90, 1), opacity: 1, offset: .65}, {transform: MBA.T(x, y, 135, .7), opacity: .4, offset: .8}, {transform: MBA.T(x, y, 180, 1), opacity: 0}], 1200, {delay: i * 30}); }
    const out = MBA.pin(L, a[0], a[1], `<ellipse rx="66" ry="74" fill="none" stroke="${P[1]}" stroke-width="3" stroke-dasharray="6 10"/>`);
    MBA.run(out, [{transform: 'rotate(0deg)', opacity: 0}, {transform: 'rotate(40deg)', opacity: 1, offset: .4}, {transform: 'rotate(120deg)', opacity: 0}], 1200);
    return {hit: 420, end: 1450}; },
  // Forecast: a seeing cloud forms over it and a beam sweeps across them, reading what comes next
  forecast(L, c){ const {a, b, t} = c, P = MB_PAL[t], top = [a[0], a[1] - 160];
    const cl = MBA.pin(L, top[0], top[1], `${[[-40, 0, 30], [0, -16, 38], [40, 0, 30]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="${P[0]}" stroke-width="4"/>`).join('')}<ellipse cy="-4" rx="18" ry="11" fill="${P[1]}"/><circle cy="-4" r="6" fill="#2a2a40"/>`);
    MBA.run(cl, [{transform: 'scale(.3)', opacity: 0}, {transform: 'scale(1)', opacity: 1, offset: .2}, {transform: 'scale(1)', opacity: 1, offset: .85}, {transform: 'scale(1.1)', opacity: 0}], 1500);
    const beam = MBA.add(L, `<path d="M${top[0]} ${top[1]} L${b[0] - 80} ${b[1] + 70} L${b[0] + 80} ${b[1] + 70}Z" fill="${P[1]}" opacity=".3"/>`); MBA.go(beam, [{opacity: 0}, {opacity: .35, offset: .3}, {opacity: .2, offset: .6}, {opacity: .35, offset: .8}, {opacity: 0}], 900, {delay: 400});
    const sym = ['<circle r="12" fill="#ffe27a" stroke="#d99a00" stroke-width="3"/>', '<path d="M-14 6 a10 10 0 0 1 8 -16 a12 12 0 0 1 20 6 a8 8 0 0 1 0 10Z" fill="#cfdcf6" stroke="#7b96d6" stroke-width="3"/>', '<path d="M-3 -14 L7 -2 L1 -1 L5 14 L-7 1 L-1 0Z" fill="#ffe14d" stroke="#d99a00" stroke-width="2"/>'];
    sym.forEach((s, k) => { const el = MBA.pin(L, top[0] + (k - 1) * 46, top[1] - 70, s); MBA.run(el, [{transform: 'scale(0)', opacity: 0}, {transform: 'scale(1.2)', opacity: 1, offset: .3}, {transform: 'scale(1)', opacity: 1, offset: .7}, {transform: 'scale(0)', opacity: 0}], 600, {delay: 500 + k * 180}); });
    return {hit: 500, end: 1550}; },
  // Weathervane: a vane over it spins, settles pointing at them, and the wind shoots down the line
  vane(L, c){ const {a, b, t, dir} = c, P = MB_PAL[t], top = [a[0], a[1] - 150], ang = Math.atan2(b[1] - top[1], b[0] - top[0]) * 180 / Math.PI;
    const v = MBA.pin(L, top[0], top[1], `<path d="M-50 0 H44" stroke="#4a4a5a" stroke-width="6"/><path d="M44 -14 L66 0 L44 14Z" fill="${P[0]}" stroke="#2a2a3a" stroke-width="3"/><path d="M-50 -18 L-30 0 L-50 18 L-60 0Z" fill="${P[1]}" stroke="#2a2a3a" stroke-width="3"/><circle r="7" fill="#2a2a3a"/>`);
    MBA.run(v, [{transform: 'rotate(0deg)', opacity: 0}, {transform: 'rotate(200deg)', opacity: 1, offset: .2}, {transform: `rotate(${720 + ang}deg)`, opacity: 1, offset: .55}, {transform: `rotate(${720 + ang}deg)`, opacity: 1, offset: .85}, {transform: `rotate(${720 + ang}deg)`, opacity: 0}], 1200, {ease: 'ease-out'});
    for (let i = 0; i < 6; i++){ const el = MBA.add(L, `<path d="M0 0 h60" stroke="${P[i % 2 ? 1 : 2]}" stroke-width="8" stroke-linecap="round"/>`), off = (i - 2.5) * 10;
      MBA.go(el, [{transform: MBA.T(top[0], top[1] + off, ang, .3), opacity: 0}, {transform: MBA.T(b[0], b[1] + off, ang, 1), opacity: 1}], 300, {delay: 700 + i * 30, ease: 'ease-in'}); }
    MB_ANIM.burst(L, {...c, o: {n: 10}}, 1000); return {hit: 1000, end: 1350}; },
  // Ebb and flow: the water rises across the field, then draws back
  tide(L, c){ const {a, b, ga, gb, t, dir} = c, P = MB_PAL[t], y = Math.max(ga, gb) + 20;
    const w = MBA.add(L, `<path d="M-200 0 ${Array.from({length: 12}, (_, k) => `q60 ${k % 2 ? 24 : -24} 160 0`).join(' ')} V500 H-200Z" fill="${P[1]}" fill-opacity=".55" stroke="${P[2]}" stroke-width="6"/>`);
    MBA.go(w, [{transform: `translate(${-dir * 200}px,${y}px)`, opacity: 0}, {transform: `translate(0px,${Math.min(a[1], b[1]) + 40}px)`, opacity: 1, offset: .45}, {transform: `translate(${dir * 60}px,${Math.min(a[1], b[1]) + 50}px)`, opacity: 1, offset: .6}, {transform: `translate(${-dir * 200}px,${y + 40}px)`, opacity: 0}], 1400, {ease: 'ease-in-out'});
    return {hit: 640, end: 1450}; },
  // Wellspring: a spring bursts up under it and showers drops all around
  spring(L, c){ const {a, ga, t} = c, P = MB_PAL[t];
    const jet = MBA.pin(L, a[0], ga, `<path d="M-24 0 Q-12 -120 -6 -220 L6 -220 Q12 -120 24 0Z" fill="${P[1]}" fill-opacity=".7" stroke="${P[2]}" stroke-width="4"/>`);
    MBA.run(jet, [{transform: 'scale(1, 0)'}, {transform: 'scale(1, 1.05)', offset: .3}, {transform: 'scale(.9, 1)', offset: .7}, {transform: 'scale(.6, 0)'}], 1100);
    for (let i = 0; i < 14; i++){ const s = i % 2 ? 1 : -1, x = a[0] + s * (40 + (i % 5) * 22), el = MBA.add(L, mbBit('water', .6));
      MBA.go(el, [{transform: MBA.T(a[0], ga - 220, 0, .5), opacity: 0}, {transform: MBA.T((a[0] + x) / 2, ga - 260, 0, 1), opacity: 1, offset: .4}, {transform: MBA.T(x, ga - 6, 0, .8), opacity: .2}], 700, {delay: 300 + i * 40, ease: 'ease-in'}); }
    const pool = MBA.pin(L, a[0], ga - 4, `<ellipse rx="100" ry="20" fill="${P[1]}" opacity=".4" stroke="${P[2]}" stroke-width="3"/>`);
    MBA.run(pool, [{transform: 'scale(.1)', opacity: 0}, {transform: 'scale(1)', opacity: 1, offset: .5}, {transform: 'scale(1.3)', opacity: 0}], 1100, {delay: 300});
    return {hit: 350, end: 1500}; },
  // Dark wager: two dark dice tumble across and land on them
  dice(L, c){ const {a, b, t} = c, P = MB_PAL[t], pip = (n) => ({1: [[0, 0]], 6: [[-9, -10], [9, -10], [-9, 0], [9, 0], [-9, 10], [9, 10]]}[n]).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="${P[2]}"/>`).join('');
    [1, 6].forEach((n, k) => { const el = MBA.add(L, `<rect x="-22" y="-22" width="44" height="44" rx="9" fill="${P[0]}" stroke="${P[1]}" stroke-width="4"/>${pip(n)}`), x = b[0] + (k ? 34 : -34);
      MBA.go(el, [{transform: MBA.T(a[0], a[1], 0, .5), opacity: 0}, {transform: MBA.T((a[0] + x) / 2, Math.min(a[1], b[1]) - 120, 360, 1), opacity: 1, offset: .45}, {transform: MBA.T(x, b[1] + 30, 720, 1), opacity: 1, offset: .75}, {transform: MBA.T(x + (k ? 10 : -10), b[1] + 34, 720 + (k ? 20 : -20), 1), opacity: 1, offset: .9}, {transform: MBA.T(x + (k ? 10 : -10), b[1] + 34, 740, 1), opacity: 0}], 1000, {delay: k * 80, ease: 'ease-in'}); });
    setTimeout(() => MBA.flash(L, P[0], 500, .5), 780); MB_ANIM.burst(L, {...c, o: {n: 10}}, 800); return {hit: 800, end: 1200}; },
  // Creeping dread: shadow tendrils crawl along the ground and wrap around their feet
  creep(L, c){ const {a, b, ga, gb, t} = c, P = MB_PAL[t];
    for (let i = 0; i < 4; i++){ const off = (i - 1.5) * 18, d = `M${a[0]} ${ga + off / 2} C${a[0] + (b[0] - a[0]) * .3} ${ga + 30 + off} ${a[0] + (b[0] - a[0]) * .6} ${gb - 30 + off} ${b[0] + off * 2} ${gb - 4}`, len = Math.hypot(b[0] - a[0], gb - ga) * 1.3;
      const el = MBA.add(L, `<path d="${d}" stroke="${P[0]}" stroke-width="${12 - i * 2}" fill="none" stroke-linecap="round"/>`), p = el.firstElementChild;
      if (p){ p.style.strokeDasharray = len; p.style.strokeDashoffset = len; if (p.animate) p.animate([{strokeDashoffset: len}, {strokeDashoffset: 0}], {duration: 700, delay: i * 60, fill: 'forwards', easing: 'ease-in-out'}); }
      MBA.go(el, [{opacity: .9}, {opacity: .9, offset: .7}, {opacity: 0}], 1300); }
    const wrap = MBA.pin(L, b[0], gb - 20, `<ellipse rx="80" ry="22" fill="none" stroke="${P[0]}" stroke-width="10"/><ellipse rx="64" ry="16" cy="-24" fill="none" stroke="${P[1]}" stroke-width="5"/>`);
    MBA.run(wrap, [{transform: 'scale(1.5)', opacity: 0}, {transform: 'scale(1)', opacity: 1, offset: .5}, {transform: 'scale(.9)', opacity: 0}], 700, {delay: 700});
    MBA.flash(L, P[0], 1300, .3); return {hit: 900, end: 1450}; },
});
/* ---- common moves: plain, physical, no element sparkle ---- */
const mbDust = (L, x, y, n, dir, delay) => { for (let i = 0; i < n; i++){ const r = 10 + Math.random() * 10, el = MBA.pin(L, x, y, `<circle r="${r}" fill="#cfc3b3" stroke="#8d8070" stroke-width="3"/>`);
  MBA.run(el, [{transform: 'translate(0px,0px) scale(.4)', opacity: .9}, {transform: `translate(${-dir * (30 + Math.random() * 60)}px,${-10 - Math.random() * 30}px) scale(1.3)`, opacity: 0}], 520, {delay: (delay || 0) + i * 40}); } };
const mbStars = (L, p, n, delay) => { for (let i = 0; i < n; i++){ const ang = i * 2 * Math.PI / n, el = MBA.pin(L, p[0], p[1] - 70, `<path d="M0 -12 L4 -4 L12 -3 L6 3 L8 12 L0 7 L-8 12 L-6 3 L-12 -3 L-4 -4Z" fill="#ffe27a" stroke="#a07a1a" stroke-width="2"/>`);
  MBA.run(el, [{transform: 'translate(0px,0px) rotate(0deg) scale(.3)', opacity: 0}, {transform: `translate(${Math.cos(ang) * 40}px,${Math.sin(ang) * 14}px) rotate(120deg) scale(1)`, opacity: 1, offset: .3}, {transform: `translate(${Math.cos(ang + 2) * 40}px,${Math.sin(ang + 2) * 14}px) rotate(300deg) scale(.8)`, opacity: 0}], 900, {delay: (delay || 0) + i * 30}); } };
Object.assign(MB_ANIM, {
  // Ram: head down, a dusty dash and a solid bonk
  ram(L, c){ const {a, b, ga, self, dir} = c, dx = b[0] - a[0], dy = b[1] - a[1];
    if (self && self.animate) self.animate([{transform: 'translate(0,0) rotate(0deg)'}, {transform: `translate(${-dir * 30}px,6px) rotate(${dir * 14}deg)`, offset: .25}, {transform: `translate(${dx * .8}px,${dy * .8}px) rotate(${dir * 14}deg)`, offset: .55}, {transform: `translate(${dx * .7}px,${dy * .7}px) rotate(${-dir * 6}deg)`, offset: .65}, {transform: 'translate(0,0) rotate(0deg)'}], {duration: 780, easing: 'ease-in-out'});
    mbDust(L, a[0], ga - 8, 5, dir, 160);
    MBA.rings(L, b, '#efe7da', 2, 430, 90); MBA.shake(L, 260, 430, 7); return {hit: 430, end: 800}; },
  // Shoulder bump: a quick hop, a shoulder check, and two gold ticks for the streak
  bump(L, c){ const {a, b, self, dir} = c, dx = b[0] - a[0], dy = b[1] - a[1];
    if (self && self.animate) self.animate([{transform: 'translate(0,0) rotate(0deg)'}, {transform: `translate(${dx * .3}px,${dy * .3 - 40}px) rotate(${-dir * 10}deg)`, offset: .3}, {transform: `translate(${dx * .78}px,${dy * .78}px) rotate(${dir * 18}deg)`, offset: .5}, {transform: 'translate(0,0) rotate(0deg)'}], {duration: 600, easing: 'ease-in-out'});
    MB_ANIM.burst(L, {...c, t: 'common', o: {n: 6}}, 300);
    for (let i = 0; i < 2; i++){ const el = MBA.pin(L, a[0] + (i ? 22 : -22), a[1] - 70, `<path d="M-10 0 L-3 8 L12 -10" stroke="#f2c14e" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`);
      MBA.run(el, [{transform: 'translate(0px,10px) scale(.4)', opacity: 0}, {transform: 'translate(0px,-20px) scale(1.1)', opacity: 1, offset: .4}, {transform: 'translate(0px,-60px) scale(1)', opacity: 0}], 700, {delay: 420 + i * 110}); }
    return {hit: 300, end: 1100}; },
  // Grumble: low gray waves roll over them and they sag
  grumble(L, c){ const {a, b, foe, dir} = c;
    for (let i = 0; i < 4; i++){ const el = MBA.pin(L, a[0], a[1], `<path d="M0 -26 Q${dir * 18} 0 0 26" stroke="#8d8070" stroke-width="${9 - i}" fill="none" stroke-linecap="round" opacity=".8"/>`);
      MBA.run(el, [{transform: 'translate(0px,0px) scale(.5)', opacity: .9}, {transform: `translate(${b[0] - a[0]}px,${b[1] - a[1]}px) scale(1.6)`, opacity: 0}], 900, {delay: i * 160, ease: 'ease-in'}); }
    if (foe && foe.animate) foe.animate([{filter: 'none', transform: 'translate(0,0)'}, {filter: 'brightness(.6) saturate(.4)', transform: 'translate(0px,8px)', offset: .5}, {filter: 'none', transform: 'translate(0,0)'}], {duration: 1100, delay: 600});
    return {hit: 800, end: 1500}; },
  // Stare down: an eye glints, a hard line of focus, and they flinch back
  staredown(L, c){ const {a, b, foe, dir} = c;
    const eye = MBA.pin(L, a[0] + dir * 20, a[1] - 40, `<ellipse rx="26" ry="12" fill="#fff" stroke="#3a332c" stroke-width="4"/><circle r="8" fill="#3a332c"/><circle cx="-3" cy="-3" r="2.5" fill="#fff"/>`);
    MBA.run(eye, [{transform: 'scale(1,0)', opacity: 0}, {transform: 'scale(1,1)', opacity: 1, offset: .2}, {transform: 'scale(1.2,1)', opacity: 1, offset: .7}, {transform: 'scale(1,0)', opacity: 0}], 1000);
    const ln = MBA.add(L, `<line x1="${a[0] + dir * 40}" y1="${a[1] - 40}" x2="${b[0]}" y2="${b[1] - 20}" stroke="#f3ede3" stroke-width="3" stroke-dasharray="10 8"/>`);
    MBA.go(ln, [{opacity: 0}, {opacity: 0, offset: .3}, {opacity: 1, offset: .45}, {opacity: 0}], 1000);
    const g = MBA.pin(L, a[0] + dir * 36, a[1] - 50, mbBit('common', .5, '#fff')); MBA.run(g, [{transform: 'scale(0) rotate(0deg)'}, {transform: 'scale(1.3) rotate(90deg)', offset: .5}, {transform: 'scale(0) rotate(180deg)'}], 400, {delay: 200});
    if (foe && foe.animate) foe.animate([{transform: 'translate(0,0)'}, {transform: 'translate(0,0)', offset: .45}, {transform: `translate(${dir * 30}px,-6px)`, offset: .6}, {transform: 'translate(0,0)'}], {duration: 1000});
    return {hit: 550, end: 1050}; },
  // Battle cry: it rears back and shouts, with gold rings and a gold band under it
  battlecry(L, c){ const {a, ga, self, dir} = c;
    if (self && self.animate) self.animate([{transform: 'translate(0,0) scale(1)'}, {transform: `translate(${-dir * 14}px,8px) scale(.94)`, offset: .25}, {transform: 'translate(0px,-16px) scale(1.12)', offset: .45}, {transform: 'translate(0,0) scale(1)'}], {duration: 1000, easing: 'ease-out'});
    for (let i = 0; i < 5; i++){ const ang = -60 + i * 30, el = MBA.pin(L, a[0] + dir * 30, a[1] - 40, `<path d="M0 0 L${dir * 46} 0" stroke="#f3ede3" stroke-width="6" stroke-linecap="round"/>`, dir > 0 ? ang : 180 - ang);
      MBA.run(el, [{transform: 'translate(0px,0px) scale(.2)', opacity: 0}, {transform: `translate(${dir * 30}px,0px) scale(1)`, opacity: 1, offset: .4}, {transform: `translate(${dir * 70}px,0px) scale(.6)`, opacity: 0}], 600, {delay: 400 + i * 30}); }
    MBA.rings(L, a, '#f2c14e', 3, 420, 120);
    const band = MBA.pin(L, a[0], ga - 4, `<ellipse rx="70" ry="14" fill="none" stroke="#f2c14e" stroke-width="6"/>`);
    MBA.run(band, [{transform: 'scale(.3)', opacity: 0}, {transform: 'scale(1)', opacity: 1, offset: .4}, {transform: 'scale(1.1)', opacity: 0}], 1000, {delay: 450});
    return {hit: 450, end: 1450}; },
  // Limber up: two stretches and bounces, with a warm glow and sparkles
  limber(L, c){ const {a, self} = c;
    if (self && self.animate) self.animate([{transform: 'scale(1,1) translate(0,0)'}, {transform: 'scale(.85,1.15) translate(0px,-10px)', offset: .18}, {transform: 'scale(1.1,.9) translate(0,0)', offset: .32}, {transform: 'scale(1,1) translate(0px,-24px)', offset: .45}, {transform: 'scale(.85,1.15) translate(0px,-10px)', offset: .62}, {transform: 'scale(1.1,.9) translate(0,0)', offset: .76}, {transform: 'scale(1,1) translate(0,0)'}], {duration: 1100, easing: 'ease-in-out'});
    MBA.glow(self, '#f2a65a', 1100, 18);
    for (let i = 0; i < 6; i++){ const el = MBA.pin(L, a[0] + (Math.random() - .5) * 90, a[1] + 20, `<path d="M0 -9 L2 -2 L9 0 L2 2 L0 9 L-2 2 L-9 0 L-2 -2Z" fill="#fff3d6" stroke="#f2a65a" stroke-width="2"/>`);
      MBA.run(el, [{transform: 'translate(0px,0px) scale(.3)', opacity: 0}, {transform: 'translate(0px,-50px) scale(1)', opacity: 1, offset: .5}, {transform: 'translate(0px,-100px) scale(.4)', opacity: 0}], 800, {delay: 200 + i * 110}); }
    return {hit: 500, end: 1200}; },
  // Grit strike: it digs in low, dirt kicks back, then it charges into a crack
  grit(L, c){ const {a, b, ga, gb, self, dir} = c, dx = b[0] - a[0], dy = b[1] - a[1];
    if (self && self.animate) self.animate([{transform: 'translate(0,0) scale(1,1)'}, {transform: 'translate(0px,10px) scale(1.12,.85)', offset: .35}, {transform: 'translate(0px,10px) scale(1.12,.85)', offset: .45}, {transform: `translate(${dx * .8}px,${dy * .8}px) scale(1,1)`, offset: .62}, {transform: 'translate(0,0) scale(1,1)'}], {duration: 1000, easing: 'ease-in-out'});
    mbDust(L, a[0] - dir * 20, ga - 6, 7, dir, 100);
    const crack = MBA.add(L, `<path d="M${b[0] - 30} ${gb - 4} L${b[0] - 10} ${gb - 16} L${b[0] + 4} ${gb - 2} L${b[0] + 22} ${gb - 18} L${b[0] + 40} ${gb - 6}" stroke="#4e4338" stroke-width="5" fill="none" stroke-linejoin="round"/>`);
    MBA.go(crack, [{opacity: 0}, {opacity: 0, offset: .5}, {opacity: 1, offset: .55}, {opacity: 0}], 1200);
    MB_ANIM.burst(L, {...c, t: 'common', o: {n: 10, big: 1}}, 620); MBA.shake(L, 320, 620, 9); return {hit: 620, end: 1150}; },
  // Shake off: a hard wiggle, and colored drops fly off and arc onto them
  shakeoff(L, c){ const {a, b, self} = c, cols = ['#e2683c', '#6fb8e8', '#9b6bd1', '#7c7368', '#e8c84a'];
    if (self && self.animate) self.animate([{transform: 'rotate(0deg)'}, {transform: 'rotate(-12deg)', offset: .1}, {transform: 'rotate(12deg)', offset: .2}, {transform: 'rotate(-10deg)', offset: .3}, {transform: 'rotate(10deg)', offset: .4}, {transform: 'rotate(-5deg)', offset: .5}, {transform: 'rotate(0deg)'}], {duration: 900});
    for (let i = 0; i < 7; i++){ const el = MBA.pin(L, a[0], a[1], `<circle r="9" fill="${cols[i % 5]}" stroke="#fff" stroke-width="2"/>`), up = -120 - Math.random() * 80;
      MBA.run(el, [{transform: 'translate(0px,0px)', opacity: 1}, {transform: `translate(${(b[0] - a[0]) * .5}px,${up}px)`, opacity: 1, offset: .5}, {transform: `translate(${b[0] - a[0] + (Math.random() - .5) * 60}px,${b[1] - a[1] + (Math.random() - .5) * 40}px)`, opacity: 0}], 700, {delay: 250 + i * 50, ease: 'ease-in-out'}); }
    return {hit: 900, end: 1250}; },
  // Stampede: ghostly outlines of the whole team thunder across while the ground shakes
  stampede(L, c){ const {a, b, ga, dir} = c, n = 1 + (c.herd || 0), dx = b[0] - a[0];
    for (let i = 0; i < n + 1; i++){ const y = ga - 40 - i * 26, el = MBA.pin(L, a[0] - dir * 60, y, `<g transform="scale(${dir} 1)"><ellipse rx="34" ry="22" fill="#b9ad9e" fill-opacity=".45" stroke="#f3ede3" stroke-width="3"/><circle cx="30" cy="-16" r="14" fill="#b9ad9e" fill-opacity=".45" stroke="#f3ede3" stroke-width="3"/><path d="M-20 18 v14 M0 20 v14 M18 18 v14" stroke="#f3ede3" stroke-width="4" stroke-linecap="round"/></g>`);
      MBA.run(el, [{transform: 'translate(0px,0px)', opacity: 0}, {transform: `translate(${dir * 40}px,-6px)`, opacity: .9, offset: .15}, {transform: `translate(${dx * .5 + dir * 60}px,0px)`, opacity: .9, offset: .5}, {transform: `translate(${dx + dir * 120}px,-6px)`, opacity: 0}], 900, {delay: i * 110, ease: 'linear'});
      mbDust(L, a[0] + dx * .5, ga - 6, 2, dir, 300 + i * 110); }
    MBA.shake(L, 700, 250, 6); MB_ANIM.burst(L, {...c, t: 'common', o: {n: 8}}, 650);
    return {hit: 650, end: 1100 + n * 110, beats: Array.from({length: Math.min(4, n + 1)}, (_, i) => 500 + i * 130)}; },
  // Double take: everything freezes, they flicker as if seen twice, then the hit lands
  doubletake(L, c){ const {b, foe, dir} = c;
    MBA.flash(L, '#f3ede3', 260, .35);
    if (foe && foe.animate) foe.animate([{transform: 'translate(0,0)', opacity: 1}, {transform: `translate(${-dir * 16}px,0px)`, opacity: .45, offset: .2}, {transform: 'translate(0,0)', opacity: 1, offset: .32}, {transform: `translate(${dir * 16}px,0px)`, opacity: .45, offset: .44}, {transform: 'translate(0,0)', opacity: 1, offset: .56}, {transform: 'translate(0,0)'}], {duration: 1000});
    const ring = MBA.pin(L, b[0], b[1], `<circle r="70" fill="none" stroke="#b9ad9e" stroke-width="5" stroke-dasharray="14 10"/>`);
    MBA.run(ring, [{transform: 'scale(1.4) rotate(0deg)', opacity: 0}, {transform: 'scale(1) rotate(-90deg)', opacity: 1, offset: .5}, {transform: 'scale(.4) rotate(-180deg)', opacity: 0}], 700, {delay: 150});
    MB_ANIM.burst(L, {...c, t: 'common', o: {n: 8}}, 700); return {hit: 700, end: 1100}; },
  // Haymaker: a full spin wind-up, then a huge fist with motion lines, stars and a heavy shake
  haymaker(L, c){ const {a, b, self, dir} = c;
    if (self && self.animate) self.animate([{transform: 'rotate(0deg)'}, {transform: `rotate(${-dir * 360}deg)`, offset: .45}, {transform: `translate(${dir * 30}px,0px) rotate(${-dir * 360}deg)`, offset: .6}, {transform: `rotate(${-dir * 360}deg)`}], {duration: 1100, easing: 'ease-in-out'});
    const fist = MBA.pin(L, a[0], a[1] - 20, `<g transform="scale(${dir} 1)">${[0, 1, 2].map(k => `<path d="M-60 ${-20 + k * 20} h-50" stroke="#f3ede3" stroke-width="5" stroke-linecap="round" opacity=".8"/>`).join('')}<rect x="-40" y="-36" width="70" height="72" rx="20" fill="#b9ad9e" stroke="#6f6458" stroke-width="6"/>${[0, 1, 2].map(k => `<rect x="18" y="${-34 + k * 23}" width="30" height="21" rx="8" fill="#b9ad9e" stroke="#6f6458" stroke-width="5"/>`).join('')}<rect x="-34" y="18" width="28" height="18" rx="6" fill="#f3ede3" stroke="#6f6458" stroke-width="4"/></g>`);
    MBA.run(fist, [{transform: 'translate(0px,0px) scale(.3)', opacity: 0}, {transform: `translate(${-dir * 20}px,-30px) scale(.8)`, opacity: 1, offset: .45}, {transform: `translate(${b[0] - a[0] - dir * 30}px,${b[1] - a[1] + 20}px) scale(1.5)`, opacity: 1, offset: .75}, {transform: `translate(${b[0] - a[0] - dir * 20}px,${b[1] - a[1] + 20}px) scale(1.4)`, opacity: 0}], 1000, {ease: 'ease-in'});
    MBA.shake(L, 500, 750, 14); MBA.flash(L, '#fff', 300, .5); MB_ANIM.burst(L, {...c, t: 'common', o: {n: 14, big: 1}}, 750); mbStars(L, b, 5, 800);
    return {hit: 750, end: 1500}; },
});
// play a move's animation and sounds; returns when it lands and ends (ms)
function mbAnim(L, mvName, c){
  const d = MB_LIB[mvName] || {}, an = d.an || ['orb', {}], sd = d.sd || ['whoosh', 'thud'], st = MB_ANIM[c.style || an[0]] || MB_ANIM.orb;
  const ctx = {...c, o: {...(an[1] || {}), ...(c.o || {})}};
  if (MBA.reduce()){ mbSound(sd[0], c.t); mbSound(sd[1], c.t, 200); return {hit: 200, end: 400}; }
  let r; try { r = st(L, ctx) || {hit: 400, end: 700}; } catch(e){ r = {hit: 400, end: 700}; }
  mbSound(sd[0], c.t);
  if (r.beats && sd[1]) r.beats.forEach(ms => mbSound(sd[1], c.t, ms)); else mbSound(sd[1], c.t, r.hit);
  return r;
}
