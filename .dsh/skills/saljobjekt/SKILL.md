---
name: saljobjekt
description: Hjälper användaren att sälja saker på den statiska sidan index.html. Frågar först om flera bilder ska bli kollage, använder sedan bildanalysverktyget image_analyze_or_detect för att identifiera och ringa in föremål med .md-beskrivningar, fyller i titel/pris per föremål, visar förhandsvisning och sparar först efter godkännande.
whenToUse: När användaren laddar upp bilder på saker hon vill sälja, har en mapp med föremålsbilder, eller vill lägga upp en ny grupp på sidan.
---

# Säljobjekt — från bild till grupp på sidan

Användaren fotograferar flera saker **tillsammans** på ett bord. Den här
färdigheten gör om fotot till en **grupp** på sidan: en bild där varje föremål är
inringat och numrerat, och en lista med namn, beskrivning och pris per föremål.

Läs också `README.md`: där står hur data, skript, versioner och publicering
hänger ihop.

## Så ser sidan ut

**Startsidan** visar ett kort per grupp — fotot **utan ringar**, gruppens namn
och antalet föremål. Gruppens beskrivning visas först i gruppvyn.

**Gruppvyn** öppnas när man klickar på ett kort. Där visas fotot **med ringarna**
och listan över föremålen till höger. Numren i listan är samma nummer som
ringarna i bilden.

## Arbetsflöde

Gör stegen i ordning. **Spara aldrig till sidan utan att användaren först
godkänt.**

### 0. Hitta mappen

Fråga vilken mapp bilderna ligger i om det inte framgår. Standard:
`C:\Users\Katarina\Desktop\Hemsidan\bilder till hemsidan\<mappnamn>\`.

Mappens namn är **hyllplatsen**, sparat som `plats` (visas inte på sidan).

Kontrollera att bilderna inte är 0 byte. Tomma filer går inte att tolka — säg det
till användaren i stället för att gissa.

### 1. Fråga om kollage — och identifiera/inringa med bildanalysverktyget

**Fråga först om kollage.** Om mappen innehåller flera bilder: fråga användaren
om de vill slå ihop dem till ett kollage innan du analyserar. Om ja: lägg
bilderna i en gemensam bild (t.ex. sida vid sida med Python + Pillow) och
behandla kollaget som ett foto/en grupp. Om nej: varje foto blir en egen grupp.

**Använd sedan verktyget `image_analyze_or_detect`** (från den lokala pluginen
`@local/cimage-studio`) på varje foto innan du skriver listan:

```
image_analyze_or_detect({ image: "<absolut sökväg>", targets: "Alla föremål, ett per objekt" })
```

- `targets` kan utelämnas; då identifieras de mest framträdande föremålen.
- Verktyget ritar **röda numrerade ovaler** (1, 2, 3 …) runt föremålen, i en
  lös, handritad stil.
- Det sparar två filer och returnerar sökvägarna till dem:
  - `annotate-<tid>-<slump>.jpg` — bilden med ringarna.
  - `annotate-<tid>-<slump>.md` — svensk beskrivning med en rad per nummer:
    objekt, plats och beskrivning.
  Standardmapp är `C:\Users\Katarina\TEST\cimage-output\`.

**Läs `.md`-filen och använd den som första utkast** till gruppens `objekt` och
`beskrivning`. Numren i `.md` är samma nummer som ringarna i bilden och ska bli
`nr` i datan. Läs också bilden själv med `read_image` och kontrollera att varje
ring finns och sitter på rätt föremål — verktygets text och ringar är förslag,
inte facit. Skriv sedan om titlar och beskrivningar enligt reglerna nedan.

Om verktyget inte är tillgängligt eller saknar OpenRouter-nyckel
(`CIMAGE_NO_CREDENTIAL`): säg det till användaren. Rita då inte egna ringar utan
att först visa och få godkännande — eller be användaren ge en färdig bild.

Avgör sedan: **ett foto = en grupp**. En bild med flera föremål blir en grupp med
en rad per föremål; en enskild sak blir en grupp med en rad.

### 2. Fyll i fälten

För varje **grupp**:

- **namn** — kort, t.ex. "Silver, mässing och bestick".
- **beskrivning** — en mening om vad bilden innehåller sammanlagt.
  **Antalet ska stämma exakt med antalet objekt.** Räknar du upp delarna
  ("sex telefoner, två telefonjack …") måste varje del stämma med listan.
  Testet kontrollerar totalen och de namngivna delarna (t.ex. "sex telefoner"
  och "två telefonjack").
- **kategori** — exakt en av: `Hem & hushåll`, `Kläder`, `Trädgård`, `Verktyg`,
  `Elektronik`.
- **plats** — mappens namn, ordagrant.
- **forbehall** — exakt `Säljs som de är.` på alla grupper. Sidan ritar den en
  gång, sist i gruppen.

För varje **föremål** i gruppen:

- **titel** — max 80 tecken. Konkret: vad det är, material, antal.
- **pris** — heltal svenska kronor. Rimligt begagnatpris. Säg att det är ett
  **förslag**.
- **beskrivning** — en kort mening (max ca 120 tecken).

### Det som inte ska stå

- **"Säljs som de är." i varje post.** Det står **en gång**, längst ner i
  gruppen, och ritas av sidan. Skriv det inte i objekten.
- **Säljande tillägg** — "ett fynd", "perfekt inför…", "vacker", "prydlig".
- **Fotokommentarer** — "syns inte på bilden", "kan inte utläsas". Orden "foto",
  "bild", "kan inte utläsas" ska inte förekomma i en beskrivning.
- **Förpackningen i stället för varan.** Beskriv **föremålet**, inte etiketten
  eller kartongen. "Gul etikett märkt GRILLBESTICK" säger ingenting — skriv
  "Grillbestick i 12 delar, oöppnad förpackning" om det är säkert att den är
  oöppnad.
- **Saker du inte kan se.** Gissa inte mått, märken, funktion eller "oöppnad".

Regeln i en rad: **beskriv varan, inte bilden av den.**

### 3. Bilderna och ringarna

Sidan behöver **två** bilder per grupp:

- `data/bilder/grupp-<kortnamn>.jpg` — **utan** ringar, **900×900 px**. Används
  på kortet på startsidan.
- `data/bilder/grupp-<kortnamn>_stor.jpg` — samma foto **med** numrerade röda
  ringar, **1400×1400 px**. Används i gruppvyn och i förstoringen.

Utgå från `image_analyze_or_detect`-resultatet:

- Den annoterade bilden (`annotate-….jpg`) är underlag för `stor`. Skala/kvadrera
  den till 1400×1400 px.
- `bild` ska vara **samma foto utan ringar**, 900×900: använd originalfotot (eller
  användarens rena basbild), inte den annoterade bilden.
- Kopiera in dem i `data/bilder/` med namnen ovan.

Har användaren redan gett en färdig ringbild (t.ex. en Gemini-mall) får den
användas i stället — men kontrollera allt nedan.

**Innan bilderna sparas — kontrollera för hand:**

- [ ] Räkna ringarna i den stora bilden: **exakt en per objekt**, och inga
      dubbletter. Antalet ska vara lika med antalet rader i listan.
- [ ] Läs varje ringnummer och jämför med titeln på samma nummer i listan.
      Numreringen ska gå i samma ordning i bild och lista.
- [ ] Kontrollera att **kortbilden är ren** — inga ringar eller siffror.
- [ ] Kontrollera att de två bilderna är **samma foto** (samma beskärning och
      innehåll; bara ringarna skiljer).
- [ ] Kontrollera måtten: 900×900 respektive 1400×1400 px. Sidan sätter dessa
      mått som attribut, så fel mått ger fel proportioner.

**Det här kontrolleras inte av testerna.** Ringarna är inbrända i rasterbilder,
så ett test kan inte se om en ring saknas eller sitter fel. En saknad ring har
hänt (3.0.2), och den tidigare granskningen missade den. Fråga användaren om en
ring saknas eller sitter fel — rita inte dit en egen utan att visa först.

### 4. Förhandsvisa och fråga

Visa en tabell: gruppens namn, antal föremål, och en rad per föremål med nummer,
titel och pris. Fråga särskilt om:

- Är uppdelningen rätt — ska något slås ihop eller delas?
- Känns priserna rimliga?
- Är kategorin rätt?

Fråga **en gång** och vänta på svar.

### 5. Spara till sidan

När användaren godkänt ska **flera** saker göras — det finns inget skript som gör
det åt dig.

**a) Bilderna** enligt steg 3, i `data/bilder/`.

**b) Posten** i `data/marknad-items.json` under `grupper`, och **samma data** i
`<script id="marknad-data">` → `window.MARKNAD_DATA` i `index.html`:

```json
{
  "id": "g3",
  "namn": "Gruppens namn",
  "kategori": "Hem & hushåll",
  "beskrivning": "Elva föremål i silver och mässing: …",
  "bild": "data/bilder/grupp-namn.jpg",
  "stor": "data/bilder/grupp-namn_stor.jpg",
  "forbehall": "Säljs som de är.",
  "plats": "mappens namn",
  "objekt": [
    { "nr": 1, "titel": "…", "pris": 150, "beskrivning": "…" }
  ]
}
```

Fälten:

- **`id`** — `g3`, `g4` … unikt. Används i adressen (`#g3`).
- **`bild`** — kortet på startsidan. **Utan** ringar, 900×900.
- **`stor`** — gruppvyn. **Med** ringar, 1400×1400. Klick visar fullskärm.
- **`nr`** — måste vara 1, 2, 3 … och motsvara ringens nummer i bilden.
- **`forbehall`** — `Säljs som de är.` på alla grupper. Ritas en gång, efter listan.

**c) Versionen.** Höj versionen och skriv in den i `<meta name="version">` i
`index.html`, i `version.json` (`version`, `artifacts.index.html` och
`history[0]`) samt som ny rubrik i `CHANGELOG.md`. Ny grupp är MINOR
(`3.1.3 → 3.2.0`), rättelse är PATCH. Se `README.md`.

**d) Kontrollera:**

```powershell
$node = "C:\Users\Katarina\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe"
& $node test/statisk.test.mjs       # data, HTML, alla grupper, filter
& $node test/interaktion.test.mjs   # riktig webbläsare: tangentbord, svep, historik
& $node test/granska.mjs            # skärmbilder — granska dem i flera bredder
```

Node ligger inte på PATH i den här miljön; använd full sökväg som ovan.

Granska skärmbilderna i `test/_skarm/` visuellt: 320–1920 px, grupp 1 och 2,
ljust och mörkt läge, före publicering. Ta en riktad granskning av ändringen
innan den publiceras.

**e) Publicera.** Sidan publiceras från grenen **`webpage`**, inte från `main`.
Uppdatera `webpage` enligt `README.md` → Publicera, och verifiera sedan den
live-adressen. Säg till användaren att ladda om (`Ctrl + F5`); GitHub Pages
cachar i upp till tio minuter.

## Om något går fel

| Symptom | Åtgärd |
|---|---|
| `image_analyze_or_detect` saknas eller ger `CIMAGE_NO_CREDENTIAL` | Säg till användaren att den lokala pluginen `@local/cimage-studio` och dess OpenRouter-nyckel behövs. Rita inte egna ringar utan godkännande. |
| Numren i listan stämmer inte med bilden | Kör om `image_analyze_or_detect` eller rätta numreringen; fråga användaren om en ny bild — rita inte själv utan godkännande. |
| En ring saknas | Samma som ovan. Kontrollera antalet ringar mot antalet objekt. |
| Flera foton ska bli en grupp | Fråga användaren om de vill göra ett kollage först och använd kollaget som underlag. |
| Kortet visar ringar | `bild` ska vara versionen **utan** ringar. |
| Gruppvyn visar inga ringar | `stor` ska vara versionen **med** ringar. |
| "Inga grupper i den här kategorin" | Kategorin måste vara en av kategorierna i datan. |
| Antalet i beskrivningen stämmer inte | Beskrivningen måste räkna samma antal som `objekt`, både totalen och delarna. |
| Sidan visar gammal bild efter byte | Höj versionen så att bildadressen får nytt `?v=`; cachen är tio minuter. |
| `statisk.test.mjs` säger att datan eller skriptet skiljer sig | Kopiera in samma innehåll i `index.html` som i JSON-filen respektive `statisk-skript.js`. |
| Ändringen syns inte live | Sidan publiceras från `webpage`, inte `main`. Se README → Publicera. |

## Sidans regler

- Startsidan visar grupper som kort, med kategorichips ovanför. Chipsen har
  `aria-pressed` och filtret styr både kort, räknare och pilar.
- I gruppvyn byter **piltangenterna** och **svep** grupp inom det aktiva filtret.
  **Escape** stänger förstoringen först och sedan gruppvyn. Svep gör inget medan
  förstoringen är öppen.
- En grupp har en egen adress: `#g1`, `#g2` … Bakåt/Framåt fungerar, och en
  grupp kan länkas direkt. Förstoringen har ett eget historiksteg.
- Klick på bilden visar den i fullskärm. Där är bakgrunden `inert` och
  tangentbordsfokus stannar i dialogen.
- Allt som står på sidan ska vara på svenska.
- Kör `node test/statisk.test.mjs` och `node test/interaktion.test.mjs` efter
  ändringar.
