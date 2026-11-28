'use strict';
/* Kensun Teräkiri – pelilogiikka ja piirto */

const $ = id => document.getElementById(id);
const LAP = 1000 / 3;              // Viitaniemen kierros 333⅓ m
const W = 720, H = 288, HZ = 112;  // luistelijanäkymän koko ja horisontti
const format = t => t.toFixed(2).replace('.', ',') + ' s';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* ---------- Jäätiedot ---------- */
const club = 'https://kensu.fi/pikaluistelu/', tracks = 'https://www.luisteluliitto.fi/pikaluistelu/radat/';
const rules = 'https://www.isu-skating.com/en/news/speed-skating-rules-explained/', lanes = 'https://www.isu-skating.com/en/speed-skating/news/explained-why-speed-skaters-switch-lanes/';
const facts = [
  ['Joukkuekilpailussa (team pursuit) aika otetaan, kun joukkueen kolmas luistelija ylittää maaliviivan.', rules],
  ['Perinteisillä kilpailumatkoilla jäällä on kaksi luistelijaa kerrallaan. Kaikkien parien ajat ratkaisevat sijoitukset.', rules],
  ['Luistelijat vaihtavat rataa takasuoralla. Näin kumpikin luistelee täyden kierroksen aikana yhden sisäkaarteen ja yhden ulkokaarteen.', lanes],
  ['Kansainvälisellä 400 metrin radalla 1 500 metriä on kolme ja kolme neljäsosaa kierrosta.', lanes],
  ['Kansainvälisissä kisoissa ajanotto tallentaa sekunnin tuhannesosat. Niillä voidaan ratkaista sijoitus, jos sadasosat ovat samat.', rules],
  ['Viitaniemen tekojääradan kierros on 333⅓ metriä.', tracks],
  ['Viitaniemen radalla 1 500 metriin mahtuu neljä täyttä kierrosta ja yksi puolikas.', tracks],
  ['Seinäjoen jääurheilukeskuksen pikaluistelurata on 400 metriä pitkä.', tracks],
  ['Kensun juniorit harjoittelevat ympäri vuoden. Halukkaat voivat osallistua myös seuran omiin kilpailuihin.', club]
];
let factIndex = Math.floor(Math.random() * facts.length);
function fact() {
  const [line, url] = facts[factIndex];
  $('fact').textContent = line;
  $('source').href = url;
  $('source').textContent = url === club ? 'Kensu' : url === tracks ? 'Suomen Luisteluliitto' : 'Kansainvälinen luisteluliitto (ISU)';
}
$('next').onclick = () => { factIndex = (factIndex + 1) % facts.length; fact(); };

/* ---------- Ääni ja värinä ---------- */
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} }
};
const Sound = {
  ctx: null,
  muted: store.get('kensu-muted') === '1',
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
$('mute').onclick = () => { Sound.muted = !Sound.muted; store.set('kensu-muted', Sound.muted ? '1' : '0'); paintMute(); };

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
  try { const b = JSON.parse(store.get('kensu-v2-' + n)); if (b && Number.isFinite(b.time) && Array.isArray(b.samples)) best = b; } catch {}
  reset();
  renderBoard();
}

function reset() {
  cancelAnimationFrame(frame);
  document.body.classList.remove('racing');
  $('pregame').append($('factcard')); $('factcard').hidden = false;
  phase = 'idle'; meters = speed = clock = lastKick = avgGap = topSpeed = strokes = 0;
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
    meters += speed * (1 - Math.exp(-drag * dt)) / drag;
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
    if (improved) { best = { time: t, samples }; store.set('kensu-v2-' + goal, JSON.stringify(best)); }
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
    $('name').value = store.get('kensu-name') || '';
    setStatus('Maalissa · ' + goal + ' m');
    Sound.finish(); buzz([20, 60, 20]);
  }
  $('record').textContent = best ? format(best.time) : '·';
  $('result').hidden = false;
  $('result').scrollIntoView({ block: 'center', behavior: 'smooth' });
  factIndex = (factIndex + 1) % facts.length; fact();
  renderBoard(result && Math.round(result.time * 1000));
}

/* ---------- Luistelijanäkymä ---------- */
const sc = $('athlete').getContext('2d');
const rnd = (seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647)(7);
const TREES = Array.from({ length: 70 }, (_, i) => ({ x: i * 11 - 20 + rnd() * 8, h: 16 + rnd() * 30, w: 7 + rnd() * 6, birch: rnd() < .3 }));
const POLES = [{ x: 70, top: 8 }, { x: 205, top: 30 }, { x: 300, top: 52 }, { x: 560, top: 40 }, { x: 690, top: 14 }];

const VY = HZ - 70;                   // pakopiste horisontin takana, jotta viivat eivät kohtaa näkyvissä
function lane(bx, cpShift) {           // radan viiva pakopisteestä kuvan alareunaan
  const vx = 360 - cam * 120;
  return { vx, cx: (bx + vx) / 2 - cam * cpShift, bx };
}
function lanePt(l, t) {               // t = 0 horisontissa, 1 alareunassa
  const t0 = (HZ - VY) / (H - VY), u0 = t0 + (1 - t0) * t, u = 1 - u0;
  return [u * u * l.vx + 2 * u * u0 * l.cx + u0 * u0 * l.bx, u * u * VY + 2 * u * u0 * ((VY + H) / 2) + u0 * u0 * H];
}
function strokeLane(l, color, width) {
  sc.beginPath(); sc.moveTo(l.vx, VY); sc.quadraticCurveTo(l.cx, (VY + H) / 2, l.bx, H);
  sc.strokeStyle = color; sc.lineWidth = width; sc.stroke();
}

function drawScene(now) {
  const shift = -cam * 70;            // maisema liukuu kaarteessa
  // Taivas
  const sky = sc.createLinearGradient(0, 0, 0, HZ);
  sky.addColorStop(0, '#020509'); sky.addColorStop(1, '#0b1824');
  sc.fillStyle = sky; sc.fillRect(0, 0, W, HZ + 1);

  sc.save(); sc.translate(shift, 0);
  // Puuraja: kuuset ja koivut
  for (const t of TREES) {
    if (t.birch) { sc.fillStyle = '#4a5560'; sc.fillRect(t.x, HZ - 8 - t.h, 2, t.h); continue; }
    sc.fillStyle = '#06100d';
    sc.beginPath(); sc.moveTo(t.x - t.w, HZ - 6); sc.lineTo(t.x, HZ - 6 - t.h); sc.lineTo(t.x + t.w, HZ - 6); sc.fill();
  }
  // Katsomo vasemmalla
  sc.fillStyle = '#2a221f'; sc.fillRect(-80, HZ - 34, 170, 30);
  sc.fillStyle = '#cdb9a2';
  sc.beginPath(); sc.moveTo(-80, HZ - 34); sc.lineTo(90, HZ - 34); sc.lineTo(60, HZ - 50); sc.lineTo(-80, HZ - 52); sc.fill();
  sc.fillStyle = '#c8552e'; sc.fillRect(20, HZ - 28, 8, 8);
  // Valotolpat
  for (const p of POLES) {
    sc.fillStyle = '#29313a'; sc.fillRect(p.x - 1.5, p.top, 3, HZ - p.top);
    const g = sc.createRadialGradient(p.x, p.top, 0, p.x, p.top, 46);
    g.addColorStop(0, 'rgba(255,252,240,.85)'); g.addColorStop(.12, 'rgba(255,248,225,.35)'); g.addColorStop(1, 'rgba(255,240,210,0)');
    sc.fillStyle = g; sc.fillRect(p.x - 46, p.top - 46, 92, 92);
    sc.fillStyle = '#fffdf6'; sc.beginPath(); sc.arc(p.x, p.top, 4, 0, 7); sc.fill();
  }
  sc.restore();

  // Jää
  const ice = sc.createLinearGradient(0, HZ, 0, H);
  ice.addColorStop(0, '#8d9ba6'); ice.addColorStop(.35, '#c9d4db'); ice.addColorStop(1, '#eef3f6');
  sc.fillStyle = ice; sc.fillRect(0, HZ, W, H - HZ);
  // Valojen heijastukset
  for (const p of POLES) {
    const x = p.x + shift, g = sc.createLinearGradient(0, HZ, 0, H);
    g.addColorStop(0, 'rgba(255,255,245,.55)'); g.addColorStop(1, 'rgba(255,255,245,0)');
    sc.fillStyle = g; sc.beginPath();
    sc.moveTo(x - 3, HZ); sc.lineTo(x + 3, HZ); sc.lineTo(x + 22 + (x - 360) * .25, H); sc.lineTo(x - 22 + (x - 360) * .25, H); sc.fill();
  }
  // Pallit ja lumivalli horisontissa
  sc.fillStyle = '#d7dfe4'; sc.fillRect(0, HZ - 6, W, 7);
  sc.fillStyle = '#c8552e';
  for (let x = ((shift % 90) + 90) % 90 - 90; x < W; x += 90) sc.fillRect(x, HZ - 5, 26, 4);

  // Radan viivat
  sc.save(); sc.beginPath(); sc.rect(0, HZ + 1, W, H); sc.clip();
  const inner = lane(170, 70), mid = lane(470, 70), outer = lane(820, 70), edge = lane(-160, 70);
  strokeLane(edge, 'rgba(45,79,158,.55)', 2);
  strokeLane(inner, 'rgba(45,79,158,.9)', 3);
  strokeLane(mid, 'rgba(45,79,158,.7)', 3);
  strokeLane(outer, 'rgba(45,79,158,.5)', 2);
  sc.restore();

  // Jään naarmut kertovat vauhdista
  for (let j = 0; j < 14; j++) {
    const t = ((j / 14 + meters / 26) % 1) ** 2, l = lane(120 + (j * 97) % 520, 70);
    const [x, y] = lanePt(l, t);
    sc.strokeStyle = `rgba(120,140,155,${.15 + .35 * t})`; sc.lineWidth = 1 + 2 * t;
    sc.beginPath(); sc.moveTo(x, y); sc.lineTo(x, y + 2 + 14 * t * Math.min(1, speed / 15)); sc.stroke();
  }
  // Kaarteen oranssit kartiot sisäreunalla
  if (cam > .05) {
    sc.globalAlpha = cam;
    for (let j = 0; j < 7; j++) {
      const t = ((j / 7 + meters / 35) % 1) ** 2, [x, y] = lanePt(inner, t), s = 2 + 12 * t;
      sc.fillStyle = '#e8602c'; sc.beginPath(); sc.moveTo(x - s * .55, y); sc.lineTo(x, y - s * 1.3); sc.lineTo(x + s * .55, y); sc.fill();
      sc.fillStyle = '#f4f4f4'; sc.fillRect(x - s * .3, y - s * .75, s * .6, s * .18);
    }
    sc.globalAlpha = 1;
  }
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

function drawSkater(now) {
  const dir = lastSide === 'left' ? -1 : 1;
  const raw = lastKick ? clamp(1 - (now - lastKick) / 380, 0, 1) : 0;
  const ext = 1 - (1 - raw) ** 2;
  const low = phase === 'set' ? 8 : phase === 'marks' ? 3 : 0;
  const sway = -dir * ext * 16, sup = -dir;
  const SUIT = '#17131f', PANEL = '#6a4fa8';

  // Kufat potkuista jäähän
  for (const m of trails) {
    const age = (now - m.t) / 650; if (age < 0 || age > 1) continue;
    const d = m.side === 'left' ? -1 : 1, x = 360 + d * (40 + 90 * (1 - age * .3));
    sc.globalAlpha = .8 * (1 - age);
    seg([x - d * 30, 266 + age * 18], [x + d * 26, 258 + age * 18], '#ffffff', 3);
    sc.globalAlpha = 1;
  }

  sc.save();
  sc.translate(360, 268);
  sc.rotate(-cam * .2);
  // Varjo
  sc.fillStyle = 'rgba(10,25,35,.22)';
  sc.beginPath(); sc.ellipse(sway * .5, 2, 70 + ext * 30, 7, 0, 0, 7); sc.fill();

  const hipY = -94 + low;
  const legs = [
    { s: sup, hip: [sway + sup * 13, hipY], knee: [sway * .6 + sup * 20, -55 + low * .5], foot: [sup * 12 + sway * .4, -14], tilt: 0 },
    { s: dir, hip: [sway + dir * 13, hipY], knee: [dir * (22 + 34 * ext) + sway * .5, -57 + 8 * ext], foot: [dir * (16 + 108 * ext), -14 + 6 * ext], tilt: dir * .5 * ext }
  ];
  for (const L of legs) {
    limb([L.hip, L.knee], SUIT, 27);
    limb([L.knee, L.foot], SUIT, 20);
    limb([[L.hip[0] + L.s * 9, L.hip[1] + 4], [L.knee[0] + L.s * 9, L.knee[1]]], PANEL, 5);
    // Kenkä ja terä
    sc.save(); sc.translate(L.foot[0], L.foot[1]); sc.rotate(L.tilt);
    sc.fillStyle = '#0b0a10'; sc.beginPath(); sc.roundRect(-9, -4, 18, 16, 4); sc.fill();
    seg([0, 12], [0, 16], '#cfd8de', 3);
    sc.fillStyle = 'rgba(255,255,255,.18)'; sc.fillRect(-7, -2, 3, 10);
    sc.restore();
  }

  // Vartalo takaa, kumarassa
  const tilt = dir * ext * .1, bx = sway * 1.05;
  sc.save(); sc.translate(bx, -124 + low); sc.rotate(tilt);
  const torso = sc.createLinearGradient(-40, 0, 40, 0);
  torso.addColorStop(0, '#0f0c16'); torso.addColorStop(.5, '#2a2340'); torso.addColorStop(1, '#0f0c16');
  sc.fillStyle = torso; sc.beginPath(); sc.ellipse(0, 0, 35, 30, 0, 0, 7); sc.fill();
  sc.fillStyle = '#4c377a'; sc.beginPath(); sc.ellipse(0, -17, 30, 11, 0, Math.PI, 0); sc.fill();
  sc.strokeStyle = 'rgba(255,255,255,.12)'; sc.lineWidth = 3;
  sc.beginPath(); sc.moveTo(0, -24); sc.quadraticCurveTo(-2, 0, 0, 28); sc.stroke();
  sc.restore();

  // Kädet: 500 m:llä heilurit, 1 500 m:llä selän takana loppukiriin asti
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
    if (a.s === -1) seg(lerp(sh(-1), a.el, .35), lerp(sh(-1), a.el, .6), '#f2f2f2', 13);   // sisäradan valkoinen käsinauha
    sc.fillStyle = '#0b0a10'; sc.beginPath(); sc.arc(a.hd[0], a.hd[1], 6.5, 0, 7); sc.fill();
  }

  // Kypärä
  const hx = bx + dir * ext * 3, hy = -160 + low;
  sc.fillStyle = '#0e0d16'; sc.beginPath(); sc.ellipse(hx, hy, 17, 16, 0, 0, 7); sc.fill();
  sc.fillStyle = 'rgba(255,255,255,.22)'; sc.beginPath(); sc.ellipse(hx - 6, hy - 7, 6, 3.5, -.5, 0, 7); sc.fill();
  sc.fillStyle = '#4c377a'; sc.fillRect(hx - 2, hy - 15, 4, 12);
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
    rk.fillStyle = 'rgba(232,96,44,.85)'; rk.strokeStyle = '#fff'; rk.lineWidth = 2;
    rk.beginPath(); rk.arc(gx, gy, 7, 0, 7); rk.fill(); rk.stroke();
    rk.fillStyle = '#e8602c'; rk.font = '800 12px Barlow, Arial, sans-serif'; rk.textAlign = 'center';
    rk.fillText('ENNÄTYS', gx, gy + (gy < 150 ? -12 : 22));
  }
  // Pelaaja sisäradalla ja jälki
  for (let k = 8; k >= 1; k--) {
    if (meters - k * 4 < 0) continue;
    const [x, y] = pointAt(fracAt(meters - k * 4), 78);
    rk.fillStyle = `rgba(140,111,214,${.5 * (1 - k / 9)})`; rk.beginPath(); rk.arc(x, y, 6 - k * .4, 0, 7); rk.fill();
  }
  const [px, py] = pointAt(fracAt(meters), 78);
  rk.fillStyle = '#8c6fd6'; rk.strokeStyle = '#fff'; rk.lineWidth = 2.5;
  rk.beginPath(); rk.arc(px, py, 9, 0, 7); rk.fill(); rk.stroke();
  rk.textAlign = 'start';
}

function render(now) {
  drawScene(now);
  drawSkater(now);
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
  const req = ++boardReq, me = store.get('kensu-name');
  $('boardtitle').textContent = 'Kensun kärki · ' + (goal === 500 ? '500 m' : '1 500 m');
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
    store.set('kensu-name', name);
    $('submitinfo').textContent = 'Aika on listalla.';
    renderBoard(ms);
  } catch {
    btn.disabled = false; $('submitinfo').textContent = 'Lähetys ei onnistunut. Yritä hetken päästä uudelleen.';
  }
};

/* ---------- Jakaminen ja tuloskortti ---------- */
$('share').onclick = async () => {
  if (!result) return;
  const text = `Luistelin Kensun Teräkirissä ${result.goal === 500 ? '500 m' : '1 500 m'} aikaan ${format(result.time)}. Pystytkö parempaan?`;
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
  x.textAlign = 'left'; x.fillStyle = '#ddd9f3';
  x.font = '700 44px Barlow, Arial, sans-serif';
  x.fillText((result.goal === 500 ? '500 m sprintti' : '1 500 m rytmikisa') + (result.improved ? ' · Oma ennätys' : ''), 72, 1020);
  x.fillStyle = '#ffffff'; x.font = 'italic 900 190px Barlow, Arial, sans-serif';
  x.fillText(format(result.time), 60, 1190);
  x.fillStyle = '#8fa6b2'; x.font = '600 36px Barlow, Arial, sans-serif';
  x.fillText('Reaktio ' + format(result.reaction ?? 0) + '  ·  kensu.fi/pikaluistelu', 72, 1265);
  return c;
}
$('card').onclick = () => {
  if (!result) return;
  makeCard().toBlob(async blob => {
    const file = new File([blob], `kensu-terakiri-${result.goal}m.png`, { type: 'image/png' });
    try {
      if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], text: 'Kensun Teräkiri' }); return; }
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
