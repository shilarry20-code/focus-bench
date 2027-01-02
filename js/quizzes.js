/* ---------- practice quizzes: each study guide can hold quizzes you import and take ---------- */
// A quiz lives on its guide (g.quizzes), so it saves, backs up, exports and deletes with the guide.
// Quiz = {id, title, questions, pick, shuffle, prevSet, created, updated, best, last, tries, lastAt, scores}
//   scores = the % of every full attempt, for the average (counted from when averages were added)
//   A quiz is a bank: each attempt draws `pick` questions (0 = all, empty = 10), favoring unseen and missed ones.
// Question = {id, type: 'mc' | 'tf' | 'multi' | 'short', q, choices, correct: [indexes], answer, why, review, st}
//   st = {seen, right, lastOk, last, streak, missed}: how this question has gone for you, kept when the quiz is edited.
//   missed = in the guide's mistake bank (until right twice in a row).
// Flags belong to one attempt (QR.flags) and are gone once you leave its results.
// Loaded before guides.js; everything here runs only when called, after every script has loaded.

let QR = null;          // the quiz being taken (see "taking a quiz")
let QE = null;          // the quiz being written or edited (see the editor section)
let MBV = null;         // id of the guide whose mistake bank list is open
let MXV = null;         // id of the guide whose mixed test setup is open
let HV = null;          // {gid, src}: the attempt history list that's open (src = a quiz id or 'mixed')
// Attempt history: quiz.hist / g.mixed.hist = [{at, r, n, it}] oldest first. it = one entry per question:
//   {q: quiz id, x: question id, a: your answer, g: 1 if right, f: 1 if flagged, p: the choice order you saw}.
//   The last HIST_FULL attempts keep it; older ones keep just the date and score.
const HIST_FULL = 50, HIST_MAX = 500;
// A guide's mixed tests: g.mixed = {sel: [quiz ids], n: questions, best, last, tries, lastAt, scores}
let qImportFound = [], qImportGuide = null;
const qid = () => 'q' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const qqid = () => 'x' + Math.random().toString(36).slice(2, 10);
const guideQuizzes = g => Array.isArray(g.quizzes) ? g.quizzes : (g.quizzes = []);
const LETTERS = 'ABCDEFGH';

/* ---- reading quizzes: text (made by Claude or by hand) or JSON ---- */
const QZ_FORMAT = `---
quiz: Unit 3 practice
pick: 10
---
1. A multiple-choice question?
a) A wrong choice
   Why not: Why this choice is wrong.
*b) The right choice (the * in front of the letter marks it)
c) Another wrong choice
   Why not: Why this choice is wrong.
Why: Why the right choice is right.
Review: The section or topic to go back to

2. True or false: a statement to judge.
Answer: True
Why: Why it's true, and why "false" is wrong.
Review: The section or topic to go back to

3. A question with more than one right answer (select all)
*a) A right choice
*b) Another right choice
c) A wrong choice
   Why not: Why this choice is wrong.
Why: Why those are the right ones.
Review: The section or topic to go back to

4. A question that uses a table, statement or scenario (it goes right here, inside the question):
| Item | Amount |
|---|---|
| A row | $500 |
The question about it?
*a) The right choice
b) A wrong choice
   Why not: Why this choice is wrong.
Why: Why the right choice is right.
Review: The section or topic to go back to

5. A short-answer question (rare: leave these out of most quizzes) whose answer is one exact number?
Answer: 1,250
Why: Why that's the answer.
Review: The section or topic to go back to`;

const QZ_CLAUDE = `Make a practice quiz I can import into my Focus Desk study app. Use exactly this plain-text format, inside one code block (or as a .md file):

${QZ_FORMAT}

Rules:
- Write a question bank that covers every idea in the topic that could be tested (if I give you course materials, everything in them that could be on the exam, so nothing is missing from the bank), with a mix of difficulty: usually a few questions for each important idea, each from a different angle. Each attempt in the app draws a random set from the bank, so every attempt is different. Stop when the ideas worth testing run out: a smaller bank of good questions is better than a bigger one padded with filler.
- Start each quiz with the --- / quiz: Title / pick: 10 / --- block. pick is how many questions each attempt draws (use "all" for every question). Several quizzes can go one after another.
- Number every question (1. 2. 3.).
- Question types: the format above shows one of each type only so you know how to write it, not how many to make. Most of the bank, at least 80%, must be multiple choice. Use true/false for up to about 10%, select all for up to about 5%, and short answer for at most 1 question in 20 (none at all is fine, and none in a bank of fewer than 20). The app's games are played with multiple-choice and true/false questions, so the other types mostly can't be used there. Before you give me the quiz, count each type and turn any extra short-answer questions into multiple choice.
- Calculations are multiple choice too: make each wrong choice the number I'd get from a real mistake (a skipped step, a flipped formula, the wrong figure), and say which mistake it was in its "Why not:" line. Write every choice of a number question as a plain number ($1,250, 3.5%, 0.48, or for a very large or small number $$1.51 \\times 10^{24}$$ rather than asking for part of it), with the unit in the question, not the choices: the app sometimes asks a number question typed instead of multiple choice, so the right choice has to work as a typed answer too.
- Every question must stand on its own: the app draws questions at random and shows them one at a time, in quizzes and in games. If a question is about a statement, table, scenario, set of numbers or code, put all of it inside that question, on the lines right under the question line and before the choices (a table as | rows |). Never write "this statement", "the following", "the table above" or "the previous question" about anything that isn't inside the question itself, and never share one scenario between several questions: repeat it in each question that needs it.
- Multiple choice: give each question 2 to 8 choices, lettered a) through h), and use more than four when the question calls for it. Put * directly in front of the correct letter, like *b). Mark several with * for a "select all" question.
- Test the subject itself, the way the exam would. If my materials or study guide use everyday comparisons or stories to explain an idea, don't ask about them or build a question or a choice around them.
- Ask only what someone who really knows the subject is expected to know: what the terms mean, how and why things work, how to use a rule, formula or method, how to tell similar ideas apart, and what would happen in a new situation. Before keeping a question, ask: would an expert in this subject (a good professor, or someone who uses it at work), who never saw my files or my guide, answer it without looking anything up, and say it's worth knowing? If not, leave it out.
- No fun facts or trivia. Don't ask who discovered, invented or named something, when it was first done, where a name or abbreviation comes from, records ("the first", "the largest"), nicknames, or a figure that nothing else in the subject depends on. A name, date or number is fair only when knowing it is part of understanding the subject: a constant or threshold you calculate with, the order and causes of the main events in a history course, or a named law, theory, study or case the course itself teaches.
- Every question needs exactly one answer that an expert would defend. Give it the details that settle it (the conditions, the assumptions, what "best" or "main" is judged by), and don't ask for something that differs between textbooks (how many stages, steps or layers there are, a convention one book uses) unless the question says which version it means.
- Examples in my materials are there to teach an idea, so test the idea, not the example. Don't ask what happened in an example, who or what was in it, or what its numbers were, and don't reuse its names, story or numbers. When a question needs a situation, make up a new one of the kind an exam would use. The exception is when the specific case is itself what the course teaches (a historical event, a landmark study, a named case or text) or my materials say it will be tested.
- Don't make the right answer obvious. Every wrong choice should be believable, the kind of answer someone who half knows the topic might pick, so I can't spot the right one at a glance. Keep all the choices about the same length and style, so the right one isn't the longest or most detailed, and skip joke or off-topic choices. Don't let the wording give it away either: only the right choice shouldn't spell out an abbreviation from the question or reuse its key words, and every choice should be written the same way (for example, if one says "Instruction Set Architecture: the set of instructions...", the others should name a real term and explain it too).
- True/false or short answer: no choices, just an "Answer:" line.
- Short answer (I type the answer in, with no choices) is ONLY for the rare question that really is better typed than chosen, and its answer must be a single exact number (42, $1,250, 3.5%, 0.25). Having a number for an answer isn't a reason by itself to use it. Never use short answer for definitions, terms, phrases, explanations, lists or anything that could be worded more than one way — make those multiple choice instead.
- Under every wrong choice of a multiple-choice or select-all question, put a "Why not:" line explaining why that choice is wrong (what mistake or misunderstanding would lead someone to pick it). Every wrong choice needs one, with no exceptions.
- Give every question a "Why:" line explaining why the correct answer is right. For true/false, also say why the other answer is wrong; for short answer, mention the most common wrong answer and why it's wrong.
- Write any math as LaTeX between $$ and $$ (for example $$\\frac{a}{b}$$, $$x^2$$, $$\\sqrt{b^2-4ac}$$) in questions, choices and explanations, so it shows as a real formula. Write money as plain text ($500), never inside $$. Write chemical formulas and reactions as plain text with small subscript digits and an arrow (2 H₂ + O₂ → 2 H₂O), not inside $$.
- Give every question a "Review:" line saying exactly what to review if I get it wrong (chapter, section, or topic).
- Every answer must be right: I study from this, so a wrong answer key teaches me something false. Before you give me the quiz, work out every question again from the start, as if you hadn't written the answer, and check that the marked choice, its Why line and every Why not line all agree. Redo every calculation. If my materials use a convention or definition that differs from the usual one in the field (a different standard value, a different method, a narrower meaning of a word), follow my materials and say so in the Why line. But if something in my materials looks like a plain mistake (it breaks a rule the same materials give, or an expert would call it wrong), don't build a question on it or teach it: test the correct idea instead, and tell me about the mistake after the code block. If my materials leave something unclear, leave that question out instead of guessing.
- Never name a choice by its letter in a Why or Why not line ("b is right"), because the app shuffles the choices: name it by what it says.
- Mark more than one choice right only in a question that asks me to select all that apply, and say so in the question.
- Before you give me the quiz, also read every question once more as that expert and rewrite or drop any that breaks these rules.
- No other text inside the code block.

The quiz should be on: `;

// Front-matter blocks found line by line, so a "---" divider between questions is just a divider.
function frontBlocks(text, keyRe){
  const L = text.split('\n'), out = [];
  for (let i = 0; i < L.length; i++){
    if (!/^\s*---\s*$/.test(L[i])) continue;
    let j = i + 1; const meta = {};
    while (j < L.length && j - i <= 8){ const m = L[j].match(/^\s*([A-Za-z_ ]+?)\s*:\s*(.*)$/); if (!m) break; meta[m[1].trim().toLowerCase().replace(/\s+/g, '_')] = m[2].trim().replace(/^["']|["']$/g, ''); j++; }
    if (j < L.length && j > i + 1 && /^\s*---\s*$/.test(L[j]) && Object.keys(meta).some(k => keyRe.test(k))){ out.push({line: i, end: j + 1, meta}); i = j; }
  }
  return {lines: L, blocks: out};
}
// Where the first quiz starts inside a guide file (so guides can carry their quizzes), or -1.
function quizStart(text){
  const {lines, blocks} = frontBlocks(text, /^quiz$/);
  return blocks.length ? lines.slice(0, blocks[0].line).join('\n').length + (blocks[0].line ? 1 : 0) : -1;
}
// what the last read found wrong: per quiz (kept off the quiz itself so nothing extra is saved), and quizzes none of whose
// questions could be read
const QZ_CHECK = new WeakMap(); let QZ_LOST = [];
function parseQuizzes(text, fileName){
  QZ_LOST = [];
  text = String(text || '').replace(/^﻿/, '').replace(/\r\n?/g, '\n');
  const base = (fileName || '').replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim();
  if (/^\s*[\[{]/.test(text)){
    try {
      const j = JSON.parse(text);
      const arr = Array.isArray(j) ? (j.length && j[0] && (j[0].questions || j[0].quiz) ? j : [{questions: j}]) : Array.isArray(j.quizzes) ? j.quizzes : [j];
      const out = arr.map(x => { const qz = normQuiz(x, base), raw = Array.isArray(x && x.questions) ? x.questions.length : 0;
        if (qz && raw > qz.questions.length){ const d = raw - qz.questions.length; QZ_CHECK.set(qz, {skip: [{n: '', q: '', why: `${d} question${d === 1 ? '' : 's'} in this file couldn't be read (no right answer, or no question text)`}], warn: []}); }
        return qz; }).filter(Boolean);
      if (out.length) return out;
    } catch(e){}
  }
  const {lines, blocks} = frontBlocks(text, /^(quiz|title)$/);
  const pieces = blocks.length ? blocks.map((b, k) => ({meta: b.meta, body: lines.slice(b.end, k + 1 < blocks.length ? blocks[k + 1].line : lines.length)}))
    : [{meta: {}, body: lines}];
  if (blocks.length && blocks[0].line > 0 && lines.slice(0, blocks[0].line).some(l => /^\s*(Q(uestion)?\s*)?\d+\s*[.):]\s+\S/i.test(l))) pieces.unshift({meta: {}, body: lines.slice(0, blocks[0].line)});
  return pieces.map(p => {
    let title = p.meta.quiz || p.meta.title || '';
    const body = p.body.slice();
    const h = body.findIndex(l => /^\s*#{1,3}\s+\S/.test(l));
    if (h >= 0 && !body.slice(0, h).some(l => l.trim())){ if (!title) title = body[h].replace(/^\s*#+\s+/, '').trim(); body.splice(h, 1); }
    const rep = {skip: [], warn: []};
    const qz = normQuiz({title: title || base || 'Practice quiz', questions: parseQuestions(body, rep), pick: p.meta.pick != null ? p.meta.pick : p.meta.questions_per_attempt, shuffle: p.meta.shuffle}, base);
    if (qz) QZ_CHECK.set(qz, rep); else if (rep.skip.length) QZ_LOST.push({title: title || base || 'Practice quiz', ...rep});
    return qz;
  }).filter(Boolean);
}
function parseQuestions(L, rep){
  rep = rep || {skip: [], warn: []};
  const qs = []; let cur = null, field = null;
  // Text between questions (a statement, table or scenario, often "Use this for questions 4–6:") belongs to the questions
  // after it, not to nobody: questions are drawn at random and shown alone, so each one carries its own copy.
  let lead = [], shared = null;
  const isDone = c => c && (c.choices.length || c.tf.length || c.ans);
  const takeLead = num => {
    // paragraphs (split at blank lines); a paragraph that's one short line with no punctuation is a section label ("Part 2")
    const paras = []; lead.forEach(l => { if (l === '') { if (paras.length && paras[paras.length - 1].length) paras.push([]); } else { if (!paras.length) paras.push([]); paras[paras.length - 1].push(l); } });
    let lines = paras.filter(pp => pp.length && !(pp.length === 1 && pp[0].length < 60 && !/[.:?)]$|[|$]/.test(pp[0]))).flat(); lead = [];
    if (lines.length){
      const all = lines.join(' '), rng = all.match(/questions?\s+(\d+)\s*(?:-|–|—|to|through|and)\s*(\d+)/i), nxt = all.match(/\bnext\s+(\d+|two|three|four|five|six)\s+questions\b/i);
      // above the first question it's usually a greeting or instructions: keep it only when it's clearly material (it names
      // the questions it's for, or it's a table)
      if (!qs.length && !rng && !nxt && !lines.some(l => /^\|/.test(l))) lines = [];
      // the "use this for questions 4–6" line itself is an instruction, not part of the material
      lines = lines.filter(l => !/questions?\s+\d+\s*(?:-|–|—|to|through|and)\s*\d+|\bnext\s+\w+\s+questions\b/i.test(l) || l.length > 160);
      if (lines.length){
        const words = {two: 2, three: 3, four: 4, five: 5, six: 6};
        shared = rng ? {lines, from: +rng[1], to: +rng[2]} : nxt ? {lines, left: +nxt[1] || words[nxt[1].toLowerCase()]} : {lines, left: 1};
      }
    }
    if (!shared) return [];
    if (shared.from != null){ if (num != null && num >= shared.from && num <= shared.to) return shared.lines; if (num != null && num > shared.to) shared = null; return []; }
    const out = shared.lines; if (--shared.left <= 0) shared = null; return out;
  };
  const startRe = /^\s*(?:Q(?:uestion)?\s*)?(\d+)\s*[.):]\s+(.*)$|^\s*Q\s*[:.)]\s+(.*)$/i;
  const choiceRe = /^\s*(?:[-+]\s+|\*\s+)?(\*|✅|✓)?\s*\(?([a-hA-H])[).]\s+(.*?)\s*(\(correct\)|✅|✓|\*)?\s*$/;
  const tfRe = /^\s*(?:[-+]\s+|\*\s+)?(\*|✅|✓)?\s*(True|False)\s*(\(correct\)|✅|✓|\*)?\s*$/i;
  const metaRe = /^\s*(Correct answer|Answer|Ans|Correct|A|Why|Explanation|Because|Reason|Review|Study|See)\s*:\s*(.*)$/i;
  const wnRe = /^\s*(?:[-+]\s+)?(?:Why not|Why it'?s wrong|Wrong because|Incorrect because|Wrong|Incorrect)\s*:\s*(.*)$/i;
  const flush = () => { if (cur) qs.push(cur); cur = null; field = null; };
  // an answer key at the end ("Answer key: 1. b  2. c", or one "1. b" per line after it) fills in unmarked questions
  const key = {}; let inKey = false;
  const keyPairs = t => { const ps = [...t.matchAll(/(\d+)\s*[.):\-–]?\s*\(?(true|false|[a-h])\)?(?![a-z])/gi)]; return ps.length && t.replace(/(\d+)\s*[.):\-–]?\s*\(?(true|false|[a-h])\)?(?![a-z])/gi, '').replace(/[\s,;|]/g, '').length <= 2 ? ps : null; };
  for (const raw of L){
    const line = raw.replace(/\\\*/g, '*').replace(/\*\*/g, '');   // \* is an escaped mark; **bold** is dropped
    const km = line.match(/^\s*#*\s*(?:answer key|answers|key)\s*:?\s*(.*)$/i);
    if (km){ const ps = km[1].trim() ? keyPairs(km[1]) : []; if (ps){ flush(); inKey = true; ps.forEach(p => { key[+p[1]] = p[2]; }); continue; } }
    if (inKey){ const ps = line.trim() ? keyPairs(line) : []; if (ps){ ps.forEach(p => { key[+p[1]] = p[2]; }); continue; } if (line.trim()) inKey = false; }
    if (!line.trim() || /^\s*(---|\*\*\*|___)\s*$/.test(line) || /^\s*(```|~~~)/.test(line)){ field = null; if (lead.length) lead.push(''); continue; }
    if (/^\s*#{1,6}\s/.test(line)){ field = null; lead = []; continue; }
    let m;
    // "Why not:" right under a choice: why that choice is wrong
    if (cur && (cur.choices.length || cur.tf.length) && (m = line.match(wnRe))){
      const i = cur.choices.length ? cur.choices.length - 1 : (/^t/i.test(cur.tf[cur.tf.length - 1].t) ? 0 : 1);
      cur.wn[i] = m[1].trim(); cur.wnAt = i; field = 'wn'; continue;
    }
    m = line.match(metaRe);
    if (m && cur){
      const k = m[1].toLowerCase(), v = m[2].trim();
      if (/^(why|explanation|because|reason)$/.test(k)){ cur.why = v; field = 'why'; }
      else if (/^(review|study|see)$/.test(k)){ cur.review = v; field = 'review'; }
      else { cur.ans = v; field = null; }
      continue;
    }
    if (cur && (m = line.match(choiceRe)) && (cur.choices.length || cur.q.length) && m[2].toLowerCase() === 'abcdefgh'[cur.choices.length]){
      cur.choices.push(m[3].trim()); if (m[1] || m[4]) cur.marked.push(cur.choices.length - 1); field = null; continue;
    }
    if (cur && !cur.choices.length && (m = line.match(tfRe))){ cur.tf.push({t: m[2], on: !!(m[1] || m[3])}); field = null; continue; }
    if ((m = line.match(startRe))){ flush(); const pre = takeLead(m[1] != null ? +m[1] : null); cur = {num: m[1] != null ? +m[1] : qs.length + 1, q: [...pre, (m[2] != null ? m[2] : m[3]).trim()], choices: [], marked: [], tf: [], wn: [], ans: '', why: '', review: ''}; continue; }
    if (field === 'wn' && cur){ cur.wn[cur.wnAt] += ' ' + line.trim(); continue; }
    if (field && cur){ cur[field] += ' ' + line.trim(); continue; }
    if (!cur || isDone(cur)){ lead.push(line.trim()); continue; }
    if (!cur.choices.length) cur.q.push(line.trim());
  }
  flush();
  // A question that can't be read is left out and reported (rep.skip), never imported with a guessed answer; one that imports
  // but looks off is reported too (rep.warn), so the import preview can show both.
  const clip = t => { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length > 70 ? t.slice(0, 67) + '…' : t; };
  return qs.map((x, n) => {
    const q = x.q.filter(Boolean).join('\n'), out = {q, why: x.why, review: x.review};
    const skip = why => { rep.skip.push({n: x.num, q: clip(q), why}); return null; }, warn = why => rep.warn.push({n: x.num, q: clip(q), why});
    if (!q) return null;
    const last = n === qs.length - 1;
    if (!x.marked.length && !x.ans && !(x.tf.length && x.tf.some(t => t.on)) && key[x.num]){ x.ans = key[x.num]; warn('its answer came from the answer key at the end'); }
    // a true/false question answered by a bare "True" or "False" line under it
    if (x.tf.length === 1 && !x.tf[0].on && !x.ans && !x.choices.length){ x.ans = x.tf[0].t; x.tf = []; }
    if (x.tf.length && !x.choices.length){ x.choices = ['True', 'False']; const on = x.tf.find(t => t.on); if (on) x.marked = [/^t/i.test(on.t) ? 0 : 1]; }
    if (x.choices.length){
      let correct = x.marked.slice();
      const byLine = x.ans ? ansToIdx(x.ans, x.choices) : [];
      if (!correct.length) correct = byLine;
      else if (byLine.length && byLine.join() !== [...new Set(correct)].sort((a, b) => a - b).join()) warn('the * mark and the Answer line disagree; the * mark was used');
      correct = [...new Set(correct)].sort((a, b) => a - b);
      if (!correct.length) return skip(last && !x.why && !x.review ? 'it looks cut off (no right answer)' : x.ans ? `its Answer line (“${clip(x.ans)}”) doesn't match any choice` : 'no choice is marked right');
      const tf = x.choices.length === 2 && /^true$/i.test(x.choices[0]) && /^false$/i.test(x.choices[1]);
      const wn = wnList(x.wn, x.choices.length);
      if (correct.length > 1 && !/\b(all|every|each|apply|select|choose|pick|mark)\b|\bwhich (two|three|four)\b/i.test(q)) warn(`${correct.length} choices are marked right, so it counts only if you pick all of them`);
      if (correct.length === x.choices.length && !tf) warn('every choice is marked right');
      const seen = new Set(); if (x.choices.some(c => { const k = String(c).replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim(); if (seen.has(k)) return true; seen.add(k); return false; })) warn('two choices say the same thing');
      if (!x.why) warn('it has no Why line');
      return {...out, type: correct.length > 1 ? 'multi' : tf ? 'tf' : 'mc', choices: x.choices, correct, ...(wn ? {wn} : {})};
    }
    if (!x.ans) return skip(last ? 'it looks cut off (no choices or answer)' : 'it has no choices and no Answer line');
    if (/^(true|false|t|f)\.?$/i.test(x.ans.trim())) { if (!x.why) warn('it has no Why line'); return {...out, type: 'tf', choices: ['True', 'False'], correct: [/^t/i.test(x.ans.trim()) ? 0 : 1]}; }
    if (oneNum(x.ans) == null) warn('its typed answer isn\'t a single number, so you\'ll mark it yourself');
    return {...out, type: 'short', answer: x.ans};
  }).filter(Boolean);
}
// why each choice is wrong, lined up with the choices; null when there are none
function wnList(a, n){ if (!Array.isArray(a)) return null; const w = Array.from({length: n}, (_, i) => String(a[i] || '').trim()); return w.some(Boolean) ? w : null; }
// "b", "b)", "B and D", "a, c", or the text of the choice itself
function ansToIdx(a, choices){
  const s = String(a).trim();
  if (/^\(?[a-h]\)?(\s*(,|and|&)\s*\(?[a-h]\)?)*\.?$/i.test(s)) return [...new Set(s.match(/[a-h](?![a-z])/gi).map(c => c.toLowerCase().charCodeAt(0) - 97))].filter(i => i < choices.length);
  const m = s.match(/^\(?([a-h])[).]\s+(.*)$/i); if (m && m[1].toLowerCase().charCodeAt(0) - 97 < choices.length) return [m[1].toLowerCase().charCodeAt(0) - 97];
  const k = choices.findIndex(c => normAns(c) === normAns(s)); return k >= 0 ? [k] : [];
}
function normQuestion(x){
  if (!x || typeof x !== 'object') return null;
  let q = String(x.q || x.question || x.prompt || x.text || '').trim(); if (!q) return null;
  // the statement, table or scenario the question is about, if it came in its own field, goes in front of the question
  const ctx = ['context', 'scenario', 'statement', 'passage', 'stem', 'setup', 'case', 'data', 'table', 'code', 'given'].map(k => x[k]).find(v => v && (typeof v === 'string' || Array.isArray(v)));
  if (ctx) q = (Array.isArray(ctx) ? ctx.map(String).join('\n') : String(ctx)).trim() + '\n' + q;
  const out = {q, why: String(x.why || x.explanation || x.reason || '').trim(), review: String(x.review || x.study || x.topic || '').trim()};
  let ch = x.choices || x.options || x.answers;
  if (ch && !Array.isArray(ch) && typeof ch === 'object') ch = Object.values(ch);
  if (Array.isArray(ch) && ch.length >= 2){
    const wn = wnList(Array.isArray(x.whyNot || x.why_not || x.wn) ? (x.whyNot || x.why_not || x.wn) : ch.map(c => c && typeof c === 'object' ? (c.whyNot || c.why_not || c.why || c.explanation || '') : ''), Math.min(8, ch.length));
    if (wn) out.wn = wn;
    ch = ch.map(c => String(c && typeof c === 'object' ? (c.text || c.label || '') : c).replace(/^\(?[a-h][).]\s+/i, '').trim()).slice(0, 8);
    let a = x.correct != null ? x.correct : x.answer != null ? x.answer : x.correctAnswer;
    if (typeof a === 'boolean') a = a ? 'True' : 'False';
    let correct = (Array.isArray(a) ? a : [a]).flatMap(v => typeof v === 'number' ? (v >= 0 && v < ch.length ? [v] : []) : v == null ? [] : ansToIdx(v, ch));
    correct = [...new Set(correct)].sort((p, q2) => p - q2);
    if (!correct.length) return null;
    const tf = ch.length === 2 && /^true$/i.test(ch[0]) && /^false$/i.test(ch[1]);
    return {...out, type: correct.length > 1 ? 'multi' : tf ? 'tf' : 'mc', choices: ch, correct};
  }
  const a = x.answer != null ? x.answer : x.correct;
  if (typeof a === 'boolean') return {...out, type: 'tf', choices: ['True', 'False'], correct: [a ? 0 : 1]};
  if (a == null || String(a).trim() === '') return null;
  if (/^(true|false)$/i.test(String(a).trim())) return {...out, type: 'tf', choices: ['True', 'False'], correct: [/^t/i.test(String(a).trim()) ? 0 : 1]};
  return {...out, type: 'short', answer: String(a).trim()};
}
function normQuiz(o, base){
  if (!o || typeof o !== 'object') return null;
  const raw = Array.isArray(o.questions) ? o.questions : [];
  // questions parsed from text are already in shape; JSON ones go through normQuestion
  const ready = x => x && ((x.type === 'short' && typeof x.answer === 'string' && x.answer.trim()) || (['mc', 'tf', 'multi'].includes(x.type) && Array.isArray(x.choices) && Array.isArray(x.correct) && x.correct.length && x.correct.every(i => Number.isInteger(i) && i >= 0 && i < x.choices.length))) && typeof x.q === 'string';
  const questions = raw.map(x => {
    const q = ready(x) ? {type: x.type, q: x.q, choices: x.choices, correct: x.correct, answer: x.answer, why: x.why || '', review: x.review || ''} : normQuestion(x);
    if (q && ready(x) && x.choices){ const wn = wnList(x.wn, x.choices.length); if (wn) q.wn = wn; }
    if (!q) return null;
    q.id = x && typeof x.id === 'string' ? x.id : qqid();
    if (x && x.st && typeof x.st === 'object') q.st = {seen: +x.st.seen || 0, right: +x.st.right || 0, lastOk: typeof x.st.lastOk === 'boolean' ? x.st.lastOk : null, last: +x.st.last || 0,
      streak: +x.st.streak || 0, missed: typeof x.st.missed === 'boolean' ? x.st.missed : x.st.lastOk === false};
    return q;
  }).filter(Boolean);
  if (!questions.length) return null;
  const now = Date.now();
  return {id: o.id && typeof o.id === 'string' ? o.id : qid(), title: String(o.title || o.quiz || o.name || base || 'Practice quiz').trim().slice(0, 120), questions,
    pick: parsePick(o.pick != null ? o.pick : o.questionsPerAttempt), shuffle: !(o.shuffle === false || /^(no|false|off|0)$/i.test(String(o.shuffle == null ? '' : o.shuffle).trim())),
    prevSet: Array.isArray(o.prevSet) ? o.prevSet.filter(v => typeof v === 'string') : [],
    created: +o.created || now, updated: +o.updated || now, best: o.best != null ? +o.best : null, last: o.last != null ? +o.last : null, tries: +o.tries || 0, lastAt: +o.lastAt || 0,
    scores: Array.isArray(o.scores) ? o.scores.map(Number).filter(v => v >= 0 && v <= 100).slice(-500) : [],
    hist: Array.isArray(o.hist) ? o.hist.filter(h => h && +h.at && +h.n > 0).slice(-HIST_MAX) : []};
}
const quizAvg = qz => qz.scores && qz.scores.length ? qz.scores.reduce((a, b) => a + b, 0) / qz.scores.length : null;
// questions per attempt: a number, 0 for "all", or null for the default (10)
function parsePick(v){
  if (v == null || String(v).trim() === '') return null;
  if (/^(all|every|0)$/i.test(String(v).trim())) return 0;
  const n = parseInt(v, 10); return n > 0 ? n : null;
}
const perAttempt = qz => { const n = qz.questions.length; return qz.pick === 0 ? n : Math.min(qz.pick || 10, n); };
// when a quiz's questions are replaced (editing, re-importing), questions with the same text keep their id and history
function carryStats(oldQs, newQs){
  const by = new Map(); (oldQs || []).forEach(x => by.set(normAns(x.q), x));
  const used = new Set();
  newQs.forEach(x => { const o = by.get(normAns(x.q)) || (x.id && (oldQs || []).find(y => y.id === x.id)); if (o && !used.has(o.id)){ used.add(o.id); x.id = o.id; if (o.st) x.st = o.st; } else if (!x.id || used.has(x.id)) x.id = qqid(); });
  return newQs;
}
function normQuizzes(v){ return Array.isArray(v) ? v.map(x => normQuiz(x)).filter(Boolean) : []; }

/* ---- writing quizzes back out, in the same text format ---- */
function quizToText(qz){
  const out = ['---', `quiz: ${qz.title}`];
  if (qz.pick != null) out.push(`pick: ${qz.pick === 0 ? 'all' : qz.pick}`);
  if (qz.shuffle === false) out.push('shuffle: no');
  out.push('---');
  qz.questions.forEach((x, k) => {
    out.push('', `${k + 1}. ${x.q}`);
    if (x.type === 'short') out.push(`Answer: ${x.answer}`);
    else if (x.type === 'tf' && x.wn) ['True', 'False'].forEach((c, i) => { out.push(`${x.correct.includes(i) ? '*' : ''}${c}`); if (x.wn[i]) out.push(`   Why not: ${x.wn[i]}`); });
    else if (x.type === 'tf') out.push(`Answer: ${x.choices[x.correct[0]]}`);
    else x.choices.forEach((c, i) => { out.push(`${x.correct.includes(i) ? '*' : ''}${'abcdefgh'[i]}) ${c}`); if (x.wn && x.wn[i]) out.push(`   Why not: ${x.wn[i]}`); });
    if (x.why) out.push(`Why: ${x.why}`);
    if (x.review) out.push(`Review: ${x.review}`);
  });
  return out.join('\n') + '\n';
}
// add quizzes to a guide; with replace, a quiz with the same title gets the new questions and keeps its scores
function addQuizzes(g, list, replace){
  const qs = guideQuizzes(g); let added = 0, replaced = 0;
  list.forEach(qz => {
    const same = replace && qs.find(x => x.title.toLowerCase() === qz.title.toLowerCase());
    if (same){ same.questions = carryStats(same.questions, qz.questions); if (qz.pick != null) same.pick = qz.pick; same.updated = Date.now(); replaced++; }
    else { qs.push({...qz, id: qs.some(x => x.id === qz.id) ? qid() : qz.id}); added++; }
  });
  g.updated = Date.now();
  if (added) achBump('quizzes', added);
  return {added, replaced};
}

/* ---- the quizzes section of a guide ---- */
const pctText = v => v == null ? '–' : `${Math.round(v)}%`;
function agoText(t){
  if (!t) return '';
  const d0 = new Date(); d0.setHours(0, 0, 0, 0);
  const n = Math.round((d0 - new Date(new Date(t).setHours(0, 0, 0, 0))) / 864e5);
  return n <= 0 ? 'today' : n === 1 ? 'yesterday' : n < 7 ? `${n} days ago` : new Date(t).toLocaleDateString(undefined, {month: 'short', day: 'numeric'});
}
function quizSummary(g){
  const qs = guideQuizzes(g), tried = qs.filter(q => q.best != null);
  return {n: qs.length, best: tried.length ? Math.round(tried.reduce((s, q) => s + q.best, 0) / tried.length) : null};
}
// which tab a guide is showing: 'guide' or 'quizzes', remembered per guide
const guideTab = g => { const t = P.gTabs && P.gTabs[g.id]; return t === 'quizzes' || t === 'cheat' || t === 'teach' || t === 'games' ? t : 'guide'; };
function setGuideTab(id, t){
  const m = P.gTabs || (P.gTabs = {});
  if (t === 'quizzes' || t === 'cheat' || t === 'teach' || t === 'games') m[id] = t; else delete m[id];
  Object.keys(m).forEach(k => { if (!guideById(k)) delete m[k]; });
  saveP();
}
/* ---- quiz timer (one setting for every quiz): none, a stopwatch, or a time limit set per question, so it fits however
   many questions an attempt draws. When a time limit runs out the quiz is handed in, like a real exam. ---- */
let QT = Object.assign({mode: 'off', per: 60, hide: false}, store.get('fb.qtimer', {}));
const qtSave = () => store.set('fb.qtimer', QT);
const QT_PER = [30, 45, 60, 90, 120, 180];
const qtClock = ms => { const t = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, sec = String(t % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`; };
const qtPer = v => v < 60 ? `${v} seconds` : `${v / 60} minute${v === 60 ? '' : 's'}`;
function qtControl(){
  return `<div class="g-qzt"><label class="g-qzt-l">Timer <select id="qzTimer">${[['off', 'No timer'], ['clock', 'Stopwatch'], ['limit', 'Time limit']].map(([v, l]) => `<option value="${v}"${QT.mode === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
    ${QT.mode === 'limit' ? `<label class="g-qzt-l"><select id="qzPer" aria-label="Time per question">${QT_PER.map(v => `<option value="${v}"${QT.per === v ? ' selected' : ''}>${qtPer(v)} per question</option>`).join('')}</select></label><small class="hint">A 10-question attempt gets ${qtClock(QT.per * 10000)}. When time runs out, your quiz is handed in.</small>`
      : QT.mode === 'clock' ? '<small class="hint">Counts up while you work. Your time is saved with your score.</small>' : ''}</div>`;
}
function quizPage(g){
  const qs = guideQuizzes(g), sm = quizSummary(g), tries = qs.reduce((n, q) => n + (q.tries || 0), 0), qn = qs.reduce((n, q) => n + q.questions.length, 0);
  const card = qz => {
    const n = qz.questions.length, per = perAttempt(qz), seen = qz.questions.filter(x => x.st && x.st.seen).length, missed = qz.questions.filter(inMistakes).length;
    return `<div class="card g-qz-card" data-qcard="${qz.id}"><div class="g-qz-info"><b>${esc(qz.title)}</b><small class="g-qz-match" hidden></small>
      <small>${[per < n ? `Bank of ${n} questions · ${per} per attempt` : `${n} question${n === 1 ? '' : 's'}`, qz.tries ? `${qz.tries} attempt${qz.tries === 1 ? '' : 's'}` : 'not taken yet', qz.lastAt ? `last taken ${agoText(qz.lastAt)}` : ''].filter(Boolean).join(' · ')}</small>
      ${seen ? `<small>${seen} of ${n} seen · ${missed ? `<span class="neg">${missed} in the mistake bank</span>` : 'none missed right now'}</small>` : ''}</div>
    ${qz.tries ? `<div class="g-qz-scores"><span><b class="${qz.best === 100 ? 'pos' : ''}">${pctText(qz.best)}</b><small>best</small></span><span><b>${pctText(qz.last)}</b><small>last</small></span><span><b>${pctText(quizAvg(qz))}</b><small>avg</small></span></div>
      <span class="bar2 g-qz-bar"><i style="width:${qz.best}%"></i></span>` : ''}
    <div class="g-qz-btns"><button class="small-btn accent" data-qz="take" data-q="${qz.id}">${qz.tries ? 'Retake' : 'Take quiz'}</button>${(qz.hist || []).length ? `<button class="small-btn" data-qz="hist" data-q="${qz.id}">History</button>` : ''}<button class="small-btn" data-qz="edit" data-q="${qz.id}">Edit</button><button class="small-btn" data-qz="export" data-q="${qz.id}">Export</button><button class="small-btn" data-qz="del" data-q="${qz.id}">Delete</button></div></div>`; };
  return `<div class="g-qz-page">
    <div class="g-qz-top">${qs.length ? `<div class="pf-kv g-qz-sum"><span><b>${qs.length}</b><small>quiz${qs.length === 1 ? '' : 'zes'} · ${qn} questions</small></span><span><b>${sm.best != null ? sm.best + '%' : '–'}</b><small>average best score</small></span><span><b>${tries}</b><small>attempt${tries === 1 ? '' : 's'}</small></span></div>` : '<span class="g-bar-sp"></span>'}
      <div class="g-qz-new"><button class="small-btn" data-qz="new">+ New quiz</button><button class="small-btn accent" data-qz="import">Import quiz</button></div></div>
    ${qs.length ? `${qtControl()}${resumeCard(g)}<div class="g-qz-cards2">${weakCard(g)}${mistakeCard(g)}${qs.length > 1 ? mixedCard(g) : ''}</div>${qs.length > 1 ? qzToolbar(g) : ''}<div class="g-qz-grid">${qs.map(card).join('')}</div><div class="card g-qz-none" hidden><b>No quizzes match</b><p class="hint">Try other words, or <button class="link-btn" data-qzf="clear">clear the search and filter</button>.</p></div>`
      : `<div class="card g-empty"><b>No practice quizzes yet</b><p>Write one yourself, or ask your AI for a question bank on this guide's topic and import the file it gives you. <b>Import quiz</b> has instructions you can copy straight to it.</p><div class="g-empty-btns"><button class="small-btn" data-qz="new">+ New quiz</button><button class="small-btn accent" data-qz="import">Import quiz</button></div></div>`}
  </div>`;
}

/* ---- finding quizzes: search titles and questions, filter by how you're doing, sort ---- */
const QF = {};   // per guide: {q, f, s}
const qfOf = g => QF[g.id] || (QF[g.id] = {q: '', f: 'all', s: 'default'});
function qzStatus(qz){
  if (!qz.tries) return 'new';
  const missed = qz.questions.filter(inMistakes).length;
  return qz.best != null && qz.best >= 80 && !missed ? 'good' : 'work';
}
function qzToolbar(g){
  const f = qfOf(g), qs = guideQuizzes(g), n = k => qs.filter(q => k === 'all' || qzStatus(q) === k).length;
  const chip = (k, l) => `<button class="g-qzf-chip" data-qzf="f" data-v="${k}" aria-pressed="${f.f === k}">${l}<small>${n(k)}</small></button>`;
  return `<div class="g-qzf"><input type="search" id="qzSearch" placeholder="Search quizzes and questions" value="${esc(f.q)}" aria-label="Search quizzes and questions" autocomplete="off">
    <div class="g-qzf-chips" role="group" aria-label="Show">${chip('all', 'All')}${chip('new', 'Not taken')}${chip('work', 'Needs work')}${chip('good', 'Done well')}</div>
    <label class="g-qzf-sort">Sort <select id="qzSort">${[['default', 'Default'], ['name', 'Name'], ['recent', 'Recently taken'], ['low', 'Lowest score'], ['high', 'Highest score']].map(([v, l]) => `<option value="${v}"${f.s === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
    <small class="hint g-qzf-n" aria-live="polite"></small></div>`;
}
// filters the cards already on the page, so typing never redraws (or loses) the search box
function qzFilter(){
  const g = guideById(gView), grid = document.querySelector('#guidesBody .g-qz-grid'); if (!g || !grid || !$('#qzSearch')) return;
  const f = qfOf(g), qs = guideQuizzes(g), words = f.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const has = (t, w) => w.every(x => t.includes(x));
  const rows = qs.map((qz, i) => {
    const title = qz.title.toLowerCase();
    const hits = words.length && !has(title, words) ? qz.questions.filter(x => has([x.q, ...(x.choices || []), x.answer || '', x.why || ''].join(' ').toLowerCase(), words)).length : 0;
    const ok = (!words.length || has(title, words) || hits) && (f.f === 'all' || qzStatus(qz) === f.f);
    return {qz, i, ok, hits};
  });
  const nat = (a, b) => a.qz.title.localeCompare(b.qz.title, undefined, {numeric: true, sensitivity: 'base'});
  const sc = (r, d) => r.qz.tries ? r.qz.best : d;
  const order = rows.slice().sort(f.s === 'name' ? nat : f.s === 'recent' ? (a, b) => (b.qz.lastAt || 0) - (a.qz.lastAt || 0) || a.i - b.i
    : f.s === 'low' ? (a, b) => sc(a, 101) - sc(b, 101) || a.i - b.i : f.s === 'high' ? (a, b) => sc(b, -1) - sc(a, -1) || a.i - b.i : (a, b) => a.i - b.i);
  order.forEach(r => { const c = grid.querySelector(`[data-qcard="${r.qz.id}"]`); if (!c) return; grid.appendChild(c); c.hidden = !r.ok;
    const m = c.querySelector('.g-qz-match'); m.hidden = !r.hits; m.textContent = r.hits ? `${r.hits} matching question${r.hits === 1 ? '' : 's'}` : ''; });
  const shown = rows.filter(r => r.ok).length, none = document.querySelector('#guidesBody .g-qz-none');
  if (none) none.hidden = !!shown;
  const nEl = document.querySelector('#guidesBody .g-qzf-n'); if (nEl) nEl.textContent = shown === qs.length ? '' : `${shown} of ${qs.length}`;
}
$('#page-guides').addEventListener('input', e => { if (e.target.id !== 'qzSearch') return; const g = guideById(gView); if (!g) return; qfOf(g).q = e.target.value; qzFilter(); });
$('#page-guides').addEventListener('change', e => { if (e.target.id !== 'qzSort') return; const g = guideById(gView); if (!g) return; qfOf(g).s = e.target.value; qzFilter(); });
$('#page-guides').addEventListener('click', e => {
  const b = e.target.closest('[data-qzf]'); if (!b) return; const g = guideById(gView); if (!g) return; const f = qfOf(g);
  if (b.dataset.qzf === 'f'){ f.f = b.dataset.v; document.querySelectorAll('#guidesBody [data-qzf="f"]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); }
  else if (b.dataset.qzf === 'clear'){ f.q = ''; f.f = 'all'; const i = $('#qzSearch'); if (i) i.value = ''; document.querySelectorAll('#guidesBody [data-qzf="f"]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.v === 'all'))); }
  qzFilter();
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && e.target.id === 'qzSearch' && e.target.value){ e.target.value = ''; const g = guideById(gView); if (g){ qfOf(g).q = ''; qzFilter(); } } });

// what the import preview shows about the quizzes it found: questions left out (and why), and ones to check
function qzCheckHtml(list){
  const rows = []; let skipN = 0, warnN = 0;
  list.forEach(qz => { const r = QZ_CHECK.get(qz); if (!r) return; skipN += r.skip.length; warnN += r.warn.length;
    r.skip.forEach(x => rows.push(`<li class="neg"><b>Left out${x.n ? ` #${x.n}` : ''}:</b> ${x.q ? `“${esc(x.q)}” ` : ''}${esc(x.why)}${list.length > 1 ? ` <small>(${esc(qz.title)})</small>` : ''}</li>`));
    r.warn.forEach(x => rows.push(`<li><b>Check #${x.n}:</b> “${esc(x.q)}” ${esc(x.why)}${list.length > 1 ? ` <small>(${esc(qz.title)})</small>` : ''}</li>`)); });
  QZ_LOST.forEach(l => { skipN += l.skip.length; l.skip.forEach(x => rows.push(`<li class="neg"><b>Left out${x.n ? ` #${x.n}` : ''}:</b> “${esc(x.q)}” ${esc(x.why)} <small>(${esc(l.title)}: nothing in it could be read)</small></li>`)); });
  if (!rows.length) return '';
  return `<div class="g-imp-check"><b>${skipN ? `${skipN} question${skipN === 1 ? '' : 's'} couldn't be read and will be left out.` : ''}${skipN && warnN ? ' ' : ''}${warnN ? `${warnN} to check.` : ''}</b>${skipN ? '<small class="hint">Fix them in the text (or ask your AI to resend them) and paste again, or import the rest and add them later with Edit.</small>' : ''}<ul>${rows.slice(0, 40).join('')}${rows.length > 40 ? `<li>…and ${rows.length - 40} more</li>` : ''}</ul></div>`;
}
/* ---- importing into a guide ---- */
function openQuizImport(g){
  qImportFound = []; qImportGuide = g.id;
  $('#gImpBody').innerHTML = `<h3 id="gImpTitle">Import practice quizzes</h3>
    <p class="hint">Into <b>${esc(g.title)}</b>. Text (.md, .txt) or JSON. One file can hold several quizzes: start each with its own <code>---</code> / <code>quiz: Title</code> / <code>---</code> block.</p>
    <div class="g-imp-row"><label class="small-btn accent g-file">Choose files<input type="file" id="gImpFile" accept=".md,.markdown,.txt,.json,text/markdown,text/plain,application/json" multiple hidden></label><span class="hint">or paste below</span></div>
    <textarea id="gImpText" placeholder="${esc(QZ_FORMAT.split('\n').slice(0, 9).join('\n'))}\n…"></textarea>
    <label class="g-imp-chk"><input type="checkbox" id="gImpReplace" checked> Update quizzes with the same title instead of adding copies (keeps your scores)</label>
    <div id="gImpFound" class="g-imp-found"></div>
    <div class="g-imp-btns"><button class="small-btn" data-gi="cancel">Cancel</button><button class="small-btn accent" data-qi="go" disabled>Import</button></div>
    <details class="g-help" open><summary>Instructions for AI</summary><p>Copy this, add your topic at the end, and send it to your AI. Then import what it gives you.</p>
      <button class="small-btn" data-qi="copy">Copy instructions</button></details>
    <details class="g-help"><summary>The format</summary><pre>${esc(QZ_FORMAT)}</pre>
      <p><code>pick:</code> is how many questions each attempt draws from the bank (or <code>all</code>). Leave it out for 10. Put <code>*</code> in front of the right choice's letter. Mark several for a “select all” question. True/false and short-answer questions use an <code>Answer:</code> line instead of choices. A <code>Why not:</code> line under a wrong choice says why that choice is wrong. <code>Why not:</code>, <code>Why:</code> and <code>Review:</code> are optional; they're shown after you answer.</p></details>`;
  $('#gImpModal').hidden = false;
  const show = () => {
    const n = qImportFound.length, qn = qImportFound.reduce((s, q) => s + q.questions.length, 0), btn = $('#gImpModal [data-qi="go"]');
    const have = guideQuizzes(guideById(qImportGuide) || {quizzes: []});
    $('#gImpFound').innerHTML = n ? `<b>${n} quiz${n === 1 ? '' : 'zes'} found · ${qn} question${qn === 1 ? '' : 's'}</b><ul>${qImportFound.map(qz => {
        const types = {}; qz.questions.forEach(x => types[x.type] = (types[x.type] || 0) + 1);
        const tn = {mc: 'multiple choice', tf: 'true/false', multi: 'select all', short: 'short answer'};
        const ex = have.some(x => x.title.toLowerCase() === qz.title.toLowerCase());
        return `<li><b>${esc(qz.title)}</b><small>${[`${qz.questions.length} questions`, Object.entries(types).map(([t, c]) => `${c} ${tn[t]}`).join(', '), ex ? 'already exists' : 'new'].join(' · ')}</small></li>`; }).join('')}</ul>${qzCheckHtml(qImportFound)}` : qzCheckHtml([]);
    btn.disabled = !n; btn.textContent = n ? `Import ${n} quiz${n === 1 ? '' : 'zes'}` : 'Import';
  };
  $('#gImpText').oninput = () => { qImportFound = $('#gImpText').value.trim() ? parseQuizzes($('#gImpText').value) : []; show(); };
  $('#gImpFile').onchange = e => {
    const files = [...e.target.files]; if (!files.length) return;
    const lost = []; Promise.all(files.map(f => f.text().then(t => { const r = parseQuizzes(t, f.name); lost.push(...QZ_LOST); return r; }))).then(lists => { qImportFound = lists.flat(); QZ_LOST = lost; $('#gImpText').value = ''; show(); if (!qImportFound.length) toast("Couldn't find a quiz in that file."); });
  };
  setTimeout(() => $('#gImpText').focus(), 30);
}
$('#gImpModal').addEventListener('click', e => {
  if (e.target.closest('[data-qi="copy"]')){
    try { navigator.clipboard.writeText(QZ_CLAUDE).then(() => toast('Instructions copied. Add your topic and send it to your AI.'), () => toast("Couldn't copy here.")); } catch(err){ toast("Couldn't copy here."); }
    return;
  }
  if (!e.target.closest('[data-qi="go"]')) return;
  const g = guideById(qImportGuide); if (!g) return;
  const {added, replaced} = addQuizzes(g, qImportFound, $('#gImpReplace').checked);
  saveGuides(); $('#gImpModal').hidden = true; setGuideTab(g.id, 'quizzes'); renderGuides(); window.scrollTo(0, 0);
  toast([added ? `Imported ${added} quiz${added === 1 ? '' : 'zes'}` : '', replaced ? `updated ${replaced}` : ''].filter(Boolean).join(', ') + '.');
});

/* ---- taking a quiz: every question on one page, answered in any order, graded when you submit ---- */
// QR = {gid, mode: 'quiz' | 'mistakes', qid, full, bank, items: [{q: quiz id, k: question index, perm}],
//       ans: [choice indexes or typed text], grade: [true / false / null = short answer waiting for you to mark it],
//       submitted, saved, cleared, prevBest, onlyMissed}
function shuffled(a){ a = a.slice(); for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
// Draw an attempt from the bank: unseen and recently missed questions are likeliest, ones you keep getting right
// show up less (never zero), and last attempt's set is avoided when the bank is big enough.
function drawQuestions(qz, k = perAttempt(qz)){
  const n = qz.questions.length, prev = new Set(qz.prevSet || []);
  const keyed = qz.questions.map((x, i) => {
    const st = x.st || {};
    let w = !st.seen ? 4 : st.lastOk === false ? 5 : 0.4 + 2 * (1 - Math.min(st.right || 0, st.seen) / st.seen);
    if (prev.has(x.id)) w *= n >= 2 * k ? 0.1 : n > k ? 0.5 : 1;
    return {i, key: Math.pow(Math.random(), 1 / w)};
  });
  return shuffled(keyed.sort((a, b) => b.key - a.key).slice(0, k).map(o => o.i));
}
// Choices are shuffled unless the quiz says not to, it's true/false, or a choice points at the others
// ("All of the above", "Both A and B"), in which case that question keeps its order.
const POINTS_AT_OTHERS = /\b(above|below|of these|of the preceding)\b|\b(both|neither)\b|^\(?[a-h]\)?\s*(,|and|&|or)\s*\(?[a-h]\)?(\W|$)|\b[a-h] (and|or) [a-h]\b/i;
// an explanation that names a choice by its letter ("b is right", "choice (c)") would point at the wrong one once shuffled
const NAMES_A_LETTER = /\b(?:choices?|options?|answers?|letters?)\s*\(?[a-h]\)?(?![a-z])|(?:^|[\s,;])\(?[a-h]\)\s+(?:is|was|would|isn't|can't)\b|\b[a-h]\s+is\s+(?:right|correct|wrong|incorrect)\b/i;
function choicePerm(qz, x){
  const ids = (x.choices || []).map((_, i) => i);
  if (qz.shuffle === false || x.type === 'tf' || x.type === 'short' || x.choices.some(c => POINTS_AT_OTHERS.test(c)) || [x.why, ...(x.wn || [])].some(t => NAMES_A_LETTER.test(t || ''))) return ids;
  return shuffled(ids);
}
// A typed answer: true (right), false (wrong) or null (you mark it). When the answer and what you typed are each one number,
// the app marks it. The same value in any form ("$1,250", "1250", "8 neutrons", "6.022 x 10^23", "3/4" for 0.75) is right,
// and so is a more precise number that rounds to the answer (3.1416 for 3.14). Any other difference is wrong, however small
// (1,250.5 for 1,250), except one that fits when the answer is rounded to the digits you typed (3.1 for 3.14): that one,
// and a percent typed as a decimal (0.035 for 3.5%), is left for you to mark.
const SUP = {'⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': '-', '⁺': ''};
function numOf(s){
  let t = String(s == null ? '' : s).replace(/<[^>]*>/g, '').replace(/\$\$/g, '').replace(/\\times|\\cdot/g, '×').replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, '$1/$2')
    .replace(/[−–]/g, '-').replace(/\\%/g, '%').replace(/[{}]/g, '')
    .replace(/\s*(?:×|\*|\bx\b)\s*10\s*\^?\s*([-+]?\d+)/gi, 'e$1').replace(/10([⁻⁺]?[⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g, (m, e) => 'e' + [...e].map(c => SUP[c]).join(''))
    .replace(/\s*×\s*e/g, 'e').replace(/(\d),(?=\d{3}(?!\d))/g, '$1').trim();
  // one number, maybe with $, %, a fraction, and words or a unit after it ("8 neutrons", "12 g/mol", "9.8 m/s^2")
  const m = t.match(/^(?:[A-Za-z ]*[=:]\s*)?\$?\s*([-+]?(?:\d+\.?\d*|\.\d+))(?:e([-+]?\d+))?(?:\s*\/\s*(\d+(?:\.\d+)?))?\s*(%)?\s*(?:[A-Za-zµ°Ω][^\d]*(?:\^?\d+)?[^\d]*)?$/i);
  if (!m) return null;
  const digits = m[1], dec = (digits.split('.')[1] || '').length, exp = m[2] ? +m[2] : 0;
  let v = parseFloat(digits) * Math.pow(10, exp), step = Math.pow(10, exp - dec);
  if (m[3]){ const d = parseFloat(m[3]); if (!d) return null; v /= d; step = 0; }   // a fraction is exact
  return isFinite(v) ? {v, step, pct: !!m[4], sci: !!m[2]} : null;
}
const oneNum = s => { const n = numOf(s); return n ? n.v : null; };
function shortGrade(typed, answer){
  const a = numOf(answer), t = numOf(typed);
  if (!a || !t) return normAns(typed) === normAns(answer) && normAns(typed) ? true : null;   // text: only an exact match is marked
  const near = (x, y) => Math.abs(x - y) <= 1e-9 * Math.max(1, Math.abs(x), Math.abs(y));
  if (near(a.v, t.v)) return true;
  if (a.pct && !t.pct && near(a.v / 100, t.v)) return null;               // 0.035 typed for 3.5%
  // more digits that round to the answer: right when the answer itself is rounded (it has decimals or is in scientific
  // notation), but only yours to mark when it's a whole number, which is usually exact (1,249.9 for 1,250)
  if (a.step && t.step < a.step && Math.abs(t.v - a.v) <= a.step / 2 + 1e-12 * Math.abs(a.v)) return a.step < 1 || a.sci ? true : null;
  if (t.step > a.step && Math.abs(t.v - a.v) <= t.step / 2 + 1e-12 * Math.abs(a.v)) return null;          // fewer digits: maybe fine, you decide
  return false;
}
const normAns = s => String(s).toLowerCase().replace(/<[^>]*>/g, '').replace(/[^a-z0-9.%$=+\-]+/g, ' ').replace(/\b(the|a|an)\b/g, ' ').replace(/\s+/g, ' ').trim();
// a question's text: its lines, with any | table | rows shown as a real table (a statement or data the question is about)
function qInline(s){
  const L = String(s || '').split('\n'); let h = '', prevTable = false;
  for (let i = 0; i < L.length; i++){
    if (/^\s*\|.*\|\s*$/.test(L[i])){ const rows = []; while (i < L.length && /^\s*\|.*\|\s*$/.test(L[i])) rows.push(L[i++]); i--; h += qTable(rows); prevTable = true; }
    else { h += (h && !prevTable ? '<br>' : '') + mdInline(L[i]); prevTable = false; }
  }
  return h;
}
function qTable(rows){
  const cells = r => r.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
  const sep = r => /^\s*\|?\s*:?-{2,}/.test(r) && cells(r).every(c => /^:?-+:?$/.test(c));
  const head = rows.length > 1 && sep(rows[1]), body = rows.filter(r => !sep(r));
  const num = c => /^[-−(]?\$?[\d,.]+%?\)?$/.test(c.replace(/\s/g, ''));
  return `<table class="q-tbl">${body.map((r, k) => `<tr>${cells(r).map(c => k === 0 && head ? `<th>${mdInline(c)}</th>` : `<td${num(c) ? ' class="n"' : ''}>${mdInline(c)}</td>`).join('')}</tr>`).join('')}</table>`;
}

/* per-question history and the mistake bank */
const inMistakes = x => !!(x.st && (typeof x.st.missed === 'boolean' ? x.st.missed : x.st.lastOk === false));
// returns 'cleared' when this answer takes the question out of the mistake bank
function recordAnswer(x, ok){
  const was = inMistakes(x), st = x.st || (x.st = {seen: 0, right: 0, lastOk: null, last: 0, streak: 0, missed: false});
  st.seen++; st.lastOk = ok; st.last = Date.now();
  if (ok){ st.right++; st.streak = (st.streak || 0) + 1; st.missed = was && st.streak < 2; return was && !st.missed ? 'cleared' : ''; }
  st.streak = 0; st.missed = true; return '';
}
function mistakePool(g){
  const out = [];
  guideQuizzes(g).forEach(qz => qz.questions.forEach((x, k) => { if (inMistakes(x)) out.push({q: qz.id, k, x}); }));
  return out;
}

const runQuiz = id => { const g = QR && guideById(QR.gid); return g ? guideQuizzes(g).find(x => x.id === id) : null; };
function itemQ(it){ const qz = runQuiz(it.q), x = qz && qz.questions[it.k]; return x ? {qz, x: it.ty && canType(x) ? typedView(x) : x} : null; }
// Number questions are interchangeable: a multiple-choice question whose choices are all plain numbers is sometimes asked
// typed instead (about 1 in 4 times), marked like any typed number. The view shares the question's history (st), so the
// answer counts toward it and the mistake bank as usual.
// a plain number: $1,250, 3.5%, 0.48, or one in scientific notation like 1.51 × 10^24 (also written in $$ … $$)
const PLAIN_NUM = /^[-−]?\$?\d[\d,]*(\.\d+)?(×10\^?[-−]?\d+)?%?$/;
const plainChoice = c => String(c).replace(/\$\$/g, '').replace(/\\times|\\cdot/g, '×').replace(/[{}\s]/g, '').replace(/(\d)[x*](?=10)/gi, '$1×');
const canType = x => x.type === 'mc' && x.correct.length === 1 && x.choices.length >= 2 && x.choices.every(c => PLAIN_NUM.test(plainChoice(c)));
const TYPE_ODDS = .25;
function typedView(x){
  if (!x.st) x.st = {seen: 0, right: 0, lastOk: null, last: 0, streak: 0, missed: false};
  return {...x, type: 'short', answer: x.choices[x.correct[0]], choices: [], correct: [], wn: null, from: x};
}
function beginRun(g, base, items){
  const quizzes = guideQuizzes(g);
  items = items.filter(it => { const qz = quizzes.find(z => z.id === it.q); return qz && qz.questions[it.k]; });
  if (!items.length){ toast('No questions to practice.'); return; }
  QR = {gid: g.id, ...base, items: items.map(it => { const qz = quizzes.find(z => z.id === it.q), x = qz.questions[it.k]; return {q: it.q, k: it.k, perm: choicePerm(qz, x), ...(canType(x) && Math.random() < TYPE_ODDS ? {ty: 1} : {})}; }),
    ans: items.map(() => null), grade: items.map(() => undefined), flags: new Set(), submitted: false, saved: false, cleared: 0, onlyMissed: false,
    clock: QT.mode !== 'off', t0: Date.now(), limit: QT.mode === 'limit' ? QT.per * items.length * 1000 : 0};
  MBV = null; MXV = null; HV = null; renderGuides(); window.scrollTo(0, 0);
}
// An unfinished attempt is kept on this device (fb.qrun) after every answer, so a reload, a closed tab or a crash doesn't lose
// it: the guide's quiz page offers to pick it up again. Questions are matched by id, so editing the quiz in between is safe.
function qrStash(){
  if (!QR || QR.past || QR.saved || (QR.submitted && !QR.grade.some(v => v === null))) return;
  const g = guideById(QR.gid); if (!g) return;
  const items = QR.items.map(it => { const qz = guideQuizzes(g).find(z => z.id === it.q), x = qz && qz.questions[it.k]; return x ? {q: it.q, x: x.id, perm: it.perm, ...(it.ty ? {ty: 1} : {})} : null; });
  store.set('fb.qrun', {gid: QR.gid, mode: QR.mode, qid: QR.qid || null, full: QR.full, bank: QR.bank, nQuizzes: QR.nQuizzes || 0, items, ans: QR.ans, flags: [...QR.flags],
    clock: QR.clock, limit: QR.limit, spent: QR.submitted ? (QR.took || 0) : Date.now() - QR.t0, at: Date.now(),
    ...(QR.submitted ? {submitted: true, grade: QR.grade, cleared: QR.cleared, timeUp: !!QR.timeUp} : {})});
}
const qrDrop = () => store.set('fb.qrun', null);
function qrSaved(g){ const r = store.get('fb.qrun', null); return r && r.gid === g.id && Array.isArray(r.items) && r.items.length ? r : null; }
function qrResume(g){
  const r = qrSaved(g); if (!r) return;
  const idx = [], items = [];
  r.items.forEach((e, i) => { if (!e) return; const qz = guideQuizzes(g).find(z => z.id === e.q), k = qz ? qz.questions.findIndex(x => x.id === e.x) : -1; if (k < 0) return;
    const n = (qz.questions[k].choices || []).length, ok = Array.isArray(e.perm) && e.perm.length === n && e.perm.every(v => v >= 0 && v < n);
    items.push({q: e.q, k, perm: ok ? e.perm : choicePerm(qz, qz.questions[k]), ...(e.ty ? {ty: 1} : {})}); idx.push(i); });
  if (!items.length){ qrDrop(); toast('The questions in that attempt are gone from the quiz.'); renderGuides(); return; }
  QR = {gid: g.id, mode: r.mode, qid: r.qid, full: r.full && items.length === r.items.length, bank: r.bank, nQuizzes: r.nQuizzes, items,
    ans: idx.map(i => r.ans[i] == null ? null : r.ans[i]), grade: items.map(() => undefined), flags: new Set(idx.map((i, j) => r.flags.includes(i) ? j : -1).filter(j => j >= 0)),
    submitted: false, saved: false, cleared: 0, onlyMissed: false, clock: r.clock, t0: Date.now() - (r.spent || 0), limit: r.limit || 0};
  // handed in but some typed answers still waiting for you to mark them: the rest were already scored and recorded
  if (r.submitted && Array.isArray(r.grade) && items.length === r.items.length){ Object.assign(QR, {submitted: true, grade: idx.map(i => r.grade[i] === undefined ? false : r.grade[i]), cleared: r.cleared || 0, took: r.spent || 0, timeUp: !!r.timeUp}); }
  else if (r.submitted){ qrDrop(); toast('That attempt changed too much to pick up.'); renderGuides(); return; }
  MBV = null; MXV = null; HV = null; renderGuides(); window.scrollTo(0, 0);
}
function resumeCard(g){
  const r = qrSaved(g); if (!r) return '';
  const qz = r.qid && guideQuizzes(g).find(z => z.id === r.qid), name = r.mode === 'mistakes' ? 'Mistake bank practice' : r.mode === 'mixed' ? 'Mixed test' : qz ? qz.title : 'Practice quiz';
  const done = (r.ans || []).filter(a => Array.isArray(a) ? a.length : a && String(a).trim()).length;
  const left = r.submitted && Array.isArray(r.grade) ? r.grade.filter(v => v === null).length : 0;
  return `<div class="card g-qz-resume"><div class="g-mb-info"><b>Unfinished: ${esc(name)}</b><small>${left ? `handed in · ${left} typed answer${left === 1 ? '' : 's'} to mark` : `${done} of ${r.items.length} answered`} · ${agoText(r.at)}</small></div><div class="g-mb-btns"><button class="small-btn" data-qz="discard">Discard</button><button class="small-btn accent" data-qz="resume">Pick up where you left off</button></div></div>`;
}
function startQuiz(g, qz, retry){
  if (retry) return beginRun(g, {mode: 'quiz', qid: qz.id, full: false, bank: qz.questions.length}, retry);
  const ks = drawQuestions(qz);
  qz.prevSet = ks.map(k => qz.questions[k].id); saveGuides();
  beginRun(g, {mode: 'quiz', qid: qz.id, full: true, bank: qz.questions.length}, ks.map(k => ({q: qz.id, k})));
}
// up to 10 from the mistake bank, leaning toward the ones missed most often
function startMistakes(g, retry){
  if (retry) return beginRun(g, {mode: 'mistakes', full: false, bank: 0}, retry);
  const pool = mistakePool(g);
  if (!pool.length){ toast('Nothing in the mistake bank right now.'); return; }
  const pick = pool.map(o => ({o, key: Math.pow(Math.random(), 1 / (2 + Math.max(0, (o.x.st ? o.x.st.seen - o.x.st.right : 0))))}))
    .sort((a, b) => b.key - a.key).slice(0, 10).map(({o}) => ({q: o.q, k: o.k}));
  beginRun(g, {mode: 'mistakes', full: false, bank: 0}, shuffled(pick));
}

/* weak spots: the questions you miss most, ones you flagged, and recent misses (across the guide's quizzes).
   A question drops off once you've gotten it right 3 times in a row. */
function weakFlags(g){       // how often each question was flagged in recent attempts
  const m = new Map();
  guideQuizzes(g).forEach(qz => (qz.hist || []).slice(-20).forEach(h => (h.it || []).forEach(it => { if (it.f && it.x) m.set(it.x, (m.get(it.x) || 0) + 1); })));
  return m;
}
function weakPool(g){
  const fl = weakFlags(g), out = [];
  guideQuizzes(g).forEach(qz => qz.questions.forEach((x, k) => {
    const st = x.st; if (!st || !st.seen || (st.streak || 0) >= 3) return;
    const misses = Math.max(0, st.seen - st.right), flags = Math.min(3, (fl.get(x.id) || 0) + (st.fl ? 1 : 0));
    if (!misses && !flags) return;
    const score = (st.lastOk === false ? 1.5 : 0) + misses / st.seen * 2 + flags * .5 + (inMistakes(x) ? .5 : 0) - (st.streak || 0) * .4;
    out.push({q: qz.id, k, x, score});
  }));
  return out.sort((a, b) => b.score - a.score);
}
function startWeak(g, n, retry){
  if (retry) return beginRun(g, {mode: 'weak', full: false, bank: 0, n}, retry);
  const pool = weakPool(g);
  if (!pool.length){ toast('No weak spots right now.'); return; }
  beginRun(g, {mode: 'weak', full: false, bank: 0, n}, shuffled(pool.slice(0, n || pool.length).map(o => ({q: o.q, k: o.k}))));
}
function weakCard(g){
  const N = weakPool(g).length;
  const btns = !N ? '' : N <= 10 ? `<button class="small-btn accent" data-wk="0">Practice ${N}</button>`
    : [10, 20].filter(k => k < N).map(k => `<button class="small-btn" data-wk="${k}">Practice ${k}</button>`).join('') + `<button class="small-btn accent" data-wk="0">All ${N}</button>`;
  return `<div class="card g-mb g-wk${N ? '' : ' quiet'}"><div class="g-mb-info"><b>Weak spots</b>
      <small>${N ? `${N} weak question${N === 1 ? '' : 's'}, weakest first` : 'No weak spots right now'}</small>
      <small class="hint">The questions you miss most, ones you flagged, and recent misses. A question drops off after 3 right in a row.</small></div>
    <div class="g-mb-btns">${btns}</div></div>`;
}

/* mixed tests: questions drawn from several of the guide's quizzes into one test */
const mixedOf = g => g.mixed || (g.mixed = {sel: null, n: 20, best: null, last: null, tries: 0, lastAt: 0, scores: []});
// the quizzes picked for a mixed test (all of them until you change it; quizzes added later are included)
function mixedSel(g){ const m = mixedOf(g), qs = guideQuizzes(g); return Array.isArray(m.sel) ? qs.map(q => q.id).filter(id => m.sel.includes(id) || !(m.known || []).includes(id)) : qs.map(q => q.id); }
function setMixedSel(g, ids){ const m = mixedOf(g); m.sel = ids; m.known = guideQuizzes(g).map(q => q.id); saveGuides(); }
// spread the questions evenly over the chosen quizzes (a quiz with fewer questions hands its share to the others),
// then draw within each quiz the usual way: unseen and recently missed questions first
function drawMixed(g, ids, n){
  const qs = ids.map(id => guideQuizzes(g).find(q => q.id === id)).filter(Boolean);
  const room = qs.map(q => q.questions.length), take = qs.map(() => 0);
  let left = Math.min(n, room.reduce((a, b) => a + b, 0));
  while (left > 0){
    const open = qs.map((_, k) => k).filter(k => take[k] < room[k]);
    const each = Math.max(1, Math.floor(left / open.length));
    for (const k of shuffled(open)){ if (!left) break; const add = Math.min(each, room[k] - take[k], left); take[k] += add; left -= add; }
  }
  const items = [];
  qs.forEach((qz, k) => { if (take[k]) drawQuestions(qz, take[k]).forEach(i => items.push({q: qz.id, k: i})); });
  return shuffled(items);
}
function startMixed(g, retry){
  if (retry) return beginRun(g, {mode: 'mixed', full: false, bank: 0}, retry);
  const m = mixedOf(g), ids = mixedSel(g), total = ids.reduce((a, id) => a + (guideQuizzes(g).find(q => q.id === id) || {questions: []}).questions.length, 0);
  const items = drawMixed(g, ids, Math.min(m.n || 20, total));
  beginRun(g, {mode: 'mixed', full: true, bank: total, nQuizzes: ids.length}, items);
}
function mixedCard(g){
  const m = mixedOf(g), avg = quizAvg(m);
  return `<div class="card g-mx"><div class="g-mb-info"><b>Mixed test</b>
      <small>${m.tries ? `${m.tries} test${m.tries === 1 ? '' : 's'} · last taken ${agoText(m.lastAt)}` : 'Combine questions from several quizzes into one test'}</small></div>
    ${m.tries ? `<div class="g-qz-scores"><span><b class="${m.best === 100 ? 'pos' : ''}">${pctText(m.best)}</b><small>best</small></span><span><b>${pctText(m.last)}</b><small>last</small></span><span><b>${pctText(avg)}</b><small>avg</small></span></div>` : ''}
    <div class="g-mb-btns">${(m.hist || []).length ? '<button class="small-btn" data-mx="hist">History</button>' : ''}<button class="small-btn accent" data-mx="setup">${m.tries ? 'New mixed test' : 'Set up a test'}</button></div></div>`;
}
function renderMixedSetup(){
  $('#guidesBody').classList.add('narrow');
  const g = guideById(MXV); if (!g){ MXV = null; return renderGuides(); }
  const m = mixedOf(g), qs = guideQuizzes(g), sel = new Set(mixedSel(g));
  const avail = qs.filter(q => sel.has(q.id)).reduce((a, q) => a + q.questions.length, 0), n = Math.min(m.n || 20, avail);
  const chips = [10, 20, 30, 50].filter(v => v < avail).concat([avail]);
  $('#guidesBody').innerHTML = `<div class="g-bar"><button class="small-btn" data-mx="back">← Back to quizzes</button></div>
    <div class="qx-title"><h2>Mixed test</h2><small class="hint">${esc(g.title)}</small></div>
    <div class="card mx-setup">
      <div class="mx-h"><div class="h first">Quizzes to include</div><span class="g-bar-sp"></span><button class="link-btn" data-mx="all">${sel.size === qs.length ? 'Clear all' : 'Select all'}</button></div>
      <div class="mx-list">${qs.map(q => `<label class="mx-q"><input type="checkbox" data-mxq="${q.id}" ${sel.has(q.id) ? 'checked' : ''}><span>${esc(q.title)}</span><small>${q.questions.length} question${q.questions.length === 1 ? '' : 's'}</small></label>`).join('')}</div>
      <div class="h">Number of questions</div>
      <div class="mx-n"><span class="seg">${chips.map(v => `<button data-mxn="${v}" aria-pressed="${v === n}">${v === avail ? `All ${v}` : v}</button>`).join('')}</span>
        <input type="number" id="mxN" min="1" max="${avail}" value="${n}" aria-label="Number of questions"><small class="hint">of ${avail} available</small></div>
      <p class="hint mx-note">Questions are spread evenly across the quizzes you pick, favoring ones you haven't seen or got wrong. Mixed tests keep their own scores and don't change the quizzes' scores.</p>
      <div class="qz-row"><span class="g-bar-sp"></span><button class="small-btn accent" data-mx="start" ${sel.size && avail ? '' : 'disabled'}>${sel.size ? `Start ${n}-question test` : 'Pick at least one quiz'}</button></div>
    </div>`;
}

// labels in the order and letters you saw
function shownLabel(it, x, i){ return x.type === 'tf' ? x.choices[i] : `${LETTERS[it.perm.indexOf(i)]}) ${x.choices[i]}`; }
const inShownOrder = (it, arr) => arr.slice().sort((a, b) => it.perm.indexOf(a) - it.perm.indexOf(b));
const isAnswered = i => { const a = QR.ans[i]; return Array.isArray(a) ? a.length > 0 : !!(a && String(a).trim()); };
const TYPE_TAG = {multi: 'Select all that apply', tf: 'True or false', short: 'Short answer'};

function qxCard(i){
  const it = QR.items[i], cur = itemQ(it);
  if (!cur) return QR.past ? `<div class="card qx-q gone ${QR.grade[i] ? 'ok' : 'bad'}" id="qx-${i}" data-i="${i}"><div class="qx-qhead"><span class="qz-l">${i + 1}</span></div>
    <p class="hint">This question was removed from the quiz after this attempt. You got it ${QR.grade[i] ? 'right' : 'wrong'}.</p></div>` : '';
  const {qz, x} = cur, a = QR.ans[i], sub = QR.submitted, gr = QR.grade[i], answered = isAnswered(i), flag = QR.flags.has(i);
  const state = sub ? (gr === true ? ' ok' : gr === false ? ' bad' : ' pend') : answered ? ' done' : '';
  let body;
  if (x.type === 'short'){
    body = sub ? `<p class="qx-yours"><span class="hint">Your answer:</span> ${answered ? esc(a) : '<em>no answer</em>'}</p>`
      : `<input type="text" class="qx-short" data-qx="short" data-i="${i}" value="${esc(a || '')}" placeholder="Type your answer" autocomplete="off" aria-label="Answer to question ${i + 1}">`;
  } else {
    const picked = a || [];
    body = `<div class="qz-choices${x.type === 'multi' ? ' multi' : ''}">${it.perm.map((ci, d) => {
      // a crossed-out choice (you've ruled it out) is struck through until you pick it or un-cross it; grading shows them plainly
      const on = picked.includes(ci), xo = !sub && ((QR.xo || {})[i] || []).includes(ci), cls = (sub ? (x.correct.includes(ci) ? ' right' : on ? ' wrong' : ' dim') : on ? ' on' : '') + (xo ? ' xo' : '');
      const lt = x.type === 'tf' ? (ci ? 'False' : 'True') : LETTERS[d];
      return `<div class="qz-chrow"><button class="qz-ch${cls}" data-qx="pick" data-i="${i}" data-c="${ci}" ${sub ? 'disabled' : ''} aria-pressed="${on}"><span class="qz-l">${x.type === 'tf' ? (ci ? 'F' : 'T') : LETTERS[d]}</span><span class="qz-t">${qInline(x.choices[ci])}</span>${sub && x.correct.includes(ci) ? '<span class="qz-mark">✓</span>' : sub && on ? '<span class="qz-mark">✗</span>' : ''}</button>${sub ? '' : `<button class="qz-xo" data-qx="xo" data-i="${i}" data-c="${ci}" aria-pressed="${xo}" aria-label="${xo ? 'Bring back' : 'Cross out'} ${lt}" title="${xo ? 'Bring this choice back' : 'Cross out this choice'} (or right-click it)"><s>abc</s></button>`}</div>`; }).join('')}</div>`;
  }
  let fb = '';
  if (sub){
    const ans = x.type === 'short' ? qInline(x.answer) : inShownOrder(it, x.correct).map(c => esc(shownLabel(it, x, c))).join(', ');
    if (gr === null) fb = `<div class="qz-fb"><b>The answer:</b> ${ans}<div class="qz-self"><span>Did you get it?</span><button class="small-btn qz-yes" data-qx="self" data-i="${i}" data-ok="1">I got it right</button><button class="small-btn qz-no" data-qx="self" data-i="${i}" data-ok="0">I got it wrong</button></div></div>`;
    else {
      // why the choice you picked is wrong, then why the right answer is right, then the other wrong choices
      const wn = x.type !== 'short' && x.wn ? x.wn : null, picked = x.type !== 'short' ? (a || []) : [];
      const mine = wn ? inShownOrder(it, picked.filter(c => !x.correct.includes(c) && wn[c])) : [];
      const rest = wn ? inShownOrder(it, x.choices.map((_, c) => c).filter(c => !x.correct.includes(c) && wn[c] && !mine.includes(c))) : [];
      const wl = c => `<p class="qz-wn"><b>Why ${esc(shownLabel(it, x, c))} is wrong:</b> ${qInline(wn[c])}</p>`;
      fb = `<div class="qz-fb ${gr ? 'ok' : 'bad'}"><b>${gr ? 'Correct.' : answered ? 'Not quite.' : 'Not answered.'}</b>${gr && x.type !== 'short' ? '' : ` The answer is <b>${ans}</b>.`}
      ${mine.map(wl).join('')}${x.why ? `<p>${!gr && mine.length ? '<b>Why the answer is right:</b> ' : ''}${qInline(x.why)}</p>` : ''}${rest.length ? `<details class="qz-wnall"><summary>Why the other choices are wrong</summary>${rest.map(wl).join('')}</details>` : ''}`;
      // asked typed: if what you typed is one of the wrong choices, say why that number is wrong
      const hit = x.from && x.from.wn && answered && !gr ? x.from.choices.findIndex((c, k) => !x.from.correct.includes(k) && x.from.wn[k] && shortGrade(a, c) === true) : -1;
      if (hit >= 0) fb = fb.replace('</b>.', `</b>.<p class="qz-wn"><b>Why ${esc(x.from.choices[hit])} is wrong:</b> ${qInline(x.from.wn[hit])}</p>`);
      fb += `${!gr && x.review ? `<p class="qz-rev"><b>Review:</b> ${qInline(x.review)}</p>` : ''}</div>`;
    }
  }
  return `<div class="card qx-q${state}${flag ? ' flagged' : ''}" id="qx-${i}" data-i="${i}">
    <div class="qx-qhead"><span class="qz-l">${i + 1}</span>${TYPE_TAG[x.type] ? `<small class="qx-tag">${TYPE_TAG[x.type]}</small>` : ''}${QR.mode !== 'quiz' ? `<small class="hint qx-from">${esc(qz.title)}</small>` : ''}<span class="g-bar-sp"></span>
      ${QR.past ? (flag ? '<span class="qx-flag on">🚩 Flagged</span>' : '') : `<button class="qx-flag" data-qx="flag" data-i="${i}" aria-pressed="${flag}">${flag ? '🚩 Flagged' : '⚑ Flag'}</button>`}</div>
    <div class="qz-q">${qInline(x.q)}</div>${body}${fb}</div>`;
}
// the clock in the quiz bar: time left (time limit), time so far (stopwatch, which you can hide), or the time it took
function qtBadge(){
  if (QR.submitted) return QR.took ? `<span class="qx-time done" title="Time taken">⏱ ${qtClock(QR.took)}${QR.limit ? `<small> of ${qtClock(QR.limit)}</small>` : ''}</span>` : '';
  if (!QR.clock) return '';
  const used = Date.now() - QR.t0;
  if (QR.limit){ const left = QR.limit - used; return `<span class="qx-time limit${left <= 60000 ? ' low' : left <= QR.limit * .2 ? ' warn' : ''}" id="qxTime" role="timer" aria-label="Time left">⏱ ${qtClock(left)}</span>`; }
  return QT.hide ? `<button class="qx-time hid" id="qxTime" data-qx="time" title="Show the stopwatch">⏱ Show time</button>` : `<button class="qx-time" id="qxTime" data-qx="time" title="Hide the stopwatch (it keeps running)">⏱ ${qtClock(used)}</button>`;
}
setInterval(() => {
  if (typeof QR === 'undefined' || !QR || QR.submitted || !QR.clock || QR.past) return;
  const used = Date.now() - QR.t0;
  if (QR.limit && used >= QR.limit){ QR.timeUp = true; qxSubmit({dataset: {sure: 1}}); toast('Time’s up! Your quiz was handed in.'); return; }
  const el = document.getElementById('qxTime'); if (el) el.outerHTML = qtBadge();
}, 500);
function qxBar(){
  const n = QR.items.length, flagged = QR.flags.size;
  const right = QR.grade.filter(v => v === true).length, pending = QR.grade.filter(v => v === null).length, answered = QR.items.filter((_, i) => isAnswered(i)).length;
  const dots = QR.items.map((it, i) => {
    const f = QR.flags.has(i), gr = QR.grade[i];
    const cls = QR.submitted ? (gr === true ? ' ok' : gr === false ? ' bad' : ' pend') : isAnswered(i) ? ' a' : '';
    return `<button class="qx-dot${cls}${f ? ' f' : ''}" data-qx="go" data-i="${i}" aria-label="Question ${i + 1}${f ? ', flagged' : ''}">${i + 1}</button>`; }).join('');
  return `<div class="qx-bar-top">${qtBadge()}<span class="qx-status"><b>${QR.submitted ? `${right} / ${n} right` : `${answered} of ${n} answered`}</b>${pending ? ` · ${pending} to mark` : ''}${flagged ? ` · 🚩 ${flagged} flagged` : ''}</span><span class="g-bar-sp"></span>
      ${flagged ? '<button class="small-btn" data-qx="nextflag">Jump to flagged</button>' : ''}${QR.submitted ? '' : '<button class="small-btn accent" data-qx="submit">Submit</button>'}</div>
    <div class="qx-dots">${dots}</div>`;
}
function qxSummary(g){
  const n = QR.items.length, right = QR.grade.filter(v => v === true).length, pending = QR.grade.filter(v => v === null).length;
  const pct = Math.round(right / n * 100), qz = QR.mode === 'quiz' ? runQuiz(QR.qid) : QR.mode === 'mixed' ? mixedOf(g) : null;
  const missed = QR.items.filter((_, i) => QR.grade[i] === false);
  const reviews = [...new Set(missed.map(it => { const c = itemQ(it); return c && c.x.review; }).filter(Boolean))];
  const newBest = QR.full && QR.saved && QR.prevBest != null && pct > QR.prevBest;
  const sub = QR.past ? `Taken ${whenText(QR.past.at)}${QR.past.k ? ` · attempt ${QR.past.k}` : ''}` : pending ? `Mark the ${pending} short answer${pending === 1 ? '' : 's'} below to finish${QR.full ? ' and save your score' : ''}.`
    : QR.mode === 'weak' ? `${weakPool(g).length} weak question${weakPool(g).length === 1 ? '' : 's'} left. Practice rounds don’t change your quiz scores.`
    : QR.mode === 'mistakes' ? `${QR.cleared ? `${QR.cleared} question${QR.cleared === 1 ? '' : 's'} cleared from the mistake bank. ` : ''}${mistakePool(g).length} left in the bank. Practice rounds don’t change your quiz scores.`
    : QR.full ? [newBest ? 'New best!' : '', `Best ${pctText(qz.best)}`, quizAvg(qz) != null ? `Avg ${pctText(quizAvg(qz))}` : '', `${qz.tries} attempt${qz.tries === 1 ? '' : 's'}`].filter(Boolean).join(' · ')
    : QR.mode === 'mixed' ? 'Retry of the ones you missed. It doesn’t change your mixed test scores.'
    : 'Practice round on the ones you missed. It doesn’t change your best score.';
  return `<div class="card qx-res"><div class="qz-score ${pending ? '' : pct === 100 ? 'ok' : pct < 60 ? 'bad' : ''}"><b>${right} / ${n}</b><span>${pct}%</span></div>
    <p class="hint qz-score-sub">${sub}</p>${QR.took ? `<p class="qz-time-sub">${QR.timeUp ? '<b class="neg">Time ran out.</b> ' : ''}Time: <b>${qtClock(QR.took)}</b>${QR.limit ? ` of ${qtClock(QR.limit)}` : ''} · about ${Math.max(1, Math.round(QR.took / 1000 / n))} seconds per question</p>` : ''}
    <div class="qz-row qz-res-btns">${QR.past ? '' : `<button class="small-btn accent" data-qx="retake">${QR.mode === 'weak' ? 'New weak spots round' : QR.mode === 'mistakes' ? 'Practice the mistake bank again' : QR.mode === 'mixed' ? 'New mixed test' : 'Retake with new questions'}</button>${missed.length ? `<button class="small-btn" data-qx="retry">Retry the ${missed.length} missed</button>` : ''}`}
      ${missed.length && missed.length < n ? `<button class="small-btn" data-qx="onlymissed" aria-pressed="${QR.onlyMissed}">${QR.onlyMissed ? 'Show all questions' : 'Show only missed'}</button>` : ''}<button class="small-btn" data-qx="copy">Copy results</button></div>
    <div class="qz-copybox" id="qzCopyBox" hidden><p class="hint">Copying isn't allowed here. Select the text below and copy it yourself.</p><textarea readonly></textarea></div>
    ${reviews.length ? `<div class="qz-revlist"><div class="h">What to review</div><ul>${reviews.map(t => `<li>${qInline(t)}</li>`).join('')}</ul></div>` : ''}
    ${!missed.length && !pending ? '<p class="qz-perfect">Every question right.</p>' : ''}</div>`;
}
function renderQuizRun(){
  $('#guidesBody').classList.add('narrow');
  const g = guideById(QR.gid), qz = QR.mode === 'quiz' ? runQuiz(QR.qid) : null;
  if (!g || (QR.mode === 'quiz' && !qz)){ QR = null; return renderGuides(); }
  const nq = new Set(QR.items.map(it => it.q)).size;
  const n = QR.items.length;
  const title = QR.mode === 'weak' ? 'Weak spots' : QR.mode === 'mistakes' ? 'Mistake bank practice' : QR.mode === 'mixed' ? 'Mixed test' : qz.title;
  const sub = QR.mode === 'weak' ? `${g.title} · your weakest questions` : QR.mode === 'mistakes' ? `${g.title} · questions you've missed` : QR.mode === 'mixed' ? `${g.title} · ${n} question${n === 1 ? '' : 's'} from ${nq} quiz${nq === 1 ? '' : 'zes'}${QR.full ? '' : ' · missed questions only'}` : `${g.title}${QR.full ? (QR.bank > n ? ` · ${n} of ${QR.bank} questions this time` : '') : ' · missed questions only'}`;
  $('#guidesBody').innerHTML = `<div class="g-bar">${QR.past ? '<button class="small-btn" data-qx="hist">← Back to history</button>' : '<button class="small-btn" data-qx="quit">← Back to quizzes</button>'}</div>
    <div class="qx-title"><h2>${esc(title)}</h2><small class="hint">${esc(QR.past ? `${g.title} · ${n} question${n === 1 ? '' : 's'}` : sub)}</small></div>
    ${QR.submitted ? qxSummary(g) : ''}
    <div class="qx-bar card" id="qxBar">${qxBar()}</div>
    <div class="qx-list${QR.onlyMissed ? ' only-missed' : ''}">${QR.items.map((_, i) => qxCard(i)).join('')}</div>
    ${QR.submitted ? '' : `<div class="qx-foot"><span class="hint">${n} question${n === 1 ? '' : 's'}. Answer in any order; nothing is graded until you submit.</span><span class="g-bar-sp"></span><button class="small-btn accent" data-qx="submit">Submit answers</button></div>`}`;
}
// cross a choice out (or bring it back); crossing out the choice you'd picked un-picks it
function qxCross(i, c){
  const xo = QR.xo || (QR.xo = {}), l = xo[i] || [];
  xo[i] = l.includes(c) ? l.filter(v => v !== c) : [...l, c];
  if (xo[i].includes(c) && (QR.ans[i] || []).includes?.(c)) QR.ans[i] = QR.ans[i].filter(v => v !== c);
  qxRefresh(i);
  const btn = document.querySelector(`#qx-${i} .qz-xo[data-c="${c}"]`); btn && btn.focus({preventScroll: true});
}
function qxRefresh(i){
  qrStash();
  const c = document.getElementById('qx-' + i); if (c) c.outerHTML = qxCard(i);
  const b = $('#qxBar'); if (b) b.innerHTML = qxBar();
}
function qxSubmit(btn){
  const un = QR.items.filter((_, i) => !isAnswered(i)).length;
  if (un && !btn.dataset.sure){
    document.querySelectorAll('#guidesBody [data-qx="submit"]').forEach(b => { b.dataset.sure = 1; b.textContent = `${un} unanswered. Submit anyway?`; b.classList.add('danger'); });
    setTimeout(() => document.querySelectorAll('#guidesBody [data-qx="submit"]').forEach(b => { delete b.dataset.sure; b.textContent = b.closest('.qx-foot') ? 'Submit answers' : 'Submit'; b.classList.remove('danger'); }), 4000);
    const first = QR.items.findIndex((_, i) => !isAnswered(i)); const el = document.getElementById('qx-' + first); el && el.scrollIntoView({block: 'center', behavior: motion() === 'off' ? 'auto' : 'smooth'});
    return;
  }
  QR.submitted = true;
  if (QR.clock) QR.took = Math.min(Date.now() - QR.t0, QR.limit || Infinity);
  QR.items.forEach((it, i) => {
    const c = itemQ(it); if (!c) return; const {x} = c, a = QR.ans[i];
    let ok;
    if (x.type === 'short') ok = !isAnswered(i) ? false : shortGrade(a, x.answer);
    else { const p = (a || []).slice().sort((u, v) => u - v); ok = p.length === x.correct.length && p.every((v, j) => v === x.correct[j]); }
    QR.grade[i] = ok;
    if (ok !== null && recordAnswer(x, ok) === 'cleared') QR.cleared++;
    if (QR.flags.has(i)) (x.st || (x.st = {seen: 0, right: 0, lastOk: null, last: 0, streak: 0, missed: false})).fl = Date.now();
  });
  saveGuides(); qxFinish(); if (QR.saved) qrDrop(); else qrStash(); renderQuizRun(); window.scrollTo(0, 0);
}
function qxFinish(){
  if (QR.saved || QR.grade.some(v => v === null)) return;
  QR.saved = true;
  const pct = QR.grade.filter(v => v === true).length / QR.items.length * 100;
  if ((QR.mode === 'quiz' || QR.mode === 'mixed') && QR.full){
    const qz = QR.mode === 'quiz' ? runQuiz(QR.qid) : mixedOf(guideById(QR.gid)); QR.prevBest = qz.best;
    qz.last = pct; qz.best = qz.best == null ? pct : Math.max(qz.best, pct); qz.tries = (qz.tries || 0) + 1; qz.lastAt = Date.now();
    qz.scores = [...(qz.scores || []), pct].slice(-500);
    const rec = {at: Date.now(), r: QR.grade.filter(v => v === true).length, n: QR.items.length, ...(QR.took ? {time: Math.round(QR.took / 1000)} : {}), ...(QR.limit ? {lim: QR.limit / 1000} : {}), ...(QR.timeUp ? {up: 1} : {}),
      it: QR.items.map((it, i) => { const c = itemQ(it); return {q: it.q, x: c ? c.x.id : null, a: QR.ans[i], g: QR.grade[i] === true ? 1 : 0, f: QR.flags.has(i) ? 1 : 0, p: it.perm, ...(it.ty ? {t: 1} : {})}; })};
    const h = qz.hist || (qz.hist = []); h.push(rec);
    if (h.length > HIST_MAX) h.splice(0, h.length - HIST_MAX);
    h.slice(0, Math.max(0, h.length - HIST_FULL)).forEach(o => { delete o.it; });
    QR.rec = rec;
    if (pct === 100){ achBump('quizPerfect'); fx.burst(); }
  }
  saveGuides();
}

/* ---- copying results as plain text, to paste into Claude or anywhere else ---- */
const plain = s => String(s || '').replace(/\s*\n\s*/g, ' / ').trim();
function quizResultsText(){
  const g = guideById(QR.gid); if (!g || !QR.submitted) return '';
  const qz = QR.mode === 'quiz' ? runQuiz(QR.qid) : QR.mode === 'mixed' ? mixedOf(g) : null, n = QR.items.length, right = QR.grade.filter(v => v === true).length;
  const flagged = QR.flags.size;
  const L = [QR.mode === 'weak' ? 'Weak spots practice results' : QR.mode === 'mistakes' ? 'Mistake bank practice results' : QR.mode === 'mixed' ? `Mixed test results (questions from ${new Set(QR.items.map(it => it.q)).size} quizzes)` : `Practice quiz results: ${qz.title}`, `Study guide: ${g.title}${g.cls ? ` (${g.cls})` : ''}`,
    QR.past ? `Score: ${right}/${n} (${Math.round(right / n * 100)}%)${QR.past.k ? ` · attempt ${QR.past.k}` : ''}` : `Score: ${right}/${n} (${Math.round(right / n * 100)}%)${QR.full && QR.bank > n ? ` · ${n} questions drawn from a bank of ${QR.bank}` : ''}${QR.full && QR.saved ? ` · best ${pctText(qz.best)}${quizAvg(qz) != null ? ` · average ${pctText(quizAvg(qz))}` : ''} · attempt ${qz.tries}` : QR.mode === 'quiz' && !QR.full ? ' · retry of missed questions only' : ''}`,
    `Taken: ${new Date(QR.past ? QR.past.at : Date.now()).toLocaleString(undefined, {month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit'})}`];
  if (QR.took) L.push(`Time: ${qtClock(QR.took)}${QR.limit ? ` of a ${qtClock(QR.limit)} time limit` : ''}${QR.timeUp ? ' (time ran out; the quiz was handed in automatically)' : ''}`);
  if (flagged) L.push(`I flagged ${flagged} question${flagged === 1 ? '' : 's'} (marked [FLAGGED]) as ones I want explained.`);
  const reviews = [...new Set(QR.items.filter((_, i) => QR.grade[i] === false).map(it => { const c = itemQ(it); return c && c.x.review; }).filter(Boolean))];
  if (reviews.length) L.push('', 'What to review:', ...reviews.map(t => `- ${plain(t)}`));
  L.push('', 'Questions:');
  QR.items.forEach((it, i) => {
    const c = itemQ(it); if (!c){ if (QR.past) L.push('', `${i + 1}. [${QR.grade[i] ? 'RIGHT' : 'WRONG'}] (this question was removed from the quiz)`); return; } const {qz: z, x} = c, gr = QR.grade[i], a = QR.ans[i];
    L.push('', `${i + 1}. [${gr === true ? 'RIGHT' : gr === false ? 'WRONG' : 'NOT MARKED'}]${QR.flags.has(i) ? ' [FLAGGED]' : ''} ${plain(x.q)}${QR.mode !== 'quiz' ? `  (from: ${plain(z.title)})` : ''}`);
    if (x.type === 'mc' || x.type === 'multi') L.push(`   Choices: ${it.perm.map((ci, d) => `${LETTERS[d]}) ${plain(x.choices[ci])}`).join('  ')}`);
    L.push(`   My answer: ${!isAnswered(i) ? '(no answer)' : x.type === 'short' ? plain(a) : inShownOrder(it, a).map(ci => plain(shownLabel(it, x, ci))).join(', ')}`);
    if (gr !== true) L.push(`   Correct answer: ${x.type === 'short' ? plain(x.answer) : inShownOrder(it, x.correct).map(ci => plain(shownLabel(it, x, ci))).join(', ')}`);
    if (gr === false && x.review) L.push(`   Review: ${plain(x.review)}`);
  });
  return L.join('\n') + '\n';
}
function copyQuizResults(){
  const t = quizResultsText(); if (!t) return;
  const fallback = () => { const box = $('#qzCopyBox'); if (!box) return; box.hidden = false; const ta = box.querySelector('textarea'); ta.value = t; ta.focus(); ta.select(); toast('Select the text and copy it.'); };
  try { navigator.clipboard.writeText(t).then(() => toast('Results copied. Paste them anywhere.'), fallback); } catch(e){ fallback(); }
}

/* ---- attempt history ---- */
const whenText = t => new Date(t).toLocaleString(undefined, {weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit'});
function histOf(g, src){ const o = src === 'mixed' ? mixedOf(g) : guideQuizzes(g).find(q => q.id === src); return o ? {o, h: o.hist || []} : null; }
function renderHistory(){
  $('#guidesBody').classList.add('narrow');
  const g = guideById(HV.gid), hs = g && histOf(g, HV.src); if (!hs){ HV = null; return renderGuides(); }
  const {o, h} = hs, title = HV.src === 'mixed' ? 'Mixed test' : o.title, before = Math.max(0, (o.tries || 0) - h.length);
  const rows = h.map((r, k) => ({r, k})).reverse().map(({r, k}) => {
    const pct = Math.round(r.r / r.n * 100);
    return `<div class="qh-row"><span class="qh-when">${whenText(r.at)}</span><span class="qh-score"><b class="${pct === 100 ? 'pos' : pct < 60 ? 'neg' : ''}">${pct}%</b><small>${r.r} / ${r.n}</small>${r.time ? `<small class="qh-t" title="Time taken">⏱ ${qtClock(r.time * 1000)}${r.up ? ' (ran out)' : ''}</small>` : ''}</span>
      ${r.it ? `<button class="small-btn" data-qh="open" data-k="${k}">View</button>` : '<small class="hint qh-old">Score only</small>'}</div>`;
  }).join('');
  $('#guidesBody').innerHTML = `<div class="g-bar"><button class="small-btn" data-qh="back">← Back to quizzes</button></div>
    <div class="qx-title"><h2>${esc(title)} · history</h2><small class="hint">${esc(g.title)} · ${h.length} saved attempt${h.length === 1 ? '' : 's'}${before ? ` · ${before} earlier attempt${before === 1 ? '' : 's'} from before history was kept (still in your average)` : ''}</small></div>
    <div class="card qh-list">${rows}</div>
    ${h.length > HIST_FULL ? `<p class="hint">Your last ${HIST_FULL} attempts keep every answer; older ones keep the score.</p>` : ''}`;
}
function openAttempt(g, src, k){
  const hs = histOf(g, src), r = hs && hs.h[k]; if (!r || !r.it){ toast('Only the score was kept for that attempt.'); return; }
  const items = r.it.map(e => {
    const qz = guideQuizzes(g).find(z => z.id === e.q), kk = qz ? qz.questions.findIndex(x => x.id === e.x) : -1, x = kk >= 0 ? qz.questions[kk] : null;
    const n = x ? (x.choices || []).length : 0, ok = Array.isArray(e.p) && e.p.length === n && e.p.every(v => v >= 0 && v < n);
    return {q: e.q, k: kk, perm: ok ? e.p : Array.from({length: n}, (_, i) => i), ...(e.t && typeof e.a === 'string' ? {ty: 1} : {})};
  });
  const before = Math.max(0, (hs.o.tries || 0) - hs.h.length);
  QR = {gid: g.id, mode: src === 'mixed' ? 'mixed' : 'quiz', qid: src === 'mixed' ? null : src, full: true, bank: 0, items,
    ans: r.it.map(e => e.a), grade: r.it.map(e => e.g === 1), flags: new Set(r.it.map((e, i) => e.f ? i : -1).filter(i => i >= 0)),
    submitted: true, saved: true, cleared: 0, onlyMissed: false, past: {src, k: before + k + 1, at: r.at}, took: r.time ? r.time * 1000 : 0, limit: r.lim ? r.lim * 1000 : 0, timeUp: !!r.up};
  HV = null; MBV = null; MXV = null; renderGuides(); window.scrollTo(0, 0);
}
$('#page-guides').addEventListener('click', e => {
  const b = e.target.closest('[data-qh]'); if (!b || !HV) return;
  const g = guideById(HV.gid); if (!g) return;
  if (b.dataset.qh === 'back'){ HV = null; setGuideTab(g.id, 'quizzes'); renderGuides(); window.scrollTo(0, 0); }
  else if (b.dataset.qh === 'open') openAttempt(g, HV.src, +b.dataset.k);
});

/* ---- the mistake bank list ---- */
function renderMistakeList(){
  $('#guidesBody').classList.add('narrow');
  const g = guideById(MBV); if (!g){ MBV = null; return renderGuides(); }
  const groups = guideQuizzes(g).map(qz => ({qz, rows: qz.questions.map((x, k) => ({x, k})).filter(r => inMistakes(r.x))})).filter(gr => gr.rows.length);
  const missedN = mistakePool(g).length;
  const row = (qz, {x, k}) => {
    const misses = x.st ? Math.max(0, x.st.seen - x.st.right) : 0;
    return `<div class="mb-row"><div class="mb-q"><div>${qInline(x.q)}</div>
        <small class="hint">missed ${misses} time${misses === 1 ? '' : 's'} · ${x.st && x.st.streak ? `right ${x.st.streak} of 2 in a row` : 'needs 2 right in a row'}</small></div>
      <div class="mb-btns"><button class="small-btn" data-mb="rm" data-q="${qz.id}" data-k="${k}">Remove</button></div></div>`;
  };
  $('#guidesBody').innerHTML = `<div class="g-bar"><button class="small-btn" data-mb="back">← Back to quizzes</button><span class="g-bar-sp"></span><button class="small-btn accent" data-mb="practice" ${missedN ? '' : 'disabled'}>Practice</button></div>
    <div class="qx-title"><h2>Mistake bank</h2><small class="hint">${esc(g.title)} · ${missedN} missed question${missedN === 1 ? '' : 's'}. A question leaves the bank after you get it right twice in a row.</small></div>
    ${groups.length ? groups.map(gr => `<div class="card mb-group"><div class="h first">${esc(gr.qz.title)}</div>${gr.rows.map(r => row(gr.qz, r)).join('')}</div>`).join('')
      : '<div class="card g-empty"><b>Nothing here right now</b><p>Questions you get wrong in this guide’s quizzes land here until you get them right twice in a row.</p></div>'}`;
}
function mistakeCard(g){
  const pool = mistakePool(g), quizzesN = new Set(pool.map(o => o.q)).size, practiceN = Math.min(10, pool.length);
  return `<div class="card g-mb${pool.length ? '' : ' quiet'}"><div class="g-mb-info"><b>Mistake bank</b>
      <small>${pool.length ? `${pool.length} question${pool.length === 1 ? '' : 's'} you've missed across ${quizzesN} quiz${quizzesN === 1 ? '' : 'zes'}` : 'No missed questions right now'}</small>
      <small class="hint">Questions you get wrong land here until you get them right twice in a row.</small></div>
    <div class="g-mb-btns">
      <button class="small-btn" data-mb="view">View all</button><button class="small-btn accent" data-mb="practice" ${practiceN ? '' : 'disabled'}>Practice${practiceN ? ` ${practiceN}` : ''}</button></div></div>`;
}

/* ---- writing and editing quizzes ---- */
// QE = {gid, id (null for a new quiz), title, pick, shuffle, qs (working copies), mode: 'form' | 'text', text, dirty, errs, textWarn}
const QTYPES = [['mc', 'Multiple choice'], ['tf', 'True / false'], ['multi', 'Select all that apply'], ['short', 'Short answer']];
const blankQ = () => ({id: qqid(), type: 'mc', q: '', choices: ['', '', '', ''], correct: [], answer: '', why: '', review: ''});
const workCopy = x => ({...x, choices: x.choices ? x.choices.slice() : [], correct: x.correct ? x.correct.slice() : [], answer: x.answer || '', why: x.why || '', review: x.review || ''});
function openQuizEditor(g, qz){
  QR = null;
  QE = {gid: g.id, id: qz ? qz.id : null, title: qz ? qz.title : '', pick: qz ? qz.pick : null, shuffle: qz ? qz.shuffle !== false : true,
    qs: qz ? qz.questions.map(workCopy) : [blankQ()], mode: 'form', text: '', dirty: false, errs: {}, textWarn: 0};
  renderGuides(); window.scrollTo(0, 0);
  if (!qz) setTimeout(() => { const t = $('#qeTitle'); t && t.focus(); }, 30);
}
function setQType(x, t){
  if (x.type === t) return;
  const from = x.type, chosen = (x.correct || []).map(i => (x.choices[i] || '').trim()).filter(Boolean);
  if (t === 'short'){ x.answer = x.answer || chosen.join(', '); x.choices = []; x.correct = []; }
  else if (t === 'tf'){ x.choices = ['True', 'False']; x.correct = from === 'short' && /^(true|false)$/i.test(x.answer.trim()) ? [/^t/i.test(x.answer.trim()) ? 0 : 1] : chosen.length === 1 && /^(true|false)$/i.test(chosen[0]) ? [/^t/i.test(chosen[0]) ? 0 : 1] : []; }
  else if (from === 'tf' || from === 'short'){ x.choices = from === 'short' && x.answer.trim() ? [x.answer.trim(), '', '', ''] : ['', '', '', '']; x.correct = from === 'short' && x.answer.trim() ? [0] : []; }
  else if (t === 'mc') x.correct = x.correct.slice(0, 1);
  x.type = t;
}
// tidy the working questions into real ones; returns {qs, errs} with errors by question position
function cleanQuestions(list){
  const out = [], errs = {};
  list.forEach((x, k) => {
    const q = String(x.q || '').trim(), filled = (x.choices || []).some(c => String(c).trim()) && x.type !== 'tf';
    if (!q && !filled && !String(x.answer || '').trim() && !(x.why || '').trim() && !(x.review || '').trim()) return;  // an untouched blank: skip it
    const y = {id: x.id || qqid(), type: x.type, q, why: String(x.why || '').trim(), review: String(x.review || '').trim()};
    if (x.st) y.st = x.st;
    let err = !q ? 'Write the question.' : '';
    if (x.type === 'short'){ y.answer = String(x.answer || '').trim(); if (!err && !y.answer) err = 'Write the correct answer.'; }
    else if (x.type === 'tf'){ y.choices = ['True', 'False']; y.correct = x.correct.filter(i => i === 0 || i === 1).slice(0, 1); if (!err && !y.correct.length) err = 'Pick True or False.';
      const wn = wnList(x.wn, 2); if (wn) y.wn = wn.map((w, i) => y.correct.includes(i) ? '' : w); if (y.wn && !y.wn.some(Boolean)) delete y.wn; }
    else {
      const keep = x.choices.map((c, i) => ({c: String(c).trim(), i})).filter(o => o.c);
      y.choices = keep.map(o => o.c).slice(0, 8);
      y.correct = keep.map((o, j) => x.correct.includes(o.i) ? j : -1).filter(j => j >= 0 && j < 8);
      if (x.type === 'mc') y.correct = y.correct.slice(0, 1);
      const wn = wnList(keep.map(o => (x.wn || [])[o.i] || ''), keep.length); if (wn){ y.wn = wn.slice(0, 8).map((w, j) => y.correct.includes(j) ? '' : w); if (!y.wn.some(Boolean)) delete y.wn; }
      if (!err && y.choices.length < 2) err = 'Add at least two choices.';
      else if (!err && !y.correct.length) err = x.type === 'multi' ? 'Tick at least one correct answer.' : 'Tick the correct answer.';
    }
    if (err) errs[k] = err; else out.push(y);
  });
  return {qs: out, errs};
}
const questionStarts = t => String(t || '').split('\n').filter(l => /^\s*(?:\*\*)?\s*(?:Q(?:uestion)?\s*)?\d+\s*[.):]\s+\S|^\s*Q\s*[:.)]\s+\S/i.test(l)).length;
// the editor's questions as text, in order; unfinished ones are written as far as they go, so switching loses nothing
function qeToText(){
  const L = ['---', `quiz: ${QE.title.trim() || 'Untitled quiz'}`, `pick: ${QE.pick === 0 ? 'all' : QE.pick || 10}`];
  if (!QE.shuffle) L.push('shuffle: no');
  L.push('---');
  let num = 0;
  QE.qs.forEach(x => {
    const q = String(x.q || '').trim(), choices = x.type === 'mc' || x.type === 'multi' ? x.choices.map((c, i) => ({c: String(c).trim(), i})).filter(o => o.c) : [];
    if (!q && !choices.length && !String(x.answer || '').trim()) return;
    L.push('', `${++num}. ${q}`);
    if (x.type === 'short') L.push(`Answer: ${String(x.answer || '').trim()}`);
    else if (x.type === 'tf') L.push(`Answer: ${x.correct.length ? x.choices[x.correct[0]] : ''}`);
    else choices.forEach((o, j) => { const c = x.correct.includes(o.i), w = String((x.wn || [])[o.i] || '').trim(); L.push(`${c ? '*' : ''}${'abcdefgh'[j]}) ${o.c}`); if (w && !c) L.push(`   Why not: ${w}`); });
    if (String(x.why || '').trim()) L.push(`Why: ${x.why.trim()}`);
    if (String(x.review || '').trim()) L.push(`Review: ${x.review.trim()}`);
  });
  return L.join('\n') + '\n';
}
// read the text box back into the editor; returns false if questions would be lost and the user hasn't confirmed
function qeFromText(force){
  const parsed = parseQuizzes(QE.text)[0], found = parsed ? parsed.questions.length : 0, starts = questionStarts(QE.text);
  if (!parsed){ QE.textWarn = -1; return false; }
  if (found < starts && !force){ QE.textWarn = starts - found; return false; }
  QE.title = parsed.title; QE.pick = parsed.pick; QE.shuffle = parsed.shuffle;
  QE.qs = carryStats(QE.qs, parsed.questions).map(workCopy);
  QE.textWarn = 0; return true;
}
function renderQuizEditor(){
  $('#guidesBody').classList.add('narrow');
  const g = guideById(QE.gid); if (!g){ QE = null; return renderGuides(); }
  const n = QE.qs.length, pickN = QE.pick === 0 ? '' : (QE.pick || 10);
  const bar = `<div class="g-bar"><button class="small-btn" data-qe="cancel">${QE.dirty ? 'Cancel' : '← Back to quizzes'}</button><span class="g-bar-sp"></span><button class="small-btn accent" data-qe="save">Save quiz</button></div>`;
  const modes = `<div class="seg qe-mode"><button data-qe="mode" data-m="form" aria-pressed="${QE.mode === 'form'}">Questions</button><button data-qe="mode" data-m="text" aria-pressed="${QE.mode === 'text'}">Edit as text</button></div>`;
  const head = `<div class="qe-head"><h2>${QE.id ? 'Edit quiz' : 'New quiz'}</h2><small class="hint">in ${esc(g.title)}</small><span class="g-bar-sp"></span>${modes}</div>`;
  if (QE.mode === 'text'){
    const warn = QE.textWarn === -1 ? "Couldn't find any questions in the text." : QE.textWarn > 0 ? `${QE.textWarn} question${QE.textWarn === 1 ? '' : 's'} can't be read yet (usually a missing correct answer, marked with * or an Answer: line). Fix ${QE.textWarn === 1 ? 'it' : 'them'}, or click again to leave ${QE.textWarn === 1 ? 'it' : 'them'} out.` : '';
    $('#guidesBody').innerHTML = bar + head + `<div class="card qe-textcard"><p class="hint">Same format as importing. The top block holds the title and settings; <code>pick:</code> is questions per attempt (or <code>all</code>).</p>
      <textarea id="qeText" class="qe-text" spellcheck="true">${esc(QE.text)}</textarea><p class="hint" id="qeTextCount">${qeTextCount()}</p>
      ${warn ? `<p class="qe-err">${warn}</p>` : ''}
      <details class="g-help"><summary>The format</summary><pre>${esc(QZ_FORMAT)}</pre></details></div>`;
    return;
  }
  const qcard = (x, k) => {
    const err = QE.errs[k], choiceRows = x.type === 'mc' || x.type === 'multi' ? `<div class="qe-chs">${x.choices.map((c, i) => `<div class="qe-ch"><input type="${x.type === 'multi' ? 'checkbox' : 'radio'}" name="qc${k}" data-qf="correct" data-c="${i}" ${x.correct.includes(i) ? 'checked' : ''} aria-label="Correct answer ${LETTERS[i]}">
        <span class="qz-l">${LETTERS[i]}</span><input type="text" data-qf="choice" data-c="${i}" value="${esc(c)}" placeholder="Choice ${LETTERS[i]}">${x.choices.length > 2 ? `<button class="qe-x" data-qe="rmch" data-c="${i}" aria-label="Remove choice ${LETTERS[i]}">×</button>` : ''}</div>${x.correct.includes(i) ? '' : `<input type="text" class="qe-wn" data-qf="wn" data-c="${i}" value="${esc((x.wn || [])[i] || '')}" placeholder="Why ${LETTERS[i]} is wrong (optional)" aria-label="Why choice ${LETTERS[i]} is wrong">`}`).join('')}
        <div class="qe-row">${x.choices.length < 8 ? `<button class="link-btn" data-qe="addch">+ Add choice</button>` : ''}<small class="hint">${x.type === 'multi' ? 'Tick every correct answer.' : 'Pick the correct answer.'}</small></div></div>`
      : x.type === 'tf' ? `<div class="qe-tf">${['True', 'False'].map((t, i) => `<label class="qe-tfopt"><input type="radio" name="qc${k}" data-qf="correct" data-c="${i}" ${x.correct.includes(i) ? 'checked' : ''}> ${t}</label>`).join('')}<small class="hint">Pick the correct answer.</small></div>`
      : `<div class="qe-short"><input type="text" data-qf="answer" value="${esc(x.answer)}" placeholder="Correct answer"><small class="hint">An exact match is marked right automatically; otherwise you see the answer and mark yourself.</small></div>`;
    return `<div class="card qe-q${err ? ' err' : ''}" data-qi="${k}" id="qe-q${k}">
      <div class="qe-qhead"><span class="qz-l">${k + 1}</span><select data-qf="type" aria-label="Question type">${QTYPES.map(([v, l]) => `<option value="${v}" ${x.type === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
        ${x.st && x.st.seen ? `<small class="hint qe-stat">${x.st.right}/${x.st.seen} right</small>` : ''}<span class="g-bar-sp"></span>
        <button class="small-btn" data-qe="up" ${k ? '' : 'disabled'} aria-label="Move up">↑</button><button class="small-btn" data-qe="down" ${k < n - 1 ? '' : 'disabled'} aria-label="Move down">↓</button><button class="small-btn" data-qe="dup">Duplicate</button><button class="small-btn" data-qe="delq">Delete</button></div>
      <textarea data-qf="q" rows="2" placeholder="Question">${esc(x.q)}</textarea>
      ${choiceRows}
      <div class="qe-notes"><label>Why <small>(shown after answering)</small><input type="text" data-qf="why" value="${esc(x.why)}" placeholder="Explain the answer"></label>
        <label>Review <small>(shown when you miss it)</small><input type="text" data-qf="review" value="${esc(x.review)}" placeholder="e.g. the section or topic to go back to"></label></div>
      ${err ? `<p class="qe-err">${esc(err)}</p>` : ''}</div>`;
  };
  $('#guidesBody').innerHTML = bar + head + `
    <div class="card qe-set"><label class="qe-title">Quiz title<input type="text" id="qeTitle" maxlength="120" value="${esc(QE.title)}" placeholder="e.g. Chapter 5 practice"></label>
      <div class="qe-opts"><label>Questions per attempt<input type="number" id="qePick" min="1" value="${pickN}" ${QE.pick === 0 ? 'disabled' : ''}></label>
        <label class="qe-chk"><input type="checkbox" id="qeAll" ${QE.pick === 0 ? 'checked' : ''}> Use every question each time</label>
        <label class="qe-chk"><input type="checkbox" id="qeShuffle" ${QE.shuffle ? 'checked' : ''}> Shuffle answer choices</label></div>
      <p class="hint" id="qePickHint">${qePickHint()}</p></div>
    <div class="qe-list">${QE.qs.map(qcard).join('')}</div>
    <div class="qe-foot"><button class="small-btn accent" data-qe="add">+ Add question</button><span class="hint">${n} question${n === 1 ? '' : 's'}</span><span class="g-bar-sp"></span><button class="small-btn accent" data-qe="save">Save quiz</button></div>`;
}
function qePickHint(){
  const n = QE.qs.filter(x => String(x.q || '').trim()).length || QE.qs.length, per = QE.pick === 0 ? n : Math.min(QE.pick || 10, n);
  return QE.pick === 0 ? `Every attempt uses all ${n} question${n === 1 ? '' : 's'}, in a new order.`
    : per < n ? `Each attempt draws ${per} of the ${n} questions, favoring ones you haven't seen or got wrong.`
    : `The bank has ${n} question${n === 1 ? '' : 's'}, so each attempt uses all of them in a new order. Add more than ${per} to get different questions each time.`;
}
function qeTextCount(){
  const p = parseQuizzes(QE.text)[0], n = p ? p.questions.length : 0;
  return n ? `${n} question${n === 1 ? '' : 's'} found${p.title ? ` in “${esc(p.title)}”` : ''}.` : 'No questions found yet.';
}
function qeSave(){
  const g = guideById(QE.gid); if (!g) return;
  if (QE.mode === 'text' && !qeFromText(QE.textWarn > 0)){ renderQuizEditor(); toast(QE.textWarn === -1 ? "Couldn't find any questions in the text." : 'Some questions can’t be read. Click Save again to leave them out.'); QE.textWarn = QE.textWarn > 0 ? QE.textWarn : 0; return; }
  const title = QE.title.trim();
  if (!title){ if (QE.mode === 'text'){ QE.mode = 'form'; renderQuizEditor(); } toast('Give the quiz a title.'); $('#qeTitle').focus(); return; }
  const {qs, errs} = cleanQuestions(QE.qs);
  QE.errs = errs;
  const bad = Object.keys(errs);
  if (bad.length){ QE.mode = 'form'; renderQuizEditor(); toast(`${bad.length} question${bad.length === 1 ? ' needs' : 's need'} fixing (marked in red).`); const el = document.getElementById('qe-q' + bad[0]); el && el.scrollIntoView({block: 'center'}); return; }
  if (!qs.length){ toast('Add at least one question.'); return; }
  const quizzes = guideQuizzes(g), now = Date.now(), old = QE.id && quizzes.find(x => x.id === QE.id);
  if (old){
    Object.assign(old, {title, pick: QE.pick, shuffle: QE.shuffle, questions: qs, updated: now});
    old.prevSet = (old.prevSet || []).filter(id => qs.some(x => x.id === id));
  } else {
    quizzes.push({id: qid(), title, questions: qs, pick: QE.pick, shuffle: QE.shuffle, prevSet: [], created: now, updated: now, best: null, last: null, tries: 0, lastAt: 0});
    achBump('quizzes');
  }
  g.updated = now; saveGuides();
  QE = null; setGuideTab(g.id, 'quizzes'); renderGuides(); window.scrollTo(0, 0);
  toast(old ? 'Quiz saved.' : `Quiz created with ${qs.length} question${qs.length === 1 ? '' : 's'}.`);
}
function qeFocus(k, sel){ requestAnimationFrame(() => { const c = document.getElementById('qe-q' + k); if (!c) return; c.scrollIntoView({block: 'nearest'}); const f = c.querySelector(sel || 'textarea'); f && f.focus(); }); }
$('#page-guides').addEventListener('click', e => {
  const b = e.target.closest('[data-qe]'); if (!b || !QE) return;
  const a = b.dataset.qe, card = b.closest('[data-qi]'), k = card ? +card.dataset.qi : -1, x = k >= 0 ? QE.qs[k] : null;
  if (a === 'save') return qeSave();
  if (a === 'cancel'){
    if (QE.dirty && !b.dataset.sure){ b.dataset.sure = 1; b.textContent = 'Discard changes?'; b.classList.add('danger'); setTimeout(() => { if (b.isConnected){ delete b.dataset.sure; b.textContent = 'Cancel'; b.classList.remove('danger'); } }, 3500); return; }
    const gid = QE.gid; QE = null; setGuideTab(gid, 'quizzes'); renderGuides(); window.scrollTo(0, 0); return;
  }
  if (a === 'mode'){
    const m = b.dataset.m; if (m === QE.mode){ return; }
    if (m === 'text'){ QE.text = qeToText(); QE.mode = 'text'; QE.textWarn = 0; QE.errs = {}; renderQuizEditor(); return; }
    if (qeFromText(QE.textWarn > 0)){ QE.mode = 'form'; QE.errs = {}; }
    renderQuizEditor(); return;
  }
  QE.dirty = true;
  if (a === 'add'){ QE.qs.push(blankQ()); renderQuizEditor(); qeFocus(QE.qs.length - 1); return; }
  if (!x) return;
  if (a === 'addch'){ x.choices.push(''); if (x.wn) x.wn.push(''); renderQuizEditor(); qeFocus(k, `[data-qf="choice"][data-c="${x.choices.length - 1}"]`); }
  else if (a === 'rmch'){ const c = +b.dataset.c; x.choices.splice(c, 1); if (x.wn) x.wn.splice(c, 1); x.correct = x.correct.filter(i => i !== c).map(i => i > c ? i - 1 : i); renderQuizEditor(); }
  else if (a === 'up' || a === 'down'){ const j = a === 'up' ? k - 1 : k + 1; if (j < 0 || j >= QE.qs.length) return; [QE.qs[k], QE.qs[j]] = [QE.qs[j], QE.qs[k]]; QE.errs = {}; renderQuizEditor(); qeFocus(j, `[data-qe="${a}"]`); }
  else if (a === 'dup'){ const y = workCopy(x); y.id = qqid(); delete y.st; QE.qs.splice(k + 1, 0, y); QE.errs = {}; renderQuizEditor(); qeFocus(k + 1); }
  else if (a === 'delq'){
    if (!b.dataset.sure && (x.q.trim() || x.choices.some(c => c.trim()))){ b.dataset.sure = 1; b.textContent = 'Click again'; b.classList.add('danger'); setTimeout(() => { if (b.isConnected){ delete b.dataset.sure; b.textContent = 'Delete'; b.classList.remove('danger'); } }, 3500); return; }
    QE.qs.splice(k, 1); if (!QE.qs.length) QE.qs.push(blankQ()); QE.errs = {}; renderQuizEditor();
  }
});
$('#page-guides').addEventListener('input', e => {
  if (!QE) return;
  const t = e.target;
  if (t.id === 'qeTitle'){ QE.title = t.value; QE.dirty = true; return; }
  if (t.id === 'qePick'){ QE.pick = parsePick(t.value) || null; QE.dirty = true; $('#qePickHint').textContent = qePickHint(); return; }
  if (t.id === 'qeText'){ QE.text = t.value; QE.dirty = true; QE.textWarn = 0; clearTimeout(qeTextCount.t); qeTextCount.t = setTimeout(() => { const c = $('#qeTextCount'); if (c) c.innerHTML = qeTextCount(); }, 200); return; }
  const card = t.closest('[data-qi]'), f = t.dataset.qf; if (!card || !f) return;
  const x = QE.qs[+card.dataset.qi]; QE.dirty = true;
  if (f === 'q' || f === 'why' || f === 'review' || f === 'answer') x[f] = t.value;
  else if (f === 'choice') x.choices[+t.dataset.c] = t.value;
  else if (f === 'wn'){ x.wn = x.wn || []; x.wn[+t.dataset.c] = t.value; }
});
$('#page-guides').addEventListener('change', e => {
  if (!QE) return;
  const t = e.target;
  if (t.id === 'qeAll'){ QE.pick = t.checked ? 0 : null; QE.dirty = true; renderQuizEditor(); return; }
  if (t.id === 'qeShuffle'){ QE.shuffle = t.checked; QE.dirty = true; return; }
  const card = t.closest('[data-qi]'), f = t.dataset.qf; if (!card || !f) return;
  const k = +card.dataset.qi, x = QE.qs[k]; QE.dirty = true;
  if (f === 'type'){ setQType(x, t.value); delete QE.errs[k]; renderQuizEditor(); qeFocus(k, '[data-qf="type"]'); }
  else if (f === 'correct'){
    const c = +t.dataset.c;
    if (x.type === 'multi') x.correct = t.checked ? [...new Set([...x.correct, c])].sort((p, q) => p - q) : x.correct.filter(i => i !== c);
    else x.correct = [c];
    // only wrong choices have a "why it's wrong" box
    card.querySelectorAll('.qe-wn').forEach(w => w.remove());
    card.querySelectorAll('.qe-ch').forEach((row, i) => { if (!x.correct.includes(i)){ const w = document.createElement('input'); w.type = 'text'; w.className = 'qe-wn'; w.dataset.qf = 'wn'; w.dataset.c = i;
      w.value = (x.wn || [])[i] || ''; w.placeholder = `Why ${LETTERS[i]} is wrong (optional)`; w.setAttribute('aria-label', `Why choice ${LETTERS[i]} is wrong`); row.after(w); } });
    if (QE.errs[k]){ delete QE.errs[k]; card.classList.remove('err'); const m = card.querySelector('.qe-err'); m && m.remove(); }
  }
});
// Ctrl/Cmd+S saves the quiz
$('#page-guides').addEventListener('keydown', e => { if (QE && (e.ctrlKey || e.metaKey) && e.key === 's'){ e.preventDefault(); qeSave(); } });

/* ---- events ---- */
$('#page-guides').addEventListener('click', e => {
  const b = e.target.closest('[data-qz]'); if (!b) return;
  const a = b.dataset.qz, g = gView && guideById(gView), qz = g && b.dataset.q && guideQuizzes(g).find(x => x.id === b.dataset.q);
  if (a === 'import' && g) openQuizImport(g);
  else if (a === 'take' && qz) startQuiz(g, qz);
  else if (a === 'resume' && g) qrResume(g);
  else if (a === 'discard' && g){ if (!b.dataset.sure){ b.dataset.sure = 1; b.textContent = 'Click again to discard'; b.classList.add('danger'); return; } qrDrop(); renderGuides(); }
  else if (a === 'hist' && qz){ HV = {gid: g.id, src: qz.id}; renderGuides(); window.scrollTo(0, 0); }
  else if (a === 'new' && g) openQuizEditor(g, null);
  else if (a === 'edit' && qz) openQuizEditor(g, qz);
  else if (a === 'export' && qz){
    const txt = quizToText(qz), name = `${slug(qz.title)}.md`;
    if (window.top !== window){ try { navigator.clipboard.writeText(txt).then(() => toast('Quiz copied as text.'), () => toast("Couldn't copy here.")); } catch(err){} }
    else { downloadText(name, txt); toast(`Saved ${name}`); }
  }
  else if (a === 'del' && qz){
    if (!b.dataset.sure){ b.dataset.sure = 1; b.textContent = 'Click again'; b.classList.add('danger'); setTimeout(() => { if (b.isConnected){ delete b.dataset.sure; b.textContent = 'Delete'; b.classList.remove('danger'); } }, 3500); return; }
    g.quizzes = guideQuizzes(g).filter(x => x.id !== qz.id); g.updated = Date.now(); saveGuides(); renderGuides(); toast('Quiz deleted.');
  }
});
$('#page-guides').addEventListener('click', e => {
  const t = e.target.closest('[data-gtab]'); if (!t || !gView) return;
  setGuideTab(gView, t.dataset.gtab); renderGuides();
  const b = document.querySelector(`#page-guides [data-gtab="${t.dataset.gtab}"]`); b && b.focus();
});
$('#page-guides').addEventListener('keydown', e => {
  const t = e.target.closest('[data-gtab]'); if (!t || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
  e.preventDefault(); const order = [...document.querySelectorAll('#page-guides [data-gtab]')].map(x => x.dataset.gtab), k = order.indexOf(t.dataset.gtab), next = order[(k + (e.key === 'ArrowRight' ? 1 : order.length - 1)) % order.length];
  setGuideTab(gView, next); renderGuides(); const b = document.querySelector(`#page-guides [data-gtab="${next}"]`); b && b.focus();
});
// taking a quiz
$('#page-guides').addEventListener('click', e => {
  const b = e.target.closest('[data-qx]'); if (!b || !QR) return;
  const a = b.dataset.qx, i = +b.dataset.i, g = guideById(QR.gid);
  if (a === 'pick' && !QR.submitted){
    const x = itemQ(QR.items[i]).x, c = +b.dataset.c, cur = QR.ans[i] || [];
    if (QR.xo && QR.xo[i]) QR.xo[i] = QR.xo[i].filter(v => v !== c);      // picking a crossed-out choice brings it back
    QR.ans[i] = x.type === 'multi' ? (cur.includes(c) ? cur.filter(v => v !== c) : [...cur, c]) : cur[0] === c ? [] : [c];
    qxRefresh(i);
  }
  else if (a === 'xo' && !QR.submitted) qxCross(i, +b.dataset.c);
  else if (a === 'time'){ QT.hide = !QT.hide; qtSave(); const el = document.getElementById('qxTime'); if (el) el.outerHTML = qtBadge(); }
  else if (a === 'flag'){ if (QR.past) return; QR.flags.has(i) ? QR.flags.delete(i) : QR.flags.add(i); if (QR.rec && QR.rec.it && QR.rec.it[i]){ QR.rec.it[i].f = QR.flags.has(i) ? 1 : 0; saveGuides(); } qxRefresh(i); }
  else if (a === 'go' || a === 'nextflag'){
    let j = i;
    if (a === 'nextflag'){
      const fl = [...QR.flags].sort((u, v) => u - v);
      const now = fl.findIndex(k => { const el = document.getElementById('qx-' + k); return el && el.getBoundingClientRect().top > 140; });
      j = fl[now >= 0 ? now : 0];
    }
    const el = document.getElementById('qx-' + j); if (!el) return;
    el.scrollIntoView({block: 'start', behavior: motion() === 'off' ? 'auto' : 'smooth'});
    el.classList.remove('pulse'); void el.offsetWidth; el.classList.add('pulse');
    const f = el.querySelector('.qx-short, .qz-ch:not(:disabled)'); f && setTimeout(() => f.focus({preventScroll: true}), 350);
  }
  else if (a === 'submit') qxSubmit(b);
  else if (a === 'self'){
    if (QR.grade[i] !== null) return;
    const ok = b.dataset.ok === '1'; QR.grade[i] = ok;
    if (recordAnswer(itemQ(QR.items[i]).x, ok) === 'cleared') QR.cleared++;
    saveGuides(); qxFinish(); if (QR.saved) qrDrop(); else qrStash(); const y = scrollY; renderQuizRun(); scrollTo(0, y);
  }
  else if (a === 'onlymissed'){ QR.onlyMissed = !QR.onlyMissed; renderQuizRun(); }
  else if (a === 'copy') copyQuizResults();
  else if (a === 'hist'){ HV = {gid: QR.gid, src: QR.past.src}; QR = null; renderGuides(); window.scrollTo(0, 0); }
  else if (a === 'retake' || a === 'retry'){
    const missed = QR.items.filter((_, k) => QR.grade[k] === false).map(it => ({q: it.q, k: it.k}));
    if (QR.mode === 'weak') startWeak(g, QR.n, a === 'retry' ? missed : null);
    else if (QR.mode === 'mistakes') startMistakes(g, a === 'retry' ? missed : null);
    else if (QR.mode === 'mixed') startMixed(g, a === 'retry' ? missed : null);
    else startQuiz(g, runQuiz(QR.qid), a === 'retry' ? missed : null);
  }
  else if (a === 'quit'){
    if (!QR.submitted && QR.items.some((_, k) => isAnswered(k)) && !b.dataset.sure){ b.dataset.sure = 1; b.textContent = 'Leave? Answers won’t be saved'; b.classList.add('danger'); setTimeout(() => { if (b.isConnected){ delete b.dataset.sure; b.textContent = '← Back to quizzes'; b.classList.remove('danger'); } }, 3500); return; }
    if (!QR.submitted || QR.saved) qrDrop();   // handed in with answers still to mark: keep it, so the card can finish it
    gView = QR.gid; setGuideTab(QR.gid, 'quizzes'); QR = null; renderGuides(); window.scrollTo(0, 0);
  }
});
$('#page-guides').addEventListener('input', e => {
  if (!QR || QR.submitted || e.target.dataset.qx !== 'short') return;
  const i = +e.target.dataset.i, was = isAnswered(i); QR.ans[i] = e.target.value; qrStash();
  if (was !== isAnswered(i)){ const c = document.getElementById('qx-' + i); c && c.classList.toggle('done', isAnswered(i)); $('#qxBar').innerHTML = qxBar(); }
});
// Enter in a short answer moves on to the next question
$('#page-guides').addEventListener('keydown', e => {
  if (!QR || e.key !== 'Enter' || e.target.dataset.qx !== 'short') return;
  e.preventDefault(); const el = document.getElementById('qx-' + (+e.target.dataset.i + 1));
  if (el){ el.scrollIntoView({block: 'center', behavior: motion() === 'off' ? 'auto' : 'smooth'}); const f = el.querySelector('.qx-short, .qz-ch'); f && f.focus({preventScroll: true}); }
  else { const s = document.querySelector('.qx-foot [data-qx="submit"]'); s && s.focus(); }
});
// mixed test setup
$('#page-guides').addEventListener('click', e => {
  const b = e.target.closest('[data-mx], [data-mxn]'); if (!b || !gView) return;
  const g = guideById(gView); if (!g) return; const m = mixedOf(g);
  if (b.dataset.mxn){ m.n = +b.dataset.mxn; saveGuides(); renderMixedSetup(); return; }
  const a = b.dataset.mx;
  if (a === 'setup'){ MXV = g.id; renderGuides(); window.scrollTo(0, 0); }
  else if (a === 'back'){ MXV = null; setGuideTab(g.id, 'quizzes'); renderGuides(); window.scrollTo(0, 0); }
  else if (a === 'all'){ const qs = guideQuizzes(g); setMixedSel(g, mixedSel(g).length === qs.length ? [] : qs.map(q => q.id)); renderMixedSetup(); }
  else if (a === 'start') startMixed(g);
  else if (a === 'hist'){ HV = {gid: g.id, src: 'mixed'}; renderGuides(); window.scrollTo(0, 0); }
});
$('#page-guides').addEventListener('change', e => {
  const c = e.target.closest('[data-mxq]'); if (!c || !MXV) return;
  const g = guideById(MXV), sel = new Set(mixedSel(g));
  c.checked ? sel.add(c.dataset.mxq) : sel.delete(c.dataset.mxq);
  setMixedSel(g, guideQuizzes(g).map(q => q.id).filter(id => sel.has(id))); renderMixedSetup();
});
$('#page-guides').addEventListener('input', e => {
  if (e.target.id !== 'mxN' || !MXV) return;
  const g = guideById(MXV), m = mixedOf(g), max = +e.target.max, v = Math.max(1, Math.min(max, parseInt(e.target.value, 10) || 1));
  m.n = v; saveGuides();
  document.querySelectorAll('[data-mxn]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.mxn === v));
  const s = document.querySelector('[data-mx="start"]'); if (s) s.textContent = `Start ${v}-question test`;
});
// weak spots
$('#page-guides').addEventListener('click', e => {
  const b = e.target.closest('[data-wk]'); if (!b || !gView) return;
  const g = guideById(gView); if (g) startWeak(g, +b.dataset.wk);
});
// mistake bank
$('#page-guides').addEventListener('click', e => {
  const b = e.target.closest('[data-mb]'); if (!b || !gView) return;
  const g = guideById(gView), a = b.dataset.mb; if (!g) return;
  const qz = b.dataset.q && guideQuizzes(g).find(z => z.id === b.dataset.q), x = qz && qz.questions[+b.dataset.k];
  if (a === 'practice') startMistakes(g);
  else if (a === 'view'){ MBV = g.id; renderGuides(); window.scrollTo(0, 0); }
  else if (a === 'back'){ MBV = null; setGuideTab(g.id, 'quizzes'); renderGuides(); window.scrollTo(0, 0); }
  else if (a === 'rm' && x){ x.st.missed = false; x.st.streak = 0; saveGuides(); const y = scrollY; renderGuides(); scrollTo(0, y); toast('Removed from the mistake bank.'); }

});
// right-click (or long-press on a touch screen) a choice to cross it out
$('#page-guides').addEventListener('contextmenu', e => {
  const b = e.target.closest('.qz-ch[data-qx="pick"]'); if (!b || !QR || QR.submitted || b.disabled) return;
  e.preventDefault(); qxCross(+b.dataset.i, +b.dataset.c);
});
$('#page-guides').addEventListener('change', e => {
  if (e.target.id === 'qzTimer'){ QT.mode = e.target.value; qtSave(); renderGuides(); }
  else if (e.target.id === 'qzPer'){ QT.per = +e.target.value; qtSave(); renderGuides(); }
});
