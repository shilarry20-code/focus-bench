/* ---------- Dungeon run: the art ----------
   Heroes (ten classes, each wearing what you've equipped), the dungeon's monsters and bosses, room backdrops, the
   floor map's chambers and the treasure chest. Everything stands on y = 0 facing right; a hero is about 175 units tall.
   The look: a storybook of a torch-lit delve. Shapes are inked with a dark outline and shaded with a soft gradient
   (dark on the back side, a warm edge on the front), so figures read as solid under firelight. */
const DN_OL = '#1a1420';

// the shared gradients, placed once in the page so every picture can use them
function dnDefs(){
  if (document.getElementById('dnDefs')) return;
  const d = document.createElement('div');
  d.innerHTML = `<svg id="dnDefs" width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    <linearGradient id="dnSh" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".13"/><stop offset=".4" stop-color="#000" stop-opacity="0"/><stop offset=".85" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#ffe8c0" stop-opacity=".12"/></linearGradient>
    <linearGradient id="dnShV" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".1"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".14"/></linearGradient>
    <linearGradient id="dnMetal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4f6fa"/><stop offset=".45" stop-color="#b8bec8"/><stop offset=".55" stop-color="#8a909c"/><stop offset="1" stop-color="#d8dce4"/></linearGradient>
    <linearGradient id="dnGold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0a8"/><stop offset=".5" stop-color="#e2a82e"/><stop offset="1" stop-color="#a8741a"/></linearGradient>
    <radialGradient id="dnGlow"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".35" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <radialGradient id="dnFireL"><stop offset="0" stop-color="#ffb347" stop-opacity=".55"/><stop offset=".4" stop-color="#ff8a2a" stop-opacity=".18"/><stop offset="1" stop-color="#ff8a2a" stop-opacity="0"/></radialGradient>
    <radialGradient id="dnTorchL"><stop offset="0" stop-color="#ffc870" stop-opacity=".42"/><stop offset=".5" stop-color="#ff9a3d" stop-opacity=".1"/><stop offset="1" stop-color="#ff9a3d" stop-opacity="0"/></radialGradient>
    <radialGradient id="dnVig" cx=".5" cy=".45" r=".8"><stop offset=".7" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".28"/></radialGradient>
    <linearGradient id="dnFloor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".22"/><stop offset=".35" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".12"/></linearGradient>
  </defs></svg>`;
  document.body.appendChild(d.firstElementChild);
}

// drawing helpers. L: an inked, shaded shape. N: inked, no shading. Fl: a plain fill. St: a stroke. Limb: an inked tube.
const dnL = (d, f, w = 3) => `<path d="${d}" fill="${f}" stroke="${DN_OL}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/><path d="${d}" fill="url(#dnSh)"/>`;
const dnN = (d, f, w = 3) => `<path d="${d}" fill="${f}" stroke="${DN_OL}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
const dnFl = (d, f, o) => `<path d="${d}" fill="${f}"${o != null ? ` opacity="${o}"` : ''}/>`;
const dnSt = (d, c, w, o) => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"${o != null ? ` opacity="${o}"` : ''}/>`;
const dnLimb = (d, c, w = 11) => `${dnSt(d, DN_OL, w + 5)}${dnSt(d, c, w)}`;
const dnCirc = (x, y, r, f, w = 2.5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${DN_OL}" stroke-width="${w}"/>`;

/* ---- heroes ----
   One body, dressed per class. Facing right in three-quarter view: the back arm and leg sit a little behind and darker.
   o.armor / o.helm / o.wep / o.off: rarity of what's equipped (colours the trim, a gem on the headwear and the weapon's
   glow). o.form: the druid's shifted shape. */
const DN_SKIN = {warrior: '#d9a074', paladin: '#f0c9a0', rogue: '#e4b48c', ranger: '#c98d62', wizard: '#f0cfa8', cleric: '#8a5a3a', druid: '#d8a070', necro: '#d4ccdc', bard: '#f2cba4', monk: '#b87a50'};
function dnHero(cls, o = {}){
  dnDefs();
  if (cls === 'druid' && o.form && o.form !== 'human' && DN_FORM[o.form]) return DN_FORM[o.form]();
  const OL = DN_OL, R = DN_RAR_C, T = DN_CLS[cls] || DN_CLS.warrior, sk = DN_SKIN[cls] || '#f0c9a0', skD = '#000';
  const trim = o.armor ? R[o.armor] : T.trim, gem = o.helm ? R[o.helm] : null, wg = o.wep ? R[o.wep] : null, og = o.off ? R[o.off] : null;
  const P = DN_DRESS[cls] ? DN_DRESS[cls]({sk, trim, gem, wg, og, T}) : {};
  // pose: where the hands go [elbow x, y, hand x, y]
  const bk = P.bk || [-26, -86, -28, -62], fr = P.fr || [22, -84, 40, -76];
  const legC = P.leg || T.leg || '#4a3a2a', bootC = P.boot || '#3a2a1e';
  const legs = P.robe ? '' : `${dnL('M1 -64 L5 -16 L17 -16 L16 -64Z', legC)}<path d="M1 -64 L5 -16 L17 -16 L16 -64Z" fill="#000" opacity=".1"/>${dnL('M4 -20 L18 -20 L19 -7 Q28 -7 31 0 L3 0Z', bootC, 2.5)}${dnL('M-17 -64 L-19 -16 L-7 -16 L-3 -64Z', legC)}
    ${dnL('M-20 -20 L-6 -20 L-5 -7 Q3 -7 6 0 L-21 0Z', bootC, 2.5)}`;
  const hand = (x, y, c) => `${dnCirc(x, y, 6.6, c || P.glove || sk)}${dnSt(`M${x - 4} ${y - 1.5} q4 2.5 8 0 M${x - 3.5} ${y + 2} q3.5 2 7 0`, DN_OL, 1.2, .55)}<path d="M${x - 3} ${y - 4.5} q3 -2 6 0" stroke="#fff" stroke-width="1.5" opacity=".3" fill="none"/>`;
  const sleeve = P.sleeve || T.col;
  // the arms: the left one (bk) is the near arm, in front of the body; the right one (fr) is the far arm, behind it.
  // Sleeves go under whatever the hands hold, and the hands go on top, so the fists close round handles and necks.
  const sleeveOf = (pts, w) => `${dnLimb(`M${pts[0][0]} ${pts[0][1]} L${pts[1][0]} ${pts[1][1]} L${pts[2][0]} ${pts[2][1]}`, sleeve, w)}`;
  const nearSleeve = sleeveOf([[-16, -110], [bk[0], bk[1]], [bk[2], bk[3]]], P.armW || 11), nearHand = hand(bk[2], bk[3]);
  const farSleeve = sleeveOf([[17, -110], [fr[0], fr[1]], [fr[2], fr[3]]], (P.armW || 11) - 1) + `<path d="M17 -110 L${fr[0]} ${fr[1]} L${fr[2]} ${fr[3]}" stroke="#000" stroke-width="${(P.armW || 11) - 2}" opacity=".1" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`, farHand = hand(fr[2], fr[3]);
  const torso = P.robe ? dnL('M-22 -116 Q0 -124 22 -116 L24 -84 L33 -2 Q2 5 -31 -2 L-24 -84Z', P.body || T.col)
    : dnL('M-22 -116 Q0 -124 22 -116 Q24 -100 20 -86 L19 -62 L-19 -62 L-20 -86 Q-24 -100 -22 -116Z', P.body || T.col);
  const neck = dnL('M-6 -128 L-6 -114 L8 -114 L8 -128Z', sk, 2.5);
  // the head, turned a little to the right: the far eye is narrower and the nose breaks the outline
  const head = `${dnL('M-18 -144 Q-18 -167 2 -167 Q21 -167 21 -146 Q22 -136 20 -132 Q16 -122 4 -121 Q-8 -121 -13 -128 Q-18 -135 -18 -144Z', sk)}
    ${P.noEar ? '' : `${dnN('M-9 -148 Q-15 -148 -14 -140 Q-13 -134 -8 -136Z', sk, 2.2)}`}
    ${P.face || `<ellipse cx="5" cy="-145" rx="2.4" ry="3" fill="${OL}"/><ellipse cx="14.5" cy="-145" rx="1.9" ry="2.8" fill="${OL}"/><circle cx="5.8" cy="-146" r=".9" fill="#fff"/><circle cx="15.1" cy="-146" r=".8" fill="#fff"/>
    ${dnSt(`M1 -151 Q5 -153 9 -151.5 M12 -151.5 Q15 -153 18 -151`, P.brow || '#3a2418', 2.2)}
    ${dnSt('M20 -143 Q23 -138 19 -136', OL, 2)}${dnSt(P.mouth || 'M8 -130 Q12.5 -127.5 16 -130.5', OL, 2)}`}
    <ellipse cx="2" cy="-136" rx="4" ry="2.4" fill="#e86a5a" opacity=".22"/>`;
  const item = P.frItem || '', front = P.itemFront;
  return `<g class="dn-hero dn-h-${cls}"><ellipse cy="2" rx="38" ry="8" fill="#000" opacity=".18"/>
    ${P.under || ''}${farSleeve}${front ? '' : item + farHand}${legs}${torso}${P.body2 || ''}${neck}${P.collar || ''}${head}${P.hair || ''}${P.hat || ''}${P.over || ''}
    ${nearSleeve}${P.after ? nearHand + P.after : ''}${front ? item + farHand : ''}${P.bkItem || ''}${P.after ? '' : nearHand}${P.top || ''}</g>`;
}

// a weapon's rarity glow, drawn behind it
const dnWG = (d, c, w = 14) => c ? `${dnSt(d, c, w + 10, .18)}${dnSt(d, c, w, .35)}` : '';
const dnGem = (x, y, c) => c ? `<circle cx="${x}" cy="${y}" r="7" fill="${c}" opacity=".35"/>${dnCirc(x, y, 3.6, c, 1.8)}<circle cx="${x - 1.2}" cy="${y - 1.2}" r="1.2" fill="#fff" opacity=".8"/>` : '';

const DN_DRESS = {
  // a seasoned soldier: mail under a red tabard, a round painted shield, an arming sword, cropped hair and stubble
  warrior: ({sk, trim, gem, wg, og}) => ({
    body: '#8a909c', sleeve: '#7a808c', leg: '#4a3a2a', boot: '#4a2e1a', glove: '#5a3a22',
    body2: `${[-108, -100, -92, -84, -76, -68].map(y => dnSt(`M-18 ${y} H18`, '#5a606c', 1.6, .7)).join('')}
      ${dnL('M-14 -116 L14 -116 L16 -46 L0 -38 L-16 -46Z', '#9a2e24')}${dnSt('M0 -112 V-44', trim, 3)}${dnSt('M-8 -96 H8', trim, 3)}
      ${dnL('M-20 -66 H20 V-58 H-20Z', '#4a2e1a', 2.5)}${dnN('M-4 -67 H6 V-57 H-4Z', 'url(#dnGold)', 2)}
      ${dnL('M-26 -116 Q-30 -104 -22 -98 Q-14 -104 -14 -116 Q-20 -120 -26 -116Z', 'url(#dnMetal)', 2.5)}`,
    over: dnL('M12 -118 Q24 -122 30 -112 Q30 -100 22 -98 Q14 -104 12 -118Z', 'url(#dnMetal)', 2.5),
    hair: `${dnN('M-18 -146 Q-20 -170 2 -170 Q22 -170 22 -150 Q16 -160 4 -158 Q-6 -156 -10 -146 Q-12 -140 -18 -146Z', '#5a3418')}${dnFl('M6 -127 Q13 -122 19 -128 Q20 -132 20 -136 Q12 -128 6 -131Z', '#5a3418', .35)}${gem ? dnN('M-19 -150 Q0 -174 22 -150 Q21 -156 2 -162 Q-14 -160 -19 -150Z', 'url(#dnMetal)', 2.5) + dnGem(2, -164, gem) : ''}`,
    brow: '#3a2010', mouth: 'M8 -130 L16 -130.5',
    fr: [22, -84, 42, -76],
    frItem: `<g transform="translate(42 -76) rotate(-8)">${dnWG('M0 -12 V-90', wg, 6)}${dnN('M-4 -14 L-4 -80 L0 -90 L4 -80 L4 -14Z', 'url(#dnMetal)', 2.5)}${dnSt('M0 -18 V-76', '#7a808c', 1.6)}${dnN('M-14 -15 H14 V-9 H-14Z', '#8a6512', 2.5)}${dnN('M-3 -9 H3 V9 H-3Z', '#4a2e16', 2)}${dnCirc(0, 12, 4, 'url(#dnGold)', 2)}</g>`,
    bk: [-26, -88, -16, -80],
    shield: og,
  }),
  // a knight of the light: polished plate, a white tabard with a gold sun, a blue cape, a flanged mace and a kite shield
  paladin: ({sk, trim, gem, wg, og}) => ({
    body: 'url(#dnMetal)', sleeve: '#b8bec8', leg: '#9aa0aa', boot: '#7a808c', glove: '#9aa0aa', armW: 12,
    under: dnL('M-20 -116 Q-34 -60 -40 -2 Q-10 6 10 0 L14 -110Z', '#2a4a8a'),
    body2: `${dnL('M-15 -112 L15 -112 L17 -40 L0 -32 L-17 -40Z', '#f4f0e6')}<g transform="translate(0 -88)">${[0, 45, 90, 135].map(a => dnSt(`M0 0 L${(Math.cos(a * Math.PI / 180) * 11).toFixed(1)} ${(Math.sin(a * Math.PI / 180) * 11).toFixed(1)} M0 0 L${(-Math.cos(a * Math.PI / 180) * 11).toFixed(1)} ${(-Math.sin(a * Math.PI / 180) * 11).toFixed(1)}`, trim, 2.5)).join('')}${dnCirc(0, 0, 5.5, 'url(#dnGold)', 2)}</g>
      ${dnL('M-20 -66 H20 V-58 H-20Z', '#6a4a2a', 2.5)}${dnL('M-27 -118 Q-32 -104 -22 -96 Q-12 -104 -13 -118 Q-20 -122 -27 -118Z', 'url(#dnMetal)', 2.5)}`,
    over: dnL('M12 -120 Q26 -124 32 -112 Q31 -98 22 -96 Q13 -104 12 -120Z', 'url(#dnMetal)', 2.5),
    hair: `${dnN('M-18 -146 Q-21 -171 2 -171 Q24 -171 22 -148 Q18 -160 4 -159 Q-8 -158 -11 -148 Q-12 -138 -16 -136 Q-20 -138 -18 -146Z', '#e8c060')}${gem ? `${dnN('M-20 -152 Q-20 -176 2 -176 Q24 -176 23 -152 L22 -148 Q2 -156 -20 -148Z', 'url(#dnMetal)', 2.5)}${dnGem(2, -168, gem)}` : `${dnSt('M-16 -158 Q2 -168 20 -158', 'url(#dnGold)', 3)}`}`,
    brow: '#a8802a',
    fr: [22, -84, 42, -76],
    frItem: `<g transform="translate(42 -76) rotate(4)">${dnWG('M0 0 V-80', wg, 8)}${dnN('M-3 12 V-52 H3 V12Z', '#6a4a2a', 2)}${dnN('M-4 -52 H4 V-58 H-4Z', '#7a808c', 2)}${[-1, 1].map(s => dnN(`M${s * 3} -58 L${s * 13} -64 L${s * 13} -76 L${s * 3} -82Z`, 'url(#dnMetal)', 2.2)).join('')}${dnN('M-5 -58 L-5 -82 Q0 -88 5 -82 L5 -58Z', 'url(#dnMetal)', 2.2)}${dnCirc(0, -88, 3.5, 'url(#dnGold)', 1.8)}${dnCirc(0, 15, 3.6, 'url(#dnGold)', 2)}</g>`,
    bk: [-26, -88, -16, -80], shield: og, kite: true,
  }),
  // a cutpurse in dark leathers: a hood and mask over the lower face, a red scarf, two daggers held low, pouches
  rogue: ({sk, trim, gem, wg}) => ({
    body: '#3a3446', sleeve: '#2e2a38', leg: '#26222e', boot: '#1e1a24', glove: '#1e1a24',
    body2: `${dnSt('M-16 -114 L14 -64', '#5a3a2a', 4)}${dnSt('M-16 -114 L14 -64', '#000', 1.5, .3)}${dnL('M-20 -66 H20 V-59 H-20Z', '#5a3a2a', 2.5)}${dnL('M-18 -64 H-8 V-52 H-18Z', '#6a4a30', 2)}${dnL('M6 -64 H16 V-54 H6Z', '#6a4a30', 2)}${dnSt('M-12 -90 h8 M-12 -82 h8', '#000', 2, .25)}`,
    collar: dnL('M-14 -122 Q4 -112 20 -122 Q18 -112 10 -108 L-2 -108 Q-12 -112 -14 -122Z', trim),
    hair: '', noEar: true,
    face: `<ellipse cx="6" cy="-147" rx="2.3" ry="2.8" fill="${DN_OL}"/><ellipse cx="15" cy="-147" rx="1.8" ry="2.6" fill="${DN_OL}"/><circle cx="6.7" cy="-148" r=".9" fill="#fff"/>${dnSt('M1 -153 L9 -151 M12 -151 L19 -153', '#1a1420', 2.4)}`,
    hat: `${dnL('M-22 -138 Q-24 -176 2 -176 Q26 -176 24 -146 Q22 -160 6 -160 Q-8 -158 -12 -144 Q-14 -130 -10 -118 Q-22 -122 -22 -138Z', gem ? '#2a2634' : '#2a2634')}${dnL('M-4 -140 Q8 -142 22 -140 Q24 -128 14 -121 Q2 -119 -6 -126Z', '#2a2634', 2.5)}${dnSt('M0 -136 Q10 -137 21 -136', '#000', 1.5, .4)}${dnGem(-10, -158, gem)}`,
    fr: [24, -84, 42, -74], bk: [-28, -86, -34, -64],
    frItem: `<g transform="translate(42 -74) rotate(205)">${dnWG('M0 8 V44', wg, 5)}${dnN('M-3 8 L-3 38 L0 48 L3 38 L3 8Z', 'url(#dnMetal)', 2.2)}${dnN('M-8 4 H8 V9 H-8Z', '#5a4a3a', 2)}${dnN('M-2.5 -8 H2.5 V4 H-2.5Z', '#3a2a1e', 1.8)}</g>`,
    bkItem: `<g transform="translate(-34 -64) rotate(160)">${dnN('M-3 8 L-3 36 L0 45 L3 36 L3 8Z', 'url(#dnMetal)', 2.2)}${dnN('M-8 4 H8 V9 H-8Z', '#5a4a3a', 2)}${dnN('M-2.5 -8 H2.5 V4 H-2.5Z', '#3a2a1e', 1.8)}</g>`,
  }),
  // a woodland scout: a long green hooded cloak, leather jerkin and bracers, a quiver on the back, a tall longbow
  ranger: ({sk, trim, gem, wg, og}) => ({
    body: '#6a4a2a', sleeve: '#4a6a3a', leg: '#4a4232', boot: '#5a3a22', glove: '#6a4a2a', cuff: '#6a4a2a',
    under: `${dnL('M-22 -122 Q-36 -70 -38 -8 Q-14 -2 4 -6 L10 -116Z', '#3e6a36')}<g transform="translate(-18 -92) rotate(-18)">${dnL('M-7 -34 H7 V24 H-7Z', og || '#7a4a26', 2.5)}${dnSt('M-7 -26 H7 M-7 16 H7', '#4a2e16', 2)}${[-4, 0, 4].map(x => dnN(`M${x} -34 L${x - 3} -50 L${x} -46 L${x + 3} -50Z`, '#e8e0c8', 1.6)).join('')}</g>`,
    body2: `${dnSt('M-18 -112 L16 -66', '#3a2a16', 3.5)}${dnL('M-20 -66 H20 V-59 H-20Z', '#3a2a16', 2.5)}${dnN('M-3 -66 H5 V-58 H-3Z', '#a8a090', 1.8)}${dnSt('M-10 -100 L-4 -96 M4 -104 L10 -100', '#3a2a16', 1.8, .7)}${dnL('M-19 -62 L-22 -40 H22 L19 -62Z', '#6a4a2a')}`,
    hat: `${dnL('M-24 -134 Q-26 -178 2 -178 Q28 -178 25 -146 Q22 -162 6 -162 Q-8 -160 -12 -146 Q-14 -132 -8 -116 Q-24 -118 -24 -134Z', '#3e6a36')}${dnSt('M-20 -140 Q-16 -126 -8 -118', '#000', 2, .25)}${dnGem(-12, -160, gem)}`,
    hair: dnFl('M-4 -160 Q10 -164 22 -154 Q14 -156 6 -152 Q0 -150 -4 -160Z', '#6a3a1a'), noEar: true,
    brow: '#4a2a12',
    fr: [37, -104, 56, -97], itemFront: true,
    frItem: `<g transform="translate(56 -97)">${dnWG('M-17 -70 Q17 0 -17 70', wg, 5)}${dnSt('M-17 -72 Q19 0 -17 72', DN_OL, 8)}${dnSt('M-17 -72 Q19 0 -17 72', '#7a4a26', 4.5)}${dnSt('M-17 -72 L-46 0 L-17 72', '#e8e0d0', 1.4)}${dnSt('M-46 0 L40 0', DN_OL, 4.5)}${dnSt('M-46 0 L40 0', '#a8743f', 2.4)}${dnN('M40 -5 L52 0 L40 5Z', 'url(#dnMetal)', 1.8)}${dnN('M-40 -5 L-50 -9 L-48 0 L-50 9 L-40 5Z', '#e8e0c8', 1.6)}</g>`,
    bk: [-24, -100, 10, -97],
  }),
  // a scholar of the arcane: a deep blue robe with gold stars at the hem, a tall hat, a long white beard, a crystal staff
  wizard: ({sk, trim, gem, wg, og}) => ({
    robe: 1, body: '#2e3e9a', sleeve: '#33449e', armW: 13,
    body2: `${dnSt('M-31 -4 Q2 3 33 -4', trim, 4)}${[[-20, -16], [-4, -12], [14, -14], [-12, -34], [8, -40], [20, -28]].map(([x, y]) => `<path d="M${x} ${y - 5} L${x + 1.5} ${y - 1.5} L${x + 5} ${y} L${x + 1.5} ${y + 1.5} L${x} ${y + 5} L${x - 1.5} ${y + 1.5} L${x - 5} ${y} L${x - 1.5} ${y - 1.5}Z" fill="${trim}" opacity=".85"/>`).join('')}
      ${dnL('M-22 -70 H22 V-62 H-22Z', '#6a3a8a', 2.5)}<g transform="translate(-20 -62) rotate(-8)">${dnL('M-8 0 H8 V16 H-8Z', og || '#7a2a2a', 2.2)}${dnSt('M-5 3 H5', '#e8d8a8', 1.5)}</g>`,
    hair: `${dnL('M-14 -138 Q-16 -116 -4 -96 Q4 -84 10 -78 Q12 -94 20 -104 Q22 -120 20 -134 Q14 -126 6 -126 Q-6 -126 -14 -138Z', '#eeeae4', 2.5)}${dnSt('M2 -118 Q6 -104 8 -90 M12 -120 Q14 -110 14 -100', '#b8b4ae', 1.6)}${dnN('M2 -132 Q10 -136 20 -132 Q14 -128 8 -129Z', '#e4e0da', 1.8)}${dnN('M-18 -150 Q-24 -138 -18 -124 Q-12 -134 -12 -146Z', '#eeeae4', 2)}`,
    mouth: '', brow: '#c8c4be',
    hat: `${dnL('M-30 -150 Q2 -160 34 -150 Q34 -144 2 -146 Q-30 -144 -30 -150Z', '#2a3890')}${dnL('M-18 -152 Q-10 -186 8 -206 Q16 -214 26 -210 Q14 -200 14 -184 Q16 -166 22 -152 Q2 -158 -18 -152Z', '#2e3e9a')}${dnSt('M-17 -156 Q2 -162 22 -156', trim, 3.5)}${dnGem(4, -158, gem)}<path d="M2 -180 l2 4 l4 1 l-3 3 l1 4 l-4 -2 l-4 2 l1 -4 l-3 -3 l4 -1Z" fill="${trim}"/>`,
    fr: [24, -88, 40, -96],
    frItem: `<g transform="translate(40 -96)">${dnN('M-3 -60 V96 H3 V-60Z', '#5a3a1e', 2)}${dnSt('M-3 -40 H3 M-3 -20 H3', '#3a2412', 1.5)}${dnN('M-6 -60 Q-12 -72 -6 -80 M6 -60 Q12 -72 6 -80', 'none', 2.5)}<circle cy="-78" r="22" fill="${wg || '#6ad0ff'}" opacity=".14"/><circle cy="-78" r="14" fill="url(#dnGlow)"/>${dnN('M0 -94 L9 -80 L0 -64 L-9 -80Z', wg || '#7ad8ff', 2.5)}${dnFl('M0 -94 L4 -80 L0 -66Z', '#fff', .45)}</g>`,
    bk: [-30, -92, -36, -110], top: `<circle cx="-36" cy="-121" r="12" fill="${wg || '#6ad0ff'}" opacity=".22"/><circle cx="-36" cy="-121" r="5" fill="url(#dnGlow)"/>`,
  }),
  // a priestess of a warm sun faith: white and gold vestments, a hooded coif, a holy book on a chain, a gold mace
  cleric: ({sk, trim, gem, wg, og}) => ({
    robe: 1, body: '#f2ead8', sleeve: '#e8dfc8', armW: 12,
    body2: `${dnL('M-10 -114 L10 -114 L13 -2 L-11 -2Z', '#c9a24a', 2.5)}${dnSt('M1 -108 V-8', '#f8f0d8', 2)}<g transform="translate(1 -84)">${dnSt('M0 -9 V9 M-6 -3 H6', '#7a2a2a', 3.5)}</g>${dnSt('M-31 -4 Q2 3 33 -4', trim, 4)}
      ${dnL('M-22 -70 H22 V-63 H-22Z', '#8a2a2a', 2.5)}<g transform="translate(-22 -56)">${dnSt('M4 -8 L0 2', '#c9a24a', 1.6)}${dnL('M-8 0 H8 V18 H-8Z', og || '#7a2a2a', 2.2)}${dnSt('M-4 9 H4 M0 4 V14', '#e8b93a', 1.6)}</g>`,
    hat: `${dnL('M-22 -132 Q-24 -176 2 -176 Q28 -176 25 -144 Q22 -160 6 -161 Q-8 -160 -12 -146 Q-13 -134 -10 -122 Q-22 -122 -22 -132Z', '#f4eee0')}${dnSt('M-12 -146 Q-6 -164 8 -164 Q20 -164 24 -150', '#c9a24a', 3)}${dnGem(2, -170, gem)}`,
    collar: dnL('M-16 -122 Q2 -110 22 -122 L20 -114 Q2 -104 -14 -114Z', '#c9a24a', 2.5),
    noEar: true, brow: '#2a1a10',
    fr: [22, -86, 40, -78],
    frItem: `<g transform="translate(40 -78) rotate(8)">${dnWG('M0 0 V-58', wg, 8)}${dnN('M-3 12 V-44 H3 V12Z', '#5a3a1e', 2)}${dnN('M-9 -44 H9 L8 -58 Q0 -66 -8 -58Z', 'url(#dnGold)', 2.5)}${dnSt('M-4 -46 V-58 M4 -46 V-58', '#a8741a', 1.5)}${dnCirc(0, 15, 3.5, 'url(#dnGold)', 2)}</g>`,
    bk: [-26, -86, -27, -62],
  }),
  // a keeper of the deep wood: layered robes of moss and bark, a leaf mantle, an antler crown, a twisted living staff
  druid: ({sk, trim, gem, wg, og}) => ({
    robe: 1, body: '#5a7a3a', sleeve: '#6a5a3a', armW: 12,
    body2: `${dnL('M-26 -40 Q-10 -30 2 -38 Q18 -30 30 -40 L33 -2 Q2 5 -31 -2Z', '#6a5a3a')}${[-24, -12, 0, 12, 24].map(x => dnN(`M${x} -40 q4 10 0 14 q-4 -6 0 -14Z`, '#4a6a2a', 1.6)).join('')}
      ${dnSt('M-22 -70 Q0 -62 22 -70', '#7a5a2a', 5)}${[-14, -4, 6, 16].map((x, i) => dnCirc(x, -66 + (i % 2), 3, ['#c98f55', '#8ab04a', '#e8d8a8', '#c98f55'][i], 1.5)).join('')}`,
    collar: `${[-18, -8, 2, 12, 20].map((x, i) => dnN(`M${x} -120 q${i % 2 ? 8 : -6} 10 ${i % 2 ? 2 : -2} 18 q-6 -8 -2 -18Z`, i % 2 ? '#5a8a3a' : '#7aa04a', 1.8)).join('')}`,
    hair: `${dnL('M-18 -146 Q-22 -172 2 -172 Q24 -172 22 -148 Q16 -160 2 -158 Q-8 -156 -12 -144 Q-14 -120 -16 -108 Q-22 -116 -20 -130Z', '#8a4a22')}${dnSt('M-16 -132 Q-18 -118 -16 -108', '#5a2e12', 1.6)}`,
    hat: `${dnSt('M-8 -164 Q-16 -180 -26 -188 M-17 -177 L-28 -176 M-22 -183 L-24 -196 M12 -164 Q22 -180 30 -190 M22 -177 L34 -176 M26 -184 L26 -198', DN_OL, 7.5)}${dnSt('M-8 -164 Q-16 -180 -26 -188 M-17 -177 L-28 -176 M-22 -183 L-24 -196 M12 -164 Q22 -180 30 -190 M22 -177 L34 -176 M26 -184 L26 -198', '#c8b48a', 4)}${dnSt('M-16 -160 Q2 -170 22 -160', '#4a6a2a', 4)}${dnGem(2, -166, gem)}${dnN('M-6 -166 q-6 -6 -2 -12 q6 4 2 12Z M10 -166 q6 -6 2 -12 q-6 4 -2 12Z', '#7ab04a', 1.6)}`,
    brow: '#5a2e12',
    fr: [24, -90, 40, -98],
    frItem: `<g transform="translate(40 -98)">${dnWG('M0 -70 Q8 -20 -2 98', wg, 6)}${dnSt('M0 -64 Q6 -20 -2 98', DN_OL, 10)}${dnSt('M0 -64 Q6 -20 -2 98', '#6a4522', 6)}${dnSt('M0 -64 Q-10 -78 2 -92 Q14 -82 4 -66', DN_OL, 7)}${dnSt('M0 -64 Q-10 -78 2 -92 Q14 -82 4 -66', '#6a4522', 3.5)}<circle cx="2" cy="-78" r="6" fill="${wg || '#9aff7a'}" opacity=".9"/><circle cx="2" cy="-78" r="16" fill="${wg || '#9aff7a'}" opacity=".2"/>${dnN('M-2 -40 q-14 -4 -16 -14 q12 0 16 14Z M3 -20 q14 -4 16 -14 q-12 0 -16 14Z', '#6aa03a', 1.8)}</g>`,
    bk: [-26, -86, -27, -62],
  }),
  // a pale scholar of the grave: a black robe with violet lining, a high collar, a deep hood, a skull staff, soul wisps
  necro: ({sk, trim, gem, wg, og}) => ({
    robe: 1, body: '#1e1a28', sleeve: '#241e30', armW: 13,
    under: dnL('M-22 -122 Q-36 -60 -36 -2 Q-10 4 8 -2 L10 -116Z', '#3a1e4a'),
    body2: `${dnL('M-8 -114 L8 -114 L12 -2 L-10 -2Z', '#4a2a5a', 2.2)}${dnSt('M-31 -4 Q2 3 33 -4', trim === '#c9a24a' ? '#7a4a9a' : trim, 4)}${dnL('M-22 -70 H22 V-63 H-22Z', '#3a2a3a', 2.5)}<g transform="translate(-18 -58)">${dnN('M-7 0 Q-7 -8 0 -8 Q7 -8 7 0 L5 6 H-5Z', og || '#e8e4dc', 2)}<circle cx="-2.5" cy="-1" r="1.6" fill="${DN_OL}"/><circle cx="2.5" cy="-1" r="1.6" fill="${DN_OL}"/></g>`,
    collar: dnL('M-20 -116 L-26 -140 Q-14 -128 -6 -124 L10 -124 Q18 -128 26 -140 L22 -116Z', '#2a2236'),
    hat: `${dnL('M-24 -134 Q-26 -180 2 -180 Q30 -180 27 -146 Q24 -162 6 -163 Q-8 -162 -13 -146 Q-15 -132 -11 -120 Q-24 -122 -24 -134Z', '#1a1622')}${dnSt('M-12 -146 Q-6 -162 8 -163 Q22 -162 26 -148', '#4a2a5a', 2.5)}${dnGem(2, -172, gem)}`,
    face: `<ellipse cx="5" cy="-145" rx="2.4" ry="3" fill="#2a8a6a"/><ellipse cx="14.5" cy="-145" rx="1.9" ry="2.8" fill="#2a8a6a"/><circle cx="5" cy="-145" r="5" fill="#6affc0" opacity=".25"/><circle cx="14.5" cy="-145" r="4" fill="#6affc0" opacity=".25"/>${dnSt('M1 -150 Q5 -152 9 -150 M12 -150 Q15 -152 18 -150', '#3a2a4a', 2.2)}${dnSt('M2 -140 Q5 -138 8 -140 M11 -140 Q14 -138 17 -140', '#8a7aa0', 1.4)}${dnSt('M20 -143 Q23 -138 19 -136', DN_OL, 2)}${dnSt('M9 -130 L16 -130.5', DN_OL, 2)}`,
    noEar: true,
    fr: [24, -90, 40, -98],
    frItem: `<g transform="translate(40 -98)">${dnN('M-2.5 -60 V98 H2.5 V-60Z', '#2a2230', 2)}${dnWG('M0 -66 Q-30 -88 -48 -66', wg, 6)}${dnN('M2 -62 Q-24 -92 -54 -66 Q-28 -80 0 -56Z', 'url(#dnMetal)', 2.2)}${dnN('M-9 -60 Q-9 -76 0 -76 Q9 -76 9 -60 L6 -52 H-6Z', '#e8e4dc', 2.5)}<circle cx="-3.5" cy="-63" r="2.6" fill="${DN_OL}"/><circle cx="3.5" cy="-63" r="2.6" fill="${DN_OL}"/><circle cx="-3.5" cy="-63" r="1.2" fill="#6affc0"/><circle cx="3.5" cy="-63" r="1.2" fill="#6affc0"/>${dnSt('M-3 -55 V-52 M0 -55 V-52 M3 -55 V-52', DN_OL, 1.3)}</g>
      <g class="dn-wisp"><circle cx="54" cy="-40" r="3.5" fill="#6affc0" opacity=".6"/><circle cx="54" cy="-40" r="9" fill="#6affc0" opacity=".15"/></g>`,
    top: `<g class="dn-wisp"><circle cx="-40" cy="-122" r="6" fill="#6affc0" opacity=".8"/><circle cx="-40" cy="-122" r="14" fill="#6affc0" opacity=".2"/><path d="M-44 -116 Q-40 -108 -36 -116" stroke="#6affc0" stroke-width="2" fill="none" opacity=".6"/></g>`,
    bk: [-30, -92, -38, -108],
  }),
  // a travelling minstrel: a feathered cap, a slashed red-and-gold doublet, a short cape over one shoulder, a lute
  bard: ({sk, trim, gem, wg, og}) => ({
    body: '#a8322d', sleeve: '#e8b93a', leg: '#2a3a6a', boot: '#6a3a1e', armW: 13,
    under: dnL('M-22 -120 Q-34 -90 -32 -56 Q-18 -60 -6 -58 L4 -116Z', '#2a4a7a'),
    body2: `${[-12, 0, 12].map(x => dnFl(`M${x - 2} -110 Q${x} -96 ${x - 2} -70 H${x + 3} Q${x + 5} -96 ${x + 3} -110Z`, '#e8b93a', .85)).join('')}${dnL('M-20 -66 H20 V-59 H-20Z', '#4a2a1a', 2.5)}${dnN('M-4 -66 H5 V-59 H-4Z', 'url(#dnGold)', 1.8)}${dnL('M-19 -62 L-23 -42 H23 L19 -62Z', '#a8322d')}`,
    collar: dnN('M-14 -120 Q-4 -112 4 -120 Q12 -112 20 -120 Q16 -112 4 -110 Q-8 -110 -14 -120Z', '#f4f0e6', 2),
    hair: `${dnN('M-18 -144 Q-22 -168 2 -168 Q22 -168 22 -150 Q14 -158 2 -156 Q-6 -154 -10 -142 Q-14 -128 -10 -118 Q-22 -126 -18 -144Z', '#c87a2a')}`,
    hat: `${dnL('M-22 -152 Q-20 -172 4 -174 Q26 -174 26 -154 Q2 -162 -22 -152Z', '#a8322d')}${dnSt('M-22 -153 Q2 -162 26 -154', '#e8b93a', 3)}${dnN('M14 -168 Q40 -196 52 -192 Q40 -182 30 -170 Q22 -164 14 -164Z', '#f4f0e6', 2.2)}${dnSt('M18 -166 Q34 -180 46 -188', '#c8c0b0', 1.4)}${dnGem(-4, -162, gem)}`,
    brow: '#7a3a12', mouth: 'M7 -131 Q12 -126 17 -131',
    fr: [30, -88, 45, -106], bk: [-18, -88, 4, -74], itemFront: true,
    frItem: `<g transform="translate(2 -76) rotate(55)">${dnWG('M0 -50 V20', wg, 10)}${dnN('M-3 -24 V-70 H3 V-24Z', '#6a4522', 2)}${dnN('M-5 -70 H5 L4 -82 H-4Z', '#4a2e16', 2)}${dnL('M0 -26 Q-20 -24 -20 2 Q-18 26 0 26 Q18 26 20 2 Q20 -24 0 -26Z', og || '#c98f55')}${dnCirc(0, -4, 5.5, '#3a2412', 2)}${dnSt('M-1.5 -70 V18 M1.5 -70 V18', '#e8e0d0', .9)}${dnN('M-6 16 H6 V20 H-6Z', '#4a2e16', 1.5)}</g>`,
  }),
  // a wandering fist of the mountain temple: saffron robes and a red sash, shaved head, wrapped hands, prayer beads
  monk: ({sk, trim, gem, wg, og}) => ({
    body: '#e08a2a', sleeve: '#e08a2a', leg: '#c87420', boot: '#6a4a2a', glove: '#e8e0d0', armW: 12,
    under: `${dnSt('M-24 -40 L26 -150', DN_OL, 9)}${dnSt('M-24 -40 L26 -150', og || '#8a5a2a', 5)}`,
    body2: `${dnL('M-22 -114 Q-6 -100 2 -62 L-19 -62 L-20 -86 Q-24 -100 -22 -114Z', '#c86a1a', 2.5)}${dnL('M-20 -68 H20 V-58 H-20Z', '#a8322d', 2.5)}${dnL('M10 -60 L16 -36 L8 -34 L4 -58Z', '#a8322d', 2.2)}${dnL('M-19 -60 L-21 -36 H21 L19 -60Z', '#e08a2a')}`,
    collar: `${Array.from({length: 9}, (_, i) => { const a = Math.PI * (.15 + i * .085); return dnCirc((Math.cos(a) * 18).toFixed(1), (-114 + Math.sin(a) * 14).toFixed(1), 2.6, '#6a3a1e', 1.2); }).join('')}`,
    hair: `${dnFl('M-16 -150 Q-12 -164 2 -165 Q16 -165 20 -152 Q8 -160 -4 -158 Q-12 -156 -16 -150Z', '#000', .12)}${gem ? `${dnSt('M-17 -152 Q2 -160 21 -152', '#a8322d', 4)}${dnGem(2, -157, gem)}` : `<circle cx="2" cy="-158" r="1.5" fill="#6a3a1e" opacity=".6"/><circle cx="8" cy="-160" r="1.5" fill="#6a3a1e" opacity=".6"/><circle cx="-4" cy="-157" r="1.5" fill="#6a3a1e" opacity=".6"/>`}`,
    brow: '#2a1408',
    fr: [26, -84, 44, -102], bk: [-10, -84, 14, -102],
    frItem: wg ? `<circle cx="44" cy="-102" r="16" fill="${wg}" opacity=".3"/>` : '',
  }),
};

// a warrior's and a paladin's shield, held on the back arm
function dnShield(cls, c, kite){
  return kite ? `<g transform="translate(-14 -84)">${c ? `<path d="M-20 -26 H20 V2 Q20 20 0 34 Q-20 20 -20 2Z" fill="${c}" opacity=".3" transform="scale(1.18)"/>` : ''}${dnL('M-20 -26 H20 V2 Q20 20 0 34 Q-20 20 -20 2Z', '#f4f0e6')}${dnSt('M-16 -22 H16 V2 Q16 17 0 29 Q-16 17 -16 2Z', '#c9a24a', 2.5)}${dnSt('M0 -20 V26 M-14 -4 H14', '#c9a24a', 4)}</g>`
    : `<g transform="translate(-14 -82)">${c ? `<circle r="34" fill="${c}" opacity=".3"/>` : ''}${dnL('M0 -28 A28 28 0 1 1 0 28 A28 28 0 1 1 0 -28Z', '#9a2e24')}<circle r="22" fill="none" stroke="#c9a24a" stroke-width="3"/>${dnSt('M0 -26 V26 M-26 0 H26', '#6a1e18', 3, .6)}${dnCirc(0, 0, 7, 'url(#dnMetal)', 2.5)}${dnN('M0 -28 A28 28 0 1 1 0 28 A28 28 0 1 1 0 -28Z', 'none', 4)}</g>`;
}
// fold the shields into the warrior and paladin (held in front of the body)
['warrior', 'paladin'].forEach(k => { const f = DN_DRESS[k]; DN_DRESS[k] = a => { const p = f(a); p.bkItem = ''; p.over = (p.over || '') ; p.after = dnShield(k, p.shield, p.kite); return p; }; });

// the druid's shapes
const DN_FORM = {
  bear: () => `<g class="dn-hero dn-h-bear"><ellipse cy="2" rx="62" ry="10" fill="#000" opacity=".18"/>
    ${dnL('M-50 -4 L-46 -40 L-34 -40 L-34 -4Z', '#4a3220')}${dnL('M24 -4 L26 -40 L40 -40 L42 -4Z', '#4a3220')}
    ${dnL('M-62 -40 Q-66 -92 -20 -100 Q30 -108 50 -78 Q60 -60 50 -40 Q10 -30 -62 -40Z', '#5a3c24')}${dnL('M-40 -4 L-36 -44 L-22 -44 L-22 -4Z', '#5a3c24')}${dnL('M32 -4 L34 -46 L48 -46 L50 -4Z', '#5a3c24')}
    ${dnL('M36 -96 Q60 -112 76 -92 Q86 -82 82 -70 Q66 -62 48 -66 Q34 -76 36 -96Z', '#6a4a2c')}${dnN('M70 -80 Q86 -80 88 -72 Q80 -66 70 -68Z', '#8a6a4a', 2)}${dnCirc(86, -74, 3, DN_OL, 1)}
    ${dnCirc(42, -104, 7, '#5a3c24')}${dnCirc(60, -108, 6, '#5a3c24')}<ellipse cx="66" cy="-88" rx="2.4" ry="2.8" fill="#ffd34d"/>${dnSt('M-30 -84 q10 -6 20 0 M-4 -90 q10 -6 20 0', '#3a2414', 2, .5)}</g>`,
  wolf: () => `<g class="dn-hero dn-h-wolf"><ellipse cy="2" rx="58" ry="9" fill="#000" opacity=".18"/>
    ${dnSt('M-46 -54 Q-76 -60 -86 -86', DN_OL, 16)}${dnSt('M-46 -54 Q-76 -60 -86 -86', '#8a8a96', 11)}
    ${dnLimb('M-34 -40 L-38 -2', '#6a6a76', 8)}${dnLimb('M28 -40 L30 -2', '#6a6a76', 8)}
    ${dnL('M-50 -40 Q-54 -74 -16 -76 Q24 -80 40 -64 Q48 -50 38 -38 Q0 -30 -50 -40Z', '#8a8a96')}${dnLimb('M-24 -40 L-26 -2', '#8a8a96', 9)}${dnLimb('M36 -42 L40 -2', '#8a8a96', 9)}
    ${dnL('M30 -74 Q44 -94 62 -86 Q82 -78 88 -68 Q74 -60 56 -60 Q38 -60 30 -74Z', '#9a9aa6')}${dnN('M38 -82 L40 -102 L50 -86Z M48 -86 L54 -104 L60 -86Z', '#8a8a96', 2.2)}<ellipse cx="62" cy="-78" rx="2.2" ry="2.6" fill="#ffd34d"/>${dnCirc(88, -69, 2.6, DN_OL, 1)}${dnSt('M70 -62 L84 -64', DN_OL, 1.6)}</g>`,
  owl: () => `<g class="dn-hero dn-h-owl"><ellipse cy="2" rx="36" ry="8" fill="#000" opacity=".18"/>
    ${dnL('M-30 -50 Q-60 -90 -40 -126 Q-24 -100 -20 -70Z', '#6a5038')}${dnL('M-28 -10 Q-34 -80 0 -94 Q34 -80 28 -10 Q0 0 -28 -10Z', '#8a6a4a')}${dnFl('M-14 -60 Q0 -70 14 -60 Q16 -30 0 -18 Q-16 -30 -14 -60Z', '#c8b08a', .8)}
    ${[-50, -40, -30].map(y => dnSt(`M-8 ${y} l4 3 l4 -3 M2 ${y + 4} l4 3 l4 -3`, '#6a5038', 1.6)).join('')}
    ${dnL('M-26 -84 Q-30 -122 0 -124 Q30 -122 26 -84 Q0 -74 -26 -84Z', '#9a7a56')}${dnN('M-24 -116 L-30 -132 L-14 -120Z M24 -116 L30 -132 L14 -120Z', '#8a6a4a', 2)}
    ${dnCirc(-10, -102, 9, '#f4e8c8', 2)}${dnCirc(10, -102, 9, '#f4e8c8', 2)}${dnCirc(-8, -102, 4.5, '#ffb347', 1.5)}${dnCirc(12, -102, 4.5, '#ffb347', 1.5)}<circle cx="-8" cy="-102" r="2" fill="${DN_OL}"/><circle cx="12" cy="-102" r="2" fill="${DN_OL}"/>${dnN('M0 -96 L5 -90 L0 -84 L-3 -90Z', '#e8b93a', 1.6)}
    ${dnSt('M-10 -4 V4 M10 -4 V4', '#e8b93a', 3)}</g>`,
};

/* ---- the monsters ----
   Each is drawn facing right and flipped to face the hero. f.size scales it; f.crown sets a crown at f.crownY. */
function dnFoe(f){
  dnDefs();
  const OL = DN_OL, c = f.col || '#6a6a72', c2 = f.col2 || '#2a2234', sk = f.skin || c, eye = f.eye || '#ffe08a', k = f.size || 1, wid = f.body === 'dragon' ? 170 : f.body === 'spider' ? 80 : 44;
  const eyes = (x, y, r = 3, gap = 6) => `<circle cx="${x - gap}" cy="${y}" r="${r * 2.4}" fill="${eye}" opacity=".18"/><circle cx="${x + gap}" cy="${y}" r="${r * 2.4}" fill="${eye}" opacity=".18"/>${dnCirc(x - gap, y, r, eye, 1.6)}${dnCirc(x + gap, y, r * .85, eye, 1.6)}<circle cx="${x - gap + r * .3}" cy="${y}" r="${r * .4}" fill="${OL}"/><circle cx="${x + gap + r * .3}" cy="${y}" r="${r * .35}" fill="${OL}"/>`;
  // eyes that suit a monster: an angry almond with a slit or a pinprick, a glow with no pupil, or a beady shine
  const angry = (x, y, w, col, slit) => `<path d="M${x - w} ${y + w * .2} Q${x - w * .1} ${y - w * .8} ${x + w} ${y - w * .35} Q${x + w * .2} ${y + w * .6} ${x - w} ${y + w * .2}Z" fill="${col}" stroke="${OL}" stroke-width="1.5" stroke-linejoin="round"/>${slit ? `<ellipse cx="${x + w * .1}" cy="${y - w * .05}" rx="${w * .16}" ry="${w * .45}" fill="${OL}"/>` : `<circle cx="${x + w * .15}" cy="${y}" r="${w * .26}" fill="${OL}"/>`}`;
  const glowSlit = (x, y, w, col) => `<ellipse cx="${x}" cy="${y}" rx="${w * 1.7}" ry="${w}" fill="${col}" opacity=".22"/><path d="M${x - w} ${y + 1} Q${x} ${y - w * .55} ${x + w} ${y - 1} Q${x} ${y + w * .35} ${x - w} ${y + 1}Z" fill="${col}"/>`;
  const beady = (x, y, r, col) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${col || '#140c10'}" stroke="${OL}" stroke-width="1"/><circle cx="${x - r * .35}" cy="${y - r * .35}" r="${r * .32}" fill="#fff" opacity=".85"/>`;
  // a skull turned a little to the right: cranium, deep sockets with a pinprick of light, a nose hole, a jaw with teeth
  const skull = (cx, cy, col, glow) => `<g transform="translate(${cx} ${cy})">${dnL('M-17 2 Q-20 -22 1 -24 Q21 -24 21 -6 Q21 2 18 6 L17 11 Q11 14 4 13 L-4 12 Q-9 8 -11 4 Q-17 6 -17 2Z', col)}
    ${dnN('M-3 13 L17 11 Q19 18 14 21 L1 21 Q-3 19 -3 13Z', col, 2.2)}${dnSt('M2 13.5 V20 M6 13 V20.5 M10 12.5 V20.5 M14 12 V20', OL, 1.1)}
    <path d="M0 -8 Q5 -13 10 -9 Q11 -3 6 -1 Q0 -1 0 -8Z" fill="#1a1420"/><path d="M12.5 -9 Q17 -12 19.5 -8 Q19.5 -3 15.5 -2 Q12 -2 12.5 -9Z" fill="#1a1420"/>
    <circle cx="5.5" cy="-5" r="5" fill="${glow}" opacity=".2"/><circle cx="5.5" cy="-5" r="1.7" fill="${glow}"/><circle cx="16" cy="-5.5" r="1.4" fill="${glow}"/>
    ${dnN('M15.5 1 L18.5 6 L14 6Z', '#1a1420', 1)}${dnSt('M-8 -16 l5 4 l-2 4', '#000', 1.2, .35)}${dnSt('M-12 4 Q-6 8 -3 12', '#000', 1.4, .3)}</g>`;
  const wep = (x, y, w, rot = 18) => {
    const g = s => `<g transform="translate(${x} ${y}) rotate(${rot})">${s}</g>`;
    if (w === 'blade') return g(`${dnN('M-4 -6 L-4 -66 L0 -76 L4 -66 L4 -6Z', '#a8a49a', 2.5)}${dnSt('M-2 -20 l3 -4 M1 -40 l-3 -3', '#6a5a4a', 1.4)}${dnN('M-12 -8 H12 V-2 H-12Z', '#5a4a3a', 2.2)}${dnN('M-3 -2 H3 V10 H-3Z', '#3a2a1e', 2)}`);
    if (w === 'axe') return g(`${dnN('M-3.5 12 V-78 H3.5 V12Z', '#5a3a1e', 2.2)}${dnL('M3 -76 Q34 -82 34 -50 Q30 -36 3 -44Z', 'url(#dnMetal)', 2.5)}${dnL('M-3 -72 Q-18 -70 -18 -56 Q-12 -50 -3 -52Z', 'url(#dnMetal)', 2.2)}`);
    if (w === 'club') return g(`${dnL('M-5 14 L-9 -40 Q-18 -80 0 -90 Q20 -84 12 -40 L5 14Z', '#7a5230')}${[[-6, -66], [6, -74], [2, -54], [-8, -46]].map(([a, b]) => dnN(`M${a} ${b} l-5 -3 l5 -3Z`, '#c8c0b0', 1.4)).join('')}`);
    if (w === 'staff') return `<g transform="translate(${x} ${y})">${dnN('M-2.5 -62 V86 H2.5 V-62Z', '#2a2230', 2)}${dnN('M-8 -60 Q-12 -74 -4 -80 M8 -60 Q12 -74 4 -80', 'none', 2.5)}<circle cy="-72" r="20" fill="${f.orb || '#a86aff'}" opacity=".22"/>${dnCirc(0, -72, 8, f.orb || '#a86aff', 2.2)}<circle cx="-2.5" cy="-74.5" r="2.5" fill="#fff" opacity=".7"/></g>`;
    return '';
  };
  let crownY = f.crownY || -150;
  const crownAt = () => f.crown ? `<g transform="translate(${f.crownX || 2} ${crownY})">${dnL('M-17 0 L-14 -16 L-7 -6 L0 -20 L7 -6 L14 -16 L17 0Z', 'url(#dnGold)', 2.5)}${dnCirc(0, -4, 2.6, '#e5383b', 1.4)}${dnCirc(-14, -16, 2, '#e8b93a', 1.2)}${dnCirc(14, -16, 2, '#e8b93a', 1.2)}</g>` : '';
  if (f.crown && !f.crownY && (f.kind === 'skel' || f.kind === 'lich')) crownY = -158;
  let b = '';
  const B = f.body;
  if (B === 'blob') b = `<path d="M-46 0 Q-52 -30 -30 -54 Q-6 -76 18 -66 Q48 -54 46 -20 Q46 -6 40 0Z" fill="${c}" opacity=".85" stroke="${OL}" stroke-width="3.5"/>
      <path d="M-46 0 Q-52 -30 -30 -54 Q-6 -76 18 -66 Q48 -54 46 -20 Q46 -6 40 0Z" fill="url(#dnShV)"/>
      ${[[-22, -18, 6], [10, -10, 4], [26, -30, 3], [-8, -40, 3.5]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity=".22"/>`).join('')}
      <path d="M-30 -48 Q-20 -60 -6 -62" stroke="#fff" stroke-width="5" opacity=".45" fill="none" stroke-linecap="round"/>
      <circle cx="-10" cy="-22" r="7" fill="#2a3a1a" opacity=".35"/>${beady(0, -40, 4.8)}${beady(17, -41, 4.2)}${dnSt('M-2 -22 Q8 -14 18 -22', OL, 2.8)}
      <path d="M-40 0 q6 6 12 0 M20 0 q6 6 12 0" fill="${c}" stroke="${OL}" stroke-width="2.5"/>`;
  else if (B === 'rat') b = `${dnSt('M-36 -16 Q-70 -14 -82 -34 Q-88 -44 -80 -50', OL, 7)}${dnSt('M-36 -16 Q-70 -14 -82 -34 Q-88 -44 -80 -50', '#c89a8a', 3.5)}
      ${dnLimb('M-22 -14 L-26 -1', c, 7)}${dnLimb('M18 -14 L22 -1', c, 7)}
      ${dnL('M-42 -18 Q-44 -46 -8 -48 Q24 -50 38 -32 Q44 -20 36 -10 Q0 -2 -42 -18Z', c)}
      ${dnFl('M-30 -40 l6 -8 l4 7 l6 -9 l4 8 l6 -8 l3 8', c2, .6)}${dnSt('M-30 -40 l6 -8 l4 7 l6 -9 l4 8 l6 -8 l3 8', OL, 1.6, .5)}
      ${dnLimb('M-10 -12 L-12 -1', c, 7)}${dnLimb('M28 -14 L34 -1', c, 7)}
      ${dnL('M26 -40 Q44 -48 58 -34 Q68 -28 70 -22 Q56 -16 42 -18 Q28 -22 26 -40Z', c)}${dnCirc(70, -23, 3.2, '#2a1a1a', 1.4)}
      ${dnN('M30 -42 Q28 -58 40 -56 Q44 -48 38 -40Z', '#c89a8a', 2.2)}${beady(52, -33, 2.8)}
      ${dnSt('M62 -24 L78 -28 M62 -22 L78 -20', OL, 1.2, .7)}${dnN('M60 -18 L62 -12 L64 -18Z', '#f4ead2', 1)}`;
  else if (B === 'bat'){
    const wing = s => { const p = `M${s * 10} -78 L${s * 34} -100 L${s * 62} -108 L${s * 86} -96 Q${s * 78} -84 ${s * 80} -72 Q${s * 68} -78 ${s * 60} -66 Q${s * 50} -76 ${s * 40} -62 Q${s * 30} -72 ${s * 14} -60Z`;
      return `${dnL(p, c2)}${dnSt(`M${s * 34} -100 L${s * 80} -72 M${s * 34} -100 L${s * 60} -66 M${s * 34} -100 L${s * 40} -62`, '#000', 1.6, .35)}${dnSt(`M${s * 10} -78 L${s * 34} -100 L${s * 62} -108 L${s * 86} -96`, OL, 3)}`; };
    b = `<g class="dn-float"><g class="dn-flap">${wing(-1)}${wing(1)}</g>
      ${dnL('M-14 -70 Q-16 -92 0 -94 Q16 -92 14 -70 Q12 -50 0 -48 Q-12 -50 -14 -70Z', c)}${dnFl('M-8 -66 Q0 -60 8 -66 Q6 -52 0 -50 Q-6 -52 -8 -66Z', '#8a7a9a', .5)}
      ${dnN('M-11 -88 L-18 -110 L-3 -92Z M11 -88 L18 -110 L3 -92Z', c, 2.4)}${dnFl('M-9 -90 L-14 -103 L-5 -92Z M9 -90 L14 -103 L5 -92Z', '#c89aaa', .7)}
      ${beady(-5, -80, 2.9, '#b81818')}${beady(6, -80, 2.6, '#b81818')}${dnN('M-3 -72 Q0 -69 3 -72', 'none', 1.6)}${dnN('M-5 -68 L-3 -62 L-1 -68Z M1 -68 L3 -62 L5 -68Z', '#f4ead2', 1)}
      ${dnSt('M-6 -48 L-8 -38 M6 -48 L8 -38', OL, 2.4)}${dnSt('M-8 -38 l-3 3 M-8 -38 l2 4 M8 -38 l-2 4 M8 -38 l3 3', OL, 1.6)}</g>`;
  }
  else if (B === 'spider'){
    const leg = (rx, ry, fx, kx, ky, col, w) => { const d = `M${rx} ${ry} L${kx} ${ky} L${fx} 0`; return `${dnSt(d, OL, w + 3.5)}${dnSt(d, col, w)}${dnCirc(fx, 0, w * .55, col, 1.4)}`; };
    // legs grow from the middle body in pairs, the far four behind it, the near four in front
    const far = [[14, 76, 52, -84], [10, 44, 30, -94], [6, -36, -14, -92], [2, -76, -44, -78]].map(([rx, fx, kx, ky]) => leg(rx, -40, fx, kx, ky, c2, 4)).join('');
    const near = [[16, 98, 66, -72], [12, 60, 40, -84], [8, -20, -8, -84], [4, -62, -36, -70]].map(([rx, fx, kx, ky]) => leg(rx, -32, fx, kx, ky, c, 4.6)).join('');
    b = `${far}${dnL('M-64 -40 Q-66 -76 -30 -78 Q0 -78 2 -48 Q0 -18 -32 -16 Q-62 -16 -64 -40Z', c2)}
      ${dnN('M-44 -62 L-34 -50 L-24 -62 L-34 -68Z', f.mark || '#a8322d', 2)}${dnSt('M-54 -50 Q-34 -40 -14 -50 M-56 -34 Q-34 -26 -14 -34', '#000', 2, .2)}
      ${dnL('M-4 -40 Q-4 -56 10 -56 Q24 -56 24 -40 Q24 -26 10 -26 Q-4 -26 -4 -40Z', c)}${near}
      ${dnL('M20 -42 Q22 -54 32 -53 Q42 -52 42 -42 Q42 -32 32 -31 Q22 -31 20 -42Z', c)}
      ${[[30, -47, 2.4], [36, -46, 2.2], [27, -42, 1.6], [33, -41, 1.6], [38, -41, 1.4]].map(([x, y, r]) => beady(x, y, r, eye === '#ffe08a' ? '#8a1a1a' : eye)).join('')}
      ${dnN('M36 -33 Q42 -28 39 -20 L35 -26Z M28 -33 Q24 -27 28 -20 L31 -26Z', '#3a2a2a', 1.8)}`;
  }
  else if (B === 'wraith'){
    const ban = f.ghost === 'banshee', glow = eye;
    const shroud = 'M-22 -122 Q-36 -80 -34 -44 Q-36 -20 -26 -6 Q-20 -18 -14 -2 Q-6 -20 2 -6 Q10 -22 16 -8 Q24 -24 30 -12 Q36 -40 32 -80 Q28 -112 22 -122 Q0 -132 -22 -122Z';
    const claw = (x, y, a) => [0, 1, 2].map(k => dnSt(`M${x} ${y} l${(Math.cos(a + (k - 1) * .35) * 13).toFixed(1)} ${(Math.sin(a + (k - 1) * .35) * 13).toFixed(1)}`, '#e8e4f0', 2.4)).join('');
    const farArm = `${dnSt(ban ? 'M16 -112 L34 -134 L46 -152' : 'M16 -112 L40 -106 L58 -114', OL, 10)}${dnSt(ban ? 'M16 -112 L34 -134 L46 -152' : 'M16 -112 L40 -106 L58 -114', c, 6.5)}${ban ? claw(46, -152, -1.3) : claw(58, -114, -.2)}`;
    const nearArm = `${dnSt(ban ? 'M-16 -110 L-30 -134 L-38 -154' : 'M-14 -108 L4 -86 L34 -82', OL, 11)}${dnSt(ban ? 'M-16 -110 L-30 -134 L-38 -154' : 'M-14 -108 L4 -86 L34 -82', c, 7.5)}${ban ? claw(-38, -154, -1.9) : claw(34, -82, .1)}`;
    const head = ban
      ? `${dnL('M8 -170 Q-30 -170 -50 -130 Q-64 -100 -78 -70 Q-56 -86 -48 -100 Q-46 -76 -60 -50 Q-34 -72 -30 -104 Q-20 -120 -14 -120Z', '#e8eef8', 2.5)}${dnSt('M-20 -150 Q-44 -120 -62 -70 M-4 -160 Q-36 -130 -48 -96', '#b8c4d8', 2, .8)}
        ${dnL('M-12 -142 Q-12 -166 6 -166 Q24 -166 24 -144 Q24 -128 14 -122 Q4 -118 -4 -124 Q-12 -130 -12 -142Z', '#dfe6f2')}
        <ellipse cx="4" cy="-146" rx="4" ry="5" fill="#1a1428"/><ellipse cx="15" cy="-146" rx="3.4" ry="4.6" fill="#1a1428"/><circle cx="4" cy="-146" r="1.8" fill="${glow}"/><circle cx="15" cy="-146" r="1.5" fill="${glow}"/>
        <ellipse cx="11" cy="-131" rx="4" ry="6" fill="#1a1428"/>${dnSt('M-8 -150 Q-2 -154 6 -151 M11 -151 Q16 -154 21 -150', '#9aa8c0', 1.6)}`
      : `${dnL('M-26 -116 Q-32 -168 2 -172 Q34 -170 30 -116 Q16 -126 2 -126 Q-12 -126 -26 -116Z', c)}${dnL('M-8 -150 Q-8 -164 8 -164 Q24 -162 22 -146 Q22 -126 8 -122 Q-8 -124 -8 -150Z', '#0c0912', 2.5)}
        <circle cx="4" cy="-146" r="9" fill="${glow}" opacity=".22"/><circle cx="15" cy="-146" r="8" fill="${glow}" opacity=".22"/>${dnCirc(4, -146, 2.8, glow, 1)}${dnCirc(15, -146, 2.4, glow, 1)}
        ${dnSt('M-22 -120 Q-12 -100 -14 -80 M24 -120 Q22 -100 26 -86', '#000', 2, .25)}`;
    b = `<g class="dn-float"><ellipse cx="0" cy="-70" rx="56" ry="84" fill="${glow}" opacity=".08"/>${farArm}
      <path d="${shroud}" fill="${c}" opacity=".9" stroke="${OL}" stroke-width="3" stroke-linejoin="round"/><path d="${shroud}" fill="url(#dnShV)"/>
      ${dnSt('M-20 -90 Q-6 -80 10 -86 M-24 -56 Q-8 -48 14 -54 M-18 -30 Q-2 -24 18 -28', '#000', 2, .18)}${dnSt('M-24 -40 q-14 8 -10 22 M30 -40 q12 10 6 26', c, 4, .5)}
      ${head}${nearArm}</g>`;
  }
  else if (B === 'dragon'){
    // a dragon side on, facing right: tail curling behind, four clawed legs, a long neck rising to a horned head with
    // its jaw open, and two great wings held up (the far one behind the body, the near one over the shoulder)
    const belly = '#e8b06a', wingC = c2, memb = '#8a2a22';
    const claw = (x, y) => [0, 1, 2].map(i => dnN(`M${x - 8 + i * 8} ${y} l4 6 l4 -6Z`, '#f4ead2', 1.4)).join('');
    const wingP = (sx, sy, ex, ey, tips) => {
      const memD = `M${sx} ${sy} L${ex} ${ey} ` + tips.map(([tx, ty], i) => { const nx = i + 1 < tips.length ? tips[i + 1] : [sx - 30, sy + 30]; return `L${tx} ${ty} Q${(tx + nx[0]) / 2 + 14} ${(ty + nx[1]) / 2 + 22} ${nx[0]} ${nx[1]}`; }).join(' ') + 'Z';
      return `${dnN(memD, memb, 3)}<path d="${memD}" fill="url(#dnShV)"/>${tips.map(([tx, ty]) => `${dnSt(`M${ex} ${ey} L${tx} ${ty}`, OL, 6)}${dnSt(`M${ex} ${ey} L${tx} ${ty}`, wingC, 3)}`).join('')}${dnSt(`M${sx} ${sy} L${ex} ${ey}`, OL, 11)}${dnSt(`M${sx} ${sy} L${ex} ${ey}`, wingC, 7)}${dnN(`M${ex - 3} ${ey} l-4 -12 l9 6Z`, '#f4ead2', 1.4)}`;
    };
    const farWing = wingP(-20, -150, -70, -300, [[-210, -268], [-200, -200], [-150, -160]]);
    const nearWing = wingP(10, -148, -30, -316, [[-180, -320], [-196, -246], [-150, -186], [-90, -150]]);
    const tail = `${dnL('M-96 -84 Q-170 -70 -210 -40 Q-246 -12 -262 -40 Q-270 -60 -252 -74 Q-250 -54 -236 -44 Q-206 -36 -170 -60 Q-130 -88 -96 -112Z', c)}${dnN('M-258 -70 L-286 -86 L-270 -56 L-292 -48 L-262 -40Z', wingC, 2.4)}`;
    const leg = (hip, knee, foot, col, w) => `${dnSt(`M${hip[0]} ${hip[1]} L${knee[0]} ${knee[1]} L${foot[0]} ${foot[1]}`, OL, w + 5)}${dnSt(`M${hip[0]} ${hip[1]} L${knee[0]} ${knee[1]} L${foot[0]} ${foot[1]}`, col, w)}${dnN(`M${foot[0] - 14} ${foot[1] + 2} Q${foot[0]} ${foot[1] - 10} ${foot[0] + 16} ${foot[1] + 2}Z`, col, 2.5)}${claw(foot[0] + 2, foot[1] + 2)}`;
    const body = 'M-112 -76 Q-114 -150 -24 -156 Q66 -160 98 -120 Q118 -90 96 -54 Q40 -30 -40 -36 Q-106 -42 -112 -76Z';
    const neck = 'M60 -136 Q78 -196 110 -228 Q132 -252 156 -262 L180 -240 Q154 -226 138 -200 Q116 -166 108 -108Z';
    const head = `${dnL('M146 -262 Q148 -294 182 -298 Q212 -298 228 -284 L266 -274 Q276 -270 272 -260 L236 -254 Q216 -242 190 -240 Q162 -240 146 -262Z', c)}
      ${dnL('M192 -246 L262 -254 Q264 -240 252 -234 L204 -226 Q188 -230 192 -246Z', c)}${dnN('M196 -244 L258 -252 L250 -238 L204 -230Z', '#5a1410', 1.6)}
      ${[0, 1, 2, 3, 4].map(i => dnN(`M${204 + i * 11} ${-253 + i * .4} l3 7 l3 -7Z`, '#f4ead2', 1)).join('')}${[0, 1, 2, 3].map(i => dnN(`M${210 + i * 11} ${-230 - i * 1.6} l3 -6 l3 6Z`, '#f4ead2', 1)).join('')}
      ${dnL('M164 -286 Q130 -300 104 -328 Q130 -318 150 -312 Q130 -324 118 -346 Q150 -330 176 -294Z', '#e8dcc0', 2.5)}
      ${dnN('M186 -296 L194 -312 L200 -296Z M204 -296 L212 -308 L216 -292Z', wingC, 2)}
      ${dnN('M188 -282 Q200 -292 214 -284 L212 -278 Q200 -284 190 -277Z', '#3a0e0c', 1.4)}${angry(201, -276, 6, eye, true)}
      ${dnCirc(262, -268, 2.2, OL, 1)}<path class="dn-smoke" d="M272 -270 q16 -10 10 -26 q-6 -12 8 -22" stroke="#8a8aa0" stroke-width="5" fill="none" opacity=".3" stroke-linecap="round"/>`;
    b = `${farWing}${tail}${leg([-70, -70], [-96, -36], [-74, -6], wingC, 18)}${leg([66, -76], [82, -38], [94, -6], wingC, 15)}
      ${dnL(body, c)}${dnFl('M-96 -52 Q-30 -30 90 -52 Q100 -66 96 -76 Q-20 -54 -100 -70Z', belly, .9)}${[-80, -56, -32, -8, 16, 40, 64].map(x => dnSt(`M${x} ${-48 + Math.abs(x) * .03} l3 -16`, '#a8741a', 1.6, .6)).join('')}
      ${[-96, -70, -44, -18, 8, 34].map((x, i) => dnN(`M${x} ${-150 - (i % 2) * 3} l10 -18 l10 16Z`, wingC, 2)).join('')}
      ${dnL(neck, c)}${dnFl('M74 -130 Q90 -180 118 -214 L132 -204 Q110 -170 100 -116Z', belly, .85)}${[0, 1, 2, 3].map(i => dnN(`M${84 + i * 18} ${-196 - i * 18} l12 -12 l4 14Z`, wingC, 1.8)).join('')}
      ${head}
      ${leg([-58, -76], [-88, -34], [-62, 0], c, 20)}${leg([72, -80], [92, -36], [104, 0], c, 16)}
      ${nearWing}`;
  }
  else {   // the humanoids
    const kd = f.kind, bone = kd === 'skel' || kd === 'lich';
    const bn = '#e8e2d2', bnD = '#b8b0a0';
    if (kd === 'skel'){
      b = `${dnLimb('M14 -114 L20 -90 L38 -80', bn, 5.5)}${wep(38, -84, f.wep)}${dnCirc(38, -80, 5, bnD, 2)}${dnLimb('M8 -66 L12 -36 L16 -4', bn, 6)}${dnN('M10 -4 h12 l2 4 h-14Z', bnD, 2)}${dnLimb('M-6 -66 L-10 -36 L-14 -4', bn, 6)}${dnN('M-22 -4 h12 v4 h-14Z', bnD, 2)}
        ${dnN('M-16 -70 Q0 -60 16 -70 L14 -58 Q0 -52 -14 -58Z', bn, 2.5)}${f.helm ? dnL('M-20 -66 L-24 -40 H24 L20 -66Z', '#5a4a3a') : dnN('M-18 -64 L-14 -44 L-4 -50 L2 -40 L8 -52 L16 -46 L18 -64Z', '#5a4a3a', 2.2)}
        ${dnSt('M0 -66 V-118', OL, 7)}${dnSt('M0 -66 V-118', bn, 4)}${[-112, -102, -92, -82].map((y, i) => `${dnSt(`M-${17 - i} ${y + 4} Q0 ${y - 4} ${17 - i} ${y + 4}`, OL, 6)}${dnSt(`M-${17 - i} ${y + 4} Q0 ${y - 4} ${17 - i} ${y + 4}`, bn, 3)}`).join('')}
        
        ${skull(4, -138, bn, eye)}
        ${f.helm ? `${dnL('M-18 -142 Q-18 -168 4 -168 Q24 -168 24 -142 L18 -144 Q4 -152 -12 -144Z', f.helm)}${dnSt('M-16 -150 H22', '#000', 2, .3)}${dnN('M2 -168 L0 -184 L8 -168Z', '#a8322d', 2)}` : ''}
        ${dnLimb('M-14 -114 L-24 -90 L-22 -66', bn, 5.5)}${dnCirc(-22, -64, 5, bnD, 2)}`;
    } else if (kd === 'lich'){
      b = `${dnLimb('M20 -110 L26 -90 L40 -82', '#2a1e40', 9)}${wep(40, -82, 'staff')}${dnSt('M40 -82 l4 -2 M40 -82 l4 2 M40 -82 l2 4', bn, 2.4)}${dnL('M-22 -112 Q0 -122 24 -112 L28 -80 L38 -2 Q30 -14 22 -2 Q14 -16 6 -2 Q-2 -16 -10 -2 Q-18 -14 -26 -2 Q-34 -12 -36 -2 L-26 -80Z', f.robe || '#2a1e40')}
        <path d="M-22 -112 Q0 -122 24 -112 L28 -80 L38 -2 Q30 -14 22 -2 Q14 -16 6 -2 Q-2 -16 -10 -2 Q-18 -14 -26 -2 Q-34 -12 -36 -2 L-26 -80Z" fill="url(#dnShV)"/>
        ${dnSt('M-24 -90 Q2 -80 28 -90', '#6a4a8a', 3)}${dnSt('M-10 -70 l6 8 l6 -8 l6 8', '#6affd0', 2, .5)}
        ${dnL('M-30 -118 Q-24 -142 -6 -128 L18 -128 Q30 -142 36 -118 Q22 -108 2 -110 Q-18 -108 -30 -118Z', '#1e1630')}
        
        ${skull(4, -138, bn, f.orb || '#6affd0')}${dnLimb('M-18 -110 L-28 -88 L-26 -66', '#2a1e40', 10)}${dnSt('M-26 -66 l-3 5 M-26 -66 l1 6 M-26 -66 l4 4', bn, 2)}`;
    } else {
      // a body for the flesh-and-blood ones: proportions per kind
      const W = {goblin: .78, orc: 1.18, ogre: 1.5, mino: 1.25, garg: 1.05, knight: 1.05, zombie: 1, mage: 1}[kd] || 1;
      const hb = {goblin: .85, orc: 1, ogre: .75, mino: 1, garg: 1, knight: 1, zombie: 1, mage: 1}[kd] || 1;
      const H = {goblin: .78, ogre: 1.1}[kd] || 1;
      const y = v => (v * H).toFixed(1), x = v => (v * W).toFixed(1);
      const legC = c2, bodyC = c, armC = kd === 'mage' || kd === 'knight' ? c : sk;
      const robe = kd === 'mage';
      const torso = kd === 'ogre' ? dnL(`M${x(-22)} ${y(-116)} Q0 ${y(-124)} ${x(22)} ${y(-116)} Q${x(34)} ${y(-80)} ${x(24)} ${y(-50)} Q0 ${y(-40)} ${x(-24)} ${y(-50)} Q${x(-34)} ${y(-80)} ${x(-22)} ${y(-116)}Z`, sk)
        : robe ? dnL(`M-22 -116 Q0 -124 22 -116 L24 -84 L33 -2 Q2 5 -31 -2 L-24 -84Z`, f.robe || c)
        : dnL(`M${x(-22)} ${y(-116)} Q0 ${y(-124)} ${x(22)} ${y(-116)} Q${x(24)} ${y(-100)} ${x(20)} ${y(-86)} L${x(19)} ${y(-60)} L${x(-19)} ${y(-60)} L${x(-20)} ${y(-86)} Q${x(-24)} ${y(-100)} ${x(-22)} ${y(-116)}Z`, kd === 'mino' || kd === 'garg' ? sk : bodyC);
      const legs = robe ? '' : `${dnL(`M${x(1)} ${y(-64)} L${x(5)} ${y(-14)} L${x(18)} ${y(-14)} L${x(16)} ${y(-64)}Z`, legC)}<path d="M${x(1)} ${y(-64)} L${x(5)} ${y(-14)} L${x(18)} ${y(-14)} L${x(16)} ${y(-64)}Z" fill="#000" opacity=".12"/>${dnL(`M${x(-17)} ${y(-64)} L${x(-19)} ${y(-14)} L${x(-6)} ${y(-14)} L${x(-3)} ${y(-64)}Z`, legC)}
        ${kd === 'mino' ? dnN(`M${x(-21)} ${y(-16)} H${x(-4)} L${x(-6)} 0 H${x(-20)}Z M${x(3)} ${y(-16)} H${x(20)} L${x(19)} 0 H${x(4)}Z`, '#2a1e18', 2.5) : dnL(`M${x(-21)} ${y(-18)} L${x(-5)} ${y(-18)} L${x(-4)} -6 Q${x(4)} -6 ${x(7)} 0 L${x(-22)} 0Z`, '#2a2018', 2.5) + dnL(`M${x(3)} ${y(-18)} L${x(19)} ${y(-18)} L${x(20)} -6 Q${x(28)} -6 ${x(31)} 0 L${x(2)} 0Z`, '#2a2018', 2.5)}`;
      const shX = x(18), shY = y(-110);
      const aw = 11 * Math.sqrt(W), nearArm = dnLimb(`M${x(-17)} ${shY} L${x(-27)} ${y(-88)} L${x(-27)} ${y(-64)}`, armC, aw) + dnCirc(x(-27), y(-62), 6 * Math.sqrt(W), sk);
      const zombieArm = kd === 'zombie';
      const farArm = zombieArm ? dnLimb(`M${shX} ${shY} L${x(34)} ${y(-104)} L${x(52)} ${y(-102)}`, '#4a5a6a', 10) + dnSt(`M${x(52)} ${y(-102)} l10 -2 M${x(52)} ${y(-102)} l10 3 M${x(52)} ${y(-102)} l8 7`, sk, 3.5) + dnCirc(x(52), y(-102), 6, sk)
        : dnLimb(`M${shX} ${shY} L${x(24)} ${y(-86)} L${x(40)} ${y(-78)}`, armC, aw - 1) + wep(x(40), y(-82), f.wep) + dnCirc(x(40), y(-78), 6 * Math.sqrt(W), sk);
      // each head is drawn round its own centre (cy) and knows where its top is, for a crown
      const cy = +(kd === 'ogre' ? y(-128) : kd === 'goblin' ? y(-138) : y(-140)), dk = c2;
      const HEAD = {
        goblin: () => ({top: -20, svg: `${dnN('M-6 -4 L-38 -18 L-24 -2 L-30 4 L-8 6Z', sk, 2.4)}${dnFl('M-10 -2 L-30 -12 L-16 2Z', '#a86a6a', .55)}
          ${dnL('M-14 2 Q-16 -14 -2 -18 Q12 -20 17 -8 Q19 -3 18 0 Q26 2 31 7 Q30 11 24 10 L19 9 Q17 17 6 18 Q-8 18 -14 2Z', sk)}
          ${angry(5, -6, 4.2, '#f4d03f')}${angry(13, -7, 3.6, '#f4d03f')}${dnSt('M0 -12 L10 -10 M11 -11 L18 -13', OL, 2.4)}
          ${dnSt('M3 12 Q11 15 18 11', OL, 2)}${dnN('M7 12.6 l1.5 3 l1.5 -3Z M13 12.4 l1.5 3 l1.5 -3Z', '#f4ead2', 1)}<circle cx="-4" cy="-10" r="1.4" fill="#4a6a2a"/>`}),
        orc: () => ({top: -24, svg: `${dnN('M-10 -6 Q-24 -12 -24 -2 Q-18 4 -10 2Z', sk, 2.2)}${dnL('M-17 0 Q-19 -22 2 -24 Q20 -24 21 -8 Q24 2 22 12 Q14 22 0 21 Q-14 20 -17 0Z', sk)}
          ${dnN('M0 -14 Q11 -18 22 -12 L21 -8 Q11 -12 1 -10Z', '#3a4a2a', 1.6)}${angry(7, -6, 3.6, '#ff6a3a')}${angry(15, -6, 3.1, '#ff6a3a')}
          ${dnSt('M20 -1 Q24 3 20 5', OL, 2)}${dnSt('M4 12 Q12 10 20 12', OL, 2.2)}${dnN('M6 12 L5 3 L9 11Z M16 12 L16 3 L19 11Z', '#f4ead2', 1.5)}${dnN('M-8 -22 Q0 -34 6 -23 Q10 -30 14 -21Z', '#1e1a14', 2)}`}),
        ogre: () => ({top: -24, svg: `${dnN('M-12 -4 Q-24 -8 -22 4 Q-18 10 -12 6Z', sk, 2.2)}${dnL('M-18 4 Q-22 -20 0 -24 Q20 -24 22 -6 Q26 6 22 16 Q14 26 0 25 Q-16 22 -18 4Z', sk)}
          ${dnSt('M2 -12 Q10 -15 20 -11', OL, 3.4)}${angry(8, -6, 3, '#e8d070')}${angry(15, -6, 2.6, '#e8d070')}${dnN('M17 -4 Q26 0 22 6 Q18 7 16 4Z', sk, 2)}
          ${dnN('M4 13 Q13 16 22 12 Q20 19 12 20 Q6 19 4 13Z', '#3a1a1a', 1.6)}${dnN('M8 14 l2 -4 l2 4Z M15 14 l2 -4 l2 4Z', '#f4ead2', 1)}${dnSt('M-6 20 Q6 27 18 21', '#000', 1.6, .2)}`}),
        zombie: () => ({top: -20, svg: `${dnL('M-18 3 Q-18 -20 2 -20 Q21 -20 21 1 Q22 11 20 15 Q16 25 4 26 Q-8 26 -13 19 Q-18 12 -18 3Z', sk)}${dnN('M-18 0 Q-20 -18 -4 -21 Q-10 -14 -12 -4Z', '#3a3a2a', 1.6)}
          <ellipse cx="6" cy="0" rx="3.8" ry="3.2" fill="#dfe3b8" stroke="${OL}" stroke-width="1.4"/><ellipse cx="15.5" cy="0.5" rx="3" ry="3.4" fill="#2a2a20"/><circle cx="16" cy="1" r="1" fill="#c8d070"/>
          ${dnSt('M1 -6 Q6 -5 10 -7 M13 -7 L19 -5', OL, 2)}${dnN('M7 15 Q12 21 17 15 Q12 17 7 15Z', '#2a1a1a', 1.5)}${dnSt('M-6 -12 L4 -6 M-3 -11 l-2 3 M1 -9 l-2 3', '#5a3a3a', 1.5)}`}),
        mage: () => ({top: -36, svg: `${dnL('M-18 3 Q-18 -20 2 -20 Q21 -20 21 1 Q22 11 20 15 Q16 25 4 26 Q-8 26 -13 19 Q-18 12 -18 3Z', '#0e0a14')}${glowSlit(6, 2, 3.4, f.orb || '#a86aff')}${glowSlit(15, 1.5, 3, f.orb || '#a86aff')}`}),
        knight: () => ({top: -26, svg: `${dnL('M-18 3 Q-18 -22 2 -22 Q22 -22 22 1 Q23 11 20 15 Q16 25 4 26 Q-8 26 -13 19 Q-18 12 -18 3Z', f.helm || '#3a3a4a')}${dnSt('M-16 -8 Q2 -16 20 -8', '#5a5a6a', 2.5)}
          ${dnN('M0 -2 H22 V4 H0Z', '#0a0810', 1.6)}${glowSlit(8, 1, 3, eye)}${glowSlit(16, 1, 2.6, eye)}${dnSt('M2 10 H20 M2 15 H18', '#000', 1.6, .4)}${dnN('M-6 -22 Q0 -38 14 -34 Q4 -28 4 -21Z', '#a8322d', 2)}`}),
        mino: () => ({top: -26, svg: `${f.horns ? `${dnL('M-6 -22 Q-26 -34 -40 -56 Q-28 -50 -16 -40 Q-6 -34 2 -26Z', '#e8dcc0', 2.5)}${dnL('M14 -24 Q30 -40 34 -62 Q42 -44 34 -30 Q26 -20 20 -20Z', '#e8dcc0', 2.5)}` : ''}
          ${dnN('M-12 -14 Q-26 -18 -24 -6 Q-16 -4 -12 -8Z', sk, 2.2)}${dnL('M-16 -6 Q-14 -26 4 -26 Q22 -26 26 -10 Q38 0 38 10 Q30 20 16 18 Q-2 22 -12 10 Q-18 2 -16 -6Z', sk)}
          ${dnN('M26 2 Q40 2 40 12 Q32 20 22 16Z', '#a88a7a', 2)}${dnSt('M32 9 a3 3 0 1 0 1 0', '#c9a24a', 2)}<circle cx="35" cy="7" r="1.6" fill="${OL}"/>
          ${dnSt('M4 -16 L14 -12 M16 -13 L22 -15', OL, 2.6)}${angry(10, -9, 3.4, '#ff4a2a')}${angry(17, -10, 3, '#ff4a2a')}`}),
        garg: () => ({top: -24, svg: `${f.horns ? `${dnL('M-10 -18 Q-24 -36 -34 -34 Q-26 -26 -16 -12Z', '#5a5a62', 2.5)}${dnL('M10 -20 Q22 -40 32 -40 Q26 -30 18 -14Z', '#5a5a62', 2.5)}` : ''}
          ${dnL('M-17 0 Q-19 -22 2 -24 Q20 -24 21 -8 Q24 2 22 12 Q14 22 0 21 Q-14 20 -17 0Z', sk)}${dnN('M0 -14 Q11 -18 22 -12 L21 -8 Q11 -12 1 -10Z', '#4a4a52', 1.6)}
          ${glowSlit(8, -5, 3.4, '#ffb347')}${glowSlit(16, -5, 3, '#ffb347')}${dnSt('M4 10 Q12 6 20 10', OL, 2.2)}${dnN('M6 9 l2 -5 l2 5Z M14 9 l2 -5 l2 5Z', '#e8e4dc', 1)}${dnSt('M-10 -10 l6 4 l-3 6 M18 16 l-4 -6', '#3a3a42', 1.4)}`}),
      };
      const H0 = (HEAD[kd] || HEAD.orc)(), hx = kd === 'ogre' ? 8 : 2;
      const headSvg = `<g transform="translate(${hx} ${cy})">${H0.svg}</g>`;
      const hood = f.hood ? `<g transform="translate(${hx} ${cy})">${dnL('M-22 8 Q-26 -34 2 -36 Q30 -34 26 2 Q22 -16 6 -18 Q-10 -16 -12 -2 Q-14 12 -10 24 Q-22 20 -22 8Z', f.hood)}</g>` : '';
      const cape = kd === 'knight' ? dnL(`M${x(-24)} ${y(-120)} Q${x(-40)} ${y(-60)} ${x(-44)} ${y(-2)} Q${x(-26)} ${y(-12)} ${x(-16)} ${y(-2)} Q${x(-6)} ${y(-16)} ${x(4)} ${y(-4)} L${x(14)} ${y(-118)}Z`, '#3a1418') : '';
      const hr = 20;
      const wings = f.wings ? `<g class="dn-flap">${dnL(`M-10 -112 Q-60 -170 -96 -140 Q-80 -132 -80 -112 Q-66 -120 -60 -100 Q-46 -110 -40 -88 Q-26 -98 -14 -86Z`, c2)}${dnSt('M-12 -110 L-90 -140 M-40 -128 L-62 -100 M-60 -140 L-80 -114', '#000', 1.6, .35)}</g>` : '';
      const extra = {
        goblin: `${dnL(`M${x(-20)} ${y(-62)} L${x(-23)} ${y(-38)} L${x(-12)} ${y(-44)} L${x(-4)} ${y(-36)} L${x(4)} ${y(-44)} L${x(12)} ${y(-36)} L${x(23)} ${y(-40)} L${x(20)} ${y(-62)}Z`, c)}${dnSt(`M${x(-19)} ${y(-64)} H${x(19)}`, '#3a2a1a', 4)}`,
        orc: `${dnL(`M${x(10)} ${y(-122)} Q${x(30)} ${y(-128)} ${x(32)} ${y(-108)} Q${x(26)} ${y(-98)} ${x(14)} ${y(-102)}Z`, '#5a4a3a')}${[0, 1, 2].map(i => dnN(`M${x(16 + i * 6)} ${y(-122 + i * 2)} l2 -10 l4 9Z`, '#c8c0b0', 1.4)).join('')}${dnSt(`M${x(-18)} ${y(-112)} L${x(16)} ${y(-64)}`, '#3a2a1a', 5)}${dnL(`M${x(-20)} ${y(-66)} H${x(20)} V${y(-58)} H${x(-20)}Z`, '#3a2a1a', 2.5)}${dnL(`M${x(-19)} ${y(-60)} L${x(-22)} ${y(-36)} H${x(22)} L${x(19)} ${y(-60)}Z`, c)}`,
        ogre: `${dnFl(`M${x(-10)} ${y(-90)} Q${x(14)} ${y(-96)} ${x(20)} ${y(-70)} Q${x(4)} ${y(-60)} ${x(-10)} ${y(-70)}Z`, '#fff', .12)}${dnSt(`M${x(-4)} ${y(-78)} q3 3 6 0`, OL, 2)}${dnL(`M${x(-22)} ${y(-56)} L${x(-24)} ${y(-30)} H${x(24)} L${x(22)} ${y(-56)}Z`, c)}${dnSt(`M${x(-22)} ${y(-56)} H${x(22)}`, '#3a2a1a', 5)}`,
        zombie: `${dnL(`M${x(-19)} ${y(-60)} L${x(-22)} ${y(-30)} L${x(-12)} ${y(-36)} L${x(-4)} ${y(-28)} L${x(6)} ${y(-36)} L${x(14)} ${y(-30)} L${x(22)} ${y(-36)} L${x(19)} ${y(-60)}Z`, c)}${dnFl(`M${x(-6)} ${y(-100)} Q${x(2)} ${y(-90)} ${x(-4)} ${y(-80)} Q${x(6)} ${y(-84)} ${x(8)} ${y(-96)}Z`, sk, .9)}${dnSt(`M${x(-14)} ${y(-90)} l6 4 M${x(-12)} ${y(-80)} l8 2`, '#2a2a3a', 1.6)}`,
        mage: `${dnL('M-8 -114 L8 -114 L12 -2 L-10 -2Z', '#4a2a6a', 2.2)}<circle cx="1" cy="-76" r="10" fill="${f.orb || '#a86aff'}" opacity=".2"/>${dnSt('M-5 -80 L1 -70 L7 -80 M1 -86 V-70', f.orb || '#a86aff', 2)}${dnL('M-22 -68 H22 V-62 H-22Z', '#2a1a3a', 2.2)}`,
        knight: `${[-108, -98, -88, -78].map(v => dnSt(`M${x(-18)} ${y(v)} H${x(18)}`, '#000', 1.6, .35)).join('')}${dnL(`M${x(-20)} ${y(-66)} H${x(20)} V${y(-58)} H${x(-20)}Z`, '#1a1a22', 2.5)}${dnL(`M${x(10)} ${y(-124)} Q${x(28)} ${y(-128)} ${x(32)} ${y(-112)} Q${x(28)} ${y(-98)} ${x(16)} ${y(-100)}Z`, '#2a2a36')}`,
        mino: `${dnSt(`M${x(-14)} ${y(-108)} Q${x(0)} ${y(-96)} ${x(12)} ${y(-108)} M${x(-10)} ${y(-84)} Q${x(0)} ${y(-78)} ${x(10)} ${y(-84)}`, '#000', 2, .25)}${dnL(`M${x(-20)} ${y(-62)} L${x(-24)} ${y(-36)} H${x(24)} L${x(20)} ${y(-62)}Z`, '#5a3a1e')}${dnSt(`M${x(-20)} ${y(-62)} H${x(20)}`, '#2a1a0e', 5)}${dnCirc(x(0), y(-62), 4, 'url(#dnGold)', 1.6)}`,
        garg: `${[-100, -86, -72].map(v => dnSt(`M${x(-14)} ${y(v)} q${x(14)} 6 ${x(28)} 0`, '#000', 1.8, .25)).join('')}${dnL(`M${x(-19)} ${y(-62)} L${x(-20)} ${y(-40)} H${x(20)} L${x(19)} ${y(-62)}Z`, '#4a4a52')}`,
      }[kd] || '';
      if (f.crown && !f.crownY) crownY = cy + H0.top + 3;
      b = `${wings}${cape}${farArm}${legs}${torso}${extra}${dnL(`M-6 ${y(-128)} L-6 ${y(-112)} L8 ${y(-112)} L8 ${y(-128)}Z`, kd === 'knight' ? '#2a2a36' : sk, 2.5)}${headSvg}${hood}${zombieArm ? dnLimb(`M${x(-17)} ${shY} L${x(8)} ${y(-100)} L${x(32)} ${y(-96)}`, '#4a5a6a', 10) + dnCirc(x(32), y(-96), 6, sk) : nearArm}`;
    }
  }
  return `<g class="dn-foe" transform="scale(${-k} ${k})"><ellipse cy="2" rx="${wid}" ry="9" fill="#000" opacity=".18"/>${b}${crownAt()}</g>`;
}

/* ---- room backdrops (1280 × 420; people stand at y = 372) ----
   A chamber seen from inside: a block wall with a deep archway, two pillars framing it, flagstones running toward
   you, torches throwing warm pools of light. The stone changes every few floors (grey halls, mossy sewers, red
   caverns, violet crypts, the dragon's ash), and each kind of room brings its own props. */
const DN_THEME = [
  {wall: '#4a4658', wallD: '#2e2a3a', fl: '#3a3644', moss: 0, tint: '#ffb347', name: 'halls'},
  {wall: '#3e4a46', wallD: '#26302e', fl: '#323c38', moss: 1, tint: '#ffc870', name: 'sewers'},
  {wall: '#5a4038', wallD: '#36241e', fl: '#45302a', moss: 0, tint: '#ff8a3d', name: 'caverns'},
  {wall: '#463e5a', wallD: '#2a2438', fl: '#383048', moss: 0, tint: '#b88aff', name: 'crypts'},
  {wall: '#4a3434', wallD: '#2a1a1a', fl: '#3a2626', moss: 0, tint: '#ff6a2a', name: 'ash'},
];
function dnRoom(kind, floor){
  dnDefs();
  const T = DN_THEME[Math.min(4, Math.floor((floor - 1) / 3))], OL = DN_OL;
  let seed = floor * 97 + kind.length * 13; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  // the wall: courses of blocks, each a touch lighter or darker
  let blocks = '';
  for (let r = 0; r < 6; r++){ const h = 50, y = r * h, off = r % 2 ? 60 : 0;
    for (let x = -off; x < 1280; x += 120){ const v = rnd(), w = 118, c = v < .3 ? T.wallD : T.wall; blocks += `<rect x="${x + 1}" y="${y + 1}" width="${w}" height="${h - 2}" rx="4" fill="${c}" opacity="${.75 + v * .25}"/>`;
      if (v > .82) blocks += dnSt(`M${x + 20 + v * 40} ${y + 8} l8 12 l-5 9 l10 10`, '#000', 1.4, .3); } }
  const torch = x => `<g transform="translate(${x} 150)"><circle r="170" fill="url(#dnTorchL)"/><path d="M-10 18 H10 L6 34 H-6Z" fill="#2a2018" stroke="${OL}" stroke-width="2.5"/>${dnN('M-14 4 H14 L10 18 H-10Z', '#5a4a3a', 2.5)}${dnSt('M-8 34 Q0 46 8 34', '#2a2018', 4)}
    <g class="dn-fl"><path d="M0 -34 C14 -16 12 -2 0 4 C-12 -2 -14 -16 0 -34Z" fill="${T.tint}"/><path d="M0 -20 C6 -10 6 -2 0 1 C-6 -2 -6 -10 0 -20Z" fill="#fff0b0"/></g></g>`;
  const pillar = x => `<g transform="translate(${x} 0)">${dnL('M-44 0 H44 V300 H-44Z', T.wall, 4)}${dnSt('M-26 0 V300 M26 0 V300', '#000', 2, .18)}${dnL('M-54 270 H54 V312 H-54Z', T.wallD, 3)}${dnL('M-54 0 H54 V24 H-54Z', T.wallD, 3)}${T.moss ? `<path d="M-44 230 q20 -30 40 -6 q20 -24 48 4 V300 H-44Z" fill="#3a6a3a" opacity=".55"/>` : ''}</g>`;
  // the floor: flagstones in perspective, the far edge at y 300
  let flags = '';
  for (let i = 0; i <= 16; i++){ const xb = -320 + i * 120, xt = 280 + i * 45; flags += dnSt(`M${xt} 300 L${xb} 420`, '#000', 2, .3); }
  [318, 342, 374, 412].forEach(y => { flags += dnSt(`M0 ${y} H1280`, '#000', 2, .28); });
  const arch = kind === 'boss' ? `<path d="M470 300 V130 Q640 -10 810 130 V300Z" fill="#0a0608" stroke="${OL}" stroke-width="6"/><path d="M470 300 V130 Q640 -10 810 130 V300Z" fill="none" stroke="${T.wallD}" stroke-width="16" opacity=".8"/>`
    : `<path d="M540 300 V150 Q640 64 740 150 V300Z" fill="#0a080e" stroke="${OL}" stroke-width="5"/><path d="M540 300 V150 Q640 64 740 150 V300Z" fill="none" stroke="${T.wallD}" stroke-width="14" opacity=".8"/>${[0, 1, 2, 3].map(i => `<rect x="${560 + i * 6}" y="${232 + i * 18}" width="${160 - i * 12}" height="18" fill="${T.wallD}" opacity="${.2 + i * .15}"/>`).join('')}`;
  const props = {
    fight: `${[[220, 300], [1080, 300]].map(([x, y]) => `<g transform="translate(${x} ${y})">${dnN('M-10 0 Q-14 -18 0 -22 Q14 -18 10 0Z', '#e8e2d2', 2)}<circle cx="-3" cy="-12" r="2.5" fill="${OL}"/><circle cx="4" cy="-12" r="2.5" fill="${OL}"/>${dnSt('M-26 2 L22 -4', '#e8e2d2', 4)}</g>`).join('')}
      ${dnSt('M380 0 V60 M900 0 V70', '#2a2630', 4)}${[0, 1, 2, 3, 4, 5].map(i => `<ellipse cx="380" cy="${8 + i * 10}" rx="4" ry="6" fill="none" stroke="#5a5662" stroke-width="2.5"/><ellipse cx="900" cy="${8 + i * 11}" rx="4" ry="6" fill="none" stroke="#5a5662" stroke-width="2.5"/>`).join('')}`,
    elite: `${[[380, '#7a1e1e'], [900, '#7a1e1e']].map(([x, c]) => `<g transform="translate(${x} 20)">${dnL('M-30 0 H30 V120 L0 104 L-30 120Z', c)}${dnSt('M-20 20 H20', '#c9a24a', 3)}<path d="M0 40 L12 60 L0 80 L-12 60Z" fill="#c9a24a"/></g>`).join('')}`,
    boss: `${[[380, '#5a1414'], [900, '#5a1414']].map(([x, c]) => `<g transform="translate(${x} 10)">${dnL('M-34 0 H34 V170 L0 150 L-34 170Z', c)}${dnSt('M-24 24 H24', '#e8b93a', 3)}${dnN('M0 50 L16 76 L0 102 L-16 76Z', 'url(#dnGold)', 2)}</g>`).join('')}
      ${[-1, 1].map(s => `<g transform="translate(${640 + s * 270} 300)">${dnN('M-14 0 Q-18 -22 0 -28 Q18 -22 14 0Z', '#e8e2d2', 2)}<circle cx="-4" cy="-14" r="3" fill="${OL}"/><circle cx="5" cy="-14" r="3" fill="${OL}"/>${dnN('M14 2 Q30 -6 40 2 Q30 8 14 2Z', '#e8e2d2', 2)}</g>`).join('')}<ellipse cx="640" cy="372" rx="300" ry="34" fill="#a8322d" opacity=".14"/>`,
    camp: `<g transform="translate(640 372)"><circle cy="-40" r="260" fill="url(#dnFireL)"/><ellipse cy="6" rx="70" ry="13" fill="#000" opacity=".18"/>${[-48, -24, 0, 24, 48].map((x, i) => dnCirc(x, 4 + (i % 2) * 3, 10, '#6a6672', 2)).join('')}
      ${dnSt('M-44 -2 L44 -12 M-44 -12 L44 -2', OL, 15)}${dnSt('M-44 -2 L44 -12 M-44 -12 L44 -2', '#6a4522', 10)}
      <g class="dn-fl"><path d="M0 -84 C34 -40 28 -10 0 -4 C-28 -10 -34 -40 0 -84Z" fill="#ff7a2a"/><path d="M0 -56 C16 -34 14 -14 0 -8 C-14 -14 -16 -34 0 -56Z" fill="#ffd34d"/></g>
      ${[0, 1, 2, 3].map(i => `<circle class="dn-spark" cx="${-12 + i * 8}" cy="-50" r="2.4" fill="#ffd34d" style="animation-delay:${-i * .6}s"/>`).join('')}</g>
      <g transform="translate(880 372)">${dnL('M-70 -4 Q-60 -26 0 -24 Q60 -26 70 -4 Q60 6 0 6 Q-60 6 -70 -4Z', '#7a3a2a')}${dnSt('M-50 -14 Q0 -22 50 -14', '#c98f55', 3)}</g>
      <g transform="translate(400 372)">${dnL('M-26 0 L-22 -40 H22 L26 0Z', '#7a5230')}${dnSt('M-24 -20 H24', '#4a2e16', 3)}${dnL('M-30 -46 H30 V-38 H-30Z', '#5a3a1e', 2.5)}</g>`,
    trap: `<g transform="translate(640 372)">${dnN('M-210 -6 H210 L200 14 H-200Z', '#1a1418', 2.5)}${Array.from({length: 11}, (_, i) => `<path d="M${-190 + i * 38} 0 L${-180 + i * 38} -40 L${-170 + i * 38} 0Z" fill="url(#dnMetal)" stroke="${OL}" stroke-width="2.5"/>`).join('')}${[-150, 0, 150].map(x => dnN(`M${x - 26} -2 H${x + 26} V4 H${x - 26}Z`, '#6a6672', 2)).join('')}</g>
      ${[300, 980].map(x => `<g transform="translate(${x} 90)">${dnN('M-16 0 H16 V40 H-16Z', '#2a2630', 2.5)}<circle cy="20" r="6" fill="#0a080e"/></g>`).join('')}`,
    chest: `<g transform="translate(640 300)">${dnN('M-120 0 V-120 Q0 -190 120 -120 V0Z', '#1a1620', 4)}<circle cy="-60" r="140" fill="#ffd34d" opacity=".06"/></g>`,
    stairs: `<g transform="translate(640 380)"><path d="M-170 -50 L170 -50 L230 30 L-230 30Z" fill="#06040a" stroke="${OL}" stroke-width="4"/>${[0, 1, 2, 3, 4].map(i => `<path d="M${-160 + i * 18} ${-44 + i * 14} H${160 - i * 18} L${164 - i * 18} ${-36 + i * 14} H${-164 + i * 18}Z" fill="${T.wall}" opacity="${1 - i * .18}" stroke="${OL}" stroke-width="2"/>`).join('')}<path d="M-170 -50 L170 -50" stroke="${T.wallD}" stroke-width="8"/></g>`,
    empty: `${[[300, 340], [980, 360]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="60" ry="8" fill="#6a8aaa" opacity=".18"/>`).join('')}`,
  }[kind] || '';
  return `<rect width="1280" height="420" fill="${T.wallD}"/>${blocks}
    <rect width="1280" height="300" fill="url(#dnShV)" opacity=".6"/>${T.moss ? `<path d="M0 290 Q120 240 260 284 Q400 250 560 290 Q760 246 940 286 Q1100 250 1280 280 V300 H0Z" fill="#3a6a3a" opacity=".35"/>` : ''}
    ${arch}${pillar(150)}${pillar(1130)}${torch(330)}${torch(950)}
    <rect y="300" width="1280" height="120" fill="${T.fl}"/>${flags}<rect y="300" width="1280" height="120" fill="url(#dnFloor)"/>${dnSt('M0 300 H1280', OL, 4)}
    ${props}<rect width="1280" height="420" fill="url(#dnVig)"/>`;
}

// little pictures for rooms on the floor map
const DN_ICON = {
  fight: `${dnSt('M-9 9 L9 -9 M-9 -9 L9 9', DN_OL, 6.5)}${dnSt('M-9 9 L9 -9 M-9 -9 L9 9', '#e8e2d2', 3.5)}${dnSt('M-11 5 l6 6 M11 5 l-6 6', '#c9a24a', 3.5)}`,
  elite: `${dnN('M-12 -6 Q0 -16 12 -6 L10 8 Q0 14 -10 8Z', '#e8e2d2', 2)}<circle cx="-5" cy="-1" r="3" fill="#a8322d"/><circle cx="5" cy="-1" r="3" fill="#a8322d"/>${dnSt('M-4 8 V5 M0 9 V5 M4 8 V5', DN_OL, 1.6)}`,
  boss: `${dnN('M-13 6 L-15 -10 L-7 -3 L0 -14 L7 -3 L15 -10 L13 6Z', 'url(#dnGold)', 2)}<circle cy="-1" r="2.6" fill="#e5383b"/>`,
  trap: `${dnN('M-14 8 H14 V10 H-14Z', '#5a5662', 1.5)}${[-10, -2, 6].map(x => dnN(`M${x} 8 L${x + 4} -9 L${x + 8} 8Z`, 'url(#dnMetal)', 1.6)).join('')}`,
  chest: `${dnN('M-12 -3 H12 V10 H-12Z', '#8a5a2a', 2)}${dnN('M-12 -3 Q0 -15 12 -3Z', '#a8743f', 2)}${dnN('M-2 -2 H2 V4 H-2Z', 'url(#dnGold)', 1.2)}`,
  camp: `${dnSt('M-10 9 L10 4 M-10 4 L10 9', '#6a4522', 3.5)}<path d="M0 -12 C8 -2 6 4 0 6 C-6 4 -8 -2 0 -12Z" fill="#ff8a2a"/><path d="M0 -4 C3 0 3 3 0 4 C-3 3 -3 0 0 -4Z" fill="#ffd34d"/>`,
  stairs: `${dnN('M-12 10 H-6 V4 H0 V-2 H6 V-8 H12 V10Z', '#8a8496', 2)}`,
  start: `<circle r="4" fill="#e8e0d0" opacity=".6"/>`,
  empty: '',
};

// a treasure chest (open or shut) for the chest room and rewards
const dnChest = (open, col) => `<g><ellipse cy="4" rx="66" ry="11" fill="#000" opacity=".18"/>
  ${open ? `${dnL('M-56 -54 L-50 -104 Q0 -116 50 -104 L56 -54Z', '#7a4a22')}${dnSt('M-52 -62 L-48 -98 M52 -62 L48 -98', 'url(#dnGold)', 5)}<ellipse cy="-56" rx="48" ry="9" fill="${col || '#ffe08a'}"/><circle cy="-70" r="60" fill="${col || '#ffe08a'}" opacity=".18"/>` : ''}
  ${dnL('M-58 -54 H58 V0 H-58Z', '#8a5a2a', 3.5)}${dnSt('M-58 -30 H58', '#5a3a1a', 2, .6)}${dnSt('M-40 -54 V0 M40 -54 V0', 'url(#dnGold)', 6)}${dnSt('M-40 -54 V0 M40 -54 V0', DN_OL, 1.5, .5)}
  ${open ? '' : `${dnL('M-58 -54 Q0 -98 58 -54Z', '#a8743f', 3.5)}${dnSt('M-40 -54 Q-38 -80 -24 -88 M40 -54 Q38 -80 24 -88', 'url(#dnGold)', 6)}`}
  ${dnN('M-10 -58 H10 V-34 H-10Z', 'url(#dnGold)', 2.5)}<circle cy="-48" r="3" fill="${DN_OL}"/>${dnSt('M0 -48 V-40', DN_OL, 2)}</g>`;

/* ---- the delvers' camp (the start scene, 1600 × 900) ----
   Night at the mouth of the dungeon: mountains under a crescent moon, pines all round, a cliff with a carved
   doorway and stairs going down into the dark, a canvas tent, crates and a weapon rack, and a fire in the middle
   whose light reaches the heroes standing round it. Old Bram sits on a log at the left. */
function dnBram(){
  const OL = DN_OL, sk = '#d49a70';
  return `<g class="dn-bram">${dnL('M-80 4 L84 -8 L86 14 L-78 24Z', '#5a3a1e', 3.5)}<circle cx="-78" cy="14" r="11" fill="#7a5230" stroke="${OL}" stroke-width="3"/><circle cx="-78" cy="14" r="5" fill="none" stroke="#5a3a1e" stroke-width="2"/>
    <g transform="translate(0 -6)">
      ${dnL('M-30 -4 Q-34 -70 -2 -76 Q30 -72 28 -4Z', '#4a5a3a')}${dnL('M-26 -8 Q-10 -2 -6 22 L10 22 Q10 -2 24 -8', '#3a3228', 3)}
      ${dnL('M-8 -2 L-40 12 L-38 26 L-30 26 L-28 16 L-4 10Z', '#3a3228')}${dnL('M10 -2 L44 8 L46 26 L54 26 L54 10 L14 -6Z', '#3a3228')}${dnL('M-44 24 H-26 V32 H-46Z M44 24 H62 L64 32 H44Z', '#2a2018', 2.5)}
      ${dnL('M-30 -72 Q-46 -40 -40 -6 Q-30 -20 -26 -50Z', '#3a4a2a')}
      ${dnL('M-6 -84 V-72 H8 V-84Z', sk, 2.5)}
      ${dnL('M-17 -98 Q-17 -122 2 -122 Q21 -122 21 -100 Q22 -90 19 -86 Q15 -76 3 -75 Q-8 -75 -12 -82 Q-17 -89 -17 -98Z', sk)}
      ${dnL('M-14 -92 Q-16 -60 2 -56 Q20 -58 21 -90 Q14 -80 4 -80 Q-6 -80 -14 -92Z', '#c8c4bc', 2.5)}${dnSt('M-2 -78 Q2 -66 0 -60 M8 -80 Q10 -70 10 -62', '#9a968e', 1.4)}
      ${dnN('M-16 -104 Q-14 -126 4 -126 Q22 -124 22 -106 Q12 -116 0 -112 Q-10 -110 -16 -104Z', '#a8a49a', 2.2)}
      ${dnN('M1 -104 Q6 -108 11 -104 Q10 -98 5 -98 Q0 -98 1 -104Z', '#2a2420', 2)}${dnSt('M-12 -112 L22 -98', '#2a2420', 2.4)}
      <ellipse cx="16.5" cy="-102" rx="1.8" ry="2.6" fill="${OL}"/>${dnSt('M13 -108 Q16 -110 20 -108', '#5a564e', 2)}${dnSt('M20 -99 Q23 -94 19 -92', OL, 2)}
      ${dnSt('M-8 -110 L-4 -94', '#a8584a', 1.6)}
      ${dnLimb('M18 -66 Q34 -50 40 -40', '#4a5a3a', 11)}${dnCirc(42, -38, 6, sk)}
      <g transform="translate(48 -38)"><circle r="38" fill="#ffd34d" opacity=".12"/>${dnN('M0 -26 V-20', 'none', 2.5)}${dnN('M-9 -20 H9 L11 -14 H-11Z', '#4a3a2a', 2)}<rect x="-9" y="-14" width="18" height="22" rx="3" fill="#ffd34d" stroke="${OL}" stroke-width="2.2"/><path d="M-9 -3 H9 M0 -14 V8" stroke="${OL}" stroke-width="1.5"/>${dnN('M-11 8 H11 L9 13 H-9Z', '#4a3a2a', 2)}</g>
      ${dnLimb('M-24 -64 Q-36 -40 -22 -22', '#4a5a3a', 11)}${dnCirc(-20, -20, 6, sk)}
    </g></g>`;
}
function dnCampScene(back, front){
  dnDefs();
  const OL = DN_OL;
  let stars = ''; for (let i = 0; i < 90; i++) stars += `<circle cx="${(i * 263 + 41) % 1600}" cy="${(i * 97) % 380}" r="${i % 7 ? 1.2 : 2.2}" fill="#e8ecff" opacity="${.35 + (i % 3) * .2}"${i % 9 === 0 ? ' class="dn-twk"' : ''}/>`;
  const ridge = (y, amp, col, seed) => { let d = `M0 ${y}`; for (let x = 0; x <= 1600; x += 80){ const h = Math.sin(x * .011 + seed) * amp + Math.sin(x * .031 + seed * 2) * amp * .4; d += ` L${x} ${(y - Math.abs(h)).toFixed(0)}`; } return `<path d="${d} L1600 900 L0 900Z" fill="${col}"/>`; };
  const pine = (x, y, h, c) => `<path d="M${x} ${y - h} L${x + h * .16} ${y - h * .7} L${x + h * .08} ${y - h * .7} L${x + h * .26} ${y - h * .4} L${x + h * .14} ${y - h * .4} L${x + h * .34} ${y} L${x - h * .34} ${y} L${x - h * .14} ${y - h * .4} L${x - h * .26} ${y - h * .4} L${x - h * .08} ${y - h * .7} L${x - h * .16} ${y - h * .7}Z" fill="${c}"/>`;
  let trees = '';
  [[0, 610, 170, '#141a2a'], [1, 640, 210, '#10141f'], [2, 690, 250, '#0b0e16']].forEach(([row, y, h, c]) => { for (let i = 0; i < 14; i++){ const x = (i * 131 + row * 53) % 1700 - 40; if (x > 1080 && x < 1600 && row > 0) continue; trees += pine(x, y + (i % 3) * 8, h * (.8 + (i % 4) * .1), c); } });
  const torch = (x, y) => `<g transform="translate(${x} ${y})"><circle r="120" fill="url(#dnTorchL)"/>${dnN('M-4 0 V46 H4 V0Z', '#3a2a1a', 2.5)}${dnN('M-10 -8 H10 L6 2 H-6Z', '#5a4a3a', 2.5)}<g class="dn-fl"><path d="M0 -38 C14 -18 12 -6 0 -2 C-12 -6 -14 -18 0 -38Z" fill="#ff9a3d"/><path d="M0 -24 C6 -14 6 -6 0 -4 C-6 -6 -6 -14 0 -24Z" fill="#fff0b0"/></g></g>`;
  // the cliff and its doorway, with stairs going down inside
  const cliff = `<path d="M1090 900 L1120 640 Q1140 470 1210 360 Q1290 250 1420 236 Q1540 228 1600 270 V900Z" fill="#2e2c38" stroke="${OL}" stroke-width="5"/>
    <path d="M1130 600 Q1250 560 1380 590 Q1480 610 1600 580 M1150 480 Q1280 430 1420 460 Q1520 480 1600 450 M1220 360 Q1340 330 1460 350" stroke="#1e1c26" stroke-width="5" fill="none" opacity=".8"/>
    <path d="M1180 420 l20 40 l-14 30 M1500 330 l-16 50 l20 30 M1140 700 l26 30" stroke="#16141c" stroke-width="3" fill="none"/>
    <path d="M1090 900 L1120 640 Q1140 470 1210 360 Q1290 250 1420 236 Q1540 228 1600 270 V900Z" fill="url(#dnSh)" opacity=".7"/>
    <g transform="translate(1390 690)">
      ${dnN('M-130 0 V-210 Q0 -330 130 -210 V0Z', '#4a4656', 5)}${[0, 1, 2, 3, 4, 5, 6].map(i => { const a = Math.PI * (1 - i / 6); return dnN(`M${(Math.cos(a) * 112).toFixed(0)} ${(-210 - Math.sin(a) * 92).toFixed(0)} L${(Math.cos(a) * 140).toFixed(0)} ${(-210 - Math.sin(a) * 118).toFixed(0)}`, 'none', 3); }).join('')}
      ${dnN('M-104 0 V-204 Q0 -300 104 -204 V0Z', '#05040a', 4)}
      ${[0, 1, 2, 3, 4, 5].map(i => `<path d="M${-96 + i * 10} ${-150 + i * 26} H${96 - i * 10} L${100 - i * 10} ${-130 + i * 26} H${-100 + i * 10}Z" fill="#3a3646" opacity="${.25 + i * .14}" stroke="${OL}" stroke-width="2"/>`).join('')}
      ${dnN('M-150 0 H150 L170 30 H-170Z', '#3a3646', 4)}${dnN('M-170 30 H170 L190 60 H-190Z', '#46424f', 4)}
      ${dnN('M-24 -318 H24 V-286 H-24Z', '#5a5662', 3)}<path d="M-10 -310 L0 -296 L10 -310" stroke="#e8b93a" stroke-width="3" fill="none"/>
    </g>${torch(1220, 560)}${torch(1560, 560)}`;
  const tent = `<g transform="translate(250 690)">${dnL('M-140 0 L-10 -190 L130 0Z', '#a8946a', 4)}${dnL('M-10 -190 L-40 0 L40 0Z', '#2a2018', 3)}${dnL('M-10 -190 L-52 0 L-30 0Z', '#c8b48a', 2.5)}${dnSt('M-10 -190 L-10 -214 M-140 0 L-170 18 M130 0 L162 18', '#5a3a1e', 4)}${dnSt('M-60 -90 L60 -94', '#000', 2, .15)}</g>`;
  const props = `<g transform="translate(400 735)">${dnL('M-34 0 V-56 H34 V0Z', '#7a5230', 3)}${dnSt('M-34 -28 H34 M-34 -56 L34 0', '#4a2e16', 3)}${dnL('M14 -56 V-100 H66 V-56Z', '#8a6038', 3)}${dnSt('M14 -78 H66', '#4a2e16', 3)}</g>
    <g transform="translate(1180 730)">${dnL('M-26 0 Q-32 -36 -26 -70 H26 Q32 -36 26 0Z', '#6a4522', 3)}${dnSt('M-29 -18 H29 M-29 -52 H29', '#2a2a30', 4)}${dnN('M-26 -70 Q0 -78 26 -70 Q0 -62 -26 -70Z', '#5a3a1e', 2.5)}</g>
    <g transform="translate(1060 712) scale(.85)">${dnSt('M-40 0 L-30 -120 M40 0 L30 -120 M-36 -60 H36 M-32 -104 H32', '#5a3a1e', 7)}${[-20, 0, 20].map((x, i) => `<g transform="translate(${x} -104) rotate(${[-6, 0, 6][i]})">${i === 1 ? dnN('M-3 0 V-60 L0 -68 L3 -60 V0Z', 'url(#dnMetal)', 2) : i === 0 ? dnN('M-2 0 V-74 H2 V0Z', '#6a4522', 2) + dnN('M2 -70 Q20 -72 18 -54 Q8 -56 2 -58Z', 'url(#dnMetal)', 2) : dnN('M-2.5 0 V-66 H2.5 V0Z', '#6a4522', 2) + dnN('M-7 -66 L0 -84 L7 -66Z', 'url(#dnMetal)', 2)}</g>`).join('')}</g>
    <g transform="translate(450 860)">${dnL('M-70 0 Q-60 -22 0 -20 Q60 -22 70 0 Q60 10 0 10 Q-60 10 -70 0Z', '#7a3a2a', 3)}${dnSt('M-50 -10 Q0 -18 50 -10', '#c98f55', 3)}</g>`;
  const fire = `<g transform="translate(800 790)" pointer-events="none"><ellipse cy="10" rx="520" ry="150" fill="url(#dnFireL)"/><circle cy="-60" r="330" fill="url(#dnFireL)" opacity=".7"/>
    ${[-56, -34, -12, 12, 34, 56].map((x, i) => dnCirc(x, 10 + (i % 2) * 4, 13, i % 2 ? '#6a6672' : '#7a7682', 2.5)).join('')}
    ${dnSt('M-58 6 L58 -12 M-58 -12 L58 6', OL, 19)}${dnSt('M-58 6 L58 -12 M-58 -12 L58 6', '#6a4522', 13)}${dnSt('M-58 6 L58 -12', '#000', 4, .25)}
    <g class="dn-fl"><path d="M0 -120 C46 -64 40 -16 0 -6 C-40 -16 -46 -64 0 -120Z" fill="#ff6a1a"/><path d="M-14 -90 C8 -60 6 -26 -10 -12 C-30 -22 -30 -56 -14 -90Z" fill="#ff8a2a"/><path d="M0 -80 C22 -50 20 -22 0 -12 C-20 -22 -22 -50 0 -80Z" fill="#ffd34d"/><path d="M0 -46 C9 -32 8 -20 0 -16 C-8 -20 -9 -32 0 -46Z" fill="#fff4c0"/></g>
    ${[0, 1, 2, 3, 4, 5].map(i => `<circle class="dn-spark" cx="${-24 + i * 10}" cy="-80" r="2.6" fill="#ffd34d" style="animation-delay:${-i * .5}s"/>`).join('')}
    <path class="dn-smoke" d="M0 -130 Q-20 -180 8 -230 Q30 -270 0 -320" stroke="#8a8aa0" stroke-width="16" fill="none" opacity=".14" stroke-linecap="round"/></g>`;
  return `<defs><linearGradient id="dnSky2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#070a1a"/><stop offset=".55" stop-color="#17203e"/><stop offset=".8" stop-color="#2c2a4a"/><stop offset="1" stop-color="#3a2e3e"/></linearGradient>
      <radialGradient id="dnMoon"><stop offset=".6" stop-color="#f6f0d8" stop-opacity=".25"/><stop offset="1" stop-color="#f6f0d8" stop-opacity="0"/></radialGradient></defs>
    <rect width="1600" height="900" fill="url(#dnSky2)"/>${stars}
    <circle cx="260" cy="130" r="120" fill="url(#dnMoon)"/><circle cx="260" cy="130" r="46" fill="#f6f0d8"/><circle cx="280" cy="116" r="42" fill="#121a36"/>
    ${ridge(520, 90, '#1e2440', 1)}${ridge(570, 60, '#181d33', 3)}${trees}
    <path d="M0 900 V700 Q300 660 640 676 Q900 690 1120 680 L1100 900Z" fill="#1c2a1c"/><path d="M0 900 V760 Q500 720 1120 750 L1100 900Z" fill="#223420"/>
    <path d="M1180 900 Q1120 820 1000 790 Q900 770 860 790 Q920 800 980 820 Q1080 860 1100 900Z" fill="#3a3024" opacity=".8"/>
    ${Array.from({length: 40}, (_, i) => { const x = (i * 97) % 1100, y = 700 + (i * 53) % 190; return dnSt(`M${x} ${y} l-4 -12 M${x} ${y} l2 -14 M${x} ${y} l7 -10`, '#2e4a2a', 2.5); }).join('')}
    ${cliff}${tent}${props}${back}${fire}<g transform="translate(250 852) scale(1.25)">${dnBram()}</g>${front}
    <rect width="1600" height="900" fill="url(#dnVig)" opacity=".5" pointer-events="none"/>`;
}

// a small heap of coins, for gold without an item
const dnCoins = () => `<g><ellipse cy="2" rx="64" ry="10" fill="#000" opacity=".18"/><circle cy="-40" r="70" fill="#ffd34d" opacity=".1"/>${[[-40, -6], [-20, -8], [0, -6], [20, -8], [40, -6], [-30, -18], [-10, -20], [10, -20], [30, -18], [-20, -32], [0, -32], [20, -32], [-10, -44], [10, -44], [0, -56]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="14" ry="6" fill="url(#dnGold)" stroke="${DN_OL}" stroke-width="2"/>`).join('')}${dnL('M44 -2 Q32 -40 56 -54 Q80 -40 70 -2Z', '#7a5230')}${dnSt('M48 -48 Q56 -56 64 -48', '#4a2e16', 4)}</g>`;

/* ---- the battle floor (1280 × 620), seen from above at an angle ----
   Like a party RPG: most of the picture is the floor, a short stretch of the back wall runs along the top, and the
   flagstones shrink toward it so the room keeps its depth. Everyone stands on a round pad. Rubble, bones and pillar
   stumps line the edges; torches on the wall throw pools of light onto the floor. kind adds its props. */
const DN_FLOOR_Y = 175;            // where the wall meets the floor
const dnDepth = y => .6 + (y - 280) / 240 * .32;   // how big someone standing at y looks
function dnArena(kind, floor, pads){
  dnDefs();
  const T = DN_THEME[Math.min(4, Math.floor((floor - 1) / 3))], OL = DN_OL, W = 1280, H = 760, FY = DN_FLOOR_Y;
  let seed = floor * 131 + kind.length * 7; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  // the back wall
  let wall = '';
  for (let r = 0; r < 5; r++){ const h = 42, y = FY - (r + 1) * h, off = r % 2 ? 55 : 0;
    for (let x = -off; x < W; x += 110){ const v = rnd(); wall += `<rect x="${x + 1}" y="${y + 1}" width="108" height="${h - 2}" rx="4" fill="${v < .3 ? T.wallD : T.wall}" opacity="${.75 + v * .25}"/>`;
      if (v > .85) wall += dnSt(`M${x + 20 + v * 40} ${y + 8} l7 10 l-4 8 l8 9`, '#000', 1.3, .3); } }
  const torch = x => `<g transform="translate(${x} 64)">${dnN('M-12 0 H12 L8 12 H-8Z', '#5a4a3a', 2.5)}${dnN('M-5 12 H5 L3 26 H-3Z', '#2a2018', 2)}<g class="dn-fl"><path d="M0 -30 C12 -14 10 -2 0 2 C-10 -2 -12 -14 0 -30Z" fill="${T.tint}"/><path d="M0 -17 C5 -9 5 -2 0 0 C-5 -2 -5 -9 0 -17Z" fill="#fff0b0"/></g><circle r="150" fill="url(#dnTorchL)"/></g>`;
  const arch = kind === 'boss' ? `<path d="M500 ${FY} V50 Q640 -50 780 50 V${FY}Z" fill="#0a0608" stroke="${OL}" stroke-width="6"/><path d="M500 ${FY} V50 Q640 -50 780 50 V${FY}Z" fill="none" stroke="${T.wallD}" stroke-width="16" opacity=".8"/>`
    : `<path d="M570 ${FY} V72 Q640 12 710 72 V${FY}Z" fill="#0a080e" stroke="${OL}" stroke-width="5"/><path d="M570 ${FY} V72 Q640 12 710 72 V${FY}Z" fill="none" stroke="${T.wallD}" stroke-width="12" opacity=".8"/>`;
  const banner = x => `<g transform="translate(${x} 10)">${dnL('M-26 0 H26 V110 L0 94 L-26 110Z', kind === 'boss' ? '#5a1414' : '#7a1e1e')}${dnSt('M-18 18 H18', '#c9a24a', 3)}<path d="M0 36 L11 54 L0 72 L-11 54Z" fill="#c9a24a"/></g>`;
  // the floor: flagstones in perspective, rows getting deeper toward you
  let flags = `<rect y="${FY}" width="${W}" height="${H - FY}" fill="${T.fl}"/>`;
  const rowY = k => FY + (H - FY) * Math.pow(k / 9, 1.35);
  for (let k = 1; k <= 9; k++) flags += dnSt(`M0 ${rowY(k).toFixed(1)} H${W}`, '#000', 1.6 + k * .12, .3);
  for (let i = -12; i <= 12; i++){ const xt = 640 + i * 70, xb = 640 + i * 210; flags += dnSt(`M${xt} ${FY} L${xb} ${H}`, '#000', 1.8, .26); }
  // a few stones a shade lighter or darker, so the floor isn't a grid
  for (let n = 0; n < 26; n++){ const k = 1 + Math.floor(rnd() * 8), i = -10 + Math.floor(rnd() * 20), y0 = rowY(k), y1 = rowY(k + 1), f = (y => (y - FY) / (H - FY));
    const xa = t => 640 + i * (70 + 140 * f(t)), xb = t => 640 + (i + 1) * (70 + 140 * f(t));
    flags += `<path d="M${xa(y0)} ${y0} L${xb(y0)} ${y0} L${xb(y1)} ${y1} L${xa(y1)} ${y1}Z" fill="${rnd() < .5 ? '#fff' : '#000'}" opacity="${(.03 + rnd() * .05).toFixed(3)}"/>`; }
  const pool = (x, y, r) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * .42}" fill="url(#dnTorchL)"/>`;
  // the clutter round the edges
  const rock = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})">${dnL('M-30 0 Q-34 -22 -14 -30 Q6 -38 22 -26 Q36 -14 30 0 Q0 8 -30 0Z', c || T.wall)}${dnSt('M-12 -22 Q0 -28 12 -20', '#fff', 2, .12)}</g>`;
  const bones = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${dnN('M-12 0 Q-15 -16 0 -20 Q15 -16 12 0Z', '#e8e2d2', 2)}<circle cx="-4" cy="-10" r="2.6" fill="${OL}"/><circle cx="4" cy="-10" r="2.6" fill="${OL}"/>${dnSt('M-30 6 L24 -2 M-20 -4 L16 8', '#e8e2d2', 4)}</g>`;
  const stump = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${dnL('M-34 0 V-60 L-20 -74 L-4 -62 L10 -78 L34 -64 V0Z', T.wall, 3)}<ellipse cy="0" rx="40" ry="12" fill="${T.wallD}" stroke="${OL}" stroke-width="3"/>${dnSt('M-18 -50 V-6 M14 -56 V-6', '#000', 2, .2)}</g>`;
  const edges = `${stump(60, 290, 1.1)}${stump(1220, 290, 1.1)}${rock(140, 720, 1.5)}${rock(60, 520, 1.1, T.wallD)}${rock(1210, 715, 1.6)}${rock(1240, 530, 1.1, T.wallD)}${rock(250, 215, .7)}${rock(1060, 215, .75, T.wallD)}
    ${bones(190, 640, 1)}${bones(1110, 250, .8)}${T.moss ? `<ellipse cx="420" cy="700" rx="120" ry="20" fill="#3a6a3a" opacity=".4"/><ellipse cx="900" cy="215" rx="90" ry="14" fill="#3a6a3a" opacity=".35"/>` : ''}
    <ellipse cx="980" cy="650" rx="70" ry="14" fill="#6a8aaa" opacity=".14"/>`;
  const props = {
    elite: `${banner(420)}${banner(860)}`,
    boss: `${banner(400)}${banner(880)}<g transform="translate(640 400)"><ellipse rx="300" ry="96" fill="none" stroke="#a8322d" stroke-width="5" opacity=".35"/><ellipse rx="250" ry="78" fill="none" stroke="#a8322d" stroke-width="2.5" opacity=".3" stroke-dasharray="14 10"/></g>`,
    camp: `<g transform="translate(760 400)"><ellipse cy="0" rx="260" ry="110" fill="url(#dnFireL)"/><ellipse cy="6" rx="70" ry="22" fill="#000" opacity=".18"/>${[-50, -26, 0, 26, 50].map((x, i) => dnCirc(x, 6 + (i % 2) * 6 - (Math.abs(x) < 30 ? 8 : 0), 10, '#6a6672', 2)).join('')}
      ${dnSt('M-44 0 L44 -10 M-44 -10 L44 0', OL, 15)}${dnSt('M-44 0 L44 -10 M-44 -10 L44 0', '#6a4522', 10)}
      <g class="dn-fl"><path d="M0 -84 C34 -40 28 -10 0 -4 C-28 -10 -34 -40 0 -84Z" fill="#ff7a2a"/><path d="M0 -56 C16 -34 14 -14 0 -8 C-14 -14 -16 -34 0 -56Z" fill="#ffd34d"/></g>
      ${[0, 1, 2, 3].map(i => `<circle class="dn-spark" cx="${-12 + i * 8}" cy="-50" r="2.4" fill="#ffd34d" style="animation-delay:${-i * .6}s"/>`).join('')}</g>
      <g transform="translate(1000 300) scale(.8)">${dnL('M-70 -4 Q-60 -26 0 -24 Q60 -26 70 -4 Q60 6 0 6 Q-60 6 -70 -4Z', '#7a3a2a')}${dnSt('M-50 -14 Q0 -22 50 -14', '#c98f55', 3)}</g>
      <g transform="translate(1030 520)">${dnL('M-26 0 L-22 -40 H22 L26 0Z', '#7a5230')}${dnSt('M-24 -20 H24', '#4a2e16', 3)}</g>`,
    trap: `<g transform="translate(780 400)">${dnN('M-180 -70 L180 -70 L230 80 L-230 80Z', '#16121a', 3)}${Array.from({length: 4}, (_, r) => Array.from({length: 7 + r}, (_, c) => { const y = -52 + r * 38, w = 340 + r * 30, x = -w / 2 + (c + .5) * w / (7 + r), s = .7 + r * .12; return `<path d="M${x - 9 * s} ${y} L${x} ${y - 34 * s} L${x + 9 * s} ${y}Z" fill="url(#dnMetal)" stroke="${OL}" stroke-width="2"/>`; }).join('')).join('')}</g>`,
    chest: '',
    stairs: `<g transform="translate(820 400)"><path d="M-150 -60 L150 -60 L200 70 L-200 70Z" fill="#06040a" stroke="${OL}" stroke-width="4"/>${[0, 1, 2, 3, 4].map(i => `<path d="M${-142 + i * 6} ${-54 + i * 24} H${142 - i * 6} L${150 - i * 4} ${-36 + i * 24} H${-150 + i * 4}Z" fill="${T.wall}" opacity="${1 - i * .17}" stroke="${OL}" stroke-width="2"/>`).join('')}<path d="M-150 -60 H150" stroke="${T.wallD}" stroke-width="8"/></g>`,
  }[kind] || '';
  const padsSvg = (pads || []).map(p => `<ellipse cx="${p.x}" cy="${p.y}" rx="${58 * dnDepth(p.y)}" ry="${19 * dnDepth(p.y)}" fill="${p.on ? 'rgba(255,211,77,.12)' : 'rgba(0,0,0,.18)'}" stroke="${p.on ? '#ffd34d' : p.foe ? 'rgba(229,72,77,.45)' : 'rgba(120,180,255,.45)'}" stroke-width="${p.on ? 3.5 : 2.5}"/>`).join('');
  return `<rect width="${W}" height="${H}" fill="${T.wallD}"/>${wall}<rect width="${W}" height="${FY}" fill="url(#dnShV)" opacity=".5"/>${arch}${kind === 'elite' || kind === 'boss' ? '' : ''}${torch(330)}${torch(950)}
    ${flags}<rect y="${FY}" width="${W}" height="${H - FY}" fill="url(#dnFloor)" opacity=".6"/>${dnSt(`M0 ${FY} H${W}`, OL, 4)}<rect y="${FY}" width="${W}" height="8" fill="#000" opacity=".15"/>
    ${pool(330, FY + 40, 230)}${pool(950, FY + 40, 230)}${edges}${props}${padsSvg}`;
}

/* ---- the delvers' camp, take two: a clearing deep in a forest at night ----
   Big old trunks frame the clearing, rows of pines crowd in behind, branches hang over the top, and the moon only gets
   through in a gap. The fire is in the middle with the ten heroes round it, large enough to see. At the back right
   an old stone gate is set into a mossy mound, its doors ajar over stairs going down: clicking the gate goes in. */
function dnForestCamp(back, front){
  dnDefs();
  const OL = DN_OL;
  let stars = ''; for (let i = 0; i < 50; i++) stars += `<circle cx="${(i * 263 + 41) % 1600}" cy="${(i * 97) % 300}" r="${i % 7 ? 1.1 : 2}" fill="#e8ecff" opacity="${.3 + (i % 3) * .2}"${i % 8 === 0 ? ' class="dn-twk"' : ''}/>`;
  const pine = (x, y, h, c) => `<path d="M${x} ${y - h} L${x + h * .16} ${y - h * .7} L${x + h * .08} ${y - h * .7} L${x + h * .26} ${y - h * .4} L${x + h * .14} ${y - h * .4} L${x + h * .34} ${y} L${x - h * .34} ${y} L${x - h * .14} ${y - h * .4} L${x - h * .26} ${y - h * .4} L${x - h * .08} ${y - h * .7} L${x - h * .16} ${y - h * .7}Z" fill="${c}"/>`;
  let trees = '';
  // four rows of pines, darker and bigger toward the clearing
  [[540, 230, '#1a2338', 0], [580, 300, '#141b2c', 1], [620, 380, '#0f1522', 2], [660, 470, '#0b0f18', 3]].forEach(([y, h, c, r]) => { for (let i = 0; i < 16; i++){ const x = (i * 113 + r * 61) % 1700 - 50; trees += pine(x, y + (i % 3) * 10, h * (.8 + (i % 4) * .1), c); } });
  // a big trunk with roots and bark
  const trunk = (x, w, c, flip) => `<g transform="translate(${x} 0)${flip ? ' scale(-1 1)' : ''}">${dnL(`M${-w / 2} 0 L${-w / 2 + 10} 760 Q${-w / 2 - 30} 880 ${-w / 2 - 90} 910 L${w / 2 + 70} 910 Q${w / 2 + 20} 870 ${w / 2} 760 L${w / 2 - 6} 0Z`, c, 4)}
    ${[0, 1, 2, 3, 4].map(i => dnSt(`M${-w / 2 + 14 + i * w / 6} 0 Q${-w / 2 + 6 + i * w / 6} 400 ${-w / 2 + 18 + i * w / 6} 820`, '#000', 3, .22)).join('')}
    ${dnSt(`M${-w / 2 + 20} 300 q14 10 6 30 M${w / 2 - 30} 520 q-12 12 -2 30`, '#000', 3, .3)}${dnL(`M${w / 2 - 10} 820 Q${w / 2 + 50} 840 ${w / 2 + 110} 900 L${w / 2 + 40} 905 Q${w / 2 + 20} 870 ${w / 2 - 20} 860Z`, c, 3)}
    <ellipse cx="${w / 2 - 20}" cy="640" rx="26" ry="40" fill="#3a6a3a" opacity=".45"/></g>`;
  // branches and leaves hanging over the top
  const leaves = (x, y, r, c) => [0, 1, 2, 3, 4, 5].map(i => `<circle cx="${x + Math.cos(i) * r * .7}" cy="${y + Math.sin(i * 1.3) * r * .4}" r="${r * (.5 + (i % 3) * .12)}" fill="${c}"/>`).join('');
  const canopy = `${dnSt('M0 70 Q260 40 520 110', '#1a120c', 22)}${dnSt('M1600 60 Q1340 30 1080 100', '#1a120c', 22)}${leaves(80, 40, 120, '#0e1a12')}${leaves(330, 60, 110, '#112016')}${leaves(560, 30, 90, '#0e1a12')}${leaves(1520, 40, 130, '#0e1a12')}${leaves(1260, 50, 110, '#112016')}${leaves(1030, 20, 90, '#0e1a12')}
    ${leaves(780, -10, 70, '#0b150f')}`;
  // the gate: stone arch in a mossy mound, two iron-bound doors ajar, stairs going down, torches either side
  const torch = (x, y) => `<g transform="translate(${x} ${y})"><circle r="120" fill="url(#dnTorchL)"/>${dnN('M-4 0 V46 H4 V0Z', '#3a2a1a', 2.5)}${dnN('M-10 -8 H10 L6 2 H-6Z', '#5a4a3a', 2.5)}<g class="dn-fl"><path d="M0 -38 C14 -18 12 -6 0 -2 C-12 -6 -14 -18 0 -38Z" fill="#ff9a3d"/><path d="M0 -24 C6 -14 6 -6 0 -4 C-6 -6 -6 -14 0 -24Z" fill="#fff0b0"/></g></g>`;
  const gate = `<g class="dn-gate" data-gsgo role="button" tabindex="0" aria-label="Go through the gate and down into the dungeon">
    <path d="M1060 720 Q1080 470 1200 390 Q1310 320 1420 360 Q1560 410 1600 520 V760Z" fill="#2a3326" stroke="${OL}" stroke-width="5"/>
    <path d="M1090 600 Q1180 560 1240 590 M1440 420 q40 20 70 70 M1120 700 q60 -30 120 -10" stroke="#3e5a34" stroke-width="10" fill="none" opacity=".7" stroke-linecap="round"/>
    ${[0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => { const a = Math.PI * (1 - i / 8), cx = 1330, cy = 560; return dnL(`M${(cx + Math.cos(a) * 118).toFixed(0)} ${(cy - Math.sin(a) * 118).toFixed(0)} L${(cx + Math.cos(a) * 150).toFixed(0)} ${(cy - Math.sin(a) * 150).toFixed(0)} L${(cx + Math.cos(a - .19) * 150).toFixed(0)} ${(cy - Math.sin(a - .19) * 150).toFixed(0)} L${(cx + Math.cos(a - .19) * 118).toFixed(0)} ${(cy - Math.sin(a - .19) * 118).toFixed(0)}Z`, '#6a6676', 3); }).join('')}
    ${dnL('M1180 740 V560 H1212 V740Z M1448 740 V560 H1480 V740Z', '#5a5666', 3)}
    <path d="M1212 740 V560 Q1330 444 1448 560 V740Z" fill="#05040a" stroke="${OL}" stroke-width="4"/>
    ${[0, 1, 2, 3].map(i => `<path d="M${1236 + i * 10} ${640 + i * 26} H${1424 - i * 10} L${1428 - i * 8} ${656 + i * 26} H${1232 + i * 8}Z" fill="#3a3646" opacity="${.3 + i * .18}"/>`).join('')}
    <ellipse cx="1330" cy="690" rx="70" ry="22" fill="#ff7a3a" opacity=".14" class="dn-gglow"/>
    <g class="dn-door l">${dnL('M1212 740 V560 Q1262 510 1312 496 V740Z', '#5a3a1e', 3.5)}${dnSt('M1214 600 H1310 M1214 690 H1310', '#2a2a32', 8)}${dnSt('M1240 540 V738 M1276 512 V738', '#000', 2, .25)}${dnCirc(1296, 640, 6, '#8a8a92', 2)}</g>
    <g class="dn-door r">${dnL('M1448 740 V560 Q1410 520 1372 506 L1362 740Z', '#5a3a1e', 3.5)}${dnSt('M1364 610 H1446 M1364 700 H1446', '#2a2a32', 8)}${dnSt('M1420 534 V738', '#000', 2, .25)}</g>
    ${dnL('M1300 412 H1360 V448 H1300Z', '#7a7686', 3)}<path d="M1314 422 L1330 438 L1346 422" stroke="#e8b93a" stroke-width="3" fill="none"/>
    ${dnL('M1150 740 H1510 L1530 770 H1130Z', '#4a4656', 3.5)}
    ${torch(1160, 560)}${torch(1500, 560)}<rect x="1150" y="400" width="360" height="380" fill="transparent"/></g>`;
  const fire = `<g transform="translate(700 770)" pointer-events="none"><ellipse cy="10" rx="560" ry="170" fill="url(#dnFireL)"/><circle cy="-60" r="330" fill="url(#dnFireL)" opacity=".7"/>
    ${[-56, -34, -12, 12, 34, 56].map((x, i) => dnCirc(x, 10 + (i % 2) * 4, 13, i % 2 ? '#6a6672' : '#7a7682', 2.5)).join('')}
    ${dnSt('M-58 6 L58 -12 M-58 -12 L58 6', OL, 19)}${dnSt('M-58 6 L58 -12 M-58 -12 L58 6', '#6a4522', 13)}
    <g class="dn-fl"><path d="M0 -120 C46 -64 40 -16 0 -6 C-40 -16 -46 -64 0 -120Z" fill="#ff6a1a"/><path d="M-14 -90 C8 -60 6 -26 -10 -12 C-30 -22 -30 -56 -14 -90Z" fill="#ff8a2a"/><path d="M0 -80 C22 -50 20 -22 0 -12 C-20 -22 -22 -50 0 -80Z" fill="#ffd34d"/><path d="M0 -46 C9 -32 8 -20 0 -16 C-8 -20 -9 -32 0 -46Z" fill="#fff4c0"/></g>
    ${[0, 1, 2, 3, 4, 5].map(i => `<circle class="dn-spark" cx="${-24 + i * 10}" cy="-80" r="2.6" fill="#ffd34d" style="animation-delay:${-i * .5}s"/>`).join('')}</g>`;
  const ferns = [[60, 880], [200, 900], [1580, 890], [520, 905], [980, 905]].map(([x, y]) => `<g transform="translate(${x} ${y})">${[-50, -25, 0, 25, 50].map(a => `<path d="M0 0 Q${a * .6} -50 ${a * 1.4} -70" stroke="#1e3a1e" stroke-width="7" fill="none" stroke-linecap="round"/>`).join('')}</g>`).join('');
  const shrooms = [[460, 880], [1090, 860], [250, 800]].map(([x, y]) => `<g transform="translate(${x} ${y})">${dnN('M-3 0 V-12 H3 V0Z', '#e8dcc0', 1.5)}${dnN('M-10 -10 Q0 -24 10 -10Z', '#a8322d', 1.8)}<circle cx="-3" cy="-15" r="1.6" fill="#fff"/></g>`).join('');
  return `<defs><linearGradient id="dnSky3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#060914"/><stop offset=".6" stop-color="#121a30"/><stop offset="1" stop-color="#1a1f30"/></linearGradient>
      <radialGradient id="dnMoon2"><stop offset=".5" stop-color="#e8f0ff" stop-opacity=".2"/><stop offset="1" stop-color="#e8f0ff" stop-opacity="0"/></radialGradient>
      <linearGradient id="dnBeam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfe0ff" stop-opacity=".16"/><stop offset="1" stop-color="#cfe0ff" stop-opacity="0"/></linearGradient></defs>
    <rect width="1600" height="900" fill="url(#dnSky3)"/>${stars}<circle cx="820" cy="110" r="110" fill="url(#dnMoon2)"/><circle cx="820" cy="110" r="38" fill="#f2f0e6"/>
    <path d="M780 120 L560 900 L1000 900 L860 120Z" fill="url(#dnBeam)"/>
    ${trees}
    <path d="M0 900 V650 Q400 610 800 630 Q1200 650 1600 620 V900Z" fill="#17241a"/><path d="M0 900 V720 Q500 690 1600 710 V900Z" fill="#1d2e1e"/>
    <ellipse cx="700" cy="790" rx="430" ry="120" fill="#3a3024" opacity=".45"/>
    ${Array.from({length: 50}, (_, i) => { const x = (i * 97) % 1600, y = 660 + (i * 53) % 230; return dnSt(`M${x} ${y} l-4 -12 M${x} ${y} l2 -14 M${x} ${y} l7 -10`, '#2a4a2a', 2.5); }).join('')}
    ${gate}${back}${fire}${front}
    ${trunk(40, 150, '#2a1e16')}${trunk(1590, 170, '#24190f', true)}${canopy}${ferns}${shrooms}
    <g transform="translate(150 870) scale(1.3)">${dnBram()}</g>
    <rect width="1600" height="900" fill="url(#dnVig)" opacity=".45" pointer-events="none"/>`;
}
