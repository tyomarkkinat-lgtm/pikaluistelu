'use strict';
/* Teräkiri – pelilogiikka ja piirto */

const $ = id => document.getElementById(id);
const LAP = 1000 / 3;              // Viitaniemen kierros 333⅓ m
const W = 720, H = 288, HZ = 112;  // luistelijanäkymän koko ja horisontti
const format = t => t.toFixed(2).replace('.', ',') + ' s';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* ---------- Jäätiedot ---------- */
const tracks = 'https://www.luisteluliitto.fi/pikaluistelu/radat/';
const rules = 'https://www.isu-skating.com/en/news/speed-skating-rules-explained/', lanes = 'https://www.isu-skating.com/en/speed-skating/news/explained-why-speed-skaters-switch-lanes/';
const facts = [
  ['Joukkuekilpailussa (team pursuit) aika otetaan, kun joukkueen kolmas luistelija ylittää maaliviivan.', rules],
  ['Perinteisillä kilpailumatkoilla jäällä on kaksi luistelijaa kerrallaan. Kaikkien parien ajat ratkaisevat sijoitukset.', rules],
  ['Luistelijat vaihtavat rataa takasuoralla. Näin kumpikin luistelee täyden kierroksen aikana yhden sisäkaarteen ja yhden ulkokaarteen.', lanes],
  ['Kansainvälisellä 400 metrin radalla 1 500 metriä on kolme ja kolme neljäsosaa kierrosta.', lanes],
  ['Kansainvälisissä kisoissa ajanotto tallentaa sekunnin tuhannesosat. Niillä voidaan ratkaista sijoitus, jos sadasosat ovat samat.', rules],
  ['Viitaniemen tekojääradan kierros on 333⅓ metriä.', tracks],
  ['Viitaniemen radalla 1 500 metriin mahtuu neljä täyttä kierrosta ja yksi puolikas.', tracks],
  ['Seinäjoen jääurheilukeskuksen pikaluistelurata on 400 metriä pitkä.', tracks]
];
let factIndex = Math.floor(Math.random() * facts.length);
function fact() {
  const [line, url] = facts[factIndex];
  $('fact').textContent = line;
  $('source').href = url;
  $('source').textContent = url === tracks ? 'Suomen Luisteluliitto' : 'Kansainvälinen luisteluliitto (ISU)';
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
  $('mute').setAttribute('aria-label', Sound.muted ? 'Äänet pois, laita päälle' : 'Mykistä äänet');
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
let result = null;

const say = (t, ms = 700) => { msg = t; msgUntil = performance.now() + ms; };
function setStatus(t) { if (t !== statusText) { statusText = t; $('status').textContent = t; } }

const INSTR = {
  500: 'Lähtölaukaus tulee satunnaisella viiveellä, joten älä ennakoi. Naputa sitten vasenta ja oikeaa vuorotellen. Kaarteissa tasainen rytmi kantaa. Liian kova tahti vie voimat ennen maalia. Näppäimistöllä toimivat nuolinäppäimet.',
  1500: 'Vuorottele potkuja palkin tahdissa ja paina, kun palkki osuu vaaleaan alueeseen. Tiheämpi rytmi kuluttaa voimia. Säästä viimeiseen kierrokseen.'
};

function select(n) {
  goal = n;
  startF = ((FIN_F - goal / LAP) % 1 + 1) % 1;
  $('short').setAttribute('aria-pressed', n === 500);
  $('long').setAttribute('aria-pressed', n === 1500);
  best = null;
  try { const b = JSON.parse(store.get('terakiri-v2-' + n)); if (b && Number.isFinite(b.time) && Array.isArray(b.samples)) best = b; } catch {}
  reset();
  renderBoard();
}

function reset() {
  cancelAnimationFrame(frame);
  document.body.classList.remove('racing');
  $('pregame').append($('factcard')); $('factcard').hidden = false;
  phase = 'idle'; meters = speed = clock = lastKick = avgGap = topSpeed = strokes = yaw = 0;
  energy = 100; lastSide = ''; reaction = null; bell = false; cam = 0; falseStarts = 0;
  samples = [0]; trails = []; splits = []; msg = '';
  splitMarks = [100];
  for (let d = goal - Math.floor(goal / LAP) * LAP; d <= goal + .01; d += LAP) if (d > 100) splitMarks.push(Math.min(goal, d));
  $('result').hidden = true;
  $('short').disabled = $('long').disabled = false;
  $('start').hidden = false; $('stop').hidden = true;
  $('rhythm').hidden = goal === 500;
  $('instructions').textContent = INSTR[goal];
  setStatus('Valitse matka ja siirry lähtöviivalle.');
  $('record').textContent = best ? format(best.time) : '·';
  render(performance.now());
}

function start() {
  reset();
  Sound.init();
  document.body.classList.add('racing');
  window.scrollTo(0, 0);
  $('factcard').hidden = true;
  $('start').hidden = true; $('stop').hidden = false;
  $('short').disabled = $('long').disabled = true;
  toMarks(performance.now());
  frame = requestAnimationFrame(tick);
}

function toMarks(now) {
  phase = 'marks'; phaseEnd = now + 1300;
  lastSide = ''; lastKick = 0; reaction = null;
  setStatus('Paikoillenne');
  Sound.tone(520, .09, .04);
}

function falseStart(now) {
  falseStarts++;
  Sound.tone(170, .45, .07, 'square');
  buzz([60, 40, 60]);
  if (falseStarts >= 2) { finish(null, true); return; }
  phase = 'false'; phaseEnd = now + 1900;
  setStatus('Väärä lähtö! Toisesta väärästä lähdöstä seuraa hylkäys.');
}

function kick(side) {
  const now = performance.now();
  if (phase === 'marks' || phase === 'set') { falseStart(now); return; }
  if (phase !== 'race') return;
  if (side === lastSide) { say('Vuorottele jalkoja'); return; }
  if (reaction === null) {
    reaction = (now - go) / 1000;
    if (reaction < .1) { falseStart(now); return; }   // alle 0,10 s on ennakointia
  }
  const gap = lastKick ? (now - lastKick) / 1000 : null;
  const curve = inCurve(fracAt(meters));

  if (goal === 500) {
    const hasty = gap !== null && gap < .13;
    energy = Math.max(0, energy - (hasty ? 1.15 : .33));
    let gain = 2.1 * (.45 + .55 * energy / 100);
    if (curve && gap !== null && avgGap) {
      const steady = Math.max(0, 1 - Math.abs(gap - avgGap) / avgGap * 1.6);
      gain *= .6 + .4 * steady;
      if (steady < .45) say('Tasaisempi rytmi kaarteessa');
    }
    if (hasty && energy < 40) say('Liian kova tahti vie voimat');
    speed = Math.min(20, speed + gain);
  } else {
    const early = gap !== null && gap < .48;
    const quality = gap === null ? 1 : Math.max(.2, 1 - Math.abs(gap - .59));
    energy = clamp(energy + (early ? -1.9 : gap > .65 ? .7 : -.16), 0, 100);
    speed = Math.min(energy < 10 ? 12 : 23, speed + (early ? 2.1 : 2.8 * quality));
    say(early ? 'Kiri kuluttaa voimia' : gap > .85 ? 'Lyhennä liukua' : 'Hyvä potku', 600);
  }
  if (gap !== null && gap < .9) avgGap = avgGap ? avgGap * .7 + gap * .3 : gap;
  lastSide = side; lastKick = now; strokes++;
  trails.push({ side, t: now }); if (trails.length > 10) trails.shift();
  Sound.tone(side === 'left' ? 240 : 285, .07, .035);
  buzz(8);
}

function tick(now) {
  if (phase === 'marks' && now >= phaseEnd) {
    phase = 'set'; phaseEnd = now + 1100 + Math.random() * 1300;
    setStatus('Valmiit');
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
    const drag = goal === 500 ? .72 : .22;
    const before = meters;
    meters += speed * (1 - Math.exp(-drag * dt)) / drag;
    if (inCurve(fracAt(meters))) yaw += (meters - before) / R_CURVE;
    speed *= Math.exp(-drag * dt);
    topSpeed = Math.max(topSpeed, speed);
    while (samples.length <= Math.floor(clock * 5)) samples.push(Math.min(goal, meters));
    while (splits.length < splitMarks.length && meters >= splitMarks[splits.length]) {
      const mark = splitMarks[splits.length];
      splits.push(clock - (meters - mark) / Math.max(speed, 1));
      if (mark < goal) { Sound.tone(880, .06, .03); say((mark === 100 ? '100 m ' : 'Väliaika ') + format(splits.at(-1)), 1400); }
    }
    if (goal === 1500 && !bell && meters >= goal - LAP) { bell = true; Sound.tone(1050, .3, .05); say('Viimeinen kierros!', 1800); }
    cam += ((inCurve(fracAt(meters)) ? 1 : 0) - cam) * Math.min(1, dt * 2.5);
    if (meters >= goal) {
      const t = clock - (meters - goal) / Math.max(speed, 1);
      meters = goal; finish(t, false); render(now); return;
    }
    if (now < msgUntil) setStatus(msg);
    else if (now - gunFlash < 900) setStatus('Matkaan!');
    else setStatus(cam > .5 && goal === 500 ? 'Kaarre: pidä rytmi tasaisena' : meters >= goal - LAP ? 'Viimeinen kierros' : 'Kierroksia jäljellä ' + Math.ceil((goal - meters) / LAP));
  }
  render(now);
  if (phase !== 'done' && phase !== 'idle') frame = requestAnimationFrame(tick);
}

function finish(t, dq) {
  phase = 'done';
  cancelAnimationFrame(frame);
  document.body.classList.remove('racing');
  $('result').append($('factcard')); $('factcard').hidden = false;
  $('start').hidden = false; $('start').textContent = 'Luistele uudelleen';
  $('stop').hidden = true;
  $('short').disabled = $('long').disabled = false;
  $('shareinfo').textContent = ''; $('submitinfo').textContent = '';
  const ul = $('summary'); ul.replaceChildren();
  const item = (label, value) => { const li = document.createElement('li'); const s = document.createElement('small'); s.textContent = label; li.append(s, value); ul.append(li); };

  if (dq) {
    result = null;
    $('finish').textContent = 'Hylätty: kaksi väärää lähtöä';
    item('Vinkki', 'Odota laukausta');
    $('submit').hidden = true; $('share').hidden = $('card').hidden = true;
    setStatus('Hylätty');
  } else {
    clock = t;
    const improved = !best || t < best.time;
    const prevBest = best?.time;
    if (improved) { best = { time: t, samples }; store.set('terakiri-v2-' + goal, JSON.stringify(best)); }
    Board.addLocal(goal, Math.round(t * 1000));
    const laps = [];   // täydet kierrokset maaliviivalta maaliviivalle
    for (let i = 2; i < splits.length; i++) if (Math.abs(splitMarks[i] - splitMarks[i - 1] - LAP) < 1) laps.push(splits[i] - splits[i - 1]);
    result = { goal, time: t, improved, reaction, laps };
    $('finish').textContent = (improved ? 'Oma ennätys! ' : 'Maalissa ') + format(t);
    item('Reaktioaika', format(reaction ?? 0));
    if (goal === 500) item('100 m väliaika', format(splits[0]));
    if (laps.length) item(goal === 500 ? 'Kierrosaika' : 'Paras kierros', format(Math.min(...laps)));
    if (goal === 1500 && laps.length) item('Viimeinen kierros', format(laps.at(-1)));
    item('Huippunopeus', Math.round(topSpeed * 3.6) + ' km/h');
    item('Potkuja', String(strokes));
    if (prevBest && !improved) item('Ennätys', format(prevBest));
    $('submit').hidden = !Board.online; $('share').hidden = $('card').hidden = false;
    $('submit').querySelector('button').disabled = false;
    $('name').value = store.get('terakiri-name') || '';
    setStatus('Maalissa · ' + goal + ' m');
    Sound.finish(); buzz([20, 60, 20]);
  }
  $('record').textContent = best ? format(best.time) : '·';
  $('result').hidden = false;
  $('result').scrollIntoView({ block: 'center', behavior: 'smooth' });
  factIndex = (factIndex + 1) % facts.length; fact();
  renderBoard(result && Math.round(result.time * 1000));
}

/* ---------- Luistelijanäkymä: yöllinen ulkorata 3D-perspektiivissä ---------- */
const sc = $('athlete').getContext('2d');
const F = 330, CAMH = 1.5, SKZ = 3.2, R_CURVE = 22;   // polttoväli, kameran korkeus (m), luistelijan etäisyys, kaarresäde
const PAN_W = Math.round(2 * Math.PI * F);           // 360° taustapanoraama
const ZS = Array.from({ length: 50 }, (_, i) => 2.4 * Math.pow(1.125, i));
const rnd = (seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647)(11);
const PANO = {
  trees: Array.from({ length: 230 }, (_, i) => ({ x: i * (PAN_W / 230) + rnd() * 7, h: 14 + rnd() * 34 + (rnd() < .1 ? 14 : 0), w: 6 + rnd() * 6, birch: rnd() < .28 })),
  stars: Array.from({ length: 60 }, () => ({ x: rnd() * PAN_W, y: rnd() * (HZ - 50), a: .2 + rnd() * .5 })),
  blocks: [{ x: 1180, w: 70, h: 58 }, { x: 1268, w: 46, h: 44 }, { x: 1720, w: 80, h: 50 }],
  windows: Array.from({ length: 90 }, () => rnd())
};
const POLE_GAP = 46, CONE_GAP = 4, MARK_GAP = 2.3;
const TRAINEES = [
  { x: 4.3, base: 24, v: 9.4, ph: 0, suit: '#14161c' },
  { x: 3.6, base: 58, v: 10.6, ph: 1.4, suit: '#151b26' },
  { x: 4.8, base: 104, v: 8.7, ph: .5, suit: '#d9df4e' },     // heijastinliivi
  { x: 3.9, base: 165, v: 10.1, ph: 2.2, suit: '#1a2030' },
  { x: 4.4, base: 250, v: 9.8, ph: 1.1, suit: '#121418' }
];
let yaw = 0, lastFrame = 0;
const OFF = new Float32Array(781);
const flakes = Array.from({ length: 46 }, () => ({ x: rnd() * W, y: HZ + rnd() * (H - HZ) - 60, d: .4 + rnd() * .8 }));

// Radan kaarevuus edessä: luistelija näkee kaarteen ennen kuin on siinä.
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
const zOf = s => s - meters + SKZ;     // ratapaikka → etäisyys kamerasta

function panorama(draw) {             // taustaelementti toistuu 360° panoraamassa
  const off = ((-yaw * F) % PAN_W + PAN_W) % PAN_W;
  return x => { const sx = ((x + off) % PAN_W + PAN_W) % PAN_W; if (sx < W + 80) draw(sx); if (sx - PAN_W > -80) draw(sx - PAN_W); };
}

function drawBackdrop() {
  const sky = sc.createLinearGradient(0, 0, 0, HZ);
  sky.addColorStop(0, '#010307'); sky.addColorStop(.7, '#07111b'); sky.addColorStop(1, '#122230');
  sc.fillStyle = sky; sc.fillRect(0, 0, W, HZ + 1);
  for (const s of PANO.stars) panorama(x => { sc.fillStyle = `rgba(220,232,255,${s.a})`; sc.fillRect(x, s.y, 1.4, 1.4); })(s.x);
  // Kaupungin kajo ja kerrostalot
  panorama(x => {
    const g = sc.createRadialGradient(x, HZ, 0, x, HZ, 260);
    g.addColorStop(0, 'rgba(255,150,80,.22)'); g.addColorStop(1, 'rgba(255,150,80,0)');
    sc.fillStyle = g; sc.fillRect(x - 260, HZ - 120, 520, 120);
  })(1350);
  PANO.blocks.forEach((b, bi) => panorama(x => {
    sc.fillStyle = '#0a1017'; sc.fillRect(x, HZ - 8 - b.h, b.w, b.h);
    for (let r = 0; r < 6; r++) for (let c = 0; c < 5; c++) {
      if (PANO.windows[(bi * 30 + r * 5 + c) % 90] < .55) continue;
      sc.fillStyle = 'rgba(255,214,150,.75)'; sc.fillRect(x + 6 + c * (b.w - 12) / 5, HZ - b.h + r * (b.h - 14) / 6, 4, 4);
    }
  })(b.x));
  panorama(x => {                      // näkötorni mäen päällä
    sc.fillStyle = '#0a1017'; sc.fillRect(x - 3, HZ - 92, 6, 84); sc.fillRect(x - 9, HZ - 100, 18, 10);
    sc.fillStyle = '#ff3b2f'; sc.beginPath(); sc.arc(x, HZ - 104, 2, 0, 7); sc.fill();
  })(1530);
  // Puuraja
  for (const t of PANO.trees) panorama(x => {
    if (t.birch) { sc.fillStyle = 'rgba(150,160,168,.55)'; sc.fillRect(x, HZ - 8 - t.h, 1.6, t.h); return; }
    sc.fillStyle = '#050c0b';
    sc.beginPath(); sc.moveTo(x - t.w, HZ - 5); sc.lineTo(x, HZ - 6 - t.h); sc.lineTo(x + t.w, HZ - 5); sc.fill();
  })(t.x);
  // Katsomo ja huoltorakennus
  panorama(x => {
    sc.fillStyle = '#1c1714'; sc.fillRect(x, HZ - 30, 200, 26);
    sc.fillStyle = '#d4c0a6'; sc.beginPath(); sc.moveTo(x - 6, HZ - 30); sc.lineTo(x + 206, HZ - 30); sc.lineTo(x + 186, HZ - 46); sc.lineTo(x + 8, HZ - 48); sc.fill();
    sc.fillStyle = 'rgba(255,220,170,.8)'; for (let i = 0; i < 6; i++) sc.fillRect(x + 20 + i * 30, HZ - 22, 10, 6);
    sc.fillStyle = '#c8552e'; sc.fillRect(x + 150, HZ - 20, 9, 9);
  })(60);
}

function drawGround() {
  const ice = sc.createLinearGradient(0, HZ, 0, H);
  ice.addColorStop(0, '#6f7f8b'); ice.addColorStop(.25, '#b8c6cf'); ice.addColorStop(1, '#eef3f6');
  sc.fillStyle = ice; sc.fillRect(0, HZ, W, H - HZ);
  band(9.4, 0, 400, 0, '#0d1a23');                         // ulkopuolinen maa
  band(-5, 0, -400, 0, '#c6d2da');           // sisäkenttä, lumi
  band(-5, 0, -5.6, .3, '#dfe7ec');                       // lumivalli
  band(9, 0, 9, 1, '#1d2b36');                              // laidat
  band(9, 1, 9.35, 1, '#2c3d4a');
  // Oranssit mainoslaidat, kiinteät radan suhteen
  const s0 = meters - SKZ;
  for (let s = Math.ceil(s0 / 7) * 7; s < s0 + 140; s += 7) {
    const z = zOf(s); if (z < 2.4) continue;
    const a = proj(9, z, .15), b = proj(9, z + 3.2, .15), c = proj(9, z + 3.2, .85), d = proj(9, z, .85);
    sc.fillStyle = (s / 7) % 3 === 0 ? '#e0e6ea' : '#d3562c';
    sc.beginPath(); sc.moveTo(...a); sc.lineTo(...b); sc.lineTo(...c); sc.lineTo(...d); sc.fill();
  }
  // Luistinjäljet jäässä
  for (let s = Math.ceil(s0 / MARK_GAP) * MARK_GAP; s < s0 + 70; s += MARK_GAP) {
    const z = zOf(s); if (z < 2.6) continue;
    const lx = ((Math.sin(s * 12.9898) * 43758.5453) % 1) * 7 - 1.5;
    const [x1, y1] = proj(lx, z), [x2, y2] = proj(lx + .25, z + 1.1);
    sc.strokeStyle = `rgba(105,125,140,${clamp(.55 - z / 90, .05, .45)})`; sc.lineWidth = clamp(9 / z, .6, 2.5);
    sc.beginPath(); sc.moveTo(x1, y1); sc.lineTo(x2, y2); sc.stroke();
  }
  // Ratamerkinnät
  wline(-2, 'rgba(36,70,150,.95)', 3);
  wline(2, 'rgba(36,70,150,.85)', 3, [10, 9]);
  wline(6.2, 'rgba(36,70,150,.75)', 3);
}

function lampPoles() {
  const s0 = meters - SKZ, list = [];
  for (let s = Math.ceil(s0 / POLE_GAP) * POLE_GAP; s < s0 + 420; s += POLE_GAP) {
    const z = zOf(s); if (z < 1.2) continue;
    list.push({ z, x: Math.round(s / POLE_GAP) % 2 ? 12.5 : -10 });
  }
  return list.sort((a, b) => b.z - a.z);
}
function drawPoles(poles) {
  // Heijastukset märässä jäässä
  for (const p of poles) {
    const [bx, by] = proj(p.x, p.z), [, my] = proj(p.x, p.z, -15), w = clamp(F * 1.6 / p.z, 3, 60);
    const g = sc.createLinearGradient(0, by, 0, Math.min(H, my));
    g.addColorStop(0, 'rgba(255,250,235,.55)'); g.addColorStop(1, 'rgba(255,250,235,0)');
    sc.fillStyle = g; sc.beginPath(); sc.ellipse(bx, (by + Math.min(H, my)) / 2, w / 2, Math.max(2, (Math.min(H, my) - by) / 2), 0, 0, 7); sc.fill();
  }
  for (const p of poles) {
    const [bx, by] = proj(p.x, p.z), [tx, ty] = proj(p.x, p.z, 15);
    // Valokeila
    const [lx1, ly1] = proj(p.x - 6, p.z), [lx2] = proj(p.x + 6, p.z);
    const cone = sc.createLinearGradient(0, ty, 0, ly1);
    cone.addColorStop(0, 'rgba(255,246,222,.13)'); cone.addColorStop(1, 'rgba(255,246,222,0)');
    sc.fillStyle = cone; sc.beginPath(); sc.moveTo(tx - 2, ty); sc.lineTo(tx + 2, ty); sc.lineTo(lx2, ly1); sc.lineTo(lx1, ly1); sc.fill();
    sc.strokeStyle = '#26303a'; sc.lineWidth = clamp(F * .28 / p.z, .8, 9);
    sc.beginPath(); sc.moveTo(bx, by); sc.lineTo(tx, ty); sc.stroke();
    const r = clamp(F * 9 / p.z, 10, 150), glow = sc.createRadialGradient(tx, ty, 0, tx, ty, r);
    glow.addColorStop(0, 'rgba(255,253,244,.95)'); glow.addColorStop(.08, 'rgba(255,248,228,.5)'); glow.addColorStop(1, 'rgba(255,240,210,0)');
    sc.fillStyle = glow; sc.fillRect(tx - r, ty - r, 2 * r, 2 * r);
    sc.fillStyle = '#fffef8'; sc.beginPath(); sc.arc(tx, ty, clamp(F * .45 / p.z, 1.5, 9), 0, 7); sc.fill();
  }
}

function drawCones() {
  const s0 = meters - SKZ;
  for (let s = Math.ceil((s0 + 60) / CONE_GAP) * CONE_GAP; s > s0; s -= CONE_GAP) {
    const z = zOf(s); if (z < 2.4 || !inCurve(fracAt(s))) continue;
    const [x, y] = proj(-2, z), k = F / z, hw = .16 * k, hh = .42 * k;
    sc.fillStyle = 'rgba(10,20,30,.18)'; sc.beginPath(); sc.ellipse(x + hw * .6, y, hw * 1.4, hw * .35, 0, 0, 7); sc.fill();
    sc.fillStyle = '#ea5a26'; sc.beginPath(); sc.moveTo(x - hw, y); sc.lineTo(x - hw * .2, y - hh); sc.lineTo(x + hw * .2, y - hh); sc.lineTo(x + hw, y); sc.fill();
    sc.fillStyle = '#f5f5f5'; sc.fillRect(x - hw * .55, y - hh * .62, hw * 1.1, hh * .16);
  }
}

function drawTrainees(now) {
  const t = phase === 'race' || phase === 'done' ? clock : 0;
  const list = TRAINEES.map(p => ({ ...p, z: zOf(p.base + p.v * t) })).filter(p => p.z > 3.4 && p.z < 220).sort((a, b) => b.z - a.z);
  for (const p of list) {
    const [fx, fy] = proj(p.x, p.z), k = F / p.z, swing = Math.sin(now / 1000 * 2 * Math.PI * .85 + p.ph);
    const lw = Math.max(1, .15 * k), hip = [fx, fy - .72 * k];
    sc.fillStyle = 'rgba(10,20,30,.22)'; sc.beginPath(); sc.ellipse(fx, fy, .5 * k, .08 * k, 0, 0, 7); sc.fill();
    limb([hip, [fx + Math.sign(swing) * (.15 + .45 * Math.abs(swing)) * k, fy]], '#0f1116', lw);
    limb([hip, [fx - Math.sign(swing) * .1 * k, fy]], '#0f1116', lw);
    sc.fillStyle = p.suit; sc.beginPath(); sc.ellipse(fx, fy - .92 * k, .28 * k, .24 * k, 0, 0, 7); sc.fill();
    sc.fillStyle = '#0c0d11'; sc.beginPath(); sc.arc(fx, fy - 1.16 * k, .12 * k, 0, 7); sc.fill();
  }
}

function drawSnow(dt) {
  const v = Math.max(speed, phase === 'race' ? 2 : .6);
  sc.fillStyle = 'rgba(255,255,255,.8)';
  for (const f of flakes) {
    f.x += ((f.x - 360) * v * .04 * f.d + Math.sin(f.y * .05) * 6) * dt;
    f.y += ((f.y - HZ + 30) * v * .04 * f.d + 16 * f.d) * dt;
    if (f.x < -10 || f.x > W + 10 || f.y > H + 10) { f.x = 360 + (rnd() - .5) * 500; f.y = 20 + rnd() * (HZ + 20); }
    const s = .6 + f.d * (f.y / H) * 2.4;
    sc.globalAlpha = .35 + .5 * f.d; sc.fillRect(f.x, f.y, s, s);
  }
  sc.globalAlpha = 1;
}

function drawScene(now) {
  const dt = lastFrame ? clamp((now - lastFrame) / 1000, 0, .1) : 0; lastFrame = now;
  buildBend();
  drawBackdrop();
  drawGround();
  const poles = lampPoles();
  drawPoles(poles);
  drawCones();
  drawTrainees(now);
  return { dt, poles };
}

function seg(a, b, color, width) {
  sc.beginPath(); sc.moveTo(a[0], a[1]); sc.lineTo(b[0], b[1]);
  sc.strokeStyle = color; sc.lineWidth = width; sc.lineCap = 'round'; sc.stroke();
}
function limb(pts, color, width) {
  sc.beginPath(); pts.forEach(([x, y], i) => i ? sc.lineTo(x, y) : sc.moveTo(x, y));
  sc.strokeStyle = color; sc.lineWidth = width; sc.lineCap = 'round'; sc.lineJoin = 'round'; sc.stroke();
}
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

function drawSkater(now, poles) {
  const dir = lastSide === 'left' ? -1 : 1;
  const raw = lastKick ? clamp(1 - (now - lastKick) / 380, 0, 1) : 0;
  const ext = 1 - (1 - raw) ** 2;
  const low = phase === 'set' ? 8 : phase === 'marks' ? 3 : 0;
  const sway = -dir * ext * 16, sup = -dir;
  const SUIT = '#112a4f', DARK = '#0a1a33', STRIPE = '#e8eef5', ACC = '#f0502a';

  // Varjot lähimmistä valotolpista
  for (const p of poles) {
    const dz = SKZ - p.z, dx = 0 - p.x, d = Math.hypot(dx, dz); if (d > 40) continue;
    const L = clamp(26 / Math.max(4, d) * 1.6, .6, 2.6), a = clamp(.2 - d / 200, .03, .18);
    const [ex, ey] = proj(dx / d * L, SKZ + dz / d * L);
    sc.save(); sc.translate(360, 268); sc.rotate(Math.atan2(ey - 268, ex - 360));
    const len = Math.hypot(ex - 360, ey - 268);
    sc.fillStyle = `rgba(15,30,45,${a})`; sc.beginPath(); sc.ellipse(len / 2, 0, len / 2 + 14, 9, 0, 0, 7); sc.fill();
    sc.restore();
  }
  // Potkujen jäljet
  for (const m of trails) {
    const age = (now - m.t) / 650; if (age < 0 || age > 1) continue;
    const d = m.side === 'left' ? -1 : 1, x = 360 + d * (40 + 90 * (1 - age * .3));
    sc.globalAlpha = .85 * (1 - age);
    seg([x - d * 30, 266 + age * 18], [x + d * 26, 258 + age * 18], '#ffffff', 3);
    sc.globalAlpha = 1;
  }

  sc.save();
  sc.translate(360, 268);
  sc.rotate(-cam * .2);
  sc.fillStyle = 'rgba(10,25,35,.28)';
  sc.beginPath(); sc.ellipse(sway * .5, 2, 62 + ext * 30, 7, 0, 0, 7); sc.fill();

  const hipY = -94 + low;
  const legs = [
    { s: sup, hip: [sway + sup * 13, hipY], knee: [sway * .6 + sup * 20, -55 + low * .5], foot: [sup * 12 + sway * .4, -14], tilt: 0 },
    { s: dir, hip: [sway + dir * 13, hipY], knee: [dir * (22 + 34 * ext) + sway * .5, -57 + 8 * ext], foot: [dir * (16 + 108 * ext), -14 + 6 * ext], tilt: dir * .5 * ext }
  ];
  for (const L of legs) {
    limb([L.hip, L.knee], SUIT, 27);
    limb([L.knee, L.foot], DARK, 20);
    limb([[L.hip[0] + L.s * 9, L.hip[1] + 4], [L.knee[0] + L.s * 9, L.knee[1]]], STRIPE, 4);
    limb([[L.hip[0] - L.s * 7, L.hip[1] + 6], [L.knee[0] - L.s * 6, L.knee[1] - 2]], 'rgba(255,255,255,.08)', 6);
    sc.save(); sc.translate(L.foot[0], L.foot[1]); sc.rotate(L.tilt);
    sc.fillStyle = '#07080c'; sc.beginPath(); sc.roundRect(-9, -4, 18, 16, 4); sc.fill();
    seg([0, 12], [0, 16], '#d7e0e6', 3);
    sc.fillStyle = 'rgba(255,255,255,.2)'; sc.fillRect(-7, -2, 3, 10);
    sc.restore();
  }

  const tilt = dir * ext * .1, bx = sway * 1.05;
  sc.save(); sc.translate(bx, -124 + low); sc.rotate(tilt);
  const torso = sc.createLinearGradient(-36, 0, 36, 0);
  torso.addColorStop(0, DARK); torso.addColorStop(.45, '#1c4277'); torso.addColorStop(1, DARK);
  sc.fillStyle = torso; sc.beginPath(); sc.ellipse(0, 0, 35, 30, 0, 0, 7); sc.fill();
  sc.fillStyle = ACC; sc.beginPath(); sc.ellipse(0, -17, 30, 11, 0, Math.PI, 0); sc.fill();
  sc.strokeStyle = STRIPE; sc.lineWidth = 4;
  sc.beginPath(); sc.moveTo(-24, -12); sc.quadraticCurveTo(0, -4, 24, -12); sc.stroke();
  sc.strokeStyle = 'rgba(255,255,255,.14)'; sc.lineWidth = 3;
  sc.beginPath(); sc.moveTo(0, -6); sc.quadraticCurveTo(-2, 8, 0, 28); sc.stroke();
  sc.restore();

  const sh = s => [bx + s * 30, -144 + low];
  const swingArms = goal === 500 || bell || phase === 'set';
  const arms = swingArms ? [
    { s: dir, el: [bx + dir * (40 + 6 * ext), -150 - 8 * ext + low], hd: [bx + dir * (16 - 6 * ext), -160 - 10 * ext + low] },
    { s: -dir, el: [bx - dir * (58 + 10 * ext), -132 + low], hd: [bx - dir * (64 + 14 * ext), -114 + low] }
  ] : [
    { s: -1, el: [bx - 40, -124 + low], hd: [bx - 4, -112 + low] },
    { s: 1, el: [bx + 40, -124 + low], hd: [bx + 4, -110 + low] }
  ];
  for (const a of arms) {
    limb([sh(a.s), a.el, a.hd], SUIT, 13);
    if (a.s === -1) seg(lerp(sh(-1), a.el, .35), lerp(sh(-1), a.el, .6), '#ffffff', 13);   // sisäradan valkoinen käsinauha
    sc.fillStyle = '#07080c'; sc.beginPath(); sc.arc(a.hd[0], a.hd[1], 6.5, 0, 7); sc.fill();
  }

  // Kypärä raidoin, kuten julisteessa
  const hx = bx + dir * ext * 3, hy = -160 + low;
  sc.fillStyle = '#eef2f6'; sc.beginPath(); sc.ellipse(hx, hy, 17, 16, 0, 0, 7); sc.fill();
  sc.save(); sc.beginPath(); sc.ellipse(hx, hy, 17, 16, 0, 0, 7); sc.clip();
  sc.fillStyle = SUIT; sc.fillRect(hx - 5, hy - 18, 10, 36); sc.fillRect(hx - 17, hy + 6, 34, 12);
  sc.fillStyle = 'rgba(0,0,0,.18)'; sc.beginPath(); sc.ellipse(hx + 7, hy + 4, 14, 16, 0, 0, 7); sc.fill();
  sc.restore();
  sc.fillStyle = 'rgba(255,255,255,.45)'; sc.beginPath(); sc.ellipse(hx - 7, hy - 8, 5, 3, -.5, 0, 7); sc.fill();
  sc.restore();

  for (const side of ['left', 'right']) $(side).classList.toggle('stroke', phase === 'race' && side === lastSide && raw > .35);
}

function drawHud(now) {
  sc.textAlign = 'center'; sc.textBaseline = 'middle';
  if (phase === 'marks' || phase === 'set' || phase === 'false') {
    sc.fillStyle = 'rgba(3,8,13,.45)'; sc.fillRect(0, 0, W, H);
    sc.fillStyle = phase === 'false' ? '#ff8a6a' : '#ffffff';
    sc.font = 'italic 900 54px Barlow, Arial, sans-serif';
    sc.fillText(phase === 'marks' ? 'PAIKOILLENNE' : phase === 'set' ? 'VALMIIT' : 'VÄÄRÄ LÄHTÖ', 360, 120);
  }
  const f = gunFlash ? 1 - (now - gunFlash) / 260 : 0;
  if (f > 0 && phase === 'race') { sc.fillStyle = `rgba(255,255,255,${.6 * f})`; sc.fillRect(0, 0, W, H); }
  if (phase === 'race' && cam > .5) {
    sc.globalAlpha = Math.min(1, (cam - .5) * 3);
    sc.fillStyle = '#e8602c'; sc.beginPath(); sc.roundRect(16, 14, 108, 30, 8); sc.fill();
    sc.fillStyle = '#fff'; sc.font = '800 17px Barlow, Arial, sans-serif'; sc.fillText('KAARRE', 70, 30);
    sc.globalAlpha = 1;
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
  rk.fillStyle = '#8fa6b2'; rk.font = '600 16px Barlow, Arial, sans-serif'; rk.fillText('JYVÄSKYLÄ  ·  333⅓ M', 420, 178);
  // Lähtö- ja maaliviiva
  const across = (f, draw) => { const a = pointAt(f, 59), b = pointAt(f, 135); draw(a, b); };
  across(startF, (a, b) => { rk.strokeStyle = 'rgba(255,255,255,.7)'; rk.lineWidth = 3; rk.beginPath(); rk.moveTo(...a); rk.lineTo(...b); rk.stroke(); });
  across(FIN_F, (a, b) => {
    rk.lineWidth = 7; rk.strokeStyle = '#fff'; rk.beginPath(); rk.moveTo(...a); rk.lineTo(...b); rk.stroke();
    rk.setLineDash([6, 6]); rk.strokeStyle = '#111'; rk.beginPath(); rk.moveTo(...a); rk.lineTo(...b); rk.stroke(); rk.setLineDash([]);
  });
  rk.fillStyle = '#e9eef2'; rk.font = '700 13px Barlow, Arial, sans-serif';
  const [mx, my] = pointAt(FIN_F, 150); rk.fillText('MAALI', mx, my - 4);
  // Ennätyshaamu ulkoradalla
  if (best && (phase === 'race' || phase === 'done')) {
    const g = ghostAt(clock), [gx, gy] = pointAt(fracAt(g), 116);
    rk.fillStyle = 'rgba(79,166,211,.9)'; rk.strokeStyle = '#fff'; rk.lineWidth = 2;
    rk.beginPath(); rk.arc(gx, gy, 7, 0, 7); rk.fill(); rk.stroke();
    rk.fillStyle = '#4fa6d3'; rk.font = '800 12px Barlow, Arial, sans-serif'; rk.textAlign = 'center';
    rk.fillText('ENNÄTYS', gx, gy + (gy < 150 ? -12 : 22));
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
  const { dt, poles } = drawScene(now);
  drawSkater(now, poles);
  drawSnow(dt);
  drawHud(now);
  drawRink();
  $('distance').textContent = Math.floor(meters) + ' m';
  $('time').textContent = format(clock);
  const e = $('energy'); e.style.width = energy + '%'; e.classList.toggle('low', energy < 30);
  $('beat').style.width = (phase === 'race' && lastKick ? Math.min(100, (now - lastKick) / 5.9) : 0) + '%';
}

/* ---------- Tulostaulu ---------- */
let boardReq = 0;
function boardRow(name, ms, me) {
  const li = document.createElement('li'), n = document.createElement('span'), t = document.createElement('b');
  n.textContent = name; t.textContent = format(ms / 1000); li.append(n, t);
  if (me) li.classList.add('me');
  return li;
}
function renderLocal(note, highlight) {
  const list = Board.local(goal).slice(0, 5);
  $('boardtitle').textContent = 'Omat parhaat · ' + (goal === 500 ? '500 m' : '1 500 m');
  $('boardnote').textContent = note || (list.length ? 'Ajat tallentuvat vain tälle laitteelle.' : 'Ei vielä aikoja. Luistele ensimmäinen!');
  $('boardlist').replaceChildren(...list.map(r => boardRow(new Date(r.at).toLocaleDateString('fi-FI'), r.ms, r.ms === highlight)));
}
async function renderBoard(highlight) {
  if (!Board.online) { renderLocal('', highlight); return; }
  const req = ++boardReq, me = store.get('terakiri-name');
  $('boardtitle').textContent = 'Kärkilista · ' + (goal === 500 ? '500 m' : '1 500 m');
  $('boardnote').textContent = 'Ladataan…';
  try {
    const rows = await Board.top(goal);
    if (req !== boardReq) return;
    $('boardnote').textContent = rows.length ? 'Jokaisen pelaajan paras aika.' : 'Lista on vielä tyhjä. Ole ensimmäinen!';
    $('boardlist').replaceChildren(...rows.map(r => boardRow(r.name, r.time_ms, r.name === me && r.time_ms === highlight)));
  } catch {
    if (req === boardReq) renderLocal('Seuran lista ei nyt vastaa. Alla omat aikasi tältä laitteelta.', highlight);
  }
}
$('submit').onsubmit = async e => {
  e.preventDefault();
  if (!result) return;
  const name = $('name').value.trim(), btn = $('submit').querySelector('button');
  if (!Board.validName(name)) { $('submitinfo').textContent = 'Nimimerkissä 2–16 merkkiä: kirjaimia, numeroita, väli, piste tai viiva.'; return; }
  btn.disabled = true; $('submitinfo').textContent = 'Lähetetään…';
  try {
    const ms = Math.round(result.time * 1000);
    await Board.submit(result.goal, ms, name);
    store.set('terakiri-name', name);
    $('submitinfo').textContent = 'Aika on listalla.';
    renderBoard(ms);
  } catch {
    btn.disabled = false; $('submitinfo').textContent = 'Lähetys ei onnistunut. Yritä hetken päästä uudelleen.';
  }
};

/* ---------- Jakaminen ja tuloskortti ---------- */
$('share').onclick = async () => {
  if (!result) return;
  const text = `Luistelin Teräkirissä ${result.goal === 500 ? '500 m' : '1 500 m'} aikaan ${format(result.time)}. Pystytkö parempaan?`;
  const url = new URL(location.href); url.search = ''; url.searchParams.set('matka', result.goal);
  try {
    if (navigator.share) await navigator.share({ text, url: url.href });
    else { await navigator.clipboard.writeText(text + ' ' + url.href); $('shareinfo').textContent = 'Haaste kopioitu leikepöydälle.'; }
  } catch (err) { if (err.name !== 'AbortError') $('shareinfo').textContent = text + ' ' + url.href; }
};

const posterImg = new Image(); posterImg.src = 'assets/poster.webp';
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
  x.fillText((result.goal === 500 ? '500 m sprintti' : '1 500 m rytmikisa') + (result.improved ? ' · Oma ennätys' : ''), 72, 1020);
  x.fillStyle = '#ffffff'; x.font = 'italic 900 190px Barlow, Arial, sans-serif';
  x.fillText(format(result.time), 60, 1190);
  x.fillStyle = '#8fa6b2'; x.font = '600 36px Barlow, Arial, sans-serif';
  x.fillText('Reaktio ' + format(result.reaction ?? 0) + '  ·  Teräkiri', 72, 1265);
  return c;
}
$('card').onclick = () => {
  if (!result) return;
  makeCard().toBlob(async blob => {
    const file = new File([blob], `terakiri-${result.goal}m.png`, { type: 'image/png' });
    try {
      if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], text: 'Teräkiri' }); return; }
    } catch (err) { if (err.name === 'AbortError') return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    $('shareinfo').textContent = 'Tuloskortti ladattu.';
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
  if (document.hidden && ['race', 'marks', 'set', 'false'].includes(phase)) { reset(); setStatus('Kisa keskeytyi. Voit aloittaa uudelleen.'); }
});
$('start').onclick = start;
$('stop').onclick = reset;
$('short').onclick = () => select(500);
$('long').onclick = () => select(1500);

paintMute();
fact();
select(new URLSearchParams(location.search).get('matka') === '1500' ? 1500 : 500);
