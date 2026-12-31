/* ---------- Tower: the main menu ----------
   A tall building at dusk with the game's name on the roof. Every option is a floor you can see into, and Dolores rides the
   elevator to whichever one you point at. Plain blocks until the art's in. Its styles are in tools/tower-test/index.html.
   To keep it smooth, only transforms and opacity ever move, and the game behind it doesn't draw while it's covered.
   opt: {save(), start(mode), snd(), setSnd(), tips(), noise, esc, COL} */
function towerMenu(opt){
  const $ = (s, r = root) => r.querySelector(s), calm = matchMedia('(prefers-reduced-motion:reduce)').matches, wait = ms => new Promise(r => setTimeout(r, calm ? Math.min(ms, 60) : ms)), COL = opt.COL;
  const man = (x, y, c, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-9 0V-20Q-9 -28 0 -28Q9 -28 9 -20V0Z" fill="${c}"/><circle cy="-35" r="7.5" fill="#e8b48a"/><path d="M-10 -36Q-9 -46 0 -46Q9 -46 10 -36Z" fill="#f2c230"/></g>`;
  const pile = (x, y, w, h, cs, roof) => cs.map((c, i) => `<rect x="${x - w / 2 + (i % 2 ? 1.5 : -1)}" y="${y - (i + 1) * h}" width="${w}" height="${h - .6}" fill="${COL[c] || c}"/>`).join('') + (roof ? `<path d="M${x - w / 2 - 2} ${y - cs.length * h}L${x} ${y - cs.length * h - 7}L${x + w / 2 + 2} ${y - cs.length * h}Z" fill="#a93227"/>` : '');
  const dial = (x, y, r, d) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#f7efd9" stroke="#8a5a2a" stroke-width="3"/><g class="mv need" style="transform-origin:${x}px ${y}px;animation-delay:${d}s"><path d="M${x} ${y + 2}V${y - r + 4}" stroke="#b3372b" stroke-width="2.5" stroke-linecap="round"/></g>`;
  // the rooms, each drawn in a 300 by 100 box standing on its floor
  const ROOM = {
    climb: () => `<path d="M20 100V14M150 100V14M280 100V14M20 18H280" stroke="#a8553a" stroke-width="7" fill="none"/>${pile(70, 100, 46, 15, ['Work', 'Food', 'Nature'])}<path d="M225 100V4M178 8H292" stroke="#e0a02c" stroke-width="6"/><g class="mv swing" style="transform-origin:196px 8px"><path d="M196 8V40M178 48L196 38L214 48" stroke="#2a3540" stroke-width="2" fill="none"/><rect x="174" y="48" width="44" height="20" fill="${COL.Fun}"/><rect x="179" y="53" width="7" height="9" fill="#ffe9b0"/><rect x="206" y="53" width="7" height="9" fill="#ffe9b0"/></g>`,
    sky: () => `<rect x="10" y="10" width="280" height="72" fill="#27375f"/>${[[34, 5], [68, 3], [104, 6], [140, 4], [176, 7], [212, 3], [246, 5]].map(([x, n], i) => pile(x, 82, 20, 8, Array(n).fill(['#4c5f92', '#5a6da3', '#43558a'][i % 3])) + `<g class="mv blink" style="animation-delay:${-i * .7}s">${Array.from({length: n}, (_, k) => `<rect x="${x - 5 + (k % 2) * 6}" y="${84 - (k + 1) * 8}" width="4" height="4" fill="#ffdf8a"/>`).join('')}</g>`).join('')}<path d="M10 10H290V82H10ZM103 10V82M196 10V82" stroke="#c9b48c" stroke-width="5" fill="none"/><g class="mv scope" style="transform-origin:262px 62px"><path d="M228 48L276 68" stroke="#d99a26" stroke-width="10" stroke-linecap="round"/><path d="M222 45L232 49" stroke="#8a5a2a" stroke-width="14"/></g><path d="M262 64L250 100M262 64L274 100" stroke="#5b4630" stroke-width="4"/>`,
    battle: () => `<path d="M98 78H202V84H98ZM108 84V100M192 84V100" fill="#8a5a2a" stroke="#8a5a2a" stroke-width="5"/><g class="mv wob" style="transform-origin:150px 78px">${pile(150, 78, 34, 11, ['Work', 'Food', 'Homes', 'Odd', 'Nature', 'Fun'])}</g><g class="mv bobA">${man(62, 100, '#2f7fa3', 1.35)}</g><g class="mv bobB">${man(238, 100, '#a13a2e', 1.35)}</g>`,
    towers: () => { const L = opt.save().city.filter(c => c.c).slice(-7); return `<path d="M8 88H292V94H8Z" fill="#8a5a2a"/>${Array.from({length: 7}, (_, i) => { const x = 30 + i * 40, c = L[i]; if (!c) return `<rect x="${x - 12}" y="84" width="24" height="4" fill="#c9b48c"/>`; const h = Math.min(6, 66 / c.c.length); return `<rect x="${x - 14}" y="84" width="28" height="4" fill="#e0c98f"/>` + pile(x, 84, 17, h, c.c, 1); }).join('')}`; },
    how: () => `<rect x="20" y="14" width="96" height="58" fill="#2b5f9e" stroke="#e9dfc6" stroke-width="4"/><path d="M52 64V30H84V64M52 42H84M52 53H84M60 30L68 22L76 30" stroke="#cfe2f7" stroke-width="2" fill="none"/><path d="M150 74H284V81H150ZM160 81V100M274 81V100" fill="#8a5a2a" stroke="#8a5a2a" stroke-width="5"/><path d="M176 74V52L194 40" stroke="#2f6b4f" stroke-width="4" fill="none"/><path d="M186 34L208 44L196 54Z" fill="#2f6b4f"/><path class="mv glow" d="M190 48L176 74H232L205 46Z" fill="#ffe08a88"/><path d="M226 74Q226 62 238 62H262V74Z" fill="#f2c230"/>`,
    set: () => `<rect x="24" y="16" width="86" height="84" rx="16" fill="#a8553a"/><path d="M24 40H110M24 76H110" stroke="#7d3b27" stroke-width="4"/><rect x="50" y="62" width="34" height="24" rx="5" fill="#33241c"/><path class="mv fire" d="M55 84Q58 70 63 78Q66 62 71 76Q76 68 79 84Z" fill="#ffab3d" style="transform-origin:67px 85px"/><path d="M110 28H290M136 28V100M290 28V100" stroke="#8d9aa3" stroke-width="8" fill="none"/>${dial(176, 60, 19, 0)}${dial(222, 60, 19, -1.1)}${dial(264, 60, 14, -.5)}`,
    quit: () => `<rect x="86" y="12" width="128" height="88" fill="#1c2a44"/><rect x="104" y="58" width="26" height="42" fill="#33486f"/><rect x="172" y="44" width="22" height="56" fill="#2b3e63"/><path d="M150 100V40" stroke="#0e1626" stroke-width="4"/><circle class="mv glow" cx="150" cy="38" r="9" fill="#ffe08a"/><g class="door dl"><rect x="86" y="12" width="64" height="88" fill="#7c4a2b"/><rect x="96" y="22" width="44" height="46" fill="#e8c98455"/><circle cx="142" cy="62" r="3" fill="#ffd36b"/></g><g class="door dr"><rect x="150" y="12" width="64" height="88" fill="#7c4a2b"/><rect x="160" y="22" width="44" height="46" fill="#e8c98455"/><circle cx="158" cy="62" r="3" fill="#ffd36b"/></g><path d="M80 10H220V100" stroke="#d9c7a0" stroke-width="7" fill="none"/><path d="M80 100V10" stroke="#d9c7a0" stroke-width="7"/><path d="M252 100V62M252 62Q236 54 240 40M252 66Q268 56 264 42M252 62V36" stroke="#3f7f4f" stroke-width="6" stroke-linecap="round" fill="none"/><rect x="240" y="80" width="24" height="20" fill="#b3563c"/>`};
  const F = [
    ['climb', 'Climb', 15, '#0000', () => 'Just you and the crane. Go as high as you dare, then get the roof on before it comes down.', s => s.climb ? `Your tallest: ${s.climb} stories` : ''],
    ['sky', 'Skyline', 13.5, '#46568a', () => 'Eight of you, one tower each. The tallest one wins, but it doesn’t count without a roof.', s => s.sky ? `${s.sky} won` : ''],
    ['battle', 'Battle', 13.5, '#b9684f', () => 'Two of you, one tower. Use up your floors before they do, and don’t be the one who knocks it over.', s => s.wins ? `${s.wins} won` : ''],
    ['towers', 'Your towers', 10.5, '#5d7f70', s => s.city.some(c => c.c) ? 'I keep a model of every tower you finish. Come and have a look.' : 'Nothing on the shelf yet. Finish a tower and I’ll put a model of it in here.', () => ''],
    ['how', 'How to play', 10.5, '#c09a56', () => 'This is my office. Come in and I’ll go over how it all works.', () => ''],
    ['set', 'Settings', 9.5, '#6b5a50', () => 'Boiler room. You can turn the sound on and off down here.', () => ''],
    ['quit', 'Quit', 10, '#8a93a0', () => 'Heading home? See you tomorrow, then.', () => '']];
  document.body.insertAdjacentHTML('beforeend', `<div id="tm" data-at="title"><div class="tm-bg"><i class="far"></i><i class="near"></i></div><i class="tm-cl a"></i><i class="tm-cl b"></i>
    <div class="tm-w"><div class="tm-b"><h1 class="tm-sign" aria-label="Tower">${[...'TOWER'].map((c, i) => `<span style="--i:${i}" aria-hidden="true">${c}</span>`).join('')}</h1>
      <nav aria-label="Main menu">${F.map(([k, n, h, c], i) => `<button class="tm-f ${k}" data-f="${i}" style="--h:${h};--c:${c};--l:${F.length - i}"><svg viewBox="0 0 300 100" preserveAspectRatio="xMidYMax meet" aria-hidden="true"></svg><b>${n}</b><i class="dk"></i></button>`).join('')}</nav>
      <div class="tm-s"><i class="rope"></i><i class="cw"></i><div class="car"><span>👷‍♀️</span><i class="l"></i><i class="r"></i></div></div></div><i class="tm-g"></i></div>
    <div class="tm-say"><h2>Dolores</h2><p></p><em></em></div><button class="tm-any">Press any key</button><div class="tm-p" role="dialog" aria-modal="true"></div></div>`);
  const root = document.getElementById('tm'), world = $('.tm-w'), car = $('.car'), rope = $('.rope'), cw = $('.cw'), say = $('.tm-say'), bg = $('.tm-bg'), page = $('.tm-p'), fl = [...root.querySelectorAll('.tm-f')];
  let at = 'title', sel = 2, y = 0, v = 0, geo = null, last = 0, shown = -1, moving = false, on = true, raf = 0, back = 0, prime = false;
  const ding = () => { if (!opt.snd()) return; try { const a = ding.a = ding.a || new AudioContext(), t = a.currentTime; [[880, 0], [698, .16]].forEach(([f, d]) => { const o = a.createOscillator(), g = a.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(.05, t + d + .01); g.gain.exponentialRampToValueAtTime(.0005, t + d + .7); o.connect(g).connect(a.destination); o.start(t + d); o.stop(t + d + .75); }); } catch(e){} };
  // sizes are read once (and again when the window changes), never while things move
  function measure(){ const s = $('.tm-s'), H = s.offsetHeight, c = car.offsetHeight, st = s.offsetTop + $('.tm-b').offsetTop; geo = {H, c, top: st, stop: fl.map(f => f.offsetTop + f.offsetHeight + f.parentNode.offsetTop - s.offsetTop - c), say: say.offsetHeight, vh: innerHeight}; }
  function put(){
    car.style.transform = `translate3d(0,${y}px,0)`; rope.style.transform = `scaleY(${Math.max(0, y) / geo.H})`; cw.style.transform = `translate3d(0,${geo.H - geo.c - y}px,0)`;
    say.style.transform = `translate3d(0,${Math.max(16, Math.min(geo.vh - geo.say - 16, geo.top + y + geo.c / 2 - geo.say / 2))}px,0)`; bg.style.transform = `translate3d(0,${(1 - y / geo.H) * 16}px,0)`;
  }
  // the elevator: pulls toward the floor it's wanted on, eases in and out, and can change its mind halfway
  function tick(now){
    if (!on) return; const dt = Math.min(.034, (now - (last || now)) / 1000), to = at === 'title' ? geo.stop[6] : geo.stop[sel]; last = now;
    if (calm){ y = to; v = 0; } else for (let i = 0; i < 4; i++){ v += ((to - y) * 95 - v * 18.6) * dt / 4; y += v * dt / 4; }
    const d = Math.abs(to - y), go = moving ? d > 5 || Math.abs(v) > 70 : d > 8; if (go !== moving){ moving = go; car.classList.toggle('open', !go); if (!go && at !== 'title') ding(); }   // the doors start opening as it eases in
    put(); raf = requestAnimationFrame(tick);
  }
  const run = () => { cancelAnimationFrame(raf); on = true; last = 0; raf = requestAnimationFrame(tick); };
  function words(){ if (shown === sel) return; shown = sel; const f = F[sel], s = opt.save(), p = $('.tm-say p'), e = $('.tm-say em'); p.textContent = f[4](s); e.textContent = f[5](s); geo.say = say.offsetHeight; if (!calm) p.animate([{opacity: 0, transform: 'translateY(6px)'}, {opacity: 1, transform: 'none'}], {duration: 240, easing: 'ease-out'}); }
  function pick(i, focus){ if (at !== 'menu') return; if (i !== sel || !fl[i].classList.contains('on')){ sel = i; fl.forEach((f, k) => f.classList.toggle('on', k === i)); words(); opt.noise(.12, 300, .12); } if (focus) fl[i].focus({preventScroll: true}); }
  function draw(){ F.forEach((f, i) => { fl[i].querySelector('svg').innerHTML = ROOM[f[0]](); }); shown = -1; }
  const set = a => { at = a; root.dataset.at = a; };
  async function wake(){ if (at !== 'title') return; opt.noise(.25, 200, .3); root.classList.add('first'); set('menu'); fl.forEach(f => f.classList.remove('on')); pick(sel, true); setTimeout(() => root.classList.remove('first'), 1300); }
  // into a floor: wait for the elevator, open up, and move the camera into the room
  async function enter(i){
    if (at !== 'menu') return; pick(i, true); const k = F[i][0]; if (['towers', 'how', 'set'].includes(k)) return open(k);
    set('go'); for (let n = 0; n < 70 && (moving || Math.abs(geo.stop[i] - y) > 8); n++) await new Promise(r => setTimeout(r, 16));
    if (k === 'quit'){ await wait(500); sel = 2; fl.forEach(f => f.classList.remove('on')); back = performance.now(); set('title'); $('.tm-any').focus({preventScroll: true}); return; }
    const f = fl[i].getBoundingClientRect(), frames = n => new Promise(r => { const k = () => n-- ? requestAnimationFrame(k) : r(); k(); }); world.style.transformOrigin = `${f.left + f.width * .62}px ${f.top + f.height / 2}px`; prime = true; opt.start(k); await frames(4); prime = false; await wait(200); await frames(1);   // the game's slow first frame is drawn while the doors open, before anything big moves
    root.classList.add('in'); await wait(330); on = false; root.classList.add('out'); await wait(480); root.hidden = true; root.classList.remove('in');
  }
  // Your towers, How to play and Settings slide in from the side, and the building makes room
  const PAGE = {
    towers: () => { const s = opt.save(), L = s.city.filter(c => c.c).slice().reverse(); return `<h2>Your towers</h2><div class="rec"><div><b>${s.climb || '–'}</b>tallest climb</div><div><b>${s.wins}</b>battles won</div><div><b>${s.sky}</b>skylines won</div></div>${L.length ? `<div class="shelf">${L.map(c => { const h = Math.min(9, 150 / c.c.length); return `<figure><svg viewBox="0 0 50 172" aria-hidden="true">${pile(25, 172, 32, h, c.c, 1)}</svg><figcaption>${c.c.length}</figcaption></figure>`; }).join('')}</div><p>The number’s how many stories it had.</p>` : '<p>Finish a tower and a model of it goes on the shelf.</p>'}`; },
    how: () => `<h2>How to play</h2><ol><li><b>Answer the question.</b> Take as long as you need.</li><li><b>Pick a floor.</b> The number’s how heavy it is. Heavy floors are bigger, and they pull the tower harder.</li><li><b>Click to drop it</b> as it swings. If the tower’s leaning left, land it to the right to pull it back.</li></ol><p>If the needle at the bottom goes into the red, the tower comes down.</p><p>Get a question wrong and somebody else picks your floor, and it swings faster too.</p><button class="pb" data-p="tips">Have Dolores teach me again</button>`,
    set: () => `<h2>Settings</h2><button class="lev" role="switch" aria-checked="${opt.snd()}" data-p="snd"><span>Sound</span><i></i></button>`};
  function open(k){ opt.noise(.18, 240, .2); page.innerHTML = PAGE[k]() + '<button class="pb bk" data-p="back">Back</button>'; page.scrollTop = 0; page.setAttribute('aria-label', F[sel][1]); set('page'); page.querySelector('.bk').focus({preventScroll: true}); }
  function close(){ if (at !== 'page') return; set('menu'); fl[sel].focus({preventScroll: true}); }
  page.onclick = e => { const b = e.target.closest('[data-p]'); if (!b) return; const k = b.dataset.p; if (k === 'back') close(); if (k === 'snd'){ opt.setSnd(); b.setAttribute('aria-checked', opt.snd()); opt.noise(.1, 900, .3); } if (k === 'tips'){ opt.tips(); b.textContent = 'She’ll go over it in your next game'; b.disabled = true; } };
  $('nav').addEventListener('pointermove', e => { const f = e.target.closest('.tm-f'); if (f && +f.dataset.f !== sel) pick(+f.dataset.f, true); });
  $('nav').addEventListener('focusin', e => { const f = e.target.closest('.tm-f'); if (f) pick(+f.dataset.f); });
  root.addEventListener('click', e => { if (at === 'title') return performance.now() - back > 250 && wake(); const f = e.target.closest('.tm-f'); if (f) enter(+f.dataset.f); else if (at === 'page' && !e.target.closest('.tm-p')) close(); });
  document.addEventListener('keydown', e => {
    if (root.hidden || e.ctrlKey || e.altKey || e.metaKey) return; if (at === 'title'){ if (e.repeat || ['Tab', 'Shift', 'Escape'].includes(e.key)) return; e.preventDefault(); return wake(); }
    if (at === 'page' && e.key === 'Escape') return close(); if (at !== 'menu') return; const d = {ArrowUp: -1, ArrowDown: 1, w: -1, s: 1}[e.key]; if (d){ e.preventDefault(); pick(Math.max(0, Math.min(F.length - 1, sel + d)), true); } });
  addEventListener('resize', () => { if (!root.hidden) measure(); });
  draw(); measure(); y = geo.stop[6]; run(); if (document.fonts) document.fonts.ready.then(() => measure());
  return {
    covers: () => !prime && !root.hidden && !root.classList.contains('out'),
    show(){   // back from a game: the building fades in with the lights already on
      draw(); root.classList.add('lit'); root.hidden = false; root.classList.add('out'); set('menu'); measure(); y = geo.stop[sel]; v = 0; run(); words(); fl.forEach((f, k) => f.classList.toggle('on', k === sel)); root.offsetWidth; requestAnimationFrame(() => { root.classList.remove('out'); fl[sel].focus({preventScroll: true}); });
    }};
}
