/* ---------- Dungeon run: the art ----------
   Heroes (ten classes, each wearing what you've equipped), the dungeon's monsters and bosses, room props, and the
   delvers' camp. Everything is drawn standing on y = 0, facing right, about 150 units tall for a hero. */
const DN_OL = '#1a1420';

// a hero of a class. o.armor / o.helm / o.wep: the rarity colour of what's equipped (or null), o.glow for the camp
function dnHero(cls, o = {}){
  const OL = DN_OL, R = DN_RAR_C, sk = {necro: '#d8d0e0', monk: '#c8956a', ranger: '#e8bf98', druid: '#d9a878', bard: '#f0cfa8', rogue: '#e8bf98', paladin: '#f0cfa8', cleric: '#f2d2b0', wizard: '#f0cfa8', warrior: '#d9a878'}[cls] || '#f0cfa8';
  const T = DN_CLS[cls] || DN_CLS.warrior, body = T.col, trim = o.armor ? R[o.armor] : T.trim;
  const legs = `<path d="M-14 0 V-40 M14 0 V-40" stroke="${T.leg}" stroke-width="12" stroke-linecap="round"/><path d="M-20 0 h14 M8 0 h14" stroke="${OL}" stroke-width="7" stroke-linecap="round"/>`;
  const robe = T.robe ? `<path d="M-26 0 L-20 -86 Q0 -96 20 -86 L26 0Z" fill="${body}" stroke="${OL}" stroke-width="3" stroke-linejoin="round"/><path d="M0 -92 V0" stroke="${trim}" stroke-width="5"/>`
    : `${legs}<path d="M-22 -36 L-20 -88 Q0 -98 20 -88 L22 -36Z" fill="${body}" stroke="${OL}" stroke-width="3" stroke-linejoin="round"/><path d="M-22 -44 H22" stroke="${trim}" stroke-width="6"/>`;
  const neck = `<path d="M-6 -98 V-86 H6 V-98Z" fill="${sk}" stroke="${OL}" stroke-width="2"/>`;
  const head = `<circle cy="-112" r="17" fill="${sk}" stroke="${OL}" stroke-width="3"/><circle cx="-6" cy="-112" r="2.2" fill="${OL}"/><circle cx="6" cy="-112" r="2.2" fill="${OL}"/><path d="M-5 -104 Q0 -100 5 -104" stroke="${OL}" stroke-width="2" fill="none" stroke-linecap="round"/>`;
  const hc = o.helm ? R[o.helm] : null;
  const top = {
    warrior: hc ? `<path d="M-18 -114 Q-18 -136 0 -137 Q18 -136 18 -114 Z" fill="${hc}" stroke="${OL}" stroke-width="3"/><path d="M-18 -116 V-104 M18 -116 V-104" stroke="${hc}" stroke-width="5" stroke-linecap="round"/>` : `<path d="M-16 -118 Q-14 -132 0 -132 Q14 -132 16 -118 Q8 -124 0 -124 Q-8 -124 -16 -118Z" fill="#6a3a1a" stroke="${OL}" stroke-width="2"/>`,
    paladin: `<path d="M-18 -112 Q-18 -138 0 -139 Q18 -138 18 -112 L12 -110 V-118 H-12 V-110Z" fill="${hc || '#e8e4dc'}" stroke="${OL}" stroke-width="3"/><path d="M0 -139 V-150" stroke="#e8b93a" stroke-width="5" stroke-linecap="round"/>`,
    rogue: `<path d="M-20 -104 Q-22 -136 0 -138 Q22 -136 20 -104 Q12 -124 0 -125 Q-12 -124 -20 -104Z" fill="${hc || '#2a2634'}" stroke="${OL}" stroke-width="3"/><path d="M-16 -110 H16 V-104 H-16Z" fill="#2a2634"/>`,
    ranger: `<path d="M-20 -102 Q-22 -136 0 -138 Q22 -136 20 -102 Q12 -124 0 -125 Q-12 -124 -20 -102Z" fill="${hc || '#3f6a3a'}" stroke="${OL}" stroke-width="3"/>`,
    wizard: `<path d="M-26 -124 H26 L4 -126 L8 -176 L-14 -126Z" fill="${hc || '#3a4aa8'}" stroke="${OL}" stroke-width="3" stroke-linejoin="round"/><circle cx="-2" cy="-142" r="3" fill="#ffe08a"/><path d="M-10 -100 Q0 -80 10 -100 Q0 -94 -10 -100Z" fill="#e8e8e8" stroke="${OL}" stroke-width="2"/>`,
    cleric: `<path d="M-18 -108 Q-20 -134 0 -135 Q20 -134 18 -108 Q10 -124 0 -124 Q-10 -124 -18 -108Z" fill="${hc || '#f4ead2'}" stroke="${OL}" stroke-width="3"/><path d="M0 -133 V-121 M-5 -127 H5" stroke="#c9a24a" stroke-width="3"/>`,
    druid: `<path d="M-14 -122 Q-12 -132 0 -132 Q12 -132 14 -122" fill="#8a5a2a" stroke="${OL}" stroke-width="2"/><path d="M-12 -126 L-22 -148 M-18 -138 L-28 -140 M12 -126 L22 -148 M18 -138 L28 -140" stroke="${hc || '#8a6a3a'}" stroke-width="4" stroke-linecap="round"/><path d="M-8 -128 q8 -6 16 0" stroke="#5a9a3a" stroke-width="4" fill="none"/>`,
    necro: `<path d="M-21 -100 Q-23 -138 0 -140 Q23 -138 21 -100 Q12 -124 0 -125 Q-12 -124 -21 -100Z" fill="${hc || '#1e1828'}" stroke="${OL}" stroke-width="3"/>`,
    bard: `<path d="M-20 -124 Q0 -136 20 -124 L14 -120 H-14Z" fill="${hc || '#a8322d'}" stroke="${OL}" stroke-width="3"/><path d="M12 -128 Q30 -150 38 -146 Q26 -138 16 -126" fill="#ffd34d" stroke="${OL}" stroke-width="2"/>`,
    monk: hc ? `<path d="M-18 -118 H18 V-112 H-18Z" fill="${hc}" stroke="${OL}" stroke-width="2"/>` : '',
  }[cls] || '';
  const wc = o.wep ? R[o.wep] : null;
  // what each class holds: in the front hand (right, x>0) and the back hand
  const front = {
    warrior: `<path d="M30 -54 L30 -118" stroke="${wc || '#c8ccd4'}" stroke-width="7" stroke-linecap="round"/><path d="M30 -118 L30 -128" stroke="${OL}" stroke-width="3"/><path d="M20 -54 H40" stroke="#8a6512" stroke-width="6" stroke-linecap="round"/>`,
    paladin: `<path d="M30 -50 V-108" stroke="#6a4a2a" stroke-width="5"/><rect x="18" y="-124" width="24" height="18" rx="3" fill="${wc || '#c8ccd4'}" stroke="${OL}" stroke-width="3"/>`,
    rogue: `<path d="M30 -54 L42 -84" stroke="${wc || '#c8ccd4'}" stroke-width="5" stroke-linecap="round"/><path d="M27 -56 L35 -52" stroke="${OL}" stroke-width="4"/>`,
    ranger: `<path d="M34 -132 Q60 -82 34 -32" stroke="${wc || '#8a5a2a'}" stroke-width="5" fill="none"/><path d="M34 -132 V-32" stroke="#e8e0d0" stroke-width="1.5"/>`,
    wizard: `<path d="M32 0 V-128" stroke="#6a4a2a" stroke-width="5"/><circle cx="32" cy="-136" r="10" fill="${wc || '#6ad0ff'}" stroke="${OL}" stroke-width="3"/>`,
    cleric: `<path d="M30 -50 V-96" stroke="#6a4a2a" stroke-width="5"/><circle cx="30" cy="-102" r="10" fill="${wc || '#e8b93a'}" stroke="${OL}" stroke-width="3"/>`,
    druid: `<path d="M32 0 Q26 -60 34 -130" stroke="#6a4a2a" stroke-width="6" fill="none"/><path d="M34 -130 q-14 -6 -10 -18 q12 2 10 18 q10 -12 18 -6 q-8 10 -18 6" fill="${wc || '#5a9a3a'}" stroke="${OL}" stroke-width="2"/>`,
    necro: `<path d="M32 0 V-130" stroke="#3a2a3a" stroke-width="5"/><path d="M32 -130 Q12 -150 -4 -134" stroke="${wc || '#c8c8d0'}" stroke-width="5" fill="none"/><circle cx="32" cy="-136" r="8" fill="#e8e4dc" stroke="${OL}" stroke-width="2"/><circle cx="29" cy="-137" r="1.6" fill="${OL}"/><circle cx="35" cy="-137" r="1.6" fill="${OL}"/>`,
    bard: `<g transform="translate(8 -60) rotate(-28)"><ellipse rx="18" ry="14" fill="${wc || '#c98f55'}" stroke="${OL}" stroke-width="3"/><circle r="5" fill="${OL}"/><path d="M0 -12 V-46" stroke="#6a4522" stroke-width="5"/></g>`,
    monk: `<circle cx="28" cy="-58" r="8" fill="${wc || '#e8e0d0'}" stroke="${OL}" stroke-width="3"/>`,
  }[cls] || '';
  const back = {
    warrior: `<path d="M-30 -86 Q-48 -64 -30 -36 Q-14 -64 -30 -86Z" fill="${o.off ? R[o.off] : '#a8322d'}" stroke="${OL}" stroke-width="3"/>`,
    paladin: `<path d="M-32 -88 H-12 V-56 Q-22 -40 -32 -56Z" fill="${o.off ? R[o.off] : '#e8e4dc'}" stroke="${OL}" stroke-width="3"/><circle cx="-22" cy="-70" r="5" fill="#e8b93a"/>`,
    rogue: `<path d="M-30 -54 L-40 -82" stroke="#c8ccd4" stroke-width="5" stroke-linecap="round"/>`,
    ranger: `<rect x="-30" y="-100" width="12" height="40" rx="4" fill="${o.off ? R[o.off] : '#8a5a2a'}" stroke="${OL}" stroke-width="2.5" transform="rotate(-14 -24 -80)"/>`,
    wizard: o.off ? `<rect x="-36" y="-70" width="16" height="20" fill="${R[o.off]}" stroke="${OL}" stroke-width="2.5"/>` : '',
    cleric: `<rect x="-36" y="-72" width="16" height="20" fill="${o.off ? R[o.off] : '#a8322d'}" stroke="${OL}" stroke-width="2.5"/>`,
    necro: `<rect x="-36" y="-72" width="16" height="20" fill="${o.off ? R[o.off] : '#4a3a5c'}" stroke="${OL}" stroke-width="2.5"/>`,
    bard: '', druid: '', monk: `<path d="M-18 -84 Q0 -70 18 -84" stroke="${o.off ? R[o.off] : '#8a3a1a'}" stroke-width="4" fill="none" stroke-dasharray="3 3"/>`,
  }[cls] || '';
  const arms = `<path d="M-20 -84 Q-32 -66 -28 -54" stroke="${body}" stroke-width="11" fill="none" stroke-linecap="round"/><path d="M20 -84 Q32 -66 28 -54" stroke="${body}" stroke-width="11" fill="none" stroke-linecap="round"/><circle cx="-28" cy="-54" r="5.5" fill="${sk}" stroke="${OL}" stroke-width="2"/><circle cx="28" cy="-54" r="5.5" fill="${sk}" stroke="${OL}" stroke-width="2"/>`;
  return `<g class="dn-hero dn-h-${cls}"><ellipse cy="2" rx="34" ry="8" fill="#000" opacity=".3"/>${back}${robe}${neck}${arms}${head}${top}${front}</g>`;
}

// monsters, drawn from a few bodies and dressed per kind
function dnFoe(f){
  const OL = DN_OL, c = f.col, c2 = f.col2 || '#2a2234', k = f.size || 1, eye = f.eye || '#ffe08a';
  const eyes = (x, y, r = 3) => `<circle cx="${x - 6}" cy="${y}" r="${r}" fill="${eye}" stroke="${OL}" stroke-width="1.5"/><circle cx="${x + 6}" cy="${y}" r="${r}" fill="${eye}" stroke="${OL}" stroke-width="1.5"/>`;
  let b = '';
  if (f.body === 'blob') b = `<path d="M-40 0 Q-46 -50 0 -60 Q46 -50 40 0Z" fill="${c}" stroke="${OL}" stroke-width="3.5"/><ellipse cx="-14" cy="-40" rx="8" ry="5" fill="#fff" opacity=".35"/>${eyes(0, -30, 4)}<path d="M-8 -16 Q0 -10 8 -16" stroke="${OL}" stroke-width="2.5" fill="none"/>`;
  else if (f.body === 'rat') b = `<path d="M30 -14 Q64 -18 70 -4" stroke="#c88a8a" stroke-width="4" fill="none"/><ellipse cx="0" cy="-20" rx="34" ry="20" fill="${c}" stroke="${OL}" stroke-width="3"/><path d="M-30 -26 Q-52 -24 -54 -14 Q-46 -6 -28 -12Z" fill="${c}" stroke="${OL}" stroke-width="3"/><circle cx="-26" cy="-36" r="8" fill="#c88a8a" stroke="${OL}" stroke-width="2.5"/><circle cx="-40" cy="-22" r="2.5" fill="${eye}"/><circle cx="-54" cy="-15" r="3" fill="#2a1a1a"/><path d="M-14 -2 V0 M14 -2 V0" stroke="${OL}" stroke-width="5"/>`;
  else if (f.body === 'bat') b = `<g class="dn-flap"><path d="M-8 -60 Q-40 -86 -62 -58 Q-46 -60 -40 -48 Q-28 -58 -8 -50Z M8 -60 Q40 -86 62 -58 Q46 -60 40 -48 Q28 -58 8 -50Z" fill="${c2}" stroke="${OL}" stroke-width="3"/></g><ellipse cy="-56" rx="15" ry="17" fill="${c}" stroke="${OL}" stroke-width="3"/><path d="M-10 -70 L-14 -82 L-4 -72 M10 -70 L14 -82 L4 -72" fill="${c}" stroke="${OL}" stroke-width="2.5"/>${eyes(0, -58, 3)}`;
  else if (f.body === 'spider') b = `${[-1, 1].map(s => [0, 1, 2, 3].map(i => `<path d="M${s * 10} -26 Q${s * (30 + i * 8)} ${-50 + i * 10} ${s * (42 + i * 6)} ${-2 + i * 0}" stroke="${OL}" stroke-width="4" fill="none"/>`).join('')).join('')}<ellipse cx="18" cy="-30" rx="26" ry="20" fill="${c2}" stroke="${OL}" stroke-width="3"/><circle cx="-12" cy="-26" r="15" fill="${c}" stroke="${OL}" stroke-width="3"/>${[-18, -12, -6].map(x => `<circle cx="${x}" cy="-30" r="2.4" fill="${eye}"/>`).join('')}<path d="M16 -40 l4 8 l4 -8" stroke="#a8322d" stroke-width="3" fill="none"/>`;
  else if (f.body === 'wraith') b = `<path class="dn-float" d="M-30 -6 Q-34 -80 0 -96 Q34 -80 30 -6 Q20 -18 12 -4 Q4 -18 -4 -4 Q-14 -18 -22 -4 Q-26 -12 -30 -6Z" fill="${c}" stroke="${OL}" stroke-width="3" opacity=".92"/><path d="M-14 -78 Q0 -88 14 -78 L10 -60 H-10Z" fill="#14101a"/>${eyes(0, -70, 3)}`;
  else if (f.body === 'dragon') b = `<path d="M40 -40 Q90 -60 100 -20 Q80 -40 50 -26Z" fill="${c2}" stroke="${OL}" stroke-width="3"/><path d="M-10 -80 Q-70 -150 -120 -96 Q-80 -100 -70 -70 Q-50 -96 -10 -70Z" fill="${c2}" stroke="${OL}" stroke-width="3" class="dn-flap"/><ellipse cx="10" cy="-44" rx="54" ry="34" fill="${c}" stroke="${OL}" stroke-width="3.5"/><path d="M-30 -60 Q-60 -110 -84 -112 Q-96 -100 -80 -90 Q-62 -86 -48 -52Z" fill="${c}" stroke="${OL}" stroke-width="3.5"/><path d="M-84 -112 L-92 -128 M-76 -114 L-78 -132" stroke="${OL}" stroke-width="4"/><circle cx="-82" cy="-104" r="3.5" fill="${eye}"/><path d="M-20 -10 V0 M30 -10 V0" stroke="${OL}" stroke-width="9"/>`;
  else {   // a humanoid: skeleton, goblin, orc, zombie, mage, knight, ogre, minotaur, gargoyle, lich
    const bone = f.kind === 'skel' || f.kind === 'lich';
    b = `<path d="M-14 0 V-40 M14 0 V-40" stroke="${bone ? '#e8e4dc' : c2}" stroke-width="${bone ? 6 : 12}" stroke-linecap="round"/>
      ${f.robe ? `<path d="M-26 0 L-20 -84 Q0 -94 20 -84 L26 0Z" fill="${f.robe}" stroke="${OL}" stroke-width="3"/>` : bone ? `<path d="M-14 -44 V-84 H14 V-44Z" fill="none" stroke="#e8e4dc" stroke-width="5"/>${[-76, -66, -56].map(y => `<path d="M-14 ${y} H14" stroke="#e8e4dc" stroke-width="3.5"/>`).join('')}` : `<path d="M-22 -36 L-20 -86 Q0 -96 20 -86 L22 -36Z" fill="${c}" stroke="${OL}" stroke-width="3"/>`}
      <path d="M-20 -82 Q-34 -64 -30 -50 M20 -82 Q34 -64 30 -50" stroke="${bone ? '#e8e4dc' : c}" stroke-width="${bone ? 5 : 11}" fill="none" stroke-linecap="round"/>
      <circle cy="-106" r="${f.kind === 'goblin' ? 15 : 17}" fill="${bone ? '#e8e4dc' : f.skin || c}" stroke="${OL}" stroke-width="3"/>
      ${f.kind === 'goblin' ? `<path d="M-14 -108 L-30 -116 L-14 -100 M14 -108 L30 -116 L14 -100" fill="${f.skin || c}" stroke="${OL}" stroke-width="2.5"/>` : ''}
      ${f.horns ? `<path d="M-12 -118 Q-26 -136 -34 -128 Q-26 -124 -16 -112 M12 -118 Q26 -136 34 -128 Q26 -124 16 -112" fill="#e8e0c8" stroke="${OL}" stroke-width="2.5"/>` : ''}
      ${f.wings ? `<path d="M-18 -80 Q-60 -110 -70 -60 Q-50 -70 -22 -60Z M18 -80 Q60 -110 70 -60 Q50 -70 22 -60Z" fill="${c2}" stroke="${OL}" stroke-width="3"/>` : ''}
      ${f.hood ? `<path d="M-20 -96 Q-22 -128 0 -130 Q22 -128 20 -96 Q12 -116 0 -117 Q-12 -116 -20 -96Z" fill="${f.hood}" stroke="${OL}" stroke-width="3"/>` : ''}
      ${f.helm ? `<path d="M-17 -108 Q-17 -128 0 -129 Q17 -128 17 -108Z" fill="${f.helm}" stroke="${OL}" stroke-width="3"/><path d="M-10 -106 H10" stroke="${OL}" stroke-width="3"/>` : ''}
      ${bone ? `<circle cx="-6" cy="-108" r="4.5" fill="${OL}"/><circle cx="6" cy="-108" r="4.5" fill="${OL}"/><path d="M-6 -96 H6" stroke="${OL}" stroke-width="2.5"/>` : eyes(0, -106, 3)}
      ${f.kind === 'orc' || f.kind === 'ogre' ? '<path d="M-8 -96 V-102 M8 -96 V-102" stroke="#f4ead2" stroke-width="3.5" stroke-linecap="round"/>' : ''}
      ${f.wep === 'club' ? `<path d="M30 -50 L52 -110" stroke="#6a4a2a" stroke-width="10" stroke-linecap="round"/>` : f.wep === 'blade' ? `<path d="M30 -50 L44 -116" stroke="#c8ccd4" stroke-width="6" stroke-linecap="round"/>` : f.wep === 'staff' ? `<path d="M30 0 V-124" stroke="#3a2a3a" stroke-width="5"/><circle cx="30" cy="-130" r="8" fill="${f.orb || '#a86aff'}" stroke="${OL}" stroke-width="2.5"/>` : f.wep === 'axe' ? `<path d="M30 -46 L40 -120" stroke="#6a4a2a" stroke-width="6"/><path d="M38 -118 Q60 -116 58 -96 Q46 -100 40 -100Z" fill="#c8ccd4" stroke="${OL}" stroke-width="2.5"/>` : ''}`;
  }
  const crown = f.crown ? `<path d="M-14 ${f.crownY || -124} L-10 ${(f.crownY || -124) - 12} L-4 ${(f.crownY || -124) - 4} L0 ${(f.crownY || -124) - 14} L4 ${(f.crownY || -124) - 4} L10 ${(f.crownY || -124) - 12} L14 ${f.crownY || -124}Z" fill="#e8b93a" stroke="${OL}" stroke-width="2.5"/>` : '';
  return `<g class="dn-foe" transform="scale(${-k} ${k})"><ellipse cy="2" rx="${f.body === 'dragon' ? 90 : 40}" ry="9" fill="#000" opacity=".3"/>${b}${crown}</g>`;
}

// little pictures for rooms on the floor map
const DN_ICON = {
  fight: '<path d="M-8 8 L8 -8 M-8 -8 L8 8" stroke="#e8e0d0" stroke-width="3.5" stroke-linecap="round"/><path d="M-10 6 l4 4 M10 6 l-4 4" stroke="#c9a24a" stroke-width="3"/>',
  elite: '<path d="M0 -11 L3 -3 L11 -3 L5 2 L7 10 L0 5 L-7 10 L-5 2 L-11 -3 L-3 -3Z" fill="#e5383b" stroke="#1a1420" stroke-width="1.5"/>',
  boss: '<path d="M-10 4 L-12 -8 L-5 -3 L0 -11 L5 -3 L12 -8 L10 4Z" fill="#e8b93a" stroke="#1a1420" stroke-width="1.5"/><circle cy="-2" r="2" fill="#a8322d"/>',
  trap: '<path d="M-10 8 L-6 -6 L-2 8 L2 -6 L6 8 L10 -6" stroke="#c8ccd4" stroke-width="2.5" fill="none"/>',
  chest: '<rect x="-10" y="-5" width="20" height="13" rx="2" fill="#a8743f" stroke="#1a1420" stroke-width="1.5"/><path d="M-10 -5 Q0 -14 10 -5" fill="#c98f55" stroke="#1a1420" stroke-width="1.5"/><rect x="-2" y="-2" width="4" height="5" fill="#e8b93a"/>',
  camp: '<path d="M-9 8 L9 4 M-9 4 L9 8" stroke="#8a5a2a" stroke-width="3"/><path d="M0 -10 C6 -2 5 3 0 5 C-5 3 -6 -2 0 -10Z" fill="#ffb347"/>',
  stairs: '<path d="M-10 9 H-4 V3 H2 V-3 H8 V-9" stroke="#e8e0d0" stroke-width="3" fill="none"/>',
  start: '<circle r="5" fill="#e8e0d0"/>',
  empty: '',
};

// a room's backdrop: stone walls, an arch behind, torches, a floor. kind adds its props.
function dnRoom(kind, floor){
  const t = Math.min(4, Math.floor((floor - 1) / 3)), wall = ['#3a3646', '#36404a', '#40322e', '#2e2a3e', '#3a2a2a'][t], fl = ['#24222c', '#222a30', '#2a201c', '#1e1a2a', '#241818'][t];
  const torch = x => `<g transform="translate(${x} 150)"><circle r="70" fill="#ffb347" opacity=".08"/><rect x="-6" y="0" width="12" height="20" rx="2" fill="#2a2018"/><path d="M-8 -2 H8 L5 8 H-5Z" fill="#4a3c30"/><path class="dn-fl" d="M0 -24 C8 -12 7 -4 0 -2 C-7 -4 -8 -12 0 -24Z" fill="#ffb347"/><path d="M0 -15 C3 -9 3 -5 0 -4 C-3 -5 -3 -9 0 -15Z" fill="#fff0b0"/></g>`;
  const props = {
    chest: '', camp: `<g transform="translate(640 372)"><ellipse cy="6" rx="60" ry="12" fill="#000" opacity=".3"/><path d="M-40 4 L40 -6 M-40 -6 L40 4" stroke="#6a4522" stroke-width="10" stroke-linecap="round"/><path class="dn-fl" d="M0 -60 C24 -30 20 -10 0 -4 C-20 -10 -24 -30 0 -60Z" fill="#ff8a2a"/><path class="dn-fl" d="M0 -40 C10 -24 9 -12 0 -8 C-9 -12 -10 -24 0 -40Z" fill="#ffe08a"/><circle cy="-20" r="120" fill="#ffb347" opacity=".08"/></g>`,
    trap: `<g transform="translate(640 372)">${Array.from({length: 9}, (_, i) => `<path d="M${-160 + i * 40} 0 L${-148 + i * 40} -34 L${-136 + i * 40} 0Z" fill="#9aa0aa" stroke="${DN_OL}" stroke-width="2.5"/>`).join('')}<rect x="-170" y="0" width="340" height="10" fill="#2a2630"/></g>`,
    stairs: `<g transform="translate(640 372)">${[0, 1, 2, 3, 4].map(i => `<rect x="${-110 + i * 10}" y="${-i * 22}" width="${220 - i * 20}" height="22" fill="${i % 2 ? '#4a4656' : '#56526a'}" stroke="${DN_OL}" stroke-width="2.5"/>`).join('')}<path d="M-60 -110 Q0 -150 60 -110 V-110 H-60Z" fill="#0d0b12"/></g>`,
  }[kind] || '';
  return `<rect width="1280" height="420" fill="${wall}"/>
    <g stroke="#1a1420" stroke-width="2" opacity=".35">${[60, 120, 180, 240, 300].map(y => `<path d="M0 ${y} H1280"/>`).join('')}${Array.from({length: 40}, (_, i) => `<path d="M${(i % 8) * 160 + (Math.floor(i / 8) % 2) * 80} ${Math.floor(i / 8) * 60} v60"/>`).join('')}</g>
    <path d="M520 330 V150 Q640 60 760 150 V330Z" fill="#14101a" stroke="#56506a" stroke-width="8"/>
    ${torch(300)}${torch(980)}
    <rect y="330" width="1280" height="90" fill="${fl}"/><path d="M0 330 H1280" stroke="#56506a" stroke-width="3"/>
    ${props}`;
}

// a treasure chest (open or shut) for the chest room and rewards
const dnChest = (open, col) => `<g><ellipse cy="4" rx="60" ry="10" fill="#000" opacity=".3"/><rect x="-54" y="-50" width="108" height="50" rx="5" fill="#8a5a2a" stroke="${DN_OL}" stroke-width="3.5"/>
  ${open ? `<path d="M-54 -50 L-48 -96 H48 L54 -50Z" fill="#a8743f" stroke="${DN_OL}" stroke-width="3.5"/><ellipse cy="-52" rx="44" ry="8" fill="${col || '#ffe08a'}" opacity=".9"/>` : `<path d="M-54 -50 Q0 -92 54 -50Z" fill="#a8743f" stroke="${DN_OL}" stroke-width="3.5"/>`}
  <path d="M-54 -36 H54" stroke="#c9a24a" stroke-width="5"/><rect x="-8" y="-46" width="16" height="18" rx="2" fill="#e8b93a" stroke="${DN_OL}" stroke-width="2.5"/></g>`;
