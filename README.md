# Min marknadsplats

En fristående sida för att sälja begagnat — **en enda HTML-fil**, ingen server, inget konto, ingen AI. Öppna `marknad.html` i webbläsaren och börja lägga upp varor.

Den är en omskrivning av en sida som först bara fungerade på claude.ai. Originalen finns kvar orörda i `legacy/` som referens.

## Använda sidan

Öppna `marknad.html` genom att dubbelklicka på den.

- **Lägg upp en vara** — titel, pris, kategori, beskrivning och en bild. Bilden krymps automatiskt till max 1200 px så den inte tar onödig plats.
- **Plats i förrådet** — en egen anteckning per vara (t.ex. "Förråd A, hylla 3") som bara *du* ser. Använd den för att hitta varan när någon vill köpa den.
- **Filtrera** — klicka på en kategori, eller välj en hyllplats i listan ovanför varorna.
- **Sälj en vara** — öppna den och tryck "Markera som såld". Den ligger kvar i listan men märks tydligt.
- **Redigera eller ta bort** — knapparna finns i varans detaljvy.

## Viktigt om var datan sparas

Allt sparas i **webbläsarens localStorage på just den datorn** — inte i filen och inte på någon server. Det betyder:

- Samma varor syns bara i den webbläsaren på den datorn.
- Rensar du webbläsarens data, eller byter dator, är allt borta.
- Utrymmet är begränsat till ungefär 5 MB, vilket räcker till **15–25 varor med bild**.

**Ta därför en säkerhetskopia då och då**: klicka på versionnumret (t.ex. `v1.0.1`) uppe till höger och välj "Ladda ner säkerhetskopia". Du får en JSON-fil som du kan spara i molnet eller på en USB-sticka. Panelen visar också när du tog den senaste kopian.

Vill du flytta allt till en annan dator eller webbläsare: ta en kopia på den första, öppna sidan på den andra och välj "Läs in säkerhetskopia".

## Filer i projektet

| Fil | Vad det är |
|---|---|
| `marknad.html` | Hela sidan. Det här är den enda fil du behöver. |
| `version.json` | Nuvarande version och hela versionshistoriken. |
| `CHANGELOG.md` | Vad som ändrats i varje version. |
| `release.ps1` | Hjälper till att höja versionen på rätt sätt. |
| `legacy/` | Originalen från claude.ai, oförändrade. |
| `LASMIG.txt` | Följde med den ursprungliga exporten. |

## Versionshantering

Projektet följer [Semantic Versioning](https://semver.org/lang/sv/): `MAJOR.MINOR.PATCH`.

- **MAJOR** — något bryter mot tidigare (t.ex. att gamla data inte längre läses).
- **MINOR** — ny funktion som är bakåtkompatibel.
- **PATCH** — felrättningar.

Versionen står på tre ställen och ska alltid vara densamma: `<meta name="version">` och `var VERSION` i `marknad.html`, samt `"version"` i `version.json`.

Kontrollera att allt stämmer:

```powershell
powershell -ExecutionPolicy Bypass -File release.ps1 -Check
```

Gör en ny release (höjer versionen, skriver i CHANGELOG, committar och taggar):

```powershell
powershell -ExecutionPolicy Bypass -File release.ps1 patch   # eller minor / major
```

Git-historiken visar hela resan:

```powershell
git log --oneline --decorate
git show v1.0.1 --stat
```

## Kända begränsningar

- Lagringsutrymmet i localStorage räcker till ungefär 15–25 varor med bild. Fler bilder än så kräver IndexedDB (möjlig framtida förbättring).
- Meddelanden sparas lokalt och skickas inte till någon — de är en anteckningslista, inte en riktig chatt.
- Inga konton: den som öppnar filen på din dator har full tillgång. Dela inte filen med innehållet om du inte vill det.
