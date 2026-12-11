# Návyky

Jednoduchá mobilní webová aplikace v češtině. Bez registrace, analytiky, externích knihoven a serverové databáze.

## Používání

- Přepínač **Týden / Celkový přehled** mění týdenní zapisování ve společné tabulce (návyky v řádcích, pondělí až neděle ve sloupcích) na hustou mřížku historie. Poslední zvolené zobrazení se zachová po opětovném otevření.
- V celkovém přehledu má každý návyk barevný blok s ikonou, větším kroužkem pro vybraný den a mřížkou celé historie. První den sledování je vlevo nahoře, další dny pokračují doprava a poté na dalším řádku. Klepnutí na kroužek nebo čtvereček okamžitě uloží splnění. Bílá výplň znamená splněno, pomlčka volný den.
- Dvojklik / dvojité klepnutí nastaví pomlčku: ten den návyk není plánovaný. Další dvojklik pomlčku odstraní; jedno klepnutí přepne na splněno. Klávesnicí lze pomlčku přepnout pomocí Shift + mezerník.
- Pod přehledem je týdenní / měsíční statistika jednotlivých návyků. Období odpovídá vybranému dni. Počítají se uplynulé dny včetně dneška, pomlčka se nezapočítává do plánu.
- Vybraný den je v mřížce orámovaný, budoucí dny jsou neaktivní. Mřížku lze ovládat šipkami na klávesnici, mezerníkem zaznamenat splnění a Shift + mezerník přepnout volný den.
- Tlačítka Předchozí / Další posouvají týden, v celkovém přehledu vybraný den. Na libovolný den lze přejít výběrem data.
- Přidávání, přejmenování a změna pořadí jsou dostupné přímo v aplikaci. Smazání celého návyku i historie vyžaduje potvrzení.
- Každý návyk má vlastní barvu; upravit ji lze spolu s názvem. Barevné bloky v tmavém i světlém režimu, případně vzhled podle zařízení.
- Data jsou uložená v localStorage pro danou adresu, prohlížeč a zařízení. Zůstanou po zavření aplikace; nesynchronizují se mezi zařízeními. Smazání dat webu je odstraní.

## Instalace a offline režim

Otevřete aplikaci jednou online přes HTTPS a počkejte na přípravu offline režimu (tlačítko **Používat offline** ukáže stav). Potom funguje i po zavření a opětovném otevření bez připojení. V nabídce prohlížeče zvolte **Nainstalovat aplikaci** / **Přidat na plochu**. Na iPhonu použijte Safari → Sdílet → Přidat na plochu.

Jde o PWA, ne o balíček pro App Store nebo Google Play. Nevyžaduje uživatelský účet. Pokud hosting zobrazuje přihlášení pro přístup k soukromé ukázce, samotná aplikace jej nevyužívá; zdrojové soubory lze hostovat na libovolném statickém HTTPS hostingu.

## Lokální spuštění

Vyžaduje pouze Python 3:

```sh
python3 -m http.server 5173 --directory dist
```

Otevřete http://localhost:5173. Service worker funguje na localhostu i HTTPS. Přímé otevření HTML přes `file://` není podporovaný způsob instalace.

## Ověření

Vyžaduje Node.js 20 nebo novější:

```sh
node --test tests/*.test.mjs
node --check dist/app.mjs
node --check dist/sw.js
```

## Nasazení

Publikujte obsah složky `dist` na statický HTTPS hosting. Všechny cesty jsou relativní, takže funguje také podadresář repozitáře na GitHub Pages. Při změnách statických souborů zvyšte verzi cache v `dist/sw.js` i parametr `v` u odkazů na CSS a JS v HTML, modulech a seznamu offline souborů, aby se aktualizoval celý offline balíček.
