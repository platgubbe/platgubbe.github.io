// Kör den statiska index.html i en simulerad DOM och kontrollerar att listan ritas.
import fs from "node:fs";

const html = new TextDecoder("utf-8").decode(fs.readFileSync("index.html"));const dataBlock = html.match(/<script id="marknad-data">([\s\S]*?)<\/script>/)[1];
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
const DATAT = JSON.parse(dataBlock.match(/window\.MARKNAD_DATA=(\s*\{[\s\S]*\});?\s*$/)[1]);
const ANTAL = DATAT.items.length;
const SISTA = ANTAL - 1;

let failures = 0;
const ok = (n, c, x = "") => { console.log(`${c ? "PASS" : "FAIL"}  ${n}${x ? "  -> " + x : ""}`); if (!c) failures++; };

// --- Källfilen måste vara exakt identisk med <script>-blocket i index.html ---
// De redigeras för hand på två ställen, och driver de isär gäller olika kod
// beroende på vilken man tittar i.
{
  const kallfil = fs.readFileSync("statisk-skript.js", "utf8");
  ok("statisk-skript.js är identisk med <script>-blocket", kallfil === `<script>${script}</script>`,
     kallfil === `<script>${script}</script>` ? "" : "filerna har drivit isär");
}

// --- Alla bild- och förstoringsvägar måste finnas som filer ---
{
  const data = JSON.parse(dataBlock.match(/window\.MARKNAD_DATA=(\s*\{[\s\S]*\});?\s*$/)[1]);
  const saknas = [];
  for (const it of data.items) {
    if (it.bild && !fs.existsSync(it.bild)) saknas.push(it.bild);
    if (it.stor && !fs.existsSync(it.stor)) saknas.push(it.stor);
  }
  ok("alla bildvägar finns på disk", saknas.length === 0, saknas.join(", "));
  ok("alla varor har en förstoring", data.items.every(it => !!it.stor),
     data.items.filter(it => !it.stor).length + " saknar");
}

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
    this._text = ""; this._value = ""; this.src = ""; this.alt = ""; this.tabIndex = -1;
  }
  get className() { return [...this.classList.s].join(" "); }
  set className(v) { this.classList = new CL(); String(v || "").split(/\s+/).filter(Boolean).forEach(c => this.classList.add(c)); }
  appendChild(c) { c.parent = this; this.children.push(c); if (c.id) reg[c.id] = c; return c; }
  get textContent() { return this.children.length ? this.children.map(c => c.textContent).join("") : this._text; }
  set textContent(v) { this.children = []; this._text = v == null ? "" : String(v); }
  text() { return this._text + " " + this.children.map(c => c.text()).join(" "); }
  click() { if (this.onclick) this.onclick({ preventDefault() {} }); }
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
const touchLyssnare = { touchstart: [], touchend: [] };
const doc = {
  createElement: t => new El(t),
  createTextNode: t => { const e = new El("#text"); e._text = String(t); return e; },
  getElementById: id => reg[id] || null,
  addEventListener: (typ, fn) => {
    if (typ === "keydown") lyssnare.push(fn);
    else if (touchLyssnare[typ]) touchLyssnare[typ].push(fn);
  },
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
ok(`${ANTAL} varor i listan`, kort.length === ANTAL, String(kort.length));
const txt = reg.list.text().replace(/\s+/g, " ");
ok("brickan syns", /Rund bricka/.test(txt));
ok("pris formaterat", /120 kr/.test(txt));
ok("såld-status inte satt", !/Såld/.test(txt));
ok("alla har bild", kort.every(c => c.children[0] && c.children[0].tagName === "IMG"));
ok("hyllplats visas inte", !/test 2 flera saker/.test(txt));
ok("kategorichips ritas", reg.chips.children.length >= 2, String(reg.chips.children.length));

// Textmarkering: beskrivningen måste gå att markera och kopiera. Regeln får
// bara stänga av markering på bilden (där svepet sker), inte på panelen.
ok("beskrivningen går att markera", !/\.panel\{[^}]*user-select\s*:\s*none/.test(html));
ok("bilden är skyddad mot drag (för svepet)", /\.big\{[^}]*user-select\s*:\s*none/.test(html));
ok("statusraden 'Laddar…' döljs när sidan är klar", reg.status.classList.contains("hide") === true);
ok("statusraden är tom när sidan är klar", String(reg.status.textContent).trim() === "", JSON.stringify(reg.status.textContent));
ok("korten går att tabba till", kort.every(c => c.tabIndex === 0));
ok("korten har role=button", kort.every(c => c.getAttribute && c.getAttribute("role") === "button"));
ok("korten är namngivna för skärmläsare", kort.every(c => {
  const l = c.getAttribute && c.getAttribute("aria-label");
  return l && /kr/.test(l);
}), kort[0] && kort[0].getAttribute("aria-label"));
ok("kortbilden har tom alt (titeln räcker)", kort.every(c => !c.children[0] || c.children[0].alt === ""));

// klick ska öppna detaljvyn
if (kort[0]) {
  let klickFel = null;
  try { kort[0].click(); } catch (e) { klickFel = e; }
  ok("klick på kort öppnar detaljvy", !klickFel && !reg.detail.classList.contains("hide"), klickFel && klickFel.message);
  const d = reg.detail.text().replace(/\s+/g, " ");
  ok("detaljvyn har titel och beskrivning", /Rund bricka/.test(d) && /silvrig metall/.test(d), d.slice(0, 80));
  ok("detaljvyn läcker inte hyllplats", !/test 2/.test(d));
    // --- förstoring av bilden ---
  ok("detaljbilden är klickbar", (() => {
    const im = (function hitta(e) {
      if (e.tagName === "IMG" && String(e.className).includes("kan-klickas")) return e;
      for (const c of e.children) { const r = hitta(c); if (r) return r; }
      return null;
    })(reg.detail);
    return !!im && im.tabIndex === 0 && im.getAttribute("role") === "button";
  })());
  ok("detaljbilden har läsbar etikett", (() => {
    const im = (function hitta(e) {
      if (e.tagName === "IMG" && String(e.className).includes("kan-klickas")) return e;
      for (const c of e.children) { const r = hitta(c); if (r) return r; }
      return null;
    })(reg.detail);
    return !!im && /st[öo]rre bild/i.test(String(im.getAttribute("aria-label") || ""));
  })());
  ok("överlägget finns och är dolt från början", !!reg.storbild && reg.storbild.classList.contains("hide"));

ok("bilden ligger före titeln i detaljvyn", (() => {
    const alla = [];
    (function walk(e) { alla.push(e); e.children.forEach(walk); })(reg.detail);
    const img = alla.findIndex(e => e.tagName === "IMG");
    const h2 = alla.findIndex(e => e.tagName === "H2");
    return img >= 0 && h2 >= 0 && img < h2;
  })());
  ok("detaljvyn har ingen synlig 'Bläddra med'-text", !/Bläddra med/.test(d));
  ok("detaljvyn har ingen synlig 'Vara N av N'-text", !/Vara \d+ av \d+/.test(d));
  ok("skärmläsartexten ligger i en osynlig live-region", (() => {
    const l = reg.live;
    return l && l.classList.contains("sr-only") && new RegExp("Vara 1 av "+ANTAL).test(l.textContent);
  })(), reg.live && reg.live.textContent);

  // --- tvåkolumnslayout och pilar ovanpå bilden ---
  const alla = [];
  (function walk(e) { alla.push(e); e.children.forEach(walk); })(reg.detail);
  const spanEl = alla.find(e => e.className && e.className.includes("vkall"));
  ok("bilden ligger i en egen spalt (.vkall)", !!spanEl);
  ok("pilarna ligger i samma spalt som bilden", (() => {
    if (!spanEl) return false;
    const iS = [];
    (function w(e) { iS.push(e); e.children.forEach(w); })(spanEl);
    const prev = iS.find(e => String(e.getAttribute && e.getAttribute("aria-label") || "").includes("Föregående"));
    const next = iS.find(e => String(e.getAttribute && e.getAttribute("aria-label") || "").includes("Nästa"));
    return !!prev && !!next;
  })());
}

// --- vänster/höger-navigering i detaljvyn ---
// Letar knappar både på synlig text och på aria-label, eftersom
// pilarna är ikoner (‹ ›) med etikett i stället för text.
const knapp = ord => reg.detail.children.flatMap(function flat(e) {
  return [e, ...e.children.flatMap(flat)];
}).find(e => e.tagName === "BUTTON" && (e.text().includes(ord) || String(e.getAttribute("aria-label") || "").includes(ord)));

if (kort[0]) {
  kort[0].click();
  // Ramens pil (‹) är en ikon; mobilens piltrad har text. Leta i ramen.
  ok("ramens pil är en ikon, inte text", (() => {
    const hitta = (e, k) => {
      if (e.className && e.className.includes(k)) return e;
      for (const c of e.children) { const r = hitta(c, k); if (r) return r; }
      return null;
    };
    const ramEl = hitta(reg.detail, "ram");
    if (!ramEl) return false;
    const iRam = [];
    (function w(e) { iRam.push(e); e.children.forEach(w); })(ramEl);
    const p = iRam.find(e => e.tagName === "BUTTON" && String(e.getAttribute("aria-label") || "").includes("Föregående"));
    return !!p && p.textContent.trim() === "‹";
  })());
  ok("mobilens piltrad har text", (() => {
    const hitta = (e, k) => {
      if (e.className && e.className.includes(k)) return e;
      for (const c of e.children) { const r = hitta(c, k); if (r) return r; }
      return null;
    };
    const rad = hitta(reg.detail, "piller");
    if (!rad) return false;
    const iRad = [];
    (function w(e) { iRad.push(e); e.children.forEach(w); })(rad);
    const p = iRad.find(e => e.tagName === "BUTTON" && String(e.textContent).includes("Föregående"));
    const n = iRad.find(e => e.tagName === "BUTTON" && String(e.textContent).includes("Nästa"));
    return !!p && !!n;
  })());
  // Pilarna ska ligga i samma ram som bilden - inte ute i den tomma ytan
  // som uppstår när en smalare bild visas i en bredare spalt.
  ok("pilarna ligger i samma ram som bilden", (() => {
    const ramEl = (function hitta(e) {
      if (e.className && e.className.includes("ram")) return e;
      for (const c of e.children) { const r = hitta(c); if (r) return r; }
      return null;
    })(reg.detail);
    if (!ramEl) return false;
    const inRam = [];
    (function w(e) { inRam.push(e); e.children.forEach(w); })(ramEl);
    const harBild = inRam.some(e => e.tagName === "IMG");
    const harPrev = inRam.some(e => String(e.getAttribute && e.getAttribute("aria-label") || "").includes("Föregående"));
    const harNext = inRam.some(e => String(e.getAttribute && e.getAttribute("aria-label") || "").includes("Nästa"));
    return harBild && harPrev && harNext;
  })());
  ok("ramen är inte gridcellen (ram ⊆ vkall)", (() => {
    const hitta = (e, k) => {
      if (e.className && e.className.includes(k)) return e;
      for (const c of e.children) { const r = hitta(c, k); if (r) return r; }
      return null;
    };
    const ramEl = hitta(reg.detail, "ram");
    const vk = hitta(reg.detail, "vkall");
    return !!(ramEl && vk && ramEl !== vk);
  })());
  ok("pilarna har läsbar etikett för skärmläsare", (() => {
    const p = knapp("Föregående"), n = knapp("Nästa");
    return p && n && p.getAttribute("aria-label") === "Föregående vara" && n.getAttribute("aria-label") === "Nästa vara";
  })());
  ok("Tillbaka ligger ovanför panelen", (() => {
    const iD = reg.detail.children.findIndex(e => e.className && e.className.includes("top"));
    const iP = reg.detail.children.findIndex(e => e.className && e.className.includes("panel"));
    return iD >= 0 && iP >= 0 && iD < iP;
  })());
}

const titel = () => {
  const alla = [];
  (function walk(e) { alla.push(e); e.children.forEach(walk); })(reg.detail);
  const h = alla.find(e => e.tagName === "H2");
  return h ? h.textContent : null;
};
const raknare = () => {
  const alla = [];
  (function walk(e) { alla.push(e); e.children.forEach(walk); })(reg.detail);
  const s = alla.find(e => e.classList.contains("pos"));
  return s ? s.textContent : null;
};

if (kort[0]) {
  kort[0].click();
  ok("räknare visar '1 av N'", raknare() === `1 av ${ANTAL}`, raknare());

  const prev0 = knapp("Föregående"), next0 = knapp("Nästa");
  ok("både Föregående och Nästa finns", !!prev0 && !!next0);
  ok("Föregående är inaktiverad på första varan", prev0.disabled === true);
  ok("Nästa är aktiv på första varan", next0.disabled === false);

  next0.click();
  ok("Nästa går till vara 2", /Fyrkantigt fat/.test(titel() || ""), titel());
  ok("räknaren följer med till '2 av N'", raknare() === `2 av ${ANTAL}`, raknare());
  ok("Föregående blir aktiv på vara 2", knapp("Föregående").disabled === false);

  knapp("Föregående").click();
  ok("Föregående går tillbaka till vara 1", /Rund bricka/.test(titel() || ""), titel());

  let varv = 0;
  while (varv++ < 30) {
    const n = knapp("Nästa");
    if (!n || n.disabled) break;
    n.click();
  }
  ok("kan bläddra till sista varan", titel() === DATAT.items[SISTA].title, titel());
  ok("räknare visar 'N av N'", raknare() === `${ANTAL} av ${ANTAL}`, raknare());
  ok("Nästa är inaktiverad på sista varan", knapp("Nästa").disabled === true);

  knapp("Tillbaka").click();
  ok("Tillbaka stänger detaljvyn", reg.detail.classList.contains("hide") && !reg.list.classList.contains("hide"));

  kort[3].click();
  ok("öppnar man vara 4 direkt visas '4 av N'", raknare() === `4 av ${ANTAL}`, raknare());
}

// --- tangentbord: öppna ett kort med Enter/Space ---
if (kort[0]) {
  reg.detail.classList.add("hide"); reg.list.classList.remove("hide"); reg.chips.classList.remove("hide");
  const k0 = kort[0];
  let eOpen = null;
  try { eOpen = k0.keydown("Enter"); } catch (e) { /* hanteras nedan */ }
  ok("Enter på ett fokuserat kort öppnar detaljvyn", !reg.detail.classList.contains("hide"), eOpen && eOpen.defaultPrevented);
  ok("Enter hindrar standardbeteendet", eOpen && eOpen.defaultPrevented === true);

  knapp("Tillbaka").click();
  ok("Tillbaka stänger igen", reg.detail.classList.contains("hide") === true);

  kort[0].keydown(" ");
  ok("Space öppnar också detaljvyn", !reg.detail.classList.contains("hide"));
  knapp("Tillbaka").click();
}

// --- svep i sidled i detaljvyn ---
const svep = (dx, dy = 0) => {
  const x0 = 200, y0 = 300;
  touchLyssnare.touchstart.forEach(fn => fn({ touches: [{ clientX: x0, clientY: y0 }] }));
  touchLyssnare.touchend.forEach(fn => fn({ changedTouches: [{ clientX: x0 + dx, clientY: y0 + dy }] }));
};
const öppnaFörsta = () => {
  reg.detail.classList.add("hide");
  reg.list.classList.remove("hide");
  kort[0].click();
};

if (kort[0]) {
  ok("sveplyssnare är registrerade", touchLyssnare.touchstart.length === 1 && touchLyssnare.touchend.length === 1);

  öppnaFörsta();
  ok("utgångsläge inför svep: vara 1", raknare() === `1 av ${ANTAL}`, raknare());

  svep(-120);
  ok("svep åt vänster går till vara 2", /Fyrkantigt fat/.test(titel() || ""), titel());

  svep(-120);
  ok("svep vänster igen går till vara 3", raknare() === `3 av ${ANTAL}`, raknare());

  svep(120);
  ok("svep åt höger går tillbaka till vara 2", raknare() === `2 av ${ANTAL}`, raknare());

  svep(-30);
  ok("litet svep (30 px) byter inte vara", raknare() === `2 av ${ANTAL}`, raknare());

  svep(-40, 90);
  ok("lodrätt rörelse byter inte vara", raknare() === `2 av ${ANTAL}`, raknare());

  öppnaFörsta();
  svep(120);
  ok("svep höger på första varan går inte förbi", raknare() === `1 av ${ANTAL}`, raknare());

  knapp("Tillbaka").click();
  svep(-120);
  ok("svep gör inget när detaljvyn är stängd", reg.detail.classList.contains("hide") === true);
}

// --- piltangenterna i detaljvyn ---
const tangent = (key, extra = {}) => {
  const h = { key, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, target: null, ...extra };
  lyssnare.forEach(fn => fn(h));
  return h;
};

if (kort[0]) {
  ok("tangentlyssnare är registrerad", lyssnare.length === 1, String(lyssnare.length));

  reg.detail.classList.add("hide");
  kort[0].click();
  ok("utgångsläge: vara 1 av N", raknare() === `1 av ${ANTAL}`, raknare());

  const h1 = tangent("ArrowRight");
  ok("högerpil går till vara 2", /Fyrkantigt fat/.test(titel() || ""), titel());
  ok("högerpil hindrar sidans egen scrollning", h1.defaultPrevented === true);

  tangent("ArrowRight");
  ok("högerpil igen går till vara 3", raknare() === `3 av ${ANTAL}`, raknare());

  tangent("ArrowLeft");
  ok("vänsterpil går tillbaka till vara 2", raknare() === `2 av ${ANTAL}`, raknare());

  tangent("ArrowLeft");
  ok("vänsterpil till vara 1", raknare() === `1 av ${ANTAL}`, raknare());

  const hEdge = tangent("ArrowLeft");
  ok("vänsterpil på första varan går inte förbi", raknare() === `1 av ${ANTAL}`, raknare());
  ok("vänsterpil i kanten hindrar inte scrollning", hEdge.defaultPrevented === false);

  // sista varan
  let vv = 0;
  while (vv++ < 30) tangent("ArrowRight");
  ok("högerpil kan bläddra till sista varan", raknare() === `${ANTAL} av ${ANTAL}`, raknare());
  const hEdge2 = tangent("ArrowRight");
  ok("högerpil på sista varan går inte förbi", raknare() === `${ANTAL} av ${ANTAL}`, raknare());
  ok("högerpil i kanten hindrar inte scrollning", hEdge2.defaultPrevented === false);

  // Escape stänger
  tangent("Escape");
  ok("Escape stänger detaljvyn", reg.detail.classList.contains("hide") === true);

  const hStangd = tangent("ArrowRight");
  ok("piltangent gör inget när detaljvyn är stängd", !hStangd.defaultPrevented);

  // snedstreck: pilar ska inte funka med ctrl/meta (t.ex. Ctrl+← i webbläsaren)
  kort[0].click();
  const hCtrl = tangent("ArrowRight", { ctrlKey: true });
  ok("Ctrl+högerpil rör inte varan", raknare() === `1 av ${ANTAL}`, raknare());
  ok("Ctrl+högerpil hindrar inte webbläsaren", hCtrl.defaultPrevented === false);

  // skrivfält ska inte påverkas
  const hInput = tangent("ArrowRight", { target: { tagName: "INPUT", isContentEditable: false } });
  ok("piltangent i skrivfält rör inte varan", raknare() === `1 av ${ANTAL}`, raknare());
  ok("piltangent i skrivfält hindrar inte fältet", hInput.defaultPrevented === false);
}

// --- förstoringen: öppna, stäng, Escape ---
if (kort[0]) {
  reg.detail.classList.add("hide"); reg.list.classList.remove("hide"); reg.chips.classList.remove("hide");
  kort[0].click();
  const klickbarBild = (() => {
    const hitta = e => {
      if (e.tagName === "IMG" && String(e.className).includes("kan-klickas")) return e;
      for (const c of e.children) { const r = hitta(c); if (r) return r; }
      return null;
    };
    return hitta(reg.detail);
  })();

  ok("förstoringen är stängd innan man klickar", reg.storbild.classList.contains("hide") === true);
  klickbarBild.click();
  ok("klick på bilden öppnar förstoringen", reg.storbild.classList.contains("hide") === false);
  ok("förstoringen visar en bild", !!reg.storbild.children.find(c => c.tagName === "IMG"));
  ok("bakgrunden låses när förstoringen är öppen", String(document.body.style.overflow) === "hidden",
     String(document.body.style.overflow));

  // Escape ska stänga förstoringen, inte detaljvyn
  const hEsc = tangent("Escape");
  ok("Escape stänger förstoringen", reg.storbild.classList.contains("hide") === true);
  ok("Escape stänger inte detaljvyn samtidigt", reg.detail.classList.contains("hide") === false);
  ok("Escape hindrade standardbeteendet", hEsc.defaultPrevented === true);
  ok("bakgrunden låses upp igen", String(document.body.style.overflow) === "",
     JSON.stringify(document.body.style.overflow));

  // Stäng-knappen
  klickbarBild.click();
  const stangKnapp = (() => {
    const hitta = e => {
      if (e.tagName === "BUTTON" && String(e.className).includes("stor-stang")) return e;
      for (const c of e.children) { const r = hitta(c); if (r) return r; }
      return null;
    };
    return hitta(reg.storbild);
  })();
  ok("förstoringen har en stäng-knapp", !!stangKnapp);
  if (stangKnapp) {
    stangKnapp.click();
    ok("stäng-knappen stänger förstoringen", reg.storbild.classList.contains("hide") === true);
  }
  ok("emojin/ikonen i stäng-knappen finns",
     !!stangKnapp && String(stangKnapp.textContent).includes("Stäng"),
     stangKnapp && stangKnapp.textContent);
}

// --- ovalerna i data/marknad-items.json ---
// De ligger till grund for den roda ringen i bilderna. Gar en oval utanfor
// bilden kapas den, och da stammer inte data och bild.
{
  const jon = JSON.parse(fs.readFileSync("data/marknad-items.json", "utf8"));
  const utanfor = jon.items.filter((it) => {
    const o = it.oval;
    if (!o) return true;
    return o.cx - o.rx < 0 || o.cx + o.rx > 900 || o.cy - o.ry < 0 || o.cy + o.ry > 900;
  });
  ok("alla ovaler ryms i bilden", utanfor.length === 0,
     utanfor.map((it) => it.id).join(", "));
  ok("alla varor har en oval", jon.items.every((it) => !!it.oval));
}
// --- en basbild per grupp, och rätt förstoring per grupp ---
// Alla varor som hör till samma foto ska peka på samma förstoring. Blandas två
// foton i samma serie ser bilderna i listan olika ut, och en metallvara som
// pekar på telefonförstoringen visar fel bild när man klickar.
{
  const jon = JSON.parse(fs.readFileSync("data/marknad-items.json", "utf8"));
  const grupper = {};
  for (const it of jon.items) {
    const kat = it.category;
    if (!grupper[kat]) grupper[kat] = { stor: new Set(), plats: new Set() };
    grupper[kat].stor.add(it.stor || "");
    grupper[kat].plats.add(it.plats || "");
  }
  const split = Object.entries(grupper).filter(([, g]) => g.stor.size > 1);
  ok("varje kategori delar en förstoring", split.length === 0,
     split.map(([k, g]) => k + ": " + g.stor.size + " olika").join(", "));

  const utanStor = jon.items.filter((it) => !it.stor);
  ok("ingen vara saknar förstoring", utanStor.length === 0,
     utanStor.map((it) => it.id).join(", "));

  const utanPlats = jon.items.filter((it) => it.category === "Elektronik" && !it.plats);
  ok("hela kategorin har samma plats", utanPlats.length === 0,
     utanPlats.map((it) => it.id).join(", "));

  // Tillbehören ska vara en egen vara, inte text i varje telefon
  const tillbehor = jon.items.find((it) => /Tillbeh/i.test(it.title));
  ok("tillbehören är en egen vara", !!tillbehor, tillbehor && tillbehor.title);
  ok("tillbehören kostar 10 kr", !!tillbehor && tillbehor.price === 10,
     tillbehor && String(tillbehor.price));

  const telefonerMedTillbehorstext = jon.items.filter(
    (it) => it.category === "Elektronik" && it.id !== (tillbehor && tillbehor.id)
            && /Tillbehör som hör till/i.test(it.description));
  ok("telefonerna nämner inte tillbehören i texten",
     telefonerMedTillbehorstext.length === 0,
     telefonerMedTillbehorstext.map((it) => it.id).join(", "));
}
console.log(failures === 0 ? "\nALLA TESTER GICK IGENOM" : `\n${failures} TEST MISSLYCKADES`);
process.exit(failures ? 1 : 0);
