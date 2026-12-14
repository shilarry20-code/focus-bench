/* ---------- Monster battle: the drawings for every line ----------
   Every form of every line, as drawn on the monster designs page, plus the six legendaries. Each one faces left.
   MB_FIT holds each drawing's extent [x0, y0, x1, y1] so it can be centred, scaled and stood on the ground (see mbArt). */
const MB_FIT = {"Verdaurel":[-132,-166,91,85],"Isletorr":[-147,-183,119,87],"Geodrake":[-132,-156,177,83],"Solarix":[-154,-132,153,89],"Eclipsar":[-121,-112,142,86],"Voltarra":[-161,-145,107,98],"Flitbat":[-70,-48,69,37],"Duskwing":[-110,-92,109,55],"Eclipteryx":[-180,-148,179,90],"Sheetle":[-49,-43,48,52],"Shroudle":[-65,-116,60,59],"Wraithar":[-103,-150,100,89],"Hootlet":[-39,-32,38,61],"Nightstrix":[-67,-112,66,68],"Silkit":[-63,-20,66,63],"Nightweaver":[-95,-58,90,74],"Mimichest":[-70,-73,56,63],"Whalet":[-42,-39,76,52],"Spoutale":[-60,-70,109,72],"Behemaw":[-85,-101,156,96],"Tidecolt":[-49,-54,34,58],"Seasquire":[-70,-99,50,92],"Tidecharger":[-120,-117,77,110],"Otterpop":[-27,-40,55,54],"Torrentter":[-79,-47,111,89],"Driftjelly":[-34,-42,33,56],"Lumijelly":[-54,-68,53,96],"Inklet":[-39,-46,38,42],"Octomancer":[-94,-115,89,69],"Dripple":[-32,-48,31,43],"Raylet":[-54,-18,53,41],"Skyray":[-104,-46,103,70],"Stratomanta":[-139,-62,138,93],"Foldling":[-34,-48,39,43],"Paperkite":[-66,-64,73,64],"Origrane":[-92,-154,123,95],"Whirlseed":[-32,-58,85,33],"Helicopteryx":[-72,-88,93,69],"Tumblit":[-36,-26,35,45],"Dustdevil":[-74,-96,73,83],"Chimelet":[-36,-52,35,51],"Joltbun":[-40,-66,46,52],"Jolthare":[-58,-90,66,74],"Thunderjack":[-64,-134,95,90],"Coilet":[-39,-43,76,51],"Voltcoil":[-47,-86,110,75],"Teslasp":[-73,-102,137,93],"Zapeel":[-55,-21,85,32],"Ampereel":[-98,-48,127,63],"Bulbuzz":[-42,-46,58,48],"Filamoth":[-104,-84,107,80],"Ozonie":[-50,-46,49,73],"Budbug":[-54,-43,49,55],"Twigwing":[-66,-77,83,71],"Mantiblade":[-116,-113,139,90],"Snapling":[-34,-39,29,59],"Snapjaw":[-53,-73,58,79],"Snaptrap":[-109,-144,82,99],"Shroomlet":[-46,-54,45,54],"Fungaloo":[-86,-104,85,105],"Padlet":[-40,-33,73,45],"Lilytoad":[-68,-69,75,64],"Cottonkid":[-57,-37,54,63],"Fluffloom":[-92,-68,91,101],"Acornutt":[-50,-75,49,57],"Chillick":[-54,-52,52,58],"Floepen":[-72,-82,69,75],"Emperice":[-82,-154,83,90],"Tuskub":[-58,-23,69,57],"Floetusk":[-78,-42,95,69],"Glacitusk":[-103,-100,125,93],"Flurrby":[-57,-53,56,57],"Yetitan":[-111,-131,105,92],"Hoarlarva":[-60,-42,70,45],"Rimemoth":[-104,-79,109,57],"Flakelet":[-60,-70,59,61],"Clodlet":[-73,-39,61,72],"Cobbleram":[-83,-57,84,75],"Granitaur":[-107,-139,97,90],"Mosshell":[-76,-72,64,55],"Rampartle":[-98,-98,92,63],"Citadortle":[-130,-174,117,75],"Barnaclaw":[-86,-42,62,63],"Reefcrusher":[-142,-82,122,86],"Fossilid":[-66,-40,53,61],"Ammonarch":[-109,-106,101,90],"Cairnling":[-59,-59,58,61],"Cindle":[-49,-92,48,62],"Wickling":[-70,-134,84,79],"Waxwarden":[-108,-186,95,81],"Scorplet":[-90,-96,78,59],"Cindertail":[-116,-130,90,64],"Scorchion":[-148,-166,120,79],"Cinderdig":[-81,-50,61,65],"Magmole":[-119,-110,88,83],"Flitfly":[-56,-84,69,41],"Pyrefly":[-90,-134,161,67],"Sootsprite":[-55,-82,67,57],"Pebblit":[-71,-86,72,65],"Cragling":[-87,-98,81,74],"Bouldron":[-136,-132,131,89],"Frostkit":[-80,-72,86,61],"Glacilynx":[-110,-102,107,77],"Zaphog":[-65,-52,63,57],"Thunderhog":[-99,-92,99,82],"Puffwing":[-62,-61,73,62],"Gustling":[-70,-90,83,67],"Galehawk":[-100,-136,135,105],"Shadekit":[-65,-74,76,61],"Umbracat":[-101,-98,136,75],"Emberpup":[-74,-64,89,61],"Blazehound":[-117,-96,133,73],"Infernolf":[-134,-138,165,83],"Sproutle":[-50,-76,49,59],"Thornbloom":[-98,-80,97,76],"Elderoak":[-117,-144,118,83],"Splashlotl":[-92,-60,89,59],"Waverlotl":[-109,-79,107,69],"Tidewyrm":[-118,-128,149,89]};
(() => {
// the first drawings of the three starter lines, kept before any of them are replaced
const keep = {ember: MB_ART.ember.slice(), sprout: MB_ART.sprout.slice(), splash: MB_ART.splash.slice()};
// ---- batch 1: the starters' new forms ----
const ART_NEW = {
  infernolf: () => {
    const mane = (s, c, k) => [[-70, 1.5], [-40, 1.8], [-10, 1.95], [22, 1.85], [52, 1.6], [82, 1.3]].map(([a, sz]) => `<g transform="rotate(${a} -40 -34)">${mbFl(-40, -34 - 22 * k, sz * k, c)}</g>`).join('');
    return `${mbSil(mbR(-16, 24, 20, 56, '#5e170c'), mbR(66, 22, 20, 58, '#5e170c'),
      mbTube(74, 0, 112, -6, 128, -44, 17, 13, '#8e2614'), mbFl(128, -34, 2.1, '#ff7a1c'), mane('', '#ff7a1c', 1))}
    ${mbFl(128, -38, 1.1, '#ffd34d')}${mane('', '#ffb02e', .62)}
    ${mbSil(mbE(18, 12, 70, 36, '#8e2614'), mbP('M-40 -50 L4 -24 L-14 34 L-74 -6Z', '#8e2614'), mbR(-34, 22, 22, 58, '#8e2614'), mbR(48, 24, 22, 56, '#8e2614'),
      mbP('M-82 -56 L-80 -98 L-60 -62Z', '#8e2614'), mbP('M-58 -64 L-44 -100 L-44 -54Z', '#8e2614'),
      mbE(-66, -40, 34, 28, '#8e2614'), mbP('M-84 -50 L-128 -38 Q-134 -22 -120 -16 L-78 -16Z', '#8e2614'))}
    <path d="M-77 -64 L-76 -88 L-65 -66Z M-54 -64 L-46 -90 L-48 -58Z" fill="#ff7a1c"/>
    <path d="M-18 40 Q22 54 62 42 Q26 32 -10 30Z" fill="#5e170c"/>
    <path d="M4 -14 Q12 -2 8 10 Q6 20 18 28 M38 -18 Q34 -4 42 6 Q50 14 46 26 M66 -6 Q74 4 70 14" stroke="#ff9a2e" stroke-width="7" fill="none" stroke-linecap="round" opacity=".45"/>
    <path d="M4 -14 Q12 -2 8 10 Q6 20 18 28 M38 -18 Q34 -4 42 6 Q50 14 46 26 M66 -6 Q74 4 70 14" stroke="#ffd34d" stroke-width="3" fill="none" stroke-linecap="round"/>
    ${mbE(-126, -30, 6.5, 5.5, MB_OL)}<path d="M-124 -19 Q-104 -15 -82 -19" stroke="${MB_OL}" stroke-width="3" fill="none"/><path d="M-114 -18 l3 8 l3 -8 M-98 -17 l3 8 l3 -8" fill="#fff" stroke="${MB_OL}" stroke-width="1.6"/>
    ${mbEye(-74, -44, 8.5, '#ffe066')}<path d="M-90 -57 L-60 -52" stroke="${MB_OL}" stroke-width="5" stroke-linecap="round"/>`; },
  elderoak: () => `${mbSil(mbTube(-36, -14, -78, -26, -96, 10, 11, 7, '#6b4a2e'), mbTube(36, -14, 78, -28, 98, 4, 11, 7, '#6b4a2e'),
      `<circle cx="-98" cy="18" r="15" fill="#4e9a3a"/>`, `<circle cx="100" cy="12" r="15" fill="#4e9a3a"/>`,
      mbP('M-40 40 Q-62 68 -80 80 L-34 80 Q-26 62 -20 46Z', '#5a3c22'), mbP('M40 40 Q62 68 80 80 L34 80 Q26 62 20 46Z', '#5a3c22'))}
    ${mbSil(mbP('M-44 50 Q-54 -10 -38 -62 L38 -62 Q54 -10 44 50 Q0 62 -44 50Z', '#7a5434'),
      mbP('M-30 46 Q-40 66 -50 80 L-12 80 Q-8 64 -4 50Z', '#7a5434'), mbP('M6 50 Q12 66 18 80 L52 80 Q40 64 30 46Z', '#7a5434'),
      ...[[-48, -80, 30], [-16, -106, 34], [22, -106, 33], [52, -80, 29], [2, -74, 34], [-34, -60, 20], [36, -60, 20]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#5aa846"/>`))}
    ${[[-52, -90, 12], [-18, -116, 13], [20, -118, 12], [50, -92, 11], [0, -88, 12]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#7fd35a"/>`).join('')}
    ${[[-40, -100], [-4, -124], [34, -112], [56, -78], [-60, -70], [12, -84]].map(([x, y]) => `<g transform="translate(${x} ${y})">${[0, 72, 144, 216, 288].map(a => `<circle cx="${(Math.cos(a * Math.PI / 180) * 5).toFixed(1)}" cy="${(Math.sin(a * Math.PI / 180) * 5).toFixed(1)}" r="4.2" fill="#ff8fbd"/>`).join('')}<circle r="3" fill="#ffd34d" stroke="${MB_OL}" stroke-width="1.2"/></g>`).join('')}
    <path d="M-30 -36 q-6 22 2 44 M28 -30 q8 22 -2 46 M-4 26 q4 12 0 22 M-36 30 q2 8 -2 14" stroke="#5a3c22" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M-36 -48 Q-26 -40 -14 -46 Q-20 -54 -36 -48Z M18 -46 Q30 -40 38 -48 Q28 -54 18 -46Z" fill="#6cc84a"/>
    <circle cx="26" cy="22" r="7" fill="#5a3c22"/><circle cx="26" cy="22" r="3.5" fill="#3e2816"/>
    ${mbEye(-15, -20, 8.5)}${mbEye(15, -20, 8.5)}<path d="M-30 -34 L-6 -31 M6 -31 L30 -34" stroke="${MB_OL}" stroke-width="4.5" stroke-linecap="round"/>
    <path d="M-9 0 Q0 7 9 0" stroke="${MB_OL}" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  waverlotl: () => `${mbSil(mbR(-14, 34, 14, 32, '#2f86d0'), mbR(34, 32, 14, 34, '#2f86d0'),
      mbP('M36 6 Q74 -4 104 -36 Q104 8 70 34 Q52 42 34 36Z', '#3f9ae0'), mbP('M16 8 Q30 -38 66 -16 Q72 -4 64 10Z', '#8ad0fa'), mbP('M-46 -28 Q-40 -60 -12 -54 Q-26 -46 -20 -30Z', '#8ad0fa'),
      ...[[-50, -22, -78, -62], [-58, -12, -98, -36], [-60, -2, -100, -4], [-8, -26, 4, -70], [-2, -20, 22, -62], [2, -12, 32, -44]].map(([x, y, x2, y2]) => mbTube(x, y, (x + x2) / 2, (y + y2) / 2 - 4, x2, y2, 6.5, 5, '#ff8fb8', 12)))}
    ${mbSil(mbE(8, 22, 48, 26, '#3f9ae0'), mbR(-28, 34, 15, 32, '#3f9ae0'), mbR(18, 34, 15, 32, '#3f9ae0'), mbE(-30, -8, 38, 29, '#3f9ae0'))}
    <path d="M58 28 Q86 10 100 -28 Q98 8 66 34Z" fill="#8ad0fa"/>
    ${mbE(4, 33, 26, 10, '#c8ecff')}${[[26, 10], [40, 20], [-4, 8]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.5" fill="#8ad0fa"/>`).join('')}
    ${mbEye(-44, -14, 7)}${mbEye(-17, -15, 7)}<path d="M-44 4 Q-30 14 -17 4" stroke="${MB_OL}" stroke-width="2.8" fill="none" stroke-linecap="round"/>${mbBlush(-56, -2)}${mbBlush(-5, -3)}`,
};

// ---- batch 2: the old lines, redrawn ----
// Redraws of the five old two-stage lines, to the batch 1 standard. Every monster faces left.
const star4 = (x, y, r, f, o) => `<path d="M${x} ${y - r} L${x + r * .28} ${y - r * .28} L${x + r} ${y} L${x + r * .28} ${y + r * .28} L${x} ${y + r} L${x - r * .28} ${y + r * .28} L${x - r} ${y} L${x - r * .28} ${y - r * .28}Z" fill="${f}"${o ? ` opacity="${o}"` : ''}/>`;
const flake = (x, y, r, c, w) => `<g transform="translate(${x} ${y})" stroke="${c}" stroke-width="${w || 2.5}" stroke-linecap="round"><path d="M0 ${-r} V${r} M${-r * .87} ${-r / 2} L${r * .87} ${r / 2} M${r * .87} ${-r / 2} L${-r * .87} ${r / 2}"/></g>`;
const mouth = (x, y, w, sw) => `<path d="M${x - w} ${y} Q${x} ${y + w * .8} ${x + w} ${y}" stroke="${MB_OL}" stroke-width="${sw || 2.6}" fill="none" stroke-linecap="round"/>`;
const brow = (x1, y1, x2, y2, sw) => `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="${MB_OL}" stroke-width="${sw || 4}" stroke-linecap="round"/>`;
const fangs = (pts, sw) => `<path d="${pts.map(([x, y]) => `M${x} ${y} l3 7 l3 -7`).join(' ')}" fill="#fff" stroke="${MB_OL}" stroke-width="${sw || 1.5}"/>`;
const OLD = {
  // Pebblit: a round pebble with a moss cap and a tiny sprout, stubby feet and pebble hands
  pebblit: () => `${mbSil(mbE(-20, 52, 16, 10, '#7d6d5b'), mbE(22, 52, 16, 10, '#7d6d5b'), mbTube(6, -48, 10, -64, 20, -74, 3.5, 2.5, '#4e9a3a', 8), mbP('M20 -74 Q34 -90 42 -74 Q32 -66 20 -74Z', '#94e06e'))}
    ${mbSil(mbP('M-48 22 Q-54 -16 -34 -36 Q-10 -52 18 -48 Q46 -40 52 -8 Q58 26 34 46 Q0 58 -30 48 Q-46 40 -48 22Z', '#a8977f'),
      `<circle cx="-56" cy="18" r="11" fill="#a8977f"/>`, `<circle cx="58" cy="16" r="11" fill="#a8977f"/>`,
      mbP('M-32 -36 Q-30 -56 -8 -54 Q8 -64 24 -50 Q38 -48 36 -36 Q4 -28 -32 -36Z', '#6fbf4f'))}
    <path d="M-30 -36 Q-10 -46 18 -44 L10 -26 Q-12 -30 -26 -20Z" fill="#c2b39a"/><path d="M44 -26 Q58 8 40 40 Q30 18 32 -6Z" fill="#8f7f69"/>
    <path d="M-24 -44 Q-6 -50 12 -46" stroke="#94e06e" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M-60 14 Q-56 10 -52 14 M54 12 Q58 8 62 12" stroke="#c2b39a" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    <path d="M26 8 L36 20 L31 32 M-38 30 L-30 38" stroke="#6b5c4a" stroke-width="3" fill="none" stroke-linecap="round"/>
    ${[[-6, 34], [8, 40], [20, 30]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="#8f7f69"/>`).join('')}
    ${mbEye(-22, -8, 8)}${mbEye(6, -10, 7.5)}${mouth(-8, 12, 7)}${mbBlush(-34, 6)}${mbBlush(18, 4)}`,
  // Bouldron: a boulder giant. Hunched rock body, a heavy brow, huge fists resting on the ground, amber crystals on its back, moss on its shoulders
  bouldron: () => `${mbSil(mbE(-34, 72, 26, 14, '#5f5243'), mbE(34, 72, 26, 14, '#5f5243'), mbR(-34, 30, 30, 44, '#6e604f'), mbR(34, 30, 30, 44, '#6e604f'),
      mbP('M8 -86 L20 -128 L32 -84Z', '#ffb547'), mbP('M34 -78 L56 -116 L60 -70Z', '#ffb547'), mbP('M-16 -84 L-8 -114 L4 -86Z', '#ffb547'), mbP('M58 -56 L86 -82 L80 -44Z', '#ffb547'),
      mbP('M70 -40 L112 -24 L116 30 L102 60 L70 58 L64 10Z', '#6e604f'), mbP('M82 62 Q84 46 104 46 Q126 46 128 64 Q128 84 104 84 Q82 84 82 62Z', '#6e604f'))}
    ${mbSil(mbP('M-78 22 L-72 -48 L-34 -90 L36 -92 L78 -50 L84 18 L56 54 L-50 56Z', '#8d7b66'),
      mbP('M-66 -30 L-108 -12 L-118 38 L-100 62 L-72 54 L-62 20Z', '#8d7b66'), mbP('M-132 66 Q-130 46 -106 46 Q-80 46 -78 66 Q-78 86 -106 86 Q-132 86 -132 66Z', '#8d7b66'),
      mbP('M-76 -54 Q-70 -76 -44 -72 Q-46 -56 -60 -46Z', '#6fbf4f'), mbP('M44 -82 Q70 -84 76 -60 Q60 -58 46 -66Z', '#6fbf4f'))}
    <path d="M14 -88 L20 -118 L26 -86Z M40 -80 L54 -106 L56 -74Z" fill="#ffe3a0"/>
    <path d="M-72 -48 L-34 -90 L-24 -52 L-52 -26Z" fill="#a8977f"/><path d="M36 -92 L78 -50 L50 -40 L26 -62Z" fill="#74644f"/><path d="M-50 56 L56 54 L44 30 L-36 32Z" fill="#7a6a56"/>
    <path d="M-108 -12 L-84 -4 L-74 -26Z" fill="#a8977f"/><path d="M-118 54 Q-112 50 -106 56 M-98 52 Q-92 50 -88 58" stroke="#5c4e3d" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M-124 60 Q-118 52 -108 52 L-112 64Z" fill="#a8977f"/>
    <path d="M6 4 L20 18 L12 36 M48 -14 L62 0 L56 14 M-56 10 L-48 22" stroke="#5c4e3d" stroke-width="3.5" fill="none" stroke-linecap="round"/>
    <path d="M-66 -40 L-8 -46 L-12 -34 L-62 -28Z" fill="#6e604f"/>
    ${mbEye(-48, -20, 8, '#ffe3a0')}${mbEye(-20, -22, 7.5, '#ffe3a0')}${brow(-62, -36, -38, -30, 5.5)}${brow(-30, -32, -6, -36, 5.5)}
    <path d="M-56 4 L-14 4 L-20 18 L-50 18Z" fill="${MB_OL}"/><path d="M-48 4 v7 M-35 4 v8 M-22 4 v7" stroke="#e9e0d4" stroke-width="3.5"/>`,
  // Frostkit: an arctic fox cub with a snowy chest ruff, frosted ear tips, a snowflake mark and an ice crystal at the end of its fluffy tail
  frostkit: () => `${mbSil(mbR(-8, 28, 14, 30, '#bfe6f6'), mbR(32, 28, 14, 30, '#bfe6f6'), mbTube(34, 16, 62, 14, 66, -20, 13, 17, '#eaf7ff'),
      mbP('M58 -30 L66 -58 L76 -32Z', '#8fd8f6'), mbP('M50 -24 L50 -46 L62 -30Z', '#8fd8f6'))}
    ${mbSil(mbE(6, 20, 38, 24, '#eaf7ff'), mbR(-20, 30, 15, 28, '#eaf7ff'), mbR(20, 30, 15, 28, '#eaf7ff'),
      mbP('M-50 -20 L-50 -64 L-30 -32Z', '#eaf7ff'), mbP('M-26 -32 L-10 -68 L-8 -24Z', '#eaf7ff'),
      `<circle cx="-30" cy="-10" r="27" fill="#eaf7ff"/>`, mbP('M-48 -18 L-76 -4 Q-66 10 -44 8Z', '#eaf7ff'),
      mbP('M-46 6 L-38 26 L-30 12 L-22 30 L-14 12 L-8 26 L-2 4Z', '#fff'))}
    <path d="M58 -30 L66 -52 L72 -32Z" fill="#c8f1ff"/>
    <path d="M-47 -34 L-48 -58 L-36 -38Z M-21 -32 L-11 -60 L-11 -28Z" fill="#9fdcf5"/><path d="M-49 -50 L-48 -62 L-43 -54Z M-14 -54 L-10 -64 L-11 -52Z" fill="#4fc3e8"/>
    ${mbE(4, 30, 20, 10, '#fff')}${mbE(-74, -5, 4.5, 3.6, MB_OL)}${flake(-31, -30, 6, '#4fc3e8')}
    ${mbEye(-42, -12, 7.5, '#f4fdff')}${mbEye(-20, -14, 7, '#f4fdff')}${mbBlush(-26, 2)}<path d="M-64 5 Q-58 9 -52 5" stroke="${MB_OL}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
  // Glacilynx: an ice lynx. Tufted ears, cheek ruffs, a row of ice crystals down its back, faint spots and a stubby tail with a crystal tip
  glacilynx: () => `${mbSil(mbR(-14, 20, 18, 52, '#a9d9ee'), mbR(58, 18, 18, 54, '#a9d9ee'), mbTube(70, -2, 86, -8, 92, -24, 12, 11, '#dff3fc'),
      mbP('M86 -28 L98 -52 L104 -24Z', '#7fd3f2'),
      mbP('M-4 -12 L4 -62 L18 -16Z', '#7fd3f2'), mbP('M16 -16 L30 -72 L40 -14Z', '#7fd3f2'), mbP('M38 -14 L52 -60 L58 -8Z', '#7fd3f2'), mbP('M56 -8 L72 -40 L74 -2Z', '#7fd3f2'))}
    ${mbSil(mbE(16, 10, 62, 32, '#dff3fc'), mbP('M-34 -40 L2 -18 L-14 30 L-64 -4Z', '#dff3fc'), mbR(-30, 18, 20, 56, '#dff3fc'), mbR(42, 20, 20, 54, '#dff3fc'),
      mbP('M-72 -50 L-70 -94 L-52 -56Z', '#dff3fc'), mbP('M-46 -56 L-32 -98 L-34 -48Z', '#dff3fc'),
      mbP('M-46 -26 L-58 4 L-44 -2 L-42 14 L-30 -4 L-20 8 L-22 -20Z', '#fff'),
      mbE(-58, -32, 31, 26, '#dff3fc'), mbP('M-74 -42 L-106 -30 Q-108 -16 -94 -12 L-70 -12Z', '#dff3fc'))}
    <path d="M4 -56 L10 -20 M29 -66 L30 -20 M51 -54 L48 -14 M70 -36 L66 -6" stroke="#c8f1ff" stroke-width="3" stroke-linecap="round"/>
    <path d="M-66 -58 L-66 -84 L-56 -60Z M-42 -58 L-34 -86 L-38 -52Z" fill="#9fdcf5"/>
    ${[[8, 0], [30, -6], [50, 4], [22, 14], [64, -4]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="5" ry="3.5" fill="#9fdcf5"/>`).join('')}
    ${mbE(14, 30, 34, 9, '#fff')}
    ${mbE(-104, -24, 5.5, 4.5, MB_OL)}<path d="M-102 -15 Q-92 -11 -80 -15" stroke="${MB_OL}" stroke-width="2.8" fill="none" stroke-linecap="round"/>${fangs([[-96, -14]])}
    ${mbEye(-64, -36, 8, '#bff0ff')}${brow(-78, -49, -52, -45)}${flake(-42, -46, 6, '#2fa6d6', 3)}`,
  // Zaphog: a round hedgehog with lightning-bolt quills tipped in blue, little spark cheeks and a bolt mark
  zaphog: () => `${mbSil(mbE(-18, 46, 12, 8, '#c99a2e'), mbE(20, 46, 12, 8, '#c99a2e'),
      ...[[-16, -26], [4, -34], [24, -30], [40, -16], [48, 4], [46, 24]].map(([x, y], k) => mbP(`M${x - 13} ${y + 18} L${x - 3} ${y - 12} L${x + 1} ${y - 1} L${x + 12} ${y - 14} L${x + 10} ${y + 22}Z`, '#ffd23f')))}
    ${[[-16, -26], [4, -34], [24, -30], [40, -16], [48, 4]].map(([x, y]) => `<path d="M${x - 3} ${y - 12} L${x - 1} ${y - 4} L${x + 5} ${y - 7} L${x + 12} ${y - 14}Z" fill="#4fb6ff"/>`).join('')}
    ${mbSil(mbP('M-44 20 Q-46 -28 4 -30 Q48 -28 50 14 Q48 46 4 46 Q-40 46 -44 20Z', '#f3b72c'), mbE(-48, 14, 12, 10, '#ffe7b0'))}
    <path d="M-46 22 Q-52 -12 -24 -20 Q-8 -22 -6 2 Q-6 30 -26 38 Q-44 36 -46 22Z" fill="#ffe7b0"/>
    <path d="M18 -8 l-8 12 l10 0 l-8 13" stroke="#fff27a" stroke-width="4.5" fill="none" stroke-linejoin="round"/><path d="M18 -8 l-8 12 l10 0 l-8 13" stroke="#2f86e0" stroke-width="1.6" fill="none" stroke-linejoin="round"/>
    ${mbE(-59, 12, 5.5, 4.5, MB_OL)}${mbEye(-36, 0, 7)}${mbEye(-17, -2, 6.5)}
    <circle cx="-30" cy="18" r="5" fill="#4fb6ff" opacity=".8"/><path d="M-34 14 l3 3 l-2 2 l4 3" stroke="#fff" stroke-width="1.5" fill="none"/>
    ${mouth(-44, 24, 5, 2.2)}`,
  // Thunderhog: a big storm hedgehog. Its quills are lightning bolts with a spark crackling between two of them; sturdy legs, a fierce face
  thunderhog: () => `${mbSil(mbR(-30, 34, 20, 36, '#b8861e'), mbR(40, 34, 20, 36, '#b8861e'), mbE(-30, 70, 18, 9, '#b8861e'), mbE(40, 70, 18, 9, '#b8861e'),
      ...[[-34, -50], [-6, -66], [24, -64], [50, -48], [70, -24], [78, 4]].map(([x, y]) => mbP(`M${x - 18} ${y + 32} L${x - 5} ${y - 22} L${x + 1} ${y - 2} L${x + 18} ${y - 18} L${x + 13} ${y + 34}Z`, '#ffe14d')))}
    ${[[-34, -50], [-6, -66], [24, -64], [50, -48], [70, -24], [78, 4]].map(([x, y]) => `<path d="M${x - 5} ${y - 22} L${x - 2} ${y - 9} L${x + 7} ${y - 11} L${x + 18} ${y - 18}Z" fill="#2f86e0"/>`).join('')}
    ${mbSil(mbP('M-74 18 Q-76 -58 10 -60 Q82 -56 82 12 Q78 58 8 58 Q-70 58 -74 18Z', '#e8a520'), mbE(-78, 12, 15, 12, '#ffe7b0'))}
    <path d="M-76 20 Q-86 -28 -42 -38 Q-14 -42 -12 -6 Q-12 38 -44 48 Q-74 46 -76 20Z" fill="#ffe7b0"/>
    <path d="M22 -26 l-13 21 l17 0 l-13 23" stroke="#fff27a" stroke-width="7" fill="none" stroke-linejoin="round"/><path d="M22 -26 l-13 21 l17 0 l-13 23" stroke="#2f86e0" stroke-width="2.4" fill="none" stroke-linejoin="round"/>
    <path d="M44 -6 l-8 13 l11 0 l-8 14" stroke="#fff27a" stroke-width="5" fill="none" stroke-linejoin="round"/>
    ${mbE(-92, 10, 7, 6, MB_OL)}${mbEye(-60, -12, 8.5, '#fff6a8')}${mbEye(-33, -14, 8, '#fff6a8')}${brow(-73, -27, -49, -22, 5)}${brow(-44, -24, -21, -29, 5)}
    <circle cx="-50" cy="12" r="6" fill="#4fb6ff" opacity=".8"/>
    <path d="M-66 30 Q-52 37 -38 30" stroke="${MB_OL}" stroke-width="3" fill="none" stroke-linecap="round"/>${fangs([[-60, 32], [-46, 32]], 1.4)}`,
  // Puffwing: a little cloud chick. A fluffy cloud body, a swirl crest, stubby wings and a wind-swirl mark
  puffwing: () => `${mbSil(mbR(-10, 38, 6, 18, '#f0a640'), mbR(10, 38, 6, 18, '#f0a640'), mbE(-12, 55, 9, 4, '#f0a640'), mbE(12, 55, 9, 4, '#f0a640'),
      mbP('M32 4 Q58 -14 70 -2 Q62 4 68 12 Q58 14 60 22 Q46 24 34 22Z', '#cfdcf6'))}
    ${mbSil(`<circle cx="0" cy="12" r="36" fill="#eef3ff"/>`, ...[[-30, -4, 14], [-22, -22, 13], [2, -28, 15], [24, -20, 13], [34, 4, 13], [28, 32, 12], [-26, 32, 12]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#eef3ff"/>`),
      `<circle cx="-6" cy="-44" r="8" fill="#eef3ff"/>`, `<circle cx="6" cy="-50" r="7" fill="#eef3ff"/>`, mbP('M-34 0 L-58 8 L-34 16Z', '#f0a640'))}
    <path d="M2 -46 q4 -6 8 -2" stroke="#a9bfe8" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    <path d="M-4 18 Q20 0 40 12 Q30 34 6 32 Q-4 28 -4 18Z" fill="#cfdcf6"/><path d="M6 22 Q20 14 32 18 M8 28 Q20 24 28 26" stroke="#a9bfe8" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <path d="M10 -14 a6 6 0 1 1 6 6 a10 10 0 1 1 -14 -10" stroke="#a9bfe8" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    <path d="M-36 8 L-54 8" stroke="#c9792a" stroke-width="2"/>
    ${mbEye(-22, -6, 7.5)}${mbEye(-2, -8, 7)}${mbBlush(-24, 12)}`,
  // Galehawk: a storm hawk with both wings raised, a swept-back crest, wind swirls on its wings and a forked tail
  galehawk: () => `${mbSil(mbR(-8, 36, 9, 30, '#f0a640'), mbR(16, 36, 9, 30, '#f0a640'), mbP('M-20 64 L-8 62 L0 70 L-20 70Z M4 64 L16 62 L24 70 L4 70Z', '#f0a640'),
      mbP('M20 -18 Q34 -88 118 -106 Q102 -90 108 -76 Q90 -72 94 -56 Q74 -54 78 -38 Q58 -34 56 -16 Q40 -4 26 2Z', '#6d88c8'),
      mbP('M36 16 L92 22 L84 32 L100 38 L84 46 L94 56 L42 42Z', '#6d88c8'))}
    ${mbSil(mbP('M2 -22 Q-6 -100 26 -132 Q26 -112 38 -108 Q34 -92 46 -86 Q40 -72 50 -64 Q40 -48 38 -26Z', '#8aa6e0'))}
    ${mbSil(mbP('M-50 -10 Q-42 -50 6 -46 Q50 -40 52 6 Q48 44 0 46 Q-46 42 -50 -10Z', '#a9bfe8'),
      mbP('M-14 -44 Q-12 -82 18 -84 Q4 -66 6 -48Z', '#8aa6e0'), mbP('M-24 -42 Q-40 -76 -14 -78 Q-14 -60 -10 -46Z', '#8aa6e0'),
      mbP('M-46 -22 L-82 -16 Q-86 -2 -72 0 L-44 -4Z', '#f0a640'))}
    <path d="M42 -44 Q70 -76 106 -92 M56 -30 Q76 -52 92 -62 M12 -40 Q10 -90 24 -118 M26 -34 Q26 -66 38 -82" stroke="#5f7cc0" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M-36 12 Q-18 36 8 32 Q-10 20 -24 4Z" fill="#eef3ff"/><path d="M-82 -14 Q-80 -6 -74 -4" stroke="${MB_OL}" stroke-width="2.4" fill="none"/>
    ${mbEye(-30, -24, 7.5, '#fff6c0')}${brow(-44, -36, -20, -31)}`,
  // Shadekit: a kitten with a crescent moon on its forehead, a dark mask round its eyes and a star at the tip of its curly tail
  shadekit: () => `${mbSil(mbR(-6, 28, 13, 30, '#4e3486'), mbR(32, 28, 13, 30, '#4e3486'), mbTube(34, 18, 70, 20, 64, -22, 8, 6, '#6a48a8'))}
    ${star4(64, -32, 13, '#ffe27a')}
    ${mbSil(mbE(4, 20, 38, 24, '#6a48a8'), mbR(-20, 30, 14, 28, '#6a48a8'), mbR(18, 30, 14, 28, '#6a48a8'),
      mbP('M-50 -26 L-48 -66 L-26 -38Z', '#6a48a8'), mbP('M-20 -38 L-2 -70 L-4 -26Z', '#6a48a8'), `<circle cx="-26" cy="-12" r="29" fill="#6a48a8"/>`)}
    <path d="M-46 -36 L-45 -58 L-34 -42Z M-16 -38 L-6 -60 L-7 -34Z" fill="#b99aff"/>
    <path d="M-50 -16 Q-36 -28 -26 -18 Q-14 -30 0 -18 Q-4 -4 -16 -6 Q-26 -2 -36 -6 Q-48 -4 -50 -16Z" fill="#3e2a6c"/>
    <path d="M-30 -42 A8 8 0 1 0 -20 -34 A6 6 0 1 1 -30 -42Z" fill="#ffe27a"/>
    ${mbEye(-38, -14, 7.5, '#ffe27a')}${mbEye(-13, -16, 7, '#ffe27a')}
    <path d="M-28 0 l-2.5 2.5 l-2.5 -2.5Z" fill="#ff9ec0"/><path d="M-36 6 Q-33 10 -30 6 Q-27 10 -24 6" stroke="${MB_OL}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    <path d="M-48 2 l-16 -3 M-48 7 l-16 3 M-10 0 l14 -3 M-10 5 l14 3" stroke="#b99aff" stroke-width="2" stroke-linecap="round"/>
    ${star4(8, 12, 4, '#ffe27a', .8)}${star4(24, 22, 3, '#ffe27a', .7)}`,
  // Umbracat: a starry panther. A night-sky body with stars, a long tail that fades into a nebula, a crescent mark and a fur collar
  umbracat: () => `${mbSil(mbR(-14, 20, 17, 52, '#2e1f54'), mbR(58, 18, 17, 54, '#2e1f54'), mbTube(66, 0, 122, 14, 118, -56, 12, 15, '#3e2a6c'))}
    ${mbE(118, -62, 16, 12, '#6a48a8')}${mbE(118, -62, 9, 7, '#b99aff')}${star4(118, -62, 7, '#fff')}
    ${mbSil(mbE(16, 8, 62, 31, '#3e2a6c'), mbP('M-34 -40 L2 -18 L-14 30 L-62 -4Z', '#3e2a6c'), mbR(-30, 18, 18, 54, '#3e2a6c'), mbR(42, 18, 18, 54, '#3e2a6c'),
      mbP('M-78 -44 L-76 -86 L-54 -56Z', '#3e2a6c'), mbP('M-48 -58 L-34 -94 L-30 -46Z', '#3e2a6c'),
      `<circle cx="-56" cy="-32" r="29" fill="#3e2a6c"/>`, mbP('M-74 -30 Q-98 -28 -96 -14 Q-88 -4 -66 -10Z', '#3e2a6c'),
      mbP('M-36 -50 L-20 -34 L-4 -40 L-10 -20 L6 -10 L-14 -2 L-12 16 L-30 4 L-40 -14Z', '#4e3486'))}
    <path d="M-72 -52 L-71 -76 L-60 -58Z M-44 -58 L-36 -82 L-34 -54Z" fill="#b99aff"/>
    ${[[2, -6, 6], [26, -10, 4.5], [46, 8, 5.5], [12, 16, 4], [-14, 16, 3.5], [64, -6, 4], [34, 20, 3]].map(([x, y, r]) => star4(x, y, r, '#ffe27a', .95)).join('')}
    ${[[90, 8], [104, -14], [116, -34]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.2" fill="#ffe27a"/>`).join('')}
    <path d="M-56 -60 A9 9 0 1 0 -44 -50 A7 7 0 1 1 -56 -60Z" fill="#ffe27a"/>
    <path d="M-94 -20 l-3 3 l-3 -3Z" fill="#ff9ec0" stroke="${MB_OL}" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M-98 -10 Q-92 -5 -86 -10 Q-80 -5 -74 -10" stroke="${MB_OL}" stroke-width="2.6" fill="none" stroke-linecap="round"/>${fangs([[-91, -9]], 1.2)}
    ${mbEye(-68, -36, 8.5, '#ffe27a')}${brow(-83, -49, -56, -45, 3.8)}`,
};
// Galehawk, redrawn as a big storm bird: broad chest, wings spread wide, a hooked beak, a swept crest, wind swirls on the wings and a long forked tail
OLD.galehawk = () => `${mbSil(mbP('M30 40 L116 56 L100 68 L126 82 L96 86 L104 100 L40 66Z', '#4f6aae'),
    mbP('M24 -30 Q60 -120 162 -150 Q140 -128 150 -110 Q124 -104 132 -84 Q104 -80 112 -60 Q84 -56 86 -34 Q60 -20 40 -2Z', '#4f6aae'))}
  <path d="M40 -30 Q80 -104 150 -134 M60 -22 Q94 -80 132 -98 M74 -14 Q98 -52 116 -66" stroke="#3d5694" stroke-width="3.4" fill="none" stroke-linecap="round"/>
  ${mbSil(mbR(-20, 50, 14, 40, '#f0a640'), mbR(16, 50, 14, 40, '#f0a640'),
    mbP('M-40 80 L-22 74 L-10 84 L-40 86Z M-4 80 L14 74 L26 84 L-4 86Z', '#f0a640'),
    `<g transform="rotate(-18 4 8)">${mbE(4, 8, 64, 56, '#7d97d6')}</g>`,
    mbP('M-8 -26 Q-40 -120 -150 -150 Q-128 -128 -138 -110 Q-110 -104 -118 -86 Q-90 -82 -96 -62 Q-70 -58 -66 -36 Q-50 -10 -20 0Z', '#8aa6e0'))}
  <path d="M-28 -24 Q-74 -104 -134 -132 M-46 -26 Q-84 -78 -114 -94 M-56 -34 Q-76 -56 -92 -66" stroke="#6d88c8" stroke-width="3.4" fill="none" stroke-linecap="round"/>
  <path d="M-110 -110 a7 7 0 1 1 7 7 a12 12 0 1 1 -16 -12" stroke="#eef3ff" stroke-width="3" fill="none" stroke-linecap="round"/>
  <path d="M-24 18 Q0 60 40 50 Q10 36 -6 8Z" fill="#eef3ff"/>
  ${mbSil(mbP('M-50 -60 Q-34 -104 0 -110 Q-14 -92 -10 -76Z', '#6d88c8'), mbP('M-44 -58 Q-30 -88 -2 -86 Q-14 -76 -12 -62Z', '#6d88c8'),
    `<circle cx="-56" cy="-30" r="32" fill="#9bb4ea"/>`,
    mbP('M-82 -40 Q-104 -42 -114 -28 Q-116 -16 -108 -12 Q-108 -22 -98 -24 L-82 -20Z', '#f0a640'))}
  <path d="M-84 -48 Q-66 -46 -60 -36" stroke="#6d88c8" stroke-width="3" fill="none" stroke-linecap="round"/>
  <path d="M-108 -28 Q-96 -30 -84 -30" stroke="#c9792a" stroke-width="2.4" fill="none" stroke-linecap="round"/>
  <path d="M-38 -8 Q-50 4 -66 2" stroke="#eef3ff" stroke-width="4" fill="none" stroke-linecap="round"/>
  ${mbEye(-66, -34, 8.5, '#fff6c0')}${brow(-82, -48, -52, -44, 4.4)}`;
// Galehawk, third pass: a big standing storm hawk, far wing raised, near wing folded along its side, head set on the body, hooked beak
OLD.galehawk = () => `${mbSil(mbP('M40 34 L118 50 L100 60 L124 74 L94 76 L100 90 L36 60Z', '#4f6aae'),
    mbP('M18 -30 Q50 -110 132 -132 Q116 -112 124 -98 Q102 -92 108 -76 Q86 -72 90 -56 Q66 -50 64 -30 Q48 -16 36 -6Z', '#4f6aae'))}
  ${mbSil(mbR(-18, 58, 9, 44, '#f0a640'), mbR(16, 58, 9, 44, '#f0a640'),
    mbP('M-36 84 L-20 78 L-8 86 L-36 88Z M0 84 L16 78 L28 86 L0 88Z', '#f0a640'),
    `<g transform="rotate(-12 8 12)">${mbE(8, 12, 56, 50, '#7d97d6')}</g>`, mbE(-16, 54, 15, 14, '#7d97d6'), mbE(18, 54, 15, 14, '#7d97d6'), `<circle cx="-38" cy="-46" r="30" fill="#8aa6e0"/>`,
    mbP('M-18 -64 Q6 -96 40 -96 Q22 -80 24 -66 Q8 -66 -6 -52Z', '#6d88c8'),
    mbP('M-64 -56 Q-86 -60 -96 -44 Q-98 -30 -88 -26 Q-88 -38 -78 -40 L-62 -36Z', '#f0a640'))}
  <path d="M-34 -8 Q-34 40 8 58 Q36 54 44 30 Q10 34 -34 -8Z" fill="#eef3ff"/>
  ${[[-14, 18], [0, 30], [14, 40], [-4, 46]].map(([x, y]) => `<path d="M${x - 5} ${y - 3} L${x} ${y + 3} L${x + 5} ${y - 3}" stroke="#a9bfe8" stroke-width="2.6" fill="none" stroke-linecap="round"/>`).join('')}
  ${mbSil(mbP('M-14 -24 Q46 -36 92 24 Q72 22 66 34 Q50 26 44 40 Q22 28 16 38 Q0 20 -14 10Z', '#6d88c8'))}
  <path d="M4 -16 Q44 -20 80 18 M8 0 Q36 0 58 26" stroke="#4f6aae" stroke-width="3" fill="none" stroke-linecap="round"/>
  <path d="M-58 -30 Q-44 -22 -30 -30" stroke="#eef3ff" stroke-width="5" fill="none" stroke-linecap="round"/>
  <path d="M-90 -42 Q-80 -44 -66 -42" stroke="#c9792a" stroke-width="2.2" fill="none" stroke-linecap="round"/>
  ${mbEye(-46, -52, 8, '#fff6c0')}${brow(-62, -66, -34, -60, 4.4)}`;

// ---- batch 3: Fire ----
// Fire batch. Every monster faces left. Uses the gmmon helpers and the batch 2 helpers (star4, flake, mouth, brow, fangs).
const rot = (a, x, y, s) => `<g transform="rotate(${a} ${x} ${y})">${s}</g>`;
const FIRE = {
  // Cindle: a little candle stub with a lit wick, wax drips and stubby feet
  cindle: () => `${mbSil(mbE(-14, 52, 12, 7, '#e2c596'), mbE(14, 52, 12, 7, '#e2c596'), mbE(-36, 16, 9, 7, '#f6dfb5'), mbE(36, 14, 9, 7, '#f6dfb5'),
      mbP('M-30 50 Q-34 6 -30 -32 Q0 -42 30 -32 Q34 6 30 50 Q0 58 -30 50Z', '#fff0d2'), mbFl(2, -46, 1.05, '#ff7a3d'))}
    ${mbE(0, -34, 28, 7, '#f3d9a8')}
    <path d="M-24 -34 Q-27 -14 -21 -10 Q-15 -14 -17 -32Z M14 -33 Q12 -22 17 -19 Q22 -22 21 -33Z" fill="#fffaf0"/>
    <path d="M0 -38 Q-1 -44 2 -50" stroke="${MB_OL}" stroke-width="3" fill="none" stroke-linecap="round"/>
    ${mbFl(2, -48, .55, '#ffe066')}
    <path d="M18 20 Q22 34 18 44" stroke="#f3d9a8" stroke-width="5" fill="none" stroke-linecap="round"/>
    ${mbEye(-14, -4, 7.5)}${mbEye(8, -6, 7)}${mouth(-3, 12, 5.5)}${mbBlush(-24, 8)}${mbBlush(17, 6)}`,
  // Wickling: a taller candle standing in a brass holder, one wax arm raised, a two-flame head
  wickling: () => `${mbSil(mbTube(52, 52, 86, 44, 70, 22, 6.5, 6, '#d9a441'), mbTube(28, -2, 46, 12, 50, 30, 8, 6, '#ffeccc'), mbE(50, 32, 8, 7, '#ffeccc'))}
    ${mbSil(mbE(0, 44, 58, 11, '#d9a441'))}${mbE(0, 44, 50, 7, '#a8761e')}
    ${mbSil(mbP('M-34 54 Q-38 -10 -32 -62 Q0 -72 32 -62 Q38 -10 34 54Z', '#ffeccc'), mbTube(-28, -4, -50, -6, -58, -30, 8, 6.5, '#ffeccc'), mbE(-58, -34, 8, 7.5, '#ffeccc'),
      mbFl(-6, -70, 1.5, '#ff7a3d'), mbFl(14, -66, 1.05, '#ff9a3d'))}${mbSil(mbP('M-58 44 Q-52 74 0 76 Q52 74 58 44 Q0 58 -58 44Z', '#d9a441'))}
    ${mbE(0, -64, 30, 8, '#f3d9a8')}
    <path d="M-40 60 Q0 68 40 60" stroke="#f0c460" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M-26 -64 Q-30 -36 -22 -32 Q-14 -36 -17 -62Z M10 -64 Q8 -50 14 -46 Q20 -50 19 -64Z M22 -10 Q26 14 22 30" fill="#fffaf0"/>
    <path d="M24 -14 Q28 8 24 28" stroke="#f3d9a8" stroke-width="5" fill="none" stroke-linecap="round"/>
    ${mbFl(-6, -72, .85, '#ffd34d')}${mbFl(14, -68, .55, '#ffe066')}
    ${mbEye(-16, -28, 8)}${mbEye(8, -30, 7.5)}${brow(-26, -42, -8, -38, 3.6)}${brow(0, -39, 16, -42, 3.6)}
    <path d="M-12 -10 Q-4 -2 6 -10" stroke="${MB_OL}" stroke-width="3" fill="none" stroke-linecap="round"/>${mbBlush(-26, -14)}${mbBlush(17, -16)}`,
  // Waxwarden: a hulking wax guardian in an iron helm, with ghostly purple flames on its crown and shoulder candles, carrying a lantern
  waxwarden: () => `${mbSil(mbR(58, -100, 22, 36, '#e9d6b4'), mbFl(58, -98, 1.15, '#8e5cf0'), mbTube(50, -24, 76, 6, 78, 34, 14, 12, '#e9d6b4'), mbE(78, 38, 14, 12, '#e9d6b4'),
      mbR(-28, 34, 32, 44, '#d9c3a0'), mbR(28, 34, 32, 44, '#d9c3a0'))}
    ${mbFl(58, -100, .65, '#d6c2ff')}
    ${mbSil(mbP('M-62 50 Q-72 -20 -52 -70 Q0 -92 52 -70 Q72 -20 62 50 Q56 66 48 52 Q40 70 30 54 Q16 70 4 56 Q-10 70 -22 54 Q-34 70 -44 52 Q-54 66 -62 50Z', '#f3e2c4'),
      mbR(-58, -100, 22, 36, '#efe0c8'), mbFl(-58, -98, 1.15, '#8e5cf0'),
      mbP('M-44 -54 Q-46 -118 0 -122 Q46 -118 44 -54 Q0 -44 -44 -54Z', '#3b3550'), mbFl(2, -118, 1.6, '#8e5cf0'),
      mbTube(-50, -24, -78, -6, -84, 14, 14, 12, '#f3e2c4'), mbE(-84, 18, 14, 12, '#f3e2c4'))}
    ${mbFl(-58, -100, .65, '#d6c2ff')}${mbFl(2, -120, .95, '#b892ff')}${mbFl(2, -122, .48, '#efe6ff')}
    <path d="M-60 34 Q-56 62 -48 50 Q-40 70 -30 52 Q-16 70 -4 54 Q10 70 22 54 Q34 70 44 52 Q54 62 60 34 Q0 50 -60 34Z" fill="#cdb8e6" opacity=".7"/>
    <path d="M-48 -64 Q-52 -30 -44 -24 Q-36 -30 -40 -62Z M38 -66 Q36 -44 42 -40 Q48 -44 46 -66Z" fill="#fffaf0"/>
    <path d="M-50 -14 Q0 -2 50 -14" stroke="#3b3550" stroke-width="9" fill="none" stroke-linecap="round"/>
    <circle cx="0" cy="-8" r="9" fill="#8e5cf0" stroke="${MB_OL}" stroke-width="2.4"/><circle cx="0" cy="-8" r="4" fill="#e4d6ff"/>
    <path d="M-34 -98 Q0 -106 34 -98 L30 -62 Q0 -56 -30 -62Z" fill="#241a38"/>
    <path d="M0 -116 V-104 M-40 -66 Q0 -54 40 -66" stroke="#5a5274" stroke-width="3" stroke-linecap="round"/>
    ${mbEye(-14, -80, 9, '#d9c4ff')}${mbEye(12, -80, 8.5, '#d9c4ff')}${brow(-27, -95, -5, -90, 4)}${brow(3, -90, 23, -94, 4)}
    <path d="M-84 26 V40" stroke="${MB_OL}" stroke-width="3"/>
    ${mbSil(mbP('M-100 40 H-68 L-72 76 H-96Z', '#3b3550'), mbP('M-104 40 L-84 30 L-64 40Z', '#3b3550'))}
    <path d="M-94 46 H-74 L-77 70 H-91Z" fill="#b892ff"/>${mbFl(-84, 68, .55, '#efe6ff')}`,
  // Scorplet: a small scorpion with a pebbly back, little pincers and a tail that ends in a lit flame
  scorplet: () => `${mbSil(...[[-8, 32], [10, 34], [28, 32]].map(([x, y]) => mbR(x + 4, y, 7, 20, '#a8401e')),
      mbTube(-32, 10, -50, 0, -58, -14, 5.5, 5, '#c24a22'), mbP('M-52 -18 Q-74 -34 -80 -16 Q-70 -18 -64 -12 Q-76 -4 -66 4 Q-52 0 -52 -18Z', '#c24a22'))}
    ${mbSil(...[[-8, 32], [10, 34], [28, 32]].map(([x, y]) => mbR(x, y + 2, 7, 20, '#c8502a')),
      mbE(8, 22, 38, 22, '#e8642c'), mbE(-26, 14, 24, 20, '#e8642c'),
      ...[[46, 12, 13], [60, -4, 12], [64, -24, 11], [54, -42, 10], [38, -52, 9]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#e8642c"/>`),
      mbFl(32, -54, .95, '#ff9a2e'),
      mbTube(-30, 26, -50, 32, -60, 22, 6, 5.5, '#e8642c'), mbP('M-56 18 Q-80 6 -86 24 Q-76 22 -70 28 Q-82 36 -72 42 Q-56 38 -56 18Z', '#e8642c'))}
    ${mbFl(32, -56, .55, '#ffe066')}
    ${[[46, 12, 8], [60, -4, 7], [64, -24, 6.5], [54, -42, 6]].map(([x, y, r]) => `<circle cx="${x - 2}" cy="${y - 2}" r="${r}" fill="#ff8a4a"/>`).join('')}
    <path d="M-6 4 Q10 -2 30 6 L28 16 Q10 10 -6 14Z M0 22 Q16 18 34 24 L30 32 Q14 28 0 32Z" fill="#9a5a44"/>
    ${mbEye(-34, 8, 6.5)}${mbEye(-16, 6, 6)}${mouth(-26, 22, 5, 2.4)}${mbBlush(-42, 18)}${mbBlush(-8, 16)}`,
  // Scorchion: a big scorpion armoured in cooled lava rock with glowing cracks, huge pincers and a magma stinger
  scorchion: () => `${mbSil(mbTube(-6, 22, -18, 44, -22, 62, 7, 6, '#7a2c16'), mbTube(62, 20, 76, 40, 82, 60, 7, 6, '#7a2c16'),
      mbTube(-40, -10, -66, -40, -86, -54, 12, 10, '#b0441e'), mbP('M-80 -60 Q-118 -92 -128 -60 Q-110 -64 -102 -54 Q-122 -40 -108 -28 Q-82 -36 -80 -60Z', '#b0441e'))}
    ${mbSil(mbTube(-24, 26, -40, 46, -44, 66, 7.5, 6.5, '#a8401e'), mbTube(8, 32, 2, 52, 0, 70, 7.5, 6.5, '#a8401e'), mbTube(42, 32, 50, 52, 54, 70, 7.5, 6.5, '#a8401e'),
      mbE(22, 8, 64, 32, '#c84a24'), mbE(-42, 2, 34, 28, '#c84a24'),
      ...[[84, -2, 20], [98, -26, 19], [100, -54, 17], [88, -80, 16], [66, -96, 15], [44, -100, 14]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#c84a24"/>`),
      `<circle cx="26" cy="-98" r="16" fill="#ff7a1c"/>`, mbFl(26, -108, 1.35, '#ff7a1c'),
      mbTube(-50, 18, -84, 30, -98, 10, 13, 11, '#c84a24'), mbP('M-92 4 Q-132 -24 -144 6 Q-124 4 -114 12 Q-138 26 -122 40 Q-92 34 -92 4Z', '#c84a24'))}
    ${mbFl(26, -110, .8, '#ffd34d')}<circle cx="24" cy="-96" r="8" fill="#ffd34d"/>
    ${[[84, -2, 13], [98, -26, 12], [100, -54, 11], [88, -80, 10], [66, -96, 9]].map(([x, y, r]) => `<circle cx="${x + 2}" cy="${y - 3}" r="${r}" fill="#5a3a32"/>`).join('')}
    <path d="M-30 -18 Q20 -34 76 -10 L80 4 Q22 -14 -26 0Z M-6 10 Q30 0 82 16 L74 30 Q28 18 -4 26Z" fill="#5a3a32"/>
    <path d="M-60 -20 Q-44 -30 -24 -24 L-26 -12 Q-44 -16 -58 -10Z M-124 4 Q-118 -6 -106 0 M-110 -2 l6 12" fill="#5a3a32"/>
    <path d="M10 -22 l8 8 l-4 6 M44 -18 l-4 10 l6 4 M30 18 l6 -6 l8 4 M96 -32 l-6 6 M98 -60 l6 6 M-116 14 l6 6 l-2 8" stroke="#ff9a2e" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    ${mbEye(-56, -6, 8, '#ffe066')}${mbEye(-34, -8, 7.5, '#ffe066')}${brow(-68, -20, -48, -14, 4.5)}${brow(-42, -15, -24, -20, 4.5)}
    <path d="M-60 14 Q-48 20 -36 14" stroke="${MB_OL}" stroke-width="3" fill="none" stroke-linecap="round"/>${fangs([[-56, 15], [-44, 16]], 1.5)}`,
  // Cinderdig: a mole with sooty fur, a glowing ember nose, shovel paws and a little flame tuft
  cinderdig: () => `${mbSil(mbE(26, 48, 13, 8, '#4a3236'), mbP('M2 38 Q-8 54 6 56 L18 52Z', '#ff8a3d'))}
    ${mbSil(mbE(8, 20, 40, 32, '#6b4a4e'), mbE(-28, 10, 26, 24, '#6b4a4e'), mbP('M-44 2 Q-70 6 -72 12 Q-68 20 -44 20Z', '#6b4a4e'), mbFl(-22, -12, .85, '#ff9a2e'),
      mbP('M-58 44 L-66 58 L-54 52Z', '#ff8a3d'), mbP('M-50 48 L-54 62 L-44 54Z', '#ff8a3d'), mbP('M-42 50 L-42 62 L-34 52Z', '#ff8a3d'),
      mbP('M-30 30 Q-56 34 -60 48 Q-48 56 -26 46Z', '#6b4a4e'), mbE(48, 26, 10, 8, '#6b4a4e'))}
    ${mbFl(-22, -14, .5, '#ffe066')}
    <circle cx="-72" cy="12" r="7" fill="#ff7a3d" stroke="${MB_OL}" stroke-width="2.4"/><circle cx="-74" cy="10" r="2.5" fill="#ffd34d"/>
    ${mbE(4, 32, 24, 14, '#c98a62')}
    ${[[20, -4], [34, 6], [10, 4], [40, 22]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="#ff8a3d" opacity=".75"/>`).join('')}
    ${mbEye(-40, -2, 6)}${mbEye(-22, -4, 5.5)}<path d="M-50 16 Q-44 22 -38 16" stroke="${MB_OL}" stroke-width="2.4" fill="none" stroke-linecap="round"/>${mbBlush(-48, 8)}${mbBlush(-12, 6)}`,
  // Magmole: a big mole with a crust of cooled lava on its back, glowing drill claws and flames along its spine
  magmole: () => `${mbSil(mbE(56, 66, 20, 11, '#3e2a2c'), mbE(-36, 64, 18, 10, '#3e2a2c'))}
    ${mbSil(mbE(16, 14, 66, 48, '#5a3a3e'), mbE(-46, -2, 38, 34, '#5a3a3e'), mbP('M-70 -14 Q-104 -6 -108 2 Q-104 14 -70 16Z', '#5a3a3e'),
      ...[[-20, -40, 1.1], [8, -54, 1.3], [38, -52, 1.2], [62, -40, 1]].map(([x, y, s]) => mbFl(x, y, s, '#ff7a1c')),
      mbP('M-36 -36 Q16 -64 74 -30 Q92 -4 82 22 Q60 -16 14 -24 Q-14 -24 -36 -36Z', '#3e2c2e'),
      mbE(-6, 60, 24, 12, '#5a3a3e'), mbTube(-40, 26, -60, 46, -66, 60, 15, 13, '#5a3a3e'),
      ...[[-70, 52, 18], [-74, 62, 4], [-70, 72, -8]].map(([x, y, a]) => rot(a, x, y, mbP(`M${x} ${y - 6} Q${x - 22} ${y - 6} ${x - 34} ${y + 2} Q${x - 20} ${y + 8} ${x} ${y + 6}Z`, '#ff9a3d'))))}
    ${[[-20, -42, .6], [8, -56, .75], [38, -54, .7], [62, -42, .55]].map(([x, y, s]) => mbFl(x, y, s, '#ffd34d')).join('')}
    <path d="M-20 -38 l10 8 l-2 8 M20 -44 l-4 10 l8 6 M50 -34 l2 10 l-8 6 M70 -14 l-6 8" stroke="#ff9a2e" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    ${mbE(10, 30, 40, 20, '#9a5a4e')}
    
    <circle cx="-108" cy="2" r="9" fill="#ff7a3d" stroke="${MB_OL}" stroke-width="2.6"/><circle cx="-110" cy="0" r="3.5" fill="#ffd34d"/>
    ${mbEye(-58, -14, 7, '#ffe066')}${mbEye(-38, -16, 6.5, '#ffe066')}${brow(-70, -28, -50, -22, 4.2)}${brow(-46, -23, -28, -28, 4.2)}
    <path d="M-88 14 Q-78 22 -66 14" stroke="${MB_OL}" stroke-width="3" fill="none" stroke-linecap="round"/>${fangs([[-82, 16]], 1.4)}`,
  // Flitfly: a firefly with a glowing lantern belly, see-through wings and flame-tipped antennae
  flitfly: () => `<circle cx="30" cy="2" r="40" fill="#ffd34d" opacity=".22"/>
    ${mbSil(rot(-30, 6, -22, mbE(16, -38, 16, 30, '#ffe7c0')), mbTube(-12, 6, -16, 22, -12, 32, 3, 2.5, '#7a2c16', 6), mbTube(4, 8, 4, 24, 10, 32, 3, 2.5, '#7a2c16', 6))}
    ${mbSil(rot(-58, -6, -20, mbE(-6, -42, 14, 28, '#fff2da')),
      mbE(30, 0, 26, 20, '#ffd34d'), mbE(-4, -2, 18, 16, '#c84a24'), `<circle cx="-30" cy="-8" r="22" fill="#e86a34"/>`,
      mbTube(-36, -26, -52, -44, -46, -58, 2.6, 2.2, '#7a2c16', 10), mbTube(-24, -28, -30, -50, -20, -62, 2.6, 2.2, '#7a2c16', 10),
      mbFl(-46, -58, .45, '#ff9a2e'), mbFl(-20, -62, .45, '#ff9a2e'), mbTube(-20, 12, -26, 26, -22, 34, 3, 2.5, '#7a2c16', 6))}
    <path d="M14 -10 Q16 0 14 12 M26 -18 Q28 0 26 18 M40 -16 Q42 0 40 16" stroke="#ff9a2e" stroke-width="3.5" fill="none" stroke-linecap="round"/>
    ${mbE(36, -6, 8, 6, '#fff6c0')}
    ${mbEye(-40, -10, 6.5)}${mbEye(-23, -12, 6)}${mouth(-32, 4, 4.5, 2.4)}${mbBlush(-46, 2)}${mbBlush(-16, 0)}`,
  // Pyrefly: a great fire-winged firefly. Flame-edged wings, a blazing lantern tail that trails fire, and feathery antennae
  pyrefly: () => `<circle cx="52" cy="10" r="58" fill="#ffd34d" opacity=".2"/>
    ${mbSil(rot(-38, 10, -30, mbP('M10 -30 Q-6 -100 30 -140 Q40 -118 52 -124 Q52 -98 66 -100 Q56 -60 10 -30Z', '#e8582c')),
      rot(90, 98, 12, mbFl(98, 12, 1.5, '#ff7a1c')), mbTube(-30, 14, -36, 32, -30, 44, 3.5, 3, '#6a2414', 6), mbTube(-8, 16, -8, 34, -2, 44, 3.5, 3, '#6a2414', 6))}
    ${rot(-38, 10, -30, mbP('M14 -40 Q6 -96 30 -124 Q36 -106 46 -110 Q46 -88 56 -90 Q46 -60 14 -40Z', '#ffb02e'))}${rot(90, 98, 12, mbFl(98, 12, .9, '#ffd34d'))}
    ${mbSil(mbP('M0 -30 Q20 -96 76 -116 Q72 -96 88 -96 Q76 -76 96 -70 Q60 -40 0 -30Z', '#ff7a3d'),
      mbE(52, 10, 40, 24, '#ffd34d'), mbE(0, 0, 26, 22, '#c03a1e'), `<circle cx="-42" cy="-14" r="27" fill="#e8582c"/>`,
      ...[[-54, -36, .6], [-40, -42, .72], [-24, -38, .6]].map(([x, y, s]) => mbFl(x, y, s, '#ff9a2e')),
      mbTube(-56, -36, -82, -60, -78, -84, 2.8, 2.4, '#6a2414', 12), mbTube(-36, -40, -50, -70, -36, -92, 2.8, 2.4, '#6a2414', 12),
      mbTube(-40, 12, -48, 30, -44, 42, 3.5, 3, '#6a2414', 6), mbTube(-14, 18, -18, 34, -12, 44, 3.5, 3, '#6a2414', 6))}
    <path d="M14 -44 Q36 -88 70 -104 Q64 -88 76 -86 Q58 -64 14 -44Z" fill="#ffd34d"/>
    <path d="M-80 -66 l-8 2 M-80 -76 l-8 0 M-46 -76 l-8 -4 M-40 -86 l-7 -6 M-82 -56 l-7 4" stroke="#6a2414" stroke-width="2.4" stroke-linecap="round"/>
    ${mbFl(-78, -84, .38, '#ffd34d')}${mbFl(-36, -92, .38, '#ffd34d')}
    <path d="M30 -10 Q34 10 30 30 M48 -14 Q52 10 48 32 M66 -10 Q70 10 66 28" stroke="#ff7a1c" stroke-width="4.5" fill="none" stroke-linecap="round"/>
    ${mbE(62, 2, 10, 7, '#fff6c0')}
    ${mbEye(-54, -16, 8, '#fff6c0')}${mbEye(-32, -18, 7.5, '#fff6c0')}${brow(-66, -30, -46, -26, 4)}${brow(-40, -27, -22, -31, 4)}
    <path d="M-50 2 Q-42 8 -34 2" stroke="${MB_OL}" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  // Sootsprite: a fluffy puff of soot with ember freckles, glowing eyes, a flame curl on top and a wisp of smoke for a tail
  sootsprite: () => `${mbSil(mbTube(34, 18, 60, 10, 60, -14, 8, 4, '#5a5060'), `<circle cx="56" cy="-18" r="6" fill="#5a5060"/>`, mbE(-14, 48, 10, 6, '#2c2630'), mbE(14, 48, 10, 6, '#2c2630'))}
    ${mbSil(...[[0, 6, 40], [-30, -18, 14], [-10, -34, 15], [16, -34, 14], [36, -14, 13], [38, 14, 13], [20, 36, 14], [-16, 38, 14], [-38, 14, 13]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#3c3540"/>`),
      mbFl(0, -42, .9, '#ff7a3d'))}
    ${mbFl(0, -44, .5, '#ffd34d')}
    ${mbE(0, 22, 22, 13, '#544a5a')}
    ${[[-28, 6], [-22, 12], [26, 4], [20, 10], [-4, -22], [10, -20]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.4" fill="#ff8a3d"/>`).join('')}
    ${mbEye(-14, -6, 9, '#ffe066')}${mbEye(12, -8, 8.5, '#ffe066')}${mouth(-1, 12, 5)}`,
};

// ---- middle forms ----
// Middle forms for the five old lines. Every monster faces left.
const MID = {
  // Cragling: Pebblit grown into a stocky little rock brawler. Faceted body, rock fists, moss cap, first amber crystals on its back
  cragling: () => `${mbSil(mbR(-22, 28, 20, 32, '#6e604f'), mbR(22, 28, 20, 32, '#6e604f'), mbE(-22, 62, 18, 9, '#5f5243'), mbE(22, 62, 18, 9, '#5f5243'),
      mbP('M40 -24 L66 -12 L72 22 L52 30 L44 4Z', '#6e604f'), `<circle cx="64" cy="32" r="14" fill="#6e604f"/>`,
      mbP('M10 -58 L22 -94 L34 -58Z', '#ffb547'), mbP('M34 -48 L50 -76 L54 -42Z', '#ffb547'))}
    <path d="M16 -60 L22 -84 L28 -60Z" fill="#ffe3a0"/>
    ${mbSil(mbP('M-56 20 L-52 -36 L-26 -64 L26 -66 L54 -36 L58 18 L38 46 L-38 48Z', '#9a8872'),
      mbP('M-44 -20 L-72 -6 L-78 26 L-58 32 L-48 6Z', '#9a8872'), `<circle cx="-68" cy="36" r="15" fill="#9a8872"/>`,
      mbP('M-30 -62 Q-22 -80 0 -76 Q16 -86 28 -64 Q0 -58 -30 -62Z', '#6fbf4f'))}
    <path d="M-52 -36 L-26 -64 L-18 -40 L-40 -22Z" fill="#b5a48c"/><path d="M26 -66 L54 -36 L36 -28 L18 -48Z" fill="#7a6a56"/><path d="M-38 48 L38 46 L30 30 L-30 32Z" fill="#857560"/>
    <path d="M-22 -72 Q-4 -78 14 -72" stroke="#94e06e" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M22 6 L34 18 L28 32 M-44 16 L-38 26" stroke="#5c4e3d" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M-76 32 Q-70 28 -64 34 M-66 42 Q-60 38 -56 44" stroke="#6e604f" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    ${mbEye(-26, -22, 8)}${mbEye(0, -24, 7.5)}${brow(-36, -36, -18, -33, 4)}${brow(-8, -34, 10, -37, 4)}${mouth(-13, -2, 7, 3)}`,
  // Rimefox: Frostkit grown leggy. Tall frost-tipped ears, a snowy ruff, the first two ice crystals on its back and a crystal on its tail
  rimefox: () => `${mbSil(mbR(-10, 20, 15, 46, '#b0dcf0'), mbR(50, 18, 15, 48, '#b0dcf0'), mbTube(58, 4, 86, 0, 92, -30, 12, 16, '#eaf7ff'),
      mbP('M86 -42 L96 -72 L106 -40Z', '#8fd8f6'), mbP('M8 -14 L20 -52 L32 -12Z', '#7fd3f2'), mbP('M30 -10 L44 -42 L52 -6Z', '#7fd3f2'))}
    <path d="M92 -44 L96 -64 L101 -44Z" fill="#c8f1ff"/><path d="M18 -46 L22 -16 M42 -36 L40 -10" stroke="#c8f1ff" stroke-width="3" stroke-linecap="round"/>
    ${mbSil(mbE(14, 10, 50, 27, '#eaf7ff'), mbP('M-28 -34 L4 -16 L-10 26 L-54 0Z', '#eaf7ff'), mbR(-26, 20, 17, 48, '#eaf7ff'), mbR(34, 22, 17, 46, '#eaf7ff'),
      mbP('M-68 -44 L-68 -88 L-48 -54Z', '#eaf7ff'), mbP('M-42 -52 L-28 -92 L-28 -44Z', '#eaf7ff'),
      mbE(-52, -30, 28, 24, '#eaf7ff'), mbP('M-68 -38 L-100 -26 Q-102 -12 -88 -10 L-64 -12Z', '#eaf7ff'),
      mbP('M-70 -18 L-84 6 L-68 0 L-64 16 L-52 0 L-44 12 L-38 -8Z', '#fff'))}
    <path d="M-64 -52 L-64 -78 L-54 -56Z M-38 -54 L-31 -80 L-32 -48Z" fill="#9fdcf5"/><path d="M-68 -78 L-68 -88 L-62 -80Z M-30 -84 L-28 -92 L-26 -84Z" fill="#4fc3e8"/>
    ${mbE(12, 26, 28, 8, '#fff')}${[[6, 4], [28, -2], [46, 8]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="4" ry="3" fill="#bfe6f6"/>`).join('')}
    ${mbE(-98, -22, 5, 4, MB_OL)}<path d="M-96 -12 Q-88 -8 -80 -12" stroke="${MB_OL}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    ${flake(-48, -48, 5.5, '#4fc3e8', 2.6)}${mbEye(-62, -30, 7.8, '#f4fdff')}${mbEye(-40, -32, 7.3, '#f4fdff')}${brow(-72, -43, -54, -40, 3.4)}`,
  // Voltquill: Zaphog grown up on four legs. Longer lightning quills with blue tips, a bigger bolt mark and spark cheeks
  voltquill: () => `${mbSil(mbR(-26, 30, 16, 28, '#c99a2e'), mbR(34, 30, 16, 28, '#c99a2e'), mbE(-26, 58, 14, 7, '#b8861e'), mbE(34, 58, 14, 7, '#b8861e'),
      ...[[-26, -40], [-2, -52], [22, -50], [44, -36], [60, -14], [64, 10]].map(([x, y]) => mbP(`M${x - 16} ${y + 26} L${x - 4} ${y - 17} L${x + 1} ${y - 1} L${x + 15} ${y - 16} L${x + 12} ${y + 28}Z`, '#ffdc3f')))}
    ${[[-26, -40], [-2, -52], [22, -50], [44, -36], [60, -14], [64, 10]].map(([x, y]) => `<path d="M${x - 4} ${y - 17} L${x - 1.5} ${y - 7} L${x + 6} ${y - 9} L${x + 15} ${y - 16}Z" fill="#3f9cf0"/>`).join('')}
    ${mbSil(mbP('M-60 20 Q-62 -44 8 -46 Q66 -42 66 14 Q62 50 8 50 Q-56 50 -60 20Z', '#f0ae26'), mbE(-64, 14, 13, 11, '#ffe7b0'))}
    <path d="M-62 22 Q-70 -20 -34 -30 Q-12 -32 -10 -2 Q-10 34 -36 44 Q-60 42 -62 22Z" fill="#ffe7b0"/>
    <path d="M24 -18 l-10 16 l13 0 l-10 18" stroke="#fff27a" stroke-width="6" fill="none" stroke-linejoin="round"/><path d="M24 -18 l-10 16 l13 0 l-10 18" stroke="#2f86e0" stroke-width="2" fill="none" stroke-linejoin="round"/>
    ${mbE(-76, 12, 6, 5, MB_OL)}${mbEye(-48, -6, 7.8, '#fff6a8')}${mbEye(-26, -8, 7.3, '#fff6a8')}${brow(-58, -19, -40, -16, 3.6)}${brow(-32, -17, -16, -20, 3.6)}
    <circle cx="-40" cy="14" r="5.5" fill="#4fb6ff" opacity=".8"/><path d="M-44 10 l3 3 l-2 2 l4 3" stroke="#fff" stroke-width="1.5" fill="none"/>
    <path d="M-58 26 Q-50 32 -42 26" stroke="${MB_OL}" stroke-width="2.6" fill="none" stroke-linecap="round"/>${fangs([[-53, 28]], 1.3)}`,
  // Gustling: Puffwing's fluff thinning into feathers. A swept crest, one wing raised, a fanned tail and a cloud-puff chest
  gustling: () => `${mbSil(mbR(-8, 34, 7, 26, '#f0a640'), mbR(12, 34, 7, 26, '#f0a640'), mbP('M-18 60 L-8 58 L-2 64 L-18 64Z M2 60 L12 58 L18 64 L2 64Z', '#f0a640'),
      mbP('M14 -18 Q22 -70 78 -86 Q66 -72 72 -62 Q60 -58 62 -46 Q48 -42 46 -28 Q34 -14 22 -6Z', '#8aa6e0'),
      mbP('M30 12 L76 10 L68 20 L80 28 L66 34 L34 32Z', '#a9bfe8'))}
    <path d="M30 -40 Q48 -64 70 -76 M40 -28 Q52 -42 62 -50" stroke="#6d88c8" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    ${mbSil(mbP('M-44 -6 Q-38 -44 2 -42 Q42 -36 44 4 Q40 40 0 42 Q-40 38 -44 -6Z', '#c4d3f2'),
      mbP('M-12 -40 Q-12 -72 14 -76 Q2 -58 4 -42Z', '#a9bfe8'), `<circle cx="-18" cy="-44" r="8" fill="#c4d3f2"/>`,
      mbP('M-40 -14 L-66 -8 L-40 2Z', '#f0a640'))}
    <path d="M-38 6 Q-26 36 4 36 Q-14 24 -24 2Z" fill="#eef3ff"/>${[[-30, 18, 7], [-18, 28, 7]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#eef3ff"/>`).join('')}
    <path d="M-6 4 Q18 -12 42 0 Q34 26 8 28 Q-6 24 -6 4Z" fill="#a9bfe8" stroke="${MB_OL}" stroke-width="2.4"/>
    <path d="M14 4 a5 5 0 1 1 5 5 a8 8 0 1 1 -12 -8" stroke="#eef3ff" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <path d="M-40 -4 L-62 -8" stroke="#c9792a" stroke-width="2"/>
    ${mbEye(-24, -16, 7.5)}${mbEye(-4, -18, 7)}${brow(-33, -29, -16, -27, 3.4)}`,
  // Gloomcat: Shadekit grown long and sleek. A longer curling tail with a star, the first stars in its fur, a crescent mark and a dark mask
  gloomcat: () => `${mbSil(mbR(-10, 24, 15, 42, '#3a2870'), mbR(48, 22, 15, 44, '#3a2870'), mbTube(54, 8, 98, 18, 92, -32, 10, 8, '#5a3c98'))}
    ${star4(92, -42, 14, '#ffe27a')}
    ${mbSil(mbE(12, 12, 50, 26, '#5a3c98'), mbP('M-28 -32 L2 -14 L-10 26 L-50 0Z', '#5a3c98'), mbR(-24, 22, 16, 42, '#5a3c98'), mbR(34, 22, 16, 42, '#5a3c98'),
      mbP('M-66 -40 L-64 -80 L-44 -50Z', '#5a3c98'), mbP('M-40 -50 L-26 -86 L-22 -40Z', '#5a3c98'),
      `<circle cx="-44" cy="-24" r="27" fill="#5a3c98"/>`, mbP('M-64 -20 Q-84 -18 -82 -6 Q-74 2 -56 -2Z', '#5a3c98'))}
    <path d="M-62 -48 L-61 -72 L-50 -54Z M-36 -52 L-28 -76 L-27 -46Z" fill="#b99aff"/>
    <path d="M-66 -28 Q-54 -40 -42 -30 Q-30 -42 -16 -30 Q-20 -16 -30 -18 Q-40 -14 -50 -18 Q-62 -16 -66 -28Z" fill="#3e2a6c"/>
    <path d="M-46 -52 A8 8 0 1 0 -36 -44 A6 6 0 1 1 -46 -52Z" fill="#ffe27a"/>
    ${[[4, 2, 5], [26, 10, 4], [42, -2, 3.5], [16, 22, 3]].map(([x, y, r]) => star4(x, y, r, '#ffe27a', .9)).join('')}
    <path d="M-80 -10 l-3 3 l-3 -3Z" fill="#ff9ec0" stroke="${MB_OL}" stroke-width="1.4" stroke-linejoin="round"/>
    <path d="M-84 -1 Q-79 4 -74 -1 Q-69 4 -64 -1" stroke="${MB_OL}" stroke-width="2.4" fill="none" stroke-linecap="round"/>${fangs([[-77, 0]], 1.1)}
    <path d="M-66 -6 l-16 -4 M-66 -1 l-16 2" stroke="#b99aff" stroke-width="2" stroke-linecap="round"/>
    ${mbEye(-54, -26, 7.8, '#ffe27a')}${mbEye(-30, -28, 7.3, '#ffe27a')}${brow(-64, -39, -46, -36, 3.4)}`,
};
// Cindertail: Scorplet grown bigger. A brighter tail flame on a glowing orb, the first dark rock plates on its back with lava cracks
MID.cindertail = () => `${mbSil(mbTube(-2, 22, -10, 40, -14, 54, 5.5, 5, '#a8401e', 8), mbTube(46, 18, 56, 34, 60, 50, 5.5, 5, '#a8401e', 8),
      mbTube(-30, -4, -50, -24, -64, -32, 8, 7, '#b8481f'), mbP('M-60 -36 Q-88 -54 -96 -34 Q-84 -34 -78 -28 Q-92 -18 -82 -12 Q-64 -18 -60 -36Z', '#b8481f'))}
    ${mbSil(mbTube(-20, 22, -32, 38, -34, 54, 6, 5.5, '#c8502a', 8), mbTube(8, 26, 4, 42, 2, 56, 6, 5.5, '#c8502a', 8), mbTube(32, 26, 38, 42, 42, 56, 6, 5.5, '#c8502a', 8),
      mbE(14, 10, 48, 24, '#e05a28'), mbE(-32, 4, 26, 22, '#e05a28'),
      ...[[58, 0, 15], [72, -20, 14], [74, -42, 13], [64, -62, 12], [46, -72, 11]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#e05a28"/>`),
      `<circle cx="30" cy="-72" r="11" fill="#ff7a1c"/>`, mbFl(30, -80, 1.15, '#ff7a1c'),
      mbTube(-38, 14, -64, 22, -74, 6, 9, 8, '#e05a28'), mbP('M-70 2 Q-104 -16 -112 8 Q-98 6 -90 14 Q-106 26 -92 34 Q-70 30 -70 2Z', '#e05a28'))}
    ${mbFl(30, -82, .65, '#ffd34d')}<circle cx="28" cy="-70" r="5" fill="#ffd34d"/>
    ${[[58, 0, 8], [72, -20, 7.5], [74, -42, 7]].map(([x, y, r]) => `<circle cx="${x + 1}" cy="${y - 3}" r="${r}" fill="#6a4036"/>`).join('')}
    <path d="M-10 -10 Q16 -22 46 -8 L44 4 Q16 -10 -8 0Z M0 12 Q22 6 48 14 L44 24 Q22 18 2 22Z" fill="#6a4036"/>
    <path d="M14 -12 l4 6 l-3 4 M30 10 l4 6 M-104 6 l6 4" stroke="#ff9a2e" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    ${mbEye(-42, -2, 7, '#ffe066')}${mbEye(-24, -4, 6.5, '#ffe066')}${brow(-51, -14, -35, -11, 3.4)}${brow(-30, -12, -16, -15, 3.4)}
    <path d="M-46 14 Q-38 19 -30 14" stroke="${MB_OL}" stroke-width="2.6" fill="none" stroke-linecap="round"/>${fangs([[-41, 15]], 1.3)}`;

// ---- batch 4: Rock ----
// Rock batch. Every monster faces left.
// a spiral line (for shells): centre (cx, cy), from radius r1 outside in to r0 over `turns` turns, starting at angle a0 (degrees)
const spiral = (cx, cy, r0, r1, turns, a0, col, w) => { let d = ''; const n = 60 * turns;
  for (let i = 0; i <= n; i++){ const t = i / n, a = (a0 + t * turns * 360) * Math.PI / 180, r = r1 + (r0 - r1) * t;
    d += `${i ? 'L' : 'M'}${(cx + Math.cos(a) * r).toFixed(1)} ${(cy + Math.sin(a) * r).toFixed(1)} `; }
  return `<path d="${d}" stroke="${col}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`; };
const ROCK = {
  // Clodlet: a lamb made of a clump of earth, with little curled horn nubs and a grass tuft
  clodlet: () => `${mbSil(mbR(-2, 30, 12, 24, '#6e5236'), mbR(30, 30, 12, 24, '#6e5236'), mbTube(-14, -18, -4, -32, 2, -20, 6, 5, '#b8a888', 8))}
    ${mbSil(mbR(-16, 32, 13, 24, '#8a6844'), mbR(18, 32, 13, 24, '#8a6844'),
      ...[[4, 16, 30], [-10, 0, 18], [18, -2, 18], [34, 14, 16], [16, 30, 16]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#9a7650"/>`),
      `<circle cx="-30" cy="-2" r="22" fill="#a8865e"/>`, mbE(-46, 8, 14, 11, '#c4a37a'),
      mbTube(-34, -18, -52, -26, -50, -8, 6.5, 5, '#d8c9a8', 8), mbP('M6 -18 Q2 -34 10 -28 Q12 -40 18 -26 Q24 -36 26 -18Z', '#6fbf4f'))}
    ${[[12, 6, 6], [28, 18, 5], [0, 24, 5], [22, -6, 4]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#86643f"/>`).join('')}
    ${mbE(-58, 4, 4, 3.4, MB_OL)}${mbEye(-38, -6, 6.5)}${mbEye(-22, -8, 6)}${mouth(-48, 14, 4.5, 2.4)}${mbBlush(-30, 8)}`,
  // Cobbleram: a ram whose fleece is a heap of cobblestones, with big curled stone horns
  cobbleram: () => `${mbSil(mbR(-4, 22, 15, 42, '#5e5a64'), mbR(54, 20, 15, 44, '#5e5a64'), mbTube(-30, -34, -10, -56, -4, -34, 9, 7, '#bfb196', 10))}
    ${mbSil(mbR(-24, 24, 16, 42, '#7a7680'), mbR(36, 24, 16, 42, '#7a7680'), mbE(-24, 66, 11, 6, '#4a4752'), mbE(36, 66, 11, 6, '#4a4752'),
      mbE(16, 8, 54, 30, '#b9b4ba'), ...[[-26, -14], [-6, -24], [16, -26], [38, -22], [58, -8], [66, 14], [-30, 10]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="15" fill="#b9b4ba"/>`),
      mbE(-48, -14, 22, 20, '#8a8690'), mbE(-64, -2, 15, 12, '#a29ea8'),
      mbTube(-44, -32, -22, -58, -14, -30, 9, 7, '#e2d6bc', 12), mbTube(-14, -30, -18, -14, -32, -16, 7, 5, '#e2d6bc', 8))}
    ${[[-24, -14, 9], [-2, -22, 10], [22, -24, 9], [44, -18, 9], [60, 2, 9], [6, 2, 11], [32, 6, 10], [-12, 10, 8], [18, 24, 9], [48, 22, 8]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * .78}" fill="#d0ccd2" stroke="#8f8a94" stroke-width="2"/>`).join('')}
    <path d="M-36 -46 l6 4 M-28 -52 l5 6 M-20 -50 l2 7" stroke="#a8987a" stroke-width="2.4" stroke-linecap="round"/>
    ${mbE(-76, -2, 4, 3.4, MB_OL)}<path d="M-74 6 Q-68 10 -62 6" stroke="${MB_OL}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    ${mbEye(-52, -18, 7.5)}${brow(-62, -30, -44, -27, 3.6)}`,
  // Granitaur: a standing granite bull with huge horns, speckled stone skin and boulder fists
  granitaur: () => `${rope('M44 -40 Q76 -14 74 22', '#6f6c78', 30)}${mbSil(mbE(74, 34, 20, 17, '#6f6c78'),
      mbTube(14, -92, 44, -104, 52, -130, 9, 5, '#cfc3a8', 12))}
    ${mbSil(mbR(-26, 18, 30, 60, '#77747f'), mbR(26, 18, 30, 60, '#77747f'), mbE(-28, 78, 20, 9, '#4a4752'), mbE(26, 78, 20, 9, '#4a4752'),
      mbP('M-58 -42 Q0 -66 58 -42 Q66 0 46 32 Q0 46 -46 32 Q-66 0 -58 -42Z', '#8c8a94'),
      mbE(-6, -76, 32, 26, '#8c8a94'), mbE(-24, -56, 24, 17, '#a8a4b0'),
      mbTube(-30, -90, -64, -100, -70, -128, 9, 5, '#e6dcc6', 12),
      )}${rope('M-54 -28 Q-84 -4 -80 22', '#8c8a94', 32)}${mbSil(mbE(-81, 36, 22, 18, '#8c8a94'))}
    <path d="M-36 -30 Q0 -44 36 -30 Q40 -6 30 10 Q0 18 -30 10 Q-40 -6 -36 -30Z" fill="#a19fa8"/>
    ${[[-44, -16], [44, -12], [-20, 22], [22, 26], [-6, -6], [12, -24], [-74, 0], [-90, 34], [-30, 44], [30, 50], [-8, -90]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 2 ? 2.6 : 3.4}" fill="${i % 3 ? '#5e5b66' : '#d8a0a8'}"/>`).join('')}
    <path d="M-64 -104 l6 2 M-58 -96 l6 0 M-66 -114 l5 3" stroke="#b9ab8e" stroke-width="2.4" stroke-linecap="round"/>
    ${mbE(-34, -56, 3.6, 3, MB_OL)}${mbE(-16, -57, 3.6, 3, MB_OL)}<path d="M-34 -46 Q-25 -40 -14 -46" stroke="${MB_OL}" stroke-width="3" fill="none" stroke-linecap="round"/>
    ${mbEye(-24, -84, 7.5)}${mbEye(4, -84, 7)}${brow(-36, -97, -16, -92, 4.6)}${brow(-6, -92, 14, -97, 4.6)}`,
  // Barnaclaw: a little crab carrying a rock for a shell, crusted with barnacles, eyes on stalks
  barnaclaw: () => `${mbSil(mbTube(16, 24, 34, 36, 40, 52, 4, 3.5, '#b04a2e', 8), mbTube(28, 18, 48, 26, 56, 42, 4, 3.5, '#b04a2e', 8),
      mbTube(-18, 6, -30, -6, -36, -20, 5, 4.5, '#b04a2e', 8), mbP('M-34 -22 Q-50 -36 -56 -22 Q-46 -22 -42 -16 Q-52 -8 -44 -4 Q-32 -8 -34 -22Z', '#b04a2e'))}
    ${mbSil(mbTube(-12, 28, -26, 40, -30, 54, 4.5, 4, '#d86a46', 8), mbTube(2, 30, -4, 44, -6, 56, 4.5, 4, '#d86a46', 8),
      mbE(0, 18, 34, 18, '#d86a46'), mbP('M-34 12 Q-30 -26 6 -30 Q42 -28 44 12 Q6 20 -34 12Z', '#8a7e74'),
      mbTube(-26, 18, -46, 18, -54, 6, 6, 5.5, '#d86a46'), mbP('M-50 0 Q-76 -16 -82 4 Q-70 4 -64 10 Q-78 20 -66 26 Q-50 22 -50 0Z', '#d86a46'))}
    ${[[12, -18, 8], [30, -8, 7], [-6, -14, 6], [24, 4, 5]].map(([x, y, r]) => `<path d="M${x - r} ${y + r * .6} L${x - r * .5} ${y - r * .6} L${x + r * .5} ${y - r * .6} L${x + r} ${y + r * .6}Z" fill="#ece6da" stroke="${MB_OL}" stroke-width="1.8" stroke-linejoin="round"/><ellipse cx="${x}" cy="${y - r * .6}" rx="${r * .45}" ry="${r * .2}" fill="${MB_OL}"/>`).join('')}
    <path d="M-28 4 Q-10 -6 10 -2" stroke="#6e645c" stroke-width="3" fill="none" stroke-linecap="round"/>
    ${mbEye(-16, -32, 6.5)}${mbEye(0, -34, 6)}${mouth(-22, 22, 5, 2.4)}${mbBlush(-30, 20)}${mbBlush(-8, 22)}`,
  // Reefcrusher: a big crab under a shell of reef rock with coral and barnacles, and one huge crushing claw
  reefcrusher: () => `${mbSil(...[[36, 30], [56, 24], [72, 14]].map(([x, y]) => mbTube(x, y, x + 22, y + 20, x + 26, y + 44, 7, 6, '#b04a2e')),
      mbTube(-22, -8, -44, -36, -58, -46, 9, 8, '#b04a2e'), mbP('M-54 -52 Q-82 -76 -92 -50 Q-78 -50 -72 -42 Q-88 -30 -76 -22 Q-56 -28 -54 -52Z', '#b04a2e'))}
    ${mbSil(...[[-6, 34], [14, 38]].map(([x, y]) => mbTube(x, y, x - 14, y + 20, x - 18, y + 38, 7.5, 6.5, '#c85a3a')),
      mbE(14, 22, 60, 28, '#c85a3a'), mbP('M-44 16 Q-42 -46 16 -54 Q74 -50 82 16 Q18 30 -44 16Z', '#7a6e66'),
      mbTube(-24, -8, -28, -26, -24, -44, 4, 3.6, '#c85a3a', 8), mbTube(-4, -14, -4, -32, 0, -48, 4, 3.6, '#c85a3a', 8),
      mbTube(-36, 22, -66, 24, -82, 6, 12, 11, '#c85a3a'), mbP('M-76 -6 Q-128 -24 -136 12 Q-124 26 -100 20 L-104 30 Q-120 44 -100 54 Q-70 50 -72 20Z', '#c85a3a'))}
    ${[[30, -50, 1], [56, -36, .8], [4, -52, .7]].map(([x, y, k]) => { const d = `M${x} ${y + 6} L${x - 2 * k} ${y - 14 * k} L${x - 10 * k} ${y - 24 * k} M${x - 2 * k} ${y - 14 * k} L${x + 8 * k} ${y - 30 * k}`;
      return `<path d="${d}" stroke="${MB_OL}" stroke-width="${7 * k + 5}" stroke-linecap="round" fill="none"/><path d="${d}" stroke="#ff8fa0" stroke-width="${7 * k}" stroke-linecap="round" fill="none"/>`; }).join('')}
    ${mbP('M-112 4 Q-118 14 -104 18', 'none').replace('/>', ` stroke="${MB_OL}" stroke-width="2.6"/>`)}
    ${[[-120, 0], [-96, -4], [-92, 40]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#8a7e74" stroke="${MB_OL}" stroke-width="1.8"/>`).join('')}
    ${[[20, -34, 10], [50, -20, 8], [-10, -28, 7], [64, 0, 6], [36, -6, 6]].map(([x, y, r]) => `<path d="M${x - r} ${y + r * .6} L${x - r * .5} ${y - r * .6} L${x + r * .5} ${y - r * .6} L${x + r} ${y + r * .6}Z" fill="#ece6da" stroke="${MB_OL}" stroke-width="2" stroke-linejoin="round"/><ellipse cx="${x}" cy="${y - r * .6}" rx="${r * .45}" ry="${r * .2}" fill="${MB_OL}"/>`).join('')}
    <path d="M-36 10 Q-16 26 -2 14 M70 8 Q76 20 70 30 M6 18 Q8 30 0 40" stroke="#4e9a3a" stroke-width="4" fill="none" stroke-linecap="round"/>
    ${mbEye(-24, -50, 8)}${mbEye(0, -54, 7.5)}${brow(-34, -64, -16, -60, 4)}${brow(-8, -64, 10, -68, 4)}
    <path d="M-34 30 Q-22 36 -10 30" stroke="${MB_OL}" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  // Fossilid: a little ammonite. A spiral stone shell with a soft blue body and tentacles peeking out
  fossilid: () => `${mbSil(...[[-34, 24, -46, 38, -56, 40], [-26, 28, -32, 44, -40, 52], [-14, 30, -14, 46, -22, 56]].map(([a, b, c, d, e, f]) => mbTube(a, b, c, d, e, f, 4.5, 2.6, '#4f98b8', 10)),
      `<circle cx="16" cy="-2" r="34" fill="#d9c7a2"/>`, mbE(-20, 14, 22, 19, '#6fb0c8'),
      ...[[-36, 18, -52, 22, -60, 14], [-30, 26, -44, 34, -52, 30]].map(([a, b, c, d, e, f]) => mbTube(a, b, c, d, e, f, 4.5, 2.6, '#6fb0c8', 10)))}
    ${spiral(18, -4, 4, 30, 2.2, 160, '#b39d74', 3.5)}
    ${[30, 70, 110, 150, 190, 230, 270, 310].map(a => { const r = a * Math.PI / 180; return `<path d="M${(16 + Math.cos(r) * 26).toFixed(1)} ${(-2 + Math.sin(r) * 26).toFixed(1)} L${(16 + Math.cos(r) * 33).toFixed(1)} ${(-2 + Math.sin(r) * 33).toFixed(1)}" stroke="#c4b08a" stroke-width="3" stroke-linecap="round"/>`; }).join('')}
    ${mbE(-14, 22, 12, 7, '#a8dcee')}
    ${mbEye(-28, 8, 6.5)}${mbEye(-12, 6, 6)}${mouth(-20, 20, 4, 2.2)}${mbBlush(-34, 18)}${mbBlush(-4, 16)}`,
  // Ammonarch: a great ammonite king. A fossil-gold spiral shell with a crown of spikes, a stern face and long tentacles
  ammonarch: () => `${mbSil(...[[-50, 30, -70, 60, -92, 66], [-40, 36, -50, 66, -66, 80], [-24, 40, -26, 70, -40, 84]].map(([a, b, c, d, e, f]) => mbTube(a, b, c, d, e, f, 7, 3.5, '#3c7c9e', 14)))}
    ${mbSil(...[-150, -120, -90, -60, -30].map(a => { const r = a * Math.PI / 180, x = 24 + Math.cos(r) * 62, y = -16 + Math.sin(r) * 62, tx = 24 + Math.cos(r) * 86, ty = -16 + Math.sin(r) * 86, px = Math.cos(r + Math.PI / 2) * 12, py = Math.sin(r + Math.PI / 2) * 12;
        return mbP(`M${(x - px).toFixed(1)} ${(y - py).toFixed(1)} L${tx.toFixed(1)} ${ty.toFixed(1)} L${(x + px).toFixed(1)} ${(y + py).toFixed(1)}Z`, '#d9b46a'); }),
      `<circle cx="24" cy="-16" r="64" fill="#e6c886"/>`, mbE(-34, 10, 36, 32, '#5ea4c4'),
      ...[[-60, 16, -88, 22, -102, 8], [-56, 28, -84, 44, -100, 40], [-44, 36, -60, 58, -80, 62]].map(([a, b, c, d, e, f]) => mbTube(a, b, c, d, e, f, 7.5, 3.5, '#5ea4c4', 14)))}
    ${spiral(26, -18, 6, 56, 2.4, 160, '#b8924a', 4.5)}
    ${[0, 36, 72, 108, 144, 180, 216, 252, 288, 324].map(a => { const r = a * Math.PI / 180; return `<path d="M${(24 + Math.cos(r) * 52).toFixed(1)} ${(-16 + Math.sin(r) * 52).toFixed(1)} L${(24 + Math.cos(r) * 63).toFixed(1)} ${(-16 + Math.sin(r) * 63).toFixed(1)}" stroke="#c9a45c" stroke-width="4" stroke-linecap="round"/>`; }).join('')}
    ${[[-150, '#ff7a6a'], [-90, '#4fc3e8'], [-30, '#ff7a6a']].map(([a, c]) => { const r = a * Math.PI / 180; return `<circle cx="${(24 + Math.cos(r) * 74).toFixed(1)}" cy="${(-16 + Math.sin(r) * 74).toFixed(1)}" r="5" fill="${c}" stroke="${MB_OL}" stroke-width="1.8"/>`; }).join('')}
    ${mbE(-28, 24, 20, 10, '#9fd4ea')}
    ${mbEye(-48, 0, 8)}${mbEye(-24, -2, 7.5)}${brow(-60, -14, -40, -10, 4.2)}${brow(-32, -11, -14, -15, 4.2)}
    <path d="M-44 18 Q-36 14 -28 18" stroke="${MB_OL}" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  // Mosshell: a little tortoise with a mossy rock for a shell and a sprout on top
  mosshell: () => `${mbSil(mbR(-12, 24, 13, 26, '#7f9a5a'), mbR(30, 24, 13, 26, '#7f9a5a'), mbTube(42, 18, 54, 22, 58, 30, 6, 3, '#98b46c', 8))}
    ${mbSil(mbR(-24, 26, 14, 26, '#98b46c'), mbR(18, 26, 14, 26, '#98b46c'), mbTube(-34, 12, -46, 0, -50, -10, 11, 13, '#98b46c'),
      `<circle cx="-54" cy="-14" r="18" fill="#a8c47a"/>`,
      mbP('M-36 26 Q-40 -30 6 -40 Q48 -34 50 26 Q6 34 -36 26Z', '#8e8478'), mbP('M-26 -14 Q-12 -40 12 -40 Q38 -36 44 -12 Q8 -24 -26 -14Z', '#6fbf4f'),
      mbTube(6, -40, 4, -52, 10, -60, 3, 2.5, '#4e9a3a', 6), mbP('M10 -60 Q20 -76 28 -62 Q20 -54 10 -60Z', '#94e06e'))}
    <path d="M-34 24 Q6 32 48 24" stroke="#6e645c" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M-10 -2 L4 -12 L20 -4 L18 12 L0 14Z" fill="#a59c90" stroke="#6e645c" stroke-width="2.4" stroke-linejoin="round"/>
    ${[[-20, 6], [32, 2], [36, 14]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="#7c7266"/>`).join('')}
    ${mbE(-70, -12, 3.4, 2.8, MB_OL)}${mbEye(-56, -20, 6.5)}${mouth(-64, -4, 4, 2.2)}${mbBlush(-50, -6)}`,
  // Citadortle: a huge tortoise carrying a stone fortress on its back, with mossy tower roofs, a banner and vines
  citadortle: () => `${mbSil(mbR(-6, 30, 28, 40, '#5f7a44'), mbR(70, 26, 26, 42, '#5f7a44'), mbTube(84, 22, 104, 26, 110, 38, 9, 4, '#7f9a5a', 8),
      mbR(46, -110, 30, 66, '#958c80'), mbP('M26 -108 L46 -146 L66 -108Z', '#3f8a32'), mbP('M46 -146 V-170', 'none'))}
    <path d="M46 -146 V-172" stroke="${MB_OL}" stroke-width="3"/><path d="M46 -172 L70 -166 L46 -158Z" fill="#e8b414" stroke="${MB_OL}" stroke-width="2.4" stroke-linejoin="round"/>
    ${mbSil(mbR(-30, 32, 30, 40, '#7f9a5a'), mbR(46, 32, 30, 40, '#7f9a5a'), mbTube(-54, 8, -76, -12, -86, -26, 15, 17, '#7f9a5a'),
      mbE(-96, -32, 30, 24, '#8eaa66'),
      mbP('M-64 34 Q-70 -48 14 -62 Q96 -50 100 34 Q16 46 -64 34Z', '#a59c90'),
      mbP('M-60 -24 Q14 -54 92 -24 L92 -12 Q14 -40 -60 -12Z', '#8a8174'),
      mbR(-20, -112, 34, 74, '#a59c90'), mbP('M-42 -110 L-20 -152 L2 -110Z', '#4e9a3a'))}
    ${[-34, -24, -14, -4].map(x => `<rect x="${x}" y="-56" width="6" height="8" fill="#a59c90" stroke="${MB_OL}" stroke-width="2"/>`).join('')}
    <path d="M-30 -96 h20 v14 h-20Z M36 -98 h18 v12 h-18Z" fill="#2a2230"/><path d="M-20 -96 v14 M45 -98 v12" stroke="#f0c460" stroke-width="2"/>
    ${[[-40, 4], [-14, 14], [14, 4], [42, 14], [68, 4], [-26, 24], [28, 24], [0, -14], [52, -10], [-30, -10]].map(([x, y]) => `<rect x="${x - 10}" y="${y - 5}" width="20" height="10" rx="3" fill="none" stroke="#857c70" stroke-width="2.4"/>`).join('')}
    <path d="M-60 30 Q16 42 98 30" stroke="#6e645c" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M-8 -40 Q-14 -10 -4 6 Q4 22 -4 34 M70 -36 Q80 -10 72 10" stroke="#4e9a3a" stroke-width="4" fill="none" stroke-linecap="round"/>
    ${[[-6, -24], [0, 4], [76, -18], [-2, 24]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="#6fbf4f"/>`).join('')}
    ${mbE(-122, -30, 4.2, 3.4, MB_OL)}<path d="M-120 -18 Q-110 -12 -100 -18" stroke="${MB_OL}" stroke-width="3" fill="none" stroke-linecap="round"/>
    ${mbEye(-100, -42, 8)}${brow(-112, -56, -90, -52, 4.4)}`,
  // Cairnling: a little cairn of balanced stones with a face on the middle stone, floating pebble hands and a moss tuft
  cairnling: () => `${mbSil(mbE(0, 44, 38, 14, '#7d7468'), mbE(0, 10, 34, 24, '#a59c90'), mbE(4, -22, 22, 12, '#8e8478'), mbE(0, -38, 12, 8, '#b9b0a2'),
      mbP('M-6 -44 Q-8 -56 0 -52 Q4 -60 8 -48Z', '#6fbf4f'),
      `<circle cx="-36" cy="14" r="8" fill="#8e8478"/>`, `<circle cx="36" cy="10" r="8" fill="#8e8478"/>`, `<circle cx="-46" cy="16" r="9" fill="#a59c90"/>`, `<circle cx="46" cy="12" r="9" fill="#a59c90"/>`)}
    <path d="M-24 46 Q0 52 26 46" stroke="#5e5650" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M16 -24 l6 4" stroke="#6e645c" stroke-width="2.4" stroke-linecap="round"/>
    ${mbE(12, -2, 10, 5, '#bdb4a6')}
    ${mbEye(-12, 6, 7)}${mbEye(8, 4, 6.5)}${mouth(-2, 20, 5, 2.6)}${mbBlush(-22, 16)}${mbBlush(18, 14)}`,
};
// Rampartle: Mosshell grown into a tortoise whose shell is turning into stonework: a short wall along the top and one mossy-roofed turret
ROCK.rampartle = () => `${mbSil(mbR(-4, 26, 20, 32, '#6f8a4e'), mbR(52, 24, 20, 34, '#6f8a4e'), mbTube(64, 22, 80, 26, 86, 36, 7, 3, '#8eaa66', 8),
      mbR(46, -72, 18, 40, '#958c80'), mbP('M33 -70 L46 -94 L59 -70Z', '#4e9a3a'))}
    ${mbSil(mbR(-22, 28, 22, 32, '#8eaa66'), mbR(34, 28, 22, 32, '#8eaa66'), mbTube(-40, 10, -56, -6, -62, -18, 12, 14, '#8eaa66'),
      mbE(-72, -24, 22, 18, '#98b46c'),
      mbP('M-48 28 Q-52 -36 10 -48 Q70 -40 74 28 Q12 38 -48 28Z', '#a59c90'),
      mbP('M-26 -40 L-26 -58 L-16 -58 L-16 -50 L-6 -50 L-6 -58 L4 -58 L4 -50 L14 -50 L14 -58 L24 -58 L24 -42Z', '#a59c90'))}
    <path d="M-36 -20 Q0 -40 50 -26 Q30 -36 4 -36 Q-20 -34 -36 -20Z" fill="#6fbf4f"/>
    ${[[-28, 4], [-4, 12], [22, 4], [48, 12], [-14, -12], [12, -18], [38, -12]].map(([x, y]) => `<rect x="${x - 10}" y="${y - 5}" width="20" height="10" rx="3" fill="none" stroke="#857c70" stroke-width="2.4"/>`).join('')}
    <path d="M42 -70 h8 v10 h-8Z" fill="#2a2230"/>
    <path d="M-46 26 Q12 36 72 26" stroke="#6e645c" stroke-width="4.5" fill="none" stroke-linecap="round"/>
    <path d="M60 -26 Q66 -6 60 10" stroke="#4e9a3a" stroke-width="3.6" fill="none" stroke-linecap="round"/>${[[62, -14], [60, 4]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.5" fill="#6fbf4f"/>`).join('')}
    ${mbE(-92, -22, 3.6, 3, MB_OL)}<path d="M-90 -12 Q-82 -7 -74 -12" stroke="${MB_OL}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    ${mbEye(-74, -30, 7.5)}${brow(-84, -42, -66, -40, 3.6)}`;

// ---- batch 5: Ice ----
// Ice batch. Every monster faces left.
const ICE = {
  // Chillick: a round penguin chick with a dark cap, a white face, little flippers and an ice tuft on its head
  chillick: () => `${mbSil(mbE(-12, 50, 10, 5, '#f0a640'), mbE(12, 50, 10, 5, '#f0a640'), mbP('M30 0 Q52 10 48 30 Q38 26 30 18Z', '#4a5a7e'))}
    ${mbSil(mbE(0, 8, 38, 42, '#4a5a7e'), mbP('M-6 -30 L-2 -48 L4 -32 L12 -46 L12 -30Z', '#9fdcf5'),
      mbP('M-30 0 Q-54 10 -50 32 Q-40 28 -30 18Z', '#4a5a7e'), mbP('M-12 -4 L-28 2 L-12 8Z', '#f0a640'))}
    <path d="M-6 -36 L-2 -44 L2 -34Z" fill="#d9f6ff"/>
    <path d="M-30 -4 Q-30 -24 -12 -24 Q-2 -30 10 -22 Q26 -20 24 2 Q22 34 0 46 Q-28 36 -30 -4Z" fill="#eef4fa"/>
    ${mbP('M-12 -4 L-28 2 L-12 8Z', '#f0a640').replace('/>', ` stroke="${MB_OL}" stroke-width="2.4" stroke-linejoin="round"/>`)}
    ${[[-36, 20], [34, 22], [-24, 40], [24, 40]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#5e6e92"/>`).join('')}
    ${mbEye(-16, -12, 6.5)}${mbEye(4, -14, 6)}${mbBlush(-22, 4)}${mbBlush(12, 2)}`,
  // Floepen: a sleek penguin leaning forward, ice-tipped flippers out, with a crest of ice feathers
  floepen: () => `${mbSil(mbE(-16, 66, 13, 6, '#f0a640'), mbE(14, 66, 13, 6, '#f0a640'), mbP('M30 -8 Q62 2 66 30 Q50 28 32 16Z', '#2f4a7a'),
      mbP('M10 -54 L32 -78 L24 -48Z', '#7fd3f2'), mbP('M18 -42 L46 -58 L34 -34Z', '#7fd3f2'))}
    ${mbSil(`<g transform="rotate(-10 4 4)">${mbE(4, 4, 40, 58, '#2f4a7a')}</g>`, mbP('M-26 -6 Q-64 8 -68 38 Q-50 34 -30 20Z', '#2f4a7a'),
      mbP('M-28 -38 L-54 -30 L-28 -22Z', '#f0a640'))}
    <path d="M-60 26 Q-66 32 -68 38 Q-58 36 -50 30Z" fill="#7fd3f2"/><path d="M60 22 Q64 26 66 30 Q58 30 52 24Z" fill="#7fd3f2"/>
    <g transform="rotate(-10 4 4)"><path d="M-28 -36 Q-36 -46 -16 -46 Q2 -40 16 -20 Q30 20 10 58 Q-18 62 -30 30 Q-36 0 -28 -36Z" fill="#f4f8fc"/></g>
    <path d="M-30 -40 Q-22 -50 -12 -46" stroke="#4fc3e8" stroke-width="4" fill="none" stroke-linecap="round"/>
    ${mbP('M-28 -38 L-54 -30 L-28 -22Z', '#f0a640').replace('/>', ` stroke="${MB_OL}" stroke-width="2.4" stroke-linejoin="round"/>`)}<path d="M-28 -30 L-46 -30" stroke="#c9792a" stroke-width="2"/>
    ${mbEye(-22, -40, 7)}${mbEye(-4, -42, 6.5)}${brow(-31, -52, -15, -50, 3.2)}${brow(-10, -51, 4, -54, 3.2)}`,
  // Emperice: a tall emperor penguin with an ice crown, a sea-blue neck patch, icicle-fringed flippers and a wave mark on its chest
  emperice: () => `${mbSil(mbE(-22, 80, 16, 7, '#e8a03a'), mbE(18, 80, 16, 7, '#e8a03a'), mbP('M40 -30 Q78 -6 80 44 Q62 40 42 20Z', '#24385e'))}
    ${mbSil(mbE(0, 4, 54, 76, '#24385e'), `<circle cx="-8" cy="-86" r="34" fill="#24385e"/>`,
      ...[[-30, -112, -36, -142], [-16, -118, -16, -150], [0, -118, 4, -150], [14, -112, 22, -140]].map(([x, y, tx, ty]) => mbP(`M${x - 7} ${y + 6} L${tx} ${ty} L${x + 7} ${y + 6}Z`, '#9fe6ff')),
      mbP('M-30 -26 Q-74 -4 -78 48 Q-58 44 -36 18Z', '#24385e'), mbP('M-34 -88 L-76 -78 L-34 -68Z', '#e8a03a'))}
    <path d="M-40 -108 Q-8 -120 28 -108 L26 -98 Q-8 -108 -38 -98Z" fill="#9fe6ff" stroke="${MB_OL}" stroke-width="2.4"/>
    ${[[-36, -142], [-16, -150], [4, -150], [22, -140]].map(([x, y]) => `<circle cx="${x}" cy="${y + 10}" r="2.6" fill="#fff"/>`).join('')}
    <path d="M-38 -48 Q-48 20 -8 72 Q34 64 38 4 Q36 -40 4 -54 Q-20 -60 -38 -48Z" fill="#f4f8fc"/>
    <path d="M-36 -62 Q-46 -76 -30 -84 Q-26 -66 -20 -56Z M18 -62 Q30 -72 26 -84 Q14 -70 10 -58Z" fill="#4fd0e0"/>
    <path d="M-24 10 Q-12 -2 0 10 Q12 22 24 10 M-20 28 Q-8 16 4 28 Q14 38 24 28" stroke="#4fb6e0" stroke-width="4" fill="none" stroke-linecap="round"/>
    ${mbP('M-34 -88 L-76 -78 L-34 -68Z', '#e8a03a').replace('/>', ` stroke="${MB_OL}" stroke-width="2.6" stroke-linejoin="round"/>`)}<path d="M-34 -78 L-64 -78" stroke="#4fd0e0" stroke-width="3"/>
    ${mbEye(-24, -94, 7.5)}${mbEye(-2, -96, 7)}${brow(-35, -107, -16, -103, 4)}${brow(-8, -104, 8, -108, 4)}`,
  // Tuskub: a round walrus pup with tusk nubs, a whiskery muzzle, pebble freckles and little flippers
  tuskub: () => `${mbSil(mbP('M40 30 Q60 24 66 36 Q58 46 42 44Z', '#9fb0c0'), mbE(24, 46, 12, 7, '#9fb0c0'))}
    ${mbSil(mbE(6, 22, 42, 28, '#b8c6d2'), `<circle cx="-26" cy="8" r="27" fill="#b8c6d2"/>`, mbE(-18, 46, 13, 8, '#b8c6d2'),
      mbR(-42, 28, 6, 16, '#fff'), mbR(-28, 30, 6, 16, '#fff'), mbE(-42, 22, 12, 10, '#e6dccf'), mbE(-28, 24, 12, 10, '#e6dccf'))}
    ${[[-46, 20], [-40, 26], [-30, 22], [-24, 28]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.6" fill="#7a6a5e"/>`).join('')}
    ${mbE(-36, 14, 5, 3.6, MB_OL)}
    ${[[16, 6, 4], [30, 16, 3.5], [8, 22, 3]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#8e9cab"/>`).join('')}${mbE(4, 36, 24, 9, '#dde6ee')}
    ${mbEye(-40, 0, 6.5)}${mbEye(-22, -2, 6)}${mbBlush(-50, 10)}${mbBlush(-12, 10)}`,
  // Floetusk: a bigger walrus carrying a slab of sea ice on its back, with longer tusks and rocky patches
  floetusk: () => `${mbSil(mbP('M50 30 Q82 20 92 36 Q80 52 54 48Z', '#7d8e9e'), mbE(34, 58, 16, 8, '#7d8e9e'))}
    ${mbSil(mbE(10, 22, 58, 36, '#9fb0c0'), `<circle cx="-40" cy="2" r="34" fill="#9fb0c0"/>`, mbE(-30, 56, 18, 9, '#9fb0c0'),
      mbP('M-16 -20 L8 -38 L58 -30 L70 -8 L44 4 L-6 -2Z', '#d4f2ff'),
      mbP('M-62 24 L-60 58 L-52 26Z', '#fff'), mbP('M-42 26 L-40 60 L-32 28Z', '#fff'),
      mbE(-58, 18, 15, 12, '#e6dccf'), mbE(-40, 20, 15, 12, '#e6dccf'))}
    <path d="M-16 -20 L8 -38 L58 -30 L44 -18Z" fill="#f0fbff"/><path d="M14 -26 L34 -22 M40 -14 L56 -16" stroke="#9fdcf5" stroke-width="2.6" stroke-linecap="round"/>
    ${[[-62, 16], [-54, 22], [-44, 16], [-36, 24]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.8" fill="#7a6a5e"/>`).join('')}
    ${mbE(-50, 8, 6, 4.2, MB_OL)}
    <path d="M10 14 L26 10 L34 22 L22 30 L8 26Z M48 10 L60 14 L58 26 L46 24Z" fill="#7d8a96"/>${mbE(4, 46, 34, 10, '#c8d4de')}
    ${mbEye(-56, -12, 7)}${mbEye(-36, -14, 6.5)}${brow(-65, -24, -48, -21, 3.4)}${brow(-42, -23, -27, -26, 3.4)}`,
  // Glacitusk: a huge walrus with long crystal tusks, a back crusted with glacier ice and rock, and a heavy whiskered muzzle
  glacitusk: () => `${mbSil(mbP('M70 30 Q110 18 122 38 Q108 60 74 56Z', '#6e8094'), mbE(48, 70, 20, 10, '#6e8094'),
      ...[[-10, -42, -4, -84], [12, -48, 22, -96], [34, -44, 50, -84], [56, -32, 76, -62]].map(([x, y, tx, ty]) => mbP(`M${x - 12} ${y + 8} L${tx} ${ty} L${x + 12} ${y + 10}Z`, '#8fe0ff')))}
    ${[[-10, -42, -4, -84], [12, -48, 22, -96], [34, -44, 50, -84]].map(([x, y, tx, ty]) => `<path d="M${x - 2} ${y} L${tx} ${ty + 12} L${x + 6} ${y + 2}Z" fill="#d9f6ff"/>`).join('')}
    ${mbSil(mbE(14, 22, 76, 46, '#8a9caf'), `<circle cx="-56" cy="-2" r="42" fill="#8a9caf"/>`, mbE(-40, 66, 22, 10, '#8a9caf'),
      mbP('M-30 -36 Q20 -58 80 -30 Q90 -12 84 4 Q40 -26 -20 -18Z', '#6b7684'),
      mbP('M-86 26 L-88 86 L-74 30Z', '#bff0ff'), mbP('M-60 30 L-56 90 L-46 30Z', '#bff0ff'),
      mbE(-80, 18, 19, 15, '#e0d6c8'), mbE(-56, 20, 19, 15, '#e0d6c8'))}
    <path d="M-84 34 L-85 74 M-56 34 L-54 78" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>
    ${[[-88, 14], [-78, 22], [-66, 14], [-56, 24], [-46, 16]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2" fill="#6a5a4e"/>`).join('')}
    ${mbE(-70, 6, 7, 5, MB_OL)}
    <path d="M0 -26 L14 -36 L30 -30 M50 -32 L64 -24" stroke="#4a5462" stroke-width="3" fill="none" stroke-linecap="round"/>
    ${mbE(8, 48, 50, 14, '#b6c4d0')}
    ${mbEye(-74, -18, 7.5, '#d9f6ff')}${mbEye(-50, -20, 7, '#d9f6ff')}${brow(-86, -32, -64, -28, 5)}${brow(-58, -29, -38, -33, 5)}`,
  // Flurrby: a round snowball of fluff with little ears, an icy blue nose, frosty cheeks and stubby arms
  flurrby: () => `${mbSil(mbE(-14, 48, 11, 6, '#cfdbe6'), mbE(14, 48, 11, 6, '#cfdbe6'),
      ...[[0, 6, 38], [-30, -16, 13], [-12, -32, 14], [12, -32, 14], [30, -14, 13], [36, 12, 12], [26, 32, 12], [-26, 32, 12], [-36, 12, 12]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#f4f8fc"/>`),
      `<circle cx="-24" cy="-40" r="9" fill="#f4f8fc"/>`, `<circle cx="22" cy="-40" r="9" fill="#f4f8fc"/>`,
      mbE(-44, 14, 9, 8, '#f4f8fc'), mbE(44, 10, 9, 8, '#f4f8fc'))}
    <circle cx="-24" cy="-40" r="4.5" fill="#bfe6f6"/><circle cx="22" cy="-40" r="4.5" fill="#bfe6f6"/>
    <path d="M-20 -22 q4 -6 8 0 M8 -24 q4 -6 8 0" stroke="#dce6f0" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    ${mbE(-4, 6, 5, 4, '#4fc3e8')}<path d="M-4 9 V14 M-10 16 Q-4 20 2 16" stroke="${MB_OL}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    ${mbEye(-16, -6, 7)}${mbEye(8, -8, 6.5)}<ellipse cx="-26" cy="10" rx="6" ry="3.6" fill="#8fd8f6" opacity=".6"/><ellipse cx="18" cy="8" rx="6" ry="3.6" fill="#8fd8f6" opacity=".6"/>`,
  // Yetitan: a towering shaggy yeti with a blue-grey face, curled ice horns, huge arms and frost on its fur
  yetitan: () => `${mbSil(mbR(-28, 30, 30, 50, '#dfe7ef'), mbR(28, 30, 30, 50, '#dfe7ef'), mbE(-30, 80, 22, 9, '#8fb4d4'), mbE(30, 80, 22, 9, '#8fb4d4'),
      )}${rope('M50 -52 Q84 -24 80 22', '#dfe7ef', 36)}${mbSil(mbE(82, 36, 20, 16, '#8fb4d4'))}
    ${mbSil(mbP('M-62 -54 Q-74 -10 -60 34 L-52 22 L-44 40 L-34 26 L-24 44 L-12 28 L0 46 L12 28 L24 44 L34 26 L44 40 L52 22 L60 34 Q74 -10 62 -54 Q0 -84 -62 -54Z', '#f4f8fc'),
      `<circle cx="-6" cy="-86" r="34" fill="#f4f8fc"/>`,
      mbTube(-28, -110, -56, -128, -62, -100, 8, 5, '#9fe6ff', 12), mbTube(16, -112, 44, -132, 52, -104, 8, 5, '#9fe6ff', 12),
      )}${rope('M-50 -52 Q-86 -24 -84 22', '#f4f8fc', 38)}${mbSil(mbE(-86, 36, 21, 17, '#8fb4d4'))}
    <path d="M-30 -96 Q-6 -108 18 -96 Q22 -64 -6 -58 Q-34 -64 -30 -96Z" fill="#8fb4d4"/>
    <path d="M-96 34 l-4 10 M-86 40 l-2 10 M-76 34 l0 10" stroke="#5e7e9e" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M-40 -30 l8 12 l6 -10 l8 12 M20 -36 l8 12 l6 -10 M-20 2 l6 10 l6 -10" stroke="#c8d8e6" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M-60 -118 l6 -2 M-50 -124 l4 4 M40 -124 l6 2" stroke="#d9f6ff" stroke-width="2.4" stroke-linecap="round"/>
    ${mbE(-6, -76, 5, 3.6, '#4a6a8e')}<path d="M-18 -66 Q-6 -60 6 -66" stroke="${MB_OL}" stroke-width="3" fill="none" stroke-linecap="round"/>${fangs([[-14, -65], [2, -65]], 1.4)}
    ${mbEye(-18, -86, 7, '#e6f6ff')}${mbEye(6, -88, 6.5, '#e6f6ff')}${brow(-28, -98, -10, -94, 4.6)}${brow(-2, -95, 14, -99, 4.6)}`,
  // Hoarlarva: a frosty caterpillar with ice-spiked segments, little feet and frost-tipped antennae
  hoarlarva: () => `${rope('M-42 -6 Q-50 -22 -46 -32', '#6a8ea8', 3)}${rope('M-28 -8 Q-28 -24 -20 -32', '#6a8ea8', 3)}${mbSil(...[[-6, 20, 17], [16, 22, 16], [36, 22, 15], [54, 18, 13]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#cfe8f4"/>`),
      ...[[-6, 4], [16, 6], [36, 8], [54, 6]].map(([x, y]) => mbP(`M${x - 6} ${y + 2} L${x} ${y - 14} L${x + 6} ${y + 2}Z`, '#8fd8f6')),
      ...[-6, 16, 36].map(x => mbE(x, 38, 5, 4, '#a8cfe0')),
      `<circle cx="-34" cy="12" r="22" fill="#e4f4fb"/>`,
      `<circle cx="-46" cy="-34" r="4" fill="#bff0ff"/>`, `<circle cx="-20" cy="-34" r="4" fill="#bff0ff"/>`)}
    ${[[-6, 22], [16, 24], [36, 24]].map(([x, y]) => `<path d="M${x - 8} ${y} Q${x} ${y - 6} ${x + 8} ${y}" stroke="#a8d8ec" stroke-width="2.4" fill="none"/>`).join('')}
    ${flake(54, 18, 5, '#8fd8f6', 2)}
    ${mbEye(-42, 8, 6.5)}${mbEye(-26, 6, 6)}${mouth(-35, 22, 4.5, 2.2)}${mbBlush(-48, 18)}${mbBlush(-22, 18)}`,
  // Rimemoth: a moth with faceted crystal wings, a fluffy frost collar and feathery antennae
  rimemoth: () => `${rope('M-12 -46 Q-28 -66 -40 -72', '#6a8ea8', 3)}${rope('M2 -46 Q10 -66 22 -74', '#6a8ea8', 3)}${mbSil(mbP('M8 -6 L60 -60 L106 -52 L92 -10 L40 10Z', '#a8e4f8'), mbP('M12 8 L64 18 L76 54 L38 52Z', '#a8e4f8'))}
    <path d="M28 -10 L62 -48 L92 -44 L80 -14Z M30 14 L60 22 L66 44 L40 42Z" fill="#d9f6ff"/><path d="M44 -12 L72 -46 M60 -10 L88 -40 M42 22 L56 44" stroke="#7fd3f2" stroke-width="2" stroke-linecap="round"/>
    ${mbSil(mbP('M-8 -6 L-56 -66 L-100 -60 L-88 -14 L-38 8Z', '#c2ecfb'), mbP('M-10 10 L-58 20 L-68 54 L-32 50Z', '#c2ecfb'),
      mbE(0, 12, 14, 34, '#e4eef6'), ...[[-10, -14], [0, -20], [10, -14], [-12, -2], [12, -2]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="#ffffff"/>`),
      `<circle cx="-4" cy="-32" r="17" fill="#e4eef6"/>`)}
    <path d="M-24 -6 L-52 -56 L-88 -52 L-78 -16Z M-28 14 L-54 22 L-58 44 L-34 42Z" fill="#e6f9ff"/><path d="M-36 -10 L-66 -50 M-54 -10 L-82 -42 M-38 22 L-50 42" stroke="#8fd8f6" stroke-width="2" stroke-linecap="round"/>
    <path d="M-24 -62 l-6 -6 M-32 -68 l-4 -8 M14 -64 l4 -8 M20 -70 l8 -4" stroke="#6a8ea8" stroke-width="2.2" stroke-linecap="round"/>
    ${[[-6, 22], [-6, 34]].map(([x, y]) => `<path d="M${x - 8} ${y} Q${x} ${y + 4} ${x + 8} ${y}" stroke="#b8cede" stroke-width="2.4" fill="none"/>`).join('')}
    ${mbEye(-12, -34, 6.5, '#e6f8ff')}${mbEye(4, -36, 6, '#e6f8ff')}${mouth(-4, -22, 3.5, 2.2)}`,
  // Flakelet: a living snowflake: six branching crystal arms around a round face
  flakelet: () => { const arms = [0, 60, 120, 180, 240, 300].map(a => `<g transform="rotate(${a})"><path d="M0 -20 V-58 M0 -34 L-12 -44 M0 -34 L12 -44 M0 -48 L-8 -56 M0 -48 L8 -56" stroke-linecap="round" fill="none"/></g>`).join('');
    return `<g transform="translate(0 -4)"><g stroke="${MB_OL}" stroke-width="15">${arms}</g><g stroke="#9fdcf5" stroke-width="8">${arms}</g>
      <circle r="26" fill="#eaf8ff" stroke="${MB_OL}" stroke-width="3.5"/>${[0, 60, 120, 180, 240, 300].map(a => `<circle cx="${(Math.sin(a * Math.PI / 180) * 58).toFixed(1)}" cy="${(-Math.cos(a * Math.PI / 180) * 58).toFixed(1)}" r="4" fill="#ffffff" stroke="${MB_OL}" stroke-width="2"/>`).join('')}
      ${mbEye(-9, -4, 6.5)}${mbEye(8, -5, 6)}${mouth(-1, 10, 4, 2.2)}${mbBlush(-16, 6)}${mbBlush(15, 5)}</g>`; },
};

// ---- batch 6: Leaf ----
// Leaf batch. Every monster faces left.
const leafP = (x, y, len, w, ang, f) => `<g transform="translate(${x} ${y}) rotate(${ang})">${mbP(`M0 0 Q${w} ${-len / 2} 0 ${-len} Q${-w} ${-len / 2} 0 0Z`, f)}</g>`;
const LEAF = {
  // Budbug: a round beetle whose shell is a closed green bud, with stubby legs and a leaf antenna
  budbug: () => `${mbSil(...[[-18, 40], [2, 42], [22, 40]].map(([x, y]) => mbTube(x, 24, x - 6, 34, x - 10, y, 4, 3.4, '#3d6b2a', 6)),
      mbE(10, 14, 34, 28, '#5cb83e'), `<circle cx="-26" cy="14" r="19" fill="#8fcf5e"/>`,
      mbTube(-30, -2, -40, -20, -34, -30, 2.6, 2.2, '#3d6b2a', 8), leafP(-34, -30, 18, 8, -30, '#8fdc5a'))}
    <path d="M10 -14 Q-2 14 10 40 M10 -14 Q24 14 10 40" stroke="#3e8a2c" stroke-width="3" fill="none"/>
    <path d="M10 -14 Q4 -22 12 -26 Q20 -20 10 -14Z" fill="#f28ab0" stroke="${MB_OL}" stroke-width="2.4"/>
    ${mbEye(-34, 10, 6.5)}${mbEye(-18, 8, 6)}${mouth(-27, 24, 4, 2.2)}${mbBlush(-40, 20)}`,
  // Twigwing: an upright mantis nymph with twig limbs, leaf wings folded on its back and small leaf scythes
  twigwing: () => `${mbSil(mbTube(14, 24, 26, 44, 28, 70, 4.5, 4, '#7a5a34', 8), mbTube(0, 26, -4, 48, -10, 70, 4.5, 4, '#7a5a34', 8),
      leafP(20, -8, 56, 16, 64, '#9ad25a'), leafP(16, -2, 50, 14, 82, '#7fc04a'))}
    <path d="M22 -10 L64 10 M18 -4 L64 4" stroke="#4e8a2e" stroke-width="2.4" stroke-linecap="round"/>
    ${mbSil(`<g transform="rotate(-24 8 8)">${mbE(8, 8, 15, 30, '#6cc04a')}</g>`, mbE(24, 36, 18, 14, '#6cc04a'),
      mbTube(-4, -14, -26, -10, -34, -26, 4.5, 4, '#7a5a34', 8), leafP(-34, -26, 28, 8, -60, '#9ad25a'),
      mbP('M-8 -38 L-44 -48 L-42 -30 L-14 -22Z', '#8fd85a'), `<circle cx="-18" cy="-38" r="17" fill="#8fd85a"/>`,
      mbTube(-24, -54, -32, -70, -24, -78, 2.2, 2, '#4e8a2e', 8), mbTube(-12, -54, -10, -70, 0, -78, 2.2, 2, '#4e8a2e', 8))}
    ${mbEye(-28, -40, 6.5)}${mbEye(-12, -42, 6)}${mouth(-26, -26, 3.5, 2.2)}`,
  // Mantiblade: a tall mantis with long leaf-blade arms raised, wide leaf wings and a tri-point crest
  mantiblade: () => `${mbSil(mbTube(20, 30, 40, 58, 46, 86, 5.5, 5, '#5c4024', 8), mbTube(2, 34, 0, 60, -8, 86, 5.5, 5, '#5c4024', 8),
      mbP('M20 -30 Q90 -110 150 -96 Q120 -70 140 -44 Q90 -40 30 -6Z', '#a6e06a'), mbP('M22 -14 Q96 -40 140 -10 Q110 4 124 30 Q70 18 26 4Z', '#7cc24a'))}
    <path d="M30 -20 Q90 -80 138 -90 M60 -46 L74 -36 M86 -66 L100 -56 M28 -6 Q90 -16 132 0" stroke="#4e8a2e" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    ${mbSil(`<g transform="rotate(-28 6 4)">${mbE(6, 4, 18, 44, '#4ea83a')}</g>`, mbE(28, 46, 26, 18, '#4ea83a'),
      mbTube(-10, -26, -44, -32, -52, -66, 6, 5, '#4ea83a', 8), mbP('M-46 -70 Q-90 -100 -118 -52 Q-112 -40 -106 -46 Q-92 -72 -54 -58Z', '#9ad25a'),
      mbTube(-2, -16, -40, -4, -58, -28, 6, 5, '#4ea83a', 8), mbP('M-52 -32 Q-100 -54 -128 -8 Q-122 4 -116 -2 Q-100 -30 -60 -20Z', '#9ad25a'),
      mbP('M-18 -58 L-62 -70 L-58 -46 L-24 -40Z', '#7cd04e'), `<circle cx="-28" cy="-60" r="22" fill="#7cd04e"/>`,
)}${rope('M-36 -78 Q-46 -100 -62 -108', '#2f7a2a', 3)}${rope('M-22 -80 Q-20 -104 -8 -114', '#2f7a2a', 3)}
    <path d="M-60 -72 Q-90 -88 -110 -54 M-62 -32 Q-96 -44 -120 -8" stroke="#4e8a2e" stroke-width="2.4" fill="none" stroke-linecap="round"/>${[[-70,-74],[-84,-76],[-96,-70],[-72,-34],[-86,-36],[-100,-28]].map(([x,y])=>`<path d="M${x} ${y+6} l-3 6" stroke="#4e8a2e" stroke-width="2.2" stroke-linecap="round"/>`).join('')}
    ${mbEye(-40, -62, 7.5, '#f4ffb0')}${mbEye(-20, -64, 7, '#f4ffb0')}${brow(-50, -76, -32, -70, 4)}${brow(-26, -72, -10, -78, 4)}`,
  // Snapling: a small flytrap sprout in a clay-root base: one green trap head with soft spikes and two leaves
  snapling: () => `${mbSil(mbE(0, 44, 26, 12, '#8a5a34'), mbTube(0, 40, 4, 20, -2, 0, 6, 5, '#4e9a36', 8),
      leafP(0, 30, 30, 10, 60, '#6cc04a'), leafP(0, 32, 28, 10, -64, '#6cc04a'),
      mbP('M-30 -6 Q-20 -40 14 -34 Q28 -26 24 -8Z', '#6cc04a'), mbP('M-30 -4 Q-18 18 12 14 Q26 6 24 -6Z', '#6cc04a'))}
    <path d="M-28 -6 Q-2 -14 24 -6 Q-2 2 -28 -6Z" fill="#e8506a" stroke="${MB_OL}" stroke-width="2.4"/>
    ${[-20, -10, 0, 10].map(x => `<path d="M${x} -10 l2 -5 l2 5" fill="#fff" stroke="${MB_OL}" stroke-width="1.4"/>`).join('')}
    <path d="M-14 46 Q-2 50 10 46" stroke="#6a4224" stroke-width="2.4" fill="none"/>
    ${mbEye(-6, -24, 6.5)}${mbEye(10, -24, 6)}`,
  // Snapjaw: a bigger flytrap walking on root legs, with a toothy trap head and two small trap pods at its sides
  snapjaw: () => `${mbSil(mbTube(-8, 30, -18, 50, -24, 68, 6, 5, '#7a5030', 8), mbTube(12, 30, 18, 52, 26, 68, 6, 5, '#7a5030', 8),
      mbTube(30, 10, 54, 0, 62, -20, 5, 4, '#4e9a36', 8), mbP('M50 -22 Q62 -44 80 -34 Q74 -14 62 -14Z', '#6cc04a'),
      mbE(4, 18, 26, 24, '#4e9a36'), leafP(-10, 24, 34, 12, -76, '#6cc04a'),
      mbP('M-52 -18 Q-36 -70 16 -60 Q36 -48 30 -20Z', '#6cc04a'), mbP('M-52 -16 Q-36 18 10 14 Q32 6 30 -18Z', '#6cc04a'))}
    <path d="M-50 -18 Q-10 -30 30 -18 Q-10 -6 -50 -18Z" fill="#e8506a" stroke="${MB_OL}" stroke-width="2.6"/>
    ${[-40, -28, -16, -4, 8, 20].map(x => `<path d="M${x} -23 l3 -8 l3 8 M${x} -13 l3 8 l3 -8" fill="#fff" stroke="${MB_OL}" stroke-width="1.6"/>`).join('')}
    ${[[-44, -50], [-20, -66], [6, -62], [-48, 10], [-20, 18]].map(([x, y]) => `<path d="M${x} ${y} l-4 -8" stroke="#3e8a2c" stroke-width="3" stroke-linecap="round"/>`).join('')}
    ${mbEye(-24, -40, 7)}${mbEye(-4, -42, 6.5)}${brow(-34, -52, -18, -48, 3.4)}${brow(-10, -50, 4, -54, 3.4)}`,
  // Snaptrap: a hulking flytrap beast: a huge jaw head, vine arms ending in trap hands, thick root legs and leaves on its back
  snaptrap: () => `${mbSil(mbTube(-20, 40, -32, 64, -40, 88, 10, 9, '#6a4224', 8), mbTube(20, 40, 28, 64, 38, 88, 10, 9, '#6a4224', 8),
      leafP(40, 0, 70, 22, 50, '#4e9a36'), leafP(30, -10, 70, 22, 20, '#5cae3e'),
      mbTube(40, 6, 80, -4, 92, -40, 8, 7, '#3e8a2c', 8), mbP('M80 -44 Q90 -76 118 -62 Q112 -34 94 -32Z', '#6cc04a'),
      mbE(0, 22, 46, 38, '#3e8a2c'),
      mbTube(-30, 20, -70, 30, -90, 0, 8, 7, '#3e8a2c', 8), mbP('M-80 -6 Q-104 -30 -122 -10 Q-112 12 -90 8Z', '#6cc04a'),
      mbP('M-78 -40 Q-60 -122 16 -108 Q50 -92 42 -44Z', '#5cb83e'), mbP('M-78 -36 Q-58 20 8 12 Q44 2 42 -44Z', '#5cb83e'))}
    <path d="M-76 -40 Q-16 -58 42 -42 Q-16 -22 -76 -40Z" fill="#d83c5a" stroke="${MB_OL}" stroke-width="3"/>
    ${[-66, -52, -38, -24, -10, 4, 18].map(x => `<path d="M${x} -46 l4 -11 l4 11 M${x} -32 l4 11 l4 -11" fill="#fff" stroke="${MB_OL}" stroke-width="1.8"/>`).join('')}
    ${mbEye(-40, -74, 8, '#f4ffb0')}${mbEye(-14, -78, 7.5, '#f4ffb0')}${brow(-54, -90, -30, -84, 5)}${brow(-22, -88, 0, -94, 5)}`,
  // Shroomlet: a small mushroom with a spotted purple cap, a pale stem body and tiny feet
  shroomlet: () => `${mbSil(mbE(-10, 46, 9, 5, '#d8c8b0'), mbE(10, 46, 9, 5, '#d8c8b0'), mbR(0, -6, 36, 54, '#f0e4cc'),
      mbP('M-42 0 Q-40 -46 0 -50 Q40 -46 42 0 Q0 8 -42 0Z', '#8a5ac8'))}
    ${[[-22, -26, 6], [4, -36, 7], [22, -18, 5], [-6, -12, 4]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#d8c4ff"/>`).join('')}
    <path d="M-38 2 Q0 10 38 2" stroke="#6a3ea8" stroke-width="3" fill="none"/>
    ${mbEye(-10, 18, 6)}${mbEye(6, 18, 5.5)}${mouth(-2, 30, 3.5, 2.2)}${mbBlush(-16, 28)}${mbBlush(12, 28)}`,
  // Fungaloo: a big mushroom creature with a wide glowing cap, gill fringe, stout arms and smaller mushrooms on its back
  fungaloo: () => `${mbSil(mbR(24, -14, 14, 30, '#e4d6bc'), mbP('M6 -26 Q10 -56 34 -58 Q56 -54 54 -26Z', '#6a3ea8'),
      mbR(-16, 64, 22, 38, '#d8c8b0'), mbR(18, 64, 22, 38, '#d8c8b0'), mbE(0, 34, 40, 44, '#ece0c8'),
      mbTube(-32, 24, -54, 40, -58, 62, 9, 8, '#ece0c8', 8), mbTube(30, 24, 52, 40, 56, 60, 9, 8, '#ece0c8', 8),
      mbP('M-82 -10 Q-80 -94 0 -100 Q80 -94 82 -10 Q0 4 -82 -10Z', '#5a2e98'))}
    ${[[-46, -50, 10], [-6, -72, 12], [36, -44, 9], [-16, -32, 6], [60, -24, 6], [-64, -20, 5]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#9fffd8" opacity=".9"/><circle cx="${x}" cy="${y}" r="${r * 0.45}" fill="#e8fff6"/>`).join('')}
    <path d="M-74 -6 Q0 12 74 -6" stroke="#3e1e70" stroke-width="3" fill="none"/>
    ${[-60, -44, -28, -12, 4, 20, 36, 52].map(x => `<path d="M${x} -2 l3 10 l3 -10" fill="#c8b8e8" stroke="${MB_OL}" stroke-width="1.6"/>`).join('')}
    ${[[30, -48, 4], [42, -38, 3]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#9fffd8"/>`).join('')}
    ${mbEye(-16, 22, 7.5, '#d8ffee')}${mbEye(8, 20, 7, '#d8ffee')}${brow(-26, 10, -8, 13, 3.6)}${brow(0, 12, 16, 8, 3.6)}${mouth(-4, 40, 5, 2.4)}`,
  // Padlet: a round tadpole wearing a lily pad as a cap, with a flicking tail
  padlet: () => `${mbSil(mbP('M20 14 Q50 0 70 14 Q56 20 66 34 Q42 30 20 26Z', '#4fb08a'), mbE(-4, 18, 30, 24, '#5cc09a'),
      mbP('M-36 -2 Q-34 -26 -2 -28 Q30 -26 32 -4 L4 -10Z', '#4caf3f'))}
    <path d="M4 -10 L-2 -26" stroke="${MB_OL}" stroke-width="2.4"/><path d="M-20 -10 Q-4 -22 18 -12" stroke="#3e8a2c" stroke-width="2.4" fill="none"/>
    <circle cx="-14" cy="-26" r="6" fill="#f8b8d8" stroke="${MB_OL}" stroke-width="2.2"/><circle cx="-14" cy="-26" r="2.4" fill="#ffe27a"/>
    ${mbE(-6, 30, 18, 9, '#c8f0dc')}
    ${mbEye(-20, 12, 6.5)}${mbEye(-2, 10, 6)}${mouth(-12, 24, 3.5, 2.2)}${mbBlush(-28, 22)}`,
  // Lilytoad: a broad toad with a lily pad on its back, a big pink lily flower, webbed feet and spotted skin
  lilytoad: () => `${mbSil(mbE(50, 50, 22, 10, '#4f9a6e'), mbTube(30, 26, 56, 30, 54, 48, 10, 8, '#4f9a6e', 8),
      mbE(0, 22, 58, 36, '#5cb07a'), mbE(-38, 52, 18, 9, '#5cb07a'), mbTube(-28, 34, -40, 42, -40, 50, 8, 7, '#5cb07a', 6),
      mbE(-34, -8, 30, 24, '#5cb07a'), `<circle cx="-48" cy="-28" r="12" fill="#5cb07a"/>`, `<circle cx="-24" cy="-30" r="12" fill="#5cb07a"/>`,
      mbP('M-6 -6 Q-4 -40 34 -40 Q66 -34 66 -6 Q30 4 18 -4Z', '#4caf3f'),
      ...[0, 72, 144, 216, 288].map(a => `<g transform="translate(28 -40) rotate(${a})">${mbE(0, -12, 8, 13, '#f8a8cc')}</g>`))}
    <path d="M18 -4 L26 -26 M30 -38 Q48 -30 58 -14" stroke="#3e8a2c" stroke-width="2.4" fill="none"/>
    <circle cx="28" cy="-40" r="6" fill="#ffe27a" stroke="${MB_OL}" stroke-width="2"/>
    ${mbE(-14, 34, 34, 14, '#d8f0c0')}${[[16, 10], [36, 18], [-6, 2]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="#3e8a5a"/>`).join('')}
    <path d="M-62 -2 Q-36 12 -10 0" stroke="${MB_OL}" stroke-width="2.8" fill="none" stroke-linecap="round"/>
    ${mbEye(-48, -30, 7)}${mbEye(-24, -32, 6.5)}${mbBlush(-58, -12)}${mbBlush(-16, -14)}`,
  // Cottonkid: a small lamb-like creature with a cotton-boll fleece, a leafy calyx collar and a green face
  cottonkid: () => `${mbSil(mbR(-14, 34, 9, 22, '#6a8a3a'), mbR(16, 34, 9, 22, '#6a8a3a'),
      ...[[0, 4, 26], [-20, -10, 15], [2, -20, 16], [22, -8, 15], [26, 14, 13], [-22, 16, 13]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fbf8f0"/>`),
      leafP(-30, 0, 18, 8, -120, '#6cc04a'), leafP(-30, 4, 18, 8, -60, '#6cc04a'), `<circle cx="-34" cy="2" r="15" fill="#9ccf6a"/>`)}
    <path d="M-6 -6 q6 -6 12 0 M10 6 q6 -6 12 0" stroke="#e4dccc" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    ${mbEye(-40, -2, 5.5)}${mbEye(-28, -4, 5)}${mouth(-35, 8, 3, 2)}${mbBlush(-44, 6)}`,
  // Fluffloom: a big cloud of cotton fleece on leafy legs, with a cotton crown, a leafy mane and cotton tufts drifting off it
  fluffloom: () => `${mbSil(mbR(-30, 44, 14, 40, '#5c7a30'), mbR(26, 44, 14, 40, '#5c7a30'),
      ...[[0, 4, 46], [-38, -16, 24], [-8, -38, 26], [26, -30, 26], [48, -4, 24], [42, 26, 22], [-36, 24, 22], [6, 34, 24]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fbf8f0"/>`),
      ...[-150, -110, -70, -30].map(a => leafP(-58, -6, 28, 10, a, '#5cae3e')), `<circle cx="-60" cy="-6" r="22" fill="#8cc45a"/>`,
      `<circle cx="-56" cy="-34" r="9" fill="#fbf8f0"/>`, `<circle cx="-70" cy="-30" r="7" fill="#fbf8f0"/>`)}
    ${[[70, -50, 7], [84, -34, 5], [62, -66, 4]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fbf8f0" stroke="${MB_OL}" stroke-width="2.2"/>`).join('')}
    <path d="M-20 -24 q8 -8 16 0 M12 -14 q8 -8 16 0 M-8 14 q8 -8 16 0 M24 20 q8 -8 16 0" stroke="#e4dccc" stroke-width="2.8" fill="none" stroke-linecap="round"/>
    ${mbEye(-68, -8, 6.5)}${mbEye(-52, -10, 6)}${mouth(-60, 4, 3.5, 2.2)}${mbBlush(-74, 2)}${mbBlush(-46, 0)}`,
  // Acornutt: a sturdy acorn with a textured cap, a sprouting leaf, stubby arms and a determined face
  acornutt: () => `${rope('M-26 10 Q-40 16 -42 30', '#c88a46', 9)}${rope('M26 10 Q40 16 42 30', '#c88a46', 9)}${mbSil(mbE(-12, 48, 10, 6, '#7a4e24'), mbE(12, 48, 10, 6, '#7a4e24'),
      mbP('M-32 -4 Q-34 44 0 48 Q34 44 32 -4Z', '#c88a46'),
      mbP('M-40 -2 Q-40 -38 0 -40 Q40 -38 40 -2 Q0 6 -40 -2Z', '#8a5a2c'), mbTube(0, -40, 2, -50, 8, -56, 3, 2.6, '#6a4224', 6),
      leafP(6, -54, 26, 10, 50, '#6cc04a'))}
    ${[[-26, -12], [-12, -20], [4, -22], [20, -16], [-18, -28], [12, -30]].map(([x, y]) => `<path d="M${x - 5} ${y} l5 -4 l5 4" stroke="#6a4224" stroke-width="2.2" fill="none"/>`).join('')}
    <path d="M14 -58 L22 -66" stroke="#3e8a2c" stroke-width="2" stroke-linecap="round"/>
    ${mbE(-6, 30, 16, 8, '#dca46a')}
    ${mbEye(-14, 10, 6.5)}${mbEye(4, 8, 6)}${brow(-22, 0, -8, 3, 3)}${brow(-2, 2, 10, -1, 3)}${mouth(-6, 22, 3.5, 2.2)}`,
};

// ---- batch 7: Spark ----
// Spark batch. Every monster faces left.
const bolt = (x, y, s, f) => mbP(`M${x} ${y} l${6 * s} ${-14 * s} l${-2 * s} ${10 * s} l${8 * s} ${-2 * s} l${-6 * s} ${14 * s} l${2 * s} ${-10 * s}Z`, f);
const zig = (pts, c, w) => `<path d="M${pts.map(p => p.join(' ')).join(' L')}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
const SPARK = {
  // Joltbun: a round yellow bunny with zigzag-tipped ears, a lightning tuft and a puffy blue tail
  joltbun: () => `${mbSil(`<circle cx="32" cy="22" r="11" fill="#8fd8ff"/>`, mbE(-12, 46, 10, 6, '#e8a814'), mbE(14, 46, 10, 6, '#e8a814'),
      mbE(4, 22, 30, 26, '#f6c832'), `<circle cx="-14" cy="-2" r="23" fill="#f6c832"/>`,
      mbP('M-24 -20 Q-36 -58 -26 -66 Q-14 -54 -14 -22Z', '#f6c832'), mbP('M-6 -20 Q0 -56 14 -60 Q16 -44 4 -18Z', '#f6c832'))}
    <path d="M-27 -52 l4 -8 l2 6 l4 -6" stroke="#3a3a48" stroke-width="3" fill="none" stroke-linejoin="round"/><path d="M6 -48 l4 -8 l2 6 l4 -6" stroke="#3a3a48" stroke-width="3" fill="none" stroke-linejoin="round"/>
    ${bolt(-14, -22, 0.8, '#5cc8ff').replace('/>', ` stroke="${MB_OL}" stroke-width="2.2" stroke-linejoin="round"/>`)}
    ${mbE(-2, 30, 18, 10, '#fff2b8')}${mbE(-30, 4, 3, 2.4, '#f28ab0')}
    ${mbEye(-26, -6, 6.5)}${mbEye(-8, -8, 6)}${mbBlush(-32, 8)}${mbBlush(0, 6)}`,
  // Jolthare: a lean hare mid-hop with long lightning-bolt ears, a sparking scarf of fur and spring legs
  jolthare: () => `${mbSil(mbTube(22, 22, 54, 38, 40, 62, 9, 7, '#e8a814', 8), mbE(30, 64, 16, 6, '#e8a814'), `<circle cx="46" cy="0" r="12" fill="#8fd8ff"/>`,
      mbTube(-4, 26, -18, 44, -26, 60, 6, 5, '#f6c832', 8), mbE(-30, 62, 12, 5, '#e8a814'),
      `<g transform="rotate(-20 10 14)">${mbE(10, 14, 36, 24, '#f6c832')}</g>`, `<circle cx="-30" cy="-22" r="22" fill="#f6c832"/>`,
      mbP('M-36 -40 L-50 -74 L-40 -72 L-48 -104 L-28 -66 L-36 -68 L-26 -42Z', '#f6c832'), mbP('M-20 -40 L-14 -76 L-6 -72 L0 -104 L4 -64 L-4 -66 L-10 -38Z', '#f6c832'),
      mbP('M-14 -8 L-2 -24 L0 -10 L14 -22 L10 -2Z', '#fff2b8'))}
    <path d="M-42 -70 L-44 -90 M-4 -70 L-1 -92" stroke="#3a3a48" stroke-width="4" stroke-linecap="round"/>
    ${zig([[60, -2], [68, -10], [70, 2], [78, -6]], '#5cc8ff', 3)}${mbE(-50, -16, 3, 2.4, '#f28ab0')}
    ${mbEye(-40, -26, 6.5)}${mbEye(-24, -28, 6)}${brow(-48, -36, -34, -34, 3)}${mouth(-40, -10, 3.5, 2.2)}`,
  // Thunderjack: a big jackrabbit standing tall, lightning-bolt ears crackling, a storm-blue mane and a bolt-shaped tail
  thunderjack: () => `${mbSil(mbTube(24, 40, 62, 56, 50, 86, 14, 10, '#d89a10', 8), mbE(40, 88, 24, 8, '#d89a10'),
      mbP('M52 0 L84 -18 L78 -2 L100 -6 L70 26 L74 10Z', '#5cc8ff'),
      mbR(-10, 58, 18, 48, '#f0be22'), mbE(-16, 86, 18, 7, '#d89a10'),
      mbE(10, 22, 42, 46, '#f0be22'),
      mbTube(-24, 6, -50, 20, -54, 44, 7, 6, '#f0be22', 8),
      mbP('M-46 -34 Q-24 -60 10 -46 Q30 -20 14 4 Q-30 -4 -46 -34Z', '#4a8ad8'),
      `<circle cx="-36" cy="-44" r="28" fill="#f0be22"/>`,
      mbP('M-46 -66 L-66 -110 L-54 -108 L-66 -150 L-36 -100 L-46 -102 L-32 -68Z', '#f0be22'), mbP('M-24 -68 L-18 -114 L-8 -108 L-2 -150 L4 -100 L-6 -102 L-12 -66Z', '#f0be22'))}
    <path d="M-58 -106 L-62 -132 M-4 -106 L-1 -134" stroke="#2f5fae" stroke-width="5" stroke-linecap="round"/>
    ${zig([[-76, -136], [-84, -128], [-78, -122], [-88, -114]], '#5cc8ff', 3)}${zig([[8, -142], [18, -134], [12, -126], [22, -120]], '#5cc8ff', 3)}
    <path d="M-4 -26 L14 -34 L8 -18 L24 -24" stroke="#8ec8ff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    ${mbE(-6, 36, 26, 24, '#fff0b0')}${mbE(-60, -38, 3.6, 2.8, '#f28ab0')}
    ${mbEye(-50, -50, 7, '#e8f6ff')}${mbEye(-30, -52, 6.5, '#e8f6ff')}${brow(-60, -62, -42, -58, 4)}${brow(-36, -60, -20, -64, 4)}<path d="M-56 -28 Q-48 -22 -40 -28" stroke="${MB_OL}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`,
  // Coilet: a small yellow snake curled like a spring, with blue coil rings and a plug-prong tail
  coilet: () => `${mbSil(mbE(10, 34, 32, 14, '#e8b414'), mbE(16, 14, 24, 12, '#f0c42a'), mbP('M38 10 L54 4 L54 18Z', '#e8b414'),
      mbTube(-6, 22, -22, 6, -24, -14, 10, 9, '#f6cc36', 8), `<circle cx="-26" cy="-22" r="17" fill="#f6cc36"/>`)}
    <path d="M52 6 h8 M52 16 h8" stroke="#9aa6b4" stroke-width="3.4" stroke-linecap="round"/>
    ${[[-6, 32], [14, 36], [32, 32], [8, 14], [26, 12]].map(([x, y]) => `<path d="M${x} ${y - 10} Q${x + 5} ${y} ${x} ${y + 10}" stroke="#3a7ad8" stroke-width="3.4" fill="none"/>`).join('')}
    <path d="M-40 -16 L-48 -12 L-44 -10" stroke="#e8506a" stroke-width="2" fill="none" stroke-linecap="round"/>
    ${mbEye(-34, -26, 6)}${mbEye(-20, -28, 5.5)}${mbBlush(-36, -12)}`,
  // Voltcoil: a longer snake rearing up, its body wound with copper coil bands and sparks jumping between them
  voltcoil: () => `${mbSil(mbE(8, 48, 52, 16, '#e0aa14'), mbE(24, 26, 40, 14, '#e8b414'), mbP('M62 22 L84 12 L84 32Z', '#e0aa14'),
      mbTube(-10, 36, -30, 10, -34, -30, 14, 11, '#f0c42a', 10), mbP('M-50 -32 Q-34 -62 -12 -50 Q-8 -30 -22 -24Z', '#f0c42a'), `<circle cx="-38" cy="-38" r="20" fill="#f0c42a"/>`)}
    <path d="M82 14 h12 M82 30 h12" stroke="#9aa6b4" stroke-width="4" stroke-linecap="round"/>
    ${[[-22, 46], [4, 50], [30, 48], [52, 44], [12, 26], [38, 24], [-28, 20], [-32, 0]].map(([x, y]) => `<path d="M${x - 3} ${y - 12} Q${x + 4} ${y} ${x - 3} ${y + 12}" stroke="#c46a2a" stroke-width="5" fill="none" stroke-linecap="round"/>`).join('')}
    ${zig([[-2, 30], [6, 22], [2, 18], [10, 10]], '#5cc8ff', 2.6)}${zig([[44, 34], [50, 28], [46, 24], [54, 18]], '#5cc8ff', 2.6)}
    <path d="M-56 -30 L-66 -26 L-60 -22" stroke="#e8506a" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    ${mbEye(-46, -44, 6.5)}${mbEye(-30, -46, 6)}${brow(-54, -54, -40, -52, 3)}`,
  // Teslasp: a cobra with a tesla-coil hood, copper rings down its body, a glowing orb on its brow and lightning arcing over the hood
  teslasp: () => `${mbSil(mbE(10, 66, 70, 20, '#d49a10'), mbE(34, 40, 52, 16, '#e0aa14'), mbP('M84 34 L112 22 L112 48Z', '#d49a10'),
      mbTube(-6, 50, -30, 10, -34, -40, 18, 14, '#eab622', 10),
      mbP('M-34 -100 Q-90 -96 -80 -30 Q-70 4 -34 8 Q2 4 12 -30 Q22 -96 -34 -100Z', '#3a6ac8'))}
    <path d="M110 24 h14 M110 46 h14" stroke="#9aa6b4" stroke-width="5" stroke-linecap="round"/>
    <path d="M-34 -92 Q-74 -86 -68 -34 Q-60 -6 -34 -2 Q-8 -6 0 -34 Q6 -86 -34 -92Z" fill="#5c8ae8"/>
    ${[[-62, -70], [-66, -48], [-58, -24], [-6, -70], [-2, -48], [-10, -24]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#c46a2a" stroke="${MB_OL}" stroke-width="2"/>`).join('')}
    ${[[-18, 62], [12, 66], [42, 64], [70, 58], [20, 40], [50, 36], [-26, 30]].map(([x, y]) => `<path d="M${x - 4} ${y - 14} Q${x + 5} ${y} ${x - 4} ${y + 14}" stroke="#c46a2a" stroke-width="6" fill="none" stroke-linecap="round"/>`).join('')}
    
    
 ${mbSil(mbP('M-56 -62 Q-56 -84 -34 -86 Q-12 -84 -12 -62 Q-12 -36 -34 -30 Q-56 -36 -56 -62Z', '#eab622'))}
    <path d="M-56 -48 L-68 -44 L-60 -40" stroke="#e8506a" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    <circle cx="-34" cy="-80" r="5.5" fill="#bfe8ff" stroke="${MB_OL}" stroke-width="2.2"/><circle cx="-34" cy="-80" r="2.2" fill="#fff"/>
    ${mbE(-34, -42, 10, 6, '#fff0b0')}
    ${mbEye(-44, -62, 6.5, '#e8f6ff')}${mbEye(-24, -62, 6, '#e8f6ff')}${brow(-52, -72, -38, -69, 3.6)}${brow(-30, -69, -16, -72, 3.6)}`,
  // Zapeel: a small eel with a yellow back, a blue belly, a fin crest and spark spots along its sides
  zapeel: () => `${mbSil(mbTube(-26, 4, 20, 30, 62, 8, 15, 7, '#f0c42a', 12), mbP('M58 6 L80 -8 L76 10 L82 24Z', '#5cc8ff'),
      mbP('M-6 -6 Q14 -22 36 0 L22 6Z', '#5cc8ff'), `<circle cx="-34" cy="0" r="17" fill="#f0c42a"/>`)}
    <path d="M-30 14 Q10 40 54 18" stroke="#5cc8ff" stroke-width="6" fill="none" stroke-linecap="round"/>
    ${[[0, 16], [22, 22], [42, 14]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.6" fill="#ffffff" stroke="#3a7ad8" stroke-width="1.6"/>`).join('')}
    ${mbEye(-40, -4, 6)}${mbEye(-26, -6, 5.5)}${mouth(-40, 8, 3, 2)}`,
  // Ampereel: a long eel swimming in an S-curve, with a glowing fin along its back, battery-band rings and sparks at its tail
  ampereel: () => `${mbSil(mbTube(-50, -10, 0, 60, 90, 0, 22, 10, '#e8b414', 16), mbP('M86 -2 L122 -30 L114 0 L124 26Z', '#3a9ae8'),
      mbP('M-28 -26 Q10 -20 30 30 L16 34 Q0 0 -30 -10Z', '#5cc8ff'), mbP('M40 30 Q66 6 88 -18 L92 -4 Q70 22 48 40Z', '#5cc8ff'),
      `<circle cx="-62" cy="-18" r="28" fill="#f0c42a"/>`, mbP('M-74 -42 L-62 -60 L-54 -42Z', '#5cc8ff'))}
    <path d="M-54 8 Q-20 70 30 48 Q64 30 84 10" stroke="#8fd8ff" stroke-width="8" fill="none" stroke-linecap="round"/>
    ${[[-34, 8], [-10, 34], [22, 42], [52, 26], [74, 8]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="#ffffff" stroke="#3a7ad8" stroke-width="1.8"/>`).join('')}
    
    ${mbEye(-72, -24, 7)}${mbEye(-54, -26, 6.5)}${brow(-80, -36, -64, -32, 3.4)}<path d="M-84 -6 Q-72 2 -60 -4" stroke="${MB_OL}" stroke-width="2.6" fill="none" stroke-linecap="round"/>${fangs([[-80, -5], [-66, -4]], 1.2)}`,
  // Bulbuzz: a round bee whose body is a glowing light bulb, with a screw-base stinger and buzzing wings
  bulbuzz: () => `${mbSil(mbE(18, -26, 14, 20, '#dff4ff'), mbE(34, -18, 12, 16, '#dff4ff'), mbR(30, 22, 14, 18, '#9aa6b4'), mbP('M36 22 L48 26 L36 30Z', '#7a8694'),
      `<circle cx="0" cy="8" r="28" fill="#fff3a0"/>`)}
    <path d="M24 14 h12 M24 20 h12 M24 26 h12" stroke="#6a7684" stroke-width="2"/>
    <path d="M-6 -4 Q0 8 6 -4 Q12 8 18 -4" stroke="#f0a020" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M-28 0 Q-24 22 -8 34 M18 30 Q26 22 28 10" stroke="#3a3a48" stroke-width="5" fill="none" stroke-linecap="round" opacity=".7"/>
    ${mbSil(mbTube(-14, -16, -20, -32, -14, -40, 2.2, 2, '#3a3a48', 6), mbTube(-2, -18, 0, -34, 8, -40, 2.2, 2, '#3a3a48', 6))}
    <circle cx="-14" cy="-40" r="4" fill="#ffe27a" stroke="${MB_OL}" stroke-width="2"/><circle cx="8" cy="-40" r="4" fill="#ffe27a" stroke="${MB_OL}" stroke-width="2"/>
    ${mbEye(-14, 10, 6)}${mbEye(2, 8, 5.5)}${mbBlush(-20, 20)}${mbBlush(8, 18)}`,
  // Filamoth: a moth with a glowing bulb body, wings veined with filament wire, a screw-cap thorax and feather antennae
  filamoth: () => `${mbSil(mbP('M8 -10 L64 -70 L108 -58 L98 -16 L40 6Z', '#3a4e8a'), mbP('M10 6 L62 14 L76 50 L36 48Z', '#3a4e8a'))}
    ${zig([[20, -12], [44, -40], [56, -30], [76, -58], [88, -40], [100, -54]], '#ffe27a', 3)}${zig([[20, 8], [44, 20], [52, 32], [66, 44]], '#ffe27a', 3)}
    ${mbSil(mbP('M-8 -10 L-62 -76 L-106 -66 L-94 -16 L-40 8Z', '#4a62a8'), mbP('M-10 8 L-60 18 L-70 54 L-32 50Z', '#4a62a8'),
      mbE(0, 24, 20, 30, '#fff3a0'), mbR(0, -10, 20, 16, '#9aa6b4'), `<circle cx="-4" cy="-30" r="16" fill="#3a3a48"/>`,
      mbTube(-12, -42, -26, -64, -40, -72, 2.6, 2.2, '#3a3a48', 10), mbTube(2, -42, 10, -64, 24, -74, 2.6, 2.2, '#3a3a48', 10))}
    ${zig([[-20, -14], [-46, -46], [-58, -36], [-80, -64], [-92, -46], [-100, -60]], '#ffe27a', 3)}${zig([[-20, 10], [-44, 22], [-52, 34], [-64, 46]], '#ffe27a', 3)}
    <path d="M-8 -14 h16 M-8 -8 h16 M-8 -2 h16" stroke="#6a7684" stroke-width="2"/>
    <path d="M-6 16 Q0 28 6 16 Q10 28 14 16" stroke="#f0a020" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M-24 -62 l-6 -6 M-32 -68 l-4 -8 M14 -64 l4 -8 M20 -70 l8 -4" stroke="#3a3a48" stroke-width="2.2" stroke-linecap="round"/>
    ${mbEye(-12, -32, 6.5, '#ffe27a')}${mbEye(4, -34, 6, '#ffe27a')}`,
  // Ozonie: a small floating storm-cloud spirit with a crackling bolt tail and spark freckles
  ozonie: () => `${mbSil(bolt(-2, 50, 1.6, '#ffd23a'), ...[[0, 0, 26], [-26, 8, 17], [26, 8, 17], [-14, -18, 17], [14, -20, 18]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#a8b8d8"/>`))}
    <path d="M-30 18 Q0 30 30 18" stroke="#8090b4" stroke-width="3" fill="none" stroke-linecap="round"/>
    
    ${[[-22, -2], [20, -4], [-4, -30]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.4" fill="#ffe27a"/>`).join('')}
    ${mbEye(-10, 0, 6.5)}${mbEye(8, -2, 6)}${mouth(-1, 12, 3.5, 2.2)}`,
};

// ---- batch 8: Wind ----
// Wind batch. Every monster faces left.
const gust = (x, y, s, c) => `<path d="M${x} ${y} h${18 * s} a${6 * s} ${6 * s} 0 1 0 ${-6 * s} ${-6 * s} M${x + 6 * s} ${y + 8 * s} h${22 * s} a${5 * s} ${5 * s} 0 1 1 ${-5 * s} ${5 * s}" stroke="${c}" stroke-width="${3 * s}" fill="none" stroke-linecap="round"/>`;
const rope = (d, c, w) => `<path d="${d}" stroke="${MB_OL}" stroke-width="${w + 6}" fill="none" stroke-linecap="round"/><path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;
const WIND = {
  // Raylet: a small flying manta with round fins, a cloud-white belly and a little whip tail
  raylet: () => `${rope('M18 10 Q44 18 66 4', '#6d88c8', 4)}${mbSil(
      mbP('M-30 0 Q-20 -30 6 -34 Q40 -30 48 6 Q20 0 4 20 Q-16 6 -30 0Z', '#8aa6e0'),
      mbP('M-30 2 Q-40 -6 -40 -14 Q-32 -14 -26 -6Z', '#8aa6e0'))}
    <path d="M-20 4 Q4 0 20 14 Q2 18 -20 4Z" fill="#eef3ff"/>
    
    ${mbEye(-18, -12, 6)}${mbEye(-2, -14, 5.5)}${mouth(-12, -2, 3, 2)}${mbBlush(-24, -2)}`,
  // Skyray: a wider manta gliding, fins swept, with wind streaks on its back and two cephalic horns
  skyray: () => `${rope('M30 14 Q70 28 104 6', '#4f6aae', 5)}${mbSil(
      mbP('M-50 0 Q-38 -50 6 -64 Q60 -58 92 -6 Q48 -10 18 30 Q-16 12 -50 0Z', '#6d88c8'),
      mbP('M-48 2 Q-66 -8 -68 -24 Q-56 -24 -44 -10Z', '#6d88c8'), mbP('M-36 -10 Q-48 -30 -40 -40 Q-30 -30 -28 -16Z', '#6d88c8'))}
    <path d="M-36 4 Q4 0 30 26 Q0 32 -36 4Z" fill="#eef3ff"/>
    <path d="M0 -40 Q30 -44 60 -20 M10 -26 Q36 -28 54 -12" stroke="#c4d3f2" stroke-width="3.4" fill="none" stroke-linecap="round"/>
    
    ${mbEye(-36, -14, 6.5)}${mbEye(-16, -18, 6)}${brow(-44, -24, -30, -22, 3)}${mouth(-28, -2, 3.5, 2.2)}`,
  // Stratomanta: a huge storm manta with a cloud mantle on its fins, sea-blue spots, long horns and a lightning-forked tail
  stratomanta: () => `${rope('M50 20 Q110 42 150 14', '#3d5694', 7)}${mbSil(
      mbP('M-80 0 Q-66 -80 0 -100 Q80 -96 140 -20 Q70 -24 30 46 Q-24 22 -80 0Z', '#4f6aae'),
      mbP('M-78 2 Q-104 -12 -110 -40 Q-92 -40 -74 -18Z', '#4f6aae'), mbP('M-62 -18 Q-84 -48 -72 -64 Q-56 -50 -52 -28Z', '#4f6aae'),
      ...[[-10, -92, 20], [20, -100, 22], [54, -90, 20], [84, -70, 18], [-40, -76, 16]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#eef3ff"/>`))}
    <path d="M-62 6 Q0 4 44 42 Q-2 50 -62 6Z" fill="#eef3ff"/>
    ${[[0, -54, 6], [30, -56, 5], [56, -40, 6], [20, -30, 4], [80, -32, 4]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#4fc0e0"/>`).join('')}
    
    ${mbEye(-58, -24, 7.5, '#eef3ff')}${mbEye(-34, -28, 7, '#eef3ff')}${brow(-68, -36, -48, -32, 4)}${brow(-42, -38, -24, -40, 4)}<path d="M-58 -6 Q-46 0 -32 -6" stroke="${MB_OL}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`,
  // Foldling: a little paper creature folded from one square: a triangle body, folded ears and crease lines
  foldling: () => `${mbSil(mbP('M-10 40 L-4 26 L4 40Z M10 40 L16 26 L24 40Z', '#e8edf8'),
      mbP('M-30 30 L0 -22 L36 30Z', '#f6f8fd'), mbP('M-22 -10 L-30 -40 L-6 -22Z', '#dfe6f4'), mbP('M2 -20 L18 -44 L16 -12Z', '#dfe6f4'))}
    <path d="M0 -22 L4 30 M-30 30 L4 10 L36 30" stroke="#c4cfe6" stroke-width="2" fill="none"/>
    <path d="M-22 -10 L-18 -30 M2 -20 L12 -36" stroke="#c4cfe6" stroke-width="1.8"/>
    ${mbEye(-8, 6, 5.5)}${mbEye(8, 4, 5)}${mbBlush(-14, 16)}${mbBlush(14, 14)}`,
  // Paperkite: a paper bird shaped like a diamond kite, with folded wings and a ribbon tail of little paper bows
  paperkite: () => `${rope('M-6 44 Q20 62 44 46 Q54 42 62 54', '#e8506a', 3)}${mbSil(
      ...[[44, 46], [62, 54]].map(([x, y]) => mbP(`M${x} ${y} L${x - 8} ${y - 7} L${x - 8} ${y + 7}Z M${x} ${y} L${x + 8} ${y - 7} L${x + 8} ${y + 7}Z`, '#f08a9a')),
      mbP('M-6 -60 L40 -4 L-6 44 L-40 -4Z', '#f6f8fd'), mbP('M-6 -10 L60 -46 L44 6Z', '#dfe6f4'),
      mbP('M-40 -4 L-62 -10 L-40 6Z', '#f0b040'))}
    <path d="M-6 -60 L-6 44 M-40 -4 L40 -4" stroke="#c4cfe6" stroke-width="2.2"/>
    <path d="M-6 -60 L-40 -4 L-6 -14Z" fill="#8aa6e0" opacity=".55"/>
    ${mbEye(-24, -16, 6)}${mbEye(-10, -20, 5.5)}`,
  // Origrane: an elegant origami crane with sharp folded wings raised, a long neck, a red crest fold and crisp crease lines
  origrane: () => `${mbSil(mbP('M30 30 L56 92 L44 92 L22 40Z M8 34 L8 92 L-2 92 L-2 36Z', '#c4cfe6'),
      mbP('M10 -20 L110 -110 L80 -10Z', '#dfe6f4'), mbP('M-30 20 L20 -20 L90 10 L30 50Z', '#f6f8fd'), mbP('M10 -10 L90 -150 L50 -4Z', '#f6f8fd'),
      mbP('M60 12 L120 30 L74 30Z', '#f6f8fd'),
      mbP('M-26 18 L-46 -50 L-36 -52 L-14 10Z', '#f6f8fd'), mbP('M-46 -50 L-88 -46 L-42 -60Z', '#f6f8fd'), mbP('M-46 -60 L-38 -74 L-34 -58Z', '#e8506a'))}
    <path d="M10 -10 L90 -150 M30 -8 L74 -96 M-30 20 L90 10 M20 -20 L30 50 M60 12 L120 30" stroke="#c4cfe6" stroke-width="2.2" fill="none"/>
    <path d="M10 -20 L110 -110 L80 -10Z" fill="#8aa6e0" opacity=".35"/>
    <path d="M-44 -52 L-84 -48" stroke="#c4cfe6" stroke-width="1.8"/>
    
    ${mbEye(-50, -54, 5, '#fff')}${brow(-58, -62, -44, -62, 3)}`,
  // Whirlseed: a maple-seed sprite: a round seed body with one big leafy wing and a sprout tuft
  whirlseed: () => `${mbSil(mbP('M8 -8 Q40 -60 82 -54 Q76 -30 20 6Z', '#c8a058'), `<circle cx="-6" cy="8" r="22" fill="#a8783a"/>`,
      mbTube(-10, -12, -14, -24, -8, -30, 2.4, 2, '#4e9a36', 6), mbE(-2, -32, 8, 4, '#6cc04a'))}
    <path d="M14 -6 Q44 -48 78 -50 M30 -20 L44 -40 M44 -30 L60 -46" stroke="#a87a3a" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    
    ${mbEye(-14, 6, 6)}${mbEye(2, 4, 5.5)}${mouth(-6, 18, 3, 2)}${mbBlush(-20, 16)}`,
  // Helicopteryx: a small winged reptile whose two wings are maple-seed blades spun into a rotor above its back, with a leafy tail
  helicopteryx: () => `${rope('M-6 40 Q-10 60 -16 76 l-8 2', '#8a9a4a', 7)}${rope('M16 42 Q18 62 22 76 l-8 2', '#8a9a4a', 7)}${mbSil(mbP('M24 20 Q64 30 92 18 L94 30 Q62 46 24 40Z', '#8a9a4a'), mbP('M86 24 Q108 4 120 16 Q108 34 90 30Z', '#6cc04a'),
      mbE(4, 24, 34, 24, '#a8b860'), mbTube(-20, 10, -32, -10, -40, -20, 10, 9, '#a8b860', 8),
      mbP('M-60 -28 Q-52 -50 -30 -46 Q-22 -26 -40 -16Z', '#a8b860'), mbP('M-62 -22 L-90 -20 L-62 -12Z', '#a8b860'),
      mbR(4, -16, 6, 28, '#8a6a3a'),
      mbP('M4 -34 Q-40 -72 -96 -58 Q-60 -40 4 -30Z', '#c8a058'), mbP('M4 -34 Q48 -72 104 -58 Q68 -40 4 -30Z', '#c8a058'), `<circle cx="4" cy="-32" r="9" fill="#a8783a"/>`)}
    <path d="M-4 -36 Q-46 -60 -88 -58 M12 -36 Q54 -60 96 -58" stroke="#a87a3a" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    ${mbE(-2, 34, 22, 10, '#dce6a8')}
    ${mbEye(-46, -34, 6)}${mbEye(-34, -36, 5.5)}${brow(-52, -42, -40, -42, 3)}`,
  // Tumblit: a rolling ball of tumbleweed twigs with a face peeking out and dust puffs behind it
  tumblit: () => `${mbSil(`<circle cx="0" cy="10" r="32" fill="#c8a66a"/>`)}
    <path d="M-28 0 Q0 -24 28 4 M-30 18 Q0 40 30 20 M-18 -18 Q10 6 -6 40 M16 -20 Q-14 10 12 40 M-30 10 Q0 0 30 12" stroke="#8a6a3a" stroke-width="3" fill="none" stroke-linecap="round"/>
    <ellipse cx="-6" cy="10" rx="18" ry="13" fill="#e6d0a0"/>
    ${mbEye(-12, 8, 5.5)}${mbEye(2, 6, 5)}${mouth(-5, 17, 3, 2)}`,
  // Dustdevil: a whirling dust tornado with a stony core face, pebbles caught in the spin and gusts curling off it
  dustdevil: () => `${mbSil(mbP('M-70 -80 Q0 -104 70 -80 Q58 -50 40 -40 Q50 -20 26 0 Q34 22 12 40 Q14 64 0 80 Q-14 64 -12 40 Q-34 22 -26 0 Q-50 -20 -40 -40 Q-58 -50 -70 -80Z', '#d8c49a'))}
    <path d="M-64 -78 Q0 -92 64 -78 M-50 -54 Q0 -66 52 -52 M-36 -30 Q0 -40 38 -28 M-24 -6 Q0 -12 26 -4 M-16 20 Q0 14 18 22 M-8 46 Q0 42 10 48" stroke="#a88a5a" stroke-width="3" fill="none" stroke-linecap="round"/>
    ${mbSil(mbP('M-30 -50 L-10 -66 L16 -62 L28 -40 L16 -18 L-14 -16 L-30 -30Z', '#9a8872'))}
    <path d="M-10 -66 L-4 -52 L16 -62 M-4 -52 L-14 -16" stroke="#7a6a58" stroke-width="2" fill="none"/>
    
    ${mbEye(-16, -42, 6.5, '#fff2c0')}${mbEye(4, -44, 6, '#fff2c0')}${brow(-24, -52, -8, -50, 3.6)}${brow(-2, -52, 12, -55, 3.6)}<path d="M-14 -28 Q-4 -24 6 -28" stroke="${MB_OL}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
  // Chimelet: a floating wind-chime spirit: a bell-cap head with hanging chime tubes and a ribbon tail
  chimelet: () => `${mbSil(...[[-18, 30], [-6, 40], [6, 34], [18, 26]].map(([x, h]) => mbR(x, 2, 8, h + 6, '#c8d4ea')),
      mbP('M-32 8 Q-32 -36 0 -40 Q32 -36 32 8 Q0 14 -32 8Z', '#8aa6e0'), mbR(0, -48, 9, 12, '#6d88c8'))}
    ${[[-18, 30], [-6, 40], [6, 34], [18, 26]].map(([x, h]) => `<path d="M${x - 1.5} 14 V${h + 2}" stroke="#eef3ff" stroke-width="2.4" stroke-linecap="round"/>`).join('')}
    <path d="M-30 4 Q0 10 30 4" stroke="#6d88c8" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M-20 -22 Q-16 -32 -6 -34" stroke="#d8e4fa" stroke-width="4" fill="none" stroke-linecap="round"/>
    ${mbEye(-10, -14, 6)}${mbEye(8, -16, 5.5)}${mouth(-1, -4, 3, 2)}${mbBlush(-18, -6)}${mbBlush(16, -8)}`,
};

// ---- batch 9: Water ----
// Water batch. Every monster faces left. Uses rope() from wind.js.
const wave = (x, y, s, c) => `<path d="M${x} ${y} q${6 * s} ${-8 * s} ${12 * s} 0 t${12 * s} 0 t${12 * s} 0" stroke="${c}" stroke-width="${3 * s}" fill="none" stroke-linecap="round"/>`;
// a blowhole splash: a fan of water rising from (x, y), size s
const splash = (x, y, s) => { const P = (a, b) => `${x + a * s} ${y + b * s}`; return mbSil(mbP(`M${P(-6, 2)} Q${P(-8, -12)} ${P(-4, -20)} Q${P(-18, -24)} ${P(-28, -38)} Q${P(-14, -36)} ${P(-4, -30)} Q${P(-10, -44)} ${P(-4, -58)} Q${P(4, -44)} ${P(4, -30)} Q${P(14, -38)} ${P(28, -40)} Q${P(18, -28)} ${P(6, -20)} Q${P(8, -10)} ${P(6, 2)}Z`, '#bfe6ff')) + `<path d="M${P(-1, -6)} Q${P(-2, -20)} ${P(0, -36)}" stroke="#eef8ff" stroke-width="${3 * s}" fill="none" stroke-linecap="round"/>`; };
const WATER = {
  // Whalet: a round baby whale with a pale belly, a tiny tail fluke and a little water puff on top
  whalet: () => `${mbSil(mbP('M30 14 Q48 6 52 -8 Q58 6 54 12 Q62 16 66 8 Q66 22 50 24 Q40 26 30 24Z', '#3a8ae0'),
      mbE(0, 12, 38, 28, '#4a98ea'), mbE(-4, 38, 10, 5, '#3a8ae0'))}
    <path d="M-36 16 Q-10 42 28 26 Q10 18 -36 16Z" fill="#d8eeff"/>
    ${mbEye(-22, 4, 6)}${mbEye(-6, 2, 5.5)}${mbBlush(-28, 14)}<path d="M-34 18 Q-26 22 -18 18" stroke="${MB_OL}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`,
  // Spoutale: a bigger whale with a tall water spout, throat grooves, a side flipper and a forked fluke raised
  spoutale: () => `${mbSil(mbP('M46 6 Q72 -6 82 -30 Q92 -12 86 -4 Q102 -2 110 -16 Q112 6 86 16 Q66 24 46 24Z', '#2f78cc'),
      mbE(0, 10, 60, 38, '#3a8ae0'), mbP('M6 30 Q16 58 36 56 Q30 40 22 30Z', '#2f78cc'))}
    <path d="M-58 16 Q-20 56 40 34 Q10 22 -58 16Z" fill="#d8eeff"/><path d="M-40 26 Q-14 40 16 34 M-34 34 Q-10 44 14 40" stroke="#a8cce8" stroke-width="2.4" fill="none"/>
    ${splash(-8, -26, 1)}
    ${mbEye(-36, -2, 6.5)}${mbEye(-16, -4, 6)}${brow(-44, -12, -30, -10, 3)}<path d="M-56 10 Q-44 16 -32 12" stroke="${MB_OL}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
  // Behemaw: a giant whale with a vast open maw full of baleen, barnacle scars, a twin spout and a huge fluke
  behemaw: () => `${mbSil(mbP('M90 0 Q118 -16 128 -50 Q140 -22 132 -10 Q156 -8 164 -30 Q166 0 130 16 Q110 28 90 28Z', '#1f5eae'),
      mbE(10, 6, 96, 56, '#2a6cc0'), mbP('M10 44 Q26 86 60 84 Q50 60 36 44Z', '#1f5eae'),
      )}${splash(-14, -46, 1.4)}
    <path d="M-86 -2 Q-60 -8 -26 6 Q-30 40 -84 30 Q-96 14 -86 -2Z" fill="#183a6a" stroke="${MB_OL}" stroke-width="3"/>
    ${fangs([[-82, -2], [-70, -4], [-58, -3], [-46, 0]], 1.6)}<path d="M-76 32 l3 -7 l3 7 M-62 34 l3 -7 l3 7 M-48 32 l3 -7 l3 7" fill="#fff" stroke="${MB_OL}" stroke-width="1.6"/>
    <path d="M-80 34 Q-20 74 70 40 Q20 30 -26 30Z" fill="#d8eeff"/><path d="M-62 44 Q-20 62 40 46 M-52 52 Q-16 66 30 54" stroke="#a8cce8" stroke-width="2.6" fill="none"/>
    ${mbEye(-50, -22, 7.5, '#d8eeff')}${mbEye(-28, -26, 7, '#d8eeff')}${brow(-62, -36, -40, -32, 4.6)}${brow(-36, -38, -16, -40, 4.6)}`,
  // Tidecolt: a little seahorse with a curled tail, a fin mane and a big round eye
  tidecolt: () => `${rope('M10 24 Q20 46 4 52 Q-8 52 -4 42 Q2 36 8 42', '#4a98ea', 8)}
    ${mbSil(mbP('M20 -30 Q34 -20 28 -2 Q36 8 24 14 L16 -24Z', '#8fd0ff'),
      mbP('M-6 -40 Q20 -44 22 -14 Q22 18 4 30 Q-12 18 -10 -6Z', '#4a98ea'), `<circle cx="-14" cy="-34" r="16" fill="#4a98ea"/>`,
      mbR(-34, -30, 22, 10, '#4a98ea'))}
    <path d="M-6 -8 Q4 6 0 24" stroke="#d8eeff" stroke-width="6" fill="none" stroke-linecap="round"/>
    ${mbE(-46, -30, 2.4, 3, MB_OL)}
    ${mbEye(-16, -38, 6.5)}${mbBlush(-22, -26)}`,
  // Seasquire: a seahorse in a shell helmet and scale breastplate, holding a little coral spear
  seasquire: () => `${rope('M14 36 Q26 66 4 72 Q-14 72 -8 58 Q0 50 8 58', '#2f78cc', 11)}
    ${mbSil(mbP('M26 -52 Q46 -36 36 -10 Q48 6 30 18 L20 -44Z', '#8fd0ff'),
      mbP('M-8 -60 Q26 -66 28 -20 Q28 24 4 44 Q-18 26 -14 -8Z', '#3a8ae0'), `<circle cx="-16" cy="-56" r="20" fill="#3a8ae0"/>`,
      mbR(-42, -50, 28, 12, '#3a8ae0'),
      mbP('M-36 -64 Q-26 -88 2 -80 Q8 -66 -2 -58 Q-18 -70 -36 -64Z', '#f0e0c0'))}
    <path d="M-30 -70 Q-16 -80 -2 -72 M-26 -76 L-22 -66 M-14 -80 L-12 -70" stroke="#c8a878" stroke-width="2.2" fill="none"/>
    <path d="M-6 -20 Q4 4 0 30" stroke="#d8eeff" stroke-width="7" fill="none" stroke-linecap="round"/>
    <path d="M-8 -10 h8 M-6 2 h8 M-4 14 h7" stroke="#8fc0ec" stroke-width="2" stroke-linecap="round"/>
    ${rope('M-46 46 L-46 -24', '#b07a4a', 4)}${mbSil(mbP('M-46 -38 L-53 -22 L-39 -22Z', '#f0e0c0'))}
    ${rope('M-6 -2 Q-24 -16 -44 -6', '#2f78cc', 9)}${mbSil(mbE(-46, -4, 7, 7, '#3a8ae0'))}
    ${mbE(-58, -50, 2.6, 3.2, MB_OL)}
    ${mbEye(-20, -56, 7)}${brow(-30, -68, -12, -66, 3.4)}`,
  // Tidecharger: a towering seahorse knight with a wave-crest mane, a narwhal-like horn lance, shell pauldrons and a coiled tail
  tidecharger: () => `${rope('M20 50 Q40 94 8 100 Q-18 100 -10 80 Q0 70 10 80', '#1f5eae', 15)}
    ${mbSil(mbP('M30 -90 Q70 -80 64 -46 Q86 -30 60 -14 Q78 6 48 20 L26 -76Z', '#5ac8ff'),
      mbP('M-8 -92 Q40 -102 40 -34 Q40 30 6 60 Q-24 34 -18 -14Z', '#2a6cc0'), `<circle cx="-20" cy="-86" r="27" fill="#2a6cc0"/>`,
      mbR(-56, -78, 38, 16, '#2a6cc0'))}
    <path d="M40 -86 Q52 -76 48 -60 M54 -52 Q64 -42 58 -30 M48 -10 Q58 0 50 12" stroke="#d8f4ff" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M-16 -34 Q14 -42 34 -24 Q32 14 6 36 Q-14 18 -16 -34Z" fill="#d8eeff"/>
    ${wave(-10, -18, 0.9, '#5aa8f0')}${wave(-6, 0, 0.8, '#5aa8f0')}
    ${mbSil(mbP('M-24 -18 L-116 -50 L-24 0Z', '#e8e0c8'))}<path d="M-40 -14 L-100 -42" stroke="#b8a888" stroke-width="2.2"/>
    ${rope('M-4 -6 Q-18 -24 -32 -12', '#2a6cc0', 11)}${mbSil(mbE(-34, -9, 10, 10, '#1f5eae'))}
    ${mbE(-74, -78, 3, 3.6, MB_OL)}
    ${mbEye(-28, -88, 7.5, '#d8f4ff')}${brow(-40, -102, -18, -98, 4.6)}`,
  // Otterpop: a playful otter pup floating on its back holding a clam shell, with a flat tail
  otterpop: () => `
    ${mbSil(mbP('M30 18 Q56 14 62 26 Q52 34 30 30Z', '#7a5038'), mbE(0, 18, 36, 20, '#9a6a48'), `<circle cx="-34" cy="4" r="20" fill="#9a6a48"/>`,
      `<circle cx="-40" cy="-14" r="6" fill="#9a6a48"/>`, `<circle cx="-22" cy="-14" r="6" fill="#9a6a48"/>`,
      mbE(-6, 0, 10, 7, '#9a6a48'), mbE(10, 0, 10, 7, '#9a6a48'), mbP('M-10 -8 Q2 -22 14 -8Z', '#f0d0e0'))}
    <path d="M-6 -12 L2 -20 M2 -12 L2 -20 M8 -12 L2 -20" stroke="#c898b0" stroke-width="1.8"/>
    ${mbE(-34, 10, 12, 8, '#e8d0b8')}${mbE(4, 22, 24, 10, '#e8d0b8')}${mbE(-38, 6, 3, 2.4, MB_OL)}
    ${mbEye(-42, -2, 5.5)}${mbEye(-28, -4, 5)}${mbBlush(-48, 8)}`,
  // Torrentter: a big otter surfing on a curling wave, with a sleek body, whiskers and a rudder tail
  torrentter: () => `${mbSil(mbP('M-90 60 Q-60 20 -10 40 Q40 58 90 40 Q110 30 100 10 Q130 30 116 64 Q60 88 -90 60Z', '#5aa8f0'))}
    <path d="M-70 58 Q-40 40 -6 52 Q40 66 92 52" stroke="#d8f4ff" stroke-width="4" fill="none" stroke-linecap="round"/>
    ${mbSil(mbP('M36 4 Q78 -6 92 14 Q70 26 40 20Z', '#5a3824'),
      mbTube(-14, 24, -22, 40, -30, 50, 8, 7, '#7a4e32', 6), mbTube(14, 24, 18, 40, 26, 48, 8, 7, '#7a4e32', 6),
      `<g transform="rotate(-14 4 -2)">${mbE(4, -2, 40, 26, '#7a4e32')}</g>`,
      mbTube(-24, -16, -44, -20, -58, -6, 7, 6, '#7a4e32', 6), `<circle cx="-42" cy="-42" r="24" fill="#7a4e32"/>`,
      `<circle cx="-50" cy="-62" r="7" fill="#7a4e32"/>`, `<circle cx="-30" cy="-62" r="7" fill="#7a4e32"/>`)}
    ${mbE(-6, 6, 24, 14, '#e0c4a4')}${mbE(-48, -34, 14, 10, '#e0c4a4')}${mbE(-56, -38, 3.6, 2.8, MB_OL)}
    <path d="M-62 -34 l-12 -2 M-62 -30 l-12 2 M-40 -32 l10 -3 M-40 -28 l10 1" stroke="#5a3824" stroke-width="1.6" stroke-linecap="round"/>
    ${mbEye(-50, -48, 6.5)}${mbEye(-34, -50, 6)}${brow(-58, -58, -44, -56, 3.2)}<path d="M-54 -26 Q-48 -22 -42 -26" stroke="${MB_OL}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`,
  // Driftjelly: a small translucent jellyfish with a bell cap, frilly rim and wavy tentacles
  driftjelly: () => `${[-14, -4, 6, 16].map((x, i) => rope(`M${x} 10 q${i % 2 ? 6 : -6} 12 0 22 q${i % 2 ? -6 : 6} 10 0 20`, '#bfe0ff', 3.4)).join('')}
    ${mbSil(mbP('M-30 10 Q-30 -36 0 -38 Q30 -36 30 10 Q22 16 15 10 Q8 16 0 10 Q-8 16 -15 10 Q-22 16 -30 10Z', '#9fd0ff'))}
    <path d="M-22 -8 Q-18 -28 -2 -30" stroke="#e8f6ff" stroke-width="4" fill="none" stroke-linecap="round"/>
    ${mbEye(-10, -6, 6)}${mbEye(8, -8, 5.5)}${mouth(-1, 4, 3, 2)}${mbBlush(-18, 2)}${mbBlush(16, 0)}`,
  // Lumijelly: a big glowing jellyfish with a lit bell, a ring of glowing spots and long tentacles crackling with sparks
  lumijelly: () => `${[-32, -16, 0, 16, 32].map((x, i) => rope(`M${x} 30 q${Math.sign(x) * 9} 18 0 32 q${-Math.sign(x) * 9} 14 0 30`, '#8fd8ff', 4)).join('')}
    ${mbSil(mbP('M-50 30 Q-54 -60 0 -64 Q54 -60 50 30 Q40 38 30 30 Q20 38 10 30 Q0 38 -10 30 Q-20 38 -30 30 Q-40 38 -50 30Z', '#5ab0f0'))}
    <path d="M-36 20 Q-40 -46 0 -50 Q40 -46 36 20Z" fill="#8fd8ff" opacity=".8"/>
    ${[[-40, 14], [-24, 22], [-8, 24], [8, 24], [24, 22], [40, 14]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="#ffe27a" stroke="${MB_OL}" stroke-width="1.6"/>`).join('')}
    <circle cx="0" cy="-36" r="9" fill="#fff8c0" stroke="${MB_OL}" stroke-width="2.2"/><circle cx="0" cy="-36" r="4" fill="#ffe27a"/>
    <path d="M-30 -20 Q-26 -40 -12 -44" stroke="#e8f6ff" stroke-width="4" fill="none" stroke-linecap="round"/>
    ${mbEye(-16, -10, 7, '#fff8c0')}${mbEye(8, -12, 6.5, '#fff8c0')}${mouth(-4, 6, 3.5, 2.2)}`,
  // Inklet: a little purple-blue octopus with curled arms and an ink drop beside it
  inklet: () => `${[-24, -12, 0, 12, 24].map((x, i) => rope(`M${x} 14 q${i % 2 ? 4 : -4} 16 ${x < 0 ? -8 : 8} 22`, '#5a5ab8', 8)).join('')}
    ${mbSil(mbP('M-30 16 Q-36 -40 0 -42 Q36 -40 30 16Z', '#6a68c8'))}
    ${[[-14, -26, 4], [14, -22, 3.4], [2, -34, 3]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#9a98e8"/>`).join('')}
    ${mbEye(-12, -6, 6.5)}${mbEye(6, -8, 6)}${mouth(-3, 6, 3, 2)}${mbBlush(-20, 4)}${mbBlush(14, 2)}`,
  // Octomancer: a wizard octopus with a tall swirling mantle, rune spots, an ink orb held aloft and arms curling with ink trails
  octomancer: () => `${[[-36, -1], [-22, -1], [-8, -1], [8, 1], [22, 1], [36, 1]].map(([x, d], i) => rope(`M${x} 26 q${d * (6 + i * 2)} 22 ${d * (18 + Math.abs(x) * 0.5)} 34 q${d * 12} 4 ${d * 8} -10`, '#3a3a90', 11)).join('')}
    ${rope('M-30 6 Q-64 -10 -70 -50', '#4a4aa8', 10)}
    ${mbSil(mbP('M-46 36 Q-58 -50 0 -110 Q24 -120 30 -100 Q14 -94 22 -80 Q56 -40 46 36Z', '#4a4aa8'),
      `<circle cx="-72" cy="-66" r="18" fill="#2a1e4a"/>`)}
    <circle cx="-76" cy="-70" r="7" fill="#b48cff" opacity=".8"/>
    <path d="M-20 -80 Q4 -96 18 -84 Q4 -76 -4 -64" stroke="#7a7ad8" stroke-width="3.4" fill="none" stroke-linecap="round"/>
    ${[[-28, -40], [20, -50], [-6, -62], [28, -10]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#b48cff"/><circle cx="${x}" cy="${y}" r="2" fill="#efe4ff"/>`).join('')}
    ${mbE(-6, 0, 30, 18, '#6a6ac8')}
    ${mbEye(-18, -12, 8, '#e4d4ff')}${mbEye(6, -14, 7.5, '#e4d4ff')}${brow(-30, -26, -10, -22, 4.4)}${brow(-2, -24, 16, -28, 4.4)}<path d="M-14 8 Q-4 14 6 8" stroke="${MB_OL}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`,
  // Dripple: a living water droplet with a shine streak and a ripple ring under it
  dripple: () => `${mbSil(mbP('M0 -44 Q28 -6 28 14 Q28 40 0 40 Q-28 40 -28 14 Q-28 -6 0 -44Z', '#5ab0f0'))}
    <path d="M-16 4 Q-14 -14 -4 -26" stroke="#e8f6ff" stroke-width="5" fill="none" stroke-linecap="round"/>
    ${mbEye(-8, 10, 6)}${mbEye(8, 8, 5.5)}${mouth(0, 22, 3.5, 2.2)}${mbBlush(-16, 20)}${mbBlush(16, 18)}`,
};

// ---- redraws ----
// Budbug line, second pass: one bug body plan carried through all three stages
const bugLegs = (pts, c, w) => pts.map(([x0, y0, x1, y1, x2, y2]) => `<path d="M${x0} ${y0} L${x1} ${y1} L${x2} ${y2}" stroke="${MB_OL}" stroke-width="${w + 6}" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M${x0} ${y0} L${x1} ${y1} L${x2} ${y2}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
// Budbug: a round beetle whose shell is a closed leaf bud with a pink tip, six stubby legs and leaf-bud antennae
LEAF.budbug = () => `${bugLegs([[-16, 26, -24, 38, -30, 46], [4, 30, 2, 42, -2, 50], [24, 28, 30, 40, 34, 48]], '#3d6b2a', 5)}
  ${mbSil(mbE(8, 12, 38, 30, '#5cb83e'), `<circle cx="-30" cy="10" r="20" fill="#8fcf5e"/>`)}
  ${bugLegs([[-36, -6, -42, -22, -38, -32], [-24, -8, -22, -24, -14, -32]], '#3d6b2a', 3)}
  ${mbSil(mbE(-38, -34, 6, 5, '#8fdc5a'), mbE(-14, -34, 6, 5, '#8fdc5a'))}
  <path d="M10 -18 Q-6 12 6 42 M10 -18 Q30 12 18 42" stroke="#3e8a2c" stroke-width="3" fill="none"/>
  <path d="M10 -18 Q2 -28 12 -32 Q22 -26 10 -18Z" fill="#f28ab0" stroke="${MB_OL}" stroke-width="2.4"/>
  ${mbEye(-38, 6, 6.5)}${mbEye(-22, 4, 6)}${mouth(-32, 20, 4, 2.2)}${mbBlush(-44, 16)}`;
// Twigwing: a young mantis on four twig legs, leaf wings folded on its back, small leaf scythes held up, a triangle head
LEAF.twigwing = () => `${bugLegs([[-4, 20, -12, 44, -18, 66], [10, 22, 18, 44, 14, 66], [30, 24, 46, 44, 44, 66], [44, 24, 62, 40, 66, 64]], '#7a5a34', 5)}
  ${mbSil(`<g transform="rotate(-8 40 18)">${mbE(40, 18, 40, 16, '#6cc04a')}</g>`, mbTube(-6, 18, -18, -4, -22, -24, 10, 8, '#6cc04a', 8),
    leafP(6, 10, 66, 16, 76, '#9ad25a'))}
  <path d="M10 8 L66 0" stroke="#4e8a2e" stroke-width="2.4" stroke-linecap="round"/>
  ${[[34, 18], [48, 16], [62, 14]].map(([x, y]) => `<path d="M${x} ${y + 6} q4 -8 0 -16" stroke="#4e9a36" stroke-width="2.4" fill="none"/>`).join('')}
  ${bugLegs([[-16, -6, -36, -2, -40, -22]], '#6cc04a', 6)}${mbSil(mbP('M-40 -22 Q-58 -26 -62 -6 Q-50 -16 -42 -12Z', '#9ad25a'))}
  ${mbSil(mbP('M-48 -40 L-6 -50 L-24 -16Z', '#8fd85a'))}
  ${bugLegs([[-30, -46, -36, -62, -30, -72], [-16, -48, -10, -64, 0, -70]], '#4e8a2e', 2.4)}
  ${mbEye(-34, -38, 6)}${mbEye(-18, -40, 5.5)}${mouth(-28, -26, 3, 2)}`;
// Mantiblade: the grown mantis: long body, leaf wings spread, two big leaf scythes raised, a crested triangle head
LEAF.mantiblade = () => `${mbSil(mbP('M10 -24 Q60 -110 130 -104 Q108 -80 122 -56 Q78 -50 30 -10Z', '#a6e06a'), mbP('M16 -10 Q80 -50 136 -24 Q112 -10 124 14 Q70 8 24 4Z', '#7cc24a'))}
  <path d="M22 -18 Q64 -84 120 -94 M24 -6 Q80 -32 126 -20" stroke="#4e8a2e" stroke-width="2.6" fill="none" stroke-linecap="round"/>
  ${bugLegs([[-6, 26, -16, 54, -24, 84], [14, 28, 24, 56, 18, 84], [40, 30, 60, 56, 58, 84], [60, 28, 82, 50, 88, 82]], '#5c4024', 6.5)}
  ${mbSil(`<g transform="rotate(-8 50 22)">${mbE(50, 22, 54, 22, '#4ea83a')}</g>`, mbTube(-8, 22, -24, -10, -30, -40, 14, 11, '#4ea83a', 8))}
  ${[[40, 22], [58, 20], [76, 18]].map(([x, y]) => `<path d="M${x} ${y + 9} q5 -10 0 -20" stroke="#3a8a2a" stroke-width="2.6" fill="none"/>`).join('')}
  ${bugLegs([[-22, -14, -52, -34, -56, -70]], '#4ea83a', 8)}${mbSil(mbP('M-56 -70 Q-96 -86 -106 -40 Q-100 -32 -94 -38 Q-86 -66 -58 -58Z', '#9ad25a'))}
  ${bugLegs([[-18, 0, -50, -2, -60, -30]], '#4ea83a', 8)}${mbSil(mbP('M-60 -30 Q-102 -40 -112 6 Q-106 14 -100 8 Q-92 -20 -62 -18Z', '#9ad25a'))}
  <path d="M-66 -66 Q-90 -76 -100 -46 M-70 -26 Q-96 -32 -106 2" stroke="#4e8a2e" stroke-width="2.4" fill="none" stroke-linecap="round"/>
  ${mbSil(mbP('M-62 -64 L-2 -78 L-28 -30Z', '#7cd04e'))}
  ${bugLegs([[-40, -72, -50, -94, -42, -108], [-20, -76, -14, -96, -2, -104]], '#2f7a2a', 2.6)}
  ${mbEye(-46, -62, 7, '#f4ffb0')}${mbEye(-26, -64, 6.5, '#f4ffb0')}${brow(-56, -74, -40, -70, 3.6)}${brow(-32, -72, -16, -76, 3.6)}`;
// Snapjaw, second pass: the trap head sits on a leafy stalk body with two leaf arms, standing on root legs
LEAF.snapjaw = () => `${mbSil(mbTube(-8, 34, -16, 52, -22, 70, 7, 6, '#7a5030', 8), mbTube(12, 34, 18, 54, 24, 70, 7, 6, '#7a5030', 8),
    mbE(2, 26, 24, 22, '#4e9a36'), mbTube(2, 10, 0, -6, -4, -20, 9, 8, '#4e9a36', 8),
    leafP(18, 20, 40, 13, 70, '#6cc04a'), leafP(-12, 24, 38, 13, -80, '#6cc04a'))}
  <path d="M-6 36 Q2 44 12 36" stroke="#3e8a2c" stroke-width="2.6" fill="none" stroke-linecap="round"/>
  <g transform="translate(4 -14) scale(.9)">
  ${mbSil(mbP('M-52 -18 Q-36 -70 16 -60 Q36 -48 30 -20Z', '#6cc04a'), mbP('M-52 -16 Q-36 18 10 14 Q32 6 30 -18Z', '#6cc04a'))}
  <path d="M-50 -18 Q-10 -30 30 -18 Q-10 -6 -50 -18Z" fill="#e8506a" stroke="${MB_OL}" stroke-width="2.6"/>
  ${[-40, -28, -16, -4, 8, 20].map(x => `<path d="M${x} -23 l3 -8 l3 8 M${x} -13 l3 8 l3 -8" fill="#fff" stroke="${MB_OL}" stroke-width="1.6"/>`).join('')}
  ${mbEye(-24, -40, 7)}${mbEye(-4, -42, 6.5)}${brow(-34, -52, -18, -48, 3.4)}${brow(-10, -50, 4, -54, 3.4)}</g>`;
// Cottonkid, second pass: a lamb shape: a cotton fleece body on four stubby green legs, a round green face in front with leaf ears
LEAF.cottonkid = () => `${mbSil(mbR(-14, 20, 11, 40, '#5c8a34'), mbR(2, 20, 11, 40, '#5c8a34'), mbR(20, 20, 11, 40, '#5c8a34'), mbR(34, 18, 11, 40, '#5c8a34'),
    ...[[10, 10, 28], [-12, 0, 18], [8, -14, 18], [28, -6, 17], [36, 14, 15], [-14, 18, 15], [14, 26, 16]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fbf8f0"/>`),
    leafP(-34, -10, 20, 9, -110, '#6cc04a'), leafP(-26, -14, 20, 9, -20, '#6cc04a'), `<circle cx="-34" cy="0" r="18" fill="#9ccf6a"/>`,
    `<circle cx="-34" cy="-16" r="7" fill="#fbf8f0"/>`)}
  <path d="M4 -4 q6 -6 12 0 M20 10 q6 -6 12 0 M-2 18 q6 -6 12 0" stroke="#e4dccc" stroke-width="2.4" fill="none" stroke-linecap="round"/>
  ${mbEye(-42, -2, 6)}${mbEye(-28, -4, 5.5)}${mouth(-36, 9, 3, 2)}${mbBlush(-46, 6)}${mbBlush(-22, 4)}`;
// Fluffloom, second pass: the same lamb shape grown big: a cloud of fleece on four leafy legs, a leafy mane and a cotton crown
LEAF.fluffloom = () => `${mbSil(mbR(-34, 30, 18, 68, '#4e7a2a'), mbR(-6, 30, 18, 68, '#4e7a2a'), mbR(28, 30, 18, 68, '#4e7a2a'), mbR(54, 26, 18, 68, '#4e7a2a'),
    ...[[12, 8, 50], [-30, -12, 28], [2, -36, 28], [38, -30, 28], [62, -4, 26], [58, 30, 24], [-30, 26, 24], [14, 40, 26]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fbf8f0"/>`),
    ...[-160, -120, -70, -20].map(a => leafP(-58, -16, 32, 12, a, '#5cae3e')), `<circle cx="-60" cy="-12" r="27" fill="#8cc45a"/>`,
    ...[[-70, -40, 9], [-56, -44, 11], [-42, -38, 9]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fbf8f0"/>`))}
  <path d="M-14 -24 q8 -8 16 0 M20 -18 q8 -8 16 0 M0 10 q8 -8 16 0 M34 18 q8 -8 16 0 M-20 30 q8 -8 16 0" stroke="#e4dccc" stroke-width="2.8" fill="none" stroke-linecap="round"/>
  ${mbEye(-70, -14, 7)}${mbEye(-52, -16, 6.5)}${brow(-78, -25, -64, -23, 3)}${brow(-58, -26, -44, -28, 3)}${mouth(-62, -1, 4, 2.4)}${mbBlush(-78, -4)}${mbBlush(-44, -6)}`;
// Reefcrusher, second pass: Barnaclaw's body plan grown big: reef-rock shell, eye stalks, one huge crushing claw, clean legs
ROCK.reefcrusher = () => `${bugLegs([[40, 26, 64, 42, 70, 74], [56, 20, 86, 32, 96, 66], [70, 10, 102, 18, 116, 48]], '#b04a2e', 7)}
  ${bugLegs([[-2, 34, -12, 56, -18, 78], [18, 36, 16, 58, 12, 80]], '#c85a3a', 8)}
  ${bugLegs([[-24, -6, -28, -24, -26, -40], [-4, -10, -4, -28, 0, -44]], '#c85a3a', 4.5)}
  ${rope('M-20 32 Q-44 50 -66 44', '#b04a2e', 11)}${mbSil(mbP('M-62 38 Q-88 18 -104 38 Q-92 42 -82 42 Q-96 54 -84 60 Q-68 58 -60 48Z', '#b04a2e'))}
  ${mbSil(mbE(16, 22, 58, 28, '#c85a3a'), mbP('M-40 14 Q-36 -40 18 -46 Q72 -42 78 14 Q18 26 -40 14Z', '#7a6e66'),
    mbTube(-36, 24, -58, 24, -72, 14, 12, 11, '#c85a3a', 6),
    mbP('M-70 4 Q-104 -36 -138 -10 Q-128 -2 -104 6 Q-90 10 -74 14Z', '#c85a3a'), mbP('M-74 18 Q-104 46 -132 28 Q-118 18 -100 16Z', '#c85a3a'))}
  <path d="M-108 -14 l4 8 M-120 -12 l4 8 M-112 30 l4 -8" stroke="#8a3a22" stroke-width="2.6" stroke-linecap="round"/>
  ${[[30, -46, 1], [54, -32, .8]].map(([x, y, k]) => { const d = `M${x} ${y + 6} L${x - 2 * k} ${y - 14 * k} L${x - 10 * k} ${y - 24 * k} M${x - 2 * k} ${y - 14 * k} L${x + 8 * k} ${y - 30 * k}`;
    return `<path d="${d}" stroke="${MB_OL}" stroke-width="${7 * k + 5}" stroke-linecap="round" fill="none"/><path d="${d}" stroke="#ff8fa0" stroke-width="${7 * k}" stroke-linecap="round" fill="none"/>`; }).join('')}
  ${[[12, -26, 9], [44, -16, 8], [-14, -18, 6], [62, 2, 6], [28, -2, 6]].map(([x, y, r]) => `<path d="M${x - r} ${y + r * .6} L${x - r * .5} ${y - r * .6} L${x + r * .5} ${y - r * .6} L${x + r} ${y + r * .6}Z" fill="#ece6da" stroke="${MB_OL}" stroke-width="1.8" stroke-linejoin="round"/>`).join('')}
  <path d="M-30 8 Q-12 20 4 12 M66 8 Q72 18 66 26" stroke="#4e9a3a" stroke-width="4" fill="none" stroke-linecap="round"/>
  ${mbE(-14, 34, 30, 10, '#e88a6a')}<path d="M-28 30 Q-20 36 -12 30" stroke="${MB_OL}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
  ${mbEye(-26, -46, 8)}${mbEye(0, -50, 7.5)}${brow(-36, -60, -18, -56, 4)}${brow(-8, -60, 10, -64, 4)}`;
const boltEar = (x, y, h, f) => mbP(`M${x - 8} ${y} L${x - 16} ${y - h * .5} L${x - 6} ${y - h * .48} L${x - 12} ${y - h} L${x + 8} ${y - h * .42} L${x - 2} ${y - h * .44} L${x + 6} ${y}Z`, f);
// Jolthare, second pass: a crouched hare on four legs, haunch and big hind foot, bolt ears, a blue tail puff
SPARK.jolthare = () => `${mbSil(`<circle cx="54" cy="6" r="12" fill="#8fd8ff"/>`, boltEar(-20, -26, 56, '#e8a814'))}
  ${mbSil(mbE(28, 52, 24, 8, '#e8a814'), mbE(30, 26, 24, 22, '#f6c832'), `<g transform="rotate(-10 6 18)">${mbE(6, 18, 38, 22, '#f6c832')}</g>`,
    mbR(-24, 48, 11, 16, '#f6c832'), mbR(-8, 48, 11, 16, '#f6c832'), `<circle cx="-32" cy="-12" r="22" fill="#f6c832"/>`, boltEar(-40, -26, 64, '#f6c832'))}
  <path d="M-46 -52 L-48 -72" stroke="#3a3a48" stroke-width="4" stroke-linecap="round"/>
  <path d="M-20 0 L-8 -10 L-6 2 L6 -6 L2 10Z" fill="#fff2b8" stroke="${MB_OL}" stroke-width="2.4" stroke-linejoin="round"/>
  ${mbE(-52, -6, 3, 2.4, '#f28ab0')}
  ${mbEye(-42, -16, 6.5)}${mbEye(-26, -18, 6)}${brow(-50, -26, -36, -24, 3)}${mouth(-42, 0, 3.5, 2.2)}`;
// Thunderjack, second pass: an upright jackrabbit on two strong legs and big feet, fists up, a storm-blue mane and bolt ears
SPARK.thunderjack = () => `${mbSil(mbP('M38 30 L74 6 L66 26 L92 22 L56 56 L62 38Z', '#5cc8ff'), mbTube(30, 0, 50, 18, 46, 38, 10, 9, '#d89a10', 6), `<circle cx="46" cy="40" r="12" fill="#d89a10"/>`,
    boltEar(6, -70, 80, '#d89a10'))}
  ${mbSil(mbE(-28, 86, 26, 9, '#d89a10'), mbE(24, 86, 26, 9, '#d89a10'), mbR(-22, 62, 24, 42, '#f0be22'), mbR(18, 62, 24, 42, '#f0be22'),
    mbE(-2, 20, 44, 48, '#f0be22'), mbTube(-30, -4, -50, 12, -50, 30, 10, 9, '#f0be22', 6), `<circle cx="-50" cy="32" r="13" fill="#f0be22"/>`,
    mbP('M-44 -24 Q-6 -10 36 -26 Q30 -2 -2 4 Q-36 -2 -44 -24Z', '#4a8ad8'),
    `<circle cx="-12" cy="-50" r="30" fill="#f0be22"/>`, boltEar(-26, -72, 84, '#f0be22'))}
  <path d="M-36 -134 L-38 -150 M-4 -132 L-2 -148" stroke="#2f5fae" stroke-width="5" stroke-linecap="round"/>
  
  <path d="M-30 -14 L-18 -22 L-12 -10 L2 -20 L10 -8" stroke="#8ec8ff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
  ${mbE(-6, 30, 26, 28, '#fff0b0')}${mbE(-38, -44, 4, 3, '#f28ab0')}
  ${mbEye(-28, -56, 7, '#e8f6ff')}${mbEye(-8, -58, 6.5, '#e8f6ff')}${brow(-38, -68, -20, -64, 4)}${brow(-14, -66, 2, -70, 4)}<path d="M-32 -34 Q-24 -28 -16 -34" stroke="${MB_OL}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
// Small base forms drawn bigger so their faces read at icon size
const _big = (o, k, n, s, dy) => { const f = o[n]; o[n] = () => `<g transform="translate(0 ${dy}) scale(${s})">${f()}</g>`; };
_big(ROCK, 0, 'clodlet', 1.15, 4); _big(SPARK, 0, 'bulbuzz', 1.3, 4); _big(WATER, 0, 'otterpop', 1.2, -2); _big(WATER, 0, 'seasquire', 1.15, 0);

// ---- batch 10: Shadow ----
// Shadow batch. Every monster faces left. Uses rope() from wind.js, gust() from wind.js, bugLegs() from fixes.js.
const bwing = (x, y, s, d, f) => mbP(`M${x} ${y} L${x + d * 30 * s} ${y - 26 * s} L${x + d * 54 * s} ${y - 6 * s} Q${x + d * 44 * s} ${y} ${x + d * 42 * s} ${y + 10 * s} Q${x + d * 34 * s} ${y + 4 * s} ${x + d * 28 * s} ${y + 14 * s} Q${x + d * 20 * s} ${y + 8 * s} ${x + d * 10 * s} ${y + 16 * s}Z`, f);
const bfing = (x, y, s, d, c) => `<path d="M${x} ${y} L${x + d * 30 * s} ${y - 26 * s} L${x + d * 42 * s} ${y + 10 * s} M${x + d * 30 * s} ${y - 26 * s} L${x + d * 28 * s} ${y + 14 * s}" stroke="${c}" stroke-width="${2 + s}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
const moon = (x, y, r, f) => mbP(`M${x} ${y - r} A${r} ${r} 0 1 0 ${x} ${y + r} A${r * .78} ${r * .78} 0 1 1 ${x} ${y - r}Z`, f);
const fuzz = (cx, cy, r, n, f) => { let d = ''; for (let i = 0; i <= n; i++) { const a = i / n * 2 * Math.PI, x = cx + r * Math.cos(a), y = cy + r * Math.sin(a);
  if (!i) d += `M${x.toFixed(1)} ${y.toFixed(1)}`; else { const am = (i - .5) / n * 2 * Math.PI, R = r * 1.14; d += ` Q${(cx + R * Math.cos(am)).toFixed(1)} ${(cy + R * Math.sin(am)).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`; } }
  return mbP(d + 'Z', f); };
const SHADOW = {
  // Flitbat: a round fuzzy bat with big ears and small scalloped wings
  flitbat: () => `${mbSil(bwing(-18, 0, .9, -1, '#4f3a8c'), bwing(18, 0, .9, 1, '#4f3a8c'), mbE(-8, 30, 5, 4, '#3a2a66'), mbE(8, 30, 5, 4, '#3a2a66'),
      mbP('M-20 -10 L-26 -44 L-4 -20Z', '#6b4fae'), mbP('M4 -20 L22 -42 L18 -8Z', '#6b4fae'), `<circle cx="0" cy="4" r="25" fill="#6b4fae"/>`)}
    ${bfing(-18, 0, .9, -1, '#7d66c4')}${bfing(18, 0, .9, 1, '#7d66c4')}
    ${mbP('M-18 -16 L-22 -36 L-9 -21Z', '#e5a0c4')}${mbP('M7 -21 L18 -35 L15 -13Z', '#e5a0c4')}
    ${mbE(-2, 14, 14, 10, '#c9b6ef')}
    ${mbEye(-11, -2, 6)}${mbEye(5, -2, 6)}${mouth(-3, 9, 4.5)}${fangs([[-6, 9]], 1.4)}${mbBlush(-18, 8)}${mbBlush(12, 8)}`,
  // Duskwing: a bigger night bat with tall ears, a moon mark on its forehead and wide wings
  duskwing: () => `${mbSil(bwing(-22, -14, 1.55, -1, '#3a2870'), bwing(22, -14, 1.55, 1, '#3a2870'),
      mbP('M-14 30 L-20 52 L-8 52Z', '#2c1f58'), mbP('M10 30 L6 52 L18 52Z', '#2c1f58'),
      mbP('M-22 -42 L-32 -86 L-6 -52Z', '#4a3488'), mbP('M4 -52 L20 -88 L22 -40Z', '#4a3488'),
      mbE(0, 2, 30, 36, '#4a3488'), `<circle cx="-4" cy="-30" r="25" fill="#4a3488"/>`)}
    ${bfing(-22, -14, 1.55, -1, '#6a52b0')}${bfing(22, -14, 1.55, 1, '#6a52b0')}
    ${mbP('M-20 -50 L-27 -78 L-10 -54Z', '#d88ab0')}${mbP('M8 -54 L18 -80 L18 -46Z', '#d88ab0')}
    ${mbE(-2, 12, 19, 22, '#9b84d6')}<path d="M-12 4 Q-2 10 8 4 M-12 14 Q-2 20 8 14" stroke="#7d66c4" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    ${moon(-4, -45, 7, '#ffe27a')}
    ${mbEye(-15, -29, 6.5)}${mbEye(4, -29, 6.5)}${brow(-22, -40, -10, -36, 3.4)}${brow(0, -37, 10, -40, 3.4)}${mouth(-6, -15, 6)}${fangs([[-11, -15], [-2, -15]], 1.4)}`,
  // Eclipteryx: a huge bat whose wings each carry an eclipse, a dark sun in a ring of gold, with storm gusts at the tips
  eclipteryx: () => `
    ${mbSil(bwing(-30, -40, 2.7, -1, '#2a1d5a'), bwing(30, -40, 2.7, 1, '#2a1d5a'),
      mbR(-18, 26, 18, 52, '#2e2160'), mbR(18, 26, 18, 52, '#2e2160'), mbE(-24, 80, 15, 7, '#1d1440'), mbE(24, 80, 15, 7, '#1d1440'),
      mbP('M-28 -88 L-46 -144 L-6 -98Z', '#2e2160'), mbP('M10 -98 L30 -144 L32 -84Z', '#2e2160'),
      mbE(0, -4, 42, 52, '#2e2160'), `<circle cx="-4" cy="-70" r="31" fill="#2e2160"/>`,
      mbP('M-40 -40 L-30 -30 L-22 -40 L-12 -30 L0 -40 L12 -30 L22 -40 L32 -30 L40 -40 Q30 -14 0 -10 Q-30 -14 -40 -40Z', '#5a44a8'))}
    ${bfing(-30, -40, 2.7, -1, '#4c3a94')}${bfing(30, -40, 2.7, 1, '#4c3a94')}
    ${[-1, 1].map(d => `<circle cx="${d * 104}" cy="-46" r="22" fill="#ffd25a" opacity=".35"/><circle cx="${d * 104}" cy="-46" r="18" fill="#ffd25a" stroke="${MB_OL}" stroke-width="2.4"/><circle cx="${d * 104 - d * 2}" cy="-46" r="14" fill="#1b1338"/>`).join('')}
    ${mbP('M-24 -96 L-38 -132 L-10 -100Z', '#8a6ad0')}${mbP('M12 -100 L26 -132 L26 -90Z', '#8a6ad0')}
    ${mbE(-2, 8, 26, 36, '#6a50b8')}<path d="M-16 -4 Q-2 4 12 -4 M-18 10 Q-2 18 14 10 M-14 24 Q-2 30 10 24" stroke="#4c3a94" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    <circle cx="-4" cy="-88" r="7" fill="#1b1338" stroke="#ffd25a" stroke-width="3"/>
    ${mbEye(-18, -70, 7, '#ffe27a')}${mbEye(4, -70, 7, '#ffe27a')}${brow(-28, -84, -10, -78, 4)}${brow(-2, -78, 14, -84, 4)}${mouth(-8, -52, 8, 3)}${fangs([[-15, -52], [-3, -52]], 1.6)}`,
  // Sheetle: a little sheet ghost with a wavy hem and two nub hands
  sheetle: () => `<g transform="translate(0 8) scale(1.2)">${mbSil(mbE(-28, 6, 9, 6, '#efeaff'), mbE(28, 6, 9, 6, '#efeaff'),
      mbP('M-26 32 Q-30 -10 -22 -26 Q0 -52 22 -26 Q30 -10 26 32 Q20 24 13 34 Q6 24 0 34 Q-6 24 -13 34 Q-20 24 -26 32Z', '#efeaff'))}
    <path d="M14 -24 Q22 -8 18 20 M-18 12 Q-16 22 -14 28" stroke="#c9bcf0" stroke-width="3" fill="none" stroke-linecap="round"/>
    ${mbEye(-11, -10, 6)}${mbEye(5, -10, 6)}<ellipse cx="-3" cy="6" rx="3.4" ry="4.2" fill="${MB_OL}"/>${mbBlush(-17, 2)}${mbBlush(11, 2)}</g>`,
  // Shroudle: a hooded shroud ghost; its face hides in the hood's shadow, with glowing eyes and floating hands
  shroudle: () => `${mbSil(mbP('M-34 -8 Q-50 -6 -58 4 L-46 16 Q-40 10 -30 12Z', '#a894e0'), mbP('M32 -12 Q46 -12 54 -4 L42 8 Q38 2 30 4Z', '#a894e0'), mbE(-52, 9, 9, 8, '#efeaff'), mbE(48, 0, 9, 8, '#efeaff'), mbP('M8 -78 Q34 -94 42 -112 Q48 -86 28 -62Z', '#b9a6ea'),
      mbP('M-40 50 Q-44 -10 -30 -50 Q-6 -90 22 -62 Q40 -40 40 50 Q32 40 24 54 Q14 40 4 56 Q-6 40 -16 54 Q-28 40 -40 50Z', '#b9a6ea'))}
    ${mbE(-6, -32, 21, 23, '#2a1f4a')}
    <path d="M-30 -10 Q-6 6 22 -12 M-34 22 Q-6 34 30 20" stroke="#8f7ad0" stroke-width="3" fill="none" stroke-linecap="round"/>
    <circle cx="-4" cy="-2" r="5.5" fill="#ffe27a" stroke="${MB_OL}" stroke-width="2.2"/>
    ${mbEye(-14, -33, 6, '#dff6ff')}${mbEye(2, -33, 6, '#dff6ff')}<path d="M-12 -18 Q-6 -14 0 -18" stroke="#8fd8ff" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
  // Wraithar: a royal phantom in a wide cloak with a high collar, a gold crown and floating clawed hands
  wraithar: () => `${mbSil(mbP('M-54 -32 Q-80 -26 -92 -8 L-76 8 Q-68 -6 -52 -4Z', '#6a4cb8'), mbP('M54 -36 Q80 -30 92 -14 L76 2 Q66 -10 52 -8Z', '#6a4cb8'), mbE(-86, -2, 13, 12, '#efeaff'), mbE(84, -8, 13, 12, '#efeaff'),
      mbP('M-44 -56 L-64 -116 L-20 -74Z', '#4a3288'), mbP('M44 -56 L64 -116 L20 -74Z', '#4a3288'),
      mbP('M-64 80 Q-70 0 -50 -50 Q-30 -82 0 -84 Q30 -82 50 -50 Q70 0 64 80 Q52 66 40 84 Q28 64 16 86 Q4 66 -8 86 Q-20 64 -32 84 Q-44 66 -56 86 Q-60 78 -64 80Z', '#7a5cc8'),
      `<circle cx="0" cy="-82" r="33" fill="#7a5cc8"/>`, mbP('M-24 -106 L-30 -138 L-14 -122 L0 -146 L14 -122 L30 -138 L24 -106Z', '#ffd25a'))}
    ${mbP('M-20 -50 Q0 -42 20 -50 L32 80 Q0 70 -32 80Z', '#4a3288')}
    <path d="M-20 -50 L-32 80 M20 -50 L32 80" stroke="#ffd25a" stroke-width="3" fill="none"/>
    ${mbE(0, -78, 24, 26, '#1f1638')}
    <circle cx="0" cy="-122" r="4.5" fill="#b48cff" stroke="${MB_OL}" stroke-width="2"/><circle cx="-24" cy="-118" r="3" fill="#ff7a9a"/><circle cx="24" cy="-118" r="3" fill="#ff7a9a"/>
    <circle cx="0" cy="-36" r="7" fill="#b48cff" stroke="${MB_OL}" stroke-width="2.4"/>
    ${mbEye(-11, -80, 7, '#ffe27a')}${mbEye(9, -80, 7, '#ffe27a')}${brow(-20, -92, -4, -86, 4)}${brow(2, -86, 18, -92, 4)}
    <path d="M-10 -62 L-6 -58 L-2 -62 L2 -58 L6 -62" stroke="#ffe27a" stroke-width="2.4" fill="none" stroke-linejoin="round"/>`,
  // Hootlet: a round owlet with a pale heart-shaped face, ear tufts and folded wings
  hootlet: () => `<g transform="translate(0 12)">${mbSil(mbE(-10, 42, 6, 4, '#f0b44a'), mbE(8, 42, 6, 4, '#f0b44a'),
      mbP('M-24 -16 L-30 -40 L-10 -22Z', '#6a5a9e'), mbP('M8 -22 L24 -40 L22 -14Z', '#6a5a9e'),
      mbE(0, 8, 28, 32, '#6a5a9e'), mbE(-26, 14, 9, 18, '#55468a'), mbE(26, 14, 9, 18, '#55468a'))}
    ${mbE(-11, -6, 13, 13, '#e6def7')}${mbE(9, -6, 13, 13, '#e6def7')}
    ${mbE(-2, 26, 16, 12, '#c9bde8')}<path d="M-10 22 l4 4 l4 -4 M0 26 l4 4 l4 -4" stroke="#8f7fc0" stroke-width="2" fill="none" stroke-linecap="round"/>
    ${mbP('M-6 2 L2 2 L-2 10Z', '#f0b44a')}<path d="M-6 2 L2 2 L-2 10Z" fill="none" stroke="${MB_OL}" stroke-width="2" stroke-linejoin="round"/>
    ${mbEye(-12, -6, 7.5)}${mbEye(8, -6, 7.5)}${mbBlush(-22, 6)}${mbBlush(18, 6)}</g>`,
  // Nightstrix: a tall winter night owl with frosted chest feathers, icy tufts and wing tips, and pale glowing eyes
  nightstrix: () => `
    ${mbSil(mbE(-12, 60, 9, 5, '#f0b44a'), mbE(10, 60, 9, 5, '#f0b44a'),
      mbP('M-30 -70 L-44 -108 L-10 -80Z', '#3f3478'), mbP('M10 -80 L32 -108 L28 -66Z', '#3f3478'),
      mbE(0, 2, 40, 54, '#3f3478'), `<circle cx="-2" cy="-50" r="33" fill="#3f3478"/>`,
      mbP('M-34 -20 Q-70 10 -62 52 L-54 40 L-50 56 L-42 42 L-36 56 L-28 26Z', '#2e2660'),
      mbP('M34 -20 Q70 10 62 52 L54 40 L50 56 L42 42 L36 56 L28 26Z', '#2e2660'))}
    ${mbP('M-62 52 L-54 40 L-50 56 L-42 42 L-36 56 L-40 34 Q-52 36 -62 52Z', '#9fd8f4')}${mbP('M62 52 L54 40 L50 56 L42 42 L36 56 L40 34 Q52 36 62 52Z', '#9fd8f4')}
    ${mbP('M-36 -82 L-42 -102 L-22 -84Z', '#9fd8f4')}${mbP('M18 -84 L30 -102 L28 -78Z', '#9fd8f4')}
    ${mbE(-4, 14, 26, 36, '#e8f2ff')}<path d="M-16 0 l6 6 l6 -6 l6 6 l6 -6 M-18 16 l6 6 l6 -6 l6 6 l6 -6 l6 6 M-14 32 l6 6 l6 -6 l6 6 l6 -6" stroke="#8fc4e4" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    ${mbE(-14, -50, 16, 16, '#d8e6f8')}${mbE(10, -50, 16, 16, '#d8e6f8')}
    ${[[-30, -16], [26, -6], [-22, -30], [30, -30]].map(([x, y]) => star4(x, y, 3.4, '#ffe27a')).join('')}
    ${mbP('M-6 -42 L4 -42 L-1 -30Z', '#f0b44a')}<path d="M-6 -42 L4 -42 L-1 -30Z" fill="none" stroke="${MB_OL}" stroke-width="2.2" stroke-linejoin="round"/>
    ${mbEye(-15, -52, 8, '#dff6ff')}${mbEye(9, -52, 8, '#dff6ff')}${brow(-26, -66, -8, -62, 4)}${brow(2, -62, 20, -66, 4)}`,
  // Silkit: a fuzzy little spider with four big eyes and a leaf-green spot
  silkit: () => `<g transform="translate(2 8) scale(1.35)">${bugLegs([[0, 10, 10, 2, 16, 36], [12, 8, 26, 2, 32, 34]], '#3a2c58', 5)}
    ${bugLegs([[-20, 10, -36, 2, -42, 36], [-10, 12, -20, 8, -24, 36], [10, 12, 18, 8, 22, 36], [20, 10, 34, 2, 42, 36]], '#7560a6', 5)}
    ${mbSil(fuzz(16, 6, 22, 14, '#5e4a8a'), fuzz(-14, 4, 17, 12, '#7560a6'))}
    ${leafP(20, 10, 18, 8, 30, '#6fc35a')}${leafP(20, 10, 14, 6, -30, '#8ad46c')}
    ${mbEye(-22, 3, 6.5)}${mbEye(-8, 1, 6.5)}<circle cx="-20" cy="-8" r="2.4" fill="${MB_OL}"/><circle cx="-11" cy="-9" r="2.4" fill="${MB_OL}"/>
    ${mouth(-16, 13, 3.4, 2.2)}</g>`,
  // Nightweaver: a big spider standing in front of its glowing web, with leaf-green markings on its back
  nightweaver: () => `${bugLegs([[-16, 6, 20, -44, 46, 66], [-8, 8, 50, -30, 84, 64]], '#2a1f40', 7)}
    ${bugLegs([[-42, 10, -76, -30, -88, 66], [-30, 18, -50, -14, -52, 68], [-18, 20, -12, 30, -10, 68]], '#5a4880', 7)}
    ${mbSil(fuzz(24, -12, 40, 20, '#33264f'), fuzz(-30, -2, 25, 14, '#5a4880'))}
    ${leafP(26, -12, 34, 14, 0, '#4fc38a')}${leafP(26, -12, 26, 11, 60, '#4fc38a')}${leafP(26, -12, 26, 11, -60, '#4fc38a')}
    <circle cx="26" cy="-12" r="6" fill="#c8ffe8" stroke="${MB_OL}" stroke-width="2.2"/>
    // eight spider eyes: a big front pair, four in a row above, one at each side
    ${mbEye(-40, -1, 6.5, '#c8ffe8')}${mbEye(-24, -2, 6, '#c8ffe8')}<circle cx="-47" cy="-13" r="3.4" fill="#c8ffe8" stroke="${MB_OL}" stroke-width="1.8"/><circle cx="-47.9" cy="-12.5" r="1.5" fill="#1d1a24"/><circle cx="-37" cy="-16" r="3.6" fill="#c8ffe8" stroke="${MB_OL}" stroke-width="1.8"/><circle cx="-37.9" cy="-15.5" r="1.6" fill="#1d1a24"/><circle cx="-27" cy="-16.5" r="3.6" fill="#c8ffe8" stroke="${MB_OL}" stroke-width="1.8"/><circle cx="-27.9" cy="-16.0" r="1.6" fill="#1d1a24"/><circle cx="-17" cy="-13" r="3.4" fill="#c8ffe8" stroke="${MB_OL}" stroke-width="1.8"/><circle cx="-17.9" cy="-12.5" r="1.5" fill="#1d1a24"/><circle cx="-53" cy="-2" r="2.8" fill="#c8ffe8" stroke="${MB_OL}" stroke-width="1.8"/><circle cx="-53.7" cy="-1.6" r="1.3" fill="#1d1a24"/><circle cx="-12" cy="-3" r="2.8" fill="#c8ffe8" stroke="${MB_OL}" stroke-width="1.8"/><circle cx="-12.7" cy="-2.6" r="1.3" fill="#1d1a24"/>
    ${fangs([[-38, 10], [-30, 10]], 1.5)}`,
  // Mimichest: a treasure chest with teeth and a lolling tongue, eyes glowing on its lid, on stubby legs
  mimichest: () => `<g transform="translate(0 -8) scale(1.2)">${mbSil(mbR(-26, 40, 11, 16, '#6a4224'), mbR(26, 40, 11, 16, '#6a4224'),
      mbP('M-42 2 L42 2 L42 44 Q0 50 -42 44Z', '#8a5a34'), mbP('M-44 -10 Q-42 -48 0 -50 Q42 -48 44 -10Z', '#9a6a3e'),
      mbE(0, -4, 40, 9, '#2a1840'), mbP('M-32 0 Q-56 2 -54 20 Q-42 24 -36 8Z', '#e86a8a'))}
    ${mbE(0, -4, 34, 6, '#5a2f8a')}
    <path d="${[-30, -18, -6, 6, 18, 30].map(x => `M${x - 5} -10 L${x} -1 L${x + 5} -10`).join(' ')}" fill="#fff" stroke="${MB_OL}" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="${[-24, -12, 0, 12, 24].map(x => `M${x - 5} 2 L${x} -6 L${x + 5} 2`).join(' ')}" fill="#fff" stroke="${MB_OL}" stroke-width="1.6" stroke-linejoin="round"/>
    ${mbP('M-30 -46 L-22 -48 L-22 -10 L-30 -10Z', '#e8b84a')}${mbP('M22 -48 L30 -46 L30 -10 L22 -10Z', '#e8b84a')}
    ${mbP('M-30 2 L-22 2 L-22 46 L-30 45Z', '#e8b84a')}${mbP('M22 2 L30 2 L30 45 L22 46Z', '#e8b84a')}
    ${mbP('M-8 8 L8 8 L8 24 L-8 24Z', '#e8b84a')}<path d="M-8 8 L8 8 L8 24 L-8 24Z" fill="none" stroke="${MB_OL}" stroke-width="2.2"/><circle cx="0" cy="15" r="2.6" fill="${MB_OL}"/>
    <path d="M-44 14 Q-48 12 -50 16" stroke="${MB_OL}" stroke-width="0"/>
    ${mbEye(-12, -30, 6.5, '#ffe27a')}${mbEye(6, -30, 6.5, '#ffe27a')}${brow(-20, -40, -6, -36, 3.6)}${brow(0, -36, 14, -40, 3.6)}
    </g>`,
};

// ---- batch 11: Legendaries ----
// Legendaries, one per region. Every monster faces left. Uses rope, gust (wind.js), wave (water.js), leafP (leaf.js), bolt/zig (spark.js), star4/flake (oldd.js), moon (shadow.js).
const cloud = (x, y, s, f) => [[0, 0, 16], [16, -6, 18], [32, 0, 14], [-14, 2, 12]].map(([dx, dy, r]) => `<circle cx="${x + dx * s}" cy="${y + dy * s}" r="${r * s}" fill="${f}"/>`).join('');
const LEGEND = {
  // Verdaurel (Meadow): a great stag whose antlers are a living tree in bloom
  verdaurel: () => `
    ${rope('M-62 -66 Q-72 -100 -94 -118', '#7a5a36', 8)}${rope('M-74 -92 Q-96 -96 -110 -84', '#7a5a36', 6)}
    ${rope('M-54 -68 Q-38 -104 -20 -124', '#7a5a36', 8)}${rope('M-42 -98 Q-22 -98 -8 -88', '#7a5a36', 6)}${rope('M-58 -70 Q-58 -110 -60 -132', '#7a5a36', 7)}
    ${mbSil(...[[-98, -126, 22], [-114, -86, 14], [-18, -132, 22], [-6, -88, 14], [-60, -142, 20]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#5cb85c"/>`))}
    ${[[-104, -134, 10], [-90, -120, 9], [-26, -140, 10], [-10, -126, 9], [-66, -150, 9]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#7ed07a"/>`).join('')}
    ${[[-100, -122], [-112, -90], [-14, -128], [-4, -92], [-56, -144], [-86, -136], [-30, -124]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.6" fill="#ff9ac4" stroke="${MB_OL}" stroke-width="1.4"/>`).join('')}
    ${mbSil(mbR(-34, 26, 12, 54, '#8a6640'), mbR(60, 24, 12, 56, '#8a6640'), mbE(78, -6, 10, 13, '#f0e2c4'),
      mbE(14, 6, 62, 34, '#a07a4e'), mbP('M-22 -14 L-42 -60 L-64 -52 L-46 2Z', '#a07a4e'),
      mbR(-18, 28, 12, 54, '#a07a4e'), mbR(44, 26, 12, 56, '#a07a4e'),
      mbE(-64, -52, 21, 17, '#a07a4e'), mbE(-88, -44, 16, 11, '#a07a4e'), mbP('M-50 -60 Q-34 -82 -26 -76 Q-34 -60 -48 -52Z', '#a07a4e'))}
    ${[-34, -18, 44, 60].map(x => mbE(x, 82, 8, 4, '#4a3a2a')).join('')}
    ${mbE(14, 24, 44, 12, '#f0e2c4')}${mbE(-38, -10, 12, 18, '#f0e2c4')}
    ${[[20, -14], [40, -18], [58, -8], [30, -2]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.4" fill="#f0e2c4"/>`).join('')}
    ${leafP(-36, -2, 16, 7, 0, '#ffd25a')}
    <circle cx="-102" cy="-45" r="5" fill="${MB_OL}"/>${mbP('M-46 -60 Q-36 -74 -32 -72 Q-36 -62 -44 -56Z', '#e8b0a0')}
    ${mbEye(-68, -54, 6.5)}${brow(-78, -64, -62, -64, 3.4)}<path d="M-100 -36 Q-92 -32 -84 -36" stroke="${MB_OL}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
  // Isletorr (Beach): a giant sea turtle carrying a little island, palm tree and all, on its shell
  isletorr: () => `
    ${rope('M14 -46 Q2 -96 22 -138', '#9a6a3e', 9)}
    ${[-150, -110, -60, -20, 20].map(a => leafP(22, -138, 48, 14, a, '#4caf50')).join('')}
    <circle cx="16" cy="-132" r="5" fill="#8a5a2e" stroke="${MB_OL}" stroke-width="2"/><circle cx="28" cy="-132" r="5" fill="#8a5a2e" stroke="${MB_OL}" stroke-width="2"/>
    ${mbSil(mbP('M70 34 Q104 56 116 82 Q86 86 58 56Z', '#5ab8b0'), mbP('M-56 34 Q-98 54 -122 84 Q-82 88 -40 56Z', '#5ab8b0'),
      mbE(4, 38, 92, 20, '#5ab8b0'), mbE(-98, 16, 22, 16, '#5ab8b0'), `<circle cx="-120" cy="4" r="23" fill="#5ab8b0"/>`,
      mbP('M-88 38 Q-82 -34 4 -40 Q90 -34 96 38Z', '#8a7f70'), mbP('M-58 -26 Q4 -74 64 -26 Q4 -36 -58 -26Z', '#f0d89a'))}
    ${mbP('M-88 38 Q4 52 96 38 Q4 44 -88 38Z', '#e8d8a8')}
    <path d="M-60 0 L-30 -22 L10 -24 L46 -20 L72 2 M-30 -22 L-36 30 M10 -24 L8 34 M46 -20 L50 32 M-70 20 L80 20" stroke="#6a6052" stroke-width="2.6" fill="none" stroke-linejoin="round"/>
    ${mbP('M34 -38 Q44 -56 58 -40Z', '#9a9088')}<path d="M34 -38 Q44 -56 58 -40Z" fill="none" stroke="${MB_OL}" stroke-width="2.2"/>
    <path d="M-36 -38 l-3 -8 M-30 -40 l0 -9 M-24 -40 l3 -8 M50 -32 l-2 -8 M56 -32 l2 -8" stroke="#3a8a3a" stroke-width="2.6" stroke-linecap="round"/>
    ${[[-112, -10], [-132, 12], [-96, 24], [86, 60], [-80, 60]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.4" fill="#3a9890"/>`).join('')}
    ${mbEye(-126, -2, 6.5)}${brow(-136, -12, -120, -12, 3.4)}<path d="M-142 12 Q-132 18 -122 14" stroke="${MB_OL}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`,
  // Geodrake (Caves): a crystal dragon with a stone hide, crystal horns, spines and faceted crystal wings
  geodrake: () => `${mbSil(mbP('M-2 -20 L24 -138 L40 -26Z', '#bfeaf8'), mbP('M18 -24 L82 -152 L70 -26Z', '#a8e2f6'), mbP('M44 -22 L128 -122 L92 -26Z', '#bfeaf8'))}
    <path d="M19 -22 L24 -138 M44 -24 L82 -152 M68 -24 L128 -122" stroke="#e8f9ff" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    ${mbSil(mbP('M60 10 Q130 0 150 36 L170 20 L162 52 L142 48 Q120 26 66 40Z', '#6e7a90'),
      mbR(-34, 26, 18, 52, '#5a6478'), mbR(56, 24, 18, 54, '#5a6478'),
      ...[[16, -26], [38, -24], [60, -16], [80, -2]].map(([x, y]) => mbP(`M${x - 9} ${y + 6} L${x} ${y - 22} L${x + 9} ${y + 6}Z`, '#9fe0f4')),
      mbE(16, 8, 60, 36, '#6e7a90'), mbP('M-10 -4 L-42 -62 L-82 -46 L-52 16Z', '#6e7a90'),
      mbP('M-70 -66 L-58 -112 L-54 -66Z', '#9fe0f4'), mbP('M-58 -64 L-32 -100 L-44 -60Z', '#9fe0f4'),
      mbE(-74, -52, 25, 19, '#6e7a90'), mbP('M-90 -64 L-128 -52 L-124 -38 L-88 -36Z', '#6e7a90'),
      mbR(-16, 28, 18, 52, '#6e7a90'), mbR(38, 26, 18, 54, '#6e7a90'))}
    ${mbP('M162 52 L170 20 L178 50Z', '#9fe0f4')}
    ${mbE(10, 26, 44, 12, '#a8b4c4')}<path d="M-14 20 v12 M6 22 v12 M26 22 v12 M44 20 v10" stroke="#8a96a8" stroke-width="2"/>
    <path d="M-30 -6 l10 6 l-4 10 M40 -8 l8 10 M100 24 l10 -4" stroke="#4e5868" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    <circle cx="-120" cy="-50" r="3" fill="${MB_OL}"/><path d="M-124 -40 L-92 -38" stroke="${MB_OL}" stroke-width="2.4"/>${fangs([[-112, -40], [-100, -40]], 1.5)}
    ${mbEye(-80, -56, 7, '#dff6ff')}${brow(-92, -68, -72, -64, 4)}`,
  // Solarix (Volcano): a sun phoenix with a ring of sunlight behind it, wings of flame feathers and a long burning tail
  solarix: () => `<circle cx="-4" cy="-44" r="74" fill="#ffd25a" opacity=".22"/>
    
    ${mbSil(mbP('M20 30 Q60 50 70 84 Q50 70 40 80 Q40 60 10 40Z', '#ff6a1c'), mbP('M10 30 Q30 70 16 86 Q6 66 -6 74 Q4 54 -8 36Z', '#ff8a2e'), mbP('M24 24 Q86 30 110 66 Q84 58 74 68 Q66 46 18 38Z', '#ffb03a'),
      mbP('M-20 -30 Q-90 -56 -150 -128 Q-126 -116 -112 -96 Q-132 -96 -142 -78 Q-112 -72 -100 -58 Q-122 -54 -126 -38 Q-82 -28 -22 -6Z', '#ff8a2e'),
      mbP('M20 -30 Q90 -56 150 -128 Q126 -116 112 -96 Q132 -96 142 -78 Q112 -72 100 -58 Q122 -54 126 -38 Q82 -28 22 -6Z', '#ff8a2e'),
      mbE(0, -4, 30, 44, '#ffb03a'), `<circle cx="-12" cy="-58" r="23" fill="#ffb03a"/>`, mbFl(-8, -76, 1.1, '#ff6a1c'), mbP('M-32 -62 L-56 -54 L-32 -46Z', '#e8641c'))}
    ${mbP('M-26 -36 Q-80 -52 -126 -100 Q-92 -70 -40 -22Z', '#ffd25a')}${mbP('M26 -36 Q80 -52 126 -100 Q92 -70 40 -22Z', '#ffd25a')}
    ${mbFl(-8, -78, .65, '#ffe27a')}
    ${mbE(-4, 6, 18, 28, '#ffe27a')}<circle cx="-4" cy="0" r="9" fill="#fff6c0" stroke="#e8a814" stroke-width="2.4"/>
    <path d="M-10 46 v14 l-6 4 M-10 60 l6 4 M8 46 v14 l-6 4 M8 60 l6 4" stroke="#c86a1c" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    ${mbEye(-20, -60, 6.5)}${brow(-30, -72, -12, -68, 4)}`,
  // Eclipsar (Woods): a night lion with a mane of stars, a crescent moon over its brow and frost at its paws
  eclipsar: () => `${rope('M80 -2 Q120 -10 116 -50 Q112 -70 130 -76', '#3a3470', 10)}${star4(132, -80, 11, '#ffe27a')}
    ${mbSil(mbR(-30, 26, 20, 54, '#2a2660'), mbR(60, 24, 20, 56, '#2a2660'), mbE(24, 6, 62, 34, '#3a3470'),
      mbR(-12, 28, 20, 54, '#3a3470'), mbR(42, 26, 20, 56, '#3a3470'))}
    ${[-30, -12, 42, 60].map(x => mbE(x, 80, 13, 7, '#dff2ff')).join('')}
    ${mbSil(mbP([...Array(18)].map((_, i) => { const a = i * Math.PI / 9 - Math.PI / 2, r = i % 2 ? 44 : 62; return `${i ? 'L' : 'M'}${(-56 + r * Math.cos(a)).toFixed(0)} ${(-34 + r * Math.sin(a)).toFixed(0)}`; }).join(' ') + 'Z', '#1e1a46'))}
    ${[...Array(9)].map((_, i) => { const a = i * Math.PI * 2 / 9 - Math.PI / 2; return star4(-56 + 54 * Math.cos(a), -34 + 54 * Math.sin(a), 5, '#ffe27a'); }).join('')}
    <path d="M-48 -110 A18 18 0 1 0 -48 -74 A5 18 0 1 1 -48 -110Z" fill="#ffe27a" stroke="${MB_OL}" stroke-width="2.6" stroke-linejoin="round"/>
    <circle cx="-58" cy="-30" r="32" fill="#4a4488" stroke="${MB_OL}" stroke-width="3"/>
    ${mbE(-72, -16, 17, 13, '#7a74b8')}<path d="M-82 -22 L-74 -14 L-66 -22Z" fill="${MB_OL}"/><path d="M-74 -14 v6 M-84 -6 Q-74 -2 -64 -6" stroke="${MB_OL}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    
    ${mbEye(-74, -38, 7, '#dff6ff')}${mbEye(-52, -40, 7, '#dff6ff')}${brow(-84, -50, -68, -46, 4)}${brow(-58, -48, -42, -52, 4)}`,
  // Voltarra (Storm Peak): a thunder serpent dragon coiling through storm clouds, with bolt-shaped horns and cloud fins
  voltarra: () => `${mbSil(cloud(44, 74, 1.3, '#c8d0e8'), cloud(-120, 70, 1, '#c8d0e8'))}
    ${rope('M-56 -70 Q10 -134 60 -60 Q100 10 36 40 Q-20 64 -60 60 Q-90 56 -110 72', '#f6c832', 30)}
    <path d="M-56 -70 Q10 -134 60 -60 Q100 10 36 40 Q-20 64 -60 60 Q-90 56 -110 72" stroke="#fff2b8" stroke-width="10" fill="none" stroke-linecap="round" stroke-dasharray="14 8"/>
    ${[[6, -110], [52, -86], [78, -30], [60, 22], [0, 50]].map(([x, y]) => bolt(x - 6, y + 4, 1.2, '#5cc8ff')).join('')}
    ${mbSil(mbP('M20 -96 Q40 -150 76 -140 Q56 -124 64 -110 Q44 -110 40 -90Z', '#e8f0ff'), mbP('M40 30 Q70 70 100 60 Q80 50 84 36 Q64 40 52 22Z', '#e8f0ff'),
      mbP('M-112 66 L-140 60 L-124 76 L-148 84 L-112 82Z', '#5cc8ff'),
      mbE(-74, -70, 30, 22, '#f6c832'), mbP('M-92 -80 L-130 -70 L-126 -54 L-88 -56Z', '#f6c832'),
      mbP('M-78 -88 L-92 -116 L-80 -112 L-90 -140 L-62 -100 L-72 -102 L-62 -88Z', '#5cc8ff'), mbP('M-60 -86 L-60 -114 L-50 -108 L-44 -134 L-38 -96 L-46 -98 L-46 -84Z', '#5cc8ff'))}
    ${rope('M-122 -58 Q-140 -40 -156 -48', '#ffe27a', 3)}${rope('M-112 -56 Q-120 -30 -138 -24', '#ffe27a', 3)}
    ${mbP('M-126 -62 L-92 -60', '#000')}<path d="M-128 -62 L-92 -60" stroke="${MB_OL}" stroke-width="2.4"/>${fangs([[-118, -62], [-106, -61]], 1.5)}<circle cx="-124" cy="-72" r="3" fill="${MB_OL}"/>
    
    ${mbEye(-78, -74, 7, '#e8f6ff')}${brow(-90, -86, -70, -82, 4)}`,
};

// ---- Spark, second pass ----
// Spark batch, second pass: every part joined to the body, no loose sparks.
const SPK_Y = '#f6c62e', SPK_YD = '#e3ad1c', SPK_YL = '#fff0b0', SPK_B = '#2f86e0', SPK_LB = '#8fd4ff';
const earTip = (d) => `<path d="${d}" fill="${SPK_B}"/>`;
// Joltbun: a round yellow bunny with blue-tipped ears, a bolt-shaped tuft and a puffy blue tail
SPARK.joltbun = () => `${mbSil(`<circle cx="32" cy="18" r="11" fill="${SPK_LB}"/>`,
    mbE(-12, 44, 11, 5, SPK_YD), mbE(18, 44, 11, 5, SPK_YD),
    mbP('M-28 -18 Q-36 -50 -27 -62 Q-16 -52 -16 -20Z', SPK_Y), mbP('M-10 -22 Q-6 -56 5 -62 Q11 -48 2 -18Z', SPK_Y),
    mbE(6, 20, 28, 25, SPK_Y), mbE(-14, -6, 22, 20, SPK_Y), bolt(-18, -22, .8, '#ffe14d'))}
    ${earTip('M-31 -52 Q-30 -60 -27 -62 Q-20 -56 -19 -50 Q-25 -47 -31 -52Z')}${earTip('M0 -54 Q3 -60 5 -62 Q10 -54 8 -48 Q3 -48 0 -54Z')}
    ${mbE(0, 28, 15, 11, SPK_YL)}
    ${mbEye(-23, -8, 5.5)}${mbEye(-8, -10, 5)}${mouth(-16, 3, 3, 2)}<ellipse cx="-30" cy="2" rx="4.5" ry="3.5" fill="#ff8a5a" opacity=".8"/>`;
// Jolthare: a crouched hare, swept-back ears, strong hind leg and two front legs set under the chest
SPARK.jolthare = () => `${mbSil(`<circle cx="50" cy="20" r="13" fill="${SPK_LB}"/>`,
    mbR(-26, 28, 12, 40, SPK_YD), mbR(-10, 32, 12, 36, SPK_YD), mbE(26, 64, 24, 7, SPK_YD),
    mbP('M-36 -26 Q-32 -70 -6 -86 Q-4 -60 -22 -28Z', SPK_Y), mbP('M-22 -28 Q-2 -64 22 -74 Q14 -48 -8 -22Z', SPK_Y),
    mbE(14, 26, 40, 28, SPK_Y), mbE(34, 40, 24, 22, SPK_YD), mbE(-18, 10, 18, 22, SPK_Y), mbE(-30, -14, 24, 21, SPK_Y))}
    ${earTip('M-12 -78 Q-8 -84 -6 -86 Q-4 -76 -6 -68 Q-10 -70 -12 -78Z')}${earTip('M14 -68 Q19 -72 22 -74 Q19 -64 14 -58 Q11 -62 14 -68Z')}
    ${mbE(-14, 24, 11, 14, SPK_YL)}
    <path d="M40 26 l-8 10 h8 l-8 12" stroke="${SPK_B}" stroke-width="3.4" fill="none" stroke-linejoin="round" stroke-linecap="round"/>
    ${mbEye(-41, -18, 6)}${mbEye(-26, -20, 5.5)}${brow(-48, -28, -36, -27, 3)}${mouth(-40, -3, 3, 2)}<ellipse cx="-48" cy="-6" rx="5" ry="3.8" fill="#ff8a5a" opacity=".8"/>`;
// Thunderjack: an upright jackrabbit boxer, long blue-tipped ears, a bolt-shaped tail and big fists
SPARK.thunderjack = () => `${mbSil(mbP('M38 26 L80 0 L68 26 L92 22 L50 56Z', '#5ac8ff'),
    `<g transform="rotate(-24 38 -2)">${mbR(38, -2, 16, 40, SPK_YD)}</g>`, `<circle cx="56" cy="34" r="11" fill="${SPK_YD}"/>`,
    mbE(-26, 80, 22, 7, SPK_YD), mbE(18, 80, 22, 7, SPK_YD), mbE(-16, 58, 18, 18, SPK_Y), mbE(22, 58, 18, 18, SPK_Y),
    mbP('M-24 -64 Q-32 -110 -16 -130 Q-4 -104 -8 -66Z', SPK_Y), mbP('M0 -66 Q6 -108 28 -124 Q32 -96 12 -62Z', SPK_Y),
    mbE(4, 22, 38, 42, SPK_Y), mbE(-6, -22, 16, 12, SPK_Y), mbE(-8, -46, 26, 24, SPK_Y),
    `<g transform="rotate(26 -30 0)">${mbR(-30, 0, 16, 40, SPK_Y)}</g>`, `<circle cx="-48" cy="36" r="12" fill="${SPK_Y}"/>`)}
    ${earTip('M-21 -120 Q-18 -127 -16 -130 Q-8 -116 -7 -106 Q-15 -108 -21 -120Z')}${earTip('M17 -112 Q22 -120 28 -124 Q30 -112 26 -102 Q20 -104 17 -112Z')}
    ${mbE(-4, 26, 22, 28, SPK_YL)}
    <path d="M-14 4 l-6 10 h8 l-6 10" stroke="${SPK_B}" stroke-width="3.4" fill="none" stroke-linejoin="round" stroke-linecap="round"/>
    <path d="M28 50 l-6 10 h8 l-6 10" stroke="${SPK_B}" stroke-width="3.4" fill="none" stroke-linejoin="round" stroke-linecap="round"/>
    ${mbEye(-20, -50, 6.5)}${mbEye(-3, -52, 6)}${brow(-28, -61, -14, -57, 4)}${brow(-8, -59, 4, -63, 4)}${mouth(-13, -34, 4, 2.4)}<ellipse cx="-28" cy="-38" rx="5" ry="3.8" fill="#ff8a5a" opacity=".8"/>`;
// plug tail: a grey plug head with two (or three) metal prongs, joined to the tail tip
const plug = (x, y, h, n) => [mbP(`M${x} ${y} L${x + h * .8} ${y} L${x + h * .8} ${y + h} L${x} ${y + h}Z`, '#6b7080'),
  ...[...Array(n)].map((_, i) => { const py = y + h * (i + 1) / (n + 1) - 2; return mbP(`M${x + h * .8} ${py} H${x + h * .8 + h * .5} V${py + 4} H${x + h * .8}Z`, '#b4bac6'); })];
const diamonds = (pts, f) => pts.map(([x, y]) => `<path d="M${x} ${y - 4} L${x + 4} ${y} L${x} ${y + 4} L${x - 4} ${y}Z" fill="${f}"/>`).join('');
const tongue = (x, y) => `<path d="M${x} ${y} H${x - 9} M${x - 9} ${y} l-4 -3 M${x - 9} ${y} l-4 3" stroke="#e8506a" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
// Coilet: a small coiled snake whose tail ends in a plug
SPARK.coilet = () => `${mbSil(mbP('M30 32 Q44 30 52 22 L56 32 Q44 44 28 42Z', '#e8b414'), ...plug(52, 18, 16, 2),
    mbE(8, 36, 32, 12, '#e8b414'), mbE(6, 22, 24, 11, '#f2c42a'),
    mbP('M-16 24 Q-24 0 -16 -16 L4 -16 Q-2 2 8 20Z', '#f2c42a'), mbE(-8, -24, 18, 15, '#f6cc34'))}
    <path d="M-12 20 Q-18 2 -10 -10 L-4 -10 Q-10 4 -4 18Z" fill="${SPK_YL}"/>
    ${diamonds([[-6, 22], [10, 20], [24, 24], [-10, 40], [10, 42], [28, 38]], SPK_B)}
    ${tongue(-25, -18)}${mbEye(-16, -26, 5)}${mbEye(-2, -28, 4.5)}${mbBlush(-20, -14)}`;
// Voltcoil: a bigger coil with a bolt crest and a heavier plug tail
SPARK.voltcoil = () => `${mbSil(mbP('M50 52 Q70 48 78 38 L84 50 Q70 66 46 66Z', '#e0aa14'), ...plug(78, 32, 22, 2),
    mbE(8, 58, 50, 14, '#e0aa14'), mbE(6, 42, 40, 13, '#eab61c'), mbE(4, 28, 30, 11, '#f2c42a'),
    mbP('M-18 30 Q-30 -10 -18 -36 L6 -36 Q-4 -6 10 26Z', '#f2c42a'),
    mbP('M-8 -60 L2 -82 L5 -68 L16 -78 L12 -56Z', SPK_B), mbE(-10, -46, 24, 19, '#f6cc34'))}
    <path d="M-14 26 Q-24 -6 -14 -30 L-6 -30 Q-14 -4 -6 24Z" fill="${SPK_YL}"/>
    ${diamonds([[-6, 28], [12, 26], [-18, 44], [2, 46], [22, 44], [38, 46], [-24, 60], [-2, 62], [22, 62], [44, 60]], SPK_B)}
    ${tongue(-33, -40)}${mbEye(-20, -48, 6)}${mbEye(-3, -50, 5.5)}${brow(-27, -58, -15, -56, 3)}${brow(-8, -58, 3, -61, 3)}`;
// Teslasp: a cobra with a wide blue hood studded with copper coils, three-prong plug tail
SPARK.teslasp = () => `${mbSil(mbP('M66 68 Q90 62 100 48 L106 60 Q90 80 60 84Z', '#d49a10'), ...plug(98, 38, 28, 3),
    mbE(8, 74, 64, 16, '#d49a10'), mbE(6, 56, 52, 15, '#e0aa14'), mbE(4, 40, 40, 13, '#eab61c'),
    mbP('M-24 42 Q-30 10 -22 -10 L4 -10 Q0 14 14 38Z', '#eab61c'),
    mbP('M-10 -98 Q-76 -92 -68 -44 Q-56 -12 -22 -4 L2 -4 Q36 -12 48 -44 Q56 -92 -10 -98Z', '#3a68c8'))}
    <path d="M-10 -86 Q-62 -80 -56 -46 Q-46 -22 -20 -16 L0 -16 Q26 -22 36 -46 Q42 -80 -10 -86Z" fill="#5a8ae0"/>
    ${[[-50, -62], [-44, -38], [30, -62], [24, -38], [-26, -40], [6, -40]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#d9792a" stroke="${MB_OL}" stroke-width="2"/><circle cx="${x}" cy="${y}" r="2" fill="#ffd08a"/>`).join('')}
    <path d="M-18 38 Q-24 12 -16 -4" stroke="${SPK_YL}" stroke-width="7" fill="none" stroke-linecap="round"/>
    ${diamonds([[-10, 40], [10, 38], [26, 42], [-30, 56], [-8, 58], [16, 58], [38, 56], [-40, 74], [-14, 76], [14, 76], [42, 74], [62, 72]], SPK_B)}
    ${mbSil(mbE(-10, -78, 24, 20, '#f6cc34'))}
    <circle cx="-10" cy="-92" r="4" fill="#8fe0ff" stroke="${MB_OL}" stroke-width="1.8"/>
    ${tongue(-33, -68)}${mbEye(-20, -80, 7, '#fff6a8')}${mbEye(-1, -82, 6.5, '#fff6a8')}${brow(-29, -91, -14, -87, 3.8)}${brow(-6, -89, 7, -93, 3.8)}${fangs([[-24, -64], [-10, -64]], 1.4)}`;
// Ampereel: a long eel in an S-curve, blue dorsal fin and tail fin, glowing side spots
SPARK.ampereel = () => `${mbSil(mbP('M-34 8 L-28 -14 L-16 14 L-4 -4 L4 26 L18 12 L22 32Z', '#3aa8f0'), mbP('M28 32 L40 8 L50 26 L64 0 L70 16Z', '#3aa8f0'),
    mbP('M82 4 L120 -22 L110 12 L124 40 L90 20Z', '#3aa8f0'), mbP('M-70 -22 L-60 -44 L-50 -22Z', '#3aa8f0'),
    mbP('M-60 -16 Q-20 32 20 32 Q54 32 84 2 L92 18 Q58 60 20 60 Q-24 60 -60 18Z', '#e8b414'), mbE(-66, -2, 28, 24, '#f2c42a'))}
    <path d="M-44 22 Q-14 52 20 52 Q54 52 84 20" stroke="${SPK_YL}" stroke-width="6" fill="none" stroke-linecap="round"/>
    ${[[-14, 38], [20, 42], [52, 34]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.5" fill="#8fe0ff" stroke="${MB_OL}" stroke-width="1.8"/>`).join('')}
    <path d="M-46 -10 q5 6 0 12 M-40 -12 q5 7 0 14" stroke="#b8860e" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    ${mbEye(-76, -8, 7, '#fff6a8')}${mbEye(-58, -10, 6.5, '#fff6a8')}${brow(-84, -20, -70, -16, 4)}${brow(-64, -18, -51, -22, 4)}
    <path d="M-90 8 Q-78 16 -62 10" stroke="${MB_OL}" stroke-width="2.6" fill="none" stroke-linecap="round"/>${fangs([[-84, 10], [-72, 12]], 1.4)}`;
// Bulbuzz: a little bug whose body is a lightbulb with a screw base for a stinger
SPARK.bulbuzz = () => `${rope('M-22 -6 Q-28 -24 -36 -30', '#3a3240', 2.5)}${rope('M-10 -9 Q-10 -26 -18 -34', '#3a3240', 2.5)}
  ${bugLegs([[-14, 22, -18, 34, -22, 44], [0, 24, 0, 36, -2, 44], [16, 26, 20, 36, 22, 44]], '#3a3240', 3)}
  ${mbSil(mbP('M4 -6 Q-4 -40 18 -42 Q30 -30 10 -4Z', '#dff4ff'), mbP('M10 -4 Q24 -34 42 -28 Q42 -12 14 0Z', '#cfeaff'),
    mbP('M38 2 L50 4 L50 18 L38 20Z', '#9aa0ac'), mbE(52, 11, 3, 5, '#6b7080'),
    mbE(20, 11, 22, 19, '#fff4a8'), mbE(-14, 8, 20, 19, '#ffd23a'))}
  ${[-36, -18].map((x, i) => `<circle cx="${x}" cy="${[-30, -34][i]}" r="4.5" fill="#fff27a" stroke="${MB_OL}" stroke-width="2"/>`).join('')}
  <path d="M41 7 L49 8 M41 12 L49 13" stroke="#6b7080" stroke-width="1.8"/>
  <path d="M12 13 q3 -8 6 0 q3 -8 6 0" stroke="#e89a14" stroke-width="2.2" fill="none" stroke-linecap="round"/>
  <path d="M8 2 Q14 -4 22 -4" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>
  ${mbEye(-20, 6, 5.5)}${mbEye(-6, 4, 5)}${mouth(-13, 16, 3, 2)}${mbBlush(-26, 14)}`;
// Filamoth: a night moth with a glowing lightbulb abdomen, deep blue wings with yellow veins and eye spots
SPARK.filamoth = () => `${rope('M-10 -40 Q-24 -64 -40 -72', '#3a3240', 3)}${rope('M2 -40 Q8 -66 24 -78', '#3a3240', 3)}
  ${bugLegs([[-6, 0, -22, 10, -28, 22], [10, 0, 26, 10, 32, 22]], '#3a3240', 3)}
  ${mbSil(mbP('M-4 -14 Q-60 -70 -100 -50 Q-96 -6 -10 0Z', '#3d5aa8'), mbP('M8 -14 Q60 -74 104 -54 Q100 -8 14 0Z', '#34509a'),
    mbP('M-6 0 Q-70 6 -78 40 Q-40 52 -4 12Z', '#3d5aa8'), mbP('M10 0 Q74 8 82 42 Q44 54 8 12Z', '#34509a'),
    mbP('M-8 58 L12 58 L10 72 L-6 72Z', '#9aa0ac'), mbE(2, 74, 5, 3, '#6b7080'),
    mbE(2, 30, 22, 30, '#fff4a8'), mbE(2, -8, 14, 16, '#3a3240'), mbE(-4, -30, 14, 13, '#3a3240'))}
  ${[[-40, -72], [24, -78]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#fff27a" stroke="${MB_OL}" stroke-width="2"/>`).join('')}
  <path d="M-14 -10 L-48 -38 L-60 -30 L-86 -46 M20 -10 L52 -40 L64 -32 L90 -50 M-12 8 L-44 20 L-66 34 M14 8 L48 20 L70 36" stroke="#ffe27a" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
  ${[[-70, -26], [72, -30]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="#ffe27a" stroke="${MB_OL}" stroke-width="2"/><circle cx="${x}" cy="${y}" r="4" fill="#1d1a24"/>`).join('')}
  ${mbE(2, 30, 14, 20, '#fffbd8')}
  <path d="M-8 34 q4 -10 8 0 q4 -10 8 0" stroke="#e89a14" stroke-width="2.4" fill="none" stroke-linecap="round"/>
  <path d="M-6 62 L10 62 M-5 67 L9 67" stroke="#6b7080" stroke-width="1.8"/>
  ${mbEye(-10, -32, 5, '#ffe27a')}${mbEye(2, -33, 4.5, '#ffe27a')}`;
// Ozonie: a puffy storm cloud whose lightning bolt hangs down from it like a tail
SPARK.ozonie = () => `${mbSil(mbP('M-6 16 L12 16 L4 36 L16 36 L-8 70 L-2 46 L-12 46Z', '#ffd23a'),
    ...[[-26, 2, 20], [0, -16, 26], [26, 0, 20], [0, 8, 28]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#b6c2dc"/>`))}
  ${mbE(0, 20, 30, 8, '#9eaacb')}
  <path d="M-12 -22 Q-4 -32 8 -30" stroke="#e4eaf6" stroke-width="4" fill="none" stroke-linecap="round"/>
  ${mbEye(-12, 0, 6)}${mbEye(6, -2, 5.5)}${mouth(-3, 12, 3.5, 2.2)}<ellipse cx="-22" cy="10" rx="4.5" ry="3.4" fill="#ffd23a" opacity=".9"/><ellipse cx="16" cy="8" rx="4.5" ry="3.4" fill="#ffd23a" opacity=".9"/>`;

// ---- fresh-eyes redraws ----
// Fresh-eyes pass: redraws of designs that read badly to a new viewer.
const OT = '#9a6a48', OTD = '#7a5038', OTL = '#ecd6bc';
// Otterpop: a small otter sitting up on its tail, holding a pink clam shell in both paws
WATER.otterpop = () => `${mbSil(mbP('M12 34 Q40 40 52 28 Q50 46 14 48Z', OTD),
    mbE(-12, 46, 10, 5, OTD), mbE(10, 46, 10, 5, OTD), mbE(0, 22, 23, 25, OT),
    `<circle cx="-16" cy="-30" r="6" fill="${OT}"/>`, `<circle cx="12" cy="-30" r="6" fill="${OT}"/>`, `<circle cx="-2" cy="-14" r="19" fill="${OT}"/>`,
    mbP('M-12 18 Q0 2 12 18 Q0 26 -12 18Z', '#f4b8cc'), mbE(-12, 18, 7, 6, OTD), mbE(12, 18, 7, 6, OTD))}
    ${mbE(0, 34, 13, 10, OTL)}${mbE(-2, -7, 11, 7.5, OTL)}${mbE(-2, -11, 3.4, 2.6, MB_OL)}
    <path d="M-4 18 L0 10 M2 18 L0 10" stroke="#d68aa6" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M-6 -4 Q-2 0 2 -4" stroke="${MB_OL}" stroke-width="2" fill="none" stroke-linecap="round"/>
    ${mbEye(-10, -18, 5)}${mbEye(6, -18, 4.6)}${mbBlush(-16, -6)}${mbBlush(12, -6)}`;
// Torrentter: a big otter on all fours with a breaking wave rising from its back and a broad flat tail
WATER.torrentter = () => `${mbSil(mbP('M48 22 Q90 26 108 8 Q106 34 52 42Z', '#5e3c2a'),
    mbP('M-26 14 Q-24 -24 6 -40 Q38 -52 58 -24 Q46 -30 38 -20 Q48 -8 40 8 L30 16Z', '#4a9ce8'),
    mbR(36, 36, 17, 44, '#6a4430'), mbE(30, 80, 15, 6, '#5e3c2a'), mbR(-30, 36, 17, 44, '#6a4430'), mbE(-36, 80, 15, 6, '#5e3c2a'),
    mbE(4, 30, 54, 28, '#8a5a3a'), mbE(-36, 10, 20, 20, '#8a5a3a'),
    `<circle cx="-60" cy="-24" r="6" fill="#8a5a3a"/>`, `<circle cx="-40" cy="-26" r="6" fill="#8a5a3a"/>`, mbE(-50, -6, 25, 21, '#8a5a3a'))}
    <path d="M-14 0 Q-6 -26 16 -34 Q36 -40 48 -28" stroke="#d8f0ff" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M30 -22 Q40 -16 36 -4" stroke="#d8f0ff" stroke-width="3.4" fill="none" stroke-linecap="round"/>
    ${mbE(-6, 42, 30, 11, '#e0c0a0')}${mbE(-64, 2, 13, 9, '#e0c0a0')}${mbE(-74, -2, 4, 3, MB_OL)}
    <path d="M-66 6 l-10 3 M-66 9 l-9 6" stroke="#5a3824" stroke-width="1.6" stroke-linecap="round"/>
    ${mbEye(-60, -12, 6)}${mbEye(-45, -14, 5.5)}${brow(-67, -22, -54, -20, 3.4)}${brow(-50, -23, -38, -25, 3.4)}
    <path d="M-68 10 Q-62 14 -56 10" stroke="${MB_OL}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
// Octomancer: a round octopus wearing a tall wizard hat, holding an ink orb up in one arm
WATER.octomancer = () => `${[[-36, -1], [-22, -1], [-8, -1], [8, 1], [22, 1], [36, 1]].map(([x, d], i) => rope(`M${x} 26 q${d * (6 + i * 2)} 22 ${d * (18 + Math.abs(x) * 0.5)} 34 q${d * 12} 4 ${d * 8} -10`, '#3a3a90', 11)).join('')}
    ${rope('M-36 0 Q-66 -8 -70 -48', '#4a4aa8', 10)}
    ${mbSil(mbP('M-48 30 Q-58 -36 0 -46 Q58 -36 48 30 Q0 42 -48 30Z', '#4a4aa8'), `<circle cx="-72" cy="-64" r="18" fill="#2a1e4a"/>`,
      mbP('M-24 -44 Q-8 -70 0 -108 Q18 -116 28 -100 Q14 -98 14 -86 Q16 -62 24 -44Z', '#2a1e4a'), mbE(0, -42, 42, 9, '#2a1e4a'))}
    <path d="M-20 -50 Q0 -54 20 -50" stroke="#b48cff" stroke-width="4" fill="none"/>
    ${[[2, -72], [10, -90]].map(([x, y]) => `<path d="M${x} ${y - 5} L${x + 1.5} ${y - 1.5} L${x + 5} ${y} L${x + 1.5} ${y + 1.5} L${x} ${y + 5} L${x - 1.5} ${y + 1.5} L${x - 5} ${y} L${x - 1.5} ${y - 1.5}Z" fill="#ffe27a"/>`).join('')}
    <circle cx="-76" cy="-68" r="7" fill="#b48cff" opacity=".8"/>
    ${[[-34, 4], [32, 0], [-26, 20], [26, 18]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.5" fill="#b48cff"/><circle cx="${x}" cy="${y}" r="1.8" fill="#efe4ff"/>`).join('')}
    ${mbEye(-14, -14, 8, '#e4d4ff')}${mbEye(10, -16, 7.5, '#e4d4ff')}${brow(-26, -28, -6, -24, 4.4)}${brow(2, -26, 20, -30, 4.4)}
    <path d="M-10 8 Q0 14 10 8" stroke="${MB_OL}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
// Helicopteryx: a seed-pod bird whose two maple-key wings grow straight out of its back in a V
WIND.helicopteryx = () => `${rope('M-8 38 L-12 62 l-9 2', '#6a5a2a', 6)}${rope('M16 40 L20 62 l-9 2', '#6a5a2a', 6)}
  ${mbSil(mbP('M4 4 Q-24 -40 -12 -84 Q12 -88 18 -44 Q20 -18 16 6Z', '#c8a058'), mbP('M12 4 Q30 -40 72 -66 Q86 -48 62 -22 Q42 -4 24 8Z', '#b89048'),
    mbP('M28 18 Q58 6 90 16 Q60 38 28 32Z', '#6cc04a'),
    mbE(6, 20, 32, 23, '#8a6a3a'), `<circle cx="-30" cy="-6" r="19" fill="#8a6a3a"/>`,
    mbP('M-46 -10 L-68 -3 L-46 4Z', '#e8b040'), mbP('M-30 -24 Q-38 -42 -24 -46 Q-20 -32 -26 -22Z', '#6cc04a'))}
  <path d="M8 0 Q-8 -40 -6 -76 M4 -30 L-6 -38 M6 -50 L-4 -58 M18 0 Q40 -36 68 -58 M34 -22 L44 -20 M48 -38 L58 -36" stroke="#8a6a3a" stroke-width="2.2" fill="none" stroke-linecap="round"/>
  <path d="M34 25 Q60 22 84 17" stroke="#3f8a2a" stroke-width="2" fill="none"/>
  ${mbE(2, 30, 18, 9, '#c8a878')}<path d="M-10 6 Q4 12 18 8" stroke="#6a4e2a" stroke-width="2" fill="none" stroke-linecap="round"/>
  ${mbEye(-36, -10, 6)}${mbEye(-22, -12, 5.5)}${brow(-43, -20, -30, -19, 3)}`;

// ---- redo 3: Larry notes ----
// Redo 3: Larry's notes (Dec 13). Loaded after redo2.js, before the page renders.
// Smooth limbs: mbTube used to stack circles, which showed as beads. Draw one smooth tapered shape instead
// (a filled outline along the curve plus round ends), same arguments, so every arm, leg, tail and vine changes at once.
mbTube = function (x0, y0, x1, y1, x2, y2, r0, r1, fill) {
  const N = 28, L = [], R = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, a = (1 - t) * (1 - t), b = 2 * (1 - t) * t, c = t * t;
    const x = a * x0 + b * x1 + c * x2, y = a * y0 + b * y1 + c * y2;
    let dx = 2 * (1 - t) * (x1 - x0) + 2 * t * (x2 - x1), dy = 2 * (1 - t) * (y1 - y0) + 2 * t * (y2 - y1);
    const m = Math.hypot(dx, dy) || 1; dx /= m; dy /= m;
    const r = r0 + (r1 - r0) * t;
    L.push(`${(x - dy * r).toFixed(1)} ${(y + dx * r).toFixed(1)}`); R.push(`${(x + dy * r).toFixed(1)} ${(y - dx * r).toFixed(1)}`);
  }
  return `<path d="M${L.join(' L')} L${R.reverse().join(' L')}Z" fill="${fill}"/><circle cx="${x0}" cy="${y0}" r="${r0}" fill="${fill}"/><circle cx="${x2}" cy="${y2}" r="${r1}" fill="${fill}"/>`;
};
// sp(): scale every coordinate pair of an absolute path (M, Q, L, Z only) by s and shift it.
const sp = (d, s, dx = 0, dy = 0) => { let i = 0; return d.replace(/-?\d+(\.\d+)?/g, n => (i++ % 2 ? (+n * s + dy) : (+n * s + dx)).toFixed(1)); };

// ---- Whale line: one body plan that grows: same fluke, flipper, belly and spout, bigger each stage ----
const whale = (s, dy, st) => {
  const c = ['#4a98ea', '#3a8ae0', '#2a6cc0'][st], d = ['#3a8ae0', '#2f78cc', '#1f5eae'][st];
  const P = t => sp(t, s, 0, dy);
  const E = (x, y, rx, ry, f) => mbE(x * s, y * s + dy, rx * s, ry * s, f);
  const top = (8 - 40) * s + dy;
  return `${mbSil(mbP(P('M48 4 Q78 -2 88 -30 Q98 -10 92 -2 Q110 0 118 -16 Q120 6 92 18 Q70 26 48 24Z'), d),
      E(0, 8, 62, 40, c), mbP(P('M4 34 Q14 60 36 56 Q30 42 22 32Z'), d))}
    ${splash(-6 * s, top + 3, [.55, 1, 1.35][st])}
    <path d="${P('M-60 16 Q-20 58 44 36 Q10 24 -60 16Z')}" fill="#d8eeff"/>
    ${st ? `<path d="${P('M-46 26 Q-14 42 22 36 M-38 34 Q-10 46 16 42')}" stroke="#a8cce8" stroke-width="2.4" fill="none" stroke-linecap="round"/>` : ''}
    ${st === 2 ? [[-14, -26], [4, -30], [22, -28]].map(([x, y]) => mbE(x * s, y * s + dy, 5, 4, '#7fb6ee')).join('') : ''}
    ${mbEye(-36 * s, -4 * s + dy, [6, 6.5, 7.5][st], st === 2 ? '#d8eeff' : undefined)}${mbEye(-14 * s, -7 * s + dy, [5.5, 6, 7][st], st === 2 ? '#d8eeff' : undefined)}
    ${st ? brow(-46 * s, -15 * s + dy, -30 * s, -12 * s + dy, st === 2 ? 4.6 : 3) + brow(-22 * s, -16 * s + dy, -6 * s, -19 * s + dy, st === 2 ? 4.6 : 3) : mbBlush(-44 * s, 6 * s + dy)}
    ${st === 2
      ? `<path d="${P('M-60 10 Q-46 22 -22 14')}" stroke="${MB_OL}" stroke-width="3" fill="none" stroke-linecap="round"/>${fangs([[-54 * s, 13 * s + dy], [-44 * s, 16 * s + dy], [-34 * s, 16 * s + dy]], 1.5)}`
      : `<path d="${P('M-58 10 Q-48 16 -36 12')}" stroke="${MB_OL}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`}`;
};
WATER.whalet = () => whale(.62, 14, 0);
WATER.spoutale = () => whale(.9, 18, 1);
WATER.behemaw = () => whale(1.3, 20, 2);

// ---- Manta line: one manta seen from the front that grows: small round ray, winged ray, great storm manta ----
const manta = (s, dy, st) => {
  const c = ['#8aa6e0', '#6d88c8', '#4e64b8'][st];
  const P = t => sp(t, s, 0, dy);
  const wing = st === 0
    ? 'M0 -24 Q44 -30 72 -6 Q70 6 56 8 Q36 16 20 16 Q10 26 0 28 Q-10 26 -20 16 Q-36 16 -56 8 Q-70 6 -72 -6 Q-44 -30 0 -24Z'
    : 'M0 -26 Q46 -36 100 -22 Q92 -6 76 0 Q52 14 24 16 Q12 28 0 30 Q-12 28 -24 16 Q-52 14 -76 0 Q-92 -6 -100 -22 Q-46 -36 0 -26Z';
  const tail = st === 0 ? 'M0 24 Q4 40 14 46' : 'M0 26 Q6 52 26 62';
  return `${rope(P(tail), c, st === 2 ? 5 : 4)}
    ${st ? mbSil(mbP(P('M-16 -24 Q-28 -40 -14 -46 Q-8 -36 -6 -26Z'), c), mbP(P('M16 -24 Q28 -40 14 -46 Q8 -36 6 -26Z'), c)) : ''}
    ${mbSil(mbP(P(wing), c))}
    <path d="${P(st === 0 ? 'M-60 4 Q-30 12 -14 12 Q0 22 14 12 Q30 12 60 4 Q30 8 14 6 Q0 14 -14 6 Q-30 8 -60 4Z' : 'M-82 -4 Q-50 12 -22 12 Q0 24 22 12 Q50 12 82 -4 Q50 6 22 6 Q0 16 -22 6 Q-50 6 -82 -4Z')}" fill="#eef3ff"/>
    ${st === 2 ? `<path d="${P('M-96 -20 Q-80 -16 -70 -6 M96 -20 Q80 -16 70 -6')}" stroke="#eef3ff" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` : ''}
    ${st === 1 ? `<path d="${P('M-80 -16 Q-60 -14 -50 -6 M80 -16 Q60 -14 50 -6')}" stroke="#eef3ff" stroke-width="3" fill="none" stroke-linecap="round"/>` : ''}
    ${mbEye(-12 * s, -10 * s + dy, [6, 6.5, 7.5][st])}${mbEye(12 * s, -10 * s + dy, [6, 6.5, 7.5][st])}
    ${st ? brow(-22 * s, -20 * s + dy, -6 * s, -17 * s + dy, st === 2 ? 4.4 : 3) + brow(6 * s, -17 * s + dy, 22 * s, -20 * s + dy, st === 2 ? 4.4 : 3) : mbBlush(-22 * s, 0 * s + dy) + mbBlush(22 * s, 0 * s + dy)}
    ${mouth(0, 4 * s + dy, st === 2 ? 5 : 3.5, 2.4)}`;
};
WIND.raylet = () => manta(.7, 4, 0);
WIND.skyray = () => manta(1, 4, 1);
WIND.stratomanta = () => manta(1.35, 4, 2);

// ---- Snaptrap: Snapjaw grown big, with a crown of trap petals behind its head ----
LEAF.snaptrap = () => `<g transform="translate(-2 -12) scale(1.4)">
  ${mbSil(...[-100, -62, -24, 24, 62, 100].map(a => leafP(-8, -30, 66, 16, a, '#3e8a2c')))}
  ${[-100, -62, -24, 24, 62, 100].map(a => `<g transform="translate(-8 -30) rotate(${a})"><path d="M0 -40 L0 -60" stroke="#2f6a22" stroke-width="2.4" stroke-linecap="round"/></g>`).join('')}
  ${LEAF.snapjaw()}</g>`;

// ---- Tidewyrm: Waverlotl grown into a sea serpent: same axolotl face, pink gills, pale fins and spots ----
MB_ART.splash[1] = () => `${mbSil(mbP('M66 50 Q118 40 146 -12 Q150 42 112 72 Q90 84 66 80Z', '#3f9ae0'),
      ...[[-50, -70, -84, -108], [-58, -58, -104, -80], [-60, -46, -108, -46], [-2, -76, 8, -118], [4, -70, 30, -108], [8, -60, 40, -88]].map(([x, y, x2, y2]) => mbTube(x, y, (x + x2) / 2, (y + y2) / 2 - 4, x2, y2, 7.5, 6, '#ff8fb8', 12)))}
    ${mbSil(mbE(20, 62, 74, 24, '#3f9ae0'), mbR(-52, 50, 15, 36, '#2f86d0'), mbR(-22, 56, 15, 30, '#2f86d0'),
      mbP('M-46 64 Q-60 0 -40 -50 L-2 -46 Q-12 10 12 60Z', '#3f9ae0'), mbE(-28, -56, 44, 32, '#3f9ae0'))}
    <path d="M100 66 Q128 40 140 0 Q136 40 108 72Z" fill="#8ad0fa"/>
    <path d="M-40 -20 Q-46 20 -36 52 Q-30 60 -20 56 Q-28 20 -24 -22Z" fill="#c8ecff"/>
    ${mbE(20, 72, 50, 9, '#c8ecff')}
    ${[[30, 52], [52, 56], [8, 48], [70, 60], [-8, -2], [-4, 24]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="#8ad0fa"/>`).join('')}
    ${mbEye(-46, -62, 8)}${mbEye(-16, -63, 7.5)}${brow(-56, -76, -38, -72, 3.6)}${brow(-24, -73, -6, -76, 3.6)}
    <path d="M-48 -40 Q-32 -28 -16 -40" stroke="${MB_OL}" stroke-width="3" fill="none" stroke-linecap="round"/>${mbBlush(-60, -46)}${mbBlush(-4, -47)}`;

// ---- eye styles ----
// Eye styles: each monster gets its own look instead of the same black dot everywhere.
// globalThis.MB_CUR names the monster being drawn; MB_EYES[name] = [style, colour].
const EC = {amber: '#e8962a', gold: '#f2c230', green: '#4aa84a', lime: '#9ccc3a', blue: '#3a86d8', sky: '#5ab8f0', ice: '#7fd6ee',
  brown: '#9a6436', red: '#d8483a', violet: '#8a5ad8', teal: '#25a89a', pink: '#e8709e'};
const MB_EYES = {
  Verdaurel: ['bar', 'amber'], Isletorr: ['iris', 'teal'], Geodrake: ['slit', 'amber'], Solarix: ['iris', 'amber'], Voltarra: ['slit', 'gold'],
  Flitbat: ['button'], Duskwing: ['iris', 'red'], Sheetle: ['button'], Shroudle: ['iris', 'violet'], Hootlet: ['iris', 'amber'], Nightstrix: ['iris', 'gold'],
  Eclipsar: ['slit', 'gold'], Eclipteryx: ['slit', 'gold'], Wraithar: ['slit'], Mimichest: ['slit', 'gold'], Waxwarden: ['slit'], Silkit: ['bug', 'violet'], Nightweaver: ['bug'], Whalet: ['button'], Spoutale: ['iris', 'blue'], Behemaw: ['iris', 'blue'],
  Tidecolt: ['bar', 'teal'], Seasquire: ['bar', 'teal'], Tidecharger: ['bar', 'blue'], Otterpop: ['happy'], Torrentter: ['iris', 'brown'],
  Driftjelly: ['button'], Lumijelly: ['iris', 'pink'], Inklet: ['happy'], Octomancer: ['bar', 'gold'], Dripple: ['happy'],
  Raylet: ['button'], Skyray: ['iris', 'sky'], Stratomanta: ['iris', 'blue'], Foldling: ['button'], Paperkite: ['iris', 'red'], Origrane: ['iris', 'red'],
  Whirlseed: ['happy'], Helicopteryx: ['bug', 'teal'], Tumblit: ['button'], Dustdevil: ['slit', 'amber'],
  Chimelet: ['happy'], Joltbun: ['iris', 'pink'], Jolthare: ['iris', 'amber'], Thunderjack: ['slit', 'gold'],
  Coilet: ['slit', 'lime'], Voltcoil: ['slit', 'gold'], Teslasp: ['slit', 'gold'], Zapeel: ['button'], Ampereel: ['slit', 'gold'],
  Bulbuzz: ['bug', 'gold'], Filamoth: ['bug', 'amber'], Ozonie: ['iris', 'sky'], Budbug: ['bug', 'green'], Twigwing: ['bug', 'lime'], Mantiblade: ['bug', 'lime'],
  Snapling: ['happy'], Snapjaw: ['slit', 'red'], Snaptrap: ['slit', 'red'], Shroomlet: ['button'], Fungaloo: ['iris', 'violet'],
  Padlet: ['happy'], Lilytoad: ['bar', 'gold'], Cottonkid: ['happy'], Fluffloom: ['bar', 'amber'], Acornutt: ['iris', 'brown'],
  Chillick: ['button'], Floepen: ['iris', 'sky'], Emperice: ['iris', 'red'], Tuskub: ['button'], Floetusk: ['iris', 'brown'], Glacitusk: ['iris', 'ice'],
  Flurrby: ['happy'], Yetitan: ['iris', 'ice'], Hoarlarva: ['button'], Rimemoth: ['bug', 'ice'], Flakelet: ['happy'],
  Clodlet: ['bar', 'amber'], Cobbleram: ['bar', 'amber'], Granitaur: ['bar', 'red'], Mosshell: ['iris', 'brown'], Rampartle: ['iris', 'green'], Citadortle: ['iris', 'amber'],
  Barnaclaw: ['button'], Reefcrusher: ['iris', 'red'], Fossilid: ['bar', 'gold'], Ammonarch: ['bar', 'gold'], Cairnling: ['button'],
  Cindle: ['happy'], Wickling: ['iris', 'amber'], Scorplet: ['button'], Cindertail: ['slit', 'amber'], Scorchion: ['slit', 'red'],
  Cinderdig: ['happy'], Magmole: ['iris', 'red'], Flitfly: ['bug', 'amber'], Pyrefly: ['bug', 'red'], Sootsprite: ['iris', 'amber'],
  Pebblit: ['happy'], Cragling: ['iris', 'amber'], Bouldron: ['iris', 'red'], Frostkit: ['slit', 'ice'], Glacilynx: ['slit', 'ice'],
  Zaphog: ['button'], Thunderhog: ['iris', 'gold'], Puffwing: ['happy'], Gustling: ['iris', 'gold'], Galehawk: ['iris', 'gold'],
  Shadekit: ['slit', 'gold'], Umbracat: ['slit', 'gold'], Emberpup: ['iris', 'amber'], Blazehound: ['slit', 'amber'], Infernolf: ['slit', 'red'],
  Sproutle: ['happy'], Thornbloom: ['iris', 'pink'], Elderoak: ['iris', 'green'], Splashlotl: ['button'], Waverlotl: ['iris', 'pink'], Tidewyrm: ['iris', 'pink'],
};
const ef = v => (+v).toFixed(1);
function mbEyeDraw(x, y, r, glow) {
  const [st, cn] = MB_EYES[globalThis.MB_CUR] || [glow ? 'slit' : 'iris', 'brown'];
  const c = (cn && EC[cn]) || glow || '#e8962a', rx = r * .92, ry = r * 1.12, D = '#1d1a24';
  const shell = f => `<ellipse cx="${x}" cy="${y}" rx="${ef(rx)}" ry="${ef(ry)}" fill="${f}" stroke="${MB_OL}" stroke-width="2"/>`;
  const px = x - r * .26, py = y + r * .12;
  if (st === 'happy') // a closed, smiling eye
    return `<path d="M${ef(x - rx)} ${ef(y + r * .35)} Q${x} ${ef(y - r * 1.05)} ${ef(x + rx)} ${ef(y + r * .35)}" fill="none" stroke="${MB_OL}" stroke-width="3.2" stroke-linecap="round"/>`;
  if (st === 'button') // white eye, small round pupil
    return shell(glow || '#fff') + `<circle cx="${ef(px)}" cy="${ef(py)}" r="${ef(r * .32)}" fill="${D}"/>`;
  if (st === 'iris') // white eye, coloured iris, pupil
    return shell(glow || '#fff') + `<circle cx="${ef(px)}" cy="${ef(py)}" r="${ef(r * .62)}" fill="${c}" stroke="${D}" stroke-width="1"/><circle cx="${ef(px - r * .06)}" cy="${ef(py)}" r="${ef(r * .3)}" fill="${D}"/>`;
  if (st === 'slit') // coloured eye with a cat-like slit
    return shell(cn ? c : glow || c) + `<path d="M${ef(px)} ${ef(y - ry * .78)} Q${ef(px + r * .3)} ${ef(y)} ${ef(px)} ${ef(y + ry * .78)} Q${ef(px - r * .3)} ${ef(y)} ${ef(px)} ${ef(y - ry * .78)}Z" fill="${D}"/>`;
  if (st === 'bar') // coloured eye with a wide, flat pupil (goats, deer, horses, toads, octopuses)
    return shell(cn ? c : glow || c) + `<rect x="${ef(px - r * .55)}" y="${ef(py - r * .2)}" width="${ef(r * 1.1)}" height="${ef(r * .4)}" rx="${ef(r * .2)}" fill="${D}"/>`;
  if (st === 'bug') // a shiny insect eye, one colour with a darker lower half
    return shell(cn ? c : glow || c) + `<path d="M${ef(x - rx)} ${y} A${ef(rx)} ${ef(ry)} 0 0 0 ${ef(x + rx)} ${y} Q${x} ${ef(y + ry * .35)} ${ef(x - rx)} ${y}Z" fill="${D}" opacity=".45"/>`;
  return mbEyeBase(x, y, r, glow);
}

// each line's forms, in order; MB_ART_N names them so the eyes know who is being drawn
const set = (k, names, fns) => { MB_ART[k] = fns; MB_ART_N[k] = names; };
set("ember", ["Emberpup", "Blazehound", "Infernolf"], [keep.ember[0], keep.ember[1], ART_NEW.infernolf]);
set("sprout", ["Sproutle", "Thornbloom", "Elderoak"], [keep.sprout[0], keep.sprout[1], ART_NEW.elderoak]);
set("splash", ["Splashlotl", "Waverlotl", "Tidewyrm"], [keep.splash[0], ART_NEW.waverlotl, MB_ART.splash[1]]);
set("cindle", ["Cindle", "Wickling", "Waxwarden"], [FIRE.cindle, FIRE.wickling, FIRE.waxwarden]);
set("scorplet", ["Scorplet", "Cindertail", "Scorchion"], [FIRE.scorplet, MID.cindertail, FIRE.scorchion]);
set("cinderdig", ["Cinderdig", "Magmole"], [FIRE.cinderdig, FIRE.magmole]);
set("flitfly", ["Flitfly", "Pyrefly"], [FIRE.flitfly, FIRE.pyrefly]);
set("sootsprite", ["Sootsprite"], [FIRE.sootsprite]);
set("clodlet", ["Clodlet", "Cobbleram", "Granitaur"], [ROCK.clodlet, ROCK.cobbleram, ROCK.granitaur]);
set("mosshell", ["Mosshell", "Rampartle", "Citadortle"], [ROCK.mosshell, ROCK.rampartle, ROCK.citadortle]);
set("barnaclaw", ["Barnaclaw", "Reefcrusher"], [ROCK.barnaclaw, ROCK.reefcrusher]);
set("fossilid", ["Fossilid", "Ammonarch"], [ROCK.fossilid, ROCK.ammonarch]);
set("cairnling", ["Cairnling"], [ROCK.cairnling]);
set("flitbat", ["Flitbat", "Duskwing", "Eclipteryx"], [SHADOW.flitbat, SHADOW.duskwing, SHADOW.eclipteryx]);
set("sheetle", ["Sheetle", "Shroudle", "Wraithar"], [SHADOW.sheetle, SHADOW.shroudle, SHADOW.wraithar]);
set("hootlet", ["Hootlet", "Nightstrix"], [SHADOW.hootlet, SHADOW.nightstrix]);
set("silkit", ["Silkit", "Nightweaver"], [SHADOW.silkit, SHADOW.nightweaver]);
set("mimichest", ["Mimichest"], [SHADOW.mimichest]);
set("whalet", ["Whalet", "Spoutale", "Behemaw"], [WATER.whalet, WATER.spoutale, WATER.behemaw]);
set("tidecolt", ["Tidecolt", "Seasquire", "Tidecharger"], [WATER.tidecolt, WATER.seasquire, WATER.tidecharger]);
set("otterpop", ["Otterpop", "Torrentter"], [WATER.otterpop, WATER.torrentter]);
set("driftjelly", ["Driftjelly", "Lumijelly"], [WATER.driftjelly, WATER.lumijelly]);
set("inklet", ["Inklet", "Octomancer"], [WATER.inklet, WATER.octomancer]);
set("dripple", ["Dripple"], [WATER.dripple]);
set("raylet", ["Raylet", "Skyray", "Stratomanta"], [WIND.raylet, WIND.skyray, WIND.stratomanta]);
set("foldling", ["Foldling", "Paperkite", "Origrane"], [WIND.foldling, WIND.paperkite, WIND.origrane]);
set("whirlseed", ["Whirlseed", "Helicopteryx"], [WIND.whirlseed, WIND.helicopteryx]);
set("tumblit", ["Tumblit", "Dustdevil"], [WIND.tumblit, WIND.dustdevil]);
set("chimelet", ["Chimelet"], [WIND.chimelet]);
set("joltbun", ["Joltbun", "Jolthare", "Thunderjack"], [SPARK.joltbun, SPARK.jolthare, SPARK.thunderjack]);
set("coilet", ["Coilet", "Voltcoil", "Teslasp"], [SPARK.coilet, SPARK.voltcoil, SPARK.teslasp]);
set("zapeel", ["Zapeel", "Ampereel"], [SPARK.zapeel, SPARK.ampereel]);
set("bulbuzz", ["Bulbuzz", "Filamoth"], [SPARK.bulbuzz, SPARK.filamoth]);
set("ozonie", ["Ozonie"], [SPARK.ozonie]);
set("budbug", ["Budbug", "Twigwing", "Mantiblade"], [LEAF.budbug, LEAF.twigwing, LEAF.mantiblade]);
set("snapling", ["Snapling", "Snapjaw", "Snaptrap"], [LEAF.snapling, LEAF.snapjaw, LEAF.snaptrap]);
set("shroomlet", ["Shroomlet", "Fungaloo"], [LEAF.shroomlet, LEAF.fungaloo]);
set("padlet", ["Padlet", "Lilytoad"], [LEAF.padlet, LEAF.lilytoad]);
set("cottonkid", ["Cottonkid", "Fluffloom"], [LEAF.cottonkid, LEAF.fluffloom]);
set("acornutt", ["Acornutt"], [LEAF.acornutt]);
set("chillick", ["Chillick", "Floepen", "Emperice"], [ICE.chillick, ICE.floepen, ICE.emperice]);
set("tuskub", ["Tuskub", "Floetusk", "Glacitusk"], [ICE.tuskub, ICE.floetusk, ICE.glacitusk]);
set("flurrby", ["Flurrby", "Yetitan"], [ICE.flurrby, ICE.yetitan]);
set("hoarlarva", ["Hoarlarva", "Rimemoth"], [ICE.hoarlarva, ICE.rimemoth]);
set("flakelet", ["Flakelet"], [ICE.flakelet]);
set("pebble", ["Pebblit", "Cragling", "Bouldron"], [OLD.pebblit, MID.cragling, OLD.bouldron]);
set("frost", ["Frostkit", "Glacilynx"], [OLD.frostkit, OLD.glacilynx]);
set("zap", ["Zaphog", "Thunderhog"], [OLD.zaphog, OLD.thunderhog]);
set("puff", ["Puffwing", "Gustling", "Galehawk"], [OLD.puffwing, MID.gustling, OLD.galehawk]);
set("shade", ["Shadekit", "Umbracat"], [OLD.shadekit, OLD.umbracat]);
set("verdaurel", ["Verdaurel"], [LEGEND.verdaurel]);
set("isletorr", ["Isletorr"], [LEGEND.isletorr]);
set("geodrake", ["Geodrake"], [LEGEND.geodrake]);
set("solarix", ["Solarix"], [LEGEND.solarix]);
set("eclipsar", ["Eclipsar"], [LEGEND.eclipsar]);
set("voltarra", ["Voltarra"], [LEGEND.voltarra]);
globalThis.MB_EYES = MB_EYES; globalThis.mbEyeDraw = mbEyeDraw;
})();
