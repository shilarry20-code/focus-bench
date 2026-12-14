/* ---------- Monster battle: the roster's signature moves ----------
   One signature move (★) for each line in js/gmmonsp.js and one for each legendary, each with its own animation and
   sounds. What each fx does is in act(), util(), strike() and endTurn() in js/gmmon2.js. Loaded after js/gmmonmv.js. */
Object.assign(MB_LIB, {
  // Fire
  'Candle vigil':     {t: 'fire', k: 'util', fmt: 'order', sig: 1, fx: {sig: 'vigil', burn: 3, curse: 3}, tip: 'Burns and jinxes them at once', an: ['vigil', {}], sd: ['chime', 'crackle']},
  'Searing sting':    {t: 'fire', k: 'main', pw: 22, sig: 1, fx: {burn: 3, sear: 1}, tip: 'Burns them, and they can’t heal while they burn', an: ['sting', {}], sd: ['hiss', 'crack']},
  'Lava tunnel':      {t: 'fire', k: 'util', fmt: 'order', sig: 1, fx: {sig: 'tunnel'}, tip: 'Dig under: dodge their next attack, then come up hitting for 24', an: ['tunnel', {}], sd: ['rumble', 'crackle']},
  'Lava burst':       {t: 'fire', k: 'main', pw: 24, hidden: 1, fx: {}, tip: 'Comes up out of the lava tunnel', an: ['tunnelup', {}], sd: ['rumble', 'boom']},
  'Glow trail':       {t: 'fire', k: 'quick', pw: 16, sig: 1, fx: {embers: 1}, tip: 'Leaves embers that burn whoever they switch in', an: ['glowtrail', {}], sd: ['shimmer', 'crackle']},
  'Soot cloud':       {t: 'fire', k: 'util', fmt: 'spot', sig: 1, fx: {sig: 'soot', blind: 3, burn: 3}, tip: 'Their next 3 moves may miss, and they burn', an: ['soot', {}], sd: ['hiss', 'crackle']},
  // Rock
  'Horn quake':       {t: 'rock', k: 'main', pw: 30, sig: 1, fx: {last: 1, pierce: 1}, tip: 'Goes last, but breaks through guards and walls', an: ['hornquake', {}], sd: ['roar', 'boom']},
  'Fortress':         {t: 'rock', k: 'util', fmt: 'build', sig: 1, fx: {sig: 'fort'}, tip: 'Half damage from every hit for 3 turns, and heal 8% a turn', an: ['fortress', {}], sd: ['rumble', 'ring']},
  'Crusher claw':     {t: 'rock', k: 'main', pw: 26, sig: 1, fx: {defDown: 99}, tip: 'Lowers their defense for the rest of the battle', an: ['pincer', {}], sd: ['clatter', 'crunch']},
  'Ancient tide':     {t: 'rock', k: 'sp', pw: 30, sig: 1, fx: {soakC: 1, team: .15}, tip: 'Soaks them and heals your whole team 15%', an: ['ancient', {}], sd: ['drone', 'gush']},
  'Balance stack':    {t: 'rock', k: 'util', fmt: 'order', sig: 1, fx: {sig: 'stack'}, tip: 'Adds a guard each time you use it, up to 3 hits at half damage', an: ['cairn', {}], sd: ['clatter', 'thud']},
  // Ice
  'Emperor’s decree': {t: 'ice', k: 'util', fmt: 'order', sig: 1, fx: {sig: 'decree', wx: 'snow'}, tip: 'Snow for 5 turns, and foes that aren’t Ice lose 5% a turn', an: ['decree', {}], sd: ['ring', 'glint']},
  'Avalanche':        {t: 'ice', k: 'main', pw: 30, sig: 1, fx: {last: 1, avenge: 1}, tip: 'Goes last, and hits 50% harder if they hit you this turn', an: ['avalanche', {}], sd: ['rumble', 'boom']},
  'Crystal dust':     {t: 'ice', k: 'util', fmt: 'match', sig: 1, fx: {sig: 'cdust', sleep: 2, chill: 2}, tip: 'Puts them to sleep and chills them', an: ['crystaldust', {}], sd: ['shimmer', 'glint']},
  'Tusk breaker':     {t: 'ice', k: 'main', pw: 24, sig: 1, fx: {pierce: 1, wreck: 1}, tip: 'Smashes their guards and walls first, then hits', an: ['tusks', {}], sd: ['dash', 'crack']},
  'Six-point flurry': {t: 'ice', k: 'quick', pw: 5, sig: 1, fx: {hits: 4, chillEach: .25}, tip: 'Hits 4 times, and each hit may chill', an: ['flurry', {}], sd: ['glint', 'crack']},
  // Leaf
  'Leaf blade':       {t: 'leaf', k: 'main', pw: 22, sig: 1, fx: {firstCrit: 1}, tip: 'Always a critical hit on a first-try answer', an: ['leafblade', {}], sd: ['swish', 'crack']},
  'Spore burst':      {t: 'leaf', k: 'util', fmt: 'spot', sig: 1, fx: {sig: 'spore', sleep: 2, curse: 3}, tip: 'Puts them to sleep and jinxes them', an: ['sporeburst', {}], sd: ['pop', 'whisper']},
  'Lily pad hop':     {t: 'leaf', k: 'quick', pw: 10, sig: 1, fx: {hop: 1}, tip: 'Hits, then swaps you out without losing the turn; whoever comes in heals 15%', an: ['lilyhop', {}], sd: ['pop', 'splash']},
  'Snap shut':        {t: 'leaf', k: 'main', pw: 24, sig: 1, fx: {trap: 2, trapD: .06, coil: .06}, tip: 'Traps them and drains 6% a turn for 2 turns', an: ['flytrap', {}], sd: ['rustle', 'crunch']},
  'Cotton guard':     {t: 'leaf', k: 'util', fmt: 'match', sig: 1, fx: {sig: 'cotton', guard: 3}, tip: 'Half damage from the next 3 hits', an: ['cotton', {}], sd: ['whisper', 'pop']},
  'Nut cache':        {t: 'leaf', k: 'util', fmt: 'build', sig: 1, fx: {sig: 'nut'}, tip: 'Stores an acorn: the next hit that would knock you out leaves you at 1, and you eat it to heal 25%', an: ['nutcache', {}], sd: ['pluck', 'thud']},
  // Spark
  'Antler bolt':      {t: 'spark', k: 'quick', pw: 18, sig: 1, fx: {prio: 1, focusUp: 1}, tip: 'Goes before other quick moves and adds 1 to your Focus meter', an: ['antler', {}], sd: ['zap', 'crack']},
  'Live wire':        {t: 'spark', k: 'util', fmt: 'match', sig: 1, fx: {sig: 'wire'}, tip: 'For 3 turns, anyone who strikes you may be stunned', an: ['livewire', {}], sd: ['buzz', 'zap']},
  'Flash':            {t: 'spark', k: 'util', fmt: 'spot', sig: 1, fx: {sig: 'bulb', blind: 2}, tip: 'Their next 2 moves may miss, and your Focus meter fills by 1', an: ['bulbflash', {}], sd: ['buzz', 'pop']},
  'Tesla ring':       {t: 'spark', k: 'sp', pw: 30, sig: 1, fx: {stun: 1, onSoak: 2}, tip: 'Stuns them, and hits twice as hard if they are soaked', an: ['tesla', {}], sd: ['buzz', 'boom']},
  'Storm front':      {t: 'spark', k: 'util', fmt: 'order', sig: 1, fx: {sig: 'storm', wx: 'storm'}, tip: 'Thunderstorm for 5 turns: Spark moves hit 20% harder and every hit may stun', an: ['stormfront', {}], sd: ['rumble', 'zap']},
  // Wind
  'Sky glide':        {t: 'wind', k: 'util', fmt: 'match', sig: 1, fx: {sig: 'glide', prio: 1}, tip: 'Rise out of reach for the rest of the turn, then heal 20%', an: ['glide', {}], sd: ['howl', 'shimmer']},
  'Rotor blades':     {t: 'wind', k: 'main', pw: 12, sig: 1, fx: {hits: 2, firstNext: 1}, tip: 'Hits twice, then you move first next turn', an: ['rotor', {}], sd: ['whoosh', 'swish']},
  'Sandstorm':        {t: 'wind', k: 'util', fmt: 'order', sig: 1, fx: {sig: 'sand', wx: 'sand'}, tip: 'Sand for 5 turns: foes that aren’t Rock or Wind lose 6% a turn and may miss', an: ['sandstorm', {}], sd: ['howl', 'hiss']},
  'Thousand cranes':  {t: 'wind', k: 'sp', pw: 26, sig: 1, fx: {team: .2, teamGuard: 1}, tip: 'Heals your whole team 20% and gives each a guard', an: ['cranes', {}], sd: ['rustle', 'shimmer']},
  'Calming chime':    {t: 'wind', k: 'util', fmt: 'spot', sig: 1, fx: {sig: 'chime'}, tip: 'Clears every status on your team and heals 15%', an: ['chime', {}], sd: ['chime', 'shimmer']},
  // Water
  'Breach':           {t: 'water', k: 'main', pw: 32, sig: 1, fx: {last: 1, hpPow: 1}, tip: 'Goes last, and hits harder the more health you have left', an: ['breach', {}], sd: ['gush', 'boom']},
  'Wave ride':        {t: 'water', k: 'quick', pw: 18, sig: 1, fx: {prio: 1, firstNext: 1}, tip: 'Goes before other quick moves, and you go first next turn too', an: ['surf', {}], sd: ['gush', 'splash']},
  'Glow sting':       {t: 'water', k: 'quick', pw: 14, sig: 1, fx: {stunC: .3}, tip: '30% chance to stun', an: ['jellysting', {}], sd: ['shimmer', 'zap']},
  'Lance charge':     {t: 'water', k: 'main', pw: 28, sig: 1, fx: {pierce: 1, firstCrit: 1}, tip: 'Breaks guards, and is a critical hit on a first-try answer', an: ['lance', {}], sd: ['dash', 'crack']},
  'Ink hex':          {t: 'water', k: 'util', fmt: 'spot', sig: 1, fx: {sig: 'ink', blind: 3, curse: 3}, tip: 'Their next 3 moves may miss, and they are jinxed', an: ['inkhex', {}], sd: ['splash', 'whisper']},
  'Rain blessing':    {t: 'water', k: 'util', fmt: 'match', sig: 1, fx: {sig: 'bless', wx: 'rain'}, tip: 'Rain for 5 turns, and your team heals 6% each turn', an: ['blessing', {}], sd: ['chime', 'splash']},
  // Shadow
  'Echo screech':     {t: 'shadow', k: 'util', fmt: 'spot', sig: 1, fx: {sig: 'screech'}, tip: 'They can’t use techniques or specials for 2 turns', an: ['screech', {}], sd: ['howl', 'crack']},
  'Royal haunt':      {t: 'shadow', k: 'sp', pw: 28, sig: 1, fx: {curse: 99, drain: 1}, tip: 'Jinxes them for the rest of the battle and heals you half the damage', an: ['haunt', {}], sd: ['drone', 'whisper']},
  'Silent swoop':     {t: 'shadow', k: 'main', pw: 24, sig: 1, fx: {prio: 5, unguard: 1}, tip: 'Always goes first and can’t be guarded', an: ['swoop', {}], sd: [null, 'crunch']},
  'Web snare':        {t: 'shadow', k: 'util', fmt: 'match', sig: 1, fx: {sig: 'web', trap: 3}, tip: 'Traps them and slows them, and whoever they switch to is caught too', an: ['web', {}], sd: ['whisper', 'pluck']},
  'Surprise bite':    {t: 'shadow', k: 'main', pw: 30, sig: 1, fx: {fresh: 2}, tip: 'Double damage on its first turn out', an: ['chestbite', {}], sd: ['clatter', 'crunch']},
  // the legendaries
  'Verdant gale':     {t: 'leaf', k: 'sp', pw: 36, sig: 1, fx: {team: .2, wash: 1}, tip: 'Heals your whole team 20% and blows away their boosts and shields', an: ['verdant', {}], sd: ['howl', 'shimmer']},
  'Island shell':     {t: 'water', k: 'util', fmt: 'build', sig: 1, fx: {sig: 'ishell', guard: 3}, tip: 'Half damage from the next 3 hits, and heal 10% each turn the shell holds', an: ['islandshell', {}], sd: ['rumble', 'gush']},
  'Crystal breath':   {t: 'ice', k: 'sp', pw: 36, sig: 1, fx: {cbreath: 1}, tip: 'Freezes them; an Ice monster’s defense drops for the battle instead', an: ['crystalbreath', {}], sd: ['roar', 'crack']},
  'Sunburst':         {t: 'fire', k: 'sp', pw: 38, sig: 1, fx: {burn: 3, rise: 1}, tip: 'Burns them, and once a battle it rises again at half health after a knockout', an: ['sunburst', {}], sd: ['rise', 'boom']},
  'Total eclipse':    {t: 'shadow', k: 'sp', pw: 36, sig: 1, fx: {eclipse: 1}, tip: 'They lose their next turn and their whole Focus meter', an: ['totaleclipse', {}], sd: ['drone', 'boom']},
  'Sky serpent':      {t: 'spark', k: 'sp', pw: 38, sig: 1, fx: {prio: 5, stun: 1}, tip: 'Always goes first and stuns them', an: ['skyserpent', {}], sd: ['roar', 'zap']},
});

/* ---------- their animations: each one draws the creature's own idea, so none looks like another ---------- */
(() => {
const P = t => MB_PAL[t];
const OL = '#2a2230';
// a point between two points, f of the way
const lerp = (p, q, f) => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];
// a small flame for candles and embers
const flame = (s, c1, c2) => `<path d="M0 ${-20 * s} C${10 * s} ${-8 * s} ${9 * s} ${4 * s} 0 ${6 * s} C${-9 * s} ${4 * s} ${-10 * s} ${-8 * s} 0 ${-20 * s}Z" fill="${c1}"/><path d="M0 ${-12 * s} C${5 * s} ${-4 * s} ${4 * s} ${3 * s} 0 ${4 * s} C${-4 * s} ${3 * s} ${-5 * s} ${-4 * s} 0 ${-12 * s}Z" fill="${c2}"/>`;
const crane = s => `<g transform="scale(${s})"><path d="M-26 4 L0 -6 L26 4 L0 0Z" fill="#fff" stroke="#8aa0c8" stroke-width="2"/><path d="M-4 -2 L-14 -26 L4 -4Z" fill="#f4f7ff" stroke="#8aa0c8" stroke-width="2"/><path d="M2 -2 L16 -24 L8 -2Z" fill="#e6ecfa" stroke="#8aa0c8" stroke-width="2"/><path d="M22 3 L34 -10 L30 4Z" fill="#fff" stroke="#8aa0c8" stroke-width="2"/></g>`;
// a whole web, centred
const web = r => { let d = ''; for (let i = 0; i < 8; i++){ const g = i * Math.PI / 4; d += `M0 0 L${(Math.cos(g) * r).toFixed(1)} ${(Math.sin(g) * r).toFixed(1)} `; }
  for (let k = 1; k <= 4; k++){ const rr = r * k / 4; d += 'M' + Array.from({length: 9}, (_, i) => { const g = i * Math.PI / 4; return `${(Math.cos(g) * rr).toFixed(1)} ${(Math.sin(g) * rr).toFixed(1)}`; }).join(' L') + ' '; }
  return `<path d="${d}" stroke="#eae6f5" stroke-width="2.5" fill="none" opacity=".95"/>`; };

Object.assign(MB_ANIM, {
  /* ---- fire ---- */
  // Candle vigil: five candles light up in a ring around them, then their wax drips purple and the flames flare
  vigil(L, c){ const {b, t, gb} = c, p = P(t);
    for (let i = 0; i < 5; i++){ const g = -Math.PI / 2 + i * 2 * Math.PI / 5, x = b[0] + Math.cos(g) * 110, y = gb - 20 + Math.sin(g) * 30,
      el = MBA.pin(L, x, y, `<rect x="-8" y="-28" width="16" height="30" rx="3" fill="#f3e6c8" stroke="${OL}" stroke-width="2.5"/><path d="M-8 -26 q4 8 8 0 q4 10 8 0" fill="#9b6bd1"/><g transform="translate(0 -30)">${flame(.9, p[1], p[2])}</g>`);
      MBA.run(el, [{transform: 'translate(0px,20px) scale(.4)', opacity: 0}, {transform: 'translate(0px,0px) scale(1)', opacity: 1, offset: .25}, {transform: 'translate(0px,0px) scale(1.08)', opacity: 1, offset: .7}, {transform: 'translate(0px,-10px) scale(.9)', opacity: 0}], 1300, {delay: i * 90}); }
    setTimeout(() => { MB_ANIM.curse(L, {...c, t: 'shadow', o: {rings: 1}}); MBA.flash(L, p[0], 500, .3); }, 700);
    return {hit: 760, end: 1550}; },
  // Searing sting: a curled scorpion tail rises over the attacker and stabs down, red-hot at the tip
  sting(L, c){ const {a, b, t, dir, self} = c, p = P(t), top = [lerp(a, b, .5)[0], Math.min(a[1], b[1]) - 170];
    const tail = MBA.pin(L, a[0], a[1] - 40, `<path d="M0 0 C${-dir * 30} -60 ${dir * 10} -120 ${dir * 60} -120" stroke="#b5452a" stroke-width="16" fill="none" stroke-linecap="round"/><path d="M0 0 C${-dir * 30} -60 ${dir * 10} -120 ${dir * 60} -120" stroke="#e8834a" stroke-width="7" fill="none" stroke-dasharray="6 10" stroke-linecap="round"/>`);
    MBA.run(tail, [{transform: 'scale(.3)', opacity: 0}, {transform: 'scale(1)', opacity: 1, offset: .3}, {transform: 'scale(1)', opacity: 1, offset: .7}, {transform: 'scale(1)', opacity: 0}], 900);
    const tip = MBA.pin(L, 0, 0, `<path d="M0 -22 L12 6 L0 2 L-12 6Z" fill="${p[1]}" stroke="${p[0]}" stroke-width="3"/><circle r="9" cy="-4" fill="${p[2]}" opacity=".8"/>`);
    MBA.run(tip, [{transform: MBA.T(a[0] + dir * 60, a[1] - 160, 0, .6), opacity: 0}, {transform: MBA.T(top[0], top[1], dir * 90, 1), opacity: 1, offset: .45}, {transform: MBA.T(b[0], b[1] - 10, dir * 160, 1.3), offset: .8}, {transform: MBA.T(b[0], b[1], dir * 170, 1), opacity: 0}], 820, {ease: 'ease-in'});
    MBA.glow(self, p[0], 700);
    setTimeout(() => { MBA.rings(L, b, p[1], 3, 0, 80); MB_ANIM.burst(L, {...c, o: {n: 6}}); }, 660);
    return {hit: 660, end: 1050}; },
  // Lava tunnel: it sinks into the ground and leaves a glowing, cracked mound behind
  tunnel(L, c){ const {a, t, ga, self} = c, p = P(t);
    if (self && self.animate) self.animate([{transform: 'translate(0,0)', opacity: 1}, {transform: 'translate(0px,-16px)', opacity: 1, offset: .2}, {transform: 'translate(0px,90px)', opacity: 0, offset: .7}, {transform: 'translate(0px,90px)', opacity: 0, offset: .99}, {transform: 'translate(0,0)', opacity: .35}], {duration: 1200, easing: 'ease-in'});
    const mound = MBA.pin(L, a[0], ga - 4, `<path d="M-80 0 Q-40 -34 0 -38 Q40 -34 80 0Z" fill="#7a4a2e" stroke="${OL}" stroke-width="4"/><path d="M-40 -6 l14 -16 l10 8 l16 -18 M14 -8 l12 -14 l14 10" stroke="${p[1]}" stroke-width="4" fill="none"/>`);
    MBA.run(mound, [{transform: 'scale(.2, 0)', opacity: 0}, {transform: 'scale(1, 1)', opacity: 1, offset: .5}, {transform: 'scale(1, 1)', opacity: 1, offset: .9}, {transform: 'scale(1, .8)', opacity: 0}], 1400, {delay: 300});
    mbDust(L, a[0], ga - 10, 8, c.dir, 200);
    return {hit: 600, end: 1500}; },
  // Lava burst: cracks race along the ground to them, then a column of magma bursts up underneath
  tunnelup(L, c){ const {a, b, t, ga, gb} = c, p = P(t);
    for (let i = 0; i < 6; i++){ const q = lerp([a[0], ga], [b[0], gb], i / 6), el = MBA.pin(L, q[0], q[1] + 4, `<path d="M-20 0 l10 -6 l8 4 l12 -8 l10 6" stroke="${p[0]}" stroke-width="5" fill="none"/><path d="M-20 0 l10 -6 l8 4 l12 -8 l10 6" stroke="${p[2]}" stroke-width="2" fill="none"/>`);
      MBA.run(el, [{opacity: 0}, {opacity: 1, offset: .2}, {opacity: 1, offset: .7}, {opacity: 0}], 900, {delay: i * 70}); }
    setTimeout(() => { const col = MBA.pin(L, b[0], gb + 6, `<path d="M-44 0 Q-30 -120 -10 -230 Q0 -250 10 -230 Q30 -120 44 0Z" fill="${p[0]}" stroke="${OL}" stroke-width="4"/><path d="M-22 0 Q-12 -110 0 -200 Q12 -110 22 0Z" fill="${p[1]}"/><path d="M-8 0 Q0 -80 8 0Z" fill="${p[2]}"/>`);
      MBA.run(col, [{transform: 'scale(1, 0)'}, {transform: 'scale(1.1, 1.05)', offset: .3}, {transform: 'scale(1, 1)', offset: .65}, {transform: 'scale(.6, 0)', opacity: 0}], 800);
      MBA.shake(L, 400, 0, 10); MB_ANIM.burst(L, {...c, o: {n: 12, big: 1}}); }, 460);
    return {hit: 560, end: 1300}; },
  // Glow trail: fireflies loop over to them and leave little embers glowing on their ground
  glowtrail(L, c){ const {a, b, t, gb} = c, p = P(t);
    for (let i = 0; i < 6; i++){ const el = MBA.add(L, `<circle r="12" fill="${p[2]}" opacity=".35"/><circle r="5" fill="#fff8b0"/>`), k = i * .5;
      const kf = Array.from({length: 7}, (_, j) => { const f = j / 6, q = lerp(a, b, f); return {transform: `translate(${(q[0] + Math.sin(f * 9 + k) * 40).toFixed(1)}px, ${(q[1] - 60 * Math.sin(f * Math.PI) + Math.cos(f * 9 + k) * 30).toFixed(1)}px)`, opacity: j === 6 ? 0 : 1}; });
      MBA.go(el, kf, 760, {delay: i * 60, ease: 'linear'}); }
    setTimeout(() => { for (let i = 0; i < 7; i++){ const e = MBA.pin(L, b[0] - 120 + i * 40, gb - 2, flame(.55, p[0], p[1]));
      MBA.run(e, [{transform: 'scale(0)', opacity: 0}, {transform: 'scale(1)', opacity: 1, offset: .3}, {transform: 'scale(.8)', opacity: .8, offset: .8}, {transform: 'scale(.5)', opacity: 0}], 1100, {delay: i * 40}); } }, 700);
    return {hit: 720, end: 1500}; },
  // Soot cloud: black puffs roll over them with sparks winking inside
  soot(L, c){ const {a, b, t} = c, p = P(t);
    for (let i = 0; i < 10; i++){ const x = b[0] + (Math.random() - .5) * 170, y = b[1] + (Math.random() - .5) * 110, el = MBA.pin(L, x, y, `<circle r="${26 + Math.random() * 24}" fill="#2c2630" opacity=".85"/><circle r="4" cx="${(Math.random() - .5) * 30}" cy="${(Math.random() - .5) * 30}" fill="${p[1]}"/>`);
      MBA.run(el, [{transform: `translate(${(a[0] - x) * .6}px,${(a[1] - y) * .6}px) scale(.2)`, opacity: 0}, {transform: 'translate(0px,0px) scale(1)', opacity: .9, offset: .45}, {transform: 'translate(0px,-24px) scale(1.25)', opacity: 0}], 1200, {delay: i * 45}); }
    setTimeout(() => MB_ANIM.burst(L, {...c, o: {n: 5}}), 650);
    return {hit: 560, end: 1350}; },

  /* ---- rock ---- */
  // Horn quake: it rears up and stomps, and a horn-shaped shockwave tears along the ground and through any wall
  hornquake(L, c){ const {a, b, t, gb, ga, self, dir} = c, p = P('rock');
    if (self && self.animate) self.animate([{transform: 'translate(0,0) rotate(0deg)'}, {transform: `translate(0px,-40px) rotate(${-dir * 10}deg)`, offset: .35}, {transform: 'translate(0px,6px) rotate(0deg)', offset: .5}, {transform: 'translate(0,0)'}], {duration: 900, easing: 'ease-in'});
    setTimeout(() => { MBA.shake(L, 500, 0, 12);
      for (let i = 0; i < 5; i++){ const q = lerp([a[0], ga], [b[0], gb], .2 + i * .18), el = MBA.pin(L, q[0], q[1] + 4, `<path d="M-26 0 Q-6 -50 ${dir * 10} -70 Q4 -40 26 0Z" fill="${p[1]}" stroke="${p[0]}" stroke-width="4"/>`);
        MBA.run(el, [{transform: 'scale(1, 0)'}, {transform: 'scale(1, 1.1)', offset: .4}, {transform: 'scale(.8, 0)'}], 520, {delay: i * 70}); }
      const wall = MBA.pin(L, b[0] - dir * 70, b[1], `<rect x="-10" y="-70" width="20" height="140" rx="6" fill="#c9e6ff" fill-opacity=".5" stroke="#fff" stroke-width="4"/>`);
      MBA.run(wall, [{opacity: .9}, {opacity: .9, offset: .5}, {transform: 'scale(1.4, .2) rotate(20deg)', opacity: 0}], 500, {delay: 300}); }, 380);
    return {hit: 760, end: 1300}; },
  // Fortress: mossy battlements rise around it, stone by stone, with moss sprouting on top
  fortress(L, c){ const {a, t, ga} = c, p = P('rock');
    const wall = (x, w, h, d) => { const el = MBA.pin(L, x, ga + 4, `<path d="M${-w / 2} 0 V${-h} h${w / 5} v-14 h${w / 5} v14 h${w / 5} v-14 h${w / 5} v14 h${w / 5} V0Z" fill="${p[1]}" stroke="${OL}" stroke-width="4"/><path d="M${-w / 2} ${-h + 2} q${w / 4} -12 ${w / 2} 0 q${w / 4} -12 ${w / 2} 0" fill="#5fae3a" stroke="#2f7a24" stroke-width="2"/><path d="M${-w / 3} ${-h / 2} h${w / 4} M${w / 8} ${-h / 3} h${w / 4}" stroke="${p[0]}" stroke-width="3"/>`);
      MBA.run(el, [{transform: 'translate(0px,40px) scale(1, 0)', opacity: 0}, {transform: 'translate(0px,0px) scale(1, 1.05)', opacity: 1, offset: .3}, {transform: 'scale(1, 1)', opacity: 1, offset: .85}, {transform: 'scale(1, 1)', opacity: 0}], 1500, {delay: d}); };
    wall(a[0] - 110, 70, 110, 0); wall(a[0] + 110, 70, 110, 120); wall(a[0], 120, 70, 240);
    MBA.rings(L, [a[0], ga - 30], '#5fae3a', 2, 500, 140);
    return {hit: 400, end: 1700}; },
  // Crusher claw: two huge pincer halves swing shut on them and crack
  pincer(L, c){ const {b, t} = c, p = P('rock'), half = s => `<path d="M0 0 C${s * 30} -10 ${s * 90} -60 ${s * 120} -20 C${s * 100} -40 ${s * 70} -24 ${s * 60} 0Z" fill="#c4632f" stroke="${OL}" stroke-width="5"/><path d="M${s * 70} -18 l${s * 10} 10 l${s * 10} -12 l${s * 10} 10" stroke="#fff3dc" stroke-width="3" fill="none"/>`;
    [-1, 1].forEach(s => { const el = MBA.pin(L, b[0] + s * 130, b[1] + 10, half(-s));
      MBA.run(el, [{transform: `rotate(${s * -50}deg)`, opacity: 0}, {transform: `rotate(${s * -50}deg)`, opacity: 1, offset: .3}, {transform: 'rotate(0deg)', opacity: 1, offset: .55}, {transform: 'rotate(4deg)', opacity: 1, offset: .8}, {transform: 'rotate(0deg)', opacity: 0}], 900, {ease: 'ease-in'}); });
    setTimeout(() => { MBA.shake(L, 300, 0, 8); const k = MBA.pin(L, b[0], b[1], `<path d="M-30 -40 l18 30 l-10 10 l22 40 M20 -36 l-8 26 l14 8 l-10 30" stroke="#fff" stroke-width="5" fill="none"/>`); MBA.run(k, [{opacity: 0}, {opacity: 1, offset: .2}, {opacity: 0}], 500); }, 500);
    return {hit: 500, end: 1000}; },
  // Ancient tide: a spiral fossil glows above them and pours old seawater down; your side gets green sparkles
  ancient(L, c){ const {a, b, t} = c, p = P('water');
    let d = 'M0 0'; for (let i = 1; i < 40; i++){ const g = i * .45, r = 2 + i * 1.6; d += ` L${(Math.cos(g) * r).toFixed(1)} ${(Math.sin(g) * r).toFixed(1)}`; }
    const shell = MBA.pin(L, b[0], b[1] - 170, `<circle r="68" fill="#e8dcc8" stroke="${OL}" stroke-width="5"/><path d="${d}" stroke="#8a7458" stroke-width="6" fill="none" stroke-linecap="round"/>`);
    MBA.run(shell, [{transform: 'scale(0) rotate(-180deg)', opacity: 0}, {transform: 'scale(1) rotate(0deg)', opacity: 1, offset: .35}, {transform: 'scale(1) rotate(40deg)', opacity: 1, offset: .75}, {transform: 'scale(.6) rotate(60deg)', opacity: 0}], 1400);
    setTimeout(() => MB_ANIM.rain(L, {...c, t: 'water', o: {soft: 1, big: 1}}), 520);
    setTimeout(() => MB_ANIM.heal(L, c), 700);
    return {hit: 1000, end: 1800}; },
  // Balance stack: stones stack themselves one on another beside it, wobble, and settle
  cairn(L, c){ const {a, ga, dir} = c, p = P('rock'), x = a[0] + dir * 100;
    for (let i = 0; i < 4; i++){ const w = 60 - i * 12, el = MBA.pin(L, x, ga - 12 - i * 26, `<ellipse rx="${w / 2}" ry="13" fill="${[p[1], '#a79b8a', p[2], '#93877a'][i]}" stroke="${OL}" stroke-width="4"/>`);
      MBA.run(el, [{transform: 'translate(0px,-160px)', opacity: 0}, {transform: 'translate(0px,0px)', opacity: 1, offset: .25}, {transform: `translate(0px,0px) rotate(${i % 2 ? 6 : -6}deg)`, offset: .35}, {transform: 'rotate(0deg)', opacity: 1, offset: .85}, {opacity: 0}], 1400, {delay: i * 140, ease: 'ease-in'});
      mbSound('thud', 'rock', 350 + i * 140); }
    MBA.rings(L, [x, ga - 60], p[1], 1, 900, 90);
    return {hit: 700, end: 1650}; },

  /* ---- ice ---- */
  // Emperor's decree: an ice crown rises over it and the snow sweeps in on its word
  decree(L, c){ const {a, t, self} = c, p = P('ice');
    const crown = MBA.pin(L, a[0], a[1] - 150, `<path d="M-50 20 L-50 -10 L-28 8 L-14 -28 L0 4 L14 -28 L28 8 L50 -10 L50 20Z" fill="${p[1]}" stroke="#fff" stroke-width="4"/><circle cy="-30" cx="-14" r="5" fill="#fff"/><circle cy="-30" cx="14" r="5" fill="#fff"/><rect x="-50" y="16" width="100" height="10" fill="#fff"/>`);
    MBA.run(crown, [{transform: 'translate(0px,60px) scale(.4)', opacity: 0}, {transform: 'translate(0px,0px) scale(1)', opacity: 1, offset: .3}, {transform: 'scale(1.05)', opacity: 1, offset: .7}, {transform: 'translate(0px,-20px)', opacity: 0}], 1300);
    MBA.glow(self, '#9fe4ff', 1200, 20);
    setTimeout(() => MB_ANIM.weather(L, {...c, o: {wx: 'snow'}}), 500);
    return {hit: 600, end: 1800}; },
  // Avalanche: a wall of snow slides down the slope over them, chunks tumbling
  avalanche(L, c){ const {b, gb, dir} = c, p = P('ice'), sx = b[0] + dir * 260;
    const slab = MBA.pin(L, 0, 0, `<path d="M-120 40 Q-80 -60 0 -70 Q80 -60 120 40Z" fill="#f4fbff" stroke="#9fc8e0" stroke-width="5"/><circle cx="-40" cy="-20" r="18" fill="#fff"/><circle cx="30" cy="-34" r="22" fill="#fff"/>`);
    MBA.run(slab, [{transform: MBA.T(sx, b[1] - 300, 0, .6), opacity: 0}, {transform: MBA.T(sx - dir * 120, b[1] - 160, -dir * 10, .9), opacity: 1, offset: .3}, {transform: MBA.T(b[0], b[1], 0, 1.2), opacity: 1, offset: .65}, {transform: MBA.T(b[0] - dir * 60, gb, 0, 1.4), opacity: 0}], 1000, {ease: 'ease-in'});
    for (let i = 0; i < 8; i++){ const el = MBA.pin(L, 0, 0, `<circle r="${8 + Math.random() * 12}" fill="#fff" stroke="#9fc8e0" stroke-width="3"/>`);
      MBA.run(el, [{transform: MBA.T(sx + (Math.random() - .5) * 80, b[1] - 260, 0, .5), opacity: 0}, {transform: MBA.T(b[0] + (Math.random() - .5) * 200, gb - Math.random() * 30, 360, 1), opacity: 1, offset: .8}, {opacity: 0}], 1000, {delay: 150 + i * 50, ease: 'ease-in'}); }
    setTimeout(() => MBA.shake(L, 500, 0, 12), 640);
    return {hit: 660, end: 1250}; },
  // Crystal dust: glittering diamond dust drifts down onto them, then sleepy bubbles rise
  crystaldust(L, c){ const {a, b} = c, p = P('ice');
    for (let i = 0; i < 18; i++){ const x = b[0] + (Math.random() - .5) * 200, el = MBA.pin(L, x, b[1] - 200, `<path d="M0 -7 L3 0 L0 7 L-3 0Z" fill="#fff" stroke="${p[1]}" stroke-width="1.5"/>`);
      MBA.run(el, [{transform: 'translate(0px,0px) rotate(0deg)', opacity: 0}, {transform: `translate(${(Math.random() - .5) * 40}px,100px) rotate(180deg)`, opacity: 1, offset: .5}, {transform: `translate(${(Math.random() - .5) * 60}px,${190 + Math.random() * 30}px) rotate(360deg)`, opacity: 0}], 1200, {delay: i * 35, ease: 'linear'}); }
    setTimeout(() => { for (let i = 0; i < 3; i++){ const z = MBA.pin(L, b[0] + 40 + i * 18, b[1] - 60 - i * 26, `<text font-family="'Archivo Black', sans-serif" font-size="${22 + i * 6}" fill="#fff" stroke="${p[0]}" stroke-width="2">z</text>`);
      MBA.run(z, [{transform: 'translate(0px,10px)', opacity: 0}, {transform: 'translate(0px,0px)', opacity: 1, offset: .4}, {transform: 'translate(10px,-20px)', opacity: 0}], 800, {delay: i * 150}); } }, 800);
    return {hit: 700, end: 1700}; },
  // Tusk breaker: two curved tusks drive forward and shatter whatever shield is there
  tusks(L, c){ const {a, b, self, dir} = c, p = P('ice'), dx = (b[0] - a[0]) * .55, dy = (b[1] - a[1]) * .55;
    if (self && self.animate) self.animate([{transform: 'translate(0,0)'}, {transform: `translate(${-dir * 30}px,4px)`, offset: .3}, {transform: `translate(${dx}px,${dy}px)`, offset: .55}, {transform: 'translate(0,0)'}], {duration: 900, easing: 'ease-in-out'});
    [-1, 1].forEach(s => { const el = MBA.pin(L, 0, 0, `<path d="M0 0 C${dir * 40} ${s * 10} ${dir * 80} ${s * 6} ${dir * 100} ${-30}" stroke="#fffaf0" stroke-width="14" fill="none" stroke-linecap="round"/><path d="M0 0 C${dir * 40} ${s * 10} ${dir * 80} ${s * 6} ${dir * 100} ${-30}" stroke="${p[1]}" stroke-width="4" fill="none" stroke-linecap="round"/>`);
      MBA.run(el, [{transform: MBA.T(a[0], a[1] + s * 20, 0, .6), opacity: 0}, {transform: MBA.T(a[0] + dx * .9, a[1] + dy + s * 20, 0, 1), opacity: 1, offset: .55}, {transform: MBA.T(a[0] + dx, a[1] + dy + s * 20, 0, 1), opacity: 0}], 900, {ease: 'ease-in-out'}); });
    setTimeout(() => { for (let i = 0; i < 10; i++){ const g = Math.random() * Math.PI * 2, el = MBA.pin(L, b[0], b[1], `<path d="M0 -10 L6 4 L-6 4Z" fill="#dff4ff" stroke="#fff" stroke-width="2"/>`);
      MBA.run(el, [{transform: 'translate(0px,0px) rotate(0deg)'}, {transform: `translate(${Math.cos(g) * 120}px,${Math.sin(g) * 90}px) rotate(300deg)`, opacity: 0}], 520); } }, 480);
    return {hit: 500, end: 1000}; },
  // Six-point flurry: six-pointed snowflakes spin in one after another
  flurry(L, c){ const {a, b} = c, p = P('ice'), n = c.n || 4, flake = `<g stroke="#fff" stroke-width="4" stroke-linecap="round">${[0, 60, 120].map(r => `<path d="M0 -18 V18" transform="rotate(${r})"/>`).join('')}</g><g stroke="${p[1]}" stroke-width="2">${[0, 60, 120, 180, 240, 300].map(r => `<path d="M0 -12 l-5 -5 M0 -12 l5 -5" transform="rotate(${r})"/>`).join('')}</g>`;
    for (let i = 0; i < n; i++){ const dy = (i % 2 ? 1 : -1) * 24, el = MBA.pin(L, 0, 0, flake);
      MBA.run(el, [{transform: MBA.T(a[0], a[1] + dy, 0, .4)}, {transform: MBA.T(b[0] + (i % 2 ? 16 : -16), b[1] + dy * .5, 540, 1.1)}], 360, {delay: i * 130, ease: 'ease-in'}); }
    return {hit: 360, end: 520 + (n - 1) * 130, beats: Array.from({length: n}, (_, i) => 360 + i * 130)}; },

  /* ---- leaf ---- */
  // Leaf blade: one great leaf swings like a sword in a wide arc, leaving green afterimages
  leafblade(L, c){ const {b, dir} = c, p = P('leaf'), blade = `<path d="M0 0 Q30 -30 0 -150 Q-30 -30 0 0Z" fill="${p[1]}" stroke="${p[0]}" stroke-width="4"/><path d="M0 -4 V-140" stroke="${p[0]}" stroke-width="3"/>`;
    for (let i = 0; i < 4; i++){ const el = MBA.pin(L, b[0], b[1] + 60, `<g opacity="${i ? .35 : 1}">${blade}</g>`);
      MBA.run(el, [{transform: `rotate(${-dir * 80}deg)`, opacity: 0}, {transform: `rotate(${-dir * 70}deg)`, opacity: 1, offset: .15}, {transform: `rotate(${dir * 80}deg)`, opacity: 1, offset: .6}, {transform: `rotate(${dir * 90}deg)`, opacity: 0}], 620, {delay: i * 40, ease: 'ease-in'}); }
    setTimeout(() => MB_ANIM.slash(L, {...c, o: {big: 1}}), 300);
    return {hit: 380, end: 900}; },
  // Spore burst: a mushroom pops up by them and bursts into a cloud of sleepy, jinxed spores
  sporeburst(L, c){ const {b, gb} = c, sh = MBA.pin(L, b[0] - c.dir * 90, gb + 4, `<rect x="-12" y="-46" width="24" height="46" rx="8" fill="#f3ead8" stroke="${OL}" stroke-width="4"/><path d="M-50 -40 Q0 -110 50 -40Z" fill="#b8429a" stroke="${OL}" stroke-width="4"/><circle cx="-20" cy="-60" r="8" fill="#fff"/><circle cx="16" cy="-70" r="6" fill="#fff"/>`);
    MBA.run(sh, [{transform: 'scale(0)'}, {transform: 'scale(1.15)', offset: .25}, {transform: 'scale(1)', offset: .45}, {transform: 'scale(1.3, .6)', offset: .55}, {transform: 'scale(0)', opacity: 0}], 900);
    setTimeout(() => { MB_ANIM.cloud(L, {...c, o: {col: '#d9b8e8', spores: 1}}); MB_ANIM.curse(L, {...c, t: 'shadow', o: {}}); }, 480);
    return {hit: 700, end: 1550}; },
  // Lily pad hop: a lily pad appears under it, it hops over in an arc, and a ripple spreads where it lands
  lilyhop(L, c){ const {a, b, ga, gb, self} = c, dx = (b[0] - a[0]) * .75, dy = (b[1] - a[1]) * .75;
    const pad = (x, y, d) => { const el = MBA.pin(L, x, y, `<ellipse rx="56" ry="16" fill="#4caf3f" stroke="#2f7a24" stroke-width="4"/><path d="M0 0 L50 -6" stroke="#2f7a24" stroke-width="3"/><circle cx="-24" cy="-6" r="7" fill="#ffb3d1"/>`);
      MBA.run(el, [{transform: 'scale(0)', opacity: 0}, {transform: 'scale(1)', opacity: 1, offset: .25}, {transform: 'scale(1)', opacity: 1, offset: .8}, {opacity: 0}], 1100, {delay: d}); };
    pad(a[0], ga - 2, 0); pad(b[0], gb - 2, 250);
    if (self && self.animate) self.animate([{transform: 'translate(0,0)'}, {transform: `translate(${dx / 2}px,${dy / 2 - 120}px)`, offset: .3}, {transform: `translate(${dx}px,${dy}px)`, offset: .5}, {transform: `translate(${dx / 2}px,${dy / 2 - 90}px)`, offset: .75}, {transform: 'translate(0,0)'}], {duration: 1000, easing: 'ease-in-out'});
    setTimeout(() => { MBA.rings(L, [b[0], gb - 4], '#8fd4ff', 3, 0, 90); MB_ANIM.burst(L, {...c, t: 'water', o: {n: 6}}); }, 500);
    return {hit: 500, end: 1100}; },
  // Snap shut: a flytrap's two jaws hinge up from the ground and clamp shut around them
  flytrap(L, c){ const {b, gb} = c, jaw = s => `<path d="M0 0 C${s * 20} -60 ${s * 70} -120 ${s * 10} -150 C${s * 50} -110 ${s * 50} -50 0 0Z" fill="#6fbf3a" stroke="${OL}" stroke-width="5"/><path d="M${s * 6} -10 C${s * 24} -60 ${s * 50} -110 ${s * 14} -140" stroke="#e05a7a" stroke-width="10" fill="none"/>${[30, 60, 90, 120].map(y => `<path d="M${s * (14 + y * .1)} ${-y} l${-s * 16} -4 l${s * 16} -6" fill="#fff" stroke="${OL}" stroke-width="2"/>`).join('')}`;
    [-1, 1].forEach(s => { const el = MBA.pin(L, b[0] + s * 40, gb + 8, jaw(s));
      MBA.run(el, [{transform: `rotate(${s * 60}deg) scale(.6)`, opacity: 0}, {transform: `rotate(${s * 55}deg) scale(1)`, opacity: 1, offset: .35}, {transform: `rotate(${-s * 8}deg) scale(1)`, opacity: 1, offset: .55}, {transform: `rotate(${-s * 6}deg) scale(1)`, opacity: 1, offset: .85}, {transform: `rotate(${s * 20}deg)`, opacity: 0}], 1100, {ease: 'ease-in'}); });
    setTimeout(() => MBA.shake(L, 300, 0, 7), 600);
    return {hit: 600, end: 1200}; },
  // Cotton guard: soft cotton puffs drift in and pile around it like a cushion
  cotton(L, c){ const {a, ga} = c;
    for (let i = 0; i < 12; i++){ const g = i / 12 * Math.PI * 2, x = a[0] + Math.cos(g) * 95, y = a[1] + Math.sin(g) * 60 + 10, el = MBA.pin(L, x, y, `<circle r="${16 + (i % 3) * 5}" fill="#fff" stroke="#d8d0e6" stroke-width="3"/><circle r="6" cx="-5" cy="-5" fill="#fff"/>`);
      MBA.run(el, [{transform: `translate(${Math.cos(g) * 140}px,${-80 - Math.random() * 60}px) scale(.4)`, opacity: 0}, {transform: 'translate(0px,0px) scale(1)', opacity: 1, offset: .4}, {transform: 'translate(0px,-4px) scale(1.05)', opacity: 1, offset: .8}, {transform: 'scale(1.2)', opacity: 0}], 1400, {delay: i * 40, ease: 'ease-out'}); }
    return {hit: 500, end: 1600}; },
  // Nut cache: it tosses an acorn into a little hole, the dirt pats shut, and the acorn's shape glows above it
  nutcache(L, c){ const {a, ga, dir} = c, x = a[0] + dir * 90, acorn = `<path d="M-14 -2 Q-14 22 0 26 Q14 22 14 -2Z" fill="#b87a3a" stroke="${OL}" stroke-width="3"/><path d="M-17 -2 Q-16 -16 0 -18 Q16 -16 17 -2Z" fill="#7a5230" stroke="${OL}" stroke-width="3"/><path d="M0 -18 v-8" stroke="${OL}" stroke-width="3"/>`;
    const n = MBA.pin(L, 0, 0, acorn);
    MBA.run(n, [{transform: MBA.T(a[0], a[1] - 40, 0, .8)}, {transform: MBA.T((a[0] + x) / 2, a[1] - 140, dir * 200, 1), offset: .45}, {transform: MBA.T(x, ga - 10, dir * 360, .9), offset: .8}, {transform: MBA.T(x, ga + 6, dir * 360, .4), opacity: 0}], 900, {ease: 'ease-in'});
    setTimeout(() => { mbDust(L, x, ga - 6, 6, dir); const ghost = MBA.pin(L, a[0], a[1] - 130, `<g opacity=".9">${acorn}</g><circle r="34" fill="none" stroke="#ffe27a" stroke-width="4"/>`);
      MBA.run(ghost, [{transform: 'scale(0)', opacity: 0}, {transform: 'scale(1.2)', opacity: 1, offset: .4}, {transform: 'scale(1)', opacity: 1, offset: .8}, {transform: 'translate(0px,-20px)', opacity: 0}], 900); }, 760);
    return {hit: 760, end: 1700}; },

  /* ---- spark ---- */
  // Antler bolt: lightning that branches like antlers jumps from its head to them
  antler(L, c){ const {a, b} = c, p = P('spark'), st = [a[0], a[1] - 50], mid = lerp(st, b, .55);
    const arm = (q, k) => mbZig(q, [q[0] + (Math.random() - .3) * 70, q[1] - 40 - k * 20], 4, 8);
    const d = mbZig(st, b, 7, 18) + ' ' + arm(lerp(st, b, .3), 1).replace(/^M/, 'M') + ' ' + arm(mid, 2) + ' ' + arm(lerp(st, b, .75), 0);
    const el = MBA.add(L, `<path d="${d}" stroke="${p[0]}" stroke-width="12" fill="none" stroke-linejoin="round"/><path d="${d}" stroke="${p[2]}" stroke-width="4" fill="none" stroke-linejoin="round"/>`);
    MBA.go(el, [{opacity: 0}, {opacity: 1, offset: .15}, {opacity: .3, offset: .35}, {opacity: 1, offset: .5}, {opacity: 0}], 520);
    MBA.rings(L, st, p[1], 2, 0, 70);
    MB_ANIM.burst(L, {...c, o: {n: 7}}, 140);
    return {hit: 140, end: 560}; },
  // Live wire: a crackling wire coils around it and sparks run along it
  livewire(L, c){ const {a, ga} = c, p = P('spark'); let d = '';
    for (let i = 0; i <= 40; i++){ const f = i / 40, g = f * Math.PI * 7, x = a[0] + Math.cos(g) * 80, y = ga - 10 - f * 150 + Math.sin(g) * 18; d += (i ? ' L' : 'M') + `${x.toFixed(1)} ${y.toFixed(1)}`; }
    const el = MBA.add(L, `<path d="${d}" stroke="#4a3a20" stroke-width="7" fill="none"/><path d="${d}" stroke="${p[1]}" stroke-width="3" fill="none" stroke-dasharray="10 16"/>`);
    el.querySelectorAll('path').forEach((x, k) => { if (k && x.animate) x.animate([{strokeDashoffset: 0}, {strokeDashoffset: -260}], {duration: 1200, iterations: 1}); });
    MBA.go(el, [{opacity: 0}, {opacity: 1, offset: .2}, {opacity: 1, offset: .8}, {opacity: 0}], 1300);
    for (let i = 0; i < 5; i++) setTimeout(() => MBA.rings(L, [a[0] + (Math.random() - .5) * 150, a[1] + (Math.random() - .5) * 100], p[2], 1, 0, 30), 300 + i * 170);
    return {hit: 400, end: 1350}; },
  // Flash: a big bulb glows over it and bursts white, rays spinning out
  bulbflash(L, c){ const {a} = c, p = P('spark');
    const bulb = MBA.pin(L, a[0], a[1] - 140, `<path d="M-30 0 A34 34 0 1 1 30 0 Q20 14 18 28 H-18 Q-20 14 -30 0Z" fill="#fff8c4" stroke="${OL}" stroke-width="4"/><rect x="-18" y="28" width="36" height="14" fill="#9a9aa8" stroke="${OL}" stroke-width="3"/><path d="M-10 14 Q0 -10 10 14" stroke="${p[0]}" stroke-width="3" fill="none"/>`);
    MBA.run(bulb, [{transform: 'scale(0)', opacity: 0}, {transform: 'scale(1)', opacity: 1, offset: .3}, {transform: 'scale(1.1)', opacity: 1, offset: .5}, {transform: 'scale(1.3)', opacity: 0}], 1000);
    setTimeout(() => { MBA.flash(L, '#ffffff', 600, .85); const rays = MBA.pin(L, a[0], a[1] - 140, Array.from({length: 12}, (_, i) => `<path d="M0 -50 V-110" stroke="${p[1]}" stroke-width="8" stroke-linecap="round" transform="rotate(${i * 30})"/>`).join(''));
      MBA.run(rays, [{transform: 'scale(.4) rotate(0deg)', opacity: 1}, {transform: 'scale(1.6) rotate(40deg)', opacity: 0}], 600); }, 480);
    return {hit: 520, end: 1100}; },
  // Tesla ring: electric rings close in on them from all sides, then the arc snaps between them
  tesla(L, c){ const {a, b} = c, p = P('spark');
    for (let i = 0; i < 4; i++){ const el = MBA.pin(L, b[0], b[1], `<circle r="150" fill="none" stroke="${p[1]}" stroke-width="6" stroke-dasharray="14 10"/><circle r="150" fill="none" stroke="${p[2]}" stroke-width="2"/>`);
      MBA.run(el, [{transform: 'scale(1.3) rotate(0deg)', opacity: 0}, {transform: 'scale(1) rotate(60deg)', opacity: 1, offset: .3}, {transform: 'scale(.1) rotate(200deg)', opacity: 1}], 700, {delay: i * 110, ease: 'ease-in'}); }
    setTimeout(() => { MB_ANIM.beam(L, {...c, o: {arc: 1, big: 1}}); MBA.flash(L, '#fffbe0', 400, .5); }, 760);
    return {hit: 1000, end: 1750}; },
  // Storm front: dark clouds roll over the top of the arena and lightning forks down
  stormfront(L, c){ const p = P('spark');
    for (let i = 0; i < 9; i++){ const x = i * 170, el = MBA.pin(L, x, 40, `<circle r="70" fill="#3b3f52"/><circle cx="60" cy="10" r="56" fill="#4a4f66"/><circle cx="-50" cy="16" r="50" fill="#2e3244"/>`);
      MBA.run(el, [{transform: 'translate(-300px,-40px)', opacity: 0}, {transform: 'translate(0px,0px)', opacity: .95, offset: .4}, {transform: 'translate(40px,0px)', opacity: .95, offset: .85}, {opacity: 0}], 1700, {delay: i * 40}); }
    MBA.flash(L, '#1a1c2a', 1600, .35);
    [500, 900, 1200].forEach((d, k) => setTimeout(() => { const x = 200 + Math.random() * 1040, el = MBA.add(L, `<path d="${mbZig([x, 60], [x + (Math.random() - .5) * 120, 330], 6, 26)}" stroke="${p[1]}" stroke-width="7" fill="none"/>`); MBA.go(el, [{opacity: 1}, {opacity: 0}], 300); MBA.flash(L, '#fffbe0', 260, .4); mbSound('crack', 'spark'); }, d));
    return {hit: 600, end: 1800}; },

  /* ---- wind ---- */
  // Sky glide: it lifts on wide currents and drifts high out of reach
  glide(L, c){ const {a, self, dir} = c, p = P('wind');
    if (self && self.animate) self.animate([{transform: 'translate(0,0)'}, {transform: `translate(${dir * 20}px,-120px)`, offset: .35}, {transform: `translate(${-dir * 20}px,-130px)`, offset: .7}, {transform: 'translate(0,0)'}], {duration: 1500, easing: 'ease-in-out'});
    for (let i = 0; i < 6; i++){ const el = MBA.pin(L, a[0] - 140, a[1] - 40 - i * 22, `<path d="M0 0 Q70 -24 140 0 T280 0" stroke="${i % 2 ? p[1] : '#fff'}" stroke-width="4" fill="none" stroke-linecap="round"/>`);
      MBA.run(el, [{transform: 'translate(-60px,20px)', opacity: 0}, {transform: 'translate(0px,-40px)', opacity: .9, offset: .4}, {transform: 'translate(80px,-100px)', opacity: 0}], 1000, {delay: i * 70}); }
    return {hit: 500, end: 1500}; },
  // Rotor blades: two spinning seed rotors whirl over and strike, one after the other
  rotor(L, c){ const {a, b} = c, p = P('wind'), n = c.n || 2, blade = `<g><path d="M0 0 Q20 -50 6 -70 Q-6 -40 0 0Z" fill="#c8a060" stroke="${OL}" stroke-width="3"/><path d="M0 0 Q-20 50 -6 70 Q6 40 0 0Z" fill="#c8a060" stroke="${OL}" stroke-width="3"/><circle r="8" fill="#7a5a30"/></g>`;
    for (let i = 0; i < n; i++){ const el = MBA.pin(L, 0, 0, blade), dy = i ? 30 : -30;
      MBA.run(el, [{transform: MBA.T(a[0], a[1] + dy, 0, .5)}, {transform: MBA.T((a[0] + b[0]) / 2, Math.min(a[1], b[1]) - 80 + dy, 900, 1), offset: .5}, {transform: MBA.T(b[0], b[1] + dy * .5, 1800, 1)}], 560, {delay: i * 180, ease: 'linear'}); }
    return {hit: 560, end: 760 + (n - 1) * 180, beats: Array.from({length: n}, (_, i) => 560 + i * 180)}; },
  // Sandstorm: tan streaks tear sideways across the whole arena, dust devils spinning in it
  sandstorm(L, c){ MBA.flash(L, '#d8b878', 1400, .4);
    for (let i = 0; i < 34; i++){ const y = Math.random() * 400, el = MBA.add(L, `<path d="M0 0 h${40 + Math.random() * 80}" stroke="${['#d8b878', '#c49a52', '#f0dcb0'][i % 3]}" stroke-width="${3 + Math.random() * 4}" stroke-linecap="round"/>`);
      MBA.go(el, [{transform: `translate(-140px,${y}px)`}, {transform: `translate(1560px,${y + 40}px)`}], 700 + Math.random() * 400, {delay: i * 30, ease: 'linear'}); }
    [[c.b, c.gb], [c.a, c.ga]].forEach(([q, g]) => MB_ANIM.spiral(L, {...c, b: q, gb: g, t: 'rock', o: {flat: 1}}));
    return {hit: 500, end: 1500}; },
  // Thousand cranes: paper cranes flutter up over its whole side, scatter glints and fold into a guard
  cranes(L, c){ const {a, b, dir} = c;
    for (let i = 0; i < 12; i++){ const x = a[0] + (Math.random() - .5) * 360, y = a[1] - 40 - Math.random() * 150, el = MBA.pin(L, 0, 0, crane(.9 + Math.random() * .4));
      MBA.run(el, [{transform: MBA.T(a[0], a[1] + 20, 0, .2), opacity: 0}, {transform: MBA.T(x, y, dir * 10, 1), opacity: 1, offset: .4}, {transform: MBA.T(x + dir * 30, y - 30, -dir * 10, 1), opacity: 1, offset: .7}, {transform: MBA.T(i % 3 ? x + dir * 60 : b[0], i % 3 ? y - 80 : b[1], 0, .8), opacity: 0}], 1500, {delay: i * 50}); }
    MBA.rings(L, a, '#cfdcf6', 2, 700, 130);
    setTimeout(() => MB_ANIM.burst(L, {...c, t: 'wind', o: {n: 8}}), 1050);
    return {hit: 1050, end: 1700}; },
  // Calming chime: a wind chime sways over it and soft sound rings spread out over the team
  chime(L, c){ const {a, ga} = c, p = P('wind');
    const ch = MBA.pin(L, a[0], a[1] - 190, `<path d="M-40 0 H40" stroke="#8a6a3a" stroke-width="6" stroke-linecap="round"/>${[-30, -10, 10, 30].map((x, i) => `<path d="M${x} 0 V${20 + i * 6}" stroke="#bbb" stroke-width="2"/><rect x="${x - 5}" y="${20 + i * 6}" width="10" height="${40 + (i % 2) * 14}" rx="4" fill="#c8d8f0" stroke="#5a6f96" stroke-width="2"/>`).join('')}`);
    MBA.run(ch, [{transform: 'rotate(0deg)', opacity: 0}, {transform: 'rotate(8deg)', opacity: 1, offset: .25}, {transform: 'rotate(-8deg)', offset: .5}, {transform: 'rotate(5deg)', opacity: 1, offset: .75}, {transform: 'rotate(0deg)', opacity: 0}], 1400);
    for (let i = 0; i < 3; i++) setTimeout(() => MBA.rings(L, [a[0], a[1] - 130], p[1], 1, 0, 200), 300 + i * 260);
    setTimeout(() => MB_ANIM.heal(L, c), 600);
    return {hit: 500, end: 1600}; },

  /* ---- water ---- */
  // Breach: it dives under, then leaps out in a huge arc and crashes down on them in a wall of spray
  breach(L, c){ const {a, b, gb, self} = c, p = P('water'), dx = b[0] - a[0], dy = b[1] - a[1];
    if (self && self.animate) self.animate([{transform: 'translate(0,0)'}, {transform: 'translate(0px,60px)', opacity: .3, offset: .2}, {transform: `translate(${dx * .4}px,-260px)`, opacity: 1, offset: .5}, {transform: `translate(${dx * .85}px,${dy * .85}px)`, offset: .7}, {transform: 'translate(0,0)'}], {duration: 1500, easing: 'ease-in-out'});
    MB_ANIM.erupt(L, {...c, b: a, gb: c.ga, t: 'water', o: {n: 3}});
    setTimeout(() => { const sp = MBA.pin(L, b[0], gb + 4, `<path d="M-150 0 Q-120 -120 -60 -60 Q-30 -170 0 -80 Q30 -170 60 -60 Q120 -120 150 0Z" fill="${p[1]}" fill-opacity=".85" stroke="#fff" stroke-width="5"/>`);
      MBA.run(sp, [{transform: 'scale(.3, 0)'}, {transform: 'scale(1, 1.1)', offset: .35}, {transform: 'scale(1.2, .5)', opacity: 0}], 700); MBA.shake(L, 450, 0, 12); }, 1050);
    return {hit: 1050, end: 1650}; },
  // Wave ride: a curling wave rolls across, and it rides the crest into them
  surf(L, c){ const {a, b, ga, self, dir} = c, p = P('water'), dx = b[0] - a[0], dy = b[1] - a[1];
    const wv = MBA.pin(L, a[0], ga + 6, `<path d="M${-dir * 120} 0 Q${-dir * 60} -30 0 -100 Q${dir * 40} -140 ${dir * 80} -100 Q${dir * 50} -90 ${dir * 50} -60 Q${dir * 80} -20 ${dir * 140} 0Z" fill="${p[1]}" stroke="#fff" stroke-width="5"/><path d="M${dir * 20} -110 q${dir * 20} -14 ${dir * 50} -6" stroke="#fff" stroke-width="6" fill="none"/>`);
    MBA.run(wv, [{transform: 'translate(0px,40px) scale(.5)', opacity: 0}, {transform: 'translate(0px,0px) scale(1)', opacity: 1, offset: .25}, {transform: `translate(${dx}px,${dy * .5}px) scale(1.1)`, opacity: 1, offset: .65}, {transform: `translate(${dx * 1.1}px,${dy * .5 + 20}px) scale(1.3, .3)`, opacity: 0}], 900, {ease: 'ease-in'});
    if (self && self.animate) self.animate([{transform: 'translate(0,0)'}, {transform: 'translate(0px,-70px)', offset: .25}, {transform: `translate(${dx * .85}px,${dy * .85 - 50}px)`, offset: .62}, {transform: 'translate(0,0)'}], {duration: 1000, easing: 'ease-in-out'});
    setTimeout(() => MB_ANIM.burst(L, {...c, o: {n: 10}}), 580);
    return {hit: 580, end: 1050}; },
  // Glow sting: a glowing jellyfish drifts over them and lets its tentacles fall in pulses of light
  jellysting(L, c){ const {a, b} = c, p = P('water');
    const j = MBA.pin(L, 0, 0, `<path d="M-40 0 Q-40 -46 0 -46 Q40 -46 40 0 Q20 -8 0 0 Q-20 -8 -40 0Z" fill="#c6a6ff" fill-opacity=".8" stroke="#fff" stroke-width="3"/>${[-28, -12, 6, 22].map((x, i) => `<path d="M${x} 0 q${i % 2 ? 10 : -10} 30 0 60 q${i % 2 ? -10 : 10} 30 0 60" stroke="#e8d8ff" stroke-width="4" fill="none" opacity=".9"/>`).join('')}`);
    MBA.run(j, [{transform: MBA.T(a[0], a[1] - 60, 0, .4), opacity: 0}, {transform: MBA.T(b[0], b[1] - 180, 0, 1), opacity: 1, offset: .5}, {transform: MBA.T(b[0], b[1] - 130, 0, 1), opacity: 1, offset: .8}, {transform: MBA.T(b[0], b[1] - 160, 0, 1), opacity: 0}], 1000, {ease: 'ease-in-out'});
    for (let i = 0; i < 3; i++) setTimeout(() => MBA.rings(L, b, '#e8d8ff', 1, 0, 70), 600 + i * 110);
    return {hit: 660, end: 1150}; },
  // Lance charge: one long spiral horn streaks across in a straight line and pierces through
  lance(L, c){ const {a, b, self, dir} = c, p = P('water'), ang = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI;
    const l = MBA.pin(L, 0, 0, `<path d="M-60 -10 L70 0 L-60 10Z" fill="#f4f0e4" stroke="${OL}" stroke-width="3"/><path d="M-40 -8 l10 16 M-14 -6 l8 12 M10 -4 l6 8 M32 -2 l4 4" stroke="#b8b0a0" stroke-width="2"/>`);
    MBA.run(l, [{transform: `translate(${a[0]}px,${a[1]}px) rotate(${ang}deg) scale(.6)`, opacity: 0}, {transform: `translate(${a[0] - dir * 20}px,${a[1]}px) rotate(${ang}deg) scale(1)`, opacity: 1, offset: .3}, {transform: `translate(${b[0] + dir * 40}px,${b[1]}px) rotate(${ang}deg) scale(1.1)`, opacity: 1, offset: .6}, {transform: `translate(${b[0] + dir * 120}px,${b[1]}px) rotate(${ang}deg) scale(1)`, opacity: 0}], 760, {ease: 'ease-in'});
    const trail = MBA.add(L, `<path d="M${a[0]} ${a[1]} L${b[0]} ${b[1]}" stroke="${p[1]}" stroke-width="10" stroke-linecap="round" opacity=".6"/>`);
    MBA.go(trail, [{opacity: 0}, {opacity: 0, offset: .35}, {opacity: .7, offset: .55}, {opacity: 0}], 760);
    MBA.glow(self, p[1], 600);
    setTimeout(() => MBA.rings(L, b, '#fff', 2, 0, 90), 450);
    return {hit: 460, end: 820}; },
  // Ink hex: ink splats across them and dark marks circle round
  inkhex(L, c){ const {a, b} = c;
    const blob = MBA.pin(L, 0, 0, `<path d="M0 -40 Q30 -44 34 -14 Q60 -6 40 16 Q46 46 12 38 Q-6 60 -24 34 Q-58 36 -42 4 Q-60 -24 -24 -30 Q-20 -50 0 -40Z" fill="#241a3a"/>`);
    MBA.run(blob, [{transform: MBA.T(a[0], a[1], 0, .3)}, {transform: MBA.T(b[0], b[1] - 10, 200, 1.4), offset: .5}, {transform: MBA.T(b[0], b[1], 220, 1.6), opacity: .9, offset: .75}, {transform: MBA.T(b[0], b[1] + 30, 240, 1.8), opacity: 0}], 1000, {ease: 'ease-in'});
    for (let i = 0; i < 8; i++){ const g = Math.random() * Math.PI * 2, d = MBA.pin(L, b[0], b[1], `<circle r="${5 + Math.random() * 7}" fill="#241a3a"/>`);
      MBA.run(d, [{transform: 'translate(0px,0px)', opacity: 0}, {transform: 'translate(0px,0px)', opacity: 1, offset: .5}, {transform: `translate(${Math.cos(g) * 110}px,${Math.sin(g) * 80}px)`, opacity: 0}], 1000); }
    setTimeout(() => MB_ANIM.curse(L, {...c, t: 'shadow', o: {}}), 600);
    return {hit: 520, end: 1600}; },
  // Rain blessing: a soft, glowing rain falls on its own side and every drop leaves a little green ring
  blessing(L, c){ const {a, ga} = c, p = P('water');
    MB_ANIM.weather(L, {...c, o: {wx: 'rain'}});
    for (let i = 0; i < 10; i++){ const x = a[0] + (Math.random() - .5) * 260, el = MBA.pin(L, x, ga - 4, `<ellipse rx="22" ry="6" fill="none" stroke="#7fe08a" stroke-width="3"/>`);
      MBA.run(el, [{transform: 'scale(.2)', opacity: 0}, {transform: 'scale(1)', opacity: 1, offset: .4}, {transform: 'scale(1.8)', opacity: 0}], 700, {delay: 400 + i * 80}); }
    setTimeout(() => MB_ANIM.heal(L, c), 700);
    return {hit: 500, end: 1600}; },

  /* ---- shadow ---- */
  // Echo screech: curved sound waves pour out of it in rings and rattle them
  screech(L, c){ const {a, b, foe, dir} = c, p = P('shadow'), ang = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI;
    for (let i = 0; i < 6; i++){ const el = MBA.pin(L, a[0], a[1] - 20, `<path d="M0 -40 Q30 0 0 40" stroke="${i % 2 ? p[1] : '#e8dcff'}" stroke-width="6" fill="none" stroke-linecap="round"/>`, ang);
      MBA.run(el, [{transform: 'translate(20px,0px) scale(.5)', opacity: 0}, {transform: `translate(${Math.hypot(b[0] - a[0], b[1] - a[1]) * .5}px,0px) scale(1.4)`, opacity: 1, offset: .5}, {transform: `translate(${Math.hypot(b[0] - a[0], b[1] - a[1])}px,0px) scale(2.2)`, opacity: 0}], 700, {delay: i * 90, ease: 'linear'}); }
    if (foe && foe.animate) setTimeout(() => foe.animate([{transform: 'translate(0,0)'}, {transform: 'translate(-6px,0px)'}, {transform: 'translate(6px,0px)'}, {transform: 'translate(-4px,0px)'}, {transform: 'translate(0,0)'}], {duration: 500, iterations: 2}), 450);
    return {hit: 500, end: 1300}; },
  // Royal haunt: a ghostly crown settles over them and a pale sheet sweeps through, drawing life back
  haunt(L, c){ const {a, b} = c, p = P('shadow');
    const crown = MBA.pin(L, b[0], b[1] - 120, `<path d="M-40 16 L-40 -10 L-20 6 L0 -24 L20 6 L40 -10 L40 16Z" fill="#c9b8ff" fill-opacity=".7" stroke="#fff" stroke-width="3"/>`);
    MBA.run(crown, [{transform: 'translate(0px,-60px)', opacity: 0}, {transform: 'translate(0px,0px)', opacity: 1, offset: .4}, {transform: 'translate(0px,10px)', opacity: 1, offset: .85}, {opacity: 0}], 1500);
    const sheet = MBA.pin(L, 0, 0, `<path d="M-40 40 Q-46 -40 0 -50 Q46 -40 40 40 Q26 28 14 40 Q0 26 -14 40 Q-26 28 -40 40Z" fill="#f0eaff" fill-opacity=".75" stroke="#fff" stroke-width="3"/><ellipse cx="-12" cy="-16" rx="5" ry="8" fill="${p[0]}"/><ellipse cx="12" cy="-16" rx="5" ry="8" fill="${p[0]}"/>`);
    MBA.run(sheet, [{transform: MBA.T(a[0], a[1] - 60, 0, .5), opacity: 0}, {transform: MBA.T(b[0], b[1] - 40, 0, 1.1), opacity: 1, offset: .45}, {transform: MBA.T(b[0] + (b[0] > a[0] ? 120 : -120), b[1] - 140, 0, .6), opacity: 0}], 1000, {ease: 'ease-in-out'});
    setTimeout(() => { MBA.flash(L, p[0], 500, .35); MB_ANIM.drain(L, c); }, 520);
    return {hit: 560, end: 1600}; },
  // Silent swoop: the arena dims, a wide owl shape sweeps silently overhead and strikes from above, one feather drifting down
  swoop(L, c){ const {a, b, self} = c, p = P('shadow'), dx = b[0] - a[0];
    MBA.flash(L, '#0e0a1c', 900, .5);
    if (self && self.animate) self.animate([{opacity: 1}, {opacity: 0, offset: .15}, {opacity: 0, offset: .85}, {opacity: 1}], {duration: 1000});
    const owl = MBA.pin(L, 0, 0, `<path d="M-110 0 Q-60 -40 -16 -10 Q0 -30 16 -10 Q60 -40 110 0 Q60 -14 16 10 Q0 30 -16 10 Q-60 -14 -110 0Z" fill="#2a1a48" opacity=".9"/><circle cx="-8" cy="-4" r="4" fill="${p[2]}"/><circle cx="8" cy="-4" r="4" fill="${p[2]}"/>`);
    MBA.run(owl, [{transform: MBA.T(a[0], a[1] - 220, 0, .6), opacity: 0}, {transform: MBA.T(a[0] + dx * .5, a[1] - 260, 0, 1), opacity: 1, offset: .35}, {transform: MBA.T(b[0], b[1], 0, 1.1), opacity: 1, offset: .6}, {transform: MBA.T(b[0] + dx * .4, b[1] - 200, 0, .7), opacity: 0}], 1000, {ease: 'ease-in'});
    const f = MBA.pin(L, b[0], b[1] - 60, `<path d="M0 -20 Q10 0 0 20 Q-10 0 0 -20Z" fill="#8a7aa8" stroke="#ccc" stroke-width="1.5"/>`);
    MBA.run(f, [{transform: 'translate(0px,0px) rotate(0deg)', opacity: 0}, {transform: 'translate(0px,0px)', opacity: 1, offset: .3}, {transform: 'translate(20px,60px) rotate(60deg)', opacity: 1, offset: .7}, {transform: 'translate(-10px,110px) rotate(-20deg)', opacity: 0}], 1200, {delay: 600});
    setTimeout(() => MB_ANIM.claws(L, c), 560);
    return {hit: 600, end: 1450}; },
  // Web snare: a whole spider web flings out and stretches over them
  web(L, c){ const {a, b} = c;
    const w = MBA.pin(L, 0, 0, web(120));
    MBA.run(w, [{transform: MBA.T(a[0], a[1], 0, .1), opacity: 0}, {transform: MBA.T(b[0], b[1] - 20, 60, 1.2), opacity: 1, offset: .45}, {transform: MBA.T(b[0], b[1], 60, 1), opacity: 1, offset: .85}, {transform: MBA.T(b[0], b[1], 60, 1), opacity: 0}], 1400, {ease: 'ease-out'});
    const line = MBA.add(L, `<path d="M${a[0]} ${a[1] - 20} L${b[0]} ${b[1] - 20}" stroke="#eae6f5" stroke-width="2"/>`); MBA.go(line, [{opacity: 0}, {opacity: 1, offset: .2}, {opacity: 0}], 900);
    return {hit: 640, end: 1450}; },
  // Surprise bite: a treasure chest pops open into a mouth full of teeth, gulps, and coins spill out
  chestbite(L, c){ const {b} = c, lid = `<path d="M-70 0 Q-70 -50 0 -54 Q70 -50 70 0Z" fill="#a8652e" stroke="${OL}" stroke-width="5"/><rect x="-70" y="-6" width="140" height="10" fill="#e3b340" stroke="${OL}" stroke-width="3"/>${[-50, -26, 0, 26, 50].map(x => `<path d="M${x - 9} 4 L${x} 24 L${x + 9} 4Z" fill="#fff" stroke="${OL}" stroke-width="2"/>`).join('')}`,
      box = `<rect x="-70" y="0" width="140" height="70" rx="6" fill="#8a4f22" stroke="${OL}" stroke-width="5"/><rect x="-70" y="0" width="140" height="10" fill="#e3b340" stroke="${OL}" stroke-width="3"/>${[-50, -26, 0, 26, 50].map(x => `<path d="M${x - 9} 2 L${x} -18 L${x + 9} 2Z" fill="#fff" stroke="${OL}" stroke-width="2"/>`).join('')}<path d="M-30 30 Q0 50 30 30" fill="#e05a7a"/>`;
    const lo = MBA.pin(L, b[0], b[1] + 20, box), up = MBA.pin(L, b[0], b[1] + 20, lid);
    MBA.run(lo, [{transform: 'scale(.4)', opacity: 0}, {transform: 'scale(1)', opacity: 1, offset: .2}, {transform: 'scale(1)', opacity: 1, offset: .85}, {opacity: 0}], 1100);
    MBA.run(up, [{transform: 'scale(.4)', opacity: 0}, {transform: 'translate(0px,0px) scale(1)', opacity: 1, offset: .2}, {transform: 'translate(0px,-110px) rotate(-10deg)', offset: .4}, {transform: 'translate(0px,0px)', offset: .55}, {transform: 'translate(0px,0px)', opacity: 1, offset: .85}, {opacity: 0}], 1100, {ease: 'ease-in'});
    setTimeout(() => { for (let i = 0; i < 7; i++){ const el = MBA.pin(L, b[0], b[1] + 20, `<circle r="9" fill="#ffd34d" stroke="#a07a1a" stroke-width="2"/>`);
      MBA.run(el, [{transform: 'translate(0px,0px)'}, {transform: `translate(${(i - 3) * 30}px,-90px)`, offset: .4}, {transform: `translate(${(i - 3) * 46}px,60px)`, opacity: 0}], 800, {ease: 'ease-out'}); } MBA.shake(L, 300, 0, 8); }, 610);
    return {hit: 610, end: 1300}; },

  /* ---- the legendaries ---- */
  // Verdant gale: a great tree of antlers glows behind it and a gale full of leaves and petals sweeps across
  verdant(L, c){ const {a, b, ga, dir} = c, p = P('leaf');
    const tree = MBA.pin(L, a[0], ga, `<path d="M0 0 V-170 M0 -110 L-60 -170 M0 -130 L60 -190 M-30 -140 L-50 -210 M30 -160 L40 -230" stroke="#7a5a30" stroke-width="10" fill="none" stroke-linecap="round"/>${[[-50, -210], [40, -230], [-60, -170], [60, -190], [0, -180]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="26" fill="${p[1]}" opacity=".9"/><circle cx="${x + 8}" cy="${y - 6}" r="7" fill="#ffd1e6"/>`).join('')}`);
    MBA.run(tree, [{transform: 'scale(1, 0)', opacity: 0}, {transform: 'scale(1, 1)', opacity: .85, offset: .3}, {transform: 'scale(1.02)', opacity: .85, offset: .8}, {opacity: 0}], 1800);
    setTimeout(() => { for (let i = 0; i < 24; i++){ const y = a[1] - 150 + Math.random() * 260, el = MBA.pin(L, 0, 0, i % 3 ? mbBit('leaf', .8) : `<ellipse rx="7" ry="10" fill="#ffd1e6" stroke="#d47aa0" stroke-width="2"/>`);
      MBA.run(el, [{transform: MBA.T(a[0], y, 0, .6), opacity: 0}, {transform: MBA.T(lerp(a, b, .5)[0], y - 40, 360, 1), opacity: 1, offset: .4}, {transform: MBA.T(b[0] + dir * 200, y + 20, 720, .8), opacity: 0}], 900, {delay: i * 30, ease: 'linear'}); } MB_ANIM.heal(L, c); }, 500);
    return {hit: 900, end: 2000}; },
  // Island shell: the sea rises around it into a great domed shell with a palm on top
  islandshell(L, c){ const {a, ga} = c, p = P('water');
    const dome = MBA.pin(L, a[0], ga + 4, `<path d="M-150 0 Q-150 -190 0 -200 Q150 -190 150 0Z" fill="#6f8f4a" fill-opacity=".55" stroke="#3e5a2a" stroke-width="6"/><path d="M-100 -60 l50 -40 l50 30 l50 -40 M-120 -20 h240" stroke="#3e5a2a" stroke-width="4" fill="none" opacity=".8"/><path d="M0 -200 Q4 -250 20 -270" stroke="#7a5a30" stroke-width="8" fill="none"/><path d="M20 -270 q-40 -10 -60 10 M20 -270 q40 -12 56 8 M20 -270 q-10 -30 -40 -40 M20 -270 q20 -34 50 -34" stroke="#3fae5c" stroke-width="10" fill="none" stroke-linecap="round"/>`);
    MBA.run(dome, [{transform: 'scale(.3, 0)', opacity: 0}, {transform: 'scale(1, 1)', opacity: 1, offset: .35}, {transform: 'scale(1)', opacity: 1, offset: .85}, {opacity: 0}], 1600);
    MB_ANIM.erupt(L, {...c, b: [a[0], a[1]], gb: ga, t: 'water', o: {n: 6}});
    return {hit: 600, end: 1700}; },
  // Crystal breath: a cone of crystal shards pours from its jaws and grows into crystal around them
  crystalbreath(L, c){ const {a, b} = c, p = P('ice');
    for (let i = 0; i < 22; i++){ const spread = (Math.random() - .5) * 120, el = MBA.pin(L, 0, 0, `<path d="M0 -12 L6 0 L0 12 L-6 0Z" fill="${['#dff4ff', p[1], '#fff'][i % 3]}" stroke="${p[0]}" stroke-width="2"/>`);
      MBA.run(el, [{transform: MBA.T(a[0], a[1] - 30, 0, .4)}, {transform: MBA.T(b[0] + spread * .3, b[1] + spread * .8, 360, 1.3), opacity: .9}], 520, {delay: i * 26, ease: 'ease-in'}); }
    setTimeout(() => { for (let i = 0; i < 7; i++){ const x = b[0] - 90 + i * 30, h = 60 + Math.random() * 80, el = MBA.pin(L, x, b[1] + 70, `<path d="M-14 0 L0 ${-h} L14 0Z" fill="${p[1]}" fill-opacity=".8" stroke="#fff" stroke-width="3"/>`);
      MBA.run(el, [{transform: 'scale(1, 0)'}, {transform: 'scale(1, 1)', offset: .3}, {transform: 'scale(1)', offset: .8}, {opacity: 0}], 1000, {delay: i * 30}); } MBA.flash(L, '#e8f6ff', 500, .4); }, 600);
    return {hit: 620, end: 1650}; },
  // Sunburst: a sun swells above it, its rays sweep round, and a ring of fire closes on them
  sunburst(L, c){ const {a, b} = c, p = P('fire');
    const sun = MBA.pin(L, a[0], a[1] - 190, `<circle r="60" fill="#fff2a8" stroke="${p[1]}" stroke-width="8"/>${Array.from({length: 16}, (_, i) => `<path d="M0 -76 L8 -110 L-8 -110Z" fill="${p[1]}" transform="rotate(${i * 22.5})"/>`).join('')}`);
    MBA.run(sun, [{transform: 'scale(0) rotate(0deg)', opacity: 0}, {transform: 'scale(1) rotate(90deg)', opacity: 1, offset: .4}, {transform: 'scale(1.15) rotate(180deg)', opacity: 1, offset: .75}, {transform: 'scale(1.6) rotate(220deg)', opacity: 0}], 1500);
    setTimeout(() => { MBA.flash(L, '#fff6c0', 700, .55); MB_ANIM.beam(L, {...c, a: [a[0], a[1] - 190], o: {sun: 1, big: 1}}); }, 650);
    setTimeout(() => MB_ANIM.firering(L, c), 900);
    return {hit: 950, end: 1900}; },
  // Total eclipse: everything goes black but a burning corona over them and a few stars
  totaleclipse(L, c){ const {b} = c, p = P('shadow');
    const dark = MBA.add(L, `<rect x="-200" y="-200" width="1840" height="820" fill="#05030c"/>`);
    MBA.go(dark, [{opacity: 0}, {opacity: .85, offset: .3}, {opacity: .85, offset: .75}, {opacity: 0}], 1600);
    const ring = MBA.pin(L, b[0], b[1] - 40, `<circle r="80" fill="none" stroke="#fff6c0" stroke-width="14" opacity=".9"/><circle r="94" fill="none" stroke="#ffd34d" stroke-width="6" opacity=".6"/><circle r="74" fill="#05030c"/>`);
    MBA.run(ring, [{transform: 'scale(.5)', opacity: 0}, {transform: 'scale(1)', opacity: 1, offset: .4}, {transform: 'scale(1.05)', opacity: 1, offset: .75}, {transform: 'scale(1.4)', opacity: 0}], 1600);
    for (let i = 0; i < 14; i++){ const s = MBA.pin(L, Math.random() * 1440, Math.random() * 300, `<circle r="${1.5 + Math.random() * 2.5}" fill="#fff"/>`); MBA.run(s, [{opacity: 0}, {opacity: 1, offset: .4}, {opacity: 1, offset: .7}, {opacity: 0}], 1500, {delay: 200 + i * 20}); }
    setTimeout(() => MB_ANIM.burst(L, {...c, o: {n: 10, big: 1}}), 900);
    return {hit: 900, end: 1700}; },
  // Sky serpent: a long body of lightning coils down out of the sky and strikes them, head first
  skyserpent(L, c){ const {b} = c, p = P('spark'); let d = '';
    for (let i = 0; i <= 30; i++){ const f = i / 30, x = b[0] + Math.sin(f * Math.PI * 3) * 120 * (1 - f * .7), y = -40 + f * (b[1] + 40); d += (i ? ' L' : 'M') + `${x.toFixed(1)} ${y.toFixed(1)}`; }
    const len = b[1] * 3.2, body = MBA.add(L, `<path d="${d}" stroke="${p[0]}" stroke-width="28" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" stroke="${p[1]}" stroke-width="14" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" stroke="#fff" stroke-width="4" fill="none" stroke-dasharray="4 18"/>`);
    body.querySelectorAll('path').forEach(x => { x.style.strokeDasharray = x.style.strokeDasharray || `${len} ${len}`; if (x.animate) x.animate([{strokeDashoffset: len}, {strokeDashoffset: 0}], {duration: 520, easing: 'ease-in', fill: 'forwards'}); });
    MBA.go(body, [{opacity: 1}, {opacity: 1, offset: .7}, {opacity: 0}], 1000);
    const head = MBA.pin(L, b[0], b[1] - 30, `<path d="M-30 -10 L30 -16 L40 0 L30 16 L-30 10Z" fill="${p[1]}" stroke="${p[0]}" stroke-width="4"/><circle cx="18" cy="-4" r="4" fill="#fff"/>`, 90);
    MBA.run(head, [{transform: 'scale(0)', opacity: 0}, {transform: 'scale(0)', opacity: 0, offset: .45}, {transform: 'scale(1.3)', opacity: 1, offset: .55}, {opacity: 0}], 1000);
    setTimeout(() => { MBA.flash(L, '#fffbe0', 400, .6); MB_ANIM.burst(L, {...c, o: {n: 12, big: 1}}); MBA.shake(L, 400, 0, 10); }, 540);
    return {hit: 540, end: 1100}; },
});
})();
