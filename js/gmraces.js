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
  kart: c => `<g><rect x="-42" y="-12" width="76" height="22" rx="9" fill="${c}"/><path d="M30 -10 h14 v18 h-14z" fill="#2b2f3a"/><rect x="-46" y="-16" width="10" height="30" rx="3" fill="#2b2f3a"/><circle cx="-4" cy="-18" r="11" fill="${c}" stroke="#1b1d24" stroke-width="3"/><path d="M-2 -22 h10" stroke="#9fd6ff" stroke-width="5" stroke-linecap="round"/><circle cx="-26" cy="14" r="9" fill="#15171c"/><circle cx="22" cy="14" r="9" fill="#15171c"/><circle cx="-26" cy="14" r="3" fill="#888"/><circle cx="22" cy="14" r="3" fill="#888"/></g>`,
  rocket: c => `<g><path class="rc-flame" d="M-10 34 Q0 70 10 34Z" fill="#ffb347"/><path d="M-6 34 Q0 54 6 34Z" fill="#fff3b0"/><path d="M-16 10 L-30 36 L-14 30Z M16 10 L30 36 L14 30Z" fill="${c}"/><path d="M0 -42 C18 -24 18 10 14 32 H-14 C-18 10 -18 -24 0 -42Z" fill="#f3f5fa" stroke="#3a4256" stroke-width="3"/><path d="M0 -42 C9 -33 12 -24 13 -18 H-13 C-12 -24 -9 -33 0 -42Z" fill="${c}"/><circle cx="0" cy="0" r="7" fill="#8fd3ff" stroke="#3a4256" stroke-width="3"/></g>`,
  snail: c => `<g><path d="M-44 16 Q-40 4 -20 6 L30 6 Q44 6 46 16 Z" fill="#d9b98a" stroke="#8a6a3a" stroke-width="2.5"/><path d="M30 6 Q34 -14 40 -22 M36 6 Q44 -12 52 -16" stroke="#8a6a3a" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="40" cy="-23" r="3.5" fill="#3b2a1a"/><circle cx="52" cy="-17" r="3.5" fill="#3b2a1a"/><circle cx="0" cy="-12" r="22" fill="${c}" stroke="#6b4a1a" stroke-width="3"/><path d="M0 -12 m-3 0 a3 3 0 1 1 6 0 a8 8 0 1 1 -14 2 a13 13 0 1 1 24 -4" stroke="#6b4a1a" stroke-width="2.5" fill="none" stroke-linecap="round"/></g>`,
  horse: c => `<g><path d="M-40 -6 Q-50 0 -46 12" stroke="#4a2e1a" stroke-width="6" fill="none" stroke-linecap="round"/><ellipse cx="-4" cy="-4" rx="36" ry="15" fill="#8a5a32"/><path d="M24 -12 L40 -34 Q46 -40 52 -34 L54 -26 Q50 -22 44 -24 L34 -6Z" fill="#8a5a32"/><path d="M38 -36 L42 -44 L44 -34" fill="#8a5a32"/><path d="M-30 8 l-8 24 M-16 10 l4 24 M12 10 l-6 24 M26 6 l10 22" stroke="#6b4428" stroke-width="6" stroke-linecap="round"/><path d="M-6 -20 q4 -14 14 -12 l-2 12z" fill="${c}"/><circle cx="6" cy="-34" r="7" fill="${c}" stroke="#2b2f3a" stroke-width="2"/><rect x="-14" y="-10" width="22" height="12" rx="2" fill="#fff" stroke="${c}" stroke-width="3"/></g>`,
  balloon: c => `<g><path d="M-14 28 L-8 48 M14 28 L8 48" stroke="#6b4a2a" stroke-width="2"/><rect x="-11" y="46" width="22" height="16" rx="3" fill="#a8723f" stroke="#6b4422" stroke-width="2"/><ellipse cx="0" cy="-8" rx="34" ry="40" fill="${c}"/><path d="M-12 -46 Q-24 -8 -12 30 M12 -46 Q24 -8 12 30 M0 -48 V32" stroke="rgba(255,255,255,.55)" stroke-width="5" fill="none"/><path d="M-20 26 Q0 36 20 26" stroke="#6b4a2a" stroke-width="3" fill="none"/></g>`,
  swim: c => `<g><path class="rc-splash" d="M-46 0 q6 -8 12 0 q6 8 12 0 q6 -8 12 0" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/><ellipse cx="2" cy="0" rx="22" ry="9" fill="#f1c7a0"/><path d="M-8 -6 Q8 -28 26 -20 M-8 6 Q8 28 26 20" stroke="#f1c7a0" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="26" cy="0" r="11" fill="${c}" stroke="#1b1d24" stroke-width="2.5"/><path d="M30 -6 h6" stroke="#1b1d24" stroke-width="3" stroke-linecap="round"/></g>`,
  ski: c => `<g><path d="M-14 -34 L-10 40 M14 -34 L10 40" stroke="#2b2f3a" stroke-width="5" stroke-linecap="round"/><path d="M-24 -10 L-30 26 M24 -10 L30 26" stroke="#8a8f99" stroke-width="2.5"/><ellipse cx="0" cy="2" rx="13" ry="18" fill="${c}" stroke="#1b1d24" stroke-width="2.5"/><circle cx="0" cy="-22" r="10" fill="${c}" stroke="#1b1d24" stroke-width="2.5"/><path d="M-7 -24 h14" stroke="#9fd6ff" stroke-width="5" stroke-linecap="round"/></g>`,
  plane: c => `<g><path d="M-40 0 L46 -8 L-22 22 Z" fill="#fff" stroke="#46505f" stroke-width="2.5" stroke-linejoin="round"/><path d="M-40 0 L46 -8 L-12 6 Z" fill="#e6ebf2" stroke="#46505f" stroke-width="2.5" stroke-linejoin="round"/><path d="M-30 1 L30 -5" stroke="${c}" stroke-width="5" stroke-linecap="round"/></g>`,
  turtle: c => `<g><ellipse cx="42" cy="2" rx="11" ry="8" fill="#7dbb5a" stroke="#3d6b2a" stroke-width="2.5"/><circle cx="46" cy="-1" r="2.5" fill="#1b1d24"/><path d="M-26 12 l-6 12 M-6 16 l-2 12 M14 16 l2 12 M26 12 l6 12" stroke="#7dbb5a" stroke-width="7" stroke-linecap="round"/><path d="M-36 12 Q-34 -26 2 -26 Q36 -26 36 12 Z" fill="${c}" stroke="#3d5a22" stroke-width="3"/><path d="M-16 -8 l10 -10 l12 0 l8 10 l-8 10 h-12z" fill="none" stroke="#3d5a22" stroke-width="2.5"/></g>`,
  hare: c => `<g><ellipse cx="-4" cy="2" rx="30" ry="17" fill="#c9c2b8" stroke="#6b645a" stroke-width="2.5"/><circle cx="-34" cy="-4" r="8" fill="#fff"/><circle cx="26" cy="-12" r="14" fill="#c9c2b8" stroke="#6b645a" stroke-width="2.5"/><path d="M22 -24 Q16 -54 26 -56 Q30 -40 30 -24 M30 -24 Q34 -54 44 -52 Q42 -36 36 -22" fill="#c9c2b8" stroke="#6b645a" stroke-width="2.5"/><circle cx="32" cy="-14" r="2.5" fill="#1b1d24"/><path d="M-20 16 l-14 10 M14 16 l12 12" stroke="#6b645a" stroke-width="5" stroke-linecap="round"/><path d="M-6 -10 q8 -8 16 0" stroke="${c}" stroke-width="4" fill="none" stroke-linecap="round"/><text class="rc-z" x="36" y="-62" font-family="Fraunces, serif" font-weight="800" font-size="26" fill="#5a6b8a">Zzz</text></g>`,
};
const rcTrainCar = (c, k) => `<g transform="translate(${-58 - k * 34} 0)"><rect x="-15" y="-14" width="30" height="22" rx="3" fill="${c}" stroke="#1b1d24" stroke-width="2"/><rect x="-10" y="-9" width="9" height="7" fill="#fff8" /><rect x="2" y="-9" width="9" height="7" fill="#fff8"/><circle cx="-8" cy="11" r="5" fill="#1b1d24"/><circle cx="8" cy="11" r="5" fill="#1b1d24"/><path d="M15 2 h4" stroke="#1b1d24" stroke-width="3"/></g>`;
const rcEngine = c => `<g><rect x="-30" y="-20" width="44" height="28" rx="4" fill="${c}" stroke="#1b1d24" stroke-width="2.5"/><rect x="-34" y="-34" width="26" height="18" rx="2" fill="#2b2f3a"/><rect x="-30" y="-30" width="10" height="9" fill="#9fd6ff"/><rect x="10" y="-30" width="10" height="12" fill="#2b2f3a"/><path d="M14 8 L30 8 L22 -6 Z" fill="#e5383b"/><circle cx="-18" cy="12" r="8" fill="#1b1d24"/><circle cx="4" cy="12" r="8" fill="#1b1d24"/><circle cx="-18" cy="12" r="3" fill="#999"/><circle cx="4" cy="12" r="3" fill="#999"/></g>`;

/* ---- scenes ---- */
const rcStars = n => Array.from({length: n}, (_, k) => `<circle cx="${(k * 397) % 1440}" cy="${(k * 211) % 560}" r="${k % 5 ? 1.4 : 2.4}" fill="#fff" opacity="${.4 + (k % 4) * .15}"/>`).join('');
const RC_SCENE = {
  kart: (L) => `<rect width="1440" height="420" fill="#7cc46a"/><rect width="1440" height="120" fill="#9bd4ff"/>
    <g fill="#6b7489"><rect x="40" y="40" width="520" height="80"/><rect x="880" y="40" width="520" height="80"/></g><g fill="#4d5568">${Array.from({length: 26}, (_, k) => `<rect x="${(k < 13 ? 52 : 892) + (k % 13) * 40}" y="56" width="26" height="12" rx="6"/><rect x="${(k < 13 ? 52 : 892) + (k % 13) * 40}" y="84" width="26" height="12" rx="6"/>`).join('')}</g>
    <g>${Array.from({length: 26}, (_, k) => `<circle cx="${(k < 13 ? 65 : 905) + (k % 13) * 40}" cy="${k % 2 ? 54 : 82}" r="7" fill="${['#ff7a45', '#ffd34d', '#2f7de1', '#e5383b', '#fff'][k % 5]}"/>`).join('')}</g>
    <rect y="150" width="1440" height="16" fill="url(#rcCurb)"/><rect y="404" width="1440" height="16" fill="url(#rcCurb)"/>
    <defs><pattern id="rcCurb" width="48" height="16" patternUnits="userSpaceOnUse"><rect width="24" height="16" fill="#e5383b"/><rect x="24" width="24" height="16" fill="#fff"/></pattern><pattern id="rcChk" width="20" height="20" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="#111"/><rect x="10" y="10" width="10" height="10" fill="#111"/><rect x="10" width="10" height="10" fill="#fff"/><rect y="10" width="10" height="10" fill="#fff"/></pattern></defs>
    <rect y="166" width="1440" height="238" fill="#3b3f4a"/>${L.slice(1).map((y, k) => `<path d="M0 ${(L[k] + y) / 2} H1440" stroke="#f5f5f5" stroke-width="3" stroke-dasharray="26 22" opacity=".7"/>`).join('')}
    <rect x="1300" y="166" width="30" height="238" fill="url(#rcChk)"/><path d="M190 166 V404" stroke="#fff" stroke-width="4"/>
    <g fill="#2b2f3a">${[[20, 130], [1390, 130], [1390, 398], [20, 398]].map(([x, y]) => `<g transform="translate(${x} ${y})"><ellipse cx="0" cy="0" rx="18" ry="7"/><ellipse cx="0" cy="-8" rx="18" ry="7"/><ellipse cx="0" cy="-16" rx="18" ry="7"/></g>`).join('')}</g>`,
  rocket: () => `<rect width="1440" height="560" fill="#0d1236"/><rect width="1440" height="560" fill="url(#rcSpace)"/><defs><radialGradient id="rcSpace" cx=".5" cy=".1" r=".8"><stop offset="0" stop-color="#3b2a7a"/><stop offset="1" stop-color="#0d1236" stop-opacity="0"/></radialGradient></defs>${rcStars(90)}
    <g transform="translate(720 -40)"><circle r="120" fill="#e8945a"/><path d="M-118 -10 Q0 30 118 -10" stroke="#c7703a" stroke-width="14" fill="none"/><path d="M-112 30 Q0 60 112 30" stroke="#f1b07e" stroke-width="10" fill="none"/><ellipse rx="200" ry="34" fill="none" stroke="#ffd9a8" stroke-width="8" transform="rotate(-8)"/></g>
    <path d="M0 520 H1440 V560 H0Z" fill="#2b3147"/><g fill="#3b4360">${[420, 580, 740, 900].map(x => `<rect x="${x + 20}" y="500" width="80" height="22" rx="3"/>`).join('')}</g>
    <path d="M330 120 H1110" stroke="#ffd9a8" stroke-width="3" stroke-dasharray="10 10" opacity=".7"/><text x="1120" y="125" fill="#ffd9a8" font-size="18" font-weight="800" font-family="Orbitron, monospace">ORBIT</text>
    <g fill="#5d6a8f" opacity=".7"><circle cx="160" cy="300" r="26"/><circle cx="150" cy="292" r="6" fill="#4a5677"/><circle cx="1290" cy="380" r="18"/></g>`,
  snail: (L) => `<rect width="1440" height="420" fill="#9fdc84"/><rect width="1440" height="150" fill="#c9efff"/><path d="M0 150 Q360 110 720 146 T1440 138 V170 H0Z" fill="#8bcf6b"/>
    ${[[120, 120], [360, 132], [980, 126], [1220, 118]].map(([x, y], k) => `<g transform="translate(${x} ${y})"><path d="M0 0 V36" stroke="#3d8a2a" stroke-width="4"/>${[0, 72, 144, 216, 288].map(a => `<ellipse cx="0" cy="-11" rx="7" ry="11" transform="rotate(${a})" fill="${['#ff8fb1', '#ffd34d', '#b9a7ff', '#ff7a45'][k]}"/>`).join('')}<circle r="6" fill="#fff3b0"/></g>`).join('')}
    <rect y="170" width="1440" height="246" fill="#a5774a"/>${L.map(y => `<rect y="${y - 24}" width="1440" height="48" fill="#b98a5a"/>`).join('')}
    ${Array.from({length: 30}, (_, k) => `<circle cx="${(k * 173) % 1440}" cy="${180 + (k * 97) % 230}" r="${2 + k % 3}" fill="#8a5f38"/>`).join('')}
    <g transform="translate(1320 172)"><rect width="10" height="244" fill="#fff"/></g>${L.map(y => `<g transform="translate(1370 ${y})"><path d="M-18 6 Q-22 -16 0 -20 Q22 -16 18 6 Q0 14 -18 6Z" fill="#7dc36b" stroke="#3d8a2a" stroke-width="2"/><path d="M0 -18 V8" stroke="#3d8a2a" stroke-width="2"/></g>`).join('')}
    <g transform="translate(60 380)"><path d="M0 0 h26 v-14 a13 13 0 0 0 -26 0z" fill="#e5383b"/><circle cx="8" cy="-16" r="3" fill="#fff"/><circle cx="18" cy="-12" r="3" fill="#fff"/><rect x="9" y="0" width="8" height="12" fill="#f4ecd8"/></g>`,
  horse: (L, len) => `<rect width="1440" height="420" fill="#4f9c3a"/><rect width="1440" height="140" fill="#a9dcff"/>
    <path d="M0 60 H1440 V140 H0Z" fill="#e9e2d0"/><path d="M0 60 L60 30 H1380 L1440 60Z" fill="#b3362f"/>${Array.from({length: 36}, (_, k) => `<circle cx="${20 + k * 40}" cy="${92 + (k % 3) * 12}" r="8" fill="${['#ff7a45', '#2f7de1', '#ffd34d', '#e5383b', '#7dc36b', '#fff'][k % 6]}"/>`).join('')}
    <rect y="140" width="1440" height="12" fill="#fff"/><g stroke="#fff" stroke-width="5">${Array.from({length: 37}, (_, k) => `<path d="M${k * 40} 140 v20"/>`).join('')}</g>
    <rect y="160" width="1440" height="252" fill="#5fae47"/>${L.slice(1).map((y, k) => `<path d="M0 ${(L[k] + y) / 2} H1440" stroke="#fff" stroke-width="2" opacity=".5"/>`).join('')}
    <rect y="408" width="1440" height="12" fill="#fff"/>
    ${rcHurdles(len).map(x => L.map(y => `<g transform="translate(${x} ${y + 6})"><rect x="-4" y="-28" width="8" height="30" fill="#fff"/><rect x="-10" y="-30" width="20" height="7" fill="#e5383b"/><rect x="-10" y="-18" width="20" height="5" fill="#fff" stroke="#e5383b"/></g>`).join('')).join('')}
    <path d="M1310 160 V408" stroke="#fff" stroke-width="8"/><path d="M1318 160 V408" stroke="#e5383b" stroke-width="8"/><path d="M190 160 V408" stroke="#fff" stroke-width="4" opacity=".7"/>`,
  train: (L) => `<rect width="1440" height="420" fill="#a8d8ff"/><path d="M0 170 L180 70 L330 150 L520 40 L720 160 L900 70 L1080 150 L1260 60 L1440 150 V180 H0Z" fill="#8ea6c2"/><path d="M500 50 L520 40 L545 56 Z M1240 70 L1260 60 L1282 74Z" fill="#fff"/>
    <rect y="170" width="1440" height="250" fill="#9ccf6e"/>${L.map(y => `<rect y="${y + 8}" width="1440" height="10" fill="#b0a08a"/>${Array.from({length: 49}, (_, k) => `<rect x="${k * 30}" y="${y + 6}" width="14" height="14" fill="#7a5a3a"/>`).join('')}<path d="M0 ${y + 9} H1440 M0 ${y + 17} H1440" stroke="#5b616b" stroke-width="3"/>`).join('')}
    <g transform="translate(1300 150)"><rect x="0" y="0" width="120" height="70" fill="#e9d8b6" stroke="#8a6a3a" stroke-width="3"/><path d="M-10 0 L60 -36 L130 0Z" fill="#b3362f"/><rect x="20" y="16" width="24" height="22" fill="#9fd6ff"/><rect x="74" y="16" width="24" height="22" fill="#9fd6ff"/><text x="60" y="62" text-anchor="middle" font-size="12" font-weight="800" fill="#5a3e26" font-family="Lexend, sans-serif">STATION</text></g>`,
  balloon: () => `<defs><linearGradient id="rcSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5ab0f0"/><stop offset="1" stop-color="#cdeeff"/></linearGradient></defs><rect width="1440" height="560" fill="url(#rcSky)"/>
    ${[[140, 380], [1250, 300], [260, 180], [1150, 460]].map(([x, y]) => `<g fill="#fff" opacity=".9"><ellipse cx="${x}" cy="${y}" rx="80" ry="22"/><ellipse cx="${x + 40}" cy="${y - 14}" rx="46" ry="20"/></g>`).join('')}
    <g fill="#fff"><ellipse cx="560" cy="86" rx="150" ry="30"/><ellipse cx="720" cy="70" rx="170" ry="36"/><ellipse cx="880" cy="86" rx="150" ry="30"/></g><text x="720" y="82" text-anchor="middle" font-family="'Baloo 2', sans-serif" font-weight="800" font-size="28" fill="#2f7de1">CLOUD NINE</text>
    <path d="M0 520 Q240 470 480 510 T960 500 T1440 498 V560 H0Z" fill="#7dc36b"/><path d="M0 540 Q360 510 720 536 T1440 530 V560 H0Z" fill="#5aad3c"/>`,
  swim: (L) => `<rect width="1440" height="420" fill="#e9eef3"/><rect width="1440" height="420" fill="url(#rcTiles)"/><defs><pattern id="rcTiles" width="30" height="30" patternUnits="userSpaceOnUse"><rect width="30" height="30" fill="#f1f5f9"/><path d="M30 0 V30 H0" stroke="#d6dee8" stroke-width="2" fill="none"/></pattern><linearGradient id="rcWater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3fb3e8"/><stop offset="1" stop-color="#1f8fd0"/></linearGradient></defs>
    <rect x="80" y="150" width="1280" height="262" fill="url(#rcWater)" stroke="#bcd0e0" stroke-width="6"/>
    ${L.map(y => `<path d="M80 ${y} H1360" stroke="#155e8c" stroke-width="5" opacity=".45"/>`).join('')}
    ${L.slice(1).map((y, k) => { const m = (L[k] + y) / 2; return Array.from({length: 64}, (_, j) => `<circle cx="${90 + j * 20}" cy="${m}" r="5" fill="${j < 5 || j > 58 ? '#e5383b' : j % 2 ? '#fff' : '#2f7de1'}"/>`).join(''); }).join('')}
    <g stroke="#fff" stroke-width="2" opacity=".35" fill="none">${Array.from({length: 10}, (_, k) => `<path d="M${120 + k * 130} ${180 + (k % 3) * 70} q20 -8 40 0"/>`).join('')}</g>
    <g font-family="Orbitron, monospace" font-weight="800" font-size="20" fill="#1f5a86">${L.map((y, k) => `<text x="40" y="${y + 7}" text-anchor="middle">${k + 1}</text><text x="1400" y="${y + 7}" text-anchor="middle">${k + 1}</text>`).join('')}</g>
    <rect x="80" y="60" width="1280" height="56" rx="8" fill="#123a5c"/><text x="720" y="97" text-anchor="middle" font-family="Orbitron, monospace" font-weight="800" font-size="24" fill="#ffd34d" id="rcLapBoard">RELAY</text>`,
  ski: () => `<rect width="1440" height="560" fill="#f3f8fc"/><g fill="#dfeaf3">${Array.from({length: 14}, (_, k) => `<ellipse cx="${(k * 251) % 1440}" cy="${(k * 137) % 560}" rx="70" ry="12"/>`).join('')}</g>
    ${[[110, 80], [210, 230], [90, 380], [1330, 120], [1240, 300], [1350, 460], [200, 500], [1250, 520]].map(([x, y]) => `<g transform="translate(${x} ${y})"><rect x="-4" y="20" width="8" height="14" fill="#6b4a2a"/><path d="M0 -36 L22 4 H-22Z M0 -18 L28 24 H-28Z" fill="#2f6b45"/><path d="M0 -36 L10 -18 H-10Z" fill="#fff"/></g>`).join('')}
    <rect x="330" y="20" width="780" height="40" rx="6" fill="#e5383b"/><text x="720" y="48" text-anchor="middle" font-family="'Big Shoulders Display', sans-serif" font-weight="800" font-size="26" fill="#fff" letter-spacing="3">START</text>
    <rect x="330" y="508" width="780" height="40" rx="6" fill="#2f7de1"/><text x="720" y="536" text-anchor="middle" font-family="'Big Shoulders Display', sans-serif" font-weight="800" font-size="26" fill="#fff" letter-spacing="3">FINISH</text>`,
  plane: () => `<defs><linearGradient id="rcDusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffc58f"/><stop offset=".6" stop-color="#ffe7c7"/><stop offset="1" stop-color="#fff6e6"/></linearGradient></defs><rect width="1440" height="420" fill="url(#rcDusk)"/>
    <g fill="#fff" opacity=".8"><ellipse cx="300" cy="70" rx="90" ry="18"/><ellipse cx="1000" cy="110" rx="110" ry="20"/></g>
    <g fill="#c8b6d8">${Array.from({length: 24}, (_, k) => `<rect x="${k * 60}" y="${330 - ((k * 37) % 70)}" width="52" height="${90 + ((k * 37) % 70)}"/>`).join('')}</g>
    <g fill="#a993c0">${Array.from({length: 18}, (_, k) => `<rect x="${k * 80 + 20}" y="${360 - ((k * 53) % 50)}" width="64" height="${60 + ((k * 53) % 50)}"/>`).join('')}</g>
    <g fill="#ffe9a8" opacity=".8">${Array.from({length: 50}, (_, k) => `<rect x="${(k * 131) % 1440}" y="${300 + (k * 41) % 100}" width="6" height="8"/>`).join('')}</g>
    <rect y="404" width="1440" height="16" fill="#8a7aa0"/><g font-family="Caveat, cursive" font-size="20" fill="#7a5a8a">${[1, 2, 3, 4, 5, 6].map(k => `<text x="${k * 220}" y="400">${k * 20} m</text>`).join('')}</g>`,
  turtle: (L) => `<rect width="1440" height="420" fill="#bfe8a0"/><rect width="1440" height="150" fill="#ffeccf"/><circle cx="1200" cy="80" r="44" fill="#ffd34d"/>
    ${[[100, 150], [320, 140], [560, 152], [880, 146], [1100, 150], [1340, 144]].map(([x, y]) => `<g transform="translate(${x} ${y})"><rect x="-6" y="-10" width="12" height="30" fill="#7a5a3a"/><circle cy="-30" r="34" fill="#5aad3c"/><circle cx="-18" cy="-14" r="20" fill="#4f9c3a"/><circle cx="18" cy="-16" r="22" fill="#62b84a"/></g>`).join('')}
    <path d="M0 200 Q720 170 1440 200 V400 Q720 370 0 400Z" fill="#d9b98a"/>${L.map(y => `<path d="M0 ${y + 18} Q720 ${y + 8} 1440 ${y + 18}" stroke="#c4a070" stroke-width="3" fill="none" stroke-dasharray="14 16"/>`).join('')}
    <g transform="translate(1310 190)"><rect x="-4" width="8" height="200" fill="#7a5a3a"/><rect x="64" width="8" height="200" fill="#7a5a3a"/><path d="M0 40 Q34 54 68 40" stroke="#e5383b" stroke-width="6" fill="none"/></g>
    <g font-family="Fraunces, serif" font-style="italic" font-size="22" fill="#7a5a3a"><text x="40" y="420">Slow and steady…</text></g>`,
};
function rcHurdles(len){ const out = []; for (let k = 4; k < len; k += 4) out.push(200 + (1240 - 200) * k / len - 20); return out; }

/* ---- the races ---- */
const RC = {
  'kart-race': {sp: 'kart', axis: 'x', wind: 12, back: '← Pit lane', unit: 'laps', streak: null,
    board: 'Pit board', tip: 'Answer fast to floor it (under 5 seconds counts double). A wrong answer spins you out for 2 seconds.',
    step: (p, ok, t) => ok ? (t < 5 ? {d: 2, note: 'Floored it!'} : {d: 1}) : {d: 0, lock: 2000, note: 'Spun out!'}},
  'rocket-race': {sp: 'rocket', axis: 'up', wind: 20, back: '← Abort mission', board: 'Mission control', streakName: 'afterburner', boost: true,
    tip: 'Each right answer adds fuel. Three in a row fires the afterburner for an extra boost.'},
  'snail-race': {sp: 'snail', axis: 'x', wind: 0, slow: 1.6, back: '← Back to the garden', board: 'Garden sign', streak: null,
    tip: 'No timer. Take your time: every right answer is one slow, steady slide.'},
  'horse-derby': {sp: 'horse', axis: 'x', wind: 18, back: '← Leave the stands', board: 'Race card', streak: null,
    tip: 'Each right answer gallops you ahead. Hurdles need two right in a row to clear.',
    step: (p, ok, t, len) => { if (!ok) return {d: 0}; const next = p.pos + 1; if (next % 4 === 0 && next < len && p.streak < 2) return {d: 0, note: 'Refused the hurdle! Get two in a row to jump it.'}; return {d: 1, note: next % 4 === 0 && next < len ? 'Cleared the hurdle!' : ''}; }},
  'train-race': {sp: 'train', axis: 'x', wind: 20, back: '← Leave the station', board: 'Departures', streak: null,
    tip: 'Every right answer hooks another car onto your train and pulls it forward. First to the station wins.'},
  'balloon-race': {sp: 'balloon', axis: 'up', wind: 18, back: '← Land the balloon', board: 'Flight log', streak: null,
    tip: 'Right answers fire the burner and lift you higher. Wrong ones let a little air out.',
    step: (p, ok) => ok ? {d: 1} : {d: p.pos > 0 ? -1 : 0, note: p.pos > 0 ? 'Lost some air.' : ''}},
  'swim-relay': {sp: 'swim', axis: 'x', wind: 18, back: '← Out of the pool', board: 'Scoreboard', streak: null, lapLen: 5,
    tip: 'Five right answers is one lap. First swimmer to finish four laps wins.'},
  'ski-slalom': {sp: 'ski', axis: 'down', wind: 15, back: '← Back to the lodge', board: 'Gate card', streak: null,
    tip: 'Each right answer takes you through a gate. Miss one and you go the long way round (3 seconds).',
    step: (p, ok) => ok ? {d: 1} : {d: 0, lock: 3000, note: 'Missed the gate! The long way round…'}},
  'paper-planes': {sp: 'plane', axis: 'flight', wind: 15, back: '← Pick up your plane', board: 'Flight notes', streak: null,
    tip: 'Right answers catch an updraft, wrong ones send you down, and every plane sinks a little as it flies. Longest flight wins.'},
  'turtle-vs-hare': {sp: 'turtle', axis: 'x', wind: 20, back: '← Close the book', board: 'Storybook', bots: 1, streakName: 'nap',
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
        <svg class="rc-scene ${C.axis}" viewBox="0 0 ${VB[0]} ${VB[1]}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${RC_SCENE[C.sp](lanes(), r.len)}<g id="rcRacers">${r.ps.map((p, i) => `<g class="rc-r" data-r="${i}"><g class="rc-in">${sprite(p, i)}</g></g>`).join('')}</g><g id="rcFx"></g></svg>
        <div class="rc-hud"><button class="rc-back" data-gx="leave">${C.back}</button><span class="g-bar-sp"></span><div class="rc-score"><b id="rcRight">0/0</b><small>right</small></div><div class="rc-place" id="rcPlace">1st</div></div>
        <div class="rc-tags ${C.axis}">${r.ps.map((p, i) => `<span class="rc-tag${p.me ? ' me' : ''}" style="--c:${two ? (p.me ? '#3d8a2a' : '#8a8f99') : RC_COLS[i]};${tagPos(i)}">${p.me ? 'You' : `<button data-bot="${p.w}">${esc(p.name)}</button>`}</span>`).join('')}</div>
      </div>
      <div class="rc-main"><div class="rc-board"><div class="rc-bh"><span id="rcTag"></span><span class="rc-timer" id="rcTimer"></span></div><p id="rcQ"></p></div>
        <div class="rc-ans" id="rcAns"></div>
        <div class="rc-foot"><div class="rc-meter" id="rcMeter"></div><div class="rc-feed" id="rcFeed">${C.tip}</div></div></div>`;
    r.ps.forEach(p => { if (!p.me) gmLater(() => botTurn(p), gmBotDelay(p) * (C.slow || 1) + 700); });
    ask(); draw();
    gmEvery(tick, 250);
    if (flight) gmEvery(fly, 100);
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
    if (r.locked || !C.wind){ if (!C.wind) ST.querySelector('#rcTimer').textContent = 'No timer'; return; }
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
    else if (ok && C.boost && p.streak % 3 === 2){ res = {d: 2, note: C.streakName === 'afterburner' ? 'Afterburner!' : ''}; }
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
    if (t >= r.len || r.ps.every(p => p.alt <= 0)) { finish(); return; }
    draw();
  }
  const order = () => R0.ps.slice().sort(flight ? (a, b) => b.dist - a.dist : (a, b) => (a.fin && b.fin ? a.fin - b.fin : a.fin ? -1 : b.fin ? 1 : b.pos - a.pos || (a.me ? -1 : b.me ? 1 : 0)));
  const place = () => order().indexOf(me()) + 1;
  function draw(){
    const r = R0, now = Date.now();
    r.ps.forEach((p, i) => {
      const g = ST.querySelector(`.rc-r[data-r="${i}"]`); if (!g) return;
      let x, y, flip = false;
      if (flight){ const span = Math.max(30, ...r.ps.map(q => q.dist)); x = 120 + 1180 * p.dist / span; y = 380 - p.alt * 36; }
      else [x, y, flip] = spot(p, r.len);
      g.style.transform = `translate(${x}px, ${y}px)`;
      g.firstElementChild.style.transform = flip ? 'scaleX(-1)' : '';
      g.classList.toggle('lock', !!(p.lock && now < p.lock)); g.classList.toggle('nap', !!(p.nap && now < p.nap)); g.classList.toggle('down', flight && p.alt <= 0);
      if (C.sp === 'train'){ const n = Math.min(14, p.pos), have = g.querySelectorAll('.rc-car').length; if (have !== n) g.firstElementChild.innerHTML = rcEngine(RC_COLS[i]) + Array.from({length: n}, (_, k) => `<g class="rc-car">${rcTrainCar(RC_COLS[i], k)}</g>`).join(''); }
    });
    ST.querySelector('#rcRight').textContent = `${r.right}/${r.log.length}`;
    ST.querySelector('#rcPlace').textContent = two ? (place() === 1 ? 'Ahead' : 'Behind') : `${gmOrd(place())} place`;
    const m = me(), meter = ST.querySelector('#rcMeter');
    if (flight) meter.innerHTML = `<span>Height</span><span class="rc-bars">${Array.from({length: 9}, (_, k) => `<i class="${k < m.alt ? 'on' : ''}"></i>`).join('')}</span><span>${m.dist.toFixed(0)} m</span>`;
    else if (id === 'swim-relay') meter.innerHTML = `<span>Lap ${Math.min(r.len / C.lapLen, Math.floor(m.pos / C.lapLen) + 1)} of ${r.len / C.lapLen}</span><span class="rc-bars">${Array.from({length: C.lapLen}, (_, k) => `<i class="${k < m.pos % C.lapLen || m.fin ? 'on' : ''}"></i>`).join('')}</span>`;
    else if (C.streakName) meter.innerHTML = `<span class="rc-bars">${[0, 1, 2].map(k => `<i class="${k < m.streak % 3 ? 'on' : ''}"></i>`).join('')}</span><span>${C.streakName === 'nap' ? (r.ps.find(x => !x.me).nap > now ? 'The hare is asleep! Zzz' : `${3 - m.streak % 3} more right in a row and the hare naps`) : `${3 - m.streak % 3} more for the afterburner`}</span>`;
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
