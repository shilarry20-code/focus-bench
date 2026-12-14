/* ---- Formula sheets. A guide can have a section headed "Formula sheet" (one for the whole guide, or one per unit, or
   "Formula sheet: Ratios"). It isn't shown in the guide's text: a Formula sheet button (or Alt+S) pulls it up in a window
   you can drag around and resize, on the guide, in its quizzes, in its games and on the Focus page. A guide without one
   gets a sheet made of its "> Formula:" boxes, grouped by unit. You can also add pictures (a photo of the sheet your
   class gives you, a screenshot): they're shrunk, kept with the guide (g.fsImgs) and sync with it. ---- */
const FS_HEAD = /^formula\s+sheet\b/i;
const FS_CACHE = {};
let FS = (() => { try { return Object.assign({x: null, y: null, w: 380, h: 460, zoom: 1}, store.get('fb.fs', {})); } catch(e){ return {x: null, y: null, w: 380, h: 460, zoom: 1}; } })();
FS.gid = null;
const fsSave = () => { try { store.set('fb.fs', {x: FS.x, y: FS.y, w: FS.w, h: FS.h, zoom: FS.zoom}); } catch(e){} };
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
    kids.forEach((n, i) => { if (n.parentNode !== root) return;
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
const fsImgs = g => (g && Array.isArray(g.fsImgs)) ? g.fsImgs : [];
const fsHas = g => !!g && (fsImgs(g).length > 0 || !!fsSheetOf(g));
const FS_MAX_PICS = 12;
const fsBtn = (gid, cls, label) => `<button class="${cls}" data-fs="${esc(gid)}" title="Formula sheet (Alt+S)">${label}</button>`;

// the floating window
const fsEl = (() => {
  const d = document.createElement('div'); d.id = 'fsheet'; d.className = 'fsheet'; d.hidden = true; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Formula sheet');
  d.innerHTML = `<div class="fs-head" id="fsHead"><b>Formula sheet</b><small class="fs-gt" id="fsGt"></small><span class="g-bar-sp"></span><label class="small-btn fs-add" title="Add your formula sheet: a picture or a PDF (or paste or drop one here)">+ Picture/PDF<input type="file" id="fsFile" accept="image/*,application/pdf,.pdf" multiple hidden></label><button class="calc-x" data-fsx aria-label="Close the formula sheet">×</button></div>
    <div class="fs-zoom" id="fsZoom" role="group" aria-label="Zoom" hidden><button class="small-btn" data-fsz="-1" aria-label="Zoom out" title="Zoom out (Ctrl + scroll works too)">−</button><button class="small-btn fs-zv" data-fsz="0" title="Fit to the window">100%</button><button class="small-btn" data-fsz="1" aria-label="Zoom in" title="Zoom in (Ctrl + scroll works too)">+</button></div>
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
// pictures first (a picture is usually the whole sheet), then the written sheet
function fsRender(){
  const g = guideById(FS.gid); if (!g) return;
  const pics = fsImgs(g), html = fsSheetOf(g);
  $('#fsGt').textContent = g.title;
  $('#fsZoom').hidden = !pics.length; fsEl.querySelector('.fs-zv').textContent = Math.round(FS.zoom * 100) + '%';
  $('#fsMd').innerHTML = (pics.length ? `<div class="fs-pics" style="--fsz:${FS.zoom}">${pics.map((p, k) => `<figure class="fs-pic"><img src="${p.src}" alt="Formula sheet picture ${k + 1}" draggable="false"><button class="fs-del" data-fsdel="${esc(p.id)}" aria-label="Remove picture ${k + 1}" title="Remove this picture">×</button></figure>`).join('')}</div>` : '')
    + html + (!pics.length && !html ? `<div class="fs-empty"><p><b>No formula sheet yet.</b></p><p>Add yours with <b>+ Picture/PDF</b> (a photo, a screenshot or a PDF; you can also paste or drop one here), or write a section headed “Formula sheet” in the guide.</p></div>` : '');
}
function fsOpen(gid){
  const g = guideById(gid); if (!g) return;
  FS.gid = gid; fsRender();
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
  head.addEventListener('pointerdown', e => { if (e.target.closest('button, label, input, a, select') || matchMedia('(max-width:640px)').matches) return; const r = fsEl.getBoundingClientRect(); d = {dx: e.clientX - r.left, dy: e.clientY - r.top}; head.setPointerCapture(e.pointerId); fsEl.classList.add('drag'); });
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
  if (!md){ const g = typeof gView !== 'undefined' && guideById(gView); if (g && pr) pr.insertAdjacentHTML('beforebegin', fsBtn(g.id, 'small-btn', 'Formula sheet')); return; }
  const g = guideById(md.dataset.gid); if (!g) return;
  const {html, ids} = fsBuild(md);
  ids.forEach(id => { const a = document.querySelector(`#guidesBody .g-toc [data-gh="${id}"]`); if (a) a.remove(); });
  FS_CACHE[g.id] = {key: `${g.updated || 0}:${(g.body || '').length}:${typeof katex !== 'undefined'}`, html};
  if (pr) pr.insertAdjacentHTML('beforebegin', fsBtn(g.id, 'small-btn', 'Formula sheet'));
  if (!fsEl.hidden && FS.gid === g.id) fsRender();
}
// the Focus page's copy of the guide
{ const _s = renderGuideSlot; renderGuideSlot = function(){ const x = _s.apply(this, arguments); try {
  const md = document.querySelector('#guideSlot .g-slot-md'); if (md){ const {html} = fsBuild(md), gid = md.dataset.gid;
    if (html || fsImgs(guideById(gid)).length){ const o = document.querySelector('#guideSlot [data-gs="open"]'); o && o.insertAdjacentHTML('beforebegin', fsBtn(gid, 'link-btn', 'Formulas')); } }
  } catch(err){ console.error(err); } return x; }; }
// a quiz in progress (the button is always there, so you can open the sheet or add a picture of one mid-quiz)
{ const _q = renderQuizRun; renderQuizRun = function(){ const x = _q.apply(this, arguments); try {
  if (QR && guideById(QR.gid)){ const bar = document.querySelector('#guidesBody .g-bar'); bar && bar.insertAdjacentHTML('beforeend', '<span class="g-bar-sp"></span>' + fsBtn(QR.gid, 'small-btn', 'Formula sheet')); }
  } catch(err){ console.error(err); } return x; }; }
// games: a button in the corner, next to the calculator (games.js loads after this file)
addEventListener('DOMContentLoaded', () => {
  if (typeof gmStart !== 'function') return;
  const _st = gmStart; gmStart = function(g){ const x = _st.apply(this, arguments); try {
    if (g && !$('#gmFs')) document.body.insertAdjacentHTML('beforeend', `<button class="gm-calcbtn gm-fsbtn" id="gmFs" data-fs="${esc(g.id)}" title="Formula sheet (Alt+S)" aria-label="Formula sheet"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 3.5h11l3 3V20.5H5z"/><path d="M8.5 9h3M10 7.5v3M8.5 15h3M13.5 8.5l3 3M16.5 8.5l-3 3M13.5 15h3"/></svg></button>`);
  } catch(err){ console.error(err); } return x; };
  const _en = gmEnd; gmEnd = function(){ const b = $('#gmFs'); if (b) b.remove(); if (!fsEl.hidden) fsClose(); return _en.apply(this, arguments); };
});

/* ---- pictures: shrunk so they stay small enough to save and sync (longest side 1800px, JPEG), on a white background ---- */
// a drawn page or picture as a small JPEG: about 650 KB at most
function fsJpeg(c){ let q = .86, src = c.toDataURL('image/jpeg', q); while (src.length > 650000 && q > .5){ q -= .08; src = c.toDataURL('image/jpeg', q); } return {src, w: c.width, h: c.height}; }
// PDFs: each page becomes a picture. pdf.js (assets/pdfjs, Apache 2.0) loads only the first time you add one.
let fsPdfLib = null;
function fsLoadPdf(){
  if (fsPdfLib) return fsPdfLib;
  return fsPdfLib = new Promise((res, rej) => {
    if (window.pdfjsLib) return res(window.pdfjsLib);
    const sc = document.createElement('script'); sc.src = 'assets/pdfjs/pdf.min.js';
    sc.onload = () => { try { window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'assets/pdfjs/pdf.worker.min.js'; res(window.pdfjsLib); } catch(e){ rej(e); } };
    sc.onerror = () => { fsPdfLib = null; rej(new Error('pdf.js did not load')); }; document.head.appendChild(sc);
  });
}
async function fsPdfPages(file, max){
  const lib = await fsLoadPdf(), doc = await lib.getDocument({data: new Uint8Array(await file.arrayBuffer())}).promise, out = [];
  for (let n = 1; n <= Math.min(doc.numPages, max); n++){
    const page = await doc.getPage(n), v1 = page.getViewport({scale: 1}), vp = page.getViewport({scale: Math.min(3, 2000 / Math.max(v1.width, v1.height))});
    const c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height); const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
    await page.render({canvasContext: x, viewport: vp}).promise; out.push(fsJpeg(c));
  }
  return {pages: out, total: doc.numPages};
}
function fsShrink(file){
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => { URL.revokeObjectURL(url);
      const k = Math.min(1, 1800 / Math.max(img.naturalWidth, img.naturalHeight)), w = Math.max(1, Math.round(img.naturalWidth * k)), h = Math.max(1, Math.round(img.naturalHeight * k));
      const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
      x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(img, 0, 0, w, h);
      res(fsJpeg(c)); };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('unreadable')); };
    img.src = url;
  });
}
async function fsAddPics(files){
  const g = guideById(FS.gid); if (!g) return;
  const isPdf = f => f.type === 'application/pdf' || /\.pdf$/i.test(f.name || '');
  const list = [...files].filter(f => f && (/^image\//.test(f.type) || isPdf(f))); if (!list.length){ toast('That isn’t a picture or a PDF.'); return; }
  let room = FS_MAX_PICS - fsImgs(g).length; if (room <= 0){ toast(`A formula sheet holds up to ${FS_MAX_PICS} pages. Remove one first.`); return; }
  let added = 0, cut = false;
  const put = p => { (g.fsImgs || (g.fsImgs = [])).push({id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), ...p, at: Date.now()}); added++; room--; };
  for (const f of list){
    if (room <= 0){ cut = true; break; }
    if (isPdf(f)){
      toast('Reading your PDF…');
      try { const {pages, total} = await fsPdfPages(f, room); pages.forEach(put); if (total > pages.length) cut = true; }
      catch(e){ console.error(e); toast('Couldn’t read that PDF. If it has a password, save a copy without one, or add screenshots of it.'); }
    } else {
      try { put(await fsShrink(f)); } catch(e){ toast('Couldn’t read that picture. Try a JPG or PNG.'); }
    }
  }
  if (!added) return;
  toast(cut ? `Added ${added} page${added === 1 ? '' : 's'}. A formula sheet holds up to ${FS_MAX_PICS}.` : `Added ${added} page${added === 1 ? '' : 's'} to your formula sheet.`);
  g.updated = Date.now(); saveGuides(); fsRender(); fsRefreshButtons();
}
function fsDelPic(id, btn){
  if (!btn.dataset.sure){ btn.dataset.sure = 1; btn.textContent = 'Remove?'; btn.classList.add('sure'); setTimeout(() => { if (btn.isConnected){ delete btn.dataset.sure; btn.textContent = '×'; btn.classList.remove('sure'); } }, 3000); return; }
  const g = guideById(FS.gid); if (!g) return;
  g.fsImgs = fsImgs(g).filter(p => p.id !== id); g.updated = Date.now(); saveGuides(); fsRender(); fsRefreshButtons();
}
// after a picture is added or removed, quizzes and the Focus page show (or drop) their button
function fsRefreshButtons(){
  try { if (typeof QR !== 'undefined' && QR && !$('#page-guides').hidden && !document.querySelector('#guidesBody .g-bar [data-fs]')) renderQuizRun(); } catch(e){}
  try { renderGuideSlot(); } catch(e){}
}
$('#fsFile').addEventListener('change', e => { const f = e.target.files; if (f && f.length) fsAddPics(f); e.target.value = ''; });
fsEl.addEventListener('click', e => {
  const d = e.target.closest('[data-fsdel]'); if (d){ fsDelPic(d.dataset.fsdel, d); return; }
  const z = e.target.closest('[data-fsz]'); if (z){ const d = +z.dataset.fsz; fsZoom(d ? FS.zoom * (d > 0 ? 1.25 : .8) : 1); }
});
fsEl.addEventListener('dragover', e => { if ([...(e.dataTransfer.types || [])].includes('Files')){ e.preventDefault(); fsEl.classList.add('drop'); } });
fsEl.addEventListener('dragleave', e => { if (!fsEl.contains(e.relatedTarget)) fsEl.classList.remove('drop'); });
fsEl.addEventListener('drop', e => { e.preventDefault(); fsEl.classList.remove('drop'); if (e.dataTransfer.files.length) fsAddPics(e.dataTransfer.files); });
// paste a screenshot while the sheet is open (unless you're typing somewhere else)
document.addEventListener('paste', e => {
  if (fsEl.hidden) return; const a = document.activeElement;
  if (a && !fsEl.contains(a) && (a.matches('input, textarea, [contenteditable=""], [contenteditable="true"]'))) return;
  const files = [...(e.clipboardData && e.clipboardData.files || [])].filter(f => /^image\//.test(f.type) || f.type === 'application/pdf');
  if (files.length){ e.preventDefault(); fsAddPics(files); }
});
// zoom: 100% fits the window's width; from 50% up to 500%. Ctrl + scroll (or a trackpad pinch) zooms around the pointer.
function fsZoom(z, cx, cy){
  const body = fsEl.querySelector('.fs-body'), pics = fsEl.querySelector('.fs-pics'); if (!pics) return;
  z = Math.max(.5, Math.min(5, Math.round(z * 100) / 100)); if (z === FS.zoom) return;
  const r = body.getBoundingClientRect(), px = cx != null ? cx - r.left : r.width / 2, py = cy != null ? cy - r.top : r.height / 2;
  const k = z / FS.zoom, top0 = pics.offsetTop, sx = body.scrollLeft + px, sy = body.scrollTop + py - top0;
  FS.zoom = z; pics.style.setProperty('--fsz', z); const v = fsEl.querySelector('.fs-zv'); if (v) v.textContent = Math.round(z * 100) + '%';
  body.scrollLeft = sx * k - px; body.scrollTop = Math.max(0, sy * k + top0 - py); fsSave();
}
fsEl.querySelector('.fs-body').addEventListener('wheel', e => {
  if (!e.ctrlKey || !e.target.closest('.fs-pics')) return; e.preventDefault();
  fsZoom(FS.zoom * Math.exp(-e.deltaY * .0025), e.clientX, e.clientY);
}, {passive: false});
// two fingers on a touch screen: pinch to zoom
(() => {
  const pts = new Map(); let d0 = 0, z0 = 1;
  const dist = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  const body = fsEl.querySelector('.fs-body');
  body.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch' || !e.target.closest('.fs-pics')) return; pts.set(e.pointerId, {x: e.clientX, y: e.clientY}); if (pts.size === 2){ d0 = dist(); z0 = FS.zoom; } });
  body.addEventListener('pointermove', e => { if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, {x: e.clientX, y: e.clientY});
    if (pts.size === 2 && d0){ const [a, b] = [...pts.values()]; fsZoom(z0 * dist() / d0, (a.x + b.x) / 2, (a.y + b.y) / 2); } });
  const up = e => { pts.delete(e.pointerId); if (pts.size < 2) d0 = 0; };
  body.addEventListener('pointerup', up); body.addEventListener('pointercancel', up);
})();
// drag the pictures to move around them (mouse or pen; on a touch screen one finger already scrolls)
(() => {
  const body = fsEl.querySelector('.fs-body'); let d = null;
  body.addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch' || e.button !== 0 || !e.target.closest('.fs-pics') || e.target.closest('button')) return;
    d = {x: e.clientX, y: e.clientY, l: body.scrollLeft, t: body.scrollTop, id: e.pointerId}; body.setPointerCapture(e.pointerId); body.classList.add('panning'); e.preventDefault();
  });
  body.addEventListener('pointermove', e => { if (!d || e.pointerId !== d.id) return; body.scrollLeft = d.l - (e.clientX - d.x); body.scrollTop = d.t - (e.clientY - d.y); });
  const end = e => { if (!d || e.pointerId !== d.id) return; d = null; body.classList.remove('panning'); };
  body.addEventListener('pointerup', end); body.addEventListener('pointercancel', end);
})();
