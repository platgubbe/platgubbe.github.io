---
name: saljobjekt
description: Hjälper användaren att sälja saker på den statiska sidan index.html. Tolkar bilder av en grupp föremål, delar upp dem, fyller i titel/pris/beskrivning per föremål, visar en förhandsvisning och sparar till sidan först efter godkännande.
whenToUse: När användaren laddar upp bilder på saker hon vill sälja, har en mapp med föremålsbilder, eller vill lägga upp en ny grupp på sidan.
---

# Säljobjekt — från bild till grupp på sidan

Användaren fotograferar flera saker **tillsammans** på ett bord. Den här
färdigheten gör om fotot till en **grupp** på sidan: en bild där varje föremål är
inringat och numrerat, och en lista med namn, beskrivning och pris per föremål.

## Så ser sidan ut

**Startsidan** visar ett kort per grupp — fotot **utan ringar** och en kort
beskrivning av vad bilden innehåller.

**Gruppvyn** öppnas när man klickar på ett kort. Där visas fotot **med ringarna**
och listan över föremålen till höger.

## Arbetsflöde

Gör stegen i ordning. **Spara aldrig till sidan utan att användaren först
godkänt.**

### 0. Hitta mappen

Fråga vilken mapp bilderna ligger i om det inte framgår. Standard:
`C:\Users\Katarina\Desktop\Hemsidan\bilder till hemsidan\<mappnamn>\`.

Mappens namn är **hyllplatsen**, sparat som `plats`.

Kontrollera att bilderna inte är 0 byte. Tomma filer går inte att tolka — säg det
till användaren i stället för att gissa.

### 1. Tolka fotot och gruppera

Läs **alla** bilder i mappen med `read_image` innan du bestämmer något.

Ett foto kan gälla flera föremål. Ett annat foto kan vara en annan grupp — varje
**foto blir en egen grupp** på sidan, inte en vara per föremål.

Avgör om en bild är:
- **en grupp** med flera föremål (det vanliga) — då blir varje föremål en rad i
  listan,
- **en enskild sak** — då blir gruppen en rad.

Skriv upp vilka föremål du ser i varje bild.

### 2. Fyll i fälten

För varje **grupp**:

- **namn** — kort, t.ex. "Silver, mässing och bestick".
- **beskrivning** — en mening om vad bilden innehåller sammanlagt.
  **Antalet ska stämma exakt med antalet objekt.**
- **kategori** — exakt en av: `Hem & hushåll`, `Kläder`, `Trädgård`, `Verktyg`,
  `Elektronik`.
- **plats** — mappens namn, ordagrant.

För varje **föremål** i gruppen:

- **titel** — max 80 tecken. Konkret: vad det är, material, antal.
- **pris** — heltal svenska kronor. Rimligt begagnatpris. Säg att det är ett
  **förslag**.
- **beskrivning** — en kort mening (max ca 120 tecken).

### Det som inte ska stå

- **"Säljs som den är" i varje post.** Det står **en gång**, längst ner i gruppen,
  och ritas av sidan. Skriv det inte i objekten.
- **Säljande tillägg** — "ett fynd", "perfekt inför…", "vacker", "prydlig".
- **Fotokommentarer** — "syns inte på bilden", "kan inte utläsas". Orden "foto",
  "bild", "kan inte utläsas" ska inte förekomma i en beskrivning.
- **Förpackningen i stället för varan.** Beskriv **föremålet**, inte etiketten
  eller kartongen. "Gul etikett märkt GRILLBESTICK" säger ingenting — skriv
  "Grillbestick i 12 delar, oöppnad förpackning".
- **Saker du inte kan se.** Gissa inte mått, märken eller funktion.

Regeln i en rad: **beskriv varan, inte bilden av den.**

### 3. Rita ringarna

Bilden måste ha **en numrerad röd ring per föremål**, i samma ordning som listan.

Rita på fotot med Python + Pillow:

```python
from PIL import Image, ImageDraw
im = Image.open(kalla).convert("RGB")
d = ImageDraw.Draw(im)
# oval = (cx, cy, rx, ry) i bildens egna pixlar
d.ellipse([cx-rx, cy-ry, cx+rx, cy+ry], outline=(200,20,20), width=8)
```

Numrera också, med en vit siffra på röd botten, så att listan och bilden hänger
ihop.

Spara två versioner:
- `data/bilder/grupp-<namn>.jpg` — **utan** ringar, till kortet på startsidan.
- `data/bilder/grupp-<namn>_stor.jpg` — **med** ringar, till gruppvyn.

Båda i 900 respektive 1400 px.

### 4. Förhandsvisa och fråga

Visa en tabell: gruppens namn, antal föremål, och en rad per föremål med nummer,
titel och pris. Fråga särskilt om:

- Är uppdelningen rätt — ska något slås ihop eller delas?
- Känns priserna rimliga?
- Är kategorin rätt?

Fråga **en gång** och vänta på svar.

### 5. Spara till sidan

När användaren godkänt ska **två** saker göras — det finns inget skript som gör
det åt dig.

**a) Bilderna** enligt steg 3, i `data/bilder/`.

**b) Posten** i `data/marknad-items.json`, under `grupper`, och samma data i
`<script id="marknad-data">` → `window.MARKNAD_DATA` i `index.html`:

```json
{
  "id": "g3",
  "namn": "Gruppens namn",
  "kategori": "Hem & hushåll",
  "beskrivning": "Elva föremål i silver och mässing: …",
  "bild": "data/bilder/grupp-namn.jpg",
  "stor": "data/bilder/grupp-namn_stor.jpg",
  "forbehall": "Säljs som den är.",
  "objekt": [
    { "nr": 1, "titel": "…", "pris": 150, "beskrivning": "…" }
  ]
}
```

Fälten:

- **`bild`** — kortet på startsidan. **Utan** ringar.
- **`stor`** — gruppvyn. **Med** ringar. Klick på den visar fullskärm.
- **`nr`** — måste vara 1, 2, 3 … och motsvara ringens nummer i bilden.
- **`forbehall`** — samma text på alla grupper. Ritas en gång, efter listan.

**c) Kontrollera** att `index.html` och `data/marknad-items.json` har samma data,
och kör:

```
node test/statisk.test.mjs
```

Säg att användaren ska ladda om (`Ctrl + F5`).

## Om något går fel

| Symptom | Åtgärd |
|---|---|
| Numren i listan stämmer inte med bilden | Ringarna måste ritas i samma ordning som `objekt`-listan |
| Kortet visar ringar | `bild` ska vara versionen **utan** ringar |
| Gruppvyn visar inga ringar | `stor` ska vara versionen **med** ringar |
| "Inga grupper i den här kategorin" | Kategorin måste vara en av de fem som finns |
| Antalet i beskrivningen stämmer inte | Beskrivningen måste räkna samma antal som `objekt` |

## Sidans regler

- Startsidan visar grupper som kort, med kategorichips ovanför.
- I gruppvyn byter **piltangenterna** och **svep** grupp. **Escape** stänger.
- Klick på bilden visar den i fullskärm.
- Allt som står på sidan ska vara på svenska.
- Kör `node test/statisk.test.mjs` efter ändringar.
