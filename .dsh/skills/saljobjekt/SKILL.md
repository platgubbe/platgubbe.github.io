---
name: saljobjekt
description: Hjälper användaren att sälja saker på den statiska sidan index.html. Tolkar uppladdade bilder, grupperar bilder som hör till samma föremål, fyller i titel/pris/kategori/beskrivning, sätter hyllplats från mappnamnet, visar en förhandsvisning och sparar till sidan först efter godkännande.
whenToUse: När användaren laddar upp bilder på saker hon vill sälja, har en mapp med föremålsbilder, eller vill lägga upp/fylla i varor på sidan.
---

# Säljobjekt — från bildmapp till varor på sidan

Användaren fotograferar saker hon vill sälja och lägger bilderna i en mapp. Mappens **namn är hyllplatsen** i förrådet. Den här färdigheten gör om bilderna till färdiga varor på `index.html`.

## Arbetsflöde

Gör stegen i ordning. **Spara aldrig till sidan utan att användaren först godkänt förhandsvisningen.**

Orden här betyder så här:

- **"Spara till sidan"** = lägg in varorna i `index.html` så att de finns kvar.
  Inget skickas någonstans; det finns ingen server och ingen annan ser sidan.
  Använd det ordet mot användaren. Säg inte "publicera".
- **Sidan är en enda fil.** Det finns inget publiceringsskript: datan ligger inbäddad
  i `index.html` i `<script id="marknad-data">` som `window.MARKNAD_DATA`.
- **Källan** till datan är `data/marknad-items.json`. Där finns varje varas
  `bild` (väg till originalbilden) och `oval` (koordinaterna för den röda ringen
  på fotot). `index.html` är den färdiga kopian med `bild: "data/bilder/<id>-<kortnamn>.jpg"`.
- **Bilderna** som sidan visar ligger i `data/bilder/`, en fil per vara.

### 0. Hitta mappen

Fråga vilken mapp bilderna ligger i om det inte framgår. Standard: `C:\Users\Katarina\Desktop\Hemsidan\` eller under `Pictures\sälja på hemsida\`.

Läs mappnamnet — det blir **exakt** hyllplatsen (t.ex. `test 1`, `Förråd A, hylla 3`).

Kontrollera att bilderna inte är 0 byte. Tomma filer går inte att tolka; säg det till användaren i stället för att gissa.

### 1. Tolka bilderna och gruppera dem

Läs igenom **alla** bilder i mappen med `read_image` innan du bestämmer något.

Bilder som hör till samma föremål känns igen på:

- **Motiv** — samma sak, olika vinkel, framsida/baksida, förpackning och innehåll.
- **Tid** — filnamnen är ofta tidsstämplar (`20261229_094235.jpg`). Bilder tagna inom några minuter hör ofta ihop; ett hopp på >10 minuter tyder på nytt föremål.
- **Bakgrund/plats** — samma underlag (t.ex. samma matta) i följd.

Vanliga fall:

- **En bild = ett föremål** är det vanligaste.
- **Flera bilder = ett föremål** när det gäller t.ex. en kartong tagen framifrån och bakifrån.
- **En bild med flera saker** — fråga användaren hur hon vill dela upp dem. Föreslå en uppdelning men gissa inte.

Skriv upp grupperingen tydligt: vilka filer hör ihop och varför.

### 2. Fyll i fälten

För varje grupp, ta fram:

- **titel** — max 80 tecken. Konkret och säljande, med märke om det syns (t.ex. "Fiskars Essential knivblock med 5 knivar"). Gissa aldrig märke som inte syns på bilden.
- **pris** — heltal svenska kronor. Rimligt begagnatpris. Utgå från nypris om det går att uppskatta, skick och efterfrågan. Säg att det är ett **förslag**.
- **kategori** — exakt en av: `Hem & hushåll`, `Kläder`, `Trädgård`, `Verktyg`, `Elektronik`.
- **beskrivning** — **saklig**, 1–3 meningar. Beskriv **bara själva föremålet**: vad det är, material, färg, form, antal, skick, om förpackningen är oöppnad, synliga märken eller brister. Max 1000 tecken.
- **plats** — mappens namn, ordagrant.

Ljug inte ihop specifikationer. Ser du inte måtten, skriv inte måtten.

### Det här ska inte stå i beskrivningen

Användaren vill ha torr, saklig beskrivning av föremålet. Undvik alla säljande tillägg:

- **Användningsförslag** — "Passar som serveringsfat eller prydnad", "perfekt inför grillsäsongen", "fin som sockerskål", "ett prydligt set att ge bort".
- **Värdeomdömen** — "ett fynd", "i fint skick", "betydligt högre nypris", "klassisk modell".
- **Subjektiva adjektiv** — "vacker", "elegant", "fin", "prydlig", "varmt sken".
- **Uppmaningar** — "för dig som…", "ta chansen".

Det som **ska** stå: vad saken är, material, färg/form, antal, skick och förbehåll.

Exempel på skillnaden:

| Undvik | Skriv |
|---|---|
| "Fat i silverfärgad metall med lock som har reliefdekor. **Passar som serveringsfat eller prydnad.** Patina förekommer. Säljs som den är." | "Fat i silverfärgad metall med lock som har reliefdekor. Patina förekommer. Säljs som den är." |
| "Två ljusstakar i mässing på fot. **Ger ett varmt sken till bordet.** Patina förekommer." | "Två ljusstakar i mässing på fot. Patina förekommer." |
| "**Oöppnad** grillbestick, 12 delar. **Perfekt inför grillsäsongen.**" | "Grillbestick i 12 delar, oöppnad förpackning." |

Rubriken får fortfarande vara konkret och säljande — det är **beskrivningen** som ska vara saklig.

### Bara det som faktiskt syns — i varan, aldrig om fotot

Det här är det vanligaste felet: att fylla på med det man *tror* sig läsa på en förpackning eller känna igen. Det får inte stå med om det inte går att styrka.

**Men rättelsen är inte att kommentera fotografiet.** Beskrivningen beskriver **varan**, för en köpare — aldrig vad som är svårt att se på en bild. Ett förbehåll räcker: "Säljs som den är." Det man inte vet lämnas **osagt**.

| Skriv inte | Skriv i stället |
|---|---|
| Märke som inte går att läsa ("Salton") | Utelämna märket |
| Antal delar som inte går att räkna ("12 delar") | Utelämna antalet |
| Funktion som är en gissning ("såssnipa", "sockerskål", "ljusstake") | Formen: "rund skål med handtag", "föremål med skålform och fot" |
| Material som inte går att fastställa ("mässing", "silver") | "mässingsfärgad metall", "silvrig metall" |
| Detalj som inte syns ("med lock", "räfflad", "reliefdekor") | Bara det som syns: "upphöjd mönstrad kant" |
| "Patina förekommer" (luddigt) | Konkret iakttagelse: "Metallen är mörk och oxiderad i partier" |

### Aldrig fotokommentarer

Det här är ett **kategorifel**: texten blir skriven för en åskådare av bilden i stället för för en köpare av varan. Den ska säga vad som **är** — inte vad som är otydligt, svårt att se eller omöjligt att avgöra.

| Skriv aldrig | Varför det är fel |
|---|---|
| "Text på asken är inte läsbar på fotot" | Handlar om fotografiet, inte varan |
| "Antal delar kan inte utläsas på fotot" | D:o — säger inget om varan |
| "Funktionen är inte säkert fastställd utifrån fotot" | D:o — en köpare vill veta vad det är |
| "Syns inte på bilden", "går inte att se" | D:o |

Orden "foto", "bild", "kan inte utläsas" och "inte läsbar" ska **inte förekomma** i en beskrivning. Behöver du ett förbehåll skriver du "Säljs som den är" — punkt.

Regeln i en rad: **beskriv varan, inte bilden av den.**

### 3. Förhandsvisa och fråga

Visa en tabell med allt du tänker skriva. Så här:

```
Mapp: test 1  →  hyllplats: "test 1"

1. Fiskars Essential knivblock med 5 knivar
   Pris: 249 kr | Kategori: Hem & hushåll
   Bilder: 20261229_094235[2].jpg, 20261229_094242[1].jpg
   Beskrivning: Oöppnad förpackning med knivblock i vitt utförande och
   fem svarta knivar. Kartongen anger "Knife block with 5 knives".

2. Miniväxthus i glas med svart metallram
   ...
```

Skriv också ut en **kortfattad motivering** till varje gruppering, och fråga särskilt om det du är osäker på:

- Ska något föremål delas upp eller slås ihop?
- Känns priset rimligt?
- Är kategorin rätt?

Fråga **en gång** och vänta på svar. Ändra det användaren säger och visa den uppdaterade tabellen bara om något faktiskt ändrades.

### 4. Spara till sidan

När användaren godkänt ska **två** saker göras. Det finns inget skript som gör det
åt dig — gör det för hand och kontrollera resultatet.

**a) Bildfilen.** Bestäm först varans `id` (se posten nedan), sedan kortnamnet.

Filnamnet är **`<varans id>-<kortnamn>.jpg`**, t.ex.:

```
data/bilder/i1798560800614-bricka.jpg
```

- `id` först: unikt, ändras aldrig, kan inte kollidera.
- Kortnamnet efter: `a-z`, `0-9` och `_` — inga å, ä, ö eller mellanslag.
  Så att en människa ser vad bilden föreställer.
- Flera bilder på samma vara: löpnummer sist,
  `...-bricka-1.jpg`, `...-bricka-2.jpg`.

Krymp till max 1200 px JPEG.

**b) Posten.** Lägg in en ny post i listan i `index.html`, i
`<script id="marknad-data">` → `window.MARKNAD_DATA` → `items`:

```json
{
  "id": "i<unikt tal>",
  "title": "Fiskars Essential knivblock med 5 knivar",
  "price": 249,
  "description": "...",
  "category": "Hem & hushåll",
  "status": "active",
  "ts": <tal>,
  "bilder": ["i1798560800700-knivblock.jpg"],
  "bild": "data/bilder/i1798560800700-knivblock.jpg",
  "stor": "data/bilder/stor/grupp-<gruppnamn>_stor.jpg",
  "oval": { "cx": 300, "cy": 400, "rx": 90, "ry": 70 }
}
```

Fälten:

- **`bild`** — vägen till bilden sidan visar, `<id>-<kortnamn>.jpg` i `data/bilder/`.
- **`bilder`** — samma filnamn, som lista. En vara kan ha flera bilder.
- **`stor`** — **krävs**. Vägen till gruppens förstoring utan ringar, i
  `data/bilder/stor/`. Utan den blir bilden inte klickbar och förstoringen
  saknas. **Alla varor som hör till samma foto måste ha samma `stor`** — annars
  visas fel bild när man klickar.
- **`oval`** — ringens koordinater i den 900 pixlar stora bilden. Bilden ritas om
  utifrån dessa, så de måste stämma med basfotot.

**En basbild per grupp.** Alla varor som fotograferades tillsammans ska byggas
från **samma** foto. Blanda aldrig två foton i samma serie — då ser bilderna i
listan olika ut och det blir svårt att känna igen sig.

Uppdatera också `data/marknad-items.json` med samma post — den är källan.

**c) Kontrollera.** Kör testet och säg att användaren ska ladda om (`Ctrl + F5`):

```
node test/statisk.test.mjs
```

Sidan läser sitt data **inbäddat** i `index.html`. Den läser inte `data/`-mappen
och inte `localStorage` — det fungerar inte från `file://` och är därför borttaget.

## Om något går fel

| Symptom | Åtgärd |
|---|---|
| "okänd kategori" | Använd exakt `Hem & hushåll`, `Kläder`, `Trädgård`, `Verktyg` eller `Elektronik` |
| "bilden finns inte i mappen" | Kontrollera filnamnet, inklusive hakparenteser som `[1]` |
| Varorna syns inte på sidan | Kontrollera att posten ligger i `window.MARKNAD_DATA` i `index.html` och att `bild` stämmer |
| Bilden syns inte | Kontrollera att filen finns i `data/bilder/` och att `bild` skriver `data/bilder/<id>-<kortnamn>.jpg` |
| Tom bild (0 byte) | Bilden kan inte användas; be användaren kopiera om den |

## Sidans regler

- Rubriken "Varor till salu" och kategorifiltren finns ovanför listan.
- Varor med `status: "sold"` visas med etiketten "Såld".
- I detaljvyn kan man bläddra mellan varorna med **◀ Föregående** och **Nästa ▶**;
  räknaren visar t.ex. "3 av 11". **Piltangenterna** vänster och höger gör samma
  sak, och **Escape** stänger detaljvyn.

## Så hänger det ihop med sidan

`index.html` är hela sidan: HTML, CSS, datan och skriptet i samma fil. Den läser
**bara** sin egen inbäddade `window.MARKNAD_DATA` — därför fungerar sidan även när
den öppnas direkt från disken (`file://`).

`data/marknad-items.json` är **källan**: den har originalbildernas vägar och
ovalernas koordinater, och används när man lägger till eller rättar en vara.

`statisk-skript.js` är skriptet i läsbar form. Om du ändrar skriptet ska samma
ändring göras i `<script>`-blocket i `index.html` — testet kontrollerar inte att
de är identiska, så håll dem i takt för hand.

## Viktigt

- **Spara inte till sidan utan godkännande.** Steg 3 är ett krav, inte en rekommendation.
- Om en bild är suddig eller otydlig, säg det och föreslå att användaren fotar om — hitta inte på detaljer.
- Allt som står på sidan ska vara på svenska.
- Kör `node test/statisk.test.mjs` efter ändringar i sidan.
- Lägg aldrig in base64-bilder i `index.html` — sidan ska visa bilder från `data/bilder/`. Välj i stället att **lägga undan och fråga** när du är osäker.
