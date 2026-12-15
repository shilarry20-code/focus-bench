/* ---------- Games: sound effects ----------
   All made on the fly with the Web Audio API (no files; the crowd cheer is worked out sample by sample, see gsCheerMake): a ding for a right answer and a buzz for a wrong one, plus a
   sound that fits each game (a splash in Boat race, an engine in Kart race, a pop in Bubble pop, a laser in Space
   shooter…), a jingle when a game starts, sounds for event cards and banners, and a fanfare (or a softer tune) on the
   results. There's a speaker button in the corner of every game to turn them off; the choice is remembered. */

// sound levels, 0 to 1: everything, music and sound effects (set in the sound panel in the corner of every game)
const GSFX = {on: (() => { try { return store.get('fb.gsfx', 1) !== 0; } catch(e){ return true; } })(),
  lv: Object.assign({all: 1, mus: .8, fx: 1}, (() => { try { return store.get('fb.gvol', null) || {}; } catch(e){ return {}; } })()),
  get vol(){ return .55 * this.lv.all * this.lv.fx; }};
function gsCtx(){ if (!GSFX.on) return null; return typeof ac === 'function' ? ac() : null; }
// a tone: frequency (and an optional slide), waveform, start offset, length, loudness
function gsTone(f, type, at, dur, vol, f2){ const A = gsCtx(); if (!A) return; const t = A.currentTime + .01 + at, o = A.createOscillator(), g = A.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol * GSFX.vol, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + .05); }
// a burst of filtered noise: splashes, whooshes, crowds, thuds
let gsNoiseBuf = null;
function gsNoise(at, dur, vol, freq, q, type = 'bandpass', f2){ const A = gsCtx(); if (!A) return;
  if (!gsNoiseBuf){ gsNoiseBuf = A.createBuffer(1, A.sampleRate, A.sampleRate); const d = gsNoiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const t = A.currentTime + .01 + at, s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain();
  s.buffer = gsNoiseBuf; s.loop = true; f.type = type; f.frequency.setValueAtTime(freq, t); if (f2) f.frequency.exponentialRampToValueAtTime(f2, t + dur); f.Q.value = q || 1;
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol * GSFX.vol, t + Math.min(.04, dur / 3)); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + dur + .05); }

// the crowd cheer: worked out sample by sample once (two takes, so it doesn't sound the same every time) and then
// replayed. a breathy "haaaa" roar (noise through open-mouth resonances,
// flickering) with ~60 rough, jittery shouts on top, ~30 people clapping at their own pace, a bright hubbub underneath and a whistle or two, all spread left
// to right, with the low end cut so it stays bright. It swells in and fades out over about two seconds.
const GS_CHEER = [];
function gsCheerMake(A){
  const sr = A.sampleRate, len = 2.3, n = Math.floor(sr * len), L = new Float32Array(n), R = new Float32Array(n), rnd = (a, b) => a + Math.random() * (b - a);
  const add = (i, v, pan) => { L[i] += v * (1 - pan); R[i] += v * pan; };
  // a resonance (a two-pole filter) as a little object, so a frequency can change as it goes
  const res = () => { let y1 = 0, y2 = 0; return (x, f, bw) => { const r = Math.exp(-Math.PI * bw / sr), a1 = -2 * r * Math.cos(2 * Math.PI * f / sr), a2 = r * r, y = (1 - r) * x - a1 * y1 - a2 * y2; y2 = y1; y1 = y; return y; }; };
  // a crowd isn't a choir: hundreds of rough voices blur into a breathy "haaaa" roar with hardly any clear pitch, so
  // underneath sits a soft, breathy "ah" wash, flickering as voices come and go…
  { const r1 = res(), r2 = res(), r3 = res(), r4 = res(), r5 = res(), r6 = res(); let a1 = 1, a2 = 1, a3 = 1;
    for (let i = 0; i < n; i++){ const t = i / sr, env = Math.min(1, t / .3) * (t > 1.1 ? Math.max(0, 1 - (t - 1.1) / 1.0) : 1);
      if (i % 64 === 0){ a1 += (rnd(.6, 1.4) - a1) * .08; a2 += (rnd(.6, 1.4) - a2) * .08; a3 += (rnd(.6, 1.4) - a3) * .08; }
      const xl = Math.random() * 2 - 1, xr = Math.random() * 2 - 1;
      L[i] += (r1(xl, 850, 450) * a1 + r2(xl, 1500, 600) * a2 * .8 + r3(xl, 2800, 900) * a3 * .5) * env * .9;
      R[i] += (r4(xr, 820, 450) * a2 + r5(xr, 1550, 600) * a3 * .8 + r6(xr, 2700, 900) * a1 * .5) * env * .9; } }
  // …with the voices on top: rough shouts whose pitch jitters every cycle like a strained voice
  for (let v = 0; v < 60; v++){
    const f0 = Math.random() < .55 ? rnd(420, 640) : rnd(260, 380), pan = rnd(.05, .95), vol = rnd(.3, 1), t0 = rnd(0, .7), dur = rnd(.6, 1.3);
    const r1 = res(), r2 = res(), r3 = res(), F1 = rnd(700, 950), F2 = rnd(1300, 1900);
    let ph = 0, per = 1, amp = 1, lp = 0; const i0 = Math.floor(t0 * sr), i1 = Math.min(n, i0 + Math.floor(dur * sr));
    for (let i = i0; i < i1; i++){
      const t = (i - i0) / sr, u = t / dur;
      ph += f0 * Math.min(1.25, 1 + t * 2) * per / sr;
      if (ph >= 1){ ph -= 1; per = 1 + (Math.random() - .5) * .14; amp = 1 + (Math.random() - .5) * .6; }
      lp += .6 * ((2 * ph - 1) * amp - lp);
      const src = lp + (Math.random() * 2 - 1) * .3;
      const y = r1(src, F1, 260) + r2(src, F2, 320) * .7 + r3(src, 3000, 500) * .4;
      add(i, y * Math.min(1, t / .08) * Math.pow(1 - u, .8) * vol * 1.6, pan);
    }
  }
  // clapping
  for (let c = 0; c < 50; c++){
    const rate = rnd(3.8, 6), pan = rnd(.05, .95), fc = rnd(1300, 3200), vol = rnd(.5, 1.1), start = rnd(.05, .35), stop = rnd(1.4, 2.1), r = res();
    for (let t = start; t < stop; t += 1 / rate * rnd(.85, 1.15)){
      const i0 = Math.floor(t * sr), m = Math.floor(.03 * sr), fade = t > stop - .5 ? (stop - t) / .5 : 1;
      for (let k = 0; k < m && i0 + k < n; k++){ const e = Math.exp(-k / (sr * .0045)); add(i0 + k, r((Math.random() * 2 - 1) * e, fc, 900) * 8 * vol * fade, pan); }
    }
  }
  // a whistle or two
  for (let w = 0, nw = 1 + (Math.random() < .6); w < nw; w++){
    const t0 = rnd(.25, .7), dur = rnd(.5, .8), f0 = rnd(2100, 2700), pan = rnd(.2, .8), up = Math.random() < .5; let ph = 0;
    for (let i = Math.floor(t0 * sr), e = Math.min(n, i + Math.floor(dur * sr)), s0 = i; i < e; i++){
      const t = (i - s0) / sr, u = t / dur, f = f0 * (up ? (u < .3 ? .7 + u : 1) : 1 + .04 * Math.sin(2 * Math.PI * 6 * t)); ph += f / sr;
      add(i, Math.sin(2 * Math.PI * ph) * .12 * Math.min(1, t / .04) * Math.min(1, (dur - t) / .1), pan); }
  }
  for (const C of [L, R]){ let x1 = 0, y1 = 0; const k = Math.exp(-2 * Math.PI * 250 / sr); for (let i = 0; i < n; i++){ const y = k * (y1 + C[i] - x1); x1 = C[i]; C[i] = y1 = y; } }
  let pk = 0; for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i]));
  const b = A.createBuffer(2, n, sr), k = .9 / (pk || 1); b.getChannelData(0).set(L.map(x => x * k)); b.getChannelData(1).set(R.map(x => x * k)); return b;
}
function gsCrowd(){ const A = gsCtx(); if (!A) return;
  while (GS_CHEER.length < 2) GS_CHEER.push(gsCheerMake(A));
  const s = A.createBufferSource(), g = A.createGain(); s.buffer = GS_CHEER[Math.random() * 2 | 0]; s.playbackRate.value = .96 + Math.random() * .08;
  g.gain.value = .5 * GSFX.vol; s.connect(g); g.connect(master); s.start(A.currentTime + .01); }
// make the cheers ahead of time (when a game starts) so the first one doesn't lag
function gsCrowdPrep(){ const A = gsCtx(); if (!A || GS_CHEER.length >= 2) return; [300, 900].forEach(ms => setTimeout(() => { try { if (GS_CHEER.length < 2) GS_CHEER.push(gsCheerMake(A)); } catch(e){} }, ms)); }

const GS = {
  right: () => { gsTone(880, 'triangle', 0, .12, .35); gsTone(1318, 'triangle', .08, .22, .3); },
  wrong: () => { gsTone(196, 'sawtooth', 0, .22, .16, 150); gsTone(185, 'square', .02, .2, .08, 140); },
  start: () => { [523, 659, 784, 1046].forEach((f, k) => gsTone(f, 'triangle', k * .09, .18, .28)); gsCrowdPrep(); },
  win: () => { [523, 659, 784].forEach((f, k) => gsTone(f, 'triangle', k * .12, .2, .3)); gsTone(1046, 'triangle', .38, .5, .32); gsTone(1318, 'sine', .38, .5, .18); gsNoise(.35, .9, .18, 2500, .6); },
  ok: () => { [523, 659, 784].forEach((f, k) => gsTone(f, 'sine', k * .12, .25, .25)); },
  lose: () => { [392, 330, 262].forEach((f, k) => gsTone(f, 'sine', k * .16, .3, .22)); },
  evGood: () => { gsNoise(0, .3, .2, 800, .8, 'bandpass', 3000); gsTone(784, 'triangle', .1, .15, .3); gsTone(1046, 'triangle', .2, .3, .3); },
  evGold: () => { gsNoise(0, .3, .2, 800, .8, 'bandpass', 3000); [1046, 1318, 1568, 2093].forEach((f, k) => gsTone(f, 'sine', .08 + k * .06, .25, .2)); },
  evBad: () => { gsNoise(0, .3, .2, 2000, .8, 'bandpass', 500); gsTone(311, 'sawtooth', .1, .35, .14, 200); },
  evInfo: () => { gsNoise(0, .25, .15, 600, .8, 'bandpass', 2000); gsTone(660, 'sine', .1, .2, .25); },
  toast: () => gsTone(1200, 'sine', 0, .08, .12),
  // the world's own sounds
  splash: () => { gsNoise(0, .35, .35, 1400, .7, 'bandpass', 500); gsNoise(.05, .25, .15, 3000, 1); },
  engine: () => { gsTone(70, 'sawtooth', 0, .45, .18, 160); gsTone(140, 'square', 0, .45, .06, 300); },
  whoosh: () => gsNoise(0, .5, .3, 300, .7, 'bandpass', 2500),
  gallop: () => { [0, .11, .3, .41].forEach(a => gsNoise(a, .06, .35, 300, 2)); },
  // running spikes on a track: quick, light footfalls
  steps: () => { [0, .14, .28, .42, .56].forEach((a, k) => gsNoise(a, .04, k % 2 ? .22 : .28, 900, 3)); },
  choo: () => { gsTone(587, 'sine', 0, .35, .18); gsTone(740, 'sine', 0, .35, .12); gsNoise(0, .3, .1, 1500, .5); },
  burner: () => gsNoise(0, .55, .3, 500, .4, 'lowpass', 1800),
  slurp: () => gsTone(300, 'sine', 0, .2, .22, 520),
  crowd: () => gsCrowd(),
  pop: () => { gsTone(900, 'sine', 0, .08, .35, 300); gsNoise(0, .05, .2, 3000, 1); },
  bonk: () => { gsTone(160, 'sine', 0, .14, .4, 70); gsNoise(0, .06, .25, 900, 1.5); },
  laser: () => { gsTone(1800, 'square', 0, .18, .12, 200); gsNoise(.1, .3, .2, 400, .6, 'lowpass', 100); },
  slice: () => gsNoise(0, .18, .3, 3000, 1.2, 'highpass', 6000),
  chomp: () => { gsTone(220, 'square', 0, .06, .15); gsTone(330, 'square', .07, .06, .15); },
  thud: () => { gsTone(90, 'sine', 0, .2, .45, 50); gsNoise(0, .1, .2, 300, 1); },
  reel: () => { for (let k = 0; k < 6; k++) gsNoise(k * .05, .04, .18, 2500, 3); gsNoise(.3, .3, .25, 1200, .7, 'bandpass', 500); },
  ding: () => { gsTone(1568, 'sine', 0, .4, .25); gsTone(2093, 'sine', .05, .35, .15); },
  swish: () => { gsNoise(0, .3, .3, 2000, .8, 'bandpass', 600); gsNoise(.2, .2, .1, 4000, 1); },
  coin: () => { gsTone(988, 'square', 0, .07, .12); gsTone(1319, 'square', .07, .2, .12); },
  grab: () => { [784, 988, 1175, 1568].forEach((f, k) => gsTone(f, 'sine', k * .06, .22, .22)); gsTone(2349, 'triangle', .26, .3, .08); },
  hit: () => { gsNoise(0, .15, .35, 500, 1); gsTone(120, 'sine', 0, .15, .3, 60); },
  write: () => gsNoise(0, .12, .15, 4000, 2),
  card: () => gsNoise(0, .08, .2, 2500, 1.5),
  tick: () => gsTone(1500, 'square', 0, .03, .06),
  type: () => gsNoise(0, .03, .12, 2500, 2),
};
// what a right answer sounds like in each game (on top of the ding)
const GS_FLAVOR = {'boat-race': 'splash', 'kart-race': 'engine', 'group-race': 'steps', 'rocket-race': 'whoosh', 'snail-race': 'slurp', 'horse-derby': 'gallop', 'train-race': 'choo', 'balloon-race': 'burner',
  'swim-relay': 'splash', 'ski-slalom': 'swish', 'paper-planes': 'whoosh', 'turtle-vs-hare': 'slurp', 'tug-of-war': 'crowd', 'match': 'card',
  'showdown': 'crowd', 'monster-battle': 'hit', 'penalty-shootout': 'crowd', 'sumo-push': 'thud', 'pirate-battle': 'hit', 'snowball-fight': 'thud', 'treasure-hunt': 'coin', 'code-breaker': 'tick', 'fossil-dig': 'thud',
  'dungeon-run': 'hit', 'tower-defense': 'coin', 'monster-brawl': 'hit', 'classic': 'crowd', 'quiz-show': 'crowd', 'battle-royale': 'hit', 'daily-challenge': 'ding',
  'jeopardy-board': 'ding', 'tic-tac-toe': 'write', 'connect-four': 'thud', 'board-game': 'card', 'kingdom': 'coin', 'bingo': 'pop', 'factory': 'coin', 'sort-it': 'card', 'fill-the-timeline': 'card', 'word-scramble': 'card', 'flower-hangman': 'pop', 'crossword': 'write',
  'whack-a-mole': 'bonk', 'bubble-pop': 'pop', 'space-shooter': 'laser', 'fruit-slice': 'slice', 'snake': 'chomp', 'falling': 'whoosh', 'tower': 'thud', 'fishing-frenzy': 'reel', 'caf-rush': 'ding', 'brick-breaker': 'pop', 'stacker': 'thud', 'basketball': 'swish', 'speed-round': 'ding'};
// games where the crowd joins in on a right answer
const GS_CROWD = new Set(['turtle-vs-hare', 'swim-relay', 'ski-slalom', 'group-race', 'kart-race', 'horse-derby', 'classic', 'quiz-show', 'penalty-shootout', 'showdown', 'basketball', 'tug-of-war']);
// Balloon race, while the balloons drift after each question (about 1.4 s): the wind rushing past, louder and brighter
// the farther you're carried, the burner roaring if you climbed or the vent hissing if you dropped, the basket's ropes
// creaking, and what you meet on the way (thunder in a storm, a thump on a hill, a rising shimmer in warm air).
function gsBalloon(o){ try {
  if (!gsCtx()) return;
  const v = Math.max(.3, Math.min(1, (o.dist || 0) / 300));
  if (o.climb){ gsNoise(0, .95, .34, 420, .4, 'lowpass', 1500); gsNoise(0, .8, .12, 90, .7, 'lowpass', 160); gsTone(62, 'sawtooth', 0, .8, .05, 75); }
  if (o.drop) gsNoise(0, .7, .16, 5200, 1, 'highpass', 2600);
  if (o.ev === 'stall') { gsNoise(0, 1.2, .08, 500, .5); return; }
  gsNoise(.05, 1.45, .14 + .16 * v, 260 + 320 * v, .45, 'bandpass', 600 + 900 * v);
  gsNoise(.35, 1.0, .05 + .07 * v, 1800, .6, 'bandpass', 2600 + 1200 * v);
  [.25, .7, 1.1].forEach((a, k) => { if (Math.random() < .75) gsNoise(a + Math.random() * .1, .09, .05, 1500 + k * 250, 9); });
  if (o.ev === 'storm' && !o.shield){ gsNoise(.85, .12, .3, 2600, .8); gsNoise(.9, 1.4, .4, 160, .6, 'lowpass', 55); gsTone(55, 'sine', .9, 1.0, .25, 38); }
  else if (o.shield) gsNoise(.85, .9, .18, 220, .6, 'lowpass', 90);
  if (o.ev === 'hill'){ gsTone(110, 'sine', 1.05, .22, .4, 55); gsNoise(1.05, .18, .25, 400, 1.2); }
  if (o.ev === 'warm') [523, 659, 784, 1046].forEach((f, k) => gsTone(f, 'sine', .9 + k * .08, .35, .12));
  if (o.fin) gsTone(1046, 'triangle', 1.1, .3, .2);
} catch(e){} }
function gsPlay(k){ try { if (GS[k]) GS[k](); } catch(e){} }
function gsAnswer(ok){
  const id = GMR && GMR.id; if (!id) return;
  if (ok){ gsPlay('right'); const f = GS_FLAVOR[id]; if (f) setTimeout(() => gsPlay(f), 90); if (GS_CROWD.has(id) && GS_FLAVOR[id] !== 'crowd') setTimeout(() => gsPlay('crowd'), 150); }
  else { gsPlay('wrong'); if (id === 'space-shooter' || id === 'whack-a-mole' || id === 'fruit-slice' || id === 'bubble-pop') setTimeout(() => gsPlay(GS_FLAVOR[id]), 60); }
}
// the corner speaker button
function gsButton(){
  let b = document.getElementById('gmSfx');
  if (!b){ document.body.insertAdjacentHTML('beforeend', '<button class="gm-calcbtn gm-sfxbtn" id="gmSfx" aria-label="Sound settings" aria-haspopup="dialog"></button>'); b = document.getElementById('gmSfx');
    b.addEventListener('click', e => { e.stopPropagation(); gsPanel(); }); }
  b.title = GSFX.on ? 'Sound settings' : 'Sound is off (click for sound settings)'; b.setAttribute('aria-pressed', String(GSFX.on));
  b.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/>${GSFX.on ? '<path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>' : '<path d="M17 9l5 6M22 9l-5 6"/>'}</svg>`;
}
// Your Focus tab sound, right in the game: the Spotify player and the background sound keep playing behind games,
// so these use the same controls and settings as the Focus tab (nothing here is separate from it)
const GS_AMB = [['off', 'Off'], ['rain', 'Rain'], ['storm', 'Thunderstorm'], ['white', 'White noise'], ['pink', 'Pink noise'], ['brown', 'Brown noise']];
function gsFocusHtml(){
  if (typeof P !== 'object' || typeof spWanted !== 'function') return '';
  const it = spWanted().it, emb = canEmbed(), playing = it && emb && !spPaused;
  const name = it ? esc(it.name) : '';
  const music = !it ? `<div class="gm-snd-sp"><span class="gm-snd-cap">No Focus music picked yet</span></div>`
    : !emb ? `<div class="gm-snd-sp"><span class="gm-snd-cap">${name}</span><a class="gm-snd-play" href="${spUrl(it)}" target="_blank" rel="noopener">Open in Spotify ↗</a></div>`
    : `<div class="gm-snd-sp"><span class="gm-snd-cap"><small>${playing ? 'Playing' : 'Paused'}</small>${name}</span><button class="gm-snd-play${playing ? ' on' : ''}" data-gssp aria-label="${playing ? 'Pause' : 'Play'} ${name}">${playing
        ? '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>Pause'
        : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5l12 7-12 7z"/></svg>Play'}</button></div>`;
  const vol = Math.round(P.ambVol * 100), ambNote = P.ambient === 'off' ? '' : S.running || ambPreview ? '' : '<p class="gm-snd-note">Plays while your focus timer runs.</p>';
  return `<b class="gm-snd-t">Focus music</b>${music}
    <label class="gm-snd-row"><span>Background</span><select id="gmAmbType" aria-label="Background sound">${GS_AMB.map(([v, n]) => `<option value="${v}"${P.ambient === v ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
    ${P.ambient === 'off' ? '' : `<label class="gm-snd-row"><span>Its volume</span><input type="range" min="0" max="100" step="5" value="${vol}" id="gmAmbVol" aria-label="Background sound volume"><b>${vol}%</b></label>`}${ambNote}`;
}
function gsFocusRedraw(){ const f = document.getElementById('gmSndFocus'); if (f) f.innerHTML = gsFocusHtml(); }
function gsFocusAmb(v){
  if (P.ambient !== 'off') P.lastAmb = P.ambient;
  P.ambient = v; saveP(); ac(); prewarm(); updateAmbient();
  if (typeof renderLookSound === 'function') renderLookSound(); if (typeof renderDock === 'function') renderDock();
  gsFocusRedraw();
}
function gsFocusClick(e){
  if (!e.target.closest('[data-gssp]')) return false;
  if (spPaused) spPlay(); else spPause();
  // Spotify tells the page a moment later whether it is playing; show the new state now, then check
  const b = e.target.closest('[data-gssp]'); b.disabled = true;
  setTimeout(() => { gsFocusRedraw(); if (typeof renderDock === 'function') renderDock(); }, 450);
  return true;
}
// the sound panel: sound on or off, and sliders for everything, the music and the sound effects
function gsPanel(close){
  let p = document.getElementById('gmSnd');
  if (p || close){ if (p) p.remove(); return; }
  const row = (k, n) => `<label class="gm-snd-row"><span>${n}</span><input type="range" min="0" max="100" step="5" value="${Math.round(GSFX.lv[k] * 100)}" data-gsv="${k}" aria-label="${n} volume"><b>${Math.round(GSFX.lv[k] * 100)}%</b></label>`;
  document.body.insertAdjacentHTML('beforeend', `<div class="gm-snd" id="gmSnd" role="dialog" aria-label="Sound settings"><div class="gm-snd-h"><b>Sound</b><button class="gm-snd-on${GSFX.on ? ' on' : ''}" data-gson role="switch" aria-checked="${GSFX.on}"><i></i>${GSFX.on ? 'On' : 'Off'}</button></div>
    ${row('all', 'Overall')}${row('mus', 'Game music')}${row('fx', 'Sound effects')}<div class="gm-snd-fx" id="gmSndFocus">${gsFocusHtml()}</div></div>`);
  p = document.getElementById('gmSnd');
  p.addEventListener('click', e => { e.stopPropagation(); if (gsFocusClick(e)) return; if (!e.target.closest('[data-gson]')) return;
    GSFX.on = !GSFX.on; try { store.set('fb.gsfx', GSFX.on ? 1 : 0); } catch(e){} gsButton(); if (GSFX.on) gsPlay('ding'); if (typeof GMUS === 'object') GMUS.sync();
    const t = e.target.closest('[data-gson]'); t.classList.toggle('on', GSFX.on); t.setAttribute('aria-checked', GSFX.on); t.lastChild.textContent = GSFX.on ? 'On' : 'Off'; });
  p.addEventListener('input', e => { if (e.target.id === 'gmAmbVol'){ P.ambVol = +e.target.value / 100; e.target.nextElementSibling.textContent = `${e.target.value}%`; saveP(); updateAmbient(); if (typeof renderLookSound === 'function') renderLookSound(); return; }
    if (e.target.id === 'gmAmbType'){ gsFocusAmb(e.target.value); return; }
    const k = e.target.dataset.gsv; if (!k) return; GSFX.lv[k] = +e.target.value / 100; e.target.nextElementSibling.textContent = `${e.target.value}%`;
    try { store.set('fb.gvol', GSFX.lv); } catch(x){} if (typeof GMUS === 'object') GMUS.level(); });
  p.addEventListener('change', e => { const k = e.target.dataset.gsv; if (k && k !== 'mus' && GSFX.on) gsPlay('ding'); });
}
document.addEventListener('click', e => { if (!e.target.closest('#gmSnd')) gsPanel(true); });
// Escape closes only the sound panel, not the game behind it
window.addEventListener('keydown', e => { if (e.key === 'Escape' && document.getElementById('gmSnd')){ e.preventDefault(); e.stopImmediatePropagation(); gsPanel(true); } }, true);
// listen for results appearing on the stage: a fanfare when you won, a happy tune for a good run, a soft one otherwise
function gsWatch(st){
  const seen = new WeakSet();
  const mo = new MutationObserver(() => { const res = st.querySelector('.rc-res, .cz-res, .gm-bt-res, .gm-mt-res, .gm-tw-res'); if (!res || seen.has(res)) return; seen.add(res);
    const won = res.querySelector('.p1, .win') || /\b(won|winner|champion|first|new record|new high score|best time|top of|every|perfect|last one standing|three in a row|four in a row|bingo! you)/i.test(res.textContent.slice(0, 200));
    const lost = res.querySelector('.lose') || /\b(game over|reign lasted|came \d|eliminated|out in round|no bingo)/i.test(res.textContent.slice(0, 200));
    setTimeout(() => gsPlay(won ? 'win' : lost ? 'lose' : 'ok'), 150); });
  mo.observe(st, {childList: true, subtree: true}); return mo;
}
