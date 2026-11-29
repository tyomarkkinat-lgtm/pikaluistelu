'use strict';
/* Kielet: suomi ja englanti.
   Kieli valitaan: ?lang=fi|en  →  tallennettu valinta  →  suomi, jos selaimen kielissä on suomi tai aikavyöhyke on Suomi, muuten englanti.
   tr('avain', { muuttujat }) palauttaa tekstin. Sivun kiinteät tekstit merkitään data-i18n-attribuutilla. */
const I18N = {
  fi: {
    welcomeTitle: 'Tervetuloa pikaluistelun pariin',
    welcomeText: 'Testaa oma nopeutesi ja rytmitajusi Viitaniemen jäällä. Kokeile peliä ja innostu luistelusta.',
    welcomeClubs: 'Sivun alaosasta löydät suomalaiset pikaluisteluseurat, joissa pääset kokeilemaan lajia oikealla jäällä.',
    welcomeLink: 'Katso seurat ↓',
    title: 'Pikaluistelu', brand: 'PIKALUISTELU', subtitle: 'Selainpeli', langBtn: 'EN', langAria: 'In English',
    poster: 'assets/poster.webp', posterAlt: 'Pikaluistelu. Pikaluistelija kaartaa valaistulla ulkoradalla.',
    dist500: '500 m sprintti', dist1500: '1 500 m rytmikisa', distAria: 'Kilpailumatka',
    day: 'Päivä', night: 'Ilta', todAria: 'Valaistus: {v}. Vaihda.', dayLc: 'päivä', nightLc: 'ilta',
    mute: 'Mykistä äänet', unmute: 'Äänet pois, laita päälle',
    ghostLabel: 'Haamuluistelija', ghostOwn: 'Oma ennätys', ghostGame: 'Pelin ME', ghostIsu: 'ISU:n ME (miehet)', ghostWhoAria: 'Kenen ajoa haamu luistelee',
    ghostOff: 'Haamu luistelee ulkoradalla valitsemasi ajon tahtia.',
    ghostNoOwn: 'Omaa ennätystä ei vielä ole tällä matkalla. Luistele ensin yksi kisa.',
    ghostNoGame: 'Pelin ME:tä ei vielä ole tällä matkalla.',
    ghostOn: v => 'Haamu luistelee ulkoradalla ' + { own: 'oman ennätyksesi', game: 'pelin ME:n', isu: 'ISU:n miesten ME:n' }[v.who] + ' tahtia.',
    tagOwn: 'OMA ENNÄTYS', tagGame: 'PELIN ME', tagIsu: 'ISU ME',
    instr500: 'Lähtölaukaus tulee satunnaisella viiveellä, joten älä ennakoi. Luistelija potkaisee vain, kun painat vuorotellen Vasen ja Oikea. Sama painike kahdesti peräkkäin ei vie eteenpäin, ja vauhti hiipuu. Seuraavaksi painettava painike hehkuu. Kaarteissa tasainen rytmi kantaa, ja liian kova tahti vie voimat ennen maalia. Näppäimistöllä toimivat nuolinäppäimet.',
    instr1500: 'Paina vuorotellen Vasen ja Oikea palkin tahdissa, kun palkki on vaalealla alueella ja muuttuu vihreäksi. Harmaa palkki tarkoittaa liian aikaista potkua, oranssi myöhästynyttä. Sama painike kahdesti peräkkäin ei vie eteenpäin. Tiheämpi rytmi kuluttaa voimia. Säästä viimeiseen kierrokseen.',
    raceAria: 'Jäärata', statTime: 'AIKA', statDist: 'MATKA', statBest: 'OMA ENNÄTYS', energy: 'Voimat', spdNow: 'Vauhti km/h', spdTop: 'Huippu km/h', cadence: 'Tahti potkua/s', rCadence: 'Keskitahti', perSecShort: '/s', beat: 'Potkuhetki',
    left: 'Vasen', right: 'Oikea', start: 'Lähde viivalle', again: 'Luistele uudelleen', stop: 'Keskeytä',
    athleteAria: 'Luistelija takaa kuvattuna ulkoradalla. Jokainen vuoropotku näkyy jalan liikkeenä ja jälkenä jäässä.',
    rinkAria: 'Luistelijan sijainti 333⅓ metrin radalla',
    stIdle: 'Valitse matka ja siirry lähtöviivalle.', stMarks: 'Paikoillenne', stSet: 'Valmiit', stGo: 'Matkaan!',
    stFalse: 'Väärä lähtö! Toisesta väärästä lähdöstä seuraa hylkäys.', stCurve: 'Kaarre: pidä rytmi tasaisena',
    stLastLap: 'Viimeinen kierros', stLapsLeft: 'Kierroksia jäljellä {n}', stDone: 'Maalissa · {d} m', stDq: 'Hylätty',
    stPaused: 'Kisa keskeytyi. Voit aloittaa uudelleen.', bell: 'Viimeinen kierros!',
    sideL: 'Vasenta', sideR: 'Oikeaa',
    coachRepeat: 'Painoit {s} {n} kertaa. Vuorottele: vasen, oikea. Paina nyt {next}.',
    coachWrong: 'Sama jalka kahdesti ei potkaise. Paina nyt {next}.', coachOk: 'Hyvä. Jatka vuorotellen.',
    coachStart: 'Lähde liikkeelle: paina Vasenta tai Oikeaa.', coachStall: 'Vauhti hiipuu. Paina {next}, sitten {s}.',
    curveRhythm: 'Tasaisempi rytmi kaarteessa', tooHasty: 'Liian kova tahti vie voimat',
    kiri: 'Kiri kuluttaa voimia', glide: 'Lyhennä liukua', goodKick: 'Hyvä potku',
    split100: '100 m', split: 'Väliaika', vsGame: 'pelin ME', vsIsu: 'ME-tahti',
    hudMarks: 'PAIKOILLENNE', hudSet: 'VALMIIT', hudFalse: 'VÄÄRÄ LÄHTÖ', hudCurve: 'KAARRE', hudRemember: 'Muista: vasen, oikea, vasen, oikea',
    hudOk: '✓  JATKA VUOROTELLEN', hudNowL: '◀  NYT VASEN', hudNowR: 'NYT OIKEA  ▶', hudEither: '◀  VASEN TAI OIKEA  ▶', hudSame: 'Sama jalka kahdesti ei potkaise',
    ghostBeside: 'Haamu rinnalla', ghostAhead: 'Haamu {n} m edellä', ghostBehind: 'Haamu {n} m takana',
    mapFinish: 'MAALI', mapGhost: 'HAAMU', mapCity: 'JYVÄSKYLÄ  ·  333⅓ M',
    dqTitle: 'Hylätty: kaksi väärää lähtöä', tip: 'Vinkki', tipWait: 'Odota laukausta', tipThumbs: 'Peukalot vuorotellen: vasen, oikea',
    newGameWr: 'Uusi pelin maailmanennätys! ', newPb: 'Oma ennätys! ', finished: 'Maalissa ',
    beatIsuM: 'Alitit ISU:n miesten ME:n {t} ({who}).', beatIsuW: 'Alitit ISU:n naisten ME:n {t} ({who}). Miesten ME:hen {d}.',
    toIsu: 'ISU:n ME:hin: miehet {m}, naiset {w}', prevGameWr: 'Edellinen pelin ME oli {t} ({who}). ', sendToClaim: 'Lähetä aikasi, niin ennätys kirjataan nimiisi.',
    toGameWr: 'Pelin ME:hen {d} ({who})',
    rReaction: 'Reaktioaika', r100: '100 m väliaika', rLap: 'Kierrosaika', rBestLap: 'Paras kierros', rLastLap: 'Viimeinen kierros',
    rTop: 'Huippunopeus', rKicks: 'Potkuja', rRepeats: 'Saman jalan painalluksia', rPb: 'Ennätys',
    submitLabel: 'Lisää aikasi kärkilistalle', namePh: 'Nimimerkki', send: 'Lähetä', nameHint: 'Käytä nimimerkkiä, älä koko nimeäsi.',
    nameBad: 'Nimimerkissä 2–16 merkkiä: kirjaimia, numeroita, väli, piste tai viiva.', sending: 'Lähetetään…',
    sentWr: 'Uusi pelin ME on kirjattu nimiisi!', sent: 'Aika on listalla.', sendFail: 'Lähetys ei onnistunut. Yritä hetken päästä uudelleen.',
    share: 'Haasta kaveri', card: 'Tuloskortti', shareText: 'Luistelin Pikaluistelu-pelissä {d} aikaan {t}. Pystytkö parempaan?',
    copied: 'Haaste kopioitu leikepöydälle.', cardSaved: 'Tuloskortti ladattu.',
    card500: '500 m sprintti', card1500: '1 500 m rytmikisa', cardPb: ' · Oma ennätys', cardReaction: 'Reaktio {t}  ·  Pikaluistelu',
    recTitle: 'Maailmanennätykset · {d}', men: 'Miehet', women: 'Naiset', gameWr: 'PELIN ME · {d}',
    gameWrNone: 'Ei vielä aikaa. Luistele ensimmäinen pelin ME!', gameWrOff: 'Yhteinen kärkilista ei ole käytössä.',
    gameWrLine: 'Pelin ME {t} · {who}',
    recNote: 'Pelin ME on kärkilistan nopein aika. Saat sen haamuksi rinnallesi lähtöruudun Haamuluistelija-täpästä. ISU:n ennätykset: ennätyslista, päivitetty 6.5.2026.',
    boardTitle: 'Kärkilista · {d}', boardOwn: 'Omat parhaat · {d}', boardLoading: 'Ladataan…', boardNote: 'Jokaisen pelaajan paras aika.',
    boardEmpty: 'Lista on vielä tyhjä. Ole ensimmäinen!', boardLocal: 'Ajat tallentuvat vain tälle laitteelle.', boardLocalEmpty: 'Ei vielä aikoja. Luistele ensimmäinen!',
    boardDown: 'Kärkilista ei nyt vastaa. Alla omat aikasi tältä laitteelta.',
    factTitle: 'Tiesitkö?', next: 'Seuraava', source: 'Lähde: {s}',
    clubsTitle: 'Löydä pikaluisteluseura', clubsIntro: 'Pikaluistelua harrastetaan ympäri Suomen. Seuran sivuilta löydät harjoitusryhmät ja yhteystiedot.',
    clubsSource: 'Seuralista:', clubsSourceLink: 'Suomen Luisteluliitto, alueet ja yhteystiedot',
    regS: 'Etelä-Suomi', regW: 'Länsi-Suomi', regC: 'Keski-Suomi', regE: 'Itä-Suomi', regN: 'Pohjois-Suomi',
    decimal: ',', minSep: '.', locale: 'fi-FI', dist: d => d === 500 ? '500 m' : '1 500 m'
  },
  en: {
    welcomeTitle: 'Welcome to speed skating',
    welcomeText: 'Test your speed and your sense of rhythm on the Viitaniemi ice. Try the game and get inspired to skate.',
    welcomeClubs: 'At the bottom of the page you’ll find Finnish speed skating clubs where you can try the sport on real ice.',
    welcomeLink: 'See the clubs ↓',
    title: 'Speed Skating', brand: 'SPEED SKATING', subtitle: 'Browser game', langBtn: 'FI', langAria: 'Suomeksi',
    poster: 'assets/poster-en.webp', posterAlt: 'Speed Skating. A speed skater cornering on a floodlit outdoor oval.',
    dist500: '500 m sprint', dist1500: '1500 m rhythm race', distAria: 'Race distance',
    day: 'Day', night: 'Evening', todAria: 'Lighting: {v}. Switch.', dayLc: 'day', nightLc: 'evening',
    mute: 'Mute sounds', unmute: 'Sound off, turn on',
    ghostLabel: 'Ghost skater', ghostOwn: 'Personal best', ghostGame: 'Game record', ghostIsu: 'ISU world record (men)', ghostWhoAria: 'Whose race the ghost skates',
    ghostOff: 'The ghost skates in the outer lane at the pace of the race you choose.',
    ghostNoOwn: 'No personal best at this distance yet. Skate one race first.',
    ghostNoGame: 'No game record at this distance yet.',
    ghostOn: v => 'The ghost skates in the outer lane at the pace of ' + { own: 'your personal best', game: 'the game record', isu: 'the ISU men’s world record' }[v.who] + '.',
    tagOwn: 'PERSONAL BEST', tagGame: 'GAME RECORD', tagIsu: 'ISU WR',
    instr500: 'The start gun fires after a random delay, so don’t anticipate. The skater only pushes when you press Left and Right in turn. Pressing the same button twice does nothing, and you lose speed. The button to press next glows. In the curves a steady rhythm carries you, and a frantic pace burns your energy before the finish. Arrow keys work on a keyboard.',
    instr1500: 'Press Left and Right in turn with the bar, when the bar is in the light zone and turns green. A grey bar means you pushed too early, orange means too late. Pressing the same button twice does nothing. A faster rhythm burns energy. Save something for the last lap.',
    raceAria: 'Ice rink', statTime: 'TIME', statDist: 'DISTANCE', statBest: 'PERSONAL BEST', energy: 'Energy', spdNow: 'Speed km/h', spdTop: 'Top km/h', cadence: 'Rhythm pushes/s', rCadence: 'Average rhythm', perSecShort: '/s', beat: 'Push timing',
    left: 'Left', right: 'Right', start: 'Go to the start', again: 'Skate again', stop: 'Abort',
    athleteAria: 'Skater seen from behind on an outdoor oval. Each push shows as a leg stroke and a mark on the ice.',
    rinkAria: 'Skater position on the 333⅓ metre track',
    stIdle: 'Choose a distance and go to the start line.', stMarks: 'Go to the start', stSet: 'Ready', stGo: 'Go!',
    stFalse: 'False start! A second false start means disqualification.', stCurve: 'Curve: keep the rhythm steady',
    stLastLap: 'Last lap', stLapsLeft: 'Laps to go: {n}', stDone: 'Finished · {d} m', stDq: 'Disqualified',
    stPaused: 'Race interrupted. You can start again.', bell: 'Last lap!',
    sideL: 'Left', sideR: 'Right',
    coachRepeat: 'You pressed {s} {n} times. Alternate: left, right. Press {next} now.',
    coachWrong: 'The same leg twice doesn’t push. Press {next} now.', coachOk: 'Good. Keep alternating.',
    coachStart: 'Get moving: press Left or Right.', coachStall: 'You’re slowing down. Press {next}, then {s}.',
    curveRhythm: 'Steadier rhythm in the curve', tooHasty: 'Too frantic, you’re burning energy',
    kiri: 'The sprint burns energy', glide: 'Shorten your glide', goodKick: 'Good push',
    split100: '100 m', split: 'Split', vsGame: 'game record', vsIsu: 'WR pace',
    hudMarks: 'GO TO THE START', hudSet: 'READY', hudFalse: 'FALSE START', hudCurve: 'CURVE', hudRemember: 'Remember: left, right, left, right',
    hudOk: '✓  KEEP ALTERNATING', hudNowL: '◀  NOW LEFT', hudNowR: 'NOW RIGHT  ▶', hudEither: '◀  LEFT OR RIGHT  ▶', hudSame: 'The same leg twice doesn’t push',
    ghostBeside: 'Ghost alongside', ghostAhead: 'Ghost {n} m ahead', ghostBehind: 'Ghost {n} m behind',
    mapFinish: 'FINISH', mapGhost: 'GHOST', mapCity: 'JYVÄSKYLÄ, FINLAND  ·  333⅓ M',
    dqTitle: 'Disqualified: two false starts', tip: 'Tip', tipWait: 'Wait for the gun', tipThumbs: 'Thumbs in turn: left, right',
    newGameWr: 'New game record! ', newPb: 'Personal best! ', finished: 'Finished ',
    beatIsuM: 'You beat the ISU men’s world record {t} ({who}).', beatIsuW: 'You beat the ISU women’s world record {t} ({who}). Men’s WR: {d}.',
    toIsu: 'To ISU world records: men {m}, women {w}', prevGameWr: 'The previous game record was {t} ({who}). ', sendToClaim: 'Submit your time to claim the record.',
    toGameWr: 'To the game record: {d} ({who})',
    rReaction: 'Reaction time', r100: '100 m split', rLap: 'Lap time', rBestLap: 'Best lap', rLastLap: 'Last lap',
    rTop: 'Top speed', rKicks: 'Pushes', rRepeats: 'Same-leg presses', rPb: 'Personal best',
    submitLabel: 'Add your time to the leaderboard', namePh: 'Nickname', send: 'Submit', nameHint: 'Use a nickname, not your full name.',
    nameBad: 'Nickname: 2–16 characters, letters, numbers, space, dot or dash.', sending: 'Submitting…',
    sentWr: 'The new game record is in your name!', sent: 'Your time is on the leaderboard.', sendFail: 'Submitting failed. Try again in a moment.',
    share: 'Challenge a friend', card: 'Result card', shareText: 'I skated the {d} in {t} in Speed Skating. Can you beat it?',
    copied: 'Challenge copied to the clipboard.', cardSaved: 'Result card downloaded.',
    card500: '500 m sprint', card1500: '1500 m rhythm race', cardPb: ' · Personal best', cardReaction: 'Reaction {t}  ·  Speed Skating',
    recTitle: 'World records · {d}', men: 'Men', women: 'Women', gameWr: 'GAME RECORD · {d}',
    gameWrNone: 'No time yet. Skate the first game record!', gameWrOff: 'The shared leaderboard is not in use.',
    gameWrLine: 'Game record {t} · {who}',
    recNote: 'The game record is the fastest time on the leaderboard. Turn on Ghost skater on the start screen to race it. ISU records: world record list, updated 6 May 2026.',
    boardTitle: 'Leaderboard · {d}', boardOwn: 'Your best times · {d}', boardLoading: 'Loading…', boardNote: 'Each player’s best time.',
    boardEmpty: 'The leaderboard is still empty. Be the first!', boardLocal: 'Times are saved on this device only.', boardLocalEmpty: 'No times yet. Skate the first one!',
    boardDown: 'The leaderboard is not responding. Your times on this device are below.',
    factTitle: 'Did you know?', next: 'Next', source: 'Source: {s}',
    clubsTitle: 'Speed skating clubs in Finland', clubsIntro: 'Speed skating is practised all over Finland. Club websites list training groups and contacts (mostly in Finnish).',
    clubsSource: 'Club list:', clubsSourceLink: 'Suomen Luisteluliitto (Finnish Skating Association), regions and contacts',
    regS: 'Southern Finland', regW: 'Western Finland', regC: 'Central Finland', regE: 'Eastern Finland', regN: 'Northern Finland',
    decimal: '.', minSep: ':', locale: 'en-GB', dist: d => d === 500 ? '500 m' : '1500 m'
  }
};
const FACTS_EN = [
  'Did you know that speed skaters reach race speeds of up to 60 km/h on flat ice without a motor? Dutch skater Kjeld Nuis hit an astonishing 103 km/h behind a windshield.',
  'Did you know that speed skaters can also accelerate in the curves by pushing hard to the side?',
  'Did you know that speed skating suit fabrics are tested in wind tunnels? They have drag-reducing dimples, much like a golf ball.',
  'Did you know that the blade of a clap skate is attached to the boot only at the front, with a hinge? That keeps the blade on the ice longer, and it snaps back with a clap.',
  'Did you know that the first skates were made over 3,000 years ago from polished elk and cattle bones? Skaters pushed themselves along with a pole.',
  'Did you know that the ice temperature is adjusted to the distance? For sprints the ice is kept softer for better grip, for long distances harder to minimise friction.',
  'Did you know that skaters must switch lanes on the back straight every lap? That way both cover exactly the same distance, whether they started in the inner or the outer lane.',
  'Did you know that in short track, speed skating’s sister sport, skaters lean so low in the curves that the protective tips on their fingers brush the ice?',
  'Did you know that Finland was originally a speed skating superpower? Clas Thunberg alone won five medals at the 1924 Winter Olympics.',
  'Did you know that Eric Heiden won gold in all five men’s events at the 1980 Olympics? No one else has matched that in any winter sport.',
  'Did you know that Jordan Stolz’s 1000 m world record of 1:05.37 was skated at an average speed of over 55 km/h from start to finish?',
  'Did you know that a lap of the Viitaniemi artificial ice track in Jyväskylä is 333⅓ metres? The 1500 m there is four full laps and a half.',
  'Did you know that the speed skating oval at the Seinäjoki ice sports centre is 400 metres long, like international competition tracks?'
];

let LANG = (() => {
  const q = new URLSearchParams(location.search).get('lang');
  if (q === 'fi' || q === 'en') return q;
  try { const s = localStorage.getItem('pikaluistelu-lang'); if (s === 'fi' || s === 'en') return s; } catch {}
  // Suomi, jos selaimen kielissä on suomi tai laite on Suomen aikavyöhykkeellä (moni suomalainen käyttää englanninkielistä puhelinta)
  const langs = navigator.languages || [navigator.language || ''];
  let tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch {}
  return langs.some(l => /^fi\b/i.test(l)) || tz === 'Europe/Helsinki' ? 'fi' : 'en';
})();
function tr(key, v = {}) {
  const s = I18N[LANG][key] ?? I18N.fi[key] ?? key;
  return typeof s === 'function' ? s(v) : String(s).replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');
}
function applyStatic() {
  document.documentElement.lang = LANG;
  document.title = tr('title');
  for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = tr(el.dataset.i18n);
  for (const el of document.querySelectorAll('[data-i18n-aria]')) el.setAttribute('aria-label', tr(el.dataset.i18nAria));
  for (const el of document.querySelectorAll('[data-i18n-ph]')) el.placeholder = tr(el.dataset.i18nPh);
  const img = document.querySelector('.poster img'); if (img) { img.src = tr('poster'); img.alt = tr('posterAlt'); }
  const lb = document.getElementById('lang'); if (lb) { lb.textContent = tr('langBtn'); lb.setAttribute('aria-label', tr('langAria')); }
}
