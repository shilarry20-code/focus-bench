/* ---------- Start scenes: each reworked game opens in its own world ----------
   Instead of the shared start card, a reworked game opens on a scene from its world. What you choose before playing
   (length, which quizzes and terms) are things in that scene, and someone from the game tells you how it works. Each
   scene is designed from what its game is trying to be, and the words for that sit above it. The controls are the
   start card's own (see GM_MENU in js/games.js), so picks, lengths and the question count behave the same. */

/* ---- Balloon race ----
   What it is: a countryside hot-air balloon race at a summer fair, steering by height and riding the winds.
   Its start, in words: a launch field at sunrise, dew on the grass, burners roaring, rival crews already lifting off,
   a launch master with a flag. Courses are signposts, quizzes are flight charts laid out on the navigator's table, and you
   cast off the tether to start. */
GM_MENU['balloon-race'] = g => {
  const id = 'balloon-race', lens = GM_LEN[id], len = GM.opt[id] || lens[1][1];
  // a signpost board: an arrow-shaped plank with its outline all the way round and wood grain
  const plank = `<svg class="gm-mplk" viewBox="0 0 300 64" preserveAspectRatio="none" aria-hidden="true"><path class="bd" d="M8 5 H264 L294 32 L264 59 H8 Q3 32 8 5Z"/><path d="M14 20 Q120 16 250 21 M14 34 Q140 38 268 33 M14 47 Q100 44 252 47" fill="none" stroke="#7a4f26" stroke-width="1.6" opacity=".35" vector-effect="non-scaling-stroke"/><path class="bd2" d="M8 5 H264 L294 32 L264 59 H8 Q3 32 8 5Z" fill="none" stroke="#5a3a1a" stroke-width="3" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>`;
  const COURSE = [['A short hop', 'Over the near hills'], ['The country course', 'Across the farms and the river'], ['The grand tour', 'All the way to the far valley']];
  const bal = (c, x, y, k, cls, d) => `<g transform="translate(${x} ${y})"><g class="${cls || ''}" style="animation-delay:${d || 0}s"><g transform="scale(${k})">${RC_SPR.balloon(c)}</g></g></g>`;
  const chart = '<svg viewBox="0 0 32 32"><rect x="4" y="7" width="24" height="18" rx="2" fill="#f6e7c1" stroke="#7a5a2a" stroke-width="2"/><path d="M4 12 L12 9 L20 13 L28 10 M8 20 Q14 15 18 19 T26 18" stroke="#c0563a" stroke-width="2" fill="none" stroke-linecap="round"/><circle cx="9" cy="16" r="2" fill="#3f7ac0"/><path d="M26 7 V25" stroke="#7a5a2a" stroke-width="3"/></svg>';
  // Juno, the launch master: flat cap, red waistcoat, a starting flag
  const juno = `<g><ellipse cy="4" rx="30" ry="7" fill="#000" opacity=".18"/><path d="M-14 0 L-11 -46 L11 -46 L14 0Z" fill="#3b4a6a"/><path d="M-22 -40 Q-24 -92 0 -94 Q24 -92 22 -40Z" fill="#f4ead2" stroke="#4a3a2a" stroke-width="3"/>
    <path d="M-20 -42 L-16 -86 L-4 -90 L0 -46 L4 -90 L16 -86 L20 -42Z" fill="#c0392b" stroke="#4a3a2a" stroke-width="3" stroke-linejoin="round"/>
    <path d="M20 -84 Q38 -98 40 -122" stroke="#f4ead2" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M40 -120 V-176" stroke="#5a3a1a" stroke-width="4"/><path class="gm-mflag" d="M40 -176 Q58 -182 74 -174 Q62 -164 74 -152 Q58 -160 40 -154Z" fill="#2f9e5a" stroke="#1d5a34" stroke-width="2"/>
    <path d="M-20 -82 Q-30 -62 -24 -44" stroke="#f4ead2" stroke-width="10" fill="none" stroke-linecap="round"/>
    <circle cy="-110" r="18" fill="#f2c9a0" stroke="#7a5232" stroke-width="3"/><circle cx="-6" cy="-110" r="2.4" fill="#2a2230"/><circle cx="6" cy="-110" r="2.4" fill="#2a2230"/><path d="M-6 -102 Q0 -97 6 -102" stroke="#2a2230" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    <path d="M-20 -118 Q-18 -136 0 -136 Q20 -136 21 -120 L30 -117 Q20 -112 -20 -118Z" fill="#6a5a44" stroke="#3a2e20" stroke-width="3"/></g>`;
  const face = `<svg viewBox="-28 -142 56 56" aria-hidden="true">${juno}</svg>`;
  const scene = `<svg class="gm-mscene" viewBox="0 0 1000 900" preserveAspectRatio="xMidYMax slice" aria-label="The launch field at sunrise: your balloon waits on its tether while three rival balloons lift off">
    <defs><linearGradient id="bmSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5fa6e4"/><stop offset=".55" stop-color="#a9d2f2"/><stop offset=".85" stop-color="#fbe0bd"/><stop offset="1" stop-color="#ffcf9e"/></linearGradient>
      <radialGradient id="bmSun"><stop offset="0" stop-color="#fffbe8"/><stop offset=".25" stop-color="#fff0b8" stop-opacity=".9"/><stop offset="1" stop-color="#ffe2a0" stop-opacity="0"/></radialGradient>
      <linearGradient id="bmGrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fcb5f"/><stop offset="1" stop-color="#4f8f38"/></linearGradient></defs>
    <rect width="1000" height="900" fill="url(#bmSky)"/>
    <g transform="translate(800 560)"><circle r="230" fill="url(#bmSun)"/><circle r="44" fill="#fff6dc"/></g>
    ${rcClouds([[150, 120, 1.1], [620, 90, .8], [880, 220, .7]])}
    ${bal(RC_COLS[0], 730, 430, 1, 'gm-mbob', -1)}${bal(RC_COLS[2], 890, 390, .75, 'gm-mbob', -3)}${bal(RC_COLS[3], 610, 380, .55, 'gm-mbob', -2)}
    <path d="M0 600 Q140 545 300 585 T620 570 T1000 590 V700 H0Z" fill="#9fc98a"/>
    <path d="M0 640 Q200 600 420 640 T820 628 T1000 640 V720 H0Z" fill="#86bf6a"/>
    <g transform="translate(140 640)"><rect x="-30" y="-34" width="60" height="34" fill="#f4ead2" stroke="#4a3a2a" stroke-width="3"/><path d="M-38 -32 L0 -60 L38 -32Z" fill="#c0563a" stroke="#4a3a2a" stroke-width="3"/><rect x="-7" y="-18" width="14" height="18" fill="#7a5232"/></g>
    <path d="M0 690 Q300 660 640 690 T1000 684 V900 H0Z" fill="url(#bmGrass)"/>
    ${Array.from({length: 9}, (_, k) => `<g transform="translate(${30 + k * 120} 712)"><rect x="-3" y="-26" width="6" height="30" fill="#a07a50"/><rect x="-60" y="-20" width="120" height="5" fill="#c09a6a"/><rect x="-60" y="-9" width="120" height="5" fill="#c09a6a"/></g>`).join('')}
    ${Array.from({length: 26}, (_, k) => { const x = (k * 157) % 1000, y = 760 + (k * 53) % 130; return `<path d="M${x} ${y} q3 -10 6 0 q3 -12 6 0" stroke="#3f7f2e" stroke-width="2.5" fill="none"/>`; }).join('')}
    <g transform="translate(566 846)"><path d="M0 0 V-120" stroke="#6a5a44" stroke-width="5"/><g class="gm-msock"><path d="M0 -118 L56 -110 L56 -94 L0 -88Z" fill="#ff7a45"/><path d="M16 -115.7 L24 -114.6 L24 -91.4 L16 -90.3Z M34 -113.1 L42 -112 L42 -93.5 L34 -92.6Z" fill="#fff"/><path d="M0 -118 L56 -110 L56 -94 L0 -88Z" fill="none" stroke="#8a3a1a" stroke-width="2" stroke-linejoin="round"/></g></g>
    <g transform="translate(470 650)"><g transform="scale(3.1)">${RC_SPR.balloon(RC_COLS[1])}</g></g>
    <path d="M470 842 Q560 870 640 858" stroke="#8a6a3a" stroke-width="4" fill="none"/><path d="M640 846 L644 872" stroke="#5a3a1a" stroke-width="7" stroke-linecap="round"/>
    <g transform="translate(300 866)">${juno}</g>
  </svg>`;
  return `<div class="gm-menu gm-mballoon">${scene}
    <div class="gm-mhud"><button class="gm-mback" data-gx="leave">← Back to the fair</button></div>
    <div class="gm-mat gm-mb-say"><div class="gm-msay gm-mbub"><span class="gm-mface">${face}</span><div><b>Launch master Juno</b>
        <p>Morning! You’re the last crew still on the ground, so let’s get you up there.</p>
        <p>Every height blows at its own speed. Get one right and I’ll top up your burner, then you can go up, stay put or drop down. Going up costs fuel. Get one wrong and your air cools off, and down you go. Watch for hills down low and storm clouds up high. First one past the flags wins, and nobody’s timing you.</p></div></div></div>
    <div class="gm-mat gm-mb-post"><span class="gm-mpole" aria-hidden="true"></span><b class="gm-mh gm-msign">Pick your course</b><div class="gm-mplanks">${lens.map(([l, v], i) => `<button class="gm-mplank${v === len ? ' on' : ''}${i % 2 ? ' left' : ''}" data-gslen="${v}" aria-pressed="${v === len}">${plank}<b>${COURSE[i] ? COURSE[i][0] : l}</b><small>${COURSE[i] ? COURSE[i][1] + ' · ' : ''}${v} rounds</small></button>`).join('')}</div></div>
    <div class="gm-mat gm-mb-table" id="gsSrc"><div class="gm-mtop"><b class="gm-mh">Flight charts</b>${gmMenuSrc(g, {ic: chart, all: ['Take every chart', 'Leave them all']})}</div><span class="gm-mplate">Navigator’s table</span><span class="gm-mleg l" aria-hidden="true"></span><span class="gm-mleg r" aria-hidden="true"></span></div>
    <div class="gm-mat gm-mb-go gm-mgo"><button class="gm-mstart" data-gsgo>Cast off</button><small id="gsN" data-unit="questions aboard" data-few="Pack charts with at least # questions"></small></div>
  </div>`;
};

/* ---- Monster battle ----
   What it is: a young trainer's journey across six regions with a team of monsters, catching, training and battling.
   Its start, in words: cozy, hopeful, the morning you set out; the little town of Pebbleford, Warden Hazel at the
   gate, your partners at your side (or three young monsters waiting for one). Your quizzes are study journals you pack
   in your backpack, a trainer card shows how far you've come, and you set out down the road. */
GM_MENU['monster-battle'] = g => {
  const all = store.get('fb.mon', {}) || {}, J = all.one && all.one.mons && all.one.mons.length ? all.one : null;
  const team = J ? (J.team || []).map(i => J.mons.find(m => m.id === i)).filter(Boolean) : [];
  const reg = J ? MB_REG[Math.min(J.reg || 0, MB_REG.length - 1)] : null, regN = reg ? reg.v[(J.map && J.map.variant) || 0].n : '';
  const book = '<svg viewBox="0 0 32 32"><path d="M6 6 H24 A2 2 0 0 1 26 8 V26 H8 A2 2 0 0 1 6 24Z" fill="#e5383b" stroke="#7a1d22" stroke-width="2"/><path d="M6 22 A2 2 0 0 1 8 20 H26" stroke="#7a1d22" stroke-width="2" fill="none"/><path d="M11 11 H21 M11 15 H18" stroke="#fff" stroke-width="2" stroke-linecap="round"/><circle cx="20" cy="26" r="3" fill="#ffd34d" stroke="#7a5a1a" stroke-width="1.5"/></svg>';
  const orb = x => `<g transform="translate(${x} 300)"><ellipse cy="22" rx="26" ry="6" fill="#000" opacity=".15"/><circle r="20" fill="#e9f6fc" stroke="#2f9bd0" stroke-width="5"/><path d="M-20 0 H20" stroke="#2f9bd0" stroke-width="4"/><circle r="7" fill="#fff" stroke="#2f9bd0" stroke-width="4"/></g>`;
  const mons = team.length ? team.map((m, k) => `<g transform="translate(${650 + k * 74} ${352 - (k % 2) * 14}) scale(${k ? .62 : .78})"><g class="gm-mbob" style="animation-delay:${-k * .7}s"><g transform="scale(-1 1)">${mbArt(m.sp, m.evo)}</g></g></g>`).join('')
    : `<g transform="translate(590 0)"><rect x="-10" y="300" width="250" height="16" rx="4" fill="#a07a50" stroke="#5a4028" stroke-width="4"/><path d="M10 316 V350 M220 316 V350" stroke="#5a4028" stroke-width="8"/></g>${[640, 715, 790].map(orb).join('')}`;
  const scene = `<svg class="gm-mscene" viewBox="380 0 680 420" preserveAspectRatio="xMidYMax slice" aria-label="Pebbleford: Warden Hazel by the road out of town${team.length ? ', with your team' : ', with three capture orbs on a table'}">${mbBgTown()}<g transform="translate(560 372)">${mbGuide(1.05)}</g>${mons}</svg>`;
  const kinds = n => `${n} kind${n === 1 ? '' : 's'} of monster`, nb = J ? (J.badges || []).length : 0, nk = J ? Object.keys(J.caught || {}).length : 0;
  const say = J ? `<p>There you are! ${esc(mbName(team[0] || J.mons[0]))} has been waiting by the gate all morning. ${nb ? `${nb} badge${nb === 1 ? '' : 's'} already, and ${kinds(nk)}. Not bad at all.` : `No badges yet, but you’ve already got ${kinds(nk)}.`}</p>
      <p>Grab your journals and get going. Same as always: right answers land your moves, quick ones hit harder, and when you’re catching, every right answer shakes the orb once more.</p>`
    : `<p>Oh, good, you’re up early! Those three orbs on the table have been waiting all week for someone to pick them.</p>
      <p>Pack a few journals before you go. Out there your monsters fight with whatever you know. Get a question right and the move lands, get it right fast and it hits hard. Catching works the same way: every right answer, the orb shakes once more.</p>`;
  const card = J ? `<div class="gm-mbox gm-mcard"><b class="gm-mh">Trainer card</b><div class="gm-mteam">${team.map(m => `<span title="${esc(mbName(m))}">${mbThumb(m, 54)}</span>`).join('')}</div>
      <div class="gm-mstats"><span><b>${(J.badges || []).length}</b><small>badges</small></span><span><b>${Object.keys(J.caught || {}).length}</b><small>in the Dex</small></span><span><b>${J.coins || 0}</b><small>coins</small></span><span><b>${esc(regN)}</b><small>where you are</small></span></div></div>` : '';
  const road = J ? regN : 'Sunny Meadow';
  return `<div class="gm-menu gm-mmon">${scene}
    <div class="gm-mhud"><button class="gm-mback" data-gx="leave">← Back to games</button></div>
    <div class="gm-mat gm-mm-say"><div class="gm-msay gm-mbub"><span class="gm-mface"><svg viewBox="-34 -192 68 68" aria-hidden="true">${mbGuide()}</svg></span><div><b>Warden Hazel</b>${say}</div></div></div>
    ${card ? `<div class="gm-mat gm-mm-card">${card}</div>` : ''}
    <div class="gm-mat gm-mm-pack gm-mpack" id="gsSrc"><span class="gm-mhandle" aria-hidden="true"></span><span class="gm-mpside l" aria-hidden="true"></span><span class="gm-mpside r" aria-hidden="true"></span>
      <div class="gm-mflap"><b class="gm-mh">Your backpack</b><span class="gm-mstrap l" aria-hidden="true"><i></i></span><span class="gm-mstrap r" aria-hidden="true"><i></i></span></div>
      <div class="gm-mpocket">${gmMenuSrc(g, {ic: book, all: ['Pack every journal', 'Unpack them all']})}</div></div>
    <div class="gm-mat gm-mm-go gm-mgo"><button class="gm-mstart gm-mroad" data-gsgo><span><b>${J ? 'Set out' : 'Begin your journey'}</b><small>to ${esc(road)}</small></span><i aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></i></button><small id="gsN" data-unit="questions packed" data-few="Pack journals with at least # questions"></small></div>
  </div>`;
};

/* ---- Rocket race ----
   What it is: a live race across a star chart. You build your rocket from parts you earn with right answers, then hop
   from world to world on their orbits, timing each launch for a boost, and finish by landing on the far planet.
   Its start, in words: a launch base at night under a sky full of worlds, searchlights sweeping, your rocket standing
   on its pad beside the steel tower, rival rockets lit up on the far pads. Flight director Tamsin, with her headset
   and clipboard, talks you through the mission in a word bubble beside her. The star routes hang on a mission board up
   on the left, your quizzes are mission files in your flight case on the ground below it, and the way to the
   workshop, where you build your rocket, starts at the foot of your pad. */
GM_MENU['rocket-race'] = g => {
  const id = 'rocket-race', lens = GM_LEN[id], len = GM.opt[id] || lens[1][1];
  const ROUTE = [['The near run', 'A quick dash to the closest planet'], ['The standard run', 'Out past the moons and planets'], ['The deep run', 'The long way, past the giant worlds']];
  let col = 0; try { const sv = store.get('fb.rocket', null); if (sv && sv.col >= 0) col = sv.col; } catch(e){}
  const C = GM_ROCKET.cols, art = (k, c, x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${GM_ROCKET.art(k, c)}</g>`;
  const file = '<svg viewBox="0 0 32 32"><path d="M4 9 A2 2 0 0 1 6 7 H13 L16 10 H26 A2 2 0 0 1 28 12 V24 A2 2 0 0 1 26 26 H6 A2 2 0 0 1 4 24Z" fill="#3be0ff" stroke="#0b3a5a" stroke-width="2"/><path d="M9 16 H23 M9 20 H18" stroke="#0b3a5a" stroke-width="2" stroke-linecap="round"/></svg>';
  const route = n => `<svg viewBox="0 0 ${n * 18 + 16} 20" aria-hidden="true"><path d="M8 10 H${n * 18 + 8}" stroke="currentColor" stroke-width="2" stroke-dasharray="3 4" opacity=".6"/>${Array.from({length: n + 1}, (_, k) => `<circle cx="${8 + k * 18}" cy="10" r="${k === n ? 6.5 : 4}" fill="${k === 0 ? '#7dc36b' : k === n ? '#ff7a45' : '#cfe6ff'}"/>`).join('')}</svg>`;
  // Tamsin, the flight director: headset, navy jacket, clipboard
  const tamsin = `<g><ellipse cy="4" rx="30" ry="7" fill="#000" opacity=".3"/><path d="M-14 0 L-11 -46 L11 -46 L14 0Z" fill="#232a3e"/><path d="M-22 -40 Q-24 -92 0 -94 Q24 -92 22 -40Z" fill="#2f4a7a" stroke="#141a2a" stroke-width="3"/>
    <path d="M0 -92 V-44" stroke="#ffd34d" stroke-width="3"/><circle cx="-10" cy="-78" r="4" fill="#ffd34d"/>
    <path d="M20 -84 Q34 -76 30 -58" stroke="#2f4a7a" stroke-width="10" fill="none" stroke-linecap="round"/><g transform="translate(24 -62) rotate(-14)"><rect x="-13" y="-17" width="26" height="34" rx="3" fill="#e8dcc0" stroke="#5a4a32" stroke-width="2.5"/><rect x="-6" y="-20" width="12" height="6" rx="2" fill="#8a8f9a"/><path d="M-7 -6 H7 M-7 0 H7 M-7 6 H3" stroke="#5a6070" stroke-width="2"/></g>
    <path d="M-20 -82 Q-30 -62 -24 -44" stroke="#2f4a7a" stroke-width="10" fill="none" stroke-linecap="round"/>
    <circle cy="-110" r="18" fill="#c68a5c" stroke="#6a4226" stroke-width="3"/><circle cx="-6" cy="-111" r="2.4" fill="#1a1420"/><circle cx="6" cy="-111" r="2.4" fill="#1a1420"/><path d="M-6 -103 Q0 -98 6 -103" stroke="#1a1420" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    <path d="M-19 -112 Q-22 -134 0 -134 Q22 -134 19 -112 Q14 -126 0 -126 Q-14 -126 -19 -112Z" fill="#2a1a14"/><path d="M14 -128 Q24 -124 26 -112" stroke="#2a1a14" stroke-width="9" fill="none" stroke-linecap="round"/>
    <path d="M-20 -112 Q-20 -136 0 -136 Q20 -136 20 -112" stroke="#3a3f4d" stroke-width="4" fill="none"/><rect x="-25" y="-118" width="9" height="14" rx="4" fill="#3a3f4d"/><rect x="16" y="-118" width="9" height="14" rx="4" fill="#3a3f4d"/><path d="M-21 -106 Q-18 -96 -8 -98" stroke="#3a3f4d" stroke-width="2.5" fill="none"/><circle cx="-8" cy="-98" r="2.6" fill="#ff7a45"/></g>`;
  const face = `<svg viewBox="-28 -142 56 56" aria-hidden="true">${tamsin}</svg>`;
  // the scene is wide (1600 by 900) and keeps its bottom edge, so the pad, the tower and Tamsin stay in view on any
  // screen; css/menus.css pins her word bubble and the start button to those spots with the same scale (--u)
  const stars = Array.from({length: 190}, (_, k) => `<circle cx="${(k * k * 37 + k * 211) % 1600}" cy="${(k * k * 13 + k * 97) % 600}" r="${(k % 5) * .35 + .5}" fill="#fff" opacity="${.3 + (k % 7) / 10}"${k % 11 ? '' : ' class="rk-tw"'}/>`).join('');
  const tower = Array.from({length: 12}, (_, k) => `<path d="M830 ${846 - k * 40} L880 ${806 - k * 40} M880 ${846 - k * 40} L830 ${806 - k * 40}" stroke="#7a8296" stroke-width="3"/>`).join('');
  const pad = (x, y) => `<path d="M${x - 46} ${y} H${x + 46}" stroke="#5a6070" stroke-width="8"/><path d="M${x - 30} ${y + 4} V${y + 40} M${x + 30} ${y + 4} V${y + 40}" stroke="#3a3f4d" stroke-width="6"/>`;
  const scene = `<svg class="gm-mscene" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-label="The launch base at night: your rocket on its pad beside the tower, rival rockets on the far pads, and worlds in the sky">
    <defs><linearGradient id="rmSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#050a24"/><stop offset=".6" stop-color="#16224f"/><stop offset="1" stop-color="#3b3a78"/></linearGradient>
      <radialGradient id="rmGlow"><stop offset="0" stop-color="#7b4cc9" stop-opacity=".45"/><stop offset="1" stop-color="#7b4cc9" stop-opacity="0"/></radialGradient>
      <linearGradient id="rmBeam" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff6c8" stop-opacity=".35"/><stop offset="1" stop-color="#fff6c8" stop-opacity="0"/></linearGradient>
      <radialGradient id="rmShade" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#fff" stop-opacity=".3"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></radialGradient></defs>
    <rect width="1600" height="900" fill="url(#rmSky)"/>
    <ellipse cx="640" cy="260" rx="460" ry="230" fill="url(#rmGlow)"/>${stars}
    <path d="M640 250 Q860 120 1080 160 Q1230 190 1330 290" fill="none" stroke="#7dff9a" stroke-width="2" stroke-dasharray="4 8" opacity=".5"/>
    <g transform="translate(600 250)"><ellipse rx="96" ry="22" fill="none" stroke="#e8d07a" stroke-width="7" opacity=".7" transform="rotate(-16)"/><circle r="58" fill="#c49be8"/><circle r="58" fill="url(#rmShade)"/><path d="M-92 26 A96 22 -16 0 1 92 -26" fill="none" stroke="#e8d07a" stroke-width="7"/></g>
    <g transform="translate(1080 160)"><circle r="28" fill="#7cc6a0"/><circle r="28" fill="url(#rmShade)"/></g>
    <g transform="translate(1330 290)"><circle r="14" fill="#e9a35c"/><circle r="14" fill="url(#rmShade)"/></g>
    <path class="rm-beam" d="M330 900 L270 300 L390 300Z" fill="url(#rmBeam)"/><path class="rm-beam b2" d="M1440 900 L1400 320 L1520 330Z" fill="url(#rmBeam)"/>
    <path d="M0 690 L120 630 L260 680 L400 620 L540 690 L700 650 L860 700 L1000 640 L1160 690 L1300 630 L1460 680 L1600 640 V760 H0Z" fill="#1a1f3a"/>
    ${art({eng: 1, bst: 2, tank: 1, fin: 1}, C[(col + 1) % C.length], 330, 650, 1)}${art({eng: 3, bst: 1, tank: 2, fin: 2}, C[(col + 2) % C.length], 1450, 650, .9)}
    ${pad(330, 700)}${pad(1450, 700)}
    <rect y="740" width="1600" height="160" fill="#2a2f45"/><path d="M0 740 H1600" stroke="#4a5068" stroke-width="4"/>
    ${Array.from({length: 9}, (_, k) => `<path d="M${k * 190 - 40} 900 L${k * 190 + 40} 760" stroke="#ffd34d" stroke-width="6" stroke-dasharray="22 18" opacity=".35"/>`).join('')}
    <path d="M830 850 V370 M880 850 V370" stroke="#9aa2b6" stroke-width="7"/>${tower}<path d="M810 370 H900" stroke="#9aa2b6" stroke-width="8"/><circle class="rk-blink" cx="855" cy="358" r="7" fill="#ff5d5d"/>
    <path d="M880 560 H810 M880 700 H810" stroke="#9aa2b6" stroke-width="6"/>
    <rect x="610" y="756" width="220" height="24" rx="4" fill="#3a3f4d" stroke="#141a2a" stroke-width="3"/><rect x="626" y="756" width="188" height="8" fill="#ffd34d"/><path d="M640 780 V800 M800 780 V800" stroke="#3a3f4d" stroke-width="8"/>
    ${art({eng: 2, bst: 2, tank: 2, fin: 2}, C[col], 720, 630, 2.9)}
    <g transform="translate(1230 862) scale(1.3)">${tamsin}</g>
  </svg>`;
  return `<div class="gm-menu gm-mrocket">${scene}
    <div class="gm-mhud"><button class="gm-mback" data-gx="leave">← Back to games</button></div>
    <div class="gm-mat gm-mr-say"><div class="gm-msay gm-mbub"><span class="gm-mface">${face}</span><div><b>Flight director Tamsin</b>
        <p>Welcome to the base, pilot. First stop’s the workshop. Right answers earn you credits for parts: an engine, boosters, a tank, fins.</p>
        <p>Then everybody launches together. You’ll loop around each world until you get one right, then fire off. Leave as you cross the green mark and you’ll get a bigger push. Right answers in flight get saved up as boosts. At the far planet, ease off and set her down on the pad. Nobody’s timing you.</p></div></div></div>
    <div class="gm-mat gm-mr-board gm-mbox gm-mroutes"><b class="gm-mh">Pick your star route</b><div class="gm-mrlist">${lens.map(([l, v], i) => `<button class="gm-mroute${v === len ? ' on' : ''}" data-gslen="${v}" aria-pressed="${v === len}">${route(v + 1)}<b>${ROUTE[i] ? ROUTE[i][0] : esc(l)}</b><small>${ROUTE[i] ? ROUTE[i][1] + ' · ' : ''}${v + 1} hops</small></button>`).join('')}</div></div>
    <div class="gm-mat gm-mr-case gm-mbox gm-mcase" id="gsSrc"><span class="gm-mhandle" aria-hidden="true"></span><b class="gm-mh">Your flight case</b>${gmMenuSrc(g, {ic: file, all: ['Load every file', 'Unload them all']})}</div>
    <div class="gm-mat gm-mr-go gm-mgo"><button class="gm-mstart gm-mroad" data-gsgo><span><b>To the workshop</b><small>build your rocket</small></span><i aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></i></button><small id="gsN" data-unit="questions loaded" data-few="Load files with at least # questions"></small></div>
  </div>`;
};
