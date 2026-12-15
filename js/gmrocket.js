/* ---------- Rocket race: the workshop, then a live hop across the star chart and a landing ----------
   The workshop: answer 8 questions at your own pace. Each right answer earns credits (100, then 150, 200 and 250 while
   the streak lasts). Spend them on four parts, each in three levels that look different on the rocket:
   engine (flight speed), boosters (how much a perfect launch adds, and how hard your landing brakes push), fuel tank
   (how many boosts you can store, and how much landing fuel you carry) and fins and hull (how much asteroid belts slow
   you, and how quickly you steer when you land). Better parts are heavier, and weight slows you a little everywhere.
   The three rivals earn credits and build their own rockets too.
   The race runs live for everyone at once, on a star chart seen from above, and no question has a clock. You start in
   orbit around Homeport and hop from world to world toward the far planet. Every world drifts on its own orbit, so the
   distances keep changing. In orbit you keep circling until you answer a question right; that arms your launch. Pick a
   world in the next column, then launch when your rocket swings past the green mark on your orbit: launching there
   points you straight at it and gives a perfect boost, the yellow mark is a fair launch, and anywhere else is a weak one
   that curves the long way round. Bigger worlds fling you faster (a planet adds 1.5 km/s and a giant 3), but a giant's
   deep gravity takes two right answers in a row to break free. In flight, questions keep coming: a right one stores a
   boost you fire when you like. Asteroid belts across some gaps slow you down, except through their one clear channel.
   At the far planet you land, seen from the side: hold the brake against gravity, steer toward the pad, and touch down
   at 6 m/s or slower or you bounce back up. Landing off the pad means driving over to it. A right answer adds landing
   fuel. Every wrong answer costs the same: in orbit you just keep circling to the next question, and in flight or while
   landing your engine sputters for 2.5 seconds. First rocket down on the pad wins. */
const GM_ROCKET = (() => {
  const W = 1200, H = 560, X0 = 150, SP = 330, NQ = 8, SPUT = 2.5, BOOST_T = 2.5, PXK = 5.5, WT = .15;
  const GY = 470, LX = 600, PADW = 64, ALT0 = 380, GRAV = 36, SAFE = 60;
  const COLS = ['#ff7a45', '#3be0ff', '#7dc36b', '#ffd34d', '#b9a7ff', '#ff5d8f'];
  const CNAME = ['Ember orange', 'Ice blue', 'Fern green', 'Solar yellow', 'Lilac', 'Rose'];
  const SLOTS = [
    {k: 'eng', n: 'Engine', stat: 'Flight speed', lv: ['Spark engine', 'Comet engine', 'Nova engine'], tip: ['Flies between worlds at 11 km/s', 'Flies between worlds at 12.5 km/s', 'Flies between worlds at 14 km/s']},
    {k: 'bst', n: 'Boosters', stat: 'Launch boost', lv: ['Puff boosters', 'Kick boosters', 'Thunder boosters'], tip: ['A perfect launch adds 3 km/s, and your landing brakes are gentle', 'A perfect launch adds 5 km/s, with stronger landing brakes', 'A perfect launch adds 7 km/s, with the strongest landing brakes']},
    {k: 'tank', n: 'Fuel tank', stat: 'Fuel', lv: ['Small tank', 'Long tank', 'Mega tank'], tip: ['Stores 1 boost, and 3 seconds of landing fuel', 'Stores 2 boosts, and 4 seconds of landing fuel', 'Stores 3 boosts, and 5 seconds of landing fuel']},
    {k: 'fin', n: 'Fins and hull', stat: 'Handling', lv: ['Light fins', 'Swept fins', 'Armored fins'], tip: ['Asteroid belts slow you by half, and you steer slowly when you land', 'Asteroid belts slow you by a third, and you steer quicker when you land', 'Asteroid belts slow you by a fifth, and you steer quickest when you land']},
  ];
  const PRICE = [0, 250, 550];
  const CRUISE = [11, 12.5, 14], BONUS = [3, 5, 7], BRAKE = [72, 88, 104], CAP = [1, 2, 3], LFUEL = [3, 4, 5], KEEP = [.5, .67, .8], HSPD = [70, 95, 120];
  const PERF = 20 * Math.PI / 180, GOOD = 40 * Math.PI / 180;
  const KIND = {moon: {r: 13, sl: 0, w: 1.45, n: 'moon'}, planet: {r: 23, sl: 1.5, w: 1.25, n: 'planet'}, giant: {r: 38, sl: 3, w: .85, n: 'giant planet'}, home: {r: 34, sl: 0, w: 1.05, n: 'home'}, dest: {r: 62, sl: 0, w: 0, n: 'planet'}};
  const NAMES = {moon: ['Pip', 'Nib', 'Tock', 'Wisp', 'Fennel', 'Dot', 'Quill', 'Brisk', 'Lumo', 'Sprig'],
    planet: ['Kessa', 'Mirro', 'Pell', 'Zuri', 'Ondo', 'Lyre', 'Teska', 'Varn', 'Corra', 'Isel'],
    giant: ['Vasta', 'Orrum', 'Belloc', 'Tyrian', 'Magnor', 'Halvane', 'Grendal']};
  const PCOL = [['#e9a35c', '#b86a2c'], ['#7cc6a0', '#3f8a68'], ['#c49be8', '#7d55a8'], ['#e8d07a', '#b29433'], ['#e57f8a', '#a8434f'], ['#79a8e8', '#3f66a8']];
  const DEST = [{n: 'Rubra', c: ['#e2704a', '#8c3220'], sky: ['#1a0c1e', '#6a2a2a', '#c4683f'], g: ['#b04a2e', '#6e2818']},
    {n: 'Glacis', c: ['#bfe8ff', '#5a8fc0'], sky: ['#0a1030', '#28406e', '#7fa8d0'], g: ['#d8ecf8', '#8fb0cc']},
    {n: 'Verdana', c: ['#8fd07a', '#3f7a36'], sky: ['#081a1a', '#1f4a40', '#6aa07a'], g: ['#6a9a4a', '#3a5a2a']}];
  const PLANS = [['eng', 'bst', 'tank', 'fin'], ['bst', 'tank', 'eng', 'fin'], ['fin', 'eng', 'tank', 'bst']];
  let R0, ST, $;
  const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
  const f0 = n => n.toFixed(0), f1 = n => n.toFixed(1);
  const me = () => R0.ps.find(p => p.me);
  const mass = k => k.eng + k.bst + k.tank + k.fin;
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
    const L = +r.len; r.NC = L >= 2 && L <= 8 ? L : 4;
    Object.assign(r, {stage: 'shop', cr: 0, earned: 0, qn: 0, streak: 0, wsRight: 0, ts: 1, clock: 0, q: null, wsDone: false});
    let saved = null; try { saved = store.get('fb.rocket', null); } catch(e){}
    r.kit = {eng: 1, bst: 1, tank: 1, fin: 1};
    r.col = saved && saved.col >= 0 && saved.col < COLS.length ? saved.col : 0;
    r.bots = gmBots(3).map((b, k) => ({...b, kit: {eng: 1, bst: 1, tank: 1, fin: 1}, cr: 0, streak: 0, plan: PLANS[k % PLANS.length]}));
    r.mood = () => r.stage === 'shop' ? 'shop' : r.ps && (me().land || me().fin) ? 'land' : 'main';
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
      <p class="rk-qq">${qInline(r.q.q)}</p><div class="rc-ans">${r.q.ch.map((c, i) => `<button class="rc-a" data-gans="${i}"><span class="rc-k">${i + 1}</span><span>${qInline(c)}</span></button>`).join('')}</div><div class="rk-qfb" id="rkQfb"></div>`;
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


  /* ---- the star chart: columns of worlds, each drifting on its own orbit, and asteroid belts across some gaps ---- */
  const colX = c => X0 + c * SP;
  const BR = b => KIND[b.k].r;
  const orO = b => BR(b) + (b.k === 'giant' ? 22 : 18);
  function bodyArt(b){
    const r = BR(b), id = `rkb${b.id}`;
    if (b.k === 'moon') return `<circle r="${r}" fill="#b9bcc6"/><circle cx="-4" cy="-3" r="3.4" fill="#8f939e"/><circle cx="4" cy="4" r="2.4" fill="#8f939e"/><circle cx="5" cy="-5" r="1.6" fill="#9a9ea8"/><circle r="${r}" fill="url(#rkShade)"/>`;
    if (b.k === 'home') return `<circle r="${r}" fill="#3f86d8"/><path d="M-22 -14 q10 -8 18 -2 q4 8 -6 12 q-10 2 -12 -10Z M6 8 q10 -6 16 2 q-2 12 -12 12 q-8 -4 -4 -14Z M4 -26 q8 2 10 8 q-6 2 -10 -2Z" fill="#6cc26a"/><circle r="${r}" fill="url(#rkShade)"/><circle r="${r + 5}" fill="none" stroke="#8fd3ff" stroke-width="3" opacity=".35"/>`;
    if (b.k === 'dest'){ const d = R0.G.dest.look; return `<circle r="${r + 14}" fill="${d.c[0]}" opacity=".14"/><circle r="${r}" fill="${d.c[0]}"/><circle cx="-18" cy="-14" r="9" fill="${d.c[1]}" opacity=".45"/><circle cx="20" cy="12" r="13" fill="${d.c[1]}" opacity=".4"/><circle cx="-6" cy="26" r="6" fill="${d.c[1]}" opacity=".45"/><circle r="${r}" fill="url(#rkShade)"/>`; }
    const [c1, c2] = PCOL[b.hue];
    if (b.k === 'planet') return `<circle r="${r}" fill="${c1}"/><path d="M${-r} -4 Q0 4 ${r} -6 L${r} 2 Q0 12 ${-r} 4Z" fill="${c2}" opacity=".45"/><circle r="${r}" fill="url(#rkShade)"/>${b.ring ? `<ellipse rx="${r + 12}" ry="6" fill="none" stroke="${c1}" stroke-width="3" opacity=".8" transform="rotate(-18)"/>` : ''}`;
    // a giant: bands, a storm spot, a faint glow for its deep gravity, and rings
    return `<circle r="${r + 16}" fill="${c1}" opacity=".08"/><circle r="${r + 8}" fill="${c1}" opacity=".1"/><clipPath id="${id}"><circle r="${r}"/></clipPath><g clip-path="url(#${id})"><rect x="${-r}" y="${-r}" width="${2 * r}" height="${2 * r}" fill="${c1}"/>${[-26, -12, 2, 16, 28].map((y, k) => `<path d="M${-r} ${y} Q0 ${y + (k % 2 ? 5 : -5)} ${r} ${y} V${y + 6} Q0 ${y + 6 + (k % 2 ? 5 : -5)} ${-r} ${y + 6}Z" fill="${c2}" opacity="${k % 2 ? .5 : .32}"/>`).join('')}<ellipse cx="12" cy="10" rx="7" ry="4.5" fill="${c2}" opacity=".7"/></g><circle r="${r}" fill="url(#rkShade)"/><ellipse rx="${r + 22}" ry="9" fill="none" stroke="#f3e2c0" stroke-width="3.5" opacity=".7" transform="rotate(-14)"/>`;
  }
  function course(NC){
    const used = new Set(), bodies = [];
    const nm = k => { const l = NAMES[k].filter(n => !used.has(n)), n = pick(l.length ? l : NAMES[k]); used.add(n); return n; };
    for (let c = 1; c <= NC; c++){
      const n = Math.random() < .3 ? 2 : 3, ys = n === 3 ? [118, 280, 442] : [170, 390];
      const kinds = gmShuffle(['moon', 'planet', 'giant', pick(['moon', 'planet'])]).slice(0, n);
      kinds.forEach((k, j) => bodies.push({id: `${c}${j}`, c, k, name: nm(k), ax: colX(c) + rnd(-34, 34), ay: ys[j] + rnd(-24, 24),
        rr: rnd(24, 54), ph: rnd(0, 6.28), w: (Math.random() < .5 ? -1 : 1) * rnd(.32, .62), hue: Math.floor(Math.random() * PCOL.length), ring: Math.random() < .4}));
    }
    const look = pick(DEST);
    const home = {id: 'h', c: 0, k: 'home', name: 'Homeport', ax: X0 - 20, ay: H / 2, rr: 0, ph: 0, w: 0};
    const dest = {id: 'd', c: NC + 1, k: 'dest', name: look.n, look, ax: colX(NC + 1) + 30, ay: H / 2, rr: 0, ph: 0, w: 0};
    const belts = [], gaps = []; for (let c = 1; c < NC; c++) gaps.push(c);
    gmShuffle(gaps).slice(0, Math.max(1, Math.round(gaps.length * .5))).forEach(c => { const gy = rnd(120, H - 240); belts.push({x: colX(c) + SP / 2, seg: [[46, gy], [gy + 120, H - 46]]}); });
    return {NC, bodies, home, dest, belts};
  }
  const tpos = (b, T) => ({x: b.ax + b.rr * Math.cos(b.ph + b.w * T), y: b.ay + b.rr * .75 * Math.sin(b.ph + b.w * T)});
  const wpos = b => tpos(b, R0.clock * WT);
  const inBelt = (x, y) => R0.G.belts.some(b => Math.abs(x - b.x) <= 26 && b.seg.some(([a, z]) => y >= a && y <= z));
  const segBelt = (x1, y1, x2, y2) => { for (let k = 0; k <= 20; k++){ const t = k / 20; if (inBelt(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t)) return true; } return false; };
  const bodiesIn = c => c === R0.G.NC + 1 ? [R0.G.dest] : R0.G.bodies.filter(b => b.c === c);
  const wrap = a => { a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; };

  /* ---- the rules ---- */
  const wf = k => 1.06 - .02 * (mass(k) - 4);
  const deep = p => p.at && p.at.k === 'giant';
  function orbitXY(p, a){ const q = wpos(p.at), ro = orO(p.at); return {x: q.x + Math.cos(a) * ro, y: q.y + Math.sin(a) * ro}; }
  // how a launch from orbit angle a would aim at b: perfect, fair or weak
  function aimOf(p, a, b){
    const o = orbitXY(p, a), q = wpos(b), d = Math.abs(wrap(a + Math.PI / 2 - Math.atan2(q.y - o.y, q.x - o.x)));
    return d < PERF ? 'perfect' : d < GOOD ? 'fair' : 'weak';
  }
  const launchV = (p, aim) => (CRUISE[p.kit.eng - 1] * wf(p.kit) + KIND[p.at.k].sl + (aim === 'perfect' ? BONUS[p.kit.bst - 1] : 0)) * (aim === 'weak' ? .75 : 1);
  function launch(p){
    const r = R0, aim = aimOf(p, p.a, p.tgt), o = orbitXY(p, p.a);
    Object.assign(p, {st: 'fly', x: o.x, y: o.y, h: p.a + Math.PI / 2, v: launchV(p, aim), from: p.at, armed: false, climb: 0, aim, hops: p.hops + 1, belt: false, flyT: 0});
    if (aim === 'perfect') p.perf++;
    if (p.me){
      gsPlay(aim === 'weak' ? 'toast' : 'thrust');
      pop(aim === 'perfect' ? 'Perfect launch!' : aim === 'fair' ? 'Fair launch' : 'Weak launch', aim === 'weak' ? 'bad' : 'good');
      feed(aim === 'perfect' ? `Perfect launch: you’re flying straight at ${esc(p.tgt.name)} at ${f1(p.v)} km/s.` : aim === 'fair' ? `A fair launch toward ${esc(p.tgt.name)}, at ${f1(p.v)} km/s. Launch at the green mark for a perfect boost.` : `A weak launch: you’re curving the long way round to ${esc(p.tgt.name)}, at ${f1(p.v)} km/s. Launch at the green mark for a perfect boost.`);
      board();
    }
    r.cache = {};
  }
  function arrive(p){
    const b = p.tgt, q = wpos(b);
    if (b.k === 'dest'){ land(p); return; }
    Object.assign(p, {st: 'orbit', at: b, tgt: null, a: Math.atan2(p.y - q.y, p.x - q.x), armed: false, climb: 0, boostT: 0, waitT: 0});
    if (p.me){
      gsPlay('swing');
      feed(`In orbit around ${esc(b.name)}, a ${KIND[b.k].n}. ${b.k === 'giant' ? 'Its deep gravity takes two right answers in a row to break free, but it flings you 3 km/s faster.' : b.k === 'planet' ? 'A right answer arms your launch, and a planet flings you 1.5 km/s faster.' : 'A right answer arms your launch. A moon circles fast, so the green mark comes round often.'}`);
      board();
    }
  }
  function land(p){
    const side = Math.random() < .5 ? -1 : 1;
    p.st = 'land'; p.tgt = null;
    p.land = {x: LX + side * rnd(170, 330), alt: ALT0, vx: 0, vy: 40, fuel: LFUEL[p.kit.tank - 1] + p.ch, brk: false, steer: 0, bounces: 0, late: !p.me && Math.random() > p.acc * .9};
    p.ch = 0; p.sputT = 0; p.boostT = 0;
    if (p.me){
      gsPlay('liftoff'); banner(`Landing on ${R0.G.dest.name}`, 'Hold the brake, steer to the pad, and touch down at 6 m/s or slower.');
      feed(`You’re in ${esc(R0.G.dest.name)}’s sky. Hold the Brake button (or the up arrow key) to slow your fall, and steer with the arrows. Touch down at 6 m/s or slower, on the pad if you can. A right answer adds a second of fuel.`);
      board(); R0.cache = {};
    }
  }
  // an answer, for you or a rival: what a right or wrong one does depends on where you are
  function result(p, ok){
    p.asked++; if (ok) p.right++; else p.wrong++;
    if (p.st === 'orbit'){
      if (p.armed) return {w: 'none'};
      if (!ok){ const was = p.climb; p.climb = 0; return {w: was ? 'slip' : 'circle'}; }
      if (deep(p) && !p.climb){ p.climb = 1; return {w: 'climb'}; }
      p.armed = true; p.waitT = 0; p.tgt = bestTarget(p, false);
      return {w: 'armed'};
    }
    if (p.st === 'fly'){
      if (!ok){ p.sputT = Math.max(p.sputT, SPUT); p.boostT = 0; return {w: 'sputter'}; }
      if (p.ch < CAP[p.kit.tank - 1]){ p.ch++; return {w: 'stored'}; }
      p.boostT = Math.min(6, p.boostT + BOOST_T); return {w: 'fired'};
    }
    if (p.st === 'land'){
      if (!ok){ p.sputT = Math.max(p.sputT, SPUT); return {w: 'lsputter'}; }
      p.land.fuel = Math.min(LFUEL[p.kit.tank - 1] + 4, p.land.fuel + 1); return {w: 'fuel'};
    }
    return {w: 'none'};
  }
  function fire(p){ if (p.st !== 'fly' || p.ch <= 0) return false; p.ch--; p.boostT = Math.min(6, p.boostT + BOOST_T); return true; }
  // the quickest-looking world in the next column: distance, the fling it gives next time, a giant's deep gravity and belts
  function bestTarget(p, noisy){
    const o = orbitXY(p, p.a), v = launchV(p, 'fair') * PXK; let best = null, bv = -1e9;
    bodiesIn(p.at.c + 1).forEach(b => {
      const q = wpos(b), t = Math.hypot(q.x - o.x, q.y - o.y) / v, belt = segBelt(o.x, o.y, q.x, q.y);
      const val = -t + (b.k === 'dest' ? 0 : KIND[b.k].sl * .7) - (b.k === 'giant' ? 2.6 : 0) - (belt ? 3 * (1 - KEEP[p.kit.fin - 1]) * 2 : 0) + (noisy ? rnd(-.8, .8) : 0);
      if (val > bv){ bv = val; best = b; }
    });
    return best;
  }

  /* ---- the rivals ---- */
  function botThink(p, dt){
    const r = R0;
    if (p.st === 'roll' || p.st === 'done') return;
    if (!(p.st === 'orbit' && p.armed) && r.clock >= p.nq){
      const ok = Math.random() < p.acc, res = result(p, ok);
      p.nq = r.clock + gmBotDelay(p) / 1000 + (ok ? 0 : .8);
      if (res.w === 'armed') p.tgt = bestTarget(p, true), p.want = Math.random() < p.acc * .85 ? 'perfect' : 'fair';
    }
    if (p.st === 'orbit' && p.armed && p.tgt){
      p.waitT += dt;
      const aim = aimOf(p, p.a, p.tgt), lap = 2 * Math.PI / KIND[p.at.k].w;
      if (aim === 'perfect' || (aim === 'fair' && (p.want === 'fair' || p.waitT > lap * 1.2)) || p.waitT > lap * 2.2) launch(p);
    }
    if (p.st === 'fly' && p.ch > 0 && p.boostT <= 0 && (p.ch >= CAP[p.kit.tank - 1] || Math.random() < .5 * dt)) fire(p);
    if (p.st === 'land'){
      const L = p.land, want = 26 + L.alt * .2 + (L.late ? 48 : 0);
      L.brk = L.vy > want && L.fuel > 0;
      L.steer = Math.abs(LX - L.x) > 18 ? Math.sign(LX - L.x) : 0;
    }
  }

  /* ---- the race ---- */
  function race(){
    const r = R0; r.stage = 'race'; r.clock = 0; r.t0 = Date.now(); r.hold = {up: false, l: false, rt: false}; r.cache = {}; r.cx = 0;
    try { store.set('fb.rocket', {col: r.col}); } catch(e){}
    r.G = course(r.NC);
    const G = r.G, bc = botCols(), FX = G.dest.ax + 140;
    const mk = (p, i) => ({...p, i, st: 'orbit', at: G.home, a: i * Math.PI / 2 + rnd(-.3, .3), armed: false, climb: 0, tgt: null, x: 0, y: 0, h: 0, v: 0,
      boostT: 0, sputT: 0, ch: 0, right: 0, asked: 0, wrong: 0, hops: 0, perf: 0, land: null, fin: false, ft: 0, nq: 0, waitT: 0});
    r.ps = [mk({me: true, name: 'You', acc: 1, kit: {...r.kit}, col: COLS[r.col]}, 0), ...r.bots.map((b, j) => mk({...b, col: COLS[bc[j]]}, j + 1))];
    r.ps.forEach(p => { const o = orbitXY(p, p.a); p.x = o.x; p.y = o.y; if (!p.me) p.nq = gmBotDelay(p) / 1000; });
    const belts = G.belts.map(b => b.seg.map(([a, z]) => { let s = ''; for (let y = a; y < z; y += 11){ const n = 1 + (Math.random() < .5); for (let k = 0; k < n; k++){ const x = b.x + rnd(-24, 24), yy = y + rnd(-4, 4), rr = rnd(2.5, 6.5); s += `<path d="M${f1(x - rr)} ${f1(yy)} L${f1(x - rr * .4)} ${f1(yy - rr)} L${f1(x + rr * .7)} ${f1(yy - rr * .8)} L${f1(x + rr)} ${f1(yy + rr * .2)} L${f1(x + rr * .2)} ${f1(yy + rr)} L${f1(x - rr * .7)} ${f1(yy + rr * .7)}Z" fill="${pick(['#8a7f75', '#a1968b', '#6f665e'])}" stroke="#3a332e" stroke-width="1"/>`; } } return s; }).join('')).join('');
    const all = [G.home, ...G.bodies, G.dest], sky = G.dest.look.sky, gr = G.dest.look.g;
    const starsAt = (n, w, a, b) => { let s = ''; for (let k = 0; k < n; k++) s += `<circle cx="${f0(rnd(0, w))}" cy="${f0(rnd(0, H))}" r="${f1(rnd(a, b))}" fill="#fff" opacity="${f1(rnd(.25, 1))}"${Math.random() < .15 ? ' class="rk-tw"' : ''}/>`; return s; };
    const tagOf = p => `<g class="rk-tagw"><rect x="-30" y="22" width="60" height="17" rx="8.5" fill="${p.me ? p.col : 'rgba(6,10,34,.8)'}" stroke="${p.col}" stroke-width="2"/><text class="rk-tag${p.me ? ' me' : ''}" y="34.5" text-anchor="middle">${esc(p.me ? 'You' : short(p.name))}</text></g>`;
    const meLast = r.ps.slice().sort((a, b) => !!a.me - !!b.me);
    ST.innerHTML = `<div class="bs-top rk-top"><div class="bs-mapw rk-mapw">
        <svg class="rk-map" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="The star chart seen from above: the worlds you hop between, asteroid belts and the rockets, then the landing on the far planet">
          <defs><radialGradient id="rkShade" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></radialGradient>
            <radialGradient id="rkNeb1"><stop offset="0" stop-color="#7b4cc9" stop-opacity=".38"/><stop offset="1" stop-color="#7b4cc9" stop-opacity="0"/></radialGradient>
            <radialGradient id="rkNeb2"><stop offset="0" stop-color="#2a8fbf" stop-opacity=".3"/><stop offset="1" stop-color="#2a8fbf" stop-opacity="0"/></radialGradient>
            <linearGradient id="rkSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset=".6" stop-color="${sky[1]}"/><stop offset="1" stop-color="${sky[2]}"/></linearGradient>
            <linearGradient id="rkGround" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${gr[0]}"/><stop offset="1" stop-color="${gr[1]}"/></linearGradient></defs>
          <g id="rkChart">
            <rect width="${W}" height="${H}" fill="#060a22"/>
            <g id="rkFar">${Array.from({length: 4}, (_, k) => `<ellipse cx="${f0(rnd(100, FX * .4 + W))}" cy="${f0(rnd(60, H - 60))}" rx="${f0(rnd(220, 360))}" ry="${f0(rnd(120, 200))}" fill="url(#rkNeb${1 + k % 2})"/>`).join('')}${starsAt(140, FX * .4 + W, .4, 1.1)}</g>
            <g id="rkNear">${starsAt(110, FX * .75 + W, .8, 1.9)}</g>
            <g id="rkWorld">
              <g>${G.bodies.map(b => `<ellipse cx="${f0(b.ax)}" cy="${f0(b.ay)}" rx="${f0(b.rr)}" ry="${f0(b.rr * .75)}" fill="none" stroke="#fff" stroke-width="1.5" stroke-dasharray="3 7" opacity=".16"/>`).join('')}</g>
              <g>${belts}</g>
              <g id="rkBodies">${all.map(b => `<g class="rk-bd" data-bd="${b.id}"><circle class="rk-ring" r="${orO(b)}" fill="none" stroke-width="2" stroke-dasharray="4 6"/><g class="rk-ba">${bodyArt(b)}</g><text class="rk-bn${b.k === 'dest' ? ' big' : ''}" y="${BR(b) + (b.k === 'giant' ? 32 : 20) + (b.k === 'dest' ? 0 : 6)}" text-anchor="middle">${esc(b.name)}</text></g>`).join('')}</g>
              <g id="rkTrails"></g>
              <g id="rkGuide"><path id="rkWinY" fill="none" stroke="#ffd34d" stroke-width="7" stroke-linecap="round" opacity=".75"/><path id="rkWinG" fill="none" stroke="#7dff9a" stroke-width="9" stroke-linecap="round"/><path id="rkAim" fill="none" stroke="#fff" stroke-width="2.5" stroke-dasharray="5 7" opacity=".8"/></g>
              <g id="rkRockets">${meLast.map(p => `<g class="rk-r${p.me ? ' me' : ''}" data-r="${p.i}"><g class="rk-rot"><g transform="scale(${p.me ? .32 : .27})">${rocketArt(p.kit, p.col)}</g></g>${tagOf(p)}</g>`).join('')}</g>
            </g>
          </g>
          <g id="rkLand" class="rk-off">
            <rect width="${W}" height="${H}" fill="url(#rkSky)"/>
            <g>${(() => { let s = ''; for (let k = 0; k < 90; k++) s += `<circle cx="${f0(rnd(0, W))}" cy="${f0(rnd(0, GY - 160))}" r="${f1(rnd(.5, 1.6))}" fill="#fff" opacity="${f1(rnd(.2, .8))}"/>`; return s; })()}</g>
            <circle cx="1010" cy="90" r="46" fill="#cfd3e0" opacity=".85"/><circle cx="996" cy="80" r="9" fill="#aab0c0"/><circle cx="1024" cy="104" r="6" fill="#aab0c0"/>
            <path d="M0 ${GY - 40} L90 ${GY - 96} L170 ${GY - 58} L260 ${GY - 120} L360 ${GY - 52} L430 ${GY - 80} L470 ${GY - 30} V${GY + 4} H0Z" fill="${gr[1]}" opacity=".55"/>
            <path d="M730 ${GY - 30} L800 ${GY - 92} L880 ${GY - 60} L980 ${GY - 132} L1080 ${GY - 70} L1200 ${GY - 104} V${GY + 4} H730Z" fill="${gr[1]}" opacity=".55"/>
            <rect x="0" y="${GY}" width="${W}" height="${H - GY}" fill="url(#rkGround)"/>
            ${[[140, 506, 16], [300, 520, 10], [860, 512, 14], [1040, 528, 9], [420, 540, 7]].map(([x, y, rr]) => `<ellipse cx="${x}" cy="${y}" rx="${rr}" ry="${rr * .35}" fill="#000" opacity=".18"/>`).join('')}
            <g><rect x="${LX - PADW}" y="${GY - 6}" width="${PADW * 2}" height="12" rx="3" fill="#3a3f4d" stroke="#1b1d24" stroke-width="2"/><rect x="${LX - PADW + 10}" y="${GY - 6}" width="${PADW * 2 - 20}" height="5" fill="#ffd34d"/>${[-1, -.33, .33, 1].map(k => `<circle class="rk-blink" cx="${LX + k * (PADW - 6)}" cy="${GY - 8}" r="3.4" fill="#7dff9a"/>`).join('')}<text class="rk-padt" x="${LX}" y="${GY + 30}" text-anchor="middle">LANDING PAD</text></g>
            <g id="rkLR">${meLast.map(p => `<g class="rk-lr${p.me ? ' me' : ''}" data-lr="${p.i}" style="display:none"><g transform="scale(${p.me ? .5 : .36})"><g class="rk-legs"><path d="M-13 26 L-26 46 M13 26 L26 46" stroke="#2b2f3a" stroke-width="4"/><path d="M-31 46 H-21 M21 46 H31" stroke="#2b2f3a" stroke-width="4" stroke-linecap="round"/></g><g class="rk-lfl"><path d="M-9 34 Q0 70 9 34Z" fill="#ff6a3d"/><path d="M-5 34 Q0 56 5 34Z" fill="#ffd166"/></g>${rocketArt(p.kit, p.col)}</g><g class="rk-ltag"><rect x="-30" y="${p.me ? 30 : 24}" width="60" height="17" rx="8.5" fill="${p.me ? p.col : 'rgba(6,10,34,.8)'}" stroke="${p.col}" stroke-width="2"/><text class="rk-tag${p.me ? ' me' : ''}" y="${p.me ? 42.5 : 36.5}" text-anchor="middle">${esc(p.me ? 'You' : short(p.name))}</text></g></g>`).join('')}</g>
          </g>
          <text id="rkPop" class="rk-pop" x="600" y="140" text-anchor="middle"></text>
          <g id="rkBan" class="rk-ban"><rect x="330" y="24" width="540" height="68" rx="16" fill="rgba(6,10,34,.82)" stroke="#3be0ff" stroke-width="2"/><text id="rkBanT" class="rk-bant" x="600" y="54" text-anchor="middle"></text><text id="rkBanS" class="rk-bans" x="600" y="78" text-anchor="middle"></text></g>
        </svg>
        <div class="rc-hud"><button class="rc-back" data-gx="leave">← Abort mission</button><span class="g-bar-sp"></span><div class="rc-score"><b id="rkTogo"></b><small id="rkTogoL">hops left</small></div><div class="rc-score"><b id="rcRight">0/0</b><small>right</small></div><div class="rc-place" id="rcPlace">1st</div></div>
        <div class="rk-ctl" id="rkCtl" data-mode="">
          <button class="rk-launch" data-rkl aria-label="Launch (up arrow or space)"><b>Launch</b><small id="rkAimT"></small></button>
          <button class="rk-boost" data-rkb aria-label="Fire a boost (up arrow or space)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 C15 6 16 10 15 15 H9 C8 10 9 6 12 3Z M9 15 L7 19 M15 15 L17 19 M12 16 V21" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg><b>Boost</b><span class="rk-pips" id="rkPips"></span></button>
          <button class="rk-st" data-rkh="l" aria-label="Steer left (hold, or hold the left arrow key)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5 L8 12 L15 19" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
          <button class="rk-brake" data-rkh="up" aria-label="Brake (hold, or hold the up arrow key)"><b>Brake</b><span class="rk-fuel"><i id="rkFuel"></i></span></button>
          <button class="rk-st" data-rkh="rt" aria-label="Steer right (hold, or hold the right arrow key)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5 L16 12 L9 19" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
        </div>
        <div class="rc-meter rk-meter" id="rcMeter"></div>
      </div>
      <div class="bs-prog"><span class="bs-pl">Homeport</span><div class="bs-track" id="rkTrack"></div><span class="bs-pl">${esc(G.dest.name)}</span></div></div>
      <div class="rc-main"><div class="rc-board"><div class="rc-bh"><span id="rcTag"></span><span id="rkHint"></span></div><p id="rcQ"></p></div>
        <div class="rc-ans" id="rcAns"></div>
        <div class="rc-foot"><div class="rc-feed" id="rcFeed">Everyone races at once, and no question has a clock. You’re circling Homeport: answer a question right to arm your launch, then launch at the green mark on your orbit for a perfect boost. Hop world to world to ${esc(G.dest.name)}, then land on its pad.</div></div></div>`;
    gsPlay('liftoff');
    r.bmode = ''; board();
    render(0);
    r.last = 0;
    const loop = now => {
      if (GMR !== r || r.done) return;
      r.raf = requestAnimationFrame(loop);
      const dt = r.last ? Math.min(.1, (now - r.last) / 1000) * r.ts : 0; r.last = now;
      if (dt > 0) sim(dt);
      render(dt);
    };
    r.raf = requestAnimationFrame(loop);
    r.timers.push(() => cancelAnimationFrame(r.raf));
  }

  /* ---- every moment of the race, for everyone at once ---- */
  function sim(dt){
    const r = R0; r.clock += dt;
    r.ps.forEach(p => {
      p.boostT = Math.max(0, p.boostT - dt); p.sputT = Math.max(0, p.sputT - dt);
      if (!p.me) botThink(p, dt);
      if (p.st === 'orbit'){
        p.a += KIND[p.at.k].w * dt; const o = orbitXY(p, p.a); p.x = o.x; p.y = o.y; p.h = p.a + Math.PI / 2;
      } else if (p.st === 'fly'){
        p.flyT += dt;
        const q = wpos(p.tgt), d = Math.hypot(q.x - p.x, q.y - p.y), want = Math.atan2(q.y - p.y, q.x - p.x);
        const rate = 1.5 + 160 / Math.max(20, d) + (p.flyT > 12 ? 3 : 0), dh = wrap(want - p.h);
        p.h += Math.max(-rate * dt, Math.min(rate * dt, dh));
        const belt = inBelt(p.x, p.y);
        if (belt && !p.belt && p.me){ gsPlay('dent'); pop('Asteroid belt: slowed down', 'bad'); }
        p.belt = belt;
        let v = p.v + (p.boostT > 0 ? 4 : 0); if (p.sputT > 0) v *= .55; if (belt) v *= KEEP[p.kit.fin - 1];
        p.sp = v; const s = v * PXK * dt;
        p.x += Math.cos(p.h) * s; p.y += Math.sin(p.h) * s;
        p.y = Math.max(20, Math.min(H - 20, p.y));
        if (Math.hypot(q.x - p.x, q.y - p.y) <= orO(p.tgt)) arrive(p);
      } else if (p.st === 'land'){
        const L = p.land;
        if (p.me){ L.brk = r.hold.up; L.steer = (r.hold.rt ? 1 : 0) - (r.hold.l ? 1 : 0); }
        const on = L.brk && L.fuel > 0;
        let th = on ? BRAKE[p.kit.bst - 1] - 3 * (mass(p.kit) - 4) : 0; if (p.sputT > 0) th *= .35;
        if (on) L.fuel = Math.max(0, L.fuel - dt);
        L.burn = on;
        L.vy = Math.max(-70, L.vy + (GRAV - th) * dt);
        L.vx += (L.steer * HSPD[p.kit.fin - 1] - L.vx) * Math.min(1, 4 * dt);
        L.x = Math.max(50, Math.min(W - 50, L.x + L.vx * dt));
        L.alt = Math.min(ALT0 + 40, L.alt - L.vy * dt);
        if (L.alt <= 0){
          L.alt = 0;
          if (L.vy > SAFE){
            const hit = L.vy; L.vy = -hit * .4; L.bounces++; L.late = false;
            if (p.me){ gsPlay('dent'); pop(`Too fast (${f1(hit / 10)} m/s), so you bounced`, 'bad'); }
          } else {
            const off = Math.max(0, Math.abs(L.x - LX) - PADW + 10), roll = off / 45;
            L.vy = 0; L.vx = 0; L.down = r.clock; L.roll = roll; L.rx = L.x; p.fin = true; p.ft = r.clock + roll; p.st = roll > 0 ? 'roll' : 'done';
            if (p.me){ gsPlay('touch'); pop(roll > 0 ? 'Down! Driving over to the pad' : 'Down on the pad!', 'good'); landedMe(); }
          }
        }
      } else if (p.st === 'roll'){
        const L = p.land, f = Math.min(1, (r.clock - L.down) / L.roll); L.x = L.rx + (LX + (L.rx < LX ? -1 : 1) * (PADW - 22) - L.rx) * f;
        if (r.clock >= p.ft){ p.st = 'done'; if (p.me) landedMe(); }
      }
    });
    if (r.stage === 'race' && !r.endT && r.ps.every(p => p.me || p.st === 'done')){ r.endT = r.clock + 30; banner('Everyone else has landed', 'You have 30 seconds to touch down.'); }
    if (r.stage === 'race' && r.endT && r.clock >= r.endT && me().st !== 'done'){ r.stage = 'end'; $('#rcAns').innerHTML = ''; $('#rcQ').textContent = 'The race is over.'; gmLater(finish, 1200); }
  }
  function pop(t, cls){
    const e = $('#rkPop'); if (!e) return;
    const m = me(), r = R0, x = m.land ? m.land.x : m.x - r.cx, y = m.land ? GY - m.land.alt - 80 : m.y - 52;
    e.setAttribute('x', f0(Math.max(130, Math.min(W - 130, x)))); e.setAttribute('y', f0(Math.max(36, Math.min(H - 24, y))));
    e.textContent = t; e.setAttribute('class', `rk-pop ${cls}`); e.getBoundingClientRect(); e.setAttribute('class', `rk-pop ${cls} go`);
  }
  function banner(t, s){
    const b = $('#rkBan'); if (!b) return; $('#rkBanT').textContent = t; $('#rkBanS').textContent = s;
    b.classList.add('on'); clearTimeout(R0.banT); R0.banT = setTimeout(() => b.classList.remove('on'), 3400);
  }

  /* ---- drawing, every frame ---- */
  function setT(el, t){ if (el && el.__t !== t){ el.setAttribute('transform', t); el.__t = t; } }
  function show(el, on){ if (el && el.__on !== on){ el.style.display = on ? '' : 'none'; el.__on = on; } }
  function setA(el, a, v){ if (el && el.__a !== a + v){ el.setAttribute(a, v); el.__a = a + v; } }
  function txt(id, s){ const c = R0.cache; if (c[id] === s) return; c[id] = s; const e = $(id); if (e) e.textContent = s; }
  function html(id, s){ const c = R0.cache; if (c[id] === s) return; c[id] = s; const e = $(id); if (e) e.innerHTML = s; }
  const hitB = (a, b) => a.x1 < b.x2 && b.x1 < a.x2 && a.y1 < b.y2 && b.y1 < a.y2;
  // keeps name tags off each other and off the rockets. Each tag holds its spot while that spot is clear, and only moves
  // when it has been covered for a moment (or a better spot has been clear for a while), then glides there, so tags
  // don't jump about as rockets circle a world
  function untangle(tags, fixed, dt){
    const taken = [];
    tags.forEach(t => {
      if (!t.el) return;
      const st = t.st, hits = d => { const b = t.box(d); return fixed.filter(o => hitB(b, o)).length + taken.filter(o => hitB(b, o)).length * 2; };
      let best = t.opts[0], fewest = Infinity;
      for (const d of t.opts){ const n = hits(d); if (n < fewest){ best = d; fewest = n; if (!n) break; } }
      if (st.d == null || !t.opts.includes(st.d) || !dt){ st.d = best; st.y = best; st.wait = 0; }
      else if (best !== st.d){
        const now = hits(st.d), worse = now > fewest, earlier = !now && !fewest && t.opts.indexOf(best) < t.opts.indexOf(st.d);
        st.wait = worse || earlier ? (st.wait || 0) + dt : 0;
        if (st.wait > (worse ? .9 : 2.5)){ st.d = best; st.wait = 0; }
      } else st.wait = 0;
      st.y = dt ? st.y + (st.d - st.y) * Math.min(1, 9 * dt) : st.d;
      if (Math.abs(st.y - st.d) < .3) st.y = st.d;
      setT(t.el, Math.abs(st.y) > .05 ? `translate(0 ${f1(st.y)})` : ''); taken.push(t.box(st.d));
    });
  }
  const arcPath = (p, ok) => {
    const q = wpos(p.at), ro = orO(p.at), N = 90; let d = '', run = false;
    for (let k = 0; k <= N; k++){
      const a = k / N * 2 * Math.PI, g = ok(aimOf(p, a, p.tgt));
      if (g){ const x = q.x + Math.cos(a) * ro, y = q.y + Math.sin(a) * ro; d += `${run ? 'L' : 'M'}${f1(x)} ${f1(y)} `; }
      run = g;
    }
    return d;
  };
  function render(dt){
    const r = R0, m = me(); if (!$('#rkWorld')) return;
    const landView = m.st === 'land' || m.st === 'roll' || m.st === 'done';
    const goal = Math.max(0, Math.min(r.G.dest.ax + 170 - W, m.x - 430));
    r.cx = dt ? r.cx + (goal - r.cx) * Math.min(1, 3 * dt) : goal;
    setT($('#rkWorld'), `translate(${f1(-r.cx)} 0)`); setT($('#rkNear'), `translate(${f1(-r.cx * .5)} 0)`); setT($('#rkFar'), `translate(${f1(-r.cx * .22)} 0)`);
    const tg = m.st === 'orbit' && m.armed ? m.tgt : null, choices = tg ? bodiesIn(m.at.c + 1) : [];
    [r.G.home, ...r.G.bodies, r.G.dest].forEach(b => {
      const el = b.el || (b.el = ST.querySelector(`[data-bd="${b.id}"]`)); if (!el) return; const q = wpos(b);
      setT(el, `translate(${f1(q.x)} ${f1(q.y)})`);
      setA(el, 'class', `rk-bd${b === tg ? ' tgt' : choices.includes(b) ? ' opt' : ''}`);
    });
    r.ps.forEach(p => {
      const el = p.el || (p.el = ST.querySelector(`[data-r="${p.i}"]`)); if (!el) return;
      setT(el, `translate(${f1(p.x)} ${f1(p.y)})`);
      setT(p.rotEl || (p.rotEl = el.querySelector('.rk-rot')), `rotate(${f1(p.h * 180 / Math.PI + 90)})`);
      setA(el, 'class', `rk-r${p.me ? ' me' : ''}${p.st === 'fly' ? ' burn' : ''}${p.boostT > 0 ? ' boost' : ''}${p.sputT > 0 && p.st === 'fly' ? ' hurt' : ''}${p.st === 'orbit' && p.armed ? ' armed' : ''}${p.land ? ' gone' : ''}`);
    });
    if (!landView){
      const up = r.ps.filter(p => !p.land).sort((a, b) => !!b.me - !!a.me);
      const rk = up.map(p => ({x1: p.x - 14, x2: p.x + 14, y1: p.y - 16, y2: p.y + 16}));
      const names = [r.G.home, ...r.G.bodies, r.G.dest].map(b => {  // a world's name sits below it, or above when a rocket covers it
        const q = wpos(b), big = b.k === 'dest', w = b.name.length * (big ? 5.2 : 4.1) + 4, yb = BR(b) + (b.k === 'giant' ? 32 : 20) + (big ? 0 : 6), ya = -BR(b) - 10;
        const box = y => ({x1: q.x - w, x2: q.x + w, y1: q.y + y - (big ? 15 : 12), y2: q.y + y + 3});
        // a world's name also holds its place until a rocket has covered it for a moment, so it doesn't flicker as rockets orbit
        const ideal = rk.some(o => hitB(box(yb), o)) && !rk.some(o => hitB(box(ya), o));
        b.nWait = ideal !== !!b.nUp && dt ? (b.nWait || 0) + dt : 0;
        if (!dt || b.nWait > .6){ b.nUp = ideal; b.nWait = 0; }
        const y = b.nUp ? ya : yb;
        setT(b.nEl || (b.nEl = b.el && b.el.querySelector('.rk-bn')), y === yb ? '' : `translate(0 ${f1(ya - yb)})`);
        return box(y);
      });
      untangle(up.map(p => ({el: p.tagEl || (p.tagEl = p.el && p.el.querySelector('.rk-tagw')), st: p.tagS || (p.tagS = {}), opts: [0, -60, 16, -84, 40], box: d => ({x1: p.x - 31, x2: p.x + 31, y1: p.y + 22 + d, y2: p.y + 39 + d})})),
        [...rk, ...names], dt);
    }
    // your launch window: green for a perfect launch, yellow for a fair one, and where you'd head if you launched now
    if (tg){
      setA($('#rkWinG'), 'd', arcPath(m, a => a === 'perfect')); setA($('#rkWinY'), 'd', arcPath(m, a => a !== 'weak'));
      const L = 90; setA($('#rkAim'), 'd', `M${f1(m.x)} ${f1(m.y)} L${f1(m.x + Math.cos(m.h) * L)} ${f1(m.y + Math.sin(m.h) * L)}`);
    } else { setA($('#rkWinG'), 'd', ''); setA($('#rkWinY'), 'd', ''); setA($('#rkAim'), 'd', ''); }
    html('#rkTrails', r.ps.filter(p => p.st === 'fly').map(p => { const q = wpos(p.tgt); return `<path d="M${f0(p.x)} ${f0(p.y)} L${f0(q.x)} ${f0(q.y)}" stroke="${p.col}" stroke-width="${p.me ? 3 : 2}" stroke-dasharray="6 8" opacity="${p.me ? .8 : .4}"/>`; }).join(''));
    // the landing, seen from the side
    $('#rkLand').classList.toggle('rk-off', !landView); $('#rkChart').classList.toggle('rk-dim', landView);
    if (landView){
      const lt = [];
      r.ps.slice().sort((a, b) => !!b.me - !!a.me).forEach(p => {
        const el = p.lrEl || (p.lrEl = ST.querySelector(`[data-lr="${p.i}"]`)); if (!el) return;
        show(el, !!p.land); if (!p.land) return;
        const L = p.land, s = p.me ? .5 : .36, x = L.x, y = GY - L.alt - 46 * s;
        setT(el, `translate(${f1(x)} ${f1(y)})`);
        setA(el, 'class', `rk-lr${p.me ? ' me' : ''}${L.burn && p.st === 'land' ? ' burn' : ''}${p.sputT > 0 && p.st === 'land' ? ' hurt' : ''}${p.st !== 'land' ? ' down' : ''}`);
        lt.push({p, x, y});
      });
      untangle(lt.map(({p, x, y}) => { const t = y + (p.me ? 30 : 24); return {el: p.ltEl || (p.ltEl = p.lrEl.querySelector('.rk-ltag')), st: p.ltS || (p.ltS = {}), opts: [0, 20, -70], box: d => ({x1: x - 31, x2: x + 31, y1: t + d, y2: t + d + 17})}; }),
        lt.map(({p, x, y}) => p.me ? {x1: x - 18, x2: x + 18, y1: y - 30, y2: y + 23} : {x1: x - 13, x2: x + 13, y1: y - 22, y2: y + 17}), dt);
    }
    hud();
  }
  const prog = p => p.st === 'done' ? 1 : p.land ? .9 + .09 * (1 - p.land.alt / ALT0) : Math.max(0, Math.min(.89, (p.x - R0.G.home.ax) / (R0.G.dest.ax - R0.G.home.ax) * .89));
  const order = () => R0.ps.slice().sort((a, b) => (b.fin - a.fin) || (a.fin && b.fin ? a.ft - b.ft : prog(b) - prog(a)) || (a.me ? -1 : 1));
  const placeOf = p => order().indexOf(p) + 1;
  function hud(){
    const r = R0, m = me(), cap = CAP[m.kit.tank - 1], landing = !!m.land;
    txt('#rkTogo', landing ? '0' : String(m.st === 'fly' ? r.G.dest.c - m.tgt.c + 1 : r.G.dest.c - m.at.c));
    txt('#rcRight', `${m.right}/${m.asked}`);
    txt('#rcPlace', `${gmOrd(placeOf(m))} place`);
    const mode = m.st === 'orbit' && m.armed ? 'launch' : m.st === 'fly' ? 'fly' : m.st === 'land' ? 'land' : '';
    const ctl = $('#rkCtl'); if (ctl && ctl.dataset.mode !== mode) ctl.dataset.mode = mode;
    if (mode === 'launch'){ const aim = aimOf(m, m.a, m.tgt); txt('#rkAimT', {perfect: 'Perfect now', fair: 'Fair now', weak: 'Wait for green'}[aim]); const b = $('[data-rkl]'); setA(b, 'class', `rk-launch q-${aim}`); }
    if (mode === 'fly'){ html('#rkPips', Array.from({length: cap}, (_, k) => `<i class="${k < m.ch ? 'on' : ''}"></i>`).join('')); const b = $('[data-rkb]'); if (b){ const can = m.ch > 0; if (b.disabled === can) b.disabled = !can; } }
    if (mode === 'land'){ const f = $('#rkFuel'); if (f) f.style.width = `${f0(Math.min(100, m.land.fuel / (LFUEL[m.kit.tank - 1] + 1) * 100))}%`; }
    let mt;
    if (m.st === 'done') mt = `<span class="rk-cool">Landed</span><span>${m.land.roll > 0 ? `Touched down beside the pad and drove over, ${gmClock(Math.round(m.ft))} in` : `Down on the pad, ${gmClock(Math.round(m.ft))} in`}</span>`;
    else if (m.st === 'roll') mt = '<span class="rk-cool">Down</span><span>Driving over to the pad</span>';
    else if (m.st === 'land'){
      const L = m.land, vs = L.vy / 10, off = Math.round((L.x - LX) / 40);
      mt = `<span>Height <b>${f0(L.alt)}</b> m</span><span class="${L.vy > SAFE ? 'rk-hot' : 'rk-cool'}">${vs >= 0 ? `Falling at <b>${f1(vs)}</b> m/s` : `Rising at <b>${f1(-vs)}</b> m/s`} (safe: 6 or less)</span><span>${Math.abs(L.x - LX) <= PADW - 10 ? 'Over the pad' : `${Math.abs(off)} ${Math.abs(off) === 1 ? 'step' : 'steps'} ${off < 0 ? 'left' : 'right'} of the pad`}</span>${L.fuel <= 0 ? '<span class="rk-hot">Out of fuel</span>' : m.sputT > 0 ? '<span class="rk-hot">Brakes sputtering</span>' : ''}`;
    } else if (m.st === 'fly') mt = `<span>Flying to <b>${esc(m.tgt.name)}</b></span><span>Speed <b>${f1(m.sp || m.v)}</b> km/s</span>${m.sputT > 0 ? '<span class="rk-hot">Engine sputtering</span>' : m.boostT > 0 ? '<span class="rk-cool">Boosting</span>' : m.belt ? '<span class="rk-hot">In the asteroid belt</span>' : ''}`;
    else mt = `<span>${m.at.k === 'home' ? 'Circling' : 'In orbit around'} <b>${esc(m.at.name)}</b></span>${m.armed ? `<span class="rk-cool">Launch armed: launch at the green mark</span>` : deep(m) ? `<span class="rk-hot">${m.climb ? '1 more right answer to break free' : 'Deep gravity: 2 right answers in a row to break free'}</span>` : '<span>Answer right to arm your launch</span>'}`;
    html('#rcMeter', mt);
    if (r.bmode === 'q' && !r.locked) txt('#rkHint', hintOf(m));  // a question asked in flight counts for orbit once you arrive
    html('#rkTrack', r.ps.map(p => `<i class="${p.me ? 'me' : ''}" style="left:${(prog(p) * 100).toFixed(1)}%;background:${p.col}" title="${p.me ? 'You' : esc(p.name)}">${p.me ? 'You' : ''}</i>`).join(''));
  }

  /* ---- the board under the chart: a question, or where to aim once your launch is armed ---- */
  function board(){
    const r = R0, m = me(); if (r.stage !== 'race') return;
    if (m.st === 'roll' || m.st === 'done'){ r.bmode = 'msg'; $('#rcAns').innerHTML = ''; $('#rcTag').textContent = ''; R0.cache['#rkHint'] = null; $('#rkHint').textContent = ''; $('#rcQ').textContent = m.st === 'roll' ? 'Driving over to the landing pad.' : `You landed on ${r.G.dest.name}.`; return; }
    if (m.st === 'orbit' && m.armed){ if (r.bmode !== 'pick' || r.pickFor !== m.at) aimBoard(); return; }
    if (r.bmode === 'q' && !r.locked) return;  // the question on the board still counts
    ask();
  }
  const hintOf = m => m.st === 'orbit' ? (deep(m) && m.climb ? '1 more right answer breaks free' : deep(m) ? 'Two right in a row break free' : 'A right answer arms your launch') : m.st === 'fly' ? 'A right answer stores a boost' : 'A right answer adds landing fuel';
  function ask(){
    const r = R0, m = me();
    r.q = gmNextQ(); r.locked = false; r.bmode = 'q';
    $('#rcTag').textContent = r.q.tag || '';
    txt('#rkHint', hintOf(m));
    $('#rcQ').innerHTML = qInline(r.q.q);
    $('#rcAns').innerHTML = r.q.ch.map((c, i) => `<button class="rc-a" data-gans="${i}"><span class="rc-k">${i + 1}</span><span>${qInline(c)}</span></button>`).join('');
  }
  function aimBoard(){
    const r = R0, m = me(); r.bmode = 'pick'; r.pickFor = m.at;
    const o = orbitXY(m, m.a);
    $('#rcTag').textContent = 'Launch armed'; R0.cache['#rkHint'] = null; $('#rkHint').textContent = 'Launch at the green mark for a perfect boost';
    $('#rcQ').textContent = m.at.c + 1 > r.G.NC ? `Next stop: ${r.G.dest.name}. Launch when you pass the green mark.` : 'Pick a world in the next column, then launch when you pass the green mark.';
    $('#rcAns').innerHTML = `<div class="rk-picks">${bodiesIn(m.at.c + 1).map((b, j) => {
      const q = wpos(b), belt = b.k !== 'dest' && segBelt(o.x, o.y, q.x, q.y);
      const note = b.k === 'dest' ? 'The far planet: land on it to finish' : b.k === 'giant' ? 'Flings you 3 km/s faster next hop, but needs 2 right answers in a row to leave' : b.k === 'planet' ? 'Flings you 1.5 km/s faster next hop' : 'Circles fast, so your next launch window comes round often';
      return `<button class="rk-pick${b === m.tgt ? ' on' : ''}" data-rkt="${b.id}" aria-pressed="${b === m.tgt}"><b><span class="rk-key">${j + 1}</span>${esc(b.name)}</b><small>${KIND[b.k].n[0].toUpperCase() + KIND[b.k].n.slice(1)}. ${note}.</small>${belt ? '<em>Asteroid belt in the way right now</em>' : ''}</button>`;
    }).join('')}</div>`;
  }
  function aimAt(id){
    const m = me(); if (m.st !== 'orbit' || !m.armed) return;
    const b = bodiesIn(m.at.c + 1).find(b => b.id === id); if (!b) return;
    m.tgt = b; gsPlay('toast'); aimBoard(); R0.cache = {};
  }
  function launchNow(){ const m = me(); if (R0.stage === 'race' && m.st === 'orbit' && m.armed && m.tgt) launch(m); }
  function answer(i){
    const r = R0, m = me(); if (r.locked || r.stage !== 'race' || r.bmode !== 'q') return;
    if (m.st === 'roll' || m.st === 'done') return;
    r.locked = true;
    const ok = gmRecord(r.q, i), fb = gmFeedHtml(r.q, i);
    [...ST.querySelectorAll('[data-gans]')].forEach((b, k) => { b.disabled = true; if (k === r.q.ok) b.classList.add('right'); else if (k === i) b.classList.add('wrong'); });
    const res = result(m, ok), cap = CAP[m.kit.tank - 1];
    const note = {
      armed: `<b class="rc-good">Launch armed.</b> Pick a world, then launch when you pass the green mark.`,
      climb: `<b class="rc-good">Halfway free.</b> One more right answer and you break out of ${esc(m.at.name)}’s gravity.`,
      circle: '<b class="rc-bad">You keep circling.</b> Try the next question.',
      slip: `<b class="rc-bad">You slip back into ${esc(m.at && m.at.name)}’s gravity</b>, so you need two right answers in a row again.`,
      stored: `<b class="rc-good">+1 boost.</b> You have ${m.ch} of ${cap} stored.`,
      fired: '<b class="rc-good">Your tank is full, so this boost burns right away.</b>',
      sputter: `<b class="rc-bad">No boost, and your engine sputters for ${SPUT} seconds.</b>`,
      fuel: '<b class="rc-good">+1 second of landing fuel.</b>',
      lsputter: `<b class="rc-bad">Your brakes sputter for ${SPUT} seconds.</b>`,
      none: '',
    }[res.w];
    feed(`${fb} ${note}`);
    if (ok){ gsPlay(res.w === 'fired' ? 'thrust' : 'swing'); pop({armed: 'Launch armed', climb: 'Halfway free', stored: '+1 boost', fired: 'Boost!', fuel: '+1 second of fuel'}[res.w] || 'Right', 'good'); }
    else { gsPlay('dent'); pop(res.w === 'sputter' ? 'Sputtering' : res.w === 'lsputter' ? 'Brakes sputtering' : 'Still circling', 'bad'); }
    hud();
    gmLater(() => { if (R0 === r && r.stage === 'race'){ r.locked = false; r.bmode = ''; board(); } }, ok ? 900 : 1500);
  }
  function landedMe(){
    const r = R0, m = me(); if (m.st !== 'done' || r.stage !== 'race') { board(); return; }
    r.stage = 'end';
    banner('Landed!', `You touched down on ${r.G.dest.name} in ${gmClock(Math.round(m.ft))}.`);
    $('#rcAns').innerHTML = ''; $('#rcQ').textContent = `You landed on ${r.G.dest.name}.`; R0.cache['#rkHint'] = null; $('#rkHint').textContent = ''; $('#rcTag').textContent = '';
    gmLater(finish, 2600);
  }
  function finish(){
    const r = R0; if (r.done) return; r.done = true;
    const ord = order(), m = me(), pl = placeOf(m), secs = Math.round(m.ft || r.clock);
    gmRec('rocket-race', x => { x.best = x.best ? Math.min(x.best, pl) : pl; if (pl === 1) x.wins = (x.wins || 0) + 1; if (m.st === 'done') x.sec = x.sec ? Math.min(x.sec, secs) : secs; });
    const where = p => p.st === 'done' || p.fin ? `Landed in ${gmClock(Math.round(p.ft))}` : p.land ? 'Still coming in to land' : p.st === 'fly' ? `Flying to ${esc(p.tgt.name)}` : `In orbit around ${esc(p.at.name)}`;
    const perf = m.perf ? `${m.perf} perfect ${m.perf === 1 ? 'launch' : 'launches'}` : 'no perfect launches';
    $('.rc-main').innerHTML = `<div class="rc-res"><div class="rc-medal p${pl}">${gmOrd(pl)}</div><h2>${pl === 1 ? `First rocket down on ${esc(r.G.dest.name)}. You won!` : `You came ${gmOrd(pl)}.`}</h2>
      <p>${m.st === 'done' ? `You landed in ${gmClock(secs)}` : 'You hadn’t landed when the race ended'}, flying ${partsText(m.kit)}, with ${perf}${m.land && m.land.bounces ? ` and ${m.land.bounces} ${m.land.bounces === 1 ? 'bounce' : 'bounces'}` : ''}. ${m.right} right out of ${m.asked} in the race and ${r.wsRight} of ${NQ} in the workshop.</p>
      <ol class="rc-podium">${ord.map((p, k) => `<li class="${p.me ? 'me' : ''}"><span class="rc-pl">${gmOrd(k + 1)}</span>${p.me ? myAvatar('gm-av') : `<button data-bot="${p.w}" class="gm-avb">${gmAv(p)}</button>`}<b>${p.me ? 'You' : esc(p.name)}</b><small>${where(p)}</small></li>`).join('')}</ol>
      ${gmMissedHtml(r.log, 'rc-paper')}
      <div class="rc-btns"><button class="rc-back" data-gx="done">Back to games</button><button class="rc-back" data-gx="copy">Copy results</button><button class="rc-go" data-gx="again">Fly again</button></div></div>`;
  }

  /* ---- clicks, holds and keys ---- */
  const mine = () => GMR && GMR.id === 'rocket-race' && GMR === R0;
  const boostNow = () => { const m = me(); if (fire(m)){ gsPlay('thrust'); pop('Boost!', 'good'); hud(); } };
  const upNow = () => { const m = me(); if (m.st === 'orbit') launchNow(); else if (m.st === 'fly') boostNow(); };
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
    const t = e.target.closest('[data-rkt]'); if (t){ aimAt(t.dataset.rkt); return; }
    const bd = e.target.closest('[data-bd]'); if (bd){ aimAt(bd.dataset.bd); return; }
    if (e.target.closest('[data-rkl]')){ launchNow(); return; }
    if (e.target.closest('[data-rkb]')) boostNow();
  });
  const setHold = (k, on) => { if (R0 && R0.hold) R0.hold[k] = on; };
  document.addEventListener('pointerdown', e => {
    if (!mine() || R0.stage !== 'race' || !e.target.closest) return;
    const h = e.target.closest('[data-rkh]'); if (h){ e.preventDefault(); setHold(h.dataset.rkh, true); h.classList.add('held'); }
  });
  const release = () => { if (!mine() || !R0.hold) return; R0.hold.up = R0.hold.l = R0.hold.rt = false; ST.querySelectorAll('[data-rkh].held').forEach(b => b.classList.remove('held')); };
  document.addEventListener('pointerup', release); document.addEventListener('pointercancel', release);
  const KEYS = {ArrowUp: 'up', w: 'up', W: 'up', ' ': 'up', ArrowLeft: 'l', a: 'l', A: 'l', ArrowRight: 'rt', d: 'rt', D: 'rt'};
  document.addEventListener('keydown', e => {
    if (!mine() || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.target.closest && e.target.closest('.calc, input, textarea, select')) return;
    const n = '1234'.indexOf(e.key);
    if (R0.stage === 'shop'){  // the workshop: 1 to 4 answer too
      const b = n >= 0 && e.key.length === 1 && ST.querySelector(`#rkQc [data-gans="${n}"]`);
      if (b && !b.disabled){ e.preventDefault(); b.click(); }
      return;
    }
    if (R0.stage !== 'race') return;
    if (n >= 0 && e.key.length === 1){  // 1 to 4 answer the question, or pick a world once your launch is armed
      const b = R0.bmode === 'q' ? ST.querySelector(`[data-gans="${n}"]`) : R0.bmode === 'pick' ? ST.querySelectorAll('[data-rkt]')[n] : null;
      if (b && !b.disabled){ e.preventDefault(); b.click(); }
      return;
    }
    const k = KEYS[e.key]; if (!k) return;
    const m = me();
    if (m.st === 'land'){ e.preventDefault(); setHold(k, true); return; }
    if (k === 'up'){ e.preventDefault(); if (!e.repeat) upNow(); }
  });
  document.addEventListener('keyup', e => { if (!mine() || !R0.hold) return; const k = KEYS[e.key]; if (k) setHold(k, false); });
  return {start, art: rocketArt, cols: COLS, _peek: () => R0, _ts: n => { if (R0) R0.ts = n; }, _launch: launchNow, _fire: () => fire(me()), _aim: (p, a, b) => aimOf(p, a, b), _hold: setHold};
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
GM_LEN['rocket-race'] = [['Short', 3], ['Normal', 4], ['Long', 6]];
GM_HOW['rocket-race'] = 'Start in the rocket workshop. Answer 8 questions at your own pace: each right answer earns credits, and more while your streak lasts. Spend them on an engine (flight speed), boosters (how much a perfect launch adds, and your landing brakes), a fuel tank (how many boosts you store, and your landing fuel) and fins and hull (how much asteroid belts slow you, and landing steering). Better parts are heavier, and weight slows you a little. Then the race runs live for everyone at once, and no question has a clock. You start circling Homeport. A right answer arms your launch: pick a world in the next column and launch as you pass the green mark on your orbit for a perfect boost (yellow is a fair launch). Planets and giants fling you faster, but a giant needs two right answers in a row to leave. In flight, a right answer stores a boost you fire when you like. At the far planet, hold the brake, steer to the pad and touch down at 6 m/s or slower. A wrong answer keeps you circling, or makes your engine sputter for a few seconds. First rocket down on the pad wins.';
// What Rocket race is: building a rocket from parts you earn, then racing other rockets across a star chart of
//   circling worlds to land first on a far planet. Four songs, one for each part of it:
// The launch base before the race, in words: night, hushed, the steady hum before a countdown, floodlights on the
//   tower; a slow-opening analog pad, a wavering theremin line, and a deep boom like a heartbeat, A minor, slow.
// The workshop, in words: busy, tinkering, clever, a hangar of clanks and spanners; bleeping computer tones over a
//   round sub bass, claps and a deep boom, C mixolydian (the flat seventh), a medium bounce.
// The star chart, in words: vast, gliding, full of wonder, slow orbits around big worlds; a glassy electric-piano run
//   circling like an orbit, a wide analog pad, a deep held sub bass and one soft boom a bar, E dorian, slow and spacious.
// The landing, in words: careful, focused, a countdown you steer through, not a panic; a low pulse on every beat, a
//   short resonant saw call that climbs, claps on the off-beats, F-sharp minor, steady and a little quicker.
GM_MUSIC['rocket-race'] = {
  menu: {
    bpm: 64, lead: 'theremin', leadVol: .7, pad: .9, padV: 'analog', padOct: -12, bassType: 'sub', bass: [[0, 0, 16]], vol: .8,
    chords: ['Am', 'F', 'C', 'G', 'Am', 'F', 'Dm', 'E'],
    mel: ['E5:8 A5:8', 'A5:6 G5:2 F5:8', 'E5:8 G5:4 C6:4', 'B5:16', 'C6:6 B5:2 A5:8', 'A5:4 F5:4 C5:8', 'D5:8 F5:4 A5:4', 'G#5:16'],
    drums: {b: 'x..x............'}, drumVol: .5,
  },
  shop: {
    bpm: 104, lead: 'bleep', leadVol: .8, bassType: 'sub', vol: .85, comp: [4, 12], compV: 'bleep',
    chords: ['C', 'Bb', 'F', 'C', 'C', 'Bb', 'F', 'G'],
    mel: ['G5:2 r:2 E5:2 G5:2 C6:4 Bb5:4', 'D6:2 r:2 Bb5:2 D6:2 F6:4 D6:4', 'C6:2 A5:2 F5:4 A5:2 C6:2 F6:4', 'E6:4 C6:4 G5:8',
      'G5:2 A5:2 Bb5:2 C6:2 E6:4 C6:4', 'D6:4 Bb5:4 F5:4 Bb5:4', 'A5:2 C6:2 F6:4 E6:2 C6:2 A5:4', 'B5:4 D6:4 G6:8'],
    bass: [[0, 0, 1], [3, 0, 1], [6, 7, 1], [8, 0, 1], [10, 10, 1], [12, 7, 1], [14, 12, 1]],
    drums: {b: 'x.......x.......', c: '....x.......x...'}, drumVol: .5,
  },
  main: {
    bpm: 72, lead: 'glass', leadVol: .9, pad: .9, padV: 'analog', padOct: -12, bassType: 'sub', bass: [[0, 0, 16]], vol: .85,
    arp: {at: [0, 2, 4, 6, 8, 10, 12, 14], lo: 52, v: .04, voice: 'glass', up: 1},
    chords: ['Em', 'A', 'G', 'D', 'Em', 'A', 'C', 'B'],
    mel: ['B5:8 E6:8', 'C#6:6 B5:2 A5:8', 'B5:4 D6:4 G6:8', 'F#6:12 r:4', 'G6:6 F#6:2 E6:8', 'E6:4 C#6:4 A5:8', 'G5:4 C6:4 E6:8', 'D#6:16'],
    drums: {b: 'x...............'}, drumVol: .45,
  },
  land: {
    bpm: 112, lead: 'sawlead', leadVol: .75, bassType: 'sub', vol: .9,
    chords: ['F#m', 'D', 'E', 'C#', 'F#m', 'D', 'Bm', 'C#'],
    mel: ['C#5:4 F#5:4 A5:4 C#6:4', 'D6:6 C#6:2 A5:8', 'B5:4 E6:4 G#5:8', 'F6:8 C#6:8',
      'F#6:4 E6:2 C#6:2 A5:4 F#5:4', 'A5:4 D6:4 F#6:8', 'D6:4 B5:4 F#5:4 B5:4', 'C#6:4 F6:4 G#6:8'],
    bass: [[0, 0, 3], [4, 0, 3], [8, 0, 3], [12, 0, 3]],
    drums: {b: 'x...x...x...x...', c: '....x.......x...'}, drumVol: .55,
  },
};

