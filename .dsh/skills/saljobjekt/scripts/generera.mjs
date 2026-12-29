// generera.mjs - bäddar in data/marknad-items.json i marknad.html.
//
//   node generera.mjs            (körs automatiskt av publish.mjs)
//
// Webbläsare tillåter ofta inte att en file://-sida läser andra filer, så sidan
// får sin egen kopia av listan i en <script id="marknad-data">. Sidan läser ändå
// datafilen när det går, och använder den inbäddade listan som fallback.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "..");
const HTML = path.join(ROOT, "marknad.html");
const DATA = path.join(ROOT, "data", "marknad-items.json");
const START = '<script id="marknad-data">';
const END = "</script>";

const data = fs.existsSync(DATA)
  ? JSON.parse(fs.readFileSync(DATA, "utf8"))
  : { items: [], locs: {} };

// Bara fälten sidan använder, så filen inte växer i onödan
const minimal = {
  items: (data.items || []).map((x) => ({
    id: x.id,
    title: x.title,
    price: x.price,
    description: x.description,
    imageId: x.imageId,
    category: x.category,
    status: x.status || "active",
    ts: x.ts,
    plats: x.plats,
  })),
  locs: data.locs || {},
};

// JSON i en script-tagg: skydda mot "</script>" och radavslut i strängar
const json = JSON.stringify(minimal).replace(/<\//g, "<\\/").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
const block = `${START}\nwindow.MARKNAD_DATA=${json};\n${END}`;

let html = fs.readFileSync(HTML, "utf8");
const i = html.indexOf(START);
if (i >= 0) {
  const j = html.indexOf(END, i);
  if (j < 0) {
    console.error("FEL: kunde inte hitta slutet på data-blocket i marknad.html");
    process.exit(1);
  }
  html = html.slice(0, i) + block + html.slice(j + END.length);
} else {
  // Första gången: lägg in blocket strax före sidans eget skript
  const k = html.indexOf("<script>");
  if (k < 0) {
    console.error("FEL: hittar inget <script> i marknad.html");
    process.exit(1);
  }
  html = html.slice(0, k) + block + "\n" + html.slice(k);
}

fs.writeFileSync(HTML, html, "utf8");
console.log(`Bäddade in ${minimal.items.length} varor i marknad.html (${Math.round(block.length / 1024)} kB)`);
