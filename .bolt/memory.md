# Project memory

## Product intent & audience

- **Sufni Tuning**: magyar nyelvű, teljes értékű PWA többautós szervizsegéd és hibadiagnosztikai webalkalmazás.
- Célközönség: autót saját maguk javító/horoggal foglalkoztató felhasználók (házi mechanikusok), esetenként kevés szakmai szakkifejezéssel is; minden szöveg és UI magyar.
- Telepíthető telefonra (Android/iOS) és asztalra, offline is működik; elsődleges publikálás GitHub Pages (`tappancs/sufni-tuning`).
- Minden adat a böngésző LocalStorage-ába mentődik, autónként elkülönítve; JSON export/import az adatok átviteléhez eszközök között.

## Brand personality & voice

- Barátságos, közérthető, szakmailag megbízható magyar nyelvű kommunikáció; pontokba szedett súgó/útmutató hangnem.
- A „Sufni Tuning" név a fejlécben és az app ikonon is szerepel.

## Visual design & UX direction

- Sötét mód (dark mode) alapértelmezett, szép, nem sablonos megjelenés.
- Mobile-first, reszponzív: mobilon alsó navigációs sáv a 4 fő fülhöz, asztalon oldalsáv; garázslista mobilon a fejléc alatt is elérhető.
- Nagy, jól koppintható gombok; jól látható „? Súgó / Útmutató" gomb, amely magyar nyelvű magyarázó modált nyit.
- Lucide ikonok használata (a `.bolt/prompt` szerint), saját generált PNG app-ikonok.

## Decisions, constraints & rationale

- Vite + React + Tailwind + JSX stack; `@/` path alias (lásd `.bolt/prompt`).
- Vite `base: './'` → relatív útvonalak a GitHub Pages kompatibilitáshoz.
- PWA: manifest + Service Worker **autoUpdate** móddal, hogy új verzió esetén azonnal frissüljenek a telepített eszközök; LocalStorage-adatok megőrzése frissítéskor.
- Adatmodell autónként (Márka, Típus, Évjárat, Motorkód, Üzemanyag), 4 fül autónként: Tünetek (+ S.O.S. hibakereső lista: Mechanika & Üzemanyag / Elektronika & Áramellátás, pipálható), Tudástár (kategóriák + saját jegyzetek), Szerviznapló (dátum + státusz), Alkatrészlista (ár, státusz: Kell/Megrendelve/Beszerelve, automatikus végösszeg).
- Alapértelmezett autó: 2001 Volvo V40, Motorkód F9Q, 1.9 dízel — előre feltöltve típushibákkal (izzítógyertyák/relé, EGR, turbó vákuumcsövek, üzemanyag-nyomásszabályzó, jeladók, CEM, testpontok, kábelköteg, generátor/akku, vezérlésszakadás utáni összeszerelési emlékeztető), naplóbejegyzésekkel ([KÉSZ] hengerfej felújítás 130 000 Ft, [KÉSZ] vezérműszíj+hosszbordás szíj+vízpumpa, [FOLYAMATBAN] motorblokk felújítás) és alkatrészlistával (dugattyúgyűrű, főtengelycsapágy, hengerfejtömítés+csavarok, olaj+szűrők).
- Részletes magyar README.md a repó tetején kiemelt élő linkkel, telepítési és adatmentési útmutatóval.
- Típusellenőrzés és production build hibamentes; nem használt Lucide importok eltávolítva (lint-tisztaság).

## Open questions & assumptions

- Az „https://github.io" élő link pontos URL-je (pl. `https://tappancs.github.io/sufni-tuning/`) a README-ben még pontosítandó.
- Feltételezzük, hogy a LocalStorage mérete elegendő a hosszú távú napló/alkatrész adatokhoz; nagyobb adatmennyiség esetén később más tárolás (pl. IndexedDB) merülhet fel.
- Több felhasználó/szinkronizálás nincs kimenekelve; minden adat eszközönként lokális marad.