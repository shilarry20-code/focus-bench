/* ---------- Rocket race: the workshop, then a real-time climb to the moon ----------
   The workshop: answer 8 questions at your own pace. Each right answer earns credits (100, then 150, 200 and 250 while
   the streak lasts). Spend them on four parts, each in three levels that look different on the rocket:
   engine (cruising speed), boosters (how hard a boost pushes, and how fast you climb off the pad), fuel tank (how many
   boosts you can store) and fins and hull (steering, and how much a hit slows you). Better parts are heavier, and a heavy
   rocket is slow off the pad and slow to speed back up. The three rivals earn credits and build their own rockets too.
   The race runs in real time, but no question has a clock: your rocket cruises at its own speed while you think.
   A right answer stores a boost (or fires it at once when the tank is full); you fire stored boosts when you choose.
   A wrong answer stores no boost and makes the engine sputter for a few seconds, the same every time. You steer between three lanes to dodge weather balloons, lightning, asteroids and old satellites, and
   to fly through boost rings and boost cells. Four zones each favour a part: the launch (boosters), the storm layer
   (fins), the asteroid belt (engine) and the moon approach. First rocket to dock at the moon station wins. */
const GM_ROCKET = (() => {
  const W = 1200, H = 560, RY = 440, PX = 3.4, LX = [480, 600, 720], NQ = 8, BOOST_T = 2.5;
  const COLS = ['#ff7a45', '#3be0ff', '#7dc36b', '#ffd34d', '#b9a7ff', '#ff5d8f'];
  const CNAME = ['Ember orange', 'Ice blue', 'Fern green', 'Solar yellow', 'Lilac', 'Rose'];
  const SLOTS = [
    {k: 'eng', n: 'Engine', stat: 'Top speed', lv: ['Spark engine', 'Comet engine', 'Nova engine'], tip: ['Cruises at 11 km/s', 'Cruises at 12.5 km/s', 'Cruises at 14 km/s']},
    {k: 'bst', n: 'Boosters', stat: 'Thrust', lv: ['Puff boosters', 'Kick boosters', 'Thunder boosters'], tip: ['A boost adds 6 km/s', 'A boost adds 9 km/s, and you climb off the pad faster', 'A boost adds 12 km/s, and you climb off the pad fastest']},
    {k: 'tank', n: 'Fuel tank', stat: 'Boost tank', lv: ['Small tank', 'Long tank', 'Mega tank'], tip: ['Stores 2 boosts', 'Stores 3 boosts', 'Stores 4 boosts']},
    {k: 'fin', n: 'Fins and hull', stat: 'Steering', lv: ['Light fins', 'Swept fins', 'Armored fins'], tip: ['Slow steering, and a hit costs half your speed', 'Quicker steering, and a hit costs 40% of your speed', 'Quickest steering, and a hit costs a quarter of your speed']},
  ];
  const PRICE = [0, 250, 550];
  const CRUISE = [11, 12.5, 14], BONUS = [6, 9, 12], CAP = [2, 3, 4], KEEP = [.5, .6, .75], STEER = [.42, .3, .2];
  const ZONES = [
    {n: 'Launch', tip: 'Boosters count most here. Heavy rockets climb off the pad slowly.'},
    {n: 'Storm layer', tip: 'Fins count most here. Steer around the lightning while the wind holds you back.'},
    {n: 'Asteroid belt', tip: 'Your engine’s top speed counts most on this long stretch.'},
    {n: 'Moon approach', tip: 'Dock at the moon station to win.'},
  ];
  const PLANS = [['eng', 'bst', 'tank', 'fin'], ['bst', 'tank', 'eng', 'fin'], ['fin', 'eng', 'tank', 'bst']];
  let R0, ST, $;
  const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
  const f0 = n => n.toFixed(0), f1 = n => n.toFixed(1);
  const me = () => R0.ps.find(p => p.me);
  const mass = k => k.eng + k.bst + k.tank + k.fin;
  const zoneOf = (d, D) => { const f = d / D; return f >= .8 ? 3 : f >= .4 ? 2 : f >= .15 ? 1 : 0; };
  const zoneAt = d => zoneOf(d, R0.D);
  const laneOf = p => Math.max(0, Math.min(2, Math.round((p.x - LX[0]) / 120)));
  const short = n => String(n).split(' ')[0].slice(0, 9);
  function feed(h){ const f = $('#rcFeed'); if (f) f.innerHTML = h; }

  /* ---- the rocket, built from its four parts (pointing up, centred near its middle) ---- */
  const flame = (x, y, s) => `<g class="rk-fl"><path d="M${f1(x - 6.5 * s)} ${f1(y)} Q${f1(x - 5 * s)} ${f1(y + 18 * s)} ${f1(x)} ${f1(y + 32 * s)} Q${f1(x + 5 * s)} ${f1(y + 18 * s)} ${f1(x + 6.5 * s)} ${f1(y)}Z" fill="#ff6a3d"/><path d="M${f1(x - 3.5 * s)} ${f1(y)} Q${f1(x - 2.5 * s)} ${f1(y + 12 * s)} ${f1(x)} ${f1(y + 21 * s)} Q${f1(x + 2.5 * s)} ${f1(y + 12 * s)} ${f1(x + 3.5 * s)} ${f1(y)}Z" fill="#ffd166"/></g>`;
  function rocketArt(k, c){
    const K = '#2b2f3a', sk = `stroke="${K}" stroke-width="3" stroke-linejoin="round"`;
    const mir = s => `${s}<g transform="scale(-1 1)">${s}</g>`;
    const yT = -20 - 12 * (k.tank - 1);
    const eng = [
      `${flame(0, 42, .95)}<path d="M-8 33 H8 L10 42 H-10Z" fill="#5b616b" ${sk}/>`,
      `${flame(0, 45, 1.25)}<path d="M-10 33 H10 L14 45 H-14Z" fill="#5b616b" ${sk}/><path d="M-12 41 H12" stroke="#ffb347" stroke-width="2"/>`,
      `${flame(-8, 44, .95)}${flame(8, 44, .95)}<path d="M-14 33 H-2 L0 44 H-16Z" fill="#5b616b" ${sk}/><path d="M2 33 H14 L16 44 H0Z" fill="#5b616b" ${sk}/><path d="M-15 40 H-1 M1 40 H15" stroke="#ff8a2a" stroke-width="2"/>`,
    ][k.eng - 1];
    const bst = [
      mir(`${flame(-18.5, 33, .45)}<rect x="-22" y="12" width="7" height="21" rx="3.5" fill="#e6e9f0" ${sk}/><path d="M-22 16 H-15" stroke="${c}" stroke-width="3"/>`),
      mir(`${flame(-21.5, 36, .6)}<path d="M-26 34 V4 Q-21.5 -8 -17 4 V34Z" fill="#e6e9f0" ${sk}/><path d="M-26 22 H-17" stroke="${c}" stroke-width="3.5"/>`),
      mir(`${flame(-24, 40, .85)}<path d="M-31 38 V-6 Q-24 -24 -17 -6 V38Z" fill="#e6e9f0" ${sk}/><path d="M-31 6 H-17 M-31 26 H-17" stroke="${c}" stroke-width="4"/><path d="M-28 38 L-27 41 H-21 L-20 38" fill="#5b616b" ${sk}/>`),
    ][k.bst - 1];
    const fins = [
      mir(`<path d="M-13 18 L-27 38 L-13 33Z" fill="${c}" ${sk}/>`),
      mir(`<path d="M-13 4 L-33 34 L-31 43 L-13 32Z" fill="${c}" ${sk}/>`),
      mir(`<path d="M-13 8 L-42 30 L-42 45 L-13 34Z" fill="${c}" ${sk}/><path d="M-42 30 L-42 45 L-35 40 L-35 33Z" fill="#7d8494" stroke="${K}" stroke-width="2"/>`),
    ][k.fin - 1];
    const nose = [
      `<path d="M0 ${yT - 58} V${yT - 48}" stroke="${K}" stroke-width="2.5" stroke-linecap="round"/><path d="M-14 ${yT} C-12 ${yT - 22} -4 ${yT - 42} 0 ${yT - 50} C4 ${yT - 42} 12 ${yT - 22} 14 ${yT}Z" fill="${c}" ${sk}/><path d="M-6 ${yT - 20} C-4 ${yT - 32} -2 ${yT - 40} 0 ${yT - 44}" stroke="#fff" stroke-width="2.5" opacity=".45" fill="none" stroke-linecap="round"/>`,
      `<path d="M-14 ${yT} C-14 ${yT - 24} -8 ${yT - 34} 0 ${yT - 34} C8 ${yT - 34} 14 ${yT - 24} 14 ${yT}Z" fill="${c}" ${sk}/><path d="M-8 ${yT - 14} C-7 ${yT - 22} -3 ${yT - 27} 2 ${yT - 28}" stroke="#fff" stroke-width="3" opacity=".5" fill="none" stroke-linecap="round"/>`,
      `<path d="M-14 ${yT} C-14 ${yT - 22} -8 ${yT - 30} 0 ${yT - 30} C8 ${yT - 30} 14 ${yT - 22} 14 ${yT}Z" fill="#7d8494" ${sk}/><path d="M-12 ${yT - 12} C-10 ${yT - 22} -6 ${yT - 26} 0 ${yT - 26} C6 ${yT - 26} 10 ${yT - 22} 12 ${yT - 12}Z" fill="${c}" stroke="${K}" stroke-width="2"/><path d="M-14 ${yT - 2} H14" stroke="${K}" stroke-width="5"/>${[-9, -3, 3, 9].map(x => `<circle cx="${x}" cy="${yT - 2}" r="1.3" fill="#c9ccd2"/>`).join('')}`,
    ][k.fin - 1];
    const body = `M-14 ${yT} C-16 ${yT + 20} -15 18 -13 34 H13 C15 18 16 ${yT + 20} 14 ${yT}Z`;
    const seams = (k.tank > 1 ? `<path d="M-15 ${yT + 14} H15" stroke="${K}" stroke-width="1.6" opacity=".35"/>` : '') + (k.tank > 2 ? `<path d="M-15.5 ${yT + 28} H15.5" stroke="${K}" stroke-width="1.6" opacity=".35"/>` : '');
    const port = yT + (k.tank > 1 ? 24 : 17);
    return `<g>${bst}${eng}${fins}<path d="${body}" fill="#f3f5fa" ${sk}/><path d="M7 ${yT + 1} C10 ${yT + 20} 9 18 8 33 H13 C15 18 16 ${yT + 20} 14 ${yT}Z" fill="#d3d9e6"/>${seams}<path d="M-15 20 H15" stroke="${c}" stroke-width="4.5"/><path d="${body}" fill="none" ${sk}/><circle cy="${port}" r="7.5" fill="#8fd3ff" ${sk}/><path d="M-3.5 ${port - 3} q2 -3 5 -2.5" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/>${nose}</g>`;
  }
  const VB = '-50 -112 100 165';
  const partsText = k => SLOTS.map(s => s.lv[k[s.k] - 1]).join(', ');

  /* ---- the workshop ---- */
  function start(r, st){
    R0 = r; ST = st; $ = s => st.querySelector(s);
    const L = +r.len; r.D = L >= 1000 ? L : 2600;
    Object.assign(r, {stage: 'shop', cr: 0, earned: 0, qn: 0, streak: 0, wsRight: 0, ts: 1, clock: 0, q: null, wsDone: false});
    let saved = null; try { saved = store.get('fb.rocket', null); } catch(e){}
    r.kit = {eng: 1, bst: 1, tank: 1, fin: 1};
    r.col = saved && saved.col >= 0 && saved.col < COLS.length ? saved.col : 0;
    r.bots = gmBots(3).map((b, k) => ({...b, kit: {eng: 1, bst: 1, tank: 1, fin: 1}, cr: 0, streak: 0, plan: PLANS[k % PLANS.length]}));
    r.mood = () => r.stage !== 'shop' && r.ps && zoneAt(me().d) === 3 ? 'land' : 'main';
    shop(); shopQ();
  }
  const gainOf = s => 100 + 50 * Math.min(3, s - 1);
  const botCols = () => COLS.map((c, k) => k).filter(k => k !== R0.col).slice(0, 3);
  function botBuy(b){
    for (let guard = 0; guard < 12; guard++){
      const s = b.plan.find(s => b.kit[s] < 3 && PRICE[b.kit[s]] - PRICE[b.kit[s] - 1] <= b.cr);
      if (!s) return; b.cr -= PRICE[b.kit[s]] - PRICE[b.kit[s] - 1]; b.kit[s]++;
    }
  }
  function shop(){
    ST.innerHTML = `<div class="rk-shop"><div class="rk-sky" aria-hidden="true">${stars(70, 1200, 700, 1)}</div>
      <div class="rk-shead"><button class="rc-back" data-gx="leave">← Abort mission</button><div class="rk-sh1"><h2>Rocket workshop</h2><p>Answer ${NQ} questions to earn credits, then spend them on parts. Better parts make you faster, but they also make your rocket heavier.</p></div><div class="rk-cr"><b id="rkCr">0</b><small>credits</small></div></div>
      <div class="rk-sbody"><div class="rk-bay" id="rkBay"></div><div class="rk-right"><div class="rk-qc" id="rkQc"></div><div class="rk-parts" id="rkParts"></div></div></div>
      <div class="rk-rivals" id="rkRiv"></div></div>`;
    shopBay(); shopParts(); shopRivals();
  }
  const bars = (n, of) => `<span class="rk-bars">${Array.from({length: of}, (_, k) => `<i class="${k < n ? 'on' : ''}"></i>`).join('')}</span>`;
  function shopBay(){
    const r = R0, k = r.kit, m = mass(k), ready = r.wsDone;
    $('#rkCr').textContent = r.cr;
    $('#rkBay').innerHTML = `<div class="rk-pad"><svg viewBox="${VB}" role="img" aria-label="Your rocket: ${partsText(k)}">${rocketArt(k, COLS[r.col])}</svg></div>
      <ul class="rk-stats">${SLOTS.map(s => `<li><span>${s.stat}</span>${bars(k[s.k], 3)}</li>`).join('')}<li class="rk-wt"><span>Weight</span>${bars(m - 3, 9)}<small>${m <= 6 ? 'Light' : m <= 9 ? 'Medium' : 'Heavy'}</small></li></ul>
      <div class="rk-paint"><b>Paint</b><div>${COLS.map((c, j) => `<button class="rk-sw${j === r.col ? ' on' : ''}" data-rkc="${j}" style="--c:${c}" title="${CNAME[j]}" aria-label="${CNAME[j]}" aria-pressed="${j === r.col}"></button>`).join('')}</div></div>
      <button class="rc-go rk-go" data-rk="go"${ready ? '' : ' disabled'}>${ready ? 'Roll out to the launch pad →' : `Answer all ${NQ} questions first`}</button>`;
  }
  function shopParts(){
    const r = R0, k = r.kit;
    $('#rkParts').innerHTML = SLOTS.map(s => `<div class="rk-slot"><h3>${s.n}</h3><div class="rk-opts">${[1, 2, 3].map(L => {
      const on = k[s.k] === L, cost = PRICE[L - 1] - PRICE[k[s.k] - 1], can = on || cost <= r.cr, tk = {...k, [s.k]: L};
      const price = on ? 'Fitted' : cost < 0 ? `Swap back and get ${-cost} credits back` : L === 1 ? 'Free' : can ? `${cost} credits` : `${cost} credits (${cost - r.cr} more)`;
      return `<button class="rk-opt${on ? ' on' : ''}${can ? '' : ' no'}" data-rkp="${s.k}:${L}" aria-pressed="${on}"${can ? '' : ' disabled'}><svg viewBox="${VB}" aria-hidden="true">${rocketArt(tk, COLS[r.col])}</svg><span><b>${s.lv[L - 1]}</b><small>${s.tip[L - 1]}</small><em>${price}</em></span></button>`;
    }).join('')}</div></div>`).join('');
  }
  function shopRivals(){
    const r = R0, bc = botCols();
    $('#rkRiv').innerHTML = `<b>In the hangar next to you</b>${r.bots.map((p, j) => `<div class="rk-rival"><svg viewBox="${VB}" aria-hidden="true">${rocketArt(p.kit, COLS[bc[j]])}</svg><span><b>${esc(p.name)}</b><small>${partsText(p.kit)}</small></span></div>`).join('')}`;
  }
  function shopQ(){
    const r = R0, box = $('#rkQc'); if (!box) return;
    if (r.qn >= NQ){
      r.wsDone = true;
      box.innerHTML = `<div class="rk-qh"><span>Workshop questions done</span></div><p class="rk-qdone">You earned <b>${r.earned}</b> credits from ${r.wsRight} right ${r.wsRight === 1 ? 'answer' : 'answers'}. Spend what you have on parts, then roll out to the launch pad.</p>`;
      shopBay(); return;
    }
    r.q = gmNextQ(); r.locked = false;
    box.innerHTML = `<div class="rk-qh"><span>Question ${r.qn + 1} of ${NQ}</span><span>${r.streak ? `${r.streak} in a row: the next right answer earns ${gainOf(r.streak + 1)}` : 'A right answer earns 100 credits, more on a streak'}</span></div>
      <p class="rk-qq">${qInline(r.q.q)}</p><div class="rc-ans">${r.q.ch.map((c, i) => `<button class="rc-a" data-gans="${i}"><span class="rc-k">${'ABCD'[i]}</span><span>${qInline(c)}</span></button>`).join('')}</div><div class="rk-qfb" id="rkQfb"></div>`;
  }
  function shopAnswer(i){
    const r = R0; if (r.locked || r.qn >= NQ) return; r.locked = true;
    const ok = gmRecord(r.q, i), fb = gmFeedHtml(r.q, i);
    [...ST.querySelectorAll('[data-gans]')].forEach((b, k) => { b.disabled = true; if (k === r.q.ok) b.classList.add('right'); else if (k === i) b.classList.add('wrong'); });
    let note;
    if (ok){ r.streak++; r.wsRight++; const g = gainOf(r.streak); r.cr += g; r.earned += g; note = `<b class="rc-good">+${g} credits${r.streak > 1 ? ` (${r.streak} in a row)` : ''}</b>`; gsPlay('coin'); }
    else { r.streak = 0; note = '<b class="rc-bad">No credits this time, and your streak starts over.</b>'; }
    // the rivals answer their own questions at the same time, and buy what they can afford
    r.bots.forEach(b => { if (Math.random() < b.acc){ b.streak++; b.cr += gainOf(b.streak); } else b.streak = 0; botBuy(b); });
    r.qn++;
    $('#rkQfb').innerHTML = `<span>${fb}</span> ${note}${ok ? '' : ` <button class="rc-next" data-gnext>${r.qn >= NQ ? 'Done →' : 'Next question →'}</button>`}`;
    shopBay(); shopParts(); shopRivals();
    if (ok) gmLater(() => { if (R0 === r && r.stage === 'shop') shopQ(); }, 1100);
  }
  function buy(slot, L){
    const r = R0, cost = PRICE[L - 1] - PRICE[r.kit[slot] - 1]; if (cost > r.cr || r.kit[slot] === L) return;
    r.cr -= cost; r.kit[slot] = L; gsPlay(cost > 0 ? 'coin' : 'toast'); shopBay(); shopParts();
  }
  function stars(n, w, h, big){
    let s = ''; for (let k = 0; k < n; k++){ const r = Math.random() < .12 * big ? rnd(1.4, 2.2) : rnd(.5, 1.3); s += `<circle cx="${f0(rnd(0, w))}" cy="${f0(rnd(0, h))}" r="${f1(r)}" fill="#fff" opacity="${f1(rnd(.35, 1))}"${Math.random() < .15 ? ' class="rk-tw"' : ''}/>`; }
    return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice">${s}</svg>`;
  }

  /* ---- the course: hazards and pickups in the three lanes, and scenery on the way up ---- */
  function course(D){
    const obj = [];
    let d = 70;
    while (d < D - 60){
      const z = zoneOf(d, D), gap = [[60, 85], [34, 52], [26, 42], [55, 80]][z], k = ['balloon', 'bolt', 'rock', 'junk'][z];
      const n = Math.random() < [.12, .28, .38, .15][z] ? 2 : 1;
      gmShuffle([0, 1, 2]).slice(0, n).forEach(l => obj.push({t: 'h', k, d: d + rnd(-2, 2), lane: l, hit: new Set(), dec: {}, s: rnd(.85, 1.15)}));
      d += rnd(gap[0], gap[1]);
    }
    for (d = 105; d < D - 70; d += rnd(85, 140)){
      const near = obj.filter(o => o.t === 'h' && Math.abs(o.d - d) < 20).map(o => o.lane), free = [0, 1, 2].filter(l => !near.includes(l));
      if (free.length) obj.push({t: Math.random() < .5 ? 'ring' : 'cell', d, lane: pick(free), got: new Set(), dec: {}});
    }
    return obj.sort((a, b) => a.d - b.d);
  }
  function scenery(D){
    const out = [];
    for (let d = -20; d < D * .42; d += rnd(16, 30)) out.push({k: zoneOf(d, D) ? 'storm' : 'cloud', d, x: rnd(-40, 1240), p: rnd(.45, .85), s: rnd(.6, 1.5)});
    for (let d = D * .36; d < D; d += rnd(4, 9)) out.push({k: 'dust', d, x: rnd(0, 1200), p: 1, s: rnd(.6, 1.4)});
    [[.48, 170, 0], [.62, 1040, 1], [.74, 150, 2]].forEach(([f, x, j]) => out.push({k: 'planet', d: D * f, x, p: .22, s: 1, j}));
    return out;
  }
  function hazArt(o){
    const s = o.s || 1;
    if (o.k === 'balloon') return `<g transform="scale(${f1(s)})"><path d="M0 14 V30" stroke="#9aa3b3" stroke-width="1.6"/><path d="M-5 30 h10 v8 h-10Z" fill="#c9ccd2" stroke="#2b2f3a" stroke-width="1.5"/><circle cy="-6" r="20" fill="#f4f5f8" stroke="#2b2f3a" stroke-width="2.5"/><path d="M-12 -16 q6 -8 14 -6" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M-20 -6 h40" stroke="#e5383b" stroke-width="3" opacity=".7"/></g>`;
    if (o.k === 'bolt') return `<g transform="scale(${f1(s)})"><path class="rk-zap" d="M-4 10 L-12 28 L-2 26 L-8 44 L10 20 L0 22 L6 10Z" fill="#ffe14d" stroke="#ff9f1c" stroke-width="2" stroke-linejoin="round"/><g fill="#4a5270" stroke="#2b2f3a" stroke-width="2"><circle cx="-18" cy="0" r="13"/><circle cx="2" cy="-8" r="17"/><circle cx="20" cy="0" r="12"/><rect x="-30" y="0" width="62" height="12" rx="6"/></g><path d="M-29 4 H31" stroke="#4a5270" stroke-width="8"/><path d="M-8 -16 q6 -6 14 -2" stroke="#8a93b3" stroke-width="3" fill="none" stroke-linecap="round"/></g>`;
    if (o.k === 'rock') return `<g transform="scale(${f1(s)})"><g class="rk-spin"><path d="M-22 -6 L-12 -20 L6 -22 L22 -10 L20 10 L6 22 L-14 18 L-24 6Z" fill="#8a7f75" stroke="#3a332e" stroke-width="2.5" stroke-linejoin="round"/><circle cx="-6" cy="-6" r="5" fill="#6f665e"/><circle cx="8" cy="8" r="3.5" fill="#6f665e"/><circle cx="10" cy="-10" r="2.5" fill="#a1968b"/></g></g>`;
    if (o.k === 'junk') return `<g transform="scale(${f1(s)})"><g class="rk-spin"><rect x="-9" y="-9" width="18" height="18" rx="2" fill="#c9a24a" stroke="#2b2f3a" stroke-width="2"/><path d="M-9 0 H-14 M9 0 H14" stroke="#2b2f3a" stroke-width="2"/><rect x="-34" y="-7" width="20" height="14" fill="#2f5fa8" stroke="#2b2f3a" stroke-width="2"/><rect x="14" y="-7" width="20" height="14" fill="#2f5fa8" stroke="#2b2f3a" stroke-width="2"/><path d="M-27 -7 v14 M-20 -7 v14 M21 -7 v14 M28 -7 v14" stroke="#9fc6ff" stroke-width="1" opacity=".7"/><path d="M0 -9 V-16" stroke="#2b2f3a" stroke-width="2"/><circle cy="-17" r="2.5" fill="#e5383b"/></g></g>`;
    if (o.t === 'ring') return `<g class="rk-bob"><ellipse rx="30" ry="12" fill="none" stroke="#3be0ff" stroke-width="7" opacity=".35"/><ellipse rx="30" ry="12" fill="none" stroke="#bff6ff" stroke-width="3"/><path d="M-6 -20 l6 -8 l6 8" stroke="#3be0ff" stroke-width="3" fill="none" stroke-linecap="round"/></g>`;
    return `<g class="rk-bob"><circle r="19" fill="#7dff9a" opacity=".18"/><rect x="-9" y="-15" width="18" height="28" rx="5" fill="#2bd46a" stroke="#0e3b22" stroke-width="2.5"/><rect x="-5" y="-19" width="10" height="5" rx="1.5" fill="#c9ccd2" stroke="#0e3b22" stroke-width="2"/><path d="M1 -9 L-4 1 H1 L-1 9 L5 -2 H0Z" fill="#fff"/></g>`;
  }
  function sceneArt(o){
    if (o.k === 'cloud' || o.k === 'storm'){ const c = o.k === 'cloud' ? '#fff' : '#6b7392', a = o.k === 'cloud' ? .8 : .7; return `<g transform="scale(${f1(o.s)})" opacity="${a}"><ellipse cx="0" cy="8" rx="46" ry="12" fill="${c}"/><ellipse cx="-18" cy="0" rx="22" ry="15" fill="${c}"/><ellipse cx="8" cy="-6" rx="24" ry="19" fill="${c}"/><ellipse cx="30" cy="3" rx="16" ry="11" fill="${c}"/></g>`; }
    if (o.k === 'dust') return `<path d="M0 0 V${f0(14 * o.s)}" stroke="#fff" stroke-width="${f1(1.2 * o.s)}" opacity=".45" stroke-linecap="round"/>`;
    const P = [['#c49be8', '#7d55a8'], ['#e9a35c', '#b86a2c'], ['#79a8e8', '#3f66a8']][o.j];
    return `<g opacity=".9"><circle r="54" fill="${P[0]}"/><path d="M-54 -6 Q0 6 54 -8 L54 4 Q0 18 -54 6Z" fill="${P[1]}" opacity=".45"/><circle r="54" fill="url(#rkShade)"/>${o.j === 1 ? '' : `<ellipse rx="86" ry="14" fill="none" stroke="${P[0]}" stroke-width="5" opacity=".8" transform="rotate(-16)"/>`}</g>`;
  }

  /* ---- the race ---- */
  function race(){
    const r = R0; r.stage = 'race'; r.clock = 0; r.t0 = Date.now();
    try { store.set('fb.rocket', {col: r.col}); } catch(e){}
    const bc = botCols(), D = r.D;
    const mk = (p, i, lane) => ({...p, i, d: 0, v: 0, lane, x: LX[lane], vo: 0, boostT: 0, sputT: 0, stallT: 0, hitT: 0, ch: 0, wrong: 0, right: 0, asked: 0, hits: 0, fin: false, ft: 0, nq: 0});
    r.ps = [mk({me: true, name: 'You', kit: {...r.kit}, col: COLS[r.col]}, 0, 1), ...r.bots.map((b, j) => mk({...b, col: COLS[bc[j]]}, j + 1, [0, 2, 1][j]))];
    r.ps.forEach(p => { if (!p.me) p.nq = gmBotDelay(p) / 1000; });
    r.obj = course(D); r.scene = scenery(D); r.zone = -1; r.cache = {};
    const art = p => rocketArt(p.kit, p.col);
    let sky = ''; for (let k = 0; k < 150; k++) sky += `<circle cx="${f0(rnd(0, W))}" cy="${f0(rnd(0, H))}" r="${f1(rnd(.5, 1.7))}" fill="#fff" opacity="${f1(rnd(.3, 1))}"${Math.random() < .15 ? ' class="rk-tw"' : ''}/>`;
    ST.innerHTML = `<div class="bs-top rk-top"><div class="bs-mapw rk-mapw">
        <svg class="rk-view" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Your rocket climbing toward the moon in three lanes, with the other rockets, hazards and pickups">
          <defs><radialGradient id="rkShade" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></radialGradient>
            <linearGradient id="rkZ0g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4fa6f5"/><stop offset="1" stop-color="#c8ebff"/></linearGradient>
            <linearGradient id="rkZ1g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#232a44"/><stop offset="1" stop-color="#525b78"/></linearGradient>
            <radialGradient id="rkZ2g" cx=".3" cy=".2" r="1"><stop offset="0" stop-color="#2c1f66"/><stop offset=".6" stop-color="#120f3a"/><stop offset="1" stop-color="#060a22"/></radialGradient>
            <radialGradient id="rkMoonG" cx=".38" cy=".35" r=".8"><stop offset="0" stop-color="#f1f2f7"/><stop offset=".7" stop-color="#c9ccd8"/><stop offset="1" stop-color="#8d92a6"/></radialGradient></defs>
          <rect width="${W}" height="${H}" fill="url(#rkZ0g)"/>
          <rect id="rkZ1" width="${W}" height="${H}" fill="url(#rkZ1g)" opacity="0"/>
          <g id="rkZ2" opacity="0"><rect width="${W}" height="${H}" fill="url(#rkZ2g)"/>${sky}</g>
          <g id="rkZ3" opacity="0"><g id="rkMoon" transform="translate(0 -180)"><circle cx="600" cy="0" r="300" fill="url(#rkMoonG)"/>${[[-120, -60, 34], [80, -130, 22], [150, 40, 46], [-40, 90, 18], [-200, 60, 26]].map(([x, y, rr]) => `<circle cx="${600 + x}" cy="${y}" r="${rr}" fill="#a9adbd" opacity=".55"/>`).join('')}</g></g>
          <g id="rkScene"></g>
          <g id="rkGnd"><rect x="0" y="${RY + 40}" width="${W}" height="${H}" fill="#6aa84f"/><path d="M0 ${RY + 40} Q200 ${RY + 20} 360 ${RY + 36} T720 ${RY + 34} T1200 ${RY + 30} V${RY + 50} H0Z" fill="#7dc36b"/>
            <rect x="400" y="${RY + 34}" width="400" height="24" rx="4" fill="#9aa1ad" stroke="#2b2f3a" stroke-width="2"/>${LX.map(x => `<rect x="${x - 34}" y="${RY + 30}" width="68" height="10" rx="3" fill="#5b616b" stroke="#2b2f3a" stroke-width="2"/><path d="M${x - 26} ${RY + 34} h52" stroke="#ffd34d" stroke-width="3" stroke-dasharray="6 6"/>`).join('')}
            ${[330, 870].map(x => `<g><path d="M${x} ${RY + 40} V${RY - 150}" stroke="#c0392b" stroke-width="8"/><path d="M${x - 14} ${RY + 40} V${RY - 150}" stroke="#c0392b" stroke-width="5"/>${Array.from({length: 9}, (_, k) => `<path d="M${x - 14} ${RY + 30 - k * 20} L${x} ${RY + 10 - k * 20}" stroke="#c0392b" stroke-width="3"/>`).join('')}<circle class="rk-blink" cx="${x - 7}" cy="${RY - 156}" r="5" fill="#ff5d5d"/></g>`).join('')}
            ${[[120, 18], [210, 12], [1000, 16], [1110, 22]].map(([x, s]) => `<g transform="translate(${x} ${RY + 40})"><path d="M0 0 V-${s}" stroke="#6b4220" stroke-width="4"/><circle cy="-${s + 10}" r="${s * .7}" fill="#3f8a3a"/></g>`).join('')}</g>
          <g class="rk-lanes">${[420, 540, 660, 780].map(x => `<path d="M${x} 0 V${H}" stroke="#fff" stroke-width="2" stroke-dasharray="10 16" opacity=".14"/>`).join('')}</g>
          <g id="rkBase"><rect x="300" y="-20" width="600" height="16" rx="5" fill="#8d93a3" stroke="#2b2f3a" stroke-width="2.5"/>${Array.from({length: 15}, (_, k) => `<path d="M${310 + k * 40} -20 l20 16 l20 -16" stroke="#2b2f3a" stroke-width="1.6" fill="none"/>`).join('')}
            <rect x="160" y="-40" width="130" height="56" fill="#2f5fa8" stroke="#2b2f3a" stroke-width="2.5"/><rect x="910" y="-40" width="130" height="56" fill="#2f5fa8" stroke="#2b2f3a" stroke-width="2.5"/>${[190, 225, 260, 940, 975, 1010].map(x => `<path d="M${x} -40 v56" stroke="#9fc6ff" stroke-width="1.2" opacity=".6"/>`).join('')}
            ${LX.map(x => `<g transform="translate(${x} 0)"><ellipse rx="40" ry="14" fill="#1b1d24" stroke="#c9ccd2" stroke-width="5"/><ellipse rx="40" ry="14" fill="none" stroke="#7dff9a" stroke-width="2" class="rk-blink"/></g>`).join('')}
            <text class="rk-bt" x="600" y="-30" text-anchor="middle">MOON STATION</text></g>
          <g id="rkObj"></g>
          <g id="rkRiv">${r.ps.filter(p => !p.me).map(p => `<g class="rk-rv" data-r="${p.i}"><g class="rk-sp"><g transform="scale(.34)">${art(p)}</g></g><g class="rk-rtag"><rect x="-32" y="24" width="64" height="17" rx="8.5" fill="rgba(6,10,34,.8)" stroke="${p.col}" stroke-width="2"/><text class="rk-tag" y="36.5" text-anchor="middle">${esc(short(p.name))}</text></g></g>`).join('')}</g>
          <g id="rkMe" class="rk-me"><g class="rk-tilt"><g class="rk-sp"><g transform="scale(.48)">${art(me())}</g></g></g><g class="rk-rtag"><rect x="-22" y="34" width="44" height="17" rx="8.5" fill="${me().col}" stroke="#fff" stroke-width="2"/><text class="rk-tag me" y="46.5" text-anchor="middle">You</text></g><text id="rkPop" class="rk-pop" y="-62" text-anchor="middle"></text></g>
          <g id="rkEdge">${r.ps.filter(p => !p.me).map(p => `<g class="rk-edge" data-e="${p.i}" style="display:none"><path class="rk-chev" d="M-9 5 L0 -5 L9 5" stroke="${p.col}" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/><text class="rk-tag" y="22" text-anchor="middle">${esc(short(p.name))}</text></g>`).join('')}</g>
          <g id="rkBan" class="rk-ban"><rect x="360" y="24" width="480" height="68" rx="16" fill="rgba(6,10,34,.8)" stroke="#3be0ff" stroke-width="2"/><text id="rkBanT" class="rk-bant" x="600" y="54" text-anchor="middle"></text><text id="rkBanS" class="rk-bans" x="600" y="78" text-anchor="middle"></text></g>
        </svg>
        <div class="rc-hud"><button class="rc-back" data-gx="leave">← Abort mission</button><span class="g-bar-sp"></span><div class="rc-score"><b id="rkTogo"></b><small>km to go</small></div><div class="rc-score"><b id="rcRight">0/0</b><small>right</small></div><div class="rc-place" id="rcPlace">1st</div></div>
        <div class="rk-ctl"><button class="rk-st" data-rks="-1" aria-label="Steer left (left arrow key)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5 L8 12 L15 19" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button><button class="rk-boost" data-rkb aria-label="Fire a boost (up arrow key)" disabled><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 C15 6 16 10 15 15 H9 C8 10 9 6 12 3Z M9 15 L7 19 M15 15 L17 19 M12 16 V21" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg><b>Boost</b><span class="rk-pips" id="rkPips"></span></button><button class="rk-st" data-rks="1" aria-label="Steer right (right arrow key)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5 L16 12 L9 19" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>
        <div class="rc-meter rk-meter" id="rcMeter"></div>
      </div>
      <div class="bs-prog"><span class="bs-pl">Launch pad</span><div class="bs-track" id="rkTrack"></div><span class="bs-pl">Moon station</span></div></div>
      <div class="rc-main"><div class="rc-board"><div class="rc-bh"><span id="rcTag"></span><span id="rkHint">A right answer stores a boost</span></div><p id="rcQ"></p></div>
        <div class="rc-ans" id="rcAns"></div>
        <div class="rc-foot"><div class="rc-feed" id="rcFeed">Your rocket flies on its own, so take your time with each question. Fire stored boosts with the Boost button or the up arrow key, and steer with the arrow buttons or the left and right arrow keys.</div></div></div>`;
    gsPlay('liftoff');
    render();
    ask();
    r.last = 0;
    const loop = now => {
      if (GMR !== r || r.done) return;
      r.raf = requestAnimationFrame(loop);
      const dt = r.last ? Math.min(.1, (now - r.last) / 1000) * r.ts : 0; r.last = now;
      if (dt > 0) sim(dt);
      render();
    };
    r.raf = requestAnimationFrame(loop);
    r.timers.push(() => cancelAnimationFrame(r.raf));
  }

  /* ---- the rules ---- */
  function target(p){
    const k = p.kit, z = zoneAt(p.d);
    let v = CRUISE[k.eng - 1];
    if (z === 0) v *= Math.max(.45, Math.min(1, (.45 + .2 * k.bst) * (1.15 - .035 * (mass(k) - 4))));
    else if (z === 1) v *= .78 + .07 * k.fin;
    else if (z === 3) v *= .95;
    if (p.boostT > 0) v += BONUS[k.bst - 1];
    if (p.stallT > 0) v *= .2; else if (p.sputT > 0) v *= .55;
    return v;
  }
  const accel = k => Math.max(3, 5 + 3 * k.bst - .5 * (mass(k) - 4));
  // an answer, for you or a rival: a wrong one stores no boost and makes the engine sputter, the same every time
  const SPUT = 2.5;
  function result(p, ok){
    p.asked++;
    if (ok){ p.right++; if (p.ch < CAP[p.kit.tank - 1]){ p.ch++; return {w: 'stored'}; } p.boostT = Math.min(6, p.boostT + BOOST_T); return {w: 'fired'}; }
    p.wrong++; p.sputT = Math.max(p.sputT, SPUT); p.boostT = 0;
    return {w: 'sputter'};
  }
  function fire(p){ if (p.ch <= 0 || p.stallT > 0 || p.fin) return false; p.ch--; p.boostT = Math.min(6, p.boostT + BOOST_T); return true; }
  function steer(p, dir){ if (p.fin) return; p.lane = Math.max(0, Math.min(2, p.lane + dir)); }
  const clearAt = (l, d) => !R0.obj.some(o => o.t === 'h' && o.lane === l && Math.abs(o.d - d) < 22);
  function botThink(p){
    const r = R0;
    if (r.clock >= p.nq){ result(p, Math.random() < p.acc); p.nq = r.clock + gmBotDelay(p) / 1000; }
    if (p.ch > 0 && p.stallT <= 0 && p.boostT <= .2){
      const z = zoneAt(p.d), roll = Math.random();
      if (p.ch >= CAP[p.kit.tank - 1] || r.D - p.d < 170 || (z === 2 && roll < .012) || (z === 0 && roll < .02)) fire(p);
    }
    if (Math.abs(p.x - LX[p.lane]) > 2) return;
    for (const o of r.obj){
      if (o.d <= p.d) continue; if (o.d > p.d + 40) break;
      if (o.t === 'h' && o.lane === p.lane){
        if (o.dec[p.i] === undefined) o.dec[p.i] = Math.random() < .7 + .08 * p.kit.fin;
        if (o.dec[p.i]){ const opts = [p.lane - 1, p.lane + 1].filter(l => l >= 0 && l <= 2 && clearAt(l, o.d)); if (opts.length) p.lane = pick(opts); }
        return;
      }
      if (o.t !== 'h' && Math.abs(o.lane - p.lane) === 1 && o.dec[p.i] === undefined){
        o.dec[p.i] = Math.random() < .4 && clearAt(o.lane, o.d) && clearAt(o.lane, p.d + 12);
        if (o.dec[p.i]){ p.lane = o.lane; return; }
      }
    }
  }
  const HIT = {balloon: 'Hit a weather balloon', bolt: 'Struck by lightning', rock: 'Hit an asteroid', junk: 'Hit an old satellite'};
  function sim(dt){
    const r = R0; r.clock += dt;
    r.ps.forEach(p => {
      if (p.fin) return;
      p.boostT = Math.max(0, p.boostT - dt); p.sputT = Math.max(0, p.sputT - dt); p.stallT = Math.max(0, p.stallT - dt); p.hitT = Math.max(0, p.hitT - dt);
      if (!p.me) botThink(p);
      const tx = LX[p.lane], sp = 120 / STEER[p.kit.fin - 1] * dt;
      p.x = Math.abs(tx - p.x) <= sp ? tx : p.x + Math.sign(tx - p.x) * sp;
      const vt = target(p);
      p.v = p.v < vt ? Math.min(vt, p.v + accel(p.kit) * dt) : Math.max(vt, p.v - 10 * dt);
      const d0 = p.d; p.d += p.v * dt;
      const eff = laneOf(p);
      for (const o of r.obj){
        if (o.d <= d0) continue; if (o.d > p.d) break; if (o.lane !== eff) continue;
        if (o.t === 'h'){
          if (o.hit.has(p.i)) continue;
          o.hit.add(p.i); p.v *= KEEP[p.kit.fin - 1]; p.hitT = .6; p.hits++;
          if (p.me){ gsPlay('dent'); pop(HIT[o.k], 'bad'); }
        } else if (!o.got.has(p.i)){
          o.got.add(p.i);
          if (o.t === 'ring'){ p.boostT = Math.min(6, p.boostT + 1.6); if (p.me){ gsPlay('thrust'); pop('Boost ring', 'good'); } }
          else if (p.ch < CAP[p.kit.tank - 1]){ p.ch++; if (p.me){ gsPlay('swing'); pop('+1 boost', 'good'); } }
          else { p.boostT = Math.min(6, p.boostT + 1.2); if (p.me){ gsPlay('thrust'); pop('Tank full, so it burns now', 'good'); } }
        }
      }
      if (p.d >= r.D){ p.d = r.D; p.v = 0; p.fin = true; p.ft = r.clock; if (p.me) docked(); }
    });
    if (r.stage === 'race' && !r.endT && r.ps.every(p => p.me || p.fin)){ r.endT = r.clock + 30; banner('Everyone else has docked', 'You have 30 seconds to reach the station.'); }
    if (r.stage === 'race' && r.endT && r.clock >= r.endT){ r.stage = 'end'; $('#rcAns').innerHTML = ''; $('#rcQ').textContent = 'The race is over.'; gmLater(finish, 1200); }
    const z = zoneAt(me().d); if (z !== r.zone){ r.zone = z; banner(ZONES[z].n, ZONES[z].tip); }
  }
  function pop(t, cls){
    const e = $('#rkPop'); if (!e) return;
    e.textContent = t; e.setAttribute('class', `rk-pop ${cls}`); e.getBoundingClientRect(); e.setAttribute('class', `rk-pop ${cls} go`);
  }
  function banner(t, s){
    const b = $('#rkBan'); if (!b) return; $('#rkBanT').textContent = t; $('#rkBanS').textContent = s;
    b.classList.add('on'); clearTimeout(R0.banT); R0.banT = setTimeout(() => b.classList.remove('on'), 3400);
  }

  /* ---- drawing, every frame ---- */
  const yOf = (d, cam, par) => RY - (d - cam) * PX * (par || 1);
  const ramp = (f, b) => Math.max(0, Math.min(1, (f - b + .02) / .04));
  function setT(el, t){ if (el && el.__t !== t){ el.setAttribute('transform', t); el.__t = t; } }
  function show(el, on){ if (el && el.__on !== on){ el.style.display = on ? '' : 'none'; el.__on = on; } }
  function setA(el, a, v){ if (el && el.getAttribute(a) !== v) el.setAttribute(a, v); }
  function txt(id, s){ const c = R0.cache; if (c[id] === s) return; c[id] = s; const e = $(id); if (e) e.textContent = s; }
  function html(id, s){ const c = R0.cache; if (c[id] === s) return; c[id] = s; const e = $(id); if (e) e.innerHTML = s; }
  function add(g, s){ g.insertAdjacentHTML('beforeend', s); return g.lastElementChild; }
  function render(){
    const r = R0, m = me(), cam = m.d, f = cam / r.D;
    if (!$('#rkZ1')) return;
    setA($('#rkZ1'), 'opacity', f1(ramp(f, .15) * (1 - ramp(f, .4))));
    setA($('#rkZ2'), 'opacity', f1(ramp(f, .38)));
    setA($('#rkZ3'), 'opacity', f1(ramp(f, .8)));
    if (f >= .76) setT($('#rkMoon'), `translate(0 ${f0(-180 + 300 * Math.min(1, Math.max(0, (f - .78) / .22)))})`);
    setT($('#rkGnd'), `translate(0 ${f0(Math.min(cam * PX, 900))})`);
    setT($('#rkBase'), `translate(0 ${f0(yOf(r.D, cam) - 6)})`);
    // the course near you
    const og = $('#rkObj'), lo = cam - 40, hi = cam + 140;
    for (const o of r.obj){
      if (o.d < lo || o.d > hi){ if (o.el){ o.el.remove(); o.el = null; } if (o.d > hi) break; continue; }
      if (!o.el) o.el = add(og, `<g class="rk-o">${hazArt(o)}</g>`);
      setT(o.el, `translate(${LX[o.lane]} ${f0(yOf(o.d, cam))})`);
      if (o.t === 'h' ? o.hit.has(m.i) : o.got.has(m.i)) o.el.classList.add(o.t === 'h' ? 'hit' : 'got');
    }
    const sg = $('#rkScene');
    for (const o of r.scene){
      const y = yOf(o.d, cam, o.p), on = y > -140 && y < H + 140;
      if (!on){ if (o.el){ o.el.remove(); o.el = null; } continue; }
      if (!o.el) o.el = add(sg, `<g>${sceneArt(o)}</g>`);
      setT(o.el, `translate(${f0(o.x)} ${f0(y)})`);
    }
    // the rockets
    r.ps.forEach(p => {
      if (p.me) return;
      const el = ST.querySelector(`[data-r="${p.i}"]`), eg = ST.querySelector(`[data-e="${p.i}"]`), y = yOf(p.d, cam);
      const near = laneOf(p) === laneOf(m) && Math.abs(y - RY) < 80;
      p.vo += ((near ? (p.lane === 0 ? 46 : -46) : 0) - p.vo) * .15;
      const on = y > -40 && y < H + 50; show(el, on);
      if (on){ setT(el, `translate(${f0(p.x + p.vo)} ${f0(y)})`); el.classList.toggle('burn', p.boostT > 0); el.classList.toggle('hurt', p.hitT > 0 || p.stallT > 0); }
      show(eg, !on);
      if (!on && eg){
        const up = y < 0;
        setT(eg, `translate(${f0(p.x)} ${up ? 26 : H - 46})`);
        setT(eg.firstElementChild, up ? '' : 'rotate(180)');
        setA(eg.lastElementChild, 'y', up ? '22' : '-12');
      }
    });
    const tilt = Math.max(-14, Math.min(14, (LX[m.lane] - m.x) / 6));
    setT($('#rkMe'), `translate(${f0(m.x)} ${RY})`); setT($('#rkMe .rk-tilt'), `rotate(${f0(tilt)})`);
    const mel = $('#rkMe'); mel.classList.toggle('burn', m.boostT > 0); mel.classList.toggle('hurt', m.hitT > 0); mel.classList.toggle('stall', m.sputT > 0);
    hud();
  }
  const order = () => R0.ps.slice().sort((a, b) => (b.fin - a.fin) || (a.fin && b.fin ? a.ft - b.ft : b.d - a.d) || (a.me ? -1 : 1));
  const placeOf = p => order().indexOf(p) + 1;
  function hud(){
    const r = R0, m = me(), cap = CAP[m.kit.tank - 1];
    txt('#rkTogo', f0(Math.max(0, r.D - m.d)));
    txt('#rcRight', `${m.right}/${m.asked}`);
    txt('#rcPlace', `${gmOrd(placeOf(m))} place`);
    html('#rkPips', Array.from({length: cap}, (_, k) => `<i class="${k < m.ch ? 'on' : ''}"></i>`).join(''));
    const b = $('[data-rkb]'); if (b){ const can = m.ch > 0 && m.stallT <= 0 && !m.fin; if (b.disabled === can) b.disabled = !can; }
    const state = m.fin ? '<span class="rk-cool">Docked</span>' : m.stallT > 0 ? '<span class="rk-hot">Engine stalled</span>' : m.sputT > 0 ? '<span class="rk-hot">Engine sputtering</span>' : m.boostT > 0 ? '<span class="rk-cool">Boosting</span>' : '';
    html('#rcMeter', `<span>${ZONES[zoneAt(m.d)].n}</span><span>Speed <b>${f1(m.v)}</b> km/s</span>${state}`);
    html('#rkTrack', r.ps.map(p => `<i class="${p.me ? 'me' : ''}" style="left:${(Math.min(1, p.d / r.D) * 100).toFixed(1)}%;background:${p.col}" title="${p.me ? 'You' : esc(p.name)}">${p.me ? 'You' : ''}</i>`).join(''));
  }

  /* ---- questions during the race ---- */
  function ask(){
    const r = R0, m = me(); if (r.stage !== 'race' || m.fin) return;
    r.q = gmNextQ(); r.locked = false;
    $('#rcTag').textContent = r.q.tag || '';
    $('#rcQ').innerHTML = qInline(r.q.q);
    $('#rcAns').innerHTML = r.q.ch.map((c, i) => `<button class="rc-a" data-gans="${i}"><span class="rc-k">${'ABCD'[i]}</span><span>${qInline(c)}</span></button>`).join('');
  }
  function answer(i){
    const r = R0, m = me(); if (r.locked || r.stage !== 'race' || m.fin) return; r.locked = true;
    const ok = gmRecord(r.q, i), fb = gmFeedHtml(r.q, i);
    [...ST.querySelectorAll('[data-gans]')].forEach((b, k) => { b.disabled = true; if (k === r.q.ok) b.classList.add('right'); else if (k === i) b.classList.add('wrong'); });
    const res = result(m, ok), cap = CAP[m.kit.tank - 1];
    const note = {
      stored: `<b class="rc-good">+1 boost.</b> You have ${m.ch} of ${cap} stored.`,
      fired: '<b class="rc-good">Your tank is full, so this boost burns right away.</b>',
      sputter: `<b class="rc-bad">No boost, and your engine sputters for ${SPUT} seconds.</b>`,
    }[res.w];
    feed(`${fb} ${note}`);
    if (ok){ gsPlay(res.w === 'fired' ? 'thrust' : 'swing'); pop(res.w === 'fired' ? 'Boost!' : '+1 boost', 'good'); }
    else { gsPlay('dent'); pop('Sputtering', 'bad'); }
    hud();
    gmLater(ask, ok ? 900 : 1500);
  }
  function docked(){
    const r = R0, m = me(); r.stage = 'end'; gsPlay('touch');
    banner('Docked!', `You reached the moon station in ${gmClock(Math.round(m.ft))}.`);
    $('#rcAns').innerHTML = ''; $('#rcQ').textContent = 'You docked at the moon station.'; $('#rkHint').textContent = '';
    gmLater(finish, 2400);
  }
  function finish(){
    const r = R0; if (r.done) return; r.done = true;
    const ord = order(), m = me(), pl = placeOf(m), secs = Math.round(m.ft || r.clock);
    gmRec('rocket-race', x => { x.best = x.best ? Math.min(x.best, pl) : pl; if (pl === 1) x.wins = (x.wins || 0) + 1; if (m.fin) x.sec = x.sec ? Math.min(x.sec, secs) : secs; });
    const where = p => p.fin ? `Docked in ${gmClock(Math.round(p.ft))}` : `${f0(r.D - p.d)} km from the station`;
    $('.rc-main').innerHTML = `<div class="rc-res"><div class="rc-medal p${pl}">${gmOrd(pl)}</div><h2>${pl === 1 ? 'First rocket to the moon station. You won!' : `You came ${gmOrd(pl)}.`}</h2>
      <p>${m.fin ? `You docked in ${gmClock(secs)}` : `You were ${f0(r.D - m.d)} km from the station when the race ended`}, flying ${partsText(m.kit)}. ${m.right} right out of ${m.asked} in the race and ${r.wsRight} of ${NQ} in the workshop, with ${m.hits ? `${m.hits} ${m.hits === 1 ? 'hit' : 'hits'}` : 'no hits'} on the way up.</p>
      <ol class="rc-podium">${ord.map((p, k) => `<li class="${p.me ? 'me' : ''}"><span class="rc-pl">${gmOrd(k + 1)}</span>${p.me ? myAvatar('gm-av') : `<button data-bot="${p.w}" class="gm-avb">${gmAv(p)}</button>`}<b>${p.me ? 'You' : esc(p.name)}</b><small>${where(p)}</small></li>`).join('')}</ol>
      ${gmMissedHtml(r.log, 'rc-paper')}
      <div class="rc-btns"><button class="rc-back" data-gx="done">Back to games</button><button class="rc-back" data-gx="copy">Copy results</button><button class="rc-go" data-gx="again">Fly again</button></div></div>`;
  }

  /* ---- clicks and keys ---- */
  const mine = () => GMR && GMR.id === 'rocket-race' && GMR === R0;
  const boostNow = () => { if (fire(me())){ gsPlay('thrust'); pop('Boost!', 'good'); hud(); } };
  document.addEventListener('click', e => {
    if (!mine() || !e.target.closest || !e.target.closest('#gmStage')) return;
    const r = R0;
    if (r.stage === 'shop'){
      const p = e.target.closest('[data-rkp]'); if (p){ const [s, L] = p.dataset.rkp.split(':'); buy(s, +L); return; }
      const c = e.target.closest('[data-rkc]'); if (c){ r.col = +c.dataset.rkc; gsPlay('toast'); shopBay(); shopParts(); shopRivals(); return; }
      const a = e.target.closest('[data-gans]'); if (a){ shopAnswer(+a.dataset.gans); return; }
      if (e.target.closest('[data-gnext]')){ shopQ(); return; }
      if (e.target.closest('[data-rk="go"]') && r.wsDone){ race(); return; }
      return;
    }
    if (r.stage !== 'race') return;
    const a = e.target.closest('[data-gans]'); if (a){ answer(+a.dataset.gans); return; }
    const s = e.target.closest('[data-rks]'); if (s){ steer(me(), +s.dataset.rks); return; }
    if (e.target.closest('[data-rkb]')) boostNow();
  });
  document.addEventListener('keydown', e => {
    if (!mine() || R0.stage !== 'race' || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.target.closest && e.target.closest('.calc, input, textarea, select')) return;
    const k = e.key;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A'){ e.preventDefault(); steer(me(), -1); }
    else if (k === 'ArrowRight' || k === 'd' || k === 'D'){ e.preventDefault(); steer(me(), 1); }
    else if (k === 'ArrowUp' || k === 'w' || k === 'W'){ e.preventDefault(); boostNow(); }
  });
  return {start, _peek: () => R0, _ts: n => { if (R0) R0.ts = n; }, _steer: d => steer(me(), d), _fire: () => fire(me())};
})();
// the race's own sounds
Object.assign(GS, {
  liftoff: () => { gsNoise(0, .9, .32, 260, .6, 'lowpass', 1400); gsTone(80, 'sawtooth', 0, .7, .1, 140); },
  thrust: () => gsNoise(0, .35, .22, 700, .8, 'bandpass', 1300),
  dent: () => { gsTone(140, 'square', 0, .16, .2, 70); gsNoise(0, .12, .3, 1800, 1.4); },
  swing: () => { gsTone(330, 'sine', 0, .5, .16, 660); gsTone(495, 'sine', .08, .45, .1, 990); },
  touch: () => { gsTone(110, 'sine', 0, .25, .4, 60); gsNoise(0, .3, .18, 500, .8, 'lowpass', 200); [784, 988, 1319].forEach((f, k) => gsTone(f, 'triangle', .25 + k * .09, .2, .2)); },
});
GM_PLAYS['rocket-race'] = () => GM_ROCKET;
GM_LEN['rocket-race'] = [['Short', 1800], ['Normal', 2600], ['Long', 3600]];
GM_HOW['rocket-race'] = 'Start in the rocket workshop. Answer 8 questions at your own pace: each right answer earns credits, and more while your streak lasts. Spend them on an engine (top speed), boosters (how hard a boost pushes, and how fast you climb off the pad), a fuel tank (how many boosts you can store) and fins and hull (steering, and how much a hit slows you). Better parts are heavier, so a heavy rocket is slow off the pad and slow to speed back up. Then the race to the moon runs live, but no question has a clock: your rocket keeps flying while you think. A right answer stores a boost, and you fire boosts when you choose. A wrong answer stores no boost and makes your engine sputter for a few seconds. Once every rival has docked, you have 30 seconds to reach the station. Steer between three lanes to dodge weather balloons, lightning, asteroids and old satellites, and fly through boost rings and boost cells. First rocket to dock at the moon station wins.';
// music: a drifting climb through the sky and space, and a tense, quicker version for the moon approach
GM_MUSIC['rocket-race'] = {
  main: {
    bpm: 92, lead: 'bell', pad: 1, padOct: -12, bassType: 'tri', comp: [0, 3, 6, 10, 13], compV: 'pluck', vol: .9,
    chords: ['Am', 'F', 'C', 'G', 'Am', 'F', 'Dm', 'E', 'F', 'G', 'Em', 'Am', 'Dm', 'F', 'G', 'E'],
    mel: ['E5:6 A5:4 B5:2 C6:4', 'A5:8 F5:4 C5:4', 'G5:6 E5:2 C5:4 E5:4', 'D5:12 r:4', 'E5:4 A5:4 C6:4 E6:4', 'D6:6 C6:2 A5:8', 'F5:4 A5:4 D6:4 C6:4', 'B5:8 G#5:4 E5:4',
      'A5:6 C6:2 F6:4 E6:4', 'D6:6 B5:2 G5:8', 'G5:4 B5:4 E6:4 D6:4', 'C6:8 A5:8', 'F5:4 A5:4 D6:6 C6:2', 'A5:4 C6:4 F6:8', 'G6:4 F6:2 E6:2 D6:4 B5:4', 'G#5:8 B5:4 E6:4'],
    bass: [[0, 0, 6], [8, 7, 6]], drums: {k: 'x.......x.......', h: '..x...x...x...x.'}, drumVol: .5,
  },
  land: {
    bpm: 128, lead: 'pluck', pad: .8, bassType: 'saw', comp: [2, 6, 10, 14], vol: .9, leadVol: .85,
    chords: ['Em', 'C', 'D', 'B', 'Em', 'C', 'Am', 'B'],
    mel: ['E5:2 G5:2 B5:2 E6:2 D6:4 B5:4', 'C6:4 G5:4 E5:4 G5:4', 'F#5:2 A5:2 D6:2 F#6:2 E6:4 D6:4', 'D#6:8 B5:8',
      'E6:2 D6:2 B5:2 G5:2 E5:4 G5:4', 'C6:6 B5:2 G5:8', 'A5:4 C6:4 E6:4 C6:4', 'B5:4 D#6:4 F#6:8'],
    bass: [[0, 0, 1], [2, 0, 1], [4, 12, 1], [6, 0, 1], [8, 0, 1], [10, 0, 1], [12, 7, 1], [14, 0, 1]],
    drums: {k: 'x...x...x...x...', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.'}, drumVol: .75,
  },
};
