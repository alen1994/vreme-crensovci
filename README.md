# Vreme Črenšovci

Spletna stran z vremenom za Črenšovce: trenutne meritve, napoved po urah in po dnevih, radar padavin, opozorila, kakovost zraka in še več. Podatke prevzema predvsem iz ARSO.

**Živa stran:** https://vreme-crensovci.vercel.app

## Kaj prikazuje

- **Trenutno vreme:** temperatura, občutek, vlaga, veter in sunki, tlak, rosišče, padavine, sončno obsevanje
- **Opozorila ARSO** za severovzhodno Slovenijo, oznaki za nevihte in sneg ter enovrstični povzetek naslednjih 24 ur
- **Vreme po urah:** izbira dneva (do 6 dni), graf temperature, možnosti dežja, količine padavin in vetra ter vrstica ur
- **Napoved za 10 dni** z besedilom dežurnega prognostika ARSO za izbrani dan
- **Radar padavin:** animiran zemljevid z mejo Slovenije in drsnikom po času
- **Zadnjih 24 ur:** temperatura, padavine in zračni tlak
- **Sonce in luna:** vzhod, zahod, dolžina dneva in faza lune
- **Zrak in nevihte:** evropski indeks kakovosti zraka in modelska ocena neviht
- Svetla in temna tema, namestitev na telefon (PWA) in delovanje brez povezave z zadnjimi podatki

## Tehnologije

- **Frontend:** React 18, Vite, Leaflet
- **Strežnik:** Node.js funkcija v mapi `api/` (Vercel Functions), ki prebere vire in vrne en JSON
- **Gostovanje:** Vercel

## Viri podatkov

| Podatek | Vir |
| --- | --- |
| Meritve (postaja Lendava), urna in dnevna napoved, besedilna napoved, opozorila | [ARSO](https://meteo.arso.gov.si/) |
| Radarske slike | [RainViewer](https://www.rainviewer.com/) |
| Zgodovina, kakovost zraka, nevihte, verjetnost padavin | [Open-Meteo](https://open-meteo.com/) |
| Podlaga zemljevida | Esri (World Dark/Light Gray Canvas) |
| Ikone vremena | [Meteocons](https://github.com/basmilius/weather-icons) (MIT) |

Črenšovci nimajo svoje ARSO postaje, zato meritve in točkovna napoved veljajo za najbližjo lokacijo, Lendavo. Verjetnost padavin, kakovost zraka in zgodovina so modelski podatki za koordinate Črenšovcev.

## Lokalni zagon

Potrebuješ Node.js 20 ali novejši.

```sh
npm install
```

V dveh terminalih:

```sh
npm run dev:api   # API na http://localhost:3000/api/weather
npm run dev:web   # stran na http://localhost:5173
```

Vite preusmeri klice `/api` na port 3000. Z `npm run dev` lahko zaženeš tudi `vercel dev`, ki posnema Vercel (zahteva prijavo v Vercel CLI).

Produkcijska gradnja:

```sh
npm run build
npm run preview
```

## Objava na Vercelu

1. Repozitorij poveži z računom na [vercel.com](https://vercel.com) (**Add New → Project**).
2. Nastavitve pusti privzete. Vercel prepozna Vite, mapa `api/` postane funkcija.
3. Vsak `git push` v `main` stran samodejno ponovno objavi.

## Zgradba projekta

```
api/
  weather.js          zbere podatke iz ARSO in Open-Meteo, vrne JSON (kešira 5 min)
scripts/
  dev-api.js          lokalni strežnik za api/weather.js
public/               ikone, manifest, servisni delavec, meja Slovenije (GeoJSON)
src/
  App.jsx             sestavi stran iz komponent
  components/         kartice, grafi, radar, ikone
  hooks/              useWeather (nalaganje podatkov), useTheme
  lib/                oblikovanje številk, izračuni lune in dneva, pomožne funkcije
```

## Osveževanje podatkov

Stran podatke ponovno naloži vsakih 5 minut, API jih na strežniku kešira 5 minut. ARSO samodejna postaja objavi novo meritev na 10 minut, RainViewer nov radarski posnetek prav tako na približno 10 minut.

## Opombe

- Podatki ARSO se uporabljajo skladno z njihovimi pogoji; vir je naveden v nogi strani.
- Strani niso uradni vir opozoril. Pri nevarnih vremenskih razmerah upoštevaj uradna opozorila ARSO.
- Nevihte na strani so modelska ocena (CAPE in lightning potential), ne dejanski udarci strel.
