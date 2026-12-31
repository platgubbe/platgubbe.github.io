// interaktion.test.mjs — riktig webbläsare (Chrome/Edge via CDP).
//
// Kör de saker som den simulerade DOM:en inte kan avgöra: tangentbordsfokus,
// Tab-fälla, svep, piltangenter, kategorifilter, adress/historik och djupa länkar.
//
//   node test/interaktion.test.mjs
//
// Kräver Chrome eller Edge på samma sätt som test/granska.mjs.
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const HTML = path.join(ROOT, "index.html");
const PORT = 9346;
const PROFIL = path.join(ROOT, "test", "_interaktion_profil");

const KANDIDATER = [
  process.env.CHROME,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  `${process.env.LOCALAPPDATA}/Google/Chrome/Application/chrome.exe`,
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
].filter(Boolean);
const webblasare = KANDIDATER.find((p) => fs.existsSync(p));
if (!webblasare) { console.error("Hittar ingen Chrome eller Edge. Sätt CHROME=<sökväg>."); process.exit(1); }

fs.rmSync(PROFIL, { recursive: true, force: true });
const barn = spawn(webblasare, [
  "--headless=new", "--disable-gpu", "--hide-scrollbars", "--no-first-run",
  "--no-default-browser-check", "--mute-audio", `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${PROFIL}`, "about:blank",
], { stdio: "ignore" });

const sov = (ms) => new Promise((r) => setTimeout(r, ms));
let failures = 0;
const ok = (namn, villkor, extra = "") => {
  console.log(`${villkor ? "PASS" : "FAIL"}  ${namn}${extra ? "  -> " + extra : ""}`);
  if (!villkor) failures++;
};

let ws, send, ev;
const BASE = "file:///" + HTML.replace(/\\/g, "/");

async function väntaPå(expr, timeout = 4000) {
  const slut = Date.now() + timeout;
  while (Date.now() < slut) {
    try { if (await ev(expr)) return true; } catch { /* sidan laddar */ }
    await sov(60);
  }
  return false;
}
async function gå(hash = "") {
  await send("Page.navigate", { url: BASE + hash });
  await väntaPå("document.readyState==='complete' && (document.querySelectorAll('.card').length>0 || !document.getElementById('detail').classList.contains('hide'))");
  await sov(150);
}
async function tangent(k, vk, mods = 0) {
  await send("Input.dispatchKeyEvent", { type: "rawKeyDown", key: k, code: k, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk, modifiers: mods });
  await send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code: k, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk, modifiers: mods });
  await sov(120);
}
const enter = () => tangent("Enter", 13);
const escape = () => tangent("Escape", 27);
const pilVänster = () => tangent("ArrowLeft", 37);
const pilHöger = () => tangent("ArrowRight", 39);
const tab = () => tangent("Tab", 9);

const aktiv = () => ev(`(()=>{const a=document.activeElement;return {tag:a.tagName,cls:a.className||'',text:(a.textContent||'').trim().slice(0,36),iDialog:!!a.closest('#storbild')}})()`);
const rubrik = () => ev("document.querySelector('#detail h2')?.textContent||''");
const hash = () => ev("location.hash");
const synligDetalj = () => ev("!document.getElementById('detail').classList.contains('hide')");
const synligLista = () => ev("!document.getElementById('list').classList.contains('hide')");
const overlayÖppen = () => ev("!document.getElementById('storbild').classList.contains('hide')");
const klick = (sel) => ev(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e)return false;e.focus();e.click();return true})()`);

// Svep med syntetiska touch-händelser - samma väg som webbläsarens touchstart/touchend.
const svep = (dx) => ev(`(()=>{const mk=(x)=>new Touch({identifier:1,target:document.body,clientX:x,clientY:420});
  document.dispatchEvent(new TouchEvent('touchstart',{touches:[mk(300)],changedTouches:[mk(300)],bubbles:true}));
  document.dispatchEvent(new TouchEvent('touchend',{touches:[],changedTouches:[mk(${300 + dx})],bubbles:true}));
  return true})()`);

try {
  for (let i = 0; i < 60; i++) {
    try { if ((await fetch(`http://127.0.0.1:${PORT}/json/version`)).ok) break; } catch { /* inte uppe än */ }
    await sov(250);
  }
  const sida = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find((t) => t.type === "page");
  ws = new WebSocket(sida.webSocketDebuggerUrl);
  let id = 0; const vantar = new Map();
  ws.addEventListener("message", (e) => {
    const m = JSON.parse(e.data);
    if (m.id && vantar.has(m.id)) { vantar.get(m.id)(m); vantar.delete(m.id); }
  });
  await new Promise((r) => ws.addEventListener("open", r, { once: true }));
  send = (method, params = {}) => new Promise((res) => {
    const i = ++id; vantar.set(i, res); ws.send(JSON.stringify({ id: i, method, params }));
  });
  ev = async (expr) => (await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true })).result?.result?.value;

  await send("Page.enable");
  await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });

  // ---------------------------------------------------------------- 1. start
  console.log("=== 1. Startsidan och tab-ordningen ===");
  await gå();
  ok("två gruppkort ritas", (await ev("document.querySelectorAll('.card').length")) === 2);
  ok("ingen tom #ver-länk finns i sidan", (await ev("document.getElementById('ver')===null && document.querySelectorAll('a').length===0")) === true);
  ok("bilderna har laddats", (await ev("[...document.images].every(i=>i.complete&&i.naturalWidth>0)")) === true);
  ok("kortbilderna är fysiskt 900×900 px", (await ev("[...document.querySelectorAll('.card img')].every(i=>i.naturalWidth===900&&i.naturalHeight===900)")) === true);
  ok("bildadresserna har versionsnummer mot cache", (await ev("[...document.querySelectorAll('.card img')].every(i=>/\\?v=\\d+\\.\\d+\\.\\d+$/.test(i.getAttribute('src')))")) === true);
  ok("chipsen har aria-pressed", (await ev("[...document.querySelectorAll('#chips button')].map(b=>b.getAttribute('aria-pressed')).join(',')")) === "true,false,false");
  await ev("document.activeElement && document.activeElement.blur()");
  await tab();
  const f1 = await aktiv();
  ok("första tabbstoppet är 'Alla' (inte en osynlig länk)", f1.tag === "BUTTON" && f1.text === "Alla", JSON.stringify(f1));
  await tab();
  const f2 = await aktiv();
  ok("andra tabbstoppet är 'Elektronik'", f2.tag === "BUTTON" && f2.text === "Elektronik", JSON.stringify(f2));
  await tab(); await tab();
  const f4 = await aktiv();
  ok("fjärde tabbstoppet är första kortet", f4.tag === "DIV" && f4.cls.includes("card"), JSON.stringify(f4));

  // ------------------------------------------------- 2. filter, pilar, fokus
  console.log("\n=== 2. Kategorifilter, pilar och fokus efter stängning ===");
  await gå();
  await klick("#chips button:nth-child(2)"); // Elektronik
  await sov(120);
  ok("filtret visar bara telefonerna", (await ev("[...document.querySelectorAll('.card')].map(c=>c.getAttribute('aria-label')).join('|')")) === "Telefoner och tillbehör, 10 föremål");
  ok("vald chip är aria-pressed=true", (await ev("document.querySelector('#chips button:nth-child(2)').getAttribute('aria-pressed')")) === "true");
  ok("fokus stannar på vald chip", (await aktiv()).text === "Elektronik");
  await ev("document.querySelector('.card').focus()");
  await enter();
  await sov(200);
  ok("Enter på kortet öppnar gruppen", (await synligDetalj()) === true);
  ok("räknaren följer filtret: 1 av 1", (await ev("document.querySelector('#detail .pos').textContent")) === "1 av 1");
  ok("adressen får gruppens id", (await hash()) === "#g2", await hash());
  await pilHöger();
  ok("högerpil stannar inom filtret", (await rubrik()) === "Telefoner och tillbehör");
  await pilVänster();
  ok("vänsterpil stannar inom filtret", (await rubrik()) === "Telefoner och tillbehör");
  await svep(220);
  ok("svep stannar inom filtret", (await rubrik()) === "Telefoner och tillbehör");
  await escape();
  await sov(250);
  ok("Escape stänger gruppen", (await synligLista()) === true && (await synligDetalj()) === false);
  ok("Escape tar bort hashen via historiken", (await hash()) === "", await hash());
  const fokusEfter = await aktiv();
  ok("fokus återgår till kortet man kom från", fokusEfter.tag === "DIV" && fokusEfter.cls.includes("card"), JSON.stringify(fokusEfter));
  ok("filtret finns kvar efter stängning", (await ev("document.querySelectorAll('.card').length")) === 1);
  await klick("#chips button:nth-child(1)"); // Alla
  await sov(120);
  ok("Alla visar bägge grupperna igen", (await ev("document.querySelectorAll('.card').length")) === 2);

  // ------------------------------------------ 3. pilar, adress och Bakåt/Framåt
  console.log("\n=== 3. Piltangenter, adress och webbläsarens Bakåt/Framåt ===");
  await gå();
  await ev("document.querySelector('.card').focus()");
  await enter();
  await sov(200);
  ok("första gruppen öppnas, hash #g1", (await rubrik()) === "Silver, mässing och bestick" && (await hash()) === "#g1");
  ok("gruppbilden är fysiskt 1400×1400 px", (await ev("(()=>{const i=document.querySelector('#detail .big');return i.complete&&i.naturalWidth===1400&&i.naturalHeight===1400})()")) === true);
  await pilHöger();
  ok("högerpil byter till grupp 2", (await rubrik()) === "Telefoner och tillbehör" && (await hash()) === "#g2", `${await rubrik()} ${await hash()}`);
  ok("räknaren blir 2 av 2", (await ev("document.querySelector('#detail .pos').textContent")) === "2 av 2");
  await pilHöger();
  ok("högerpil i sista gruppen gör ingenting", (await rubrik()) === "Telefoner och tillbehör");
  await pilVänster();
  ok("vänsterpil går tillbaka till grupp 1", (await rubrik()) === "Silver, mässing och bestick" && (await hash()) === "#g1");
  await ev("history.back()");
  await väntaPå("document.getElementById('detail').classList.contains('hide')");
  await sov(150);
  ok("webbläsarens Bakåt stänger gruppen", (await synligLista()) === true && (await synligDetalj()) === false);
  ok("Bakåt tar bort hashen", (await hash()) === "", await hash());
  const efterBakåt = await aktiv();
  ok("fokus ligger kvar på kortet efter Bakåt", efterBakåt.tag === "DIV" && efterBakåt.cls.includes("card"), JSON.stringify(efterBakåt));
  await ev("history.forward()");
  await väntaPå("!document.getElementById('detail').classList.contains('hide')");
  await sov(150);
  ok("Framåt öppnar gruppen igen", (await rubrik()) === "Silver, mässing och bestick" && (await hash()) === "#g1");
  await escape();
  await sov(250);
  ok("Escape efter Framåt stänger och tar bort hashen", (await synligDetalj()) === false && (await hash()) === "", await hash());

  // ------------------------------------------- 4. förstoringen: fokus och Tab
  console.log("\n=== 4. Förstoringen: fokusfälla, inert och fokus åter ===");
  await gå();
  await ev("document.querySelector('.card').focus()");
  await enter();
  await sov(200);
  await ev("document.querySelector('.kan-klickas').focus()");
  await enter();
  await sov(250);
  ok("förstoringen öppnas med tangentbordet", (await overlayÖppen()) === true);
  const startFokus = await aktiv();
  ok("fokus hamnar på Stäng", startFokus.tag === "BUTTON" && startFokus.text === "✕ Stäng", JSON.stringify(startFokus));
  ok("bakgrunden är inert medan förstoringen är öppen",
     (await ev("document.getElementById('sidhuvud').hasAttribute('inert') && document.getElementById('huvud').hasAttribute('inert')")) === true);
  ok("bakgrunden är dold för skärmläsare",
     (await ev("document.getElementById('sidhuvud').getAttribute('aria-hidden')==='true' && document.getElementById('huvud').getAttribute('aria-hidden')==='true'")) === true);
  let kvarIDialog = true;
  const tabbar = [];
  for (let i = 0; i < 4; i++) { await tab(); const a = await aktiv(); tabbar.push(a.tag + ":" + a.text); if (!a.iDialog) kvarIDialog = false; }
  for (let i = 0; i < 3; i++) { await tangent("Tab", 9, 8); const a = await aktiv(); tabbar.push("⇧" + a.tag + ":" + a.text); if (!a.iDialog) kvarIDialog = false; }
  ok("Tab och Shift+Tab stannar i förstoringen", kvarIDialog === true, tabbar.join(" → "));
  // Riktigt musklick på den stora bilden: fokus ska inte lämna dialogen.
  const mitt = await ev("(()=>{const r=document.querySelector('.stor-bild').getBoundingClientRect();return {x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2)}})()");
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x: mitt.x, y: mitt.y, button: "left", clickCount: 1 });
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: mitt.x, y: mitt.y, button: "left", clickCount: 1 });
  await sov(200);
  const efterKlick = await aktiv();
  ok("musklick på bilden håller fokus i förstoringen", efterKlick.iDialog === true && efterKlick.cls.includes("stor-overlagg"), JSON.stringify(efterKlick));
  await tab();
  const efterKlickTab = await aktiv();
  ok("Tab efter musklick går till Stäng", efterKlickTab.tag === "BUTTON" && efterKlickTab.text === "✕ Stäng" && efterKlickTab.iDialog === true, JSON.stringify(efterKlickTab));
  await pilHöger();
  ok("piltangenter byter inte grupp när förstoringen är öppen", (await rubrik()) === "Silver, mässing och bestick");
  await escape();
  await sov(300);
  ok("Escape stänger förstoringen", (await overlayÖppen()) === false);
  ok("gruppvyn är kvar", (await synligDetalj()) === true && (await rubrik()) === "Silver, mässing och bestick");
  ok("hashen är kvar på gruppen", (await hash()) === "#g1", await hash());
  const bildFokus = await aktiv();
  ok("fokus återgår till gruppbilden", bildFokus.tag === "IMG" && bildFokus.cls.includes("kan-klickas"), JSON.stringify(bildFokus));
  ok("inert och aria-hidden är borttagna", (await ev("!document.getElementById('sidhuvud').hasAttribute('inert') && !document.getElementById('huvud').hasAttribute('inert') && !document.getElementById('huvud').hasAttribute('aria-hidden')")) === true);
  ok("bakgrunden är låst upp", (await ev("document.body.style.overflow")) === "");

  // --------------------------------------------- 5. svep i och utanför förstoring
  console.log("\n=== 5. Svep: i gruppvyn och medan förstoringen är öppen ===");
  await gå();
  await ev("document.querySelector('.card').focus()");
  await enter();
  await sov(200);
  await svep(-220);
  await sov(250);
  ok("svep åt vänster byter till grupp 2", (await rubrik()) === "Telefoner och tillbehör" && (await hash()) === "#g2", `${await rubrik()} ${await hash()}`);
  await svep(220);
  await sov(250);
  ok("svep åt höger går tillbaka till grupp 1", (await rubrik()) === "Silver, mässing och bestick" && (await hash()) === "#g1");
  await ev("document.querySelector('.kan-klickas').focus()");
  await enter();
  await sov(250);
  ok("förstoringen är öppen", (await overlayÖppen()) === true);
  await svep(-220);
  await sov(300);
  ok("svep medan förstoringen är öppen byter INTE grupp", (await rubrik()) === "Silver, mässing och bestick", await rubrik());
  ok("förstoringen visar fortfarande silverbilden",
     (await ev("document.querySelector('#storbild img')?.getAttribute('src')"))?.startsWith("data/bilder/grupp-silver_stor.jpg?v=") === true);
  ok("förstoringen är fortfarande öppen", (await overlayÖppen()) === true);
  await escape();
  await sov(300);
  ok("efter stängning är gruppen fortfarande silver", (await rubrik()) === "Silver, mässing och bestick" && (await overlayÖppen()) === false);

  // -------------------------------- 6. Bakåt med förstoringen öppen, djup länk
  console.log("\n=== 6. Bakåt med förstoringen öppen, djup länk och omladdning ===");
  await gå();
  await ev("document.querySelector('.card').focus()");
  await enter();
  await sov(200);
  await ev("document.querySelector('.kan-klickas').click()");
  await sov(250);
  ok("förstoringen öppen (för Bakåt-provet)", (await overlayÖppen()) === true);
  await ev("history.back()");
  await väntaPå("document.getElementById('storbild').classList.contains('hide')");
  await sov(200);
  ok("Bakåt stänger först förstoringen", (await overlayÖppen()) === false);
  ok("gruppen är kvar öppen", (await synligDetalj()) === true && (await rubrik()) === "Silver, mässing och bestick" && (await hash()) === "#g1");
  await ev("history.forward()");
  await väntaPå("!document.getElementById('storbild').classList.contains('hide')");
  await sov(200);
  ok("Framåt öppnar förstoringen igen", (await overlayÖppen()) === true && (await hash()) === "#g1");
  await ev("history.back()");
  await väntaPå("document.getElementById('storbild').classList.contains('hide')");
  await sov(200);
  ok("Bakåt stänger förstoringen igen", (await overlayÖppen()) === false && (await synligDetalj()) === true);
  await ev("history.back()");
  await väntaPå("document.getElementById('detail').classList.contains('hide')");
  await sov(200);
  ok("Bakåt igen stänger gruppen", (await synligLista()) === true && (await synligDetalj()) === false && (await hash()) === "");

  await gå("#g2");
  await sov(250);
  ok("djup länk #g2 öppnar telefonerna direkt", (await synligDetalj()) === true && (await rubrik()) === "Telefoner och tillbehör");
  ok("listan är dold vid djup länk", (await synligLista()) === false);
  await escape();
  await sov(250);
  ok("Escape från djup länk går till listan", (await synligDetalj()) === false && (await synligLista()) === true);
  ok("djup länkens hash tas bort", (await hash()) === "", await hash());
  const efterDjup = await aktiv();
  ok("fokus hamnar på ett kort efter stängd djup länk", efterDjup.tag === "DIV" && efterDjup.cls.includes("card"), JSON.stringify(efterDjup));

  await gå("#g1");
  await sov(250);
  ok("djup länk #g1 öppnar silver", (await rubrik()) === "Silver, mässing och bestick");
  await send("Page.reload");
  await väntaPå("document.readyState==='complete' && !document.getElementById('detail').classList.contains('hide')");
  await sov(200);
  ok("omladdning behåller gruppvyn", (await rubrik()) === "Silver, mässing och bestick" && (await hash()) === "#g1");
  ok("omladdning visar rätt radantal", (await ev("document.querySelectorAll('#detail .objekt li').length")) === 11);
  await escape();
  await sov(200);
  ok("Escape efter omladdning stänger gruppen", (await synligDetalj()) === false);

  await gå("#finns-inte");
  await sov(200);
  ok("okänd hash visar startsidan", (await synligLista()) === true && (await synligDetalj()) === false && (await ev("document.querySelectorAll('.card').length")) === 2);

  // ----------------------------------------- 6b. filter + Framåt (granskarens fynd)
  console.log("\n=== 6b. Filter + Framåt ===");
  await gå();
  await ev("document.querySelectorAll('.card')[1].focus()");
  await enter();
  await sov(200);
  ok("telefonerna öppnade innan filtret", (await rubrik()) === "Telefoner och tillbehör");
  await escape();
  await sov(250);
  await klick("#chips button:nth-child(3)"); // Hem & hushåll
  await sov(150);
  ok("filtret visar bara silver", (await ev("document.querySelectorAll('.card').length")) === 1
     && (await ev("document.querySelector('.card').getAttribute('aria-label')"))?.startsWith("Silver"));
  await ev("history.forward()");
  await väntaPå("!document.getElementById('detail').classList.contains('hide')");
  await sov(250);
  ok("Framåt öppnar tidigare grupp och nollställer filtret",
     (await rubrik()) === "Telefoner och tillbehör" && (await ev("document.querySelector('#detail .pos').textContent")) === "2 av 2",
     `${await rubrik()} / ${await ev("document.querySelector('#detail .pos')?.textContent")}`);
  ok("Alla är markerat efter filter-nollställningen",
     (await ev("document.querySelector('#chips button').getAttribute('aria-pressed')")) === "true");
  await pilVänster();
  ok("piltangenter fungerar igen efter nollställningen", (await rubrik()) === "Silver, mässing och bestick" && (await hash()) === "#g1");
  await escape();
  await sov(250);
  ok("efter stängning visas alla grupper igen", (await ev("document.querySelectorAll('.card').length")) === 2
     && (await ev("document.querySelector('#chips button').getAttribute('aria-pressed')")) === "true"
     && (await synligLista()) === true);

  // ----------------------------------------------------------- 7. mobilbredd
  console.log("\n=== 7. Mobilbredd 390 px ===");
  await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 1 });
  await gå();
  ok("kortbilderna är kvadratiska i mobilbredd (inte 900 px höga)", (await ev("[...document.querySelectorAll('.card img')].every(i=>{const r=i.getBoundingClientRect();return Math.abs(r.width-r.height)<2})")) === true);
  await ev("document.querySelector('.card').click()");
  await sov(200);
  ok("gruppvyn går att öppna i mobilbredd", (await synligDetalj()) === true);
  ok("inga vågräta overflow: main", (await ev("document.querySelector('main').scrollWidth <= document.querySelector('main').clientWidth + 1")) === true);
  await svep(-220);
  await sov(250);
  ok("svep fungerar i mobilbredd", (await rubrik()) === "Telefoner och tillbehör");
  await send("Emulation.setTouchEmulationEnabled", { enabled: false });
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });

  ws.close();
} catch (e) {
  console.error("Avbröts av fel:", e && e.stack || e);
  failures++;
} finally {
  try { barn.kill(); } catch {}
  await sov(500);
  fs.rmSync(PROFIL, { recursive: true, force: true });
  console.log(failures === 0 ? "\nALLA INTERAKTIONSTESTER GICK IGENOM" : `\n${failures} TEST MISSLYCKADES`);
  process.exit(failures ? 1 : 0);
}
