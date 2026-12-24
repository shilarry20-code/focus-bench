/* ---------- Title screens, main menus and the pause menu ----------
   The games being reworked open like a real game: a title over a scene from their world ("press any key"), then a main
   menu, and Esc pauses instead of closing the game. This file holds what they share; each game draws its own scene and
   its own menu pieces (GM_TITLE below). The setup scenes (GM_MENU, js/gmmenus.js) are what "new game" opens.
   A game's title:
     scene(g)      the moving scene behind everything
     logo          the game's name as drawn on the title
     items(g)      the main menu: [{k, t, s, s2, ic}] (k: continue, new, load, records, how, set, quit)
     item(x)       draws one menu item (a <button data-gt="k"> with whatever shape the game uses)
     saved(g)      the guide's saved game in a line, or null; others(g): the same for the other guides [{gid, t, s}]
     wipe(g)       forget the saved game (only runs when the new game really starts, not when "new" is picked)
     fresh(g)      what to ask before a new game replaces a saved one; records(g), how(g): those pages
     page(t, h)    the frame those pages are shown in
     pause         {t, s, risk(): a warning when something in progress would be lost}
     act(k, g)     menu items only this game has; at(b): called when a menu item is picked out
     word          its words for the pause menu; fx: its sounds (move, pick, open, back) */
const GM_TITLE = {};
const GT = {still: (() => { try { return !!store.get('fb.gstill', 0); } catch(e){ return false; } })(), busy: false};
// "less motion" in the settings: the games ask the browser about reduced motion, so while one is open they're told yes
{ const mm = window.matchMedia.bind(window); window.matchMedia = q => GT.still && GMR && /prefers-reduced-motion:\s*reduce/.test(q) ? {matches: true, media: q, addEventListener(){}, removeEventListener(){}, addListener(){}, removeListener(){}} : mm(q); }

const gtNow = () => GMR && GM_TITLE[GMR.id];
const gtFx = k => { const T = gtNow(); try { if (T && T.fx && T.fx[k]) T.fx[k](); } catch(e){} };
// a dip to dark between screens; fn swaps them while it's dark
function gtFade(fn){
  if (GT.busy) return; GT.busy = true;
  const f = document.createElement('div'); f.className = 'gt-fade'; document.body.appendChild(f);
  const ms = GT.still ? 60 : 340; f.style.transitionDuration = ms + 'ms'; f.offsetWidth; f.classList.add('on');
  setTimeout(() => { try { fn(); } finally { GT.busy = false; f.classList.remove('on'); setTimeout(() => f.remove(), ms + 60); } }, ms + 30);
}
// what the page around the game shows: nothing on the title, the menu button while playing
function gtChrome(){
  const T = gtNow(), at = GMR && GMR.at; document.body.classList.toggle('gt-title', !!(T && at === 'title')); document.body.classList.toggle('gt-kingbar', !!(T && at === 'play' && GMR.id === 'kingdom'));
  const st = $('#gmStage'); if (st) st.classList.toggle('gt-still', GT.still);
  let b = $('#gmMenuB'); if (!(T && at === 'play')){ if (b) b.remove(); return; }
  if (!b) document.body.insertAdjacentHTML('beforeend', '<button class="gm-calcbtn gm-menub" id="gmMenuB" title="Menu (Esc)" aria-label="Menu"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M5 7h14M5 12h14M5 17h14"/></svg></button>');
}
function gtClean(){ const p = $('#gtPause'); if (p) p.remove(); const b = $('#gmMenuB'); if (b) b.remove(); document.body.classList.remove('gt-title', 'gt-kingbar'); if (document.fullscreenElement && GT.full){ GT.full = 0; document.exitFullscreen().catch(() => {}); } }

/* ---- the title and the main menu ---- */
function gmTitle(g, id, st, menu){
  const T = GM_TITLE[id]; GMR.at = 'title'; GMR.fresh = false;
  st.innerHTML = `<div class="gt gt-${id}" data-at="${menu ? 'menu' : 'press'}">${T.scene(g)}<div class="gt-logo">${T.logo}</div>
    <button class="gt-press" data-gt="press">${matchMedia('(pointer: coarse)').matches ? 'Tap to start' : 'Press any key'}</button><nav class="gt-menu" aria-label="Main menu"></nav><div class="gt-page" hidden></div></div>`;
  gtChrome();
  if (GM_MUSIC[id] && GM_MUSIC[id].title && typeof GMUS === 'object'){ GMR.mood = () => 'title'; if (GMUS.playing() !== 'title') GMUS.start(id); }
  if (menu) gtMenu(); else st.querySelector('.gt-press').focus({preventScroll: true});
}
const gtRoot = () => document.querySelector('#gmStage .gt');
function gtMenu(focus){
  const r = gtRoot(), T = gtNow(); if (!r) return; const g = guideById(GMR.gid), nav = r.querySelector('.gt-menu');
  r.dataset.at = 'menu'; r.querySelector('.gt-page').hidden = true; nav.inert = false;
  const its = T.items(g); nav.style.setProperty('--n', its.length);
  nav.innerHTML = its.map((x, i) => T.item(x, i)).join('');
  const b = nav.querySelector(focus ? `[data-gt="${focus}"]` : 'button') || nav.querySelector('button'); if (b) b.focus({preventScroll: true});
}
function gtPage(k, t, h, from){
  const T = gtNow(), r = gtRoot(); if (!r) return; const p = r.querySelector('.gt-page');
  r.dataset.at = 'page'; r.dataset.page = k; r.querySelector('.gt-menu').inert = true; p.hidden = false; p.dataset.from = from || k; p.innerHTML = T.page(t, h, k);
  const b = p.querySelector('[data-auto]') || p.querySelector('button, input'); if (b) b.focus({preventScroll: true});
}
function gtSettings(){
  const row = (k, n) => { const v = Math.round(GSFX.lv[k] * 100); return `<label class="gt-row"><span>${n}</span><input type="range" min="0" max="100" step="5" value="${v}" data-gtv="${k}" style="--v:${v}%"><b>${v}</b></label>`; };
  const sw = (k, n, on) => `<div class="gt-row"><span id="gtl-${k}">${n}</span><button class="gt-sw${on ? ' on' : ''}" role="switch" aria-checked="${on}" aria-labelledby="gtl-${k}" data-gt="sw-${k}">${on ? 'On' : 'Off'}</button></div>`;
  return `<div class="gt-set">${sw('snd', 'Sound', GSFX.on)}${row('all', 'Overall volume')}${row('mus', 'Music')}${row('fx', 'Sound effects')}${document.fullscreenEnabled ? sw('full', 'Full screen', !!document.fullscreenElement) : ''}${sw('still', 'Less motion', GT.still)}</div>`;
}
const gtHowTitle = T => (T.word && T.word.how) || 'How to play';

/* ---- the pause menu ---- */
function gtPause(){
  if (!gtNow() || GMR.at !== 'play' || $('#gtPause')) return;
  gsPanel(true); const T = gtNow(), w = T.word || {}, st = $('#gmStage'), risk = T.pause.risk && T.pause.risk();
  const d = document.createElement('div'); d.id = 'gtPause'; d.className = `gt-pause gt-p-${GMR.id}${GT.still ? ' gt-still' : ''}`; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', 'Paused');
  document.body.appendChild(d); st.inert = true; d._home = () => { d.innerHTML = T.page(T.pause.t, `${T.pause.s ? `<p class="gt-ps">${esc(T.pause.s)}</p>` : ''}<div class="gt-plist">
    ${[['resume', w.resume || 'Resume'], ['pset', 'Settings'], ['phow', gtHowTitle(T)], ['title', 'Quit to title'], ['leave', w.leave || 'Leave game']].map(([k, t]) => `<button class="gt-btn" data-gt="${k}">${esc(t)}</button>`).join('')}</div>${risk ? `<p class="gt-risk">${esc(risk)}</p>` : ''}`, 'pause'); d.dataset.at = 'home'; d.querySelector('[data-gt="resume"]').focus({preventScroll: true}); };
  d._home(); gtFx('open');
}
function gtResume(){ const p = $('#gtPause'); if (!p) return; p.remove(); const st = $('#gmStage'); if (st) st.inert = false; gtFx('back'); }

/* ---- what the buttons do ---- */
function gtBack(){
  const p = $('#gtPause'); if (p){ if (p.dataset.at === 'home') gtResume(); else { gtFx('back'); p._home(); } return; }
  const r = gtRoot(); if (r && r.dataset.at === 'page'){ gtFx('back'); gtMenu(r.querySelector('.gt-page').dataset.from); }
}
function gtAct(k, b){
  const T = gtNow(), id = GMR.id, g = guideById(GMR.gid), st = $('#gmStage'), p = $('#gtPause');
  if (GT.busy) return;
  if (k === 'press'){ gtFx('open'); gtMenu(); return; }
  if (k === 'back') return gtBack();
  if (k.startsWith('sw-')){ const s = k.slice(3);
    if (s === 'snd'){ GSFX.on = !GSFX.on; store.set('fb.gsfx', GSFX.on ? 1 : 0); gsButton(); GMUS.sync(); }
    if (s === 'still'){ GT.still = !GT.still; store.set('fb.gstill', GT.still ? 1 : 0); gtChrome(); if (p) p.classList.toggle('gt-still', GT.still); }
    if (s === 'full'){ if (document.fullscreenElement) document.exitFullscreen(); else { GT.full = 1; document.documentElement.requestFullscreen().catch(() => { GT.full = 0; }); } return; }
    const on = s === 'snd' ? GSFX.on : GT.still; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); b.textContent = on ? 'On' : 'Off'; gtFx('move'); return; }
  gtFx('pick');
  if (k === 'resume') return gtResume();
  if (k === 'pset' || k === 'phow'){ p.innerHTML = T.page(k === 'pset' ? 'Settings' : gtHowTitle(T), k === 'pset' ? gtSettings() : T.how(g), k === 'pset' ? 'set' : 'how'); p.dataset.at = 'sub'; const f = p.querySelector('[data-auto]') || p.querySelector('button'); if (f) f.focus({preventScroll: true}); return; }
  if (k === 'title') return gtFade(() => gmStart(g, id, false, true));
  if (k === 'leave' || k === 'quit') return gtFade(() => gmEnd());
  if (k === 'continue') return gtFade(() => gmPlay(g, id, st));
  if (k === 'new'){ if (T.saved(g)) return gtPage('new', (T.word && T.word.fresh) || 'New game', T.fresh(g)); return gtAct('new2'); }
  if (k === 'new2') return gtFade(() => { GMR.fresh = true; gmSetup(g, id, st); });
  if (k === 'load') return gtPage('load', (T.word && T.word.load) || 'Load game', `<div class="gt-saves">${T.others(g).map(o => `<button class="gt-btn gt-save" data-gt="loadone" data-gid="${esc(o.gid)}"><b>${esc(o.t)}</b><small>${esc(o.s)}</small></button>`).join('')}</div>`);
  if (k === 'loadone'){ const o = guideById(b.dataset.gid); if (o) gtFade(() => { GMR.gid = o.id; gmPlay(o, id, st); }); return; }
  if (k === 'records') return gtPage(k, (T.word && T.word.records) || 'Records', T.records(g));
  if (k === 'how') return gtPage(k, gtHowTitle(T), T.how(g));
  if (k === 'set') return gtPage(k, 'Settings', gtSettings());
  if (T.act) T.act(k, g);   // a menu item only this game has
}
document.addEventListener('click', e => {
  if (!gtNow()) return; if (e.clientX || e.clientY){ GT.x = e.clientX; GT.y = e.clientY; }
  if (e.target.closest('#gmMenuB')) return gtPause();
  const b = e.target.closest('.gt [data-gt], #gtPause [data-gt]'); if (b) return gtAct(b.dataset.gt, b);
  const r = gtRoot(); if (r && r.dataset.at === 'press' && r.contains(e.target)) gtAct('press');
});
document.addEventListener('input', e => { const k = e.target.dataset && e.target.dataset.gtv; if (!k) return;
  GSFX.lv[k] = +e.target.value / 100; e.target.style.setProperty('--v', e.target.value + '%'); e.target.nextElementSibling.textContent = e.target.value; store.set('fb.gvol', GSFX.lv); GMUS.level(); });
document.addEventListener('change', e => { const k = e.target.dataset && e.target.dataset.gtv; if (k && k !== 'mus') gtFx('move'); });
document.addEventListener('fullscreenchange', () => { const b = document.querySelector('[data-gt="sw-full"]'), on = !!document.fullscreenElement; if (b){ b.classList.toggle('on', on); b.setAttribute('aria-checked', on); b.textContent = on ? 'On' : 'Off'; } });
// pointing at an item picks it out, the same as the arrow keys do (only when the mouse really moves: a menu opening
// under a resting mouse keeps its own first pick)
document.addEventListener('pointermove', e => { if (!gtNow() || (GT.x === e.clientX && GT.y === e.clientY)) return; GT.x = e.clientX; GT.y = e.clientY; const b = e.target.closest && e.target.closest('.gt-menu button, #gtPause .gt-btn, .gt-page .gt-btn'); if (b && document.activeElement !== b) b.focus({preventScroll: true}); });
document.addEventListener('focusin', e => { if (gtNow() && !GT.busy && e.target.matches('.gt-menu button, #gtPause .gt-btn, .gt-page .gt-btn') && GT.last !== e.target){ GT.last = e.target; gtFx('move'); const T = gtNow(); if (T.at && e.target.closest('.gt-menu')) T.at(e.target); } });
// the keyboard: any key starts, arrows move, Enter picks, Esc goes back or pauses
window.addEventListener('keydown', e => {
  if (!gtNow() || e.defaultPrevented) return;
  if (e.target.closest && e.target.closest('.calc') || document.querySelector('.calc:not([hidden])')) return;
  if (typeof fsEl !== 'undefined' && !fsEl.hidden && fsEl.contains(document.activeElement)) return;
  const take = () => { e.preventDefault(); e.stopImmediatePropagation(); }, r = gtRoot(), p = $('#gtPause');
  if (GT.busy){ take(); return; }
  if (p) e.stopImmediatePropagation();   // keys pressed while paused never reach the game
  if (e.key === 'Escape'){
    // leaving full screen with Esc shouldn't also pause
    take(); if (p || (r && r.dataset.at === 'page')) gtBack(); else if (r && r.dataset.at === 'press') gtAct('press'); else if (r){ const q = r.querySelector('[data-gt="quit"]'); if (q) q.focus(); }
    else if (GMR.at === 'setup') gtFade(() => gmStart(guideById(GMR.gid), GMR.id, false, true)); else if (GMR.at === 'play') gtPause(); return; }
  if (r && r.dataset.at === 'press'){ if (!e.ctrlKey && !e.metaKey && !e.altKey && !/^(Shift|Control|Alt|Meta|Tab)$/.test(e.key)){ take(); if (!e.repeat) gtAct('press'); } return; }
  const box = p || (r && (r.dataset.at === 'page' ? r.querySelector('.gt-page') : r.querySelector('.gt-menu'))); if (!box) return;
  const list = [...box.querySelectorAll('button, input')].filter(x => !x.disabled && x.offsetWidth), i = list.indexOf(document.activeElement);
  const slide = document.activeElement && document.activeElement.type === 'range' && /Left|Right/.test(e.key);
  const go = d => { take(); const n = list[i < 0 ? 0 : (i + d + list.length) % list.length]; if (n) n.focus({preventScroll: false}); };
  if (e.key === 'ArrowDown' || (e.key === 'ArrowRight' && !slide)) go(1);
  else if (e.key === 'ArrowUp' || (e.key === 'ArrowLeft' && !slide)) go(-1);
  else if (e.key === 'Tab') go(e.shiftKey ? -1 : 1);
}, true);

/* ---- Kingdom ----
   What it is: ruling a realm that grows out of what you study. Its title, in words: first light over your own castle,
   mist still in the valley, seen across the outer wall; the household hangs the day's banners over the stone, and each
   banner is something you can do. Aldric, the chancellor, answers for the rest. */
GM_TITLE['kingdom'] = (() => {
  const A = p => KGA.base + p + '.webp', all = () => store.get('fb.king', {}) || {};
  const held = K => K.lands.filter(L => !L.rv && (L.seat || ((K.alg || {})[L.id] || 0) >= 60)).length;
  const lands = n => `${n} land${n === 1 ? '' : 's'}`;
  const line = K => `Year ${K.year}${K.month ? `, month ${K.month}` : ''} · ${lands(held(K))}`;
  const of = g => { const K = all()[g.id]; return K && K.lands && K.world ? K : null; };
  const others = g => Object.entries(all()).filter(([k, K]) => !k.startsWith('line:') && k !== g.id && K && K.lands && K.world && guideById(k)).map(([k, K]) => ({gid: k, t: K.realm, s: `${guideById(k).title} · ${line(K)}`}));
  const aldric = (mood, h) => `<div class="gtk-vn"><img src="${A('advisors/aldric-' + mood)}" alt="Chancellor Aldric"><div>${h}</div></div>`;
  // pennants on the painted tower tips (in the painting's own pixels)
  const FLAGS = [[783, 74, 1.15, '#a02c2c'], [664, 171, .85, '#2f4a7d'], [597, 271, .7, '#a02c2c'], [877, 266, .75, '#2f4a7d']];
  return {
    // the painting, with pennants flying from its towers and mist drifting over the valley
    scene: () => `<div class="gtk-bg" aria-hidden="true"><div class="gtk-paint"></div>${[1, 3, 5].map((n, i) => `<img class="gtk-mist m${i}" src="${A('map/fog-layers/' + ['mist-1-thin', '', 'mist-3-broken', '', 'mist-5-low-right'][n - 1])}" alt="">`).join('')}<svg class="gtk-flags" viewBox="0 0 1376 768" preserveAspectRatio="xMidYMax slice">${FLAGS.map(([x, y, k, c], i) => `<g transform="translate(${x} ${y}) scale(${k})"><path style="--d:${i}" d="M0 0 Q9 -3 17 1 T34 5 Q25 8 17 11 T0 13Z" fill="${c}" stroke="#3a2015" stroke-width="1.3" stroke-linejoin="round"/></g>`).join('')}</svg>
      <svg class="gtk-birds" viewBox="0 0 200 60">${[[20, 30, 1], [44, 20, .8], [62, 36, .7], [90, 14, .6]].map(([x, y, k], i) => `<g transform="translate(${x} ${y}) scale(${k})"><path class="b${i}" d="M-9 -4 Q-4 -7 0 0 Q4 -7 9 -4" fill="none" stroke="#3a3030" stroke-width="1.8" stroke-linecap="round"/></g>`).join('')}</svg></div>`,
    logo: '<h1 class="gtk-logo"><img src="assets/kingdom/gui/logo.webp" alt="Kingdom"></h1>',
    saved: g => { const K = of(g); return K && line(K); }, others,
    wipe: g => { const a = all(); delete a[g.id]; store.set('fb.king', a); },
    items: g => { const K = of(g), o = others(g); return [
      K && {k: 'continue', t: 'Continue', s: K.realm, s2: line(K), ic: 'icons/icon-capital'}, {k: 'new', t: 'New realm', ic: 'icons/icon-land-claimed'}, o.length && {k: 'load', t: 'Realms', ic: 'icons/icon-land-unclaimed'},
      {k: 'records', t: 'Annals', ic: 'icons/icon-lore'}, {k: 'how', t: 'Ask Aldric', ic: 'icons/icon-council'}, {k: 'set', t: 'Settings', ic: 'icons/icon-lane-smith'}, {k: 'quit', t: 'Leave', ic: 'gui/util-horn'}].filter(Boolean); },
    item: (x, i) => `<button class="gtk-ban${x.k === 'continue' ? ' big' : i % 2 ? ' blue' : ''}" data-gt="${x.k}" style="--i:${i}"><i aria-hidden="true"></i><img src="${A(x.ic)}" alt=""><b>${esc(x.t)}</b>${x.s ? `<small class="nm">${esc(x.s)}</small>` : ''}${x.s2 ? `<small>${esc(x.s2)}</small>` : ''}</button>`,
    fresh: g => { const K = of(g); return aldric('displeased', `<p>“Forgive me, Your Majesty, but if you found a new realm, you will lose ${esc(K.realm)}${held(K) > 1 ? ` and all ${held(K)} of its lands` : ''}. Are you certain?”</p><p>“You may look over the map table first. Nothing is given up until you press the royal seal.”</p>
      <div class="gt-btns"><button class="gt-btn" data-gt="back" data-auto>Keep my realm</button><button class="gt-btn" data-gt="new2">See Ilse’s table</button></div>`); },
    records: g => { const r = GM.rec['kingdom'] || {}, past = ((all()['line:' + g.id] || {}).past || []).slice().reverse();
      return `<div class="gtk-tally"><span><b>${r.plays || 0}</b>councils held</span><span><b>${r.best || 0}</b>most lands at once</span><span><b>${past.length}</b>rulers before you</span></div>
        ${past.length ? `<ol class="gtk-past">${past.map(p => `<li><b>${esc(p.title)}</b><small>${esc(p.realm)} · ${p.years} year${p.years === 1 ? '' : 's'} · ${lands(p.lands)} · ${p.end === 'golden' ? 'ended in a Golden Age' : 'the realm fell'}</small></li>`).join('')}</ol>` : '<p class="gt-ps">Your finished realms will be listed here.</p>'}`; },
    how: () => aldric('neutral', `<p>“Welcome, Your Majesty. I am Aldric, your chancellor. Our aim is to bring every land on this map under your crown. To win one over, choose it and hold a council there. Your advisors will put questions to you, drawn from your own quizzes.”</p>
      <p>“Each right answer brings in gold and earns you the people’s loyalty. At 60% loyalty the land joins your kingdom, and at 85% it is truly thriving.”</p>
      <p>“A council takes a month. When it ends, your lands pay their taxes and your people must be fed, so do store grain before winter. Visit your lands as well, and Hesta will build whatever they need.”</p>
      <p>“Be wary of the rival kingdoms, for they want the lands along your border. Hold councils there to keep the people on your side, or send Captain Rhea with an army.”</p>
      <p>“And never let your Favor sit at zero for two months, or you will lose the throne. Once every land is yours, call the Grand Council. Succeed there, sire, and your reign will be remembered as a Golden Age.”</p>`),
    page: (t, h, k) => `<div class="gtk-page gtk-${k}"><h2>${esc(t)}</h2><div class="gtk-in">${h}</div>${k === 'pause' || k === 'new' ? '' : '<button class="gt-btn gt-backb" data-gt="back">Back</button>'}</div>`,
    pause: {t: 'Court is in recess', risk: () => { const V = window.KG && KG.V; return V && KG.inFight && KG.inFight() ? 'If you leave now, Your Majesty, we lose this battle.' : ''; }},
    word: {resume: 'Return to court', leave: 'Leave the realm', fresh: 'Found a new realm?', load: 'Other realms', records: 'The royal annals', how: 'Ask Aldric'},
    fx: {move: () => gsNoise(0, .09, .05, 1900, .8, 'bandpass', 1100), pick: () => KG.fx('wood'), open: () => KG.fx('page'), back: () => KG.fx('page')},
  };
})();

/* ---- Flower hangman ----
   What it is: a quiet garden that grows from the words you know. Its title, in words: early morning outside the potting
   shed, one huge bud nodding over the bed. Press a key and it opens, the way a word does when you find it: the name
   settles in the middle and every petal is something you can do. The bee lands on the one you point at, and the one you
   pick comes loose. Flowers from your own garden stand in the bed by the shed. Mr. Alder explains how it works. */
GM_TITLE['flower-hangman'] = (() => {
  const D = 'assets/garden/', mine = g => Object.values(fgGarden(g.id)), up = g => mine(g).filter(f => !f.w), n = (k, w) => `${k} ${w}${k === 1 ? '' : 's'}`;
  const stalk = (kind, o) => `<span class="fg-stalk"><span class="fg-stem">${fgStem(kind)}</span><span class="fg-hold">${fgHead(kind, o)}</span></span>`;
  const alder = h => `<div class="gtf-vn"><img src="${D}gardener.webp" alt="Mr. Alder"><div>${h}</div></div>`;
  // what sits on each petal: a small painted thing that comes to life when you're on it (.a: at rest, .b: when picked out)
  const im = (f, c) => `<img class="${c}" src="${D}${f}.webp" alt="" draggable="false">`;
  const ICON = Object.fromEntries(Object.entries({
    new: `<i class="up">${im('stem', 'st')}${fgHead('poppy')}</i>${im('pot', 'pot')}`,
    garden: `${im('can', 'can')}<u></u><u></u><u></u>`,
    records: im('gui/book', 'a') + im('gui/book-open', 'b'),
    how: '<em></em>',
    set: im('gui/fork', 't1') + im('gui/trowel', 't2'),
    quit: im('gui/gate', 'g1') + im('gui/gate-open', 'g2'),
  }).map(([k, h]) => [k, `<i class="gtf-ic ${k}" aria-hidden="true">${h}</i>`]));
  // where your flowers grow by the shed: loose clumps at different depths (x across the bed, y how far back, a lean, and which way
  // the head is turned and by how much)
  const BED = [[.30, .28, -4, -24, .8], [.72, .16, 5, 20, .86], [.42, .06, 6, 8, .74], [.86, .44, -3, -30, .78], [.17, .52, 4, 26, .82], [.60, .60, -6, -12, .7], [.08, .10, -7, -34, .84], [.96, .08, 8, 34, .76], [.50, .40, 2, -8, .9]];
  const NAMES = {cosmos: 'Cosmos', poppy: 'Poppies', lily: 'Lilies', anemone: 'Anemones', daisy: 'Daisies', clematis: 'Clematis'};
  return {
    scene: g => { const F = up(g).filter(f => !fgDry(f)).sort((a, b) => (b.r || 0) - (a.r || 0) || b.t - a.t).slice(0, 9);
      return `<div class="gtf-bg" aria-hidden="true"><div class="gtf-paint"></div><div class="gtf-mine">${F.map((f, i) => { const [x, y, t, r, q] = BED[i]; return `<span class="gtf-own" style="--i:${i};--x:${x};--y:${y};--t:${t}deg;--r:${r}deg;--q:${q};z-index:${Math.round(99 - y * 100)}"><i class="gtf-soil"></i>${stalk(f.k, {open: 1, rare: f.r || 0})}</span>`; }).join('')}</div>
        <div class="gtf-big"><i class="gtf-soil"></i><img class="gtf-stem" src="${D}stem.webp" alt=""><img class="gtf-lf a" src="${D}leaf-broad.webp" alt=""><img class="gtf-lf b" src="${D}leaf-broad.webp" alt="">${[30, 90, 150, -150, -90, -30].map(a => `<img class="gtf-back" style="--a:${a}deg" src="${D}flowers/cosmos-a.webp" alt="">`).join('')}</div></div><img class="gtf-bee" src="${D}bee.webp" alt="">`; },
    logo: '<img class="gtf-mid" src="assets/garden/flowers/cosmos-c.webp" alt=""><h1 class="gtf-logo"><img src="assets/garden/gui/logo.webp" alt="Flower Hangman"></h1>',
    saved: () => null, others: () => [], wipe: () => {}, fresh: () => '',
    items: g => { const F = mine(g), dry = F.filter(fgDry).length; return [{k: 'new', t: 'Plant'}, {k: 'garden', t: 'Garden', s: !F.length ? 'nothing yet' : dry ? `${dry} need${dry === 1 ? 's' : ''} water` : n(up(g).length, 'flower'), off: !F.length, dry},
      {k: 'records', t: 'Almanac'}, {k: 'how', t: 'Mr. Alder'}, {k: 'set', t: 'Settings'}, {k: 'quit', t: 'Leave'}]; },
    item: (x, i) => { const a = [0, 60, 120, 180, -120, -60][i]; return `<button class="gtf-p${x.dry ? ' dry' : ''}" data-gt="${x.k}" ${x.off ? 'disabled' : ''} style="--a:${a}deg;--i:${i}"><img src="${D}flowers/cosmos-b.webp" alt="" draggable="false"><span>${ICON[x.k]}<b>${esc(x.t)}</b>${x.s ? `<small>${esc(x.s)}</small>` : ''}</span></button>`; },
    // the bee lands on the petal you're on
    at: b => { const e = document.querySelector('.gtf-bee'), m = b.parentElement; if (!e || !b.matches('.gtf-p')) return; const a = parseFloat(b.style.getPropertyValue('--a')) * Math.PI / 180, d = b.offsetHeight * 1.02, x = m.offsetLeft + Math.sin(a) * d + 14, y = m.offsetTop - Math.cos(a) * d;
      e.classList.toggle('flip', x < e.offsetLeft); e.style.left = x + 'px'; e.style.top = y + 'px'; },
    act: (k, g) => { if (k === 'garden') gtFade(() => GB['flower-hangman'].act('garden')); },
    records: g => { const F = up(g), all = mine(g), best = (GM.rec['flower-hangman'] || {}).best || 0, count = k => F.filter(f => f.k === k).length;
      return `<div class="gtf-tally"><span><b>${F.length}</b>in bloom</span><span><b>${F.filter(f => f.r === 2).length}</b>rare colors</span><span><b>${all.filter(f => f.w).length}</b>gone to seed</span><span><b>${best}</b>most in one go</span></div>
        <ul class="gtf-kinds">${FG_KINDS.map(k => `<li class="${count(k) ? '' : 'none'}"><span>${fgHead(k)}</span><b>${NAMES[k]}</b><small>${count(k) || 'none yet'}</small></li>`).join('')}</ul>`; },
    how: () => alder(`<p>“Morning! I’m Mr. Alder. I’ve looked after this garden for about forty years, so I could use the help. I’ll give you a clue, and you guess the word one letter at a time. Every letter you get right helps the flower open.”</p>
      <p>“Get a letter wrong and it’ll drop a few petals. After three I’ll tell you the first letter, but at six we’ve lost that one, I’m afraid. Long words get a couple more tries.”</p>
      <p>“If you already know the word, go ahead and type the whole thing. The earlier you name it, the rarer the color you’ll get, as long as you haven’t made mistakes. Just be sure of it, because a wrong guess counts as two wrong letters.”</p>
      <p>“Get three in a row and one of my bees will come over. Give her a click and she’ll find you a letter.”</p>
      <p>“When a flower blooms, we plant it out in your garden. They do get thirsty after a day or so, so stop by and water them. You just type the word again, and it helps you remember it too. If you can’t think of it, I’ll show you, and you can try again in ten minutes.”</p>`),
    page: (t, h, k) => `<div class="gtf-page gtf-${k}"><h2>${esc(t)}</h2><div>${h}</div>${k === 'pause' ? '' : '<button class="gt-btn gt-backb" data-gt="back">Back</button>'}</div>`,
    pause: {t: 'Tea break', risk: () => GB['flower-hangman'] && GMR && !GMR.done && GMR.cur && !GMR.over && !GMR.beds ? 'If you leave now, you’ll lose the word you’re on. The ones you’ve finished are saved.' : ''},
    word: {resume: 'Back to the garden', leave: 'Leave', records: 'The almanac', how: 'Mr. Alder'},
    fx: {move: () => gsNoise(0, .07, .035, 2600, .9, 'bandpass', 1500), pick: () => { gsNoise(0, .12, .08, 700, .7, 'lowpass', 300); const b = document.activeElement; if (b && b.matches('.gtf-p')) b.classList.add('pluck'); }, open: () => gsNoise(0, .2, .05, 1500, .6, 'bandpass', 900), back: () => gsNoise(0, .14, .05, 900, .6, 'bandpass', 500)},
  };
})();

/* ---- Fishing frenzy ----
   What it is: a quiet day by the water that turns wild when the fish start biting. Its title, in words: sunrise on the
   lake, mist still on the water, the lantern not out yet and your old red tackle box waiting at the end of the dock.
   Press a key and the lid swings up with the name painted inside; each thing in the tray is something you can do, and
   the one you point at lifts out of its compartment. Nell from the bait shop answers for the rest. */
GM_TITLE['fishing-frenzy'] = (() => {
  const nell = h => `<div class="gtr-vn"><img src="assets/fishing/nell.webp" alt="Nell"><div>${h}</div></div>`;
  return {
    scene: () => `<div class="gtr-bg" aria-hidden="true"><div class="gtr-paint"></div><i class="gtr-sun"></i><i class="gtr-mist"></i><i class="gtr-mist b"></i><i class="gtr-lamp"></i><i class="gtr-ring"></i><i class="gtr-ring b"></i></div>
      <div class="gtr-box" aria-hidden="true"><i class="gtr-sh"></i><img class="tray" src="assets/fishing/gui/box-open.webp" alt=""><img class="lid" src="assets/fishing/gui/box-open.webp" alt=""><img class="shut" src="assets/fishing/gui/box.webp" alt=""></div>`,
    logo: '<h1 class="gtr-logo"><img src="assets/fishing/gui/logo.webp" alt="Fishing Frenzy"></h1>',
    saved: () => null, others: () => [], wipe: () => {}, fresh: () => '',
    items: g => { const n = ffKinds(), a = Object.keys(ffPets()).length; return [{k: 'new', t: 'Go fishing', ic: 'reel'}, {k: 'book', t: 'Logbook', s: `${n} of ${FF_IDS.length} caught`, ic: 'notebook'}, {k: 'tank', t: 'Aquarium', s: a ? `${a} fish at home` : 'Nobody lives there yet', ic: 'tank'},
      {k: 'how', t: 'Ask Nell', ic: 'mug'}, {k: 'set', t: 'Settings', ic: 'pliers'}, {k: 'quit', t: 'Head home', ic: 'keys'}]; },
    item: (x, i) => `<button class="gtr-it ${x.ic}" data-gt="${x.k}" style="--c:${i % 3};--r:${i / 3 | 0};--i:${i}"><span aria-hidden="true"><img src="assets/fishing/${x.ic === 'tank' ? 'deco/helmet' : 'items/' + x.ic}.webp" alt="" draggable="false">${x.ic === 'mug' ? '<u></u><u></u><u></u>' : ''}</span><b>${esc(x.t)}</b>${x.s ? `<small>${esc(x.s)}</small>` : ''}</button>`,
    at: b => { const s = b.querySelector('small'); b.parentElement.dataset.hint = s ? s.textContent : ''; },
    act: (k, g) => { if (k === 'book') gtPage('book', 'Logbook', ffBook(ffHere())); if (k === 'tank') gtFade(() => FFA.open()); },
    records: () => '',
    how: () => nell(`<p>“Morning! I’m Nell, I run the bait shop. You want to know how it all works? Sure, pull up a stool.”</p>
      <p>“Out on the water you’ll see shadows. Pick one and cast at it. You’ll get a question from your own quizzes, and if you get it right, the fish bites. Get it wrong and it’s gone.”</p>
      <p>“Then you’ve got to bring it in. A little perch takes one right answer. The rarer it is, the more it takes, and the good ones will run on you. Let it run and it tires out, or hold on and hope your line does too. Three misses and the line snaps.”</p>
      <p>“Common fish make good bait. Put one back on the hook and something rarer will come looking. And if you get five right in a row, keep an eye out for the gulls.”</p>
      <p>“If you like one, take it home. There’s an aquarium under my shop with a tank for every water. And if the whole place ever goes quiet all of a sudden, that’s not a fish. That’s something else. Take a picture!”</p>
      <p>“There’s no hurry, ever. Take all the time you need to think. The day only moves along when you cast, and some fish don’t come out till dark.”</p>`),
    page: (t, h, k) => k === 'book' ? `<div class="gtr-bookp">${h}<button class="gt-btn gt-backb" data-gt="back">Close</button></div>` : `<div class="gtr-page gtr-${k}"><h2>${esc(t)}</h2><div class="gtr-in">${h}</div>${k === 'pause' ? '' : '<button class="gt-btn gt-backb" data-gt="back">Back</button>'}</div>`,
    pause: {t: 'Taking a break', risk: () => GB['fishing-frenzy'].risk()},
    word: {resume: 'Back to the water', leave: 'Leave', how: 'Ask Nell'},
    fx: {move: () => gsNoise(0, .05, .06, 1700, 1.4, 'bandpass', 1200), pick: () => { gsTone(420, 'sine', 0, .1, .18, 170); gsNoise(.02, .16, .1, 1100, .8, 'bandpass', 600); }, open: () => { gsNoise(0, .05, .22, 2600, 3); gsNoise(.1, .3, .1, 500, .9, 'bandpass', 900); gsNoise(.42, .08, .2, 700, 1); }, back: () => gsNoise(0, .1, .14, 800, 1, 'bandpass', 500)},
  };
})();
