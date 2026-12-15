/* ---------- Look up a word in context ----------
   Double-click a word anywhere in the app (or press and hold it on a phone) and a small Search definition button
   shows above it. Pressing it opens a card with the word's meaning as it's used in that sentence:
   - With a Gemini key (Settings → chat), Gemini reads the sentence around the word and says what it means there.
   - The dictionary (the free Wiktionary-based dictionary API, no key needed) lists the word's meanings, and the one
     that best fits the sentence is put first and marked: the words around it are matched against each meaning's
     wording, examples and synonyms, and the word just before it (a, the, to, will…) hints whether it's used as a noun,
     verb or describing word.
   - A word the dictionary doesn't know (a name, a term) falls back to Wikipedia's summary.
   Results are kept for the visit, so looking the same word up again in the same sentence costs nothing. */
const DEF = {btn: null, card: null, sel: null, cache: new Map(), t: 0, seq: 0};
const DEF_STOP = new Set(('a an the and or but if then so of to in on at by for with from as is are was were be been being it its this that these those ' +
  'he she they we you i me my your his her their our them him us not no yes do does did done has have had can could will would should shall may might must ' +
  'there here what which who whom whose when where why how all any some each every more most much many such than too very just also only into over under ' +
  'about after before between through during out up down off again once own same other another both few nor one two').split(' '));
const defWords = s => (String(s).toLowerCase().match(/[a-z][a-z'’-]+/g) || []).map(w => w.replace(/[’']s$/, '').replace(/[’']/g, ''));
// a rough stem so "cells" matches "cell" and "dividing" matches "divide"
const defStem = w => w.length > 4 ? w.replace(/(ies|ied)$/, 'y').replace(/(ing|ed|es|s|ly)$/, '').replace(/e$/, '') : w;

// ---- what was selected, and the sentence around it ----
function defPick(){
  const s = getSelection(); if (!s || s.rangeCount !== 1 || s.isCollapsed) return null;
  const word = s.toString().trim().replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, '');
  if (!/^[A-Za-z][A-Za-z'’-]{0,39}$/.test(word)) return null;
  const r = s.getRangeAt(0), node = r.commonAncestorContainer, el = node.nodeType === 1 ? node : node.parentElement;
  if (!el || el.closest('input,textarea,select,[contenteditable=""],[contenteditable="true"],.dfb,.calc')) return null;
  const rect = r.getBoundingClientRect(); if (!rect.width && !rect.height) return null;
  // the block the word sits in: its text before and after the word, cut back to the sentence (about 220 letters each way)
  const block = el.closest('p,li,td,th,dd,dt,h1,h2,h3,h4,h5,h6,blockquote,label,figcaption,.dfp-say') || el.closest('div,section,article') || el;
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
    DEF.btn.addEventListener('click', () => { const p = DEF.sel; defHideBtn(); if (p) defOpen(p); });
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

// Google's AI Mode, asked about the word in its own sentence. Google won't show inside another site,
// so it opens in a small pop-up window beside the page (a new tab on phones or if pop-ups are blocked).
function defGoogleUrl(p){
  const line = (p.before + p.word + p.after).replace(/\s+/g, ' ').trim().slice(0, 300);
  return 'https://www.google.com/search?udm=50&q=' + encodeURIComponent(`What does "${p.word}" mean in this sentence: "${line}"`);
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

// ---- the card ----
function defClose(){ if (DEF.card){ DEF.card.remove(); DEF.card = null; } DEF.seq++; }
document.addEventListener('keydown', e => { if (e.key === 'Escape' && DEF.card) defClose(); });
document.addEventListener('pointerdown', e => { if (DEF.card && !DEF.card.contains(e.target) && !(DEF.btn && DEF.btn.contains(e.target))) defClose(); }, true);
function defOpen(p){
  defClose(); const seq = ++DEF.seq;
  const c = DEF.card = document.createElement('div'); c.className = 'dfp'; c.setAttribute('role', 'dialog'); c.setAttribute('aria-label', 'Definition of ' + p.word);
  const say = `${esc(p.before)}<b>${esc(p.word)}</b>${esc(p.after)}`;
  c.innerHTML = `<div class="dfp-head"><b class="dfp-word">${esc(p.word)}</b><span class="dfp-ph"></span><button class="dfp-x" type="button" aria-label="Close">×</button></div>
    <div class="dfp-body"><p class="dfp-say">“${say.trim()}”</p><div class="dfp-here"><p class="dfp-wait">Looking it up…</p></div><div class="dfp-list"></div></div>
    <div class="dfp-foot"><a class="dfp-web" target="_blank" rel="noopener" href="${defGoogleUrl(p)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.2 6.3 6.3 2.2-6.3 2.2L12 19.5l-2.2-6.3L3.5 11l6.3-2.2z"/><path d="M19 15.5l.9 2.6 2.6.9-2.6.9-.9 2.6-.9-2.6-2.6-.9 2.6-.9z"/></svg>Ask Google</a><span class="dfp-src"></span></div>`;
  c.querySelector('.dfp-web').onclick = e => { if (defGooglePopup(e.currentTarget.href)) e.preventDefault(); };
  c.querySelector('.dfp-x').onclick = defClose;
  document.body.appendChild(c);
  // under the word if there's room, otherwise above it; a bottom sheet on phones (css)
  const w = c.offsetWidth, h = c.offsetHeight, r = p.rect;
  let x = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)), y = r.bottom + 10;
  if (y + Math.max(h, 260) > innerHeight - 8) y = Math.max(8, r.top - Math.max(h, 260) - 10);
  c.style.left = x + 'px'; c.style.top = y + 'px';
  getSelection().removeAllRanges();
  defLookup(p).then(res => { if (seq === DEF.seq && DEF.card === c) defFill(c, p, res); });
}

// ---- the lookups ----
async function defDict(word){
  const k = 'd:' + word.toLowerCase(); if (DEF.cache.has(k)) return DEF.cache.get(k);
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 12000);
  let out = null;
  try {
    const r = await fetch('https://api.dictionaryapi.dev/api/v2/entries/en/' + encodeURIComponent(word.toLowerCase()), {signal: ctl.signal});
    if (r.status === 404) out = []; else if (r.ok) out = await r.json();
  } catch(e){ out = null; }
  finally { clearTimeout(t); }
  if (out) DEF.cache.set(k, out);
  return out;   // null: couldn't reach it; []: no such word
}
// other forms to try when the word as written isn't in the dictionary (cells → cell, divided → divide, studies → study)
function defForms(w){
  w = w.toLowerCase().replace(/[’']s$/, '');
  const f = [w];
  if (/ies$/.test(w)) f.push(w.slice(0, -3) + 'y');
  if (/es$/.test(w)) f.push(w.slice(0, -2));
  if (/s$/.test(w)) f.push(w.slice(0, -1));
  if (/ied$/.test(w)) f.push(w.slice(0, -3) + 'y');
  if (/ed$/.test(w)){ f.push(w.slice(0, -2), w.slice(0, -1)); if (/(.)\1ed$/.test(w)) f.push(w.slice(0, -3)); }
  if (/ing$/.test(w)){ f.push(w.slice(0, -3), w.slice(0, -3) + 'e'); if (/(.)\1ing$/.test(w)) f.push(w.slice(0, -4)); }
  if (/ly$/.test(w)) f.push(w.slice(0, -2));
  return [...new Set(f)].filter(x => x.length > 1);
}
async function defWiki(word){
  const k = 'w:' + word; if (DEF.cache.has(k)) return DEF.cache.get(k);
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 12000);
  let out = null;
  try {
    const r = await fetch('https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(word), {signal: ctl.signal});
    if (r.ok){ const j = await r.json(); if (j.extract && j.type !== 'disambiguation') out = {title: j.title, text: j.extract, url: j.content_urls && j.content_urls.desktop && j.content_urls.desktop.page}; }
  } catch(e){}
  finally { clearTimeout(t); }
  DEF.cache.set(k, out); return out;
}
// Gemini reads the sentence and says what the word means there (only with a key, and only while a model has free requests left)
async function defGemini(p){
  if (typeof GEM === 'undefined' || !GEM.key || typeof GEMINI_MODELS === 'undefined') return null;
  const k = `g:${p.word}|${p.before}|${p.after}`; if (DEF.cache.has(k)) return DEF.cache.get(k);
  const prompt = `A student double-clicked the word "${p.word}" while reading this passage:\n\n${p.before}[${p.word}]${p.after}\n\n` +
    `Say what "${p.word}" means as it is used in this passage, in plain words a student would understand (one or two sentences). ` +
    `If it is part of a phrase here (like "take off" or "in vitro"), explain the phrase. Also give its part of speech as used here, and its dictionary form (for example "divide" for "dividing").`;
  const schema = {type: 'OBJECT', properties: {meaning: {type: 'STRING'}, partOfSpeech: {type: 'STRING'}, base: {type: 'STRING'}}, required: ['meaning']};
  for (const model of GEMINI_MODELS.filter(m => !modelOut(m))){
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 20000);
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {method: 'POST', signal: ctl.signal,
        headers: {'Content-Type': 'application/json', 'x-goog-api-key': GEM.key},
        body: JSON.stringify({contents: [{role: 'user', parts: [{text: prompt}]}], generationConfig: {temperature: .2, maxOutputTokens: 400, responseMimeType: 'application/json', responseSchema: schema}})});
      const raw = await r.text();
      if (r.status !== 429) countRequest(model);
      if (r.status === 429){ if (/per ?day|PerDay|daily/i.test(raw)){ GEM.out = GEM.out || {}; GEM.out[model] = ptResetAt(); saveAI(); } continue; }
      if (!r.ok){ if (r.status === 404 || r.status >= 500) continue; break; }
      const j = JSON.parse(raw), cand = j.candidates && j.candidates[0];
      const txt = cand && cand.content && cand.content.parts ? cand.content.parts.filter(x => !x.thought).map(x => x.text || '').join('') : '';
      let o = null; try { o = JSON.parse(txt); } catch(e){ const m = txt.match(/\{[\s\S]*\}/); if (m) try { o = JSON.parse(m[0]); } catch(e2){} }
      saveAI();
      if (o && o.meaning){ DEF.cache.set(k, o); return o; }
    } catch(e){ break; }
    finally { clearTimeout(t); }
  }
  saveAI(); return null;
}
// what the word just before it says about how it's used
function defGuessPos(p){
  const prev = (p.before.toLowerCase().match(/([a-z]+)[^a-z]*$/) || [])[1] || '', w = p.word.toLowerCase();
  if (/^(a|an|the|this|that|these|those|my|your|his|her|its|our|their|some|any|each|every|no|of)$/.test(prev)) return ['noun', 'adjective'];
  if (/^(to|will|would|can|could|should|shall|may|might|must|did|does|do|don|didn|cannot)$/.test(prev)) return ['verb'];
  if (/^(very|so|too|quite|rather|more|most|less|least)$/.test(prev)) return ['adjective', 'adverb'];
  if (/^(is|are|was|were|be|been|being|am|has|have|had)$/.test(prev) && /(ing|ed)$/.test(w)) return ['verb', 'adjective'];
  if (/^(is|are|was|were|be|been|seems|seem|became|become|looks)$/.test(prev)) return ['adjective', 'noun'];
  if (/ly$/.test(w)) return ['adverb'];
  return [];
}
async function defLookup(p){
  const gem = defGemini(p);
  let entries = null, found = '', offline = false;
  for (const f of defForms(p.word)){
    const d = await defDict(f);
    if (d === null){ offline = true; break; }
    if (d.length){ entries = d; found = f; break; }
  }
  const g = await gem;
  // Gemini's dictionary form can find what the endings missed ("went" → "go")
  if (!entries && !offline && g && g.base && !defForms(p.word).includes(g.base.toLowerCase())){ const d = await defDict(g.base); if (d && d.length){ entries = d; found = g.base.toLowerCase(); } }
  // the senses, each scored against the sentence
  const ctx = new Set(defWords(p.before + ' ' + p.after).filter(w => !DEF_STOP.has(w) && w !== p.word.toLowerCase()).map(defStem));
  const pos = g && g.partOfSpeech ? [String(g.partOfSpeech).toLowerCase().split(/[^a-z]/)[0]] : defGuessPos(p);
  const senses = []; let phon = '';
  for (const e of entries || []){
    if (!phon) phon = e.phonetic || ((e.phonetics || []).find(x => x.text) || {}).text || '';
    for (const m of e.meanings || []) (m.definitions || []).forEach((d, i) => {
      const words = defWords([d.definition, d.example, ...(d.synonyms || []), ...(i === 0 ? m.synonyms || [] : [])].join(' ')).filter(w => !DEF_STOP.has(w)).map(defStem);
      const hits = [...new Set(words)].filter(w => ctx.has(w)).length;
      const posHit = pos.length && pos.includes(m.partOfSpeech) ? (pos[0] === m.partOfSpeech ? 1.6 : 1) : 0;
      // a match on the Gemini meaning's own words counts too, so the dictionary sense Gemini meant gets marked
      const gemHits = g ? [...new Set(words)].filter(w => defWords(g.meaning).filter(x => !DEF_STOP.has(x)).map(defStem).includes(w)).length : 0;
      senses.push({pos: m.partOfSpeech, def: d.definition, ex: d.example, score: hits * 1.2 + posHit + gemHits * .8 - senses.length * .04});
    });
  }
  const order = [...senses].sort((a, b) => b.score - a.score);
  const wiki = !senses.length && !offline ? await defWiki(p.word.length > 2 && /^[A-Z]/.test(p.word) ? p.word : found || p.word) : null;
  return {gem: g, senses: order, best: order.length && order[0].score > .5 ? order[0] : null, found, phon, wiki, offline, src: entries && entries[0] && entries[0].sourceUrls && entries[0].sourceUrls[0]};
}
function defFill(c, p, res){
  const here = c.querySelector('.dfp-here'), list = c.querySelector('.dfp-list'), src = c.querySelector('.dfp-src');
  c.querySelector('.dfp-ph').textContent = res.phon || '';
  if (res.found && res.found !== p.word.toLowerCase()) c.querySelector('.dfp-word').insertAdjacentHTML('afterend', `<small class="dfp-base">from ${esc(res.found)}</small>`);
  const sense = s => `<li><i>${esc(s.pos)}</i> ${esc(s.def)}${s.ex ? `<span class="dfp-ex">“${esc(s.ex)}”</span>` : ''}</li>`;
  if (res.gem){
    here.innerHTML = `<div class="dfp-l">Meaning here</div><p class="dfp-mean">${res.gem.partOfSpeech ? `<i>${esc(res.gem.partOfSpeech)}</i> ` : ''}${esc(res.gem.meaning)}</p><small class="dfp-by">Gemini read the sentence to pick this meaning.</small>`;
  } else if (res.best){
    here.innerHTML = `<div class="dfp-l">Best fit for this sentence</div><ul class="dfp-sense dfp-top">${sense(res.best)}</ul>`;
  } else if (res.senses.length){
    here.innerHTML = `<div class="dfp-l">Meanings</div><ul class="dfp-sense dfp-top">${sense(res.senses[0])}</ul><small class="dfp-by">The sentence didn’t point to one meaning, so the most common one is first.</small>`;
  } else if (res.wiki){
    here.innerHTML = `<div class="dfp-l">From Wikipedia: ${esc(res.wiki.title)}</div><p class="dfp-mean">${esc(res.wiki.text)}</p>`;
    if (res.wiki.url) src.innerHTML = `<a href="${esc(res.wiki.url)}" target="_blank" rel="noopener">Wikipedia</a>`;
  } else {
    here.innerHTML = `<p class="dfp-none">${res.offline ? 'Couldn’t reach the dictionary. Check your connection and try again.' : `The dictionary doesn’t have “${esc(p.word)}”. Ask Google below to look it up.`}</p>`;
  }
  const rest = res.gem ? res.senses : res.senses.slice(1);
  if (rest.length) list.innerHTML = `<details${res.gem ? ' open' : ''}><summary>${res.gem ? 'Dictionary meanings' : 'Other meanings'} (${rest.length})</summary><ul class="dfp-sense">${rest.slice(0, 12).map(sense).join('')}</ul></details>`;
  if (res.senses.length) src.innerHTML = res.src ? `Dictionary: <a href="${esc(res.src)}" target="_blank" rel="noopener">Wiktionary</a>` : 'Dictionary: Wiktionary';
}
