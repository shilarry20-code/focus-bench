/* ---------- Monster battle, part 1: the monsters, their moves and the world ----------
   A monster-collecting journey (see js/gmmon2.js for the game). Eight types, each strong against two and weak against
   two. The first eight lines are here; the rest of the roster and the legendaries are in js/gmmonsp.js, and every
   drawing is in js/gmmonart.js. A line has one, two or three forms (m.evo is the form: 0, 1 or 2), and some gain a
   second type. Every monster is drawn facing left (toward your side); yours is mirrored. */

const MB_TYPES = ['fire', 'rock', 'ice', 'leaf', 'spark', 'wind', 'water', 'shadow'];
const MB_TN = {fire: 'Fire', rock: 'Rock', ice: 'Ice', leaf: 'Leaf', spark: 'Spark', wind: 'Wind', water: 'Water', shadow: 'Shadow', common: 'Common'};
const MB_TC = {fire: '#f0652f', rock: '#9a7f62', ice: '#4fc3e8', leaf: '#4caf3f', spark: '#e8b414', wind: '#8aa6e0', water: '#2f86e0', shadow: '#7b52c4', common: '#9a8f82'};
// each type is strong against two others (and so weak against the two that are strong against it)
const MB_STRONG = {fire: ['ice', 'leaf'], rock: ['leaf', 'spark'], ice: ['spark', 'wind'], leaf: ['wind', 'water'], spark: ['water', 'shadow'], wind: ['shadow', 'fire'], water: ['fire', 'rock'], shadow: ['rock', 'ice']};
// common moves (no element) hit every type for normal damage
const mbEff = (a, d) => !MB_STRONG[a] || !MB_STRONG[d] ? 1 : MB_STRONG[a].includes(d) ? 1.5 : MB_STRONG[d].includes(a) ? .67 : 1;
const mbWeakTo = t => MB_TYPES.filter(o => MB_STRONG[o].includes(t));
// a monster's types in its current form: some lines gain a second type (t2 holds it per form)
const mbTypes = m => { const s = MB_SP[m.sp], t2 = s.t2 && s.t2[Math.min(m.evo || 0, s.t2.length - 1)]; return t2 && t2 !== s.type ? [s.type, t2] : [s.type]; };
// how well an attack of type a lands on a monster: both of its types count
const mbEffOn = (a, m) => mbTypes(m).reduce((x, d) => x * mbEff(a, d), 1);
// the best any of x's own types does against y (for hints about matchups)
const mbBestEff = (x, y) => Math.max(...mbTypes(x).map(t => mbEffOn(t, y)));

// species: base stats grow with level (see mbStats)
const MB_SP = {
  ember:  {type: 'fire',   n: ['Emberpup', 'Blazehound', 'Infernolf'], evo: [16, 32], hp: 44, atk: 13, def: 9,  spd: 12, about: 'A pup with a flame for a tail. It wags harder when it’s winning.', trait: 'hot'},
  pebble: {type: 'rock',   n: ['Pebblit', 'Cragling', 'Bouldron'], evo: [16, 32], hp: 54, atk: 11, def: 14, spd: 6,  about: 'Slow, sturdy and very hard to knock over.', trait: 'sturdy'},
  frost:  {type: 'ice',    n: ['Frostkit', 'Glacilynx'], evo: [20], hp: 42, atk: 12, def: 10, spd: 13, about: 'Leaves a trail of frost wherever it naps.', trait: 'cool'},
  sprout: {type: 'leaf',   n: ['Sproutle', 'Thornbloom', 'Elderoak'], evo: [16, 32], hp: 48, atk: 11, def: 11, spd: 9,  about: 'Grows a little every time it’s in the sun.', trait: 'photo'},
  zap:    {type: 'spark',  n: ['Zaphog', 'Thunderhog'], evo: [20], hp: 40, atk: 14, def: 8,  spd: 14, about: 'Its quills crackle when it’s excited, which is often.', trait: 'clock'},
  puff:   {type: 'wind',   n: ['Puffwing', 'Gustling', 'Galehawk'], evo: [16, 32], hp: 42, atk: 12, def: 9,  spd: 15, about: 'Floats more than it flies, until it evolves.', trait: 'tail'},
  splash: {type: 'water',  n: ['Splashlotl', 'Waverlotl', 'Tidewyrm'], evo: [16, 32], hp: 48, atk: 12, def: 11, spd: 10, about: 'Always smiling, even in a storm.', trait: 'adapt'},
  shade:  {type: 'shadow', n: ['Shadekit', 'Umbracat'], evo: [20], hp: 44, atk: 13, def: 10, spd: 12, about: 'Only its eyes show at night.', trait: 'mind'},
};
const MB_SPS = Object.keys(MB_SP);   // every line you can meet (js/gmmonsp.js adds the rest; legendaries are in MB_LEG)
const MB_LEG = [];
// a rare line: one that never evolves (legendaries aside). Rare ones turn up less often and take more shakes to catch
const mbRare = sp => !!MB_SP[sp] && (MB_SP[sp].n || []).length === 1 && !MB_LEG.includes(sp);
// natures: each raises one stat 10% and lowers another (the four where they match change nothing)
const MB_NATN = {max: 'Health', atk: 'Attack', def: 'Defense', spd: 'Speed'};
const MB_NAT = {
  balanced: ['max', 'max'], easygoing: ['max', 'atk'], cheerful: ['max', 'def'], sleepy: ['max', 'spd'],
  fiery: ['atk', 'max'], steady: ['atk', 'atk'], reckless: ['atk', 'def'], stubborn: ['atk', 'spd'],
  stoic: ['def', 'max'], peaceful: ['def', 'atk'], even: ['def', 'def'], patient: ['def', 'spd'],
  restless: ['spd', 'max'], skittish: ['spd', 'atk'], daring: ['spd', 'def'], curious: ['spd', 'spd'],
};
const MB_NATS = Object.keys(MB_NAT);
const mbNatName = k => k[0].toUpperCase() + k.slice(1);
const mbNatLine = k => { const n = MB_NAT[k]; return !n ? '' : n[0] === n[1] ? 'no stat changes' : `${MB_NATN[n[0]]} up, ${MB_NATN[n[1]]} down`; };
// traits: one built-in ability per line, always on (only your own monsters use them)
const MB_TRAITS = {
  hot:     {n: 'Hot streak', el: 'fire', tip: 'Its streak bonus grows 10% per right answer in a row instead of 5%, up to the usual cap'},
  rekindle:{n: 'Rekindle', el: 'fire', tip: 'After a wrong answer, its next right answer hits 20% harder'},
  sturdy:  {n: 'Sturdy', el: 'rock', tip: 'Once a battle, a hit that would knock it out from full health leaves it at 1 HP'},
  skull:   {n: 'Thick skull', el: 'rock', tip: 'Critical hits against it do normal damage'},
  cool:    {n: 'Cool head', el: 'ice', tip: 'Its questions give you 3 more seconds to count as fast'},
  bite:    {n: 'Frostbite', el: 'ice', tip: 'A fast right answer has a 1 in 4 chance to chill the other monster'},
  photo:   {n: 'Photosynthesis', el: 'leaf', tip: 'Each right answer heals it 4% of its health'},
  roots:   {n: 'Deep roots', el: 'leaf', tip: 'Burns, chills, jinxes and traps on it wear off 1 turn sooner'},
  clock:   {n: 'Overclock', el: 'spark', tip: 'Its first attack that lands in each battle is a critical hit'},
  static:  {n: 'Static', el: 'spark', tip: 'When the other monster hits it, that monster’s next attack is more likely to miss'},
  tail:    {n: 'Tailwind', el: 'wind', tip: 'It moves first on the first turn of a battle, and its quick moves hit one extra time'},
  feet:    {n: 'Light feet', el: 'wind', tip: 'Attacks against it miss 10% more often'},
  adapt:   {n: 'Adaptable', el: 'water', tip: 'A right answer asked a different way from the last question adds 10% power'},
  calm:    {n: 'Calm waters', el: 'water', tip: 'Each wrong answer heals it 3%, so a miss isn’t a total loss'},
  mind:    {n: 'Mind game', el: 'shadow', tip: 'When the other monster misses, it takes 5% of its own health in damage'},
  sneak:   {n: 'Shadow sneak', el: 'shadow', tip: 'Its moves hit 20% harder against a monster at full health'},
};
const MB_EVO = 16;  // the first evolution of a three-form line (each line's own levels are in its evo list)
// the form a line takes at a level, and the level of its next evolution (null if none)
const mbStageAt = (sp, lv) => (MB_SP[sp].evo || []).filter(l => lv >= l).length;
const mbNextEvo = m => { const e = MB_SP[m.sp].evo || []; return e[m.evo || 0] == null ? null : e[m.evo || 0]; };

// moves live in js/gmmonmv.js: every type's library, each line's signature move, the mind moves and who learns what
const MB_FMTN = {tf: 'True or false', pick: 'Pick one', match: 'Match', order: 'Put in order', spot: 'Spot the wrong one', build: 'Build it'};

// items: in the shop and in your bag. kind: bag (used from the bag, in battle it takes your turn), q (used on the question
// screen during a one-question move; doesn't take the turn), held (given to one monster on the Team screen), train (used on
// the trail). reg: the first region whose shop sells it. Held items are sold two or three at a time, a fresh pick each visit.
const MB_ITEMS = {
  potion:   {n: 'Potion', tip: 'Heals 40% of one monster’s health', price: 30, kind: 'bag', reg: 0},
  super:    {n: 'Super potion', tip: 'Heals one monster fully', price: 70, kind: 'bag', reg: 1},
  revive:   {n: 'Revive', tip: 'Brings back a knocked-out monster at half health', price: 80, kind: 'bag', reg: 0},
  focus:    {n: 'Focus drink', tip: 'Fills the Focus meter, so your special is ready', price: 50, kind: 'bag', reg: 1},
  charm:    {n: 'Capture orb', tip: 'Throw it at a wild monster, then answer: each right answer is a shake, and enough shakes catch it. A healthy monster often breaks out, so weaken it first', price: 35, kind: 'bag', reg: 0},
  silver:   {n: 'Silver orb', tip: 'A capture orb that is half again as likely to hold', price: 75, kind: 'bag', reg: 1},
  tonic:    {n: 'Cure-all tonic', tip: 'Clears every status from one monster in battle: burns, jinxes, sleep, traps, chills and the rest', price: 35, kind: 'bag', reg: 0},
  review:   {n: 'Review card', tip: 'Your next strike asks a question you got wrong earlier in the journey. Get it right and that strike is 50% stronger', price: 45, kind: 'bag', reg: 1},
  tea:      {n: 'Calm tea', tip: 'For your next 2 answers, a wrong one won’t break your streak', price: 55, kind: 'bag', reg: 2},
  gold:     {n: 'Gold orb', tip: 'A capture orb that is twice as likely to hold, and holds through one wrong answer', price: 140, kind: 'bag', reg: 3},
  dust:     {n: 'Puzzle dust', tip: 'The other side’s next answer is twice as likely to be wrong', price: 55, kind: 'bag', reg: 2},
  recall:   {n: 'Recall deck', tip: 'Uses your turn for 3 quick true-or-false questions: each right one heals 10% and adds to your streak', price: 65, kind: 'bag', reg: 2},
  glass:    {n: 'Narrowing glass', tip: 'On a question: crosses out half the wrong choices (not for true-or-false or numbers). The move does 25% less', price: 40, kind: 'q', reg: 0},
  second:   {n: 'Second look', tip: 'On a question: if you get it wrong, one more try with a new question. The miss doesn’t break your streak', price: 50, kind: 'q', reg: 0},
  hourglass:{n: 'Steady hourglass', tip: 'On a question: a right answer counts as fast, so it’s a critical hit', price: 60, kind: 'q', reg: 1},
  swap:     {n: 'Swap token', tip: 'On a question: trade it for an easier way of asking', price: 35, kind: 'q', reg: 1},
  crest:    {n: 'Element crest', tip: 'Held: moves of the holder’s own type hit 15% harder', price: 120, kind: 'held', reg: 1},
  band:     {n: 'Streak band', tip: 'Held: your streak bonus goes up to 35% (7 in a row) instead of 25%', price: 140, kind: 'held', reg: 1},
  scarf:    {n: 'Soft scarf', tip: 'Held: the first wrong answer each battle on an attack still lands, at half power', price: 130, kind: 'held', reg: 1},
  mix:      {n: 'Trail mix', tip: 'Held: heals 5% at the end of every turn', price: 110, kind: 'held', reg: 1},
  lens:     {n: 'Focus lens', tip: 'Held: if it leads, the battle starts with 1 Focus', price: 100, kind: 'held', reg: 1},
  hide:     {n: 'Thick hide', tip: 'Held: takes 20% less damage from attacks that are strong against it', price: 120, kind: 'held', reg: 1},
  coin:     {n: 'Lucky coin', tip: 'Held: battles it fights in give 40% more coins', price: 90, kind: 'held', reg: 1},
  glasses:  {n: 'Study glasses', tip: 'Held: gains 25% more XP', price: 90, kind: 'held', reg: 1},
  journal:  {n: 'Mistake journal', tip: 'Held: each wrong answer makes your next right one 10% stronger, up to 30%', price: 120, kind: 'held', reg: 1},
  pin:      {n: 'Scholar’s pin', tip: 'Held: a fast right answer adds 1 Focus', price: 130, kind: 'held', reg: 1},
  badge:    {n: 'Specialist badge', tip: 'Held: pick one way of asking; its questions hit 20% harder', price: 110, kind: 'held', reg: 2},
  cap:      {n: 'Thinking cap', tip: 'Held: 5 more seconds to count as fast', price: 100, kind: 'held', reg: 3},
  snack:    {n: 'Brain snack', tip: 'Gives one monster 150 XP', price: 60, kind: 'train', reg: 1},
  scroll:   {n: 'Move scroll', tip: 'Teaches one monster a move from its own list before its level', price: 150, kind: 'train', reg: 2},
  herb:     {n: 'Mood herb', tip: 'Changes one monster’s nature to one you pick', price: 150, kind: 'train', reg: 2},
};
const MB_HELD = Object.keys(MB_ITEMS).filter(k => MB_ITEMS[k].kind === 'held');

// the four regions of the journey: levels, wild monsters, weather (boosts one type) and the boss at the end
// Six regions, unlocked in order by beating each boss. Each has two versions (a fresh map every visit picks one),
// with their own name, weather, wild monsters (js/gmmonsp.js) and boss. lv: the level range from the bottom of a
// region's map to the top.
const MB_REG = [
  {id: 'meadow', lv: [2, 8], land: '#7cc35a', mascot: 'sprout', types: ['leaf', 'wind', 'spark', 'rock'], v: [
    {n: 'Sunny Meadow', boost: 'leaf', sky: 'Warm sun: Leaf moves hit 20% harder', flavor: 'Warm sun, tall grass, and the hum of bees.', boss: {n: 'Ranger Juniper', t: 'Keeper of the meadow', acc: .72, coat: '#4e8f3a'}},
    {n: 'Misty Meadow', boost: 'wind', sky: 'Drifting fog: Wind moves hit 20% harder', flavor: 'Fog hangs low over the grass. Something moves in it.', boss: {n: 'Ranger Ash', t: 'Watcher in the fog', acc: .72, coat: '#5e7a68'}}]},
  {id: 'beach', lv: [8, 14], land: '#f0d38e', mascot: 'splash', types: ['water', 'rock', 'wind', 'spark'], v: [
    {n: 'Coral Beach', boost: 'water', sky: 'Sea spray: Water moves hit 20% harder', flavor: 'Waves roll in over the warm sand.', boss: {n: 'Captain Marlo', t: 'Captain of the bay', acc: .82, coat: '#2a5c9a'}},
    {n: 'Stormy Shore', boost: 'spark', sky: 'Charged air: Spark moves hit 20% harder', flavor: 'Dark clouds churn over the shore.', boss: {n: 'Captain Gale', t: 'Captain of the storm fleet', acc: .82, coat: '#4a5f78'}}]},
  {id: 'caves', lv: [14, 20], land: '#9fb4d4', mascot: 'pebble', types: ['rock', 'ice', 'shadow', 'spark'], v: [
    {n: 'Crystal Caves', boost: 'rock', sky: 'Humming crystals: Rock moves hit 20% harder', flavor: 'Crystals glow along the cave walls.', boss: {n: 'Miner Opal', t: 'Keeper of the deep seams', acc: .84, coat: '#5a6a8c'}},
    {n: 'Echo Caves', boost: 'shadow', sky: 'Endless dark: Shadow moves hit 20% harder', flavor: 'Every footstep echoes back from the dark.', boss: {n: 'Hermit Quartz', t: 'The voice in the echoes', acc: .84, coat: '#4e546c'}}]},
  {id: 'volcano', lv: [20, 27], land: '#a5523a', mascot: 'ember', types: ['fire', 'rock', 'shadow', 'ice'], v: [
    {n: 'Ember Volcano', boost: 'fire', sky: 'Heat haze: Fire moves hit 20% harder', flavor: 'The ground is hot underfoot. Lava glows between the rocks.', boss: {n: 'Forgemaster Pyra', t: 'Smith of the volcano', acc: .86, coat: '#a83a1c'}},
    {n: 'Ash Fields', boost: 'rock', sky: 'Falling ash: Rock moves hit 20% harder', flavor: 'Ash drifts down like snow.', boss: {n: 'Smith Cinder', t: 'Keeper of the cooling forge', acc: .86, coat: '#6a6058'}}]},
  {id: 'woods', lv: [27, 34], land: '#5b4a8c', mascot: 'shade', types: ['shadow', 'leaf', 'water', 'ice'], v: [
    {n: 'Shadow Woods', boost: 'shadow', sky: 'Deep shade: Shadow moves hit 20% harder', flavor: 'Twisted trees crowd out the sky.', boss: {n: 'Witch Nyx', t: 'Witch of the twisted trees', acc: .88, coat: '#4a3d72'}},
    {n: 'Moonlit Grove', boost: 'ice', sky: 'Cold moonlight: Ice moves hit 20% harder', flavor: 'Moonlight falls through the branches.', boss: {n: 'Warden Luna', t: 'Warden of the grove', acc: .88, coat: '#3e5a7a'}}]},
  {id: 'storm', lv: [34, 40], land: '#8790a6', mascot: 'zap', types: ['spark', 'wind', 'ice', 'shadow'], v: [
    {n: 'Summit City', boost: 'spark', sky: 'Thunderstorm: Spark moves hit 20% harder', flavor: 'The last stop before the Summit League. Towers crowd the streets, and the best trainers in the land live here.', boss: {n: 'Sage Tempest', t: 'Master of Summit City', acc: .9, coat: '#4b3f8a'}},
    {n: 'Summit City by night', boost: 'wind', sky: 'Howling gale: Wind moves hit 20% harder', flavor: 'The city never sleeps. Wind races down the lit streets between the towers.', boss: {n: 'Sage Volt', t: 'Master of the night city', acc: .9, coat: '#3a3458'}}]},
];

// stats at a level (evolved monsters are bigger and stronger)
function mbStats(m){
  // each form adds to the stats; a line with fewer forms gets more from each, and the legendaries the most
  const s = MB_SP[m.sp], L = m.lv, e = (s.eb || [0, 1, 1.9])[Math.min(m.evo || 0, (s.eb || [0, 1, 1.9]).length - 1)];
  const r = {max: s.hp + 7 * L + 18 * e, atk: s.atk + 1.6 * L + 5 * e, def: s.def + 1.4 * L + 4 * e, spd: s.spd + L + 3 * e}, n = MB_NAT[m.nat];
  if (n && n[0] !== n[1]){ r[n[0]] *= 1.1; r[n[1]] *= .9; }
  r.max = Math.round(r.max); return r;
}
const mbName = m => m.nick || (m.alpha ? 'Alpha ' : '') + MB_SP[m.sp].n[Math.min(m.evo || 0, MB_SP[m.sp].n.length - 1)];
const mbXpNeed = lv => 30 + lv * 20;
const MB_MAXLV = 50;   // monsters stop levelling here

/* ---- drawing the monsters ---- */
const MB_OL = '#2a2230';
// an eye looking left, with a shine
// eyes: the plain eye, and the drawn styles from js/gmmonart.js (each monster has its own look, see MB_EYES there)
const mbEyeBase = (x, y, r, glow) => { const rx = (r * .92).toFixed(1), ry = (r * 1.12).toFixed(1); return `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${glow || '#fff'}" stroke="${MB_OL}" stroke-width="2"/><ellipse cx="${(x - r * .3).toFixed(1)}" cy="${(y + r * .16).toFixed(1)}" rx="${(r * .38).toFixed(1)}" ry="${(r * .58).toFixed(1)}" fill="#1d1a24"/>`; };
const mbEye = (x, y, r, glow) => (typeof mbEyeDraw === 'function' ? mbEyeDraw : mbEyeBase)(x, y, r, glow);
const mbBlush = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="6" ry="3.6" fill="#ff8fa0" opacity=".55"/>`;
const mbFlame = (x, y, s, c1, c2) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 18 C-14 14 -16 -2 -6 -12 C-6 -4 -2 -2 0 -6 C0 -16 6 -24 12 -30 C10 -18 20 -10 16 4 C14 14 8 18 0 18Z" fill="${c1}" stroke="${MB_OL}" stroke-width="${(2.4 / s).toFixed(1)}"/><path d="M0 14 C-6 10 -6 2 -2 -4 C0 2 4 0 4 -6 C8 0 10 8 6 12 C4 14 2 15 0 14Z" fill="${c2}"/></g>`;
// Each monster is drawn as silhouettes: every part is a filled shape that overlaps the body, the whole group gets one
// outline (a dark copy drawn first, a little fatter), then the colours on top. Overlapping parts merge into one body,
// so legs, ears and tails grow out of it instead of floating next to it. A back group (far legs, tails) is outlined on
// its own behind the front group, which keeps some depth. Details (eyes, bellies, marks) are drawn last, inside.
const mbSil = (...parts) => { const s = parts.join(''); return `<g>${s.replace(/fill="[^"]*"/g, `fill="${MB_OL}" stroke="${MB_OL}" stroke-width="7" stroke-linejoin="round"`)}</g><g>${s}</g>`; };
// a tube along a curve (tails, necks, vines): overlapping circles from (x0,y0) to (x2,y2), bending through (x1,y1), radius r0 → r1
function mbTube(x0, y0, x1, y1, x2, y2, r0, r1, fill, n){
  n = n || 16; let o = '';
  for (let i = 0; i <= n; i++){ const t = i / n, a = (1 - t) * (1 - t), b = 2 * (1 - t) * t, c = t * t;
    o += `<circle cx="${(a * x0 + b * x1 + c * x2).toFixed(1)}" cy="${(a * y0 + b * y1 + c * y2).toFixed(1)}" r="${(r0 + (r1 - r0) * t).toFixed(1)}" fill="${fill}"/>`; }
  return o;
}
const mbE = (cx, cy, rx, ry, f) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${f}"/>`;
const mbP = (d, f) => `<path d="${d}" fill="${f}"/>`;
const mbR = (x, y, w, h, f) => `<rect x="${x - w / 2}" y="${y}" width="${w}" height="${h}" rx="${w / 2}" fill="${f}"/>`;
// a flame-shaped piece (filled only; goes inside mbSil). Base at (x, y), pointing up, size s
const mbFl = (x, y, s, f) => mbP(`M${x - 12 * s} ${y} C${x - 18 * s} ${y - 14 * s} ${x - 8 * s} ${y - 22 * s} ${x - 4 * s} ${y - 30 * s} C${x} ${y - 22 * s} ${x + 4 * s} ${y - 22 * s} ${x + 6 * s} ${y - 40 * s} C${x + 16 * s} ${y - 26 * s} ${x + 20 * s} ${y - 10 * s} ${x + 12 * s} ${y} Q${x} ${y + 12 * s} ${x - 12 * s} ${y}Z`, f);

const MB_ART = {
  // fox cub: tail with a flame tip, big ears, cream snout and belly
  ember: [
    () => `${mbSil(mbR(-10, 28, 15, 30, '#d9531f'), mbR(32, 28, 15, 30, '#d9531f'), mbTube(34, 16, 60, 12, 66, -18, 11, 13, '#ff7a3d'), mbFl(66, -10, 1.25, '#ffb02e'))}
      ${mbSil(mbE(6, 20, 38, 24, '#ff7a3d'), mbR(-22, 30, 15, 28, '#ff7a3d'), mbR(20, 30, 15, 28, '#ff7a3d'),
        mbP('M-50 -20 L-48 -56 L-30 -32Z', '#ff7a3d'), mbP('M-26 -32 L-12 -60 L-8 -24Z', '#ff7a3d'),
        `<circle cx="-30" cy="-10" r="27" fill="#ff7a3d"/>`, mbE(-54, -1, 16, 11, '#ffe1bd'))}
      ${mbFl(66, -12, .7, '#ffe066')}
      <path d="M-46 -28 L-45 -48 L-35 -34Z M-21 -32 L-13 -52 L-11 -28Z" fill="#ffd34d"/>
      ${mbE(4, 30, 20, 10, '#ffe1bd')}
      ${mbE(-68, -4, 4.5, 3.6, MB_OL)}<path d="M-64 6 Q-57 11 -50 6" stroke="${MB_OL}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
      ${mbEye(-42, -13, 7.5)}${mbEye(-21, -15, 7)}${mbBlush(-24, 2)}`,
    () => `${mbSil(mbR(-14, 20, 18, 50, '#c8421c'), mbR(58, 18, 18, 52, '#c8421c'), mbTube(66, 0, 96, -4, 104, -36, 15, 11, '#e85a24'), mbFl(104, -28, 1.6, '#ff7a1c'),
        mbFl(-8, -6, 1.15, '#ffb02e'), mbFl(14, -12, 1.1, '#ffb02e'), mbFl(36, -12, .95, '#ffb02e'))}
      ${mbSil(mbE(14, 8, 60, 32, '#e85a24'), mbP('M-34 -40 L2 -18 L-14 30 L-64 -4Z', '#e85a24'), mbR(-30, 18, 19, 52, '#e85a24'), mbR(42, 20, 19, 50, '#e85a24'),
        mbP('M-70 -48 L-66 -90 L-48 -54Z', '#e85a24'), mbP('M-46 -54 L-30 -90 L-36 -46Z', '#e85a24'),
        mbE(-58, -32, 30, 25, '#e85a24'), mbP('M-74 -42 L-112 -32 Q-116 -18 -104 -12 L-70 -12Z', '#e85a24'))}
      ${mbFl(104, -32, .85, '#ffe066')}
      <path d="M-64 -54 L-62 -80 L-52 -58Z M-42 -54 L-33 -80 L-38 -50Z" fill="#ffb02e"/>
      <path d="M-22 30 Q6 44 40 34 Q12 24 -16 22Z" fill="#ffd2a0"/>
      ${mbE(-110, -25, 6, 5, MB_OL)}<path d="M-108 -15 Q-90 -11 -74 -15" stroke="${MB_OL}" stroke-width="3" fill="none"/><path d="M-100 -14 l3 7 l3 -7 M-88 -13 l3 7 l3 -7" fill="#fff" stroke="${MB_OL}" stroke-width="1.6"/>
      ${mbEye(-64, -36, 8, '#fff6c0')}<path d="M-78 -48 L-52 -44" stroke="${MB_OL}" stroke-width="4.5" stroke-linecap="round"/>`],
  // little rock with stubby arms and a moss tuft; evolves into a boulder giant with crystal spikes and big fists
  pebble: [
    () => `${mbSil(mbE(-20, 50, 15, 10, '#8a7a68'), mbE(20, 50, 15, 10, '#8a7a68'))}
      ${mbSil(mbP('M-50 20 L-44 -24 L-14 -46 L26 -42 L50 -14 L52 26 L30 46 L-30 48Z', '#a8977f'),
        mbP('M-42 -2 L-66 6 L-64 24 L-42 22Z', '#a8977f'), mbP('M42 -2 L64 6 L62 24 L42 22Z', '#a8977f'),
        mbP('M-22 -40 Q-16 -60 -4 -50 Q4 -62 14 -46 Q16 -36 -10 -36Z', '#6fbf4f'))}
      <path d="M-44 -24 L-14 -46 L-8 -20 L-30 -6Z" fill="#c2b39a"/><path d="M26 -42 L50 -14 L30 -8 L14 -26Z" fill="#8f7f69"/>
      <path d="M20 10 L30 22 L26 34 M-8 30 L0 40" stroke="#6b5c4a" stroke-width="3" fill="none" stroke-linecap="round"/>
      ${mbEye(-24, -12, 7.5)}${mbEye(2, -14, 7)}<path d="M-19 8 Q-11 14 -3 8" stroke="${MB_OL}" stroke-width="3" fill="none" stroke-linecap="round"/>${mbBlush(-32, 4)}${mbBlush(10, 2)}`,
    () => `${mbSil(mbE(-32, 62, 22, 13, '#6e604f'), mbE(32, 62, 22, 13, '#6e604f'), mbP('M60 -6 L94 8 L98 46 L72 52 L56 30Z', '#6e604f'),
        mbP('M-4 -66 L6 -104 L18 -66Z', '#ffb547'), mbP('M18 -66 L34 -98 L42 -60Z', '#ffb547'), mbP('M-26 -64 L-16 -94 L-6 -66Z', '#ffb547'), mbP('M42 -46 L60 -74 L64 -36Z', '#ffb547'))}
      ${mbSil(mbP('M-74 10 L-66 -50 L-24 -84 L34 -82 L74 -40 L80 20 L50 58 L-44 60Z', '#8d7b66'),
        mbP('M-62 -12 L-96 4 L-104 44 L-76 52 L-56 30Z', '#8d7b66'))}
      <path d="M2 -74 L6 -98 L12 -74Z M26 -72 L33 -92 L37 -66Z M50 -50 L59 -68 L60 -44Z" fill="#ffe3a0"/>
      <path d="M-66 -50 L-24 -84 L-14 -50 L-44 -28Z" fill="#a8977f"/><path d="M34 -82 L74 -40 L46 -30 L22 -56Z" fill="#74644f"/>
      <path d="M-96 4 L-70 14 L-62 -8Z" fill="#a8977f"/><path d="M-100 30 L-80 32 M-98 40 L-80 42" stroke="#5c4e3d" stroke-width="3" stroke-linecap="round"/>
      <path d="M0 10 L14 24 L8 40 M40 0 L54 12" stroke="#5c4e3d" stroke-width="3.5" fill="none" stroke-linecap="round"/>
      ${mbEye(-48, -24, 8.5, '#ffe3a0')}${mbEye(-18, -26, 8, '#ffe3a0')}<path d="M-62 -40 L-40 -34 M-26 -36 L-6 -40" stroke="${MB_OL}" stroke-width="5" stroke-linecap="round"/>
      <path d="M-54 2 L-12 2 L-18 16 L-48 16Z" fill="${MB_OL}"/><path d="M-46 2 v7 M-33 2 v8 M-20 2 v7" stroke="#e9e0d4" stroke-width="3.5"/>`],
  // arctic fox cub with a frosty tail; evolves into a lynx with ice crystals growing out of its back
  frost: [
    () => `${mbSil(mbR(-8, 28, 14, 30, '#bfe6f6'), mbR(32, 28, 14, 30, '#bfe6f6'), mbTube(34, 16, 62, 12, 68, -24, 14, 15, '#eaf7ff'))}
      ${mbSil(mbE(6, 20, 38, 24, '#eaf7ff'), mbR(-20, 30, 15, 28, '#eaf7ff'), mbR(20, 30, 15, 28, '#eaf7ff'),
        mbP('M-50 -20 L-48 -62 L-30 -32Z', '#eaf7ff'), mbP('M-26 -32 L-10 -66 L-8 -24Z', '#eaf7ff'),
        `<circle cx="-30" cy="-10" r="27" fill="#eaf7ff"/>`, mbP('M-48 -18 L-76 -4 Q-66 10 -44 8Z', '#eaf7ff'))}
      <circle cx="68" cy="-28" r="9" fill="#9fdcf5"/>
      <path d="M-46 -30 L-45 -54 L-35 -36Z M-21 -32 L-11 -56 L-11 -28Z" fill="#9fdcf5"/>
      ${mbE(4, 30, 20, 10, '#fff')}${mbE(-74, -5, 4.5, 3.6, MB_OL)}
      <g transform="translate(-32 -28)" stroke="#4fc3e8" stroke-width="2.5" stroke-linecap="round"><path d="M0 -6 V6 M-5 -3 L5 3 M5 -3 L-5 3"/></g>
      ${mbEye(-42, -13, 7)}${mbEye(-21, -15, 6.5)}${mbBlush(-24, 2)}<path d="M-64 5 Q-58 9 -52 5" stroke="${MB_OL}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
    () => `${mbSil(mbR(-14, 20, 18, 50, '#b8e2f4'), mbR(58, 18, 18, 52, '#b8e2f4'), mbTube(66, 0, 88, -6, 92, -28, 14, 12, '#dff3fc'),
        mbP('M-2 -10 L6 -56 L18 -14Z', '#7fd3f2'), mbP('M16 -14 L28 -62 L38 -14Z', '#7fd3f2'), mbP('M36 -12 L50 -52 L56 -8Z', '#7fd3f2'))}
      ${mbSil(mbE(14, 8, 60, 32, '#dff3fc'), mbP('M-34 -40 L2 -18 L-14 30 L-64 -4Z', '#dff3fc'), mbR(-30, 18, 19, 52, '#dff3fc'), mbR(42, 20, 19, 50, '#dff3fc'),
        mbP('M-70 -48 L-68 -88 L-50 -54Z', '#dff3fc'), mbP('M-46 -54 L-32 -90 L-36 -46Z', '#dff3fc'),
        mbE(-58, -32, 30, 25, '#dff3fc'), mbP('M-74 -42 L-108 -30 Q-110 -16 -96 -12 L-70 -12Z', '#dff3fc'))}
      <path d="M6 -52 L10 -22 M28 -58 L30 -22 M50 -48 L48 -18" stroke="#c8f1ff" stroke-width="3" stroke-linecap="round"/>
      <path d="M-64 -56 L-63 -80 L-54 -58Z M-42 -54 L-35 -80 L-38 -50Z" fill="#9fdcf5"/>
      <circle cx="92" cy="-32" r="8" fill="#9fdcf5"/><path d="M14 0 l12 6 M36 -4 l10 8" stroke="#9fdcf5" stroke-width="3" stroke-linecap="round"/>
      ${mbE(12, 28, 32, 9, '#fff')}<path d="M-58 -8 Q-48 2 -36 -4 L-40 6 Q-52 8 -60 0Z" fill="#fff"/>
      ${mbE(-106, -24, 5.5, 4.5, MB_OL)}<path d="M-104 -15 Q-92 -11 -80 -15" stroke="${MB_OL}" stroke-width="2.8" fill="none" stroke-linecap="round"/>
      ${mbEye(-64, -36, 7.5, '#bff0ff')}<path d="M-78 -48 L-52 -44" stroke="${MB_OL}" stroke-width="4" stroke-linecap="round"/>
      <g transform="translate(-44 -46)" stroke="#2fa6d6" stroke-width="3" stroke-linecap="round"><path d="M0 -6 V6 M-5 -3 L5 3 M5 -3 L-5 3"/></g>`],
  // round sprout with two leaves; evolves into a flower-crowned bush with vine arms
  sprout: [
    () => `${mbSil(mbE(-20, 46, 14, 10, '#4e9a3a'), mbE(20, 46, 14, 10, '#4e9a3a'))}
      ${mbSil(mbP('M-46 14 Q-50 -32 0 -32 Q48 -32 46 14 Q44 48 0 48 Q-44 48 -46 14Z', '#6cc84a'), mbR(0, -46, 8, 22, '#4e9a3a'),
        mbP('M-2 -42 Q-30 -78 -46 -58 Q-34 -38 -2 -38Z', '#7fd35a'), mbP('M2 -42 Q20 -86 44 -66 Q32 -42 2 -38Z', '#94e06e'))}
      <path d="M-4 -40 Q-30 -60 -38 -58 M2 -40 Q28 -62 36 -64" stroke="#4e9a3a" stroke-width="2.5" fill="none"/>
      <path d="M-30 30 Q0 44 30 30 Q0 20 -30 30Z" fill="#c8f0a0"/>
      ${mbEye(-14, -6, 8)}${mbEye(12, -6, 8)}${mbBlush(-26, 10)}${mbBlush(24, 10)}<path d="M-7 12 Q-1 18 5 12" stroke="${MB_OL}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`,
    () => `${mbSil(mbE(-26, 62, 18, 11, '#3f8a2e'), mbE(26, 62, 18, 11, '#3f8a2e'),
        mbTube(-36, 12, -72, 14, -80, 42, 9, 7, '#3f8a2e'), mbE(-82, 48, 12, 9, '#94e06e'),
        mbTube(36, 12, 72, 14, 80, 42, 9, 7, '#3f8a2e'), mbE(82, 48, 12, 9, '#94e06e'),
        ...[-40, -20, 0, 20, 40].map((x, k) => `<circle cx="${x}" cy="${-54 - (k % 2 ? 10 : 0) + Math.abs(x) * .18}" r="16" fill="#ff8fbd"/>`))}
      ${mbSil(mbP('M-56 36 Q-70 10 -50 -4 L50 -4 Q70 10 56 36 Q30 54 0 52 Q-30 54 -56 36Z', '#4e9a3a'),
        ...[-40, -14, 14, 40].map(x => mbP(`M${x - 15} 34 Q${x} 66 ${x + 15} 34Z`, '#7fd35a')),
        mbP('M-50 4 Q-58 -60 0 -62 Q58 -60 50 4 Q40 30 0 30 Q-40 30 -50 4Z', '#6cc84a'))}
      ${[-40, -20, 0, 20, 40].map((x, k) => `<circle cx="${x}" cy="${-54 - (k % 2 ? 10 : 0) + Math.abs(x) * .18}" r="6" fill="#ffd34d" stroke="${MB_OL}" stroke-width="2"/>`).join('')}
      <path d="M-82 44 L-82 52 M82 44 L82 52" stroke="#4e9a3a" stroke-width="2.4" stroke-linecap="round"/>
      ${mbEye(-14, -22, 8.5)}${mbEye(14, -22, 8.5)}<path d="M-26 -36 L-6 -34 M6 -34 L26 -36" stroke="${MB_OL}" stroke-width="3" stroke-linecap="round"/>
      <path d="M-9 -4 Q0 4 9 -4" stroke="${MB_OL}" stroke-width="3" fill="none" stroke-linecap="round"/>${mbBlush(-28, -8)}${mbBlush(28, -8)}`],
  // spiky little hedgehog; evolves into a big storm hog
  zap: [
    () => `${mbSil(mbE(-18, 44, 12, 8, '#c99a2e'), mbE(20, 44, 12, 8, '#c99a2e'),
        ...[[-14, -24], [6, -30], [26, -24], [40, -12], [46, 6]].map(([x, y]) => mbP(`M${x - 14} ${y + 18} L${x - 2} ${y - 14} L${x + 2} ${y} L${x + 14} ${y - 10} L${x + 10} ${y + 22}Z`, '#ffd23f')))}
      ${mbSil(mbP('M-44 20 Q-44 -30 6 -30 Q50 -28 50 16 Q48 46 4 46 Q-40 46 -44 20Z', '#f3b72c'), mbE(-46, 14, 12, 10, '#ffe7b0'))}
      <path d="M-46 20 Q-52 -14 -24 -22 Q-8 -24 -6 0 Q-6 30 -26 38 Q-44 36 -46 20Z" fill="#ffe7b0"/>
      <path d="M16 -6 l-8 12 l10 0 l-8 12" stroke="#fff27a" stroke-width="4" fill="none" stroke-linejoin="round"/>
      ${mbE(-57, 12, 5.5, 4.5, MB_OL)}${mbEye(-36, 0, 6.5)}${mbEye(-18, -2, 6)}${mbBlush(-34, 16)}
      <path d="M-47 24 Q-41 28 -35 24" stroke="${MB_OL}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`,
    () => `${mbSil(mbE(-28, 62, 18, 11, '#b8861e'), mbE(34, 62, 18, 11, '#b8861e'),
        ...[[-30, -48], [-2, -60], [28, -56], [52, -38], [66, -12]].map(([x, y]) => mbP(`M${x - 18} ${y + 30} L${x - 4} ${y - 18} L${x + 2} ${y + 2} L${x + 18} ${y - 12} L${x + 12} ${y + 34}Z`, '#ffe14d')))}
      ${mbSil(mbP('M-70 20 Q-72 -56 10 -58 Q78 -54 78 14 Q74 60 8 60 Q-66 60 -70 20Z', '#e8a520'), mbE(-74, 14, 14, 12, '#ffe7b0'))}
      <path d="M-72 22 Q-82 -26 -40 -36 Q-14 -40 -12 -4 Q-12 40 -42 50 Q-70 48 -72 22Z" fill="#ffe7b0"/>
      <path d="M16 -24 l-12 20 l16 0 l-12 22" stroke="#fff27a" stroke-width="6" fill="none" stroke-linejoin="round"/><path d="M16 -24 l-12 20 l16 0 l-12 22" stroke="#2f86e0" stroke-width="2" fill="none" stroke-linejoin="round"/>
      ${mbE(-87, 12, 7, 6, MB_OL)}${mbEye(-58, -10, 8, '#fff6a8')}${mbEye(-32, -12, 7.5, '#fff6a8')}<path d="M-70 -24 L-48 -20 M-42 -22 L-22 -26" stroke="${MB_OL}" stroke-width="4.5" stroke-linecap="round"/>
      <path d="M-62 30 Q-50 36 -38 30" stroke="${MB_OL}" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M-56 32 l3 6 l3 -6" fill="#fff" stroke="${MB_OL}" stroke-width="1.5"/>`],
  // round chick with a cloud crest; evolves into a hawk with a raised wing
  puff: [
    () => `${mbSil(mbR(-10, 36, 6, 20, '#f0a640'), mbR(10, 36, 6, 20, '#f0a640'), mbE(-12, 55, 9, 4, '#f0a640'), mbE(12, 55, 9, 4, '#f0a640'),
        mbP('M30 10 L62 -2 L58 12 L66 20 L32 26Z', '#cfdcf6'))}
      ${mbSil(`<circle cx="0" cy="12" r="38" fill="#eef3ff"/>`, `<circle cx="-8" cy="-26" r="10" fill="#eef3ff"/>`, `<circle cx="6" cy="-32" r="11" fill="#eef3ff"/>`, `<circle cx="19" cy="-24" r="9" fill="#eef3ff"/>`, mbP('M-34 0 L-60 8 L-34 16Z', '#f0a640'))}
      <path d="M-4 18 Q20 0 40 12 Q30 34 6 32 Q-4 28 -4 18Z" fill="#cfdcf6"/><path d="M6 20 Q20 12 32 16 M8 26 Q20 22 28 24" stroke="#a9bfe8" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      <path d="M-36 8 L-56 8" stroke="#c9792a" stroke-width="2"/>
      ${mbEye(-24, -6, 7)}${mbEye(-4, -8, 6.5)}${mbBlush(-26, 12)}`,
    () => `${mbSil(mbR(-10, 34, 9, 30, '#f0a640'), mbR(14, 34, 9, 30, '#f0a640'), mbE(-12, 65, 11, 5, '#f0a640'), mbE(16, 65, 11, 5, '#f0a640'),
        mbP('M14 -16 Q40 -84 112 -96 Q98 -82 104 -70 Q88 -66 92 -52 Q72 -50 76 -34 Q56 -30 56 -14 Q40 -2 24 4Z', '#8aa6e0'),
        mbP('M34 14 L90 26 L84 38 L94 48 L40 42Z', '#6d88c8'))}
      ${mbSil(mbP('M-50 -10 Q-40 -50 6 -46 Q50 -40 52 6 Q48 44 0 44 Q-46 40 -50 -10Z', '#a9bfe8'),
        mbP('M-20 -42 Q-30 -76 -4 -70 Q-8 -58 0 -46Z', '#8aa6e0'), mbP('M-30 -38 Q-52 -66 -30 -64 Q-28 -52 -20 -44Z', '#8aa6e0'),
        mbP('M-46 -22 L-84 -16 Q-86 -4 -74 -2 L-44 -4Z', '#f0a640'))}
      <path d="M40 -42 Q70 -72 104 -86 M56 -30 Q76 -50 90 -58" stroke="#5f7cc0" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M4 -10 Q30 -26 48 -4 Q40 22 12 20 Q2 12 4 -10Z" fill="#8aa6e0"/><path d="M14 -2 Q28 -10 40 0 M16 8 Q28 4 36 10" stroke="#5f7cc0" stroke-width="2.6" fill="none" stroke-linecap="round"/>
      <path d="M-36 12 Q-18 34 6 30 Q-10 20 -24 4Z" fill="#eef3ff"/><path d="M-84 -14 Q-82 -6 -76 -4" stroke="${MB_OL}" stroke-width="2.4" fill="none"/>
      ${mbEye(-30, -24, 7.5, '#fff6c0')}<path d="M-44 -36 L-20 -32" stroke="${MB_OL}" stroke-width="4" stroke-linecap="round"/>`],
  // axolotl: wide head, three feathery gills on each side, flat finned tail; evolves into a sea serpent
  splash: [
    () => `${mbSil(mbR(-12, 30, 12, 26, '#4a9ed8'), mbR(26, 30, 12, 26, '#4a9ed8'),
        mbP('M30 6 Q62 0 86 -20 Q84 12 54 32 Q40 36 28 30Z', '#5aaee8'),
        ...[[-44, -20, -64, -50], [-50, -12, -82, -32], [-52, -4, -84, -8], [-4, -22, 12, -52], [0, -14, 28, -38], [2, -6, 34, -18]].map(([x, y, x2, y2]) => mbTube(x, y, (x + x2) / 2, (y + y2) / 2 - 3, x2, y2, 5.5, 4, '#ff9ec0', 10)))}
      ${mbSil(mbE(4, 20, 40, 22, '#5aaee8'), mbR(-24, 30, 13, 26, '#5aaee8'), mbR(14, 30, 13, 26, '#5aaee8'), mbE(-28, -8, 34, 26, '#5aaee8'))}
      <path d="M50 24 Q72 12 82 -12 Q80 12 58 28Z" fill="#8ad0fa"/>
      ${mbE(2, 28, 22, 9, '#c8ecff')}
      ${mbEye(-42, -14, 6.5)}${mbEye(-18, -15, 6.5)}<path d="M-42 2 Q-30 11 -18 2" stroke="${MB_OL}" stroke-width="2.8" fill="none" stroke-linecap="round"/>${mbBlush(-52, -2)}${mbBlush(-8, -3)}`,
    () => `${mbSil(mbTube(30, 40, 96, 30, 104, -20, 24, 12, '#2f86e0'), mbP('M98 -26 L118 -44 L114 -22 L132 -26 L112 -8Z', '#7cc4f4'),
        ...[[-14, 0], [-14, -28], [-18, -56]].map(([x, y]) => mbP(`M${x} ${y + 12} L${x + 22} ${y - 10} L${x - 2} ${y - 6}Z`, '#7cc4f4')))}
      ${mbSil(mbE(0, 42, 58, 22, '#2f86e0'), mbTube(-20, 30, -44, -20, -40, -78, 26, 18, '#3b96ea'),
        mbP('M-52 -112 Q-42 -134 -28 -128 L-38 -106Z', '#ffd34d'), mbP('M-66 -110 Q-72 -136 -56 -140 L-54 -106Z', '#ffd34d'),
        mbE(-58, -94, 32, 24, '#3b96ea'), mbP('M-80 -96 L-108 -86 Q-108 -72 -92 -72 L-70 -78Z', '#3b96ea'))}
      <path d="M-30 46 Q0 60 34 44" stroke="#c8ecff" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M-46 18 Q-58 -16 -52 -60" stroke="#c8ecff" stroke-width="8" fill="none" stroke-linecap="round"/>
      <path d="M-104 -80 Q-90 -74 -74 -80" stroke="${MB_OL}" stroke-width="2.6" fill="none"/><path d="M-98 -78 l2 5 l3 -5 M-88 -77 l2 5 l3 -5" fill="#fff" stroke="${MB_OL}" stroke-width="1.4"/>
      ${mbE(-104, -92, 5, 4, MB_OL)}${mbEye(-64, -100, 7, '#e6fbff')}<path d="M-76 -112 L-52 -108" stroke="${MB_OL}" stroke-width="3.5" stroke-linecap="round"/>`],
  // kitten with a moon mark and curly tail; evolves into a starry panther
  shade: [
    () => `${mbSil(mbR(-6, 28, 13, 30, '#4e3486'), mbR(32, 28, 13, 30, '#4e3486'), mbTube(34, 18, 66, 18, 66, -24, 9, 7, '#6a48a8'), `<circle cx="68" cy="-30" r="9" fill="#6a48a8"/>`)}
      ${mbSil(mbE(4, 20, 38, 24, '#6a48a8'), mbR(-20, 30, 14, 28, '#6a48a8'), mbR(18, 30, 14, 28, '#6a48a8'),
        mbP('M-48 -26 L-46 -64 L-26 -38Z', '#6a48a8'), mbP('M-20 -38 L-4 -68 L-4 -26Z', '#6a48a8'), `<circle cx="-26" cy="-14" r="28" fill="#6a48a8"/>`)}
      <path d="M-44 -36 L-43 -56 L-33 -42Z M-16 -38 L-7 -58 L-7 -34Z" fill="#b99aff"/>
      <path d="M-30 -40 A8 8 0 1 0 -20 -32 A6 6 0 1 1 -30 -40Z" fill="#ffe27a"/>
      ${mbEye(-38, -14, 7, '#ffe27a')}${mbEye(-14, -16, 6.5, '#ffe27a')}
      <path d="M-28 -2 l-2.5 2.5 l-2.5 -2.5Z" fill="#ff9ec0"/><path d="M-36 4 Q-33 8 -30 4 Q-27 8 -24 4" stroke="${MB_OL}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      <path d="M-46 0 l-16 -3 M-46 5 l-16 3 M-12 -2 l14 -3 M-12 3 l14 3" stroke="#b99aff" stroke-width="2" stroke-linecap="round"/>`,
    () => `${mbSil(mbR(-14, 20, 17, 50, '#3e2a6c'), mbR(58, 18, 17, 52, '#3e2a6c'), mbTube(66, 0, 112, 10, 112, -50, 12, 9, '#4e3486'), `<circle cx="112" cy="-58" r="11" fill="#4e3486"/>`)}
      ${mbSil(mbE(14, 8, 60, 30, '#4e3486'), mbP('M-34 -40 L2 -18 L-14 30 L-62 -4Z', '#4e3486'), mbR(-30, 18, 18, 52, '#4e3486'), mbR(42, 18, 18, 52, '#4e3486'),
        mbP('M-76 -44 L-74 -84 L-54 -56Z', '#4e3486'), mbP('M-48 -58 L-34 -92 L-30 -46Z', '#4e3486'),
        `<circle cx="-56" cy="-32" r="28" fill="#4e3486"/>`, mbP('M-74 -30 Q-96 -28 -94 -14 Q-86 -4 -66 -10Z', '#4e3486'))}
      <path d="M-70 -50 L-69 -74 L-58 -56Z M-44 -56 L-36 -80 L-34 -52Z" fill="#b99aff"/><circle cx="112" cy="-58" r="5" fill="#b99aff"/>
      ${[[0, -10], [26, -6], [46, 10], [12, 16], [-14, 18]].map(([x, y]) => `<path d="M${x} ${y} l2 -5 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2Z" fill="#ffe27a" opacity=".9"/>`).join('')}
      <path d="M-56 -58 A9 9 0 1 0 -44 -48 A7 7 0 1 1 -56 -58Z" fill="#ffe27a"/>
      <path d="M-92 -20 l-3 3 l-3 -3Z" fill="#ff9ec0" stroke="${MB_OL}" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M-98 -10 Q-92 -5 -86 -10 Q-80 -5 -74 -10" stroke="${MB_OL}" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M-90 -9 l2 6 l2 -6" fill="#fff" stroke="${MB_OL}" stroke-width="1.2"/>
      ${mbEye(-68, -36, 8, '#ffe27a')}<path d="M-82 -48 L-56 -45" stroke="${MB_OL}" stroke-width="3.5" stroke-linecap="round"/>`],
};
// the names of each line's forms, in order (js/gmmonart.js fills it in, so a drawing knows who it is)
const MB_ART_N = {};
// a form's drawn extent [x0, y0, x1, y1] (from js/gmmonart.js), or a rough box
const mbFit = (sp, st) => { const n = (MB_ART_N[sp] || [])[st]; return (typeof MB_FIT === 'object' && MB_FIT[n]) || (st ? [-120, -110, 120, 74] : [-80, -80, 80, 62]); };
const mbStage = (sp, evo) => Math.max(0, Math.min(evo || 0, MB_ART[sp].length - 1));
// how a form stands: centred, its feet on the ground at y 62, the biggest scaled down to fit a battle slot and the tiniest
// scaled up a little (so a final form is still clearly bigger than its first)
function mbPose(sp, st){
  const b = mbFit(sp, st), w = b[2] - b[0], h = b[3] - b[1], big = Math.max(w, h), leg = MB_SP[sp] && MB_SP[sp].leg;
  const z = big < 110 ? Math.min(1.25, 110 / big) : Math.min(1, (leg ? 300 : 255) / w, (leg ? 250 : 215) / h);
  return {z, x: -(b[0] + b[2]) / 2 * z, y: 62 - (b[3] - 3) * z, w: w * z, h: h * z, top: 62 - h * z};
}
// one monster, ready to place: idle bob around it; flip for your side
function mbArt(sp, evo, opt){
  opt = opt || {};
  const st = mbStage(sp, evo), p = mbPose(sp, st), rx = Math.max(34, Math.min(96, p.w * .36));
  globalThis.MB_CUR = (MB_ART_N[sp] || [])[st];
  const body = MB_ART[sp][st]();
  globalThis.MB_CUR = '';
  return `<g class="mb-mon${opt.idle === false ? '' : ' mb-idle'}"${opt.d ? ` style="animation-delay:${opt.d}s"` : ''}><ellipse cx="0" cy="62" rx="${rx.toFixed(1)}" ry="${(rx * .18).toFixed(1)}" fill="#000" opacity=".18"/><g class="mb-body"><g transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) scale(${p.z.toFixed(3)})">${body}</g></g></g>`;
}
// a small round badge for a type, and both of a monster's
const mbTypeChip = t => `<span class="mb-type" style="--tc:${MB_TC[t]}">${MB_TN[t]}</span>`;
const mbTypeChips = m => mbTypes(m).map(mbTypeChip).join('');
// a monster as a little picture for buttons and lists: framed square around its drawing
const mbThumb = (m, sz) => { const p = mbPose(m.sp, mbStage(m.sp, m.evo)), side = Math.max(p.w, 62 - p.top + 10) + 16, cy = (p.top + 72) / 2;
  return `<svg class="mb-thumb" viewBox="${(-side / 2).toFixed(1)} ${(cy - side / 2).toFixed(1)} ${side.toFixed(1)} ${side.toFixed(1)}" width="${sz || 56}" height="${sz || 56}" aria-hidden="true"><g transform="scale(-1 1)">${mbArt(m.sp, m.evo, {idle: false})}</g></svg>`; };
