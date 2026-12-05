/* core.js — Constantes, canvas y utilidades base. Define los globales de arranque que usa todo lo demás.
   Scripts clásicos con globales compartidas: cargar en el orden de index.html. */
const $=id=>document.getElementById(id),cv=$('c'),X=cv.getContext('2d'),T=32;let MW=84,MH=64,VW=640,VH=360;
/* Piloto de cámara: el zoom cambia el tamaño lógico de la vista.
   Así el mouse, la mira y construir siguen usando las mismas
   coordenadas del mundo; solo se ve más o menos terreno. */
const CAM_ZOOMS=[0.85,1,1.2,1.4];let camZoomIdx=1,camZoom=1,godZoomOn=false,pilot25d=false;
/* Piloto 2.5D corregido: proyección oblicua real del suelo.
   camX/camY siguen siendo la esquina superior izquierda del mundo;
   en 2.5D el alto visible del mundo es VH/P25_Y porque el suelo se
   comprime en pantalla. Los cuerpos se dibujan erguidos desde su base
   proyectada y los muros/objetos altos reciben caras de altura. */
const P25_Y=0.72,P25_H=22,P25_SX=6;let aimScreen=0;
function projYScale(){return pilot25d?P25_Y:1}
function viewH(){return VH/projYScale()}
function w2sX(wx,cx){return wx-(cx===undefined?camX:cx)}
function w2sY(wy,cy){return (wy-(cy===undefined?camY:cy))*projYScale()}
function s2wX(sx){return sx+camX}
function s2wY(sy){return camY+sy/projYScale()}
function mouseWorld(){return[s2wX(mx),s2wY(my)]}
function tileScreenX(tx,cx){return tx*T-(cx===undefined?camX:cx)}
function tileScreenY(ty,cy){return (ty*T-(cy===undefined?camY:cy))*projYScale()}
function tileScreenH(){return T*projYScale()}
function fitView(){const w=$('wrap');if(!w||!w.clientWidth||!w.clientHeight)return;const a=w.clientWidth/w.clientHeight;const baseW=Math.max(480,Math.min(960,Math.round(360*a)));VW=Math.max(320,Math.round(baseW/camZoom));VH=Math.max(200,Math.round(360/camZoom));cv.width=VW;cv.height=VH;try{lightC.width=VW;lightC.height=VH}catch(e){}}
function setCamZoomIdx(i){camZoomIdx=Math.max(0,Math.min(CAM_ZOOMS.length-1,i));camZoom=CAM_ZOOMS[camZoomIdx];fitView();try{if(typeof syncGodBar==='function')syncGodBar()}catch(e){}}
function toggleGodZoom(){godZoomOn=!godZoomOn;if(!godZoomOn)setCamZoomIdx(1);else fitView();try{if(typeof syncGodBar==='function')syncGodBar();if(typeof toast==='function')toast(godZoomOn?'ZOOM DIOS: + / -':'ZOOM DIOS APAGADO')}catch(e){}}
function togglePilot25d(){pilot25d=!pilot25d;try{if(typeof syncGodBar==='function')syncGodBar();if(typeof toast==='function')toast(pilot25d?'PILOTO 2.5D ACTIVADO':'PILOTO 2.5D APAGADO')}catch(e){}}
X.imageSmoothingEnabled=false;
let rs=7;const rnd=()=>(rs=(rs*16807)%2147483647)/2147483647,rr=(a,b)=>a+Math.random()*(b-a);
const hs=(x,y,s)=>{let h=(x*374761393+y*668265263+s*982451653)>>>0;h=((h^(h>>>13))*1274126177)>>>0;return(h&1023)/1023};