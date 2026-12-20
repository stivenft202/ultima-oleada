/* autotile_pruebas.js — SOLO copia de pruebas «the last wave pruebas».
   Integra Autotiler (47 piezas por bioma, atlas en assets/pruebas/) +
   FastNoiseLite (manchas de suelo con domain warp) en el juego jugable
   de pruebas. NO es el juego final: la fuente principal no se toca.
   Método: capa de suelo horneada dentro de paintChunk (cero coste por
   frame). Cada tile natural se pinta con la pieza blob-47 que le toca
   según sus 8 vecinos de la misma familia de bioma; bajo la pieza va
   el color medio del bioma vecino dominante, así el borde redondeado
   de la pieza se lee contra el bioma de al lado. La playa va recortada
   a la banda suave de arena y la tierra al interior de esa banda, para
   no tapar la costa curva con cuadrados. El mar sigue siendo la forma
   suave; el atlas de agua va bajo lago/rio/pozas (forma suave encima).
   Si los atlas aun no cargaron, el suelo original se pinta como siempre
   y al cargar se invalida la cache de chunks. */
'use strict';
const AUTOTILE_CELLS = {"pradera":{"255":[1,0],"127":[2,0],"253":[3,0],"125":[4,0],"247":[5,0],"119":[6,0],"245":[7,0],"117":[0,1],"223":[1,1],"95":[2,1],"221":[3,1],"93":[4,1],"215":[5,1],"87":[6,1],"213":[7,1],"85":[0,2],"31":[1,2],"29":[2,2],"23":[3,2],"21":[4,2],"124":[5,2],"116":[6,2],"92":[7,2],"84":[0,3],"241":[1,3],"209":[2,3],"113":[3,3],"81":[4,3],"199":[5,3],"71":[6,3],"197":[7,3],"69":[0,4],"17":[1,4],"68":[2,4],"28":[3,4],"20":[4,4],"112":[5,4],"80":[6,4],"193":[7,4],"65":[0,5],"7":[1,5],"5":[2,5],"16":[3,5],"4":[4,5],"1":[5,5],"64":[6,5],"0":[7,5]},"jungla":{"255":[1,0],"127":[2,0],"253":[3,0],"125":[4,0],"247":[5,0],"119":[6,0],"245":[7,0],"117":[0,1],"223":[1,1],"95":[2,1],"221":[3,1],"93":[4,1],"215":[5,1],"87":[6,1],"213":[7,1],"85":[0,2],"31":[1,2],"29":[2,2],"23":[3,2],"21":[4,2],"124":[5,2],"116":[6,2],"92":[7,2],"84":[0,3],"241":[1,3],"209":[2,3],"113":[3,3],"81":[4,3],"199":[5,3],"71":[6,3],"197":[7,3],"69":[0,4],"17":[1,4],"68":[2,4],"28":[3,4],"20":[4,4],"112":[5,4],"80":[6,4],"193":[7,4],"65":[0,5],"7":[1,5],"5":[2,5],"16":[3,5],"4":[4,5],"1":[5,5],"64":[6,5],"0":[7,5]},"bosque":{"255":[1,0],"127":[2,0],"253":[3,0],"125":[4,0],"247":[5,0],"119":[6,0],"245":[7,0],"117":[0,1],"223":[1,1],"95":[2,1],"221":[3,1],"93":[4,1],"215":[5,1],"87":[6,1],"213":[7,1],"85":[0,2],"31":[1,2],"29":[2,2],"23":[3,2],"21":[4,2],"124":[5,2],"116":[6,2],"92":[7,2],"84":[0,3],"241":[1,3],"209":[2,3],"113":[3,3],"81":[4,3],"199":[5,3],"71":[6,3],"197":[7,3],"69":[0,4],"17":[1,4],"68":[2,4],"28":[3,4],"20":[4,4],"112":[5,4],"80":[6,4],"193":[7,4],"65":[0,5],"7":[1,5],"5":[2,5],"16":[3,5],"4":[4,5],"1":[5,5],"64":[6,5],"0":[7,5]},"playa":{"255":[1,0],"127":[2,0],"253":[3,0],"125":[4,0],"247":[5,0],"119":[6,0],"245":[7,0],"117":[0,1],"223":[1,1],"95":[2,1],"221":[3,1],"93":[4,1],"215":[5,1],"87":[6,1],"213":[7,1],"85":[0,2],"31":[1,2],"29":[2,2],"23":[3,2],"21":[4,2],"124":[5,2],"116":[6,2],"92":[7,2],"84":[0,3],"241":[1,3],"209":[2,3],"113":[3,3],"81":[4,3],"199":[5,3],"71":[6,3],"197":[7,3],"69":[0,4],"17":[1,4],"68":[2,4],"28":[3,4],"20":[4,4],"112":[5,4],"80":[6,4],"193":[7,4],"65":[0,5],"7":[1,5],"5":[2,5],"16":[3,5],"4":[4,5],"1":[5,5],"64":[6,5],"0":[7,5]},"pantano":{"255":[1,0],"127":[2,0],"253":[3,0],"125":[4,0],"247":[5,0],"119":[6,0],"245":[7,0],"117":[0,1],"223":[1,1],"95":[2,1],"221":[3,1],"93":[4,1],"215":[5,1],"87":[6,1],"213":[7,1],"85":[0,2],"31":[1,2],"29":[2,2],"23":[3,2],"21":[4,2],"124":[5,2],"116":[6,2],"92":[7,2],"84":[0,3],"241":[1,3],"209":[2,3],"113":[3,3],"81":[4,3],"199":[5,3],"71":[6,3],"197":[7,3],"69":[0,4],"17":[1,4],"68":[2,4],"28":[3,4],"20":[4,4],"112":[5,4],"80":[6,4],"193":[7,4],"65":[0,5],"7":[1,5],"5":[2,5],"16":[3,5],"4":[4,5],"1":[5,5],"64":[6,5],"0":[7,5]},"desierto":{"255":[1,0],"127":[2,0],"253":[3,0],"125":[4,0],"247":[5,0],"119":[6,0],"245":[7,0],"117":[0,1],"223":[1,1],"95":[2,1],"221":[3,1],"93":[4,1],"215":[5,1],"87":[6,1],"213":[7,1],"85":[0,2],"31":[1,2],"29":[2,2],"23":[3,2],"21":[4,2],"124":[5,2],"116":[6,2],"92":[7,2],"84":[0,3],"241":[1,3],"209":[2,3],"113":[3,3],"81":[4,3],"199":[5,3],"71":[6,3],"197":[7,3],"69":[0,4],"17":[1,4],"68":[2,4],"28":[3,4],"20":[4,4],"112":[5,4],"80":[6,4],"193":[7,4],"65":[0,5],"7":[1,5],"5":[2,5],"16":[3,5],"4":[4,5],"1":[5,5],"64":[6,5],"0":[7,5]},"ruinas":{"255":[1,0],"127":[2,0],"253":[3,0],"125":[4,0],"247":[5,0],"119":[6,0],"245":[7,0],"117":[0,1],"223":[1,1],"95":[2,1],"221":[3,1],"93":[4,1],"215":[5,1],"87":[6,1],"213":[7,1],"85":[0,2],"31":[1,2],"29":[2,2],"23":[3,2],"21":[4,2],"124":[5,2],"116":[6,2],"92":[7,2],"84":[0,3],"241":[1,3],"209":[2,3],"113":[3,3],"81":[4,3],"199":[5,3],"71":[6,3],"197":[7,3],"69":[0,4],"17":[1,4],"68":[2,4],"28":[3,4],"20":[4,4],"112":[5,4],"80":[6,4],"193":[7,4],"65":[0,5],"7":[1,5],"5":[2,5],"16":[3,5],"4":[4,5],"1":[5,5],"64":[6,5],"0":[7,5]},"radiactiva":{"255":[1,0],"127":[2,0],"253":[3,0],"125":[4,0],"247":[5,0],"119":[6,0],"245":[7,0],"117":[0,1],"223":[1,1],"95":[2,1],"221":[3,1],"93":[4,1],"215":[5,1],"87":[6,1],"213":[7,1],"85":[0,2],"31":[1,2],"29":[2,2],"23":[3,2],"21":[4,2],"124":[5,2],"116":[6,2],"92":[7,2],"84":[0,3],"241":[1,3],"209":[2,3],"113":[3,3],"81":[4,3],"199":[5,3],"71":[6,3],"197":[7,3],"69":[0,4],"17":[1,4],"68":[2,4],"28":[3,4],"20":[4,4],"112":[5,4],"80":[6,4],"193":[7,4],"65":[0,5],"7":[1,5],"5":[2,5],"16":[3,5],"4":[4,5],"1":[5,5],"64":[6,5],"0":[7,5]},"agua":{"255":[1,0],"127":[2,0],"253":[3,0],"125":[4,0],"247":[5,0],"119":[6,0],"245":[7,0],"117":[0,1],"223":[1,1],"95":[2,1],"221":[3,1],"93":[4,1],"215":[5,1],"87":[6,1],"213":[7,1],"85":[0,2],"31":[1,2],"29":[2,2],"23":[3,2],"21":[4,2],"124":[5,2],"116":[6,2],"92":[7,2],"84":[0,3],"241":[1,3],"209":[2,3],"113":[3,3],"81":[4,3],"199":[5,3],"71":[6,3],"197":[7,3],"69":[0,4],"17":[1,4],"68":[2,4],"28":[3,4],"20":[4,4],"112":[5,4],"80":[6,4],"193":[7,4],"65":[0,5],"7":[1,5],"5":[2,5],"16":[3,5],"4":[4,5],"1":[5,5],"64":[6,5],"0":[7,5]}};
const AUTOTILE_MID = {pradera:'#5d7f3a',jungla:'#3a5f33',bosque:'#426636',playa:'#ecd29c',
 pantano:'#5d4d6b',desierto:'#e8c073',ruinas:'#8f8a7d',radiactiva:'#8f8c5f',agua:'#2773a8'};
const AUTOTILE_MANCHA = { /* [clara, oscura] para manchas FastNoiseLite */
 pradera:['rgba(181,196,126,','rgba(46,68,35,'],jungla:['rgba(138,122,63,','rgba(30,51,32,'],
 bosque:['rgba(111,153,84,','rgba(36,56,31,'],playa:['rgba(255,246,216,','rgba(169,138,88,'],
 pantano:['rgba(184,168,201,','rgba(44,36,56,'],desierto:['rgba(255,237,184,','rgba(156,116,52,'],
 ruinas:['rgba(201,195,178,','rgba(58,56,51,'],radiactiva:['rgba(198,209,126,','rgba(61,58,42,'],
 agua:['rgba(168,224,242,','rgba(23,58,94,']};
const _autotileImgs={};let _autotileReady=false;
(function(){
 let left=Object.keys(AUTOTILE_CELLS).length;
 for(const b of Object.keys(AUTOTILE_CELLS)){
  const im=new Image();
  im.onload=()=>{if(--left===0){_autotileReady=true;
   if(typeof chunkCache!=='undefined')chunkCache.clear();
   console.log('[pruebas] atlas Autotiler cargados: terreno autotile activo');}};
  im.onerror=()=>{console.warn('[pruebas] no cargo atlas',b)};
  im.src='assets/pruebas/atlas_'+b+'.png';
  _autotileImgs[b]=im;
 }
})();
/* FastNoiseLite: manchas con domain warp, semilla del contenido. */
let _fnlWarp=null,_fnlCampo=null,_fnlSeed=null;
function _autotileNoise(){
 const seed=(typeof contentSeed==='number'?contentSeed:7)|0;
 if(_fnlWarp&&_fnlSeed===seed)return;
 _fnlSeed=seed;
 _fnlWarp=new FastNoiseLite(20261216^seed);
 _fnlWarp.SetNoiseType(FastNoiseLite.NoiseType.OpenSimplex2);
 _fnlWarp.SetFrequency(0.004);
 _fnlWarp.SetDomainWarpType(FastNoiseLite.DomainWarpType.OpenSimplex2);
 _fnlWarp.SetDomainWarpAmp(64);
 _fnlCampo=new FastNoiseLite(777^seed);
 _fnlCampo.SetNoiseType(FastNoiseLite.NoiseType.OpenSimplex2);
 _fnlCampo.SetFrequency(0.006);
 _fnlCampo.SetFractalType(FastNoiseLite.FractalType.FBm);
 _fnlCampo.SetFractalOctaves(4);
}
function autotileFamily(tx,ty){
 if(typeof PRUEBAS_MODO!=='undefined'&&PRUEBAS_MODO!=='autotile')return null; /* muestra borde: autotile apagado salvo ?terreno=autotile */
 if(tx<0||ty<0||tx>=MW||ty>=MH||!M[ty])return null;
 if(typeof inCave!=='undefined'&&(inCave||inTestZone||inBunker))return null;
 const t=M[ty][tx];
 if(t===19)return null; /* mar: forma suave */
 if(t===37||t===39||t===40||t===43||t===100)return 'agua';
 if(t===80||t===81||(t>=82&&t<=89))return null; /* negro/montana/cueva */
 const bm=BM?BM[ty*MW+tx]:0;
 if(bm===7||(t>=127&&t<=131))return 'radiactiva';
 if(bm===6)return 'ruinas';
 if(t===1||t===13)return bm===1?'desierto':'ruinas'; /* sendero/mina */
 const soil=groundSoil(tx,ty);
 if(soil==='rad')return 'radiactiva';
 if(soil==='swamp'||bm===5)return 'pantano';
 if(soil==='sand')return bm===1?'desierto':'playa';
 if(soil==='dirt')return 'ruinas';
 if(soil==='grass')return bm===3?'jungla':bm===4?'bosque':'pradera';
 return null; /* ciudad: hormigon/asfalto/plaza conservan su suelo */
}
const _AUTOTILE_DIRS=[[0,-1,1],[1,-1,2],[1,0,4],[1,1,8],[0,1,16],[-1,1,32],[-1,0,64],[-1,-1,128]];
function _autotileMask(tx,ty,fam,grid){
 let m=0;
 for(const d of _AUTOTILE_DIRS)if(grid(tx+d[0],ty+d[1])===fam)m|=d[2];
 if(!(m&1&&m&4))m&=~2; if(!(m&16&&m&4))m&=~8;
 if(!(m&16&&m&64))m&=~32; if(!(m&1&&m&64))m&=~128;
 return m;
}
function _autotileUnderlay(tx,ty,fam,grid){
 /* color del bioma vecino dominante: el borde redondeado se lee contra el */
 const cuenta={};
 for(const d of _AUTOTILE_DIRS){
  const f=grid(tx+d[0],ty+d[1]);
  if(f&&f!==fam)cuenta[f]=(cuenta[f]||0)+1;
 }
 let mejor=fam,n=0;
 for(const f of Object.keys(cuenta))if(cuenta[f]>n){n=cuenta[f];mejor=f}
 return AUTOTILE_MID[mejor];
}
function _autotilePaintTiles(x0,x1,y0,y1,soloPlaya,grid){
 for(let ty=y0;ty<=y1;ty++)for(let tx=x0;tx<=x1;tx++){
  const fam=grid(tx,ty);
  if(!fam||(fam==='playa')!==soloPlaya)continue;
  mc.fillStyle=_autotileUnderlay(tx,ty,fam,grid);
  mc.fillRect(tx*T,ty*T,T,T);
 }
 mc.imageSmoothingEnabled=false;
 for(let ty=y0;ty<=y1;ty++)for(let tx=x0;tx<=x1;tx++){
  const fam=grid(tx,ty);
  if(!fam||(fam==='playa')!==soloPlaya)continue;
  const cell=AUTOTILE_CELLS[fam][_autotileMask(tx,ty,fam,grid)];
  if(cell)mc.drawImage(_autotileImgs[fam],cell[0]*T,cell[1]*T,T,T,tx*T,ty*T,T,T);
 }
 /* Manchas FastNoiseLite horneadas: celdas de 16 px, elipse suave. */
 _autotileNoise();
 for(let ty=y0;ty<=y1;ty++)for(let tx=x0;tx<=x1;tx++){
  const fam=grid(tx,ty);
  if(!fam||(fam==='playa')!==soloPlaya)continue;
  const cols=AUTOTILE_MANCHA[fam];
  for(let cy=0;cy<2;cy++)for(let cx=0;cx<2;cx++){
   const px=tx*T+cx*16+8,py=ty*T+cy*16+8;
   const p={x:px,y:py};_fnlWarp.DomainWarp(p);
   const n=_fnlCampo.GetNoise(p.x,p.y);
   if(n>0.32)mc.fillStyle=cols[0]+Math.min(.30,(n-.32)*.55).toFixed(3)+')';
   else if(n<-0.32)mc.fillStyle=cols[1]+Math.min(.30,(-n-.32)*.55).toFixed(3)+')';
   else continue;
   mc.beginPath();mc.ellipse(px,py,13,9,0,0,6.283);mc.fill();
  }
 }
}
/* Capa autotile de un chunk. Devuelve true si pinto (atlas listos). */
function paintAutotileChunk(cx,cy){
 if(typeof PRUEBAS_MODO!=='undefined'&&PRUEBAS_MODO!=='autotile')return false;
 if(!_autotileReady||typeof inCave!=='undefined'&&(inCave||inTestZone||inBunker))return false;
 const x0=cx*CH,x1=Math.min(MW-1,(cx+1)*CH-1);
 const y0=cy*CH,y1=Math.min(MH-1,(cy+1)*CH+2); /* +3 filas como paintChunk */
 /* ¿chunk lejos de la costa? sin recorte (interior) o solo mar */
 let cercaCosta=true;
 if(MAPN>600&&typeof coastField!=='undefined'&&coastField){
  let mn=1e9,mx=-1e9;
  for(let j=0;j<=4;j++)for(let i=0;i<=4;i++){
   const tx=Math.max(0,Math.min(MW-1,x0+((x1-x0)*i/4|0)));
   const ty=Math.max(0,Math.min(MH-1,y0+((y1-y0)*j/4|0)));
   const f=coastField[ty*MW+tx];mn=Math.min(mn,f);mx=Math.max(mx,f);
  }
  if(mx<-6)return true; /* mar abierto: nada que autotilear */
  cercaCosta=mn<7;
 }
 const _famCache=new Map();
 const grid=(tx,ty)=>{const k=tx+','+ty;let f=_famCache.get(k);
  if(f===undefined){f=autotileFamily(tx,ty);_famCache.set(k,f)}return f};
 if(!cercaCosta){_autotilePaintTiles(x0,x1,y0,y1,false,grid);return true}
 /* Tierra recortada al interior de la banda de arena; playa dentro
    de la banda entre costa e interior: la costa sigue curva. */
 mc.save();sandPath(mc,1);mc.clip();
 _autotilePaintTiles(x0,x1,y0,y1,false,grid);
 mc.restore();
 mc.save();mc.beginPath();coastPath(mc,2,true);sandPath(mc,1,true);mc.clip('evenodd');
 _autotilePaintTiles(x0,x1,y0,y1,true,grid);
 mc.restore();
 return true;
}
