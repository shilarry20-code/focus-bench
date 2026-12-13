/* ---------- Games: special events ----------
   Blooket-style announcements, so a special moment never looks like just another question:
   - gmEvent: a big card over the game (rays, icon, name, what it does), for things that happen to you or that you do.
     They queue, so two never overlap. Tap to skip.
   - gmToast: a banner that slides in at the side, for what other players are up to.
   Each game themes them with --ev-bg, --ev-tx, --ev-ac and --ev-font (falling back to its card colours). */

const GM_EV_IC = {
  coins: '<circle cx="46" cy="70" r="26" fill="#ffc21a" stroke="#a36a00" stroke-width="5"/><circle cx="46" cy="70" r="15" fill="none" stroke="#a36a00" stroke-width="4"/><circle cx="74" cy="52" r="26" fill="#ffd34d" stroke="#a36a00" stroke-width="5"/><text x="74" y="62" text-anchor="middle" font-family="Archivo Black,sans-serif" font-size="28" fill="#a36a00">$</text>',
  pile: '<path d="M10 104 Q60 30 110 104Z" fill="#ffc21a" stroke="#a36a00" stroke-width="5"/>' + [[38, 84], [60, 66], [82, 84], [50, 96], [72, 98], [60, 48]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="14" ry="8" fill="#ffe27a" stroke="#a36a00" stroke-width="3"/>`).join('') + '<path d="M86 30 l4 10 10 4 -10 4 -4 10 -4 -10 -10 -4 10 -4Z M28 40 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3Z" fill="#fff"/>',
  x2: '<circle cx="60" cy="60" r="50" fill="#7a3df0" stroke="#3a1680" stroke-width="5"/><text x="60" y="78" text-anchor="middle" font-family="Archivo Black,sans-serif" font-size="50" fill="#fff">×2</text>',
  crab: '<ellipse cx="60" cy="72" rx="36" ry="24" fill="#e5383b" stroke="#8a1c1e" stroke-width="5"/><path d="M28 64 Q8 54 14 34 M92 64 Q112 54 106 34" stroke="#8a1c1e" stroke-width="7" fill="none"/><path d="M4 30 Q14 14 26 28 Q16 30 14 40Z M116 30 Q106 14 94 28 Q104 30 106 40Z" fill="#e5383b" stroke="#8a1c1e" stroke-width="4"/><path d="M34 90 L22 104 M46 94 L40 108 M86 90 L98 104 M74 94 L80 108" stroke="#8a1c1e" stroke-width="5"/><circle cx="48" cy="52" r="7" fill="#fff"/><circle cx="72" cy="52" r="7" fill="#fff"/><circle cx="48" cy="52" r="3" fill="#000"/><circle cx="72" cy="52" r="3" fill="#000"/><path d="M50 74 Q60 68 70 74" stroke="#8a1c1e" stroke-width="4" fill="none"/>',
  hand: '<path d="M34 104 V54 Q34 46 41 46 Q48 46 48 54 V30 Q48 22 55 22 Q62 22 62 30 V26 Q62 18 69 18 Q76 18 76 26 V34 Q76 26 83 26 Q90 26 90 34 V76 Q90 104 62 104Z" fill="#ffd2a8" stroke="#7a4a24" stroke-width="5" stroke-linejoin="round"/><circle cx="96" cy="26" r="16" fill="#ffd34d" stroke="#a36a00" stroke-width="4"/>',
  swap: '<circle cx="60" cy="60" r="50" fill="#1fa3c9" stroke="#0b5a70" stroke-width="5"/><path d="M30 48 H80 L68 34 M90 72 H40 L52 86" stroke="#fff" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  empty: '<path d="M14 60 H106 V100 H14Z" fill="#9a5b2a" stroke="#3b200c" stroke-width="5"/><path d="M14 60 L30 30 H90 L106 60" fill="#6e3d18" stroke="#3b200c" stroke-width="5"/><path d="M40 44 Q60 36 80 44 M48 50 L44 40 M72 50 L76 40" stroke="#ddd" stroke-width="2" fill="none"/><circle cx="60" cy="47" r="3" fill="#333"/>',
  unlock: '<rect x="24" y="52" width="72" height="56" rx="8" fill="#3fff7a" stroke="#0b5a2a" stroke-width="5"/><path d="M40 52 V34 Q40 14 60 14 Q80 14 80 34" stroke="#0b5a2a" stroke-width="9" fill="none" transform="rotate(-24 80 34)"/><circle cx="60" cy="76" r="8" fill="#0b5a2a"/><rect x="56" y="78" width="8" height="16" fill="#0b5a2a"/>',
  lock: '<rect x="24" y="52" width="72" height="56" rx="8" fill="#e5383b" stroke="#6b0f12" stroke-width="5"/><path d="M40 52 V34 Q40 14 60 14 Q80 14 80 34 V52" stroke="#6b0f12" stroke-width="9" fill="none"/><path d="M48 70 L72 94 M72 70 L48 94" stroke="#fff" stroke-width="7" stroke-linecap="round"/>',
  alert: '<path d="M60 10 L112 104 H8Z" fill="#ffd34d" stroke="#6b4d12" stroke-width="6" stroke-linejoin="round"/><rect x="54" y="40" width="12" height="38" rx="5" fill="#1b1d24"/><circle cx="60" cy="90" r="7" fill="#1b1d24"/>',
  look: '<circle cx="50" cy="50" r="32" fill="#bfe6ff" stroke="#1b1d24" stroke-width="8"/><path d="M74 74 L106 106" stroke="#1b1d24" stroke-width="14" stroke-linecap="round"/><path d="M34 42 Q42 30 54 30" stroke="#fff" stroke-width="5" fill="none"/>',
  bone: '<g transform="rotate(-30 60 60)"><rect x="26" y="52" width="68" height="16" fill="#fffaf0" stroke="#8a6a3a" stroke-width="4"/>' + [[24, 50], [24, 70], [96, 50], [96, 70]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="12" fill="#fffaf0" stroke="#8a6a3a" stroke-width="4"/>`).join('') + '</g>',
  burst: '<path d="M60 4 L72 42 L112 34 L82 62 L108 96 L68 82 L60 116 L50 82 L12 96 L38 62 L8 34 L48 42Z" fill="#ffd34d" stroke="#a36a00" stroke-width="5" stroke-linejoin="round"/><path d="M60 36 L66 56 L86 56 L70 68 L76 88 L60 76 L44 88 L50 68 L34 56 L54 56Z" fill="#fff"/>',
  wave: '<path d="M6 80 Q30 30 62 40 Q90 50 78 74 Q66 90 54 76 Q64 70 62 62 Q40 58 30 96 H6Z" fill="#2fb6d9" stroke="#0b5a70" stroke-width="5" stroke-linejoin="round"/><path d="M6 100 Q34 88 60 100 T114 100 V114 H6Z" fill="#8fd9ff" stroke="#0b5a70" stroke-width="5"/>',
  heart: '<path d="M60 104 Q8 70 12 40 Q16 14 40 14 Q54 14 60 30 Q66 14 80 14 Q104 14 108 40 Q112 70 60 104Z" fill="#e5383b" stroke="#6b0f12" stroke-width="5"/><path d="M28 38 Q30 26 42 26" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round"/>',
  broken: '<path d="M60 104 Q8 70 12 40 Q16 14 40 14 Q54 14 60 30 L50 52 L66 64 L54 80 Z" fill="#7a2a2a" stroke="#3a0a0a" stroke-width="5"/><path d="M66 30 Q72 14 82 14 Q106 14 108 40 Q112 70 64 104 L62 82 L74 64 L58 52Z" fill="#7a2a2a" stroke="#3a0a0a" stroke-width="5"/>',
  potion: '<rect x="48" y="10" width="24" height="16" rx="3" fill="#a8723f" stroke="#3b200c" stroke-width="4"/><path d="M50 26 V40 Q18 54 22 82 Q26 108 60 108 Q94 108 98 82 Q102 54 70 40 V26Z" fill="#ff5c8a" stroke="#6b0f2a" stroke-width="5"/><path d="M26 76 Q60 66 94 76 Q94 104 60 104 Q26 104 26 76Z" fill="#ff8fb1"/><circle cx="44" cy="62" r="5" fill="#fff"/>',
  trap: '<path d="M10 100 H110" stroke="#3b200c" stroke-width="6"/>' + [20, 40, 60, 80, 100].map(x => `<path d="M${x - 9} 100 L${x} 54 L${x + 9} 100Z" fill="#c9ccd2" stroke="#3b3f48" stroke-width="4"/>`).join(''),
  skull: '<path d="M60 10 Q104 10 104 54 Q104 74 88 82 V100 H32 V82 Q16 74 16 54 Q16 10 60 10Z" fill="#f4f0e6" stroke="#3a3a3a" stroke-width="5"/><circle cx="42" cy="54" r="12" fill="#1b1d24"/><circle cx="78" cy="54" r="12" fill="#1b1d24"/><path d="M60 66 L52 80 H68Z" fill="#1b1d24"/><path d="M46 100 V88 M60 100 V88 M74 100 V88" stroke="#3a3a3a" stroke-width="4"/>',
  sword: '<path d="M96 8 L112 24 L48 88 L32 72Z" fill="#dfe5ee" stroke="#3b3f48" stroke-width="5" stroke-linejoin="round"/><path d="M22 66 L54 98" stroke="#c9a24a" stroke-width="12" stroke-linecap="round"/><path d="M36 86 L16 106" stroke="#7a4a24" stroke-width="12" stroke-linecap="round"/>',
  shield: '<path d="M60 8 L104 24 V58 Q104 92 60 112 Q16 92 16 58 V24Z" fill="#2f54d6" stroke="#122a80" stroke-width="6"/><path d="M60 22 L90 34 V58 Q90 82 60 98Z" fill="#5a7ef0"/>',
  boot: '<path d="M30 10 H64 V60 L100 74 Q112 80 108 100 H24 Z" fill="#7a4a24" stroke="#3b200c" stroke-width="5" stroke-linejoin="round"/><path d="M24 100 H108" stroke="#3b200c" stroke-width="10"/><path d="M8 44 H24 M2 62 H22 M10 80 H24" stroke="#fff" stroke-width="5" stroke-linecap="round"/>',
  cannon: '<rect x="20" y="40" width="70" height="30" rx="12" fill="#3b3f48" transform="rotate(-18 55 55)"/><circle cx="40" cy="84" r="20" fill="#7a4a24" stroke="#3b200c" stroke-width="5"/><circle cx="106" cy="26" r="12" fill="#ffd34d"/><path d="M96 16 L116 8 M100 34 L118 40" stroke="#ff9a3d" stroke-width="5" stroke-linecap="round"/>',
  dd: '<rect x="8" y="22" width="104" height="76" rx="6" fill="#0a1a6b" stroke="#ffd34d" stroke-width="5"/><text x="60" y="56" text-anchor="middle" font-family="Archivo Black,sans-serif" font-size="20" fill="#ffd34d">DAILY</text><text x="60" y="82" text-anchor="middle" font-family="Archivo Black,sans-serif" font-size="20" fill="#ffd34d">DOUBLE</text>',
  flag: '<path d="M30 110 V10" stroke="#3b3f48" stroke-width="7" stroke-linecap="round"/><path d="M33 14 H100 L84 36 L100 58 H33Z" fill="#e5383b" stroke="#6b0f12" stroke-width="5" stroke-linejoin="round"/>',
};
const gmIc = k => `<svg viewBox="0 0 120 120" aria-hidden="true">${GM_EV_IC[k] || GM_EV_IC.burst}</svg>`;

// o: {icon, kicker, title, text, tone: 'good'|'bad'|'gold'|'info', ms, after}
function gmEvent(S, o){
  const r = GMR; if (!r || !S) return; (r.evq = r.evq || []).push(o);
  if (!r.evOn) gmEvShow(S);
}
function gmEvShow(S){
  const r = GMR, o = r && r.evq && r.evq.shift(); if (!o){ if (r) r.evOn = false; return; }
  r.evOn = true;
  let L = S.querySelector('.gm-ev-layer'); if (!L){ L = document.createElement('div'); L.className = 'gm-ev-layer'; S.appendChild(L); }
  L.innerHTML = `<div class="gm-ev ${o.tone || 'gold'}" role="alert"><div class="gm-ev-rays"></div><div class="gm-ev-card">${o.icon ? `<div class="gm-ev-ic">${o.icon.startsWith('<') ? o.icon : gmIc(o.icon)}</div>` : ''}${o.kicker ? `<div class="gm-ev-k">${o.kicker}</div>` : ''}<h3 class="gm-ev-t">${o.title}</h3>${o.text ? `<p class="gm-ev-x">${o.text}</p>` : ''}<small class="gm-ev-skip">tap to continue</small></div></div>`;
  L.classList.add('on');
  if (typeof gsPlay === 'function') gsPlay({good: 'evGood', bad: 'evBad', info: 'evInfo'}[o.tone] || 'evGold');
  let gone = false;
  const close = () => { if (gone) return; gone = true; L.classList.remove('on'); L.onclick = null;
    setTimeout(() => { if (GMR !== r) return; if (!L.classList.contains('on')) L.innerHTML = ''; if (o.after) o.after(); gmEvShow(S); }, 220); };
  L.onclick = close; gmLater(close, o.ms || 1900);
}
const gmEvBusy = () => !!(GMR && GMR.evOn);

// a banner at the side about another player; o: {icon, html, tone}
function gmToast(S, o){
  const r = GMR; if (!r || !S) return; const now = Date.now(); if (r.toastAt && now - r.toastAt < 900) return; r.toastAt = now;
  let T = S.querySelector('.gm-toasts'); if (!T){ T = document.createElement('div'); T.className = 'gm-toasts'; S.appendChild(T); }
  const el = document.createElement('div'); el.className = `gm-toast ${o.tone || 'info'}`; el.innerHTML = `<span class="gm-toast-ic">${gmIc(o.icon)}</span><span>${o.html}</span>`;
  T.prepend(el); if (typeof gsPlay === 'function') gsPlay('toast'); while (T.children.length > 3) T.lastChild.remove();
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 400); }, 3400);
}
