/* ---- Teacher mode: learn by teaching. Your AI writes a "teaching set" (a student's questions, some built on a wrong idea,
   with a hidden answer key), you answer them in the app like you're explaining to a person, then copy the results to
   your AI to be graded, and import its results block back. Nothing here calls an AI itself. ---- */

const TEACH_FORMAT = `---
teach: Operating systems basics
student: A classmate who missed the lecture
---
1. I missed class. What does the kernel actually do?
Points: manages the hardware for every program; stays in memory the whole time the computer is on; decides which program runs next
Review: Operating systems, the kernel

2. Wait, so the kernel and the BIOS are the same thing, right?
Trap: The student is wrong. The BIOS is firmware that starts the computer; the kernel is the core of the operating system, loaded afterwards.
Points: the BIOS (or UEFI) runs first when the computer turns on; it hands off to the boot loader; the boot loader loads the kernel
Review: Booting`;

const TEACH_CLAUDE = `Make "teaching sets" I can import into my Focus Desk study app. I study by teaching: the app shows me a student's questions one at a time and I answer them as if I'm explaining to a real person, without notes. Use exactly this plain-text format, inside one code block (or as a .md file):

${TEACH_FORMAT}

Rules:
- Make three teaching sets on the topic, one after another, each starting with its own --- / teach: Title / student: … / --- block:
  1. student: A classmate who missed the lecture (knows the basics, wants the main ideas and how they connect)
  2. student: A freshman who knows nothing about this (asks what words mean, needs simple explanations and examples)
  3. student: A skeptic (pushes back, asks "why?" and "why not just…?", wants the reasons behind things)
- Give each set 6 to 10 numbered questions (1. 2. 3.) written in that student's voice, like a real person talking. Together they should cover the whole topic. Mix "explain…" questions with "what's the difference between…", "why does…" and "what would happen if…" questions.
- Make 2 or 3 questions in each set a trap: the student states a common misconception as if it's true ("So X is just Y, right?"). Add a "Trap:" line saying what's wrong with it and what's actually true. A good answer corrects the student.
- Give every question a "Points:" line with the key points a good answer must include, separated by semicolons. This is the hidden answer key that I'm graded against, so make the points specific and complete.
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
      if ((m = line.match(/^\s*(Trap|Misconception|Wrong idea)\s*:\s*(.*)$/i))){ cur.trap = m[2].trim(); field = 'trap'; continue; }
      if ((m = line.match(/^\s*(Review|Study|See)\s*:\s*(.*)$/i))){ cur.review = m[2].trim(); field = 'review'; continue; }
      if (field === 'points' && (m = line.match(/^\s*[-*•]\s+(.*)$/))){ cur.points.push(m[1].trim()); continue; }
      if (field === 'q') cur.q += '\n' + line.trim(); else if (field === 'trap' || field === 'review') cur[field] += ' ' + line.trim();
    }
    const set = {id: tid(), title: String(b.meta.teach || 'Teaching set').trim().slice(0, 120), student: String(b.meta.student || 'A classmate who missed the lecture').trim().slice(0, 120),
      qs: qs.filter(x => x.q.trim()), hist: [], created: Date.now()};
    return set.qs.length ? set : null;
  }).filter(Boolean);
}
function teachToText(t){
  const out = ['---', `teach: ${t.title}`, `student: ${t.student}`, '---'];
  t.qs.forEach((x, k) => { out.push('', `${k + 1}. ${x.q}`); if (x.trap) out.push(`Trap: ${x.trap}`); if (x.points.length) out.push(`Points: ${x.points.join('; ')}`); if (x.review) out.push(`Review: ${x.review}`); });
  return out.join('\n') + '\n';
}
// where the first teaching set starts in a guide file, or -1
function teachStart(text){ const {lines, blocks} = frontBlocks(text, /^teach$/); return blocks.length ? lines.slice(0, blocks[0].line).join('\n').length + (blocks[0].line ? 1 : 0) : -1; }
const guideTeach = g => Array.isArray(g.teach) ? g.teach : (g.teach = []);
function addTeach(g, sets, replace){
  const have = guideTeach(g); let added = 0, updated = 0;
  sets.forEach(s => { const same = replace && have.find(x => x.title.toLowerCase() === s.title.toLowerCase() && x.student.toLowerCase() === s.student.toLowerCase());
    if (same){ same.qs = s.qs; updated++; } else { have.push(s); added++; } });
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
    const h = t.hist || [], best = teachBest(t), last = h.length ? h[h.length - 1] : null, k = teachKind(t.student), traps = t.qs.filter(x => x.trap).length;
    return `<div class="card g-qz-card tc-card"><div class="g-qz-info"><b>${esc(t.title)}${best != null && best >= 80 ? ' <span class="tc-taught">Taught ✓</span>' : ''}</b>
      <small class="tc-who"><span aria-hidden="true">${TEACH_FACE[k]}</span> ${esc(t.student)}</small>
      <small>${[`${t.qs.length} question${t.qs.length === 1 ? '' : 's'}`, traps ? `${traps} with a wrong idea to correct` : '', h.length ? `taught ${h.length} time${h.length === 1 ? '' : 's'}` : 'not taught yet', last ? agoText(last.at) : ''].filter(Boolean).join(' · ')}</small>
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
    <p class="hint">Into <b>${esc(g.title)}</b>. One file can hold several sets: start each with its own <code>---</code> / <code>teach: Title</code> / <code>student: …</code> / <code>---</code> block.</p>
    <div class="g-imp-row"><label class="small-btn accent g-file">Choose files<input type="file" id="tcImpFile" accept=".md,.markdown,.txt,text/markdown,text/plain" multiple hidden></label><span class="hint">or paste below</span></div>
    <textarea id="tcImpText" placeholder="${esc(TEACH_FORMAT.split('\n').slice(0, 7).join('\n'))}\n…"></textarea>
    <label class="g-imp-chk"><input type="checkbox" id="tcImpReplace" checked> Update sets with the same title and student instead of adding copies (keeps your history)</label>
    <div id="tcImpFound" class="g-imp-found"></div>
    <div class="g-imp-btns"><button class="small-btn" data-gi="cancel">Cancel</button><button class="small-btn accent" data-ti="go" disabled>Import</button></div>
    <details class="g-help" open><summary>Instructions for AI</summary><p>Copy this, add your topic at the end (or attach your notes), and send it to your AI. Then import what it gives you.</p>
      <button class="small-btn" data-ti="copy">Copy instructions</button></details>
    <details class="g-help"><summary>The format</summary><pre>${esc(TEACH_FORMAT)}</pre>
      <p>Each numbered line is something the student asks or says. <code>Points:</code> is the hidden answer key (separate points with semicolons). <code>Trap:</code> marks a question where the student believes something wrong and says what’s actually true. <code>Review:</code> says what to go back to.</p></details>`;
  $('#gImpModal').hidden = false;
  const show = () => {
    const btn = $('#gImpModal [data-ti="go"]'), n = tcFound.length;
    $('#tcImpFound').innerHTML = n ? `<b>${n} teaching set${n === 1 ? '' : 's'} found</b><ul>${tcFound.map(t => `<li><b>${esc(t.title)}</b><small>${esc(t.student)} · ${t.qs.length} questions${t.qs.some(x => x.trap) ? ` · ${t.qs.filter(x => x.trap).length} traps` : ''}</small></li>`).join('')}</ul>` : '';
    btn.disabled = !n; btn.textContent = n ? `Import ${n} set${n === 1 ? '' : 's'}` : 'Import';
  };
  $('#tcImpText').oninput = () => { tcFound = parseTeach($('#tcImpText').value); show(); };
  $('#tcImpFile').onchange = e => { const files = [...e.target.files]; if (!files.length) return;
    Promise.all(files.map(f => f.text().then(parseTeach))).then(l => { tcFound = l.flat(); $('#tcImpText').value = ''; show(); if (!tcFound.length) toast("Couldn't find a teaching set in that file."); }); };
  setTimeout(() => $('#tcImpText').focus(), 30);
}

/* ---- a teaching session: the student's questions one at a time, the guide out of sight ---- */
let TS = null;   // {gid, tid, step, ans: [], at}
function startTeach(g, t){ TS = {gid: g.id, tid: t.id, step: 0, ans: t.qs.map(() => ''), at: Date.now()}; TV = null; renderGuides(); window.scrollTo(0, 0); }
function tsSet(){ const g = TS && guideById(TS.gid), t = g && guideTeach(g).find(x => x.id === TS.tid); return t ? {g, t} : null; }
function renderTeachRun(){
  const cur = tsSet(); if (!cur){ TS = null; return renderGuides(); }
  const {t} = cur, n = t.qs.length, k = teachKind(t.student), key = `${t.id}:${TS.step}`;
  const el = $('#guidesBody');
  if (el.querySelector(`.tc-run[data-k="${key}"]`)) return;   // already showing: a background refresh mustn't wipe what you're typing
  el.classList.add('narrow');
  const bubbles = t.qs.slice(0, TS.step + 1).map((x, i) => `
    <div class="tc-msg tc-them"><span class="tc-face" aria-hidden="true">${TEACH_FACE[k]}</span><div class="tc-bub">${qInline(x.q)}</div></div>
    ${i < TS.step ? `<div class="tc-msg tc-me"><div class="tc-bub">${TS.ans[i].trim() ? esc(TS.ans[i]).replace(/\n/g, '<br>') : '<em>skipped</em>'}</div></div>` : ''}`).join('');
  el.innerHTML = `<div class="tc-run" data-k="${key}">
    <div class="g-bar"><button class="small-btn" data-tc="quit">← Stop</button><span class="g-bar-sp"></span><span class="hint">${TS.step + 1} of ${n}</span></div>
    <div class="card tc-chat"><div class="tc-head"><span class="tc-face big" aria-hidden="true">${TEACH_FACE[k]}</span><div><b>${esc(t.student)}</b><small>${esc(t.title)} · explain it like you would in person. No notes.</small></div></div>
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
  if (TS.step < cur.t.qs.length - 1){ TS.step++; renderGuides(); return; }
  // finished: save the session and show the wrap-up
  const h = {id: tid(), at: TS.at, end: Date.now(), ans: TS.ans.slice(), qids: cur.t.qs.map(x => x.id), score: null};
  (cur.t.hist = cur.t.hist || []).push(h); cur.t.hist = cur.t.hist.slice(-100); cur.g.updated = Date.now(); saveGuides();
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
  L.push(`I'm studying by teaching. I played the teacher and you are the student: "${t.student}". Below is every question the student asked me, my explanation, and the answer key (the points a good answer must include, and for "trap" questions, the wrong idea the student had that I should have corrected).`);
  L.push('', 'Please do this:', `1. Reply first as the student (${t.student}), in their voice: react to what I taught you, say what still confuses you, and ask me 2 or 3 follow-up questions about the parts I explained badly or left out, so I can keep teaching you here.`,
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
    <div class="card tc-sum"><div><h2>${TV.fresh ? 'Done teaching' : 'Teaching session'}</h2><small class="hint">${esc(t.title)} · ${esc(t.student)} · ${new Date(h.at).toLocaleString([], {month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit'})}</small></div>
      <div class="pf-kv"><span><b>${h.score != null ? h.score + '%' : '–'}</b><small>${h.score != null ? 'graded by your AI' : 'not graded yet'}</small></span>${pts ? `<span><b>${got}/${pts}</b><small>key points mentioned (rough check)</small></span>` : ''}</div>
      <div class="tc-steps"><div class="tc-step${h.score != null ? ' done' : ''}"><b>1</b><div><b>Copy results</b><small>Paste them into your AI. It answers as your student with follow-up questions, then grades you and ends with a results block.</small></div><button class="small-btn${h.score != null ? '' : ' accent'}" data-tc="copyres">Copy results</button></div>
        <div class="tc-step${h.score != null ? ' done' : ''}"><b>2</b><div><b>Import results</b><small>Paste the results block your AI gives back to save your grade.</small></div><button class="small-btn${h.score != null ? '' : ' accent'}" data-tc="impres" data-h="${h.id}">${h.score != null ? 'Import again' : 'Import results'}</button></div></div></div>
    ${r ? `<div class="card tc-res"><h3>Your AI’s grade</h3>
      ${r.wrong.length ? `<div class="tc-rs bad"><b>Said wrong</b><ul>${r.wrong.map(x => `<li>${mdInline(x)}</li>`).join('')}</ul></div>` : ''}
      ${r.missed.length ? `<div class="tc-rs miss"><b>Left out</b><ul>${r.missed.map(x => `<li>${mdInline(x)}</li>`).join('')}</ul></div>` : ''}
      ${r.next.length ? `<div class="tc-rs next"><b>Study next</b><ul>${r.next.map(x => `<li>${mdInline(x)}</li>`).join('')}</ul></div>` : ''}
      ${r.cards.length ? `<div class="tc-rs"><b>${r.cards.length} flashcard${r.cards.length === 1 ? '' : 's'} on what you missed</b>${cardsLeft ? `<button class="small-btn accent" data-tc="cards" data-h="${h.id}">Add to this guide’s flashcards</button>` : '<small class="hint">Added to this guide’s flashcards.</small>'}</div>` : ''}</div>` : ''}
    <div class="tc-qs">${qs.map(({x, a}, i) => `<div class="card tc-q"><div class="tc-msg tc-them"><span class="tc-face" aria-hidden="true">${TEACH_FACE[teachKind(t.student)]}</span><div class="tc-bub">${qInline(x.q)}</div></div>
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
