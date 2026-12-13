/* ---------- Monster battle, part 1: the monsters, their moves and the world ----------
   A monster-collecting journey (see js/gmmon2.js for the game). Eight types, each strong against two and weak against
   two; eight species, each with a base form and an evolved form (at level 5). Every monster is drawn facing left
   (toward your side); yours is mirrored. */

const MB_TYPES = ['fire', 'rock', 'ice', 'leaf', 'spark', 'wind', 'water', 'shadow'];
const MB_TN = {fire: 'Fire', rock: 'Rock', ice: 'Ice', leaf: 'Leaf', spark: 'Spark', wind: 'Wind', water: 'Water', shadow: 'Shadow'};
const MB_TC = {fire: '#f0652f', rock: '#9a7f62', ice: '#4fc3e8', leaf: '#4caf3f', spark: '#e8b414', wind: '#8aa6e0', water: '#2f86e0', shadow: '#7b52c4'};
// each type is strong against two others (and so weak against the two that are strong against it)
const MB_STRONG = {fire: ['ice', 'leaf'], rock: ['leaf', 'spark'], ice: ['spark', 'wind'], leaf: ['wind', 'water'], spark: ['water', 'shadow'], wind: ['shadow', 'fire'], water: ['fire', 'rock'], shadow: ['rock', 'ice']};
const mbEff = (a, d) => MB_STRONG[a].includes(d) ? 1.5 : MB_STRONG[d].includes(a) ? .67 : 1;
const mbWeakTo = t => MB_TYPES.filter(o => MB_STRONG[o].includes(t));

// species: base stats grow with level (see mbStats)
const MB_SP = {
  ember:  {type: 'fire',   n: ['Emberpup', 'Blazehound'], hp: 44, atk: 13, def: 9,  spd: 12, about: 'A pup with a flame for a tail. It wags harder when it’s winning.'},
  pebble: {type: 'rock',   n: ['Pebblit', 'Bouldron'],    hp: 54, atk: 11, def: 14, spd: 6,  about: 'Slow, sturdy and very hard to knock over.'},
  frost:  {type: 'ice',    n: ['Frostkit', 'Glacilynx'],  hp: 42, atk: 12, def: 10, spd: 13, about: 'Leaves a trail of frost wherever it naps.'},
  sprout: {type: 'leaf',   n: ['Sproutle', 'Thornbloom'], hp: 48, atk: 11, def: 11, spd: 9,  about: 'Grows a little every time it’s in the sun.'},
  zap:    {type: 'spark',  n: ['Zaphog', 'Thunderhog'],   hp: 40, atk: 14, def: 8,  spd: 14, about: 'Its quills crackle when it’s excited, which is often.'},
  puff:   {type: 'wind',   n: ['Puffwing', 'Galehawk'],   hp: 42, atk: 12, def: 9,  spd: 15, about: 'Floats more than it flies, until it evolves.'},
  splash: {type: 'water',  n: ['Splashlotl', 'Tidewyrm'], hp: 48, atk: 12, def: 11, spd: 10, about: 'Always smiling, even in a storm.'},
  shade:  {type: 'shadow', n: ['Shadekit', 'Umbracat'],   hp: 44, atk: 13, def: 10, spd: 12, about: 'Only its eyes show at night.'},
};
const MB_SPS = Object.keys(MB_SP);
const MB_EVO = 5;   // evolves on reaching this level

// moves: each type has four. You land a move by answering, and the move decides how you answer:
// a quick move is a true-or-false, the main move a normal question, the type move a match / order / spot / build,
// and the special (needs a full Focus meter) a build-it or a question you've missed before.
const MB_MV = {
  fire:   {quick: 'Ember snap', main: 'Flame fang', util: ['Heat up', 'match', 'atkUp', 'Your next 2 attacks hit 50% harder'], sp: ['Inferno', 'burn', 'Sets them burning for 3 turns']},
  rock:   {quick: 'Pebble toss', main: 'Rock smash', util: ['Stone wall', 'order', 'guard', 'Take half damage from the next 2 hits'], sp: ['Landslide', 'stun', 'They lose their next turn']},
  ice:    {quick: 'Frost nip', main: 'Ice shard', util: ['Chill', 'spot', 'slow', 'Their next 2 moves may slip and miss'], sp: ['Blizzard', 'freeze', 'Freezes them: they lose their next turn']},
  leaf:   {quick: 'Leaf flick', main: 'Vine whip', util: ['Regrow', 'match', 'heal', 'Heal 35% of your health'], sp: ['Solar beam', 'drain', 'Heals you by half the damage']},
  spark:  {quick: 'Static zap', main: 'Thunderbolt', util: ['Charge up', 'build', 'focus', 'Fill your Focus meter by 2'], sp: ['Thunderstorm', 'stun', 'They lose their next turn']},
  wind:   {quick: 'Gust', main: 'Air slash', util: ['Tailwind', 'spot', 'tail', 'Your next 2 right answers are critical hits'], sp: ['Tornado', 'pierce', 'Breaks through guards and walls']},
  water:  {quick: 'Splash jab', main: 'Water jet', util: ['Soak', 'order', 'soak', 'Their attacks are a third weaker for 2 turns'], sp: ['Tidal wave', 'big', 'The biggest hit there is']},
  shadow: {quick: 'Shade swipe', main: 'Night bite', util: ['Hex', 'build', 'curse', 'They lose a little health every turn for 3 turns'], sp: ['Eclipse', 'drain', 'Heals you by half the damage']},
};
// the four moves of a type, with how each is answered
function mbMoves(t){
  const m = MB_MV[t];
  return [
    {k: 'quick', name: m.quick, type: t, pw: 10, fmt: 'tf', tip: 'A quick hit'},
    {k: 'main', name: m.main, type: t, pw: 17, fmt: 'pick', tip: 'A solid hit'},
    {k: 'util', name: m.util[0], type: t, pw: 0, fmt: m.util[1], fx: m.util[2], tip: m.util[3]},
    {k: 'sp', name: m.sp[0], type: t, pw: m.sp[1] === 'big' ? 38 : 31, fmt: 'build', fx: m.sp[1], tip: m.sp[2], focus: 3},
  ];
}
const MB_FMTN = {tf: 'True or false', pick: 'Pick one', match: 'Match', order: 'Put in order', spot: 'Spot the wrong one', build: 'Build it'};

// items: in the shop and in your bag
const MB_ITEMS = {
  potion:  {n: 'Potion', tip: 'Heals 40% of one monster’s health', price: 30},
  super:   {n: 'Super potion', tip: 'Heals one monster fully', price: 70},
  revive:  {n: 'Revive', tip: 'Brings back a knocked-out monster at half health', price: 80},
  focus:   {n: 'Focus drink', tip: 'Fills the Focus meter, so your special is ready', price: 50},
  charm:   {n: 'Bond charm', tip: 'Throw at a wild monster to ask it to join you. Weaker monsters say yes more often', price: 40},
};

// the four regions of the journey: levels, wild monsters, weather (boosts one type) and the boss at the end
const MB_REG = [
  {id: 'meadow',  n: 'Sunny Meadow',  boost: 'leaf',  lv: [2, 3],  wild: ['sprout', 'puff', 'zap', 'pebble'],
    boss: {n: 'Ranger Juniper', t: 'Keeper of the meadow', team: [['puff', 4], ['sprout', 4]], acc: .78, coat: '#4e8f3a'}, sky: 'Warm sun: Leaf moves hit 20% harder'},
  {id: 'beach',   n: 'Coral Beach',   boost: 'water', lv: [4, 5],  wild: ['splash', 'pebble', 'puff', 'zap'],
    boss: {n: 'Captain Marlo', t: 'Captain of the bay', team: [['zap', 6], ['pebble', 6], ['splash', 7]], acc: .82, coat: '#2a5c9a'}, sky: 'Sea spray: Water moves hit 20% harder'},
  {id: 'volcano', n: 'Ember Volcano', boost: 'fire',  lv: [6, 7],  wild: ['ember', 'pebble', 'shade', 'frost'],
    boss: {n: 'Forgemaster Pyra', t: 'Smith of the volcano', team: [['pebble', 8], ['shade', 8], ['ember', 9]], acc: .85, coat: '#a83a1c'}, sky: 'Heat haze: Fire moves hit 20% harder'},
  {id: 'storm',   n: 'Storm Peak',    boost: 'spark', lv: [8, 10], wild: ['zap', 'frost', 'puff', 'shade'],
    boss: {n: 'Sage Tempest', t: 'Master of the peak', team: [['frost', 11], ['shade', 11], ['zap', 12]], acc: .88, coat: '#4b3f8a'}, sky: 'Thunderstorm: Spark moves hit 20% harder'},
];

// stats at a level (evolved monsters are bigger and stronger)
function mbStats(m){
  const s = MB_SP[m.sp], L = m.lv, e = m.evo ? 1 : 0;
  return {max: Math.round(s.hp + 7 * L + 18 * e), atk: s.atk + 1.6 * L + 5 * e, def: s.def + 1.4 * L + 4 * e, spd: s.spd + L + 3 * e};
}
const mbName = m => m.nick || MB_SP[m.sp].n[m.evo ? 1 : 0];
const mbXpNeed = lv => 30 + lv * 20;

/* ---- drawing the monsters ---- */
const MB_OL = '#2a2230';
// an eye looking left, with a shine
const mbEye = (x, y, r, glow) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${(r * 1.15).toFixed(1)}" fill="${glow || '#fff'}" stroke="${MB_OL}" stroke-width="2.4"/><circle cx="${(x - r * .28).toFixed(1)}" cy="${(y + r * .12).toFixed(1)}" r="${(r * .6).toFixed(1)}" fill="#1d1a24"/><circle cx="${(x - r * .48).toFixed(1)}" cy="${(y - r * .22).toFixed(1)}" r="${(r * .24).toFixed(1)}" fill="#fff"/>`;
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
const mbFl = (x, y, s, f) => mbP(`M${x - 12 * s} ${y} C${x - 18 * s} ${y - 14 * s} ${x - 8 * s} ${y - 22 * s} ${x - 4 * s} ${y - 30 * s} C${x} ${y - 22 * s} ${x + 4 * s} ${y - 22 * s} ${x + 6 * s} ${y - 40 * s} C${x + 16 * s} ${y - 26 * s} ${x + 20 * s} ${y - 10 * s} ${x + 12 * s} ${y}Z`, f);

const MB_ART = {
  ember: [
    () => `${mbSil(mbR(-8, 26, 15, 30, '#e05a28'), mbR(34, 24, 15, 32, '#e05a28'), mbP('M34 22 C30 4 44 -6 50 -16 C54 -6 60 -8 62 -18 C64 -28 62 -38 68 -46 C84 -30 88 -6 74 14 C64 26 48 30 34 22Z', '#ff9a3c'))}
      ${mbSil(mbE(6, 22, 40, 26, '#ff7a3d'), mbR(-22, 30, 16, 28, '#ff7a3d'), mbR(20, 30, 16, 28, '#ff7a3d'),
        mbP('M-50 -20 L-46 -56 L-26 -32Z', '#ff7a3d'), mbP('M-22 -32 L-10 -62 L-8 -26Z', '#ff7a3d'),
        `<circle cx="-30" cy="-10" r="28" fill="#ff7a3d"/>`, mbE(-54, -1, 17, 12, '#ffe1bd'))}
      <path d="M46 18 C44 8 52 0 56 -8 C58 2 64 0 66 -8 C70 2 68 14 60 20Z" fill="#ffe066"/>
      <path d="M-46 -28 L-44 -48 L-34 -34Z M-18 -32 L-11 -52 L-10 -30Z" fill="#ffd34d"/>
      ${mbE(2, 30, 22, 13, '#ffe1bd')}<path d="M-30 -38 Q-24 -46 -16 -40" stroke="#ffd34d" stroke-width="4" fill="none" stroke-linecap="round"/>
      ${mbE(-68, -5, 5, 4, MB_OL)}<path d="M-62 6 Q-54 12 -46 6" stroke="${MB_OL}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
      ${mbEye(-40, -14, 7.5)}${mbEye(-18, -16, 7)}${mbBlush(-22, 0)}
`,
    () => `${mbSil(mbR(-14, 18, 18, 52, '#c8421c'), mbR(58, 16, 18, 54, '#c8421c'), mbTube(70, 0, 100, -10, 108, -46, 16, 10, '#e85a24'), mbFl(108, -40, 2, '#ff7a1c'))}
      ${mbSil(mbFl(-24, -24, 1.4, '#ffb02e'), mbFl(-6, -18, 1.2, '#ffb02e'), mbFl(8, -10, 1, '#ffb02e'),
        mbE(14, 10, 62, 34, '#e85a24'), mbP('M-34 -40 L0 -12 L-24 34 L-66 -4Z', '#e85a24'), mbR(-34, 18, 19, 52, '#e85a24'), mbR(40, 20, 19, 50, '#e85a24'),
        mbP('M-64 -52 L-60 -94 L-44 -56Z', '#e85a24'), mbP('M-44 -54 L-30 -94 L-32 -50Z', '#e85a24'),
        mbE(-58, -32, 32, 26, '#e85a24'), mbP('M-74 -42 L-112 -32 Q-118 -20 -106 -12 L-70 -14Z', '#e85a24'))}
      <path d="M100 -40 C98 -56 108 -66 112 -78 C118 -64 118 -50 112 -40Z" fill="#ffe066"/>
      <path d="M-28 -32 l4 -14 l4 14Z M-10 -26 l4 -12 l4 12Z" fill="#ffef8a"/>
      <path d="M-58 -52 L-58 -82 L-48 -58Z M-38 -54 L-31 -82 L-34 -54Z" fill="#ffb02e"/>
      <path d="M-30 30 Q4 46 40 32 Q12 22 -18 18Z" fill="#ffd2a0"/><path d="M-60 4 Q-46 10 -34 2" stroke="#ffd2a0" stroke-width="6" fill="none" stroke-linecap="round"/>
      ${mbE(-110, -24, 6, 5, MB_OL)}<path d="M-108 -14 Q-90 -10 -74 -14" stroke="${MB_OL}" stroke-width="3" fill="none"/><path d="M-100 -13 l3 7 l3 -7 M-88 -12 l3 7 l3 -7" fill="#fff" stroke="${MB_OL}" stroke-width="1.6"/>
      ${mbEye(-66, -38, 8, '#fff6c0')}<path d="M-80 -50 L-54 -46" stroke="${MB_OL}" stroke-width="4.5" stroke-linecap="round"/>`],
  pebble: [
    () => `${mbSil(mbE(-20, 50, 15, 10, '#8a7a68'), mbE(20, 50, 15, 10, '#8a7a68'))}
      ${mbSil(mbP('M-50 20 L-44 -24 L-14 -46 L26 -42 L50 -14 L52 26 L30 46 L-30 48Z', '#a8977f'),
        mbP('M-40 -2 L-68 4 L-66 24 L-40 22Z', '#a8977f'), mbP('M40 -2 L66 4 L64 24 L40 22Z', '#a8977f'),
        mbP('M-22 -42 Q-16 -60 -4 -50 Q4 -62 14 -48 Q16 -40 -10 -38Z', '#6fbf4f'))}
      <path d="M-44 -24 L-14 -46 L-8 -20 L-30 -6Z" fill="#c2b39a"/><path d="M26 -42 L50 -14 L30 -8 L14 -26Z" fill="#8f7f69"/>
      <path d="M20 10 L30 22 L26 34 M-8 30 L0 40 M-60 10 h-4 M58 10 h4" stroke="#6b5c4a" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M-14 -46 Q-6 -52 4 -46" stroke="#4f9a3a" stroke-width="2.5" fill="none" stroke-linecap="round"/>
      ${mbEye(-28, -10, 7.5)}${mbEye(-2, -12, 7)}<path d="M-26 12 Q-16 18 -6 12" stroke="${MB_OL}" stroke-width="3" fill="none" stroke-linecap="round"/>${mbBlush(-38, 6)}`,
    () => `${mbSil(mbE(-32, 62, 22, 13, '#6e604f'), mbE(32, 62, 22, 13, '#6e604f'),
        mbP('M-4 -70 L6 -104 L18 -70Z', '#ffb547'), mbP('M18 -72 L34 -98 L40 -66Z', '#ffb547'), mbP('M-24 -70 L-16 -94 L-6 -72Z', '#ffb547'), mbP('M44 -54 L60 -74 L62 -44Z', '#ffb547'))}
      ${mbSil(mbP('M-74 10 L-66 -50 L-24 -84 L34 -82 L74 -40 L80 20 L50 58 L-44 60Z', '#8d7b66'),
        mbP('M-58 -8 L-106 0 L-112 32 L-80 38 L-52 26Z', '#8d7b66'), mbP('M62 0 L96 6 L98 34 L70 38Z', '#7d6c58'))}
      <path d="M2 -78 L6 -98 L12 -78Z M26 -76 L32 -92 L36 -72Z M50 -56 L58 -70 L58 -50Z" fill="#ffe3a0"/>
      <path d="M-66 -50 L-24 -84 L-14 -50 L-44 -28Z" fill="#a8977f"/><path d="M34 -82 L74 -40 L46 -30 L22 -56Z" fill="#74644f"/>
      <path d="M-10 0 L4 16 L-2 34 M30 -10 L46 4 M-40 24 L-30 40 M-106 14 L-92 12 M-104 26 L-90 24" stroke="#5c4e3d" stroke-width="3.5" fill="none" stroke-linecap="round"/>
      <path d="M-62 -36 L-22 -30" stroke="${MB_OL}" stroke-width="5.5" stroke-linecap="round"/>
      ${mbEye(-52, -20, 8, '#ffe3a0')}${mbEye(-24, -18, 7.5, '#ffe3a0')}
      <path d="M-56 8 L-14 8 L-20 20 L-50 20Z" fill="${MB_OL}"/><path d="M-48 8 v7 M-36 8 v8 M-24 8 v7" stroke="#e9e0d4" stroke-width="3.5"/>`],
  frost: [
    () => `${mbSil(mbR(-6, 24, 14, 32, '#bfe6f6'), mbR(32, 24, 14, 32, '#bfe6f6'), mbTube(32, 18, 66, 10, 70, -30, 16, 12, '#eaf7ff'))}
      ${mbSil(mbE(4, 20, 38, 26, '#eaf7ff'), mbR(-20, 28, 15, 28, '#eaf7ff'), mbR(20, 28, 15, 28, '#eaf7ff'),
        mbP('M-48 -22 L-46 -68 L-26 -34Z', '#eaf7ff'), mbP('M-20 -34 L-2 -72 L-6 -26Z', '#eaf7ff'),
        `<circle cx="-28" cy="-12" r="27" fill="#eaf7ff"/>`, mbP('M-46 -20 L-74 -6 Q-62 8 -40 6Z', '#eaf7ff'))}
      <path d="M62 -26 L70 -44 L76 -22Z M70 -36 L82 -40 L76 -28Z" fill="#9fdcf5"/>
      <path d="M-44 -32 L-43 -58 L-32 -38Z M-16 -34 L-4 -60 L-6 -32Z" fill="#9fdcf5"/>
      ${mbE(0, 28, 20, 12, '#fff')}${mbE(-73, -7, 4.5, 3.6, MB_OL)}
      <g transform="translate(-28 -30)" stroke="#4fc3e8" stroke-width="2.5" stroke-linecap="round"><path d="M0 -6 V6 M-5 -3 L5 3 M5 -3 L-5 3"/></g>
      ${mbEye(-40, -14, 7)}${mbEye(-18, -15, 6.5)}${mbBlush(-26, 0)}<path d="M-60 4 Q-54 8 -48 4" stroke="${MB_OL}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
    () => `${mbSil(mbR(-10, 18, 17, 50, '#b8e2f4'), mbR(56, 16, 17, 52, '#b8e2f4'), mbTube(70, -4, 86, -14, 90, -34, 13, 10, '#dff3fc'),
        mbP('M14 -36 L20 -64 L28 -34Z', '#7fd3f2'), mbP('M34 -34 L44 -58 L48 -30Z', '#7fd3f2'), mbP('M-6 -36 L-2 -60 L8 -36Z', '#7fd3f2'))}
      ${mbSil(mbE(14, 6, 58, 32, '#dff3fc'), mbP('M-30 -40 L0 -14 L-22 32 L-62 -4Z', '#dff3fc'), mbR(-30, 18, 18, 50, '#dff3fc'), mbR(40, 18, 18, 50, '#dff3fc'),
        mbP('M-66 -50 L-64 -96 L-46 -56Z', '#dff3fc'), mbP('M-44 -54 L-30 -98 L-30 -50Z', '#dff3fc'), mbP('M-66 -90 L-66 -108 L-60 -92Z', '#2a2230'), mbP('M-32 -92 L-28 -110 L-26 -92Z', '#2a2230'),
        mbE(-56, -30, 31, 26, '#dff3fc'), mbP('M-70 -36 L-102 -22 Q-102 -8 -88 -6 L-64 -10Z', '#dff3fc'), mbP('M-58 -8 L-74 18 L-54 8 L-48 24 L-36 -2Z', '#fff'))}
      <path d="M-62 -58 L-61 -86 L-50 -60Z M-40 -56 L-32 -86 L-33 -54Z" fill="#9fdcf5"/>
      <path d="M86 -34 L92 -48 L96 -32Z" fill="#7fd3f2"/><path d="M8 -6 l12 6 M28 -12 l10 8 M46 -2 l8 8" stroke="#9fdcf5" stroke-width="3" stroke-linecap="round"/>
      ${mbE(10, 24, 30, 10, '#fff')}${mbE(-100, -18, 5.5, 4.5, MB_OL)}
      ${mbEye(-62, -34, 7.5, '#bff0ff')}<path d="M-76 -46 L-52 -42" stroke="${MB_OL}" stroke-width="4" stroke-linecap="round"/>
      <g transform="translate(-40 -46)" stroke="#2fa6d6" stroke-width="3" stroke-linecap="round"><path d="M0 -7 V7 M-6 -3.5 L6 3.5 M6 -3.5 L-6 3.5"/></g>`],
  sprout: [
    () => `${mbSil(mbE(-20, 46, 14, 10, '#4e9a3a'), mbE(20, 46, 14, 10, '#4e9a3a'))}
      ${mbSil(mbP('M-46 14 Q-50 -32 0 -32 Q48 -32 46 14 Q44 48 0 48 Q-44 48 -46 14Z', '#6cc84a'), mbR(0, -46, 8, 22, '#4e9a3a'),
        mbP('M-2 -42 Q-30 -78 -46 -58 Q-34 -38 -2 -38Z', '#7fd35a'), mbP('M2 -42 Q20 -86 44 -66 Q32 -42 2 -38Z', '#94e06e'))}
      <path d="M-4 -40 Q-30 -60 -38 -58 M2 -40 Q28 -62 36 -64" stroke="#4e9a3a" stroke-width="2.5" fill="none"/>
      <path d="M-30 30 Q0 44 30 30 Q0 20 -30 30Z" fill="#c8f0a0"/><path d="M26 -12 Q34 0 30 16" stroke="#4e9a3a" stroke-width="3" fill="none" stroke-linecap="round" opacity=".5"/>
      ${mbEye(-24, -6, 8)}${mbEye(0, -8, 7.5)}${mbBlush(-34, 10)}${mbBlush(8, 8)}<path d="M-20 14 Q-12 22 -4 14" stroke="${MB_OL}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`,
    () => `${mbSil(mbE(-26, 62, 18, 11, '#3f8a2e'), mbE(26, 62, 18, 11, '#3f8a2e'), mbTube(46, 0, 74, 14, 84, 42, 8, 6, '#3f8a2e'), mbE(86, 48, 11, 8, '#94e06e'))}
      ${mbSil(mbP('M-56 36 Q-70 10 -50 -4 L50 -4 Q70 10 56 36 Q30 54 0 52 Q-30 54 -56 36Z', '#4e9a3a'),
        ...[-40, -14, 14, 40].map(x => mbP(`M${x - 15} 34 Q${x} 66 ${x + 15} 34Z`, '#7fd35a')),
        mbP('M-50 4 Q-58 -60 0 -62 Q58 -60 50 4 Q40 30 0 30 Q-40 30 -50 4Z', '#6cc84a'),
        mbTube(-44, 0, -74, 10, -82, 40, 8, 6, '#3f8a2e'), mbE(-84, 46, 11, 8, '#94e06e'),
        ...[0, 1, 2, 3, 4].map(k => { const a = (-160 + k * 35) * Math.PI / 180; return `<circle cx="${(Math.cos(a) * 34).toFixed(0)}" cy="${(-58 + Math.sin(a) * 18).toFixed(0)}" r="17" fill="${k % 2 ? '#ff7aa8' : '#ffb3cf'}"/>`; }))}
      ${[0, 1, 2, 3, 4].map(k => { const a = (-160 + k * 35) * Math.PI / 180, x = (Math.cos(a) * 34).toFixed(0), y = (-58 + Math.sin(a) * 18).toFixed(0); return `<path d="M${x} ${y - 14} L${x} ${+y + 14} M${x - 14} ${y} L${+x + 14} ${y}" stroke="${k % 2 ? '#e8558a' : '#ff8fbd'}" stroke-width="3"/><circle cx="${x}" cy="${y}" r="5.5" fill="#ffd34d" stroke="${MB_OL}" stroke-width="2"/>`; }).join('')}
      <path d="M-62 16 l-6 -6 M-74 26 l-8 -2 M62 16 l6 -6 M74 26 l8 -2" stroke="${MB_OL}" stroke-width="2.6" stroke-linecap="round"/>
      ${mbEye(-24, -24, 8.5)}${mbEye(4, -26, 8)}<path d="M-34 -38 L-16 -36 M-2 -40 L14 -40" stroke="${MB_OL}" stroke-width="3" stroke-linecap="round"/>
      <path d="M-22 -2 Q-10 8 2 -2" stroke="${MB_OL}" stroke-width="3" fill="none" stroke-linecap="round"/>${mbBlush(-34, -8)}`],
  zap: [
    () => `${mbSil(mbE(-18, 44, 12, 8, '#c99a2e'), mbE(20, 44, 12, 8, '#c99a2e'),
        ...[[-14, -30], [6, -36], [26, -30], [42, -16], [50, 4]].map(([x, y]) => mbP(`M${x - 14} ${y + 18} L${x - 2} ${y - 12} L${x + 2} ${y + 2} L${x + 14} ${y - 8} L${x + 10} ${y + 22}Z`, '#ffd23f')))}
      ${mbSil(mbP('M-44 20 Q-44 -30 6 -30 Q50 -28 50 16 Q48 46 4 46 Q-40 46 -44 20Z', '#f3b72c'), mbE(-46, 14, 12, 10, '#ffe7b0'))}
      <path d="M-46 20 Q-52 -14 -24 -22 Q-8 -24 -6 0 Q-6 30 -26 38 Q-44 36 -46 20Z" fill="#ffe7b0"/>
      <path d="M14 -6 l-8 12 l10 0 l-8 12" stroke="#fff27a" stroke-width="4" fill="none" stroke-linejoin="round"/>
      ${mbE(-56, 12, 5.5, 4.5, MB_OL)}${mbEye(-34, 0, 6.5)}${mbEye(-16, -2, 6)}${mbBlush(-36, 18)}
      <path d="M-46 24 Q-40 28 -34 24" stroke="${MB_OL}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`,
    () => `${mbSil(mbE(-28, 62, 18, 11, '#b8861e'), mbE(34, 62, 18, 11, '#b8861e'),
        ...[[-30, -54], [-2, -66], [28, -62], [52, -44], [68, -18], [74, 12]].map(([x, y]) => mbP(`M${x - 18} ${y + 30} L${x - 4} ${y - 18} L${x + 2} ${y + 2} L${x + 18} ${y - 12} L${x + 12} ${y + 34}Z`, '#ffe14d')))}
      ${mbSil(mbP('M-70 20 Q-72 -56 10 -58 Q78 -54 78 14 Q74 60 8 60 Q-66 60 -70 20Z', '#e8a520'), mbE(-74, 14, 14, 12, '#ffe7b0'))}
      <path d="M-72 22 Q-82 -26 -40 -36 Q-14 -40 -12 -4 Q-12 40 -42 50 Q-70 48 -72 22Z" fill="#ffe7b0"/>
      <path d="M-24 -48 l4 -16 l6 14Z M4 -60 l4 -14 l6 14Z M32 -54 l6 -12 l4 14Z" fill="#fff6a8"/>
      <path d="M14 -24 l-12 20 l16 0 l-12 22" stroke="#fff27a" stroke-width="6" fill="none" stroke-linejoin="round"/><path d="M14 -24 l-12 20 l16 0 l-12 22" stroke="#2f86e0" stroke-width="2" fill="none" stroke-linejoin="round"/>
      ${mbE(-86, 12, 7, 6, MB_OL)}${mbEye(-56, -8, 8, '#fff6a8')}<path d="M-70 -22 L-44 -18" stroke="${MB_OL}" stroke-width="4.5" stroke-linecap="round"/>
      <path d="M-74 30 Q-62 34 -50 28" stroke="${MB_OL}" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M-68 31 l3 6 l3 -6" fill="#fff" stroke="${MB_OL}" stroke-width="1.5"/>`],
  puff: [
    () => `${mbSil(mbR(-10, 30, 7, 26, '#f0a640'), mbR(10, 30, 7, 26, '#f0a640'), mbP('M-18 54 h16 v6 h-16Z M2 54 h16 v6 h-16Z', '#f0a640'))}
      ${mbSil(`<circle cx="0" cy="8" r="40" fill="#eef3ff"/>`, `<circle cx="-24" cy="-22" r="17" fill="#eef3ff"/>`, `<circle cx="20" cy="-26" r="18" fill="#eef3ff"/>`, `<circle cx="36" cy="4" r="15" fill="#eef3ff"/>`,
        mbP('M-6 -40 Q-4 -64 14 -58 Q8 -48 8 -36Z', '#cfdcf6'), mbP('M28 -6 Q62 -24 60 -50 Q72 -16 46 12Z', '#cfdcf6'), mbP('M-38 -2 L-64 6 L-38 14Z', '#f0a640'))}
      <path d="M6 10 Q30 0 40 18 Q26 26 6 22Z" fill="#cfdcf6"/><path d="M8 12 Q24 8 32 16" stroke="#a9bfe8" stroke-width="2.5" fill="none"/>
      <path d="M-40 8 L-58 7" stroke="#c9792a" stroke-width="2"/>
      ${mbEye(-24, -8, 7.5)}${mbEye(-4, -10, 7)}${mbBlush(-28, 12)}`,
    () => `${mbSil(mbR(-10, 34, 9, 30, '#f0a640'), mbR(14, 34, 9, 30, '#f0a640'), mbP('M-20 62 h20 v7 h-20Z M4 62 h20 v7 h-20Z', '#f0a640'),
        mbP('M10 -10 Q50 -96 124 -92 Q96 -76 102 -58 Q80 -56 84 -38 Q58 -38 60 -18 Q40 -6 20 6Z', '#8aa6e0'), mbP('M36 20 L88 32 L82 44 L92 54 L44 46Z', '#6d88c8'))}
      ${mbSil(mbP('M-50 -10 Q-40 -50 6 -46 Q50 -40 52 6 Q48 44 0 44 Q-46 40 -50 -10Z', '#a9bfe8'),
        mbP('M-22 -42 Q-32 -76 -6 -70 Q-10 -58 -2 -46Z', '#8aa6e0'), mbP('M-30 -38 Q-52 -66 -30 -66 Q-28 -54 -20 -44Z', '#8aa6e0'),
        mbP('M-46 -20 L-86 -10 Q-80 2 -64 0 L-44 -2Z', '#f0a640'), mbP('M20 -20 Q46 -40 64 -12 Q50 18 18 14Z', '#8aa6e0'))}
      <path d="M36 -40 Q70 -72 110 -84 M50 -30 Q76 -52 94 -60" stroke="#5f7cc0" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M26 -10 Q42 -20 54 -6" stroke="#5f7cc0" stroke-width="2.6" fill="none"/>
      <path d="M-34 10 Q-10 36 20 26 Q0 14 -26 0Z" fill="#eef3ff"/><path d="M-84 -10 Q-86 -4 -80 0" stroke="${MB_OL}" stroke-width="2.4" fill="#c9792a"/>
      ${mbEye(-30, -24, 7.5, '#fff6c0')}<path d="M-44 -36 L-20 -32" stroke="${MB_OL}" stroke-width="4" stroke-linecap="round"/>
      <path d="M-24 68 l-6 5 M-14 69 v6 M4 68 l-6 5 M14 69 v6" stroke="${MB_OL}" stroke-width="2.6" stroke-linecap="round"/>`],
  splash: [
    () => `${mbSil(mbR(-12, 30, 12, 22, '#4a9ed8'), mbR(26, 28, 12, 24, '#4a9ed8'), mbTube(34, 18, 62, 18, 74, -6, 14, 8, '#5aaee8'), mbP('M50 14 Q76 4 82 -24 Q92 8 64 28Z', '#7cc4f4'))}
      ${mbSil(mbE(2, 18, 40, 24, '#5aaee8'), mbR(-24, 30, 13, 22, '#5aaee8'), mbR(14, 32, 13, 22, '#5aaee8'),
        mbE(-28, -12, 32, 26, '#5aaee8'),
        ...[[-52, -30, -70, -44], [-56, -16, -76, -22], [-54, -2, -74, 0]].map(([x, y, x2, y2]) => mbP(`M${x} ${y - 6} Q${x2} ${y2 - 10} ${x2 - 2} ${y2 + 2} Q${x2 + 10} ${y2 + 6} ${x + 2} ${y + 6}Z`, '#ff9ec0')),
        ...[[-8, -32, 4, -54], [6, -22, 22, -40]].map(([x, y, x2, y2]) => mbP(`M${x} ${y + 6} Q${x2 - 6} ${y2 - 4} ${x2 + 4} ${y2} Q${x2 + 2} ${y2 + 10} ${x + 6} ${y - 2}Z`, '#ff9ec0')))}
      ${mbE(-4, 26, 24, 12, '#c8ecff')}
      ${mbEye(-42, -18, 6.5)}${mbEye(-20, -20, 6)}<path d="M-56 -2 Q-40 12 -22 0" stroke="${MB_OL}" stroke-width="2.8" fill="none" stroke-linecap="round"/>${mbBlush(-46, -4)}${mbBlush(-14, -6)}`,
    () => `${mbSil(mbTube(30, 40, 96, 30, 104, -20, 24, 12, '#2f86e0'), mbP('M98 -26 L118 -44 L114 -22 L132 -26 L112 -8Z', '#7cc4f4'))}
      ${mbSil(mbE(0, 42, 58, 22, '#2f86e0'), mbTube(-20, 30, -44, -20, -40, -78, 26, 18, '#3b96ea'),
        mbP('M-52 -116 Q-42 -134 -28 -128 L-36 -108Z', '#ffd34d'), mbP('M-64 -112 Q-70 -136 -56 -140 L-54 -108Z', '#ffd34d'),
        ...[[-26, 0], [-22, -30], [-26, -60]].map(([x, y]) => mbP(`M${x} ${y} l22 -6 l-10 18Z`, '#7cc4f4')),
        mbE(-58, -94, 32, 24, '#3b96ea'), mbP('M-80 -96 L-108 -86 Q-108 -72 -92 -72 L-70 -78Z', '#3b96ea'))}
      <path d="M-30 46 Q0 60 34 44" stroke="#c8ecff" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M-40 18 Q-52 -16 -46 -60" stroke="#c8ecff" stroke-width="8" fill="none" stroke-linecap="round"/>
      <path d="M-104 -80 Q-90 -74 -74 -80" stroke="${MB_OL}" stroke-width="2.6" fill="none"/><path d="M-98 -78 l2 5 l3 -5 M-88 -77 l2 5 l3 -5" fill="#fff" stroke="${MB_OL}" stroke-width="1.4"/>
      ${mbE(-104, -92, 5, 4, MB_OL)}${mbEye(-64, -100, 7, '#e6fbff')}<path d="M-76 -112 L-52 -108" stroke="${MB_OL}" stroke-width="3.5" stroke-linecap="round"/>`],
  shade: [
    () => `${mbSil(mbR(-6, 26, 13, 30, '#4e3486'), mbR(32, 24, 13, 32, '#4e3486'), mbTube(34, 18, 66, 18, 66, -24, 9, 7, '#6a48a8'), `<circle cx="68" cy="-30" r="9" fill="#6a48a8"/>`)}
      ${mbSil(mbE(4, 20, 38, 25, '#6a48a8'), mbR(-20, 30, 14, 28, '#6a48a8'), mbR(18, 30, 14, 28, '#6a48a8'),
        mbP('M-48 -24 L-46 -62 L-26 -38Z', '#6a48a8'), mbP('M-18 -38 L-4 -68 L-2 -30Z', '#6a48a8'), `<circle cx="-26" cy="-14" r="28" fill="#6a48a8"/>`)}
      <path d="M-44 -34 L-43 -54 L-33 -40Z M-14 -38 L-5 -58 L-4 -36Z" fill="#b99aff"/>
      <path d="M-30 -40 A8 8 0 1 0 -20 -32 A6 6 0 1 1 -30 -40Z" fill="#ffe27a"/>
      ${mbEye(-38, -14, 7, '#ffe27a')}${mbEye(-14, -16, 6.5, '#ffe27a')}<path d="M-46 2 l4 3 l4 -3 l4 3" stroke="${MB_OL}" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M-50 -2 l-14 -2 M-50 4 l-14 4" stroke="#b99aff" stroke-width="2" stroke-linecap="round"/>`,
    () => `${mbSil(mbR(-10, 18, 17, 50, '#3e2a6c'), mbR(58, 16, 17, 52, '#3e2a6c'), mbTube(70, 0, 112, 10, 112, -50, 12, 9, '#4e3486'), `<circle cx="112" cy="-58" r="11" fill="#4e3486"/>`)}
      ${mbSil(mbE(14, 6, 60, 32, '#4e3486'), mbP('M-30 -40 L0 -14 L-22 32 L-62 -4Z', '#4e3486'), mbR(-30, 18, 18, 50, '#4e3486'), mbR(40, 18, 18, 50, '#4e3486'),
        mbP('M-68 -50 L-62 -96 L-44 -56Z', '#4e3486'), mbP('M-42 -54 L-26 -98 L-28 -50Z', '#4e3486'),
        mbE(-56, -30, 31, 26, '#4e3486'), mbP('M-70 -36 L-102 -22 Q-102 -8 -88 -6 L-64 -10Z', '#4e3486'))}
      <path d="M-62 -60 L-60 -86 L-50 -62Z M-38 -58 L-29 -86 L-31 -56Z" fill="#b99aff"/><circle cx="112" cy="-58" r="5" fill="#b99aff"/>
      ${[[0, -14], [26, -6], [46, 12], [12, 16], [-14, 18]].map(([x, y]) => `<path d="M${x} ${y} l2 -5 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2Z" fill="#ffe27a" opacity=".9"/>`).join('')}
      <path d="M-46 -60 A9 9 0 1 0 -34 -50 A7 7 0 1 1 -46 -60Z" fill="#ffe27a"/>
      ${mbE(-100, -18, 5.5, 4.5, MB_OL)}<path d="M-98 -8 Q-84 0 -70 -6" stroke="${MB_OL}" stroke-width="2.6" fill="none"/><path d="M-90 -6 l2 6 l3 -6" fill="#fff" stroke="${MB_OL}" stroke-width="1.4"/>
      ${mbEye(-64, -34, 7.5, '#ffe27a')}<path d="M-78 -46 L-54 -42" stroke="${MB_OL}" stroke-width="3.5" stroke-linecap="round"/>`],
};
// one monster, ready to place: idle bob around it; flip for your side
function mbArt(sp, evo, opt){
  opt = opt || {};
  const body = MB_ART[sp][evo ? 1 : 0]();
  return `<g class="mb-mon${opt.idle === false ? '' : ' mb-idle'}"${opt.d ? ` style="animation-delay:${opt.d}s"` : ''}><ellipse cx="0" cy="${evo ? 70 : 58}" rx="${evo ? 70 : 48}" ry="${evo ? 12 : 9}" fill="#000" opacity=".18"/><g class="mb-body">${body}</g></g>`;
}
// a small round badge for a type
const mbTypeChip = t => `<span class="mb-type" style="--tc:${MB_TC[t]}">${MB_TN[t]}</span>`;
// a monster as a little picture for buttons and lists
const mbThumb = (m, sz) => `<svg class="mb-thumb" viewBox="${m.evo ? '-130 -150 260 250' : '-100 -120 200 200'}" width="${sz || 56}" height="${sz || 56}" aria-hidden="true"><g transform="scale(-1 1)">${mbArt(m.sp, m.evo, {idle: false})}</g></svg>`;
