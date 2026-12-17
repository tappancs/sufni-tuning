# Sufni Tuning

> ## [Megnyitom az élő Sufni Tuning alkalmazást](https://tappancs.github.io/sufni-tuning/)
>
> Többautós, offline is használható szervizsegéd és hibadiagnosztikai napló otthoni szereléshez.

A **Sufni Tuning** egy magyar nyelvű, sötét módú, mobil-first Progressive Web App (PWA), amelyben autónként külön lehet vezetni a hibaleírásokat, ellenőrzőlistákat, típushibákat, szervizmunkákat és alkatrészköltségeket.

Az alkalmazás internetkapcsolat nélkül is használható. Az adatok alapértelmezés szerint az adott böngésző helyi tárolójában maradnak, nem kerülnek automatikusan szerverre.

## Fő funkciók

- Több autó kezelése egy garázsban
- Előre feltöltött 2001-es Volvo V40 F9Q, 1.9 dízel adatlap
- Aktuális hiba és tünetek rögzítése automatikus mentéssel
- Két részre bontott S.O.S. hibakereső lista:
  - Mechanika & Üzemanyag
  - Elektronika & Áramellátás
- Volvo V40 F9Q-hoz összeállított Motor / Mechanika és Elektronika tudástár
- Saját tippek és jegyzetek hozzáadása, törlése
- Dátumozott szerviznapló státuszokkal:
  - KÉSZ
  - FOLYAMATBAN
  - TERVEZETT
- Alkatrész- és költséglista státuszokkal:
  - Kell
  - Megrendelve
  - Beszerelve
- Automatikusan számolt tervezett végösszeg
- JSON export és import az adatok másik eszközre átviteléhez
- Telepíthető telefonra, tabletre és asztali gépre
- Offline működés Service Worker gyorsítótárral
- Reszponzív, mobile-first kezelőfelület
- GitHub Pages-kompatibilis relatív útvonalak

## Telepítés telefonra

### Android / Chrome

1. Nyisd meg az élő alkalmazást Chrome-ban.
2. Válaszd a böngésző menüjében a **Telepítés** vagy **Hozzáadás a kezdőképernyőhöz** lehetőséget.
3. Erősítsd meg a telepítést.
4. Ezután az alkalmazás külön ikonról, teljes képernyős módban is elindítható.

### iPhone / iPad / Safari

1. Nyisd meg az alkalmazást Safariban.
2. Koppints a **Megosztás** gombra.
3. Válaszd a **Hozzáadás a főképernyőhöz** lehetőséget.
4. Erősítsd meg a nevet, majd koppints a hozzáadásra.

## Telepítés számítógépre vagy laptopra

1. Nyisd meg az alkalmazást Chromium-alapú böngészőben, például Chrome-ban vagy Edge-ben.
2. A címsor jobb oldalán válaszd a telepítés ikonját, vagy nyisd meg a böngésző menüjét.
3. Kattints a **Sufni Tuning telepítése** lehetőségre.
4. Az alkalmazás ezután külön ablakban, asztali alkalmazásként indítható.

## Adatok mentése és átvitele

A Sufni Tuning minden módosítást automatikusan ment az adott böngésző helyi tárolójába. Ezért a hibajegyzetek, kipipált ellenőrzések, szervizbejegyzések és alkatrészek internet nélkül is megmaradnak.

### Biztonsági mentés készítése

1. Nyisd meg a **Mentés** gombot.
2. Az alkalmazás letölt egy `sufni-tuning-mentes-ÉÉÉÉ-HH-NN.json` nevű fájlt.
3. Mentsd el biztonságos helyre, például felhőtárhelyre vagy számítógépre.

### Mentés betöltése másik eszközön

1. Nyisd meg a Sufni Tuningot a másik eszközön.
2. Válaszd a **Betöltés** lehetőséget.
3. Tallózd be a korábban elmentett JSON fájlt.
4. A garázs és az összes autóhoz tartozó adat visszaáll.

Érdemes JSON mentést készíteni böngészőadatok törlése, telefoncsere vagy nagyobb javítás előtt.

## GitHub Pages közzététel

A projekt relatív útvonalakkal készül, ezért a GitHub Pages projektoldalán is működik.

1. Töltsd fel a projektet a `tappancs/sufni-tuning` tárolóba.
2. Futtasd a projekt gyártási összeállítását.
3. A létrejött `dist` mappát publikáld GitHub Pages forrásként.
4. A Pages beállításoknál válaszd ki a közzétételhez használt ágat és mappát.
5. Az alkalmazás a következő címen érhető el:

   `https://tappancs.github.io/sufni-tuning/`

A `vite.config.ts` relatív `base` értéket használ. A manifest, a Service Worker és az ikonok szintén relatív hivatkozásokkal készülnek, így nem a domain gyökeréhez kötődnek.

## Offline működés

Az első online megnyitáskor az alkalmazás betölti a szükséges felületet és elindítja a Service Workert. Ezután a már betöltött alkalmazás internet nélkül is használható.

Az új verziók automatikus frissítési módban jelennek meg. Az alkalmazás a frissített felületet a következő online megnyitáskor ellenőrzi, miközben a böngésző helyi tárolójában lévő garázsadatok megmaradnak.

## Fejlesztési ellenőrzés

A projekt két fontos ellenőrzéssel készül:

- Típusellenőrzés: `npm run typecheck`
- Gyártási összeállítás: `npm run build`

## Adatkezelési megjegyzés

A Sufni Tuning nem küldi el automatikusan a garázs adatait külső szolgáltatásnak. A JSON exportfájl teljes adatmentést tartalmazhat, ezért kezeld úgy, mint egy személyes munkanaplót.

## Licenc

Saját használatra és továbbfejlesztésre készült. A projekt licencét a tároló tulajdonosa határozza meg.
