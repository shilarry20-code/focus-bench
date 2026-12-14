/* ---------- Start scenes: each reworked game opens in its own world ----------
   Instead of the shared start card, a reworked game opens on a scene from its world. What you choose before playing
   (length, which quizzes and terms) are things in that scene, and someone from the game tells you how it works. Each
   scene is designed from what its game is trying to be, and the words for that sit above it. The controls are the
   start card's own (see GM_MENU in js/games.js), so picks, lengths and the question count behave the same. */

/* ---- Balloon race ----
   What it is: a countryside hot-air balloon race at a summer fair, steering by height and riding the winds.
   Its start, in words: a launch field at sunrise, dew on the grass, burners roaring, rival crews already lifting off,
   a launch master with a flag. Courses are signposts, quizzes are flight charts packed in the basket, and you cast off
   the tether to start. */
GM_MENU['balloon-race'] = g => {
  const id = 'balloon-race', lens = GM_LEN[id], len = GM.opt[id] || lens[1][1];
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
    ${bal(RC_COLS[0], 260, 210, 1.05, 'gm-mbob', -1)}${bal(RC_COLS[2], 720, 300, .8, 'gm-mbob', -3)}${bal(RC_COLS[3], 900, 420, .6, 'gm-mbob', -2)}
    <path d="M0 600 Q140 545 300 585 T620 570 T1000 590 V700 H0Z" fill="#9fc98a"/>
    <path d="M0 640 Q200 600 420 640 T820 628 T1000 640 V720 H0Z" fill="#86bf6a"/>
    <g transform="translate(140 640)"><rect x="-30" y="-34" width="60" height="34" fill="#f4ead2" stroke="#4a3a2a" stroke-width="3"/><path d="M-38 -32 L0 -60 L38 -32Z" fill="#c0563a" stroke="#4a3a2a" stroke-width="3"/><rect x="-7" y="-18" width="14" height="18" fill="#7a5232"/></g>
    <path d="M0 690 Q300 660 640 690 T1000 684 V900 H0Z" fill="url(#bmGrass)"/>
    ${Array.from({length: 9}, (_, k) => `<g transform="translate(${30 + k * 120} 712)"><rect x="-3" y="-26" width="6" height="30" fill="#a07a50"/><rect x="-60" y="-20" width="120" height="5" fill="#c09a6a"/><rect x="-60" y="-9" width="120" height="5" fill="#c09a6a"/></g>`).join('')}
    <g transform="translate(900 840)"><path d="M0 0 V-120" stroke="#6a5a44" stroke-width="5"/><path class="gm-msock" d="M0 -118 L56 -110 L56 -94 L0 -88Z" fill="#ff7a45" stroke="#8a3a1a" stroke-width="2"/><path d="M18 -116 V-90 M36 -113 V-92" stroke="#fff" stroke-width="5"/></g>
    <g transform="translate(470 650)"><g transform="scale(3.1)">${RC_SPR.balloon(RC_COLS[1])}</g></g>
    <path d="M470 842 Q560 870 640 858" stroke="#8a6a3a" stroke-width="4" fill="none"/><path d="M640 846 L644 872" stroke="#5a3a1a" stroke-width="7" stroke-linecap="round"/>
    <g transform="translate(700 864)">${juno}</g>
    ${Array.from({length: 26}, (_, k) => { const x = (k * 157) % 1000, y = 760 + (k * 53) % 130; return `<path d="M${x} ${y} q3 -10 6 0 q3 -12 6 0" stroke="#3f7f2e" stroke-width="2.5" fill="none"/>`; }).join('')}
  </svg>`;
  return `<div class="gm-menu gm-mballoon">${scene}
    <div class="gm-mhud"><button class="gm-mback" data-gx="leave">← Back to the fair</button></div>
    <div class="gm-mside">
      <div class="gm-msay"><span class="gm-mface">${face}</span><div><b>Launch master Juno</b>
        <p>Morning, pilot! Every height up there blows at its own speed. Each right answer tops up your burner so you can climb, hold or drop, but climbing burns fuel, and a wrong answer cools your air so you sink.</p>
        <p>Mind the hills and the storm clouds. First balloon past the finish flags wins, and there’s no clock.</p></div></div>
      <div class="gm-mbox gm-mpost"><b class="gm-mh">Pick your course</b><div class="gm-mplanks">${lens.map(([l, v], i) => `<button class="gm-mplank${v === len ? ' on' : ''}" data-gslen="${v}" aria-pressed="${v === len}"><b>${COURSE[i] ? COURSE[i][0] : l}</b><small>${COURSE[i] ? COURSE[i][1] + ' · ' : ''}${v} rounds</small></button>`).join('')}</div></div>
      <div class="gm-mbox gm-mcharts" id="gsSrc"><b class="gm-mh">Flight charts in the basket</b>${gmMenuSrc(g, {ic: chart, all: ['Pack every chart', 'Take them all out']})}</div>
      <div class="gm-mgo"><button class="gm-mstart" data-gsgo>Cast off</button><small id="gsN" data-unit="questions aboard" data-few="Pack charts with at least # questions"></small></div>
    </div></div>`;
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
  const mons = team.length ? team.map((m, k) => `<g transform="translate(${760 + k * 110} ${352 - (k % 2) * 14}) scale(${k ? .62 : .78})"><g class="gm-mbob" style="animation-delay:${-k * .7}s"><g transform="scale(-1 1)">${mbArt(m.sp, m.evo)}</g></g></g>`).join('')
    : `<g transform="translate(720 0)"><rect x="-10" y="300" width="250" height="16" rx="4" fill="#a07a50" stroke="#5a4028" stroke-width="4"/><path d="M10 316 V350 M220 316 V350" stroke="#5a4028" stroke-width="8"/></g>${[770, 845, 920].map(orb).join('')}`;
  const scene = `<svg class="gm-mscene" viewBox="400 0 640 420" preserveAspectRatio="xMidYMax slice" aria-label="Pebbleford: Warden Hazel by the road out of town${team.length ? ', with your team' : ', with three capture orbs on a table'}">${mbBgTown()}<g transform="translate(610 372)">${mbGuide(1.05)}</g>${mons}</svg>`;
  const say = J ? `<p>Welcome back to Pebbleford! ${esc(mbName(team[0] || J.mons[0]))} is rested and ready to go. ${(J.badges || []).length ? `You’ve earned ${J.badges.length} badge${J.badges.length === 1 ? '' : 's'}` : 'You haven’t earned a badge yet'}, and you’ve caught ${(n => `${n} kind${n === 1 ? '' : 's'}`)(Object.keys(J.caught || {}).length)} of monster.</p>
      <p>Pack the journals you want to study from. Every move your team makes runs on what’s inside them: answer right and the move lands, answer fast for a critical hit. Each right answer shakes a capture orb, and a wrong one lets a wild monster break free.</p>`
    : `<p>Hello there! I’m Warden Hazel. Before anyone sets out from Pebbleford, they pack their study journals, because out there everything runs on what’s inside them.</p>
      <p>Your monsters fight with moves, and each move is a question you answer: get it right and it lands, answer fast for a critical hit. To catch a wild monster, throw an orb, and every right answer is a shake. Pack your journals, then come meet the three young monsters waiting for a partner.</p>`;
  const card = J ? `<div class="gm-mbox gm-mcard"><b class="gm-mh">Trainer card</b><div class="gm-mteam">${team.map(m => `<span title="${esc(mbName(m))}">${mbThumb(m, 54)}</span>`).join('')}</div>
      <div class="gm-mstats"><span><b>${(J.badges || []).length}</b><small>badges</small></span><span><b>${Object.keys(J.caught || {}).length}</b><small>in the Dex</small></span><span><b>${J.coins || 0}</b><small>coins</small></span><span><b>${esc(regN)}</b><small>where you are</small></span></div></div>` : '';
  return `<div class="gm-menu gm-mmon">${scene}
    <div class="gm-mhud"><button class="gm-mback" data-gx="leave">← Back to games</button></div>
    <div class="gm-mside">
      <div class="gm-msay"><span class="gm-mface"><svg viewBox="-34 -192 68 68" aria-hidden="true">${mbGuide()}</svg></span><div><b>Warden Hazel</b>${say}</div></div>
      ${card}
      <div class="gm-mbox gm-mpack" id="gsSrc"><b class="gm-mh">Your backpack</b>${gmMenuSrc(g, {ic: book, all: ['Pack every journal', 'Unpack them all']})}</div>
      <div class="gm-mgo"><button class="gm-mstart" data-gsgo>${J ? 'Set out' : 'Begin your journey'}</button><small id="gsN" data-unit="questions packed" data-few="Pack journals with at least # questions"></small></div>
    </div></div>`;
};
