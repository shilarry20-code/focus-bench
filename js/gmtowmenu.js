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
  const dial = (x, y, r, d) => `<g class="mv need" style="transform-origin:${x}px ${y}px;animation-delay:${d}s"><path d="M${x} ${y + 3}V${y - r + 6}" stroke="#b3372b" stroke-width="3.2" stroke-linecap="round"/></g><circle cx="${x}" cy="${y}" r="3.4" fill="#7d3b27"/>`;
  // the rooms you can pick, each drawn in a 300 by 100 box standing on its floor
  const ROOM = {
    play: () => `<g class="mv swing" style="transform-origin:180px 67px"><image href="assets/tower/menu/block.webp" x="161" y="67" width="36" height="60"/></g>`,
    sky: () => `<g class="mv lit"><image href="assets/tower/menu/lit-a.webp" x="0" y="0" width="336" height="160"/></g><g class="mv lit" style="animation-delay:-1.3s"><image href="assets/tower/menu/lit-b.webp" x="0" y="0" width="336" height="160"/></g>`,
    battle: () => `<g class="mv wob" style="transform-origin:192px 118px"><image href="assets/tower/menu/stack.webp" x="173" y="65" width="38" height="55"/></g>`,
    climb: () => `<g class="mv sway" style="transform-origin:14px 8px;animation-delay:0s"><image href="assets/tower/menu/cloud-a.webp" x="-7" y="9" width="45" height="68"/></g><g class="mv sway" style="transform-origin:72px 8px;animation-delay:-1.1s"><image href="assets/tower/menu/cloud-b.webp" x="44" y="9" width="53" height="46"/></g><g class="mv sway" style="transform-origin:114px 8px;animation-delay:-0.6s"><image href="assets/tower/menu/cloud-c.webp" x="97" y="9" width="35" height="61"/></g><g class="mv sway" style="transform-origin:263px 8px;animation-delay:-1.7s"><image href="assets/tower/menu/cloud-d.webp" x="239" y="9" width="54" height="57"/></g>`,
    how: () => `<radialGradient id="tgL"><stop stop-color="#fff3b8" stop-opacity="0.75"/><stop offset="1" stop-color="#fff3b8" stop-opacity="0"/></radialGradient><ellipse class="mv glow" cx="196" cy="84" rx="46" ry="30" fill="url(#tgL)"/>`,
    towers: () => `<rect x="136" y="35" width="105" height="109" fill="#27315f"/><circle cx="214" cy="56" r="9" fill="#ffe9b0"/><path d="M136 144V98H150V86H166V104H178V78H196V96H212V88H226V106H241V144Z" fill="#4d4a86"/><path d="M136 144V122H158V112H180V126H204V116H226V128H241V144Z" fill="#7a5f9c"/><path d="M144 128h5v6h-5zM166 118h5v6h-5zM186 88h4v6h-4zM210 122h5v6h-5zM156 94h4v6h-4z" fill="#ffd98a"/><image class="door dl" href="assets/tower/menu/door-l.webp" x="136" y="35" width="53" height="109"/><image class="door dr" href="assets/tower/menu/door-r.webp" x="189" y="35" width="52" height="109"/>`,
    down: () => `<g class="mv drop"><image href="assets/tower/menu/arrow.webp" x="103" y="32" width="52" height="78"/></g>`,
    up: () => `<g class="mv rise"><image href="assets/tower/menu/arrow-up.webp" x="188" y="25" width="55" height="104"/></g><image class="mv spin" style="transform-origin:264px 92px" href="assets/tower/menu/fan.webp" x="249.5" y="77.5" width="29.2" height="29.2"/>`,
    set: () => `<radialGradient id="tgB"><stop stop-color="#ffe3a0" stop-opacity="0.6"/><stop offset="1" stop-color="#ffe3a0" stop-opacity="0"/></radialGradient><circle class="mv glow" cx="181" cy="36" r="46" fill="url(#tgB)"/>`};
  // the floors the elevator only passes: homes above the street, and what's under it
  const pass = (h, n) => `<div class="tm-x pic" style="--h:${h};background-image:url(assets/tower/menu/${n}.webp)${n[0] === 'u' ? ';background-position:50% 100%' : ''}"></div>`;
  // what you can pick: name, height (in hundredths of the window), wall, what Dolores says, and your record
  const F = {
    climb: ['Climb', 17.5, '#0000', 'Just you and the crane. Go as high as you dare, then get the roof on before it comes down.', s => s.climb ? `Your tallest: ${s.climb} stories` : ''],
    sky: ['Skyline', 17.5, '#46568a', 'Eight of you, one tower each. The tallest one wins, but it doesn’t count without a roof.', s => s.sky ? `${s.sky} won` : ''],
    battle: ['Battle', 17.5, '#b9684f', 'Two of you, one tower. Use up your floors before they do, and don’t be the one who knocks it over.', s => s.wins ? `${s.wins} won` : ''],
    down: ['Back down', 17.5, '#544a78', 'Seen enough from up here? Hold on tight, it’s a fast ride down.'],
    play: ['Play', 17.5, '#6f5a8f', 'Ready to build? Hop in, the crane’s all the way at the top.'],
    how: ['How to play', 17.5, '#c09a56', 'This is my office. Come in and I’ll show you how it works.'],
    towers: ['Your towers', 17.5, '#8a93a0', 'I’ve got a map of the whole town. Yours are all marked on it.'],
    set: ['Settings', 17.5, '#4d4252', 'It’s all down in the boiler room, right at the bottom.'],
    up: ['Back up', 17.5, '#6b4540', 'It’s roasting down here. Say the word and I’ll take us back up.']};
  const SEC = {main: ['play', 'how', 'towers', 'set'], modes: ['climb', 'sky', 'battle', 'down'], set: ['up']};
  const ART = {play: 1, how: 1, towers: 1, set: 1, climb: 1, sky: 1, battle: 1, down: 1, up: 1};   // rooms with a picture. The right of it keeps its shape and the empty wall on the left stretches to fit
  const fl1 = k => `<button class="tm-f ${k}${ART[k] ? ' art' : ''}" data-f="${k}" tabindex="-1" style="--h:${F[k][1]};--c:${F[k][2]}">${ART[k] ? `<i class="rm" style="border-image-source:url(assets/tower/menu/${k}.webp)"></i>` : ''}<svg viewBox="${ART[k] ? '0 0 336 160' : '0 0 300 100'}" preserveAspectRatio="${ART[k] ? 'xMaxYMax' : 'xMidYMax'} meet" aria-hidden="true"></svg><b>${F[k][0]}</b><i class="dk"></i></button>`, fill = (h, svg) => `<div class="tm-x" style="--h:${h}"><svg viewBox="0 0 600 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${svg}</svg></div>`;
  const sw = (k, n, on) => `<button class="lev" role="switch" aria-checked="${on}" data-p="${k}"><span>${n}</span><i></i></button>`;
  // How to play: four drawings pinned up in the office
  const PIN = [
    ['Answer the question', 'Take as long as you need.', `<rect x="34" y="14" width="132" height="24" rx="4"/><path d="M46 26H150"/><rect x="34" y="48" width="132" height="16" rx="4" fill="#ffd36b" stroke="#ffd36b"/><path d="M44 56L49 61L58 51" stroke="#1f4a80"/><rect x="34" y="70" width="132" height="16" rx="4"/><rect x="34" y="92" width="132" height="16" rx="4"/>`],
    ['Pick a floor', 'The number’s how heavy it is. Heavy ones are bigger and pull harder.', `<rect x="18" y="78" width="42" height="18"/><rect x="72" y="56" width="50" height="40"/><g class="go bobA"><rect x="132" y="28" width="58" height="68" fill="#ffd36b" stroke="#ffd36b"/><text x="161" y="74" style="fill:#1f4a80">5</text></g><text x="39" y="116">1</text><text x="97" y="84">3</text>`],
    ['Click to drop it', 'It falls straight down and stays where it lands.', `<path d="M20 12H180"/><g class="go swing" style="transform-origin:100px 12px"><path d="M100 12V40M82 48L100 38L118 48"/><rect x="76" y="48" width="48" height="22" fill="#ffd36b" stroke="#ffd36b"/></g><rect x="74" y="94" width="52" height="20"/>`],
    ['Keep it balanced', 'If it’s leaning left, land the next one to the right.', `<g class="go lean" style="transform-origin:100px 82px"><rect x="78" y="64" width="44" height="18"/><rect x="72" y="46" width="44" height="18"/><rect x="66" y="28" width="44" height="18"/><rect x="98" y="8" width="44" height="18" fill="#ffd36b" stroke="#ffd36b"/></g><path d="M30 96H170V110H30ZM62 96V110M138 96V110"/><g class="go need2"><path d="M100 90V116" stroke="#ffd36b" stroke-width="5"/></g>`]];
  const HOMES = [0, 1, 2, 3, 4, 5].map(n => pass(14, 'home-' + n)).join(''), LOW = [0, 1, 2, 3, 4].map(n => pass(15, 'under-' + n)).join('');
  // wind: long thin streaks, drawn once and slid past
  const wind = (n, w, seed) => `<svg viewBox="0 0 1000 2000" preserveAspectRatio="none" aria-hidden="true"><linearGradient id="wf${seed}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>${[0, 1000].map(o => Array.from({length: n}, (_, i) => { const x = (i * 379 + seed * 131) % 1000, y = (i * 617 + seed * 73) % 1000, h = 120 + (i * 97) % 330; return [y, y - 1000].map(Y => `<rect x="${x}" y="${Y + o}" width="${w * (1 + i % 3) / 2}" height="${h * 1.5}" fill="url(#wf${seed})" opacity="${.25 + (i % 4) * .2}"/>`).join(''); }).join('')).join('')}</svg>`;
  document.body.insertAdjacentHTML('beforeend', `<div id="tm" data-at="title" data-sec="main"><i class="tm-sky"></i><i class="tm-star"></i><i class="tm-moon"></i><i class="tm-far"></i><i class="tm-near"></i><i class="tm-sea"><u></u></i>
    <div class="tm-z"><i class="tm-earth"></i><i class="tm-hot"></i>
      <div class="tm-s"></div><i class="rope"></i><i class="cw"></i>
      <div class="tm-b loop up">${HOMES.repeat(3)}</div><div class="tm-b loop low">${LOW.repeat(3)}</div>
      <div class="tm-b top"><svg class="tm-cr" viewBox="0 0 400 200" aria-hidden="true"><image href="assets/tower/parts/mast.webp" x="318" y="26" width="26" height="27"/><image href="assets/tower/parts/mast.webp" x="318" y="52" width="26" height="27"/><image href="assets/tower/parts/mast.webp" x="318" y="78" width="26" height="27"/><image href="assets/tower/parts/mast.webp" x="318" y="104" width="26" height="27"/><image href="assets/tower/parts/mast.webp" x="318" y="130" width="26" height="27"/><image href="assets/tower/parts/mast.webp" x="318" y="156" width="26" height="27"/><image href="assets/tower/parts/mast.webp" x="318" y="182" width="26" height="27"/><image href="assets/tower/parts/weight.webp" x="356" y="34" width="34" height="36"/><image href="assets/tower/parts/arm.webp" x="20" y="8" width="376" height="32"/><g class="hook"><path d="M104 36V78M114 36V78M109 120L82 138M109 120L136 138" stroke="#3c4048" stroke-width="2.5" fill="none"/><image href="assets/tower/parts/hook.webp" x="99" y="66" width="20" height="57"/><image href="assets/tower/floors/cat-hotel.webp" x="74" y="137" width="70" height="52"/></g></svg><div class="tm-top"></div>${SEC.modes.map(fl1).join('')}</div>
      <div class="tm-b mid"><i class="tm-road"></i><i class="tm-road l"></i>${pass(14, 'home-0')}<h1 class="tm-sign" aria-label="Tower"><i class="bb"></i><i class="bb a"></i><i class="bb b"></i>${[...'tower'].map((c, i) => `<img src="assets/tower/menu/letter-${c}.webp" alt="" style="--i:${i}">`).join('')}</h1>${SEC.main.map(fl1).join('')}</div>
      <div class="tm-b base">${fl1('up')}<section class="tm-x boil" style="--h:74"><svg viewBox="0 0 598 608" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><image href="assets/tower/menu/boiler.webp" width="598" height="615"/><radialGradient id="tgF"><stop stop-color="#ffb04a" stop-opacity=".75"/><stop offset="1" stop-color="#ff7a20" stop-opacity="0"/></radialGradient><image class="mv fire" style="transform-origin:175px 541px" href="assets/tower/menu/fire.webp" x="133" y="460" width="84" height="84"/><circle class="mv glow" cx="175" cy="505" r="120" fill="url(#tgF)"/>${dial(355, 410, 24, 0)}${dial(427, 410, 24, -1.1)}${dial(500, 410, 24, -.5)}</svg><div class="box"><h2>Settings</h2><div class="sws"></div></div></section></div>
      <i class="smear a"></i><i class="smear b"></i><div class="car"><b><span></span><i class="l"></i><i class="r"></i></b></div></div>
    <div class="puffs"></div><div class="wind a">${wind(34, 2, 1)}</div><div class="wind b">${wind(16, 5, 5)}</div>
    <div class="tm-map"><div class="sheet"></div><div class="bill"></div></div>
    <div class="tm-in"><div class="pins">${PIN.map(([t, d, g], i) => `<figure><svg viewBox="0 0 200 122" aria-hidden="true">${g}</svg><figcaption><b>${i + 1}. ${t}</b>${d}</figcaption></figure>`).join('')}</div><div class="dsk"><span aria-hidden="true"></span><div><p>Get a question wrong and somebody else picks your floor, and it swings faster too. If the needle goes into the red, the whole thing comes down.</p><button class="pb" data-p="tips">Teach me again in my next game</button></div><button class="exit" data-p="back"><i class="l"></i><i class="r"></i><b>Back to the elevator</b></button></div></div>
    <div class="tm-say"><h2>Dolores</h2><p></p><em></em></div><button class="tm-any">Press any key</button><button class="tm-q">Quit</button></div>`);
  const root = document.getElementById('tm'), zoom = $('.tm-z'), car = $('.car'), who = $('.car span'), rope = $('.rope'), cw = $('.cw'), say = $('.tm-say'), map = $('.tm-map'), floors = {};
  const E = Object.fromEntries(['.tm-sky', '.tm-star', '.tm-moon', '.tm-far', '.tm-near', '.tm-sea', '.tm-earth', '.tm-hot', '.tm-s', '.top', '.mid', '.base', '.loop.up', '.loop.low', '.smear.a', '.smear.b', '.puffs', '.wind.a', '.wind.b'].map(q => [q, $(q)]));
  $('.puffs').innerHTML = [0, 160].map(o => [[2, 6, 62, 'a'], [64, 40, 78, 'a'], [-8, 84, 52, 'b'], [56, 112, 70, 'c'], [30, 138, 44, 'b']].map(([x, y, w, n]) => `<img src="assets/tower/menu/puff-${n}.webp" alt="" style="left:${x}vw;top:${y + o}vh;width:${w}vh">`).join('')).join('');
  // the sky: sheets of colored paper, each one cut in a wave and laid over the last
  $('.tm-sky').innerHTML = `<svg viewBox="0 0 1600 1720" preserveAspectRatio="none" aria-hidden="true"><rect width="1600" height="1720" fill="#10163a"/>${['#161d47', '#1d2654', '#2b2f66', '#433c7a', '#62488a', '#8a5592', '#b36590', '#d47e88', '#eb9d80', '#f6bb86'].map((c, i) => { const y = 330 + i * 118 - i * i * 1.5, a = 26 + (i * 37) % 30, d = i % 2 ? 1 : -1, w = `M-20 ${y}Q${260 + i * 30} ${y - a * d * 2} ${620 + (i * 90) % 300} ${y}T1620 ${y - a * d}V1740H-20Z`; return `<path d="${w}" transform="translate(0 -7)" fill="#00000022"/><path d="${w}" transform="translate(0 -3)" fill="#00000022"/><path d="${w}" fill="${c}"/>`; }).join('')}</svg>`;
  root.querySelectorAll('.tm-f').forEach(f => { floors[f.dataset.f] = f; f.querySelector('svg').innerHTML = ROOM[f.dataset.f](); });
  let at = 'title', sec = 'main', sel = 'play', y = 0, v = 0, cam = 0, spd = 0, geo = null, last = 0, shown = '', moving = false, on = true, raf = 0, back = 0, prime = false, trip = null, mode = 'battle', clock = 0;
  const ding = () => { if (!opt.snd()) return; try { const a = ding.a = ding.a || new AudioContext(), t = a.currentTime; [[880, 0], [698, .16]].forEach(([f, d]) => { const o = a.createOscillator(), g = a.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(.05, t + d + .01); g.gain.exponentialRampToValueAtTime(.0005, t + d + .7); o.connect(g).connect(a.destination); o.start(t + d); o.stop(t + d + .75); }); } catch(e){} };
  /* The building, top to bottom, in pixels: the top, ten times around the homes, the street, eleven times around the
     basements, the boiler room. Sizes are read once (and again when the window changes), never while things move */
  function measure(){
    const vh = innerHeight, u = vh / 100, c = car.offsetHeight, t = $('.top').offsetHeight, m = $('.mid').offsetHeight, b = $('.base').offsetHeight, hU = 84 * u, hL = 75 * u, midY = t + hU * 10, baseY = midY + m + hL * 11, off = {}, stop = {};
    for (const k in floors){ const g = floors[k].closest('.tm-b'), o = g.classList.contains('top') ? 0 : g.classList.contains('mid') ? midY : baseY; stop[k] = o + floors[k].offsetTop + floors[k].offsetHeight - c - .8 * u; }
    const gr = floors.towers.offsetTop + floors.towers.offsetHeight; root.querySelectorAll('.tm-road').forEach(e => { e.style.top = gr - 18.6 * u + 'px'; }); stop.boil = baseY + b - c - .8 * u;
    const shaft = 300 * u + wrap(baseY + b - 312 * u, 10 * u); $('.tm-s').style.height = shaft + 'px';   // so its pattern lines up at the bottom too
    geo = {shaft, vh, u, c, t, midY, baseY, end: baseY + b, hU, hL, m, ground: midY + gr, stop, say: say.offsetHeight, view: {modes: 0, main: midY + $('.tm-sign').offsetTop - 7 * u, set: baseY - 5 * u}};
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
    T(E['.tm-earth'], g.ground + Math.max(0, Math.floor((cam - g.ground) / (72 * u))) * 72 * u - cam); see(E['.tm-hot'], deep > .4 ? (deep - .4) / .6 : 0);
    T(E['.tm-s'], Math.max(12 * u, Math.min(g.end - g.shaft, 12 * u + Math.floor((cam - 100 * u - 12 * u) / (10 * u)) * 10 * u)) - cam);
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
  async function out(){ await ready(); draw(); aim('towers', true); await frames(2); opt.noise(1.1, 700, .3, 'bandpass', 250); sec = 'city'; root.classList.add('far'); reach(); await wait(1250); set('menu'); $('.hq').focus({preventScroll: true}); }
  async function leave(){
    if (at !== 'menu' || sec === 'main') return; if (sec === 'modes') return enter('down'); if (sec === 'set') return enter('up');
    const c = sec === 'city'; set('go'); root.classList.remove(c ? 'far' : 'room'); if (c) opt.noise(1, 250, .3, 'bandpass', 700); sec = 'main'; sel = c ? 'towers' : 'how'; reach(); await wait(c ? 1150 : 620); shut(); set('menu'); reach(); shown = ''; pick(sel, true);
  }
  /* The map: a town seen from up high, on a grid of blocks. This building's in the middle, your towers fill the lots around
     it (newest closest), all to the same scale, and the rest is houses, parks and a river. It's painted once onto a canvas, so
     backing away from it stays smooth */
  const TOWN = Object.fromEntries(['hq', 'roof', 'lot', 'house-a', 'house-b', 'house-c', 'flats', 'shop', 'teal', 'clock', 'tree', 'pine', 'trees', 'park', 'car', 'boat', 'walls'].map(n => { const i = new Image(); i.src = `assets/tower/town/${n}.webp`; return [n, i]; })), KIND = ['Homes', 'Food', 'Work', 'Nature', 'Fun', 'Odd'];
  const ready = () => Promise.race([Promise.all(Object.values(TOWN).map(i => i.decode().catch(() => 0))), new Promise(r => setTimeout(r, 1500))]);
  // the town around yours is a little faded, so your own towers are what you see first
  const faded = {}, fade = n => { if (faded[n]) return faded[n]; const i = TOWN[n], e = document.createElement('canvas'); e.width = e.naturalWidth = i.naturalWidth; e.height = e.naturalHeight = i.naturalHeight; if (!e.width) return i; const g = e.getContext('2d'); g.drawImage(i, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#cdbfd84f'; g.fillRect(0, 0, e.width, e.height); return faded[n] = e; };
  function draw(){
    const s = opt.save(), L = s.city.filter(c => c.c).slice(-14).reverse(), A = 92, B = 46, X = (i, j) => 800 + (i - j) * A, Y = (i, j) => 520 + (i + j) * B, tall = Math.max(42, ...L.map(c => c.c.length)), h = 230 / tall, w = 37;
    const cv = document.createElement('canvas'), k = Math.min(2, Math.max(1, Math.max(innerWidth, innerHeight * 16 / 9) / 1600 * (devicePixelRatio || 1))); cv.width = 1600 * k; cv.height = 900 * k; const c = cv.getContext('2d'); c.scale(k, k); c.imageSmoothingQuality = 'high';
    const flat = (x, y, a, f) => { c.fillStyle = f; c.beginPath(); c.moveTo(x, y - a / 2); c.lineTo(x + a, y); c.lineTo(x, y + a / 2); c.lineTo(x - a, y); c.fill(); };
    // a cut-out standing on the spot x, y, with its shadow falling to the right
    const put = (n, x, y, z, sh = 1, own = 0) => { const i = own ? TOWN[n] : fade(n), W = i.naturalWidth * z, H = i.naturalHeight * z; if (!W) return; if (sh){ c.fillStyle = '#1b17352e'; c.beginPath(); c.ellipse(x + W * .3, y + W * .02, W * .5, W * .2, 0, 0, 7); c.fill(); } c.drawImage(i, x - W / 2, y + W * .25 - H, W, H); };
    const LOT = [[2, -1], [-1, 2], [2, 0], [0, 2], [3, -2], [-2, 3], [3, -1], [-1, 3], [3, 0], [0, 3], [4, -1], [-1, 4], [4, -2], [-2, 4]], lots = {}; LOT.forEach(([i, j], n) => { lots[i + ',' + j] = n; }); let tags = '';
    const cells = []; for (let i = -12; i <= 13; i++) for (let j = -12; j <= 13; j++){ const x = X(i, j), y = Y(i, j); if (x > -120 && x < 1720 && y > -60 && y < 1060) cells.push([i, j, x, y]); } cells.sort((a, b) => a[3] - b[3] || a[2] - b[2]);
    const river = (i, j) => i - j === -7 || i - j === -8, hash = (i, j) => Math.abs((i * 73 + j * 151 + i * j * 31) % 97);
    // the ground first: roads, then a sheet of paper for every block
    c.fillStyle = '#6a6480'; c.fillRect(0, 0, 1600, 900); c.strokeStyle = '#e9dcc088'; c.lineWidth = 1.6; c.setLineDash([9, 9]); c.beginPath(); for (let n = -26; n < 27; n++){ const x = X(n + .5, 0), y = Y(n + .5, 0); c.moveTo(x - 1840, y + 920); c.lineTo(x + 1840, y - 920); const u = X(0, n + .5), v = Y(0, n + .5); c.moveTo(u - 1840, v - 920); c.lineTo(u + 1840, v + 920); } c.stroke(); c.setLineDash([]);
    for (const [i, j, x, y] of cells) if (!river(i, j)){ const r = hash(i, j); flat(x + 1, y + 5, 81, '#2b254a55'); flat(x, y, 80, '#d8cbd6'); flat(x, y + 1.5, 71, '#4c6b5255'); flat(x, y, 70, ['#97b98a', '#9ebf90', '#90b383', '#a5c496'][r % 4]); }
    // the river: two sheets of blue with a darker bank showing under them
    { const a = X(-8, 0) - 56, b = X(-7, 0) + 56, wave = (x, d) => { c.moveTo(x, -10); for (let y = -10; y < 910; y += 46) c.quadraticCurveTo(x + d * ((y / 46 & 1) ? 13 : -13), y + 23, x, y + 46); }; for (const [o, f] of [[0, '#3f6f9a'], [9, '#5b97c4'], [30, '#74aed4']]){ c.fillStyle = f; c.beginPath(); wave(a + o, 1); c.lineTo(b - o, 910); for (let y = 910; y > -10; y -= 46) c.quadraticCurveTo(b - o + ((y / 46 & 1) ? 13 : -13), y - 23, b - o, y - 46); c.fill(); } }
    const tower = (x, y, kinds) => {   // one painted block for every floor: the same kind in a row is one floor
      let n = 0; while (n < kinds.length){ let e = n + 1; while (e < kinds.length && kinds[e] === kinds[n] && e - n < 7) e++; const H = (e - n) * h, top = y - e * h, q = Math.max(0, KIND.indexOf(kinds[n])) * 160, W = TOWN.walls; c.save(); c.transform(w / 240, w / 480, 0, H / 160, x - w, top); c.drawImage(W, 1, q + 1, 238, 158, 0, 0, 241, 161); c.restore(); c.save(); c.transform(w / 240, -w / 480, 0, H / 160, x, top + w / 2); c.drawImage(W, 241, q + 1, 238, 158, 0, 0, 241, 161); c.restore(); n = e; }
      const z = w * 2 / 238, i = TOWN.roof; c.drawImage(i, x - i.naturalWidth * z / 2, y + w / 2 + 1.5 - kinds.length * h - i.naturalHeight * z, i.naturalWidth * z, i.naturalHeight * z);
    };
    for (const [i, j, x, y] of cells){
      const r = hash(i, j), n = lots[i + ',' + j]; if (river(i, j)){ if (r % 9 === 2) put('boat', x + 20, y, .5); continue; }
      if (!i && !j){ flat(x, y, 70, '#e9dcc0'); c.fillStyle = '#1b173538'; c.beginPath(); c.moveTo(x, y + 23); c.lineTo(x + 120, y - 20); c.lineTo(x + 100, y - 50); c.lineTo(x, y - 22); c.fill(); put('hq', x, y, .52, 0, 1); put('tree', x - 56, y + 2, .26, 1, 1); put('tree', x + 56, y + 2, .26, 1, 1); continue; }
      if (n != null){ const t = L[n]; if (!t){ put('lot', x, y + 4, .47, 0); continue; } flat(x, y, 70, '#e9dcc0'); c.fillStyle = '#1b173533'; c.beginPath(); c.moveTo(x, y + w / 2); c.lineTo(x + w * 2.4, y - w * .5); c.lineTo(x + w * 1.9, y - w); c.lineTo(x, y - w / 2); c.fill(); tower(x, y, t.c); put('tree', x - 54, y + 2, .2, 1, 1); put('pine', x + 54, y + 2, .2, 1, 1); tags += `<b style="left:${x / 16}%;top:${(y - 40 - t.c.length * h) / 9}%">${t.c.length}</b>`; continue; }
      if (r % 13 === 0){ put('park', x, y + 2, .6, 0); continue; }
      if (r % 11 === 1){ put('trees', x - 26, y - 6, .42); put('clock', x + 22, y - 2, .5); put('tree', x - 2, y + 20, .34); continue; }
      for (const [dx, dy, q] of [[0, -18, 2], [-36, 0, 1], [36, 0, 4], [0, 18, 3]]){ const e = (((i * 31 + j * 17) * (q * 7 + 1)) ^ (r * q + q * q * 5)) & 15, t = ['house-a', 0, 'house-b', 'tree', 'flats', 0, 'house-c', 'trees', 'teal', 0, 'house-a', 'shop', 'pine', 0, 'house-b', 'house-c'][e]; if (t) put(t, x + dx, y + dy, {tree: .36, pine: .36, trees: .42, shop: .43}[t] || .47); }
      if (r % 7 === 3) put('car', X(i + .5, j), Y(i + .5, j), .2);
    }
    c.fillStyle = '#5a3a7a1f'; c.fillRect(0, 0, 1600, 900); const sheet = $('.sheet'); sheet.innerHTML = `${tags}<button class="hq" data-p="back" style="left:50%;top:${(520 - 120) / 9}%"><b>Back inside</b></button>`; sheet.prepend(cv);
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
