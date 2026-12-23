/* ---------- Title screens, main menus and the pause menu ----------
   The games being reworked open like a real game: a title over a scene from their world ("press any key"), then a main
   menu, and Esc pauses instead of closing the game. This file holds what they share; each game draws its own scene and
   its own menu pieces (GM_TITLE below). The setup scenes (GM_MENU, js/gmmenus.js) are what "new game" opens.
   A game's title:
     scene(g)      the moving scene behind everything
     logo          the game's name as drawn on the title
     items(g)      the main menu: [{k, t, s, ic}] (k: continue, new, load, records, how, set, quit)
     item(x)       draws one menu item (a <button data-gt="k"> with whatever shape the game uses)
     saved(g)      the guide's saved game in a line, or null; others(g): the same for the other guides [{gid, t, s}]
     wipe(g)       forget the saved game (only runs when the new game really starts, not when "new" is picked)
     fresh(g)      what to ask before a new game replaces a saved one; records(g), how(g): those pages
     page(t, h)    the frame those pages are shown in
     pause         {t, s, risk(): a warning when something in progress would be lost}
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
  const T = gtNow(), at = GMR && GMR.at; document.body.classList.toggle('gt-title', !!(T && at === 'title'));
  const st = $('#gmStage'); if (st) st.classList.toggle('gt-still', GT.still);
  let b = $('#gmMenuB'); if (!(T && at === 'play')){ if (b) b.remove(); return; }
  if (!b) document.body.insertAdjacentHTML('beforeend', '<button class="gm-calcbtn gm-menub" id="gmMenuB" title="Menu (Esc)" aria-label="Menu"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M5 7h14M5 12h14M5 17h14"/></svg></button>');
}
function gtClean(){ const p = $('#gtPause'); if (p) p.remove(); const b = $('#gmMenuB'); if (b) b.remove(); document.body.classList.remove('gt-title'); if (document.fullscreenElement && GT.full){ GT.full = 0; document.exitFullscreen().catch(() => {}); } }

/* ---- the title and the main menu ---- */
function gmTitle(g, id, st, menu){
  const T = GM_TITLE[id]; GMR.at = 'title'; GMR.fresh = false;
  st.innerHTML = `<div class="gt gt-${id}" data-at="${menu ? 'menu' : 'press'}">${T.scene(g)}<div class="gt-logo">${T.logo}</div>
    <button class="gt-press" data-gt="press">Press any key</button><nav class="gt-menu" aria-label="Main menu"></nav><div class="gt-page" hidden></div></div>`;
  gtChrome();
  if (GM_MUSIC[id] && GM_MUSIC[id].title && typeof GMUS === 'object'){ GMR.mood = () => 'title'; if (GMUS.playing() !== 'title') GMUS.start(id); }
  if (menu) gtMenu(); else st.querySelector('.gt-press').focus({preventScroll: true});
}
const gtRoot = () => document.querySelector('#gmStage .gt');
function gtMenu(focus){
  const r = gtRoot(), T = gtNow(); if (!r) return; const g = guideById(GMR.gid), nav = r.querySelector('.gt-menu');
  r.dataset.at = 'menu'; r.querySelector('.gt-page').hidden = true; nav.inert = false;
  nav.innerHTML = T.items(g).map((x, i) => T.item(x, i)).join('');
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
document.addEventListener('focusin', e => { if (gtNow() && !GT.busy && e.target.matches('.gt-menu button, #gtPause .gt-btn, .gt-page .gt-btn') && GT.last !== e.target){ GT.last = e.target; gtFx('move'); } });
// the keyboard: any key starts, arrows move, Enter picks, Esc goes back or pauses
window.addEventListener('keydown', e => {
  if (!gtNow() || e.defaultPrevented) return;
  if (e.target.closest && e.target.closest('.calc') || document.querySelector('.calc:not([hidden])')) return;
  if (typeof fsEl !== 'undefined' && !fsEl.hidden && fsEl.contains(document.activeElement)) return;
  const take = () => { e.preventDefault(); e.stopImmediatePropagation(); }, r = gtRoot(), p = $('#gtPause');
  if (GT.busy){ take(); return; }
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
  const CLOTH = [['#8c2a2a', '#6b1c20'], ['#2f4a7d', '#213660']];
  return {
    // the painting, with pennants flying from its towers and mist drifting over the valley
    scene: () => `<div class="gtk-bg" aria-hidden="true"><div class="gtk-paint"></div>${[1, 3, 5].map((n, i) => `<img class="gtk-mist m${i}" src="${A('map/fog-layers/' + ['mist-1-thin', '', 'mist-3-broken', '', 'mist-5-low-right'][n - 1])}" alt="">`).join('')}<svg class="gtk-flags" viewBox="0 0 1376 768" preserveAspectRatio="xMidYMax slice">${FLAGS.map(([x, y, k, c], i) => `<g transform="translate(${x} ${y}) scale(${k})"><path style="--d:${i}" d="M0 0 Q9 -3 17 1 T34 5 Q25 8 17 11 T0 13Z" fill="${c}" stroke="#3a2015" stroke-width="1.3" stroke-linejoin="round"/></g>`).join('')}</svg>
      <svg class="gtk-birds" viewBox="0 0 200 60">${[[20, 30, 1], [44, 20, .8], [62, 36, .7], [90, 14, .6]].map(([x, y, k], i) => `<g transform="translate(${x} ${y}) scale(${k})"><path class="b${i}" d="M-9 -4 Q-4 -7 0 0 Q4 -7 9 -4" fill="none" stroke="#3a3030" stroke-width="1.8" stroke-linecap="round"/></g>`).join('')}</svg></div>`,
    logo: `<h1 class="gtk-logo"><img src="${'assets/kingdom/'}relics/crown.webp" alt=""><span>Kingdom</span></h1>`,
    saved: g => { const K = of(g); return K && line(K); }, others,
    wipe: g => { const a = all(); delete a[g.id]; store.set('fb.king', a); },
    items: g => { const K = of(g), o = others(g); return [
      K && {k: 'continue', t: 'Continue', s: `${K.realm} · ${line(K)}`, ic: 'icons/icon-capital'}, {k: 'new', t: 'New realm', ic: 'icons/icon-land-claimed'}, o.length && {k: 'load', t: 'Realms', ic: 'icons/icon-land-unclaimed'},
      {k: 'records', t: 'Annals', ic: 'icons/icon-lore'}, {k: 'how', t: 'Ask Aldric', ic: 'icons/icon-council'}, {k: 'set', t: 'Settings', ic: 'icons/icon-lane-smith'}, {k: 'quit', t: 'Leave', ic: 'gui/util-horn'}].filter(Boolean); },
    item: (x, i) => { const c = CLOTH[i % 2]; return `<button class="gtk-ban${x.k === 'continue' ? ' big' : ''}" data-gt="${x.k}" style="--i:${i}"><svg viewBox="0 0 100 160" preserveAspectRatio="none" aria-hidden="true"><path d="M3 0 H97 V146 L50 158 L3 146Z" fill="${c[0]}" stroke="#3a2015" stroke-width="2" vector-effect="non-scaling-stroke"/><path d="M3 0 H20 V149 L3 146Z M80 0 H97 V146 L80 149Z" fill="${c[1]}" opacity=".55"/><path d="M9 0 V141.500 L50 151.500 L91 141.500 V0" fill="none" stroke="#d9b45a" stroke-width="3" vector-effect="non-scaling-stroke"/></svg>
      <img src="${A(x.ic)}" alt=""><b>${esc(x.t)}</b>${x.s ? `<small>${esc(x.s)}</small>` : ''}</button>`; },
    fresh: g => { const K = of(g); return aldric('displeased', `<p>“A new realm? Then ${esc(K.realm)} ends, Your Majesty${held(K) > 1 ? `, and all ${held(K)} of its lands with it` : ''}.”</p><p>“Nothing is lost until you press the seal on Ilse’s table. Look at her chart first if you like.”</p>
      <div class="gt-btns"><button class="gt-btn" data-gt="back" data-auto>Keep my realm</button><button class="gt-btn" data-gt="new2">See Ilse’s table</button></div>`); },
    records: g => { const r = GM.rec['kingdom'] || {}, past = ((all()['line:' + g.id] || {}).past || []).slice().reverse();
      return `<div class="gtk-tally"><span><b>${r.plays || 0}</b>councils held</span><span><b>${r.best || 0}</b>most lands at once</span><span><b>${past.length}</b>rulers before you</span></div>
        ${past.length ? `<ol class="gtk-past">${past.map(p => `<li><b>${esc(p.title)}</b><small>${esc(p.realm)} · ${p.years} year${p.years === 1 ? '' : 's'} · ${lands(p.lands)} · ${p.end === 'golden' ? 'ended in a Golden Age' : 'the realm fell'}</small></li>`).join('')}</ol>` : '<p class="gt-ps">No reign has ended yet. When one does, it’s written down here.</p>'}`; },
    how: () => aldric('neutral', `<p>“Pick a land and hold council there. We bring you petitions, and each one is a question from your chronicles. Judge well and the land warms to you. At 60% it kneels. At 85% it flourishes.”</p>
      <p>“Every council takes a month. Your lands pay their dues, Hesta’s crew builds, and you’ll want grain put by before winter.”</p>
      <p>“Watch your borders. The rival realms push, and a land you never visit will drift to them. Answer their envoys, or let Rhea march.”</p>
      <p>“When every land answers to you, call the Grand Council. Get through that and they’ll call it a Golden Age.”</p>`),
    page: (t, h, k) => `<div class="gtk-page gtk-${k}"><h2>${esc(t)}</h2><div class="gtk-in">${h}</div>${k === 'pause' || k === 'new' ? '' : '<button class="gt-btn gt-backb" data-gt="back">Back</button>'}</div>`,
    pause: {t: 'Court is in recess', risk: () => { const V = window.KG && KG.V; return V && V.screen === 'skirmish' ? 'If you go now, this battle ends unfinished.' : V && V.screen === 'grand' ? 'If you go now, the Grand Council breaks up.' : ''; }},
    word: {resume: 'Return to court', leave: 'Leave the realm', fresh: 'Found a new realm?', load: 'Other realms', records: 'The royal annals', how: 'Ask Aldric'},
    fx: {move: () => gsNoise(0, .09, .05, 1900, .8, 'bandpass', 1100), pick: () => KG.fx('wood'), open: () => KG.fx('page'), back: () => KG.fx('page')},
  };
})();
