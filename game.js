'use strict';
/* Pikaluistelu – pelilogiikka ja piirto */

const $ = id => document.getElementById(id);
const LAP = 1000 / 3;              // Viitaniemen kierros 333⅓ m
const W = 720, H = 373, HZ = 165;  // luistelijanäkymän koko ja horisontti (areenakuva on horisontin yläpuolella)
// Alle minuutin ajat sekunteina (34,12 s), pidemmät minuutteina ja sekunteina (1.41,87)
const format = t => {
  const cs = Math.round(Math.max(0, t) * 100), dec = tr('decimal');
  if (cs < 6000) return (cs / 100).toFixed(2).replace('.', dec) + ' s';
  const m = Math.floor(cs / 6000), r = cs % 6000;
  return m + tr('minSep') + String(Math.floor(r / 100)).padStart(2, '0') + dec + String(r % 100).padStart(2, '0');
};
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* ---------- Tiesitkö-faktat ---------- */
// [teksti, lähteen nimi, linkki tai null]
const LL_RADAT = 'https://www.luisteluliitto.fi/pikaluistelu/radat/';
const facts = [
  ['Tiesitkö, että pikaluistelussa yltää tasamaalla ilman moottoria jopa 60 km/h kisavauhtiin? Hollantilainen Kjeld Nuis luisteli tuulisuojan takana huimat 103 km/h.', 'Red Bull / Britannica', null],
  ['Tiesitkö, että pikaluistelussa vauhtia voi kiihdyttää myös kaarteissa työntämällä potkuja voimakkaasti sivulle?', 'U.S. Olympic & Paralympic Museum', null],
  ['Tiesitkö, että pikaluistelupukujen kankaat testataan tuulitunneleissa? Niissä on ilmanvastusta vähentäviä kohokuvioita samaan tapaan kuin golfpallossa.', 'ISU / NBC Olympics', null],
  ['Tiesitkö, että klap-luistimen terä on kiinni kengässä vain kärjestä saranalla? Siksi terä pysyy pidempään jäässä ja napsahtaa palautuessaan.', 'Vrije Universiteit Amsterdam', null],
  ['Tiesitkö, että ensimmäiset luistimet valmistettiin yli 3 000 vuotta sitten hirven ja naudan hiotuista luista? Vauhtia työnnettiin sauvalla.', 'National Geographic / ISU', null],
  ['Tiesitkö, että jään lämpötilaa säädetään matkan mukaan? Sprinteissä jää pidetään pehmeämpänä paremman pidon vuoksi, pitkillä matkoilla kovempana kitkan minimoimiseksi.', 'ISU', null],
  ['Tiesitkö, että luistelijoiden on vaihdettava rataa takasuoralla joka kierroksella? Näin matka on tasan yhtä pitkä sisä- ja ulkoradalta lähteneille.', 'Suomen Luisteluliitto / ISU', null],
  ['Tiesitkö, että sisarlajissa kaukalopikaluistelussa nojataan kaarteissa niin matalalle, että sormenpäiden suojapallot viistävät jäätä?', 'British Ice Skating / Britannica', null],
  ['Tiesitkö, että Suomi oli aikoinaan pikaluistelun suurvalta? Clas Thunberg voitti vuoden 1924 talviolympialaisissa yksin viisi mitalia.', 'Suomen Olympiakomitea / Suomen Luisteluliitto', null],
  ['Tiesitkö, että Eric Heiden voitti vuoden 1980 olympialaisissa kultaa kaikilla viidellä miesten matkalla? Siihen ei ole yltänyt kukaan muu missään talvilajissa.', 'Olympics.com', null],
  ['Tiesitkö, että Jordan Stolzin 1 000 metrin maailmanennätys 1.05,37 on luisteltu yli 55 km/h keskinopeudella alusta loppuun?', 'ISU World Records', null],
  ['Tiesitkö, että Viitaniemen tekojääradan kierros on 333⅓ metriä? 1 500 metriin mahtuu siellä neljä täyttä kierrosta ja yksi puolikas.', 'Suomen Luisteluliitto', LL_RADAT],
  ['Tiesitkö, että Seinäjoen jääurheilukeskuksen pikaluistelurata on 400 metriä pitkä, kuten kansainväliset kisaradat?', 'Suomen Luisteluliitto', LL_RADAT]
];
let factIndex = Math.floor(Math.random() * facts.length);
function fact() {
  const [line, src, url] = facts[factIndex], el = $('source');
  $('fact').textContent = LANG === 'en' ? FACTS_EN[factIndex] : line;
  el.textContent = tr('source', { s: src });
  if (url) { el.href = url; el.target = '_blank'; el.rel = 'noopener'; } else el.removeAttribute('href');
}
// Fakta vaihtuu itsestään lähtöruudussa ja tuloksen jälkeen
setInterval(() => { if (phase === 'idle' || phase === 'done') { factIndex = (factIndex + 1) % facts.length; fact(); } }, 15000);

/* ---------- Maailmanennätykset (ISU, päivitetty 6.5.2026) ---------- */
const RECORDS = {
  500: { men: { t: 33.61, who: 'Pavel Kulizhnikov', c: 'RUS', y: 2019 }, women: { t: 36.09, who: 'Femke Kok', c: 'NED', y: 2025 } },
  1500: { men: { t: 100.17, who: 'Kjeld Nuis', c: 'NED', y: 2019 }, women: { t: 109.83, who: 'Miho Takagi', c: 'JPN', y: 2019 } }
};
// ME-tahti: kiihdytys v(t) = V(1 − e^(−t/τ)), mitoitettu niin että maali tulee täsmälleen ME-ajassa.
function wrModel(goal, rec) { const tau = goal === 500 ? 3.5 : 4, V = goal / (rec.t - tau * (1 - Math.exp(-rec.t / tau))); return { tau, V }; }
function wrDist(goal, rec, t) { const { tau, V } = wrModel(goal, rec); return Math.min(goal, V * (t - tau * (1 - Math.exp(-t / tau)))); }
function wrTimeAt(goal, rec, d) { let a = 0, b = rec.t; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; wrDist(goal, rec, m) < d ? a = m : b = m; } return (a + b) / 2; }
const fmtDiff = d => (d >= 0 ? '+' : '−') + Math.abs(d).toFixed(2).replace('.', tr('decimal')) + ' s';
const fmtRec = t => format(t).replace(' s', '');
let gameRec = null, gameRecReq = 0, gameRecReady = false;   // ready = ladattu onnistuneesti tälle matkalle
async function loadGameRecord() {
  if (!Board.online) { gameRec = null; paintGameRecord(); return; }
  const req = ++gameRecReq, g = goal;
  if (!gameRec || gameRec.goal !== g) { gameRec = null; gameRecReady = false; }
  try {
    const r = await Board.record(g);
    if (req !== gameRecReq) return;
    gameRec = r ? { name: r.name, time: r.time_ms / 1000, samples: Array.isArray(r.samples) && r.samples.length ? r.samples : null, at: r.created_at, goal: g } : null;
    gameRecReady = true;
  } catch { if (req === gameRecReq) { gameRec = null; gameRecReady = false; } }
  paintGameRecord();
  paintGhostOpt();
}
function paintGameRecord() {
  const box = $('gamerec'), line = $('gamewr'), dist = tr('dist', goal);
  box.replaceChildren(); box.classList.toggle('empty', !gameRec);
  const small = document.createElement('small'), b = document.createElement('b'), span = document.createElement('span');
  small.textContent = tr('gameWr', { d: dist });
  if (gameRec) {
    b.textContent = format(gameRec.time);
    const day = fmtDay(gameRec.at); span.textContent = gameRec.name + (day ? ' · ' + day : '');
    line.textContent = tr('gameWrLine', { t: format(gameRec.time), who: gameRec.name }); line.style.visibility = ''; line.hidden = false;
  } else {
    b.textContent = Board.online ? tr('gameWrNone') : tr('gameWrOff');
    // tila pidetään varattuna kisan aikana, ettei näkymä hyppää kun tieto saapuu
    if (document.body.classList.contains('racing')) { line.textContent = '\u00a0'; line.style.visibility = 'hidden'; } else line.hidden = true;
  }
  box.append(small, b, span);
}
// Ajan, jolloin vertailuajo ohitti matkan d, haku 5 Hz:n näytteistä
function sampleTimeAt(samples, d) {
  for (let i = 1; i < samples.length; i++) if (samples[i] >= d) { const a = samples[i - 1], b = samples[i]; return (i - 1 + (b > a ? (d - a) / (b - a) : 0)) / 5; }
  return samples.length / 5;
}
function sampleDistAt(samples, t) {
  const i = t * 5, k = Math.floor(i), a = samples[k], b = samples[k + 1];
  if (a === undefined) return samples.at(-1); return b === undefined ? a : a + (b - a) * (i - k);
}

/* ---------- Haamuluistelija ---------- */
const ghost = { on: false, who: 'own' };   // luetaan tallennuksesta käynnistyksessä
function ghostDist(t) {                 // haamun matka hetkellä t, tai null jos haamua ei ole
  if (!ghost.on) return null;
  if (ghost.who === 'own') return best ? ghostAt(t) : null;
  if (ghost.who === 'game') return gameRec && gameRec.samples && gameRec.goal === goal ? Math.min(goal, sampleDistAt(gameRec.samples, t)) : null;
  return wrDist(goal, RECORDS[goal].men, t);
}
const ghostLabel = () => tr(ghost.who === 'own' ? 'tagOwn' : ghost.who === 'game' ? 'tagGame' : 'tagIsu');
function paintGhostOpt() {
  $('ghoston').checked = ghost.on; $('ghostwho').value = ghost.who; $('ghostwho').disabled = !ghost.on;
  const missing = ghost.on && ghostDist(0) === null;
  $('ghostinfo').textContent = !ghost.on ? tr('ghostOff')
    : missing ? tr(ghost.who === 'own' ? 'ghostNoOwn' : 'ghostNoGame')
    : tr('ghostOn', { who: ghost.who });
}
$('ghoston').onchange = e => { ghost.on = e.target.checked; store.set('pikaluistelu-ghost', ghost.on ? '1' : '0'); paintGhostOpt(); render(performance.now()); };
$('ghostwho').onchange = e => { ghost.who = e.target.value; store.set('pikaluistelu-ghostwho', ghost.who); paintGhostOpt(); render(performance.now()); };

function renderRecords() {
  const r = RECORDS[goal], row = (k, label) => `<li><span>${label}</span><b>${fmtRec(r[k].t)}</b><small>${r[k].who} (${r[k].c}) ${r[k].y}</small></li>`;
  $('recordlist').innerHTML = row('men', tr('men')) + row('women', tr('women'));
  $('rectitle').textContent = tr('recTitle', { d: tr('dist', goal) });
}
$('next').onclick = () => { factIndex = (factIndex + 1) % facts.length; fact(); };

/* ---------- Ääni ja värinä ---------- */
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} }
};
const Sound = {
  ctx: null,
  muted: store.get('terakiri-muted') === '1',
  init() {
    try { this.ctx ??= new (window.AudioContext || window.webkitAudioContext)(); this.ctx.resume?.().catch(() => {}); } catch {}
  },
  tone(hz, dur = .1, vol = .05, type = 'sine') {
    if (this.muted || !this.ctx) return;
    try {
      const c = this.ctx, o = c.createOscillator(), g = c.createGain();
      o.type = type; o.frequency.value = hz;
      g.gain.setValueAtTime(vol, c.currentTime);
      g.gain.exponentialRampToValueAtTime(.0008, c.currentTime + dur);
      o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + dur + .02);
    } catch {}
  },
  gun() {
    if (this.muted || !this.ctx) return;
    try {
      const c = this.ctx, len = c.sampleRate * .28, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
      const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      f.type = 'lowpass'; f.frequency.value = 2400; g.gain.value = .35;
      s.buffer = buf; s.connect(f); f.connect(g); g.connect(c.destination); s.start();
    } catch {}
  },
  finish() { [660, 830, 990].forEach((hz, i) => setTimeout(() => this.tone(hz, .22, .05, 'triangle'), i * 110)); }
};
const buzz = p => { try { if (!Sound.muted) navigator.vibrate?.(p); } catch {} };
function paintMute() {
  $('mute').setAttribute('aria-pressed', Sound.muted);
  $('mute').setAttribute('aria-label', tr(Sound.muted ? 'unmute' : 'mute'));
  $('waves').toggleAttribute('hidden', Sound.muted);
  $('cross').toggleAttribute('hidden', !Sound.muted);
}
$('mute').onclick = () => { Sound.muted = !Sound.muted; store.set('terakiri-muted', Sound.muted ? '1' : '0'); paintMute(); };

/* ---------- Rata ---------- */
// Kartta 840×300. Suorat 430 px, kaarteiden säde vaihtelee radan mukaan. Luistellaan vastapäivään.
const ST = 430, CX1 = 205, CX2 = 635, CY = 150, RREF = 97;
const lapLen = r => 2 * ST + 2 * Math.PI * r;
const L_REF = lapLen(RREF);
const FIN_F = 250 / L_REF;          // maaliviiva kotisuoralla, 500 m:n lähtö vastasuoralla
let startF = 0;
const fracAt = d => (((startF + d / LAP) % 1) + 1) % 1;
function pointAt(f, r) {
  let s = f * lapLen(r), x, y;
  if (s < ST) { x = CX1 + s; y = CY - r; }
  else if ((s -= ST) < Math.PI * r) { x = CX2 + r * Math.sin(s / r); y = CY - r * Math.cos(s / r); }
  else if ((s -= Math.PI * r) < ST) { x = CX2 - s; y = CY + r; }
  else { s -= ST; x = CX1 - r * Math.sin(s / r); y = CY + r * Math.cos(s / r); }
  return [840 - x, y];
}
function inCurve(f) {
  const s = f * L_REF, c = Math.PI * RREF;
  return (s >= ST && s < ST + c) || s >= 2 * ST + c;
}

/* ---------- Pelin tila ---------- */
let goal = 500, phase = 'idle', phaseEnd = 0, frame = 0;
let meters = 0, speed = 0, energy = 100, topSpeed = 0;
let lastSide = '', lastKick = 0, avgGap = 0, strokes = 0, trails = [];
let go = 0, prev = 0, clock = 0, reaction = null, falseStarts = 0, gunFlash = 0;
let samples = [0], best = null, bell = false, cam = 0;
let splitMarks = [], splits = [];
let msg = '', msgUntil = 0, statusText = '';
let repeats = 0, repeatRun = 0, coach = null;
let kickTimes = [];   // viimeisimmät hyväksytyt potkut tahdin laskemiseen   // saman jalan painallukset ja ohjausvihje
const sideName = s => tr(s === 'left' ? 'sideL' : 'sideR');   // suomeksi partitiivi: "paina Vasenta"
const other = s => s === 'left' ? 'right' : 'left';
let result = null;

const say = (t, ms = 700) => { msg = t; msgUntil = performance.now() + ms; };
function setStatus(t) { if (t !== statusText) { statusText = t; $('status').textContent = t; } }


// Kisanäkymä lukitaan paikalleen: ei vieritystä, ei vedä-päivittääksi -elettä, ei hyppyjä.
function setRacing(on) {
  document.body.classList.toggle('racing', on);
  document.documentElement.classList.toggle('racing', on);
  const line = $('gamewr');
  if (on && line.hidden) { line.textContent = '\u00a0'; line.style.visibility = 'hidden'; line.hidden = false; }
  if (!on && line.style.visibility === 'hidden') { line.hidden = true; line.style.visibility = ''; }
  if (on) window.scrollTo(0, 0);
}
document.addEventListener('touchmove', e => { if (document.body.classList.contains('racing')) e.preventDefault(); }, { passive: false });

function select(n) {
  goal = n;
  startF = ((FIN_F - goal / LAP) % 1 + 1) % 1;
  $('short').setAttribute('aria-pressed', n === 500);
  $('long').setAttribute('aria-pressed', n === 1500);
  best = null;
  try { const b = JSON.parse(store.get('pikaluistelu-v3-' + n)); if (b && Number.isFinite(b.time) && Array.isArray(b.samples)) best = b; } catch {}
  reset();
  renderBoard();
  renderRecords();
  loadGameRecord();
  paintGhostOpt();
}

function reset() {
  cancelAnimationFrame(frame);
  setRacing(false);
  $('pregame').append($('factcard')); $('factcard').hidden = false;
  phase = 'idle'; meters = speed = clock = lastKick = avgGap = topSpeed = strokes = yaw = 0;
  energy = 100; lastSide = ''; reaction = null; bell = false; cam = 0; falseStarts = 0;
  repeats = repeatRun = 0; coach = null; kickTimes = [];
  samples = [0]; trails = []; splits = []; msg = '';
  splitMarks = [100];
  for (let d = goal - Math.floor(goal / LAP) * LAP; d <= goal + .01; d += LAP) if (d > 100) splitMarks.push(Math.min(goal, d));
  $('result').hidden = true;
  $('short').disabled = $('long').disabled = false;
  $('start').hidden = false; $('stop').hidden = true;
  $('rhythm').hidden = goal === 500;
  $('instructions').textContent = tr(goal === 500 ? 'instr500' : 'instr1500');
  setStatus(tr('stIdle'));
  $('record').textContent = best ? format(best.time) : '·';
  render(performance.now());
}

function start() {
  reset();
  Sound.init();
  setRacing(true);
  window.scrollTo(0, 0);
  $('factcard').hidden = true;
  $('start').hidden = true; $('stop').hidden = false;
  $('short').disabled = $('long').disabled = true;
  toMarks(performance.now());
  frame = requestAnimationFrame(tick);
  loadGameRecord();   // tuore pelin ME: joku muu on voinut rikkoa sen sillä välin
}

function toMarks(now) {
  phase = 'marks'; phaseEnd = now + 1300;
  lastSide = ''; lastKick = 0; reaction = null;
  setStatus(tr('stMarks'));
  Sound.tone(520, .09, .04);
}

function falseStart(now) {
  falseStarts++;
  Sound.tone(170, .45, .07, 'square');
  buzz([60, 40, 60]);
  if (falseStarts >= 2) { finish(null, true); return; }
  phase = 'false'; phaseEnd = now + 1900;
  setStatus(tr('stFalse'));
}

function kick(side) {
  const now = performance.now();
  if (phase === 'marks' || phase === 'set') { falseStart(now); return; }
  if (phase !== 'race') return;
  if (side === lastSide) {
    repeats++; repeatRun++;
    const next = other(side), long = repeatRun > 1;
    coach = { kind: 'wrong', side: next, until: now + (long ? 2400 : 1200),
      text: long ? tr('coachRepeat', { s: sideName(side), n: repeatRun + 1, next: sideName(next) })
                 : tr('coachWrong', { next: sideName(next) }) };
    const b = $(side); b.classList.remove('wrong'); void b.offsetWidth; b.classList.add('wrong'); setTimeout(() => b.classList.remove('wrong'), 350);
    Sound.tone(150, .14, .05, 'square'); buzz(40);
    return;
  }
  if (coach && coach.kind === 'wrong') coach = { kind: 'ok', side: null, until: now + 800, text: tr('coachOk') };
  else if (coach && coach.kind !== 'ok') coach = null;
  repeatRun = 0;
  if (reaction === null) {
    reaction = (now - go) / 1000;
    if (reaction < .1) { falseStart(now); return; }   // alle 0,10 s on ennakointia
  }
  const gap = lastKick ? (now - lastKick) / 1000 : null;
  const curve = inCurve(fracAt(meters));

  if (goal === 500) {
    const hasty = gap !== null && gap < .13;
    energy = Math.max(0, energy - (hasty ? 1.15 : .33));
    let gain = 1.55 * (.45 + .55 * energy / 100);
    if (curve && gap !== null && avgGap) {
      const steady = Math.max(0, 1 - Math.abs(gap - avgGap) / avgGap * 1.6);
      gain *= .6 + .4 * steady;
      if (steady < .45) say(tr('curveRhythm'));
    }
    if (hasty && energy < 40) say(tr('tooHasty'));
    speed = Math.min(17.2, speed + gain);
  } else {
    const early = gap !== null && gap < .48;
    const quality = gap === null ? 1 : Math.max(.2, 1 - (gap < .59 ? (.59 - gap) * 2.2 : (gap - .59) * 1.5));   // myöhästyminen maksaa vähemmän kuin kiirehtiminen
    energy = clamp(energy + (early ? -1.9 : gap > .65 ? .7 : -.16), 0, 100);
    speed = Math.min(energy < 10 ? 11 : early ? 18.2 : 16.8, speed + (early ? 1.9 : 2.0 * quality));   // loppukiri sallii hieman kovemman vauhdin
    say(tr(early ? 'kiri' : gap > .85 ? 'glide' : 'goodKick'), 600);
  }
  if (gap !== null && gap < .9) avgGap = avgGap ? avgGap * .7 + gap * .3 : gap;
  lastSide = side; lastKick = now; strokes++;
  kickTimes.push(now); if (kickTimes.length > 5) kickTimes.shift();
  trails.push({ side, t: now }); if (trails.length > 10) trails.shift();
  kickSpray(side);
  Sound.tone(side === 'left' ? 240 : 285, .07, .035);
  buzz(8);
}

function tick(now) {
  if (phase === 'marks' && now >= phaseEnd) {
    phase = 'set'; phaseEnd = now + 1100 + Math.random() * 1300;
    setStatus(tr('stSet'));
    Sound.tone(620, .09, .04);
  } else if (phase === 'set' && now >= phaseEnd) {
    phase = 'race'; go = prev = gunFlash = now;
    Sound.gun(); buzz(30);
  } else if (phase === 'false' && now >= phaseEnd) {
    toMarks(now);
  }

  if (phase === 'race') {
    const dt = clamp((now - prev) / 1000, 0, .1);
    prev = now; clock = (now - go) / 1000;
    const drag = goal === 500 ? .55 : .22;
    const before = meters;
    meters += speed * (1 - Math.exp(-drag * dt)) / drag;
    if (inCurve(fracAt(meters))) yaw += (meters - before) / R_CURVE;
    speed *= Math.exp(-drag * dt);
    topSpeed = Math.max(topSpeed, speed);
    while (samples.length <= Math.floor(clock * 5)) samples.push(Math.min(goal, meters));
    while (splits.length < splitMarks.length && meters >= splitMarks[splits.length]) {
      const mark = splitMarks[splits.length];
      splits.push(clock - (meters - mark) / Math.max(speed, 1));
      if (mark < goal) {
        const useGame = gameRec && gameRec.samples, ref = useGame ? sampleTimeAt(gameRec.samples, mark) : wrTimeAt(goal, RECORDS[goal].men, mark);
        Sound.tone(880, .06, .03); say(tr(mark === 100 ? 'split100' : 'split') + ' ' + format(splits.at(-1)) + ' · ' + tr(useGame ? 'vsGame' : 'vsIsu') + ' ' + fmtDiff(splits.at(-1) - ref), 1600);
      }
    }
    if (goal === 1500 && !bell && meters >= goal - LAP) { bell = true; Sound.tone(1050, .3, .05); say(tr('bell'), 1800); }
    cam += ((inCurve(fracAt(meters)) ? 1 : 0) - cam) * Math.min(1, dt * 2.5);
    if (meters >= goal) {
      const t = clock - (meters - goal) / Math.max(speed, 1);
      meters = goal; finish(t, false); render(now); return;
    }
    const idle = now - (lastKick || go), limit = goal === 500 ? 650 : 1100;
    if (coach && coach.until && now > coach.until) coach = null;
    if (!coach || !coach.until) {
      if (reaction === null && idle > 1200) coach = { kind: 'start', side: null, text: tr('coachStart') };
      else if (reaction !== null && idle > limit) coach = { kind: 'stall', side: other(lastSide), text: tr('coachStall', { next: sideName(other(lastSide)), s: sideName(lastSide) }) };
      else coach = null;
    }
    if (coach) setStatus(coach.text);
    else if (now < msgUntil) setStatus(msg);
    else if (now - gunFlash < 900) setStatus(tr('stGo'));
    else setStatus(cam > .5 && goal === 500 ? tr('stCurve') : meters >= goal - LAP ? tr('stLastLap') : tr('stLapsLeft', { n: Math.ceil((goal - meters) / LAP) }));
  }
  render(now);
  if (phase !== 'done' && phase !== 'idle') frame = requestAnimationFrame(tick);
}

function finish(t, dq) {
  phase = 'done'; finishAt = performance.now();
  cancelAnimationFrame(frame);
  setRacing(false);
  $('result').append($('factcard')); $('factcard').hidden = false;
  $('start').hidden = false; $('start').textContent = tr('again');
  $('stop').hidden = true;
  $('short').disabled = $('long').disabled = false;
  $('shareinfo').textContent = ''; $('submitinfo').textContent = '';
  const ul = $('summary'); ul.replaceChildren();
  const item = (label, value) => { const li = document.createElement('li'); const s = document.createElement('small'); s.textContent = label; li.append(s, value); ul.append(li); };

  if (dq) {
    result = null;
    $('result').classList.remove('newwr'); $('wrline').textContent = '';
    $('finish').textContent = tr('dqTitle');
    item(tr('tip'), tr('tipWait'));
    $('submit').hidden = true; $('share').hidden = $('card').hidden = true;
    setStatus(tr('stDq'));
  } else {
    clock = t;
    const improved = !best || t < best.time;
    const prevBest = best?.time;
    if (improved) { best = { time: t, samples }; store.set('pikaluistelu-v3-' + goal, JSON.stringify(best)); }
    Board.addLocal(goal, Math.round(t * 1000));
    const laps = [];   // täydet kierrokset maaliviivalta maaliviivalle
    for (let i = 2; i < splits.length; i++) if (Math.abs(splitMarks[i] - splitMarks[i - 1] - LAP) < 1) laps.push(splits[i] - splits[i - 1]);
    result = { goal, time: t, improved, reaction, laps };
    const R = RECORDS[goal], beatM = t < R.men.t, beatW = t < R.women.t;
    const beatGame = Board.online && gameRecReady && (!gameRec || (gameRec.goal === goal && t < gameRec.time));
    result.beatGame = beatGame; result.samples = samples.slice();
    $('result').classList.toggle('newwr', beatGame);
    $('finish').textContent = tr(beatGame ? 'newGameWr' : improved ? 'newPb' : 'finished') + format(t);
    const isu = beatM ? tr('beatIsuM', { t: fmtRec(R.men.t), who: R.men.who })
      : beatW ? tr('beatIsuW', { t: fmtRec(R.women.t), who: R.women.who, d: fmtDiff(t - R.men.t) })
      : tr('toIsu', { m: fmtDiff(t - R.men.t), w: fmtDiff(t - R.women.t) });
    const game = beatGame ? (gameRec ? tr('prevGameWr', { t: format(gameRec.time), who: gameRec.name }) : '') + tr('sendToClaim')
      : gameRec ? tr('toGameWr', { d: fmtDiff(t - gameRec.time), who: gameRec.name }) : '';
    $('wrline').textContent = [game, isu].filter(Boolean).join('\n');
    if (beatGame) { [523, 659, 784, 1047].forEach((hz, i) => setTimeout(() => Sound.tone(hz, .3, .06, 'triangle'), 300 + i * 140)); }
    item(tr('rReaction'), format(reaction ?? 0));
    if (goal === 500) item(tr('r100'), format(splits[0]));
    if (laps.length) item(tr(goal === 500 ? 'rLap' : 'rBestLap'), format(Math.min(...laps)));
    if (goal === 1500 && laps.length) item(tr('rLastLap'), format(laps.at(-1)));
    item(tr('rTop'), Math.round(topSpeed * 3.6) + ' km/h');
    item(tr('rKicks'), String(strokes));
    item(tr('rCadence'), (strokes / Math.max(t, 1)).toFixed(1).replace('.', tr('decimal')) + ' ' + tr('perSecShort'));
    if (repeats) item(tr('rRepeats'), String(repeats));
    if (repeats >= 5) item(tr('tip'), tr('tipThumbs'));
    if (prevBest && !improved) item(tr('rPb'), format(prevBest));
    $('submit').hidden = !Board.online; $('share').hidden = $('card').hidden = false;
    $('submit').querySelector('button').disabled = false;
    $('name').value = store.get('terakiri-name') || '';
    setStatus(tr('stDone', { d: goal === 500 ? '500' : tr('dist', 1500).replace(' m', '') }));
    Sound.finish(); buzz([20, 60, 20]);
  }
  $('record').textContent = best ? format(best.time) : '·';
  $('result').hidden = false;
  $('result').scrollIntoView({ block: 'center', behavior: 'smooth' });
  factIndex = (factIndex + 1) % facts.length; fact();
  renderBoard(result && Math.round(result.time * 1000));
}

/* ---------- Luistelijanäkymä 2.0: Viitaniemen ulkorata 3D-perspektiivissä ---------- */
const sc = $('athlete').getContext('2d');
const F = 330, CAMH = 1.5, SKZ = 3.3, R_CURVE = 22, FOOT = HZ + 150;   // polttoväli, kameran korkeus (m), luistelijan etäisyys, kaarresäde, jalkojen rivi
const PAN_W = Math.round(2 * Math.PI * F);
const ZS = Array.from({ length: 50 }, (_, i) => 2.2 * Math.pow(1.125, i));
const rnd = (seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647)(11);
const ROW_GAP = 12, BLOCK_GAP = 4, MARK_GAP = 2.3;
const LAMPS_X = Array.from({ length: 10 }, (_, i) => -10 + i * 2.6);
const wireH = x => 9.2 - .7 * (1 - ((x - 2) / 13.5) ** 2);

const PANO = {
  trees: Array.from({ length: 240 }, (_, i) => ({ x: i * (PAN_W / 240) + rnd() * 7, h: 18 + rnd() * 34 + (rnd() < .12 ? 16 : 0), w: 6 + rnd() * 6, pine: rnd() < .3 })),
  stars: Array.from({ length: 60 }, () => ({ x: rnd() * PAN_W, y: rnd() * (HZ - 50), a: .2 + rnd() * .5 })),
  clouds: Array.from({ length: 9 }, () => ({ x: rnd() * PAN_W, y: 14 + rnd() * 40, w: 60 + rnd() * 120 })),
  blocks: [{ x: 1180, w: 70, h: 54 }, { x: 1262, w: 48, h: 42 }, { x: 1720, w: 84, h: 48 }],
  windows: Array.from({ length: 90 }, () => rnd())
};
const SUN_X = 330;       // auringon paikka panoraamassa: matala talviaurinko lähes edessä
const THEMES = {
  day: {
    sky: ['#2e6cc4', '#6fa6df', '#bcd9ef'], tree: '#1b3022', treeLit: '#2f4a32', pine: '#6b4a32',
    ice: ['#c3d0e1', '#b4c9e2', '#d6e3f0'], snow: '#f3f7fa', snowShade: '#c9d8e4', ground: '#e8eff4',
    wire: 'rgba(40,46,54,.75)', pole: '#c4c7c9', lampShade: '#4a5058', lampLit: '#e9eef2',
    building: '#cbb89c', buildingWin: '#5d6b77', line: 'rgba(30,72,170,.85)', red: 'rgba(222,80,40,.85)',
    shadow: 'rgba(40,70,110,.32)', refl: .2
  },
  night: {
    sky: ['#010307', '#07111b', '#122230'], tree: '#050c0b', treeLit: '#0a1612', pine: '#1a1410',
    ice: ['#8195b6', '#93a8c9', '#b0c1dc'], snow: '#b9c7d8', snowShade: '#8e9fb5', ground: '#7e90a8',
    wire: 'rgba(20,26,32,.9)', pole: '#39424a', lampShade: '#20262c', lampLit: '#fffdf2',
    building: '#0a1017', buildingWin: 'rgba(255,214,150,.75)', line: 'rgba(36,70,150,.95)', red: 'rgba(214,70,36,.9)',
    shadow: 'rgba(15,30,45,.2)', refl: .28
  }
};
const autoTheme = () => { const h = new Date().getHours(); return h >= 9 && h < 15 ? 'day' : 'night'; };
let themeName = store.get('terakiri-theme') || autoTheme();
let T = THEMES[themeName];
function paintTheme() {
  T = THEMES[themeName];
  $('tod').textContent = tr(themeName === 'day' ? 'day' : 'night');
  $('tod').setAttribute('aria-label', tr('todAria', { v: tr(themeName === 'day' ? 'dayLc' : 'nightLc') }));
}
$('tod').onclick = () => { themeName = themeName === 'day' ? 'night' : 'day'; store.set('terakiri-theme', themeName); paintTheme(); render(performance.now()); };

const TRAINEES = [
  { x: 4.3, base: 24, v: 9.4, ph: 0, suit: '#14161c', top: '#d8411d', helm: '#1f6fe5' },
  { x: 3.6, base: 58, v: 10.6, ph: 1.4, suit: '#14161c', top: '#14161c', helm: '#3fc1d8' },
  { x: 4.8, base: 104, v: 8.7, ph: .5, suit: '#1b2230', top: '#d9df4e', helm: '#e7ecef' },
  { x: 3.9, base: 165, v: 10.1, ph: 2.2, suit: '#14161c', top: '#c43a1c', helm: '#1f6fe5' },
  { x: 4.4, base: 250, v: 9.8, ph: 1.1, suit: '#121418', top: '#2a5bd0', helm: '#14161c' }
];
let yaw = 0, lastFrame = 0;
const OFF = new Float32Array(781);
const flakes = Array.from({ length: 46 }, () => ({ x: rnd() * W, y: HZ + rnd() * (H - HZ) - 60, d: .4 + rnd() * .8 }));
const spray = [];

// Esipiirretyt hehkut
function sprite(size, stops) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d'), g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  stops.forEach(([o, col]) => g.addColorStop(o, col)); x.fillStyle = g; x.fillRect(0, 0, size, size);
  return c;
}
const GLOW = sprite(128, [[0, 'rgba(255,253,244,.95)'], [.1, 'rgba(255,248,228,.45)'], [1, 'rgba(255,240,210,0)']]);
const REFL = sprite(64, [[0, 'rgba(255,250,235,.5)'], [1, 'rgba(255,250,235,0)']]);
const offscreen = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
const skCan = offscreen(), skx = skCan.getContext('2d'), fxCan = offscreen(), fxx = fxCan.getContext('2d');

// Radan kaarevuus edessä: kaarre näkyy ennen kuin luistelija on siinä.
function buildBend() {
  let th = 0, off = 0; const s0 = meters - SKZ;
  for (let k = 0; k <= 780; k++) { OFF[k] = off; if (inCurve(fracAt(s0 + k))) th = Math.min(th + 1 / R_CURVE, 1.3); off += Math.sin(th); }
}
function bendAt(z) { if (z <= 0) return 0; const k = Math.min(779, z | 0), t = z - k; return OFF[k] + (OFF[k + 1] - OFF[k]) * t; }
function proj(x, z, h = 0) { return [360 + F * (x - bendAt(z)) / z, HZ + F * (CAMH - h) / z]; }
function worldPath(x, h = 0, back = false) {
  const zs = back ? [...ZS].reverse() : ZS;
  zs.forEach((z, i) => { const [a, b] = proj(x, z, h); (i || back) ? sc.lineTo(a, b) : sc.moveTo(a, b); });
}
function band(x1, h1, x2, h2, fill) { sc.beginPath(); worldPath(x1, h1); worldPath(x2, h2, true); sc.closePath(); sc.fillStyle = fill; sc.fill(); }
function wline(x, color, width, dash) { sc.beginPath(); worldPath(x); sc.setLineDash(dash || []); sc.strokeStyle = color; sc.lineWidth = width; sc.stroke(); sc.setLineDash([]); }
const zOf = s => s - meters + SKZ;
function panorama(draw) {
  const off = ((-yaw * F) % PAN_W + PAN_W) % PAN_W;
  return x => { const sx = ((x + off) % PAN_W + PAN_W) % PAN_W; if (sx < W + 140) draw(sx); if (sx - PAN_W > -140) draw(sx - PAN_W); };
}
function sunAngle() {                 // auringon suunta kameraan nähden, radiaaneina (0 = suoraan edessä)
  let a = (SUN_X - yaw * F - 360) / F; a = ((a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; return a;
}

/* Areena: piirretty tausta horisontin yläpuolelle (assets/arena-day|night.webp, 769×172).
   Kuvan horisontti on 165 px kuvan yläreunasta; kaarteessa tausta liukuu hieman sivulle. */
const ARENA = { day: new Image(), night: new Image(), hz: 165, lights: [143, 536, 580] };
ARENA.day.src = 'assets/arena-day.webp'; ARENA.night.src = 'assets/arena-night.webp';
const redrawIdle = () => { if (phase === 'idle' || phase === 'done') render(performance.now()); };
ARENA.day.onload = ARENA.night.onload = redrawIdle;
const arenaReady = () => { const im = ARENA[themeName]; return im.complete && im.naturalWidth > 0; };
const arenaX = () => (W - 769) / 2 - cam * 22;
function drawBackdrop() {
  if (arenaReady()) { sc.drawImage(ARENA[themeName], arenaX(), HZ - ARENA.hz); return; }
  const sky = sc.createLinearGradient(0, 0, 0, HZ);
  sky.addColorStop(0, T.sky[0]); sky.addColorStop(.6, T.sky[1]); sky.addColorStop(1, T.sky[2]);
  sc.fillStyle = sky; sc.fillRect(0, 0, W, HZ + 1);
  if (themeName === 'night') {
    for (const s of PANO.stars) panorama(x => { sc.fillStyle = `rgba(220,232,255,${s.a})`; sc.fillRect(x, s.y, 1.4, 1.4); })(s.x);
    panorama(x => {
      const g = sc.createRadialGradient(x, HZ, 0, x, HZ, 260);
      g.addColorStop(0, 'rgba(255,150,80,.22)'); g.addColorStop(1, 'rgba(255,150,80,0)');
      sc.fillStyle = g; sc.fillRect(x - 260, HZ - 120, 520, 120);
    })(1350);
  } else {
    for (const c of PANO.clouds) panorama(x => {
      sc.fillStyle = 'rgba(255,255,255,.35)';
      sc.beginPath(); sc.ellipse(x, c.y, c.w / 2, 7, 0, 0, 7); sc.ellipse(x + c.w * .2, c.y - 5, c.w / 3, 7, 0, 0, 7); sc.fill();
    })(c.x);
    panorama(x => {                    // matala aurinko
      const g = sc.createRadialGradient(x, HZ - 26, 0, x, HZ - 26, 170);
      g.addColorStop(0, 'rgba(255,255,250,1)'); g.addColorStop(.06, 'rgba(255,252,235,.9)'); g.addColorStop(.25, 'rgba(255,240,200,.35)'); g.addColorStop(1, 'rgba(255,240,200,0)');
      sc.fillStyle = g; sc.fillRect(x - 170, HZ - 196, 340, 196);
    })(SUN_X);
  }
  PANO.blocks.forEach((b, bi) => panorama(x => {
    sc.fillStyle = T.building; sc.fillRect(x, HZ - 8 - b.h, b.w, b.h);
    sc.fillStyle = themeName === 'day' ? 'rgba(0,0,0,.12)' : 'rgba(0,0,0,0)'; sc.fillRect(x + b.w * .7, HZ - 8 - b.h, b.w * .3, b.h);
    for (let r = 0; r < 6; r++) for (let c = 0; c < 5; c++) {
      if (themeName === 'night' && PANO.windows[(bi * 30 + r * 5 + c) % 90] < .55) continue;
      sc.fillStyle = T.buildingWin; sc.fillRect(x + 6 + c * (b.w - 12) / 5, HZ - b.h + r * (b.h - 14) / 6, 4, 4);
    }
  })(b.x));
  panorama(x => {
    sc.fillStyle = themeName === 'day' ? '#4b5258' : '#0a1017'; sc.fillRect(x - 3, HZ - 92, 6, 84); sc.fillRect(x - 9, HZ - 100, 18, 10);
    sc.fillStyle = '#ff3b2f'; sc.beginPath(); sc.arc(x, HZ - 104, 2, 0, 7); sc.fill();
  })(1530);
  for (const t of PANO.trees) panorama(x => {
    if (t.pine) {                      // mänty: runko ja latvus ylhäällä
      sc.fillStyle = T.pine; sc.fillRect(x - .8, HZ - 6 - t.h, 1.8, t.h);
      sc.fillStyle = T.tree; sc.beginPath(); sc.ellipse(x - t.w * .4, HZ - 6 - t.h, t.w * .8, t.w * .45, -.2, 0, 7); sc.ellipse(x + t.w * .5, HZ - 4 - t.h, t.w * .7, t.w * .4, .3, 0, 7); sc.ellipse(x, HZ - 9 - t.h, t.w * .6, t.w * .35, 0, 0, 7); sc.fill();
      return;
    }
    sc.fillStyle = T.tree;
    sc.beginPath(); sc.moveTo(x - t.w, HZ - 5); sc.lineTo(x, HZ - 6 - t.h); sc.lineTo(x + t.w, HZ - 5); sc.fill();
    sc.fillStyle = T.treeLit; sc.beginPath(); sc.moveTo(x, HZ - 6 - t.h); sc.lineTo(x - t.w * .5, HZ - 6 - t.h * .4); sc.lineTo(x, HZ - 6 - t.h * .5); sc.fill();
  })(t.x);
  sc.fillStyle = T.snow; sc.fillRect(0, HZ - 6, W, 7);
}

function drawGround() {
  const ice = sc.createLinearGradient(0, HZ, 0, H);
  ice.addColorStop(0, T.ice[0]); ice.addColorStop(.25, T.ice[1]); ice.addColorStop(1, T.ice[2]);
  sc.fillStyle = ice; sc.fillRect(0, HZ, W, H - HZ);
  if (arenaReady()) {                  // valonheitinten heijastukset jäässä areenakuvan mastojen kohdalla
    const g = sc.createLinearGradient(0, HZ, 0, H), a = themeName === 'night' ? .45 : .18;
    g.addColorStop(0, `rgba(255,246,220,${a})`); g.addColorStop(1, 'rgba(255,246,220,0)');
    sc.fillStyle = g;
    for (const lx of ARENA.lights) { const x = arenaX() + lx; sc.beginPath(); sc.moveTo(x - 5, HZ); sc.lineTo(x + 5, HZ); sc.lineTo(x + 34 + (x - 360) * .3, H); sc.lineTo(x - 34 + (x - 360) * .3, H); sc.fill(); }
  } else if (themeName === 'day') {           // auringon kimallus märässä jäässä
    const a = sunAngle();
    if (Math.abs(a) < 1.1) {
      const x = 360 + Math.tan(a) * F, g = sc.createLinearGradient(0, HZ, 0, H);
      g.addColorStop(0, 'rgba(255,255,250,.95)'); g.addColorStop(.5, 'rgba(255,255,245,.35)'); g.addColorStop(1, 'rgba(255,255,245,0)');
      sc.fillStyle = g; sc.beginPath(); sc.moveTo(x - 6, HZ); sc.lineTo(x + 6, HZ); sc.lineTo(x + 70, H); sc.lineTo(x - 70, H); sc.fill();
    }
  }
  band(10.6, 0, 400, 0, T.ground);                 // ulkopuoli
  band(9.4, 0, 10.6, .9, T.snow);                   // ulkoreunan lumivalli
  band(9.4, 0, 9.6, .5, T.snowShade);
  band(-5, 0, -400, 0, T.snow);                     // sisäkenttä
  band(-5, 0, -5.8, .45, T.snowShade);
  const s0 = meters - SKZ;
  for (let s = Math.ceil(s0 / MARK_GAP) * MARK_GAP; s < s0 + 70; s += MARK_GAP) {
    const z = zOf(s); if (z < 2.4) continue;
    const lx = ((Math.sin(s * 12.9898) * 43758.5453) % 1) * 7 - 1.5;
    const [x1, y1] = proj(lx, z), [x2, y2] = proj(lx + .25, z + 1.1);
    sc.strokeStyle = `rgba(105,125,140,${clamp(.5 - z / 90, .05, .4)})`; sc.lineWidth = clamp(9 / z, .6, 2.5);
    sc.beginPath(); sc.moveTo(x1, y1); sc.lineTo(x2, y2); sc.stroke();
  }
  wline(-2, T.line, 3);
  wline(1.85, T.red, 3);
  wline(2.15, T.line, 3);
  wline(6.2, T.line, 3);
}

function lampRows() {
  const s0 = meters - SKZ, rows = [];
  for (let s = Math.ceil(s0 / ROW_GAP) * ROW_GAP; s < s0 + 230; s += ROW_GAP) { const z = zOf(s); if (z > 1.2) rows.push(z); }
  return rows.sort((a, b) => b - a);
}
function drawReflections(rows) {
  if (themeName !== 'night') return;
  for (const z of rows) {
    if (z > 90) continue;
    for (const x of LAMPS_X) {
      const [bx, by] = proj(x, z), my = Math.min(H + 40, proj(x, z, -wireH(x))[1]), w = clamp(F * .9 / z, 2, 50);
      sc.drawImage(REFL, bx - w / 2, by, w, Math.max(4, my - by));
    }
  }
}
function drawRig(rows) {
  for (const z of rows) {
    // Betonipylväät rivin päissä
    for (const px of [-12, 16]) {
      const [bx, by] = proj(px, z), [tx, ty] = proj(px, z, 9.8);
      sc.strokeStyle = T.pole; sc.lineWidth = clamp(F * .32 / z, .8, 12);
      sc.beginPath(); sc.moveTo(bx, by); sc.lineTo(tx, ty); sc.stroke();
    }
    // Vaijeri
    sc.beginPath();
    for (let i = 0; i <= 12; i++) { const x = -12 + i * 28 / 12, [a, b] = proj(x, z, wireH(x) + (i === 0 || i === 12 ? .5 : 0)); i ? sc.lineTo(a, b) : sc.moveTo(a, b); }
    sc.strokeStyle = T.wire; sc.lineWidth = clamp(F * .025 / z, .5, 2); sc.stroke();
    // Valaisimet
    const k = F / z;
    for (const x of LAMPS_X) {
      const [wx, wy] = proj(x, z, wireH(x)), [lx, ly] = proj(x, z, wireH(x) - .7);
      if (ly < -20 || ly > H) continue;
      sc.strokeStyle = T.wire; sc.lineWidth = clamp(k * .015, .4, 1.4); sc.beginPath(); sc.moveTo(wx, wy); sc.lineTo(lx, ly); sc.stroke();
      const w = Math.max(1.2, .5 * k), h = Math.max(.8, .2 * k);
      sc.fillStyle = T.lampShade; sc.beginPath(); sc.moveTo(lx - w * .25, ly - h); sc.lineTo(lx + w * .25, ly - h); sc.lineTo(lx + w * .5, ly); sc.lineTo(lx - w * .5, ly); sc.fill();
      sc.fillStyle = T.lampLit; sc.beginPath(); sc.ellipse(lx, ly, w * .45, Math.max(.6, h * .35), 0, 0, 7); sc.fill();
      if (themeName === 'night') { const g = clamp(k * 3.2, 8, 140); sc.drawImage(GLOW, lx - g / 2, ly - g / 2, g, g); }
    }
  }
}

function drawTrackFurniture() {
  const s0 = meters - SKZ;
  // Keltaiset ratapalikat kaarteiden sisäreunalla
  for (let s = Math.ceil((s0 + 70) / BLOCK_GAP) * BLOCK_GAP; s > s0; s -= BLOCK_GAP) {
    const z = zOf(s); if (z < 2.3 || !inCurve(fracAt(s))) continue;
    const [x, y] = proj(-2, z), k = F / z, w = .32 * k, h = .14 * k;
    sc.fillStyle = 'rgba(20,40,60,.2)'; sc.beginPath(); sc.ellipse(x + w * .3, y + 1, w * .8, h * .5, 0, 0, 7); sc.fill();
    sc.fillStyle = '#e7d21c'; sc.fillRect(x - w / 2, y - h, w, h);
    sc.fillStyle = '#a8961a'; sc.fillRect(x - w / 2, y - h * .35, w, h * .35);
  }
  // Punaiset liput kaarteiden alussa ja lopussa
  for (let s = Math.ceil(s0 + 80); s > s0 + 1; s--) {
    if (inCurve(fracAt(s)) === inCurve(fracAt(s - 1))) continue;
    const z = zOf(s); if (z < 2.3) continue;
    const [bx, by] = proj(-2.7, z), [tx, ty] = proj(-2.7, z, 1.25), k = F / z;
    sc.strokeStyle = '#f2f4f5'; sc.lineWidth = clamp(k * .03, .6, 3); sc.beginPath(); sc.moveTo(bx, by); sc.lineTo(tx, ty); sc.stroke();
    sc.fillStyle = '#e8401f'; sc.beginPath(); sc.moveTo(tx, ty); sc.lineTo(tx + .36 * k, ty + .13 * k); sc.lineTo(tx, ty + .3 * k); sc.fill();
  }
}

function drawGhost3D(now) {
  const gd = phase === 'race' || phase === 'done' ? ghostDist(clock) : null;
  if (gd === null) return;
  const z = zOf(gd), x = 4.1; if (z < 3.2 || z > 260) return;
  const [fx, fy] = proj(x, z), k = F / z, swing = Math.sin(now / 1000 * 2 * Math.PI * (goal === 500 ? 2.6 : 1.7));
  sc.save(); sc.globalAlpha = .62;
  sc.shadowColor = 'rgba(242,194,48,.9)'; sc.shadowBlur = Math.min(24, k * .25);
  const lw = Math.max(1.2, .16 * k), hip = [fx, fy - .74 * k], col = '#ffe7a3';
  limb(sc, [hip, [fx - .08 * k, fy - .38 * k], [fx + Math.sign(swing) * (.14 + .5 * Math.abs(swing)) * k, fy]], col, lw);
  limb(sc, [hip, [fx + .06 * k, fy - .4 * k], [fx - Math.sign(swing) * .1 * k, fy]], col, lw);
  sc.fillStyle = col; sc.beginPath(); sc.ellipse(fx, fy - .93 * k, .3 * k, .26 * k, 0, 0, 7); sc.fill();
  sc.beginPath(); sc.arc(fx, fy - 1.2 * k, .13 * k, 0, 7); sc.fill();
  limb(sc, [[fx - .26 * k, fy - 1.02 * k], [fx - (.34 + .2 * Math.max(0, swing)) * k, fy - .78 * k]], col, lw * .8);
  limb(sc, [[fx + .26 * k, fy - 1.02 * k], [fx + (.34 + .2 * Math.max(0, -swing)) * k, fy - .78 * k]], col, lw * .8);
  sc.restore();
  if (z < 60) {
    sc.font = `800 ${Math.round(clamp(k * .14, 10, 16))}px Barlow, Arial, sans-serif`; sc.textAlign = 'center';
    sc.fillStyle = 'rgba(6,20,31,.7)'; const t = ghostLabel(), w = sc.measureText(t).width + 12;
    sc.fillRect(fx - w / 2, fy - 1.42 * k - 16, w, 18); sc.fillStyle = '#f2c230'; sc.fillText(t, fx, fy - 1.42 * k - 3); sc.textAlign = 'start';
  }
}

function drawTrainees(now, shadowDir) {
  const t = phase === 'race' || phase === 'done' ? clock : 0;
  const list = TRAINEES.map(p => ({ ...p, z: zOf(p.base + p.v * t) })).filter(p => p.z > 3.5 && p.z < 220).sort((a, b) => b.z - a.z);
  for (const p of list) {
    const [fx, fy] = proj(p.x, p.z), k = F / p.z, swing = Math.sin(now / 1000 * 2 * Math.PI * .85 + p.ph);
    const lw = Math.max(1, .15 * k), hip = [fx, fy - .72 * k];
    if (shadowDir) {
      const [ex, ey] = proj(p.x + shadowDir[0] * 1.2, p.z + shadowDir[1] * 1.2);
      sc.strokeStyle = T.shadow; sc.lineWidth = .35 * k; sc.lineCap = 'round'; sc.beginPath(); sc.moveTo(fx, fy); sc.lineTo(ex, ey); sc.stroke();
    } else { sc.fillStyle = T.shadow; sc.beginPath(); sc.ellipse(fx, fy, .5 * k, .08 * k, 0, 0, 7); sc.fill(); }
    limb(sc, [hip, [fx + Math.sign(swing) * (.15 + .45 * Math.abs(swing)) * k, fy]], p.suit, lw);
    limb(sc, [hip, [fx - Math.sign(swing) * .1 * k, fy]], p.suit, lw);
    sc.fillStyle = p.suit; sc.beginPath(); sc.ellipse(fx, fy - .9 * k, .28 * k, .24 * k, 0, 0, 7); sc.fill();
    sc.fillStyle = p.top; sc.beginPath(); sc.ellipse(fx, fy - .98 * k, .27 * k, .14 * k, 0, Math.PI, 0); sc.fill();
    sc.fillStyle = p.helm; sc.beginPath(); sc.arc(fx, fy - 1.16 * k, .12 * k, 0, 7); sc.fill();
  }
}

function drawAir(dt) {
  const v = Math.max(speed, phase === 'race' ? 2 : .6), night = themeName === 'night';
  for (const f of flakes) {
    f.x += ((f.x - 360) * v * .04 * f.d + Math.sin(f.y * .05) * 6) * dt;
    f.y += ((f.y - HZ + 30) * v * .04 * f.d + (night ? 16 : 4) * f.d) * dt;
    if (f.x < -10 || f.x > W + 10 || f.y > H + 10) { f.x = 360 + (rnd() - .5) * 500; f.y = 20 + rnd() * (HZ + 20); }
    if (!night && f.d < .9) continue;   // päivällä vain harvat jääkiteet kimaltavat
    const s = .6 + f.d * (f.y / H) * 2.4;
    sc.globalAlpha = night ? .35 + .5 * f.d : .5 + .5 * Math.sin(lastFrame / 90 + f.x);
    sc.fillStyle = '#fff'; sc.fillRect(f.x, f.y, s, s);
  }
  sc.globalAlpha = 1;
  // Jääsiru potkuista
  for (let i = spray.length - 1; i >= 0; i--) {
    const p = spray[i]; p.age += dt; if (p.age > p.life) { spray.splice(i, 1); continue; }
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt;
    sc.globalAlpha = .9 * (1 - p.age / p.life); sc.fillStyle = '#ffffff';
    sc.beginPath(); sc.arc(p.x, p.y, p.r, 0, 7); sc.fill();
  }
  sc.globalAlpha = 1;
}
function kickSpray(side) {
  const d = side === 'left' ? -1 : 1, fx = 360 + d * 150, fy = FOOT + 6;
  for (let i = 0; i < 12; i++) spray.push({ x: fx + rnd() * 10 * d, y: fy, vx: d * (40 + rnd() * 120), vy: -60 - rnd() * 110, r: .8 + rnd() * 1.8, age: 0, life: .35 + rnd() * .3 });
}

/* ---------- Luistelija ---------- */
function limb(c, pts, color, width) {
  c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
  c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke();
}
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
// Kartiomainen raaja, jossa pyöreä varjostus: tumma reuna, valo ja heijastus vastakkaisella reunalla.
function cyl(c, a, b, wa, wb, col, lightSide = -1) {
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
  const g = c.createLinearGradient(a[0] - nx * wa / 2, a[1] - ny * wa / 2, a[0] + nx * wa / 2, a[1] + ny * wa / 2);
  const [dark, mid, lite] = col, L = lightSide < 0;
  g.addColorStop(0, L ? lite : dark); g.addColorStop(.35, mid); g.addColorStop(.7, mid); g.addColorStop(1, L ? dark : lite);
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(a[0] + nx * wa / 2, a[1] + ny * wa / 2); c.lineTo(b[0] + nx * wb / 2, b[1] + ny * wb / 2);
  c.lineTo(b[0] - nx * wb / 2, b[1] - ny * wb / 2); c.lineTo(a[0] - nx * wa / 2, a[1] - ny * wa / 2);
  c.closePath(); c.fill();
  c.beginPath(); c.arc(a[0], a[1], wa / 2, 0, 7); c.fill();
  c.beginPath(); c.arc(b[0], b[1], wb / 2, 0, 7); c.fill();
}
const SUIT = ['#07080a', '#17191e', '#3a3f49'], RED = ['#7a1a0a', '#d33a18', '#ff8a5c'];

/* Kuvaluistelija: piirretyt asennot (assets/skater2-*.webp), skaalattu kypärän leveyden mukaan.
   hx, hy = kypärän keskikohta kuvassa (px). Pää pysyy paikallaan, jalat ja lantio liikkuvat.
   Kuvissa potkaisee oikea jalka; vasemman jalan asennot ovat peilikuvia. */
const SPR = { ready: 0, need: 8, k: .5, head: 212,
  glide: { hx: 58.1, hy: 24.5 }, set: { hx: 54.5, hy: 26.7 }, push: { hx: 146.0, hy: 28.6 }, recover: { hx: 172.5, hy: 24.4 },
  backhands: { hx: 99.6, hy: 34.4 },                                  // 1 500 m:n liuku kädet selän takana
  // Lähtö ja maali: kuvat on sovitettu jaloista jäähän (foot), ei pään mukaan. s = koon korjaus.
  marks: { hx: 134.8, hy: 50.3, s: .85, foot: true },               // "Paikoillenne": käsi ylhäällä
  run: { hx: 119.9, hy: 30.3, s: .85, foot: true },                 // lähdön juoksuaskel
  lunge: { hx: 66.4, hy: 34.0, foot: true },                        // loppuojennus maaliviivalla
  shown: null, prev: null, since: 0 };
let finishAt = 0;
for (const k of ['glide', 'set', 'push', 'recover', 'backhands', 'marks', 'run', 'lunge']) { const im = new Image(); im.onload = () => { SPR.ready++; if (SPR.ready === SPR.need) redrawIdle(); }; im.src = `assets/skater2-${k}.webp`; SPR[k].img = im; }

function poseNow(now) {
  if (phase === 'marks') return { k: 'marks', m: false };
  if (phase === 'set' || phase === 'false') return { k: 'set', m: false };
  if ((phase === 'race' && meters >= goal - 6) || (phase === 'done' && result && now - finishAt < 1600)) return { k: 'lunge', m: false };
  if (phase === 'idle') return { k: 'marks', m: false };   // aloitusruutu: luistelija seisoo areenalla
  if (!lastKick) return { k: 'glide', m: false };
  if (phase === 'race' && strokes <= 4 && now - lastKick < 320) return { k: 'run', m: lastSide === 'left' };   // ensimmäiset askeleet juosten
  const age = now - lastKick, m = lastSide === 'left';
  const glide = goal === 1500 && !bell && phase === 'race' ? 'backhands' : 'glide';   // pitkällä matkalla kädet selän takana
  return { k: age < 150 ? 'push' : age < 300 ? 'recover' : glide, m: age < 300 ? m : glide === 'backhands' ? false : m };
}
function drawPose(c, p, alpha) {
  const F = SPR[p.k], im = F.img, k = SPR.k * (F.s || 1), w = im.naturalWidth * k, h = im.naturalHeight * k;
  c.save(); c.globalAlpha = alpha;
  if (F.foot) c.translate(0, SPR.head - (im.naturalHeight - F.hy) * k + 6);   // jalat jäähän
  if (p.m) c.scale(-1, 1);
  c.drawImage(im, -F.hx * k, -F.hy * k, w, h);
  c.restore();
}
function paintSprite(c, now) {
  const p = poseNow(now), key = p.k + (p.m ? 'L' : 'R');
  if (key !== SPR.shown) { SPR.prev = SPR.shownPose || p; SPR.shown = key; SPR.shownPose = p; SPR.since = now; }
  const fade = clamp((now - SPR.since) / 45, 0, 1);   // lyhyt häivytys asennosta toiseen
  const raw = lastKick ? clamp(1 - (now - lastKick) / 380, 0, 1) : 0;
  c.clearRect(0, 0, W, H);
  c.save(); c.translate(360, FOOT - SPR.head + (phase === 'set' ? 6 : 0)); c.rotate(-cam * .2);   // kaarteessa kallistus, asennot samat kuin suoralla
  if (fade < 1 && SPR.prev) drawPose(c, SPR.prev, 1 - fade);
  drawPose(c, p, fade < 1 ? fade : 1);
  c.restore();
  for (const side of ['left', 'right']) $(side).classList.toggle('stroke', phase === 'race' && side === lastSide && raw > .35);
}

function paintSkater(c, now) {
  if (SPR.ready === SPR.need) { paintSprite(c, now); return; }
  const dir = lastSide === 'left' ? -1 : 1;
  const raw = lastKick ? clamp(1 - (now - lastKick) / 380, 0, 1) : 0;
  const ext = 1 - (1 - raw) ** 2;
  const low = phase === 'set' ? 8 : phase === 'marks' ? 3 : 0;
  const bob = Math.sin(raw * Math.PI) * 2.5;
  const sway = -dir * ext * 16, sup = -dir, ls = themeName === 'day' ? (sunAngle() > 0 ? 1 : -1) : -1;
  c.clearRect(0, 0, W, H);
  c.save(); c.translate(360, FOOT); c.rotate(-cam * .2);

  const hipY = -92 + low + bob;
  const legs = [
    { s: sup, hip: [sway + sup * 12, hipY], knee: [sway * .6 + sup * 19, -54 + low * .5], ankle: [sup * 11 + sway * .4, -12], tilt: 0, push: false },
    { s: dir, hip: [sway + dir * 12, hipY], knee: [dir * (21 + 34 * ext) + sway * .5, -56 + 8 * ext], ankle: [dir * (16 + 108 * ext), -12 + 5 * ext], tilt: dir * .55 * ext, push: true }
  ];
  // Taempi jalka ensin: ojentuva jalka jää tukijalan taakse
  for (const Lg of [...legs].sort(a => a.push ? -1 : 1)) {
    cyl(c, Lg.knee, Lg.ankle, 19, 12, RED, ls);
    cyl(c, Lg.hip, Lg.knee, 27, 19, SUIT, ls);
    // Kenkä ja pitkä klap-terä, joka osoittaa eteenpäin pakopistettä kohti
    c.save(); c.translate(Lg.ankle[0], Lg.ankle[1]); c.rotate(Lg.tilt);
    c.fillStyle = '#050507'; c.beginPath(); c.roundRect(-8, -4, 16, 14, 4); c.fill();
    c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(-6, -2, 3, 9);
    c.strokeStyle = '#2a2e35'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 10); c.lineTo(0, 13); c.stroke();
    c.strokeStyle = '#e8eef2'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 14); c.lineTo(Lg.push ? -Lg.s * 4 : 0, 5); c.stroke();
    c.restore();
  }

  // Lantio ja selkä kumarassa
  const tilt = dir * ext * .1, bx = sway * 1.05;
  c.save(); c.translate(bx, -124 + low + bob); c.rotate(tilt);
  for (const s of [-1, 1]) { c.fillStyle = '#0c0d10'; c.beginPath(); c.ellipse(s * 11, 28, 14, 12, s * .2, 0, 7); c.fill(); }
  const back = c.createRadialGradient(ls * 14, -14, 4, 0, 0, 46);
  back.addColorStop(0, '#41464f'); back.addColorStop(.5, '#16181d'); back.addColorStop(1, '#060708');
  c.fillStyle = back;
  c.beginPath();
  c.moveTo(-25, 30); c.bezierCurveTo(-30, 14, -22, 2, -27, -14);
  c.bezierCurveTo(-31, -24, -36, -30, -30, -36);
  c.quadraticCurveTo(0, -44, 30, -36);
  c.bezierCurveTo(36, -30, 31, -24, 27, -14);
  c.bezierCurveTo(22, 2, 30, 14, 25, 30);
  c.quadraticCurveTo(0, 36, -25, 30); c.fill();
  // Punainen yläselkä ja hartiat, alareuna kaartuu V:ksi
  c.save(); c.clip();
  const red = c.createLinearGradient(-36, 0, 36, 0);
  red.addColorStop(0, ls < 0 ? RED[2] : RED[0]); red.addColorStop(.4, RED[1]); red.addColorStop(1, ls < 0 ? RED[0] : RED[2]);
  c.fillStyle = red; c.beginPath(); c.moveTo(-42, -46); c.lineTo(42, -46); c.lineTo(42, -22); c.quadraticCurveTo(0, 0, -42, -22); c.fill();
  c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.moveTo(-42, -22); c.quadraticCurveTo(0, 0, 42, -22); c.lineTo(42, -19); c.quadraticCurveTo(0, 3, -42, -19); c.fill();
  c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(-1.5, -10, 3, 34);                    // selkäranka
  c.fillStyle = 'rgba(255,255,255,.08)'; c.beginPath(); c.ellipse(-14 * -ls, -16, 10, 6, -.3, 0, 7); c.fill();
  c.restore();
  c.restore();

  // Kädet: 500 m:llä heilurit, 1 500 m:llä selän takana loppukiriin asti
  const shY = -146 + low + bob, sh = s => [bx + s * 28, shY];
  const swingArms = goal === 500 || bell || phase === 'set';
  const arms = swingArms ? [
    { s: dir, el: [bx + dir * (40 + 4 * ext), shY + 6 - 4 * ext], hd: [bx + dir * (24 - 4 * ext), shY + 14 - 14 * ext] },
    { s: -dir, el: [bx - dir * (56 + 10 * ext), shY + 14], hd: [bx - dir * (64 + 14 * ext), shY + 32] }
  ] : [
    { s: -1, el: [bx - 38, shY + 22], hd: [bx - 5, shY + 34] },
    { s: 1, el: [bx + 38, shY + 22], hd: [bx + 5, shY + 36] }
  ];
  for (const a of arms) {
    cyl(c, sh(a.s), a.el, 14, 12, RED, ls);
    cyl(c, a.el, a.hd, 12, 10, SUIT, ls);
    if (a.s === -1) cyl(c, lerp(sh(-1), a.el, .38), lerp(sh(-1), a.el, .62), 14.5, 13.5, ['#b9c2c9', '#f4f6f8', '#ffffff'], ls);   // sisäradan valkoinen käsinauha
    c.fillStyle = '#060608'; c.beginPath(); c.ellipse(a.hd[0], a.hd[1], 7, 6, 0, 0, 7); c.fill();
  }

  // Sininen kypärä tuuletusrei'illä
  const hx = bx + dir * ext * 3, hy = -162 + low + bob * .5;
  c.fillStyle = '#0e0f12'; c.beginPath(); c.ellipse(hx, hy + 9, 9, 6, 0, 0, 7); c.fill();         // niska
  const hg = c.createRadialGradient(hx + ls * 6, hy - 8, 2, hx, hy, 20);
  hg.addColorStop(0, '#8fc0ff'); hg.addColorStop(.35, '#2a7cf0'); hg.addColorStop(1, '#0b3c95');
  c.fillStyle = hg; c.beginPath(); c.ellipse(hx, hy, 17.5, 16, 0, 0, 7); c.fill();
  c.fillStyle = 'rgba(5,20,60,.75)';
  for (const [vx, vy, r] of [[-7, -6, -.4], [0, -9, 0], [7, -6, .4], [-4, 2, -.2], [4, 2, .2]]) { c.beginPath(); c.ellipse(hx + vx, hy + vy, 1.6, 4.2, r, 0, 7); c.fill(); }
  c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(hx + ls * 7, hy - 9, 4.5, 2.6, ls * .5, 0, 7); c.fill();
  c.restore();

  const expect = phase === 'race' && lastSide ? other(lastSide) : null, urge = coach && coach.kind !== 'ok' && phase === 'race';
  for (const side of ['left', 'right']) {
    const el = $(side);
    el.classList.toggle('stroke', phase === 'race' && side === lastSide && raw > .35);
    el.classList.toggle('next', side === expect);
    el.classList.toggle('urge', !!urge && (coach.side ? side === coach.side : true));
  }
}

function shadowVectors(rows) {        // varjon suunta ruudulla per pikselin korkeus
  const toScreen = (gx, gz) => {
    const [fx, fy] = proj(0, SKZ), [ex, ey] = proj(gx, Math.max(1.3, SKZ + gz));
    return [(ex - fx) / (F / SKZ), (ey - fy) / (F / SKZ)];
  };
  if (themeName === 'day') {
    const a = sunAngle(), k = 2.6;
    return { list: [{ v: toScreen(-Math.sin(a) * k, -Math.cos(a) * k), a: 1 }], ground: [-Math.sin(a), -Math.cos(a)] };
  }
  const list = [];
  const ahead = rows.filter(z => z > SKZ).sort((p, q) => p - q)[0], behind = rows.filter(z => z <= SKZ).sort((p, q) => q - p)[0];
  for (const z of [ahead, behind]) if (z !== undefined) { const dz = SKZ - z, d = Math.abs(dz); list.push({ v: toScreen(0, dz / 8), a: clamp(1 - d / ROW_GAP, .3, 1) }); }
  return { list, ground: null };
}

function drawSkaterLayer(now, rows) {
  paintSkater(skx, now);
  const sv = shadowVectors(rows);
  // Varjot: siluetti litistettynä maahan valon suunnasta
  fxx.clearRect(0, 0, W, H); fxx.globalCompositeOperation = 'source-over';
  fxx.drawImage(skCan, 0, 0); fxx.globalCompositeOperation = 'source-in';
  fxx.fillStyle = T.shadow; fxx.fillRect(0, 0, W, H); fxx.globalCompositeOperation = 'source-over';
  for (const s of sv.list) {
    const [sx, sy] = s.v;
    sc.save(); sc.globalAlpha = s.a;
    sc.setTransform(1, 0, -sx, -sy, sx * FOOT, FOOT + sy * FOOT);
    sc.drawImage(fxCan, 0, 0, W, FOOT, 0, 0, W, FOOT);
    sc.restore();
  }
  // Peilikuva märässä jäässä
  fxx.clearRect(0, 0, W, H);
  fxx.save(); fxx.setTransform(1, 0, 0, -1, 0, 2 * FOOT + 6); fxx.drawImage(skCan, 0, 0); fxx.restore();
  fxx.globalCompositeOperation = 'destination-in';
  const g = fxx.createLinearGradient(0, FOOT, 0, H); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  fxx.fillStyle = g; fxx.fillRect(0, 0, W, H); fxx.globalCompositeOperation = 'source-over';
  sc.globalAlpha = T.refl; sc.drawImage(fxCan, 0, 0); sc.globalAlpha = 1;
  // Potkujen jäljet
  for (const m of trails) {
    const age = (now - m.t) / 650; if (age < 0 || age > 1) continue;
    const d = m.side === 'left' ? -1 : 1, x = 360 + d * (40 + 90 * (1 - age * .3));
    sc.globalAlpha = .85 * (1 - age); sc.strokeStyle = '#fff'; sc.lineWidth = 3; sc.lineCap = 'round';
    sc.beginPath(); sc.moveTo(x - d * 30, FOOT + 4 + age * 18); sc.lineTo(x + d * 26, FOOT - 4 + age * 18); sc.stroke();
    sc.globalAlpha = 1;
  }
  sc.drawImage(skCan, 0, 0);
  return sv.ground;
}

function drawWorld(now) {
  const dt = lastFrame ? clamp((now - lastFrame) / 1000, 0, .1) : 0; lastFrame = now;
  buildBend();
  drawBackdrop();
  drawGround();
  const rows = lampRows();
  if (!arenaReady()) drawReflections(rows);
  drawTrackFurniture();
  const ground = themeName === 'day' ? [-Math.sin(sunAngle()), -Math.cos(sunAngle())] : null;
  drawTrainees(now, ground);
  drawGhost3D(now);
  if (!arenaReady()) drawRig(rows.filter(z => z > SKZ + 1));
  drawSkaterLayer(now, rows);
  if (!arenaReady()) drawRig(rows.filter(z => z <= SKZ + 1));
  drawAir(dt);
}

function drawHud(now) {
  sc.textAlign = 'center'; sc.textBaseline = 'middle';
  if (phase === 'marks' || phase === 'set' || phase === 'false') {
    sc.fillStyle = 'rgba(3,8,13,.45)'; sc.fillRect(0, 0, W, H);
    sc.fillStyle = phase === 'false' ? '#ff8a6a' : '#ffffff';
    sc.font = 'italic 900 54px Barlow, Arial, sans-serif';
    sc.fillText(tr(phase === 'marks' ? 'hudMarks' : phase === 'set' ? 'hudSet' : 'hudFalse'), 360, 62);
  }
  const f = gunFlash ? 1 - (now - gunFlash) / 260 : 0;
  if (f > 0 && phase === 'race') { sc.fillStyle = `rgba(255,255,255,${.6 * f})`; sc.fillRect(0, 0, W, H); }
  if (phase === 'race' && cam > .5) {
    sc.globalAlpha = Math.min(1, (cam - .5) * 3);
    sc.fillStyle = '#e8602c'; sc.beginPath(); sc.roundRect(16, 14, 108, 30, 8); sc.fill();
    sc.fillStyle = '#fff'; sc.font = '800 17px Barlow, Arial, sans-serif'; sc.fillText(tr('hudCurve'), 70, 30);
    sc.globalAlpha = 1;
  }
  if (phase === 'marks' || phase === 'set') {
    sc.fillStyle = 'rgba(255,255,255,.85)'; sc.font = '700 20px Barlow, Arial, sans-serif';
    sc.fillText(tr('hudRemember'), 360, H - 22);
  }
  if (phase === 'race' && coach) {
    const pulse = coach.kind === 'ok' ? 1 : .88 + .12 * Math.sin(now / 90), wrong = coach.kind === 'wrong';
    const label = tr(coach.kind === 'ok' ? 'hudOk' : coach.side ? (coach.side === 'left' ? 'hudNowL' : 'hudNowR') : 'hudEither');
    sc.font = 'italic 900 30px Barlow, Arial, sans-serif';
    const w = sc.measureText(label).width + 40, x = coach.side === 'left' ? 200 : coach.side === 'right' ? 520 : 360;
    sc.globalAlpha = pulse;
    sc.fillStyle = wrong ? '#d8411d' : coach.kind === 'ok' ? '#1f8a5a' : '#0b2433'; sc.beginPath(); sc.roundRect(x - w / 2, 58, w, 46, 12); sc.fill();
    sc.fillStyle = '#fff'; sc.fillText(label, x, 82);
    sc.globalAlpha = 1;
    if (wrong) { sc.font = '700 16px Barlow, Arial, sans-serif'; const t = tr('hudSame'), tw = sc.measureText(t).width + 20; sc.fillStyle = 'rgba(6,20,31,.8)'; sc.beginPath(); sc.roundRect(x - tw / 2, 108, tw, 24, 8); sc.fill(); sc.fillStyle = '#fff'; sc.fillText(t, x, 121); }
  }
  const hg = phase === 'race' ? ghostDist(clock) : null;
  if (hg !== null) {
    const gap = hg - meters, txt = Math.abs(gap) < 1 ? tr('ghostBeside') : tr(gap > 0 ? 'ghostAhead' : 'ghostBehind', { n: Math.round(Math.abs(gap)) });
    sc.font = '700 16px Barlow, Arial, sans-serif'; const w = sc.measureText(txt).width + 20;
    sc.fillStyle = 'rgba(6,20,31,.72)'; sc.beginPath(); sc.roundRect(16, H - 40, w, 26, 8); sc.fill();
    sc.fillStyle = gap > 0 ? '#f2c230' : '#7fe0a8'; sc.textAlign = 'left'; sc.fillText(txt, 26, H - 27); sc.textAlign = 'center';
  }
  if (phase === 'race' || phase === 'done') {
    sc.textAlign = 'right'; sc.fillStyle = 'rgba(255,255,255,.85)'; sc.font = '700 18px Barlow, Arial, sans-serif';
    sc.fillText(Math.round(speed * 3.6) + ' km/h', 702, 30);
  }
  sc.textAlign = 'start'; sc.textBaseline = 'alphabetic';
}

/* ---------- Ratakartta ---------- */
const rk = $('rink').getContext('2d');
function ovalPath(r) {
  rk.beginPath();
  for (let i = 0; i <= 120; i++) { const [x, y] = pointAt(i / 120, r); i ? rk.lineTo(x, y) : rk.moveTo(x, y); }
  rk.closePath();
}
function ghostAt(t) {
  if (!best) return null;
  const i = t * 5, k = Math.floor(i), a = best.samples[k], b = best.samples[k + 1];
  if (a === undefined) return goal;
  return b === undefined ? a : a + (b - a) * (i - k);
}
function drawRink() {
  rk.clearRect(0, 0, 840, 300);
  ovalPath(97); rk.strokeStyle = '#dfe8ee'; rk.lineWidth = 76; rk.stroke();
  ovalPath(58); rk.fillStyle = '#0f2433'; rk.fill();
  for (const r of [59, 135]) { ovalPath(r); rk.strokeStyle = '#2d4f9e'; rk.lineWidth = 2; rk.stroke(); }
  rk.setLineDash([10, 8]); ovalPath(97); rk.strokeStyle = 'rgba(45,79,158,.8)'; rk.lineWidth = 2; rk.stroke(); rk.setLineDash([]);
  // Kaarteiden kartiot
  rk.fillStyle = '#e8602c';
  for (let i = 0; i < 160; i++) { const f = i / 160; if (inCurve(f) && i % 3 === 0) { const [x, y] = pointAt(f, 63); rk.beginPath(); rk.arc(x, y, 2.4, 0, 7); rk.fill(); } }
  rk.textAlign = 'center';
  rk.fillStyle = '#e9eef2'; rk.font = 'italic 800 38px Barlow, Arial, sans-serif'; rk.fillText('VIITANIEMI', 420, 152);
  rk.fillStyle = '#8fa6b2'; rk.font = '600 16px Barlow, Arial, sans-serif'; rk.fillText(tr('mapCity'), 420, 178);
  // Lähtö- ja maaliviiva
  const across = (f, draw) => { const a = pointAt(f, 59), b = pointAt(f, 135); draw(a, b); };
  across(startF, (a, b) => { rk.strokeStyle = 'rgba(255,255,255,.7)'; rk.lineWidth = 3; rk.beginPath(); rk.moveTo(...a); rk.lineTo(...b); rk.stroke(); });
  across(FIN_F, (a, b) => {
    rk.lineWidth = 7; rk.strokeStyle = '#fff'; rk.beginPath(); rk.moveTo(...a); rk.lineTo(...b); rk.stroke();
    rk.setLineDash([6, 6]); rk.strokeStyle = '#111'; rk.beginPath(); rk.moveTo(...a); rk.lineTo(...b); rk.stroke(); rk.setLineDash([]);
  });
  rk.fillStyle = '#e9eef2'; rk.font = '700 13px Barlow, Arial, sans-serif';
  const [mx, my] = pointAt(FIN_F, 150); rk.fillText(tr('mapFinish'), mx, my - 4);
  // Ennätyshaamu ulkoradalla
  const gd = (phase === 'race' || phase === 'done') ? ghostDist(clock) : null;
  if (gd !== null) {                                    // valittu haamu ulkoradalla
    const [gx, gy] = pointAt(fracAt(gd), 116);
    rk.fillStyle = '#f2c230'; rk.strokeStyle = '#06141f'; rk.lineWidth = 2;
    rk.beginPath(); rk.arc(gx, gy, 7, 0, 7); rk.fill(); rk.stroke();
    rk.fillStyle = '#f2c230'; rk.font = '800 12px Barlow, Arial, sans-serif'; rk.textAlign = 'center';
    rk.fillText(tr('mapGhost'), gx, gy + (gy < 150 ? -12 : 22));
  }
  // Pelaaja sisäradalla ja jälki
  for (let k = 8; k >= 1; k--) {
    if (meters - k * 4 < 0) continue;
    const [x, y] = pointAt(fracAt(meters - k * 4), 78);
    rk.fillStyle = `rgba(240,80,42,${.5 * (1 - k / 9)})`; rk.beginPath(); rk.arc(x, y, 6 - k * .4, 0, 7); rk.fill();
  }
  const [px, py] = pointAt(fracAt(meters), 78);
  rk.fillStyle = '#f0502a'; rk.strokeStyle = '#fff'; rk.lineWidth = 2.5;
  rk.beginPath(); rk.arc(px, py, 9, 0, 7); rk.fill(); rk.stroke();
  rk.textAlign = 'start';
}

function render(now) {
  drawWorld(now);
  drawHud(now);
  drawRink();
  $('distance').textContent = Math.floor(meters) + ' m';
  $('time').textContent = format(clock);
  // Vauhtirivi: nyt, kisan huippu ja tahti. Väri kertoo, kertyykö vauhti oikealla tahdilla.
  $('spd').textContent = Math.round(speed * 3.6);
  $('top').textContent = Math.round(topSpeed * 3.6);
  const cadEl = $('cad'), fresh = phase === 'race' && kickTimes.length >= 2 && now - lastKick < 900;
  if (fresh) {
    const cad = (kickTimes.length - 1) / ((kickTimes.at(-1) - kickTimes[0]) / 1000);
    cadEl.textContent = cad.toFixed(1).replace('.', tr('decimal'));
    cadEl.className = goal === 500 ? (cad > 7.7 ? 'bad' : cad < 5 ? 'slow' : 'good') : (cad > 1.85 ? 'bad' : cad < 1.55 ? 'slow' : 'good');
  } else { cadEl.textContent = '–'; cadEl.className = ''; }
  const e = $('energy'); e.style.width = energy + '%'; e.classList.toggle('low', energy < 30);
  // Rytmipalkki: täysi leveys 0,85 s. Vaalea alue 0,52–0,66 s on paras potkuhetki.
  const bg = phase === 'race' && lastKick ? (now - lastKick) / 1000 : 0, bi = $('beat');
  bi.style.width = Math.min(100, bg / .85 * 100) + '%';
  bi.className = !bg ? '' : bg < .48 ? 'early' : bg <= .66 ? 'ideal' : 'late';
}

/* ---------- Tulostaulu ---------- */
let boardReq = 0;
function boardRow(name, ms, me) {
  const li = document.createElement('li'), n = document.createElement('span'), t = document.createElement('b');
  n.textContent = name; t.textContent = format(ms / 1000); li.append(n, t);
  if (me) li.classList.add('me');
  return li;
}
function fmtDay(at) { const d = new Date(at); return at && !isNaN(d) ? d.toLocaleDateString(tr('locale')) : ''; }
function renderLocal(note, highlight) {
  const list = Board.local(goal).slice(0, 5);
  $('boardtitle').textContent = tr('boardOwn', { d: tr('dist', goal) });
  $('boardnote').textContent = note || tr(list.length ? 'boardLocal' : 'boardLocalEmpty');
  $('boardlist').replaceChildren(...list.map(r => boardRow(fmtDay(r.at) || '–', r.ms, r.ms === highlight)));
}
async function renderBoard(highlight) {
  if (!Board.online) { renderLocal('', highlight); return; }
  const req = ++boardReq, me = store.get('terakiri-name');
  $('boardtitle').textContent = tr('boardTitle', { d: tr('dist', goal) });
  $('boardnote').textContent = tr('boardLoading');
  try {
    const rows = await Board.top(goal);
    if (req !== boardReq) return;
    $('boardnote').textContent = tr(rows.length ? 'boardNote' : 'boardEmpty');
    $('boardlist').replaceChildren(...rows.map(r => boardRow(r.name, r.time_ms, r.name === me && r.time_ms === highlight)));
  } catch {
    if (req === boardReq) renderLocal(tr('boardDown'), highlight);
  }
}
$('submit').onsubmit = async e => {
  e.preventDefault();
  if (!result) return;
  const name = $('name').value.trim(), btn = $('submit').querySelector('button');
  if (!Board.validName(name)) { $('submitinfo').textContent = tr('nameBad'); return; }
  btn.disabled = true; $('submitinfo').textContent = tr('sending');
  try {
    const ms = Math.round(result.time * 1000);
    await Board.submit(result.goal, ms, name, result.samples);
    store.set('terakiri-name', name);
    $('submitinfo').textContent = tr(result.beatGame ? 'sentWr' : 'sent');
    renderBoard(ms); loadGameRecord();
  } catch {
    btn.disabled = false; $('submitinfo').textContent = tr('sendFail');
  }
};

/* ---------- Jakaminen ja tuloskortti ---------- */
$('share').onclick = async () => {
  if (!result) return;
  const text = tr('shareText', { d: tr('dist', result.goal), t: format(result.time) });
  const url = new URL(location.href); url.search = ''; url.searchParams.set('matka', result.goal); url.searchParams.set('lang', LANG);
  try {
    if (navigator.share) await navigator.share({ text, url: url.href });
    else { await navigator.clipboard.writeText(text + ' ' + url.href); $('shareinfo').textContent = tr('copied'); }
  } catch (err) { if (err.name !== 'AbortError') $('shareinfo').textContent = text + ' ' + url.href; }
};

const posterImg = new Image(); posterImg.src = tr('poster');
function makeCard() {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350;
  const x = c.getContext('2d');
  x.fillStyle = '#06141f'; x.fillRect(0, 0, 1080, 1350);
  if (posterImg.complete && posterImg.naturalWidth) x.drawImage(posterImg, 0, 0, 1080, 1350);
  const g = x.createLinearGradient(0, 700, 0, 1350);
  g.addColorStop(0, 'rgba(6,20,31,0)'); g.addColorStop(.35, 'rgba(6,20,31,.92)'); g.addColorStop(1, '#06141f');
  x.fillStyle = g; x.fillRect(0, 700, 1080, 650);
  x.textAlign = 'left'; x.fillStyle = '#dceaf2';
  x.font = '700 44px Barlow, Arial, sans-serif';
  x.fillText(tr(result.goal === 500 ? 'card500' : 'card1500') + (result.improved ? tr('cardPb') : ''), 72, 1020);
  x.fillStyle = '#ffffff'; x.font = 'italic 900 190px Barlow, Arial, sans-serif';
  x.fillText(format(result.time), 60, 1190);
  x.fillStyle = '#8fa6b2'; x.font = '600 36px Barlow, Arial, sans-serif';
  x.fillText(tr('cardReaction', { t: format(result.reaction ?? 0) }), 72, 1265);
  return c;
}
$('card').onclick = () => {
  if (!result) return;
  makeCard().toBlob(async blob => {
    const file = new File([blob], `pikaluistelu-${result.goal}m.png`, { type: 'image/png' });
    try {
      if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], text: tr('title') }); return; }
    } catch (err) { if (err.name === 'AbortError') return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    $('shareinfo').textContent = tr('cardSaved');
  }, 'image/png');
};

/* ---------- Ohjaus ---------- */
for (const side of ['left', 'right']) {
  const b = $(side);
  b.onpointerdown = e => { e.preventDefault(); kick(side); };
  b.onclick = e => { if (e.detail === 0) kick(side); };     // näppäimistö ja ruudunlukija
  b.oncontextmenu = e => e.preventDefault();
}
const KEYS = { ArrowLeft: 'left', ArrowRight: 'right', a: 'left', d: 'right', A: 'left', D: 'right' };
document.addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  const side = KEYS[e.key];
  if (side && phase !== 'idle' && phase !== 'done') { e.preventDefault(); if (!e.repeat) kick(side); }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && ['race', 'marks', 'set', 'false'].includes(phase)) { reset(); setStatus(tr('stPaused')); }
});
$('start').onclick = start;
$('stop').onclick = reset;
$('short').onclick = () => select(500);
$('long').onclick = () => select(1500);

// Kielen vaihto: ei kesken kisan
$('lang').onclick = () => {
  if (['race', 'marks', 'set', 'false'].includes(phase)) return;
  LANG = LANG === 'fi' ? 'en' : 'fi';
  store.set('pikaluistelu-lang', LANG);
  const u = new URL(location.href); u.searchParams.set('lang', LANG); history.replaceState(null, '', u);
  applyStatic(); posterImg.src = tr('poster');
  paintMute(); paintTheme(); fact();
  select(goal);
};
applyStatic();
ghost.on = store.get('pikaluistelu-ghost') === '1';
ghost.who = store.get('pikaluistelu-ghostwho') || 'own';
paintMute();
paintTheme();
fact();
select(new URLSearchParams(location.search).get('matka') === '1500' ? 1500 : 500);
