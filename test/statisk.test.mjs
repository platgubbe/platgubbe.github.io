// Kör den statiska index.html i en simulerad DOM och kontrollerar att listan ritas.
import fs from "node:fs";

const html = new TextDecoder("utf-8").decode(fs.readFileSync("index.html"));
const dataBlock = html.match(/<script id="marknad-data">([\s\S]*?)<\/script>/)[1];
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

let failures = 0;
const ok = (n, c, x = "") => { console.log(`${c ? "PASS" : "FAIL"}  ${n}${x ? "  -> " + x : ""}`); if (!c) failures++; };

class CL {
  constructor() { this.s = new Set(); }
  add(...c) { c.forEach(x => this.s.add(x)); }
  remove(...c) { c.forEach(x => this.s.delete(x)); }
  contains(c) { return this.s.has(c); }
  toggle(c) { this.s.has(c) ? this.s.delete(c) : this.s.add(c); }
}
class El {
  constructor(tag = "div") {
    this.tagName = tag.toUpperCase(); this.children = []; this.parent = null; this.id = "";
    this.classList = new CL(); this.style = {}; this.attributes = {}; this.onclick = null;
    this._text = ""; this._value = ""; this.src = "";
  }
  get className() { return [...this.classList.s].join(" "); }
  set className(v) { this.classList = new CL(); String(v || "").split(/\s+/).filter(Boolean).forEach(c => this.classList.add(c)); }
  appendChild(c) { c.parent = this; this.children.push(c); if (c.id) reg[c.id] = c; return c; }
  get textContent() { return this.children.length ? this.children.map(c => c.textContent).join("") : this._text; }
  set textContent(v) { this.children = []; this._text = v == null ? "" : String(v); }
  text() { return this._text + " " + this.children.map(c => c.text()).join(" "); }
  click() { if (this.onclick) this.onclick({ preventDefault() {} }); }
}

const reg = {};
for (const m of html.matchAll(/<(\w+)([^>]*\bid="([^"]+)"[^>]*)>/g)) {
  const id = m[3];
  if (reg[id]) continue;
  const e = new El(m[1]); e.id = id;
  const c = /class="([^"]*)"/.exec(m[2]); if (c) e.className = c[1];
  reg[id] = e;
}

const doc = {
  createElement: t => new El(t),
  createTextNode: t => { const e = new El("#text"); e._text = String(t); return e; },
  getElementById: id => reg[id] || null,
  body: new El("body"),
};
globalThis.window = { scrollTo() {} };
globalThis.document = doc;

new Function("window", dataBlock)(globalThis.window);

let threw = null;
try {
  const fn = new Function("document", "window", script);
  fn(doc, globalThis.window);
} catch (e) { threw = e; }

console.log("=== Statisk sida (index.html) ===");
ok("skriptet körs utan fel", !threw, threw && threw.message);
const kort = reg.list.children.filter(c => c.tagName === "DIV");
ok("elva varor i listan", kort.length === 11, String(kort.length));
const txt = reg.list.text().replace(/\s+/g, " ");
ok("brickan syns", /Rund bricka/.test(txt));
ok("pris formaterat", /120 kr/.test(txt));
ok("såld-status inte satt", !/Såld/.test(txt));
ok("alla har bild", kort.every(c => c.children[0] && c.children[0].tagName === "IMG"));
ok("hyllplats visas inte", !/test 2 flera saker/.test(txt));
ok("kategorichips ritas", reg.chips.children.length >= 2, String(reg.chips.children.length));

// klick ska öppna detaljvyn
if (kort[0]) {
  let klickFel = null;
  try { kort[0].click(); } catch (e) { klickFel = e; }
  ok("klick på kort öppnar detaljvy", !klickFel && !reg.detail.classList.contains("hide"), klickFel && klickFel.message);
  const d = reg.detail.text().replace(/\s+/g, " ");
  ok("detaljvyn har titel och beskrivning", /Rund bricka/.test(d) && /silvrig metall/.test(d), d.slice(0, 80));
  ok("detaljvyn läcker inte hyllplats", !/test 2/.test(d));
}

console.log(failures === 0 ? "\nALLA TESTER GICK IGENOM" : `\n${failures} TEST MISSLYCKADES`);
process.exit(failures ? 1 : 0);
