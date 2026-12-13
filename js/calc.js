/* ---- Calculator: a floating one you can open from anywhere (top bar button or Alt+C) and drag around. You type the
   whole expression and see the answer as you go; it keeps a short history. No eval: expressions go through a small parser. ---- */

// numbers, + − × ÷ ^, ( ) (missing ")" at the end are filled in, like a TI-84), % (divides by 100), ! factorial,
// sin cos tan and their inverses, ln log √ ∛ abs, π e Ans; "2(3)", "3√4" and "2π" multiply
const CALC_FN = {sin: 1, cos: 1, tan: 1, asin: 1, acos: 1, atan: 1, ln: 1, log: 1, sqrt: 1, cbrt: 1, abs: 1};
function calcEval(src, ans, deg){
  if (/⟦⁄|⁄⟧/.test(String(src))) throw new Error('Finish the fraction');
  const s = String(src).replace(/⟦/g, '((').replace(/⁄/g, ')/(').replace(/⟧/g, '))').replace(/[×✕·]/g, '*').replace(/÷/g, '/').replace(/[−–]/g, '-').replace(/(\d),(?=\d{3}\b)/g, '$1')
    .replace(/(sin|cos|tan)⁻¹/g, 'a$1').replace(/arc(sin|cos|tan)/gi, 'a$1').replace(/√/g, 'sqrt').replace(/∛/g, 'cbrt').replace(/²/g, '^2').replace(/³/g, '^3').replace(/\s+/g, '');
  let i = 0;
  const peek = () => s[i], eat = c => s[i] === c ? (i++, true) : false, err = m => { throw new Error(m); };
  const rad = x => deg ? x * Math.PI / 180 : x, unrad = x => deg ? x * 180 / Math.PI : x;
  function expr(){ let v = term(); for (;;){ if (eat('+')) v += term(); else if (eat('-')) v -= term(); else return v; } }
  function term(){ let v = unary(); for (;;){
    if (eat('*')) v *= unary(); else if (eat('/')){ const d = unary(); if (d === 0) err('Can’t divide by zero'); v /= d; }
    else if (/[\d.(a-zA-Zπ]/.test(peek() || '')) v *= power();
    else return v; } }
  function unary(){ if (eat('-')) return -unary(); if (eat('+')) return unary(); return power(); }
  function power(){ const b = post(); if (eat('^')){ const e = unary(); const v = Math.pow(b, e); if (isNaN(v)) err('Not a real number'); return v; } return b; }
  function post(){ let v = atom(); for (;;){ if (eat('%')) v /= 100; else if (eat('!')) v = fact(v); else return v; } }
  function fact(n){ if (n < 0 || n !== Math.floor(n)) err('! needs a whole number'); if (n > 170) err('Too big'); let r = 1; for (let k = 2; k <= n; k++) r *= k; return r; }
  function arg(){ return peek() === '(' ? atom() : post(); }
  function call(f){ const x = arg(); let v;
    switch (f){ case 'sin': v = Math.sin(rad(x)); break; case 'cos': v = Math.cos(rad(x)); break; case 'tan': if (Math.abs(Math.cos(rad(x))) < 1e-12) err('tan is undefined there'); v = Math.tan(rad(x)); break;
      case 'asin': if (Math.abs(x) > 1) err('sin⁻¹ needs −1 to 1'); v = unrad(Math.asin(x)); break; case 'acos': if (Math.abs(x) > 1) err('cos⁻¹ needs −1 to 1'); v = unrad(Math.acos(x)); break; case 'atan': v = unrad(Math.atan(x)); break;
      case 'ln': if (x <= 0) err('ln needs a positive number'); v = Math.log(x); break; case 'log': if (x <= 0) err('log needs a positive number'); v = Math.log10(x); break;
      case 'sqrt': if (x < 0) err('√ of a negative number'); v = Math.sqrt(x); break; case 'cbrt': v = Math.cbrt(x); break; case 'abs': v = Math.abs(x); break; }
    return Math.abs(v) < 1e-13 ? 0 : v; }
  function atom(){
    if (eat('(')){ const v = expr(); if (!eat(')') && i < s.length) err('Missing )'); return v; }
    const m = s.slice(i).match(/^(\d+\.?\d*|\.\d+)(E[+-]?\d+|e[+-]?\d+(?![a-z]))?/); if (m){ i += m[0].length; return parseFloat(m[0]); }
    const w = s.slice(i).match(/^(asin|acos|atan|sin|cos|tan|ln|log|sqrt|cbrt|abs|ans|pi|π|e)/i);
    if (w){ i += w[0].length; const k = w[0].toLowerCase();
      if (CALC_FN[k]) return call(k);
      if (k === 'ans'){ if (ans == null) err('No answer yet'); return ans; }
      return k === 'e' ? Math.E : Math.PI; }
    err(i >= s.length ? 'Finish the expression' : `Can’t read “${s[i]}”`);
  }
  if (!s) return null;
  const v = expr(); if (i < s.length) err(s[i] === ')' ? 'Extra )' : `Can’t read “${s[i]}”`);
  if (!isFinite(v)) err('Too big'); return v;
}
const calcFmt = v => { if (v == null) return ''; const r = Math.round(v * 1e10) / 1e10;
  return Math.abs(r) >= 1e15 || (r !== 0 && Math.abs(r) < 1e-9) ? r.toExponential(6) : r.toLocaleString(undefined, {maximumFractionDigits: 10}); };
const calcRaw = v => String(Math.round(v * 1e10) / 1e10);

/* ---- showing an expression like Desmos: powers raised, roots with a bar, × ÷ − symbols. Every character keeps a
   span with its position (data-i), so the cursor can be drawn in the formatted line and clicks can move it. ---- */
const CALC_SHOW = {'*': '×', '/': '÷', '-': '−'};
function calcPretty(s, live){
  const sp = (i, cls) => `<span class="c${cls ? ' ' + cls : ''}"${live ? ` data-i="${i}"` : ''}>${cls && cls.includes('hide') ? '' : esc(CALC_SHOW[s[i]] || s[i])}</span>`;
  const match = j => { let d = 0; for (let k = j; k < s.length; k++){ if (s[k] === '(') d++; else if (s[k] === ')' && --d === 0) return k; } return -1; };
  // the exponent after a ^ at j: a (group), or a number / π / e / Ans with an optional minus, plus any ^ that follows it
  function exp(j){
    let html = '', e = j, closed = false;
    if (s[j] === '('){ const k = match(j); closed = k >= 0; const end = k < 0 ? s.length : k;
      html = sp(j, 'hide') + (live && end === j + 1 ? `<span class="c ph" data-i="${j + 1}"></span>` : range(j + 1, end)) + (k >= 0 ? sp(k, 'hide') : ''); e = k < 0 ? s.length : k + 1; }
    else { const m = s.slice(j).match(/^[−\-]?(\d+\.?\d*|\.\d+|π|e(?![a-z])|Ans)?/); e = j + (m ? m[0].length : 0); html = range(j, e); }
    if (e === j) html = live ? `<span class="c ph" data-i="${j}"></span>` : '';
    if (s[e] === '^'){ const r = exp(e + 1); html += sp(e, 'hide') + `<sup>${r.html}</sup>`; e = r.e; }
    // typing at the very end of an exponent keeps the cursor up in it
    else if (live && !closed && e === s.length && e > j && !html.includes(`data-i="${e}"`)) html += `<span class="c end" data-i="${e}"></span>`;
    return {html, e};
  }
  function range(a, b){
    let out = '';
    for (let i = a; i < b;){
      const c = s[i];
      if (c === '^'){ const r = exp(i + 1); out += sp(i, 'hide') + `<sup>${r.html}</sup>`; if (r.e >= b) return out; i = r.e; continue; }
      // a fraction ⟦num⁄den⟧: the numerator over a bar over the denominator, each with its own cursor spots
      if (c === '⟦'){ let d = 0, sl = -1, k = -1; for (let j = i; j < s.length; j++){ if (s[j] === '⟦') d++; else if (s[j] === '⟧' && --d === 0){ k = j; break; } else if (s[j] === '⁄' && d === 1 && sl < 0) sl = j; }
        if (sl < 0) sl = s.length; const end = k < 0 ? s.length : k;
        const num = range(i + 1, Math.min(sl, b)), den = sl < s.length ? range(sl + 1, Math.min(end, b)) : '';
        out += `<span class="frac">${sp(i, 'hide')}<span class="fr-n">${live && sl === i + 1 ? `<span class="c ph" data-i="${i + 1}"></span>` : num}${sl < s.length ? sp(sl, 'hide') : ''}</span><span class="fr-d">${live && end === sl + 1 ? `<span class="c ph" data-i="${sl + 1}"></span>` : den}${k >= 0 ? sp(k, 'hide') : ''}</span></span>`;
        i = k < 0 || k >= b ? b : k + 1; continue; }
      if ((c === '√' || c === '∛') && s[i + 1] === '('){ const k = match(i + 1), end = k < 0 ? s.length : k;
        out += `<span class="rad">${sp(i, 'rs')}<span class="rad-b">${sp(i + 1, 'hide')}${range(i + 2, Math.min(end, b))}${k >= 0 && k < b ? sp(k, 'hide') : ''}${live && end === i + 2 ? `<span class="c ph" data-i="${i + 2}"></span>` : live && k < 0 ? `<span class="c end" data-i="${s.length}"></span>` : ''}</span></span>`;
        i = k < 0 || k >= b ? b : k + 1; continue; }
      out += sp(i, /[+\-*/×÷−]/.test(c) ? 'op' : ''); i++;
    }
    return out;
  }
  let html = range(0, s.length);
  if (live && !html.includes(`data-i="${s.length}"`)) html += `<span class="c end" data-i="${s.length}"></span>`;
  return html;
}

const CALC = (() => { let s = {}; try { s = store.get('fb.calc', {}) || {}; } catch(e){} return {open: !!s.open, x: s.x, y: s.y, hist: Array.isArray(s.hist) ? s.hist.slice(0, 30) : [], ans: s.ans == null ? null : s.ans, expr: s.expr || '', deg: !!s.deg, pad: s.pad === 'fn' ? 'fn' : 'main', w: +s.w || null, sh: +s.sh || null, nokeys: !!s.nokeys}; })();
const calcSave = () => { try { store.set('fb.calc', {open: CALC.open, x: CALC.x, y: CALC.y, hist: CALC.hist, ans: CALC.ans, expr: CALC.expr, deg: CALC.deg, pad: CALC.pad, w: CALC.w, sh: CALC.sh, nokeys: CALC.nokeys}); } catch(e){} };

const CALC_PADS = {
  main: [['(', '('], [')', ')'], ['<span class="frk"><i>a</i><i>b</i></span>', 'frac', 'op'], ['⌫', 'back', 'fn'], ['C', 'clear', 'fn'],
    ['x²', '^2', 'op'], ['7', '7', 'n'], ['8', '8', 'n'], ['9', '9', 'n'], ['÷', '÷', 'op'],
    ['xʸ', '^(', 'op'], ['4', '4', 'n'], ['5', '5', 'n'], ['6', '6', 'n'], ['×', '×', 'op'],
    ['√', '√(', 'op'], ['1', '1', 'n'], ['2', '2', 'n'], ['3', '3', 'n'], ['−', '−', 'op'],
    ['π', 'π', 'op'], ['0', '0', 'n'], ['.', '.', 'n'], ['Ans', 'Ans', 'fn'], ['+', '+', 'op']],
  fn: [['sin', 'sin('], ['cos', 'cos('], ['tan', 'tan('], ['ln', 'ln('], ['log', 'log('],
    ['sin⁻¹', 'sin⁻¹('], ['cos⁻¹', 'cos⁻¹('], ['tan⁻¹', 'tan⁻¹('], ['eˣ', 'e^('], ['10ˣ', '10^('],
    ['|x|', 'abs('], ['n!', '!'], ['∛', '∛('], ['¹⁄ₓ', '^(−1)'], ['e', 'e'],
    ['(', '('], [')', ')'], ['EE', 'E'], ['x²', '^2', 'op'], ['xʸ', '^(', 'op'],
    ['◀', 'left', 'fn'], ['▶', 'right', 'fn'], ['Ans', 'Ans', 'fn'], ['⌫', 'back', 'fn'], ['C', 'clear', 'fn']]};
const calcPadHtml = p => CALC_PADS[p].map(([l, v, k]) => `<button class="calc-k${k ? ' ' + k : ''}" data-ck="${esc(v)}" tabindex="-1" aria-label="${v === 'frac' ? 'Fraction' : esc(l)}">${l}</button>`).join('');
const calcEl = (() => {
  const d = document.createElement('div'); d.id = 'calc'; d.className = 'calc'; d.hidden = true; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Calculator');
  d.innerHTML = `<div class="calc-head" id="calcHead"><b>Calculator</b><span class="g-bar-sp"></span><button class="calc-mode" data-calc="deg" title="Angles in degrees or radians"></button><button class="calc-kb" data-calc="keys" title="Hide the buttons" aria-pressed="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/></svg></button><button class="calc-x" data-calc="close" aria-label="Close calculator">×</button></div>
    <div class="calc-screen" id="calcScreen"><div class="calc-hist" id="calcHist"></div>
      <div class="calc-line"><div class="calc-disp" id="calcDisp" aria-hidden="true"></div><input id="calcIn" type="text" autocomplete="off" spellcheck="false" aria-label="Expression"><button class="calc-out" id="calcOut" title="Click to copy" aria-live="polite"></button></div></div>
    <div class="calc-tabs" role="tablist"><button role="tab" data-calc="pad" data-p="main">123</button><button role="tab" data-calc="pad" data-p="fn">f(x)</button><button class="link-btn calc-hclear" data-calc="hclear">Clear history</button></div>
    <div class="calc-keys" id="calcKeys"></div>
    <button class="calc-enter" data-ck="eq">Enter</button>
    <span class="calc-size" id="calcSize" title="Drag to resize" aria-hidden="true"></span>`;
  document.body.appendChild(d); return d;
})();
const calcIn = $('#calcIn');
function calcShow(){
  const out = $('#calcOut'); let v = null, e = null;
  try { v = calcEval(calcIn.value, CALC.ans, CALC.deg); } catch(x){ e = x.message; }
  const plain = v != null && calcRaw(v) === calcIn.value.replace(/,/g, '').trim();
  out.textContent = e ? (calcIn.value.trim() ? e : '') : v == null ? '' : (plain ? '' : '= ') + calcFmt(v);
  out.classList.toggle('err', !!e && !/^Finish/.test(e)); out.disabled = v == null;
  CALC.expr = calcIn.value;
  calcDraw();
  // a fraction makes the line taller: keep the line you're typing and its answer in view
  const sc = $('#calcScreen'); if (sc) sc.scrollTop = sc.scrollHeight;
}
// redraw the formatted line and put the cursor (or selection) in it
function calcDraw(){
  const d = $('#calcDisp'); if (!d) return;
  const v = calcIn.value, a = calcIn.selectionStart ?? v.length, b = calcIn.selectionEnd ?? a;
  d.innerHTML = v ? calcPretty(v, true) : '<span class="calc-ph">Type or tap</span><span class="c end" data-i="0"></span>';
  d.classList.toggle('focus', document.activeElement === calcIn);
  d.querySelectorAll('[data-i]').forEach(x => { const i = +x.dataset.i; if (a !== b && i >= a && i < b) x.classList.add('sel'); });
  const cur = d.querySelector(`[data-i="${a === b ? a : b}"]`); if (cur){ cur.classList.add('cur'); const r = cur.offsetLeft; if (r < d.scrollLeft + 10 || r > d.scrollLeft + d.clientWidth - 10) d.scrollLeft = r - d.clientWidth / 2; }
}
function calcHistRender(){
  $('#calcHist').innerHTML = CALC.hist.slice().reverse().map((h, r) => { const k = CALC.hist.length - 1 - r;
    return `<div class="calc-h"><button class="calc-he" data-ch="${k}" data-use="e" title="Use this expression">${calcPretty(h.e, false)}</button><button class="calc-hv" data-ch="${k}" data-use="v" title="Use this answer">${esc(calcFmt(h.v))}</button></div>`; }).join('');
  const sc = $('#calcScreen'); sc.scrollTop = sc.scrollHeight;
  calcEl.querySelector('.calc-hclear').hidden = !CALC.hist.length;
}
function calcPadRender(){
  $('#calcKeys').innerHTML = calcPadHtml(CALC.pad); $('#calcKeys').className = `calc-keys pad-${CALC.pad}`;
  calcEl.querySelectorAll('[data-calc="pad"]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.p === CALC.pad)));
  calcEl.querySelector('[data-calc="deg"]').textContent = CALC.deg ? 'DEG' : 'RAD';
}
function calcInsert(t){
  let a = calcIn.selectionStart ?? calcIn.value.length, b = calcIn.selectionEnd ?? a;
  // right after Enter, an operator carries on from the answer (like Ans+ on a TI-84) and anything else starts a new line
  if (CALC.fresh){ calcIn.value = /^([+−×÷%!]|\^)/.test(t) ? 'Ans' : ''; a = b = calcIn.value.length; CALC.fresh = false; }
  a = Math.min(a, calcIn.value.length); b = Math.min(b, calcIn.value.length);
  calcIn.value = calcIn.value.slice(0, a) + t + calcIn.value.slice(b); const p = a + t.length; calcIn.setSelectionRange(p, p); calcShow();
}
// "/" makes a fraction, like Desmos: whatever's just before the cursor (a number, a bracket, a function, a power,
// another fraction, or the selection) becomes the numerator and the cursor drops to the denominator
function calcNumStart(v, a){
  let i = a;
  for (;;){
    if (v[i - 1] === ')'){ let d = 0, j = i - 1; for (; j >= 0; j--){ if (v[j] === ')') d++; else if (v[j] === '(' && --d === 0) break; } if (j < 0) return i; i = j;
      const f = v.slice(0, i).match(/(sin⁻¹|cos⁻¹|tan⁻¹|sin|cos|tan|log|abs|ln|√|∛)$/); if (f) i -= f[0].length; }
    else if (v[i - 1] === '⟧'){ let d = 0, j = i - 1; for (; j >= 0; j--){ if (v[j] === '⟧') d++; else if (v[j] === '⟦' && --d === 0) break; } if (j < 0) return i; i = j; }
    else { const m = v.slice(0, i).match(/(?:Ans|\d+\.?\d*|\.\d+|π|e(?![a-z]))[!%²³]*$/); if (!m) return i; i -= m[0].length; }
    // a power: take its base too (2^(3) or x²)
    if (v[i - 1] === '^'){ i--; continue; }
    return i;
  }
}
function calcFrac(){
  let v = calcIn.value, a = calcIn.selectionStart ?? v.length, b = calcIn.selectionEnd ?? a;
  if (CALC.fresh){ v = 'Ans'; a = b = 3; CALC.fresh = false; }
  const st = a !== b ? Math.min(a, b) : calcNumStart(v, a), en = Math.max(a, b);
  calcIn.value = v.slice(0, st) + '⟦' + v.slice(st, en) + '⁄⟧' + v.slice(en);
  const p = en > st ? en + 2 : st + 1; calcIn.setSelectionRange(p, p); calcShow();
}
// backspace next to a fraction's edges: at the start of the numerator or denominator it takes the fraction apart
// (keeping what's in it); just after a fraction it steps into the denominator
function calcBackFrac(){
  const v = calcIn.value, a = calcIn.selectionStart, b = calcIn.selectionEnd; if (a !== b || !a) return false; const c = v[a - 1];
  if (c === '⟧'){ calcIn.setSelectionRange(a - 1, a - 1); calcDraw(); return true; }
  if (c !== '⁄' && c !== '⟦') return false;
  let o = c === '⟦' ? a - 1 : -1; if (o < 0){ let d = 0; for (let j = a - 2; j >= 0; j--){ if (v[j] === '⟧') d++; else if (v[j] === '⟦'){ if (d === 0){ o = j; break; } d--; } } } if (o < 0) return false;
  let d = 0, sl = -1, k = -1; for (let j = o; j < v.length; j++){ if (v[j] === '⟦') d++; else if (v[j] === '⟧' && --d === 0){ k = j; break; } else if (v[j] === '⁄' && d === 1 && sl < 0) sl = j; }
  if (sl < 0 || k < 0) return false;
  calcIn.value = v.slice(0, o) + v.slice(o + 1, sl) + v.slice(sl + 1, k) + v.slice(k + 1);
  const p = c === '⟦' ? o : sl - 1; calcIn.setSelectionRange(p, p); calcShow(); return true;
}
function calcOpen(){ let d = 0; for (const c of calcIn.value){ if (c === '(') d++; else if (c === ')') d = Math.max(0, d - 1); } return d; }
function calcRight(){
  const a = calcIn.selectionStart, b = calcIn.selectionEnd, n = calcIn.value.length;
  if (a === b && a === n && calcOpen()){ calcIn.value += ')'; calcIn.setSelectionRange(n + 1, n + 1); calcShow(); return true; }
  return false;
}
function calcEnter(){
  let v; try { v = calcEval(calcIn.value, CALC.ans, CALC.deg); } catch(x){ calcShow(); calcIn.classList.add('shake'); setTimeout(() => calcIn.classList.remove('shake'), 350); return; }
  if (v == null) return;
  const e = calcIn.value.trim();
  CALC.hist.unshift({e, v}); CALC.hist = CALC.hist.slice(0, 30);
  CALC.ans = v; calcIn.value = ''; CALC.fresh = true; calcShow(); calcHistRender(); calcSave();
}
// size: the width scales the keys and text; dragging down makes the history taller. The keys always fit.
const CALC_W = [280, 620];
function calcSize(){
  const phone = matchMedia('(max-width:640px)').matches, sc = $('#calcScreen');
  calcEl.classList.toggle('nokeys', CALC.nokeys);
  const kb = calcEl.querySelector('[data-calc="keys"]'); kb.setAttribute('aria-pressed', String(!CALC.nokeys)); kb.title = CALC.nokeys ? 'Show the buttons' : 'Hide the buttons';
  if (phone){ calcEl.style.width = ''; calcEl.style.removeProperty('--cz'); sc.style.height = sc.style.maxHeight = ''; return; }
  const w = Math.max(CALC_W[0], Math.min(CALC_W[1], CALC.w || 340, innerWidth - 16));
  calcEl.style.width = w + 'px'; calcEl.style.setProperty('--cz', (w / 340).toFixed(3));
  if (CALC.sh){ const rest = calcEl.offsetHeight - sc.offsetHeight; sc.style.maxHeight = 'none'; sc.style.height = Math.max(70, Math.min(CALC.sh, innerHeight - rest - 16)) + 'px'; }
  else { sc.style.height = sc.style.maxHeight = '';
    // never taller than the window
    const rest = calcEl.offsetHeight - sc.offsetHeight; if (calcEl.offsetHeight > innerHeight - 16) sc.style.maxHeight = Math.max(70, innerHeight - rest - 16) + 'px'; }
}
function calcPlace(){
  calcSize();
  const w = calcEl.offsetWidth, h = calcEl.offsetHeight;
  if (matchMedia('(max-width:640px)').matches){ calcEl.style.left = calcEl.style.top = ''; return; }
  let x = CALC.x == null ? innerWidth - w - 24 : CALC.x, y = CALC.y == null ? 84 : CALC.y;
  x = Math.max(8, Math.min(innerWidth - w - 8, x)); y = Math.max(8, Math.min(innerHeight - h - 8, y));   // fully on screen
  calcEl.style.left = x + 'px'; calcEl.style.top = y + 'px';
}
function calcToggle(on){
  CALC.open = on == null ? calcEl.hidden : on; calcEl.hidden = !CALC.open; calcSave();
  const b = $('#calcBtn'); if (b){ b.setAttribute('aria-expanded', String(CALC.open)); b.classList.toggle('on', CALC.open); }
  if (CALC.open){ calcIn.value = CALC.expr; calcPadRender(); calcShow(); calcHistRender(); calcPlace(); setTimeout(() => { calcIn.focus(); calcIn.setSelectionRange(calcIn.value.length, calcIn.value.length); }, 20); }
}

// the button in the top bar
(() => {
  const today = document.querySelector('.strip .today'); if (!today) return;
  const b = document.createElement('button'); b.className = 'coin-chip calc-chip'; b.id = 'calcBtn'; b.title = 'Calculator (Alt+C)'; b.setAttribute('aria-label', 'Calculator'); b.setAttribute('aria-expanded', 'false');
  b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="2.5" width="14" height="19" rx="2.5"/><path d="M8.5 6.5h7M8.5 11h.01M12 11h.01M15.5 11h.01M8.5 14.5h.01M12 14.5h.01M15.5 14.5h.01M8.5 18h.01M12 18h.01M15.5 18h.01"/></svg>';
  today.insertBefore(b, today.firstChild);
  b.addEventListener('click', () => calcToggle());
})();
calcEl.addEventListener('click', e => {
  const k = e.target.closest('[data-ck]');
  if (k){ const v = k.dataset.ck, a = calcIn.selectionStart ?? calcIn.value.length, b = calcIn.selectionEnd ?? a;
    if (v === 'clear'){ calcIn.value = ''; CALC.fresh = false; calcShow(); }
    else if (v === 'frac') calcFrac();
    else if (v === 'back' && calcBackFrac()){ CALC.fresh = false; }
    else if (v === 'back'){ if (a !== b) calcIn.value = calcIn.value.slice(0, a) + calcIn.value.slice(b); else if (a > 0){ const cut = (calcIn.value.slice(0, a).match(/(sin⁻¹\(|cos⁻¹\(|tan⁻¹\(|sin\(|cos\(|tan\(|log\(|abs\(|ln\(|√\(|∛\(|Ans)$/) || [' '])[0].length;
      calcIn.value = calcIn.value.slice(0, a - cut) + calcIn.value.slice(a); calcIn.setSelectionRange(a - cut, a - cut); } CALC.fresh = false; calcShow(); }
    else if (v === 'right' && calcRight()){ CALC.fresh = false; }
    else if (v === 'left' || v === 'right'){ const p = Math.max(0, Math.min(calcIn.value.length, (v === 'left' ? Math.min(a, b) - (a === b) : Math.max(a, b) + (a === b)))); calcIn.setSelectionRange(p, p); CALC.fresh = false; }
    else if (v === 'eq') calcEnter();
    else calcInsert(v);
    if (!matchMedia('(pointer:coarse)').matches) calcIn.focus(); return; }
  const h = e.target.closest('[data-ch]'); if (h){ const x = CALC.hist[+h.dataset.ch]; if (x){ if (CALC.fresh) calcIn.value = ''; CALC.fresh = false; calcInsert(h.dataset.use === 'e' ? x.e : calcRaw(x.v)); calcIn.focus(); } return; }
  const c = e.target.closest('[data-calc]'); if (!c) return;
  if (c.dataset.calc === 'close') calcToggle(false);
  else if (c.dataset.calc === 'hclear'){ CALC.hist = []; calcHistRender(); calcSave(); calcIn.focus(); }
  else if (c.dataset.calc === 'pad'){ CALC.pad = c.dataset.p; calcPadRender(); calcSave(); }
  else if (c.dataset.calc === 'keys'){ CALC.nokeys = !CALC.nokeys; calcSize(); calcPlace(); calcSave(); calcIn.focus(); const sc = $('#calcScreen'); sc.scrollTop = sc.scrollHeight; }
  else if (c.dataset.calc === 'deg'){ CALC.deg = !CALC.deg; calcPadRender(); calcShow(); calcSave(); }
});
$('#calcOut').addEventListener('click', () => { let v; try { v = calcEval(calcIn.value, CALC.ans, CALC.deg); } catch(e){ return; } if (v == null) return;
  try { navigator.clipboard.writeText(calcRaw(v)).then(() => toast(`Copied ${calcFmt(v)}`), () => {}); } catch(e){} });
['keyup', 'select', 'focus', 'blur', 'click'].forEach(ev => calcIn.addEventListener(ev, () => setTimeout(calcDraw)));
document.addEventListener('selectionchange', () => { if (document.activeElement === calcIn) calcDraw(); });
// clicking the formatted line moves the cursor to the nearest character
$('#calcDisp').addEventListener('mousedown', e => {
  e.preventDefault(); const xs = [...$('#calcDisp').querySelectorAll('[data-i]')]; if (!xs.length){ calcIn.focus(); return; }
  let best = null, bd = 1e9;
  xs.forEach(x => { const r = x.getBoundingClientRect(); if (!r.height) return; [[r.left, +x.dataset.i], [r.right, +x.dataset.i + (x.classList.contains('end') || x.classList.contains('ph') ? 0 : 1)]].forEach(([px, i]) => {
    const dd = Math.abs(px - e.clientX) + Math.abs((r.top + r.bottom) / 2 - e.clientY) * .5; if (dd < bd){ bd = dd; best = i; } }); });
  calcIn.focus(); const p = Math.min(best ?? calcIn.value.length, calcIn.value.length); calcIn.setSelectionRange(p, p); CALC.fresh = false; calcDraw();
});
calcIn.addEventListener('input', () => { if (CALC.fresh){ CALC.fresh = false; const t = calcIn.value; if (/^[+\-*/^%]/.test(t)) calcIn.value = 'Ans' + t; } calcShow(); });
calcIn.addEventListener('keydown', e => {
  if (e.key === 'Enter' || (e.key === '=' && !e.shiftKey)){ e.preventDefault(); if (!calcIn.value.trim() && CALC.hist.length){ calcIn.value = CALC.hist[0].e; calcShow(); } else calcEnter(); }
  else if (e.key === 'ArrowUp' && !calcIn.value && CALC.hist.length){ e.preventDefault(); calcIn.value = CALC.hist[0].e; calcShow(); }
  else if (e.key === 'Escape'){ e.preventDefault(); if (calcIn.value) { calcIn.value = ''; calcShow(); } else calcToggle(false); }
  else if (e.key === '*'){ e.preventDefault(); calcInsert('×'); }
  else if (e.key === '^'){ e.preventDefault(); calcInsert('^('); }
  else if (e.key === 'ArrowRight' && !e.shiftKey && calcRight()) e.preventDefault();
  else if (e.key === '/'){ e.preventDefault(); calcFrac(); }
  else if (e.key === 'Backspace' && calcBackFrac()) e.preventDefault();
  else if (e.key === '-'){ e.preventDefault(); calcInsert('−'); }
  e.stopPropagation();   // typing here never triggers the app's shortcuts
});
document.addEventListener('keydown', e => { if (e.altKey && !e.ctrlKey && !e.metaKey && e.code === 'KeyC'){ e.preventDefault(); calcToggle(); } });
// dragging by the title bar
(() => {
  const head = $('#calcHead'); let d = null;
  head.addEventListener('pointerdown', e => { if (e.target.closest('button') || matchMedia('(max-width:640px)').matches) return; const r = calcEl.getBoundingClientRect(); d = {dx: e.clientX - r.left, dy: e.clientY - r.top}; head.setPointerCapture(e.pointerId); calcEl.classList.add('drag'); });
  head.addEventListener('pointermove', e => { if (!d) return; CALC.x = e.clientX - d.dx; CALC.y = e.clientY - d.dy; calcPlace(); });
  head.addEventListener('pointerup', () => { if (!d) return; d = null; calcEl.classList.remove('drag'); calcSave(); });
  addEventListener('resize', () => { if (CALC.open) calcPlace(); });
  const grip = $('#calcSize'); let z = null;
  grip.addEventListener('pointerdown', e => { e.preventDefault(); const r = calcEl.getBoundingClientRect(); z = {x: e.clientX, y: e.clientY, w: r.width, h: $('#calcScreen').offsetHeight}; grip.setPointerCapture(e.pointerId); calcEl.classList.add('drag'); });
  grip.addEventListener('pointermove', e => { if (!z) return; CALC.w = Math.round(z.w + e.clientX - z.x); CALC.sh = Math.round(z.h + e.clientY - z.y); calcSize(); const sc = $('#calcScreen'); sc.scrollTop = sc.scrollHeight; });
  grip.addEventListener('pointerup', () => { if (!z) return; z = null; calcEl.classList.remove('drag'); calcPlace(); calcSave(); });
  grip.addEventListener('dblclick', () => { CALC.w = CALC.sh = null; calcPlace(); calcSave(); });
})();
if (CALC.open) calcToggle(true);
