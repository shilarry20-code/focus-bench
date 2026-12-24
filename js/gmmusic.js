/* ---------- Game music ----------
   Background music for the reworked games. Most of it is played live with Web Audio (no sound files). A track can also be a
   recording: file (an mp3), from and to (the part that repeats, in seconds; what's before from plays once), fileVol, and fresh
   for one that should start from the top every time.
   Its written notes stay as the backup for when the file can't load.
   A game lists its tracks in GM_MUSIC under its id. With one track it just loops; with several, the game says which one fits
   right now through GMR.mood() ('map', 'battle', 'boss', or 'map:2' for a region: the track 'map2' if there is one, else
   variation 2 of 'map') and the music crossfades.
   The speaker button in the corner turns the music off and on along with the game sounds, and the music fades out when the
   results show or the game closes. Every game that gets reworked gets a track here.
   Writing a game's music, in this order, so no two games sound alike: first say what the game is trying to be; then pick
   the words that describe its music (mood, era, instruments, rhythm); then write the track from those words, using
   instruments, modes, meters and drums that set it apart from the other games' tracks. Each track's comment keeps its words.
   No two games share an instrument. Who owns what (give a new game new ones, adding voices below if needed):
     Kingdom: recorder, lute, harp, reed drone, hammered dulcimer, hurdy-gurdy, frame drum (f), tambourine (j), mason's hammer (a)
     Balloon race: kalimba, choir pad, whistle, ukulele, breeze
     Monster battle: brass, marimba, pluck, bell, organ, square, flute, strings pad, kick/snare/hat/tom/shaker (k s h t m)
     Rocket race: glass, theremin, analog pad, bleep, sawlead, sub bass, boom (b), claps (c)
     Dungeon run: cello, pizz (plucked cello), bowed bass (bow), timpani (T), gong (G), hand drum (H), water drip (D)
     Flower hangman: clarinet, nylon guitar (melody, chords and its own bass, 'gut'), music box
     Fishing frenzy: harmonica, banjo, accordion (melody and pad), slide guitar, washtub bass (tub), spoons (p), foot stomp (e)
     Chess: electric piano (rhodes), vibraphone (vibes), upright bass, brushes (r swish, u tap)
     Older games' tracks (Balloon's old waltz era, etc.) keep bell/pluck/flute until they are reworked. */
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
    if (o.vib){ const l = A.createOscillator(), lg = A.createGain(); l.frequency.value = o.vibR || 5.2; lg.gain.value = f * (o.vibD || .006); l.connect(lg); lg.connect(ox.frequency); l.start(t + .12); l.stop(t + d + .2); }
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
    // a kalimba: a soft thumb-plucked tine, with a faint metallic overtone that fades first
    kalimba: (f, t, d, v, o) => { const L = Math.min(d, .8) + .5; osc('sine', f, t, L, v, o, {a: .004}); osc('sine', f * 5.4, t, .12, v * .12, o); hit(t, .015, v * .25, o, 'highpass', 4000); },
    // a harp: a bright pluck that rings on and mellows
    harp: (f, t, d, v, o) => { const L = d * 1.4 + .7; osc('triangle', f, t, L, v, o, {lp: 4200, lp2: 1100}); osc('sine', f * 2, t, L * .5, v * .2, o); },
    // brass: a horn whose tone opens up as the note swells
    brass: (f, t, d, v, o) => { osc('sawtooth', f, t, d, v * .5, o, {a: .045, sus: 1, lp: 650, lp2: 2600, q: 1.5}); osc('square', f, t, d, v * .15, o, {a: .05, sus: 1, lp: 1400, det: 6}); },
    // a marimba: a woody mallet note, short and round
    marimba: (f, t, d, v, o) => { const L = Math.min(d, .45) + .15; osc('sine', f, t, L, v, o, {a: .003}); osc('sine', f * 4, t, .07, v * .3, o, {a: .002}); },
    // a pipe organ: steady stacked pipes, no fade
    organ: (f, t, d, v, o) => { [[1, .6], [2, .3], [3, .15], [4, .1]].forEach(([k, a]) => osc('sine', f * k, t, d, v * a, o, {a: .03, sus: 1})); osc('square', f / 2, t, d, v * .06, o, {a: .04, sus: 1, lp: 600}); },
    // glass: a soft electric-piano chime that rings and shimmers
    glass: (f, t, d, v, o) => { const L = d * 1.2 + .6; osc('sine', f, t, L, v * .8, o, {a: .006}); osc('sine', f * 2.005, t, L * .7, v * .22, o, {a: .006}); osc('triangle', f * 3, t, .1, v * .1, o); },
    // Balloon race: a whistled tune (a pure tone that scoops up into each note) and a bright little ukulele
    whistle: (f, t, d, v, o) => { osc('sine', f * .96, t, d, v * .8, o, {a: .03, sus: 1, f2: f, glide: .07}); osc('sine', f * 2, t, d, v * .05, o, {a: .05, sus: 1}); },
    ukulele: (f, t, d, v, o) => { const L = Math.min(d, .5) + .2; osc('triangle', f, t, L, v, o, {lp: 3800, lp2: 1300}); osc('square', f * 2, t, .12, v * .08, o, {lp: 3000}); },
    // Rocket race: a theremin (a gliding, wobbling tone), bleeps, and a resonant saw lead
    theremin: (f, t, d, v, o) => { osc('sine', f * .985, t, d, v * .85, o, {a: .09, sus: 1, f2: f, glide: .15, vib: 1, vibD: .014, vibR: 6.2}); },
    bleep: (f, t, d, v, o) => { const L = Math.min(d, .25) + .06; osc('square', f * 1.5, t, L, v * .4, o, {f2: f, glide: .025, lp: 3200}); },
    sawlead: (f, t, d, v, o) => { [-6, 6].forEach(det => osc('sawtooth', f, t, d, v * .3, o, {a: .01, sus: 1, lp: 1900, q: 4, det})); },
    // Dungeon run: a bowed cello (it swells in, then vibrato) and plucked cello
    cello: (f, t, d, v, o) => { osc('sawtooth', f, t, d, v * .42, o, {a: .09, sus: 1, lp: 1300, q: 1.2, vib: 1, vibD: .005, vibR: 5}); osc('triangle', f / 2, t, d, v * .25, o, {a: .1, sus: 1}); },
    pizz: (f, t, d, v, o) => { osc('triangle', f, t, .32, v * .9, o, {lp: 1500, lp2: 300, f2: f * .995, glide: .3}); osc('sine', f / 2, t, .25, v * .35, o); },
    // Kingdom's provinces: a hammered dulcimer (two bright struck strings that ring) and a hurdy-gurdy (a buzzing bowed drone-reed)
    dulcimer: (f, t, d, v, o) => { const L = Math.min(d, .7) + .6; osc('triangle', f, t, L, v * .8, o, {a: .002, lp: 5200, lp2: 1400}); osc('sine', f * 1.003, t, L * .8, v * .4, o, {a: .002}); osc('sine', f * 3, t, .09, v * .12, o); },
    hurdy: (f, t, d, v, o) => { osc('sawtooth', f, t, d, v * .32, o, {a: .05, sus: 1, lp: 1700, q: 2.2, vib: 1, vibD: .003, vibR: 6.5}); osc('square', f / 2, t, d, v * .08, o, {a: .06, sus: 1, lp: 700}); },
    // Flower hangman: a clarinet (hollow, only the odd overtones, a gentle start), a nylon-string guitar (a round
    // finger pluck that dies away) and a music box (a tiny bright tine with a tick to it)
    clarinet: (f, t, d, v, o) => { [[1, .75], [3, .2], [5, .07]].forEach(([k, a]) => osc('sine', f * k, t, d, v * a, o, {a: .05, sus: 1, ...(k === 1 ? {vib: 1, vibD: .0025, vibR: 4.6} : {})})); hit(t, .06, v * .08, o, 'bandpass', f * 2, 1.5); },
    guitar: (f, t, d, v, o) => { const L = Math.min(d, 1.1) + .55; osc('triangle', f, t, L, v * .8, o, {a: .004, lp: 2100, lp2: 480}); osc('sawtooth', f, t, L * .5, v * .14, o, {a: .004, lp: 1500, lp2: 350}); hit(t, .02, v * .14, o, 'bandpass', 1800, 1); },
    musicbox: (f, t, d, v, o) => { const L = Math.min(d, .9) + .8; osc('sine', f, t, L, v * .75, o, {a: .002}); osc('sine', f * 3.01, t, L * .35, v * .16, o, {a: .002}); osc('sine', f * 6.2, t, .06, v * .1, o, {a: .001}); },
    // Chess: an electric piano (a warm bell-like tine over a round body) and a vibraphone (a soft mallet on metal that hums on)
    rhodes: (f, t, d, v, o) => { const L = d * 1.1 + .5; osc('sine', f, t, L, v * .85, o, {a: .005}); osc('triangle', f, t, L * .6, v * .2, o, {a: .005, lp: 1200}); osc('sine', f * 7, t, .16, v * .05, o, {a: .002}); },
    vibes: (f, t, d, v, o) => { const L = Math.max(d, .8) + 1.1; osc('sine', f, t, L, v * .8, o, {a: .003, vib: 1, vibR: 4.2, vibD: .0018}); osc('sine', f * 4, t, .5, v * .13, o, {a: .002}); hit(t, .012, v * .1, o, 'bandpass', 2400, 2); },
    // Fishing frenzy: a harmonica (two reeds a hair apart, bent up into the note), a banjo (a bright snap that's gone at
    // once), an accordion (three reeds beating against each other) and a slide guitar (it slides up to pitch and sings on)
    harmonica: (f, t, d, v, o) => { [-4, 5].forEach(det => osc('square', f * .985, t, d, v * .2, o, {a: .05, sus: 1, f2: f, glide: .08, lp: 2300, q: 1.4, det, vib: 1, vibD: .007, vibR: 5.4})); osc('triangle', f, t, d, v * .35, o, {a: .05, sus: 1}); hit(t, .07, v * .1, o, 'bandpass', 2600, 1.2); },
    banjo: (f, t, d, v, o) => { const L = Math.min(d, .35) + .16; osc('sawtooth', f, t, L, v * .5, o, {a: .002, lp: 5200, lp2: 900, q: 1.6}); osc('triangle', f * 2, t, L * .6, v * .3, o, {a: .002}); hit(t, .018, v * .4, o, 'bandpass', 3400, 1.5); },
    accordion: (f, t, d, v, o) => { [-9, 0, 8].forEach(det => osc('sawtooth', f, t, d, v * .17, o, {a: .07, sus: 1, lp: 2100, det})); osc('square', f / 2, t, d, v * .07, o, {a: .08, sus: 1, lp: 1100}); },
    slide: (f, t, d, v, o) => { const L = d * 1.15 + .5; osc('triangle', f * .945, t, L, v * .75, o, {a: .02, f2: f, glide: .16, lp: 2600, lp2: 900, vib: 1, vibD: .006, vibR: 5}); osc('sine', f * 1.89, t, L * .7, v * .16, o, {a: .02, f2: f * 2, glide: .16}); },
    square: (f, t, d, v, o) => { osc('square', f, t, d, v * .55, o, {a: .008, sus: 1, lp: 2400}); osc('sawtooth', f, t, d, v * .2, o, {a: .008, sus: 1, lp: 1500, det: 7}); },
  };
  // the wind: a soft rush of filtered noise that swells and fades
  function breeze(t, d, v, o){
    const s = A.createBufferSource(), fl = A.createBiquadFilter(), g = A.createGain();
    s.buffer = noise; s.loop = true; fl.type = 'bandpass'; fl.frequency.setValueAtTime(500, t); fl.frequency.linearRampToValueAtTime(1400, t + d / 2); fl.frequency.linearRampToValueAtTime(600, t + d); fl.Q.value = .6;
    s.connect(fl); fl.connect(g); g.connect(o); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + d / 2); g.gain.linearRampToValueAtTime(.0001, t + d);
    s.start(t, Math.random() * .5); s.stop(t + d + .05);
  }
  function bassV(kind, f, t, d, v, o){
    if (kind === 'upright'){ osc('triangle', f, t, Math.min(d, .9) + .15, v * 1.05, o, {a: .008, lp: 700, lp2: 220}); osc('sine', f, t, d + .1, v * .4, o, {a: .01}); hit(t, .025, v * .12, o, 'bandpass', 850, 1.2); }
    else if (kind === 'tub'){ osc('sine', f * .93, t, Math.min(d, .5) + .12, v * 1.1, o, {a: .006, f2: f, glide: .06}); osc('triangle', f, t, .16, v * .35, o, {lp: 420}); hit(t, .03, v * .1, o, 'lowpass', 500); }
    else if (kind === 'gut') LEAD.guitar(f, t, d, v * .8, o);
    else if (kind === 'sub') osc('sine', f, t, d, v * 1.1, o, {sus: 1, a: .02});
    else if (kind === 'bow') osc('sawtooth', f, t, d, v * .45, o, {sus: 1, a: .25, lp: 480, q: 1});
    else if (kind === 'saw') osc('sawtooth', f, t, d, v * .6, o, {sus: 1, lp: 900, lp2: 260, q: 3});
    else osc('triangle', f, t, d, v, o, {sus: 1, a: .01});
  }
  function drum(k, t, v, o){
    if (k === 'k'){ osc('sine', 140, t, .26, .9 * v, o, {f2: 42, glide: .14}); }
    else if (k === 's'){ hit(t, .16, .45 * v, o, 'bandpass', 1900, .7); osc('triangle', 190, t, .09, .25 * v, o, {f2: 120}); }
    else if (k === 'h') hit(t, .04, .16 * v, o, 'highpass', 7600);
    else if (k === 'o') hit(t, .2, .12 * v, o, 'highpass', 6500);
    else if (k === 'm') hit(t, .07, .12 * v, o, 'bandpass', 6200, 1.4);     // shaker
    else if (k === 't') osc('sine', 110, t, .3, .55 * v, o, {f2: 70});         // tom
    else if (k === 'b') osc('sine', 72, t, .6, v, o, {f2: 40, glide: .45});                                  // a deep boom
    else if (k === 'c'){ [0, .012, .026].forEach(dt => hit(t + dt, .05, .22 * v, o, 'bandpass', 1300, 1.2)); }      // claps
    else if (k === 'T'){ osc('sine', 92, t, .8, .75 * v, o, {f2: 72, glide: .5}); hit(t, .25, .18 * v, o, 'lowpass', 320); }        // timpani
    else if (k === 'G'){ [1, 1.48, 2.11, 2.87].forEach((m, i) => osc('sine', 110 * m, t, 2.6 - i * .4, .16 * v / (i + 1), o, {a: .01})); hit(t, .6, .06 * v, o, 'bandpass', 900, .6); }   // gong
    else if (k === 'H'){ osc('sine', 190, t, .2, .5 * v, o, {f2: 120, glide: .12}); hit(t, .06, .14 * v, o, 'bandpass', 900, 1.2); }   // hand drum
    else if (k === 'D') osc('sine', 1800, t, .09, .12 * v, o, {f2: 820, glide: .07});                                        // a water drip
    else if (k === 'f'){ osc('sine', 96, t, .32, .7 * v, o, {f2: 62, glide: .2}); hit(t, .12, .2 * v, o, 'lowpass', 600); }   // frame drum
    else if (k === 'a'){ osc('sine', 1350, t, .16, .14 * v, o, {a: .001}); osc('sine', 2210, t, .1, .08 * v, o, {a: .001}); hit(t, .03, .16 * v, o, 'bandpass', 3200, 2); } // a mason's hammer on stone
    else if (k === 'r') hit(t, .3, .05 * v, o, 'bandpass', 4200, .5);       // a brush sweeping the snare
    else if (k === 'u') hit(t, .07, .1 * v, o, 'bandpass', 3000, .7);       // a brush tapping it
    else if (k === 'p'){ hit(t, .022, .22 * v, o, 'bandpass', 3100, 3.5); hit(t + .02, .016, .1 * v, o, 'bandpass', 3900, 4); }       // spoons
    else if (k === 'e'){ osc('sine', 88, t, .16, .55 * v, o, {f2: 46, glide: .1}); hit(t, .05, .12 * v, o, 'lowpass', 420); }        // a boot on the boards
    else if (k === 'j'){ hit(t, .22, .1 * v, o, 'bandpass', 8800, 3); hit(t + .025, .16, .07 * v, o, 'bandpass', 10500, 3); } // tambourine jingle
  }

  /* ---- playing ---- */
  function step(p, t){
    const tr = p.t, n = tr.n || 16, bars = prep(tr), bar = bars[p.bar % bars.length], s = p.step, dt = 60 / (tr.bpm * (p.var.bpm || 1)) / 4;
    const T = (tr.tr || 0) + (p.var.tr || 0), ch = bar.ch(s), o = p.g, V = tr.vol || 1;
    // pad: the chord, held for the bar (or half of it)
    if (tr.pad && ch && (s === 0 || (s === n / 2 && bar.ch(0) !== ch))){
      const len = (bar.ch(0) !== bar.ch(n - 1) ? n / 2 : n) * dt;
      ch.pcs.slice(0, 3).forEach(pc => { const f = hz(inRange(pc, 55) + T + (tr.padOct || 0));
        // a choir: soft voices on "ah", slow to swell, with a little vibrato
        if (tr.padV === 'choir') [-5, 5].forEach(det => { osc('sine', f, t, len, .03 * tr.pad * V, o, {a: .5, sus: 1, vib: 1, det}); osc('triangle', f * 2, t, len, .006 * tr.pad * V, o, {a: .6, sus: 1, lp: 1800, det}); });
        // a string section: bowed, slightly uneven players
        else if (tr.padV === 'strings') [-9, 0, 9].forEach(det => osc('sawtooth', f, t, len, .011 * tr.pad * V, o, {a: .3, sus: 1, lp: 1500, det, vib: 1, vibD: .003}));
        // an analog synth pad whose filter slowly opens
        // an accordion held under everything, breathing in and out
        else if (tr.padV === 'accordion') [-8, 7].forEach(det => osc('sawtooth', f, t, len, .013 * tr.pad * V, o, {a: .5, sus: 1, lp: 1250, det}));
        else if (tr.padV === 'analog') [-10, 10].forEach(det => osc('sawtooth', f, t, len, .014 * tr.pad * V, o, {a: .45, sus: 1, lp: 320, lp2: 1500, q: 2, det}));
        else [-7, 7].forEach(det => osc('triangle', f, t, len, .028 * tr.pad * V, o, {a: .35, sus: 1, lp: 1100, det})); });
    }
    // wind: a breeze that swells through every other bar
    if (tr.wind && s === 0 && p.bar % 2 === 0) breeze(t, n * dt * 2, (tr.wind.v || .04) * V, o);
    // drone: notes held under every bar, like a hurdy-gurdy or bagpipe drone
    if (tr.drone && s === 0) tr.drone.notes.forEach(nm => { const f = hz(midi(nm) + T), len = n * dt + .05;
      osc('sawtooth', f, t, len, (tr.drone.v || .03) * V, o, {a: .2, sus: 1, lp: tr.drone.lp || 650}); osc('square', f, t, len, (tr.drone.v || .03) * .35 * V, o, {a: .2, sus: 1, lp: 900, det: 6}); });
    // broken chords on a lute: the chord's tones, up then down
    if (tr.arp && ch){ const i = tr.arp.at.indexOf(s);
      if (i >= 0){ const tn = ch.pcs.slice(0, 3).map(pc => inRange(pc, tr.arp.lo || 50)).sort((a, b) => a - b), ext = [...tn, ...tn.map(x => x + 12)];
        // up then down (default), or climbing two octaves like a harp run ('up')
        const seq = (tr.arp.up ? [0, 1, 2, 3, 4, 5, 4, 2] : [0, 1, 2, 3, 2, 1]).map(k => ext[k]);
        (LEAD[tr.arp.voice] || LEAD.lute)(hz(seq[i % seq.length] + T), t, dt * 2.2, (tr.arp.v || .05) * V, o); } }
    // melody
    bar.mel.filter(e => e.s === s).forEach(e => (LEAD[p.var.lead || tr.lead] || LEAD.bell)(hz(e.m + T), t, e.l * dt * .95, .13 * (tr.leadVol || 1) * V, o));
    // bass and chord stabs
    (tr.bass || []).forEach(([bs, iv, l]) => { if (bs === s && ch) bassV(tr.bassType, hz(inRange(ch.bass, 36) + iv + T), t, l * dt * .9, .3 * V, o); });
    if (tr.comp && ch && tr.comp.includes(s)) ch.pcs.slice(0, 3).forEach(pc => (LEAD[tr.compV] || LEAD.pluck)(hz(inRange(pc, 60) + T), t, dt * 1.4, .045 * V, o));
    // drums
    Object.entries(tr.drums || {}).forEach(([k, pat]) => { const c = pat[s % pat.length]; if (c === 'x' || c === 'X') drum(k, t, (c === 'X' ? 1 : .75) * (tr.drumVol || 1) * V, o); });
    if (++p.step >= n){ p.step = 0; p.bar++; }
    return dt;
  }
  function pickTrack(){
    const set = GM_MUSIC[id]; if (!set) return null;
    let key = 'main';
    try { if (GMR && typeof GMR.mood === 'function') key = GMR.mood() || 'main'; } catch(e){}
    // 'map:2' plays the track 'map2' if the game has one (its own song for that place), or else 'map' in its variation 2
    const [k, v] = String(key).split(':'), own = v != null && set[k + v];
    if (own) return {key, tr: own, var: {}};
    const tr = set[k] || set.main || Object.values(set)[0];
    return {key, tr, var: (tr.vars && v != null && tr.vars[+v % tr.vars.length]) || {}};
  }
  // a recording: fetched and decoded once (only the last one is kept, they're big), then looped to the sample. Coming back
  // to it later in the game (after a frenzy, say) picks up where it left off
  let rec = null; const at = {}, bad = {};
  function record(p){
    const f = p.t.file, get = rec && rec.f === f ? rec.b : fetch(f).then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); }).then(b => A.decodeAudioData(b)); rec = {f, b: get}; p.rec = 1;
    get.then(b => { if (cur !== p) return; const s = A.createBufferSource(), v = A.createGain(), t = A.currentTime + .05, o = p.t.fresh ? 0 : at[f] || 0; s.buffer = b; s.loop = true; s.loopStart = p.t.from || 0; s.loopEnd = p.t.to || b.duration; v.gain.value = p.t.fileVol || 1; s.connect(v); v.connect(p.g); s.start(t, o);
      p.g.gain.cancelScheduledValues(t); p.g.gain.setValueAtTime(.0001, t); p.g.gain.exponentialRampToValueAtTime(1, t + 1.2); p.src = s; p.t0 = t - o; })
      .catch(() => { bad[f] = 1; rec = null; p.rec = 0; p.next = A.currentTime + .1; });
  }
  // how far into the recording it is now, counting the repeats
  function where(p){ const a = p.t.from || 0, b = p.t.to || p.src.buffer.duration, x = A.currentTime - p.t0; return x < b ? Math.max(0, x) : a + (x - a) % (b - a); }
  function begin(w){
    const g = A.createGain(); g.gain.setValueAtTime(.0001, A.currentTime); g.gain.exponentialRampToValueAtTime(1, A.currentTime + .9); g.connect(bus);
    cur = {key: w.key, t: w.tr, var: w.var, g, bar: 0, step: 0, next: A.currentTime + .1};
    if (w.tr.file && !bad[w.tr.file]) record(cur);
  }
  function fade(p, s){ if (!p) return; if (p.src){ at[p.t.file] = where(p); try { p.src.stop(A.currentTime + s + .1); } catch(e){} } const g = p.g, t = A.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(Math.max(.0001, g.gain.value), t); g.gain.exponentialRampToValueAtTime(.0001, t + s); setTimeout(() => g.disconnect(), s * 1000 + 300); }
  function tick(){
    if (!A || !cur) return;
    const st = document.getElementById('gmStage');
    if (!GMR || GMR.id !== id || !st || !GSFX.on){ stop(); return; }
    if (st.querySelector(RES)){ off = true; stop(1.6); return; }
    if (document.hidden){ cur.next = A.currentTime + .1; return; }
    const w = pickTrack();
    if (w && w.key !== cur.key){ fade(cur, .7); begin(w); }
    if (cur.rec) return;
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
// What Balloon race is: drifting over the countryside on the wind, racing other balloons at a summer fair.
// Its music, in words: airy, weightless, sunlit, unhurried but hopeful; floating in F Lydian (the raised fourth, B,
//   is what floats); a kalimba melody over rising kalimba runs and a soft choir, a breeze that swells and fades, and no
//   drums at all, so nothing pins it to the ground.
GM_MUSIC['balloon-race'] = {
// The launch field, in words: fresh morning, hopeful, a country fair waking up while the burners warm; a strummed
//   ukulele and a whistled tune on the morning breeze, D major, easy walking pace.
menu: {
  bpm: 92, lead: 'whistle', leadVol: .75, vol: .85, bassType: 'tri', bass: [[0, 0, 4], [8, 7, 4]], wind: {v: .035},
  arp: {at: [0, 2, 4, 6, 8, 10, 12, 14], lo: 50, v: .055, voice: 'ukulele'},
  chords: ['D', 'G', 'D', 'A', 'Bm', 'G', 'A', 'D'],
  mel: ['F#5:4 A5:4 D6:6 r:2', 'B5:4 G5:4 D5:8', 'F#5:2 G5:2 A5:4 F#5:4 D5:4', 'E5:12 r:4', 'F#5:4 B5:4 D6:4 C#6:4', 'B5:4 G5:4 E5:8', 'C#5:4 E5:4 A5:4 G5:4', 'F#5:16'],
},
main: {
  bpm: 84, lead: 'kalimba', leadVol: 1.15, vol: .9, pad: .9, padV: 'choir', bass: [[0, 0, 16]], bassType: 'tri',
  arp: {at: [0, 2, 4, 6, 8, 10, 12, 14], lo: 53, v: .045, voice: 'kalimba', up: 1}, wind: {v: .05},
  chords: ['F', 'G', 'Am', 'F', 'Dm', 'G', 'C', 'C', 'F', 'G', 'Em', 'Am', 'Dm', 'G', 'F', 'F'],
  mel: ['C5:3 F5:3 A5:2 G5:4 F5:4', 'B5:6 A5:2 G5:4 D5:4', 'E5:3 A5:3 C6:2 B5:4 A5:4', 'A5:8 G5:4 F5:4',
    'F5:3 A5:3 D6:2 C6:4 A5:4', 'B5:4 D6:4 B5:4 G5:4', 'C6:6 B5:2 G5:4 E5:4', 'G5:12 r:4',
    'A5:3 C6:3 F6:2 E6:4 C6:4', 'D6:6 B5:2 G5:8', 'E5:3 G5:3 B5:2 E6:4 D6:4', 'C6:8 A5:4 E5:4',
    'F5:4 A5:4 D6:4 C6:4', 'B5:6 C6:2 D6:4 B5:4', 'A5:4 G5:4 F5:4 E5:4', 'F5:16'],
}};
// What Monster battle is: a young trainer's adventure across six regions with a team of monsters, from town to town,
//   catching and battling. Every region has its own song on the map, and battles get their own calmer songs.
// Sunny Meadow, in words: bright, bouncy, heroic, a marching band on the open road; brass fanfare, marimba off-beats,
//   oom-pah bass, marching snare, B-flat major.
// Coral Beach, in words: breezy, sun-warmed, laid-back, waves rolling in; a marimba tune with off-beat plucks and a
//   shaker, G major, unhurried.
// Crystal Caves, in words: glittering, echoing, hushed wonder; bell tones over slow bell runs and soft strings,
//   E minor, one soft drum now and then.
// Ember Volcano, in words: hot, rumbling, heavy-footed and brave; low brass over a growling bass and toms, D minor
//   with the dark flat second (E-flat).
// Shadow Woods, in words: eerie, creeping, a lantern in the dark; a lone flute in a slow 3/4 over hushed strings,
//   A harmonic minor.
// Summit City, in words: bustling, bright, modern streets; a synth lead over plucked chords, a backbeat and hi-hats,
//   A major.
// Battles, in words: a duel you can think through, not a panic; one clear tune, a steady bass and a simple beat at a
//   walking-to-running pace, never a wall of notes. Three songs: a brave one (Meadow, Coral Beach), a wary one
//   (Crystal Caves, Shadow Woods) and a fierce one (Ember Volcano, Summit City), each region on its own instrument.
// A boss, in words: ominous, towering, cathedral-dark; pipe organ and strings in C minor, a limping 7/8 with heavy toms.
const MBM_BRAVE = {
  bpm: 112, lead: 'brass', leadVol: .85, comp: [2, 6, 10, 14], compV: 'marimba', bassType: 'tri', vol: .9,
  chords: ['Am', 'F', 'C', 'G', 'F', 'G', 'Am', 'E'],
  mel: ['A5:4 C6:4 E6:6 D6:2', 'C6:4 A5:4 F5:8', 'G5:4 C6:4 E6:4 D6:4', 'D6:6 B5:2 G5:8',
    'A5:4 C6:4 F6:4 E6:4', 'D6:4 B5:4 G5:8', 'C6:4 E6:4 A6:6 G6:2', 'G#6:4 E6:4 B5:8'],
  bass: [[0, 0, 3], [4, 0, 3], [8, 7, 3], [12, 0, 3]],
  drums: {k: 'x.......x.......', s: '....x.......x...', h: '..x...x...x...x.'}, drumVol: .6,
};
const MBM_WARY = {
  bpm: 104, lead: 'bell', leadVol: .95, pad: .7, padV: 'strings', bassType: 'tri', vol: .9,
  arp: {at: [0, 4, 8, 12], lo: 45, v: .05, voice: 'marimba'},
  chords: ['Dm', 'Bb', 'Gm', 'A', 'Dm', 'Bb', 'C', 'A'],
  mel: ['D5:6 E5:2 F5:4 A5:4', 'Bb5:6 A5:2 F5:8', 'G5:4 Bb5:4 D6:6 C6:2', 'C#6:8 A5:8',
    'D6:4 C6:2 Bb5:2 A5:4 F5:4', 'F5:4 Bb5:4 D6:8', 'E6:4 C6:4 G5:4 C6:4', 'C#6:4 E6:4 A5:8'],
  bass: [[0, 0, 6], [8, 0, 6]],
  drums: {k: 'x.......x.......', t: '......x.......x.', h: '..x...x...x...x.'}, drumVol: .55,
};
const MBM_FIERCE = {
  bpm: 116, lead: 'square', leadVol: .75, bassType: 'saw', vol: .9,
  chords: ['Em', 'G', 'D', 'C', 'Em', 'G', 'Am', 'B'],
  mel: ['E5:4 G5:4 B5:6 A5:2', 'G5:4 B5:4 D6:8', 'F#5:4 A5:4 D6:6 C6:2', 'E6:8 C6:8',
    'B5:4 E6:4 G6:6 F#6:2', 'D6:4 B5:4 G5:8', 'A5:4 C6:4 E6:4 C6:4', 'D#6:4 F#6:4 B5:8'],
  bass: [[0, 0, 2], [4, 0, 2], [8, 0, 2], [12, 7, 2]],
  drums: {k: 'x.......x.x.....', s: '....x.......x...', h: 'x...x...x...x...'}, drumVol: .6,
};
GM_MUSIC['monster-battle'] = {
  // Pebbleford, before you set out, in words: cozy, warm, a sleepy little town in the morning sun, safe at home before
  //   an adventure; a gentle marimba waltz in F major over plucked chords on the second and third beats, a soft shaker.
  menu: {
    bpm: 88, n: 12, lead: 'marimba', leadVol: 1.05, comp: [4, 8], compV: 'pluck', bassType: 'tri', bass: [[0, 0, 4]], vol: .85,
    chords: ['F', 'C', 'Dm', 'Bb', 'F', 'C', 'Bb', 'C', 'F', 'Am', 'Bb', 'F', 'Gm', 'C', 'F', 'F'],
    mel: ['A5:4 C6:4 F6:4', 'E6:6 D6:2 C6:4', 'D6:4 A5:4 F5:4', 'D6:8 r:4', 'C6:4 A5:4 F5:4', 'G5:4 C6:4 E6:4', 'D6:4 Bb5:4 G5:4', 'C6:12',
      'A5:4 C6:4 F6:4', 'E6:4 C6:4 A5:4', 'Bb5:4 D6:4 F6:4', 'F6:6 E6:2 C6:4', 'D6:4 Bb5:4 G5:4', 'E6:4 C6:4 G5:4', 'F6:4 C6:4 A5:4', 'F5:12'],
    drums: {m: '....x...x...'}, drumVol: .35,
  },
  // Sunny Meadow (the first region, and the song for anywhere without its own)
  map: {
    bpm: 112, lead: 'brass', leadVol: .95, comp: [2, 6, 10, 14], compV: 'marimba', vol: .9, bassType: 'tri',
    chords: ['Bb', 'F', 'Gm', 'Eb', 'Bb', 'F', 'Eb|F', 'Bb', 'Eb', 'F', 'Dm', 'Gm', 'Cm', 'F', 'Bb', 'F'],
    mel: ['F5:2 F5:2 Bb5:4 D6:4 Bb5:4', 'C6:2 C6:2 F6:4 Eb6:2 D6:2 C6:4', 'D6:3 Bb5:1 G5:4 Bb5:4 D6:4', 'Eb6:4 D6:2 C6:2 Bb5:8',
      'F5:2 Bb5:2 D6:2 F6:2 F6:4 D6:4', 'Eb6:2 D6:2 C6:2 A5:2 F5:4 A5:4', 'G5:4 Bb5:4 A5:4 C6:4', 'Bb5:8 r:4 F5:2 F5:2',
      'G5:3 Bb5:1 Eb6:4 D6:4 C6:4', 'A5:3 C6:1 F6:4 Eb6:4 C6:4', 'D6:4 F6:4 A5:4 D6:4', 'Bb5:6 A5:2 G5:8',
      'C6:2 Eb6:2 G6:4 F6:2 Eb6:2 C6:4', 'D6:2 C6:2 A5:2 F5:2 A5:4 C6:4', 'D6:2 F6:2 Bb6:4 A6:2 F6:2 D6:4', 'C6:4 A5:4 F5:4 r:4'],
    bass: [[0, 0, 2], [4, 7, 2], [8, 0, 2], [12, 7, 2]],
    drums: {k: 'x.......x.......', s: '....x.x.....x.xx'}, drumVol: .65,
  },
  // Coral Beach
  map1: {
    bpm: 96, lead: 'marimba', leadVol: 1.1, comp: [4, 12], compV: 'pluck', bassType: 'tri', vol: .9,
    chords: ['G', 'Em', 'C', 'D', 'G', 'Em', 'Am', 'D'],
    mel: ['D5:2 G5:2 B5:4 A5:2 G5:2 E5:4', 'E5:2 G5:2 B5:3 A5:1 G5:4 E5:4', 'C5:2 E5:2 G5:4 A5:2 G5:2 E5:4', 'F#5:4 A5:4 D6:6 r:2',
      'B5:2 A5:2 G5:2 B5:2 D6:4 B5:4', 'G5:2 B5:2 E6:4 D6:2 B5:2 G5:4', 'A5:2 C6:2 E6:4 D6:2 C6:2 A5:4', 'F#5:2 A5:2 D6:2 C6:2 A5:4 F#5:4'],
    bass: [[0, 0, 3], [6, 7, 2], [10, 0, 2]],
    drums: {m: '..x...x...x...x.', k: 'x.......x.......'}, drumVol: .55,
  },
  // Crystal Caves
  map2: {
    bpm: 76, lead: 'bell', leadVol: .9, pad: .7, padV: 'strings', bassType: 'tri', vol: .85,
    arp: {at: [0, 4, 8, 12], lo: 52, v: .035, voice: 'bell', up: 1},
    chords: ['Em', 'C', 'G', 'D', 'Em', 'Am', 'B', 'Em'],
    mel: ['B5:6 G5:2 E5:8', 'C6:6 B5:2 G5:8', 'D6:4 B5:4 G5:4 B5:4', 'A5:12 r:4', 'E6:6 D6:2 B5:8', 'C6:4 E6:4 A5:8', 'B5:4 D#6:4 F#6:4 D#6:4', 'E6:16'],
    bass: [[0, 0, 16]],
    drums: {t: 'x...............'}, drumVol: .4,
  },
  // Ember Volcano
  map3: {
    bpm: 100, lead: 'brass', leadVol: .9, bassType: 'saw', vol: .9,
    chords: ['Dm', 'Eb', 'Dm', 'C', 'Dm', 'Eb', 'Bb', 'A'],
    mel: ['D5:4 F5:4 A5:6 G5:2', 'Bb5:4 G5:4 Eb5:8', 'F5:2 A5:2 D6:4 C6:2 A5:2 F5:4', 'E5:4 G5:4 C6:8',
      'A5:4 D6:4 F6:6 E6:2', 'Eb6:4 D6:2 C6:2 Bb5:8', 'D6:4 Bb5:4 F5:4 Bb5:4', 'C#6:4 A5:4 E5:8'],
    bass: [[0, 0, 3], [4, 0, 3], [8, 0, 3], [12, 0, 3]],
    drums: {k: 'x.....x.x.......', t: '..........x...x.'}, drumVol: .7,
  },
  // Shadow Woods
  map4: {
    bpm: 70, n: 12, lead: 'flute', leadVol: .8, pad: .6, padV: 'strings', bassType: 'tri', vol: .85,
    chords: ['Am', 'Dm', 'E', 'Am', 'F', 'Dm', 'E', 'E'],
    mel: ['A4:6 C5:3 E5:3', 'F5:6 E5:3 D5:3', 'G#4:6 B4:6', 'A4:12', 'C5:3 F5:3 A5:6', 'A5:4 F5:4 D5:4', 'E5:3 G#5:3 B5:6', 'E5:9 r:3'],
    bass: [[0, 0, 12]],
    drums: {t: 'x...........'}, drumVol: .35,
  },
  // Summit City
  map5: {
    bpm: 120, lead: 'square', leadVol: .7, comp: [2, 6, 10, 14], compV: 'pluck', bassType: 'tri', vol: .9,
    chords: ['A', 'E', 'F#m', 'D', 'A', 'E', 'D', 'E'],
    mel: ['C#6:2 E6:2 A6:4 G#6:2 E6:2 C#6:4', 'B5:2 E6:2 G#6:4 F#6:2 E6:2 B5:4', 'A5:2 C#6:2 F#6:4 E6:2 C#6:2 A5:4', 'F#5:4 A5:4 D6:4 C#6:4',
      'E6:4 C#6:4 A5:4 C#6:4', 'B5:4 G#5:4 E5:4 G#5:4', 'A5:2 B5:2 C#6:2 D6:2 F#6:4 E6:4', 'E6:8 r:8'],
    bass: [[0, 0, 2], [3, 0, 1], [6, 7, 2], [8, 0, 2], [11, 0, 1], [14, 7, 2]],
    drums: {k: 'x.......x.......', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.'}, drumVol: .6,
  },
  // battles: each region on its own instrument
  battle: MBM_BRAVE,
  battle0: MBM_BRAVE,
  battle1: {...MBM_BRAVE, lead: 'marimba', leadVol: 1.1, compV: 'pluck', tr: 2, bpm: 108},
  battle2: MBM_WARY,
  battle4: {...MBM_WARY, lead: 'flute', leadVol: .8, tr: -2, bpm: 98},
  battle3: MBM_FIERCE,
  battle5: {...MBM_FIERCE, lead: 'brass', leadVol: .85, tr: 3, bassType: 'tri'},
  boss: {
    bpm: 116, n: 14, lead: 'organ', leadVol: .85, pad: 1, padV: 'strings', padOct: -12, bassType: 'saw', vol: .95,
    chords: ['Cm', 'Ab', 'Fm', 'G', 'Cm', 'Ab', 'Bb', 'G'],
    mel: ['C5:4 Eb5:2 G5:4 C6:4', 'Eb6:6 C6:2 Ab5:6', 'F5:2 Ab5:2 C6:4 F6:4 Eb6:2', 'D6:6 B5:4 G5:4',
      'C6:2 D6:2 Eb6:2 G6:4 Eb6:4', 'F6:4 Eb6:2 C6:4 Ab5:4', 'Bb5:4 D6:4 F6:6', 'G6:4 F6:2 D6:4 B5:4'],
    bass: [[0, 0, 3], [4, 0, 3], [8, 7, 3], [11, 0, 3]],
    drums: {k: 'x...x...x..x..', t: '......x.....xx', s: '....x......x..'}, drumVol: .8,
  },
};

/* ---- Chess ----
   What it is trying to be: a chess club after closing time, two people still at a board under one lamp.
   Words: warm, unhurried, clever, late, wood and lamplight. So a small jazz trio with the lid down: electric piano,
   vibraphone, a plucked upright bass and brushes, in a slow swing (12 steps to the bar, three to a beat). */
GM_MUSIC.chess = {
  // the club's front room (home, new game, past games): easygoing, the vibraphone wandering over a walking bass
  menu: {n: 12, bpm: 66, vol: .85, lead: 'vibes', leadVol: .62, compV: 'rhodes', comp: [2, 8], bassType: 'upright', bass: [[0, 0, 3], [3, 4, 3], [6, 7, 3], [9, 12, 3]],
    chords: ['Fmaj7', 'Dm7', 'Gm7', 'C7', 'Am7', 'Dm7', 'Gm7|C7', 'Fmaj7'],
    mel: ['A5:3 -:2 G5:1 F5:4 -:2', '-:3 D5:2 F5:1 A5:6', 'Bb5:3 -:2 A5:1 G5:3 D5:3', 'E5:5 -:7', 'C6:3 -:2 A5:1 G5:3 E5:3', 'F5:6 -:6', '-:3 D5:2 E5:1 F5:3 G5:3', 'A5:5 -:7'],
    drums: {r: 'x.....x.....', u: '...x.x...x.x'}, drumVol: .8},
  // a game: hushed and patient, long electric piano chords with a lot of air, so there's room to think
  main: {n: 12, bpm: 54, vol: .7, lead: 'rhodes', leadVol: .5, compV: 'rhodes', comp: [0], bassType: 'upright', bass: [[0, 0, 5], [8, 7, 3]],
    chords: ['Dm7', 'Gm7', 'Bbmaj7', 'A7', 'Dm7', 'Bbmaj7', 'Gm7|A7', 'Dm7'],
    mel: ['-:6 A4:3 C5:3', 'D5:9 -:3', '-:12', '-:3 C#5:3 E5:6', '-:12', '-:6 D5:2 C5:1 A4:3', 'Bb4:6 -:6', '-:12'],
    drums: {r: 'x...........'}, drumVol: .55},
  // few pieces left or little time: the same room holding its breath; the bass keeps a steady pulse under two-note calls
  end: {n: 12, bpm: 62, vol: .75, lead: 'vibes', leadVol: .45, bassType: 'upright', bass: [[0, 0, 2], [3, 0, 2], [6, 0, 2], [9, 7, 2]],
    chords: ['Dm', 'Dm', 'Bbmaj7', 'A7', 'Dm', 'F', 'Gm', 'A7'],
    mel: ['-:3 A4:1 -:1 D5:4 -:3', '-:12', '-:3 A4:1 -:1 F5:4 -:3', 'E5:6 -:6', '-:3 A4:1 -:1 D5:4 -:3', '-:12', '-:3 Bb4:1 -:1 G5:4 -:3', 'C#5:6 -:6'],
    drums: {u: '..x..x..x..x'}, drumVol: .7},
};
