/* ---------- Tower: how the game connects to the app ----------
   Tower is a page of its own (tower.html, js/gmtow*.js, and its rules in js/gmtowrules.js) that plays in a frame on the
   game stage, because it has its own styles and its own big maps, which only load when you open it. It asks for everything
   it needs here, through TOWER_APP: questions, what you answered, the other players' names, its save, the sound settings.
   It opens on its own title and main menu, so it skips the shared start card (GM_OWN in js/games.js). What to study is on
   the clipboard in its main menu, and it's the same choice as on the Games page.
   One save for every guide, in 'fb.tower' (synced): story {city/level: {s: stars, t: stories, c: floors}}, city (your last
   towers), climb (your tallest), wins, sky, acc (your last 40 answers), seen (tips already explained). */
const GM_TOWER = (() => {
  const KEY = 'fb.tower', frame = () => document.querySelector('#gmStage .tw-frame'), mine = () => GMR && GMR.id === 'tower', guide = () => guideById(GMR.gid);
  const html = t => qInline(String(t == null ? '' : t));
  // a question the way the game wants it: the words and choices as ready-made HTML
  const dress = q => ({...q, id: gmQKey(q), html: html(q.q), chHtml: q.ch.map(html), review: q.review ? html(q.review) : ''});
  const fresh = () => { GMR.pool = gmPool(guide(), gmSel(guide())); GMR.next = 0; GMR.keys = JSON.stringify(gmSel(guide())); };
  window.TOWER_APP = {
    get: (k, d) => k === 'tw.v5' ? store.get(KEY, null) || d : k === 'tw.calm' ? GT.still || matchMedia('(prefers-reduced-motion: reduce)').matches : d,
    set: (k, v) => { if (k === 'tw.v5') store.set(KEY, v); else if (k === 'tw.calm'){ GT.still = !!v; store.set('fb.gstill', v ? 1 : 0); } },
    // the questions: every one comes up once before any repeats. out: the missed ones that are waiting to come back
    next: out => { let q = null; for (let n = 0; n < GMR.pool.length + 1; n++){ q = gmNextQ(); if (!out.has(gmQKey(q))) break; } return dress(q); },
    again: q => dress(gmShuffleQ(q)), answer: (q, pick) => { gmRecord(q, pick); }, why: (q, pick) => gmFeedHtml(q, pick),
    sources: () => { const on = gmSel(guide()); return gmSources(guide()).map(s => ({key: s.key, title: s.title, note: `${s.n} ${s.kind === 'terms' ? 'term' : 'question'}${s.n === 1 ? '' : 's'} · ${s.note}`, on: on.includes(s.key)})); },
    pick: keys => { GM.sel[GMR.gid] = keys; gmSave(); }, count: () => gmPool(guide(), gmSel(guide())).length,
    names: n => gmBots(n).map(b => b.name),
    // a game starts and ends: its own list of answers for Copy results, and the record on the Games page
    begin: () => { if (GMR.log.some(l => l.q.src)) saveGuides(); GMR.log = []; GMR.t0 = Date.now(); if (GMR.keys !== JSON.stringify(gmSel(guide()))) fresh(); },
    done: o => { gmRec('tower', r => { if (o.n > (r.best || 0)) r.best = o.n; if (o.won) r.wins = (r.wins || 0) + 1; }); if (GMR.log.some(l => l.q.src)) saveGuides(); },
    copy: (title, said) => { const t = gmResultsText(null).replace(/\nQuestions: /, `\nResult: ${title}\nQuestions: `); navigator.clipboard.writeText(t).then(() => said('Copied'), () => said('Copying isn’t allowed here')); },
    vol: () => GSFX.on ? GSFX.lv.all * GSFX.lv.fx : 0, mute: () => { GSFX.on = !GSFX.on; store.set('fb.gsfx', GSFX.on ? 1 : 0); gsButton(); GMUS.sync(); },
    // the corner buttons only show while you're building. m: the mode, or nothing on a menu or a map
    at: m => { document.body.classList.toggle('gt-title', !m); gsPanel(true); }, touched: () => gsPanel(true),
    key: code => { if (code === 'KeyC') calcToggle(); else { const b = $('#gmFs'); if (b) b.click(); } }, quit: () => setTimeout(gmEnd, 0)
  };
  // keys pressed while the page around the game has the focus (after using the calculator, say) belong to the game
  document.addEventListener('keydown', e => { const f = mine() && frame(); if (!f || (e.target.closest && e.target.closest('.calc, .gm-snd, .gm-calcbtn, .modal')) || document.querySelector('.calc:not([hidden])') || e.altKey || e.ctrlKey || e.metaKey) return;
    if (!['Escape', ' ', 'Enter', 'ArrowUp', 'ArrowDown', 'v', 'V', 'z', 'Z'].includes(e.key)) return; e.preventDefault(); e.stopImmediatePropagation(); f.focus(); const d = f.contentDocument; if (d) (d.activeElement || d.body).dispatchEvent(new f.contentWindow.KeyboardEvent('keydown', {key: e.key, code: e.code, bubbles: true, cancelable: true})); }, true);
  return {
    KEY, reload: () => { const f = mine() && frame(); if (f && f.contentWindow && f.contentWindow.twReload) f.contentWindow.twReload(); },
    start(r, st){ fresh(); r.mood = () => { const w = (frame() || {}).contentWindow, k = w && w.twPlace ? w.twPlace() : 'title'; return GM_MUSIC['tower'][k] ? k : 'title'; }; document.body.classList.add('gt-title'); st.innerHTML = '<iframe class="tw-frame" src="tower.html" title="Tower"></iframe>'; const f = frame(); f.addEventListener('load', () => f.focus()); }
  };
})();
GM_PLAYS['tower'] = () => GM_TOWER;

/* ---- the music: 1970s city soul, one band for the whole game with a different lead in each place ----
   Which song fits is the game's call (twPlace in js/gmtower.js): title, map, day, sunset, night or battle. A place whose
   song isn't here yet keeps playing the main menu's. Recordings are made by the owner in Google Flow Music and prepared
   with tools/loop-song.py; the notes under each one are only the backup.
   The main menu, in words: an old elevator going up through a tall building at sunset, lights coming on floor by floor,
     somebody humming; tenor saxophone over clavinet, finger bass and congas, F major, an easy walk. */
GM_MUSIC['tower'] = {
title: {   // recorded: "City Sunset", Google Flow Music (Jan 2)
  file: 'assets/tower/music/title.mp3', from: .3, to: 208.71, fileVol: .5,
  bpm: 94, lead: 'sax', leadVol: .85, vol: .9, pad: .5, compV: 'clav', comp: [3, 6, 10, 14], bassType: 'finger', bass: [[0, 0, 3], [6, 0, 2], [10, 7, 3], [14, 12, 2]],
  drums: {k: 'x.......x.x.....', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', q: '...x..xx...x..x.'}, drumVol: .5,
  chords: ['Fmaj7', 'Dm7', 'Gm7', 'C7', 'Fmaj7', 'Dm7', 'Gm7', 'C7', 'A#maj7', 'Am7', 'Gm7', 'C7', 'A#maj7', 'Am7', 'Gm7|C7', 'Fmaj7'],
  mel: ['r:4 C4:2 F4:2 A4:6 G4:2', 'F4:4 D4:8 r:4', 'r:4 D4:2 F4:2 G4:4 A#4:4', 'A4:2 G4:2 E4:8 r:4', 'r:4 C4:2 F4:2 C5:6 A4:2', 'D5:4 C5:2 A4:6 r:4', 'A#4:4 A4:2 G4:2 F4:4 D4:4', 'E4:12 r:4',
    'D5:6 C5:2 A#4:8', 'C5:6 A4:2 E4:8', 'A#4:4 G4:4 D4:4 G4:4', 'E4:4 G4:4 C5:8', 'D5:6 F5:2 D5:8', 'C5:4 E5:4 C5:8', 'A#4:4 G4:4 A4:2 G4:2 E4:4', 'F4:12 r:4'],
},
};
