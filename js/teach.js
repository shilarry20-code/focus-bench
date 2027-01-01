/* ---- Teacher mode: learn by teaching. Your AI writes a "teaching set" (a student's questions, some built on a wrong idea,
   with a hidden answer key), you answer them in the app like you're explaining to a person, then copy the results to
   your AI to be graded, and import its results block back. Nothing here calls an AI itself. ---- */

const TEACH_FORMAT = `---
teach: Operating systems
---
1. I missed class. What does the kernel actually do?
Level: easy
Points: manages the hardware for every program; stays in memory the whole time the computer is on; decides which program runs next
Review: Operating systems, the kernel

2. Wait, so the kernel and the BIOS are the same thing, right?
Level: medium
Trap: The student is wrong. The BIOS is firmware that starts the computer; the kernel is the core of the operating system, loaded afterwards.
Points: the BIOS (or UEFI) runs first when the computer turns on; it hands off to the boot loader; the boot loader loads the kernel
Review: Booting`;

const TEACH_CLAUDE = `Make "teaching sets" I can import into my Focus Desk study app. I study by teaching: the app shows me a student's questions one at a time and I answer them as if I'm explaining to a real person, without notes. Use exactly this plain-text format, inside one code block (or as a .md file):

${TEACH_FORMAT}

Rules:
- Make one teaching set for each unit or chapter of the topic (or just one set if the topic is small), one after another, each starting with its own --- / teach: Title / --- block. Name each set after its unit or chapter.
- Write any math as LaTeX between $$ and $$ (for example $$\\frac{a}{b}$$ or $$x^2$$) so it shows as a real formula. Write money as plain text ($500), never inside $$.
- The student is someone learning this from me for the first time. Write every question in their voice, like a real person talking.
- Each set is a question bank: write as many numbered questions (1. 2. 3.) as it takes to cover everything in that unit, so a bigger unit gets more questions and a small one fewer. Every idea, term and connection in the unit should be asked about somewhere. Each session in the app draws a few questions from the bank, so the bank can be much bigger than one session.
- Ask about what the student really needs to understand, the things an expert in the subject would expect them to explain. Skip trivia (who discovered or named something, when, records, figures nothing depends on) unless knowing it is part of the subject, like the order of the main events in a history course.
- Give every question a "Level:" line: easy ("what is…?", "can you explain…?"), medium ("how does this connect to…?", "what's the difference between…?") or hard ("why…?", "why not just…?", "what would happen if…?"). Use all three levels in every set, roughly a third each.
- Make about one question in four a trap, at every level: the student states a common misconception as if it's true ("So X is just Y, right?"). Add a "Trap:" line saying what's wrong with it and what's actually true. A good answer corrects the student.
- Give every question a "Points:" line with the key points a good answer must include, separated by semicolons. This is the hidden answer key that I'm graded against, so make the points specific and complete.
- Every question must stand on its own (they're shown one at a time, in random order): if it's about a statement, table, scenario or set of numbers, put that inside the question itself. Never say "this statement" or "the one above" about something the question doesn't include.
- Give every question a "Review:" line saying exactly what to review if I get it wrong (chapter, section, or topic).
- No other text inside the code block.

The topic is: `;

const TEACH_STUDENTS = [[/skeptic|pushes? back|doubt/i, 'skeptic'], [/freshman|knows nothing|beginner|new to/i, 'freshman'], [/missed|classmate/i, 'classmate']];
const teachKind = s => (TEACH_STUDENTS.find(([re]) => re.test(s || '')) || [0, 'other'])[1];
const TEACH_FACE = {classmate: '🙋', freshman: '🤔', skeptic: '🧐', other: '🙋'};
const tid = () => 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

/* ---- reading teaching sets ---- */
function parseTeach(text){
  text = String(text || '').replace(/^﻿/, '').replace(/\r\n?/g, '\n');
  const {lines, blocks} = frontBlocks(text, /^teach$/);
  return blocks.map((b, k) => {
    const end = k + 1 < blocks.length ? blocks[k + 1].line : lines.length;
    // stop at a quiz block that follows (a guide file can carry both)
    let stop = end; for (let i = b.end; i < end; i++){ if (/^\s*---\s*$/.test(lines[i]) && /^\s*quiz\s*:/i.test(lines[i + 1] || '')){ stop = i; break; } }
    const qs = []; let cur = null, field = null;
    for (const raw of lines.slice(b.end, stop)){
      const line = raw.replace(/\*\*/g, ''); let m;
      if (!line.trim() || /^\s*(```|~~~)/.test(line)){ field = null; continue; }
      if ((m = line.match(/^\s*(?:Q(?:uestion)?\s*)?(\d+)\s*[.):]\s+(.*)$/i))){ cur = {id: qqid(), q: m[2].trim(), points: [], trap: '', review: ''}; qs.push(cur); field = 'q'; continue; }
      if (!cur) continue;
      if ((m = line.match(/^\s*(Points?|Key points?|Answer key|Must (?:say|include))\s*:\s*(.*)$/i))){ cur.points.push(...m[2].split(/\s*;\s*/).map(x => x.trim()).filter(Boolean)); field = 'points'; continue; }
      if ((m = line.match(/^\s*(Level|Difficulty)\s*:\s*(.*)$/i))){ const v = m[2].toLowerCase(); cur.lv = /hard|advanced|difficult|3/.test(v) ? 3 : /med|intermediate|2/.test(v) ? 2 : /easy|basic|beginner|1/.test(v) ? 1 : 0; field = null; continue; }
      if ((m = line.match(/^\s*(Trap|Misconception|Wrong idea)\s*:\s*(.*)$/i))){ cur.trap = m[2].trim(); field = 'trap'; continue; }
      if ((m = line.match(/^\s*(Review|Study|See)\s*:\s*(.*)$/i))){ cur.review = m[2].trim(); field = 'review'; continue; }
      if (field === 'points' && (m = line.match(/^\s*[-*•]\s+(.*)$/))){ cur.points.push(m[1].trim()); continue; }
      if (field === 'q') cur.q += '\n' + line.trim(); else if (field === 'trap' || field === 'review') cur[field] += ' ' + line.trim();
    }
    const set = {id: tid(), title: String(b.meta.teach || 'Teaching set').trim().slice(0, 120), student: String(b.meta.student || '').trim().slice(0, 120),
      qs: qs.filter(x => x.q.trim()), hist: [], created: Date.now()};
    const pk = String(b.meta.pick || '').trim().toLowerCase(); if (pk === 'all') set.pick = 0; else if (+pk > 0) set.pick = Math.min(50, Math.round(+pk));
    return set.qs.length ? set : null;
  }).filter(Boolean);
}
function teachToText(t){
  const out = ['---', `teach: ${t.title}`, ...(t.student ? [`student: ${t.student}`] : []), ...(t.pick != null ? [`pick: ${t.pick === 0 ? 'all' : t.pick}`] : []), '---'];
  t.qs.forEach((x, k) => { out.push('', `${k + 1}. ${x.q}`); if (x.lv) out.push(`Level: ${['', 'easy', 'medium', 'hard'][x.lv]}`); if (x.trap) out.push(`Trap: ${x.trap}`); if (x.points.length) out.push(`Points: ${x.points.join('; ')}`); if (x.review) out.push(`Review: ${x.review}`); });
  return out.join('\n') + '\n';
}
// where the first teaching set starts in a guide file, or -1
function teachStart(text){ const {lines, blocks} = frontBlocks(text, /^teach$/); return blocks.length ? lines.slice(0, blocks[0].line).join('\n').length + (blocks[0].line ? 1 : 0) : -1; }
const guideTeach = g => Array.isArray(g.teach) ? g.teach : (g.teach = []);
function addTeach(g, sets, replace){
  const have = guideTeach(g); let added = 0, updated = 0;
  sets.forEach(s => { const same = replace && have.find(x => x.title.toLowerCase() === s.title.toLowerCase());
    if (same){ const old = new Map(same.qs.map(x => [x.q.trim().toLowerCase(), x.id])); s.qs.forEach(x => { const id = old.get(x.q.trim().toLowerCase()); if (id) x.id = id; }); same.qs = s.qs; if (s.pick != null) same.pick = s.pick; updated++; } else { have.push(s); added++; } });
  g.updated = Date.now(); saveGuides(); return {added, updated};
}

/* ---- guide files carry their teaching sets, like quizzes (before or after them) ---- */
// each teaching set runs from its "teach:" block to the next quiz, teaching set or guide, wherever it sits in the file
function teachRegions(text){
  const {lines, blocks} = frontBlocks(text, /^(teach|quiz|title)$/), out = [];
  blocks.forEach((b, k) => { if (!('teach' in b.meta)) return; const end = k + 1 < blocks.length ? blocks[k + 1].line : lines.length;
    out.push({from: lines.slice(0, b.line).join('\n').length + (b.line ? 1 : 0), to: end >= lines.length ? text.length : lines.slice(0, end).join('\n').length + 1}); });
  return out;
}
{
  const _parse = parseGuides;
  parseGuides = function(text, fileName){
    text = String(text || '').replace(/^﻿/, '').replace(/\r\n?/g, '\n');
    if (/^\s*[\[{]/.test(text)) return _parse.call(this, text, fileName);
    const regs = teachRegions(text); if (!regs.length) return _parse.call(this, text, fileName);
    // which guide each set belongs to: the last guide header ("title:") above it
    const heads = []; const fm = /(^|\n)---[ \t]*\n([\s\S]*?)\n---[ \t]*(\n|$)/g; let m;
    while ((m = fm.exec(text))){ if (/^\s*title\s*:/mi.test(m[2]) && !/^\s*teach\s*:/mi.test(m[2])) heads.push(m.index + m[1].length); }
    let rest = '', at = 0; const owned = regs.map(r => ({sets: parseTeach(text.slice(r.from, r.to)), k: heads.filter(h => h <= r.from).length - 1}));
    regs.forEach(r => { rest += text.slice(at, r.from); at = r.to; }); rest += text.slice(at);
    const list = _parse.call(this, rest, fileName);
    owned.forEach(o => { const g = list[Math.max(0, Math.min(list.length - 1, o.k))]; if (g) g.teach = [...(g.teach || []), ...o.sets]; });
    return list;
  };
  const _toMd = guideToMd;
  guideToMd = function(g){ return _toMd.apply(this, arguments) + guideTeach(g).map(t => '\n' + teachToText(t)).join(''); };
  const _imp = importGuides;
  importGuides = function(list, replace){
    const sets = new Map(list.map(g => [g, g.teach || []]));
    const r = _imp.apply(this, arguments);
    // a guide that replaced an existing one hands its teaching sets to it
    list.forEach(g => { const t = sets.get(g); if (!t.length || GUIDES.includes(g)) return;
      const home = GUIDES.find(x => x.title.toLowerCase() === g.title.toLowerCase() && (x.cls || '').toLowerCase() === (g.cls || '').toLowerCase()); if (home) addTeach(home, t, true); });
    return r;
  };
}

/* ---- the Teach tab ---- */
function teachBest(t){ const s = (t.hist || []).map(h => h.score).filter(v => v != null); return s.length ? Math.max(...s) : null; }
function teachPage(g){
  const sets = guideTeach(g), runs = sets.reduce((n, t) => n + (t.hist || []).length, 0);
  const card = t => {
    const h = t.hist || [], best = teachBest(t), last = h.length ? h[h.length - 1] : null, traps = t.qs.filter(x => x.trap).length;
    return `<div class="card g-qz-card tc-card"><div class="g-qz-info"><b>${esc(t.title)}${best != null && best >= 80 ? ' <span class="tc-taught">Taught ✓</span>' : ''}</b>
      <small>${[t.qs.length > teachPer(t) ? `Bank of ${t.qs.length} questions · ${teachPer(t)} per session` : `${t.qs.length} question${t.qs.length === 1 ? '' : 's'}`, traps ? `${traps} with a wrong idea to correct` : '', h.length ? `taught ${h.length} time${h.length === 1 ? '' : 's'}` : 'not taught yet', last ? agoText(last.at) : ''].filter(Boolean).join(' · ')}</small>
      ${t.qs.length > teachPer(t) && h.length ? `<small>${t.qs.filter(x => t.st && t.st[x.id]).length} of ${t.qs.length} asked so far${t.st && t.qs.some(x => t.st[x.id] && t.st[x.id].weak) ? ` · ${t.qs.filter(x => t.st[x.id] && t.st[x.id].weak).length} to come back to` : ''}</small>` : ''}
      ${last && last.score == null ? `<small class="tc-pend">Last session isn’t graded yet. Open History to copy the results to your AI.</small>` : ''}</div>
    ${best != null ? `<div class="g-qz-scores"><span><b class="${best >= 80 ? 'pos' : ''}">${pctText(best)}</b><small>best</small></span><span><b>${pctText(h.filter(x => x.score != null).slice(-1)[0]?.score)}</b><small>last graded</small></span></div><span class="bar2 g-qz-bar"><i style="width:${best}%"></i></span>` : ''}
    <div class="g-qz-btns"><button class="small-btn accent" data-tc="start" data-t="${t.id}">${h.length ? 'Teach again' : 'Start teaching'}</button>${h.length ? `<button class="small-btn" data-tc="hist" data-t="${t.id}">History</button>` : ''}<button class="small-btn" data-tc="export" data-t="${t.id}">Export</button><button class="small-btn" data-tc="del" data-t="${t.id}">Delete</button></div></div>`;
  };
  return `<div class="g-qz-page tc-page">
    <div class="g-qz-top">${sets.length ? `<div class="pf-kv g-qz-sum"><span><b>${sets.length}</b><small>teaching set${sets.length === 1 ? '' : 's'}</small></span><span><b>${runs}</b><small>session${runs === 1 ? '' : 's'}</small></span></div>` : '<span class="g-bar-sp"></span>'}
      <div class="g-qz-new"><button class="small-btn" data-tc="impres">Import results</button><button class="small-btn accent" data-tc="import">Import teaching set</button></div></div>
    <div class="card tc-how"><b>Learn it by teaching it.</b> A student asks you questions and you explain, without looking at the guide. Some students believe something wrong, so watch for it and correct them. When you’re done, <b>Copy results</b> and paste them into your AI to get graded, then <b>Import results</b> with what it gives back.</div>
    ${sets.length ? `<div class="g-qz-grid">${sets.map(card).join('')}</div>`
      : `<div class="card g-empty"><b>No teaching sets yet</b><p>Ask your AI to make them: <b>Import teaching set</b> has instructions you can copy straight to it, with your topic added at the end.</p><div class="g-empty-btns"><button class="small-btn accent" data-tc="import">Import teaching set</button></div></div>`}
  </div>`;
}

/* ---- copying, with a fallback box when the clipboard isn't allowed ---- */
function tcCopy(text, ok){
  const fail = () => { $('#gImpBody').innerHTML = `<h3 id="gImpTitle">Copy this</h3><p class="hint">Your browser didn’t allow copying here. Select it all and copy it yourself.</p><textarea id="tcCopyBox" readonly>${esc(text)}</textarea><div class="g-imp-btns"><button class="small-btn accent" data-gi="cancel">Done</button></div>`;
    $('#gImpModal').hidden = false; setTimeout(() => { const t = $('#tcCopyBox'); t && (t.focus(), t.select()); }, 30); };
  try { navigator.clipboard.writeText(text).then(() => toast(ok), fail); } catch(e){ fail(); }
}

/* ---- importing a teaching set ---- */
let tcFound = [], tcGuide = null;
function openTeachImport(g){
  tcFound = []; tcGuide = g.id;
  $('#gImpBody').innerHTML = `<h3 id="gImpTitle">Import teaching sets</h3>
    <p class="hint">Into <b>${esc(g.title)}</b>. One file can hold several sets, like one per unit or chapter: start each with its own <code>---</code> / <code>teach: Title</code> / <code>---</code> block.</p>
    <div class="g-imp-row"><label class="small-btn accent g-file">Choose files<input type="file" id="tcImpFile" accept=".md,.markdown,.txt,text/markdown,text/plain" multiple hidden></label><span class="hint">or paste below</span></div>
    <textarea id="tcImpText" placeholder="${esc(TEACH_FORMAT.split('\n').slice(0, 7).join('\n'))}\n…"></textarea>
    <label class="g-imp-chk"><input type="checkbox" id="tcImpReplace" checked> Update sets with the same title instead of adding copies (keeps your history)</label>
    <div id="tcImpFound" class="g-imp-found"></div>
    <div class="g-imp-btns"><button class="small-btn" data-gi="cancel">Cancel</button><button class="small-btn accent" data-ti="go" disabled>Import</button></div>
    <details class="g-help" open><summary>Instructions for AI</summary><p>Copy this, add your topic at the end (or attach your notes), and send it to your AI. Then import what it gives you.</p>
      <button class="small-btn" data-ti="copy">Copy instructions</button></details>
    <details class="g-help"><summary>The format</summary><pre>${esc(TEACH_FORMAT)}</pre>
      <p>Each numbered line is something the student asks or says. <code>Level:</code> is easy, medium or hard; each session draws ${TEACH_PICK} questions from the bank, easy ones first (add <code>pick: 8</code> or <code>pick: all</code> under <code>teach:</code> to change that). <code>Points:</code> is the hidden answer key (separate points with semicolons). <code>Trap:</code> marks a question where the student believes something wrong and says what’s actually true. <code>Review:</code> says what to go back to.</p></details>`;
  $('#gImpModal').hidden = false;
  const show = () => {
    const btn = $('#gImpModal [data-ti="go"]'), n = tcFound.length;
    $('#tcImpFound').innerHTML = n ? `<b>${n} teaching set${n === 1 ? '' : 's'} found</b><ul>${tcFound.map(t => `<li><b>${esc(t.title)}</b><small>${t.qs.length} questions${t.qs.length > teachPer(t) ? ` · ${teachPer(t)} per session` : ''}${t.qs.some(x => x.trap) ? ` · ${t.qs.filter(x => x.trap).length} trap${t.qs.filter(x => x.trap).length === 1 ? '' : 's'}` : ''}</small></li>`).join('')}</ul>` : '';
    btn.disabled = !n; btn.textContent = n ? `Import ${n} set${n === 1 ? '' : 's'}` : 'Import';
  };
  $('#tcImpText').oninput = () => { tcFound = parseTeach($('#tcImpText').value); show(); };
  $('#tcImpFile').onchange = e => { const files = [...e.target.files]; if (!files.length) return;
    Promise.all(files.map(f => f.text().then(parseTeach))).then(l => { tcFound = l.flat(); $('#tcImpText').value = ''; show(); if (!tcFound.length) toast("Couldn't find a teaching set in that file."); }); };
  setTimeout(() => $('#tcImpText').focus(), 30);
}

/* ---- drawing a session from the bank: easy first, hard last, at least one trap, and it goes after
   questions you haven't been asked yet or answered poorly last time ---- */
const TEACH_PICK = 5;
const teachPer = t => { const p = t.pick == null ? TEACH_PICK : t.pick; return p === 0 ? t.qs.length : Math.min(p, t.qs.length); };
// a question's level, or a guess from where it sits in the bank when the AI didn't give one
const qLevel = (t, x) => x.lv || (t.qs.indexOf(x) < t.qs.length / 3 ? 1 : t.qs.indexOf(x) < t.qs.length * 2 / 3 ? 2 : 3);
function teachDraw(t){
  const n = teachPer(t), st = t.st || {};
  if (n >= t.qs.length) return t.qs.map(x => x.id);
  const pri = x => { const s = st[x.id]; return (!s ? 3 : s.weak ? 4 : 1 - Math.min(1, (Date.now() - (s.last || 0)) / 6048e5) * .5) + Math.random() * .9; };
  const lv = [1, 2, 3].map(l => t.qs.filter(x => qLevel(t, x) === l).map(x => ({x, p: pri(x)})).sort((a, b) => b.p - a.p));
  const want = [Math.ceil(n / 3), 0, Math.floor(n / 3)]; want[1] = n - want[0] - want[2];
  const pick = [[], [], []];
  [0, 1, 2].forEach(i => { pick[i] = lv[i].splice(0, want[i]); });
  // a level that ran short borrows from its neighbours
  let short = n - pick.flat().length;
  for (const i of [1, 0, 2, 1]) { while (short > 0 && lv[i].length){ pick[i].push(lv[i].shift()); short--; } }
  // at least one trap (two in longer sessions), swapped in for the least needed question of the same level
  const traps = Math.max(1, Math.round(n / 4));
  let have = pick.flat().filter(o => o.x.trap).length;
  for (const i of [1, 2, 0]){
    while (have < traps){ const tr = lv[i].findIndex(o => o.x.trap); const out = pick[i].map((o, k) => [o, k]).filter(([o]) => !o.x.trap).sort((a, b) => a[0].p - b[0].p)[0];
      if (tr < 0 || !out) break; pick[i][out[1]] = lv[i].splice(tr, 1)[0]; have++; }
  }
  return pick.flatMap(l => l.sort(() => Math.random() - .5)).map(o => o.x.id);
}
// after a session: each question's record, so the next draw knows what to bring back
function teachMark(t, h){
  const st = t.st || (t.st = {});
  sessionQs(t, h).forEach(({x, a}) => { const pts = x.points.length ? x.points.filter(p => tcCovered(p, a)).length / x.points.length : (a.trim() ? 1 : 0);
    const s = st[x.id] || (st[x.id] = {n: 0}); s.n++; s.last = h.at; s.weak = !a.trim() || pts < .5; });
}

/* ---- a teaching session: the student's questions one at a time, the guide out of sight ---- */
let TS = null;   // {gid, tid, step, ans: [], at}
function startTeach(g, t){ const qids = teachDraw(t); TS = {gid: g.id, tid: t.id, qids, step: 0, ans: qids.map(() => ''), at: Date.now()}; TV = null; renderGuides(); window.scrollTo(0, 0); }
function tsSet(){ const g = TS && guideById(TS.gid), t = g && guideTeach(g).find(x => x.id === TS.tid); if (!t) return null;
  const qs = TS.qids.map(id => t.qs.find(x => x.id === id)).filter(Boolean); return qs.length === TS.qids.length ? {g, t, qs} : null; }
function renderTeachRun(){
  const cur = tsSet(); if (!cur){ TS = null; return renderGuides(); }
  const {t, qs} = cur, n = qs.length, k = 'other', key = `${t.id}:${TS.at}:${TS.step}`;
  const el = $('#guidesBody');
  if (el.querySelector(`.tc-run[data-k="${key}"]`)) return;   // already showing: a background refresh mustn't wipe what you're typing
  el.classList.add('narrow');
  const bubbles = qs.slice(0, TS.step + 1).map((x, i) => `
    <div class="tc-msg tc-them"><span class="tc-face" aria-hidden="true">${TEACH_FACE[k]}</span><div class="tc-bub">${qInline(x.q)}</div></div>
    ${i < TS.step ? `<div class="tc-msg tc-me"><div class="tc-bub">${TS.ans[i].trim() ? esc(TS.ans[i]).replace(/\n/g, '<br>') : '<em>skipped</em>'}</div></div>` : ''}`).join('');
  el.innerHTML = `<div class="tc-run" data-k="${key}">
    <div class="g-bar"><button class="small-btn" data-tc="quit">← Stop</button><span class="g-bar-sp"></span><span class="hint">${TS.step + 1} of ${n}</span></div>
    <div class="card tc-chat"><div class="tc-head"><span class="tc-face big" aria-hidden="true">${TEACH_FACE[k]}</span><div><b>${esc(t.title)}</b><small>A student is learning this from you. Explain it like you would in person, with no notes.</small></div></div>
      <span class="bar2 tc-prog"><i style="width:${Math.round(TS.step / n * 100)}%"></i></span>
      <div class="tc-thread">${bubbles}</div>
      <div class="tc-reply"><textarea id="tcAns" rows="5" placeholder="Explain it to them… (Ctrl+Enter to send)">${esc(TS.ans[TS.step])}</textarea>
        <div class="tc-reply-btns"><button class="link-btn" data-tc="skip">I don’t know this one</button><span class="g-bar-sp"></span>${TS.step ? '<button class="small-btn" data-tc="back">Back</button>' : ''}<button class="small-btn accent" data-tc="send">${TS.step === n - 1 ? 'Send and finish' : 'Send'}</button></div></div></div></div>`;
  const ta = $('#tcAns'); ta.oninput = () => { TS.ans[TS.step] = ta.value; };
  ta.onkeydown = e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)){ e.preventDefault(); tsNext(false); } };
  setTimeout(() => { const last = el.querySelector('.tc-them:last-of-type'); last && last.scrollIntoView({block: 'center'}); ta.focus(); }, 30);
}
function tsNext(skip){
  const cur = tsSet(); if (!cur) return;
  if (skip) TS.ans[TS.step] = ''; else if (!TS.ans[TS.step].trim()){ toast('Write your explanation first, or press “I don’t know this one”.'); return; }
  if (TS.step < cur.qs.length - 1){ TS.step++; renderGuides(); return; }
  // finished: save the session and show the wrap-up
  const h = {id: tid(), at: TS.at, end: Date.now(), ans: TS.ans.slice(), qids: TS.qids.slice(), score: null};
  (cur.t.hist = cur.t.hist || []).push(h); teachMark(cur.t, h); cur.t.hist = cur.t.hist.slice(-100); cur.g.updated = Date.now(); saveGuides();
  TS = null; TV = {gid: cur.g.id, tid: cur.t.id, hid: h.id, fresh: true}; renderGuides(); window.scrollTo(0, 0);
}

/* ---- after a session: a rough self-check now, the real grade from your AI ---- */
let TV = null;   // {gid, tid, hid?} viewing a session (hid) or the set's history (no hid)
const TC_STOP = new Set('the a an and or of to in on for is are was were be been it its this that with as by at from into than then so but not no can will would should could does do did have has had your you they them their there what which who how why when where also just like more most less very only about each other some any all one two'.split(' '));
const tcStem = w => w.toLowerCase().replace(/[^a-z0-9]/g, '').replace(/(ing|ed|es|s)$/, '');
// a point counts as covered when most of its meaningful words show up in your answer
function tcCovered(point, ans){
  const a = new Set(String(ans || '').split(/\W+/).map(tcStem).filter(Boolean)), ws = String(point).split(/\W+/).map(tcStem).filter(w => w.length > 2 && !TC_STOP.has(w));
  if (!ws.length) return false; return ws.filter(w => a.has(w)).length / ws.length >= .5;
}
function sessionQs(t, h){ return (h.qids || t.qs.map(x => x.id)).map((id, i) => ({x: t.qs.find(q => q.id === id) || t.qs[i], a: h.ans[i] || ''})).filter(o => o.x); }
function teachResultsText(g, t, h){
  const qs = sessionQs(t, h), L = [];
  L.push(`I'm studying by teaching. I played the teacher and you are the student, someone learning this from me for the first time. Below is every question the student asked me, my explanation, and the answer key (the points a good answer must include, and for "trap" questions, the wrong idea the student had that I should have corrected).`);
  L.push('', 'Please do this:', `1. Reply first as the student, in their voice: react to what I taught you, say what still confuses you, and ask me 2 or 3 follow-up questions about the parts I explained badly or left out, so I can keep teaching you here.`,
    '2. Then switch to being my teacher and grade me, question by question: what I got right, what I left out, anything I said that is wrong (quote it and give the correct version), and whether I caught and corrected each trap. Judge my understanding, not my wording, and be honest: don’t give credit for things I didn’t actually say.',
    '3. End with a results block in exactly this format, inside one code block, so I can import it into my study app:', '',
    '```', '---', `teach results: ${t.title}`, `session: ${h.id}`, 'score: 0-100', '---', 'Missed:', '- a key point I left out', 'Wrong:', '- what I said → what is actually true', 'Next:', '- what I should study next', 'Cards:', '- Q: a flashcard question about something I missed | A: its answer', '```', '',
    'Use "- none" under a heading if it has nothing. Give 3 to 8 flashcards, all on things I missed or got wrong.', '', `Topic: ${t.title} (from my study guide "${g.title}")`);
  qs.forEach(({x, a}, i) => {
    L.push('', `--- Question ${i + 1}${x.trap ? ' (trap)' : ''} ---`, `Student: ${x.q}`, `Me: ${a.trim() ? a.trim() : '(I said I didn’t know)'}`);
    if (x.trap) L.push(`The student’s wrong idea: ${x.trap}`);
    if (x.points.length) L.push(`Answer key: ${x.points.join('; ')}`);
    if (x.review) L.push(`Section: ${x.review}`);
  });
  return L.join('\n') + '\n';
}
function parseTeachResults(text){
  text = String(text || '').replace(/\r\n?/g, '\n');
  const {lines, blocks} = frontBlocks(text, /^teach_results$|^session$|^score$/);
  return blocks.map((b, k) => {
    const end = k + 1 < blocks.length ? blocks[k + 1].line : lines.length, out = {title: b.meta.teach_results || '', session: b.meta.session || '', score: null, missed: [], wrong: [], next: [], cards: []};
    const sc = String(b.meta.score || '').match(/(\d+(?:\.\d+)?)\s*(?:\/\s*(\d+))?/); if (sc) out.score = Math.max(0, Math.min(100, Math.round(sc[2] ? sc[1] / sc[2] * 100 : +sc[1])));
    let sec = null;
    lines.slice(b.end, end).forEach(raw => { const line = raw.trim(); let m;
      if (!line || /^(```|~~~)/.test(line)) return;
      if ((m = line.match(/^(missed|left out|wrong|mistakes|next|study next|cards|flashcards)\s*:\s*(.*)$/i))){ const key = m[1].toLowerCase();
        sec = /^(missed|left)/.test(key) ? 'missed' : /^(wrong|mistakes)/.test(key) ? 'wrong' : /next/.test(key) ? 'next' : 'cards'; if (m[2].trim() && !/^none\.?$/i.test(m[2].trim())) out[sec].push(m[2].trim()); return; }
      if (sec && (m = line.match(/^(?:[-*•]|\d+[.)])\s+(.*)$/)) && !/^none\.?$/i.test(m[1].trim())) out[sec].push(m[1].trim());
    });
    out.cards = out.cards.map(c => { const m = c.match(/^Q\s*:\s*(.+?)\s*\|\s*A\s*:\s*(.+)$/i); return m ? {q: m[1], a: m[2]} : null; }).filter(Boolean);
    return out.score != null || out.missed.length || out.wrong.length ? out : null;
  }).filter(Boolean);
}
function renderTeachView(){
  const g = guideById(TV.gid), t = g && guideTeach(g).find(x => x.id === TV.tid); if (!t){ TV = null; return renderGuides(); }
  const el = $('#guidesBody'); el.classList.add('narrow');
  const back = `<div class="g-bar"><button class="small-btn" data-tc="${TV.hid && !TV.fresh && (t.hist || []).length > 1 ? 'hist' : 'close'}" data-t="${t.id}">← ${TV.hid && !TV.fresh && (t.hist || []).length > 1 ? 'History' : 'Back to Teacher mode'}</button><span class="g-bar-sp"></span></div>`;
  if (!TV.hid){   // the set's history
    const h = (t.hist || []).slice().reverse();
    el.innerHTML = back + `<h2 class="tc-title">${esc(t.title)} <small class="hint">history</small></h2><div class="card tc-hist">${h.map(x => `<button class="tc-hrow" data-tc="view" data-h="${x.id}"><span>${new Date(x.at).toLocaleDateString([], {month: 'short', day: 'numeric'})} · ${new Date(x.at).toLocaleTimeString([], {hour: 'numeric', minute: '2-digit'})}</span>
      <small>${x.ans.filter(a => a.trim()).length} of ${x.ans.length} answered</small><b class="${x.score != null && x.score >= 80 ? 'pos' : ''}">${x.score != null ? x.score + '%' : 'not graded'}</b></button>`).join('')}</div>`;
    return;
  }
  const h = (t.hist || []).find(x => x.id === TV.hid); if (!h){ TV.hid = null; return renderTeachView(); }
  const qs = sessionQs(t, h), pts = qs.reduce((n, o) => n + o.x.points.length, 0), got = qs.reduce((n, o) => n + o.x.points.filter(p => tcCovered(p, o.a)).length, 0);
  const r = h.res, cardsLeft = r && r.cards.length && !h.cardsAdded;
  el.innerHTML = back + `<div class="tc-done">
    <div class="card tc-sum"><div><h2>${TV.fresh ? 'Done teaching' : 'Teaching session'}</h2><small class="hint">${esc(t.title)} · ${new Date(h.at).toLocaleString([], {month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit'})}</small></div>
      <div class="pf-kv"><span><b>${h.score != null ? h.score + '%' : '–'}</b><small>${h.score != null ? 'graded by your AI' : 'not graded yet'}</small></span>${pts ? `<span><b>${got}/${pts}</b><small>key points mentioned (rough check)</small></span>` : ''}</div>
      <div class="tc-steps"><div class="tc-step${h.score != null ? ' done' : ''}"><b>1</b><div><b>Copy results</b><small>Paste them into your AI. It answers as your student with follow-up questions, then grades you and ends with a results block.</small></div><button class="small-btn${h.score != null ? '' : ' accent'}" data-tc="copyres">Copy results</button></div>
        <div class="tc-step${h.score != null ? ' done' : ''}"><b>2</b><div><b>Import results</b><small>Paste the results block your AI gives back to save your grade.</small></div><button class="small-btn${h.score != null ? '' : ' accent'}" data-tc="impres" data-h="${h.id}">${h.score != null ? 'Import again' : 'Import results'}</button></div></div></div>
    ${r ? `<div class="card tc-res"><h3>Your AI’s grade</h3>
      ${r.wrong.length ? `<div class="tc-rs bad"><b>Said wrong</b><ul>${r.wrong.map(x => `<li>${mdInline(x)}</li>`).join('')}</ul></div>` : ''}
      ${r.missed.length ? `<div class="tc-rs miss"><b>Left out</b><ul>${r.missed.map(x => `<li>${mdInline(x)}</li>`).join('')}</ul></div>` : ''}
      ${r.next.length ? `<div class="tc-rs next"><b>Study next</b><ul>${r.next.map(x => `<li>${mdInline(x)}</li>`).join('')}</ul></div>` : ''}
      ${r.cards.length ? `<div class="tc-rs"><b>${r.cards.length} flashcard${r.cards.length === 1 ? '' : 's'} on what you missed</b>${cardsLeft ? `<button class="small-btn accent" data-tc="cards" data-h="${h.id}">Add to this guide’s flashcards</button>` : '<small class="hint">Added to this guide’s flashcards.</small>'}</div>` : ''}</div>` : ''}
    <div class="tc-qs">${qs.map(({x, a}, i) => `<div class="card tc-q"><div class="tc-msg tc-them"><span class="tc-face" aria-hidden="true">${TEACH_FACE.other}</span><div class="tc-bub">${qInline(x.q)}</div></div>
        <div class="tc-msg tc-me"><div class="tc-bub">${a.trim() ? esc(a).replace(/\n/g, '<br>') : '<em>You said you didn’t know.</em>'}</div></div>
        ${x.trap ? `<p class="tc-trap"><b>The wrong idea:</b> ${mdInline(x.trap)}</p>` : ''}
        ${x.points.length ? `<ul class="tc-pts">${x.points.map(p => { const c = tcCovered(p, a); return `<li class="${c ? 'on' : ''}"><span aria-hidden="true">${c ? '✓' : '○'}</span>${mdInline(p)}${c ? '' : ' <small class="hint">(not mentioned)</small>'}</li>`; }).join('')}</ul>` : ''}
        ${x.review ? `<p class="qz-rev"><b>Review:</b> ${mdInline(x.review)}</p>` : ''}</div>`).join('')}</div>
    <p class="hint tc-note">The ✓ marks are a quick word match, not a grade: they only show which key points your answer seems to mention. Your AI’s grade is the real one.</p></div>`;
}
function openResultsImport(g, hid){
  $('#gImpBody').innerHTML = `<h3 id="gImpTitle">Import teaching results</h3>
    <p class="hint">Paste the results block your AI gave you (it starts with <code>---</code> / <code>teach results:</code>). It’s matched to the right session automatically.</p>
    <textarea id="tcResText" placeholder="---\nteach results: …\nsession: …\nscore: 82\n---\nMissed:\n- …"></textarea>
    <div id="tcResFound" class="g-imp-found"></div>
    <div class="g-imp-btns"><button class="small-btn" data-gi="cancel">Cancel</button><button class="small-btn accent" data-ti="res" disabled>Import</button></div>`;
  $('#gImpModal').hidden = false;
  const find = r => { const all = guideTeach(g).flatMap(t => (t.hist || []).map(h => ({t, h})));
    return all.find(o => o.h.id === r.session) || (hid && all.find(o => o.h.id === hid)) || all.filter(o => o.t.title.toLowerCase() === String(r.title).toLowerCase()).pop() || null; };
  let found = [];
  $('#tcResText').oninput = () => {
    found = parseTeachResults($('#tcResText').value).map(r => ({r, at: find(r)}));
    const ok = found.filter(o => o.at), btn = $('#gImpModal [data-ti="res"]');
    $('#tcResFound').innerHTML = found.length ? `<ul>${found.map(o => `<li><b>${o.r.score != null ? o.r.score + '%' : 'No score'}</b><small>${o.at ? `${esc(o.at.t.title)} · session from ${agoText(o.at.h.at)}` : "Couldn't match this to a session in this guide"} · ${o.r.missed.length} missed · ${o.r.wrong.length} wrong · ${o.r.cards.length} flashcards</small></li>`).join('')}</ul>` : '';
    btn.disabled = !ok.length; btn.onclick = () => {
      ok.forEach(({r, at}) => { at.h.res = {missed: r.missed, wrong: r.wrong, next: r.next, cards: r.cards}; if (r.score != null) at.h.score = r.score; });
      g.updated = Date.now(); saveGuides(); $('#gImpModal').hidden = true;
      const last = ok[ok.length - 1].at; TV = {gid: g.id, tid: last.t.id, hid: last.h.id}; renderGuides(); window.scrollTo(0, 0);
      toast(ok.length === 1 ? 'Results saved.' : `${ok.length} results saved.`); };
  };
  setTimeout(() => $('#tcResText').focus(), 30);
}
// flashcards on what you missed go into the guide itself, under one "Teaching review" section
function addTeachCards(g, cards){
  const lines = cards.map(c => `Q: ${c.q}\nA: ${c.a}`).join('\n\n');
  const head = '## Teaching review';
  if (new RegExp(`^${head}\\s*$`, 'm').test(g.body)){
    const i = g.body.search(new RegExp(`^${head}\\s*$`, 'm')), rest = g.body.slice(i + head.length), nx = rest.search(/^##\s/m);
    const at = nx >= 0 ? i + head.length + nx : g.body.length;
    g.body = g.body.slice(0, at).replace(/\s+$/, '') + '\n\n' + lines + '\n' + (nx >= 0 ? '\n' + g.body.slice(at) : '');
  } else g.body = g.body.replace(/\s+$/, '') + `\n\n${head}\nFlashcards on things you missed while teaching.\n\n${lines}\n`;
  g.updated = Date.now(); saveGuides();
}

/* ---- wiring into the guide page ---- */
{
  const _r = renderGuides;
  renderGuides = function(){
    if (TS && (gEdit || gView !== TS.gid)) TS = null;
    if (TV && (gEdit || gView !== TV.gid)) TV = null;
    if (guidesReady && TS) return renderTeachRun();
    if (guidesReady && TV) return renderTeachView();
    return _r.apply(this, arguments);
  };
}
$('#page-guides').addEventListener('click', e => {
  const b = e.target.closest('[data-tc]'); if (!b) return;
  const a = b.dataset.tc, g = guideById(gView); if (!g) return;
  const t = b.dataset.t ? guideTeach(g).find(x => x.id === b.dataset.t) : TV ? guideTeach(g).find(x => x.id === TV.tid) : null;
  if (a === 'import') openTeachImport(g);
  else if (a === 'start' && t) startTeach(g, t);
  else if (a === 'send') tsNext(false);
  else if (a === 'skip') tsNext(true);
  else if (a === 'back' && TS){ TS.step = Math.max(0, TS.step - 1); renderGuides(); }
  else if (a === 'quit'){
    if (TS && TS.ans.some(x => x.trim()) && !b.dataset.sure){ b.dataset.sure = 1; b.textContent = 'Stop? Answers won’t be saved'; b.classList.add('danger'); setTimeout(() => { if (b.isConnected){ delete b.dataset.sure; b.textContent = '← Stop'; b.classList.remove('danger'); } }, 3500); return; }
    TS = null; renderGuides();
  }
  else if (a === 'hist' && t){ TV = {gid: g.id, tid: t.id}; renderGuides(); window.scrollTo(0, 0); }
  else if (a === 'view' && TV){ TV = {gid: g.id, tid: TV.tid, hid: b.dataset.h}; renderGuides(); window.scrollTo(0, 0); }
  else if (a === 'close'){ TV = null; renderGuides(); }
  else if (a === 'copyres' && TV && t){ const h = (t.hist || []).find(x => x.id === TV.hid); if (h) tcCopy(teachResultsText(g, t, h), 'Results copied. Paste them into your AI.'); }
  else if (a === 'impres') openResultsImport(g, b.dataset.h || (TV && TV.hid) || null);
  else if (a === 'cards' && t){ const h = (t.hist || []).find(x => x.id === b.dataset.h); if (h && h.res && h.res.cards.length && !h.cardsAdded){ addTeachCards(g, h.res.cards); h.cardsAdded = true; saveGuides(); renderGuides(); toast(`${h.res.cards.length} flashcards added under “Teaching review” in the guide.`); } }
  else if (a === 'export' && t){ const txt = teachToText(t), name = `${slug(t.title)}.md`;
    if (window.top !== window) tcCopy(txt, 'Teaching set copied as text.'); else { downloadText(name, txt); toast(`Saved ${name}`); } }
  else if (a === 'del' && t){
    if (!b.dataset.sure){ b.dataset.sure = 1; b.textContent = 'Click again'; b.classList.add('danger'); setTimeout(() => { if (b.isConnected){ delete b.dataset.sure; b.textContent = 'Delete'; b.classList.remove('danger'); } }, 3500); return; }
    g.teach = guideTeach(g).filter(x => x.id !== t.id); g.updated = Date.now(); saveGuides(); renderGuides(); toast('Teaching set deleted.');
  }
});
$('#gImpModal').addEventListener('click', e => {
  if (e.target.closest('[data-ti="copy"]')) tcCopy(TEACH_CLAUDE, 'Instructions copied. Add your topic and send it to your AI.');
  else if (e.target.closest('[data-ti="go"]')){
    const g = guideById(tcGuide); if (!g || !tcFound.length) return;
    const r = addTeach(g, tcFound, $('#tcImpReplace').checked); $('#gImpModal').hidden = true; tcFound = [];
    setGuideTab(g.id, 'teach'); renderGuides();
    toast([r.added ? `${r.added} set${r.added === 1 ? '' : 's'} added` : '', r.updated ? `${r.updated} updated` : ''].filter(Boolean).join(', ') + '.');
  }
});
