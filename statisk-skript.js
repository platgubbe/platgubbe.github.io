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
    if(it.bild){var im=el("img");im.loading="lazy";im.src=it.bild;im.alt=it.title||"";im.onerror=function(){var d=document.createElement("div");d.className="ph";this.parentNode.replaceChild(d,this)};c.appendChild(im)}
    else c.appendChild(el("div","ph"));
    var b=el("div","b");b.appendChild(el("div",null,it.title));
    if(it.category)b.appendChild(el("span","tag",it.category));
    b.appendChild(el("div","price",kr(it.price)));
    if(it.status==="sold")b.appendChild(el("div","sold","Såld"));
    c.appendChild(b);c.onclick=function(){openItem(it,vis.indexOf(it))};L.appendChild(c);
  });
}

function openItem(it,n){
  $("list").classList.add("hide");$("chips").classList.add("hide");
  idx=typeof n==="number"?n:vis.indexOf(it);
  var D=$("detail");D.classList.remove("hide");D.textContent="";
  var bar=el("div","nav");
  var back=el("button","s","← Tillbaka");back.onclick=closeItem;bar.appendChild(back);
  var prev=el("button","s","◀ Föregående");prev.disabled=idx<=0;
  prev.onclick=function(){if(idx>0)openItem(vis[idx-1],idx-1)};
  var next=el("button","s","Nästa ▶");next.disabled=idx>=vis.length-1;
  next.onclick=function(){if(idx<vis.length-1)openItem(vis[idx+1],idx+1)};
  bar.appendChild(prev);bar.appendChild(next);
  if(vis.length>1)bar.appendChild(el("span","mu pos",(idx+1)+" av "+vis.length));
  D.appendChild(bar);
  var p=el("div","panel");
  if(it.bild){var im=el("img","big");im.src=it.bild;im.alt=it.title||"";p.appendChild(im)}
  p.appendChild(el("h2",null,it.title));
  if(it.category)p.appendChild(el("span","tag",it.category));
  p.appendChild(el("div","price",kr(it.price)+(it.status==="sold"?" · Såld":"")));
  p.appendChild(el("p",null,it.description||""));
  D.appendChild(p);
  window.scrollTo(0,0);
}
function closeItem(){
  $("detail").classList.add("hide");$("chips").classList.remove("hide");$("list").classList.remove("hide");
  renderList();
}

function load(){
  var d=window.MARKNAD_DATA||{items:[]};
  items=(d.items||[]).filter(function(x){return x&&x.title});
  var seen={};
  items.forEach(function(x){if(x.category&&!seen[x.category]){seen[x.category]=1;cats.push(x.category)}});
  cats.sort();
  renderList();
}

try{load()}catch(e){
  var s=$("status");if(s){s.textContent="Kunde inte visa varorna."}
}
})();
</script>
