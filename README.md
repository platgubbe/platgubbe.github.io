# Lasses Loppis i By

En statisk säljsida för begagnade saker. Ligger på
**https://lassesloppisiby.se** via GitHub Pages.

## Så hänger det ihop

Det finns **en** sida och **en** datakälla:

```
index.html                  ← sidan som publiceras (data inbäddad i filen)
data/marknad-items.json     ← källan: varorna, bildvägar och oval-koordinater
data/bilder/                ← bilderna sidan visar (en per vara)
bilder till hemsidan/       ← originalbilderna per hylla
```

`index.html` innehåller allt som behövs för att sidan ska visas: varorna, texterna
och skriptet. Datan ligger inbäddad i `<script id="marknad-data">` som
`window.MARKNAD_DATA`. En statisk sida kan inte läsa andra filer, så datan måste
ligga inuti den — men **bilderna** är vanliga filer i `data/bilder/` och länkas dit.

`data/marknad-items.json` är **8 kB** och innehåller titel, pris, kategori,
beskrivning, vägen till originalbilden och **ovalens koordinater** — den röda ring
som markerar varan på fotot. Inga bilddata. Den är källan som varorna rättas i.

## Lägga upp nya varor

Använd färdigheten **saljobjekt** (`.dsh/skills/saljobjekt/`):

1. Lägg bilderna i en mapp under `bilder till hemsidan/`. **Mappens namn blir hyllplatsen.**
2. Be agenten tolka mappen. Den grupperar bilder per föremål, fyller i fälten
   och visar en förhandsvisning.
3. Godkänn. Då skrivs varan in i `data/marknad-items.json` och i `index.html`,
   och bilden läggs i `data/bilder/`.

Det finns inget byggskript längre: agenten lägger in posten för hand och kör
`node test/statisk.test.mjs` för att kontrollera resultatet.

## Namn på bilderna

Bilderna i `data/bilder/` namnges **`<varans id>-<kortnamn>.jpg`**:

```
data/bilder/i1798560800614-bricka.jpg
data/bilder/i1798560800616-fat_lock.jpg
data/bilder/i1798560800618-sassnipa.jpg
```

- **`id`** först — det är unikt, ändras aldrig och kan inte kollidera. Två klockor
  i olika hyllor får olika id och därmed olika filnamn.
- **Kortnamnet** efter — så att en människa som bläddrar i mappen ser vad bilden
  föreställer. Använd bara `a-z`, `0-9` och `_`. Inga å, ä, ö eller mellanslag, av
  samma skäl som i webbadresser.
- **Flera bilder på samma vara:** lägg ett löpnummer sist, så att varans bilder
  sorteras ihop: `i1798560800614-bricka-1.jpg`, `i1798560800614-bricka-2.jpg`.

Byter du namn på en vara räcker det att byta kortnamnet — `id` håller kvar
kopplingen till posten.

## Varfor inget formulär längre

Den första versionen hade ett formulär ("Lägg upp en vara"). Det togs bort
eftersom det var vilseledande: en statisk sida kan inte ta emot data, så allt
som fylldes i sparades bara i besökarens egen webbläsare och försvann vid
omslag. Formuläret finns kvar i git-historiken under taggen
`v1.3.3-formular` om det skulle behövas.

## Publicering

Repot på GitHub är `platgubbe/platgubbe.github.io`. GitHub Pages bygger från `main`
och mappen `/ (root)`.

- `CNAME` innehåller `lassesloppisiby.se`
- DNS pekar mot GitHubs fyra A-adresser
- Adressen `platgubbe.github.io/` fungerar också

## Versionshantering

Projektet följer [Semantic Versioning](https://semver.org/lang/sv/): `MAJOR.MINOR.PATCH`.
Se `CHANGELOG.md` och `version.json`.

Versionen står på två ställen som ska vara lika: `<meta name="version">` i
`index.html` och `version` i `version.json`. Uppdatera båda för hand.

## Tester

```powershell
node test/statisk.test.mjs      # att index.html ritar varorna
```

## Filer

| Fil | Roll |
|---|---|
| `index.html` | Sidan som publiceras: data, CSS och skript i en fil. |
| `data/marknad-items.json` | Källan: varor, bildvägar och oval-koordinater. |
| `data/bilder/` | Bilderna sidan visar. |
| `statisk-skript.js` | Skriptet som ritar listan i `index.html`. |
| `CNAME` | Domänen för GitHub Pages. |
| `bilder till hemsidan/` | Originalbilder per hylla (versionshanteras inte). |
| `test/` | Tester. |
