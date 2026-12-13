/* ---------- Games: the races ----------
   Ten races on one engine, each with its own scene, racers, question board, answer tiles, results and a rule of its
   own (Boat race lives in games.js). Answer questions to move; you race 3 other players (Turtle vs hare: one hare).
   A race is set up by a config:
     axis    'x' (left to right), 'up' (bottom to top) or 'down' (top to bottom)
     scene   the background drawing; sprite(color, p) draws a racer at its spot
     wind    seconds per question (0 = no timer); slow: how much slower the other players answer
     step    what an answer does to a racer: {d: steps, lock: ms you can't answer, note: what happened}
   Paper planes are different: a racer has height and distance, and the longest flight wins. */

const RC_COLS = ['#ffd34d', '#ff7a45', '#7dc36b', '#b9a7ff'];   // player, you, player, player (lanes top to bottom / left to right)
const rcLanes = (n, a, b) => n === 2 ? [a + (b - a) * .28, a + (b - a) * .72] : [0, 1, 2, 3].map(k => a + (b - a) * (k + .5) / 4);

/* ---- racers ---- */
const RC_SPR = {
  // a go-kart from the side: a low rounded tub with a nose and a number, a seat, the engine and exhaust at the back,
  // and a driver (body in a racing suit, arms on the wheel, a helmet with a visor) sitting in it, on two exposed wheels
  kart: c => `<g><ellipse cx="0" cy="24" rx="50" ry="5" fill="#000" opacity=".28"/>
    <rect x="-44" y="-8" width="18" height="14" rx="3" fill="#5b616b" stroke="#1b1d24" stroke-width="2"/><path d="M-44 -2 h-8 q-4 0 -4 -4" stroke="#8a8f99" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M-30 -10 V-26 Q-30 -30 -26 -30 H-22 V-10Z" fill="#2b2f3a" stroke="#1b1d24" stroke-width="2"/>
    <path d="M-18 -6 Q-18 -22 -8 -24 Q2 -24 4 -12 L16 -12 L16 -6Z" fill="#2b4a8a" stroke="#1b1d24" stroke-width="2" stroke-linejoin="round"/><path d="M-4 -16 L14 -12" stroke="#2b4a8a" stroke-width="6" stroke-linecap="round"/><path d="M-4 -16 L14 -12" stroke="#1b1d24" stroke-width="1" opacity=".3"/>
    <path d="M16 -20 L20 -6" stroke="#1b1d24" stroke-width="3" stroke-linecap="round"/><ellipse cx="15" cy="-20" rx="2.5" ry="6" fill="#1b1d24" transform="rotate(18 15 -20)"/><circle cx="14" cy="-13" r="3" fill="#f2c9a0" stroke="#1b1d24" stroke-width="1.2"/>
    <circle cx="-8" cy="-30" r="11" fill="${c}" stroke="#1b1d24" stroke-width="2.5"/><path d="M-18 -33 Q-8 -44 2 -36" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M-2 -34 Q6 -33 5 -25 L-3 -25Z" fill="#1f2a44" stroke="#1b1d24" stroke-width="1.8" stroke-linejoin="round"/><path d="M0 -32 l3 3" stroke="#9fd6ff" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M-42 6 Q-42 -6 -30 -8 H20 Q36 -8 46 2 Q48 6 44 10 H-38 Q-42 10 -42 6Z" fill="${c}" stroke="#1b1d24" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M-38 10 H44 Q40 14 34 14 H-34Z" fill="#000" opacity=".22"/><path d="M-30 -3 H20" stroke="#fff" stroke-width="2.5" opacity=".6" stroke-linecap="round"/>
    <circle cx="32" cy="1" r="6.5" fill="#fff" stroke="#1b1d24" stroke-width="1.5"/>
    <g><circle cx="-28" cy="13" r="12" fill="#15171c" stroke="#000" stroke-width="1"/><circle cx="-28" cy="13" r="8" fill="none" stroke="#3a3f4a" stroke-width="2" stroke-dasharray="3 3"/><circle cx="-28" cy="13" r="4.5" fill="#c9ccd2" stroke="#5b616b" stroke-width="1.5"/></g>
    <g><circle cx="30" cy="15" r="9" fill="#15171c" stroke="#000" stroke-width="1"/><circle cx="30" cy="15" r="3.5" fill="#c9ccd2" stroke="#5b616b" stroke-width="1.5"/></g></g>`,
  rocket: c => `<g><g class="rc-flame"><path d="M-12 36 Q-8 64 0 80 Q8 64 12 36Z" fill="#ff6a3d"/><path d="M-8 36 Q-4 56 0 66 Q4 56 8 36Z" fill="#ffb347"/><path d="M-4 36 Q0 50 4 36Z" fill="#fff3b0"/></g>
    <path d="M-10 30 H10 L13 40 H-13Z" fill="#5b616b" stroke="#2b2f3a" stroke-width="2"/>
    <path d="M-14 4 L-32 30 L-30 38 L-13 30Z" fill="${c}" stroke="#2b2f3a" stroke-width="2.5" stroke-linejoin="round"/><path d="M14 4 L32 30 L30 38 L13 30Z" fill="${c}" stroke="#2b2f3a" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M0 -46 C20 -26 19 8 15 32 H-15 C-19 8 -20 -26 0 -46Z" fill="#f3f5fa" stroke="#2b2f3a" stroke-width="3"/><path d="M6 -38 C16 -22 16 8 13 30 H6 C9 8 9 -20 6 -38Z" fill="#d3d9e6"/>
    <path d="M0 -46 C10 -37 14 -28 15 -20 H-15 C-14 -28 -10 -37 0 -46Z" fill="${c}" stroke="#2b2f3a" stroke-width="3" stroke-linejoin="round"/><path d="M-16 -12 H16" stroke="${c}" stroke-width="4"/><path d="M-16 20 H16" stroke="${c}" stroke-width="4"/>
    <circle cx="0" cy="2" r="8.5" fill="#8fd3ff" stroke="#2b2f3a" stroke-width="3"/><path d="M-4 -1 q2 -4 6 -3" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/>
    ${[[-11, -6], [11, -6], [-11, 14], [11, 14]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.2" fill="#8a93a8"/>`).join('')}<path d="M0 32 V40" stroke="#2b2f3a" stroke-width="2"/></g>`,
  // a snail: a soft body with a slime shine, eye stalks with pupils and a smile, and a spiral shell with ridges
  // and a highlight
  snail: c => `<g><path d="M-60 18 Q-40 14 -30 18" stroke="#bfe6ff" stroke-width="4" fill="none" opacity=".7" stroke-linecap="round"/>
    <path d="M-46 18 Q-44 4 -22 4 L28 2 Q38 -4 44 2 Q52 10 48 18Z" fill="#e8c99a" stroke="#8a6a3a" stroke-width="2.5" stroke-linejoin="round"/><path d="M-36 12 Q0 8 40 10" stroke="#fff" stroke-width="2.5" opacity=".6" fill="none" stroke-linecap="round"/>
    <path d="M34 2 Q34 -16 40 -26 M42 2 Q48 -14 56 -20" stroke="#c9a46a" stroke-width="4" fill="none" stroke-linecap="round"/>
    <circle cx="40" cy="-27" r="5.5" fill="#fff" stroke="#8a6a3a" stroke-width="1.5"/><circle cx="41" cy="-27" r="2.6" fill="#1b1d24"/><circle cx="56" cy="-21" r="5.5" fill="#fff" stroke="#8a6a3a" stroke-width="1.5"/><circle cx="57" cy="-21" r="2.6" fill="#1b1d24"/>
    <path d="M40 9 Q45 13 49 9" stroke="#8a6a3a" stroke-width="2" fill="none" stroke-linecap="round"/><circle cx="36" cy="7" r="2.5" fill="#ff9fb4" opacity=".7"/>
    <circle cx="-2" cy="-14" r="24" fill="${c}" stroke="#5a3a1a" stroke-width="3"/><path d="M-2 -14 m-3 1 a3.5 3.5 0 1 1 7 -2 a9 9 0 1 1 -16 4 a14.5 14.5 0 1 1 26 -8 a19 19 0 0 1 -1 18" stroke="#5a3a1a" stroke-width="2.5" fill="none" stroke-linecap="round" opacity=".8"/>
    <path d="M-16 -30 Q-8 -38 4 -36" stroke="#fff" stroke-width="4" fill="none" opacity=".55" stroke-linecap="round"/></g>`,
  // a racehorse at full gallop with a jockey: arched neck, ear and mane, a flowing tail, four legs mid-stride with
  // hooves, a numbered saddle cloth, and the jockey in silks with a cap, crouched over the reins
  horse: c => `<g class="rc-gallop"><ellipse cx="0" cy="34" rx="44" ry="5" fill="#000" opacity=".25"/>
    <path d="M-36 -10 Q-56 -8 -58 10 Q-50 2 -44 4 Q-54 14 -50 22 Q-42 8 -34 2" fill="#3b2414"/>
    <g class="rc-leg a"><path d="M-24 6 L-40 22 L-48 30" stroke="#6b4428" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="-48" cy="30" r="3.5" fill="#2b1a0e"/></g><g class="rc-leg b"><path d="M-12 8 L-6 22 L-14 32" stroke="#5a3820" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="-14" cy="32" r="3.5" fill="#2b1a0e"/></g>
    <path d="M-36 -8 Q-40 -22 -18 -22 L18 -20 Q32 -20 34 -10 L38 -6 Q40 10 22 12 L-24 12 Q-38 10 -36 -8Z" fill="#8a5a32" stroke="#3b2414" stroke-width="2.5" stroke-linejoin="round"/>
    <g class="rc-leg b"><path d="M20 6 L34 18 L46 22" stroke="#6b4428" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="46" cy="22" r="3.5" fill="#2b1a0e"/></g><g class="rc-leg a"><path d="M12 8 L16 24 L26 30" stroke="#8a5a32" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="26" cy="30" r="3.5" fill="#2b1a0e"/></g>
    <path d="M24 -16 Q30 -34 42 -42 L54 -40 Q62 -36 62 -30 Q60 -26 54 -28 L46 -26 Q40 -16 34 -6Z" fill="#8a5a32" stroke="#3b2414" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M44 -42 L46 -52 L50 -42Z" fill="#8a5a32" stroke="#3b2414" stroke-width="2" stroke-linejoin="round"/><path d="M26 -16 Q30 -34 44 -44 Q36 -32 34 -18Z" fill="#3b2414"/>
    <circle cx="52" cy="-36" r="2" fill="#1b1d24"/><path d="M60 -30 h1" stroke="#3b2414" stroke-width="3" stroke-linecap="round"/><path d="M42 -32 L58 -32" stroke="#c9a46a" stroke-width="1.5"/>
    <path d="M-16 -22 L8 -22 L10 2 L-14 2Z" fill="#fff" stroke="${c}" stroke-width="3"/><text x="-3" y="-6" text-anchor="middle" font-family="'Archivo Black',sans-serif" font-size="11" fill="#1b1d24">${['1', '2', '3', '4'][RC_COLS.indexOf(c)] || ''}</text>
    <path d="M-6 -22 Q-8 -36 4 -40 L16 -30 L12 -24Z" fill="${c}" stroke="#1b1d24" stroke-width="2" stroke-linejoin="round"/><path d="M10 -32 L30 -30" stroke="${c}" stroke-width="5" stroke-linecap="round"/><circle cx="30" cy="-30" r="2.6" fill="#f2c9a0" stroke="#1b1d24" stroke-width="1"/><path d="M30 -30 L46 -30" stroke="#3b2414" stroke-width="1.5"/>
    <circle cx="8" cy="-46" r="7.5" fill="#f2c9a0" stroke="#1b1d24" stroke-width="2"/><path d="M0 -48 Q8 -58 16 -48Z" fill="${c}" stroke="#1b1d24" stroke-width="2" stroke-linejoin="round"/><path d="M14 -49 h6" stroke="#1b1d24" stroke-width="2.5" stroke-linecap="round"/></g>`,
  // a hot-air balloon: six gores alternating the balloon's colour with white, shading on one side, a crown cap and a
  // skirt, ropes down to a woven wicker basket, and a burner flame
  balloon: c => `<g><path d="M-14 26 L-10 46 M14 26 L10 46 M-4 30 L-4 46 M4 30 L4 46" stroke="#5a3a1a" stroke-width="1.8"/>
    <path class="rc-burn" d="M-4 38 Q0 26 4 38Z" fill="#ffb347"/>
    <path d="M-13 44 H13 L11 62 H-11Z" fill="#c98a4b" stroke="#5a3a1a" stroke-width="2" stroke-linejoin="round"/><path d="M-12 50 H12 M-11.5 56 H11.5" stroke="#8a5a2a" stroke-width="1.5"/>${[-7, -2, 3, 8].map(x => `<path d="M${x} 44 V62" stroke="#8a5a2a" stroke-width="1" opacity=".7"/>`).join('')}<rect x="-15" y="42" width="30" height="4" rx="2" fill="#7a4a24"/>
    <path d="M0 -50 C-46 -50 -46 8 -14 26 H14 C46 8 46 -50 0 -50Z" fill="#fff" stroke="#3b2a1a" stroke-width="2.5"/>
    <path d="M0 -50 C-30 -50 -36 6 -14 26 H-6 C-20 6 -20 -50 0 -50Z" fill="${c}"/><path d="M0 -50 C20 -50 20 6 6 26 H14 C36 6 30 -50 0 -50Z" fill="${c}"/>
    <path d="M0 -50 C30 -50 38 0 14 26 H6 C28 0 22 -46 0 -50Z" fill="#000" opacity=".12"/><path d="M-26 -28 Q-28 -12 -22 2" stroke="#fff" stroke-width="5" fill="none" opacity=".45" stroke-linecap="round"/>
    <path d="M0 -50 C-46 -50 -46 8 -14 26 H14 C46 8 46 -50 0 -50Z" fill="none" stroke="#3b2a1a" stroke-width="2.5"/><ellipse cx="0" cy="-48" rx="9" ry="4" fill="${c}" stroke="#3b2a1a" stroke-width="2"/><rect x="-14" y="24" width="28" height="6" rx="2" fill="${c}" stroke="#3b2a1a" stroke-width="2"/></g>`,
  // a swimmer doing freestyle, seen from above: arms that take turns reaching forward and pulling back (mirrored on
  // each side), a gentle kick, a body in a swimsuit, and a head in a coloured cap with goggles
  swim: c => `<g class="rc-roll"><g class="rc-kick"><path d="M-36 -4 L-20 -3 M-36 4 L-20 3" stroke="#f1c7a0" stroke-width="5.5" stroke-linecap="round"/></g>
    <g class="rc-stroke a"><path d="M8 -8 L38 -8" stroke="#f1c7a0" stroke-width="6" stroke-linecap="round"/><circle cx="38" cy="-8" r="3.5" fill="#f1c7a0"/></g>
    <g class="rc-stroke b"><path d="M8 8 L38 8" stroke="#f1c7a0" stroke-width="6" stroke-linecap="round"/><circle cx="38" cy="8" r="3.5" fill="#f1c7a0"/></g>
    <ellipse cx="0" cy="0" rx="20" ry="9.5" fill="#f1c7a0" stroke="#b8805a" stroke-width="1.5"/><path d="M-14 -7 Q-18 0 -14 7 L-4 8 Q-2 0 -4 -8Z" fill="#1f3a6a"/>
    <circle cx="24" cy="0" r="10" fill="${c}" stroke="#1b1d24" stroke-width="2"/><path d="M18 -4 Q24 -8 30 -4" stroke="#fff" stroke-width="2" fill="none" opacity=".6"/><rect x="29" y="-6" width="5" height="4" rx="1.5" fill="#1b2a4a"/><rect x="29" y="2" width="5" height="4" rx="1.5" fill="#1b2a4a"/></g>`,
  // a skier from above, heading down the slope: two skis with curled tips, poles, a puffy jacket in their colour,
  // a helmet with goggles, and a spray of snow off the back
  ski: c => `<g><g class="rc-spray"><ellipse cx="0" cy="-46" rx="16" ry="6" fill="#fff" opacity=".8"/><ellipse cx="-8" cy="-56" rx="8" ry="4" fill="#fff" opacity=".5"/><ellipse cx="9" cy="-58" rx="7" ry="3.5" fill="#fff" opacity=".45"/></g>
    <path d="M-12 -38 L-9 40 Q-9 46 -13 46" stroke="#1b1d24" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M12 -38 L9 40 Q9 46 13 46" stroke="#1b1d24" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M-12 -38 L-9 40 M12 -38 L9 40" stroke="${c}" stroke-width="2"/>
    <path d="M-24 -2 L-30 26 M24 -2 L30 26" stroke="#8a8f99" stroke-width="2.5" stroke-linecap="round"/><circle cx="-30" cy="26" r="3" fill="none" stroke="#5b616b" stroke-width="1.5"/><circle cx="30" cy="26" r="3" fill="none" stroke="#5b616b" stroke-width="1.5"/>
    <path d="M-11 -8 Q-20 -8 -24 -2 M11 -8 Q20 -8 24 -2" stroke="${c}" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="-24" cy="-2" r="3.8" fill="#2b2f3a"/><circle cx="24" cy="-2" r="3.8" fill="#2b2f3a"/>
    <ellipse cx="0" cy="2" rx="15" ry="19" fill="${c}" stroke="#1b1d24" stroke-width="2.5"/><path d="M-6 -12 Q0 -8 6 -12" stroke="#fff" stroke-width="3" fill="none" opacity=".7"/><path d="M-9 -2 Q-12 6 -8 14" stroke="#fff" stroke-width="3" fill="none" opacity=".35" stroke-linecap="round"/>
    <circle cx="0" cy="-20" r="10" fill="#fff" stroke="#1b1d24" stroke-width="2.5"/><path d="M-9 -16 Q0 -10 9 -16 L8 -12 Q0 -7 -8 -12Z" fill="#ff9a3d" stroke="#1b1d24" stroke-width="1.5"/><path d="M-6 -26 Q0 -30 6 -26" stroke="${c}" stroke-width="3" fill="none"/></g>`,
  // a folded paper plane: two wings with a centre crease, a darker underside, a stripe in the player's colour, and a
  // short airflow trail
  plane: c => `<g><path class="rc-trail" d="M-44 2 h-26 M-40 8 h-18" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".8"/>
    <path d="M-40 0 L46 -8 L-22 22 Z" fill="#e6ebf2" stroke="#46505f" stroke-width="2.5" stroke-linejoin="round"/><path d="M-40 0 L46 -8 L-30 12Z" fill="#cfd6e2"/>
    <path d="M-40 0 L46 -8 L-12 6 Z" fill="#fff" stroke="#46505f" stroke-width="2.5" stroke-linejoin="round"/><path d="M-40 0 L46 -8 L-18 -14Z" fill="#fdfdfd" stroke="#46505f" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M-30 -4 L28 -9" stroke="${c}" stroke-width="4" stroke-linecap="round"/><path d="M-26 -10 L10 -11" stroke="#c4cddb" stroke-width="1.2"/><path d="M-40 0 L46 -8" stroke="#46505f" stroke-width="1.5"/></g>`,
  // the turtle: domed shell with plates, a rim and a pale belly, stubby walking legs, a smiling head with a shine in its eye
  turtle: c => `<g class="rc-gallop">
    <path d="M-40 10 L-52 15 L-40 17Z" fill="#8fd06c" stroke="#3d6b2a" stroke-width="2" stroke-linejoin="round"/>
    ${[[-28, 'b'], [-10, ''], [12, 'b'], [26, '']].map(([x, b]) => `<g class="rc-leg ${b}"><path d="M${x - 6} 10 Q${x - 7} 22 ${x - 8} 26 Q${x} 29 ${x + 8} 26 Q${x + 6} 18 ${x + 6} 10Z" fill="#8fd06c" stroke="#3d6b2a" stroke-width="2"/><path d="M${x - 5} 26 v-2 M${x} 27 v-2 M${x + 5} 26 v-2" stroke="#3d6b2a" stroke-width="1.5"/></g>`).join('')}
    <path d="M30 6 Q38 -2 44 -8" stroke="#3d6b2a" stroke-width="15" stroke-linecap="round" fill="none"/><path d="M30 6 Q38 -2 44 -8" stroke="#8fd06c" stroke-width="11" stroke-linecap="round" fill="none"/>
    <ellipse cx="52" cy="-12" rx="15" ry="11" fill="#8fd06c" stroke="#3d6b2a" stroke-width="2.5"/><ellipse cx="50" cy="-17" rx="7" ry="3" fill="#b5e695" opacity=".8"/>
    <circle cx="56" cy="-15" r="4.2" fill="#fff" stroke="#3d6b2a" stroke-width="1.2"/><circle cx="57.5" cy="-15" r="2.4" fill="#1b1d24"/><circle cx="58.3" cy="-16" r=".9" fill="#fff"/>
    <path d="M56 -6 Q61 -4 65 -8" stroke="#2c4d1e" stroke-width="2" fill="none" stroke-linecap="round"/><circle cx="64" cy="-12" r="1" fill="#2c4d1e"/><ellipse cx="51" cy="-7" rx="3" ry="2" fill="#f49a8a" opacity=".6"/>
    <path d="M-42 12 Q-44 4 -38 4 H38 Q44 4 42 12 Q40 18 32 18 H-32 Q-40 18 -42 12Z" fill="#e8d28a" stroke="#8a7432" stroke-width="2"/>
    <path d="M-40 8 Q-38 -34 0 -34 Q38 -34 40 8Z" fill="${c}" stroke="#2f4a1a" stroke-width="3"/>
    <path d="M-40 8 Q-38 -34 0 -34 Q38 -34 40 8Z" fill="url(#ttShade)"/>
    <g fill="#fff" fill-opacity=".14" stroke="#2f4a1a" stroke-width="2.2" stroke-linejoin="round"><path d="M-10 -22 L10 -22 L16 -8 L10 6 L-10 6 L-16 -8Z"/><path d="M-16 -8 L-10 -22 L-20 -28 Q-32 -18 -36 -4 Z"/><path d="M16 -8 L10 -22 L20 -28 Q32 -18 36 -4 Z"/><path d="M-16 -8 L-36 -4 Q-39 2 -39 7 L-10 6Z"/><path d="M16 -8 L36 -4 Q39 2 39 7 L10 6Z"/><path d="M-10 -22 L10 -22 L20 -28 Q0 -36 -20 -28Z"/></g>
    <path d="M-26 -20 Q-14 -32 4 -31" stroke="#fff" stroke-opacity=".55" stroke-width="3.5" fill="none" stroke-linecap="round"/>
    <path d="M-38 7 H38" stroke="#2f4a1a" stroke-width="2"/></g>`,
  // the hare: long ears with pink insides, a fluffy tail, a big back leg, whiskers, and a scarf in its colour that flaps;
  // when it naps its eyes close and its legs stop
  hare: c => `<g class="rc-gallop">
    <g class="rc-leg b"><path d="M-30 8 Q-40 22 -34 28 H-16 Q-14 24 -20 20 Q-14 12 -18 4Z" fill="#d9d1c5" stroke="#6b645a" stroke-width="2.2"/></g>
    <g class="rc-leg"><path d="M14 10 Q16 22 12 28 H22 Q24 20 22 8Z" fill="#d9d1c5" stroke="#6b645a" stroke-width="2.2"/></g>
    <circle cx="-42" cy="-4" r="9" fill="#fff" stroke="#c9c2b8" stroke-width="1.5"/><circle cx="-44" cy="-6" r="4" fill="#fff"/>
    <path d="M-38 6 Q-40 -22 -8 -20 Q22 -20 26 2 Q24 18 0 18 H-26 Q-38 18 -38 6Z" fill="#cfc6b9" stroke="#6b645a" stroke-width="2.5"/>
    <path d="M-10 14 Q4 18 18 10 Q14 0 4 2 Q-6 4 -10 14Z" fill="#efe9e0"/>
    <path d="M-34 4 Q-38 -12 -20 -14 Q-10 2 -18 16 Q-30 16 -34 4Z" fill="#c2b8a9" stroke="#6b645a" stroke-width="2"/>
    <g class="rc-leg b"><path d="M6 8 Q4 22 2 28 H12 Q14 18 14 6Z" fill="#d9d1c5" stroke="#6b645a" stroke-width="2.2"/></g>
    <g class="rc-sway"><path d="M28 -22 Q16 -58 26 -64 Q36 -50 36 -24Z" fill="#cfc6b9" stroke="#6b645a" stroke-width="2.3"/><path d="M29 -28 Q22 -54 27 -58 Q32 -48 33 -30Z" fill="#f4b6c0"/></g>
    <path d="M36 -24 Q40 -60 52 -58 Q52 -40 42 -20Z" fill="#cfc6b9" stroke="#6b645a" stroke-width="2.3"/><path d="M38 -28 Q42 -52 49 -53 Q48 -40 41 -26Z" fill="#f4b6c0"/>
    <path d="M20 -10 Q20 -30 38 -28 Q54 -26 54 -10 Q54 2 40 4 Q22 4 20 -10Z" fill="#cfc6b9" stroke="#6b645a" stroke-width="2.5"/>
    <ellipse cx="47" cy="-5" rx="8" ry="6" fill="#efe9e0"/><path d="M52 -9 q3 -1 3 2 q-1 3 -3 1z" fill="#e58a9a"/>
    <path d="M50 -4 l14 -3 M50 -2 l14 2 M49 0 l12 5" stroke="#6b645a" stroke-width="1"/>
    <g class="rc-open"><circle cx="40" cy="-14" r="4.5" fill="#fff" stroke="#6b645a" stroke-width="1.2"/><circle cx="41.5" cy="-14" r="2.8" fill="#3a2a1e"/><circle cx="42.4" cy="-15.2" r="1" fill="#fff"/></g>
    <path class="rc-shut" d="M36 -13 Q40 -10 44 -13" stroke="#3a2a1e" stroke-width="2" fill="none" stroke-linecap="round"/>
    <ellipse cx="34" cy="-4" rx="3.5" ry="2.2" fill="#f49a8a" opacity=".55"/>
    <path d="M14 -6 Q24 2 34 -2 L32 6 Q22 10 12 2Z" fill="${c}" stroke="#00000055" stroke-width="1.5"/><g class="rc-flag"><path d="M16 0 Q6 4 -2 2 L2 10 Q10 10 18 6Z" fill="${c}" stroke="#00000055" stroke-width="1.5"/></g>
    <text class="rc-z" x="44" y="-70" font-family="Fraunces, serif" font-weight="800" font-size="26" fill="#5a6b8a">Zzz</text></g>`,
};
// a passenger coach: rounded roof, a row of lit windows, a stripe in the train's colour, two bogies and a coupler
const rcTrainCar = (c, k) => `<g transform="translate(${-62 - k * 36} 0)"><path d="M-16 -18 Q-16 -22 -12 -22 H12 Q16 -22 16 -18Z" fill="#3a3f4a" stroke="#1b1d24" stroke-width="1.5"/><rect x="-16" y="-18" width="32" height="24" rx="2" fill="#2f5a3a" stroke="#1b1d24" stroke-width="2"/><rect x="-16" y="0" width="32" height="4" fill="${c}"/>${[-11, -2, 7].map(x => `<rect x="${x}" y="-13" width="6" height="8" rx="1" fill="#ffe9a0" stroke="#1b1d24" stroke-width="1"/>`).join('')}<rect x="-14" y="6" width="28" height="3" fill="#1b1d24"/><circle cx="-9" cy="11" r="4.5" fill="#2b2f3a" stroke="#1b1d24" stroke-width="1.5"/><circle cx="9" cy="11" r="4.5" fill="#2b2f3a" stroke="#1b1d24" stroke-width="1.5"/><circle cx="-9" cy="11" r="1.5" fill="#c9ccd2"/><circle cx="9" cy="11" r="1.5" fill="#c9ccd2"/><path d="M16 4 h4" stroke="#1b1d24" stroke-width="3"/></g>`;
// a steam engine: cab with a window and roof, a banded boiler, smokebox and chimney with puffs, a headlamp, a red
// cowcatcher, spoked driving wheels joined by a rod, and a small front wheel
const rcEngine = c => `<g><g class="rc-puff"><circle cx="24" cy="-40" r="6" fill="#fff" opacity=".85"/><circle cx="14" cy="-50" r="8" fill="#fff" opacity=".6"/><circle cx="0" cy="-58" r="10" fill="#fff" opacity=".35"/></g>
    <rect x="-34" y="-30" width="22" height="34" rx="2" fill="${c}" stroke="#1b1d24" stroke-width="2.5"/><path d="M-38 -32 H-8 V-28 H-38Z" fill="#2b2f3a" stroke="#1b1d24" stroke-width="1.5"/><rect x="-29" y="-25" width="12" height="11" rx="1.5" fill="#9fd6ff" stroke="#1b1d24" stroke-width="1.5"/>
    <rect x="-12" y="-18" width="34" height="20" rx="9" fill="#2b2f3a" stroke="#1b1d24" stroke-width="2.5"/>${[-4, 6, 14].map(x => `<path d="M${x} -18 V2" stroke="${c}" stroke-width="2.5"/>`).join('')}<rect x="18" y="-20" width="8" height="24" rx="2" fill="#1b1d24"/>
    <path d="M19 -20 L17 -34 H29 L27 -20Z" fill="#2b2f3a" stroke="#1b1d24" stroke-width="2"/><rect x="15" y="-37" width="16" height="4" rx="1" fill="#1b1d24"/><circle cx="4" cy="-22" r="3.5" fill="${c}" stroke="#1b1d24" stroke-width="1.5"/>
    <circle cx="28" cy="-10" r="3.5" fill="#ffe9a0" stroke="#1b1d24" stroke-width="1.5"/><path d="M26 2 L36 14 H22Z" fill="#e5383b" stroke="#1b1d24" stroke-width="2" stroke-linejoin="round"/><rect x="-36" y="2" width="62" height="4" fill="#1b1d24"/>
    ${[-24, -6].map(x => `<g><circle cx="${x}" cy="12" r="8" fill="#e5383b" stroke="#1b1d24" stroke-width="2"/>${[0, 45, 90, 135].map(a => `<path d="M${x} 5 V19" stroke="#1b1d24" stroke-width="1.5" transform="rotate(${a} ${x} 12)"/>`).join('')}<circle cx="${x}" cy="12" r="2.5" fill="#c9ccd2" stroke="#1b1d24" stroke-width="1"/></g>`).join('')}<circle cx="14" cy="14" r="5" fill="#e5383b" stroke="#1b1d24" stroke-width="2"/><path d="M-24 15 H-6" stroke="#c9ccd2" stroke-width="3" stroke-linecap="round"/></g>`;

// a living sky for any scene: a few soft clouds that drift, and a small flock that flaps its way across
const rcClouds = cs => cs.map(([x, y, k], i) => `<g transform="translate(${x} ${y}) scale(${k})"><g class="rc-cloud" style="animation-delay:${-i * 9}s"><ellipse cx="0" cy="8" rx="70" ry="14" fill="#e3f1ff"/><ellipse cx="-28" cy="0" rx="32" ry="18" fill="#fff"/><ellipse cx="8" cy="-10" rx="36" ry="24" fill="#fff"/><ellipse cx="42" cy="0" rx="26" ry="14" fill="#fff"/></g></g>`).join('');
const rcFlock = (x, y, delay = 0) => `<g class="rc-birds" style="animation-delay:${delay}s"><g stroke="#2a3a5a" stroke-width="2.5" fill="none" stroke-linecap="round"><path class="rc-wing" d="M${x} ${y} q7 -7 14 0 q7 -7 14 0"/><path class="rc-wing" style="animation-delay:-.2s" d="M${x + 40} ${y - 14} q5 -5 10 0 q5 -5 10 0"/><path class="rc-wing" style="animation-delay:-.4s" d="M${x + 18} ${y + 16} q6 -6 12 0 q6 -6 12 0"/></g></g>`;

/* ---- scenes ---- */
const PP_PX = 11;   // paper planes: pixels per metre
const rcStars = (n, h = 560) => { const rnd = mulberry32(n * 7919 + h); return Array.from({length: n}, (_, k) => { const x = Math.round(rnd() * 1440), y = Math.round(rnd() * h), big = rnd() < .14; return big ? `<g class="rc-tw" style="animation-delay:${(rnd() * 3).toFixed(1)}s"><path d="M${x} ${y - 5} L${x + 1.2} ${y - 1.2} L${x + 5} ${y} L${x + 1.2} ${y + 1.2} L${x} ${y + 5} L${x - 1.2} ${y + 1.2} L${x - 5} ${y} L${x - 1.2} ${y - 1.2}Z" fill="#fff"/></g>` : `<circle cx="${x}" cy="${y}" r="${(.7 + rnd() * 1.1).toFixed(1)}" fill="#fff" opacity="${(.35 + rnd() * .55).toFixed(2)}"/>`; }).join(''); };
const RC_SCENE = {
  // a karting circuit: sky and a far skyline, two covered grandstands full of fans with flags, sponsor boards,
  // mown grass, tire walls, curbs, the track with skid marks, start-grid boxes, a start gantry and a checkered finish arch
  kart: (L) => `<defs><linearGradient id="krSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6ec1ff"/><stop offset="1" stop-color="#d6f0ff"/></linearGradient>
      <pattern id="rcCurb" width="48" height="16" patternUnits="userSpaceOnUse"><rect width="24" height="16" fill="#e5383b"/><rect x="24" width="24" height="16" fill="#fff"/></pattern><pattern id="rcChk" width="20" height="20" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="#111"/><rect x="10" y="10" width="10" height="10" fill="#111"/><rect x="10" width="10" height="10" fill="#fff"/><rect y="10" width="10" height="10" fill="#fff"/></pattern>
      <pattern id="krAsph" width="60" height="60" patternUnits="userSpaceOnUse"><rect width="60" height="60" fill="#3b3f4a"/><circle cx="8" cy="12" r="1.2" fill="#4a4f5c"/><circle cx="38" cy="30" r="1" fill="#2f333c"/><circle cx="22" cy="48" r="1.3" fill="#4a4f5c"/><circle cx="52" cy="8" r="1" fill="#2f333c"/></pattern>
      <pattern id="krGrass" width="80" height="40" patternUnits="userSpaceOnUse"><rect width="40" height="40" fill="#74bd5f"/><rect x="40" width="40" height="40" fill="#68b154"/></pattern></defs>
    <rect width="1440" height="420" fill="url(#krSky)"/>
    ${rcClouds([[330, 22, .6], [1000, 18, .5]])}
    <g fill="#a9c6dc">${[[600, 70, 40], [650, 50, 30], [690, 86, 50], [750, 40, 36], [800, 64, 44], [850, 78, 30]].map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w}" height="${130 - y}"/>`).join('')}</g>
    ${[40, 880].map(x0 => `<g><rect x="${x0}" y="50" width="520" height="76" fill="#5b6478" stroke="#2b2f3a" stroke-width="3"/><path d="M${x0 - 10} 50 L${x0 + 20} 22 H${x0 + 500} L${x0 + 530} 50Z" fill="#e5383b" stroke="#2b2f3a" stroke-width="3"/><path d="M${x0 + 20} 22 V50 M${x0 + 500} 22 V50" stroke="#2b2f3a" stroke-width="2"/>${Array.from({length: 13}, (_, k) => `<path d="M${x0 + 30 + k * 40} 24 l-14 26" stroke="#fff" stroke-width="10" opacity=".35"/>`).join('')}
      ${[0, 1, 2].map(rr => `<rect x="${x0 + 6}" y="${60 + rr * 20}" width="508" height="5" fill="#4a5266"/>`).join('')}
      ${Array.from({length: 39}, (_, k) => { const cx = x0 + 18 + (k % 13) * 40 + (Math.floor(k / 13) % 2) * 10, cy = 58 + Math.floor(k / 13) * 20; return `<g class="rc-fan" style="animation-delay:${(k % 5) * .07}s"><path d="M${cx - 8} ${cy + 10} Q${cx} ${cy} ${cx + 8} ${cy + 10}Z" fill="${['#ff7a45', '#2f7de1', '#ffd34d', '#e5383b', '#7dc36b', '#b9a7ff', '#fff'][k % 7]}"/><circle cx="${cx}" cy="${cy - 1}" r="5" fill="${['#f2c9a0', '#c98b5a', '#8a5a3a', '#f7dcc0'][k % 4]}"/><path class="rc-arms" d="M${cx - 6} ${cy + 6} l-5 -12 M${cx + 6} ${cy + 6} l5 -12" stroke="${['#f2c9a0', '#c98b5a', '#8a5a3a', '#f7dcc0'][k % 4]}" stroke-width="3" stroke-linecap="round"/>${k % 6 === 2 ? `<path d="M${cx + 5} ${cy - 2} V${cy - 18}" stroke="#2b2f3a" stroke-width="1.5"/><path class="rc-flag" d="M${cx + 5} ${cy - 18} h12 l-3 4 l3 4 h-12z" fill="${['#ffd34d', '#e5383b', '#2f7de1'][k % 3]}"/>` : ''}</g>`; }).join('')}</g>`).join('')}
    <rect y="126" width="1440" height="24" fill="url(#krGrass)"/>${rcFlock(560, 14, -6)}
    
    <rect y="150" width="1440" height="16" fill="url(#rcCurb)"/><rect y="404" width="1440" height="16" fill="url(#rcCurb)"/>
    <rect y="166" width="1440" height="238" fill="url(#krAsph)"/>
    <g stroke="#23262e" stroke-width="5" fill="none" opacity=".55" stroke-linecap="round"><path d="M420 ${L[1] + 10} Q520 ${L[1] + 4} 640 ${L[1] + 14}"/><path d="M430 ${L[1] + 22} Q530 ${L[1] + 16} 650 ${L[1] + 26}"/><path d="M900 ${L[2] + 12} Q1000 ${L[2] + 2} 1100 ${L[2] + 8}"/><path d="M910 ${L[2] + 24} Q1010 ${L[2] + 14} 1110 ${L[2] + 20}"/></g>
    ${L.slice(1).map((y, k) => `<path d="M0 ${(L[k] + y) / 2} H1440" stroke="#f5f5f5" stroke-width="3" stroke-dasharray="26 22" opacity=".7"/>`).join('')}
    ${L.map(y => `<path d="M122 ${y - 22} H180 V${y + 24} H122" stroke="#fff" stroke-width="3" fill="none" opacity=".75"/>`).join('')}
    <path d="M190 166 V404" stroke="#fff" stroke-width="5"/>
    <g transform="translate(190 0)"><rect x="-4" y="40" width="8" height="126" fill="#5b616b"/><rect x="-46" y="38" width="92" height="26" rx="5" fill="#1b1d24" stroke="#5b616b" stroke-width="2"/>${[-30, -10, 10, 30].map((x, k) => `<circle class="rc-lamp" style="animation-delay:${k * .25}s" cx="${x}" cy="51" r="7" fill="${k < 3 ? '#e5383b' : '#3fbf6a'}"/>`).join('')}</g>
    <rect x="1300" y="166" width="30" height="238" fill="url(#rcChk)"/>
    <g transform="translate(1315 0)"><rect x="-56" y="30" width="10" height="136" fill="#e9edf3" stroke="#2b2f3a" stroke-width="2"/><rect x="46" y="30" width="10" height="136" fill="#e9edf3" stroke="#2b2f3a" stroke-width="2"/><rect x="-66" y="22" width="132" height="30" rx="4" fill="url(#rcChk)" stroke="#2b2f3a" stroke-width="3"/><rect x="-40" y="28" width="80" height="18" rx="3" fill="#ffd34d" stroke="#2b2f3a" stroke-width="2"/><text y="42" text-anchor="middle" font-family="'Archivo Black',sans-serif" font-size="13" fill="#1b1d24">FINISH</text></g>
    ${[[24, 146], [1410, 146], [1410, 418], [24, 418]].map(([x, y]) => `<g transform="translate(${x} ${y})">${[0, 1, 2].map(k => `<ellipse cx="0" cy="${-k * 9}" rx="18" ry="7" fill="#15171c" stroke="#3a3f4a" stroke-width="2"/><ellipse cx="0" cy="${-k * 9}" rx="7" ry="2.5" fill="#3a3f4a"/>`).join('')}<path d="M-18 -9 H18" stroke="${['#e5383b', '#fff', '#e5383b', '#fff'][0]}" stroke-width="2" opacity=".6"/></g>`).join('')}`,
  // deep space above a launch site: a nebula, scattered twinkling stars, a ringed planet at the orbit line, a moon,
  // a satellite, and four launch pads with gantry towers at the bottom
  rocket: (L) => `<defs><radialGradient id="rcSpace" cx=".5" cy=".05" r=".9"><stop offset="0" stop-color="#3b2a7a"/><stop offset=".5" stop-color="#1a1650"/><stop offset="1" stop-color="#0b0e2a"/></radialGradient>
      <radialGradient id="rcNeb1"><stop offset="0" stop-color="#ff5ab4" stop-opacity=".35"/><stop offset="1" stop-color="#ff5ab4" stop-opacity="0"/></radialGradient><radialGradient id="rcNeb2"><stop offset="0" stop-color="#3dd6ff" stop-opacity=".28"/><stop offset="1" stop-color="#3dd6ff" stop-opacity="0"/></radialGradient>
      <radialGradient id="rcPlanet" cx=".35" cy=".35"><stop offset="0" stop-color="#ffc08a"/><stop offset=".7" stop-color="#e07a3a"/><stop offset="1" stop-color="#a84a1a"/></radialGradient></defs>
    <rect width="1440" height="560" fill="url(#rcSpace)"/><ellipse cx="240" cy="220" rx="320" ry="160" fill="url(#rcNeb1)"/><ellipse cx="1220" cy="320" rx="300" ry="170" fill="url(#rcNeb2)"/>${rcStars(130)}<g class="rc-shoot"><path d="M0 0 L130 -46" stroke="url(#rcShoot)" stroke-width="3" stroke-linecap="round"/><circle r="3.2" fill="#fff"/><circle r="7" fill="#fff" opacity=".25"/></g><defs><linearGradient id="rcShoot" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
    <g transform="translate(720 -30)"><ellipse rx="210" ry="36" fill="none" stroke="#f3c98a" stroke-width="10" transform="rotate(-8)" opacity=".5"/><circle r="120" fill="url(#rcPlanet)"/><path d="M-116 -14 Q0 24 116 -14" stroke="#c7603a" stroke-width="12" fill="none" opacity=".7"/><path d="M-110 30 Q0 58 110 30" stroke="#f1b07e" stroke-width="9" fill="none" opacity=".8"/><circle cx="-40" cy="-60" r="14" fill="#f1b07e" opacity=".6"/><path d="M-200 30 Q0 70 200 -30" stroke="#f3c98a" stroke-width="10" fill="none" transform="rotate(-8)"/></g>
    <path d="M300 120 H1100" stroke="#ffd9a8" stroke-width="3" stroke-dasharray="10 10" opacity=".7"/><rect x="1108" y="104" width="78" height="28" rx="14" fill="#ffd9a8" opacity=".15" stroke="#ffd9a8" stroke-width="2"/><text x="1147" y="124" text-anchor="middle" fill="#ffd9a8" font-size="16" font-weight="800" font-family="Orbitron, monospace">ORBIT</text>
    <g transform="translate(160 290)"><circle r="30" fill="#c9ccd2"/><circle r="30" fill="none" stroke="#9aa3ad" stroke-width="3"/><circle cx="-10" cy="-8" r="7" fill="#aab1bb"/><circle cx="10" cy="10" r="5" fill="#aab1bb"/><circle cx="12" cy="-12" r="3" fill="#aab1bb"/><path d="M-30 0 A30 30 0 0 0 30 0 A22 30 0 0 1 -30 0Z" fill="#000" opacity=".15"/></g>
    <g transform="translate(1290 210) rotate(-20)" class="rc-sat"><rect x="-10" y="-8" width="20" height="16" rx="2" fill="#e9edf3" stroke="#3b3f48" stroke-width="2"/><rect x="-44" y="-6" width="30" height="12" fill="#2f54d6" stroke="#3b3f48" stroke-width="2"/><rect x="14" y="-6" width="30" height="12" fill="#2f54d6" stroke="#3b3f48" stroke-width="2"/><path d="M-44 0 H44 M-29 -6 V6 M29 -6 V6" stroke="#5ad1ff" stroke-width="1"/><path d="M0 -8 V-16" stroke="#3b3f48" stroke-width="2"/><circle cy="-17" r="2.5" fill="#e5383b"/></g>
    <path d="M0 510 Q720 490 1440 510 V560 H0Z" fill="#2b3147"/><path d="M0 510 Q720 490 1440 510" stroke="#4a5677" stroke-width="3" fill="none"/>
    ${L.map(x => `<g transform="translate(${x} 0)"><rect x="-44" y="506" width="88" height="14" rx="3" fill="#4a5677" stroke="#1b1d2a" stroke-width="2"/><path d="M-36 520 V540 M36 520 V540" stroke="#1b1d2a" stroke-width="5"/><g stroke="#e5383b" stroke-width="3" fill="none"><path d="M54 506 V420 M70 506 V420"/>${[440, 460, 480, 500].map(y => `<path d="M54 ${y} L70 ${y - 16}"/>`).join('')}</g><path d="M54 426 H30" stroke="#e5383b" stroke-width="3"/><circle cx="62" cy="416" r="3" fill="#ffd34d"/><ellipse cx="0" cy="512" rx="54" ry="8" fill="#fff" opacity=".12"/></g>`).join('')}`,
  // a vegetable garden: picket fence, flowers and toadstools, soil lanes divided by grass edging, pebbles, a watering
  // can at the start, butterflies, and a lettuce at the end of each lane behind a ribbon finish
  snail: (L) => `<defs><linearGradient id="snSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fdcff"/><stop offset="1" stop-color="#e3f6ff"/></linearGradient>
      <pattern id="snSoil" width="70" height="40" patternUnits="userSpaceOnUse"><rect width="70" height="40" fill="#b98a5a"/><circle cx="10" cy="10" r="2" fill="#a5774a"/><circle cx="44" cy="26" r="2.5" fill="#a5774a"/><circle cx="60" cy="8" r="1.5" fill="#cfa070"/><circle cx="26" cy="34" r="1.6" fill="#cfa070"/></pattern></defs>
    <rect width="1440" height="420" fill="url(#snSky)"/><circle cx="1300" cy="50" r="30" fill="#fff3a8"/>${rcClouds([[300, 40, .6], [900, 30, .5]])}${rcFlock(700, 50, -10)}
    <path d="M0 120 Q200 96 420 116 T860 110 T1440 112 V170 H0Z" fill="#a6dd8a"/>
    <g>${Array.from({length: 37}, (_, k) => `<path d="M${k * 40 + 6} 160 V112 L${k * 40 + 16} 100 L${k * 40 + 26} 112 V160Z" fill="#fffaf0" stroke="#c9b38a" stroke-width="2"/>`).join('')}<rect y="122" width="1440" height="8" fill="#f4ecd8" stroke="#c9b38a" stroke-width="1.5"/><rect y="146" width="1440" height="8" fill="#f4ecd8" stroke="#c9b38a" stroke-width="1.5"/></g>
    ${[[110, 150, '#ff8fb1'], [180, 156, '#ffd34d'], [360, 152, '#b9a7ff'], [520, 156, '#ff7a45'], [880, 150, '#ff8fb1'], [1010, 156, '#ffd34d'], [1170, 152, '#b9a7ff']].map(([x, y, c], k) => `<g transform="translate(${x} ${y})"><g class="rc-sway" style="animation-delay:${-k * .6}s"><path d="M0 0 V${-30 - k % 3 * 8}" stroke="#3d8a2a" stroke-width="3"/><path d="M0 -10 q-10 -2 -12 -10 q10 0 12 8" fill="#5fae47"/><g transform="translate(0 ${-30 - k % 3 * 8})">${[0, 60, 120, 180, 240, 300].map(a => `<ellipse cx="0" cy="-9" rx="5.5" ry="9" transform="rotate(${a})" fill="${c}" stroke="rgba(0,0,0,.15)" stroke-width="1"/>`).join('')}<circle r="5" fill="#fff3b0" stroke="#e0a800" stroke-width="1.5"/></g></g></g>`).join('')}
    ${[[260, 160], [720, 162], [1240, 160]].map(([x, y]) => `<g transform="translate(${x} ${y})"><rect x="-4" y="-14" width="8" height="14" fill="#fffaf0" stroke="#c9b38a" stroke-width="1.5"/><path d="M-16 -12 Q0 -32 16 -12Z" fill="#e5383b" stroke="#8a1c1e" stroke-width="2"/><circle cx="-6" cy="-18" r="2.5" fill="#fff"/><circle cx="5" cy="-21" r="2" fill="#fff"/><circle cx="8" cy="-15" r="1.6" fill="#fff"/></g>`).join('')}
    <rect y="166" width="1440" height="254" fill="#6aae4a"/>${L.map(y => `<rect y="${y - 26}" width="1440" height="52" fill="url(#snSoil)"/><path d="M0 ${y - 26} H1440 M0 ${y + 26} H1440" stroke="#8a5f38" stroke-width="2" opacity=".5"/>`).join('')}
    <g stroke="#4f9c3a" stroke-width="2.5" stroke-linecap="round">${L.slice(1).map((y, k) => { const m = (L[k] + y) / 2; return Array.from({length: 48}, (_, i) => `<path d="M${i * 30 + 4} ${m + 2} l${i % 2 ? 3 : -3} -7"/>`).join(''); }).join('')}</g>
    <g transform="translate(1322 166)"><rect width="6" height="254" fill="#fff"/><path d="M3 0 V254" stroke="#e5383b" stroke-width="2" stroke-dasharray="8 8"/></g>
    ${L.map(y => `<g transform="translate(1376 ${y + 4})"><path d="M-22 8 Q-28 -14 -6 -22 Q0 -30 8 -22 Q28 -14 22 8 Q0 18 -22 8Z" fill="#7dc36b" stroke="#3d8a2a" stroke-width="2"/><path d="M-14 6 Q-16 -10 0 -16 Q16 -10 14 6" fill="#a6dd8a" stroke="#3d8a2a" stroke-width="1.5"/><path d="M0 -16 V10 M0 -4 L-8 -10 M0 2 L8 -6" stroke="#3d8a2a" stroke-width="1.5"/></g>`).join('')}
    <g transform="translate(600 162) scale(.75)"><path d="M0 0 h34 v-24 a17 17 0 0 0 -34 0z" fill="#2f7de1" stroke="#1b3a7a" stroke-width="2.5"/><path d="M34 -16 L56 -30" stroke="#2f7de1" stroke-width="6" stroke-linecap="round"/><ellipse cx="58" cy="-31" rx="5" ry="3" fill="#1b3a7a"/><path d="M4 -30 Q17 -46 30 -30" stroke="#1b3a7a" stroke-width="4" fill="none"/><circle cx="10" cy="-12" r="3" fill="#fff" opacity=".6"/></g>
    ${[[420, 70], [980, 84]].map(([x, y], k) => `<g transform="translate(${x} ${y})"><g class="rc-fly" style="animation-delay:${k * -2}s"><path d="M0 0 Q-12 -14 -14 0 Q-12 8 0 2 Q12 8 14 0 Q12 -14 0 0Z" fill="${k ? '#ffd34d' : '#ff8fb1'}" stroke="#5a3a1a" stroke-width="1.5"/><path d="M0 -4 V6" stroke="#5a3a1a" stroke-width="2"/></g></g>`).join('')}`,
  // a racecourse: blue sky and trees, a grandstand with a clock and pennants and a crowd, white rails, striped turf,
  // green brush fences for hurdles, and a red-and-white winning post
  horse: (L, len) => `<defs><linearGradient id="hdSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7cc6ff"/><stop offset="1" stop-color="#d8f0ff"/></linearGradient><pattern id="hdTurf" width="120" height="40" patternUnits="userSpaceOnUse"><rect width="60" height="40" fill="#5fae47"/><rect x="60" width="60" height="40" fill="#55a23f"/></pattern></defs>
    <rect width="1440" height="420" fill="url(#hdSky)"/>${rcClouds([[400, 26, .5], [1100, 20, .45]])}${rcFlock(300, 22, -14)}${[60, 140, 1300, 1380].map((x, k) => `<g transform="translate(${x} 120)"><rect x="-3" y="-6" width="6" height="20" fill="#6b4220"/><circle cy="-18" r="22" fill="${k % 2 ? '#3d8a2a' : '#4f9c3a'}"/><circle cx="-12" cy="-8" r="13" fill="#3d8a2a"/></g>`).join('')}
    <g transform="translate(200 0)"><rect x="0" y="54" width="1040" height="80" fill="#efe6d0" stroke="#8a6a3a" stroke-width="3"/><path d="M-20 54 L20 26 H1020 L1060 54Z" fill="#2f5a3a" stroke="#1b2a1a" stroke-width="3"/>${Array.from({length: 26}, (_, k) => `<path d="M${30 + k * 40} 28 V54" stroke="#e9e2d0" stroke-width="3"/>`).join('')}
      <g transform="translate(520 10)"><rect x="-30" y="0" width="60" height="44" fill="#efe6d0" stroke="#8a6a3a" stroke-width="3"/><path d="M-36 2 L0 -20 L36 2Z" fill="#2f5a3a" stroke="#1b2a1a" stroke-width="3"/><circle cy="22" r="15" fill="#fff" stroke="#1b1d24" stroke-width="2.5"/><path d="M0 22 V12 M0 22 L7 25" stroke="#1b1d24" stroke-width="2.5" stroke-linecap="round"/><path d="M0 -20 V-36" stroke="#1b1d24" stroke-width="2"/><path class="rc-flag" d="M0 -36 L18 -31 L0 -26Z" fill="#e5383b"/></g>
      ${[0, 1, 2].map(rr => `<rect x="6" y="${66 + rr * 22}" width="1028" height="5" fill="#d8ccb0"/>`).join('')}
      ${Array.from({length: 78}, (_, k) => { const cx = 18 + (k % 26) * 40 + (Math.floor(k / 26) % 2) * 12, cy = 64 + Math.floor(k / 26) * 22; return `<g class="rc-fan" style="animation-delay:${(k % 5) * .07}s"><path d="M${cx - 8} ${cy + 10} Q${cx} ${cy} ${cx + 8} ${cy + 10}Z" fill="${['#ff7a45', '#2f7de1', '#ffd34d', '#e5383b', '#7dc36b', '#b9a7ff', '#fff'][k % 7]}"/><circle cx="${cx}" cy="${cy - 1}" r="5" fill="${['#f2c9a0', '#c98b5a', '#8a5a3a', '#f7dcc0'][k % 4]}"/><path class="rc-arms" d="M${cx - 6} ${cy + 6} l-5 -12 M${cx + 6} ${cy + 6} l5 -12" stroke="${['#f2c9a0', '#c98b5a', '#8a5a3a', '#f7dcc0'][k % 4]}" stroke-width="3" stroke-linecap="round"/>${k % 9 === 4 ? `<path d="M${cx - 9} ${cy - 3} Q${cx} ${cy - 14} ${cx + 9} ${cy - 3}Z" fill="${['#ff8fb1', '#ffd34d', '#fff'][k % 3]}" stroke="#1b1d24" stroke-width="1"/>` : ''}</g>`; }).join('')}</g>
    <rect y="134" width="1440" height="26" fill="#4f9c3a"/>
    <g>${Array.from({length: 37}, (_, k) => `<rect x="${k * 40}" y="140" width="6" height="20" fill="#fff" stroke="#c9ccd2"/>`).join('')}<rect y="142" width="1440" height="5" fill="#fff"/></g>
    <rect y="160" width="1440" height="248" fill="url(#hdTurf)"/>${L.slice(1).map((y, k) => `<path d="M0 ${(L[k] + y) / 2} H1440" stroke="#fff" stroke-width="2" opacity=".45" stroke-dasharray="40 14"/>`).join('')}
    <g>${Array.from({length: 37}, (_, k) => `<rect x="${k * 40}" y="404" width="6" height="16" fill="#fff" stroke="#c9ccd2"/>`).join('')}<rect y="406" width="1440" height="5" fill="#fff"/></g>
    ${rcHurdles(len).map(x => L.map(y => `<g transform="translate(${x} ${y + 8})"><path d="M-10 0 Q-12 -22 -6 -30 Q0 -34 6 -30 Q12 -22 10 0Z" fill="#3d8a2a" stroke="#1f5a1a" stroke-width="2"/><path d="M-6 -6 L-2 -24 M0 -4 L2 -28 M6 -6 L4 -24" stroke="#5fae47" stroke-width="2" stroke-linecap="round"/><rect x="-13" y="-4" width="26" height="6" rx="1.5" fill="#fff" stroke="#8a8f99" stroke-width="1.5"/></g>`).join('')).join('')}
    <path d="M190 160 V408" stroke="#fff" stroke-width="4" opacity=".7"/>
    <g transform="translate(1314 0)"><path d="M0 120 V408" stroke="#fff" stroke-width="10"/><path d="M0 120 V408" stroke="#e5383b" stroke-width="10" stroke-dasharray="16 16"/><circle cy="116" r="16" fill="#e5383b" stroke="#fff" stroke-width="5"/><circle cy="116" r="5" fill="#fff"/></g>`,
  // a mountain railway: snowy peaks behind layers of hills and pine forest, telegraph poles, four tracks with
  // wooden sleepers and steel rails, and a station with a platform canopy at the end of the line
  train: (L) => `<defs><linearGradient id="trSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#78c2ff"/><stop offset="1" stop-color="#dcf1ff"/></linearGradient></defs>
    <rect width="1440" height="420" fill="url(#trSky)"/>
    ${rcClouds([[250, 40, .6], [820, 28, .5], [1150, 46, .45]])}${rcFlock(600, 36, -3)}
    ${(() => { const P = [[0, 160], [120, 90], [230, 140], [380, 50], [520, 130], [660, 70], [800, 150], [960, 60], [1100, 130], [1260, 70], [1440, 140]];
      // a snow cap on each peak: down each slope to 30% of its drop, with a jagged lower edge that stays on the slopes
      const caps = P.map(([x, y], k) => { if (k === 0 || k === P.length - 1 || y > P[k - 1][1] || y > P[k + 1][1]) return ''; const [lx, ly] = P[k - 1], [rx, ry] = P[k + 1], f = .3;
        const a = [x + (lx - x) * f, y + (ly - y) * f], b = [x + (rx - x) * f, y + (ry - y) * f], m1 = [x + (a[0] - x) * .5 + 4, (a[1] + b[1]) / 2 + 6], m2 = [x + 2, Math.min(a[1], b[1]) - 2], m3 = [x + (b[0] - x) * .5 - 4, (a[1] + b[1]) / 2 + 4];
        return `<path d="M${x} ${y} L${a.join(' ')} L${m1.join(' ')} L${m2.join(' ')} L${m3.join(' ')} L${b.join(' ')}Z" fill="#fff"/><path d="M${x} ${y} L${b.join(' ')} L${m3.join(' ')} L${x} ${m3[1] - 4}Z" fill="#dfe8f5"/>`; }).join('');
      return `<path d="M${P.map(p => p.join(' ')).join(' L')} V180 H0Z" fill="#8ea6c2"/><path d="M${P.map(p => p.join(' ')).join(' L')}" stroke="#7a92b0" stroke-width="2" fill="none"/>${caps}`; })()}
    <path d="M0 166 Q240 140 480 160 T960 156 T1440 158 V180 H0Z" fill="#7ab88a"/>
    ${Array.from({length: 40}, (_, k) => { const x = (k * 37) % 1440, h = 26 + (k * 13) % 22; return `<path d="M${x} 172 L${x + 10} ${172 - h} L${x + 20} 172Z" fill="${k % 3 ? '#3d7a4a' : '#2f6a3a'}"/>`; }).join('')}
    <rect y="170" width="1440" height="250" fill="#9ccf6e"/>${Array.from({length: 22}, (_, k) => `<circle cx="${(k * 211) % 1440}" cy="${180 + (k * 89) % 230}" r="${2 + k % 3}" fill="#86bd5a"/>`).join('')}
    ${[80, 460, 840, 1220].map(x => `<g><path d="M${x} 180 V128" stroke="#6b4220" stroke-width="4"/><path d="M${x - 10} 134 H${x + 10}" stroke="#6b4220" stroke-width="3"/></g>`).join('')}<path d="M80 136 Q270 146 460 136 Q650 146 840 136 Q1030 146 1220 136" stroke="#2b2f3a" stroke-width="1.2" fill="none"/>
    ${L.map(y => `<rect y="${y + 4}" width="1440" height="18" fill="#c9b79a" opacity=".6"/>${Array.from({length: 49}, (_, k) => `<rect x="${k * 30}" y="${y + 6}" width="14" height="14" rx="1" fill="#7a5a3a" stroke="#5a3a1a" stroke-width="1"/>`).join('')}<path d="M0 ${y + 9} H1440 M0 ${y + 17} H1440" stroke="#5b616b" stroke-width="3"/><path d="M0 ${y + 8} H1440 M0 ${y + 16} H1440" stroke="#c9ccd2" stroke-width="1"/>`).join('')}
    <g transform="translate(1290 118)"><rect x="-10" y="40" width="160" height="10" fill="#c9b79a" stroke="#8a6a3a" stroke-width="2"/><rect x="0" y="0" width="140" height="40" fill="#e9d8b6" stroke="#8a6a3a" stroke-width="3"/><path d="M-14 2 L70 -30 L154 2Z" fill="#b3362f" stroke="#7a1416" stroke-width="2.5"/><rect x="14" y="10" width="22" height="18" fill="#9fd6ff" stroke="#8a6a3a" stroke-width="2"/><rect x="104" y="10" width="22" height="18" fill="#9fd6ff" stroke="#8a6a3a" stroke-width="2"/><rect x="58" y="12" width="24" height="28" fill="#6b4220"/><rect x="40" y="-18" width="60" height="14" rx="3" fill="#fff" stroke="#8a6a3a" stroke-width="2"/><text x="70" y="-7" text-anchor="middle" font-size="10" font-weight="800" fill="#5a3e26" font-family="Lexend, sans-serif">STATION</text><circle cx="70" cy="-24" r="0" fill="none"/></g>`,
  // a summer sky over farmland: soft gradient, layered clouds, birds, distant hills over a patchwork of fields with
  // hedges, a red barn and trees, and the finish: a cloud bank with a pennant line strung across it
  balloon: () => `<defs><linearGradient id="rcSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3f9be8"/><stop offset=".6" stop-color="#9fd6ff"/><stop offset="1" stop-color="#dff3ff"/></linearGradient></defs><rect width="1440" height="560" fill="url(#rcSky)"/>
    ${[[150, 380, 1], [1260, 300, .9], [270, 190, .7], [1160, 460, .8], [700, 300, .5]].map(([x, y, k], i) => `<g transform="translate(${x} ${y}) scale(${k})"><g class="rc-cloud" style="animation-delay:${-i * 7}s"><ellipse cx="0" cy="10" rx="90" ry="18" fill="#e3f1ff"/><ellipse cx="-36" cy="0" rx="40" ry="22" fill="#fff"/><ellipse cx="10" cy="-12" rx="46" ry="30" fill="#fff"/><ellipse cx="54" cy="0" rx="32" ry="18" fill="#fff"/></g></g>`).join('')}
    <g class="rc-birds"><g stroke="#2a3a5a" stroke-width="2.5" fill="none" stroke-linecap="round"><path class="rc-wing" d="M420 250 q7 -7 14 0 q7 -7 14 0"/><path class="rc-wing" style="animation-delay:-.25s" d="M460 236 q5 -5 10 0 q5 -5 10 0"/><path class="rc-wing" style="animation-delay:-.5s" d="M1000 200 q6 -6 12 0 q6 -6 12 0"/></g></g>
    <g><ellipse cx="560" cy="92" rx="160" ry="34" fill="#e3f1ff"/><ellipse cx="720" cy="78" rx="190" ry="44" fill="#fff"/><ellipse cx="880" cy="92" rx="160" ry="34" fill="#e3f1ff"/><ellipse cx="640" cy="64" rx="90" ry="34" fill="#fff"/><ellipse cx="800" cy="60" rx="96" ry="36" fill="#fff"/></g>
    <path d="M420 106 Q720 140 1020 106" stroke="#5a3a1a" stroke-width="2" fill="none"/>${Array.from({length: 14}, (_, k) => { const t = (k + .5) / 14, x = 420 + 600 * t, y = 106 + 4 * 34 * t * (1 - t); return `<path d="M${x - 9} ${y} L${x + 9} ${y} L${x} ${y + 16}Z" fill="${['#e5383b', '#ffd34d', '#2f7de1', '#7dc36b'][k % 4]}"/>`; }).join('')}
    <path d="M0 500 Q240 466 480 488 T960 482 T1440 484 V560 H0Z" fill="#a6cf8a"/>
    <path d="M0 516 L300 506 L620 514 L980 504 L1440 512 V560 H0Z" fill="#7dc36b"/><path d="M0 532 L360 524 L740 532 L1100 522 L1440 530 V560 H0Z" fill="#e8d08f"/><path d="M0 546 L420 540 L860 548 L1440 542 V560 H0Z" fill="#5aad3c"/>
    <path d="M0 516 L300 506 L620 514 L980 504 L1440 512 M0 532 L360 524 L740 532 L1100 522 L1440 530" stroke="#3d8a2a" stroke-width="3" fill="none"/>
    <g transform="translate(1220 486)"><rect x="0" y="0" width="40" height="26" fill="#c0392b" stroke="#6b1a12" stroke-width="2"/><path d="M-4 2 L20 -14 L44 2Z" fill="#7a2a1a" stroke="#4a1a0a" stroke-width="2"/><rect x="14" y="10" width="12" height="16" fill="#fff"/><path d="M14 10 L26 26 M26 10 L14 26" stroke="#c0392b" stroke-width="1.5"/></g>
    ${[[120, 500], [190, 504], [1320, 498], [380, 512]].map(([x, y]) => `<g transform="translate(${x} ${y})"><rect x="-2" y="0" width="4" height="10" fill="#6b4220"/><circle cy="-6" r="10" fill="#3d8a2a"/></g>`).join('')}`,
  // an indoor pool: tiled deck, a scoreboard, bleachers with fans, starting blocks with lane numbers at both ends,
  // lane ropes, backstroke flags strung across, depth markings, a T on the bottom of each lane, and light on the water
  swim: (L) => `<defs><pattern id="rcTiles" width="30" height="30" patternUnits="userSpaceOnUse"><rect width="30" height="30" fill="#f1f5f9"/><path d="M30 0 V30 H0" stroke="#d6dee8" stroke-width="2" fill="none"/></pattern><linearGradient id="rcWater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4cc3ef"/><stop offset="1" stop-color="#1f8fd0"/></linearGradient></defs>
    <rect width="1440" height="420" fill="url(#rcTiles)"/>
    <g>${[0, 1, 2].map(rr => `<rect x="${200 - rr * 20}" y="${6 + rr * 14}" width="${1040 + rr * 40}" height="12" fill="${['#c9d6e4', '#b8c8d8', '#a8bacb'][rr]}"/>`).join('')}${Array.from({length: 60}, (_, k) => { const x = 200 + (k % 30) * 35, y = 8 + Math.floor(k / 30) * 14; return `<g class="rc-fan" style="animation-delay:${(k % 5) * .07}s"><circle cx="${x}" cy="${y}" r="5" fill="${['#f2c9a0', '#c98b5a', '#8a5a3a', '#f7dcc0'][k % 4]}"/><path class="rc-arms" d="M${x - 5} ${y + 7} l-5 -11 M${x + 5} ${y + 7} l5 -11" stroke="${['#f2c9a0', '#c98b5a', '#8a5a3a', '#f7dcc0'][k % 4]}" stroke-width="2.5" stroke-linecap="round"/><path d="M${x - 6} ${y + 9} Q${x} ${y + 2} ${x + 6} ${y + 9}Z" fill="${['#ff7a45', '#2f7de1', '#ffd34d', '#e5383b', '#7dc36b', '#b9a7ff'][k % 6]}"/></g>`; }).join('')}</g>
    <rect x="460" y="56" width="520" height="56" rx="8" fill="#123a5c" stroke="#0a2238" stroke-width="4"/><text x="720" y="93" text-anchor="middle" font-family="Orbitron, monospace" font-weight="800" font-size="24" fill="#ffd34d" id="rcLapBoard">RELAY</text>${[490, 950].map(x => `<circle cx="${x}" cy="84" r="6" fill="#e5383b" class="rc-lamp"/>`).join('')}
    <rect x="80" y="150" width="1280" height="262" fill="url(#rcWater)" stroke="#bcd0e0" stroke-width="6"/>
    ${L.map(y => `<path d="M140 ${y} H1300 M140 ${y - 10} V${y + 10} M1300 ${y - 10} V${y + 10}" stroke="#155e8c" stroke-width="5" opacity=".4"/>`).join('')}
    <g class="rc-caustic" stroke="#fff" stroke-width="2" opacity=".3" fill="none">${Array.from({length: 18}, (_, k) => `<path d="M${110 + (k * 173) % 1220} ${170 + (k * 61) % 230} q14 -6 28 0 q10 6 22 0"/>`).join('')}</g>
    ${L.slice(1).map((y, k) => { const m = (L[k] + y) / 2; return Array.from({length: 64}, (_, j) => `<circle cx="${90 + j * 20}" cy="${m}" r="5" fill="${j < 5 || j > 58 ? '#e5383b' : j % 2 ? '#fff' : '#2f7de1'}" stroke="rgba(0,0,0,.15)"/>`).join(''); }).join('')}
    ${[300, 1140].map(x => `<path d="M${x} 140 V420" stroke="#fff" stroke-width="1.5" opacity=".7"/>${Array.from({length: 13}, (_, k) => `<path d="M${x - 6} ${152 + k * 20} L${x + 6} ${152 + k * 20} L${x} ${164 + k * 20}Z" fill="${['#e5383b', '#fff', '#2f7de1'][k % 3]}"/>`).join('')}`).join('')}
    <g font-family="Orbitron, monospace" font-weight="800" font-size="11" fill="#5b6d80">${[200, 720, 1240].map(x => `<text x="${x}" y="146" text-anchor="middle">2.0 M</text>`).join('')}</g>
    ${L.map((y, k) => `<g><rect x="56" y="${y - 16}" width="26" height="32" rx="3" fill="#e9eef3" stroke="#5b6d80" stroke-width="2"/><text x="69" y="${y + 6}" text-anchor="middle" font-family="Orbitron, monospace" font-weight="800" font-size="16" fill="#1f5a86">${k + 1}</text><rect x="1358" y="${y - 16}" width="26" height="32" rx="3" fill="#e9eef3" stroke="#5b6d80" stroke-width="2"/><text x="1371" y="${y + 6}" text-anchor="middle" font-family="Orbitron, monospace" font-weight="800" font-size="16" fill="#1f5a86">${k + 1}</text></g>`).join('')}`,
  // a ski run from above: soft snow with drift shadows and ski tracks, pine clusters with snow on their branches,
  // spectators behind fences, a START arch at the top, red and blue slalom gates down every lane, and a FINISH arch
  ski: (L) => `<defs><linearGradient id="skSnow" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e8f1f8"/><stop offset=".5" stop-color="#f8fbfe"/><stop offset="1" stop-color="#e8f1f8"/></linearGradient></defs>
    <rect width="1440" height="560" fill="url(#skSnow)"/><g fill="#dfeaf3">${Array.from({length: 16}, (_, k) => `<ellipse cx="${(k * 251) % 1440}" cy="${(k * 137) % 560}" rx="${50 + k % 4 * 15}" ry="10"/>`).join('')}</g>
    <g stroke="#d3e1ee" stroke-width="3" fill="none">${[380, 1080].map(x => `<path d="M${x} 0 Q${x + 30} 140 ${x - 10} 280 T${x + 20} 560"/><path d="M${x + 10} 0 Q${x + 40} 140 ${x} 280 T${x + 30} 560"/>`).join('')}</g>
    ${[[110, 80], [170, 120], [210, 230], [90, 380], [150, 420], [1330, 120], [1270, 160], [1240, 300], [1350, 460], [200, 500], [1250, 520]].map(([x, y], k) => `<g transform="translate(${x} ${y})"><ellipse cy="32" rx="24" ry="6" fill="#c9d9e8"/><rect x="-4" y="20" width="8" height="14" fill="#6b4a2a"/><path d="M0 -40 L24 4 H-24Z M0 -20 L30 26 H-30Z" fill="${k % 2 ? '#2f6b45' : '#3d7a50'}"/><path d="M0 -40 L11 -20 L4 -22 L0 -16 L-4 -22 L-11 -20Z M-22 4 L-12 2 L-6 6 L6 2 L14 4 L24 4" fill="#fff"/><path d="M-28 24 L-16 20 L-8 26 L4 20 L14 25 L28 24" fill="none" stroke="#fff" stroke-width="3"/></g>`).join('')}
    ${[290, 1150].map(x => `<g><path d="M${x} 70 V540" stroke="#e5383b" stroke-width="3" stroke-dasharray="2 18"/>${Array.from({length: 24}, (_, k) => `<rect x="${x - 1.5}" y="${72 + k * 20}" width="3" height="12" fill="#e5383b"/>`).join('')}</g>`).join('')}
    ${[[250, 120], [236, 150], [250, 210], [236, 240], [250, 300], [1190, 150], [1204, 180], [1190, 260], [1204, 290], [1190, 380]].map(([x, y], k) => { const sk = ['#f2c9a0', '#c98b5a', '#8a5a3a'][k % 3], jk = ['#e5383b', '#2f7de1', '#ffd34d', '#7dc36b'][k % 4];
      return `<g class="rc-fan" style="animation-delay:${k * .07}s"><ellipse cx="${x}" cy="${y + 14}" rx="10" ry="12" fill="${jk}" stroke="#1b1d24" stroke-width="1.5"/><circle cx="${x}" cy="${y}" r="7" fill="${sk}" stroke="#1b1d24" stroke-width="1.2"/><path d="M${x - 7} ${y - 3} Q${x} ${y - 13} ${x + 7} ${y - 3}Z" fill="${['#2f7de1', '#e5383b', '#7dc36b'][k % 3]}"/><circle cx="${x}" cy="${y - 11}" r="2.5" fill="#fff"/>
        <path d="M${x - 8} ${y + 10} l-6 6 M${x + 8} ${y + 10} l6 6" stroke="${jk}" stroke-width="4" stroke-linecap="round"/><path class="rc-arms" d="M${x - 8} ${y + 8} l-6 -14 M${x + 8} ${y + 8} l6 -14" stroke="${jk}" stroke-width="4" stroke-linecap="round"/>${k % 3 === 1 ? `<rect x="${x + 10}" y="${y - 6}" width="22" height="12" rx="2" fill="#fff" stroke="#1b1d24" stroke-width="1"/><path d="M${x + 14} ${y} h14" stroke="#e5383b" stroke-width="2"/>` : ''}</g>`; }).join('')}
    ${L.map(x => [150, 230, 310, 390].map((y, k) => { const side = k % 2 ? 1 : -1, c = k % 2 ? '#2f7de1' : '#e5383b'; return `<g transform="translate(${x + side * 34} ${y})"><ellipse cy="22" rx="10" ry="3" fill="#c9d9e8"/><path d="M0 22 V-14" stroke="#1b1d24" stroke-width="3"/><path class="rc-flag" d="M0 -14 L${side * 18} -8 L0 -2Z" fill="${c}" stroke="#1b1d24" stroke-width="1.5"/></g>`; }).join('')).join('')}
    <g><rect x="330" y="20" width="780" height="40" rx="6" fill="#e5383b" stroke="#8a1c1e" stroke-width="3"/><path d="M340 20 V-20 M1100 20 V-20" stroke="#8a1c1e" stroke-width="6"/><text x="720" y="48" text-anchor="middle" font-family="'Big Shoulders Display', sans-serif" font-weight="800" font-size="26" fill="#fff" letter-spacing="3">START</text></g>
    <g><rect x="330" y="508" width="780" height="40" rx="6" fill="#2f7de1" stroke="#1b3a7a" stroke-width="3"/><text x="720" y="536" text-anchor="middle" font-family="'Big Shoulders Display', sans-serif" font-weight="800" font-size="26" fill="#fff" letter-spacing="3">FINISH</text></g>`,
  // a city at sunset: a warm sky with the sun going down, drifting clouds and birds, two layers of buildings with
  // lit windows (some flicker), rooftop water towers and antennas, and distance flags along the street
  // a city at sunset that scrolls past as you fly: a warm sky with the sun going down, drifting clouds and birds,
  // two layers of buildings (each with its own grid of lit windows, some flickering), rooftop water towers and
  // antennas, and a distance flag every 10 m along the street
  plane: () => { const rnd = mulberry32(7), bld = (n, w0, base, hmin, hvar, fill, win) => { let x = 0, out = ''; for (let k = 0; k < n && x < 1440; k++){ const w = w0 + Math.round(rnd() * 30), h = hmin + Math.round(rnd() * hvar), y = base - h;
        out += `<rect x="${x}" y="${y}" width="${w}" height="${h + 20}" fill="${fill}"/>`;
        for (let cy = y + 12; cy < base - 10; cy += 18) for (let cx = x + 8; cx < x + w - 10; cx += 14) if (rnd() < .45) out += `<rect x="${cx}" y="${cy}" width="6" height="9" fill="${win}" opacity="${(.55 + rnd() * .45).toFixed(2)}"${rnd() < .06 ? ' class="rc-lamp"' : ''}/>`;
        if (rnd() < .2) out += `<rect x="${x + w / 2 - 12}" y="${y - 18}" width="24" height="18" fill="${fill}"/><path d="M${x + w / 2 - 14} ${y - 18} h28 l-4 -6 h-20z" fill="${fill}"/>`;
        else if (rnd() < .2) out += `<path d="M${x + w / 2} ${y} V${y - 28}" stroke="${fill}" stroke-width="2.5"/><circle cx="${x + w / 2}" cy="${y - 29}" r="2.5" fill="#e5383b" class="rc-lamp"/>`;
        x += w + 4 + Math.round(rnd() * 8); } return out; };
    const far = bld(40, 46, 404, 80, 90, '#c8b6d8', '#ffe9a8'), near = bld(30, 60, 404, 40, 60, '#a993c0', '#fff0b8');
    return `<defs><linearGradient id="rcDusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff9e7a"/><stop offset=".45" stop-color="#ffc58f"/><stop offset=".75" stop-color="#ffe7c7"/><stop offset="1" stop-color="#fff6e6"/></linearGradient><radialGradient id="rcSunset"><stop offset=".5" stop-color="#ffe08a"/><stop offset="1" stop-color="#ffe08a" stop-opacity="0"/></radialGradient></defs>
    <rect width="1440" height="420" fill="url(#rcDusk)"/><circle cx="1080" cy="290" r="120" fill="url(#rcSunset)"/><circle cx="1080" cy="290" r="56" fill="#fff0b8"/>
    ${rcClouds([[300, 70, .9], [1000, 110, 1], [640, 40, .6]])}${rcFlock(500, 90, -8)}
    <g id="ppFar"><g>${far}</g><g transform="translate(1440 0)">${far}</g></g><g id="ppNear"><g>${near}</g><g transform="translate(1440 0)">${near}</g></g>
    <rect y="404" width="1440" height="16" fill="#8a7aa0"/><g id="ppFlags">${Array.from({length: 61}, (_, k) => `<g transform="translate(${k * 10 * PP_PX} 404)"><path d="M0 0 V-26" stroke="#5a4a6a" stroke-width="2"/><path class="rc-flag" d="M0 -26 L16 -21 L0 -16Z" fill="${k % 2 ? '#e5383b' : '#2f7de1'}"/><text x="4" y="-2" font-family="Caveat, cursive" font-size="18" fill="#5a3a6a">${k * 10} m</text></g>`).join('')}</g>`; },
  // a storybook meadow: soft sky with a turning-ray sun, layered hills running end to end with a windmill and a cottage
  // (smoke puffing), swaying trees, woodland animals watching from behind a picket fence (they cheer on a right answer),
  // a dirt path with pebbles and tufts, flowers, butterflies, a start line and a ribbon finish with bunting
  turtle: (L) => { const rnd = mulberry32(11);
    const tree = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-6 30 L-4 -10 Q-12 -20 -18 -24 M-4 -6 Q6 -18 14 -22 M4 30 L4 -10" stroke="#6e4c2e" stroke-width="8" stroke-linecap="round" fill="none"/><path d="M-7 30 Q0 26 7 30" stroke="#5a3d24" stroke-width="3" fill="none"/>
      <g class="rc-sway" style="animation-duration:${3 + rnd() * 2}s"><circle cx="0" cy="-34" r="30" fill="#4c9a36"/><circle cx="-24" cy="-20" r="20" fill="#448c30"/><circle cx="24" cy="-22" r="22" fill="#56a83e"/><circle cx="-8" cy="-48" r="18" fill="#62b84a"/><circle cx="12" cy="-44" r="16" fill="#6cc254"/><circle cx="-14" cy="-40" r="7" fill="#8fd86e" opacity=".7"/>
      ${rnd() < .5 ? [[-14, -24], [14, -30], [2, -14]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="3.5" fill="#e5383b"/>`).join('') : ''}</g></g>`;
    const animals = [
      (x, y) => `<ellipse cx="${x}" cy="${y + 6}" rx="9" ry="8" fill="#e8e0d4" stroke="#7a6f62" stroke-width="1.5"/><path d="M${x - 4} ${y - 4} q-3 -14 1 -16 q3 4 2 16 M${x + 2} ${y - 4} q1 -14 5 -15 q1 6 -2 15" fill="#e8e0d4" stroke="#7a6f62" stroke-width="1.3"/><circle cx="${x}" cy="${y}" r="6" fill="#e8e0d4" stroke="#7a6f62" stroke-width="1.3"/><circle cx="${x - 2}" cy="${y - 1}" r="1" fill="#222"/><circle cx="${x + 2}" cy="${y - 1}" r="1" fill="#222"/><circle cx="${x}" cy="${y + 1.5}" r="1" fill="#e58a9a"/>`,   // bunny
      (x, y) => `<path d="M${x - 11} ${y + 13} Q${x - 12} ${y - 6} ${x} ${y - 7} Q${x + 12} ${y - 6} ${x + 11} ${y + 13}Z" fill="#8a6a4a" stroke="#4e3a26" stroke-width="1.5"/>${[-8, -3, 2, 7].map(d => `<path d="M${x + d} ${y - 5} l-2 -5 l4 1" stroke="#4e3a26" stroke-width="1.2" fill="none"/>`).join('')}<ellipse cx="${x + 8}" cy="${y + 4}" rx="6" ry="5" fill="#e6cfa8" stroke="#4e3a26" stroke-width="1.2"/><circle cx="${x + 9}" cy="${y + 2}" r="1" fill="#222"/><circle cx="${x + 13}" cy="${y + 4}" r="1.3" fill="#222"/>`,   // hedgehog
      (x, y) => `<path d="M${x - 8} ${y + 14} Q${x - 10} ${y + 2} ${x} ${y + 2} Q${x + 10} ${y + 2} ${x + 8} ${y + 14}Z" fill="#e0712c" stroke="#7a3a14" stroke-width="1.5"/><path d="M${x - 4} ${y + 14} Q${x} ${y + 6} ${x + 4} ${y + 14}Z" fill="#fff4e4"/><path d="M${x - 8} ${y - 2} L${x - 7} ${y - 12} L${x - 2} ${y - 6} H${x + 2} L${x + 7} ${y - 12} L${x + 8} ${y - 2} Q${x} ${y + 8} ${x - 8} ${y - 2}Z" fill="#e0712c" stroke="#7a3a14" stroke-width="1.4"/><path d="M${x - 4} ${y + 1} Q${x} ${y + 6} ${x + 4} ${y + 1} Q${x} ${y + 3} ${x - 4} ${y + 1}Z" fill="#fff4e4"/><circle cx="${x - 3}" cy="${y - 2}" r="1" fill="#222"/><circle cx="${x + 3}" cy="${y - 2}" r="1" fill="#222"/><circle cx="${x}" cy="${y + 3}" r="1.2" fill="#222"/>`,   // fox
      (x, y) => `<ellipse cx="${x}" cy="${y + 7}" rx="11" ry="8" fill="#6fbf4a" stroke="#2f6a1e" stroke-width="1.5"/><ellipse cx="${x}" cy="${y + 9}" rx="6" ry="5" fill="#d7f0a8"/><circle cx="${x - 5}" cy="${y - 1}" r="4" fill="#6fbf4a" stroke="#2f6a1e" stroke-width="1.3"/><circle cx="${x + 5}" cy="${y - 1}" r="4" fill="#6fbf4a" stroke="#2f6a1e" stroke-width="1.3"/><circle cx="${x - 5}" cy="${y - 1}" r="1.8" fill="#222"/><circle cx="${x + 5}" cy="${y - 1}" r="1.8" fill="#222"/><path d="M${x - 5} ${y + 4} Q${x} ${y + 7} ${x + 5} ${y + 4}" stroke="#2f6a1e" stroke-width="1.3" fill="none"/>`,   // frog
      (x, y) => `<circle cx="${x}" cy="${y + 7}" r="10" fill="#8a5a3a" stroke="#4e3020" stroke-width="1.5"/><ellipse cx="${x}" cy="${y + 10}" rx="5" ry="5" fill="#c99a70"/><circle cx="${x - 7}" cy="${y - 7}" r="3.5" fill="#8a5a3a" stroke="#4e3020" stroke-width="1.2"/><circle cx="${x + 7}" cy="${y - 7}" r="3.5" fill="#8a5a3a" stroke="#4e3020" stroke-width="1.2"/><circle cx="${x}" cy="${y - 2}" r="7.5" fill="#8a5a3a" stroke="#4e3020" stroke-width="1.3"/><ellipse cx="${x}" cy="${y + 1}" rx="3.5" ry="2.6" fill="#c99a70"/><circle cx="${x - 3}" cy="${y - 4}" r="1" fill="#222"/><circle cx="${x + 3}" cy="${y - 4}" r="1" fill="#222"/><circle cx="${x}" cy="${y}" r="1.1" fill="#222"/>`,   // bear cub
      (x, y) => `<path d="M${x + 6} ${y + 14} Q${x + 18} ${y + 4} ${x + 12} ${y - 10} Q${x + 6} ${y} ${x + 4} ${y + 10}Z" fill="#b5652e" stroke="#6a3414" stroke-width="1.3"/><ellipse cx="${x - 1}" cy="${y + 8}" rx="7" ry="8" fill="#c97436" stroke="#6a3414" stroke-width="1.4"/><circle cx="${x - 2}" cy="${y - 3}" r="6" fill="#c97436" stroke="#6a3414" stroke-width="1.3"/><path d="M${x - 6} ${y - 7} l-1 -5 l4 3 M${x + 1} ${y - 8} l2 -5 l1 5" fill="#c97436" stroke="#6a3414" stroke-width="1.2"/><circle cx="${x - 4}" cy="${y - 3}" r="1" fill="#222"/><circle cx="${x}" cy="${y - 3}" r="1" fill="#222"/>`,   // squirrel
    ];
    const arms = (x, y) => `<g class="rc-arms" stroke="#7a6f62" stroke-width="2.5" stroke-linecap="round"><path d="M${x - 7} ${y + 6} l-6 -10 M${x + 7} ${y + 6} l6 -10"/></g>`;
    const fans = Array.from({length: 22}, (_, k) => { const x = 40 + k * 63 + (rnd() - .5) * 16, y = 172 + (k % 2) * 6; return `<g class="rc-fan" style="animation-delay:${(k % 5) * .07}s">${arms(x, y)}${animals[k % animals.length](x, y)}</g>`; }).join('');
    const hills = [[ '#bfe2a4', 120, 24, 3], ['#a6d68a', 140, 20, 5], ['#8fca72', 160, 14, 7]].map(([f, y, a, w]) => `<path d="M0 ${y} ${Array.from({length: 25}, (_, k) => `L${k * 60} ${(y - a * Math.sin(k / w * Math.PI) - a * .4 * Math.sin(k / 2.3)).toFixed(1)}`).join(' ')} L1440 ${y} V220 H0Z" fill="${f}"/>`).join('');
    const flowers = (y0, h, n) => Array.from({length: n}, () => { const x = rnd() * 1440, y = y0 + rnd() * h, col = ['#ff6b8b', '#ffd34d', '#fff', '#b9a7ff', '#ff9a3c'][rnd() * 5 | 0]; return rnd() < .5
      ? `<path d="M${x} ${y} v8" stroke="#3d8a2a" stroke-width="1.5"/>${[0, 72, 144, 216, 288].map(a => `<circle cx="${(x + 3.4 * Math.cos(a * Math.PI / 180)).toFixed(1)}" cy="${(y + 3.4 * Math.sin(a * Math.PI / 180)).toFixed(1)}" r="2.6" fill="${col}"/>`).join('')}<circle cx="${x}" cy="${y}" r="1.8" fill="#f4a51c"/>`
      : `<path d="M${x} ${y + 2} v8" stroke="#3d8a2a" stroke-width="1.5"/><path d="M${x - 4} ${y - 3} L${x - 4} ${y + 2} Q${x} ${y + 6} ${x + 4} ${y + 2} L${x + 4} ${y - 3} L${x + 2} ${y} L${x} ${y - 4} L${x - 2} ${y}Z" fill="${col}"/>`; }).join('');
    const tufts = (y0, h, n) => Array.from({length: n}, () => { const x = rnd() * 1440, y = y0 + rnd() * h; return `<path d="M${x - 5} ${y} q2 -9 4 0 q1 -11 3 0 q2 -8 4 0" stroke="#5aa83e" stroke-width="2" fill="none"/>`; }).join('');
    const pebbles = Array.from({length: 70}, () => { const x = rnd() * 1440, y = 212 + rnd() * 176; return `<ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="${(2 + rnd() * 4).toFixed(1)}" ry="${(1.5 + rnd() * 2).toFixed(1)}" fill="${rnd() < .5 ? '#c7a274' : '#e7cfa6'}"/>`; }).join('');
    const bfly = (x, y, col, d) => `<g transform="translate(${x} ${y})"><g class="rc-fly" style="animation-delay:${d}s;animation-duration:${4 + Math.abs(d)}s"><g class="rc-wing"><path d="M0 0 q-8 -10 -10 -2 q0 6 10 2 q8 -10 10 -2 q0 6 -10 2" fill="${col}" stroke="#5a3a6a" stroke-width="1"/></g><path d="M0 -3 v6" stroke="#3a2a3a" stroke-width="1.6"/></g></g>`;
    return `<defs><linearGradient id="ttSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe3ff"/><stop offset="1" stop-color="#fff4d8"/></linearGradient>
      <radialGradient id="ttShade" cx=".35" cy=".25" r=".9"><stop offset="0" stop-color="#fff" stop-opacity=".18"/><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".28"/></radialGradient>
      <linearGradient id="ttPath" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d4b07c"/><stop offset="1" stop-color="#e2c494"/></linearGradient></defs>
    <rect width="1440" height="420" fill="url(#ttSky)"/>
    <g transform="translate(1085 66)"><g class="rc-spin">${Array.from({length: 12}, (_, k) => `<path d="M0 -58 L5 -46 H-5Z" fill="#ffd34d" opacity=".75" transform="rotate(${k * 30})"/>`).join('')}</g><circle r="38" fill="#ffd34d"/><circle r="30" fill="#ffe27a"/><circle cx="-11" cy="-4" r="3" fill="#8a5a1e"/><circle cx="11" cy="-4" r="3" fill="#8a5a1e"/><path d="M-11 8 Q0 17 11 8" stroke="#8a5a1e" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="-19" cy="6" r="5" fill="#ff9a8a" opacity=".5"/><circle cx="19" cy="6" r="5" fill="#ff9a8a" opacity=".5"/></g>
    ${rcClouds([[220, 50, .9], [640, 36, .7], [960, 70, 1]])}${rcFlock(380, 60, -6)}${rcFlock(900, 40, -22)}
    ${hills}
    <g transform="translate(330 104)"><path d="M-12 30 L-8 -14 H8 L12 30Z" fill="#f4e6cc" stroke="#8a6a4a" stroke-width="2"/><path d="M-11 -14 L0 -24 L11 -14Z" fill="#c25a3a" stroke="#7a3420" stroke-width="2"/><rect x="-4" y="14" width="8" height="16" fill="#8a5a3a"/><circle cy="0" r="3.5" fill="#9fd0ff" stroke="#8a6a4a" stroke-width="1.5"/>
      <g transform="translate(0 -14)"><g class="rc-spin" style="animation-duration:8s">${[0, 90, 180, 270].map(a => `<g transform="rotate(${a})"><path d="M0 0 V-34" stroke="#6e4c2e" stroke-width="2.5"/><path d="M1 -8 H10 V-32 H1Z" fill="#fff8ea" stroke="#6e4c2e" stroke-width="1.5"/></g>`).join('')}</g><circle r="3" fill="#6e4c2e"/></g></g>
    <g transform="translate(880 128)"><path d="M-30 0 V-22 L0 -42 L30 -22 V0Z" fill="#f7ecd8" stroke="#8a6a4a" stroke-width="2"/><path d="M-36 -20 L0 -46 L36 -20" fill="none" stroke="#b04a2e" stroke-width="7" stroke-linejoin="round"/><rect x="-6" y="-16" width="12" height="16" fill="#8a5a3a"/><rect x="-24" y="-18" width="11" height="10" fill="#9fd0ff" stroke="#8a6a4a" stroke-width="1.5"/><rect x="13" y="-18" width="11" height="10" fill="#9fd0ff" stroke="#8a6a4a" stroke-width="1.5"/><rect x="14" y="-50" width="8" height="16" fill="#a0583a"/>
      ${[0, 1, 2].map(k => `<circle class="rc-puff" style="animation-delay:${-k * .47}s;animation-duration:2.4s" cx="18" cy="-58" r="${5 + k}" fill="#fff" opacity=".8"/>`).join('')}</g>
    ${[[70, 150, .9], [470, 146, .8], [700, 152, 1], [1150, 148, .85], [1390, 150, .9]].map(([x, y, k]) => tree(x, y, k)).join('')}
    ${fans}
    <g>${Array.from({length: 49}, (_, k) => `<path d="M${k * 30 + 4} 202 V180 L${k * 30 + 9} 174 L${k * 30 + 14} 180 V202Z" fill="#fffaf0" stroke="#b9a68a" stroke-width="1.5"/>`).join('')}<rect y="184" width="1440" height="5" fill="#efe4cc"/><rect y="194" width="1440" height="5" fill="#efe4cc"/></g>
    <rect y="200" width="1440" height="10" fill="#8fca72"/>
    <path d="M0 208 Q720 198 1440 208 V392 Q720 384 0 392Z" fill="url(#ttPath)"/>${pebbles}
    ${L.length === 2 ? `<path d="M0 ${(L[0] + L[1]) / 2 + 22} Q720 ${(L[0] + L[1]) / 2 + 14} 1440 ${(L[0] + L[1]) / 2 + 22}" stroke="#bf9a66" stroke-width="3" fill="none" stroke-dasharray="3 12" stroke-linecap="round"/>` : L.slice(1).map((y, k) => `<path d="M0 ${(y + L[k]) / 2 + 22} H1440" stroke="#bf9a66" stroke-width="3" fill="none" stroke-dasharray="3 12" stroke-linecap="round"/>`).join('')}
    ${tufts(206, 8, 40)}${tufts(386, 8, 40)}
    <path d="M186 214 V386" stroke="#fff" stroke-width="5" stroke-dasharray="10 8"/>
    <g transform="translate(1268 0)">
      <path d="M0 212 V390" stroke="#fff" stroke-width="12"/><path d="M-3 212 V390" stroke="#1b1d24" stroke-width="6" stroke-dasharray="9 9"/><path d="M3 221 V390" stroke="#1b1d24" stroke-width="6" stroke-dasharray="9 9"/>
      <path d="M0 214 V96" stroke="#6e4c2e" stroke-width="8" stroke-linecap="round"/><circle cy="92" r="6" fill="#e5383b"/>
      <g transform="translate(4 100)"><g class="rc-flag"><path d="M0 0 H34 V22 H0Z" fill="#fff" stroke="#1b1d24" stroke-width="1.5"/><path d="M0 0 h8.5 v5.5 h-8.5z M17 0 h8.5 v5.5 h-8.5z M8.5 5.5 h8.5 v5.5 h-8.5z M25.5 5.5 h8.5 v5.5 h-8.5z M0 11 h8.5 v5.5 h-8.5z M17 11 h8.5 v5.5 h-8.5z M8.5 16.5 h8.5 v5.5 h-8.5z M25.5 16.5 h8.5 v5.5 h-8.5z" fill="#1b1d24"/></g></g>
      <rect x="-50" y="128" width="100" height="28" rx="6" fill="#fffaf0" stroke="#6e4c2e" stroke-width="2.5"/><text y="148" text-anchor="middle" font-family="Fraunces, serif" font-weight="800" font-size="17" fill="#c0392b">FINISH</text>
      <path d="M0 392 V372" stroke="#6e4c2e" stroke-width="7" stroke-linecap="round"/><circle cy="369" r="5" fill="#e5383b"/></g>
    <g transform="translate(470 404)"><path d="M0 16 V-10" stroke="#6e4c2e" stroke-width="5"/><path d="M-60 -32 H64 L74 -21 L64 -10 H-60Z" fill="#c9965c" stroke="#6e4c2e" stroke-width="2"/><text x="4" y="-15" text-anchor="middle" font-family="Fraunces, serif" font-style="italic" font-weight="700" font-size="15" fill="#4e3020">Slow and steady…</text></g>
    <g transform="translate(760 398)"><ellipse cx="0" cy="8" rx="26" ry="9" fill="#8a5a3a" stroke="#4e3020" stroke-width="2"/><ellipse cx="24" cy="8" rx="5" ry="8" fill="#d9b07a" stroke="#4e3020" stroke-width="2"/></g>
    ${[[880, 402, '#e5383b'], [904, 408, '#e5383b'], [1100, 404, '#c97436']].map(([x, y, c]) => `<path d="M${x - 2} ${y + 8} V${y}" stroke="#f4e6cc" stroke-width="4"/><path d="M${x - 9} ${y} Q${x - 2} ${y - 12} ${x + 5} ${y}Z" fill="${c}"/><circle cx="${x - 4}" cy="${y - 4}" r="1.5" fill="#fff"/>`).join('')}
    ${flowers(392, 24, 40)}${flowers(152, 20, 26)}
    ${bfly(540, 170, '#ffd34d', 0)}${bfly(1060, 230, '#b9a7ff', -1.5)}${bfly(260, 120, '#ff9ac0', -2.6)}`; },
};
/* ---- Group race: a track race at a stadium. Your group lines up in lanes 1 to 4 and sprints for the line. ---- */
// a sprinter from the side, leaning into the run: a singlet in the lane's colour with a race bib, dark shorts,
// arms and legs pumping in turn, spikes, and a headband. Skin and hair change from lane to lane.
RC_SPR.runner = c => {
  const k = Math.max(0, RC_COLS.indexOf(c)), skin = ['#f2c9a0', '#c98b5a', '#8a5a3a', '#f7dcc0'][k], dark = ['#d9ab80', '#a86f42', '#6e4428', '#e2c0a0'][k],
    hair = ['#3b2414', '#1b1d24', '#1b1d24', '#c9893a'][k], shoe = ['#2f7de1', '#ffd34d', '#ff5ab4', '#3fbf6a'][k];
  // a limb hangs from its joint at (0,0); the invisible bar sets the box so it swings from that joint
  const leg = (cls, col, sc) => `<g class="rc-rl ${cls}"><path d="M-14 0 H14" stroke="none"/><path d="M0 0 L8 19 L2 37" stroke="${col}" stroke-width="7.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M-2 35 Q-2 41 4 41 H13 Q15 37 10 35Z" fill="${sc}" stroke="#1b1d24" stroke-width="1.6" stroke-linejoin="round"/></g>`;
  const arm = (cls, col) => `<g class="rc-ra ${cls}"><path d="M-12 0 H12" stroke="none"/><path d="M0 0 L-3 13 L9 18" stroke="${col}" stroke-width="5.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="9" cy="18" r="3.2" fill="${col}"/></g>`;
  return `<g transform="translate(0 -14) scale(1.2)"><ellipse cx="4" cy="42" rx="30" ry="4.5" fill="#000" opacity=".25"/><g class="rc-bob">
    <g transform="rotate(12 0 -2)"><g transform="translate(8 -33)">${arm('b', dark)}</g></g>
    <g transform="translate(-1 2)">${leg('b', dark, shoe)}</g>
    <path d="M-9 -3 H8 L10 7 Q0 10 -11 7Z" fill="#1f2a44" stroke="#1b1d24" stroke-width="2" stroke-linejoin="round"/>
    <g transform="translate(1 3)">${leg('a', skin, shoe)}</g>
    <g transform="rotate(12 0 -2)"><path d="M-7 -35 Q2 -40 13 -36 Q11 -20 9 -2 H-9 Q-9 -20 -7 -35Z" fill="${c}" stroke="#1b1d24" stroke-width="2.5" stroke-linejoin="round"/><path d="M-3 -34 Q2 -37 8 -35" stroke="#fff" stroke-width="2" fill="none" opacity=".5"/>
    <rect x="-7" y="-27" width="13" height="13" rx="1.5" fill="#fff" stroke="#1b1d24" stroke-width="1.5" transform="rotate(5 2 -20)"/><text x="-0.5" y="-17" text-anchor="middle" font-family="'Archivo Black',sans-serif" font-size="9" fill="#1b1d24" transform="rotate(5 2 -20)">${k + 1}</text>
    <path d="M7 -37 L12 -41" stroke="${skin}" stroke-width="6" stroke-linecap="round"/>
    <circle cx="16" cy="-49" r="9.5" fill="${skin}" stroke="#1b1d24" stroke-width="2"/><path d="M7 -51 Q9 -61 19 -60 Q25 -58 25 -52 Q19 -55 13 -53 Q10 -48 7 -49Z" fill="${hair}"/>
    <path d="M7.5 -52 Q16 -57 25.5 -53" stroke="${c}" stroke-width="3.5" fill="none" stroke-linecap="round"/><path d="M6 -51 l-7 3 l2 3" stroke="${c}" stroke-width="2.5" fill="none" stroke-linecap="round" class="rc-flag"/>
    <circle cx="20" cy="-48" r="1.4" fill="#1b1d24"/><path d="M19 -44 q2 1.5 4 0" stroke="#1b1d24" stroke-width="1.4" fill="none" stroke-linecap="round"/><circle cx="13" cy="-47" r="2" fill="${dark}"/>
    <g transform="translate(8 -33)">${arm('a', skin)}</g></g></g></g>`;
};
// the stadium: a roofed grandstand packed with fans under floodlights, a scoreboard on the roof with the race
// distance, banners along the front wall, a strip of infield grass, then the red track with white lane lines,
// painted lane numbers behind the start line, starting blocks, distance marks, and a checkered finish line with a
// timing camera on a post
RC_SCENE.track = (L, len) => { const rnd = mulberry32(23), half = (L[1] - L[0]) / 2, top = L[0] - half, bot = L[L.length - 1] + half;
  const skin = ['#f2c9a0', '#c98b5a', '#8a5a3a', '#f7dcc0', '#e0b088'], shirt = ['#e5383b', '#2f7de1', '#ffd34d', '#ff7a45', '#7dc36b', '#b9a7ff', '#fff', '#1f2a44'];
  const fans = Array.from({length: 4 * 37}, (_, n) => { const row = Math.floor(n / 37), cx = 22 + (n % 37) * 38.6 + (row % 2) * 16 + (rnd() - .5) * 6, cy = 56 + row * 19, s = skin[rnd() * 5 | 0], t = shirt[rnd() * 8 | 0];
    return `<g class="rc-fan" style="animation-delay:${((n * 7) % 5) * .07}s"><path d="M${(cx - 8).toFixed(1)} ${cy + 10} Q${cx.toFixed(1)} ${cy} ${(cx + 8).toFixed(1)} ${cy + 10}Z" fill="${t}"/><circle cx="${cx.toFixed(1)}" cy="${cy - 1}" r="4.8" fill="${s}"/><path class="rc-arms" d="M${(cx - 6).toFixed(1)} ${cy + 6} l-5 -12 M${(cx + 6).toFixed(1)} ${cy + 6} l5 -12" stroke="${s}" stroke-width="3" stroke-linecap="round"/>${n % 23 === 7 ? `<rect x="${(cx - 13).toFixed(1)}" y="${cy - 18}" width="26" height="11" rx="2" fill="#fff" stroke="#1b1d24" stroke-width="1"/><path d="M${(cx - 8).toFixed(1)} ${cy - 12.5} h16" stroke="${shirt[n % 6]}" stroke-width="3"/>` : n % 17 === 3 ? `<path d="M${(cx + 6).toFixed(1)} ${cy + 4} l7 -16" stroke="#6b4220" stroke-width="1.5"/><path class="rc-flag" d="M${(cx + 13).toFixed(1)} ${cy - 12} l12 3 l-12 4Z" fill="${shirt[n % 5]}"/>` : ''}</g>`; }).join('');
  const light = x => `<g transform="translate(${x} 0)"><path d="M0 132 V24" stroke="#8a93a8" stroke-width="7"/><path d="M-4 120 L4 104 M-4 96 L4 80 M-4 72 L4 56 M-4 48 L4 32" stroke="#6b7488" stroke-width="2"/><rect x="-26" y="2" width="52" height="26" rx="3" fill="#3a3f4b" stroke="#1b1d24" stroke-width="2"/>${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<circle cx="${-18 + (i % 4) * 12}" cy="${9 + Math.floor(i / 4) * 12}" r="4.2" fill="#fff8d6"/>`).join('')}</g>`;
  const banner = ['GO GROUP', 'PERSONAL BEST', 'FINISH STRONG', 'NEW RECORD', 'KEEP GOING', 'ON YOUR MARKS'];
  const marks = Array.from({length: 9}, (_, i) => 200 + (1240 - 200) * (i + 1) / 10);
  return `<defs><linearGradient id="tkSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5fb4ff"/><stop offset="1" stop-color="#cfeaff"/></linearGradient>
      <pattern id="tkGrain" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="#c4472f"/><circle cx="3" cy="4" r="1" fill="#a93a26"/><circle cx="9" cy="9" r=".9" fill="#d65a40"/></pattern>
      <pattern id="tkGrass" width="60" height="14" patternUnits="userSpaceOnUse"><rect width="30" height="14" fill="#5fae47"/><rect x="30" width="30" height="14" fill="#55a23f"/></pattern>
      <pattern id="tkCheck" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="#fff"/><rect width="6" height="6" fill="#1b1d24"/><rect x="6" y="6" width="6" height="6" fill="#1b1d24"/></pattern></defs>
    <rect width="1440" height="420" fill="url(#tkSky)"/>${rcClouds([[300, 14, .45], [1150, 10, .4]])}${rcFlock(860, 16, -9)}
    <rect y="30" width="1440" height="104" fill="#2b3a5c"/>${[0, 1, 2, 3].map(rw => `<rect y="${62 + rw * 19}" width="1440" height="4" fill="#3c4d72"/>`).join('')}
    ${fans}
    <path d="M0 22 H1440 V34 H0Z" fill="#dfe4ee" stroke="#8a93a8" stroke-width="2"/><path d="M0 34 H1440" stroke="#1b1d24" stroke-width="2" opacity=".25"/>${Array.from({length: 13}, (_, i) => `<path d="M${60 + i * 110} 34 V44" stroke="#8a93a8" stroke-width="4"/>`).join('')}
    ${light(30)}${light(1410)}
    <g transform="translate(720 0)"><rect x="-120" y="-2" width="240" height="36" rx="4" fill="#101826" stroke="#1b1d24" stroke-width="3"/><text x="-104" y="23" font-family="'Archivo Black',sans-serif" font-size="17" fill="#ffb547" letter-spacing="1">GROUP RACE</text><text x="104" y="23" text-anchor="end" font-family="'Archivo Black',sans-serif" font-size="17" fill="#fff">${len * 20} m</text><circle cx="-112" cy="7" r="3" fill="#e5383b"/></g>
    <rect y="132" width="1440" height="16" fill="#1d3f7a"/>${banner.map((b, i) => `<text x="${110 + i * 205}" y="144.5" text-anchor="middle" font-family="'Archivo Black',sans-serif" font-size="10.5" fill="#fff" letter-spacing="1.5" opacity=".9">${b}</text>`).join('')}<rect y="146" width="1440" height="3" fill="#ffb547"/>
    <rect y="149" width="1440" height="${top - 149}" fill="url(#tkGrass)"/>
    <rect y="${top}" width="1440" height="${bot - top + 4}" fill="url(#tkGrain)"/><rect y="${top - 4}" width="1440" height="5" fill="#f1f1ec"/>
    ${[...L.map(y => y - half), bot].map(y => `<rect y="${y - 1.5}" width="1440" height="3" fill="#fff" opacity=".92"/>`).join('')}
    <rect y="${bot + 2}" width="1440" height="${420 - bot}" fill="#a93a26"/><rect y="${bot + 6}" width="1440" height="${420 - bot}" fill="#e8e8e2"/>
    ${marks.map(x => L.map(y => `<path d="M${x} ${y + half - 8} V${y + half - 1}" stroke="#fff" stroke-width="2.5" opacity=".8"/>`).join('')).join('')}
    ${L.map((y, i) => `<text x="128" y="${y + 13}" text-anchor="middle" font-family="'Archivo Black',sans-serif" font-size="38" fill="#fff" opacity=".88">${i + 1}</text><g transform="translate(166 ${y + 18})"><path d="M-12 0 L-2 -10 H4 V0Z" fill="#c9ccd2" stroke="#5b616b" stroke-width="1.5"/><path d="M-2 0 V-7" stroke="#5b616b" stroke-width="1"/></g>`).join('')}
    <rect x="187" y="${top}" width="5" height="${bot - top}" fill="#fff"/>
    <rect x="1262" y="${top}" width="12" height="${bot - top}" fill="url(#tkCheck)"/>
    <g transform="translate(1268 0)"><path d="M0 ${top - 2} V112" stroke="#c9ccd2" stroke-width="6"/><rect x="-14" y="96" width="28" height="18" rx="3" fill="#1b1d24" stroke="#000" stroke-width="1.5"/><circle cx="-6" cy="105" r="5" fill="#3a5a8a" stroke="#9fd6ff" stroke-width="1.5"/><circle cx="8" cy="100" r="2" fill="#e5383b"/><path d="M-18 ${top - 2} H18" stroke="#c9ccd2" stroke-width="4"/></g>`;
};
function rcHurdles(len){ const out = []; for (let k = 4; k < len; k += 4) out.push(200 + (1240 - 200) * k / len - 20); return out; }

/* ---- the races ---- */
const RC = {
  'kart-race': {sp: 'kart', axis: 'x', wind: 0, back: '← Pit lane', unit: 'laps', streak: null,
    board: 'Pit board', tip: 'Answer fast to floor it (under 5 seconds counts double). A wrong answer spins you out for 2 seconds.',
    step: (p, ok, t) => ok ? (t < 5 ? {d: 2, note: 'Floored it!'} : {d: 1}) : {d: 0, lock: 2000, note: 'Spun out!'}},
  'rocket-race': {sp: 'rocket', axis: 'up', wind: 0, back: '← Abort mission', board: 'Mission control', streakName: 'afterburner', boost: true,
    tip: 'Each right answer adds fuel. Three in a row fires the afterburner for an extra boost.'},
  'snail-race': {sp: 'snail', axis: 'x', wind: 0, slow: 1.6, back: '← Back to the garden', board: 'Garden sign', streak: null,
    tip: 'No timer. Take your time: every right answer is one slow, steady slide.'},
  'horse-derby': {sp: 'horse', axis: 'x', wind: 0, back: '← Leave the stands', board: 'Race card', streak: null,
    tip: 'Each right answer gallops you ahead. Hurdles need two right in a row to clear.',
    step: (p, ok, t, len) => { if (!ok) return {d: 0}; const next = p.pos + 1; if (next % 4 === 0 && next < len && p.streak < 2) return {d: 0, note: 'Refused the hurdle! Get two in a row to jump it.'}; return {d: 1, note: next % 4 === 0 && next < len ? 'Cleared the hurdle!' : ''}; }},
  'train-race': {sp: 'train', axis: 'x', wind: 0, back: '← Leave the station', board: 'Departures', streak: null,
    tip: 'Every right answer hooks another car onto your train and pulls it forward. First to the station wins.'},
  'balloon-race': {sp: 'balloon', axis: 'up', wind: 0, back: '← Land the balloon', board: 'Flight log', streak: null,
    tip: 'Right answers fire the burner and lift you higher. Wrong ones let a little air out.',
    step: (p, ok) => ok ? {d: 1} : {d: p.pos > 0 ? -1 : 0, note: p.pos > 0 ? 'Lost some air.' : ''}},
  'swim-relay': {sp: 'swim', axis: 'x', wind: 0, back: '← Out of the pool', board: 'Scoreboard', streak: null, lapLen: 5,
    tip: 'Five right answers is one lap. First swimmer to finish four laps wins.'},
  'ski-slalom': {sp: 'ski', axis: 'down', wind: 0, back: '← Back to the lodge', board: 'Gate card', streak: null,
    tip: 'Each right answer takes you through a gate. Miss one and you go the long way round (3 seconds).',
    step: (p, ok) => ok ? {d: 1} : {d: 0, lock: 3000, note: 'Missed the gate! The long way round…'}},
  'paper-planes': {sp: 'plane', axis: 'flight', wind: 0, back: '← Pick up your plane', board: 'Flight notes', streak: null,
    tip: 'Right answers catch an updraft, wrong ones send you down, and every plane sinks a little as it flies. Longest flight wins.'},
  'turtle-vs-hare': {sp: 'turtle', axis: 'x', wind: 0, back: '← Close the book', board: 'Storybook', bots: 1, streakName: 'nap',
    tip: 'You’re the turtle. The hare is fast, but every 3 right answers in a row send it to sleep for 9 seconds. Slow and steady wins the race.'},
};
// race lengths (the number of steps to the line)
Object.keys(RC).forEach(id => { GM_LEN[id] = id === 'swim-relay' ? [['2 laps', 10], ['4 laps', 20], ['6 laps', 30]] : id === 'paper-planes' ? [['Short', 60], ['Normal', 90], ['Long', 120]] : id === 'snail-race' ? [['Short', 8], ['Normal', 12], ['Long', 18]] : [['Short', 10], ['Normal', 15], ['Long', 25]]; });

function gmRaceGame(id){
  const C = RC[id];
  let R0, ST;
  const flight = C.axis === 'flight', two = C.bots === 1;
  const VB = C.axis === 'up' || C.axis === 'down' ? [1440, 560] : [1440, 420];
  // where each lane runs: x lanes go left to right at a fixed height; vertical lanes go up (or down) at a fixed x
  const lanes = () => C.axis === 'x' || flight ? rcLanes(two ? 2 : 4, 178, 410) : rcLanes(two ? 2 : 4, 400, 1040);
  const spot = (p, len) => {
    const k = Math.max(0, Math.min(1, p.pos / len)), L = lanes()[p.lane];
    if (C.axis === 'up') return [L, 470 - 360 * k];
    if (C.axis === 'down') return [L, 100 + 370 * k];
    if (id === 'swim-relay'){ const lap = Math.floor(p.pos / C.lapLen), f = (p.pos % C.lapLen) / C.lapLen, back = lap % 2 === 1; return [back ? 1290 - 1150 * f : 140 + 1150 * f, L, back]; }
    return [200 + 1040 * k, L];
  };
  function start(r, st){
    R0 = r; ST = st;
    const bots = gmBots(two ? 1 : 3);
    if (two){ bots[0].acc = Math.min(.92, bots[0].acc + .12); bots[0].spd = Math.max(2.4, bots[0].spd * .75); }   // the hare is quick
    r.ps = (two ? [{me: true, name: 'You'}, bots[0]] : [bots[0], {me: true, name: 'You'}, bots[1], bots[2]]).map((p, i) => ({...p, lane: i, pos: 0, streak: 0, fin: 0, right: 0, lock: 0, alt: 4, dist: 0, nap: 0}));
    r.right = 0; r.qT = 0;
    const meI = r.ps.findIndex(p => p.me);
    st.innerHTML = `<div class="rc-top">
        <svg class="rc-scene ${C.axis}" viewBox="0 0 ${VB[0]} ${VB[1]}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${RC_SCENE[C.scene || C.sp](lanes(), r.len)}<g id="rcRacers">${r.ps.map((p, i) => `<g class="rc-r" data-r="${i}"><g class="rc-in">${sprite(p, i)}</g></g>`).join('')}</g><g id="rcFx"></g></svg>
        <div class="rc-hud"><button class="rc-back" data-gx="leave">${C.back}</button><span class="g-bar-sp"></span><div class="rc-score"><b id="rcRight">0/0</b><small>right</small></div><div class="rc-place" id="rcPlace">1st</div></div>
        <div class="rc-tags ${C.axis}">${r.ps.map((p, i) => `<span class="rc-tag${p.me ? ' me' : ''}" style="--c:${two ? (p.me ? '#3d8a2a' : '#8a8f99') : RC_COLS[i]};${tagPos(i)}">${p.me ? 'You' : `<button data-bot="${p.w}">${esc(p.name)}</button>`}</span>`).join('')}</div>
      </div>
      <div class="rc-main"><div class="rc-board"><div class="rc-bh"><span id="rcTag"></span><span class="rc-timer" id="rcTimer"></span></div><p id="rcQ"></p></div>
        <div class="rc-ans" id="rcAns"></div>
        <div class="rc-foot"><div class="rc-meter" id="rcMeter"></div><div class="rc-feed" id="rcFeed">${C.tip}</div></div></div>`;
    r.ps.forEach(p => { if (!p.me) gmLater(() => botTurn(p), gmBotDelay(p) * (C.slow || 1) + 700); });
    ask(); draw();
    gmEvery(tick, 250);
    if (flight){ gmEvery(fly, 100); requestAnimationFrame(ppFrame); }
  }
  const tagPos = i => { const L = lanes()[i]; return C.axis === 'x' || flight ? `top:${L / VB[1] * 100}%` : `left:${L / VB[0] * 100}%`; };
  function sprite(p, i){
    const c = two ? (p.me ? '#62b84a' : '#e9e4dc') : RC_COLS[i];
    if (C.sp === 'train') return rcEngine(c);
    if (C.sp === 'turtle') return p.me ? RC_SPR.turtle('#62b84a') : RC_SPR.hare('#e5383b');
    return RC_SPR[C.sp](c);
  }
  const me = () => R0.ps.find(p => p.me);
  function ask(){
    const r = R0; if (r.done) return;
    if (flight && me().alt <= 0) return;
    r.q = gmNextQ(); r.qAt = Date.now(); r.locked = false;
    ST.querySelector('#rcTag').textContent = r.q.tag;
    ST.querySelector('#rcQ').innerHTML = qInline(r.q.q);
    ST.querySelector('#rcAns').innerHTML = r.q.ch.map((c, i) => `<button class="rc-a" data-gans="${i}"><span class="rc-k">${'ABCD'[i]}</span><span>${qInline(c)}</span></button>`).join('');
    tick();
  }
  function tick(){
    const r = R0; if (!r || r.done) return;
    const m = me();
    if (m.lock && Date.now() < m.lock){ ST.querySelector('#rcTimer').textContent = `${Math.ceil((m.lock - Date.now()) / 1000)}s`; return; }
    if (r.locked || !C.wind){ if (!C.wind) ST.querySelector('#rcTimer').textContent = ''; return; }
    const left = Math.max(0, C.wind - (Date.now() - r.qAt) / 1000);
    ST.querySelector('#rcTimer').innerHTML = `<i style="--w:${left / C.wind * 100}%"></i>${Math.ceil(left)}s`;
    if (left <= 0) answer(-1);
  }
  // what an answer does: the race's own rule, or one step a right answer with a streak bonus every 3
  function apply(p, ok, secs){
    const r = R0; if (p.fin || (flight && p.alt <= 0)) return {};
    let res;
    if (flight){ p.alt = Math.max(0, Math.min(9, p.alt + (ok ? 1 : -1))); if (ok){ p.right++; p.streak++; } else p.streak = 0; return {}; }
    if (C.step) res = C.step(p, ok, secs, r.len);
    else if (ok && C.boost && p.streak % 3 === 2){ res = {d: 2, note: C.streakName === 'afterburner' ? 'Afterburner!' : C.streakName === 'burst of speed' && p.me ? 'Burst of speed!' : ''}; }
    else res = {d: ok ? 1 : 0};
    if (ok){ p.right++; p.streak++; } else p.streak = 0;
    if (id === 'turtle-vs-hare' && p.me && ok && p.streak % 3 === 0){ const h = r.ps.find(x => !x.me); h.nap = Date.now() + 9000; res.note = 'Three in a row: the hare dozes off! Zzz…'; }
    if (res.lock) p.lock = Date.now() + res.lock;
    p.pos = Math.max(0, p.pos + (res.d || 0));
    if (p.pos >= r.len){ p.pos = r.len; p.fin = Date.now() + Math.random(); }
    return res;
  }
  function botTurn(p){
    const r = R0; if (r.done || p.fin) return;
    const slow = (C.slow || 1);
    if (flight && p.alt <= 0) return;
    if (p.nap && Date.now() < p.nap){ gmLater(() => botTurn(p), p.nap - Date.now() + 200); return; }
    if (p.lock && Date.now() < p.lock){ gmLater(() => botTurn(p), p.lock - Date.now() + 200); return; }
    const ok = Math.random() < p.acc, secs = (gmBotDelay(p) / 1000);
    apply(p, ok, secs); draw();
    // the hare gets cocky when it's well ahead
    if (id === 'turtle-vs-hare' && p.pos - me().pos >= 4 && Math.random() < .5){ p.nap = Date.now() + 6000; feed('<b>The hare is so far ahead it stops for a nap.</b> Catch up!'); }
    if (!p.fin) gmLater(() => botTurn(p), gmBotDelay(p) * slow);
  }
  function answer(i){
    const r = R0, m = me(); if (r.locked || r.done) return;
    if (m.lock && Date.now() < m.lock) return;
    r.locked = true;
    const ok = gmRecord(r.q, i), secs = (Date.now() - r.qAt) / 1000; if (ok) r.right++;
    ST.querySelectorAll('[data-gans]').forEach((b, k) => { b.disabled = true; if (k === r.q.ok) b.classList.add('right'); else if (k === i) b.classList.add('wrong'); });
    const before = place(), res = apply(m, ok, secs); draw();
    feed((res.note ? `<b class="${ok ? 'rc-good' : 'rc-bad'}">${res.note}</b> ` : '') + gmFeedHtml(r.q, i) + (place() < before ? ` You moved up to ${gmOrd(place())}!` : ''));
    if (m.fin){ gmLater(finish, 900); return; }
    if (flight && m.alt <= 0){ feed(gmFeedHtml(r.q, i) + ' <b class="rc-bad">Your plane has landed.</b> Watching the others…'); gmLater(() => { const a = ST.querySelector('#rcAns'); if (a) a.innerHTML = ''; }, 2500); return; }
    const wait = res.lock || 0;
    if (ok) gmLater(ask, 1100 + wait);
    else ST.querySelector('#rcAns').insertAdjacentHTML('beforeend', `<button class="rc-next" data-gnext>${wait ? `Next question (in ${wait / 1000}s)` : 'Next question'} →</button>`);
  }
  function feed(h){ const f = ST.querySelector('#rcFeed'); if (f) f.innerHTML = h; }
  // planes: every plane flies on while it's up, sinking a little every few seconds; the race ends when time's up or all have landed
  function fly(){
    const r = R0; if (r.done) return;
    const now = Date.now(), t = (now - r.t0) / 1000;
    r.ps.forEach(p => { if (p.alt > 0){ p.dist += .1 * (1 + p.alt * .12); if (!p.sink || now > p.sink){ if (p.sink) p.alt = Math.max(0, p.alt - 1); p.sink = now + 6000; } } });
    r.flyT = now;
    if (t >= r.len || r.ps.every(p => p.alt <= 0)) { finish(); return; }
    draw();
  }
  // planes: the camera and the planes move every screen frame (the race itself only updates 10 times a second), so the
  // city glides past instead of stepping. Each plane's distance is carried forward from the last update at its
  // current speed and eased, and height changes glide too.
  function ppFrame(){
    const r = R0; if (!r || r.done || !ST.isConnected) return;
    const now = Date.now(), dt = Math.min(.1, (now - (r.flyT || now)) / 1000);
    const ease = (p, k, v) => { p[k] = p[k] == null || Math.abs(v - p[k]) > 400 ? v : p[k] + (v - p[k]) * .18; return p[k]; };
    r.ps.forEach(p => ease(p, 'vd', p.dist + (p.alt > 0 ? (1 + p.alt * .12) * dt : 0)));
    const md = me().vd, d = md * PP_PX, set = (sel, f) => { const e = ST.querySelector(sel); if (e) e.setAttribute('transform', `translate(${(-((d * f) % 1440)).toFixed(2)} 0)`); };
    set('#ppFar', .25); set('#ppNear', .55); const fl = ST.querySelector('#ppFlags'); if (fl) fl.setAttribute('transform', `translate(${(460 - d).toFixed(2)} 0)`);
    r.ps.forEach((p, i) => {
      const g = ST.querySelector(`.rc-r[data-r="${i}"]`); if (!g) return;
      const x = p.me ? 460 : Math.max(70, Math.min(1370, 460 + (p.vd - md) * PP_PX)), y = ease(p, 'vy', 380 - p.alt * 36);
      g.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`;
    });
    requestAnimationFrame(ppFrame);
  }
  const order = () => R0.ps.slice().sort(flight ? (a, b) => b.dist - a.dist : (a, b) => (a.fin && b.fin ? a.fin - b.fin : a.fin ? -1 : b.fin ? 1 : b.pos - a.pos || (a.me ? -1 : b.me ? 1 : 0)));
  const place = () => order().indexOf(me()) + 1;
  function draw(){
    const r = R0, now = Date.now();
    r.ps.forEach((p, i) => {
      const g = ST.querySelector(`.rc-r[data-r="${i}"]`); if (!g) return;
      let x, y, flip = false;
      // paper planes: the camera follows your plane (it stays put on screen and the city scrolls past); the others
      // are placed by how far ahead or behind you they are, and an arrow at the edge shows anyone out of view
      if (flight){ const me0 = me(), dx = (p.dist - me0.dist) * PP_PX; x = p.me ? 460 : Math.max(70, Math.min(1370, 460 + dx)); y = 380 - p.alt * 36;
        g.classList.toggle('off', !p.me && (460 + dx < 70 || 460 + dx > 1370)); g.dataset.gap = !p.me ? `${dx > 0 ? '+' : '−'}${Math.abs(p.dist - me0.dist).toFixed(0)} m` : ''; }
      else [x, y, flip] = spot(p, r.len);
      if (!flight) g.style.transform = `translate(${x}px, ${y}px)`;
      g.firstElementChild.style.transform = flip ? 'scaleX(-1)' : '';
      g.classList.toggle('lock', !!(p.lock && now < p.lock)); g.classList.toggle('nap', !!(p.nap && now < p.nap)); g.classList.toggle('down', flight && p.alt <= 0);
      if (C.sp === 'train'){ const n = Math.min(14, p.pos), have = g.querySelectorAll('.rc-car').length; if (have !== n) g.firstElementChild.innerHTML = rcEngine(RC_COLS[i]) + Array.from({length: n}, (_, k) => `<g class="rc-car">${rcTrainCar(RC_COLS[i], k)}</g>`).join(''); }
    });
    ST.querySelector('#rcRight').textContent = `${r.right}/${r.log.length}`;
    ST.querySelector('#rcPlace').textContent = two ? (place() === 1 ? 'Ahead' : 'Behind') : `${gmOrd(place())} place`;
    const m = me(), meter = ST.querySelector('#rcMeter');
    if (flight) meter.innerHTML = `<span>Height</span><span class="rc-bars">${Array.from({length: 9}, (_, k) => `<i class="${k < m.alt ? 'on' : ''}"></i>`).join('')}</span><span>${m.dist.toFixed(0)} m</span>`;
    else if (id === 'swim-relay') meter.innerHTML = `<span>Lap ${Math.min(r.len / C.lapLen, Math.floor(m.pos / C.lapLen) + 1)} of ${r.len / C.lapLen}</span><span class="rc-bars">${Array.from({length: C.lapLen}, (_, k) => `<i class="${k < m.pos % C.lapLen || m.fin ? 'on' : ''}"></i>`).join('')}</span>`;
    else if (C.streakName) meter.innerHTML = `<span class="rc-bars">${[0, 1, 2].map(k => `<i class="${k < m.streak % 3 ? 'on' : ''}"></i>`).join('')}</span><span>${C.streakName === 'nap' ? (r.ps.find(x => !x.me).nap > now ? 'The hare is asleep! Zzz' : `${3 - m.streak % 3} more right in a row and the hare naps`) : `${3 - m.streak % 3} more ${C.streakName === 'afterburner' ? 'for the afterburner' : `right in a row for a ${C.streakName}`}`}</span>`;
    else meter.innerHTML = `<span>${r.ps.find(p => p.me).pos} of ${r.len}</span><span class="rc-bars wide">${Array.from({length: Math.min(r.len, 25)}, (_, k) => `<i class="${k < Math.round(m.pos / r.len * Math.min(r.len, 25)) ? 'on' : ''}"></i>`).join('')}</span>`;
    if (id === 'swim-relay'){ const b = ST.querySelector('#rcLapBoard'); if (b) b.textContent = `LAP ${Math.min(r.len / C.lapLen, Math.floor(m.pos / C.lapLen) + 1)} / ${r.len / C.lapLen}`; }
  }
  function finish(){
    const r = R0; if (r.done) return; r.done = true;
    const ord = order(), pl = place(), secs = Math.round((Date.now() - r.t0) / 1000);
    gmRec(id, x => { x.best = x.best ? Math.min(x.best, pl) : pl; if (pl === 1) x.wins = (x.wins || 0) + 1; if (flight) x.far = Math.max(x.far || 0, Math.round(me().dist)); });
    const head = two ? (pl === 1 ? 'Slow and steady wins the race!' : 'The hare got there first.') : pl === 1 ? 'You won!' : `You came ${gmOrd(pl)}.`;
    ST.querySelector('.rc-main').innerHTML = `<div class="rc-res"><div class="rc-medal p${pl}">${two ? (pl === 1 ? '★' : '2') : gmOrd(pl)}</div><h2>${head}</h2>
      <p>${r.right} right out of ${r.log.length} · ${gmClock(secs)}${flight ? ` · you flew ${Math.round(me().dist)} m` : ''}</p>
      <ol class="rc-podium">${ord.map((p, k) => `<li class="${p.me ? 'me' : ''}"><span class="rc-pl">${gmOrd(k + 1)}</span>${p.me ? myAvatar('gm-av') : `<button data-bot="${p.w}" class="gm-avb">${gmAv(p)}</button>`}<b>${p.me ? 'You' : two ? `${esc(p.name)} <small>(the hare)</small>` : esc(p.name)}</b><small>${flight ? `${Math.round(p.dist)} m` : p.fin ? 'finished' : `${p.pos} of ${r.len}`}</small></li>`).join('')}</ol>
      ${gmMissedHtml(r.log, 'rc-paper')}
      <div class="rc-btns"><button class="rc-back" data-gx="done">Back to games</button><button class="rc-back" data-gx="copy">Copy results</button><button class="rc-go" data-gx="again">Race again</button></div></div>`;
  }
  document.addEventListener('click', e => {
    if (!GMR || GMR.id !== id || !e.target.closest('#gmStage')) return;
    const a = e.target.closest('[data-gans]'); if (a){ answer(+a.dataset.gans); return; }
    const n = e.target.closest('[data-gnext]'); if (n){ const m = me(); if (m.lock && Date.now() < m.lock) return; ask(); }
  });
  return {start};
}
Object.keys(RC).forEach(id => { const g = gmRaceGame(id); GM_PLAYS[id] = () => g; });
