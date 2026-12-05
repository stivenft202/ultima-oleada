/* core.js — Constantes, canvas y utilidades base. Define los globales de arranque que usa todo lo demás.
   Scripts clásicos con globales compartidas: cargar en el orden de index.html. */
const $=id=>document.getElementById(id),cv=$('c'),X=cv.getContext('2d'),T=32;let MW=84,MH=64,VW=640,VH=360;
/* Piloto de cámara: el zoom cambia el tamaño lógico de la vista.
   Así el mouse, la mira y construir siguen usando las mismas
   coordenadas del mundo; solo se ve más o menos terreno. */
const CAM_ZOOMS=[0.85,1,1.2,1.4];let camZoomIdx=1,camZoom=1,godZoomOn=false,pilot25d=false;
/* Piloto 3D estilo Minecraft: cámara en tercera persona detrás del
   jugador. Solo cambia render/cámara/entrada; el mundo sigue en
   píxeles 2D (x este, y sur) y la altura visual z va en píxeles. */
let pilot3d=false,cam3dYaw=0,cam3dPitch=.32,cam3dDist=172,cam3dFocal=430,lastMouse3d=null;
let cam3d={x:0,y:0,z:0,fx:1,fy:0,fz:0,rx:0,ry:1,rz:0,ux:0,uy:0,uz:1,focusX:0,focusY:0,focusZ:42};
function clamp3dPitch(v){return Math.max(-.18,Math.min(.72,v))}
function update3dCamera(){
 if(typeof P==='undefined'||!P)return cam3d;
 cam3dPitch=clamp3dPitch(cam3dPitch);
 const cy=Math.cos(cam3dYaw),sy=Math.sin(cam3dYaw),cp=Math.cos(cam3dPitch),sp=Math.sin(cam3dPitch);
 const F={x:cy*cp,y:sy*cp,z:-sp},R={x:-sy,y:cy,z:0};
 let U={x:F.y*R.z-F.z*R.y,y:F.z*R.x-F.x*R.z,z:F.x*R.y-F.y*R.x};
 const ul=Math.hypot(U.x,U.y,U.z)||1;U={x:U.x/ul,y:U.y/ul,z:U.z/ul};
 const focus={x:P.x,y:P.y,z:42};
 let dist=cam3dDist,cam=null;
 for(let d=dist;d>=54;d-=12){
  cam={x:focus.x-F.x*d+R.x*18,y:focus.y-F.y*d+R.y*18,z:focus.z-F.z*d};
  let blocked=false;
  try{blocked=typeof sol==='function'&&sol(cam.x,cam.y)&&cam.z<82}catch(e){}
  if(!blocked){dist=d;break}
 }
 if(!cam)cam={x:focus.x-F.x*54+R.x*18,y:focus.y-F.y*54+R.y*18,z:focus.z-F.z*54};
 cam3d={x:cam.x,y:cam.y,z:cam.z,fx:F.x,fy:F.y,fz:F.z,rx:R.x,ry:R.y,rz:R.z,ux:U.x,uy:U.y,uz:U.z,focusX:focus.x,focusY:focus.y,focusZ:focus.z,dist:dist};
 try{camX=Math.max(0,Math.min(MW*T-VW,P.x-VW/2));camY=Math.max(0,Math.min(MH*T-viewH(),P.y-12-viewH()/2))}catch(e){}
 return cam3d;
}
function project3d(x,y,z){
 const vx=x-cam3d.x,vy=y-cam3d.y,vz=z-cam3d.z;
 const cz=vx*cam3d.fx+vy*cam3d.fy+vz*cam3d.fz;
 if(cz<8)return null;
 const cx=vx*cam3d.rx+vy*cam3d.ry+vz*cam3d.rz;
 const cy2=vx*cam3d.ux+vy*cam3d.uy+vz*cam3d.uz;
 return[VW/2+cx/cz*cam3dFocal,VH/2-cy2/cz*cam3dFocal,cz];
}
function screenPos3d(x,y,z){update3dCamera();const p=project3d(x,y,z||0);return p?[p[0],p[1]]:null}
function ray3d(sx,sy){
 const nx=(sx-VW/2)/cam3dFocal,ny=(VH/2-sy)/cam3dFocal;
 let dx=cam3d.fx+cam3d.rx*nx+cam3d.ux*ny,dy=cam3d.fy+cam3d.ry*nx+cam3d.uy*ny,dz=cam3d.fz+cam3d.rz*nx+cam3d.uz*ny;
 const l=Math.hypot(dx,dy,dz)||1;return{x:dx/l,y:dy/l,z:dz/l};
}
function mouseWorld3d(){
 update3dCamera();
 const d=ray3d(mx,my);
 if(d.z<-0.02){
  let t=-cam3d.z/d.z;t=Math.max(0,Math.min(980,t));
  return[cam3d.x+d.x*t,cam3d.y+d.y*t];
 }
 return[P.x+Math.cos(cam3dYaw)*160,P.y+Math.sin(cam3dYaw)*160];
}
function setCam3dYawPitch(yaw,pitch){cam3dYaw=yaw;cam3dPitch=clamp3dPitch(pitch);update3dCamera()}
function togglePilot3d(){
 pilot3d=!pilot3d;
 if(pilot3d){pilot25d=false;try{cam3dYaw=(typeof aim==='number'?aim:cam3dYaw)}catch(e){}mx=VW/2;my=VH/2;lastMouse3d=null;update3dCamera()}
 else{try{if(document.pointerLockElement&&document.exitPointerLock)document.exitPointerLock()}catch(e){}}
 try{if(typeof syncGodBar==='function')syncGodBar();if(typeof toast==='function')toast(pilot3d?'PILOTO 3D ACTIVADO':'PILOTO 3D APAGADO')}catch(e){}
}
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
function mouseWorld(){return pilot3d?mouseWorld3d():[s2wX(mx),s2wY(my)]}
function tileScreenX(tx,cx){return tx*T-(cx===undefined?camX:cx)}
function tileScreenY(ty,cy){return (ty*T-(cy===undefined?camY:cy))*projYScale()}
function tileScreenH(){return T*projYScale()}
function fitView(){const w=$('wrap');if(!w||!w.clientWidth||!w.clientHeight)return;const a=w.clientWidth/w.clientHeight;const baseW=Math.max(480,Math.min(960,Math.round(360*a)));VW=Math.max(320,Math.round(baseW/camZoom));VH=Math.max(200,Math.round(360/camZoom));cv.width=VW;cv.height=VH;try{lightC.width=VW;lightC.height=VH}catch(e){}}
function setCamZoomIdx(i){camZoomIdx=Math.max(0,Math.min(CAM_ZOOMS.length-1,i));camZoom=CAM_ZOOMS[camZoomIdx];fitView();try{if(typeof syncGodBar==='function')syncGodBar()}catch(e){}}
function toggleGodZoom(){godZoomOn=!godZoomOn;if(!godZoomOn)setCamZoomIdx(1);else fitView();try{if(typeof syncGodBar==='function')syncGodBar();if(typeof toast==='function')toast(godZoomOn?'ZOOM DIOS: + / -':'ZOOM DIOS APAGADO')}catch(e){}}
function togglePilot25d(){pilot25d=!pilot25d;if(pilot25d){pilot3d=false;try{if(document.pointerLockElement&&document.exitPointerLock)document.exitPointerLock()}catch(e){}}try{if(typeof syncGodBar==='function')syncGodBar();if(typeof toast==='function')toast(pilot25d?'PILOTO 2.5D ACTIVADO':'PILOTO 2.5D APAGADO')}catch(e){}}
X.imageSmoothingEnabled=false;
let rs=7;const rnd=()=>(rs=(rs*16807)%2147483647)/2147483647,rr=(a,b)=>a+Math.random()*(b-a);
const hs=(x,y,s)=>{let h=(x*374761393+y*668265263+s*982451653)>>>0;h=((h^(h>>>13))*1274126177)>>>0;return(h&1023)/1023};