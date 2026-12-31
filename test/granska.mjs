// granska.mjs — tar skärmbilder av index.html i exakta bredder för granskning.
//
//   node test/granska.mjs
//
// Använder Edges DevTools-protokoll (CDP) och sätter viewporten exakt med
// Emulation.setDeviceMetricsOverride. Att bara skicka --window-size till
// headless Edge fungerar INTE: webbläsaren har en minsta fönsterbredd och
// en 390 px-fönsterbredd blev i praktiken 496 px viewport. Då granskar man
// fel bild och tror att sidan är trasig när den inte är det.
//
// Bilderna hamnar i test/_skarm/. Granska dem före publicering.
// Uppsättningen: listvyn och båda grupperna i sju bredder, förstoringen,
// samt listvy och detaljvy i mörkt läge.

import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const UT = path.join(ROOT, "test", "_skarm");
const HTML = path.join(ROOT, "index.html");

const KANDIDATER = [
  process.env.CHROME,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  `${process.env.LOCALAPPDATA}/Google/Chrome/Application/chrome.exe`,
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
].filter(Boolean);

const webblasare = KANDIDATER.find((p) => fs.existsSync(p));
if (!webblasare) {
  console.error("Hittar ingen Chrome eller Edge. Sätt CHROME=<sökväg>.");
  process.exit(1);
}

const LAGEN = [
  { namn: "mobil-320", bredd: 320, hojd: 720 },
  { namn: "mobil-390", bredd: 390, hojd: 844 },
  { namn: "mobil-600", bredd: 600, hojd: 900 },
  { namn: "platta-768", bredd: 768, hojd: 1024 },
  { namn: "laptop-1024", bredd: 1024, hojd: 768 },
  { namn: "laptop-1440", bredd: 1440, hojd: 900 },
  { namn: "bred-1920", bredd: 1920, hojd: 1080 },
];

const PORT = 9333;
const PROFIL = path.join(UT, "_profil");

fs.rmSync(UT, { recursive: true, force: true });
fs.mkdirSync(UT, { recursive: true });

// Kopia där första varan öppnas, så detaljvyn kan fotas. Måste ligga i roten:
// bildvägarna (data/bilder/x.jpg) är relativa till HTML-filen.
const original = fs.readFileSync(HTML, "utf8");
const hook = `<script>window.addEventListener("load",function(){setTimeout(function(){var c=document.querySelector(".card");if(c)c.click();},80)});</script>`;
const detaljFil = path.join(ROOT, "_granska-detalj.html");
const idx = original.lastIndexOf("</body>");
fs.writeFileSync(detaljFil, original.slice(0, idx) + hook + original.slice(idx), "utf8");

// Kopia dar andra gruppen (telefonerna) oppnas.
const hook2 = `<script>window.addEventListener("load",function(){setTimeout(function(){var c=document.querySelectorAll(".card")[1];if(c)c.click();},80)});</script>`;
const detalj2Fil = path.join(ROOT, "_granska-detalj2.html");
fs.writeFileSync(detalj2Fil, original.slice(0, idx) + hook2 + original.slice(idx), "utf8");

// Kopia dar detaljvyn oppnas OCH den stora bilden visas.
const hookStor = `<script>window.addEventListener("load",function(){setTimeout(function(){var c=document.querySelector(".card");if(c)c.click();setTimeout(function(){var im=document.querySelector(".kan-klickas");if(im)im.click();},250);},80)});</script>`;
const storFil = path.join(ROOT, "_granska-stor.html");
fs.writeFileSync(storFil, original.slice(0, idx) + hookStor + original.slice(idx), "utf8");

const barn = spawn(webblasare, [
  "--headless=new",
  "--disable-gpu",
  "--hide-scrollbars",
  "--no-first-run",
  "--no-default-browser-check",
  "--mute-audio",
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${PROFIL}`,
  "about:blank",
], { stdio: "ignore", detached: false });

const sov = (ms) => new Promise((r) => setTimeout(r, ms));

async function vantanPaCdp() {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${PORT}/json/version`);
      if (r.ok) return await r.json();
    } catch { /* inte uppe än */ }
    await sov(250);
  }
  throw new Error("CDP svarade inte");
}

function wsUrl() {
  return fetch(`http://127.0.0.1:${PORT}/json/list`)
    .then((r) => r.json())
    .then((l) => l.find((t) => t.type === "page").webSocketDebuggerUrl);
}

async function fota(url, ut, bredd, hojd, morkt = false) {
  const ws = new WebSocket(await wsUrl());
  let id = 0;
  const vantar = new Map();

  ws.addEventListener("message", (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && vantar.has(m.id)) {
      vantar.get(m.id)(m.result);
      vantar.delete(m.id);
    }
  });

  await new Promise((r) => ws.addEventListener("open", r, { once: true }));
  const skicka = (method, params = {}) =>
    new Promise((r) => { const i = ++id; vantar.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });

  await skicka("Page.enable");
  await skicka("Emulation.setEmulatedMedia", {
    features: morkt ? [{ name: "prefers-color-scheme", value: "dark" }] : [],
  });
  await skicka("Emulation.setDeviceMetricsOverride", {
    width: bredd, height: hojd, deviceScaleFactor: 1, mobile: bredd < 700,
  });
  await skicka("Page.navigate", { url });
  await sov(1400);
  const { data } = await skicka("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync(ut, Buffer.from(data, "base64"));
  ws.close();
}

try {
  await vantanPaCdp();
  const fil = "file:///" + HTML.replace(/\\/g, "/");
  const detaljUrl = "file:///" + detaljFil.replace(/\\/g, "/");
  const detalj2Url = "file:///" + detalj2Fil.replace(/\\/g, "/");
  const storUrl = "file:///" + path.join(ROOT, "_granska-stor.html").replace(/\\/g, "/");

  console.log("Listvyn:");
  for (const l of LAGEN) {
    const ut = path.join(UT, `${l.namn}.png`);
    await fota(fil, ut, l.bredd, l.hojd);
    console.log(`  ${l.namn.padEnd(14)} ${String(l.bredd).padStart(4)}x${l.hojd}  ${Math.round(fs.statSync(ut).size / 1024)} kB`);
  }

  console.log("");
  console.log("Detaljvyn, grupp 1 (silver):");
  for (const l of LAGEN) {
    const ut = path.join(UT, `detalj-${l.namn}.png`);
    await fota(detaljUrl, ut, l.bredd, l.hojd);
    console.log(`  detalj-${l.namn.padEnd(7)} ${String(l.bredd).padStart(4)}x${l.hojd}  ${Math.round(fs.statSync(ut).size / 1024)} kB`);
  }
  console.log("");
  console.log("Detaljvyn, grupp 2 (telefoner):");
  for (const l of LAGEN) {
    const ut = path.join(UT, `detalj2-${l.namn}.png`);
    await fota(detalj2Url, ut, l.bredd, l.hojd);
    console.log(`  detalj2-${l.namn.padEnd(6)} ${String(l.bredd).padStart(4)}x${l.hojd}  ${Math.round(fs.statSync(ut).size / 1024)} kB`);
  }
  console.log("");
  console.log("Stor bild:");
  for (const l of [{ namn: "mobil-390", bredd: 390, hojd: 844 }, { namn: "laptop-1440", bredd: 1440, hojd: 900 }]) {
    const ut = path.join(UT, `stor-${l.namn}.png`);
    await fota(storUrl, ut, l.bredd, l.hojd);
    console.log(`  stor-${l.namn.padEnd(10)} ${String(l.bredd).padStart(4)}x${l.hojd}  ${Math.round(fs.statSync(ut).size / 1024)} kB`);
  }
  console.log("");
  console.log("Mörkt läge:");
  for (const l of [{ namn: "mobil-390", bredd: 390, hojd: 844 }, { namn: "laptop-1440", bredd: 1440, hojd: 900 }]) {
    const utList = path.join(UT, `mork-${l.namn}.png`);
    await fota(fil, utList, l.bredd, l.hojd, true);
    console.log(`  mork-${l.namn.padEnd(10)} ${String(l.bredd).padStart(4)}x${l.hojd}  ${Math.round(fs.statSync(utList).size / 1024)} kB`);
    const utDetalj = path.join(UT, `mork-detalj-${l.namn}.png`);
    await fota(detaljUrl, utDetalj, l.bredd, l.hojd, true);
    console.log(`  mork-detalj-${l.namn.padEnd(7)} ${String(l.bredd).padStart(4)}x${l.hojd}  ${Math.round(fs.statSync(utDetalj).size / 1024)} kB`);
  }
} finally {
  barn.kill();
  await sov(400);
  fs.rmSync(PROFIL, { recursive: true, force: true });
  fs.rmSync(detaljFil, { force: true });
  fs.rmSync(detalj2Fil, { force: true });
  fs.rmSync(path.join(ROOT, "_granska-stor.html"), { force: true });
}

console.log("");
console.log("Bilder i test/_skarm/ — granska dem före publicering.");
