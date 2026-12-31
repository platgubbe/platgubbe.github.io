<script>
(function(){
var grupper=[],vald=null,filter="";
var $=function(i){return document.getElementById(i)};
function el(tag,cls,txt){var e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e}
var cats=[];
function kr(n){return Number(n||0).toLocaleString("sv-SE")+" kr"}
function antal(g){return (g.objekt||[]).length}
// Gruppen visas bara om den passar det valda filtret. Pilarna och svepet går
// genom samma urval, så att räknaren "1 av 2" alltid stämmer med listan.
function synliga(){return grupper.filter(function(g){return !filter||g.kategori===filter})}
function bildAlt(g){return g.namn+": "+antal(g)+" föremål med numrerade röda ringar"}

// Kortbilderna är 900×900 och gruppbilderna 1400×1400 (se SKILL.md).
// Måtten sätts som attribut så att webbläsaren reserverar rätt plats.
var KORT_BILD=900, GRUPP_BILD=1400;

// Bildadresserna får sidans versionsnummer som frågetillägg. GitHub Pages
// cachar bilder i tio minuter; med ?v=... slipper en ny bild-version ligga
// kvar i besökarens cache under samma adress.
var BILD_VERSION="";
try{var metaV=document.querySelector('meta[name="version"]');BILD_VERSION=(metaV&&metaV.content)||""}catch(e){}
function bildUrl(p){return BILD_VERSION?p+"?v="+encodeURIComponent(BILD_VERSION):p}

// Sant när gruppvyn har ett eget historiksteg som går tillbaka till listan.
// Då ska "Tillbaka"/Escape gå tillbaka i historiken i stället för att bara
// byta vy, så att webbläsarens bakåtknapp och vår egen knapp gör samma sak.
var historikTryckt=false;

function historikState(){try{return window.history.state||null}catch(e){return null}}
function adressFor(g){return "#"+encodeURIComponent(g.id||"")}

function drawChips(){
  var C=$("chips");C.textContent="";
  [""].concat(cats).forEach(function(c){
    var b=el("button",c===filter?"on":"s",""===c?"Alla":c);
    // För skärmläsare: markera vilket filter som är valt, inte bara med färg.
    b.setAttribute("aria-pressed",c===filter?"true":"false");
    b.onclick=function(){
      filter=c;renderList();
      // Knappen byggs om av renderList; håll kvar fokus på samma filter.
      for(var j=0;j<C.children.length;j++){
        if(C.children[j].textContent===(""===c?"Alla":c)){
          try{C.children[j].focus({preventScroll:true})}catch(e){}
          break;
        }
      }
    };
    C.appendChild(b)});
}

// --- Startsidan: ett kort per grupp, med basbilden utan ringar ---
function renderList(){
  var L=$("list");L.textContent="";
  drawChips();
  var vis=synliga();
  if(!vis.length){
    L.appendChild(el("p","mu",grupper.length
      ?"Inga grupper i den här kategorin."
      :"Inget att visa just nu – kom tillbaka snart!"));
    return;
  }
  vis.forEach(function(g){
    var c=el("div","card");
    c.tabIndex=0;c.setAttribute("role","button");
    c.setAttribute("aria-label",g.namn+", "+antal(g)+" föremål");
    if(g.id)c.setAttribute("data-gid",g.id);
    var im=el("img");im.loading="lazy";im.src=bildUrl(g.bild);im.alt="";
    im.setAttribute("width",String(KORT_BILD));im.setAttribute("height",String(KORT_BILD));
    im.onerror=function(){var d=document.createElement("div");d.className="ph";
      this.parentNode.replaceChild(d,this)};
    c.appendChild(im);
    var b=el("div","b");
    b.appendChild(el("div","titel",g.namn));
    b.appendChild(el("div","mu",antal(g)+" föremål"));
    c.appendChild(b);
    var oppna=function(){openGrupp(g)};
    c.onclick=oppna;
    c.onkeydown=function(e){
      if(e.key==="Enter"||e.key===" "||e.key==="Spacebar"){e.preventDefault();oppna()}
    };
    L.appendChild(c);
  });
}

var sistFokus=null,sparadScroll=0,storFokus=null;

// Gruppen i adressen, om det finns en. Hash:en är gruppens id (#g1, #g2 …).
function gruppFranHash(){
  var h=(window.location.hash||"").replace(/^#/,"");
  if(!h)return null;
  try{h=decodeURIComponent(h)}catch(e){}
  for(var i=0;i<grupper.length;i++){if(grupper[i].id===h)return grupper[i]}
  return null;
}

// --- Gruppvyn: bilden med ringarna + listan över föremålen ---
function openGrupp(g, franHistorik){
  var varStängd=$("detail").classList.contains("hide");
  if(varStängd){
    sistFokus=document.activeElement;sparadScroll=window.pageYOffset||0;
  }
  vald=g;
  $("list").classList.add("hide");$("chips").classList.add("hide");$("sect").classList.add("hide");
  var D=$("detail");D.classList.remove("hide");D.textContent="";

  var topp=el("div","top");
  var back=el("button","s","← Tillbaka");back.onclick=function(){closeGrupp()};topp.appendChild(back);
  // Räknaren följer samma urval som listan (filtret), inte alla grupper.
  var syn=synliga();var pos=syn.indexOf(g);
  if(pos<0){syn=grupper;pos=syn.indexOf(g)}
  topp.appendChild(el("span","mu pos",(pos+1)+" av "+syn.length));
  D.appendChild(topp);

  var p=el("div","panel");

  // Vänster: basbilden med ringarna. Går att klicka för förstoring.
  var vb=el("div","vkall");
  var ram=el("div","ram");
  var im=el("img","big kan-klickas");
  im.src=bildUrl(g.stor||g.bild);im.alt=bildAlt(g);im.draggable=false;
  im.setAttribute("width",String(GRUPP_BILD));im.setAttribute("height",String(GRUPP_BILD));
  im.tabIndex=0;im.setAttribute("role","button");
  im.setAttribute("aria-label","Visa större bild av "+g.namn);
  im.onclick=function(){visaStor(g)};
  im.onkeydown=function(e){if(e.key==="Enter"||e.key===" "){e.preventDefault();visaStor(g)}};
  ram.appendChild(im);
  vb.appendChild(ram);
  p.appendChild(vb);

  // Höger: gruppens namn, beskrivning och en numrerad lista
  var info=el("div","info");
  var h=el("h2",null,g.namn);h.tabIndex=-1;info.appendChild(h);
  info.appendChild(el("p","mu",g.beskrivning||""));

  var ol=el("ol","objekt");
  (g.objekt||[]).forEach(function(o){
    var li=el("li");
    li.appendChild(el("span","nr",String(o.nr)));
    var txt=el("div","obj");
    txt.appendChild(el("div","otitel",o.titel));
    if(o.beskrivning)txt.appendChild(el("div","omu",o.beskrivning));
    li.appendChild(txt);
    li.appendChild(el("span","opris",kr(o.pris)));
    ol.appendChild(li);
  });
  info.appendChild(ol);
  if(g.forbehall)info.appendChild(el("p","forbehall",g.forbehall));
  p.appendChild(info);

  D.appendChild(p);
  var sr=$("live");
  if(sr)sr.textContent=g.namn+", "+antal(g)+" föremål";
  window.scrollTo(0,0);
  try{h.focus({preventScroll:true})}catch(e){}

  // Lägg gruppen i adressen. Första gången blir det ett nytt historiksteg;
  // byter man grupp med pilarna/svepet uppdateras samma steg.
  if(!franHistorik){
    try{
      if(varStängd){
        window.history.pushState({grupp:g.id},"",adressFor(g));
        historikTryckt=true;
      }else{
        window.history.replaceState(historikTryckt?{grupp:g.id}:null,"",adressFor(g));
      }
    }catch(e){}
  }
}

// Gör sidhuvudet och huvuddelen otillgängliga medan förstoringen är öppen,
// så att varken Tab eller skärmläsaren når innehållet bakom.
function låsBakgrund(lås){
  ["sidhuvud","huvud"].forEach(function(id){
    var d=$(id);if(!d)return;
    if(lås){d.setAttribute("inert","");d.setAttribute("aria-hidden","true")}
    else{d.removeAttribute("inert");d.removeAttribute("aria-hidden")}
  });
}

// Håller Tab/Shift+Tab inom förstoringen. Där finns bara stängknappen.
function fokusInom(rot,baklanges){
  var f=[];
  try{f=Array.prototype.slice.call(rot.querySelectorAll("button,a[href],input,select,textarea,[tabindex]"))}catch(e){}
  if(!f.length)return;
  var i=f.indexOf(document.activeElement),n;
  if(baklanges){n=i<=0?f.length-1:i-1}else{n=(i<0||i>=f.length-1)?0:i+1}
  try{f[n].focus()}catch(e){}
}

// Overlagg med storre version av gruppbilden
function visaStor(g, franHistorik){
  var o=$("storbild");
  if(!o||!o.classList.contains("hide"))return;
  storFokus=document.activeElement;
  o.textContent="";
  // Klick på bakgrunden stänger. Klick på själva bilden ska inte släppa ut
  // tangentbordsfokus till body: lägg då fokus på överlägget (tabindex -1).
  o.onclick=function(e){
    if(e.target===o){stangStor()}
    else if(e.target&&e.target.classList&&e.target.classList.contains("stor-bild")){
      try{o.focus({preventScroll:true})}catch(x){}
    }
  };
  var bild=el("img","stor-bild");
  bild.src=bildUrl(g.stor||g.bild);bild.alt=bildAlt(g);
  bild.setAttribute("width",String(GRUPP_BILD));bild.setAttribute("height",String(GRUPP_BILD));
  o.appendChild(bild);
  var stang=el("button","stor-stang","✕ Stäng");
  stang.setAttribute("aria-label","Stäng den stora bilden");
  stang.onclick=function(){stangStor()};
  o.appendChild(stang);
  o.classList.remove("hide");
  document.body.style.overflow="hidden";
  try{stang.focus()}catch(e){}
  låsBakgrund(true);
  // Eget historiksteg: webbläsarens Bakåt stänger då bara förstoringen.
  if(!franHistorik){try{window.history.pushState({grupp:g.id,stor:true},"",adressFor(g))}catch(e){}}
}
function stangStor(franHistorik){
  var o=$("storbild");
  if(!o||o.classList.contains("hide"))return;
  o.classList.add("hide");o.textContent="";
  document.body.style.overflow="";
  låsBakgrund(false);
  if(storFokus&&storFokus.focus){try{storFokus.focus({preventScroll:true})}catch(e){}}
  storFokus=null;
  if(!franHistorik){
    var st=historikState();
    if(st&&st.stor){try{window.history.back()}catch(e){}}
  }
}

function closeGrupp(franHistorik){
  if(!$("storbild").classList.contains("hide"))stangStor(true);
  $("detail").classList.add("hide");
  $("chips").classList.remove("hide");$("list").classList.remove("hide");$("sect").classList.remove("hide");
  var sr=$("live");if(sr)sr.textContent="";
  vald=null;
  // Listan byggs INTE om här. Korten är kvar i DOM:en och därför kan fokus
  // återlämnas till kortet man kom från; annars pekar sistFokus på en borttagen nod.
  window.scrollTo(0,sparadScroll);
  var mal=sistFokus;
  // Har man kommit via en adress/historik finns inget kort att gå tillbaka
  // till (activeElement var body). Fokusera då första kortet i listan hellre
  // än att lämna fokus på sidans början.
  if(!mal||mal===document.body||(document.contains&&!document.contains(mal))){
    mal=null;
    var L=$("list");
    for(var mi=0;mi<L.children.length;mi++){if(L.children[mi].tagName==="DIV"){mal=L.children[mi];break}}
    if(!mal){var C=$("chips");if(C&&C.children.length)mal=C.children[0]}
  }
  if(mal&&mal.focus){try{mal.focus({preventScroll:true})}catch(e){}}
  sistFokus=null;
  if(!franHistorik){
    if(historikTryckt){
      try{window.history.back()}catch(e){}
    }else if(window.location.hash){
      try{window.history.replaceState(null,"",window.location.pathname+window.location.search)}catch(e){}
    }
  }
}

// Håller vyn i takt med adressen vid Bakåt/Framåt och vid djupa länkar.
function synkaFranAdress(){
  var g=gruppFranHash();
  var st=historikState();
  var stor=$("storbild");
  if(!g){
    if(stor&&!stor.classList.contains("hide"))stangStor(true);
    if(!$("detail").classList.contains("hide"))closeGrupp(true);
    historikTryckt=false;
    return;
  }
  // Adressen kan peka på en grupp som inte matchar det aktiva filtret, t.ex.
  // när man trycker Framåt till en grupp man öppnat innan ett filter valdes.
  // Nollställ då filtret och rita om, så att räknaren och pilarna stämmer med
  // listan när gruppen stängs.
  if(filter&&g.kategori!==filter){
    filter="";renderList();
  }
  historikTryckt=!!(st&&st.grupp);
  if(vald!==g||$("detail").classList.contains("hide"))openGrupp(g,true);
  if(st&&st.stor){
    if(stor.classList.contains("hide"))visaStor(g,true);
  }else if(!stor.classList.contains("hide")){
    stangStor(true);
  }
}

// Nästa/föregående grupp inom det aktiva filtret.
function stegGrupp(riktning){
  var syn=synliga();var i=syn.indexOf(vald);
  if(i<0)return false;
  var n=i+riktning;
  if(n<0||n>=syn.length)return false;
  openGrupp(syn[n]);
  return true;
}

// Escape stänger överlägget först, sedan gruppvyn. Tab hålls i överlägget.
document.addEventListener("keydown",function(e){
  if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey)return;
  var k=e.key;
  var stor=$("storbild");
  if(stor&&!stor.classList.contains("hide")){
    if(k==="Escape"){e.preventDefault();stangStor()}
    else if(k==="Tab"){e.preventDefault();fokusInom(stor,e.shiftKey)}
    return;
  }
  if($("detail").classList.contains("hide"))return;
  var t=e.target;
  if(t&&(t.tagName==="INPUT"||t.tagName==="TEXTAREA"||t.tagName==="SELECT"||t.isContentEditable))return;
  if(k==="ArrowLeft"){
    if(stegGrupp(-1))e.preventDefault();
  }else if(k==="ArrowRight"){
    if(stegGrupp(1))e.preventDefault();
  }else if(k==="Escape"){
    e.preventDefault();closeGrupp();
  }
});

// Svep i sidled byter grupp. Medan förstoringen är öppen gör svep ingenting.
var svepX=0,svepY=0,svepAktiv=false;
document.addEventListener("touchstart",function(e){
  if($("detail").classList.contains("hide")||e.touches.length!==1)return;
  var stor=$("storbild");
  if(stor&&!stor.classList.contains("hide"))return;
  svepX=e.touches[0].clientX;svepY=e.touches[0].clientY;svepAktiv=true;
},{passive:true});
document.addEventListener("touchend",function(e){
  if(!svepAktiv)return;
  svepAktiv=false;
  if($("detail").classList.contains("hide"))return;
  var stor=$("storbild");
  if(stor&&!stor.classList.contains("hide"))return;
  var t=e.changedTouches&&e.changedTouches[0];
  if(!t)return;
  var dx=t.clientX-svepX,dy=t.clientY-svepY;
  if(Math.abs(dx)<50||Math.abs(dx)<=Math.abs(dy))return;
  stegGrupp(dx<0?1:-1);
},{passive:true});

window.addEventListener("popstate",synkaFranAdress);
window.addEventListener("hashchange",synkaFranAdress);

function load(){
  var d=window.MARKNAD_DATA||{grupper:[]};
  grupper=(d.grupper||[]).filter(function(g){return g&&g.namn});
  var seen={};
  grupper.forEach(function(g){if(g.kategori&&!seen[g.kategori]){seen[g.kategori]=1;cats.push(g.kategori)}});
  cats.sort();
  renderList();
  historikTryckt=!!(historikState()&&historikState().grupp);
  synkaFranAdress();
  var s=$("status");if(s){s.textContent="";s.classList.add("hide")}
}

try{load()}catch(e){
  var s=$("status");if(s){s.textContent="Kunde inte visa sidan.";s.classList.remove("hide")}
}
})();
</script>