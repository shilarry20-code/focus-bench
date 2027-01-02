/* ---------- Flower hangman ----------
   A pot on a windowsill. Every word starts as a closed bud: right letters open it, wrong letters shake petals loose.
   You can name the whole word at any time; the more of it was still hidden, and the fewer mistakes, the rarer the flower. Solved words are
   planted in the guide's garden (GM.rec['flower-hangman'].garden[guide id]) and stay there between games.
   The flowers are built from painted parts in assets/garden/flowers: two petals (a, b) and a center (c) each. */
const FG_DIR = 'assets/garden/flowers/';
// h: petal height, off: how far petals sit from the middle, c: center size (all for a flower 220 wide), n: petals,
// hues: the color shift of a natural, a deep and a rare bloom
const FG_FLOWERS = {
  cosmos:   {h: 92, off: 8,  c: 46, n: 8,  hues: ['', 'saturate(1.7) brightness(.93)', 'hue-rotate(-75deg) saturate(1.3)']},
  poppy:    {h: 88, off: 2,  c: 52, n: 6,  hues: ['', 'saturate(1.35) brightness(.82)', 'hue-rotate(32deg) saturate(1.15) brightness(1.18)']},
  lily:     {h: 96, off: 10, c: 34, n: 6,  hues: ['', 'hue-rotate(-20deg) saturate(1.3)', 'hue-rotate(-62deg) saturate(1.1)']},
  anemone:  {h: 86, off: 6,  c: 52, n: 8,  hues: ['', 'saturate(1.6) brightness(.85)', 'hue-rotate(-48deg) saturate(1.1) brightness(1.05)']},
  daisy:    {h: 88, off: 12, c: 50, n: 14, hues: ['', 'sepia(.55) saturate(2.2)', 'sepia(1) saturate(2.6) hue-rotate(165deg)']},
  clematis: {h: 96, off: 6,  c: 40, n: 6,  hues: ['', 'saturate(1.6) brightness(.85)', 'hue-rotate(-75deg) saturate(1.3) brightness(1.1)']}
};
const FG_KINDS = Object.keys(FG_FLOWERS);
// how many wrong letters a word forgives: long ones forgive more. After FG_HINT of them its first letter fills itself in
const fgLives = w => { const n = w.replace(/[^A-Za-z]/g, '').length; return n >= 10 ? 8 : n >= 8 ? 7 : 6; }, FG_HINT = 3;
// how rare a named word's flower is: how much of it was still hidden, brought down a step for every two mistakes
const fgRare = (hid, miss) => Math.max(0, (hid >= .75 ? 2 : hid >= .4 ? 1 : 0) - Math.ceil(miss / 2));
// a lost word rests this long before it comes back, and only grows a plain flower for the first day: you've just been
// shown the answer. A flower you couldn't name rests a while before you can water it, for the same reason
const FG_REST = 20 * 6e4, FG_PLAIN = 864e5, FG_AGAIN = 10 * 6e4;
const fgResting = f => !!f && !!f.w && Date.now() - f.t < FG_REST;
// the same word always grows the same kind of flower
const fgKind = w => FG_KINDS[[...w.toLowerCase()].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % FG_KINDS.length];
// one flower head. open: 0 (bud) to 1; lost: petals gone; rare: 0-2
function fgHead(kind, {open = 1, lost = 0, rare = 0} = {}){
  const f = FG_FLOWERS[kind], order = fgOrder(f.n), gone = new Set(order.slice(0, lost)); let s = '';
  for (let layer = 0; layer < 2; layer++) for (let i = 0; i < f.n; i++) if (i % 2 === layer)
    s += `<img class="fg-pet${gone.has(i) ? ' gone' : ''}" data-p="${i}" alt="" draggable="false" src="${FG_DIR}${kind}-${i % 2 ? 'a' : 'b'}.webp" style="--a:${((i + .5) * 360 / f.n + 180) % 360 - 180}deg;--h:${f.h / 2.2}%;--off:${-f.off / f.h * 100}%">`;
  return `<div class="fg-head" style="--open:${open};--hue:${f.hues[rare] || 'none'}">${s}<img class="fg-mid" alt="" draggable="false" src="${FG_DIR}${kind}-c.webp" style="--c:${f.c / 2.2}%"></div>`;
}
// a stem with its leaves; lilies and clematis have broad ones, the rest feathery ones
function fgStem(kind){
  const leaf = kind === 'lily' || kind === 'clematis' ? 'broad' : 'fine';
  return `${[[30, -58, 38], [48, 52, 34], [66, -44, 26]].map(([y, a, h], i) => `<img class="fg-leaf" alt="" draggable="false" src="assets/garden/leaf-${leaf}.webp" style="bottom:${y}%;height:${h}%;--t:${a}deg;--d:${-i * 1.3}s">`).join('')}<img class="fg-rod" alt="" draggable="false" src="assets/garden/stem.webp">`;
}
// petals fall from all around the flower, not one after another round the ring
function fgOrder(n){ const o = []; for (let k = 0, i = 1; k < n; k++){ while (o.includes(i % n)) i++; o.push(i % n); i += n > 8 ? 5 : 3; } return o; }
// how many petals are gone after this many wrong letters (a daisy drops two or three at a time)
const fgLost = (kind, miss, lives) => Math.round(FG_FLOWERS[kind].n * Math.min(miss, lives) / lives);

/* the garden: one entry per word of a guide. k: kind, r: rarity, w: wilted, s: times recalled, t: when last recalled */
function fgGarden(gid){ const rec = GM.rec['flower-hangman'] || (GM.rec['flower-hangman'] = {plays: 0}); rec.garden = rec.garden || {}; return rec.garden[gid] || (rec.garden[gid] = {}); }
// how many days a flower stays fresh after each time you recall its word; after that it droops until it's watered
const FG_DAYS = [1, 2, 4, 8, 16, 32, 64];
const fgDry = f => !f.w && !gzVague(f.clue || '') && Date.now() > f.t + FG_DAYS[Math.max(0, Math.min(FG_DAYS.length, f.s || 1) - 1)] * 864e5;
// what a review line is about, when it's short enough to be a bed's name ("Review: Elements")
const fgTopic = q => { const t = gmPlain(String(q.review || '')).replace(/^\s*(see|review|reread|re-read|go over|look at)\s+/i, '').replace(/^(the )?(section|part|chapter) (on|about) /i, '').split(/[.:;,(—–]| in the | section\b/)[0].replace(/["“”]/g, '').trim(); return t.length > 2 && t.length <= 30 ? t[0].toUpperCase() + t.slice(1) : ''; };
// the guide's words, one bed per section. A quiz answer goes in the bed of the section its review line names, or of the
// topic it names when at least three words share it, or else in a bed for its quiz.
function fgBeds(g){
  const heads = [...String(g.body || '').matchAll(/^#{1,6}\s+(.+?)\s*#*$/gm)].map(m => gmPlain(m[1]).trim()).filter(Boolean), G = fgGarden(g.id), beds = [], by = {}, seen = new Set(), topics = {};
  const bed = n => by[n] || (beds.push(by[n] = {name: n, words: []}), by[n]);
  const words = gzWords({pool: gmPool(g, gmSources(g).filter(x => x.kind !== 'miss').map(x => x.key))}, 26, w => { const f = G[w.toLowerCase()]; return f && !f.w; });
  words.forEach(w => { const t = fgTopic(w.q).toLowerCase(); if (t) topics[t] = (topics[t] || 0) + 1; });
  words.forEach(w => { const t = fgTopic(w.q); const rv = String(w.q.review || '').toLowerCase(), h = w.q.card && w.q.card.h || heads.filter(x => rv.includes(x.toLowerCase())).sort((a, b) => b.length - a.length)[0];
    seen.add(w.word.toLowerCase()); bed(h || (topics[t.toLowerCase()] >= 3 && (Object.keys(by).find(k => k.toLowerCase() === t.toLowerCase()) || t)) || w.q.tag || g.title).words.push(w); });
  // flowers whose word has since left the guide keep a place of their own
  Object.keys(G).filter(k => !seen.has(k) && !(G[k].w && gzVague(G[k].clue || ''))).forEach(k => bed('Older flowers').words.push({word: G[k].word, clue: G[k].clue, q: null}));
  const at = n => { const i = heads.indexOf(n); return i < 0 ? 999 : i; };
  beds.sort((a, b) => at(a.name) - at(b.name)); beds.forEach(b => b.words.sort((a, c) => a.word.localeCompare(c.word)));
  // a long section carries on in the next stretch of soil
  return beds.flatMap(b => { const n = Math.ceil(b.words.length / 14), size = Math.ceil(b.words.length / n); return Array.from({length: n}, (_, i) => ({name: n > 1 ? `${b.name} ${i + 1}` : b.name, words: b.words.slice(i * size, (i + 1) * size)})); });
}
function fgPlant(gid, w, won, rare){
  const G = fgGarden(gid), key = w.word.toLowerCase(), old = G[key];
  // knowing a word again only counts as another recall once it was due, so playing twice in a day doesn't stretch it
  if (won) G[key] = {k: fgKind(w.word), r: Math.max(rare, old ? old.r || 0 : 0), s: !old || old.w ? 1 : (old.s || 0) + (fgDry(old) ? 1 : 0), t: Date.now(), word: w.word, clue: w.clue};
  else G[key] = {k: fgKind(w.word), r: old ? old.r || 0 : 0, s: 0, t: Date.now(), w: 1, word: w.word, clue: w.clue};
  gmSave();
}

GB['flower-hangman'] = (() => {
  let R, S;
  const isL = c => /[A-Z]/.test(c), $s = q => S.querySelector(q);
  function start(r, st){
    R = r; S = st;
    // wilted words come first once they've rested, then the pool's own order; ones you only just lost are there only when
    // there aren't enough others
    const G = fgGarden(r.gid), all = gzWords(r, 26), of = w => G[w.word.toLowerCase()], rest = all.filter(w => fgResting(of(w))), sick = all.filter(w => (of(w) || {}).w && !rest.includes(w));
    r.words = sick.concat(all.filter(w => !sick.includes(w) && !rest.includes(w)), rest).slice(0, r.len || 5); r.wi = -1; r.solved = 0; r.run = 0; r.bee = false;
    st.innerHTML = `<div class="fg-room"><div class="fg-bg" aria-hidden="true"></div>
      <button class="rc-back fg-leave" data-gx="leave">← Leave the windowsill</button>
      <div class="fg-row" aria-hidden="true" id="fgRow"></div>
      <div class="fg-plant" aria-hidden="true"><i class="fg-shade"></i><img class="fg-pot" alt="" draggable="false" src="assets/garden/pot.webp"><div class="fg-stalk" id="fgStalk"><div class="fg-stem" id="fgStem"></div><div class="fg-hold" id="fgHold"></div></div></div>
      <div class="fg-fall" id="fgFall" aria-hidden="true"></div><button class="fg-bee" id="fgBee" data-gb="bee" hidden title="Let the bee find a letter" aria-label="Let the bee find a letter"><img alt="" draggable="false" src="assets/garden/bee.webp"></button>
      <div class="fg-side" id="gbMain"></div></div>`;
    if (r.words.length < 2){ gzNone(S, 'Flower hangman'); r.done = true; return; }
    $s('#gbMain').innerHTML = `<div class="fg-tag"><small id="fgN"></small><p id="fgClue"></p></div><div class="fh-word" id="fgWord"></div><div class="fg-say" id="gbFeed" aria-live="polite"></div><div id="fgPad"></div>`;
    next();
  }
  function next(){
    const r = R; r.wi++; if (r.wi >= r.words.length){ finish(); return; }
    r.cur = r.words[r.wi]; gmSeen(r.cur.q); r.miss = 0; r.lives = fgLives(r.cur.word); r.hinted = false; r.guess = new Set(); r.over = false; r.naming = false; r.rare = 0; r.kind = fgKind(r.cur.word);
    r.L = gzLetters(r.cur.word); r.need = new Set(r.L.filter(isL));
    $s('#fgClue').textContent = r.cur.clue; $s('#fgN').textContent = `${r.wi + 1} of ${r.words.length}`; gbFeed(S, '');
    $s('#fgFall').innerHTML = ''; $s('#fgStem').innerHTML = fgStem(r.kind); $s('#fgHold').innerHTML = fgHead(r.kind, {open: 0}); const k = $s('#fgStalk'); k.className = 'fg-stalk'; void k.offsetWidth; k.classList.add('grow');
    draw();
  }
  const found = r => [...r.need].filter(c => r.guess.has(c)).length;
  function draw(){
    const r = R, words = r.cur.word.toUpperCase().split(' ');
    $s('#fgWord').innerHTML = words.map(w => `<span class="fg-w">${w.split('').map(c => !isL(c) ? `<span class="fh-l on dash">${c}</span>` : `<span class="fh-l${r.guess.has(c) || r.over ? ' on' : ''}${r.over && !r.guess.has(c) ? (r.won ? ' named' : ' miss') : ''}">${r.guess.has(c) || r.over ? c : ''}</span>`).join('')}</span>`).join('');
    const head = $s('#fgHold .fg-head'); head.style.setProperty('--open', r.over && r.won ? 1 : (found(r) / r.need.size * .8).toFixed(3));
    if (r.over) head.style.setProperty('--hue', FG_FLOWERS[r.kind].hues[r.won ? r.rare : 0] || 'none');
    const lost = fgOrder(FG_FLOWERS[r.kind].n).slice(0, r.over && r.won ? 0 : fgLost(r.kind, r.miss, r.lives));
    head.querySelectorAll('.fg-pet').forEach(p => { const g = lost.includes(+p.dataset.p); if (g && !p.classList.contains('gone')) drop(p); p.classList.toggle('gone', g); });
    $s('#fgBee').hidden = !(r.bee && !r.over);
    $s('#fgPad').innerHTML = r.over ? `<button class="rc-next" data-gb="next">${r.wi + 1 < r.words.length ? 'Next pot →' : 'Step back →'}</button>`
      : r.naming ? `<form class="fg-name" id="fgForm"><input id="fgIn" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="40" aria-label="The whole word"><button class="fg-btn go">Say it</button><button type="button" class="fg-btn" data-gb="name">Back to letters</button></form>`
      : `<div class="fh-keys">${'QWERTYUIOP ASDFGHJKL ZXCVBNM'.split(' ').map(row => `<div>${row.split('').map(c => `<button class="fh-k${r.guess.has(c) ? (r.need.has(c) ? ' hit' : ' miss') : ''}" data-gb="k${c}" ${r.guess.has(c) ? 'disabled' : ''}>${c}</button>`).join('')}</div>`).join('')}</div><button class="fg-btn name" data-gb="name">I know this one</button>`;
    if (r.naming) $s('#fgIn').focus();
  }
  // a petal comes loose: a copy drifts down from where it was
  function drop(p){
    if (!gbMot()) return; const box = $s('.fg-room').getBoundingClientRect(), b = p.getBoundingClientRect(), i = document.createElement('img');
    i.src = p.src; i.alt = ''; i.className = 'fg-loose'; const open = +$s('#fgHold .fg-head').style.getPropertyValue('--open') || 0, size = p.offsetHeight * (.55 + .45 * open);
    i.style.cssText = `left:${b.left + b.width / 2 - box.left}px;top:${b.top + b.height / 2 - box.top}px;height:${size}px;--r:calc(${p.style.getPropertyValue('--a')} * ${.13 + .87 * open});--dx:${gbRand(-90, 90)}px;--dy:${Math.max(80, $s('.fg-pot').getBoundingClientRect().bottom - 10 - b.top - b.height * .7)}px;--sp:${gbRand(-200, 200)}deg`;
    $s('#fgFall').appendChild(i); gmLater(() => i.remove(), 5200);
  }
  function guess(c){
    const r = R; if (r.over || r.done || r.guess.has(c)) return; r.guess.add(c);
    if (!r.need.has(c)){ r.miss++; shake(); if (typeof gsPlay === 'function') gsPlay('tick'); }
    if (found(r) === r.need.size) end(true, 0); else if (r.miss >= r.lives) end(false, 0); else if (!hint()) draw();
  }
  // three mistakes in, the word's first letter fills itself in
  function hint(){
    const r = R; if (r.hinted || r.miss < FG_HINT) return false; r.hinted = true;
    const c = r.L.find(isL); if (r.guess.has(c)) return false; r.guess.add(c);
    if (found(r) === r.need.size){ end(true, 0); return true; }
    draw(); gbFeed(S, `It starts with <b>${c}</b>.`); return true;
  }
  const plain = t => t.toUpperCase().replace(/[^A-Z]/g, '');
  function say(v){
    const r = R; if (r.over || !plain(v)) return;
    if (plain(v) === plain(r.cur.word)){ end(true, fgRare(1 - found(r) / r.need.size, r.miss)); return; }
    r.miss += 2; r.naming = false; shake(); if (r.miss >= r.lives) end(false, 0); else { const not = `Not “${esc(v.trim())}”.`; if (hint()){ if (!r.over) gbFeed(S, `${not} It starts with <b>${r.L.find(isL)}</b>.`); } else { draw(); gbFeed(S, not); } }
  }
  function shake(){ const k = $s('#fgStalk'); k.classList.remove('hit', 'grow'); void k.offsetWidth; k.classList.add('hit'); }
  function end(won, rare){
    const r = R, old = fgGarden(r.gid)[r.cur.word.toLowerCase()]; if (won && old && old.w && Date.now() - old.t < FG_PLAIN) rare = 0;
    r.over = true; r.won = won; r.rare = rare; r.naming = false;
    // straight after being shown the answer, getting it right says nothing about knowing it, so your quiz stats leave it out
    if (won && fgResting(old)) r.log.push({q: r.cur.q, pick: r.cur.q.ok, ok: true}); else gzRecord(r.cur, won);
    fgPlant(r.gid, r.cur, won, rare);
    if (won){ r.solved++; r.run++; if (r.run % 3 === 0) r.bee = true; } else r.run = 0;
    draw(); $s('#fgStalk').classList.add(won ? 'bloom' : 'wilt');
    $s('#fgRow').insertAdjacentHTML('beforeend', `<div class="fg-mini${won ? '' : ' wilt'}">${fgHead(r.kind, {open: won ? 1 : .3, lost: won ? 0 : Math.ceil(FG_FLOWERS[r.kind].n / 2), rare})}</div>`);
    gbFeed(S, won ? `<b>${['', 'A deep-colored ', 'A rare '][rare]}${rare ? r.kind : r.kind[0].toUpperCase() + r.kind.slice(1)}</b> for your garden.` : `It was <b>${esc(r.cur.word)}</b>. I saved the seed, so you can try it again later on.${r.cur.q.review ? ` <span class="gm-rev">Review: ${qInline(r.cur.q.review)}</span>` : ''}`);
  }
  /* ---- the garden: every word you've solved, planted in its section's bed ---- */
  const plainW = t => String(t).toUpperCase().replace(/[^A-Z]/g, '');
  function garden(i){
    if (R !== GMR){ R = GMR; S = document.getElementById('gmStage'); R.at = 'play'; if (typeof gtChrome === 'function') gtChrome(); }   // straight from the shed, before a game
    const r = R, g = guideById(r.gid); if (!g) return; r.beds = fgBeds(g); const G = fgGarden(r.gid);
    if (!r.beds.length) return;
    r.mood = () => 'garden'; if (typeof GMUS === 'object' && !GMUS.playing()) GMUS.start('flower-hangman');
    // it opens on the bed that needs you most
    if (i == null) i = Math.max(0, r.beds.map(b => b.words.filter(w => { const f = G[w.word.toLowerCase()]; return f && fgDry(f); }).length * 100 + b.words.filter(w => G[w.word.toLowerCase()]).length).reduce((m, v, k, a) => v > a[m] ? k : m, 0));
    r.bed = i; r.pick = null; const b = r.beds[i], n = b.words.length, two = n > 5, nav = (k, t) => r.beds[k] ? `<button class="fg-btn" data-gb="bed${k}">${t(esc(r.beds[k].name))}</button>` : '<span></span>';
    const spot = k => { const back = two && k % 2 === 0, cols = two ? n : Math.max(n, 3), h = plainW(b.words[k].word).length % 4; return {x: two ? (k + .5) / n : (k + .5 + (cols - n) / 2) / cols, y: back ? .215 : .135, h: (back ? .4 : .36) + h * .012, z: back ? 1 : 2}; };
    S.innerHTML = `<div class="fg-room fg-garden"><div class="fg-land" id="fgLand"><div class="fg-bg" aria-hidden="true"></div><div class="fg-sign">${esc(b.name)}</div>
      ${b.words.map((w, k) => { const f = G[w.word.toLowerCase()]; if (!f) return ''; const p = spot(k), dry = fgDry(f);
        return `<button class="fg-gp${dry ? ' dry' : ''}${f.w ? ' seed' : ''}" data-gb="pick${k}" data-k="${k}" aria-label="${f.w ? 'A seed head' : dry ? 'A drooping ' + f.k : esc(f.word)}" style="--x:${p.x.toFixed(3)};--y:${p.y};--s:${p.h.toFixed(3)};z-index:${p.z};--sd:${-(k * 1.7 % 6)}s"><i class="fg-dirt"></i><span class="fg-stalk"><span class="fg-stem">${fgStem(f.k)}</span><span class="fg-hold">${fgHead(f.k, {open: f.w ? .3 : dry ? .32 : 1, lost: f.w ? 99 : 0, rare: f.r})}</span></span></button>`; }).join('')}
      <div id="fgFly" aria-hidden="true"></div></div>
      <button class="rc-back fg-leave" data-gx="leave">← Back to games</button>
      <div class="fg-note" id="fgNote" aria-live="polite"></div>
      <div class="fg-nav">${nav(i - 1, t => '← ' + t)}<button class="fg-btn go" data-gb="shed">To the shed</button>${nav(i + 1, t => t + ' →')}</div></div>`;
    butterflies();
  }
  const flowerOf = w => fgGarden(R.gid)[w.word.toLowerCase()];
  function pick(k){
    const r = R, w = r.beds[r.bed].words[k], f = w && flowerOf(w); if (!f || r.pour) return; r.pick = k;
    S.querySelectorAll('.fg-gp').forEach(p => p.classList.toggle('on', +p.dataset.k === k));
    const dry = fgDry(f), wait = dry && f.no ? Math.ceil((f.no + FG_AGAIN - Date.now()) / 6e4) : 0, blank = plainW(f.word).length;
    if (wait > 0){ tired(f, wait); return; }
    $s('#fgNote').innerHTML = `<div class="fg-tag">${dry ? '' : f.w ? `<h3>${'_ '.repeat(blank)}</h3>` : `<h3>${esc(f.word)}</h3>`}<p>${esc(f.clue)}</p>${dry ? '<form class="fg-name" id="fgWater"><input id="fgIn" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="40" aria-label="The word"><button class="fg-btn go">Water it</button></form>' : ''}</div>`;
    if (dry) $s('#fgIn').focus({preventScroll: true});
  }
  // you've just been shown this one's word: it can be watered once that's had time to fade
  const tired = (f, m) => { $s('#fgNote').innerHTML = `<div class="fg-tag"><h3>${esc(f.word)}</h3><p>${esc(f.clue)}</p><p class="fg-wait">You can try watering this one again in ${m} minute${m === 1 ? '' : 's'}.</p></div>`; };
  function water(v){
    const r = R, w = r.beds[r.bed].words[r.pick], f = flowerOf(w), el = S.querySelector(`.fg-gp[data-k="${r.pick}"]`); if (!plainW(v) || !fgDry(f) || f.no && Date.now() < f.no + FG_AGAIN) return;
    const ok = plainW(v) === plainW(f.word);
    if (w.q && w.q.src) try { recordAnswer(w.q.src, ok); saveGuides(); } catch(e){}
    if (!ok){ f.s = 0; f.no = Date.now(); gmSave(); if (typeof gsPlay === 'function') gsPlay('wrong'); tired(f, FG_AGAIN / 6e4); return; }
    f.s = (f.s || 0) + 1; f.t = Date.now(); delete f.no; gmSave(); r.pour = true; const bed = r.bed;
    $s('#fgNote').innerHTML = `<div class="fg-tag"><h3>${esc(f.word)}</h3><p>${esc(f.clue)}</p></div>`;
    el.insertAdjacentHTML('beforeend', `<span class="fg-can"><img alt="" src="assets/garden/can.webp">${Array.from({length: 9}, (_, i) => `<i style="--i:${i}"></i>`).join('')}</span>`);
    gmLater(() => { if (r.bed !== bed || !el.isConnected) return; el.classList.remove('dry'); el.setAttribute('aria-label', f.word); el.querySelector('.fg-head').style.setProperty('--open', 1); if (typeof gsPlay === 'function') gsPlay('right'); }, gbMot() ? 1100 : 0);
    gmLater(() => { r.pour = false; const c = el.querySelector('.fg-can'); if (c) c.remove(); if (r.bed === bed) butterflies(); }, gbMot() ? 2300 : 50);
  }
  // when every word of a bed is in bloom, butterflies move in
  function butterflies(){
    const r = R, box = $s('#fgFly'); if (!box || box.children.length) return;
    if (!r.beds[r.bed].words.every(w => { const f = flowerOf(w); return f && !f.w && !fgDry(f); })) return;
    box.innerHTML = ['orange', 'blue', 'orange'].slice(0, r.beds[r.bed].words.length > 5 ? 3 : 2).map((c, i) => `<span class="fg-bf" style="--fl:${.34 + i * .07}s;left:${20 + i * 30}%;top:${12 + i * 8}%"><img class="l" alt="" src="assets/garden/butterfly-${c}-l.webp"><img class="r" alt="" src="assets/garden/butterfly-${c}-r.webp"></span>`).join('');
    const land = $s('#fgLand'), hop = b => { if (!b.isConnected) return; const heads = [...land.querySelectorAll('.fg-gp .fg-head')], h = heads[gbRand(0, heads.length - 1)], L = land.getBoundingClientRect(), q = h.getBoundingClientRect(), rest = Math.random() < .55;
      const x = rest ? q.left + q.width * .5 - L.left : gbRand(12, 85) / 100 * land.offsetWidth, y = rest ? q.top + q.height * .35 - L.top : gbRand(8, 42) / 100 * land.offsetHeight, dx = x - b.offsetLeft;
      b.style.setProperty('--tilt', Math.max(-28, Math.min(28, dx / 9)) + 'deg'); b.style.left = x + 'px'; b.style.top = y + 'px'; b.classList.remove('rest'); gmLater(() => { b.style.setProperty('--tilt', '0deg'); if (rest) b.classList.add('rest'); }, 3200); gmLater(() => hop(b), rest ? gbRand(6000, 9500) : 3400); };
    if (gbMot()) [...box.children].forEach((b, i) => gmLater(() => hop(b), 300 + i * 900));
  }
  function act(a){
    if (a === 'shed'){ gmStart(guideById(GMR.gid), 'flower-hangman', false, 'setup'); return; }
    if (a === 'garden'){ garden(); return; }
    const r = R;
    if (a.startsWith('bed')){ garden(+a.slice(3)); return; } if (a.startsWith('pick')){ pick(+a.slice(4)); return; }
    if (r.done) return;
    if (a === 'next'){ if (r.over) next(); } else if (a === 'name'){ if (!r.over){ r.naming = !r.naming; draw(); } }
    else if (a === 'bee'){ if (r.bee && !r.over){ r.bee = false; const c = r.L.find(x => isL(x) && !r.guess.has(x)); if (c) guess(c); } }
    else if (a[0] === 'k') guess(a[1]);
  }
  document.addEventListener('submit', e => { if (e.target.id === 'fgForm'){ e.preventDefault(); say($s('#fgIn').value); } else if (e.target.id === 'fgWater'){ e.preventDefault(); water($s('#fgIn').value); } });
  document.addEventListener('keydown', e => {
    if (!GMR || GMR.id !== 'flower-hangman' || GMR.at !== 'play' || !R || R.done || e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input, textarea, .calc')) return;
    const k = e.key.toUpperCase();
    if (/^[A-Z]$/.test(k)){ e.preventDefault(); guess(k); }
    else if (e.key === 'Enter' && !e.target.closest('button')){ e.preventDefault(); act(R.over ? 'next' : 'name'); }
  });
  function finish(){
    const r = R; if (r.done) return; r.done = true; const prev = (GM.rec['flower-hangman'] || {}).best || 0, all = r.solved === r.words.length;
    gmRec('flower-hangman', x => { x.best = Math.max(x.best || 0, r.solved); }); S.querySelector('.fg-room').classList.add('end');
    gbResult(S, r, {medal: `${r.solved}/${r.words.length}`, cls: all ? 'p1' : '', title: all ? 'Every pot in bloom' : `${r.solved} of ${r.words.length} in bloom`, sub: `your best: ${Math.max(prev, r.solved)}`, again: 'Fill more pots', btnsFirst: true, extra: '<button class="fg-btn fg-out" data-gb="garden">Go out to the garden</button>'});
  }
  return {start, act, answer(){}, next(){}};
})();
GM_PLAYS['flower-hangman'] = () => GB['flower-hangman'];

/* ---- the start scene: a potting shed. Your quizzes hang on the rails as seed packets, the pots on the bench are how
   many words you'll play, and the door goes out to the garden ---- */
GM_LEN['flower-hangman'] = [['5 pots', 5], ['8 pots', 8], ['12 pots', 12]];
// the words one or more sources can give
const fgWords = (g, keys) => keys.length ? gzWords({pool: gmPool(g, keys)}, 26).length : 0;
const fgCount = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
GM_MENU['flower-hangman'] = g => {
  const src = gmSources(g), sel = gmSel(g), G = fgGarden(g.id), dry = Object.values(G).filter(fgDry).length, grown = Object.keys(G).length, len = GM.opt['flower-hangman'] || 8;
  const qs = src.filter(s => s.kind === 'quiz'), all = qs.length && qs.every(s => sel.includes(s.key));
  const pack = (s, i) => { const n = fgWords(g, [s.key]); return `<label class="gs-src fg-pack${sel.includes(s.key) ? ' on' : ''}${n ? '' : ' none'}" title="${esc(s.title)}"><input type="checkbox" data-gssrc="${esc(s.key)}" ${sel.includes(s.key) ? 'checked' : ''}><span class="fg-pic">${fgHead(FG_KINDS[(i * 5 + 1) % FG_KINDS.length])}</span><b>${esc(s.title)}</b><small>${fgCount(n, 'word')}</small></label>`; };
  const half = src.length > 5 ? Math.ceil(src.length / 2) : src.length;
  return `<div class="fg-room fg-shed"><button class="rc-back fg-leave" data-gx="leave">← Back</button><div class="fg-land"><div class="fg-bg" aria-hidden="true"></div>
    ${qs.length > 1 ? `<button class="fg-btn fg-all" data-gsall data-on="Put them back" data-off="Take them all">${all ? 'Put them back' : 'Take them all'}</button>` : ''}
    <div class="fg-rails" id="gsSrc">${src.length ? `<div class="fg-rail">${src.slice(0, half).map(pack).join('')}</div><div class="fg-rail">${src.slice(half).map((s, i) => pack(s, i + half)).join('')}</div>` : '<p class="fg-bare">No seeds yet. Import a quiz in Practice quizzes, or add glossary terms (Term :: meaning) to the guide.</p>'}</div>
    <div class="fg-bench"><div class="fg-pots">${GM_LEN['flower-hangman'].map(([t, v], i) => `<button class="fg-stack${v === len ? ' on' : ''}" data-gslen="${v}" aria-pressed="${v === len}"><span class="fg-pile n${i + 1}">${'<img alt="" draggable="false" src="assets/garden/pot.webp">'.repeat(i + 1)}</span><b>${t}</b></button>`).join('')}</div>
      <div class="fg-start"><button class="fg-btn go" data-gsgo>Start planting</button><small id="fgSeeds"></small><small id="gsN" hidden></small></div></div>
    <button class="fg-door" data-gb="garden" ${grown ? '' : 'disabled'} aria-label="Go out to the garden"><span>${grown ? 'The garden' : 'Nothing planted yet'}${dry ? `<small>${dry} need${dry === 1 ? 's' : ''} water</small>` : ''}</span></button>
    <button class="fg-man" data-fgsay="man" aria-label="Talk to Mr. Alder"><i></i><img alt="" draggable="false" src="assets/garden/gardener.webp"></button></div></div>`;
};
// only words short enough to spell count here, so the scene counts those instead of questions
GM_MENU['flower-hangman'].upd = (st, n, g) => {
  const w = fgWords(g, gmSel(g)), el = st.querySelector('#fgSeeds'), go = st.querySelector('[data-gsgo]'); if (!el) return;
  el.textContent = w < 2 ? 'Take down a packet or two first' : `${fgCount(w, 'word')} to grow`;
  if (w < 2){ go.disabled = true; go.classList.add('off'); }
  // the first time you ever come in, he says hello
  if (!GM.opt['flower-hangman:met'] && !GMR.greeted && !Object.keys(fgGarden(g.id)).length){ GMR.greeted = true; fgSay(st, FG_HOW, 0); }
};

// What Flower hangman is: a quiet hour with pots, seeds and words you're learning, in an old gardener's shed, on a
//   sunny windowsill and out in the garden you've grown.
// The potting shed, in words: pottering, good-humored, boots and apron, an old tune hummed while the kettle boils; a
//   clarinet waltz over an oom-pah-pah guitar, G major, unhurried.
// The windowsill, in words: still, morning-bright, patient, room to think; a fingerpicked guitar with a few music box
//   notes hanging over it, A major, slow, no drums at all.
// The windowsill in the rain, in words: cozy, drizzle on the glass, a little wistful; lo-fi jazz on a worn electric piano.
// What holds the recordings together: warm, old-record jazz in a small room. The style and the lead change from place to
//   place, but they should sound like one band on one album.
// The garden, in words: grown, sunlit, swaying, a little proud; music box runs like light through leaves and a long,
//   warm clarinet line, C major in a gentle six-eight.
// The title, in words: the garden gate before anyone's up, dew, first light, a kettle not on yet; a slow rolling guitar
//   with single music box notes answering each other over it, F major in an easy six-eight, no clarinet until the shed.
GM_MUSIC['flower-hangman'] = {
title: {   // recorded: "Garden Gate", Google Flow Music (Dec 24): dawn jazz ballad, guitar and electric piano answering each other
  file: 'assets/garden/music/title.mp3', from: 0.7, to: 149.61, fileVol: .45,
  bpm: 72, n: 12, lead: 'musicbox', leadVol: .6, vol: .9, bassType: 'gut', bass: [[0, 0, 12]],
  arp: {at: [0, 2, 4, 6, 8, 10], lo: 50, v: .058, voice: 'guitar', up: 1},
  chords: ['F', 'Dm', 'Bb', 'C', 'F', 'Am', 'Bb', 'C7', 'Dm', 'Am', 'Bb', 'F', 'Gm', 'C7', 'F', 'F'],
  mel: ['r:6 C5:2 F5:4', 'A5:10 r:2', 'r:6 G5:2 F5:4', 'E5:10 r:2', 'r:6 C5:2 F5:4', 'C6:10 r:2', 'Bb5:4 A5:2 G5:6', 'r:12',
    'r:6 A5:2 F5:4', 'E5:10 r:2', 'D5:4 F5:2 Bb5:6', 'A5:10 r:2', 'r:6 G5:2 Bb5:4', 'E5:6 G5:6', 'F5:12', 'r:12'],
},
menu: {   // recorded: "Old Kettle Swing", Google Flow Music (Dec 24): easy 1930s swing, clarinet over the same guitar, bass and brushes
  file: 'assets/garden/music/shed.mp3', from: 0.4, to: 179.91, fileVol: .45,
  bpm: 108, n: 12, lead: 'clarinet', leadVol: .8, vol: .9, bassType: 'gut', bass: [[0, 0, 4]], comp: [4, 8], compV: 'guitar',
  chords: ['G', 'G', 'C', 'G', 'Em', 'Am', 'D7', 'D7', 'G', 'G', 'C', 'Cm', 'G/D', 'D7', 'G', 'G'],
  mel: ['D4:4 G4:4 B4:4', 'D5:8 B4:4', 'C5:4 E5:4 D5:2 C5:2', 'B4:8 r:4', 'G4:4 B4:4 E5:4', 'D5:2 C5:2 A4:8', 'F#4:4 A4:4 C5:4', 'B4:4 A4:8',
    'D4:4 G4:4 B4:4', 'D5:8 G5:4', 'E5:4 D5:4 C5:4', 'D#5:4 C5:8', 'B4:4 D5:4 G4:4', 'A4:4 B4:2 A4:2 F#4:4', 'G4:12', 'r:12'],
},
main: {   // recorded: "Morning Window", Google Flow Music (Dec 24): sunny 1960s bossa nova, nylon guitar, upright bass, brushes
  file: 'assets/garden/music/morning.mp3', from: 0.2, to: 179.17, fileVol: .45, turns: 'rain',
  bpm: 66, lead: 'musicbox', leadVol: .5, vol: .85, bassType: 'gut', bass: [[0, 0, 12]],
  arp: {at: [2, 4, 6, 8, 10, 12, 14], lo: 52, v: .062, voice: 'guitar', up: 1},
  chords: ['A', 'F#m', 'D', 'E', 'A', 'C#m', 'D', 'Esus4|E', 'F#m', 'C#m', 'D', 'A', 'Bm', 'E7', 'A', 'A'],
  mel: ['r:4 E5:4 A5:8', 'r:16', 'r:4 F#5:4 D5:8', 'B4:12 r:4', 'r:4 C#5:4 E5:8', 'r:16', 'r:4 A5:4 F#5:8', 'E5:12 r:4',
    'r:4 A5:4 C#6:8', 'r:16', 'r:4 F#5:4 A5:8', 'E5:12 r:4', 'r:4 D5:4 F#5:8', 'r:4 G#5:4 E5:8', 'A5:12 r:4', 'r:16'],
},
garden: {   // recorded: "Garden Waltz", Google Flow Music (Dec 24): 1960s jazz waltz, vibraphone over the windowsill's guitar, bass and brushes
  file: 'assets/garden/music/garden.mp3', from: 0.2, to: 178.75, fileVol: .45,
  bpm: 84, n: 12, lead: 'clarinet', leadVol: .7, vol: .9, bassType: 'gut', bass: [[0, 0, 6], [6, 7, 6]],
  arp: {at: [0, 2, 4, 6, 8, 10], lo: 64, v: .034, voice: 'musicbox', up: 1},
  chords: ['C', 'Am', 'F', 'G', 'C', 'Em', 'F', 'G', 'Am', 'Em', 'F', 'C', 'Dm', 'G7', 'C', 'C'],
  mel: ['E4:6 G4:6', 'C5:10 B4:2', 'A4:6 C5:6', 'B4:4 A4:2 G4:6', 'E4:6 G4:6', 'B4:8 D5:4', 'C5:6 A4:6', 'G4:12',
    'C5:6 E5:6', 'D5:4 B4:2 G4:6', 'A4:6 F4:6', 'E4:4 F4:2 G4:6', 'A4:6 D5:6', 'B4:4 C5:2 D5:6', 'C5:12', 'r:12'],
}};
// recorded: "Rainy Afternoon", Google Flow Music (Dec 24): takes turns with Morning Window on the windowsill
GM_MUSIC['flower-hangman'].rain = {...GM_MUSIC['flower-hangman'].main, file: 'assets/garden/music/rain.mp3', from: 0, to: 175.03, fileVol: 0.79, turns: 'main'};

/* ---- Mr. Alder, who looks after the shed: he stands by the door, tells you how things go the first time you come in,
   and has a word about your garden after that ---- */
const FG_HOW = [
  'Morning! Come on in, mind the step. I’m Mr. Alder, I look after the garden here.',
  'Those seed packets on the wall are your quizzes. Pick out the ones you’d like to grow.',
  'Then choose how many pots you want to do today. They’re all lined up on the bench there.',
  'There’s a word hiding in each pot. I’ll give you a clue, and you guess it one letter at a time.',
  'Get a letter wrong and the poor flower drops some petals. If it’s going badly, I’ll tell you the first letter.',
  'If you already know the word, type the whole thing. Be sure of it, though, because a wrong guess counts as two wrong letters.',
  'The rarest colors go to people who name the word early and don’t make mistakes on the way.',
  'Get three in a row and one of my bees will come over. Click on her when you’re stuck, and she’ll find you a letter.',
  'Whatever you grow, we’ll plant out in the garden, just through that door. Come back and water it now and then, and you won’t forget the word.'];
function fgTalk(g){
  const F = Object.values(fgGarden(g.id)), dry = F.filter(fgDry).length, seeds = F.filter(f => f.w && !gzVague(f.clue || '')), seed = seeds.length, rest = seeds.length && seeds.every(fgResting), rare = F.filter(f => f.r === 2 && !f.w).length;
  if (!F.length) return FG_HOW;
  if (dry) return [dry === 1 ? 'One of your flowers is looking thirsty. You might want to water it before you plant any more.' : `${dry} of your flowers are looking thirsty. You might want to water them before you plant any more.`];
  if (rest) return [seed === 1 ? 'Shame about that last flower, but I saved the seed. Try some other words for now, and we’ll come back to it.' : 'Shame about those flowers, but I saved the seeds. Try some other words for now, and we’ll come back to them.']
  if (seed) return [seed === 1 ? 'We lost one of your flowers last time, but I saved the seed. We’ll try that word again first.' : `We’ve lost ${seed} of your flowers so far, but I saved the seeds. We’ll try those words again first.`];
  if (rare) return [rare === 1 ? 'I love that rare flower you grew. The bees do too.' : 'Those rare flowers of yours look great. I had my tea next to them this morning.'];
  return ['Your garden’s looking good. There’s still plenty of room for more.'];
}
function fgSay(st, lines, i){
  const old = st.querySelector('.fg-words'); if (old) old.remove(); if (!lines || i >= lines.length) return;
  st.querySelector('.fg-shed').insertAdjacentHTML('beforeend', `<div class="fg-words" role="status"><p>${esc(lines[i])}</p><div>${lines === FG_HOW ? i + 1 < lines.length ? '<button class="fg-btn" data-fgsay="skip">I’ll work it out</button>' : '' : '<button class="fg-btn" data-fgsay="how">How does this work?</button>'}<button class="fg-btn go" data-fgsay="next">${i + 1 < lines.length ? 'Go on' : 'Right you are'}</button></div></div>`);
  GMR.talk = [lines, i];
}
document.addEventListener('click', e => {
  const b = e.target.closest('#gmStage [data-fgsay]'); if (!b || !GMR || GMR.id !== 'flower-hangman') return;
  const st = $('#gmStage'), a = b.dataset.fgsay, g = guideById(GMR.gid);
  if (a === 'man') fgSay(st, st.querySelector('.fg-words') ? null : fgTalk(g), 0);
  else if (a === 'how') fgSay(st, FG_HOW, 1);
  else { const [l, i] = GMR.talk; fgSay(st, a === 'skip' ? null : l, i + 1); if ((a === 'skip' || i + 1 >= l.length) && l === FG_HOW){ GM.opt['flower-hangman:met'] = 1; gmSave(); } }
});

// the mouse wheel moves the row of seed packets it's over sideways; at either end the wheel goes back to normal
document.addEventListener('wheel', e => {
  const rail = e.target.closest && e.target.closest('.fg-rail'); if (!rail || e.ctrlKey || e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
  const max = rail.scrollWidth - rail.clientWidth; if (max < 2) return;
  const by = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? rail.clientWidth : 1), to = Math.max(0, Math.min(max, rail.scrollLeft + by));
  if (Math.abs(to - rail.scrollLeft) < 1) return;
  e.preventDefault(); rail.scrollLeft = to;
}, {passive: false});
