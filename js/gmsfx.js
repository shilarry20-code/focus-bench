/* ---------- Games: sound effects ----------
   All made on the fly with the Web Audio API (no files): a ding for a right answer and a buzz for a wrong one, plus a
   sound that fits each game (a splash in Boat race, an engine in Kart race, a pop in Bubble pop, a laser in Space
   shooter…), a jingle when a game starts, sounds for event cards and banners, and a fanfare (or a softer tune) on the
   results. There's a speaker button in the corner of every game to turn them off; the choice is remembered. */

const GSFX = {on: (() => { try { return store.get('fb.gsfx', 1) !== 0; } catch(e){ return true; } })(), vol: .55};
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

const GS = {
  right: () => { gsTone(880, 'triangle', 0, .12, .35); gsTone(1318, 'triangle', .08, .22, .3); },
  wrong: () => { gsTone(196, 'sawtooth', 0, .22, .16, 150); gsTone(185, 'square', .02, .2, .08, 140); },
  start: () => { [523, 659, 784, 1046].forEach((f, k) => gsTone(f, 'triangle', k * .09, .18, .28)); },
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
  choo: () => { gsTone(587, 'sine', 0, .35, .18); gsTone(740, 'sine', 0, .35, .12); gsNoise(0, .3, .1, 1500, .5); },
  burner: () => gsNoise(0, .55, .3, 500, .4, 'lowpass', 1800),
  slurp: () => gsTone(300, 'sine', 0, .2, .22, 520),
  crowd: () => { const A = gsCtx(); if (!A) return;
    // a dozen voices going "woo!" at different pitches, each through a vowel-ish filter
    for (let k = 0; k < 12; k++){ const t = A.currentTime + .01 + Math.random() * .25, f0 = 180 + Math.random() * 260, o = A.createOscillator(), v = A.createOscillator(), vg = A.createGain(), fl = A.createBiquadFilter(), g = A.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * 1.7, t + .35); o.frequency.exponentialRampToValueAtTime(f0 * 1.2, t + .9);
      v.frequency.value = 5 + Math.random() * 3; vg.gain.value = f0 * .03; v.connect(vg); vg.connect(o.frequency);
      fl.type = 'bandpass'; fl.frequency.value = 700 + Math.random() * 500; fl.Q.value = 3;
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.05 * GSFX.vol, t + .08); g.gain.exponentialRampToValueAtTime(.0001, t + .95);
      o.connect(fl); fl.connect(g); g.connect(master); o.start(t); v.start(t); o.stop(t + 1); v.stop(t + 1); }
    // and clapping: lots of short bright bursts
    for (let k = 0; k < 26; k++) gsNoise(Math.random() * 1.1, .03, .16, 1800 + Math.random() * 1500, 1.4);
    gsNoise(0, 1.1, .08, 1000, .5); },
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
  hit: () => { gsNoise(0, .15, .35, 500, 1); gsTone(120, 'sine', 0, .15, .3, 60); },
  write: () => gsNoise(0, .12, .15, 4000, 2),
  card: () => gsNoise(0, .08, .2, 2500, 1.5),
  tick: () => gsTone(1500, 'square', 0, .03, .06),
  type: () => gsNoise(0, .03, .12, 2500, 2),
};
// what a right answer sounds like in each game (on top of the ding)
const GS_FLAVOR = {'boat-race': 'splash', 'kart-race': 'engine', 'group-race': 'engine', 'rocket-race': 'whoosh', 'snail-race': 'slurp', 'horse-derby': 'gallop', 'train-race': 'choo', 'balloon-race': 'burner',
  'swim-relay': 'splash', 'ski-slalom': 'swish', 'paper-planes': 'whoosh', 'turtle-vs-hare': 'slurp', 'tug-of-war': 'crowd', 'match': 'card',
  'showdown': 'crowd', 'monster-battle': 'hit', 'penalty-shootout': 'crowd', 'sumo-push': 'thud', 'pirate-battle': 'hit', 'snowball-fight': 'thud', 'treasure-hunt': 'coin', 'code-breaker': 'tick', 'fossil-dig': 'thud',
  'dungeon-run': 'hit', 'tower-defense': 'coin', 'monster-brawl': 'hit', 'classic': 'crowd', 'quiz-show': 'crowd', 'battle-royale': 'hit', 'daily-challenge': 'ding',
  'jeopardy-board': 'ding', 'tic-tac-toe': 'write', 'connect-four': 'thud', 'board-game': 'card', 'kingdom': 'coin', 'bingo': 'pop', 'factory': 'coin', 'sort-it': 'card', 'fill-the-timeline': 'card', 'word-scramble': 'card', 'flower-hangman': 'pop', 'crossword': 'write',
  'whack-a-mole': 'bonk', 'bubble-pop': 'pop', 'space-shooter': 'laser', 'fruit-slice': 'slice', 'snake': 'chomp', 'falling': 'whoosh', 'tower': 'thud', 'fishing-frenzy': 'reel', 'caf-rush': 'ding', 'brick-breaker': 'pop', 'stacker': 'thud', 'basketball': 'swish', 'speed-round': 'ding'};
// games where the crowd joins in on a right answer
const GS_CROWD = new Set(['kart-race', 'horse-derby', 'classic', 'quiz-show', 'penalty-shootout', 'showdown', 'basketball', 'tug-of-war']);
function gsPlay(k){ try { if (GS[k]) GS[k](); } catch(e){} }
function gsAnswer(ok){
  const id = GMR && GMR.id; if (!id) return;
  if (ok){ gsPlay('right'); const f = GS_FLAVOR[id]; if (f) setTimeout(() => gsPlay(f), 90); if (GS_CROWD.has(id) && GS_FLAVOR[id] !== 'crowd') setTimeout(() => gsPlay('crowd'), 150); }
  else { gsPlay('wrong'); if (id === 'space-shooter' || id === 'whack-a-mole' || id === 'fruit-slice' || id === 'bubble-pop') setTimeout(() => gsPlay(GS_FLAVOR[id]), 60); }
}
// the corner speaker button
function gsButton(){
  let b = document.getElementById('gmSfx');
  if (!b){ document.body.insertAdjacentHTML('beforeend', '<button class="gm-calcbtn gm-sfxbtn" id="gmSfx" aria-label="Game sounds"></button>'); b = document.getElementById('gmSfx');
    b.addEventListener('click', () => { GSFX.on = !GSFX.on; try { store.set('fb.gsfx', GSFX.on ? 1 : 0); } catch(e){} gsButton(); if (GSFX.on) gsPlay('ding'); }); }
  b.title = GSFX.on ? 'Game sounds on (click to mute)' : 'Game sounds off (click to turn on)'; b.setAttribute('aria-pressed', String(GSFX.on));
  b.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/>${GSFX.on ? '<path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>' : '<path d="M17 9l5 6M22 9l-5 6"/>'}</svg>`;
}
// listen for results appearing on the stage: a fanfare when you won, a happy tune for a good run, a soft one otherwise
function gsWatch(st){
  const seen = new WeakSet();
  const mo = new MutationObserver(() => { const res = st.querySelector('.rc-res, .cz-res, .gm-bt-res, .gm-mt-res, .gm-tw-res'); if (!res || seen.has(res)) return; seen.add(res);
    const won = res.querySelector('.p1, .win') || /\b(won|winner|champion|first|new record|new high score|best time|top of|every|perfect|last one standing|three in a row|four in a row|bingo! you)/i.test(res.textContent.slice(0, 200));
    const lost = res.querySelector('.lose') || /\b(game over|reign lasted|came \d|eliminated|out in round|no bingo)/i.test(res.textContent.slice(0, 200));
    setTimeout(() => gsPlay(won ? 'win' : lost ? 'lose' : 'ok'), 150); });
  mo.observe(st, {childList: true, subtree: true}); return mo;
}
