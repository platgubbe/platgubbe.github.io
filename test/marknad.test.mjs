// Beteendetester för marknad.html.
//
//   node test/marknad.test.mjs marknad.html
//
// Kör sidans skript i en minimal DOM-simulator (ingen webbläsare behövs) och
// kontrollerar att publicera, validera, filtrera, redigera, säkerhetskopiera och
// återställa fungerar. Avslutar med exit-kod 0 om allt går igenom.
import fs from "node:fs";

const html = new TextDecoder("utf-8").decode(fs.readFileSync(process.argv[2]));
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
const htmlIds = [...html.matchAll(/id="([^"]+)"/g)].map(m => m[1]);

// Användarinput skrivs inte till elementets text om det är en behållare
const CONTAINER = new Set(["DIV", "MAIN", "HEADER", "FORM", "SECTION", "BODY", "HTML"]);
const TAG_FOR = { t: "INPUT", p: "INPUT", d: "TEXTAREA", f: "INPUT", c: "SELECT", pl: "INPUT", add: "BUTTON" };

let failures = 0;
const ok = (name, cond, extra = "") => {
  console.log(`${cond ? "PASS" : "FAIL"}  ${name}${extra ? "  -> " + extra : ""}`);
  if (!cond) failures++;
};

class ClassList {
  constructor() { this.s = new Set(); }
  add(...c) { c.forEach(x => this.s.add(x)); }
  remove(...c) { c.forEach(x => this.s.delete(x)); }
  toggle(c) { this.s.has(c) ? this.s.delete(c) : this.s.add(c); }
  contains(c) { return this.s.has(c); }
}
class El {
  constructor(tag = "div") {
    this.tagName = tag.toUpperCase();
    this.children = []; this.parent = null; this.id = "";
    this.classList = new ClassList(); this.style = {}; this.attributes = {};
    this.listeners = {}; this._text = ""; this._value = ""; this._files = [];
  }
  get className() { return [...this.classList.s].join(" "); }
  set className(v) { this.classList = new ClassList(); String(v || "").split(/\s+/).filter(Boolean).forEach(c => this.classList.add(c)); }
  appendChild(c) { if (!c) throw new Error("appendChild(null)"); c.parent = this; this.children.push(c); if (c.id) reg[c.id] = c; return c; }
  removeChild(c) { this.children = this.children.filter(x => x !== c); if (c.id) delete reg[c.id]; }
  insertBefore(c, ref) {
    c.parent = this;
    const i = ref ? this.children.indexOf(ref) : -1;
    if (i >= 0) this.children.splice(i, 0, c); else this.children.push(c);
    if (c.id) reg[c.id] = c;
    return c;
  }
  remove() { this.parent?.removeChild(this); }
  setAttribute(k, v) { this.attributes[k] = String(v); }
  getAttribute(k) { return this.attributes[k]; }
  removeAttribute(k) { delete this.attributes[k]; }
  addEventListener(t, f) { (this.listeners[t] ||= []).push(f); }
  click() { if (this.onclick) this.onclick({ preventDefault() {} }); (this.listeners.click || []).forEach(f => f({ preventDefault() {} })); }
  get textContent() { return this.children.length ? this.children.map(c => c.textContent).join("") : this._text; }
  set textContent(v) { this.children = []; this._text = v == null ? "" : String(v); }
  text() { return this._text + " " + this.children.map(c => c.text()).join(" "); }
  get value() { return CONTAINER.has(this.tagName) ? this._value : (this._value ?? this._text); }
  // Bara riktiga inmatningsfält påverkas av value (img/div ska behålla sitt innehåll)
  set value(v) { this._value = v == null ? "" : String(v); if (["INPUT", "TEXTAREA", "SELECT"].includes(this.tagName)) this._text = this._value; }
  get files() { return this._files; }
  set files(v) { this._files = v; }
}

const reg = {};

const doc = {
  createElement: (t) => { const e = new El(t); if (t === "canvas") { e.getContext = () => ({ drawImage() {} }); e.toBlob = (cb) => cb({ size: 1234 }); } return e; },
  createTextNode: (t) => { const e = new El("#text"); e._text = String(t); return e; },
  getElementById: (id) => reg[id] || null,
  body: new El("body"), documentElement: new El("html"),
  querySelector: () => null,
};
// Skapa elementen från HTML:ens riktiga tagg, id och class-attribut
for (const m of html.matchAll(/<(\w+)([^>]*\bid="([^"]+)"[^>]*)>/g)) {
  const id = m[3];
  if (reg[id]) continue;
  const e = new El(m[1]);
  e.id = id;
  const cls = /class="([^"]*)"/.exec(m[2]);
  if (cls) e.className = cls[1];
  reg[id] = e;
}

let storage = (() => {
  const m = new Map();
  return { _m: m, getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) };
})();
const alerts = []; let confirmAnswer = true;
let lastBlobUrl = null;
let lastDownload = null;
Object.assign(globalThis, {
  document: doc, window: { scrollTo() {} }, localStorage: storage,
  alert: m => alerts.push(String(m)), confirm: () => confirmAnswer,
  URL: { createObjectURL: () => "blob:x", revokeObjectURL() {} },
  Blob: class { constructor(p) { this.parts = p; } },
  FileReader: class {
    readAsDataURL() { this.result = "data:image/jpeg;base64,QUJD"; this.onload(); }
    readAsText(f) { this.result = f._content; this.onload(); }
  },
  Image: class {
    width = 400; height = 300;
    set src(v) { setTimeout(() => this.onload && this.onload(), 0); }
  },
});

function run() {
  const fn = new Function("document", "window", "localStorage", "alert", "confirm", "URL", "Blob", "FileReader", "Image", "setTimeout", "clearTimeout", script);
  fn(doc, globalThis.window, storage, globalThis.alert, globalThis.confirm, globalThis.URL, globalThis.Blob, globalThis.FileReader, globalThis.Image, setTimeout, clearTimeout);
}
const find = (root, pred) => {
  if (root.tagName === "BUTTON" && pred(root.textContent)) return root;
  for (const c of root.children) { const r = find(c, pred); if (r) return r; }
  return null;
};
const fields = (root) => { const out = []; const col = e => { if (["INPUT", "TEXTAREA", "SELECT"].includes(e.tagName)) out.push(e); e.children.forEach(col); }; col(root); return out; };

console.log("=== v" + (html.match(/var VERSION="([^"]+)"/) || [])[1] + " ===");
console.log("\n=== 1. Start ===");
run();
ok("startar utan fel", !/Kunde inte/.test(reg.status.textContent), reg.status.textContent);
ok("admin syns", !reg.admin.classList.contains("hide"));
ok("listan tom", /Inga varor än/.test(reg.list.text()));
ok("alla 5 chips", reg.chips.children.length === 5, String(reg.chips.children.length));

console.log("\n=== 2. Publicera ===");
reg.f.files = [{ name: "a.jpg", type: "image/jpeg" }];
Object.assign(reg.t, { value: "Skål keramik" }); reg.p.value = "175"; reg.d.value = "Fin."; reg.c.value = "Hem & hushåll"; reg.pl.value = "Förråd A, hylla 3";
await reg.add.onclick();
await new Promise(r => setTimeout(r, 30));
const it = JSON.parse(storage.getItem("marknad.items"));
ok("en vara sparad", it.length === 1);
ok("bild sparad som data-URL", typeof it[0].imageId === "string" && it[0].imageId.startsWith("data:"), String(it[0].imageId).slice(0, 24));
ok("pris tal", it[0].price === 175);
ok("hyllplats", JSON.parse(storage.getItem("marknad.locs"))[it[0].id] === "Förråd A, hylla 3");
ok("fält rensade", reg.t.value === "");
ok("bildfältet rensat", reg.f.value === "");

console.log("\n=== 3. Validering ===");
alerts.length = 0; reg.t.value = ""; reg.p.value = "5"; await reg.add.onclick();
ok("tom titel varnas", /Fyll i titel/.test(reg.addmsg.textContent), reg.addmsg.textContent);
reg.t.value = "X"; reg.p.value = "-1"; await reg.add.onclick();
ok("negativt pris varnas", /0 eller mer/.test(reg.addmsg.textContent), reg.addmsg.textContent);
reg.p.value = ""; await reg.add.onclick();
ok("tomt pris varnas", /Fyll i titel/.test(reg.addmsg.textContent), reg.addmsg.textContent);
ok("fortfarande en vara", JSON.parse(storage.getItem("marknad.items")).length === 1);

console.log("\n=== 4. Såld + redigera ===");
reg.c.value = "Verktyg"; reg.t.value = "Skruvdragare"; reg.p.value = "300";
await reg.add.onclick();
reg.chips.children.find(b => b.textContent === "Verktyg").click();
reg.list.children[0].click();
find(reg.detail, t => /Markera som såld/.test(t)).click();
ok("status sold i lagringen", JSON.parse(storage.getItem("marknad.items")).find(x => x.title === "Skruvdragare").status === "sold");
ok("detaljvyn visar Såld", /Såld/.test(reg.detail.text()));

find(reg.detail, t => t === "Redigera").click();
const allInputs = fields(reg.detail); const panel = allInputs.length ? allInputs[0].parent : null;
const flds = fields(panel);
ok("formulär med 5 fält", flds.length === 5, String(flds.length));
const [ti, pr, cs, pl, de] = flds;
ti.value = ""; alerts.length = 0;
find(panel, t => /Spara ändringar/.test(t)).click();
ok("tom titel stoppas", alerts.some(a => /Titel får inte vara tom/.test(a)), JSON.stringify(alerts));
ok("titeln oförstörd i lagringen", JSON.parse(storage.getItem("marknad.items")).some(x => x.title === "Skruvdragare"));
ti.value = "Skruvdragare Bosch"; pr.value = ""; alerts.length = 0;
find(panel, t => /Spara ändringar/.test(t)).click();
ok("tomt pris stoppas", alerts.some(a => /Priset måste/.test(a)));
ok("priset oförstört (300)", JSON.parse(storage.getItem("marknad.items")).find(x => x.title === "Skruvdragare").price === 300);
pr.value = "250"; pl.value = "Garage, hylla 1";
find(panel, t => /Spara ändringar/.test(t)).click();
const saved = JSON.parse(storage.getItem("marknad.items")).find(x => x.title === "Skruvdragare Bosch");
ok("ny titel och pris sparade", saved && saved.price === 250);
ok("ny hyllplats sparad", Object.values(JSON.parse(storage.getItem("marknad.locs"))).includes("Garage, hylla 1"));

console.log("\n=== 5. Säkerhetskopiering ===");
ok("datum för senaste backup visas", /säkerhetskopia har tagits|Senaste säkerhetskopia/.test(reg.top.text()));
const restoreInput = (() => { const f = e => { if (e.tagName === "INPUT" && e.type === "file") return e; for (const c of e.children) { const r = f(c); if (r) return r; } return null; }; return f(reg.top); })();
const good = JSON.stringify({ items: [{ id: "x1", title: "Återställd", price: 99, status: "sold", ts: 1 }], locs: { x1: "Hylla Z" }, msgs: [{ itemId: "x1", text: "hej", ts: 1 }] });
restoreInput.files = [{ _content: good }]; restoreInput.onchange();

ok("data återställd", JSON.parse(storage.getItem("marknad.items"))[0].title === "Återställd");
ok("bekräftelse visas", /terställt/.test(reg.stat.textContent), reg.stat.textContent);
ok("listan omritad", /Återställd/.test(reg.list.text())); 
restoreInput.files = [{ _content: "{trasigt" }]; reg.stat.textContent = "";
restoreInput.onchange();
ok("trasig fil ger felmeddelande", /kunde inte läsas/.test(reg.stat.textContent), reg.stat.textContent);
const messy = JSON.stringify({ items: [{ id: "ok1", title: "Bra", price: "5" }, { title: "Utan id" }, null], locs: { ok1: "P1", saknas: "P2" }, msgs: [{ itemId: "saknas", text: "nej" }, { itemId: "ok1", text: "ja" }] });
restoreInput.files = [{ _content: messy }]; restoreInput.onchange();
ok("post utan id filtreras", JSON.parse(storage.getItem("marknad.items")).length === 1);
ok("hyllplats utan vara filtreras", Object.keys(JSON.parse(storage.getItem("marknad.locs"))).join() === "ok1");
ok("meddelande utan vara filtreras", JSON.parse(storage.getItem("marknad.msgs")).length === 1);

console.log("\n=== 6. Lagring stoppad -> inget halvsparat ===");
const realSet = storage.setItem.bind(storage);
storage.setItem = () => { const e = new Error("full"); e.name = "QuotaExceededError"; throw e; };
reg.t.value = "Offert"; reg.p.value = "10"; reg.c.value = ""; alerts.length = 0;
await reg.add.onclick();
ok("kvotalarm visas", alerts.some(a => /fullt|spara/.test(a)), JSON.stringify(alerts.slice(0, 2)));
storage.setItem = realSet;
ok("lagringen oförändrad", JSON.parse(storage.getItem("marknad.items")).length === 1);

console.log("\n=== 7. Ta bort städar ===");
run();
const card = reg.list.children[0]; card.click();
find(reg.detail, t => /^Ta bort$/.test(t.trim())).click();
ok("vara borta", JSON.parse(storage.getItem("marknad.items")).length === 0);
ok("hyllplats borta", Object.keys(JSON.parse(storage.getItem("marknad.locs"))).length === 0);
ok("meddelanden borta", JSON.parse(storage.getItem("marknad.msgs")).length === 0);
ok("tillbaka till listan", reg.detail.classList.contains("hide") && !reg.list.classList.contains("hide"));

console.log("\n=== 8. Formuläret: rubriker, räknare och förhandsvisning ===");
run();
const sect = (html.match(/<h2 class="sect">([^<]+)/g) || []).map(s => s.replace(/.*>/, ""));
ok("rubriken 'Lägg upp en vara'", sect.includes("Lägg upp en vara"), sect.join(" | "));
ok("rubriken 'Varor till salu'", sect.includes("Varor till salu"));
ok("varje fält har en <label for>", /<label for="t">Titel<\/label>/.test(html) && /<label for="d">Beskrivning/.test(html));
ok("teckenräknare finns", !!reg.dcnt);
ok("räknaren börjar på 0/1000", /0\/1000/.test(reg.dcnt.textContent), reg.dcnt.textContent);
reg.d.value = "Hej";
reg.d.listeners.input.forEach(fn => fn());
ok("räknaren uppdateras", /3\/1000/.test(reg.dcnt.textContent), reg.dcnt.textContent);
reg.d.value = "x".repeat(950);
reg.d.listeners.input.forEach(fn => fn());
ok("räknaren varnar nära gränsen", reg.dcnt.classList.contains("warn"), reg.dcnt.textContent);
ok("förhandsvisningselement finns", !!reg.prev);
ok("förhandsvisning gömd från start (HTML)", /id="prev" class="hide"/.test(html));
reg.f.files = [{ name: "a.jpg", type: "image/jpeg" }];
reg.f.listeners.change.forEach(fn => fn());
ok("förhandsvisning syns när bild valts", !reg.prev.classList.contains("hide"));
ok("förhandsvisning har en källa", !!(reg.prev.src || reg.prev.attributes.src), String(reg.prev.src || reg.prev.attributes.src).slice(0, 20));
reg.t.value = "Ny vara"; reg.p.value = "1"; reg.c.value = ""; reg.d.value = "x".repeat(50);
await reg.add.onclick();
await new Promise(r => setTimeout(r, 40));
ok("publicering rensar räknaren", /0\/1000/.test(reg.dcnt.textContent), reg.dcnt.textContent);
reg.f.files = []; reg.f.listeners.change.forEach(fn => fn());
ok("förhandsvisning döljs när bilden tas bort", reg.prev.classList.contains("hide"), JSON.stringify(reg.prev.className));

console.log("\n=== 9. Maxtitel skyddas ===");
reg.t.value = "x".repeat(200); reg.p.value = "5";
await reg.add.onclick();
ok("titeln kapas till högst 80 tecken", /högst 80/.test(reg.addmsg.textContent), reg.addmsg.textContent);

console.log("\n=== 10. Sidan fungerar nar localStorage ar blockerad (forhandsvisning) ===");
// Simulera en sandlad iframe dar localStorage kastar SecurityError
const blockedStorage = {
  getItem: () => { const e = new Error("blocked"); e.name = "SecurityError"; throw e; },
  setItem: () => { const e = new Error("blocked"); e.name = "SecurityError"; throw e; },
  removeItem: () => { const e = new Error("blocked"); e.name = "SecurityError"; throw e; },
};
globalThis.localStorage = blockedStorage;
// Nollstall registret sa att sidan byggs om
for (const id of Object.keys(reg)) { const e = new El(TAG_FOR[id] || "div"); e.id = id; reg[id] = e; }
reg.admin.className = "panel hide"; reg.detail.className = "hide"; reg.list.className = "grid";
reg.chips.className = "chips"; reg.prev.className = "hide"; reg.stat.className = "mu hide";
for (const id of ["t", "p", "d", "c", "pl"]) reg[id].value = "";

let blockedThrew = null;
try {
  const fn = new Function("document", "window", "localStorage", "alert", "confirm", "URL", "Blob", "FileReader", "Image", "setTimeout", "clearTimeout", script);
  fn(doc, globalThis.window, blockedStorage, globalThis.alert, globalThis.confirm, globalThis.URL, globalThis.Blob, globalThis.FileReader, globalThis.Image, setTimeout, clearTimeout);
} catch (e) { blockedThrew = e; }
ok("sidan kastar inget nar lagring ar blockerad", !blockedThrew, blockedThrew && blockedThrew.message);
ok("formularet visas anda", !reg.admin.classList.contains("hide"), reg.admin.className);
ok("kategorifalten ar ifyllda", reg.c.children.length > 0, String(reg.c.children.length));
ok("varning visas om lagring", /blockerar lokal lagring/.test(reg.status.textContent), reg.status.textContent.slice(0, 70));
ok("varningen ar en varning, inte ett stopp", !/Kunde inte starta/.test(reg.status.textContent));
reg.t.value = "Test i forhandsvisning"; reg.p.value = "10";
await reg.add.onclick();
ok("publicering fungerar i minnet", /Publicerad/.test(reg.addmsg.textContent), reg.addmsg.textContent);
ok("varan syns i listan", /Test i forhandsvisning/.test(reg.list.text()));

console.log("\n" + "=".repeat(40));
console.log(failures === 0 ? "ALLA TESTER GICK IGENOM" : `${failures} TEST MISSLYCKADES`);
process.exit(failures ? 1 : 0);
