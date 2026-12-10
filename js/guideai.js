/* ---------- Make a study guide with AI ----------
   The app can't run an AI itself, so this writes the instructions for one: you pick a few options, copy them,
   paste them into Claude (or any AI chat) with your notes, slides or readings, and paste the reply back here.
   The reply is cleaned up (chat text and code-block fences are dropped) before it's imported. */

const GAI_KINDS = {
  exam: ['Exam review', 'Put what is most likely to be tested first, and spend the most space on the hardest, most heavily weighted topics. Finish the guide with a "## Cheat sheet" section that fits on one screen: the formulas, rules, definitions and facts I must know cold.'],
  notes: ['Chapter or lecture notes', 'Make one ## section per chapter, lecture or reading, in the same order as my sources, covering everything in them. Each section opens with a short summary of what it is about.'],
  problems: ['Problem solving', 'For every formula, rule or method: say when to use it, then show a fully worked example with real numbers, one step per line, ending with the answer. After each worked example add a practice problem as a flashcard (Q: the problem, A: the worked answer). Use "> Common mistake:" boxes for the errors students usually make.'],
  reading: ['Reading or essay', 'For each text or chapter: a short summary, the main themes and arguments, key people or characters, important quotes with why each matters (quote only what is in my sources), and connections between texts. Finish with a "## Essay prompts" section: likely prompts, each with a one-line thesis idea and the evidence to use.'],
  vocab: ['Vocabulary and terms', 'Group the terms by topic. For each topic give a table with Term | Meaning | Example, then a flashcard for every single term (Q: the term or a description, A: the other).'],
};
const GAI_DEPTH = {quick: ['Quick', 'Keep it short: the essentials only, about what fits on two pages.'], standard: ['Standard', 'Cover every topic in my sources at a normal level of detail.'], deep: ['In depth', 'Be thorough: cover every detail in my sources, with extra examples and explanation for anything tricky.']};
const GAI_CARDS = {few: ['A few', '2 to 3'], some: ['Some', '4 to 6'], lots: ['Lots', '8 to 12']};
const gaiOpts = () => (P.gAi = Object.assign({kind: 'exam', depth: 'standard', cards: 'some', quiz: 25, cls: '', exam: '', title: ''}, P.gAi || {}));

function gaiPrompt(o, improve){
  const [kindName, kindRule] = GAI_KINDS[o.kind] || GAI_KINDS.exam;
  const front = `---
title: ${o.title || '[a short title for this guide]'}
class: ${o.cls || '[the class, e.g. ACCT 200]'}${o.exam ? `\nexam: ${o.exam}` : '\nexam: [the exam date as YYYY-MM-DD, only if my sources give one]'}
tags: [2 to 4 short tags, comma separated]
---`;
  const quiz = +o.quiz ? `
After the guide, add a practice quiz with ${o.quiz} questions in this format (it starts with its own --- block):

---
quiz: [Quiz title]
pick: ${Math.min(10, +o.quiz)}
---
1. A multiple-choice question
a) a choice
*b) the correct choice (put * right before its letter)
c) another choice
Why: why that answer is right
Review: the name of the guide section to review if I miss it

2. True or false: a statement
Answer: True
Why: the reason
Review: section name

3. A question with several right answers (select all)
*a) right
*b) also right
c) wrong
Why: the reason
Review: section name

4. A short-answer question
Answer: the answer
Why: the reason
Review: section name

Quiz rules: number every question; mix the four types, mostly multiple choice, with 3 to 6 choices each; test understanding and application, not just recall; every question has a Why: line and a Review: line naming a section heading from the guide; no two questions test the same thing.` : '\nDon\'t add a practice quiz.';
  return `${improve ? 'Improve the study guide below and give me back the whole improved guide' : 'Make a study guide from the sources I give you'} so I can import it into my study app, Focus Desk. Follow the format exactly; the app reads it line by line.

CONTENT
- Base everything on my sources (notes, slides, readings, textbook pages). They are the ground truth: use their terms, definitions, notation and examples. If you add something important that isn't in them, mark it "(not in your sources)". Never make up page numbers, quotes or statistics.
- Kind of guide: ${kindName}. ${kindRule}
- Length: ${(GAI_DEPTH[o.depth] || GAI_DEPTH.standard)[1]}
- Start with "## Big picture": 3 to 5 sentences on what this material is about and how the topics fit together.
- Then "## What you need to know": a checklist of concrete, testable goals, one per line, like "- [ ] Explain why adjusting entries are needed".
- Then one ## section per topic (### for subtopics). In each: the key ideas as short bullets, key terms in **bold** with their definition, a table when comparing things, and ==highlight== for the single most important fact.
- Use "> " tip boxes for exam tips and for "> Common mistake: ..." warnings.
- End every topic section with ${(GAI_CARDS[o.cards] || GAI_CARDS.some)[1]} flashcards that test understanding, not just definitions (why, how, compare, apply, what happens if).

FORMAT
${front}

## Section heading
### Subheading
Plain text, **bold**, *italic*, ==highlight==
- bullet point
1. numbered step
- [ ] checklist item
> tip box
| Column | Column |
| --- | --- |
| cell | cell |

Q: Flashcard question
A: Its answer

Format rules:
- The guide starts with the --- block above, filled in. Don't add a # title line; the title goes in the block.
- Flashcards: "Q:" and "A:" each start their own line, and a blank line goes between flashcards. Keep each answer to 1 to 3 lines, except the worked answer to a practice problem, which can use one line per step (no blank lines inside it).
- Write math and formulas as plain text (like "Assets = Liabilities + Equity" or "x^2 + 3x"), not LaTeX. No HTML, no images, no links unless they are in my sources.
- Lists at most two levels deep.
${quiz}

OUTPUT
Put the whole thing in ONE code block that opens with four backticks and markdown (\`\`\`\`markdown) and closes with four backticks (\`\`\`\`), so code inside the guide still works. Nothing else inside the block. If you can make files, a downloadable .md file is fine too.
${improve ? `
Keep the title and class exactly as they are. Keep everything that's already good, fix mistakes, fill gaps, and add the sections, flashcards and questions that are missing.

THE GUIDE TO IMPROVE:

${improve}` : `
MY SOURCES:
[Attach or paste your notes, slides, readings or textbook pages here, and say what the guide is for, e.g. "Exam 2, chapters 4 to 7".]`}`;
}

// a pasted AI reply → just the guide: the fenced block(s) that hold a guide, or everything from the first front matter on
function gaiClean(text){
  text = String(text || '').replace(/^﻿/, '').replace(/\r\n?/g, '\n');
  const L = text.split('\n'), blocks = [];
  for (let i = 0; i < L.length; i++){
    const m = L[i].match(/^\s*(`{3,}|~{3,})\s*([\w.+-]*)\s*$/); if (!m) continue;
    const ch = m[1][0], n = m[1].length, buf = []; let j = i + 1;
    const close = new RegExp(`^\\s*\\${ch}{${n},}\\s*$`);
    while (j < L.length && !close.test(L[j])) buf.push(L[j++]);
    blocks.push(buf.join('\n')); i = j;
  }
  const guideish = b => /^\s*---\s*\n[\s\S]*?^\s*(title|quiz)\s*:/m.test(b);
  const good = blocks.filter(guideish);
  if (good.length) return good.join('\n\n');
  const fm = text.search(/(^|\n)---[ \t]*\n\s*title\s*:/i);
  return fm > 0 ? text.slice(fm).replace(/^\n/, '') : text;
}
{ const _pg = parseGuides; parseGuides = function(text, fileName){ return _pg(gaiClean(text), fileName); }; }

function gaiCopy(text, msg){
  const ok = () => toast(msg), no = () => { const t = $('#gaiPrompt'); if (t){ t.hidden = false; t.select(); } toast('Copy the instructions from the box.'); };
  try { navigator.clipboard.writeText(text).then(ok, no); } catch(e){ no(); }
}
// the dialog: 1. options and Copy, 2. paste the reply and add it
let gaiFound = [], gaiImprove = null;
function openGuideAi(g){
  gaiImprove = g || null; gaiFound = [];
  const o = gaiOpts(), seg = (key, map) => `<div class="seg" data-gaik="${key}">${Object.entries(map).map(([k, v]) => `<button data-v="${k}" aria-pressed="${o[key] === k}">${v[0]}</button>`).join('')}</div>`;
  $('#gImpBody').innerHTML = `<h3 id="gImpTitle">${g ? `Improve “${esc(g.title)}” with AI` : 'Make a study guide with AI'}</h3>
    <ol class="gai-steps">
      <li><b>Pick what you want</b>
        ${g ? '' : `<div class="gai-grid"><label>Class<input id="gaiCls" value="${esc(o.cls)}" placeholder="e.g. ACCT 200" maxlength="40"></label><label>Exam date (optional)<input id="gaiExam" type="date" value="${esc(o.exam)}"></label></div>`}
        <div class="gai-row"><span>Kind</span>${seg('kind', GAI_KINDS)}</div>
        <div class="gai-row"><span>Length</span>${seg('depth', GAI_DEPTH)}</div>
        <div class="gai-row"><span>Flashcards per topic</span>${seg('cards', GAI_CARDS)}</div>
        <div class="gai-row"><span>Practice quiz</span><div class="seg" data-gaik="quiz">${[0, 10, 25, 50, 100].map(n => `<button data-v="${n}" aria-pressed="${+o.quiz === n}">${n ? n + ' questions' : 'None'}</button>`).join('')}</div></div>
      </li>
      <li><b>Copy the instructions and send them to an AI with your sources</b>
        <p class="hint">Paste them into Claude (or another AI chat), then attach or paste your notes, slides, readings or textbook pages${g ? '' : ' and say what the guide is for, like “Exam 2, chapters 4 to 7”'}.</p>
        <div class="gai-copy"><button class="small-btn accent" data-gai="copy">Copy instructions</button><button class="link-btn" data-gai="show">See them</button></div>
        <textarea id="gaiPrompt" class="gai-prompt" readonly hidden></textarea>
      </li>
      <li><b>Paste the AI’s reply here</b>
        <textarea id="gaiReply" placeholder="Paste the whole reply. Extra chat text around the guide is fine; it gets dropped."></textarea>
        <div id="gaiFound" class="g-imp-found"></div>
      </li>
    </ol>
    <div class="g-imp-btns"><button class="small-btn" data-gi="cancel">Cancel</button><button class="small-btn accent" data-gai="add" disabled>${g ? 'Update guide' : 'Add guide'}</button></div>`;
  $('#gImpModal').hidden = false;
  gaiSync();
}
function gaiText(){ const o = gaiOpts(); return gaiPrompt(gaiImprove ? {...o, title: gaiImprove.title, cls: gaiImprove.cls, exam: gaiImprove.exam || ''} : o, gaiImprove ? guideToMd(gaiImprove) : null); }
function gaiSync(){ const t = $('#gaiPrompt'); if (t) t.value = gaiText(); }
function gaiShowFound(){
  const el = $('#gaiFound'), btn = $('#gImpModal [data-gai="add"]'); if (!el) return;
  const raw = $('#gaiReply').value.trim();
  gaiFound = raw ? parseGuides(raw) : [];
  if (gaiImprove && gaiFound.length){ gaiFound = gaiFound.slice(0, 1); Object.assign(gaiFound[0], {title: gaiImprove.title, cls: gaiImprove.cls}); }
  if (!raw){ el.innerHTML = ''; btn.disabled = true; return; }
  if (!gaiFound.length){ el.innerHTML = '<p class="g-imp-bad">Couldn’t find a guide in that. Make sure you pasted the AI’s whole reply, including the --- block at the top.</p>'; btn.disabled = true; return; }
  el.innerHTML = gaiFound.map(g => { const r = mdRender(g.body), p = guideProgress(g), qn = (g.quizzes || []).reduce((n, q) => n + q.questions.length, 0);
    return `<div class="gai-prev"><div><b>${esc(g.title)}</b>${g.cls ? ` · ${esc(g.cls)}` : ''}${g.exam ? ` · exam ${esc(g.exam)}` : ''}</div>
      <small>${[r.heads.filter(h => h.lv === 2).length + ' sections', r.cards.length + ' flashcards', p.total ? p.total + ' checklist items' : '', qn ? `${qn} quiz questions` : ''].filter(Boolean).join(' · ')}</small>
      <details><summary>Preview</summary><div class="g-md gai-md">${r.html}</div></details></div>`; }).join('');
  btn.disabled = false; btn.textContent = gaiImprove ? 'Update guide' : `Add ${gaiFound.length === 1 ? 'guide' : gaiFound.length + ' guides'}`;
}
$('#gImpModal').addEventListener('click', e => {
  const k = e.target.closest('[data-gaik] button');
  if (k){ const o = gaiOpts(), key = k.closest('[data-gaik]').dataset.gaik; o[key] = key === 'quiz' ? +k.dataset.v : k.dataset.v; saveP();
    k.parentNode.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === k)); gaiSync(); return; }
  const b = e.target.closest('[data-gai]'); if (!b) return;
  if (b.dataset.gai === 'copy'){ gaiSync(); gaiCopy(gaiText(), 'Instructions copied. Paste them into your AI chat with your sources.'); b.textContent = 'Copied ✓'; setTimeout(() => { if (b.isConnected) b.textContent = 'Copy again'; }, 2500); }
  else if (b.dataset.gai === 'show'){ const t = $('#gaiPrompt'); gaiSync(); t.hidden = !t.hidden; b.textContent = t.hidden ? 'See them' : 'Hide'; }
  else if (b.dataset.gai === 'add' && gaiFound.length){
    const {added, replaced} = importGuides(gaiFound, true);
    const g0 = gaiFound[0], made = GUIDES.find(x => x.title.toLowerCase() === g0.title.toLowerCase() && (x.cls || '').toLowerCase() === (g0.cls || '').toLowerCase()) || guideById(g0.id);
    $('#gImpModal').hidden = true; if (made){ gView = made.id; if (P.gTabs) delete P.gTabs[made.id]; }
    showPage('guides'); renderGuides(); renderGuideSlot(); window.scrollTo(0, 0);
    toast(replaced ? 'Guide updated.' : `Added ${added} guide${added === 1 ? '' : 's'}.`);
  }
});
$('#gImpModal').addEventListener('input', e => {
  if (e.target.id === 'gaiReply'){ clearTimeout(gaiShowFound.t); gaiShowFound.t = setTimeout(gaiShowFound, 200); }
  if (e.target.id === 'gaiCls' || e.target.id === 'gaiExam'){ const o = gaiOpts(); o.cls = $('#gaiCls').value.trim(); o.exam = $('#gaiExam').value; saveP(); gaiSync(); }
});
$('#page-guides').addEventListener('click', e => {
  const b = e.target.closest('[data-ga="ai"],[data-ga="ai-improve"]'); if (!b) return;
  e.stopPropagation(); openGuideAi(b.dataset.ga === 'ai-improve' ? guideById(gView) : null);
}, true);
