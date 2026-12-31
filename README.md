# Lasses Loppis i By

En statisk säljsida för begagnade saker, publicerad på
**https://lassesloppisiby.se** via GitHub Pages (repot
`platgubbe/platgubbe.github.io`).

Sidan visar **grupper**: ett foto av flera föremål. På startsidan ligger bilden
utan ringar, gruppens namn och antalet föremål. Klickar man på en grupp visas
fotot med numrerade röda ringar, gruppens beskrivning och en lista med nummer,
titel, beskrivning och pris. Föremålen i listan har samma nummer som ringarna i
bilden.

## Två grenar

| Gren | Innehåll | Publiceras? |
|---|---|---|
| `main` | Utveckling: sida, data, bilder, tester, dokumentation, rapport | Nej |
| `webpage` | Endast det sidan behöver: `index.html`, `data/bilder/`, `CNAME`, `robots.txt`, `sitemap.xml`, `.nojekyll` och en whitelist-`.gitignore` | **Ja** |

GitHub Pages är inställt på **`webpage` / `(root)`**. README, SKILL,
CHANGELOG, tester och den interna datakällan ligger då kvar på `main` men går
inte att läsa via domänen. `webpage`-grenens `.gitignore` släpper bara igenom
det som står i tabellen, så arbetsfiler råkar inte följa med av misstag.

## Så hänger det ihop

```
index.html                  ← sidan som publiceras (data, CSS och skript i en fil)
synk-och-version.ps1        ← kopierar datan in i index.html och höjer versionen
statisk-skript.js           ← skriptets källa; kopieras in i index.html
data/marknad-items.json     ← källan: grupper, objekt, priser och bildvägar
data/bilder/                ← bilderna sidan visar
bilder till hemsidan/       ← originalbilderna (versionshanteras inte)
test/                       ← statiskt test, webbläsartest och skärmbildsverktyg
```

En statisk sida kan inte läsa andra filer, så datan måste ligga inuti
`index.html` — i `<script id="marknad-data">` som `window.MARKNAD_DATA`.
Bilderna är vanliga filer i `data/bilder/` och länkas dit.

**Två saker ska hållas i takt för hand:**

1. `data/marknad-items.json` och datan i `index.html` ska vara identiska.
2. `statisk-skript.js` och `<script>`-blocket i `index.html` ska vara identiska.

`test/statisk.test.mjs` jämför båda och larmar om de driver isär.
`synk-och-version.ps1` sköter punkt 1 åt dig (och höjer versionen på alla
ställen); det finns inget byggskript utöver det.

## Datastrukturen

`data/marknad-items.json` har formen `{ "grupper": [ … ] }`. Varje grupp kan
ha:

| Fält | Innehåll |
|---|---|
| `id` | `g1`, `g2` … Används i adressen (`#g1`). Unikt. |
| `namn` | Gruppens rubrik. |
| `beskrivning` | En eller två meningar. Ska inledas med antalet, t.ex. "Elva föremål …", och räkna rätt. |
| `kategori` | En av sidans kategorier, t.ex. `Hem & hushåll` eller `Elektronik`. Chipsen byggs från datan. |
| `plats` | Hyllplats (arbetsmappens namn). Spåras i datan men visas inte på sidan. |
| `bild` | Kortets bild — **utan** ringar, 900×900. |
| `stor` | Gruppvyns bild — **med** ringar, 1400×1400. |
| `forbehall` | Samma text i alla grupper: `Säljs som de är.` Sidan ritar den en gång, sist i gruppen. |
| `objekt` | Lista med `{ nr, titel, pris, beskrivning }`. `nr` är 1, 2, 3 … och motsvarar ringens nummer. |

`app` och `version` på toppnivå togs bort i 3.1.0; de användes inte.

## Ändra uppgifter om ett föremål — steg för steg

Sidan läser inte JSON-filen när den visas. Uppgifterna ligger **inbakade i
`index.html`**, och `data/marknad-items.json` är källan som `test/` och
skriptet jämför mot. Därför ska en ändring alltid göras i JSON-filen först och
sedan kopieras in i sidan — annars säger testet ifrån.

**1. Öppna källan.** `data/marknad-items.json` (t.ex. i Notepad, VS Code eller
en JSON-redigerare). Varje föremål ser ut så här:

```json
{
  "nr": 3,
  "titel": "Liten dosa med blå ovansida och ljushållare",
  "pris": 40,
  "beskrivning": "Liten ask med blå ovansida, samt en liten ljushållare i metall."
}
```

**2. Ändra det du vill** — bara värdet efter kolon, behåll citattecknen och
kommatecknet:

| Vill du … | Ändra |
|---|---|
| byta pris | `"pris": 40` → `"pris": 55` (heltal, kronor, inget `kr`) |
| byta namn | `"titel"` |
| byta beskrivning | `"beskrivning"` (max 120 tecken) |
| flytta ett föremål i listan | byt plats på `nr` **och** i ringbilden |
| lägga till ett föremål | lägg till ett objekt längst sist i `objekt`, med `nr` = antalet + 1, och rita en ny ring på `*_stor.jpg` |
| ta bort ett föremål | ta bort objektet, numrera om de följande, rita om ringbilden |
| byta gruppens rubrik/text/kategori | `namn`, `beskrivning`, `kategori` på gruppen |

Reglerna testerna kräver: `nr` är 1, 2, 3 … utan luckor och i samma ordning
som listan; `pris` är ett heltal över 0; `titel` max 80 tecken; `beskrivning`
max 120 tecken; två föremål i samma grupp får inte ha samma titel. Gruppens
`beskrivning` ska börja med antalet ("Elva föremål …") och räkna rätt om du
lägger till eller tar bort något — t.ex. "Elva" → "Tio".

**3. Spara som UTF-8** (utan BOM). Öppnar du filen i Notepad: Arkiv → Spara
som → Kodning **UTF-8**.

**4. Kopiera in uppgifterna i sidan och höj versionen** med hjälp­skriptet i
mappen `Hemsidan` (skriptkörning är avstängd i datorn, därför
`-ExecutionPolicy Bypass`):

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\synk-och-version.ps1 `
    -Summary "Nytt pris på g1 nr 3" -Change "fix: g1 nr 3 kostar 55 kr"
```

Det gör tre saker: skriver in datan i `index.html` exakt som den står i
JSON-filen, höjer versionen (t.ex. 3.1.3 → 3.1.4) i `<meta name="version">`,
`version.json` och `CHANGELOG.md`, och lägger till en rad i ändringsloggen.
Vill du bara se att datan är synkad utan att höja versionen: lägg till
`-BumpaInte`.

**5. Kör testerna** (Node ligger inte på PATH, använd full sökväg):

```powershell
$node = "C:\Users\Katarina\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe"
& $node test/statisk.test.mjs        # ska sluta med "ALLA TESTER GICK IGENOM"
& $node test/interaktion.test.mjs
```

**6. Titta på sidan** genom att dubbelklicka på `index.html` och öppna gruppen
— kontrollera att priset står i listan och att rätt rad har rätt ring.

**7. Publicera** enligt avsnittet Publicera nedan: pusha `main`, synka
`webpage` och pusha den. Sidan är uppdaterad inom några minuter.

Två saker till som testet kontrollerar: texten i `beskrivning` får inte tala
om bilden ("på fotot …"), och "Säljs som de är." ska bara stå en gång per
grupp (i `forbehall`), inte i varje föremål.

## Ändra eller lägga till innehåll

- **Text och pris:** ändra i `data/marknad-items.json` **och** i datablocket i
  `index.html` — eller låt `synk-och-version.ps1` göra det (steg 4 ovan).
- **Skriptet:** ändra i `statisk-skript.js` och kopiera in exakt samma sak i
  `<script>`-blocket i `index.html`.
- **Nya bilder:** följ färdigheten **saljobjekt**
  (`.dsh/skills/saljobjekt/SKILL.md`). Kortet ska vara den rena basbilden och
  gruppvyn den med ringar. Kontrollera varje ring för hand — testerna kan inte
  se om en ring saknas eller sitter på fel föremål.

Sidans bildadresser får `?v=<version>` automatiskt (t.ex.
`grupp-silver.jpg?v=3.1.3`). Höj versionen varje gång en bild byts ut, så att
besökarnas cache inte visar den gamla bilden.

## Publicera

**Engångsinställning (gjord 2026-12-31, kräver repo-admin):** GitHub → Settings → Pages →
Build and deployment → Source: **Deploy from a branch** → Branch:
**`webpage`** / **`(root)`** → Save. Först därefter serveras bara webbfilerna.
Innan bytet serverar GitHub Pages `main`, och då går README, SKILL, datakällan
och testerna fortfarande att läsa via domänen. Kontrollera efter bytet att
`https://lassesloppisiby.se/` ger 200 och att `/README.md` ger 404.

Därefter vid varje publicering:

1. Gör ändringarna på `main`, kör testerna och bumpa versionen (se nedan).
2. Committa och pusha `main`.
3. Synka de publika filerna till `webpage` och pusha den:

```powershell
git switch webpage
git checkout main -- index.html CNAME robots.txt sitemap.xml .nojekyll data/bilder
git add -A
git commit -m "publicera v3.1.3"
git push origin webpage
git switch main
```

`webpage`-grenens `.gitignore` ser till att bara de filerna kan hamna i
committen. Om en bild tas bort från `main` måste den också tas bort på
`webpage` (`git rm data/bilder/…`); `git checkout` lägger bara till och
uppdaterar.

GitHub Pages bygger från `webpage` / `(root)` och cachar i upp till tio
minuter (`Cache-Control: max-age=600`). `no-cache`-meta-taggarna i sidhuvudet
styr inte GitHub Pages; de finns kvar från tiden då sidan öppnades lokalt.

## Versioner

Projektet följer [Semantic Versioning](https://semver.org/lang/sv/) och
[Keep a Changelog](https://keepachangelog.com/sv/1.1.0/).

Versionen ska stämma på alla ställen:

- `<meta name="version">` i `index.html`
- `version` och `artifacts.index.html` i `version.json`
- `history[0].version` i `version.json`
- senaste rubriken i `CHANGELOG.md`

`test/statisk.test.mjs` kontrollerar det. För nya versioner: lägg till en post
i `CHANGELOG.md` och i `version.json:s history` (på svenska, med å, ä och ö).
`version.json` och `CHANGELOG.md` publiceras inte på `webpage`.

## Tester

I den här miljön ligger Node inte på PATH. Använd full sökväg:

```powershell
$node = "C:\Users\Katarina\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe"
& $node test/statisk.test.mjs        # datan, HTML-strukturen, gruppvyn och filtret (simulerad DOM)
& $node test/interaktion.test.mjs    # riktig webbläsare: fokus, Tab, svep, pilar, historik
& $node test/granska.mjs             # skärmbilder i test/_skarm/
```

Alternativt lägger du till Node-katalogen i `PATH` för sessionen.
`interaktion.test.mjs` och `granska.mjs` kräver Chrome eller Edge (sökväg kan
sättas med `CHROME`). Skärmbilderna är arbetsmaterial och versionshanteras
inte: granska dem i 320–1920 px, grupp 1 och 2, ljust och mörkt läge, före
publicering. Läs gärna `test/granska.mjs` innan du ändrar UI.

## Filer

| Fil | Roll |
|---|---|
| `index.html` | Sidan: data, CSS och skript i en fil. Publiceras. |
| `synk-och-version.ps1` | Kopierar JSON-datan in i sidan och höjer versionen. Publiceras inte. |
| `statisk-skript.js` | Skriptets källa. Publiceras inte (ligger inbäddat i sidan). |
| `data/marknad-items.json` | Källan till grupper, objekt och priser. Publiceras inte. |
| `data/bilder/` | Bilderna sidan visar. Publiceras. |
| `CNAME` | Domänen för GitHub Pages. |
| `robots.txt`, `sitemap.xml` | Enkelt sökstöd. Publiceras. |
| `test/statisk.test.mjs` | Statiska kontroller i simulerad DOM. |
| `test/interaktion.test.mjs` | Webbläsartest via CDP. |
| `test/granska.mjs` | Skärmbilder för visuell granskning. |
| `version.json`, `CHANGELOG.md` | Versionsinformation (publiceras inte). |
| `.dsh/skills/saljobjekt/` | Färdigheten för att lägga upp nya grupper. |
| `bilder till hemsidan/` | Originalbilder och anteckningar (versionshanteras inte). |

## Kända gränser

- Sidan kräver JavaScript för att visa grupper och priser. Utan JavaScript
  visas ett meddelande om det.
- Ringarnas numrering kan inte verifieras maskinellt — bilderna är rasterfiler.
  Kontrollera för hand vid varje bildbyte.
- Det finns ännu ingen kontaktväg eller "såld"-markering på sidan. Det är ett
  produktbeslut, inte ett fel.
