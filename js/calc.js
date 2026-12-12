/* ---- Calculator: a floating one you can open from anywhere (top bar button or Alt+C) and drag around. You type the
   whole expression and see the answer as you go; it keeps a short history. No eval: expressions go through a small parser. ---- */

// numbers, + − × ÷ ^, ( ) (missing ")" at the end are filled in, like a TI-84), % (divides by 100), ! factorial,
// sin cos tan and their inverses, ln log √ ∛ abs, π e Ans; "2(3)", "3√4" and "2π" multiply
const CALC_FN = {sin: 1, cos: 1, tan: 1, asin: 1, acos: 1, atan: 1, ln: 1, log: 1, sqrt: 1, cbrt: 1, abs: 1};
function calcEval(src, ans, deg){
  const s = String(src).replace(/[×✕·]/g, '*').replace(/÷/g, '/').replace(/[−–]/g, '-').replace(/(\d),(?=\d{3}\b)/g, '$1')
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

const CALC = (() => { let s = {}; try { s = store.get('fb.calc', {}) || {}; } catch(e){} return {open: !!s.open, x: s.x, y: s.y, hist: Array.isArray(s.hist) ? s.hist.slice(0, 30) : [], ans: s.ans == null ? null : s.ans, expr: s.expr || '', deg: !!s.deg, pad: s.pad === 'fn' ? 'fn' : 'main'}; })();
const calcSave = () => { try { store.set('fb.calc', {open: CALC.open, x: CALC.x, y: CALC.y, hist: CALC.hist, ans: CALC.ans, expr: CALC.expr, deg: CALC.deg, pad: CALC.pad}); } catch(e){} };

const CALC_PADS = {
  main: [['(', '('], [')', ')'], ['%', '%'], ['⌫', 'back', 'fn'], ['C', 'clear', 'fn'],
    ['x²', '^2', 'op'], ['7', '7', 'n'], ['8', '8', 'n'], ['9', '9', 'n'], ['÷', '÷', 'op'],
    ['xʸ', '^', 'op'], ['4', '4', 'n'], ['5', '5', 'n'], ['6', '6', 'n'], ['×', '×', 'op'],
    ['√', '√(', 'op'], ['1', '1', 'n'], ['2', '2', 'n'], ['3', '3', 'n'], ['−', '−', 'op'],
    ['π', 'π', 'op'], ['0', '0', 'n'], ['.', '.', 'n'], ['Ans', 'Ans', 'fn'], ['+', '+', 'op']],
  fn: [['sin', 'sin('], ['cos', 'cos('], ['tan', 'tan('], ['ln', 'ln('], ['log', 'log('],
    ['sin⁻¹', 'sin⁻¹('], ['cos⁻¹', 'cos⁻¹('], ['tan⁻¹', 'tan⁻¹('], ['eˣ', 'e^('], ['10ˣ', '10^('],
    ['|x|', 'abs('], ['n!', '!'], ['∛', '∛('], ['¹⁄ₓ', '^(−1)'], ['e', 'e'],
    ['(', '('], [')', ')'], ['EE', 'E'], ['x²', '^2', 'op'], ['xʸ', '^', 'op'],
    ['◀', 'left', 'fn'], ['▶', 'right', 'fn'], ['Ans', 'Ans', 'fn'], ['⌫', 'back', 'fn'], ['C', 'clear', 'fn']]};
const calcPadHtml = p => CALC_PADS[p].map(([l, v, k]) => `<button class="calc-k${k ? ' ' + k : ''}" data-ck="${esc(v)}" tabindex="-1" aria-label="${esc(l)}">${l}</button>`).join('');
const calcEl = (() => {
  const d = document.createElement('div'); d.id = 'calc'; d.className = 'calc'; d.hidden = true; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Calculator');
  d.innerHTML = `<div class="calc-head" id="calcHead"><b>Calculator</b><span class="g-bar-sp"></span><button class="calc-mode" data-calc="deg" title="Angles in degrees or radians"></button><button class="calc-x" data-calc="close" aria-label="Close calculator">×</button></div>
    <div class="calc-screen" id="calcScreen"><div class="calc-hist" id="calcHist"></div>
      <div class="calc-line"><input id="calcIn" type="text" autocomplete="off" spellcheck="false" aria-label="Expression" placeholder="Type or tap"><button class="calc-out" id="calcOut" title="Click to copy" aria-live="polite"></button></div></div>
    <div class="calc-tabs" role="tablist"><button role="tab" data-calc="pad" data-p="main">123</button><button role="tab" data-calc="pad" data-p="fn">f(x)</button><button class="link-btn calc-hclear" data-calc="hclear">Clear history</button></div>
    <div class="calc-keys" id="calcKeys"></div>
    <button class="calc-enter" data-ck="eq">Enter</button>`;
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
}
function calcHistRender(){
  $('#calcHist').innerHTML = CALC.hist.slice().reverse().map((h, r) => { const k = CALC.hist.length - 1 - r;
    return `<div class="calc-h"><button class="calc-he" data-ch="${k}" data-use="e" title="Use this expression">${esc(h.e)}</button><button class="calc-hv" data-ch="${k}" data-use="v" title="Use this answer">${esc(calcFmt(h.v))}</button></div>`; }).join('');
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
function calcEnter(){
  let v; try { v = calcEval(calcIn.value, CALC.ans, CALC.deg); } catch(x){ calcShow(); calcIn.classList.add('shake'); setTimeout(() => calcIn.classList.remove('shake'), 350); return; }
  if (v == null) return;
  const e = calcIn.value.trim();
  CALC.hist.unshift({e, v}); CALC.hist = CALC.hist.slice(0, 30);
  CALC.ans = v; calcIn.value = ''; CALC.fresh = true; calcShow(); calcHistRender(); calcSave();
}
function calcPlace(){
  const w = calcEl.offsetWidth, h = calcEl.offsetHeight;
  if (matchMedia('(max-width:640px)').matches){ calcEl.style.left = calcEl.style.top = ''; return; }
  let x = CALC.x == null ? innerWidth - w - 24 : CALC.x, y = CALC.y == null ? 84 : CALC.y;
  x = Math.max(8, Math.min(innerWidth - w - 8, x)); y = Math.max(8, Math.min(innerHeight - Math.min(h, 120) - 8, y));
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
    else if (v === 'back'){ if (a !== b) calcIn.value = calcIn.value.slice(0, a) + calcIn.value.slice(b); else if (a > 0){ const cut = (calcIn.value.slice(0, a).match(/(sin⁻¹\(|cos⁻¹\(|tan⁻¹\(|sin\(|cos\(|tan\(|log\(|abs\(|ln\(|√\(|∛\(|Ans)$/) || [' '])[0].length;
      calcIn.value = calcIn.value.slice(0, a - cut) + calcIn.value.slice(a); calcIn.setSelectionRange(a - cut, a - cut); } CALC.fresh = false; calcShow(); }
    else if (v === 'left' || v === 'right'){ const p = Math.max(0, Math.min(calcIn.value.length, (v === 'left' ? Math.min(a, b) - (a === b) : Math.max(a, b) + (a === b)))); calcIn.setSelectionRange(p, p); CALC.fresh = false; }
    else if (v === 'eq') calcEnter();
    else calcInsert(v);
    if (!matchMedia('(pointer:coarse)').matches) calcIn.focus(); return; }
  const h = e.target.closest('[data-ch]'); if (h){ const x = CALC.hist[+h.dataset.ch]; if (x){ if (CALC.fresh) calcIn.value = ''; CALC.fresh = false; calcInsert(h.dataset.use === 'e' ? x.e : calcRaw(x.v)); calcIn.focus(); } return; }
  const c = e.target.closest('[data-calc]'); if (!c) return;
  if (c.dataset.calc === 'close') calcToggle(false);
  else if (c.dataset.calc === 'hclear'){ CALC.hist = []; calcHistRender(); calcSave(); calcIn.focus(); }
  else if (c.dataset.calc === 'pad'){ CALC.pad = c.dataset.p; calcPadRender(); calcSave(); }
  else if (c.dataset.calc === 'deg'){ CALC.deg = !CALC.deg; calcPadRender(); calcShow(); calcSave(); }
});
$('#calcOut').addEventListener('click', () => { let v; try { v = calcEval(calcIn.value, CALC.ans, CALC.deg); } catch(e){ return; } if (v == null) return;
  try { navigator.clipboard.writeText(calcRaw(v)).then(() => toast(`Copied ${calcFmt(v)}`), () => {}); } catch(e){} });
calcIn.addEventListener('input', () => { if (CALC.fresh){ CALC.fresh = false; const t = calcIn.value; if (/^[+\-*/^%]/.test(t)) calcIn.value = 'Ans' + t; } calcShow(); });
calcIn.addEventListener('keydown', e => {
  if (e.key === 'Enter' || (e.key === '=' && !e.shiftKey)){ e.preventDefault(); if (!calcIn.value.trim() && CALC.hist.length){ calcIn.value = CALC.hist[0].e; calcShow(); } else calcEnter(); }
  else if (e.key === 'ArrowUp' && !calcIn.value && CALC.hist.length){ e.preventDefault(); calcIn.value = CALC.hist[0].e; calcShow(); }
  else if (e.key === 'Escape'){ e.preventDefault(); if (calcIn.value) { calcIn.value = ''; calcShow(); } else calcToggle(false); }
  else if (e.key === '*'){ e.preventDefault(); calcInsert('×'); }
  else if (e.key === '/'){ e.preventDefault(); calcInsert('÷'); }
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
})();
if (CALC.open) calcToggle(true);
