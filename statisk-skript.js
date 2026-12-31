<script>
(function(){
var PRODUKT="marknad-static";
var items=[],locs={},filter="";
var vis=[],idx=-1;
var $=function(i){return document.getElementById(i)};
function el(tag,cls,txt){var e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e}
var cats=[];
function kr(n){return Number(n||0).toLocaleString("sv-SE")+" kr"}

function drawChips(){
  var C=$("chips");C.textContent="";
  [""].concat(cats).forEach(function(c){
    var b=el("button",c===filter?"on":"s",""===c?"Alla":c);
    b.onclick=function(){filter=c;renderList()};C.appendChild(b)});
}

function renderList(){
  var L=$("list");L.textContent="";
  drawChips();
  vis=items.filter(function(i){return !filter||i.category===filter});
  if(!vis.length){
    L.appendChild(el("p","mu",items.length?"Inga varor i den här kategorin.":"Inga varor just nu – kom tillbaka snart!"));
    return;
  }
  vis.forEach(function(it){
    var c=el("div","card");
    // Tabbart och läsbart för skärmläsare: korten var tidigare oåtkomliga
    // utan mus, eftersom de bara hade onclick.
    c.tabIndex=0;c.setAttribute("role","button");
    c.setAttribute("aria-label",(it.title||"Vara")+", "+kr(it.price)+". Visa detaljer");
    if(it.bild){var im=el("img");im.loading="lazy";im.src=it.bild;im.alt="";im.onerror=function(){var d=document.createElement("div");d.className="ph";this.parentNode.replaceChild(d,this)};c.appendChild(im)}
    else c.appendChild(el("div","ph"));
    var b=el("div","b");b.appendChild(el("div",null,it.title));
    if(it.category)b.appendChild(el("span","tag",it.category));
    b.appendChild(el("div","price",kr(it.price)));
    if(it.status==="sold")b.appendChild(el("div","sold","Såld"));
    c.appendChild(b);
    var oppna=function(){openItem(it,vis.indexOf(it))};
    c.onclick=oppna;
    c.onkeydown=function(e){
      if(e.key==="Enter"||e.key===" "||e.key==="Spacebar"){e.preventDefault();oppna()}
    };
    L.appendChild(c);
  });
}

var sistFokus=null,sparadScroll=0,storFokus=null;

function openItem(it,n){
  if($("detail").classList.contains("hide")){
    // Forsta gangen detaljvyn oppnas: kom ihag var vi kom ifran.
    sistFokus=document.activeElement;sparadScroll=window.pageYOffset||0;
  }
  $("list").classList.add("hide");$("chips").classList.add("hide");$("sect").classList.add("hide");
  idx=typeof n==="number"?n:vis.indexOf(it);
  var D=$("detail");D.classList.remove("hide");D.textContent="";

  // Överst en smal rad: Tillbaka + räknare. Tar minimal höjd.
  var topp=el("div","top");
  var back=el("button","s","← Tillbaka");back.onclick=closeItem;topp.appendChild(back);
  if(vis.length>1)topp.appendChild(el("span","mu pos",(idx+1)+" av "+vis.length));
  D.appendChild(topp);

  // Piltrad som bara visas på mobil: egna knappar ovanför bilden, så
  // ingenting ligger ovanpå motivet. På bred skärm tar ramen hand om dem.
  var piller=el("div","piller");
  var mPrev=el("button","s","◀ Föregående");mPrev.disabled=idx<=0;
  mPrev.setAttribute("aria-label","Föregående vara");
  mPrev.onclick=function(){if(idx>0)openItem(vis[idx-1],idx-1)};
  var mNext=el("button","s","Nästa ▶");mNext.disabled=idx>=vis.length-1;
  mNext.setAttribute("aria-label","Nästa vara");
  mNext.onclick=function(){if(idx<vis.length-1)openItem(vis[idx+1],idx+1)};
  piller.appendChild(mPrev);piller.appendChild(mNext);
  D.appendChild(piller);

  // Två spalter på bred skärm: bild till vänster, uppgifterna till höger.
  var p=el("div","panel");

  // --- Vänster: bilden inuti en ram som ger pilarna eget utrymme ---
  // Ramen är en egen yta några nyanser från sidan. Pilarna sitter i ramens
  // innerkanter och bilden centreras däremellan - då skyms aldrig motivet.
  var vb=el("div","vkall");
  var ram=el("div","ram");
  if(it.bild){
    var im=el("img","big");im.src=it.bild;im.alt=it.title||"";im.draggable=false;
    // Finns en storre version utan oval? Da gar bilden att klicka pa.
    if(it.stor){
      im.className="big kan-klickas";im.tabIndex=0;
      im.setAttribute("role","button");
      im.setAttribute("aria-label","Visa större bild av "+(it.title||"varan"));
      var oppnaStor=function(){visaStor(it)}; 
      im.onclick=oppnaStor;
      im.onkeydown=function(e){if(e.key==="Enter"||e.key===" "||e.key==="Spacebar"){e.preventDefault();oppnaStor()}};
    }
    ram.appendChild(im);
  }
  else ram.appendChild(el("div","ph big"));
  var prev=el("button","pil forra","‹");prev.disabled=idx<=0;
  prev.setAttribute("aria-label","Föregående vara");
  prev.onclick=function(){if(idx>0)openItem(vis[idx-1],idx-1)};
  var next=el("button","pil nasta","›");next.disabled=idx>=vis.length-1;
  next.setAttribute("aria-label","Nästa vara");
  next.onclick=function(){if(idx<vis.length-1)openItem(vis[idx+1],idx+1)};
  ram.appendChild(prev);ram.appendChild(next);
  vb.appendChild(ram);
  p.appendChild(vb);

  // --- Höger: titel, kategori, pris, beskrivning ---
  var info=el("div","info");
  var h=el("h2",null,it.title);h.tabIndex=-1;info.appendChild(h);
  if(it.category)info.appendChild(el("span","tag",it.category));
  info.appendChild(el("div","price",kr(it.price)+(it.status==="sold"?" · Såld":"")));
  info.appendChild(el("p",null,it.description||""));
  p.appendChild(info);

  D.appendChild(p);
  // Skarmlasaren far hora vilken vara som visas, men texten ska INTE synas
  // pa skarmen - den ligger i en osynlig live-region.
  if(vis.length>1){var sr=$("live");if(sr)sr.textContent="Vara "+(idx+1)+" av "+vis.length+": "+it.title}
  window.scrollTo(0,0);
  try{h.focus({preventScroll:true})}catch(e){}
}
// Visar den storre bilden utan oval i ett overlagg. Stangs med klick,
// Escape eller Stang-knappen.
function visaStor(it){
  var o=$("storbild");
  if(!o)return;
  // Kom ihag var fokus stod, sa att vi kan lamna tillbaka den vid stangning.
  storFokus=document.activeElement;
  o.textContent="";
  // Klick pa bakgrunden stanger - klick pa bilden gor det inte.
  o.onclick=function(e){if(e.target===o)stangStor()};
  var bild=el("img","stor-bild");
  bild.src=it.stor;bild.alt=it.title||"";
  o.appendChild(bild);
  var stang=el("button","stor-stang","✕ Stäng");
  stang.setAttribute("aria-label","Stäng den stora bilden");
  stang.onclick=stangStor;
  o.appendChild(stang);
  o.classList.remove("hide");
  document.body.style.overflow="hidden";
  try{stang.focus()}catch(e){}
}
function stangStor(){
  var o=$("storbild");
  if(!o)return;
  o.classList.add("hide");o.textContent="";
  document.body.style.overflow="";
  // Tillbaka till den bild man kom ifran - annars hamnar fokus pa <body>
  // och man far tabba genom hela listan igen.
  if(storFokus&&storFokus.focus){try{storFokus.focus({preventScroll:true})}catch(e){}}
  storFokus=null;
}

function closeItem(){
  $("detail").classList.add("hide");$("chips").classList.remove("hide");$("list").classList.remove("hide");$("sect").classList.remove("hide");
  var sr=$("live");if(sr)sr.textContent="";
  renderList();
  // Tillbaka till kortet man kom ifran, och till samma scroll-lage.
  window.scrollTo(0,sparadScroll);
  if(sistFokus&&sistFokus.focus){try{sistFokus.focus({preventScroll:true})}catch(e){}}
  sistFokus=null;
}

// Piltangenterna bläddrar i detaljvyn; Escape stänger den.
// Lyssnaren ligger på document och gör inget när detaljvyn är stängd.
document.addEventListener("keydown",function(e){
  if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey)return;
  var k=e.key;
  // Är den stora bilden öppen tar Escape den, inte detaljvyn.
  var stor=$("storbild");
  if(stor&&!stor.classList.contains("hide")){
    if(k==="Escape"){e.preventDefault();stangStor()}
    return;
  }
  if($("detail").classList.contains("hide"))return;
  var t=e.target;
  if(t&&(t.tagName==="INPUT"||t.tagName==="TEXTAREA"||t.tagName==="SELECT"||t.isContentEditable))return;
  if(k==="ArrowLeft"){
    if(idx<=0)return;            // finns ingen föregående: låt sidan scrolla som vanligt
    e.preventDefault();openItem(vis[idx-1],idx-1);
  }else if(k==="ArrowRight"){
    if(idx>=vis.length-1)return; // finns ingen nästa: låt sidan scrolla som vanligt
    e.preventDefault();openItem(vis[idx+1],idx+1);
  }else if(k==="Escape"){
    e.preventDefault();closeItem();
  }
});

// Svep i sidled i detaljvyn byter vara. Tröskeln på 50 px gör att ett
// vanligt tryck eller en liten darrande tumme inte räknas som svep.
// Vi kräver också att rörelsen är mer vågrät än lodrät, så att vanlig
// scrollning uppåt/nedåt aldrig byter vara.
var svepX=0,svepY=0,svepAktiv=false;
document.addEventListener("touchstart",function(e){
  if($("detail").classList.contains("hide")||e.touches.length!==1)return;
  svepX=e.touches[0].clientX;svepY=e.touches[0].clientY;svepAktiv=true;
},{passive:true});

document.addEventListener("touchend",function(e){
  if(!svepAktiv)return;
  svepAktiv=false;
  if($("detail").classList.contains("hide"))return;
  var t=e.changedTouches&&e.changedTouches[0];
  if(!t)return;
  var dx=t.clientX-svepX,dy=t.clientY-svepY;
  if(Math.abs(dx)<50||Math.abs(dx)<=Math.abs(dy))return;
  if(dx<0){                       // svep åt vänster: nästa vara
    if(idx<vis.length-1)openItem(vis[idx+1],idx+1);
  }else{                          // svep åt höger: föregående vara
    if(idx>0)openItem(vis[idx-1],idx-1);
  }
},{passive:true});

function load(){
  var d=window.MARKNAD_DATA||{items:[]};
  items=(d.items||[]).filter(function(x){return x&&x.title});
  var seen={};
  items.forEach(function(x){if(x.category&&!seen[x.category]){seen[x.category]=1;cats.push(x.category)}});
  cats.sort();
  renderList();
  // Statusraden ("Laddar…") ska bara synas tillfälligt och försvinna när
  // listan är ritad. Den används annars enbart för felbesked.
  var s=$("status");if(s){s.textContent="";s.classList.add("hide")}
}

try{load()}catch(e){
  var s=$("status");if(s){s.textContent="Kunde inte visa varorna.";s.classList.remove("hide")}
}
})();
</script>