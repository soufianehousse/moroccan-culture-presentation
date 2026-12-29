// الحركات والتأثيرات - Motion and effects

/* Hosting version: hero-bg.mp4 is a 90s clip already starting at the original 15s mark, so play from 0 and loop cleanly. */
(function(){var v=document.querySelector('.hero video.bg');if(!v)return;v.setAttribute('loop','');
function go(){v.play&&v.play().catch(function(){});}
v.addEventListener('loadedmetadata',go);v.addEventListener('canplay',go);
v.addEventListener('ended',function(){v.currentTime=0;v.play().catch(function(){});});})();


(function(){var s=document.querySelector("section.finale");if(!s)return;
var a=document.createElement("a");a.id="finaleFilmHot";a.className="finale-hot";a.href="#grandFinale";s.appendChild(a);
var b=document.createElement("a");b.id="finaleTopHot";b.className="finale-hot";b.href="#top";b.onclick=function(e){e.preventDefault();window.scrollTo({top:0,behavior:"smooth"});};s.appendChild(b);})();
