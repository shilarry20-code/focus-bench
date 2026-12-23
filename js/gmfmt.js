/* ---------- Games: ways to answer ----------
   Not every question has to be "pick A, B, C or D". These formats test the same material in other ways, built from
   what the guide already holds (quiz questions, Term :: meaning, flashcards, numbered steps):
     pick   choose the right answer (the usual question)
     tf     true or false: is this the right answer / the right meaning?
     match  connect 3 terms (or questions) to their meanings (answers)
     order  put 3 to 4 steps in order (the guide's numbered lists, timelines and "+++ order:" blocks; never a worked example)
     build  build the answer from letter tiles, or type a number answer on a keypad (tap only)
     spot   three statements, one is false: find it
   gfMake(fmt) builds one item (falling back to an easier format when the guide doesn't have what that format needs),
   gfShow(host, item, done) draws it and calls done({ok, quality, ms, fb}) once it's answered. Every answer goes in the
   game's log (so the results list what to review) and quiz questions still count toward their history. */

const GF_NAME = {pick: 'Pick one', tf: 'True or false', match: 'Match', order: 'Put in order', build: 'Build it', spot: 'Spot the wrong one'};
const GF_FALL = {build: 'pick', order: 'match', match: 'pick', spot: 'tf', tf: 'pick', pick: null};
// how quick counts as quick for each format (seconds), for games that reward speed
const GF_FAST = {pick: 6, tf: 3.5, match: 11, order: 11, build: 11, spot: 7};

// pairs to match or check: terms and meanings from the guide, plus short quiz questions and their answers
function gfPairs(){
  const r = GMR, out = [], seen = new Set();
  (r.pool || []).forEach(q => {
    let l, rt, h = '', decoys = [];
    if (q.card && q.pairL && q.pairR){ l = gmPlain(q.pairL); rt = gmPlain(q.pairR); h = q.card.h ? gmPlain(q.card.h) : ''; }
    else if (q.ch && q.ok != null){
      l = gmPlain(q.q); rt = gmPlain(q.ch[q.ok]);
      decoys = q.ch.filter((_, i) => i !== q.ok).map(c => gmPlain(c)).filter(c => c && c.length <= 110 && !/^(true|false|yes|no)$/i.test(c));
    }
    if (!l || !rt || l.length > 120 || rt.length > 110 || /^(true|false|yes|no)$/i.test(rt)) return;
    const k = normAns(rt); if (!k || seen.has(k)) return; seen.add(k);
    out.push({l, r: rt, h, decoys, review: q.review || '', tag: q.tag || 'Terms', term: !!q.card, num: !!gfNum(rt)});
  });
  return out;
}
// a number answer like 4,000 or $3,333.33 or 7.65%
const gfNum = s => { const t = gmPlain(s).replace(/\s/g, ''); return /^[-−]?\$?\d[\d,]*(\.\d+)?%?$/.test(t) ? t : null; };
const gfNumVal = s => parseFloat(String(s).replace(/[−]/g, '-').replace(/[$,%\s]/g, ''));

function gfMake(fmt){
  for (let f = fmt; f; f = GF_FALL[f]){ const it = gfBuild(f); if (it) return it; }
  return gfBuild('pick');
}
function gfBuild(fmt){
  const r = GMR, pairs = () => gfPairs();
  if (fmt === 'pick'){ const q = gmNextQ(); return q ? {fmt, q} : null; }
  if (fmt === 'tf'){
    const q = gmNextQ(); if (!q) return null;
    // a real true/false question from a quiz: ask it as it is
    if (q.src && q.src.type === 'tf') return {fmt, q, real: true};
    const right = q.ch[q.ok], wrong = q.ch.filter((_, i) => i !== q.ok), say = Math.random() < .5 || !wrong.length ? right : wrong[Math.floor(Math.random() * wrong.length)];
    // a term card asks either "what does this term mean" (the answer is a meaning) or the other way round
    const term = q.card && q.card.kind === 'term' && q.pairL && q.pairR, flipped = term && normAns(right) === normAns(q.pairL);
    const plain = term ? (flipped ? `${gmPlain(say)} means: ${gmPlain(q.pairR)}` : `${gmPlain(q.pairL)} means: ${gmPlain(say)}`) : `${gmPlain(q.q)} Answer: ${gmPlain(say)}`;
    const text = term ? (flipped ? `<b>${qInline(say)}</b> means: ${qInline(q.pairR)}` : `<b>${qInline(q.pairL)}</b> means: ${qInline(say)}`) : `${qInline(q.q)}<span class="gf-arrow">Answer: <b>${qInline(say)}</b></span>`;
    return {fmt, q, text, plain, truth: say === right, right, say};
  }
  if (fmt === 'match'){
    const all = pairs(); if (all.length < 3) return null;
    // group by same section/quiz & answer shape (number vs text) so pairs aren't obvious by elimination
    const byKey = new Map();
    all.forEach(x => { const k = (x.term ? 't:' + x.h : 'q:' + x.tag) + ':' + (x.num ? 'n' : 's'); (byKey.get(k) || byKey.set(k, []).get(k)).push(x); });
    const groups = [...byKey.values()].filter(g => g.length >= 3);
    const src = groups.length ? groups[Math.floor(Math.random() * groups.length)] : all;
    const p = gmShuffle(src).slice(0, 3);
    // add up to 2 plausible decoys on the right so the last pair isn't a freebie
    const used = new Set(p.map(x => normAns(x.r))), decoys = [];
    const cand = gmShuffle(p.flatMap(x => x.decoys || []).concat(src.filter(x => !p.includes(x)).map(x => x.r)).concat(all.filter(x => !p.includes(x) && x.num === p[0].num).map(x => x.r)));
    for (const d of cand){ const k = normAns(d); if (k && !used.has(k)){ used.add(k); decoys.push(d); if (decoys.length >= 2) break; } }
    const rights = gmShuffle(p.map((x, i) => ({idx: i, text: x.r})).concat(decoys.map(text => ({idx: -1, text}))));
    return {fmt, pairs: p, rights};
  }
  if (fmt === 'spot'){
    const all = pairs(); if (all.length < 4) return null;
    // group by same section/quiz & answer shape, and prefer the false item's own wrong choice (decoy) so it's believable
    const byKey = new Map();
    all.forEach(x => { const k = (x.term ? 't:' + x.h : 'q:' + x.tag) + ':' + (x.num ? 'n' : 's'); (byKey.get(k) || byKey.set(k, []).get(k)).push(x); });
    const groups = [...byKey.values()].filter(g => g.length >= 4);
    const src = groups.length ? groups[Math.floor(Math.random() * groups.length)] : all;
    const p = gmShuffle(src).slice(0, 4), bad = Math.floor(Math.random() * 3);
    const st = p.slice(0, 3).map((x, i) => {
      let fake = p[3].r;
      if (i === bad && x.decoys && x.decoys.length) fake = x.decoys[Math.floor(Math.random() * x.decoys.length)];
      return {l: x.l, r: i === bad ? fake : x.r, real: x.r, review: x.review, h: x.h};
    });
    return {fmt, st, bad};
  }
  if (fmt === 'order'){
    const g = typeof guideById === 'function' ? guideById(r.gid) : null, seqs = g && typeof tlSeqs === 'function' ? tlSeqs(g).filter(s => s.items.length >= 3) : [];
    if (!seqs.length) return null;
    const s = seqs[Math.floor(Math.random() * seqs.length)], n = Math.min(4, s.items.length), at = Math.floor(Math.random() * (s.items.length - n + 1));
    const items = s.items.slice(at, at + n); let ord; do { ord = gmShuffle(items.map((_, k) => k)); } while (ord.every((v, k) => v === k));
    return {fmt, t: s.t, items, tray: ord, first: at + 1};
  }
  if (fmt === 'build'){
    // a number answer gets the keypad; a short term gets letter tiles
    const g = typeof guideById === 'function' ? guideById(r.gid) : null;
    const shorts = g && typeof gmShortPool === 'function' ? gmShortPool(g, gmSel(g)).filter(q => gfNum(q.answer)) : [];
    const qs = (r.pool || []).filter(q => q.ch && q.ok != null && gfNum(q.ch[q.ok])).concat(shorts);
    const terms = (r.pool || []).filter(q => q.card && q.card.kind === 'term' && q.pairL && q.pairR && /^[A-Za-z][A-Za-z '\-]{1,15}$/.test(gmPlain(q.pairL)) && gmPlain(q.pairL).replace(/[^A-Za-z]/g, '').length >= 3);
    const useNum = qs.length && (!terms.length || Math.random() < .5);
    if (useNum){ const q = qs[Math.floor(Math.random() * qs.length)]; return {fmt, kind: 'num', q, prompt: q.q, ans: gmPlain(q.short ? q.answer : q.ch[q.ok]), typed: ''}; }
    if (terms.length){
      const q = terms[Math.floor(Math.random() * terms.length)], word = gmPlain(q.pairL), letters = word.toUpperCase().replace(/[^A-Z]/g, '').split('');
      const abc = 'ABCDEFGHIKLMNOPRSTUWY', extra = Array.from({length: Math.min(3, Math.max(2, 10 - letters.length))}, () => abc[Math.floor(Math.random() * abc.length)]);
      return {fmt, kind: 'word', q, prompt: q.pairR, word, slots: word.toUpperCase().split('').map(c => /[A-Z]/.test(c) ? null : c), tiles: gmShuffle(letters.concat(extra)).map((c, i) => ({c, i, used: false}))};
    }
    return null;
  }
  return null;
}

// count an answer that isn't a plain quiz question: log it for the results, cheer, play the sound
function gfLog(q, ok){
  const r = GMR; if (!r) return ok; r.log.push({q, pick: ok ? 0 : 1, ok});
  if (ok){ const st = document.getElementById('gmStage'); if (st){ st.classList.remove('cheer'); void st.offsetWidth; st.classList.add('cheer'); setTimeout(() => st.classList.remove('cheer'), 1700); } }
  if (typeof gsAnswer === 'function') gsAnswer(ok);
  return ok;
}

// draw an item into host; done({ok, quality, ms, fb}) when it's answered. opts.tag shows above the question.
function gfShow(host, it, done, opts){
  // opts (all optional): tag, a label in the corner; fast, count the answer as fast (an item can set it while the question is up);
  // fastAdd, extra seconds to count as fast
  opts = opts || {}; const t0 = Date.now(), r = GMR; gfShow.last = it;   // (the item on screen: tests read it)
  const fin = (ok, quality, fb) => { if (it.over) return; it.over = true; host.querySelectorAll('button').forEach(b => { if (!b.classList.contains('gf-keep')) b.disabled = true; }); done({ok, quality: quality == null ? (ok ? 1 : 0) : quality, ms: Date.now() - t0, fb, fmt: it.fmt, fast: !!opts.fast || (Date.now() - t0) / 1000 <= GF_FAST[it.fmt] + (opts.fastAdd || 0)}); };
  const head = (q) => `<div class="gf-head"><span class="gf-fmt gf-${it.fmt}">${GF_NAME[it.fmt]}</span>${opts.tag ? `<span class="gf-tag">${opts.tag}</span>` : ''}</div><p class="gf-q">${q}</p>`;
  if (it.fmt === 'pick' || (it.fmt === 'tf' && it.real)){
    const q = it.q; host.innerHTML = `<div class="gf gf-box">${head(qInline(q.q))}<div class="gf-ch">${q.ch.map((c, i) => `<button class="gf-a" data-gfa="${i}"><span class="gf-k">${it.fmt === 'tf' ? (i ? 'F' : 'T') : 'ABCD'[i]}</span><span>${qInline(c)}</span></button>`).join('')}</div></div>`;
    host.querySelectorAll('[data-gfa]').forEach(b => b.onclick = () => { const i = +b.dataset.gfa, ok = gmRecord(q, i);
      host.querySelectorAll('[data-gfa]').forEach((x, k) => { if (k === q.ok) x.classList.add('right'); else if (k === i) x.classList.add('wrong'); });
      fin(ok, null, gmFeedHtml(q, i)); });
    return;
  }
  if (it.fmt === 'tf'){
    host.innerHTML = `<div class="gf gf-box">${head('Is this right?')}<div class="gf-stmt">${it.text}</div><div class="gf-ch two"><button class="gf-a gf-t" data-gft="1"><span class="gf-k">T</span><span>True</span></button><button class="gf-a gf-f" data-gft="0"><span class="gf-k">F</span><span>False</span></button></div></div>`;
    host.querySelectorAll('[data-gft]').forEach(b => b.onclick = () => { const said = b.dataset.gft === '1', ok = said === it.truth;
      b.classList.add(ok ? 'right' : 'wrong'); if (!ok) host.querySelector(`[data-gft="${it.truth ? 1 : 0}"]`).classList.add('right');
      gfLog({q: `True or false: ${it.plain}`, ch: [it.truth ? 'True' : 'False', said ? 'True' : 'False'], ok: 0, review: it.q.review || '', tag: it.q.tag || 'True or false'}, ok);
      fin(ok, null, ok ? `<b class="gm-ok">Right!</b> ${it.truth ? 'That’s correct.' : `It’s actually <b>${qInline(it.right)}</b>.`}` : `<b class="gm-no">Not quite.</b> ${it.truth ? 'That one was true.' : `It’s false: the answer is <b>${qInline(it.right)}</b>.`}${it.q.review ? ` Review: ${esc(gmPlain(it.q.review))}.` : ''}`); });
    return;
  }
  if (it.fmt === 'match'){
    let pickL = null, miss = 0, got = 0;
    const L = it.pairs, R = it.rights;
    host.innerHTML = `<div class="gf gf-box">${head(L[0].term ? 'Match each term to its meaning.' : 'Match each question to its answer.')}<div class="gf-mt"><div class="gf-col">${L.map((p, i) => `<button class="gf-m l" data-gml="${i}">${qInline(p.l)}</button>`).join('')}</div><div class="gf-col">${R.map((x, k) => `<button class="gf-m r" data-gmr="${k}">${qInline(x.text)}</button>`).join('')}</div></div><p class="gf-note" id="gfNote">Tap one on the left, then its match on the right.</p></div>`;
    const note = h => { const e = host.querySelector('#gfNote'); if (e) e.innerHTML = h; };
    host.querySelectorAll('[data-gml]').forEach(b => b.onclick = () => { if (b.classList.contains('done')) return; host.querySelectorAll('[data-gml]').forEach(x => x.classList.remove('on')); b.classList.add('on'); pickL = +b.dataset.gml; });
    host.querySelectorAll('[data-gmr]').forEach(b => b.onclick = () => { if (pickL == null || b.classList.contains('done')) return; const k = +b.dataset.gmr, j = R[k].idx, lb = host.querySelector(`[data-gml="${pickL}"]`);
      if (j === pickL){ lb.classList.remove('on'); lb.classList.add('done'); b.classList.add('done'); b.style.order = -1; got++; pickL = null;
        if (got === L.length){ const ok = miss <= 1, q = miss === 0 ? 1 : miss === 1 ? .5 : 0;
          gfLog({q: `Match: ${L.map(p => gmPlain(p.l)).join(' · ')}`, ch: [L.map(p => `${gmPlain(p.l)} → ${gmPlain(p.r)}`).join('; '), `${miss} wrong pair${miss === 1 ? '' : 's'}`], ok: 0, review: L.map(p => p.review).filter(Boolean)[0] || '', tag: L[0].tag}, miss === 0);
          fin(ok, q, miss === 0 ? '<b class="gm-ok">All matched, no mistakes!</b>' : miss === 1 ? '<b>Matched, with one wrong try.</b> Half power.' : `<b class="gm-no">${miss} wrong tries.</b> The right pairs are lit up.`); } }
      else { miss++; b.classList.add('bad'); lb.classList.add('bad'); setTimeout(() => { b.classList.remove('bad'); lb.classList.remove('bad'); }, 600);
        note(`<b class="gm-no">Not a pair.</b> ${miss} wrong ${miss === 1 ? 'try' : 'tries'}${miss >= 2 ? ': this one fizzles, but finish the matches to see them.' : '.'}`); } });
    return;
  }
  if (it.fmt === 'spot'){
    host.innerHTML = `<div class="gf gf-box">${head('Two of these are right. Tap the one that’s wrong.')}<div class="gf-ch one">${it.st.map((s, i) => `<button class="gf-a gf-st" data-gfs="${i}"><span class="gf-k">${i + 1}</span><span><b>${qInline(s.l)}</b> — ${qInline(s.r)}</span></button>`).join('')}</div></div>`;
    host.querySelectorAll('[data-gfs]').forEach(b => b.onclick = () => { const i = +b.dataset.gfs, ok = i === it.bad, s = it.st[it.bad];
      host.querySelector(`[data-gfs="${it.bad}"]`).classList.add('right'); if (!ok) b.classList.add('wrong');
      gfLog({q: `Spot the wrong one: ${it.st.map(x => `${gmPlain(x.l)} — ${gmPlain(x.r)}`).join(' / ')}`, ch: [`${gmPlain(s.l)} — ${gmPlain(s.real)}`, `${gmPlain(it.st[i].l)} was right`], ok: 0, review: s.review || '', tag: 'Spot the wrong one'}, ok);
      fin(ok, null, `${ok ? '<b class="gm-ok">Spotted it!</b>' : '<b class="gm-no">That one was right.</b>'} <b>${qInline(s.l)}</b> really goes with <b>${qInline(s.real)}</b>.${!ok && s.review ? ` Review: ${esc(gmPlain(s.review))}.` : ''}`); });
    return;
  }
  if (it.fmt === 'order'){
    const slots = Array(it.items.length).fill(null);
    const draw = () => {
      host.innerHTML = `<div class="gf gf-box">${head(`Put these in order: <b>${esc(it.t)}</b>${it.first > 1 ? ` <small>(from step ${it.first})</small>` : ''}`)}<ol class="gf-slots">${slots.map((v, k) => `<li class="${v != null ? 'on' : ''}"><i>${k + 1}</i>${v != null ? `<button class="gf-card" data-gos="${k}">${qInline(it.items[v])}</button>` : '<span>Tap a card</span>'}</li>`).join('')}</ol>
        <div class="gf-tray">${it.tray.filter(v => !slots.includes(v)).map(v => `<button class="gf-card loose" data-got="${v}">${qInline(it.items[v])}</button>`).join('')}</div>${!slots.includes(null) ? '<button class="gf-go gf-keep" data-goc>Lock it in</button>' : ''}</div>`;
      host.querySelectorAll('[data-got]').forEach(b => b.onclick = () => { const i = slots.indexOf(null); if (i >= 0){ slots[i] = +b.dataset.got; draw(); } });
      host.querySelectorAll('[data-gos]').forEach(b => b.onclick = () => { slots[+b.dataset.gos] = null; draw(); });
      const c = host.querySelector('[data-goc]'); if (c) c.onclick = () => {
        const n = slots.filter((v, k) => v === k).length, ok = n === slots.length;
        host.querySelectorAll('.gf-slots li').forEach((li, k) => li.classList.add(slots[k] === k ? 'ok' : 'bad')); c.remove();
        host.querySelectorAll('[data-gos]').forEach(b => b.disabled = true);
        gfLog({q: `Put in order: ${it.t}`, ch: [it.items.join(' → '), slots.map(v => it.items[v]).join(' → ')], ok: 0, review: `“${it.t}” in the guide`, tag: 'Put in order'}, ok);
        fin(ok, n / slots.length, ok ? '<b class="gm-ok">Perfect order!</b>' : `<b class="gm-no">${n} of ${slots.length} in place.</b> The right order: ${it.items.map(x => qInline(x)).join(' → ')}`);
      };
    };
    draw(); return;
  }
  if (it.fmt === 'build' && it.kind === 'num'){
    const keys = ['7', '8', '9', '4', '5', '6', '1', '2', '3', '.', '0', '-'];
    const draw = () => {
      host.innerHTML = `<div class="gf gf-box">${head(qInline(it.prompt))}<div class="gf-num"><div class="gf-screen">${esc(it.typed) || '<span>Type the number</span>'}</div><div class="gf-pad">${keys.map(k => `<button class="gf-key gf-keep" data-gk="${k}">${k === '-' ? '−' : k}</button>`).join('')}<button class="gf-key gf-keep wide" data-gk="del">Delete</button><button class="gf-key gf-keep go" data-gk="ok">Enter</button></div></div><p class="gf-note">Just the number: no $, commas or % needed.</p></div>`;
      host.querySelectorAll('[data-gk]').forEach(b => b.onclick = () => { if (it.over) return; const k = b.dataset.gk;
        if (k === 'del'){ it.typed = it.typed.slice(0, -1); draw(); return; }
        if (k === 'ok'){ if (!it.typed) return; const want = gfNumVal(it.ans), got = gfNumVal(it.typed), ok = Math.abs(want - got) <= Math.max(.011, Math.abs(want) * .0005);
          if (it.q.short){
            gfLog({q: it.prompt, ch: [it.ans, it.typed || '(blank)'], ok: 0, review: it.q.review || '', tag: it.q.tag || 'Build it', why: it.q.why || ''}, ok);
            if (it.q.src) try { recordAnswer(it.q.src, ok); } catch(e){}
          } else {
            gmRecord(it.q, ok ? it.q.ok : (it.q.ok === 0 ? 1 : 0));   // counts toward the quiz question like any answer
          }
          const sc = host.querySelector('.gf-screen'); sc.classList.add(ok ? 'right' : 'wrong'); host.querySelectorAll('.gf-key').forEach(x => x.disabled = true);
          fin(ok, null, ok ? `<b class="gm-ok">Exactly right!</b> ${esc(it.ans)}.` : `<b class="gm-no">Not quite.</b> You typed ${esc(it.typed)}; the answer is <b>${esc(it.ans)}</b>.${it.q.why ? ' ' + qInline(it.q.why) : ''}${it.q.review ? ` Review: ${esc(gmPlain(it.q.review))}.` : ''}`); return; }
        if (it.typed.length < 14 && !(k === '-' && it.typed) && !(k === '.' && it.typed.includes('.'))){ it.typed += k; draw(); } });
    };
    draw(); return;
  }
  if (it.fmt === 'build'){
    const draw = () => {
      host.innerHTML = `<div class="gf gf-box">${head(`Build the term that means: ${qInline(it.prompt)}`)}<div class="gf-word">${it.slots.map((c, k) => c === ' ' ? '<i class="gap"></i>' : /[^A-Z]/.test(it.word.toUpperCase()[k]) ? `<i class="fix">${esc(c)}</i>` : `<button class="gf-slot gf-keep${c ? ' on' : ''}" data-gws="${k}">${c ? esc(c.c || c) : ''}</button>`).join('')}</div>
        <div class="gf-tiles">${it.tiles.map((t, i) => `<button class="gf-tile gf-keep${t.used ? ' used' : ''}" data-gwt="${i}"${t.used ? ' disabled' : ''}>${t.c}</button>`).join('')}</div></div>`;
      host.querySelectorAll('[data-gwt]').forEach(b => b.onclick = () => { if (it.over) return; const t = it.tiles[+b.dataset.gwt], k = it.slots.findIndex((c, j) => c == null && /[A-Z]/.test(it.word.toUpperCase()[j])); if (k < 0) return;
        it.slots[k] = t; t.used = true;
        if (!it.slots.some((c, j) => c == null && /[A-Z]/.test(it.word.toUpperCase()[j]))){
          const got = it.slots.map(c => typeof c === 'object' && c ? c.c : c).join(''), ok = got === it.word.toUpperCase();
          gfLog({q: `Build the term that means: ${gmPlain(it.prompt)}`, ch: [it.word, got], ok: 0, review: it.q.review || '', tag: it.q.tag || 'Build it'}, ok);
          draw(); host.querySelectorAll('.gf-slot').forEach(x => x.classList.add(ok ? 'right' : 'wrong')); host.querySelectorAll('.gf-tile,.gf-slot').forEach(x => x.disabled = true);
          fin(ok, null, ok ? `<b class="gm-ok">Built it!</b> <b>${esc(it.word)}</b>.` : `<b class="gm-no">Not quite.</b> The term is <b>${esc(it.word)}</b>.${it.q.review ? ` Review: ${esc(gmPlain(it.q.review))}.` : ''}`); return; }
        draw(); });
      host.querySelectorAll('[data-gws]').forEach(b => b.onclick = () => { if (it.over) return; const k = +b.dataset.gws, t = it.slots[k]; if (t && typeof t === 'object'){ t.used = false; it.slots[k] = null; draw(); } });
    };
    draw(); return;
  }
}
