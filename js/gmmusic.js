/* ---------- Game music ----------
   Background music for the reworked games, played live with Web Audio (no sound files, so nothing to download or license).
   A game lists its tracks in GM_MUSIC under its id. With one track it just loops; with several, the game says which one fits
   right now through GMR.mood() ('map', 'battle', 'boss', or 'map:2' to pick a region's variation) and the music crossfades.
   The speaker button in the corner turns the music off and on along with the game sounds, and the music fades out when the
   results show or the game closes. Every game that gets reworked gets a track here.
   Writing a game's music, in this order, so no two games sound alike: first say what the game is trying to be; then pick
   the words that describe its music (mood, era, instruments, rhythm); then write the track from those words, using
   instruments, modes, meters and drums that set it apart from the other games' tracks. Each track's comment keeps its words. */
const GM_MUSIC = {};
const GMUS = (() => {
  const NT = {C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11};
  const midi = n => { const m = /^([A-G][#b]?)(\d)$/.exec(n); return m ? 12 * (+m[2] + 1) + NT[m[1]] : null; };
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  const QUAL = {'': [0, 4, 7], m: [0, 3, 7], dim: [0, 3, 6], sus4: [0, 5, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11]};
  // tones of a chord as pitch classes, its bass note, kept within a range
  function chord(name){
    const m = /^([A-G][#b]?)(m7|maj7|m|dim|sus4|7)?(?:\/([A-G][#b]?))?$/.exec(name); if (!m) return null;
    const r = NT[m[1]];
    return {pcs: QUAL[m[2] || ''].map(i => (r + i) % 12), root: r, bass: m[3] != null ? NT[m[3]] : r};
  }
  const inRange = (pc, lo) => lo + ((pc - lo) % 12 + 12) % 12;
  const RES = '.rc-res, .cz-res, .gm-bt-res, .gm-mt-res, .gm-tw-res';
  let A = null, bus = null, noise = null, cur = null, timer = null, id = null, off = false;

  // turn a track into bars of ready events, once
  function prep(t){
    if (t._bars) return t._bars;
    const n = t.n || 16;
    t._bars = t.chords.map((c, b) => {
      const halves = c.split('|').map(chord), mel = [];
      let s = 0;
      ((t.mel && t.mel[b % t.mel.length]) || '').trim().split(/\s+/).filter(Boolean).forEach(tok => {
        const [note, len] = tok.split(':'), l = +len || 1, m = midi(note);
        if (m != null) mel.push({s, m, l}); s += l;
      });
      return {ch: s2 => halves[s2 < n / 2 || halves.length < 2 ? 0 : 1], mel};
    });
    return t._bars;
  }

  /* ---- instruments ---- */
  function env(g, t, a, peak, d, sus){
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a);
    if (sus) { g.gain.setValueAtTime(peak, t + Math.max(a, d - .06)); g.gain.exponentialRampToValueAtTime(.0001, t + d + .12); }
    else g.gain.exponentialRampToValueAtTime(.0001, t + d);
  }
  function osc(type, f, t, d, vol, dest, o = {}){
    const ox = A.createOscillator(), g = A.createGain(); ox.type = type; ox.frequency.setValueAtTime(f, t);
    if (o.det) ox.detune.setValueAtTime(o.det, t);
    if (o.f2) ox.frequency.exponentialRampToValueAtTime(o.f2, t + (o.glide || d));
    let node = ox;
    if (o.lp){ const fl = A.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.setValueAtTime(o.lp, t); if (o.lp2) fl.frequency.exponentialRampToValueAtTime(o.lp2, t + d); fl.Q.value = o.q || .7; ox.connect(fl); node = fl; }
    if (o.vib){ const l = A.createOscillator(), lg = A.createGain(); l.frequency.value = 5.2; lg.gain.value = f * .006; l.connect(lg); lg.connect(ox.frequency); l.start(t + .12); l.stop(t + d + .2); }
    node.connect(g); g.connect(dest); env(g, t, o.a || .006, vol, d, o.sus);
    ox.start(t); ox.stop(t + d + .2);
  }
  function hit(t, d, vol, dest, type, f, q){
    const s = A.createBufferSource(), fl = A.createBiquadFilter(), g = A.createGain();
    s.buffer = noise; fl.type = type; fl.frequency.value = f; fl.Q.value = q || .8;
    s.connect(fl); fl.connect(g); g.connect(dest); env(g, t, .002, vol, d);
    s.start(t, Math.random() * .5); s.stop(t + d + .05);
  }
  const LEAD = {
    bell: (f, t, d, v, o) => { osc('sine', f, t, d * 1.3 + .3, v, o); osc('sine', f * 2, t, d * .6 + .1, v * .28, o); osc('triangle', f, t, .08, v * .3, o); },
    pluck: (f, t, d, v, o) => { osc('triangle', f, t, d + .15, v, o, {lp: 2600, lp2: 900}); osc('square', f, t, d * .6 + .05, v * .16, o, {lp: 1800, lp2: 500}); },
    flute: (f, t, d, v, o) => { osc('sine', f, t, d, v, o, {a: .04, sus: 1, vib: 1}); osc('triangle', f * 2, t, d, v * .1, o, {a: .05, sus: 1}); },
    // a lute: a bright, quick-fading pluck, two strings to a course
    lute: (f, t, d, v, o) => { const L = Math.min(d, .9) + .35; osc('sawtooth', f, t, L, v * .42, o, {lp: 3400, lp2: 420, q: 1.2}); osc('triangle', f, t, L, v * .5, o, {det: 5, lp: 2600, lp2: 500}); },
    // a recorder: breathy and plain, no vibrato, a little chiff at the start of each note
    recorder: (f, t, d, v, o) => { osc('sine', f, t, d, v * .9, o, {a: .025, sus: 1}); osc('square', f, t, d, v * .07, o, {a: .03, sus: 1, lp: 1500}); hit(t, .05, v * .35, o, 'bandpass', f * 3, 2); },
    square: (f, t, d, v, o) => { osc('square', f, t, d, v * .55, o, {a: .008, sus: 1, lp: 2400}); osc('sawtooth', f, t, d, v * .2, o, {a: .008, sus: 1, lp: 1500, det: 7}); },
  };
  function bassV(kind, f, t, d, v, o){
    if (kind === 'saw') osc('sawtooth', f, t, d, v * .6, o, {sus: 1, lp: 900, lp2: 260, q: 3});
    else osc('triangle', f, t, d, v, o, {sus: 1, a: .01});
  }
  function drum(k, t, v, o){
    if (k === 'k'){ osc('sine', 140, t, .26, .9 * v, o, {f2: 42, glide: .14}); }
    else if (k === 's'){ hit(t, .16, .45 * v, o, 'bandpass', 1900, .7); osc('triangle', 190, t, .09, .25 * v, o, {f2: 120}); }
    else if (k === 'h') hit(t, .04, .16 * v, o, 'highpass', 7600);
    else if (k === 'o') hit(t, .2, .12 * v, o, 'highpass', 6500);
    else if (k === 'm') hit(t, .07, .12 * v, o, 'bandpass', 6200, 1.4);     // shaker
    else if (k === 't') osc('sine', 110, t, .3, .55 * v, o, {f2: 70});         // tom
    else if (k === 'f'){ osc('sine', 96, t, .32, .7 * v, o, {f2: 62, glide: .2}); hit(t, .12, .2 * v, o, 'lowpass', 600); }   // frame drum
    else if (k === 'j'){ hit(t, .22, .1 * v, o, 'bandpass', 8800, 3); hit(t + .025, .16, .07 * v, o, 'bandpass', 10500, 3); } // tambourine jingle
  }

  /* ---- playing ---- */
  function step(p, t){
    const tr = p.t, n = tr.n || 16, bars = prep(tr), bar = bars[p.bar % bars.length], s = p.step, dt = 60 / (tr.bpm * (p.var.bpm || 1)) / 4;
    const T = (tr.tr || 0) + (p.var.tr || 0), ch = bar.ch(s), o = p.g, V = tr.vol || 1;
    // pad: the chord, held for the bar (or half of it)
    if (tr.pad && ch && (s === 0 || (s === n / 2 && bar.ch(0) !== ch))){
      const len = (bar.ch(0) !== bar.ch(n - 1) ? n / 2 : n) * dt;
      ch.pcs.slice(0, 3).forEach(pc => { const f = hz(inRange(pc, 55) + T + (tr.padOct || 0)); [-7, 7].forEach(det => osc('triangle', f, t, len, .028 * tr.pad * V, o, {a: .35, sus: 1, lp: 1100, det})); });
    }
    // drone: notes held under every bar, like a hurdy-gurdy or bagpipe drone
    if (tr.drone && s === 0) tr.drone.notes.forEach(nm => { const f = hz(midi(nm) + T), len = n * dt + .05;
      osc('sawtooth', f, t, len, (tr.drone.v || .03) * V, o, {a: .2, sus: 1, lp: tr.drone.lp || 650}); osc('square', f, t, len, (tr.drone.v || .03) * .35 * V, o, {a: .2, sus: 1, lp: 900, det: 6}); });
    // broken chords on a lute: the chord's tones, up then down
    if (tr.arp && ch){ const i = tr.arp.at.indexOf(s);
      if (i >= 0){ const tones = ch.pcs.slice(0, 3).map(pc => inRange(pc, tr.arp.lo || 50)).sort((a, b) => a - b), seq = [tones[0], tones[1], tones[2], tones[0] + 12, tones[2], tones[1]];
        (LEAD[tr.arp.voice] || LEAD.lute)(hz(seq[i % seq.length] + T), t, dt * 2.2, (tr.arp.v || .05) * V, o); } }
    // melody
    bar.mel.filter(e => e.s === s).forEach(e => (LEAD[p.var.lead || tr.lead] || LEAD.bell)(hz(e.m + T), t, e.l * dt * .95, .13 * (tr.leadVol || 1) * V, o));
    // bass and chord stabs
    (tr.bass || []).forEach(([bs, iv, l]) => { if (bs === s && ch) bassV(tr.bassType, hz(inRange(ch.bass, 36) + iv + T), t, l * dt * .9, .3 * V, o); });
    if (tr.comp && ch && tr.comp.includes(s)) ch.pcs.slice(0, 3).forEach(pc => (tr.compV === 'bell' ? LEAD.bell : LEAD.pluck)(hz(inRange(pc, 60) + T), t, dt * 1.4, .045 * V, o));
    // drums
    Object.entries(tr.drums || {}).forEach(([k, pat]) => { const c = pat[s % pat.length]; if (c === 'x' || c === 'X') drum(k, t, (c === 'X' ? 1 : .75) * (tr.drumVol || 1) * V, o); });
    if (++p.step >= n){ p.step = 0; p.bar++; }
    return dt;
  }
  function pickTrack(){
    const set = GM_MUSIC[id]; if (!set) return null;
    let key = 'main';
    try { if (GMR && typeof GMR.mood === 'function') key = GMR.mood() || 'main'; } catch(e){}
    const [k, v] = String(key).split(':'), tr = set[k] || set.main || Object.values(set)[0];
    return {key, tr, var: (tr.vars && v != null && tr.vars[+v % tr.vars.length]) || {}};
  }
  function begin(w){
    const g = A.createGain(); g.gain.setValueAtTime(.0001, A.currentTime); g.gain.exponentialRampToValueAtTime(1, A.currentTime + .9); g.connect(bus);
    cur = {key: w.key, t: w.tr, var: w.var, g, bar: 0, step: 0, next: A.currentTime + .1};
  }
  function fade(p, s){ if (!p) return; const g = p.g, t = A.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(Math.max(.0001, g.gain.value), t); g.gain.exponentialRampToValueAtTime(.0001, t + s); setTimeout(() => g.disconnect(), s * 1000 + 300); }
  function tick(){
    if (!A || !cur) return;
    const st = document.getElementById('gmStage');
    if (!GMR || GMR.id !== id || !st || !GSFX.on){ stop(); return; }
    if (st.querySelector(RES)){ off = true; stop(1.6); return; }
    if (document.hidden){ cur.next = A.currentTime + .1; return; }
    const w = pickTrack();
    if (w && w.key !== cur.key){ fade(cur, .7); begin(w); }
    if (cur.next < A.currentTime - .5) cur.next = A.currentTime + .05;     // after a long pause, pick up from now
    while (cur.next < A.currentTime + .3) cur.next += step(cur, cur.next);
  }
  function start(gid){
    stop(.3); id = gid; off = false;
    if (!GM_MUSIC[gid] || !GSFX.on || !(A = ac())) return;
    if (!bus){ bus = A.createGain(); bus.connect(master);
      noise = A.createBuffer(1, A.sampleRate, A.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    level(); const w = pickTrack(); if (!w) return;
    begin(w); timer = setInterval(tick, 60); tick();
  }
  // the music's loudness: the sound panel's overall and music sliders
  function level(){ if (bus) bus.gain.setTargetAtTime(.0001 + .32 * GSFX.lv.all * GSFX.lv.mus, A.currentTime, .05); }
  function stop(s = .6){ if (timer){ clearInterval(timer); timer = null; } if (cur){ fade(cur, s); cur = null; } }
  // the speaker button: music follows the game sounds
  function sync(){ if (GSFX.on && GMR && GMR.id === id && !off && !cur) start(id); else if (!GSFX.on) stop(.3); }
  document.addEventListener('visibilitychange', () => { if (document.hidden && cur) cur.g.gain.setTargetAtTime(.0001, A.currentTime, .1); else if (cur){ cur.g.gain.cancelScheduledValues(A.currentTime); cur.g.gain.setTargetAtTime(1, A.currentTime, .3); } });
  return {start, stop, sync, level, playing: () => !!cur && cur.key};
})();

/* ---- the tracks ---- */
// Balloon race: a gentle waltz in F, like drifting over fields
GM_MUSIC['balloon-race'] = {main: {
  bpm: 104, n: 12, lead: 'bell', pad: 1, bassType: 'tri', comp: [4, 8], compV: 'pluck', vol: .95,
  chords: ['F', 'C/E', 'Dm', 'Bb', 'F', 'C', 'Bb', 'C', 'Dm', 'Am', 'Bb', 'F', 'Gm', 'C', 'F', 'F'],
  mel: ['A4:4 C5:4 F5:4', 'E5:6 D5:2 C5:4', 'D5:4 F5:4 A5:4', 'G5:8 F5:4', 'A5:4 G5:2 F5:2 C5:4', 'E5:4 G5:4 C5:4', 'D5:4 F5:2 E5:2 D5:4', 'C5:12',
    'F5:4 E5:2 D5:2 A4:4', 'C5:4 E5:4 A5:4', 'Bb5:6 A5:2 G5:4', 'A5:8 F5:4', 'G5:4 Bb5:4 D5:4', 'C5:4 E5:4 G5:4', 'F5:8 A5:4', 'F5:12'],
  bass: [[0, 0, 4]], drums: {m: '..x...x...x.', k: 'x...........'}, drumVol: .7,
}};
// Monster battle: an adventure theme on the map (each region plays it its own way), a fast fight theme, and a heavy boss theme
GM_MUSIC['monster-battle'] = {
  map: {
    bpm: 118, lead: 'pluck', pad: 1, bassType: 'tri', comp: [2, 6, 10, 14], vol: .9,
    chords: ['C', 'G', 'Am', 'F', 'C', 'G', 'F|G', 'C', 'F', 'G', 'Em', 'Am', 'Dm', 'G', 'C', 'G'],
    mel: ['E5:2 G5:2 C6:4 B5:2 G5:2 E5:4', 'D5:2 G5:2 B5:4 A5:2 G5:2 D5:4', 'C5:2 E5:2 A5:4 G5:2 E5:2 C5:2 E5:2', 'F5:4 A5:4 G5:2 F5:2 E5:4',
      'E5:2 G5:2 C6:4 D6:2 C6:2 G5:4', 'B5:2 D6:2 G6:4 F6:2 D6:2 B5:4', 'A5:4 C6:4 B5:4 D6:4', 'C6:8 r:4 G5:2 A5:2',
      'A5:6 G5:2 F5:4 A5:4', 'G5:6 F5:2 D5:4 B4:4', 'E5:4 G5:4 B5:4 G5:4', 'A5:6 G5:2 E5:4 C5:4',
      'D5:4 F5:4 A5:4 C6:4', 'B5:4 A5:2 G5:2 F5:4 D5:4', 'E5:2 G5:2 C6:2 E6:2 D6:4 C6:4', 'B5:4 G5:4 D5:4 r:4'],
    bass: [[0, 0, 3], [4, 7, 2], [8, 0, 3], [12, 7, 2]],
    drums: {k: 'x.......x.......', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.'}, drumVol: .8,
    // Meadow, Coral, Crystal, Ember, Shadow, Summit
    vars: [{}, {tr: 2, lead: 'bell'}, {tr: 4, lead: 'bell', bpm: .95}, {tr: -3, lead: 'square'}, {tr: -2, lead: 'flute', bpm: .85}, {tr: 3, lead: 'flute'}],
  },
  battle: {
    bpm: 150, lead: 'square', pad: .6, bassType: 'saw', leadVol: .85,
    chords: ['Am', 'F', 'G', 'E', 'Am', 'F', 'Dm', 'E', 'F', 'G', 'Am', 'Am', 'F', 'G', 'E', 'E'],
    mel: ['A5:2 C6:2 E6:2 A5:2 C6:2 E6:2 D6:2 C6:2', 'C6:4 A5:4 F5:4 A5:4', 'B5:2 D6:2 G6:2 D6:2 B5:2 D6:2 C6:2 B5:2', 'G#5:4 B5:4 E6:6 r:2',
      'A5:2 B5:2 C6:2 D6:2 E6:4 A6:4', 'G6:2 F6:2 E6:2 D6:2 C6:4 A5:4', 'D6:4 F6:4 E6:2 D6:2 C6:4', 'B5:4 G#5:4 E5:8',
      'F5:2 A5:2 C6:2 F6:2 E6:4 C6:4', 'G5:2 B5:2 D6:2 G6:2 F6:4 D6:4', 'E6:6 D6:2 C6:4 B5:4', 'A5:12 r:4',
      'A5:2 C6:2 F6:4 E6:2 C6:2 A5:4', 'B5:2 D6:2 G6:4 F6:2 D6:2 B5:4', 'G#5:2 B5:2 E6:4 D6:2 B5:2 G#5:4', 'E6:4 B5:4 G#5:2 A5:2 B5:4'],
    bass: [[0, 0, 1], [2, 0, 1], [4, 12, 1], [6, 0, 1], [8, 0, 1], [10, 0, 1], [12, 12, 1], [14, 7, 1]],
    drums: {k: 'x...x...x...x..x', s: '....x.......x.x.', h: 'xxxxxxxxxxxxxxxx'}, drumVol: .85,
  },
  boss: {
    bpm: 140, lead: 'square', pad: 1, padOct: -12, bassType: 'saw', leadVol: .9,
    chords: ['Dm', 'Bb', 'C', 'A', 'Dm', 'Bb', 'Gm', 'A'],
    mel: ['D5:4 F5:4 A5:4 D6:4', 'F6:6 D6:2 Bb5:8', 'C6:4 E6:4 G6:4 E6:4', 'C#6:8 A5:4 E5:4',
      'D6:2 C6:2 D6:2 F6:2 A6:4 F6:4', 'G6:4 F6:4 D6:4 Bb5:4', 'Bb5:4 D6:4 G6:4 F6:4', 'E6:4 C#6:4 A5:8'],
    bass: [[0, 0, 2], [3, 0, 1], [6, 0, 2], [8, 0, 2], [11, 0, 1], [14, 12, 2]],
    drums: {k: 'x..x..x.x..x.x..', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', t: '............x.xx'}, drumVol: .9,
  },
};
