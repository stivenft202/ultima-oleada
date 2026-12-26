/* core.js — Constantes, canvas y utilidades base. Define los globales de arranque que usa todo lo demás.
   Scripts clásicos con globales compartidas: cargar en el orden de index.html. */
const $=id=>document.getElementById(id),cv=$('c'),T=32;
/* ÚLTIMA VERSIÓN: en CADA
   nueva actualización se reemplaza SOLO esta fecha/hora (hora Colombia,
   con minutos) por la de esa update; se muestra abajo a la derecha del
   menú principal (#menuUpdate). NO va el texto/resumen de la update. */
const LAST_UPDATE_TEXT='2026-12-26 08:51:32';
/* Tooltip de ítem sin tapar cursor ni icono: se
   coloca a la DERECHA del icono (o a la izquierda si no cabe en la
   ventana), nunca encima; el texto va justificado por CSS y el cartel
   es más angosto para que las palabras bajen de renglón. */
function placeItemTip(tip,anchor,host){if(!tip||!anchor)return;tip.style.transform='none';tip.hidden=false;
 /* Convierto contra el contenedor donde vive el cartel, no contra
    la ventana que me pasan: mi cartel del inventario vive en el
    contenedor general y restarle la ventana lo corria a la
    izquierda, tapando ranuras. */
 const hr=tip.offsetParent?tip.offsetParent.getBoundingClientRect():(host?host.getBoundingClientRect():{left:0,top:0});
 const r=anchor.getBoundingClientRect(),w=tip.offsetWidth,h=tip.offsetHeight;
 let x=r.right+10;if(x+w>window.innerWidth-6)x=r.left-w-10;
 x=Math.max(6,Math.min(x,window.innerWidth-w-6));
 let y=Math.max(6,Math.min(r.top,window.innerHeight-h-6));
 tip.style.left=(x-hr.left)+'px';tip.style.top=(y-hr.top)+'px'}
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
/* Zoom de cámara: botones + y − encima del
   minimapa, 4 pasos para acercar y 4 para alejar desde el zoom normal.
   Se implementa cambiando el tamaño de vista VW/VH: como el cursor se
   convierte con VW/VH y todo el mundo se dibuja en coordenadas de vista,
   colocar objetos, apuntar y las colisiones quedan exactos en cada nivel
   y la interfaz (DOM) no se escala. */
const CAM_ZOOMS=[0.55,0.66,0.78,0.89,1,1.16,1.35,1.58,1.85];
let camZoomLvl=0;
try{const _cz=parseInt(localStorage.getItem('ultima_oleada_cam_zoom'),10);if(_cz>=-4&&_cz<=4)camZoomLvl=_cz}catch(e){}
/* Zoom suave y centrado (2026-12-10): antes setCamZoom cambiaba VW/VH de
   golpe sin tocar camX/camY, así que el jugador saltaba lateralmente en
   pantalla (su posición normalizada (P.x-camX)/VW cambiaba al instante)
   y luego la cámara suave del renderer lo arrastraba de vuelta al centro.
   Ahora el factor se interpola en ~280 ms (camZoomTick desde el loop) y
   fitView conserva el CENTRO de la vista al cambiar VW/VH, con lo que el
   jugador (centrado) no se desplaza: solo crece/encoge el mundo. */
let camZoomCur=CAM_ZOOMS[camZoomLvl+4],_camZoomAnim=null;
/* Interiores pequenos: entro con el mismo zoom que traia en el
   exterior, sin alejar la camara por mi cuenta. El margen negro
   lo da el recorrido de la camara alrededor del mapa, para que
   el minimapa, las barritas y la barra de abajo no tapen lo
   esencial. Regla para todo interior chico que haga. */
function interiorPequeno(){return typeof inCabana!=='undefined'&&(inCabana||inSotano)&&MW<=22&&MH<=16}
function camZoomFactor(){return camZoomCur}
function camZoomTarget(){return CAM_ZOOMS[camZoomLvl+4]}
function syncCamZoomUI(){try{const zi=$('camZoomIn'),zo=$('camZoomOut');if(zi)zi.classList.toggle('cz-max',camZoomLvl>=4);if(zo)zo.classList.toggle('cz-max',camZoomLvl<=-4);const zl=$('camZoomOptLabel');if(zl)zl.textContent=Math.round(camZoomTarget()*100)+'%'}catch(e){}}
function setCamZoom(lvl){camZoomLvl=Math.max(-4,Math.min(4,lvl));try{localStorage.setItem('ultima_oleada_cam_zoom',String(camZoomLvl))}catch(e){}
 const to=camZoomTarget();
 if(Math.abs(to-camZoomCur)<.001){camZoomCur=to;_camZoomAnim=null;fitView()}
 else _camZoomAnim={from:camZoomCur,to:to,t0:performance.now(),dur:280};
 syncCamZoomUI()}
/* Mis teclas + y - hacen zoom de camara igual que mis botones del
   minimapa: valen las del teclado principal y las del numerico. Miro
   codigo y tecla para que funcione con distribucion espanola o inglesa;
   no actuan escribiendo en un campo, reasignando teclas ni en el menu. */
try{document.addEventListener('keydown',e=>{
 if(e.target&&(e.target.tagName==='INPUT'||e.target.tagName==='TEXTAREA'))return;
 if(typeof capturing!=='undefined'&&capturing)return;
 if(typeof st==='undefined'||(st!=='play'&&st!=='inventory'))return;
 if(typeof bigMapOpen!=='undefined'&&bigMapOpen)return;
 const mas=e.code==='Equal'||e.code==='NumpadAdd'||e.key==='+';
 const menos=e.code==='Minus'||e.code==='NumpadSubtract'||e.key==='-';
 if(!mas&&!menos)return;
 e.preventDefault();setCamZoom(camZoomLvl+(mas?1:-1));
})}catch(e){}
function camZoomTick(now){if(!_camZoomAnim)return;const a=_camZoomAnim;let k=(now-a.t0)/a.dur;
 if(k>=1){camZoomCur=a.to;_camZoomAnim=null;fitView();return}
 k=Math.max(0,k);const e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;
 camZoomCur=a.from+(a.to-a.from)*e;fitView()}
function fitView(){const w=$('wrap');if(!w||!w.clientWidth||!w.clientHeight)return;const a=w.clientWidth/w.clientHeight;const baseVW=Math.max(480,Math.min(960,Math.round(360*a)));const z=camZoomFactor();const nVW=Math.round(baseVW/z),nVH=Math.round(360/z);
 /* Conservar el centro de la vista: sin esto, al cambiar VW/VH el
    contenido salta lateralmente y la cámara suave lo persigue. */
 try{if(typeof camX!=='undefined'&&(nVW!==VW||nVH!==VH)){camX+=(VW-nVW)/2;camY+=(VH-nVH)/2}}catch(e){}
 VW=nVW;VH=nVH;
 if(cv.width!==VW||cv.height!==VH||_offCv.width!==VW||_offCv.height!==VH){cv.width=VW;cv.height=VH;_offCv.width=VW;_offCv.height=VH;try{lightC.width=VW>>1;lightC.height=VH>>1;lightC.getContext('2d').setTransform(.5,0,0,.5,0,0)}catch(e){}try{if(typeof buildVignette==='function')buildVignette()}catch(e){}VX.imageSmoothingEnabled=false;applyToneFilter()}}
function presentGame(){
 if(!cv||!_offCv)return;
 VX.drawImage(_offCv,0,0);
}
X.imageSmoothingEnabled=false;
let rs=7;const rnd=()=>(rs=(rs*16807)%2147483647)/2147483647,rr=(a,b)=>a+Math.random()*(b-a);
const hs=(x,y,s)=>{let h=(x*374761393+y*668265263+s*982451653)>>>0;h=((h^(h>>>13))*1274126177)>>>0;return(h&1023)/1023};