"use strict";
/* ============ STYLE TIME: game flow ============
   Modes: solo (3 NPC stylists), host (runs the room), guest.
   Round: theme reveal -> dress (2:30) -> runway walks + star
   votes -> podium. Host is the authority in multiplayer. */

const DRESS_MS = 300000;              // 5 minutes, like the real thing
const WALK_MS = 15000;                // 15s per runway walk
const INTERMISSION_S = 30;            // podium countdown before the next round
const MAX_PLAYERS = 8;
const NPC_NAMES = ['Coco','Remy','Blair','Juno','Pixel'];

/* ---------- style points + model ranks (per device) ---------- */
const AWARDS = [100, 70, 50];         // 1st / 2nd / 3rd; everyone else gets 20
const AWARD_PLAY = 20;
const RANKS = [
  { min:0,    title:'New Stylist',    icon:'🌱' },
  { min:150,  title:'Rising Star',    icon:'🌟' },
  { min:400,  title:'Trendsetter',    icon:'🔥' },
  { min:800,  title:'Runway Royalty', icon:'👑' },
  { min:1500, title:'Fashion Legend', icon:'💎' },
];
function getPoints(){ return parseInt(localStorage.getItem('styletime.points')) || 0; }
function addPoints(n){ localStorage.setItem('styletime.points', String(getPoints() + n)); }
function rankFor(pts){
  let r = RANKS[0];
  RANKS.forEach(x => { if(pts >= x.min) r = x; });
  return r;
}
function myRankTitle(){ const r = rankFor(getPoints()); return r.icon + ' ' + r.title; }

/* ---------- runway poses ---------- */
const POSES = {
  twirl: { label:'💫 Twirl',  emoji:'💫' },
  hop:   { label:'🌟 Hop',    emoji:'⭐' },
  kiss:  { label:'💖 Kiss',   emoji:'💖' },
  strike:{ label:'📸 Pose',   emoji:'✨' },
};
const IS_LOCAL = (location.hostname === 'localhost' || location.hostname === '127.0.0.1');

const ME = {
  id: 'p' + Math.random().toString(16).slice(2, 10),
  name: (localStorage.getItem('styletime.name') || '').slice(0, 14),
};

const G = {
  mode: null, room: null, phase: 'home',
  theme: null, lastThemeName: null, endsAt: 0, seq: 0,
  myOutfit: null, ready: false, spectator: false,
  roster: [],            // [{id,name,npc,outfit,ready,lastSeen}]
  order: [], walkIdx: -1, walkEndsAt: 0,
  votes: {},             // contestantId -> { voterId: stars }
  myVotes: {},           // contestantId -> stars (local echo)
  results: null,
  timers: { tick:null, ping:null, hb:null, hostWatch:null },
  colorTarget: null,     // {cat, slot} the swatches recolor
  dressTab: 'hair',
};

/* ---------------- tiny audio ---------------- */
let AC = null;
function ac(){ if(!AC){ AC = new (window.AudioContext||window.webkitAudioContext)(); } return AC; }
function sfx(kind){
  try{
    const c = ac(), t = c.currentTime;
    const mk = (f, f2, dur, type, vol, when) => {
      const o = c.createOscillator(), g = c.createGain();
      o.type = type||'triangle'; o.frequency.setValueAtTime(f, t+when);
      if(f2) o.frequency.exponentialRampToValueAtTime(f2, t+when+dur);
      g.gain.setValueAtTime(vol, t+when);
      g.gain.exponentialRampToValueAtTime(0.0001, t+when+dur);
      o.connect(g).connect(c.destination); o.start(t+when); o.stop(t+when+dur+0.05);
    };
    if(kind==='click') mk(660, 880, 0.07, 'triangle', 0.08, 0);
    if(kind==='wear') mk(520, 780, 0.12, 'sine', 0.12, 0);
    if(kind==='ding') mk(880, 1320, 0.3, 'sine', 0.14, 0);
    if(kind==='star'){ mk(740, 1100, 0.12, 'triangle', 0.12, 0); mk(1100, 1480, 0.15, 'triangle', 0.1, 0.07); }
    if(kind==='reveal'){ [440,554,659].forEach((f,i)=>mk(f, null, 0.35, 'triangle', 0.12, i*0.12)); }
    if(kind==='fanfare'){ [523,659,784,1047].forEach((f,i)=>mk(f, null, 0.4, 'triangle', 0.13, i*0.14)); mk(1319,null,0.7,'triangle',0.12,0.56); }
    if(kind==='flash') mk(2200, 900, 0.08, 'square', 0.03, 0);
  }catch(e){}
}

/* ---------------- helpers ---------------- */
const $ = id => document.getElementById(id);
function esc(s){ return String(s).replace(/[<>&"']/g, m => ({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[m])); }
function cleanName(s){ return String(s||'').replace(/[<>&"'\\]/g,'').trim().slice(0,14); }
function showScreen(id){
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  $(id).classList.add('active');
}
let toastTimer = null;
function toast(msg, ms){
  const t = $('toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), ms||2600);
}
function meRow(){ return G.roster.find(p => p.id === ME.id); }
function humanRoster(){ return G.roster.filter(p => !p.npc); }
function pickTheme(){
  let t;
  do { t = THEMES[Math.floor(Math.random()*THEMES.length)]; } while(THEMES.length > 1 && t.name === G.lastThemeName);
  G.lastThemeName = t.name;
  return t;
}
function stopTimers(){
  Object.keys(G.timers).forEach(k => { clearInterval(G.timers[k]); clearTimeout(G.timers[k]); G.timers[k] = null; });
}

/* ---------------- home ---------------- */
function initHome(){
  $('nameInput').value = ME.name;
  const rk = rankFor(getPoints());
  $('rankBadge').innerHTML = getPoints() > 0
    ? `${rk.icon} <b>${esc(rk.title)}</b> · ${getPoints()} style points`
    : `${rk.icon} <b>${esc(rk.title)}</b> · win rounds to rank up!`;
  const params = new URLSearchParams(location.search);
  const r = (params.get('room')||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,5);
  if(r){ $('joinCode').value = r; }
  showScreen('scrHome');
}
function grabName(){
  const n = cleanName($('nameInput').value);
  if(!n){ toast('Pick a name first! ✏️'); $('nameInput').focus(); return null; }
  ME.name = n; localStorage.setItem('styletime.name', n);
  return n;
}
function loadMyOutfit(){
  try{ G.myOutfit = cleanOutfit(JSON.parse(localStorage.getItem('styletime.outfit'))); }
  catch(e){ G.myOutfit = newOutfit(); }
  if(!G.myOutfit) G.myOutfit = newOutfit();
}
function saveMyOutfit(){ try{ localStorage.setItem('styletime.outfit', JSON.stringify(G.myOutfit)); }catch(e){} }

/* ---------------- solo ---------------- */
function startSolo(){
  if(!grabName()) return;
  ac(); sfx('ding');
  G.mode = 'solo'; G.room = null; G.spectator = false;
  loadMyOutfit();
  const npcs = [...NPC_NAMES].sort(() => Math.random()-0.5).slice(0,3);
  G.roster = [
    { id: ME.id, name: ME.name, npc: false, outfit: G.myOutfit, ready: false, rank: myRankTitle() },
    ...npcs.map((n,i) => {
      const r = RANKS[Math.floor(Math.random()*RANKS.length)];
      return { id:'npc'+i, name:n, npc:true, outfit:null, ready:true, rank: r.icon + ' ' + r.title };
    }),
  ];
  startRound(pickTheme());
}

/* ---------------- multiplayer ---------------- */
async function hostGame(){
  if(!grabName()) return;
  ac();
  $('btnHost').disabled = true; $('btnJoin').disabled = true;
  toast('Connecting... 📡', 6000);
  try{ await NET.connect(); }
  catch(e){ toast('Could not reach the party line. Try again or play Practice!', 4200); $('btnHost').disabled=false; $('btnJoin').disabled=false; return; }
  G.mode = 'host'; G.room = NET.code(); G.spectator = false;
  loadMyOutfit();
  G.roster = [{ id: ME.id, name: ME.name, npc:false, outfit: G.myOutfit, ready:false, lastSeen: Date.now(), rank: myRankTitle() }];
  await NET.join(G.room, onNetMsg);
  $('btnHost').disabled = false; $('btnJoin').disabled = false;
  G.phase = 'lobby';
  G.timers.ping = setInterval(hostPing, 4000);
  renderLobby(); showScreen('scrLobby'); sfx('ding');
}
async function joinGame(){
  if(!grabName()) return;
  ac();
  const code = ($('joinCode').value||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,5);
  if(code.length !== 5){ toast('Type the 5-letter room code'); return; }
  $('btnHost').disabled = true; $('btnJoin').disabled = true;
  toast('Connecting... 📡', 6000);
  try{ await NET.connect(); }
  catch(e){ toast('Could not reach the party line. Try again in a minute!', 4200); $('btnHost').disabled=false; $('btnJoin').disabled=false; return; }
  G.mode = 'guest'; G.room = code;
  loadMyOutfit();
  await NET.join(code, onNetMsg);
  G.awaitingWelcome = true;
  NET.send({ t:'hello', from: ME.id, name: ME.name, rank: myRankTitle() });
  let answered = false;
  G.onWelcome = () => { answered = true; };
  setTimeout(() => {
    if(!answered){
      G.awaitingWelcome = false;
      NET.leave(); G.mode = null;
      toast('No room with that code is open right now 🤔', 3600);
      $('btnHost').disabled = false; $('btnJoin').disabled = false;
    }
  }, 6000);
}

function hostPing(){
  if(G.mode !== 'host') return;
  const now = Date.now();
  // prune silent guests (never during a runway walk)
  if(G.phase !== 'runway'){
    const before = G.roster.length;
    G.roster = G.roster.filter(p => p.id === ME.id || p.npc || (now - (p.lastSeen||0)) < 40000);
    if(G.roster.length !== before) broadcastRoster();
  }
  NET.send({ t:'ping', from: ME.id, seq: G.seq, phase: G.phase, theme: G.theme,
    remainMs: Math.max(0, G.endsAt - now),
    roster: G.roster.map(p => ({ id:p.id, name:p.name })) });
}
function broadcastRoster(){
  NET.send({ t:'roster', from: ME.id, players: G.roster.map(p => ({ id:p.id, name:p.name, rank:p.rank })) });
  if(G.phase === 'lobby') renderLobby();
}
function cleanRank(s){
  const hit = RANKS.find(r => (r.icon + ' ' + r.title) === s);
  return hit ? (hit.icon + ' ' + hit.title) : (RANKS[0].icon + ' ' + RANKS[0].title);
}

function onNetMsg(m){
  if(!m || m.from === ME.id) return;
  const host = G.mode === 'host';

  if(host){
    if(m.t === 'hello'){
      if(G.roster.length >= MAX_PLAYERS){ NET.send({ t:'full', from: ME.id, to: m.from }); return; }
      let p = G.roster.find(x => x.id === m.from);
      if(!p){
        let name = cleanName(m.name) || 'Stylist';
        while(G.roster.some(x => x.name === name)) name = name.slice(0,12) + '​' + Math.floor(Math.random()*90+10);
        p = { id: m.from, name, npc:false, outfit:null, ready:false, lastSeen: Date.now(),
              spectator: G.phase !== 'lobby', rank: cleanRank(m.rank) };
        G.roster.push(p);
        sfx('ding'); if(G.phase === 'lobby') toast(name + ' joined! 🎉');
      }
      p.lastSeen = Date.now(); p.rank = cleanRank(m.rank);
      NET.send({ t:'welcome', from: ME.id, to: m.from, name: p.name,
        phase: G.phase, theme: G.theme, remainMs: Math.max(0, G.endsAt - Date.now()),
        roster: G.roster.map(x => ({ id:x.id, name:x.name, rank:x.rank })) });
      broadcastRoster();
      return;
    }
    const p = G.roster.find(x => x.id === m.from);
    if(!p) return;
    p.lastSeen = Date.now();
    if(m.t === 'hb') return;
    if(m.t === 'pose'){ applyRemotePose(m); return; }
    if(m.t === 'bye'){
      G.roster = G.roster.filter(x => x.id !== m.from);
      broadcastRoster(); return;
    }
    if(m.t === 'outfit' && (G.phase === 'dress' || G.phase === 'collect')){
      p.outfit = cleanOutfit(m.outfit); p.ready = !!m.ready;
      if(G.phase === 'dress' && activePlayers().every(x => x.ready || x.npc)) hostEndDress();
      return;
    }
    if(m.t === 'vote' && G.phase === 'runway'){
      recordVote(m.from, m.for, m.stars); return;
    }
    return;
  }

  /* ----- guest side ----- */
  if(m.t === 'full'){ if(m.to === ME.id){ NET.leave(); G.mode = null; toast('That room is full (8 max)!', 3600); } return; }
  if(m.t === 'welcome'){
    if(m.to !== ME.id) return;
    G.hostId = m.from; G.hostSeen = Date.now();
    if(!G.awaitingWelcome) return;   // re-hello refresh, not a fresh join
    G.awaitingWelcome = false;
    if(G.onWelcome) G.onWelcome();
    ME.roomName = m.name;
    G.phase = 'lobby';
    G.roster = (m.roster||[]).map(x => ({ id:x.id, name:cleanName(x.name), npc:false, rank:cleanRank(x.rank) }));
    G.hostSeen = Date.now();
    G.timers.hb = setInterval(() => NET.send({ t:'hb', from: ME.id }), 4000);
    G.timers.hostWatch = setInterval(guestWatchHost, 4000);
    if(m.phase === 'lobby'){ renderLobby(); showScreen('scrLobby'); sfx('ding'); }
    else { renderLobby(); showScreen('scrLobby'); toast('Round in progress. You are in for the NEXT round! 🍿', 5000); }
    return;
  }
  if(G.mode !== 'guest') return;
  if(m.t === 'pose'){ applyRemotePose(m); return; }
  if(m.from === G.hostId) G.hostSeen = Date.now();
  else return;                                   // other guests' traffic: poses only
  if(m.t === 'roster'){
    G.roster = (m.players||[]).map(x => ({ id:x.id, name:cleanName(x.name), npc:false, rank:cleanRank(x.rank) }));
    if(G.phase === 'lobby') renderLobby();
    return;
  }
  if(m.t === 'ping'){
    if(m.phase === 'dress' && G.phase === 'dress'){ G.endsAt = Date.now() + m.remainMs; }
    return;
  }
  if(m.t === 'phase' && m.phase === 'dress'){
    if(m.seq <= G.seq) return;
    G.seq = m.seq; G.theme = m.theme; G.spectator = false;
    G.endsAt = Date.now() + m.remainMs;
    beginDress(); return;
  }
  if(m.t === 'runway'){
    if(m.seq < G.seq) return;
    G.seq = m.seq;
    G.order = (m.order||[]).map(w => ({ id:w.id, name:cleanName(w.name), outfit: cleanOutfit(w.outfit) }));
    beginRunway(m.perMs || WALK_MS, m.startInMs || 1200);
    return;
  }
  if(m.t === 'results'){
    G.results = (m.rows||[]).map(r => ({ id:r.id, name:cleanName(r.name), avg:+r.avg||0, count:+r.count||0, outfit: cleanOutfit(r.outfit) }));
    showPodium(); return;
  }
  if(m.t === 'backlobby'){ G.phase = 'lobby'; renderLobby(); showScreen('scrLobby'); return; }
}
function guestWatchHost(){
  if(G.mode !== 'guest') return;
  if(Date.now() - (G.hostSeen||0) > 40000){
    leaveToHome('The host left, so the room closed. 💨');
  }
}
function activePlayers(){ return G.roster.filter(p => !p.spectator); }

/* ---------------- round flow ---------------- */
function startRound(theme){          // host + solo entry point
  G.theme = theme; G.seq++;
  G.roster.forEach(p => { p.ready = p.npc ? true : false; p.spectator = false; if(!p.npc) p.outfit = null; });
  const mine = meRow(); if(mine) mine.outfit = G.myOutfit;
  G.endsAt = Date.now() + DRESS_MS;
  if(G.mode === 'host'){
    NET.send({ t:'phase', from: ME.id, seq: G.seq, phase:'dress', theme, remainMs: DRESS_MS });
  }
  beginDress();
}

function beginDress(){
  G.phase = 'dress'; G.ready = false; G.awarded = false;
  clearInterval(G.timers.inter); G.timers.inter = null;
  G.votes = {}; G.myVotes = {}; G.results = null;
  $('themeBanner').innerHTML = `${G.theme.emoji} <b>${esc(G.theme.name)}</b>`;
  $('btnDone').disabled = false; $('btnDone').textContent = 'I\u2019M DONE ✨';
  $('dressLocked').classList.remove('show');
  buildTabs(); showTab(G.dressTab || 'hair');
  renderPreview();
  showScreen('scrDress');
  sfx('reveal');
  revealTheme();
  clearInterval(G.timers.tick);
  G.timers.tick = setInterval(dressTick, 250);
}
function revealTheme(){
  const r = $('themeReveal');
  r.innerHTML = `<div class="revealCard"><div class="revealKicker">THE THEME IS</div>
    <div class="revealEmoji">${G.theme.emoji}</div>
    <div class="revealName">${esc(G.theme.name)}</div></div>`;
  r.classList.add('show');
  setTimeout(() => r.classList.remove('show'), 2600);
}
function dressTick(){
  const left = Math.max(0, G.endsAt - Date.now());
  const pct = 100 * left / DRESS_MS;
  $('timeFill').style.width = pct + '%';
  const s = Math.ceil(left/1000);
  $('timeText').textContent = Math.floor(s/60) + ':' + String(s%60).padStart(2,'0');
  $('timeFill').classList.toggle('low', left < 30000);
  if(left <= 0){
    clearInterval(G.timers.tick);
    if(G.mode === 'guest'){ submitOutfit(); lockDress(); }
    else hostEndDress();
  }
}
function markDone(){
  if(G.ready) return;
  G.ready = true; sfx('ding');
  $('btnDone').disabled = true; $('btnDone').textContent = 'WAITING... 💅';
  const mine = meRow(); if(mine) mine.ready = true;
  if(G.mode === 'guest'){ submitOutfit(); return; }
  if(activePlayers().every(p => p.ready || p.npc)) hostEndDress();
}
function submitOutfit(){
  saveMyOutfit();
  if(G.mode === 'guest') NET.send({ t:'outfit', from: ME.id, outfit: G.myOutfit, ready: G.ready });
}
function lockDress(){
  clearInterval(G.timers.tick);
  $('dressLocked').classList.add('show');
}
function hostEndDress(){               // host + solo
  if(G.phase !== 'dress') return;
  G.phase = 'collect';
  clearInterval(G.timers.tick);
  lockDress();
  saveMyOutfit();
  const mine = meRow(); if(mine) mine.outfit = G.myOutfit;
  G.roster.forEach(p => { if(p.npc) p.outfit = randomOutfit(G.theme.tags); });
  const waitMs = (G.mode === 'host') ? 3000 : 600;   // let guest outfits arrive
  setTimeout(() => {
    const walkers = activePlayers().filter(p => p.outfit);
    G.order = walkers.map(p => ({ id:p.id, name:p.name, rank:p.rank, outfit:p.outfit }))
                     .sort(() => Math.random()-0.5);
    if(G.mode === 'host'){
      G.seq++;
      NET.send({ t:'runway', from: ME.id, seq: G.seq, perMs: WALK_MS, startInMs: 1500,
        order: G.order });
      beginRunway(WALK_MS, 1500);
    } else {
      beginRunway(WALK_MS, 800);
    }
  }, waitMs);
}

/* ---------------- runway ---------------- */
function beginRunway(perMs, startInMs){
  G.phase = 'runway'; G.walkIdx = -1;
  showScreen('scrRunway');
  $('walkStage').innerHTML = '';
  $('voteRow').classList.remove('show');
  $('walkerName').textContent = 'Lights... camera...';
  $('walkCount').textContent = '';
  sfx('reveal');
  clearInterval(G.timers.tick);
  setTimeout(() => nextWalk(perMs), startInMs);
}
function nextWalk(perMs){
  G.walkIdx++;
  if(G.walkIdx >= G.order.length){ endRunway(); return; }
  const w = G.order[G.walkIdx];
  const isMe = w.id === ME.id;
  const rankChip = w.rank ? ' <span class="rankChip">' + esc(w.rank) + '</span>' : '';
  $('walkerName').innerHTML = (isMe ? '⭐ <b>' + esc(w.name) + '</b> (that\u2019s you!)' : '<b>' + esc(w.name) + '</b>') + rankChip;
  $('walkCount').textContent = (G.walkIdx+1) + ' of ' + G.order.length;
  const stage = $('walkStage');
  stage.innerHTML = `<div class="walker" id="walker"><div class="wob">${renderAvatar(w.outfit, 'walkAvatar')}</div></div>
    <div class="flashes"><span class="fl f1">✦</span><span class="fl f2">✦</span><span class="fl f3">✦</span><span class="fl f4">✦</span></div>`;
  requestAnimationFrame(() => { const el = $('walker'); if(el) el.classList.add('go'); });
  const fls = setInterval(() => sfx('flash'), 1400);
  buildVoteRow(w, isMe);
  G.walkEndsAt = Date.now() + perMs;
  G.timers.tick = setTimeout(() => { clearInterval(fls); nextWalk(perMs); }, perMs);
}
function buildVoteRow(w, isMe){
  const row = $('voteRow');
  row.classList.add('show');
  if(isMe){
    row.innerHTML = `<div class="voteHint">Everyone is rating YOUR look. Work it! 😎</div>
      <div class="poseRow">` + Object.keys(POSES).map(k =>
        `<button class="poseBtn" data-p="${k}">${POSES[k].label}</button>`).join('') + `</div>`;
    row.querySelectorAll('.poseBtn').forEach(btn => {
      btn.addEventListener('click', () => {
        if(row.dataset.poseLock) return;
        row.dataset.poseLock = '1';
        setTimeout(() => delete row.dataset.poseLock, 1300);
        const pose = btn.dataset.p;
        sfx('star');
        applyPose(pose);
        if(G.mode === 'host' || G.mode === 'guest') NET.send({ t:'pose', from: ME.id, pose });
      });
    });
    return;
  }
  const cur = G.myVotes[w.id] || 0;
  row.innerHTML = `<div class="voteHint">Rate this look!</div><div class="stars" id="stars">` +
    [1,2,3,4,5].map(n => `<button class="star ${n<=cur?'on':''}" data-n="${n}">★</button>`).join('') + `</div>`;
  row.querySelectorAll('.star').forEach(btn => {
    btn.addEventListener('click', () => {
      const n = +btn.dataset.n;
      G.myVotes[w.id] = n; sfx('star');
      row.querySelectorAll('.star').forEach(b => b.classList.toggle('on', +b.dataset.n <= n));
      if(G.mode === 'guest') NET.send({ t:'vote', from: ME.id, for: w.id, stars: n });
      else recordVote(ME.id, w.id, n);
    });
  });
}
/* pose animations on the current walker */
function applyPose(pose){
  if(!POSES[pose]) return;
  const wob = document.querySelector('#walker .wob');
  if(!wob) return;
  Object.keys(POSES).forEach(k => wob.classList.remove('pz-' + k));
  void wob.offsetWidth;
  wob.classList.add('pz-' + pose);
  setTimeout(() => wob.classList.remove('pz-' + pose), 1200);
  const stage = $('walkStage');
  for(let i=0;i<6;i++){
    const e = document.createElement('div');
    e.className = 'poseFx';
    e.textContent = POSES[pose].emoji;
    e.style.left = (38 + Math.random()*24) + '%';
    e.style.top = (46 + Math.random()*20) + '%';
    e.style.animationDelay = (Math.random()*0.35) + 's';
    stage.appendChild(e);
    setTimeout(() => e.remove(), 1600);
  }
}
function applyRemotePose(m){
  if(G.phase !== 'runway') return;
  const w = G.order[G.walkIdx];
  if(!w || w.id !== m.from || m.from === ME.id) return;
  applyPose(String(m.pose));
}

function recordVote(voter, contestant, stars){
  stars = Math.max(1, Math.min(5, Math.round(+stars||0)));
  if(!stars || voter === contestant) return;
  if(!G.order.some(w => w.id === contestant)) return;
  if(!G.votes[contestant]) G.votes[contestant] = {};
  G.votes[contestant][voter] = stars;
}
function endRunway(){
  if(G.mode === 'guest'){
    $('walkerName').textContent = 'Adding up the stars...';
    $('voteRow').classList.remove('show');
    return; // results arrive from host
  }
  // NPC judges vote now (solo + any host with npcs)
  G.roster.filter(p => p.npc).forEach(npc => {
    G.order.forEach(w => {
      if(w.id === npc.id) return;
      const match = themeScore(w.outfit, G.theme.tags);
      let stars = 2 + Math.min(3, match) + (Math.random() < 0.25 ? -1 : 0);
      recordVote(npc.id, w.id, Math.max(1, Math.min(5, stars)));
    });
  });
  const rows = G.order.map(w => {
    const v = Object.values(G.votes[w.id] || {});
    const avg = v.length ? v.reduce((a,b)=>a+b,0)/v.length : 3;
    return { id:w.id, name:w.name, outfit:w.outfit, avg: Math.round(avg*10)/10, count: v.length,
             fives: v.filter(x=>x===5).length };
  }).sort((a,b) => b.avg - a.avg || b.fives - a.fives || b.count - a.count);
  G.results = rows;
  if(G.mode === 'host'){
    NET.send({ t:'results', from: ME.id, rows: rows.map(r => ({ id:r.id, name:r.name, avg:r.avg, count:r.count, outfit:r.outfit })) });
  }
  showPodium();
}

/* ---------------- podium ---------------- */
function showPodium(){
  G.phase = 'podium';
  showScreen('scrPodium');
  sfx('fanfare'); confetti();
  const rows = G.results || [];
  const top = rows.slice(0, 3);
  const spots = ['second','first','third'];
  const order = [top[1], top[0], top[2]];
  $('podium').innerHTML = order.map((r, i) => {
    if(!r) return `<div class="pspot ${spots[i]}"></div>`;
    const medal = ['🥈','🥇','🥉'][i];
    return `<div class="pspot ${spots[i]}">
      <div class="pavatar">${renderAvatar(r.outfit, 'podAvatar')}</div>
      <div class="pblock"><div class="pmedal">${medal}</div>
      <div class="pname">${esc(r.name)}${r.id===ME.id?' (you!)':''}</div>
      <div class="pscore">★ ${r.avg.toFixed(1)}</div></div>
    </div>`;
  }).join('');
  $('podiumList').innerHTML = rows.length > 3
    ? rows.slice(3).map((r,i) => `<div class="plrow">${i+4}. ${esc(r.name)}${r.id===ME.id?' (you)':''} <span>★ ${r.avg.toFixed(1)}</span></div>`).join('')
    : '';
  const winner = rows[0];
  $('podiumTitle').textContent = winner
    ? (winner.id === ME.id ? 'YOU WON THE ROUND! 🎉' : winner.name + ' wins the round!')
    : 'The round is over!';

  // style points: award once per round, on every client for itself
  const earnEl = $('podiumEarn');
  if(!G.awarded && G.order.some(w => w.id === ME.id)){
    G.awarded = true;
    const idx = rows.findIndex(r => r.id === ME.id);
    const pts = (idx >= 0 && idx < AWARDS.length) ? AWARDS[idx] : AWARD_PLAY;
    const beforeRank = rankFor(getPoints()).title;
    addPoints(pts);
    const after = rankFor(getPoints());
    earnEl.innerHTML = `+${pts} Style Points! <span>(${getPoints()} total)</span>`;
    if(after.title !== beforeRank){
      earnEl.innerHTML += `<div class="rankUp">RANK UP! You are now ${after.icon} ${esc(after.title)}!</div>`;
      sfx('fanfare');
    }
  } else if(earnEl){
    earnEl.innerHTML = '';
  }

  const canDrive = G.mode !== 'guest';
  $('btnNextRound').style.display = canDrive ? '' : 'none';
  $('guestWait').style.display = canDrive ? 'none' : '';
  // intermission: the next round starts itself, DTI-style
  clearInterval(G.timers.inter);
  if(canDrive){
    let left = INTERMISSION_S;
    $('btnNextRound').textContent = `🎀 NEXT ROUND (${left})`;
    G.timers.inter = setInterval(() => {
      left--;
      if(G.phase !== 'podium'){ clearInterval(G.timers.inter); return; }
      if(left <= 0){ clearInterval(G.timers.inter); nextRound(); return; }
      $('btnNextRound').textContent = `🎀 NEXT ROUND (${left})`;
    }, 1000);
  } else {
    $('guestWait').textContent = 'Next round starts soon... 🍿';
  }
}
function nextRound(){
  if(G.mode === 'guest') return;
  startRound(pickTheme());
}
function confetti(){
  const glyphs = ['✨','💖','⭐','💜','💛','🌟'];
  for(let i=0;i<50;i++){
    const c = document.createElement('div');
    c.className = 'confetti';
    c.textContent = glyphs[Math.floor(Math.random()*glyphs.length)];
    c.style.left = Math.random()*100 + 'vw';
    c.style.animationDuration = (2.5 + Math.random()*2.5) + 's';
    c.style.animationDelay = (Math.random()*1) + 's';
    document.body.appendChild(c);
    setTimeout(() => c.remove(), 6000);
  }
}

/* ---------------- leaving ---------------- */
function leaveToHome(msg){
  if(G.mode === 'guest' || G.mode === 'host'){
    try{ NET.send({ t:'bye', from: ME.id }); }catch(e){}
    NET.leave();
  }
  stopTimers();
  G.mode = null; G.phase = 'home'; G.roster = [];
  initHome();
  if(msg) toast(msg, 3600);
}

/* ---------------- lobby ---------------- */
function renderLobby(){
  $('lobbyCode').textContent = G.room || '';
  const link = location.origin + location.pathname + '?room=' + G.room;
  $('lobbyLink').value = link;
  $('lobbyPlayers').innerHTML = G.roster.map(p =>
    `<div class="lp"><div class="lpAvatar">${renderAvatar(p.id===ME.id ? G.myOutfit : (p.outfit||null), 'miniAvatar')}</div>
     <div class="lpName">${esc(p.name)}${p.id===ME.id?' (you)':''}</div>
     ${p.rank ? '<div class="lpRank">' + esc(p.rank) + '</div>' : ''}</div>`).join('');
  const isHost = G.mode === 'host';
  $('btnStartRound').style.display = isHost ? '' : 'none';
  $('lobbyWait').style.display = isHost ? 'none' : '';
  $('btnStartRound').disabled = false;
}
function copyLink(){
  const inp = $('lobbyLink');
  inp.select(); inp.setSelectionRange(0, 200);
  try{ navigator.clipboard.writeText(inp.value); toast('Link copied! Send it to your friends 💌'); }
  catch(e){ document.execCommand('copy'); toast('Link copied!'); }
}

/* ---------------- dressing room UI ---------------- */
const TABS = [
  { key:'me',      label:'Me',      icon:'🧍' },
  { key:'hair',    label:'Hair',    icon:'💇' },
  { key:'dresses', label:'Dresses', icon:'👗' },
  { key:'tops',    label:'Tops',    icon:'👚' },
  { key:'bottoms', label:'Bottoms', icon:'👖' },
  { key:'shoes',   label:'Shoes',   icon:'👟' },
  { key:'hats',    label:'Hats',    icon:'👒' },
  { key:'accessories', label:'Extras', icon:'👜' },
  { key:'makeup',  label:'Makeup',  icon:'💄' },
];
function buildTabs(){
  $('dressTabs').innerHTML = TABS.map(t =>
    `<button class="dtab" id="dtab-${t.key}" data-k="${t.key}"><span>${t.icon}</span>${t.label}</button>`).join('');
  document.querySelectorAll('.dtab').forEach(b => b.addEventListener('click', () => { sfx('click'); showTab(b.dataset.k); }));
}
function showTab(key){
  G.dressTab = key;
  document.querySelectorAll('.dtab').forEach(b => b.classList.toggle('active', b.dataset.k === key));
  const grid = $('itemGrid');
  if(key === 'me'){
    grid.innerHTML = `<div class="gridNote">Pick your skin tone 🎨</div>` +
      `<div class="swrap">` + SKINS.map(s =>
        `<button class="swatch big ${G.myOutfit.skin===s?'on':''}" style="background:${s}" data-s="${s}"></button>`).join('') + `</div>`;
    grid.querySelectorAll('.swatch').forEach(b => b.addEventListener('click', () => {
      G.myOutfit.skin = b.dataset.s; sfx('wear'); showTab('me'); renderPreview();
    }));
    $('swatches').innerHTML = '';
    return;
  }
  const items = WARDROBE[key] || [];
  const wornId = wornIdFor(key);
  const CROPS = {   // zoomed thumbnail viewBox per category
    hair:'25 0 150 190', tops:'35 80 130 145', bottoms:'30 165 140 245',
    dresses:'15 80 170 300', shoes:'25 300 150 115', hats:'25 0 150 100',
  };
  const SLOT_CROPS = {
    glasses:'50 25 100 70', earrings:'50 35 100 70', necklace:'50 75 100 75',
    bag:'40 85 130 165', extra:'10 75 180 140', outer:'35 85 130 160',
    lips:'55 30 90 75', blush:'55 30 90 75', eyes:'55 30 90 75', freckles:'55 30 90 75',
  };
  grid.innerHTML =
    `<button class="itemBtn none ${wornId===null && key!=='accessories' && key!=='makeup' ? 'on':''}" id="noneBtn">✕<small>None</small></button>` +
    items.map(it => {
      const worn = isWorn(key, it);
      const wearObj = worn ? currentWearOf(key, it) : null;
      const col = wearObj ? wearObj.color : it.defaultColor;
      const pat = wearObj ? wearObj.pattern : null;
      const vb = SLOT_CROPS[it.slot] || CROPS[key] || '10 0 180 420';
      const tdefs = newDefs();
      const back = renderItemBack(it, col, pat, tdefs);
      const front = renderItem(it, col, pat, tdefs);
      const defsStr = tdefs.size ? `<defs>${[...tdefs.values()].join('')}</defs>` : '';
      return `<button class="itemBtn ${worn?'on':''}" data-id="${it.id}">
        <svg viewBox="${vb}">${defsStr}${back}<g opacity="0.22">${bodySvg('#9a8fb8')}${key==='makeup'?faceSvg():''}</g>${front}</svg>
        <small>${esc(it.name)}</small></button>`;
    }).join('');
  $('noneBtn').addEventListener('click', () => { clearCat(key); sfx('click'); showTab(key); renderPreview(); });
  grid.querySelectorAll('.itemBtn[data-id]').forEach(b => b.addEventListener('click', () => {
    toggleWear(key, b.dataset.id); sfx('wear'); showTab(key); renderPreview();
  }));
  renderSwatches(key);
}
function wornIdFor(cat){
  const o = G.myOutfit;
  if(cat==='hair') return o.hair && o.hair.id;
  if(cat==='tops') return o.top && o.top.id;
  if(cat==='bottoms') return o.bottom && o.bottom.id;
  if(cat==='dresses') return o.dress && o.dress.id;
  if(cat==='shoes') return o.shoes && o.shoes.id;
  if(cat==='hats') return o.hat && o.hat.id;
  return null;
}
function isWorn(cat, it){
  const o = G.myOutfit;
  if(cat==='accessories') return o.acc[it.slot] && o.acc[it.slot].id === it.id;
  if(cat==='makeup') return o.makeup[it.slot] && o.makeup[it.slot].id === it.id;
  return wornIdFor(cat) === it.id;
}
function currentWearOf(cat, it){
  const o = G.myOutfit;
  if(cat==='accessories') return o.acc[it.slot];
  if(cat==='makeup') return o.makeup[it.slot];
  if(cat==='hair') return o.hair;
  if(cat==='tops') return o.top;
  if(cat==='bottoms') return o.bottom;
  if(cat==='dresses') return o.dress;
  if(cat==='shoes') return o.shoes;
  if(cat==='hats') return o.hat;
  return null;
}
function wornColor(cat, it){
  const o = G.myOutfit;
  if(cat==='accessories') return o.acc[it.slot].color;
  if(cat==='makeup') return o.makeup[it.slot].color;
  if(cat==='hair') return o.hair.color;
  if(cat==='tops') return o.top.color;
  if(cat==='bottoms') return o.bottom.color;
  if(cat==='dresses') return o.dress.color;
  if(cat==='shoes') return o.shoes.color;
  if(cat==='hats') return o.hat.color;
  return it.defaultColor;
}
function toggleWear(cat, id){
  const o = G.myOutfit;
  const it = findItem(cat, id);
  if(!it) return;
  const wearObj = { id: it.id, color: it.defaultColor };
  if(cat === 'accessories'){
    o.acc[it.slot] = isWorn(cat, it) ? null : wearObj;
    G.colorTarget = { cat, slot: it.slot };
  } else if(cat === 'makeup'){
    o.makeup[it.slot] = isWorn(cat, it) ? null : wearObj;
    G.colorTarget = { cat, slot: it.slot };
  } else if(cat === 'hair'){ o.hair = wearObj; G.colorTarget = { cat }; }
  else if(cat === 'tops'){ o.top = isWorn(cat,it) ? null : wearObj; o.dress = null; G.colorTarget = { cat }; }
  else if(cat === 'bottoms'){ o.bottom = isWorn(cat,it) ? null : wearObj; o.dress = null; G.colorTarget = { cat }; }
  else if(cat === 'dresses'){ o.dress = isWorn(cat,it) ? null : wearObj; if(o.dress){ o.top = null; o.bottom = null; } G.colorTarget = { cat }; }
  else if(cat === 'shoes'){ o.shoes = isWorn(cat,it) ? null : wearObj; G.colorTarget = { cat }; }
  else if(cat === 'hats'){ o.hat = isWorn(cat,it) ? null : wearObj; G.colorTarget = { cat }; }
  if(!o.dress && !o.top && !o.bottom){ o.top = { id:'basic-tee', color:'#ffffff' }; o.bottom = { id:'basic-shorts', color:'#4aa8ff' }; }
}
function clearCat(cat){
  const o = G.myOutfit;
  if(cat==='hair') return;                       // hair always on, just switch styles
  if(cat==='tops') o.top = null;
  if(cat==='bottoms') o.bottom = null;
  if(cat==='dresses') o.dress = null;
  if(cat==='shoes') o.shoes = null;
  if(cat==='hats') o.hat = null;
  if(cat==='accessories') ACC_SLOTS.forEach(s => o.acc[s] = null);
  if(cat==='makeup') MK_SLOTS.forEach(s => o.makeup[s] = null);
  if(!o.dress && !o.top && !o.bottom){ o.top = { id:'basic-tee', color:'#ffffff' }; o.bottom = { id:'basic-shorts', color:'#4aa8ff' }; }
}
function renderSwatches(cat){
  const target = currentWear(cat);
  if(!target){ $('swatches').innerHTML = ''; return; }
  const patBtn = (pid, label) => {
    const on = (target.pattern||null) === pid;
    return `<button class="patBtn ${on?'on':''}" data-p="${pid||''}">${label}</button>`;
  };
  $('swatches').innerHTML =
    `<div class="swrap">` + COLORS.map(c =>
      `<button class="swatch ${target.color===c?'on':''}" style="background:${c}" data-c="${c}"></button>`).join('') +
      `<label class="swatch custom" title="Custom color">🎨<input type="color" id="customColor" value="${/^#[0-9a-fA-F]{6}$/.test(target.color)?target.color:'#ff4d8d'}"></label>` +
    `</div>` +
    `<div class="patwrap">` +
      patBtn(null, 'Solid') + patBtn('dots','• Dots') + patBtn('stripes','⁄ Stripes') +
      patBtn('stars','★ Stars') + patBtn('hearts','♥ Hearts') + patBtn('zigzag','∿ Zigzag') +
    `</div>`;
  document.querySelectorAll('#swatches .swatch[data-c]').forEach(b => b.addEventListener('click', () => {
    const t = currentWear(cat);
    if(t){ t.color = b.dataset.c; sfx('click'); renderPreview(); renderSwatches(cat); showTab(cat); }
  }));
  const cc = $('customColor');
  if(cc) cc.addEventListener('input', () => {
    const t = currentWear(cat);
    if(t){ t.color = cc.value; renderPreview(); }
  });
  document.querySelectorAll('#swatches .patBtn').forEach(b => b.addEventListener('click', () => {
    const t = currentWear(cat);
    if(t){ t.pattern = b.dataset.p || null; sfx('wear'); renderPreview(); renderSwatches(cat); }
  }));
}
function currentWear(cat){
  const o = G.myOutfit;
  if(cat==='hair') return o.hair;
  if(cat==='tops') return o.top;
  if(cat==='bottoms') return o.bottom;
  if(cat==='dresses') return o.dress;
  if(cat==='shoes') return o.shoes;
  if(cat==='hats') return o.hat;
  if(cat==='accessories'){
    const slot = (G.colorTarget && G.colorTarget.cat===cat) ? G.colorTarget.slot : ACC_SLOTS.find(s => o.acc[s]);
    return slot ? o.acc[slot] : null;
  }
  if(cat==='makeup'){
    const slot = (G.colorTarget && G.colorTarget.cat===cat) ? G.colorTarget.slot : MK_SLOTS.find(s => o.makeup[s]);
    return slot ? o.makeup[slot] : null;
  }
  return null;
}
function renderPreview(){
  $('avatarPreview').innerHTML = renderAvatar(G.myOutfit, 'bigAvatar');
  if(G.phase === 'dress' && G.mode === 'guest' && !G.ready){
    clearTimeout(G.timers.hbOutfit);
    G.timers.hbOutfit = setTimeout(submitOutfit, 1200);   // keep host roughly current
  }
}

/* ---------------- gallery QA mode (localhost only) ---------------- */
function gallery(){
  const cats = Object.keys(WARDROBE);
  let html = '<div style="background:#fff">';
  cats.forEach(cat => {
    html += `<h2 style="font-family:sans-serif;margin:10px">${cat} (${WARDROBE[cat].length})</h2><div style="display:flex;flex-wrap:wrap;">`;
    WARDROBE[cat].forEach(it => {
      const o = newOutfit();
      o.hair = cat==='hair' ? { id:it.id, color:it.defaultColor } : { id:'starter-bob', color:'#6b4d2a' };
      if(cat==='tops') o.top = { id:it.id, color:it.defaultColor };
      if(cat==='bottoms') o.bottom = { id:it.id, color:it.defaultColor };
      if(cat==='dresses'){ o.dress = { id:it.id, color:it.defaultColor }; o.top=null; o.bottom=null; }
      if(cat==='shoes') o.shoes = { id:it.id, color:it.defaultColor };
      if(cat==='hats') o.hat = { id:it.id, color:it.defaultColor };
      if(cat==='accessories') o.acc[it.slot] = { id:it.id, color:it.defaultColor };
      if(cat==='makeup') o.makeup[it.slot] = { id:it.id, color:it.defaultColor };
      html += `<div style="width:130px;text-align:center;font-family:sans-serif;font-size:10px;margin:4px;border:1px solid #ddd;border-radius:8px;">
        <div style="height:240px">${renderAvatar(o)}</div>${it.id}<br>${esc(it.name)}</div>`;
    });
    html += '</div>';
  });
  document.body.innerHTML = html + '</div>';
  document.body.style.overflow = 'auto';
  document.querySelectorAll('svg').forEach(s => { s.style.height='100%'; });
}

/* ---------------- boot ---------------- */
function boot(){
  if(typeof STYLE_WARDROBE !== 'undefined') mergeWardrobe(STYLE_WARDROBE);
  if(IS_LOCAL && new URLSearchParams(location.search).get('gallery')){ gallery(); return; }
  initHome();
  $('btnSolo').addEventListener('click', startSolo);
  $('btnHost').addEventListener('click', hostGame);
  $('btnJoin').addEventListener('click', joinGame);
  $('btnStartRound').addEventListener('click', () => { $('btnStartRound').disabled = true; startRound(pickTheme()); });
  $('btnCopyLink').addEventListener('click', copyLink);
  $('btnDone').addEventListener('click', markDone);
  $('btnNextRound').addEventListener('click', nextRound);
  document.querySelectorAll('.btnLeave').forEach(b => b.addEventListener('click', () => leaveToHome()));
  window.addEventListener('beforeunload', () => { if(G.mode==='guest'||G.mode==='host') NET.send({ t:'bye', from: ME.id }); });
  // survive sleepy tabs / brief drops: re-introduce ourselves to the host
  const rehello = () => {
    if(G.mode === 'guest' && G.room){
      G.hostSeen = Date.now();   // give the host watchdog a fresh grace window
      NET.send({ t:'hello', from: ME.id, name: ME.name });
    }
  };
  NET.onReconnect = rehello;
  document.addEventListener('visibilitychange', () => { if(!document.hidden) rehello(); });
}
function mergeWardrobe(gen){
  Object.keys(gen).forEach(cat => {
    if(!WARDROBE[cat]) return;
    gen[cat].forEach(it => {
      if(!it || !it.id || !it.svg) return;
      if(WARDROBE[cat].some(x => x.id === it.id)) return;
      if(!Array.isArray(it.tags)) it.tags = [];
      WARDROBE[cat].push(it);
    });
  });
}
document.addEventListener('DOMContentLoaded', boot);
