// Kör den statiska index.html i en simulerad DOM och kontrollerar att
// startsidan ritar grupperna och att gruppvyn visar bilden och objektlistan.
import fs from "node:fs";

const html = new TextDecoder("utf-8").decode(fs.readFileSync("index.html"));
const dataBlock = html.match(/<script id="marknad-data">([\s\S]*?)<\/script>/)[1];
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
const DATA = JSON.parse(dataBlock.match(/window\.MARKNAD_DATA=(\s*\{[\s\S]*\});?\s*$/)[1]);
const ANTAL_GRUPPER = DATA.grupper.length;
const SISTA = ANTAL_GRUPPER - 1;

let failures = 0;
const ok = (n, c, x = "") => {
  console.log(`${c ? "PASS" : "FAIL"}  ${n}${x ? "  -> " + x : ""}`);
  if (!c) failures++;
};

// --- källfilen måste vara exakt identisk med <script>-blocket ---
{
  const kallfil = fs.readFileSync("statisk-skript.js", "utf8");
  ok("statisk-skript.js är identisk med <script>-blocket",
     kallfil === `<script>${script}</script>`,
     kallfil === `<script>${script}</script>` ? "" : "filerna har drivit isär");
}

// --- alla bildvägar måste finnas som filer ---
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
}

// --- beskrivningen ska räkna samma antal som det finns objekt ---
// Gruppbeskrivningen inleds med antalet utskrivet ("Elva föremål…", "Tio
// föremål…"). Stämmer det inte luras läsaren om hur mycket som säljs.
{
  const ORD = ["noll","ett","två","tre","fyra","fem","sex","sju","åtta","nio","tio",
               "elva","tolv","tretton","fjorton","femton"];
  const fel = [];
  for (const g of DATA.grupper) {
    const m = /^\s*(\w+)\s+föremål/i.exec(g.beskrivning || "");
    if (!m) { fel.push(`${g.id}: beskrivningen börjar inte med antalet`); continue; }
    const sagt = ORD.indexOf(m[1].toLowerCase());
    if (sagt < 0) { fel.push(`${g.id}: okänt räkneord "${m[1]}"`); continue; }
    if (sagt !== g.objekt.length) {
      fel.push(`${g.id}: säger ${m[1]} men har ${g.objekt.length}`);
    }
  }
  ok("beskrivningen räknar rätt antal föremål", fel.length === 0, fel.join("; "));

  const utanPlats = DATA.grupper.filter((g) => !g.plats);
  ok("alla grupper har en hyllplats", utanPlats.length === 0, utanPlats.map((g) => g.id).join(", "));

  const utanForbehall = DATA.grupper.filter((g) => !g.forbehall);
  ok("alla grupper har ett förbehåll", utanForbehall.length === 0);

  const forbehallIListan = DATA.grupper.filter((g) =>
    g.objekt.some((o) => /säljs som den är/i.test(o.beskrivning || "")));
  ok("förbehållet upprepas inte i objekten", forbehallIListan.length === 0,
     forbehallIListan.map((g) => g.id).join(", "));
}
// --- simulerad DOM ---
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
  set textContent(v) { this.children = []; this._text = v == null ? "" : String(v); }
  text() { return this._text + " " + this.children.map((c) => c.text()).join(" "); }
  click() { if (this.onclick) this.onclick({ preventDefault() {}, target: this }); }
  setAttribute(k, v) { this.attributes[k] = String(v); }
  getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attributes, k) ? this.attributes[k] : null; }
  focus() { globalThis.document.activeElement = this; }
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

const lyssnare = [];
const doc = {
  createElement: (t) => new El(t),
  createTextNode: (t) => { const e = new El("#text"); e._text = String(t); return e; },
  getElementById: (id) => reg[id] || null,
  addEventListener: (typ, fn) => { if (typ === "keydown") lyssnare.push(fn); },
  body: new El("body"),
};
globalThis.window = { scrollTo() {}, pageYOffset: 0 };
globalThis.document = doc;

new Function("window", dataBlock)(globalThis.window);

let threw = null;
try {
  new Function("document", "window", script)(doc, globalThis.window);
} catch (e) { threw = e; }

console.log("=== Startsidan ===");
ok("skriptet körs utan fel", !threw, threw && threw.message);

const kort = reg.list.children.filter((c) => c.tagName === "DIV");
ok(`${ANTAL_GRUPPER} gruppkort ritas`, kort.length === ANTAL_GRUPPER, String(kort.length));
ok("korten går att tabba till", kort.every((c) => c.tabIndex === 0));
ok("korten har role=button", kort.every((c) => c.getAttribute("role") === "button"));
ok("korten har en bild", kort.every((c) => c.children[0] && c.children[0].tagName === "IMG"));
ok("kortbilden har tom alt (namnet räcker)", kort.every((c) => c.children[0].alt === ""));
ok("kortbilden är gruppens bild utan ringar", (() => {
  const srcs = kort.map((c) => c.children[0].src);
  return srcs.every((s) => DATA.grupper.some((g) => g.bild === s));
})());
ok("korten namnges i aria-label", kort.every((c) => /föremål/.test(c.getAttribute("aria-label") || "")),
   kort[0] && kort[0].getAttribute("aria-label"));
ok("kategorichips ritas", reg.chips.children.length >= 1, String(reg.chips.children.length));
ok("statusraden döljs när sidan är klar", reg.status.classList.contains("hide") === true);

// --- gruppvyn ---
if (kort[0]) {
  kort[0].click();
  ok("klick på ett kort öppnar gruppvyn", reg.detail.classList.contains("hide") === false);
  ok("startsidans lista döljs", reg.list.classList.contains("hide") === true);

  const alla = [];
  (function walk(e) { alla.push(e); e.children.forEach(walk); })(reg.detail);

  ok("gruppvyn visar gruppens namn", /Silver|mässing/i.test(reg.detail.text()));
  ok("gruppvyn visar bilden med ringarna", (() => {
    const im = alla.find((e) => e.tagName === "IMG");
    return !!im && im.src === DATA.grupper[0].stor;
  })());
  ok("bilden går att klicka för förstoring", alla.some((e) => e.classList.contains("kan-klickas")));
  ok("bilden går att tabba till", alla.some((e) => e.tagName === "IMG" && e.tabIndex === 0));

  const ol = alla.find((e) => e.tagName === "OL");
  ok("objektlistan ritas", !!ol);
  ok("listan har ett li per objekt",
     !!ol && ol.children.length === DATA.grupper[0].objekt.length,
     ol && `${ol.children.length} av ${DATA.grupper[0].objekt.length}`);

  const d = reg.detail.text();
  for (const o of DATA.grupper[0].objekt.slice(0, 3)) {
    ok(`objekt ${o.nr} syns: ${o.titel.slice(0, 30)}`, d.includes(o.titel));
  }
  ok("priset syns i listan", d.includes("150 kr"));
  ok("förbehållet står en gång i slutet", (() => {
    const n = (d.match(/Säljs som den är/g) || []).length;
    return n === 1;
  })(), String((d.match(/Säljs som den är/g) || []).length));
  ok("förbehållet upprepas inte per objekt",
     DATA.grupper[0].objekt.every((o) => !/Säljs som den är/i.test(o.beskrivning || "")));

  // förstoringen
  const bild = alla.find((e) => e.classList.contains("kan-klickas"));
  ok("förstoringen är stängd innan man klickar", reg.storbild.classList.contains("hide") === true);
  bild.click();
  ok("klick på bilden öppnar förstoringen", reg.storbild.classList.contains("hide") === false);
  ok("bakgrunden låses", String(doc.body.style.overflow) === "hidden");
  const hEsc = (() => {
    const e = { key: "Escape", defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, target: null };
    lyssnare.forEach((fn) => fn(e));
    return e;
  })();
  ok("Escape stänger förstoringen", reg.storbild.classList.contains("hide") === true);
  ok("Escape stänger inte gruppvyn samtidigt", reg.detail.classList.contains("hide") === false);
  ok("bakgrunden låses upp", String(doc.body.style.overflow) === "");

  // tillbaka
  const back = alla.find((e) => e.tagName === "BUTTON" && /Tillbaka/.test(e.text()));
  ok("det finns en Tillbaka-knapp", !!back);
  if (back) {
    back.click();
    ok("Tillbaka går till startsidan", reg.detail.classList.contains("hide") === true
       && reg.list.classList.contains("hide") === false);
  }
}

console.log(failures === 0 ? "\nALLA TESTER GICK IGENOM" : `\n${failures} TEST MISSLYCKADES`);
process.exit(failures ? 1 : 0);
