/* ---------- Flower hangman ----------
   A pot on a windowsill. Every word starts as a closed bud: right letters open it, wrong letters shake petals loose.
   You can name the whole word at any time; the more of it was still hidden, the rarer the flower. Solved words are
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
const FG_KINDS = Object.keys(FG_FLOWERS), FG_LIVES = 6;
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
const fgLost = (kind, miss) => Math.round(FG_FLOWERS[kind].n * Math.min(miss, FG_LIVES) / FG_LIVES);

/* the garden: one entry per word of a guide. k: kind, r: rarity, w: wilted, s: times recalled, t: when last recalled */
function fgGarden(gid){ const rec = GM.rec['flower-hangman'] || (GM.rec['flower-hangman'] = {plays: 0}); rec.garden = rec.garden || {}; return rec.garden[gid] || (rec.garden[gid] = {}); }
function fgPlant(gid, w, won, rare){
  const G = fgGarden(gid), key = w.word.toLowerCase(), old = G[key];
  if (won) G[key] = {k: fgKind(w.word), r: Math.max(rare, old ? old.r || 0 : 0), s: (old && !old.w ? old.s || 0 : 0) + 1, t: Date.now(), word: w.word, clue: w.clue};
  else G[key] = {k: fgKind(w.word), r: old ? old.r || 0 : 0, s: 0, t: Date.now(), w: 1, word: w.word, clue: w.clue};
  gmSave();
}

GB['flower-hangman'] = (() => {
  let R, S;
  const isL = c => /[A-Z]/.test(c), $s = q => S.querySelector(q);
  function start(r, st){
    R = r; S = st;
    // wilted words come first, then the pool's own order
    const G = fgGarden(r.gid), all = gzWords(r, 26), sick = all.filter(w => (G[w.word.toLowerCase()] || {}).w);
    r.words = sick.concat(all.filter(w => !sick.includes(w))).slice(0, r.len || 5); r.wi = -1; r.solved = 0; r.run = 0; r.bee = false;
    st.innerHTML = `<div class="fg-room"><div class="fg-bg" aria-hidden="true"><div class="fg-pane"></div><div class="fg-sill"></div></div>
      <button class="rc-back fg-leave" data-gx="leave">← Leave the windowsill</button>
      <div class="fg-row" aria-hidden="true" id="fgRow"></div>
      <div class="fg-plant" aria-hidden="true"><img class="fg-pot" alt="" draggable="false" src="assets/garden/pot.webp"><div class="fg-stalk" id="fgStalk"><div class="fg-stem" id="fgStem"></div><div class="fg-hold" id="fgHold"></div></div></div>
      <div class="fg-fall" id="fgFall" aria-hidden="true"></div><button class="fg-bee" id="fgBee" data-gb="bee" hidden aria-label="Let the bee find a letter"><img alt="" draggable="false" src="assets/garden/bee.webp"></button>
      <div class="fg-side" id="gbMain"></div></div>`;
    if (r.words.length < 2){ gzNone(S, 'Flower hangman'); r.done = true; return; }
    $s('#gbMain').innerHTML = `<div class="fg-tag"><small id="fgN"></small><p id="fgClue"></p></div><div class="fh-word" id="fgWord"></div><div class="fg-say" id="gbFeed" aria-live="polite"></div><div id="fgPad"></div>`;
    next();
  }
  function next(){
    const r = R; r.wi++; if (r.wi >= r.words.length){ finish(); return; }
    r.cur = r.words[r.wi]; gmSeen(r.cur.q); r.miss = 0; r.guess = new Set(); r.over = false; r.naming = false; r.rare = 0; r.kind = fgKind(r.cur.word);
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
    const lost = fgOrder(FG_FLOWERS[r.kind].n).slice(0, r.over && r.won ? 0 : fgLost(r.kind, r.miss));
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
    if (found(r) === r.need.size) end(true, 0); else if (r.miss >= FG_LIVES) end(false, 0); else draw();
  }
  // naming the whole word: how much of it was still hidden decides how rare the flower is
  const plain = t => t.toUpperCase().replace(/[^A-Z]/g, '');
  function say(v){
    const r = R; if (r.over || !plain(v)) return;
    if (plain(v) === plain(r.cur.word)){ const hid = 1 - found(r) / r.need.size; end(true, hid >= .75 ? 2 : hid >= .4 ? 1 : 0); return; }
    r.miss += 2; r.naming = false; shake(); if (r.miss >= FG_LIVES) end(false, 0); else { draw(); gbFeed(S, `Not “${esc(v.trim())}”.`); }
  }
  function shake(){ const k = $s('#fgStalk'); k.classList.remove('hit', 'grow'); void k.offsetWidth; k.classList.add('hit'); }
  function end(won, rare){
    const r = R; r.over = true; r.won = won; r.rare = rare; r.naming = false; gzRecord(r.cur, won); fgPlant(r.gid, r.cur, won, rare);
    if (won){ r.solved++; r.run++; if (r.run % 3 === 0) r.bee = true; } else r.run = 0;
    draw(); $s('#fgStalk').classList.add(won ? 'bloom' : 'wilt');
    $s('#fgRow').insertAdjacentHTML('beforeend', `<div class="fg-mini${won ? '' : ' wilt'}">${fgHead(r.kind, {open: won ? 1 : .3, lost: won ? 0 : Math.ceil(FG_FLOWERS[r.kind].n / 2), rare})}</div>`);
    gbFeed(S, won ? `<b>${['', 'A deep-colored ', 'A rare '][rare]}${rare ? r.kind : r.kind[0].toUpperCase() + r.kind.slice(1)}</b> for your garden.` : `It was <b>${esc(r.cur.word)}</b>. The seed’s still good.${r.cur.q.review ? ` <span class="gm-rev">Review: ${qInline(r.cur.q.review)}</span>` : ''}`);
  }
  function act(a){
    const r = R; if (r.done) return;
    if (a === 'next'){ if (r.over) next(); } else if (a === 'name'){ if (!r.over){ r.naming = !r.naming; draw(); } }
    else if (a === 'bee'){ if (r.bee && !r.over){ r.bee = false; const c = r.L.find(x => isL(x) && !r.guess.has(x)); if (c) guess(c); } }
    else if (a[0] === 'k') guess(a[1]);
  }
  document.addEventListener('submit', e => { if (e.target.id === 'fgForm'){ e.preventDefault(); say($s('#fgIn').value); } });
  document.addEventListener('keydown', e => {
    if (!GMR || GMR.id !== 'flower-hangman' || GMR.at !== 'play' || !R || R.done || e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input, textarea, .calc')) return;
    const k = e.key.toUpperCase();
    if (/^[A-Z]$/.test(k)){ e.preventDefault(); guess(k); }
    else if (e.key === 'Enter' && !e.target.closest('button')){ e.preventDefault(); act(R.over ? 'next' : 'name'); }
  });
  function finish(){
    const r = R; if (r.done) return; r.done = true; const prev = (GM.rec['flower-hangman'] || {}).best || 0, all = r.solved === r.words.length;
    gmRec('flower-hangman', x => { x.best = Math.max(x.best || 0, r.solved); }); S.querySelector('.fg-room').classList.add('end');
    gbResult(S, r, {medal: `${r.solved}/${r.words.length}`, cls: all ? 'p1' : '', title: all ? 'Every pot in bloom' : `${r.solved} of ${r.words.length} in bloom`, sub: `your best: ${Math.max(prev, r.solved)}`, again: 'Fill more pots'});
  }
  return {start, act, answer(){}, next(){}};
})();
GM_PLAYS['flower-hangman'] = () => GB['flower-hangman'];
