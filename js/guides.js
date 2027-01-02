/* ---------- study guides: write them, or import ones made elsewhere (Markdown, text or JSON) ---------- */
// A guide is Markdown with a few extras: "- [ ]" checklists, and "Q:" / "A:" pairs that hide the answer
// until clicked. Guides live in IndexedDB (falling back to localStorage) and are part of backups.
let GUIDES = [], guidesReady = false, gView = null, gEdit = null, gImportFound = [];
const GF = {q: '', cls: 'all'};
const gid = () => 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
function loadGuides(){
  const fromLS = () => { GUIDES = store.get('fb.guides', []); };
  return IDB.get('guides').then(v => { if (Array.isArray(v)) GUIDES = v; else fromLS(); }, fromLS)
    .then(() => {
      // flags used to stay on questions; now they only last for one quiz, so clear any left over
      let had = false; GUIDES.forEach(g => (g.quizzes || []).forEach(q => (q.questions || []).forEach(x => { if ('flag' in x){ delete x.flag; had = true; } })));
      if (had) saveGuides();
      guidesReady = true; if (!$('#page-guides').hidden) renderGuides(); renderGuideSlot(); });
}
let gSaveT = null;
function saveGuides(){
  clearTimeout(gSaveT);
  gSaveT = setTimeout(() => IDB.set('guides', GUIDES).catch(() => { try { store.set('fb.guides', GUIDES); } catch(e){ toast('Could not save your guides.'); } }), 300);
}
const guideById = id => GUIDES.find(g => g.id === id);

/* ---- Markdown → HTML (the parts study guides use) ----
   Beyond ordinary Markdown, guides understand:
   {{blank}} fill-in-the-blank · $$ math $$ · ![caption](https://…) images · Term :: definition (glossary)
   > Goal: / Tip: / Warning: / Example: / Definition: / Exam tip: / Mnemonic: … callouts · @ 1914 — event (timeline)
   ```flow  A -> B -> C  ``` diagrams · ```svg Caption <svg…> ``` drawn pictures · +++ Title … +++ folds · +++ steps: Title (one step at a time)
   +++ match: Title (left = right lines) · +++ order: Title (lines in the right order)
   Blanks and glossary terms become flashcards too. */
const MATH_SYM = {alpha: 'α', beta: 'β', gamma: 'γ', Gamma: 'Γ', delta: 'δ', Delta: 'Δ', epsilon: 'ε', theta: 'θ', lambda: 'λ', mu: 'μ', pi: 'π', Pi: 'Π', sigma: 'σ', Sigma: 'Σ', phi: 'φ', Phi: 'Φ', omega: 'ω', Omega: 'Ω', rho: 'ρ', tau: 'τ', eta: 'η', chi: 'χ', psi: 'ψ',
  times: '×', div: '÷', pm: '±', mp: '∓', cdot: '·', le: '≤', leq: '≤', ge: '≥', geq: '≥', ne: '≠', neq: '≠', approx: '≈', equiv: '≡', infty: '∞', sum: '∑', prod: '∏', int: '∫', to: '→', rightarrow: '→', leftarrow: '←', Rightarrow: '⇒', Leftrightarrow: '⇔', partial: '∂', nabla: '∇',
  deg: '°', circ: '°', ldots: '…', cdots: '⋯', propto: '∝', in: '∈', notin: '∉', subset: '⊂', cup: '∪', cap: '∩', forall: '∀', exists: '∃', neg: '¬', land: '∧', lor: '∨', angle: '∠', perp: '⊥', parallel: '∥', sim: '∼', '%': '%', '$': '$', '{': '{', '}': '}', '\\': ' ', ',': ' ', ';': ' ', ' ': ' ', quad: ' '};
// formulas are typeset with KaTeX (loaded from a CDN in index.html); until it has loaded, or if it can't, the small
// renderer below draws them. display = a formula on its own line (bigger, centered)
function mdMath(src, display){
  if (window.katex) try { return katex.renderToString(String(src), {throwOnError: false, displayMode: !!display, output: 'html', strict: 'ignore'}); } catch(e){}
  return mdMathPlain(src);
}
// once KaTeX arrives, redraw what's on screen so its formulas get typeset
function mathReady(){ try { if (document.body.dataset.page === 'guides' && typeof renderGuides === 'function' && !(typeof gEdit !== 'undefined' && gEdit)) renderGuides(); } catch(e){} }
// a small TeX-like formula renderer: fractions, roots, powers, subscripts, Greek letters and symbols
function mdMathPlain(src){
  const s = String(src); let i = 0;
  const arg = () => { while (s[i] === ' ') i++; if (s[i] === '{'){ i++; const h = seq('}'); i++; return h; } if (s[i] === '\\') return cmd(); const c = s[i++] || ''; return /[a-zA-Z]/.test(c) ? `<i>${c}</i>` : esc(c); };
  const raw = () => { while (s[i] === ' ') i++; if (s[i] !== '{') return esc(s[i++] || ''); let d = 0, t = ''; i++; while (i < s.length && !(s[i] === '}' && d === 0)){ if (s[i] === '{') d++; if (s[i] === '}') d--; t += s[i++]; } i++; return esc(t); };
  function cmd(){
    i++; let n = ''; if (/[a-zA-Z]/.test(s[i] || '')) while (/[a-zA-Z]/.test(s[i] || '')) n += s[i++]; else n = s[i++] || '';
    if (n === 'frac' || n === 'dfrac' || n === 'tfrac'){ const a = arg(), b = arg(); return `<span class="mf"><span>${a}</span><span>${b}</span></span>`; }
    if (n === 'sqrt'){ let k = ''; if (s[i] === '['){ i++; while (i < s.length && s[i] !== ']') k += s[i++]; i++; } return `<span class="msq">${k ? `<sup>${esc(k)}</sup>` : ''}√<span>${arg()}</span></span>`; }
    if (n === 'text' || n === 'mathrm' || n === 'textrm' || n === 'mbox') return `<span class="mt">${raw()}</span>`;
    if (n === 'overline' || n === 'bar') return `<span class="mo">${arg()}</span>`;
    if (n === 'left' || n === 'right' || n === 'displaystyle') return '';
    return MATH_SYM[n] != null ? MATH_SYM[n] : esc('\\' + n);
  }
  function seq(end){
    let h = '';
    while (i < s.length && s[i] !== end){
      const c = s[i];
      if (c === '^'){ i++; h += `<sup>${arg()}</sup>`; }
      else if (c === '_'){ i++; h += `<sub>${arg()}</sub>`; }
      else if (c === '\\') h += cmd();
      else if (c === '{'){ i++; h += seq('}'); i++; }
      else if (/[a-zA-Z]/.test(c)){ let w = ''; while (/[a-zA-Z]/.test(s[i] || '')) w += s[i++]; h += w.length === 1 ? `<i>${w}</i>` : `<span class="mt">${w}</span>`; }
      else if ('=+<>'.includes(c)){ h += ` ${esc(c)} `; i++; }
      else if (c === '-'){ h += ' − '; i++; }
      else if (c === '*'){ h += ' · '; i++; }
      else { h += esc(c); i++; }
    }
    return h;
  }
  return `<span class="g-mathi">${seq(null).replace(/\s{2,}/g, ' ').trim()}</span>`;
}
let MD_ST = null;   // the guide being rendered: collects flashcards made from blanks
function mdInline(t){
  const keep = [], put = h => { keep.push(h); return `\u0000${keep.length - 1}\u0000`; };
  let s = String(t), src = s;
  s = s.replace(/`([^`]+)`/g, (_, c) => put(`<code>${esc(c)}</code>`))
       .replace(/\$\$(.+?)\$\$/g, (_, m) => put(mdMath(m)))
       .replace(/\\\[(.+?)\\\]/g, (_, m) => put(mdMath(m, true)))
       .replace(/\\\((.+?)\\\)/g, (_, m) => put(mdMath(m)))
       // $x^2$ style, only when it really looks like math (a \command, ^ or _), so prices like $100 stay prices
       .replace(/(^|[^\w$\\])\$(?=\S)([^$\n]*?[\\^_][^$\n]*?)(?<=\S)\$(?![\d\w])/g, (_, pre, m) => pre + put(mdMath(m)))
       // formulas written without the $ around them, in forms plain writing never uses: braced subscripts and powers
       // (7E_{16}, x^{2}), numbers raised to a number (2^10), and TeX commands (\frac{1}{2}, \times, \sqrt{x})
       .replace(/(?<![A-Za-z0-9:\\])(\\(?:d?frac|sqrt)(?:\{[^{}\n]*\}){1,2}|\\(?:times|div|cdot|pm|le|leq|ge|geq|neq|approx|rightarrow|to|infty|alpha|beta|theta|lambda|mu|pi|sigma|Delta|Sigma)(?![A-Za-z]))/g, m => put(mdMath(m)))
       .replace(/(^|[^\w\\$\u0000])([A-Za-z0-9.()]+(?:[_^]\{[^{}\n$]{1,30}\})+)/g, (_, pre, m) => pre + put(mdMath(m)))
       .replace(/(^|[^\w^\u0000])(\d+(?:\.\d+)?|[A-Za-z])\^(-?\d{1,3})(?![\w.^])/g, (_, pre, b, e) => pre + put(mdMath(b + '^{' + e + '}')))
       .replace(/(^|[^\w^\u0000])(\d+)\^([a-z])(?![\w^])/g, (_, pre, b, e) => pre + put(mdMath(b + '^{' + e + '}')))
       // a number in a base: 1010_2, 7E_16 (digits or capital hex digits, then the base)
       .replace(/(^|[^\w\u0000])([0-9A-F]*[0-9][0-9A-F]*|[0-9A-F]*[A-F][0-9A-F]*)_(\d{1,2})(?![\w])/g, (_, pre, b, e) => pre + put(mdMath(b + '_{' + e + '}')))
       .replace(/!\[([^\]]*)\]\(((?:https?:\/\/|assets\/)[^)\s]+)\)/g, (_, a, u) => put(`<img class="g-img-in" src="${esc(u)}" alt="${esc(a)}" loading="lazy">`))
       .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, (_, a, u) => put(`<a href="${esc(u)}" target="_blank" rel="noopener">${esc(a)}</a>`))
       // [[word|Term (meaning)]] points a word at one glossary entry; [[word|-]] means "everyday meaning here, no definition"
       .replace(/\[\[([^\]|]+?)(?:\|([^\]]*))?\]\]/g, (_, w, t) => { t = (t || '').trim(); return put(t === '-' ? `<span class="g-noterm">${esc(w)}</span>` : `<span class="g-tlink" data-term="${esc(t || w)}">${esc(w)}</span>`); });
  s = esc(s);
  s = s.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/__(.+?)__/g, '<b>$1</b>')
       .replace(/(^|[^*\w])\*(?!\s)(.+?)\*(?!\w)/g, '$1<i>$2</i>').replace(/(^|[^_\w])_(?!\s)(.+?)_(?!\w)/g, '$1<i>$2</i>')
       .replace(/~~(.+?)~~/g, '<s>$1</s>').replace(/==(.+?)==/g, '<mark>$1</mark>');
  // {{blank}}: hidden until clicked; in a guide each blank is also a flashcard (the sentence with that blank)
  let k = 0; const blanks = [...src.matchAll(/\{\{(.+?)\}\}/g)].map(m => m[1]);
  s = s.replace(/\{\{(.+?)\}\}/g, (_, a) => {
    let id = '';
    if (MD_ST && !MD_ST.noCards){ const me = k; let c = -1; const q = blankSentence(src.replace(/\{\{(.+?)\}\}/g, (__, x) => (++c === me ? '\u0001' : x))).replace(/^\s*([-*+]|\d+[.)])\s+(\[.\]\s+)?/, '').replace('\u0001', '_____');
      const n = ++MD_ST.cn; MD_ST.cards.push({n, q: 'Fill in the blank: ' + q, a: blanks[me], h: MD_ST.head, kind: 'blank'}); id = ` id="fc${n}"`; }
    k++;
    return `<button type="button" class="g-cloze"${id} aria-label="Blank. Click to reveal"><span>${a}</span></button>`;
  });
  return s.replace(/\u0000(\d+)\u0000/g, (_, j) => keep[+j]);
}
// A blank's card shows only the sentence it's in (when that sentence is long enough to make sense alone), so a line with
// several blanks doesn't print one blank's answer in another blank's card.
function blankSentence(line){
  const parts = line.split(/(?<=[.!?])\s+(?=["“(]?[A-Z0-9])/), one = parts.find(p => p.includes('\u0001'));
  return parts.length > 1 && one && one.replace(/[\u0001\s]+/g, ' ').trim().length >= 20 ? one : line;
}
const CALLOUTS = {goal: 'Goal', 'learning goal': 'Goal', objective: 'Goal', tip: 'Tip', note: 'Note', warning: 'Warning', 'common mistake': 'Common mistake', example: 'Example', definition: 'Definition', 'exam tip': 'Exam tip', mnemonic: 'Mnemonic', important: 'Important', remember: 'Remember', 'key idea': 'Key idea', formula: 'Formula', summary: 'Summary', question: 'Think about it'};
const CALL_KIND = {goal: 'goal', 'learning goal': 'goal', objective: 'goal', tip: 'tip', note: 'note', warning: 'warn', 'common mistake': 'warn', example: 'ex', definition: 'def', 'exam tip': 'exam', mnemonic: 'mn', important: 'warn', remember: 'key', 'key idea': 'key', formula: 'def', summary: 'note', question: 'ex'};
const CALL_IC = {goal: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2"/>', tip: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>', note: '<path d="M5 4h14v16H5zM8 9h8M8 13h8M8 17h5"/>', warn: '<path d="M12 3l10 18H2zM12 10v4M12 17.5h.01"/>',
  ex: '<path d="M4 6h16M4 12h10M4 18h7"/><circle cx="18" cy="16" r="3"/>', def: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19V5M9 8h6"/>', exam: '<path d="M9 11l3 3 7-7"/><path d="M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9"/>',
  mn: '<path d="M9.5 3A3.5 3.5 0 0 0 6 6.5 3.5 3.5 0 0 0 4 13a3.5 3.5 0 0 0 4 5.5A3 3 0 0 0 12 20V4a3 3 0 0 0-2.5-1zM14.5 3A3.5 3.5 0 0 1 18 6.5 3.5 3.5 0 0 1 20 13a3.5 3.5 0 0 1-4 5.5A3 3 0 0 1 12 20"/>', key: '<path d="M12 2l3 6.5 7 .8-5.2 4.8 1.4 7L12 17.6 5.8 21l1.4-7L2 9.3l7-.8z"/>'};
const callIcon = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${CALL_IC[k] || CALL_IC.note}</svg>`;
// a fixed shuffle for a block, so quick checks don't reshuffle every time the page redraws
function mdShuffle(arr, seed){ let h = 0; String(seed).split('').forEach(c => h = h * 31 + c.charCodeAt(0) | 0); const a = arr.slice(); for (let k = a.length - 1; k > 0; k--){ h = (h * 1103515245 + 12345) & 0x7fffffff; const j = h % (k + 1); [a[k], a[j]] = [a[j], a[k]]; }
  if (a.length > 1 && a.every((x, k) => x === arr[k])) a.push(a.shift()); return a; }
function mdRender(src, opts){
  const L = String(src || '').replace(/\r\n?/g, '\n').split('\n');
  const st = opts && opts.st ? opts.st : {heads: [], cards: [], qn: 0, cn: 0, head: null, terms: [], noCards: false};
  const prev = MD_ST; MD_ST = st;
  const listRe = /^(\s*)([-*+]|\d+[.)])\s+(\[( |x|X)\]\s+)?(.*)$/;
  // "Words you'll need" (or Vocabulary / New words / Terms you'll need) followed by a list, glossary lines or a table is
  // shown in alphabetical order, so a word is quick to find. The label may be bold, a heading or plain, may end in a
  // colon, and may have one short lead-in sentence between it and the words.
  const wordsLabel = t => { const x = String(t || '').replace(/^\s*(#{1,5}\s+|>\s*)?/, '').replace(/[*_]/g, '').trim(); return x.length < 70 && /^(the\s+)?(words?\s+you(’|')?(ll|\s+will)\s+need|key\s+words|new\s+(words|terms|vocabulary)|(key\s+)?vocabulary|terms\s+you(’|')?(ll|\s+will)\s+need)\b/i.test(x); };
  const wordsBefore = at => { let p = at - 1; while (p >= 0 && /^\s*$/.test(L[p])) p--; if (p < 0) return false; if (wordsLabel(L[p])) return true;
    if (/^\s*([-*+]|\d+[.)]|#|\||>)/.test(L[p]) || p === 0) return false; let q = p - 1; while (q >= 0 && /^\s*$/.test(L[q])) q--; return q >= 0 && wordsLabel(L[q]); };
  const abcKey = t => String(t).replace(/\[\[([^\]|]+)(\|[^\]]*)?\]\]/g, '$1').replace(/[*_`=~"“”'‘’(]/g, '').trim().toLowerCase();
  const abcCmp = (x, y) => x.localeCompare(y, undefined, {numeric: true, sensitivity: 'base'});
  const glossRe = /^\s*([^\s:|>#`@+][^:]{0,80}?)\s+::\s+(.+)$/, tlRe = /^\s*@\s+(.+?)\s+(?:—|–|-|:)\s+(.+)$/, imgRe = /^\s*!\[([^\]]*)\]\(((?:https?:\/\/|assets\/)[^)\s]+)\)\s*$/, foldRe = /^\s*\+\+\+\s*(.*)$/;
  const blockStart = t => /^(#{1,4}\s|\s*```|\s*>|\s*\||\s*Q[:.)]|\s*(---+|\*\*\*+)\s*$|\s*\+\+\+|\s*@\s|\s*\$\$.*\$\$\s*$)/i.test(t) || glossRe.test(t) || imgRe.test(t);
  function parse(i, end){
    const out = [];
    while (i < end){
      const line = L[i];
      if (/^\s*$/.test(line)){ i++; continue; }
      let m;
      if ((m = line.match(/^\s*```\s*svg\b\s*(.*)$/i))){                              // a drawn picture: ```svg Caption … ```
        const cap = m[1].trim(), buf = []; i++;
        while (i < end && !/^\s*```\s*$/.test(L[i])) buf.push(L[i++]);
        i++;
        // shown as an image, so the drawing can't run scripts or load anything; xmlns is added if it was left out
        let svg = buf.join('\n').trim(); if (/^<svg\b/i.test(svg) && !/xmlns=/.test(svg.slice(0, 300))) svg = svg.replace(/^<svg\b/i, '<svg xmlns="http://www.w3.org/2000/svg"');
        out.push(`<figure class="g-fig g-svg"><img src="data:image/svg+xml;charset=utf-8,${esc(encodeURIComponent(svg))}" alt="${esc(cap || 'Diagram')}" loading="lazy" onerror="this.parentNode.classList.add('g-broken')">${cap ? `<figcaption>${mdInline(cap)}</figcaption>` : ''}</figure>`);
        continue;
      }
      if ((m = line.match(/^\s*```\s*(\w*)\s*$/)) || /^\s*```/.test(line)){            // code block, or a flow diagram
        const lang = m ? m[1].toLowerCase() : '', buf = []; i++;
        while (i < end && !/^\s*```\s*$/.test(L[i])) buf.push(L[i++]);
        i++;
        if (lang === 'flow' || lang === 'diagram'){
          out.push(`<div class="g-flow" role="img" aria-label="Diagram">${buf.filter(x => x.trim()).map(r => `<div class="g-fr" style="--n:${r.split(/\s*(?:->|→)\s*/).length}">${r.split(/\s*(?:->|→)\s*/).map(n => `<span class="g-fn"><span>${mdInline(n.trim())}</span></span>`).join('')}</div>`).join('')}</div>`);
        } else out.push(`<pre><code>${esc(buf.join('\n'))}</code></pre>`);
        continue;
      }
      if ((m = line.match(/^(#{1,4})\s+(.*)$/))){                                    // heading
        const lv = m[1].length, id = 'gh' + st.heads.length; st.heads.push({lv, text: m[2].replace(/[*_`=~{}$]/g, ''), id}); st.head = id;
        out.push(`<h${lv + 1} id="${id}">${mdInline(m[2])}</h${lv + 1}>`); i++; continue;
      }
      if ((m = line.match(foldRe))){                                                 // +++ blocks
        const head = m[1].trim(); let j = i + 1;
        while (j < end && !/^\s*\+\+\+\s*$/.test(L[j])) j++;
        const km = head.match(/^(steps|match|order)\s*:\s*(.*)$/i), kind = km ? km[1].toLowerCase() : 'fold', title = (km ? km[2] : head) || '';
        const body = L.slice(i + 1, j);
        if (kind === 'steps'){
          const steps = []; body.forEach(x => { if (/^\s*\d+[.)]\s+/.test(x) || !steps.length) steps.push([x.replace(/^\s*\d+[.)]\s+/, '')]); else if (x.trim()) steps[steps.length - 1].push(x.trim()); });
          const ss = steps.filter(s => s.join('').trim());
          out.push(`<div class="g-steps" data-shown="0" data-n="${ss.length}"><div class="g-steps-h">${callIcon('ex')}<b>${mdInline(title || 'Worked example')}</b><small class="g-steps-c">${ss.length} step${ss.length === 1 ? '' : 's'}</small></div>
            <ol>${ss.map((s, k) => `<li class="g-step" data-k="${k}" hidden><span class="g-sn">${k + 1}</span><div>${s.map(mdInline).join('<br>')}</div></li>`).join('')}</ol>
            <div class="g-steps-b"><button type="button" class="small-btn accent" data-gstep="next">Show step 1</button><button type="button" class="small-btn" data-gstep="all">Show all</button><button type="button" class="link-btn" data-gstep="reset" hidden>Start over</button></div></div>`);
        } else if (kind === 'match'){
          const pairs = body.map(x => x.match(/^\s*(?:[-*+]\s+)?(.+?)\s+(?:=|->|→)\s+(.+)$/)).filter(Boolean).map(p => [p[1].trim(), p[2].trim()]);
          const opts2 = mdShuffle(pairs.map(p => p[1]), title + pairs.length);
          out.push(`<div class="g-check g-match" data-kind="match"><div class="g-check-h">${callIcon('exam')}<b>${mdInline(title || 'Match them up')}</b><small>Quick check</small></div>
            <div class="g-mrows">${pairs.map((p, k) => `<label class="g-mrow" data-a="${esc(p[1])}"><span>${mdInline(p[0])}</span><select aria-label="Match for ${esc(p[0].replace(/[*_`=]/g, ''))}"><option value="">Choose…</option>${opts2.map(o => `<option value="${esc(o)}">${esc(o.replace(/[*_`=]/g, ''))}</option>`).join('')}</select><i class="g-mk" aria-hidden="true"></i></label>`).join('')}</div>
            <div class="g-check-b"><button type="button" class="small-btn accent" data-gcheck="check">Check</button><button type="button" class="link-btn" data-gcheck="reset">Reset</button><span class="g-check-r" aria-live="polite"></span></div></div>`);
        } else if (kind === 'order'){
          const items = body.map(x => x.replace(/^\s*(?:[-*+]|\d+[.)])\s+/, '').trim()).filter(Boolean), sh = mdShuffle(items, title + items.length);
          out.push(`<div class="g-check g-order" data-kind="order" data-ans="${esc(JSON.stringify(items))}"><div class="g-check-h">${callIcon('exam')}<b>${mdInline(title || 'Put these in order')}</b><small>Quick check</small></div>
            <ol class="g-olist">${sh.map(t => `<li data-t="${esc(t)}"><span class="g-on"></span><span class="g-ot">${mdInline(t)}</span><button type="button" class="g-om" data-gmove="-1" aria-label="Move up">↑</button><button type="button" class="g-om" data-gmove="1" aria-label="Move down">↓</button></li>`).join('')}</ol>
            <div class="g-check-b"><button type="button" class="small-btn accent" data-gcheck="check">Check</button><button type="button" class="link-btn" data-gcheck="reset">Shuffle again</button><span class="g-check-r" aria-live="polite"></span></div></div>`);
        } else {
          out.push(`<details class="g-fold"><summary>${mdInline(title || 'More')}</summary><div class="g-fold-b">${parse(i + 1, j)}</div></details>`);
        }
        i = Math.min(end, j + 1); continue;
      }
      if (/^\s*(---+|\*\*\*+|___+)\s*$/.test(line)){ out.push('<hr>'); i++; continue; }
      if ((m = line.match(/^\s*\$\$(.+)\$\$\s*$/) || line.match(/^\s*\\\[(.+)\\\]\s*$/))){ out.push(`<div class="g-math">${mdMath(m[1], true)}</div>`); i++; continue; }   // a formula on its own line
      if ((m = line.match(imgRe))){ out.push(`<figure class="g-fig"><img src="${esc(m[2])}" alt="${esc(m[1])}" loading="lazy" onerror="this.parentNode.classList.add('g-broken')">${m[1] ? `<figcaption>${mdInline(m[1])}</figcaption>` : ''}</figure>`); i++; continue; }
      if (glossRe.test(line)){                                                       // glossary: Term :: definition
        let h = ''; const gl = [], abcG = wordsBefore(i);
        while (i < end && (m = L[i].match(glossRe))){ gl.push(m); i++; }
        if (abcG) gl.sort((x, y) => abcCmp(abcKey(x[1]), abcKey(y[1])));
        for (const m of gl){
          const term = m[1].trim(), def = m[2].trim(); let id = '';
          if (!st.noCards){ const n = ++st.cn; st.cards.push({n, q: term, a: def, h: st.head, kind: 'term'}); id = ` id="fc${n}"`; }
          st.terms.push({t: term.replace(/[*_`=~]/g, ''), d: def});
          h += `<div class="g-gl"${id}><dt>${mdInline(term)}</dt><dd>${mdInline(def)}</dd></div>`;
        }
        out.push(`<dl class="g-gloss">${h}</dl>`); continue;
      }
      if (tlRe.test(line)){                                                          // timeline: @ when — what
        let h = '';
        while (i < end && (m = L[i].match(tlRe))){ h += `<li><b class="g-tw">${mdInline(m[1])}</b><span>${mdInline(m[2])}</span></li>`; i++;
          while (i < end && /^\s{2,}\S/.test(L[i]) && !tlRe.test(L[i])){ h = h.replace(/<\/span><\/li>$/, `<br>${mdInline(L[i].trim())}</span></li>`); i++; } }
        out.push(`<ol class="g-tl">${h}</ol>`); continue;
      }
      if ((m = line.match(/^\s*Q[:.)]\s*(.*)$/i))){                                  // flashcard: Q: … A: …
        const q = [m[1]], a = []; i++;
        const stop = t => /^\s*$/.test(t) || /^#{1,4}\s/.test(t) || /^\s*```/.test(t) || /^\s*\+\+\+/.test(t);
        while (i < end && !/^\s*A[:.)]/i.test(L[i]) && !stop(L[i])) q.push(L[i++].trim());
        if (i < end && (m = L[i].match(/^\s*A[:.)]\s*(.*)$/i))){ a.push(m[1]); i++; while (i < end && !stop(L[i]) && !/^\s*Q[:.)]/i.test(L[i])) a.push(L[i++].trim()); }
        const qn = ++st.qn, n = ++st.cn; st.cards.push({n, q: q.join('\n'), a: a.join('\n'), h: st.head});
        const nc = st.noCards; st.noCards = true;
        out.push(`<details class="qa" id="fc${n}"><summary><span class="qa-q">Q${qn}</span><span>${q.map(mdInline).join('<br>')}</span><span class="qa-tap">Show answer</span></summary><div class="qa-a">${a.length ? a.map(mdInline).join('<br>') : '<em>No answer written.</em>'}</div></details>`);
        st.noCards = nc;
        continue;
      }
      if (/^\s*>/.test(line)){                                                       // tip box, or a callout like "> Tip: …"
        const buf = []; while (i < end && /^\s*>/.test(L[i])) buf.push(L[i++].replace(/^\s*>\s?/, ''));
        const cm = buf[0].match(/^\s*(\*\*)?(goal|learning goal|objective|tip|note|warning|common mistake|example|definition|exam tip|mnemonic|important|remember|key idea|formula|summary|question)(\*\*)?\s*:\s*(.*)$/i);
        if (cm){ const key = cm[2].toLowerCase(), kd = CALL_KIND[key]; buf[0] = cm[4];
          out.push(`<aside class="g-call g-call-${kd}">${callIcon(kd)}<div><b class="g-call-t">${CALLOUTS[key]}</b>${mdRender(buf.join('\n'), {inner: true, st}).html}</div></aside>`); }
        else out.push(`<blockquote>${mdRender(buf.join('\n'), {inner: true, st}).html}</blockquote>`);
        continue;
      }
      if (/^\s*\|/.test(line) && i + 1 < end && /^\s*\|?\s*:?-{2,}/.test(L[i + 1])){   // table
        const cells = r => r.trim().replace(/^\||\|$/g, '').replace(/\[\[[^\]]*\]\]/g, x => x.replace(/\|/g, '\u0001')).split('|').map(c => c.trim().replace(/\u0001/g, '|'));   // a | inside [[word|Term]] isn't a column break
        const head = cells(line); i += 2; const rows = [];
        const abcT = wordsBefore(i - 2);
        while (i < end && /^\s*\|/.test(L[i])) rows.push(cells(L[i++]));
        if (abcT) rows.sort((x, y) => abcCmp(abcKey(x[0] || ''), abcKey(y[0] || '')));
        out.push(`<div class="g-tbl"><table><thead><tr>${head.map(c => `<th>${mdInline(c)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${mdInline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
        continue;
      }
      if (listRe.test(line)){                                                        // lists and checklists
        // a "Words you'll need" list is shown in alphabetical order, so a word is quick to find
        const abc = wordsBefore(i);
        const items = []; let h = '';
        while (i < end && (m = L[i].match(listRe))){
          const st0 = h.length;
          if (abc && !m[1].replace(/\t/g, '  ').length) items.push({key: abcKey(m[5]), h: ''});
          const ind = Math.min(4, Math.floor(m[1].replace(/\t/g, '  ').length / 2)), ord = /\d/.test(m[2]);
          if (m[3] && !(opts && opts.inner)){
            const on = m[4] !== ' ';
            h += `<li class="g-chk${on ? ' on' : ''}" style="--ind:${ind}"><label><input type="checkbox" data-gl="${i}" ${on ? 'checked' : ''}><span>${mdInline(m[5])}</span></label></li>`;
          } else h += `<li class="${ord ? 'g-ol' : 'g-ul'}" style="--ind:${ind}"${ord ? ` data-n="${m[2].replace(/\D/g, '')}"` : ''}><span>${mdInline(m[5])}</span></li>`;
          i++;
          while (i < end && /^\s{2,}\S/.test(L[i]) && !listRe.test(L[i])){ h = h.replace(/<\/span><\/(label><\/)?li>$/, ` ${mdInline(L[i].trim())}</span></$1li>`); i++; }
          if (abc){ if (!items.length) items.push({key: '', h: ''}); items[items.length - 1].h += h.slice(st0); }   // sub-points stay with their word
        }
        if (abc && items.length > 1) h = items.sort((x, y) => abcCmp(x.key, y.key)).map(x => x.h).join('');
        out.push(`<ul class="g-list">${h}</ul>`); continue;
      }
      const buf = [line]; i++;                                                       // paragraph
      while (i < end && !/^\s*$/.test(L[i]) && !blockStart(L[i]) && !listRe.test(L[i])) buf.push(L[i++]);
      out.push(`<p>${buf.map(x => mdInline(x.trim())).join('<br>')}</p>`);
    }
    return out.join('\n');
  }
  const html = parse(0, L.length);
  MD_ST = prev;
  return {html, heads: st.heads, qn: st.qn, cards: st.cards, terms: st.terms};
}
function guideProgress(g){
  let total = 0, done = 0, qa = 0;
  String(g.body || '').split('\n').forEach(l => { const m = l.match(/^\s*([-*+]|\d+[.)])\s+\[( |x|X)\]/); if (m){ total++; if (m[2] !== ' ') done++; } if (/^\s*Q[:.)]/i.test(l)) qa++; });
  return {total, done, qa};
}
const guideTask = g => g.title.trim();
const guideMinutes = g => { const t = guideTask(g).toLowerCase(); return LOG.reduce((n, s) => n + ((s.task || '').trim().toLowerCase() === t ? s.min : 0), 0); };
function examText(g){
  if (!g.exam) return '';
  const d0 = new Date(); d0.setHours(0, 0, 0, 0);
  const d = new Date(g.exam + 'T00:00'), n = Math.round((d - d0) / 864e5);
  if (isNaN(n)) return '';
  return n === 0 ? 'Exam today' : n === 1 ? 'Exam tomorrow' : n > 1 ? `Exam in ${n} days` : `Exam was ${d.toLocaleDateString(undefined, {month:'short', day:'numeric'})}`;
}
const examSoon = g => { if (!g.exam) return false; const d0 = new Date(); d0.setHours(0, 0, 0, 0); const n = Math.round((new Date(g.exam + 'T00:00') - d0) / 864e5); return n >= 0 && n <= 7; };

/* ---- importing: Markdown with optional front matter, plain text, or JSON ---- */
function normDate(v){
  if (!v) return '';
  const s = String(v).trim(); if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const t = Date.parse(s); return isNaN(t) ? '' : dayKey(t);
}
const normTags = v => (Array.isArray(v) ? v : String(v || '').replace(/^\[|\]$/g, '').split(',')).map(x => String(x).trim().replace(/^["']|["']$/g, '')).filter(Boolean).slice(0, 12);
function makeGuide(o){
  const now = Date.now();
  return {id: gid(), title: String(o.title || 'Untitled guide').trim().slice(0, 120), cls: String(o.cls || o.class || o.course || '').trim().slice(0, 60),
    exam: normDate(o.exam || o.exam_date || o.examDate || o.due), tags: normTags(o.tags), body: String(o.body || o.content || o.markdown || o.text || ''), quizzes: normQuizzes(o.quizzes), created: now, updated: now};
}
function parseFront(block){
  const o = {};
  block.split('\n').forEach(l => { const m = l.match(/^\s*([A-Za-z_ ]+?)\s*:\s*(.*)$/); if (m) o[m[1].trim().toLowerCase().replace(/\s+/g, '_')] = m[2].trim().replace(/^["']|["']$/g, ''); });
  return o;
}
function parseGuides(text, fileName){
  text = String(text || '').replace(/^﻿/, '').replace(/\r\n?/g, '\n');
  const base = (fileName || '').replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim();
  // JSON: one guide, a list, or {guides: [...]}
  if (/^\s*[\[{]/.test(text)){
    try {
      const j = JSON.parse(text), arr = Array.isArray(j) ? j : Array.isArray(j.guides) ? j.guides : [j];
      const out = arr.filter(x => x && typeof x === 'object' && (x.body || x.content || x.markdown || x.text || x.title)).map(makeGuide);
      if (out.length) return out;
    } catch(e){}
  }
  // Markdown: each "---" front-matter block that names a title starts a new guide
  const fm = /(^|\n)---[ \t]*\n([\s\S]*?)\n---[ \t]*(\n|$)/g, starts = [];
  let m; while ((m = fm.exec(text))){ if (/^\s*title\s*:/mi.test(m[2])) starts.push({at: m.index + m[1].length, end: fm.lastIndex, meta: parseFront(m[2])}); }
  const pieces = starts.length ? starts.map((s, k) => ({meta: s.meta, body: text.slice(s.end, k + 1 < starts.length ? starts[k + 1].at : text.length)}))
    : [{meta: {}, body: text}];
  if (starts.length && starts[0].at > 0 && text.slice(0, starts[0].at).trim()) pieces.unshift({meta: {}, body: text.slice(0, starts[0].at)});
  const lostAll = [];
  const out = pieces.map(p => {
    let body = p.body.replace(/^\n+|\s+$/g, ''), title = p.meta.title;
    const h1 = body.match(/^#\s+(.+)\n?/);
    if (!title && h1) title = h1[1].trim();
    if (h1 && title && h1[1].trim().toLowerCase() === title.toLowerCase()) body = body.slice(h1[0].length).replace(/^\n+/, '');
    // practice quizzes can ride along at the end of a guide, each starting with a "quiz:" front-matter block
    const qAt = quizStart(body), quizzes = qAt >= 0 ? parseQuizzes(body.slice(qAt)) : []; if (qAt >= 0) lostAll.push(...QZ_LOST);
    if (qAt >= 0) body = body.slice(0, qAt).replace(/\s+$/, '');
    const g = makeGuide({...p.meta, title: title || base || 'Imported guide', body}); g.quizzes = quizzes;
    return g;
  }).filter(g => g.body.trim() || g.quizzes.length || g.title !== 'Imported guide');
  if (typeof QZ_LOST !== 'undefined') QZ_LOST = lostAll;
  return out;
}
function importGuides(list, replace){
  let added = 0, replaced = 0;
  list.forEach(g => {
    const same = replace && GUIDES.find(x => x.title.toLowerCase() === g.title.toLowerCase() && (x.cls || '').toLowerCase() === (g.cls || '').toLowerCase());
    if (same){ Object.assign(same, {body: g.body, exam: g.exam || same.exam, tags: g.tags.length ? g.tags : same.tags, updated: Date.now()}); if (g.quizzes.length) addQuizzes(same, g.quizzes, true); replaced++; }
    else { GUIDES.push(g); added++; if (g.quizzes.length) achBump('quizzes', g.quizzes.length); }
  });
  saveGuides(); if (added) achBump('guides', added);
  return {added, replaced};
}
function guideToMd(g){
  const fm = ['---', `title: ${g.title}`]; if (g.cls) fm.push(`class: ${g.cls}`); if (g.exam) fm.push(`exam: ${g.exam}`); if (g.tags.length) fm.push(`tags: ${g.tags.join(', ')}`); fm.push('---', '');
  return fm.join('\n') + g.body.replace(/\s+$/, '') + '\n' + guideQuizzes(g).map(q => '\n' + quizToText(q)).join('');
}
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'guide';

/* ---- the page: list → one guide → editor ---- */
function renderGuides(){
  const el = $('#guidesBody'); if (!el) return;
  if (!guidesReady){ el.innerHTML = '<p class="hint">Loading your guides…</p>'; return; }
  // single-column views (taking a quiz, the quiz editor, mixed test setup, the mistake bank list) sit centered
  el.classList.remove('narrow');
  if (QR && (gEdit || gView !== QR.gid)) QR = null;
  if (MBV && (gEdit || gView !== MBV || QR || QE)) MBV = null;
  if (MBV) return renderMistakeList();
  if (MXV && (gEdit || gView !== MXV || QR || QE)) MXV = null;
  if (MXV) return renderMixedSetup();
  if (HV && (gEdit || gView !== HV.gid || QR || QE)) HV = null;
  if (HV) return renderHistory();
  if (QR) return renderQuizRun();
  if (QE && (gEdit || gView !== QE.gid)) QE = null;
  if (QE) return renderQuizEditor();
  if (gEdit) return renderGuideEditor();
  if (gView && guideById(gView)) return renderGuideView();
  gView = null;
  const classes = [...new Set(GUIDES.map(g => g.cls).filter(Boolean))].sort();
  const q = GF.q.trim().toLowerCase();
  const match = g => (GF.cls === 'all' || (GF.cls === '' ? !g.cls : g.cls === GF.cls)) && (!q || (g.title + ' ' + g.cls + ' ' + g.tags.join(' ') + ' ' + g.body).toLowerCase().includes(q));
  const archived = GUIDES.filter(g => g.archived && match(g));
  const shown = GUIDES.filter(g => !g.archived && (GF.cls === 'all' || (GF.cls === '' ? !g.cls : g.cls === GF.cls)) && (!q || (g.title + ' ' + g.cls + ' ' + g.tags.join(' ') + ' ' + g.body).toLowerCase().includes(q)));
  const groups = {}; shown.forEach(g => (groups[g.cls || ''] || (groups[g.cls || ''] = [])).push(g));
  const order = Object.keys(groups).sort((a, b) => (a === '') - (b === '') || a.localeCompare(b));
  const card = g => {
    const p = guideProgress(g), mins = guideMinutes(g), ex = examText(g);
    return `<div class="g-cardw${g.archived ? ' arch' : ''}"><button class="g-arch" data-garch="${g.id}" title="${g.archived ? 'Unarchive' : 'Archive'}" aria-label="${g.archived ? 'Unarchive' : 'Archive'} ${esc(g.title)}">${g.archived ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8M12 17v-6M9.5 13.5 12 11l2.5 2.5"/></svg>' : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8M10 12h4"/></svg>'}</button><button class="g-card" data-gopen="${g.id}"><span class="g-card-top"><b>${esc(g.title)}</b>${ex ? `<em class="${examSoon(g) ? 'soon' : ''}">${ex}</em>` : ''}</span>
      ${g.tags.length ? `<span class="g-tags">${g.tags.map(t => `<i>${esc(t)}</i>`).join('')}</span>` : ''}
      ${p.total ? `<span class="g-prog"><span class="bar2"><i style="width:${p.done / p.total * 100}%"></i></span><small>${p.done}/${p.total} checked</small></span>` : ''}
      <small class="g-meta">${[p.qa ? `${p.qa} question${p.qa === 1 ? '' : 's'}` : '', (qs => qs.n ? `${qs.n} quiz${qs.n === 1 ? '' : 'zes'}${qs.best != null ? ` (avg best ${qs.best}%)` : ''}` : '')(quizSummary(g)), mins ? `${fmtMin(mins)} studied` : '', `edited ${new Date(g.updated).toLocaleDateString(undefined, {month:'short', day:'numeric'})}`].filter(Boolean).join(' · ')}</small></button></div>`;
  };
  el.innerHTML = `<div class="g-bar"><input id="gSearch" type="search" placeholder="Search guides" value="${esc(GF.q)}" aria-label="Search guides">
      <select id="gClass" aria-label="Class"><option value="all">All classes</option>${classes.map(c => `<option ${GF.cls === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}${GUIDES.some(g => !g.cls) ? `<option value="" ${GF.cls === '' ? 'selected' : ''}>No class</option>` : ''}</select>
      <span class="g-bar-sp"></span><button class="small-btn" data-ga="sample" title="Add a sample guide that shows every feature">Sample guide</button><button class="small-btn" data-ga="import">Import</button><button class="small-btn accent" data-ga="new">+ New guide</button></div>
    ${GUIDES.length ? (shown.length ? order.map(c => `<div class="g-group"><div class="h">${c ? esc(c) : 'No class'} <small class="pf-sub">${groups[c].length}</small></div><div class="g-grid">${groups[c].sort((a, b) => (a.exam || '9') .localeCompare(b.exam || '9') || b.updated - a.updated).map(card).join('')}</div></div>`).join('') : `<p class="hint">${archived.length ? 'No active guides match.' : 'No guides match.'}</p>`) + (archived.length ? `<details class="g-archived"${GF.archOpen ? ' open' : ''}><summary>Archived <small class="pf-sub">${archived.length}</small></summary><div class="g-grid">${archived.sort((a, b) => (b.archived || 0) - (a.archived || 0)).map(card).join('')}</div></details>` : '')
      : `<div class="card g-empty"><b>No study guides yet</b><p>Write one here, or import guides as Markdown, text or JSON files. To have an AI write one that teaches you the topic, open Import and copy the instructions for AI.</p><div class="g-empty-btns"><button class="small-btn accent" data-ga="new">+ New guide</button><button class="small-btn" data-ga="import">Import</button><button class="small-btn" data-ga="sample">Add a sample guide</button></div></div>`}`;
}
function renderGuideView(){
  requestAnimationFrame(fitGuideSide);
  const g = guideById(gView), r = mdRender(g.body), p = guideProgress(g), mins = guideMinutes(g), ex = examText(g), qs = quizSummary(g), tab = guideTab(g);
  // the title sits above two tabs: the guide itself, and its practice quizzes
  const top = `<div class="g-bar"><button class="small-btn" data-ga="back">← All guides</button><span class="g-bar-sp"></span>
      <button class="small-btn accent" data-ga="study">▶ Study this</button>${r.cards.length ? `<button class="small-btn" data-ga="fc">Flashcards (${r.cards.length})</button>` : ''}<button class="small-btn" data-ga="print" title="Print the guide, or save it as a PDF">Print</button><button class="small-btn" data-ga="edit">Edit</button><button class="small-btn" data-ga="reteach" title="Copy instructions that ask an AI to rewrite this guide so it teaches the topic from the beginning">Rewrite with AI</button><button class="small-btn g-arch-btn" data-garch="${g.id}">${g.archived ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8M12 17v-6M9.5 13.5 12 11l2.5 2.5"/></svg> Unarchive' : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8M10 12h4"/></svg> Archive'}</button><button class="small-btn" data-ga="export">Export</button><button class="small-btn" data-ga="del">Delete</button></div>
    ${g.archived ? `<p class="g-arch-note">This guide is archived. It’s kept with all its quizzes and history; unarchive it to bring it back to your list.</p>` : ''}
    <header class="g-head g-top"><h2>${esc(g.title)}</h2><div class="g-sub">${g.cls ? `<span class="g-cls">${esc(g.cls)}</span>` : ''}${ex ? `<span class="g-ex${examSoon(g) ? ' soon' : ''}">${ex}</span>` : ''}${g.tags.map(t => `<i class="g-tag">${esc(t)}</i>`).join('')}</div></header>
    <div class="g-tabs" role="tablist" aria-label="Guide sections">
      <button role="tab" data-gtab="guide" aria-selected="${tab === 'guide'}">Guide</button>
      <button role="tab" data-gtab="cheat" aria-selected="${tab === 'cheat'}">Cheat sheet</button>
      <button role="tab" data-gtab="quizzes" aria-selected="${tab === 'quizzes'}">Practice quizzes${qs.n ? `<span class="g-tab-n">${qs.n}</span>` : ''}</button>
      <button role="tab" data-gtab="teach" aria-selected="${tab === 'teach'}">Teacher mode${(g.teach || []).length ? `<span class="g-tab-n">${g.teach.length}</span>` : ''}</button>
      <button role="tab" data-gtab="games" aria-selected="${tab === 'games'}">Games</button></div>`;
  if (tab === 'quizzes'){
    // a redraw keeps the search box focused (with the cursor where it was) and the filter applied
    const a = document.activeElement, typing = a && a.id === 'qzSearch' ? [a.selectionStart, a.selectionEnd] : null;
    $('#guidesBody').innerHTML = top + quizPage(g); qzFilter();
    if (typing){ const i = $('#qzSearch'); if (i){ i.focus(); try { i.setSelectionRange(...typing); } catch(e){} } }
    return; }
  if (tab === 'teach'){ $('#guidesBody').innerHTML = top + teachPage(g); return; }
  if (tab === 'games'){
    const a = document.activeElement, typing = a && a.id === 'gmSearch' ? [a.selectionStart, a.selectionEnd] : null;
    $('#guidesBody').innerHTML = top + gamesPage(g);
    gmFit();
    if (typing){ const i = $('#gmSearch'); if (i){ i.focus(); try { i.setSelectionRange(...typing); } catch(e){} } }
    return; }
  if (tab === 'cheat'){ $('#guidesBody').innerHTML = top + cheatPage(g); return; }
  $('#guidesBody').innerHTML = top + `
    <div class="g-view">
      <article class="card g-doc"><div class="g-md" data-gid="${g.id}">${r.html || '<p class="hint">This guide is empty. Click Edit to write it.</p>'}</div></article>
      <aside class="g-side">
        <div class="card"><div class="h first">Progress</div><div class="pf-kv">
          ${p.total ? `<span><b>${p.done}/${p.total}</b><small>checklist done</small></span>` : ''}${r.qn ? `<span><b>${r.qn}</b><small>questions</small></span>` : ''}<span><b>${mins ? fmtMin(mins) : '0m'}</b><small>studied</small></span>${qs.n ? `<span><b>${qs.best != null ? qs.best + '%' : qs.n}</b><small>${qs.best != null ? 'avg best quiz score' : `quiz${qs.n === 1 ? '' : 'zes'}`}</small></span>` : ''}</div>
          ${p.total ? `<span class="bar2 g-bigbar"><i style="width:${p.done / p.total * 100}%"></i></span>` : ''}
          ${r.qn ? `<div class="g-qa-btns"><button class="small-btn" data-ga="qa-open">Show all answers</button><button class="small-btn" data-ga="qa-close">Hide all</button></div>` : ''}
          ${p.total ? `<button class="link-btn" data-ga="uncheck">Uncheck everything</button>` : ''}${r.heads.length > 2 ? '' : '<div class="g-top-row"><button class="small-btn" data-ga="top">↑ Back to top</button></div>'}</div>
        ${r.cards.length ? fcSideList(g, r) : ''}
        ${r.heads.length > 2 ? `<div class="card g-toc-card"><div class="h first g-toc-h"><span>Contents</span><button class="small-btn" data-ga="top">↑ Top</button></div><nav class="g-toc">${r.heads.map(h => `<a href="#${h.id}" data-gh="${h.id}" style="--lv:${h.lv}">${esc(h.text)}</a>`).join('')}</nav></div>` : ''}
      </aside>
    </div>`;
  fcDecorate(g, r);
}
// keep the side panel inside the visible window, wherever the page is scrolled
function fitGuideSide(){
  const s = document.querySelector('#page-guides .g-side'); if (!s || $('#page-guides').hidden) return;
  if (getComputedStyle(s).position !== 'sticky'){ s.style.maxHeight = ''; return; }
  s.style.maxHeight = Math.max(240, innerHeight - Math.max(16, s.getBoundingClientRect().top) - 16) + 'px';
}
addEventListener('scroll', fitGuideSide, {passive: true}); addEventListener('resize', fitGuideSide);
const MD_HELP = `<details class="g-help"><summary>Formatting help</summary><div><code># Heading</code> <code>**bold**</code> <code>*italic*</code> <code>==highlight==</code> <code>- bullet</code> <code>1. numbered</code> <code>- [ ] checklist item</code> <code>&gt; tip box</code> <code>\`code\`</code> <code>| table | row |</code><br>Flashcards: a line starting <code>Q:</code> followed by a line starting <code>A:</code>. The answer stays hidden until clicked.
  <br>Fill in the blank: <code>{{answer}}</code> · Glossary: <code>Term :: meaning</code> (a word used in another sense: <code>[[credit|-]]</code>; a word with two meanings: <code>Credit (borrowing) :: …</code> and <code>[[credit|Credit (borrowing)]]</code>) · Formula: <code>$$\\frac{a}{b}$$</code> (also <code>x^2</code>, <code>\\sqrt{x}</code>, <code>\\alpha</code>) · Formula sheet: a section headed <code>## Formula sheet</code> (or <code>### Formula sheet</code> inside a unit) opens from a Formula sheet button instead of showing in the guide · Image: <code>![caption](https://…)</code>
  <br>Callouts: <code>&gt; Goal:</code> (at the top of each unit) <code>&gt; Tip:</code> <code>&gt; Common mistake:</code> <code>&gt; Example:</code> <code>&gt; Definition:</code> <code>&gt; Exam tip:</code> <code>&gt; Mnemonic:</code> <code>&gt; Remember:</code> · Timeline: <code>@ 1914 — event</code>
  <br>Blocks that end with a line of <code>+++</code>: <code>+++ Title</code> (fold) · <code>+++ steps: Title</code> then numbered steps · <code>+++ match: Title</code> then <code>left = right</code> lines · <code>+++ order: Title</code> then lines in the right order
  <br>Diagram: <code>\`\`\`flow</code>, then lines like <code>Step one -&gt; Step two -&gt; Result</code>, then <code>\`\`\`</code>. Blanks and glossary terms become flashcards too.</div></details>`;
function renderGuideEditor(){
  const g = gEdit;
  $('#guidesBody').innerHTML = `<div class="g-bar"><button class="small-btn" data-ga="cancel">Cancel</button><span class="g-bar-sp"></span><button class="small-btn accent" data-ga="save">Save guide</button></div>
    <div class="card g-ed">
      <div class="g-ed-meta"><label class="g-f-title">Title<input id="geTitle" maxlength="120" value="${esc(g.title)}" placeholder="Unit 3 review"></label>
        <label>Class<input id="geCls" maxlength="60" value="${esc(g.cls)}" placeholder="Class name" list="geClsList"><datalist id="geClsList">${[...new Set(GUIDES.map(x => x.cls).filter(Boolean))].map(c => `<option value="${esc(c)}">`).join('')}</datalist></label>
        <label>Exam date<input id="geExam" type="date" value="${esc(g.exam)}"></label>
        <label class="g-f-tags">Tags<input id="geTags" value="${esc(g.tags.join(', '))}" placeholder="chapters 4–7, formulas"></label></div>
      <div class="g-tools" role="toolbar" aria-label="Formatting">${[['h','H','Heading'],['b','<b>B</b>','Bold'],['i','<i>I</i>','Italic'],['hl','<mark>H</mark>','Highlight'],['ul','• List','Bullet list'],['ol','1. List','Numbered list'],['chk','☐ Checklist','Checklist item'],['qa','Q&amp;A','Flashcard question'],['quote','❝ Tip','Tip box'],['tbl','Table','Table']].map(([k, l, t]) => `<button class="small-btn" data-gt="${k}" title="${t}">${l}</button>`).join('')}</div>
      <div class="g-ins"><label>Insert<select id="geIns"><option value="">Choose…</option>${GE_INSERT.map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></label><small class="hint">Blanks, glossary terms, formulas, callouts, steps, quick checks, timelines, diagrams, folds and images</small></div>
      <div class="g-ed-split"><textarea id="geBody" spellcheck="true" placeholder="Write your guide here.">${esc(g.body)}</textarea><div class="g-md g-prev" id="gePrev"></div></div>
      ${MD_HELP}
    </div>`;
  geUpdatePreview();
  $('#geTitle').focus();
}
function geUpdatePreview(){ const b = $('#geBody'), pv = $('#gePrev'); if (b && pv) pv.innerHTML = mdRender(b.value).html || '<p class="hint">Preview shows up here.</p>'; }
// the editor's Insert menu: [key, label, text to insert (or a function for things that wrap the selection)]
const GE_INSERT = [
  ['blank', 'Fill in the blank', w => w('{{', '}}', 'answer')],
  ['term', 'Glossary term', 'Term :: what it means'],
  ['math', 'Formula', w => w('$$', '$$', 'A = \\frac{b}{c}')],
  ['tip', 'Callout: Tip', '> Tip: '], ['warn', 'Callout: Common mistake', '> Common mistake: '], ['ex', 'Callout: Example', '> Example: '],
  ['goal', 'Callout: Goal (top of a unit)', '> Goal: By the end of this unit you can '], ['def', 'Callout: Definition', '> Definition: '], ['exam', 'Callout: Exam tip', '> Exam tip: '], ['mn', 'Callout: Mnemonic', '> Mnemonic: '],
  ['steps', 'Step-by-step solution', '+++ steps: Worked example\n1. First step\n2. Second step\n3. The answer\n+++'],
  ['match', 'Quick check: matching', '+++ match: Match each term to its meaning\nTerm one = Meaning one\nTerm two = Meaning two\nTerm three = Meaning three\n+++'],
  ['order', 'Quick check: put in order', '+++ order: Put these in order\nFirst\nSecond\nThird\n+++'],
  ['tl', 'Timeline', '@ 1900 — What happened\n@ 1950 — What happened next'],
  ['flow', 'Diagram', '```flow\nStart -> Middle step -> Result\n```'],
  ['fold', 'Fold (click to open)', '+++ Title shown when folded\nWhat shows when it opens.\n+++'],
  ['img', 'Image', '![Caption](https://example.com/picture.png)'],
  ['svg', 'Drawn picture', '```svg Caption\n<svg viewBox="0 0 400 200">\n<rect x="20" y="20" width="160" height="90" fill="#dbeafe" stroke="#1e3a8a"/>\n<text x="40" y="70" font-family="sans-serif" font-size="16">Label</text>\n</svg>\n```'],
];
function geWrap(kind){
  const ta = $('#geBody'), a = ta.selectionStart, b = ta.selectionEnd, v = ta.value, sel = v.slice(a, b);
  const lineStart = v.lastIndexOf('\n', a - 1) + 1;
  const wrap = (l, r, ph) => { const t = sel || ph; ta.setRangeText(l + t + r, a, b, 'end'); if (!sel){ ta.selectionStart = a + l.length; ta.selectionEnd = a + l.length + t.length; } };
  const prefix = p => { const lines = (sel || 'Item').split('\n'), out = lines.map((x, k) => (typeof p === 'function' ? p(k) : p) + x).join('\n'); ta.setRangeText((a === lineStart ? '' : '\n') + out, a, b, 'end'); };
  ({h: () => prefix('## '), b: () => wrap('**', '**', 'bold text'), i: () => wrap('*', '*', 'italic text'), hl: () => wrap('==', '==', 'key term'),
    ul: () => prefix('- '), ol: () => prefix(k => `${k + 1}. `), chk: () => prefix('- [ ] '), quote: () => prefix('> '),
    qa: () => ta.setRangeText(`${a === lineStart ? '' : '\n'}\nQ: ${sel || 'Question?'}\nA: Answer\n`, a, b, 'end'),
    tbl: () => ta.setRangeText(`${a === lineStart ? '' : '\n'}\n| Term | Meaning |\n| --- | --- |\n| | |\n`, a, b, 'end'),
    ...Object.fromEntries(GE_INSERT.map(([k, , w]) => [k, () => typeof w === 'function' ? w(wrap, sel) : ta.setRangeText(`${a === lineStart ? '' : '\n'}\n${w}\n`, a, b, 'end')]))})[kind]();
  ta.focus(); geUpdatePreview();
}
function gEditorSave(){
  const t = $('#geTitle').value.trim();
  if (!t){ toast('Give the guide a title.'); $('#geTitle').focus(); return; }
  const isNew = !guideById(gEdit.id);
  Object.assign(gEdit, {title: t, cls: $('#geCls').value.trim(), exam: $('#geExam').value, tags: normTags($('#geTags').value), body: $('#geBody').value, updated: Date.now()});
  if (isNew){ GUIDES.push(gEdit); achBump('guides'); }
  else Object.assign(guideById(gEdit.id), gEdit);
  saveGuides(); gView = gEdit.id; gEdit = null; renderGuides(); renderGuideSlot(); toast('Guide saved');
}
function toggleCheck(g, lineNo, on){
  const L = g.body.split('\n'); if (!L[lineNo]) return;
  L[lineNo] = L[lineNo].replace(/\[( |x|X)\]/, on ? '[x]' : '[ ]');
  g.body = L.join('\n'); g.updated = Date.now(); saveGuides();
  const p = guideProgress(g);
  if (on && p.total && p.done === p.total){ if (!g.doneOnce){ g.doneOnce = 1; achBump('guideDone'); } toast(`Everything checked off in “${g.title}”.`); fx.burst(); }
}
function downloadText(name, text){
  const url = URL.createObjectURL(new Blob([text], {type: 'text/markdown'}));
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
// archive: the guide leaves your list (and stops being the one you're studying) but keeps everything; Undo puts it back
function setArchived(g, on){
  const wasFocus = P.focusGuide === g.id;
  if (on){ g.archived = Date.now(); if (wasFocus){ P.focusGuide = null; saveP(); } } else delete g.archived;
  saveGuides(); if (gView === g.id && on) gView = null; renderGuides(); renderGuideSlot();
  undoToast(on ? `Archived “${g.title}”` : `Unarchived “${g.title}”`, () => {
    if (on){ delete g.archived; if (wasFocus){ P.focusGuide = g.id; saveP(); } } else g.archived = Date.now();
    saveGuides(); renderGuides(); renderGuideSlot();
  });
}
function undoToast(msg, undo){
  const t = $('#toast'); clearTimeout(toastT);
  t.innerHTML = `<span>${esc(msg)}</span> <button class="toast-undo" type="button">Undo</button>`; t.hidden = false;
  t.querySelector('.toast-undo').onclick = () => { t.hidden = true; undo(); };
  toastT = setTimeout(() => t.hidden = true, 6000);
}
function studyGuide(g){
  const t = $('#task'); t.value = guideTask(g); t.dispatchEvent(new Event('input', {bubbles: true})); t.dispatchEvent(new Event('change', {bubbles: true}));
  P.focusGuide = g.id; saveP(); achBump('guideStudy');
  showPage('focus'); renderGuideSlot();
  toast(`Task set to “${guideTask(g)}”. Press Start when you're ready.`);
}
const SAMPLE_GUIDE = `---
title: Sample guide
class: Sample
tags: how-to, format
---
> Important: **Tabs.** Every line that starts with \`## \` gets its own tab at the top of the guide, named by that heading. Above, the tabs are Unit 1, Unit 2, Unit 3 and Unit 4 because this guide has four \`##\` headings. Make each unit or chapter of your class a \`##\` heading (like \`## Chapter 4: Receivables\`), and put the topics inside it as \`###\` headings, so you get one tab per unit. **All** shows the whole guide at once.

> Note: This sample isn't about any subject. Each section shows one thing a study guide can do and how to write it. Press **Edit** to see the text behind it, or **Export** to save it as a file you can reuse as a template.

> Tip: To have an AI write a guide for you, don't just send it this sample: it shows the format, not how to teach. Open **Import** and use **Copy instructions**, which asks for a guide that teaches the topic from the beginning. For a guide you already have, **Rewrite with AI** does the same.

## Unit 1 · Getting started
> Goal: By the end of this unit you can set up a guide: tick off a checklist, split it into units with headings, format text, and write glossary terms.

### Checklist
Lines that start with \`- [ ]\` become boxes you tick off as you go. They fill the progress bar on the right.
- [ ] Read through every section of this sample
- [ ] Try both quick checks
- [ ] Study the flashcards

### Text and lists
Write \`##\` for a unit or chapter, \`###\` for a topic inside it, and \`####\` for a smaller heading. Each \`##\` unit gets its own tab at the top of the guide, so you can study one unit at a time, and the headings inside it show in the Contents list on the right.
#### A smaller heading
Text can be **bold**, *italic*, ==highlighted== or ~~crossed out~~, and \`code\` looks like this.
- A bullet point
  - A bullet inside it
1. A numbered step
2. The next step

### Glossary
Write a term, two colons, then what it means, all on one line. Every term becomes a flashcard, and when the term shows up again in the same section, hover or tap it to see the meaning.
Term :: a word or phrase you need to know
Definition :: what the term means, in a sentence or two
Callout :: a colored box that makes a tip, warning or example stand out
Try it: hover the word callout in this sentence.

## Unit 2 · Testing yourself
> Goal: By the end of this unit you can turn what you're learning into practice: fill-in blanks, flashcards, step-by-step solutions and quick checks.

### Fill in the blank
Put the answer between double curly braces. It shows as a blank you click to reveal, and every blank is a flashcard too.
A blank hides {{the answer}} until you click it, so you can {{test yourself}} as you read.

### Flashcards
Write \`Q:\` on one line and \`A:\` on the next. The answer stays hidden until you click it.
Q: What does a line starting with Q: make?
A: A flashcard question. The line starting with A: under it is the answer.

Q: Where can you study every flashcard in a guide at once?
A: The Flashcards button at the top, or Study in the Flashcards box on the right.

### Step by step
+++ steps: How to write a step-by-step block
1. Start a line with three plus signs, the word steps, a colon and a title
2. Write each step as a numbered line
3. Finish with a line of just three plus signs
4. In the guide, the steps appear one at a time when you press Show step
+++

### Quick checks
+++ match: Match each part to what it does
Checklist = Boxes you tick off
Blank = Hides a word until clicked
Fold = Opens when clicked
Callout = A colored box
+++

+++ order: Put these study steps in order
Read the section
Cover the answers
Test yourself
Review what you missed
+++

## Unit 3 · Showing information
> Goal: By the end of this unit you can show information clearly with callout boxes, tables, formulas, diagrams, timelines and images.

### Callouts
Start a line with \`>\`, a label and a colon to make a colored box. Each unit in this guide starts with a **Goal** box (\`> Goal:\`) saying what you should be able to do by the end of it. Put one at the top of every unit.
> Tip: Shortcuts and good habits.

> Common mistake: Errors people often make.

> Example: A worked example or a sample answer.

> Definition: An exact definition to learn word for word.

> Exam tip: What's likely to be tested.

> Mnemonic: A memory trick, like an acronym or a rhyme.

> Remember: The one thing not to forget.

### Tables
| Part | What it's for | On the cheat sheet |
| --- | --- | --- |
| Highlight | The one fact you must remember | Yes |
| Glossary term | Words and what they mean | Yes |
| Blank | A key word to recall | Yes, filled in |
| Plain text | Explanations | No |

### Formulas
Put math between two pairs of dollar signs. Fractions, powers, subscripts, roots and symbols are drawn properly.
$$\\text{score} = \\frac{\\text{right answers}}{\\text{questions}} \\times 100$$
$$x^2 + y_1 \\ge \\sqrt{z}$$

### Diagrams
Start a block with three backticks and the word flow, write each row as boxes joined by arrows, then close the block.
\`\`\`flow
Read a section -> Cover the answers -> Test yourself -> Check what you missed
Missed something -> Reread that part -> Test yourself again
\`\`\`

### Timeline
Start a line with @, then a time, a dash and what happens.
@ Week 1 — Make the guide and read it once
@ Week 2 — Study the flashcards every day
@ Exam week — Take the practice quizzes and read the cheat sheet

### Images
Write an exclamation mark, the caption in square brackets, then the image's link in round brackets, all on one line.
![An example image, with its caption underneath](assets/sample-image.svg)

## Unit 4 · Extras and review
> Goal: By the end of this unit you can keep a guide short with folds, and use the cheat sheet and printing to review before an exam.

### Folds
+++ Click to open this fold
Anything can go inside a fold: text, lists, flashcards and more. Use folds for long examples or extra detail, so the guide stays short.
- [ ] A checklist item inside a fold still counts toward your progress
+++

### Cheat sheet and printing
The **Cheat sheet** tab collects the must-knows on one page, for the whole guide or just one section. **Print** saves the guide or the cheat sheet as a PDF.
> Remember: ==Highlights, blanks, glossary terms, formulas and Exam tip, Remember and Mnemonic boxes all go on the cheat sheet, shortened to a line or two.==

---
quiz: Sample quiz
pick: 4
---
1. What does a line starting with Q: make?
a) A heading
*b) A flashcard
c) A checklist item
Why: A Q: line and the A: line under it make a flashcard.
Review: Flashcards

2. True or false: every fill-in blank is also a flashcard.
Answer: True
Why: Blanks are added to the guide's flashcards automatically.
Review: Fill in the blank

3. Which of these go on the cheat sheet? (select all)
*a) Glossary terms
*b) Formulas
*c) Highlights
d) Plain paragraphs
Why: The cheat sheet only collects the parts marked as must-know.
Review: Cheat sheet and printing

4. What goes between a term and its meaning in a glossary line?
Answer: Two colons
Why: A glossary line is the term, two colons, then the meaning.
Review: Glossary

---
teach: How study guides work
---
1. Hey, how do I split my guide into units so each one gets its own tab?
Points: start each unit with a line beginning with two hash marks (##); each ## heading becomes its own tab; topics inside a unit use ###
Review: Unit 1, Text and lists

2. So a fill-in blank is just bold text, right?
Trap: The student is wrong. Bold text is just emphasis. A blank is written between double curly braces, is hidden until you click it, and also becomes a flashcard.
Points: a blank goes between double curly braces; it stays hidden until you click it; every blank is also a flashcard
Review: Unit 2, Fill in the blank

3. What actually ends up on the cheat sheet?
Points: highlights and blanks, with a few words around them; formulas; glossary terms with a short definition; Exam tip, Remember and Mnemonic boxes
Review: Unit 4, Cheat sheet and printing
`;

/* ---- import dialog ---- */
/* ---- asking an AI for a guide ----
   Guides are often written by an AI. Left to itself, an AI writes a summary for someone who already knows the subject:
   facts, formulas and tables with nothing explaining them. These instructions ask for a guide that teaches the topic
   from zero instead. GUIDE_CLAUDE is for a new guide (Import → Copy instructions); guideReteach() wraps an existing
   guide so an AI can rewrite it the same way (the guide's Rewrite with AI button). */
const GUIDE_FORMAT = `---
title: Guide title            (required)
class: Class name             (optional)
exam: 2026-11-20              (optional, YYYY-MM-DD)
tags: unit 3, review          (optional, comma separated)
---
## Section heading
Normal text, **bold**, *italic*, ==highlight==
- bullet            1. numbered
- [ ] checklist item (- [x] for already done)
> tip box
| table | header |
| --- | --- |
Q: Flashcard question
A: Its answer
Fill in the {{blank}}           (hidden until clicked; also a flashcard)
Term :: definition              (glossary; hover the term anywhere)
Term (meaning) :: definition    (one meaning of a word that has several)
[[word|Term (meaning)]]         (this use means that entry)
[[word|-]]                      (everyday meaning here: no hover)
$$A = \\frac{b}{c}$$              (formula: \\frac \\sqrt ^ _ \\alpha \\times …)
## Formula sheet                (kept out of the guide; a Formula sheet button opens it
### Ratios                       anywhere: the guide, its quizzes and games. One per
$$\\text{Current ratio} = …$$   unit also works: ### Formula sheet inside the unit)
> Goal: (put one at the top of each unit: what you should be able to do after it)
> Tip: / Common mistake: / Example: / Definition: / Exam tip: / Mnemonic: / Remember:
@ 1914 — what happened          (timeline)
![caption](https://…image.png)  (a picture: the link goes straight to the image file)
\`\`\`flow
Step one -> Step two -> Result   (diagram, one row per line)
\`\`\`
+++ Title                       (folds away; click to open)
anything
+++
+++ steps: Worked example       (revealed one step at a time)
1. first step
2. second step
+++
+++ match: Match them           (quick check)
term = meaning
+++
+++ order: Put in order         (quick check: lines in the right order)
first
second
+++

---
quiz: Practice quiz title     (optional: quizzes at the end
---                            go into this guide's quiz section)
1. Question
a) choice
   Why not: what mistake leads to this choice
*b) correct choice
Why: explanation
Review: what to study if you miss it`;
const GUIDE_TEACH = `How to write it (this matters most):
- Teach the topic from zero. Assume I have never studied it and know nothing beyond everyday life. I should be able to learn the subject from this guide alone, not just review it.
- Start with a "## Start here" unit that teaches the basics everything else builds on (the core vocabulary, the main idea of the subject, and any skill the later units use), even if my class covered them earlier.
- Order the units so each one builds only on what came before. If a topic depends on an idea from a later chapter or an appendix (for example, a formula taught at the end of the course), teach that idea first, even if it means changing the order of the course materials.
- Never use a term, abbreviation or symbol before you have explained it in plain words, and that includes the Goal line and table headings. Spell out every abbreviation the first time (and say what it means, not just what the letters stand for). Before a unit uses vocabulary, give a short "Words you'll need" part that explains each new term with a quick example, The app shows that list in alphabetical order so a word is quick to find, and since the words in it are shown together, an explanation there may use another word from the same list. If an earlier unit already taught it, remind me in a few words where it is used again.
- Give every unit this shape:
  1. A "> Goal:" line: what I'll be able to do after it, in plain words.
  2. The big idea in plain language: what this is and what problem it solves or why it exists, in a few sentences, before any rule, formula or table.
  3. An everyday comparison or a concrete little story that makes it click. It's only there to help me understand: never put it in a Q: / A: check, a quick check or a practice quiz.
  4. Every new term explained in plain words before it is used, with a quick example (also list it under "## Key terms" as Term :: meaning). Assume I don't know any word specific to the subject.
     Every key term gets a hover definition wherever that word appears, matched by spelling, so a hover can show the wrong meaning. When a key-term word is used in a different sense (like "credit" meaning a company's reputation for paying, when Credit is defined as the right side of a journal entry), write that use as [[credit|-]] so it has no hover. If the subject really uses a word in two meanings, give each its own key term with the meaning in brackets (Credit (journal entry) :: … and Credit (borrowing) :: …) and write every use of the word as [[credit|Credit (journal entry)]] or [[credit|Credit (borrowing)]].
  5. Then the rules, formulas and tables. Each one gets a sentence saying what it means and when to use it; a table or formula never stands alone.
  6. A worked example ("+++ steps:") where every step says why, not just what.
  7. A "> Common mistake:" for the misunderstanding people really have, and how to avoid it.
  8. Two or three Q: / A: checks that test understanding, not just memory, using the subject's own terms, with a new situation when one is needed (not the example you just taught with).
- Explain the reasoning behind each rule, so I could work it out instead of memorizing it. If you give a shortcut or mnemonic, say why it works.
- Write like a patient tutor talking to me: short sentences, "you", no unexplained jargon, no bare lists of facts. A short paragraph that explains beats a bullet that only states.
- Say how each new idea connects to ones already taught.
- If I give you course materials (slides, notes, a review sheet, an exam outline), cover everything in them that could be tested and follow what they say is on the exam, but still teach it this way. Don't make up exam details. The examples in them are there to teach an idea: you can use one to explain that idea, but its details (who was in it, what happened, its numbers) aren't facts to learn, so keep them out of the checklist, the key terms, the {{blanks}} and every question. The exception is when the specific case is itself what the course teaches (a historical event, a landmark study, a named case or text) or the materials say it will be tested.
- If the subject uses formulas, end the guide with a "## Formula sheet" section: every formula from the guide, grouped under ### headings by topic or unit, each written as $$…$$ with a line saying what every letter stands for. It's the sheet I pull up while doing problems, so keep it to formulas and their symbols, no explanations.
- Every check and practice quiz question (Q: / A:, quick checks, and any quiz at the end) tests the subject itself, the way the exam would. Never ask about the everyday comparisons or stories, and don't build a question or a choice around one. The same goes for examples from my course materials: test the idea behind the example with a new situation, never the example's own names, story or numbers. Only ask what an expert in the subject, who never saw my files, would answer without looking anything up and call worth knowing. No fun facts or trivia: who discovered or named something, when it was first done, where a name comes from, records, nicknames and figures nothing else depends on can appear as background, but never as a check, a {{blank}}, a key term or a question, unless knowing them is part of the subject (a constant you calculate with, the order of the main events in a history course, a named law or case the course teaches). Every question needs exactly one answer an expert would defend, so give it the details that settle it.
- A {{blank}} hides one key term, number or short fact worth remembering (never a phrase like "which element" or "it gets smaller"), and a sentence holds at most one. Each blank becomes its own flashcard and game question, shown with the rest of its sentence.
- In a practice quiz, make at least 80% of the questions multiple choice, calculations included (each wrong choice is the number a real mistake would give, and every choice of a number question is a plain number with the unit in the question, since the app sometimes asks those typed; for a very large or small number write the choice as $$1.51 \\times 10^{24}$$), and most of the rest true/false. Put a "Why not:" line under every wrong choice saying what mistake leads to it. A short-answer question (an "Answer:" line with no choices, which I type in) is only for an answer that is one exact number, at most 1 question in 20, and none in a quiz of fewer than 20. The app's games are played with multiple-choice and true/false questions.
- Add pictures wherever one would help me understand faster than words: structures and their parts, cycles and processes, graphs and curves, maps, timelines, layouts, how pieces fit together. Most units should have at least one. Use real images from the web, written as ![caption](link) on a line of its own, with a caption that says what to look at. Don't draw pictures yourself. Each link must go straight to the image file (ending in .png, .jpg, .jpeg, .gif, .svg or .webp), not to a web page about it. Prefer Wikimedia Commons (links that start with https://upload.wikimedia.org/), because those links last. Copy each link from the image's own page (on Commons, the "Original file" link), never build one from a file name, since a made-up link shows a broken picture; if you can't find a real image for something, leave the picture out. If you couldn't open an image itself to check it, say which ones after the code block.
- Get every fact right, because I learn from this guide. Before you finish, check every fact, number, worked example, check and quiz answer again (redo the calculations), and make sure each Why agrees with its answer. If my materials use a convention or definition that differs from the usual one in the field (a different standard value, a different method, a narrower meaning of a word), follow my materials and say so in the guide. But if something in my materials looks like a plain mistake (it breaks a rule the same materials give, or an expert would call it wrong), don't teach it or test it: teach the correct version, point out the problem in the guide with a > Common mistake: or > Exam tip: line, and tell me about it after the code block. If my materials leave something unclear, leave it out of checks and questions instead of guessing. Write chemical formulas and reactions as plain text with small subscript digits and an arrow (2 H₂ + O₂ → 2 H₂O), not inside $$. In a quiz, never name a choice by its letter in a Why or Why not line, since the app shuffles the choices.
- Be complete without padding: explain, don't repeat.`;
const GUIDE_CLAUDE = `Make a study guide I can import into my Focus Desk study app.

${GUIDE_TEACH}

Format: give me the whole guide as one .md file (or one code block) with nothing else in it, using exactly this format:

${GUIDE_FORMAT}

The guide should be on: `;
function guideReteach(g){
  const fm = ['---', `title: ${g.title}`]; if (g.cls) fm.push(`class: ${g.cls}`); if (g.exam) fm.push(`exam: ${g.exam}`); if (g.tags.length) fm.push(`tags: ${g.tags.join(', ')}`); fm.push('---', '');
  return `Rewrite this study guide from my Focus Desk study app so it actually teaches the topic. Right now it may read like notes for someone who already knows the subject.

Keep its front matter (the block between the --- lines) exactly as it is, so the app updates this guide instead of making a new one. Keep every topic, fact, number and example in it, its checklist, its exam information and its key terms, and keep its ## section names where they still fit. Rebuild everything else following these rules.

${GUIDE_TEACH}

Format: give me the whole rewritten guide as one .md file (or one code block) with nothing else in it, using exactly this format. Leave out practice quizzes: mine stay in the app.

${GUIDE_FORMAT}

Here is the guide:

${fm.join('\n')}${g.body.replace(/\s+$/, '')}
`;
}
const gCopy = (text, msg) => { try { navigator.clipboard.writeText(text).then(() => toast(msg), () => toast("Couldn't copy here.")); } catch(err){ toast("Couldn't copy here."); } };

function openImport(){
  gImportFound = [];
  $('#gImpBody').innerHTML = `<h3 id="gImpTitle">Import study guides</h3>
    <p class="hint">Markdown (.md), plain text (.txt) or JSON (.json). One file can hold several guides: start each with its own front matter block.</p>
    <div class="g-imp-row"><label class="small-btn accent g-file">Choose files<input type="file" id="gImpFile" accept=".md,.markdown,.txt,.json,text/markdown,text/plain,application/json" multiple hidden></label><span class="hint">or paste below</span></div>
    <textarea id="gImpText" placeholder="---\ntitle: Unit 3 review\nclass: Class name\nexam: 2026-11-20\ntags: unit 3\n---\n## Topic one\n- [ ] Something to know\nQ: A question about topic one\nA: Its answer"></textarea>
    <label class="g-imp-chk"><input type="checkbox" id="gImpReplace" checked> Update guides with the same title and class instead of adding copies</label>
    <div id="gImpFound" class="g-imp-found"></div>
    <div class="g-imp-btns"><button class="small-btn" data-gi="cancel">Cancel</button><button class="small-btn accent" data-gi="go" disabled>Import</button></div>
    <details class="g-help" open><summary>Instructions for AI</summary><p>Copy this, add your topic (and attach your slides or notes if you have them), send it to your AI, then import the file it gives you. It asks for a guide that teaches the topic from the beginning, not just notes.</p>
      <button class="small-btn" data-gi="copy">Copy instructions</button></details>
    <details class="g-help"><summary>The format, for writing guides elsewhere</summary><pre>${esc(GUIDE_FORMAT)}</pre></details>`;
  $('#gImpModal').hidden = false;
  const show = () => {
    const n = gImportFound.length, btn = $('#gImpModal [data-gi="go"]');
    $('#gImpFound').innerHTML = n ? `<b>${n} guide${n === 1 ? '' : 's'} found</b><ul>${gImportFound.map(g => { const p = guideProgress(g), ex = GUIDES.some(x => x.title.toLowerCase() === g.title.toLowerCase() && (x.cls || '').toLowerCase() === (g.cls || '').toLowerCase());
      return `<li><b>${esc(g.title)}</b>${g.cls ? ` · ${esc(g.cls)}` : ''}${g.exam ? ` · exam ${esc(g.exam)}` : ''}<small>${[p.total ? `${p.total} checklist items` : '', p.qa ? `${p.qa} questions` : '', (g.quizzes || []).length ? `${g.quizzes.length} practice quiz${g.quizzes.length === 1 ? '' : 'zes'} (${g.quizzes.reduce((t, q) => t + q.questions.length, 0)} questions)` : '', ex ? 'already exists' : 'new'].filter(Boolean).join(' · ')}</small></li>`; }).join('')}</ul>${typeof qzCheckHtml === 'function' ? qzCheckHtml(gImportFound.flatMap(g => g.quizzes || [])) : ''}` : '';
    btn.disabled = !n; btn.textContent = n ? `Import ${n} guide${n === 1 ? '' : 's'}` : 'Import';
  };
  $('#gImpText').oninput = () => { gImportFound = $('#gImpText').value.trim() ? parseGuides($('#gImpText').value) : []; show(); };
  $('#gImpFile').onchange = e => {
    const files = [...e.target.files]; if (!files.length) return;
    Promise.all(files.map(f => f.text().then(t => parseGuides(t, f.name)))).then(lists => { gImportFound = lists.flat(); $('#gImpText').value = ''; show(); if (!gImportFound.length) toast("Couldn't find a guide in that file."); });
  };
  setTimeout(() => $('#gImpText').focus(), 30);
}
$('#gImpModal').addEventListener('click', e => {
  if (e.target === $('#gImpModal') || e.target.closest('.x') || e.target.closest('[data-gi="cancel"]')){ $('#gImpModal').hidden = true; return; }
  if (e.target.closest('[data-gi="copy"]')){ gCopy(GUIDE_CLAUDE, 'Instructions copied. Add your topic and send it to your AI.'); return; }
  if (e.target.closest('[data-gi="go"]')){
    const {added, replaced} = importGuides(gImportFound, $('#gImpReplace').checked);
    $('#gImpModal').hidden = true; gView = gImportFound.length === 1 ? (guideById(gImportFound[0].id) ? gImportFound[0].id : (GUIDES.find(x => x.title === gImportFound[0].title) || {}).id) : null;
    renderGuides(); renderGuideSlot();
    toast([added ? `Imported ${added} guide${added === 1 ? '' : 's'}` : '', replaced ? `updated ${replaced}` : ''].filter(Boolean).join(', ') + '.');
  }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') $('#gImpModal').hidden = true; });

/* ---- events on the page ---- */
$('#page-guides').addEventListener('toggle', e => { if (e.target.classList && e.target.classList.contains('g-archived')) GF.archOpen = e.target.open; }, true);
$('#page-guides').addEventListener('click', e => {
  const ar = e.target.closest('[data-garch]'); if (ar){ const g = guideById(ar.dataset.garch); if (g) setArchived(g, !g.archived); return; }
  const open = e.target.closest('[data-gopen]'); if (open){ gView = open.dataset.gopen; renderGuides(); window.scrollTo(0, 0); return; }
  const th = e.target.closest('[data-gh]'); if (th){ e.preventDefault(); const t = $('#guidesBody').querySelector('#' + CSS.escape(th.dataset.gh)); t && t.scrollIntoView({behavior: motion() === 'off' ? 'auto' : 'smooth', block: 'start'}); return; }
  const tool = e.target.closest('[data-gt]'); if (tool){ geWrap(tool.dataset.gt); return; }
  const b = e.target.closest('[data-ga]'); if (!b) return;
  const a = b.dataset.ga, g = gView && guideById(gView);
  if (a === 'new'){ gEdit = makeGuide({title: '', body: ''}); gEdit.title = ''; renderGuides(); }
  else if (a === 'import') openImport();
  else if (a === 'sample'){ const sg = parseGuides(SAMPLE_GUIDE); importGuides(sg, true); const made = GUIDES.find(x => x.title === sg[0].title && x.cls === sg[0].cls); if (made){ gView = made.id; setGuideTab(made.id, 'guide'); } renderGuides(); window.scrollTo(0, 0); }
  else if (a === 'back'){ gView = null; renderGuides(); }
  else if (a === 'edit' && g){ gEdit = {...g, tags: [...g.tags]}; renderGuides(); }
  else if (a === 'cancel'){ gEdit = null; renderGuides(); }
  else if (a === 'save') gEditorSave();
  else if (a === 'study' && g) studyGuide(g);
  else if (a === 'fc' && g) fcOpen(g);
  else if (a === 'reteach' && g) gCopy(guideReteach(g), 'Copied. Send it to your AI, then Import the file it gives you (your quizzes stay).');
  else if (a === 'export' && g){
    const md = guideToMd(g);
    if (window.top !== window){ try { navigator.clipboard.writeText(md).then(() => toast('Guide copied as Markdown.'), () => toast("Couldn't copy here.")); } catch(err){} }
    else { downloadText(`${slug(g.title)}.md`, md); toast(`Saved ${slug(g.title)}.md`); }
  }
  else if (a === 'del' && g){
    if (!b.dataset.sure){ b.dataset.sure = 1; b.textContent = 'Click again to delete'; b.classList.add('danger'); setTimeout(() => { if (b.isConnected){ delete b.dataset.sure; b.textContent = 'Delete'; b.classList.remove('danger'); } }, 3500); return; }
    GUIDES = GUIDES.filter(x => x.id !== g.id); if (P.focusGuide === g.id){ P.focusGuide = null; saveP(); }
    saveGuides(); gView = null; renderGuides(); renderGuideSlot(); toast('Guide deleted.');
  }
  else if ((a === 'qa-open' || a === 'qa-close')) document.querySelectorAll('#page-guides details.qa').forEach(d => d.open = a === 'qa-open');
  else if (a === 'top'){ window.scrollTo({top: 0, behavior: motion() === 'off' ? 'auto' : 'smooth'}); const t = document.querySelector('#guidesBody .g-toc'); t && t.scrollTo({top: 0, behavior: motion() === 'off' ? 'auto' : 'smooth'}); }
  else if (a === 'uncheck' && g){ g.body = g.body.replace(/^(\s*([-*+]|\d+[.)])\s+)\[(x|X)\]/gm, '$1[ ]'); g.updated = Date.now(); saveGuides(); renderGuides(); }
});
$('#page-guides').addEventListener('input', e => {
  if (e.target.id === 'geBody'){ clearTimeout(geUpdatePreview.t); geUpdatePreview.t = setTimeout(geUpdatePreview, 150); }
  if (e.target.id === 'gSearch'){ GF.q = e.target.value; const pos = e.target.selectionStart; renderGuides(); const s = $('#gSearch'); s.focus(); s.setSelectionRange(pos, pos); }
});
$('#page-guides').addEventListener('change', e => {
  if (e.target.id === 'gClass'){ GF.cls = e.target.value; renderGuides(); }
  if (e.target.id === 'geIns' && e.target.value){ const v = e.target.value; e.target.value = ''; geWrap(v); }
  const c = e.target.closest('[data-gl]'); if (c){ const g = guideById(c.closest('[data-gid]').dataset.gid); if (g){ toggleCheck(g, +c.dataset.gl, c.checked); renderGuides(); } }
});
$('#page-guides').addEventListener('keydown', e => { if (e.target.id === 'geBody' && (e.ctrlKey || e.metaKey) && e.key === 's'){ e.preventDefault(); gEditorSave(); } });

/* ---- the guide you're studying, on the Focus page ---- */
function renderGuideSlot(){
  const el = $('#guideSlot'); if (!el) return;
  const g = P.focusGuide && guideById(P.focusGuide);
  if (!g){ el.innerHTML = ''; return; }
  const p = guideProgress(g), r = mdRender(g.body);
  // this is a second copy of the guide (the guide page has the first), so its heading and flashcard ids get a prefix: the same id twice
  // made the guide page's Contents list find this copy's headings instead of its own
  el.innerHTML = `<div class="card g-slot"><div class="g-slot-head"><span class="h first">Study guide</span><button class="link-btn" data-gs="open">Open</button><button class="x" data-gs="close" aria-label="Close the guide">×</button></div>
    <b class="g-slot-title">${esc(g.title)}</b>${p.total ? `<span class="g-prog"><span class="bar2"><i style="width:${p.done / p.total * 100}%"></i></span><small>${p.done}/${p.total}</small></span>` : ''}
    <div class="g-md g-slot-md" data-gid="${g.id}">${r.html.replace(/\bid="(gh|fc)(\d+)"/g, 'id="slot-$1$2"')}</div></div>`;
}
$('#guideSlot').addEventListener('click', e => {
  const b = e.target.closest('[data-gs]'); if (!b) return;
  if (b.dataset.gs === 'close'){ P.focusGuide = null; saveP(); renderGuideSlot(); }
  else { gView = P.focusGuide; gEdit = null; showPage('guides'); }
});
$('#guideSlot').addEventListener('change', e => {
  const c = e.target.closest('[data-gl]'); if (!c) return;
  const g = guideById(c.closest('[data-gid]').dataset.gid); if (g){ toggleCheck(g, +c.dataset.gl, c.checked); renderGuideSlot(); }
});
loadGuides();

/* showcase picking on the Achievements page */
$('#pane-awards').addEventListener('click', e => {
  const s = e.target.closest('[data-star]'); if (!s) return;
  const id = s.dataset.star; let sc = (R.showcase || myFeatured()).filter(x => ACH.u[x]);
  if (sc.includes(id)) sc = sc.filter(x => x !== id); else { if (sc.length >= 3) sc.shift(); sc.push(id); }
  R.showcase = sc; saveRanked(); renderAwards();
});
$('#pane-awards').addEventListener('click', e => { if (e.target.closest('[data-act="sc-auto"]')){ R.showcase = null; saveRanked(); renderAwards(); } });
function onPageShown(name){
  if (name === 'guides') renderGuides();
  if (name === 'profile'){ if (profWho == null){ showPage('ranked'); return; } renderProfilePage(); }
  if (name === 'leaders'){ renderLeaders(); if (!lbPts) ensureBotPoints(() => { if (!$('#page-leaders').hidden) renderLeaders(); }); }
  if (name === 'ranked'){ renderRanked(); if (!rarReady()) computeRarity(() => { if (!$('#page-ranked').hidden) renderRanked(); }); }
  if (name === 'awards'){ if (rarReady()) renderAwards(); else computeRarity(() => { if (!$('#page-awards').hidden) renderAwards(); }); }
}

let lbPts = null;
loadRanked();
setInterval(() => {
  if (document.hidden) return;
  dailySim().then(ch => {
    if (!ch) return;
    if (!$('#page-ranked').hidden) renderRanked();
    if (!$('#page-leaders').hidden) renderLeaders();
    renderRankChip();
  });
}, 60000);

