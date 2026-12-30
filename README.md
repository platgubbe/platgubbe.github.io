# Lasses Loppis i By

En statisk säljsida för begagnade saker. Ligger på
**https://lassesloppisiby.se** via GitHub Pages.

## Så hänger det ihop

Det finns **en** sida och **en** datakälla:

```
index.html                  ← sidan som publiceras (bilder inbäddade)
data/marknad-items.json     ← varorna som data (referenser, inga bilder)
bilder till hemsidan/       ← originalbilderna per hylla
```

`index.html` är byggd av de andra två. Den innehåller allt som behövs för att
visas: varorna, texterna och bilderna som `data:`-URL:er. En statisk sida kan
inte läsa andra filer, så bilderna måste ligga inuti den.

`data/marknad-items.json` är **7 kB** och innehåller bara titel, pris, kategori,
beskrivning och en referens till originalbilden. Inga bilddata. Den är
arbetsfilen som varorna skrivs till.

## Lägga upp nya varor

Använd färdigheten **saljobjekt** (`.dsh/skills/saljobjekt/`):

1. Lägg bilderna i en mapp under `bilder till hemsidan/`. **Mappens namn blir hyllplatsen.**
2. Be agenten tolka mappen. Den grupperar bilder per föremål, fyller i fälten
   och visar en förhandsvisning.
3. Godkänn. Då skrivs varorna till `data/marknad-items.json` och `index.html`
   byggs om och laddas upp.

Sidan byggs aldrig för hand — den genereras från datan.

## Varfor inget formulär längre

Den första versionen hade ett formulär ("Lägg upp en vara"). Det togs bort
eftersom det var vilseledande: en statisk sida kan inte ta emot data, så allt
som fylldes i sparades bara i besökarens egen webbläsare och försvann vid
omslag. Formuläret finns kvar i git-historiken under taggen
`v1.3.3-formular` om det skulle behövas.

## Publicering

Repot på GitHub är `platgubbe/loppisiby`. GitHub Pages bygger från `main`
och mappen `/ (root)`.

- `CNAME` innehåller `lassesloppisiby.se`
- DNS pekar mot GitHubs fyra A-adresser
- Adressen `platgubbe.github.io/loppisiby/` fungerar också

## Versionshantering

Projektet följer [Semantic Versioning](https://semver.org/lang/sv/): `MAJOR.MINOR.PATCH`.
Se `CHANGELOG.md` och `version.json`.

```powershell
powershell -ExecutionPolicy Bypass -File release.ps1 -Check
```

## Tester

```powershell
node test/statisk.test.mjs      # att index.html ritar varorna
```

## Filer

| Fil | Roll |
|---|---|
| `index.html` | Sidan som publiceras. Genereras, redigeras inte för hand. |
| `data/marknad-items.json` | Varorna som data. |
| `statisk-skript.js` | Skriptet som ritar listan i `index.html`. |
| `CNAME` | Domänen för GitHub Pages. |
| `bilder till hemsidan/` | Originalbilder per hylla (versionshanteras inte). |
| `legacy/` | Originalversionerna från claude.ai. |
| `test/` | Tester. |
| `release.ps1` | Kontrollerar och höjer versionen. |
