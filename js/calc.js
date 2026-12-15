/* ---- Calculator: a floating one you can open from anywhere (top bar button or Alt+C) and drag around. You type the
   whole expression and see the answer as you go; it keeps a short history. No eval: expressions go through a small parser. ---- */

// numbers, + − × ÷ ^, ( ) (missing ")" at the end are filled in, like a TI-84), % (divides by 100), ! factorial,
// sin cos tan (and sec csc cot, the inverses and the hyperbolics), ln, log (log_2(8) or log(8, 2) for another base),
// √ ∛ abs floor ceil round exp, min max gcd lcm mod nCr nPr mean median, π τ e Ans. Like Desmos, spaces are fine
// anywhere ("2 3" means 2 × 3), "2(3)", "3√4", "2π" and "2x" multiply, and you can name things: "a = 5" makes a
// variable and "f(x) = x^2 + 1" makes a function you can use as f(3). Names with a subscript work too (x_1).
const CALC_FN = {sin: 1, cos: 1, tan: 1, sec: 1, csc: 1, cot: 1, asin: 1, acos: 1, atan: 1, sinh: 1, cosh: 1, tanh: 1, ln: 1, log: 1, sqrt: 1, cbrt: 1, abs: 1, floor: 1, ceil: 1, round: 1, exp: 1, sign: 1,
  min: 2, max: 2, gcd: 2, lcm: 2, mod: 2, nCr: 2, nPr: 2, mean: 2, median: 2};
const CALC_CONST = ['pi', 'π', 'tau', 'τ', 'e', 'Ans', 'ans'];
const CALC_NAME = /^[a-zA-Zθα-ωΑ-Ω]+(?:_[a-zA-Z0-9]+)?$/;
const calcTaken = n => CALC_FN[n] != null || CALC_CONST.includes(n) || /^(a?(sin|cos|tan)h?|arc\w+)$/.test(n);
function calcPrep(src){
  return String(src).replace(/⟦/g, '((').replace(/⁄/g, ')/(').replace(/⟧/g, '))').replace(/[×✕·]/g, '*').replace(/÷/g, '/').replace(/[−–]/g, '-').replace(/(\d),(?=\d{3}\b)/g, '$1')
    .replace(/(sin|cos|tan)⁻¹/g, 'a$1').replace(/arc(sin|cos|tan)/gi, 'a$1').replace(/√/g, 'sqrt').replace(/∛/g, 'cbrt').replace(/²/g, '^2').replace(/³/g, '^3')
    // a space between two numbers multiplies them; any other space is just room to breathe
    .replace(/([\d.])\s+(?=[\d.])/g, '$1*').replace(/\s+/g, '');
}
function calcEval(src, ans, deg, scope, depth){
  if (/⟦⁄|⁄⟧/.test(String(src))) throw new Error('Finish the fraction');
  const s = calcPrep(src), vars = (typeof CALC === 'object' && CALC.vars) || {}, fns = (typeof CALC === 'object' && CALC.fns) || {};
  scope = scope || {}; depth = depth || 0; if (depth > 40) throw new Error('A function calls itself forever');
  let i = 0;
  const peek = () => s[i], eat = c => s[i] === c ? (i++, true) : false, err = m => { throw new Error(m); };
  const rad = x => deg ? x * Math.PI / 180 : x, unrad = x => deg ? x * 180 / Math.PI : x;
  // every name that can start here, longest first, so "abs" wins over a variable called a, and "ab" is a × b
  const names = [...new Set([...Object.keys(scope), ...Object.keys(fns), ...Object.keys(vars), ...Object.keys(CALC_FN), ...CALC_CONST, 'sinh', 'cosh', 'tanh'])].sort((x, y) => y.length - x.length);
  function expr(){ let v = term(); for (;;){ if (eat('+')) v += term(); else if (eat('-')) v -= term(); else return v; } }
  function term(){ let v = unary(); for (;;){
    if (eat('*')) v *= unary(); else if (eat('/')){ const d = unary(); if (d === 0) err('Can’t divide by zero'); v /= d; }
    else if (/[\d.(a-zA-Zπτθα-ωΑ-Ω]/.test(peek() || '')) v *= power();
    else return v; } }
  function unary(){ if (eat('-')) return -unary(); if (eat('+')) return unary(); return power(); }
  function power(){ const b = post(); if (eat('^')){ const e = unary(); const v = Math.pow(b, e); if (isNaN(v)) err('Not a real number'); return v; } return b; }
  function post(){ let v = atom(); for (;;){ if (eat('%')) v /= 100; else if (eat('!')) v = fact(v); else return v; } }
  function fact(n){ if (n < 0 || n !== Math.floor(n)) err('! needs a whole number'); if (n > 170) err('Too big'); let r = 1; for (let k = 2; k <= n; k++) r *= k; return r; }
  // the arguments: (a, b, ...) or, for a one-number function, just what follows ("sin 30")
  function args(one){
    if (eat('(')){ const a = [expr()]; while (eat(',')) a.push(expr()); if (!eat(')') && i < s.length) err('Missing )'); return a; }
    if (!one) err('Use brackets: f(a, b)'); return [post()];
  }
  const whole = (x, f) => { if (x !== Math.round(x)) err(`${f} needs whole numbers`); return Math.round(x); };
  const gcd2 = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
  function call(f, base){
    const a = args(CALC_FN[f] === 1 && f !== 'log' && f !== 'round'), x = a[0], need = n => { if (a.length !== n) err(`${f} takes ${n === 1 ? 'one number' : n + ' numbers'}`); };
    let v;
    switch (f){
      case 'sin': need(1); v = Math.sin(rad(x)); break; case 'cos': need(1); v = Math.cos(rad(x)); break;
      case 'tan': need(1); if (Math.abs(Math.cos(rad(x))) < 1e-12) err('tan is undefined there'); v = Math.tan(rad(x)); break;
      case 'sec': need(1); if (Math.abs(Math.cos(rad(x))) < 1e-12) err('sec is undefined there'); v = 1 / Math.cos(rad(x)); break;
      case 'csc': need(1); if (Math.abs(Math.sin(rad(x))) < 1e-12) err('csc is undefined there'); v = 1 / Math.sin(rad(x)); break;
      case 'cot': need(1); if (Math.abs(Math.sin(rad(x))) < 1e-12) err('cot is undefined there'); v = Math.cos(rad(x)) / Math.sin(rad(x)); break;
      case 'asin': need(1); if (Math.abs(x) > 1) err('sin⁻¹ needs −1 to 1'); v = unrad(Math.asin(x)); break; case 'acos': need(1); if (Math.abs(x) > 1) err('cos⁻¹ needs −1 to 1'); v = unrad(Math.acos(x)); break; case 'atan': need(1); v = unrad(Math.atan(x)); break;
      case 'sinh': need(1); v = Math.sinh(x); break; case 'cosh': need(1); v = Math.cosh(x); break; case 'tanh': need(1); v = Math.tanh(x); break;
      case 'ln': need(1); if (x <= 0) err('ln needs a positive number'); v = Math.log(x); break;
      case 'log': { const b = base != null ? base : a.length > 1 ? a[1] : 10; if (a.length > 2 || (base != null && a.length > 1)) err('log takes a number (and a base)'); if (x <= 0) err('log needs a positive number'); if (b <= 0 || b === 1) err('That base doesn’t work'); v = Math.log(x) / Math.log(b); break; }
      case 'sqrt': need(1); if (x < 0) err('√ of a negative number'); v = Math.sqrt(x); break; case 'cbrt': need(1); v = Math.cbrt(x); break; case 'abs': need(1); v = Math.abs(x); break;
      case 'floor': need(1); v = Math.floor(x); break; case 'ceil': need(1); v = Math.ceil(x); break; case 'exp': need(1); v = Math.exp(x); break; case 'sign': need(1); v = Math.sign(x); break;
      case 'round': { if (a.length > 2) err('round takes a number (and how many places)'); const p = a.length > 1 ? whole(a[1], 'round') : 0; v = Math.round(x * 10 ** p) / 10 ** p; break; }
      case 'min': v = Math.min(...a); break; case 'max': v = Math.max(...a); break;
      case 'mean': v = a.reduce((t, y) => t + y, 0) / a.length; break;
      case 'median': { const o = a.slice().sort((p, q) => p - q), m = o.length >> 1; v = o.length % 2 ? o[m] : (o[m - 1] + o[m]) / 2; break; }
      case 'gcd': v = a.map(y => whole(y, 'gcd')).reduce(gcd2); break;
      case 'lcm': v = a.map(y => whole(y, 'lcm')).reduce((p, q) => p && q ? Math.abs(p * q) / gcd2(p, q) : 0); break;
      case 'mod': need(2); if (!a[1]) err('Can’t divide by zero'); v = ((x % a[1]) + a[1]) % a[1]; break;
      case 'nCr': case 'nPr': { need(2); const n = whole(x, f), r = whole(a[1], f); if (r < 0 || n < 0 || r > n) err(`${f} needs 0 ≤ r ≤ n`); v = 1; for (let k = 0; k < r; k++) v *= (n - k) / (f === 'nCr' ? k + 1 : 1); v = Math.round(v); break; }
    }
    return Math.abs(v) < 1e-13 ? 0 : v; }
  function atom(){
    if (eat('(')){ const v = expr(); if (!eat(')') && i < s.length) err('Missing )'); return v; }
    const m = s.slice(i).match(/^(\d+\.?\d*|\.\d+)(E[+-]?\d+|e[+-]?\d+(?![a-z]))?/); if (m){ i += m[0].length; return parseFloat(m[0]); }
    const k = names.find(n => s.startsWith(n, i));
    if (k){ i += k.length;
      if (k in scope) return scope[k];
      if (fns[k]){ const f = fns[k], a = args(false); if (a.length !== f.params.length) err(`${k} takes ${f.params.length} number${f.params.length === 1 ? '' : 's'}`);
        const sc = {...scope}; f.params.forEach((p, j) => sc[p] = a[j]); return calcEval(f.body, ans, deg, sc, depth + 1); }
      if (k in vars) return vars[k];
      if (k === 'log' && s[i] === '_'){ i++; const b = s[i] === '(' ? atom() : (() => { const n = s.slice(i).match(/^\d+\.?\d*/); if (!n) err('log_ needs a base'); i += n[0].length; return parseFloat(n[0]); })(); return call('log', b); }
      if (CALC_FN[k] != null) return call(k);
      if (k === 'Ans' || k === 'ans'){ if (ans == null) err('No answer yet'); return ans; }
      return k === 'e' ? Math.E : k === 'tau' || k === 'τ' ? Math.PI * 2 : Math.PI; }
    const w = s.slice(i).match(/^[a-zA-Zθα-ωΑ-Ω](?:_[a-zA-Z0-9]+)?/);
    if (w) err(`“${w[0]}” isn’t defined yet. Set it with ${w[0]} = 5`);
    err(i >= s.length ? 'Finish the expression' : `Can’t read “${s[i]}”`);
  }
  if (!s) return null;
  const v = expr(); if (i < s.length) err(s[i] === ')' ? 'Extra )' : `Can’t read “${s[i]}”`);
  if (!isFinite(v)) err('Too big'); return v;
}
// a line can also name something: "a = 5" (a variable) or "f(x) = x^2" (a function). Returns what it is.
function calcStmt(src, ans, deg){
  const t = String(src).trim(), eq = t.indexOf('=');
  if (eq < 0) return {kind: 'expr', v: calcEval(t, ans, deg)};
  if (t.indexOf('=', eq + 1) >= 0) throw new Error('Only one = in a line');
  const lhs = t.slice(0, eq).trim(), rhs = t.slice(eq + 1).trim();
  if (!rhs) throw new Error('Finish the expression');
  const fm = lhs.match(/^([a-zA-Zθα-ωΑ-Ω]+(?:_[a-zA-Z0-9]+)?)\s*\(\s*([^()]*)\)$/);
  if (fm){
    const name = fm[1], params = fm[2].split(',').map(x => x.trim());
    if (calcTaken(name)) throw new Error(`${name} is already a built-in function`);
    if (!params.every(p => CALC_NAME.test(p)) || new Set(params).size !== params.length) throw new Error('Name each input with a letter, like f(x) or g(a, b)');
    // check the body works with test inputs before keeping it
    const sc = {}; params.forEach(p => sc[p] = 1.2345); const save = CALC.fns[name]; CALC.fns[name] = {params, body: rhs};
    try { calcEval(rhs, ans, deg, sc, 1); } catch(e){ if (save) CALC.fns[name] = save; else delete CALC.fns[name]; if (!/divide by zero|undefined there|needs|Not a real/.test(e.message)) throw e; }
    if (save) CALC.fns[name] = save; else delete CALC.fns[name];
    return {kind: 'fn', name, params, body: rhs};
  }
  if (!CALC_NAME.test(lhs)) throw new Error('The left side of = should be a name, like a or f(x)');
  if (calcTaken(lhs)) throw new Error(`${lhs} is already taken`);
  return {kind: 'var', name: lhs, v: calcEval(rhs, ans, deg)};
}
const calcFmt = v => { if (v == null) return ''; const r = Math.round(v * 1e10) / 1e10;
  return Math.abs(r) >= 1e15 || (r !== 0 && Math.abs(r) < 1e-9) ? r.toExponential(6) : r.toLocaleString(undefined, {maximumFractionDigits: 10}); };
const calcRaw = v => String(Math.round(v * 1e10) / 1e10);

/* ---- showing an expression like Desmos: powers raised, roots with a bar, × ÷ − symbols. Every character keeps a
   span with its position (data-i), so the cursor can be drawn in the formatted line and clicks can move it. ---- */
const CALC_SHOW = {'*': '×', '/': '÷', '-': '−'};
function calcPretty(s, live){
  const sp = (i, cls) => { if (!cls && s[i] === ' ') cls = 'spc'; if (!cls && (s[i] === '=' || s[i] === ',')) cls = s[i] === '=' ? 'op' : 'cm';
    return `<span class="c${cls ? ' ' + cls : ''}"${live ? ` data-i="${i}"` : ''}>${cls && cls.includes('hide') ? '' : cls === 'spc' ? '' : esc(CALC_SHOW[s[i]] || s[i])}</span>`; };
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
      // a subscript: x_1, log_2
      if (c === '_'){ const m = s.slice(i + 1).match(/^[a-zA-Z0-9]+/), e = Math.min(b, i + 1 + (m ? m[0].length : 0)); out += sp(i, 'hide') + `<sub>${range(i + 1, e) || (live ? `<span class="c ph" data-i="${i + 1}"></span>` : '')}</sub>`; i = e; continue; }
      out += sp(i, /[+\-*/×÷−]/.test(c) ? 'op' : /[a-zA-Zθ]/.test(c) && !/[a-zA-Z]/.test(s[i - 1] || '') && !/[a-zA-Z]/.test(s[i + 1] || '') ? 'var' : ''); i++;
    }
    return out;
  }
  let html = range(0, s.length);
  if (live && !html.includes(`data-i="${s.length}"`)) html += `<span class="c end" data-i="${s.length}"></span>`;
  return html;
}

const CALC = (() => { let s = {}; try { s = store.get('fb.calc', {}) || {}; } catch(e){} return {open: !!s.open, x: s.x, y: s.y, hist: Array.isArray(s.hist) ? s.hist.slice(0, 30) : [], ans: s.ans == null ? null : s.ans, expr: s.expr || '', deg: !!s.deg, pad: s.pad === 'fn' ? 'fn' : 'main', w: +s.w || null, sh: +s.sh || null, nokeys: !!s.nokeys, vars: s.vars && typeof s.vars === 'object' ? s.vars : {}, fns: s.fns && typeof s.fns === 'object' ? s.fns : {}, frac: !!s.frac}; })();
const calcSave = () => { try { store.set('fb.calc', {open: CALC.open, x: CALC.x, y: CALC.y, hist: CALC.hist, ans: CALC.ans, expr: CALC.expr, deg: CALC.deg, pad: CALC.pad, w: CALC.w, sh: CALC.sh, nokeys: CALC.nokeys, vars: CALC.vars, fns: CALC.fns, frac: CALC.frac}); } catch(e){} };

const CALC_PADS = {
  main: [['(', '('], [')', ')'], ['<span class="frk"><i>a</i><i>b</i></span>', 'frac', 'op'], ['⌫', 'back', 'fn'], ['C', 'clear', 'fn'],
    ['x²', '^2', 'op'], ['7', '7', 'n'], ['8', '8', 'n'], ['9', '9', 'n'], ['÷', '÷', 'op'],
    ['xʸ', '^(', 'op'], ['4', '4', 'n'], ['5', '5', 'n'], ['6', '6', 'n'], ['×', '×', 'op'],
    ['√', '√(', 'op'], ['1', '1', 'n'], ['2', '2', 'n'], ['3', '3', 'n'], ['−', '−', 'op'],
    ['π', 'π', 'op'], ['0', '0', 'n'], ['.', '.', 'n'], ['Ans', 'Ans', 'fn'], ['+', '+', 'op']],
  fn: [['sin', 'sin('], ['cos', 'cos('], ['tan', 'tan('], ['ln', 'ln('], ['log', 'log('],
    ['sin⁻¹', 'sin⁻¹('], ['cos⁻¹', 'cos⁻¹('], ['tan⁻¹', 'tan⁻¹('], ['eˣ', 'e^('], ['10ˣ', '10^('],
    ['|x|', 'abs('], ['n!', '!'], ['∛', '∛('], ['logₐ', 'log_'], ['e', 'e'],
    ['nCr', 'nCr('], ['mod', 'mod('], ['round', 'round('], ['mean', 'mean('], ['EE', 'E'],
    ['x', 'x', 'op'], ['=', '=', 'op'], [',', ','], ['x_n', '_'], ['xʸ', '^(', 'op'],
    ['◀', 'left', 'fn'], ['▶', 'right', 'fn'], ['Ans', 'Ans', 'fn'], ['⌫', 'back', 'fn'], ['C', 'clear', 'fn']]};
const calcPadHtml = p => CALC_PADS[p].map(([l, v, k]) => `<button class="calc-k${k ? ' ' + k : ''}" data-ck="${esc(v)}" tabindex="-1" aria-label="${v === 'frac' ? 'Fraction' : esc(l)}">${l}</button>`).join('');
const calcEl = (() => {
  const d = document.createElement('div'); d.id = 'calc'; d.className = 'calc'; d.hidden = true; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Calculator');
  d.innerHTML = `<div class="calc-head" id="calcHead"><b>Calculator</b><span class="g-bar-sp"></span><button class="calc-mode" data-calc="deg" title="Angles in degrees or radians"></button><button class="calc-kb" data-calc="keys" title="Hide the buttons" aria-pressed="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/></svg></button><button class="calc-x" data-calc="close" aria-label="Close calculator">×</button></div>
    <div class="calc-screen" id="calcScreen"><div class="calc-hist" id="calcHist"></div>
      <div class="calc-line"><div class="calc-disp" id="calcDisp" aria-hidden="true"></div><input id="calcIn" type="text" autocomplete="off" spellcheck="false" aria-label="Expression"><div class="calc-outw"><button class="calc-fr" id="calcFrac" hidden></button><button class="calc-out" id="calcOut" title="Click to copy" aria-live="polite"></button></div></div></div>
    <div class="calc-vars" id="calcVars" hidden></div>
    <div class="calc-tabs" role="tablist"><button role="tab" data-calc="pad" data-p="main">123</button><button role="tab" data-calc="pad" data-p="fn">f(x)</button><button class="link-btn calc-hclear" data-calc="hclear">Clear history</button></div>
    <div class="calc-keys" id="calcKeys"></div>
    <button class="calc-enter" data-ck="eq">Enter</button>
    <span class="calc-size" id="calcSize" title="Drag to resize" aria-hidden="true"></span>`;
  document.body.appendChild(d); return d;
})();
const calcIn = $('#calcIn');
// a decimal as a fraction, when there's a tidy one (0.75 → 3/4)
function calcAsFrac(v){
  if (v == null || !isFinite(v) || v === Math.round(v)) return null;
  let h1 = 1, h0 = 0, k1 = 0, k0 = 1, x = Math.abs(v);
  for (let n = 0; n < 30; n++){ const a = Math.floor(x); [h1, h0] = [a * h1 + h0, h1]; [k1, k0] = [a * k1 + k0, k1]; if (Math.abs(h1 / k1 - Math.abs(v)) < 1e-10 || k1 > 10000) break; x = 1 / (x - a); if (!isFinite(x)) break; }
  return k1 <= 10000 && Math.abs(h1 / k1 - Math.abs(v)) < 1e-10 ? [(v < 0 ? -1 : 1) * h1, k1] : null;
}
function calcShow(){
  const out = $('#calcOut'); let st = null, v = null, e = null;
  try { st = calcStmt(calcIn.value, CALC.ans, CALC.deg); v = st.kind === 'fn' ? null : st.v; } catch(x){ e = x.message; }
  const plain = v != null && st.kind === 'expr' && calcRaw(v) === calcIn.value.replace(/,/g, '').trim();
  const fr = v != null ? calcAsFrac(v) : null;
  const shown = v == null ? '' : CALC.frac && fr ? calcPretty(`${fr[0] < 0 ? '−' : ''}⟦${Math.abs(fr[0])}⁄${fr[1]}⟧`, false) : esc(calcFmt(v));
  out.innerHTML = e ? (calcIn.value.trim() ? esc(e) : '') : st && st.kind === 'fn' ? `defines ${esc(st.name)}(${esc(st.params.join(', '))})` : v == null ? '' : (plain ? '' : st.kind === 'var' ? `${esc(st.name)} = ` : '= ') + shown;
  out.classList.toggle('err', !!e && !/^Finish/.test(e)); out.disabled = v == null;
  const fb = $('#calcFrac'); if (fb){ fb.hidden = !fr || !!e; fb.textContent = CALC.frac ? '0.5' : '½'; fb.title = CALC.frac ? 'Show as a decimal' : 'Show as a fraction'; }
  CALC.expr = calcIn.value;
  calcDraw();
  // a fraction makes the line taller: keep the line you're typing and its answer in view
  const sc = $('#calcScreen'); if (sc) sc.scrollTop = sc.scrollHeight;
}
// redraw the formatted line and put the cursor (or selection) in it
function calcDraw(){
  const d = $('#calcDisp'); if (!d) return;
  const v = calcIn.value, a = calcIn.selectionStart ?? v.length, b = calcIn.selectionEnd ?? a;
  d.innerHTML = v ? calcPretty(v, true) : '<span class="calc-ph">Type anything: 2 + 3, a = 5, f(x) = x²</span><span class="c end" data-i="0"></span>';
  d.classList.toggle('focus', document.activeElement === calcIn);
  d.querySelectorAll('[data-i]').forEach(x => { const i = +x.dataset.i; if (a !== b && i >= a && i < b) x.classList.add('sel'); });
  const cur = d.querySelector(`[data-i="${a === b ? a : b}"]`); if (cur){ cur.classList.add('cur'); const r = cur.offsetLeft; if (r < d.scrollLeft + 10 || r > d.scrollLeft + d.clientWidth - 10) d.scrollLeft = r - d.clientWidth / 2; }
}
function calcHistRender(){
  $('#calcHist').innerHTML = CALC.hist.slice().reverse().map((h, r) => { const k = CALC.hist.length - 1 - r;
    return `<div class="calc-h${h.def ? ' def' : ''}"><button class="calc-he" data-ch="${k}" data-use="e" title="Use this expression">${calcPretty(h.e, false)}</button>${h.v != null ? `<button class="calc-hv" data-ch="${k}" data-use="v" title="Use this answer">${esc(calcFmt(h.v))}</button>` : '<span class="calc-hv calc-hdef">saved</span>'}</div>`; }).join('');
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
    else { const m = v.slice(0, i).match(/(?:Ans|\d+\.?\d*|\.\d+|π|e(?![a-z])|[a-zA-Zθ](?:_[a-zA-Z0-9]+)?)[!%²³]*$/); if (!m) return i; i -= m[0].length; }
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
  let st; try { st = calcStmt(calcIn.value, CALC.ans, CALC.deg); } catch(x){ calcShow(); calcIn.classList.add('shake'); setTimeout(() => calcIn.classList.remove('shake'), 350); return; }
  const e = calcIn.value.trim(); if (!e) return;
  if (st.kind === 'fn'){ CALC.fns[st.name] = {params: st.params, body: st.body}; CALC.hist.unshift({e, def: 1}); }
  else { if (st.v == null) return; if (st.kind === 'var') CALC.vars[st.name] = st.v; CALC.hist.unshift({e, v: st.v, def: st.kind === 'var' ? 1 : 0}); CALC.ans = st.v; }
  CALC.hist = CALC.hist.slice(0, 30);
  calcIn.value = ''; CALC.fresh = st.kind === 'expr'; calcShow(); calcHistRender(); calcVarsRender(); calcSave();
}
// what you've named, as chips: tap one to type its name, × to forget it
function calcVarsRender(){
  const el = $('#calcVars'); if (!el) return;
  const vs = Object.entries(CALC.vars).map(([k, v]) => `<span class="calc-var"><button data-cv="${esc(k)}" title="Type ${esc(k)}">${calcPretty(k, false)} = ${esc(calcFmt(v))}</button><button class="calc-vx" data-cvx="v:${esc(k)}" aria-label="Forget ${esc(k)}">×</button></span>`);
  const fs = Object.entries(CALC.fns).map(([k, f]) => `<span class="calc-var fn"><button data-cv="${esc(k)}(" title="Use ${esc(k)}">${calcPretty(`${k}(${f.params.join(',')})=${f.body}`, false)}</button><button class="calc-vx" data-cvx="f:${esc(k)}" aria-label="Forget ${esc(k)}">×</button></span>`);
  el.innerHTML = vs.concat(fs).join(''); el.hidden = !vs.length && !fs.length;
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
  if (CALC.open){ calcIn.value = CALC.expr; calcPadRender(); calcShow(); calcHistRender(); calcVarsRender(); calcPlace(); setTimeout(() => { calcIn.focus(); calcIn.setSelectionRange(calcIn.value.length, calcIn.value.length); }, 20); }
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
    else if (v === 'back'){ if (a !== b) calcIn.value = calcIn.value.slice(0, a) + calcIn.value.slice(b); else if (a > 0){ const cut = (calcIn.value.slice(0, a).match(/(sin⁻¹\(|cos⁻¹\(|tan⁻¹\(|sin\(|cos\(|tan\(|log\(|abs\(|ln\(|√\(|∛\(|nCr\(|mod\(|round\(|mean\(|Ans)$/) || [' '])[0].length;
      calcIn.value = calcIn.value.slice(0, a - cut) + calcIn.value.slice(a); calcIn.setSelectionRange(a - cut, a - cut); } CALC.fresh = false; calcShow(); }
    else if (v === 'right' && calcRight()){ CALC.fresh = false; }
    else if (v === 'left' || v === 'right'){ const p = Math.max(0, Math.min(calcIn.value.length, (v === 'left' ? Math.min(a, b) - (a === b) : Math.max(a, b) + (a === b)))); calcIn.setSelectionRange(p, p); CALC.fresh = false; }
    else if (v === 'eq') calcEnter();
    else calcInsert(v);
    if (!matchMedia('(pointer:coarse)').matches) calcIn.focus(); return; }
  const cv = e.target.closest('[data-cv]'); if (cv){ if (CALC.fresh){ calcIn.value = ''; CALC.fresh = false; } calcInsert(cv.dataset.cv); calcIn.focus(); return; }
  const cx = e.target.closest('[data-cvx]'); if (cx){ const [t, n] = cx.dataset.cvx.split(':'); delete (t === 'v' ? CALC.vars : CALC.fns)[n]; calcVarsRender(); calcShow(); calcSave(); calcIn.focus(); return; }
  if (e.target.closest('#calcFrac')){ CALC.frac = !CALC.frac; calcShow(); calcSave(); calcIn.focus(); return; }
  const h = e.target.closest('[data-ch]'); if (h){ const x = CALC.hist[+h.dataset.ch]; if (x){ if (CALC.fresh) calcIn.value = ''; CALC.fresh = false; calcInsert(h.dataset.use === 'e' ? x.e : calcRaw(x.v)); calcIn.focus(); } return; }
  const c = e.target.closest('[data-calc]'); if (!c) return;
  if (c.dataset.calc === 'close') calcToggle(false);
  else if (c.dataset.calc === 'hclear'){ CALC.hist = []; calcHistRender(); calcSave(); calcIn.focus(); }
  else if (c.dataset.calc === 'pad'){ CALC.pad = c.dataset.p; calcPadRender(); calcSave(); }
  else if (c.dataset.calc === 'keys'){ CALC.nokeys = !CALC.nokeys; calcSize(); calcPlace(); calcSave(); calcIn.focus(); const sc = $('#calcScreen'); sc.scrollTop = sc.scrollHeight; }
  else if (c.dataset.calc === 'deg'){ CALC.deg = !CALC.deg; calcPadRender(); calcShow(); calcSave(); }
});
$('#calcOut').addEventListener('click', () => { let v; try { const st = calcStmt(calcIn.value, CALC.ans, CALC.deg); v = st.v; } catch(e){ return; } if (v == null) return;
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
  if (e.key === 'Enter'){ e.preventDefault(); if (!calcIn.value.trim() && CALC.hist.length){ calcIn.value = CALC.hist[0].e; calcShow(); } else calcEnter(); }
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
