// Kör den statiska index.html i en simulerad DOM och kontrollerar att
// startsidan ritar grupperna, att gruppvyn visar bilden och objektlistan,
// och att data, version och innehåll stämmer.
import fs from "node:fs";

const html = new TextDecoder("utf-8").decode(fs.readFileSync("index.html"));
const dataBlock = html.match(/<script id="marknad-data">([\s\S]*?)<\/script>/)[1];
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
const DATA = JSON.parse(dataBlock.match(/window\.MARKNAD_DATA=(\s*\{[\s\S]*\});?\s*$/)[1]);
const FIL = JSON.parse(fs.readFileSync("data/marknad-items.json", "utf8"));
const VERSION = JSON.parse(fs.readFileSync("version.json", "utf8"));
const CHANGELOG = fs.readFileSync("CHANGELOG.md", "utf8");
const META_VERSION = (/<meta name="version" content="([^"]+)"/.exec(html) || [])[1];
const ANTAL_GRUPPER = DATA.grupper.length;
const ANTAL_OBJEKT = DATA.grupper.reduce((n, g) => n + g.objekt.length, 0);
const bildUrl = (p) => p + "?v=" + encodeURIComponent(META_VERSION);

let failures = 0;
const ok = (n, c, x = "") => {
  console.log(`${c ? "PASS" : "FAIL"}  ${n}${x ? "  -> " + x : ""}`);
  if (!c) failures++;
};
// --- källfiler, data och version -------------------------------------------------
{
  const kallfil = fs.readFileSync("statisk-skript.js", "utf8");
  ok("statisk-skript.js är identisk med <script>-blocket", kallfil === `<script>${script}</script>`,
     kallfil === `<script>${script}</script>` ? "" : "filerna har drivit isär");

  // Den vanligaste fällan: någon ändrar bara JSON-filen, eller bara HTML-datan.
  ok("datan i index.html är samma som data/marknad-items.json",
     JSON.stringify(DATA) === JSON.stringify(FIL),
     JSON.stringify(DATA) === JSON.stringify(FIL) ? "" : "kör synken igen");

  const meta = META_VERSION;
  ok("versionen stämmer i meta, version.json, artifacts och historiken",
     meta === VERSION.version && VERSION.artifacts?.["index.html"] === VERSION.version
     && VERSION.history?.[0]?.version === VERSION.version,
     `meta=${meta}, fil=${VERSION.version}, artifacts=${VERSION.artifacts?.["index.html"]}, historik=${VERSION.history?.[0]?.version}`);

  const rubrik = (/^## \[([^\]]+)\]/m.exec(CHANGELOG) || [])[1];
  ok("CHANGELOG:s senaste rubrik är samma version", rubrik === VERSION.version,
     `CHANGELOG=${rubrik}, version.json=${VERSION.version}`);

  ok("sidhuvudet har ingen gammal tom #ver-länk kvar", !/id="ver"|class="ver"/.test(html));
  ok("den trasiga .panel-regeln är borta", !/\.panel\s*\n\s*\.panel\s/.test(html));
  ok("storbildsöverlägget ligger utanför <main>", html.indexOf('id="storbild"') > html.indexOf("</main>"));
  ok("sidan har en beskrivning för sökmotorer", /<meta name="description" content="[^"]{20,}"/.test(html));
  ok("sidan har Open Graph-bild och titel", /property="og:image" content="https:\/\/lassesloppisiby\.se\//.test(html)
     && /property="og:title"/.test(html));
  ok("sidan har en favicon", /<link rel="icon" href="data:image\/svg\+xml/.test(html));
  ok("sidan visar ett meddelande när JavaScript är avstängt", /<noscript>/.test(html));
}

// --- innehåll och datakvalitet --------------------------------------------------
{
  const saknas = [];
  for (const g of DATA.grupper) {
    if (g.bild && !fs.existsSync(g.bild)) saknas.push(g.bild);
    if (g.stor && !fs.existsSync(g.stor)) saknas.push(g.stor);
  }
  ok("alla gruppbilder finns på disk", saknas.length === 0, saknas.join(", "));
  ok("alla grupper har en förstoring", DATA.grupper.every((g) => !!g.stor),
     DATA.grupper.filter((g) => !g.stor).map((g) => g.id).join(", "));
  ok("alla grupper har minst ett objekt",
     DATA.grupper.every((g) => Array.isArray(g.objekt) && g.objekt.length > 0));
  ok("alla objekt har nummer, titel och pris",
     DATA.grupper.every((g) => g.objekt.every((o) => o.nr && o.titel && typeof o.pris === "number")));
  const oNumrerade = DATA.grupper.every((g) => g.objekt.every((o, i) => o.nr === i + 1));
  ok("objekten är numrerade 1, 2, 3 …", oNumrerade);
  const dubbletter = DATA.grupper.filter((g) => {
    const t = g.objekt.map((o) => o.titel);
    return new Set(t).size !== t.length;
  });
  ok("inga objekt har samma titel inom en grupp", dubbletter.length === 0,
     dubbletter.map((g) => g.id).join(", "));

  ok("alla objekt har en beskrivning",
     DATA.grupper.every((g) => g.objekt.every((o) => (o.beskrivning || "").length > 5)));
  ok("alla priser är positiva heltal",
     DATA.grupper.every((g) => g.objekt.every((o) => Number.isInteger(o.pris) && o.pris > 0)));
  ok("alla titlar är högst 80 tecken",
     DATA.grupper.every((g) => g.objekt.every((o) => o.titel.length <= 80)));
  ok("alla objektbeskrivningar är högst 120 tecken",
     DATA.grupper.every((g) => g.objekt.every((o) => o.beskrivning.length <= 120)));

  const forbjudna = [];
  for (const g of DATA.grupper) {
    const texter = [g.beskrivning, g.namn, ...g.objekt.map((o) => o.beskrivning)];
    for (const t of texter) {
      if (/foto|\bbild(?:en)?\b|kan inte utläsas/i.test(t || "")) forbjudna.push(`${g.id}: ${t}`);
    }
  }
  ok("inga beskrivningar talar om bilden i stället för varan", forbjudna.length === 0, forbjudna.join(" | "));

  // Förbehållet står en gång per grupp och är samma för alla grupper.
  const forbehall = DATA.grupper.map((g) => g.forbehall);
  ok("alla grupper har samma förbehåll", new Set(forbehall).size === 1 && !!forbehall[0],
     forbehall.join(" | "));
  ok("förbehållet är 'Säljs som de är.'", forbehall[0] === "Säljs som de är.", String(forbehall[0]));
  const forbehallIListan = DATA.grupper.filter((g) =>
    g.objekt.some((o) => new RegExp(g.forbehall, "i").test(o.beskrivning || "")));
  ok("förbehållet upprepas inte i objekten", forbehallIListan.length === 0,
     forbehallIListan.map((g) => g.id).join(", "));

  const utanPlats = DATA.grupper.filter((g) => !g.plats);
  ok("alla grupper har en hyllplats", utanPlats.length === 0, utanPlats.map((g) => g.id).join(", "));
}

// --- beskrivningarna ska räkna rätt: totalen och de namngivna delarna -----------
{
  const ORD = {
    noll: 0, en: 1, ett: 1, två: 2, tre: 3, fyra: 4, fem: 5, sex: 6, sju: 7,
    åtta: 8, nio: 9, tio: 10, elva: 11, tolv: 12, tretton: 13, fjorton: 14, femton: 15,
  };
  const ordMonster = Object.keys(ORD).join("|");
  const fel = [];
  for (const g of DATA.grupper) {
    const m = new RegExp(`^\\s*(${ordMonster})\\s+föremål`, "i").exec(g.beskrivning || "");
    if (!m) { fel.push(`${g.id}: beskrivningen börjar inte med antalet`); continue; }
    const sagt = ORD[m[1].toLowerCase()];
    if (sagt !== g.objekt.length) fel.push(`${g.id}: säger ${m[1]} men har ${g.objekt.length}`);
  }
  ok("beskrivningen räknar rätt antal föremål", fel.length === 0, fel.join("; "));

  // Delarna i uppräkningen, t.ex. "sex telefoner" och "två telefonjack".
  const DELAR = [
    { ord: "telefoner", match: (o) => /telefon/i.test(o.titel) && !/telefonjack|telefonkabel|telefonpropp/i.test(o.titel) },
    { ord: "telefonjack", match: (o) => /telefonjack/i.test(o.titel) },
    { ord: "sladd", match: (o) => /telefonkabel/i.test(o.titel) },
  ];
  for (const g of DATA.grupper) {
    for (const del of DELAR) {
      const m = new RegExp(`(${ordMonster})\\s+${del.ord}`, "i").exec(g.beskrivning || "");
      if (!m) continue;
      const sagt = ORD[m[1].toLowerCase()];
      const verkligt = g.objekt.filter(del.match).length;
      ok(`beskrivningen räknar ${del.ord} rätt (${g.id})`, sagt === verkligt,
         `säger ${m[1]} (${sagt}), har ${verkligt}`);
    }
  }

  // Slutsatsen av F1 i granskningen: g2 har sex telefonrader.
  const g2 = DATA.grupper.find((g) => g.id === "g2");
  if (g2) {
    const telefoner = g2.objekt.filter((o) => /telefon/i.test(o.titel)
      && !/telefonjack|telefonkabel|telefonpropp/i.test(o.titel)).length;
    ok("g2-beskrivningen säger sex telefoner och listan har sex",
       /sex telefoner/.test(g2.beskrivning) && telefoner === 6, `${telefoner} telefonrader`);
  }
}

// --- simulerad DOM --------------------------------------------------------------
class CL {
  constructor() { this.s = new Set(); }
  add(...c) { c.forEach((x) => this.s.add(x)); }
  remove(...c) { c.forEach((x) => this.s.delete(x)); }
  contains(c) { return this.s.has(c); }
  toggle(c) { this.s.has(c) ? this.s.delete(c) : this.s.add(c); }
}
class El {
  constructor(tag = "div") {
    this.tagName = tag.toUpperCase(); this.children = []; this.parent = null; this.id = "";
    this.classList = new CL(); this.style = {}; this.attributes = {}; this.onclick = null;
    this._text = ""; this.src = ""; this.alt = ""; this.tabIndex = -1;
  }
  get className() { return [...this.classList.s].join(" "); }
  set className(v) {
    this.classList = new CL();
    String(v || "").split(/\s+/).filter(Boolean).forEach((c) => this.classList.add(c));
  }
  appendChild(c) { c.parent = this; this.children.push(c); if (c.id) reg[c.id] = c; return c; }
  get textContent() { return this.children.length ? this.children.map((c) => c.textContent).join("") : this._text; }
  set textContent(v) {
    // Precis som i en riktig DOM kopplas barnen bort när föräldern töms.
    this.children.forEach((c) => { c.parent = null; });
    this.children = []; this._text = v == null ? "" : String(v);
  }
  text() { return this._text + " " + this.children.map((c) => c.text()).join(" "); }
  click() { if (this.onclick) this.onclick({ preventDefault() {}, target: this }); }
  setAttribute(k, v) { this.attributes[k] = String(v); }
  getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attributes, k) ? this.attributes[k] : null; }
  removeAttribute(k) { delete this.attributes[k]; }
  ärAnsluten() {
    let e = this;
    while (e) { if (e === globalThis.document.body) return true; e = e.parent; }
    return false;
  }
  focus() {
    // Ett borttaget element går inte att fokusera - fokus hamnar på body.
    globalThis.document.activeElement = this.ärAnsluten() ? this : globalThis.document.body;
  }
  keydown(key) {
    const e = { key, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, target: this };
    if (this.onkeydown) this.onkeydown(e);
    return e;
  }
}

const reg = {};
for (const m of html.matchAll(/<(\w+)([^>]*\bid="([^"]+)"[^>]*)>/g)) {
  const id = m[3];
  if (reg[id]) continue;
  const e = new El(m[1]); e.id = id;
  const c = /class="([^"]*)"/.exec(m[2]); if (c) e.className = c[1];
  reg[id] = e;
}

const lyssnare = {};
const doc = {
  createElement: (t) => new El(t),
  createTextNode: (t) => { const e = new El("#text"); e._text = String(t); return e; },
  getElementById: (id) => reg[id] || null,
  querySelector: (sel) => (sel === 'meta[name="version"]' ? { content: META_VERSION } : null),
  addEventListener: (typ, fn) => { (lyssnare[typ] ||= []).push(fn); },
  body: new El("body"),
  activeElement: null,
};
const händelser = {};
const historik = {
  state: null,
  pushState(s) { this.state = s; },
  replaceState(s) { this.state = s; },
  back() { this.backAnrop = (this.backAnrop || 0) + 1; },
};
const win = {
  scrollTo() {}, pageYOffset: 0,
  history: historik,
  location: { hash: "", pathname: "/", search: "" },
  addEventListener: (typ, fn) => { (händelser[typ] ||= []).push(fn); },
};
globalThis.window = win;
globalThis.document = doc;
doc.activeElement = doc.body;
// De statiska elementen ligger i body; dynamiska barn hänger på dem.
for (const id in reg) reg[id].parent = doc.body;

new Function("window", dataBlock)(globalThis.window);

let threw = null;
try {
  new Function("document", "window", script)(doc, globalThis.window);
} catch (e) { threw = e; }

const alla = (rot) => { const out = []; (function walk(e) { out.push(e); e.children.forEach(walk); })(rot); return out; };
const en = (rot, cls) => alla(rot).find((e) => e.classList.contains(cls));
const knapp = (rot, text) => alla(rot).find((e) => e.tagName === "BUTTON" && e.textContent === text);
const kortNu = () => reg.list.children.filter((c) => c.tagName === "DIV");
const tangent = (key, target = doc.body, shiftKey = false) => {
  const e = { key, shiftKey, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, target };
  (lyssnare.keydown || []).forEach((fn) => fn(e));
  return e;
};

console.log("=== Startsidan ===");
ok("skriptet körs utan fel", !threw, threw && threw.message);

const kort = kortNu();
ok(`${ANTAL_GRUPPER} gruppkort ritas`, kort.length === ANTAL_GRUPPER, String(kort.length));
ok("korten går att tabba till", kort.every((c) => c.tabIndex === 0));
ok("korten har role=button", kort.every((c) => c.getAttribute("role") === "button"));
ok("korten har rätt aria-label", kort.every((c, i) => c.getAttribute("aria-label") === DATA.grupper[i].namn + ", " + DATA.grupper[i].objekt.length + " föremål"));
ok("korten bär gruppens id", kort.every((c, i) => c.getAttribute("data-gid") === DATA.grupper[i].id));
ok("korten har en bild", kort.every((c) => c.children[0] && c.children[0].tagName === "IMG"));
ok("kortbilden har tom alt (namnet räcker)", kort.every((c) => c.children[0].alt === ""));
ok("kortbilden har måtten 900×900 som attribut", kort.every((c) => c.children[0].getAttribute("width") === "900" && c.children[0].getAttribute("height") === "900"));
ok("kortbilden är gruppens bild utan ringar", kort.every((c, i) => c.children[0].src === bildUrl(DATA.grupper[i].bild)));
ok("kortbildens adress har versionsnummer mot cache", kort.every((c) => c.children[0].src.endsWith("?v=" + encodeURIComponent(META_VERSION))));
ok("kategorichips ritas", reg.chips.children.length >= 1, String(reg.chips.children.length));
ok("chipsen visar valt tillstånd med aria-pressed", reg.chips.children[0].getAttribute("aria-pressed") === "true"
   && reg.chips.children.slice(1).every((b) => b.getAttribute("aria-pressed") === "false"));
ok("statusraden döljs när sidan är klar", reg.status.classList.contains("hide") === true);
ok("storbildsöverlägget är dolt från början", reg.storbild.classList.contains("hide") === true);
ok("live-regionen är tom från början", reg.live.textContent === "");

// --- gruppvyn, en grupp i taget -------------------------------------------------
console.log("=== Gruppvyn ===");
for (let gi = 0; gi < ANTAL_GRUPPER; gi++) {
  const g = DATA.grupper[gi];
  const card = kort[gi];

  card.focus();
  card.click();
  ok(`${g.id}: klick på kortet öppnar gruppvyn`, reg.detail.classList.contains("hide") === false);
  ok(`${g.id}: startsidans lista, chips och rubrik döljs`,
     reg.list.classList.contains("hide") && reg.chips.classList.contains("hide") && reg.sect.classList.contains("hide"));

  const h2 = alla(reg.detail).find((e) => e.tagName === "H2");
  ok(`${g.id}: gruppvyn visar gruppens namn`, !!h2 && h2.textContent === g.namn);
  ok(`${g.id}: rubriken får fokus`, doc.activeElement === h2);
  ok(`${g.id}: räknaren stämmer`, en(reg.detail, "pos")?.textContent === `${gi + 1} av ${ANTAL_GRUPPER}`,
     en(reg.detail, "pos")?.textContent);

  const stor = alla(reg.detail).find((e) => e.tagName === "IMG" && e.classList.contains("kan-klickas"));
  ok(`${g.id}: gruppvyn visar bilden med ringarna`, !!stor && stor.src === bildUrl(g.stor));
  ok(`${g.id}: gruppbilden har talande alt`, !!stor && stor.alt.includes(g.namn) && /numrerade röda ringar/.test(stor.alt));
  ok(`${g.id}: gruppbilden har måtten 1400×1400`, !!stor && stor.getAttribute("width") === "1400" && stor.getAttribute("height") === "1400");
  ok(`${g.id}: bilden går att tabba till`, !!stor && stor.tabIndex === 0);
  ok(`${g.id}: bilden har aria-label för förstoringen`, !!stor && stor.getAttribute("aria-label") === "Visa större bild av " + g.namn);

  const ol = alla(reg.detail).find((e) => e.tagName === "OL");
  ok(`${g.id}: objektlistan ritas`, !!ol);
  ok(`${g.id}: listan har ett li per objekt`, !!ol && ol.children.length === g.objekt.length,
     ol && `${ol.children.length} av ${g.objekt.length}`);

  if (ol) {
    let alltRätt = true, fel = "";
    g.objekt.forEach((o, i) => {
      const li = ol.children[i];
      const nr = en(li, "nr")?.textContent;
      const titel = en(li, "otitel")?.textContent;
      const besk = en(li, "omu")?.textContent;
      const pris = en(li, "opris")?.textContent;
      const väntatPris = Number(o.pris).toLocaleString("sv-SE") + " kr";
      if (nr !== String(o.nr) || titel !== o.titel || besk !== o.beskrivning || pris !== väntatPris) {
        alltRätt = false;
        fel = `rad ${i + 1}: ${nr}/${titel}/${pris}`;
      }
    });
    ok(`${g.id}: alla ${g.objekt.length} rader visar rätt nummer, titel, beskrivning och pris`, alltRätt, fel);
  }

  const fb = en(reg.detail, "forbehall");
  ok(`${g.id}: förbehållet står sist i gruppen`, !!fb && fb.textContent === g.forbehall
     && alla(reg.detail).find((e) => e.classList.contains("info"))?.children.slice(-1)[0] === fb);
  ok(`${g.id}: förbehållet står en gång`, reg.detail.textContent.split(g.forbehall).length - 1 === 1,
     String(reg.detail.textContent.split(g.forbehall).length - 1));

  // Förstoringen
  ok(`${g.id}: förstoringen är stängd innan man klickar`, reg.storbild.classList.contains("hide") === true);
  stor.focus();
  stor.click();
  ok(`${g.id}: klick på bilden öppnar förstoringen`, reg.storbild.classList.contains("hide") === false);
  const storBild = en(reg.storbild, "stor-bild");
  ok(`${g.id}: förstoringen visar samma bild`, !!storBild && storBild.src === bildUrl(g.stor));
  ok(`${g.id}: förstoringens bild har talande alt`, !!storBild && /numrerade röda ringar/.test(storBild.alt));
  const stang = knapp(reg.storbild, "✕ Stäng");
  ok(`${g.id}: fokus hamnar på Stäng`, !!stang && doc.activeElement === stang);
  ok(`${g.id}: bakgrunden låses`, String(doc.body.style.overflow) === "hidden");
  ok(`${g.id}: sidhuvud och huvud görs inert medan förstoringen är öppen`,
     reg.sidhuvud.getAttribute("inert") !== null && reg.huvud.getAttribute("inert") !== null
     && reg.sidhuvud.getAttribute("aria-hidden") === "true" && reg.huvud.getAttribute("aria-hidden") === "true");
  ok(`${g.id}: sidhuvud och huvud ligger utanför dialogen`, !alla(reg.storbild).includes(reg.huvud));
  tangent("Escape", stang);
  ok(`${g.id}: Escape stänger förstoringen`, reg.storbild.classList.contains("hide") === true);
  ok(`${g.id}: Escape stänger inte gruppvyn samtidigt`, reg.detail.classList.contains("hide") === false);
  ok(`${g.id}: bakgrunden låses upp`, String(doc.body.style.overflow) === "");
  ok(`${g.id}: inert tas bort igen`, reg.sidhuvud.getAttribute("inert") === null && reg.huvud.getAttribute("inert") === null);
  ok(`${g.id}: fokus återgår till bilden`, doc.activeElement === stor);

  // Stäng gruppen - varvar Escape och Tillbaka-knappen.
  if (gi % 2 === 0) {
    tangent("Escape", stor);
  } else {
    const back = alla(reg.detail).find((e) => e.tagName === "BUTTON" && /Tillbaka/.test(e.textContent));
    ok(`${g.id}: Tillbaka-knappen finns`, !!back);
    back.click();
  }
  ok(`${g.id}: gruppvyn stängs och startsidan visas`, reg.detail.classList.contains("hide") === true
     && reg.list.classList.contains("hide") === false && reg.chips.classList.contains("hide") === false
     && reg.sect.classList.contains("hide") === false);
  ok(`${g.id}: fokus återgår till kortet man kom från`, doc.activeElement === card,
     doc.activeElement === card ? "" : `aktiv=${doc.activeElement?.tagName}.${doc.activeElement?.className}`);
  ok(`${g.id}: live-regionen tömms`, reg.live.textContent === "");
}

// --- piltangenter mellan grupper (utan filter) -----------------------------------
console.log("=== Piltangenter ===");
{
  const card = kort[0];
  card.focus();
  card.click();
  tangent("ArrowRight", doc.body);
  ok("högerpil byter till nästa grupp", alla(reg.detail).find((e) => e.tagName === "H2")?.textContent === DATA.grupper[1].namn
     && en(reg.detail, "pos")?.textContent === `2 av ${ANTAL_GRUPPER}`);
  tangent("ArrowRight", doc.body);
  ok("högerpil i sista gruppen stannar där", alla(reg.detail).find((e) => e.tagName === "H2")?.textContent === DATA.grupper[1].namn);
  tangent("ArrowLeft", doc.body);
  ok("vänsterpil går tillbaka till första gruppen", alla(reg.detail).find((e) => e.tagName === "H2")?.textContent === DATA.grupper[0].namn);
  tangent("Escape", doc.body);
  ok("Escape stänger och fokuserar kortet", reg.detail.classList.contains("hide") === true && doc.activeElement === card);
}

// --- kategorifiltret -------------------------------------------------------------
console.log("=== Kategorifiltret ===");
{
  const kategori = DATA.grupper[0].kategori;
  const väntade = DATA.grupper.filter((g) => g.kategori === kategori);
  const chip = knapp(reg.chips, kategori);
  ok("kategorichip finns", !!chip);
  if (chip) {
    chip.focus();
    chip.click();
    ok("filtret visar bara vald kategori", kortNu().length === väntade.length,
       `${kortNu().length} av ${väntade.length}`);
    ok("vald chip har aria-pressed=true", knapp(reg.chips, kategori)?.getAttribute("aria-pressed") === "true");
    ok("Alla-chipen har aria-pressed=false", knapp(reg.chips, "Alla")?.getAttribute("aria-pressed") === "false");
    ok("fokus stannar på vald chip efter omritningen", doc.activeElement === knapp(reg.chips, kategori));

    const c = kortNu()[0];
    c.focus();
    c.click();
    ok("gruppvyn visar rätt grupp under filtret", alla(reg.detail).find((e) => e.tagName === "H2")?.textContent === väntade[0].namn);
    ok("räknaren följer filtret (1 av 1)", en(reg.detail, "pos")?.textContent === `1 av ${väntade.length}`,
       en(reg.detail, "pos")?.textContent);
    tangent("ArrowRight", doc.body);
    ok("högerpil går inte utanför filtret", alla(reg.detail).find((e) => e.tagName === "H2")?.textContent === väntade[0].namn);
    tangent("ArrowLeft", doc.body);
    ok("vänsterpil går inte utanför filtret", alla(reg.detail).find((e) => e.tagName === "H2")?.textContent === väntade[0].namn);
    tangent("Escape", doc.body);
    ok("filtret finns kvar efter att gruppen stängts", kortNu().length === väntade.length
       && knapp(reg.chips, kategori)?.getAttribute("aria-pressed") === "true");
    ok("fokus återgår till kortet även under filter", doc.activeElement === c);

    const allaKnapp = knapp(reg.chips, "Alla");
    allaKnapp.focus();
    allaKnapp.click();
    ok("Alla visar alla grupper igen", kortNu().length === ANTAL_GRUPPER);
    ok("Alla-chipen blir markerad", knapp(reg.chips, "Alla")?.getAttribute("aria-pressed") === "true");
    ok("fokus stannar på Alla efter omritningen", doc.activeElement === knapp(reg.chips, "Alla"));
  }
}
ok("antalet objekt stämmer med datan (" + ANTAL_OBJEKT + ")", ANTAL_OBJEKT > 0);

console.log(failures === 0 ? "\nALLA TESTER GICK IGENOM" : `\n${failures} TEST MISSLYCKADES`);
process.exit(failures ? 1 : 0);
