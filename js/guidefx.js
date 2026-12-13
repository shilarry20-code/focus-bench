/* ---------- Study guide extras: blanks, step-by-step solutions, quick checks, glossary hover, Cheat sheet, Print ----------
   The Markdown for these lives in mdRender (guides.js); this file makes them work on the page. */

/* ---- clicking: blanks, steps, quick checks ---- */
document.addEventListener('click', e => {
  const bl = e.target.closest('.g-cloze'); if (bl){ e.preventDefault(); bl.classList.toggle('on'); bl.setAttribute('aria-label', bl.classList.contains('on') ? 'Blank, revealed. Click to hide' : 'Blank. Click to reveal'); return; }
  const tm = e.target.closest('.g-term'); if (tm){ document.querySelectorAll('.g-term.on').forEach(x => x !== tm && x.classList.remove('on')); tm.classList.toggle('on'); return; }
  if (!e.target.closest('.g-term')) document.querySelectorAll('.g-term.on').forEach(x => x.classList.remove('on'));
  const sb = e.target.closest('[data-gstep]'); if (sb){ gSteps(sb.closest('.g-steps'), sb.dataset.gstep); return; }
  const mv = e.target.closest('[data-gmove]'); if (mv){ const li = mv.closest('li'), ol = li.parentNode;
    if (+mv.dataset.gmove < 0 && li.previousElementSibling) ol.insertBefore(li, li.previousElementSibling); else if (+mv.dataset.gmove > 0 && li.nextElementSibling) ol.insertBefore(li.nextElementSibling, li);
    ol.closest('.g-check').classList.remove('done'); ol.querySelectorAll('li').forEach(x => x.classList.remove('ok', 'no')); mv.focus(); return; }
  const ck = e.target.closest('[data-gcheck]'); if (ck){ gCheck(ck.closest('.g-check'), ck.dataset.gcheck); return; }
  const ga = e.target.closest('[data-ga]'); if (!ga) return;
  if (ga.dataset.ga === 'qa-open' || ga.dataset.ga === 'qa-close') document.querySelectorAll('#page-guides .g-cloze').forEach(x => x.classList.toggle('on', ga.dataset.ga === 'qa-open'));
  if (ga.dataset.ga === 'print'){ gPrint(); }
});
function gSteps(box, act){
  const steps = [...box.querySelectorAll('.g-step')], n = steps.length;
  let shown = act === 'all' ? n : act === 'reset' ? 0 : act === 'set' ? Math.min(n, +box.dataset.shown || 0) : Math.min(n, +box.dataset.shown + 1);
  box.dataset.shown = shown;
  steps.forEach((s, k) => { s.hidden = k >= shown; s.classList.toggle('new', k === shown - 1 && act === 'next'); });
  const next = box.querySelector('[data-gstep="next"]'), all = box.querySelector('[data-gstep="all"]'), rs = box.querySelector('[data-gstep="reset"]');
  next.hidden = all.hidden = shown >= n; rs.hidden = shown === 0;
  next.textContent = `Show step ${shown + 1}`;
  box.querySelector('.g-steps-c').textContent = shown ? `${shown} of ${n}` : `${n} step${n === 1 ? '' : 's'}`;
  if (act === 'next' && steps[shown - 1]) steps[shown - 1].scrollIntoView({block: 'nearest', behavior: typeof motion === 'function' && motion() === 'off' ? 'auto' : 'smooth'});
}
function gCheck(box, act){
  const res = box.querySelector('.g-check-r');
  if (box.dataset.kind === 'match'){
    const rows = [...box.querySelectorAll('.g-mrow')];
    if (act === 'reset'){ rows.forEach(r => { r.querySelector('select').value = ''; r.classList.remove('ok', 'no'); }); res.textContent = ''; box.classList.remove('done'); return; }
    let ok = 0; rows.forEach(r => { const v = r.querySelector('select').value, good = v === r.dataset.a; r.classList.toggle('ok', good); r.classList.toggle('no', !good); if (good) ok++; });
    res.textContent = ok === rows.length ? `All ${ok} right!` : `${ok} of ${rows.length} right. Fix the red ones and check again.`;
    box.classList.toggle('done', ok === rows.length);
  } else {
    const ol = box.querySelector('.g-olist'), ans = JSON.parse(box.dataset.ans), lis = [...ol.children];
    if (act === 'reset'){ mdShuffle(lis, Math.random()).forEach(li => ol.appendChild(li)); lis.forEach(li => li.classList.remove('ok', 'no')); res.textContent = ''; box.classList.remove('done'); return; }
    let ok = 0; [...ol.children].forEach((li, k) => { const good = li.dataset.t === ans[k]; li.classList.toggle('ok', good); li.classList.toggle('no', !good); if (good) ok++; });
    res.textContent = ok === ans.length ? 'Perfect order!' : `${ok} of ${ans.length} in the right place.`;
    box.classList.toggle('done', ok === ans.length);
  }
}

/* ---- glossary terms: wherever a term shows up in the guide, hover or tap it for its definition ----
   Matching is by spelling, so a word can only be linked automatically when the guide gives it one meaning. A term can
   carry its meaning in brackets ("Credit (journal entry)"): the bracket part is dropped when matching, and the hover
   names it. When two entries share a word ("Credit (journal entry)", "Credit (borrowing)"), that word is never linked
   automatically; the guide marks each use: [[credit|Credit (borrowing)]]. [[word|-]] marks an everyday use: no hover. */
function gTerms(root, terms){
  if (!root || !terms || !terms.length) return;
  const all = [...new Map(terms.filter(t => t.t.length > 1).map(t => [t.t.toLowerCase(), t])).values()];
  if (!all.length) return;
  const base = t => t.t.replace(/\s*\([^)]*\)\s*$/, '').trim() || t.t;
  const def = t => (base(t) !== t.t ? t.t + ': ' : '') + t.d.replace(/[*_`=~]|\{\{|\}\}|\$\$|\[\[|\]\]/g, '');
  const byKey = new Map(); all.forEach(t => [t.t, base(t)].forEach(k => { const l = byKey.get(k.toLowerCase()) || new Set(); l.add(t); byKey.set(k.toLowerCase(), l); }));
  const mark = (el, t, text) => { el.className = 'g-term'; el.tabIndex = 0; el.dataset.def = def(t); el.setAttribute('aria-label', `${text}: ${el.dataset.def}`); };
  // words the guide points at a meaning itself
  root.querySelectorAll('.g-tlink').forEach(el => { const l = byKey.get(el.dataset.term.toLowerCase()); if (l && l.size === 1) mark(el, [...l][0], el.textContent); else el.className = 'g-noterm'; });
  // everything else: only words with one meaning in this guide
  const keys = [...byKey].filter(([, l]) => l.size === 1).map(([k]) => k).filter(k => k.length > 1).sort((a, b) => b.length - a.length);
  if (!keys.length) return;
  const re = new RegExp(`(^|[^\\w])(${keys.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?![\\w])`, 'i');
  const skip = 'dl.g-gloss, code, pre, a, button, h2, h3, h4, h5, .g-term, .g-noterm, summary .qa-q, select, option, .g-math, .g-mathi, figcaption, .g-flow, .g-check, .g-cs';
  // once per section: each term is marked the first time it shows up after a heading
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {acceptNode: n => n.nodeType === 1 ? (/^H[2-5]$/.test(n.tagName) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP) : n.parentElement.closest(skip) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT});
  const nodes = []; let sec = {}; while (walker.nextNode()){ const c = walker.currentNode; if (c.nodeType === 1) sec = {}; else nodes.push([c, sec]); }
  nodes.forEach(([node, secObj]) => {
    let n = node, m;
    while (n && (m = n.nodeValue.match(re))){
      const t = [...byKey.get(m[2].toLowerCase())][0], key = t.t.toLowerCase();
      const seen = secObj.s || (secObj.s = new Set());
      if (seen.has(key)){ const at = m.index + m[1].length + m[2].length; n = at < n.nodeValue.length ? n.splitText(at) : null; continue; }
      seen.add(key);
      const at = m.index + m[1].length, mid = n.splitText(at), rest = mid.splitText(m[2].length);
      const sp = document.createElement('span'); sp.textContent = mid.nodeValue; mark(sp, t, mid.nodeValue);
      mid.replaceWith(sp); n = rest;
    }
  });
}
function gEnhanceView(){
  const md = document.querySelector('#guidesBody .g-md[data-gid]'); if (md){ const g = guideById(md.dataset.gid); if (g) gTerms(md, mdRender(g.body).terms); }
  const pv = $('#gePrev'), b = $('#geBody'); if (pv && b) gTerms(pv, mdRender(b.value).terms);
  const sl = document.querySelector('#guideSlot .g-md'), sg = P.focusGuide && guideById(P.focusGuide); if (sl && sg) gTerms(sl, mdRender(sg.body).terms);
}
{ const _v = renderGuideView; renderGuideView = function(){ const x = _v.apply(this, arguments); try { gEnhanceView(); } catch(err){ console.error(err); } return x; }; }
{ const _s = renderGuideSlot; renderGuideSlot = function(){ const x = _s.apply(this, arguments); try { gEnhanceView(); } catch(err){ console.error(err); } return x; }; }
{ const _p = geUpdatePreview; geUpdatePreview = function(){ const x = _p.apply(this, arguments); try { gEnhanceView(); } catch(err){ console.error(err); } return x; }; }

/* ---- Cheat sheet: the must-knows of a guide on one page, section by section ---- */
function cheatPage(g){
  const L = String(g.body || '').replace(/\r\n?/g, '\n').split('\n');
  // sections follow the guide's tabs: one per top-level heading (anything before the first heading joins the first)
  let inC = false; const lv = L.map(x => { if (/^\s*```/.test(x)){ inC = !inC; return 0; } const m = !inC && x.match(/^(#{1,4})\s+\S/); return m ? m[1].length : 0; });
  const top = Math.min(...lv.filter(Boolean), 9);
  const secs = []; let cur = null;
  const mk = n => ({name: n, terms: [], facts: [], math: [], calls: []});
  let inCode = false, call = null;
  const flush = () => { if (call){ cur.calls.push(call); call = null; } };
  const words = t => t.split(/\s+/).filter(Boolean);
  // a highlighted or blank phrase with only a few words around it, so each line stays short
  const clip = (t, max) => { t = t.trim(); if (t.length <= max) return t;
    const at = t.search(/==|\{\{|\*\*/); if (at < 0) return t.slice(0, max).replace(/\s+\S*$/, '') + '…';
    const pre = words(t.slice(0, at)), post = words(t.slice(at));
    // keep everything up to the last highlight or blank, plus a few words after it
    let last = 0; post.forEach((w, k) => { if (/==|\}\}|\*\*/.test(w)) last = k; });
    const a = pre.slice(-5), keep = Math.max(11, last + 4), b = post.slice(0, keep);
    let out = (pre.length > 5 ? '…' : '') + [...a, ...b].join(' ') + (post.length > keep ? '…' : '');
    // don't leave a highlight or blank cut in half
    [['==', '=='], ['{{', '}}'], ['**', '**']].forEach(([o]) => { if ((out.split(o).length - 1) % 2 && o !== '{{') out = out.replace(/…$/, '') + o + '…'; });
    if ((out.match(/\{\{/g) || []).length > (out.match(/\}\}/g) || []).length) out = out.replace(/…$/, '') + '}}…';
    return out; };
  const fill = t => t.replace(/\{\{(.+?)\}\}/g, '==$1==');
  L.forEach((line, k) => {
    if (/^\s*```/.test(line)){ inCode = !inCode; return; } if (inCode) return;
    let m;
    if (lv[k] === top){ if (cur) flush(); cur = mk(line.replace(/^#+\s+/, '').replace(/[*_`=~{}$]/g, '').trim()); secs.push(cur); return; }
    if (!cur){ cur = mk('Overview'); secs.push(cur); }
    if (lv[k]) { flush(); return; }
    const cm = line.match(/^\s*>\s?\s*(\*\*)?(exam tip|mnemonic|remember|formula)(\*\*)?\s*:\s*(.*)$/i);
    if (cm){ flush(); call = {k: cm[2].toLowerCase(), t: [cm[4]]}; return; }
    if (call && /^\s*>/.test(line)){ call.t.push(line.replace(/^\s*>\s?/, '')); return; }
    flush();
    if (/^\s*>/.test(line)) return;
    if ((m = line.match(/^\s*([^\s:|>#`@+][^:]{0,80}?)\s+::\s+(.+)$/))){ const d = words(m[2].replace(/[*_`=~]|\{\{|\}\}/g, '')); cur.terms.push([m[1].trim(), d.slice(0, 8).join(' ') + (d.length > 8 ? '…' : '')]); return; }
    if (/\$\$.+?\$\$/.test(line)){ cur.math.push(line.replace(/^\s*([-*+]|\d+[.)])\s+/, '').trim()); return; }
    if (!/==.+?==|\{\{.+?\}\}/.test(line)) return;
    let fact;
    if (/^\s*\|/.test(line)){                                  // a table row: its first cell, then the marked cell
      const cells = line.trim().replace(/^\||\|$/g, '').replace(/\[\[[^\]]*\]\]/g, x => x.replace(/\|/g, '\u0001')).split('|').map(c => c.trim().replace(/\u0001/g, '|')).filter(Boolean);
      const hit = cells.findIndex(c => /==.+?==|\{\{.+?\}\}/.test(c));
      fact = hit > 0 ? cells[0].replace(/==/g, '') + ': ' + cells[hit] : cells.slice(0, 2).join(': ');
      fact = clip(fact, 90);
    } else {
      const t = line.replace(/^\s*(?:[-*+]|\d+[.)])\s+(\[.\]\s+)?/, '').replace(/^\s*(Q|A)[:.)]\s*/i, '');
      const sents = t.split(/(?<=[.!?])\s+(?=[A-Z(])/).filter(x => /==.+?==|\{\{.+?\}\}/.test(x));
      fact = clip(sents.join(' '), 110);
    }
    fact = fill(fact);
    if (fact && !cur.facts.includes(fact)) cur.facts.push(fact);
  });
  if (cur) flush();
  const pick = typeof G_UNIT !== 'undefined' ? G_UNIT[g.id] : undefined;
  const one = pick !== undefined && pick !== 'all' && secs.length > 1 && secs[+pick] ? +pick : null;
  const shown = (one === null ? secs : [secs[one]]).filter(s => s.terms.length || s.facts.length || s.math.length || s.calls.length);
  const kn = {'exam tip': 'Exam tip', mnemonic: 'Mnemonic', remember: 'Remember', formula: 'Formula'};
  const card = s => `<section class="g-cs"><h3>${esc(s.name)}</h3>
      ${s.math.length ? `<div class="g-cs-math">${s.math.map(x => `<div>${mdInline(x)}</div>`).join('')}</div>` : ''}
      ${s.facts.length ? `<ul class="g-cs-facts">${s.facts.map(x => `<li>${mdInline(x)}</li>`).join('')}</ul>` : ''}
      ${s.terms.length ? `<dl class="g-cs-terms">${s.terms.map(([t, d]) => `<div><dt>${mdInline(t)}</dt><dd>${mdInline(d)}</dd></div>`).join('')}</dl>` : ''}
      ${s.calls.map(c => { const t = words(c.t.filter(Boolean).join(' ')); return `<div class="g-cs-call g-call-${CALL_KIND[c.k] || 'note'}"><b>${kn[c.k] || c.k}</b> ${mdInline(t.slice(0, 26).join(' ') + (t.length > 26 ? '…' : ''))}</div>`; }).join('')}</section>`;
  const sel = secs.length > 1 ? `<label class="g-cs-sel">Section <select data-gcsel="${g.id}"><option value="all"${one === null ? ' selected' : ''}>All sections</option>${secs.map((x, k) => `<option value="${k}"${one === k ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>` : '';
  return `<div class="g-cheat"><div class="g-cheat-bar"><p class="hint">The must-knows on one page: highlights and blanks (with a few words around them), formulas, glossary terms, and Exam tip, Remember and Mnemonic boxes.</p><span class="g-cheat-r">${sel}<button class="small-btn accent" data-ga="print" title="Print the cheat sheet, or save it as a PDF">Print or save as PDF</button></span></div>
    ${shown.length ? `<div class="g-cs-grid${one !== null ? ' g-cs-one' : ''}">${shown.map(card).join('')}</div>` : `<div class="card"><p class="hint">${one === null ? 'Nothing to put on a cheat sheet yet. Mark key facts in the guide with ==highlights==, {{blanks}}, $$formulas$$, Term :: definition lines, or Exam tip, Remember and Mnemonic callouts.' : 'Nothing in this section is marked as must-know yet. Mark key facts with ==highlights==, {{blanks}}, $$formulas$$ or Term :: definition lines.'}</p></div>`}</div>`;
}

/* ---- Print (or save as PDF): the guide or the cheat sheet, with every answer, blank and step shown ---- */
function gPrint(){
  const body = $('#guidesBody'); if (!body) return;
  const shut = [...body.querySelectorAll('details:not([open])')], hid = [...body.querySelectorAll('.g-step[hidden]')];
  shut.forEach(d => d.open = true); hid.forEach(s => s.hidden = false);
  document.body.classList.add('g-printing');
  const undo = () => { document.body.classList.remove('g-printing'); shut.forEach(d => d.open = false); hid.forEach(s => s.hidden = true); removeEventListener('afterprint', undo); };
  addEventListener('afterprint', undo);
  setTimeout(() => { try { print(); } catch(err){ toast("Printing isn't available here."); undo(); } }, 50);
}

/* the old sample guide (an economics example) is swapped for the new one, which isn't about any subject */
(function swapOldSample(){
  if (typeof guidesReady === 'undefined' || !guidesReady){ setTimeout(swapOldSample, 500); return; }
  const old = GUIDES.find(g => g.cls === 'Sample' && (/^Sample guide · Supply and demand$/.test(g.title) || (/^Sample guide( · Every feature)?$/.test(g.title) && /This sample isn’t about any subject|This sample isn't about any subject/.test(g.body) && !/^> Goal: By the end of this unit/m.test(g.body)))); if (!old) return;
  const fresh = parseGuides(SAMPLE_GUIDE)[0]; if (!fresh) return;
  Object.assign(old, {title: fresh.title, cls: fresh.cls, tags: fresh.tags, exam: fresh.exam || '', body: fresh.body, quizzes: fresh.quizzes || [], updated: Date.now()});
  saveGuides(); if (!$('#page-guides').hidden) renderGuides(); renderGuideSlot();
})();

/* ---- Section tabs: a guide with two or more top-level sections (units, chapters…) gets a tab for each one,
   so you study one at a time instead of scrolling. The choice is kept per guide on this device. ---- */
let G_UNIT = (() => { try { return store.get('fb.gunit', {}) || {}; } catch(e){ return {}; } })();
const gUnitSave = () => { try { store.set('fb.gunit', G_UNIT); } catch(e){} };
function gUnits(){
  const md = document.querySelector('#guidesBody .g-md[data-gid]'); if (!md) return;
  const doc = md.closest('.g-doc'), gid = md.dataset.gid;
  const hs = [...md.children].filter(el => /^H[2-5]$/.test(el.tagName) && /^gh\d+$/.test(el.id));
  if (!hs.length) return;
  const top = Math.min(...hs.map(h => +h.tagName[1])), all = hs.filter(h => +h.tagName[1] === top);
  const name = h => { const c = h.cloneNode(true); c.querySelectorAll('button').forEach(b => b.remove()); return c.textContent.trim(); };
  // one tab for each top-level section heading, named by the whole heading
  const groups = all.map(h => ({hs: [h], name: name(h), title: name(h)}));
  if (groups.length < 2) return;
  const heads = groups.map(g => g.hs[0]), starts = new Map(groups.map((g, k) => [g.hs[0], k]));
  // one block per tab; anything before the first heading goes with the first tab
  const units = groups.map((g, k) => { const d = document.createElement('div'); d.className = 'g-unit'; d.dataset.unit = k; return d; });
  let cur = 0; [...md.childNodes].forEach(n => { if (starts.has(n)) cur = starts.get(n); units[cur].appendChild(n); });
  units.forEach(u => md.appendChild(u));
  const names = groups.map(g => g.name);
  units.forEach((u, k) => {
    const nav = document.createElement('div'); nav.className = 'g-unit-nav';
    nav.innerHTML = (k ? `<button class="small-btn" data-gunit="${k - 1}">← ${esc(names[k - 1])}</button>` : '<span></span>') +
      (k < units.length - 1 ? `<button class="small-btn accent" data-gunit="${k + 1}">Next: ${esc(names[k + 1])} →</button>` : '');
    u.appendChild(nav);
  });
  const prog = u => { const c = [...u.querySelectorAll('input[type=checkbox]')]; return c.length ? `<small class="g-unit-n${c.every(x => x.checked) ? ' done' : ''}">${c.filter(x => x.checked).length}/${c.length}</small>` : ''; };
  // a slim bar with the section you're on; hover it (or tap it) and every section's tab drops down over the guide
  const bar = document.createElement('div'); bar.className = 'g-units';
  bar.innerHTML = `<div class="g-ucur"><button class="g-uarr" data-gunit="prev" aria-label="Previous section" title="Previous section">‹</button>
      <button class="g-uname" data-gutog aria-haspopup="true" title="Show every section"><span class="g-uname-t"></span><span class="g-uhint">${units.length} sections ▾</span></button>
      <button class="g-uarr" data-gunit="next" aria-label="Next section" title="Next section">›</button></div>
    <div class="g-ulist" role="tablist" aria-label="Sections"><button role="tab" data-gunit="all">All</button>` + heads.map((h, k) => `<button role="tab" data-gunit="${k}" title="${esc(groups[k].title)}">${esc(names[k])}${prog(units[k])}</button>`).join('') + `</div>`;
  doc.insertBefore(bar, doc.firstChild);
  // the bar covers the guide as it scrolls under it, so it takes the card's own solid color (themes can change it)
  const bg = getComputedStyle(doc).backgroundColor; if (bg && !/rgba\(.*,\s*0(\.\d+)?\)$|transparent/.test(bg)) bar.style.background = bg;
  let pick = G_UNIT[gid]; if (pick !== 'all' && !(pick >= 0 && pick < units.length)) pick = 0;
  gShowUnit(pick, false);
}
function gShowUnit(pick, scroll){
  const md = document.querySelector('#guidesBody .g-md[data-gid]'); if (!md) return;
  const units = [...md.querySelectorAll(':scope > .g-unit')]; if (!units.length) return;
  const was = G_UNIT[md.dataset.gid];
  if (pick === 'prev' || pick === 'next'){ const at = was === 'all' || was == null ? (pick === 'next' ? -1 : units.length) : +was; pick = at + (pick === 'next' ? 1 : -1); if (pick < 0 || pick >= units.length) return; }
  pick = pick === 'all' ? 'all' : Math.max(0, Math.min(units.length - 1, +pick));
  G_UNIT[md.dataset.gid] = pick; gUnitSave();
  units.forEach((u, k) => u.classList.toggle('off', pick !== 'all' && k !== pick));
  md.classList.toggle('g-all', pick === 'all');
  document.querySelectorAll('#guidesBody .g-units [data-gunit]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.gunit === String(pick))));
  // the Contents list shows just this section's headings
  document.querySelectorAll('#guidesBody .g-toc [data-gh]').forEach(a => { const h = document.getElementById(a.dataset.gh), u = h && h.closest('.g-unit'); a.hidden = !!(u && u.classList.contains('off')); });
  const on = document.querySelector('#guidesBody .g-ulist [aria-selected="true"]'), bar = document.querySelector('#guidesBody .g-units');
  if (bar){ const t = bar.querySelector('.g-uname-t'); t.innerHTML = pick === 'all' ? 'All sections' : (on ? on.innerHTML : '');
    bar.querySelector('[data-gunit="prev"]').disabled = pick === 0; bar.querySelector('[data-gunit="next"]').disabled = pick === units.length - 1;
    bar.classList.remove('open'); if (scroll) bar.classList.add('shut'); }
  if (scroll){ const doc = bar && bar.closest('.g-doc');
    if (doc && doc.getBoundingClientRect().top < 0) window.scrollTo({top: scrollY + doc.getBoundingClientRect().top - 12, behavior: 'auto'}); }
  if (typeof fitGuideSide === 'function') fitGuideSide();
}
// anything that jumps to a spot in a hidden section (Contents, flashcard list) opens that section first
function gUnitReveal(el){ const u = el && el.closest('.g-unit.off'); if (u) gShowUnit(+u.dataset.unit, false); }
$('#page-guides').addEventListener('click', e => {
  const t = e.target.closest('[data-gunit]'); if (t){ e.preventDefault(); gShowUnit(t.dataset.gunit, true); return; }
  const o = e.target.closest('[data-gutog]'); if (o){ e.preventDefault(); const b = o.closest('.g-units'); b.classList.remove('shut'); b.classList.toggle('open'); return; }
  const ob = document.querySelector('#guidesBody .g-units.open'); if (ob && !e.target.closest('.g-units')) ob.classList.remove('open');
  const j = e.target.closest('[data-fcjump]'); if (j) gUnitReveal(document.getElementById('fc' + j.dataset.fcjump));
  const h = e.target.closest('[data-gh]'); if (h) gUnitReveal(document.getElementById(h.dataset.gh));
}, true);
{ const _v = renderGuideView; renderGuideView = function(){ const x = _v.apply(this, arguments); try { gUnits(); } catch(err){ console.error(err); } return x; }; }
{ const _p = gPrint; gPrint = function(){ const md = document.querySelector('#guidesBody .g-md[data-gid]'); const off = md ? [...md.querySelectorAll('.g-unit.off')] : [];
  off.forEach(u => u.classList.remove('off')); const back = () => { off.forEach(u => u.classList.add('off')); removeEventListener('afterprint', back); }; addEventListener('afterprint', back); return _p.apply(this, arguments); }; }

// after picking a section the list stays closed until the mouse leaves the bar, so it doesn't sit over what you picked
document.addEventListener('mouseout', e => { const b = e.target.closest && e.target.closest('#guidesBody .g-units.shut'); if (b && !b.contains(e.relatedTarget)) b.classList.remove('shut'); });
document.addEventListener('keydown', e => { if (e.key === 'Escape'){ const b = document.querySelector('#guidesBody .g-units.open'); b && b.classList.remove('open'); } });

// the cheat sheet's section picker shares its choice with the guide's section tabs
$('#page-guides').addEventListener('change', e => { const sl = e.target.closest('[data-gcsel]'); if (!sl) return;
  G_UNIT[sl.dataset.gcsel] = sl.value === 'all' ? 'all' : +sl.value; gUnitSave(); renderGuideView(); });

/* ---- the guide redraws itself now and then (study time, sync, checklists), so what you were doing in it is kept:
   match answers, order puzzles, revealed steps and blanks, and open folds ---- */
const G_KEEP = {};
function gKeepSave(){
  const md = document.querySelector('#guidesBody .g-md[data-gid]'); if (!md) return;
  G_KEEP[md.dataset.gid] = {
    checks: [...md.querySelectorAll('.g-check')].map(b => ({sel: [...b.querySelectorAll('select')].map(s => s.value),
      order: [...b.querySelectorAll('.g-olist > li')].map(li => li.dataset.t), checked: !!b.querySelector('.g-check-r')?.textContent})),
    steps: [...md.querySelectorAll('.g-steps')].map(b => +b.dataset.shown || 0),
    folds: [...md.querySelectorAll('details')].map(d => d.open),
    blanks: [...md.querySelectorAll('.g-cloze')].map(c => c.classList.contains('on'))};
}
function gKeepLoad(){
  const md = document.querySelector('#guidesBody .g-md[data-gid]'), k = md && G_KEEP[md.dataset.gid]; if (!k) return;
  const checks = [...md.querySelectorAll('.g-check')], steps = [...md.querySelectorAll('.g-steps')], folds = [...md.querySelectorAll('details')], blanks = [...md.querySelectorAll('.g-cloze')];
  if (checks.length === k.checks.length) checks.forEach((b, i) => { const c = k.checks[i], sels = [...b.querySelectorAll('select')];
    if (sels.length === c.sel.length) sels.forEach((s, j) => { if ([...s.options].some(o => o.value === c.sel[j])) s.value = c.sel[j]; });
    const ol = b.querySelector('.g-olist'); if (ol){ const lis = [...ol.children]; if (lis.length === c.order.length) c.order.forEach(t => { const li = lis.find(x => x.dataset.t === t); li && ol.appendChild(li); }); }
    if (c.checked) gCheck(b, 'check'); });
  if (steps.length === k.steps.length) steps.forEach((b, i) => { if (k.steps[i]){ b.dataset.shown = k.steps[i]; gSteps(b, 'set'); } });
  if (folds.length === k.folds.length) folds.forEach((d, i) => { if (k.folds[i]) d.open = true; });
  if (blanks.length === k.blanks.length) blanks.forEach((c, i) => { if (k.blanks[i]) c.classList.add('on'); });
}
{ const _v = renderGuideView; renderGuideView = function(){ try { gKeepSave(); } catch(err){} const x = _v.apply(this, arguments); try { gKeepLoad(); } catch(err){ console.error(err); } return x; }; }

/* ---- glossary popup: one floating box over everything (tables, the section bar), above the word or below it if there's no room ---- */
const gTip = (() => { const d = document.createElement('div'); d.id = 'gTip'; d.setAttribute('role', 'tooltip'); d.hidden = true; document.body.appendChild(d); return d; })();
let gTipFor = null;
function gTipShow(t){
  if (!t || !t.isConnected){ gTipHide(); return; }
  gTipFor = t; gTip.textContent = t.dataset.def; gTip.hidden = false; gTip.classList.remove('below');
  const r = t.getBoundingClientRect(), w = gTip.offsetWidth, h = gTip.offsetHeight;
  const bar = document.querySelector('#guidesBody .g-units'), barB = bar ? Math.max(0, bar.getBoundingClientRect().bottom) : 0;
  let top = r.top - h - 8; if (top < Math.max(8, barB + 6)){ top = r.bottom + 8; gTip.classList.add('below'); }
  const left = Math.max(8, Math.min(innerWidth - w - 8, r.left));
  gTip.style.top = top + 'px'; gTip.style.left = left + 'px';
}
function gTipHide(){ gTipFor = null; gTip.hidden = true; }
document.addEventListener('mouseover', e => { const t = e.target.closest && e.target.closest('.g-term'); if (t) gTipShow(t); else if (gTipFor && !gTipFor.classList.contains('on')) gTipHide(); });
document.addEventListener('focusin', e => { const t = e.target.closest && e.target.closest('.g-term'); if (t) gTipShow(t); });
document.addEventListener('focusout', e => { if (e.target === gTipFor && !gTipFor.classList.contains('on')) gTipHide(); });
document.addEventListener('click', () => { const on = document.querySelector('.g-term.on'); on ? gTipShow(on) : (gTipFor && !gTipFor.matches(':hover') && gTipHide()); });
addEventListener('scroll', () => { if (gTipFor) gTipFor.classList.contains('on') ? gTipShow(gTipFor) : gTipHide(); }, true);
addEventListener('resize', () => gTipFor && gTipShow(gTipFor));
