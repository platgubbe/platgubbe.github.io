# Ändringslogg

Alla viktiga ändringar i projektet dokumenteras här.

Formatet följer [Semantic Versioning](https://semver.org/lang/sv/) (`MAJOR.MINOR.PATCH`)
och strukturen i [Keep a Changelog](https://keepachangelog.com/sv/1.1.0/).

## Versioneringsregler

- **MAJOR** — ändring som bryter mot tidigare användning (t.ex. ny lagringsplats som gör att gamla data inte läses, eller ändrat exportformat för säkerhetskopia).
- **MINOR** — ny funktion som är bakåtkompatibel (ny knapp, nytt filter, sortering).
- **PATCH** — felrättningar och små förbättringar utan ny funktion.

Versionen står i `<meta name="version">` i `index.html`, i `version.json`
(`version`, `artifacts.index.html` och `history[0]`) och som senaste rubrik i
den här filen. `test/statisk.test.mjs` kontrollerar att alla stämmer.

---

## [3.1.5] — 2026-12-31

### Ändrat
- fix: g1 nr 10 'Mörk låda med två bestick i träskaft' höjt från 80 till 150 kr

## [3.1.4] — 2026-12-31

### Ändrat
- fix: g1 nr 11 'Tårtspade och dessertgafflar' höjt från 50 till 200 kr

## [3.1.3] — 2026-12-31

### Fixat
- **Bara i sidled.** 3.1.2 lade till padding upptill och nedtill också, och
  ändrade mobilens 8 px till 10/12 px. Det var inte efterfrågat. Nu skjuts
  titel och antal in 8 px i sidled på bred skärm (`padding:0 8px`) — ingen
  extra höjd — och mobilen har kvar sin 8 px-padding runt om som före 3.1.2.

### Tester
- Kontrollen av korttextens padding prövar nu sidledspadding och att ingen
  extra vertikal luft finns på bred skärm. En kontroll prövar att mobilens
  8 px-padding är kvar. Webbläsartestet har 41 kontroller.
- Gallringen hade tagit bort några kontroller som kunde fånga verkliga fel:
  att kortets synliga titel och antal finns kvar, att bilderna har alt-text
  och att ingen felstatus visas efter laddning. De är tillbaka i det statiska
  testet (23 kontroller), och alt-texten i förstoringen prövas i
  webbläsartestet.
- 3.1.2 angav felaktigt "81 → 39" i `version.json`; det var 40 efter den nya
  paddingkontrollen. Siffran är rättad i historiken.

### Publicering
- `webpage`-grenen är uppdaterad med 3.1.3.

## [3.1.2] — 2026-12-31

### Fixat
- **Texten låg intill kortets kant på breda skärmar.** `.card .b` hade padding
  bara under 600 px; på större skärmar startade titel och antal vid korten.
  Nu har korttexten luft runt om: 12/14 px på bred skärm och 10/12 px i
  mobilen.

### Städat
- **`data-gid`-attributet** på korten var bara till för ett test och användes
  inte av sidan. Borttaget tillsammans med testet.

### Tester — gallring
Testsviten var för stor för den här sidan: många kontroller upprepade samma
sak eller kunde inte falla. Den är nu gallrad:

- **Statiska testet: 128 → 22 kontroller.** Kvar: skript- och datasynk,
  version på alla ställen, bildfiler, dataintegritet och innehållsregler,
  beskrivningarnas räkning, att alla grupper ritas med rätt innehåll,
  förbehållet och kategorifiltret. Borttaget: per-attribut- och
  per-grupp-upprepningar, kontroller av hårdkodade bildattribut (verkliga mått
  prövas i webbläsaren), gammal statusrad, live-region, intern data-gid och
  test av samma sak som webbläsartestet redan gör (fokus, inert, dialog).
- **Webbläsartestet: 81 → 40 kontroller.** Kvar: tabbordning, filter, pilar,
  svep, fokus, Tab-fälla, inert, historik, djupa länkar, omladdning,
  filter + Framåt och mobilbredd. Borttaget: dubbletter av samma fokus- och
  inertkontroll, separata kontroller av saker som redan ingår i en större
  kontroll, och rena förberedelsekontroller som inte kan falla utan att nästa
  kontroll också faller. En ny kontroll prövar att korttexten har padding.

`test/granska.mjs` är inget test utan ett skärmbildsverktyg och står kvar.

### Publicering
- `webpage`-grenen är uppdaterad med 3.1.2.

*Rättat i 3.1.3: den extra vertikala paddingen och mobiländringen togs tillbaka.*

## [3.1.1] — 2026-12-31

Rättelser efter en riktad granskning av 3.1.0, plus en innehållsrättelse från
användaren.

### Fixat
- **Filter + Framåt gav en inkonsekvent vy.** Om man öppnat en grupp, stängt den,
  valt en annan kategori och sedan tryckte webbläsarens Framåt öppnades den
  gamla gruppen trots att filtret inte matchade: räknaren sade "2 av 2", listan
  hade ett kort och pilarna gjorde ingenting. Nu nollställs filtret och listan
  ritas om innan gruppen visas, så att räknare, pilar och chips stämmer.
- **Fokus vid djup länk:** efter Escape från t.ex. `#g2` hamnade fokus på
  `BODY`. Nu fokuseras första kortet i listan när det inte finns något kort att
  återvända till.
- **Musklick på den stora bilden** släppte ut fokus till `BODY` medan
  förstoringen var öppen. Överlägget tar nu emot fokus (`tabindex="-1"`), och
  nästa Tab går till "✕ Stäng".

### Innehåll
- **Klockan (g1 nr 8) beskrevs fel.** Den har inget långt tvinnat skaft och
  inget handtag. Beskrivningen är nu "Bordsringklocka i mässingsfärgad metall."
  i både `data/marknad-items.json` och den inbäddade datan.

### Dokumentation
- **Node-sökvägen** är dokumenterad i README och SKILL; `node` ligger inte på
  PATH i den här miljön.
- README beskriver nu rätt vad korten visar: gruppens namn och antal föremål.
  Beskrivningen visas i gruppvyn, inte på kortet.
- Publicera-avsnittet beskriver engångsbytet av GitHub Pages-källa till
  `webpage` / `(root)`, och att sidan först därefter slutar servera README,
  SKILL och den interna datan.

### Tester
- **128 kontroller i `test/statisk.test.mjs`** (en tom kontroll borttagen).
- **81 kontroller i `test/interaktion.test.mjs`:** fysiska bildmått 900×900 och
  1400×1400, riktigt musklick i förstoringen, Framåt till förstoringen,
  filter + Framåt och fokus efter stängd djup länk.

### Publicering
- `webpage`-grenen är uppdaterad med 3.1.1.

## [3.1.0] — 2026-12-31

Rättelser efter den genomgång som finns i `GRANSKNINGSRAPPORT.md` (lokal,
git-ignorerad). Dessutom har grupperna fått egna adresser och sidan flyttats
till en egen publiceringsbranch.

### Fixat
- **Telefonbeskrivningen räknade fel igen.** "Tio föremål: fem telefoner …"
  sade fem, men listan har sex telefoner (1, 2, 3, 5, 6 och 10). Nu står det
  "Tio föremål: sex telefoner, två telefonjack, en sladd och adaptrar."
- **Förbehållet lyder nu "Säljs som de är."** i stället för singularformen.
- **Svep medan förstoringen är öppen** byter inte längre grupp bakom bilden.
  Touch-lyssnarna saknade samma vakt som tangentbordslyssnaren hade.
- **Fokus tappades när gruppvyn stängdes.** Listan byggs inte längre om vid
  stängning; därför kan fokus återgå till kortet man kom från. Kategorichipsen
  behåller också fokus efter att ha valts.
- **Förstoringen är nu en riktig dialog.** Bakgrunden sätts `inert` och
  `aria-hidden`, Tab/Shift+Tab stannar på "✕ Stäng", och fokus återgår till
  bilden när man stänger. Den gamla, tomma `#ver`-länken (första tabbstoppet,
  med okänd titel om säkerhetskopiering) är borttagen.
- **Filtret, pilarna och räknaren säger nu samma sak.** Med "Elektronik" valt
  visar räknaren "1 av 1" och pilarna går inte utanför filtret.
- **Bruten CSS-regel från 3.0.1:** en ensam `.panel`-rad gjorde att regeln blev
  `.panel .panel p` och aldrig matchade. Borttagen, tillsammans med resterna
  `--er`, `.ph.big`, `.ver` och en tom `@media(hover:none)`.
- **Bild-URL:er har nu `?v=<version>`.** GitHub Pages cachar i tio minuter; en
  utbytt bild under samma filnamn kan annars ligga kvar hos besökaren.
- **Flera små tillgänglighetsfixar:** `aria-pressed` på kategorichipsen,
  talande alt-texter för gruppbilderna ("numrerade röda ringar"), `width`/
  `height` på bilderna, och mörkare kantfärg (`--bd`) med minst 3:1 kontrast.
- **Datafilen städad:** de oanvända toppfälten `app` och `version` är borta.
  `version.json` har fått svensk stavning i 3.0.0–3.0.2-posterna och namn
  `lasses-loppis-i-by`.

### Tillagt
- **Grupper har egna adresser.** `#g1`, `#g2` … uppdateras när man öppnar eller
  byter grupp. Webbläsarens Bakåt/Framåt fungerar; en grupp kan länkas direkt;
  omladdning behåller gruppvyn. Förstoringen har ett eget historiksteg, så
  Bakåt stänger först förstoringen och sedan gruppen.
- **Sökmotor- och delningsstöd:** `<meta name="description">`, canonical,
  Open Graph (med bild), Twitter-kort, favicon (data-URI), `robots.txt` och
  `sitemap.xml`. Utan JavaScript visas nu ett `<noscript>`-meddelande i
  stället för en tom sida.

### Publicering
- **Ny branch `webpage`** innehåller bara det sidan behöver: `index.html`,
  `data/bilder/`, `CNAME`, `robots.txt`, `sitemap.xml`, `.nojekyll` och en
  whitelist-`.gitignore`. README, SKILL, CHANGELOG, tester, datafilen och
  rapporter ligger kvar på `main` men publiceras inte. GitHub Pages ska ställas
  in på `webpage` / `(root)`.

### Ändrat i testet
- **`test/statisk.test.mjs`** är utökad: källfilen jämförs mot den inbäddade
  datan, versionen kontrolleras på alla ställen, **alla** grupper och deras
  rader provas, förbehållet och uppräkningen i beskrivningen kontrolleras,
  fokus, `aria-pressed`, `inert`, bildmått och fokusåterlämning testas.
  Fejk-DOM:en fokuserar nu bara anslutna noder, så att fokusfel fångas.
  **129 kontroller.**
- **Nytt `test/interaktion.test.mjs`** kör sidan i Chrome/Edge via CDP:
  tabbordning, chips, pilar, svep (även under förstoringen), fokusfälla,
  Bakåt/Framåt, djupa länkar, omladdning och mobilbredd. **68 kontroller.**
- `test/granska.mjs` tar nu även skärmbilder av grupp 2 och av mörkt läge.

## [3.0.2] — 2026-12-31

### Fixat
- **Gruppbilden för silver saknade en ring.** Tårtspaden och dessertgafflarna
  (objekt 11 i listan) hade ingen ring i bilden, så man kunde inte se vilket
  föremål raden gällde. Bilden är utbytt mot en där alla elva är inringade.

Kortbilden på startsidan är oförändrad — fotot är detsamma, det var bara
ringarna som fattades.

## [3.0.1] — 2026-12-31

Rättelser efter en riktad granskning av 3.0.0.

### Fixat
- **`plats` hade fallit bort ur datan.** Hyllplatsen försvann tyst när modellen
  byggdes om — ingen post nämnde det, och inget test fångade det. Nu tillbaka på
  båda grupperna.
- **Gruppbeskrivningen för telefonerna räknade fel.** Den räknade upp elva saker
  men rubriken sade tio. Nu "Tio föremål: fem telefoner, två telefonjack, en
  sladd och adaptrar."
- **Kortbilderna beskars.** `aspect-ratio:4/3` med `object-fit:cover` skar bort
  en fjärdedel av de kvadratiska bilderna. Nu `1/1` med `contain`.
- **Rubriken "Varor till salu"** stämde inte när sidan visar grupper. Nu "Till salu".

### Borttaget
- **Död CSS från den gamla modellen:** `.pil` (nio regler), `.piller`, `.price`,
  `.sold`, `.kbd`, `.tag`, plus `grid-template-columns` i `.ram` som lämnade två
  tomma kolumner där pilarna satt. Samt kommentarer som beskrev pilar som inte
  finns.
- **Oanvända element:** `<datalist id="placelist">` och `#stat`.

### Skrivet om
- **`SKILL.md` beskriver nu gruppmodellen.** Den beskrev den gamla modellen rakt
  igenom — `items` med `oval` per vara, och `stor` som "förstoring **utan**
  ringar" när det nu är tvärtom. En agent som följt den hade skrivit data i ett
  format sidan inte läser.

### Ändrat i testet
- **4 nya kontroller:** att gruppbeskrivningen räknar samma antal som det finns
  objekt, att alla grupper har en hyllplats, att alla har ett förbehåll, och att
  förbehållet inte upprepas i objekten. Totalt **43**.

## [3.0.0] — 2026-12-31

**Brytande:** sidan är inte längre en lista av enskilda varor. Den visar grupper.
En grupp är ett foto av flera föremål, med en basbild och en numrerad lista.

### Nytt
- **Startsidan visar grupper.** Två kort, ett per foto, med basbilden **utan
  ringar** och en bred beskrivning av vad bilden innehåller ("Elva föremål i
  silver och mässing …"). Det är början — fler grupper tillkommer.
- **Gruppvyn** visar fotot med de **numrerade ringarna** och listan till höger:
  nummer, kort beskrivning och pris per föremål. Numren i listan motsvarar
  ringarna i bilden, så man ser vilket föremål som är vilket.
- **"Säljs som den är" står en gång**, längst ner i listan, i stället för i varje
  beskrivning.
- Klick på bilden visar den i fullskärm. Piltangenter och svep byter grupp.

### Borttaget
- **De 18 enskilda varukorten.** Föremålen lever nu inne i sin grupp, inte som
  egna kort med var sin kopia av gruppfotot. Det var den gamla modellen och den
  gav 18 nästan identiska bilder.
- Alla bildfiler för de gamla varorna, och de två gamla förstoringarna.

### Ändrat
- `data/marknad-items.json` har ny struktur: `grupper` med `objekt` i stället för
  `items`. Varje grupp har `bild` (utan ringar), `stor` (med ringar) och en
  numrerad objektlista.
- Testsviten är omskriven för gruppmodellen. **39 kontroller.**

## [2.13.1] — 2026-12-31

Rättelser efter en riktad granskning av 2.13.0.

### Fixat
- **"Telefon i mörkt utförande" var ingen telefon.** Det som ligger i kartongen
  är en sladdvinda med nätaggregat. Titel och beskrivning säger nu det. Samma
  slags fel som passet självt ville rätta — text som pekar på något annat än
  bilden — fast kvarvarande.
- **Tillbehörsvaran angav fel antal.** Den sade "två runda dosor … och en
  kontakt", men på fotot syns fler dosor och två kontakter. Antalet är borta;
  texten räknar inte upp något som inte säkert stämmer.
- **`plats` saknades på telefonerna.** Tillbehörsvaran hade det, de sex andra i
  samma grupp inte. Nu har hela gruppen samma värde.
- **En testkommentar påstod fel.** Den sade att gränskontrollen "hade fångat" den
  kapade ovalen, men den kontrollen fanns inte när felet begicks. Kommentaren är
  rättad.

### Ändrat i testet
- **5 nya kontroller** för precis det passet handlade om: att varje kategori delar
  en förstoring, att ingen vara saknar `stor`, att hela kategorin har samma
  `plats`, att tillbehören är en egen vara för 10 kr, och att telefonerna inte
  nämner tillbehören i sina beskrivningar. Totalt **100**.

## [2.13.0] — 2026-12-31

### Ändrat
- **Ny basbild för metallvarorna.** Föremålen står nu åtskilda och var för sig
  tydliga. Alla elva ovalerna är inmätta mot den nya bilden och täcker föremålet
  utan att klippa det.
- **En basbild per grupp.** Tidigare blandades två foton i samma serie, vilket
  gjorde att bilderna i listan inte hörde ihop visuellt. Nu byggs alla elva
  metallvarorna från en bas och alla sju telefonerna från en annan.
- **"Två små mässingsfärgade föremål med fot" är en ljusstake.** Var det står en
  ljusstake ska det stå ljusstake. Titel och beskrivning rättade.

### Nytt
- **Tillbehören är en egen vara.** De nämndes tidigare i varje telefonbeskrivning,
  vilket var upprepande och förvirrande — i detaljvyn för en telefon pekade
  texten på saker som inte syntes. Nu är sladd, dosor och kontakt **en egen post**
  med egen ring i bilden, 10 kr styck.

### Ändrat i färdigheten
- **`stor`-fältet är dokumenterat** som krav i exempelposten, med förklaring att
  alla varor i samma grupp måste peka på samma förstoring. Utan det blev nya
  varor oklickbara.
- **`Elektronik` tillagt** bland kategorierna.
- **"En basbild per grupp"** inskrivet som regel.

## [2.12.1] — 2026-12-31

### Fixat
- **Ovalerna i datan stämde inte med bilderna.** `oval` sparades i en skala som
  inte motsvarade bildrutorna, så den som ritade om en bild från datan hade fått
  ringen på fel ställe. Bilderna är nu ritade om **utifrån datans värden**, så
  att de garanterat beskriver samma sak. Kontrollerat genom att lägga datans ring
  ovanpå den inbrända — de täcker varandra exakt.
- **En oval gick utanför bilden.** Den mörka telefonen hade `cx 866` med radie
  110 i en 900-pixelbild, så ringen kapades. Nu `cx 795`.
- **`version.json` beskrev fel ändring.** Posten för 2.12.0 hade `type: patch` och
  texten från en helt annan ändring. Nu `minor` och rätt sammanfattning.

### Ändrat i testet
- **2 nya kontroller:** att alla ovaler ryms i bilden, och att alla varor har en
  oval. Den första hade fångat att ringen kapades. Totalt **94**.

---

## [2.12.0] — 2026-12-31

### Nytt
- **Sex telefoner, ny kategori "Elektronik".** Från en ny gruppbild: trådlös
  telefon i kartong, lös lur, beige bordsmodell, beige med display, mörk i
  kartong, vit med display. Tillbehören (två dosor, sladd, kontakt) säljs
  styckvis för 10 kr och nämns i varje beskrivning.

### Ändrat
- **Ny basbild för alla elva metallvarorna.** Föremålen ligger nu åtskilda i
  stället för i en hög, så var och en syns tydligt. Alla ovaler är utritade på
  nytt mot den nya bilden, och den används också som förstoring utan ringar.
- **Grillbesticket beskrivs som vara, inte som förpackning.** "Gul etikett märkt
  GRILLBESTICK med bilder av bestick" sade ingenting för en köpare. Nu: "Grillbestick
  i 12 delar, oöppnad förpackning. Besticken har träfärgade skaft."

### Ändrat i testet
- **Testerna är dataoberoende.** Antalet varor läses ur datan i stället för att
  hårdkodas till 11 — annars faller 22 kontroller så fort en vara läggs till.
  Nu står det `N varor i listan` och `1 av N`, och sviten klarar vilket antal som
  helst. Fortfarande 92 kontroller.

---

## [2.11.1] — 2026-12-31

Rättelser efter en kritisk kodgranskning.

### Fixat
- **Fokus tappades när förstoringen stängdes.** Fokus låg på stäng-knappen, som
  doldes — webbläsaren flyttade då fokus till `<body>` och man fick tabba genom
  hela listan igen. Fokus går nu tillbaka till bilden man kom ifrån.
- **`statisk-skript.js` och skriptblocket i `index.html` skilde sig** på en
  avslutande nyrad. Nu är de exakt identiska.
- `_granska-stor.html` saknades i `.gitignore` och kunde hamna i rotkatalogen.
- **README pekade på fel repo** (`platgubbe/loppisiby` i stället för
  `platgubbe/platgubbe.github.io`) och sade 7 kB där filen är 8 kB.

### Borttaget
- **Död CSS** som blev kvar efter att formuläret togs bort i 2.0.0:
  `input,textarea,select`, `#admin`, `.field`, `#prev`, `.msg`, `.actions`,
  `.nav`, `.kbd` och `.card h2` (korten har ingen `h2`). De fick det att se ut
  som att funktioner fanns kvar som inte gör det.

### Ändrat i testet
- **3 nya kontroller:** att `statisk-skript.js` är exakt identisk med
  `<script>`-blocket, att alla bildvägar finns på disk, och att alla varor har
  en förstoring. Den första fångade genast att filerna drev isär.
- **9 nya kontroller av förstoringen:** att den öppnas, låser bakgrunden,
  stängs av Escape utan att stänga detaljvyn, och har en stäng-knapp.
  Zoomvyn var tidigare helt otestad.
- Totalt **92** kontroller.

---

## [2.11.0] — 2026-12-31

### Ändrat
- **Alla bilder är nya, utan plastpåsen.** De kommer från en genererad version
  av samma foto där påsen är borttagen. Varje vara har fått sin röda oval
  utritad på nytt; koordinaterna i datan stämde och återanvänds.
- **Förstoringen är samma bild, utan oval** — 1400×1400.

### Fixat
- **Markören över bilden var ett förstoringsglas.** Blocket och Marktplaats
  använder en vanlig handpekare, eftersom bilden öppnar en egen vy och inte
  skalas på plats. Nu `cursor:pointer`.
- **Pilen satt fortfarande snett.** En chevron har sin synliga massa i
  vänsterkanten där strecken möts, inte i mitten av sin ruta — så en rak
  centrering lämnar den förskjuten. Pilen flyttas nu 1,2 px åt sidan så att
  tyngdpunkten hamnar mitt i knappen (spegelvänt för vänsterpilen).

### Notering
- Den tidigare handpålagda lagningen av plastpåsen är borttagen. Den blev en grå
  fläck och var inget bra försök — bilden härstammar nu från en riktig
  generering i stället.

---

## [2.10.0] — 2026-12-31

### Nytt
- **Bilden går att förstora.** Ett klick på bilden i detaljvyn visar den i
  fullskärm — 1600×1600 och **utan den röda ovalen**. Stängs med klick utanför,
  Escape eller "✕ Stäng". Nås också med Enter när bilden är fokuserad.
  Bilden kommer från originalfotot, där ovalen aldrig var inritad.

### Fixat
- **Pilarna var inte centrerade.** Tecknen `‹` och `›` sitter snett i sin glyf,
  så de såg förskjutna ut i de runda knapparna. Pilen ritas nu med två vridna
  streck som placeras exakt på mitten.
- Kvarblivna mobilregler för pilar (`left:6px`, `right:6px`, egen färg) togs bort
  — de gällde en variant som inte längre används och krockade med de nya.

### Ändrat i testet
- 3 nya kontroller för förstoringen. Granskningsverktyget tar nu även skärmbild
  med den stora bilden öppen. Totalt 76.

---

## [2.9.0] — 2026-12-31

### Ändrat
- **Bilderna heter nu `<varans id>-<kortnamn>.jpg`.** Exempel:
  `i1798560800614-bricka.jpg`. Id:t först gör namnet unikt och oföränderligt —
  två klockor i olika hyllor kan aldrig krocka — och kortnamnet efter gör att en
  människa ser vad bilden föreställer. Flera bilder på samma vara får löpnummer
  sist, så de sorteras ihop. Namnkonventionen står i `README.md` och i
  färdigheten `saljobjekt`.
- Alla elva bildvägar är uppdaterade i `index.html` och i `data/marknad-items.json`.

### Borttaget
- **`legacy/`** — de två originalexporterna från claude.ai. De finns kvar i
  git-historiken om de skulle behövas.
- **`Screenshot 2026-12-24 at 18-53-32 Min marknadsplats.png`** — en skärmdump som
  låg i roten utan att någon kod pekade på den.
- **`docs/referens-formular.png`** — skärmdump av formuläret som togs bort i 2.0.0.
  Hela `docs/`-mappen är därmed borta.

### Fixat
- **Skärmdumpar kunde hamna i git.** `.gitignore` hade `Screenshot*.png`, men
  regeln gäller inte filer som redan är spårade — och den här låg redan där.
  Filerna är borttagna ur repot och reglerna samlade på ett ställe.

---

## [2.8.1] — 2026-12-31

### Fixat
- **Beskrivningstexten gick inte att markera.** Regeln för att skydda bilden
  mot dragning vid svep gällde hela panelen (`#detail .big,.panel`), så titel,
  pris och beskrivning gick inte att markera eller kopiera. Markeringen är nu
  avstängd enbart på bilden.

### Ändrat i testet
- 2 nya kontroller: att beskrivningen går att markera, och att bilden fortfarande
  är skyddad mot drag. Totalt 73.

---

## [2.8.0] — 2026-12-31

### Ändrat
- **`bilder/` flyttad till `data/bilder/`.** Allt som hör till datan — varulistan
  och bilderna — ligger nu under `data/`. Sidans elva bildvägar är uppdaterade
  till `data/bilder/x.jpg`.
- `README.md`, färdigheten `saljobjekt` och granskningsverktyget pekar på den nya
  sökvägen. `data/marknad-items.json` är oförändrad: den pekar på originalen i
  `bilder till hemsidan/`, inte på de bilder sidan visar.

---

## [2.7.0] — 2026-12-31

### Nytt
- **`test/granska.mjs`** — tar skärmbilder av listvyn och detaljvyn i sju bredder
  (320, 390, 600, 768, 1024, 1440, 1920) via Edges DevTools-protokoll. Bilderna
  hamnar i `test/_skarm/` och granskas innan något publiceras.

### Fixat
- **Rutnätet klipptes på mobil.** `minmax(150px,1fr)` gav 2×150 + 12 + 32 = 344 px
  på en 320 px-skärm, så andra kolumnen hamnade utanför kanten. Nu
  `minmax(min(140px,100%),1fr)` och `.card{min-width:0}`.
- **Bilden spred ut sidan på mobil.** 900×900-bilden begränsades bara i höjd, så
  sidan blev 496 px bred i ett 390 px-fönster. Begränsad i både bredd och höjd.
- **`.hide` förlorade mot `.chips`.** Regeln stod före `.chips{display:flex}` med
  samma specificitet, så `hide` gjorde ingenting och kategorichipsen låg kvar
  ovanför detaljvyn. `.hide` ligger nu sist i CSS:en.
- **"Varor till salu" låg kvar i detaljvyn.** Rubriken hade inget id och doldes
  aldrig. Nu `#sect`, som döljs och visas tillsammans med listan.
- **Fokusram ritades runt varans rubrik** när detaljvyn öppnades, eftersom fokus
  flyttas dit programmatiskt för skärmläsaren. Nu `outline:none` på just den.

### Ändrat
- Ramens pilar ligger i en grid med tre kolumner, så bilden sitter centrerad och
  pilarna lodrätt centrerade i ramens ytterkanter.
- Inaktiva pilar syns dämpade (opacitet 0,3) i stället för osynliga, så ramen inte
  hoppar när man bläddrar mellan första och sista varan.

---

## [2.6.0] — 2026-12-31

### Nytt
- **Ramen runt bilden på bred skärm.** Bilden ligger nu i en egen yta några
  nyanser från sidans bakgrund, med pilarna inuti ramen vid bildens sidor.
  Ramen ger pilarna eget utrymme, så de aldrig behöver ligga ovanpå motivet —
  det var problemet tidigare, när våra varubilder har motiv ända ut i kanten.
  Samma lösning som Marktplaats.
- **Piltrad på mobil.** Under 900 px ligger "◀ Föregående" och "Nästa ▶" i en
  egen rad ovanför bilden, som två knappar med text.

### Ändrat
- Pilarna i ramen är runda knappar med pil-ikon, inte text.
- `--ram` är en ny färgvariabel: `#e2ddd3` i ljust läge (mot sidans `#eeeae2`),
  `#1e1d15` i mörkt läge (mot sidans `#17160f`).

---

## [2.5.1] — 2026-12-31

### Fixat
- **Pilen hamnade utanför bilden.** Eftersom bilden kryper ihop med
  `object-fit:contain` när spalten är bredare, blev det luft på sidorna — och
  pilen sattes i spaltens kant, ute i den tomma ytan. Pilarna ligger nu i en ram
  som krymper med själva bilden, så de sitter på bildens kant.

### Ändrat i testet
- 2 nya kontroller som vaktar att pilarna ligger i samma ram som bilden.
  De skulle ha fångat felet ovan. Totalt 71.

---

## [2.5.0] — 2026-12-31

### Nytt
- **Två spalter på bred skärm.** Från 900 px bredd ligger bilden till vänster
  och titel, pris och beskrivning till höger — som på Blocket och Marktplaats.
  Tidigare staplades allt vertikalt, så halva skärmen var tom och man fick
  scrolla för att se priset.
- **Pilarna ligger ovanpå bildens sidokanter**, som på Blocket. De tar ingen
  extra höjd och syns bara när det finns en vara åt det hållet.
- **Pilarna är ikoner (‹ ›) i stället för texten "Föregående"/"Nästa".**
  Två pilar säger mer än fyra ord och tar mindre plats. De har fortfarande
  läsbar etikett ("Föregående vara") för skärmläsare.

### Ändrat
- "← Tillbaka" och räknaren "10 av 11" ligger på en egen smal rad överst.
- Bilden får upp till 78 % av skärmhöjden på bred skärm (74 % annars).
- Priset är större (1,35 rem) och titeln tydligare.

### Ändrat i testet
- 7 nya kontroller för layouten. Totalt 69.

---

## [2.4.0] — 2026-12-31

### Ändrat
- **Bilden först i detaljvyn.** Den låg tidigare under en rad navigeringsknappar;
  nu kommer bilden överst och får upp till 72 % av skärmhöjden (max 640 px).
- **Navigeringen delad.** "← Tillbaka" och räknaren "10 av 11" ligger tätt ovanför
  bilden, medan "◀ Föregående" och "Nästa ▶" ligger under beskrivningen — nära
  tummen när man läst klart.
- **Statusraden tog plats i onödan.** Skärmläsartexten ("Vara 10 av 11: Klocka med
  handtag…") skrevs in i den *synliga* statusraden och tog en hel rad ovanför
  innehållet. Den ligger nu i en osynlig live-region (`.sr-only`) — hörs av
  skärmläsare men tar ingen plats.
- **Hjälptexten "Bläddra med ← → · svep · stäng med Esc" är borttagen** från
  detaljvyn. Den tog plats utan att göra nytta för den som redan använder knapparna.
- Panelen har mindre inre luft (12 px i stället för 16 px).

### Fixat
- En onödig `D.appendChild(p)` hade hamnat på samma rad som hjälptexten.

### Ändrat i testet
- 5 nya kontroller: bilden ligger före titeln, ingen synlig statusrad i detaljvyn,
  och att skärmläsartexten finns i den osynliga regionen. Totalt 62.

---

## [2.3.0] — 2026-12-31

### Nytt
- **Svep för att byta vara på mobil.** I detaljvyn går det att svepa åt vänster
  för nästa vara och åt höger för föregående. Svepet kräver minst 50 px och måste
  vara mer vågrätt än lodrätt, så vanlig scrollning byter aldrig vara av misstag.

### Fixat
- **Kategorichipsen var bara 36 px höga** och därmed svårare att träffa än
  tumregeln på 44 px. De följer nu samma mått som övriga knappar.
- **Inaktiverade knappar var nästan osynliga.** Genomskinligheten på 55 % gav
  textkontrast 3,84:1 (under kravet 4,5:1). De har nu egen bakgrund och full
  textkontrast.
- **Bilden i detaljvyn går inte längre att dra iväg** av misstag när man sveper.

### Ändrat
- Testet har 8 nya kontroller för svep, totalt 57.

---

## [2.2.0] — 2026-12-31

### Nytt
- **Sidan går att använda med tangentbord.** Varukorten gick tidigare bara att
  klicka på med mus. De går nu att tabba till och öppnas med Enter eller Space.
- **Varje kort presenteras för skärmläsare:** "Rund bricka i silvrig metall med
  mönstrad kant, 120 kr. Visa detaljer".
- **Synlig fokusmarkering** (`:focus-visible`) på allt som går att fokusera.
- **Hjälptext i detaljvyn:** "Bläddra med ← → · stäng med Esc", dold på enheter
  utan muspekare.
- **skärmläsaren får veta när en vara visas** — statusraden är nu `role="status"`
  och läser upp "Vara 3 av 11: <titel>".
- **Fokus flyttas till varans rubrik** när detaljvyn öppnas.

### Fixat
- **"Tillbaka" hoppar inte längre till toppen.** Scroll-läget sparas och
  återställs, och fokus går tillbaka till kortet man öppnade.

### Ändrat
- Testet har 6 nya kontroller för tangentbord och skärmläsare, totalt 49.

---

## [2.1.2] — 2026-12-31

### Fixat
- **"Laddar…" låg kvar under rubriken** efter att sidan laddats klart. Statusraden
  töms och döljs nu när listan är ritad, och används bara för felbesked.
- **Ett överflödigt `</div>`** efter statusraderna gjorde att webbläsaren hamnade i
  ett udda läge med obalanserad markup. Strukturen är nu korrekt.

### Ändrat
- Testet har 2 nya kontroller för statusraden, totalt 43.

---

## [2.1.1] — 2026-12-31

### Nytt
- **Piltangenterna bläddrar i detaljvyn.** Vänster- och högerpil tar dig till varan
  före och efter, samma som knapparna. **Escape** stänger detaljvyn.

### Ändrat
- I ändarna av listan släpper piltangenterna igenom som vanligt, så sidan kan
  fortfarande scrollas med tangentbordet. Med Ctrl, Alt eller Cmd inblandat
  händer ingenting — webbläsarens egna kortkommandon fungerar som förut.
- Testet har 17 nya kontroller för tangentbordet, totalt 41.

---

## [2.1.0] — 2026-12-31

### Nytt
- **Bläddra mellan varor i detaljvyn.** Knapparna **◀ Föregående** och **Nästa ▶**
  tar dig till varan före och efter utan att gå tillbaka till listan. En räknare
  visar läget, t.ex. "3 av 11". Knapparna är gråtonade i ändarna av listan och
  följer det valda kategorifiltret.

### Borttaget
- `publish.mjs` och `generera.mjs` — de skrev base64-bilder och byggde in datan i
  `marknad.html`, som inte längre finns. Sidan visar nu bilder från `bilder/`.
- `release.ps1` — läste versionen ur `marknad.html` och kunde inte köras längre.
- `test/marknad.test.mjs` — testade `marknad.html`; kraschade vid start.
  Det aktiva testet är `test/statisk.test.mjs`.

### Ändrat
- Färdigheten `saljobjekt` beskriver nu den statiska sidan: datan läggs in i
  `index.html` (`window.MARKNAD_DATA`), bilden i `bilder/`, och källan
  `data/marknad-items.json` behåller originalbildens väg och ovalens koordinater.
- `README.md` beskriver den nya strukturen.
- Testet har 13 nya kontroller för navigeringen, totalt 24.

---

## [2.0.0] — 2026-12-30

Sidan är nu en ren statisk säljsida på GitHub Pages. **Brytande:** den lokala
redigeringsfilen och publiceringsskriptet är borta.

### Borttaget
- **Formuläret "Lägg upp en vara"** ur den publicerade sidan. En statisk sida kan
  inte ta emot data; allt som fylldes i sparades bara i besökarens egen webbläsare
  och försvann vid omslag. Formuläret såg dessutom ut att höra till säljaren, vilket
  gav en falsk förväntan. Finns kvar i historiken under taggen `v1.3.3-formular`.
- `marknad.html` — den lokala redigeringsfilen. Den visade samma sak som
  `index.html` men med formulär, och riskerade att komma i ofas med den.
  En sida, en källa.
- `publicera.mjs` — ett mellanlager som bara körde git-kommandon. `index.html`
  genereras direkt i stället. Skriptet kopierade dessutom `marknad.html` till
  repot, så redigeringsfilen låg ute på webben utan att vara avsedd för det.

### Ändrat
- `data/marknad-items.json` innehåller inte längre bilddata: **1,58 MB → 7 kB**.
  Filen har nu referenser till originalbilderna och ovalernas koordinater.
  Bilderna bäddas bara in i `index.html`, där de faktiskt behövs.
- `index.html` byggs från `statisk-skript.js` och ritar skyltfönstret: rubrik,
  kategorifilter, varor och detaljvy.

### Tillagt
- `test/statisk.test.mjs` — elva kontroller att den statiska sidan ritar rätt.
- `.gitignore` utesluter föremålsbilderna men versionshanterar `data/`.

## [1.1.2] — 2026-12-29

### Rättat
- **Sidan såg ut att vara "trasig" i förhandsvisningen.** I vissa vyer (t.ex. en förhandsvisningspanel eller en inbäddad iframe) blockerar webbläsaren `localStorage`. Sidan tolkade det som ett allvarligt fel och dolde hela formuläret, med texten "Den här webbläsaren tillåter inte lokal lagring". Nu visas formuläret ändå, allt går att fylla i och prova, och en tydlig varning förklarar att varorna inte sparas i den vyn.
- Skärmen kraschade inte längre om det saknade elementet för varningen inte finns.

### Tillagt
- 7 nya tester för läget utan lagring (51 totalt).

## [1.1.1] — 2026-12-24

### Rättat
- **Webbläsaren kunde visa en gammal kopia av sidan** efter en uppdatering. Webbläsare cachar lokala `file://`-sidor, så förhandsvisningen kunde visa 1.0.2 fast filen på disken var 1.1.0. Sidan har nu `no-cache`/`no-store`-taggar, så du alltid ser den senaste versionen.

## [1.1.0] — 2026-12-24

Formuläret enligt referensbilden (`docs/referens-formular.png`), plus städning av mappen.

### Tillagt
- **Tydliga sektionsrubriker**: "Lägg upp en vara" och "Varor till salu" som egna `<h2>`, i stället för en liten rubrik inuti panelen.
- **Eget fältblock per uppgift**: varje etikett står ovanför sitt fält, kopplad med `<label for>` så att klick på etiketten fokuserar fältet och skärmläsare läser rätt. Förut låg fältet inuti etiketten utan luft.
- **Teckenräknare** under beskrivningen (`0/1000`), som varnar i rött när man närmar sig gränsen.
- **Förhandsvisning av vald bild**, så man ser vad man lägger upp innan man publicerar.
- **Längre beskrivningsruta** (5 rader) med hjälptext om vad som är bra att skriva.
- Skydd mot titlar över 80 tecken, med tydligt besked.

### Rättat
- En sen men misslyckad bildinläsning kunde dölja en giltig förhandsvisning.
- Testharnesket slutade läsa `class`-attribut och `removeAttribute`, vilket gjorde att 44 tester i stället för ett fåtal kördes på felaktig grund.

### Städat
- Dubbletterna i rot (`Min marknadsplats*.html` och `marknadsplats*.zip`) är borta efter att ha verifierats byte-identiska med `legacy/`-filerna, som ligger kvar oförändrade.
- Skärmdumpen som referens finns nu som `docs/referens-formular.png`.

## [1.0.2] — 2026-12-24

Rättar teckenkodningen i filen och två fel som bara visade sig vid återställning.

### Rättat
- **Å, Ä, Ö och emoji visades som skräp** som `ÃƒÂ¤` i webbläsaren. Filen hade sparats dubbelkodad under redigeringen. All text i `marknad.html` är nu korrekt UTF-8 utan BOM, vilket stämmer med `<meta charset="utf-8">`.
- **Listan kunde bli tom efter att man läst in en säkerhetskopia**, om ett kategorifilter låg kvar sedan tidigare. Återställningen går nu alltid tillbaka till ett rent listläge.
- **Detaljvyn kunde stå kvar öppen** efter en återställning och visa en vara som inte längre fanns.
- **Fel vid lagring kunde avbryta tyst**: ett undantag från `localStorage` fångas nu alltid och ger ett begripligt meddelande i stället för att avbryta mitt i publiceringen.

### Tillagt
- Ett testpaket som kör sidans skript i en simulerad webbläsare och kontrollerar 38 scenarier: publicera, validera, filtrera, redigera, säkerhetskopiera och återställa. Se `test/`.

## [1.0.1] — 2026-12-24

Fyra fel som hittades i granskning av 1.0.0.

### Rättat
- **Säkerhetskopia kunde inte läsas in.** `restoreBackup()` skrev till ett element som inte fanns (`stat`), vilket kastade ett fel efter att data sparats. Resultatet var att listan aldrig ritades om — det såg ut som att återställningen misslyckats — och att felaktiga filer gav *ingen* felåterkoppling alls.
- **Redigera kunde skriva sönder en vara.** Fälten skrevs in i objektet *innan* titeln validerades. Tryckte man "Spara" med tom titel kunde följande handling spara en tom titel, och ett tomt prisfält blev `0 kr`.
- **Knapparna Redigera / Ta bort / Såld blev helbredda på mobil** och hamnade under en osynlig rad, så det var lätt att trycka fel.
- **"Såld" visades som sparat** även när det inte kunde sparas (t.ex. fullt lagringsutrymme).

### Tillagt
- Inlästa säkerhetskopior valideras nu: poster utan `id`/`title` slängs, meddelanden och hyllplatser som inte hör till en vara ignoreras, och `locs` normaliseras.
- Panelen visar datum för senaste säkerhetskopia och antal varor.
- Statusrad som bekräftar återställning.

## [1.0.0] — 2026-12-24

Första fristående versionen. **Brytande:** sidan kräver inte längre claude.ai.

### Ändrat (brytande)
- Ersätter `claude.use("user" | "db" | "assets" | "sample")` med `localStorage`. Varor, meddelanden och hyllplatser lagras som JSON under nycklarna `marknad.items`, `marknad.msgs`, `marknad.locs` och `marknad.me`.
- Bilderna krymps fortfarande till max 1200 px JPEG men sparas som data-URL i stället för som blob-id.
- AI-funktionen "✨ Fyll i från bild" är **borttagen** på begäran.

### Tillagt
- Säkerhetskopiering: ladda ner och läs in hela innehållet som JSON-fil.
- Rullar tillbaka i minnet om lagringsutrymmet tar slut, så inget halvskrivet sparas.
- "Rensa alla meddelanden" för en vara.
- Radering av en vara städar även dess meddelanden och hyllplats.

### Bevarat
- Kategorier med filter-chips, hyllplatser, platsfilter, såld-markering, redigera, radera, meddelanden, ljust/mörkt tema och mobil-layout.

## [0.1.0] — 2026-11-29

`legacy/marknad-0.1.0.html` — originalexport, arkiverad oförändrad.

### Tillagt
- Kategorier (Hem & hushåll, Kläder, Trädgård, Verktyg) med filter-chips.
- Intern hyllplats per vara, synlig enbart för ägaren, med platsfilter.

### Ändrat
- Chefsroll kontrolleras med `user.isOwner()` i stället för `user.canEdit()`.

## [0.0.0] — 2026-11-27

`legacy/marknad-0.0.0.html` — äldsta sparade exporten, arkiverad oförändrad.

### Tillagt
- Lista varor, lägga upp vara, redigera, markera såld, meddelanden mellan köpare och säljare, bildkrympning i webbläsaren.
- AI-förslag från bild (krävde claude.ai).
