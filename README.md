# Kensun Teräkiri

Selainpeli Jyväskylän Kensun pikaluistelulle. Pelaaja luistelee Viitaniemen 333⅓ metrin ovaalia vuoropotkuilla.

- **500 m sprintti:** naputa vasenta ja oikeaa vuorotellen niin nopeasti kuin pystyt.
- **1 500 m rytmikisa:** potkaise palkin tahdissa. Liian tiheä rytmi kuluttaa voimia.

Oma ennätys tallentuu selaimeen, ja ennätysajo näkyy radalla haamuluistelijana.

## Rakenne

```
index.html      sivun rakenne
style.css       ulkoasu
game.js         pelilogiikka, piirto ja jäätiedot
assets/         Kensun logo ja julistekuva
```

Ei riippuvuuksia eikä build-vaihetta. Avaa `index.html` selaimessa tai aja paikallisesti:

```
python3 -m http.server
```

## Julkaisu GitHub Pagesiin

Settings → Pages → Deploy from a branch → `main` / root. Peli aukeaa osoitteessa `https://<käyttäjä>.github.io/kensu-terakiri/`.

Linkki valmiiksi valittuun matkaan: `?matka=1500`.

## Historia

Siirretty omaan repoon `roivo-peli`-reposta (kansio `kensu/`, commit `fb094fb`).
