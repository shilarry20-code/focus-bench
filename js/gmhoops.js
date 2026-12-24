/* ---------- Basketball: the shooting ----------
   One hoop, seen from the shooter's side, in real 3D (metres): the rim is a ring, the backboard a box, the net is strings.
   You pull the ball back and let go: how far back is how hard, sideways is the aim. The ball then only follows physics, so it
   can swish, bank in, roll around the rim or bounce off it. Nothing decides beforehand whether it goes in.
   hkCourt(canvas, opts) makes one. opts: onShot({in, pts, swish, bank, rim, d}), onSpot(spot), art (pictures once there are any).
   Where the floor is: the hoop's centre is x 0, z 0; z grows toward half court. A spot is {x, z}. */
const HK = {RIM: 3.05, RR: .2286, TUBE: .012, BR: .12, BW: .915, B0: 2.9, B1: 3.97, BZ: -.381, G: 9.81, ARC: 7.24, HALF: 12.7, WIDE: 7.4};
const hkDist = s => Math.hypot(s.x, s.z);
const hkPts = s => hkDist(s) >= HK.HALF - 1.6 ? 4 : hkDist(s) >= HK.ARC ? 3 : hkDist(s) >= 3 ? 2 : 1;
// spots you can stand on: in front of the hoop, not too close under it, not so far round that the board is side-on
const hkClamp = s => {
  let a = Math.atan2(s.x, Math.max(.01, s.z)), d = Math.min(HK.HALF - .5, Math.max(1.9, hkDist(s))); a = Math.max(-1.05, Math.min(1.05, a));
  let x = d * Math.sin(a), z = d * Math.cos(a); if (Math.abs(x) > HK.WIDE){ x = HK.WIDE * Math.sign(x); z = Math.max(z, Math.abs(x) / Math.tan(1.05)); } return {x, z};
};

// how hard and at what slope the perfect shot leaves the hand from distance d, let go at height h0
function hkPerfect(d, h0){
  const h = HK.RIM - h0, th = Math.atan(1.12 - Math.min(12, d) * .02 + 2 * h / d); // so it always comes down into the ring at about 45 degrees
  return {th, v: Math.sqrt(HK.G * d * d / (2 * Math.cos(th) ** 2 * (d * Math.tan(th) - h)))};
}
// how the pull (in screen heights) turns into a throw. Farther out you pull farther, and each bit of the pull counts for more
function hkThrow(spot, px, py){
  const d = hkDist(spot), h0 = 1.5, P = hkPerfect(d, h0), best = .13 + Math.min(d, 13) * .0105, tol = d < 3 ? .042 : .034 - Math.min(9, d - 3) * .0021;
  const dv = .15 * P.v / (2 * d), da = Math.atan(.13 / d);
  return {th: P.th, h0, best, v: Math.max(1.5, P.v + (py - best) / tol * dv), yaw: px / tol * da};
}

// one step of the ball against the rim, the board and the floor
function hkStep(b, dt, hit){
  b.vy -= HK.G * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
  const bounce = (nx, ny, nz, deep, e, what) => {
    b.x += nx * deep; b.y += ny * deep; b.z += nz * deep; const vn = b.vx * nx + b.vy * ny + b.vz * nz; if (vn >= 0) return;
    b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny; b.vz -= (1 + e) * vn * nz; if (-vn > .25) hit(what, -vn);
  };
  // the board
  if (!b.dead){
    const cx = Math.max(-HK.BW, Math.min(HK.BW, b.x)), cy = Math.max(HK.B0, Math.min(HK.B1, b.y)), cz = Math.max(HK.BZ - .05, Math.min(HK.BZ, b.z));
    let dx = b.x - cx, dy = b.y - cy, dz = b.z - cz, L = Math.hypot(dx, dy, dz); if (L < HK.BR && L > 1e-6) bounce(dx / L, dy / L, dz / L, HK.BR - L, .62, 'board');
    // the rim, and the little arm that holds it
    const r = Math.hypot(b.x, b.z) || 1e-6, qx = b.x / r * HK.RR, qz = b.z / r * HK.RR; dx = b.x - qx; dy = b.y - HK.RIM; dz = b.z - qz; L = Math.hypot(dx, dy, dz);
    if (L < HK.BR + HK.TUBE && L > 1e-6) bounce(dx / L, dy / L, dz / L, HK.BR + HK.TUBE - L, .5, 'rim');
    const az = Math.max(HK.BZ, Math.min(-HK.RR, b.z)), ax = Math.max(-.06, Math.min(.06, b.x)); dx = b.x - ax; dy = b.y - HK.RIM; dz = b.z - az; L = Math.hypot(dx, dy, dz);
    if (L < HK.BR + .01 && L > 1e-6) bounce(dx / L, dy / L, dz / L, HK.BR + .01 - L, .45, 'rim');
  }
  // through the ring: the net slows it and lets it drop
  if (!b.in && b.vy < 0 && b.py > HK.RIM && b.y <= HK.RIM && Math.hypot(b.x, b.z) < HK.RR){ b.in = true; hit('net', -b.vy); }
  if (b.in && b.y > HK.RIM - .46){ const k = Math.exp(-9 * dt); b.vx *= k; b.vz *= k; if (b.vy < -2.4) b.vy *= Math.exp(-5 * dt); }
  if (b.y < HK.BR){ b.y = HK.BR; if (b.vy < 0){ const v = -b.vy; b.vy = v * .7; b.vx *= .85; b.vz *= .85; b.floor = (b.floor || 0) + 1; if (v > .6) hit('floor', v); } }
  b.py = b.y;
}
// the whole flight without drawing it: used for the other player's shots and for tests
function hkSim(spot, t){
  const b = hkBall(spot, t), out = {in: false, rim: 0, board: 0}; b.py = b.y;
  for (let i = 0; i < 1500 && !b.floor; i++) hkStep(b, 1 / 240, w => { if (w === 'rim') out.rim++; else if (w === 'board') out.board++; else if (w === 'net') out.in = true; });
  return out;
}
function hkBall(spot, t){
  const a = Math.atan2(-spot.x, -spot.z) + t.yaw, c = t.v * Math.cos(t.th);
  return {x: spot.x, y: t.h0, z: spot.z, py: t.h0, vx: Math.sin(a) * c, vy: Math.sin(t.th) * t.v, vz: Math.cos(a) * c};
}

// sounds, made on the spot
const HKS = (() => {
  let A = null, N = null; const ctx = () => { if (!A){ try { A = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } const n = A.sampleRate; N = A.createBuffer(1, n, n); const d = N.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; } if (A.state === 'suspended') A.resume(); return A; };
  const env = (g, v, t, d) => { g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0005, t + d); };
  const tone = (f, f2, v, d, type) => { const a = ctx(); if (!a) return; const t = a.currentTime, o = a.createOscillator(), g = a.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2, t + d); env(g, v, t, d); o.connect(g).connect(a.destination); o.start(t); o.stop(t + d); };
  const hiss = (f, q, v, d, type, f2) => { const a = ctx(); if (!a) return; const t = a.currentTime, s = a.createBufferSource(), b = a.createBiquadFilter(), g = a.createGain(); s.buffer = N; b.type = type || 'bandpass'; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + d); b.Q.value = q; env(g, v, t, d); s.connect(b).connect(g).connect(a.destination); s.start(t, Math.random() * .4); s.stop(t + d); };
  return {on: true, play(w, v){
    if (!this.on) return; const k = Math.min(1, v / 6);
    if (w === 'floor'){ tone(150, 62, .5 * k + .05, .16); hiss(420, .8, .22 * k, .06); }
    else if (w === 'rim'){ [431, 1012, 1690, 2541].forEach((f, i) => tone(f, f * .99, (.16 * k + .03) / (i + 1), .42 - i * .07)); hiss(1800, 1, .12 * k, .04); }
    else if (w === 'board'){ tone(210, 120, .4 * k + .06, .13, 'triangle'); hiss(700, 1.2, .2 * k, .07); }
    else if (w === 'net'){ hiss(2600, .7, .34, .3, 'bandpass', 900); }
    else if (w === 'throw') hiss(700, .6, .08, .16, 'bandpass', 1500);
  }};
})();

function hkCourt(cv, opts){
  opts = opts || {}; const c = cv.getContext('2d'), art = opts.art || {};
  let W = 0, H = 0, dpr = 1, spot = hkClamp({x: 0, z: 4.6}), from = null, glide = 1, ball = null, state = 'ready', pull = null, last = 0, acc = 0, time = 0, spin = 0, hot = 0, open = true, dead = false, wait = 0, res = null, trail = [], back = 0;
  const net = Array.from({length: 12}, () => [0, 0, 0]), nv = net.map(() => 0); let kick = 0, sag = 0, sagV = 0, shake = 0, shakeV = 0;
  const CAM_Y = 1.72; let tilt = 0; // how far you've looked up to follow a high ball
  function size(){ dpr = Math.min(2, window.devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; }
  // where you stand right now (it glides when you walk to a new spot)
  const eye = () => { if (glide >= 1) return spot; const e = glide * glide * (3 - 2 * glide); return {x: from.x + (spot.x - from.x) * e, z: from.z + (spot.z - from.z) * e}; };
  let V = null;
  function view(){
    // over the shooter's shoulder, a step back and to the right, so the ball's path is seen from the side as an arc.
    // the lens is set so the ball in your hands is always the same size, in the same place
    const s = eye(), d = hkDist(s); let f = 1; for (let i = 0; i < 6; i++) f = .8 * Math.sqrt((d + 1.5 * f) / 3.6);
    const ax = -s.x / d, az = -s.z / d, bk = 1.5 * f, sd = 1.5 * Math.min(.56, .37 * W / H), cx = s.x - ax * bk - az * sd, cz = s.z - az * bk + ax * sd, D = Math.hypot(cx, cz);
    V = {s, d: D - 1.65, D, ux: -cx / D, uz: -cz / D, cx, cz, f: H * f, hy: H * .62 + tilt};
  }
  function P(x, y, z){
    const dx = x - V.cx, dz = z - V.cz, zc = dx * V.ux + dz * V.uz, xc = -dx * V.uz + dz * V.ux; if (zc < .15) return null;
    const k = V.f / zc; return {x: W / 2 + xc * k, y: V.hy - (y - CAM_Y) * k, k, zc};
  }
  const line = (pts, close) => { c.beginPath(); let up = true; pts.forEach(p => { const q = p && P(p[0], p[1], p[2]); if (!q){ up = true; return; } up ? c.moveTo(q.x, q.y) : c.lineTo(q.x, q.y); up = false; }); if (close) c.closePath(); };
  const seg = (a, b, n) => Array.from({length: n + 1}, (_, i) => [a[0] + (b[0] - a[0]) * i / n, .0, a[1] + (b[1] - a[1]) * i / n]);
  const arc = (cx, cz, r, a0, a1, n) => Array.from({length: n + 1}, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + Math.sin(a) * r, 0, cz + Math.cos(a) * r]; });

  function scene(){
    const yaw = Math.atan2(V.s.x, V.s.z);
    if (art.bg){ // a painting wider than the screen: it slides as you walk round and grows as you come closer
      const zoom = 1.3 - Math.min(1, V.d / 12) * .14, ih = art.bg.height, iw = art.bg.width, k = Math.max(W / iw, H / ih) * zoom, hz = art.hz || .6, w = iw * k, h = ih * k;
      let x = W / 2 - w / 2 + yaw / 1.05 * (w - W) / 2, y = V.hy - h * hz; y = Math.min(0, Math.max(H - h, y)); c.drawImage(art.bg, x, y, w, h);
    } else {
      const g = c.createLinearGradient(0, 0, 0, V.hy); g.addColorStop(0, '#46558c'); g.addColorStop(.55, '#d98a78'); g.addColorStop(1, '#f7c98b'); c.fillStyle = g; c.fillRect(0, 0, W, V.hy + 2);
      const px = yaw * W * .3, B = (x, y, w, h, f) => { c.fillStyle = f; c.fillRect(W / 2 + px + x * H, V.hy - y * H, w * H, h * H + 1); };
      c.fillStyle = '#5b4a63'; for (let i = -9; i < 10; i++){ c.beginPath(); c.arc(W / 2 + px * .7 + i * H * .19, V.hy - H * .05, H * (.1 + (i * i % 5) * .012), 0, 7); c.fill(); }
      B(-.62, .3, 1.24, .3, '#7c5a56'); c.fillStyle = '#4b3444'; c.beginPath(); c.moveTo(W / 2 + px - .7 * H, V.hy - .3 * H); c.lineTo(W / 2 + px, V.hy - .5 * H); c.lineTo(W / 2 + px + .7 * H, V.hy - .3 * H); c.fill();
      B(-.36, .22, .72, .22, '#c9a795'); for (let i = 1; i < 4; i++) B(-.36, .055 * i, .72, .004, '#94736a');
      const f = c.createLinearGradient(0, V.hy, 0, H); f.addColorStop(0, '#8b7676'); f.addColorStop(1, '#574b56'); c.fillStyle = f; c.fillRect(0, V.hy, W, H - V.hy);
    }
    // lines on the floor
    c.lineJoin = 'round'; c.strokeStyle = 'rgba(255,248,232,.75)'; const lw = Math.max(1.5, H * .005); c.lineWidth = lw;
    line(arc(0, 0, HK.ARC, -1.32, 1.32, 60)); c.stroke(); [-1, 1].forEach(s => { line(seg([s * HK.ARC * Math.sin(1.32), HK.ARC * Math.cos(1.32)], [s * HK.ARC * Math.sin(1.32), -1.2], 8)); c.stroke(); });
    line([...seg([-2.44, -1.2], [-2.44, 4.6], 14), ...seg([-2.44, 4.6], [2.44, 4.6], 8), ...seg([2.44, 4.6], [2.44, -1.2], 14)]); c.stroke(); line(arc(0, 4.6, 1.8, -1.57, 1.57, 24)); c.stroke(); line(seg([-HK.WIDE, HK.HALF - 1.2], [HK.WIDE, HK.HALF - 1.2], 30)); c.stroke();
  }
  const quad = (pts, fill) => { line(pts, true); c.fillStyle = fill; c.fill(); };
  function hoopBack(){
    const j = shake * .012, z = HK.BZ, a = P(0, 0, z - .55), b = P(0, 3.4, z - .55);
    if (a && b){ const w = .075 * a.k; c.fillStyle = '#3a3742'; c.fillRect(a.x - w, b.y, w * 2, a.y - b.y); c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(a.x - w * .6, b.y, w * .4, a.y - b.y); }
    c.lineCap = 'round'; c.strokeStyle = '#3a3742'; c.lineWidth = .06 * V.f / V.d; line([[0, 3.3, z - .55], [0, 3.4, z]]); c.stroke();
    quad([[-HK.BW, HK.B0, z + j], [HK.BW, HK.B0, z + j], [HK.BW, HK.B1, z + j], [-HK.BW, HK.B1, z + j]], '#f4efe6');
    c.strokeStyle = '#2d2a35'; c.lineWidth = Math.max(2, .05 * V.f / V.d); c.stroke(); line([[-.3, 3.1, z], [.3, 3.1, z], [.3, 3.56, z], [-.3, 3.56, z]], true); c.strokeStyle = '#d2452c'; c.lineWidth = Math.max(1.5, .045 * V.f / V.d); c.stroke();
    ring(true);
  }
  // half of the rim: the far half goes behind the ball, the near half in front of it
  function ring(far){
    const n = 40, a0 = Math.atan2(V.cx, V.cz) + (far ? Math.PI / 2 : -Math.PI / 2), pts = Array.from({length: n + 1}, (_, i) => { const a = a0 + Math.PI * i / n; return [Math.sin(a) * HK.RR, HK.RIM - shake * .02, Math.cos(a) * HK.RR]; });
    strings(far); c.lineCap = 'round'; const w = Math.max(3, .038 * V.f / V.d);
    if (far){ c.strokeStyle = '#a5401c'; c.lineWidth = w * 1.5; line([[0, HK.RIM - .02, HK.BZ], [0, HK.RIM - .02, -HK.RR]]); c.stroke(); }
    c.strokeStyle = far ? '#b4461d' : '#ee6a2c'; c.lineWidth = w; line(pts); c.stroke(); if (!far){ c.strokeStyle = 'rgba(255,214,170,.7)'; c.lineWidth = w * .3; line(pts.map(p => [p[0], p[1] + .012, p[2]])); c.stroke(); }
  }
  function strings(far){
    const n = 12, a0 = Math.atan2(V.cx, V.cz), rows = 5, pt = (i, r) => { const a = a0 + i * Math.PI * 2 / n + (r % 2) * Math.PI / n, t = r / (rows - 1), bulge = kick * Math.sin(t * Math.PI) * .07, R = HK.RR * (1 - .42 * t ** .8) + bulge; return [Math.sin(a) * R + sag * t * .05, HK.RIM - t * (.43 + sag * .09), Math.cos(a) * R, Math.cos(a - a0)]; };
    c.strokeStyle = far ? 'rgba(226,218,214,.6)' : 'rgba(255,253,248,.95)'; c.lineWidth = Math.max(1, .011 * V.f / V.d); c.lineCap = 'round';
    for (let r = 0; r < rows - 1; r++) for (let i = 0; i < n; i++) (r % 2 ? [0, 1] : [0, -1]).forEach(o => { const a = pt(i, r), b = pt(i + o, r + 1); if ((a[3] + b[3] < 0) !== far) return; line([a, b]); c.stroke(); });
  }
  function drawBall(b, big){
    const g = P(b.x, .005, b.z), p = P(b.x, b.y, b.z); if (!p) return;
    if (g && !big){ const k = Math.max(.12, 1 - b.y / 6); c.fillStyle = `rgba(25,14,30,${.4 * k})`; c.beginPath(); c.ellipse(g.x, g.y, HK.BR * g.k * (1.5 - k * .4), HK.BR * g.k * .32, 0, 0, 7); c.fill(); }
    ballAt(p.x, p.y, HK.BR * p.k, spin);
  }
  function ballAt(x, y, r, a){
    if (hot >= 3){ for (let i = 0; i < 9; i++){ const t = (time * 1.7 + i / 9) % 1; c.fillStyle = `rgba(255,${190 - t * 130 | 0},50,${.5 * (1 - t)})`; c.beginPath(); c.arc(x + Math.sin(i * 2.4 + time * 5) * r * .6, y - t * r * 1.7, r * (.75 - t * .5), 0, 7); c.fill(); } }
    c.save(); c.translate(x, y);
    if (art.ball){ c.rotate(a); c.drawImage(art.ball, -r, -r, r * 2, r * 2); c.restore(); return; }
    c.beginPath(); c.arc(0, 0, r, 0, 7); c.fillStyle = '#d9682a'; c.fill(); c.clip(); c.save(); c.rotate(a); c.strokeStyle = '#4d2115'; c.lineWidth = Math.max(1, r * .07); c.beginPath(); c.moveTo(-r, 0); c.lineTo(r, 0); c.moveTo(0, -r); c.lineTo(0, r); c.moveTo(r * 1.35 - r * .95, 0); c.stroke();
    c.beginPath(); c.arc(-r * 1.35, 0, r * .95, -1.2, 1.2); c.stroke(); c.beginPath(); c.arc(r * 1.35, 0, r * .95, Math.PI - 1.2, Math.PI + 1.2); c.stroke(); c.restore();
    const g = c.createRadialGradient(-r * .35, -r * .45, r * .1, 0, 0, r * 1.05); g.addColorStop(0, 'rgba(255,225,170,.5)'); g.addColorStop(.45, 'rgba(255,200,140,0)'); g.addColorStop(1, 'rgba(50,10,30,.55)'); c.fillStyle = g; c.fillRect(-r, -r, r * 2, r * 2); c.restore();
  }
  // the ball in your hands
  const hand = () => { if (!V) view(); const s = V.s, p = P(s.x, 1.5, s.z); return {x: p.x, y: p.y, r: HK.BR * p.k}; };
  const pulled = h => ({x: h.x + pull.x * .5, y: Math.min(H - h.r * .7, h.y + pull.y * .5)});
  function sway(){ const k = Math.max(0, hkDist(spot) - 5) * .0011 * (hot >= 3 ? .5 : 1); return [Math.sin(time * 1.9) * k + Math.sin(time * 3.1) * k * .4, Math.cos(time * 2.3) * k * .7]; }
  function aim(){ const s = sway(), px = pull ? pull.x / H : 0, py = pull ? pull.y / H : 0; return hkThrow(spot, px + s[0], py + s[1]); }
  function held(){
    const h = hand(); let x = h.x, y = h.y + (pull ? 0 : Math.sin(time * 2) * H * .004);
    if (pull) ({x, y} = pulled(h));
    if (pull && pull.y > H * .03){
      // the real path, from the hand up over the top and part of the way down; from far out you see less of the way down
      const b = hkBall(spot, aim()), d = hkDist(spot), show = d < 3 ? .86 : d < HK.ARC ? .78 : d < 10 ? .7 : .62, T = 2 * b.vy / HK.G * show, n = 20;
      c.lineCap = 'round'; c.strokeStyle = 'rgba(255,250,235,.45)'; c.lineWidth = H * .005; c.beginPath(); c.moveTo(x, y); c.lineTo(h.x, h.y); c.stroke();
      for (let i = 0; i <= n; i++){ const u = i / n, t = T * u, p = P(b.x + b.vx * t, b.y + b.vy * t - HK.G / 2 * t * t, b.z + b.vz * t); if (!p) continue; c.fillStyle = `rgba(255,250,235,${u < .7 ? .95 : .95 - (u - .7) * 2.6})`; c.beginPath(); c.arc(p.x, p.y, H * (.0095 - u * .0045), 0, 7); c.fill(); }
    }
    ballAt(x, y, h.r, (x - h.x) / h.r * .5);
  }
  function hit(w, v){
    HKS.play(w, v); if (w === 'rim'){ shakeV += Math.min(5, v) * 3; res.rim++; } if (w === 'board'){ shakeV += Math.min(5, v) * 1.6; res.board++; }
    if (w === 'net'){ kick = 1; sagV += 16; res.in = true; settle(); }
  }
  function settle(){ if (res.told) return; res.told = true; const pts = hkPts(spot), out = {in: res.in, pts: res.in ? pts : 0, swish: res.in && !res.rim && !res.board, bank: res.in && res.board > 0, rim: res.rim, d: hkDist(spot)}; hot = res.in ? hot + 1 : 0; wait = res.in ? 1.25 : .9; if (opts.onShot) opts.onShot(out, hot); }
  function shoot(){
    const t = aim(), h = hand(), q = pulled(h); pull = null; ball = hkBall(spot, t); res = {in: false, rim: 0, board: 0}; state = 'fly'; acc = 0; trail = []; HKS.play('throw', 3);
    back = 1; ball.hx = q.x; ball.hy = q.y;
  }
  function tick(now){
    if (dead) return; const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; time += dt;
    if (cv.clientWidth !== W || cv.clientHeight !== H) size(); if (glide < 1) glide = Math.min(1, glide + dt / .75);
    if (state === 'fly'){ acc += dt; while (acc > 1 / 240){ hkStep(ball, 1 / 240, hit); acc -= 1 / 240; } spin -= dt * 7; back = Math.max(0, back - dt / .16); if (ball.floor && !res.told) settle(); if (res.told){ wait -= dt; if (wait <= 0){ state = 'ready'; ball = null; } } }
    if (V){ // look up a little when the ball, or the arc you're aiming, goes higher than the screen
      let p = ball && !ball.in && P(ball.x, ball.y, ball.z); if (state === 'ready' && pull && pull.y > H * .03){ const b = hkBall(spot, aim()), t = b.vy / HK.G * .9; p = P(b.x + b.vx * t, b.y + b.vy * t - HK.G / 2 * t * t, b.z + b.vz * t); }
      const want = p ? Math.min(H * (ball ? .3 : .14), Math.max(0, H * .07 - (p.y - tilt))) : 0; tilt += (want - tilt) * (1 - Math.exp(-dt * (want > tilt ? 12 : 5))); }
    kick *= Math.exp(-dt * 5); sagV += (-sag * 210 - sagV * 9) * dt; sag += sagV * dt; shakeV += (-shake * 900 - shakeV * 13) * dt; shake += shakeV * dt;
    draw(); requestAnimationFrame(tick);
  }
  function draw(){
    c.setTransform(dpr, 0, 0, dpr, 0, 0); view(); scene();
    // the ball is drawn before or after the board and the rim, depending on where it is
    const b = ball, behind = b && b.z < HK.BZ - .05 && b.y < 4.4; if (behind) flying(); hoopBack();
    const depth = b && ((b.x - V.cx) * V.ux + (b.z - V.cz) * V.uz) - V.D, front = b && !behind && depth < -HK.RR * .9 && !(b.in && b.y > HK.RIM - .5);
    if (b && !behind && !front) flying(); ring(false); if (front) flying(); if (state === 'ready' && open) held();
  }
  function flying(){ const p = P(ball.x, ball.y, ball.z); if (back > 0 && p){ const e = back * back, r = HK.BR * p.k; ballAt(p.x + (ball.hx - p.x) * e, p.y + (ball.hy - p.y) * e, r + (hand().r - r) * e, spin); } else drawBall(ball); }
  const at = e => { const r = cv.getBoundingClientRect(); return {x: e.clientX - r.left, y: e.clientY - r.top}; };
  let grab = null;
  const down = e => { if (state !== 'ready' || !open || glide < 1) return; const p = at(e), h = hand(); if (Math.hypot(p.x - h.x, p.y - h.y) > h.r * 2.2) return; grab = p; pull = {x: 0, y: 0}; cv.setPointerCapture(e.pointerId); };
  const move = e => { if (!grab){ const p = at(e), h = hand(); cv.style.cursor = state === 'ready' && open && Math.hypot(p.x - h.x, p.y - h.y) < h.r * 2.2 ? 'grab' : ''; return; } cv.style.cursor = 'grabbing'; const p = at(e); pull = {x: p.x - grab.x, y: Math.max(0, p.y - grab.y)}; };
  const up = () => { if (!grab) return; grab = null; cv.style.cursor = ''; if (pull && pull.y > H * .045) shoot(); else pull = null; };
  cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', () => { grab = null; pull = null; });
  size(); requestAnimationFrame(t => { last = t; tick(t); });
  return {
    go(s){ if (state !== 'ready') return false; from = eye(); spot = hkClamp(s); glide = 0; if (opts.onSpot) opts.onSpot(spot); return true; },
    get hand(){ return hand(); }, get spot(){ return spot; }, get busy(){ return state !== 'ready'; }, hold(v){ open = v; }, art(a){ Object.assign(art, a); }, stop(){ dead = true; },
    // for tests: shoot with a pull given in screen heights
    fire(px, py){ pull = {x: px * H, y: py * H}; shoot(); }
  };
}
