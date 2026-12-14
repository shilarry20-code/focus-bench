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
   The learn levels in the plan run to 44 for the longer journey; until the journey is that long they are scaled down
   so the evolution at 16 lands on this game's evolution level (mbLearnLv). */

// fx: what a move does. Chances are 0..1. See act() in js/gmmon2.js for how each one works.
// an: its animation [style, options], sd: its sounds [on cast, on impact]
const MB_LIB = {
  // Fire
  'Ember snap':   {t: 'fire', k: 'quick', pw: 12, fx: {burnC: .1}, tip: '10% chance to burn', an: ['orb', {sz: .7}], sd: ['whoosh', 'crackle']},
  'Flare dash':   {t: 'fire', k: 'quick', pw: 14, fx: {prio: 1}, tip: 'Goes before other quick moves', an: ['lunge', {trail: 1}], sd: ['dash', 'crackle']},
  'Flame fang':   {t: 'fire', k: 'main', pw: 18, fx: {}, tip: 'A solid hit', an: ['bite', {}], sd: ['crackle', 'crunch']},
  'Ring of fire':    {t: 'fire', k: 'main', pw: 16, fx: {trap: 2}, tip: 'Traps them for 2 turns', an: ['spiral', {}], sd: ['roar', 'crackle']},
  'Blaze rush':   {t: 'fire', k: 'main', pw: 26, fx: {recoil: .1}, tip: 'You lose a tenth of the damage as recoil', an: ['lunge', {big: 1, trail: 1}], sd: ['dash', 'boom']},
  'Heat up':      {t: 'fire', k: 'util', fmt: 'match', fx: {atkUp: 2}, tip: 'Your next 2 attacks hit 50% harder', an: ['aura', {}], sd: ['rise', 'crackle']},
  'Smoke cloak':  {t: 'fire', k: 'util', fmt: 'spot', fx: {blind: 2}, tip: 'Their next 2 moves may miss', an: ['cloud', {col: '#6b6470'}], sd: ['hiss', null]},
  'Scorch':       {t: 'fire', k: 'util', fmt: 'order', fx: {burn: 3}, tip: 'Burns them for 3 turns', an: ['erupt', {n: 5}], sd: ['roar', 'crackle']},
  'Firestorm':      {t: 'fire', k: 'sp', pw: 32, fx: {burn: 3}, tip: 'Burns them for 3 turns', an: ['rain', {big: 1}], sd: ['roar', 'boom']},
  'Magma burst':     {t: 'fire', k: 'sp', pw: 38, fx: {hpPow: 1}, tip: 'Hits harder the more health you have left', an: ['erupt', {big: 1, n: 7}], sd: ['rumble', 'boom']},
  // Rock
  'Pebble toss':  {t: 'rock', k: 'quick', pw: 12, fx: {}, tip: 'A quick hit', an: ['orb', {sz: .7, arc: 1}], sd: ['swish', 'thud']},
  'Gravel spray': {t: 'rock', k: 'quick', pw: 6, fx: {hits: 2}, tip: 'Hits twice', an: ['volley', {n: 6, sz: .45}], sd: ['clatter', 'thud']},
  'Rubble punch':   {t: 'rock', k: 'main', pw: 18, fx: {defDown: 2}, tip: 'Lowers their defense for 2 turns', an: ['lunge', {}], sd: ['dash', 'crack']},
  'Boulder bash': {t: 'rock', k: 'main', pw: 22, fx: {stunC: .2}, tip: '20% chance to stun', an: ['orb', {sz: 1.6, arc: 1, spin: 1}], sd: ['rumble', 'boom']},
  'Jagged spire':   {t: 'rock', k: 'main', pw: 20, fx: {critOk: 1}, tip: 'A critical hit whenever you answer right', an: ['erupt', {n: 3, spike: 1}], sd: ['crack', 'thud']},
  'Stone wall':   {t: 'rock', k: 'util', fmt: 'order', fx: {guard: 2}, tip: 'Half damage from the next 2 hits', an: ['shield', {wall: 1}], sd: ['rumble', 'thud']},
  'Bedrock':      {t: 'rock', k: 'util', fmt: 'build', fx: {defUp: 1}, tip: 'Raises your defense for the rest of the battle', an: ['aura', {sink: 1}], sd: ['rumble', 'ring']},
  'Spike field':  {t: 'rock', k: 'util', fmt: 'match', fx: {spikes: 1}, tip: 'Whoever they send in next takes damage', an: ['scatter', {}], sd: ['clatter', null]},
  'Landslide':    {t: 'rock', k: 'sp', pw: 32, fx: {stun: 1}, tip: 'Stuns them', an: ['rain', {big: 1, rocks: 1}], sd: ['rumble', 'boom']},
  'Quake':        {t: 'rock', k: 'sp', pw: 36, fx: {pierce: 1}, tip: 'Breaks through guards and walls', an: ['quake', {}], sd: ['rumble', 'boom']},
  // Ice
  'Frost nip':    {t: 'ice', k: 'quick', pw: 12, fx: {chillC: .1}, tip: '10% chance to chill', an: ['bite', {small: 1}], sd: ['glint', 'crack']},
  'Icicle dart':    {t: 'ice', k: 'quick', pw: 14, fx: {prio: 1}, tip: 'Goes before other quick moves', an: ['orb', {sz: .8, fast: 1}], sd: ['swish', 'crack']},
  'Frost fang':     {t: 'ice', k: 'main', pw: 18, fx: {freezeC: .1}, tip: '10% chance to freeze', an: ['bite', {}], sd: ['glint', 'crunch']},
  'Hail barrage': {t: 'ice', k: 'main', pw: 8, fx: {hits: 3}, tip: 'Hits 3 times', an: ['volley', {n: 3}], sd: ['glint', 'crack']},
  'Glacier crash': {t: 'ice', k: 'main', pw: 28, fx: {last: 1}, tip: 'Always goes last', an: ['rain', {one: 1}], sd: ['howl', 'boom']},
  'Chill':        {t: 'ice', k: 'util', fmt: 'spot', fx: {chill: 2}, tip: 'Their next 2 moves may slip and miss', an: ['curse', {frost: 1}], sd: ['howl', 'glint']},
  'Frost armor':  {t: 'ice', k: 'util', fmt: 'match', fx: {guard: 2, farmor: 2}, tip: 'Half damage from the next 2 hits, and attackers get chilled', an: ['shield', {}], sd: ['glint', 'ring']},
  'Snowfall':     {t: 'ice', k: 'util', fmt: 'order', fx: {wx: 'snow'}, tip: 'Snow for 5 turns: Ice moves hit 20% harder', an: ['weather', {wx: 'snow'}], sd: ['howl', 'chime']},
  'Whiteout':     {t: 'ice', k: 'sp', pw: 32, fx: {freeze: 1}, tip: 'Freezes them: they lose their next turn', an: ['beam', {big: 1, gust: 1}], sd: ['howl', 'crack']},
  'Absolute zero': {t: 'ice', k: 'sp', pw: 36, fx: {zero: 1}, tip: 'Freezes for 2 turns if they were already chilled', an: ['freezeover', {}], sd: ['howl', 'crack']},
  // Leaf
  'Leaf flick':   {t: 'leaf', k: 'quick', pw: 12, fx: {}, tip: 'A quick hit', an: ['orb', {sz: .7, spin: 1}], sd: ['swish', 'rustle']},
  'Seed spray':   {t: 'leaf', k: 'quick', pw: 6, fx: {hits: 2}, tip: 'Hits twice', an: ['volley', {n: 5, sz: .4}], sd: ['pluck', 'pop']},
  'Vine lash':    {t: 'leaf', k: 'main', pw: 18, fx: {}, tip: 'A solid hit', an: ['whip', {}], sd: ['swish', 'crack']},
  'Leech vine':   {t: 'leaf', k: 'main', pw: 16, fx: {drain: 1}, tip: 'Heals you by half the damage', an: ['drain', {}], sd: ['rustle', 'shimmer']},
  'Log slam':  {t: 'leaf', k: 'main', pw: 26, fx: {recoil: .1}, tip: 'You lose a tenth of the damage as recoil', an: ['lunge', {big: 1}], sd: ['dash', 'thud']},
  'Regrow':       {t: 'leaf', k: 'util', fmt: 'match', fx: {heal: .35}, tip: 'Heals 35% of your health', an: ['heal', {}], sd: ['shimmer', null]},
  'Sleep spores': {t: 'leaf', k: 'util', fmt: 'spot', fx: {sleep: 2}, tip: 'Puts them to sleep until they are hit or 2 turns pass', an: ['cloud', {col: '#c9a0e8', spores: 1}], sd: ['whisper', null]},
  'Root down':    {t: 'leaf', k: 'util', fmt: 'order', fx: {root: 1}, tip: 'Heals 8% every turn, but you can’t switch', an: ['roots', {}], sd: ['rustle', 'shimmer']},
  'Sun ray':   {t: 'leaf', k: 'sp', pw: 32, fx: {drain: 1}, tip: 'Heals you by half the damage', an: ['beam', {big: 1, sun: 1}], sd: ['rise', 'boom']},
  'Overgrowth':   {t: 'leaf', k: 'sp', pw: 38, fx: {team: .2}, tip: 'Also heals your whole team 20%', an: ['erupt', {big: 1, n: 6, vines: 1}], sd: ['rustle', 'shimmer']},
  // Spark
  'Static zap':   {t: 'spark', k: 'quick', pw: 12, fx: {stunC: .1}, tip: '10% chance to stun', an: ['bolt', {small: 1}], sd: ['zap', null]},
  'Volt dash':    {t: 'spark', k: 'quick', pw: 14, fx: {prio: 1}, tip: 'Goes before other quick moves', an: ['lunge', {trail: 1, zig: 1}], sd: ['zap', 'pop']},
  'Charge bolt':  {t: 'spark', k: 'main', pw: 18, fx: {}, tip: 'A solid hit', an: ['bolt', {}], sd: ['zap', 'crack']},
  'Arc lash':     {t: 'spark', k: 'main', pw: 18, fx: {ramp: 6}, tip: 'Gains 6 power each time you use it in a row', an: ['beam', {arc: 1}], sd: ['buzz', 'zap']},
  'Power surge':  {t: 'spark', k: 'main', pw: 26, fx: {recoil: .1}, tip: 'You lose a tenth of the damage as recoil', an: ['lunge', {big: 1, zig: 1, trail: 1}], sd: ['buzz', 'boom']},
  'Overcharge':   {t: 'spark', k: 'util', fmt: 'build', fx: {focus: 2}, tip: 'Fills your Focus meter by 2', an: ['aura', {sparks: 1}], sd: ['buzz', 'rise']},
  'Magnetize':    {t: 'spark', k: 'util', fmt: 'spot', fx: {magnet: 2}, tip: 'Breaks their guards, and they can’t put up new ones for 2 turns', an: ['curse', {rings: 1}], sd: ['buzz', 'ring']},
  'Static field': {t: 'spark', k: 'util', fmt: 'match', fx: {sfield: 3}, tip: 'For 3 turns, strikes against you may stun the attacker', an: ['shield', {sparks: 1}], sd: ['buzz', 'zap']},
  'Thunderstorm': {t: 'spark', k: 'sp', pw: 32, fx: {stun: 1}, tip: 'Stuns them', an: ['bolt', {big: 1, n: 4}], sd: ['rumble', 'zap']},
  'Megavolt':     {t: 'spark', k: 'sp', pw: 38, fx: {}, tip: 'The biggest Spark hit', an: ['beam', {big: 1, arc: 1}], sd: ['buzz', 'boom']},
  // Wind
  'Flutter':         {t: 'wind', k: 'quick', pw: 12, fx: {}, tip: 'A quick hit', an: ['wave', {gust: 1}], sd: ['whoosh', null]},
  'Aerial dart':  {t: 'wind', k: 'quick', pw: 14, fx: {prio: 1}, tip: 'Goes before other quick moves', an: ['lunge', {fly: 1}], sd: ['dash', 'swish']},
  'Wind blade':    {t: 'wind', k: 'main', pw: 18, fx: {hiCrit: 1}, tip: 'High chance of a critical hit', an: ['slash', {n: 2}], sd: ['swish', 'swish']},
  'Dust devil':      {t: 'wind', k: 'main', pw: 16, fx: {blow: 1}, tip: 'Blows them out: they must switch', an: ['spiral', {tall: 1}], sd: ['howl', null]},
  'Gale strike':  {t: 'wind', k: 'main', pw: 26, fx: {}, tip: 'A heavy hit', an: ['slash', {n: 1, big: 1}], sd: ['dash', 'boom']},
  'Slipstream':   {t: 'wind', k: 'util', fmt: 'spot', fx: {tail: 2}, tip: 'Your next 2 right answers are critical hits', an: ['aura', {streaks: 1}], sd: ['whoosh', 'chime']},
  'Updraft':      {t: 'wind', k: 'util', fmt: 'match', fx: {first: 3}, tip: 'You move first for 3 turns', an: ['aura', {lift: 1}], sd: ['rise', 'whoosh']},
  'Clear skies':  {t: 'wind', k: 'util', fmt: 'order', fx: {clear: 1}, tip: 'Wipes every status and boost on both sides', an: ['flash', {}], sd: ['whoosh', 'chime']},
  'Tornado':      {t: 'wind', k: 'sp', pw: 32, fx: {pierce: 1}, tip: 'Breaks through guards and walls', an: ['spiral', {big: 1, tall: 1}], sd: ['howl', 'boom']},
  'Cyclone':      {t: 'wind', k: 'sp', pw: 34, fx: {blow: 1}, tip: 'Blows them out and hits whoever comes in', an: ['wave', {big: 1, gust: 1}], sd: ['howl', 'boom']},
  // Water
  'Splash jab':   {t: 'water', k: 'quick', pw: 12, fx: {}, tip: 'A quick hit', an: ['orb', {sz: .75, arc: 1}], sd: ['swish', 'splash']},
  'Bubble burst': {t: 'water', k: 'quick', pw: 10, fx: {soakC: .2}, tip: '20% chance to soak', an: ['volley', {n: 5, sz: .5, bubbles: 1}], sd: ['pop', 'pop']},
  'Water jet':    {t: 'water', k: 'main', pw: 18, fx: {}, tip: 'A solid hit', an: ['beam', {}], sd: ['gush', 'splash']},
  'Riptide':    {t: 'water', k: 'main', pw: 16, fx: {trap: 2}, tip: 'Traps them for 2 turns', an: ['spiral', {flat: 1}], sd: ['gush', null]},
  'Aqua crush':   {t: 'water', k: 'main', pw: 24, fx: {defDown: 2}, tip: 'Lowers their defense for 2 turns', an: ['rain', {one: 1}], sd: ['gush', 'boom']},
  'Drench':         {t: 'water', k: 'util', fmt: 'order', fx: {soak: 2}, tip: 'Their attacks are a third weaker for 2 turns', an: ['rain', {soft: 1}], sd: ['splash', null]},
  'Rainfall':     {t: 'water', k: 'util', fmt: 'match', fx: {wx: 'rain'}, tip: 'Rain for 5 turns: Water moves hit 20% harder', an: ['weather', {wx: 'rain'}], sd: ['gush', 'splash']},
  'Mist veil':    {t: 'water', k: 'util', fmt: 'spot', fx: {mist: 3}, tip: 'Statuses can’t touch your team for 3 turns', an: ['cloud', {col: '#d8f0ff', self: 1}], sd: ['whisper', 'chime']},
  'Tidal wave':   {t: 'water', k: 'sp', pw: 38, fx: {}, tip: 'The biggest Water hit', an: ['wave', {big: 1}], sd: ['gush', 'boom']},
  'Maelstrom':    {t: 'water', k: 'sp', pw: 30, fx: {trap: 3, trapD: .06}, tip: 'Traps them and drains 6% a turn for 3 turns', an: ['spiral', {big: 1, flat: 1}], sd: ['gush', 'rumble']},
  // Shadow
  'Shade swipe':  {t: 'shadow', k: 'quick', pw: 12, fx: {}, tip: 'A quick hit', an: ['slash', {n: 1, small: 1}], sd: ['swish', null]},
  'Sneak attack': {t: 'shadow', k: 'quick', pw: 14, fx: {prio: 1}, tip: 'Goes before other quick moves', an: ['blink', {}], sd: ['whisper', 'swish']},
  'Night bite':   {t: 'shadow', k: 'main', pw: 18, fx: {stunC: .1}, tip: '10% chance to stun', an: ['bite', {}], sd: ['drone', 'crunch']},
  'Night claws':  {t: 'shadow', k: 'main', pw: 22, fx: {hiCrit: 1}, tip: 'High chance of a critical hit', an: ['slash', {n: 3}], sd: ['swish', 'swish']},
  'Dread wave':   {t: 'shadow', k: 'main', pw: 26, fx: {}, tip: 'A heavy hit', an: ['wave', {ring: 1}], sd: ['drone', 'boom']},
  'Jinx':          {t: 'shadow', k: 'util', fmt: 'build', fx: {curse: 3}, tip: 'They lose 7% health every turn for 3 turns', an: ['curse', {}], sd: ['whisper', 'drone']},
  'Mirror trick':      {t: 'shadow', k: 'util', fmt: 'spot', fx: {copy: 1}, tip: 'Uses the last move they used, as yours', an: ['aura', {mirror: 1}], sd: ['whisper', 'ring']},
  'Dread gaze':   {t: 'shadow', k: 'util', fmt: 'match', fx: {gaze: 2}, tip: 'They can’t use techniques for 2 turns', an: ['gaze', {}], sd: ['drone', null]},
  'Eclipse':      {t: 'shadow', k: 'sp', pw: 32, fx: {drain: 1}, tip: 'Heals you by half the damage', an: ['eclipse', {}], sd: ['drone', 'boom']},
  'Night terror':    {t: 'shadow', k: 'sp', pw: 34, fx: {night: 1}, tip: 'Double damage if they are asleep, stunned or jinxed', an: ['curse', {big: 1, eyes: 1}], sd: ['drone', 'boom']},
  // signature moves (★), one per line
  'Wildfire fang':   {t: 'fire', k: 'main', pw: 26, sig: 1, fx: {burn: 3, onBurn: 1.5}, tip: 'Burns them, and hits 50% harder if they are already burning', an: ['bite', {big: 1, fire: 1}], sd: ['roar', 'crunch']},
  'Landmass':        {t: 'rock', k: 'main', pw: 24, sig: 1, fx: {defPow: 1}, tip: 'Hits harder the higher your defense is', an: ['quake', {lift: 1}], sd: ['rumble', 'boom']},
  'Frostbite pounce': {t: 'ice', k: 'quick', pw: 18, sig: 1, fx: {prio: 1, chill: 2}, tip: 'Goes before other quick moves and chills them', an: ['lunge', {fly: 1, trail: 1}], sd: ['glint', 'crack']},
  'Old growth':      {t: 'leaf', k: 'sp', pw: 28, sig: 1, fx: {team: .3, root: 1}, tip: 'Heals your whole team 30% and roots you in place', an: ['erupt', {big: 1, n: 5, tree: 1}], sd: ['rustle', 'shimmer']},
  'Quill storm':     {t: 'spark', k: 'main', pw: 8, sig: 1, fx: {hits: 3, stunEach: .15}, tip: 'Hits 3 times, and each hit may stun', an: ['volley', {n: 3, quills: 1}], sd: ['zap', 'zap']},
  'Storm dive':      {t: 'wind', k: 'main', pw: 28, sig: 1, fx: {tailFirst: 1}, tip: 'Goes first if you have Slipstream', an: ['dive', {}], sd: ['howl', 'boom']},
  'Tidal coil':      {t: 'water', k: 'main', pw: 26, sig: 1, fx: {trap: 3, coil: .1}, tip: 'Traps them, and heals you 10% each turn they stay trapped', an: ['spiral', {flat: 1, coil: 1}], sd: ['gush', 'crunch']},
  'Moonlit ambush':  {t: 'shadow', k: 'quick', pw: 18, sig: 1, fx: {prio: 1, dark: 1}, tip: 'Goes before other quick moves; a critical hit under the dark skies of Ember Volcano and Storm Peak', an: ['blink', {moon: 1}], sd: ['whisper', 'crunch']},
};
// mind moves: three per type, each using your answers its own way (the battle runs them: elMove in js/gmmon2.js)
const MB_EL = {
  fire:   {n: 'Smolder', pw: 0, ask: 'Up to 3 in a row', tip: 'Each right answer in a row puts a burn stack on them (up to 3). Each stack burns 4% of their health every turn for 3 turns', an: ['motes', {}], sd: ['crackle', 'roar']},
  rock:   {n: 'Bulwark', pw: 0, ask: 'Up to 3 in a row', tip: 'Each right answer in a row adds a stone layer, and each layer halves one hit you take', an: ['shield', {wall: 1, layers: 1}], sd: ['thud', 'ring']},
  ice:    {n: 'Flash freeze', pw: 14, ask: 'Build it, fast', tip: 'Answer fast enough for a critical hit and they freeze for 2 turns; right but slower, 1 turn', an: ['freezeover', {fast: 1}], sd: ['glint', 'crack']},
  leaf:   {n: 'Seedbed', pw: 0, ask: 'Pick one', tip: 'Plants seeds: for 5 turns, every right answer you give heals you 6%', an: ['seeds', {}], sd: ['pluck', 'shimmer']},
  spark:  {n: 'Static bank', pw: 0, ask: 'True or false', tip: 'Opens a bank: every right answer on your later moves adds 8 power (up to 48). Use it again to let it all out in one hit; a miss lets out half', an: ['bank', {}], sd: ['buzz', 'boom']},
  wind:   {n: 'Second wind', pw: 16, ask: 'True or false', tip: 'A right answer gives you another turn right away (up to 2), and those turns ask a harder way', an: ['lunge', {fly: 1, trail: 1, twice: 1}], sd: ['whoosh', 'swish']},
  water:  {n: 'Undertow', pw: 0, ask: '3 questions', tip: 'Always asks 3, and a miss doesn’t stop it: 12 power for each right answer. All 3 right also washes away their boosts and shields', an: ['wave', {pull: 1}], sd: ['gush', 'splash']},
  shadow: {n: 'Soul siphon', pw: 0, ask: 'Pick one', tip: 'Spends your whole streak: 8 power for each right answer in it (up to 40), and heals you half the damage', an: ['drain', {big: 1}], sd: ['drone', 'shimmer']},
};
MB_TYPES.forEach(t => { const e = MB_EL[t]; MB_LIB[e.n] = {t, k: 'el', pw: e.pw, fx: {}, tip: e.tip, an: e.an, sd: e.sd, el: t, ask: e.ask}; });
// two more mind moves for each type, each using your answers another way (el is the battle's key for the rule)
const MB_EL2 = [
  ['fire', 'flash', 'Flashpoint', 0, 'You choose how', 'Before the question, you choose how to answer it: true or false for 15 power, pick one for 25, or build it for 40', ['burst', {}], ['crackle', 'boom']],
  ['fire', 'backdraft', 'Backdraft', 0, 'Pick one', '8 power for every question you have missed this battle (up to 40). Using it clears the count', ['wave', {big: 1}], ['roar', 'boom']],
  ['rock', 'landfall', 'Landfall', 0, 'Keep going or throw', 'Keep answering: each right answer adds 10 power (up to 50). Throw it whenever you like; a miss drops it all', ['rain', {big: 1, rocks: 1}], ['rumble', 'boom']],
  ['rock', 'mosaic', 'Mosaic', 36, 'Match or put in order', 'A match or put-in-order question: every part you get right adds power, up to 36', ['volley', {n: 5, sz: .5}], ['clatter', 'crunch']],
  ['ice', 'refreeze', 'Refreeze', 30, 'A question you missed', 'Asks again a question you missed this battle: right hits for 30 and chills them. With nothing missed, a new question for 18', ['freezeover', {}], ['glint', 'crack']],
  ['ice', 'hoard', 'Icicle hoard', 0, 'Pick one', '3 power for every right answer you have given this battle (up to 45)', ['volley', {n: 6, sz: .45}], ['chime', 'crack']],
  ['leaf', 'bloom', 'Bloom', 0, 'Pick one', 'Heals you by how well you have answered this battle: 90% right heals 45% of your health', ['heal', {}], ['rustle', 'shimmer']],
  ['leaf', 'twin', 'Twin bloom', 20, '2 questions', 'The first question heals you 15% if right, the second hits for 20 if right. Both right makes both 50% stronger', ['erupt', {n: 5}], ['pluck', 'shimmer']],
  ['spark', 'rush', 'Lightning round', 0, 'True or false, fast', 'As many true-or-false questions as you can answer in 10 seconds: 6 power for each right one. A miss ends it', ['volley', {n: 5, sz: .4}], ['zap', 'zap']],
  ['spark', 'cling', 'Static cling', 0, 'True or false', 'For 3 turns, every right answer you give on any move zaps them for 5% of their health', ['aura', {}], ['buzz', 'zap']],
  ['wind', 'forecast', 'Forecast', 0, 'True or false', 'Answer right and, for 3 turns, you see their next move before you choose yours', ['aura', {}], ['chime', 'whoosh']],
  ['wind', 'vane', 'Weathervane', 22, 'Say how sure you are', 'Say how sure you are first. Sure and right hits twice as hard; sure and wrong, the hit comes back at you; not sure is normal power', ['spiral', {tall: 1}], ['howl', 'boom']],
  ['water', 'ebb', 'Ebb and flow', 30, 'Pick one', 'After a missed answer it hits for 30; after a right answer it heals you 25% instead', ['wave', {}], ['gush', 'splash']],
  ['water', 'spring', 'Wellspring', 0, 'Pick one', 'Answer right to store a spring: your next wrong answer on any move still lands at full power', ['shield', {}], ['splash', 'chime']],
  ['shadow', 'wager', 'Dark wager', 36, '2 questions', 'Two questions: both right hits for 36. One miss and it does nothing', ['eclipse', {}], ['drone', 'boom']],
  ['shadow', 'dread', 'Creeping dread', 0, 'Pick one', 'Hurts them every turn while your streak lasts: 4%, then 8%, then 16%. Your first miss ends it', ['curse', {rings: 1}], ['whisper', 'drone']],
];
MB_EL2.forEach(([t, el, n, pw, ask, tip, an, sd]) => { MB_LIB[n] = {t, k: 'el', pw, fx: {}, tip, an, sd, el, ask}; });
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
// a plan level in this game: 16 (the first evolution) lands on MB_EVO
const mbLearnLv = L => Math.max(1, Math.round(L * MB_EVO / 16));
const mbLearnset = sp => (MB_LEARN[sp] || []).map(([L, n]) => [mbLearnLv(L), n]);
// what a monster knows at its level when nobody has chosen (wild monsters, rivals, saves from before moves could be
// learned): a mix, newest first: a quick move, two strikes, a technique, and its special or mind move, then any others
function mbDefaultMoves(sp, lv){
  const all = mbLearnset(sp).filter(([l]) => l <= lv).map(x => x[1]).reverse(), out = [];
  const take = (test, n) => all.filter(x => !out.includes(x) && test(MB_LIB[x])).slice(0, n).forEach(x => out.push(x));
  take(d => d.k === 'quick', 1); take(d => d.k === 'main', 2); take(d => d.k === 'util', 1); take(d => d.k === 'sp' || d.k === 'el', 1); take(() => true, MB_SLOTS - out.length);
  return all.filter(x => out.includes(x)).reverse();
}
// every move it has learned by its level (it fights with up to 5 of them)
const mbCanKnow = m => mbLearnset(m.sp).filter(([l]) => l <= m.lv).map(x => x[1]);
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
const MB_PITCH = {fire: 1, rock: .7, ice: 1.5, leaf: 1.15, spark: 1.3, wind: 1.1, water: .9, shadow: .6};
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
  spark: ['#d99a00', '#ffe14d', '#fffbe0'], wind: ['#7b96d6', '#cfdcf6', '#ffffff'], water: ['#1f6fd0', '#5ab4ff', '#d8f0ff'], shadow: ['#2a1a48', '#7b52c4', '#ffe27a']};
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
    shadow: `<circle r="${12 * s}" fill="${o}"/><circle r="${8 * s}" fill="${f}" opacity=".85"/><circle r="${3 * s}" fill="${P[2]}"/>`,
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
  bite(L, c){ const {b, t, o} = c, P = MB_PAL[t], s = o.big ? 1.4 : o.small ? .8 : 1.1, jaw = d => `<path d="M-60 ${d * 6} Q0 ${d * 60} 60 ${d * 6} L48 ${d * 18} L36 ${d * 4} L24 ${d * 22} L12 ${d * 6} L0 ${d * 24} L-12 ${d * 6} L-24 ${d * 22} L-36 ${d * 4} L-48 ${d * 18}Z" fill="${o.fire ? P[1] : '#fff'}" stroke="${P[0]}" stroke-width="4"/>`;
    const top = MBA.add(L, `<g transform="translate(${b[0]} ${b[1]}) scale(${s})"><g>${jaw(-1)}</g></g>`), bot = MBA.add(L, `<g transform="translate(${b[0]} ${b[1]}) scale(${s})"><g>${jaw(1)}</g></g>`);
    MBA.go(top.firstElementChild.firstElementChild, [{transform: 'translate(0px,-70px)', opacity: 0}, {transform: 'translate(0px,-60px)', opacity: 1, offset: .4}, {transform: 'translate(0px,-4px)', opacity: 1, offset: .7}, {transform: 'translate(0px,-4px)', opacity: 0}], 520, {keep: 1});
    MBA.go(bot.firstElementChild.firstElementChild, [{transform: 'translate(0px,70px)', opacity: 0}, {transform: 'translate(0px,60px)', opacity: 1, offset: .4}, {transform: 'translate(0px,4px)', opacity: 1, offset: .7}, {transform: 'translate(0px,4px)', opacity: 0}], 520, {keep: 1});
    setTimeout(() => { top.remove(); bot.remove(); }, 560);
    if (o.fire) MB_ANIM.burst(L, {...c, o: {n: 8}}, 360);
    return {hit: 360, end: 600}; },
  lunge(L, c){ const {a, b, t, o, self, dir} = c, dx = (b[0] - a[0]) * .62, dy = (b[1] - a[1]) * .62, P = MB_PAL[t];
    if (self && self.animate){ const k = [{transform: 'translate(0px,0px)'}, {transform: `translate(${-dir * 26}px,6px)`, offset: .25}, {transform: `translate(${dx}px,${dy - (o.fly ? 60 : 0)}px)`, offset: .55}, {transform: `translate(${dx * .9}px,${dy}px)`, offset: .65}, {transform: 'translate(0px,0px)'}];
      self.animate(k, {duration: o.twice ? 1000 : 720, easing: 'ease-in-out'}); if (o.twice) setTimeout(() => self.animate(k, {duration: 520, easing: 'ease-in-out'}), 520); }
    if (o.trail) for (let i = 0; i < 8; i++){ const s = MBA.add(L, o.zig ? `<path d="M-8 -10 L4 -2 L-2 0 L8 10" stroke="${P[1]}" stroke-width="5" fill="none"/>` : mbBit(t, .8, i % 2 ? P[1] : P[2]));
      const f = .15 + i * .06; MBA.go(s, [{transform: MBA.T(a[0] + dx * f, a[1] + dy * f - (o.fly ? 40 : 0), 0, 1), opacity: .9}, {transform: MBA.T(a[0] + dx * f - dir * 30, a[1] + dy * f + 20, 90, .3), opacity: 0}], 420, {delay: 140 + i * 30}); }
    MB_ANIM.burst(L, {...c, o: {n: o.big ? 12 : 7, big: o.big}}, 400);
    return {hit: 400, end: o.twice ? 1060 : 760}; },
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
