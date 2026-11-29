# Pikaluistelu

Pikaluistelupeli selaimessa. Pelaaja luistelee yöllisellä 333⅓ metrin ulkoradalla vastapäivään, sisäradalla. Oma ennätys kulkee ulkoradalla haamuna.

## Ympäristö

Luistelijanäkymä on piirretty perspektiiviin metreinä. Ympäristö on mallinnettu Viitaniemen ulkoradan mukaan. Kaikki radan kohteet ovat kiinteillä paikoillaan, joten ne lähestyvät ja ohittuvat vauhdin mukaan:
- valaisinrivit vaijereissa betonipylväiden välissä
- sininen ja punaoranssi ratamerkintä
- kaarteissa keltaiset ratapalikat ja kaarteen alussa ja lopussa punaiset liput
- lumivallit, luistinjäljet ja harjoittelevat luistelijat

Kaarre näkyy jo ennen kuin luistelija on siinä, ja taustapanoraama kääntyy kaarteessa.

Valaistuksen voi vaihtaa yläpalkista. Oletus määräytyy kellonajan mukaan.
- **Päivä:** matala talviaurinko luo pitkät varjot ja kirkkaan kimalluksen jäähän.
- **Ilta:** valaisimet hehkuvat ja heijastuvat märästä jäästä.

Luistelija on piirretty varjostetuista raajoista: punamusta puku, sininen kypärä ja sisäradan valkoinen käsinauha. Varjo lasketaan siluetista valon suunnan mukaan, ja peilikuva näkyy jäässä. Potkuista lentää jääsirua.

## Matkat

**Vuorottelu:** luistelija potkaisee vain, kun painat vuorotellen Vasen ja Oikea. Seuraavaksi painettava painike hehkuu koko kisan ajan.
- Saman painikkeen painaminen kahdesti peräkkäin ravistaa painiketta. Luistelijanäkymään tulee punainen ohje "NYT VASEN" tai "NYT OIKEA", ja oikea painike sykkii.
- Kun oikea painike on painettu, näkyy vahvistus "Jatka vuorotellen".
- Jos vauhti hiipuu ilman painalluksia (500 m:llä 0,65 s, 1 500 m:llä 1,1 s), peli kertoo, kumpaa painiketta painetaan seuraavaksi.
- Väliajoissa näkyy ero pelin ME:hen tai ISU:n ME-tahtiin. Tulos näyttää saman jalan painallusten määrän ja antaa vinkin, jos niitä on vähintään viisi.


**500 m sprintti**
- Lähtökomennot ovat "Paikoillenne" ja "Valmiit", ja laukaus tulee satunnaisella viiveellä 1,1–2,4 s.
- Potku ennen laukausta tai alle 0,10 s laukauksen jälkeen on väärä lähtö. Toisesta väärästä lähdöstä seuraa hylkäys.
- Kaarteessa potkun teho riippuu rytmin tasaisuudesta.
- Voimat kuluvat koko matkan. Alle 0,13 s potkuväli kuluttaa niitä yli kolminkertaisesti, joten hallittu tahti voittaa hätäisen naputtelun.

**1 500 m rytmikisa**
- Potkut tehdään palkin tahdissa. Paras potkuväli on noin 0,59 s.
- Kädet pysyvät selän takana viimeiseen kierrokseen asti.

Luistelijanäkymän alla näkyvät vauhti, kisan huippuvauhti ja tahti (potkua sekunnissa). Tahdin väri kertoo, onko se kohdallaan:
- **500 m:** vihreä 5–7,7 potkua/s. Punainen tarkoittaa liian tiheää tahtia, jolloin voimat hiipuvat. Keltainen tarkoittaa liian hidasta tahtia.
- **1 500 m:** vihreä 1,55–1,85 potkua/s.

Tuloksessa näkyvät reaktioaika, 100 m väliaika, kierrosajat, huippunopeus ja potkujen määrä.

## Rakenne

```
index.html            sivu
i18n.js               suomen- ja englanninkieliset tekstit sekä kielen valinta
style.css             ulkoasu
game.js               pelilogiikka, fysiikka ja piirto (canvas)
leaderboard.js        tulostaulu: Supabase tai laitteen omat ajat
config.js             tulostaulun osoite ja avain
supabase.sql          tietokannan taulu, säännöt ja näkymä
sw.js                 offline-välimuisti (PWA)
manifest.webmanifest  asennettavan sovelluksen tiedot
assets/               juliste, stadiontausta (stadium.svg) ja sovelluskuvakkeet
tools/stadium_svg.py  tuottaa stadiontaustan: python3 tools/stadium_svg.py assets/stadium.svg
tools/poster_title.py vaihtaa julisteen otsikon: python3 tools/poster_title.py "PIKALUISTELU"
tools/og.html         jakokuvan pohja (assets/og.jpg, 1200×630); kuvaksi Chromen headless-tilassa
```

Peli ei tarvitse riippuvuuksia eikä build-vaihetta. Paikallisesti sen saa käyntiin näin:

```
python3 -m http.server
```

## Julkaisu GitHub Pagesiin

1. Luo GitHubiin tyhjä repo, esim. `pikaluistelu`.
2. `git remote add origin https://github.com/<käyttäjä>/pikaluistelu.git && git push -u origin main`
3. Valitse Settings → Pages → Deploy from a branch → `main` / root.

Peli on julki osoitteessa https://tyomarkkinat-lgtm.github.io/pikaluistelu/. Osoitteen perään lisätty `?matka=1500` avaa suoraan 1 500 metriä.

Nosta julkaisun yhteydessä `sw.js`-tiedoston `VERSION`-arvoa, jotta asennetut versiot päivittyvät.

## Luistelijan kuvat

Luistelija on piirretty asennoista `assets/skater2-*.webp`. Ne ovat piirroskuvia, joissa on läpinäkyvä tausta.

| Tiedosto | Asento | Milloin näkyy |
|---|---|---|
| `skater2-marks` | pystyasento, käsi ylhäällä | "Paikoillenne" |
| `skater2-set` | matala valmiusasento | "Valmiit" ja väärä lähtö |
| `skater2-run` | juoksuaskel, toinen terä ilmassa | neljä ensimmäistä potkua laukauksen jälkeen |
| `skater2-lunge` | loppuojennus | viimeiset 6 m ja maalissa |
| `skater2-push` | oikean jalan potku | 0–150 ms potkusta |
| `skater2-recover` | potkaissut jalka palaa | 150–300 ms |
| `skater2-glide` | liuku | yli 300 ms, 500 m ja 1 500 m:n viimeinen kierros |
| `skater2-backhands` | liuku kädet selän takana | 1 500 m ennen viimeistä kierrosta |

Lisäksi:
- **Vasemman jalan suoran asennot** ovat peilikuvia.
- **Lähtö ja maali:** `marks`, `run` ja `lunge` on leikattu valokuvamaisista kuvista ja suodatettu piirroksen näköisiksi: tasoitetut värit, kirkastettu oranssi ja tumma ääriviiva. Ne asetetaan jalkojen mukaan jäähän, ja `marks` ja `run` on pienennetty 85 %:iin.
- **Kaarteet:** luistelija käyttää samoja asentoja kuin suoralla ja kallistuu kaarteeseen. Ristiaskelkuvat poistettiin, koska jalat menivät niissä ristiin väärin päin.
- **Värit:** kädet selän takana -asento on värjätty pelin luistelijan väreihin, eli raidat ovat oranssit ja kypärä sininen. Muiden asentojen käsinauha on värjätty hihan väriseksi.
- **Skaalaus:** kuvat on skaalattu kypärän leveyden mukaan, joten pää pysyy paikallaan (`SPR`-taulukko, `hx` ja `hy`).

## Areena

Horisontin yläpuolella on piirretty areenakuva: `assets/arena-day.webp` ja `assets/arena-night.webp` (769×172). Kuvan horisontti on 165 px sen yläreunasta.
- **Taustan liike:** kaarteessa tausta liukuu hieman sivulle.
- **Heijastukset:** valonheitinten heijastukset jäässä piirretään kuvan mastojen kohdalle.
- **Pelin oma piirto:** jää, rataviivat, ratapalikat, liput, harjoittelijat ja haamu ovat pelin itse piirtämiä.
- **Varalla** on piirretty maisema ja valaisinvaijerit, jos areenakuva ei lataudu.

## Kielet

Peli toimii suomeksi ja englanniksi. Kielen voi vaihtaa yläpalkin FI/EN-painikkeesta.
- **Linkit:** `?lang=en` avaa englanninkielisen version ja `?lang=fi` suomenkielisen.
- **Oletuskieli:** suomi, jos selaimen kielissä on suomi tai laite on Suomen aikavyöhykkeellä. Muuten englanti.
- **Tekstit:** kaikki tekstit ovat tiedostossa `i18n.js`. Englanninkielinen juliste on `assets/poster-en.webp`, ja se on tehty komennolla `tools/poster_title.py "SPEED SKATING"`.
- **Kärkilista** on yhteinen molemmille kielille.

## Kärkilista ja pelin ME

Kärkilista on käytössä. Se on Supabase-projektissa `pikaluistelu` (Tukholma), ja `config.js` sisältää projektin osoitteen ja julkaistavan avaimen.
- **Kärkilista** näyttää jokaisen nimimerkin parhaan ajan, kymmenen parasta matkaa kohden.
- **Pelin ME** on matkan nopein aika. Se näkyy kisanäkymän yläreunassa ja ennätyskortissa. Kun joku alittaa sen, tulossivu ilmoittaa uudesta pelin maailmanennätyksestä.
- **Ajon eteneminen** (matka 5 kertaa sekunnissa) tallentuu ajan mukana, jotta pelin ME voi luistella haamuna.
- **Oikeudet:** nimetön käyttäjä voi vain lukea ja lisätä. Muokkaus ja poisto eivät onnistu. Tietokanta hylkää ajat, jotka ovat pelin fysiikkaa nopeampia: alle 31 s 500 m:llä ja alle 95 s 1 500 m:llä.
- **Asiattomat nimimerkit** poistetaan Supabasen Table Editorissa.

Rakenne on tiedostossa `supabase.sql`. Ilman `config.js`-asetuksia peli näyttää vain laitteen omat ajat.

## Haamuluistelija

Lähtöruudun täpällä haamu luistelee ulkoradalla läpikuultavana ja ratakartalla kultaisena pisteenä. Vaihtoehdot:
- oma ennätys
- pelin ME
- ISU:n miesten ME, joka on mallinnettu kiihdytyksestä tasaiseen vauhtiin niin, että maali tulee ennätysajassa

Luistelijanäkymän kulmassa näkyy, montako metriä haamu on edellä tai takana.

## Maailmanennätykset

ISU:n ennätykset 500 m ja 1 500 m on tallennettu `game.js`-tiedoston `RECORDS`-taulukkoon (ISU:n lista, päivitetty 6.5.2026). Pelin fysiikka on kalibroitu niin, että täydellinen rytmi vie 500 metrin noin 33,7 sekuntiin ja 1 500 metrin loppukirillä noin 101 sekuntiin. Miesten ME on siis juuri ulottumattomissa, naisten ME tavoitettavissa.

## Historia

Siirretty omaan repoon `roivo-peli`-reposta (kansio `kensu/`, commit `fb094fb`). Alun perin tehty Kensulle nimellä Kensun Teräkiri. Nyt itsenäinen peli nimeltä Pikaluistelu. Selaimen tallennusavaimet alkavat yhä `terakiri-`, jotta jo tallennetut ennätykset säilyvät.
