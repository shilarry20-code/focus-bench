/* ---- Formula sheets. A guide can have a section headed "Formula sheet" (one for the whole guide, or one per unit, or
   "Formula sheet: Ratios"). It isn't shown in the guide's text: a Formula sheet button (or Alt+S) pulls it up in a window
   you can drag around and resize, on the guide, in its quizzes, in its games and on the Focus page. A guide without one
   gets a sheet made of its "> Formula:" boxes, grouped by unit. ---- */
const FS_HEAD = /^formula\s+sheet\b/i;
const FS_CACHE = {};
let FS = (() => { try { return Object.assign({x: null, y: null, w: 380, h: 460}, store.get('fb.fs', {})); } catch(e){ return {x: null, y: null, w: 380, h: 460}; } })();
FS.gid = null;
const fsSave = () => { try { store.set('fb.fs', {x: FS.x, y: FS.y, w: FS.w, h: FS.h}); } catch(e){} };
const fsLv = el => /^H[2-5]$/.test(el.tagName) ? +el.tagName[1] : 0;
// a heading's own words, without buttons the guide adds to it (like "Study 3 cards")
const fsText = h => { const c = h.cloneNode(true); c.querySelectorAll('button').forEach(b => b.remove()); return c.textContent.trim(); };
// the unit a spot in the guide belongs to: the nearest top-level heading above it
function fsUnitOf(kids, i, top){ for (let k = i; k >= 0; k--) if (fsLv(kids[k]) === top) return fsText(kids[k]); return ''; }
// Takes the guide's rendered text (its headings are direct children), pulls any "Formula sheet" sections out of it and
// returns the sheet's HTML plus the ids of the headings that went with it. Without such a section, the sheet is a copy of
// the guide's Formula boxes, which stay in the guide too.
function fsBuild(root){
  const kids = [...root.children], hs = kids.filter(fsLv), top = hs.length ? Math.min(...hs.map(fsLv)) : 0, parts = [], ids = [];
  for (let i = 0; i < kids.length; i++){
    const h = kids[i], lv = fsLv(h); if (!lv || !FS_HEAD.test(fsText(h))) continue;
    let label = fsText(h).replace(FS_HEAD, '').replace(/^\s*[:·—–-]\s*/, '').trim();
    if (!label && lv > top) label = fsUnitOf(kids, i - 1, top);
    const nodes = []; let j = i + 1;
    while (j < kids.length && !(fsLv(kids[j]) && fsLv(kids[j]) <= lv)) nodes.push(kids[j++]);
    ids.push(h.id); nodes.forEach(n => { if (fsLv(n)) ids.push(n.id); });
    parts.push({label, html: nodes.map(n => n.outerHTML).join('')});
    h.remove(); nodes.forEach(n => n.remove()); i = j - 1;
  }
  if (!parts.length){
    const groups = new Map();
    kids.forEach((n, i) => { if (!n.isConnected) return;
      const boxes = (n.matches('.g-call') ? [n] : [...n.querySelectorAll('.g-call')]).filter(c => { const t = c.querySelector('.g-call-t'); return t && /^formula$/i.test(t.textContent.trim()); });
      if (!boxes.length) return; const u = top ? fsUnitOf(kids, i, top) : '';
      groups.set(u, (groups.get(u) || '') + boxes.map(b => b.outerHTML).join('')); });
    groups.forEach((html, label) => parts.push({label, html}));
  }
  // the sheet is a copy: no ids (they'd clash with the guide's) and none of the guide's own buttons
  parts.sort((a, b) => (a.label ? 1 : 0) - (b.label ? 1 : 0));   // the whole guide's sheet first, then each unit's
  const box = document.createElement('div'); box.innerHTML = parts.map(p => `${p.label ? `<h3 class="fs-l">${esc(p.label)}</h3>` : ''}${p.html}`).join('');
  box.querySelectorAll('button').forEach(b => b.remove()); box.querySelectorAll('[id]').forEach(e => e.removeAttribute('id'));
  const html = box.innerHTML;
  return {html, ids};
}
// the sheet for any guide (cached until the guide changes)
function fsSheetOf(g){
  if (!g) return '';
  const key = `${g.updated || 0}:${(g.body || '').length}:${typeof katex !== 'undefined'}`, c = FS_CACHE[g.id];
  if (c && c.key === key) return c.html;
  const d = document.createElement('div'); d.innerHTML = mdRender(g.body).html;
  const html = fsBuild(d).html; FS_CACHE[g.id] = {key, html}; return html;
}
const fsBtn = (gid, cls, label) => `<button class="${cls}" data-fs="${esc(gid)}" title="Formula sheet (Alt+S)">${label}</button>`;

// the floating window
const fsEl = (() => {
  const d = document.createElement('div'); d.id = 'fsheet'; d.className = 'fsheet'; d.hidden = true; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Formula sheet');
  d.innerHTML = `<div class="fs-head" id="fsHead"><b>Formula sheet</b><small class="fs-gt" id="fsGt"></small><span class="g-bar-sp"></span><button class="calc-x" data-fsx aria-label="Close the formula sheet">×</button></div>
    <div class="fs-body"><div class="g-md fs-md" id="fsMd"></div></div><span class="calc-size fs-size" id="fsSize" aria-hidden="true"></span>`;
  document.body.appendChild(d); return d;
})();
function fsPlace(){
  if (matchMedia('(max-width:640px)').matches){ fsEl.style.cssText = ''; return; }
  const w = Math.max(260, Math.min(FS.w, innerWidth - 24)), h = Math.max(200, Math.min(FS.h, innerHeight - 24));
  if (FS.x == null){ FS.x = 16; FS.y = Math.max(70, innerHeight - h - 16); }
  FS.x = Math.max(8, Math.min(FS.x, innerWidth - w - 8)); FS.y = Math.max(8, Math.min(FS.y, innerHeight - h - 8));
  Object.assign(fsEl.style, {left: FS.x + 'px', top: FS.y + 'px', width: w + 'px', height: h + 'px'});
}
function fsOpen(gid){
  const g = guideById(gid), html = fsSheetOf(g);
  if (!html){ toast('This guide has no formula sheet. Add a section headed “Formula sheet”, or Formula: boxes.'); return; }
  FS.gid = gid; $('#fsMd').innerHTML = html; $('#fsGt').textContent = g.title;
  fsEl.hidden = false; fsPlace(); document.querySelectorAll('[data-fs]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.fs === gid)));
}
function fsClose(){ fsEl.hidden = true; FS.gid = null; document.querySelectorAll('[data-fs]').forEach(b => b.setAttribute('aria-pressed', 'false')); }
function fsToggle(gid){ if (!fsEl.hidden && FS.gid === gid) fsClose(); else fsOpen(gid); }
// the guide you're working with right now: the game, the quiz, the guide on screen, or the Focus page's guide
function fsContext(){
  if (typeof GMR !== 'undefined' && GMR && $('#gmStage')) return GMR.gid;
  const gp = $('#page-guides');
  if (gp && !gp.hidden){ if (typeof QR !== 'undefined' && QR) return QR.gid; if (typeof gView !== 'undefined' && gView) return gView; }
  return typeof P !== 'undefined' && P.focusGuide ? P.focusGuide : null;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-fs]'); if (b){ e.preventDefault(); fsToggle(b.dataset.fs); return; }
  if (e.target.closest('[data-fsx]')) fsClose();
});
document.addEventListener('keydown', e => {
  if (e.altKey && !e.ctrlKey && !e.metaKey && e.code === 'KeyS'){ e.preventDefault(); const gid = fsContext();
    if (!gid){ toast('Open a study guide to see its formula sheet.'); return; } fsToggle(gid); }
  else if (e.key === 'Escape' && !fsEl.hidden && fsEl.contains(document.activeElement)) fsClose();
});
addEventListener('resize', () => { if (!fsEl.hidden) fsPlace(); });
// drag it by its title bar, resize it from the corner
(() => {
  const head = $('#fsHead'); let d = null;
  head.addEventListener('pointerdown', e => { if (e.target.closest('button') || matchMedia('(max-width:640px)').matches) return; const r = fsEl.getBoundingClientRect(); d = {dx: e.clientX - r.left, dy: e.clientY - r.top}; head.setPointerCapture(e.pointerId); fsEl.classList.add('drag'); });
  head.addEventListener('pointermove', e => { if (!d) return; FS.x = e.clientX - d.dx; FS.y = e.clientY - d.dy; fsPlace(); });
  head.addEventListener('pointerup', () => { if (!d) return; d = null; fsEl.classList.remove('drag'); fsSave(); });
  const grip = $('#fsSize'); let z = null;
  grip.addEventListener('pointerdown', e => { const r = fsEl.getBoundingClientRect(); z = {x: e.clientX, y: e.clientY, w: r.width, h: r.height}; grip.setPointerCapture(e.pointerId); e.preventDefault(); });
  grip.addEventListener('pointermove', e => { if (!z) return; FS.w = z.w + e.clientX - z.x; FS.h = z.h + e.clientY - z.y; fsPlace(); });
  grip.addEventListener('pointerup', () => { if (!z) return; z = null; fsSave(); });
})();

// the guide page: the sheet comes out of the guide's text (and its Contents), and the button sits in the top bar
{ const _v = renderGuideView; renderGuideView = function(){ const x = _v.apply(this, arguments); try { fsGuideView(); } catch(err){ console.error(err); } return x; }; }
function fsGuideView(){
  const md = document.querySelector('#guidesBody .g-md[data-gid]');
  const pr = document.querySelector('#guidesBody .g-bar [data-ga="print"]');
  // the other tabs (quizzes, cheat sheet, games) get the button too
  if (!md){ const g = typeof gView !== 'undefined' && guideById(gView); if (g && pr && fsSheetOf(g)) pr.insertAdjacentHTML('beforebegin', fsBtn(g.id, 'small-btn', 'Formula sheet')); return; }
  const g = guideById(md.dataset.gid); if (!g) return;
  const {html, ids} = fsBuild(md);
  ids.forEach(id => { const a = document.querySelector(`#guidesBody .g-toc [data-gh="${id}"]`); if (a) a.remove(); });
  if (!html) return;
  FS_CACHE[g.id] = {key: `${g.updated || 0}:${(g.body || '').length}:${typeof katex !== 'undefined'}`, html};
  if (pr) pr.insertAdjacentHTML('beforebegin', fsBtn(g.id, 'small-btn', 'Formula sheet'));
  if (!fsEl.hidden && FS.gid === g.id){ $('#fsMd').innerHTML = html; }
}
// the Focus page's copy of the guide
{ const _s = renderGuideSlot; renderGuideSlot = function(){ const x = _s.apply(this, arguments); try {
  const md = document.querySelector('#guideSlot .g-slot-md'); if (md){ const {html} = fsBuild(md), gid = md.dataset.gid;
    if (html){ const o = document.querySelector('#guideSlot [data-gs="open"]'); o && o.insertAdjacentHTML('beforebegin', fsBtn(gid, 'link-btn', 'Formulas')); } }
  } catch(err){ console.error(err); } return x; }; }
// a quiz in progress
{ const _q = renderQuizRun; renderQuizRun = function(){ const x = _q.apply(this, arguments); try {
  if (QR && fsSheetOf(guideById(QR.gid))){ const bar = document.querySelector('#guidesBody .g-bar'); bar && bar.insertAdjacentHTML('beforeend', '<span class="g-bar-sp"></span>' + fsBtn(QR.gid, 'small-btn', 'Formula sheet')); }
  } catch(err){ console.error(err); } return x; }; }
// games: a button in the corner, next to the calculator (games.js loads after this file)
addEventListener('DOMContentLoaded', () => {
  if (typeof gmStart !== 'function') return;
  const _st = gmStart; gmStart = function(g){ const x = _st.apply(this, arguments); try {
    if (g && fsSheetOf(g) && !$('#gmFs')) document.body.insertAdjacentHTML('beforeend', `<button class="gm-calcbtn gm-fsbtn" id="gmFs" data-fs="${esc(g.id)}" title="Formula sheet (Alt+S)" aria-label="Formula sheet"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 3.5h11l3 3V20.5H5z"/><path d="M8.5 9h3M10 7.5v3M8.5 15h3M13.5 8.5l3 3M16.5 8.5l-3 3M13.5 15h3"/></svg></button>`);
  } catch(err){ console.error(err); } return x; };
  const _en = gmEnd; gmEnd = function(){ const b = $('#gmFs'); if (b) b.remove(); if (!fsEl.hidden) fsClose(); return _en.apply(this, arguments); };
});
