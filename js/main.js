// منطق الموقع الرئيسي - Main site logic

var $=function(id){return document.getElementById(id);};
var currentFilm=0,filmStarted=false,currentCity=0;
var doorOpen=false,doorClosing=false,doorSource=null,doorFocus=null,doorTimers=[],doorFlightAnim=null,doorFlightTransform="";
var voice=$("voice"),voiceKey=null;

/* strip */
(function(){var words="MAROC <b><svg viewBox='0 0 100 100' style='width:.95em;height:.95em;vertical-align:-.12em' aria-hidden='true'><polygon points='50,5 61,39 97,39 68,60 79,95 50,74 21,95 32,60 3,39 39,39' fill='none' stroke='#0a7a3d' stroke-width='7' stroke-linejoin='round'/></svg></b> المغرب <b><svg viewBox='0 0 100 100' style='width:.95em;height:.95em;vertical-align:-.12em' aria-hidden='true'><polygon points='50,5 61,39 97,39 68,60 79,95 50,74 21,95 32,60 3,39 39,39' fill='none' stroke='#0a7a3d' stroke-width='7' stroke-linejoin='round'/></svg></b> CULTURE <b><svg viewBox='0 0 100 100' style='width:.95em;height:.95em;vertical-align:-.12em' aria-hidden='true'><polygon points='50,5 61,39 97,39 68,60 79,95 50,74 21,95 32,60 3,39 39,39' fill='none' stroke='#0a7a3d' stroke-width='7' stroke-linejoin='round'/></svg></b> الثقافة <b><svg viewBox='0 0 100 100' style='width:.95em;height:.95em;vertical-align:-.12em' aria-hidden='true'><polygon points='50,5 61,39 97,39 68,60 79,95 50,74 21,95 32,60 3,39 39,39' fill='none' stroke='#0a7a3d' stroke-width='7' stroke-linejoin='round'/></svg></b> ";
var half="";for(var i=0;i<4;i++)half+="<span>"+words+"</span>";
$("stripTrack").innerHTML=half+half;})();

function renderHero(){
  var h=$("heroTitle");h.innerHTML="";
  HERO[LANG].forEach(function(w,i){
    var s=document.createElement("span");s.className="w";
    var inner=document.createElement("span");inner.textContent=w;
    if(i===HERO[LANG].length-1)inner.className="gold";
    inner.style.animationDelay=(0.6+i*0.14)+"s";
    s.appendChild(inner);h.appendChild(s);h.appendChild(document.createTextNode(" "));
  });
}
var FILM_PLACE_T=[
{ar:"المغرب كله",fr:"Tout le Maroc"},{ar:"مراكش",fr:"Marrakech"},{ar:"فاس",fr:"Fès"},
{ar:"شفشاون",fr:"Chefchaouen"},{ar:"أكادير",fr:"Agadir"},{ar:"الصويرة",fr:"Essaouira"},
{ar:"مرزوكة",fr:"Merzouga"},{ar:"الدار البيضاء",fr:"Casablanca"},{ar:"الرباط",fr:"Rabat"},
{ar:"طنجة",fr:"Tanger"}];
function pauseOtherVideos(except){
  document.querySelectorAll("video.inlinevid").forEach(function(v){if(v!==except&&!v.paused)v.pause();});
}
/* start buffering a video before the tap lands, so playback is instant */
function primeVideo(v,src){
  if(!v||!src)return;
  var wasNone=v.preload==="none";
  v.preload="auto";
  if(v.getAttribute("src")!==src){v.src=src;v.load();}
  else if(wasNone&&v.readyState===0)v.load();
}
/* light touch for "nearby" hints: fetch only the header/first frames,
   never the whole heavy film, so it cannot slow the video actually tapped */
function metaVideo(v,src){
  if(!v||!src||doorOpen)return;
  if(v.getAttribute("src")===src)return;
  v.preload="metadata";v.src=src;v.load();
}
/* "paused" is a live property, never an attribute, so a CSS selector
   could never see it and always reported a video as playing: that
   silently blocked every preload on this page */
function anyInlinePlaying(){
  var vs=document.querySelectorAll("video.inlinevid");
  for(var i=0;i<vs.length;i++)if(!vs[i].paused&&!vs[i].ended)return true;
  return false;
}
/* start a tapped video and keep trying until it really moves: some
   phone browsers refuse the first play() while the file is still
   opening, and the old code swallowed that refusal and left a
   still poster with no explanation */
function startVideo(v){
  if(!v)return;
  v.controls=true;
  var tries=0;
  function attempt(){
    if(!v.paused)return;
    var pr;
    try{pr=v.play();}catch(e){pr=null;}
    if(pr&&pr.catch)pr.catch(function(){
      if(++tries>6)return;
      if(v.readyState<2&&v.networkState===3)v.load();
      setTimeout(attempt,350);
    });
  }
  v.addEventListener("canplay",function h(){v.removeEventListener("canplay",h);attempt();});
  attempt();
}
/* jump (no long smooth-scroll) only when the stage is off screen */
function showStage(el){
  var r=el.getBoundingClientRect(),vh=window.innerHeight;
  if(r.bottom<90||r.top>vh-90)el.scrollIntoView({behavior:"auto",block:"center"});
}
var FILM_PHOTO=["assets/poster-maroc.jpg","assets/marrakech.webp","assets/fes.jpg","assets/chefchaouen.jpg","assets/mini-agadir.jpg","assets/essaouira.webp","assets/merzouga.jpg","assets/casablanca.jpg","assets/poster-patrimoine.jpg","assets/poster-littoral.jpg"];
/* miniature of every city film: a clear 16/9 thumbnail of that city, on the video and in the row */
var FILM_MINI=["assets/grand-finale-bg.jpg","assets/mini-marrakech.jpg","assets/mini-fes.jpg","assets/mini-chefchaouen.jpg","assets/mini-agadir.jpg","assets/mini-essaouira.jpg","assets/mini-merzouga.jpg","assets/mini-casablanca.jpg","assets/mini-rabat.jpg","assets/mini-tanger.jpg"];
function nfCard(img,title,sub,dur,rank,on,fn,warm){
  var b=document.createElement("button");b.type="button";
  b.className="nfcard"+(on?" on":"");
  b.innerHTML='<img loading="lazy" decoding="async" src="'+img+'" alt=""><span class="rank">'+rank+'</span><span class="dur">'+dur+'</span><span class="cap"><b></b><span></span></span>';
  b.querySelector("img").alt=title;
  b.querySelector(".cap b").textContent=title;
  b.querySelector(".cap span").textContent=sub;
  b.setAttribute("aria-label",title);
  b.addEventListener("click",fn);
  if(warm){b.addEventListener("pointerdown",warm);b.addEventListener("pointerenter",warm);b.addEventListener("focus",warm);}
  return b;
}
function scrollRow(row,dir){
  var rtl=document.documentElement.dir==="rtl";
  row.scrollBy({left:(rtl?-dir:dir)*Math.min(row.clientWidth*0.85,720),behavior:"smooth"});
}
var craftRowLang="",filmNear=false,craftNear=false;
function setDoorLabels(){
  $("doorCinemaTitle").textContent=FILMS[currentFilm][LANG][0];
  $("doorCinemaCloseLabel").textContent=T[LANG].doorClose;
  $("doorCinemaClose").setAttribute("aria-label",T[LANG].doorClose);
}
/* the finale door below the route always carries "Morocco in one film" alone;
   city films never replace it and never scroll down to it */
function paintFilm(){
  if(!doorOpen)currentFilm=0;
  var f=FILMS[0],bg=$("filmPhoto");
  if(bg.getAttribute("src")!==FILM_MINI[0])bg.src=FILM_MINI[0];
  bg.alt=FILM_PLACE_T[0][LANG];
  $("filmBadge").textContent=T[LANG].finaleBadge;
  $("filmTitle").textContent=f[LANG][0];
  $("filmDesc").textContent=f[LANG][1];
  $("filmPlace").innerHTML="";
  var m1=document.createElement("span");m1.textContent=FILM_PLACE_T[0][LANG];
  var m2=document.createElement("span");m2.className="sep";m2.textContent="  ·  "+f.dur;
  $("filmPlace").appendChild(m1);$("filmPlace").appendChild(m2);
  $("filmPlayLabel").textContent=T[LANG].playFilm;
  $("filmStage").setAttribute("aria-label",T[LANG].journeyWatch+" — "+f[LANG][0]);
  setDoorLabels();
  if(filmNear&&!doorOpen&&!filmStarted&&!anyInlinePlaying())metaVideo($("filmPlayer"),f.src);
}
function renderFilms(){paintFilm();}
function clearDoorTimers(){doorTimers.forEach(function(id){clearTimeout(id);});doorTimers=[];}
function doorLater(fn,ms){doorTimers.push(setTimeout(fn,ms));}
function doorReducedMotion(){return !!(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches);}
function placeDoorFlight(source){
  var r=source.getBoundingClientRect(),flight=$("doorFlight");
  flight.style.left=r.left+"px";flight.style.top=r.top+"px";
  flight.style.width=r.width+"px";flight.style.height=r.height+"px";
  var tw=Math.min(880,window.innerWidth*0.94,window.innerHeight*1.24),th=tw*9/16;
  var scale=Math.min((th*1.14)/Math.max(r.height,1),(tw*1.18)/Math.max(r.width,1));
  scale=Math.max(scale,1.05);
  var dx=window.innerWidth/2-(r.left+r.width/2),dy=window.innerHeight/2-(r.top+r.height/2);
  doorFlightTransform="translate("+dx+"px,"+dy+"px) scale("+scale+")";
  return r;
}
function finishCloseDoor(){
  clearDoorTimers();
  if(doorFlightAnim){doorFlightAnim.cancel();doorFlightAnim=null;}
  var overlay=$("doorCinema"),v=$("filmPlayer");
  if(!v.paused)v.pause();
  overlay.classList.remove("active","opening","entered","closing","leaving","zooming");
  document.documentElement.classList.remove("door-open");
  document.body.classList.remove("door-open");
  doorOpen=false;doorClosing=false;filmStarted=false;currentFilm=0;setDoorLabels();
  if(doorFocus&&doorFocus.focus)doorFocus.focus({preventScroll:true});
  overlay.setAttribute("aria-hidden","true");
  doorSource=null;doorFocus=null;
  if(filmNear&&!anyInlinePlaying())metaVideo(v,FILMS[0].src);
}
function closeDoorFilm(){
  if(!doorOpen||doorClosing)return;
  var overlay=$("doorCinema"),v=$("filmPlayer"),flight=$("doorFlight");
  if(doorReducedMotion()||!overlay.classList.contains("entered")){finishCloseDoor();return;}
  doorClosing=true;clearDoorTimers();
  if(!v.paused)v.pause();
  if(doorSource)placeDoorFlight(doorSource);
  if(doorFlightAnim){doorFlightAnim.cancel();doorFlightAnim=null;}
  flight.style.transform=doorFlightTransform;
  overlay.classList.remove("entered");
  overlay.classList.add("closing","zooming");
  void overlay.offsetWidth;
  requestAnimationFrame(function(){overlay.classList.remove("opening");});
  doorLater(function(){
    overlay.classList.add("leaving");
    if(flight.animate){
      doorFlightAnim=flight.animate(
        [{transform:doorFlightTransform},{transform:"translate(0px,0px) scale(1)"}],
        {duration:620,easing:"cubic-bezier(.65,0,.25,1)",fill:"forwards"});
    }else flight.style.transform="translate(0px,0px) scale(1)";
  },540);
  doorLater(finishCloseDoor,1200);
}
/* entering a film: no page scroll at all — the tapped arched miniature is
   cloned where it stands, zooms to the centre, its two leaves swing open,
   and the film plays in the framed player with the route around it */
function openDoorFilm(i,source,imgSrc,objectPosition,focusTarget){
  if(doorOpen||doorClosing||!source)return;
  var f=FILMS[i],v=$("filmPlayer"),overlay=$("doorCinema"),flight=$("doorFlight");
  currentFilm=i;filmStarted=true;doorOpen=true;doorClosing=false;
  doorSource=source;doorFocus=focusTarget||source;
  stopVoice();pauseOtherVideos(v);primeVideo(v,f.src);v.poster=imgSrc;
  if(v.readyState>0){try{v.currentTime=0;}catch(e){}}
  setDoorLabels();
  [$("doorFlightImgLeft"),$("doorFlightImgRight")].forEach(function(img){
    img.src=imgSrc;img.style.objectPosition=objectPosition||"50% 50%";
  });
  clearDoorTimers();
  if(doorFlightAnim){doorFlightAnim.cancel();doorFlightAnim=null;}
  flight.style.transform="translate(0px,0px) scale(1)";
  overlay.classList.remove("opening","entered","closing","leaving","zooming");
  overlay.setAttribute("aria-hidden","false");
  document.documentElement.classList.add("door-open");
  document.body.classList.add("door-open");
  placeDoorFlight(source);
  overlay.classList.add("active");
  void overlay.offsetWidth;
  startVideo(v);
  if(doorReducedMotion()){
    overlay.classList.add("opening","entered");
    $("doorCinemaClose").focus({preventScroll:true});
    return;
  }
  if(flight.animate){
    doorFlightAnim=flight.animate(
      [{transform:"translate(0px,0px) scale(1)"},{transform:doorFlightTransform}],
      {duration:720,easing:"cubic-bezier(.65,0,.25,1)",fill:"forwards"});
  }else flight.style.transform=doorFlightTransform;
  doorLater(function(){overlay.classList.add("zooming");},280);
  doorLater(function(){overlay.classList.add("opening");},400);
  doorLater(function(){
    overlay.classList.add("entered");
    $("doorCinemaClose").focus({preventScroll:true});
  },1020);
}
$("filmStage").addEventListener("click",function(){
  var gf=$("grandFinale");
  if(gf.classList.contains("star-enter"))return;
  gf.classList.add("star-enter");
  setTimeout(function(){openDoorFilm(0,$("finaleDoorFrame"),FILM_MINI[0],"50% 50%",$("filmStage"));},620);
  setTimeout(function(){gf.classList.remove("star-enter");},1800);
});
function warmFinale(){if(!doorOpen&&!anyInlinePlaying())primeVideo($("filmPlayer"),FILMS[0].src);}
$("filmStage").addEventListener("pointerdown",warmFinale);
$("filmStage").addEventListener("pointerenter",warmFinale);
$("filmStage").addEventListener("focus",warmFinale);
document.querySelector(".door-cinema-backdrop").addEventListener("click",closeDoorFilm);
$("doorCinemaClose").addEventListener("click",closeDoorFilm);
$("filmPlayer").addEventListener("play",function(){filmStarted=true;});
document.addEventListener("keydown",function(e){
  if(doorOpen&&e.key==="Escape"){e.preventDefault();e.stopPropagation();closeDoorFilm();}
},true);
function renderCities(){
  var pills=$("cityPills");pills.innerHTML="";
  CITIES.forEach(function(c,i){
    var b=document.createElement("button");b.type="button";b.textContent=c[LANG].name;
    if(i===currentCity)b.className="on";
    b.addEventListener("click",function(){showCity(i,true);});
    pills.appendChild(b);
  });
  paintCity();
}
function paintCity(){
  var c=CITIES[currentCity],d=c[LANG];
  var ci=$("cityImg");if(ci.getAttribute("src")!==c.img)ci.src=c.img;ci.alt=d.name;
  $("cityNick").textContent=d.nick;$("cityName").textContent=d.name;$("cityDesc").textContent=d.desc;
  var ul=$("cityPoints");ul.innerHTML="";
  d.points.forEach(function(p){var li=document.createElement("li");li.textContent=p;ul.appendChild(li);});
  document.querySelectorAll("#cityPills button").forEach(function(b,j){b.classList.toggle("on",j===currentCity);});
}
function showCity(i,animate){
  if(i===currentCity)return;
  currentCity=i;stopVoice();
  paintCity();
  var img=$("cityImg");
  img.classList.remove("cityin");void img.offsetWidth;img.classList.add("cityin");
}
function updateCityAudioBtn(){
  var b=$("cityAudioBtn"),playing=voiceKey==="city"&&!voice.paused;
  b.textContent=(playing?"■ ":"▶ ")+L(T.ar[playing?"stopAudio":"audioTour"],T.fr[playing?"stopAudio":"audioTour"]);
  b.classList.toggle("playing",!!playing);
}
function stopVoice(){voice.pause();voiceKey=null;updateCityAudioBtn();}
function toggleVoice(key,src){
  if(voiceKey===key&&!voice.paused){stopVoice();return;}
  stopVoice();pauseOtherVideos(null);voiceKey=key;voice.src=src;
  var p=voice.play();if(p&&p.catch)p.catch(function(){});
  updateCityAudioBtn();
}
voice.addEventListener("ended",stopVoice);
$("cityAudioBtn").addEventListener("click",function(){
  toggleVoice("city","assets/audio-city-"+CITIES[currentCity].slug+"-"+LANG+".mp3");});
function renderDishes(){
  var grid=$("dishGrid");
  if(grid.children.length===DISHES.length){
    DISHES.forEach(function(d,i){
      var el=grid.children[i];
      el.querySelector("h3").textContent=d[LANG].t;
      el.querySelector("p").textContent=d[LANG].d;
      var im=el.querySelector(".imgrev img");if(im)im.alt=d[LANG].t;
    });
    return;
  }
  grid.innerHTML="";
  DISHES.forEach(function(d,i){
    var el=document.createElement("article");el.className="dish rv";
    el.style.transitionDelay=(i*0.08)+"s";
    if(d.scene==="rfissa"){
      el.innerHTML='<div class="foodscene fs-rfissa" dir="ltr" aria-hidden="true"><img class="ph" loading="lazy" decoding="async" src="assets/rfissa-plate.jpg" alt=""><img class="layer lid" loading="lazy" decoding="async" src="assets/rfissa-lid.webp" alt=""><div class="wisp w1"></div><div class="fsbar"><i></i></div></div><h3></h3><p></p>';
    }else{
      el.innerHTML='<div class="imgrev"><img loading="lazy" decoding="async" src="'+d.img+'" alt=""></div><h3></h3><p></p>';
      el.querySelector("img").alt=d[LANG].t;
    }
    el.querySelector("h3").textContent=d[LANG].t;
    el.querySelector("p").textContent=d[LANG].d;
    grid.appendChild(el);
  });
  observeReveals(grid);
  if(typeof collectFoodScenes==="function")collectFoodScenes();
}
var currentCraft=0;
function paintCraft(){
  var c=CRAFTS[currentCraft],d=c[LANG],v=$("craftPlayer"),bg=$("craftPhoto");
  if(bg.getAttribute("src")!==c.img)bg.src=c.img;bg.alt=d[0];
  bg.classList.remove("swap");void bg.offsetWidth;bg.classList.add("swap");
  $("craftBadge").textContent=T[LANG].featured;
  $("craftTitle").textContent=d[0];
  $("craftDesc").textContent=d[1];
  $("craftMeta").innerHTML="";
  var m1=document.createElement("span");m1.textContent=T[LANG].craftVideo;
  var m2=document.createElement("span");m2.className="sep";m2.textContent="  ·  0:10";
  $("craftMeta").appendChild(m1);$("craftMeta").appendChild(m2);
  $("craftCount").textContent=(currentCraft+1)+" / "+CRAFTS.length;
  $("craftPlayLabel").textContent=T[LANG].playFilm;
  $("craftPrev").setAttribute("aria-label",T[LANG].filmPrev);
  $("craftNext").setAttribute("aria-label",T[LANG].filmNext);
  $("craftRowPrev").setAttribute("aria-label",T[LANG].filmPrev);
  $("craftRowNext").setAttribute("aria-label",T[LANG].filmNext);
  v.poster=c.img;
  var row=$("craftRow");
  if(craftRowLang!==LANG){
    craftRowLang=LANG;row.innerHTML="";
    CRAFTS.forEach(function(cr,i){
      row.appendChild(nfCard(cr.img,cr[LANG][0],cr[LANG][1],"0:10",i+1,i===currentCraft,function(){
        selectCraft(i,true);
      },function(){if(!$("craftStage").classList.contains("started")&&!anyInlinePlaying())primeVideo($("craftPlayer"),cr.video);}));
    });
  }
  Array.prototype.forEach.call(row.children,function(c2,i){c2.classList.toggle("on",i===currentCraft);});
  if(craftNear&&!anyInlinePlaying())metaVideo(v,c.video);
}
function playCraft(){
  var c=CRAFTS[currentCraft],v=$("craftPlayer");
  stopVoice();pauseOtherVideos(v);
  primeVideo(v,c.video);
  $("craftStage").classList.add("started");
  startVideo(v);
}
function selectCraft(i,autoplay){
  var n=CRAFTS.length;i=((i%n)+n)%n;
  if(i!==currentCraft){
    var v=$("craftPlayer");if(!v.paused)v.pause();
    currentCraft=i;
    $("craftStage").classList.remove("started");
    paintCraft();
  }
  if(autoplay){playCraft();showStage($("craftStage"));}
}
function renderCrafts(){paintCraft();}
$("craftPrev").addEventListener("click",function(){selectCraft(currentCraft-1,false);});
$("craftNext").addEventListener("click",function(){selectCraft(currentCraft+1,false);});
$("craftRowPrev").addEventListener("click",function(){scrollRow($("craftRow"),-1);});
$("craftRowNext").addEventListener("click",function(){scrollRow($("craftRow"),1);});
$("craftPlayBtn").addEventListener("click",playCraft);
$("craftPlayBtn").addEventListener("pointerdown",function(){primeVideo($("craftPlayer"),CRAFTS[currentCraft].video);});
$("craftPlayer").addEventListener("play",function(){$("craftStage").classList.add("started");});
$("craftStage").addEventListener("keydown",function(e){
  if(e.key!=="ArrowRight"&&e.key!=="ArrowLeft")return;
  e.preventDefault();
  var rtl=document.documentElement.dir==="rtl";
  var forward=(e.key==="ArrowRight")!==rtl;
  selectCraft(currentCraft+(forward?1:-1),false);
});
function renderGenres(){
  var box=$("genreList");
  if(box.children.length===GENRES.length){
    GENRES.forEach(function(g,i){
      var d=g[LANG],el=box.children[i];
      el.querySelector(".gtext h3").textContent=d[0];
      el.querySelector(".gd").textContent=d[1];
      el.querySelector(".glabel").textContent=T[LANG].musicVideo;
      el.querySelector(".gplay").setAttribute("aria-label",T[LANG].musicVideo+" \u2014 "+d[0]);
    });
    return;
  }
  box.innerHTML="";
  GENRES.forEach(function(g,i){
    var d=g[LANG],el=document.createElement("article");
    el.className="genre rv";
    /* every genre, Dakka Marrakchia included, is a local film: its photo
       is the miniature on the video, and tapping it plays in place,
       offline, with no enlargement and no pop-up */
    var media='<div class="gmedia"><div class="gvideo"><video class="inlinevid" controls playsinline preload="none" poster="'+g.img+'" src="'+g.video+'"></video>'+
      '<button type="button" class="gplay"><span><svg viewBox="0 0 16 16"><path d="M3 1.5v13l11-6.5z"/></svg></span></button></div></div>';
    el.innerHTML='<div class="gtext"><p class="n">'+("0"+(i+1)).slice(-2)+'</p><h3></h3><p class="gd"></p><p class="glabel"></p></div>'+media;
    el.querySelector("h3").textContent=d[0];
    el.querySelector(".gd").textContent=d[1];
    el.querySelector(".glabel").textContent=T[LANG].musicVideo;
    el.querySelector(".gplay").setAttribute("aria-label",T[LANG].musicVideo+" \u2014 "+d[0]);
    var v=el.querySelector("video");
    el.querySelector(".gplay").addEventListener("pointerdown",function(){primeVideo(v,g.video);});
    el.querySelector(".gplay").addEventListener("pointerenter",function(){if(!anyInlinePlaying())primeVideo(v,g.video);});
    el.querySelector(".gplay").addEventListener("click",function(){
      stopVoice();pauseOtherVideos(v);primeVideo(v,g.video);el.classList.add("started");
      startVideo(v);
    });
    v.addEventListener("play",function(){el.classList.add("started");});
    box.appendChild(el);
  });
  observeReveals(box);
}
function renderHistory(){
  var tl=$("timeline");
  tl.querySelectorAll(".tl-item").forEach(function(e){e.remove();});
  HISTORY.forEach(function(h,i){
    var d=h[LANG],el=document.createElement("article");
    el.className="tl-item "+(i%2?"rv-r":"rv-l");
    el.innerHTML='<span class="dot"></span><p class="year">'+h.year+'</p><h3></h3><p class="d"></p>';
    el.querySelector("h3").textContent=d[0];el.querySelector(".d").textContent=d[1];
    tl.appendChild(el);
  });
  observeReveals(tl);
}
/* journey: nine arched doors on the golden route; a tap zooms through
   that city's own door into its film, with no scrolling anywhere */
function renderJourney(){
  var route=$("journeyRoute"),stops=route.querySelectorAll(".jstop");
  if(stops.length===JOURNEY.length){
    JOURNEY.forEach(function(j,i){
      var el=stops[i],name=CITIES[j.city][LANG].name;
      el.querySelector(".jname").textContent=name;
      el.querySelector(".jstory").textContent=j[LANG];
      el.setAttribute("aria-label",T[LANG].journeyWatch+" \u2014 "+name);
    });
    return;
  }
  JOURNEY.forEach(function(j,i){
    var name=CITIES[j.city][LANG].name,film=CITIES[j.city].film;
    var b=document.createElement("button");b.type="button";b.className="jstop rv";
    b.setAttribute("aria-haspopup","dialog");
    b.style.transitionDelay=(i*0.09)+"s";
    b.innerHTML='<span class="jnode">'+("0"+(i+1)).slice(-2)+'</span><span class="jarch"><img loading="lazy" decoding="async" src="'+j.img+'" alt=""'+(j.pos?' style="object-position:'+j.pos+'"':'')+'><span class="jdoor-seam" aria-hidden="true"></span><span class="jdoor-ring jdoor-ring-l" aria-hidden="true"></span><span class="jdoor-ring jdoor-ring-r" aria-hidden="true"></span><span class="jplay" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M3 1.5v13l11-6.5z"/></svg></span></span><span class="jname"></span><span class="jstory"></span>';
    b.querySelector(".jname").textContent=name;
    b.querySelector(".jstory").textContent=j[LANG];
    b.setAttribute("aria-label",T[LANG].journeyWatch+" \u2014 "+name);
    function warm(){if(!doorOpen&&!filmStarted&&!anyInlinePlaying())primeVideo($("filmPlayer"),FILMS[film].src);}
    b.addEventListener("pointerdown",warm);b.addEventListener("pointerenter",warm);
    b.addEventListener("click",function(){
      showCity(j.city,true);
      openDoorFilm(film,b.querySelector(".jarch"),j.img,j.pos,b);
    });
    route.appendChild(b);
  });
  observeReveals(route);
}
/* language */
function setLang(lang){
  LANG=lang;stopVoice();
  document.documentElement.lang=lang;
  document.documentElement.dir=lang==="ar"?"rtl":"ltr";
  document.title=lang==="ar"?"الثقافة المغربية — عرض تقديمي":"La culture marocaine — Présentation";
  $("coatArms").alt=lang==="ar"?"شعار المملكة المغربية":"Armoiries du Royaume du Maroc";
  $("btnAr").classList.toggle("on",lang==="ar");
  $("btnFr").classList.toggle("on",lang==="fr");
  document.querySelectorAll("[data-t]").forEach(function(el){el.innerHTML=T[lang][el.getAttribute("data-t")]||"";});
  renderHero();renderFilms();renderCities();renderDishes();renderCrafts();renderGenres();renderHistory();
  renderJourney();updateCityAudioBtn();
  var fp=document.getElementById("filmPhoto");if(fp)fp.src=lang==="fr"?"assets/grand-finale-bg-fr.jpg":"assets/grand-finale-bg.jpg";
  var fv=document.getElementById("filmPlayer");if(fv)fv.poster=lang==="fr"?"assets/grand-finale-bg-fr.jpg":"assets/grand-finale-bg.jpg";
}
$("btnAr").addEventListener("click",function(){setLang("ar");});
$("btnFr").addEventListener("click",function(){setLang("fr");});

/* reveal + counters */
var io=new IntersectionObserver(function(entries){
  entries.forEach(function(e){
    if(!e.isIntersecting)return;
    e.target.classList.add("in");io.unobserve(e.target);
    e.target.querySelectorAll("[data-count]").forEach(runCounter);
    if(e.target.hasAttribute("data-count"))runCounter(e.target);
  });
},{threshold:0.12,rootMargin:"0px 0px -6% 0px"});
function observeReveals(root){
  (root||document).querySelectorAll(".rv:not(.in),.rv-l:not(.in),.rv-r:not(.in),.imgrev:not(.in)").forEach(function(el){io.observe(el);});
}
function runCounter(el){
  if(el.dataset.done)return;el.dataset.done="1";
  var target=+el.getAttribute("data-count"),t0=null;
  function step(t){if(!t0)t0=t;var p=Math.min((t-t0)/1600,1);
    el.textContent=Math.round(target*(1-Math.pow(1-p,4)));
    if(p<1)requestAnimationFrame(step);}
  requestAnimationFrame(step);
}

/* food scenes: scrub each dish photograph with scroll position, smoothed */
var foodScenes=[];
function collectFoodScenes(){
  var prev={};
  foodScenes.forEach(function(s){prev[s.el.dataset.fsKey||""]=s.cur;});
  foodScenes=Array.prototype.slice.call(document.querySelectorAll(".foodscene")).map(function(el,i){
    el.dataset.fsKey="fs"+i;
    return {el:el,cur:prev["fs"+i]||0,tgt:0};
  });
  foodTargets();
}
collectFoodScenes();
var foodReduced=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
var foodTicking=false;
function foodTargets(){
  var vh=window.innerHeight;
  foodScenes.forEach(function(s){
    if(foodReduced){s.tgt=1;return;}
    var r=s.el.getBoundingClientRect();
    var p=(vh*0.9-r.top)/(vh*0.72);
    s.tgt=Math.max(0,Math.min(1,p));
  });
  if(!foodTicking){foodTicking=true;requestAnimationFrame(foodTick);}
}
function foodTick(){
  var moving=false;
  foodScenes.forEach(function(s){
    var d=s.tgt-s.cur;
    if(Math.abs(d)>0.0008){s.cur+=d*0.14;moving=true;}
    else s.cur=s.tgt;
    s.el.style.setProperty("--p",s.cur.toFixed(4));
    s.el.style.setProperty("--saw",Math.sin(s.cur*30).toFixed(3));
  });
  if(moving)requestAnimationFrame(foodTick);
  else foodTicking=false;
}

/* scroll motion: progress, nav, parallax, hero fade, timeline fill */
var pxEls=[],ticking=false,maxScroll=1,foodNear=false;
function collectPx(){pxEls=Array.prototype.slice.call(document.querySelectorAll("[data-px]"));}
function measureScroll(){var h=document.documentElement;maxScroll=Math.max(1,h.scrollHeight-h.clientHeight);}
function onScroll(){
  var y=window.scrollY;
  var max=maxScroll;
  $("progress").style.width=(max>0?y/max*100:0)+"%";
  $("nav").classList.toggle("scrolled",y>window.innerHeight*0.82);
  var vh=window.innerHeight;
  pxEls.forEach(function(el){
    var r=el.parentElement.getBoundingClientRect();
    if(r.bottom<-200||r.top>vh+200)return;
    var off=(r.top+r.height/2-vh/2)*parseFloat(el.getAttribute("data-px"));
    el.style.transform="translateY("+(-off).toFixed(1)+"px)";
  });
  var hero=$("heroInner");
  if(y<vh){hero.style.transform="translateY("+(y*0.28)+"px)";hero.style.opacity=Math.max(0,1-y/(vh*0.75));}
  var tl=$("timeline"),fill=$("tlFill");
  if(tl&&fill){var tr=tl.getBoundingClientRect();
    var p=Math.min(Math.max((vh*0.72-tr.top)/tr.height,0),1);
    fill.style.height=(p*tr.height)+"px";}
  if(foodNear)foodTargets();
  ticking=false;
}
window.addEventListener("scroll",function(){if(!ticking){ticking=true;requestAnimationFrame(onScroll);}},{passive:true});
window.addEventListener("resize",function(){measureScroll();onScroll();});
/* gentle mouse drift on hero */
document.querySelector(".hero").addEventListener("mousemove",function(e){
  if(window.scrollY>window.innerHeight)return;
  var dx=(e.clientX/window.innerWidth-0.5)*16,dy=(e.clientY/window.innerHeight-0.5)*10;
  $("heroInner").style.translate=dx+"px "+dy+"px";
});

/* presentation mode */
var slides=[],slideIdx=0;
function goSlide(i){
  slideIdx=Math.max(0,Math.min(i,slides.length-1));
  slides[slideIdx].scrollIntoView({behavior:"smooth"});
  $("pCount").textContent=(slideIdx+1)+" / "+slides.length;
}
$("presentBtn").addEventListener("click",function(){
  slides=Array.prototype.slice.call(document.querySelectorAll("[data-slide]"));
  document.body.classList.add("presenting");
  if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(function(){});
  var y=window.scrollY,best=0;
  slides.forEach(function(s,i){if(Math.abs(s.offsetTop-y)<Math.abs(slides[best].offsetTop-y))best=i;});
  goSlide(best);
});
function exitPresent(){
  document.body.classList.remove("presenting");
  if(document.fullscreenElement)document.exitFullscreen().catch(function(){});
}
$("pExit").addEventListener("click",exitPresent);
$("pNext").addEventListener("click",function(){goSlide(slideIdx+1);});
$("pPrev").addEventListener("click",function(){goSlide(slideIdx-1);});
document.addEventListener("keydown",function(e){
  if(!document.body.classList.contains("presenting"))return;
  if(e.key==="ArrowDown"||e.key==="ArrowRight"||e.key===" "){e.preventDefault();goSlide(slideIdx+1);}
  if(e.key==="ArrowUp"||e.key==="ArrowLeft"){e.preventDefault();goSlide(slideIdx-1);}
  if(e.key==="Escape")exitPresent();
});


/* Opened from a folder (the offline copy): if the assets are not
   beside the file — opened from inside the ZIP, or moved on its
   own — say so plainly instead of leaving dead videos. */
if(location.protocol==="file:"||location.protocol==="content:"){
  var heroBg=document.querySelector(".hero .bg");
  function assetsMissing(){if(heroBg&&!(heroBg.naturalWidth||heroBg.videoWidth)){$("offlineWarn").hidden=false;setTimeout(assetsMissing,3000);}else $("offlineWarn").hidden=true;}
  if(heroBg){heroBg.addEventListener("error",assetsMissing);
    if(heroBg.complete)assetsMissing();else setTimeout(assetsMissing,4000);}
}

/* boot */
setLang("ar");
observeReveals(document);
collectPx();measureScroll();onScroll();
window.addEventListener("load",function(){measureScroll();onScroll();});
if("IntersectionObserver" in window){
  var stripEl=document.querySelector(".strip");
  if(stripEl)new IntersectionObserver(function(es){es.forEach(function(e){stripEl.classList.toggle("paused",!e.isIntersecting);});})
    .observe(stripEl);
  new IntersectionObserver(function(es){es.forEach(function(e){
    filmNear=e.isIntersecting;
    if(filmNear&&!doorOpen&&!filmStarted&&!anyInlinePlaying())metaVideo($("filmPlayer"),FILMS[0].src);
  });},{rootMargin:"600px 0px"}).observe($("filmStage"));
  /* approaching the golden route: quietly fetch each city film's header
     and first frames into cache, one at a time and only while nothing is
     playing, so tapping a door starts its film immediately */
  var routeWarmed=false;
  new IntersectionObserver(function(es){es.forEach(function(e){
    if(!e.isIntersecting||routeWarmed)return;routeWarmed=true;
    var queue=JOURNEY.map(function(j){return FILMS[CITIES[j.city].film].src;});
    (function next(){
      if(!queue.length)return;
      if(doorOpen||anyInlinePlaying()){setTimeout(next,1200);return;}
      var src=queue.shift(),t=document.createElement("video");
      t.preload="metadata";t.muted=true;t.src=src;
      var finished=false,done=function(){if(finished)return;finished=true;t.removeAttribute("src");t.load();setTimeout(next,350);};
      t.addEventListener("loadedmetadata",done);t.addEventListener("error",done);
      setTimeout(function(){if(t.readyState===0)done();},6000);
    })();
  });},{rootMargin:"400px 0px"}).observe($("journeyRoute"));
  new IntersectionObserver(function(es){es.forEach(function(e){
    craftNear=e.isIntersecting;
    if(craftNear&&!anyInlinePlaying())metaVideo($("craftPlayer"),CRAFTS[currentCraft].video);
  });},{rootMargin:"600px 0px"}).observe($("craftStage"));
  new IntersectionObserver(function(es){es.forEach(function(e){
    foodNear=e.isIntersecting;if(foodNear)foodTargets();
  });},{rootMargin:"60% 0px"}).observe($("food"));
}
/* decode every city photo while idle so switching cities is instant */
(function(){
  var urls=[],seen={};
  CITIES.forEach(function(c){if(!seen[c.img]){seen[c.img]=1;urls.push(c.img);}});
  FILM_PHOTO.forEach(function(u){if(!seen[u]){seen[u]=1;urls.push(u);}});
  FILM_MINI.forEach(function(u){if(!seen[u]){seen[u]=1;urls.push(u);}});
  function load(i){
    if(i>=urls.length)return;
    var im=new Image();im.decoding="async";im.src=urls[i];
    var done=function(){setTimeout(function(){load(i+1);},60);};
    if(im.decode)im.decode().then(done,done);else{im.onload=done;im.onerror=done;}
  }
  if(window.requestIdleCallback)requestIdleCallback(function(){load(0);},{timeout:2500});
  else setTimeout(function(){load(0);},1200);
})();
requestAnimationFrame(function(){setTimeout(function(){document.body.classList.add("loaded");},120);});
