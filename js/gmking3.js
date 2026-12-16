/* ---------- Kingdom, Part 3: the Barracks and battles ----------
   - Troops: one shared roster of 12 (js/gmkingbt.js). The town watch (Scouts, Shieldbearers, Archers) is always there.
     Spearmen need a Barracks, Crossbowmen an Archery Range, Knights Stables, Friars a Chapel and the Ballista a Siege
     Workshop. Reavers, Shield brutes, Axe throwers and War riders are the Kharn Warhold's own, won by beating it in war.
   - The Barracks: Captain Rhea drills foot troops, and the Archery Range drills bows. Pick a troop and a drill (Weapon
     for Strength, Running for Speed, Shield for Toughness); it costs 20 Grain, and three right answers raise that stat a
     level. A wrong answer sets the drill back a step and shows the Why word for word. A level 1 Barracks drills up to
     level 3, level 2 up to 4, level 3 up to 5; the Range drills up to 3. A drill in progress is kept.
   - The battle lineup is set in the Barracks: 3 slots, plus 1 for each Barracks level, up to 6. Rhea says what's missing.
   - Raiders are sighted in summer and in winter, near one of your provinces, and they come with that land's mistakes.
     Meet them at the walls before the season ends (Vex as governor buys one more season), or they burn a building.
   - The raid is a lane battle (js/gmkingbt.js): orders come only from right answers, every question is shown word for
     word beside the fight, and pausing covers the question. Win and the raiders flee with nothing; lose and a building
     burns. */
(() => {
  const KG = window.KG; if (!KG || typeof KGB === 'undefined') return;
  const R = KGB.ROSTER, K = () => KG.K, S = () => KG.S, esc2 = x => esc(String(x));
  const WHERE = {watch: 'the town watch', barracks: 'a Barracks', range: 'an Archery Range', stables: 'Stables', chapel: 'a Chapel', siege: 'a Siege Workshop'};
  const RIVALN = {kharn: 'the Kharn Warhold'};
  const FOOT = ['scout', 'reaver', 'shield', 'sbrute', 'spear'], BOWS = ['archer', 'thrower', 'crossbow'];
  const STATIC = {str: 'strength', spd: 'speed', tgh: 'toughness'};
  const STAT = {str: {name: 'Strength', drill: 'Weapon drill', say: 'strike the dummy'}, spd: {name: 'Speed', drill: 'Running drill', say: 'run laps of the yard'}, tgh: {name: 'Toughness', drill: 'Shield drill', say: 'brace under blunt arrows'}};

  /* ---- the army in the save ---- */
  function army(){ const k = K(); k.army = k.army || {lv: {}, line: ['scout', 'shield', 'archer'], won: {}, drill: null}; return k.army; }
  const lvOf = k => army().lv[k] || (army().lv[k] = {str: 1, spd: 1, tgh: 1});
  // every building of a kind standing in the kingdom, with its province
  function standing(kind){ const out = []; K().lands.forEach(L => { const P = K().prov && K().prov[L.id]; if (!P || !KG.claimed(L)) return; Object.entries(P.t).forEach(([i, v]) => { if (v.b === kind) out.push({L, i: +i, lv: v.lv || 1}); }); }); return out; }
  const bLevel = () => standing('barracks').reduce((m, x) => Math.max(m, x.lv), 0);
  const slots = () => Math.min(6, 3 + bLevel());
  function locked(k){ const T = R[k];
    if (T.sig && !army().won[T.sig]) return `Won by beating ${RIVALN[T.sig]} in war`;
    if (T.at !== 'watch' && !standing(T.at).length) return `Needs ${WHERE[T.at]}`;
    return ''; }
  function lineup(){ const a = army(); a.line = a.line.filter(k => R[k] && !locked(k)).slice(0, slots());
    if (!a.line.length) a.line = ['scout', 'shield', 'archer']; return a.line; }
  KG.on.start.push(() => { if (K()) { army(); lineup(); } });

  /* ---- troop art: side view, facing right, feet at (0, 0) ---- */
  const OL = '#2a2018';
  const TEAM = {us: {tun: '#3f6aa8', trim: '#e8b93a', leg: '#3a3446', sk: '#f0cfa8', cape: '#2f5288'},
    kharn: {tun: '#7a2a24', trim: '#c8a060', leg: '#2a2224', sk: '#d9a878', cape: '#4a1a16'},
    raid: {tun: '#5a4a46', trim: '#8a7a6a', leg: '#2a2228', sk: '#c8a888', cape: '#3a302c'}};
  const STEEL = '#c8ccd4', WOOD = '#7a5232';
  function legs(c, big){ const w = big ? 9 : 7;
    return `<g class="kl kl2"><path d="M-3 -30 L-6 -2" stroke="${OL}" stroke-width="${w + 3}" stroke-linecap="round"/><path d="M-3 -30 L-6 -2" stroke="${c.leg}" stroke-width="${w}" stroke-linecap="round" filter="brightness(.8)"/><path d="M-10 0 h9" stroke="${OL}" stroke-width="5" stroke-linecap="round"/></g>
      <g class="kl kl1"><path d="M3 -30 L5 -2" stroke="${OL}" stroke-width="${w + 3}" stroke-linecap="round"/><path d="M3 -30 L5 -2" stroke="${c.leg}" stroke-width="${w}" stroke-linecap="round"/><path d="M2 0 h10" stroke="${OL}" stroke-width="5" stroke-linecap="round"/></g>`; }
  const torso = (c, o = {}) => `<path d="M-11 -54 Q0 -59 11 -54 L${o.robe ? 14 : 12} ${o.robe ? -2 : -26} H${o.robe ? -14 : -12}Z" fill="${o.col || c.tun}" stroke="${OL}" stroke-width="2.2" stroke-linejoin="round"/>
    ${o.robe ? '' : `<path d="M-12 -30 H12" stroke="#4a3220" stroke-width="3.5"/><rect x="-2" y="-32" width="5" height="4" fill="${c.trim}"/>`}${o.mail ? `<path d="M-10 -50 H10 M-11 -44 H11 M-11 -38 H11" stroke="#8a8f9a" stroke-width="1.4" opacity=".8"/>` : ''}`;
  const head = (c, hat) => `<circle cx="1" cy="-66" r="10.5" fill="${c.sk}" stroke="${OL}" stroke-width="2"/><path d="M5.5 -68 v3" stroke="${OL}" stroke-width="2.2" stroke-linecap="round"/><path d="M8 -61 h3" stroke="${OL}" stroke-width="1.6" stroke-linecap="round"/>${hat || ''}`;
  const HAT = {
    cap: '<path d="M-10 -68 Q-9 -79 2 -79 Q12 -78 12 -69 Q4 -73 -10 -68Z" fill="#6a4a2e" stroke="#2a2018" stroke-width="1.8"/>',
    kettle: `<path d="M-14 -68 H15 M-9 -69 Q-8 -81 1 -81 Q10 -81 11 -69Z" fill="#a8aeb8" stroke="#2a2018" stroke-width="2"/>`,
    open: `<path d="M-10 -66 Q-11 -80 1 -80 Q12 -80 12 -68 L10 -66 Q6 -73 -4 -72 L-6 -60 H-10Z" fill="#b8bec8" stroke="#2a2018" stroke-width="2"/>`,
    hood: c => `<path d="M-12 -58 Q-14 -80 1 -80 Q14 -79 12 -66 Q8 -74 0 -74 Q-6 -73 -6 -58Z" fill="${c.cape}" stroke="#2a2018" stroke-width="2"/>`,
    full: `<path d="M-10 -58 Q-12 -80 1 -80 Q13 -80 12 -60 Z" fill="#c8ccd4" stroke="#2a2018" stroke-width="2"/><path d="M3 -69 H12" stroke="#2a2018" stroke-width="2.4"/><path d="M1 -80 Q-12 -92 -18 -82 Q-10 -84 -6 -78" fill="#a8322d" stroke="#2a2018" stroke-width="1.5"/>`,
    horns: `<path d="M-10 -66 Q-11 -80 1 -80 Q12 -80 12 -66Z" fill="#8a8f9a" stroke="#2a2018" stroke-width="2"/><path d="M-8 -76 Q-18 -80 -20 -92 Q-12 -84 -6 -80Z M10 -76 Q18 -82 18 -94 Q12 -84 8 -80Z" fill="#e8dcc0" stroke="#2a2018" stroke-width="1.5"/>`,
    wild: '<path d="M-11 -64 Q-14 -82 2 -80 Q14 -80 12 -70 Q10 -76 2 -76 Q-6 -74 -6 -64Z" fill="#8a3a1a" stroke="#2a2018" stroke-width="1.8"/>',
    tonsure: '<path d="M-10 -62 Q-12 -74 -4 -77 M8 -76 Q12 -72 11 -64" stroke="#8a6a4a" stroke-width="4" fill="none" stroke-linecap="round"/>',
    brim: '<path d="M-15 -70 H16" stroke="#2a2018" stroke-width="2"/><path d="M-13 -70 H14 M-8 -71 Q-7 -80 1 -80 Q9 -80 10 -71Z" fill="#7a5a3a" stroke="#2a2018" stroke-width="2"/>'};
  // an arm from the shoulder to a hand at (hx, hy): upper arm and forearm straight, elbow between them
  function arm(c, hx, hy, far, sleeve){ const sx = far ? -5 : 4, sy = -51, ex = (sx + hx) / 2 + (hy > sy ? -5 : 4), ey = (sy + hy) / 2 + 5, col = sleeve || c.tun;
    return `<g${far ? ' class="kfar"' : ''}><path d="M${sx} ${sy} L${ex.toFixed(1)} ${ey.toFixed(1)} L${hx} ${hy}" stroke="${OL}" stroke-width="9.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M${sx} ${sy} L${ex.toFixed(1)} ${ey.toFixed(1)} L${hx} ${hy}" stroke="${col}" stroke-width="6.5" fill="none" stroke-linecap="round" stroke-linejoin="round"${far ? ' filter="brightness(.8)"' : ''}/></g>`; }
  const fist = (c, x, y) => `<circle cx="${x}" cy="${y}" r="4.2" fill="${c.sk}" stroke="${OL}" stroke-width="1.8"/>`;
  function horse(c){ const hc = '#8a5a3a';
    const leg = (x, cls, col) => `<g class="kl ${cls}" style="transform-origin:${x}px -40px"><path d="M${x} -40 L${x + 2} -18 L${x} 0" stroke="${OL}" stroke-width="8.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M${x} -40 L${x + 2} -18 L${x} 0" stroke="${col}" stroke-width="5.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M${x - 3} 0 h7" stroke="${OL}" stroke-width="4" stroke-linecap="round"/></g>`;
    return `<g class="kh">${leg(-16, 'kl2', '#6a3a20')}${leg(18, 'kl1', '#6a3a20')}
      <path d="M-34 -50 Q-48 -44 -46 -24" stroke="#3a2a1a" stroke-width="6" fill="none" stroke-linecap="round"/>
      <ellipse cx="0" cy="-48" rx="34" ry="15" fill="${hc}" stroke="${OL}" stroke-width="2.2"/>
      <path d="M22 -56 L34 -84 Q38 -90 44 -86 L50 -76 L36 -46Z" fill="${hc}" stroke="${OL}" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M36 -86 Q44 -92 52 -84 L62 -70 Q64 -64 58 -63 L46 -66 Z" fill="${hc}" stroke="${OL}" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M33 -84 Q28 -76 24 -58" stroke="#3a2a1a" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M40 -88 l2 -7 l4 6" fill="${hc}" stroke="${OL}" stroke-width="1.6"/>
      <path d="M52 -77 v2" stroke="${OL}" stroke-width="2.2" stroke-linecap="round"/><path d="M48 -70 L30 -60" stroke="#5a3a1a" stroke-width="1.6"/>
      <path d="M-14 -62 Q0 -66 14 -62 L16 -48 H-16Z" fill="${c.tun}" stroke="${OL}" stroke-width="1.8"/><path d="M-14 -50 H16" stroke="${c.trim}" stroke-width="2"/>
      ${leg(-8, 'kl1', hc)}${leg(26, 'kl2', hc)}</g>`; }
  function drawn(k, team){
    const c = TEAM[team] || TEAM.us, L = legs(c), H = {};
    if (k === 'scout') return `${L}${arm(c, -6, -34, 1)}${torso(c, {col: team === 'us' ? '#5a7a8a' : c.tun})}${head(c, HAT.cap)}<path d="M15 -42 L36 -50" stroke="${STEEL}" stroke-width="4" stroke-linecap="round"/><path d="M13 -38 L17 -46" stroke="${WOOD}" stroke-width="3.5"/>${arm(c, 14, -42)}${fist(c, 14, -42)}`;
    if (k === 'reaver') return `${L}${arm(c, -14, -60, 1, c.sk)}<path d="M-14 -60 L-20 -84" stroke="${WOOD}" stroke-width="3.5"/><path d="M-22 -86 q-10 4 -6 14 l8 -8z" fill="${STEEL}" stroke="${OL}" stroke-width="1.6"/>${torso(c, {col: '#6a4a3a'})}<path d="M-10 -52 L10 -30" stroke="${c.trim}" stroke-width="3"/>${head(c, HAT.wild)}<path d="M18 -44 L26 -64" stroke="${WOOD}" stroke-width="3.5"/><path d="M24 -66 q10 4 6 14 l-8 -8z" fill="${STEEL}" stroke="${OL}" stroke-width="1.6"/>${arm(c, 17, -44, 0, c.sk)}${fist(c, 17, -44)}`;
    if (k === 'shield') return `${L}${arm(c, -8, -40, 1)}${torso(c, {mail: 1})}${head(c, HAT.kettle)}${arm(c, 14, -42)}<rect x="12" y="-64" width="16" height="58" rx="4" fill="${c.tun}" stroke="${OL}" stroke-width="2.4"/><path d="M20 -60 V-10 M14 -36 H26" stroke="${c.trim}" stroke-width="3"/><circle cx="20" cy="-36" r="4" fill="${c.trim}" stroke="${OL}" stroke-width="1.4"/>`;
    if (k === 'sbrute') return `<g transform="scale(1.22)">${legs(c, 1)}${arm(c, -12, -58, 1, c.sk)}<path d="M-12 -58 L-18 -80" stroke="${WOOD}" stroke-width="6" stroke-linecap="round"/><circle cx="-19" cy="-82" r="6" fill="#5a4a3a" stroke="${OL}" stroke-width="1.6"/>${torso(c, {col: '#5a3a2a', mail: 1})}<path d="M-12 -56 Q0 -62 12 -56" stroke="#a89070" stroke-width="6" fill="none"/>${head(c, HAT.horns)}${arm(c, 15, -40, 0, c.sk)}<path d="M12 -68 h20 v56 l-10 8 l-10 -8z" fill="#6a4a2a" stroke="${OL}" stroke-width="2.4"/><path d="M14 -60 h16 M14 -40 h16 M14 -22 h16" stroke="#8a8f9a" stroke-width="2.4"/><path d="M32 -54 l6 -2 M32 -34 l6 0 M32 -16 l6 2" stroke="${STEEL}" stroke-width="2.4"/></g>`;
    if (k === 'spear') return `${L}<path d="M-10 -52 Q-18 -40 -14 -28" stroke="${OL}" stroke-width="2"/>${arm(c, -10, -40, 1)}<circle cx="-12" cy="-42" r="9" fill="${c.tun}" stroke="${OL}" stroke-width="2.2"/><circle cx="-12" cy="-42" r="3" fill="${c.trim}"/>${torso(c, {mail: 1})}${head(c, HAT.open)}<path d="M-14 -24 L52 -60" stroke="${WOOD}" stroke-width="3.5" stroke-linecap="round"/><path d="M52 -60 l8 -6 l-3 9z" fill="${STEEL}" stroke="${OL}" stroke-width="1.6"/>${arm(c, 12, -40)}${fist(c, 12, -40)}`;
    if (k === 'archer') return `${L}<path d="M-12 -52 L-16 -30" stroke="#6a4a2a" stroke-width="7" stroke-linecap="round"/><path d="M-17 -54 l2 -8 M-13 -54 l3 -8" stroke="#e8e0cc" stroke-width="2"/>${arm(c, 0, -50, 1)}${torso(c, {col: team === 'us' ? '#4f7a3e' : c.tun})}${head(c, HAT.hood(c))}<path d="M22 -74 Q36 -50 22 -26" fill="none" stroke="${WOOD}" stroke-width="3.5"/><path d="M22 -74 L4 -50 L22 -26" fill="none" stroke="#e8e0cc" stroke-width="1.2"/>${arm(c, 24, -50)}${fist(c, 24, -50)}`;
    if (k === 'thrower') return `${L}${arm(c, -6, -36, 1)}${torso(c, {col: '#6a4a3a'})}${head(c, HAT.horns)}<path d="M10 -70 L2 -92" stroke="${WOOD}" stroke-width="3.5"/><path d="M0 -94 q-10 0 -8 12 l8 -6z" fill="${STEEL}" stroke="${OL}" stroke-width="1.6"/>${arm(c, 8, -74)}${fist(c, 8, -74)}`;
    if (k === 'crossbow') return `${L}${arm(c, 10, -46, 1)}${torso(c, {col: team === 'us' ? '#5a6a7a' : c.tun, mail: 1})}${head(c, HAT.brim)}<path d="M6 -46 H40" stroke="${WOOD}" stroke-width="5" stroke-linecap="round"/><path d="M34 -58 Q42 -46 34 -34" fill="none" stroke="#5a5a5a" stroke-width="3"/><path d="M34 -58 L22 -46 L34 -34" fill="none" stroke="#e8e0cc" stroke-width="1"/>${arm(c, 14, -44)}${fist(c, 14, -44)}`;
    if (k === 'knight') return `${L}<path d="M-12 -54 Q-24 -30 -18 -4 L-8 -8Z" fill="${c.cape}" stroke="${OL}" stroke-width="2"/>${arm(c, -8, -40, 1, STEEL)}${torso(c, {col: STEEL})}<path d="M-8 -50 L10 -28 M10 -50 L-8 -28" stroke="${c.tun}" stroke-width="4"/>${head({...c, sk: STEEL}, HAT.full)}<path d="M16 -48 L42 -80" stroke="${STEEL}" stroke-width="5" stroke-linecap="round"/><path d="M12 -44 L20 -52" stroke="${c.trim}" stroke-width="4"/>${arm(c, 15, -46, 0, STEEL)}${fist({...c, sk: '#a8aeb8'}, 15, -46)}<path d="M8 -42 h18 v14 q-9 16 -18 0z" fill="${c.tun}" stroke="${OL}" stroke-width="2.2"/><path d="M17 -40 v22" stroke="${c.trim}" stroke-width="2.5"/>`;
    if (k === 'rider') return `${horse(c)}<g transform="translate(-2 -32)"><path d="M3 -30 L10 -18 L6 -6" stroke="${OL}" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M3 -30 L10 -18 L6 -6" stroke="${c.leg}" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>${arm(c, -6, -40, 1)}${torso(c, {col: '#6a3a2a'})}${head(c, HAT.horns)}<path d="M-22 -30 L66 -52" stroke="${WOOD}" stroke-width="3.5" stroke-linecap="round"/><path d="M66 -52 l10 -3 l-8 7z" fill="${STEEL}" stroke="${OL}" stroke-width="1.4"/>${arm(c, 12, -38)}${fist(c, 12, -38)}</g>`;
    if (k === 'friar') return `<g class="kl kl1"></g>${arm(c, -4, -40, 1, '#7a5a3a')}${torso(c, {col: '#7a5a3a', robe: 1})}<path d="M-12 -30 H12" stroke="#c8b48a" stroke-width="2.5"/>${head(c, HAT.tonsure)}<path d="M20 -84 L14 0" stroke="${WOOD}" stroke-width="3.5" stroke-linecap="round"/><circle cx="21" cy="-84" r="6" fill="#ffe08a" stroke="#8a6512" stroke-width="1.6" class="kglow"/>${arm(c, 16, -46, 0, '#7a5a3a')}${fist(c, 16, -46)}`;
    if (k === 'ballista') return `<g><path d="M-36 -18 H34" stroke="${WOOD}" stroke-width="7" stroke-linecap="round"/><path d="M-30 -18 L-6 -40 L30 -18" fill="none" stroke="${WOOD}" stroke-width="5"/><path d="M-8 -40 H40" stroke="#5a3a1a" stroke-width="5" stroke-linecap="round"/>
      <path d="M30 -60 Q46 -40 30 -20" fill="none" stroke="#5a3a1a" stroke-width="5"/><path d="M30 -60 L6 -40 L30 -20" fill="none" stroke="#e8e0cc" stroke-width="1.4"/><path d="M8 -40 H56" stroke="${STEEL}" stroke-width="3"/><path d="M56 -40 l-6 -4 v8z" fill="${STEEL}"/>
      <circle cx="-26" cy="-8" r="9" fill="#6a4a2a" stroke="${OL}" stroke-width="2"/><circle cx="24" cy="-8" r="9" fill="#6a4a2a" stroke="${OL}" stroke-width="2"/><path d="M-26 -16 v16 M-34 -8 h16 M24 -16 v16 M16 -8 h16" stroke="#3a2a1a" stroke-width="1.6"/>
      <g transform="translate(-48 0) scale(.85)">${L}${arm(c, 18, -44, 1)}${torso(c)}${head(c, HAT.cap)}${arm(c, 20, -40)}${fist(c, 20, -40)}</g></g>`;
    // raiders out of the fog
    if (k === 'raider') return `${L}${arm(c, -4, -42, 1)}<circle cx="-6" cy="-42" r="11" fill="#7a2420" stroke="${OL}" stroke-width="2.4"/><circle cx="-6" cy="-42" r="3.5" fill="#c9a24a"/>${torso(c)}<path d="M-12 -54 Q0 -60 12 -54 L12 -50 Q0 -56 -12 -50Z" fill="#a89a88" stroke="${OL}" stroke-width="1.4"/>${head(c, HAT.hood(c))}<path d="M16 -40 L24 -66" stroke="${WOOD}" stroke-width="3.5"/><path d="M22 -68 q12 2 8 14 l-8 -6z" fill="${STEEL}" stroke="${OL}" stroke-width="1.6"/>${arm(c, 15, -40)}${fist(c, 15, -40)}`;
    if (k === 'brute') return `<g transform="scale(1.3)">${legs(c, 1)}${arm(c, -8, -38, 1, c.sk)}${torso(c, {col: '#4a3a34'})}<path d="M-13 -56 Q0 -64 13 -56 L13 -48 Q0 -56 -13 -48Z" fill="#a89a88" stroke="${OL}" stroke-width="1.4"/>${head(c, HAT.horns)}<path d="M14 -40 L30 -74" stroke="${WOOD}" stroke-width="7" stroke-linecap="round"/><path d="M28 -72 l6 -10 M32 -66 l8 -4 M26 -78 l-2 -8" stroke="${STEEL}" stroke-width="2.4" stroke-linecap="round"/>${arm(c, 14, -40, 0, c.sk)}${fist(c, 14, -40)}</g>`;
    return '';
  }
  /* ---- the painted art: every picture uses its file once it is in assets/kingdom, and the drawn stand-in until then ---- */
  const HAS = p => typeof KGA !== 'undefined' && !!KGA.size[p];
  const NS = 'http://www.w3.org/2000/svg';
  const TSC = 80 / 523;                     // a soldier on foot is 523 px head to feet in the art: 80 units here, the stand-ins' height
  const FACES_LEFT = {raider: 1, brute: 1}; // the raiders are painted facing left, our troops facing right
  const tfile = (k, pose, n) => `troops/${k}/${k}-${k === 'friar' && pose === 'attack' ? 'heal' : pose}-${n}`;
  const tpic = (k, pose, n) => [tfile(k, pose, n), tfile(k, 'idle', 1)].find(HAS) || null;
  const hasTroop = k => !!tpic(k, 'idle', 1);
  // a troop's painted frame as <image> attributes: facing right, feet at (0, 0)
  function tattrs(k, pose, n){ const f = tpic(k, pose, n), [w, h] = KG.ASZ(f), W = w * TSC, H = h * TSC;
    return {href: KG.ART(f), x: (-W / 2).toFixed(1), y: (-H).toFixed(1), width: W.toFixed(1), height: H.toFixed(1), transform: FACES_LEFT[k] ? 'scale(-1 1)' : ''}; }
  const tsvg = (k, pose, n) => { const a = tattrs(k, pose, n); return `<image ${Object.entries(a).filter(([, v]) => v).map(([n, v]) => `${n}="${v}"`).join(' ')}/>`; };
  function setImg(el, a){ Object.entries(a).forEach(([n, v]) => { if (v) el.setAttribute(n, v); else el.removeAttribute(n); }); }
  const art = (k, team, pose = 'idle', n = 1) => hasTroop(k) ? tsvg(k, pose, n) : drawn(k, team);
  KG.troopArt = art;
  // a troop's card: the painted idle frame fitted to the card, or the stand-in
  const card = (k, team, s = 1) => { let vb = '-50 -112 120 120';
    if (hasTroop(k)){ const [w, h] = KG.ASZ(tpic(k, 'idle', 1)), W = w * TSC, H = h * TSC, side = Math.max(W, H) + 8; vb = `${(-side / 2).toFixed(1)} ${(-H - 4 - (side - H - 8) / 2).toFixed(1)} ${side.toFixed(1)} ${side.toFixed(1)}`; }
    return `<svg class="kg-tsvg" viewBox="${vb}" width="${70 * s}" height="${70 * s}" aria-hidden="true">${art(k, team)}</svg>`; };
  // a small painted icon, or nothing until it is in
  const ic = n => HAS('icons/icon-' + n) ? `<img class="kg-ic3" src="${KG.ART('icons/icon-' + n)}" alt="">` : '';
  // frames that play on their own (the troop in the yard, Rhea's pointing): <image data-frames="a|b|c" data-ms="150">
  let ANIM = 0;
  function animate(){ clearInterval(ANIM); if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; const t0 = performance.now();
    ANIM = setInterval(() => { const els = S() ? S().querySelectorAll('[data-frames]') : []; if (!els.length){ clearInterval(ANIM); return; }
      els.forEach(el => { const fr = el.dataset.frames.split('|'), ms = +el.dataset.ms || 150, i = Math.floor((performance.now() - t0) / ms) % fr.length; if (el.dataset.i !== String(i)){ el.dataset.i = i; setImg(el, JSON.parse(fr[i])); } }); }, 60); }
  const looping = (k, pose, ms, scale = 1) => { const n = pose === 'idle' ? 1 : 4, fr = Array.from({length: n}, (_, i) => JSON.stringify(tattrs(k, pose, i + 1)));
    return `<g transform="scale(${scale})">${tsvg(k, pose, 1).replace('<image', `<image data-frames='${fr.join('|')}' data-ms="${ms}"`)}</g>`; };
  const pic = (p, x, y, w, h, extra = '') => `<image href="${KG.ART(p)}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none"${extra}/>`;
  // a picture of a given height, standing with its bottom middle at (x, y)
  const stand = (p, x, y, h, extra) => { const [w0, h0] = KG.ASZ(p), w = w0 * h / h0; return pic(p, (x - w / 2).toFixed(1), (y - h).toFixed(1), w.toFixed(1), h.toFixed(1), extra); };

  /* ---- raids: sighted in summer and winter, they burn a building if no one meets them ---- */
  const sc = () => K().year * 4 + K().season;
  function burn(L){
    const P = KG.prov(L), bs = Object.entries(P.t).filter(([, v]) => v.b), im = Object.entries(P.t).filter(([, v]) => v.imp);
    if (bs.length){ const [i, v] = bs[Math.floor(Math.random() * bs.length)]; P.t[i] = {ruin: v.b}; if (P.proj && P.proj.t === +i) P.proj = null; return `burned the ${KG.BLD[v.b].name} in ${esc2(L.name)} to the ground`; }
    if (im.length){ const [i, v] = im[Math.floor(Math.random() * im.length)]; if (v.lv > 1) v.lv--; else delete P.t[i]; return `burned a farmstead in ${esc2(L.name)}`; }
    const l = Math.min(4, P.pop - 8); P.pop -= Math.max(0, l); return `carried off ${Math.max(0, l)} People from ${esc2(L.name)}`;
  }
  KG.on.season.push((news, was) => {
    const k = K(); army(); const lines = [], ps = KG.provinces();
    if (k.raid && sc() > k.raid.due){ const L = k.lands.find(x => x.id === k.raid.lid); if (L) lines.push(`<li class="kg-n-lost"><b>No one met the raiders.</b> They ${burn(L)}.</li>`); k.raid = null; }
    if (!k.raid && ps.length && (k.season === 1 || k.season === 3)){
      const L = ps[Math.floor(Math.random() * ps.length)];
      k.raid = {lid: L.id, due: sc() + (k.govs && k.govs.Vex === L.id ? 1 : 0)};
      lines.push(`<li class="kg-n-lost"><b>Raiders sighted near ${esc2(L.name)}!</b> ${k.govs && k.govs.Vex === L.id ? 'Vex saw them early: you have until the end of next season' : 'Meet them at the walls before the season ends'}, or they’ll burn what you’ve built.</li>`);
    }
    KG.save();
    return lines.length ? `<ul class="kg-news">${lines.join('')}</ul>` : '';
  });
  const raidL = () => K().raid && K().lands.find(x => x.id === K().raid.lid);
  KG.on.bar.push(() => { const L = K() && raidL(); return L ? `<button class="kg-chip kg-raidchip" data-kg="raid">${ic('raid')}Raiders near <b>${esc2(L.name)}</b></button>` : ''; });
  KG.on.panel.push(L => K().raid && K().raid.lid === L.id ? `<button class="kg-go kg-raidgo" data-kg="raid">Raiders sighted! To the walls</button>` : '');
  KG.on.foot.push(L => K().raid && K().raid.lid === L.id ? `<button class="kg-go kg-raidgo" data-kg="raid">Raiders sighted! To the walls</button>` : '');
  KG.on.bpanel.push((L, t, st) => st.b === 'barracks' ? `<button class="kg-go" data-kg="bar" data-l="${K().lands.indexOf(L)}" data-w="barracks">Enter the Barracks</button>`
    : st.b === 'range' ? `<button class="kg-go" data-kg="bar" data-l="${K().lands.indexOf(L)}" data-w="range">Enter the Archery Range</button>` : '');
  const m2 = KG.mood; KG.mood = s => s === 'barracks' ? 'drill' : s === 'battle' ? 'battle' : m2(s);

  /* ---- the Barracks: drills and the battle lineup ---- */
  const RHEA = {robe: '#5a6470', trim: '#a8322d', hair: '#3a2418', item: 'spear', skin: '#e8bf98'};
  function rheaSays(){
    const ln = lineup(), has = f => ln.some(f);
    if (!has(k => R[k].range > 100)) return '“No bows on the line. Raiders will walk right up to our wall.”';
    if (!has(k => R[k].vsBig)) return '“Nobody to bring down the brutes. Spearmen would.”';
    if (!has(k => R[k].hp >= 250)) return '“Nobody up front to take the hits. Our archers won’t last.”';
    if (ln.length < slots()) return `“We have room for ${slots() - ln.length} more. Use it.”`;
    return '“That’s a good line. I’d march with it.”';
  }
  function hallDrawn(V, bare){
    const W = 1280, H = 520, dk = V.drill ? V.drill.k : (V.yard || lineup()[0]), st = V.drill ? V.drill.stat : null;
    const planks = Array.from({length: 26}, (_, i) => `<path d="M${i * 50} 0 V330" stroke="#5a3a22" stroke-width="2" opacity=".5"/>`).join('');
    return `<svg class="kg-barsc" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="${W}" height="330" fill="#8a5f3a"/>${planks}<rect y="300" width="${W}" height="${H - 300}" fill="#a87a4a"/>${[340, 390, 450].map(y => `<path d="M0 ${y} H${W}" stroke="#7a5432" stroke-width="2"/>`).join('')}
      <path d="M0 40 H${W}" stroke="#4a2e18" stroke-width="22"/><path d="M200 40 V330 M1080 40 V330" stroke="#4a2e18" stroke-width="22"/><path d="M200 120 L90 40 M1080 120 L1190 40" stroke="#4a2e18" stroke-width="14"/>
      ${[440, 840].map(x => `<path d="M${x - 24} 70 H${x + 24} V150 L${x} 132 L${x - 24} 150Z" fill="#3f6aa8" stroke="#2a2018" stroke-width="3"/><path d="M${x} 92 l9 14 l-9 14 l-9 -14z" fill="#e8b93a"/>`).join('')}
      <g transform="translate(250 0)"><rect x="0" y="120" width="140" height="10" fill="#5a3a22"/><rect x="0" y="250" width="140" height="10" fill="#5a3a22"/>${[0, 1, 2, 3, 4, 5].map(i => `<path d="M${12 + i * 23} 260 V110" stroke="${WOOD}" stroke-width="4"/><path d="M${12 + i * 23} 102 l-5 10 h10z" fill="${STEEL}" stroke="#2a2018" stroke-width="1.4"/>`).join('')}</g>
      ${[[930, '#3f6aa8'], [970, '#a8322d'], [1010, '#3f6aa8']].map(([x, c]) => `<path d="M${x - 15} 150 h30 v18 q-15 18 -30 0z" fill="${c}" stroke="#2a2018" stroke-width="2.4"/>`).join('')}
      <g transform="translate(1120 400)" class="${st === 'str' ? 'kg-dummyhit' : ''}"><path d="M0 0 V-80" stroke="${WOOD}" stroke-width="6"/><path d="M-26 -62 H26" stroke="${WOOD}" stroke-width="5"/><ellipse cy="-74" rx="22" ry="30" fill="#d8b878" stroke="#2a2018" stroke-width="2.4"/><circle cy="-114" r="13" fill="#d8b878" stroke="#2a2018" stroke-width="2.4"/><path d="M-10 -78 l20 8 M-10 -66 l20 -8" stroke="#a8322d" stroke-width="3"/></g>
      ${bare ? '' : `<g transform="translate(330 440) scale(1.6)">${KG.pp(0, 0, 1, RHEA)}</g>
      <g transform="translate(720 430) scale(1.9)"><g class="kg-yard${st ? ' kg-dr-' + st : ''}">${art(dk, 'us')}</g></g>`}
      ${!bare && st === 'tgh' ? `<g class="kg-arrows">${[0, 1, 2].map(i => `<path d="M${980 + i * 40} ${300 + i * 20} l-50 8" stroke="#5a3a1a" stroke-width="3"/><circle cx="${930 + i * 40}" cy="${308 + i * 20}" r="4" fill="#5a3a1a"/>`).join('')}</g>` : ''}
    </svg>`;
  }
  // the Barracks or the Range: your painted yard once it is in, with Rhea, the troop at its drill, and the dummy, target or arrows
  function hallScene(V){
    const W = 1280, H = 520, range = V.where === 'range', bg = range ? 'backgrounds/archery-range' : 'backgrounds/barracks-yard';
    const dk = V.drill ? V.drill.k : (V.yard || lineup()[0]), st = V.drill ? V.drill.stat : null;
    if (!HAS(bg) && !HAS('advisors/rhea-neutral') && !hasTroop(dk)) return hallDrawn(V);
    let o = HAS(bg) ? pic(bg, 0, 0, W, H, ' preserveAspectRatio="xMidYMid slice"') : hallDrawn(V, 1).replace(/^\s*<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
    // what the troop is doing: a strength drill strikes, a speed drill runs, a toughness drill braces
    const prop = range ? 'props/target' : st === 'str' ? 'props/dummy' : '';
    if (prop && HAS(prop)) o += st === 'str' && HAS('props/dummy-hit') ? stand(prop, 1080, 470, 220, ` data-frames='${JSON.stringify(stAttrs(prop, 1080, 470, 220))}|${JSON.stringify(stAttrs('props/dummy-hit', 1080, 470, 220))}' data-ms="300"`) : stand(prop, 1080, 470, 220);
    const pose = st === 'str' ? 'attack' : st === 'spd' ? 'walk' : 'idle';
    o += `<g transform="translate(720 470)">${hasTroop(dk) ? looping(dk, pose, pose === 'walk' ? 130 : 160, 2.4) : `<g transform="scale(1.9)"><g class="kg-yard${st ? ' kg-dr-' + st : ''}">${drawn(dk, 'us')}</g></g>`}</g>`;
    if (st === 'tgh') o += HAS('props/blunt-arrows') ? `<g class="kg-arrows2">${stand('props/blunt-arrows', 860, 330, 130)}</g>` : `<g class="kg-arrows">${[0, 1, 2].map(i => `<path d="M${980 + i * 40} ${300 + i * 20} l-50 8" stroke="#5a3a1a" stroke-width="3"/><circle cx="${930 + i * 40}" cy="${308 + i * 20}" r="4" fill="#5a3a1a"/>`).join('')}</g>`;
    // Rhea: pleased or cross after an answer, pointing while a drill runs, standing by otherwise
    const rp = ['rhea-' + (V.mood || (V.drill ? 'pointing' : 'neutral')), 'rhea-neutral'].map(n => 'advisors/' + n).find(HAS);
    o += rp ? stand(rp, 230, 528, 410) : `<g transform="translate(330 440) scale(1.6)">${KG.pp(0, 0, 1, RHEA)}</g>`;
    return `<svg class="kg-barsc" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${o}</svg>`;
  }
  const stAttrs = (p, x, y, h) => { const [w0, h0] = KG.ASZ(p), w = w0 * h / h0; return {href: KG.ART(p), x: (x - w / 2).toFixed(1), y: (y - h).toFixed(1), width: w.toFixed(1), height: h.toFixed(1)}; };
  function openBar(li, where, tab){
    const L = K().lands[li]; KG.V = {screen: 'barracks', sel: li, where: where || 'barracks', tab: tab || (KG.V && KG.V.tab) || 'drill', yard: KG.V && KG.V.yard};
    const d = army().drill; if (d && d.where === KG.V.where && d.lid === L.id) KG.V.drill = d;
    drawBar();
  }
  const capOf = where => where === 'range' ? 3 : 2 + Math.max(1, bLevel());
  function drawBar(){
    const V = KG.V, L = K().lands[V.sel], w = V.where, list = (w === 'range' ? BOWS : FOOT), name = w === 'range' ? 'The Archery Range' : 'The Barracks';
    const sub = w === 'range' ? 'Drills every bow up to level 3' : `Level ${bLevel()} · drills foot soldiers up to level ${capOf(w)} · ${slots()} lineup slots`;
    let hud = '';
    if (V.tab === 'line') hud = lineHud();
    else if (V.drill && V.q) hud = drillQ();
    else {
      const sel = V.yard && list.includes(V.yard) ? V.yard : list.find(k => !locked(k)) || list[0]; V.yard = sel;
      const lv = lvOf(sel), d = army().drill;
      hud = `<div class="kg-bhud"><div class="kg-tlist">${list.map(k => { const lk = locked(k);
          return `<button class="kg-troop${k === sel ? ' on' : ''}" data-kg="yard" data-k="${k}" ${lk ? 'disabled' : ''}>${card(k, 'us', .8)}<span><b>${R[k].name}</b><small>${lk || `Str ${lvOf(k).str} · Spd ${lvOf(k).spd} · Tgh ${lvOf(k).tgh}`}</small></span></button>`; }).join('')}</div>
        <div class="kg-drills"><small class="kg-kick">${R[sel].name}</small><p class="kg-txt">${R[sel].job}</p>
          ${d && !(d.where === w && d.lid === L.id) ? `<p class="kg-note">A ${STAT[d.stat].drill.toLowerCase()} for ${R[d.k].name} is under way in ${esc2((K().lands.find(x => x.id === d.lid) || {}).name || '')}. Finish it there first.</p>` : ''}
          ${Object.entries(STAT).map(([sk, S]) => { const at = lv[sk], mx = capOf(w), full = at >= mx, poor = K().grain < 20;
            return `<button class="kg-bopt" data-kg="drill" data-s="${sk}" ${full || poor || (d && !(d.where === w && d.lid === L.id)) ? 'disabled' : ''}><b>${ic(STATIC[sk])}${S.drill}</b><small>${S.name} ${at} → ${Math.min(mx, at + 1)}. Three right answers. ${full ? `<u class="kg-why2">As far as ${w === 'range' ? 'the Range' : 'this Barracks'} can take them.</u>` : poor ? '<u class="kg-why2">Needs 20 Grain.</u>' : ''}</small><span class="kg-cost"><i class="kg-grain"></i>20</span></button>`; }).join('')}
        </div></div>`;
    }
    S().innerHTML = `<div class="kg kg-barr">${KG.bar()}<div class="kg-barbody">${hallScene(V)}
      <div class="kg-bartitle"><b>${name}</b><small>${esc2(L.name)} · ${sub}</small></div>
      <div class="kg-say2">${V.line || (V.tab === 'line' ? rheaSays() : '“Pick someone and a drill. Questions from your studies, same as always. Get them right and they learn.”')}<i>Captain Rhea</i></div>
      <div class="kg-btabs"><button class="kg-btn${V.tab !== 'line' ? ' on' : ''}" data-kg="btab" data-t="drill">Drills</button><button class="kg-btn${V.tab === 'line' ? ' on' : ''}" data-kg="btab" data-t="line">${ic('lineup')}Battle lineup</button><button class="kg-btn" data-kg="pv" data-l="${V.sel}">Back to ${esc2(L.name)}</button></div>
      ${hud}</div></div>`;
    if (V.q) KG.strike(V.q, L, S());
    animate();
  }
  function lineHud(){
    const ln = lineup();
    return `<div class="kg-bhud kg-lhud"><div class="kg-lslots"><small class="kg-kick">Your lineup · ${ln.length} of ${slots()}</small><div>${Array.from({length: slots()}, (_, i) => ln[i] ? `<button class="kg-slot" data-kg="lpick" data-k="${ln[i]}" title="Take ${R[ln[i]].name} out">${card(ln[i], 'us', .9)}<b>${R[ln[i]].name}</b></button>` : '<span class="kg-slot kg-empty">Empty</span>').join('')}</div></div>
      <div class="kg-roster">${Object.keys(R).map(k => { const lk = locked(k), on = ln.includes(k);
        return `<button class="kg-troop${on ? ' on' : ''}" data-kg="lpick" data-k="${k}" ${lk || (!on && ln.length >= slots()) ? 'disabled' : ''}>${card(k, lk ? 'raid' : 'us', .7)}<span><b>${R[k].name}</b><small>${lk || `${R[k].job} ${R[k].cost} orders.`}</small></span></button>`; }).join('')}</div></div>`;
  }
  function drillQ(){
    const V = KG.V, d = V.drill, q = V.q, qh = KG.qhtml;
    return `<div class="kg-bhud kg-dq"><div class="kg-pet kg-drillcard"><div class="kg-who"><div><b>${STAT[d.stat].drill}: ${R[d.k].name}</b><small>${R[d.k].name} ${STAT[d.stat].say}</small></div><span class="g-bar-sp"></span><div class="kg-pips">${[0, 1, 2].map(i => `<i class="${i < d.done ? 'on' : ''}"></i>`).join('')}</div></div>
      <div class="kg-qbox">${qh(q.q)}</div><div class="kg-ch">${q.ch.map((c, k) => `<button class="kg-c" data-kg="dans" data-k="${k}">${qh(c)}</button>`).join('')}</div><div id="kgRes"></div></div></div>`;
  }
  function startDrill(stat){
    const V = KG.V, L = K().lands[V.sel]; if (K().grain < 20 || !K().lands.some(o => o.qs.length)) return;
    if (army().drill) return; K().grain -= 20;
    army().drill = {k: V.yard, stat, done: 0, where: V.where, lid: L.id}; V.drill = army().drill; nextDQ(); KG.save();
  }
  // drill questions come from the realm's one deck, like every other question
  function nextDQ(){ const V = KG.V; V.q = KG.pickQs(1)[0]; gmSeen(V.q); V.ans = null; V.mood = null; drawBar(); }
  function drillAns(k){
    const V = KG.V; if (V.ans != null) return; const q = V.q, d = V.drill, ok = KG.record(q, k); V.ans = k;
    S().querySelectorAll('.kg-c').forEach((b, j) => { b.disabled = true; if (j === q.ok) b.classList.add('ok'); else if (j === k) b.classList.add('no'); });
    let line, done = false;
    V.mood = ok ? 'pleased' : 'displeased'; if (ok){ d.done++; if (d.done >= 3){ const lv = lvOf(d.k); lv[d.stat] = Math.min(5, lv[d.stat] + 1); done = true; line = `<b class="kg-good">${R[d.k].name}’ ${STAT[d.stat].name} rises to ${lv[d.stat]}!</b>`; V.line = '“Good. They’ll remember that in a fight.”'; army().drill = null; }
      else { line = `<b class="kg-good">They move as one.</b> ${d.done} of 3.`; V.line = '“That’s it. Again.”'; } }
    else { d.done = Math.max(0, d.done - 1); line = `<b class="kg-bad">The drill falls apart.</b> ${d.done} of 3.`; V.line = '“No. Read why, then we go again.”'; }
    KG.save();
    const qh = KG.qhtml, pips = S().querySelector('.kg-drillcard .kg-pips'); if (pips) pips.innerHTML = [0, 1, 2].map(i => `<i class="${i < d.done ? 'on' : ''}"></i>`).join('');
    S().querySelector('#kgRes').innerHTML = `<div class="kg-result ${ok ? 'good' : 'bad'}"><p>${line}</p>${ok ? '' : `<div class="kg-ansbox"><small>The answer</small>${qh(q.ch[q.ok])}</div>`}${q.why ? `<div class="kg-why"><small>Why</small>${qh(q.why)}</div>` : ''}
      <div class="kg-btns">${done ? '<button class="kg-go" data-kg="ddone">Back to the yard</button>' : '<button class="kg-go" data-kg="dnext">Next</button>'}</div></div>`;
    const sv = S().querySelector('.kg-say2'); if (sv) sv.innerHTML = V.line + '<i>Captain Rhea</i>';
  }

  /* ---- the battle ---- */
  let LOOP = null;
  function raidQs(L){
    const pool = KG.R.pool, mis = q => q.src && typeof inMistakes === 'function' && inMistakes(q.src);
    // the questions you got wrong come first, then the realm's deck, like every other question
    const a = gmShuffle(pool.filter(mis)), b = [], c = KG.pickQs(40);
    const seen = new Set(), out = []; a.concat(b, c).forEach(q => { const k = KG.qkey(q); if (!seen.has(k)){ seen.add(k); out.push(q); } }); return out;
  }
  function battle(){
    const L = raidL(); if (!L) return;
    const tw = standing('watchtower').find(x => x.L === L), bonus = tw ? (KG.valley(L).tiles[tw.i].ter === 'hills' ? 60 : 40) : 0;
    const s = KGB.make({line: lineup(), lv: army().lv, orders: 60 + bonus, mode: 'raid'});
    KG.V = {screen: 'battle', sel: K().lands.indexOf(L), L, s, phase: 'muster', qs: raidQs(L), qi: 0, ans: null, paused: false, bonus};
    drawBattle();
  }
  // the field: your painted battlefield, wall and camp once they are in, the drawn ones until then (the road runs at y 470 of 720)
  function scene(){
    const W = 1280, H = 720, gy = 470;
    const field = HAS('backgrounds/battlefield') ? pic('backgrounds/battlefield', 0, 0, W, H, ' preserveAspectRatio="xMidYMid slice"') : `<rect width="${W}" height="${H}" fill="url(#kgBtSky)"/><circle cx="640" cy="330" r="70" fill="#ffd89a" opacity=".55"/>
      <path d="M0 360 Q160 320 340 350 T700 340 T1040 350 T1280 330 V${H} H0Z" fill="#5a5a48"/><path d="M0 400 Q300 370 640 395 T1280 390 V${H} H0Z" fill="#4a5a3a"/>
      <path d="M0 ${gy - 20} H${W} V${H} H0Z" fill="#6a5a3a"/><path d="M0 ${gy - 20} H${W}" stroke="#4a3e28" stroke-width="3"/><path d="M0 ${gy + 22} H${W}" stroke="#5a4a30" stroke-width="2" stroke-dasharray="30 22" opacity=".6"/>`;
    // the wall's right edge is the gate the troops march out of; the camp's left edge is where the raiders come from
    const wall = HAS('battle/castle-wall') ? span('battle/castle-wall', -20, KGB.GATE + 14, gy + 16) : `<g transform="translate(0 ${gy})"><rect x="10" y="-250" width="120" height="250" fill="#b8b0a0" stroke="#3a342c" stroke-width="3"/>${[0, 1, 2, 3, 4].map(i => `<rect x="${10 + i * 26}" y="-268" width="16" height="18" fill="#b8b0a0" stroke="#3a342c" stroke-width="3"/>`).join('')}
        <path d="M130 -150 H190 V0 H130" fill="#a8a090" stroke="#3a342c" stroke-width="3"/>${[0, 1].map(i => `<rect x="${136 + i * 30}" y="-166" width="16" height="16" fill="#a8a090" stroke="#3a342c" stroke-width="3"/>`).join('')}
        <path d="M150 0 V-60 Q166 -78 182 -60 V0" fill="#3a2a1a"/><rect x="48" y="-210" width="14" height="24" rx="7" fill="#3a2e40"/><rect x="80" y="-210" width="14" height="24" rx="7" fill="#3a2e40"/>
        <path d="M70 -268 V-320" stroke="#3a342c" stroke-width="3"/><path d="M71 -320 h40 l-10 10 l10 10 h-40z" fill="#3f6aa8" stroke="#2a2018" stroke-width="2"/>
        <g class="kg-treb"><path d="M200 -170 L240 -40 M280 -170 L240 -40" stroke="${WOOD}" stroke-width="7"/><g class="kg-tarm"><path d="M240 -140 L190 -230" stroke="#5a3a1a" stroke-width="6"/><circle cx="190" cy="-230" r="9" fill="#8a8478" stroke="#3a342c" stroke-width="2"/></g><path d="M196 -40 H286" stroke="#5a3a1a" stroke-width="8"/></g></g>`;
    const camp = HAS('battle/raider-camp') ? span('battle/raider-camp', KGB.CAMP - 16, KGB.CAMP + 200, gy + 16) : `<g transform="translate(${KGB.CAMP + 40} ${gy})">${[0, 1, 2, 3, 4, 5].map(i => `<path d="M${-30 + i * 22} 0 V-110 l10 -16 l10 16 V0" fill="#5a3a22" stroke="#2a1a10" stroke-width="2.4"/>`).join('')}
        <path d="M60 0 L110 -100 L160 0Z" fill="#7a2420" stroke="#2a1a10" stroke-width="3"/><path d="M110 -100 V-150" stroke="#2a1a10" stroke-width="3"/><path d="M111 -150 h-36 l8 8 l-8 8 h36z" fill="#2a2228" stroke="#140f14" stroke-width="2"/>
        <g class="kg-fire"><path d="M20 -8 q-14 -24 6 -46 q2 18 12 20 q6 -12 2 -24 q20 18 6 50z" fill="#e8783a"/><path d="M26 -8 q-6 -14 4 -26 q2 10 8 12 q2 -6 0 -10 q10 10 0 24z" fill="#ffd34d"/></g></g>`;
    return `<svg class="kg-btsc" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>
      <linearGradient id="kgBtSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a3050"/><stop offset=".55" stop-color="#a8604a"/><stop offset="1" stop-color="#e8a868"/></linearGradient></defs>${field}${wall}${camp}
      <g id="kgUnits"></g><g id="kgShots"></g><rect id="kgBoom" width="${W}" height="${H}" fill="#fff3d0" opacity="0" pointer-events="none"/>
      <g id="kgBars"></g></svg>`;
  }
  // a picture spanning x0..x1, standing on y
  const span = (p, x0, x1, y) => { const [w0, h0] = KG.ASZ(p), w = x1 - x0, h = w * h0 / w0; return pic(p, x0, (y - h).toFixed(1), w, h.toFixed(1)); };
  // the soldiers on the road: one element each for the whole fight, so a painted frame is swapped, never rebuilt;
  // a strike plays the four attack frames, a march the walk (in step with the ground covered), standing the idle
  const UN = new Map(); let unG = null;
  function paintUnits(s, g){
    if (g !== unG){ unG = g; UN.clear(); }
    const gy = 470, live = new Set(); let added = false;
    const each = (u, side) => { live.add(u.id); let n = UN.get(u.id); const team = side > 0 ? 'us' : s.mode === 'war' ? 'kharn' : 'raid', painted = hasTroop(u.k);
      if (!n){ n = document.createElementNS(NS, 'g'); n._lane = u.lane;
        n.innerHTML = `<g class="kg-u" style="animation-delay:${-(u.id % 7) * .09}s"><g transform="scale(${side * 1.1} 1.1)">${painted ? '<image/>' : drawn(u.k, team)}</g></g><g class="kg-hpb"><rect width="32" height="5" rx="2.5" fill="#2a2018" opacity=".55"/><rect class="kg-hpf" height="5" rx="2.5" fill="${side > 0 ? '#6fbf4a' : '#e0503a'}"/></g>`;
        UN.set(u.id, n); g.appendChild(n); added = true; }
      const body = n.firstChild, sw = u.sw || 0, pose = sw > 0 ? 'attack' : u.moving ? 'walk' : 'idle';
      const fr = pose === 'attack' ? Math.min(4, 1 + Math.floor((KGB.SWING - sw) / KGB.SWING * 4)) : pose === 'walk' ? 1 + Math.floor(Math.abs(u.x) / 9) % 4 : 1, key = pose + fr;
      if (painted && n._key !== key){ n._key = key; setImg(body.firstChild.firstChild, tattrs(u.k, pose, fr)); }
      body.setAttribute('class', `kg-u${u.moving && !painted ? ' walk' : ''}${u.hit > 0 ? ' hit' : ''}${u.glow > 0 ? ' glow' : ''}`);
      const lx = u.lunge > 0 && !painted ? 8 * side : 0, max = side > 0 ? s.T[u.k].hp : u.max, hp = Math.max(0, u.hp / max), big = side < 0 && u.k === 'brute';
      n.setAttribute('transform', `translate(${(u.x + lx).toFixed(1)} ${gy - 8 + u.lane * 12})`);
      n.lastChild.setAttribute('transform', `translate(-16 ${big ? 26 : 14})`); n.lastChild.lastChild.setAttribute('width', (32 * hp).toFixed(1)); };
    s.us.forEach(u => each(u, 1)); s.them.forEach(u => each(u, -1));
    // the fallen fade where they stood
    UN.forEach((n, id) => { if (!live.has(id)){ UN.delete(id); n.classList.add('kg-gone'); n.lastChild.remove(); setTimeout(() => n.remove(), 650); } });
    if (added) [...UN.values()].sort((a, b) => a._lane - b._lane).forEach(n => g.appendChild(n));
  }
  const fxSvg = s => s.fx.map(e => `<g transform="translate(${e.x.toFixed(0)} 470)" opacity="${(e.t / .6).toFixed(2)}"><circle r="${(30 - e.t * 30).toFixed(1)}" cy="-30" fill="none" stroke="#f3e7c9" stroke-width="3"/></g>`).join('');
  function shotsSvg(s){ return s.shots.map(a => { const p = 1 - a.t / a.d, x = a.x0 + (a.x1 - a.x0) * p, y = 440 - Math.sin(p * Math.PI) * (a.k === 'ballista' || a.k === 'crossbow' ? 20 : 60);
    return a.k === 'thrower' ? `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(p * 720).toFixed(0)})"><path d="M-6 0 H6 M4 -5 q6 5 0 10" stroke="#c8ccd4" stroke-width="2.5" fill="none"/></g>`
      : `<path d="M${(x - 12 * a.side).toFixed(1)} ${y.toFixed(1)} L${x.toFixed(1)} ${(y + (p - .5) * 6).toFixed(1)}" stroke="${a.k === 'ballista' ? '#5a3a1a' : '#e8e0cc'}" stroke-width="${a.k === 'ballista' ? 4 : 2}"/>`; }).join(''); }
  function barsSvg(s){
    const bar = (x, w, f, c, lab, right) => `<g transform="translate(${x} 26)"><text x="${right ? w : 0}" y="-6" class="kg-btlab" text-anchor="${right ? 'end' : 'start'}">${lab}</text><rect width="${w}" height="14" rx="7" fill="#1a1410" opacity=".6"/><rect x="${right ? w - w * f : 0}" width="${(w * f).toFixed(1)}" height="14" rx="7" fill="${c}"/></g>`;
    return bar(20, 320, s.castle / s.castleMax, '#6fbf4a', `Your walls · ${Math.ceil(s.castle)}`) + bar(940, 320, s.camp / s.campMax, '#e0503a', `${s.mode === 'war' ? 'Their walls' : 'Raider camp'} · ${Math.ceil(s.camp)}`, 1);
  }
  function drawBattle(){
    const V = KG.V, s = V.s, L = V.L;
    S().innerHTML = `<div class="kg kg-battle">${KG.bar()}<div class="kg-btbody">${scene()}
      <div class="kg-bttitle"><b>Raiders at the gate</b><small>${esc2(L.name)} · <span id="kgLog">${esc2(s.log || 'Captain Rhea is on the wall.')}</span></small></div>
      <div class="kg-bthud"><div class="kg-btq" id="kgBtQ"></div><div class="kg-btarmy"><div class="kg-wallet"><span>Orders</span><b id="kgOrd">${Math.floor(s.orders)}</b><i><u id="kgOrdBar"></u></i><small>of ${KGB.CAP}</small></div>
        <div class="kg-tcards" id="kgCards">${s.line.map(k => `<button class="kg-tcard" data-kg="send" data-k="${k}">${card(k, 'us', .85)}<b>${R[k].name}</b><small>${R[k].cost}</small><em class="kg-cdv"></em></button>`).join('')}</div>
        <div class="kg-btside"><button class="kg-treb2" data-kg="fire" id="kgFire"><b>Trebuchet</b><span class="kg-tpips" id="kgPips"></span><small id="kgTsub">Load 5 stones with right answers in a row</small></button>
          <div class="kg-btbtns"><button class="kg-btn" data-kg="pause" id="kgPause">Pause</button><button class="kg-btn" data-kg="flee">Leave the walls</button></div></div></div></div>
      ${V.phase === 'muster' ? muster() : ''}${V.phase === 'over' ? overCard() : ''}</div></div>`;
    paintQ(); paint();
    if (V.phase === 'fight') loop();
  }
  function muster(){
    const V = KG.V, ln = V.s.line, hasB = standing('barracks')[0];
    return `<div class="kg-btover"><div class="kg-mcard kg-muster">${KG.face('Vex', 52)}<small class="kg-kick">Spymaster Vex</small><h2>Raiders out of the fog</h2>
      <p>“They’re camped outside ${esc2(V.L.name)}, Your Majesty, and I know what they’re after. Every question you’ve got wrong is out there with them. Answer them right and they lose their teeth.”</p>
      <p class="kg-txt"><b>How it works.</b> Every right answer brings orders: 25, and 5 more for each right answer in a row before it. Spend orders to send troops down the road. Five right in a row loads the trebuchet. A wrong answer brings another raider out of the fog. Knock down their camp to win.${V.bonus ? ` Your Watchtower saw them coming: you start with ${V.bonus} extra orders.` : ''}</p>
      <small class="kg-kick">Your lineup</small><div class="kg-mline">${ln.map(k => `<span>${card(k, 'us', .8)}<b>${R[k].name}</b></span>`).join('')}</div>
      ${hasB ? `<p class="kg-note">Change the lineup in the Barracks in ${esc2(hasB.L.name)}.</p>` : '<p class="kg-note">With no Barracks, the town watch holds the walls.</p>'}
      <div class="kg-mbtns">${hasB ? `<button class="kg-btn" data-kg="bar" data-l="${K().lands.indexOf(hasB.L)}" data-w="barracks" data-t="line">Change the lineup</button>` : ''}<button class="kg-btn" data-kg="flee">Not yet</button><button class="kg-go" data-kg="charge">Sound the charge</button></div></div></div>`;
  }
  function overCard(){
    const V = KG.V, win = V.s.over === 'win';
    return `<div class="kg-btover"><div class="kg-mcard">${KG.face(win ? 'Aldric' : 'Vex', 52)}<small class="kg-kick">${win ? 'Victory' : 'The walls fall'}</small><h2>${win ? 'The raiders flee!' : 'The raiders break through'}</h2>
      <p>${win ? `“Their camp is burning and they’re running back into the fog. The people of ${esc2(V.L.name)} saw it from the walls.” +40 Gold, +5% Favor.` : `“They got over the wall, Your Majesty. They ${esc2(V.burned || '')}.”`}</p>
      <p class="kg-txt">${V.right} of ${V.asked} questions answered right in the fight.</p>
      ${gmMissedHtml(GMR.log.slice(-V.asked), 'kg-missed')}
      <div class="kg-mbtns"><button class="kg-go" data-kg="pv" data-l="${V.sel}">Back to ${esc2(V.L.name)}</button></div></div></div>`;
  }
  function paintQ(){
    const V = KG.V, box = S().querySelector('#kgBtQ'); if (!box) return;
    if (V.paused){ box.innerHTML = '<div class="kg-btpaused"><b>Paused</b><small>The question is hidden while the fight is paused.</small><button class="kg-go" data-kg="pause">Resume</button></div>'; return; }
    if (V.phase === 'muster'){ box.innerHTML = '<div class="kg-btpaused"><b>At the walls</b><small>The first order comes when you sound the charge.</small></div>'; return; }
    const q = V.qs[V.qi % V.qs.length], qh = KG.qhtml; V.q = q; if (V.phase === 'fight') gmSeen(q);
    box.innerHTML = `<p class="kg-frame">${V.ans != null ? '' : V.qi === 0 ? '“Orders, Your Majesty!” <i>Captain Rhea, from the wall</i>' : '“Next order!”'}</p><div class="kg-qbox">${qh(q.q)}</div><div class="kg-ch">${q.ch.map((c, k) => `<button class="kg-c" data-kg="bans" data-k="${k}" ${V.phase !== 'fight' ? 'disabled' : ''}>${qh(c)}</button>`).join('')}</div><div id="kgBRes"></div>`;
    KG.strike(q, V.L, box);
  }
  function battleAns(k){
    const V = KG.V; if (V.ans != null || V.phase !== 'fight' || V.paused) return; const q = V.q, ok = KG.record(q, k), s = V.s; V.ans = k; V.asked = (V.asked || 0) + 1; if (ok) V.right = (V.right || 0) + 1;
    const g = KGB.answer(s, ok), box = S().querySelector('#kgBtQ'), qh = KG.qhtml;
    box.querySelectorAll('.kg-c').forEach((b, j) => { b.disabled = true; if (j === q.ok) b.classList.add('ok'); else if (j === k) b.classList.add('no'); });
    if (ok){ s.log = s.streak > 2 ? `The orders come fast now: +${g}.` : `Fresh orders reach the gate: +${g}.`;
      box.querySelector('#kgBRes').innerHTML = `<p class="kg-good kg-bok">+${g} orders</p>`; setTimeout(() => { if (KG.V === V && V.phase === 'fight'){ V.qi++; V.ans = null; paintQ(); } }, 650); }
    else { s.log = 'The order goes astray. Another raider comes out of the fog, and the crew drops its stone.';
      box.querySelector('#kgBRes').innerHTML = `<div class="kg-result bad"><p><b class="kg-bad">That order went astray.</b></p><div class="kg-ansbox"><small>The answer</small>${qh(q.ch[q.ok])}</div>${q.why ? `<div class="kg-why"><small>Why</small>${qh(q.why)}</div>` : ''}<div class="kg-btns"><button class="kg-go" data-kg="bnext">Next order</button></div></div>`; }
    paint();
  }
  function paint(){
    const V = KG.V, s = V.s, q = id => S().querySelector(id); if (!q('#kgUnits')) return;
    paintUnits(s, q('#kgUnits')); q('#kgShots').innerHTML = shotsSvg(s) + fxSvg(s); q('#kgBars').innerHTML = barsSvg(s); q('#kgBoom').setAttribute('opacity', (s.boom * .5).toFixed(2));
    q('#kgOrd').textContent = Math.floor(s.orders); q('#kgOrdBar').style.width = (100 * s.orders / KGB.CAP) + '%'; q('#kgLog').textContent = s.log || '';
    S().querySelectorAll('.kg-tcard').forEach(b => { const k = b.dataset.k, U = s.T[k], ok = s.orders >= U.cost && s.cds[k] <= 0 && V.phase === 'fight' && !V.paused;
      b.classList.toggle('ready', ok); b.disabled = !ok; b.querySelector('.kg-cdv').style.height = (100 * s.cds[k] / U.cd) + '%'; });
    q('#kgPips').innerHTML = [0, 1, 2, 3, 4].map(i => `<i class="${i < s.charge ? 'on' : ''}"></i>`).join('');
    const ready = s.charge >= 5; q('#kgFire').classList.toggle('ready', ready); q('#kgFire').disabled = !ready || V.phase !== 'fight' || V.paused; q('#kgTsub').textContent = ready ? 'The stone is loaded. Loose it!' : 'Load 5 stones with right answers in a row';
    const sv = S().querySelector('.kg-btsc'); if (sv) sv.classList.toggle('kg-fired', s.boom > .3);
  }
  function loop(){
    clearInterval(LOOP); let last = performance.now();
    LOOP = setInterval(() => {
      const V = KG.V; if (!V || V.screen !== 'battle' || !S() || !S().querySelector('.kg-battle') || GMR !== KG.R){ clearInterval(LOOP); return; }
      const now = performance.now(), dt = Math.min(.1, (now - last) / 1000); last = now;
      if (V.paused || V.phase !== 'fight') return;
      KGB.tick(V.s, dt); paint();
      if (V.s.over) end();
    }, 50);
  }
  function end(){
    const V = KG.V; clearInterval(LOOP); V.phase = 'over'; V.asked = V.asked || 0; V.right = V.right || 0;
    if (V.s.over === 'win'){ K().gold += 40; K().favor = Math.min(100, K().favor + 5); } else V.burned = burn(V.L);
    K().raid = null; KG.save(); drawBattle();
  }

  /* ---- buttons ---- */
  KG.on.act.push((a, b) => {
    const V = KG.V;
    if (a === 'raid') battle();
    else if (a === 'bar') openBar(+b.dataset.l, b.dataset.w, b.dataset.t);
    else if (a === 'btab'){ V.tab = b.dataset.t; V.line = null; drawBar(); }
    else if (a === 'yard'){ V.yard = b.dataset.k; drawBar(); }
    else if (a === 'drill') startDrill(b.dataset.s);
    else if (a === 'dans') drillAns(+b.dataset.k);
    else if (a === 'dnext') nextDQ();
    else if (a === 'ddone'){ V.drill = null; V.q = null; V.mood = null; drawBar(); }
    else if (a === 'lpick'){ const ln = lineup(), k = b.dataset.k, i = ln.indexOf(k); if (i >= 0){ if (ln.length > 1) ln.splice(i, 1); } else if (ln.length < slots() && !locked(k)) ln.push(k); V.line = null; KG.save(); drawBar(); }
    else if (a === 'charge'){ V.phase = 'fight'; drawBattle(); }
    else if (a === 'send'){ if (!V.paused && V.phase === 'fight' && KGB.send(V.s, b.dataset.k)) paint(); }
    else if (a === 'fire'){ if (!V.paused && V.phase === 'fight' && KGB.fire(V.s)){ V.s.log = 'The trebuchet heaves! Stone crashes into their line.'; paint(); } }
    else if (a === 'pause'){ if (V.phase === 'fight'){ V.paused = !V.paused; const p = S().querySelector('#kgPause'); if (p) p.textContent = V.paused ? 'Resume' : 'Pause'; paintQ(); paint(); } }
    else if (a === 'bans') battleAns(+b.dataset.k);
    else if (a === 'bnext'){ V.qi++; V.ans = null; paintQ(); }
    else if (a === 'flee'){ clearInterval(LOOP); KG.mapScreen(V.sel); }
  });
  Object.assign(KG, {army, lineup, slots, standing, troopCard: card});
})();
