/* core.js — Constantes, canvas y utilidades base. Define los globales de arranque que usa todo lo demás.
   Scripts clásicos con globales compartidas: cargar en el orden de index.html. */
const $=id=>document.getElementById(id),cv=$('c'),T=32;
/* ÚLTIMA VERSIÓN (regla de Stiven 2026-12-08, corregida 16:02): en CADA
   nueva actualización se reemplaza SOLO esta fecha/hora (hora Colombia,
   con minutos) por la de esa update; se muestra abajo a la derecha del
   menú principal (#menuUpdate). NO va el texto/resumen de la update. */
const LAST_UPDATE_TEXT='2026-12-08 21:46';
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
/* Zoom de cámara (orden de Stiven 2026-12-08): botones + y − encima del
   minimapa, 4 pasos para acercar y 4 para alejar desde el zoom normal.
   Se implementa cambiando el tamaño de vista VW/VH: como el cursor se
   convierte con VW/VH y todo el mundo se dibuja en coordenadas de vista,
   colocar objetos, apuntar y las colisiones quedan exactos en cada nivel
   y la interfaz (DOM) no se escala. */
const CAM_ZOOMS=[0.55,0.66,0.78,0.89,1,1.16,1.35,1.58,1.85];
let camZoomLvl=0;
try{const _cz=parseInt(localStorage.getItem('ultima_oleada_cam_zoom'),10);if(_cz>=-4&&_cz<=4)camZoomLvl=_cz}catch(e){}
function camZoomFactor(){return CAM_ZOOMS[camZoomLvl+4]}
function setCamZoom(lvl){camZoomLvl=Math.max(-4,Math.min(4,lvl));try{localStorage.setItem('ultima_oleada_cam_zoom',String(camZoomLvl))}catch(e){}fitView();try{const zi=$('camZoomIn'),zo=$('camZoomOut');if(zi)zi.classList.toggle('cz-max',camZoomLvl>=4);if(zo)zo.classList.toggle('cz-max',camZoomLvl<=-4)}catch(e){}}
function fitView(){const w=$('wrap');if(!w||!w.clientWidth||!w.clientHeight)return;const a=w.clientWidth/w.clientHeight;const baseVW=Math.max(480,Math.min(960,Math.round(360*a)));const z=camZoomFactor();VW=Math.round(baseVW/z);VH=Math.round(360/z);cv.width=VW;cv.height=VH;_offCv.width=VW;_offCv.height=VH;try{lightC.width=VW>>1;lightC.height=VH>>1;lightC.getContext('2d').setTransform(.5,0,0,.5,0,0)}catch(e){}try{if(typeof buildVignette==='function')buildVignette()}catch(e){}VX.imageSmoothingEnabled=false;applyToneFilter()}
function presentGame(){
 if(!cv||!_offCv)return;
 VX.drawImage(_offCv,0,0);
}
X.imageSmoothingEnabled=false;
let rs=7;const rnd=()=>(rs=(rs*16807)%2147483647)/2147483647,rr=(a,b)=>a+Math.random()*(b-a);
const hs=(x,y,s)=>{let h=(x*374761393+y*668265263+s*982451653)>>>0;h=((h^(h>>>13))*1274126177)>>>0;return(h&1023)/1023};