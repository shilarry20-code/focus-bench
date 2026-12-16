/* ---------- Kingdom: the sound of the world ----------
   Each screen has a quiet bed of sound under the music, and things that happen now and then, all made in the browser
   (filtered noise and tones, through the games' sound-effects volume, js/gmsfx.js):
   - The world map: the sea washing on the coast, wind over the land, gulls, and now and then the bell of your capital.
   - A province: wind in the trees, the river if the valley has one, birdsong, and the work you've set going: hoes in
     the fields, axes at the lumber camps, picks at the mines, hammers and chisels when Hesta has a project, cows
     where there are farms, the Chapel's bell.
   - The throne room: the murmur of the court, rustling and the odd cough; footsteps when an advisor walks off or on.
   - Hesta's site: hammers, chisels and the pulley, over the wind.
   It goes quiet when the tab is hidden, when sound effects are off, and when you leave the game. */
(() => {
  const KG = window.KG; if (!KG || typeof gsCtx !== 'function') return;
  let buf = null, bed = null, scene = null, last = 0;
  const A0 = () => gsCtx();
  function noise(A){ if (!buf){ buf = A.createBuffer(1, A.sampleRate * 2, A.sampleRate); const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } return buf; }
  // a bed: layers of looping noise, each through its own filter, swelling slowly with a low wave
  const BEDS = {
    map: [{f: 420, q: .5, type: 'lowpass', v: .05, rate: .09, depth: .035}, {f: 900, q: .6, type: 'bandpass', v: .018, rate: .05, depth: .012}],
    prov: [{f: 700, q: .5, type: 'bandpass', v: .018, rate: .07, depth: .012}],
    river: [{f: 1500, q: 1.2, type: 'bandpass', v: .014, rate: 1.7, depth: .005}, {f: 2600, q: 1.5, type: 'bandpass', v: .006, rate: 2.3, depth: .003}],
    council: [{f: 330, q: .8, type: 'bandpass', v: .03, rate: .23, depth: .012}, {f: 760, q: 1, type: 'bandpass', v: .016, rate: .31, depth: .008}],
    site: [{f: 600, q: .5, type: 'bandpass', v: .016, rate: .06, depth: .01}]};
  function bedStart(names){
    const A = A0(); if (!A) return null;
    const out = A.createGain(); out.gain.value = .0001; out.connect(master);
    const nodes = [];
    names.forEach(n => (BEDS[n] || []).forEach(l => {
      const s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(), lfo = A.createOscillator(), lg = A.createGain();
      s.buffer = noise(A); s.loop = true; s.playbackRate.value = .9 + Math.random() * .2; f.type = l.type; f.frequency.value = l.f; f.Q.value = l.q; g.gain.value = l.v;
      lfo.frequency.value = l.rate; lg.gain.value = l.depth; lfo.connect(lg); lg.connect(g.gain);
      s.connect(f); f.connect(g); g.connect(out); s.start(A.currentTime + Math.random() * .5); lfo.start(); nodes.push(s, lfo);
    }));
    out.gain.setTargetAtTime(GSFX.vol, A.currentTime, .8);
    return {out, nodes, A};
  }
  function bedStop(b){ if (!b) return; try { b.out.gain.setTargetAtTime(.0001, b.A.currentTime, .4); setTimeout(() => { b.nodes.forEach(n => { try { n.stop(); } catch(e){} }); b.out.disconnect(); }, 2000); } catch(e){} }

  // things that happen now and then
  const rnd = (a, b) => a + Math.random() * (b - a);
  const ONE = {
    gull: () => { const f = rnd(1500, 1900); gsTone(f, 'sine', 0, .2, .05, f * .72); gsTone(f * .95, 'sine', .26, .28, .045, f * .66); if (Math.random() < .5) gsTone(f * 1.05, 'sine', .62, .2, .035, f * .74); },
    wave: () => gsNoise(0, rnd(1.8, 2.6), .07, 650, .5, 'lowpass', 260),
    gust: () => gsNoise(0, rnd(2.5, 4), .045, 450, .7, 'bandpass', 1100),
    bell: () => { const f = rnd(560, 600); [0, 2.2].forEach(a => { gsTone(f, 'sine', a, 2.6, .035); gsTone(f * 2.76, 'sine', a, 1.4, .01); gsTone(f * 5.4, 'sine', a, .6, .004); }); },
    bird: () => { const base = rnd(2600, 3800), n = 3 + Math.floor(Math.random() * 4); for (let i = 0; i < n; i++){ const f = base * rnd(.85, 1.2); gsTone(f, 'sine', i * rnd(.08, .14), .07, .03, f * rnd(.8, 1.3)); } },
    hoe: () => { [0, .7].forEach(a => gsNoise(a, .22, .035, 1700, .9, 'bandpass', 1000)); },
    axe: () => { [0, .9].forEach(a => { gsNoise(a, .07, .1, 750, 1.6); gsTone(170, 'sine', a, .1, .06, 90); }); },
    pick: () => { [0, .8, 1.6].forEach(a => { gsNoise(a, .05, .07, 3200, 3); gsTone(1400, 'triangle', a, .06, .02, 900); }); },
    hammer: () => { const n = 3 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++){ gsNoise(i * .34, .05, .1, 2300, 3); gsTone(820, 'triangle', i * .34, .07, .035, 560); } },
    chisel: () => { for (let i = 0; i < 6; i++) gsNoise(i * .12, .03, .06, 4200, 4); },
    creak: () => gsTone(rnd(260, 320), 'triangle', 0, .7, .018, rnd(360, 420)),
    moo: () => { const A = A0(); if (!A) return; const t = A.currentTime + .02, o = A.createOscillator(), f = A.createBiquadFilter(), g = A.createGain(), f0 = rnd(105, 125);
      o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f0 * 1.12, t + .35); o.frequency.linearRampToValueAtTime(f0 * .86, t + 1.3);
      f.type = 'lowpass'; f.frequency.setValueAtTime(380, t); f.frequency.linearRampToValueAtTime(820, t + .4); f.frequency.linearRampToValueAtTime(420, t + 1.3); f.Q.value = 3;
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.05 * GSFX.vol, t + .25); g.gain.exponentialRampToValueAtTime(.0001, t + 1.4);
      o.connect(f); f.connect(g); g.connect(master); o.start(t); o.stop(t + 1.5); },
    chapel: () => { const f = rnd(820, 880); gsTone(f, 'sine', 0, 2.2, .025); gsTone(f * 2.76, 'sine', 0, 1, .007); },
    rustle: () => gsNoise(0, rnd(.25, .45), .022, 3200, .5, 'highpass', 5200),
    cough: () => { gsNoise(0, .12, .045, 650, 1.3); gsNoise(.17, .1, .035, 560, 1.3); },
    whisper: () => gsNoise(0, rnd(.6, 1), .018, 2400, 1.5, 'bandpass', 3000),
    steps: (n = 4) => { for (let i = 0; i < n; i++) gsNoise(i * .2, .05, i % 2 ? .07 : .09, 520, 2.2); }};
  // sound effects for what you do (KG.fx): every button, the seal, the fog, the court, building and events
  const FX = {
    tap: () => { gsNoise(0, .04, .09, 1500, 2); },
    wood: () => { gsNoise(0, .035, .12, 900, 2.5); gsTone(420, 'triangle', 0, .05, .06, 300); },
    page: () => { gsNoise(0, .18, .08, 3000, .7, 'bandpass', 1500); gsNoise(.06, .12, .05, 5000, .8, 'highpass', 7000); },
    whoosh: () => gsNoise(0, .5, .09, 300, .7, 'bandpass', 1500),
    fog: () => { gsNoise(0, 1.7, .16, 200, .6, 'bandpass', 1300); gsNoise(.6, 1.5, .1, 1600, .5, 'lowpass', 280); },
    wax: () => { gsTone(140, 'sine', 0, .18, .28, 70); gsNoise(0, .12, .16, 700, 1); gsNoise(.05, .22, .06, 2000, .6, 'lowpass', 600); },
    // a herald's call: ta-ta-taaa on a bright brassy tone
    fanfare: () => { [[392, 0, .12], [392, .15, .12], [523, .3, .45], [659, .3, .45]].forEach(([f, a, d]) => { gsTone(f, 'sawtooth', a, d, .045); gsTone(f, 'triangle', a, d, .09); }); },
    coins: () => { for (let i = 0; i < 5; i++){ const f = rnd(2100, 3300); gsTone(f, 'triangle', i * rnd(.045, .07), .08, .05, f * .97); } gsNoise(0, .25, .04, 5000, 1); },
    cart: () => { gsNoise(0, .9, .06, 260, 1, 'lowpass', 160); gsTone(rnd(300, 340), 'triangle', .2, .5, .012, 420); },
    chime: () => [784, 988, 1175, 1568].forEach((f, k) => gsTone(f, 'sine', k * .08, .5, .07)),
    cheer: () => gsPlay('crowd'),
    murmur: () => { gsNoise(0, 1.3, .07, 480, .8, 'bandpass', 330); gsNoise(.2, .9, .03, 2200, 1.4, 'bandpass', 2900); },
    stone: () => { gsTone(120, 'sine', 0, .2, .24, 70); gsNoise(0, .12, .15, 800, 1.3); gsNoise(.1, .08, .06, 2400, 2); },
    crumble: () => { for (let i = 0; i < 7; i++) gsNoise(i * .06 + rnd(0, .03), .08, .07, 1300 - i * 120, 1.2); },
    lute: () => [196, 247, 294, 392, 494].forEach((f, k) => gsTone(f, 'triangle', k * .05, .9, .07)),
    comet: () => { for (let i = 0; i < 6; i++){ const f = rnd(2200, 3400); gsTone(f, 'sine', i * .12, .7, .025, f * 1.4); } gsNoise(0, 1.6, .04, 4000, .6, 'highpass', 7000); },
    toll: () => { gsTone(196, 'sine', 0, 3, .08); gsTone(196 * 2.76, 'sine', 0, 1.6, .02); },
    door: () => { ONE.steps(3); gsTone(220, 'triangle', .55, .5, .025, 300); gsNoise(.55, .12, .1, 400, 1.4); },
    no: () => { gsNoise(0, .06, .08, 500, 2); gsTone(160, 'triangle', 0, .1, .05, 130); },
    flourish: () => { [523, 659, 784, 1046].forEach((f, k) => gsTone(f, 'triangle', k * .1, .4, .08)); gsPlay('crowd'); }};
  const fx = k => { try { if (FX[k]) FX[k](); } catch(e){} };
  KG.fx = fx;
  // the buttons of the game, by what they do
  const BY = {council: 'fanfare', pvcouncil: 'fanfare', map: 'page', pv: 'door', tile: 'tap', btab: 'page', zin: 'wood', zout: 'wood', zfit: 'wood', fly: 'whoosh', decree: 'wax',
    build: 'cart', gov: 'chime', yields: 'page', endss: 'coins', site: 'wood', drop: 'crumble', ssok: 'page', evdone: 'page', keep: 'page', anew: 'page', anew2: 'page'};
  document.addEventListener('click', e => {
    const live = typeof GMR !== 'undefined' && GMR && GMR === KG.R && KG.S && KG.S.contains(e.target); if (!live) return;
    const b = e.target.closest('button,[data-kg]'); if (!b) return;
    if (b.disabled){ fx('no'); return; }
    const a = b.dataset.kg;
    if (a === 'tile') return fx(+b.dataset.t < 0 ? 'page' : 'tap');
    if (a === 'ev'){ const ev = KG.K && KG.K.ev, c = +b.dataset.c; return fx(c === 3 ? 'comet' : c === 0 ? 'page' : ev && ev.kind === 'wedding' && c === 2 ? 'lute' : 'coins'); }
    if (a && BY[a]) return fx(BY[a]);
    if (b.hasAttribute('data-gnext')) return fx('page');
    if (b.matches('.kg-go,.kg-btn,.kg-leave')) fx('wood');
  }, true);
  KG.snd = ONE;

  // what each screen has, and how often things happen (per second)
  function events(){
    const V = KG.V, K = KG.K; if (!V || !K) return [];
    if (V.screen === 'map') return [['gull', .05], ['wave', .07], ['gust', .02], ['bell', .006]];
    if (V.screen === 'council') return [['rustle', .12], ['cough', .02], ['whisper', .05]];
    if (V.screen === 'site') return [['hammer', .2], ['chisel', .1], ['creak', .04], ['gust', .02]];
    if (V.screen === 'prov'){
      const L = K.lands[V.sel]; if (!L || !KG.prov) return [];
      const P = KG.prov(L), has = f => Object.values(P.t).some(f), out = [['bird', .14], ['gust', .02]];
      if (has(x => x.imp === 'farm')) out.push(['hoe', .05], ['moo', .012]);
      if (has(x => x.imp === 'lumber')) out.push(['axe', .05]);
      if (has(x => x.imp === 'mine')) out.push(['pick', .04]);
      if (P.proj) out.push(['hammer', .07], ['chisel', .03]);
      if (has(x => x.b === 'chapel')) out.push(['chapel', .008]);
      return out;
    }
    return [];
  }
  const bedFor = () => { const V = KG.V; if (!V) return null;
    if (V.screen === 'prov'){ const L = KG.K.lands[V.sel], river = L && KG.valley && KG.valley(L).tiles.some(t => t.ter === 'river'); return river ? ['prov', 'river'] : ['prov']; }
    return {map: ['map'], council: ['council'], site: ['site']}[V.screen] || null; };
  // every half second: is the game on, which screen, start or swap the bed, roll for the things that happen
  setInterval(() => {
    const live = typeof GMR !== 'undefined' && GMR && GMR === KG.R && KG.S && document.body.contains(KG.S) && !document.hidden && GSFX.on;
    const want = live ? bedFor() : null, key = want ? want.join('+') : null;
    if (key !== scene){ bedStop(bed); bed = null; scene = key; if (want) bed = bedStart(want); }
    if (bed) try { bed.out.gain.setTargetAtTime(GSFX.vol, bed.A.currentTime, .5); } catch(e){}
    if (!live) return;
    const now = performance.now(), dt = last ? Math.min(2, (now - last) / 1000) : .5; last = now;
    events().forEach(([k, r]) => { if (Math.random() < r * dt) try { ONE[k](); } catch(e){} });
  }, 500);
})();
