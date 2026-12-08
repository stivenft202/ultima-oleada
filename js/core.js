/* core.js — Constantes, canvas y utilidades base. Define los globales de arranque que usa todo lo demás.
   Scripts clásicos con globales compartidas: cargar en el orden de index.html. */
const $=id=>document.getElementById(id),cv=$('c'),T=32;
/* ÚLTIMA VERSIÓN (regla de Stiven 2026-12-08, corregida 16:02): en CADA
   nueva actualización se reemplaza SOLO esta fecha/hora (hora Colombia,
   con minutos) por la de esa update; se muestra abajo a la derecha del
   menú principal (#menuUpdate). NO va el texto/resumen de la update. */
const LAST_UPDATE_TEXT='2026-12-08 17:12';
try{const _mu=$('menuUpdate');if(_mu)_mu.innerHTML='<b>ÚLTIMA ACTUALIZACIÓN:</b> '+LAST_UPDATE_TEXT}catch(e){}
/* Rendimiento (2026-12-07): el juego se dibuja en un canvas offscreen (X) y
   se vuelca al canvas visible con presentGame(). El filtro de saturación
   se fija UNA SOLA VEZ en VX con applyToneFilter() (al cambiar toneSat y
   tras redimensionar); cambiarlo en cada cuadro forzaba un camino lento
   incluso con aceleración por hardware. El resultado visible es idéntico. */
const _offCv=document.createElement('canvas');
const X=_offCv.getContext('2d'),VX=cv.getContext('2d');
let MW=84,MH=64,VW=640,VH=360;
/* Filtro de saturación: se aplica UNA SOLA VEZ, nunca por fotograma.
   Cambiar VX.filter en cada cuadro (poner y limpiar) obligaba al
   navegador a revalidar la tubería y forzaba un camino lento incluso
   con aceleración por hardware. Se fija en applyToneFilter() cuando
   cambia toneSat (setToneSat) y tras redimensionar el canvas (fitView
   reinicia el estado del contexto). presentGame() solo vuelca. */
const TONE_FILTER='saturate(1.5) contrast(1.07) brightness(1.04)';
function applyToneFilter(){try{if(typeof VX==='undefined'||!VX)return;const sat=(typeof toneSat!=='undefined')?toneSat:true;VX.filter=sat?TONE_FILTER:'none'}catch(e){}}
function fitView(){const w=$('wrap');if(!w||!w.clientWidth||!w.clientHeight)return;const a=w.clientWidth/w.clientHeight;VW=Math.max(480,Math.min(960,Math.round(360*a)));VH=360;cv.width=VW;cv.height=VH;_offCv.width=VW;_offCv.height=VH;try{lightC.width=VW>>1;lightC.height=VH>>1;lightC.getContext('2d').setTransform(.5,0,0,.5,0,0)}catch(e){}try{if(typeof buildVignette==='function')buildVignette()}catch(e){}VX.imageSmoothingEnabled=false;applyToneFilter()}
function presentGame(){
 if(!cv||!_offCv)return;
 VX.drawImage(_offCv,0,0);
}
X.imageSmoothingEnabled=false;
let rs=7;const rnd=()=>(rs=(rs*16807)%2147483647)/2147483647,rr=(a,b)=>a+Math.random()*(b-a);
const hs=(x,y,s)=>{let h=(x*374761393+y*668265263+s*982451653)>>>0;h=((h^(h>>>13))*1274126177)>>>0;return(h&1023)/1023};