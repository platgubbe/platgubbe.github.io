<script>
(function(){
var grupper=[],vald=null,filter="";
var $=function(i){return document.getElementById(i)};
function el(tag,cls,txt){var e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e}
var cats=[];
function kr(n){return Number(n||0).toLocaleString("sv-SE")+" kr"}
function antal(g){return (g.objekt||[]).length}

function drawChips(){
  var C=$("chips");C.textContent="";
  [""].concat(cats).forEach(function(c){
    var b=el("button",c===filter?"on":"s",""===c?"Alla":c);
    b.onclick=function(){filter=c;renderList()};C.appendChild(b)});
}

// --- Startsidan: ett kort per grupp, med basbilden utan ringar ---
function renderList(){
  var L=$("list");L.textContent="";
  drawChips();
  var vis=grupper.filter(function(g){return !filter||g.kategori===filter});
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
    var im=el("img");im.loading="lazy";im.src=g.bild;im.alt="";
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

// --- Gruppvyn: bilden med ringarna + listan över föremålen ---
function openGrupp(g){
  if($("detail").classList.contains("hide")){
    sistFokus=document.activeElement;sparadScroll=window.pageYOffset||0;
  }
  vald=g;
  $("list").classList.add("hide");$("chips").classList.add("hide");$("sect").classList.add("hide");
  var D=$("detail");D.classList.remove("hide");D.textContent="";

  var topp=el("div","top");
  var back=el("button","s","← Tillbaka");back.onclick=closeGrupp;topp.appendChild(back);
  topp.appendChild(el("span","mu pos",grupper.indexOf(g)+1+" av "+grupper.length));
  D.appendChild(topp);

  var p=el("div","panel");

  // Vänster: basbilden med ringarna. Går att klicka för förstoring.
  var vb=el("div","vkall");
  var ram=el("div","ram");
  var im=el("img","big kan-klickas");
  im.src=g.stor||g.bild;im.alt=g.namn||"";im.draggable=false;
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
}

// Overlagg med storre version av gruppbilden
function visaStor(g){
  var o=$("storbild");
  if(!o)return;
  storFokus=document.activeElement;
  o.textContent="";
  o.onclick=function(e){if(e.target===o)stangStor()};
  var bild=el("img","stor-bild");
  bild.src=g.stor||g.bild;bild.alt=g.namn||"";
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
  if(storFokus&&storFokus.focus){try{storFokus.focus({preventScroll:true})}catch(e){}}
  storFokus=null;
}

function closeGrupp(){
  $("detail").classList.add("hide");
  $("chips").classList.remove("hide");$("list").classList.remove("hide");$("sect").classList.remove("hide");
  var sr=$("live");if(sr)sr.textContent="";
  vald=null;
  renderList();
  window.scrollTo(0,sparadScroll);
  if(sistFokus&&sistFokus.focus){try{sistFokus.focus({preventScroll:true})}catch(e){}}
  sistFokus=null;
}

// Escape stanger overlagget forst, sedan gruppvyn.
document.addEventListener("keydown",function(e){
  if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey)return;
  var k=e.key;
  var stor=$("storbild");
  if(stor&&!stor.classList.contains("hide")){
    if(k==="Escape"){e.preventDefault();stangStor()}
    return;
  }
  if($("detail").classList.contains("hide"))return;
  var t=e.target;
  if(t&&(t.tagName==="INPUT"||t.tagName==="TEXTAREA"||t.tagName==="SELECT"||t.isContentEditable))return;
  if(k==="ArrowLeft"){
    var i=grupper.indexOf(vald);
    if(i<=0)return;
    e.preventDefault();openGrupp(grupper[i-1]);
  }else if(k==="ArrowRight"){
    var j=grupper.indexOf(vald);
    if(j>=grupper.length-1)return;
    e.preventDefault();openGrupp(grupper[j+1]);
  }else if(k==="Escape"){
    e.preventDefault();closeGrupp();
  }
});

// Svep i sidled byter grupp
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
  var i=grupper.indexOf(vald);
  if(dx<0){ if(i<grupper.length-1)openGrupp(grupper[i+1]); }
  else    { if(i>0)openGrupp(grupper[i-1]); }
},{passive:true});

function load(){
  var d=window.MARKNAD_DATA||{grupper:[]};
  grupper=(d.grupper||[]).filter(function(g){return g&&g.namn});
  var seen={};
  grupper.forEach(function(g){if(g.kategori&&!seen[g.kategori]){seen[g.kategori]=1;cats.push(g.kategori)}});
  cats.sort();
  renderList();
  var s=$("status");if(s){s.textContent="";s.classList.add("hide")}
}

try{load()}catch(e){
  var s=$("status");if(s){s.textContent="Kunde inte visa sidan.";s.classList.remove("hide")}
}
})();
</script>