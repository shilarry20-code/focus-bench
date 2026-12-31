/* ---------- Tower: the main menu ----------
   One tall building with an elevator, and a camera that travels through it. Plain blocks until the art's in. Its styles are
   in tools/tower-test/index.html.
     main    the street: Play, How to play, Your towers and Settings, under the lit sign
     modes   a hundred floors up, above the clouds: Climb, Skyline, Battle
     set     a hundred floors down, in the boiler room
     city    out of the building and back, back, back, until it's a map of the whole town
     how     into Dolores's office
   Only the ends of the building are really there. What you fly past in between is a short stack of floors that keeps
   starting over, so it can be any height and go at any speed. To keep it smooth, only transforms and opacity ever move, sizes
   are read before anything moves, and the game behind it doesn't draw while it's covered.
   opt: {save(), start(mode), snd(), setSnd(), calm(), setCalm(), tips(), noise, COL} */
function towerMenu(opt){
  const $ = (s, r = root) => r.querySelector(s), COL = opt.COL, calm = () => opt.calm(), wait = ms => new Promise(r => setTimeout(r, calm() ? Math.min(ms, 60) : ms)), frames = n => new Promise(r => { const k = () => n-- ? requestAnimationFrame(k) : r(); k(); });
  const man = (x, y, c, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-9 0V-20Q-9 -28 0 -28Q9 -28 9 -20V0Z" fill="${c}"/><circle cy="-35" r="7.5" fill="#e8b48a"/><path d="M-10 -36Q-9 -46 0 -46Q9 -46 10 -36Z" fill="#f2c230"/></g>`;
  const pile = (x, y, w, h, cs, roof) => cs.map((c, i) => `<rect x="${x - w / 2 + (i % 2 ? 1.5 : -1)}" y="${y - (i + 1) * h}" width="${w}" height="${h - .6}" fill="${COL[c] || c}"/>`).join('') + (roof ? `<path d="M${x - w / 2 - 2} ${y - cs.length * h}L${x} ${y - cs.length * h - 7}L${x + w / 2 + 2} ${y - cs.length * h}Z" fill="#a93227"/>` : '');
  const dial = (x, y, r, d) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#f7efd9" stroke="#8a5a2a" stroke-width="3"/><g class="mv need" style="transform-origin:${x}px ${y}px;animation-delay:${d}s"><path d="M${x} ${y + 2}V${y - r + 4}" stroke="#b3372b" stroke-width="2.5" stroke-linecap="round"/></g>`;
  // the rooms you can pick, each drawn in a 300 by 100 box standing on its floor
  const ROOM = {
    play: () => `<path d="M20 100V14M150 100V14M280 100V14M20 18H280" stroke="#a8553a" stroke-width="7" fill="none"/>${pile(70, 100, 46, 15, ['Work', 'Food', 'Nature'])}<path d="M225 100V4M178 8H292" stroke="#e0a02c" stroke-width="6"/><g class="mv swing" style="transform-origin:196px 8px"><path d="M196 8V40M178 48L196 38L214 48" stroke="#2a3540" stroke-width="2" fill="none"/><rect x="174" y="48" width="44" height="20" fill="${COL.Fun}"/><rect x="179" y="53" width="7" height="9" fill="#ffe9b0"/><rect x="206" y="53" width="7" height="9" fill="#ffe9b0"/></g>`,
    sky: () => `<rect x="10" y="10" width="280" height="72" fill="#27375f"/>${[[34, 5], [68, 3], [104, 6], [140, 4], [176, 7], [212, 3], [246, 5]].map(([x, n], i) => pile(x, 82, 20, 8, Array(n).fill(['#4c5f92', '#5a6da3', '#43558a'][i % 3])) + `<g class="mv blink" style="animation-delay:${-i * .7}s">${Array.from({length: n}, (_, k) => `<rect x="${x - 5 + (k % 2) * 6}" y="${84 - (k + 1) * 8}" width="4" height="4" fill="#ffdf8a"/>`).join('')}</g>`).join('')}<path d="M10 10H290V82H10ZM103 10V82M196 10V82" stroke="#c9b48c" stroke-width="5" fill="none"/><g class="mv scope" style="transform-origin:262px 62px"><path d="M228 48L276 68" stroke="#d99a26" stroke-width="10" stroke-linecap="round"/><path d="M222 45L232 49" stroke="#8a5a2a" stroke-width="14"/></g><path d="M262 64L250 100M262 64L274 100" stroke="#5b4630" stroke-width="4"/>`,
    battle: () => `<path d="M98 78H202V84H98ZM108 84V100M192 84V100" fill="#8a5a2a" stroke="#8a5a2a" stroke-width="5"/><g class="mv wob" style="transform-origin:150px 78px">${pile(150, 78, 34, 11, ['Work', 'Food', 'Homes', 'Odd', 'Nature', 'Fun'])}</g><g class="mv bobA">${man(62, 100, '#2f7fa3', 1.35)}</g><g class="mv bobB">${man(238, 100, '#a13a2e', 1.35)}</g>`,
    climb: () => `<path d="M12 100V26M288 100V26M12 26H60M240 26H288" stroke="#a8553a" stroke-width="7" fill="none"/>${pile(150, 100, 52, 15, ['Work', 'Food', 'Nature', 'Homes', 'Odd'])}<path d="M214 100V22M232 100V22M214 34H232M214 50H232M214 66H232M214 82H232" stroke="#e0c98f" stroke-width="4"/><g class="mv bobA">${man(74, 100, '#2f7fa3', 1.3)}</g>`,
    how: () => `<rect x="20" y="14" width="96" height="58" fill="#2b5f9e" stroke="#e9dfc6" stroke-width="4"/><path d="M52 64V30H84V64M52 42H84M52 53H84M60 30L68 22L76 30" stroke="#cfe2f7" stroke-width="2" fill="none"/><path d="M150 74H284V81H150ZM160 81V100M274 81V100" fill="#8a5a2a" stroke="#8a5a2a" stroke-width="5"/><path d="M176 74V52L194 40" stroke="#2f6b4f" stroke-width="4" fill="none"/><path d="M186 34L208 44L196 54Z" fill="#2f6b4f"/><path class="mv glow" d="M190 48L176 74H232L205 46Z" fill="#ffe08a88"/><path d="M226 74Q226 62 238 62H262V74Z" fill="#f2c230"/>`,
    towers: () => `<rect x="86" y="12" width="128" height="88" fill="#1c2a44"/><rect x="104" y="58" width="26" height="42" fill="#33486f"/><rect x="172" y="44" width="22" height="56" fill="#2b3e63"/><path d="M150 100V40" stroke="#0e1626" stroke-width="4"/><circle class="mv glow" cx="150" cy="38" r="9" fill="#ffe08a"/><g class="door dl"><rect x="86" y="12" width="64" height="88" fill="#7c4a2b"/><rect x="96" y="22" width="44" height="46" fill="#e8c98455"/><circle cx="142" cy="62" r="3" fill="#ffd36b"/></g><g class="door dr"><rect x="150" y="12" width="64" height="88" fill="#7c4a2b"/><rect x="160" y="22" width="44" height="46" fill="#e8c98455"/><circle cx="158" cy="62" r="3" fill="#ffd36b"/></g><path d="M80 10H220V100" stroke="#d9c7a0" stroke-width="7" fill="none"/><path d="M80 100V10" stroke="#d9c7a0" stroke-width="7"/><path d="M252 100V62M252 62Q236 54 240 40M252 66Q268 56 264 42M252 62V36" stroke="#3f7f4f" stroke-width="6" stroke-linecap="round" fill="none"/><rect x="240" y="80" width="24" height="20" fill="#b3563c"/>`,
    down: () => `${[0, 1, 2].map(i => `<g class="mv blink" style="animation-delay:${-i * .35}s"><path d="M${44 + i * 78} 34L${70 + i * 78} 66L${96 + i * 78} 34" stroke="#ffd36b" stroke-width="13" stroke-linecap="round" stroke-linejoin="round" fill="none"/></g>`).join('')}`,
    up: () => `${[0, 1, 2].map(i => `<g class="mv blink" style="animation-delay:${-i * .35}s"><path d="M${44 + i * 78} 66L${70 + i * 78} 34L${96 + i * 78} 66" stroke="#ffd36b" stroke-width="13" stroke-linecap="round" stroke-linejoin="round" fill="none"/></g>`).join('')}`,
    set: () => `<path d="M36 100V20H264V100Z" fill="#241d2c"/><path d="M60 20V38H96V56H132V74H168V92H204V100H36V20Z" fill="#8d8279"/><path d="M60 8L204 78" stroke="#e0a02c" stroke-width="5" stroke-linecap="round"/><path d="M60 8V36M96 25V54M132 43V72M168 60V90" stroke="#e0a02c" stroke-width="3"/><circle class="mv glow" cx="238" cy="44" r="8" fill="#ffb84d"/><path d="M238 20V36" stroke="#6b6070" stroke-width="3"/><path class="mv down" d="M238 62V84M229 76L238 86L247 76" stroke="#ffd36b" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`};
  // the floors the elevator only passes: homes above the street, and what's under it
  const homes = n => { const c = ['#7c5a86', '#5d6f9a', '#a2645c', '#5a7f78', '#8b7048', '#6a5a92'][n % 6]; return `<rect width="600" height="100" fill="${c}"/>${[0, 1, 2, 3, 4].map(i => { const x = 34 + i * 112, on = (i * 7 + n * 5) % 3; return `<rect x="${x}" y="20" width="84" height="58" fill="${on ? '#ffd98a' : '#2b2747'}"/>${on ? [`<path d="M${x} 20H${x + 22}V78H${x}ZM${x + 62} 20H${x + 84}V78H${x + 62}Z" fill="#c9705c"/>`, `<path d="M${x + 42} 20V38M${x + 30} 46Q${x + 42} 30 ${x + 54} 46Z" stroke="#7a4b2a" stroke-width="3" fill="#7a4b2a"/>`, `<path d="M${x + 42} 78V60M${x + 42} 62Q${x + 26} 54 ${x + 30} 40M${x + 42} 62Q${x + 58} 52 ${x + 56} 36" stroke="#3f7f4f" stroke-width="6" stroke-linecap="round" fill="none"/>`][(i + n) % 3] : ''}<path d="M${x + 42} 20V78" stroke="#00000033" stroke-width="3"/><rect x="${x - 4}" y="78" width="92" height="6" fill="#00000040"/>`; }).join('')}`; };
  const car2 = (x, c) => `<path d="M${x} 78V60Q${x} 54 ${x + 8} 54L${x + 22} 36H${x + 66}L${x + 82} 54H${x + 96}Q${x + 104} 54 ${x + 104} 62V78Z" fill="${c}"/><path d="M${x + 28} 42H${x + 44}V54H${x + 20}ZM${x + 50} 42H${x + 62}L${x + 72} 54H${x + 50}Z" fill="#cfe2f7"/><circle cx="${x + 24}" cy="79" r="10" fill="#1d1a24"/><circle cx="${x + 80}" cy="79" r="10" fill="#1d1a24"/>`;
  const UNDER = [
    () => `<rect width="600" height="100" fill="#4b4a58"/><path d="M0 90H600" stroke="#33323e" stroke-width="20"/>${car2(40, '#c0503f')}${car2(200, '#3f7fa8')}${car2(430, '#d9a53a')}<path d="M172 10V80M338 10V80M400 10V80" stroke="#6a6878" stroke-width="12"/>`,
    () => `<rect width="600" height="100" fill="#5a4632"/>${[[40, 58, 60], [106, 66, 44], [60, 26, 36], [220, 44, 70], [300, 64, 50], [420, 54, 60], [486, 62, 52], [440, 24, 34]].map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w}" height="${Math.min(100 - y, w * .75)}" fill="#a87c48" stroke="#7a5630" stroke-width="4"/>`).join('')}`,
    () => `<rect width="600" height="100" fill="#3f5a62"/>${[60, 150, 240, 330, 420, 510].map((x, i) => `<rect x="${x - 34}" y="22" width="68" height="78" rx="6" fill="#d9dee0"/><circle cx="${x}" cy="64" r="22" fill="#8fa4ad"/><circle cx="${x}" cy="64" r="16" fill="${['#cf8a6a', '#6f9fc8', '#8fbf7a'][i % 3]}"/><rect x="${x - 26}" y="29" width="24" height="7" fill="#9aa8ae"/>`).join('')}`,
    () => `<rect width="600" height="100" fill="#35303f"/><path d="M0 24H600M0 70H180V40H380V70H600M90 24V100M300 0V40M470 24V100" stroke="#7d8a90" stroke-width="13" fill="none"/><path d="M80 48H100M290 14H310M460 50H480" stroke="#b9c4c8" stroke-width="6"/><circle cx="240" cy="40" r="12" fill="none" stroke="#c0503f" stroke-width="5"/>`,
    () => `<rect width="600" height="100" fill="#3b2a2a"/>${[[50, 30, 26], [140, 74, 18], [260, 24, 20], [520, 66, 30], [430, 22, 16]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r * 1.4}" ry="${r}" fill="#553c38"/>`).join('')}<path d="M300 66H396M396 66L420 54V78ZM312 52V80M330 50V82M348 50V82M366 52V80M300 66L278 52M300 66L278 80" stroke="#d9cfb8" stroke-width="5" fill="#d9cfb8" stroke-linecap="round"/>`];
  // what you can pick: name, height (in hundredths of the window), wall, what Dolores says, and your record
  const F = {
    climb: ['Climb', 22, '#0000', 'Just you and the crane. Go as high as you dare, then get the roof on before it comes down.', s => s.climb ? `Your tallest: ${s.climb} stories` : ''],
    sky: ['Skyline', 20, '#46568a', 'Eight of you, one tower each. The tallest one wins, but it doesn’t count without a roof.', s => s.sky ? `${s.sky} won` : ''],
    battle: ['Battle', 20, '#b9684f', 'Two of you, one tower. Use up your floors before they do, and don’t be the one who knocks it over.', s => s.wins ? `${s.wins} won` : ''],
    down: ['Back down', 14, '#544a78', 'Seen enough from up here? Hold on tight, it’s a fast ride down.'],
    play: ['Play', 21, '#6f5a8f', 'Ready to build? Hop in, the crane’s all the way at the top.'],
    how: ['How to play', 17, '#c09a56', 'This is my office. Come in and I’ll show you how it works.'],
    towers: ['Your towers', 17, '#8a93a0', 'I’ve got a map of the whole town. Yours are all marked on it.'],
    set: ['Settings', 15, '#4d4252', 'It’s all down in the boiler room, right at the bottom.'],
    up: ['Back up', 14, '#6b4540', 'It’s roasting down here. Say the word and I’ll take us back up.']};
  const SEC = {main: ['play', 'how', 'towers', 'set'], modes: ['climb', 'sky', 'battle', 'down'], set: ['up']};
  const fl1 = k => `<button class="tm-f ${k}" data-f="${k}" tabindex="-1" style="--h:${F[k][1]};--c:${F[k][2]}"><svg viewBox="0 0 300 100" preserveAspectRatio="xMidYMax meet" aria-hidden="true"></svg><b>${F[k][0]}</b><i class="dk"></i></button>`, fill = (h, svg) => `<div class="tm-x" style="--h:${h}"><svg viewBox="0 0 600 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${svg}</svg></div>`;
  const sw = (k, n, on) => `<button class="lev" role="switch" aria-checked="${on}" data-p="${k}"><span>${n}</span><i></i></button>`;
  // How to play: four drawings pinned up in the office
  const PIN = [
    ['Answer the question', 'Take as long as you need.', `<rect x="34" y="14" width="132" height="24" rx="4"/><path d="M46 26H150"/><rect x="34" y="48" width="132" height="16" rx="4" fill="#ffd36b" stroke="#ffd36b"/><path d="M44 56L49 61L58 51" stroke="#1f4a80"/><rect x="34" y="70" width="132" height="16" rx="4"/><rect x="34" y="92" width="132" height="16" rx="4"/>`],
    ['Pick a floor', 'The number’s how heavy it is. Heavy ones are bigger and pull harder.', `<rect x="18" y="78" width="42" height="18"/><rect x="72" y="56" width="50" height="40"/><g class="go bobA"><rect x="132" y="28" width="58" height="68" fill="#ffd36b" stroke="#ffd36b"/><text x="161" y="74" fill="#1f4a80">5</text></g><text x="39" y="116">1</text><text x="97" y="84">3</text>`],
    ['Click to drop it', 'It falls straight down and stays where it lands.', `<path d="M20 12H180"/><g class="go swing" style="transform-origin:100px 12px"><path d="M100 12V40M82 48L100 38L118 48"/><rect x="76" y="48" width="48" height="22" fill="#ffd36b" stroke="#ffd36b"/></g><rect x="74" y="94" width="52" height="20"/>`],
    ['Keep it balanced', 'If it’s leaning left, land the next one to the right.', `<g class="go lean" style="transform-origin:100px 82px"><rect x="78" y="64" width="44" height="18"/><rect x="72" y="46" width="44" height="18"/><rect x="66" y="28" width="44" height="18"/><rect x="98" y="8" width="44" height="18" fill="#ffd36b" stroke="#ffd36b"/></g><path d="M30 96H170V110H30ZM62 96V110M138 96V110"/><g class="go need2"><path d="M100 90V116" stroke="#ffd36b" stroke-width="5"/></g>`]];
  const HOMES = [0, 1, 2, 3, 4, 5].map(n => fill(14, homes(n))).join(''), LOW = UNDER.map(f => fill(15, f())).join('');
  // wind: long thin streaks, drawn once and slid past
  const wind = (n, w, seed) => `<svg viewBox="0 0 1000 2000" preserveAspectRatio="none" aria-hidden="true"><linearGradient id="wf${seed}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>${[0, 1000].map(o => Array.from({length: n}, (_, i) => { const x = (i * 379 + seed * 131) % 1000, y = (i * 617 + seed * 73) % 1000, h = 120 + (i * 97) % 330; return [y, y - 1000].map(Y => `<rect x="${x}" y="${Y + o}" width="${w * (1 + i % 3) / 2}" height="${h * 1.5}" fill="url(#wf${seed})" opacity="${.25 + (i % 4) * .2}"/>`).join(''); }).join('')).join('')}</svg>`;
  document.body.insertAdjacentHTML('beforeend', `<div id="tm" data-at="title" data-sec="main"><i class="tm-sky"></i><i class="tm-star"></i><i class="tm-moon"></i><i class="tm-far"></i><i class="tm-near"></i><i class="tm-sea"></i>
    <div class="tm-z"><i class="tm-earth"></i><i class="tm-hot"></i>
      <div class="tm-s"></div><i class="rope"></i><i class="cw"></i>
      <div class="tm-b loop up">${HOMES.repeat(3)}</div><div class="tm-b loop low">${LOW.repeat(3)}</div>
      <div class="tm-b top"><svg class="tm-cr" viewBox="0 0 400 260" aria-hidden="true"><path d="M330 260V30M96 40H392" stroke="#e0a02c" stroke-width="9"/><path d="M330 12L120 40M330 12L388 40M330 12V34" stroke="#e0a02c" stroke-width="4"/><rect x="366" y="42" width="22" height="22" fill="#59626a"/><g class="hook"><path d="M160 44V104M134 116L160 102L186 116" stroke="#1d1a30" stroke-width="3" fill="none"/><rect x="124" y="116" width="72" height="32" fill="${COL.Fun}"/><rect x="133" y="124" width="11" height="15" fill="#ffe9b0"/><rect x="176" y="124" width="11" height="15" fill="#ffe9b0"/></g></svg><div class="tm-top"></div>${SEC.modes.map(fl1).join('')}</div>
      <div class="tm-b mid"><i class="tm-road"></i>${fill(14, homes(6))}<h1 class="tm-sign" aria-label="Tower">${[...'TOWER'].map((c, i) => `<span style="--i:${i}" aria-hidden="true">${c}</span>`).join('')}</h1>${SEC.main.map(fl1).join('')}</div>
      <div class="tm-b base">${fl1('up')}<section class="tm-x boil" style="--h:74"><svg viewBox="0 0 600 560" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><rect width="600" height="560" fill="#4a3a3c"/><path d="M0 60H600M60 0V60M0 118H190V60M600 150H470V60M470 150V560" stroke="#8d9aa3" stroke-width="16" fill="none"/><rect x="60" y="330" width="190" height="230" rx="34" fill="#a8553a"/><path d="M60 392H250M60 510H250M156 330V60" stroke="#7d3b27" stroke-width="9"/><rect x="112" y="420" width="88" height="66" rx="10" fill="#2a1c18"/><path class="mv fire" d="M122 482Q130 440 142 462Q152 424 166 456Q178 436 190 482Z" fill="#ffab3d" style="transform-origin:156px 484px"/>${dial(300, 420, 34, 0)}${dial(384, 420, 34, -1.1)}${dial(342, 500, 26, -.5)}</svg><div class="box"><h2>Settings</h2><div class="sws"></div></div></section></div>
      <i class="smear a"></i><i class="smear b"></i><div class="car"><span>👷‍♀️</span><i class="l"></i><i class="r"></i></div></div>
    <div class="puffs"></div><div class="wind a">${wind(34, 2, 1)}</div><div class="wind b">${wind(16, 5, 5)}</div>
    <div class="tm-map"><div class="sheet"></div><div class="bill"></div></div>
    <div class="tm-in"><div class="pins">${PIN.map(([t, d, g], i) => `<figure><svg viewBox="0 0 200 122" aria-hidden="true">${g}</svg><figcaption><b>${i + 1}. ${t}</b>${d}</figcaption></figure>`).join('')}</div><div class="dsk"><span aria-hidden="true">👷‍♀️</span><div><p>Get a question wrong and somebody else picks your floor, and it swings faster too. If the needle goes into the red, the whole thing comes down.</p><button class="pb" data-p="tips">Teach me again in my next game</button></div><button class="exit" data-p="back"><i class="l"></i><i class="r"></i><b>Back to the elevator</b></button></div></div>
    <div class="tm-say"><h2>Dolores</h2><p></p><em></em></div><button class="tm-any">Press any key</button><button class="tm-q">Quit</button></div>`);
  const root = document.getElementById('tm'), zoom = $('.tm-z'), car = $('.car'), who = $('.car span'), rope = $('.rope'), cw = $('.cw'), say = $('.tm-say'), map = $('.tm-map'), floors = {};
  const E = Object.fromEntries(['.tm-sky', '.tm-star', '.tm-moon', '.tm-far', '.tm-near', '.tm-sea', '.tm-earth', '.tm-hot', '.tm-s', '.top', '.mid', '.base', '.loop.up', '.loop.low', '.smear.a', '.smear.b', '.puffs', '.wind.a', '.wind.b'].map(q => [q, $(q)]));
  $('.puffs').innerHTML = [0, 160].map(o => [[4, 10, 60], [66, 48, 74], [-12, 84, 66], [58, 122, 60]].map(([x, y, w]) => `<i style="left:${x}vw;top:${y + o}vh;width:${w}vh"></i>`).join('')).join('');
  root.querySelectorAll('.tm-f').forEach(f => { floors[f.dataset.f] = f; f.querySelector('svg').innerHTML = ROOM[f.dataset.f](); });
  let at = 'title', sec = 'main', sel = 'play', y = 0, v = 0, cam = 0, spd = 0, geo = null, last = 0, shown = '', moving = false, on = true, raf = 0, back = 0, prime = false, trip = null, mode = 'battle', clock = 0;
  const ding = () => { if (!opt.snd()) return; try { const a = ding.a = ding.a || new AudioContext(), t = a.currentTime; [[880, 0], [698, .16]].forEach(([f, d]) => { const o = a.createOscillator(), g = a.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(.05, t + d + .01); g.gain.exponentialRampToValueAtTime(.0005, t + d + .7); o.connect(g).connect(a.destination); o.start(t + d); o.stop(t + d + .75); }); } catch(e){} };
  /* The building, top to bottom, in pixels: the top, ten times around the homes, the street, eleven times around the
     basements, the boiler room. Sizes are read once (and again when the window changes), never while things move */
  function measure(){
    const vh = innerHeight, u = vh / 100, c = car.offsetHeight, t = $('.top').offsetHeight, m = $('.mid').offsetHeight, b = $('.base').offsetHeight, hU = 84 * u, hL = 75 * u, midY = t + hU * 10, baseY = midY + m + hL * 11, off = {}, stop = {};
    for (const k in floors){ const g = floors[k].closest('.tm-b'), o = g.classList.contains('top') ? 0 : g.classList.contains('mid') ? midY : baseY; stop[k] = o + floors[k].offsetTop + floors[k].offsetHeight - c - .8 * u; }
    const gr = floors.towers.offsetTop + floors.towers.offsetHeight; $('.tm-road').style.top = gr - .8 * u + 'px'; stop.boil = baseY + b - c - .8 * u;
    geo = {vh, u, c, t, midY, baseY, end: baseY + b, hU, hL, m, ground: midY + gr, stop, say: say.offsetHeight, view: {modes: 0, main: midY + $('.tm-sign').offsetTop - 7 * u, set: baseY - 5 * u}};
  }
  const home = k => k === 'city' ? geo.stop.towers : k === 'how' ? geo.stop.how : k === 'set' ? geo.stop.boil : geo.stop[sel], view = k => geo.view[k] ?? geo.view.main;
  // anything that can't be seen isn't drawn at all
  const live = (e, yes) => { if (e._v !== yes){ e._v = yes; e.style.visibility = yes ? '' : 'hidden'; } };
  const T = (e, py) => { e.style.transform = `translate3d(0,${py}px,0)`; }, see = (e, o) => { const q = Math.round(o * 100) / 100; if (e._o !== q){ e._o = q; e.style.opacity = q; live(e, q > 0); } };
  // a stack that starts over: slides by whole rounds so it always covers the window, but never past its ends
  const loop = (e, from, to, h, rounds) => T(e, Math.max(from, Math.min(to - h * rounds, from + Math.floor((cam - geo.vh * .6 - from) / h) * h)) - cam), wrap = (n, m) => ((n % m) + m) % m;
  function put(){
    const g = geo, u = g.u, high = Math.max(0, Math.min(1, (g.view.main - cam) / g.view.main)), deep = Math.max(0, Math.min(1, (cam - g.view.main) / (g.view.set - g.view.main))), s = calm() ? 0 : Math.min(1, spd / 700), sh = s * 3 * Math.sin(clock * 71);
    T(E['.tm-sky'], high * 60 * u); T(E['.tm-star'], high * 40 * u); T(E['.tm-moon'], (high - 1) * 90 * u); T(E['.tm-far'], high * 90 * u + deep * -30 * u); T(E['.tm-near'], high * 120 * u); T(E['.tm-sea'], (1 - Math.max(0, high - .6) / .4) * 70 * u);
    T(E['.top'], -cam); T(E['.mid'], g.midY - cam); T(E['.base'], g.baseY - cam); loop(E['.loop.up'], g.t, g.midY, g.hU, 3); loop(E['.loop.low'], g.midY + g.m, g.baseY, g.hL, 3);
    T(E['.tm-earth'], g.ground + Math.max(0, Math.floor((cam - g.ground) / (36 * u))) * 36 * u - cam); see(E['.tm-hot'], deep > .4 ? (deep - .4) / .6 : 0);
    T(E['.tm-s'], Math.max(12 * u, Math.min(g.end - 300 * u, 12 * u + Math.floor((cam - 100 * u - 12 * u) / (15 * u)) * 15 * u)) - cam);
    const cy = y - cam, r0 = Math.max(-g.vh, 12 * u - cam); car.style.transform = `translate3d(${sh * .7}px,${cy}px,0) scaleY(${1 + s * .08})`; who.style.transform = `translate3d(0,${trip ? (trip.y1 > trip.y0 ? -16 : 8) * s : 0}%,0)`;   /* she floats on the way down and gets pressed into the floor on the way up */ rope.style.transform = `translate3d(0,${r0}px,0) scaleY(${Math.max(0, cy - r0) / g.vh})`; T(cw, geo.stop.climb + geo.stop.boil - y - cam);
    see(E['.smear.a'], cam < g.midY && cam > g.t - g.vh * .5 ? s * .9 : 0); see(E['.smear.b'], cam > g.ground && cam < g.baseY - g.vh * .5 ? s * .9 : 0);
    see(E['.wind.a'], s * .8); see(E['.wind.b'], Math.max(0, s - .25) * .9); if (s > 0){ T(E['.wind.a'], -wrap(cam * .83, g.vh)); T(E['.wind.b'], -wrap(cam * 1.21, g.vh)); }
    see(E['.puffs'], s * Math.max(0, Math.min(1, high * 6 - 1.5, (1 - high) * 9))); if (s > 0) T(E['.puffs'], -wrap(cam * .45, 160 * u));
    const vis = (a, b) => b > cam - g.vh * .3 && a < cam + g.vh * 1.3; live(E['.top'], vis(-13 * u, g.t)); live(E['.mid'], vis(g.midY, g.midY + g.m)); live(E['.base'], vis(g.baseY, g.end)); live(E['.loop.up'], vis(g.t, g.midY)); live(E['.loop.low'], vis(g.midY + g.m, g.baseY));
    const under = cam > g.ground + g.vh * .3; live(E['.tm-earth'], vis(g.ground, g.end + g.vh)); for (const q of ['.tm-sky', '.tm-star']) live(E[q], !under); live(E['.tm-moon'], high > .3); live(E['.tm-sea'], high > .62); live(E['.tm-far'], high < .9 && !under); live(E['.tm-near'], high < .7 && !under); live(cw, vis(geo.stop.climb + geo.stop.boil - y, geo.stop.climb + geo.stop.boil - y + 9 * u));
    T(say, Math.max(16, Math.min(g.vh - g.say - 16, cy + g.c / 2 - g.say / 2)));
  }
  // the doors: shut while it moves, a crack open at the floor you're pointing at, and wide open once you click
  const doors = go => { if (go !== moving){ moving = go; car.classList.toggle('ajar', !go); } }, shut = () => { car.classList.remove('open'); for (const k in floors) floors[k].classList.remove('entering'); };
  const RIDE = {play: 'modes', down: 'main', set: 'set', up: 'main'};   // the floors that set off a ride: no ding and no opening up for those, it just shuts the doors and goes
  async function openUp(k){ await arrive(k); ding(); car.classList.add('open'); floors[k].classList.add('entering'); await wait(400); }
  /* Every frame. On a ride the camera and the elevator share one ease that starts and lands softly and is flat out in the
     middle. The rest of the time the elevator pulls toward the floor you're pointing at, and can change its mind halfway */
  function tick(now){
    if (!on) return; const real = (now - (last || now)) / 1000, dt = Math.min(.034, real), was = cam; last = now; clock += dt;
    if (trip){
      trip.t = Math.min(1, trip.t + Math.min(.1, real) / trip.d); const k = trip.t, e = k < .5 ? 4 * k * k * k : 1 - Math.pow(2 - 2 * k, 3) / 2; cam = trip.y0 + (trip.y1 - trip.y0) * e; y = trip.c0 + (trip.c1 - trip.c0) * e; doors(true);
      if (k >= 1){ const f = trip.done, d = Math.sign(trip.y1 - trip.y0); trip = null; v = d * geo.vh * .9; opt.noise(.3, 120, .5); f(); }   // it lands with a bit of a bounce
    } else { const to = home(sec); if (calm()){ y = to; v = 0; } else for (let i = 0; i < 4; i++){ v += ((to - y) * 95 - v * 18.6) * dt / 4; y += v * dt / 4; } const d = Math.abs(to - y); doors(moving ? d > 5 || Math.abs(v) > 70 : d > 8); }
    if (dt) spd += (Math.abs(cam - was) / real / geo.u - spd) * Math.min(1, dt * 14); put(); raf = requestAnimationFrame(tick);
  }
  const run = () => { cancelAnimationFrame(raf); on = true; last = 0; spd = 0; raf = requestAnimationFrame(tick); }, set = a => { at = a; root.dataset.at = a; };
  const ride = to => new Promise(done => { if (calm()){ shut(); cam = view(to); y = home(to); return done(); } root.classList.add('ride'); shut(); trip = {t: 0, d: 2.1, y0: cam, y1: view(to), c0: y, c1: home(to), ride: true, done: () => { root.classList.remove('ride'); done(); }}; });
  function words(){ if (shown === sel) return; shown = sel; const f = F[sel], p = $('.tm-say p'); p.textContent = f[3]; $('.tm-say em').textContent = f[4] ? f[4](opt.save()) : ''; geo.say = say.offsetHeight; if (!calm()) p.animate([{opacity: 0, transform: 'translateY(6px)'}, {opacity: 1, transform: 'none'}], {duration: 240, easing: 'ease-out'}); }
  const light = k => { for (const n in floors) floors[n].classList.toggle('on', n === k); };
  function pick(k, focus){ if (at !== 'menu' || !SEC[sec] || !SEC[sec].includes(k)) return; if (k !== sel || !floors[k].classList.contains('on')){ sel = k; if (['climb', 'sky', 'battle'].includes(k)) mode = k; light(k); words(); opt.noise(.12, 300, .12); } if (focus) floors[k].focus({preventScroll: true}); }
  // what can be reached with the keyboard is only what's on screen
  function reach(){ for (const n in floors) floors[n].tabIndex = at === 'menu' && SEC[sec] && SEC[sec].includes(n) ? 0 : -1; $('.box').inert = sec !== 'set'; $('.tm-in').inert = sec !== 'how'; map.inert = sec !== 'city'; $('.tm-q').tabIndex = sec === 'main' ? 0 : -1; root.dataset.sec = sec; $('.boil').classList.toggle('on', sec === 'set'); }
  function wake(){ if (at !== 'title') return; opt.noise(.25, 200, .3); root.classList.add('first'); set('menu'); reach(); light(''); pick(sel, true); setTimeout(() => root.classList.remove('first'), 1300); }
  // the elevator gets to that floor before anything else happens
  async function arrive(k){ for (let n = 0; n < 70 && (moving || Math.abs(geo.stop[k] - y) > 8); n++) await new Promise(r => setTimeout(r, 16)); }
  const aim = (k, mid) => { const f = floors[k].getBoundingClientRect(); zoom.style.transformOrigin = `${f.left + f.width * (mid ? .5 : .62)}px ${mid ? f.bottom : f.top + f.height / 2}px`; };
  async function enter(k){
    if (at !== 'menu') return; pick(k, true); set('go'); const to = RIDE[k]; if (to) return goTo(to); await openUp(k);
    if (k === 'towers') return out(); aim(k);
    if (k === 'how'){ await wait(120); sec = 'how'; root.classList.add('room'); reach(); await wait(520); set('menu'); $('.exit').focus({preventScroll: true}); return; }
    prime = true; opt.start(k); await frames(4); prime = false; await wait(200); await frames(1);   // the game's slow first frame is drawn while the doors open, before anything big moves
    root.classList.add('in'); await wait(330); on = false; root.classList.add('out'); await wait(480); root.hidden = true; root.classList.remove('in');
  }
  // a ride: up to the modes, down to the boiler room, or back to the street
  async function goTo(to){
    const from = sec; if (to === 'main') sel = {modes: 'play', set: 'set'}[from]; if (to === 'modes') sel = mode; if (to === 'set') sel = 'up'; light('');
    opt.noise(2.3, 420, .8, 'bandpass', 1500); opt.noise(2.1, 90, .5); root.dataset.sec = to; await ride(to); sec = to; set('menu'); reach(); shown = ''; if (to === 'set') y = geo.stop.boil; pick(sel, true);
  }
  // Your towers: the camera backs away from the front door until the whole town's a map with this building in the middle
  async function out(){ draw(); aim('towers', true); await frames(2); opt.noise(1.1, 700, .3, 'bandpass', 250); sec = 'city'; root.classList.add('far'); reach(); await wait(1250); set('menu'); $('.hq').focus({preventScroll: true}); }
  async function leave(){
    if (at !== 'menu' || sec === 'main') return; if (sec === 'modes') return enter('down'); if (sec === 'set') return enter('up');
    const c = sec === 'city'; set('go'); root.classList.remove(c ? 'far' : 'room'); if (c) opt.noise(1, 250, .3, 'bandpass', 700); sec = 'main'; sel = c ? 'towers' : 'how'; reach(); await wait(c ? 1150 : 620); shut(); set('menu'); reach(); shown = ''; pick(sel, true);
  }
  /* The map: a town seen from up high, on a grid of blocks. This building's in the middle, your towers fill the lots around
     it (newest closest), all to the same scale, and the rest is houses, trees and a river */
  function draw(){
    const s = opt.save(), L = s.city.filter(c => c.c).slice(-14).reverse(), A = 92, B = 46, X = (i, j) => 800 + (i - j) * A, Y = (i, j) => 520 + (i + j) * B, dim = (c, k) => '#' + [1, 3, 5].map(q => Math.round(parseInt(c.substr(q, 2), 16) * k).toString(16).padStart(2, '0')).join('');
    const flat = (x, y, w, c, x2 = '') => `<path d="M${x} ${y - w / 2}L${x + w} ${y}L${x} ${y + w / 2}L${x - w} ${y}Z" fill="${c}"${x2}/>`, box = (x, y, w, h, c) => `<path d="M${x - w} ${y}V${y - h}L${x} ${y - h + w / 2}V${y + w / 2}Z" fill="${dim(c, .82)}"/><path d="M${x + w} ${y}V${y - h}L${x} ${y - h + w / 2}V${y + w / 2}Z" fill="${dim(c, .6)}"/>` + flat(x, y - h, w, c);
    const roof = (x, y, w) => `<path d="M${x - w - 4} ${y}L${x} ${y - w * .8}L${x} ${y + w / 2 + 2}Z" fill="#c2402f"/><path d="M${x + w + 4} ${y}L${x} ${y - w * .8}L${x} ${y + w / 2 + 2}Z" fill="#8f2b20"/>`, tree = (x, y) => `<path d="M${x} ${y}V${y - 9}" stroke="#4b3527" stroke-width="4"/><path d="M${x - 11} ${y - 6}L${x} ${y - 34}L${x + 11} ${y - 6}Z" fill="#3f7a5c"/>`;
    const LOT = [[2, -1], [-1, 2], [2, 0], [0, 2], [3, -2], [-2, 3], [3, -1], [-1, 3], [3, 0], [0, 3], [4, -1], [-1, 4], [4, -2], [-2, 4]], at = {}; LOT.forEach(([i, j], n) => { at[i + ',' + j] = n; }); const tall = Math.max(24, ...L.map(c => c.c.length)), h = Math.min(8, 230 / tall); let o = '', tags = '';
    const cells = []; for (let i = -12; i <= 12; i++) for (let j = -12; j <= 12; j++){ const x = X(i, j), y = Y(i, j); if (x > -120 && x < 1720 && y > -80 && y < 1180) cells.push([i, j, x, y]); } cells.sort((a, b) => a[3] - b[3] || a[2] - b[2]);
    for (const [i, j, x, y] of cells){
      const r = Math.abs((i * 73 + j * 151 + i * j * 31) % 11), n = at[i + ',' + j]; if (i - j === -7 || i - j === -8){ o += flat(x, y, A + 2, '#4f86b8') + (r % 3 ? '' : `<path d="M${x - 24} ${y}Q${x - 12} ${y - 6} ${x} ${y}T${x + 24} ${y}" stroke="#8fc0e2" stroke-width="3" fill="none"/>`); continue; }
      if (!i && !j){ o += flat(x, y, 80, '#e9dcc0') + box(x, y - 4, 44, 236, '#7d68a8') + [0, 1, 2, 3, 4, 5, 6].map(q => `<path d="M${x - 36} ${y - 28 - q * 28}l28 14v12l-28 -14ZM${x + 36} ${y - 28 - q * 28}l-28 14v12l28 -14Z" fill="${q % 3 ? '#ffe08a' : '#ffb765'}"/>`).join('') + `<path d="M${x} ${y - 236}V${y - 296}M${x - 36} ${y - 286}H${x + 58}" stroke="#e0a02c" stroke-width="6"/>`; continue; }
      if (n != null){ const c = L[n]; if (!c){ o += flat(x, y, 74, '#5f7f6c') + flat(x, y, 46, '#0000', ' stroke="#e9dcc0" stroke-width="3" stroke-dasharray="9 8"'); continue; } o += flat(x, y, 80, '#e9dcc0') + c.c.map((k, q) => box(x, y - 3 - q * h, 34, h - .6, COL[k])).join('') + roof(x, y - 3 - c.c.length * h, 34); tags += `<b style="left:${x / 16}%;top:${(y - 44 - c.c.length * h) / 9}%">${c.c.length}</b>`; continue; }
      o += flat(x, y, 80, r < 4 ? '#5c8f6b' : '#6d8f78'); if (r < 4) o += tree(x - 30, y - 2) + tree(x + 4, y - 14) + tree(x + 22, y + 12); else for (const [dx, dy, q] of [[-34, 0, 1], [0, -17, 2], [0, 17, 3], [34, 0, 4]]) if ((r + q) % 4){ const w = 13, hh = 14 + ((r * q) % 4) * 7; o += box(x + dx, y + dy, w, hh, ['#a99bb8', '#b8a99b', '#9fb0b8', '#b59aa6'][(r + q) % 4]); }
    }
    $('.sheet').innerHTML = `<svg viewBox="0 0 1600 900" aria-hidden="true"><rect x="-400" y="-300" width="2400" height="1700" fill="#4a4a63"/>${o}</svg>${tags}<button class="hq" data-p="back" style="left:50%;top:${(520 - 120) / 9}%"><b>Back inside</b></button>`;
    $('.bill').innerHTML = `<h2>Your towers</h2><div class="rec"><div><b>${s.climb || '–'}</b>tallest climb</div><div><b>${s.wins}</b>battles won</div><div><b>${s.sky}</b>skylines won</div></div>${L.length ? '<p>The numbers are how many stories each one has.</p>' : '<p>Nothing on the map yet. The first one you finish goes right next door.</p>'}`;
  }
  function settings(){ $('.sws').innerHTML = sw('snd', 'Sound', opt.snd()) + sw('calm', 'Less motion', opt.calm()); }
  root.addEventListener('click', e => {
    if (at === 'title') return performance.now() - back > 250 && wake();
    if (e.target.closest('.tm-q')){ if (at !== 'menu') return; back = performance.now(); light(''); shown = ''; sel = 'play'; set('title'); reach(); $('.tm-any').focus({preventScroll: true}); return; }
    const b = e.target.closest('[data-p]'); if (b){ const k = b.dataset.p; if (k === 'back') return leave(); if (k === 'snd'){ opt.setSnd(); b.setAttribute('aria-checked', opt.snd()); opt.noise(.1, 900, .3); } if (k === 'calm'){ opt.setCalm(); b.setAttribute('aria-checked', calm()); root.classList.toggle('calm', calm()); opt.noise(.1, 900, .3); } if (k === 'tips'){ opt.tips(); b.textContent = 'I’ll go over it in your next game'; b.disabled = true; } return; }
    const f = e.target.closest('.tm-f'); if (f && SEC[sec] && SEC[sec].includes(f.dataset.f)) enter(f.dataset.f); });
  zoom.addEventListener('pointermove', e => { const f = e.target.closest('.tm-f'); if (f && f.dataset.f !== sel) pick(f.dataset.f, true); });
  zoom.addEventListener('focusin', e => { const f = e.target.closest('.tm-f'); if (f) pick(f.dataset.f); });
  document.addEventListener('keydown', e => {
    if (root.hidden || e.ctrlKey || e.altKey || e.metaKey) return; if (at === 'title'){ if (e.repeat || ['Tab', 'Shift', 'Escape'].includes(e.key)) return; e.preventDefault(); return wake(); }
    if (at !== 'menu'){ if (e.key !== 'Tab') e.preventDefault(); return; } if (e.key === 'Escape' || e.key === 'Backspace') return leave(); const d = {ArrowUp: -1, ArrowDown: 1, w: -1, s: 1}[e.key], L = SEC[sec]; if (d && L){ e.preventDefault(); pick(L[Math.max(0, Math.min(L.length - 1, L.indexOf(sel) + d))], true); } });
  const snap = () => { measure(); const t = trip; trip = null; const s = t ? root.dataset.sec : sec; cam = view(s); y = home(s); v = 0; put(); if (t) t.done(); };
  addEventListener('resize', () => { if (root.hidden) return; snap(); if (sec === 'how') aim('how'); });
  root.classList.toggle('calm', calm()); settings(); reach(); snap(); run(); if (document.fonts) document.fonts.ready.then(() => { if (!trip) snap(); });
  return {
    covers: () => !prime && !root.hidden && !root.classList.contains('out'),
    show(){   // back from a game: the top of the building fades in, on the game you just played
      root.classList.add('lit'); root.hidden = false; root.classList.add('out'); settings(); shut(); sec = 'modes'; sel = mode; set('menu'); reach(); snap(); run(); shown = ''; words(); light(sel); root.offsetWidth; requestAnimationFrame(() => { root.classList.remove('out'); floors[sel].focus({preventScroll: true}); });
    }};
}
