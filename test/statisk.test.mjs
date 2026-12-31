// statisk.test.mjs — data, innehåll, version och rendering i simulerad DOM.
// Interaktion (fokus, svep, historik, dialog) prövas i interaktion.test.mjs.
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
const bildUrl = (p) => p + "?v=" + encodeURIComponent(META_VERSION);

let failures = 0;
const ok = (namn, villkor, extra = "") => {
  console.log(`${villkor ? "PASS" : "FAIL"}  ${namn}${extra ? "  -> " + extra : ""}`);
  if (!villkor) failures++;
};

// --- källa, data och version ----------------------------------------------------
{
  const kallfil = fs.readFileSync("statisk-skript.js", "utf8");
  ok("statisk-skript.js är identisk med <script>-blocket", kallfil === `<script>${script}</script>`);

  ok("datan i index.html är samma som data/marknad-items.json",
     JSON.stringify(DATA) === JSON.stringify(FIL),
     JSON.stringify(DATA) === JSON.stringify(FIL) ? "" : "kör synken igen");

  const rubrik = (/^## \[([^\]]+)\]/m.exec(CHANGELOG) || [])[1];
  ok("versionen stämmer i meta, version.json (version/artifacts/historik) och CHANGELOG",
     META_VERSION === VERSION.version && VERSION.artifacts?.["index.html"] === VERSION.version
     && VERSION.history?.[0]?.version === VERSION.version && rubrik === VERSION.version,
     `meta=${META_VERSION}, fil=${VERSION.version}, historik=${VERSION.history?.[0]?.version}, CHANGELOG=${rubrik}`);

  ok("sökmotor- och delningsmetadata finns (beskrivning, Open Graph, favicon, noscript)",
     /<meta name="description" content="[^"]{20,}"/.test(html)
     && /property="og:image" content="https:\/\/lassesloppisiby\.se\//.test(html)
     && /property="og:title"/.test(html)
     && /<link rel="icon" href="data:image\/svg\+xml/.test(html)
     && /<noscript>/.test(html));
}

// --- innehåll och datakvalitet --------------------------------------------------
{
  const saknas = [];
  for (const g of DATA.grupper) {
    for (const k of ["bild", "stor"]) if (!g[k] || !fs.existsSync(g[k])) saknas.push(`${g.id}.${k}`);
  }
  ok("alla gruppbilder och förstoringar finns på disk", saknas.length === 0, saknas.join(", "));

  const fel = [];
  for (const g of DATA.grupper) {
    if (!g.objekt?.length) fel.push(`${g.id}: inga objekt`);
    for (const [i, o] of (g.objekt || []).entries()) {
      if (o.nr !== i + 1) fel.push(`${g.id}: rad ${i + 1} har nr ${o.nr}`);
      if (!o.titel || !o.beskrivning || !Number.isInteger(o.pris) || o.pris <= 0) fel.push(`${g.id}#${o.nr}: ofullständig`);
      if (o.titel?.length > 80 || o.beskrivning?.length > 120) fel.push(`${g.id}#${o.nr}: för lång text`);
    }
    if (new Set((g.objekt || []).map((o) => o.titel)).size !== (g.objekt || []).length) fel.push(`${g.id}: dubbletttitel`);
  }
  ok("objekten är kompletta, numrerade 1..n och håller textlängderna", fel.length === 0, fel.join("; "));

  const forbehall = DATA.grupper.map((g) => g.forbehall);
  ok("förbehållet är 'Säljs som de är.' i alla grupper och upprepas inte i objekten",
     forbehall.length > 0 && forbehall.every((x) => x === "Säljs som de är.")
     && DATA.grupper.every((g) => g.objekt.every((o) => !/säljs som de är/i.test(o.beskrivning || ""))),
     forbehall.join(" | "));

  const ORD = { noll: 0, en: 1, ett: 1, två: 2, tre: 3, fyra: 4, fem: 5, sex: 6, sju: 7,
                åtta: 8, nio: 9, tio: 10, elva: 11, tolv: 12, tretton: 13, fjorton: 14, femton: 15 };
  const ordMonster = Object.keys(ORD).join("|");
  const DELAR = [
    { ord: "telefoner", match: (o) => /telefon/i.test(o.titel) && !/telefonjack|telefonkabel|telefonpropp/i.test(o.titel) },
    { ord: "telefonjack", match: (o) => /telefonjack/i.test(o.titel) },
    { ord: "sladd", match: (o) => /telefonkabel/i.test(o.titel) },
  ];
  const antalFel = [];
  for (const g of DATA.grupper) {
    const m = new RegExp(`^\\s*(${ordMonster})\\s+föremål`, "i").exec(g.beskrivning || "");
    if (!m) antalFel.push(`${g.id}: börjar inte med antalet`);
    else if (ORD[m[1].toLowerCase()] !== g.objekt.length) antalFel.push(`${g.id}: säger ${m[1]} men har ${g.objekt.length}`);
    for (const del of DELAR) {
      const dm = new RegExp(`(${ordMonster})\\s+${del.ord}`, "i").exec(g.beskrivning || "");
      if (!dm) continue;
      const verkligt = g.objekt.filter(del.match).length;
      if (ORD[dm[1].toLowerCase()] !== verkligt) antalFel.push(`${g.id}: ${dm[1]} ${del.ord}, har ${verkligt}`);
    }
  }
  ok("beskrivningarna räknar rätt: totalen och namngivna delar", antalFel.length === 0, antalFel.join("; "));

  const bildord = [];
  for (const g of DATA.grupper) {
    for (const t of [g.namn, g.beskrivning, ...g.objekt.map((o) => o.beskrivning)]) {
      if (/foto|\bbild(?:en)?\b|kan inte utläsas/i.test(t || "")) bildord.push(`${g.id}: ${t}`);
    }
  }
  ok("inga beskrivningar talar om bilden i stället för varan", bildord.length === 0, bildord.join(" | "));
}

// --- simulerad DOM --------------------------------------------------------------
class CL {
  constructor() { this.s = new Set(); }
  add(...c) { c.forEach((x) => this.s.add(x)); }
  remove(...c) { c.forEach((x) => this.s.delete(x)); }
  contains(c) { return this.s.has(c); }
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
    this.children.forEach((c) => { c.parent = null; });
    this.children = []; this._text = v == null ? "" : String(v);
  }
  click() { if (this.onclick) this.onclick({ preventDefault() {}, target: this }); }
  setAttribute(k, v) { this.attributes[k] = String(v); }
  getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attributes, k) ? this.attributes[k] : null; }
  removeAttribute(k) { delete this.attributes[k]; }
  focus() {
    let e = this, ansluten = false;
    while (e) { if (e === globalThis.document.body) { ansluten = true; break; } e = e.parent; }
    globalThis.document.activeElement = ansluten ? this : globalThis.document.body;
  }
}

const reg = {};
for (const m of html.matchAll(/<(\w+)([^>]*\bid="([^"]+)"[^>]*)>/g)) {
  if (reg[m[3]]) continue;
  const e = new El(m[1]); e.id = m[3];
  const c = /class="([^"]*)"/.exec(m[2]); if (c) e.className = c[1];
  reg[e.id] = e;
}
const doc = {
  createElement: (t) => new El(t),
  getElementById: (id) => reg[id] || null,
  querySelector: (sel) => (sel === 'meta[name="version"]' ? { content: META_VERSION } : null),
  addEventListener() {},
  body: new El("body"),
  activeElement: null,
};
const historik = { state: null, pushState(s) { this.state = s; }, replaceState(s) { this.state = s; }, back() {} };
const win = {
  scrollTo() {}, pageYOffset: 0, history: historik,
  location: { hash: "", pathname: "/", search: "" }, addEventListener() {},
};
globalThis.window = win;
globalThis.document = doc;
doc.activeElement = doc.body;
for (const id in reg) reg[id].parent = doc.body;
new Function("window", dataBlock)(globalThis.window);

let threw = null;
try { new Function("document", "window", script)(doc, globalThis.window); } catch (e) { threw = e; }

const alla = (rot) => { const out = []; (function walk(e) { out.push(e); e.children.forEach(walk); })(rot); return out; };
const en = (rot, cls) => alla(rot).find((e) => e.classList.contains(cls));
const knapp = (rot, text) => alla(rot).find((e) => e.tagName === "BUTTON" && e.textContent === text);
const kortNu = () => reg.list.children.filter((c) => c.tagName === "DIV");

console.log("=== Startsidan ===");
ok("skriptet körs utan fel", !threw, threw && threw.message);
ok("ingen felstatus visas efter laddning", reg.status.classList.contains("hide") === true && reg.status.textContent === "");

const kort = kortNu();
const kortFel = [];
if (kort.length !== ANTAL_GRUPPER) kortFel.push(`${kort.length} kort av ${ANTAL_GRUPPER}`);
kort.forEach((c, i) => {
  const g = DATA.grupper[i];
  if (c.tabIndex !== 0 || c.getAttribute("role") !== "button") kortFel.push(`${g.id}: inte knapp/tabbart`);
  if (c.getAttribute("aria-label") !== `${g.namn}, ${g.objekt.length} föremål`) kortFel.push(`${g.id}: aria-label`);
  if (!c.textContent.includes(g.namn) || !c.textContent.includes(`${g.objekt.length} föremål`)) kortFel.push(`${g.id}: synlig titel/antal saknas`);
  const im = c.children[0];
  if (!im || im.tagName !== "IMG" || im.src !== bildUrl(g.bild) || im.alt !== "") kortFel.push(`${g.id}: bild/alt`);
});
ok("korten ritas med rätt namn, antal, bild och knappsemantik", kortFel.length === 0, kortFel.join("; "));
ok("kategorichipsen byggs från datan och Alla är vald",
   reg.chips.children.length === new Set(DATA.grupper.map((g) => g.kategori)).size + 1
   && reg.chips.children[0].textContent === "Alla"
   && reg.chips.children[0].getAttribute("aria-pressed") === "true"
   && reg.chips.children.slice(1).every((b) => b.getAttribute("aria-pressed") === "false"));

console.log("=== Gruppvyn ===");
for (let gi = 0; gi < ANTAL_GRUPPER; gi++) {
  const g = DATA.grupper[gi];
  kort[gi].click();
  const h2 = alla(reg.detail).find((e) => e.tagName === "H2");
  const stor = en(reg.detail, "kan-klickas");
  const ol = en(reg.detail, "objekt");
  ok(`${g.id}: visar rätt namn, ringbild, alt och antal rader`,
     h2?.textContent === g.namn && stor?.src === bildUrl(g.stor) && ol?.children.length === g.objekt.length
     && stor?.alt.includes(g.namn) && /numrerade röda ringar/.test(stor?.alt || ""),
     `${h2?.textContent} | ${stor?.src} | ${ol?.children.length} rader`);

  let raderRätt = !!ol && ol.children.length === g.objekt.length, radFel = "";
  g.objekt.forEach((o, i) => {
    const li = ol?.children[i];
    const väntatPris = Number(o.pris).toLocaleString("sv-SE") + " kr";
    if (!li || en(li, "nr")?.textContent !== String(o.nr) || en(li, "otitel")?.textContent !== o.titel
        || en(li, "omu")?.textContent !== o.beskrivning || en(li, "opris")?.textContent !== väntatPris) {
      raderRätt = false;
      radFel = `rad ${i + 1}`;
    }
  });
  ok(`${g.id}: alla ${g.objekt.length} rader visar rätt nummer, titel, beskrivning och pris`, raderRätt, radFel);

  const info = en(reg.detail, "info");
  const fb = en(reg.detail, "forbehall");
  ok(`${g.id}: förbehållet står en gång, sist i gruppen`,
     !!fb && fb.textContent === g.forbehall && info?.children.slice(-1)[0] === fb
     && reg.detail.textContent.split(g.forbehall).length - 1 === 1);

  knapp(reg.detail, "← Tillbaka").click();
  ok(`${g.id}: Tillbaka stänger gruppvyn`, reg.detail.classList.contains("hide") === true
     && reg.list.classList.contains("hide") === false && kortNu().length === ANTAL_GRUPPER);
}

console.log("=== Kategorifiltret ===");
{
  const kategori = DATA.grupper[0].kategori;
  const väntade = DATA.grupper.filter((g) => g.kategori === kategori);
  knapp(reg.chips, kategori).click();
  ok("filtret visar bara vald kategori och markerar chipen",
     kortNu().length === väntade.length
     && knapp(reg.chips, kategori)?.getAttribute("aria-pressed") === "true"
     && knapp(reg.chips, "Alla")?.getAttribute("aria-pressed") === "false");
  knapp(reg.chips, "Alla").click();
  ok("Alla visar alla grupper igen", kortNu().length === ANTAL_GRUPPER
     && knapp(reg.chips, "Alla")?.getAttribute("aria-pressed") === "true");
}

console.log(failures === 0 ? "\nALLA TESTER GICK IGENOM" : `\n${failures} TEST MISSLYCKADES`);
process.exit(failures ? 1 : 0);
