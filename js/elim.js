/* ---------- Elimination ----------
   A lobby of 3–16 players studies at the same moment. The game runs in rounds (25 minutes in a standard lobby), and each
   round gives a break allowance (10 → 5 → 2.5 → 1 min, then 0: sudden death). Breaks can be split up, but going past the
   allowance, or ending your session, knocks you out on the spot. No time cap: the last one studying wins.
   Every bot's game is worked out up front from the lobby's seed (their stamina, how they use their breaks, the odd
   misjudged break), so a lobby plays out the same whether you're watching, away or replaying it. */
const EL_PRESETS = {standard: [10, 5, 2.5, 1, 0], relaxed: [15, 10, 5, 2, 0], hardcore: [5, 2, 1, 0], sudden: [0]};
const EL_PRESET_NAME = {standard: 'Standard', relaxed: 'Relaxed', hardcore: 'Hardcore', sudden: 'Sudden death', custom: 'Custom'};
const elAllow = r => (r.preset === 'custom' ? (r.custom && r.custom.length ? r.custom : [10, 5, 2.5, 1, 0]) : EL_PRESETS[r.preset] || EL_PRESETS.standard);
const elStd = r => r.preset === 'standard' && +r.round === 25;
const elRated = r => !!r.ranked && elStd(r);      // only games from the Ranked queue are rated; every other lobby is casual
let EL = store.get('fb.elim', {G: null, list: [], live: [], hist: [], view: 'browse', tab: 'stand', filt: 'all', form: null});
EL.list = []; EL.live = []; EL.hist = EL.hist || [];
try { localStorage.removeItem('fb.elist'); } catch(e){}
// a refresh never drops you into a game you were only watching, or back into one that's over
if (EL.view === 'watch' || (EL.view === 'game' && (!EL.G || EL.G.done))){ EL.view = 'browse'; EL.watch = null; }
delete EL.watch;
const saveEl = () => { const {_bp, q, ...rest} = EL; store.set('fb.elim', JSON.parse(JSON.stringify(rest, (k, v) => k === '_bp' || k === 'watch' || k === 'list' || k === 'live' ? undefined : v))); };
/* Update a box to new HTML by changing only what differs, instead of replacing everything. Views that redraw every
   second keep their hover, scroll, focus and animations, and a click that starts on a button still lands on it. */
function domMorph(box, html){
  const t = document.createElement('template'); t.innerHTML = html; morphKids(box, t.content);
}
function morphKids(a, b){
  const ak = [...a.childNodes], bk = [...b.childNodes];
  bk.forEach((n, k) => { const o = ak[k]; if (!o) a.appendChild(n); else if (o.nodeType !== n.nodeType || o.nodeName !== n.nodeName) a.replaceChild(n, o); else morphNode(o, n); });
  for (let k = bk.length; k < ak.length; k++) ak[k].remove();
}
function morphNode(o, n){
  if (o.nodeType === 3 || o.nodeType === 8){ if (o.nodeValue !== n.nodeValue) o.nodeValue = n.nodeValue; return; }
  if (o.nodeType !== 1) return;
  for (const at of [...o.attributes]) if (!n.hasAttribute(at.name)) o.removeAttribute(at.name);
  for (const at of [...n.attributes]) if (o.getAttribute(at.name) !== at.value) o.setAttribute(at.name, at.value);
  if (o.tagName === 'INPUT' || o.tagName === 'TEXTAREA') return;            // keep what's being typed
  morphKids(o, n);
}
const elBusy = () => !!(EL.G && !EL.G.done);
const elMeIn = G => G && G.L.players.includes(-1);

/* ---- who plays: players near a rating, picked the same way every time for a lobby ---- */
function elPickPlayers(seed, center, range, n, subject){
  const order = sortedBots(), rnd = mulberry32(fdHash(seed + ':pick')), half = range / 2;
  // order is highest rating first: find the slice of it that's inside the lobby's range, and pick from all of it
  const first = v => { let lo = 0, hi = order.length; while (lo < hi){ const m = (lo + hi) >> 1; if (botRating(order[m]) > v) lo = m + 1; else hi = m; } return lo; };
  const a = first(center + half + 1e-9), b = first(center - half - 1e-9) - 1;      // a..b = everyone within range
  if (b < a) return [];
  const out = new Set();
  for (let t = 0; t < 4000 && out.size < n && out.size < b - a + 1; t++){
    const w = order[a + Math.floor(rnd() * (b - a + 1))];
    if (out.has(w)) continue;
    if (subject && t < 2500 && BOTS[w].subject !== subject && rnd() < .7) continue;
    out.add(w);
  }
  return [...out];
}

/* ---- each bot's game, from the seed ---- */
function elBotPlan(L, w){
  if (L.bp && L.bp[w]) return L.bp[w];
  const rnd = mulberry32(fdHash(L.id + ':' + w)), RL = L.rules.round * 60000, A = elAllow(L.rules).map(m => m * 60000);
  const B = BOTS[w], typ = typical(botRating(w)) * (B.sitMul || 1), g = gaussOf(rnd);
  // each bot plays the way its profile says: Steady is even, Sprinter takes many short breaks, Grinder barely breaks and lasts,
  // Wildcard is all over the place, Night Owl / Early Bird are strong at their own hours of the day and weak at the others
  const hr = new Date(L.t0).getHours(), morning = hr >= 5 && hr < 12, late = hr >= 22 || hr < 5;
  const fit = B.style === 'Night Owl' ? (late ? 1 : morning ? -1 : 0) : B.style === 'Early Bird' ? (morning ? 1 : late ? -1 : 0) : 0;
  const PS = {
    'Steady':    {stam: 1,    sd: .28, go: .75, use: () => .3 + rnd() * .4,                      over: .03, two: .5},
    'Sprinter':  {stam: .85,  sd: .28, go: .95, use: () => .2 + rnd() * .3,                      over: .03, two: .85},
    'Grinder':   {stam: 1.25, sd: .25, go: .55, use: () => .1 + rnd() * .25,                     over: .02, two: .15},
    'Wildcard':  {stam: 1,    sd: .5,  go: .8,  use: () => rnd() < .5 ? .05 + rnd() * .3 : .7 + rnd() * .29, over: .12, two: .5},
    'Night Owl': {stam: fit > 0 ? 1.2 : fit < 0 ? .8 : 1, sd: .28, go: fit > 0 ? .55 : fit < 0 ? .95 : .75, use: () => fit > 0 ? .1 + rnd() * .3 : fit < 0 ? .6 + rnd() * .35 : .3 + rnd() * .4, over: fit < 0 ? .06 : .03, two: .5},
    'Early Bird':{stam: fit > 0 ? 1.2 : fit < 0 ? .8 : 1, sd: .28, go: fit > 0 ? .55 : fit < 0 ? .95 : .75, use: () => fit > 0 ? .1 + rnd() * .3 : fit < 0 ? .6 + rnd() * .35 : .3 + rnd() * .4, over: fit < 0 ? .06 : .03, two: .5}
  }, P = PS[B.style] || PS.Steady;
  const S = clampN(typ * .9 * P.stam * Math.exp(P.sd * g), 25, 720) * 60000;          // how long they can keep going today: the same stamina as in a 1v1 (the last one standing is just the best of the lobby)
  const br = []; let out = L.t0 + S, why = 'stopped';
  for (let r = 0; r < 400; r++){
    const rs = L.t0 + r * RL; if (rs >= out) break;
    const a = A[Math.min(r, A.length - 1)];
    if (a <= 0){ if (rnd() < (B.style === 'Wildcard' ? .05 : .015)){ const t = Math.round(rs + rnd() * RL); if (t < out){ br.push([t, t + 20000]); out = t + 2000; why = 'break'; } break; } continue; }
    if (rnd() > P.go) continue;
    const use = P.use();
    const over = rnd() < P.over * (a <= 150000 ? 2 : 1);
    const tot = over ? a + (5 + rnd() * 80) * 1000 : Math.max(20000, Math.min(a * use, a - 4000));
    const two = tot > 4 * 60000 && rnd() < P.two, l1 = two ? tot * (.3 + rnd() * .4) : tot, l2 = tot - l1;
    const s1 = Math.round(rs + 60000 + rnd() * Math.max(0, (two ? RL / 2 : RL) - l1 - 120000));
    const parts = two ? [[s1, s1 + l1], [Math.round(rs + RL / 2 + rnd() * Math.max(0, RL / 2 - l2 - 60000)), 0]] : [[s1, s1 + l1]];
    if (two) parts[1][1] = parts[1][0] + l2;
    let used = 0;
    for (const [s, e] of parts){
      if (s >= out) break;
      if (used + (e - s) > a){ const at = Math.round(s + (a - used)); if (at < out){ br.push([s, Math.round(e)]); out = at; why = 'break'; } break; }
      br.push([s, Math.round(e)]); used += e - s;
    }
    if (why === 'break') break;
  }
  const plan = {out: Math.round(out), why, br: br.filter(([s]) => s < out).map(([s, e]) => [s, Math.min(e, Math.round(out) + (why === 'break' ? 60000 : 0))])};
  (L.bp || (L.bp = {}))[w] = plan;
  return plan;
}

/* ---- you: your studying and breaks, as they happen ---- */
function elMeOut(G, now){
  const L = G.L, RL = L.rules.round * 60000, A = elAllow(L.rules).map(m => m * 60000), ev = G.me.ev;
  if (G.me.out) return G.me.out;
  const seg = []; for (let k = 0; k < ev.length; k++) seg.push([ev[k][0], k + 1 < ev.length ? ev[k + 1][0] : now, ev[k][1]]);
  const rEnd = Math.floor((now - L.t0) / RL);
  for (let r = 0; r <= rEnd; r++){
    const rs = L.t0 + r * RL, re = rs + RL, a = A[Math.min(r, A.length - 1)] + (A[Math.min(r, A.length - 1)] <= 0 ? 3000 : 0);   // a few seconds' grace in sudden death
    let used = 0;
    for (const [s, e, st] of seg){
      if (st !== 'B') continue; const x = Math.max(s, rs), y = Math.min(e, re, now); if (y <= x) continue;
      if (used + (y - x) > a) return {t: Math.round(x + (a - used)), why: 'break'};
      used += y - x;
    }
  }
  return null;
}
function elMeUsed(G, now){
  const L = G.L, RL = L.rules.round * 60000, r = Math.max(0, Math.floor((now - L.t0) / RL)), rs = L.t0 + r * RL, ev = G.me.ev; let used = 0;
  for (let k = 0; k < ev.length; k++){ if (ev[k][1] !== 'B') continue; const x = Math.max(ev[k][0], rs), y = Math.min(k + 1 < ev.length ? ev[k + 1][0] : now, now); if (y > x) used += y - x; }
  return used;
}

/* ---- the state of a lobby at any moment (live, spectating or replay) ---- */
function elState(G, t){
  const L = G.L, RL = L.rules.round * 60000, A = elAllow(L.rules).map(m => m * 60000);
  const r = Math.max(0, Math.floor((t - L.t0) / RL)), rs = L.t0 + r * RL, a = A[Math.min(r, A.length - 1)];
  const ps = L.players.map(w => {
    if (w === -1){
      const out = G.me.out && G.me.out.t <= t ? G.me.out : null, ev = G.me.ev; let st = 'S';
      for (let k = ev.length - 1; k >= 0; k--) if (ev[k][0] <= t){ st = ev[k][1]; break; }
      let used = 0; for (let k = 0; k < ev.length; k++){ if (ev[k][1] !== 'B') continue; const x = Math.max(ev[k][0], rs), y = Math.min(k + 1 < ev.length ? ev[k + 1][0] : t, t); if (y > x) used += y - x; }
      return {w, out: out ? out.t : null, why: out && out.why, st: out ? 'out' : t < L.t0 ? 'wait' : st === 'B' ? 'break' : 'study', used};
    }
    const p = elBotPlan(L, w), out = p.out <= t ? p.out : null;
    const onBr = p.br.some(([s, e]) => t >= s && t < e);
    const used = p.br.reduce((n, [s, e]) => n + Math.max(0, Math.min(e, t) - Math.max(s, rs)), 0);
    return {w, out, why: out && p.why, st: out ? 'out' : t < L.t0 ? 'wait' : onBr ? 'break' : 'study', used};
  });
  const alive = ps.filter(p => !p.out), order = ps.filter(p => p.out).sort((x, y) => x.out - y.out || x.w - y.w);
  order.forEach((p, k) => { p.place = ps.length - k; });
  let over = null;
  if (alive.length === 1 && order.length){ alive[0].place = 1; over = {winner: alive[0].w, t: order[order.length - 1].out}; }
  else if (!alive.length){ const last = order[order.length - 1]; last.place = 1; over = {winner: last.w, t: last.out}; }
  return {r, rs, re: rs + RL, a, A, ps, alive: alive.length, over, sd: a <= 0};
}
// when the game ends for good (every bot's end is known; yours only once it happens)
function elEnd(G){
  const outs = G.L.players.filter(w => w !== -1).map(w => elBotPlan(G.L, w).out).sort((a, b) => a - b);
  if (!elMeIn(G)) return outs[outs.length - 2] != null ? outs[outs.length - 2] : outs[0];
  return null;
}

/* ---- the lobby list: lobbies open around your rating, filling up, starting, and running ---- */
const EL_SUBJ_NAMES = ['grind', 'lock in', 'no breaks', 'finals prep', 'late night', 'library crew', 'study hall', 'focus room', 'deep work', 'quiet hours', 'all nighter', 'early birds', 'cram session', 'marathon'];
function elWait(N){       // how long a lobby takes to fill once you're in (seconds)
  const h = new Date().getHours(), late = h >= 2 && h < 7 ? 1.5 : 1, hi = R.mmr >= 3000 ? 1.5 : R.mmr >= 2400 ? 1.25 : 1;
  const s = (1.5 + Math.random() * 3.5) * late * hi, min = N <= 3 ? 4.5 : 5 + (N - 4) * 5 / 12;
  return min + (s - 1.5) * (1.15 + (N - 4) * .096);
}
function elNewLobby(opts){
  const now = Date.now(), id = 'L' + now.toString(36) + Math.random().toString(36).slice(2, 6), rnd = Math.random;
  const rules = {size: 8, round: 25, preset: 'standard', custom: [10, 5, 2.5, 1, 0], rated: true, range: 300, privacy: 'public', subject: '', name: '', start: 'full', at: 0, chat: 'break', spect: true, ...opts};
  if (!elStd(rules)) rules.rated = false;
  const center = opts.center != null ? opts.center : R.mmr + gaussOf(rnd) * 220;
  return {id, rules, created: now, center: Math.round(center), host: opts.host != null ? opts.host : null, players: [], joinAt: [], t0: 0, name: rules.name};
}
let elNextOld = 0, elNextTop = 0;   // when to add the next game that's already going (not saved, so opening the app fills a few right away)
/* The open lobbies and the games running are worked out from the time, the same on every device: a new lobby opens
   every couple of seconds (each one's size, rules, players and when they join all come from its number), players
   trickle in, and a lobby leaves the list the moment it's full and its game starts. So refreshing, or opening the app
   on your phone, shows the same lobbies at the same stage. Only lobbies near your rating are made. */
// how often each size opens: bigger lobbies take longer to fill (so they stay on the list longer), so they open less
// often, which keeps every size, odd or even, about equally easy to find on the list
const EL_SZW = [[3, 9], [4, 11], [5, 9], [6, 10], [7, 9], [8, 11], [9, 9], [10, 9], [11, 8], [12, 9], [13, 8], [14, 8], [15, 8], [16, 9]].map(([n, w]) => [n, w / ((n - 1) * (n >= 16 ? 1.4 : 1))]), EL_SZW_T = EL_SZW.reduce((x, [, w]) => x + w, 0);
const EL_SLOT = 1300, EL_OPEN = 40 * 60000, EL_C = new Map(), EL_T = new Map();
function elSlotHead(k){
  const id = 'C' + k.toString(36), rnd = mulberry32(fdHash('elob:' + k)), created = k * EL_SLOT + Math.floor(rnd() * EL_SLOT);
  // every size from 3 to 16 shows up: smaller lobbies a bit more often, round numbers (4, 8, 16) slightly more, odd sizes too
  let r = rnd() * EL_SZW_T, N = 3; for (const [n, wt] of EL_SZW){ if ((r -= wt) < 0){ N = n; break; } }
  const joinAt = [created]; let t = created; for (let j = 1; j < N; j++){ t += Math.round((15 + rnd() * (N >= 16 ? 90 : 60)) * 1000); joinAt.push(t); }
  return {id, k, rnd, created, N, joinAt};
}
function elSlotLobby(h){
  if (EL_C.has(h.id)) return EL_C.get(h.id);
  const rnd = h.rnd, odd = rnd() < .45, pre = odd ? ['relaxed', 'hardcore', 'sudden', 'standard'][Math.floor(rnd() * 4)] : 'standard', round = odd && pre === 'standard' ? [15, 45, 60][Math.floor(rnd() * 3)] : 25;
  const base = Math.round((R.mmr || 1000) / 100) * 100, center = Math.round(base + gaussOf(rnd) * 220);
  const rules = {size: h.N, round, preset: pre, custom: [10, 5, 2.5, 1, 0], rated: false, ranked: false, range: 300, privacy: 'public', subject: '', name: '', start: 'full', at: 0, chat: 'break', spect: true};
  const pool = elPickPlayers(h.id, center, 300, h.N, ''); if (pool.length < h.N) { EL_C.set(h.id, null); return null; }
  const host = pool[0]; if (rnd() < .25) rules.subject = BOTS[host].subject || '';
  const L = {id: h.id, rules, created: h.created, center, host, pool, players: [host], joinAt: h.joinAt, t0: 0, name: lobbyName(host, BOTS[host].subject, rnd, h.created)};
  EL_C.set(h.id, L); return L;
}
// games between top-1,000 players (the only ones shown in Top matches): one starts every few minutes
function elTopGame(k){
  const id = 'T' + k.toString(36); if (EL_T.has(id)) return EL_T.get(id);
  const rnd = mulberry32(fdHash('eltop:' + k)), best = sortedBots().slice(0, 1000), N = [4, 4, 8, 8, 8, 16, 6, 12][Math.floor(rnd() * 8)], ranked = [4, 8, 16].includes(N) && rnd() < .7;
  const at = Math.floor(rnd() * Math.max(1, best.length - 300)), ppl = [];
  for (let g = 0; ppl.length < N && g < 500; g++){ const w = best[Math.min(best.length - 1, at + Math.floor(rnd() * 300))]; if (!ppl.includes(w)) ppl.push(w); }
  const t0 = k * 240000 + Math.floor(rnd() * 240000);
  const rules = {size: N, round: 25, preset: 'standard', custom: [10, 5, 2.5, 1, 0], rated: ranked, ranked, range: 300, privacy: 'public', subject: '', name: '', start: 'full', at: 0, chat: 'break', spect: true};
  const L = {id, rules, created: t0 - 60000, center: botRating(ppl[0]), host: ranked ? null : ppl[0], players: ppl, joinAt: ppl.map(() => t0 - 3000), t0, top: true, name: ranked ? `Ranked · ${N} players` : lobbyName(ppl[0], BOTS[ppl[0]].subject, rnd, t0)};
  EL_T.set(id, L); return L;
}
function elListTick(){
  if (!RK_READY) return;
  const now = Date.now(), hide = new Set(EL.hide || []), list = [], started = [];
  for (let k = Math.floor((now - EL_OPEN) / EL_SLOT); k <= Math.floor(now / EL_SLOT); k++){
    const h = elSlotHead(k); if (h.created > now) continue;
    const full = h.joinAt[h.joinAt.length - 1];
    if (full <= now){ if (now - full < 20 * 60000 && h.N > 2) started.push(h); continue; }      // full: its game has started
    if (now - h.created > EL_OPEN || hide.has(h.id)) continue;
    const L = elSlotLobby(h); if (!L) continue;
    const n = h.joinAt.filter(t => t <= now).length; L.players = L.pool.slice(0, n);
    list.push(L);
  }
  // games that just started from full lobbies (the latest few), and the top-1,000 games still running
  const games = started.slice(-12).map(h => { const L = elSlotLobby(h); if (!L) return null; if (!L.t0){ L.t0 = h.joinAt[h.joinAt.length - 1] + 3000; L.players = L.pool.slice(); } return L; }).filter(Boolean);
  const tops = []; for (let k = Math.floor((now - 4 * 3600e3) / 240000); k <= Math.floor(now / 240000); k++){ const L = elTopGame(k); if (L.t0 <= now && L.players.length >= 3 && Math.max(...L.players.map(w => elBotPlan(L, w).out)) > now) tops.push(L); }
  const before = EL.list.length + ':' + (EL.list[0] && EL.list[0].id) + ':' + EL.list.reduce((x, l) => x + l.players.length, 0) + ':' + EL.live.length;
  EL.list = list; EL.live = games.concat(tops);
  // forget lobbies long gone
  if (EL_C.size > 3000) for (const [id, L] of EL_C) if (!L || now - L.created > 3 * 3600e3) EL_C.delete(id);
  if (EL_T.size > 200) for (const [id, L] of EL_T) if (now - L.t0 > 5 * 3600e3) EL_T.delete(id);
  const ch = before !== EL.list.length + ':' + (EL.list[0] && EL.list[0].id) + ':' + EL.list.reduce((x, l) => x + l.players.length, 0) + ':' + EL.live.length;
  if (ch && !$('#page-elim').hidden && EL.view === 'browse') elRender();
}

/* ---- joining, creating, leaving ---- */
function elJoin1v1(L){
  if (!R.on){ toast('Turn on Ranked in Settings to play ranked 1v1s.'); return; }
  if (MQ){ toast('You’re already searching for a match.'); return; }
  if (!elCanJoin()) return;
  if (Math.abs(R.mmr - L.center) > L.rules.range / 2 + 25){ toast('Your rating is outside this lobby’s range.'); return; }
  EL.list = EL.list.filter(l => l !== L);
  if (R.cur) R.cur = null;
  const now = Date.now(); MQ = {t0: now, wait: 0, pool: 1, b: L.host, found: now};       // straight to "match found", then it starts
  clearInterval(mqTimer); mqTimer = setInterval(queueTick, 250); saveRanked();
  showPage('focus'); renderMatch(true); window.scrollTo(0, 0);
}
function elCanJoin(){
  if (R.cur && R.cur.state === 'live'){ toast('Finish your ranked match first.'); return false; }
  if (elBusy()){ toast('You’re already in a lobby.'); return false; }
  return true;
}
function elJoin(L){
  if (L.rules.size === 2) return elJoin1v1(L);
  if (!elCanJoin()) return;
  if (Math.abs(R.mmr - L.center) > L.rules.range / 2 + 25){ toast('Your rating is outside this lobby’s range.'); return; }
  EL.list = EL.list.filter(l => l !== L); EL.hide = (EL.hide || []).concat(L.id).slice(-200);
  const N = L.rules.size, have = L.players.slice(0, N - 1), now = Date.now(), wait = elWait(N) * 1000;
  const need = N - 1 - have.length, pool = (L.pool || elPickPlayers(L.id, L.center, L.rules.range, N + 4, L.rules.subject)).filter(w => !have.includes(w));
  const joinAt = have.map(() => now);
  let t = now; for (let k = 0; k < need; k++){ t += wait / Math.max(1, need) * (.5 + Math.random()); joinAt.push(Math.round(Math.min(now + wait, t))); }
  const G = {L: {...L, players: [-1, ...have, ...pool.slice(0, need)], joinAt: [now, ...joinAt], t0: 0, mine: true, myR: R.mmr}, me: {ev: [], out: null}, chat: [], q: [], xp: 0, seenOut: [], done: false, at: now};
  G.L.fillEnd = Math.max(...G.L.joinAt);
  EL.G = G; EL.view = 'game'; EL.tab = 'stand'; saveEl(); showPage('elim'); elRender(); if (typeof renderMatch === 'function') renderMatch();
}
// the Ranked queue for 4, 8 or 16: a standard lobby around your rating
function elQueue(N){
  if (MQ){ toast('You’re already searching for a 1v1.'); return; }
  if (!elCanJoin()) return;
  const L = elNewLobby({size: N, center: R.mmr, preset: 'standard', round: 25, ranked: true}); L.name = `Ranked · ${N} players`; elJoin(L);
}
function elCreate(f){
  if (!elCanJoin()) return;
  const rules = {size: clampN(+f.size || 8, 3, 16), round: +f.round || 25, preset: f.preset, custom: f.custom, rated: f.rated, range: +f.range || 300, privacy: f.privacy, subject: f.subject, name: f.name.trim(), start: f.start, at: f.at, chat: f.chat, spect: f.spect};
  const L = elNewLobby({...rules, center: R.mmr}); L.name = rules.name || `${myName()}'s lobby`; L.host = -1;
  if (rules.privacy === 'invite' && f.inv && f.inv.length){ L.pool = f.inv.concat(elPickPlayers(L.id, L.center, rules.range, rules.size + 4, rules.subject).filter(w => !f.inv.includes(w))); L.invited = f.inv; }
  else if (rules.privacy === 'followers' && typeof FD !== 'undefined' && FD.follows.length) L.pool = FD.follows.filter(w => Math.abs(botRating(w) - R.mmr) <= rules.range / 2).sort(() => Math.random() - .5).concat(elPickPlayers(L.id, L.center, rules.range, rules.size + 4, rules.subject));
  else L.pool = elPickPlayers(L.id, L.center, rules.range, rules.size + 4, rules.subject);
  L.pool = [...new Set(L.pool)];
  elJoin(L);
  if (rules.start === 'time' && rules.at > Date.now()){ const G = EL.G; G.L.startAt = rules.at; G.L.joinAt = G.L.joinAt.map((t, k) => k ? Math.round(Date.now() + (rules.at - Date.now()) * k / G.L.players.length) : t); G.L.fillEnd = rules.at - 3000; saveEl(); }
  if (L.invited) L.invited.forEach(w => { try { dmQueue(w, Date.now() + 2000 + Math.random() * 6000, ['in! 🔥'], {}); } catch(e){} });
}
function elLeave(){
  const G = EL.G; if (!G) return;
  if (G.L.t0 && Date.now() >= G.L.t0 && !G.done && !G.me.out){ if (!confirm('Leave the game? You’ll be knocked out.')) return; G.me.out = {t: Date.now(), why: 'left'}; elFinishMe(G); }
  EL.G = null; EL.view = 'browse'; saveEl(); elRender();
}

/* ---- the clock: filling, countdown, and the game ---- */
function elTick(){
  if (!RK_READY) return;
  const G = EL.G, now = Date.now();
  if (G && !G.done){
    const L = G.L;
    if (!L.t0 && now >= (L.fillEnd || 0) && (!L.startAt || now >= L.startAt - 3000)){
      L.t0 = Math.max(now, L.fillEnd || now) + 3000; G.me.ev = [[L.t0, 'B']];
      saveEl(); elRender();
      setTimeout(() => elBegin(G), Math.max(0, L.t0 - Date.now()));
    }
    if (L.t0 && now >= L.t0){
      // your state: studying while the focus timer runs, otherwise on a break
      const st = focusing() ? 'S' : 'B', last = G.me.ev[G.me.ev.length - 1];
      if (!G.me.out && (!last || last[1] !== st)) G.me.ev.push([now, st]);
      if (!G.me.out){ const o = elMeOut(G, now); if (o){ G.me.out = o; elFinishMe(G); } }
      // warnings and knockouts
      const S = elState(G, now);
      if (!G.me.out){
        const left = S.a - elMeUsed(G, now);
        if (st === 'B' && S.a > 0){ if (left < 31000 && left > 25000 && G.warn !== S.r + ':30'){ G.warn = S.r + ':30'; toast('30 seconds of break left this round.'); }
          if (left < 11000 && left > 5000 && G.warn !== S.r + ':10'){ G.warn = S.r + ':10'; toast('10 seconds of break left! Start your timer.'); try { chime && chime(P.chime); } catch(e){} } }
        if (st === 'B' && S.a <= 0 && G.warn !== S.r + ':sd'){ G.warn = S.r + ':sd'; toast('Sudden death: start your timer now!'); }
      }
      S.ps.filter(p => p.out && p.w !== -1 && !G.seenOut.includes(p.w)).sort((a, b) => a.out - b.out).forEach(p => {
        G.seenOut.push(p.w);
        const meIn = !G.me.out || G.me.out.t > p.out;
        if (meIn && elMeIn(G)){ G.xp += 20; addElXp(20); }
        G.chat.push({t: p.out, sys: 1, text: `${bot(p.w).name} ${p.why === 'stopped' ? 'ended their session' : 'went over the break allowance'} · ${L.players.length - G.seenOut.length - (G.me.out && G.me.out.t <= p.out ? 1 : 0)} left`});
        if (now - p.out < 120000){ elBanner(p.w); elChatEvent('out', p.w); }
      });
      if (S.over && !G.done){
        const meWon = S.over.winner === -1;
        if (meWon && !G.wonPaid){ G.wonPaid = 1; G.xp += 100; addElXp(100); elFinishMe(G, S.over.t); }
        if (!elMeIn(G) || G.me.out || meWon){ G.done = true; G.result = G.result || elResult(G, S); }
      }
      if (!$('#page-elim').hidden && EL.view === 'game') elRenderGame(); else elCardRender();
      if (now - (G.saved || 0) > 5000){ G.saved = now; saveEl(); }
    }
    if (!L.t0 && !$('#page-elim').hidden && EL.view === 'game') elRenderGame();
  }
  if (EL.view === 'watch' && EL.watch && !$('#page-elim').hidden) elRenderGame(EL.watch);
  elChatPump();
}
let elInternal = false;
function elBegin(G){
  if (EL.G !== G || G.done) return;
  elInternal = true;
  // the game runs on the stopwatch: switch to it and start
  try {
    // if you were already in a focus block (running or paused), that time carries over into the stopwatch instead of
    // being reset, so the session keeps counting from where it was and is logged as one when you finish
    if (P.mode !== 'stopwatch'){
      const carry = S.phase === 'focus' ? focusElapsed() : 0, seg = {segOff: S.segOff || 0, segTask: S.segTask, segTag: S.segTag, segAt: S.segAt};
      P.mode = 'stopwatch'; saveP(); S.flowBreakMin = 5; resetCycle(true);
      if (carry >= 1000){ S.flowAcc = carry; Object.assign(S, seg); saveState(); }
      renderTimerPane();
    }
    if (!S.running) start();
  } catch(e){ console.error(e); }
  elInternal = false;
  toast('Go! Your stopwatch is running. Pausing it is a break.');
  G.chat.push({t: Date.now(), sys: 1, text: `The game started: ${G.L.players.length} players. Round 1 · ${elFmtA(elAllow(G.L.rules)[0])} of breaks.`});
  saveEl(); elRender();
}
// you're out (or you won): Elo for rated lobbies, your record, and the replay
function elFinishMe(G, won){
  if (G.paid) return; G.paid = 1;
  const t = won ? (typeof won === 'number' ? won : Date.now()) : G.me.out.t, L = G.L, N = L.players.length;
  const S = elState(G, t + 1), me = S.ps.find(p => p.w === -1), place = won ? 1 : me.place || (S.alive + 1);
  let delta = 0;
  if (elRated(L.rules)){
    const K = N <= 3 ? 32 : 36 + (N - 4) * 28 / 12, E = (a, b) => 1 / (1 + Math.pow(10, (b - a) / 400));
    S.ps.filter(p => p.w !== -1).forEach(p => { const beat = won || (p.out && p.out < t) ? 1 : 0; delta += beat - E(R.mmr, botRating(p.w)); });
    delta = Math.round(K / (N - 1) * delta);
    R.mmr = clampN(R.mmr + delta, 100, 5000); R.best = Math.max(R.best, R.mmr);
  }
  let pl = 0, placed = null;
  if (elRated(L.rules)){
    pl = rkUnplaced() ? R.played + 1 : 0; R.played++; placed = rkPlace();
    const gm = R.gm || (R.gm = {}), x = gm[N] || (gm[N] = {w: 0, l: 0}); if (place === 1) x.w++; else x.l++;
    (R.gh || (R.gh = [])).unshift({id: L.id, t, t0: L.t0, N, p: place, d: delta, m: R.mmr, dur: t - L.t0, ...(pl ? {pl} : {}), ...(typeof coLobbyBases === 'function' && L.players ? {bs: coLobbyBases(L, R.mmr - delta, pl)} : {})}); R.gh = R.gh.slice(0, 300);
  }
  const el = R.el || (R.el = {played: 0, wins: 0, top3: 0, best: 99, longest: 0, sd: 0});
  el.played++; if (place === 1) el.wins++; if (place <= 3) el.top3++; el.best = Math.min(el.best, place);
  el.longest = Math.max(el.longest, t - L.t0); if (elState(G, t - 1000).sd) el.sd++;
  G.result = {place, N, delta, rated: elRated(L.rules), t, why: won ? 'won' : G.me.out.why, xp: G.xp, pl, placed: placed && placed.full};
  saveRanked(); saveEl(); try { renderRankChip(); } catch(e){}
  const elo = pl ? (placed ? `Placed: ${placed.full} · ` : `Placement ${pl} of ${PLACE_N} · `) : delta ? `${delta > 0 ? '+' : ''}${delta} Elo · ` : '';
  toast(won ? `You won the lobby! 🏆 ${elo}+${G.xp} XP` : `You’re out: ${elOrd(place)} of ${N}. ${elo}+${G.xp} XP`);
  if (won) try { fx.burst(); } catch(e){}
  elHistAdd(G);
  try { renderRanked(); } catch(e){}
}
const elResult = (G, S) => G.result || {place: (S.ps.find(p => p.w === -1) || {}).place, N: G.L.players.length};
function addElXp(n){ R.elXp = (R.elXp || 0) + n; saveRanked(); try { lvRender(); } catch(e){} }
function elHistAdd(G){
  if (!elMeIn(G) || G.histed) return; G.histed = 1;
  const r = G.result || {}; EL.hist.unshift({id: G.L.id, t: G.L.t0, N: G.L.players.length, place: r.place, delta: r.delta || 0, rated: r.rated, xp: G.xp, name: G.L.name, dur: (r.t || Date.now()) - G.L.t0});
  EL.hist = EL.hist.slice(0, 50);
  const elh = R.elh || (R.elh = []); elh.unshift({t: G.L.t0, p: r.place, N: G.L.players.length, sd: elState(G, (r.t || Date.now()) - 1000).sd ? 1 : 0}); R.elh = elh.slice(0, 200); saveRanked();
  rpSave('el:' + G.L.id, {kind: 'el', G: elPack(G)});
  saveEl();
}
// a lobby as saved for its replay: everything needed to play it back exactly
function elPack(G){ const L = G.L; L.players.forEach(w => { if (w !== -1) elBotPlan(L, w); }); return {L: JSON.parse(JSON.stringify(L)), me: G.me, chat: G.chat.slice(-300), result: G.result}; }

/* ---- lobby chat: people talk on their breaks (you too) ---- */
const EL_LINES = {brk: ['taking my break now', 'brb water', 'stretch break', 'ok snack time', 'quick break', 'eyes need a rest', 'bathroom run', 'refilling coffee ☕'],
  out: ['rip', 'gg', 'nooo', 'one down', 'that allowance is no joke', 'gg wp', 'oof'], sd: ['sudden death is terrifying', 'no more breaks 😬', 'my legs are numb', 'we ball']};
let elChatBusy = false, elAiLast = 0;
function elChatEvent(kind, w){
  const G = EL.G; if (!G || G.L.rules.chat === 'off') return;
  const S = elState(G, Date.now()), onBreak = S.ps.filter(p => p.w !== -1 && p.st === 'break').map(p => p.w), talk = G.L.rules.chat === 'on' ? S.ps.filter(p => p.w !== -1 && !p.out).map(p => p.w) : onBreak;
  if (!talk.length) return;
  if (GEM.key && !(GEM.wait > Date.now()) && Date.now() - elAiLast > 150000 && !elChatBusy) return elChatAI(kind === 'out' ? `${bot(w).name} just got knocked out.` : 'react to the game', talk);
  if (Math.random() < .6){ const who = talk[Math.floor(Math.random() * talk.length)], lines = EL_LINES[S.sd ? 'sd' : kind === 'out' ? 'out' : 'brk']; elQ(who, lines[Math.floor(Math.random() * lines.length)]); }
}
function elQ(w, text, at, G = EL.G){ if (!G) return; const t = Math.max(at || Date.now() + 2000, ...G.q.map(x => x.t + 2500)); G.q.push({t, w, text}); }
function elChatPump(){
  const G = EL.G; if (!G || !G.q.length) return;
  const now = Date.now(); if (G.q[0].t > now || now - (G.lastMsg || 0) < 2200) return;
  const x = G.q.shift(); G.chat.push({t: now, w: x.w, text: x.text}); G.lastMsg = now; if (typeof acClaim === 'function') acClaim(x.w, x.text);
  if (!$('#page-elim').hidden && EL.view === 'game') elRenderGame();
}
async function elChatAI(task, talk, G = EL.G, ac = null){
  if (!G) return; elChatBusy = true; elAiLast = Date.now();
  try {
    const S = elState(G, Date.now()), me = myName();
    const sys = `You write lobby chat for an Elimination game on Focus Desk, a study-timer app for college students. Everyone in the lobby studies at the same time; each round allows a little break time, and going over it (or stopping) knocks you out. Last one studying wins.
People only chat while they're on a break. Write like quick game-lobby chat: short, casual, lowercase is fine, slang is fine, some trash talk and hype, nothing formal. Never start a message with the name of the person it answers.
Answer with JSON: {"messages":[{"from":"<name exactly as listed>","text":"…"}]}.
${typeof EMO_RULE === 'string' ? EMO_RULE + '\n' : ''}${typeof TALK_RULES === 'string' ? TALK_RULES : ''}`;
    const user = `Round ${S.r + 1}, ${S.alive} of ${G.L.players.length} still in, ${S.sd ? 'sudden death (no breaks allowed)' : `${elFmtA(S.a / 60000)} of breaks this round`}.
People who can talk now: ${talk.map(w => `${bot(w).name} (emojis: ${emojiStyle(w)})`).join('; ')}${G === EL.G && !focusing() ? `; ${me} (the user) is on a break too` : ''}.
Chat so far (already sent; never send any of it again):
${G.chat.slice(-10).map(x => x.sys ? `[${x.text}]` : `${x.w === -1 ? me : bot(x.w).name}: ${x.text}`).join('\n') || '(nothing yet)'}

${task} Write 1 to 3 short messages from 1 or 2 of the people who can talk.`;
    const got = await aiCall(sys, user), names = new Map(talk.map(w => [bot(w).name.toLowerCase(), w])); let queued = 0;
    (Array.isArray(got) ? got : []).slice(0, 3).forEach(x => { const w = names.get(String(x && x.from || '').toLowerCase().trim()); if (w == null) return; const text = emotionOnly(stripSegue(String(x.text || '').trim().slice(0, 180))); if (text){ elQ(w, text, 0, G); queued++; } });
    if (ac && queued) ac.commit(Date.now() + 8000);
  } catch(e){ if (e.kind === 'busy' || e.kind === 'key') GEM.wait = aiBackoff(e); }
  finally { elChatBusy = false; }
}
function elSend(text){
  const G = EL.G; if (!G || !text.trim()) return;
  if (G.L.rules.chat === 'off') return toast('Chat is off in this lobby.');
  if (G.L.rules.chat === 'break' && focusing() && !G.me.out) return toast('You can only chat on a break.');
  G.chat.push({t: Date.now(), w: -1, text: text.trim().slice(0, 200)}); saveEl(); elRenderGame();
  const S = elState(G, Date.now()), talk = (G.L.rules.chat === 'on' ? S.ps.filter(p => p.w !== -1 && !p.out) : S.ps.filter(p => p.w !== -1 && p.st === 'break')).map(p => p.w);
  const ac = typeof acPrepMany === 'function' ? acPrepMany(talk, text) : null;
  if (talk.length && GEM.key && !elChatBusy) setTimeout(() => elChatAI(`${myName()} just said something: answer them.` + (ac ? ac.note : ''), talk, G, ac), 2500);
}

/* ---- drawing ---- */
const elFmtA = m => m <= 0 ? 'no' : m < 1 ? `${Math.round(m * 60)} sec` : `${+m.toFixed(1)} min`;
const elOrd = n => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
const elClock = ms => { ms = Math.max(0, ms); const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return h ? `${h}:${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}` : `${m}:${String(x).padStart(2, '0')}`; };
const elWho = w => w === -1 ? `<b>You</b>` : `<button class="lnk" data-bot="${w}">${esc(bot(w).name)}</button>`;
const elAv = w => w === -1 ? myAvatar('sm') : avatar(bot(w), 'sm');
const elR = w => w === -1 ? R.mmr : botRating(w);
function elRender(){
  const box = $('#elBody'); if (!box) return;
  if (!RK_READY){ if (!box.firstChild) box.innerHTML = '<p class="hint">Loading lobbies…</p>'; return; }
  elCardRender();
  if ($('#page-elim').hidden) return;
  if (EL.view === 'game' && EL.G) return elRenderGame();
  if (EL.view === 'watch' && EL.watch) return elRenderGame(EL.watch);
  if (EL.view === 'create') return elRenderCreate();
  EL.view = 'browse';
  const rk = false;
  const FILTS = [['all', 'All'], ['join', 'Joinable'], ['no', 'Not joinable']];
  const f = FILTS.some(([k]) => k === EL.filt) ? EL.filt : 'all', sz = +EL.size || 0;
  const q = (EL.q || '').trim().toLowerCase(), hit = l => !q || [l.name, l.host != null && l.host >= 0 ? bot(l.host).name : '', l.rules.subject, EL_PRESET_NAME[l.rules.preset], l.rules.size + ' players'].some(x => x && String(x).toLowerCase().includes(q));
  const inSize = l => hit(l) && !l.rules.ranked && (!sz || l.rules.size === sz);
  const can = l => Math.abs(R.mmr - l.center) <= l.rules.range / 2 + 25;
  const list = EL.list.filter(l => inSize(l) && (f === 'all' || (f === 'join') === can(l))).sort((a, b) => can(b) - can(a) || b.players.length / b.rules.size - a.players.length / a.rules.size);
  const row = l => { const lo = l.center - l.rules.range / 2, hi = l.center + l.rules.range / 2, ok = can(l);
    return `<li class="el-row${ok ? '' : ' off'}"><div class="el-rn"><b>${esc(l.name)}</b><small>${l.rules.size === 2 ? `${botRating(l.host).toLocaleString()} Elo · ${rankOf(botRating(l.host)).full} · whoever studies longer wins` : `${l.host != null && l.host !== -1 ? `host ${esc(bot(l.host).name)} · ` : ''}`}${l.rules.size === 2 ? '' : elRated(l.rules) ? 'Standard rules · changes your Elo' : `Casual · ${EL_PRESET_NAME[l.rules.preset]}`}${+l.rules.round !== 25 ? ` · ${l.rules.round}-min rounds` : ''}${l.rules.subject ? ` · ${esc(l.rules.subject)}` : ''}</small></div>
      <div class="el-rs"><span class="el-fill"><i style="width:${l.players.length / l.rules.size * 100}%"></i></span><small>${l.players.length}/${l.rules.size}</small></div>
      <small class="el-rr">${Math.round(lo).toLocaleString()}–${Math.round(hi).toLocaleString()}</small>
      <button class="small-btn${ok ? ' accent' : ''}" data-el="join" data-id="${l.id}" ${ok ? '' : 'disabled title="Your rating is outside this lobby’s range"'}>Join</button></li>`; };
  domMorph(box, `<div class="el-top card"><div><div class="h first">Lobbies</div><p class="hint">Casual group games with any size and rules: shorter or longer rounds, relaxed or hardcore break limits, sudden death. They don’t change your Elo. For ranked matches (1v1, 4, 8 or 16 players), use Find match on the Ranked page or the Focus tab.</p></div>
      <div class="el-quick"><button class="small-btn accent" data-el="create">Create lobby</button><button class="small-btn" data-go="ranked">Ranked matches →</button></div></div>
    ${EL.G ? `<div class="card el-cur"><b>You're in a lobby.</b> <button class="small-btn accent" data-el="back">Back to your game →</button></div>` : ''}
    <div class="el-cols"><div class="card"><label class="el-search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><input id="elQ" type="search" placeholder="Search lobbies by name, host or subject" autocomplete="off" value="${esc(EL.q || '')}"></label><div class="h first el-lh"><span>Open lobbies <small class="el-cnt">${EL.list.filter(l => !l.rules.ranked).length.toLocaleString()} available · ${EL.list.filter(l => !l.rules.ranked && can(l)).length.toLocaleString()} joinable</small></span><span class="el-filt">${FILTS.map(([k, t]) => `<button class="chip${f === k ? ' on' : ''}" data-el="filt" data-f="${k}">${t}</button>`).join('')}</span></div><label class="el-sz"><span>Players</span><input type="range" id="elSz" min="2" max="16" step="1" value="${sz || 2}" aria-label="Number of players"><b>${sz ? `${sz} players` : 'Any'}</b>${sz ? '<button class="link-btn" data-el="szany">Any</button>' : ''}</label>
      <ul class="el-list">${list.slice(0, EL.lshow || 40).map(row).join('') || `<li class="hint">${q ? `No lobbies match “${esc(EL.q.trim())}”.` : 'No lobbies right now. Create one!'}</li>`}</ul>${list.length > (EL.lshow || 40) ? `<button class="small-btn el-more" data-el="more">Show more (${(list.length - (EL.lshow || 40)).toLocaleString()} more)</button>` : ''}<p class="hint">${list.length.toLocaleString()} lobb${list.length === 1 ? 'y' : 'ies'} · your rating: ${R.mmr.toLocaleString()} Elo. Lobbies are open to players within their rating range.</p></div>
      <div><div class="card"><div class="h first">Top matches</div><ul class="el-list el-topm">${elTopHtml(elTop(null, 6)) || '<li class="hint">No matches worth watching right now.</li>'}</ul></div>
      <div class="card"><div class="h first">Your games</div><ul class="el-list">${EL.hist.slice(0, 12).map(h => `<li class="el-row"><div class="el-rn"><b>${elOrd(h.place || 0)} of ${h.N}</b><small>${esc(h.name || 'Lobby')} · ${new Date(h.t).toLocaleDateString(undefined, {month: 'short', day: 'numeric'})} · ${elClock(h.dur)}${h.rated ? ` · ${h.delta > 0 ? '+' : ''}${h.delta} Elo` : ''} · +${h.xp} XP</small></div><button class="small-btn" data-rp="el:${h.id}">Replay</button></li>`).join('') || '<li class="hint">Your finished games show up here, with replays.</li>'}</ul></div></div></div>`);
}
function elRenderCreate(){
  const box = $('#elBody'), f = EL.form || (EL.form = {size: 8, round: 25, preset: 'standard', custom: [10, 5, 2.5, 1, 0], rated: true, range: 300, privacy: 'public', subject: '', name: '', start: 'full', at: '', chat: 'break', spect: true, inv: []});
  const std = f.preset === 'standard' && +f.round === 25;
  const subjects = [...new Set(Array.from({length: 2000}, (_, i) => bot(i).subject).filter(Boolean))].sort();
  const cands = [...new Set([...(typeof FD !== 'undefined' ? FD.follows : []), ...Object.keys(R.rec || {}).map(Number)])].filter(w => w >= 0).slice(0, 40);
  const opt = (k, v, t) => `<option value="${v}"${String(f[k]) === String(v) ? ' selected' : ''}>${t}</option>`;
  box.innerHTML = `<div class="card el-form"><div class="h first">Create a lobby</div>
    <label>Name<input id="elfName" maxlength="40" placeholder="${esc(myName())}'s lobby" value="${esc(f.name)}"></label>
    <label>Players <b id="elfSzV">${f.size}</b><input type="range" id="elfSize" min="3" max="16" value="${f.size}"></label>
    <label>Round length<select id="elfRound">${[10, 15, 25, 45, 60].map(m => opt('round', m, `${m} minutes`)).join('')}</select></label>
    <label>Break allowance<select id="elfPre">${Object.keys(EL_PRESET_NAME).map(k => opt('preset', k, `${EL_PRESET_NAME[k]}${EL_PRESETS[k] ? ' · ' + EL_PRESETS[k].join(' → ') + ' min' : ''}`)).join('')}</select></label>
    ${f.preset === 'custom' ? `<label>Your allowance per round (minutes, the last one repeats)<input id="elfCustom" value="${f.custom.join(', ')}" placeholder="10, 5, 2.5, 1, 0"></label>` : ''}
    <p class="hint">Custom lobbies are casual: they don’t change your Elo.</p>
    <label>Rating range<select id="elfRange">${opt('range', 100, '±50 (within 100)') + opt('range', 200, '±100 (within 200)') + opt('range', 300, '±150 (within 300)')}</select></label>
    <label>Who can join<select id="elfPriv">${opt('privacy', 'public', 'Public: shows in the lobby list') + opt('privacy', 'followers', 'Followers only: people you follow') + opt('privacy', 'invite', 'Invite only')}</select></label>
    ${f.privacy === 'invite' ? `<div class="el-inv">${cands.length ? cands.map(w => `<label class="chip${f.inv.includes(w) ? ' on' : ''}"><input type="checkbox" data-inv="${w}" ${f.inv.includes(w) ? 'checked' : ''} hidden>${esc(bot(w).name)}</label>`).join('') : '<p class="hint">Follow people or play ranked to have people to invite.</p>'}</div>` : ''}
    <label>Subject (optional)<input id="elfSubj" list="elfSubjL" value="${esc(f.subject)}" placeholder="Organic chemistry"><datalist id="elfSubjL">${subjects.map(s => `<option value="${esc(s)}">`).join('')}</datalist></label>
    <label>Start<select id="elfStart">${opt('start', 'full', 'When it’s full') + opt('start', 'time', 'At a set time')}</select></label>
    ${f.start === 'time' ? `<label>Start time<input type="time" id="elfAt" value="${f.at || ''}"></label>` : ''}
    <label>Chat<select id="elfChat">${opt('chat', 'break', 'Only on breaks') + opt('chat', 'on', 'Always on') + opt('chat', 'off', 'Off')}</select></label>
    <div class="confirm"><button class="small-btn" data-el="browse">Cancel</button><button class="small-btn accent" data-el="make">Create and join</button></div></div>`;
}
function elFormRead(){
  const f = EL.form, v = id => ($('#' + id) || {}).value;
  if (!f) return;
  f.name = v('elfName') || ''; f.size = +v('elfSize') || f.size; f.round = +v('elfRound') || f.round; f.preset = v('elfPre') || f.preset;
  if ($('#elfCustom')){ const c = v('elfCustom').split(/[,\s]+/).map(Number).filter(x => isFinite(x) && x >= 0).slice(0, 12); if (c.length) f.custom = c; }
  f.rated = !!($('#elfRated') && $('#elfRated').checked); f.range = +v('elfRange') || 300; f.privacy = v('elfPriv') || 'public'; f.subject = (v('elfSubj') || '').trim();
  f.start = v('elfStart') || 'full'; if ($('#elfAt')) f.at = v('elfAt'); f.chat = v('elfChat') || 'break'; f.spect = false;
  f.inv = [...document.querySelectorAll('[data-inv]')].filter(x => x.checked).map(x => +x.dataset.inv);
}
function elBanner(w){
  const host = $('#elBody'); if (!host || $('#page-elim').hidden) return;
  const G = EL.G, n = G ? G.L.players.indexOf(w) + 1 : 0, el = document.createElement('div'); el.className = 'el-ban';
  el.innerHTML = `<small>Eliminated</small><b>Player ${String(n).padStart(3, '0')}</b><span>${esc(bot(w).name)}</span>`;
  document.body.appendChild(el); requestAnimationFrame(() => el.classList.add('on'));
  setTimeout(() => { el.classList.remove('on'); setTimeout(() => el.remove(), 500); }, 2600);
}
// the game view (yours, one you're watching, or a replay at time t)
function elGameHtml(G, t, opts = {}){
  const L = G.L, mine = elMeIn(G), now = t;
  if (!L.t0 || now < L.t0){
    const N = L.rules.size || L.players.length, joined = L.joinAt ? L.joinAt.filter(x => x <= now).length : L.players.length;
    const lo = Math.min(...L.players.slice(0, joined).map(elR)), hi = Math.max(...L.players.slice(0, joined).map(elR));
    return `<div class="card el-wait"><div class="el-wh">${L.t0 ? `<b>Starting in ${Math.max(1, Math.ceil((L.t0 - now) / 1000))}…</b>` : L.startAt ? `<b>Starts at ${new Date(L.startAt).toLocaleTimeString([], {hour: 'numeric', minute: '2-digit'})} · ${joined}/${N}</b>` : `<b>${joined >= N ? 'Lobby full!' : 'Finding players'} · ${joined}/${N}</b>`}<small>${esc(L.name || 'Lobby')} · rating ${lo.toLocaleString()}–${hi.toLocaleString()} · ${elRated(L.rules) ? 'Rated' : 'Casual'} · ${EL_PRESET_NAME[L.rules.preset]} · ${L.rules.round}-min rounds</small></div>
      <div class="el-slots">${Array.from({length: N}, (_, k) => k < joined ? `<div class="el-slot in">${elAv(L.players[k])}<b>${L.players[k] === -1 ? 'You' : esc(bot(L.players[k]).name)}</b><small>${elR(L.players[k]).toLocaleString()}</small></div>` : `<div class="el-slot"><span class="el-spin"></span><small>Searching…</small></div>`).join('')}</div>
      ${opts.replay ? '' : `<div class="confirm"><button class="small-btn" data-el="leave">Leave</button></div>`}</div>`;
  }
  const S = elState(G, now), me = S.ps.find(p => p.w === -1), RL = L.rules.round * 60000, next = S.A[Math.min(S.r + 1, S.A.length - 1)];
  const top = `<div class="card el-bar"><div><b>${esc(L.name || 'Lobby')}</b><small>Round ${S.r + 1} · ${S.alive} of ${L.players.length} left · ${elRated(L.rules) ? 'Rated' : 'Casual'}</small></div>
    ${S.over ? `<span class="el-pill win">${S.over.winner === -1 ? 'You won!' : esc(bot(S.over.winner).name) + ' won'}</span>` : S.sd ? '<span class="el-pill sd">Sudden death · no breaks</span>' : `<span class="el-pill">${elFmtA(S.a / 60000)} of breaks this round · ${next < S.a ? `drops to ${elFmtA(next / 60000)}` : 'next round'} in ${elClock(S.re - now)}</span>`}</div>`;
  let card = '';
  if (mine && me){
    const left = Math.max(0, S.a - me.used), pct = S.a > 0 ? left / S.a * 100 : 0, studied = elMeStudied(G, now);
    card = `<div class="card el-me ${me.st}"><div><small>${me.st === 'out' ? `Out · ${elOrd(me.place || 0)} of ${L.players.length}` : me.st === 'break' ? 'On a break' : 'Studying'}</small><b>${elClock(studied)}</b>
      ${me.st !== 'out' && !S.over ? (S.a > 0 ? `<div class="el-al"><span>Break left this round</span><b>${elClock(left)}</b></div><div class="el-alb ${pct < 20 ? 'red' : pct < 50 ? 'amb' : ''}"><i style="width:${pct}%"></i></div>` : '<div class="el-al"><span>Sudden death: any break knocks you out</span></div>') : G.result ? `<p class="hint">${G.result.placed ? `Placed: ${esc(G.result.placed)} · ` : G.result.pl ? `Placement ${G.result.pl} of ${PLACE_N} · ` : G.result.rated ? `${G.result.delta > 0 ? '+' : ''}${G.result.delta} Elo · ` : ''}+${G.xp} XP</p>` : ''}</div>
      ${opts.replay ? '' : me.st === 'out' || S.over ? `<div class="el-btns"><button class="small-btn" data-el="browse">Back to lobbies</button>${G.done || me.st === 'out' ? `<button class="small-btn" data-el="share">Share to Feed</button><button class="small-btn" data-rp="el:${L.id}">View replay</button><button class="small-btn" data-el="close">Close</button>` : ''}</div>` : `<div class="el-btns"><button class="small-btn accent" data-el="brk">${me.st === 'break' ? 'Back to studying' : 'Take a break'}</button><button class="small-btn danger" data-el="stop">Stop (you're out)</button></div>`}</div>`;
  }
  const order = S.ps.slice().sort((a, b) => (a.out ? 1 : 0) - (b.out ? 1 : 0) || (b.out || 0) - (a.out || 0) || elR(b.w) - elR(a.w));
  const stand = `<div class="card"><div class="h first">Standings</div><ul class="el-st">${order.map(p => `<li class="${p.st}${(opts.replay ? opts.follow : EL.follow) === p.w ? ' fol' : ''}" data-tile="${p.w}">${elAv(p.w)}<span class="who">${elWho(p.w)}<small>${Math.round(p.w === -1 && L.myR != null ? L.myR : elR(p.w)).toLocaleString()} Elo</small>${L.t0 && now > L.t0 ? elDs(G, p.w, now) : ''}</span><span class="el-ps">${p.st === 'out' ? `Out · ${elOrd(p.place)}` : p.st === 'break' ? `Break · ${elClock(Math.max(0, S.a - p.used))} left` : p.st === 'wait' ? 'Ready' : S.over && S.over.winner === p.w ? 'Winner' : 'Studying'}</span></li>`).join('')}</ul></div>`;
  const arena = `<div class="card el-arena${S.sd ? ' sd' : ''}"><div class="el-count"><b>${S.alive}</b><small>of ${L.players.length} remaining</small></div><div class="el-grid">${L.players.map((w, k) => { const p = S.ps[k];
      return `<div class="el-tile ${p.st}${S.over && S.over.winner === w ? ' champ' : ''}${(opts.replay ? opts.follow : EL.follow) === w ? ' fol' : ''}" data-tile="${w}" title="${w === -1 ? 'You' : esc(bot(w).name)}${p.st === 'out' ? ` · out, ${elOrd(p.place)}` : p.st === 'break' ? ' · on a break' : ''}"><span class="num">${String(k + 1).padStart(3, '0')}</span>${elAv(w)}<small>${w === -1 ? 'You' : esc(bot(w).name)}</small><span class="elo">${Math.round(w === -1 && L.myR != null ? L.myR : elR(w)).toLocaleString()}</span>${p.st === 'break' && S.a > 0 ? `<i class="drain" style="width:${Math.max(0, (S.a - p.used) / S.a * 100)}%"></i>` : ''}</div>`; }).join('')}</div></div>`;
  const chat = L.rules.chat === 'off' ? '' : `<div class="card el-chat"><div class="h first">Match chat</div><div class="el-cl" id="elChatList">${(mine ? G.chat : elSysLines(G, now).concat(G.chat).sort((a, b) => a.t - b.t)).filter(m => m.t <= now).slice(-60).map(m => m.sys ? `<p class="sys">${esc(m.text)}</p>` : `<p><b>${m.w === -1 ? esc(myName()) : esc(bot(m.w).name)}</b> ${atLinks(esc(m.text))}</p>`).join('') || '<p class="hint">Quiet so far.</p>'}</div>
    ${mine && !opts.replay ? `<form class="el-send" id="elForm"><input id="elIn" maxlength="200" autocomplete="off" placeholder="${L.rules.chat === 'break' && me && me.st === 'study' ? 'Take a break to chat' : 'Say something…'}"><button class="small-btn accent">Send</button></form>` : ''}</div>`;
  const tabs = `<div class="el-tabs">${[['stand', 'Standings'], ['arena', 'Arena']].map(([k, n]) => `<button class="chip${(opts.tab || EL.tab) === k ? ' on' : ''}" data-el="tab" data-t="${k}">${n}</button>`).join('')}${!opts.replay && !mine ? '<button class="small-btn" data-el="browse">Back to lobbies</button>' : ''}</div>`;
  const tl = opts.replay ? '' : elTimeline(G, now), fc = opts.replay ? '' : elFollowCard(G, now);
  const vw = !mine && !opts.replay && typeof elViewHtml === 'function' ? elViewHtml(G, now) : '';
  if ((opts.tab || EL.tab) === 'arena') return top + card + tabs + fc + arena + `<div class="el-main el-below">${vw}${chat}${tl}</div>`;
  return top + card + tabs + fc + `<div class="el-main">${stand}<div class="el-sidecol">${vw}${chat}${tl}</div></div>`;
}
// when someone studied in this game, as spans: you from your study/break switches, players from their breaks
function elSpans(G, w, now){
  const L = G.L; if (!L.t0 || now <= L.t0) return [];
  if (w === -1){ const ev = G.me.ev, end = G.me.out ? Math.min(now, G.me.out.t) : now, out = [];
    ev.forEach((e, k) => { if (e[1] !== 'S') return; const b = Math.min(end, k + 1 < ev.length ? ev[k + 1][0] : end); if (b > e[0]) out.push({a: e[0], b, live: k === ev.length - 1 && !G.me.out}); }); return out; }
  const p = elBotPlan(L, w), end = Math.min(now, p.out || now), out = []; let t = L.t0;
  p.br.slice().sort((x, y) => x[0] - y[0]).forEach(([s, e]) => { if (s >= end) return; if (s > t) out.push({a: t, b: Math.min(s, end)}); t = Math.max(t, e); });
  if (end > t) out.push({a: t, b: end, live: !p.out || p.out > now});
  return out;
}
const elDs = (G, w, now) => typeof dayStrip === 'function' ? `<span class="el-ds">${dayStrip(elSpans(G, w, now).map(s => ({...s, color: w === -1 ? 'var(--accent)' : '#2f9e6b', task: 'studying'})), {t0: G.L.t0, t1: Math.max(now, G.L.t0 + 60000), axis: false, now: false, cls: 'xs', label: w === -1 ? 'When you studied' : 'When they studied'})}</span>` : '';
// knockout lines for a lobby you're watching
function elSysLines(G, t){
  const S = elState(G, t), outs = S.ps.filter(p => p.out).sort((a, b) => a.out - b.out);
  return [{t: G.L.t0, sys: 1, text: `The game started: ${G.L.players.length} players.`}, ...outs.map((p, k) => ({t: p.out, sys: 1, text: `${p.w === -1 ? myName() : bot(p.w).name} ${p.why === 'stopped' ? 'ended their session' : p.why === 'left' ? 'left' : 'went over the break allowance'} · ${G.L.players.length - k - 1} left`}))];
}
// what has happened so far in a running game, newest first
function elTimeline(G, now){
  if (!G.L.t0 || now < G.L.t0 || typeof rpEvents !== 'function') return '';
  const S = elState(G, now), end = S.over ? S.over.t : now, d = {kind: 'el', G, start: G.L.t0, end, live: !S.over};
  let E = []; try { E = rpEvents(d, rpTracks(d)).filter(e => e.kind !== 'chat'); } catch(e){ console.error(e); }
  const z = G.L.t0;
  return `<div class="card el-tl"><div class="h first">Timeline <small>${E.length} event${E.length === 1 ? '' : 's'}${EL.follow != null && G.L.players.includes(EL.follow) ? ` · ${EL.follow === -1 ? 'your' : esc(bot(EL.follow).name) + '’s'} highlighted` : ''}</small></div><ol>${E.slice(-60).reverse().map(e => `<li class="k-${e.kind}${EL.follow != null && e.w === EL.follow ? ' fw' : ''}"><time>${elClock(e.t - z)}</time><span>${esc(e.text)}</span></li>`).join('')}</ol></div>`;
}
// the player you're following: what they're doing right now and what they've done
function elFollowCard(G, now){
  const f = EL.follow, L = G.L;
  if (!L.t0 || now < L.t0) return '';
  if (f == null || !L.players.includes(f)) return '<p class="hint el-fhint">Tap a player to follow them and see what they’re doing.</p>';
  const S = elState(G, now), p = S.ps.find(x => x.w === f), n = L.players.indexOf(f) + 1, end = S.over ? S.over.t : now;
  const d = {kind: 'el', G, start: L.t0, end, live: !S.over}, tr = rpTracks(d).find(x => x.w === f), st = rpStats(tr.ev);
  const mine = rpEvents(d, rpTracks(d)).filter(e => e.w === f && e.kind !== 'chat').slice(-4).reverse();
  const left = Math.max(0, S.a - p.used), stud = f === -1 ? elMeStudied(G, now) : rpStud(tr.ev, now);
  const status = p.st === 'out' ? `Out · ${elOrd(p.place)}` : S.over && S.over.winner === f ? 'Winner' : p.st === 'break' ? 'On a break' : 'Studying';
  return `<div class="card el-fc ${p.st}"><div class="el-fch">${elAv(f)}<span><small>Following · Player ${String(n).padStart(3, '0')}</small><b>${f === -1 ? 'You' : esc(bot(f).name)}</b><small>${elR(f).toLocaleString()} Elo${f >= 0 && BOTS[f].subject ? ' · ' + esc(BOTS[f].subject) : ''}</small></span>${f >= 0 ? `<button class="small-btn" data-bot="${f}">Profile</button>` : ''}<button class="small-btn" data-el="unfollow" aria-label="Stop following">×</button></div>
    <div class="el-fcs"><div><small>Status</small><b class="st-${p.st}">${status}</b></div><div><small>Studied</small><b>${elClock(stud)}</b></div><div><small>Break left this round</small><b>${p.st === 'out' ? '–' : S.a > 0 ? elClock(left) : 'none'}</b>${p.st !== 'out' && S.a > 0 ? `<span class="el-alb ${left / S.a < .2 ? 'red' : left / S.a < .5 ? 'amb' : ''}"><i style="width:${left / S.a * 100}%"></i></span>` : ''}</div><div><small>Breaks taken</small><b>${st.n} · ${elClock(st.br)}</b></div></div>
    ${mine.length ? `<ul class="el-fce">${mine.map(e => `<li><time>${elClock(e.t - L.t0)}</time>${esc(e.text)}</li>`).join('')}</ul>` : ''}</div>`;
}
function elMeStudied(G, t){ const ev = G.me.ev, end = G.me.out ? Math.min(t, G.me.out.t) : G.result && G.result.t ? Math.min(t, G.result.t) : t; let n = 0; for (let k = 0; k < ev.length; k++){ if (ev[k][1] !== 'S') continue; const y = Math.min(k + 1 < ev.length ? ev[k + 1][0] : end, end); if (y > ev[k][0]) n += y - ev[k][0]; } return n; }
let elKeep = null;
/* chat lists follow new messages only while you're at the bottom. Whether you are is decided by your own scrolling
   (wheel, touch, keys, dragging the bar), not measured at redraw time: a scroll that has only just started would
   otherwise still look like "at the bottom" and get pulled back down. */
const elStick = el => !el || el._stick !== false;
['wheel', 'touchmove', 'pointerdown', 'keydown'].forEach(ev => document.addEventListener(ev, e => { const l = e.target.closest && e.target.closest('.el-cl'); if (l) l._user = Date.now(); }, {passive: true, capture: true}));
document.addEventListener('scroll', e => { const l = e.target; if (!l.classList || !l.classList.contains('el-cl') || Date.now() - (l._user || 0) > 1500) return; l._stick = l.scrollTop + l.clientHeight >= l.scrollHeight - 8; }, true);
function elRenderGame(Gx){
  const box = $('#elBody'); if (!box || $('#page-elim').hidden) return;
  const G = Gx || EL.G; if (!G) return elRender();
  const inp = $('#elIn'), val = inp ? inp.value : '', foc = document.activeElement === inp, cl = $('#elChatList'), atEnd = elStick(cl);
  const vl = $('#elVList'), vEnd = elStick(vl);
  const tl = box.querySelector('.el-tl ol'), tlTop = tl ? tl.scrollTop : 0, tlH = tl ? tl.scrollHeight : 0, pg = window.scrollY;
  domMorph(box, elGameHtml(G, Date.now()));
  // keep the timeline where you scrolled it (new events come in at the top, so shift by what was added)
  const t2 = box.querySelector('.el-tl ol'); if (t2 && tlTop > 0) t2.scrollTop = tlTop + (t2.scrollHeight - tlH);
  if (Math.abs(window.scrollY - pg) > 1) window.scrollTo(0, pg);
  const i2 = $('#elIn'); if (i2){ i2.value = val; if (foc) i2.focus(); }
  const c2 = $('#elChatList'); if (c2 && atEnd) c2.scrollTop = c2.scrollHeight;
  const v2 = $('#elVList'); if (v2 && vEnd) v2.scrollTop = v2.scrollHeight;
}
// the card on the Ranked page
function elCardRender(){
  if (typeof renderMatch === 'function') renderMatch();           // the Ranked card on the Focus page follows the game too
  const box = $('#elCard'); if (!box) return;
  const G = EL.G;
  let status = '';
  if (G && !G.done){ const S = G.L.t0 ? elState(G, Date.now()) : null; status = `<p class="el-live">● ${S ? `In a game · round ${S.r + 1} · ${S.alive} of ${G.L.players.length} left` : 'In a lobby, waiting to start'}</p><button class="small-btn accent" data-el="back">Back to your game →</button>`; }
  box.innerHTML = `<div class="card"><div class="h first">Elimination</div><p class="hint">Study against a whole lobby. Break allowances shrink every round; last one studying wins.</p>${status || `<div class="el-quick">${[4, 8, 16].map(n => `<button class="small-btn accent" data-el="quick" data-n="${n}">${n}</button>`).join('')}<button class="small-btn" data-el="go">Lobbies →</button></div>`}
    ${R.el ? `<p class="hint">${R.el.wins} win${R.el.wins === 1 ? '' : 's'} · ${R.el.top3} top-3 · ${R.el.played} played</p>` : ''}</div>`;
}

/* Top matches: you can't watch every game, only the few best ones running, where everyone is in the top 1,000
   (later rounds, sudden death and bigger lobbies first). Each shows who's in it: the first few avatars and two names, then the lobby name. */
function elTop(rk, n){
  const now = Date.now();
  const cut = sortedBots()[999], min = cut != null ? botRating(cut) : 0;
  return EL.live.filter(L => L.t0 && L.t0 <= now && L.players.length > 2 && (rk == null || !!L.rules.ranked === rk) && L.players.every(w => w >= 0 && elR(w) >= min)).map(L => {
    const S = elState({L, me: {ev: []}}, now); if (S.over) return null;
    const alive = S.ps.filter(p => !p.out).map(p => p.w), avg = alive.reduce((x, w) => x + elR(w), 0) / Math.max(1, alive.length);
    return {L, S, score: avg + L.players.length * 12 + Math.min(S.r, 6) * 45 + (S.sd ? 60 : 0)};
  }).filter(Boolean).sort((a, b) => b.score - a.score).slice(0, n);
}
function elTopHtml(list){
  return list.map(({L, S}) => { const ps = L.players.slice().sort((a, b) => elR(b) - elR(a)), more = ps.length - 2;
    return `<li class="el-row el-tm"><div class="el-rn"><span class="el-tp"><span class="el-stack">${ps.slice(0, 4).map(w => elAv(w)).join('')}</span><small>${ps.slice(0, 2).map(w => esc(w === -1 ? 'You' : bot(w).name)).join(', ')}${more > 0 ? ` and ${more} other${more === 1 ? '' : 's'}` : ''}</small></span><b>${esc(L.name)}</b><small>Round ${S.r + 1} · ${S.alive} of ${L.players.length} left${S.sd ? ' · sudden death' : ''}</small></div><button class="small-btn" data-el="watch" data-id="${L.id}">Watch</button></li>`; }).join('');
}
function elLiveHtml(){
  const top = elTop(null, 3); if (!top.length) return '';
  return `<div class="lf-sub lf-livehd"><i class="lf-dot" aria-hidden="true"></i>Top group matches</div><ul class="el-list el-lf el-topm">${elTopHtml(top)}</ul>`;
}

// is this player in an Elimination game right now (yours, or one running)? 'study', 'break' or null
function elPresence(w){
  const now = Date.now(), games = [EL.G && EL.G.L, ...(EL.live || []), EL.watch && EL.watch.L].filter(L => L && L.t0 && now >= L.t0 && L.players.includes(w));
  for (const L of games){ const p = elBotPlan(L, w); if (p.out <= now) continue; return p.br.some(([s, e]) => now >= s && now < e) ? 'break' : 'study'; }
  return null;
}
{ const _b = botLiveNow; botLiveNow = function(i){ return elPresence(i) === 'study' || _b.apply(this, arguments); }; }

/* ---- taps ---- */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-el]'); if (!b) return;
  const k = b.dataset.el;
  if (k === 'quick') elQueue(+b.dataset.n);
  else if (k === 'go'){ EL.view = EL.G ? 'game' : 'browse'; showPage('elim'); elRender(); }
  else if (k === 'back'){ EL.view = 'game'; showPage('elim'); elRender(); }
  else if (k === 'browse'){ EL.view = 'browse'; EL.watch = null; saveEl(); elRender(); }
  else if (k === 'create'){ EL.view = 'create'; showPage('elim'); elRender(); }
  else if (k === 'filt'){ EL.filt = b.dataset.f; EL.lshow = 40; elRender(); }
  else if (k === 'szany'){ EL.size = 0; const r = $('#elSz'); if (r) r.value = 2; elRender(); }
  else if (k === 'more'){ EL.lshow = (EL.lshow || 40) + 40; elRender(); }
  else if (k === 'join'){ const L = EL.list.find(l => l.id === b.dataset.id); if (L) elJoin(L); }
  else if (k === 'watch'){ const L = EL.live.find(l => l.id === b.dataset.id); if (L){ EL.watch = {L, me: {ev: []}, chat: [], q: []}; EL.view = 'watch'; showPage('elim'); elRender(); } }
  else if (k === 'make'){ elFormRead(); const f = EL.form; let at = 0; if (f.start === 'time' && f.at){ const [h, m] = f.at.split(':').map(Number), d = new Date(); d.setHours(h, m, 0, 0); if (d < Date.now()) d.setDate(d.getDate() + 1); at = d.getTime(); }
    elCreate({...f, at}); }
  else if (k === 'leave') elLeave();
  else if (k === 'close'){ EL.G = null; EL.view = 'browse'; saveEl(); elRender(); }
  else if (k === 'tab'){ EL.tab = b.dataset.t; saveEl(); elRender(); }
  else if (k === 'unfollow'){ EL.follow = null; elRender(); }
  else if (k === 'brk'){ if (S.running) pause(); else start(); setTimeout(elTick, 50); }
  else if (k === 'stop'){ if (confirm('Stop studying? You’ll be knocked out of the lobby.')){ const G = EL.G; G.me.out = {t: Date.now(), why: 'stopped'}; elFinishMe(G); try { if (P.mode === 'stopwatch') finishStopwatch(); else reset(); } catch(err){} elTick(); } }
  else if (k === 'share'){ const r = EL.G && EL.G.result; if (!r) return; const cap = r.place === 1 ? `won a ${r.N}-player elimination lobby 🏆` : `${elOrd(r.place)} of ${r.N} in elimination today`;
    try { showPage('feed'); FDV.composer = {...fdNewComposer(), mode: 'text', cap}; FDV.tab = 'for'; renderFeed(); window.scrollTo(0, 0); toast('Your post is ready: edit it and press Post.'); } catch(err){ toast('Couldn’t open the Feed.'); } }
});
// tap a player in a running game to follow them
document.addEventListener('click', e => {
  const t = e.target.closest('#elBody [data-tile]'); if (!t || e.target.closest('[data-bot], button')) return;
  const w = +t.dataset.tile; EL.follow = EL.follow === w ? null : w; elRender();
});
document.addEventListener('change', e => {
  if (EL.view !== 'create' || !e.target.closest('.el-form')) return;
  elFormRead(); if (['elfPre', 'elfPriv', 'elfStart', 'elfRound'].includes(e.target.id) || e.target.dataset.inv != null) elRenderCreate();
});
document.addEventListener('input', e => { if (e.target.id === 'elSz'){ const v = +e.target.value; EL.size = v < 3 ? 0 : v; EL.lshow = 40; elRender(); return; } if (e.target.id === 'elQ'){ EL.q = e.target.value; EL.lshow = 40; elRender(); return; } if (e.target.id === 'elfSize'){ const v = $('#elfSzV'); if (v) v.textContent = e.target.value; } });
document.addEventListener('submit', e => { if (e.target.id !== 'elForm') return; e.preventDefault(); const i = $('#elIn'); elSend(i.value); i.value = ''; });
// ending your session (resetting or finishing the timer) during a game knocks you out
{
  const outNow = why => { const G = EL.G; if (elInternal || !G || G.done || G.me.out || !G.L.t0 || Date.now() < G.L.t0) return; G.me.out = {t: Date.now(), why}; elFinishMe(G); setTimeout(elTick, 50); };
  const _f = finishStopwatch; finishStopwatch = function(){ outNow('stopped'); return _f.apply(this, arguments); };
  const _r = reset; reset = function(){ outNow('stopped'); return _r.apply(this, arguments); };
}
{ const _s = onPageShown; onPageShown = function(name){ const x = _s.apply(this, arguments); if (name === 'elim'){ elListTick(); elRender(); } if (name === 'ranked') elCardRender(); return x; }; }
setInterval(() => { try { elListTick(); elTick(); } catch(e){ console.error(e); } }, 1000);
setTimeout(() => { try { elCardRender(); } catch(e){} }, 3000);

/* ---- one-time: past games get bots with the new stamina ----
   Every saved game's bots are worked out again the new way, then fitted to what really happened to you: your own times
   and your place stay exactly as recorded (the bots who outlasted you still do, the ones who went out before you still did). */
async function elRegenPast(){
  if (store.get('fb.elRegen', 0)) return;
  let all = []; try { all = (await IDB.all('rp:el:', 'rp:el:\uffff')) || []; } catch(e){ return; }
  let n = 0;
  for (const s of all){
    try {
      const G = s && s.G, L = G && G.L; if (!L || !G.result || !G.me) continue;
      const T = G.me.out ? G.me.out.t : G.result.t, place = G.result.place; if (!T || !place) continue;
      delete L.bp;
      const plans = L.players.filter(w => w !== -1).map(w => ({w, p: elBotPlan(L, w)})).sort((a, b) => b.p.out - a.p.out);
      plans.forEach((x, i) => {
        let o = x.p.out;
        if (i < place - 1){ if (o <= T) o = T + 45000 * (place - 1 - i); }                 // these outlasted you
        else if (o >= T) o = T - 20000 * (i - (place - 1) + 1);                             // these were out before you
        o = Math.max(o, L.t0 + 60000);
        x.p.out = Math.round(o); x.p.br = x.p.br.filter(([b]) => b < x.p.out).map(([b, e]) => [b, Math.min(e, x.p.out + (x.p.why === 'break' ? 60000 : 0))]);
      });
      await rpSave('el:' + L.id, s); n++;
    } catch(e){ console.error(e); }
  }
  store.set('fb.elRegen', 1);
}
{ const w = setInterval(() => { if (typeof RK_READY !== 'undefined' && RK_READY && typeof IDB !== 'undefined'){ clearInterval(w); setTimeout(() => elRegenPast().catch(console.error), 4000); } }, 1000); }
