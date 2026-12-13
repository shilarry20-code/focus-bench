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
const mbLeg = (x, y, w, h, c) => `<rect x="${x - w / 2}" y="${y}" width="${w}" height="${h}" rx="${w / 2}" fill="${c}" stroke="${MB_OL}" stroke-width="3"/>`;

const MB_ART = {
  ember: [
    () => `${mbFlame(44, -6, 1.15, '#ff9a3c', '#ffe066')}
      ${mbLeg(20, 30, 13, 26, '#e8572a')}${mbLeg(-22, 30, 13, 26, '#e8572a')}
      <ellipse cx="0" cy="22" rx="42" ry="28" fill="#ff7a3d" stroke="${MB_OL}" stroke-width="3.5"/><ellipse cx="-6" cy="30" rx="24" ry="15" fill="#ffe1bd"/>
      ${mbLeg(10, 34, 14, 24, '#ff7a3d')}${mbLeg(-30, 34, 14, 24, '#ff7a3d')}
      <path d="M-46 -30 L-40 -62 L-24 -38Z" fill="#ff7a3d" stroke="${MB_OL}" stroke-width="3"/><path d="M-42 -40 L-40 -56 L-32 -42Z" fill="#ffd34d"/>
      <path d="M-14 -36 L-2 -64 L4 -32Z" fill="#ff7a3d" stroke="${MB_OL}" stroke-width="3"/><path d="M-8 -38 L-2 -56 L0 -36Z" fill="#ffd34d"/>
      <circle cx="-28" cy="-14" r="30" fill="#ff7a3d" stroke="${MB_OL}" stroke-width="3.5"/>
      <ellipse cx="-52" cy="-2" rx="16" ry="12" fill="#ffe1bd" stroke="${MB_OL}" stroke-width="3"/><ellipse cx="-64" cy="-6" rx="5" ry="4" fill="${MB_OL}"/>
      <path d="M-58 6 Q-50 12 -42 6" stroke="${MB_OL}" stroke-width="2.5" fill="none" stroke-linecap="round"/>
      ${mbEye(-40, -20, 8)}${mbEye(-16, -22, 7)}${mbBlush(-20, -4)}
      <path d="M-30 -40 Q-24 -46 -16 -42" stroke="#ffd34d" stroke-width="4" fill="none" stroke-linecap="round" opacity=".8"/>`,
    () => `${mbFlame(70, -40, 1.9, '#ff7a1c', '#ffe066')}${mbFlame(56, -10, 1.2, '#ff9a3c', '#fff2a8')}
      ${mbLeg(36, 20, 16, 46, '#c8421c')}${mbLeg(-24, 20, 16, 46, '#c8421c')}
      <path d="M-50 -10 Q-30 -40 30 -30 Q70 -24 70 10 Q66 40 30 40 L-30 40 Q-60 34 -50 -10Z" fill="#e85a24" stroke="${MB_OL}" stroke-width="3.5"/>
      <path d="M-30 26 Q0 40 30 30 Q10 20 -20 18Z" fill="#ffd2a0"/>
      ${mbLeg(46, 24, 17, 44, '#e85a24')}${mbLeg(-12, 26, 17, 42, '#e85a24')}
      <path d="M-40 34 h8 M-12 66 h10 M46 66 h10" stroke="${MB_OL}" stroke-width="3"/>
      ${[[-46, -36, 1], [-28, -52, 1.1], [-6, -46, 1], [-56, -18, .9], [-10, -24, .8]].map(([x, y, s]) => mbFlame(x, y, s, '#ffb02e', '#ffef8a')).join('')}
      <path d="M-62 -52 L-58 -92 L-40 -58Z" fill="#e85a24" stroke="${MB_OL}" stroke-width="3"/><path d="M-36 -58 L-22 -94 L-16 -54Z" fill="#e85a24" stroke="${MB_OL}" stroke-width="3"/>
      <path d="M-26 -50 Q-6 -46 -14 -28 L-60 -6 Q-92 0 -98 -12 Q-100 -24 -86 -30 Q-74 -54 -48 -56 Q-36 -58 -26 -50Z" fill="#e85a24" stroke="${MB_OL}" stroke-width="3.5"/>
      <path d="M-98 -12 Q-80 -2 -62 -8" stroke="${MB_OL}" stroke-width="3" fill="#ffd2a0"/><ellipse cx="-98" cy="-22" rx="6" ry="5" fill="${MB_OL}"/>
      <path d="M-90 -8 l3 6 l3 -6 M-80 -6 l3 6 l3 -6" fill="#fff" stroke="${MB_OL}" stroke-width="1.5"/>
      ${mbEye(-66, -36, 8, '#fff6c0')}<path d="M-78 -48 L-56 -42" stroke="${MB_OL}" stroke-width="4" stroke-linecap="round"/>`],
  pebble: [
    () => `${mbLeg(18, 38, 18, 20, '#8a7a68')}${mbLeg(-22, 38, 18, 20, '#8a7a68')}
      <path d="M-50 20 L-44 -24 L-14 -46 L26 -42 L50 -14 L52 26 L30 46 L-30 48Z" fill="#a8977f" stroke="${MB_OL}" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M-44 -24 L-14 -46 L-8 -20 L-30 -6Z" fill="#c2b39a"/><path d="M26 -42 L50 -14 L30 -8 L14 -26Z" fill="#8f7f69"/>
      <path d="M20 10 L30 22 L26 34 M-8 30 L0 40" stroke="#6b5c4a" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M-20 -44 Q-14 -60 -2 -50 Q6 -62 14 -48 Q4 -40 -20 -44Z" fill="#6fbf4f" stroke="${MB_OL}" stroke-width="2.5"/>
      <path d="M-52 4 L-70 10 L-64 24 L-50 18Z" fill="#a8977f" stroke="${MB_OL}" stroke-width="3"/><path d="M50 4 L66 8 L62 22 L50 18Z" fill="#a8977f" stroke="${MB_OL}" stroke-width="3"/>
      ${mbEye(-28, -10, 7.5)}${mbEye(-2, -12, 7)}<path d="M-26 12 Q-16 18 -6 12" stroke="${MB_OL}" stroke-width="3" fill="none" stroke-linecap="round"/>${mbBlush(-38, 6)}`,
    () => `${mbLeg(30, 30, 26, 34, '#6e604f')}${mbLeg(-30, 30, 26, 34, '#6e604f')}
      <path d="M-74 10 L-66 -50 L-24 -84 L34 -82 L74 -40 L80 20 L50 56 L-44 58Z" fill="#8d7b66" stroke="${MB_OL}" stroke-width="4" stroke-linejoin="round"/>
      <path d="M-66 -50 L-24 -84 L-14 -50 L-44 -28Z" fill="#a8977f"/><path d="M34 -82 L74 -40 L46 -30 L22 -56Z" fill="#74644f"/>
      ${[[8, -92, 1.3], [32, -86, 1], [-12, -88, .9], [56, -64, .9]].map(([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0 L8 -26 L16 0 L8 8Z" fill="#ffb547" stroke="${MB_OL}" stroke-width="2.5"/><path d="M4 -4 L8 -20 L10 -4Z" fill="#ffe3a0"/></g>`).join('')}
      <path d="M-10 0 L4 16 L-2 34 M30 -10 L46 4 M-40 24 L-30 40" stroke="#5c4e3d" stroke-width="3.5" fill="none" stroke-linecap="round"/>
      <path d="M-76 -6 L-106 0 L-110 30 L-80 36 L-70 20Z" fill="#8d7b66" stroke="${MB_OL}" stroke-width="3.5"/><path d="M-110 30 L-96 24 M-104 14 L-90 12" stroke="${MB_OL}" stroke-width="2.5"/>
      <path d="M-60 -36 L-20 -30" stroke="${MB_OL}" stroke-width="5" stroke-linecap="round"/>
      ${mbEye(-52, -20, 8, '#ffe3a0')}${mbEye(-24, -18, 7.5, '#ffe3a0')}
      <path d="M-56 8 L-14 8 L-20 18 L-50 18Z" fill="${MB_OL}"/><path d="M-50 8 v6 M-38 8 v7 M-26 8 v6" stroke="#e9e0d4" stroke-width="3"/>`],
  frost: [
    () => `<path d="M30 20 Q74 10 70 -34 Q60 -10 40 -2Z" fill="#eaf7ff" stroke="${MB_OL}" stroke-width="3"/><path d="M62 -26 l6 -10 l2 12 M54 -6 l10 -4 l-4 10" stroke="#7fd3f2" stroke-width="3" fill="none" stroke-linecap="round"/>
      ${mbLeg(18, 30, 12, 26, '#bfe6f6')}${mbLeg(-20, 30, 12, 26, '#bfe6f6')}
      <ellipse cx="0" cy="20" rx="38" ry="26" fill="#eaf7ff" stroke="${MB_OL}" stroke-width="3.5"/><ellipse cx="-6" cy="28" rx="20" ry="12" fill="#fff"/>
      ${mbLeg(8, 32, 13, 24, '#eaf7ff')}${mbLeg(-28, 32, 13, 24, '#eaf7ff')}
      <path d="M-50 -24 L-46 -70 L-24 -38Z" fill="#eaf7ff" stroke="${MB_OL}" stroke-width="3"/><path d="M-46 -34 L-44 -60 L-32 -40Z" fill="#9fdcf5"/>
      <path d="M-14 -36 L4 -72 L8 -30Z" fill="#eaf7ff" stroke="${MB_OL}" stroke-width="3"/><path d="M-8 -36 L2 -60 L4 -34Z" fill="#9fdcf5"/>
      <path d="M-4 -16 Q-30 -48 -56 -24 L-68 -4 Q-56 6 -40 8 Q-10 12 -4 -16Z" fill="#eaf7ff" stroke="${MB_OL}" stroke-width="3.5"/>
      <ellipse cx="-68" cy="-6" rx="5" ry="4" fill="${MB_OL}"/>
      <g transform="translate(-28 -34)" stroke="#4fc3e8" stroke-width="2.5" stroke-linecap="round"><path d="M0 -6 V6 M-5 -3 L5 3 M5 -3 L-5 3"/></g>
      ${mbEye(-42, -16, 7)}${mbEye(-20, -16, 6.5)}${mbBlush(-30, -2)}<path d="M-58 2 Q-52 6 -46 2" stroke="${MB_OL}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`,
    () => `<path d="M46 0 Q100 -10 96 -60 Q82 -28 56 -18Z" fill="#dff3fc" stroke="${MB_OL}" stroke-width="3.2"/>
      ${[[24, -40, 1.1], [4, -46, 1.3], [-16, -44, 1], [44, -30, .9]].map(([x, y, s]) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 0 L6 -28 L12 0Z" fill="#7fd3f2" stroke="${MB_OL}" stroke-width="2.4"/>`).join('')}
      ${mbLeg(40, 18, 16, 46, '#b8e2f4')}${mbLeg(-16, 20, 16, 44, '#b8e2f4')}
      <path d="M-40 -10 Q-20 -40 40 -34 Q74 -30 70 6 Q66 38 36 38 L-24 38 Q-50 30 -40 -10Z" fill="#dff3fc" stroke="${MB_OL}" stroke-width="3.5"/>
      <path d="M-20 28 Q10 40 40 28 Q18 20 -10 18Z" fill="#fff"/><path d="M10 -10 l10 6 M28 -14 l8 8 M44 -4 l6 8" stroke="#9fdcf5" stroke-width="3" stroke-linecap="round"/>
      ${mbLeg(50, 22, 17, 44, '#dff3fc')}${mbLeg(-4, 24, 17, 42, '#dff3fc')}
      <path d="M-58 -50 L-54 -96 L-36 -58Z" fill="#dff3fc" stroke="${MB_OL}" stroke-width="3"/><path d="M-54 -94 l-4 -12 M-54 -94 l4 -12" stroke="${MB_OL}" stroke-width="3" stroke-linecap="round"/>
      <path d="M-30 -56 L-16 -98 L-10 -52Z" fill="#dff3fc" stroke="${MB_OL}" stroke-width="3"/><path d="M-16 -96 l-4 -12 M-16 -96 l4 -12" stroke="${MB_OL}" stroke-width="3" stroke-linecap="round"/>
      <path d="M-20 -50 Q0 -46 -6 -24 L-58 0 Q-86 6 -92 -8 Q-94 -22 -80 -30 Q-68 -56 -42 -58 Q-30 -60 -20 -50Z" fill="#dff3fc" stroke="${MB_OL}" stroke-width="3.5"/>
      <path d="M-60 -4 L-70 16 L-54 8 L-50 22 L-40 2Z" fill="#fff" stroke="${MB_OL}" stroke-width="2.4"/><ellipse cx="-92" cy="-16" rx="6" ry="5" fill="${MB_OL}"/>
      ${mbEye(-64, -34, 7.5, '#bff0ff')}<path d="M-76 -46 L-54 -42" stroke="${MB_OL}" stroke-width="3.5" stroke-linecap="round"/>
      <g transform="translate(-40 -42)" stroke="#2fa6d6" stroke-width="3" stroke-linecap="round"><path d="M0 -8 V8 M-7 -4 L7 4 M7 -4 L-7 4"/></g>`],
  sprout: [
    () => `<path d="M-4 -38 Q-30 -76 -44 -56 Q-34 -40 -4 -38Z" fill="#7fd35a" stroke="${MB_OL}" stroke-width="3"/><path d="M-4 -38 Q-34 -60 -38 -56" stroke="#4e9a3a" stroke-width="2.5" fill="none"/>
      <path d="M2 -38 Q20 -84 42 -66 Q30 -44 2 -38Z" fill="#94e06e" stroke="${MB_OL}" stroke-width="3"/><path d="M2 -38 Q28 -62 36 -64" stroke="#4e9a3a" stroke-width="2.5" fill="none"/>
      <path d="M0 -40 V-28" stroke="#4e9a3a" stroke-width="4"/>
      ${mbLeg(20, 34, 16, 20, '#4e9a3a')}${mbLeg(-22, 34, 16, 20, '#4e9a3a')}
      <path d="M-46 14 Q-50 -32 0 -32 Q48 -32 46 14 Q44 48 0 48 Q-44 48 -46 14Z" fill="#6cc84a" stroke="${MB_OL}" stroke-width="3.5"/>
      <path d="M-30 30 Q0 44 30 30 Q0 20 -30 30Z" fill="#c8f0a0"/><path d="M24 -14 Q34 0 30 16" stroke="#4e9a3a" stroke-width="3" fill="none" stroke-linecap="round" opacity=".6"/>
      ${mbEye(-24, -6, 8)}${mbEye(0, -8, 7.5)}${mbBlush(-34, 10)}${mbBlush(8, 8)}<path d="M-20 14 Q-12 22 -4 14" stroke="${MB_OL}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`,
    () => `${[[-60, 0], [60, -10]].map(([x, y], k) => `<path d="M${x / 2} ${y} Q${x} ${y + 10} ${x * 1.25} ${y + 40}" stroke="#3f8a2e" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M${x * .8} ${y + 12} l${k ? 8 : -8} -4 M${x * 1.05} ${y + 26} l${k ? 8 : -8} -2" stroke="${MB_OL}" stroke-width="2.4" stroke-linecap="round"/><path d="M${x * 1.25} ${y + 40} q${k ? 12 : -12} 4 ${k ? 6 : -6} 16 q${k ? -8 : 8} -6 ${k ? -6 : 6} -16Z" fill="#94e06e" stroke="${MB_OL}" stroke-width="2.4"/>`).join('')}
      ${mbLeg(26, 34, 20, 30, '#3f8a2e')}${mbLeg(-26, 34, 20, 30, '#3f8a2e')}
      <path d="M-56 36 Q-70 10 -50 -4 L50 -4 Q70 10 56 36 Q30 52 0 50 Q-30 52 -56 36Z" fill="#4e9a3a" stroke="${MB_OL}" stroke-width="3.5"/>
      ${[-40, -14, 14, 40].map(x => `<path d="M${x - 14} 34 Q${x} 64 ${x + 14} 34Z" fill="#7fd35a" stroke="${MB_OL}" stroke-width="2.6"/>`).join('')}
      <path d="M-50 4 Q-58 -60 0 -62 Q58 -60 50 4 Q40 30 0 30 Q-40 30 -50 4Z" fill="#6cc84a" stroke="${MB_OL}" stroke-width="3.5"/>
      ${[0, 1, 2, 3, 4].map(k => { const a = -150 + k * 30, x = Math.cos(a * Math.PI / 180) * 34, y = -66 + Math.sin(a * Math.PI / 180) * 20; return `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)})">${[0, 72, 144, 216, 288].map(d => `<ellipse rx="7" ry="11" transform="rotate(${d}) translate(0 -9)" fill="${k % 2 ? '#ff7aa8' : '#ffb3cf'}" stroke="${MB_OL}" stroke-width="2"/>`).join('')}<circle r="5" fill="#ffd34d" stroke="${MB_OL}" stroke-width="2"/></g>`; }).join('')}
      ${mbEye(-24, -24, 8.5)}${mbEye(4, -26, 8)}<path d="M-34 -38 L-16 -36 M-2 -40 L14 -40" stroke="${MB_OL}" stroke-width="3" stroke-linecap="round"/>
      <path d="M-22 -2 Q-10 8 2 -2" stroke="${MB_OL}" stroke-width="3" fill="none" stroke-linecap="round"/>${mbBlush(-34, -8)}`],
  zap: [
    () => `<g fill="#ffd23f" stroke="${MB_OL}" stroke-width="2.6" stroke-linejoin="round">${[[-6, -40], [14, -40], [32, -30], [44, -14], [50, 6]].map(([x, y], k) => `<path d="M${x - 10} ${y + 14} L${x} ${y - 10} L${x + 2} ${y + 2} L${x + 12} ${y - 6} L${x + 8} ${y + 18}Z"/>`).join('')}</g>
      ${mbLeg(18, 34, 12, 18, '#c99a2e')}${mbLeg(-18, 34, 12, 18, '#c99a2e')}
      <path d="M-44 20 Q-44 -30 6 -30 Q50 -28 50 16 Q48 46 4 46 Q-40 46 -44 20Z" fill="#f3b72c" stroke="${MB_OL}" stroke-width="3.5"/>
      <path d="M-46 20 Q-52 -14 -24 -22 Q-8 -24 -6 0 Q-6 30 -26 38 Q-44 36 -46 20Z" fill="#ffe7b0" stroke="${MB_OL}" stroke-width="3"/>
      <ellipse cx="-50" cy="12" rx="6" ry="5" fill="${MB_OL}"/>${mbEye(-34, 0, 6.5)}${mbEye(-16, -2, 6)}${mbBlush(-38, 18)}
      <path d="M-44 24 Q-38 28 -32 24" stroke="${MB_OL}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      <g class="mb-spark" stroke="#fff27a" stroke-width="3" fill="none" stroke-linecap="round"><path d="M58 -30 l6 6 l-6 4 l8 6"/><path d="M-6 -62 l4 8 l-6 2 l6 8"/></g>`,
    () => `<g fill="#ffe14d" stroke="${MB_OL}" stroke-width="3" stroke-linejoin="round">${[[-20, -70], [8, -76], [36, -66], [58, -44], [70, -16], [72, 14]].map(([x, y]) => `<path d="M${x - 14} ${y + 26} L${x - 2} ${y - 16} L${x + 2} ${y + 2} L${x + 16} ${y - 10} L${x + 10} ${y + 30}Z"/>`).join('')}</g>
      <path d="M-16 -92 Q-4 -110 14 -102 Q30 -112 38 -96 Q52 -96 48 -82 L-14 -80 Q-28 -84 -16 -92Z" fill="#6f7f9a" stroke="${MB_OL}" stroke-width="2.6"/><path d="M8 -80 l-6 12 l8 0 l-6 12" stroke="#ffe14d" stroke-width="3" fill="none"/>
      ${mbLeg(36, 28, 18, 34, '#b8861e')}${mbLeg(-26, 28, 18, 34, '#b8861e')}
      <path d="M-70 20 Q-72 -56 10 -58 Q78 -54 78 14 Q74 58 8 58 Q-66 58 -70 20Z" fill="#e8a520" stroke="${MB_OL}" stroke-width="3.8"/>
      <path d="M-72 22 Q-82 -26 -40 -36 Q-14 -40 -12 -4 Q-12 40 -42 50 Q-70 48 -72 22Z" fill="#ffe7b0" stroke="${MB_OL}" stroke-width="3.2"/>
      <ellipse cx="-80" cy="12" rx="7" ry="6" fill="${MB_OL}"/>${mbEye(-56, -8, 8, '#fff6a8')}<path d="M-68 -22 L-44 -18" stroke="${MB_OL}" stroke-width="4" stroke-linecap="round"/>
      <path d="M-72 28 L-52 26" stroke="${MB_OL}" stroke-width="3" stroke-linecap="round"/><path d="M-66 26 l3 6 l3 -6" fill="#fff" stroke="${MB_OL}" stroke-width="1.5"/>
      <path d="M10 -20 l-10 18 l14 0 l-10 18" stroke="#ffe14d" stroke-width="5" fill="none" stroke-linejoin="round"/>
      <g class="mb-spark" stroke="#9fe8ff" stroke-width="3.5" fill="none" stroke-linecap="round"><path d="M86 -40 l8 8 l-8 6 l10 8"/><path d="M-40 -84 l6 10 l-8 2 l8 10"/><path d="M90 30 l8 4 l-6 6 l10 4"/></g>`],
  puff: [
    () => `<path d="M30 -2 Q62 -22 58 -46 Q46 -30 28 -24Z" fill="#cfdcf6" stroke="${MB_OL}" stroke-width="3"/>
      ${mbLeg(10, 38, 7, 18, '#f0a640')}${mbLeg(-12, 38, 7, 18, '#f0a640')}
      <circle cx="0" cy="8" r="40" fill="#eef3ff" stroke="${MB_OL}" stroke-width="3.5"/>
      <circle cx="-26" cy="-22" r="16" fill="#eef3ff"/><circle cx="20" cy="-26" r="18" fill="#eef3ff"/><circle cx="34" cy="2" r="14" fill="#eef3ff"/>
      <path d="M-40 -14 Q-30 -40 -6 -36 Q14 -50 32 -30 Q46 -18 40 0" stroke="${MB_OL}" stroke-width="3.2" fill="none"/>
      <path d="M6 10 Q30 0 40 18 Q26 26 6 22Z" fill="#cfdcf6" stroke="${MB_OL}" stroke-width="2.8"/>
      <path d="M-2 -40 Q4 -62 16 -56 Q8 -48 6 -38" fill="#cfdcf6" stroke="${MB_OL}" stroke-width="2.6"/>
      <path d="M-44 0 L-62 6 L-44 12Z" fill="#f0a640" stroke="${MB_OL}" stroke-width="2.6" stroke-linejoin="round"/>
      ${mbEye(-28, -8, 7.5)}${mbEye(-6, -10, 7)}${mbBlush(-32, 12)}`,
    () => `<path d="M10 -20 Q50 -100 124 -94 Q96 -78 102 -60 Q80 -58 84 -40 Q58 -40 60 -20Z" fill="#8aa6e0" stroke="${MB_OL}" stroke-width="3.4" stroke-linejoin="round"/>
      <path d="M36 -40 Q70 -72 110 -84 M50 -30 Q76 -52 94 -60" stroke="#5f7cc0" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M40 24 L86 34 L82 46 L92 54 L50 48Z" fill="#6d88c8" stroke="${MB_OL}" stroke-width="3" stroke-linejoin="round"/>
      ${mbLeg(14, 36, 9, 24, '#f0a640')}${mbLeg(-12, 36, 9, 24, '#f0a640')}<path d="M8 60 l-8 6 M14 60 l0 8 M20 60 l8 6 M-18 60 l-8 6 M-12 60 l0 8 M-6 60 l8 6" stroke="${MB_OL}" stroke-width="3" stroke-linecap="round"/>
      <path d="M-50 -10 Q-40 -50 6 -46 Q50 -40 52 6 Q48 44 0 44 Q-46 40 -50 -10Z" fill="#a9bff0" stroke="${MB_OL}" stroke-width="3.5"/>
      <path d="M-34 10 Q-10 36 20 26 Q0 14 -26 0Z" fill="#eef3ff"/><path d="M-20 -30 q10 -8 20 0 q10 -8 20 0" stroke="#eef3ff" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M-20 -46 Q-30 -76 -6 -70 Q-10 -58 -4 -48" fill="#8aa6e0" stroke="${MB_OL}" stroke-width="2.6"/><path d="M-30 -42 Q-50 -66 -30 -66 Q-28 -54 -22 -46" fill="#8aa6e0" stroke="${MB_OL}" stroke-width="2.6"/>
      <path d="M-48 -18 L-84 -10 Q-78 0 -64 0 L-46 -4Z" fill="#f0a640" stroke="${MB_OL}" stroke-width="2.8" stroke-linejoin="round"/><path d="M-84 -10 Q-86 -4 -80 0" stroke="${MB_OL}" stroke-width="2.4" fill="#c9792a"/>
      ${mbEye(-30, -24, 7.5, '#fff6c0')}<path d="M-44 -36 L-20 -32" stroke="${MB_OL}" stroke-width="4" stroke-linecap="round"/>
      <g class="mb-wind" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"><path d="M60 0 q20 -6 30 4"/><path d="M70 20 q16 -4 24 2"/></g>`],
  splash: [
    () => `<path d="M32 10 Q70 0 76 -24 Q84 6 60 26 Q44 32 30 26Z" fill="#7cc4f4" stroke="${MB_OL}" stroke-width="3"/>
      ${mbLeg(18, 32, 11, 18, '#5aaee8')}${mbLeg(-18, 32, 11, 18, '#5aaee8')}
      <ellipse cx="0" cy="18" rx="42" ry="26" fill="#5aaee8" stroke="${MB_OL}" stroke-width="3.5"/><ellipse cx="-6" cy="26" rx="24" ry="12" fill="#c8ecff"/>
      ${[-34, -20, -6].map((y, k) => `<path d="M${-56 + k * 2} ${y - 6} q-18 -6 -16 -18 q10 2 18 14Z" fill="#ff9ec0" stroke="${MB_OL}" stroke-width="2.4"/>`).join('')}
      ${[-34, -20].map((y, k) => `<path d="M${-4 - k * 2} ${y - 10} q16 -8 20 -18 q-12 0 -20 12Z" fill="#ff9ec0" stroke="${MB_OL}" stroke-width="2.4"/>`).join('')}
      <ellipse cx="-30" cy="-12" rx="32" ry="26" fill="#5aaee8" stroke="${MB_OL}" stroke-width="3.5"/>
      ${mbEye(-44, -18, 6.5)}${mbEye(-22, -20, 6)}<path d="M-56 -2 Q-40 12 -22 0" stroke="${MB_OL}" stroke-width="2.8" fill="none" stroke-linecap="round"/>${mbBlush(-46, -4)}${mbBlush(-16, -6)}
      <circle cx="52" cy="-40" r="5" fill="#c8ecff" stroke="#5aaee8" stroke-width="2"/><circle cx="62" cy="-52" r="3" fill="#c8ecff" stroke="#5aaee8" stroke-width="1.6"/>`,
    () => `<path d="M30 40 Q90 50 110 10 Q120 -30 90 -40 Q110 -10 90 10 Q70 26 40 20Z" fill="#2f86e0" stroke="${MB_OL}" stroke-width="3.4"/>
      <path d="M92 -40 l16 -14 l-4 18 l14 -4 l-12 14Z" fill="#7cc4f4" stroke="${MB_OL}" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M-40 50 Q-10 70 40 46 Q60 30 40 14 Q20 2 0 10 Q-20 18 -40 50Z" fill="#2f86e0" stroke="${MB_OL}" stroke-width="3.5"/>
      <path d="M-26 46 Q0 58 30 42" stroke="#c8ecff" stroke-width="6" fill="none" stroke-linecap="round"/>
      <path d="M-20 20 Q-40 -10 -30 -50 Q-20 -84 -50 -90" stroke="${MB_OL}" stroke-width="38" fill="none" stroke-linecap="round"/><path d="M-20 20 Q-40 -10 -30 -50 Q-20 -84 -50 -90" stroke="#3b96ea" stroke-width="31" fill="none" stroke-linecap="round"/>
      <path d="M-34 10 Q-48 -16 -42 -46" stroke="#c8ecff" stroke-width="8" fill="none" stroke-linecap="round"/>
      ${[[-10, -20], [-2, -46], [-14, -70]].map(([x, y]) => `<path d="M${x} ${y} l16 -6 l-6 14Z" fill="#7cc4f4" stroke="${MB_OL}" stroke-width="2.4" stroke-linejoin="round"/>`).join('')}
      <path d="M-40 -112 Q-30 -130 -14 -124 M-56 -116 Q-60 -136 -46 -138" stroke="${MB_OL}" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M-40 -112 Q-30 -130 -14 -124 M-56 -116 Q-60 -136 -46 -138" stroke="#ffd34d" stroke-width="2.5" fill="none" stroke-linecap="round"/>
      <path d="M-30 -96 Q-36 -122 -62 -116 Q-94 -110 -96 -90 Q-96 -72 -70 -70 Q-40 -70 -30 -96Z" fill="#3b96ea" stroke="${MB_OL}" stroke-width="3.5"/>
      <path d="M-96 -88 Q-80 -80 -66 -84" stroke="${MB_OL}" stroke-width="2.6" fill="none"/><path d="M-90 -84 l2 5 l3 -5 M-80 -82 l2 5 l3 -5" fill="#fff" stroke="${MB_OL}" stroke-width="1.4"/>
      ${mbEye(-66, -100, 7, '#e6fbff')}<path d="M-78 -112 L-56 -108" stroke="${MB_OL}" stroke-width="3.5" stroke-linecap="round"/>`],
  shade: [
    () => `<path d="M32 18 Q66 20 64 -10 Q62 -34 76 -40 Q56 -48 50 -22 Q46 0 30 6Z" fill="#6a48a8" stroke="${MB_OL}" stroke-width="3"/>
      <path d="M70 -40 q6 -8 12 -4 q-2 8 -12 4Z" fill="#b99aff" opacity=".8"/>
      ${mbLeg(18, 30, 12, 26, '#583c8e')}${mbLeg(-20, 30, 12, 26, '#583c8e')}
      <ellipse cx="0" cy="20" rx="38" ry="25" fill="#6a48a8" stroke="${MB_OL}" stroke-width="3.5"/>
      ${mbLeg(8, 32, 13, 24, '#6a48a8')}${mbLeg(-28, 32, 13, 24, '#6a48a8')}
      <path d="M-50 -26 L-46 -62 L-26 -40Z" fill="#6a48a8" stroke="${MB_OL}" stroke-width="3"/><path d="M-46 -36 L-44 -54 L-34 -40Z" fill="#b99aff"/>
      <path d="M-14 -38 L-2 -66 L4 -34Z" fill="#6a48a8" stroke="${MB_OL}" stroke-width="3"/><path d="M-8 -38 L-2 -56 L0 -36Z" fill="#b99aff"/>
      <circle cx="-26" cy="-14" r="28" fill="#6a48a8" stroke="${MB_OL}" stroke-width="3.5"/>
      <path d="M-30 -38 A8 8 0 1 0 -20 -30 A6 6 0 1 1 -30 -38Z" fill="#ffe27a"/>
      ${mbEye(-38, -14, 7, '#ffe27a')}${mbEye(-14, -16, 6.5, '#ffe27a')}<path d="M-46 2 l4 3 l4 -3 l4 3" stroke="${MB_OL}" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M-54 -2 l-14 -2 M-54 4 l-14 4" stroke="#b99aff" stroke-width="2" stroke-linecap="round"/>`,
    () => `<path d="M50 20 Q100 26 98 -20 Q96 -54 120 -66 Q86 -78 78 -36 Q72 -4 46 4Z" fill="#4e3486" stroke="${MB_OL}" stroke-width="3.2"/>
      ${[[104, -70], [118, -58], [96, -84]].map(([x, y]) => `<path d="M${x} ${y} q8 -14 16 -6 q-4 10 -16 6Z" fill="#b99aff" opacity=".75"/>`).join('')}
      ${mbLeg(44, 18, 16, 46, '#3e2a6c')}${mbLeg(-12, 20, 16, 44, '#3e2a6c')}
      <path d="M-44 -8 Q-24 -40 40 -34 Q76 -30 72 6 Q68 38 36 38 L-26 38 Q-54 30 -44 -8Z" fill="#4e3486" stroke="${MB_OL}" stroke-width="3.5"/>
      ${[[0, -14], [26, -6], [44, 14], [12, 14], [-20, 16]].map(([x, y]) => `<path d="M${x} ${y} l2 -5 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2Z" fill="#ffe27a" opacity=".9"/>`).join('')}
      ${mbLeg(54, 22, 17, 44, '#4e3486')}${mbLeg(-2, 24, 17, 42, '#4e3486')}
      <path d="M-62 -50 L-56 -96 L-36 -58Z" fill="#4e3486" stroke="${MB_OL}" stroke-width="3"/><path d="M-56 -66 L-54 -86 L-44 -62Z" fill="#b99aff"/>
      <path d="M-32 -56 L-18 -98 L-10 -52Z" fill="#4e3486" stroke="${MB_OL}" stroke-width="3"/><path d="M-24 -60 L-18 -86 L-14 -56Z" fill="#b99aff"/>
      <path d="M-20 -50 Q0 -46 -6 -24 L-58 0 Q-86 6 -92 -8 Q-94 -22 -80 -30 Q-68 -56 -42 -58 Q-30 -60 -20 -50Z" fill="#4e3486" stroke="${MB_OL}" stroke-width="3.5"/>
      <path d="M-46 -62 A9 9 0 1 0 -34 -52 A7 7 0 1 1 -46 -62Z" fill="#ffe27a"/>
      <ellipse cx="-92" cy="-16" rx="6" ry="5" fill="${MB_OL}"/><path d="M-90 -6 Q-78 2 -64 -4" stroke="${MB_OL}" stroke-width="2.6" fill="none"/><path d="M-84 -4 l2 6 l3 -6" fill="#fff" stroke="${MB_OL}" stroke-width="1.4"/>
      ${mbEye(-64, -34, 7.5, '#ffe27a')}<path d="M-78 -46 L-54 -42" stroke="${MB_OL}" stroke-width="3.5" stroke-linecap="round"/>
      <g class="mb-wisp" fill="#b99aff" opacity=".6"><circle cx="-20" cy="-70" r="4"/><circle cx="70" cy="-50" r="3"/><circle cx="-60" cy="40" r="3"/></g>`],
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
