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
  let shown = act === 'all' ? n : act === 'reset' ? 0 : Math.min(n, +box.dataset.shown + 1);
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

/* ---- glossary terms: wherever a term shows up in the guide, hover or tap it for its definition ---- */
function gTerms(root, terms){
  if (!root || !terms || !terms.length) return;
  const uniq = [...new Map(terms.filter(t => t.t.length > 1).map(t => [t.t.toLowerCase(), t])).values()].sort((a, b) => b.t.length - a.t.length);
  if (!uniq.length) return;
  const re = new RegExp(`(^|[^\\w])(${uniq.map(t => t.t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?![\\w])`, 'i');
  const skip = 'dl.g-gloss, code, pre, a, button, h2, h3, h4, h5, .g-term, summary .qa-q, select, option, .g-math, .g-mathi, figcaption, .g-flow, .g-check, .g-cs';
  // once per section: each term is marked the first time it shows up after a heading
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {acceptNode: n => n.nodeType === 1 ? (/^H[2-5]$/.test(n.tagName) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP) : n.parentElement.closest(skip) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT});
  const nodes = []; let sec = {}; while (walker.nextNode()){ const c = walker.currentNode; if (c.nodeType === 1) sec = {}; else nodes.push([c, sec]); }
  nodes.forEach(([node, secObj]) => {
    let n = node, m;
    while (n && (m = n.nodeValue.match(re))){
      const t = uniq.find(x => x.t.toLowerCase() === m[2].toLowerCase()), key = t.t.toLowerCase();
      // once per paragraph, list item or cell, so a guide doesn't turn into a wall of underlines
      const seen = secObj.s || (secObj.s = new Set());
      if (seen.has(key)){ const at = m.index + m[1].length + m[2].length; n = at < n.nodeValue.length ? n.splitText(at) : null; continue; }
      seen.add(key);
      const at = m.index + m[1].length, mid = n.splitText(at), rest = mid.splitText(m[2].length);
      const sp = document.createElement('span'); sp.className = 'g-term'; sp.tabIndex = 0; sp.dataset.def = t.d.replace(/[*_`=~]|\{\{|\}\}|\$\$/g, ''); sp.textContent = mid.nodeValue; sp.setAttribute('aria-label', `${mid.nodeValue}: ${sp.dataset.def}`);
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
  const L = String(g.body || '').replace(/\r\n?/g, '\n').split('\n'), secs = [];
  let cur = {name: 'Overview', terms: [], bold: [], facts: [], math: [], calls: []}; secs.push(cur);
  let inCode = false, call = null;
  const flush = () => { if (call){ cur.calls.push(call); call = null; } };
  const fill = t => t.replace(/\{\{(.+?)\}\}/g, '**$1**');
  L.forEach(line => {
    if (/^\s*```/.test(line)){ inCode = !inCode; return; } if (inCode) return;
    let m;
    if ((m = line.match(/^(#{1,2})\s+(.*)$/))){ flush(); cur = {name: m[2].replace(/[*_`=~{}$]/g, ''), terms: [], bold: [], facts: [], math: [], calls: []}; secs.push(cur); return; }
    const cm = line.match(/^\s*>\s?\s*(\*\*)?(definition|exam tip|mnemonic|remember|key idea|formula|important|common mistake|warning|summary)(\*\*)?\s*:\s*(.*)$/i);
    if (cm){ flush(); call = {k: cm[2].toLowerCase(), t: [cm[4]]}; return; }
    if (call && /^\s*>/.test(line)){ call.t.push(line.replace(/^\s*>\s?/, '')); return; }
    flush();
    if (/^\s*>/.test(line)) return;   // other callouts and tip boxes (Note, Tip, Example…) aren't must-knows
    if ((m = line.match(/^\s*([^\s:|>#`@+][^:]{0,80}?)\s+::\s+(.+)$/))){ cur.terms.push([m[1].trim(), m[2].trim()]); return; }
    if (/\$\$.+?\$\$/.test(line)){ cur.math.push(line.replace(/^\s*([-*+]|\d+[.)])\s+/, '').trim()); return; }
    if (/==.+?==|\{\{.+?\}\}/.test(line)){ cur.facts.push(fill(line.replace(/^\s*(?:[-*+]|\d+[.)])\s+(\[.\]\s+)?/, '').replace(/^\s*(Q|A)[:.)]\s*/i, '').trim())); }
    (line.match(/\*\*(.+?)\*\*/g) || []).forEach(b => { const t = b.slice(2, -2).trim(); if (t.length < 60 && !cur.bold.some(x => x.toLowerCase() === t.toLowerCase())) cur.bold.push(t); });
  });
  flush();
  const used = secs.filter(s => s.terms.length || s.bold.length || s.facts.length || s.math.length || s.calls.length);
  const kn = {definition: 'Definition', 'exam tip': 'Exam tip', mnemonic: 'Mnemonic', remember: 'Remember', 'key idea': 'Key idea', formula: 'Formula', important: 'Important', 'common mistake': 'Common mistake', warning: 'Warning', summary: 'Summary'};
  const card = s => {
    const glossT = new Set(s.terms.map(t => t[0].toLowerCase().replace(/[*_`=~]/g, '')));
    const bold = s.bold.filter(b => !glossT.has(b.toLowerCase()));
    return `<section class="g-cs"><h3>${esc(s.name)}</h3>
      ${s.terms.length ? `<dl class="g-cs-terms">${s.terms.map(([t, d]) => `<div><dt>${mdInline(t)}</dt><dd>${mdInline(d)}</dd></div>`).join('')}</dl>` : ''}
      ${s.math.length ? `<div class="g-cs-math">${s.math.map(x => `<div>${mdInline(x)}</div>`).join('')}</div>` : ''}
      ${s.facts.length ? `<ul class="g-cs-facts">${s.facts.map(x => `<li>${mdInline(x)}</li>`).join('')}</ul>` : ''}
      ${s.calls.length ? s.calls.map(c => `<div class="g-cs-call g-call-${CALL_KIND[c.k] || 'note'}"><b>${kn[c.k] || c.k}</b> ${c.t.filter(Boolean).map(mdInline).join(' ')}</div>`).join('') : ''}
      ${bold.length ? `<div class="g-cs-bold">${bold.map(b => `<i>${mdInline(b)}</i>`).join('')}</div>` : ''}</section>`;
  };
  return `<div class="g-cheat"><div class="g-cheat-bar"><p class="hint">Everything this guide marks as must-know, on one page: glossary terms, formulas, highlights, filled-in blanks, key callouts and bold terms.</p><button class="small-btn accent" data-ga="print">Print or save as PDF</button></div>
    ${used.length ? `<div class="g-cs-grid">${used.map(card).join('')}</div>` : `<div class="card"><p class="hint">Nothing to put on a cheat sheet yet. Mark key facts in the guide with ==highlights==, **bold**, {{blanks}}, $$formulas$$, Term :: definition lines or callouts like “> Exam tip:”.</p></div>`}</div>`;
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
  const old = GUIDES.find(g => /^Sample guide · Supply and demand$/.test(g.title) && g.cls === 'Sample'); if (!old) return;
  const fresh = parseGuides(SAMPLE_GUIDE)[0]; if (!fresh) return;
  Object.assign(old, {title: fresh.title, cls: fresh.cls, tags: fresh.tags, exam: fresh.exam || '', body: fresh.body, quizzes: fresh.quizzes || [], updated: Date.now()});
  saveGuides(); if (!$('#page-guides').hidden) renderGuides(); renderGuideSlot();
})();
