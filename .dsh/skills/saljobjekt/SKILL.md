---
name: saljobjekt
description: Hjälper användaren att sälja saker på den lokala sidan marknad.html. Tolkar uppladdade bilder, grupperar bilder som hör till samma föremål, fyller i titel/pris/kategori/beskrivning, sätter hyllplats från mappnamnet, visar en förhandsvisning och sparar till sidan först efter godkännande.
whenToUse: När användaren laddar upp bilder på saker hon vill sälja, har en mapp med föremålsbilder, eller vill lägga upp/fylla i varor på marknadsplatsen.
---

# Säljobjekt — från bildmapp till varor på sidan

Användaren fotograferar saker hon vill sälja och lägger bilderna i en mapp. Mappens **namn är hyllplatsen** i förrådet. Den här färdigheten gör om bilderna till färdiga varor på `marknad.html`.

## Arbetsflöde

Gör stegen i ordning. **Spara aldrig till sidan utan att användaren först godkänt förhandsvisningen.**

Orden här betyder så här:

- **"Spara till sidan"** = skriv varorna till `marknad.html` så att de finns kvar.
  Inget skickas någonstans; det finns ingen server och ingen annan ser sidan.
  Använd det ordet mot användaren. Säg inte "publicera".
- **Skriptfilerna** heter `publish.mjs` och `generera.mjs`; de behåller sina namn.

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
- **kategori** — exakt en av: `Hem & hushåll`, `Kläder`, `Trädgård`, `Verktyg`.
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

När användaren godkänt, kör publiceringsskriptet:

```
node .dsh/skills/saljobjekt/scripts/publish.mjs <mapp> <json-fil>
```

JSON-formatet (en post per föremål):

```json
{
  "plats": "test 1",
  "objekt": [
    {
      "titel": "Fiskars Essential knivblock med 5 knivar",
      "pris": 249,
      "kategori": "Hem & hushåll",
      "beskrivning": "...",
      "bilder": ["20261229_094235[2].jpg", "20261229_094242[1].jpg"]
    }
  ]
}
```

Skriptet:

- krymper bilderna till max 1200 px JPEG, precis som sidan själv gör,
- lägger objekten i `data/marknad-items.json`, som **är** filen sidan läser,
- sätter **hyllplatsen** från mappnamnet (både på varan och i sidans `locs`),
- kontrollerar att kategori och hyllplats stämmer med sidans regler,
- bäddar automatiskt in listan i `marknad.html` via `generera.mjs`, så att varorna
  syns även när sidan öppnas direkt från disken (`file://`, där webbläsaren ofta
  förbjuder läsning av andra filer),
- rapporterar när det är klart.

Säg att användaren ska **ladda om sidan** (`Ctrl + F5`) för att se varorna.

## Om något går fel

| Symptom | Åtgärd |
|---|---|
| "okänd kategori" | Använd exakt `Hem & hushåll`, `Kläder`, `Trädgård` eller `Verktyg` |
| "bilden finns inte i mappen" | Kontrollera filnamnet, inklusive hakparenteser som `[1]` |
| Varorna syns inte på sidan | Kör `node .dsh/skills/saljobjekt/scripts/generera.mjs` och ladda om |
| Ingen hyllplats visas | Kör publiceringen igen — äldre versioner satte inte `locs` |
| Tom bild (0 byte) | Bilden kan inte användas; be användaren kopiera om den |

För att bara uppdatera sidan utan att lägga till nya varor:

```
node .dsh/skills/saljobjekt/scripts/generera.mjs
```

## Sidans regler

- Rubriken "Varor till salu" och kategorifiltren finns ovanför listan.
- Bilderna krymps i webbläsaren vid manuell uppladdning; via skriptet sparas filen som den är (max 1200 px gäller för manuella uppladdningar).
- Varor med `status: "sold"` visas med etiketten "Såld".

## Så hänger det ihop med sidan

`marknad.html` (v1.2.0 och senare) läser i den här ordningen:

1. `data/marknad-items.json` — redigerbar fil i mappen, om den finns,
2. annars webbläsarens `localStorage`.

Därför räcker det att skriva filen; inget behöver klickas i webbläsaren. Skriptet bevarar allt som redan ligger i filen och lägger till de nya varorna.

## Viktigt

- **Spara inte till sidan utan godkännande.** Steg 3 är ett krav, inte en rekommendation.
- **Ändra inte sidan** (`marknad.html`) som en del av publiceringen.
- Om en bild är suddig eller otydlig, säg det och föreslå att användaren fotar om — hitta inte på detaljer.
- Allt som står på sidan ska vara på svenska.
- Kör `node test/marknad.test.mjs marknad.html` efter ändringar i sidan, men färdigheten i sig rör inte sidan.
