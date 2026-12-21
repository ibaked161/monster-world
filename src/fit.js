/* Vollbild auf dem iPhone-Homescreen (wie bei Astro Miner):
   Mit durchsichtiger Statusleiste meldet iOS eine zu kleine Fensterhöhe, unten bleibt dann ein Streifen frei.
   Im Homescreen-Modus im Hochformat nehmen wir deshalb die volle Bildschirmhöhe. */
(function(){
 var last='';
 function fit(){try{
  var d=document.documentElement,m=document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]'),
   tr=m&&m.content==='black-translucent',st=navigator.standalone||matchMedia('(display-mode: standalone)').matches,
   port=screen.height>screen.width,gap=screen.height-innerHeight,on=tr&&st&&port;
  if(on){d.style.setProperty('--fullH',screen.height+'px');if(gap>20&&gap<screen.height/4)d.style.setProperty('--sat',gap+'px');d.classList.add('tall');}
  else{d.style.removeProperty('--fullH');d.style.removeProperty('--sat');d.classList.remove('tall');}
  var k=d.className+'|'+innerHeight;if(k!==last){last=k;scrollTo(0,0);if(window.__fitDone)dispatchEvent(new Event('resize'));}
 }catch(e){}}
 fit();addEventListener('resize',fit);addEventListener('orientationchange',fit);addEventListener('pageshow',fit);
 document.addEventListener('visibilitychange',function(){if(!document.hidden){fit();setTimeout(fit,300);}});setInterval(fit,3000);
 addEventListener('load',function(){window.__fitDone=1;fit();});
 [100,400,1000,2500].forEach(function(t){setTimeout(fit,t);});
})();
