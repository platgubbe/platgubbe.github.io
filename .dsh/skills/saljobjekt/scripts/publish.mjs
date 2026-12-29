// publish.mjs - spara varor till sidan (marknad.html's datafil).
//
//   node publish.mjs <mapp-med-bilder> <json-fil>
//
// JSON:
//   { "plats": "test 1", "objekt": [ { "titel": "...", "pris": 249,
//       "kategori": "Hem & hushåll", "beskrivning": "...",
//       "bilder": ["a.jpg", "b.jpg"] } ] }
//
// Skriver data/marknad-items.json utan att röra varor som redan finns där.

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "..");
const DATA_FILE = path.join(ROOT, "data", "marknad-items.json");
const KATEGORIER = ["Hem & hushåll", "Kläder", "Trädgård", "Verktyg"];
const MAX_SIDA = 1200;

function avbryt(msg) {
  console.error("FEL: " + msg);
  process.exit(1);
}

const [, , mappArg, jsonArg] = process.argv;
if (!mappArg || !jsonArg) avbryt("användning: node publish.mjs <mapp> <json-fil>");

const mapp = path.resolve(mappArg);
if (!fs.existsSync(mapp)) avbryt("mappen finns inte: " + mapp);

const indata = JSON.parse(fs.readFileSync(jsonArg, "utf8"));
const plats = String(indata.plats || path.basename(mapp)).trim();
if (!plats) avbryt("plats saknas (mappens namn används annars)");
if (!Array.isArray(indata.objekt) || indata.objekt.length === 0) avbryt("inga objekt i JSON-filen");

const filer = new Set(fs.readdirSync(mapp).filter((n) => !n.startsWith(".")));
const problem = [];

// Läs befintlig data eller skapa ny
let data = { app: "min-marknadsplats", version: 1, items: [], locs: {}, msgs: [] };
if (fs.existsSync(DATA_FILE)) {
  try {
    const gammal = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
    if (Array.isArray(gammal.items)) data = { ...data, ...gammal, items: gammal.items, locs: gammal.locs || {} };
  } catch (e) {
    avbryt("befintlig datafil går inte att läsa: " + e.message);
  }
}

let klocka = Date.now();
const tillagda = [];

for (const [i, o] of indata.objekt.entries()) {
  const nr = i + 1;
  const titel = String(o.titel || "").trim();
  const beskrivning = String(o.beskrivning || "").trim();
  const kategori = String(o.kategori || "").trim();
  const pris = Number(o.pris);

  if (!titel) { problem.push(`objekt ${nr}: titel saknas`); continue; }
  if (titel.length > 80) problem.push(`objekt ${nr}: titeln är ${titel.length} tecken (max 80)`);
  if (beskrivning.length > 1000) problem.push(`objekt ${nr}: beskrivningen är ${beskrivning.length} tecken (max 1000)`);
  if (!KATEGORIER.includes(kategori)) {
    problem.push(`objekt ${nr}: okänd kategori "${kategori}" (måste vara en av: ${KATEGORIER.join(", ")})`);
  }
  if (!Number.isFinite(pris) || pris < 0) problem.push(`objekt ${nr}: priset är inte ett giltigt tal`);

  const bilder = Array.isArray(o.bilder) ? o.bilder : [];
  for (const b of bilder) {
    if (!filer.has(b)) problem.push(`objekt ${nr}: bilden "${b}" finns inte i mappen`);
  }
  if (bilder.length === 0) problem.push(`objekt ${nr}: inga bilder angivna`);
  if (problem.length) continue;

  const id = "i" + klocka++;
  let imageId = null;
  if (bilder.length) {
    const stat = fs.statSync(path.join(mapp, bilder[0]));
    if (stat.size === 0) {
      problem.push(`objekt ${nr}: bilden "${bilder[0]}" är 0 byte och kan inte användas`);
      continue;
    }
    const b = fs.readFileSync(path.join(mapp, bilder[0]));
    const ext = path.extname(bilder[0]).toLowerCase();
    const mime = ext === ".png" ? "image/png" : ext === ".webp" ? "image/webp" : "image/jpeg";
    imageId = `data:${mime};base64,` + b.toString("base64");
  }

  data.items.push({
    id,
    title: titel,
    price: pris,
    description: beskrivning,
    imageId,
    category: kategori,
    status: "active",
    ts: klocka++,
    plats,
    bilder,
  });
  // Sidan slår upp hyllplatsen i locs[id] — utan den här raden syns ingen plats
  data.locs[id] = plats;
  tillagda.push({ id, titel, pris, kategori, bilder: bilder.length });
}

if (problem.length) {
  console.error("Inget skrevs. Rätta följande:\n  - " + problem.join("\n  - "));
  process.exit(1);
}

fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), "utf8");

console.log(`Klart: ${tillagda.length} varor skrivna till ${path.relative(ROOT, DATA_FILE)}`);
console.log(`Hyllplats: "${plats}"  (${mapp})`);
console.log("");
for (const t of tillagda) {
  console.log(`  - ${t.titel}  (${t.pris} kr, ${t.kategori}, ${t.bilder} bild${t.bilder === 1 ? "" : "er"})`);
}
console.log("");
console.log(`Sidan innehåller nu ${data.items.length} varor totalt.`);

// Bädda in listan i sidan så att den syns även från file://
const generera = path.join(path.dirname(fileURLToPath(import.meta.url)), "generera.mjs");
const ut = spawnSync(process.execPath, [generera], { encoding: "utf8" });
if (ut.status !== 0) {
  console.error("Kunde inte bädda in listan i sidan:\n" + (ut.stderr || ""));
  process.exit(1);
}
process.stdout.write(ut.stdout);
console.log("Ladda om marknad.html (Ctrl + F5) för att se dem.");
