/* ---------- Tower: the main menu ----------
   One tall building with an elevator, and a camera that travels through it. Plain blocks until the art's in. Its styles are
   in tools/tower-test/index.html.
     main    the street: Play, How to play, Your towers and Settings, under the lit sign
     modes   up past the other floors to the top: Climb, Skyline, Battle
     set     down through the basements to the boiler room, where the settings are
     city    out the front door and along the street, to every tower you've finished
     how     into Dolores's office
   To keep it smooth, only transforms and opacity ever move, sizes are read before anything moves, and the game behind it
   doesn't draw while it's covered.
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
    climb: ['Climb', 25, '#0000', 'Just you and the crane. Go as high as you dare, then get the roof on before it comes down.', s => s.climb ? `Your tallest: ${s.climb} stories` : ''],
    sky: ['Skyline', 22, '#46568a', 'Eight of you, one tower each. The tallest one wins, but it doesn’t count without a roof.', s => s.sky ? `${s.sky} won` : ''],
    battle: ['Battle', 22, '#b9684f', 'Two of you, one tower. Use up your floors before they do, and don’t be the one who knocks it over.', s => s.wins ? `${s.wins} won` : ''],
    play: ['Play', 21, '#6f5a8f', 'Ready to build? Hop in, the crane’s all the way at the top.'],
    how: ['How to play', 17, '#c09a56', 'This is my office. Come in and I’ll show you how it works.'],
    towers: ['Your towers', 17, '#8a93a0', 'Come on outside and I’ll show you everything you’ve finished.'],
    set: ['Settings', 15, '#4d4252', 'It’s all down in the boiler room, right at the bottom.']};
  const SEC = {main: ['play', 'how', 'towers', 'set'], modes: ['climb', 'sky', 'battle']}, BACK = {modes: 'Back down', set: 'Back up', city: 'Back inside', how: 'Back out'};
  const fl1 = k => `<button class="tm-f ${k}" data-f="${k}" tabindex="-1" style="--h:${F[k][1]};--c:${F[k][2]}"><svg viewBox="0 0 300 100" preserveAspectRatio="xMidYMax meet" aria-hidden="true"></svg><b>${F[k][0]}</b><i class="dk"></i></button>`, fill = (h, svg) => `<div class="tm-x" style="--h:${h}"><svg viewBox="0 0 600 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${svg}</svg></div>`;
  const sw = (k, n, on) => `<button class="lev" role="switch" aria-checked="${on}" data-p="${k}"><span>${n}</span><i></i></button>`;
  // How to play: four drawings pinned up in the office
  const PIN = [
    ['Answer the question', 'Take as long as you need.', `<rect x="34" y="14" width="132" height="24" rx="4"/><path d="M46 26H150"/><rect x="34" y="48" width="132" height="16" rx="4" fill="#ffd36b" stroke="#ffd36b"/><path d="M44 56L49 61L58 51" stroke="#1f4a80"/><rect x="34" y="70" width="132" height="16" rx="4"/><rect x="34" y="92" width="132" height="16" rx="4"/>`],
    ['Pick a floor', 'The number’s how heavy it is. Heavy ones are bigger and pull harder.', `<rect x="18" y="78" width="42" height="18"/><rect x="72" y="56" width="50" height="40"/><g class="go bobA"><rect x="132" y="28" width="58" height="68" fill="#ffd36b" stroke="#ffd36b"/><text x="161" y="74" fill="#1f4a80">5</text></g><text x="39" y="116">1</text><text x="97" y="84">3</text>`],
    ['Click to drop it', 'It falls straight down and stays where it lands.', `<path d="M20 12H180"/><g class="go swing" style="transform-origin:100px 12px"><path d="M100 12V40M82 48L100 38L118 48"/><rect x="76" y="48" width="48" height="22" fill="#ffd36b" stroke="#ffd36b"/></g><rect x="74" y="94" width="52" height="20"/>`],
    ['Keep it balanced', 'If it’s leaning left, land the next one to the right.', `<g class="go lean" style="transform-origin:100px 82px"><rect x="78" y="64" width="44" height="18"/><rect x="72" y="46" width="44" height="18"/><rect x="66" y="28" width="44" height="18"/><rect x="98" y="8" width="44" height="18" fill="#ffd36b" stroke="#ffd36b"/></g><path d="M30 96H170V110H30ZM62 96V110M138 96V110"/><g class="go need2"><path d="M100 90V116" stroke="#ffd36b" stroke-width="5"/></g>`]];
  document.body.insertAdjacentHTML('beforeend', `<div id="tm" data-at="title" data-sec="main"><i class="tm-sky"></i><i class="tm-star"></i><i class="tm-far"></i><i class="tm-near"></i>
    <div class="tm-z"><div class="tm-w"><div class="tm-st"><div class="rows"></div></div><i class="tm-earth"></i><i class="tm-road"></i>
      <div class="tm-b"><svg class="tm-cr" viewBox="0 0 400 260" aria-hidden="true"><path d="M330 260V30M96 40H392" stroke="#e0a02c" stroke-width="9"/><path d="M330 12L120 40M330 12L388 40M330 12V34" stroke="#e0a02c" stroke-width="4"/><rect x="366" y="42" width="22" height="22" fill="#59626a"/><g class="hook"><path d="M160 44V104M134 116L160 102L186 116" stroke="#1d1a30" stroke-width="3" fill="none"/><rect x="124" y="116" width="72" height="32" fill="${COL.Fun}"/><rect x="133" y="124" width="11" height="15" fill="#ffe9b0"/><rect x="176" y="124" width="11" height="15" fill="#ffe9b0"/></g></svg>
        <div class="tm-top"></div>${SEC.modes.map(fl1).join('')}${[0, 1, 2, 3, 4, 5].map(n => fill(14, homes(n))).join('')}<h1 class="tm-sign" aria-label="Tower">${[...'TOWER'].map((c, i) => `<span style="--i:${i}" aria-hidden="true">${c}</span>`).join('')}</h1>${SEC.main.map(fl1).join('')}${UNDER.map(f => fill(15, f())).join('')}
        <section class="tm-x boil" style="--h:76"><svg viewBox="0 0 600 560" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><rect width="600" height="560" fill="#4a3a3c"/><path d="M0 60H600M60 0V60M0 118H190V60M600 150H470V60M470 150V560" stroke="#8d9aa3" stroke-width="16" fill="none"/><rect x="60" y="330" width="190" height="230" rx="34" fill="#a8553a"/><path d="M60 392H250M60 510H250M156 330V60" stroke="#7d3b27" stroke-width="9"/><rect x="112" y="420" width="88" height="66" rx="10" fill="#2a1c18"/><path class="mv fire" d="M122 482Q130 440 142 462Q152 424 166 456Q178 436 190 482Z" fill="#ffab3d" style="transform-origin:156px 484px"/>${dial(300, 420, 34, 0)}${dial(384, 420, 34, -1.1)}${dial(342, 500, 26, -.5)}</svg><div class="box"><h2>Settings</h2><div class="sws"></div></div></section><div class="tm-end"></div>
        <div class="tm-s"><i class="rope"></i><i class="cw"></i><div class="car"><span>👷‍♀️</span><i class="l"></i><i class="r"></i></div></div></div></div></div>
    <div class="tm-in"><div class="pins">${PIN.map(([t, d, g], i) => `<figure><svg viewBox="0 0 200 122" aria-hidden="true">${g}</svg><figcaption><b>${i + 1}. ${t}</b>${d}</figcaption></figure>`).join('')}</div><div class="dsk"><span aria-hidden="true">👷‍♀️</span><div><p>Get a question wrong and somebody else picks your floor, and it swings faster too. If the needle goes into the red, the whole thing comes down.</p><button class="pb" data-p="tips">Teach me again in my next game</button></div></div></div>
    <div class="tm-say"><h2>Dolores</h2><p></p><em></em></div><button class="tm-any">Press any key</button><button class="tm-bk"></button><button class="tm-q">Quit</button></div>`);
  const root = document.getElementById('tm'), world = $('.tm-w'), zoom = $('.tm-z'), car = $('.car'), rope = $('.rope'), cw = $('.cw'), say = $('.tm-say'), bk = $('.tm-bk'), floors = {}, bgs = [['.tm-sky', .2, .05], ['.tm-star', .24, .05], ['.tm-far', .34, .22], ['.tm-near', .56, .42]].map(([q, y, x]) => [$(q), y, x]);
  root.querySelectorAll('.tm-f').forEach(f => { floors[f.dataset.f] = f; f.querySelector('svg').innerHTML = ROOM[f.dataset.f](); });
  let at = 'title', sec = 'main', sel = 'play', y = 0, v = 0, cam = {x: 0, y: 0}, geo = null, last = 0, shown = '', moving = false, on = true, raf = 0, back = 0, prime = false, trip = null, mode = 'battle';
  const ding = () => { if (!opt.snd()) return; try { const a = ding.a = ding.a || new AudioContext(), t = a.currentTime; [[880, 0], [698, .16]].forEach(([f, d]) => { const o = a.createOscillator(), g = a.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(.05, t + d + .01); g.gain.exponentialRampToValueAtTime(.0005, t + d + .7); o.connect(g).connect(a.destination); o.start(t + d); o.stop(t + d + .75); }); } catch(e){} };
  // sizes are read once (and again when the window changes), never while things move
  function measure(){
    const s = $('.tm-s'), H = s.offsetHeight, c = car.offsetHeight, vh = innerHeight, W = innerWidth, stop = {}; for (const k in floors) stop[k] = floors[k].offsetTop + floors[k].offsetHeight - c - vh * .008; const bo = $('.boil'); stop.boil = bo.offsetTop + bo.offsetHeight - c - vh * .008;
    const gr = floors.towers.offsetTop + floors.towers.offsetHeight; $('.tm-earth').style.top = gr + 'px'; $('.tm-road').style.top = gr - vh * .008 + 'px'; $('.tm-st').style.top = gr - vh + 'px';
    geo = {H, c, stop, vh, W, say: say.offsetHeight, view: {main: {x: 0, y: $('.tm-sign').offsetTop - vh * .07}, modes: {x: 0, y: 0}, set: {x: 0, y: bo.offsetTop - vh * .09}, city: {x: W, y: gr - vh * .84}}}; geo.view.how = geo.view.main;
  }
  const home = k => k === 'set' ? geo.stop.boil : k === 'city' ? geo.stop.towers : geo.stop[sel];
  function put(){
    world.style.transform = `translate3d(${-cam.x}px,${-cam.y}px,0)`; car.style.transform = `translate3d(0,${y}px,0)`; rope.style.transform = `scaleY(${Math.max(0, y) / geo.H})`; cw.style.transform = `translate3d(0,${geo.H - geo.c - y}px,0)`;
    const up = geo.view.main.y - cam.y; for (const [e, ky, kx] of bgs) e.style.transform = `translate3d(${-cam.x * kx}px,${up * ky}px,0)`;
    say.style.transform = `translate3d(0,${Math.max(16, Math.min(geo.vh - geo.say - 16, y - cam.y + geo.c / 2 - geo.say / 2))}px,0)`;
  }
  const doors = go => { if (go !== moving){ moving = go; car.classList.toggle('open', !go); if (!go && at !== 'title') ding(); } };
  /* Every frame. On a trip the camera and the elevator share one long ease, so she stays in view while the floors go by.
     The rest of the time the elevator pulls toward whichever floor you're pointing at, and can change its mind halfway */
  function tick(now){
    if (!on) return; const dt = Math.min(.034, (now - (last || now)) / 1000); last = now;
    if (trip){
      trip.t = Math.min(1, trip.t + dt / trip.d); const k = trip.t, e = k * k * k * (k * (k * 6 - 15) + 10); cam.x = trip.x0 + (trip.x1 - trip.x0) * e; cam.y = trip.y0 + (trip.y1 - trip.y0) * e; y = trip.c0 + (trip.c1 - trip.c0) * e;
      if (trip.ride) doors(k > .02 && k < .93); if (k >= 1){ const f = trip.done; trip = null; v = 0; f(); }
    } else { const to = home(sec); if (calm()){ y = to; v = 0; } else for (let i = 0; i < 4; i++){ v += ((to - y) * 95 - v * 18.6) * dt / 4; y += v * dt / 4; } const d = Math.abs(to - y); doors(moving ? d > 5 || Math.abs(v) > 70 : d > 8); }
    put(); raf = requestAnimationFrame(tick);
  }
  const run = () => { cancelAnimationFrame(raf); on = true; last = 0; raf = requestAnimationFrame(tick); }, set = a => { at = a; root.dataset.at = a; };
  const travel = (to, d, ride) => new Promise(done => { const g = geo.view[to]; if (calm()){ cam = {...g}; y = home(to); return done(); } trip = {t: 0, d, x0: cam.x, x1: g.x, y0: cam.y, y1: g.y, c0: y, c1: home(to), ride, done}; });
  function words(){ if (shown === sel) return; shown = sel; const f = F[sel], p = $('.tm-say p'); p.textContent = f[3]; $('.tm-say em').textContent = f[4] ? f[4](opt.save()) : ''; geo.say = say.offsetHeight; if (!calm()) p.animate([{opacity: 0, transform: 'translateY(6px)'}, {opacity: 1, transform: 'none'}], {duration: 240, easing: 'ease-out'}); }
  const light = k => { for (const n in floors) floors[n].classList.toggle('on', n === k); };
  function pick(k, focus){ if (at !== 'menu' || !SEC[sec] || !SEC[sec].includes(k)) return; if (k !== sel || !floors[k].classList.contains('on')){ sel = k; if (sec === 'modes') mode = k; light(k); words(); opt.noise(.12, 300, .12); } if (focus) floors[k].focus({preventScroll: true}); }
  // what can be reached with the keyboard is only what's on screen
  function reach(){ for (const n in floors) floors[n].tabIndex = at === 'menu' && SEC[sec] && SEC[sec].includes(n) ? 0 : -1; $('.box').inert = sec !== 'set'; $('.tm-in').inert = sec !== 'how'; bk.textContent = BACK[sec] || ''; root.dataset.sec = sec; }
  function wake(){ if (at !== 'title') return; opt.noise(.25, 200, .3); root.classList.add('first'); set('menu'); reach(); light(''); pick(sel, true); setTimeout(() => root.classList.remove('first'), 1300); }
  // the elevator gets to that floor before anything else happens
  async function arrive(k){ for (let n = 0; n < 70 && (moving || Math.abs(geo.stop[k] - y) > 8); n++) await new Promise(r => setTimeout(r, 16)); }
  const aim = k => { const f = floors[k].getBoundingClientRect(); zoom.style.transformOrigin = `${f.left + f.width * .62}px ${f.top + f.height / 2}px`; };
  async function enter(k){
    if (at !== 'menu') return; pick(k, true); set('go'); if (k === 'play') return goTo('modes'); if (k === 'set') return goTo('set'); await arrive(k); if (k === 'towers') return goTo('city');
    aim(k);
    if (k === 'how'){ await wait(120); sec = 'how'; root.classList.add('room'); reach(); await wait(520); set('menu'); bk.focus({preventScroll: true}); return; }
    prime = true; opt.start(k); await frames(4); prime = false; await wait(200); await frames(1);   // the game's slow first frame is drawn while the doors open, before anything big moves
    root.classList.add('in'); await wait(330); on = false; root.classList.add('out'); await wait(480); root.hidden = true; root.classList.remove('in');
  }
  // from one part of the building to another
  async function goTo(to){
    const from = sec; set('go'); if (to === 'modes'){ sel = mode; light(''); } if (to === 'main') sel = {modes: 'play', set: 'set', city: 'towers'}[from]; if (to === 'city') street();
    const ride = to !== 'city' && from !== 'city'; if (ride) opt.noise(1.5, 110, .35); else opt.noise(.5, 500, .12); if (to === 'set') light('');
    root.dataset.sec = to; await travel(to, to === 'city' || from === 'city' ? 1.25 : to === 'main' ? 1.35 : 1.75, ride); sec = to; set('menu'); reach(); $('.boil').classList.toggle('on', to === 'set');
    if (SEC[to]){ shown = ''; light(''); pick(sel, true); } else bk.focus({preventScroll: true});
  }
  async function leave(){
    if (at !== 'menu' || sec === 'main') return; if (sec !== 'how') return goTo('main'); set('go'); root.classList.remove('room'); sec = 'main'; sel = 'how'; await wait(560); set('menu'); reach(); floors.how.focus({preventScroll: true});
  }
  // every tower you've finished, standing along the street with the newest nearest the door
  function street(){
    const s = opt.save(), L = s.city.filter(c => c.c).slice().reverse(), n = Math.max(L.length, 5), gap = Math.min(24, (geo.W / geo.vh * 100 - 52) / n), w = Math.min(15, gap * .74), h = Math.min(3, 60 / Math.max(1, ...L.map(c => c.c.length)));   // all to the same scale
    $('.rows').innerHTML = `<div class="bill"><h2>Your towers</h2><div class="rec"><div><b>${s.climb || '–'}</b>tallest climb</div><div><b>${s.wins}</b>battles won</div><div><b>${s.sky}</b>skylines won</div></div>${L.length ? '' : '<p>Nothing here yet. The first one you finish goes right on this street.</p>'}</div>` + Array.from({length: n}, (_, i) => { const c = L[i], x = 47 + i * gap; if (!c) return `<div class="lot" style="left:${x}vh;width:${w}vh"></div>`; const H = c.c.length * h + 9; return `<figure style="left:${x}vh;width:${w}vh;--d:${i}"><svg viewBox="0 0 ${w * 10} ${H * 10}" style="height:${H}vh" aria-hidden="true"><g transform="scale(10)">${c.c.map((k, j) => `<rect x="${w * .06 + (j % 2 ? .35 : 0)}" y="${H - (j + 1) * h}" width="${w * .85}" height="${h - .12}" fill="${COL[k]}"/><rect x="${w * .16}" y="${H - (j + .78) * h}" width="${w * .13}" height="${h * .5}" fill="${(i + j) % 3 ? '#ffe3a0' : '#2b2747'}"/><rect x="${w * .7}" y="${H - (j + .78) * h}" width="${w * .13}" height="${h * .5}" fill="${(i * 2 + j) % 3 ? '#ffe3a0' : '#2b2747'}"/>`).join('')}<path d="M0 ${9}L${w * .22} 5H${w * .78}L${w} 9Z" fill="#a93227"/><path d="M${w / 2} 5V.8" stroke="#1d1a30" stroke-width=".3"/><path d="M${w / 2} .8L${w / 2 + 3} 1.9L${w / 2} 3Z" fill="#ffd36b"/></g></svg><figcaption>${c.c.length}</figcaption></figure>`; }).join('');
  }
  function settings(){ $('.sws').innerHTML = sw('snd', 'Sound', opt.snd()) + sw('calm', 'Less motion', opt.calm()); }
  root.addEventListener('click', e => {
    if (at === 'title') return performance.now() - back > 250 && wake(); if (e.target.closest('.tm-bk')) return leave();
    if (e.target.closest('.tm-q')){ if (at !== 'menu') return; back = performance.now(); light(''); shown = ''; sel = 'play'; set('title'); reach(); $('.tm-any').focus({preventScroll: true}); return; }
    const b = e.target.closest('[data-p]'); if (b){ const k = b.dataset.p; if (k === 'snd'){ opt.setSnd(); b.setAttribute('aria-checked', opt.snd()); opt.noise(.1, 900, .3); } if (k === 'calm'){ opt.setCalm(); b.setAttribute('aria-checked', calm()); root.classList.toggle('calm', calm()); opt.noise(.1, 900, .3); } if (k === 'tips'){ opt.tips(); b.textContent = 'I’ll go over it in your next game'; b.disabled = true; } return; }
    const f = e.target.closest('.tm-f'); if (f && SEC[sec] && SEC[sec].includes(f.dataset.f)) enter(f.dataset.f); });
  $('.tm-b').addEventListener('pointermove', e => { const f = e.target.closest('.tm-f'); if (f && f.dataset.f !== sel) pick(f.dataset.f, true); });
  $('.tm-b').addEventListener('focusin', e => { const f = e.target.closest('.tm-f'); if (f) pick(f.dataset.f); });
  document.addEventListener('keydown', e => {
    if (root.hidden || e.ctrlKey || e.altKey || e.metaKey) return; if (at === 'title'){ if (e.repeat || ['Tab', 'Shift', 'Escape'].includes(e.key)) return; e.preventDefault(); return wake(); }
    if (at !== 'menu'){ if (e.key !== 'Tab') e.preventDefault(); return; } if (e.key === 'Escape' || e.key === 'Backspace') return leave(); const d = {ArrowUp: -1, ArrowDown: 1, w: -1, s: 1}[e.key], L = SEC[sec]; if (d && L){ e.preventDefault(); pick(L[Math.max(0, Math.min(L.length - 1, L.indexOf(sel) + d))], true); } });
  const snap = () => { measure(); trip = null; cam = {...geo.view[sec]}; y = home(sec); v = 0; put(); };
  addEventListener('resize', () => { if (root.hidden) return; const t = trip; if (sec === 'city') street(); snap(); if (t) t.done(); if (sec === 'how') aim('how'); });
  root.classList.toggle('calm', calm()); settings(); reach(); snap(); run(); if (document.fonts) document.fonts.ready.then(() => { if (!trip) snap(); });
  return {
    covers: () => !prime && !root.hidden && !root.classList.contains('out'),
    show(){   // back from a game: the top of the building fades in, on the game you just played
      root.classList.add('lit'); root.hidden = false; root.classList.add('out'); settings(); sec = 'modes'; sel = mode; set('menu'); reach(); snap(); run(); shown = ''; words(); light(sel); root.offsetWidth; requestAnimationFrame(() => { root.classList.remove('out'); floors[sel].focus({preventScroll: true}); });
    }};
}
