/* ---------- Look up a word in context ----------
   Double-click a word anywhere in the app (or press and hold it on a phone) and a small Search definition button
   shows above it. Pressing it opens a Google search for the word in its own sentence, in a small pop-up window
   beside the app (a new tab on phones or when pop-ups are blocked). Nothing here uses Gemini. */
const DEF = {btn: null, sel: null, t: 0};

// ---- what was selected, and the sentence around it ----
function defPick(){
  const s = getSelection(); if (!s || s.rangeCount !== 1 || s.isCollapsed) return null;
  const word = s.toString().trim().replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, '');
  if (!/^[A-Za-z][A-Za-z'’-]{0,39}$/.test(word)) return null;
  const r = s.getRangeAt(0), node = r.commonAncestorContainer, el = node.nodeType === 1 ? node : node.parentElement;
  if (!el || el.closest('input,textarea,select,[contenteditable=""],[contenteditable="true"],.dfb,.calc')) return null;
  const rect = r.getBoundingClientRect(); if (!rect.width && !rect.height) return null;
  // the block the word sits in: its text before and after the word, cut back to the sentence (about 220 letters each way)
  const block = el.closest('p,li,td,th,dd,dt,h1,h2,h3,h4,h5,h6,blockquote,label,figcaption') || el.closest('div,section,article') || el;
  let before = '', after = '';
  try {
    const a = document.createRange(); a.selectNodeContents(block); a.setEnd(r.startContainer, r.startOffset); before = a.toString();
    const b = document.createRange(); b.selectNodeContents(block); b.setStart(r.endContainer, r.endOffset); after = b.toString();
  } catch(e){}
  before = before.replace(/\s+/g, ' ').slice(-400); after = after.replace(/\s+/g, ' ').slice(0, 400);
  const cut = before.search(/[.!?]\s+[^.!?]*$/); if (cut >= 0 && before.length - cut < 260) before = before.slice(cut + 1);
  const end = after.search(/[.!?](\s|$)/); if (end >= 0) after = after.slice(0, end + 1);
  before = before.slice(-220).trimStart(); after = after.slice(0, 220).trimEnd();
  return {word, before, after, rect};
}

// ---- the Search definition button ----
function defShowBtn(p){
  if (!DEF.btn){
    DEF.btn = document.createElement('button'); DEF.btn.className = 'dfb'; DEF.btn.type = 'button';
    DEF.btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9 8h7M9 12h5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>Search definition';
    // mousedown keeps the selection from being cleared before the click lands
    DEF.btn.addEventListener('mousedown', e => e.preventDefault());
    DEF.btn.addEventListener('click', () => { const p = DEF.sel; defHideBtn(); if (p) defGoogleOpen(p); });
    document.body.appendChild(DEF.btn);
  }
  DEF.sel = p; const b = DEF.btn; b.hidden = false;
  const w = b.offsetWidth || 170, h = b.offsetHeight || 36;
  // on a phone the system's own copy menu sits above the word, so the button goes below it
  const below = matchMedia('(pointer:coarse)').matches;
  let x = p.rect.left + p.rect.width / 2 - w / 2, y = below ? p.rect.bottom + 10 : p.rect.top - h - 8;
  if (y < 6) y = p.rect.bottom + 8;
  if (y + h > innerHeight - 6) y = p.rect.top - h - 8;
  x = Math.max(6, Math.min(innerWidth - w - 6, x));
  b.style.left = x + 'px'; b.style.top = y + 'px';
}
function defHideBtn(){ if (DEF.btn) DEF.btn.hidden = true; DEF.sel = null; }
document.addEventListener('selectionchange', () => {
  clearTimeout(DEF.t);
  // wait for the selection to settle (a drag, a long press) before showing the button
  DEF.t = setTimeout(() => { const p = defPick(); if (p) defShowBtn(p); else defHideBtn(); }, 250);
});
addEventListener('scroll', defHideBtn, true);
addEventListener('resize', defHideBtn);

// A Google search for the word in its own sentence. Google won't show inside another site,
// so it opens in a small pop-up window beside the page (a new tab on phones or if pop-ups are blocked).
function defGoogleUrl(p){
  const line = (p.before + p.word + p.after).replace(/\s+/g, ' ').trim().slice(0, 300);
  return 'https://www.google.com/search?q=' + encodeURIComponent(`What does "${p.word}" mean in this sentence: "${line}"`);
}
function defGooglePopup(url){
  if (matchMedia('(pointer:coarse)').matches) return false;
  const w = Math.min(560, screen.availWidth - 40), h = Math.min(820, screen.availHeight - 40);
  const left = (screen.availLeft || 0) + screen.availWidth - w - 20, top = (screen.availTop || 0) + 20;
  const win = window.open(url, 'fbGoogleDef', `popup,width=${w},height=${h},left=${left},top=${top}`);
  if (!win) return false;
  try { win.focus(); } catch (e) {}
  return true;
}
function defGoogleOpen(p){
  const url = defGoogleUrl(p);
  if (!defGooglePopup(url)) window.open(url, '_blank', 'noopener');
  getSelection().removeAllRanges();
}
