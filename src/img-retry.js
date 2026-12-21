/* Bilder, die beim ersten Versuch nicht laden (z. B. kurz kein Netz), werden
   automatisch erneut angefragt, statt für die ganze Sitzung auf die
   einfache Ersatzgrafik zurückzufallen. */
(function(root){
'use strict';
function retry(img){
 if(!img||img.__retry)return img;
 const base=img.getAttribute?.('src')||img.src;let n=0;img.__retry=true;
 const again=()=>{if(n>=8)return;n++;setTimeout(()=>{img.src=base+(base.includes('?')?'&':'?')+'r='+n;},Math.min(30000,2500*n));};
 if(img.addEventListener)img.addEventListener('error',again);
 if(img.complete&&img.naturalWidth===0&&base)again();
 return img;
}
// Beim Zurückkehren ins Spiel (Netz wieder da) laufen abgebrochene Versuche neu an.
root.MWRetryImg=retry;
})(typeof globalThis!=='undefined'?globalThis:window);
