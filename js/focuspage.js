/* ---------- Focus page: layout, your desk banner, the day bar, Today, tag chips, calm mode and Customize ----------
   The timer itself (dial, buttons, modes, dock) is the same code as before; this file arranges the page around it.
   Page settings live in P.fz and sync with the rest of your settings. */
const FZ_CARDS = [['ranked', 'Ranked'], ['today', 'Today'], ['chal', 'Challenges']];
const FZ_DEF = {layout: 'split', order: ['ranked', 'today', 'chal'], hide: {}, desk: 'short', calm: true, bg: 'plain', glass: false};
function fzP(){
  const f = P.fz = Object.assign({}, FZ_DEF, P.fz || {});
  f.hide = Object.assign({}, f.hide || {});
  f.order = (f.order || []).filter(k => FZ_CARDS.some(c => c[0] === k));
  FZ_CARDS.forEach(([k]) => { if (!f.order.includes(k)) f.order.push(k); });
  return f;
}

/* ---- the day bar: when you studied, as blocks on a line through the day ----
   Shared by the Focus page, the today pill, profiles, Stats, ranked and the Feed. Each session is {a, b} (start and
   end, ms), with optional task, tag, color and live. */
const dsClock = t => new Date(t).toLocaleTimeString([], {hour: 'numeric', minute: '2-digit'}).replace(/\s?([AP])M/i, (_, x) => ' ' + x.toLowerCase() + 'm');
const dsHour = h => { const x = ((h % 24) + 24) % 24; return x === 0 ? '12a' : x === 12 ? '12p' : x < 12 ? x + 'a' : (x - 12) + 'p'; };
function daySessionsMe(day0){
  const d1 = day0 + 864e5, now = Date.now();
  const out = LOG.filter(e => e.t > day0 && e.t - e.min * 60000 < d1).map(e => ({a: Math.max(day0, e.t - e.min * 60000), b: Math.min(d1, e.t), task: e.task, tag: e.tag}));
  if (S.running && S.phase === 'focus' && now >= day0 && now < d1){
    const ms = Math.max(0, focusElapsed() - (S.segOff || 0));
    if (ms > 20000) out.push({a: Math.max(day0, now - ms), b: now, task: P.task, tag: P.tag, live: 1});
  }
  return out.sort((x, y) => x.a - y.a);
}
const dayStart = (t = Date.now()) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
// opts: day0, from/to (hours; widened to fit the sessions), color(s), now (show a now line), axis, cls, label
function dayStrip(sess, o = {}){
  const day0 = o.day0 != null ? o.day0 : dayStart();
  let from = o.from != null ? o.from : 6, to = o.to != null ? o.to : 24;
  sess.forEach(s => { from = Math.min(from, Math.floor((s.a - day0) / 36e5)); to = Math.max(to, Math.ceil((s.b - day0) / 36e5)); });
  from = Math.max(0, from); to = Math.min(24, Math.max(to, from + 6));
  const win = o.t0 != null, T0 = win ? o.t0 : day0 + from * 36e5, T1 = win ? Math.max(o.t1, o.t0 + 60000) : day0 + to * 36e5;
  const x = t => Math.max(0, Math.min(100, (t - T0) / (T1 - T0) * 100));
  const col = s => s.color || (o.color ? o.color(s) : (typeof actColor === 'function' && s.tag ? actColor(s.tag) : 'var(--accent)'));
  const segs = sess.map(s => { const l = x(s.a), w = Math.max(x(s.b) - l, .6), m = Math.max(1, Math.round((s.b - s.a) / 60000));
    const tip = `${dsClock(s.a)}–${s.live ? 'now' : dsClock(s.b)} · ${fmtMin(m)}${s.task ? ' · ' + s.task : s.tag ? ' · ' + s.tag : ''}`;
    return `<i class="ds-s${s.live ? ' live' : ''}" tabindex="0" style="left:${l.toFixed(2)}%;width:${w.toFixed(2)}%;--c:${col(s)}" data-tip="${esc(tip)}" aria-label="${esc(tip)}"></i>`; }).join('');
  const now = Date.now(), showNow = o.now !== false && now >= T0 && now <= T1;
  let ticks = [];
  if (win){ const m = (T1 - T0) / 60000, st = [5, 10, 15, 30, 60, 120].find(v => m / v <= 5) || 240; for (let t = Math.ceil(T0 / (st * 60000)) * st * 60000; t <= T1; t += st * 60000) ticks.push([t, dsClock(t).replace(/ ([ap])m$/, '$1')]); }
  else { const step = to - from > 12 ? 6 : 3; for (let h = Math.ceil(from / step) * step; h <= to; h += step) ticks.push([day0 + h * 36e5, dsHour(h)]); }
  const axis = o.axis === false ? '' : `<div class="ds-ax${win ? ' win' : ''}" aria-hidden="true">${ticks.map(([t, l]) => `<span style="left:${x(t).toFixed(2)}%">${l}</span>`).join('')}</div>`;
  const total = sess.reduce((a, s) => a + (s.b - s.a), 0);
  return `<div class="dstrip${o.cls ? ' ' + o.cls : ''}" role="img" aria-label="${esc((o.label || 'Studied') + ': ' + fmtMin(Math.round(total / 60000)) + ' in ' + sess.length + ' block' + (sess.length === 1 ? '' : 's'))}">${o.title ? `<span class="ds-lab">${o.title}</span>` : ''}<div class="ds-trk">${segs}${showNow ? `<b class="ds-now" style="left:${x(now).toFixed(2)}%"></b>` : ''}</div>${axis}</div>`;
}
// colors: your own activities use your activity colors; anything else (other people's) gets a steady color by name
const DS_FIX = {Homework: '#3b6fe0', Reading: '#e0663b', Project: '#1f9d6b', 'Exam prep': '#e0a21b', Review: '#8b5cf6', Match: '#d23f6a'};
function dsColor(tag){
  if (tag && P.tags.includes(tag)) return actColor(tag);
  if (DS_FIX[tag]) return DS_FIX[tag];
  let h = 0; String(tag || '').split('').forEach(c => h = h * 31 + c.charCodeAt(0) | 0); return `hsl(${Math.abs(h) % 360} 60% 52%)`;
}
// anyone's day: yours from your log, someone else's from their (simulated) day
function daySessionsOf(w, day0 = dayStart()){
  if (w === ME) return daySessionsMe(day0);
  const d = typeof botDay === 'function' ? botDay(w, dayKey(day0 + 12 * 36e5)) : null;
  return d ? d.sessions.map(x => ({a: day0 + x.a * 60000, b: day0 + x.b * 60000, task: x.match ? 'Ranked match' : (x.task || x.subj), tag: x.match ? 'Match' : x.tag, color: dsColor(x.match ? 'Match' : x.tag), live: !!x.live})) : [];
}
// minutes two people studied at the same time
function dsOverlap(A, B){ let t = 0; A.forEach(a => B.forEach(b => { t += Math.max(0, Math.min(a.b, b.b) - Math.max(a.a, b.a)); })); return Math.round(t / 60000); }

/* ---- the page ---- */
// the banner shows you from the top of your head to the front of the desk; if it has to crop, it keeps your head
const FZ_VIEW = {short: '-410 -12 980 190', tall: '-410 -40 980 250'}, FZ_PAR = 'xMidYMin slice';
function fzApply(){
  const f = fzP(), fz = $('#fz'); if (!fz) return;
  fz.dataset.layout = f.layout; fz.dataset.desk = f.hide.desk ? 'off' : f.desk; fz.dataset.bg = f.bg;
  fz.classList.toggle('glass', !!f.glass); fz.classList.toggle('calm', !!f.calm);
  fz.querySelectorAll('[data-fz]').forEach(el => { el.hidden = !!f.hide[el.dataset.fz] || (f.layout === 'minimal' && ['ranked', 'today', 'chal'].includes(el.dataset.fz)); });
  f.order.forEach((k, i) => { const el = fz.querySelector(`.fz-side [data-fz="${k}"]`); if (el) el.style.order = i + 1; });
  document.body.dataset.fzbg = f.bg;
  fzBg(); fzDesk(true); fzRender();
}
// your desk across the top: you study there when the timer runs
function fzDesk(force){
  const w = $('#fzDesk'), f = fzP(); if (!w || typeof dkScene !== 'function') return;
  const vb = FZ_VIEW[f.desk] || FZ_VIEW.short;
  if (!f.hide.desk && (force || !w.firstChild)) w.innerHTML = `<div class="dk-scene fz-scene" data-who="me" data-view="${vb}" data-par="${FZ_PAR}">${dkScene(ME, {cls: 'ch-live', view: vb, par: FZ_PAR})}</div>`;
  const t = $('#fzDeskTag'); if (!t) return;
  const st = dkStateOf(ME), sub = esc(P.task || P.tag || '');
  const html = st === 'study' ? `<i class="live"></i>Studying · ${fmtMin(Math.max(0, Math.round((focusElapsed()) / 60000)))} in${sub ? ' · ' + sub : ''}`
    : st === 'break' ? `<i class="brk"></i>On a break` : `<i></i>At your desk<span class="fz-dh"> · press Start and your ${dkOf(ME).kit === 'laptop' ? 'laptop' : 'notebook'} comes out</span>`;
  if (t.innerHTML !== html) t.innerHTML = html;
}
function fzBg(){
  let el = $('#fzBg'); const f = fzP();
  if (f.bg !== 'desk' || typeof dkScene !== 'function'){ if (el) el.remove(); return; }
  if (!el){ el = document.createElement('div'); el.id = 'fzBg'; el.className = 'fz-bgdesk'; el.setAttribute('aria-hidden', 'true'); $('#page-focus').prepend(el); }
  el.innerHTML = dkScene(ME, {anim: false});
}
let fzKey = '';
function fzRender(){
  if (!$('#fz') || $('#page-focus').hidden) return;
  const day0 = dayStart(), sess = daySessionsMe(day0), f = fzP();
  // the day bar under the dial
  const day = $('#fzDay');
  if (day && !f.hide.day){ const k = sess.map(s => s.a + '-' + Math.round(s.b / 30000)).join() + '|' + Math.floor(Date.now() / 60000);
    if (day.dataset.k !== k){ day.dataset.k = k; day.innerHTML = sess.length ? dayStrip(sess, {label: 'Today'}) : `${dayStrip([], {label: 'Today'})}<small class="ds-empty">Your study blocks show up here through the day</small>`; } }
  // tag chips (the hidden select keeps working for everything else)
  const tg = $('#fzTags');
  if (tg){ const k = P.tags.join('|') + '|' + P.tag; if (tg.dataset.k !== k){ tg.dataset.k = k;
    tg.innerHTML = P.tags.map(t => `<button class="fz-tag${t === P.tag ? ' on' : ''}" data-fztag="${esc(t)}" aria-pressed="${t === P.tag}" style="--c:${actColor(t)}"><i></i>${esc(t)}</button>`).join('') + `<button class="fz-tag add" data-go="settings" data-sec="set-timer" aria-label="Add or edit activities">+</button>`; } }
  fzToday(sess);
  fzDesk();
}
function fzToday(sess){
  const el = $('#fzToday'); if (!el || el.hidden) return;
  const live = sess.find(s => s.live), mins = LOG.filter(e => dayKey(e.t) === dayKey(Date.now())).reduce((a, e) => a + e.min, 0) + (live ? Math.round((live.b - live.a) / 60000) : 0);
  const pct = Math.min(1, mins / P.goalMin), C = 2 * Math.PI * 40, si = streakInfo();
  // when you usually study, from the last 30 days
  const bins = [0, 0, 0, 0], since = Date.now() - 30 * 864e5;
  LOG.forEach(e => { if (e.t < since) return; const h = new Date(e.t - e.min * 30000).getHours(); bins[h < 5 ? 3 : h < 12 ? 0 : h < 17 ? 1 : h < 22 ? 2 : 3] += e.min; });
  const best = Math.max(...bins) ? ['Morning', 'Afternoon', 'Evening', 'Late night'][bins.indexOf(Math.max(...bins))] : '–';
  const list = sess.slice().reverse().slice(0, 4);
  const html = `<div class="h first">Today</div>
    <div class="fzt-top"><div class="fzt-ring"><svg viewBox="0 0 96 96" aria-hidden="true"><circle cx="48" cy="48" r="40" class="tr"/><circle cx="48" cy="48" r="40" class="pr" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C * (1 - pct)).toFixed(1)}"/></svg><b>${Math.round(mins / P.goalMin * 100)}%</b></div>
      <div class="fzt-num"><b>${fmtMin(mins)}</b><small>${pct >= 1 ? `goal reached · ${fmtMin(P.goalMin)}` : `of your ${fmtMin(P.goalMin)} goal · ${fmtMin(P.goalMin - mins)} to go`}</small></div></div>
    <div class="fzt-kv"><span><b>${si.cur} day${si.cur === 1 ? '' : 's'}</b><small>streak</small></span><span><b>${sess.length}</b><small>session${sess.length === 1 ? '' : 's'}</small></span><span><b>${best}</b><small>your best time</small></span></div>
    ${list.length ? `<ul class="fzt-list">${list.map(s => `<li><small>${s.live ? 'Now' : dsClock(s.a)}</small><i style="background:${actColor(s.tag)}"></i><span>${esc(s.task || s.tag || 'Focus')}</span><b>${fmtMin(Math.max(1, Math.round((s.b - s.a) / 60000)))}</b></li>`).join('')}</ul>` : '<p class="hint">Nothing yet today. Press Start and your first block shows up here.</p>'}`;
  if (el.dataset.h !== html){ el.dataset.h = html; el.innerHTML = html; }
}
document.addEventListener('click', e => {
  const t = e.target.closest('[data-fztag]'); if (!t) return;
  const sel = $('#tagSel'); sel.value = t.dataset.fztag; sel.dispatchEvent(new Event('change', {bubbles: true})); fzRender();
});
setInterval(() => { try { fzRender(); todayPop(); statsDays(); } catch(err){ console.error(err); } }, 5000);
{ const _r = renderAll; renderAll = function(){ const x = _r.apply(this, arguments); try { fzRender(); } catch(err){ console.error(err); } return x; }; }
{ const _r = renderLog; renderLog = function(){ const x = _r.apply(this, arguments); try { fzRender(); todayPop(); statsDays(); } catch(err){ console.error(err); } return x; }; }
{ const _o = onPageShown; onPageShown = function(name){ const x = _o.apply(this, arguments); if (name === 'focus') setTimeout(() => { fzApply(); }, 0); return x; }; }

/* ---- Stats: your days, one bar per day, and your typical day ---- */
let stDaysN = 14;
function statsDays(){
  const el = $('#stDays'); if (!el || $('#page-stats').hidden) return;
  const t0 = dayStart(), rows = [];
  for (let i = 0; i < stDaysN; i++){ const d0 = dayStart(t0 - i * 864e5 + 12 * 36e5); rows.push({d0, s: daySessionsMe(d0)}); }
  // typical day: minutes in each half hour over the last 30 days
  const bins = new Array(48).fill(0), since = t0 - 29 * 864e5;
  LOG.forEach(e => { if (e.t < since) return; let a = e.t - e.min * 60000; while (a < e.t){ const d = new Date(a), k = d.getHours() * 2 + (d.getMinutes() >= 30 ? 1 : 0), nx = Math.min(e.t, a + (30 - d.getMinutes() % 30) * 60000 - d.getSeconds() * 1000); bins[k] += (nx - a) / 60000; a = nx; } });
  const mx = Math.max(...bins), tot = bins.reduce((a, b) => a + b, 0);
  let peak = '';
  if (tot > 0){ let best = -1, at = 0; for (let k = 0; k <= 40; k++){ const v = bins.slice(k, k + 8).reduce((a, b) => a + b, 0); if (v > best){ best = v; at = k; } }
    peak = `Most of your studying happens <b>${dsHour(at / 2 | 0)}${at % 2 ? ':30' : ''}–${dsHour((at + 8) / 2 | 0)}${(at + 8) % 2 ? ':30' : ''}</b> (${Math.round(best / tot * 100)}% of the last 30 days)`; }
  const lo = Math.min(6, ...rows.flatMap(r => r.s.map(s => Math.floor((s.a - r.d0) / 36e5))));
  const typ = `<div class="st-typ"><div class="st-typh"><b>Typical day</b><small>${peak || 'Study a few days and your usual hours show up here'}</small></div>
    <div class="st-heat" aria-label="When you usually study">${bins.map((v, k) => `<i style="--o:${mx ? (v / mx).toFixed(3) : 0}" title="${dsHour(k / 2 | 0)}${k % 2 ? ':30' : ''} · ${fmtMin(Math.round(v / 30))} a day on average"></i>`).join('')}</div>
    <div class="ds-ax st-heatax">${[0, 6, 12, 18, 24].map(h => `<span style="left:${h / 24 * 100}%">${dsHour(h)}</span>`).join('')}</div></div>`;
  const list = rows.map(r => { const m = Math.round(r.s.reduce((a, s) => a + s.b - s.a, 0) / 60000), d = new Date(r.d0 + 12 * 36e5);
    return `<div class="st-row"><span class="st-d"><b>${r.d0 === t0 ? 'Today' : d.toLocaleDateString(undefined, {weekday: 'short'})}</b><small>${d.toLocaleDateString(undefined, {month: 'short', day: 'numeric'})}</small></span>${dayStrip(r.s, {day0: r.d0, from: lo, to: 24, axis: false, now: r.d0 === t0, cls: 'sm', label: d.toDateString()})}<b class="st-m">${m ? fmtMin(m) : '–'}</b></div>`; }).join('');
  const html = `<div class="h first st-dh"><span>Your days</span><span class="seg" data-stdays>${[7, 14, 30].map(n => `<button data-v="${n}" aria-pressed="${stDaysN === n}">${n} days</button>`).join('')}</span></div>${typ}
    <div class="st-rows">${list}<div class="st-row st-axrow"><span class="st-d"></span>${dayStrip([], {from: lo, to: 24, now: false, cls: 'sm axonly'})}<b class="st-m"></b></div></div>`;
  if (el.dataset.h !== html){ el.dataset.h = html; el.innerHTML = html; }
}
document.addEventListener('click', e => { const b = e.target.closest('[data-stdays] button'); if (!b) return; stDaysN = +b.dataset.v; statsDays(); });
{ const _o = onPageShown; onPageShown = function(name){ const x = _o.apply(this, arguments); if (name === 'stats') setTimeout(statsDays, 0); return x; }; }

/* ---- the today pill in the header: hover or tap shows today's bar ---- */
function todayPop(){
  const pill = document.querySelector('.today-min'); if (!pill) return;
  let pop = pill.querySelector('.td-pop');
  if (!pop){ pop = document.createElement('span'); pop.className = 'td-pop'; pop.setAttribute('role', 'tooltip'); pill.appendChild(pop); pill.tabIndex = 0; }
  const sess = daySessionsMe(dayStart()), mins = sess.reduce((a, s) => a + (s.b - s.a), 0) / 60000;
  pop.innerHTML = `<span class="gp-h">Today</span><span class="td-sum"><b>${fmtMin(Math.round(mins))}</b> in ${sess.length} block${sess.length === 1 ? '' : 's'}</span>${dayStrip(sess, {label: 'Today'})}`;
}

/* ---- Customize the page ---- */
function fzPanel(){
  const f = fzP(), seg = (key, opts, cur, obj = 'fz') => `<div class="seg" data-czk="${obj}.${key}">${opts.map(([v, l]) => `<button data-v="${v}" aria-pressed="${String(cur) === String(v)}">${l}</button>`).join('')}</div>`;
  const row = (l, ctl, sub) => `<div class="cz-row"><span>${l}${sub ? `<small>${sub}</small>` : ''}</span>${ctl}</div>`;
  const sw = (key, on, obj = 'fz') => `<input type="checkbox" class="switch" data-czk="${obj}.${key}" ${on ? 'checked' : ''}>`;
  const card = k => { const i = f.order.indexOf(k), name = FZ_CARDS.find(c => c[0] === k)[1];
    return `<li><input type="checkbox" class="switch" data-czshow="${k}" ${f.hide[k] ? '' : 'checked'} aria-label="Show ${name}"><span>${name}</span><button class="small-btn" data-czmv="${k}|-1" ${i === 0 ? 'disabled' : ''} aria-label="Move ${name} up">↑</button><button class="small-btn" data-czmv="${k}|1" ${i === f.order.length - 1 ? 'disabled' : ''} aria-label="Move ${name} down">↓</button></li>`; };
  return `<div class="cz-head"><b>Customize Focus</b><button class="small-btn" data-czclose aria-label="Close">Done</button></div>
    <div class="cz-body">
      <div class="cz-sec"><div class="h first">Layout</div>
        ${seg('layout', [['split', 'Side by side'], ['center', 'Centered'], ['minimal', 'Timer only']], f.layout)}
        ${row('Your desk', `<input type="checkbox" class="switch" data-czshow="desk" ${f.hide.desk ? '' : 'checked'} aria-label="Show your desk">`, 'Across the top; you study there while the timer runs')}
        ${f.hide.desk ? '' : row('Desk size', seg('desk', [['short', 'Short'], ['tall', 'Tall']], f.desk))}
        ${row('Day bar', `<input type="checkbox" class="switch" data-czshow="day" ${f.hide.day ? '' : 'checked'} aria-label="Show the day bar">`, 'Your study blocks through the day, under the timer')}
        ${row('Park a thought', `<input type="checkbox" class="switch" data-czshow="park" ${f.hide.park ? '' : 'checked'} aria-label="Show Park a thought">`)}
        ${f.layout === 'minimal' ? '' : `<div class="h">Cards</div><ul class="cz-cards">${f.order.map(card).join('')}</ul>`}
        ${row('Calm while studying', sw('calm', f.calm), 'Everything but the timer fades back during a focus block')}
      </div>
      <div class="cz-sec"><div class="h">Timer</div>
        ${row('Style', seg('style', [['ring', 'Ring'], ['bar', 'Bar'], ['digits', 'Big digits']], P.style, 'P'))}
        ${P.style === 'ring' ? row('Ring', seg('ring', [['thin', 'Thin'], ['medium', 'Medium'], ['thick', 'Thick']], P.ring, 'P')) + row('Tick marks', sw('ticks', P.ticks, 'P')) : ''}
        ${row('Size', `<input type="range" min=".8" max="1.3" step=".05" value="${P.timerSize}" data-czr="timerSize" aria-label="Timer size">`)}
        <div class="cz-fonts" data-czk="P.digits">${Object.entries(DIGIT_FONTS).map(([k, v]) => `<button data-v="${k}" aria-pressed="${P.digits === k}" style="font-family:${v[1].replace(/"/g, "'")}">12:34<small>${v[0]}</small></button>`).join('')}</div>
        ${row('Weight', seg('weight', [['light', 'Light'], ['regular', 'Regular'], ['bold', 'Bold']], P.weight, 'P'))}
        ${row('Seconds', sw('showSeconds', P.showSeconds, 'P'))}
      </div>
      <div class="cz-sec"><div class="h">Look</div>
        <div class="cz-sw" data-czk="P.accent">${Object.entries(ACCENTS).map(([k, v]) => `<button data-v="${k}" aria-pressed="${P.accent === k}" aria-label="${k}" title="${k}" style="background:${v[isDark() ? 1 : 0]}"></button>`).join('')}</div>
        ${row('Background', seg('bg', [['plain', 'Plain'], ['desk', 'Your desk'], ['tint', 'Tint']], f.bg))}
        ${row('Pattern', seg('texture', [['none', 'None'], ['dots', 'Dots'], ['grid', 'Grid'], ['lines', 'Notebook']], P.texture, 'P'))}
        ${row('Cards', seg('glass', [['false', 'Solid'], ['true', 'Glass']], f.glass))}
        <div class="cz-th">${Object.entries(THEMES).map(([k, t]) => `<button data-czth="${k}" aria-pressed="${P.theme === k}"><span style="${t.bg ? `background:${t.bg};border-color:${t.line}` : 'background:linear-gradient(135deg,#eceff4 0 50%,#0e1219 50% 100%)'}"><i style="background:${t.surface || '#8f99ab'}"></i></span>${t.name}</button>`).join('')}</div>
      </div>
      <div class="cz-foot"><button class="link-btn" data-czreset>Reset this page</button><button class="link-btn" data-go="settings" data-czclose>All settings →</button></div>
    </div>`;
}
function fzOpen(on){
  let p = $('#fzCz');
  if (!on){ if (p){ p.classList.remove('open'); setTimeout(() => p.remove(), 220); } $('#fzCzBtn') && $('#fzCzBtn').setAttribute('aria-expanded', 'false'); return; }
  if (!p){ p = document.createElement('div'); p.id = 'fzCz'; p.className = 'fz-cz'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Customize Focus'); document.body.appendChild(p); requestAnimationFrame(() => p.classList.add('open')); }
  const sc = p.querySelector('.cz-body') ? p.querySelector('.cz-body').scrollTop : 0;
  p.innerHTML = fzPanel(); p.querySelector('.cz-body').scrollTop = sc;
  $('#fzCzBtn').setAttribute('aria-expanded', 'true');
}
function fzSet(obj, key, v){
  if (obj === 'P'){ P[key] = v; saveP(); renderAll(); if (typeof renderLookSound === 'function') try { renderLookSound(); } catch(e){} }
  else { const f = fzP(); f[key] = v; saveP(); fzApply(); }
  fzOpen(true);
}
document.addEventListener('click', e => {
  if (e.target.closest('#fzCzBtn')){ fzOpen(!$('#fzCz') || !$('#fzCz').classList.contains('open')); return; }
  const p = e.target.closest('#fzCz');
  if (!p){ if ($('#fzCz') && !e.target.closest('.modal')) fzOpen(false); return; }
  if (e.target.closest('[data-czclose]')){ fzOpen(false); return; }
  const th = e.target.closest('[data-czth]'); if (th){ P.theme = th.dataset.czth; saveP(); renderAll(); try { renderLookSound(); } catch(_){} fzApply(); fzOpen(true); return; }
  const mv = e.target.closest('[data-czmv]'); if (mv){ const [k, d] = mv.dataset.czmv.split('|'), f = fzP(), i = f.order.indexOf(k), j = i + +d; if (j < 0 || j >= f.order.length) return; [f.order[i], f.order[j]] = [f.order[j], f.order[i]]; saveP(); fzApply(); fzOpen(true); return; }
  if (e.target.closest('[data-czreset]')){ P.fz = JSON.parse(JSON.stringify(FZ_DEF)); saveP(); fzApply(); fzOpen(true); return; }
  const b = e.target.closest('[data-czk] button'); if (!b) return;
  const [obj, key] = b.closest('[data-czk]').dataset.czk.split('.'), v = b.dataset.v;
  fzSet(obj, key, v === 'true' ? true : v === 'false' ? false : v);
});
document.addEventListener('change', e => {
  const t = e.target; if (!t.closest || !t.closest('#fzCz')) return;
  if (t.dataset.czshow){ const f = fzP(); f.hide[t.dataset.czshow] = !t.checked; saveP(); fzApply(); fzOpen(true); return; }
  if (t.dataset.czk){ const [obj, key] = t.dataset.czk.split('.'); fzSet(obj, key, t.checked); }
});
document.addEventListener('input', e => { const t = e.target; if (t.dataset && t.dataset.czr){ P[t.dataset.czr] = +t.value; saveP(); applyLook(); } });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#fzCz')) fzOpen(false); });

setTimeout(() => { try { fzApply(); todayPop(); } catch(err){ console.error(err); } }, 0);
