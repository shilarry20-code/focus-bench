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
   Monster battle: an arena. Your monster against another player's. Right answers attack; three in a row is a
   special attack for double damage. They attack whenever they answer right. First to knock the other out wins.
   ========================================================================================= */
const GB_MON = [
  (c => `<g><ellipse cx="0" cy="40" rx="60" ry="12" fill="rgba(0,0,0,.2)"/><path d="M-40 30 Q-60 -10 -30 -40 Q0 -60 30 -40 Q60 -10 40 30Z" fill="${c}" stroke="#2b1a10" stroke-width="5"/><path d="M-10 -52 L0 -80 L10 -52 M-30 -40 L-44 -62 L-20 -46" fill="#ffd34d" stroke="#2b1a10" stroke-width="4"/><circle cx="-14" cy="-14" r="9" fill="#fff" stroke="#2b1a10" stroke-width="3"/><circle cx="16" cy="-14" r="9" fill="#fff" stroke="#2b1a10" stroke-width="3"/><circle cx="-12" cy="-12" r="4" fill="#2b1a10"/><circle cx="18" cy="-12" r="4" fill="#2b1a10"/><path d="M-12 10 Q0 18 12 10" stroke="#2b1a10" stroke-width="4" fill="none"/></g>`),
  (c => `<g><ellipse cx="0" cy="40" rx="60" ry="12" fill="rgba(0,0,0,.2)"/><path d="M-50 36 Q-56 -50 0 -54 Q56 -50 50 36Z" fill="${c}" stroke="#12264f" stroke-width="5"/><circle cx="-16" cy="-10" r="11" fill="#fff" stroke="#12264f" stroke-width="3"/><circle cx="16" cy="-10" r="11" fill="#fff" stroke="#12264f" stroke-width="3"/><circle cx="-14" cy="-8" r="5" fill="#12264f"/><circle cx="18" cy="-8" r="5" fill="#12264f"/><path d="M-30 -40 Q-20 -30 -10 -44" stroke="#fff" stroke-width="4" fill="none" opacity=".6"/><path d="M-10 14 Q0 22 10 14" stroke="#12264f" stroke-width="4" fill="none"/></g>`),
  (c => `<g><ellipse cx="0" cy="40" rx="56" ry="12" fill="rgba(0,0,0,.2)"/><path d="M-18 -40 Q-30 -90 -10 -84 Q-4 -60 -6 -40 M18 -40 Q30 -90 10 -84 Q4 -60 6 -40" fill="${c}" stroke="#123d1f" stroke-width="4"/><ellipse cx="0" cy="0" rx="42" ry="40" fill="${c}" stroke="#123d1f" stroke-width="5"/><path d="M-30 -30 Q0 -60 30 -30 Q0 -40 -30 -30Z" fill="#7dc36b" stroke="#123d1f" stroke-width="3"/><circle cx="-14" cy="-4" r="7" fill="#123d1f"/><circle cx="14" cy="-4" r="7" fill="#123d1f"/><ellipse cx="0" cy="12" rx="6" ry="4" fill="#ff8fb1"/></g>`),
  (c => `<g><ellipse cx="0" cy="40" rx="64" ry="12" fill="rgba(0,0,0,.2)"/><path d="M-50 36 L-56 -10 L-30 -48 L20 -54 L54 -20 L50 36Z" fill="${c}" stroke="#3a3530" stroke-width="5" stroke-linejoin="round"/><path d="M-30 -48 L-10 -20 L20 -54 M54 -20 L10 0" stroke="#3a3530" stroke-width="3" fill="none"/><rect x="-26" y="-8" width="14" height="10" fill="#ffd34d" stroke="#3a3530" stroke-width="3"/><rect x="10" y="-8" width="14" height="10" fill="#ffd34d" stroke="#3a3530" stroke-width="3"/><path d="M-14 20 H14" stroke="#3a3530" stroke-width="5"/></g>`)];
const GB_MONC = ['#ff7a45', '#3b9be8', '#8fd36a', '#b8a99a'], GB_MONN = ['Emberclaw', 'Splashlet', 'Leafhop', 'Pebblor'];
GB['monster-battle'] = (() => {
  let R, S;
  const HP = 100;
  function start(r, st){
    R = r; S = st; r.op = gmBots(1)[0]; r.hp = [HP, HP]; r.streak = 0;
    const a = gbRand(0, 3); let b = gbRand(0, 3); if (b === a) b = (a + 1) % 4; r.mon = [a, b];
    gbFrame(st, `<svg class="rc-scene" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="mbSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd3ff"/><stop offset="1" stop-color="#e8f7ff"/></linearGradient></defs><rect width="1440" height="420" fill="url(#mbSky)"/><path d="M0 200 Q360 160 720 196 T1440 190 V420 H0Z" fill="#9bd86f"/>
      <ellipse cx="1040" cy="210" rx="200" ry="44" fill="#7cc35a" stroke="#5aa03c" stroke-width="5"/><ellipse cx="400" cy="360" rx="230" ry="50" fill="#7cc35a" stroke="#5aa03c" stroke-width="5"/>
      <g id="mbB" transform="translate(1040 160) scale(1.1)"><g class="gb-mon">${GB_MON[b](GB_MONC[b])}</g></g><g id="mbA" transform="translate(400 300) scale(1.4) scale(-1 1)"><g class="gb-mon">${GB_MON[a](GB_MONC[a])}</g></g><g id="mbFx"></g></svg>
      <div class="gb-mb-box them"><b>${esc(r.op.name)}’s ${GB_MONN[b]}</b><span id="mbHpB"></span></div><div class="gb-mb-box you"><b>Your ${GB_MONN[a]}</b><span id="mbHpA"></span></div>`, '← Run away', '', gmVs(r.op));
    draw(); gbAsk(r, st); gbFeed(st, `Right answers attack. Three in a row is a special attack for double damage.`);
    gmLater(opTurn, gmBotDelay(r.op) + 1500);
    gmEvery(() => { if (gbTimer(R, S, 20)) answer(-1); }, 250);
  }
  function draw(){ const r = R;
    S.querySelector('#mbHpA').innerHTML = `${gbBar(r.hp[0], HP, r.hp[0] > 30 ? '#3fae5c' : '#e5383b')}<small>${Math.max(0, r.hp[0])} / ${HP}</small>`;
    S.querySelector('#mbHpB').innerHTML = `${gbBar(r.hp[1], HP, r.hp[1] > 30 ? '#3fae5c' : '#e5383b')}<small>${Math.max(0, r.hp[1])} / ${HP}</small>`;
    gmVsSet(0, `<b>${Math.max(0, r.hp[0])}</b> HP`); gmVsSet(1, `<b>${Math.max(0, r.hp[1])}</b> HP`);
    gbMeter(S, `<span class="rc-bars">${[0, 1, 2].map(k => `<i class="${k < r.streak ? 'on' : ''}"></i>`).join('')}</span><span>${r.streak >= 2 ? 'Next right answer is a special!' : `${3 - r.streak} more for a special`}</span>`); }
  function hit(who, dmg, special){
    const r = R, el = S.querySelector(who ? '#mbB .gb-mon' : '#mbA .gb-mon'), fx = S.querySelector('#mbFx');
    r.hp[who] -= dmg; el.classList.remove('hit'); void el.getBoundingClientRect(); el.classList.add('hit');
    const [x, y] = who ? [1040, 90] : [400, 220];
    fx.innerHTML = `<g class="gb-pop" transform="translate(${x} ${y})"><path d="M0 -40 L12 -12 L42 -10 L18 8 L26 38 L0 20 L-26 38 L-18 8 L-42 -10 L-12 -12Z" fill="${special ? '#ffd34d' : '#fff'}" stroke="#e5383b" stroke-width="4"/><text y="8" text-anchor="middle" font-family="'Archivo Black', sans-serif" font-size="22" fill="#b3362f">-${dmg}</text></g>`;
    draw();
    if (r.hp[who] <= 0) gmLater(() => finish(who === 1), 900);
  }
  function answer(i){
    const r = R; if (r.locked || r.done) return;
    const ok = gbMark(r, S, i);
    if (ok){ r.streak++; const sp = r.streak >= 3, d = gbRand(14, 22) * (sp ? 2 : 1); if (sp){ r.streak = 0; gmEvent(S, {icon: 'burst', kicker: 'Three in a row', title: 'Special attack!', tone: 'gold', text: `Double damage: <b>${d}</b>`, ms: 1200}); } hit(1, d, sp); gbFeed(S, `${sp ? '<b class="rc-good">Special attack!</b> ' : ''}${gmFeedHtml(r.q, i)} Your ${GB_MONN[r.mon[0]]} hits for ${d}.`); if (!r.done && r.hp[1] > 0) gmLater(() => gbAsk(R, S), 1100); }
    else { r.streak = 0; draw(); gbFeed(S, gmFeedHtml(r.q, i) + ' Your attack missed.'); gbNext(S); }
  }
  function opTurn(){
    const r = R; if (r.done) return;
    if (Math.random() < r.op.acc){ const d = gbRand(12, 20); hit(0, d); gbFeed(S, `<b class="rc-bad">${esc(r.op.name)}’s ${GB_MONN[r.mon[1]]} attacks for ${d}!</b>`); }
    if (!r.done && r.hp[0] > 0) gmLater(opTurn, gmBotDelay(r.op) * 1.2);
  }
  function finish(won){
    const r = R; if (r.done) return; r.done = true;
    gmRec('monster-battle', x => { if (won) x.wins = (x.wins || 0) + 1; });
    gbResult(S, r, {medal: won ? '★' : '2', cls: won ? 'p1' : 'p2', title: won ? `Your ${GB_MONN[r.mon[0]]} wins!` : `${esc(r.op.name)}’s ${GB_MONN[r.mon[1]]} wins.`, sub: `${r.log.filter(l => l.ok).length} right out of ${r.log.length}`, again: 'Battle again'});
  }
  return {start, answer, next: () => gbAsk(R, S)};
})();

/* =========================================================================================
   Penalty shootout: a stadium at night. Five kicks each, then sudden death. On your kick, answer right to shoot,
   then pick a corner; the keeper guesses. On their kick, answer right to get a dive, then guess their corner.
   ========================================================================================= */
GB['penalty-shootout'] = (() => {
  let R, S;
  const SPOT = {L: [520, 200], M: [720, 190], R: [920, 200]};
  const scene = () => `<svg class="rc-scene" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="1440" height="420" fill="#0b1630"/>
    <g fill="#fff8d6">${[160, 400, 1040, 1280].map(x => `<rect x="${x - 50}" y="10" width="100" height="26" rx="4"/>`).join('')}</g><path d="M110 36 L0 300 M490 36 L400 300 M990 36 L1080 300 M1330 36 L1440 300" stroke="rgba(255,248,214,.06)" stroke-width="80"/>
    <g fill="#26385f">${Array.from({length: 60}, (_, k) => `<circle cx="${(k * 24) % 1440 + 12}" cy="${70 + Math.floor(k / 60) * 20}" r="9"/>`).join('')}</g><rect y="60" width="1440" height="40" fill="#1a2747"/>
    <rect y="100" width="1440" height="320" fill="#2f8a3a"/>${Array.from({length: 8}, (_, k) => `<rect y="${100 + k * 40}" width="1440" height="20" fill="#34953f"/>`).join('')}
    <g stroke="#fff" stroke-width="6" fill="none"><path d="M460 110 H980 V270 H460Z" fill="rgba(255,255,255,.08)"/><path d="M300 300 H1140"/></g>
    <g stroke="rgba(255,255,255,.35)" stroke-width="2">${Array.from({length: 26}, (_, k) => `<path d="M${470 + k * 20} 116 V264"/>`).join('')}${Array.from({length: 8}, (_, k) => `<path d="M466 ${120 + k * 20} H974"/>`).join('')}</g>
    <g id="psK" style="transition:transform .45s" transform="translate(720 0)"><rect x="-22" y="190" width="44" height="54" rx="12" fill="#ffd34d" stroke="#1b1d24" stroke-width="3"/><circle cx="0" cy="176" r="15" fill="#f1c7a0" stroke="#1b1d24" stroke-width="3"/><path d="M-22 200 L-50 180 M22 200 L50 180" stroke="#ffd34d" stroke-width="10" stroke-linecap="round"/><path d="M-12 244 V268 M12 244 V268" stroke="#1b1d24" stroke-width="8"/></g>
    <g id="psBall" style="transition:transform .5s cubic-bezier(.2,.8,.3,1)" transform="translate(720 360)"><circle r="16" fill="#fff" stroke="#1b1d24" stroke-width="3"/><path d="M0 -8 l7 5 -3 8 h-8 l-3 -8z" fill="#1b1d24"/></g>
    <g id="psScore" font-family="Orbitron, monospace" font-weight="800"></g></svg>`;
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
    S.querySelector('#gbAns').innerHTML = ['L', 'M', 'R'].map(k => `<button class="rc-a ps-pick" data-gb="${k}"><span class="rc-k">${k === 'L' ? '↖' : k === 'M' ? '↑' : '↗'}</span><span>${r.mine ? 'Shoot' : 'Dive'} ${k === 'L' ? 'left' : k === 'M' ? 'middle' : 'right'}</span></button>`).join('');
    gbFeed(S, gmFeedHtml(r.q, i) + (r.mine ? ' Now pick your corner.' : ' Now guess where they’ll shoot.'));
    }, 900);
  }
  function act(k){
    const r = R; if (r.stage !== 'pick') return; r.stage = 'go';
    const other = ['L', 'M', 'R'][gbRand(0, 2)];
    if (r.mine) kick(k, other); else kick(other, k);
  }
  // shot: where the ball goes (null = wide); dive: where the keeper goes (null = no dive)
  function kick(shot, dive){
    const r = R, who = r.mine ? 0 : 1;
    let goal;
    if (r.mine) goal = !!shot && shot !== dive;
    else { const onTarget = Math.random() < .55 + r.op.acc * .4; if (!onTarget) shot = null; dive = dive || null; goal = !!shot && shot !== dive; }
    if (!r.mine && !shot) dive = dive || 'M';
    if (r.mine && !shot) dive = ['L', 'M', 'R'][gbRand(0, 2)];
    S.querySelector('#gbAns').innerHTML = '';
    const [bx, by] = shot ? SPOT[shot] : [1100, 120];
    S.querySelector('#psBall').setAttribute('transform', `translate(${bx} ${by})`);
    if (dive) S.querySelector('#psK').setAttribute('transform', `translate(${SPOT[dive][0]} 0)`);
    r.kicks.push({who, goal});
    gmLater(() => {
      board();
      const msg = r.mine ? (goal ? '<b class="rc-good">GOAL!</b>' : shot ? '<b class="rc-bad">Saved by the keeper.</b>' : '<b class="rc-bad">Wide!</b>') : (goal ? `<b class="rc-bad">${esc(r.op.name)} scores.</b>` : shot ? '<b class="rc-good">You saved it!</b>' : `<b class="rc-good">${esc(r.op.name)} misses the target!</b>`);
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
   Sumo push: a ring under paper lanterns. Each right answer pushes the other player back a step; three in a row is
   a giant shove (two steps). Their right answers push you back. Push them out of the ring.
   ========================================================================================= */
GB['sumo-push'] = (() => {
  let R, S;
  const wrestler = (c, flip) => `<g transform="${flip ? 'scale(-1 1)' : ''}"><ellipse cx="0" cy="60" rx="46" ry="10" fill="rgba(0,0,0,.25)"/><path d="M-30 50 V20 M18 50 V22" stroke="#f1c7a0" stroke-width="20" stroke-linecap="round"/><ellipse cx="-4" cy="-6" rx="48" ry="44" fill="#f1c7a0" stroke="#7a4a2a" stroke-width="3"/><path d="M-50 10 Q-4 30 42 10 L40 26 Q-4 44 -48 26Z" fill="${c}"/><circle cx="30" cy="-50" r="20" fill="#f1c7a0" stroke="#7a4a2a" stroke-width="3"/><path d="M14 -64 Q30 -80 44 -64" fill="#1b1b1f"/><circle cx="30" cy="-76" r="8" fill="#1b1b1f"/><circle cx="38" cy="-50" r="3" fill="#1b1b1f"/><path d="M40 -8 L70 -20" stroke="#f1c7a0" stroke-width="16" stroke-linecap="round"/></g>`;
  function start(r, st){
    R = r; S = st; r.op = gmBots(1)[0]; r.pos = 0; r.streak = 0; r.pushes = [0, 0];
    gbFrame(st, `<svg class="rc-scene" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="1440" height="420" fill="#2b1a12"/><path d="M0 0 H1440 V70 H0Z" fill="#5a2a1a"/><path d="M120 70 H1320 L1260 120 H180Z" fill="#7a3a22"/>
      ${Array.from({length: 7}, (_, k) => `<g transform="translate(${190 + k * 180} 140)"><path d="M0 -40 V-20" stroke="#2b1a12" stroke-width="3"/><ellipse cx="0" cy="0" rx="26" ry="32" fill="#ff8a3d" stroke="#b3362f" stroke-width="3"/><path d="M-26 -6 H26 M-24 8 H24" stroke="#b3362f" stroke-width="2"/><ellipse cx="0" cy="0" rx="40" ry="44" fill="#ffb35a" opacity=".15"/></g>`).join('')}
      <path d="M160 330 L260 250 H1180 L1280 330Z" fill="#d9b98a"/><path d="M160 330 H1280 V360 H160Z" fill="#b8925e"/><ellipse cx="720" cy="290" rx="360" ry="34" fill="none" stroke="#e9dcb8" stroke-width="10"/><ellipse cx="720" cy="290" rx="360" ry="34" fill="none" stroke="#8a6a3a" stroke-width="3" stroke-dasharray="4 8"/>
      <path d="M700 270 V310 M740 270 V310" stroke="#fff" stroke-width="5"/>
      <g id="smPair" style="transition:transform .5s cubic-bezier(.3,1.4,.5,1)"><g transform="translate(640 230)">${wrestler('#2f54d6')}</g><g transform="translate(800 230)">${wrestler('#b3362f', true)}</g></g></svg>`, '← Leave the ring', '', gmVs(r.op, ['<b>0</b> pushes', '<b>0</b> pushes']));
    draw(); gbAsk(r, st); gbFeed(st, `Push ${esc(r.op.name)} out of the ring (${r.len} steps). Three right in a row is a giant shove.`);
    gmLater(opTurn, gmBotDelay(r.op) + 900);
    r.end = Date.now() + 150000;
    gmEvery(() => { const R0 = R; if (R0.done) return; if (gbTimer(R0, S, 15)) answer(-1); const left = Math.max(0, (R0.end - Date.now()) / 1000); const c = S.querySelector('#gbChips'); c.innerHTML = gbChip(gmClock(left), 'left'); if (!left) finish(R0.pos > 0 ? true : R0.pos < 0 ? false : null); }, 250);
  }
  function draw(){ const r = R; S.querySelector('#smPair').style.transform = `translateX(${r.pos * 300 / r.len}px)`;
    gbMeter(S, `<span>You</span><span class="rc-bars">${Array.from({length: r.len * 2 + 1}, (_, k) => `<i class="${k - r.len === r.pos ? 'on' : ''}"></i>`).join('')}</span><span>${esc(r.op.name)}</span>`); }
  function push(d){ const r = R; r.pushes[d > 0 ? 0 : 1]++; gmVsSet(0, `<b>${r.pushes[0]}</b> push${r.pushes[0] === 1 ? '' : 'es'}`); gmVsSet(1, `<b>${r.pushes[1]}</b> push${r.pushes[1] === 1 ? '' : 'es'}`); r.pos = Math.max(-r.len, Math.min(r.len, r.pos + d)); draw(); if (Math.abs(r.pos) >= r.len) gmLater(() => finish(r.pos > 0), 700); }
  function answer(i){
    const r = R; if (r.locked || r.done) return;
    const ok = gbMark(r, S, i);
    if (ok){ r.streak++; const big = r.streak >= 3; if (big){ r.streak = 0; gmEvent(S, {icon: 'boot', kicker: 'Three in a row', title: 'Giant shove!', tone: 'gold', text: 'Two steps toward the edge.', ms: 1200}); } push(big ? 2 : 1); gbFeed(S, (big ? '<b class="rc-good">Giant shove!</b> ' : '') + gmFeedHtml(r.q, i)); if (!r.done) gmLater(() => { if (!R.done) gbAsk(R, S); }, 1000); }
    else { r.streak = 0; gbFeed(S, gmFeedHtml(r.q, i)); gbNext(S); }
  }
  function opTurn(){ const r = R; if (r.done) return; if (Math.random() < r.op.acc){ push(-1); gbFeed(S, `<b class="rc-bad">${esc(r.op.name)} pushes you back!</b>`); } gmLater(opTurn, gmBotDelay(r.op) * 1.1); }
  function finish(won){
    const r = R; if (r.done) return; r.done = true;
    gmRec('sumo-push', x => { if (won) x.wins = (x.wins || 0) + 1; });
    gbResult(S, r, {medal: won ? '★' : won === null ? '=' : '2', cls: won ? 'p1' : 'p2', title: won ? `You pushed ${esc(r.op.name)} out!` : won === null ? 'Time! A draw.' : `${esc(r.op.name)} pushed you out.`, sub: `${r.log.filter(l => l.ok).length} right out of ${r.log.length}`, again: 'Rematch'});
  }
  return {start, answer, next: () => gbAsk(R, S)};
})();

/* =========================================================================================
   Pirate battle: two ships at sea. Right answers fire your cannons; three in a row is a full broadside (double).
   Their right answers fire back. First ship to sink loses.
   ========================================================================================= */
GB['pirate-battle'] = (() => {
  let R, S;
  const HULL = 100;
  const ship = (c, sail, flip) => `<g transform="${flip ? 'scale(-1 1)' : ''}"><path d="M-120 20 H120 L96 70 H-96Z" fill="${c}" stroke="#2b1a10" stroke-width="4"/><path d="M-120 20 H120" stroke="#e9c27a" stroke-width="6"/>${[-70, -30, 10, 50].map(x => `<circle cx="${x}" cy="40" r="7" fill="#1b1b1f"/>`).join('')}<path d="M-10 20 V-140 M50 20 V-100" stroke="#5a3a1a" stroke-width="7"/><path d="M-10 -130 Q40 -100 -10 -20Z" fill="${sail}" stroke="#bfae8a" stroke-width="3"/><path d="M-10 -130 Q-70 -100 -10 -20Z" fill="${sail}" stroke="#bfae8a" stroke-width="3"/><path d="M50 -94 Q86 -70 50 -24Z" fill="${sail}" stroke="#bfae8a" stroke-width="3"/><path d="M-10 -140 L30 -150 L-10 -160Z" fill="#1b1b1f"/></g>`;
  function start(r, st){
    R = r; S = st; r.op = gmBots(1)[0]; r.hull = [HULL, HULL]; r.streak = 0;
    gbFrame(st, `<svg class="rc-scene" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="pbSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6b26b"/><stop offset="1" stop-color="#ffe2b8"/></linearGradient></defs><rect width="1440" height="420" fill="url(#pbSky)"/><circle cx="720" cy="210" r="70" fill="#ffd38a"/>
      <rect y="250" width="1440" height="170" fill="#1e5f8a"/><g stroke="#4f9ac8" stroke-width="4" fill="none" opacity=".7">${Array.from({length: 14}, (_, k) => `<path d="M${(k * 211) % 1400} ${270 + (k * 37) % 140} q20 -10 40 0 q20 10 40 0"/>`).join('')}</g>
      <g transform="translate(330 250)"><g id="pbA" class="gb-ship">${ship('#7a4a2a', '#fbf4e4')}</g></g><g transform="translate(1110 250)"><g id="pbB" class="gb-ship">${ship('#3a2a1a', '#2b2b30', true)}</g></g><g id="pbFx"></g></svg>
      <div class="gb-mb-box them pbt"><b>${esc(r.op.name)}’s ship</b><span id="pbHB"></span></div><div class="gb-mb-box you pb"><b>Your ship</b><span id="pbHA"></span></div>`, '← Abandon ship', '', gmVs(r.op));
    draw(); gbAsk(r, st); gbFeed(st, 'Right answers fire your cannons. Three in a row is a full broadside.');
    gmLater(opTurn, gmBotDelay(r.op) + 1500);
    gmEvery(() => { if (gbTimer(R, S, 20)) answer(-1); }, 250);
  }
  function draw(){ const r = R;
    gmVsSet(0, `<b>${Math.max(0, r.hull[0])}%</b> hull`); gmVsSet(1, `<b>${Math.max(0, r.hull[1])}%</b> hull`);
    S.querySelector('#pbHA').innerHTML = `${gbBar(r.hull[0], HULL, '#c98a4b')}<small>${Math.max(0, r.hull[0])}%</small>`; S.querySelector('#pbHB').innerHTML = `${gbBar(r.hull[1], HULL, '#c98a4b')}<small>${Math.max(0, r.hull[1])}%</small>`;
    gbMeter(S, `<span class="rc-bars">${[0, 1, 2].map(k => `<i class="${k < r.streak ? 'on' : ''}"></i>`).join('')}</span><span>${r.streak >= 2 ? 'Broadside ready!' : `${3 - r.streak} more for a broadside`}</span>`); }
  function fire(who, dmg){
    const r = R, [x1, x2] = who ? [400, 1060] : [1040, 380], fx = S.querySelector('#pbFx');
    fx.innerHTML = `<circle class="gb-ball" cx="${x1}" cy="290" r="10" fill="#1b1b1f" style="--dx:${x2 - x1}px"/>`;
    gmLater(() => { r.hull[who] -= dmg; fx.innerHTML = `<g class="gb-pop" transform="translate(${x2} 250)"><circle r="40" fill="#ff9a3d" opacity=".8"/><circle r="24" fill="#ffe27a"/><text y="-50" text-anchor="middle" font-family="'Archivo Black', sans-serif" font-size="24" fill="#b3362f">-${dmg}</text></g>`; draw();
      const sh = S.querySelector(who ? '#pbB' : '#pbA'); sh.classList.remove('hit'); void sh.getBoundingClientRect(); sh.classList.add('hit');
      if (r.hull[who] <= 0){ sh.classList.add('sink'); gmLater(() => finish(who === 1), 1100); } }, 550);
  }
  function answer(i){
    const r = R; if (r.locked || r.done) return;
    const ok = gbMark(r, S, i);
    if (ok){ r.streak++; const b = r.streak >= 3, d = gbRand(14, 22) * (b ? 2 : 1); if (b){ r.streak = 0; gmEvent(S, {icon: 'cannon', kicker: 'Three in a row', title: 'Full broadside!', tone: 'gold', text: `Every cannon fires: <b>${d} damage</b>`, ms: 1200}); } fire(1, d); gbFeed(S, (b ? '<b class="rc-good">Full broadside!</b> ' : '') + gmFeedHtml(r.q, i)); gmLater(() => { if (!R.done && R.hull[1] > 0) gbAsk(R, S); }, 1300); }
    else { r.streak = 0; draw(); gbFeed(S, gmFeedHtml(r.q, i) + ' Your cannons misfire.'); gbNext(S); }
  }
  function opTurn(){ const r = R; if (r.done) return; if (Math.random() < r.op.acc){ const d = gbRand(12, 20); fire(0, d); gbFeed(S, `<b class="rc-bad">${esc(r.op.name)} fires! -${d}</b>`); } if (!r.done) gmLater(opTurn, gmBotDelay(r.op) * 1.2); }
  function finish(won){
    const r = R; if (r.done) return; r.done = true;
    gmRec('pirate-battle', x => { if (won) x.wins = (x.wins || 0) + 1; });
    gbResult(S, r, {medal: won ? '★' : '2', cls: won ? 'p1' : 'p2', title: won ? 'You sank their ship!' : 'Your ship went down.', sub: `${r.log.filter(l => l.ok).length} right out of ${r.log.length}`, again: 'Set sail again'});
  }
  return {start, answer, next: () => gbAsk(R, S)};
})();

/* =========================================================================================
   Snowball fight: four snow forts. Right answers make snowballs; tap a fort to throw one (they don't always hit).
   Everyone has three hearts. Last one standing wins.
   ========================================================================================= */
GB['snowball-fight'] = (() => {
  let R, S;
  const POS = [[720, 330], [260, 170], [720, 110], [1180, 170]];
  const fort = (p, k) => `<g transform="translate(${POS[k][0]} ${POS[k][1]})"><path d="M-90 40 Q-96 -10 -70 -14 H70 Q96 -10 90 40Z" fill="#fff" stroke="#bcd0e0" stroke-width="4"/>${[-60, -20, 20, 60].map(x => `<rect x="${x - 14}" y="-30" width="28" height="22" rx="6" fill="#fff" stroke="#bcd0e0" stroke-width="3"/>`).join('')}<g class="gb-kid"><circle cx="0" cy="-44" r="18" fill="#f1c7a0" stroke="#1d3557" stroke-width="3"/><path d="M-20 -52 Q0 -80 20 -52Z" fill="${['#2f7de1', '#e5383b', '#7dc36b', '#ffd34d'][k]}"/><circle cx="0" cy="-74" r="6" fill="#fff"/></g></g>`;
  function start(r, st){
    R = r; S = st; const bots = gmBots(3);
    r.ps = [{me: true, name: 'You'}, ...bots].map((p, k) => ({...p, k, hp: 3, balls: 0, out: 0}));
    gbFrame(st, `<svg class="rc-scene" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="1440" height="420" fill="#eaf4fb"/><path d="M0 120 Q360 80 720 110 T1440 100 V0 H0Z" fill="#cfe6f7"/>${Array.from({length: 40}, (_, k) => `<circle cx="${(k * 137) % 1440}" cy="${(k * 89) % 420}" r="${2 + k % 3}" fill="#fff"/>`).join('')}
      ${[[80, 300], [1360, 320], [480, 60], [960, 60]].map(([x, y]) => `<g transform="translate(${x} ${y})"><path d="M0 -60 L30 0 H-30Z M0 -36 L38 28 H-38Z" fill="#3d7a5a"/><path d="M0 -60 L12 -36 H-12Z" fill="#fff"/></g>`).join('')}
      ${r.ps.map(fort).join('')}<g id="sbFx"></g></svg>
      <div class="sb-tags">${r.ps.map((p, k) => `<button class="sb-tag" data-gb="t${k}" style="left:${POS[k][0] / 14.4}%;top:${(POS[k][1] + 52) / 4.2}%" ${p.me ? 'disabled' : ''}><b>${p.me ? 'You' : esc(p.name)}</b><span class="sb-hp" id="sbH${k}"></span></button>`).join('')}</div>`, '← Head inside');
    draw(); gbAsk(r, st); gbFeed(st, 'Right answers make snowballs. Then tap another player’s fort to throw one. Three hits and you’re out.');
    r.ps.forEach(p => { if (!p.me) gmLater(() => botTurn(p), gmBotDelay(p) + 1200); });
    gmEvery(() => { if (gbTimer(R, S, 18)) answer(-1); }, 250);
  }
  const me = () => R.ps[0];
  function draw(){
    const r = R;
    r.ps.forEach((p, k) => { S.querySelector('#sbH' + k).innerHTML = p.out ? 'out' : '♥'.repeat(p.hp); S.querySelector(`[data-gb="t${k}"]`).classList.toggle('out', !!p.out); S.querySelector(`[data-gb="t${k}"]`).classList.toggle('aim', !p.me && !p.out && me().balls > 0); });
    gbMeter(S, `<span>Snowballs</span><span class="sb-balls">${'●'.repeat(me().balls) || '–'}</span>`);
  }
  function throwAt(from, to){
    const r = R, a = r.ps[from], b = r.ps[to], hit = Math.random() < (a.me ? .75 : .65);
    a.balls = Math.max(0, a.balls - 1);
    const [x1, y1] = POS[from], [x2, y2] = POS[to], fx = S.querySelector('#sbFx');
    fx.insertAdjacentHTML('beforeend', `<circle class="sb-ball" cx="${x1}" cy="${y1 - 50}" r="12" fill="#fff" stroke="#9fb8cc" stroke-width="3" style="--dx:${x2 - x1}px;--dy:${y2 - y1}px"/>`);
    gmLater(() => { fx.innerHTML = '';
      if (hit && !b.out){ b.hp--; if (b.hp <= 0){ b.out = Date.now(); } }
      draw();
      const msg = `${a.me ? 'You' : esc(a.name)} threw at ${b.me ? 'you' : esc(b.name)}: ${hit ? '<b>splat!</b>' : 'missed.'}${b.out && hit ? ` ${b.me ? 'You’re' : esc(b.name) + ' is'} out!` : ''}`;
      gbFeed(S, a.me || b.me ? `<b class="${a.me === hit ? 'rc-good' : 'rc-bad'}">${msg}</b>` : msg);
      const alive = r.ps.filter(p => !p.out);
      if (me().out || alive.length === 1) gmLater(finish, 900);
    }, 500);
  }
  function botTurn(p){
    const r = R; if (r.done || p.out) return;
    if (Math.random() < p.acc){ p.balls++;
      const targets = r.ps.filter(q => q !== p && !q.out);
      // a little more likely to aim at you or whoever has the most hearts
      const t = targets.sort((a, b) => (b.me ? 1 : 0) + b.hp * .3 - (a.me ? 1 : 0) - a.hp * .3 + Math.random() - .5)[0];
      if (t) throwAt(p.k, t.k); }
    gmLater(() => botTurn(p), gmBotDelay(p) * 1.3);
  }
  function answer(i){
    const r = R; if (r.locked || r.done || me().out) return;
    const ok = gbMark(r, S, i);
    if (ok){ me().balls++; draw(); gbFeed(S, gmFeedHtml(r.q, i) + ' You made a snowball. Tap a fort to throw it!'); gmLater(() => { if (!R.done && !me().out) gbAsk(R, S); }, 900); }
    else { gbFeed(S, gmFeedHtml(r.q, i)); gbNext(S); }
  }
  function act(a){ const r = R; if (r.done || me().out || !me().balls) return; const k = +a.slice(1); if (r.ps[k].out || k === 0) return; throwAt(0, k); }
  function finish(){
    const r = R; if (r.done) return; r.done = true;
    // places: still standing first (most hearts), then by who lasted longest
    const ord = r.ps.slice().sort((a, b) => (a.out ? 1 : 0) - (b.out ? 1 : 0) || b.hp - a.hp || (b.out || 0) - (a.out || 0));
    const pl = ord.indexOf(me()) + 1;
    gmRec('snowball-fight', x => { if (pl === 1) x.wins = (x.wins || 0) + 1; });
    gbResult(S, r, {medal: gmOrd(pl), cls: 'p' + pl, title: pl === 1 ? 'Last one standing!' : `You came ${gmOrd(pl)}.`, sub: `${r.log.filter(l => l.ok).length} right out of ${r.log.length}`, again: 'Another round',
      list: ord.map(p => ({...p, note: p.out ? 'out' : `${p.hp} ♥ left`}))});
  }
  return {start, answer, act, next: () => gbAsk(R, S)};
})();

Object.assign(GM_HOW, {
  'showdown': 'You and another player get the same question. Whoever buzzes in first with the right answer takes the round. If they get it wrong, it’s your chance. First to the target number of rounds wins.',
  'monster-battle': 'You each get a monster with 100 health. Every right answer attacks; three right in a row is a special attack for double damage. They attack whenever they answer right. Knock out their monster first.',
  'penalty-shootout': 'Five kicks each, then sudden death. On your kick, answer right to shoot, then pick a corner (the keeper guesses). On their kick, answer right to get a dive, then guess where they’ll shoot.',
  'sumo-push': 'Each right answer pushes the other player a step toward the edge; three in a row is a giant shove. Their right answers push you back. Push them out of the ring before the time runs out.',
  'pirate-battle': 'Each right answer fires your cannons; three in a row is a full broadside for double damage. They fire back whenever they answer right. Sink their ship first.',
  'snowball-fight': 'Right answers make snowballs. Tap another player’s fort to throw one (they don’t always hit). Everyone has three hearts. Last one standing wins.'});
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
