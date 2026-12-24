/* ---------- Games: play with a study guide's quizzes and terms ----------
   The Games tab sits next to Teacher mode. You pick what the questions come from (any of the guide's practice
   quizzes, its mistake bank, and the terms and flashcards written in the guide), then play. The other players are
   the app's own players, picked near your rating; how often they're right and how fast they answer follows their
   rating. Every answer you give to a quiz question counts toward that question's history, the same as in a quiz, so
   misses land in the mistake bank. Each game has its own look; they all play full screen over the app.
   Records (best place, best time, wins) are kept on this device in 'fb.games'. */

const GM = (() => { let s = {}; try { s = store.get('fb.games', {}) || {}; } catch(e){} return {sel: s.sel && typeof s.sel === 'object' ? s.sel : {}, rec: s.rec && typeof s.rec === 'object' ? s.rec : {}, opt: s.opt && typeof s.opt === 'object' ? s.opt : {}, seen: s.seen && typeof s.seen === 'object' ? s.seen : {}}; })();
const gmSave = () => { try { store.set('fb.games', {sel: GM.sel, rec: GM.rec, opt: GM.opt, seen: GM.seen}); } catch(e){} };
// the page's search and filter (not saved)
const GMF = {q: '', f: 'all', open: {}};
// games that can be played so far; the rest show as coming soon
const GM_PLAYS = {'boat-race': () => gmBoat, 'match': () => gmMatch, 'tug-of-war': () => gmTug};
const gmCan = id => !!GM_PLAYS[id];
const gmGame = id => GM_LIST.find(x => x.id === id);
const gmShuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const gmOrd = n => n + (['th', 'st', 'nd', 'rd'][(n % 100 > 10 && n % 100 < 14) ? 0 : n % 10] || 'th');
const gmClock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
// a question's text as plain words (for keys, speech, and the few places that show text without formatting)
const gmPlainKey = s => String(s || '').replace(/\{\{|\}\}|==|\*\*|`/g, '').replace(/\$\$/g, '').trim();
// for showing: formulas become plain characters too (7E_{16} -> 7E₁₆, 2^10 -> 2¹⁰, \times -> ×, \frac{1}{2} -> 1/2)
const GM_SUB = {0: '₀', 1: '₁', 2: '₂', 3: '₃', 4: '₄', 5: '₅', 6: '₆', 7: '₇', 8: '₈', 9: '₉', '-': '₋', '+': '₊'};
const GM_SUP = {0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', '-': '⁻', '+': '⁺', n: 'ⁿ', i: 'ⁱ', x: 'ˣ'};
const gmScript = (t, map, mark) => [...t].every(c => map[c]) ? [...t].map(c => map[c]).join('') : mark + t;
const gmPlain = s => gmPlainKey(s)
  .replace(/\$([^$\n]*[\\^_][^$\n]*)\$/g, '$1')
  .replace(/\\d?frac\{([^{}]*)\}\{([^{}]*)\}/g, '$1/$2').replace(/\\sqrt\{([^{}]*)\}/g, '√($1)')
  .replace(/\\(times|div|cdot|pm|le|leq|ge|geq|neq|approx|rightarrow|to|infty)(?![A-Za-z])/g, (_, c) => ({times: '×', div: '÷', cdot: '·', pm: '±', le: '≤', leq: '≤', ge: '≥', geq: '≥', neq: '≠', approx: '≈', rightarrow: '→', to: '→', infty: '∞'})[c])
  .replace(/_\{([^{}]{1,30})\}/g, (_, t) => gmScript(t, GM_SUB, '_')).replace(/\^\{([^{}]{1,30})\}/g, (_, t) => gmScript(t, GM_SUP, '^'))
  .replace(/([0-9A-F])_(\d{1,2})(?![\w])/g, (_, b, t) => b + gmScript(t, GM_SUB, '_'))
  .replace(/([0-9A-Za-z])\^(-?\d{1,3}|[a-z])(?![\w.^])/g, (_, b, t) => b + gmScript(t, GM_SUP, '^'));

/* ---- where the questions come from ---- */
// A game's picture can be on screen more than once (its section row, the See all box, the start screen). Its gradients
// are looked up by id, and the browser uses the first element with that id on the page, even one that is hidden, and a
// gradient inside a hidden card draws nothing (the picture's sky went black). So each copy gets its own ids.
let gmArtN = 0;
function gmArt(svg){ const k = '-c' + (++gmArtN); return String(svg || '').replace(/\bid="([^"]+)"/g, `id="$1${k}"`).replace(/url\(#([^)]+)\)/g, `url(#$1${k})`).replace(/href="#([^"]+)"/g, `href="#$1${k}"`); }

function gmTerms(g){
  // glossary terms, fill-in-the-blanks and Q:/A: flashcards written in the guide
  try {
    const r = mdRender(g.body), head = new Map(r.heads.map(h => [h.id, h.text]));
    return r.cards.filter(c => c.q && c.a && String(c.a).length < 400).map(c => ({...c, h: head.get(c.h) || ''}));
  } catch(e){ return []; }
}
function gmSources(g){
  const out = guideQuizzes(g).map(qz => ({key: 'q:' + qz.id, title: qz.title, n: qz.questions.filter(x => x.type !== 'multi').length, kind: 'quiz',
    note: qz.best != null ? `best ${Math.round(qz.best)}%` : 'not taken'}));
  const miss = mistakePool(g).filter(it => it.x.type !== 'multi').length;
  if (miss) out.push({key: 'miss', title: 'Mistake bank only', n: miss, kind: 'miss', note: `question${miss === 1 ? '' : 's'} you missed`});
  const t = gmTerms(g).length;
  if (t >= 4) out.push({key: 'terms', title: 'Terms and flashcards in this guide', n: t, kind: 'terms', note: 'from the guide itself'});
  return out;
}
// what's picked for this guide: the saved choice, or everything except the mistake bank
function gmSel(g){
  const all = gmSources(g), saved = GM.sel[g.id];
  const keys = Array.isArray(saved) ? saved.filter(k => all.some(s => s.key === k)) : [];
  // an empty choice stays empty (you unselected everything); only a guide you've never picked for gets the default
  return Array.isArray(saved) ? keys : all.filter(s => s.kind !== 'miss').map(s => s.key);
}
// turn a quiz question into a game question (four choices or true/false)
// short-answer and select-all questions don't get faked into multiple-choice
function gmFromQuiz(x, qz){
  if (x.type === 'mc' || x.type === 'tf'){
    const idx = x.choices.map((_, i) => i), order = x.type === 'tf' ? idx : gmShuffle(idx);
    return {q: x.q, ch: order.map(i => x.choices[i]), ok: order.indexOf(x.correct[0]), why: x.why || '', wn: x.wn ? order.map(i => x.wn[i] || '') : null, review: x.review || '', src: x, tag: qz.title};
  }
  return null;
}
function gmFromCards(cards){
  const out = [];
  cards.forEach(c => {
    const same = cards.filter(o => o !== c && (o.kind || '') === (c.kind || '')), pool = (same.length >= 3 ? same : cards.filter(o => o !== c));
    // sometimes give the meaning and ask for the term (only when there are enough other terms to choose from)
    const flip = c.kind === 'term' && same.length >= 3 && Math.random() < .4;
    const right = flip ? c.q : c.a, wrong = gmShuffle([...new Set(pool.map(o => flip ? o.q : o.a).filter(v => normAns(v) !== normAns(right)))]).slice(0, 3);
    if (wrong.length < 3) return;
    const ch = gmShuffle([right, ...wrong]);
    out.push({q: flip ? c.a : c.kind === 'term' ? `What does “${gmPlain(c.q)}” mean?` : c.q, ch, ok: ch.indexOf(right), why: '', wn: null, review: c.h ? `the “${gmPlain(c.h)}” section of the guide` : '', src: null, tag: 'Terms', card: c, pairL: c.q, pairR: c.a});
  });
  return out;
}
function gmPool(g, keys){
  const quizzes = guideQuizzes(g);
  const seen = new Set(), out = [], add = q => { if (!q) return; const k = normAns(q.q); if (seen.has(k)) return; seen.add(k); out.push(q); };
  keys.forEach(k => {
    if (k.startsWith('q:')){ const qz = quizzes.find(z => z.id === k.slice(2)); if (qz) qz.questions.forEach(x => add(gmFromQuiz(x, qz))); }
    else if (k === 'miss') mistakePool(g).forEach(it => { const qz = quizzes.find(z => z.id === it.q); if (qz) add(gmFromQuiz(it.x, qz)); });
    else if (k === 'terms') gmFromCards(gmTerms(g)).forEach(add);
  });
  // the order: questions you haven't had in a while come first (never-seen ones first of all), so a big bank gets
  // worked through instead of the same few repeating. Questions you've missed get a small nudge forward, not a
  // place at the front of every game.
  const shown = GM.seen[g.id] || {}, now = Date.now();
  const w = q => { const t = shown[gmQKey(q)] || 0, age = t ? now - t : 1e12; return age * (q.src && inMistakes(q.src) ? 1.6 : 1) * (.75 + Math.random() * .5); };
  return out.map(q => [q, w(q)]).sort((a, b) => b[1] - a[1]).map(x => x[0]);
}
// real short-answer questions (never faked into MC) for games/formats that use a keypad
function gmShortPool(g, keys){
  if (!g) return [];
  const quizzes = guideQuizzes(g), seen = new Set(), out = [];
  const add = (x, qz) => {
    if (!x || x.type !== 'short') return;
    const k = normAns(x.q); if (seen.has(k)) return; seen.add(k);
    out.push({q: x.q, answer: x.answer, why: x.why || '', review: x.review || '', src: x, tag: qz.title, short: true});
  };
  keys.forEach(k => {
    if (k.startsWith('q:')){ const qz = quizzes.find(z => z.id === k.slice(2)); if (qz) qz.questions.forEach(x => add(x, qz)); }
    else if (k === 'miss') mistakePool(g).forEach(it => { const qz = quizzes.find(z => z.id === it.q); if (qz) add(it.x, qz); });
  });
  return out;
}
const gmQKey = q => normAns(gmPlainKey(q.q)).slice(0, 90);   // keys stay as they always were, so saved progress still matches
// remember when each question was shown (per guide), so the next game starts with ones you haven't seen lately
function gmSeen(q){
  const r = GMR; if (!r || !q) return; const m = GM.seen[r.gid] || (GM.seen[r.gid] = {}); m[gmQKey(q)] = Date.now();
  const ks = Object.keys(m); if (ks.length > 1500) ks.sort((a, b) => m[a] - m[b]).slice(0, ks.length - 1200).forEach(k => delete m[k]);
}

/* ---- the other players: real players from the app, near your rating ---- */
function gmBots(n){
  const me = (typeof R !== 'undefined' && R && R.mmr) || 1000, out = [], seen = new Set();
  // a game can name exactly who plays (a group race): those first, in order, then players near your rating
  const only = (GMR && GMR.only) || [];
  for (let t = 0; out.length < n && t < 6000 + only.length; t++){
    const i = t < only.length ? only[t] : Math.floor(Math.random() * ROSTER_N); if (seen.has(i)) continue;
    const r = typeof BS !== 'undefined' && BS ? botRating(i) : 1000;
    if (t >= only.length && t < 5000 && Math.abs(r - me) > 260) continue;
    seen.add(i); const b = BOTS[i]; if (!b) continue;
    // stronger players are right more often and answer faster
    const k = Math.max(0, Math.min(1, (r - 500) / 3500));
    // spd: their usual seconds per answer (stronger = quicker); pace: some people are just quicker or slower than others
    out.push({w: i, b, name: b.name, r, acc: .62 + k * .3, spd: 8.2 - k * 3, pace: .8 + Math.random() * .45});
  }
  return out;
}
// how long a player takes on one question: usually around their own speed, sometimes quick, sometimes stuck thinking
function gmBotDelay(p){
  const x = Math.random(), f = x < .2 ? .45 + Math.random() * .3 : x < .82 ? .8 + Math.random() * .5 : 1.4 + Math.random() * 1.1;
  return Math.max(2.2, (p.spd || 7) * (p.pace || 1) * f) * 1000;
}
// the bar across the top of a 1-on-1 game: you and them, clearly, with a live score for each (gmVsSet)
function gmVs(op, labels){
  const meR = typeof rkOf === 'function' ? rkOf(ME) : null, opR = typeof rkOf === 'function' ? rkOf(op.w) : null;
  return `<div class="gm-vs"><div class="gm-vs-p me">${myAvatar('gm-av gm-vs-av')}<div class="gm-vs-n"><b>You</b><small>${meR ? esc(meR.full) : ''}${typeof R !== 'undefined' && R && R.mmr ? ` · ${R.mmr.toLocaleString()}` : ''}</small></div><span class="gm-vs-s" id="vsA">${labels ? labels[0] : ''}</span></div>
    <b class="gm-vs-x">VS</b>
    <div class="gm-vs-p them"><span class="gm-vs-s" id="vsB">${labels ? labels[1] : ''}</span><div class="gm-vs-n"><b><button data-bot="${op.w}">${esc(op.name)}</button></b><small>${opR ? esc(opR.full) : ''}${op.r ? ` · ${Math.round(op.r).toLocaleString()}` : ''}</small></div><button data-bot="${op.w}" class="gm-avb">${avatar(op.b, 'gm-av gm-vs-av')}</button><i class="gm-vs-think" id="vsT" hidden>answering…</i></div></div>`;
}
function gmVsSet(side, h){ const e = document.getElementById(side === 0 ? 'vsA' : 'vsB'); if (e) e.innerHTML = h; }
// show that they're working on a question (the dots pulse) until they answer
function gmVsThink(on){ const e = document.getElementById('vsT'); if (e) e.hidden = !on; }
const gmAv = p => p.me ? myAvatar('gm-av') : avatar(p.b, 'gm-av');

/* ---- the Games tab ---- */
function gamesPage(g){
  const src = gmSources(g), sel = gmSel(g), pool = src.length ? gmPool(g, sel).length : 0;
  const counts = {all: GM_LIST.filter(x => x.sec !== 'daily').length, vs: GM_LIST.filter(x => !x.solo && x.sec !== 'daily').length, solo: GM_LIST.filter(x => x.solo && x.sec !== 'daily').length, ready: GM_LIST.filter(x => x.sec !== 'daily' && gmCan(x.id)).length};
  GM_SECS.forEach(s => counts[s.id] = GM_LIST.filter(x => x.sec === s.id).length);
  const opt = (v, l) => `<option value="${v}" ${GMF.f === v ? 'selected' : ''}>${l} (${counts[v]})</option>`;
  return `<div class="gm-page">
    <div class="gm-top"><div><h3 class="gm-h">Games</h3><p class="hint">Play with this guide’s quizzes and terms. Answer right to pull ahead. Questions you miss go to the quiz’s mistake bank.</p></div>
      <button class="small-btn accent" data-gm="pick">Choose quizzes &amp; terms</button></div>
    ${src.length ? `<div class="gm-with"><span class="gm-with-h">Playing with</span>${!sel.length ? '<span class="gm-with-none">Nothing picked yet. Press <b>Choose quizzes &amp; terms</b>.</span>' : ''}${src.filter(s => sel.includes(s.key)).map(s => `<span class="gm-chip ${s.kind}">${esc(s.title)} · ${s.n}${s.kind === 'terms' ? ' terms' : ' Qs'}</span>`).join('')}<span class="gm-with-n">${pool} question${pool === 1 ? '' : 's'} and terms ready</span></div>`
      : `<div class="card g-empty"><b>Nothing to play with yet</b><p>Games use this guide’s practice quizzes, and its glossary terms and flashcards (lines like <code>Term :: meaning</code>, or <code>Q:</code> and <code>A:</code>). Import a quiz in Practice quizzes, or add at least 4 terms to the guide.</p></div>`}
    ${src.length && sel.length && typeof dcBanner === 'function' ? dcBanner(g) : ''}
    <div class="gm-tools"><label class="gm-search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input id="gmSearch" type="search" placeholder="Search games" aria-label="Search games" value="${esc(GMF.q)}"></label>
      <label class="gm-show">Show <select id="gmShow" aria-label="Filter games">${opt('all', 'All games')}<option value="ready" ${GMF.f === 'ready' ? 'selected' : ''}>Ready to play (${counts.ready})</option><optgroup label="Type">${GM_SECS.map(s => opt(s.id, s.name)).join('')}</optgroup><optgroup label="Players">${opt('vs', 'Against other players')}${opt('solo', 'Solo')}</optgroup></select></label>
      <span class="g-bar-sp"></span><button class="gm-rand" data-gm="rand"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="4"/><circle cx="8.5" cy="8.5" r="1.3" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1.3" fill="currentColor"/><circle cx="15.5" cy="8.5" r="1.3" fill="currentColor"/><circle cx="8.5" cy="15.5" r="1.3" fill="currentColor"/></svg>Random game</button></div>
    <div id="gmSecs">${gmSecsHtml()}</div>
  </div>`;
}
function gmBadge(x){
  if (!gmCan(x.id)) return '<span class="gm-badge soon">Soon</span>';
  const r = GM.rec[x.id];
  if (r && x.id === 'boat-race' && r.best) return `<span class="gm-badge">Best: ${gmOrd(r.best)}</span>`;
  if (r && x.id === 'match' && r.best) return `<span class="gm-badge">Best ${gmClock(r.best)}</span>`;
  if (r && x.id === 'tug-of-war' && r.plays) return `<span class="gm-badge">Won ${r.wins || 0} of ${r.plays}</span>`;
  if (r && x.id === 'monster-brawl' && r.rounds) return `<span class="gm-badge">Best: ${r.rounds} round${r.rounds === 1 ? '' : 's'}</span>`;
  if (r && x.id === 'paper-planes' && r.far) return `<span class="gm-badge">Best ${r.far} m</span>`;
  if (r && r.best && x.sec === 'races') return `<span class="gm-badge">Best: ${gmOrd(r.best)}</span>`;
  if (x.id === 'chess') return `<span class="gm-badge">${r && r.plays ? `Won ${r.wins || 0} of ${r.plays}` : '3 modes'}</span>`;
  return `<span class="gm-badge new">${x.solo ? 'Solo' : 'Play'}</span>`;
}
// Every redone game lists the devices it plays on, shown as small icons on its card (add a game here once it's been redone and
// tried at those sizes); on a phone, the cards of games without 'phone' are greyed out
const GM_ALLDEV = ['computer', 'tablet', 'phone'];
const GM_DEV = {kingdom: ['computer', 'tablet'], chess: GM_ALLDEV, 'flower-hangman': GM_ALLDEV, 'fishing-frenzy': GM_ALLDEV};
const gmDevSay = d => 'Plays on ' + (d.length > 2 ? d.slice(0, -1).join(', ') + ' and ' + d[d.length - 1] : d.join(' and '));
const GM_DEVICON = {
  computer: '<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M8 20h8M12 16v4"/>',
  tablet: '<rect x="2" y="4.5" width="20" height="15" rx="2.2"/><path d="M9.5 16.8h5"/>',
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.2"/><path d="M10.8 18.4h2.4"/>'};
const gmDevRow = x => { const d = GM_DEV[x.id]; return d ? `<span class="gm-dev" role="img" title="${gmDevSay(d)}" aria-label="${gmDevSay(d)}">${d.map(k => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${GM_DEVICON[k]}</svg>`).join('')}</span>` : ''; };
// a phone, held either way: a touch screen whose short side is under 600 px (small tablets are 744 and up, and a narrow
// window on a computer is still a computer). To keep another game off phones, list it in GM_DEV without 'phone'.
const gmPhone = () => !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600);
const gmNoDevice = x => { const d = GM_DEV[x.id]; return !!(d && !d.includes('phone') && gmPhone()); };
const gmCardHtml = x => { const off = !gmCan(x.id) || gmNoDevice(x); return `<button class="gm-card${gmCan(x.id) ? '' : ' soon'}${gmNoDevice(x) ? ' soon' : ''}" ${!off ? `data-gplay="${x.id}"` : 'disabled'} aria-label="${esc(x.name)}${gmCan(x.id) ? '' : ' (coming soon)'}${gmNoDevice(x) ? ' (not on phones)' : ''}">
        <span class="gm-art">${gmArt(x.art)}</span><span class="gm-card-b"><span class="gm-card-t"><b>${esc(x.name)}</b>${gmBadge(x)}</span><span class="gm-blurb">${gmNoDevice(x) ? 'This one needs a bigger screen. Open it on a computer or a tablet.' : esc(x.blurb)}</span>${gmDevRow(x)}</span></button>`; };
// See all: a box with just that section's games
function gmSecOpen(id){
  const sec = GM_SECS.find(x => x.id === id); if (!sec) return;
  const list = GM_LIST.filter(x => x.sec === id).sort((a, b) => gmCan(b.id) - gmCan(a.id));
  let m = $('#gmSecModal'); if (!m){ m = document.createElement('div'); m.className = 'modal'; m.id = 'gmSecModal'; document.body.appendChild(m); }
  m.innerHTML = `<div class="modal-card gm-secm" role="dialog" aria-modal="true" aria-label="${esc(sec.name)}"><button class="x" data-gsecx aria-label="Close">×</button>
    <div class="gm-secm-h"><h3>${esc(sec.name)}</h3><span class="hint">${esc(sec.sub)} · ${list.length} games${list.some(x => !gmCan(x.id)) ? `, ${list.filter(x => gmCan(x.id)).length} ready to play` : ''}</span></div>
    <div class="gm-grid gm-secm-grid">${list.map(gmCardHtml).join('')}</div></div>`;
  m.hidden = false; m.querySelector('[data-gsecx]').focus();
}
const gmSecClose = () => { const m = $('#gmSecModal'); if (m) m.hidden = true; };
document.addEventListener('click', e => {
  const m = e.target.closest('#gmSecModal'); if (!m) return;
  if (e.target === m || e.target.closest('[data-gsecx]')){ gmSecClose(); return; }
  const p = e.target.closest('[data-gplay]'); if (p){ gmSecClose(); const g = guideById(gView); if (g) gmStart(g, p.dataset.gplay); }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#gmSecModal') && !$('#gmSecModal').hidden){ e.preventDefault(); gmSecClose(); } });
function gmSecsHtml(){
  const words = GMF.q.trim().toLowerCase().split(/\s+/).filter(Boolean), f = GMF.f;
  const ok = x => (f === 'all' || f === x.sec || (f === 'vs' && !x.solo) || (f === 'solo' && x.solo) || (f === 'ready' && gmCan(x.id)))
    && words.every(w => (x.name + ' ' + x.blurb).toLowerCase().includes(w));
  const narrowed = words.length || f !== 'all';
  const html = GM_SECS.map(s => {
    // ready games first, then the rest in catalog order
    const list = GM_LIST.filter(x => x.sec === s.id && ok(x)).sort((a, b) => gmCan(b.id) - gmCan(a.id));
    if (!list.length) return '';
    // every game is drawn; gmFit() then shows as many as fit in one row (all of them when searching or filtering)
    const shown = list;
    return `<section class="gm-sec${narrowed ? ' all' : ''}"><div class="gm-sec-h"><h4>${esc(s.name)}</h4><span class="hint">${esc(s.sub)}</span>${!narrowed ? `<button class="link-btn" data-gm="more" data-s="${s.id}" hidden>See all ${list.length}</button>` : ''}</div>
      <div class="gm-grid">${shown.map(gmCardHtml).join('')}</div></section>`;
  }).join('');
  return html || '<p class="hint">No games match.</p>';
}

/* ---- picking what to play with (and the game's options) ---- */
const GM_LEN = {'boat-race': [['Short', 10], ['Normal', 15], ['Long', 25]], 'match': [['6 pairs', 6], ['8 pairs', 8], ['10 pairs', 10]], 'tug-of-war': [['Quick', 5], ['Normal', 7], ['Long', 10]]};
let gmPickFor = null;
function gmOpenPick(gameId){
  const g = guideById(gView); if (!g) return;
  gmPickFor = gameId || null;
  const x = gameId && gmGame(gameId), src = gmSources(g), sel = gmSel(g), lens = gameId && GM_LEN[gameId] && GM_LEN[gameId].length ? GM_LEN[gameId] : null, len = lens && (GM.opt[gameId] || lens[1][1]);
  let m = $('#gmPick'); if (!m){ m = document.createElement('div'); m.className = 'modal'; m.id = 'gmPick'; document.body.appendChild(m); }
  const row = s => `<label class="gm-src"><input type="checkbox" data-gsrc="${esc(s.key)}" ${sel.includes(s.key) ? 'checked' : ''}><span>${esc(s.title)}</span><small>${s.n}${s.kind === 'terms' ? ' terms' : ' Qs'} · ${esc(s.note)}</small></label>`;
  const quizzes = src.filter(s => s.kind !== 'terms'), terms = src.filter(s => s.kind === 'terms');
  m.innerHTML = `<div class="modal-card gm-pick" role="dialog" aria-modal="true" aria-label="Choose what to play with"><button class="x" data-gm="pickx" aria-label="Close">×</button>
    <div class="gm-pick-h">${x ? `<span class="gm-pick-art">${gmArt(x.art)}</span>` : ''}<div><b>${x ? esc(x.name) : 'Choose quizzes & terms'}</b><small class="hint">Pick what the questions come from. Mix as many as you like.</small></div></div>
    ${quizzes.length ? `<div class="gm-pick-sec"><div class="gm-pick-sh"><b>Practice quizzes</b><button class="link-btn" data-gm="selall" id="gmSelAll">Select all</button></div>${quizzes.map(row).join('')}</div>` : ''}
    ${terms.length ? `<div class="gm-pick-sec"><div class="gm-pick-sh"><b>From the guide</b></div>${terms.map(row).join('')}</div>` : ''}
    ${!src.length ? '<p class="hint">This guide has no quizzes or terms yet. Import a quiz in Practice quizzes, or add glossary terms (Term :: meaning) to the guide.</p>' : ''}
    ${lens ? `<div class="gm-pick-sec"><b class="gm-pick-lab">${gameId === 'match' ? 'Size' : gameId === 'tug-of-war' ? 'Rope length' : gameId === 'paper-planes' ? 'Flight time (seconds)' : gameId === 'swim-relay' ? 'Relay length' : 'Race length'}</b><div class="gm-lens">${lens.map(([l, v]) => `<button class="small-btn" data-glen="${v}" aria-pressed="${v === len}">${l} · ${v}</button>`).join('')}</div></div>` : ''}
    <div class="gm-pick-f"><small class="hint" id="gmPickN"></small><span class="g-bar-sp"></span><button class="small-btn" data-gm="pickx">Cancel</button>${x ? `<button class="small-btn accent" data-gm="go">${gameId === 'boat-race' ? 'Start race' : gameId === 'chess' ? 'Open chess' : 'Start'}</button>` : '<button class="small-btn accent" data-gm="pickx">Done</button>'}</div></div>`;
  m.hidden = false; gmPickCount();
}
function gmPickCount(){
  const g = guideById(gView), m = $('#gmPick'); if (!g || !m) return;
  const keys = [...m.querySelectorAll('[data-gsrc]:checked')].map(i => i.dataset.gsrc), n = gmPool(g, keys).length, x = gmPickFor && gmGame(gmPickFor);
  const need = gmPickFor === 'match' ? 6 : 4;
  m.querySelector('#gmPickN').textContent = `${n} question${n === 1 ? '' : 's'} and terms${x && !x.solo ? ` · you play ${gmPickFor === 'tug-of-war' ? '1 other player' : '3 other players'}` : ''}${n < need && x ? ` · pick at least ${need}` : ''}`;
  const go = m.querySelector('[data-gm="go"]'); if (go) go.disabled = n < need;
  const sa = m.querySelector('#gmSelAll'), qs = [...m.querySelectorAll('[data-gsrc^="q:"]')];
  if (sa) sa.textContent = qs.length && qs.every(i => i.checked) ? 'Unselect all' : 'Select all';
}
function gmClosePick(){ const m = $('#gmPick'); if (m) m.hidden = true; }
document.addEventListener('change', e => {
  const c = e.target.closest('#gmPick [data-gsrc]'); if (!c) return;
  const g = guideById(gView); if (!g) return;
  GM.sel[g.id] = [...$('#gmPick').querySelectorAll('[data-gsrc]:checked')].map(i => i.dataset.gsrc); gmSave(); gmPickCount();
});
document.addEventListener('click', e => {
  const m = e.target.closest('#gmPick'); if (!m) return;
  if (e.target === m){ gmClosePick(); renderGuides(); return; }
  const b = e.target.closest('[data-gm], [data-glen]'); if (!b) return;
  if (b.dataset.glen){ GM.opt[gmPickFor] = +b.dataset.glen; gmSave(); m.querySelectorAll('[data-glen]').forEach(x => x.setAttribute('aria-pressed', x === b)); return; }
  const a = b.dataset.gm, g = guideById(gView);
  if (a === 'pickx'){ gmClosePick(); renderGuides(); }
  else if (a === 'selall'){
    // Select all ticks every quiz; once they're all ticked it becomes Unselect all and clears them (and the mistake bank)
    const qs = [...m.querySelectorAll('[data-gsrc^="q:"]')], on = !qs.every(i => i.checked);
    m.querySelectorAll('[data-gsrc]').forEach(i => { if (i.dataset.gsrc.startsWith('q:')) i.checked = on; else if (i.dataset.gsrc === 'miss' && !on) i.checked = false; });
    GM.sel[g.id] = [...m.querySelectorAll('[data-gsrc]:checked')].map(i => i.dataset.gsrc); gmSave(); gmPickCount(); }
  else if (a === 'go'){ const id = gmPickFor; gmClosePick(); gmStart(g, id); }
});
// the tab's own controls
$('#page-guides').addEventListener('click', e => {
  const p = e.target.closest('[data-gplay]');
  // every game opens on its own start screen
  if (p){ const g = guideById(gView); if (g) gmStart(g, p.dataset.gplay); return; }
  const b = e.target.closest('#guidesBody [data-gm]'); if (!b) return;
  const a = b.dataset.gm;
  if (a === 'pick') gmOpenPick(null);
  else if (a === 'more') gmSecOpen(b.dataset.s);
  else if (a === 'daily'){ const g = guideById(gView); if (g) gmStart(g, 'daily-challenge', true); }
  else if (a === 'rand'){ const ids = Object.keys(GM_PLAYS).filter(x => x !== 'daily-challenge' && !gmNoDevice({id: x})), g = guideById(gView); if (g) gmStart(g, ids[Math.floor(Math.random() * ids.length)]); }
});
$('#page-guides').addEventListener('input', e => { if (e.target.id === 'gmSearch'){ GMF.q = e.target.value; $('#gmSecs').innerHTML = gmSecsHtml(); gmFit(); } });
$('#page-guides').addEventListener('change', e => { if (e.target.id === 'gmShow'){ GMF.f = e.target.value; $('#gmSecs').innerHTML = gmSecsHtml(); gmFit(); } });
// one full row per section: as many cards as the width holds (cards are at least 230px wide), and See all only when some don't fit
function gmFit(){
  const box = $('#gmSecs'); if (!box || !box.offsetWidth) return;
  box.querySelectorAll('.gm-sec').forEach(sec => {
    const grid = sec.querySelector('.gm-grid'), cards = [...grid.children], all = sec.classList.contains('all');
    const gap = parseFloat(getComputedStyle(grid).columnGap) || 14, cols = Math.max(1, Math.floor((grid.clientWidth + gap) / (230 + gap)));
    cards.forEach((c, k) => { c.hidden = !all && k >= cols; });
    const more = sec.querySelector('[data-gm="more"]'); if (more) more.hidden = all || cards.length <= cols;
  });
}
addEventListener('resize', () => { clearTimeout(gmFit.t); gmFit.t = setTimeout(gmFit, 80); });

/* ---- the stage every game plays on ---- */
let GMR = null;      // the game being played
function gmStart(g, id, replay, menu){
  if (gmNoDevice({id})){ toast(`${gmGame(id).name} doesn’t play on phones. Open it on a computer or a tablet.`); return; }
  gmEnd(true);
  const st = document.createElement('div'); st.id = 'gmStage'; st.className = 'gm-stage gm-' + id; st.setAttribute('role', 'dialog'); st.setAttribute('aria-label', gmGame(id).name);
  document.body.appendChild(st); document.body.classList.add('gm-on');
  // the calculator works in every game: a button in the corner (or Alt+C)
  if (typeof gsButton === 'function') gsButton();
  if (typeof calcToggle === 'function' && !$('#gmCalc')) document.body.insertAdjacentHTML('beforeend', '<button class="gm-calcbtn" id="gmCalc" title="Calculator (Alt+C)" aria-label="Calculator"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M8.5 7h7M8.5 11h1M12 11h1M15.5 11h0M8.5 14.5h1M12 14.5h1M8.5 18h1M12 18h1M15.5 14.5V18"/></svg></button>');
  GMR = {id, gid: g.id, pool: [], next: 0, log: [], timers: [], t0: Date.now(), done: false, len: 0};
  // every game opens on its own start screen (chess has its own); Play again goes straight in
  if (!replay && typeof GM_TITLE === 'object' && GM_TITLE[id] && menu !== 'setup') gmTitle(g, id, st, menu);   // a title and main menu first (js/gmtitle.js)
  else if (!replay && id !== 'chess') gmSetup(g, id, st); else gmPlay(g, id, st, replay);
}
function gmPlay(g, id, st, replay){
  const pool = gmPool(g, gmSel(g));
  if (pool.length < 4 && id !== 'chess' && id !== 'fill-the-timeline'){ gmSetup(g, id, st); return; }
  Object.assign(GMR, {pool, next: 0, log: [], t0: Date.now(), done: false, len: GM.opt[id] || (GM_LEN[id] && GM_LEN[id][1] ? GM_LEN[id][1][1] : 0)});
  GMR.replay = !!replay;
  if (GMR.fresh && GM_TITLE[id]) GM_TITLE[id].wipe(g);   // a new game replaces the saved one only now that it starts
  GMR.fresh = false; GMR.at = 'play'; if (typeof gtChrome === 'function') gtChrome();
  delete GMR.mood;   // the start scene's song ends; the game says which of its songs fits from here
  if (typeof gsWatch === 'function'){ GMR.sfx = gsWatch(st); if (id !== 'chess') gsPlay('start'); }
  GM_PLAYS[id]().start(GMR, st);
  if (typeof GMUS === 'object') GMUS.start(id);
}
/* ---- a game's start screen, in the game's own look: what it is, how to play, its options, and what to play with ---- */
const GM_HOW = {
  'boat-race': 'Each right answer paddles you forward. Three right in a row and a wave carries you one extra. There’s no timer: take your time. First across the line wins.',
  'match': 'Tap a card, then the card that goes with it: a term and its meaning, or a question and its answer. A wrong pair adds 2 seconds. Try to beat your best time.',
  'tug-of-war': 'You and another player answer at the same time. Each right answer pulls the flag a step your way; theirs pull it back. Drag it over your line to win, or have it on your side when the 2:30 runs out.',
};
const GM_FOES = {'tug-of-war': 1, 'turtle-vs-hare': 1, 'showdown': 1, 'monster-battle': 1, 'penalty-shootout': 1, 'sumo-push': 1, 'pirate-battle': 1};
const GM_XOPT = {};       // extra start-screen options per game
const gmXopt = (id, k) => { const o = (GM_XOPT[id] || []).find(x => x[0] === k); return GM.opt[id + ':' + k] || (o && o[3]); };
const gmFoes = id => gmXopt(id, 'n') ? gmXopt(id, 'n') - 1 : GM_FOES[id] != null ? GM_FOES[id] : gmGame(id).solo ? 0 : 3;
const gmHow = id => GM_HOW[id] || (typeof RC !== 'undefined' && RC[id] && RC[id].tip) || gmGame(id).blurb;
const gmLenLabel = id => id === 'match' ? 'Size' : id === 'tug-of-war' ? 'Rope length' : id === 'paper-planes' ? 'Flight time (seconds)' : id === 'swim-relay' ? 'Relay length' : id === 'showdown' ? 'Rounds' : id === 'sumo-push' ? 'Ring size' : gmGame(id).sec === 'races' ? 'Race length' : 'Length';
const gmNeed = id => id === 'match' ? 6 : 4;
// the quizzes and terms to play with, as ticks on the start screen (the same choice as the Games page)
function gmSrcHtml(g){
  const src = gmSources(g), sel = gmSel(g), qs = src.filter(s => s.kind === 'quiz'), all = qs.length && qs.every(s => sel.includes(s.key));
  if (!src.length) return '<p class="gs-none">This guide has no quizzes or terms yet. Import a quiz in Practice quizzes, or add glossary terms (Term :: meaning) to the guide.</p>';
  return `<div class="gs-srch"><b>Play with</b>${qs.length > 1 ? `<button class="gs-link" data-gsall>${all ? 'Unselect all' : 'Select all'}</button>` : ''}</div>
    <div class="gs-srcs">${src.map(s => `<label class="gs-src${sel.includes(s.key) ? ' on' : ''}"><input type="checkbox" data-gssrc="${esc(s.key)}" ${sel.includes(s.key) ? 'checked' : ''}><span>${esc(s.title)}</span><small>${s.n}${s.kind === 'terms' ? ' terms' : ' Qs'} · ${esc(s.note)}</small></label>`).join('')}</div>`;
}
// ticking a box (or Select all) updates the list where it is: drawing it again would scroll it back to the top
function gmSrcSync(g){
  const box = $('#gsSrc'); if (!box) return;
  const sel = gmSel(g), qs = gmSources(g).filter(s => s.kind === 'quiz');
  box.querySelectorAll('[data-gssrc]').forEach(i => { i.checked = sel.includes(i.dataset.gssrc); const l = i.closest('.gs-src'); if (l) l.classList.toggle('on', i.checked); });
  const a = box.querySelector('[data-gsall]'), on = qs.length && qs.every(s => sel.includes(s.key)); if (a) a.textContent = on ? (a.dataset.on || 'Unselect all') : (a.dataset.off || 'Select all');
}
// Games with a start scene of their own, set in the game's world (every reworked game gets one, in js/gmmenus.js). A
// scene uses the same controls as the start card (data-gslen, data-gsx, data-gssrc, data-gsall, data-gsgo, #gsSrc,
// #gsN), so picks, lengths and the question count work the same as everywhere else.
const GM_MENU = {};   // m(g) draws the scene; m.skip(g): go straight in; m.upd(st, n, g): after the picks change
// the quizzes and terms as things in a scene: o.ic is a small picture for each, o.all the words for taking all / none
function gmMenuSrc(g, o = {}){
  const src = gmSources(g), sel = gmSel(g), qs = src.filter(s => s.kind === 'quiz'), all = qs.length && qs.every(s => sel.includes(s.key));
  if (!src.length) return '<p class="gm-mnone">This guide has no quizzes or terms yet. Import a quiz in Practice quizzes, or add glossary terms (Term :: meaning) to the guide.</p>';
  const [take, none] = o.all || ['Take them all', 'Put them all back'];
  return `${qs.length > 1 ? `<button class="gm-mall" data-gsall data-on="${esc(none)}" data-off="${esc(take)}">${esc(all ? none : take)}</button>` : ''}
    <div class="gm-msrcs">${src.map(s => `<label class="gs-src gm-msrc${sel.includes(s.key) ? ' on' : ''}"><input type="checkbox" data-gssrc="${esc(s.key)}" ${sel.includes(s.key) ? 'checked' : ''}><span class="gm-mic" aria-hidden="true">${o.ic || ''}</span><span class="gm-mtx"><b>${esc(s.title)}</b><small>${s.n}${s.kind === 'terms' ? ' terms' : ' questions'} · ${esc(s.note)}</small></span></label>`).join('')}</div>`;
}
function gmSetup(g, id, st){
  // a game with a saved game in progress can go straight back to it (m.skip), if there are enough questions
  if (GMR){ GMR.at = 'setup'; if (typeof gtChrome === 'function') gtChrome(); }
  if (GM_MENU[id]){ const m = GM_MENU[id];
    if (m.skip && !(GMR && GMR.fresh) && m.skip(g) && gmPool(g, gmSel(g)).length >= gmNeed(id)){ gmPlay(g, id, st); return; }
    st.innerHTML = m(g); gmSetupCount();
    // the scene has its own song (the game's 'menu' track), playing until the game starts
    if (GMR && GM_MUSIC[id] && GM_MUSIC[id].menu && typeof GMUS === 'object'){ GMR.mood = () => 'menu'; if (GMUS.playing() !== 'menu') GMUS.start(id); }
    return; }
  const x = gmGame(id), lens = GM_LEN[id] && GM_LEN[id].length ? GM_LEN[id] : null, len = lens && (GM.opt[id] || lens[1][1]), foes = gmFoes(id), rec = GM.rec[id];
  st.innerHTML = `<div class="gs-wrap"><div class="gs-head"><button class="rc-back gs-back" data-gx="leave">← Back to games</button></div>
    <div class="gs-card"><div class="gs-art"><div class="gs-art-bg" aria-hidden="true">${gmArt(x.art).replace('<svg', '<svg preserveAspectRatio="none"')}</div>${gmArt(x.art)}</div>
      <div class="gs-body"><h2>${esc(x.name)}</h2><p class="gs-blurb">${esc(x.blurb)}</p>
        <div class="gs-how"><b>How to play</b><span>${gmHow(id)}</span></div>
        ${(GM_XOPT[id] || []).map(([k, lab, opts, def]) => { const cur = GM.opt[id + ':' + k] || def; return `<div class="gs-opt"><b>${lab}</b><div class="gs-lens">${opts.map(([l, v, sm]) => `<button class="gs-len${v === cur ? ' on' : ''}" data-gsx="${k}" data-v="${v}" aria-pressed="${v === cur}"><b>${esc(l)}</b><small>${esc(String(sm != null ? sm : v))}</small></button>`).join('')}</div></div>`; }).join('')}
        ${lens ? `<div class="gs-opt"><b>${gmLenLabel(id)}</b><div class="gs-lens">${lens.map(([l, v]) => `<button class="gs-len${v === len ? ' on' : ''}" data-gslen="${v}" aria-pressed="${v === len}"><b>${esc(l.replace(/ · .*/, ''))}</b><small>${v}</small></button>`).join('')}</div></div>` : ''}
        <div class="gs-opt" id="gsSrc">${gmSrcHtml(g)}</div>
        <div class="gs-foot"><span class="gs-who">${foes ? `You’ll play ${foes === 1 ? 'another player' : `${foes} other players`} near your rating.` : 'Solo: just you, going for your best.'}${rec && rec.plays ? ` · Played ${rec.plays} time${rec.plays === 1 ? '' : 's'}` : ''}</span><span class="g-bar-sp"></span><small class="gs-n" id="gsN"></small><button class="rc-go gs-go" data-gsgo>${x.sec === 'races' ? 'Start race' : 'Start'}</button></div>
      </div></div></div>`;
  gmSetupCount();
}
function gmSetupCount(){
  const r = GMR, st = $('#gmStage'); if (!r || !st || !st.querySelector('[data-gsgo]')) return;
  const g = guideById(r.gid), n = gmPool(g, gmSel(g)).length, need = gmNeed(r.id);
  const el = st.querySelector('#gsN'); el.textContent = n < need ? (el.dataset.few || 'Pick at least # questions').replace('#', need) : `${n} ${el.dataset.unit || 'questions ready'}`;
  const go = st.querySelector('[data-gsgo]'); go.disabled = n < need; go.classList.toggle('off', n < need);   // a door in a scene can't be disabled, so it's marked off
  // a scene can show the count its own way too (Kingdom's fog grows with your questions)
  if (GM_MENU[r.id] && GM_MENU[r.id].upd) GM_MENU[r.id].upd(st, n, g);
}
document.addEventListener('change', e => {
  const c = e.target.closest('#gmStage [data-gssrc]'); if (!c || !GMR) return;
  const g = guideById(GMR.gid); GM.sel[g.id] = [...$('#gmStage').querySelectorAll('[data-gssrc]:checked')].map(i => i.dataset.gssrc); gmSave();
  gmSrcSync(g); gmSetupCount();
});
document.addEventListener('click', e => {
  if (!GMR || !e.target.closest('#gmStage')) return;
  const g = guideById(GMR.gid), st = $('#gmStage');
  const xo = e.target.closest('[data-gsx]'); if (xo){ GM.opt[GMR.id + ':' + xo.dataset.gsx] = isNaN(+xo.dataset.v) ? xo.dataset.v : +xo.dataset.v; gmSave(); st.querySelectorAll(`[data-gsx="${xo.dataset.gsx}"]`).forEach(b => { const on = b === xo; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); gmSetup(g, GMR.id, st); return; }
  const l = e.target.closest('[data-gslen]'); if (l){ GM.opt[GMR.id] = +l.dataset.gslen; gmSave(); st.querySelectorAll('[data-gslen]').forEach(b => { const on = b === l; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); return; }
  if (e.target.closest('[data-gsall]')){ const src = gmSources(g), qs = src.filter(s => s.kind === 'quiz').map(s => s.key), sel = gmSel(g), all = qs.every(k => sel.includes(k));
    GM.sel[g.id] = all ? sel.filter(k => !qs.includes(k) && k !== 'miss') : [...new Set(sel.concat(qs))]; gmSave(); gmSrcSync(g); gmSetupCount(); return; }
  const go = e.target.closest('[data-gsgo]'); if (go && !go.classList.contains('off')) gmPlay(g, GMR.id, st);
});
// a start that's part of the picture (a gate, a door) works from the keyboard too
document.addEventListener('keydown', e => { const go = (e.key === 'Enter' || e.key === ' ') && e.target.closest && e.target.closest('#gmStage [data-gsgo][role=button]'); if (go && go.tagName !== 'BUTTON'){ e.preventDefault(); go.dispatchEvent(new MouseEvent('click', {bubbles: true})); } });
// shuffle a question's choices (skipping True/False) so the right answer doesn't stay in the same slot
function gmShuffleQ(q){
  if (!q || !q.ch || q.ch.length <= 2 || q.ch.every(c => /^(true|false)$/i.test(gmPlain(c)))) return q;
  const ord = gmShuffle(q.ch.map((_, i) => i));
  return {...q, ch: ord.map(i => q.ch[i]), ok: ord.indexOf(q.ok), wn: q.wn ? ord.map(i => q.wn[i] || '') : null};
}
// the next question from the pool (it goes round again when it runs out)
function gmNextQ(){ const r = GMR; if (r.next >= r.pool.length){ r.pool = gmShuffle(r.pool); r.next = 0; } const q = r.pool[r.next++]; gmSeen(q); return gmShuffleQ(q); }
function gmEvery(fn, ms){ const t = setInterval(fn, ms); GMR.timers.push(() => clearInterval(t)); }
function gmLater(fn, ms){ const r = GMR, t = setTimeout(() => { if (GMR === r) fn(); }, ms); r.timers.push(() => clearTimeout(t)); }
// you answered: keep a log for the results and count it toward the quiz question
function gmRecord(q, pick){
  const ok = pick === q.ok; GMR.log.push({q, pick, ok});
  // a right answer: the crowd and the world react (fans jump, flags wave)
  if (ok){ const st = document.getElementById('gmStage'); if (st){ st.classList.remove('cheer'); void st.offsetWidth; st.classList.add('cheer'); clearTimeout(gmRecord.t); gmRecord.t = setTimeout(() => st.classList.remove('cheer'), 1700); } }
  if (q.src) try { recordAnswer(q.src, ok); } catch(e){}
  if (typeof gsAnswer === 'function') gsAnswer(ok);
  return ok;
}
function gmEnd(silent){
  const r = GMR; if (!r) return;
  gmSave(); if (typeof gtClean === 'function') gtClean();
  r.timers.forEach(f => f()); GMR = null;
  if (typeof GMUS === 'object') GMUS.stop();
  if (r.log.some(l => l.q.src)) try { saveGuides(); } catch(e){}
  const st = $('#gmStage'); if (st) st.remove(); document.body.classList.remove('gm-on'); const cb = $('#gmCalc'); if (cb) cb.remove(); const sb = $('#gmSfx'); if (sb) sb.remove(); if (typeof gsPanel === 'function') gsPanel(true); if (r.sfx) r.sfx.disconnect();
  if (!silent && gView && typeof renderGuides === 'function') renderGuides();
}
function gmRec(id, fn){ const r = GM.rec[id] || (GM.rec[id] = {plays: 0}); r.plays++; fn(r); gmSave(); }
document.addEventListener('keydown', e => {
  if (!GMR) return;
  // keys typed into the calculator belong to it
  if (e.target.closest && e.target.closest('.calc')) return;
  if (e.key === 'Escape'){ if (document.querySelector('.calc:not([hidden])')) return; e.preventDefault(); gmEnd(); return; }
  // answers are clicked or tapped, never typed; Enter only goes on
  const st = $('#gmStage');
  if (e.key === 'Enter'){ const n = st.querySelector('[data-gnext]'); if (n){ e.preventDefault(); n.click(); } }
});
document.addEventListener('click', e => {
  if (!e.target.closest('#gmStage')) return;
  const b = e.target.closest('[data-gx]'); if (!b) return;
  const a = b.dataset.gx;
  // the setup scene's back button returns to the title, in a game that has one
  if (a === 'leave' && GMR.at === 'setup' && typeof GM_TITLE === 'object' && GM_TITLE[GMR.id]) gtFade(() => gmStart(guideById(GMR.gid), GMR.id, false, true));
  else if (a === 'leave' || a === 'done') gmEnd();
  else if (a === 'again'){ const g = guideById(GMR.gid), id = GMR.id; gmStart(g, id, true); }
  else if (a === 'copy') gmCopyResults(b);
});

/* ---- copying a game's results as plain text, like a quiz's: to paste into Claude or anywhere else ---- */
function gmResultsText(box){
  const r = GMR; if (!r) return '';
  const g = guideById(r.gid), meta = (typeof GM_LIST !== 'undefined' && GM_LIST.find(x => x.id === r.id)) || {}, P = s => gmPlain(String(s == null ? '' : s)).replace(/\s*\n\s*/g, ' / ').trim();
  const flat = el => el ? el.innerText.replace(/\s*\n\s*/g, ' · ').replace(/\s+/g, ' ').trim() : '';
  const log = r.log || [], right = log.filter(l => l.ok).length;
  const head = box && box.querySelector('h2, h3'), sub = head && head.nextElementSibling && head.nextElementSibling.tagName === 'P' ? head.nextElementSibling : null;
  const L = [`Game results: ${meta.name || r.id}`, g ? `Study guide: ${g.title}${g.cls ? ` (${g.cls})` : ''}` : '', head ? `Result: ${flat(head)}${sub ? ` (${flat(sub)})` : ''}` : '',
    log.length ? `Questions: ${right}/${log.length} right (${Math.round(right / log.length * 100)}%)` : 'Questions: none answered',
    `Played: ${new Date().toLocaleString(undefined, {month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit'})}`].filter(Boolean);
  const rows = box ? [...box.querySelectorAll('ol li')] : [];
  if (rows.length) L.push('', 'Standings:', ...rows.map(li => `- ${[...li.children].filter(e => !e.matches('.gm-av, .gm-avb, svg, img') && !e.querySelector('.gm-av')).map(e => e.textContent.replace(/\s+/g, ' ').trim()).filter(Boolean).join(' · ')}`));
  const reviews = [...new Set(log.filter(l => !l.ok && l.q.review).map(l => P(l.q.review)))];
  if (reviews.length) L.push('', 'What to review:', ...reviews.map(t => `- ${t}`));
  if (log.length){
    L.push('', 'Questions:');
    log.forEach((l, i) => { const q = l.q, ch = q.ch || [];
      L.push('', `${i + 1}. [${l.ok ? 'RIGHT' : 'WRONG'}] ${P(q.q)}${q.tag ? `  (from: ${P(q.tag)})` : ''}`);
      if (ch.length > 1) L.push(`   Choices: ${ch.map((c, k) => `${'ABCDEFGH'[k]}) ${P(c)}`).join('  ')}`);
      L.push(`   My answer: ${l.pick == null || l.pick < 0 ? (l.ok ? P(ch[q.ok]) : '(no answer, or ran out of time)') : P(ch[l.pick])}`);
      if (!l.ok){ L.push(`   Correct answer: ${P(ch[q.ok])}`); if (q.review) L.push(`   Review: ${P(q.review)}`); }
    });
  }
  return L.join('\n') + '\n';
}
function gmCopyResults(b){
  const box = b.parentElement && b.parentElement.parentElement, t = gmResultsText(box); if (!t) return;
  const fallback = () => { let ta = box.querySelector('.gm-copybox textarea'); if (!ta){ box.insertAdjacentHTML('beforeend', '<div class="gm-copybox"><p class="hint">Copying isn’t allowed here. Select the text below and copy it yourself.</p><textarea readonly></textarea></div>'); ta = box.querySelector('.gm-copybox textarea'); } ta.value = t; ta.focus(); ta.select(); toast('Select the text and copy it.'); };
  try { navigator.clipboard.writeText(t).then(() => { toast('Results copied. Paste them anywhere.'); b.textContent = 'Copied ✓'; setTimeout(() => { b.textContent = 'Copy results'; }, 1800); }, fallback); } catch(e){ fallback(); }
}

// what you missed, for the results (with what to review)
function gmMissedHtml(log, cls){
  const miss = [], seen = new Set();
  log.filter(l => !l.ok).forEach(l => { const k = normAns(l.q.q); if (!seen.has(k)){ seen.add(k); miss.push(l); } });
  if (!miss.length) return `<p class="gm-allright ${cls || ''}">No misses. Every answer was right.</p>`;
  return `<div class="gm-miss ${cls || ''}"><b>To go over (${miss.length})</b>${miss.slice(0, 12).map(l => `<div class="gm-miss-i"><span class="gm-miss-q">${qInline(l.q.q)}</span>
    <span>${l.pick == null || l.pick < 0 ? GMR && GMR.id === 'flower-hangman' ? 'Didn’t get it' : 'Ran out of time' : `You said: ${qInline(l.q.ch[l.pick])}`} · Right: <b>${qInline(l.q.ch[l.q.ok])}</b></span>
    ${l.q.why ? `<small>${qInline(l.q.why)}</small>` : ''}${l.q.review ? `<small class="gm-rev">Review: ${qInline(l.q.review)}</small>` : ''}</div>`).join('')}${miss.length > 12 ? `<small class="hint">and ${miss.length - 12} more</small>` : ''}</div>`;
}
// feedback after an answer: why it's right, why your pick was wrong, and what to review
function gmFeedHtml(q, pick){
  const ok = pick === q.ok;
  if (ok) return `<b class="gm-ok">Right!</b> ${q.why ? qInline(q.why) : `It’s <b>${qInline(String(q.ch[q.ok]).replace(/^(The|A|An) /, w => w.toLowerCase()))}</b>${/[.!?]$/.test(String(q.ch[q.ok]).trim()) ? '' : '.'}`}`;
  const wn = pick != null && pick >= 0 && q.wn && q.wn[pick];
  // don't say the same thing twice when "Why not" and "Why" match
  const why = q.why && (!wn || normAns(q.why) !== normAns(wn)) ? q.why : '';
  return `<b class="gm-no">${pick == null || pick < 0 ? 'Out of time.' : 'Not quite.'}</b> The answer is <b>${qInline(q.ch[q.ok])}</b>${/[.!?]$/.test(String(q.ch[q.ok]).trim()) ? '' : '.'}${wn ? ` ${qInline(wn)}` : ''}${why ? ` ${qInline(why)}` : ''}${q.review ? ` <span class="gm-rev">Review: ${qInline(q.review)}${/[.!?]$/.test(String(q.review).trim()) ? '' : '.'}</span>` : ''}`;
}

/* =========================================================================================
   Boat race: the harbor. Four boats, four lanes. Each right answer paddles you forward; three in a row and a wave
   carries you one extra. The first boat across the line wins. Every question has a wind timer.
   ========================================================================================= */
const gmBoat = (() => {
  const COLS = ['#ffd34d', '#ff7a45', '#7dc36b', '#c4b8ff'], TAGC = ['#ffe48a', '#2a1206', '#c8f2c0', '#e4ddff'], LANE_Y = [180, 240, 300, 358];
  const X0 = 190, X1 = 1236, WIND = 20;
  // a little racing sailboat: hull with a stripe and portholes, a wooden mast, a billowing mainsail with its lane
  // number, a jib and a pennant, sitting on its own reflection
  const SHADE = ['#c99a12', '#c8481a', '#4c8f3f', '#8a7ad6'];
  const boat = (c, i) => `<g class="gm-bt" data-lane="${i}" style="transform: translate(${X0}px, ${LANE_Y[i]}px)"><g class="gm-bt-bob" style="animation-delay:${-i * .7}s">
    <path d="M-50 40 q10 -6 20 0 q10 6 20 0" class="gm-wake" stroke="#fff" stroke-width="3" fill="none" opacity="0"/>
    <ellipse cx="44" cy="54" rx="50" ry="5" fill="#062a6e" opacity=".35"/>
    <path d="M44 -24 V30" stroke="#6b4220" stroke-width="4.5" stroke-linecap="round"/><path d="M44 -24 V30" stroke="#a8723f" stroke-width="2"/>
    <path d="M46 -24 L62 -20 L46 -16Z" fill="${c}" stroke="#1b2a4a" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M48 -19 Q82 0 84 24 H48Z" fill="#fff" stroke="#1b2a4a" stroke-width="2.5" stroke-linejoin="round"/><path d="M48 -10 Q72 4 76 24 H66 Q64 8 48 -2Z" fill="#dfe8f5"/><path d="M48 4 Q66 10 70 24 M48 13 Q60 16 62 24" stroke="#c4d2e6" stroke-width="1.5" fill="none"/>
    <circle cx="66" cy="12" r="7.5" fill="${c}" stroke="#1b2a4a" stroke-width="1.5"/><text x="66" y="16" text-anchor="middle" font-family="'Archivo Black',sans-serif" font-size="10" fill="#1b2a4a">${i + 1}</text>
    <path d="M41 -14 Q18 6 10 25 H41Z" fill="#f4f7fc" stroke="#1b2a4a" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M-6 28 H94 Q90 44 76 51 H14 Q0 45 -6 28Z" fill="${c}" stroke="#1b2a4a" stroke-width="3" stroke-linejoin="round"/>
    <path d="M2 41 Q8 48 14 51 H76 Q86 47 89 41Z" fill="${SHADE[i]}"/><path d="M-2 35 H91" stroke="#fff" stroke-width="3"/>
    ${[24, 40, 56].map(x => `<circle cx="${x}" cy="42" r="2.6" fill="#1b2a4a"/><circle cx="${x - .8}" cy="41.2" r=".9" fill="#fff"/>`).join('')}
    <path d="M-4 28 H93" stroke="#1b2a4a" stroke-width="1.5" opacity=".5"/><path d="M90 30 q8 4 10 12" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round" opacity=".9"/></g></g>`;
  // the harbor: sky, hills with a little town, a lighthouse, buoy ropes between the lanes, a start dock and a finish arch
  const scene = () => `<svg class="gm-sea" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs><linearGradient id="btSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5fb8f5"/><stop offset="1" stop-color="#c8ecff"/></linearGradient>
        <linearGradient id="btSea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a8fe8"/><stop offset=".25" stop-color="#1e6fd9"/><stop offset="1" stop-color="#1450b8"/></linearGradient>
        <radialGradient id="btSun"><stop offset=".55" stop-color="#ffe9a0"/><stop offset="1" stop-color="#ffe9a0" stop-opacity="0"/></radialGradient></defs>
      <rect width="1440" height="420" fill="url(#btSky)"/><circle cx="1180" cy="78" r="80" fill="url(#btSun)"/><circle cx="1180" cy="78" r="38" fill="#fff3c0"/>
      ${[[250, 62, 1], [880, 92, .8], [560, 40, .6]].map(([x, y, k]) => `<g transform="translate(${x} ${y}) scale(${k})"><g class="gm-bt-cloud"><ellipse cx="0" cy="8" rx="78" ry="16" fill="#dcefff"/><ellipse cx="-30" cy="0" rx="36" ry="20" fill="#fff"/><ellipse cx="14" cy="-8" rx="40" ry="26" fill="#fff"/><ellipse cx="50" cy="2" rx="28" ry="16" fill="#fff"/></g></g>`).join('')}
      <g class="rc-birds"><g stroke="#2a3a5a" stroke-width="2.5" fill="none" stroke-linecap="round"><path class="rc-wing" d="M640 120 q7 -7 14 0 q7 -7 14 0"/><path class="rc-wing" style="animation-delay:-.2s" d="M700 104 q5 -5 10 0 q5 -5 10 0"/><path class="rc-wing" style="animation-delay:-.4s" d="M420 132 q6 -6 12 0 q6 -6 12 0"/></g></g>
      <path d="M0 132 Q120 96 240 118 Q360 84 520 112 Q680 92 820 116 Q980 80 1140 110 Q1300 90 1440 108 V172 H0Z" fill="#a8cfe0" opacity=".8"/>
      <path d="M0 146 Q140 114 300 134 Q440 112 600 140 Q760 122 900 142 Q1060 112 1220 136 Q1340 120 1440 128 V172 H0Z" fill="#8cc79a"/>
      <path d="M0 158 Q130 136 270 150 Q420 136 580 156 Q740 146 900 158 Q1060 140 1220 154 Q1340 146 1440 150 V172 H0Z" fill="#5fae7a"/>
      ${(() => { const H = [[18, 30, 34, '#f2c9a0', '#b3473a'], [50, 26, 44, '#fff3d6', '#3d5a8a'], [80, 34, 30, '#9fd3c7', '#b3473a'], [116, 24, 40, '#ffd38a', '#5a4a6a'], [154, 30, 28, '#f7a9a0', '#3d5a8a'], [206, 28, 36, '#c9e4ff', '#b3473a'], [238, 22, 26, '#fff', '#5a4a6a']];
        return H.map(([x, w, h, c, rf], k) => { const y = 168 - h; return `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" stroke="#2a3a5a" stroke-width="1.5"/><rect x="${x + w * .5}" y="${y}" width="${w * .5}" height="${h}" fill="#000" opacity=".07"/>
          <path d="M${x - 3} ${y + 1} L${x + w / 2} ${y - w * .45} L${x + w + 3} ${y + 1}Z" fill="${rf}" stroke="#2a3a5a" stroke-width="1.5" stroke-linejoin="round"/><path d="M${x + w / 2} ${y - w * .45} L${x + w + 3} ${y + 1} H${x + w / 2}Z" fill="#000" opacity=".15"/>
          ${k % 2 ? `<rect x="${x + w * .66}" y="${y - w * .4}" width="4" height="${w * .25}" fill="#8a4a3a" stroke="#2a3a5a" stroke-width="1"/>` : ''}
          ${Array.from({length: h > 32 ? 2 : 1}, (_, rr) => [.22, .62].map(f => `<rect x="${x + w * f}" y="${y + 6 + rr * 14}" width="${w * .18}" height="7" fill="#ffe9a0" stroke="#2a3a5a" stroke-width="1"/><path d="M${x + w * f + w * .09} ${y + 6 + rr * 14} v7" stroke="#2a3a5a" stroke-width=".8"/>`).join('')).join('')}
          <rect x="${x + w * .4}" y="${168 - 10}" width="${w * .2}" height="10" fill="#6b4220" stroke="#2a3a5a" stroke-width="1"/></g>`; }).join('')
          + `<g transform="translate(186 98)"><rect x="0" y="22" width="16" height="48" fill="#fff" stroke="#2a3a5a" stroke-width="1.5"/><path d="M-2 23 L8 -4 L18 23Z" fill="#3d5a8a" stroke="#2a3a5a" stroke-width="1.5"/><path d="M8 -4 V-14 M4 -10 H12" stroke="#2a3a5a" stroke-width="1.5"/><circle cx="8" cy="34" r="4" fill="#ffe9a0" stroke="#2a3a5a" stroke-width="1"/><rect x="5" y="56" width="6" height="14" fill="#6b4220"/></g>`
          + [[44, 150], [146, 152], [270, 150]].map(([x, y]) => `<g transform="translate(${x} ${y})"><rect x="-1.5" y="6" width="3" height="12" fill="#6b4220"/><circle r="9" fill="#3d8a2a"/><circle cx="-4" cy="-3" r="4" fill="#5fae7a"/></g>`).join(''); })()}
      <g transform="translate(1300 40)"><path d="M-16 132 L-10 22 H10 L16 132Z" fill="#fff" stroke="#2a3a5a" stroke-width="2"/><path d="M-14 58 L-12 44 H12 L14 58Z M-13 98 L-12 84 H12 L13 98Z" fill="#e5383b"/><rect x="-18" y="14" width="36" height="8" fill="#2a3a5a"/><rect x="-11" y="-6" width="22" height="20" fill="#ffe9a0" stroke="#2a3a5a" stroke-width="2"/><path d="M-14 -6 L0 -20 L14 -6Z" fill="#e5383b" stroke="#2a3a5a" stroke-width="2"/><path class="gm-bt-beam" d="M11 4 L140 -26 L140 34Z" fill="#fff3c0" opacity=".45"/></g>
      <rect y="172" width="1440" height="248" fill="url(#btSea)"/><path d="M0 172 H1440" stroke="#bfe6ff" stroke-width="3" opacity=".7"/>
      <g class="gm-bt-glints" fill="#fff" opacity=".6">${Array.from({length: 16}, (_, k) => `<rect x="${(k * 397) % 1400 + 20}" y="${180 + (k * 131) % 230}" width="${10 + k % 3 * 6}" height="2.5" rx="1"/>`).join('')}</g>
      ${[252, 311, 370].map(y => `<path d="M172 ${y} H1330" stroke="#fff" stroke-width="1.5" opacity=".5"/>${Array.from({length: 24}, (_, k) => `<circle cx="${190 + k * 48}" cy="${y}" r="4.5" fill="${k % 2 ? '#fff' : '#e5383b'}" stroke="#1b2a4a" stroke-width="1"/>`).join('')}`).join('')}
      <g><rect x="150" y="172" width="22" height="248" fill="#a8723f" stroke="#6b4220" stroke-width="3"/>${[172, 220, 268, 316, 364].map(y => `<path d="M150 ${y + 24} H172" stroke="#6b4220" stroke-width="2"/>`).join('')}<path d="M174 172 V420" stroke="#fff" stroke-width="3" stroke-dasharray="10 8" opacity=".8"/></g>
      <g transform="translate(1330 0)"><rect x="-6" y="120" width="12" height="300" fill="#e9edf3" stroke="#2a3a5a" stroke-width="2"/><rect x="26" y="120" width="12" height="300" fill="#e9edf3" stroke="#2a3a5a" stroke-width="2"/>
        <rect x="-14" y="112" width="60" height="34" rx="4" fill="#fff" stroke="#2a3a5a" stroke-width="2.5"/>${Array.from({length: 12}, (_, k) => `<rect x="${-11 + (k % 6) * 9}" y="${115 + Math.floor(k / 6) * 14}" width="9" height="14" fill="${(k + Math.floor(k / 6)) % 2 ? '#15171c' : '#fff'}"/>`).join('')}
        <path d="M6 172 V420" stroke="#fff" stroke-width="8"/>${Array.from({length: 13}, (_, k) => `<rect x="${k % 2 ? 2 : 10}" y="${172 + k * 20}" width="8" height="20" fill="#15171c"/>`).join('')}</g>
      ${COLS.map(boat).join('')}</svg>`;
  let R0, ST;
  function start(r, st){
    R0 = r; ST = st;
    const bots = gmBots(3);
    // lanes: a player, you, then two more
    r.ps = [bots[0], {me: true, name: 'You'}, bots[1], bots[2]].map((p, i) => ({...p, lane: i, pos: 0, streak: 0, fin: 0, right: 0}));
    r.right = 0; r.asked = 0;
    st.innerHTML = `<div class="gm-bt-top">${scene()}
        <div class="gm-bt-hud"><button class="gm-bt-back" data-gx="leave">← Back to shore</button><span class="g-bar-sp"></span>
          <div class="gm-bt-score"><span class="gm-ring"></span><b id="gbRight">0/0</b><small>right</small></div><div class="gm-bt-place" id="gbPlace">1st place</div></div>
        <div class="gm-bt-tags">${r.ps.map((p, i) => `<span class="gm-bt-tag${p.me ? ' me' : ''}" style="top:${(LANE_Y[i] + 4) / 4.2}%;--c:${p.me ? COLS[1] : 'rgba(10,40,90,.75)'};--t:${TAGC[i]}">${p.me ? 'You' : `<button data-bot="${p.w}">${esc(p.name)}</button>`}</span>`).join('')}</div>
      </div>
      <div class="gm-bt-main"><div class="gm-bt-sign"><div class="gm-bt-posts"><i></i><i></i></div>
          <div class="gm-bt-board"><div class="gm-bt-bh"><span id="gbTag"></span><span class="gm-wind" hidden><span id="gbWind"></span><b id="gbSec"></b></span></div><p id="gbQ"></p></div></div>
        <div class="gm-bt-ans" id="gbAns"></div>
        <div class="gm-bt-foot"><div class="gm-bt-wave" id="gbWave"></div><div class="gm-bt-msg" id="gbMsg"><svg viewBox="0 0 24 40" width="16" height="28" aria-hidden="true"><rect x="8" y="0" width="8" height="6" rx="1" fill="#a8723f"/><path d="M8 6 h8 v6 q6 4 6 12 v12 q0 4 -4 4 h-12 q-4 0 -4 -4 v-12 q0 -8 6 -12z" fill="#7dd3c7" opacity=".9"/><rect x="6" y="20" width="12" height="10" rx="1" fill="#fbf4e4"/></svg><span id="gbFeed">First to ${r.len} wins. Three right in a row and a wave carries you further.</span></div></div>
      </div>`;
    r.ps.forEach(p => { if (!p.me) gmLater(() => botTurn(p), gmBotDelay(p) + 600); });
    ask(); draw();
    gmEvery(tick, 250);
  }
  function ask(){
    const r = R0; if (r.done) return;
    r.q = gmNextQ(); r.qAt = Date.now(); r.locked = false; r.asked++;
    ST.querySelector('#gbTag').textContent = r.q.tag.toUpperCase();
    ST.querySelector('#gbQ').innerHTML = qInline(r.q.q);
    ST.querySelector('#gbAns').innerHTML = r.q.ch.map((c, i) => `<button class="gm-bt-a" data-gans="${i}"><span class="gm-ring sm">${'ABCD'[i]}</span><span>${qInline(c)}</span></button>`).join('');
    tick();
  }
  function tick(){
    const r = R0; if (!r || r.done || r.locked) return;
    // no question timer in races: take your time
  }
  function move(p, ok){
    if (p.fin) return;
    if (ok){ p.right++; p.streak++; p.pos++; if (p.streak === 3){ p.pos++; p.streak = 0; p.wave = Date.now(); } }
    else p.streak = 0;
    if (p.pos >= R0.len){ p.pos = R0.len; p.fin = Date.now() + Math.random(); }
  }
  function botTurn(p){
    const r = R0; if (r.done || p.fin) return;
    move(p, Math.random() < p.acc); draw();
    if (!p.fin) gmLater(() => botTurn(p), gmBotDelay(p));
    else if (r.ps.filter(x => !x.me).every(x => x.fin)) feed(`<b class="gm-no">Everyone else is in.</b> Keep going to finish your race.`);
  }
  const me = () => R0.ps[1];
  function answer(i){
    const r = R0; if (r.locked || r.done) return; r.locked = true;
    const ok = gmRecord(r.q, i); if (ok) r.right++;
    ST.querySelectorAll('[data-gans]').forEach((b, k) => { b.disabled = true; if (k === r.q.ok) b.classList.add('right'); else if (k === i) b.classList.add('wrong'); });
    const before = place(); move(me(), ok); draw();
    if (ok && me().wave && Date.now() - me().wave < 100) gmEvent(ST, {icon: 'wave', kicker: 'Three in a row', title: 'Wave!', tone: 'info', text: 'It carries you one extra length.', ms: 1200});
    const ahead = r.ps.filter(p => !p.me && p.pos === me().pos + 1)[0];
    feed(gmFeedHtml(r.q, i) + (ok && me().streak === 2 && ahead ? ` One more right answer and a wave carries you past ${esc(ahead.name)}.` : '') + (ok && place() < before ? ` You moved up to ${gmOrd(place())}!` : ''));
    if (me().fin){ gmLater(finish, 900); return; }
    if (ok) gmLater(ask, 1100);
    else ST.querySelector('#gbAns').insertAdjacentHTML('beforeend', '<button class="gm-bt-next" data-gnext>Next question →</button>');
  }
  function feed(h){ ST.querySelector('#gbFeed').innerHTML = h; }
  // places: who finished first, then who's furthest along
  const order = () => R0.ps.slice().sort((a, b) => (a.fin && b.fin ? a.fin - b.fin : a.fin ? -1 : b.fin ? 1 : b.pos - a.pos || (a.me ? -1 : b.me ? 1 : 0)));
  const place = () => order().indexOf(me()) + 1;
  function draw(){
    const r = R0;
    r.ps.forEach(p => { const g = ST.querySelector(`.gm-bt[data-lane="${p.lane}"]`); if (!g) return;
      g.style.transform = `translate(${X0 + (X1 - X0) * p.pos / r.len}px, ${LANE_Y[p.lane]}px)`;
      g.querySelector('.gm-wake').setAttribute('opacity', p.wave && Date.now() - p.wave < 1500 ? 1 : .6 * Math.min(1, p.pos)); });
    ST.querySelector('#gbRight').textContent = `${r.right}/${r.log.length}`;
    ST.querySelector('#gbPlace').textContent = `${gmOrd(place())} place`;
    ST.querySelector('#gbWave').innerHTML = [0, 1, 2].map(k => `<svg viewBox="0 0 40 24" width="40" height="24" aria-hidden="true"><path d="M2 20 q8 -14 18 -6 q8 6 18 -10" stroke="${k < me().streak ? '#ffd34d' : 'rgba(255,255,255,.3)'}" stroke-width="4" fill="none" stroke-linecap="round"/></svg>`).join('') + `<span>${me().streak ? `${3 - me().streak} more for a wave` : 'Three right in a row for a wave'}</span>`;
  }
  function finish(){
    const r = R0; r.done = true;
    const ord = order(), pl = place(), secs = Math.round((Date.now() - r.t0) / 1000);
    gmRec('boat-race', x => { x.best = x.best ? Math.min(x.best, pl) : pl; if (pl === 1) x.wins = (x.wins || 0) + 1; });
    const flag = ['#ffd34d', '#dfe6ee', '#e0a368', '#9fb3c8'][pl - 1];
    ST.querySelector('.gm-bt-main').innerHTML = `<div class="gm-bt-res"><div class="gm-bt-pennant" style="--c:${flag}">${gmOrd(pl)}</div>
      <h2>${pl === 1 ? 'You won the race!' : pl === 2 ? 'So close! Second place.' : `You came ${gmOrd(pl)}.`}</h2>
      <p>${r.right} right out of ${r.log.length} · ${gmClock(secs)} on the water</p>
      <ol class="gm-bt-podium">${ord.map((p, k) => `<li class="${p.me ? 'me' : ''}"><span class="gm-pl">${gmOrd(k + 1)}</span>${p.me ? myAvatar('gm-av') : `<button data-bot="${p.w}" class="gm-avb">${gmAv(p)}</button>`}<b>${p.me ? 'You' : esc(p.name)}</b><small>${p.fin ? 'finished' : `${p.pos} of ${r.len}`}</small></li>`).join('')}</ol>
      ${gmMissedHtml(r.log, 'gm-bt-paper')}
      <div class="gm-bt-btns"><button class="gm-bt-back" data-gx="done">Back to shore</button><button class="gm-bt-back" data-gx="copy">Copy results</button><button class="gm-bt-go" data-gx="again">Race again</button></div></div>`;
  }
  ST = null;
  document.addEventListener('click', e => {
    if (!GMR || GMR.id !== 'boat-race' || !e.target.closest('#gmStage')) return;
    const a = e.target.closest('[data-gans]'); if (a){ answer(+a.dataset.gans); return; }
    if (e.target.closest('[data-gnext]')) ask();
  });
  return {start};
})();

/* =========================================================================================
   Match: a cork board of index cards. Pair each term with its meaning (or each question with its answer) as fast
   as you can. A wrong pair adds 2 seconds. Solo, against your best time.
   ========================================================================================= */
const gmMatch = (() => {
  const PINS = ['#e5383b', '#2f7de1', '#f2b705', '#3aa655', '#a05cd6'];
  let R0, ST;
  // things on the desk around the board (only on wide screens): a mug of cocoa, sticky notes, pencils, an eraser, paper clips
  const O = '#3b2a1a';
  const DESK = () => {
    const anim = !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    const steam = (x, d) => `<path d="M${x} 40 q-8 -10 0 -20 q8 -10 0 -20" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity="0">${anim ? `<animate attributeName="opacity" values="0;.6;0" dur="3s" begin="${d}s" repeatCount="indefinite"/><animateTransform attributeName="transform" type="translate" values="0 6;0 -8" dur="3s" begin="${d}s" repeatCount="indefinite"/>` : ''}</path>`;
    const mug = `<svg class="gm-mt-prop mug" viewBox="0 0 160 150" aria-hidden="true"><ellipse cx="70" cy="138" rx="56" ry="9" fill="#000" opacity=".22"/>${steam(56, 0)}${steam(76, 1.1)}${steam(94, 2.1)}
      <path d="M118 66 q30 0 30 28 q0 28 -34 26" stroke="${O}" stroke-width="16" fill="none"/><path d="M118 66 q30 0 30 28 q0 28 -34 26" stroke="#e5383b" stroke-width="10" fill="none"/>
      <path d="M22 50 H120 L114 126 Q113 136 102 136 H40 Q29 136 28 126Z" fill="#e5383b" stroke="${O}" stroke-width="3"/><ellipse cx="71" cy="50" rx="49" ry="12" fill="#c92d30" stroke="${O}" stroke-width="3"/><ellipse cx="71" cy="52" rx="42" ry="8" fill="#6b3a1e"/><ellipse cx="62" cy="51" rx="12" ry="3" fill="#a8693f"/>
      <path d="M40 70 V118" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".35"/><path d="M58 88 l8 -14 8 14 -8 14z" fill="#ffd34d" stroke="${O}" stroke-width="2" stroke-linejoin="round"/><path d="M80 88 l6 -10 6 10 -6 10z" fill="#fff" stroke="${O}" stroke-width="2" stroke-linejoin="round"/></svg>`;
    const notes = `<svg class="gm-mt-prop notes" viewBox="0 0 150 150" aria-hidden="true"><rect x="22" y="26" width="104" height="104" rx="3" fill="#000" opacity=".2" transform="rotate(-4 74 78) translate(4 6)"/>
      <rect x="22" y="26" width="104" height="104" rx="3" fill="#f7d54a" stroke="${O}" stroke-width="2" transform="rotate(8 74 78)"/><rect x="22" y="26" width="104" height="104" rx="3" fill="#ff9fc2" stroke="${O}" stroke-width="2" transform="rotate(3 74 78)"/>
      <g transform="rotate(-4 74 78)"><rect x="22" y="26" width="104" height="104" rx="3" fill="#fff27a" stroke="${O}" stroke-width="2"/><rect x="22" y="26" width="104" height="16" fill="#f2e05a"/>
        <path d="M52 66 l6 12 13 2 -10 9 3 13 -12 -7 -12 7 3 -13 -10 -9 13 -2z" fill="none" stroke="#2f7de1" stroke-width="3" stroke-linejoin="round"/><circle cx="96" cy="82" r="15" fill="none" stroke="#e5383b" stroke-width="3"/><circle cx="91" cy="79" r="2" fill="#e5383b"/><circle cx="101" cy="79" r="2" fill="#e5383b"/><path d="M89 88 q7 6 14 0" stroke="#e5383b" stroke-width="3" fill="none" stroke-linecap="round"/>
        <path d="M40 114 q14 -6 28 0 t28 0" stroke="#3aa655" stroke-width="3" fill="none" stroke-linecap="round"/></g></svg>`;
    const pencil = (c, y, r) => `<g transform="translate(75 ${y}) rotate(${r})"><rect x="-58" y="-8" width="96" height="16" fill="${c}" stroke="${O}" stroke-width="2.4"/><path d="M-58 -3 H38 M-58 3 H38" stroke="#000" opacity=".15" stroke-width="2"/><rect x="-72" y="-8" width="14" height="16" rx="3" fill="#ff9fc2" stroke="${O}" stroke-width="2.4"/><rect x="-60" y="-8" width="6" height="16" fill="#c9ccd4" stroke="${O}" stroke-width="2"/><path d="M38 -8 L60 0 L38 8Z" fill="#f3d3a0" stroke="${O}" stroke-width="2.4" stroke-linejoin="round"/><path d="M53 -2.5 L60 0 L53 2.5Z" fill="${O}"/></g>`;
    const pens = `<svg class="gm-mt-prop pens" viewBox="0 0 150 150" aria-hidden="true"><ellipse cx="75" cy="110" rx="62" ry="10" fill="#000" opacity=".18"/>${pencil('#ffd34d', 56, -24)}${pencil('#3aa655', 82, -12)}
      <g transform="translate(72 118) rotate(10)"><rect x="-26" y="-12" width="52" height="24" rx="5" fill="#ff8fb1" stroke="${O}" stroke-width="2.4"/><rect x="-26" y="-12" width="20" height="24" rx="5" fill="#8fd0ff" stroke="${O}" stroke-width="2.4"/></g></svg>`;
    const clip = (x, y, r, c) => `<path transform="translate(${x} ${y}) rotate(${r})" d="M-6 -22 V14 a8 8 0 0 0 16 0 V-18 a5 5 0 0 0 -10 0 V10" stroke="${c}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
    const clips = `<svg class="gm-mt-prop clips" viewBox="0 0 150 150" aria-hidden="true">${clip(44, 60, 20, '#2f7de1')}${clip(84, 72, -35, '#e5383b')}${clip(66, 104, 70, '#c9ccd4')}${clip(104, 108, 5, '#ffd34d')}</svg>`;
    return `<div class="gm-mt-desk" aria-hidden="true">${mug}${notes}${pens}${clips}</div>`;
  };
  function start(r, st){
    R0 = r; ST = st;
    // pairs: a term and its meaning, or a question and its right answer, kept short enough for a card
    const fits = q => gmPlain(q.pairL || q.q).length <= 150 && gmPlain(q.pairR || q.ch[q.ok]).length <= 150;
    // prefer pairs whose cards all read differently (no two "True" cards), when there are enough
    // in the pool's order (pairs you haven't had in a while first); the cards get shuffled on the board below
    const base = r.pool.filter(fits).length >= r.len ? r.pool.filter(fits) : r.pool.slice(), seenL = new Set(), seenR = new Set(), uniq = [];
    base.forEach(q => { const l = normAns(gmPlain(q.pairL || q.q)), rt = normAns(gmPlain(q.pairR || q.ch[q.ok])); if (!seenL.has(l) && !seenR.has(rt)){ seenL.add(l); seenR.add(rt); uniq.push(q); } });
    const picked = (uniq.length >= Math.min(r.len, base.length) ? uniq : uniq.concat(base.filter(q => !uniq.includes(q)))).slice(0, r.len);
    picked.forEach(gmSeen);
    r.pairs = picked.map((q, k) => ({k, q, l: q.pairL || q.q, rt: q.pairR || q.ch[q.ok], miss: 0, done: false}));
    r.cards = gmShuffle(r.pairs.flatMap(p => [{p: p.k, side: 'l'}, {p: p.k, side: 'r'}])).map((c, i) => ({...c, i, tilt: (Math.random() * 5 - 2.5).toFixed(1), pin: PINS[i % PINS.length]}));
    r.pen = 0; r.sel = null; r.wrong = 0;
    st.innerHTML = `<div class="gm-mt-wrap">${DESK()}<div class="gm-mt-head">
        <button class="gm-mt-tag" data-gx="leave">← Pack up</button>
        <div class="gm-mt-title"><b>Match</b><small>Pair each card with its partner</small></div>
        <div class="gm-mt-clock"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13" r="8" fill="#fff" stroke="#3b2a1a" stroke-width="2"/><path d="M12 13V9M12 13l3 2" stroke="#3b2a1a" stroke-width="2" stroke-linecap="round"/><rect x="10" y="2" width="4" height="3" rx="1" fill="#3b2a1a"/></svg><b id="gmtT">0:00</b><small id="gmtPen"></small></div>
        <div class="gm-mt-left"><div class="gm-mt-pile" id="gmtPile" title="Matched pairs"></div><b id="gmtLeft">${r.len}</b><small>pairs left</small></div></div>
      <div class="gm-mt-board" id="gmtBoard">${r.cards.map(c => {
        const p = r.pairs[c.p], txt = c.side === 'l' ? p.l : p.rt;
        return `<button class="gm-mt-card ${c.side === 'l' ? 'term' : 'mean'}" data-gcard="${c.i}" style="--tilt:${c.tilt}deg;--pin:${c.pin}"><i class="gm-pin"></i><span>${qInline(txt)}</span></button>`; }).join('')}</div>
      <p class="gm-mt-note" id="gmtNote">Tap a card, then the card that goes with it. A wrong pair adds 2 seconds.</p></div>`;
    gmEvery(clock, 200);
  }
  // a matched pair flies off the board onto the pile of matched cards by the clock
  function fly(els){
    const pile = ST.querySelector('#gmtPile'), stage = document.getElementById('gmStage'); if (!pile || !stage) return;
    const add = () => { if (pile.isConnected) pile.insertAdjacentHTML('beforeend', `<i style="--r:${(Math.random() * 16 - 8).toFixed(0)}deg"></i>`); };
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches){ add(); return; }
    const t = pile.getBoundingClientRect();
    els.forEach((el, n) => {
      const b = el.getBoundingClientRect(), c = el.cloneNode(true);
      c.removeAttribute('data-gcard'); c.classList.remove('sel', 'shake'); c.classList.add('gm-mt-fly'); c.disabled = true; c.tabIndex = -1;
      Object.assign(c.style, {left: b.left + 'px', top: b.top + 'px', width: b.width + 'px', height: b.height + 'px'});
      stage.appendChild(c);
      requestAnimationFrame(() => requestAnimationFrame(() => {
        c.style.transform = `translate(${(t.left + t.width / 2 - b.left - b.width / 2).toFixed(0)}px, ${(t.top + t.height / 2 - b.top - b.height / 2).toFixed(0)}px) scale(${Math.min(.3, 52 / b.width).toFixed(2)}) rotate(${n ? 9 : -7}deg)`;
        c.style.opacity = '.35';
      }));
      setTimeout(() => { c.remove(); if (n) add(); }, 620 + n * 90);
      if (n) c.style.transitionDelay = '.09s';
    });
  }
  const secs = () => (Date.now() - R0.t0) / 1000 + R0.pen;
  function clock(){ if (!R0.done) ST.querySelector('#gmtT').textContent = gmClock(secs()); }
  function pickCard(i){
    const r = R0; if (r.done) return;
    const c = r.cards[i]; let p = r.pairs[c.p]; if (p.done) return;
    const el = ST.querySelector(`[data-gcard="${i}"]`);
    if (r.sel == null){ r.sel = i; el.classList.add('sel'); return; }
    if (r.sel === i){ r.sel = null; el.classList.remove('sel'); return; }
    const a = r.cards[r.sel], ael = ST.querySelector(`[data-gcard="${r.sel}"]`); r.sel = null; ael.classList.remove('sel');
    // cards that read the same (two "True" cards) are interchangeable: if this one reads like the right partner, swap them
    if (a.side !== c.side && a.p !== c.p){
      const txt = x => normAns(gmPlain(x.side === 'l' ? r.pairs[x.p].l : r.pairs[x.p].rt)), [L, Rc] = a.side === 'l' ? [a, c] : [c, a];
      const twinR = r.cards.find(x => x.p === L.p && x.side === 'r'), twinL = r.cards.find(x => x.p === Rc.p && x.side === 'l');
      if (twinR && !r.pairs[Rc.p].done && txt(Rc) === txt(twinR)){ const t = Rc.p; Rc.p = twinR.p; twinR.p = t; }
      else if (twinL && !r.pairs[L.p].done && txt(L) === txt(twinL)){ const t = L.p; L.p = twinL.p; twinL.p = t; }
    }
    p = r.pairs[c.p];
    if (a.p === c.p && a.side !== c.side){
      p.done = true; fly([ael, el]); [el, ael].forEach(x => { x.classList.add('got'); x.disabled = true; });
      if (p.q.src) gmRecord(p.q, p.miss ? -1 : p.q.ok); else r.log.push({q: p.q, pick: p.miss ? -1 : p.q.ok, ok: !p.miss});
      const left = r.pairs.filter(x => !x.done).length; ST.querySelector('#gmtLeft').textContent = left;
      if (!left) gmLater(finish, 600);
    } else {
      r.pen += 2; r.wrong++; r.pairs[a.p].miss++; p.miss++;
      [el, ael].forEach(x => { x.classList.remove('shake'); void x.offsetWidth; x.classList.add('shake'); });
      ST.querySelector('#gmtPen').textContent = `+${r.pen}s`;
    }
  }
  function finish(){
    const r = R0; r.done = true;
    const t = Math.round(secs()), prev = (GM.rec.match || {}).best;
    gmRec('match', x => { x.best = x.best ? Math.min(x.best, t) : t; });
    // a pair you got wrong first counts as a miss (pick -1 shows as "ran out"); show the right pairing instead
    const miss = r.pairs.filter(p => p.miss);
    ST.querySelector('#gmtBoard').outerHTML = `<div class="gm-mt-res"><i class="gm-pin" style="--pin:#e5383b"></i>
      <h2>${prev && t < prev ? 'New best time!' : 'All matched!'}</h2>
      <div class="gm-mt-big">${gmClock(t)}</div>
      <p>${r.len} pairs · ${r.wrong ? `${r.wrong} wrong pair${r.wrong === 1 ? '' : 's'} (+${r.pen}s)` : 'no wrong pairs'}${prev ? ` · your best: ${gmClock(Math.min(prev, t))}` : ''}</p>
      ${miss.length ? `<div class="gm-miss gm-mt-paper"><b>Pairs you mixed up (${miss.length})</b>${miss.map(p => `<div class="gm-miss-i"><span class="gm-miss-q">${qInline(p.l)}</span><span>goes with <b>${qInline(p.rt)}</b></span>${p.q.review ? `<small class="gm-rev">Review: ${qInline(p.q.review)}</small>` : ''}</div>`).join('')}</div>` : '<p class="gm-allright gm-mt-paper">Every pair right the first time.</p>'}
      <div class="gm-mt-btns"><button class="gm-mt-tag" data-gx="done">Back to games</button><button class="gm-mt-tag" data-gx="copy">Copy results</button><button class="gm-mt-go" data-gx="again">Play again</button></div></div>`;
    ST.querySelector('#gmtNote').remove();
  }
  document.addEventListener('click', e => {
    if (!GMR || GMR.id !== 'match' || !e.target.closest('#gmStage')) return;
    const c = e.target.closest('[data-gcard]'); if (c) pickCard(+c.dataset.gcard);
  });
  return {start};
})();

/* =========================================================================================
   Tug of war: sports day. You and another player pull a rope across a field. Each right answer pulls the flag a
   step your way; theirs pull it back. Drag the flag over your line to win. If time runs out, whoever has the flag
   on their side wins.
   ========================================================================================= */
const gmTug = (() => {
  const LIMIT = 150;
  let R0, ST;
  const TW_O = '#2a1d14', TW_SK = ['#f1c7a0', '#d9a273', '#a8693f', '#7a4a2a', '#ffd9b8'], TW_HAIR = ['#3a2a1a', '#1b1d24', '#c98b3a', '#7a3b1a', '#e0b050'];
  const TW_TEAM = {you: {c: '#2f7de1', d: '#1b4f9a'}, them: {c: '#e5383b', d: '#9b1c1f'}};
  const twMotion = () => !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  // a puller seen from the side: feet planted at (x, 262), leaning back away from the middle, both hands on the rope (y 200)
  const puller = (x, team, k, dir, anim) => {
    const t = TW_TEAM[team], sk = TW_SK[k % TW_SK.length], hr = TW_HAIR[(k * 3 + (team === 'you' ? 0 : 2)) % TW_HAIR.length];
    const wob = anim ? `<animateTransform attributeName="transform" type="rotate" values="0;-3.5;.5;-2;0" dur="${(0.9 + k * 0.17).toFixed(2)}s" begin="-${(k * 0.31).toFixed(2)}s" repeatCount="indefinite"/>` : '';
    const drop = anim && k === 0 ? `<path d="M-14 -138 q-4 6 0 8 q4 -2 0 -8z" fill="#bfe6ff" stroke="${TW_O}" stroke-width="1"><animateTransform attributeName="transform" type="translate" values="0 0;-6 14;-6 14" keyTimes="0;.35;1" dur="2.4s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;1;0;0" keyTimes="0;.1;.35;1" dur="2.4s" repeatCount="indefinite"/></path>` : '';
    return `<g transform="translate(${x} 262) scale(${dir} 1)">
      <ellipse cx="-4" cy="2" rx="40" ry="7" fill="#000" opacity=".2"/>
      <ellipse class="gm-tw-dust ${team}" cx="-34" cy="-6" rx="18" ry="9" fill="#d8b98a" opacity="0"/>
      <g>${wob}
        <path d="M-24 -98 L48 -62" stroke="${TW_O}" stroke-width="14.5" stroke-linecap="round"/><path d="M-24 -98 L48 -62" stroke="${sk}" stroke-width="10" stroke-linecap="round"/><path d="M-24 -98 L48 -62" stroke="#000" stroke-width="10" stroke-linecap="round" opacity=".14"/>
        <path d="M-10 -52 Q-24 -30 -32 -8" stroke="${TW_O}" stroke-width="15.5" fill="none" stroke-linecap="round"/><path d="M-10 -52 Q-24 -30 -32 -8" stroke="${sk}" stroke-width="11" fill="none" stroke-linecap="round"/>
        <path d="M-4 -52 Q16 -32 22 -8" stroke="${TW_O}" stroke-width="15.5" fill="none" stroke-linecap="round"/><path d="M-4 -52 Q16 -32 22 -8" stroke="${sk}" stroke-width="11" fill="none" stroke-linecap="round"/>
        <path d="M-31 -14 l-2 8 M21 -14 l2 8" stroke="#fff" stroke-width="10"/>
        <path d="M-46 -4 Q-44 -12 -34 -12 Q-22 -12 -20 -2 Z" fill="#fff" stroke="${TW_O}" stroke-width="2.2"/><path d="M-47 -3 H-19" stroke="${t.d}" stroke-width="4"/>
        <path d="M12 -4 Q14 -12 24 -12 Q36 -12 38 -2 Z" fill="#fff" stroke="${TW_O}" stroke-width="2.2"/><path d="M11 -3 H39" stroke="${t.d}" stroke-width="4"/>
        <path d="M-24 -66 L8 -60 L10 -40 L-2 -42 L-8 -34 L-26 -42 Z" fill="#232b44" stroke="${TW_O}" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="M-22 -60 Q-12 -58 6 -56 L-16 -110 Q-30 -114 -42 -106 Z" fill="${t.c}" stroke="${TW_O}" stroke-width="2.4" stroke-linejoin="round"/>
        <path d="M-6 -58 L-24 -100" stroke="#fff" stroke-width="5" opacity=".85"/>
        <circle cx="-38" cy="-124" r="17" fill="${sk}" stroke="${TW_O}" stroke-width="2.4"/>
        <path d="M-55 -124 Q-58 -146 -36 -142 Q-26 -140 -22 -134 Q-36 -136 -44 -122 Q-50 -116 -55 -124Z" fill="${hr}" stroke="${TW_O}" stroke-width="2"/>
        <path d="M-54 -130 Q-38 -140 -22 -132" stroke="${t.c}" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M-54 -130 l-8 6 M-54 -130 l-9 -1" stroke="${t.c}" stroke-width="3.5" stroke-linecap="round"/>
        <path d="M-30 -128 l6 2" stroke="${TW_O}" stroke-width="2.4" stroke-linecap="round"/><circle cx="-27" cy="-123" r="2" fill="${TW_O}"/>
        <rect x="-32" y="-116" width="10" height="5" rx="1.5" fill="#fff" stroke="${TW_O}" stroke-width="1.4"/><path d="M-27 -116 v5" stroke="${TW_O}" stroke-width="1"/>
        <path d="M-30 -102 L34 -62" stroke="${TW_O}" stroke-width="14.5" stroke-linecap="round"/><path d="M-30 -102 L34 -62" stroke="${sk}" stroke-width="10" stroke-linecap="round"/><path d="M-31 -103 L-14 -92" stroke="${TW_O}" stroke-width="17" stroke-linecap="round"/><path d="M-31 -103 L-14 -92" stroke="${t.c}" stroke-width="12.5" stroke-linecap="round"/>
        ${drop}
      </g>
      <circle cx="34" cy="-62" r="7" fill="${sk}" stroke="${TW_O}" stroke-width="2"/><circle cx="48" cy="-62" r="6.5" fill="${sk}" stroke="${TW_O}" stroke-width="2"/>
    </g>`;
  };
  // the stands behind the field: three rows of fans, some waving team flags
  const crowd = anim => {
    let s = 7;
    const grp = ['', '', '', ''];
    const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
    const shirts = ['#ffd34d', '#ff8fb1', '#7ad1a8', '#fff', '#9b7bff', '#ff9a3c', '#8fd0ff', '#2f7de1', '#e5383b'];
    [[92, 22], [112, 25], [132, 28]].forEach(([y, gap], row) => {
      for (let x = 8 + row * 9; x < 1200; x += gap + rnd() * 6){
        const sk = TW_SK[Math.floor(rnd() * TW_SK.length)], sh = shirts[Math.floor(rnd() * shirts.length)], hr = TW_HAIR[Math.floor(rnd() * TW_HAIR.length)], r = 8 + row * 1.2;
        const flag = rnd() < .14 ? (x < 600 ? TW_TEAM.you.c : TW_TEAM.them.c) : '';
        const bob = anim && rnd() < .35 ? 1 + Math.floor(rnd() * 3) : 0;
        grp[bob] += `<g transform="translate(${x.toFixed(0)} ${y})"><g>${flag ? `<path d="M${r} -${r + 2} V-${r * 3.4}" stroke="${TW_O}" stroke-width="1.6"/><path d="M${r} -${r * 3.4} l16 5 -16 5z" fill="${flag}" stroke="${TW_O}" stroke-width="1"/>` : ''}<path d="M-${r * 1.15} ${r * 1.6} Q-${r * 1.15} ${r * .2} 0 ${r * .2} Q${r * 1.15} ${r * .2} ${r * 1.15} ${r * 1.6}Z" fill="${sh}" stroke="${TW_O}" stroke-width="1.4"/><circle cy="-${r * .45}" r="${r * .75}" fill="${sk}" stroke="${TW_O}" stroke-width="1.4"/><path d="M-${r * .75} -${r * .5} Q-${r * .7} -${r * 1.35} 0 -${r * 1.25} Q${r * .7} -${r * 1.35} ${r * .75} -${r * .5} Q0 -${r * .9} -${r * .75} -${r * .5}Z" fill="${hr}"/></g></g>`;
      }
    });
    // fans bob in three groups (one animation each) instead of one animation per fan, which kept the page busy
    const bobs = [0, ['.7', '0'], ['.85', '-.3'], ['1', '-.6']];
    return `<g class="gm-tw-crowd">${grp[0]}${[1, 2, 3].map(k => grp[k] ? `<g>${anim ? `<animateTransform attributeName="transform" type="translate" values="0 0;0 -5;0 0" dur="${bobs[k][0]}s" begin="${bobs[k][1]}s" repeatCount="indefinite"/>` : ''}${grp[k]}</g>` : '').join('')}</g>`;
  };
  // a string of little flags across the top of the stands
  const bunting = () => {
    const cols = ['#2f7de1', '#ffd34d', '#e5383b', '#fff', '#7ad1a8'];
    let out = `<path d="M-20 50 Q600 100 1220 50" stroke="${TW_O}" stroke-width="2" fill="none"/>`;
    for (let k = 0; k < 32; k++){
      const t = (k + .5) / 32, x = -20 + 1240 * t, y = 50 + 100 * t * (1 - t);
      out += `<path d="M${x.toFixed(1)} ${y.toFixed(1)} l22 0 -11 22z" fill="${cols[k % cols.length]}" stroke="${TW_O}" stroke-width="1.4" stroke-linejoin="round"/>`;
    }
    return out;
  };
  const scene = len => {
    const anim = twMotion();
    return `<svg class="gm-tw-field" viewBox="0 0 1200 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs><linearGradient id="gmtwSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7cc4ff"/><stop offset="1" stop-color="#dff3ff"/></linearGradient>
        <linearGradient id="gmtwGrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#79c25a"/><stop offset="1" stop-color="#4f9c3a"/></linearGradient></defs>
      <rect x="-400" width="2000" height="160" fill="url(#gmtwSky)"/>
      <g fill="#fff" opacity=".85"><ellipse cx="160" cy="34" rx="46" ry="14"/><ellipse cx="190" cy="26" rx="28" ry="14"/><ellipse cx="1010" cy="30" rx="54" ry="15"/><ellipse cx="1044" cy="22" rx="30" ry="14"/></g>
      <rect x="-400" y="70" width="2000" height="88" fill="#2b3a5c"/><path d="M-400 70 H1600" stroke="#1b2540" stroke-width="6"/>
      ${[100, 120, 140].map(y => `<path d="M-400 ${y} H1600" stroke="#3a4b72" stroke-width="3"/>`).join('')}
      ${crowd(anim)}
      <rect x="-400" y="148" width="2000" height="10" fill="#fff"/><path d="M-400 158 H1600" stroke="#c9d6c2" stroke-width="3"/>
      ${bunting()}
      <rect x="-400" y="158" width="2000" height="142" fill="url(#gmtwGrass)"/>
      ${Array.from({length: 14}, (_, k) => `<path d="M${-380 + k * 150} 300 L${-300 + k * 150} 158" stroke="#fff" stroke-width="64" opacity=".05"/>`).join('')}
      <g fill="none" stroke="#fff" stroke-width="5" opacity=".9"><path d="M600 166 V300"/><path d="M${600 - len * 40} 170 V300" stroke-dasharray="14 10" stroke="#9fd0ff"/><path d="M${600 + len * 40} 170 V300" stroke-dasharray="14 10" stroke="#ffb3a8"/></g>
      <g transform="translate(600 266)"><ellipse rx="104" ry="22" fill="#5a3a1e"/><ellipse cy="-2" rx="92" ry="17" fill="#7a5028"/><ellipse cx="-24" cy="-4" rx="30" ry="5" fill="#a87a48" opacity=".8"/><ellipse cx="36" cy="2" rx="16" ry="3.5" fill="#a87a48" opacity=".8"/>
        <circle cx="-118" cy="-6" r="5" fill="#7a5028"/><circle cx="-128" cy="2" r="3" fill="#7a5028"/><circle cx="116" cy="-8" r="4" fill="#7a5028"/><circle cx="126" cy="0" r="6" fill="#7a5028"/></g>
      <g class="gm-tw-team" id="gtwTeam" style="transform: translateX(0px)">
        <path d="M-600 200 H1800" stroke="#c8a165" stroke-width="8" stroke-linecap="round"/><path d="M-600 200 H1800" stroke="#8b6b3a" stroke-width="8" stroke-dasharray="5 11"/>
        <g transform="translate(600 200)"><circle r="8" fill="#ffd34d" stroke="${TW_O}" stroke-width="2"/><path d="M0 6 l-14 0 l14 30 l14 -30z" fill="#ffd34d" stroke="${TW_O}" stroke-width="2.4" stroke-linejoin="round"/></g>
        ${puller(220, 'you', 2, 1, anim)}${puller(300, 'you', 1, 1, anim)}${puller(380, 'you', 0, 1, anim)}
        ${puller(820, 'them', 0, -1, anim)}${puller(900, 'them', 3, -1, anim)}${puller(980, 'them', 4, -1, anim)}
      </g></svg>`;
  };
  function start(r, st){
    R0 = r; ST = st;
    r.op = gmBots(1)[0]; r.pos = 0; r.right = 0; r.opRight = 0;
    st.innerHTML = `<div class="gm-tw-wrap">
      <div class="gm-tw-top">${scene(r.len)}
        <div class="gm-tw-hud"><button class="gm-tw-btn" data-gx="leave">← Leave the field</button><span class="g-bar-sp"></span><div class="gm-tw-time"><small>TIME</small><b id="gtwT">${gmClock(LIMIT)}</b></div></div>
        ${gmVs(r.op, ['<b id="gtwMe">0</b> pulls', '<b id="gtwOp">0</b> pulls'])}
        <div class="gm-tw-meter" aria-hidden="true">${Array.from({length: r.len * 2 + 1}, (_, k) => `<i data-k="${k - r.len}"></i>`).join('')}</div>
      </div>
      <div class="gm-tw-main"><div class="gm-tw-board"><div class="gm-tw-bh"><span id="gtwTag"></span><span id="gtwStatus"></span></div><p id="gtwQ"></p></div>
        <div class="gm-tw-ans" id="gtwAns"></div>
        <p class="gm-tw-feed" id="gtwFeed">Drag the flag ${r.len} steps to your side to win. ${esc(r.op.name)} is answering too.</p></div></div>`;
    ask(); draw();
    gmLater(opTurn, gmBotDelay(r.op) + 800);
    gmEvery(clock, 250);
  }
  const left = () => Math.max(0, LIMIT - (Date.now() - R0.t0) / 1000);
  function clock(){
    const r = R0; if (r.done) return;
    const s = left(); ST.querySelector('#gtwT').textContent = gmClock(Math.ceil(s));
    if (s <= 0){ if (r.pos !== 0) finish(r.pos < 0); else if (!r.sudden){ r.sudden = true; ST.querySelector('#gtwStatus').textContent = 'NEXT PULL WINS'; } }
  }
  function ask(){
    const r = R0; if (r.done) return;
    r.q = gmNextQ(); r.locked = false;
    ST.querySelector('#gtwTag').textContent = r.q.tag.toUpperCase();
    ST.querySelector('#gtwQ').innerHTML = qInline(r.q.q);
    ST.querySelector('#gtwAns').innerHTML = r.q.ch.map((c, i) => `<button class="gm-tw-a" data-gans="${i}"><span class="gm-tw-num">${i + 1}</span><span>${qInline(c)}</span></button>`).join('');
  }
  function pull(d){
    const r = R0; if (r.done) return;
    const was = r.pos; r.pos = Math.max(-r.len, Math.min(r.len, r.pos + d)); draw();
    if (r.pos !== was){ const g = ST.querySelector('#gtwTeam'); g.classList.remove('kick-you', 'kick-them'); void g.getBoundingClientRect(); g.classList.add(d < 0 ? 'kick-you' : 'kick-them'); const cw = ST.querySelector('.gm-tw-crowd'); if (cw){ cw.classList.remove('cheer'); void cw.getBoundingClientRect(); cw.classList.add('cheer'); } }
    if (Math.abs(r.pos) >= r.len || (r.sudden && r.pos !== 0)) gmLater(() => finish(r.pos < 0), 700);
  }
  function opTurn(){
    const r = R0; if (r.done) return;
    if (Math.random() < r.op.acc){ r.opRight++; pull(1); ST.querySelector('#gtwOp').textContent = r.opRight; }
    gmLater(opTurn, gmBotDelay(r.op));
  }
  function answer(i){
    const r = R0; if (r.locked || r.done) return; r.locked = true;
    const ok = gmRecord(r.q, i);
    ST.querySelectorAll('[data-gans]').forEach((b, k) => { b.disabled = true; if (k === r.q.ok) b.classList.add('right'); else if (k === i) b.classList.add('wrong'); });
    if (ok){ r.right++; pull(-1); ST.querySelector('#gtwMe').textContent = r.right; }
    ST.querySelector('#gtwFeed').innerHTML = gmFeedHtml(r.q, i);
    if (r.done) return;
    if (ok) gmLater(ask, 1000);
    else ST.querySelector('#gtwAns').insertAdjacentHTML('beforeend', '<button class="gm-tw-next" data-gnext>Next question →</button>');
  }
  function draw(){
    const r = R0;
    ST.querySelector('#gtwTeam').style.transform = `translateX(${r.pos * 40}px)`;
    ST.querySelectorAll('.gm-tw-meter i').forEach(x => { const k = +x.dataset.k; x.className = k === r.pos ? 'flag' : (k < 0 && k >= r.pos) ? 'you' : (k > 0 && k <= r.pos) ? 'them' : ''; });
  }
  function finish(won){
    const r = R0; if (r.done) return; r.done = true;
    gmRec('tug-of-war', x => { if (won) x.wins = (x.wins || 0) + 1; });
    const rec = GM.rec['tug-of-war'];
    ST.querySelector('.gm-tw-main').innerHTML = `<div class="gm-tw-res"><div class="gm-tw-ribbon ${won ? 'win' : 'lose'}"><b>${won ? '1st' : '2nd'}</b></div>
      <h2>${won ? 'You pulled them over!' : `${esc(r.op.name)} pulled you over.`}</h2>
      <p>You: ${r.right} pull${r.right === 1 ? '' : 's'} · ${esc(r.op.name)}: ${r.opRight} · ${r.right} right out of ${r.log.length}</p>
      <p class="gm-tw-rec">Your tug of war record: ${rec.wins || 0} won, ${rec.plays - (rec.wins || 0)} lost</p>
      ${gmMissedHtml(r.log, 'gm-tw-paper')}
      <div class="gm-tw-btns"><button class="gm-tw-btn" data-gx="done">Back to games</button><button class="gm-tw-btn" data-gx="copy">Copy results</button><button class="gm-tw-go" data-gx="again">Rematch</button></div></div>`;
  }
  document.addEventListener('click', e => {
    if (!GMR || GMR.id !== 'tug-of-war' || !e.target.closest('#gmStage')) return;
    const a = e.target.closest('[data-gans]'); if (a){ answer(+a.dataset.gans); return; }
    if (e.target.closest('[data-gnext]')) ask();
  });
  return {start};
})();

// player names and avatars in a game open their profile (the game is left first)
document.addEventListener('click', e => {
  const b = e.target.closest('#gmStage [data-bot]'); if (!b) return;
  e.preventDefault(); e.stopPropagation(); const w = +b.dataset.bot; gmEnd(true); openProfile(w);
}, true);
document.addEventListener('click', e => { if (e.target.closest('#gmCalc')) calcToggle(); });
