"use strict";
/* ============ STYLE TIME: avatar + wardrobe core ============
   Body lives in viewBox 0 0 200 420. Items are SVG strings with
   ${c} as the recolorable main fill. wardrobe.js (generated art)
   pushes more items into WARDROBE after this file loads. */

const WARDROBE = {
  hair: [], tops: [], bottoms: [], dresses: [], shoes: [], hats: [],
  accessories: [], makeup: [],
};

const SKINS = ['#8d5524','#a9714b','#c68642','#d9a066','#e8b48c','#f1c8a0','#f7d9bd','#ffe4cc'];
const COLORS = [
  '#ff4d6d','#ff8fa3','#f15bb5','#ff99c8','#ff9d4d','#ffd166','#e8b84b','#fdfd96',
  '#8ac926','#7bd88f','#2ec4b6','#00f5d4','#4aa8ff','#5e60ce','#9b5de5','#c77dff',
  '#ffffff','#e8e8e8','#9a9a9a','#3a3a3a','#151515','#6b4d2a','#a0785a','#003566',
];

const THEMES = [
  { name:'Summer Day',           emoji:'☀️', tags:['summer','beach','casual','cute'] },
  { name:'Red Carpet Awards',    emoji:'🏆', tags:['fancy','glam','party'] },
  { name:'Holiday Party',        emoji:'🎄', tags:['holiday','cozy','party','fancy'] },
  { name:'Royal Ball',           emoji:'👑', tags:['royal','fancy','glam'] },
  { name:'Beach Vacation',       emoji:'🏖️', tags:['beach','summer','casual'] },
  { name:'Neon Rave Party',      emoji:'🪩', tags:['party','rainbow','rock'] },
  { name:'Winter Wonderland',    emoji:'❄️', tags:['winter','cozy','holiday'] },
  { name:'Wild West Rodeo',      emoji:'🤠', tags:['western','retro','casual'] },
  { name:'Space Explorer',       emoji:'🚀', tags:['space','hero','sporty'] },
  { name:'Pajama Sleepover',     emoji:'🌙', tags:['cozy','cute','casual'] },
  { name:'Rock Star Concert',    emoji:'🎸', tags:['rock','party','glam'] },
  { name:'Under the Sea',        emoji:'🌊', tags:['sea','nature','rainbow'] },
  { name:'Superhero Day',        emoji:'🦸', tags:['hero','sporty','party'] },
  { name:'Old Hollywood',        emoji:'🎬', tags:['retro','glam','fancy'] },
  { name:'Rainbow Everything',   emoji:'🌈', tags:['rainbow','cute','party'] },
  { name:'First Day of School',  emoji:'🎒', tags:['school','casual','cute'] },
  { name:'Spooky Night',         emoji:'🎃', tags:['spooky','party'] },
  { name:'Fairy Tale Forest',    emoji:'🧚', tags:['nature','royal','cute'] },
  { name:'Sports Championship',  emoji:'🏅', tags:['sporty','school','hero'] },
  { name:'Garden Tea Party',     emoji:'🌸', tags:['nature','fancy','cute'] },
  { name:'City Night Out',       emoji:'🌆', tags:['glam','party','casual'] },
  { name:'Picnic in the Park',   emoji:'🧺', tags:['nature','summer','casual','cute'] },
  { name:'Y2K Throwback',        emoji:'📼', tags:['retro','party','rainbow'] },
  { name:'Gothic Romance',       emoji:'🥀', tags:['spooky','fancy','rock'] },
  { name:'Grand Gala Night',     emoji:'💎', tags:['fancy','glam','royal'] },
  { name:'Bows & Ribbons',       emoji:'🎀', tags:['cute','fancy','retro'] },
  { name:'Mermaidcore',          emoji:'🧜', tags:['sea','glam','nature'] },
  { name:'Cozy Cottage',         emoji:'🍄', tags:['nature','cozy','cute'] },
];

/* ---------- pattern textures (applied to any item's main color) ---------- */
const PATTERNS = {
  dots: (c, uid) => `<pattern id="${uid}" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="14" fill="${c}"/><circle cx="4" cy="4" r="2.1" fill="#fff" opacity="0.75"/><circle cx="11" cy="11" r="2.1" fill="#fff" opacity="0.75"/></pattern>`,
  stripes: (c, uid) => `<pattern id="${uid}" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="12" height="12" fill="${c}"/><rect width="5" height="12" fill="#fff" opacity="0.38"/></pattern>`,
  stars: (c, uid) => `<pattern id="${uid}" width="18" height="18" patternUnits="userSpaceOnUse"><rect width="18" height="18" fill="${c}"/><path d="M9 3 L10.4 6.6 L14 7 L11.3 9.4 L12.2 13 L9 11 L5.8 13 L6.7 9.4 L4 7 L7.6 6.6 Z" fill="#fff" opacity="0.7"/></pattern>`,
  hearts: (c, uid) => `<pattern id="${uid}" width="16" height="16" patternUnits="userSpaceOnUse"><rect width="16" height="16" fill="${c}"/><path d="M8 12 Q3.5 8.5 5.5 5.8 Q7.4 4.2 8 6.4 Q8.6 4.2 10.5 5.8 Q12.5 8.5 8 12 Z" fill="#fff" opacity="0.7"/></pattern>`,
  zigzag: (c, uid) => `<pattern id="${uid}" width="16" height="12" patternUnits="userSpaceOnUse"><rect width="16" height="12" fill="${c}"/><path d="M0 8 L4 4 L8 8 L12 4 L16 8" stroke="#fff" stroke-width="2.2" fill="none" opacity="0.6"/></pattern>`,
};
/* SVG ids are document-global: every rendered avatar needs its own uids,
   or a hidden screen's <pattern> can hijack (and blank) the visible one. */
let PT_SEQ = 0;
function newDefs(){ const m = new Map(); m.seq = ++PT_SEQ; return m; }
function patternUid(pat, color, seq){ return 'pt' + (seq||0) + '-' + pat + '-' + String(color).replace('#',''); }

/* ---------- starter items (always present, even offline) ---------- */
WARDROBE.tops.push({
  id:'basic-tee', name:'Basic Tee', tags:['casual','school'], defaultColor:'#ffffff',
  svg:'<path d="M72 108 L56 120 L64 140 L75 133 L75 172 Q100 181 125 172 L125 133 L136 140 L144 120 L128 108 Q100 119 72 108 Z" fill="${c}"/><path d="M88 108 Q100 116 112 108 L110 104 Q100 110 90 104 Z" fill="#00000022"/>',
});
WARDROBE.bottoms.push({
  id:'basic-shorts', name:'Comfy Shorts', tags:['casual','summer','sporty'], defaultColor:'#4aa8ff',
  svg:'<path d="M76 183 Q100 190 124 183 L128 240 Q118 248 104 246 L100 220 L96 246 Q82 248 72 240 Z" fill="${c}"/><path d="M76 183 Q100 190 124 183 L123 194 Q100 200 77 194 Z" fill="#00000018"/>',
});
WARDROBE.hair.push({
  id:'starter-bob', name:'Simple Bob', tags:['casual','cute'], defaultColor:'#6b4d2a',
  svgBack:'<path d="M70 40 Q100 18 130 40 Q140 60 137 92 Q136 106 128 110 L72 110 Q64 106 63 92 Q60 60 70 40 Z" fill="${c}"/>',
  svg:'<path d="M71 42 Q100 20 129 42 Q133 52 132 62 Q120 44 100 44 Q80 44 68 62 Q67 52 71 42 Z" fill="${c}"/><path d="M68 60 Q64 78 66 94 Q60 80 62 62 Z" fill="${c}"/><path d="M132 60 Q136 78 134 94 Q140 80 138 62 Z" fill="${c}"/>',
});
WARDROBE.makeup.push(
  { id:'mk-lips', name:'Lipstick', slot:'lips', tags:['glam'], defaultColor:'#ff4d6d',
    svg:'<path d="M92 77 Q96 73.5 100 77 Q104 73.5 108 77 Q104 84.5 100 84.5 Q96 84.5 92 77 Z" fill="${c}"/>' },
  { id:'mk-blush', name:'Blush', slot:'blush', tags:['cute'], defaultColor:'#ff8fa3',
    svg:'<ellipse cx="83" cy="70" rx="6" ry="3.5" fill="${c}" opacity="0.45"/><ellipse cx="117" cy="70" rx="6" ry="3.5" fill="${c}" opacity="0.45"/>' },
  { id:'mk-shadow', name:'Eyeshadow', slot:'eyes', tags:['glam','party'], defaultColor:'#9b5de5',
    svg:'<path d="M83 55.5 Q88 51 93 55.5" stroke="${c}" stroke-width="5" fill="none" stroke-linecap="round" opacity="0.65"/><path d="M107 55.5 Q112 51 117 55.5" stroke="${c}" stroke-width="5" fill="none" stroke-linecap="round" opacity="0.65"/>' },
  { id:'mk-freckles', name:'Freckles', slot:'freckles', tags:['cute','nature'], defaultColor:'#b5794f',
    svg:'<g fill="${c}" opacity="0.55"><circle cx="84" cy="68" r="1.3"/><circle cx="89" cy="71" r="1.1"/><circle cx="80" cy="72" r="1.1"/><circle cx="116" cy="68" r="1.3"/><circle cx="111" cy="71" r="1.1"/><circle cx="120" cy="72" r="1.1"/></g>' },
);

const ACC_SLOTS = ['outer','glasses','earrings','necklace','bag','extra'];
const MK_SLOTS = ['lips','blush','eyes','freckles'];

/* outerwear: open jackets layered OVER any top or dress */
WARDROBE.accessories.push(
  { id:'denim-jacket', name:'Denim Jacket', slot:'outer', tags:['casual','retro','school'], defaultColor:'#4aa8ff',
    svg:'<path d="M72 106 L59 114 L58 204 Q58 212 65 212 Q72 212 71 204 L71 128 Z" fill="${c}"/><path d="M128 106 L141 114 L142 204 Q142 212 135 212 Q128 212 129 204 L129 128 Z" fill="${c}"/><path d="M73 108 Q85 114 91 121 L91 197 Q81 195 72 190 Z" fill="${c}"/><path d="M127 108 Q115 114 109 121 L109 197 Q119 195 128 190 Z" fill="${c}"/><path d="M73 108 L88 116 L82 124 Z" fill="#fff" opacity="0.85"/><path d="M127 108 L112 116 L118 124 Z" fill="#fff" opacity="0.85"/><path d="M76 150 L89 153 M111 153 L124 150" stroke="#00000033" stroke-width="2.5" stroke-linecap="round"/><circle cx="88" cy="132" r="1.8" fill="#e8b84b"/><circle cx="112" cy="132" r="1.8" fill="#e8b84b"/>' },
  { id:'cozy-cardigan', name:'Cozy Cardigan', slot:'outer', tags:['cozy','winter','casual'], defaultColor:'#e0a26b',
    svg:'<path d="M72 106 L59 115 L58 205 Q58 213 65 213 Q72 213 71 205 L71 128 Z" fill="${c}"/><path d="M128 106 L141 115 L142 205 Q142 213 135 213 Q128 213 129 205 L129 128 Z" fill="${c}"/><path d="M73 108 Q85 115 90 122 L90 226 Q80 232 71 226 Z" fill="${c}"/><path d="M127 108 Q115 115 110 122 L110 226 Q120 232 129 226 Z" fill="${c}"/><path d="M74 130 L88 134 M74 152 L88 156 M74 174 L88 178" stroke="#00000022" stroke-width="3" stroke-linecap="round"/><circle cx="88" cy="144" r="2" fill="#fff" opacity="0.8"/><circle cx="88" cy="166" r="2" fill="#fff" opacity="0.8"/>' },
  { id:'sparkle-blazer', name:'Sparkle Blazer', slot:'outer', tags:['glam','fancy','party'], defaultColor:'#9b5de5',
    svg:'<path d="M70 104 L57 113 L57 200 Q57 208 64 208 Q71 208 70 200 L70 126 Z" fill="${c}"/><path d="M130 104 L143 113 L143 200 Q143 208 136 208 Q129 208 130 200 L130 126 Z" fill="${c}"/><path d="M71 104 Q85 112 92 122 L92 186 Q81 184 71 179 Z" fill="${c}"/><path d="M129 104 Q115 112 108 122 L108 186 Q119 184 129 179 Z" fill="${c}"/><path d="M71 104 L90 114 L84 126 L71 116 Z" fill="#000" opacity="0.18"/><path d="M129 104 L110 114 L116 126 L129 116 Z" fill="#000" opacity="0.18"/><g fill="#fff" opacity="0.85"><circle cx="80" cy="140" r="1.4"/><circle cx="86" cy="160" r="1.4"/><circle cx="78" cy="172" r="1.2"/><circle cx="120" cy="140" r="1.4"/><circle cx="114" cy="160" r="1.4"/><circle cx="122" cy="172" r="1.2"/></g>' },
);

/* ---------- outfit model ---------- */
function newOutfit(){
  return {
    skin: SKINS[4],
    hair: { id:'starter-bob', color:'#6b4d2a' },
    top:  { id:'basic-tee', color:'#ffffff' },
    bottom: { id:'basic-shorts', color:'#4aa8ff' },
    dress: null, shoes: null, hat: null,
    acc: { glasses:null, earrings:null, necklace:null, bag:null, extra:null },
    makeup: { lips:null, blush:null, eyes:null, freckles:null },
  };
}
function randomOutfit(themeTags){
  const o = newOutfit();
  o.skin = pick(SKINS);
  const col = () => pick(COLORS);
  const grab = (cat) => {
    const pool = WARDROBE[cat];
    if(!pool.length) return null;
    if(themeTags && Math.random() < 0.7){
      const match = pool.filter(i => i.tags.some(t => themeTags.includes(t)));
      if(match.length) return pick(match);
    }
    return pick(pool);
  };
  const h = grab('hair'); if(h) o.hair = { id:h.id, color:col() };
  if(Math.random() < 0.5 && WARDROBE.dresses.length){
    const d = grab('dresses'); o.dress = { id:d.id, color:col() }; o.top = null; o.bottom = null;
  } else {
    const t = grab('tops'); if(t) o.top = { id:t.id, color:col() };
    const b = grab('bottoms'); if(b) o.bottom = { id:b.id, color:col() };
  }
  const s = grab('shoes'); if(s) o.shoes = { id:s.id, color:col() };
  if(Math.random() < 0.55){ const ht = grab('hats'); if(ht) o.hat = { id:ht.id, color:col() }; }
  ACC_SLOTS.forEach(slot => {
    if(Math.random() < 0.4){
      const pool = WARDROBE.accessories.filter(i => i.slot === slot);
      if(pool.length){ const a = pick(pool); o.acc[slot] = { id:a.id, color:col() }; }
    }
  });
  MK_SLOTS.forEach(slot => {
    if(Math.random() < 0.35){
      const pool = WARDROBE.makeup.filter(i => i.slot === slot);
      if(pool.length){ const m = pick(pool); o.makeup[slot] = { id:m.id, color:col() }; }
    }
  });
  if(Math.random() < 0.25){                       // NPCs love a pattern
    const target = o.dress || o.top;
    if(target) target.pattern = pick(Object.keys(PATTERNS));
  }
  return o;
}
function pick(a){ return a[Math.floor(Math.random()*a.length)]; }

function findItem(cat, id){ return WARDROBE[cat].find(i => i.id === id) || null; }
/* defs: optional Map collecting <pattern> definitions for the enclosing <svg> */
function paintFor(color, pattern, defs){
  if(pattern && PATTERNS[pattern] && defs){
    const uid = patternUid(pattern, color, defs.seq);
    if(!defs.has(uid)) defs.set(uid, PATTERNS[pattern](color, uid));
    return 'url(#' + uid + ')';
  }
  return color;
}
function renderItem(item, color, pattern, defs){
  if(!item || !item.svg) return '';
  return item.svg.replaceAll('${c}', paintFor(color || item.defaultColor, pattern, defs));
}
function renderItemBack(item, color, pattern, defs){
  if(!item || !item.svgBack) return '';
  return item.svgBack.replaceAll('${c}', paintFor(color || item.defaultColor, pattern, defs));
}

/* how well an outfit matches a theme (0..n), used by NPC judges */
function themeScore(outfit, themeTags){
  let score = 0;
  const check = (cat, wear) => {
    if(!wear) return;
    const it = findItem(cat, wear.id);
    if(it && it.tags.some(t => themeTags.includes(t))) score++;
  };
  check('hair', outfit.hair); check('tops', outfit.top); check('bottoms', outfit.bottom);
  check('dresses', outfit.dress); check('shoes', outfit.shoes); check('hats', outfit.hat);
  ACC_SLOTS.forEach(s => { if(outfit.acc[s]){ const it = findItem('accessories', outfit.acc[s].id); if(it && it.tags.some(t=>themeTags.includes(t))) score++; } });
  MK_SLOTS.forEach(s => { if(outfit.makeup[s]){ const it = findItem('makeup', outfit.makeup[s].id); if(it && it.tags.some(t=>themeTags.includes(t))) score++; } });
  return score;
}

/* ---------- render the full doll ---------- */
function bodySvg(skin){
  return `
  <path d="M68 112 C60 145 59 180 59 212" stroke="${skin}" stroke-width="12" fill="none" stroke-linecap="round"/>
  <path d="M132 112 C140 145 141 180 141 212" stroke="${skin}" stroke-width="12" fill="none" stroke-linecap="round"/>
  <circle cx="59" cy="218" r="7" fill="${skin}"/>
  <circle cx="141" cy="218" r="7" fill="${skin}"/>
  <path d="M88 228 C87 260 86 285 86 308" stroke="${skin}" stroke-width="17" fill="none" stroke-linecap="round"/>
  <path d="M86 306 C85 340 85 365 85 392" stroke="${skin}" stroke-width="11" fill="none" stroke-linecap="round"/>
  <path d="M112 228 C113 260 114 285 114 308" stroke="${skin}" stroke-width="17" fill="none" stroke-linecap="round"/>
  <path d="M114 306 C115 340 115 365 115 392" stroke="${skin}" stroke-width="11" fill="none" stroke-linecap="round"/>
  <ellipse cx="84" cy="402" rx="13" ry="8" fill="${skin}"/>
  <ellipse cx="116" cy="402" rx="13" ry="8" fill="${skin}"/>
  <rect x="94" y="84" width="12" height="22" rx="5" fill="${skin}"/>
  <path d="M72 106 C90 99 110 99 128 106 C130 130 128 150 124 168 C121 180 120 182 120 185 C119 205 124 215 132 225 L68 225 C76 215 81 205 80 185 C80 182 79 180 76 168 C72 150 70 130 72 106 Z" fill="${skin}"/>
  <ellipse cx="100" cy="58" rx="29" ry="33" fill="${skin}"/>`;
}
function faceSvg(){
  return `
  <path d="M81 47 Q87 43.5 93 47" stroke="#00000055" stroke-width="2.2" fill="none" stroke-linecap="round"/>
  <path d="M107 47 Q113 43.5 119 47" stroke="#00000055" stroke-width="2.2" fill="none" stroke-linecap="round"/>
  <ellipse cx="88" cy="60" rx="4.6" ry="6.2" fill="#33231f"/>
  <ellipse cx="112" cy="60" rx="4.6" ry="6.2" fill="#33231f"/>
  <circle cx="89.6" cy="57.6" r="1.7" fill="#fff"/>
  <circle cx="113.6" cy="57.6" r="1.7" fill="#fff"/>
  <path d="M83 55 L80 53 M84.5 52.5 L82 50" stroke="#33231f" stroke-width="1.4" stroke-linecap="round"/>
  <path d="M117 55 L120 53 M115.5 52.5 L118 50" stroke="#33231f" stroke-width="1.4" stroke-linecap="round"/>
  <path d="M100 66 Q98 70 100 71.5" stroke="#00000026" stroke-width="2" fill="none" stroke-linecap="round"/>
  <path d="M93 78 Q100 84 107 78" stroke="#8a4b4b" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
}

function renderAvatar(outfit, cls){
  const o = outfit || newOutfit();
  const layers = [];
  const defs = newDefs();
  const put = (cat, w) => { if(w) layers.push(renderItem(findItem(cat, w.id), w.color, w.pattern, defs)); };
  const hairItem = o.hair && findItem('hair', o.hair.id);
  if(o.acc.extra) put('accessories', o.acc.extra);                     // wings behind everything
  if(hairItem) layers.push(renderItemBack(hairItem, o.hair.color, o.hair.pattern, defs)); // hair mass behind body
  layers.push(bodySvg(o.skin));
  layers.push(faceSvg());
  MK_SLOTS.forEach(s => put('makeup', o.makeup[s]));
  put('shoes', o.shoes);
  put('bottoms', o.bottom);
  put('tops', o.top);
  put('dresses', o.dress);
  put('accessories', o.acc.necklace);
  put('accessories', o.acc.outer);                                     // jacket over top/dress
  put('accessories', o.acc.bag);
  if(hairItem) layers.push(renderItem(hairItem, o.hair.color, o.hair.pattern, defs));     // hair front
  put('hats', o.hat);
  put('accessories', o.acc.glasses);
  put('accessories', o.acc.earrings);
  const defsStr = defs.size ? `<defs>${[...defs.values()].join('')}</defs>` : '';
  return `<svg class="${cls||''}" viewBox="0 0 200 420" xmlns="http://www.w3.org/2000/svg">${defsStr}${layers.join('')}</svg>`;
}

/* sanitize an outfit that arrived over the network */
function cleanOutfit(raw){
  const o = newOutfit();
  if(!raw || typeof raw !== 'object') return o;
  const color = c => (typeof c === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(c)) ? c : null;
  if(color(raw.skin) && SKINS.concat(COLORS).includes(raw.skin)) o.skin = raw.skin;
  const wear = (cat, w) => {
    if(!w || typeof w !== 'object' || !findItem(cat, w.id)) return null;
    return { id: w.id, color: color(w.color) || findItem(cat, w.id).defaultColor,
             pattern: PATTERNS[w.pattern] ? w.pattern : null };
  };
  o.hair = wear('hair', raw.hair) || o.hair;
  o.top = wear('tops', raw.top);
  o.bottom = wear('bottoms', raw.bottom);
  o.dress = wear('dresses', raw.dress);
  if(!o.dress && !o.top && !o.bottom){ o.top = newOutfit().top; o.bottom = newOutfit().bottom; }
  o.shoes = wear('shoes', raw.shoes);
  o.hat = wear('hats', raw.hat);
  ACC_SLOTS.forEach(s => { o.acc[s] = (raw.acc && wear('accessories', raw.acc[s])) || null; });
  MK_SLOTS.forEach(s => { o.makeup[s] = (raw.makeup && wear('makeup', raw.makeup[s])) || null; });
  return o;
}
