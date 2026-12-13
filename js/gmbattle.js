/* ---------- Games: Battle & adventure ----------
   Head-to-head and fight games. They share a question panel (the races' board and tiles, themed per game with the
   same CSS variables) and a results card; each game draws its own scene and keeps its own score.
   GB[id] = {start(r, st), answer(i), act(name, el)}; clicks are routed here for those games. */

const GB = {};
// the question panel: a board, answer tiles, then a meter and feedback line
function gbPanel(){ return `<div class="rc-board"><div class="rc-bh"><span id="gbTag"></span><span class="rc-timer" id="gbTimer"></span></div><p id="gbQt"></p></div><div class="rc-ans" id="gbAns"></div><div class="rc-foot"><div class="rc-meter" id="gbMeter"></div><div class="rc-feed" id="gbFeed"></div></div>`; }
function gbAsk(r, st){
  r.q = gmNextQ(); r.qAt = Date.now(); r.locked = false;
  st.querySelector('#gbTag').textContent = r.q.tag;
  st.querySelector('#gbQt').innerHTML = qInline(r.q.q);
  st.querySelector('#gbAns').innerHTML = r.q.ch.map((c, i) => `<button class="rc-a" data-gans="${i}"><span class="rc-k">${'ABCD'[i]}</span><span>${qInline(c)}</span></button>`).join('');
}
// mark the tiles and count the answer toward the quiz; returns whether it was right
function gbMark(r, st, i){
  r.locked = true; const ok = gmRecord(r.q, i);
  st.querySelectorAll('[data-gans]').forEach((b, k) => { b.disabled = true; if (k === r.q.ok) b.classList.add('right'); else if (k === i) b.classList.add('wrong'); });
  return ok;
}
const gbFeed = (st, h) => { const f = st.querySelector('#gbFeed'); if (f) f.innerHTML = h; };
const gbMeter = (st, h) => { const f = st.querySelector('#gbMeter'); if (f){ f.innerHTML = h; f.hidden = !h; } };
const gbNext = (st, label) => st.querySelector('#gbAns').insertAdjacentHTML('beforeend', `<button class="rc-next" data-gnext>${label || 'Next question →'}</button>`);
// other players play at your pace: each gets at most one turn per question you've answered (plus one), so taking
// your time on a hard question never costs you extra hits or points. Returns false when they have to wait for you.
function gbPaced(r, p){ const n = p.acts || 0; if (n > (r.log || []).length) return false; p.acts = n + 1; return true; }
// a question timer; returns true once it runs out
function gbTimer(r, st, wind){
  const t = st.querySelector('#gbTimer'); if (!t || r.locked) return false;
  if (!wind){ t.textContent = ''; return false; }
  const left = Math.max(0, wind - (Date.now() - r.qAt) / 1000);
  t.innerHTML = `<i style="--w:${left / wind * 100}%"></i>${Math.ceil(left)}s`;
  return left <= 0;
}
// the results card: a medal, a headline, players in order, what to review, and the buttons
function gbResult(st, r, o){
  const m = st.querySelector('#gbMain'); if (!m) return;
  m.innerHTML = `<div class="rc-res"><div class="rc-medal ${o.cls || ''}">${o.medal}</div><h2>${o.title}</h2><p>${o.sub}</p>
    ${o.list ? `<ol class="rc-podium">${o.list.map((p, k) => `<li class="${p.me ? 'me' : ''}"><span class="rc-pl">${gmOrd(p.rank || k + 1)}</span>${p.me ? myAvatar('gm-av') : `<button data-bot="${p.w}" class="gm-avb">${gmAv(p)}</button>`}<b>${p.me ? 'You' : esc(p.name)}</b><small>${p.note || ''}</small></li>`).join('')}</ol>` : ''}
    ${o.extra || ''}${gmMissedHtml(r.log, 'rc-paper')}
    <div class="rc-btns"><button class="rc-back" data-gx="done">Back to games</button><button class="rc-back" data-gx="copy">Copy results</button><button class="rc-go" data-gx="again">${o.again || 'Play again'}</button></div></div>`;
  m.scrollIntoView({block: 'nearest'});
}
const gbName = p => p.me ? 'You' : esc(p.name);
// the frame every battle game uses: its scene on top (with a back button and score chips), the panel below
function gbFrame(st, scene, back, chips, vs){
  st.innerHTML = `<div class="rc-top gb-top${vs ? ' has-vs' : ''}">${scene}${vs || ''}<div class="rc-hud"><button class="rc-back" data-gx="leave">${back}</button><span class="g-bar-sp"></span><div id="gbChips" class="gb-chips">${chips || ''}</div></div></div><div class="rc-main" id="gbMain">${gbPanel()}</div>`;
}
const gbChip = (v, l) => `<div class="rc-score"><b>${v}</b><small>${l}</small></div>`;
const gbBar = (v, max, c) => `<span class="gb-hp"><i style="width:${Math.max(0, v) / max * 100}%;background:${c || ''}"></i></span>`;
const gbRand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
// whether scenes may move on their own (off for people who ask for reduced motion)
const gbMot = () => !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

/* =========================================================================================
   Showdown: a game-show stage. You and another player get the same question; the faster right answer takes the
   round. First to 3 / 5 / 7 rounds wins.
   ========================================================================================= */
GB.showdown = (() => {
  let R, S;
  const SD_O = '#1a0c2e', SD_SK = ['#f1c7a0', '#d9a273', '#a8693f', '#7a4a2a', '#ffd9b8'], SD_HAIR = ['#3a2a1a', '#1b1d24', '#c98b3a', '#7a3b1a', '#e0b050'];
  const sdMotion = () => !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const sdHash = t => [...String(t)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  // a contestant behind the podium: head, shoulders and arms resting on the desk
  const contestant = (shirt, dark, sk, hr, side, anim) => {
    const breathe = anim ? `<animateTransform attributeName="transform" type="translate" values="0 0;0 -2.5;0 0" dur="${side === 'a' ? 2.6 : 3.1}s" repeatCount="indefinite"/>` : '';
    const arm = (sx, hx) => `<path d="M${sx} 198 Q${sx * 1.5} 222 ${hx} 238" stroke="${SD_O}" stroke-width="21" fill="none" stroke-linecap="round"/><path d="M${sx} 198 Q${sx * 1.5} 222 ${hx} 238" stroke="${shirt}" stroke-width="16" fill="none" stroke-linecap="round"/>`;
    return `<g class="sd-c" id="sdC${side.toUpperCase()}"><g>${breathe}
      <path d="M-64 242 Q-66 198 -36 188 L-15 183 Q0 198 15 183 L36 188 Q66 198 64 242Z" fill="${shirt}" stroke="${SD_O}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M-36 188 Q-50 200 -52 242 M36 188 Q50 200 52 242" stroke="${dark}" stroke-width="5" fill="none" opacity=".7"/>
      <path d="M-15 183 L0 206 L15 183" fill="#fff" stroke="${SD_O}" stroke-width="2.4" stroke-linejoin="round"/>
      <rect x="-9" y="166" width="18" height="22" fill="${sk}" stroke="${SD_O}" stroke-width="2.4"/><path d="M-9 178 H9" stroke="#000" stroke-width="8" opacity=".12"/>
      ${arm(-50, -80)}${arm(50, 80)}
      <circle cx="-30" cy="148" r="7" fill="${sk}" stroke="${SD_O}" stroke-width="2.4"/><circle cx="30" cy="148" r="7" fill="${sk}" stroke="${SD_O}" stroke-width="2.4"/>
      <circle cy="146" r="30" fill="${sk}" stroke="${SD_O}" stroke-width="3"/>
      <path d="M-31 144 Q-36 106 0 108 Q36 106 31 144 Q26 124 6 122 Q-2 130 -12 124 Q-26 126 -31 144Z" fill="${hr}" stroke="${SD_O}" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M-18 116 Q-6 110 6 114" stroke="#fff" stroke-width="3" fill="none" opacity=".25" stroke-linecap="round"/>
      <path d="M-17 138 q6 -4 11 0 M6 138 q6 -4 11 0" stroke="${SD_O}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
      <ellipse cx="-11" cy="148" rx="3.6" ry="4.6" fill="${SD_O}"/><ellipse cx="11" cy="148" rx="3.6" ry="4.6" fill="${SD_O}"/><circle cx="-10" cy="146.5" r="1.3" fill="#fff"/><circle cx="12" cy="146.5" r="1.3" fill="#fff"/>
      <ellipse cx="-19" cy="158" rx="6" ry="3.5" fill="#ff7a8a" opacity=".35"/><ellipse cx="19" cy="158" rx="6" ry="3.5" fill="#ff7a8a" opacity=".35"/>
      <path d="M-10 160 Q0 169 10 160" stroke="${SD_O}" stroke-width="2.8" fill="#fff" stroke-linejoin="round"/></g></g>`;
  };
  // the name on the podium shrinks to fit its plate
  const sdFs = t => Math.max(12, Math.min(20, Math.floor(148 / (String(t).length * .74))));
  const pod = (x, c, d, who, id, side, look, anim) => `<g transform="translate(${x} 0)">
    <ellipse class="sd-pool" id="sdP${side.toUpperCase()}" cx="0" cy="378" rx="190" ry="24" fill="url(#sdgPool)"/>
    ${contestant(c, d, look.sk, look.hr, side, anim)}
    <path d="M-108 254 H108 L98 376 H-98Z" fill="url(#sdgPod${side})" stroke="${SD_O}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M-104 262 H104 M-100 368 H100" stroke="#ffd34d" stroke-width="4"/><path d="M-80 254 L-74 376" stroke="#fff" stroke-width="10" opacity=".1"/>
    <rect x="-82" y="270" width="164" height="32" rx="10" fill="${SD_O}" stroke="#ffd34d" stroke-width="2.5"/>
    <text x="0" y="${287 + sdFs(who) * .35}" text-anchor="middle" font-family="'Archivo Black', sans-serif" font-size="${sdFs(who)}" fill="#fff">${esc(who)}</text>
    <rect x="-48" y="310" width="96" height="50" rx="8" fill="#0a0614" stroke="${d}" stroke-width="3"/><rect x="-44" y="314" width="88" height="8" rx="4" fill="#fff" opacity=".06"/>
    <g id="${id}S" font-family="'Archivo Black', sans-serif" font-size="38" fill="#ffd34d"><text x="0" y="350" text-anchor="middle">0</text></g>
    <path d="M-76 335 l4 -9 l4 9 l9 1 l-7 6 l2 9 l-8 -5 l-8 5 l2 -9 l-7 -6z M76 335 l4 -9 l4 9 l9 1 l-7 6 l2 9 l-8 -5 l-8 5 l2 -9 l-7 -6z" transform="translate(-4 0)" fill="#ffd34d" opacity=".85"/>
    <rect x="-118" y="236" width="236" height="20" rx="7" fill="#2a1a48" stroke="${SD_O}" stroke-width="3"/><path d="M-112 240 H112" stroke="#ffd34d" stroke-width="2" opacity=".7"/>
    <ellipse cx="0" cy="236" rx="34" ry="9" fill="#120a24" stroke="${SD_O}" stroke-width="2.5"/>
    <g fill="${look.sk}" stroke="${SD_O}" stroke-width="2.4"><ellipse cx="-80" cy="238" rx="14" ry="9"/><ellipse cx="80" cy="238" rx="14" ry="9"/></g><path d="M-86 236 h10 M74 236 h10" stroke="${SD_O}" stroke-width="1.6" opacity=".5"/>
    <circle id="${id}" cx="0" cy="224" r="22" fill="#5a2f2f" stroke="${SD_O}" stroke-width="4"/><ellipse cx="-7" cy="216" rx="9" ry="5" fill="#fff" opacity=".35"/></g>`;
  // the audience in the front rows: backs of heads, a few hands up, bobbing in three groups
  const crowd = anim => {
    const grp = ['', '', ''], tones = ['#140a28', '#1d1038', '#24134a', '#180c30'];
    for (let k = 0; k < 26; k++){
      const x = 14 + k * 56 + (k % 3) * 6, y = 398 + (k % 2) * 8, t = tones[k % 4], g = k % 3;
      const hand = k % 5 === 2 ? `<path d="M${x + 14} ${y - 4} L${x + 26} ${y - 46}" stroke="${t}" stroke-width="11" stroke-linecap="round"/><circle cx="${x + 27}" cy="${y - 50}" r="8" fill="${t}"/>` : '';
      grp[g] += `${hand}<path d="M${x - 34} 430 Q${x - 32} ${y + 6} ${x} ${y + 4} Q${x + 32} ${y + 6} ${x + 34} 430Z" fill="${t}"/><circle cx="${x}" cy="${y - 10}" r="20" fill="${t}"/><path d="M${x - 14} ${y - 22} Q${x} ${y - 32} ${x + 14} ${y - 22}" stroke="#b28cff" stroke-width="2.5" fill="none" opacity=".35"/>`;
    }
    const bob = k => anim ? `<animateTransform attributeName="transform" type="translate" values="0 0;0 -4;0 0" dur="${[.9, 1.1, 1.3][k]}s" begin="-${[0, .4, .8][k]}s" repeatCount="indefinite"/>` : '';
    return `<g class="sd-crowd" id="sdCrowd">${grp.map((h, k) => `<g>${bob(k)}${h}</g>`).join('')}</g>`;
  };
  const bulbs = (anim) => {
    const pts = [];
    for (let k = 0; k <= 12; k++) pts.push([536 + k * 30.7, 118]);
    for (let k = 1; k <= 4; k++){ pts.push([536, 118 + k * 30]); pts.push([904, 118 + k * 30]); }
    const two = ['', ''];
    pts.forEach(([x, y], k) => { two[k % 2] += `<circle cx="${x.toFixed(1)}" cy="${y}" r="6"/>`; });
    const blink = k => anim ? `<animate attributeName="opacity" values="1;.3;1" dur="1.2s" begin="-${k * .6}s" repeatCount="indefinite"/>` : '';
    return `<g fill="#ffe9a0" stroke="#b8860b" stroke-width="1.5">${two.map((h, k) => `<g>${blink(k)}${h}</g>`).join('')}</g>`;
  };
  const scene = (me, op) => {
    const anim = sdMotion(), h = sdHash(op.name);
    const mine = {sk: SD_SK[1], hr: SD_HAIR[1]}, theirs = {sk: SD_SK[h % SD_SK.length], hr: SD_HAIR[(h >> 3) % SD_HAIR.length]};
    const beam = (x, side) => `<path class="sd-beam" id="sdL${side}" d="M${x - 46} -10 L${x + 46} -10 L${x + 200} 380 L${x - 200} 380Z" fill="url(#sdgBeam)"/>`;
    return `<svg class="rc-scene sd-stage" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id="sdgWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a1a6e"/><stop offset="1" stop-color="#1a0c38"/></linearGradient>
      <linearGradient id="sdgFloor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a2a86"/><stop offset="1" stop-color="#1d0f3a"/></linearGradient>
      <linearGradient id="sdgCurt" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8e1c1f"/><stop offset=".5" stop-color="#d0433a"/><stop offset="1" stop-color="#8e1c1f"/></linearGradient>
      <linearGradient id="sdgBeam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6d0" stop-opacity=".5"/><stop offset="1" stop-color="#fff6d0" stop-opacity="0"/></linearGradient>
      <radialGradient id="sdgPool"><stop offset="0" stop-color="#fff2b8" stop-opacity=".55"/><stop offset="1" stop-color="#fff2b8" stop-opacity="0"/></radialGradient>
      <linearGradient id="sdgScreen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a1660"/><stop offset="1" stop-color="#0e0722"/></linearGradient>
      <linearGradient id="sdgPoda" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1b4f9a"/><stop offset=".45" stop-color="#3b8cf0"/><stop offset="1" stop-color="#1b4f9a"/></linearGradient>
      <linearGradient id="sdgPodb" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9b1c1f"/><stop offset=".45" stop-color="#f0514f"/><stop offset="1" stop-color="#9b1c1f"/></linearGradient></defs>
    <rect width="1440" height="420" fill="url(#sdgWall)"/>
    ${Array.from({length: 12}, (_, k) => `<rect x="${60 + k * 120}" y="60" width="54" height="250" rx="8" fill="#6b3ad0" opacity="${k % 2 ? .14 : .08}"/>`).join('')}
    <path d="M0 304 H1440 V392 H0Z" fill="url(#sdgFloor)"/><path d="M0 304 H1440" stroke="#ffd34d" stroke-width="3" opacity=".5"/>
    ${Array.from({length: 9}, (_, k) => `<path d="M${720 + (k - 4) * 40} 304 L${720 + (k - 4) * 190} 392" stroke="#fff" stroke-width="2" opacity=".06"/>`).join('')}
    <g transform="translate(720 346) scale(1 .32)"><path d="M0 -70 L20 -22 L70 -20 L30 12 L44 62 L0 34 L-44 62 L-30 12 L-70 -20 L-20 -22Z" fill="#ffd34d" opacity=".55"/></g>
    ${beam(300, 'a')}${beam(1140, 'b')}
    <rect x="528" y="110" width="384" height="148" rx="16" fill="#120a24" stroke="#b8860b" stroke-width="3"/>
    <rect x="560" y="132" width="320" height="108" rx="12" fill="url(#sdgScreen)" stroke="#ffd34d" stroke-width="5"/><rect x="566" y="138" width="308" height="14" rx="6" fill="#fff" opacity=".07"/>
    <text x="720" y="184" text-anchor="middle" font-family="'Archivo Black', sans-serif" font-size="36" fill="#ffd34d" stroke="#7a3b00" stroke-width="1.5" paint-order="stroke">SHOWDOWN</text>
    <text id="sdRound" x="720" y="222" text-anchor="middle" font-family="Fredoka, sans-serif" font-size="22" fill="#fff">Round 1</text>
    ${bulbs(anim)}
    <path d="M620 258 V304 M820 258 V304" stroke="#120a24" stroke-width="10"/>
    ${pod(300, '#2f7de1', '#1b4f9a', 'YOU', 'sdA', 'a', mine, anim)}${pod(1140, '#e5383b', '#9b1c1f', String(op.name).slice(0, 16), 'sdB', 'b', theirs, anim)}
    <rect y="384" width="1440" height="10" fill="#120a24"/>${Array.from({length: 36}, (_, k) => `<circle cx="${20 + k * 40}" cy="389" r="2.5" fill="#ffd34d" opacity=".7"/>`).join('')}
    <path d="M0 0 H1440 V40 H0Z" fill="url(#sdgCurt)"/>${Array.from({length: 18}, (_, k) => `<path d="M${k * 80} 38 q40 46 80 0" fill="#b3362f" stroke="#7a1416" stroke-width="2"/>`).join('')}
    <path d="M0 40 H1440" stroke="#ffd34d" stroke-width="5"/>${Array.from({length: 18}, (_, k) => `<path d="M${k * 80 + 4} 42 q36 40 72 0" stroke="#ffd34d" stroke-width="3" fill="none" opacity=".8"/>`).join('')}
    <path d="M0 0 H120 Q86 140 104 260 Q120 340 70 420 H0Z" fill="url(#sdgCurt)" stroke="#7a1416" stroke-width="2"/><path d="M40 0 Q30 200 34 420 M80 0 Q64 160 62 300" stroke="#7a1416" stroke-width="4" fill="none" opacity=".6"/>
    <path d="M1440 0 H1320 Q1354 140 1336 260 Q1320 340 1370 420 H1440Z" fill="url(#sdgCurt)" stroke="#7a1416" stroke-width="2"/><path d="M1400 0 Q1410 200 1406 420 M1360 0 Q1376 160 1378 300" stroke="#7a1416" stroke-width="4" fill="none" opacity=".6"/>
    ${crowd(anim)}</svg>`;
  };
  // the winner of a round lights up: their spotlight brightens and they and the crowd cheer
  function cheer(mine){
    const side = mine ? 'A' : 'B';
    ['#sdC' + side, '#sdL' + side.toLowerCase(), '#sdP' + side, '#sdCrowd'].forEach(q => { const el = S.querySelector(q); if (!el) return; el.classList.remove('cheer'); void el.getBoundingClientRect(); el.classList.add('cheer'); });
  }
  function start(r, st){
    R = r; S = st; r.op = gmBots(1)[0]; r.me = 0; r.them = 0; r.round = 0; r.n = r.len;
    gbFrame(st, scene(null, r.op), '← Leave the stage', '', gmVs(r.op, ['<b>0</b> rounds', '<b>0</b> rounds']));
    round();
  }
  function round(){
    const r = R; if (r.done) return;
    r.round++; r.buzz = null; gbAsk(r, S);
    S.querySelector('#sdRound').textContent = `Round ${r.round} · first to ${r.n}`;
    ['sdA', 'sdB'].forEach(id => S.querySelector('#' + id).setAttribute('fill', '#5a2f2f'));
    S.querySelectorAll('.sd-stage .cheer').forEach(el => el.classList.remove('cheer'));
    // when (and whether) they buzz in
    const ok = Math.random() < r.op.acc, t = gmBotDelay(r.op) * .8;
    gmLater(() => { if (R !== r || r.done || r.locked) return;
      S.querySelector('#sdB').setAttribute('fill', ok ? '#7dff7a' : '#ff5a5a');
      if (ok){ r.locked = true; S.querySelectorAll('[data-gans]').forEach(b => b.disabled = true); point(false, `<b class="rc-bad">${esc(r.op.name)} buzzed in first with the right answer.</b> It was <b>${qInline(r.q.ch[r.q.ok])}</b>.`); }
      else gbFeed(S, `${esc(r.op.name)} buzzed in and got it wrong! Your chance.`);
      r.opDone = !ok; }, t);
    r.opDone = false; r.opOk = ok; r.opAt = t;
    meter(); gbFeed(S, 'Same question for both of you. Faster right answer takes the round.');
  }
  function meter(){ const r = R; gbMeter(S, `<span>You ${r.me}</span><span class="rc-bars">${Array.from({length: r.n}, (_, k) => `<i class="${k < r.me ? 'on' : ''}"></i>`).join('')}</span><span>${esc(r.op.name)} ${r.them}</span>`);
    S.querySelector('#sdAS text').textContent = r.me; S.querySelector('#sdBS text').textContent = r.them;
    gmVsSet(0, `<b>${r.me}</b> of ${r.n}`); gmVsSet(1, `<b>${r.them}</b> of ${r.n}`); }
  function answer(i){
    const r = R; if (r.locked || r.done) return;
    const ok = gbMark(r, S, i);
    S.querySelector('#sdA').setAttribute('fill', ok ? '#7dff7a' : '#ff5a5a');
    if (ok){ point(true, gmFeedHtml(r.q, i)); return; }
    // you missed: they take it if they get there with the right answer
    if (r.opOk && !r.opDone) point(false, gmFeedHtml(r.q, i) + ` ${esc(r.op.name)} takes the round.`);
    else { gbFeed(S, gmFeedHtml(r.q, i) + ' Nobody scores.'); gbNext(S, 'Next round →'); }
  }
  function point(mine, h){
    const r = R; if (mine) r.me++; else r.them++; meter(); gbFeed(S, h); cheer(mine);
    if (r.me >= r.n || r.them >= r.n){ gmLater(finish, 1200); return; }
    gbNext(S, 'Next round →');
  }
  function finish(){
    const r = R; r.done = true; const won = r.me > r.them;
    gmRec('showdown', x => { if (won) x.wins = (x.wins || 0) + 1; });
    gbResult(S, r, {medal: won ? '★' : '2', cls: won ? 'p1' : 'p2', title: won ? 'You win the showdown!' : `${esc(r.op.name)} wins the showdown.`, sub: `${r.me} – ${r.them} · ${r.log.filter(l => l.ok).length} right out of ${r.log.length}`, again: 'Rematch'});
  }
  return {start, answer, next: round};
})();

/* =========================================================================================
   Monster battle: an arena. They send out a monster; you pick yours (Fire beats Leaf beats Water beats Fire; Rock is
   tough). Each right answer gives energy and a move: Strike, Guard, Heal or your monster's own special (3 energy:
   a burn, a tidal wave, a vine wrap or a rockslide). Every 4 right answers your monster levels up and learns a move
   you choose. They play at your pace. First to knock the other out wins.
   ========================================================================================= */
// the four monsters, drawn facing right at about 140 x 140 around (0, 0); feet sit near y = 44
const GB_MON = [
  // Emberclaw: a little fire lizard with horns and a flame on its tail
  (c => `<g><ellipse cx="0" cy="48" rx="66" ry="12" fill="rgba(0,0,0,.22)"/>
    <path d="M-34 24 Q-78 30 -86 -4 Q-88 -22 -76 -30" stroke="#2b1a10" stroke-width="20" fill="none" stroke-linecap="round"/><path d="M-34 24 Q-78 30 -86 -4 Q-88 -22 -76 -30" stroke="#e8642a" stroke-width="13" fill="none" stroke-linecap="round"/>
    <path d="M-76 -30 Q-96 -54 -78 -78 Q-74 -60 -62 -62 Q-60 -82 -46 -92 Q-48 -62 -58 -40Z" fill="#ffb02e" stroke="#2b1a10" stroke-width="4" stroke-linejoin="round"/><path d="M-72 -38 Q-80 -56 -70 -66 Q-66 -54 -60 -50Z" fill="#fff1a8"/>
    <path d="M-26 30 Q-30 50 -14 50 H2 Q4 40 -4 30Z M14 30 Q10 50 26 50 H42 Q44 40 36 30Z" fill="#e8642a" stroke="#2b1a10" stroke-width="4" stroke-linejoin="round"/><path d="M-14 50 v-6 M-6 50 v-6 M26 50 v-6 M34 50 v-6" stroke="#2b1a10" stroke-width="3"/>
    <path d="M-44 34 Q-60 -20 -26 -46 Q6 -66 38 -44 Q64 -20 52 20 Q44 40 0 40 Q-34 42 -44 34Z" fill="#ff7a45" stroke="#2b1a10" stroke-width="5" stroke-linejoin="round"/>
    <path d="M-20 36 Q-30 4 -6 -6 Q22 -10 30 16 Q30 34 6 38Z" fill="#ffd9a0"/><path d="M-14 10 H18 M-16 22 H22" stroke="#e8a060" stroke-width="3" stroke-linecap="round"/>
    <path d="M-30 -36 Q-20 -58 6 -60" stroke="#fff" stroke-width="5" fill="none" opacity=".35" stroke-linecap="round"/>
    <path d="M-16 -54 L-22 -84 L-2 -60Z M18 -56 L28 -86 L34 -54Z" fill="#ffd34d" stroke="#2b1a10" stroke-width="4" stroke-linejoin="round"/>
    <path d="M44 -2 Q62 4 58 16 Q52 22 40 14" fill="#ff7a45" stroke="#2b1a10" stroke-width="4" stroke-linejoin="round"/><path d="M50 12 l4 6 l3 -6" fill="#fff" stroke="#2b1a10" stroke-width="2"/>
    <circle cx="-4" cy="-24" r="11" fill="#fff" stroke="#2b1a10" stroke-width="3"/><circle cx="26" cy="-24" r="11" fill="#fff" stroke="#2b1a10" stroke-width="3"/><circle cx="-1" cy="-23" r="5.5" fill="#2b1a10"/><circle cx="29" cy="-23" r="5.5" fill="#2b1a10"/><circle cx="1" cy="-26" r="2" fill="#fff"/><circle cx="31" cy="-26" r="2" fill="#fff"/>
    <path d="M-16 -40 l14 6 M38 -40 l-14 6" stroke="#2b1a10" stroke-width="4" stroke-linecap="round"/>
    <path d="M2 -9 Q14 1 28 -9" stroke="#2b1a10" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M8 -6 l3 6 l3 -5" fill="#fff" stroke="#2b1a10" stroke-width="1.6"/></g>`),
  // Splashlet: a round water blob with a curl of wave on top
  (c => `<g><ellipse cx="0" cy="48" rx="64" ry="12" fill="rgba(0,0,0,.22)"/>
    <path d="M-56 40 Q-66 -26 -14 -50 Q-4 -76 22 -78 Q8 -64 14 -54 Q60 -40 58 10 Q58 44 0 46 Q-50 46 -56 40Z" fill="#3b9be8" stroke="#12264f" stroke-width="5" stroke-linejoin="round"/>
    <path d="M-40 36 Q-46 -2 -14 -18 Q20 -26 40 0 Q48 30 10 38Z" fill="#8ccaff" opacity=".55"/>
    <path d="M-34 -30 Q-22 -46 -6 -44" stroke="#fff" stroke-width="6" fill="none" opacity=".55" stroke-linecap="round"/><circle cx="-40" cy="-14" r="4" fill="#fff" opacity=".6"/>
    <path d="M22 -78 Q40 -70 34 -56 Q28 -64 18 -62" fill="#8ccaff" stroke="#12264f" stroke-width="4" stroke-linejoin="round"/>
    <path d="M-48 30 Q-58 40 -46 46 M44 30 Q56 40 44 46" stroke="#12264f" stroke-width="4" fill="none" stroke-linecap="round"/>
    <ellipse cx="-14" cy="-12" rx="12" ry="14" fill="#fff" stroke="#12264f" stroke-width="3"/><ellipse cx="20" cy="-12" rx="12" ry="14" fill="#fff" stroke="#12264f" stroke-width="3"/><circle cx="-10" cy="-10" r="6.5" fill="#12264f"/><circle cx="24" cy="-10" r="6.5" fill="#12264f"/><circle cx="-8" cy="-14" r="2.5" fill="#fff"/><circle cx="26" cy="-14" r="2.5" fill="#fff"/>
    <ellipse cx="-30" cy="8" rx="8" ry="4.5" fill="#ff8fb1" opacity=".6"/><ellipse cx="38" cy="8" rx="8" ry="4.5" fill="#ff8fb1" opacity=".6"/>
    <path d="M-2 10 Q6 20 14 10 Q6 14 -2 10Z" fill="#12264f" stroke="#12264f" stroke-width="3" stroke-linejoin="round"/>
    <g fill="#bfe3ff" stroke="#12264f" stroke-width="2"><circle cx="64" cy="-34" r="6"/><circle cx="74" cy="-52" r="4"/><circle cx="-66" cy="-40" r="5"/></g></g>`),
  // Leafhop: a green bunny with leaf ears and a sprout
  (c => `<g><ellipse cx="0" cy="48" rx="58" ry="12" fill="rgba(0,0,0,.22)"/>
    <path d="M-22 -36 Q-46 -96 -20 -104 Q-6 -80 -8 -38Z" fill="#6fbf4f" stroke="#123d1f" stroke-width="4" stroke-linejoin="round"/><path d="M-18 -44 Q-26 -80 -18 -96" stroke="#2f7d3a" stroke-width="3" fill="none"/>
    <path d="M18 -36 Q40 -100 16 -104 Q4 -80 6 -38Z" fill="#6fbf4f" stroke="#123d1f" stroke-width="4" stroke-linejoin="round"/><path d="M14 -44 Q22 -80 16 -96" stroke="#2f7d3a" stroke-width="3" fill="none"/>
    <circle cx="-44" cy="26" r="12" fill="#f4fbe8" stroke="#123d1f" stroke-width="4"/>
    <path d="M-30 32 Q-36 50 -18 50 H-4 Q-2 40 -10 32Z M10 32 Q6 50 24 50 H38 Q40 40 32 32Z" fill="#8fd36a" stroke="#123d1f" stroke-width="4" stroke-linejoin="round"/>
    <ellipse cx="0" cy="2" rx="46" ry="42" fill="#8fd36a" stroke="#123d1f" stroke-width="5"/>
    <ellipse cx="2" cy="16" rx="26" ry="22" fill="#dff3c8"/>
    <path d="M-30 -24 Q-18 -40 0 -40" stroke="#fff" stroke-width="5" fill="none" opacity=".45" stroke-linecap="round"/>
    <path d="M0 -40 Q-2 -54 -12 -60 Q4 -62 6 -50 Q12 -62 24 -60 Q12 -52 4 -40Z" fill="#3f9a3a" stroke="#123d1f" stroke-width="3" stroke-linejoin="round"/>
    <ellipse cx="-14" cy="-6" rx="7" ry="9" fill="#123d1f"/><ellipse cx="16" cy="-6" rx="7" ry="9" fill="#123d1f"/><circle cx="-12" cy="-9" r="2.6" fill="#fff"/><circle cx="18" cy="-9" r="2.6" fill="#fff"/>
    <ellipse cx="-28" cy="6" rx="7" ry="4" fill="#ff8fb1" opacity=".6"/><ellipse cx="30" cy="6" rx="7" ry="4" fill="#ff8fb1" opacity=".6"/>
    <path d="M-3 6 L1 10 L5 6Z" fill="#ff8fb1" stroke="#123d1f" stroke-width="2" stroke-linejoin="round"/><path d="M1 10 Q-4 16 -8 13 M1 10 Q6 16 10 13" stroke="#123d1f" stroke-width="2.6" fill="none" stroke-linecap="round"/></g>`),
  // Pebblor: a stocky rock golem with glowing eyes and moss
  (c => `<g><ellipse cx="0" cy="48" rx="70" ry="12" fill="rgba(0,0,0,.24)"/>
    <path d="M-66 -8 L-80 18 L-70 40 L-48 38 L-46 6Z" fill="#9a8c7e" stroke="#3a3530" stroke-width="4" stroke-linejoin="round"/><path d="M60 -10 L80 14 L72 38 L50 36 L48 4Z" fill="#9a8c7e" stroke="#3a3530" stroke-width="4" stroke-linejoin="round"/>
    <path d="M-30 34 L-34 50 H-8 L-10 34Z M12 34 L10 50 H36 L32 34Z" fill="#8a7d70" stroke="#3a3530" stroke-width="4" stroke-linejoin="round"/>
    <path d="M-50 36 L-58 -6 L-34 -48 L16 -58 L52 -26 L54 36Z" fill="#b8a99a" stroke="#3a3530" stroke-width="5" stroke-linejoin="round"/>
    <path d="M-34 -48 L-14 -24 L16 -58 M52 -26 L20 -6 M-58 -6 L-30 0 M-14 -24 L20 -6 L18 34 M-30 0 L-26 34" stroke="#3a3530" stroke-width="3" fill="none" opacity=".55"/>
    <path d="M-40 -40 L-24 -50 L-14 -40 Q-30 -32 -40 -40Z M18 -56 L34 -50 L26 -44Z" fill="#7dbf5a" stroke="#3a3530" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M-44 -2 L-30 -28" stroke="#fff" stroke-width="4" opacity=".3" stroke-linecap="round"/>
    <rect x="-28" y="-14" width="18" height="12" rx="2" fill="#ffd34d" stroke="#3a3530" stroke-width="3"/><rect x="8" y="-14" width="18" height="12" rx="2" fill="#ffd34d" stroke="#3a3530" stroke-width="3"/><rect x="-24" y="-12" width="6" height="5" fill="#fff6c0"/><rect x="12" y="-12" width="6" height="5" fill="#fff6c0"/>
    <path d="M-30 -20 L-8 -16 M28 -20 L6 -16" stroke="#3a3530" stroke-width="5" stroke-linecap="round"/>
    <path d="M-14 14 H16 L12 20 H-10Z" fill="#3a3530"/><path d="M-8 14 v4 M8 14 v4" stroke="#e9e0d4" stroke-width="3"/></g>`)];
const GB_MONC = ['#ff7a45', '#3b9be8', '#8fd36a', '#b8a99a'], GB_MONN = ['Emberclaw', 'Splashlet', 'Leafhop', 'Pebblor'];
GB['monster-battle'] = (() => {
  let R, S;
  // types: fire beats leaf, leaf beats water, water beats fire; rock is tough (more health) and neutral
  const TYPE = ['fire', 'water', 'leaf', 'rock'], TNAME = {fire: 'Fire', water: 'Water', leaf: 'Leaf', rock: 'Rock'};
  const BEATS = {fire: 'leaf', leaf: 'water', water: 'fire'};
  const mult = (a, d) => BEATS[TYPE[a]] === TYPE[d] ? 1.5 : BEATS[TYPE[d]] === TYPE[a] ? .67 : 1;
  const maxHp = k => TYPE[k] === 'rock' ? 120 : 100;
  // each monster's own special move (costs 3 energy)
  const SPECIAL = [
    {name: 'Flame burst', tip: 'Big fire hit, and burns them for 3 turns', lo: 20, hi: 26, fx: 'burn'},
    {name: 'Tidal wave', tip: 'The biggest hit there is', lo: 28, hi: 34},
    {name: 'Vine wrap', tip: 'Hits, and ties them up so their next move fails', lo: 15, hi: 19, fx: 'wrap'},
    {name: 'Rockslide', tip: 'Big hit, and you guard against the next one', lo: 20, hi: 24, fx: 'guard'}];
  // moves you can learn when your monster levels up
  const LEARN = {
    drain: {name: 'Drain bite', tip: 'Hit for 10 to 14 and heal half of it', cost: 0},
    power: {name: 'Power up', tip: 'Your next attack does double damage', cost: 0},
    shell: {name: 'Shell up', tip: 'Block the whole next hit', cost: 1},
    double: {name: 'Double hit', tip: 'Two quick hits of 7 to 10', cost: 1},
    focus: {name: 'Focus', tip: 'Gain 2 energy', cost: 0}};
  const BASE = {
    strike: {name: 'Strike', tip: 'Hit for 12 to 16', cost: 0},
    guard: {name: 'Guard', tip: 'Take half damage from the next hit, and gain 1 extra energy', cost: 0},
    heal: {name: 'Heal', tip: 'Get 22 health back', cost: 2}};
  const LV_EVERY = 4, E_MAX = 4;
  const side = (r, k) => r.side[k], nm = (r, k) => k ? `${esc(r.op.name)}’s ${GB_MONN[r.mon[1]]}` : `Your ${GB_MONN[r.mon[0]]}`;
  function start(r, st){
    R = r; S = st; r.op = gmBots(1)[0]; r.stage = 'pick'; r.turnOk = false;
    const b = gbRand(0, 3); let a = (b + 1 + gbRand(0, 2)) % 4; r.mon = [a, b];
    const anim = gbMot(), bob = (d, b) => anim ? `<animateTransform attributeName="transform" type="translate" values="0 0;0 -5;0 0" dur="${d}s" begin="-${b}s" repeatCount="indefinite"/>` : '';
    const pad = (x, y, rx, ry) => `<g transform="translate(${x} ${y})"><ellipse cy="10" rx="${rx + 10}" ry="${ry + 8}" fill="#6b5a48"/><ellipse cy="4" rx="${rx + 10}" ry="${ry + 6}" fill="#a8957c" stroke="#5a4a38" stroke-width="4"/>${Array.from({length: 14}, (_, k) => { const t = k / 14 * Math.PI * 2; return `<path d="M${((rx + 4) * Math.cos(t)).toFixed(0)} ${(4 + (ry + 2) * Math.sin(t)).toFixed(0)} l${(8 * Math.cos(t)).toFixed(0)} ${(5 * Math.sin(t)).toFixed(0)}" stroke="#5a4a38" stroke-width="3"/>`; }).join('')}<ellipse rx="${rx}" ry="${ry}" fill="#7cc35a" stroke="#4f9a3a" stroke-width="4"/><ellipse cx="${-rx * .3}" cy="${-ry * .25}" rx="${rx * .45}" ry="${ry * .35}" fill="#93d870" opacity=".7"/><path d="M${-rx * .5} ${ry * .3} q4 -10 8 0 M${rx * .4} ${-ry * .2} q4 -10 8 0 M${rx * .1} ${ry * .5} q4 -10 8 0" stroke="#4f9a3a" stroke-width="3" fill="none"/></g>`;
    gbFrame(st, `<svg class="rc-scene" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="mbSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6cc3ff"/><stop offset="1" stop-color="#e3f6ff"/></linearGradient><linearGradient id="mbFld" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a6de7a"/><stop offset="1" stop-color="#6fbf4f"/></linearGradient></defs>
      <rect width="1440" height="420" fill="url(#mbSky)"/><circle cx="1260" cy="60" r="40" fill="#fff6c0"/><circle cx="1260" cy="60" r="62" fill="#fff6c0" opacity=".3"/>
      <g fill="#fff" opacity=".92"><g><ellipse cx="220" cy="60" rx="70" ry="20"/><ellipse cx="260" cy="46" rx="44" ry="24"/><ellipse cx="180" cy="50" rx="34" ry="18"/></g><g><ellipse cx="760" cy="40" rx="60" ry="16"/><ellipse cx="796" cy="30" rx="36" ry="18"/></g></g>
      <path d="M0 170 L120 96 L210 140 L330 70 L470 150 L600 100 L720 160 L860 84 L990 150 L1130 90 L1270 150 L1440 110 V220 H0Z" fill="#9fb9d8"/><path d="M330 70 L300 88 L318 92 L344 82Z M860 84 L838 100 L860 98 L880 96Z M1130 90 L1108 106 L1132 104Z" fill="#fff" opacity=".85"/>
      <path d="M0 190 Q200 150 420 186 T860 176 T1440 180 V240 H0Z" fill="#7fae6a"/>
      <g fill="#4f8f45">${Array.from({length: 24}, (_, k) => `<path d="M${k * 62 + 10} ${196 + (k % 3) * 4} l18 -46 l18 46Z"/>`).join('')}</g><g fill="#3f7d38">${Array.from({length: 24}, (_, k) => `<rect x="${k * 62 + 25}" y="${196 + (k % 3) * 4}" width="6" height="10"/>`).join('')}</g>
      <path d="M0 200 Q360 170 720 196 T1440 190 V420 H0Z" fill="url(#mbFld)"/>
      <path d="M0 260 Q720 230 1440 262" stroke="#fff" stroke-width="5" fill="none" opacity=".5"/><ellipse cx="720" cy="300" rx="120" ry="26" fill="none" stroke="#fff" stroke-width="5" opacity=".5"/>
      <g fill="#5aa03c">${Array.from({length: 30}, (_, k) => `<path d="M${(k * 173) % 1440} ${226 + (k * 61) % 190} q3 -10 6 0 q3 -12 6 0"/>`).join('')}</g>
      ${pad(1000, 252, 180, 38)}${pad(400, 362, 220, 46)}
      <g transform="translate(1000 202) scale(1.02)"><g>${bob(2.4, 0)}<g id="mbB"><g class="gb-mon">${GB_MON[b](GB_MONC[b])}</g></g></g></g><g transform="translate(400 300) scale(1.4) scale(-1 1)"><g>${bob(2.8, 1)}<g id="mbA"><g class="gb-mon">${GB_MON[a](GB_MONC[a])}</g></g></g></g><g id="mbFx"></g></svg>
      <div class="gb-mb-box them"><b id="mbNmB"></b><span id="mbHpB"></span><em class="mb-say" id="mbSayB"></em></div><div class="gb-mb-box you"><b id="mbNmA"></b><span id="mbHpA"></span><em class="mb-say" id="mbSayA"></em></div>`, '← Run away', '', gmVs(r.op));
    r.side = [0, 1].map(k => ({hp: maxHp(r.mon[k]), max: maxHp(r.mon[k]), en: 0, lv: 1, xp: 0, moves: [], guard: 0, shell: 0, power: 0, burn: 0, wrap: 0, heals: 0}));
    draw(); pickScreen();
  }
  // before the fight: they show their monster, you pick yours (type matters)
  function pickScreen(){
    const r = R, b = r.mon[1];
    S.querySelector('#gbTag').textContent = 'Choose your monster';
    S.querySelector('#gbQt').innerHTML = `${esc(r.op.name)} sends out <b>${GB_MONN[b]}</b> (${TNAME[TYPE[b]]}). Pick yours.`;
    gbPick(S, [0, 1, 2, 3].filter(k => k !== b).map(k => { const m = mult(k, b), w = mult(b, k);
      const note = m > 1 ? 'strong against it' : m < 1 ? 'weak against it' : TYPE[k] === 'rock' ? 'tough: 120 health' : 'even match';
      return `<button class="rc-a gb-pick" data-gb="m${k}"><span class="rc-k" style="background:${GB_MONC[k]}">${TNAME[TYPE[k]][0]}</span><span>${GB_MONN[k]} <small>${TNAME[TYPE[k]]} · ${note}${w > 1 && m <= 1 ? ', takes extra damage' : ''}</small></span></button>`; }).join(''));
    gbFeed(S, `Fire beats Leaf, Leaf beats Water, Water beats Fire. Rock is tough but has no strengths. Each monster has its own special move.`);
    gbMeter(S, '');
  }
  function choose(k){
    const r = R; if (r.stage !== 'pick') return; r.mon[0] = k; r.side[0] = {...r.side[0], hp: maxHp(k), max: maxHp(k)};
    S.querySelector('#mbA').innerHTML = `<g class="gb-mon">${GB_MON[k](GB_MONC[k])}</g>`;
    r.stage = 'q'; draw(); gbTimer(r, S, 0); ask();
    gbFeed(S, `Go, ${GB_MONN[k]}! Answer right to make a move, then ${esc(r.op.name)} takes a turn. ${mult(k, r.mon[1]) > 1 ? 'Your hits do extra damage to theirs.' : ''}`);
  }
  const movesOf = (r, k) => ['strike', 'guard', 'heal', ...r.side[k].moves, 'special'];
  const moveInfo = (r, k, id) => id === 'special' ? {name: SPECIAL[r.mon[k]].name, tip: SPECIAL[r.mon[k]].tip, cost: 3} : BASE[id] || LEARN[id];
  function draw(){
    const r = R;
    [0, 1].forEach(k => { const s = r.side[k], id = k ? 'B' : 'A';
      const tags = [s.guard ? 'guarding' : '', s.shell ? 'shelled' : '', s.power ? 'powered up' : '', s.burn ? `burning ${s.burn}` : '', s.wrap ? 'tied up' : ''].filter(Boolean);
      S.querySelector('#mbNm' + id).innerHTML = `${k ? esc(r.op.name) + '’s ' : 'Your '}${GB_MONN[r.mon[k]]} <small>Lv ${s.lv} · ${TNAME[TYPE[r.mon[k]]]}</small>`;
      S.querySelector('#mbHp' + id).innerHTML = `${gbBar(s.hp, s.max, s.hp > s.max * .3 ? '#3fae5c' : '#e5383b')}<small>${Math.max(0, s.hp)} / ${s.max} · ⚡${s.en}${tags.length ? ' · ' + tags.join(', ') : ''}</small>`;
      gmVsSet(k, `<b>${Math.max(0, s.hp)}</b> HP`); });
    const s = r.side[0];
    if (r.stage !== 'pick') gbMeter(S, `<span class="rc-bars">${Array.from({length: E_MAX}, (_, k) => `<i class="${k < s.en ? 'on' : ''}"></i>`).join('')}</span><span>Energy ${s.en} of ${E_MAX} · ${LV_EVERY - s.xp % LV_EVERY} right to level ${s.lv + 1}</span>`);
  }
  function ask(){ const r = R; if (r.done) return; r.stage = 'q'; gbAsk(r, S); draw(); }
  function answer(i){
    const r = R; if (r.locked || r.done || r.stage !== 'q') return;
    const ok = gbMark(r, S, i), s = r.side[0];
    if (!ok){ gbFeed(S, gmFeedHtml(r.q, i) + ` ${GB_MONN[r.mon[0]]} waits for your call. No move this turn.`); say(0, 'No move this turn.'); r.opDue = true; gmLater(opTurn, 1200); gbNext(S); return; }
    s.en = Math.min(E_MAX, s.en + 1); s.xp++;
    if (s.xp % LV_EVERY === 0){ levelUp(0, i); return; }
    moveMenu(gmFeedHtml(r.q, i));
  }
  // your level-up: more health, and choose one of two new moves
  function levelUp(k, i){
    const r = R, s = r.side[k]; s.lv++; s.max += 10; s.hp = Math.min(s.max, s.hp + 10);
    const opts = gmShuffle(Object.keys(LEARN).filter(m => !s.moves.includes(m))).slice(0, 2);
    if (k){ if (opts.length && s.moves.length < 3) s.moves.push(opts[0]); draw(); return; }
    draw(); gmEvent(S, {icon: 'flag', kicker: 'Level up', title: `${GB_MONN[r.mon[0]]} reached level ${s.lv}!`, tone: 'gold', text: `+10 max health${opts.length && s.moves.length < 3 ? ', and a new move to learn' : ''}.`, ms: 1400});
    if (!opts.length || s.moves.length >= 3){ moveMenu(gmFeedHtml(r.q, i)); return; }
    r.stage = 'learn';
    S.querySelector('#gbTag').textContent = 'Level up'; S.querySelector('#gbQt').innerHTML = `${GB_MONN[r.mon[0]]} can learn a new move. Pick one.`;
    gbPick(S, opts.map(m => `<button class="rc-a gb-pick" data-gb="l${m}"><span class="rc-k">+</span><span>${LEARN[m].name} <small>${LEARN[m].tip}${LEARN[m].cost ? ` · ${LEARN[m].cost}⚡` : ''}</small></span></button>`).join(''));
    gbFeed(S, gmFeedHtml(r.q, i) + ' Then you make your move.');
  }
  function moveMenu(h){
    const r = R, s = r.side[0]; r.stage = 'move';
    S.querySelector('#gbTag').textContent = 'Your move'; S.querySelector('#gbQt').innerHTML = `What should ${GB_MONN[r.mon[0]]} do?`;
    gbPick(S, movesOf(r, 0).map(id => { const m = moveInfo(r, 0, id), off = m.cost > s.en || (id === 'heal' && s.hp >= s.max);
      return `<button class="rc-a gb-pick${id === 'special' ? ' mb-sp' : ''}" data-gb="v${id}"${off ? ' disabled' : ''}><span class="rc-k">${m.cost ? m.cost + '⚡' : '0⚡'}</span><span>${m.name} <small>${m.tip}</small></span></button>`; }).join(''));
    if (h) gbFeed(S, h);
  }
  // deal damage from side k to the other side, with type, power, guard and shell
  function dmg(k, base, opt){
    const r = R, a = r.side[k], d = r.side[1 - k];
    let n = Math.round(base * mult(r.mon[k], r.mon[1 - k]));
    if (a.power && !(opt && opt.keepPower)){ n *= 2; a.power = 0; }
    let note = '';
    if (d.shell){ d.shell = 0; note = ' Blocked by Shell up!'; n = 0; }
    else if (d.guard){ d.guard = 0; n = Math.round(n / 2); note = ' Guard took half.'; }
    if (n) hit(1 - k, n, opt && opt.big);
    return {n, note, eff: mult(r.mon[k], r.mon[1 - k])};
  }
  const effTxt = e => e > 1 ? ' It’s super effective!' : e < 1 ? ' It’s not very effective.' : '';
  // side k uses move id; returns the line to show
  function use(k, id){
    const r = R, s = r.side[k], o = r.side[1 - k], who = nm(r, k), m = moveInfo(r, k, id);
    s.en -= m.cost || 0;
    if (id === 'strike'){ const x = dmg(k, gbRand(12, 16)); return `${who} strikes for ${x.n}.${effTxt(x.eff)}${x.note}`; }
    if (id === 'guard'){ s.guard = 1; s.en = Math.min(E_MAX, s.en + 1); return `${who} guards, and gains 1 energy.`; }
    if (id === 'heal'){ const h = Math.min(22, s.max - s.hp); s.hp += h; s.heals++; return `${who} heals ${h}.`; }
    if (id === 'drain'){ const x = dmg(k, gbRand(10, 14)), h = Math.min(Math.round(x.n / 2), s.max - s.hp); s.hp += h; return `${who} bites for ${x.n}${h ? ` and heals ${h}` : ''}.${effTxt(x.eff)}${x.note}`; }
    if (id === 'power'){ s.power = 1; return `${who} powers up. Its next attack does double!`; }
    if (id === 'shell'){ s.shell = 1; return `${who} shells up and will block the next hit.`; }
    if (id === 'focus'){ s.en = Math.min(E_MAX, s.en + 2); return `${who} focuses and gains 2 energy.`; }
    if (id === 'double'){ const x1 = dmg(k, gbRand(7, 10), {keepPower: true}), x2 = R.side[1 - k].hp > 0 ? dmg(k, gbRand(7, 10)) : {n: 0, note: ''}; return `${who} hits twice for ${x1.n + x2.n}.${effTxt(x1.eff)}${x1.note}${x2.note}`; }
    if (id === 'special'){ const sp = SPECIAL[r.mon[k]], x = dmg(k, gbRand(sp.lo, sp.hi), {big: true});
      let fx = '';
      if (sp.fx === 'burn' && o.hp > 0){ o.burn = 3; fx = ' They’re burning!'; }
      if (sp.fx === 'wrap' && o.hp > 0){ o.wrap = 1; fx = ' They’re tied up!'; }
      if (sp.fx === 'guard'){ s.guard = 1; fx = ' A rock wall goes up to guard.'; }
      return `<b>${sp.name}!</b> ${who} hits for ${x.n}.${effTxt(x.eff)}${x.note}${fx}`; }
    return '';
  }
  // start of a side's move: burns hurt, and a tied-up monster loses its move
  function upkeep(k){
    const r = R, s = r.side[k]; let h = '';
    if (s.burn){ s.burn--; hit(k, 5); h += `${nm(r, k)} takes 5 from its burn. `; if (s.hp <= 0) return {h, stop: true}; }
    if (s.wrap){ s.wrap = 0; draw(); return {h: h + `${nm(r, k)} is tied up in vines and can’t move!`, stop: true}; }
    return {h, stop: false};
  }
  function act(a){
    const r = R; if (r.done) return;
    if (a[0] === 'm'){ choose(+a.slice(1)); return; }
    if (a[0] === 'l' && r.stage === 'learn'){ const id = a.slice(1); if (!LEARN[id]) return; r.side[0].moves.push(id); moveMenu(`${GB_MONN[r.mon[0]]} learned <b>${LEARN[id].name}</b>!`); return; }
    if (a[0] === 'v' && r.stage === 'move'){
      const id = a.slice(1), m = moveInfo(r, 0, id); if (!m || (m.cost || 0) > r.side[0].en) return;
      r.stage = 'busy'; const u = upkeep(0); let h = u.h;
      if (!u.stop) h += use(0, id);
      draw(); gbFeed(S, h); say(0, h);
      if (!r.done && !r.ending){ r.opDue = true; gmLater(() => { opTurn(); if (!r.done && !r.ending) gmLater(ask, 1400); }, 1300); }
    }
  }
  // the last move each side made, under its health box
  function say(k, h){ const e = S.querySelector(k ? '#mbSayB' : '#mbSayA'); if (!e) return; e.innerHTML = h; e.classList.remove('new'); void e.offsetWidth; e.classList.add('new'); }
  function hit(k, n, big){
    const r = R, el = S.querySelector(k ? '#mbB .gb-mon' : '#mbA .gb-mon'), fx = S.querySelector('#mbFx');
    r.side[k].hp -= n; if (el){ el.classList.remove('hit'); void el.getBoundingClientRect(); el.classList.add('hit'); }
    const [x, y] = k ? [1120, 150] : [400, 220];
    if (fx) fx.innerHTML = `<g class="gb-pop" transform="translate(${x} ${y})"><path d="M0 -40 L12 -12 L42 -10 L18 8 L26 38 L0 20 L-26 38 L-18 8 L-42 -10 L-12 -12Z" fill="${big ? '#ffd34d' : '#fff'}" stroke="#e5383b" stroke-width="4"/><text y="8" text-anchor="middle" font-family="'Archivo Black', sans-serif" font-size="22" fill="#b3362f">-${n}</text></g>`;
    draw();
    if (r.side[k].hp <= 0 && !r.ending){ r.ending = true; gmLater(() => finish(k === 1), 1100); }
  }
  // the other player takes one turn after each of yours: a right answer gives them energy and a move
  function opTurn(){
    const r = R; if (r.done || r.ending || !r.opDue) return; r.opDue = false;
    if (Math.random() >= Math.min(.8, r.op.acc)){ say(1, `${esc(r.op.name)} missed their question. No move.`); return; }
    {
      const s = r.side[1], me = r.side[0]; s.en = Math.min(E_MAX, s.en + 1); s.xp++;
      if (s.xp % LV_EVERY === 0) levelUp(1);
      const u = upkeep(1); let h = u.h; r.lastOp = '';
      if (!u.stop){
        const can = id => (moveInfo(r, 1, id).cost || 0) <= s.en, has = id => s.moves.includes(id) && can(id);
        let id = 'strike';
        if (s.hp < s.max * .35 && can('heal') && s.heals < 3) id = 'heal';
        else if (can('special') && !me.shell) id = 'special';
        else if (has('shell') && s.hp < s.max * .5 && !s.shell) id = 'shell';
        else if (has('power') && !s.power && Math.random() < .5) id = 'power';
        else if (has('focus') && s.en < 2 && Math.random() < .4) id = 'focus';
        else if (has('double') && Math.random() < .5) id = 'double';
        else if (has('drain') && s.hp < s.max * .8) id = 'drain';
        else if (!s.guard && Math.random() < .2) id = 'guard';
        h += use(1, id); r.lastOp = id;
      }
      draw(); if (h) say(1, h);
      if (h && r.lastOp === 'special') gmEvent(S, {icon: 'burst', kicker: `${esc(r.op.name)}’s special`, title: SPECIAL[r.mon[1]].name + '!', tone: 'bad', text: h.replace(/<b>[^<]*<\/b>\s*/, ''), ms: 1500});
    }
  }
  function finish(won){
    const r = R; if (r.done) return; r.done = true;
    gmRec('monster-battle', x => { if (won) x.wins = (x.wins || 0) + 1; x.best = Math.max(x.best || 0, r.side[0].lv); });
    gbResult(S, r, {medal: won ? '★' : '2', cls: won ? 'p1' : 'p2', title: won ? `Your ${GB_MONN[r.mon[0]]} wins!` : `${esc(r.op.name)}’s ${GB_MONN[r.mon[1]]} wins.`, sub: `Your monster reached level ${r.side[0].lv} · ${r.log.filter(l => l.ok).length} right out of ${r.log.length}`, again: 'Battle again'});
  }
  return {start, answer, act, next: () => { if (R.opDue) opTurn(); if (!R.done && !R.ending) ask(); }};
})();

/* =========================================================================================
   Penalty shootout: a stadium at night. Five kicks each, then sudden death. On your kick, answer right to shoot,
   then pick a corner; the keeper guesses. On their kick, answer right to get a dive, then guess their corner.
   ========================================================================================= */
GB['penalty-shootout'] = (() => {
  let R, S;
  const SPOT = {L: [520, 200], M: [720, 190], R: [920, 200]};
  // the crowd in the stands: rows of fans in team colors, some waving flags
  const fans = anim => {
    const cols = ['#2f7de1', '#e5383b', '#ffd34d', '#f1f1f1', '#2f7de1', '#e5383b'], grp = ['', ''];
    for (let row = 0; row < 3; row++) for (let k = 0; k < 64; k++){
      const x = k * 23 + (row % 2) * 11, y = 58 + row * 15, c = cols[(k * 7 + row * 3) % cols.length];
      grp[(k + row) % 2] += `<circle cx="${x}" cy="${y}" r="6" fill="#e0b48a" opacity=".85"/><rect x="${x - 7}" y="${y + 5}" width="14" height="9" rx="3" fill="${c}"/>`;
    }
    const flags = [140, 470, 860, 1210].map((x, k) => `<path d="M${x} 50 V22" stroke="#ddd" stroke-width="2"/><path d="M${x} 22 h22 v13 h-22Z" fill="${k % 2 ? '#e5383b' : '#2f7de1'}"/>`).join('');
    const jump = k => anim ? `<animateTransform attributeName="transform" type="translate" values="0 0;0 -3;0 0" dur="${k ? .8 : 1}s" begin="-${k * .4}s" repeatCount="indefinite"/>` : '';
    return `<g>${grp.map((h, k) => `<g>${jump(k)}${h}</g>`).join('')}${flags}</g>`;
  };
  const tower = x => `<g transform="translate(${x} 0)"><path d="M-4 40 L-8 100 H8 L4 40Z" fill="#3a4766"/><rect x="-46" y="4" width="92" height="38" rx="5" fill="#2a3450" stroke="#1a2238" stroke-width="3"/>${[0, 1].map(r => [0, 1, 2, 3].map(c => `<circle cx="${-33 + c * 22}" cy="${15 + r * 16}" r="7" fill="#fffbe6"/>`).join('')).join('')}<ellipse cx="0" cy="23" rx="80" ry="50" fill="#fff8d6" opacity=".12"/></g>`;
  const scene = () => { const anim = gbMot(); return `<svg class="rc-scene" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id="psSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#050a1c"/><stop offset="1" stop-color="#142650"/></linearGradient>
      <linearGradient id="psBeam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff8d6" stop-opacity=".22"/><stop offset="1" stop-color="#fff8d6" stop-opacity="0"/></linearGradient>
      <radialGradient id="psGlow" cx=".5" cy=".3" r=".7"><stop offset="0" stop-color="#4fbf5a"/><stop offset="1" stop-color="#25752f"/></radialGradient></defs>
    <rect width="1440" height="420" fill="url(#psSky)"/>${Array.from({length: 30}, (_, k) => `<circle cx="${(k * 197) % 1440}" cy="${(k * 31) % 40 + 4}" r="1.4" fill="#fff" opacity=".5"/>`).join('')}
    <path d="M0 46 H1440 V104 H0Z" fill="#1a2747"/>${fans(anim)}
    <rect y="96" width="1440" height="16" fill="#0e1830"/>${Array.from({length: 12}, (_, k) => `<rect x="${k * 120 + 4}" y="98" width="112" height="12" rx="2" fill="${['#2f7de1', '#ffd34d', '#e5383b', '#f1f1f1'][k % 4]}" opacity=".85"/><rect x="${k * 120 + 30}" y="102" width="60" height="4" rx="2" fill="#0e1830" opacity=".55"/>`).join('')}
    <path d="M60 40 L-120 420 H260Z M1380 40 L1180 420 H1560Z" fill="url(#psBeam)"/>${tower(60)}${tower(1380)}
    <rect y="112" width="1440" height="308" fill="url(#psGlow)"/>
    ${Array.from({length: 9}, (_, k) => `<path d="M${-400 + k * 280} 420 L${280 + k * 110} 112 L${335 + k * 110} 112 L${-260 + k * 280} 420Z" fill="#fff" opacity="${k % 2 ? .05 : 0}"/>`).join('')}
    <g stroke="#fff" stroke-width="5" fill="none" opacity=".9"><path d="M330 300 H1110"/><path d="M400 270 L380 300 M1040 270 L1060 300"/><path d="M620 300 Q720 340 820 300"/></g><ellipse cx="720" cy="360" rx="10" ry="4" fill="#fff" opacity=".9"/>
    <path d="M452 270 L470 252 H970 L988 270Z" fill="rgba(0,0,0,.18)"/>
    <path d="M460 108 L490 94 H950 L980 108" fill="rgba(255,255,255,.07)" stroke="rgba(255,255,255,.5)" stroke-width="2"/>
    <g stroke="rgba(255,255,255,.32)" stroke-width="1.6">${Array.from({length: 26}, (_, k) => `<path d="M${470 + k * 20} 112 V266"/>`).join('')}${Array.from({length: 8}, (_, k) => `<path d="M464 ${120 + k * 20} H976"/>`).join('')}${Array.from({length: 23}, (_, k) => `<path d="M${492 + k * 20} 96 L${490 + k * 20} 110"/>`).join('')}</g>
    <path d="M460 270 V106 H980 V270" stroke="#fff" stroke-width="9" fill="none" stroke-linejoin="round"/><path d="M460 270 V106 H980 V270" stroke="#c9d3e6" stroke-width="3" fill="none" transform="translate(3 3)" opacity=".6"/>
    <g id="psK" style="transition:transform .45s" transform="translate(720 0)">
      <ellipse cx="0" cy="270" rx="30" ry="6" fill="#000" opacity=".25"/>
      <path d="M-10 238 L-14 266 M10 238 L14 266" stroke="#1b1d24" stroke-width="13" stroke-linecap="round"/><path d="M-10 238 L-14 266 M10 238 L14 266" stroke="#ffd34d" stroke-width="8" stroke-linecap="round"/><path d="M-22 268 h12 M10 268 h12" stroke="#1b1d24" stroke-width="7" stroke-linecap="round"/>
      <path d="M-20 226 H20 L18 244 H-18Z" fill="#1b1d24"/>
      <path d="M-22 192 L-52 166 M22 192 L52 166" stroke="#1b1d24" stroke-width="14" stroke-linecap="round"/><path d="M-22 192 L-52 166 M22 192 L52 166" stroke="#ff9a2e" stroke-width="9" stroke-linecap="round"/>
      <circle cx="-56" cy="162" r="10" fill="#fff" stroke="#1b1d24" stroke-width="3"/><circle cx="56" cy="162" r="10" fill="#fff" stroke="#1b1d24" stroke-width="3"/>
      <path d="M-22 186 Q-24 180 -14 178 H14 Q24 180 22 186 L20 228 H-20Z" fill="#ff9a2e" stroke="#1b1d24" stroke-width="3" stroke-linejoin="round"/><path d="M-20 200 H20" stroke="#1b1d24" stroke-width="4" opacity=".25"/>
      <text x="0" y="218" text-anchor="middle" font-family="'Archivo Black', sans-serif" font-size="16" fill="#1b1d24">1</text>
      <rect x="-6" y="170" width="12" height="10" fill="#f1c7a0" stroke="#1b1d24" stroke-width="2.5"/>
      <circle cx="0" cy="160" r="15" fill="#f1c7a0" stroke="#1b1d24" stroke-width="3"/><path d="M-15 158 Q-16 142 0 142 Q16 142 15 158 Q8 150 0 152 Q-8 150 -15 158Z" fill="#3a2a1a"/>
      <circle cx="-5" cy="162" r="2" fill="#1b1d24"/><circle cx="5" cy="162" r="2" fill="#1b1d24"/><path d="M-5 168 H5" stroke="#1b1d24" stroke-width="2.4" stroke-linecap="round"/></g>
    <g id="psBall" style="transition:transform .5s cubic-bezier(.2,.8,.3,1)" transform="translate(720 360)"><ellipse cx="2" cy="14" rx="16" ry="4" fill="#000" opacity=".25"/><circle r="17" fill="#fff" stroke="#1b1d24" stroke-width="3"/><path d="M0 -8 l7.6 5.5 -2.9 9 h-9.4 l-2.9 -9z" fill="#1b1d24"/><path d="M0 -8 V-16 M7.6 -2.5 L15 -5 M4.7 6.5 L9 13 M-4.7 6.5 L-9 13 M-7.6 -2.5 L-15 -5" stroke="#1b1d24" stroke-width="2"/><circle cx="-6" cy="-8" r="4" fill="#fff" opacity=".8"/></g>
    <g id="psScore" font-family="Orbitron, monospace" font-weight="800"></g></svg>`; };
  function start(r, st){
    R = r; S = st; r.op = gmBots(1)[0]; r.kicks = []; r.n = 0; r.mine = true; r.stage = 'q';
    gbFrame(st, scene(), '← Leave the stadium', '', gmVs(r.op, ['<b>0</b> goals', '<b>0</b> goals']));
    turn();
  }
  const goals = who => R.kicks.filter(k => k.who === who && k.goal).length, taken = who => R.kicks.filter(k => k.who === who).length;
  function board(){
    const r = R, row = who => Array.from({length: Math.max(5, taken(0), taken(1))}, (_, k) => { const kk = r.kicks.filter(x => x.who === who)[k]; return `<i class="${kk ? (kk.goal ? 'g' : 'x') : ''}"></i>`; }).join('');
    gmVsSet(0, `<b>${goals(0)}</b> goal${goals(0) === 1 ? '' : 's'}`); gmVsSet(1, `<b>${goals(1)}</b> goal${goals(1) === 1 ? '' : 's'}`);
    gbMeter(S, `<span class="ps-sb"><b>You ${goals(0)}</b><span class="ps-dots">${row(0)}</span></span><span class="ps-sb"><b>${esc(r.op.name)} ${goals(1)}</b><span class="ps-dots">${row(1)}</span></span>`);
  }
  function reset(){ S.querySelector('#psBall').setAttribute('transform', 'translate(720 360)'); S.querySelector('#psK').setAttribute('transform', 'translate(720 0)'); }
  function turn(){
    const r = R; if (r.done) return;
    // after five each (or once one side can't catch up), and in sudden death after each pair
    const a = taken(0), b = taken(1), ga = goals(0), gb = goals(1);
    if (a === b && ((a >= 5 && ga !== gb) || (a < 5 && (ga > gb + (5 - b) || gb > ga + (5 - a))))){ finish(ga > gb); return; }
    if (a === b && a < 5 && (ga > gb + 5 - b || gb > ga + 5 - a)){ finish(ga > gb); return; }
    if (a > b && a <= 5 && (ga > gb + 5 - b)){ finish(true); return; }
    if (a > b && a <= 5 && (gb + (5 - b) < ga)){ finish(true); return; }
    if (a > b && a <= 5 && (gb > ga + (5 - a))){ finish(false); return; }
    r.mine = a <= b; r.stage = 'q'; reset(); board(); gbAsk(r, S);
    gbFeed(S, r.mine ? `<b>Your kick${a >= 5 ? ' (sudden death)' : ''}.</b> Answer right to shoot.` : `<b>${esc(r.op.name)} steps up.</b> Answer right to get a dive at their shot.`);
  }
  function answer(i){
    const r = R; if (r.locked || r.done || r.stage !== 'q') return;
    const ok = gbMark(r, S, i);
    // the marked answers stay up for a moment before the kick
    if (!ok){ r.stage = 'go'; gbFeed(S, gmFeedHtml(r.q, i) + (r.mine ? ' Your kick goes wide.' : ' You don’t get a dive.')); gmLater(() => kick(r.mine ? null : 'M', null), 1400); return; }
    r.stage = 'wait'; gbFeed(S, gmFeedHtml(r.q, i));
    gmLater(() => { if (R.done) return; r.stage = 'pick';
    const SHOTS = [['PL', '↖', 'Placed left', 'always on target'], ['PR', '↗', 'Placed right', 'always on target'], ['WL', '⇖', 'Power left', 'can beat a good dive, can fly over'], ['WR', '⇗', 'Power right', 'can beat a good dive, can fly over'], ['CM', '⌒', 'Chip down the middle', 'scores if they dive, easy save if they stay']];
    const DIVES = [['L', '↖', 'Dive left'], ['M', '↑', 'Stay in the middle'], ['R', '↗', 'Dive right']];
    S.querySelector('#gbAns').innerHTML = r.mine ? SHOTS.map(([k, ic, t, tip]) => `<button class="rc-a ps-pick" data-gb="${k}"><span class="rc-k">${ic}</span><span>${t} <small>${tip}</small></span></button>`).join('')
      : DIVES.map(([k, ic, t]) => `<button class="rc-a ps-pick" data-gb="${k}"><span class="rc-k">${ic}</span><span>${t}</span></button>`).join('');
    const th = r.theirShots || {L: 0, M: 0, R: 0}, tn = th.L + th.M + th.R;
    gbFeed(S, gmFeedHtml(r.q, i) + (r.mine ? ' Now pick your shot.' : ` Now guess where they’ll shoot.${tn >= 2 ? ` So far they’ve gone left ${th.L}, middle ${th.M}, right ${th.R}.` : ''}`));
    }, 900);
  }
  function act(k){
    const r = R; if (r.stage !== 'pick') return;
    if (r.mine && !['PL', 'PR', 'WL', 'WR', 'CM'].includes(k)) return; if (!r.mine && !['L', 'M', 'R'].includes(k)) return;
    r.stage = 'go';
    let other = ['L', 'M', 'R'][gbRand(0, 2)];
    // their keeper learns your habits: once you favor a spot, they guess it more often, so mix up your shots
    if (r.mine){ const spot = k[1], sh = r.myShots = r.myShots || {L: 0, M: 0, R: 0}, n = sh.L + sh.M + sh.R, fav = ['L', 'M', 'R'].sort((x, y) => sh[y] - sh[x])[0];
      r.read = n >= 2 && sh[fav] / n > .4 && Math.random() < .45; if (r.read) other = fav; sh[spot]++; r.shot = k[0]; kick(spot, other); }
    else kick(null, k);
  }
  // shot: where the ball goes (null = wide); dive: where the keeper goes (null = no dive)
  function kick(shot, dive){
    const r = R, who = r.mine ? 0 : 1;
    let goal; r.note = '';
    if (r.mine){
      // power: sometimes flies over, but beats a correct dive half the time; chip: in if the keeper dives, saved if they stay
      if (shot && r.shot === 'W' && Math.random() < .2){ r.note = ' It flew over the bar!'; shot = null; }
      goal = !!shot && (shot !== dive || (r.shot === 'W' && Math.random() < .5 && (r.note = ' Too much power for the keeper!')));
      if (shot && r.shot === 'C' && dive === 'M') r.note = ' They stayed in the middle and caught your chip.';
      r.shot = '';
    } else {
      // their shooter has a favorite spot, and sometimes hits it with power
      const onTarget = Math.random() < .55 + r.op.acc * .4;
      if (!r.opFav) r.opFav = ['L', 'M', 'R'][gbRand(0, 2)];
      shot = Math.random() < .45 ? r.opFav : ['L', 'M', 'R'][gbRand(0, 2)];
      const th = r.theirShots = r.theirShots || {L: 0, M: 0, R: 0};
      if (onTarget) th[shot]++; else shot = null;
      dive = dive || null; const power = Math.random() < .3;
      goal = !!shot && (shot !== dive || (power && Math.random() < .5 && (r.note = ' Their power shot was too strong.')));
    }
    if (!r.mine && !shot) dive = dive || 'M';
    if (r.mine && !shot) dive = ['L', 'M', 'R'][gbRand(0, 2)];
    S.querySelector('#gbAns').innerHTML = '';
    const [bx, by] = shot ? SPOT[shot] : [1100, 120];
    S.querySelector('#psBall').setAttribute('transform', `translate(${bx} ${by})`);
    if (dive) S.querySelector('#psK').setAttribute('transform', `translate(${SPOT[dive][0]} 0)`);
    r.kicks.push({who, goal});
    gmLater(() => {
      board();
      const msg = r.mine ? (goal ? `<b class="rc-good">GOAL!</b>${r.note}` : shot ? `<b class="rc-bad">Saved by the keeper.</b>${r.note}${r.read ? ' They read your favorite spot, so mix it up.' : ''}` : `<b class="rc-bad">${r.note ? 'Missed!' : 'Wide!'}</b>${r.note}`) : (goal ? `<b class="rc-bad">${esc(r.op.name)} scores.</b>${r.note}` : shot ? '<b class="rc-good">You saved it!</b>' : `<b class="rc-good">${esc(r.op.name)} misses the target!</b>`);
      gbFeed(S, msg); gbNext(S, 'Next kick →');
    }, 650);
  }
  function finish(won){
    const r = R; if (r.done) return; r.done = true;
    gmRec('penalty-shootout', x => { if (won) x.wins = (x.wins || 0) + 1; });
    gbResult(S, r, {medal: won ? '★' : '2', cls: won ? 'p1' : 'p2', title: won ? 'You win the shootout!' : `${esc(r.op.name)} wins the shootout.`, sub: `${goals(0)} – ${goals(1)} · ${r.log.filter(l => l.ok).length} right out of ${r.log.length}`, again: 'Rematch'});
  }
  return {start, answer, act, next: turn};
})();

/* =========================================================================================
   Sumo push: a ring under paper lanterns. Each round both wrestlers pick a move at once (Charge beats Grip, Grip
   beats Sidestep, Sidestep beats Charge); a right answer lets you pick, a wrong one leaves you flat-footed. Charge and
   Grip cost stamina. The other wrestler has a favorite move. Push them out of the ring.
   ========================================================================================= */
GB['sumo-push'] = (() => {
  let R, S;
  // a wrestler facing right (flip faces left), feet near y = 60
  const wrestler = (c, flip, sk, hr) => { sk = sk || '#f1c7a0'; hr = hr || '#1b1b1f'; const O = '#5a3420'; return `<g transform="${flip ? 'scale(-1 1)' : ''}">
    <ellipse cx="-4" cy="62" rx="52" ry="10" fill="rgba(0,0,0,.28)"/>
    <path d="M-30 32 Q-40 50 -34 58 H-18 Q-14 46 -12 32Z M10 34 Q12 48 16 58 H34 Q36 48 26 32Z" fill="${sk}" stroke="${O}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M-56 -4 Q-62 -52 -14 -56 Q40 -60 46 -8 Q50 30 18 38 Q-6 44 -32 38 Q-56 30 -56 -4Z" fill="${sk}" stroke="${O}" stroke-width="3.5"/>
    <path d="M-40 -30 Q-26 -46 -4 -48" stroke="#fff" stroke-width="6" fill="none" opacity=".35" stroke-linecap="round"/><path d="M-30 8 Q-10 18 14 10" stroke="${O}" stroke-width="2.5" fill="none" opacity=".5"/>
    <path d="M-56 8 Q-6 26 46 6 L46 24 Q-4 44 -54 26Z" fill="${c}" stroke="${O}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M-14 26 L-16 50 M-6 28 L-6 52 M2 28 L4 50 M10 26 L13 48" stroke="${c}" stroke-width="4" stroke-linecap="round"/><path d="M-14 26 L-16 50 M-6 28 L-6 52 M2 28 L4 50 M10 26 L13 48" stroke="#000" stroke-width="4" stroke-linecap="round" opacity=".15"/>
    <path d="M36 -26 Q62 -30 74 -22" stroke="${O}" stroke-width="20" fill="none" stroke-linecap="round"/><path d="M36 -26 Q62 -30 74 -22" stroke="${sk}" stroke-width="15" fill="none" stroke-linecap="round"/><circle cx="76" cy="-22" r="9" fill="${sk}" stroke="${O}" stroke-width="3"/>
    <path d="M30 2 Q56 4 70 -6" stroke="${O}" stroke-width="18" fill="none" stroke-linecap="round"/><path d="M30 2 Q56 4 70 -6" stroke="${sk}" stroke-width="13" fill="none" stroke-linecap="round"/>
    <circle cx="28" cy="-56" r="21" fill="${sk}" stroke="${O}" stroke-width="3"/><circle cx="12" cy="-54" r="5" fill="${sk}" stroke="${O}" stroke-width="2.5"/>
    <path d="M8 -62 Q12 -80 30 -78 Q46 -76 48 -60 Q40 -70 28 -70 Q14 -70 8 -62Z" fill="${hr}"/><ellipse cx="26" cy="-84" rx="12" ry="6" fill="${hr}"/><path d="M20 -80 Q26 -92 34 -86" stroke="${hr}" stroke-width="6" fill="none" stroke-linecap="round"/>
    <path d="M30 -60 l10 3" stroke="${O}" stroke-width="3" stroke-linecap="round"/><circle cx="38" cy="-54" r="3" fill="#1b1b1f"/><path d="M36 -44 Q42 -42 46 -45" stroke="${O}" stroke-width="2.5" fill="none" stroke-linecap="round"/><ellipse cx="40" cy="-48" rx="5" ry="3" fill="#ff8a7a" opacity=".45"/></g>`; };
  function start(r, st){
    R = r; S = st; r.op = gmBots(1)[0]; r.pos = 0; r.streak = 0; r.pushes = [0, 0];
    const anim = gbMot(), sway = (k) => anim ? `<animateTransform attributeName="transform" type="rotate" values="-3;3;-3" dur="${3 + k * .4}s" begin="-${k * .7}s" repeatCount="indefinite"/>` : '';
    const lantern = (x, y, k) => `<g transform="translate(${x} ${y})"><path d="M0 -60 V-26" stroke="#2b1a12" stroke-width="3"/><g>${sway(k)}<ellipse rx="50" ry="56" fill="#ffb35a" opacity=".14"/><rect x="-14" y="-30" width="28" height="6" rx="2" fill="#2b1a12"/><ellipse rx="26" ry="30" fill="#ff8a3d" stroke="#b3362f" stroke-width="3"/><ellipse cx="-8" rx="9" ry="26" fill="#ffc07a" opacity=".55"/><path d="M-26 -8 H26 M-24 8 H24" stroke="#b3362f" stroke-width="2"/><circle r="8" fill="none" stroke="#7a1416" stroke-width="3"/><path d="M-4 0 H4 M0 -4 V4" stroke="#7a1416" stroke-width="2.5"/><rect x="-14" y="24" width="28" height="6" rx="2" fill="#2b1a12"/><path d="M0 30 V44" stroke="#b3362f" stroke-width="3"/></g></g>`;
    const seats = () => { let h = ''; for (let row = 0; row < 2; row++) for (let k = 0; k < 30; k++){ const x = k * 50 + (row ? 25 : 0), y = 220 + row * 26; h += `<circle cx="${x}" cy="${y}" r="9" fill="${['#3a2418', '#4a2e1e', '#2b1a12'][(k + row) % 3]}"/><path d="M${x - 14} ${y + 22} Q${x - 12} ${y + 6} ${x} ${y + 6} Q${x + 12} ${y + 6} ${x + 14} ${y + 22}Z" fill="${['#6b3a5a', '#3a5a7a', '#7a5a3a', '#5a3a2a'][(k * 3 + row) % 4]}"/>`; } return h; };
    gbFrame(st, `<svg class="rc-scene" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs><linearGradient id="smWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a2216"/><stop offset="1" stop-color="#1f120c"/></linearGradient>
        <linearGradient id="smClay" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8cfa0"/><stop offset="1" stop-color="#c9a86e"/></linearGradient>
        <radialGradient id="smSpot" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff3c8" stop-opacity=".35"/><stop offset="1" stop-color="#fff3c8" stop-opacity="0"/></radialGradient></defs>
      <rect width="1440" height="420" fill="url(#smWall)"/>${Array.from({length: 13}, (_, k) => `<rect x="${k * 120 - 10}" y="0" width="14" height="260" fill="#2b1810"/>`).join('')}
      ${seats()}
      <path d="M260 0 H1180 L1230 54 H210Z" fill="#5a2a1a" stroke="#2b1208" stroke-width="4"/><path d="M210 54 H1230 L1200 76 H240Z" fill="#7a3a22"/><path d="M240 76 H1200" stroke="#e9c27a" stroke-width="4"/>
      <path d="M400 54 Q720 20 1040 54" stroke="#e9c27a" stroke-width="3" fill="none"/><path d="M640 20 h160 v24 h-160Z" fill="#2b1208" stroke="#e9c27a" stroke-width="2"/><g fill="#e9c27a"><circle cx="680" cy="32" r="5"/><circle cx="720" cy="32" r="5"/><circle cx="760" cy="32" r="5"/></g>
      ${[[250, '#2f6bd6'], [1190, '#e5383b']].map(([x, c]) => `<g transform="translate(${x} 76)"><path d="M0 0 V30" stroke="${c}" stroke-width="5"/><path d="M-12 30 L12 30 L8 70 Q0 80 -8 70Z" fill="${c}"/><path d="M-6 36 V70 M0 36 V74 M6 36 V70" stroke="#000" stroke-width="2" opacity=".2"/><circle cy="30" r="8" fill="${c}"/></g>`).join('')}
      ${[300, 520, 920, 1140].map((x, k) => lantern(x, 140, k)).join('')}
      <ellipse cx="720" cy="300" rx="560" ry="110" fill="url(#smSpot)"/>
      <path d="M150 340 L260 250 H1180 L1290 340Z" fill="url(#smClay)" stroke="#8a6a3a" stroke-width="3"/><path d="M150 340 H1290 L1300 372 H140Z" fill="#a98450"/>${Array.from({length: 16}, (_, k) => `<path d="M${148 + k * 72} 346 L${150 + k * 72} 372" stroke="#8a6a3a" stroke-width="2" opacity=".6"/>`).join('')}
      <path d="M260 250 L150 340" stroke="#fff" stroke-width="2" opacity=".25"/><path d="M1180 250 L1290 340" stroke="#000" stroke-width="2" opacity=".15"/>
      <ellipse cx="720" cy="292" rx="372" ry="38" fill="none" stroke="#8a6a3a" stroke-width="16"/><ellipse cx="720" cy="292" rx="372" ry="38" fill="none" stroke="#e9dcb8" stroke-width="10"/><ellipse cx="720" cy="292" rx="372" ry="38" fill="none" stroke="#a8915e" stroke-width="2" stroke-dasharray="3 9"/>
      <ellipse cx="720" cy="292" rx="300" ry="28" fill="#e2c48e" opacity=".5"/>
      <path d="M700 272 V312 M740 272 V312" stroke="#fff" stroke-width="5"/>
      <g fill="#fff" opacity=".85"><circle cx="560" cy="300" r="2"/><circle cx="880" cy="284" r="2"/><circle cx="660" cy="310" r="1.6"/><circle cx="800" cy="306" r="1.6"/></g>
      <g id="smPair" style="transition:transform .5s cubic-bezier(.3,1.4,.5,1)"><g transform="translate(640 230)">${wrestler('#2f54d6')}</g><g transform="translate(800 230)">${wrestler('#b3362f', true, '#d9a273', '#2a1a12')}</g></g></svg>`, '← Leave the ring', '', gmVs(r.op, ['<b>0</b> pushes', '<b>0</b> pushes']));
    r.st = [4, 4]; r.hist = []; r.fav = ['C', 'G', 'S'][gbRand(0, 2)];
    draw(); ask(); gbFeed(st, `Push ${esc(r.op.name)} out of the ring (${r.len} steps). Answer right, then pick a move: Charge beats Grip, Grip beats Sidestep, Sidestep beats Charge.`);
  }
  const MOVES = {C: {name: 'Charge', cost: 2, tip: 'beats Grip, loses to Sidestep'}, G: {name: 'Grip', cost: 1, tip: 'beats Sidestep, loses to Charge'}, S: {name: 'Sidestep', cost: 0, tip: 'beats Charge, loses to Grip'}};
  const BEAT = {C: 'G', G: 'S', S: 'C'}, ST_MAX = 6;
  function draw(){ const r = R; S.querySelector('#smPair').style.transform = `translateX(${r.pos * 300 / r.len}px)`;
    gbMeter(S, `<span>You ⚡${r.st[0]}</span><span class="rc-bars">${Array.from({length: r.len * 2 + 1}, (_, k) => `<i class="${k - r.len === r.pos ? 'on' : ''}"></i>`).join('')}</span><span>${esc(r.op.name)} ⚡${r.st[1]}</span>`); }
  function push(d){ const r = R; if (!d) return; r.pushes[d > 0 ? 0 : 1]++; gmVsSet(0, `<b>${r.pushes[0]}</b> push${r.pushes[0] === 1 ? '' : 'es'}`); gmVsSet(1, `<b>${r.pushes[1]}</b> push${r.pushes[1] === 1 ? '' : 'es'}`); r.pos = Math.max(-r.len, Math.min(r.len, r.pos + d)); draw(); if (Math.abs(r.pos) >= r.len){ r.ending = true; gmLater(() => finish(r.pos > 0), 900); } }
  function ask(){ const r = R; if (r.done || r.ending) return; r.stage = 'q'; gbAsk(r, S); draw(); }
  function answer(i){
    const r = R; if (r.locked || r.done || r.stage !== 'q') return;
    const ok = gbMark(r, S, i);
    if (!ok){ r.streak = 0; r.stage = 'clash'; gbFeed(S, gmFeedHtml(r.q, i) + ' You’re caught flat-footed this round.'); gmLater(() => clash(null, gmFeedHtml(r.q, i)), 1300); return; }
    r.streak++; r.st[0] = Math.min(ST_MAX, r.st[0] + (r.streak >= 3 ? 2 : 1)); if (r.streak >= 3) r.streak = 0;
    r.stage = 'pick'; draw();
    const h = r.hist.slice(-3), seen = h.length >= 2 ? ` Their last ${h.length} moves: ${h.map(m => m ? MOVES[m].name : 'nothing').join(', ')}.` : '';
    S.querySelector('#gbAns').innerHTML = ['C', 'G', 'S'].map(k => `<button class="rc-a gb-pick" data-gb="${k}"${MOVES[k].cost > r.st[0] ? ' disabled' : ''}><span class="rc-k">${MOVES[k].cost ? MOVES[k].cost + '⚡' : '0⚡'}</span><span>${MOVES[k].name} <small>${MOVES[k].tip}</small></span></button>`).join('');
    gbFeed(S, gmFeedHtml(r.q, i) + ` Pick your move.${seen}`);
  }
  function act(k){ const r = R; if (r.stage !== 'pick' || !MOVES[k] || MOVES[k].cost > r.st[0]) return; r.stage = 'clash'; clash(k, ''); }
  // both moves land at once: the winner of the triangle pushes two steps; a move against nothing pushes its own way
  function clash(me, pre){
    const r = R; if (r.done) return;
    let op = null;
    if (Math.random() < Math.min(.8, r.op.acc)){
      // they lean on a favorite move, and can't charge without stamina
      const opts = ['C', 'G', 'S'].filter(m => MOVES[m].cost <= r.st[1]);
      op = opts.includes(r.fav) && Math.random() < .45 ? r.fav : opts[gbRand(0, opts.length - 1)];
      r.st[1] = Math.min(ST_MAX, r.st[1] + 1) - MOVES[op].cost;
    }
    if (me) r.st[0] -= MOVES[me].cost;
    r.hist.push(op);
    const n = m => m ? MOVES[m].name : 'nothing', them = esc(r.op.name);
    let d = 0, msg;
    if (me && op){
      if (me === op){ msg = me === 'C' ? 'You crash into each other. Neither moves.' : me === 'G' ? 'You both grab belts and hold. Neither moves.' : 'You both dance aside. Neither moves.'; }
      else if (BEAT[me] === op){ d = 2; msg = `<b class="rc-good">Your ${n(me)} beats their ${n(op)}!</b> ${me === 'S' ? `${them} charges past you and stumbles` : me === 'C' ? 'You blast through their grip' : 'You grab them mid-step'} (2 steps).`; }
      else { d = -2; msg = `<b class="rc-bad">Their ${n(op)} beats your ${n(me)}.</b> ${op === 'S' ? 'You charge past and stumble' : op === 'C' ? 'They blast through your grip' : 'They grab you mid-step'} (2 steps back).`; }
    } else if (me){ d = me === 'C' ? 2 : me === 'G' ? 1 : 0; msg = d ? `${them} didn’t get a move. Your ${n(me)} pushes them ${d} step${d > 1 ? 's' : ''}.` : `${them} didn’t get a move, and your Sidestep finds nothing to dodge.`; }
    else if (op){ d = op === 'C' ? -2 : op === 'G' ? -1 : 0; msg = d ? `<b class="rc-bad">${them} uses ${n(op)} and pushes you ${-d} step${d < -1 ? 's' : ''}.</b>` : `${them} sidesteps, but you weren’t coming.`; }
    else msg = 'Nobody moves this round.';
    push(d); draw(); S.querySelector('#gbAns').innerHTML = '';
    gbFeed(S, (pre ? pre + ' ' : '') + `You: ${n(me)} · ${them}: ${n(op)}. ${msg}`);
    if (!r.ending) gbNext(S, 'Next round →');
  }
  function finish(won){
    const r = R; if (r.done) return; r.done = true;
    gmRec('sumo-push', x => { if (won) x.wins = (x.wins || 0) + 1; });
    gbResult(S, r, {medal: won ? '★' : won === null ? '=' : '2', cls: won ? 'p1' : 'p2', title: won ? `You pushed ${esc(r.op.name)} out!` : won === null ? 'Time! A draw.' : `${esc(r.op.name)} pushed you out.`, sub: `${r.log.filter(l => l.ok).length} right out of ${r.log.length}`, again: 'Rematch'});
  }
  return {start, answer, act, next: ask};
})();

/* =========================================================================================
   Pirate battle: two ships at sea, turn by turn. A right answer lets you give an order: fire (three right in a row
   makes it a full broadside), chain shot (tears their sails so they lose a turn), repair, or board them once their
   hull is under 40%. Then they take their turn. Sink or capture their ship first.
   ========================================================================================= */
GB['pirate-battle'] = (() => {
  let R, S;
  const HULL = 100;
  // a ship facing right (flip faces left); the waterline is at y = 60 and the gun deck at y = 40
  const ship = (c, sail, flip, flag) => { const O = '#2b1a10', S2 = flag === 'skull' ? '#1f1f24' : '#e9dcc0'; return `<g transform="${flip ? 'scale(-1 1)' : ''}">
    <path d="M-150 4 L-126 4 L-124 -18 H-84 V4 H112 L140 -8 L132 8 Q112 64 80 72 H-100 Q-136 60 -150 4Z" fill="${c}" stroke="${O}" stroke-width="4" stroke-linejoin="round"/>
    <path d="M-140 22 Q-20 34 128 20 M-128 44 Q-10 56 112 42" stroke="${O}" stroke-width="2.5" fill="none" opacity=".45"/>
    <path d="M-146 8 H120" stroke="#e9c27a" stroke-width="5"/><path d="M-124 -18 H-84" stroke="#e9c27a" stroke-width="4"/>
    ${[-110, -66, -22, 22, 66].map(x => `<rect x="${x - 10}" y="22" width="20" height="16" rx="3" fill="#1b1b1f" stroke="#e9c27a" stroke-width="2"/><rect x="${x + 6}" y="27" width="14" height="6" rx="2" fill="#3a3a40"/>`).join('')}
    <rect x="-118" y="-12" width="10" height="9" rx="2" fill="#ffd38a"/><rect x="-102" y="-12" width="10" height="9" rx="2" fill="#ffd38a"/>
    <path d="M140 -8 L196 -26" stroke="#5a3a1a" stroke-width="5" stroke-linecap="round"/>
    <g stroke="#5a3a1a" stroke-width="2" opacity=".8"><path d="M-30 -168 L-130 4 M-30 -168 L70 4 M60 -120 L140 -8 M60 -120 L-10 4 M196 -26 L60 -120"/></g>
    <path d="M-30 6 V-176 M60 6 V-128" stroke="#5a3a1a" stroke-width="8"/><path d="M-62 -146 H2 M-56 -84 H-4 M34 -104 H86 M38 -52 H82" stroke="#5a3a1a" stroke-width="5" stroke-linecap="round"/>
    <path d="M-60 -144 Q-30 -132 4 -144 Q12 -116 0 -88 Q-30 -96 -58 -86 Q-66 -114 -60 -144Z" fill="${sail}" stroke="#a8977a" stroke-width="3"/>
    <path d="M-54 -82 Q-30 -72 -4 -82 Q4 -50 -4 -22 Q-30 -30 -54 -22 Q-62 -50 -54 -82Z" fill="${sail}" stroke="#a8977a" stroke-width="3"/>
    <path d="M36 -102 Q60 -92 84 -102 Q90 -78 82 -54 Q60 -62 38 -54 Q30 -78 36 -102Z" fill="${sail}" stroke="#a8977a" stroke-width="3"/>
    <path d="M-44 -136 Q-46 -116 -46 -94 M-40 -74 Q-42 -52 -42 -30 M50 -94 Q48 -76 50 -60" stroke="#000" stroke-width="3" opacity=".08" fill="none"/>
    <path d="M196 -26 L150 -10 L170 -40Z" fill="${sail}" stroke="#a8977a" stroke-width="2.5"/>
    <rect x="-38" y="-186" width="16" height="10" rx="2" fill="#5a3a1a"/>
    <path d="M-30 -186 L14 -196 L-30 -210Z" fill="${S2}" stroke="${O}" stroke-width="2"/>${flag === 'skull' ? '<circle cx="-14" cy="-198" r="5" fill="#fff"/><path d="M-20 -191 l12 -3 M-20 -194 l12 3" stroke="#fff" stroke-width="2"/>' : '<circle cx="-14" cy="-198" r="4" fill="#2f7de1"/>'}</g>`; };
  function start(r, st){
    R = r; S = st; r.op = gmBots(1)[0]; r.hull = [HULL, HULL]; r.streak = 0; r.sh = [0, 1].map(() => ({rep: 2, chain: 0, slow: 0}));
    const anim = gbMot(), rock = (d, b) => anim ? `<animateTransform attributeName="transform" type="rotate" values="-1.6;1.6;-1.6" dur="${d}s" begin="-${b}s" repeatCount="indefinite"/>` : '';
    const swell = (y, c, o, k) => `<path d="M-60 ${y} ${Array.from({length: 18}, (_, i) => `q${40} ${-14} ${90} 0`).join(' ')} V420 H-60Z" fill="${c}" opacity="${o}">${anim ? `<animateTransform attributeName="transform" type="translate" values="0 0;-45 0;0 0" dur="${7 + k}s" repeatCount="indefinite"/>` : ''}</path>`;
    gbFrame(st, `<svg class="rc-scene" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="pbSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a4a8a"/><stop offset=".45" stop-color="#e98a6b"/><stop offset="1" stop-color="#ffd9a0"/></linearGradient>
        <linearGradient id="pbSea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a6f9a"/><stop offset="1" stop-color="#123a5a"/></linearGradient></defs>
      <rect width="1440" height="420" fill="url(#pbSky)"/><circle cx="720" cy="226" r="74" fill="#ffd38a"/><circle cx="720" cy="226" r="110" fill="#ffd38a" opacity=".25"/>
      <g fill="#f6b8a0" opacity=".8"><ellipse cx="300" cy="90" rx="110" ry="14"/><ellipse cx="360" cy="80" rx="60" ry="12"/><ellipse cx="1120" cy="120" rx="140" ry="14"/><ellipse cx="1060" cy="110" rx="70" ry="12"/></g>
      <g stroke="#3a2a4a" stroke-width="3" fill="none" stroke-linecap="round"><path d="M560 120 q8 -8 16 0 q8 -8 16 0"/><path d="M610 100 q6 -6 12 0 q6 -6 12 0"/><path d="M860 140 q7 -7 14 0 q7 -7 14 0"/></g>
      <path d="M900 250 Q960 212 1010 230 Q1040 200 1080 236 Q1120 226 1160 250Z" fill="#6a5a6a" opacity=".55"/>
      <rect y="248" width="1440" height="172" fill="url(#pbSea)"/><path d="M640 252 H800 L780 300 H660Z" fill="#ffd38a" opacity=".3"/>
      ${swell(262, '#3a86b4', .5, 0)}
      <g transform="translate(330 262) scale(.8)"><g>${rock(4.2, 0)}<g id="pbA" class="gb-ship">${ship('#8a5a32', '#fbf4e4', false, 'blue')}</g></g></g><g transform="translate(1110 262) scale(.8)"><g>${rock(4.8, 1.6)}<g id="pbB" class="gb-ship">${ship('#3a2a1a', '#3a3a42', true, 'skull')}</g></g></g>
      ${swell(300, '#1e5f8a', .85, 1)}${swell(340, '#174d72', .9, 2)}
      <g stroke="#bfe3ff" stroke-width="3" fill="none" opacity=".55" stroke-linecap="round">${Array.from({length: 12}, (_, k) => `<path d="M${(k * 233) % 1400 + 20} ${330 + (k * 41) % 80} q14 -6 28 0"/>`).join('')}</g><g id="pbFx"></g></svg>
      <div class="gb-mb-box them pbt"><b>${esc(r.op.name)}’s ship</b><span id="pbHB"></span></div><div class="gb-mb-box you pb"><b>Your ship</b><span id="pbHA"></span></div>`, '← Abandon ship', '', gmVs(r.op));
    draw(); ask(); gbFeed(st, 'Answer right to give an order: fire, chain shot to tear their sails, repair, or board them once they’re weak. Then they take their turn.');
    gbTimer(r, st, 0);
  }
  function draw(){ const r = R, tag = k => [r.sh[k].slow ? 'sails torn' : '', `${r.sh[k].rep} repair${r.sh[k].rep === 1 ? '' : 's'} left`].filter(Boolean).join(' · ');
    gmVsSet(0, `<b>${Math.max(0, r.hull[0])}%</b> hull`); gmVsSet(1, `<b>${Math.max(0, r.hull[1])}%</b> hull`);
    S.querySelector('#pbHA').innerHTML = `${gbBar(r.hull[0], HULL, '#c98a4b')}<small>${Math.max(0, r.hull[0])}% · ${tag(0)}</small>`; S.querySelector('#pbHB').innerHTML = `${gbBar(r.hull[1], HULL, '#c98a4b')}<small>${Math.max(0, r.hull[1])}% · ${tag(1)}</small>`;
    gbMeter(S, `<span class="rc-bars">${[0, 1, 2].map(k => `<i class="${k < r.streak ? 'on' : ''}"></i>`).join('')}</span><span>${r.streak >= 2 ? 'Next Fire is a full broadside!' : `${3 - r.streak} right in a row for a broadside`}</span>`); }
  function fire(who, dmg){
    const r = R, [x1, x2] = who ? [400, 1060] : [1040, 380], fx = S.querySelector('#pbFx');
    r.hull[who] -= dmg; if (r.hull[who] <= 0) r.ending = true;
    fx.innerHTML = `<circle class="gb-ball" cx="${x1}" cy="290" r="10" fill="#1b1b1f" style="--dx:${x2 - x1}px"/>`;
    gmLater(() => { fx.innerHTML = `<g class="gb-pop" transform="translate(${x2} 250)"><circle r="40" fill="#ff9a3d" opacity=".8"/><circle r="24" fill="#ffe27a"/><text y="-50" text-anchor="middle" font-family="'Archivo Black', sans-serif" font-size="24" fill="#b3362f">-${dmg}</text></g>`; draw();
      const sh = S.querySelector(who ? '#pbB' : '#pbA'); sh.classList.remove('hit'); void sh.getBoundingClientRect(); sh.classList.add('hit');
      if (r.hull[who] <= 0){ sh.classList.add('sink'); gmLater(() => finish(who === 1), 1100); } }, 550);
  }
  const ORD = {fire: ['Fire!', 'Cannons for 14 to 20 (a broadside does double)'], chain: ['Chain shot', 'Light damage, and tears their sails so they lose their next turn'], repair: ['Repair', 'Patch 18% of your hull'], board: ['Board them', 'Only when their hull is under 40%: the weaker they are, the better your chance to capture the ship']};
  function ask(){ const r = R; if (r.done || r.ending) return; r.stage = 'q'; gbAsk(r, S); draw(); }
  function answer(i){
    const r = R; if (r.locked || r.done || r.stage !== 'q') return;
    const ok = gbMark(r, S, i);
    if (!ok){ r.streak = 0; r.stage = 'wait'; draw(); gbFeed(S, gmFeedHtml(r.q, i) + ' Your crew fumbles the order.'); gmLater(() => { const h = opTurn(); gbFeed(S, gmFeedHtml(r.q, i) + ' Your crew fumbles the order. ' + h); if (!r.ending) gbNext(S); }, 1200); return; }
    r.streak++; const me = r.sh[0];
    if (me.slow){ me.slow = 0; if (me.chain) me.chain--; r.stage = 'wait'; draw(); const t = gmFeedHtml(r.q, i) + ' Your crew spends this turn mending the torn sails.'; gbFeed(S, t); gmLater(() => { gbFeed(S, t + ' ' + opTurn()); if (!r.ending) gbNext(S); }, 1200); return; }
    r.stage = 'order'; draw();
    const off = {chain: me.chain > 0, repair: !me.rep || r.hull[0] >= HULL, board: r.hull[1] >= 40};
    S.querySelector('#gbAns').innerHTML = Object.keys(ORD).map(k => `<button class="rc-a gb-pick" data-gb="${k}"${off[k] ? ' disabled' : ''}><span class="rc-k">${{fire: '💥', chain: '⛓', repair: '🔧', board: '⚔'}[k]}</span><span>${ORD[k][0]} <small>${k === 'chain' && me.chain ? `reloading (${me.chain} turn${me.chain > 1 ? 's' : ''})` : k === 'repair' && !me.rep ? 'no repairs left' : ORD[k][1]}</small></span></button>`).join('');
    gbFeed(S, gmFeedHtml(r.q, i) + ' Give your order, captain.');
  }
  // one order from ship k; returns the line to show
  function order(k, o){
    const r = R, s = r.sh[k], who = k ? `${esc(r.op.name)}’s ship` : 'You', t = 1 - k;
    if (s.chain) s.chain--;
    if (o === 'fire'){ const big = !k && r.streak >= 3; if (big) r.streak = 0; const d = gbRand(14, 20) * (big ? 2 : 1); fire(t, d); if (big) gmEvent(S, {icon: 'cannon', kicker: 'Three in a row', title: 'Full broadside!', tone: 'gold', text: `Every cannon fires: <b>${d} damage</b>`, ms: 1200}); return `${big ? '<b class="rc-good">Full broadside!</b> ' : ''}${who} fire${k ? 's' : ''} for ${d}.`; }
    if (o === 'chain'){ const d = gbRand(6, 9); fire(t, d); r.sh[t].slow = 1; s.chain = 3; return `${who} fire${k ? 's' : ''} chain shot for ${d} and tear${k ? 's' : ''} ${k ? 'your' : 'their'} sails!`; }
    if (o === 'repair'){ const h = Math.min(18, HULL - r.hull[k]); r.hull[k] += h; s.rep--; draw(); return `${who} patch${k ? 'es' : ''} the hull (+${h}%).`; }
    if (o === 'board'){ const ch = .45 + (40 - r.hull[t]) / 60; if (Math.random() < ch){ r.hull[t] = 0; r.ending = true; draw(); const sh = S.querySelector(t ? '#pbB' : '#pbA'); if (sh) sh.classList.add('sink'); gmLater(() => finish(t === 1), 1300); return k ? `<b class="rc-bad">${esc(r.op.name)} boards your ship and takes it!</b>` : '<b class="rc-good">You board their ship and capture it!</b>'; }
      fire(k, 10); return k ? `${esc(r.op.name)} tries to board you, but your crew fights them off (they take 10).` : 'Their crew fights you off! You take 10 getting back to your ship.'; }
    return '';
  }
  function act(o){ const r = R; if (r.stage !== 'order' || !ORD[o]) return; const b = S.querySelector(`[data-gb="${o}"]`); if (b && b.disabled) return;
    r.stage = 'wait'; S.querySelector('#gbAns').innerHTML = ''; let h = order(0, o); gbFeed(S, h); draw();
    if (r.ending) return;
    gmLater(() => { if (r.ending || r.done) return; h += ' ' + opTurn(); gbFeed(S, h); if (!r.ending) gbNext(S, 'Next question →'); }, 1300); }
  // their turn, after each of yours: torn sails lose it; otherwise they answer and give an order
  function opTurn(){
    const r = R, s = r.sh[1], them = esc(r.op.name);
    if (s.slow){ s.slow = 0; if (s.chain) s.chain--; draw(); return `${them}’s torn sails cost them this turn.`; }
    if (Math.random() >= Math.min(.8, r.op.acc)){ if (s.chain) s.chain--; return `${them} fumbles their order.`; }
    let o = 'fire';
    if (r.hull[0] < 40 && Math.random() < .5) o = 'board';
    else if (r.hull[1] < 40 && s.rep && Math.random() < .6) o = 'repair';
    else if (!s.chain && Math.random() < .3) o = 'chain';
    return `<b class="rc-bad">${order(1, o)}</b>`;
  }
  function finish(won){
    const r = R; if (r.done) return; r.done = true;
    gmRec('pirate-battle', x => { if (won) x.wins = (x.wins || 0) + 1; });
    gbResult(S, r, {medal: won ? '★' : '2', cls: won ? 'p1' : 'p2', title: won ? 'You sank their ship!' : 'Your ship went down.', sub: `${r.log.filter(l => l.ok).length} right out of ${r.log.length}`, again: 'Set sail again'});
  }
  return {start, answer, act, next: ask};
})();

/* =========================================================================================
   Snowball fight: four snow forts, and everyone moves at once each round. A right answer makes a snowball and lets
   you throw, duck, build your wall or throw a big one (two snowballs, can't be ducked, smashes a wall).
   ========================================================================================= */
GB['snowball-fight'] = (() => {
  let R, S;
  const POS = [[720, 330], [260, 170], [720, 110], [1180, 170]];
  const SBC = ['#2f7de1', '#e5383b', '#4caf6a', '#f2b625'];
  // a snow fort of packed blocks with a kid in a parka peeking over, holding a snowball
  const fort = (p, k) => { const c = SBC[k], O = '#2b3a55', sc = [1, .9, .8, .9][k]; return `<g transform="translate(${POS[k][0]} ${POS[k][1]}) scale(${sc})">
    <ellipse cx="0" cy="44" rx="112" ry="14" fill="#a9c6dd" opacity=".5"/>
    <g class="gb-kid"><g transform="translate(0 -14)">${gbMot() ? `<animateTransform attributeName="transform" type="translate" values="0 0;0 -5;0 0" dur="${1.8 + k * .3}s" repeatCount="indefinite"/>` : ''}
      <path d="M-30 -4 Q-32 -38 0 -40 Q32 -38 30 -4Z" fill="${c}" stroke="${O}" stroke-width="3"/><path d="M-22 -30 H22" stroke="#fff" stroke-width="3" opacity=".5"/>
      <path d="M-20 -38 Q0 -30 20 -38 L18 -30 Q0 -22 -18 -30Z" fill="#fff" stroke="${O}" stroke-width="2"/><path d="M12 -32 L20 -10 L10 -12Z" fill="#fff" stroke="${O}" stroke-width="2"/>
      <circle cx="0" cy="-56" r="19" fill="#f1c7a0" stroke="${O}" stroke-width="3"/><circle cx="-7" cy="-57" r="2.6" fill="${O}"/><circle cx="7" cy="-57" r="2.6" fill="${O}"/><path d="M-6 -48 Q0 -43 6 -48" stroke="${O}" stroke-width="2.5" fill="none" stroke-linecap="round"/><circle cx="-12" cy="-50" r="3.5" fill="#ff8f8f" opacity=".7"/><circle cx="12" cy="-50" r="3.5" fill="#ff8f8f" opacity=".7"/>
      <path d="M-21 -60 Q-20 -84 0 -84 Q20 -84 21 -60Z" fill="${c}" stroke="${O}" stroke-width="3"/><path d="M-22 -62 H22" stroke="#fff" stroke-width="6" stroke-linecap="round"/><circle cx="0" cy="-88" r="7" fill="#fff" stroke="${O}" stroke-width="2"/>
      <circle cx="34" cy="-30" r="10" fill="${c}" stroke="${O}" stroke-width="3"/><circle cx="38" cy="-44" r="10" fill="#fff" stroke="#9fb8cc" stroke-width="3"/></g></g>
    <path d="M-96 40 Q-102 -6 -78 -12 H78 Q102 -6 96 40Z" fill="#fff" stroke="#9fb8cc" stroke-width="4" stroke-linejoin="round"/>
    <path d="M-90 10 H90 M-44 -12 V10 M2 -12 V10 M48 -12 V10 M-70 10 V40 M-22 10 V40 M24 10 V40 M70 10 V40" stroke="#cfdeea" stroke-width="3"/>
    ${[-66, -22, 22, 66].map(x => `<rect x="${x - 16}" y="-32" width="32" height="24" rx="8" fill="#fff" stroke="#9fb8cc" stroke-width="3"/>`).join('')}
    <path d="M-84 34 Q0 44 84 34" stroke="#d8e6f1" stroke-width="6" fill="none"/>
    ${[-56, -8, 40].map(x => `<circle cx="${x}" cy="30" r="8" fill="#fff" stroke="#9fb8cc" stroke-width="2.5"/>`).join('')}</g>`; };
  function start(r, st){
    R = r; S = st; const bots = gmBots(3);
    r.ps = [{me: true, name: 'You'}, ...bots].map((p, k) => ({...p, k, hp: 3, balls: 0, out: 0}));
    const anim = gbMot(), pine = (x, y, sc) => `<g transform="translate(${x} ${y}) scale(${sc})"><rect x="-6" y="20" width="12" height="18" fill="#6b4a2a"/><path d="M0 -70 L30 -20 H14 L40 22 H-40 L-14 -20 H-30Z" fill="#2f6b4f" stroke="#1f4a36" stroke-width="3" stroke-linejoin="round"/><path d="M0 -70 L14 -46 Q0 -40 -14 -46Z M-24 -20 Q0 -12 24 -20 L18 -10 Q0 -4 -18 -10Z M-34 18 Q0 26 34 18 L38 22 H-38Z" fill="#fff"/></g>`;
    const flakes = (n, d, r, o) => `<g fill="#fff" opacity="${o}">${anim ? `<animateTransform attributeName="transform" type="translate" values="0 -420;30 0" dur="${d}s" repeatCount="indefinite"/>` : ''}${Array.from({length: n}, (_, k) => `<circle cx="${(k * 173) % 1440}" cy="${(k * 97) % 840 - 420 + 420}" r="${r}"/><circle cx="${(k * 173) % 1440}" cy="${(k * 97) % 840 - 420}" r="${r}"/>`).join('')}</g>`;
    gbFrame(st, `<svg class="rc-scene" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="sbSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9cc3e6"/><stop offset="1" stop-color="#e3eff9"/></linearGradient><linearGradient id="sbGr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f9fd"/><stop offset="1" stop-color="#dbe9f5"/></linearGradient></defs>
      <rect width="1440" height="420" fill="url(#sbSky)"/>
      <path d="M0 110 L140 30 L230 90 L380 10 L520 96 L640 40 L760 100 L900 20 L1040 90 L1180 34 L1320 96 L1440 50 V140 H0Z" fill="#b5cbe0"/><path d="M140 30 L170 48 L150 52 L120 44Z M380 10 L420 34 L396 40 L356 26Z M900 20 L940 44 L912 48 L876 36Z M1180 34 L1214 54 L1190 58 L1158 48Z" fill="#fff"/>
      <path d="M0 130 Q360 92 720 118 T1440 108 V420 H0Z" fill="url(#sbGr)"/>
      <g transform="translate(1270 92)"><rect x="-40" y="-6" width="80" height="44" fill="#8a5a32" stroke="#4a2e18" stroke-width="3"/><path d="M-52 -4 L0 -40 L52 -4Z" fill="#fff" stroke="#9fb8cc" stroke-width="3"/><rect x="-26" y="6" width="18" height="16" fill="#ffd38a" stroke="#4a2e18" stroke-width="2"/><rect x="8" y="10" width="16" height="28" fill="#5a3a1a"/><rect x="22" y="-40" width="12" height="20" fill="#7a5a4a"/>
        ${anim ? `<g fill="#dde6ee" opacity=".8"><circle cx="28" cy="-50" r="7"><animate attributeName="cy" values="-48;-80" dur="3s" repeatCount="indefinite"/><animate attributeName="opacity" values=".8;0" dur="3s" repeatCount="indefinite"/></circle><circle cx="34" cy="-62" r="9"><animate attributeName="cy" values="-58;-96" dur="3s" begin="1.5s" repeatCount="indefinite"/><animate attributeName="opacity" values=".8;0" dur="3s" begin="1.5s" repeatCount="indefinite"/></circle></g>` : ''}</g>
      ${[[70, 300, 1.1], [150, 380, .9], [1360, 330, 1.1], [440, 92, .7], [1000, 96, .7], [560, 80, .55], [860, 82, .55], [1140, 140, .6]].map(([x, y, k]) => pine(x, y, k)).join('')}
      <g transform="translate(470 330)"><ellipse cx="0" cy="40" rx="40" ry="9" fill="#a9c6dd" opacity=".5"/><circle cx="0" cy="18" r="30" fill="#fff" stroke="#9fb8cc" stroke-width="3"/><circle cx="0" cy="-22" r="20" fill="#fff" stroke="#9fb8cc" stroke-width="3"/><circle cx="-7" cy="-25" r="2.6" fill="#2b3a55"/><circle cx="7" cy="-25" r="2.6" fill="#2b3a55"/><path d="M0 -20 L16 -16 L0 -15Z" fill="#f28a2e"/><path d="M-16 -6 Q0 0 16 -6" stroke="#c0392b" stroke-width="6" fill="none"/><path d="M-26 6 L-52 -12 M26 6 L50 -14" stroke="#6b4a2a" stroke-width="4" stroke-linecap="round"/><path d="M-14 -40 H14 V-56 H-14Z M-20 -40 H20" stroke="#2b3a55" stroke-width="4" fill="#2b3a55"/><circle cx="0" cy="12" r="3" fill="#2b3a55"/><circle cx="0" cy="26" r="3" fill="#2b3a55"/></g>
      <g fill="none" stroke="#c9dcec" stroke-width="3" stroke-linecap="round"><path d="M200 260 q30 -6 60 0 M960 300 q40 -6 80 0 M1000 380 q30 -4 60 0 M300 390 q40 -6 80 0"/></g>
      ${flakes(30, 14, 3, .7)}
      ${r.ps.map(fort).join('')}<g id="sbFx"></g></svg>
      <div class="sb-tags">${r.ps.map((p, k) => `<button class="sb-tag" data-gb="t${k}" style="left:${(POS[k][0] + (k ? 0 : 170)) / 14.4}%;top:${(POS[k][1] + (k ? 52 : -30)) / 4.2}%" ${p.me ? 'disabled' : ''}><b>${p.me ? 'You' : esc(p.name)}</b><span class="sb-hp" id="sbH${k}"></span></button>`).join('')}</div>`, '← Head inside');
    r.ps.forEach(p => { p.wall = 0; p.balls = 0; });
    draw(); ask(); gbFeed(st, 'Everyone moves at once each round. Answer right to make a snowball and pick a move: throw, duck, build your wall or throw a big one. Three hits and you’re out.');
  }
  const me = () => R.ps[0];
  function draw(){
    const r = R;
    r.ps.forEach((p, k) => { S.querySelector('#sbH' + k).innerHTML = p.out ? 'out' : '♥'.repeat(p.hp) + (p.wall ? ' ' + '▮'.repeat(p.wall) : ''); const f = S.querySelector(`[data-gb="t${k}"]`); f.classList.toggle('out', !!p.out); f.classList.toggle('aim', r.stage === 'move' && !p.me && !p.out && me().balls > 0); });
    gbMeter(S, `<span>Snowballs</span><span class="sb-balls">${'●'.repeat(me().balls) || '–'}</span><span>Wall ${'▮'.repeat(me().wall) || 'none'}</span>`);
  }
  function ask(){ const r = R; if (r.done) return; r.stage = 'q'; gbAsk(r, S); draw(); }
  function answer(i){
    const r = R; if (r.locked || r.done || me().out || r.stage !== 'q') return;
    const ok = gbMark(r, S, i);
    if (!ok){ r.stage = 'wait'; gbFeed(S, gmFeedHtml(r.q, i) + ' You fumble your snowball this round.'); gmLater(() => round(null, gmFeedHtml(r.q, i)), 1200); return; }
    me().balls = Math.min(5, me().balls + 1); r.stage = 'move'; draw();
    const foes = r.ps.filter(p => !p.me && !p.out);
    S.querySelector('#gbAns').innerHTML = `<div class="gb-picks">${foes.map(p => `<button class="rc-a gb-pick" data-gb="t${p.k}"><span class="rc-k">●</span><span>Throw at ${esc(p.name)} <small>${p.hp} ♥${p.wall ? `, wall ${p.wall}` : ''}</small></span></button>`).join('')}
      <button class="rc-a gb-pick" data-gb="big"${me().balls < 2 ? ' disabled' : ''}><span class="rc-k">⬤</span><span>Big snowball <small>uses 2, can’t be ducked, smashes a wall</small></span></button>
      <button class="rc-a gb-pick" data-gb="duck"><span class="rc-k">↓</span><span>Duck <small>dodge every normal throw this round</small></span></button>
      <button class="rc-a gb-pick" data-gb="wall"${me().wall >= 2 ? ' disabled' : ''}><span class="rc-k">▮</span><span>Build your wall <small>each block stops one hit (2 max)</small></span></button></div>`;
    gbFeed(S, gmFeedHtml(r.q, i) + ' You made a snowball. Pick your move (or tap a fort to throw).');
  }
  function act(a, el){
    const r = R; if (r.done || me().out) return;
    if (r.stage === 'bigpick' && /^b\d$/.test(a)){ const k = +a[1]; if (r.ps[k] && !r.ps[k].out && k) round({t: 'big', to: k}); return; }
    if (r.stage !== 'move' || (el && el.disabled)) return;
    if (a === 'duck' || a === 'wall'){ round({t: a}); return; }
    if (a === 'big'){ if (me().balls < 2) return; r.stage = 'bigpick'; S.querySelector('#gbAns').innerHTML = `<div class="gb-picks">${r.ps.filter(p => !p.me && !p.out).map(p => `<button class="rc-a gb-pick" data-gb="b${p.k}"><span class="rc-k">⬤</span><span>Big one at ${esc(p.name)}</span></button>`).join('')}</div>`; gbFeed(S, 'Who gets the big one?'); return; }
    const k = +a.slice(1); if (!r.ps[k] || r.ps[k].out || k === 0 || !me().balls) return;
    round({t: 'throw', to: k});
  }
  // bots pick their moves: with a right answer they get a snowball, then throw, duck or build
  function botMove(p){
    const r = R; if (p.out || Math.random() >= Math.min(.8, p.acc)) return null;
    p.balls = Math.min(5, p.balls + 1);
    const targets = r.ps.filter(q => q !== p && !q.out);
    const pick = () => targets.sort((a, b) => (b.me ? .25 : 0) - b.hp * .3 - b.wall * .4 - (a.me ? .25 : 0) + a.hp * .3 + a.wall * .4 + Math.random() - .5)[0];
    const x = Math.random();
    if (p.hp === 1 && x < .35) return {t: 'duck'};
    if (!p.wall && x < .25) return {t: 'wall'};
    if (p.balls >= 2 && x > .85) return {t: 'big', to: pick().k};
    return {t: 'throw', to: pick().k};
  }
  // everyone's moves land at once: ducks and walls first, then the throws
  function round(mine, pre){
    const r = R; if (r.done) return; r.stage = 'wait';
    const mv = r.ps.map(p => p.me ? mine : botMove(p)), lines = [];
    mv.forEach((m, k) => { if (m && m.t === 'wall'){ r.ps[k].wall = Math.min(2, r.ps[k].wall + 1); } });
    const name = p => p.me ? 'You' : esc(p.name), obj = p => p.me ? 'you' : esc(p.name);
    const fx = S.querySelector('#sbFx');
    mv.forEach((m, k) => { if (!m || (m.t !== 'throw' && m.t !== 'big')) return; const a = r.ps[k], b = r.ps[m.to]; if (!b || b.out) return;
      const big = m.t === 'big'; a.balls = Math.max(0, a.balls - (big ? 2 : 1));
      const [x1, y1] = POS[k], [x2, y2] = POS[m.to];
      fx.insertAdjacentHTML('beforeend', `<circle class="sb-ball" cx="${x1}" cy="${y1 - 50}" r="${big ? 20 : 12}" fill="#fff" stroke="#9fb8cc" stroke-width="3" style="--dx:${x2 - x1}px;--dy:${y2 - y1}px"/>`);
      const ducked = mv[m.to] && mv[m.to].t === 'duck' && !big;
      let res, hit = false;
      if (ducked) res = `${b.me ? 'you' : 'they'} ducked.`;
      else if (b.wall){ b.wall--; if (big){ b.hp--; hit = true; res = `it smashed ${b.me ? 'your' : 'their'} wall and hit!`; } else res = `${b.me ? 'your' : 'their'} wall took it.`; }
      else if (big || Math.random() < .85){ b.hp--; hit = true; res = 'splat!'; }
      else res = 'missed.';
      if (b.hp <= 0 && !b.out){ b.out = Date.now() + k; res += ` ${b.me ? 'You’re' : esc(b.name) + ' is'} out!`; }
      const line = `${name(a)} threw ${big ? 'a big one ' : ''}at ${obj(b)}: ${res}`;
      lines.push(a.me || b.me ? `<b class="${a.me === hit ? 'rc-good' : 'rc-bad'}">${line}</b>` : line); });
    mv.forEach((m, k) => { if (!m) return; const p = r.ps[k]; if (m.t === 'duck' && !mv.some(x => x && (x.t === 'throw' || x.t === 'big') && x.to === k)) lines.push(`${name(p)} ducked, but nobody threw at ${p.me ? 'you' : 'them'}.`); if (m.t === 'wall') lines.push(`${name(p)} built ${p.me ? 'your' : 'their'} wall up.`); });
    gmLater(() => { fx.innerHTML = ''; draw(); }, 600);
    if (!lines.length) lines.push('Nobody threw this round.');
    gbFeed(S, (pre ? pre + ' ' : '') + lines.join(' '));
    S.querySelector('#gbAns').innerHTML = '';
    const alive = r.ps.filter(p => !p.out);
    if (me().out || alive.length === 1){ gmLater(finish, 1400); return; }
    gbNext(S, 'Next round →');
  }
  function finish(){
    const r = R; if (r.done) return; r.done = true;
    // places: still standing first (most hearts), then by who lasted longest
    const ord = r.ps.slice().sort((a, b) => (a.out ? 1 : 0) - (b.out ? 1 : 0) || b.hp - a.hp || (b.out || 0) - (a.out || 0));
    const pl = ord.indexOf(me()) + 1;
    gmRec('snowball-fight', x => { if (pl === 1) x.wins = (x.wins || 0) + 1; });
    gbResult(S, r, {medal: gmOrd(pl), cls: 'p' + pl, title: pl === 1 ? 'Last one standing!' : `You came ${gmOrd(pl)}.`, sub: `${r.log.filter(l => l.ok).length} right out of ${r.log.length}`, again: 'Another round',
      list: ord.map(p => ({...p, note: p.out ? 'out' : `${p.hp} ♥ left`}))});
  }
  return {start, answer, act, next: ask};
})();

Object.assign(GM_HOW, {
  'showdown': 'You and another player get the same question. Whoever buzzes in first with the right answer takes the round. If they get it wrong, it’s your chance. First to the target number of rounds wins.',
  'monster-battle': 'The other player sends out a monster, and you pick yours: Fire beats Leaf, Leaf beats Water, Water beats Fire, and Rock has extra health. Each right answer gives you energy and a move: Strike, Guard, Heal (2 energy) or your monster’s own special (3 energy). Every 4 right answers your monster levels up and you pick a new move to learn. Wrong answers lose your move. Knock out their monster first.',
  'penalty-shootout': 'Five kicks each, then sudden death. On your kick, answer right to shoot, then pick a shot: a placed shot is always on target, a power shot can beat a good dive but sometimes flies over, and a chip down the middle scores if the keeper dives. The keeper learns your favorite spot, so mix it up. On their kick, answer right to get a dive. Each shooter has a favorite spot, so watch where they go.',
  'sumo-push': 'Each round you both pick a move at once: Charge beats Grip, Grip beats Sidestep, Sidestep beats Charge. Answer right to pick yours; a wrong answer leaves you flat-footed. The winning move pushes two steps. Charge costs 2 stamina and Grip costs 1; right answers refill it. Each wrestler has a favorite move, so watch what they do. Push them out of the ring to win.',
  'pirate-battle': 'Turn by turn: answer right to give an order. Fire your cannons (three right in a row makes a full broadside), use chain shot to tear their sails so they lose a turn, repair your hull (twice), or board them once their hull is under 40%. The weaker they are, the better your chance to capture the ship. A wrong answer loses your order. Then they take their turn.',
  'snowball-fight': 'Everyone moves at once each round. Answer right to make a snowball and pick a move: throw at someone, duck to dodge every normal throw, build your wall (each block stops a hit), or throw a big snowball that uses two, can’t be ducked and smashes a wall. A wrong answer loses your move. Three hits and you’re out. Last one standing wins.'});
/* ---- register, and route clicks ---- */
GM_LEN.showdown = [['First to 3', 3], ['First to 5', 5], ['First to 7', 7]];
GM_LEN['sumo-push'] = [['Small ring', 3], ['Normal ring', 4], ['Big ring', 6]];
Object.keys(GB).forEach(id => { GM_PLAYS[id] = () => GB[id]; if (!GM_LEN[id]) GM_LEN[id] = []; });
document.addEventListener('click', e => {
  if (!GMR || !GB[GMR.id] || !e.target.closest('#gmStage')) return;
  const g = GB[GMR.id];
  const a = e.target.closest('[data-gans]'); if (a){ g.answer(+a.dataset.gans); return; }
  const n = e.target.closest('[data-gnext]'); if (n){ n.remove(); g.next(); return; }
  const b = e.target.closest('[data-gb]'); if (b && g.act) g.act(b.dataset.gb, b);
});
