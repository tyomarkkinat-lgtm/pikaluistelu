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
- Tulos näyttää saman jalan painallusten määrän ja antaa vinkin, jos niitä on vähintään viisi.


**500 m sprintti**
- Lähtökomennot ovat "Paikoillenne" ja "Valmiit", ja laukaus tulee satunnaisella viiveellä 1,1–2,4 s.
- Potku ennen laukausta tai alle 0,10 s laukauksen jälkeen on väärä lähtö. Toisesta väärästä lähdöstä seuraa hylkäys.
- Kaarteessa potkun teho riippuu rytmin tasaisuudesta.
- Voimat kuluvat koko matkan. Alle 0,13 s potkuväli kuluttaa niitä yli kolminkertaisesti, joten hallittu tahti voittaa hätäisen naputtelun.

**1 500 m rytmikisa**
- Potkut tehdään palkin tahdissa. Paras potkuväli on noin 0,59 s.
- Kädet pysyvät selän takana viimeiseen kierrokseen asti.

Tuloksessa näkyvät reaktioaika, 100 m väliaika, kierrosajat, huippunopeus ja potkujen määrä.

## Rakenne

```
index.html            sivu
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

## Tulostaulu

Ilman asetuksia peli näyttää pelaajan viisi parasta aikaa tältä laitteelta. Yhteinen kärkilista otetaan käyttöön näin:

1. Luo projekti osoitteessa supabase.com. Ilmaistaso riittää.
2. Avaa SQL Editor ja aja `supabase.sql`.
3. Kopioi Project Settings → API -sivulta Project URL ja `anon public` -avain `config.js`-tiedostoon.

Anon-avain on julkinen, ja tietokannan säännöt rajaavat, mitä sillä voi tehdä. Sillä voi lukea listan ja lisätä ajan, mutta ei muokata tai poistaa. Fysiikan rajoja nopeammat ajat tietokanta hylkää. Asiattomat nimimerkit poistetaan Supabasen Table Editorissa.

Lista näyttää jokaisen nimimerkin parhaan ajan. Lomake ohjeistaa käyttämään nimimerkkiä, koska pelaajissa on lapsia.

## Historia

Siirretty omaan repoon `roivo-peli`-reposta (kansio `kensu/`, commit `fb094fb`). Alun perin tehty Kensulle nimellä Kensun Teräkiri. Nyt itsenäinen peli nimeltä Pikaluistelu. Selaimen tallennusavaimet alkavat yhä `terakiri-`, jotta jo tallennetut ennätykset säilyvät.
