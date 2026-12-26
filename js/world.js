/* world.js — Mapa procedural: biomas, lago, río, arroyo, cueva y tiles. Define buildMap y el terreno que lee el render.
   Scripts clásicos con globales compartidas: cargar en el orden de index.html. */
/* ---------- MAPA (isla procedural) ---------- */
/* Tiles: 0 hierba, 1 sendero, 2 (sin uso: edificios retirados, ahora
   ruinas 25-27), 3 árbol clásico (sin uso: sustituido por selva),
   4 caja madera, 5 roca, 6 arbusto, 7 flores, 8 (sin uso: estanque
   eliminado), 9 barril, 10 caja metal, 11 asfalto (calles de la ciudad),
   12 losa de piedra agrietada, 13 tierra, 14 coche, 15 furgoneta,
   16 escombros, 17 caja cartón, 18 caja militar, 19 mar, 20 arena/playa,
   21 palmera, 22 árbol frondoso, 23 pino (bosque), 25 muro de
   piedra (ruina), 26 columna rota, 27 estatua, 28 faro, 29 casco de
   naufragio, 30 platanera, 31 bambú, 32 arena de desierto, 33 cactus,
   34 semáforo, 35 contenedor, 36 edificio en ruinas (ciudad),
   37 río (agua), 38 puente, 39 cascada (agua), 40 agua de pantano
   (morada), 41 suelo de pantano, 42 árbol de pantano, 43 lago y arroyo
   (agua), 44 hormigón/acera (suelo de la ciudad, caminable),
   45 valla de madera, 46 valla de metal, 47 valla de ladrillo,
   48 caminito de piedra, 49 baldosa de plaza, 50 baldosa agrietada,
   51 farola, 52 banca, 53 jardinera, 54 alcantarilla, 55 charco,
   56 coche quemado, 57 coche volcado, 58 huerto (cultivos, caminable),
   59 tierra arada (caminable), 60 montón de basura (caminable),
   61 camión (2 tiles, sólido), 62 autobús (2 tiles, sólido),
   63 taxi (sólido), 64 cartel publicitario (sólido),
   65 boca de incendios / hidrante (sólido), 100 manglar en agua
   somera de poza de pantano (suelo = agua morada 40, sólido).
   El 24 NO se usa (la Ronda 19
   lo prohíbe: ese tile fue eliminado) y el 8 tampoco se usa.
   Los tiles 37/39/40/43 (agua) NO son caminables y ya no hay puentes
   generados (38, solo compatibilidad dormida): el río y el arroyo se
   rodean por sus extremos; el flood fill garantiza que nada quede
   aislado por el agua.
   OJO: el mar (19) y la arena (20) NO se pintan por tiles: el mar es UNA
   sola masa azul con forma suave (ver islandR/coastPath/paintSeaAndIsland)
   y la arena es una banda suave junto a la costa. La rejilla de tiles
   solo existe por dentro, para colisiones y para colocar objetos. */
let M=[],mapSeed=7,spawnTX=42,spawnTY=32,landTiles=[];
/* MAPA FIJO: en partidas nuevas 850 el
   terreno, la forma de la isla, los biomas, el lago/río/arroyo/pozas,
   la ciudad, las cuevas, las ruinas, la zona radiactiva y el búnker
   salen SIEMPRE de esta semilla canónica, en supervivencia y oleadas.
   La semilla que escribe/genera el jugador (contentSeed = mapSeed)
   solo mueve objetos, recursos, árboles, botín, minas de superficie,
   vida ambiental, clima y demás contenido. Las partidas viejas 600
   conservan su semilla completa para no moverle la base a nadie. */
const FIXED_TERRAIN_SEED=20261215;
let terrainSeed=FIXED_TERRAIN_SEED,contentSeed=7;
let inCave=false,surfaceState=null,caveEntrance=null,caveFading=false;
const PILOT_SEED=20261205;let gatherNodes=[],gatherTaken={},curMines=[],curGather=[],mineState={},chestState={},curChests=[],curChestMap={};
let surfaceMines=[],miniMineZones=[]; /* minas de superficie y sus zonas (2026-12-11) */
let curFloor=1,caveDownLadder=null;let pilotLadder=null,pilotLadder2=null,pilotSpawn=null,caveZombieSpots=[],caveStart=null,caveStart2=null,caveLadderBase=null,caveLadderBase2=null,caveEntrance2=null,CAVES=[],caveCache={},curCave=null,curCaveRiver=null,curTorches=[],caveState={};
/* Faro, naufragio y vida ambiental (se rellenan en buildMap). */
let lighthouse=null,shipwreck=null,crabs=[],fishSpots=[],butterflies=[],fireflies=[],birds=[];
/* ---------- MAR: UNA sola masa, forma suave e irregular ---------- */
/* El mar NO se genera por tiles: es una sola superficie azul. La isla
   se define por una forma suave: el radio de la costa según el ángulo
   (elipse + suma de senos con fases de la semilla: irregular, no
   simétrica, sin esquinas cuadradas). Un tile es tierra si su centro
   queda dentro de la forma, arena si está en la banda de playa y mar
   si queda fuera. */
/* Ancho de playa VARIABLE por ángulo y semilla (2026-12-10): antes era
   una banda uniforme de 36 px (~1 baldosa) y el spawn quedaba pegado
   al agua, bloqueado hacia el sur. Ahora sandW(a) da 80-150 px con
   senos de fases de la semilla: playas anchas e irregulares, borde
   interior continuo sin tiles. La MISMA función manda en los tiles
   20, el pintado (paintSeaAndIsland/sandPath), groundSoil, las motas/
   conchas/huellas, el faro y el naufragio. */
let sandWaves=[[3,17,0],[5,12,2],[8,7,4]];
function sandW(a){let w=115;for(const q of sandWaves)w+=q[1]*Math.sin(q[0]*a+q[2]);return Math.max(80,Math.min(150,w))}
/* Contorno interior de la arena: frac=1 es el borde hierba/arena,
   frac=0 la costa. Sirve para las bandas de arena y para recortar el
   suelo de los tiles junto a la playa. */
function smoothClosedPath(c,pts){const n=pts.length;if(n<3)return;const mx=(pts[n-1][0]+pts[0][0])/2,my=(pts[n-1][1]+pts[0][1])/2;c.moveTo(mx,my);for(let i=0;i<n;i++){const q=pts[i],r=pts[(i+1)%n];c.quadraticCurveTo(q[0],q[1],(q[0]+r[0])/2,(q[1]+r[1])/2)}c.closePath()}
function contourPath(c,pts){c.beginPath();smoothClosedPath(c,pts)}
function sandPath(c,frac,raw){if(MAPN>600&&sandContours){const pts=sandContours[frac]||sandContours[1];if(pts){if(raw)smoothClosedPath(c,pts);else contourPath(c,pts);return}}const N=144,pts=[];for(let i=0;i<N;i++){const a=i/N*6.283185307,r=islandR(a)-sandW(a)*frac;pts.push([islandCX+Math.cos(a)*r,islandCY+Math.sin(a)*r])}if(raw)smoothClosedPath(c,pts);else contourPath(c,pts)}
let islandCX=1344,islandCY=1024,coastRx=1152,coastRy=832,coastW=[[2,.05,0],[3,.04,2],[5,.03,4]],coastPts=[];
/* ---------- MOLDE FORMA 4 + MAPA 850 (2026-12-15) ----------
   Partidas nuevas: isla 850x850 con la silueta de la forma 4 que elegí (molde fijo calado de mi imagen de referencia, mapa de bits 200x200).
   La semilla solo despeina la costa (umbral de distancia con ruido) y
   mueve un poco centros/bordes de biomas. Partidas viejas: 600x600
   con la elipse de siempre, sin tocar su isla. Tiles nuevos:
   127 grava radiactiva, 128 tierra seca radiactiva, 129 charquito
   radiactivo (caminable), 130 pared destruida radiactiva (sólida),
   131 roca grande con grietas (sólida). Bioma radiactivo = BM 7. */
let MAPN=850,MAPK=850/600,landDist=null,radPools=[],radCenter=null,forma4TilePts=null;
let coastField=null,coastSandField=null,coastContours=null,sandContours=null; /* campo de distancia firmado de la costa forma 4 (tiles): + tierra, - mar */
const FORMA4_B64='AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAwP8fAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPj//wEAAAAAAAAAAAAAAAAAAAAAAAAAAAD+//8DAAAAAAAAAAAAAAAAAAAAAAAAAAAA/v//BwAAAAAAAAAAAAAAAAAAAAAAAAAAgP///x8AAAAAAAAAAAAAAAAAAAAAAAD8B/D///8/AAAAAAAAAAAAAAAAAAAAAAAA/v//////fwAAAAAAAAAAAAAAAAAAAAAAgP////////8AAAAAAAAAAAAAAAAAAAAAAOD/////////AQAAAAAAAAAAAAAAAAAAAADg/////////wEAAAAAAAAAAAAAAAAAAAAA8P////////8DAAAAAAAAAAAAAAAAAAAAAPz/////////BwAAAAAAAAAAAAAAAAAAAAD//////////wcAAAAAAAAAAAAAAAAAAADg//////////8HAAAAAAAAAAAAAAAAAAAA8P//////////BwAAAAAAAAAAAAAAAAAAAP///////////w8AAAAAAAAAAAAAAAAAAPj///////////8PAAAAAAAAAAAAAAAAAOD/////////////DwAAAAAAAAAAAAAAAAD8/////////////z8AAAAAAAAAAAAAAAAA//////////////9/AAAAAAAAAAAAAAAAwP///////////////wEAAAAAAAAAAAAAAMD///////////////8HAAAAAAAAAAAAAADw////////////////HwAAAAAAAAAAAAAA+P///////////////38AAAAAAAAAAAAAAPz/////////////////AwAAAAAAAAAAAAD8/////////////////w8AAAAAAAAAAAAA/v////////////////8/AAAAAAAAAAAAAP7/////////////////fwAAAAAAAAAAAAD///////////////////8AAAAAAAAAAAAA////////////////////AAAAAAAAAAAAAP///////////////////wEAAAAAAAAAAAD///////////////////8DAAAAAAAAAACA////////////////////BwAAAAAAAAAAgP///////////////////w8AAAAAAAAAAID///////////////////8PAAAAAAAAAADA////////////////////HwAAAAAAAAAAwP///////////////////x8AAAAAAAAAAMD///////////////////8fAAAAAAAAAADg////////////////////PwAAAAAAAAAA4P///////////////////z8AAAAAAAAAAPD///////////////////8/AAAAAAAAAADw////////////////////PwAAAAAAAAAA+P///////////////////38AAAAAAAAAAPz///////////////////9/AAAAAAAAAAD8////////////////////fwAAAAAAAAAA/v///////////////////38AAAAAAAAAAP7///////////////////9/AAAAAAAAAAD+/////////////////////wAAAAAAAAAA//////////////////////8AAAAAAAAAAP//////////////////////AQAAAAAAAAD//////////////////////wMcAAAAAACA////w/////////////////8PfwAAAAAAgP//DwD8//////////////////8AAAAAAID//wAA4P//////////////////AAAAAACA/x8AAMD//////////////////wEAAAAAgP8PAAAA//////////////////8DAAAAAMD/BwAAAP7/////////////////DwAAAADA/wMAAAD+/////////////////38AAAAAwP8BAAAA/P//////////////////AQAAAMD/AAAAAPj//////////////////x8AAACAfwAAAAD4//////////////8//v9/AAAAgD8AAAAA8P//////////////P/7//wAAAAAfAAAAAPD//////////////z////8DAAAAAAAAAADw////////////////////BwAAAAAAAAAA8P///////////////////w8AAAAAAAAAAPD///////////////////8fAAAAAAAAAADw////////////////////PwAAAAAAAAAA8P///////////////v///z8AAAAAAAAAAPD///////////////////9/AAAAAAB8AADw/////////////////////wAAAACA/wEA8P//////////f/7///////8AAAAA8P8DAPD//////////3//////////AAAAAPD/BwD4//////////9////////8/wEAAAD8/w8A+P//////////////////8P8DAAAA/v8PAPz///////////////////D/BwAAAP7/DwD+/////////////////3/w/w8AAAD//x8A//////////////////9/4P8fAACA//9/wP///////////////////+H/PwAAwP//////////////////////D8///H8AAMD//////////////////////++HP/B/AADg////////////////////////wH+AfwAA8P/////////////////+/////+H/wf8AAPD//////////////////v/////7//H/AADw///////////////////////////7/wEA+P///////////////////3/w//////8BAPj///////////////////9/4P//////AwD4//////////////////////n//////wMA+P////////////////////////////8DAPz/////////////////////////////AwD8/////8P//////////////////////wMA/P///z8/8P//////////n/////////8DAPz//9///////////////z//////////AwD8/////////////////////////////wEA/P//////////////////3/////////8AAPz//////////////////////////wcAAAD8//n////////////////v/////38BAAAA/P////////////////////////8PAAAAAPz///////////////////f/////BwAAAAD44//////////////////3/////wEAAAAAIPj//////////////////////x8AAAAAAP7///////////////////////8PAAAAAAD+///////////////////9////BwAAAAAA/v///////////////////////wcAAAAAAP7///////////////////3///8DAAAAAAD+///////////////////9////AQAAAAAA/v///////////////////f///wAAAAAAAP7///////////////////3///8AAAAAAAD+///////////////////9//9/AAAAAAAA/P///////////////////f//PwAAAAAAAPz///////////////////3//x8AAAAAAAD8///////////////////5//8HAAAAAAAA/P///////////////////f//AwAAAAAAAPz///////////////////n//wEAAAAAAAD4///////////////////8//8AAAAAAAAA+P////////////////8/+P//AAAAAAAAAPj/////////////////B/D//wAAAAAAAADw/////////////////wPA+f8AAAAAAAAA8P////////////////8AAADwAAAAAAAAAPD/////////////////AAAA4AAAAAAAAADg/////////////////wAAAPAAAAAAAAAAwP////////////////8AAADwAAAAAAAAAMD/////////////////AAAAcAAAAAAAAADA/////////////////wAAAHAAAAAAAAAAwP////////////////8AAABwAAAAAAAAAID/////////////////AAAAcAAAAAAAAACA/////////////////wEAAHgAAAAAAAAAgP////////////////8DAAB4AAAAAAAAAID/////////////////BwAAfgAAAAAAAAAA/////////////////x8AAH4AAAAAAAAAAP////////////////8/APh/AAAAAAAAAAD/////////////////f/D/fwAAAAAAAAAA/v///////////////////z8AAAAAAAAAAP7///////////////////8/AAAAAAAAAAD8////////////////////PwAAAAAAAAAA/P///////////////////x8AAAAAAAAAAPj///////////////////8PAAAAAAAAAAD4////////////////////BwAAAAAAAAAA8P///////////////////wEAAAAAAAAAAOD///////////////////8AAAAAAAAAAADg//////////////////9/AAAAAAAAAAAAwP//////////////////PwAAAAAAAAAAAID//////////////////x8AAAAAAAAAAAAA//////////////////8PAAAAAAAAAAAAAP//////////////////BwAAAAAAAAAAAAD+/////////////////wMAAAAAAAAAAAAA/P////////////////8BAAAAAAAAAAAAAPj/////////////////AAAAAAAAAAAAAADw////////////////fwAAAAAAAAAAAAAA8P///////////////z8AAAAAAAAAAAAAAOD///////////////8PAAAAAAAAAAAAAADA////////////////DwAAAAAAAAAAAAAAgP///////////////wMAAAAAAAAAAAAAAAD///////////////8AAAAAAAAAAAAAAAAA/v////////////9/AAAAAAAAAAAAAAAAAPz/////////////PwAAAAAAAAAAAAAAAAD4/////////////z8AAAAAAAAAAAAAAAAA8P////////////8fAAAAAAAAAAAAAAAAAOD/////////////BwAAAAAAAAAAAAAAAADA/////////////wMAAAAAAAAAAAAAAAAAgP////////////8BAAAAAAAAAAAAAAAAAAD/////////////AAAAAAAAAAAAAAAAAAAA/P//////////fwAAAAAAAAAAAAAAAAAAAPj//////////x8AAAAAAAAAAAAAAAAAAADw//////////8fAAAAAAAAAAAAAAAAAAAA4P//////////AwAAAAAAAAAAAAAAAAAAAMD//////////wEAAAAAAAAAAAAAAAAAAAAA/////////38AAAAAAAAAAAAAAAAAAAAAAP7///////8fAAAAAAAAAAAAAAAAAAAAAAD4////////DwAAAAAAAAAAAAAAAAAAAAAA8P///////wcAAAAAAAAAAAAAAAAAAAAAAMD///////8AAAAAAAAAAAAAAAAAAAAAAAAA/v////9/AAAAAAAAAAAAAAAAAAAAAAAAAPz/////PwAAAAAAAAAAAAAAAAAAAAAAAADg/////wcAAAAAAAAAAAAAAAAAAAAAAAAAwP////8AAAAAAAAAAAAAAAAAAAAAAAAAAAD///8fAAAAAAAAAAAAAAAAAAAAAAAAAAAA/P//AQAAAAAAAAAAAAAAAAAAAAAAAAAAAND/fwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=';
const FORMA4_PTS=[[0.432, 0.058], [0.448, 0.058], [0.463, 0.058], [0.477, 0.058], [0.492, 0.058], [0.507, 0.062], [0.522, 0.062], [0.537, 0.077], [0.552, 0.087], [0.562, 0.102], [0.573, 0.117], [0.578, 0.133], [0.583, 0.147], [0.598, 0.158], [0.613, 0.163], [0.627, 0.172], [0.642, 0.177], [0.657, 0.182], [0.672, 0.193], [0.682, 0.207], [0.698, 0.223], [0.703, 0.237], [0.708, 0.253], [0.713, 0.268], [0.713, 0.282], [0.718, 0.297], [0.733, 0.312], [0.748, 0.318], [0.762, 0.312], [0.777, 0.307], [0.792, 0.312], [0.802, 0.328], [0.818, 0.338], [0.833, 0.343], [0.848, 0.352], [0.863, 0.352], [0.877, 0.362], [0.892, 0.372], [0.907, 0.388], [0.917, 0.403], [0.922, 0.417], [0.938, 0.432], [0.953, 0.448], [0.958, 0.463], [0.963, 0.477], [0.968, 0.492], [0.968, 0.507], [0.958, 0.522], [0.943, 0.522], [0.927, 0.522], [0.912, 0.522], [0.897, 0.522], [0.882, 0.532], [0.868, 0.532], [0.853, 0.542], [0.838, 0.547], [0.823, 0.552], [0.812, 0.568], [0.797, 0.583], [0.787, 0.598], [0.772, 0.608], [0.757, 0.623], [0.757, 0.637], [0.757, 0.652], [0.752, 0.667], [0.752, 0.682], [0.752, 0.698], [0.748, 0.713], [0.743, 0.728], [0.728, 0.738], [0.713, 0.752], [0.698, 0.767], [0.682, 0.782], [0.667, 0.797], [0.657, 0.807], [0.642, 0.812], [0.627, 0.828], [0.618, 0.838], [0.603, 0.853], [0.588, 0.863], [0.578, 0.873], [0.562, 0.882], [0.547, 0.887], [0.532, 0.902], [0.517, 0.907], [0.502, 0.917], [0.487, 0.922], [0.472, 0.927], [0.458, 0.932], [0.443, 0.938], [0.427, 0.943], [0.412, 0.943], [0.398, 0.943], [0.383, 0.943], [0.367, 0.943], [0.352, 0.943], [0.338, 0.938], [0.323, 0.932], [0.307, 0.922], [0.292, 0.917], [0.278, 0.907], [0.263, 0.902], [0.247, 0.892], [0.233, 0.882], [0.217, 0.868], [0.203, 0.858], [0.188, 0.843], [0.172, 0.828], [0.158, 0.812], [0.142, 0.797], [0.133, 0.782], [0.122, 0.767], [0.107, 0.752], [0.098, 0.738], [0.092, 0.723], [0.083, 0.708], [0.077, 0.693], [0.077, 0.677], [0.072, 0.662], [0.062, 0.647], [0.058, 0.632], [0.052, 0.618], [0.052, 0.603], [0.048, 0.588], [0.048, 0.573], [0.048, 0.557], [0.062, 0.557], [0.058, 0.547], [0.052, 0.532], [0.052, 0.517], [0.052, 0.502], [0.058, 0.487], [0.062, 0.472], [0.068, 0.458], [0.077, 0.443], [0.087, 0.427], [0.102, 0.417], [0.113, 0.412], [0.128, 0.407], [0.142, 0.403], [0.158, 0.407], [0.172, 0.417], [0.177, 0.432], [0.193, 0.443], [0.207, 0.448], [0.223, 0.448], [0.237, 0.443], [0.253, 0.427], [0.263, 0.412], [0.263, 0.398], [0.263, 0.383], [0.263, 0.367], [0.258, 0.352], [0.247, 0.338], [0.233, 0.328], [0.217, 0.318], [0.203, 0.312], [0.188, 0.307], [0.172, 0.307], [0.158, 0.312], [0.142, 0.312], [0.128, 0.318], [0.113, 0.323], [0.098, 0.333], [0.083, 0.347], [0.068, 0.362], [0.052, 0.367], [0.037, 0.362], [0.033, 0.347], [0.037, 0.333], [0.037, 0.318], [0.043, 0.302], [0.048, 0.287], [0.052, 0.273], [0.062, 0.258], [0.072, 0.242], [0.077, 0.228], [0.083, 0.212], [0.083, 0.198], [0.092, 0.182], [0.102, 0.168], [0.113, 0.158], [0.128, 0.152], [0.142, 0.147], [0.158, 0.142], [0.172, 0.142], [0.188, 0.138], [0.203, 0.133], [0.217, 0.133], [0.233, 0.122], [0.247, 0.117], [0.263, 0.107], [0.273, 0.098], [0.287, 0.087], [0.302, 0.083], [0.318, 0.083], [0.333, 0.083], [0.347, 0.087], [0.362, 0.087], [0.378, 0.087], [0.393, 0.083], [0.407, 0.072], [0.417, 0.062]];
let _f4bits=null;
function forma4Mask(u,v){if(u<0||v<0||u>=1||v>=1)return false;
 if(!_f4bits){const bin=atob(FORMA4_B64);_f4bits=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)_f4bits[i]=bin.charCodeAt(i)}
 const k=((v*200)|0)*200+((u*200)|0);return!!(_f4bits[k>>3]&(1<<(k&7)))}
function forma4InPx(x,y){return MAPN>600&&forma4Mask(x/(MW*T),y/(MH*T))}
let _f4R=null;
function forma4Radius(a){ /* radio del molde en px según ángulo (para faro/naufragio/peces) */
 if(!_f4R){_f4R=[];const cx=MW*T/2,cy=MH*T/2;
  for(let i=0;i<720;i++){const aa=i/720*6.283185307,dx=Math.cos(aa),dy=Math.sin(aa);let last=0;
   for(let r=0;r<MW*T*.75;r+=8){if(forma4InPx(cx+dx*r,cy+dy*r))last=r}
   _f4R.push(last)}}
 const i=((Math.round(a/6.283185307*720)%720)+720)%720;return _f4R[i]}
function forma4Path(c,shrink){ /* compatibilidad: shrink fraccion hacia tierra -> offset en px */
 coastPath(c,-(shrink||0)*MW*T*0.5)}
function _fieldAt(arr,x,y){if(!arr)return 0;const gx=Math.max(0,Math.min(MW-1.001,x/T-.5)),gy=Math.max(0,Math.min(MH-1.001,y/T-.5));
 const x0=gx|0,y0=gy|0,fx=gx-x0,fy=gy-y0;
 const a=arr[y0*MW+x0],b=arr[y0*MW+x0+1],cc=arr[(y0+1)*MW+x0],d=arr[(y0+1)*MW+x0+1];
 return (a*(1-fx)+b*fx)*(1-fy)+(cc*(1-fx)+d*fx)*fy}
function coastFieldAtPx(x,y){return _fieldAt(coastField,x,y)}
function coastSandAtPx(x,y){return _fieldAt(coastSandField,x,y)}

/* Espuma (2026-12-07): solo se dibuja si la costa está cerca de la vista.
   La costa es un anillo alrededor del centro de la isla; si la vista está
   tierra adentro o mar afuera, la espuma queda fuera de pantalla y construir
   sus 720 puntos por fotograma es trabajo perdido. El chequeo es conservador
   (margen 0.2 cubre la variación de la costa): nunca se salta si puede verse. */
function coastNearView(cx,cy){
 if(coastPts.length<3)return false;
 if(MAPN>600){for(let i=0;i<coastPts.length;i+=4){const p=coastPts[i];
   if(p[0]>cx-90&&p[0]<cx+VW+90&&p[1]>cy-90&&p[1]<cy+VH+90)return true}return false}
 const u=(cx+VW/2-islandCX)/coastRx,v=(cy+VH/2-islandCY)/coastRy;
 const nc=Math.sqrt(u*u+v*v);
 const hr=Math.sqrt(((VW/2)/coastRx)*((VW/2)/coastRx)+((VH/2)/coastRy)*((VH/2)/coastRy));
 return Math.abs(nc-1)<hr+0.2;
}
function islandR(a){if(MAPN>600)return forma4Radius(a);const c=Math.cos(a),s=Math.sin(a);let r=1/Math.sqrt((c*c)/(coastRx*coastRx)+(s*s)/(coastRy*coastRy));for(const w of coastW)r*=1+w[1]*Math.sin(w[0]*a+w[2]);return r}
function coastPath(c,off,raw){if(MAPN>600&&coastContours){const pts=coastContours[off]||coastContours[0];
  if(pts){if(coastContours[off]){if(raw)smoothClosedPath(c,pts);else contourPath(c,pts);return}
   const base=coastContours[0],out=[];
   for(let i=0;i<base.length;i++){const q=base[i],pv=base[(i+base.length-1)%base.length],nv=base[(i+1)%base.length];
    let tx=nv[0]-pv[0],ty=nv[1]-pv[1];const tl=Math.hypot(tx,ty)||1;tx/=tl;ty/=tl;
    let nx=-ty,ny=tx;const cf=coastFieldAtPx(q[0]+nx*24,q[1]+ny*24);
    if(cf>0){nx=-nx;ny=-ny} /* la normal debe apuntar al mar (campo negativo) */
    out.push([q[0]+nx*off,q[1]+ny*off])}
   if(raw)smoothClosedPath(c,out);else contourPath(c,out);return}}
 const N=144,pts=[];for(let i=0;i<N;i++){const a=i/N*6.283185307,r=islandR(a)+off;pts.push([islandCX+Math.cos(a)*r,islandCY+Math.sin(a)*r])}if(raw)smoothClosedPath(c,pts);else contourPath(c,pts)}
let CRATES=[],METAL_CRATES=[],CARDBOARD_CRATES=[],MILITARY_CRATES=[];
/* Mi plan de cajas de madera (4), las unicas destruibles: cada candidata nace
   de la semilla de contenido con zona, suelo de debajo, contenido y
   cantidad activa segun dificultad. La lista guarda candidatas de
   sobra para el ajuste de recursos; al aplicar elijo las primeras de
   cada zona. crateState guarda solo dano y destruccion, asi guardar
   y cargar no duplica cajas ni resucita las rotas. */
let CRATE_PLAN=[],crateState={};
function crateSeedRng(salt){return caveRng(((typeof contentSeed!=='undefined'?contentSeed:7)^salt)>>>0)}
function crateLootSeeded(tile,rng){
 const vacia=.35;
 if(rng()<vacia)return null;
 const q=rng();
 if(q<.36)return{kind:'hp',n:1};
 if(q<.72)return{kind:'ammo',n:1};
 if(q<.90)return{kind:'coffee',n:1};
 return{kind:'res',id:'manzana',n:1+((rng()*2)|0)};
}
/* Reparto justo por zona: con pocas cajas por zona y partida (playa
   9-13, ruinas 15-19 en normal) el azar puro dejaba semillas con la
   mayoria vacias aunque mi probabilidad es 35 % en todas. Reasigno
   solo el botin de las candidatas ya creadas con un patron parejo:
   cualquier cantidad activa segun dificultad queda 35 % vacias
   mas/menos una caja, en cada zona y cada semilla. Posiciones,
   claves y cantidades no cambian: guardar/cargar sigue calzando. */
function balanceCrateLoot(entries,rng){
 const groups={};
 for(const e of entries)(groups[e.zone]||(groups[e.zone]=[])).push(e);
 for(const zone in groups){
  const g=groups[zone],phase=rng();
  const kinds=g.filter(e=>e.loot).map(e=>e.loot);
  for(let i=kinds.length-1;i>0;i--){const j=(rng()*(i+1))|0;const t=kinds[i];kinds[i]=kinds[j];kinds[j]=t}
  let ki=0;
  g.forEach((e,i)=>{
   if(Math.floor((i+1)*.35+phase)>Math.floor(i*.35+phase)){e.loot=null;return}
   if(ki<kinds.length)e.loot=kinds[ki++];
   else{let first=true;e.loot=crateLootSeeded(e.tile,()=>first?(first=false,.99):rng())}
  });
 }
}
function crateKeyAt(tx,ty){
 if(typeof inCave!=='undefined'&&inCave&&typeof curCave!=='undefined'&&curCave)
  return 'c:'+curCave.idx+':'+(curFloor||1)+':'+tx+','+ty;
 return 's:'+tx+','+ty;
}
function cratePlanAt(tx,ty){
 if(typeof inCave!=='undefined'&&inCave){
  const built=(typeof caveCache!=='undefined'&&typeof curCave!=='undefined'&&curCave)?caveCache[caveCacheKey(curCave,curFloor||1)]:null;
  return built&&built.crates?built.crates.find(c=>c.x===tx&&c.y===ty)||null:null;
 }
 return CRATE_PLAN.find(c=>c.x===tx&&c.y===ty)||null;
}
function crateActiveCount(entry,groupLen){
 const byDiff=entry.counts[(typeof diff!=='undefined'?diff:'NORMAL')]||0;
 const scaled=(typeof resCount==='function')?resCount(Math.max(1,byDiff)):byDiff;
 return Math.min(groupLen,byDiff>0?scaled:0);
}
function applyCrateEntries(entries,tileFilter){
 if(!entries)return;
 const seen={};
 for(const e of entries){
  if(tileFilter&&e.tile!==tileFilter)continue;
  const group=e.zone+':'+e.tile;
  const idx=seen[group]||0;seen[group]=idx+1;
  const groupLen=entries.filter(q=>q.zone===e.zone&&q.tile===e.tile).length;
  const st=crateState[e.key];
  const active=idx<crateActiveCount(e,groupLen)&&!(st&&st.dead);
  const wet=typeof crateWet==='function'&&e.key[0]!=='c'&&crateWet(e.x,e.y);
  if(!M[e.y]||M[e.y][e.x]===undefined)continue;
  if(active&&!wet){
   if(M[e.y][e.x]===e.base||M[e.y][e.x]===e.tile){
    if(M[e.y][e.x]!==e.tile){M[e.y][e.x]=e.tile;paintTile(e.x,e.y)}
    if(typeof tileHp!=='undefined'){
     if(st&&st.hp>0&&st.hp<34)tileHp[e.x+','+e.y]=st.hp;
     else delete tileHp[e.x+','+e.y];
    }
   }
  }else if(M[e.y][e.x]===e.tile){
   M[e.y][e.x]=e.base;paintTile(e.x,e.y);
   if(typeof tileHp!=='undefined')delete tileHp[e.x+','+e.y];
  }
 }
}
function applySurfaceCrates(tile){applyCrateEntries(CRATE_PLAN,tile)}
function makeSurfaceCratePlan(){
 CRATE_PLAN=[];crateState={};
 const rng=crateSeedRng(0xCA7A5);
 const used=new Set();
 const add=(zone,tile,x,y,base,counts)=>{
  const key='s:'+x+','+y;
  if(used.has(key))return false;
  used.add(key);
  CRATE_PLAN.push({key,zone,tile,x,y,base,counts,loot:crateLootSeeded(tile,rng)});
  return true;
 };
 const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=(rng()*(i+1))|0;[a[i],a[j]]=[a[j],a[i]]}return a};
 /* Las de siempre en hierba y junto al naufragio conservan su lista;
    si el terreno final tapo alguna, no la fuerzo encima de ruinas,
    agua o estructuras. */
 const generalWood=CRATES.filter(([x,y])=>M[y]&&M[y][x]===4);
 for(const[x,y]of generalWood){
  const nearWreck=[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>M[y+dy]&&M[y+dy][x+dx]===29);
  add('general',4,x,y,nearWreck?20:0,{FACIL:generalWood.length,NORMAL:generalWood.length,DIFICIL:generalWood.length});
 }
 /* Ruinas: la misma semilla da el mismo centro de cantidad y solo
    cambia el empuje por dificultad, asi facil siempre trae mas que
    normal y normal mas que dificil con esa semilla. */
 const ruinWoodBase=9+((rng()*3)|0),ruinCardBase=6+((rng()*3)|0);
 const ruinCounts={FACIL:(ruinWoodBase+4)+(ruinCardBase+3),NORMAL:ruinWoodBase+ruinCardBase,DIFICIL:(ruinWoodBase-4)+(ruinCardBase-3)};
 const ruinPool=[];
 for(let y=2;y<MH-2;y++)for(let x=2;x<MW-2;x++){
  if(BM[y*MW+x]!==6||![12,13,16].includes(M[y][x]))continue;
  let walk=0,bad=false;
  for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){
   const t=M[y+dy][x+dx];
   if(WALK_T.includes(t))walk++;
   if((t>=101&&t<=105)||t===108||t===98)bad=true;
  }
  if(!bad&&walk>=2)ruinPool.push([x,y,M[y][x]]);
 }
 shuffle(ruinPool);
 const takeSeparated=(pool,tile,zone,counts,max,sep)=>{
  let placed=0;
  for(const[x,y,base]of pool){
   if(placed>=max)break;
   if(CRATE_PLAN.some(c=>Math.hypot(c.x-x,c.y-y)<sep))continue;
   if(add(zone,tile,x,y,base,counts))placed++;
  }
  return placed;
 };
 takeSeparated(ruinPool,4,'ruinas',ruinCounts,ruinCounts.FACIL*2,3);
 /* Playa: arena seca junto al mar, lejos del nacimiento y sin tapar
    naufragio, faro ni montoncitos de recoleccion. */
 const beachWoodBase=5+((rng()*3)|0),beachCardBase=4+((rng()*3)|0);
 const beachCounts={FACIL:(beachWoodBase+2)+(beachCardBase+1),NORMAL:beachWoodBase+beachCardBase,DIFICIL:(beachWoodBase-2)+(beachCardBase-1)};
 const gatherSet=new Set((typeof gatherNodes!=='undefined'?gatherNodes:[]).map(n=>n.tx+','+n.ty));
 const beachPool=[];
 for(let y=2;y<MH-2;y++)for(let x=2;x<MW-2;x++){
  if(M[y][x]!==20||BM[y*MW+x]===6)continue;
  if(Math.hypot(x-spawnTX,y-spawnTY)<=10)continue;
  if(typeof shipwreck!=='undefined'&&shipwreck&&Math.hypot(x-shipwreck.tx,y-shipwreck.ty)<=5)continue;
  if(typeof lighthouse!=='undefined'&&lighthouse&&Math.hypot(x-lighthouse.tx,y-lighthouse.ty)<=5)continue;
  let sea=false,walk=0,bad=gatherSet.has(x+','+y);
  for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){
   const t=M[y+j]&&M[y+j][x+i];
   if(t===19)sea=true;
   if(gatherSet.has((x+i)+','+(y+j))&&Math.hypot(i,j)<2)bad=true;
  }
  for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]])if(WALK_T.includes(M[y+dy][x+dx]))walk++;
  const wet=typeof waterPx==='function'&&(waterPx(x*T+16,y*T+16)||waterPx(x*T+16,y*T+30)||waterPx(x*T+6,y*T+30)||waterPx(x*T+26,y*T+30));
  if(sea&&walk>=2&&!bad&&!wet)beachPool.push([x,y,20]);
 }
 shuffle(beachPool);
 takeSeparated(beachPool,4,'playa',beachCounts,beachCounts.FACIL*2,8);
 balanceCrateLoot(CRATE_PLAN,rng);
 return CRATE_PLAN;
}
const WALK_T=[0,1,6,7,11,12,13,16,20,32,38,41,44,48,49,50,54,55,58,59,60,80,82,88,89,94,95,96,97,108,127,128,129,132,135,140,144,147,152,153,155];
/* --- TILES NUEVOS DE LA CIUDAD (v2026-11-23e) --- */
/* 45 valla de madera, 46 valla de metal, 47 valla de ladrillo (sólidas);
   48 caminito de piedra, 49 baldosa de plaza, 50 baldosa agrietada
   (caminables); 51 farola, 52 banca, 53 jardinera (sólidos);
   54 alcantarilla y 55 charco (caminables); 56 coche quemado y 57 coche
   volcado (sólidos, en la calle). El 24 sigue PROHIBIDO y el 8 también.
   --- REVISIÓN v2026-11-24b (menos simétrica, ciudad más grande) ---
   58 huerto, 59 tierra arada, 60 montón de basura (caminables: se
   pisan como los escombros 16); 61 camión, 62 autobús (2 tiles, como
   la furgoneta 15), 63 taxi, 64 cartel, 65 hidrante (sólidos). */
const FENCE_T=[45,46,47],PATH_T=[48,49,50];
/* hsU(x,y,s): como hs() pero con los bits ALTOS del hash. Los 10 bits
   bajos de hs() están sesgados sobre la rejilla de la ciudad (se
   acumulan en 0, .2, .5 y .7, medido en 21.901 tiles); los repartos
   70/15/15 de baldosas y vallas usan hsU para que salgan de verdad. */ 
const hsU=(x,y,s)=>{let h=(x*374761393+y*668265263+s*982451653)>>>0;h=((h^(h>>>13))*1274126177)>>>0;return((h>>>10)&1023)/1023};
/* Fase 1 (2026-11-30): ruido suave determinista para el arte del mundo.
   vnoise interpola hsU en una rejilla entera (x,y ya vienen escalados),
   así los tonos del suelo forman manchas orgánicas y no un damero.
   tallPatch decide dónde crece la hierba alta: la MISMA función pinta la
   base oscura en el chunk (paintGround) y coloca las briznas dinámicas
   (renderer.collectTufts), para que ambas capas coincidan. Sin rnd():
   el pintado nunca debe desplazar el flujo de rnd() de buildMap. */
/* Caché de la rejilla de vnoise (2026-12-15, FPS en supervelocidad
   DIOS): pintar un trozo muestrea el campo continuo en celdas de 4 px
   y las mismas esquinas de rejilla se repiten miles de veces; cada
   repetición recalculaba el hash hsU. La caché guarda el MISMO valor
   determinista (resultado idéntico, sin tocar rnd ni el arte) y se
   vacía sola al crecer demasiado. */
const _vnoiseCache=new Map();
function _vnoiseCorner(xi,yi,s){
 let bySeed=_vnoiseCache.get(s);
 if(!bySeed){bySeed=new Map();_vnoiseCache.set(s,bySeed)}
 const k=xi*100000+yi;let v=bySeed.get(k);
 if(v===undefined){v=hsU(xi,yi,s);bySeed.set(k,v);
  if(bySeed.size>60000)bySeed.clear()}
 return v}
function vnoise(x,y,s){const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi;
 const u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);
 const a=_vnoiseCorner(xi,yi,s),b=_vnoiseCorner(xi+1,yi,s),c=_vnoiseCorner(xi,yi+1,s),d=_vnoiseCorner(xi+1,yi+1,s);
 return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v}
/* PINCEL/BORRADOR por campo continuo (ninguna transición de bioma con líneas rectas, esquinas ni parches
   rectangulares sueltos). En plastilina: en vez de pintar cada tile
   como un cuadrado y tapar el borde con una franja, el script pasa un
   pincel que en cada celdita de 4 px pregunta "¿a qué distancia estoy
   del borde real?" y ondula esa distancia con ruido del mundo en tres
   escalas (lóbulos grandes, medianos y mota fina). El color y el alfa
   salen de esa distancia ondulada con smoothstep: el borde aparente
   entra y sale en lenguas orgánicas deterministas por semilla, sin
   seguir filas ni columnas de tiles. Queda horneado en el chunk:
   coste cero por frame y sin tocar lógica ni colisiones. */
const _brushSmooth=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)};
/* Amplitud ACOTADA (2026-12-16, la captura que revisé): con ±85 px
   la banda del ecotono se desplazaba entera fuera del borde real de
   tiles y quedaba al desnudo la línea recta de la fila/columna de
   tiles (dientes y pedacitos llegando a la playa). Con ±35 px la
   banda siempre cubre el borde real y solo ondula su forma. */
function coastBrushWarp(px,py){
 return (vnoise(px/96,py/96,6101)-.5)*38
       +(vnoise(px/42,py/42,6103)-.5)*22
       +(vnoise(px/15,py/15,6102)-.5)*10}
function brushWarp(px,py,seed){
 return (vnoise(px/74,py/74,seed)-.5)*40
       +(vnoise(px/27,py/27,seed+1)-.5)*24
       +(vnoise(px/11,py/11,seed+2)-.5)*10}
/* Fase 2 (2026-11-30): perfil de mundo por semilla + personaje + bioma
   inicial. Solo cambia microdetalles (densidad vegetal, patrón de
   paleta, huellas, vida ambiental y clima probable); la distribución
   grande de biomas, el lago, el río y los puentes no se mueven. El
   perfil se deriva con hsU (nunca rnd(): el pintado y el perfil no
   deben desplazar el flujo de rnd() de buildMap). */
let startBiomeKey='playa',worldProfile=null;
/* Inicio totalmente aleatorio: baldosa caminable con espacio alrededor,
   determinista por semilla (misma semilla, mismo punto). */
function randomSpawn(){
 for(let i=0;i<400;i++){
  const x=20+Math.floor(hsU(contentSeed%100000+i*17,3+i,91)*(MW-40));
  const y=20+Math.floor(hsU(contentSeed%100000+i*29,7+i,93)*(MH-40));
  const t=M[y]&&M[y][x];if(t===undefined||t===80||!WALK_T.includes(t))continue;
  let open=0;for(let j=y-2;j<=y+2;j++)for(let k=x-2;k<=x+2;k++){const tt=M[j]&&M[j][k];if(tt!==undefined&&WALK_T.includes(tt))open++}
  if(open>=14)return[x,y];
 }
 return[spawnTX,spawnTY];
}
function makeWorldProfile(){
 const ci=(typeof charIdx==='number')?charIdx:0;
 const bk=startBiomeKey==='jungla'?3:startBiomeKey==='bosque'?4:startBiomeKey==='aleatorio'?1:0;
 const ph=(s)=>hsU((contentSeed%100000)+ci*7919+bk*104729,ci*131+bk*17+(((contentSeed/1000)|0)%997),s);
 const jit=(ph(9)-.5)*.06;
 const climate=bk===3?[.34+jit,.56-jit,.10]:bk===4?[.40+jit,.34,.26-jit]:[.62+jit,.28-jit,.10];
 const cs=climate[0]+climate[1]+climate[2];
 return{salt:1000+((ph(1)*900)|0),startBM:bk,
  tuftBias:(bk===3?-.05:bk===4?-.02:.02)+(ph(2)-.5)*.04,
  paletteShift:MAPN>600?1:(ph(3)*3)|0, /* 850: tono fijo; 600 viejo: como antes */
  extraFlowers:Math.round((bk===4?30:bk===3?10:20)+ph(4)*30+(ci===1?15:0)),
  extraBushes:Math.round((bk===3?40:bk===4?30:10)+ph(5)*30+(ci===3?15:0)),
  extraRocks:Math.round(5+ph(6)*10+(ci===2?8:0)),
  climate:[climate[0]/cs,climate[1]/cs,climate[2]/cs],
  ambient:{crabs:bk===0?16:12,fish:8+((ph(7)*6)|0),
   butterflies:Math.round(18+ph(8)*12+(bk===3?6:0)+(ci===1?6:0)),
   fireflies:Math.round(22+ph(10)*14+(bk!==0?6:0)+(ci===4?8:0)),
   birds:Math.round(8+ph(11)*6+(bk!==0?4:0))}}}
function tallPatch(tx,ty){const b=vnoise(tx/5,ty/5,910)*.65+vnoise(tx/2.3,ty/2.3,911)*.35;return Math.max(0,Math.min(1,b+(worldProfile?worldProfile.tuftBias:0)))}
/* Tono base de la hierba por bioma con manchas suaves (antes: 4 tonos al
   azar por baldosa, que se leía como damero). Mismos verdes de pradera;
   jungla más rica y oscura, bosque más profundo. */
const _hexRGBCache={};
function _hexRGB(h){let v=_hexRGBCache[h];if(!v){const n=parseInt(h.slice(1),16);v=[(n>>16)&255,(n>>8)&255,n&255];_hexRGBCache[h]=v}return v}
function _lerpRGB(a,b,f){return[((a[0]+(b[0]-a[0])*f)+.5)|0,((a[1]+(b[1]-a[1])*f)+.5)|0,((a[2]+(b[2]-a[2])*f)+.5)|0]}
function _lerpHex(a,b,f){const c=_lerpRGB(_hexRGB(a),_hexRGB(b),f);
 return 'rgb('+c[0]+','+c[1]+','+c[2]+')'}
/* Paletas mate (2026-12-16, híbrido Pixelbolt): pradera alternativa 1
   Mate natural (oliva apagado, sin brillo plástico) y jungla
   alternativa 2 Hojarasca y raíces (café-verde de hojas caídas). */
const _GRASS_PAL={3:['#3f4a2e','#475233','#4f5a38','#57633e'].map(_hexRGB),
 4:['#2c4030','#344a34','#3c5438','#445e3e'].map(_hexRGB),
 0:['#4c5f33','#55683a','#5d7240','#667c46'].map(_hexRGB)};
const _DRY_PAL={rad:['#6f5838','#7d6540','#8d7447','#9a8150'].map(_hexRGB),
 sand:['#c69c52','#ddb56a','#ecc987','#f6e0a8'].map(_hexRGB),
 swamp:['#3d3728','#453e2d','#4e4633','#574d38'].map(_hexRGB),
 dirt:['#5d4b37','#67543f','#746047','#806c50'].map(_hexRGB)};
/* Hierba continua por coordenada del mundo (2026-12-15): el tono se
   muestrea en px, no por tile; pintar el tile entero de un tono con
   hash por baldosa dejaba cuadrados visibles dentro del mismo bioma
   y bordes rectos contra la arena/radiactiva. Versión RGB interna
   (2026-12-15): mismo color exacto sin parsear hex ni regex por
   celda al pintar trozos a supervelocidad. */
function grassRGBAtPx(px,py,skipRad){
 const tx=Math.max(0,Math.min(MW-1,Math.floor(px/T))),ty=Math.max(0,Math.min(MH-1,Math.floor(py/T)));
 const bm=BM?BM[ty*MW+tx]:0;
 const ps=201+(worldProfile?worldProfile.paletteShift*17:0);
 const v=Math.max(0,Math.min(.999,vnoise(px/(5.5*T),py/(5.5*T),ps)*.92+vnoise(px/41,py/41,ps+5)*.08))*3;
 const i=Math.min(2,v|0);
 /* Paleta CONTINUA por influencia (2026-12-16): elegir la paleta por
    el BM del tile cambiaba el verde de golpe en el borde del tile
    (segmento recto pradera/bosque/jungla). Ahora pradera, bosque y
    jungla se mezclan según biomeInf en el punto exacto. */
 const _palCol=pal=>_lerpRGB(pal[i],pal[i+1],v-i);
 let col=_palCol(_GRASS_PAL[0]);
 if(typeof biomeInf==='function'&&BIOMES&&BIOMES.length){
  const wj=_brushSmooth((biomeInf(px/T,py/T,3)-.02)/.25);
  const wb=_brushSmooth((biomeInf(px/T,py/T,4)-.02)/.25);
  if(wj>.01||wb>.01){
   const cj=_palCol(_GRASS_PAL[3]),cb=_palCol(_GRASS_PAL[4]);
   const wp=Math.max(0,1-wj-wb),ws=wp+wj+wb||1;
   col=[Math.round((col[0]*wp+cj[0]*wj+cb[0]*wb)/ws),
        Math.round((col[1]*wp+cj[1]*wj+cb[1]*wb)/ws),
        Math.round((col[2]*wp+cj[2]*wj+cb[2]*wb)/ws)];
  }
 }
 if(!skipRad&&bm!==7&&typeof radInfAt==='function'){const ri=radInfAt(px/T,py/T);
  if(ri>.04){const f=Math.min(.58,ri*.85),dry=[106,106,58];
   col=[Math.round(col[0]+(dry[0]-col[0])*f),Math.round(col[1]+(dry[1]-col[1])*f),Math.round(col[2]+(dry[2]-col[2])*f)]}}
 return col}
function grassColAtPx(px,py){const c=grassRGBAtPx(px,py);return 'rgb('+c[0]+','+c[1]+','+c[2]+')'}
/* Base por celdas de 4 px fusionando tramos horizontales del mismo
   color exacto: menos fillRect, píxel a píxel idéntico. */
function _paintBaseCells(tx,ty,rgbAt){
 const x=tx*T,y=ty*T;
 for(let cy=0;cy<T;cy+=4){
  let runCol=null,runX=0;
  for(let cx=0;cx<=T;cx+=4){
   const c=cx<T?rgbAt(x+cx+2,y+cy+2):null;
   const col=c?'rgb('+c[0]+','+c[1]+','+c[2]+')':null;
   if(col!==runCol){
    if(runCol){mc.fillStyle=runCol;mc.fillRect(x+runX,y+cy,cx-runX,4)}
    runCol=col;runX=cx;
   }
  }
 }
}
/* Texturas de bioma Pixelbolt: hoja biomas_pixelbolt.png generada con el módulo terrain
   de Pixelbolt (recetas en pixelbolt_biomas/*.autotile.json), fila 0
   pradera Mate natural x4 variantes, fila 1 jungla Hojarasca y
   raíces x4. Se mezcla SOBRE el color continuo por código: el código
   pone el tono amplio y las transiciones suaves entre biomas, la
   textura pone el grano pixel art. Variante y espejo por hash del
   tile para que no se note la repetición. Horneado en el chunk:
   cero coste por frame. Si la imagen aún no cargó, el chunk se
   repinta al cargar (chunkCache.clear en onload). */
let _biomeTexImg=null,_biomeTexPromise=null;
const _biomeTex={};
function biomeTexImg(){
 if(_biomeTexImg)return _biomeTexImg;
 if(typeof document==='undefined')return null;
 const im=new Image();
 _biomeTexPromise=new Promise(res=>{im.onload=()=>{if(typeof chunkCache!=='undefined')chunkCache.clear();res(true)};im.onerror=()=>res(false)});
 /* INCRUSTADA en base64 (2026-12-17): como archivo suelto, al abrir
    desde carpeta local file:// contaminaba el canvas del mundo y la
    miniatura al guardar salía «SIN IMAGEN» (mismo fallo de los árboles
    el 2026-12-08). El PNG queda en assets/images/ como referencia. */
 im.src='data:image/png;base64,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';
 _biomeTexImg=im;_biomeTex.pradera=im;_biomeTex.jungla=im;
 return im;
}
function biomeTexReady(){biomeTexImg();return _biomeTexPromise||Promise.resolve(false)}
biomeTexImg(); /* precarga */
/* Variantes con borde desvanecido (solo pruebas). La textura
   opaca de 32x32 con alfa por tile dejaba el contorno cuadrado del
   tile cuando su alfa/tono difería del vecino. Cada variante se
   pre-renderiza una vez con alfa radial (centro pleno, borde ~45%),
   así la textura se funde con la base continua y ningún tile se
   lee como cuadrado pegado. */
let _biomeTexSoft=null;
function _biomeTexSoftCells(im){
 if(_biomeTexSoft)return _biomeTexSoft;
 _biomeTexSoft=[];
 for(let r=0;r<2;r++){_biomeTexSoft[r]=[];
  for(let v=0;v<4;v++){
   const cv=document.createElement('canvas');cv.width=cv.height=32;
   const c=cv.getContext('2d');
   c.drawImage(im,v*32,r*32,32,32,0,0,32,32);
   c.globalCompositeOperation='destination-in';
   const g=c.createRadialGradient(16,16,6,16,16,23);
   g.addColorStop(0,'rgba(255,255,255,1)');
   g.addColorStop(.72,'rgba(255,255,255,.88)');
   g.addColorStop(1,'rgba(255,255,255,.42)');
   c.fillStyle=g;c.fillRect(0,0,32,32);
   _biomeTexSoft[r][v]=cv;
  }}
 return _biomeTexSoft;
}
function _paintBiomeTex(tx,ty){
 const im=biomeTexImg();
 if(!im||!im.complete||!im.naturalWidth)return;
 let wj=0,wb=0;
 if(typeof biomeInf==='function'&&BIOMES&&BIOMES.length){
  wj=_brushSmooth((biomeInf(tx+.5,ty+.5,3)-.02)/.25);
  wb=_brushSmooth((biomeInf(tx+.5,ty+.5,4)-.02)/.25);
 }
 const aJ=.55*wj,aP=.48*Math.max(0,1-wj)+.26*wb*(1-wj);
 if(aP<.02&&aJ<.02)return;
 /* CAUSA del tile cuadrado oscuro: hsU
    devuelve hasta 1 exacto (/1023), así que (hsU*4)|0 podía dar 4 y
    la variante 4 no existe: ese tile quedaba sin textura Pixelbolt,
    solo la base oscura, como un cuadrado pegado entre vecinos
    texturizados (~1 de cada 1024 tiles). Se topa a 3. */
 const v=Math.min(3,(hsU(tx,ty,161216)*4)|0),fx=hsU(tx,ty,161217)>.5?-1:1,fy=hsU(tx,ty,161218)>.5?-1:1;
 const x=tx*T,y=ty*T,soft=_biomeTexSoftCells(im);
 /* Lineas repetidas: la textura iba
    centrada exacta en cada tile de 32 px y los centros plenos se
    alineaban en filas horizontales. Ahora cada tile la desplaza
    (hash +-9 px) y la escala (36-48 px): ningun centro queda en
    fila con el vecino y la banda desaparece. */
 const jx=(hsU(tx,ty,161219)-.5)*14,jy=(hsU(tx,ty,161220)-.5)*14;
 const ts=34+hsU(tx,ty,161221)*10;
 mc.save();mc.imageSmoothingEnabled=false;
 mc.translate(x+16+jx,y+16+jy);mc.scale(fx,fy);
 if(aP>=.02){mc.globalAlpha=Math.min(.52,aP);mc.drawImage(soft[0][v],-ts/2,-ts/2,ts,ts)}
 if(aJ>=.02){mc.globalAlpha=Math.min(.6,aJ);mc.drawImage(soft[1][v],-ts/2,-ts/2,ts,ts)}
 mc.restore();mc.globalAlpha=1;
}
function paintGrassBase(tx,ty){
 /* Lejos de la Zona radiactiva su influencia es 0 en todo el tile:
    no calcularla celda a celda (mismo color exacto). */
 let skipRad=true;
 if(MAPN>600)for(const b of BIOMES)if(b.id===7){
  const dx=tx+.5-b.cx,dy=ty+.5-b.cy;
  if(dx*dx+dy*dy<=(b.r+2)*(b.r+2))skipRad=false;
 }
 _paintBaseCells(tx,ty,(px,py)=>grassRGBAtPx(px,py,skipRad));
 _paintBiomeTex(tx,ty)}
function grassBaseCol(tx,ty){return grassColAtPx(tx*T+16,ty*T+16)}
function _grassBaseColTile(tx,ty){const bm=BM?BM[ty*MW+tx]:0;
 const pal=_GRASS_PAL[bm]||_GRASS_PAL[0];
 const ps=201+(worldProfile?worldProfile.paletteShift*17:0);
 const v=Math.max(0,Math.min(.999,vnoise(tx/5.5,ty/5.5,ps)*.94+hs(tx,ty,ps)*.06))*3;
 const i=Math.min(2,v|0);let col=_lerpRGB(pal[i],pal[i+1],v-i);
 if(bm!==7&&typeof radInfAt==='function'){const ri=radInfAt(tx,ty);
  if(ri>.04){const f=Math.min(.58,ri*.85),dry=[106,106,58];
   col=[Math.round(col[0]+(dry[0]-col[0])*f),Math.round(col[1]+(dry[1]-col[1])*f),Math.round(col[2]+(dry[2]-col[2])*f)]}}
 return 'rgb('+col[0]+','+col[1]+','+col[2]+')'}
/* Suelo seco continuo (2026-12-15): radiactivo, desierto, pantano,
   tierra y ruinas usan el mismo principio que la hierba. El color se
   muestrea en coordenadas del mundo, no se elige un tono sólido por
   tile; así las manchas cruzan los tiles sin cuadrados ni rectángulos.
   Solo pintura horneada en chunks: lógica y colisiones intactas. */
function drySoilRGBAt(px,py,soil){
 const P=_DRY_PAL[soil]||_DRY_PAL.dirt;
 const seed=soil==='rad'?6202:soil==='sand'?4311:soil==='swamp'?4317:4323;
 let v=vnoise(px/176,py/176,seed)*.68+vnoise(px/72,py/72,seed+1)*.32;
 if(soil==='sand'){
  /* Desierto sin lunares (2026-12-18): varios tonos de arena en
     transicion suave continua, con crestas de duna anchas que el
     ruido tuerce para que no se lean lineas ni circulos, y un grano
     fino de arenita de otro tono, no interactuable. Todo muestreado
     en coordenadas del mundo y horneado en el chunk. */
  const cresta=Math.sin((px*.62+py)/118+vnoise(px/260,py/260,seed+7)*5.2)*.5+.5;
  const _gh=Math.sin(px*12.9898+py*78.233)*43758.5453,grano=_gh-Math.floor(_gh);
  v=vnoise(px/340,py/340,seed)*.45+cresta*.55+(grano-.5)*.05;
 }
 if(soil==='rad')v=vnoise(px/192,py/192,seed)*.76+vnoise(px/80,py/80,seed+1)*.24;
 v=Math.max(0,Math.min(.999,v))*3;
 const i=Math.min(2,v|0);let col=_lerpRGB(P[i],P[i+1],v-i);
 if(soil==='rad'){
  const olive=Math.max(0,Math.min(1,(vnoise(px/128,py/128,6211)-.52)*1.7))*.22;
  if(olive>.01){const dry=[126,124,62];
   col=[Math.round(col[0]+(dry[0]-col[0])*olive),Math.round(col[1]+(dry[1]-col[1])*olive),Math.round(col[2]+(dry[2]-col[2])*olive)]}}
 return col}
function drySoilColAt(px,py,soil){const c=drySoilRGBAt(px,py,soil);return 'rgb('+c[0]+','+c[1]+','+c[2]+')'}
function paintDryGroundBase(tx,ty,soil){_paintBaseCells(tx,ty,(px,py)=>drySoilRGBAt(px,py,soil))}
/* Color del suelo interior en un punto, CONTINUO (2026-12-16, captura
   image-2d87b4be): antes el ecotono y la orilla elegían el suelo por
   el tile que contenía el píxel y umbrales de influencia (.015/.03);
   al cruzar una fila/columna de tiles el color saltaba de hierba a
   arena (o a radiactivo/pantano) y salía el segmento recto y el
   pedacito de otro bioma en la playa. Ahora los suelos se mezclan
   con pesos continuos: influencia de bioma en el punto + familia de
   los 4 centros de tile vecinos en bilineal suavizado. Ningún borde
   de tile puede crear un salto de color. */
function interiorSoilRGBAt(px,py){
 let wRad=0,wSwamp=0,wSand=0,wDirt=0;
 if(typeof biomeInf==='function'&&BIOMES&&BIOMES.length){
  wRad=_brushSmooth((biomeInf(px/T,py/T,7)-.01)/.30);
  wSwamp=_brushSmooth((biomeInf(px/T,py/T,5)-.01)/.30);
  wSand=_brushSmooth((biomeInf(px/T,py/T,1)-.01)/.30);
 }
 if(BM&&typeof M!=='undefined'&&M){
  const gx=px/T-.5,gy=py/T-.5,x0=Math.floor(gx),y0=Math.floor(gy);
  let fx=gx-x0,fy=gy-y0;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);
  const corner=(ax,ay,w)=>{
   if(w<=0||ax<0||ay<0||ax>=MW||ay>=MH||!M[ay])return;
   const bm=BM[ay*MW+ax],t=M[ay][ax];
   if(bm===7||t===127||t===128)wRad=Math.max(wRad,w);
   else if(bm===5||t===41)wSwamp=Math.max(wSwamp,w);
   else if(bm===1||t===32)wSand=Math.max(wSand,w);
   else if(bm===6||t===13)wDirt=Math.max(wDirt,w);
  };
  corner(x0,y0,.62*(1-fx)*(1-fy));corner(x0+1,y0,.62*fx*(1-fy));
  corner(x0,y0+1,.62*(1-fx)*fy);corner(x0+1,y0+1,.62*fx*fy);
 }
 const wGrass=Math.max(0,1-wRad-wSwamp-wSand-wDirt);
 const ws=wGrass+wRad+wSwamp+wSand+wDirt||1;
 let r=0,g=0,b=0;
 const add=(c,w)=>{if(w>.005){r+=c[0]*w;g+=c[1]*w;b+=c[2]*w}};
 add(grassRGBAtPx(px,py),wGrass);
 if(wRad>.005)add(drySoilRGBAt(px,py,'rad'),wRad);
 if(wSwamp>.005)add(drySoilRGBAt(px,py,'swamp'),wSwamp);
 if(wSand>.005)add(drySoilRGBAt(px,py,'sand'),wSand);
 if(wDirt>.005)add(drySoilRGBAt(px,py,'dirt'),wDirt);
 return[Math.round(r/ws),Math.round(g/ws),Math.round(b/ws)];
}
/* --- BIOMAS A NIVEL SUPERIOR (v2026-11-23e) --- */
/* BIOMES, LAKE, BM y biomeAt vivían dentro de buildMap; ahora son de
   nivel superior para que findBiomeSpawn (pantalla de bioma) pueda
   buscar una baldosa dentro de cada bioma con cualquier semilla.
   0 pradera, 1 desierto, 2 ciudad, 3 jungla, 4 bosque, 5 pantano. */
let BIOMES=[{id:1,cx:150,cy:130,r:110},{id:4,cx:320,cy:110,r:120},{id:3,cx:130,cy:320,r:110},{id:4,cx:320,cy:320,r:115},{id:5,cx:480,cy:250,r:100}];
let LAKE={cx:316,cy:336,rx:45,ry:30};
/* Centros escalados al tamaño del mapa; en 850 la semilla los mueve un
   poco dentro de su región (±24 tiles) y añade la Zona radiactiva (7)
   en el centro-este, entre pradera y pantano. En 600 quedan exactos. */
function setupBiomes(){
 const K=MAPK;
 /* Ubicaciones MANUALES exactas (2026-12-16): ningún centro se mueve
    con la semilla. El lago va tierra adentro (316,336 en escala 600; la bahía sureste llegaba al borde anterior):
    antes (450,400) nacía pegado a la costa sureste y su agua azul
    claro se metía en la playa contigua al mar. */
 if(MAPN<=600){ /* partida vieja 600: centros y lago EXACTOS de antes */
  const J=(n)=>Math.round((hsU(contentSeed%100000,n,4242)-.5)*0); /* en 600 nunca hubo jitter */
  BIOMES=[{id:1,cx:150,cy:130,r:110},{id:4,cx:320,cy:110,r:120},
   {id:3,cx:130,cy:320,r:110},{id:4,cx:320,cy:320,r:115},
   {id:5,cx:480,cy:250,r:100}];
  LAKE={cx:450,cy:400,rx:45,ry:30};
 }else{
  BIOMES=[{id:1,cx:150*K,cy:130*K,r:94*K},{id:4,cx:320*K,cy:110*K,r:120*K},
   {id:3,cx:130*K,cy:320*K,r:110*K},{id:4,cx:320*K,cy:320*K,r:115*K},
   {id:5,cx:480*K,cy:250*K,r:100*K},{id:7,cx:432*K,cy:318*K,r:64*K}];
  LAKE={cx:Math.round(316*K),cy:Math.round(336*K),rx:45*K,ry:30*K};
 }
 BIOMES.forEach(b=>{b.cx=Math.round(b.cx);b.cy=Math.round(b.cy)});
}
/* --- LAGO, ARROYO Y POZAS: FORMAS SUAVES POR ÁNGULO (v2026-11-24b) --- */
/* Como la costa del mar (islandR/coastPath): el agua se define por una
   forma suave, NO por baldosas. El radio según el ángulo polar es una
   elipse + suma de senos con fases fijas: irregular y asimétrica, sin
   esquinas cuadradas. La MISMA función genera las baldosas de agua y
   el path del borde, así que el borde sigue exactamente la forma del
   agua. Determinista por semilla: el lago usa fases fijas y las pozas
   derivan sus fases de hs() (nunca rnd() en la forma ni en el pintado:
   un rnd() aquí desplazaría el flujo de rnd() y cambiaría la ciudad,
   que se genera después). */
const lakeW=[[2,.10,0.7],[3,.07,2.1],[5,.05,4.0]];
const lakeWobMax=1+lakeW[0][1]+lakeW[1][1]+lakeW[2][1];
function lakeWob(a){let w=1;for(const q of lakeW)w+=q[1]*Math.sin(q[0]*a+q[2]);return w}
/* Radio del lago en px, ángulo polar a (como islandR). */
function lakeR(a){const c=Math.cos(a),s=Math.sin(a);return lakeWob(a)/Math.sqrt((c*c)/(LAKE.rx*LAKE.rx*T*T)+(s*s)/(LAKE.ry*LAKE.ry*T*T))}
/* Path suave del lago, desplazado `off` px hacia fuera por el rayo
   (como coastPath). Las tres funciones TRAZAN en el path actual, sin
   beginPath: el que llama lo hace antes, así se pueden combinar
   varios subpaths en un solo clip (p. ej. rectángulo menos lago). */
function lakePath(c,off){const N=128,pts=[];for(let i=0;i<N;i++){const a=i/N*6.283185307,r=lakeR(a)+off;pts.push([LAKE.cx*T+Math.cos(a)*r,LAKE.cy*T+Math.sin(a)*r])}smoothClosedPath(c,pts)}
/* ¿El centro de la baldosa (tx,ty) queda dentro de la forma del lago?
   Es el mismo test que genera las baldosas 43 del lago. El ángulo es el
   POLAR (atan2 de dx,dy en px), igual que lakePath/lakeR: con el ángulo
   elíptico (dx/rx,dy/ry) el wobble se evaluaba en otro ángulo y la forma
   de M discrepaba del path hasta ~100 px (anillo tapado en el NE). */
function lakeIn(tx,ty){const dx=(tx+0.5-LAKE.cx)*T,dy=(ty+0.5-LAKE.cy)*T;return Math.hypot(dx,dy)<lakeR(Math.atan2(dy,dx))}
/* Pozas moradas del pantano: {cx,cy,r,w} en baldosas (centro en
   coordenadas de baldosa, w como lakeW). Se rellenan en buildMap. */
let swampPools=[];
function poolWob(p,a){let w=1;for(const q of p.w)w+=q[1]*Math.sin(q[0]*a+q[2]);return w}
function poolR(p,a){return poolWob(p,a)*p.r*T}
function poolPath(c,p,off){const N=72,pts=[];for(let i=0;i<N;i++){const a=i/N*6.283185307,r=poolR(p,a)+off;pts.push([p.cx*T+Math.cos(a)*r,p.cy*T+Math.sin(a)*r])}smoothClosedPath(c,pts)}
function poolIn(p,tx,ty){const dx=(tx+0.5-p.cx)/p.r,dy=(ty+0.5-p.cy)/p.r;return Math.hypot(dx,dy)<poolWob(p,Math.atan2(dy,dx))}
/* Arroyo: filas de baldosas 43 [y,x0,x1] (se rellenan en buildMap).
   streamPoly traza la banda suave que las cubre: bordes izquierdo y
   derecho por fila, suavizados con media móvil de 3 y ensanchados
   MARGEN baldosa para que ninguna baldosa de agua quede fuera; `off`
   ensancha la banda (anillo de arena). La banda se prolonga MARGEN
   por arriba (manantial) y por abajo (desembocadura en el lago). */
let streamRows=[];
const STREAM_MARGIN=0.7;
/* Bordes del arroyo en px [lx,rx] por fila: centro suavizado,
   ancho variable y ondulación fuerte por orilla (2026-12-16,
   la captura que revisé: con ondulación débil el arroyo vertical
   salía como dos líneas rectas paralelas y bloques en escalón).
   La misma forma manda en agua, recorte de tiles y mini plantas. */
function streamEdges(off){
 const n=streamRows.length,m=STREAM_MARGIN*T+(off||0);
 let lx=[],rx=[];
 for(let i=0;i<n;i++){const r=streamRows[i];lx.push(r[1]*T-m);rx.push((r[2]+1)*T+m)}
 const smooth=a=>{for(let pass=0;pass<3;pass++){const b=a.slice();
   for(let i=0;i<a.length;i++){let sum=0,cnt=0;
    for(let k=-2;k<=2;k++){const j=Math.max(0,Math.min(a.length-1,i+k));sum+=a[j];cnt++}
    b[i]=sum/cnt}a=b}return a};
 lx=smooth(lx);rx=smooth(rx);
 const wl=i=>(vnoise(i/8.5,3,3350)-.5)*34+(vnoise(i/3.1,7,3351)-.5)*15;
 const wr=i=>(vnoise(i/8.5,11,3352)-.5)*34+(vnoise(i/3.1,13,3353)-.5)*15;
 const wid=i=>(vnoise(i/7.5,17,3354)-.5)*16;
 for(let i=0;i<n;i++){lx[i]+=wl(i)-wid(i);rx[i]+=wr(i)+wid(i)}
 return[lx,rx];
}
function streamPoly(c,off){
 const n=streamRows.length;if(!n)return;
 const m=STREAM_MARGIN*T+off;
 const[lx,rx]=streamEdges(off);
 const y0=streamRows[0][0]*T-m,y1=(streamRows[n-1][0]+1)*T+m;
 const pts=[[lx[0],y0]];
 for(let i=0;i<n;i++)pts.push([lx[i],(streamRows[i][0]+.5)*T]);
 pts.push([lx[n-1],y1],[rx[n-1],y1]);
 for(let i=n-1;i>=0;i--)pts.push([rx[i],(streamRows[i][0]+.5)*T]);
 pts.push([rx[0],y0]);
 smoothClosedPath(c,pts);
}
/* ¿La baldosa (tx,ty) está pegada a la orilla del lago / del arroyo /
   de una poza? Se usa en paintTileDraw para recortar las baldosas de
   tierra a FUERA de la forma suave (con su anillo): ningún cuadrado
   de hierba o pantano tapa el borde ni muerde el agua. El test es
   barato: primero la caja, luego la distancia al contorno. */
function lakeNear(tx,ty){
 if(tx<LAKE.cx-LAKE.rx*lakeWobMax-3||tx>LAKE.cx+LAKE.rx*lakeWobMax+3||ty<LAKE.cy-LAKE.ry*lakeWobMax-3||ty>LAKE.cy+LAKE.ry*lakeWobMax+3)return false;
 const dx=(tx+0.5-LAKE.cx)*T,dy=(ty+0.5-LAKE.cy)*T;
 return Math.hypot(dx,dy)<lakeR(Math.atan2(dy,dx))+96}
function streamNear(tx,ty){
 if(!streamRows.length)return false;
 const y0=streamRows[0][0];
 for(let j=Math.max(0,ty-1-y0);j<=Math.min(streamRows.length-1,ty+1-y0);j++){const r=streamRows[j];if(tx>=r[1]-2&&tx<=r[2]+2)return true}
 return false}
/* --- RÍO COMO FORMA SUAVE ---
   Como el mar y el lago: el río es UNA masa continua con curvas, no
   baldosas sueltas. La línea central y el ancho varían con senos de
   fases por semilla (asimétrico: la orilla norte y la sur no se
   espejan). La MISMA forma genera las baldosas 37 (riverIn) y dibuja
   el agua (riverPoly), así el borde sigue exactamente el agua. */
const RIVER_BANK_W=13;
function riverCenterY(px){const t=(px/T-45*MAPK)/(185*MAPK);return (300*MAPK+Math.sin(t*3.1+terrainSeed%7)*22*MAPK+Math.sin(t*7.3+terrainSeed%11)*8*MAPK+Math.sin(t*13.7+terrainSeed%5)*3*MAPK)*T}
function riverHalfW(px){const t=(px/T-45*MAPK)/(185*MAPK);return 34+10*Math.sin(t*4.3+terrainSeed%9)+6*Math.sin(t*9.1+terrainSeed%3)}
function riverTop(px){const t=(px/T-45*MAPK)/(185*MAPK);return riverCenterY(px)-riverHalfW(px)*(1+0.25*Math.sin(t*6.1+terrainSeed%4))}
function riverBot(px){const t=(px/T-45*MAPK)/(185*MAPK);return riverCenterY(px)+riverHalfW(px)*(1-0.25*Math.sin(t*5.3+terrainSeed%6))}
function riverY(x){return Math.round(riverCenterY(x*T)/T)}
/* Baldosa del río: la banda de agua toca el rectángulo de la baldosa
   (no solo su centro), para que la cadena sea continua y ninguna
   baldosa pisada tenga agua dibujada encima. */
function riverIn(tx,ty){const px=(tx+.5)*T;return px>=24*MAPK*T&&px<=234*MAPK*T&&(ty+1)*T>riverTop(px)&&ty*T<riverBot(px)}
function riverNear(tx,ty){const px=(tx+.5)*T,py=(ty+.5)*T;return px>=20*MAPK*T&&px<=240*MAPK*T&&Math.abs(py-riverCenterY(px))<riverHalfW(px)+72}
/* Traza el contorno del río en el path actual (sin beginPath), con el
   extremo este redondeado (nacimiento en la jungla) y el oeste abierto
   hacia el mar. `off` ensancha el contorno (orilla). */
function riverPoly(c,off){
 const x0=22*MAPK*T,x1=234*MAPK*T,step=14,pts=[];
 for(let px=x0;px<=x1;px+=step)pts.push([px,riverTop(px)-off]);
 const cy1=riverCenterY(x1),r1=riverHalfW(x1)+off;
 for(let a=-Math.PI/2;a<=Math.PI/2;a+=Math.PI/14)pts.push([x1+Math.cos(a)*r1*.7,cy1+Math.sin(a)*r1]);
 for(let px=x1;px>=x0;px-=step)pts.push([px,riverBot(px)+off]);
 smoothClosedPath(c,pts);
}
/* ¿El punto (px,py) cae dentro de la forma suave de algún agua
   dulce? Test por píxel (2026-12-16, la captura que revisé): el
   ecotono de costa solo saltaba tiles de agua y el centro del tile
   en lago/río/poza, pero NO el arroyo; pintaba arena/oliva sobre la
   forma del arroyo en celdas de tile de arena y el agua quedaba
   cortada en bloques cuadrados en escalón junto a la playa. */
function waterShapeAtPx(px,py){
 const dx=px-LAKE.cx*T,dy=py-LAKE.cy*T;
 if(Math.hypot(dx,dy)<lakeR(Math.atan2(dy,dx)))return true;
 if(px>=22*MAPK*T&&px<=234*MAPK*T&&py>riverTop(px)&&py<riverBot(px))return true;
 if(streamRows.length){
  const j=Math.floor(py/T)-streamRows[0][0];
  for(let jj=j-1;jj<=j+1;jj++){
   if(jj<0||jj>=streamRows.length)continue;
   const r=streamRows[jj];
   if(px>=r[1]*T-52&&px<(r[2]+1)*T+52&&py>=(r[0]-1.2)*T&&py<(r[0]+2.2)*T)return true; /* margen+ondulación completos: si el test es más angosto que la forma, el ecotono pinta encima en escalones de tile */
  }
 }
 for(const p of swampPools){
  const ddx=(px/T-p.cx)/p.r,ddy=(py/T-p.cy)/p.r;
  if(Math.abs(ddx)<1.6&&Math.abs(ddy)<1.6&&Math.hypot(ddx,ddy)<poolWob(p,Math.atan2(ddy,ddx)))return true;
 }
 return false;
}
function poolsNear(tx,ty){
 const out=[];
 for(const p of swampPools){
  const pw=1+p.w[0][1]+p.w[1][1];
  if(tx<p.cx-p.r*pw-3||tx>p.cx+p.r*pw+3||ty<p.cy-p.r*pw-3||ty>p.cy+p.r*pw+3)continue;
  const dx=(tx+0.5-p.cx)/p.r,dy=(ty+0.5-p.cy)/p.r;
  if(Math.hypot(dx,dy)<poolWob(p,Math.atan2(dy,dx))+0.8)out.push(p)}
 return out}
let BM=null;
/* Corrección 2026-11-30: el ruido por baldosa de
   hs salpicaba arena de desierto en mosaico sobre la hierba, también
   fuera del radio del bioma. Ahora el ruido es suave (vnoise, manchas
   orgánicas) y un bioma solo influye dentro de su radio: los bordes
   quedan curvos y continuos, sin motas de otro bioma. */
const biomeAt=(x,y)=>{let best=0,bv=0;for(const b of BIOMES){const d=Math.hypot(x-b.cx,y-b.cy);const base=Math.max(0,1-d/b.r);if(base<=0)continue;const inf=base+(vnoise(x/6,y/6,777+b.id)-0.5)*0.35*Math.min(1,base*2);if(inf>bv){bv=inf;best=b.id}}return bv>0.05?best:0};
function biomeInf(x,y,id){let bv=0;for(const b of BIOMES){if(b.id!==id)continue;
 const dx=x-b.cx,dy=y-b.cy;if(dx*dx+dy*dy>=b.r*b.r)continue; /* fuera del radio: influencia 0 exacta, sin hypot por celda */
 const d=Math.sqrt(dx*dx+dy*dy),base=Math.max(0,1-d/b.r);if(base<=0)continue;
 const inf=base+(vnoise(x/6,y/6,777+b.id)-0.5)*0.35*Math.min(1,base*2);
 if(inf>bv)bv=inf}return Math.max(0,bv)}
function radInfAt(x,y){return MAPN>600?biomeInf(x,y,7):0}
/* findBiomeSpawn(id): baldosa de aparición dentro de un bioma, para la
   pantalla de selección de bioma (newGame(seed,biome) la usa).
   'playa' devuelve el spawn actual; los demás, una baldosa BUSCADA
   (no un punto fijo): caminable (WALK_T), sin bloqueo en las 4 esquinas
   del jugador (como blk, sin usar P) y con un área 3x3 caminable
   alrededor. 'lago' devuelve una baldosa caminable de orilla adyacente
   a agua 43 (su 3x3 puede incluir agua: la orilla bordea el lago por
   definición, así que se exigen >=6 tiles caminables en el 3x3 y el
   resto agua 43). Si no encuentra nada, null (el que llama usa la
   playa como respaldo). Determinista por semilla (sin rnd()). */
function findBiomeSpawn(id,seedOverride){
 if(id==='playa')return[spawnTX,spawnTY];
 if(!BM||!M.length)return null;
 const bid={desierto:1,jungla:3,bosque:4,pantano:5}[id]||0;
 const isLake=id==='lago';
 if(!isLake&&!bid)return null;
 const _cont=t=>[4,5,6,7,9,10,17,18,21,22,23,30,31,33,42].includes(t);
 const _walk=t=>WALK_T.includes(t)||(seedOverride!==undefined&&_cont(t));
 const clear3=(tx,ty)=>{for(let j=ty-1;j<=ty+1;j++)for(let i=tx-1;i<=tx+1;i++){if(!M[j]||!_walk(M[j][i]))return false}return true};
 const clear3Lake=(tx,ty)=>{let w=0;for(let j=ty-1;j<=ty+1;j++)for(let i=tx-1;i<=tx+1;i++){const t=M[j]&&M[j][i];if(WALK_T.includes(t))w++;else if(t!==43)return false}return w>=6};
 const unblocked=(tx,ty)=>{if(seedOverride!==undefined)return true;const cx=tx*T+16,cy=ty*T+16;return!sol(cx-6,cy-5)&&!sol(cx+6,cy-5)&&!sol(cx-6,cy+2)&&!sol(cx+6,cy+2)};
 const ok=(tx,ty)=>{
  if(tx<1||ty<1||tx>=MW-1||ty>=MH-1)return false;
  if(!_walk(M[ty][tx]))return false;
  if(isLake){
   if(tx<LAKE.cx-LAKE.rx-6||tx>LAKE.cx+LAKE.rx+6||ty<LAKE.cy-LAKE.ry-6||ty>LAKE.cy+LAKE.ry+6)return false;
   let shore=false;for(const d of [[1,0],[-1,0],[0,1],[0,-1]])if(M[ty+d[1]]&&M[ty+d[1]][tx+d[0]]===43)shore=true;
   if(!shore)return false;
   return clear3Lake(tx,ty)&&unblocked(tx,ty);
  }
  if(BM[ty*MW+tx]!==bid)return false;
  /* Dentro del bioma de verdad, no en una mota de ruido de BM lejos
     del centro: a menos de un radio del centro del bioma. La ciudad,
     además, dentro de la zona construida (x200-450, y50-200). */
  if(!BIOMES.some(q=>q.id===bid&&Math.hypot(tx-q.cx,ty-q.cy)<=q.r))return false;
  /* Y ningún otro bioma aparece dentro de la zona construida: la
     ciudad ampliada (v2026-11-24b rev) se mete en la influencia del
     desierto por el oeste y del pantano por el sureste, y sin esto el
     spawn del desierto caía en una calle de hormigón (semillas 1 y 7:
     (219,153) y (200,138), ambas en 44). */
  return clear3(tx,ty)&&unblocked(tx,ty)};
 const found=[];
 for(let y=1;y<MH-1;y++)for(let x=1;x<MW-1;x++)if(ok(x,y))found.push([x,y]);
 if(!found.length)return null;
 return found[(((seedOverride===undefined?contentSeed:seedOverride)*2654435761)>>>0)%found.length];
}
/* --- ORIENTACIÓN DE EDIFICIOS (rediseño v2026-11-24b RED2) --- */
/* `M` es una rejilla de enteros y no cabe la orientación, así que va en
   mapas paralelos claveados por el ancla (esquina superior-izquierda)
   del edificio: facing ('N','S','E','W': el lado al que mira la
   fachada), pisos forzados (casas bajas: 2) y negocio forzado (kiosco
   de gasolinera, supermercado). Se rellenan en buildMap al colocar
   cada edificio y se VACÍAN al empezar cada buildMap (si no, una
   semilla heredaría la orientación de la anterior). `cityBlocks`
   expone las manzanas (tipo e interior) para medir y verificar. */
let bFacing=new Map(),bFloors=new Map(),bShop=new Map(),cityBlocks=[];
/* buildingInfo(ax,ay): variante visual de un edificio desde su ancla
   (esquina superior-izquierda): pisos 2-5, destruido, negocio, color,
   techo, huella (ancho/alto en tiles) y facing (el lado al que mira).
   La usan paintObject(36) y las pruebas, para que el dibujo y la
   medida digan lo mismo. Si el ancla no está en los mapas (edificio
   recortado por el reparador de bolsillos), facing='S' y los pisos y
   el negocio salen del hash, como antes. */
function buildingInfo(ax,ay){
 let bw=0;while(M[ay]&&M[ay][ax+bw]===36)bw++;
 let bh=0;while(M[ay+bh]&&M[ay+bh][ax]===36)bh++;
 const fr=hs(ax,ay,73);
 const key=ax+','+ay;
 const forced=bFloors.has(key);
 const floors=forced?bFloors.get(key):(fr<0.12?2:fr<0.38?3:fr<0.7?4:5);
 const ruined=hs(ax,ay,74)>0.62;
 const shop=bShop.has(key)?bShop.get(key):(forced?false:(!ruined&&hs(ax,ay,75)>0.72));
 return{bw,bh,floors,ruined,shop,facing:bFacing.has(key)?bFacing.get(key):'S',
  wall:['#8a8a82','#9a5a3a','#b08a4a','#5a6a7a','#6a7a5a','#a06a5a','#7a7a72'][(hs(ax,ay,71)*7)|0],
  roof:['#5a5a55','#6a4a35','#4a4a48'][(hs(ax,ay,72)*3)|0],
  roofKind:(hs(ax,ay,76)*3)|0,
  signCol:['#c02828','#2a6fb4','#d9b13b','#2c6a3a','#7a3a8a'][(hs(ax,ay,77)*5)|0]};
}
/* --- CALLES Y SUELOS (v2026-11-23d) --- */
/* Un tile es "calzada" si forma parte de la calle: asfalto, losa o
   escombro sobre asfalto, coche, furgoneta, camión, autobús o taxi
   (los vehículos van sobre asfalto y no deben cortar la racha de la
   calle). El semáforo (34) NO cuenta: está sobre la acera, y si
   contara alargaría la racha de la calle y la línea central daría un
   salto en esa columna. */
const isRoadT=t=>t===11||t===12||t===14||t===15||t===16||t===61||t===62||t===63||(t>=66&&t<=72)||t===77;
/* Manzanas piloto del kit modular: solo unas pocas manzanas de la
   ciudad llevan el arte nuevo (edificios con más detalle, vehículos
   y objetos cenitales). El resto de la ciudad queda como estaba. */
function inPilotBlock(x,y){for(const b of cityBlocks)if(b.pilot&&x>=b.x0&&x<=b.x1&&y>=b.y0&&y<=b.y1)return true;return false}
function pilotBlockType(x,y){for(const b of cityBlocks)if(b.pilot&&x>=b.x0&&x<=b.x1&&y>=b.y0&&y<=b.y1)return b.type;return null}
/* Longitud de la racha de calzada que pasa por (tx,ty) en cada eje
   (con tope de 40 por lado: basta para distinguir una calle larga
   de su propio ancho, sin recorrer la calle entera). */
function roadRun(tx,ty){
 let h=1,v=1;
 for(let k=1;k<=40&&isRoadT(M[ty][tx-k]);k++)h++;
 for(let k=1;k<=40&&isRoadT(M[ty][tx+k]);k++)h++;
 for(let k=1;k<=40&&M[ty-k]&&isRoadT(M[ty-k][tx]);k++)v++;
 for(let k=1;k<=40&&M[ty+k]&&isRoadT(M[ty+k][tx]);k++)v++;
 return[h,v];
}
/* Orientación de la calle que pasa por (tx,ty): 'H' si va de oriente
   a occidente, 'V' si va de sur a norte, null si es un cruce (ambas
   rachas largas) o si no hay calle. Una calle horizontal tiene una
   racha horizontal larga y una vertical de solo 2-3 tiles (su ancho). */
function streetOrient(tx,ty){
 if(!M[ty]||!isRoadT(M[ty][tx]))return null;
 const r=roadRun(tx,ty);
 if(r[0]>r[1]+2)return 'H';
 if(r[1]>r[0]+2)return 'V';
 return null;
}
/* Suelo que corresponde a cada tile de objeto: el objeto se asienta
   sobre el suelo DE SU BIOMA, nunca sobre hierba prestada. Devuelve
   'grass' | 'sand' | 'swamp' | 'concrete' | 'asphalt' | 'dirt'. */
/* Playa profunda segun el campo firmado: lejos del frente de bioma
   el suelo restaurado es playa 20, nunca arena de desierto 32 ni
   pantano 41 sueltos junto al agua (una palmera quitada por caer en
   la forma suave del agua dejaba ese cuadrado amarillo colado). */
function enPlayaProfunda(tx,ty){return MAPN>600&&coastField&&coastSandField&&coastField[ty*MW+tx]<coastSandField[ty*MW+tx]-1.5}
function sueloRestaurado(x,y){if(enPlayaProfunda(x,y))return 20;
 const soil=groundSoil(x,y);return soil==='sand'?32:soil==='swamp'?41:0}
function groundSoil(tx,ty){
 const t=M[ty][tx];
 /* Ruinas manda: todo objeto en el bioma RUINAS (BM 6) o propio de
    ruinas se asienta sobre tierra/grava de ruinas, nunca sobre un
    cuadrado de arena de playa ni de hierba de pradera (2026-12-09).
    Esta comprobación va ANTES que la de costa, que antes ganaba y
    dejaba el tile amarillo bajo rocas y árboles de las ruinas. */
 if(BM&&BM[ty*MW+tx]===7)return 'rad';
 if(t>=127&&t<=131)return 'rad';
 if(BM&&BM[ty*MW+tx]===6)return 'dirt';
 if(t===108&&!(BM&&BM[ty*MW+tx]===6))return BM&&BM[ty*MW+tx]===1?'sand':BM&&BM[ty*MW+tx]===5?'swamp':'grass'; /* nota escondida fuera: suelo de su bioma */
 if(t===25||t===26||t===27||(t>=101&&t<=107))return 'dirt';
 if(!inCave&&MAPN<=600){const dx=tx*T+16-islandCX,dy=ty*T+16-islandCY,a=Math.atan2(dy,dx);if(Math.hypot(dx,dy)>=islandR(a)-sandW(a))return 'sand'}
 if(!inCave&&MAPN>600&&coastField&&t!==127&&t!==128&&t!==129&&coastField[ty*MW+tx]<=coastSandField[ty*MW+tx]+0.1)return 'sand';
 if(t===33||t===13)return 'sand'; /* cactus y tierra del desierto */
 if(t===42||t===100)return 'swamp'; /* árbol de pantano / manglar en poza */
 if(t===11)return 'asphalt'; /* asfalto */
 if(t===44||t===34||t===35||t===36)return 'concrete'; /* ciudad */
 if(t===45||t===46||t===47||t===51||t===52||t===53)return 'concrete'; /* vallas, farola, banca y jardinera: en la ciudad */
 if(t===64||t===65)return 'concrete'; /* cartel e hidrante: en la acera */
 if(t===60)return 'concrete'; /* montón de basura: sobre hormigón */
 if(t>=101&&t<=107)return 'dirt'; /* botín/árbol seco de ruinas: tierra/grava */
 if(BM&&BM[ty*MW+tx]===6)return 'dirt'; /* bioma RUINAS */
 if(t===58||t===59)return 'dirt'; /* huerto y tierra arada: tierra de cultivo */
 if(t===48)return 'path'; /* caminito de piedra */
 if(t===49)return 'plaza'; /* baldosa de plaza */
 if(t===50)return 'cracked'; /* baldosa agrietada */
 if(t===54){ /* alcantarilla: asfalto si está en la calle, hormigón si está en la acera */
  let rn=0;for(const d of [[1,0],[-1,0],[0,1],[0,-1]]){const n=M[ty+d[1]]&&M[ty+d[1]][tx+d[0]];if(isRoadT(n))rn++}
  return rn>0?'asphalt':'concrete'}
 if(t===55)return 'concrete'; /* charco sobre el hormigón */
 if(t===56||t===57)return 'asphalt'; /* coches quemado/volcado, en la calle */
 if(t===61||t===62||t===63)return 'asphalt'; /* camión, autobús y taxi, en la calle */
 if((t>=66&&t<=72)||t===77)return 'asphalt'; /* vehículos piloto, en la calle */
 if(t>=73&&t<=76)return 'concrete'; /* objetos piloto, en la acera */
 if(t===14||t===15)return 'asphalt'; /* coches y furgonetas, en la calle */
 if(t===12||t===16){
  /* Losa/escombro: hormigón si está rodeado de ciudad, asfalto si
     está rodeado de calle, tierra en cualquier otro sitio. */
  let rn=0,cn=0;
  for(const d of [[1,0],[-1,0],[0,1],[0,-1]]){
   const n=M[ty+d[1]]&&M[ty+d[1]][tx+d[0]];
   if(isRoadT(n))rn++;else if(n===44||n===35||n===36||n===48||n===49||n===50)cn++;
  }
  if(cn>rn)return 'concrete';
  if(rn>0)return 'asphalt';
  return 'dirt';
 }
 if(t===21||t===22||t===23||t===30||t===31||t===33||t===42||t===100){
  /* Árbol: el suelo es el de su bioma (arena en el desierto y la
     playa, pantano en el pantano), nunca un cuadrado de hierba. */
  const bm=BM?BM[ty*MW+tx]:0;
  if(bm===6)return 'dirt';
  for(let j=ty-1;j<=ty+1;j++)for(let i=tx-1;i<=tx+1;i++){const n=M[j]&&M[j][i];if(n===25||n===26||n===27||(n>=101&&n<=108)||(BM&&BM[j*MW+i]===6))return 'dirt'}
  if(bm===1)return 'sand';
  if(bm===5)return 'swamp';
  let s=0,w=0,dr=0;
  for(let j=ty-1;j<=ty+1;j++)for(let i=tx-1;i<=tx+1;i++){
   if(i===tx&&j===ty)continue;
   const n=M[j]&&M[j][i];
   if(n===20||n===32||n===33||(n===13&&BM&&BM[ty*MW+tx]===1))s++;
   else if(n===13)dr++;
   else if(n===40||n===41||n===42||n===100)w++;
  }
  if(dr>=2)return 'dirt'; /* dentro de la zona de mina: tierra */
  if(s>=2)return 'sand';
  if(w>=2)return 'swamp';
  return 'grass';
 }
 if(t===5){
  for(let j=ty-1;j<=ty+1;j++)for(let i=tx-1;i<=tx+1;i++){const n=M[j]&&M[j][i];if(n===25||n===26||n===27||(n>=101&&n<=108)||(BM&&BM[j*MW+i]===6))return 'dirt'}
  /* Roca: arena si está rodeada de desierto, pantano si está rodeada
     de pantano, hormigón si está en la ciudad, hierba en el resto
     (las rocas de pradera y bosque). */
  let s=0,w=0,c=0,dr=0;
  for(let j=ty-1;j<=ty+1;j++)for(let i=tx-1;i<=tx+1;i++){
   if(i===tx&&j===ty)continue;
   const n=M[j]&&M[j][i];
   if(n===32||n===33||(n===13&&BM&&BM[ty*MW+tx]===1))s++;
   else if(n===13)dr++;
   else if(n===41||n===42||n===40||n===100)w++;
   else if(n===44||n===35||n===36||n===48||n===49||n===50)c++;
  }
  if(dr>=2)return 'dirt';
  if(s>=2)return 'sand';
  if(w>=2)return 'swamp';
  if(c>=2)return 'concrete';
  return 'grass';
 }
 const bm0=BM?BM[ty*MW+tx]:0;
 if(bm0===1)return 'sand';
 if(bm0===5)return 'swamp';
 return 'grass';
}
function nearSand(x,y){for(let j=y-1;j<=y+1;j++)for(let i=x-1;i<=x+1;i++)if(M[j]&&M[j][i]===20)return true;return false}
/* ¿El tile está pegado a una ruina (muro, columna o estatua)? Las cajas,
   barriles y rocas NO van ahí: taponarían la puerta de una ruina y su
   interior quedaría sellado (la Ronda 15 lo prohíbe). */
function nearRuin(x,y){for(const d of [[1,0],[-1,0],[0,1],[0,-1]]){const t=M[y+d[1]]&&M[y+d[1]][x+d[0]];if(t===25||t===26||t===27||t===36)return true}return false}

/* ---------- BIOMA RUINAS (id 6, 2026-12-09) ----------
   Ruinas desoladas al sur: después de la pradera y antes de la playa,
   lejos de jungla (130,320) y pantano (480,250). Procedural por semilla
   con rng propio (hs), sin tocar el flujo rnd() del resto del mapa.
   Transición suave: la influencia cae con la distancia + ruido, y en el
   borde solo salen parches ralos de tierra/escombros sobre la pradera.
   Tiles: 101 costal de cemento, 102 bolsa de ladrillos, 103 caneca,
   104 caja fuerte (con clave), 105 maletín, 106 legado vacío, 107 árbol seco, 108 nota con clave.
   El botín se recoge SOLO con E (INTERACTABLES en data.js) y su estado
   abierto/vacío persiste en ruinLoot (guardado en save.js). */
let ruinCenter=null,ruinLoot={},ruinNotes={};
function genRuins(extraCx,extraCy){
 const _extra=extraCx!==undefined;
 if(!_extra){ruinLoot={};ruinNotes={};ruinCenter=null}
 const _jr=MAPN>600?null:mulberry32((contentSeed^0x51f15e)>>>0);const jx=_jr?Math.round((_jr()-.5)*36):0,jy=_jr?Math.round((_jr()-.5)*26):0; /* 850 centro manual exacto; 600 como antes */
 const _sc=(v)=>Math.round(v*MAPK);
 const cands=_extra?[[extraCx,extraCy]]:[[_sc(245)+jx,_sc(462)+jy],[_sc(245),_sc(462)],[_sc(215),_sc(455)],[_sc(275),_sc(470)],[_sc(230),_sc(485)],[_sc(260),_sc(440)],[_sc(200),_sc(470)],[_sc(290),_sc(455)]];
 let cx=_sc(245),cy=_sc(462),_found=false;
 for(const c of cands){
  const[x,y]=c;
  if(Math.hypot(x-130*MAPK,y-320*MAPK)<150*MAPK)continue; /* lejos de la jungla */
  if(Math.hypot(x-480*MAPK,y-250*MAPK)<210*MAPK)continue; /* lejos del pantano */
  if(Math.hypot(x-150*MAPK,y-130*MAPK)<260*MAPK)continue; /* lejos del desierto */
  if(x>190*MAPK&&x<460*MAPK&&y>40*MAPK&&y<215*MAPK)continue; /* fuera de la ciudad */
  if(Math.hypot(x-spawnTX,y-spawnTY)<58)continue;
  let land=0,tot=0;
  for(let yy=y-40;yy<=y+40;yy+=4)for(let xx=x-40;xx<=x+40;xx+=4){
   if(xx<2||yy<2||xx>=MW-2||yy>=MH-2)continue;tot++;
   const t=M[yy][xx];if(t!==19&&t!==20&&t!==37&&t!==40&&t!==43)land++}
  if(tot&&land/tot<.82)continue; /* casi todo tierra seca */
  cx=x;cy=y;_found=true;break;
 }
 if(_extra&&!_found)return;
 if(!_extra)ruinCenter=[cx,cy];
 const R=_extra?24:30;
 const nearLadder=(x,y)=>CAVES.some(c=>Math.hypot(x-c.l1[0],y-c.l1[1])<9||(c.l2&&Math.hypot(x-c.l2[0],y-c.l2[1])<9));
 const replaceable=t=>[0,1,4,5,6,7,9,10,12,13,16,17,18,21,22,23,30,31,33,42].includes(t); /* el contenido no mueve el suelo de ruinas */
 /* Suelo: núcleo de tierra/grava/losa agrietada/escombros, borde ralo. */
 for(let y=cy-R-12;y<=cy+R+12;y++)for(let x=cx-R-12;x<=cx+R+12;x++){
  if(x<2||y<2||x>=MW-2||y>=MH-2)continue;
  const d=Math.hypot(x-cx,y-cy);
  const inf=1-d/(R+12)+(vnoise(x/7,y/7,913)-.5)*.34;
  if(inf<=0)continue;
  if(nearLadder(x,y))continue;
  if(Math.hypot(x-spawnTX,y-spawnTY)<26)continue;
  const t=M[y][x];
  const h=hs(x,y,914);
  /* Huella BM fija: se decide por distancia/ruido, no por el objeto
     de contenido que haya debajo en esta semilla. */
  if((inf>.5||(inf>.16&&h<inf*.9&&vnoise(x/5,y/5,915)>.38))&&![19,20,37,39,40,43,98,100].includes(t))BM[y*MW+x]=6;
  if(!replaceable(t))continue;
  if(inf>.5){ /* núcleo: escombro (16) pocas veces, dejé
     piedritas pequeñas y pocas, no manchitas grises por todas partes */
   BM[y*MW+x]=6;
   M[y][x]=h<.42?13:h<.50?16:h<.72?12:13;
  }else if(inf>.16){ /* transición en manchas agrupadas (ruido suave):
     nada de tiles de tierra sueltos al azar sobre la pradera */
   if(h<inf*.9&&vnoise(x/5,y/5,915)>.38){BM[y*MW+x]=6;M[y][x]=h<.78?13:16}
   else if(t===21||t===22||t===23||t===30||t===31){/* árbol de contenido en la transición: suelo, sin cambiar el BM fijo */M[y][x]=h<.8?13:16}
  }else{ /* borde muy ralo sobre la pradera: solo donde la mancha de
     ruido ya viene agrupada, nunca un tile suelto (2026-12-15) */
   if(h<inf*.55&&vnoise(x/5,y/5,915)>.55)M[y][x]=h<.85?13:16;
  }
 }
 /* Decoración horneada: fragmentos de pared (25), columnas (26),
    estatua rara (27), rocas (5) y árboles secos (107), en grupitos. */
 const rng=mulberry32((terrainSeed^0x9e3779b9)>>>0);const lootRng=mulberry32((contentSeed^0x9e3779b9)>>>0);
 const coreOk=(x,y)=>x>2&&y>2&&x<MW-2&&y<MH-2&&BM[y*MW+x]===6&&[12,13,16].includes(M[y][x])&&!nearLadder(x,y);
 /* Árbol seco (107) nunca pegado a murito/columna/estatua/botín/nota
    ni a otro seco: distancia Chebyshev >= 2 (un tile libre entre
    centros), para que el sprite alto no nazca encima de las ruinas
. Vale en ambos sentidos: tampoco
    nace un prop pegado a un seco ya puesto. */
 const secoClear=(x,y)=>{for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
   const tt=M[y+j]&&M[y+j][x+i];
   if(tt===25||tt===26||tt===27||tt===107||(tt>=101&&tt<=108))return false}
  return true};
 const put=(x,y,t)=>{if(!coreOk(x,y))return false;
  if(t===107&&!secoClear(x,y))return false;
  if(t===25||t===26||t===27){/* prop nuevo: solo se aleja de secos,
     los muritos sí van pegados entre sí formando el fragmento */
   for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)
    if(M[y+j]&&M[y+j][x+i]===107)return false}
  M[y][x]=t;return true};
 for(let k=0;k<12;k++){
  const a=rng()*6.283,rr2=rng()*R*.82;
  const gx=Math.round(cx+Math.cos(a)*rr2),gy=Math.round(cy+Math.sin(a)*rr2);
  const horiz=rng()<.5,len=2+((rng()*3)|0);
  for(let i=0;i<len;i++)put(gx+(horiz?i:0),gy+(horiz?0:i),25);
  if(rng()<.75)put(gx+(horiz?len:1),gy+(horiz?1:len),26);
  if(rng()<.3)put(gx-1,gy+1,26);
  if(rng()<.16)put(gx+1,gy-1,27);
  if(rng()<.5)put(gx+(horiz?1:-1),gy+(horiz?-1:1),5);
 }
 for(let k=0;k<26;k++){ /* secos con reintentos: la distancia a los
    muritos no debe dejar las ruinas sin árboles */
  for(let g=0;g<24;g++){
   const a=rng()*6.283,rr2=6+rng()*R*.9;
   if(put(Math.round(cx+Math.cos(a)*rr2),Math.round(cy+Math.sin(a)*rr2),107))break;
  }
 }
 for(let k=0;k<18;k++){ /* rocas sueltas; ya no se siembra más escombro */
  const a=rng()*6.283,rr2=rng()*R*.92;
  put(Math.round(cx+Math.cos(a)*rr2),Math.round(cy+Math.sin(a)*rr2),rng()<.3?5:13);
 }
 /* Botín procedural: cantidades al azar al abrir (data.js). Solo se
    coloca donde haya un vecino caminable para poder usar la E. */
 const lootPlan=_extra?[[101,4],[102,4],[103,3],[105,3]]:[[101,7],[102,7],[103,6],[104,2],[105,4]]; /* maximo 2 cajas fuertes por ruinas  */
 for(const[tile,n]of lootPlan){
  let placed=0,guard=0;
  while(placed<n&&guard++<600){
   const a=lootRng()*6.283,rr2=4+lootRng()*R*.85;
   const x=Math.round(cx+Math.cos(a)*rr2),y=Math.round(cy+Math.sin(a)*rr2);
   if(!coreOk(x,y))continue;
   let adj=false;
   for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]])if(WALK_T.includes(M[y+dy][x+dx]))adj=true;
   if(!adj)continue;
   let nearLoot=false;
   for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){const tt=M[y+j]&&M[y+j][x+i];if(tt>=101&&tt<=105)nearLoot=true}
   let nearSeco=false;
   for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)if(M[y+j]&&M[y+j][x+i]===107)nearSeco=true;
   if(nearSeco)continue; /* botín tampoco pegado a un árbol seco */
   if(nearLoot)continue;
   M[y][x]=tile;placed++;
  }
 }
 /* Limpieza del bioma: nada de pradera dentro de las ruinas.
    Sin fibra ni yesca ni arcilla (nodos sembrados antes de genRuins),
    sin arbustos/flores/hierba ni árboles verdes en BM 6, y sin
    mariposas/luciérnagas de pradera sobre las ruinas. En la
    transición la fibra también se retira hasta R+4 del centro. */
 if(typeof gatherNodes!=='undefined')gatherNodes=gatherNodes.filter(n=>{
  if(n.kind!=='fibra'&&n.kind!=='yesca'&&n.kind!=='arcilla')return true;
  if(BM[n.ty*MW+n.tx]===6)return false;
  return Math.hypot(n.tx-cx,n.ty-cy)>R+4});
 for(let y=cy-R-8;y<=cy+R+8;y++)for(let x=cx-R-8;x<=cx+R+8;x++){
  if(x<2||y<2||x>=MW-2||y>=MH-2||BM[y*MW+x]!==6)continue;
  const t=M[y][x];
  if(t===0||t===6||t===7)M[y][x]=hs(x,y,915)<.88?13:16;
  else if(t===21||t===22||t===23||t===30||t===31)
   M[y][x]=13; /* verde de contenido: suelo; los secos fijos salen del rng de estructura */
 }
 if(typeof butterflies!=='undefined')butterflies=butterflies.filter(b=>BM[Math.floor(b.y/T)*MW+Math.floor(b.x/T)]!==6);
 if(typeof fireflies!=='undefined')fireflies=fireflies.filter(b=>BM[Math.floor(b.y/T)*MW+Math.floor(b.x/T)]!==6);
 /* Notas con clave (108): SOLO UNA nota dentro de las ruinas, lejos
    de su caja (al otro lado si se puede); la nota de la otra caja se
    esconde proceduralmente en OTRO bioma alcanzable (pradera/bosque/
    playa/desierto, nunca jungla/pantano/agua/ruinas). El vinculo
    nota->caja vive en ruinNotes y se regenera igual desde la semilla
    al cargar, asi la clave y el ID siempre coinciden. */
 if(!_extra)ruinNotes={};
 const safes=_extra?[]:[];for(let y=cy-R-4;y<=cy+R+4;y++)for(let x=cx-R-4;x<=cx+R+4;x++)if(M[y]&&M[y][x]===104)safes.push([x,y]);
 safes.sort((a,b)=>(a[1]-b[1])||(a[0]-b[0]));
 const noteFree=(x,y)=>x>2&&y>2&&x<MW-2&&y<MH-2&&![101,102,103,104,105,106,107,108].includes(M[y][x]);
 if(safes.length){
  const[sx,sy]=safes[0];let best=null,bs=-1;
  for(let y=cy-R-4;y<=cy+R+4;y++)for(let x=cx-R-4;x<=cx+R+4;x++){
   if(![12,13,16].includes(M[y][x])||BM[y*MW+x]!==6||!noteFree(x,y))continue;
   let nearLoot=false;
   for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const tt=M[y+j]&&M[y+j][x+i];if(tt>=101&&tt<=108)nearLoot=true}
   if(nearLoot)continue;
   const dSafe=Math.hypot(x-sx,y-sy);
   const opp=((x-cx)*(sx-cx)+(y-cy)*(sy-cy))<0?18:0;
   const score=dSafe+opp+hs(x,y,916)*4;
   if(score>bs){bs=score;best=[x,y]}}
  if(best){M[best[1]][best[0]]=108;ruinNotes[best[0]+','+best[1]]=[sx,sy]}
 }
 if(safes.length>1){
  const[sx,sy]=safes[1];let best=null,bs=-1;
  for(let g=0;g<9000;g++){
   const x=4+((lootRng()*(MW-8))|0),y=4+((lootRng()*(MH-8))|0);
   const bm=BM[y*MW+x];
   if(bm===6||bm===3||bm===5)continue;
   if(![0,1,6,7,12,13,16,32,44,48,49,50].includes(M[y][x]))continue;
   const dRuins=Math.hypot(x-cx,y-cy);
   if(dRuins<48||dRuins>260)continue;
   if(nearLadder(x,y))continue;
   let nearLoot=false;
   for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const tt=M[y+j]&&M[y+j][x+i];if(tt>=101&&tt<=108)nearLoot=true}
   if(nearLoot)continue;
   const score=hs(x,y,917)*10-(bm===1?2:0);
   if(score>bs){bs=score;best=[x,y];if(g>2500&&bs>8)break}}
  if(best){M[best[1]][best[0]]=108;ruinNotes[best[0]+','+best[1]]=[sx,sy]}
 }
 /* Red de seguridad final: ningún seco pegado (Chebyshev < 2) a
    murito/columna/estatua/botín/nota ni a otro seco, venga de la
    transición, de la limpieza o de donde sea. El que sobre se
    vuelve suelo de ruinas; los demás se quedan. */
 const _secos=[];
 for(let y=cy-R-14;y<=cy+R+14;y++)for(let x=cx-R-14;x<=cx+R+14;x++)
  if(M[y]&&M[y][x]===107)_secos.push([x,y]);
 const _kept=[];
 for(const[sx2,sy2]of _secos){
  let bad=false;
  for(let j=-1;j<=1&&!bad;j++)for(let i=-1;i<=1;i++){
   if(!i&&!j)continue;
   const tt=M[sy2+j]&&M[sy2+j][sx2+i];
   if(tt===25||tt===26||tt===27)bad=true; /* botín/nota de contenido no quitan secos fijos */
  }
  if(!bad)for(const[kx,ky]of _kept)
   if(Math.max(Math.abs(kx-sx2),Math.abs(ky-sy2))<2){bad=true;break}
  if(bad)M[sy2][sx2]=13;else _kept.push([sx2,sy2]);
 }
 /* Red de seguridad final 2: en las ruinas, bajo los
    arboles secos y los props SOLO tile de ruinas. Causas de los casos que
    quedaban: (a) el parche sin convertir junto a una escalera de cueva
    (nearLadder salta el suelo y la limpieza solo mira BM 6) dejaba arboles
    VERDES sobre hierba en pleno centro de las ruinas; (b) el bioma es
    parcheado (transicion rala), asi que un seco/prop podia quedar con
    tiles de hierba u otro bioma pegados, bajo la copa. Arreglo: ningun
    arbol verde dentro del radio R, y el 3x3 de cada seco/prop de ruinas
    se fuerza a suelo de ruinas (13/12, BM 6). No se tocan agua, escaleras
    (98), botin, nota ni otros props; a un objeto ajeno pegado (caja,
    barril) solo se le marca BM 6 para que su base pinte tierra de ruinas. */
 const _ruinOk=new Set([5,12,13,16,25,26,27,98,101,102,103,104,105,106,107,108]);
 const _toRuinGround=(x,y)=>{BM[y*MW+x]=6;M[y][x]=hs(x,y,918)<.78?13:12};
 for(let y=cy-R;y<=cy+R;y++)for(let x=cx-R;x<=cx+R;x++){
  if(x<2||y<2||x>=MW-2||y>=MH-2||Math.hypot(x-cx,y-cy)>R)continue;
  const t=M[y][x];
  if(t===21||t===22||t===23||t===30||t===31||t===33||t===42){
   M[y][x]=13; /* árbol de contenido: suelo sin expandir el BM fijo */
  }
 }
 /* 3 pasadas: al forzar el 3x3 de un prop, un prop vecino de fuera del
    radio puede quedar marcado BM 6 y su propio 3x3 tambien debe forzarse. */
 for(let _pass=0;_pass<3;_pass++){
 const _props=[];
 for(let y=cy-R-16;y<=cy+R+16;y++)for(let x=cx-R-16;x<=cx+R+16;x++){
  if(x<2||y<2||x>=MW-2||y>=MH-2)continue;
  const t=M[y][x];
  const isProp=(t===25||t===26||t===27||t===107)&&(BM[y*MW+x]===6||Math.hypot(x-cx,y-cy)<=R+12); /* botín/nota de contenido no expanden el BM */
  if(isProp)_props.push([x,y,t]);
 }
 for(const[px2,py2,pt2]of _props){
  BM[py2*MW+px2]=6;
  const _rad=pt2===107?2:1; /* seco: huella 5x5, lo que cubre su copa; prop: 3x3 */
  for(let j=-_rad;j<=_rad;j++)for(let i=-_rad;i<=_rad;i++){
   const x=px2+i,y=py2+j;
   if(x<1||y<1||x>=MW-1||y>=MH-1)continue;
   const t=M[y][x];
   if(_ruinOk.has(t)){if(t!==98)BM[y*MW+x]=6;continue}
   if(t===19||t===37||t===39||t===40||t===43||t===100)continue; /* agua: no se tapa */
   if([0,1,6,7,20,21,22,23,30,31,32,33,41,42,44,48,49,50,54,55,58,59,60].includes(t))_toRuinGround(x,y);
   else BM[y*MW+x]=6; /* objeto ajeno pegado: base de tierra de ruinas */
  }
 }
 }
 if(typeof gatherNodes!=='undefined')gatherNodes=gatherNodes.filter(n=>
  !((n.kind==='fibra'||n.kind==='yesca'||n.kind==='arcilla')&&BM[n.ty*MW+n.tx]===6));
}
/* Al cargar partida: reaplica el estado del botín de ruinas.
   Contenedores (caja 104 / maletín 105): el tile NO desaparece ni
   se convierte en 106; el estado guarda ranuras (aunque vacías),
   tipo y desbloqueo, y se puede reabrir siempre. Compatibilidad:
   partidas viejas con {empty:1} cargan con el contenedor presente,
   vacío y (si era caja) ya desbloqueado, sin rebotín.
   Botín directo (101-102) ya recogido: vuelve a suelo de ruinas.
   Caneca (103 ruinas / 73 ciudad): contenedor, nunca desaparece. */
function applyRuinLootState(){
 for(const k in ruinLoot){
  const st=ruinLoot[k];if(!st)continue;
  const p=k.split(','),x=+p[0],y=+p[1];
  const t=M[y]&&M[y][x];
  if(t===104||t===105||t===103||t===73){
   st.kind=t===104?'caja':t===105?'maletin':'caneca';st.tile=t;
   if(!Array.isArray(st.slots))st.slots=Array(9).fill(null);
   if(st.empty&&t===104)st.unlocked=1; /* caja vieja ya vaciada: no vuelve a pedir clave */
   delete st.empty;
  }else if((Array.isArray(st.slots)||st.empty)&&(st.kind==='caja'||st.kind==='maletin'||st.kind==='caneca')){
   /* Partida vieja: si la regeneracion movio el contenedor (p. ej. la
      tercera caja de antes), se restaura en su sitio con su botin:
      nunca se borra lo del jugador. La caneca ya saqueada cuando
      desaparecia reaparece vacia en su tile (103 ruinas / 73 ciudad). */
   if(!Array.isArray(st.slots))st.slots=Array(9).fill(null);
   M[y][x]=st.kind==='caja'?104:st.kind==='maletin'?105:(st.tile===73?73:103);paintTile(x,y);
   if(st.empty&&st.kind==='caja')st.unlocked=1;delete st.empty;
  }else if((t>=101&&t<=102)&&st.empty){
   M[y][x]=13;paintTile(x,y);
  }
 }
}

/* ---------- ZONA RADIACTIVA (bioma 7, 2026-12-15) ----------
   Centro-este entre pradera y pantano. Grava/tierra seca (127/128),
   charquitos radiactivos (129) con neblina amarillenta, árboles secos,
   rocas grandes con grietas (131), paredes solas parcialmente
   destruidas (130, no atravesables, sin silueta de casa) y botín
   escaso pero bueno (maletines, pocas cajas fuertes, barriles, cofres).
   La radiación del jugador vive en game.js (radTick). */
function genRadZone(){
 const b=BIOMES.find(q=>q.id===7);if(!b)return;
 const cx=Math.round(b.cx),cy=Math.round(b.cy),R=Math.round(b.r);
 radCenter=[cx,cy];radPools=[];
 const rng=mulberry32((terrainSeed^0x7ad10)>>>0);const lootRng=mulberry32((contentSeed^0x7ad10)>>>0);
 const inRad=(x,y)=>x>2&&y>2&&x<MW-2&&y<MH-2&&BM[y*MW+x]===7;
 /* Limpieza con influencia continua: en la transición se apagan los
    exóticos (palmera/platanera/bambú/jacarandá) y hacia el centro
    solo quedan árboles secos ralos o suelo radiactivo. */
 for(let y=cy-R-10;y<=cy+R+10;y++)for(let x=cx-R-10;x<=cx+R+10;x++){
  if(x<1||y<1||x>=MW-1||y>=MH-1)continue;
  const inf=radInfAt(x,y),t=M[y][x];
  if(inf>.12&&(t===21||t===30||t===31||t===33))
   M[y][x]=vnoise(x/6,y/6,6201)<.55?127:128;
  else if(inf>.42&&(t===22||t===23||t===42)&&hs(x,y,6203)>.45)
   M[y][x]=vnoise(x/6,y/6,6201)<.55?127:128;
  else if(inRad(x,y)&&(t===0||t===4||t===5||t===6||t===7||t===9||t===10||t===17||t===18||t===21||t===22||t===23||t===30||t===31||t===33||t===40||t===42||t===100))
   M[y][x]=vnoise(x/6,y/6,6202)<.55?127:128;
 }
 if(typeof gatherNodes!=='undefined')
  gatherNodes=gatherNodes.filter(n=>BM[n.ty*MW+n.tx]!==7||n.kind==='piedra'||n.kind==='paloMadera');
 const free=(x,y)=>inRad(x,y)&&(M[y][x]===127||M[y][x]===128);
 /* Charcos en pleno terreno (2026-12-15): ningún agua profunda
    (mar/río/lago/arroyo/poza) a menos de 5 tiles del borde del
    charco; antes solo se miraba que el suelo fuera radiactivo y un
    charco grande podía nacer pegado al río. */
 const _waterT=t=>t===19||t===20||t===37||t===39||t===40||t===43||t===100; /* arena incluida: charcos lejos de la playa */
 const farFromWater=(cx2,cy2,rad,margin)=>{
  const R=Math.ceil(rad+margin);
  for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){
   const x=Math.round(cx2)+i,y=Math.round(cy2)+j;
   if(x<1||y<1||x>=MW-1||y>=MH-1)continue;
   if(_waterT(M[y][x])&&Math.hypot(x+.5-cx2,y+.5-cy2)<rad+margin)return false;
  }
  return true};
 const adjWalk=(x,y)=>[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>WALK_T.includes(M[y+dy]&&M[y+dy][x+dx]));
 const put=(x,y,t)=>{if(!free(x,y))return false;M[y][x]=t;return true};
 const scatterRad=(n,t,adj,rrng)=>{const R2=rrng||rng;let c=0,g=0;while(c<n&&g++<3000){
   const a=R2()*6.283,rr2=Math.sqrt(R2())*R*.92;
   const x=Math.round(cx+Math.cos(a)*rr2),y=Math.round(cy+Math.sin(a)*rr2);
   if(adj&&!adjWalk(x,y))continue;
   if(put(x,y,t))c++}};
 /* Charcos grandes ENTEROS (forma orgánica, como lagos pequeños
    someros y pisables) + charquitos de exactamente 1 tile. La forma
    guardada manda igual en tiles 129 y en el dibujo animado. */
 const poolShape=(p,px,py)=>{
  const dx=px-p.cx,dy=py-p.cy,ca=Math.cos(-p.rot),sa=Math.sin(-p.rot);
  const lx=dx*ca-dy*sa,ly=dx*sa+dy*ca;
  const q=Math.hypot(lx/p.rx,ly/p.ry),ang=Math.atan2(ly/p.ry,lx/p.rx);
  let wob=1;for(const q2 of p.w)wob+=q2[1]*Math.sin(q2[0]*ang+q2[2]);
  return q<wob};
 let largeMade=0;
 for(let k=0;k<7;k++){
  let done=false;
  for(let g=0;g<900&&!done;g++){
   const a=rng()*6.283,rr2=Math.sqrt(rng())*R*.78;
   const px=Math.round(cx+Math.cos(a)*rr2),py=Math.round(cy+Math.sin(a)*rr2);
   const rx=1.9+rng()*1.2,ry=rx*(.68+rng()*.22);
   const cand={cx:px+.5,cy:py+.5,r:rx,rx:rx,ry:ry,rot:rng()*6.283,
    w:[[3,.07+rng()*.07,rng()*6.283],[5,.04+rng()*.05,rng()*6.283],[2,.05+rng()*.05,rng()*6.283]],
    kind:'large',seed:(rng()*1e9)|0};
   if(radPools.some(q=>Math.hypot(q.cx-cand.cx,q.cy-cand.cy)<rx+q.rx+2.5))continue;
   if(!farFromWater(cand.cx,cand.cy,Math.max(rx,ry),g<650?5:3.5))continue;
   let inside=0,okTiles=0;
   const bx=Math.ceil(rx*1.35)+1,by=Math.ceil(ry*1.35)+1;
   for(let j=-by;j<=by;j++)for(let i=-bx;i<=bx;i++){
    const x=px+i,y=py+j;
    if(poolShape(cand,x+.5,y+.5)){inside++;if(free(x,y))okTiles++}}
   if(inside<10||okTiles<inside*.9)continue;
   for(let j=-by;j<=by;j++)for(let i=-bx;i<=bx;i++){
    const x=px+i,y=py+j;
    if(free(x,y)&&poolShape(cand,x+.5,y+.5))M[y][x]=129}
   radPools.push(cand);largeMade++;done=true;
  }
 }
 let smallMade=0;
 for(let k=0;k<10;k++){
  let done=false;
  for(let g=0;g<700&&!done;g++){
   const a=rng()*6.283,rr2=Math.sqrt(rng())*R*.9;
   const x=Math.round(cx+Math.cos(a)*rr2),y=Math.round(cy+Math.sin(a)*rr2);
   if(!free(x,y))continue;
   if([[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>M[y+dy][x+dx]===129))continue;
   if(radPools.some(q=>Math.hypot(q.cx-(x+.5),q.cy-(y+.5))<(q.rx||q.r)+2))continue;
   if(!farFromWater(x+.5,y+.5,.5,g<500?4:3))continue;
   M[y][x]=129;
   radPools.push({cx:x+.5,cy:y+.5,r:.48,rx:.48,ry:.34,rot:rng()*6.283,w:[[3,.08,rng()*6.283]],kind:'small',seed:(rng()*1e9)|0});
   smallMade++;done=true;
  }
 }
 /* Paredes solas destruidas: tramos cortos con huecos, sin cerrar casa. */
 for(let k=0;k<11;k++){
  const a=rng()*6.283,rr2=Math.sqrt(rng())*R*.8;
  let x=Math.round(cx+Math.cos(a)*rr2),y=Math.round(cy+Math.sin(a)*rr2);
  const horiz=rng()<.5,len=3+((rng()*4)|0);
  for(let i=0;i<len;i++){
   if(rng()>.22)put(x,y,130); /* huecos: parcialmente destruida */
   if(horiz)x++;else y++;
   if(rng()<.18){if(horiz)y+=rng()<.5?1:-1;else x+=rng()<.5?1:-1}
  }
 }
 scatterRad(26,131);      /* rocas grandes con grietas */
 scatterRad(22,107,false,lootRng); /* árboles secos: semilla de contenido */
 scatterRad(16,5,false,lootRng); /* piedras */
 /* Botín escaso pero bueno (proporción baja en toda dificultad). */
 scatterRad(5,105,true,lootRng);  /* maletines */
 scatterRad(2,104,true,lootRng);  /* pocas cajas fuertes */
 scatterRad(6,9,true,lootRng);    /* barriles */
 scatterRad(4,10,true,lootRng);   /* cofres de metal */
 scatterRad(4,4,true,lootRng);    /* cajas de madera */
 /* Piedras y palos recogibles dentro de la zona. */
 if(typeof gatherNodes!=='undefined'){
  let c=0,g=0;
  while(c<26&&g++<2000){const a=lootRng()*6.283,rr2=Math.sqrt(lootRng())*R*.9;
   const x=Math.round(cx+Math.cos(a)*rr2),y=Math.round(cy+Math.sin(a)*rr2);
   if(!free(x,y))continue;
   if(gatherNodes.some(n=>Math.hypot(n.tx-x,n.ty-y)<3))continue;
   gatherNodes.push({tx:x,ty:y,x:x*T+16,y:y*T+20,kind:c%3?'piedra':'paloMadera',big:lootRng()<.25});c++}
 }
 if(typeof butterflies!=='undefined')butterflies=butterflies.filter(q=>BM[Math.floor(q.y/T)*MW+Math.floor(q.x/T)]!==7);
 if(typeof fireflies!=='undefined')fireflies=fireflies.filter(q=>BM[Math.floor(q.y/T)*MW+Math.floor(q.x/T)]!==7);
}
/* Limpieza SIN TILES SUELTOS de otro bioma: las fases de generación (ciudad, ruinas, radiactiva,
   búnker, mini-zonas de minas, conectividad) podían dejar un tile de
   tierra seca/tierra/arena/pantano o un BM de jungla/bosque solo en
   medio de la hierba, que se leía como cuadrado suelto. Método, no
   parche: al final de TODA la generación, todo suelo natural sin
   ningún vecino de su familia en el 3x3 vuelve al suelo que manda
   alrededor, y todo BM sin mayoría vecina vuelve a pradera. Se llama
   al cerrar buildMap y tras placeMiniMineZones. No toca objetos,
   agua, senderos agrupados ni construcciones. */
function cleanLooseGround(keepBM){
 if(!M||!BM)return;
 keepBM=keepBM||MAPN>600; /* mapa fijo: la limpieza de suelo no mueve biomas */
 /* Fase 2 optimización (2026-12-17, solo pruebas): misma salida,
    menos trabajo. Tablas de consulta en vez de includes() por tile,
    cajas envolventes antes de la trigonometría de lago/río/pozas,
    arroyo por mapa fila->rangos, «mismo vecino» primero por familia
    del tile vecino (barato) y groundSoil solo si hace falta el
    recuento, y parte BM omitida cuando keepBM la hace inútil.
    Verificado con huella idéntica de M y BM en varias semillas. */
 const NAT=new Uint8Array(256),LOOSE=new Uint8Array(256),WATER=new Uint8Array(256),COAST=new Uint8Array(256),BMOBJ=new Uint8Array(256),FAM=new Int8Array(256).fill(-1);
 for(const t of [0,6,7,13,20,32,41,127,128])NAT[t]=1;
 for(const t of [13,32,41,127,128])LOOSE[t]=1;
 for(const t of [19,37,38,39,40,43,100])WATER[t]=1;
 for(const t of [19,20,37,40,43])COAST[t]=1;
 for(const t of [0,4,5,6,7,9,10,17,18,21,22,23,30,31,33,42])BMOBJ[t]=1;
 FAM[127]=FAM[128]=0;FAM[32]=1;FAM[41]=2;FAM[13]=3; /* rad/sand/swamp/dirt */
 const FAMN=['rad','sand','swamp','dirt'];
 /* Sin huecos de tierra dentro del agua (2026-12-16, b2): fases
    posteriores al lago/arroyo/pozas/río podían dejar suelo natural
    con el centro dentro de la forma suave; se rellena con el agua de
    su cuerpo. Solo suelo natural, nunca objetos ni construcciones. */
 if(!inCave){
  const lkX0=LAKE.cx-LAKE.rx*lakeWobMax-1,lkX1=LAKE.cx+LAKE.rx*lakeWobMax+1;
  const lkY0=LAKE.cy-LAKE.ry*lakeWobMax-1,lkY1=LAKE.cy+LAKE.ry*lakeWobMax+1;
  const rvX0=24*MAPK-1,rvX1=234*MAPK,rvY0=267*MAPK-4,rvY1=333*MAPK+4;
  const poolBox=swampPools.map(p=>{let w=1;for(const q of p.w)w+=Math.abs(q[1]);
   return[p,p.cx-p.r*w-1,p.cx+p.r*w+1,p.cy-p.r*w-1,p.cy+p.r*w+1]});
  const streamByRow=new Map();
  for(const r of streamRows){const a=streamByRow.get(r[0]);if(a)a.push(r);else streamByRow.set(r[0],[r])}
  for(let y=2;y<MH-2;y++){
   const row=M[y],srow=streamByRow.get(y);
   for(let x=2;x<MW-2;x++){
    if(!NAT[row[x]])continue;
    if(x>=lkX0&&x<=lkX1&&y>=lkY0&&y<=lkY1&&lakeIn(x,y))row[x]=43;
    else if(x>=rvX0&&x<=rvX1&&y>=rvY0&&y<=rvY1&&riverIn(x,y))row[x]=37;
    else{let done=false;
     for(const pb of poolBox)if(x>=pb[1]&&x<=pb[2]&&y>=pb[3]&&y<=pb[4]&&poolIn(pb[0],x,y)){row[x]=40;done=true;break}
     if(!done&&srow)for(const r of srow)if(x>=r[1]&&x<=r[2]){row[x]=43;break}}
   }
  }
 }
 for(let pass=0;pass<3;pass++){
  let changed=0;
  for(let y=1;y<MH-1;y++){
   const row=M[y],rowU=M[y-1],rowD=M[y+1];
   for(let x=1;x<MW-1;x++){
    const t=row[x];
    if(LOOSE[t]){
     /* Familia del propio tile, no groundSoil: un 32 fuera del BM
        desierto daba 'grass' en groundSoil y la limpieza lo dejaba
        pasar como si estuviera en casa. */
     const fam=FAM[t];
     let same=false;
     for(let j=-1;j<=1&&!same;j++){const nr=j<0?rowU:j>0?rowD:row;
      for(let i=-1;i<=1;i++){if(!i&&!j)continue;const nt=nr[x+i];
       if(WATER[nt])continue;
       if(FAM[nt]===fam){same=true;break}}}
     if(!same){
      let nfSame=0;const tally={};
      for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
       if(!i&&!j)continue;const nt=M[y+j][x+i];
       if(WATER[nt])continue;
       const nf=groundSoil(x+i,y+j);tally[nf]=(tally[nf]||0)+1;
       if(nf===FAMN[fam])nfSame++}
      if(!nfSame){
       let best='grass',bv=-1;
       for(const k in tally)if(tally[k]>bv){bv=tally[k];best=k}
       row[x]=enPlayaProfunda(x,y)?20:best==='sand'?32:best==='swamp'?41:best==='rad'?128:best==='dirt'?13:0;
       if(best==='grass'&&!keepBM)BM[y*MW+x]=0;
       changed++}
     }
    }
    if(!keepBM&&BMOBJ[row[x]]&&BM[y*MW+x]){
     /* junto a arena/agua el BM manda hasta la orilla (b3) */
     let coastEdge=false;
     for(let j=-2;j<=2&&!coastEdge;j++)for(let i=-2;i<=2;i++){const nt=M[y+j]&&M[y+j][x+i];
      if(COAST[nt]){coastEdge=true;break}}
     if(coastEdge)continue;
     const b=BM[y*MW+x];let cnt=0;
     for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)if(BM[(y+j)*MW+x+i]===b)cnt++;
     if(cnt<=2){BM[y*MW+x]=0;changed++}
    }
   }
  }
  if(!changed)break;
 }
}

/* ---------- FASES 3 Y 4: CACHÉ DE SESIÓN + TERRENO PRECALCULADO ----------
   (2026-12-17, solo pruebas por ahora)
   Fase 4: el terreno 850 es idéntico en cada partida (semilla
   canónica), así que M/BM y el estado fijo de la etapa de terreno
   van precalculados en js/terrain850_data.js (RLE+base64, ~80 KB) y
   buildMap solo coloca el contenido de la semilla del jugador. Los
   campos de costa se recalculan (buildCoast850, valores idénticos)
   en vez de guardarlos. Si el dato falta o no coincide la semilla,
   se genera el terreno completo como antes. OJO: si algún día se
   toca la generación del terreno fijo hay que regenerar el dato con
   generar_terreno850.js, o el juego seguirá usando el terreno viejo.
   Fase 3: caché de sesión del mapa ya generado por
   semilla+tamaño+modo+bioma inicial+personaje. La foto guardada es
   la base limpia: al guardar y al restaurar se clona lo mutable
   (M, BM, nodos, cuevas, cajas...), así una partida no arrastra
   árboles talados ni construcciones de la anterior. Lo que nunca se
   muta jugando (campos de costa, contornos, landTiles, mar) se
   comparte. Máximo 2 mapas en caché para no comerse la memoria. */
function _rleDecodeB64(b64,n){
 const bin=atob(b64),out=new Uint8Array(n);let bi=0,oi=0;
 while(bi<bin.length&&oi<n){
  const v=bin.charCodeAt(bi++);let cnt=0,sh=0,b;
  do{b=bin.charCodeAt(bi++);cnt|=(b&127)<<sh;sh+=7}while(b&128);
  out.fill(v,oi,Math.min(n,oi+cnt));oi+=cnt;
 }
 return oi===n?out:null;
}
function restoreTerrain850(){
 try{
  if(typeof TERRAIN850_DATA==='undefined')return false;
  const d=TERRAIN850_DATA;
  if(!d||d.seed!==FIXED_TERRAIN_SEED||d.n!==850||MAPN!==850)return false;
  const flat=_rleDecodeB64(d.m,MW*MH),bm=_rleDecodeB64(d.bm,MW*MH);
  if(!flat||!bm)return false;
  M=[];for(let y=0;y<MH;y++)M[y]=Array.from(flat.subarray(y*MW,(y+1)*MW));
  BM=bm;spawnTX=d.spawn[0];spawnTY=d.spawn[1];
  streamRows=JSON.parse(JSON.stringify(d.streamRows||[]));
  swampPools=JSON.parse(JSON.stringify(d.swampPools||[]));
  cityBlocks=JSON.parse(JSON.stringify(d.cityBlocks||[]));
  bFacing=new Map(d.bFacing||[]);bFloors=new Map(d.bFloors||[]);bShop=new Map(d.bShop||[]);
  buildCoast850(false);
  return true;
 }catch(e){return false}
}
const _mapCache=new Map(); /* clave -> foto limpia del mapa generado */
function _mapCacheKey(seed,size){
 return [seed===undefined?'rnd':seed,size||850,
  (typeof gameMode!=='undefined'?gameMode:''),
  (typeof startBiomeKey!=='undefined'?startBiomeKey:''),
  (typeof charIdx==='number'?charIdx:0)].join('|');
}
function _cloneMapState(){
 const cl=o=>(o===null||o===undefined)?o:JSON.parse(JSON.stringify(o));
 return {
  M:M.map(r=>r.slice()),BM:BM?BM.slice():BM,landTiles:landTiles,
  MAPN:MAPN,MW:MW,MH:MH,MAPK:MAPK,mapSeed:mapSeed,contentSeed:contentSeed,
  terrainSeed:terrainSeed,rs:rs,spawnTX:spawnTX,spawnTY:spawnTY,
  worldProfile:cl(worldProfile),BIOMES:BIOMES,LAKE:LAKE,
  islandCX:islandCX,islandCY:islandCY,coastRx:coastRx,coastRy:coastRy,
  coastW:cl(coastW),sandWaves:cl(sandWaves),coastPts:coastPts,
  coastField:coastField,coastSandField:coastSandField,landDist:landDist,
  coastContours:coastContours,sandContours:sandContours,forma4TilePts:forma4TilePts,
  streamRows:streamRows,swampPools:swampPools,cityBlocks:cityBlocks,riverSourceRocks:cl(riverSourceRocks),riverSourceInfo:cl(riverSourceInfo),
  bFacing:new Map(bFacing),bFloors:new Map(bFloors),bShop:new Map(bShop),
  radPools:radPools,radCenter:cl(radCenter),
  gatherNodes:cl(gatherNodes),gatherTaken:{},
  CRATES:cl(typeof CRATES!=='undefined'?CRATES:[]),
  METAL_CRATES:cl(typeof METAL_CRATES!=='undefined'?METAL_CRATES:[]),
  CARDBOARD_CRATES:cl(typeof CARDBOARD_CRATES!=='undefined'?CARDBOARD_CRATES:[]),
  MILITARY_CRATES:cl(typeof MILITARY_CRATES!=='undefined'?MILITARY_CRATES:[]),
  CRATE_PLAN:cl(typeof CRATE_PLAN!=='undefined'?CRATE_PLAN:[]),
  lighthouse:cl(lighthouse),shipwreck:cl(shipwreck),
  crabs:cl(crabs),fishSpots:cl(fishSpots),butterflies:cl(butterflies),
  fireflies:cl(fireflies),birds:cl(birds),
  seaBlobs:seaBlobs,seaWaves:seaWaves,sandSpecks:sandSpecks,
  seaShells:seaShells,seaStars:seaStars,seaPrints:seaPrints,grassBlobs:grassBlobs,
  CAVES:cl(CAVES),pilotLadder:cl(pilotLadder),pilotLadder2:cl(pilotLadder2),
  pilotSpawn:cl(pilotSpawn),caveEntrance:cl(caveEntrance),caveEntrance2:cl(caveEntrance2),
  bunker:cl(bunker),
  /* Mis armas unicas viajan con la foto del mapa: sin esto, al
     reusar un mapa guardado la cabana quedaba con el sitio de
     la partida anterior aunque el terreno fuera el de esta. */
  armasState:cl(typeof armasState!=='undefined'?armasState:null)
 };
}
function _restoreMapState(s){
 const cl=o=>(o===null||o===undefined)?o:JSON.parse(JSON.stringify(o));
 M=s.M.map(r=>r.slice());BM=s.BM?s.BM.slice():s.BM;landTiles=s.landTiles;
 MAPN=s.MAPN;MW=s.MW;MH=s.MH;MAPK=s.MAPK;mapSeed=s.mapSeed;
 contentSeed=s.contentSeed;terrainSeed=s.terrainSeed;rs=s.rs;
 spawnTX=s.spawnTX;spawnTY=s.spawnTY;worldProfile=cl(s.worldProfile);
 BIOMES=s.BIOMES;LAKE=s.LAKE;islandCX=s.islandCX;islandCY=s.islandCY;
 coastRx=s.coastRx;coastRy=s.coastRy;coastW=cl(s.coastW);sandWaves=cl(s.sandWaves);
 coastPts=s.coastPts;coastField=s.coastField;coastSandField=s.coastSandField;
 riverSourceRocks=cl(s.riverSourceRocks||[]);riverSourceInfo=cl(s.riverSourceInfo||[]);riverSourceRockSet=new Set(riverSourceRocks.map(r=>r.tx+','+r.ty));
 landDist=s.landDist;coastContours=s.coastContours;sandContours=s.sandContours;
 forma4TilePts=s.forma4TilePts;streamRows=s.streamRows;swampPools=s.swampPools;
 cityBlocks=s.cityBlocks;bFacing=new Map(s.bFacing);bFloors=new Map(s.bFloors);
 bShop=new Map(s.bShop);radPools=s.radPools;radCenter=cl(s.radCenter);
 gatherNodes=cl(s.gatherNodes);gatherTaken={};
 if(typeof CRATES!=='undefined')CRATES=cl(s.CRATES);
 if(typeof METAL_CRATES!=='undefined')METAL_CRATES=cl(s.METAL_CRATES);
 if(typeof CARDBOARD_CRATES!=='undefined')CARDBOARD_CRATES=cl(s.CARDBOARD_CRATES);
 if(typeof MILITARY_CRATES!=='undefined')MILITARY_CRATES=cl(s.MILITARY_CRATES);
 if(typeof CRATE_PLAN!=='undefined')CRATE_PLAN=cl(s.CRATE_PLAN||[]);
 if(typeof crateState!=='undefined')crateState={};
 lighthouse=cl(s.lighthouse);shipwreck=cl(s.shipwreck);
 crabs=cl(s.crabs);fishSpots=cl(s.fishSpots);butterflies=cl(s.butterflies);
 fireflies=cl(s.fireflies);birds=cl(s.birds);
 seaBlobs=s.seaBlobs;seaWaves=s.seaWaves;sandSpecks=s.sandSpecks;
 seaShells=s.seaShells;seaStars=s.seaStars;seaPrints=s.seaPrints;grassBlobs=s.grassBlobs;
 CAVES=cl(s.CAVES);pilotLadder=cl(s.pilotLadder);pilotLadder2=cl(s.pilotLadder2);
 pilotSpawn=cl(s.pilotSpawn);caveEntrance=cl(s.caveEntrance);caveEntrance2=cl(s.caveEntrance2);
 caveLadderBase=null;caveLadderBase2=null;caveStart=null;caveStart2=null;
 caveZombieSpots=[];caveCache={};curCave=null;curCaveRiver=null;caveState={};
 bunker=cl(s.bunker);inBunker=false;bunkerState=bunkerFreshState();
 if(typeof armasState!=='undefined'){armasState=cl(s.armasState||null);
  if(typeof inCabana!=='undefined')inCabana=false;
  if(typeof inSotano!=='undefined')inSotano=false}
 inCave=false;chunkCache.clear();
}
function _mapCacheStore(key){
 try{
  _mapCache.set(key,_cloneMapState());
  while(_mapCache.size>2)_mapCache.delete(_mapCache.keys().next().value);
 }catch(e){}
}
function buildMap(seed,size){
 const key=_mapCacheKey(seed,size);
 if(seed!==undefined&&_mapCache.has(key)){_restoreMapState(_mapCache.get(key));return}
 _buildMapTerreno(seed,size);_buildMapContenido();_buildMapFinal();
 if(seed!==undefined)_mapCacheStore(key);
}
/* Versión por pasos para la barrita GENERANDO EL MUNDO (fase 3):
   mismas etapas que buildMap, con un respiro entre cada una para
   que el navegador pinte el porcentaje real. onProgress recibe
   0..100 según la etapa terminada. */
async function buildMapAsync(seed,size,onProgress){
 const rep=p=>{if(onProgress)onProgress(p)};
 const respiro=()=>new Promise(r=>requestAnimationFrame(()=>setTimeout(r,0)));
 const key=_mapCacheKey(seed,size);
 if(seed!==undefined&&_mapCache.has(key)){
  rep(40);await respiro();
  _restoreMapState(_mapCache.get(key));rep(100);return;
 }
 rep(5);await respiro();
 _buildMapTerreno(seed,size);rep(45);await respiro();
 _buildMapContenido();rep(75);await respiro();
 _buildMapFinal();rep(95);await respiro();
 if(seed!==undefined)_mapCacheStore(key);
 rep(100);
}

/* Campos de costa del mapa 850 (fase 4, 2026-12-17): campo firmado,
   banda de arena, contornos y puntos de espuma. Extraído de buildMap
   sin cambiar ni un valor: con writeM=true también siembra M como
   antes; con writeM=false solo recalcula los campos (cuesta ~0,4 s)
   cuando M/BM vienen del terreno precalculado, así el dato guardado
   no tiene que cargar 722.500 flotantes por campo. */
function buildCoast850(writeM){
  /* Molde forma 4 con CAMPO DE DISTANCIA FIRMADO continuo (corrección
     2026-12-15): tiles, bandas de playa, espuma y minimapa salen del
     mismo campo. + tierra / - mar, en tiles. La semilla despeina con
     ruido suave; nada se encoge hacia el centro (eso creaba cuñas y
     arena donde el minimapa decía agua). */
  const N=MW*MH,land=new Uint8Array(N);
  for(let y=0;y<MH;y++)for(let x=0;x<MW;x++)if(forma4Mask((x+.5)/MW,(y+.5)/MH))land[y*MW+x]=1;
  const dist=new Float32Array(N).fill(1e9);
  for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){
   const i=y*MW+x,v=land[i];
   if((x>0&&land[i-1]!==v)||(x<MW-1&&land[i+1]!==v)||(y>0&&land[i-MW]!==v)||(y<MH-1&&land[i+MW]!==v))dist[i]=.5;
  }
  const SQ2=1.41421356;
  for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){const i=y*MW+x;let d=dist[i];
   if(x>0)d=Math.min(d,dist[i-1]+1);
   if(y>0)d=Math.min(d,dist[i-MW]+1);
   if(x>0&&y>0)d=Math.min(d,dist[i-MW-1]+SQ2);
   if(x<MW-1&&y>0)d=Math.min(d,dist[i-MW+1]+SQ2);
   dist[i]=d}
  for(let y=MH-1;y>=0;y--)for(let x=MW-1;x>=0;x--){const i=y*MW+x;let d=dist[i];
   if(x<MW-1)d=Math.min(d,dist[i+1]+1);
   if(y<MH-1)d=Math.min(d,dist[i+MW]+1);
   if(x<MW-1&&y<MH-1)d=Math.min(d,dist[i+MW+1]+SQ2);
   if(x>0&&y<MH-1)d=Math.min(d,dist[i+MW-1]+SQ2);
   dist[i]=d}
  coastField=new Float32Array(N);coastSandField=new Float32Array(N);
  landDist=new Int16Array(N);
  const saltA=6001+(terrainSeed%97),saltB=6002+(terrainSeed%89),saltC=6003+(terrainSeed%83);
  for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){const i=y*MW+x;
   const despeina=(vnoise(x/26,y/26,saltA)-.5)*1.8+(vnoise(x/9,y/9,saltB)-.5)*0.6; /* suave: no cierra bocas de bahía */
   const f=(land[i]?dist[i]:-dist[i])+despeina;
   /* Playas de diferentes tamanos segun la zona (2026-12-18): antes
      2,7-4,8 tiles en todo el mapa; ahora el ruido ancho por zonas
      manda: playas cortas de ~4-6 tiles en unas partes y playas
      anchas de 10-14 en otras, con el borde interior en curva
      irregular continua (el campo manda, sin lineas rectas) y el
      suavizado hacia el bioma siguiente intacto. */
   const sand=4.2+Math.pow(vnoise(x/95,y/95,saltC),1.6)*9+vnoise(x/22,y/22,saltC+5)*1.6;
   coastField[i]=f;coastSandField[i]=sand;
   landDist[i]=Math.max(-32000,Math.min(32000,Math.round(f)));
   if(writeM)M[y][x]=f<=0?19:(f<=sand?20:0);
  }
  /* Sin lagunas de mar encerradas ni islitas sueltas: el despeinado
     podía crear bolsillos 19 tierra adentro que el contorno principal
     pintaba como hierba. Solo queda el mar conectado con el borde y la isla
     principal conectada con el centro. */
  {const seen=new Uint8Array(N),q=[];
   const flood=(cond,seeds)=>{seen.fill(0);q.length=0;
    for(const sd of seeds)if(cond(sd)&&!seen[sd]){seen[sd]=1;q.push(sd)}
    for(let qi=0;qi<q.length;qi++){const c=q[qi],x=c%MW,y=(c/MW)|0;
     for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const xx=x+dx,yy=y+dy;
      if(xx<0||yy<0||xx>=MW||yy>=MH)continue;const k=yy*MW+xx;
      if(seen[k]||!cond(k))continue;seen[k]=1;q.push(k)}}};
   const border=[];for(let x=0;x<MW;x++){border.push(x,(MH-1)*MW+x)}
   for(let y=0;y<MH;y++){border.push(y*MW,y*MW+MW-1)}
   flood(i=>coastField[i]<=0,border);
   for(let i=0;i<N;i++)if(coastField[i]<=0&&!seen[i])coastField[i]=coastSandField[i]+1.2; /* bolsillo -> tierra interior, no laguna de arena pintada como hierba */
   let centerSeed=-1;
   outer2:for(let r=0;r<200;r++)for(let y=MH/2-r;y<=MH/2+r;y++)for(let x=MW/2-r;x<=MW/2+r;x++){
    const i=(y|0)*MW+(x|0);if(coastField[i]>0){centerSeed=i;break outer2}}
   if(centerSeed>=0){flood(i=>coastField[i]>0,[centerSeed]);
    for(let i=0;i<N;i++)if(coastField[i]>0&&!seen[i])coastField[i]=-.5}
   /* Playas SOLO junto al mar real:
      cerrar el bolsillo no bastaba. La tierra que lo rodeaba conservaba
      una distancia de costa pequeña calculada contra ese bolsillo, así
      que quedaba un marco interior de arena (20) + banda verde de
      ecotono y sonaba el mar a decenas de tiles de la costa verdadera.
      Se mide la distancia al mar FINAL ya conectado y el campo de la
      tierra nunca puede decir que está más cerca de lo que está: en la
      costa real el máximo no cambia el valor (el -2.2 absorbe el
      despeinado), y alrededor de un bolsillo el campo sube a su
      distancia verdadera, sin arena, sin ecotono y sin sonido. */
   {const seaDist=new Float32Array(N).fill(1e9);
    for(let i=0;i<N;i++)if(coastField[i]<=0)seaDist[i]=0;
    for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){const i=y*MW+x;let d=seaDist[i];
     if(x>0)d=Math.min(d,seaDist[i-1]+1);
     if(y>0)d=Math.min(d,seaDist[i-MW]+1);
     if(x>0&&y>0)d=Math.min(d,seaDist[i-MW-1]+SQ2);
     if(x<MW-1&&y>0)d=Math.min(d,seaDist[i-MW+1]+SQ2);
     seaDist[i]=d}
    for(let y=MH-1;y>=0;y--)for(let x=MW-1;x>=0;x--){const i=y*MW+x;let d=seaDist[i];
     if(x<MW-1)d=Math.min(d,seaDist[i+1]+1);
     if(y<MH-1)d=Math.min(d,seaDist[i+MW]+1);
     if(x<MW-1&&y<MH-1)d=Math.min(d,seaDist[i+MW+1]+SQ2);
     if(x>0&&y<MH-1)d=Math.min(d,seaDist[i+MW-1]+SQ2);
     seaDist[i]=d}
    for(let i=0;i<N;i++)if(coastField[i]>0)coastField[i]=Math.max(coastField[i],seaDist[i]-2.2);
   }
   for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){const i=y*MW+x,f=coastField[i];
    landDist[i]=Math.max(-32000,Math.min(32000,Math.round(f)));
    if(writeM)M[y][x]=f<=0?19:(f<=coastSandField[i]?20:0)}
  }
  /* Contornos del campo: Moore sobre G>0, proyectados al nivel cero
     con el gradiente, suavizados y remuestreados por arco. */
  const sampleG=(G,gx,gy)=>{
   const u=Math.max(0,Math.min(MW-1.001,gx-.5)),v=Math.max(0,Math.min(MH-1.001,gy-.5));
   const x0=u|0,y0=v|0,fx=u-x0,fy=v-y0;
   const a=G[y0*MW+x0],b=G[y0*MW+x0+1],c=G[(y0+1)*MW+x0],d=G[(y0+1)*MW+x0+1];
   return (a*(1-fx)+b*fx)*(1-fy)+(c*(1-fx)+d*fx)*fy};
  const extractContour=(G)=>{
   const inside=(x,y)=>x>=0&&y>=0&&x<MW&&y<MH&&G[y*MW+x]>0;
   let st=null;
   outer:for(let y=0;y<MH;y++)for(let x=0;x<MW;x++)if(inside(x,y)){st=[x,y];break outer}
   if(!st)return[];
   const dirs=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]];
   let cur=st,back=6;const raw=[];
   for(let guard=0;guard<30000;guard++){
    let gx=cur[0]+.5,gy=cur[1]+.5;
    const val=sampleG(G,gx,gy);
    const ex=sampleG(G,gx+.5,gy)-sampleG(G,gx-.5,gy);
    const ey=sampleG(G,gx,gy+.5)-sampleG(G,gx,gy-.5);
    const gg=ex*ex+ey*ey;
    if(gg>1e-6){let mx=-val*ex/gg,my=-val*ey/gg;const ml=Math.hypot(mx,my);
     if(ml>1.2){mx*=1.2/ml;my*=1.2/ml}gx+=mx;gy+=my}
    raw.push([gx*T,gy*T]);
    let found=null;
    for(let k=0;k<8;k++){const d=dirs[(back+1+k)%8],nx=cur[0]+d[0],ny=cur[1]+d[1];
     if(inside(nx,ny)){found=[nx,ny];back=(back+1+k+4)%8;break}}
    if(!found||(found[0]===st[0]&&found[1]===st[1]))break;
    cur=found;
   }
   let pts=raw;
   for(let pass=0;pass<2;pass++){const sm=[];
    for(let i=0;i<pts.length;i++){let sx=0,sy=0;
     for(let k=-1;k<=1;k++){const q=pts[(i+k+pts.length)%pts.length];sx+=q[0];sy+=q[1]}
     sm.push([sx/3,sy/3])}
    pts=sm}
   /* remuestreo por longitud de arco (~30 px: curva suave, chunk ligero) */
   const out=[];let acc=0;
   for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];
    if(i===0||acc>=30){out.push(a);acc=0}
    acc+=Math.hypot(b[0]-a[0],b[1]-a[1])}
   return out.length>=24?out:pts;
  };
  coastContours={};sandContours={};
  for(const off of [70,38,16,8,6,1,0,-5,-11,-18,18]){
   const level=-off/T,G=new Float32Array(N);
   for(let i=0;i<N;i++)G[i]=coastField[i]-level;
   coastContours[off]=extractContour(G);
  }
  for(const frac of [0.30,0.45,0.60,0.74,0.86,0.94,1]){
   const G=new Float32Array(N);
   for(let i=0;i<N;i++)G[i]=coastField[i]-frac*coastSandField[i];
   sandContours[frac]=extractContour(G);
  }
  forma4TilePts=coastContours[0];
  /* coastPts con normal real hacia el mar (para la espuma Pixelbolt) */
  coastPts=[];
  {const base=coastContours[0];let acc=0;
   for(let i=0;i<base.length;i++){const q=base[i],nq=base[(i+1)%base.length];
    if(i===0||acc>=22){
     const gx=coastFieldAtPx(q[0]+16,q[1])-coastFieldAtPx(q[0]-16,q[1]);
     const gy=coastFieldAtPx(q[0],q[1]+16)-coastFieldAtPx(q[0],q[1]-16);
     let nx=-gx,ny=-gy;const nl=Math.hypot(nx,ny)||1;nx/=nl;ny/=nl;
     coastPts.push([q[0],q[1],nx,ny]);acc=0}
    acc+=Math.hypot(nq[0]-q[0],nq[1]-q[1])}}
}
function _buildMapTerreno(seed,size){
 contentSeed=seed===undefined?((Math.random()*2147483646)|0)+1:seed;mapSeed=contentSeed;pilotLadder=null;pilotLadder2=null;bunker=null;inBunker=false;bunkerState=bunkerFreshState();pilotSpawn=null;caveEntrance=null;caveEntrance2=null;caveLadderBase=null;caveLadderBase2=null;caveStart=null;caveStart2=null;caveZombieSpots=[];CAVES=[];caveCache={};curCave=null;curCaveRiver=null;caveState={};
 MAPN=size||850;MW=MAPN;MH=MAPN;MAPK=MAPN/600;terrainSeed=MAPN>600?FIXED_TERRAIN_SEED:contentSeed;rs=terrainSeed;_f4R=null;landDist=null;coastField=null;coastSandField=null;coastContours=null;sandContours=null;radPools=[];radCenter=null;setupBiomes();worldProfile=makeWorldProfile();
 M=[];for(let y=0;y<MH;y++)M[y]=new Array(MW).fill(19);
 bFacing.clear();bFloors.clear();bShop.clear();cityBlocks=[];
 landTiles=[];streamRows=[];swampPools=[];
 const cx=MW/2,cy=MH/2;
 /* Isla: forma SUAVE por ángulo (elipse + senos de la semilla). La costa
    es una curva irregular; el mar es una sola masa, no tiles. */
 islandCX=MW*T/2;islandCY=MH*T/2;coastRx=(MW/2-40)*T;coastRy=(MH/2-40)*T;
 coastW=[[2,.05,rnd()*6.28],[3,.04,rnd()*6.28],[5,.03,rnd()*6.28]];
 /* Fases del ancho de playa desde la semilla (hsU: no desplaza rnd()). */
 sandWaves=[[3,17,hsU(terrainSeed%100000,11,77)*6.283185307],[5,12,hsU(terrainSeed%100000,23,78)*6.283185307],[8,7,hsU(terrainSeed%100000,37,79)*6.283185307]];
 /* Fase 4: terreno fijo precalculado (solo 850). Si el dato está y
    coincide con la semilla canónica, M/BM/spawn/arroyo/pozas/ciudad
    se restauran y solo se recalculan los campos de costa; el resto
    de la generación del terreno (ciudad, biomas, lago, río...) se
    salta entero. Sin dato o con semilla distinta, ruta completa. */
 if(MAPN>600&&!(typeof window!=='undefined'&&window.__TERRAIN_CAPTURE)&&restoreTerrain850())return;
 if(MAPN>600){buildCoast850(true)}else{
  coastPts=[];for(let i=0;i<720;i++){const a=i/720*6.283185307;coastPts.push([islandCX+Math.cos(a)*islandR(a),islandCY+Math.sin(a)*islandR(a)])}
  for(let y=1;y<MH-1;y++)for(let x=1;x<MW-1;x++){
   const dx=x*T+16-islandCX,dy=y*T+16-islandCY,r=Math.hypot(dx,dy),a=Math.atan2(dy,dx),R=islandR(a);
   if(r<R-sandW(a))M[y][x]=0;else if(r<R)M[y][x]=20}
 }
 /* Spawn en la playa sur, EN EL CENTRO DE LA BANDA ANCHA
    (2026-12-10): antes nacía pegado al agua (banda de 36 px) y hacia
    el sur se bloqueaba enseguida. Ahora la banda es de 80-150 px y se
    busca arena con 1 tile de arena y hierba al norte, >=2 tiles de
    arena al sur antes del agua, corredor libre al este (>=6) y al
    oeste (>=4): se camina en las 4 direcciones desde el primer paso
    y el agua queda a 2-3 tiles, no pegada. */
 spawnTX=Math.round(300*MAPK);spawnTY=MH-2;
 let bestSpawn=null,bestScore=-1;
 const walkRun=(x,y,dx,dy)=>{let n=0;for(let k=1;k<=10;k++){const t=M[y+dy*k]&&M[y+dy*k][x+dx*k];if(t===20||t===0)n++;else break}return n};
 for(let y=MH-2;y>=MH-Math.round(90*MAPK);y--)for(let x=Math.round(240*MAPK);x<=Math.round(360*MAPK);x++){
  if(M[y][x]!==20||!M[y-1]||M[y-1][x]!==20||!M[y-2]||M[y-2][x]!==0)continue;
  let southSand=0;while(M[y+1+southSand]&&M[y+1+southSand][x]===20)southSand++;
  if(southSand<2)continue;
  const east=walkRun(x,y,1,0),west=walkRun(x,y,-1,0),north=walkRun(x,y,0,-1);
  if(east<6||west<4||north<3)continue;
  const a=Math.atan2(y*T+16-islandCY,x*T+16-islandCX);
  const score=(MAPN>600&&coastSandField?coastSandField[y*MW+x]*22:sandW(a))+southSand*18+east*2+west-Math.abs(x-300*MAPK)*(MAPN>600?1.2:0.15)+(MAPN>600?y*0.15:0);
  if(score>bestScore){bestScore=score;bestSpawn=[x,y]}}
 if(bestSpawn){spawnTX=bestSpawn[0];spawnTY=bestSpawn[1]}
 else{/* respaldo: arena con hierba encima y arena al sur, cerca de x=300 */
  let fb=null,fbScore=-1;
  for(let y=MH-2;y>=MH-Math.round(90*MAPK);y--)for(let x=Math.round(240*MAPK);x<=Math.round(360*MAPK);x++){
   if(M[y][x]!==20||!M[y-1]||M[y-1][x]!==0)continue;
   let southSand=0;while(M[y+1+southSand]&&M[y+1+southSand][x]===20)southSand++;
   const score=southSand*22-Math.abs(x-300*MAPK)*0.15;
   if(score>fbScore){fbScore=score;fb=[x,y]}}
  if(fb){spawnTX=fb[0];spawnTY=fb[1]}}
 /* --- BIOMAS (campos de influencia + ruido: bordes orgánicos) --- */
 /* 0 pradera (fondo), 1 desierto, 2 ciudad, 3 jungla, 4 bosque,
    5 pantano. El lago y el río son agua, no un bioma de suelo.
    Centros elegidos para ~60 s caminando entre centros adyacentes. */
 BM=new Uint8Array(MW*MH); /* BIOMES, LAKE y biomeAt son de nivel superior (v2026-11-23e): los usa findBiomeSpawn. */
 for(let y=1;y<MH-1;y++)for(let x=1;x<MW-1;x++)if(M[y][x]===0)BM[y*MW+x]=biomeAt(x,y);
 /* Suavizado de bordes (2026-11-30; ampliado 2026-12-15 a TODOS los
    biomas por ningún tile suelto de otro bioma).
    Una baldosa sin mayoría de vecinas de su bioma vuelve a pradera:
    ni mota de arena, ni cuadrado verde oscuro de jungla/bosque, ni
    tierra seca radiactiva suelta en medio de la hierba. Dos pasadas
    para que también caigan las parejitas y las puntas en L. Solo
    manda en el suelo pintado y en el minimapa; la influencia
    continua (biomeInf/radInfAt) sigue tiñendo la transición. */
 for(let pass=0;pass<2;pass++){
  const BMs=new Uint8Array(BM);
  for(let y=1;y<MH-1;y++)for(let x=1;x<MW-1;x++){if(M[y][x]!==0)continue;const b=BM[y*MW+x];if(!b)continue;
   /* Junto a arena/mar/agua NO se erosiona (2026-12-16, b3): erosionar
      el borde costero dejaba una franja verde de pradera entre el
      pantano/radiactiva y la playa, con escalera de tiles. El bioma
      seco llega directo a la arena y el ecotono lo funde en curva. */
   let coastEdge=false;
   for(let j=-2;j<=2&&!coastEdge;j++)for(let i=-2;i<=2;i++){const nt=M[y+j]&&M[y+j][x+i];
    if(nt===19||nt===20||nt===37||nt===40||nt===43){coastEdge=true;break}}
   if(coastEdge)continue;
   let cnt=0;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)if(BM[(y+j)*MW+x+i]===b)cnt++;
   if(cnt<5)BMs[y*MW+x]=0}
  BM=BMs}
 /* Zona construida de la ciudad (la usa también la fase de calles y
    findBiomeSpawn). La ciudad NUNCA es desierto ni pantano: el bioma
    desierto se solapa con el oeste de la ciudad y antes pintaba arena
    (32) y cactus (33) dentro de ella (v2026-11-24b). */
 const cityX0=Math.round(200*MAPK),cityX1=Math.round(450*MAPK),cityY0=Math.round(50*MAPK),cityY1=Math.round(200*MAPK);
 /* Suelo por bioma: desierto = arena de desierto, pantano = suelo de
    pantano; ciudad, jungla, bosque y pradera quedan en hierba (la ciudad
    pone su asfalto en la fase de calles). */
 for(let y=1;y<MH-1;y++)for(let x=1;x<MW-1;x++){if(M[y][x]!==0)continue;let b=BM[y*MW+x];
  /* Transición directa bioma seco -> playa (2026-12-16, b3): donde la
     influencia continua de desierto/pantano/radiactiva manda cerca de
     la arena, el suelo es el de ese bioma hasta la arena; ningún tile
     verde intermedio. La influencia es campo continuo, no el tile. */
  if(!b&&MAPN>600&&coastField&&coastField[y*MW+x]<=coastSandField[y*MW+x]+7){
   let bi=0,bv=.015;
   for(const id of [1,5,7]){const v=biomeInf(x,y,id);if(v>bv){bv=v;bi=id}}
   if(bi){b=bi;BM[y*MW+x]=bi}}
  if(b===1)M[y][x]=32;else if(b===5)M[y][x]=41;else if(b===7)M[y][x]=vnoise(x/6,y/6,6100)<.55?127:128}
 /* --- LAGO (agua 43, forma suave por ángulo, v2026-11-24b) --- */
 /* El mismo lakeIn() que dibuja el borde (lakePath): la forma es una
    elipse irregular y asimétrica (senos por ángulo), no una elipse
    simétrica con ruido por baldosa. */
 const lkRx=Math.ceil(LAKE.rx*lakeWobMax)+2,lkRy=Math.ceil(LAKE.ry*lakeWobMax)+2;
 for(let y=Math.floor(LAKE.cy-lkRy);y<=LAKE.cy+lkRy;y++)for(let x=Math.floor(LAKE.cx-lkRx);x<=LAKE.cx+lkRx;x++){
  if(x<1||y<1||x>=MW-1||y>=MH-1)continue;
  if(lakeIn(x,y)&&M[y][x]!==19&&!(MAPN>600&&coastField&&coastField[y*MW+x]<=coastSandField[y*MW+x]+6))M[y][x]=43} /* nunca agua del lago en playa/mar */
 /* --- ARROYO con cascada (desde el norte hasta el lago, agua 43) --- */
 let streamX=LAKE.cx,prevSX=null;
 const streamTopY=Math.round(LAKE.cy-LAKE.ry-60*MAPK),streamPath=[];
 /* Meandro real (2026-12-16, la captura que revisé): el paseo al
    azar anterior dejaba tramos largos casi rectos en vertical y el
    arroyo se leía como bloques azules en escalón. Ahora el centro
    serpentea con senos de fase por semilla y entra al lago centrado. */
 const _sPh=hsU(terrainSeed%100000,7,891)*6.283,_sPh2=hsU(terrainSeed%100000,13,892)*6.283;
 for(let y=streamTopY;y<=Math.round(LAKE.cy-LAKE.ry+1);y++){
  const _u=(y-streamTopY)/Math.max(1,(LAKE.cy-LAKE.ry+1)-streamTopY);
  const _amp=Math.sin(Math.min(1,_u*1.15)*Math.PI*.5);
  streamX=Math.round(LAKE.cx+(Math.sin(y/8.5+_sPh)*5.5+Math.sin(y/21+_sPh2)*3.5)*_amp);
  streamX=Math.max(LAKE.cx-9,Math.min(LAKE.cx+9,streamX));
  /* el meandro no se mete en la playa ni en el mar */
  if(MAPN>600&&coastField)while(streamX>LAKE.cx-9&&coastField[y*MW+streamX+2]<=coastSandField[y*MW+streamX+2]+2)streamX--;
  streamPath.push([streamX,y]);
  /* Rellenar el hueco horizontal con la fila anterior: si el arroyo se
     desplaza >1 tile entre filas, quedaba hierba en medio y el arroyo
     se cortaba en tramos (no llegaba al lago). */
  const x0=prevSX===null?streamX-1:Math.min(prevSX,streamX)-1,x1=prevSX===null?streamX:Math.max(prevSX,streamX);
  streamRows.push([y,x0,x1]); /* fila del arroyo, para su banda suave */
  for(let xx=x0;xx<=x1;xx++)if(xx>=1&&xx<MW-1&&y>=1&&y<MH-1&&M[y][xx]!==19)M[y][xx]=43;
  prevSX=streamX;
 }
 /* Cascada donde el arroyo cae al lago (borde norte del lago). */
 const wf=streamPath[streamPath.length-1];
 if(M[wf[1]]&&M[wf[1]][wf[0]]===43)M[wf[1]][wf[0]]=39;
 /* --- RÍO con cascada (jungla → costa oeste, agua 37) ---
    Forma suave (riverIn/riverPoly): las baldosas salen de la misma
    curva que dibuja el agua, con ancho variable y orillas asimétricas. */
 const riverStartX=Math.round(230*MAPK);
 for(let x=Math.round(24*MAPK);x<=Math.round(234*MAPK);x++){
  const cy2=riverY(x);
  for(let yy=cy2-4;yy<=cy2+4;yy++)if(yy>=1&&yy<MH-1&&M[yy][x]!==19&&riverIn(x,yy))M[yy][x]=37;
 }
 /* Cascada en el nacimiento del río (jungla): la baldosa de agua de
    esa columna más cercana al centro de la banda. */
 {const wfC=riverCenterY(riverStartX*T);let wfY=-1,wfD=1e9;
  for(let yy=1;yy<MH-1;yy++)if(M[yy][riverStartX]===37){const d=Math.abs(yy*T+16-wfC);if(d<wfD){wfD=d;wfY=yy}}
  if(wfY>0)M[wfY][riverStartX]=39}
 /* --- SIN PUENTES ---
    El río y el arroyo quedan como agua continua en todo el mapa: ya no
    se generan los tablones (38) que los cruzaban. Los cruces se rodean
    por los extremos del río/arroyo; la conectividad de más abajo sigue
    garantizando que no queden bolsas de tierra aisladas. El tile 38 se
    conserva solo como compatibilidad dormida de dibujo/colisión, pero
    ninguna generación nueva lo coloca. */
 /* --- CHARCAS DEL PANTANO (agua morada 40, manchas irregulares) --- */
 let pools=0,pg=0;
 while(pools<(MAPN>600?14:8)&&pg++<2500){
  const px=Math.round((400+rnd()*160)*MAPK),py=Math.round((170+rnd()*160)*MAPK);
  if(px<2||py<2||px>=MW-2||py>=MH-2)continue;
  if(BM[py*MW+px]!==5||M[py][px]!==41)continue;
  if(MAPN>600&&radInfAt(px,py)>0)continue; /* pozas moradas fuera de la Zona radiactiva */
  const pr=2+(rnd()*3|0);
  /* Pozas moradas LEJOS de la playa (2026-12-16, b5): ningún tile de
     arena/mar a menos de 8 tiles del borde de la poza, en ningún
     bioma. Antes la poza nacía sobre la banda de arena y el ecotono
     la tapaba con escalera cuadrada. */
  {let nearBeach=false;const rr=Math.ceil(pr*1.35)+8;
   for(let j=py-rr;j<=py+rr&&!nearBeach;j++)for(let i=px-rr;i<=px+rr;i++){
    const nt=M[j]&&M[j][i];
    if((nt===19||nt===20)&&Math.hypot(i+.5-(px+.5),j+.5-(py+.5))<pr*1.35+8)nearBeach=true}
   if(nearBeach)continue}
  /* Forma de la poza: senos por ángulo con fases de hs() (nunca rnd():
     el flujo de rnd() debe seguir intacto para la ciudad). La misma
     poolIn() genera las baldosas y dibuja el borde (poolPath). */
  const pd={cx:px+0.5,cy:py+0.5,r:pr,w:[[2,.10+hs(px,py,901)*.08,hs(px,py,902)*6.283],[3,.07+hs(px,py,903)*.06,hs(px,py,904)*6.283]]};
  swampPools.push(pd);
  const prM=Math.ceil(pr*1.35)+1;
  for(let j=py-prM;j<=py+prM;j++)for(let i=px-prM;i<=px+prM;i++){
   if(i<1||j<1||i>=MW-1||j>=MH-1)continue;
   if(poolIn(pd,i,j)&&(M[j][i]===41||M[j][i]===0))M[j][i]=40}
  pools++}
 /* --- CIUDAD EN RUINAS (arriba): red de calles con MANZANAS (v2026-11-24b) --- */
 /* Referencias: plano de Manhattan (Commissioners' Plan, 1811) — calles y
    avenidas forman manzanas (la manzana es la unidad básica); las avenidas
    son más anchas y están más separadas que las calles; una avenida
    diagonal (Broadway) rompe la cuadrícula. Generación procedural: la red
    sale de la semilla (espaciamiento irregular, anchos 2-3), y las manzanas
    son los rectángulos entre calles. Los edificios se alinean al borde de
    la manzana, con acera entre la calle y la fachada. Nada de rejilla
    regular ni simétrica. */
 if(false){ /* CIUDAD ELIMINADA (2026-11-25): ya no se genera; su zona es bosque norte. */
 /* Avenidas principales (3 de ancho), posición con semilla. */
 const aveY=96+((rnd()*9)|0),aveX=316+((rnd()*9)|0);
 /* Hueco entre calles (revisión v2026-11-24b): casi siempre 14-24 (H)
    o 16-28 (V), pero un 30% de las veces MUCHO mayor (30-45): así
    salen manzanas pequeñas, medianas y GRANDES, no todas parecidas.
    El hueco se mide desde el final de la calle anterior, así que la
    manzana entre dos calles mide hueco-1 (H) o hueco-ancho (V). */
 const gapH=()=>rnd()<0.30?30+((rnd()*16)|0):14+((rnd()*11)|0);
 const gapV=()=>rnd()<0.30?30+((rnd()*16)|0):16+((rnd()*13)|0);
 /* Ancho de calle (revisión v2026-11-24b): no todas iguales. 15% de
    callejuelas de 1 tile, 60% de 2 (lo normal), 15% de 3 y 10% de
    avenidas anchas de 4. Las avenidas principales siguen en 3. */
 const wSt=()=>{const r=rnd();return r<0.15?1:r<0.75?2:r<0.9?3:4};
 /* Posiciones de las calles (separación irregular con semilla). */
 const hY=[aveY],hW=[3];
 {let y=aveY;while(true){const g=gapH(),w=wSt(),ny=y-g;if(ny<cityY0+4)break;hY.unshift(ny);hW.unshift(w);y=ny}}
 {let y=aveY+2;while(true){const g=gapH(),w=wSt(),ny=y+g;if(ny+w-1>cityY1-4)break;hY.push(ny);hW.push(w);y=ny+w-1}}
 const vX=[aveX],vW=[3];
 {let x=aveX;while(true){const g=gapV(),w=wSt(),nx=x-g;if(nx<cityX0+4)break;vX.unshift(nx);vW.unshift(w);x=nx}}
 {let x=aveX+2;while(true){const g=gapV(),w=wSt(),nx=x+g;if(nx+w-1>cityX1-4)break;vX.push(nx);vW.push(w);x=nx+w-1}}
 /* Fondos de saco (revisión v2026-11-24b): una calle H y una V (nunca
    una avenida) no cruzan toda la ciudad: terminan a ciegas a mitad
    de camino, contra las manzanas. Se eligen por semilla. */
 /* Nunca una avenida: el índice de la avenida en hY/vX es el de aveY/aveX
    (los bucles usan unshift, así que la avenida NO está en el índice 0:
    antes este filtro fallaba y en la semilla 1 la avenida N-S quedaba
    truncada en y91). Se elige entre las demás calles. */
 const aveHi=hY.indexOf(aveY),aveVi=vX.indexOf(aveX);
 const hCands=hY.map((v,i)=>i).filter(i=>i!==aveHi);
 const deadHi=hCands.length?hCands[(rnd()*hCands.length)|0]:-1;
 const deadHend=deadHi>=0?(rnd()<0.5?'E':'W'):null;
 const vCands=vX.map((v,i)=>i).filter(i=>i!==aveVi);
 const deadVi=vCands.length?vCands[(rnd()*vCands.length)|0]:-1;
 const deadVend=deadVi>=0?(rnd()<0.5?'S':'N'):null;
 const streets=[];
 for(let i=0;i<hY.length;i++){
  let x0=cityX0+2,x1=cityX1-2;
  if(i===deadHi){
   const cut=cityX0+2+((0.55+rnd()*0.25)*(cityX1-cityX0-4)|0);
   if(deadHend==='E')x1=cut;else x0=cityX1-2-((0.55+rnd()*0.25)*(cityX1-cityX0-4)|0);
  }
  streets.push({x0:x0,y0:hY[i],x1:x1,y1:hY[i]+hW[i]-1});
 }
 for(let i=0;i<vX.length;i++){
  let y0=cityY0+2,y1=cityY1-2;
  if(i===deadVi){
   if(deadVend==='S')y1=cityY0+2+((0.55+rnd()*0.25)*(cityY1-cityY0-4)|0);
   else y0=cityY1-2-((0.55+rnd()*0.25)*(cityY1-cityY0-4)|0);
  }
  streets.push({x0:vX[i],y0:y0,x1:vX[i]+vW[i]-1,y1:y1});
 }
 for(const s of streets)for(let y=s.y0;y<=s.y1;y++)for(let x=s.x0;x<=s.x1;x++){if(M[y]&&M[y][x]!==19&&M[y][x]!==37&&M[y][x]!==43)M[y][x]=11}
 /* Avenida diagonal (Broadway): del noroeste al sureste, en escalera de
    2 baldosas de ancho. Rompe la cuadrícula y crea cruces singulares.
    No lleva línea central (streetOrient la ve como cruce). */
 for(let x=cityX0+15;x<=cityX1-15;x++){
  const y=Math.round(cityY0+5+(x-(cityX0+15))*((cityY1-5)-(cityY0+5))/((cityX1-15)-(cityX0+15)));
  for(let k=0;k<2;k++){const yy=y+k;if(M[yy]&&M[yy][x]!==19&&M[yy][x]!==37&&M[yy][x]!==43)M[yy][x]=11}
 }
 }
 /* --- SENDEROS curvos de tierra (desde el spawn hacia los biomas) --- */
 /* walkFrom: camina de (x0,y0) a (tx,ty) con quiebros; convierte hierba,
    arena de desierto y suelo de pantano en sendero (1); NO toca asfalto,
    agua, puentes ni edificios: el camino los rodea o los usa. */
 const walkFrom=(x0,y0,tx,ty)=>{let x=x0,y=y0,g=0;while((x!==tx||y!==ty)&&g++<1500){if(M[y]&&M[y][x]!==undefined){const t=M[y][x];if(t===0||t===32||t===41)M[y][x]=1}const dx=Math.sign(tx-x),dy=Math.sign(ty-y);if(rnd()<0.7){if(dx)x+=dx;else y+=dy}else{if(dy)y+=dy;else x+=dx}x=Math.max(1,Math.min(MW-2,x));y=Math.max(1,Math.min(MH-2,y))}};
 /* Sin senderos de tierra: las columnas cafés se veían como baldosas largas. */
 /* Spawn despejado (11x11): se conserva la arena (20) y el mar (19). */
 for(let j=spawnTY-5;j<=spawnTY+5;j++)for(let i=spawnTX-5;i<=spawnTX+5;i++)if(M[j]&&M[j][i]!==undefined&&M[j][i]!==19&&M[j][i]!==20)M[j][i]=0;

 if(false){ /* CIUDAD ELIMINADA: lotes, edificios, vehículos y mobiliario urbanos fuera. */
 /* --- LOTES BALDÍOS (maleza): se eligen ANTES de construir, para
    que el relleno de manzanas los respete (antes se elegían después y
    con las manzanas llenas ya no quedaba sitio para ellos). --- */
 const weedLots=[];
 let wl=0,wlg=0;
 while(wl<4&&wlg++<200){
  const lw=3+(rnd()*3|0),lh=3+(rnd()*2|0);
  const lx=cityX0+3+(rnd()*(cityX1-cityX0-6-lw)|0),ly=cityY0+3+(rnd()*(cityY1-cityY0-6-lh)|0);
  let ok=true;
  for(let j=ly;j<ly+lh&&ok;j++)for(let i=lx;i<lx+lw&&ok;i++)if(!M[j]||M[j][i]!==0)ok=false;
  if(!ok)continue;
  weedLots.push([lx,ly,lw,lh]);wl++;
 }
 const inWeedLot=(x,y)=>{for(const l of weedLots)if(x>=l[0]&&x<l[0]+l[2]&&y>=l[1]&&y<l[1]+l[3])return true;return false};
 /* --- PLAZAS (2): rectángulos despejados dentro de las manzanas, que
    luego se pavimentan con baldosas de plaza (49) y se amueblan con
    bancas, jardineras y farolas. --- */
 const plazaRects=[];
 let plg=0;
 while(plazaRects.length<2&&plg++<200){
  const pw=7+(rnd()*4|0),ph=5+(rnd()*3|0);
  const px=cityX0+3+(rnd()*(cityX1-cityX0-6-pw)|0),py=cityY0+3+(rnd()*(cityY1-cityY0-6-ph)|0);
  let ok=true;
  for(let j=py;j<py+ph&&ok;j++)for(let i=px;i<px+pw&&ok;i++)if(!M[j]||M[j][i]!==0)ok=false;
  if(!ok)continue;
  if(inWeedLot(px,py)||inWeedLot(px+pw-1,py+ph-1)||inWeedLot(px+pw-1,py)||inWeedLot(px,py+ph-1))continue;
  let ov=false;
  for(const q of plazaRects)if(px<q[0]+q[2]&&px+pw>q[0]&&py<q[1]+q[3]&&py+ph>q[1])ov=true;
  if(ov)continue;
  plazaRects.push([px,py,pw,ph]);
 }
 const inPlaza=(x,y)=>{for(const q of plazaRects)if(x>=q[0]&&x<q[0]+q[2]&&y>=q[1]&&y<q[1]+q[3])return true;return false};
 /* --- EDIFICIOS EN RUINAS (36): manzanas con tipo (RED2) --- */
 /* Cada manzana (entre calles) tiene UN tipo y se rellena según él:
    'perimetro'/'perimetro3'/'casas' llevan edificios SOLO en el
    perímetro (1 fila, mirando a la calle) con el interior libre;
    las demás son lotes (vacío, ruinas, granja, basura, parque,
    gasolinera, fábrica, supermercado). Los huecos entre edificios
    forman callejones peatonales que conectan con las calles.
    rectFree acepta también sendero (1): un edificio puede cubrir el
    sendero que pasaba por ahí; el sendero sigue llegando a la calle. */
 /* Manzanas: los huecos entre calles (bandas derivadas de hY/vX, no fijas).
    Cada manzana se rellena con edificios ALINEADOS en su borde: los
    edificios de un borde comparten la fachada (que da a la calle) y
    hay 1-2 baldosas de callejón entre edificios. El retranqueo de 1
    baldosa (acera) deja la acera entre la calle y la fachada. La
    diagonal y los lotes baldíos/plazas se respetan (rectFree solo
    acepta hierba/sendero y nunca un lote o una plaza). */
 const xBands=[];{let prev=cityX0+2;for(let i=0;i<vX.length;i++){const x0=vX[i],x1=x0+vW[i]-1;if(x0-1>=prev)xBands.push([prev,x0-1]);prev=x1+1}if(cityX1-2>=prev)xBands.push([prev,cityX1-2])}
 const yBands=[];{let prev=cityY0+2;for(let i=0;i<hY.length;i++){const y0=hY[i],y1=y0+hW[i]-1;if(y0-1>=prev)yBands.push([prev,y0-1]);prev=y1+1}if(cityY1-2>=prev)yBands.push([prev,cityY1-2])}
 /* --- MANZANAS CON TIPO DE LOTE (revisión v2026-11-24b) --- */
 /* No todas las manzanas llevan edificios en el perímetro: por
    semilla, ~42% son 'perimetro', ~12% 'casas', ~8% 'perimetro3',
    ~8% baldías ('vacio'), ~7% con ruinas, ~7% con huerto ('granja'),
    ~6% con basura, ~4% parque natural y ~2% cada uno gasolinera,
    fábrica y supermercado (1 por ciudad, por garantía y tope). Las
    manzanas pequeñas (menos de 7x6) siempre son de edificios: un
    huerto o unas ruinas no caben en 3 baldosas.
    lotTypeAt(x,y) dice el tipo de la manzana que contiene el tile
    (o null si está en una calle o en el margen). */
 const blocks=[];
 for(const yb of yBands)for(const xb of xBands){
  const w=xb[1]-xb[0]+1,h=yb[1]-yb[0]+1;
  /* Tierra de la manzana (hierba/sendero): la ciudad llega hasta el
     mar por el noreste y hay manzanas que son casi todo agua. Una
     manzana con menos de la mitad de tierra no lleva lote visible
     (el huerto o la basura no tendrían dónde pintarse) y se queda en
     edificios (lo poco que se construya es lo que cabe en tierra). */
  let land=0;
  for(let y=yb[0];y<=yb[1];y++)for(let x=xb[0];x<=xb[1];x++)if(M[y]&&(M[y][x]===0||M[y][x]===1))land++;
  /* RED2: el tipo base es 'perimetro' (edificios SOLO en el borde de
     la manzana, mirando a la calle; interior libre). 'casas' son casas
     bajas en perímetro; 'perimetro3' deja una cara sin edificios. Los
     tipos raros (gasolinera, fabrica, supermercado) salen ~1 por
     ciudad por el reparto y la garantía los fuerza a 1 exacto; el
     parque, 1-2. Las manzanas pequeñas (menos de 7x6) siempre son
     'perimetro': un huerto o unas ruinas no caben en 3 baldosas. */
  let type='perimetro';
  if(w>=7&&h>=6&&land>=0.5*w*h){
   const r=hsU(xb[0],yb[0],201);
   type=r<0.42?'perimetro':r<0.54?'casas':r<0.62?'perimetro3':r<0.70?'vacio':r<0.77?'ruinas':r<0.84?'granja':r<0.90?'basura':r<0.94?'parque':r<0.96?'gasolinera':r<0.98?'fabrica':'supermercado';
   /* Los tipos raros exigen tierra de verdad (una gasolinera no cabe
      en una manzana que es mitad mar): si la manzana tiene menos del
      60% de tierra, el tipo raro se degrada a 'perimetro' (la
      garantía de abajo elige otra manzana que sí quepa). */
   if((type==='gasolinera'||type==='fabrica'||type==='supermercado'||type==='parque')&&land<0.6*w*h)type='perimetro';
  }
  blocks.push({x0:xb[0],x1:xb[1],y0:yb[0],y1:yb[1],type:type,land:land});
 }
 /* Garantías RED2: los comunes (vacio, ruinas, granja, basura, casas,
    perimetro3) al menos 2 por ciudad; los raros (gasolinera, fabrica,
    supermercado, parque) al menos 1. Los raros exigen tamaño mínimo
    (una gasolinera no cabe en 7x6) y se convierten desde 'perimetro'
    (la manzana de edificios con MÁS TIERRA que quepa: una manzana
    casi toda de mar no vale). */
 const needSize={gasolinera:[12,10],fabrica:[14,12],supermercado:[14,10],parque:[10,8]};
 const convBest=(want,minN)=>{
  let n=blocks.filter(b=>b.type===want).length;
  while(n<minN){
   let best=null,bestL=-1;
   const ms=needSize[want];
   for(const b of blocks){if(b.type!=='perimetro')continue;if((b.x1-b.x0+1)<(ms?ms[0]:7)||(b.y1-b.y0+1)<(ms?ms[1]:6))continue;if(ms&&b.land<0.6*(b.x1-b.x0+1)*(b.y1-b.y0+1))continue;if(b.land>bestL){bestL=b.land;best=b}}
   if(!best)break;
   best.type=want;n++;
  }
 };
 for(const want of ['vacio','ruinas','granja','basura','casas','perimetro3'])convBest(want,2);
 for(const want of ['gasolinera','fabrica','supermercado','parque'])convBest(want,1);
 /* Topes RED2: 1 gasolinera, 1 fábrica y 1 supermercado por ciudad
    (realismo) y 2 parques como mucho; las sobrantes del reparto
    vuelven a 'perimetro'. */
 const capType=(want,max)=>{let n=blocks.filter(b=>b.type===want).length;for(const b of blocks){if(n<=max)break;if(b.type===want){b.type='perimetro';n--}}};
 capType('gasolinera',1);capType('fabrica',1);capType('supermercado',1);capType('parque',2);
 cityBlocks=blocks;
 /* PILOTO KIT MODULAR: unas pocas manzanas (una de casas y dos de
    edificios, las de más tierra) llevan el arte nuevo para que
    lo pruebe sin cambiar toda la ciudad. */
 {const byLand=(a,b)=>b.land-a.land;
  const pick=[];
  const casasB=blocks.filter(b=>b.type==='casas').sort(byLand);
  const edifB=blocks.filter(b=>b.type==='perimetro'||b.type==='perimetro3').sort(byLand);
  for(const b of casasB){if(pick.length>=2)break;pick.push(b)}
  for(const b of edifB){if(pick.length>=5)break;pick.push(b)}
  for(const b of blocks){if(pick.length>=5)break;if(!pick.includes(b))pick.push(b)}
  for(const b of pick)b.pilot=true;}
 const lotTypeAt=(x,y)=>{for(const b of blocks)if(x>=b.x0&&x<=b.x1&&y>=b.y0&&y<=b.y1)return b.type;return null};
 /* Callejuelas interiores (revisión v2026-11-24b): en las 2 manzanas
    de perimetro MÁS GRANDES, una callejuela de 1 tile parte la
    manzana por la mitad y une las dos calles de sus extremos (una
    horizontal y una vertical). Se pinta ANTES de construir: rectFree
    solo acepta hierba/sendero, así que el asfalto no se construye y
    la callejuela queda libre. En el rediseño RED2 la callejuela parte
    el INTERIOR (plaza/parque), no los edificios: los edificios del
    perímetro la respetan porque no se construye sobre asfalto. */
 const alleyBlocks=blocks.filter(b=>(b.type==='perimetro'||b.type==='perimetro3'||b.type==='casas')&&(b.x1-b.x0+1)>=22&&(b.y1-b.y0+1)>=14&&b.land>=0.7*(b.x1-b.x0+1)*(b.y1-b.y0+1)).sort((a,b)=>b.land-a.land);
 for(let ai=0;ai<Math.min(2,alleyBlocks.length);ai++){
  const b=alleyBlocks[ai];
  if(ai%2===0){
   const ay=b.y0+(((b.y1-b.y0+1)/2)|0);
   for(let x=b.x0;x<=b.x1;x++)if(M[ay]&&(M[ay][x]===0||M[ay][x]===1)&&!inWeedLot(x,ay)&&!inPlaza(x,ay))M[ay][x]=11;
  }else{
   const ax=b.x0+(((b.x1-b.x0+1)/2)|0);
   for(let y=b.y0;y<=b.y1;y++)if(M[y]&&(M[y][ax]===0||M[y][ax]===1)&&!inWeedLot(ax,y)&&!inPlaza(ax,y))M[y][ax]=11;
  }
 }
 /* --- EDIFICIOS EN PERÍMETRO (rediseño v2026-11-24b RED2) --- */
 /* Cada manzana tiene UN tipo y se rellena así: edificios SOLO en el
    perímetro (1 fila de profundidad, retranqueo de 1 baldosa de acera,
    mirando hacia afuera a la calle) y el INTERIOR vacío de edificios
    (plaza, jardines, parque, parqueadero o calle peatonal). Al cruzar
    una manzana: calle → fila de edificios → interior → fila de
    edificios → calle. Las callejuelas interiores parten el interior,
    no los edificios (el asfalto no se construye). */
 const rectFree=(x,y,w,h)=>{for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++){if(!M[j]||(M[j][i]!==0&&M[j][i]!==1))return false;if(inWeedLot(i,j)||inPlaza(i,j))return false}return true};
 /* Hierba que la fase de suelo NO debe convertir en hormigón: el
    interior verde de un parque o de unos jardines (la fase la
    consulta por tile). */
 const parkGrass=new Set();
 /* placeBuilding(x,y,w,h,facing,opts): pinta un edificio 36 con su
    facing y registra orientación/pisos/negocio en los mapas paralelos.
    Exige el rectángulo libre Y un anillo de 1 baldosa libre alrededor
    (sin 36 ni calle): dos edificios nunca se tocan, así cada huella
    sigue siendo UN rectángulo macizo (lo comprueban los tests) y el
    ancla que calcula paintObject es la real. Devuelve true si lo puso. */
 const placeBuilding=(x,y,w,h,facing,opts)=>{
  opts=opts||{};
  if(!rectFree(x,y,w,h))return false;
  for(let j=y-1;j<y+h+1;j++)for(let i=x-1;i<x+w+1;i++){
   if(j>=y&&j<y+h&&i>=x&&i<x+w)continue;
   if(!M[j]||(M[j][i]!==0&&M[j][i]!==1))return false;
  }
  for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)M[j][i]=36;
  const key=x+','+y;
  bFacing.set(key,facing);
  if(opts.floors)bFloors.set(key,opts.floors);
  if(opts.shop!==undefined)bShop.set(key,opts.shop);
  bplaced++;
  return true;
 };
 /* Profundidad máxima de cada fila del perímetro: las filas opuestas
    comparten presupuesto y siempre queda >=1 fila interior libre
    entre ellas (un bloque de 6 de alto solo lleva fila a un lado). */
 const edgeDepths=(blk)=>{
  const iw=blk.x1-blk.x0+1-2,ih=blk.y1-blk.y0+1-2;
  let dN=0,dS=0,dW=0,dE=0;
  const nsB=ih-1;
  if(nsB>=4){dN=Math.min(2+((rnd()*4)|0),nsB-2);dS=Math.min(2+((rnd()*4)|0),nsB-dN);}
  else if(nsB>=2){dN=nsB;}
  const ewB=iw-1;
  if(ewB>=4){dW=Math.min(2+((rnd()*4)|0),ewB-2);dE=Math.min(2+((rnd()*4)|0),ewB-dW);}
  else if(ewB>=2){dW=ewB;}
  return{dN,dS,dW,dE};
 };
 /* facesStreet(x,y,w,h,facing): ¿hay calzada (calle) a 1-3 baldosas
    de la fachada, en el vano del edificio? Un edificio solo se coloca
    si mira a una calle de verdad: los bordes exteriores de la ciudad
    (sin calle al otro lado) y los tramos de calle truncados en fondo
    de saco no llevan edificios mirando a la hierba o al mar. */
 const facesStreet=(x,y,w,h,facing)=>{
  if(facing==='N'){for(let d=1;d<=3;d++)for(let i=x;i<x+w;i++)if(isRoadT(M[y-d]&&M[y-d][i]))return true;}
  else if(facing==='S'){for(let d=1;d<=3;d++)for(let i=x;i<x+w;i++)if(isRoadT(M[y+h-1+d]&&M[y+h-1+d][i]))return true;}
  else if(facing==='W'){for(let d=1;d<=3;d++)for(let j=y;j<y+h;j++)if(isRoadT(M[j]&&M[j][x-d]))return true;}
  else{for(let d=1;d<=3;d++)for(let j=y;j<y+h;j++)if(isRoadT(M[j]&&M[j][x+w-1+d]))return true;}
  return false;
 };
 /* placeEdge(blk,edge,depth,house,ped): edificios en fila por un
    borde de la manzana, mirando hacia afuera (a la calle). Las
    esquinas quedan libres (1 tile): los edificios de dos bordes no
    se tocan. `ped` es la calle peatonal que cruza el interior (o
    null): ningún edificio se pone sobre su franja. Las casas (house)
    son 2-3x2 con 2 pisos y sin negocio. */
 const placeEdge=(blk,edge,depth,house,ped)=>{
  if(depth<2)return 0;
  const bx0=blk.x0+1,bx1=blk.x1-1,by0=blk.y0+1,by1=blk.y1-1;
  const facing=edge;
  /* hitsPath: el rectángulo del candidato cruza la franja de la calle
     peatonal (que recorre toda la manzana): se deja libre. Para un
     camino horizontal son sus filas; para uno vertical, sus columnas. */
  const hitsPath=(x,y,w,h)=>{
   if(!ped)return false;
   if(ped.horiz)return y<=ped.a1&&y+h-1>=ped.a0;
   return x<=ped.a1&&x+w-1>=ped.a0;
  };
  let n=0;
  if(edge==='N'||edge==='S'){
   let x=bx0+1;
   const xEnd=bx1-1;
   while(x<=xEnd){
    const w=house?2+((rnd()*2)|0):3+((rnd()*5)|0);
    const h=house?2:2+((rnd()*4)|0);
    const ww=Math.min(w,xEnd-x+1),hh=Math.min(h,depth);
    if(ww>=2&&hh>=2&&!hitsPath(x,edge==='N'?by0:by1-hh+1,ww,hh)){
     const y=edge==='N'?by0:by1-hh+1;
     if(facesStreet(x,y,ww,hh,facing)&&placeBuilding(x,y,ww,hh,facing,house?{floors:2,shop:false}:null))n++;
    }
    x+=ww+1+((rnd()*2)|0); /* 1-2 tiles de callejón entre edificios */
   }
  }else{
   let y=by0+1;
   const yEnd=by1-1;
   while(y<=yEnd){
    const w=house?2:2+((rnd()*4)|0);
    const h=house?2:3+((rnd()*5)|0);
    const hh=Math.min(h,yEnd-y+1),ww=Math.min(w,depth);
    if(ww>=2&&hh>=2&&!hitsPath(edge==='W'?bx0:bx1-ww+1,y,ww,hh)){
     const x=edge==='W'?bx0:bx1-ww+1;
     if(facesStreet(x,y,ww,hh,facing)&&placeBuilding(x,y,ww,hh,facing,house?{floors:2,shop:false}:null))n++;
    }
    y+=hh+1+((rnd()*2)|0);
   }
  }
  return n;
 };
 /* placeSpecial(sizes,opts,x0,y0,x1,y1): coloca un edificio especial
    (kiosco, nave, supermercado) en el primer hueco libre del área,
    probando varios tamaños de mayor a menor. La fachada mira al lado
    con calle (se comprueba con facesStreet; si ningún lado tiene
    calle cerca, no se coloca en esa posición: mejor sin edificio que
    mirando a la hierba). La diagonal o el mar pueden tapar el sitio
    preferido; buscar el hueco evita que el especial se quede sin
    edificio. Devuelve true si lo colocó. */
 const placeSpecial=(sizes,opts,x0,y0,x1,y1)=>{
  for(const sz of sizes){
   const w=sz[0],h=sz[1];
   for(let y=y0;y+h-1<=y1;y++)for(let x=x0;x+w-1<=x1;x++){
    let facing=null;
    for(const f of ['N','S','W','E'])if(facesStreet(x,y,w,h,f)){facing=f;break}
    if(!facing)continue;
    if(placeBuilding(x,y,w,h,facing,opts))return true;
   }
  }
  return false;
 };
 /* pickInterior(blk): qué va en el interior libre de la manzana,
    por semilla. Las casas llevan jardines; la cara abierta de un
    perimetro3 da a un jardín o a un parqueadero. */
 const pickInterior=(blk)=>{
  if(blk.type==='casas')return 'jardines';
  const r=hsU(blk.x0,blk.y0,232);
  if(blk.openFace)return r<0.5?'jardines':'parqueadero';
  return r<0.22?'plaza':r<0.44?'jardines':r<0.64?'parque':r<0.79?'parqueadero':'peatonal';
 };
 const ifree=(x,y)=>M[y]&&(M[y][x]===0||M[y][x]===1)&&!inWeedLot(x,y)&&!inPlaza(x,y);
 /* fillInterior(blk): rellena el interior de la manzana (el
    rectángulo con retranqueo de 1, menos donde cayeron los edificios:
    solo se tocan tiles libres) según blk.interior. La hierba que
    queda en un parque o unos jardines se registra en parkGrass para
    que la fase de suelo no la convierta en hormigón. */
 const fillInterior=(blk)=>{
  const ix0=blk.x0+1,ix1=blk.x1-1,iy0=blk.y0+1,iy1=blk.y1-1;
  const kind=blk.interior;
  /* RED2: la guarda de interior vacío no se aplica a la calle
     peatonal: su franja se pinta sobre el bloque entero (x0..x1),
     no sobre el interior, así que una manzana degenerada de 2
     baldosas (franja entre el límite de la ciudad y una calle, semilla
     1: x=202-203) también lleva su camino. Los bucles de mobiliario
     de la rama peatonal usan ix0..ix1 y simplemente no iteran. */
  if(kind!=='peatonal'&&(ix1<ix0||iy1<iy0))return;
  if(kind==='plaza'){
   for(let y=iy0;y<=iy1;y++)for(let x=ix0;x<=ix1;x++){
    if(!ifree(x,y))continue;
    const r=hsU(x,y,97);M[y][x]=r<0.6?49:r<0.8?48:50;
   }
   let nb=0;
   for(let y=iy0;y<=iy1&&nb<3;y++)for(let x=ix0;x<=ix1&&nb<3;x++)
    if((M[y][x]===49||M[y][x]===48)&&hsU(x,y,235)>0.8){M[y][x]=52;nb++}
   let np=0;
   for(let y=iy0;y<=iy1&&np<3;y++)for(let x=ix0;x<=ix1&&np<3;x++)
    if((M[y][x]===49||M[y][x]===48)&&hsU(x,y,236)>0.8){M[y][x]=53;np++}
   let nl=0;
   for(let y=iy0;y<=iy1&&nl<2;y++)for(let x=ix0;x<=ix1&&nl<2;x++)
    if((M[y][x]===49||M[y][x]===48)&&hsU(x,y,237)>0.88){M[y][x]=51;nl++}
  }else if(kind==='jardines'){
   for(let y=iy0;y<=iy1;y++)for(let x=ix0;x<=ix1;x++){
    if(!ifree(x,y))continue;
    const r=hsU(x,y,233);
    if(r<0.45)M[y][x]=58;else if(r<0.6)M[y][x]=59;
   }
   const horiz=hsU(blk.x0,blk.y0,238)>0.5;
   if(horiz){const cy=(iy0+iy1)>>1;for(let x=ix0;x<=ix1;x++)if(ifree(x,cy))M[cy][x]=48;}
   else{const cx=(ix0+ix1)>>1;for(let y=iy0;y<=iy1;y++)if(ifree(cx,y))M[y][cx]=48;}
   let nt=0;
   for(let y=iy0;y<=iy1&&nt<2;y++)for(let x=ix0;x<=ix1&&nt<2;x++)
    if(M[y]&&M[y][x]===0&&hsU(x,y,239)>0.85){M[y][x]=22;nt++}
   for(let y=iy0;y<=iy1;y++)for(let x=ix0;x<=ix1;x++)if(M[y]&&M[y][x]===0)parkGrass.add(x+','+y);
  }else if(kind==='parque'){
   const pcx=(ix0+ix1)>>1,pcy=(iy0+iy1)>>1;
   for(let x=ix0;x<=ix1;x++){if(ifree(x,pcy))M[pcy][x]=48;if(ifree(x,pcy+1))M[pcy+1][x]=48;}
   for(let y=iy0;y<=iy1;y++){if(ifree(pcx,y))M[y][pcx]=48;}
   let nt=0;
   for(let y=iy0;y<=iy1&&nt<6;y++)for(let x=ix0;x<=ix1&&nt<6;x++)
    if(M[y]&&M[y][x]===0&&hsU(x,y,240)>0.8){M[y][x]=hsU(x,y,241)>0.5?22:23;nt++}
   let nb=0;
   for(let y=iy0;y<=iy1&&nb<2;y++)for(let x=ix0;x<=ix1&&nb<2;x++)
    if(M[y][x]===48&&hsU(x,y,242)>0.85){M[y][x]=52;nb++}
   for(let y=iy0;y<=iy1;y++)for(let x=ix0;x<=ix1;x++)if(M[y]&&M[y][x]===0)parkGrass.add(x+','+y);
  }else if(kind==='parqueadero'){
   for(let y=iy0;y<=iy1;y++)for(let x=ix0;x<=ix1;x++)if(ifree(x,y))M[y][x]=44;
   const py=iy0+1;
   let nc=0;
   for(let x=ix0+1;x<=ix1-1&&nc<4;x+=3){
    if(M[py]&&M[py][x]===44){M[py][x]=14;nc++}
   }
   if(ix1-ix0>=10&&py+2<=iy1&&M[py+2]&&M[py+2][ix0+2]===44&&M[py+2][ix0+3]===44){M[py+2][ix0+2]=15;M[py+2][ix0+3]=15;}
  }else if(kind==='peatonal'){
   const ped=blk.ped;
   /* RED2: la franja se pinta sobre hierba/sendero (0/1) aunque cruce
      un lote de maleza o una plaza: ifree los excluye y dejaba huecos
      en el camino (semilla 1: plaza → suelo 44; semilla 7: maleza →
      hierba 0). Un camino peatonal cruza la maleza y la plaza; no se
      toca nada que no sea hierba/sendero. */
   const stripFree=(x,y)=>M[y]&&(M[y][x]===0||M[y][x]===1);
   if(ped.horiz){
    for(let x=blk.x0;x<=blk.x1;x++)for(let y=ped.a0;y<=ped.a1;y++)
     if(stripFree(x,y)){const r=hsU(x,y,97);M[y][x]=r<0.6?49:r<0.8?48:50;}
   }else{
    for(let y=blk.y0;y<=blk.y1;y++)for(let x=ped.a0;x<=ped.a1;x++)
     if(stripFree(x,y)){const r=hsU(x,y,97);M[y][x]=r<0.6?49:r<0.8?48:50;}
   }
   /* RED2: las bancas y farolas del interior NO van sobre la franja
      peatonal: una banca en una baldosa y una farola en la otra de
      la misma fila sellaban el camino (semilla 1: hueco en y=56). */
   const onPed=(x,y)=>ped.horiz?(y>=ped.a0&&y<=ped.a1):(x>=ped.a0&&x<=ped.a1);
   let nb=0;
   for(let y=iy0;y<=iy1&&nb<2;y++)for(let x=ix0;x<=ix1&&nb<2;x++)
    if((M[y][x]===49||M[y][x]===48)&&!onPed(x,y)&&hsU(x,y,243)>0.88){M[y][x]=52;nb++}
   let nl=0;
   for(let y=iy0;y<=iy1&&nl<2;y++)for(let x=ix0;x<=ix1&&nl<2;x++)
    if((M[y][x]===49||M[y][x]===48)&&!onPed(x,y)&&hsU(x,y,244)>0.88){M[y][x]=51;nl++}
  }
 };
 let bplaced=0;
 for(const blk of blocks){
  if(blk.type!=='perimetro'&&blk.type!=='perimetro3'&&blk.type!=='casas')continue;
  const house=blk.type==='casas';
  const dd=edgeDepths(blk);
  const openFace=blk.type==='perimetro3'?['N','S','E','W'][(hsU(blk.x0,blk.y0,231)*4)|0]:null;
  blk.openFace=openFace||null;
  const interior=pickInterior(blk);
  blk.interior=interior;
  /* Calle peatonal: su eje y su posición se deciden ANTES de colocar
     los edificios, para dejarle el hueco en las filas que cruza.
     RED2: la franja se elige por máxima tierra — en cada par de
     filas/columnas candidato se cuenta en cuántas posiciones al
     menos una de las 2 baldosas es tierra (0/1) o calle (11, p. ej.
     la diagonal, que también conecta). Gana la orientación con
     mejor cobertura (empate: la de la semilla); si ni la mejor
     llega al 70%, el interior pasa a ser parque (un camino con
     huecos en el mar no conecta). */
  let ped=null;
  if(interior==='peatonal'){
   const pathable=(x,y)=>{const t=M[y]&&M[y][x];return t===0||t===1||t===11;};
   const scoreH=(y)=>{let n=0;for(let x=blk.x0;x<=blk.x1;x++)if(pathable(x,y)||pathable(x,y+1))n++;return n;};
   const scoreV=(x)=>{let n=0;for(let y=blk.y0;y<=blk.y1;y++)if(pathable(x,y)||pathable(x+1,y))n++;return n;};
   const lenH=blk.x1-blk.x0+1,lenV=blk.y1-blk.y0+1;
   const midY=(blk.y0+blk.y1)/2,midX=(blk.x0+blk.x1)/2;
   let bestH={s:-1,y:0},bestV={s:-1,x:0};
   for(let y=blk.y0+1;y+1<=blk.y1-1;y++){const s=scoreH(y);if(s>bestH.s||(s===bestH.s&&Math.abs(y-midY)<Math.abs(bestH.y-midY)))bestH={s,y};}
   for(let x=blk.x0+1;x+1<=blk.x1-1;x++){const s=scoreV(x);if(s>bestV.s||(s===bestV.s&&Math.abs(x-midX)<Math.abs(bestV.x-midX)))bestV={s,x};}
   const covH=bestH.s/lenH,covV=bestV.s/lenV;
   if(Math.max(covH,covV)<0.7){blk.interior='parque';}
   else if(covH>covV||(covH===covV&&hsU(blk.x0,blk.y0,234)>0.5))ped={horiz:true,a0:bestH.y,a1:bestH.y+1};
   else ped={horiz:false,a0:bestV.x,a1:bestV.x+1};
  }
  blk.ped=ped;
  if(openFace!=='N')placeEdge(blk,'N',dd.dN,house,ped);
  if(openFace!=='S')placeEdge(blk,'S',dd.dS,house,ped);
  if(openFace!=='W')placeEdge(blk,'W',dd.dW,house,ped);
  if(openFace!=='E')placeEdge(blk,'E',dd.dE,house,ped);
  fillInterior(blk);
 }
 /* --- LOTES POR MANZANA (revisión v2026-11-24b, RED2) --- */
 /* Cada manzana tiene un tipo (ver blocks): 'perimetro', 'perimetro3'
    y 'casas' (ya construidas arriba, con su interior), 'vacio' (nada:
    hormigón con hierba, lo pone la fase de suelo), 'ruinas', 'granja',
    'basura', 'parque', 'gasolinera', 'fabrica' y 'supermercado'. Se
    rellenan aquí, ANTES de la fase de suelo, solo sobre hierba (0)
    que no sea lote baldío ni plaza: así el suelo de alrededor queda
    en hormigón y el lote se ve. Los edificios de los tipos especiales
    se colocan PRIMERO (sobre hierba, que es lo que exige
    placeBuilding) y el patio se pavimenta después. */
 const lotFree=(x,y)=>M[y]&&M[y][x]===0&&!inWeedLot(x,y)&&!inPlaza(x,y);
 for(const blk of blocks){
  if(blk.type==='ruinas'){
   /* 1-2 muros en ruinas (25) con una columna (26) o una estatua (27)
      encima y escombros (16) alrededor. */
   const nw=1+((hsU(blk.x0,blk.y0,210)*2)|0);
   for(let k=0;k<nw;k++){
    const wl=3+((hsU(blk.x0+k*7,blk.y0,211)*3)|0);
    const wx=blk.x0+1+((hsU(blk.x0,blk.y0+k*5,212)*Math.max(1,blk.x1-blk.x0-wl-1))|0);
    const wy=blk.y0+1+((hsU(blk.x0+k*3,blk.y0,213)*Math.max(1,blk.y1-blk.y0-3))|0);
    for(let i=0;i<wl;i++)if(lotFree(wx+i,wy))M[wy][wx+i]=25;
    if(lotFree(wx,wy-1)&&hsU(wx,wy,214)>0.5)M[wy-1][wx]=26;
    else if(lotFree(wx+wl-1,wy-1)&&hsU(wx,wy,215)>0.6)M[wy-1][wx+wl-1]=27;
   }
   let rb=0;
   for(let gy=blk.y0+1;gy<blk.y1&&rb<10;gy++)for(let gx=blk.x0+1;gx<blk.x1&&rb<10;gx++)
    if(hsU(gx,gy,216)>0.86&&lotFree(gx,gy)){M[gy][gx]=16;rb++}
  }else if(blk.type==='granja'){
   /* Huerto urbano: bancales de cultivo (58) en filas con caminos de
      tierra arada (59) entre ellos. El bancal ocupa como mucho 18x12
      de la manzana; el resto queda baldío (hormigón con hierba). */
   const fw=Math.min(18,blk.x1-blk.x0-1),fh=Math.min(12,blk.y1-blk.y0-1);
   for(let j=0;j<fh;j++)for(let i=0;i<fw;i++){
    const x=blk.x0+1+i,y=blk.y0+1+j;
    if(!lotFree(x,y))continue;
    M[y][x]=(j%4===3)?59:58;
   }
  }else if(blk.type==='basura'){
   /* Montones de basura (60), escombros (16) y cajas (4/18) en 3-5
      grupos dentro de la manzana. */
   const ng=3+((hsU(blk.x0,blk.y0,220)*3)|0);
   for(let k=0;k<ng;k++){
    const cx=blk.x0+1+((hsU(blk.x0+k*11,blk.y0,221)*Math.max(1,blk.x1-blk.x0-3))|0);
    const cy=blk.y0+1+((hsU(blk.x0,blk.y0+k*7,222)*Math.max(1,blk.y1-blk.y0-3))|0);
    for(let j=0;j<3;j++)for(let i=0;i<3;i++){
     const x=cx+i,y=cy+j,r=hsU(x,y,223);
     if(!lotFree(x,y))continue;
     if(r<0.45)M[y][x]=60;else if(r<0.7)M[y][x]=16;else if(r<0.88)M[y][x]=4;else M[y][x]=18;
    }
   }
  }else if(blk.type==='parque'){
   /* Parque natural: hierba que SE QUEDA (la fase de suelo lo exime
      por lotTypeAt y parkGrass), árboles, caminitos en cruz y bancas. */
   const px0=blk.x0+1,px1=blk.x1-1,py0=blk.y0+1,py1=blk.y1-1;
   const pcx=(px0+px1)>>1,pcy=(py0+py1)>>1;
   for(let x=px0;x<=px1;x++){if(lotFree(x,pcy))M[pcy][x]=48;if(pcy+1<=py1&&lotFree(x,pcy+1))M[pcy+1][x]=48;}
   for(let y=py0;y<=py1;y++){if(lotFree(pcx,y))M[y][pcx]=48;}
   let nt=0;
   for(let y=py0;y<=py1&&nt<8;y++)for(let x=px0;x<=px1&&nt<8;x++)
    if(lotFree(x,y)&&hsU(x,y,245)>0.8){M[y][x]=hsU(x,y,246)>0.5?22:23;nt++}
   let nb=0;
   for(let y=py0;y<=py1&&nb<3;y++)for(let x=px0;x<=px1&&nb<3;x++)
    if(M[y][x]===48&&hsU(x,y,247)>0.8){M[y][x]=52;nb++}
   for(let y=py0;y<=py1;y++)for(let x=px0;x<=px1;x++)if(M[y]&&M[y][x]===0)parkGrass.add(x+','+y);
  }else if(blk.type==='gasolinera'){
   /* Explanada pavimentada (44) + acceso de asfalto (11) desde la
      calle sur + kiosco pequeño (36, negocio, mirando al norte) +
      cartel (64) + 2-3 coches. SIN surtidores nuevos: el cartel, la
      explanada y el kiosco transmiten "gasolinera". */
   const gx0=blk.x0+1,gx1=blk.x1-1,gy0=blk.y0+1,gy1=blk.y1-1;
   placeSpecial([[3,2],[2,2]],{floors:2,shop:true},gx0,gy0,gx1,gy1);
   for(let y=gy0;y<=gy1;y++)for(let x=gx0;x<=gx1;x++)if(lotFree(x,y))M[y][x]=44;
   const ax2=gx0+(((gx1-gx0)/2)|0);
   for(let y=gy1;y<=blk.y1;y++)for(let x=ax2;x<=ax2+1;x++)
    if(M[y]&&(M[y][x]===0||M[y][x]===44))M[y][x]=11;
   if(M[gy1]&&M[gy1][ax2+4]===44)M[gy1][ax2+4]=64;
   let nc=0;
   for(let x=gx0+2;x<=gx1-1&&nc<3;x+=4){
    if(M[gy0+3]&&M[gy0+3][x]===44){M[gy0+3][x]=14;nc++}
   }
  }else if(blk.type==='fabrica'){
   /* Nave GRANDE (36) junto al borde norte, mirando a la calle, +
      patio de contenedores (35) + muros (25) + patio pavimentado
      (44). Sin chimenea nueva: se usa lo que hay. */
   const fx0=blk.x0+1,fx1=blk.x1-1,fy0=blk.y0+1,fy1=blk.y1-1;
   const fw=Math.min(10,fx1-fx0-1),fh=Math.min(6,fy1-fy0-3);
   placeSpecial([[fw,fh],[8,4],[6,3]],{floors:3,shop:false},fx0,fy0,fx1,fy1);
   for(let y=fy0;y<=fy1;y++)for(let x=fx0;x<=fx1;x++)if(lotFree(x,y))M[y][x]=44;
   let placed35=0;
   for(let y=fy0+fh+2;y<=fy1-1&&placed35<6;y+=2)for(let x=fx0+1;x<=fx1-1&&placed35<6;x+=3){
    if(M[y]&&M[y][x]===44){M[y][x]=35;placed35++}
   }
   for(let y=fy0+fh+1;y<=Math.min(fy1,fy0+fh+4);y++)if(M[y]&&M[y][fx0]===44)M[y][fx0]=25;
  }else if(blk.type==='supermercado'){
   /* Edificio GRANDE (36, negocio) junto al borde norte, mirando a
      la calle, + estacionamiento (44 con coches 14/15 en filas). */
   const sx0=blk.x0+1,sx1=blk.x1-1,sy0=blk.y0+1,sy1=blk.y1-1;
   const sw=Math.min(9,sx1-sx0-1),sh=Math.min(5,sy1-sy0-3);
   placeSpecial([[sw,sh],[7,4],[5,3]],{floors:2,shop:true},sx0,sy0,sx1,sy1);
   for(let y=sy0;y<=sy1;y++)for(let x=sx0;x<=sx1;x++)if(lotFree(x,y))M[y][x]=44;
   let parked=0;
   for(let y=sy0+sh+2;y<=sy1-1&&parked<6;y+=2)for(let x=sx0+2;x<=sx1-1&&parked<6;x+=3){
    if(M[y]&&M[y][x]===44){M[y][x]=14;parked++}
   }
  }
 }
 /* --- SUELO DE LA CIUDAD: hormigón (44), no hierba ni desierto --- */
 /* Todo lo que queda en hierba dentro de la ciudad (entre edificios
    y calles) es acera de hormigón, salvo unos lotes baldíos con
    maleza que se dejan en hierba para que la ciudad no sea una
    plancha gris sin vida (ahí pueden salir árboles y arbustos). Y
    cualquier resto de desierto (arena 32, cactus 33, tierra 13) que
    quedara dentro de la ciudad se convierte en hormigón: en la ciudad
    no hay baldosas ni objetos de desierto (v2026-11-24b). */
 for(let y=cityY0;y<=cityY1;y++)for(let x=cityX0;x<=cityX1;x++){
  if(!M[y])continue;
  if(M[y][x]===0&&!inWeedLot(x,y)){
   /* Lote baldío o resto de una granja: queda un 30% en hierba
      (maleza), no una plancha gris uniforme. */
   const lt=lotTypeAt(x,y);
   /* RED2: un parque natural es hierba (toda, no el 30%) y el interior
      verde de un parque o unos jardines dentro de una manzana de
      perimetro tampoco se pavimenta (parkGrass). */
   if(lt==='parque')continue;
   if(parkGrass.has(x+','+y))continue;
   if((lt==='vacio'||lt==='granja')&&hsU(x,y,203)<0.30)continue;
   M[y][x]=44;
  }
  else if(M[y][x]===32||M[y][x]===33||M[y][x]===13)M[y][x]=44;
 }
 /* --- VEHÍCULOS (14 coche, 15 furgoneta, 56 quemado, 57 volcado) --- */
 /* Nunca forman recintos: van sobre el asfalto de las calles
    HORIZONTALES (el coche se dibuja en horizontal), 1 por carril, y
    el carril vecino queda libre (la calle tiene 2-3 tiles de ancho). */
 const nearVeh=(x,y)=>{for(let j=y-1;j<=y+1;j++)for(let i=x-1;i<=x+1;i++)if(M[j]&&M[j][i]!==undefined&&(M[j][i]===14||M[j][i]===15||M[j][i]===56||M[j][i]===57||M[j][i]===61||M[j][i]===62||M[j][i]===63||(M[j][i]>=66&&M[j][i]<=72)||M[j][i]===77))return true;return false};
 /* Una calle H tiene que tener al menos 2 de ancho para llevar un
    vehículo: en una callejuela de 1 tile el coche la sellaría (y el
    reparador de bolsillos tendría que quitarlo). */
 const wideH=(x,y)=>streetOrient(x,y)==='H'&&roadRun(x,y)[1]>=2;
 let cars=0,cg=0;
 while(cars<26&&cg++<1200){
  const x=cityX0+2+(rnd()*(cityX1-cityX0-4)|0),y=cityY0+2+(rnd()*(cityY1-cityY0-4)|0);
  if(M[y]&&M[y][x]===11&&wideH(x,y)&&!nearVeh(x,y)){M[y][x]=14;cars++}}
 let vans=0,vg=0;
 while(vans<10&&vg++<900){
  const x=cityX0+2+(rnd()*(cityX1-cityX0-5)|0),y=cityY0+2+(rnd()*(cityY1-cityY0-4)|0);
  if(M[y]&&M[y][x]===11&&M[y][x+1]===11&&wideH(x,y)&&wideH(x+1,y)&&!nearVeh(x,y)&&!nearVeh(x+1,y)){M[y][x]=15;M[y][x+1]=15;vans++}}
 let burnt=0,bg=0;
 while(burnt<6&&bg++<600){
  const x=cityX0+2+(rnd()*(cityX1-cityX0-4)|0),y=cityY0+2+(rnd()*(cityY1-cityY0-4)|0);
  if(M[y]&&M[y][x]===11&&wideH(x,y)&&!nearVeh(x,y)){M[y][x]=56;burnt++}}
 let over=0,og=0;
 while(over<4&&og++<600){
  const x=cityX0+2+(rnd()*(cityX1-cityX0-4)|0),y=cityY0+2+(rnd()*(cityY1-cityY0-4)|0);
  if(M[y]&&M[y][x]===11&&wideH(x,y)&&!nearVeh(x,y)){M[y][x]=57;over++}}
 /* --- VEHÍCULOS NUEVOS (revisión v2026-11-24b): ADICIONALES a los
    26 coches + 10 furgonetas + 6 quemados + 4 volcados (que no se
    tocan). Camión (61) y autobús (62): 2 tiles como la furgoneta.
    Taxi (63): 1 tile. Todos en calles HORIZONTALES de ancho >=2. */
 let trucks=0,tg2=0;
 while(trucks<4&&tg2++<900){
  const x=cityX0+2+(rnd()*(cityX1-cityX0-5)|0),y=cityY0+2+(rnd()*(cityY1-cityY0-4)|0);
  if(M[y]&&M[y][x]===11&&M[y][x+1]===11&&wideH(x,y)&&wideH(x+1,y)&&!nearVeh(x,y)&&!nearVeh(x+1,y)){M[y][x]=61;M[y][x+1]=61;trucks++}}
 let buses=0,busg=0;
 while(buses<3&&busg++<900){
  const x=cityX0+2+(rnd()*(cityX1-cityX0-5)|0),y=cityY0+2+(rnd()*(cityY1-cityY0-4)|0);
  if(M[y]&&M[y][x]===11&&M[y][x+1]===11&&wideH(x,y)&&wideH(x+1,y)&&!nearVeh(x,y)&&!nearVeh(x+1,y)){M[y][x]=62;M[y][x+1]=62;buses++}}
 let taxis=0,taxg=0;
 while(taxis<6&&taxg++<900){
  const x=cityX0+2+(rnd()*(cityX1-cityX0-4)|0),y=cityY0+2+(rnd()*(cityY1-cityY0-4)|0);
  if(M[y]&&M[y][x]===11&&wideH(x,y)&&!nearVeh(x,y)){M[y][x]=63;taxis++}}
 /* PILOTO KIT MODULAR: vehículos y objetos nuevos SOLO en las
    manzanas piloto y sus calles pegadas. Horizontales en calles
    horizontales, verticales en calles verticales (siempre
    cenitales, se ve el techo). Objetos en aceras del interior con
    paso libre alrededor, para no sellar caminos. */
 {const vehH=[77,67,69,72],vehV=[66,68,70,71],objTiles=[73,74,75,76];let bi=0;
  for(const b of blocks){
   if(!b.pilot)continue;
   let placedH=0,placedV=0;
   /* Vehículos del doble de tamaño: ocupan 2 baldosas (64 px de
      largo), como la furgoneta y el camión. */
   for(let y=b.y0-3;y<=b.y1+3&&(placedH<2||placedV<2);y++)for(let x=b.x0-3;x<=b.x1+3&&(placedH<2||placedV<2);x++){
    if(!M[y]||M[y][x]!==11||nearVeh(x,y))continue;
    const o=streetOrient(x,y);
    if(o==='H'&&placedH<2&&M[y][x+1]===11&&wideH(x,y)&&wideH(x+1,y)&&!nearVeh(x+1,y)){const vt=vehH[(placedH+bi)%vehH.length];M[y][x]=vt;M[y][x+1]=vt;placedH++}
    else if(o==='V'&&placedV<2&&M[y+1]&&M[y+1][x]===11&&streetOrient(x,y+1)==='V'&&roadRun(x,y)[0]>=2&&roadRun(x,y+1)[0]>=2&&!nearVeh(x,y+1)){const vt=vehV[(placedV+bi)%vehV.length];M[y][x]=vt;M[y+1][x]=vt;placedV++}
   }
   bi++;
   let objs=0;
   for(let y=b.y0+1;y<=b.y1-1&&objs<4;y++)for(let x=b.x0+1;x<=b.x1-1&&objs<4;x++){
    if(M[y][x]!==44)continue;
    let free=0;for(const d of [[1,0],[-1,0],[0,1],[0,-1]]){const n=M[y+d[1]]&&M[y+d[1]][x+d[0]];if(n===44||n===11||n===48||n===49||n===50)free++}
    if(free>=3&&hsU(x,y,301)>0.55){M[y][x]=objTiles[objs++%objTiles.length]}
   }
  }}
 /* Semáforos (34) en las esquinas de los cruces: sobre la acera (44),
    no sobre el asfalto (antes ocupaban un tile de calle y la
    estrechaban a la mitad). 1 por cruce. */
 const crossings=[];
 for(const a of streets)for(const b of streets){
  if(a.y1-a.y0<a.x1-a.x0&&b.x1-b.x0<b.y1-b.y0){ /* a horizontal, b vertical */
   const cx0=Math.max(a.x0,b.x0),cx1=Math.min(a.x1,b.x1),cy0=Math.max(a.y0,b.y0),cy1=Math.min(a.y1,b.y1);
   if(cx0<=cx1&&cy0<=cy1)crossings.push([cx0,cy0,cx1,cy1]);
  }
 }
 let tls=0,tg=0;
 while(tls<6&&tg++<300&&crossings.length){
  const c=crossings[(rnd()*crossings.length)|0];
  const corners=[[c[0]-1,c[1]-1],[c[2]+1,c[1]-1],[c[0]-1,c[2]+1],[c[2]+1,c[2]+1]];
  const cn=corners[(rnd()*4)|0],x=cn[0],y=cn[1];
  if(M[y]&&M[y][x]===44){M[y][x]=34;tls++}}
 /* Contenedores (35) sueltos sobre el hormigón de la ciudad (no en
    las calles ni sobre la hierba). */
 const nearCont=(x,y)=>{for(let j=y-1;j<=y+1;j++)for(let i=x-1;i<=x+1;i++)if(M[j]&&M[j][i]===35)return true;return false};
 let conts=0,cog=0;
 while(conts<8&&cog++<400){
  const x=cityX0+(rnd()*(cityX1-cityX0)|0),y=cityY0+(rnd()*(cityY1-cityY0)|0);
  if(M[y]&&M[y][x]===44&&!nearCont(x,y)){M[y][x]=35;conts++}}
 /* Basura suelta (60) junto a los contenedores (revisión v2026-11-24b). */
 let loose=0,log2=0;
 while(loose<4&&log2++<300){
  const x=cityX0+(rnd()*(cityX1-cityX0)|0),y=cityY0+(rnd()*(cityY1-cityY0)|0);
  if(M[y]&&M[y][x]===44&&nearCont(x,y)){M[y][x]=60;loose++}}
 /* --- CAMINITOS Y PLAZAS (48/49/50): los callejones entre edificios
    se pavimentan con piedra (48), baldosa de plaza (49) o baldosa
    agrietada (50), distintos del hormigón gris (44); las plazas se
    pavimentan enteras en damero. --- */
 for(let y=cityY0;y<=cityY1;y++)for(let x=cityX0;x<=cityX1;x++){
  if(M[y][x]!==44)continue;
  const lr=M[y][x-1]===36&&M[y][x+1]===36,ud=M[y-1]&&M[y-1][x]===36&&M[y+1]&&M[y+1][x]===36;
  if(lr||ud){const r=hsU(x,y,96);M[y][x]=r<0.7?48:r<0.85?49:50}
 }
 for(let y=cityY0;y<=cityY1;y++)for(let x=cityX0;x<=cityX1;x++){
  if(M[y][x]!==44)continue;
  let pn=0;for(const d of [[1,0],[-1,0],[0,1],[0,-1]]){const t=M[y+d[1]]&&M[y+d[1]][x+d[0]];if(t===48||t===49||t===50)pn++}
  if(pn>=2&&hsU(x,y,99)>0.5){const r=hsU(x,y,100);M[y][x]=r<0.7?48:r<0.85?49:50}
 }
 for(const q of plazaRects)for(let j=q[1];j<q[1]+q[3];j++)for(let i=q[0];i<q[0]+q[2];i++){
  if(M[j][i]===44){const r=hsU(i,j,97);M[j][i]=r<0.6?49:r<0.8?48:50}
 }
 /* --- VALLAS (45/46/47) bordeando los caminitos --- */
 /* Tramos cortos (2-4) sobre hormigón junto a un muro, de madera,
    metal o ladrillo, bordeando los callejones (los callejones SON los
    caminitos peatonales; las vallas van pegadas a sus muros y dejan
    siempre 1 tile libre al lado, así que nunca sellan un paso; el
    reparador de bolsillos puede quitar una valla si algo quedara
    aislado). Las candidatas se ordenan por hsU (reparto uniforme por
    toda la ciudad) y se toman hasta 48: con muestreo aleatorio solo
    salían 4-17 porque los tiles válidos son ~1 de cada 100. */
 const fenceOk=(x,y)=>M[y]&&M[y][x]===44&&(M[y][x-1]===36||M[y][x+1]===36||(M[y-1]&&M[y-1][x]===36)||(M[y+1]&&M[y+1][x]===36));
 const fenceStarts=[];
 for(let y=cityY0+1;y<cityY1;y++)for(let x=cityX0+1;x<cityX1;x++)if(fenceOk(x,y))fenceStarts.push([x,y,hsU(x,y,101)]);
 fenceStarts.sort((a,b)=>a[2]-b[2]);
 let fences=0;
 for(const st of fenceStarts){
  if(fences>=48)break;
  const x=st[0],y=st[1];
  if(!fenceOk(x,y))continue;
  if(FENCE_T.includes(M[y][x-1])||(M[y-1]&&FENCE_T.includes(M[y-1][x])))continue;
  const alongY=(M[y][x-1]===36||M[y][x+1]===36);
  const len=2+((hsU(x,y,99)*3)|0),ft=45+((hsU(x+31,y+17,100)*3)|0);
  for(let k=0;k<len&&fences<48;k++){
   const fx=alongY?x:x+k,fy=alongY?y+k:y;
   if(!fenceOk(fx,fy))break;
   M[fy][fx]=ft;fences++;
  }
 }
 /* --- FAROLAS (51), BANCAS (52) Y JARDINERAS (53) --- */
 /* Farolas en la acera junto a la calle; bancas en las plazas o contra
    un muro; jardineras en las plazas o contra un muro. Son sólidos,
    pero van en acera ancha, nunca en un callejón de 1 tile. */
 const nearRoad=(x,y)=>{for(const d of [[1,0],[-1,0],[0,1],[0,-1]]){const t=M[y+d[1]]&&M[y+d[1]][x+d[0]];if(isRoadT(t))return true}return false};
 let lamps=0,lag=0;
 while(lamps<14&&lag++<500){
  const x=cityX0+(rnd()*(cityX1-cityX0)|0),y=cityY0+(rnd()*(cityY1-cityY0)|0);
  if(M[y]&&M[y][x]===44&&nearRoad(x,y)){M[y][x]=51;lamps++}}
 let bench=0,beg=0;
 while(bench<10&&beg++<500){
  const x=cityX0+(rnd()*(cityX1-cityX0)|0),y=cityY0+(rnd()*(cityY1-cityY0)|0);
  if(M[y]&&M[y][x]===44&&(inPlaza(x,y)||(M[y-1]&&M[y-1][x]===36))){M[y][x]=52;bench++}}
 let plant=0,plag=0;
 while(plant<12&&plag++<500){
  const x=cityX0+(rnd()*(cityX1-cityX0)|0),y=cityY0+(rnd()*(cityY1-cityY0)|0);
  if(M[y]&&M[y][x]===44&&(inPlaza(x,y)||(M[y+1]&&M[y+1][x]===36))){M[y][x]=53;plant++}}
 /* --- CARTEL PUBLICITARIO (64) E HIDRANTE (65) (revisión v2026-11-24b) --- */
 /* Carteles en la acera junto a la calle o en las plazas; hidrantes en
    la acera junto a la calle. Sólidos, pero van sobre hormigón ancho,
    nunca en un callejón de 1 tile. */
 let signs=0,sg3=0;
 while(signs<6&&sg3++<500){
  const x=cityX0+(rnd()*(cityX1-cityX0)|0),y=cityY0+(rnd()*(cityY1-cityY0)|0);
  if(M[y]&&M[y][x]===44&&(nearRoad(x,y)||inPlaza(x,y))){M[y][x]=64;signs++}}
 let hyds=0,hg=0;
 while(hyds<8&&hg++<500){
  const x=cityX0+(rnd()*(cityX1-cityX0)|0),y=cityY0+(rnd()*(cityY1-cityY0)|0);
  if(M[y]&&M[y][x]===44&&nearRoad(x,y)){M[y][x]=65;hyds++}}
 /* --- ALCANTARILLAS (54) Y CHARCOS (55) --- */
 /* Alcantarillas en la calle o en la acera; charcos en la acera junto
    a un muro (a la sombra del edificio). */
 let mh=0,mg=0;
 while(mh<10&&mg++<400){
  const x=cityX0+(rnd()*(cityX1-cityX0)|0),y=cityY0+(rnd()*(cityY1-cityY0)|0);
  if(M[y]&&(M[y][x]===11||M[y][x]===44)){M[y][x]=54;mh++}}
 let pud=0,pug=0;
 while(pud<12&&pug++<400){
  const x=cityX0+(rnd()*(cityX1-cityX0)|0),y=cityY0+(rnd()*(cityY1-cityY0)|0);
  if(M[y]&&M[y][x]===44&&nearRuin(x,y)){M[y][x]=55;pud++}}
 /* Losas agrietadas y escombros sobre el asfalto (decoración, no bloquean). */
 for(let i=0;i<90;i++){const x=cityX0+(rnd()*(cityX1-cityX0)|0),y=cityY0+(rnd()*(cityY1-cityY0)|0);if(M[y]&&M[y][x]===11)M[y][x]=12}
 for(let i=0;i<60;i++){const x=cityX0+(rnd()*(cityX1-cityX0)|0),y=cityY0+(rnd()*(cityY1-cityY0)|0);if(M[y]&&M[y][x]===11)M[y][x]=16}
 /* Escombros en las aceras junto a los edificios (restos de la ruina). */
 for(let i=0;i<20;i++){const x=cityX0+(rnd()*(cityX1-cityX0)|0),y=cityY0+(rnd()*(cityY1-cityY0)|0);if(M[y]&&M[y][x]===44&&nearRuin(x,y))M[y][x]=16}
 }
 /* --- RUINAS DE PIEDRA (25/26/27) pequeñas en pradera y bosque --- */
 let statuePlaced=false;
 const placeRuin=(x,y,w,h)=>{let ok=true;for(let j=y;j<y+h&&ok;j++)for(let i=x;i<x+w&&ok;i++)if(!M[j]||M[j][i]!==0)ok=false;if(!ok)return false;
  for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)M[j][i]=25;
  const edge=[];for(let i=x+1;i<x+w-1;i++){edge.push([i,y]);edge.push([i,y+h-1])}for(let j=y+1;j<y+h-1;j++){edge.push([x,j]);edge.push([x+w-1,j])}
  for(let i=edge.length-1;i>0;i--){const j=(rnd()*(i+1))|0;const tmp=edge[i];edge[i]=edge[j];edge[j]=tmp}
  if(!statuePlaced&&edge.length>=2){const s=edge.pop();M[s[1]][s[0]]=27;statuePlaced=true}
  else if(rnd()<.4&&edge.length){const s=edge.pop();M[s[1]][s[0]]=27}
  const cols=1+((rnd()*2)|0);for(let k=0;k<cols&&edge.length;k++){const c=edge.pop();M[c[1]][c[0]]=26}
  return true};
 let placed=0,guard=0;
 while(placed<6&&guard++<400){const w=2+(rnd()*3|0),h=2+(rnd()*2|0),x=Math.round((50+rnd()*200)*MAPK),y=Math.round((400+rnd()*140)*MAPK);if(x+w>=MW-1||y+h>=MH-1)continue;if(placeRuin(x,y,w,h))placed++}
 placed=0;guard=0;
 while(placed<4&&guard++<300){const w=2+(rnd()*3|0),h=2+(rnd()*2|0),x=Math.round((220+rnd()*180)*MAPK),y=Math.round((220+rnd()*180)*MAPK);if(x+w>=MW-1||y+h>=MH-1)continue;if(BM[y*MW+x]!==4)continue;if(placeRuin(x,y,w,h))placed++}
 /* Gancho de regeneración del dato precalculado (fase 4): con
    window.__TERRAIN_CAPTURE=1 antes de buildMap, deja la foto del
    terreno fijo en window.__terrainSnapshot. No afecta al juego. */
 if(MAPN>600&&typeof window!=='undefined'&&window.__TERRAIN_CAPTURE){
  const flat=new Uint8Array(MW*MH);
  for(let y=0;y<MH;y++)for(let x=0;x<MW;x++)flat[y*MW+x]=M[y][x];
  window.__terrainSnapshot={seed:terrainSeed,n:MAPN,spawn:[spawnTX,spawnTY],
   m:Array.from(flat),bm:Array.from(BM),streamRows:streamRows,swampPools:swampPools,
   cityBlocks:cityBlocks,bFacing:Array.from(bFacing),bFloors:Array.from(bFloors),bShop:Array.from(bShop)};
 }
}
function _buildMapContenido(){
 const cityX0=Math.round(200*MAPK),cityX1=Math.round(450*MAPK),cityY0=Math.round(50*MAPK),cityY1=Math.round(200*MAPK);
 /* --- VEGETACIÓN Y OBJETOS POR BIOMA (lejos del spawn) ---
    Desde aquí manda la semilla del jugador: árboles, objetos y
    recursos cambian; el terreno/biomas/ciudad ya quedaron fijos. */
 rs=contentSeed;
 const far=(x,y)=>Math.hypot(x-spawnTX,y-spawnTY)>6;
 const nearTile=(x,y,t)=>{for(let j=y-1;j<=y+1;j++)for(let i=x-1;i<=x+1;i++)if(M[j]&&M[j][i]===t)return true;return false};
 const scatter=(n,t,cond)=>{n=Math.round(n*MAPK*MAPK);let c=0,g=0;while(c<n&&g++<4000*MAPK*MAPK){const x=1+(rnd()*(MW-2)|0),y=1+(rnd()*(MH-2)|0);if(far(x,y)&&cond(x,y)){M[y][x]=t;c++}}};
 /* Desierto: cactus con distancia (no pegados) y rocas. Nunca dentro de
    la ciudad (v2026-11-24b: en la ciudad no hay objetos de desierto). */
 const inCityRect=(x,y)=>x>=cityX0&&x<=cityX1&&y>=cityY0&&y<=cityY1;
 scatter(50,33,(x,y)=>M[y][x]===32&&BM[y*MW+x]===1&&biomeInf(x,y,1)>.14&&!nearTile(x,y,33)&&!inCityRect(x,y)); /* cactus SOLO en bioma desierto  */
 /* Mezquites del desierto (tile 22 con BM de desierto: treeSpecies
    los dibuja como mezquite). */
 scatter(12,22,(x,y)=>M[y][x]===32&&BM[y*MW+x]===1&&biomeInf(x,y,1)>.10&&!nearTile(x,y,22)&&!nearTile(x,y,33)&&!inCityRect(x,y)); /* desierto: pocos árboles (2/10) */
 scatter(30,5,(x,y)=>M[y][x]===32&&!nearRuin(x,y)&&!inCityRect(x,y));
 /* Sin parches de tierra (13) en el desierto: se veían como baldosas cafés. */
 /* Jungla (densa): palmeras, árboles frondosos, plataneras y bambú. */
 scatter(220,21,(x,y)=>M[y][x]===0&&BM[y*MW+x]===3&&biomeInf(x,y,3)>.16); /* jungla: muchos árboles (10/10) */
 scatter(190,22,(x,y)=>M[y][x]===0&&BM[y*MW+x]===3&&biomeInf(x,y,3)>.08);
 scatter(140,30,(x,y)=>M[y][x]===0&&BM[y*MW+x]===3&&biomeInf(x,y,3)>.14);
 scatter(140,31,(x,y)=>M[y][x]===0&&BM[y*MW+x]===3&&biomeInf(x,y,3)>.14);
 /* Bosque frondoso: 1 árbol por celda de 5x5 (distancia CONSIDERABLE,
    huecos caminables amplios, que no bloquee el camino de nadie). */
 for(const _fr of [[220,420,220,420],[220,420,20,230]])
 for(let cy2=Math.round(_fr[2]*MAPK);cy2<Math.round(_fr[3]*MAPK);cy2+=6)for(let cx2=Math.round(_fr[0]*MAPK);cx2<Math.round(_fr[1]*MAPK);cx2+=6){
  if(rnd()<0.35)continue; /* bosque: 5-6/10, menos denso que la jungla */
  const tx=cx2+2+((rnd()*3|0)-1),ty=cy2+2+((rnd()*3|0)-1);
  if(tx<2||ty<2||tx>=MW-2||ty>=MH-2)continue;
  if(BM[ty*MW+tx]!==4||M[ty][tx]!==0)continue;
  if(!far(tx,ty))continue;
  M[ty][tx]=rnd()<0.5?22:23}
 scatter(40,6,(x,y)=>M[y][x]===0&&BM[y*MW+x]===4);
 /* Pantano: cipreses/sauces en el suelo (42) y manglares SOLO dentro
    del agua bajita de la orilla de las pozas moradas (tile 100 =
    agua 40 con manglar; en tierra no,
    solo pantanos, no muchos). Candidato válido: poza de pantano,
    vecino de tierra de pantano al norte/este/oeste (orilla somera),
    agua también al sur (la base de raíces queda sumergida) y
    varios vecinos de agua (no un charquito aislado). Máx. 2 por
    poza, 12 por mundo y separados entre sí. */
 scatter(260,42,(x,y)=>M[y][x]===41&&BM[y*MW+x]===5&&biomeInf(x,y,5)>.10&&!nearTile(x,y,42)); /* pantano: 5-6/10 */
 {const cand=[];
  for(let y=2;y<MH-2;y++)for(let x=2;x<MW-2;x++){
   if(M[y][x]!==40||BM[y*MW+x]!==5||!far(x,y))continue;
   if(M[y+1][x]!==40)continue; /* agua al sur: raíces en el agua */
   const landN=[M[y-1][x],M[y][x-1],M[y][x+1]].some(t=>t===41||t===42);
   if(!landN)continue; /* pegado a la orilla, no en lo profundo */
   let watN=0;for(let j=y-1;j<=y+1;j++)for(let i=x-1;i<=x+1;i++)if(M[j][i]===40)watN++;
   if(watN<4)continue;
   const pi=swampPools.findIndex(p=>poolIn(p,x,y));if(pi<0)continue;
   cand.push([x,y,pi])}
  for(let i=cand.length-1;i>0;i--){const j=(rnd()*(i+1))|0;const tmp=cand[i];cand[i]=cand[j];cand[j]=tmp}
  const placed=[],perPool={};
  for(const c of cand){
   if(placed.length>=12)break;
   if((perPool[c[2]]||0)>=2)continue;
   if(placed.some(q=>Math.hypot(q[0]-c[0],q[1]-c[1])<4))continue;
   M[c[1]][c[0]]=100;placed.push(c);perPool[c[2]]=(perPool[c[2]]||0)+1}}
 /* Jacarandás del pantano (tile 22 con BM de pantano: treeSpecies
    los dibuja morados solo aquí; fuera del pantano ya no salen). */
 scatter(70,22,(x,y)=>M[y][x]===41&&BM[y*MW+x]===5&&biomeInf(x,y,5)>.12&&!nearTile(x,y,22));
 /* Pradera: flores, arbustos y pocos árboles (abierta, no bloquea). */
 scatter(80,7,(x,y)=>M[y][x]===0&&BM[y*MW+x]===0);
 scatter(60,6,(x,y)=>M[y][x]===0&&BM[y*MW+x]===0);
 scatter(1500,22,(x,y)=>M[y][x]===0&&BM[y*MW+x]===0&&radInfAt(x,y)<.18&&!nearTile(x,y,22)); /* pradera: 7/10 */
 /* Ribera: sauces y álamos junto al río y el lago (treeSpecies los
    elige por cercanía al agua). */
 scatter(26,22,(x,y)=>M[y][x]===0&&BM[y*MW+x]!==7&&radInfAt(x,y)<.15&&!nearTile(x,y,22)&&(nearTile(x,y,37)||nearTile(x,y,43)));
 /* Ciudad: algunos árboles en la hierba entre edificios. */
 scatter(10,22,(x,y)=>M[y][x]===0&&BM[y*MW+x]===2);
 /* Palmeras en la playa (como antes). */
 scatter(40,21,(x,y)=>(M[y][x]===20||(M[y][x]===0&&nearSand(x,y)))&&BM[y*MW+x]!==7&&BM[y*MW+x]!==6&&radInfAt(x,y)<.08&&(MAPN<=600||(coastField&&coastField[y*MW+x]<=coastSandField[y*MW+x]+1.6)));
 /* Rocas sueltas (no junto a ruinas, para no taponar). */
 scatter(30,5,(x,y)=>M[y][x]===0&&!nearRuin(x,y));
 /* Fase 2: microdetalles extra del perfil (semilla+personaje+inicio).
    Solo se suma sobre la base: los conteos mínimos de cada bioma no
    bajan y todo lo extra es caminable salvo unas pocas rocas. */
 scatter(worldProfile.extraFlowers,7,(x,y)=>M[y][x]===0&&(BM[y*MW+x]===0||BM[y*MW+x]===4));
 scatter(worldProfile.extraBushes,6,(x,y)=>M[y][x]===0&&BM[y*MW+x]!==1&&BM[y*MW+x]!==5&&BM[y*MW+x]!==7&&radInfAt(x,y)<.18);
 scatter(worldProfile.extraRocks,5,(x,y)=>M[y][x]===0&&!nearRuin(x,y));
 /* Cajas en posiciones aleatorias de tierra (se reponen cada oleada). */
 const grassSpots=[];for(let y=0;y<MH;y++)for(let x=0;x<MW;x++)if(M[y][x]===0&&far(x,y)&&!nearRuin(x,y))grassSpots.push([x,y]);
 for(let i=grassSpots.length-1;i>0;i--){const j=(rnd()*(i+1))|0;const tmp=grassSpots[i];grassSpots[i]=grassSpots[j];grassSpots[j]=tmp}
 const _woodA=grassSpots.splice(0,30);METAL_CRATES=grassSpots.splice(0,25);const _woodB=grassSpots.splice(0,20);MILITARY_CRATES=grassSpots.splice(0,20);
 CRATES=_woodA.concat(_woodB);CARDBOARD_CRATES=[];
 CRATES.forEach(([x,y])=>M[y][x]=4);METAL_CRATES.forEach(([x,y])=>M[y][x]=10);MILITARY_CRATES.forEach(([x,y])=>M[y][x]=18);
 rs=(terrainSeed^0x51ab3)>>>0||1; /* faro y naufragio: estructuras fijas */
 /* Faro en la costa: un tile de tierra junto a la arena, lejos del spawn
    y de las ruinas, con hierba o arena despejada alrededor (no cierra
    caminos). No va en la ciudad ni en el pantano. */
 lighthouse=null;let lg=0;
 while(!lighthouse&&lg++<800){const a=rnd()*6.283185307,r2=islandR(a)-sandW(a)-32-rnd()*64;
  const px=islandCX+Math.cos(a)*r2,py=islandCY+Math.sin(a)*r2,tx=Math.floor(px/T),ty=Math.floor(py/T);
  if(tx<2||ty<2||tx>=MW-2||ty>=MH-2)continue;
  if(![0,4,5,6,7,9,10,17,18,21,22,23,30,31].includes(M[ty][tx])||Math.hypot(tx-spawnTX,ty-spawnTY)<10)continue;
  if(!nearSand(tx,ty))continue;
  if(BM[ty*MW+tx]===2||BM[ty*MW+tx]===5)continue;
  let clear=true;for(let j=ty-1;j<=ty+1&&clear;j++)for(let i=tx-1;i<=tx+1&&clear;i++){const t=M[j][i];if(![0,4,5,6,7,9,10,17,18,20,21,22,23,30,31].includes(t))clear=false}
  if(!clear)continue;
  for(let j=ty-1;j<=ty+1;j++)for(let i=tx-1;i<=tx+1;i++)if(M[j][i]!==20)M[j][i]=0;
  M[ty][tx]=28;lighthouse={tx,ty,x:tx*T+16,y:ty*T+16}}
 if(!lighthouse){/* último recurso: primera tierra junto a la arena, lejos del spawn */
  outer:for(let y=2;y<MH-2;y++)for(let x=2;x<MW-2;x++){if(M[y][x]===0&&nearSand(x,y)&&Math.hypot(x-spawnTX,y-spawnTY)>10){let clear=true;for(let j=y-1;j<=y+1&&clear;j++)for(let i=x-1;i<=x+1&&clear;i++){const t=M[j][i];if(t!==0&&t!==20)clear=false}if(!clear)continue;M[y][x]=28;lighthouse={tx:x,ty:y,x:x*T+16,y:y*T+16};break outer}}}
 /* Naufragio en la orilla: 3 cascos seguidos sobre arena (el centro en
    arena; los extremos en arena o hierba junto a la arena), lejos del
    spawn y del faro, sin tocar los senderos. */
 shipwreck=null;let sg2=0;
 while(!shipwreck&&sg2++<800){const a=rnd()*6.283185307,r=islandR(a)-sandW(a)*0.5;
  const px=islandCX+Math.cos(a)*r,py=islandCY+Math.sin(a)*r,tx=Math.floor(px/T),ty=Math.floor(py/T);
  if(tx<3||ty<2||tx>=MW-3||ty>=MH-2)continue;
  if(![20,21].includes(M[ty][tx])||Math.hypot(tx-spawnTX,ty-spawnTY)<8)continue;
  if(lighthouse&&Math.hypot(tx-lighthouse.tx,ty-lighthouse.ty)<8)continue;
  const dir=rnd()<.5?1:-1,x2=tx+dir,x3=tx+2*dir;
  if(x2<1||x3<1||x2>=MW-1||x3>=MW-1)continue;
  const okEnd=t=>[20,21].includes(M[ty][t])||([0,6,7,21,22].includes(M[ty][t])&&nearSand(t,ty));
  if(!okEnd(x2)||!okEnd(x3))continue;
  M[ty][tx]=29;M[ty][x2]=29;M[ty][x3]=29;
  shipwreck={tx:x2,ty,x:x2*T+16,y:ty*T+16,dir};
  /* Cajas del tesoro junto al naufragio (se reponen cada oleada). */
  let tc=0;for(const d of [[-1,1],[1,1],[-2,0],[2,0],[0,1],[0,-1]]){if(tc>=2)break;const cx2=x2+d[0],cy2=ty+d[1];if(M[cy2]&&(M[cy2][cx2]===0||M[cy2][cx2]===20)){M[cy2][cx2]=4;CRATES.push([cx2,cy2]);tc++}}}
 if(!shipwreck){/* último recurso: primera fila de 3 en arena con extremos válidos */
  for(let y=2;y<MH-2&&!shipwreck;y++)for(let x=3;x<MW-3&&!shipwreck;x++){if(M[y][x]!==20||Math.hypot(x-spawnTX,y-spawnTY)<8)continue;if(lighthouse&&Math.hypot(x-lighthouse.tx,y-lighthouse.ty)<8)continue;const okEnd=t=>M[y][t]===20||(M[y][t]===0&&nearSand(t,y));if(okEnd(x+1)&&okEnd(x+2)){M[y][x]=29;M[y][x+1]=29;M[y][x+2]=29;shipwreck={tx:x+1,ty:y,x:(x+1)*T+16,y:y*T+16,dir:1}}}}
 rs=(contentSeed^0x51ab3)>>>0||1; /* vida ambiental y recursos: semilla del jugador */
 /* Vida ambiental (decoración, no bloquea ni hace daño): cangrejos en la
    playa, peces saltando en el mar, mariposas de día, luciérnagas de
    noche y pajaritos volando en bosque/jungla. */
 crabs=[];fishSpots=[];butterflies=[];fireflies=[];birds=[];
 const sandSpots=[],grassSpots2=[];
 for(let y=1;y<MH-1;y++)for(let x=1;x<MW-1;x++){if(M[y][x]===20)sandSpots.push([x,y]);else if(M[y][x]===0)grassSpots2.push([x,y])}
 const amb=worldProfile.ambient;
 const desertSpots=[];for(let y=1;y<MH-1;y++)for(let x=1;x<MW-1;x++)if(BM[y*MW+x]===1&&(M[y][x]===32||M[y][x]===13))desertSpots.push([x,y]);
 for(let i=0;i<amb.crabs&&sandSpots.length;i++){const s=sandSpots[(rnd()*sandSpots.length)|0];crabs.push({x:s[0]*T+16,y:s[1]*T+16,sp:.5+rnd(),ph:rnd()*6.28,zona:'playa'})}
 /* Cangrejos tambien en el desierto: varios, repartidos por semilla
    y separados entre si para que se vean al cruzarlo. */
 let crabDes=0,crabGuard=0;
 while(crabDes<14&&desertSpots.length&&crabGuard++<4000){const s=desertSpots[(rnd()*desertSpots.length)|0];
  const cx2=s[0]*T+16,cy2=s[1]*T+16;
  if(crabs.some(c=>c.zona==='desierto'&&Math.hypot(c.x-cx2,c.y-cy2)<9*T))continue;
  crabs.push({x:cx2,y:cy2,sp:.5+rnd(),ph:rnd()*6.28,zona:'desierto'});crabDes++}
 for(let i=0;i<amb.fish;i++){let fx,fy;
  if(MAPN>600&&coastPts.length){const q=coastPts[(rnd()*coastPts.length)|0],d=20+rnd()*60;fx=q[0]+q[2]*d;fy=q[1]+q[3]*d}
  else{const a=rnd()*6.283185307,r=islandR(a)+15+rnd()*50;fx=islandCX+Math.cos(a)*r;fy=islandCY+Math.sin(a)*r}
  fx=Math.max(40,Math.min(MW*T-40,fx));fy=Math.max(40,Math.min(MH*T-40,fy));fishSpots.push({x:fx,y:fy,ph:rnd()*2.6})}
 for(let i=0;i<amb.butterflies&&grassSpots2.length;i++){const s=grassSpots2[(rnd()*grassSpots2.length)|0];butterflies.push({x:s[0]*T+16,y:s[1]*T+16,ph:rnd()*6.28,col:['#ffd166','#f0f0f0','#e8742c'][(rnd()*3)|0]})}
 for(let i=0;i<amb.fireflies&&grassSpots2.length;i++){const s=grassSpots2[(rnd()*grassSpots2.length)|0];fireflies.push({x:s[0]*T+16,y:s[1]*T+16,ph:rnd()*6.28})}
 let bn=0,bg2=0;while(bn<amb.birds&&bg2++<200&&grassSpots2.length){const s=grassSpots2[(rnd()*grassSpots2.length)|0];if(BM[s[1]*MW+s[0]]===3||BM[s[1]*MW+s[0]]===4){birds.push({x:s[0]*T+16,y:s[1]*T+16,ph:rnd()*6.28,sp:.4+rnd()*.6});bn++}}
 /* Nodos de recolección a mano (E): piedras en todos los biomas (menos en
    el desierto), montoncitos de arena en el desierto, arcilla junto al
    agua, cemento junto a ruinas y arbustos secos de yesca. */
 /* Sin huertitos sembrados: las verduras salen de cajas de comida abandonadas en ruinas y jungla. */
 gatherNodes=[];gatherTaken={};
 {const landOk=(x,y)=>{const t=M[y]&&M[y][x];return (t===0||t===41||t===32||t===20)&&!(typeof waterPx==='function'&&waterPx(x*T+16,y*T+16))};
  /* Agua dulce (río 37/43, lago 39, poza de pantano 40): SIN el mar
     (19). La arcilla húmeda va en orillas de río, lago y pantano
     (documento RECETAS GENERAL), no en la playa. */
  const nearFresh=(x,y)=>{for(let j=y-2;j<=y+2;j++)for(let i=x-2;i<=x+2;i++){const t=M[j]&&M[j][i];if(t===37||t===39||t===40||t===43)return true}return false};
  const nearRuin2=(x,y)=>{for(let j=y-3;j<=y+3;j++)for(let i=x-3;i<=x+3;i++){const t=M[j]&&M[j][i];if(t===25||t===26||t===27)return true}return false};
  const _nodeGrid=new Map();const putNode=(kind,x,y,big,minD)=>{const md=minD===undefined?3:minD,cell=4,cx0=Math.floor((x-md)/cell),cx1=Math.floor((x+md)/cell),cy0=Math.floor((y-md)/cell),cy1=Math.floor((y+md)/cell);for(let gy=cy0;gy<=cy1;gy++)for(let gx=cx0;gx<=cx1;gx++){const arr=_nodeGrid.get(gx+','+gy);if(arr)for(const n of arr)if(Math.hypot(n.tx-x,n.ty-y)<md)return false}const node={tx:x,ty:y,x:x*T+16,y:y*T+20,kind,big:!!big};gatherNodes.push(node);const k=Math.floor(x/cell)+','+Math.floor(y/cell);let arr=_nodeGrid.get(k);if(!arr){arr=[];_nodeGrid.set(k,arr)}arr.push(node);return true}; /* rejilla espacial: mismo criterio de distancia, sin recorrer miles de nodos por intento */
  const scatterNode=(kind,n,cond,bigP)=>{n=Math.round(n*MAPK*MAPK);let c=0,g=0;while(c<n&&g++<9000*MAPK*MAPK){const x=1+(rnd()*(MW-2)|0),y=1+(rnd()*(MH-2)|0);if(cond(x,y)&&putNode(kind,x,y,rnd()<(bigP||0)))c++}};
  /* Grupitos: un centro aleatorio válido y 2-4
     montoncitos pegados alrededor (radio 1-3 tiles, todos cumpliendo
     la condición de sitio), con los centros separados entre sí para
     que no se amontonen en una sola zona. */
  const clusterNode=(kind,centers,cond,bigP)=>{centers=Math.round(centers*MAPK*MAPK);const cs=[];let c=0,g=0;while(c<centers&&g++<14000*MAPK*MAPK){const x=2+(rnd()*(MW-4)|0),y=2+(rnd()*(MH-4)|0);if(!cond(x,y))continue;if(cs.some(([cx,cy])=>Math.hypot(cx-x,cy-y)<9))continue;if(!putNode(kind,x,y,rnd()<(bigP||0),2))continue;cs.push([x,y]);c++;const extra=1+((rnd()*3)|0);for(let k=0;k<extra;k++){const a=rnd()*6.283,d=1.5+rnd()*2.2;const nx=Math.round(x+Math.cos(a)*d),ny=Math.round(y+Math.sin(a)*d);if(nx>0&&ny>0&&nx<MW-1&&ny<MH-1&&cond(nx,ny))putNode(kind,nx,ny,rnd()<(bigP||0),1.6)}}};
  /* Piedras normales (2026-12-13): 3 variedades por tamaño/forma al
     dibujarlas (pequeña, mediana y mediana de otra forma, según el
     tile). Un poco más abundantes sobre todo en pradera (0) y jungla
     (3), y en la zona inicial cerca de la playa pero siempre del lado
     de los tiles de pradera (hierba, nunca arena). */
  scatterNode('piedra',240,(x,y)=>landOk(x,y)&&(BM[y*MW+x]!==1||rnd()<0.35),0.25);
  scatterNode('piedra',110,(x,y)=>landOk(x,y)&&(BM[y*MW+x]===0||BM[y*MW+x]===3),0.25);
  scatterNode('piedra',40,(x,y)=>M[y][x]===0&&BM[y*MW+x]===0&&Math.hypot(x-spawnTX,y-spawnTY)>=6&&Math.hypot(x-spawnTX,y-spawnTY)<=42,0.25);
  /* Rocas claras de mármol (2026-12-13): no existían como nodo (solo el
     bloque salía a veces de la roca grande). Un poco más grandes que
     las piedras normales al dibujarlas, en todos los biomas excepto el
     desierto y menos abundantes que las piedras. Con E dan bloque de
     mármol (ya estaba en DIOS con su icono). */
  scatterNode('marmol',110,(x,y)=>landOk(x,y)&&M[y][x]!==32&&BM[y*MW+x]!==1,0.3);
  /* Cangrejo y pescado de mar en la arena, y pescado dulce en la
     orilla: van antes que los montoncitos de arena/arcilla/fibra
     porque la franja de playa y la orilla son estrechas y la
     distancia mínima entre nodos los dejaba fuera. */
  const nearSea=(x,y)=>{for(let j=y-2;j<=y+2;j++)for(let i=x-2;i<=x+2;i++)if(M[j]&&M[j][i]===19)return true;return false};
  /* Arena: SOLO playa (20) y desierto (32), en grupitos. */
  clusterNode('arena',24,(x,y)=>M[y][x]===20&&landOk(x,y),0.3); /* playa */
  clusterNode('arena',24,(x,y)=>M[y][x]===32&&landOk(x,y),0.3); /* desierto */
  /* Arcilla: orillas de río/lago (agua dulce cerca) y pantano (41 en
     bioma 5); nunca playa, desierto ni mar. */
  clusterNode('arcilla',42,(x,y)=>landOk(x,y)&&M[y][x]!==20&&M[y][x]!==32&&BM[y*MW+x]!==1&&(nearFresh(x,y)||(BM[y*MW+x]===5&&M[y][x]===41)),0.25);
  scatterNode('cemento',45,(x,y)=>landOk(x,y)&&nearRuin2(x,y),0.25);
  /* Yesca en superficie: hierba seca de pradera/bosque/jungla y borde
     de desierto; no pantano, no ruinas, no playa. En cuevas va aparte
     (buildCaveMap). Su uso: antorcha = tablón x2 + yesca x1. */
  clusterNode('yesca',52,(x,y)=>landOk(x,y)&&((M[y][x]===0&&BM[y*MW+x]!==5&&BM[y*MW+x]!==6)||M[y][x]===32),0.2);
  /* Plantitas de fibra: abundantes en todos los biomas menos el desierto. */
  /* Ingredientes de cocina como nodos E en su zona del documento de
     recetas: baya en arbustos de pradera/bosque, hongo en hierba de
     pradera/bosque/pantano, miel y huevo en bosque/jungla, ave en
     pradera/bosque/jungla, brote en jungla, fruto en desierto,
     cangrejo y pescado de mar en la arena junto al mar, pescado
     dulce en orilla de agua dulce. Coco y plátano ya salían de
     palmera y platanera; lechuga, tomate y zanahoria salen del
     huerto (tile 58) cosechando con E. */
  /* Fuentes reales: 5 hongos en pantano/jungla sin abundar, arbustos
     de bayas en bosque, cajas de comida en ruinas/jungla. Miel de
     panales, huevos de nidos, fruto sacudiendo el cactus y coco de
     palmera van en js/ingredientes.js y fruitOf. */
  for(const _hk of['hongo','hongoTronco','hongoAzul','hongoCoral','hongoVelo'])
   scatterNode(_hk,42,(x,y)=>landOk(x,y)&&(M[y][x]===0||M[y][x]===41)&&(BM[y*MW+x]===5||BM[y*MW+x]===3),0.2);
  scatterNode('arbustoBaya',105,(x,y)=>landOk(x,y)&&M[y][x]===0&&BM[y*MW+x]===4,0);
  scatterNode('cajaComida',55,(x,y)=>landOk(x,y)&&M[y][x]!==20&&M[y][x]!==32&&(BM[y*MW+x]===6||BM[y*MW+x]===3),0);
  scatterNode('ave',90,(x,y)=>landOk(x,y)&&M[y][x]===0&&(BM[y*MW+x]===0||BM[y*MW+x]===4||BM[y*MW+x]===3),0);
  scatterNode('broteBambu',160,(x,y)=>landOk(x,y)&&M[y][x]===0&&BM[y*MW+x]===3,0.2);
  scatterNode('fibra',900,(x,y)=>(M[y][x]===0||M[y][x]===41)&&BM[y*MW+x]!==1&&landOk(x,y),0);
  /* Palos de madera (2026-12-13): un palito delgado café oscuro en el
     suelo, solo a 2-3 tiles de algunos árboles con tronco café visible
     (frondoso/pino/pantano, especie no abedul; nada de palmera, cactus,
     manglar, bambú ni platanera), en todos los biomas menos playa (2)
     y desierto (1). Abundantes sin abusar: ~1 de cada 3 árboles aptos
     intenta dejar un palo, con distancia mínima entre nodos. */
  {const trees=[];for(let y=2;y<MH-2;y++)for(let x=2;x<MW-2;x++){const t=M[y][x];if(t!==22&&t!==23&&t!==42)continue;const b=BM[y*MW+x];if(b===1||b===2)continue;const sp=(typeof treeSpecies==='function')?treeSpecies(t,x,y):'';if(sp==='abedul'||sp==='bambu'||sp==='palmera'||sp==='datilera'||sp==='platano'||sp==='saguaro'||sp==='manglar')continue;trees.push([x,y,b])}
   for(let i=trees.length-1;i>0;i--){const j=(rnd()*(i+1))|0;const tmp=trees[i];trees[i]=trees[j];trees[j]=tmp}
   let placed=0;for(const [tx2,ty2,tb] of trees){if(placed>=470)break;/* En mi pradera, bosque y jungla dejo un poquito mas de palos que en el resto, sin exagerar: esos arboles intentan mas seguido. */if(rnd()<(tb===0?0.55:tb===3?0.47:tb===4?0.58:0.62))continue;
    for(let tries=0;tries<8;tries++){const a=rnd()*6.283,d=2+rnd()*1.4;const nx=Math.round(tx2+Math.cos(a)*d),ny=Math.round(ty2+Math.sin(a)*d);
     if(nx<2||ny<2||nx>=MW-2||ny>=MH-2)continue;const dd=Math.hypot(nx-tx2,ny-ty2);if(dd<1.8||dd>3.4)continue;
     const b2=BM[ny*MW+nx];if(b2===1||b2===2)continue;if(!landOk(nx,ny)||M[ny][nx]===20||M[ny][nx]===32)continue;
     if(putNode('paloMadera',nx,ny,false,2.2)){placed++;break}}}}
 }
}
function _buildMapFinal(){
 /* Ningún objeto ni árbol sobre el agua (2026-12-05): las formas suaves
    (río, arroyo, lago, pozas, mar) pueden morder la baldosa vecina; si el
    centro o la base del objeto cae en agua, vuelve a ser suelo. El faro y
    el naufragio (28/29) quedan fuera: viven en la costa a propósito. */
 {const OBJ_T=new Set([3,4,5,6,7,9,10,17,18,21,22,23,25,26,27,30,31,33,42]);for(let y=1;y<MH-1;y++)for(let x=1;x<MW-1;x++){if(!OBJ_T.has(M[y][x]))continue;const cxp=x*T+16;if(typeof waterPx==='function'&&(waterPx(cxp,y*T+16)||waterPx(cxp,y*T+30)||waterPx(x*T+6,y*T+30)||waterPx(x*T+26,y*T+30))){M[y][x]=sueloRestaurado(x,y)}}}
 /* Conectividad: todo el terreno debe ser alcanzable desde el spawn
    (sin bolsas aisladas donde se atasquen los zombis). Los árboles y
    cactus se cuentan como pasables (se rodea el tronco dentro del tile). */
 /* Flood con arreglos tipados (2026-12-15): mismo resultado que el
    Set de strings 'x,y', sin crear millones de textos/arreglos al
    generar el mundo 850 (era ~1 s del clic en Omitir). */
 const _pass=new Uint8Array(132);for(const t of [0,1,3,6,7,11,12,13,16,20,21,22,23,30,31,32,33,38,41,42,44,48,49,50,54,55,58,59,60,127,128,129])_pass[t]=1;
 const _walk=new Uint8Array(132);for(const t of WALK_T)_walk[t]=1;
 let seen=new Uint8Array(MW*MH);
 const flood=()=>{seen.fill(0);const qq=new Int32Array(MW*MH);let qn=0;
  const s0=spawnTY*MW+spawnTX;seen[s0]=1;qq[qn++]=s0;
  while(qn){const cur=qq[--qn],qx=cur%MW,qy=(cur/MW)|0;
   if(qx+1<MW&&!seen[cur+1]&&_pass[M[qy][qx+1]]){seen[cur+1]=1;qq[qn++]=cur+1}
   if(qx>0&&!seen[cur-1]&&_pass[M[qy][qx-1]]){seen[cur-1]=1;qq[qn++]=cur-1}
   if(qy+1<MH&&!seen[cur+MW]&&_pass[M[qy+1][qx]]){seen[cur+MW]=1;qq[qn++]=cur+MW}
   if(qy>0&&!seen[cur-MW]&&_pass[M[qy-1][qx]]){seen[cur-MW]=1;qq[qn++]=cur-MW}}};
 flood();
 /* Si algún tile caminable quedó encerrado, se abre quitando un obstáculo
    vecino (roca, barril, muro, coche, contenedor o edificio). Lo que no
    se puede abrir (lo rodea el agua) se convierte en ROCA (5, sólida, no
    caminable): NUNCA en mar (19), porque un mar aislado dentro de la
    isla rompería la prueba de que el mar es una sola masa conectada.
    Se procesan TODAS las bolsas en cada pasada (a 600x600, una por
    pasada no bastaba: quedaban 7 tiles sin alcanzar).
    RED2: al abrir se quita PRIMERO un obstáculo barato (farola, banca,
    jardinera, valla, coche, contenedor...) y solo si no hay ninguno se
    toca un edificio (36): quitarle una baldosa a un edificio lo deja
    no rectangular (los tests exigen huellas rectangulares y macizas)
    y le cambia el ancla y el facing. */
 for(let it=0;it<20;it++){
  let openedAny=false;
  /* RED2: baldosas abiertas en ESTA pasada. `seen` se recalcula solo al
     final de la pasada, así que una baldosa recién abierta (p. ej. una
     jardinera quitada) seguiría figurando como inalcanzable y el
     barrido la "abriría" otra vez comiéndose a su vecino — en cadena
     a lo largo de una fila de edificios (semilla 1: 15 baldosas 36
     borradas por 3 bolsillos de 1 baldosa). Se saltan en esta pasada;
     el flood() del final las clasifica de verdad y, si alguna sigue
     sin alcanzar, la siguiente iteración la trata con `seen` fresco. */
  const openedThisPass=new Set();
  for(let y=1;y<MH-1;y++)for(let x=1;x<MW-1;x++){
   if(!_walk[M[y][x]]||seen[y*MW+x]||openedThisPass.has(y*MW+x))continue;
   const openable=(t,allow36)=>[4,5,9,10,17,18,21,22,23,30,31,33,42,100].includes(t); /* mapa fijo: el reparador solo quita contenido, nunca edificios/ruinas/ciudad */
   const tryOpen=(allow36)=>{
    for(const d of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+d[0],ny=y+d[1],t=M[ny]&&M[ny][nx];
     if(openable(t,allow36)){
     /* Al abrir se deja el suelo del entorno, no hierba: un obstáculo
        quitado en el desierto dejaba un cuadrado verde en la arena
        (y en la ciudad, un cuadrado verde en el hormigón). */
     let s32=0,s41=0,s44=0;
     for(let j2=ny-1;j2<=ny+1;j2++)for(let i2=nx-1;i2<=nx+1;i2++){
      const u=M[j2]&&M[j2][i2];
      if(u===32||u===33||(u===13&&BM&&BM[y*MW+x]===1))s32++;else if(u===41||u===42)s41++;else if(u===44||u===36||u===35||u===48||u===49||u===50)s44++;
     }
     M[ny][nx]=enPlayaProfunda(nx,ny)?20:s32>=3?32:s41>=3?41:s44>=3?44:0;openedAny=true;openedThisPass.add(ny*MW+nx);return true;
    }}
    return false;
   };
   tryOpen(false);
  }
  flood();
  let rocked=0;
  for(let y=1;y<MH-1;y++)for(let x=1;x<MW-1;x++){
   if(!_walk[M[y][x]]||seen[y*MW+x])continue;
   M[y][x]=5;rocked++;
  }
  if(!openedAny&&!rocked)break;
  flood();
 }
 {const OBJ_T2=new Set([3,4,5,6,7,9,10,17,18,21,22,23,25,26,27,30,31,33,42]);for(let y=1;y<MH-1;y++)for(let x=1;x<MW-1;x++){if(!OBJ_T2.has(M[y][x]))continue;const cxp=x*T+16;if(typeof waterPx==='function'&&(waterPx(cxp,y*T+16)||waterPx(cxp,y*T+30)||waterPx(x*T+6,y*T+30)||waterPx(x*T+26,y*T+30))){M[y][x]=sueloRestaurado(x,y)}}}
 /* Columnas y estatuas mínimas por mapa: se ponen DESPUÉS del reparador
    de bolsillos, porque este puede quitar alguna al abrir una ruina
    sellada. La estatua va en hierba junto a un muro; las columnas, en
    hierba pegada a 2+ tiles de ruina (esquinas del interior). */
 let statues=0,cols26=0;for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){if(M[y][x]===27)statues++;if(M[y][x]===26)cols26++}
 if(!statues){outer3:for(let y=1;y<MH-1;y++)for(let x=1;x<MW-1;x++){if(![0,6,7,21,22,23,30,31].includes(M[y][x]))continue;let w2=0;for(const d of [[1,0],[-1,0],[0,1],[0,-1]]){const t=M[y+d[1]][x+d[0]];if(t===25||t===26)w2++}if(w2>=1){M[y][x]=27;break outer3}}}
 if(cols26<3){for(let y=1;y<MH-1&&cols26<3;y++)for(let x=1;x<MW-1&&cols26<3;x++){if(![0,6,7,21,22,23,30,31].includes(M[y][x]))continue;let w2=0;for(const d of [[1,0],[-1,0],[0,1],[0,-1]]){const t=M[y+d[1]][x+d[0]];if(t===25||t===26||t===27)w2++}if(w2>=2){M[y][x]=26;cols26++}}}
 /* Lista de tiles caminables (para spawns de zombis y objetos): solo
    tierra ALCANZABLE desde el spawn, para que nada nazca en un rincón. */
 for(let y=0;y<MH;y++)for(let x=0;x<MW;x++)if(seen[y*MW+x]&&_walk[M[y][x]])landTiles.push([x,y]);
 /* Elementos del mar y la costa (mismos valores que pintaba el mapa entero)
    y vaciado de la caché de trozos: el mapa cambió y los trozos se
    repintan perezosamente al acercarse la cámara. El mapa ya NO se pinta
    entero (ni mar ni baldosas). */
 /* Garantía final del manglar (100): solo agua somera de poza de
    pantano; si algo lo dejó fuera (limpiezas de conectividad u
    objetos sobre agua), vuelve a ser agua morada (40), nunca tierra. */
 for(let y=1;y<MH-1;y++)for(let x=1;x<MW-1;x++){
  if(M[y][x]!==100)continue;
  const landN=[M[y-1][x],M[y][x-1],M[y][x+1]].some(t=>t===41||t===42);
  let watN=0;for(let j=y-1;j<=y+1;j++)for(let i=x-1;i<=x+1;i++)if(M[j][i]===40||M[j][i]===100)watN++;
  const ok=BM[y*MW+x]===5&&swampPools.some(p=>poolIn(p,x,y))&&landN&&watN>=3&&(M[y+1][x]===40||M[y+1][x]===100);
  if(!ok)M[y][x]=40}
 /* Garantía final: ningún cactus (33) fuera del bioma desierto en el
    mundo normal (la zona de pruebas pone sus especies aparte). */
 for(let y=0;y<MH;y++)for(let x=0;x<MW;x++)if(M[y][x]===33&&BM[y*MW+x]!==1)M[y][x]=0;
 rs=(terrainSeed^0x5ea)>>>0||1;genSeaElems();
 chunkCache.clear();
 /* La cueva manual de muestra fue eliminada: solo queda el subterráneo piloto por escalera. */
 if(typeof gameMode!=='undefined'&&gameMode==='supervivencia'){const crng=caveRng((terrainSeed^0x51ab3)>>>0);const _contT=t=>[4,5,6,7,9,10,17,18,21,22,23,30,31,33,42].includes(t);const _walkC=t=>WALK_T.includes(t)||_contT(t);const okL=(x,y)=>{if(!(M[y]&&M[y+1]&&_walkC(M[y][x])&&M[y][x]!==19&&M[y][x]!==20&&_walkC(M[y+1][x])))return false;/* lejos de la playa (2026-12-15): campo de costa bien tierra adentro y sin arena/agua en 6 tiles */if(MAPN>600&&coastField&&coastField[y*MW+x]<=coastSandField[y*MW+x]+6)return false;for(let j=-6;j<=6;j++)for(let i=-6;i<=6;i++){const t=M[y+j]&&M[y+j][x+i];if(t===19||t===20)return false}return true};const farFromLadders=(x,y)=>CAVES.every(c=>Math.hypot(x-c.l1[0],y-c.l1[1])>=(MAPN>600?70:55)&&(!c.l2||Math.hypot(x-c.l2[0],y-c.l2[1])>=55));const count=(MAPN>600?16:10)+((crng()*7)|0);const wts=[10,38,34,12,6].map(w=>w*(0.9+crng()*0.2));const wsum=wts.reduce((a,b)=>a+b,0);const types=[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14];for(let i=types.length-1;i>0;i--){const j=(crng()*(i+1))|0;[types[i],types[j]]=[types[j],types[i]]}const pickSize=()=>{let r=crng()*wsum;for(let i=0;i<5;i++){r-=wts[i];if(r<=0)return i+1}return 2};const ps0=findBiomeSpawn('jungla',terrainSeed);if(ps0&&terrainSeed===PILOT_SEED)pilotSpawn=ps0;for(let ci=0;ci<count;ci++){let lp=null;if(ci===0&&ps0){const offs=[[2,0],[-2,0],[0,2],[0,-2],[2,1],[-2,1],[1,2],[-1,2],[3,0],[-3,0]];for(const o of offs){const x=ps0[0]+o[0],y=ps0[1]+o[1];if(okL(x,y)){lp=[x,y];break}}}for(let t=0;t<3000&&!lp;t++){const x=4+((crng()*(MW-8))|0),y=4+((crng()*(MH-8))|0);if(okL(x,y)&&farFromLadders(x,y))lp=[x,y]}if(!lp)continue;const size=pickSize();const _tr=crng();const cave={idx:CAVES.length,type:types[ci%15],size,theme:_tr<0.4?0:_tr<0.6?1:_tr<0.75?2:_tr<0.87?3:4,l1:lp,l2:null,off:null};if(size>=3&&crng()<0.6){const [cw,ch]=CAVE_SIZES[size-1];for(let tr=0;tr<4&&!cave.l2;tr++){const dx=((crng()*2-1)*Math.min(60,cw*0.3))|0,dy=((crng()*2-1)*Math.min(40,ch*0.25))|0;const x2=lp[0]+dx,y2=lp[1]+dy;if((Math.abs(dx)>12||Math.abs(dy)>12)&&okL(x2,y2)&&farFromLadders(x2,y2)){cave.l2=[x2,y2];cave.off=[dx,dy]}}}CAVES.push(cave);M[lp[1]][lp[0]]=98;if(cave.l2)M[cave.l2[1]][cave.l2[0]]=98}/* Garantía de minas (2026-12-06): cada uno de los 8 minerales aparece
   en al menos una cueva del mundo; el tipo se guarda en la cueva y
   buildCaveMap lo impone al generar sus minas. */
 {const _need=['cobre','carbon','hierro','plata','acero','oro','cristal','obsidiana'];const _sh=CAVES.slice();for(let i=_sh.length-1;i>0;i--){const j=(crng()* (i+1))|0;[_sh[i],_sh[j]]=[_sh[j],_sh[i]]}_need.forEach((t,i)=>{if(_sh[i])_sh[i].guarantee=t})}
 /* Mina garantizada: escalera en PRADERA a ~1 minuto
    caminando hacia el norte de la playa inicial (105 px/s = 197 tiles de
    camino), con cobre y plata y 3 pisos. Se busca por BFS el tile de
    pradera alcanzable con distancia de camino mas cercana a 197 y lo mas
    al norte posible; se despeja su alrededor. */
 {const _dist=new Int32Array(MW*MH).fill(-1),_q=[spawnTY*MW+spawnTX];_dist[_q[0]]=0;
  for(let qi=0;qi<_q.length;qi++){const c=_q[qi],x=c%MW,y=(c/MW)|0;
   for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const xx=x+dx,yy=y+dy;
    if(xx<2||yy<2||xx>=MW-2||yy>=MH-2)continue;const k=yy*MW+xx;
    if(_dist[k]>=0||!(WALK_T.includes(M[yy][xx])||[4,5,6,7,9,10,17,18,21,22,23,30,31,33,42].includes(M[yy][xx])))continue;_dist[k]=_dist[c]+1;_q.push(k)}}
  let _best=null;
  for(let y=4;y<spawnTY-50;y++)for(let x=4;x<MW-4;x++){
   if(BM[y*MW+x]!==0||M[y][x]===20||!(WALK_T.includes(M[y][x])||[4,5,6,7,9,10,17,18,21,22,23,30,31,33,42].includes(M[y][x])))continue;if(MAPN>600&&coastField&&coastField[y*MW+x]<=coastSandField[y*MW+x]+6)continue;
   const d=_dist[y*MW+x];if(d<150)continue;
   if(CAVES.some(c=>Math.hypot(x-c.l1[0],y-c.l1[1])<20))continue;
   const score=Math.abs(d-197)+Math.abs(x-spawnTX)*0.6;
   if(!_best||score<_best.score)_best={x,y,d,score};}
  if(_best){for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){const xx=_best.x+i,yy=_best.y+j;
    if(M[yy]&&M[yy][xx]!==19&&M[yy][xx]!==98)M[yy][xx]=0;}
   const gc={idx:CAVES.length,type:5,size:2,theme:0,l1:[_best.x,_best.y],l2:null,off:null,
    guaranteed:true,floors:3,walkDist:_best.d,guarantee:'cobre'};
   CAVES.push(gc);M[_best.y][_best.x]=98;}}
 if(CAVES.length){pilotLadder=CAVES[0].l1;caveEntrance=CAVES[0].l1;pilotLadder2=CAVES[0].l2;caveEntrance2=CAVES[0].l2}landTiles=landTiles.filter(t=>WALK_T.includes(M[t[1]][t[0]]))}
 genRuins(); /* bioma RUINAS: al final, con su propio rng (no desplaza rnd) */
 if(MAPN>600){ /* +2 zonas de ruinas en el mapa grande (2026-12-15) */
  genRuins(Math.round(150*MAPK),Math.round(455*MAPK));
  genRuins(Math.round(355*MAPK),Math.round(475*MAPK));
  genRadZone();
 }
 genBunker(); /* búnker piloto al norte de la escalera verde (solo supervivencia) */
 if(typeof genArmasUnicas==='function')genArmasUnicas(); /* mis armas unicas y sus sitios */
 if(typeof genExcavacion==='function')genExcavacion(); /* mi cueva de excavacion, solo semilla 20261222 */
 landTiles=landTiles.filter(t=>WALK_T.includes(M[t[1]][t[0]]));
 /* Limpieza final de montoncitos: el terreno pudo cambiar después de
    sembrarlos (búnker, ruinas, conectividad); ninguno queda fuera de
    su sitio (arena solo playa/desierto, arcilla solo orillas de agua
    dulce/pantano, yesca solo hierba seca/desierto). */
 {const _nf=(x,y)=>{for(let j=y-2;j<=y+2;j++)for(let i=x-2;i<=x+2;i++){const t=M[j]&&M[j][i];if(t===37||t===39||t===40||t===43)return true}return false};
  gatherNodes=gatherNodes.filter(n=>{const t=M[n.ty]&&M[n.ty][n.tx];
   if(n.kind==='arena')return t===20||t===32;
   if(n.kind==='arcilla')return t!==20&&t!==32&&BM[n.ty*MW+n.tx]!==1&&(_nf(n.tx,n.ty)||(BM[n.ty*MW+n.tx]===5&&t===41));
   if(n.kind==='yesca')return (t===0&&BM[n.ty*MW+n.tx]!==5&&BM[n.ty*MW+n.tx]!==6)||t===32;
   if(n.kind==='marmol')return BM[n.ty*MW+n.tx]!==1&&t!==32&&(t===0||t===41||t===20);
   if(n.kind==='paloMadera'){if(!((t===0||t===41)&&BM[n.ty*MW+n.tx]!==1&&BM[n.ty*MW+n.tx]!==2&&BM[n.ty*MW+n.tx]!==6))return false;
     for(let j=n.ty-3;j<=n.ty+3;j++)for(let i=n.tx-3;i<=n.tx+3;i++){const tt=M[j]&&M[j][i];if((tt===22||tt===23||tt===42)&&Math.hypot(i-n.tx,j-n.ty)>=1.8&&Math.hypot(i-n.tx,j-n.ty)<=3.4)return true}return false}
   return true})}
 /* Coherencia final costa: hierba/arena/mar vuelven al campo firmado
    (limpiezas de búnker/conectividad dejaban hierba en banda de arena
    y el minimapa no coincidía con el terreno). */
 if(MAPN>600&&coastField)for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){
  const t=M[y][x];
  if((t===32||t===33||t===41||t===127||t===128)&&enPlayaProfunda(x,y)){M[y][x]=20;continue}
  if(t!==0&&t!==20&&t!==19)continue;
  const f=coastField[y*MW+x];
  M[y][x]=f<=0?19:(f<=coastSandField[y*MW+x]?20:0);
 }
 placeRiverSources(); /* nacimiento 4+5: barrera de rocas/árboles 25 tiles + disminución */
 /* Cangrejo y pescado de mar: la arena de playa (20) definitiva
    nace en la coherencia de costa de arriba, después de sembrar los
    nodos de contenido, así que estos dos se siembran aquí sobre la
    arena ya final, junto al mar, con distancia entre nodos. */
 {const arena=[];for(let y=2;y<MH-2;y++)for(let x=2;x<MW-2;x++){if(M[y][x]!==20)continue;
   let mar=false;for(let j=y-2;j<=y+2&&!mar;j++)for(let i=x-2;i<=x+2;i++)if(M[j]&&M[j][i]===19)mar=true;
   if(mar)arena.push([x,y,hs(x,y,771)])}
  arena.sort((a,b)=>a[2]-b[2]);
  const ocupados=new Set(gatherNodes.map(n=>n.tx+','+n.ty));
  const libre=(x,y)=>{for(let j=y-3;j<=y+3;j++)for(let i=x-3;i<=x+3;i++)
    if(ocupados.has(i+','+j)&&Math.hypot(i-x,j-y)<3)return false;return true};
  let cang=0,pez=0;const meta=Math.round(80*MAPK*MAPK),metaPez=Math.round(50*MAPK*MAPK); /* cangrejos muertos patas arriba y cajas de pescados en la playa; cajas bajadas de 75 a 50 por area: en 850 pasan de ~151 a ~100, sin escasear */
  for(const[x,y]of arena){if(cang>=meta&&pez>=metaPez)break;if(!libre(x,y))continue;
   const kind=cang<=pez?'cangrejoMuerto':'cajaPescados';
   if(kind==='cangrejoMuerto'&&cang>=meta)continue;if(kind==='cajaPescados'&&pez>=metaPez)continue;
   gatherNodes.push({tx:x,ty:y,x:x*T+16,y:y*T+20,kind,big:false});
   ocupados.add(x+','+y);if(kind==='cangrejoMuerto')cang++;else pez++}}
 cleanLooseGround(); /* tras ruinas/radiactiva/búnker: ningún tile suelto */
 makeSurfaceCratePlan(); /* candidatas finales: ruinas y playa ya existen */
 chunkCache.clear();
}

/* NACIMIENTO DE RÍO 4+5 (solo pruebas):
   bosque rocoso alto + terrazas de piedra. Método híbrido honesto:
   una referencia IA pixel art cenital guió forma y paleta (hilitos,
   pozas escalonadas, chorros, rocas grises cálidas con musgo, verdes
   vivos); los recortes IA no se pegan porque traerían fondo vecino,
   así que rocas, pozas, chorros y plantitas se redibujan por código
   con curvas (quadraticCurveTo/ellipse), sin fillRect en lo nuevo.
   La barrera es colisión real: roca tile 5 continua pegada a ambas
   orillas durante 25 tiles (~25 m, 1 tile = 1 m a efectos de esta
   orden) desde cada nacimiento, con árboles frondosos detrás; de
   26 a 45 tiles rocas/árboles/plantitas disminuyen hasta abrir el
   borde. Se deriva de la geometría del agua al final de buildMap,
   así aparece también en partidas viejas al cargar (buildMap se
   regenera) y en 600, sin tocar el terreno precalculado 850. */
let riverSourceRocks=[],riverSourceRockSet=new Set(),riverSourceInfo=[];
function _srcReplaceable(t){return [0,1,4,5,6,7,9,10,13,17,18,21,22,23,30,31,32,33,41,42].includes(t)}
function _srcSet(x,y,t,scale){
 if(x<1||y<1||x>=MW-1||y>=MH-1||!M[y])return false;
 const cur=M[y][x];
 if(cur===37||cur===39||cur===40||cur===43||cur===19||cur===20)return false;
 if(!_srcReplaceable(cur))return false;
 M[y][x]=t;
 if(t===5&&!riverSourceRockSet.has(x+','+y)){
  riverSourceRockSet.add(x+','+y);
  riverSourceRocks.push({tx:x,ty:y,x:x*T+16,y:(y+1)*T,s:scale||1,h:hsU(x,y,9101)});
 }
 return true;
}
function placeRiverSources(){
 riverSourceRocks=[];riverSourceRockSet=new Set();riverSourceInfo=[];
 const treeAt=(x,y,alt)=>_srcSet(x,y,alt?23:22);
 /* --- Río principal: nace al este y corre hacia el oeste --- */
 const xEnd=Math.floor(234*MAPK),cyPx=riverCenterY(xEnd*T),cyT=Math.floor(cyPx/T);
 riverSourceInfo.push({kind:'rio',tx:xEnd,ty:cyT,prot:25,fade:45});
 for(let d=0;d<=45;d++){
  const x=xEnd-d,px=(x+.5)*T;
  const topT=Math.floor(riverTop(px)/T),botT=Math.floor((riverBot(px)-1)/T);
  const dens=d<=25?1:Math.max(0,(45-d)/20);
  for(const side of[-1,1]){
   const bank=side<0?topT-1:botT+1,second=side<0?topT-2:botT+2,third=side<0?topT-3:botT+3;
   if(d<=25)_srcSet(x,bank,5,.82+hsU(x,bank,9102)*.75);
   else if(hsU(x,bank,9103)<dens*.82)_srcSet(x,bank,hsU(x,bank,9104)<.72?5:22,.72+hsU(x,bank,9102)*.6);
   if(d<=25){ /* segunda fila: muchos árboles, alguna roca grande */
    if((d+(side>0?1:0))%3===0)_srcSet(x,second,5,1+hsU(x,second,9105)*.55);
    else treeAt(x,second,hsU(x,second,9106)<.35);
   }else if(hsU(x,second,9107)<dens*.62){
    if(hsU(x,second,9108)<.3)_srcSet(x,second,5,.75+hsU(x,second,9105)*.5);else treeAt(x,second,hsU(x,second,9106)<.35);
   }
   if(d<=18&&d%2===0)treeAt(x,third,hsU(x,third,9109)<.4);
   else if(d>25&&hsU(x,third,9110)<dens*.3)treeAt(x,third,hsU(x,third,9109)<.4);
  }
 }
 /* Casquete este: monte rocoso con árboles cerrando el nacimiento. */
 for(let dx=1;dx<=6;dx++)for(let dy=-6;dy<=6;dy++){
  const q=(dx/6.4)*(dx/6.4)+(dy/6.2)*(dy/6.2);
  if(q>1)continue;
  const x=xEnd+dx,y=cyT+dy;
  if(q>.52)_srcSet(x,y,5,.9+hsU(x,y,9111)*.8);
  else if(hsU(x,y,9112)<.62)treeAt(x,y,hsU(x,y,9113)<.45);
  else _srcSet(x,y,5,1.05+hsU(x,y,9111)*.7);
 }
 /* --- Arroyo del lago: nace al norte y baja hacia el sur --- */
 if(streamRows.length){
  const r0=streamRows[0];
  riverSourceInfo.push({kind:'arroyo',tx:Math.round((r0[1]+r0[2])/2),ty:r0[0],prot:25,fade:45});
  for(let d=0;d<Math.min(46,streamRows.length);d++){
   const r=streamRows[d],y=r[0],dens=d<=25?1:Math.max(0,(45-d)/20);
   for(const side of[-1,1]){
    const bank=side<0?r[1]-1:r[2]+1,second=side<0?r[1]-2:r[2]+2,third=side<0?r[1]-3:r[2]+3;
    if(d<=25)_srcSet(bank,y,5,.82+hsU(bank,y,9122)*.75);
    else if(hsU(bank,y,9123)<dens*.82)_srcSet(bank,y,hsU(bank,y,9124)<.72?5:22,.72+hsU(bank,y,9122)*.6);
    if(d<=25){
     if((d+(side>0?1:0))%3===0)_srcSet(second,y,5,1+hsU(second,y,9125)*.55);
     else treeAt(second,y,hsU(second,y,9126)<.35);
    }else if(hsU(second,y,9127)<dens*.62){
     if(hsU(second,y,9128)<.3)_srcSet(second,y,5,.75+hsU(second,y,9125)*.5);else treeAt(second,y,hsU(second,y,9126)<.35);
    }
    if(d<=18&&d%2===0)treeAt(third,y,hsU(third,y,9129)<.4);
    else if(d>25&&hsU(third,y,9130)<dens*.3)treeAt(third,y,hsU(third,y,9129)<.4);
   }
  }
  const cxT=Math.round((r0[1]+r0[2])/2);
  for(let dy=1;dy<=6;dy++)for(let dx=-6;dx<=6;dx++){
   const q=(dx/6.2)*(dx/6.2)+(dy/6.4)*(dy/6.4);
   if(q>1)continue;
   const x=cxT+dx,y=r0[0]-dy;
   if(q>.52)_srcSet(x,y,5,.9+hsU(x,y,9131)*.8);
   else if(hsU(x,y,9132)<.62)treeAt(x,y,hsU(x,y,9133)<.45);
   else _srcSet(x,y,5,1.05+hsU(x,y,9131)*.7);
  }
 }
 /* Ningún nodo de recolección queda enterrado bajo roca/árbol nuevo. */
 if(typeof gatherNodes!=='undefined')gatherNodes=gatherNodes.filter(n=>_srcReplaceable(M[n.ty][n.tx])&&M[n.ty][n.tx]!==5&&M[n.ty][n.tx]!==22&&M[n.ty][n.tx]!==23);
}
/* Roca del nacimiento: polígono curvo con facetas y musgo, tamaños
   variados. Se dibuja en orden Y desde el renderer (detrás tapa los
   pies, delante el jugador se ve completo); no va horneada. */
function paintRiverSourceRock(c,r){
 const s=r.s,h=r.h,x=r.tx*T+16,y=(r.ty+1)*T-2;
 const w=34*s*(.82+h*.42),hh=27*s*(1.18-h*.38),lean=(h-.5)*7;
 c.save();c.lineCap='round';c.lineJoin='round';
 c.fillStyle='rgba(18,24,14,.30)';c.beginPath();c.ellipse(x+3,y-1,w*.58,6*s,0,0,6.283);c.fill();
 const pts=[[-.52,.02],[-.46,-.42],[-.22,-.78],[.08,-.94],[.38,-.72],[.54,-.28],[.48,.02]];
 c.beginPath();c.moveTo(x+pts[0][0]*w,y+pts[0][1]*hh);
 for(let i=1;i<pts.length;i++){const p=pts[i],q=pts[i-1];
  c.quadraticCurveTo(x+q[0]*w+lean,y+q[1]*hh,x+(q[0]+p[0])/2*w+lean*.6,y+(q[1]+p[1])/2*hh)}
 c.quadraticCurveTo(x+.52*w,y-.02*hh,x+.30*w,y+2);
 c.quadraticCurveTo(x,y+4,x-.34*w,y+2);c.closePath();
 c.fillStyle=h<.33?'#6f6a61':h<.66?'#7b756a':'#655f57';c.fill();
 c.strokeStyle='rgba(43,40,34,.55)';c.lineWidth=1.6;c.stroke();
 /* faceta clara superior y sombra lateral, curvas */
 c.beginPath();c.moveTo(x-.38*w,y-.38*hh);
 c.quadraticCurveTo(x-.12*w+lean,y-.86*hh,x+.22*w+lean,y-.78*hh);
 c.quadraticCurveTo(x+.05*w,y-.48*hh,x-.18*w,y-.34*hh);
 c.quadraticCurveTo(x-.34*w,y-.30*hh,x-.38*w,y-.38*hh);c.closePath();
 c.fillStyle='rgba(196,188,170,.55)';c.fill();
 c.beginPath();c.moveTo(x+.18*w,y-.72*hh);
 c.quadraticCurveTo(x+.52*w,y-.42*hh,x+.46*w,y-.02*hh);
 c.quadraticCurveTo(x+.24*w,y-.10*hh,x+.16*w,y-.38*hh);
 c.quadraticCurveTo(x+.12*w,y-.58*hh,x+.18*w,y-.72*hh);c.closePath();
 c.fillStyle='rgba(52,49,43,.38)';c.fill();
 /* grietas curvas */
 c.strokeStyle='rgba(48,45,39,.5)';c.lineWidth=1.2;
 for(let k=0;k<3;k++){const gx=x+(-.24+k*.22)*w+lean*.4,gy=y-(.62-k*.13)*hh;
  c.beginPath();c.moveTo(gx,gy);c.quadraticCurveTo(gx+4*s,gy+7*s,gx-2*s,gy+14*s);c.stroke()}
 /* musgo y plantitas en la base */
 for(let k=0;k<4;k++){const mx=x+(-.34+k*.22+(hsU(r.tx,r.ty,9140+k)-.5)*.1)*w,my=y-(.18+hsU(r.tx,r.ty,9150+k)*.42)*hh;
  c.fillStyle=k%2?'rgba(92,150,58,.5)':'rgba(66,124,46,.5)';
  c.beginPath();c.ellipse(mx,my,(3+hsU(r.tx,r.ty,9160+k)*4)*s,(1.6+hsU(r.tx,r.ty,9170+k)*1.6)*s,(h-.5)*.8,0,6.283);c.fill()}
 c.strokeStyle='rgba(74,142,52,.9)';c.lineWidth=1.5;
 for(let k=0;k<5;k++){const bx=x+(-.42+k*.2)*w,bl=(6+hsU(r.tx,r.ty,9180+k)*7)*s;
  c.beginPath();c.moveTo(bx,y+1);c.quadraticCurveTo(bx+(h-.5)*5,y-bl*.6,bx+(hsU(r.tx,r.ty,9190+k)-.5)*9,y-bl);c.stroke()}
 c.restore();
}
/* Terrazas/pozas/hilitos horneados en chunk (curvas, sin fillRect):
   tres hilitos entre rocas y árboles caen a pozas escalonadas con
   chorros y espuma, como la mezcla 4+5 de la hoja. */
function _srcPool(c,cx,cy,rx,ry,seed){
 c.save();c.lineCap='round';
 const rim=[];for(let i=0;i<14;i++){const a=i/14*6.283,w=1+(hsU(seed,i,9201)-.5)*.22;
  rim.push([cx+Math.cos(a)*rx*w,cy+Math.sin(a)*ry*w])}
 c.beginPath();c.moveTo((rim[13][0]+rim[0][0])/2,(rim[13][1]+rim[0][1])/2);
 for(let i=0;i<14;i++){const p=rim[i],q=rim[(i+1)%14];
  c.quadraticCurveTo(p[0],p[1],(p[0]+q[0])/2,(p[1]+q[1])/2)}
 c.closePath();c.fillStyle='#776f62';c.fill();
 c.strokeStyle='rgba(45,42,36,.6)';c.lineWidth=2;c.stroke();
 c.beginPath();c.ellipse(cx,cy,rx*.84,ry*.8,0,0,6.283);
 c.fillStyle='#1d84c9';c.fill();
 c.beginPath();c.ellipse(cx-rx*.18,cy-ry*.18,rx*.55,ry*.48,0,0,6.283);
 c.fillStyle='rgba(92,190,232,.62)';c.fill();
 c.strokeStyle='rgba(240,252,255,.85)';c.lineWidth=2;
 for(let k=0;k<3;k++){c.beginPath();
  c.ellipse(cx,cy,rx*(.34+k*.2),ry*(.3+k*.18),0,.25+k,2.5+k);c.stroke()}
 /* piedritas del borde de la terraza */
 for(let i=0;i<10;i++){const a=i/10*6.283+hsU(seed,i,9202)*.4;
  const px=cx+Math.cos(a)*rx*.97,py=cy+Math.sin(a)*ry*.97,pr=5+hsU(seed,i,9203)*7;
  c.beginPath();c.ellipse(px,py,pr,pr*.62,a,0,6.283);
  c.fillStyle=i%2?'#857d6f':'#6b655b';c.fill();
  c.beginPath();c.ellipse(px-pr*.25,py-pr*.28,pr*.42,pr*.2,a,0,6.283);
  c.fillStyle='rgba(205,196,176,.6)';c.fill()}
 c.restore();
}
function _srcJet(c,x,y,len,seed){
 c.save();c.lineCap='round';
 for(let k=-2;k<=2;k++){
  c.strokeStyle=k===0?'rgba(245,253,255,.95)':'rgba(165,225,250,.8)';
  c.lineWidth=k===0?3:2;c.beginPath();c.moveTo(x+k*4,y);
  c.quadraticCurveTo(x+k*5,y+len*.55,x+k*7,y+len);c.stroke()}
 c.strokeStyle='rgba(245,253,255,.9)';c.lineWidth=2;
 for(let k=0;k<3;k++){c.beginPath();
  c.ellipse(x,y+len+3,10+k*8,3.4+k*1.6,0,.15,Math.PI-.15);c.stroke()}
 c.restore();
}
function _srcThread(c,x0,y0,x1,y1,bend){
 c.save();c.lineCap='round';
 const mx=(x0+x1)/2+bend,my=(y0+y1)/2-bend*.35;
 for(const [w,col] of [[13,'rgba(96,88,76,.9)'],[9,'#35a6dc'],[4,'rgba(150,220,248,.9)']]){
  c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x0,y0);
  c.quadraticCurveTo(mx,my,x1,y1);c.stroke()}
 c.strokeStyle='rgba(245,253,255,.85)';c.lineWidth=1.8;
 c.beginPath();c.moveTo(x0,y0-2);c.quadraticCurveTo(mx,my-3,x1,y1-2);c.stroke();
 c.restore();
}
function paintRiverSources(x0,y0,x1,y1){
 if(inCave||!riverSourceInfo.length)return;
 const c=mc;
 for(const info of riverSourceInfo){
  const cx=info.tx*T+16,cy=info.ty*T+16;
  if(cx<x0-340||cx>x1+340||cy<y0-340||cy>y1+340)continue;
  c.save();
  if(info.kind==='rio'){
   /* hilitos desde el monte este y laterales a la poza alta */
   _srcThread(c,cx+168,cy-118,cx+54,cy-38,34);
   _srcThread(c,cx+188,cy+8,cx+62,cy+4,-18);
   _srcThread(c,cx+150,cy+126,cx+48,cy+42,-38);
   _srcPool(c,cx+58,cy-6,50,31,101);
   _srcJet(c,cx+2,cy-4,42,102);
   _srcPool(c,cx-58,cy+8,44,27,103);
   _srcJet(c,cx-112,cy+10,34,104);
  }else{
   _srcThread(c,cx-122,cy-168,cx-34,cy-54,-30);
   _srcThread(c,cx+8,cy-196,cx+2,cy-62,12);
   _srcThread(c,cx+128,cy-158,cx+36,cy-46,32);
   _srcPool(c,cx,cy-52,42,48,201);
   _srcJet(c,cx,cy+8,40,202);
   _srcPool(c,cx+4,cy+72,38,42,203);
   _srcJet(c,cx+4,cy+122,32,204);
  }
  c.restore();
 }
}

const sol=(x,y)=>{const tx=Math.floor(x/T),ty=Math.floor(y/T);if(tx<0||ty<0||tx>=MW||ty>=MH)return true;if(typeof meteorSolidAt==='function'&&meteorSolidAt(x,y))return true;if(typeof armasCampSolid==='function'&&armasCampSolid(tx,ty))return true; /* roca del meteorito: nadie la pisa, se rodea */const t=M[ty][tx];if(t===3||t===21||t===22||t===23||t===30||t===31||t===33||t===42){const lx=x-tx*T,ly=y-ty*T;return lx>10&&lx<22&&ly>16&&ly<30}if(t===6||t===7||t===11||t===12||t===13||t===16||t===20||t===32||t===38||t===41||t===44||t===48||t===49||t===50||t===54||t===55||t===58||t===59||t===60||t===80||t===82||t===88||t===89||t===91||t===93||t===94||t===95||t===96||t===97||t===108||t===127||t===128||t===129||t===111||t===114||t===118||t===119||t===122||t===124||t===132||t===135||t===140||t===144||t===147||t===152||t===153||t===155)return false;return t>=2};
/* ---------- MAPA POR TROZOS (chunks, v2026-11-23c) ---------- */
/* El mapa ya NO se prerenderiza entero en dos lienzos gigantes (eso
   limitaba el tamaño por memoria y por el tope del lienzo del navegador,
   268.435.456 px). Ahora se divide en trozos de 8x8 baldosas (256x256
   px) y solo se guardan en memoria los cercanos a la cámara (caché LRU,
   256 trozos ≈ 64 MB, da igual lo grande que sea el mapa). Cada trozo se
   pinta la primera vez que se necesita (perezoso) y se repinta si una
   baldosa suya cambia (barril/caja destruido o repuesto).
   `mc` es el contexto de pintado actual: apunta al trozo que se está
   pintando (o al lienzo auxiliar fuera de un pintado). Todas las
   funciones paint* dibujan en `mc` con coordenadas absolutas del mundo. */
const CH=8,CHPX=CH*T,CHUNK_MAX=256; /* trozos de 8x8 (2026-12-15): pintar uno cuesta ~1/4 que el de 16x16, así precargar terreno a supervelocidad DIOS no mete un tirón entero en un frame; caché x4 = misma memoria */
const chunkCache=new Map();
const scratchC=document.createElement('canvas');scratchC.width=CHPX;scratchC.height=CHPX;
let mc=scratchC.getContext('2d');
/* `sc` ya no es el lienzo de sangre (stC) del mapa entero: es un sumidero
   que convierte cada fillRect en una mancha de la lista `decals`. Lo usan
   entities.js y update.js (R2(sc,...)): las gotas de sangre que caen al
   suelo y la mancha del cadáver al morir. Así esos archivos no cambian y
   la sangre sigue siendo persistente. */
const sc={fillStyle:'#000',fillRect:function(x,y,w,h){if(decals.length>=2000)decals.shift();decals.push({x:Math.round(x),y:Math.round(y),w:w,h:h,col:this.fillStyle})}};
/* Elementos del mar y la costa (se generan en buildMap con rnd(), en el
   mismo orden que los pintaba paintSeaAndIsland, para que el mapa por
   trozos sea píxel a píxel idéntico al mapa entero). */
let seaBlobs=[],seaWaves=[],sandSpecks=[],seaShells=[],seaStars=[],seaPrints=[],grassBlobs=[];
function genSeaElems(){
 seaBlobs=[];seaWaves=[];sandSpecks=[];seaShells=[];seaStars=[];seaPrints=[];grassBlobs=[];
 const nb=Math.round(12*MW*MH/(84*64)),nw=Math.round(26*MW*MH/(84*64)),ng=Math.round(10*MW*MH/(84*64));
 const ns=Math.round(1500*(MW+MH)/(84+64)),nsh=Math.round(110*(MW+MH)/(84+64)),nst=Math.round(12*(MW+MH)/(84+64)),npr=Math.round(8*(MW+MH)/(84+64));
 for(let i=0;i<nb;i++)seaBlobs.push({x:rnd()*MW*T,y:rnd()*MH*T,r:180+rnd()*240,alt:i%2});
 for(let i=0;i<nw;i++)seaWaves.push({x:rnd()*MW*T,y:rnd()*MH*T,r:14+rnd()*26});
 if(MAPN>600&&coastPts.length){
  const pick=()=>coastPts[(rnd()*coastPts.length)|0];
  for(let i=0;i<ns;i++){const q=pick(),sw=coastSandAtPx(q[0],q[1])*T;
   const d=(0.04+0.94*Math.pow(rnd(),0.8))*sw;
   sandSpecks.push({x:q[0]-q[2]*d,y:q[1]-q[3]*d,s:1+((rnd()*3)|0),c:['#b09868','#d8c088','#c8a870','#e8d8a8','#a8895a'][i%5]})}
  for(let i=0;i<nsh;i++){const q=pick(),sw=coastSandAtPx(q[0],q[1])*T;
   const d=(0.12+0.72*rnd())*sw;
   seaShells.push({x:q[0]-q[2]*d,y:q[1]-q[3]*d,c:i%3?'#e8e0d0':'#d8a0a0'})}
  for(let i=0;i<nst;i++){const q=pick(),sw=coastSandAtPx(q[0],q[1])*T;
   const d=(0.08+0.5*rnd())*sw;
   seaStars.push({x:q[0]-q[2]*d,y:q[1]-q[3]*d})}
  for(let i=0;i<npr;i++){const idx=(rnd()*coastPts.length)|0;const tr=[];
   for(let k=0;k<6;k++){const q=coastPts[(idx+k*2)%coastPts.length];
    const d=coastSandAtPx(q[0],q[1])*T*0.55;
    tr.push([q[0]-q[2]*d,q[1]-q[3]*d])}
   seaPrints.push(tr)}
 }else{
  for(let i=0;i<ns;i++){const a=rnd()*6.283185307,r=islandR(a)-(0.04+0.94*Math.pow(rnd(),0.8))*sandW(a);sandSpecks.push({x:islandCX+Math.cos(a)*r,y:islandCY+Math.sin(a)*r,s:1+((rnd()*3)|0),c:['#b09868','#d8c088','#c8a870','#e8d8a8','#a8895a'][i%5]})}
  for(let i=0;i<nsh;i++){const a=rnd()*6.283185307,r=islandR(a)-(0.12+0.72*rnd())*sandW(a);seaShells.push({x:islandCX+Math.cos(a)*r,y:islandCY+Math.sin(a)*r,c:i%3?'#e8e0d0':'#d8a0a0'})}
  for(let i=0;i<nst;i++){const a=rnd()*6.283185307,r=islandR(a)-(0.08+0.5*rnd())*sandW(a);seaStars.push({x:islandCX+Math.cos(a)*r,y:islandCY+Math.sin(a)*r})}
  for(let i=0;i<npr;i++){let a=rnd()*6.283185307;const tr=[];for(let k=0;k<6;k++){a+=0.012;const r=islandR(a)-sandW(a)*0.55;tr.push([islandCX+Math.cos(a)*r,islandCY+Math.sin(a)*r])}seaPrints.push(tr)}
 }
 for(let i=0;i<ng;i++)grassBlobs.push({x:islandCX+(rnd()-0.5)*coastRx*1.4,y:islandCY+(rnd()-0.5)*coastRy*1.4,r:120+rnd()*220,alt:i%2});
}
/* Pinta un trozo completo (mar + baldosas) en un lienzo nuevo de 512x512.
   Las baldosas se pintan con 3 filas extra POR DEBAJO: el faro (68 px) y
   el mástil del naufragio (14 px) sobresalen de su baldosa hacia ARRIBA,
   así que un objeto de las 3 filas de abajo puede asomar en este trozo;
   sin esas filas quedaría cortado en el borde. (Los objetos nunca
   sobresalen hacia abajo, así que por arriba no hace falta nada.) */
/* Cesped hibrido opcion 3 (solo pruebas):
   briznas cortas y tupidas como la textura IA que elegí.
   METODO REAL (en plastilina): NO se pega la imagen IA como textura
   repetida. Se intento recortar mechoncitos de esa imagen y no salen
   limpios: es una alfombra densa sin fondo, cada recorte trae el
   verde de al lado pegado y quedaria un parche cuadrado sucio. Asi
   que se tomo de la referencia la FORMA (mechoncitos en V de briznas
   cortas de 2 px, punta clara amarillo-verde, base oscura) y la
   PALETA medida de la imagen (#3b7735 a #86b83f, punta #9cc84e,
   bajada un poco porque el juego ya satura) y el codigo REDIBUJA
   12 mechoncitos base pixel a pixel una sola vez (sprites
   prerenderizados por bioma y tono) y los siembra horneados en el
   chunk variando posicion, espejo, tamano y tono por hash
   determinista: sin cuadricula, sin patron repetido evidente y con
   coste por fotograma cero. Pradera verde vivo, jungla mas oscura,
   alta y tupida, bosque intermedio apagado. En los bordes con
   arena/tierra/otro bioma la siembra se aclara poco a poco (menos
   mechones y mas transparentes segun cuantos vecinos siguen siendo
   suelo verde), sin linea recta ni tiles sueltos. */
let _carpetStats={cells:0,blades:0};
let _tuftSpr=null;
function _buildTufts(){
 /* Paleta bajada 2026-12-16 (hierba con luz artificial, muy
    brillante de dia): puntas menos luminosas y menos saturadas,
    porque el juego ya aplica tonalidad saturada (saturate 1.5) sobre
    todo el lienzo y la punta #9cc84e se volvia neon. Verde vivo pero
    natural; jungla sigue mas oscura que pradera. */
 const _pal={0:['#2c5a2e','#3f7038','#578544','#759a52'],
             3:['#1e4729','#2b5f34','#41763c','#5d8a48'],
             4:['#25492c','#346236','#4c7a40','#6a8f4e']};
 const _hh=(a,b,sd)=>{let h=(a*374761393+b*668265263+sd*974634211)|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296};
 _tuftSpr={};
 for(const bm of[0,3,4]){_tuftSpr[bm]=[];
  for(let tone=0;tone<3;tone++){const cols=_pal[bm].map(c=>shade(c,(tone-1)*.07));const set=[];
   for(let t=0;t<12;t++){
    const cv=document.createElement('canvas');cv.width=15;cv.height=11;
    const c=cv.getContext('2d');
    const nb=5+Math.floor(_hh(t,bm,8100)*3); /* 5-7 briznas por mechon */
    for(let b=0;b<nb;b++){
     const bx=2+b*(11/Math.max(1,nb-1))+(_hh(t,b,8110)-.5)*2;
     const hh=6+Math.floor(_hh(t,b,8120)*4); /* 6-9 px: corto, a los pies */
     const lean=(_hh(t,b,8130)-.5)*6+(b-(nb-1)/2)*.9; /* abanico en V */
     for(let st=0;st<hh;st++){
      const x=Math.round(bx+lean*st/hh),y=10-st;
      const f=st/hh;
      c.fillStyle=f>.88?cols[3]:f>.6?cols[2]:f>.3?cols[1]:cols[0];
      c.fillRect(x,y,st>hh-3?1:2,1);
      if(st===2&&_hh(t,b,8140)>.55)c.fillRect(x+(lean>=0?2:-1),y,1,1); /* hojita lateral */
     }
    }
    set.push(cv);
   }
   _tuftSpr[bm].push(set);
  }
 }
}
/* Tierrita en pradera y bosque: manchitas de tierra cafe irregular
   sobre el cesped, como la de la captura que marque: bordes curvos
   que se funden con la hierba, puntitos dentro y mechones asomando
   (la alfombra de cesped se siembra despues, encima). Solo pintura
   horneada en el chunk: no toca colision ni tiles; en minimapa y
   mapa grande la reflejo con dirtMapStrength, misma semilla y formas.
   La posicion y la forma salen de la semilla del jugador
   (contentSeed): otra semilla, otra reparticion de tierrita.
   Formas: 0 mancha redonda, 1 mancha alargada, 2 caminito curvo que
   no lleva a ningun lado, 3 caminito con bifurcacion, 4 grupito de
   manchitas, 5 media luna, 6 tierra al pie de arbol o roca. */
let _dirtStats={patches:0,byType:{}};
function paintDirtPatches(ox,oy){
 const sd0=(typeof contentSeed!=='undefined'?contentSeed:7)|0;
 const hh=(a,b,sd)=>{let h=(a*374761393+b*668265263+(sd^Math.imul(sd0,2654435761))*974634211)|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296};
 /* Rendimiento: la primera version pintaba cada mancha en tres
    capas con clip, escaneando el cuadrado entero de la mancha tres
    veces y calculando ruido de color por celdita; un chunk de
    pradera costaba mas de 100 ms y se notaba en tirones al caminar
    (la precarga pinta al menos un chunk por cuadro). Ahora cada
    celdita se visita una sola vez, solo dentro del chunk, con la
    misma forma irregular, los mismos colores y el alfa combinado
    de las tres capas: el aspecto queda igual y el coste cae a una
    fraccion. */
 const _greenCache=new Map();
 const greenAt=(px,py)=>{
  const tx=Math.floor(px/T),ty=Math.floor(py/T);
  const key=tx+ty*MW;let v=_greenCache.get(key);
  if(v===undefined){
   v=!(tx<0||ty<0||tx>=MW||ty>=MH||!M[ty]||M[ty][tx]!==0||
     (BM[ty*MW+tx]!==0&&BM[ty*MW+tx]!==4)||
     (typeof floorAt==='function'&&floorAt(tx,ty))||
     (typeof waterPx==='function'&&waterPx(tx*T+16,ty*T+16)));
   _greenCache.set(key,v)}
  return v};
 const _colCache=new Map();
 const dirtCol=(px,py)=>{
  /* el ruido de color cambia despacio (escalas de 72 y 176 px):
     lo cacheo en una rejilla de 10 px sin que se note */
  const qx=Math.round(px/10),qy=Math.round(py/10),key=qx+qy*100000;
  let s=_colCache.get(key);
  if(s===undefined){
   const c=drySoilRGBAt(qx*10,qy*10,'dirt');
   /* un punto mas cafe y calido que la tierra de ruinas, como la
      mancha de la captura, sin quemarse con la tonalidad saturada */
   s='rgb('+Math.min(255,Math.round(c[0]*1.06+6))+','+Math.round(c[1]*1.04+3)+','+Math.round(c[2]*.92)+')';
   _colCache.set(key,s)}
  return s};
 function fillBlob(cx,cy,rx,ry,rot,seed){
  /* tres capas encogiendo (alfa .32/.55/.92) combinadas en una
     sola pasada: el borde se funde con el cesped sin linea dura,
     y solo se pinta donde el suelo sigue siendo pradera o bosque
     libre y dentro de este chunk */
  const R=Math.max(rx,ry)*1.35;
  const x0=Math.max(ox,Math.floor((cx-R)/5)*5),x1=Math.min(ox+CHPX,cx+R);
  const y0=Math.max(oy,Math.floor((cy-R)/5)*5),y1=Math.min(oy+CHPX,cy+R);
  if(x1<=x0||y1<=y0)return;
  const cos=Math.cos(rot),sin=Math.sin(rot);
  const wob=[];for(let i=0;i<14;i++)wob.push(.72+.5*hh(seed,i,9101)+.22*Math.sin(i/14*Math.PI*6+seed));
  for(let py=y0;py<y1;py+=5)for(let px=x0;px<x1;px+=5){
   const dx=px+2-cx,dy=py+2-cy;
   const lx=(dx*cos+dy*sin)/rx,ly=(-dx*sin+dy*cos)/ry;
   const q2=lx*lx+ly*ly;if(q2>1.9)continue;
   let a=Math.atan2(ly,lx);if(a<0)a+=6.283185307;
   const w=wob[Math.round(a/6.283185307*14)%14];
   const q=Math.sqrt(q2)/w;if(q>1)continue;
   if(!greenAt(px+2,py+2))continue;
   mc.globalAlpha=q<=.78?.9755:q<=.9?.694:.32;
   mc.fillStyle=dirtCol(px,py);mc.fillRect(px,py,5,5)}
  mc.globalAlpha=1;
  /* puntitos y piedritas dentro de la mancha */
  for(let i=0;i<34;i++){
   const a=hh(seed,i,9201)*6.283,r=Math.sqrt(hh(seed,i,9202))*.72;
   const px=cx+Math.cos(a)*rx*r,py=cy+Math.sin(a)*ry*r;
   if(!greenAt(px,py))continue;
   mc.fillStyle=hh(seed,i,9203)>.5?'rgba(46,32,18,.55)':'rgba(214,190,150,.5)';
   mc.fillRect(px,py,2,2)}}
 function caminito(cx,cy,seed,branch){
  const ang=hh(seed,1,9301)*6.283,len=90+hh(seed,2,9302)*110;
  const bend=(hh(seed,3,9303)-.5)*1.5;
  const pts=[];
  for(let i=0;i<=10;i++){const f=i/10;
   const a=ang+bend*Math.sin(f*3.1);
   pts.push([cx+Math.cos(a)*len*(f-.5),cy+Math.sin(a)*len*(f-.5)*.72])}
  const draw=(list,w0)=>{
   for(let i=0;i<list.length;i++){const f=i/(list.length-1);
    const w=w0*(0.45+0.55*Math.sin(Math.PI*Math.min(1,Math.max(0,f))))*(0.85+hh(seed,i,9310)*.3);
    fillBlob(list[i][0],list[i][1],w,w*.78,ang,seed*31+i)}}
  draw(pts,17+hh(seed,4,9304)*8);
  if(branch){
   const mid=pts[5],ba=ang+(hh(seed,5,9305)>.5?1:-1)*(.7+hh(seed,6,9306)*.6);
   const bl=45+hh(seed,7,9307)*55,bpts=[];
   for(let i=0;i<=6;i++){const f=i/6;
    bpts.push([mid[0]+Math.cos(ba)*bl*f,mid[1]+Math.sin(ba)*bl*f*.72])}
   draw(bpts,13)}}
 let patches=0;const byType={};
 const CELL=160;
 const cx0=Math.floor((ox-170)/CELL),cx1=Math.floor((ox+CHPX+170)/CELL);
 const cy0=Math.floor((oy-170)/CELL),cy1=Math.floor((oy+CHPX+170)/CELL);
 for(let gy=cy0;gy<=cy1;gy++)for(let gx=cx0;gx<=cx1;gx++){
  const seed=gx*7919+gy*104729;
  const px=gx*CELL+30+hh(gx,gy,9401)*(CELL-60);
  const py=gy*CELL+30+hh(gx,gy,9402)*(CELL-60);
  if(!greenAt(px,py))continue;
  const bm=BM[Math.floor(py/T)*MW+Math.floor(px/T)];
  if(hh(gx,gy,9403)>(bm===4?.62:.7))continue; /* partecitas, no desierto */
  const type=Math.floor(hh(gx,gy,9404)*6);
  const rot=hh(gx,gy,9405)*6.283;
  if(type===0)fillBlob(px,py,50+hh(gx,gy,9410)*54,36+hh(gx,gy,9411)*40,rot,seed);
  else if(type===1)fillBlob(px,py,64+hh(gx,gy,9412)*58,20+hh(gx,gy,9413)*16,rot,seed);
  else if(type===2)caminito(px,py,seed,false);
  else if(type===3)caminito(px,py,seed,true);
  else if(type===4){const n=3+Math.floor(hh(gx,gy,9414)*3);
   for(let i=0;i<n;i++)fillBlob(px+(hh(seed,i,9415)-.5)*105,py+(hh(seed,i,9416)-.5)*78,
    16+hh(seed,i,9417)*24,12+hh(seed,i,9418)*17,rot+i,seed*17+i)}
  else{ /* media luna: manchitas en arco */
   const R=44+hh(gx,gy,9419)*36,a0=rot;
   for(let i=0;i<6;i++){const a=a0+i/5*2.2;
    fillBlob(px+Math.cos(a)*R,py+Math.sin(a)*R*.72,17+hh(seed,i,9420)*12,13+hh(seed,i,9421)*9,a,seed*23+i)}}
  patches++;byType[type]=(byType[type]||0)+1;
 }
 /* tierra al pie de algunos arboles y rocas del chunk */
 const tx0=Math.max(0,Math.floor(ox/T)-2),tx1=Math.min(MW-1,Math.floor((ox+CHPX)/T)+2);
 const ty0=Math.max(0,Math.floor(oy/T)-2),ty1=Math.min(MH-1,Math.floor((oy+CHPX)/T)+2);
 for(let ty=ty0;ty<=ty1;ty++)for(let tx=tx0;tx<=tx1;tx++){
  const t=M[ty][tx];
  if(t!==5&&!(typeof TREE_TILES!=='undefined'&&TREE_TILES.includes(t)))continue;
  const bm=BM[ty*MW+tx];if(bm!==0&&bm!==4)continue;
  if(hh(tx,ty,9430)>.2)continue;
  const px=tx*T+16+(hh(tx,ty,9431)-.5)*26,py=ty*T+30+hh(tx,ty,9432)*12;
  fillBlob(px,py,30+hh(tx,ty,9433)*22,17+hh(tx,ty,9434)*12,hh(tx,ty,9435)*6.283,tx*31+ty);
  patches++;byType[6]=(byType[6]||0)+1;
 }
 _dirtStats={patches:patches,byType:byType};
}
/* La misma tierrita para minimapa y mapa grande: repito la cuenta de
   celdas, formas y semilla de paintDirtPatches y devuelvo que tan
   fuerte cae la mancha en el centro del tile. Solo pradera y bosque,
   tal cual se ve jugando; en jungla no hay tierrita de esta. Cacheo
   por tile para que abrir el mapa grande no recalcule todo cada vez. */
let _dirtMapCache=null;
function dirtMapStrength(tx,ty){
 if(tx<0||ty<0||tx>=MW||ty>=MH||!M[ty]||M[ty][tx]!==0)return 0;
 const bm=BM[ty*MW+tx];if(bm!==0&&bm!==4)return 0;
 const sd0=(typeof contentSeed!=='undefined'?contentSeed:7)|0;
 const key=sd0+':'+MW+'x'+MH;
 if(!_dirtMapCache||_dirtMapCache.key!==key)
  _dirtMapCache={key:key,data:new Int8Array(MW*MH).fill(-1)};
 const idx=ty*MW+tx,cached=_dirtMapCache.data[idx];
 if(cached>=0)return cached/100;
 const hh=(a,b,sd)=>{let h=(a*374761393+b*668265263+(sd^Math.imul(sd0,2654435761))*974634211)|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296};
 const px=tx*T+16,py=ty*T+16;
 const greenAt=(x,y)=>{const gx=Math.floor(x/T),gy=Math.floor(y/T);
  return !(gx<0||gy<0||gx>=MW||gy>=MH||!M[gy]||M[gy][gx]!==0||
   (BM[gy*MW+gx]!==0&&BM[gy*MW+gx]!==4)||
   (typeof floorAt==='function'&&floorAt(gx,gy))||
   (typeof waterPx==='function'&&waterPx(gx*T+16,gy*T+16)))};
 const blob=(cx,cy,rx,ry,rot,seed)=>{
  const dx=px-cx,dy=py-cy,cos=Math.cos(rot),sin=Math.sin(rot);
  const lx=(dx*cos+dy*sin)/rx,ly=(-dx*sin+dy*cos)/ry,q2=lx*lx+ly*ly;
  if(q2>1.9)return 0;
  let a=Math.atan2(ly,lx);if(a<0)a+=6.283185307;
  const i=Math.round(a/6.283185307*14)%14;
  const w=.72+.5*hh(seed,i,9101)+.22*Math.sin(i/14*Math.PI*6+seed);
  const q=Math.sqrt(q2)/w;
  return q<=.78?1:q<=.9?.7:q<=1?.35:0};
 const caminito=(cx,cy,seed,branch)=>{
  const ang=hh(seed,1,9301)*6.283,len=90+hh(seed,2,9302)*110;
  const bend=(hh(seed,3,9303)-.5)*1.5,pts=[];
  for(let i=0;i<=10;i++){const f=i/10,a=ang+bend*Math.sin(f*3.1);
   pts.push([cx+Math.cos(a)*len*(f-.5),cy+Math.sin(a)*len*(f-.5)*.72])}
  let best=0;
  const draw=(list,w0)=>{for(let i=0;i<list.length;i++){const f=i/(list.length-1);
   const w=w0*(0.45+0.55*Math.sin(Math.PI*Math.min(1,Math.max(0,f))))*(0.85+hh(seed,i,9310)*.3);
   best=Math.max(best,blob(list[i][0],list[i][1],w,w*.78,ang,seed*31+i))}};
  draw(pts,17+hh(seed,4,9304)*8);
  if(branch){const mid=pts[5],ba=ang+(hh(seed,5,9305)>.5?1:-1)*(.7+hh(seed,6,9306)*.6);
   const bl=45+hh(seed,7,9307)*55,bpts=[];
   for(let i=0;i<=6;i++){const f=i/6;
    bpts.push([mid[0]+Math.cos(ba)*bl*f,mid[1]+Math.sin(ba)*bl*f*.72])}
   draw(bpts,13)}
  return best};
 let best=0;const CELL=160;
 const gx0=Math.floor((px-190)/CELL),gx1=Math.floor((px+190)/CELL);
 const gy0=Math.floor((py-190)/CELL),gy1=Math.floor((py+190)/CELL);
 for(let gy=gy0;gy<=gy1;gy++)for(let gx=gx0;gx<=gx1;gx++){
  const seed=gx*7919+gy*104729;
  const cx=gx*CELL+30+hh(gx,gy,9401)*(CELL-60);
  const cy=gy*CELL+30+hh(gx,gy,9402)*(CELL-60);
  if(!greenAt(cx,cy))continue;
  const cbm=BM[Math.floor(cy/T)*MW+Math.floor(cx/T)];
  if(hh(gx,gy,9403)>(cbm===4?.62:.7))continue;
  const type=Math.floor(hh(gx,gy,9404)*6),rot=hh(gx,gy,9405)*6.283;
  if(type===0)best=Math.max(best,blob(cx,cy,50+hh(gx,gy,9410)*54,36+hh(gx,gy,9411)*40,rot,seed));
  else if(type===1)best=Math.max(best,blob(cx,cy,64+hh(gx,gy,9412)*58,20+hh(gx,gy,9413)*16,rot,seed));
  else if(type===2)best=Math.max(best,caminito(cx,cy,seed,false));
  else if(type===3)best=Math.max(best,caminito(cx,cy,seed,true));
  else if(type===4){const n=3+Math.floor(hh(gx,gy,9414)*3);
   for(let i=0;i<n;i++)best=Math.max(best,blob(cx+(hh(seed,i,9415)-.5)*105,cy+(hh(seed,i,9416)-.5)*78,
    16+hh(seed,i,9417)*24,12+hh(seed,i,9418)*17,rot+i,seed*17+i))}
  else{const R=44+hh(gx,gy,9419)*36;
   for(let i=0;i<6;i++){const a=rot+i/5*2.2;
    best=Math.max(best,blob(cx+Math.cos(a)*R,cy+Math.sin(a)*R*.72,
     17+hh(seed,i,9420)*12,13+hh(seed,i,9421)*9,a,seed*23+i))}}
  if(best>=1)break;
 }
 if(best<1)for(let fy=ty-2;fy<=ty+2;fy++)for(let fx=tx-2;fx<=tx+2;fx++){
  if(fx<0||fy<0||fx>=MW||fy>=MH||!M[fy])continue;
  const t=M[fy][fx];
  if(t!==5&&!(typeof TREE_TILES!=='undefined'&&TREE_TILES.includes(t)))continue;
  const fbm=BM[fy*MW+fx];if(fbm!==0&&fbm!==4)continue;
  if(hh(fx,fy,9430)>.2)continue;
  best=Math.max(best,blob(fx*T+16+(hh(fx,fy,9431)-.5)*26,fy*T+30+hh(fx,fy,9432)*12,
   30+hh(fx,fy,9433)*22,17+hh(fx,fy,9434)*12,hh(fx,fy,9435)*6.283,fx*31+fy));
 }
 _dirtMapCache.data[idx]=Math.round(best*100);
 return best;
}
function paintGrassCarpet(ox,oy){
 if(!_tuftSpr)_buildTufts();
 const _hh=(a,b,sd)=>{let h=(a*374761393+b*668265263+sd*974634211)|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296};
 const _green=(px,py)=>{
  const tx=Math.floor(px/T),ty=Math.floor(py/T);
  if(tx<0||ty<0||tx>=MW||ty>=MH||!M[ty]||M[ty][tx]!==0)return false;
  const bm=BM[ty*MW+tx];return bm===0||bm===3||bm===4;
 };
 const _blocked=new Set();
 const _blk=(x,y)=>_blocked.add(x+y*MW);
 if(typeof placedCampfires!=='undefined')for(const c of placedCampfires)_blk(c.tx,c.ty);
 if(typeof placedBeds!=='undefined')for(const b of placedBeds)_blk(b.tx,b.ty);
 if(typeof placedWorkbenches!=='undefined')for(const w of placedWorkbenches){_blk(w.tx,w.ty);if(w.rot)_blk(w.tx,w.ty+1);else _blk(w.tx+1,w.ty)}
 if(typeof placedFurnaces!=='undefined')for(const w of placedFurnaces){_blk(w.tx,w.ty);_blk(w.tx+1,w.ty)}if(typeof placedKitchens!=='undefined')for(const w of placedKitchens){_blk(w.tx,w.ty);_blk(w.tx+1,w.ty)}
 if(typeof placedStorage!=='undefined')for(const s of placedStorage)_blk(s.tx,s.ty);
 let cells=0,blades=0;
 mc.imageSmoothingEnabled=false;
 for(let gy=oy;gy<oy+CHPX;gy+=8)for(let gx=ox;gx<ox+CHPX;gx+=8){
  const cx8=gx>>3,cy8=gy>>3;
  /* Lineas repetidas: la siembra iba en
     celdas de 8 px con jitter vertical de solo 9 px, asi que las
     bases/puntas de los mechones se alineaban en filas cada 8 px.
     Ahora el jitter cubre +-9 px en ambos ejes (mas que la celda)
     y un ruido continuo de ~96 px modula densidad y tono: hay
     zonas mas tupidas/oscuras y otras mas ralas/claras sin filas,
     sin lunares (el ruido es amplio y suave) ni brillo nuevo. */
  const px=gx-5+_hh(cx8,cy8,7401)*18,py=gy-5+_hh(cx8,cy8,7402)*18;
  const _dens=typeof vnoise==='function'?vnoise(px/96,py/96,7417):.5;
  const tx=Math.floor(px/T),ty=Math.floor(py/T);
  if(tx<0||ty<0||tx>=MW||ty>=MH||!M[ty])continue;
  const bm=BM[ty*MW+tx];
  if(M[ty][tx]!==0||(bm!==0&&bm!==3&&bm!==4))continue;
  if(_blocked.has(tx+ty*MW))continue;
  if(typeof floorAt==='function'&&floorAt(tx,ty))continue;
  if(typeof groundSoil==='function'&&groundSoil(tx,ty)==='sand')continue;
  if(typeof waterPx==='function'&&waterPx(px,py))continue;
  let _ladD=1e9;
  for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++)if(M[ty+j]&&M[ty+j][tx+i]===98)
   _ladD=Math.min(_ladD,Math.hypot(px-((tx+i)*T+16),py-((ty+j)*T+16)));
  if(_ladD<58&&_hh(cx8,cy8,7403)<(58-_ladD)/58)continue;
  /* fundido de borde: vecinos verdes a 13 px en cruz */
  const nb=(_green(px-13,py)?1:0)+(_green(px+13,py)?1:0)+(_green(px,py-13)?1:0)+(_green(px,py+13)?1:0);
  const edge=nb/4;
  if(_hh(cx8,cy8,7404)>(.22+.62*edge)*(.86+.28*_dens))continue;
  cells++;
  const nT=(bm===3&&_hh(cx8,cy8,7405)>.45)?2:1; /* jungla mas tupida */
  for(let k=0;k<nT;k++){
   const _tone=Math.max(0,Math.min(2,Math.floor(_dens*3+(_hh(cx8,cy8,7410+k)-.5)*1.2)));
   const spr=_tuftSpr[bm][_tone][Math.floor(_hh(cx8,cy8,7420+k)*12)];
   const sc=((bm===3?1.02:.88)+_hh(cx8,cy8,7430+k)*.3)*(.9+.22*_dens);
   const w=15*sc*(.9+_hh(cx8,cy8,7440+k)*.35),h=11*sc;
   const dx=px+(k?(_hh(cx8,cy8,7450)-.5)*9:0),dy=py+(k?(_hh(cx8,cy8,7460)-.5)*6:0);
   mc.globalAlpha=(.58+.34*edge)*(.88+.1*_dens+_hh(cx8,cy8,7470+k)*.08);
   if(_hh(cx8,cy8,7480+k)>.5)mc.drawImage(spr,dx+w/2,dy-h,-w,h); /* espejo */
   else mc.drawImage(spr,dx-w/2,dy-h,w,h);
   blades++;
  }
 }
 mc.globalAlpha=1;mc.imageSmoothingEnabled=true;
 _carpetStats={cells:cells,blades:blades};
}
/* Suelo de cueva sin damero (2026-12-25): adapto mi tierrita
   irregular de superficie a los tonos de cueva. Nada de fillRect
   en esta pasada: el suelo se cubre con manchitas de borde curvo
   e irregular (la misma ondulacion de 14 puntos de paintDirtPatches)
   y degradados suaves, sin lineas rectas ni cambios bruscos de
   tono. Recorto todo a la union de tiles de suelo, asi las paredes
   quedan exactamente como siempre. No toco la rejilla: colision,
   excavacion y minimapa leen los mismos tiles de siempre. */
function paintCaveFloorBlend(ox,oy){
 const esSuelo=t=>t===82||t===84||t===85||t===86||t===87||t===88||t===89;
 const tx0=Math.floor(ox/T)-1,tx1=Math.floor((ox+CHPX-1)/T)+1;
 const ty0=Math.floor(oy/T)-1,ty1=Math.floor((oy+CHPX-1)/T)+1;
 const tile=(x,y)=>(M[y]&&x>=0&&x<MW)?M[y][x]:83;
 const sd0=(typeof contentSeed!=='undefined'?contentSeed:7)|0;
 const hh=(a,b,sd)=>{let h=(a*374761393+b*668265263+(sd^Math.imul(sd0,2654435761))*974634211)|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296};
 mc.save();mc.beginPath();mc.rect(ox,oy,CHPX,CHPX);mc.clip();
 /* recorte al suelo: nada de esta pasada puede pintar una pared */
 mc.beginPath();
 for(let ty=ty0;ty<=ty1;ty++)for(let tx=tx0;tx<=tx1;tx++)
  if(esSuelo(tile(tx,ty)))mc.rect(tx*T,ty*T,T,T);
 mc.clip();
 /* base pareja del suelo: apaga el damero de 3 tonos por tile.
    Es el relleno de la union de suelo, sin fillRect ni lineas. */
 mc.fillStyle='rgba(56,44,32,.9)';
 mc.beginPath();
 for(let ty=ty0;ty<=ty1;ty++)for(let tx=tx0;tx<=tx1;tx++)
  if(esSuelo(tile(tx,ty)))mc.rect(tx*T,ty*T,T,T);
 mc.fill();
 /* manchita irregular tipo tierrita: borde curvo ondulado de 14
    puntos unidos con curvas, degradado del centro al borde para
    que el tono se funda sin corte */
 const mancha=(cx,cy,rx,ry,rot,seed,tono,alfa)=>{
  const cos=Math.cos(rot),sin=Math.sin(rot),pts=[];
  for(let i=0;i<14;i++){
   const a=i/14*6.283185307;
   const w=.72+.5*hh(seed,i,9101)+.22*Math.sin(i/14*Math.PI*6+seed);
   const lx=Math.cos(a)*rx*w,ly=Math.sin(a)*ry*w;
   pts.push([cx+lx*cos-ly*sin,cy+lx*sin+ly*cos]);
  }
  const g=mc.createRadialGradient(cx,cy,2,cx,cy,Math.max(rx,ry)*1.25);
  g.addColorStop(0,'rgba('+tono+','+alfa+')');
  g.addColorStop(.65,'rgba('+tono+','+(alfa*.55)+')');
  g.addColorStop(1,'rgba('+tono+',0)');
  mc.fillStyle=g;mc.beginPath();
  const mx=(pts[13][0]+pts[0][0])/2,my=(pts[13][1]+pts[0][1])/2;
  mc.moveTo(mx,my);
  for(let i=0;i<14;i++){
   const p=pts[i],q=pts[(i+1)%14];
   mc.quadraticCurveTo(p[0],p[1],(p[0]+q[0])/2,(p[1]+q[1])/2);
  }
  mc.closePath();mc.fill();
 };
 const tonos=['70,56,40','44,35,26','62,50,38','50,40,30','76,62,45','40,32,24'];
 /* capa grande: manchas amplias que cruzan muchos tiles */
 const CELL=128;
 for(let gy=Math.floor((oy-160)/CELL);gy<=Math.floor((oy+CHPX+160)/CELL);gy++)
  for(let gx=Math.floor((ox-160)/CELL);gx<=Math.floor((ox+CHPX+160)/CELL);gx++){
   const seed=gx*7919+gy*104729;
   const cx=gx*CELL+24+hh(gx,gy,7601)*(CELL-48);
   const cy=gy*CELL+24+hh(gx,gy,7602)*(CELL-48);
   mancha(cx,cy,62+hh(gx,gy,7603)*52,46+hh(gx,gy,7604)*40,
    hh(gx,gy,7605)*6.283,seed,tonos[(hh(gx,gy,7606)*tonos.length)|0],.42);
   /* grupito de manchitas menores junto a la grande, como la
      tierrita de superficie */
   const n=2+((hh(gx,gy,7607)*3)|0);
   for(let k=0;k<n;k++)
    mancha(cx+(hh(seed,k,7610)-.5)*150,cy+(hh(seed,k,7611)-.5)*110,
     20+hh(seed,k,7612)*26,15+hh(seed,k,7613)*20,
     hh(seed,k,7614)*6.283,seed*17+k,
     tonos[(hh(seed,k,7615)*tonos.length)|0],.34);
  }
 /* puntitos y piedritas redondos dentro del suelo, sin rectangulos */
 for(let ty=ty0;ty<=ty1;ty++)for(let tx=tx0;tx<=tx1;tx++){
  if(!esSuelo(tile(tx,ty)))continue;
  for(let k=0;k<5;k++){
   const px=tx*T+3+hh(tx*7+k,ty,7620+k)*26;
   const py=ty*T+3+hh(tx,ty*7+k,7630+k)*26;
   mc.fillStyle=hh(tx,ty,7640+k)>.5?'rgba(34,26,18,.5)':'rgba(112,92,68,.42)';
   mc.beginPath();mc.ellipse(px,py,1.6,1.2,hh(tx,ty,7650+k)*3.14,0,6.283);mc.fill();
  }
 }
 mc.restore();
}
function paintChunk(cx,cy){
 const ox=cx*CHPX,oy=cy*CHPX;
 const cv=document.createElement('canvas');cv.width=CHPX;cv.height=CHPX;
 const c=cv.getContext('2d');
 const prevMc=mc;mc=c;
 try{
  mc.save();mc.translate(-ox,-oy);
  if(inTestZone){mc.fillStyle='#3d5a2e';mc.fillRect(ox,oy,CHPX,CHPX)}else if(!inCave){paintSeaAndIsland(ox,oy,ox+CHPX,oy+CHPX);paintWaterBodies(ox,oy,ox+CHPX,oy+CHPX)} /* pinto el suelo normal y despues la forma suave del agua, bajo los objetos */
  const x0=cx*CH,tx1=Math.min(MW-1,(cx+1)*CH-1);
  const y0=cy*CH,ty1=Math.min(MH-1,(cy+1)*CH+2);
  for(let ty=y0;ty<=ty1;ty++)for(let tx=x0;tx<=tx1;tx++)paintTileDraw(tx,ty);
  if(!inCave&&!inTestZone){paintDirtPatches(ox,oy);paintGrassCarpet(ox,oy);paintCoastEcotone(ox,oy,ox+CHPX,oy+CHPX);paintShorePlants(ox,oy,ox+CHPX,oy+CHPX);paintRiverSources(ox,oy,ox+CHPX,oy+CHPX);for(let ty=y0;ty<=ty1;ty++)for(let tx=x0;tx<=tx1;tx++)if(M[ty][tx]===98)paintObject(tx,ty)} /* tras los tiles: lenguas de costa y orilla; la escalera se repinta encima completa, nunca semitransparente bajo el ecotono (2026-12-15) */
  if(inCave){paintCaveFloorBlend(ox,oy);paintCaveRiver(ox,oy,ox+CHPX,oy+CHPX)}
  mc.restore();
 }finally{mc=prevMc}
 return{cv:cv,ctx:c};
}
/* Trozo de la caché (LRU: al tocarlo pasa al final; al llenarse se tira
   el más viejo). Si no existe se pinta. */
function getChunk(cx,cy){
 const k=cx+','+cy;let e=chunkCache.get(k);
 if(e){chunkCache.delete(k);chunkCache.set(k,e);return e}
 e=paintChunk(cx,cy);chunkCache.set(k,e);
 while(chunkCache.size>CHUNK_MAX){const fk=chunkCache.keys().next().value;chunkCache.delete(fk)}
 return e;
}
function chunkOf(tx,ty){return[Math.floor(tx/CH),Math.floor(ty/CH)]}
/* Invalida los trozos de una baldosa (y el de encima si la baldosa está en
   las 3 filas de arriba de su trozo: su objeto alto — faro, mástil — puede
   asomar allí): se repintan perezosamente en el próximo cuadro. */
function invalidateTileChunks(tx,ty){
 const c0=chunkOf(tx,ty);
 chunkCache.delete(c0[0]+','+c0[1]);
 if(ty%CH<3&&c0[1]>0)chunkCache.delete(c0[0]+','+(c0[1]-1));
 /* en cueva las manchas del suelo cruzan al trozo vecino: si el
    tile esta pegado al borde del trozo, ese vecino se repinta */
 if(inCave){
  const lx=((tx%CH)+CH)%CH,ly=((ty%CH)+CH)%CH;
  if(lx===0)chunkCache.delete((c0[0]-1)+','+c0[1]);
  if(lx===CH-1)chunkCache.delete((c0[0]+1)+','+c0[1]);
  if(ly===0)chunkCache.delete(c0[0]+','+(c0[1]-1));
  if(ly===CH-1)chunkCache.delete(c0[0]+','+(c0[1]+1));
 }
}
const lightC=document.createElement('canvas');lightC.width=VW>>1;lightC.height=VH>>1;const lc=lightC.getContext('2d');lc.setTransform(.5,0,0,.5,0,0);
/* Luz nocturna a media resolución: la oscuridad es un degradado suave,
   así que dibujarla a la mitad y escalarla con suavizado se ve igual
   y cuesta un cuarto de píxeles. El transform .5 hace que todo el código
   de luces siga usando coordenadas de pantalla completa. */
/* Fase 6: la luz se dibuja con sprites prerenderizados (antes se creaba
   un degradado nuevo por luz y por frame). Mismo aspecto, menos CPU. */
function glowSprite(rgb,stops){const cv=document.createElement('canvas');cv.width=cv.height=256;const c=cv.getContext('2d');const g=c.createRadialGradient(128,128,4,128,128,128);for(const s of stops)g.addColorStop(s[0],'rgba('+rgb+','+s[1]+')');c.fillStyle=g;c.fillRect(0,0,256,256);return cv}
const punchSpr=glowSprite('255,255,255',[[0,1],[0.55,0.55],[1,0]]);
const glowCache={};
function punchLight(c,x,y,r,a){c.globalAlpha=a;c.drawImage(punchSpr,x-r,y-r,r*2,r*2);c.globalAlpha=1}
function glowLight(c,x,y,r,rgb,a){if(!glowCache[rgb])glowCache[rgb]=glowSprite(rgb,[[0,1],[0.6,0.4],[1,0]]);c.globalAlpha=a;c.drawImage(glowCache[rgb],x-r,y-r,r*2,r*2);c.globalAlpha=1}
const beamSpr=(()=>{const cv=document.createElement('canvas');cv.width=280;cv.height=52;const c=cv.getContext('2d');const g=c.createLinearGradient(0,0,280,0);g.addColorStop(0,'rgba(255,255,255,0.5)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.beginPath();c.moveTo(0,26);c.lineTo(280,0);c.lineTo(280,52);c.closePath();c.fill();return cv})();
const vigSpr=(()=>{const cv=document.createElement('canvas');cv.width=cv.height=660;const c=cv.getContext('2d');const g=c.createRadialGradient(330,330,70,330,330,330);g.addColorStop(0,'rgba(10,5,14,0)');g.addColorStop(1,'rgba(10,5,14,.65)');c.fillStyle=g;c.fillRect(0,0,660,660);return cv})();
/* Viñeta 1:1: el sprite de 660x660 se escalaba a ~770x770 en cada cuadro.
   Se pre-renderiza una sola vez al tamaño exacto (vigS) en fitView y se
   dibuja 1:1 centrada en el jugador: mismo aspecto, sin escalado. */
let vigCv=null;
function buildVignette(){const s=Math.ceil(Math.hypot(VW,VH)*2.1);if(vigCv&&vigCv.width===s)return;vigCv=document.createElement('canvas');vigCv.width=vigCv.height=s;const c=vigCv.getContext('2d');const g=c.createRadialGradient(s/2,s/2,s*.053,s/2,s/2,s/4); /* lienzo doble: a supervelocidad la camara va detras, el personaje sale del centro y el borde del cuadrado dejaba una franja sin sombra (2026-12-10); degradado identico, relleno .65 hasta el borde */g.addColorStop(0,'rgba(10,5,14,0)');g.addColorStop(1,'rgba(10,5,14,.65)');c.fillStyle=g;c.fillRect(0,0,s,s)}
/* Sombra de nube: mancha suave e irregular (varios lóbulos con
   degradado), no un círculo duro. Se dibuja en coordenadas del
   mundo y deriva despacio. */
const cloudShadowSpr=(()=>{const cv=document.createElement('canvas');cv.width=512;cv.height=256;const c=cv.getContext('2d');const lobes=[[150,128,105,.13],[235,105,120,.15],[330,130,105,.13],[205,155,90,.11],[300,160,85,.10],[256,128,150,.08]];for(const [x,y,r,a] of lobes){const g=c.createRadialGradient(x,y,4,x,y,r);g.addColorStop(0,'rgba(22,26,20,'+a+')');g.addColorStop(.65,'rgba(22,26,20,'+(a*.45)+')');g.addColorStop(1,'rgba(22,26,20,0)');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)}return cv})();
/* Fase 6: destellos de luz breves (explosiones) y presupuesto de
   partículas según FPS (fxQ: 1 normal, .65 medio, .4 bajo). */
const FxL=[];let fxQ=1;
function flashLight(x,y,r){if(FxL.length<8)FxL.push({x,y,r,l:.14})}
const R2=(c,x,y,w,h,f)=>{c.fillStyle=f;c.fillRect(x,y,w,h)};
function disc(c,x,y,r,f){for(let d=-r;d<=r;d++){const h=Math.sqrt(r*r-d*d)|0;R2(c,x-h,y+d,2*h+1,1,f)}}
function shade(hex,f){const n=parseInt(hex.slice(1),16);let r=(n>>16)&255,g=(n>>8)&255,b=n&255;if(f>0){r+=(255-r)*f;g+=(255-g)*f;b+=(255-b)*f}else{r*=1+f;g*=1+f;b*=1+f}return'rgb('+((r|0))+','+((g|0))+','+((b|0))+')'}
function softSh(c,cx,gy,s){c.fillStyle='rgba(0,0,0,.20)';c.beginPath();c.ellipse(cx,gy-1*s,8.5*s,2.4*s,0,0,6.3);c.fill();c.fillStyle='rgba(0,0,0,.12)';c.beginPath();c.ellipse(cx,gy-1*s,11*s,3.4*s,0,0,6.3);c.fill()}
/* Pinta el mar como UNA sola masa lisa + la isla como forma suave
   (agua poco profunda, anillo de arena y hierba interior). Sin tiles,
   sin rejilla: el agua es una sola superficie azul irregular.
   Se pinta en el `mc` actual (un trozo, con translate, o el mapa entero)
   y solo dentro del rectangulo del mundo (x0,y0,x1,y1): los elementos
   que no lo intersectan se saltan. Los valores vienen de genSeaElems()
   (los mismos que pintaba antes), asi el resultado es identico. */
function paintSeaAndIsland(x0,y0,x1,y1){
 /* Culling por campo: chunk interior no pinta mar ni contornos de
    toda la isla; chunk de mar abierto no pinta bandas de playa. */
 let _interior=false,_seaOnly=false;
 if(MAPN>600&&coastField){
  /* Muestreo DENSO (9x9): con 3x3 una bahía estrecha podía colarse
     entre muestras y el chunk se declaraba interior/mar abierto,
     dejando un corte rectangular en L contra el chunk vecino
. */
  let mn=1e9,mx=-1e9,mxSand=0;
  for(let j=0;j<=8;j++)for(let i=0;i<=8;i++){
   const px=x0+(x1-x0)*i/8,py=y0+(y1-y0)*j/8;
   const f=coastFieldAtPx(px,py);mn=Math.min(mn,f);mx=Math.max(mx,f);
   mxSand=Math.max(mxSand,coastSandAtPx(px,py));
  }
  _interior=mn>mxSand+2.6;_seaOnly=mx<-11.5; /* el degradado de profundidad (mar 1+3, 2026-12-17) llega a ~360 px de la costa: un chunk más cerca no es mar abierto o el degradado se cortaría recto en su borde */
 }
 if(_interior){
  mc.fillStyle='#425c30';mc.fillRect(x0,y0,x1-x0,y1-y0);
  for(let i=0;i<grassBlobs.length;i++){const b=grassBlobs[i];
   if(b.x+b.r<x0||b.x-b.r>x1||b.y+b.r<y0||b.y-b.r>y1)continue;
   const g=mc.createRadialGradient(b.x,b.y,10,b.x,b.y,b.r);
   g.addColorStop(0,b.alt?'rgba(74,90,56,0.25)':'rgba(43,58,32,0.25)');g.addColorStop(1,'rgba(59,74,46,0)');
   mc.fillStyle=g;mc.beginPath();mc.arc(b.x,b.y,b.r,0,6.29);mc.fill()}
  return;
 }
 /* Base SÓLIDA (tiles/líneas cuadradas
    entre azul clarito y oscuro): el degradado lineal se muestreaba por
    trozo y cada chunk salía de un tono; con base sólida y manchas
    tenues el mar es una sola masa continua entre trozos. */
 mc.fillStyle='#0e3866';mc.fillRect(x0,y0,x1-x0,y1-y0)
 /* Sin manchas del mar (2026-12-15): los degradados radiales dejaban
    siluetas oscuras con borde escalonado; el mar queda liso y el
    agua somera de la costa da el único degradado, continuo.
    Mar 1+3: base profunda más
    oscura y degradado de profundidad ancho y vivo por campo
    continuo (abajo), sin bandas duras ni corte de brocha. */
 /* Olas suaves en el mar abierto: arcos claros que se repiten. */
 mc.strokeStyle='rgba(150,200,238,0.15)';mc.lineWidth=2;
 for(let i=0;i<seaWaves.length;i++){const w=seaWaves[i];
  if(w.x+w.r<x0||w.x-w.r>x1||w.y+w.r<y0||w.y-w.r>y1)continue;
  mc.beginPath();mc.arc(w.x,w.y,w.r,3.4,6.0);mc.stroke()}
 if(_seaOnly)return;
 /* Agua poco profunda por CAMPO CONTINUO (rectángulos/líneas cuadradas en el mar). Antes eran 7
    rellenos de contorno paralelo recortados por el chunk y un pincel
    por tile 19 que solo pintaba si el centro del tile estaba cerca:
    en el borde del trozo/tile el tono cortaba recto. Ahora cada
    celdita de 4 px (rejilla del mundo, igual en todos los trozos)
    pregunta su distancia firmada real a la costa, ondulada con ruido,
    y el alfa se apaga suave mar adentro: ni contornos paralelos, ni
    cuadrados, ni corte entre chunks. */
 if(MAPN>600&&coastField){
  /* Profundidad gradual viva (alternativa 1): dos capas por campo
     continuo sobre la base profunda — azul medio que se apaga a
     ~360 px mar adentro y turquesa somero junto a la arena que se
     apaga a ~170 px — onduladas con ruido del mundo para que la
     frontera entre tonos entre y salga, nunca una banda paralela.
     Horneado en chunk: coste cero por frame. La tonalidad saturada
     del juego ya cuenta en estos tonos (sin neón). */
  /* Dientes azules en la playa: el
     contorno suavizado de la arena y el campo de distancia no coinciden
     al píxel en las curvas cóncavas; medido, en 653 de 2.762 puntos de
     costa el campo aún dice «tierra» 8 px mar adentro del contorno.
     El degradado se apagaba al llegar a la orilla (shore), así que en
     esa franja no pintaba nada y quedaba la base profunda oscura
     pegada a la arena: cuñas azules escalonadas. Como el degradado va
     DEBAJO de la arena (la arena se pinta después y lo tapa), no hace
     falta apagarlo en la orilla: pinta somero hasta ~14 px tierra
     adentro del campo cero y se apaga suave hasta 34 px, de modo que
     donde el contorno exponga agua siempre haya tono somero, nunca la
     base oscura. Coeficientes algo menores para que la orilla no se
     queme con la tonalidad saturada. */
  for(let cy=Math.floor(y0/4)*4;cy<y1;cy+=4)for(let cx=Math.floor(x0/4)*4;cx<x1;cx+=4){
   const px=cx+2,py=cy+2;
   const f=coastFieldAtPx(px,py)*T+brushWarp(px,py,6431)*.16; /* + tierra, - mar */
   if(f>34||f<-370)continue;
   const d=Math.max(0,-f),shore=f<=14?1:_brushSmooth((34-f)/20);
   const aMid=.32*_brushSmooth((360-d)/300)*shore;
   if(aMid>=.015){mc.fillStyle='rgba(38,104,168,'+aMid.toFixed(3)+')';mc.fillRect(cx,cy,4,4)}
   const aSh=.44*_brushSmooth((175-d)/175)*shore;
   if(aSh>=.015){mc.fillStyle='rgba(96,186,214,'+aSh.toFixed(3)+')';mc.fillRect(cx,cy,4,4)}
  }
 }else{
  coastPath(mc,64);mc.fillStyle='rgba(38,104,168,0.16)';mc.fill();
  coastPath(mc,38);mc.fillStyle='rgba(52,128,186,0.18)';mc.fill();
  coastPath(mc,16);mc.fillStyle='rgba(72,158,204,0.20)';mc.fill();
  coastPath(mc,5);mc.fillStyle='rgba(96,186,214,0.22)';mc.fill();
 }
 /* Playa de arena ancha en bandas suaves: húmeda oscura junto al
    agua, seca clara en el centro y transición hacia la hierba en el
    borde interior irregular (sandPath con el ancho variable). */
 /* Bandas de playa SIN franjas duras: antes cada banda era un color plano con borde
    continuo paralelo a la costa y se leían franjas claras rectas.
    Ahora son pasos translúcidos que se mezclan entre sí: el tono
    cambia poco a poco de la arena húmeda junto al agua a la arena
    más oscura pegada a la hierba, sin ningún borde marcado. */
 coastPath(mc,0);mc.fillStyle='#a8875a';mc.fill();
 coastPath(mc,-5);mc.fillStyle='rgba(185,154,98,.40)';mc.fill();
 coastPath(mc,-11);mc.fillStyle='rgba(205,176,122,.40)';mc.fill();
 coastPath(mc,-18);mc.fillStyle='rgba(216,192,138,.38)';mc.fill();
 sandPath(mc,0.30);mc.fillStyle='rgba(220,192,136,.18)';mc.fill();
 sandPath(mc,0.45);mc.fillStyle='rgba(216,184,120,.17)';mc.fill();
 sandPath(mc,0.60);mc.fillStyle='rgba(210,178,116,.17)';mc.fill();
 sandPath(mc,0.74);mc.fillStyle='rgba(200,168,108,.17)';mc.fill();
 sandPath(mc,0.86);mc.fillStyle='rgba(188,156,100,.17)';mc.fill();
 sandPath(mc,0.94);mc.fillStyle='rgba(172,140,92,.16)';mc.fill();
 /* Motas de arena dentro de la banda de playa (puntos suaves, no tiles).
    El control usa la caja del rectángulo (2x2), no solo el centro: una
    mota a caballo del borde del trozo debe pintarse en los dos. */
 for(let i=0;i<sandSpecks.length;i++){const s=sandSpecks[i];
  if(s.x+2<=x0||s.x>=x1||s.y+2<=y0||s.y>=y1)continue;
  R2(mc,s.x,s.y,s.s||2,s.s||2,s.c)}
 /* Conchas y piedritas en la playa. */
 for(let i=0;i<seaShells.length;i++){const s=seaShells[i];
  if(s.x+2<=x0||s.x>=x1||s.y+2<=y0||s.y>=y1)continue;
  R2(mc,s.x,s.y,2,2,s.c)}
 /* Estrellas de mar en la playa (naranja, 5 puntas). Caja 7x7 alrededor
    del centro (de s.x-3 a s.x+4, de s.y-3 a s.y+4). */
 for(let i=0;i<seaStars.length;i++){const s=seaStars[i];
  if(s.x+4<=x0||s.x-3>=x1||s.y+4<=y0||s.y-3>=y1)continue;
  R2(mc,s.x-3,s.y-1,7,2,'#d86a2a');R2(mc,s.x-1,s.y-3,2,7,'#d86a2a');R2(mc,s.x-2,s.y-2,4,4,'#e88a4a');R2(mc,s.x-1,s.y-1,2,2,'#f0a05a')}
 /* Huellas en la arena: pares de pisadas que recorren la playa. Caja
    (de fx-3 a fx+3, de fy-2 a fy+3). */
 for(let i=0;i<seaPrints.length;i++){const tr=seaPrints[i];
  for(let k=0;k<tr.length;k++){const fx=tr[k][0],fy=tr[k][1];
   if(fx+3<=x0||fx-3>=x1||fy+3<=y0||fy-2>=y1)continue;
   R2(mc,fx-3,fy-2,2,2,'rgba(90,70,50,0.5)');R2(mc,fx+1,fy+1,2,2,'rgba(90,70,50,0.5)')}}
 /* Hierba interior: forma suave con manchas de tono. */
 sandPath(mc,1);mc.fillStyle='#425c30';mc.fill();
 mc.save();sandPath(mc,1);mc.clip();
 for(let i=0;i<grassBlobs.length;i++){const b=grassBlobs[i];
  if(b.x+b.r<x0||b.x-b.r>x1||b.y+b.r<y0||b.y-b.r>y1)continue;
  const g=mc.createRadialGradient(b.x,b.y,10,b.x,b.y,b.r);
  g.addColorStop(0,b.alt?'rgba(74,90,56,0.25)':'rgba(43,58,32,0.25)');g.addColorStop(1,'rgba(59,74,46,0)');
  mc.fillStyle=g;mc.beginPath();mc.arc(b.x,b.y,b.r,0,6.29);mc.fill()}
 mc.restore();
 /* Sin espuma punteada estática (2026-12-15): las líneas paralelas
    a la costa se leían como rayas en el mar; queda solo la espuma
    animada del renderer. */
}
/* Transición playa<->césped. Método: ECOTONO sobre la curva real
   del borde (sandPath frac=1), no sobre filas de tiles ni bandas
   paralelas. A lo largo de la costa, un ruido del mundo decide dónde
   la arena invade la hierba en lenguas irregulares (manchas alargadas
   en el sentido de la costa, alfa que se apaga con la profundidad) y
   dónde la hierba/duna invade la arena, con motas sueltas y briznas
   secas en el lado de la arena. Sin franja recta, sin degradado de
   marco y sin dientes: el borde se rompe en lóbulos orgánicos de
   distinto alcance, como una playa de verdad. Determinista (vnoise/
   hsU, sin rnd: no desplaza la generación) y horneado en el chunk:
   coste cero por frame. Solo se calculan los ángulos cuyo borde cae
   cerca del rectángulo del chunk. */
function paintCoastEcotone(x0,y0,x1,y1){
 /* En 850 manda el campo firmado real; en 600, la elipse de siempre. */
 /* Método 2 (tras ver el 1 jugando: las elipses translúcidas se leían
    como burbujas): CAMPO CONTINUO por distancia firmada a la curva
    real del borde, muestreado en celdas de 4 px y ondulado con ruido
    del mundo en dos escalas. El color pasa hierba -> oliva seca ->
    arena con smoothstep sobre la distancia ondulada, el alfa se apaga
    lejos del borde (lejos manda el suelo original) y un dither de
    motas rompe el degradado en textura pixel-art. La frontera aparente
    entra y sale en lóbulos de ~40-90 px: ni recta, ni banda paralela,
    ni dientes de tile. */
 const _edgeD=(px,py)=>{
  if(MAPN>600&&coastField)return (coastSandAtPx(px,py)-coastFieldAtPx(px,py))*T;
  const dx=px-islandCX,dy=py-islandCY,a=Math.atan2(dy,dx);
  return Math.hypot(dx,dy)-(islandR(a)-sandW(a))};
 /* Muestreo denso para decidir si el chunk toca la transición:
    con 5x5 el borde podía pasar por una esquina sin ser visto y
    quedaba el corte recto del chunk (2026-12-15). */
 let dMin=1e9,dMax=-1e9;
 for(let j=0;j<=8;j++)for(let i=0;i<=8;i++){
  const px=x0+(x1-x0)*i/8,py=y0+(y1-y0)*j/8;
  const d=_edgeD(px,py);
  if(d<dMin)dMin=d;if(d>dMax)dMax=d;
 }
 if(dMin>175||dMax<-175)return; /* chunk lejos de la costa: nada que hacer */
 /* Recorte a FUERA de las formas de agua (2026-12-16): saltar celdas
    por test dejaba escalones de tile junto al arroyo; recortando por
    la forma exacta el ecotono funde hasta el borde del agua sin
    taparla nunca. */
 mc.save();
 const _cut=(fn)=>{mc.beginPath();mc.rect(x0,y0,x1-x0,y1-y0);fn();mc.clip('evenodd')};
 _cut(()=>lakePath(mc,0));
 _cut(()=>streamPoly(mc,0));
 _cut(()=>riverPoly(mc,0));
 for(const p of swampPools)if(p.cx*T>x0-220&&p.cx*T<x1+220&&p.cy*T>y0-220&&p.cy*T<y1+220)_cut(()=>poolPath(mc,p,0));
 const O=[128,128,72];
 for(let cy=Math.floor(y0/4)*4;cy<y1;cy+=4)for(let cx=Math.floor(x0/4)*4;cx<x1;cx+=4){
  const px=cx+2,py=cy+2;
  const d=_edgeD(px,py); /* + arena, - hierba */
  if(d<-175||d>175)continue;
  /* Pincel: la distancia real al borde se ondula en tres escalas;
     el borde aparente entra y sale en lóbulos de ~50-140 px. */
  const dw=d+coastBrushWarp(px,py);
  if(dw<-112||dw>128)continue;
  /* Colores REALES del punto: el suelo interior de SU bioma (si la
     costa da a desierto/pantano/radiactiva/ruinas, el interior no es
     hierba: pintar hierba ahí dejaba un rectángulo verde plano sobre
     la arena del desierto, captura 2026-12-15) y arena seca del
     campo continuo, con oliva seca en el medio. */
  /* Interior continuo (2026-12-16): mezcla por pesos, sin elegir por
     tile ni umbral; si manda pantano/radiactiva/desierto el interior
     es ese suelo seco fundido, nunca hierba verde intermedia ni
     salto recto en la fila de tiles. */
  const G=interiorSoilRGBAt(px,py);
  const S=drySoilRGBAt(px,py,'sand');
  let t=_brushSmooth((dw+42)/84);
  const c1=t<.5?G:O,c2=t<.5?O:S,f=t<.5?t*2:(t-.5)*2;
  const r=Math.round(c1[0]+(c2[0]-c1[0])*f),g=Math.round(c1[1]+(c2[1]-c1[1])*f),b=Math.round(c1[2]+(c2[2]-c1[2])*f);
  /* Alfa casi pleno en el centro (borra el cuadrado del tile que
     quede debajo) y apagado suave lejos del borde. */
  /* Alfa con meseta plena junto al borde (2026-12-16): cubre siempre
     el borde real de tiles (la ondulación acotada a ±35 px nunca lo
     deja al desnudo) y se apaga suave entre 40 y 112 px, donde el
     color ya coincide con el suelo de debajo y no se lee línea. */
  const alpha=0.98*(1-_brushSmooth((Math.abs(dw)-40)/72));
  mc.fillStyle='rgba('+r+','+g+','+b+','+alpha.toFixed(3)+')';
  mc.fillRect(cx,cy,4,4);
  /* dither: motas del lado contrario, más densas cerca del borde */
  const h=hsU(cx/4,cy/4,6230);
  if(h<0.26*(1-Math.abs(dw)/70)){
   mc.fillStyle=dw<0?'rgba(224,200,148,0.55)':'rgba('+G[0]+','+G[1]+','+G[2]+',0.55)'; /* mota del bioma real, no verde fijo */
   mc.fillRect(cx+(h*13|0)%3,cy+(h*29|0)%3,2,2);
  }
  /* briznas secas sueltas en el lado de la arena */
  if(dw>2&&dw<58&&hsU(cx/4,cy/4,6240)>.93){
   mc.strokeStyle='rgba(180,172,114,0.85)';mc.lineWidth=1.3;mc.beginPath();
   mc.moveTo(px-2,py+2);mc.quadraticCurveTo(px-3,py-3,px-4,py-6);
   mc.moveTo(px,py+2);mc.quadraticCurveTo(px,py-4,px+1,py-8);
   mc.moveTo(px+2,py+2);mc.quadraticCurveTo(px+3,py-3,px+4,py-6);
   mc.stroke();
  }
 }
 mc.restore();
}
/* Bordes del lago, el arroyo y las pozas (v2026-11-24b): como el mar, el
   agua se pinta como FORMA SUAVE, no por baldosas: primero el anillo
   del borde (arena en el lago y el arroyo, barro oscuro en las pozas),
   luego el agua lisa dentro del contorno, con un filete en el borde.
   Las baldosas solo añaden destellos/burbujas encima (recortadas a la
   forma en paintTileDraw). Solo se pintan los cuerpos que intersectan
   el rectángulo del trozo. */
const LAKE_SAND_W=12,STREAM_SAND_W=12,POOL_MUD_W=10;
/* Puntos del contorno con normal hacia fuera [x,y,nx,ny], para el
   borde 3 que elegí (2026-12-15): hierba, juncos, raíces y
   mini plantas invadiendo el borde, con tierra oscura discontinua.
   Sin banda cremita gruesa ni redondeada. Deterministas (hsU/vnoise,
   sin rnd) y horneados en el chunk: coste cero por frame. */
function lakeShorePts(){const pts=[],N=110;
 for(let i=0;i<N;i++){const a=i/N*6.283185307,r=lakeR(a);
  pts.push([LAKE.cx*T+Math.cos(a)*r,LAKE.cy*T+Math.sin(a)*r,Math.cos(a),Math.sin(a)])}
 return pts}
function poolShorePts(p){const pts=[],N=72;
 for(let i=0;i<N;i++){const a=i/N*6.283185307,r=poolR(p,a);
  pts.push([p.cx*T+Math.cos(a)*r,p.cy*T+Math.sin(a)*r,Math.cos(a),Math.sin(a)])}
 return pts}
function streamShorePts(){const pts=[],n=streamRows.length;if(!n)return pts;
 const[lx,rx]=streamEdges(0);
 for(let i=0;i<n;i+=1)pts.push([lx[i],(streamRows[i][0]+.5)*T,-1,0]);
 for(let i=n-1;i>=0;i-=1)pts.push([rx[i],(streamRows[i][0]+.5)*T,1,0]);
 return pts}
function riverShorePts(){const pts=[],x0=22*MAPK*T,x1=234*MAPK*T,step=16;
 for(let px=x0;px<=x1;px+=step)pts.push([px,riverTop(px),0,-1]);
 const cy1=riverCenterY(x1),r1=riverHalfW(x1);
 for(let a=-Math.PI/2;a<=Math.PI/2;a+=Math.PI/10)
  pts.push([x1+Math.cos(a)*r1*.7,cy1+Math.sin(a)*r1,Math.cos(a),Math.sin(a)]);
 for(let px=x1;px>=x0;px-=step)pts.push([px,riverBot(px),0,1]);
 return pts}
/* Suavizado de orilla: fuera el borde
   verde oscuro/grueso. Solo una pluma MUY semitransparente degradada
   con el color del suelo/bioma vecino, apenas notoria, que funde el
   agua con la tierra sin anillo ni línea. Se pinta tras los tiles. */
function shoreSoilRGB(px,py){
 /* Continuo (2026-12-16): el umbral por tile cortaba la pluma de
    orilla en segmentos rectos al cambiar de fila/columna. */
 return interiorSoilRGBAt(px,py);
}
function shoreGradientAt(pts,bbox){
 mc.save();mc.lineCap='round';mc.lineJoin='round';
 const passes=[[16,.035,8],[11,.05,5],[7,.07,2.5],[3.5,.09,.5]];
 for(const [wid,alpha,off] of passes){
  mc.lineWidth=wid;
  for(let i=0;i<pts.length;i++){
   const a=pts[i],b=pts[(i+1)%pts.length];
   const seg=Math.hypot(b[0]-a[0],b[1]-a[1]);
   if(seg>90)continue; /* salto entre lados del contorno abierto */
   const steps=Math.max(1,Math.ceil(seg/22));
   for(let k=0;k<steps;k++){
    const f0=k/steps,f1=(k+1)/steps,fm=(f0+f1)/2;
    const mx=a[0]+(b[0]-a[0])*fm,my=a[1]+(b[1]-a[1])*fm;
    const nx=a[2]+(b[2]-a[2])*fm,ny=a[3]+(b[3]-a[3])*fm;
    if(mx<bbox[0]-24||mx>bbox[2]+24||my<bbox[1]-24||my>bbox[3]+24)continue;
    const c=shoreSoilRGB(mx+nx*10,my+ny*10);
    mc.strokeStyle='rgba('+c[0]+','+c[1]+','+c[2]+','+alpha+')';
    mc.beginPath();
    mc.moveTo(a[0]+(b[0]-a[0])*f0+(a[2]+(b[2]-a[2])*f0)*off,
              a[1]+(b[1]-a[1])*f0+(a[3]+(b[3]-a[3])*f0)*off);
    mc.lineTo(a[0]+(b[0]-a[0])*f1+(a[2]+(b[2]-a[2])*f1)*off,
              a[1]+(b[1]-a[1])*f1+(a[3]+(b[3]-a[3])*f1)*off);
    mc.stroke();
   }
  }
 }
 mc.restore();
}
/* Mini plantas del borde 3: briznas, juncos con espiga, raíces que
   entran al agua y hojitas. Se pintan DESPUÉS de los tiles (ver
   paintChunk) para que invadan el borde sin que el suelo las tape.
   En tramo radiactivo salen amarillo-oliva secas, no verdes sanas. */
function shorePlantsAt(pts,bbox,seed){
 mc.save();mc.lineCap='round';
 let acc=0;
 for(let i=0;i<pts.length;i++){
  const a=pts[i],b=pts[(i+1)%pts.length];
  acc+=Math.hypot(b[0]-a[0],b[1]-a[1]);
  if(acc<23)continue;acc=0;
  const px=a[0],py=a[1];
  if(px<bbox[0]-22||px>bbox[2]+22||py<bbox[1]-26||py>bbox[3]+22)continue;
  const h=hsU(Math.round(px/7),Math.round(py/7),seed+710);
  if(h<.54)continue; /* claros amplios: plantas sueltas, nunca un borde/seto */
  const h2=hsU(Math.round(px/7),Math.round(py/7),seed+711);
  const h3=hsU(Math.round(px/7),Math.round(py/7),seed+712);
  const acid=radInfAt(px/T,py/T)>.08;
  const bx=px+a[2]*(h2*5-1),by=py+a[3]*(h2*5-1);
  const greens=acid?['rgba(138,138,58,.62)','rgba(168,160,74,.58)','rgba(111,122,52,.55)','rgba(192,180,94,.55)']
                   :['rgba(63,122,52,.68)','rgba(84,146,68,.64)','rgba(47,100,40,.60)','rgba(111,174,82,.60)'];
  /* raíces: 2-3 hilos café que entran al agua */
  mc.strokeStyle=acid?'rgba(96,72,34,.42)':'rgba(84,58,32,.42)';mc.lineWidth=1.1;
  for(let k=0;k<2;k++){
   const sp=(k-1)*.55+(h3-.5)*.4;
   const tx2=-a[3]*sp,ty2=a[2]*sp;
   mc.beginPath();mc.moveTo(bx,by);
   mc.quadraticCurveTo(bx-a[2]*4+tx2*3,by-a[3]*4+ty2*3+1,
                      bx-a[2]*(7+h*5)+tx2*6,by-a[3]*(7+h*5)+ty2*6+2);
   mc.stroke();
  }
  /* briznas / juncos */
  const blades=2+((h2*3)|0);
  for(let k=0;k<blades;k++){
   const bh=hsU(Math.round(px/7)+k*13,Math.round(py/7),seed+713);
   const lean=(bh-.5)*7+a[2]*2;
   const hh=5+bh*7+(h>.9?3:0); /* junco bajo y discreto */
   const sx2=bx+(k-(blades-1)/2)*2.2,sy2=by+((k%2)*1.5);
   mc.strokeStyle=greens[(k+((h3*4)|0))%4];mc.lineWidth=bh>.7?1.8:1.4;
   mc.beginPath();mc.moveTo(sx2,sy2);
   mc.quadraticCurveTo(sx2+lean*.4,sy2-hh*.6,sx2+lean,sy2-hh);
   mc.stroke();
   if(h>.82&&k===1){ /* espiga de junco */
    mc.fillStyle=acid?'#7a5a2a':'#6b4a26';
    mc.beginPath();mc.ellipse(sx2+lean,sy2-hh-2,1.6,3.4,lean*.06,0,6.283);mc.fill();
   }
  }
  /* hojitas bajas pegadas al agua */
  if(h3>.74){
   mc.fillStyle=acid?'rgba(150,150,70,.5)':'rgba(84,150,66,.5)';
   for(let k=0;k<3;k++){
    mc.beginPath();
    mc.ellipse(bx+(k-1)*3.4-a[2]*2,by+1.5-a[3]*2,2.6,1.5,(k-1)*.7,0,6.283);
    mc.fill();
   }
  }
 }
 mc.restore();
}
function paintShorePlants(x0,y0,x1,y1){
 const bbox=[x0,y0,x1,y1];
 const both=(pts,seed)=>{shoreGradientAt(pts,bbox);shorePlantsAt(pts,bbox,seed)};
 const lx0=LAKE.cx*T-LAKE.rx*T*lakeWobMax-24,lx1=LAKE.cx*T+LAKE.rx*T*lakeWobMax+24;
 const ly0=LAKE.cy*T-LAKE.ry*T*lakeWobMax-24,ly1=LAKE.cy*T+LAKE.ry*T*lakeWobMax+24;
 if(lx0<x1&&lx1>x0&&ly0<y1&&ly1>y0)both(lakeShorePts(),3100);
 if(x0<242*MAPK*T&&x1>18*MAPK*T&&y0<345*MAPK*T&&y1>255*MAPK*T)
  both(riverShorePts(),3200);
 if(streamRows.length){
  const r0=streamRows[0],r1=streamRows[streamRows.length-1];
  let sxA=1e9,sxB=-1e9;for(const r of streamRows){sxA=Math.min(sxA,r[1]);sxB=Math.max(sxB,r[2])}
  if((sxA-2)*T<x1&&(sxB+3)*T>x0&&r0[0]*T-40<y1&&(r1[0]+1)*T+40>y0)
   both(streamShorePts(),3300);
 }
 for(const p of swampPools){
  const pw=1+p.w[0][1]+p.w[1][1];
  if((p.cx-p.r*pw)*T-24>=x1||(p.cx+p.r*pw)*T+24<=x0||
     (p.cy-p.r*pw)*T-24>=y1||(p.cy+p.r*pw)*T+24<=y0)continue;
  both(poolShorePts(p),3400+((p.cx*7+p.cy)|0));
 }
}
function shoreBands(pathFn,bands,waterCol,foamCol,bbox,seed,pts){
 /* Borde 3 (2026-12-15): sin bandas de arena/barro ni espuma en
    contorno. Solo tierra húmeda oscura discontinua, el agua con su
    profundidad y motitas claras sueltas dentro; las mini plantas van
    después de los tiles en paintShorePlants. */
 mc.beginPath();pathFn(0);mc.fillStyle=waterCol;mc.fill();
 /* Profundidad del agua: manchas suaves oscuras y claras recortadas
    a la forma, horneadas en el chunk. */
 mc.save();mc.beginPath();pathFn(0);mc.clip();
 {const bx0=bbox[0],by0=bbox[1],bx1=bbox[2],by1=bbox[3];
  for(let gy=Math.floor((by0-90)/46);gy<=Math.floor((by1+90)/46);gy++)for(let gx=Math.floor((bx0-90)/46);gx<=Math.floor((bx1+90)/46);gx++){
   const h=hs(gx,gy,seed+900);if(h<.18)continue;
   const px=gx*46+hs(gx,gy,seed+901)*40,py=gy*46+hs(gx,gy,seed+902)*40;
   const rad=26+hs(gx,gy,seed+903)*44;
   const g=mc.createRadialGradient(px,py,4,px,py,rad);
   if(h>.62){g.addColorStop(0,'rgba(16,52,96,0.34)');g.addColorStop(1,'rgba(16,52,96,0)')}
   else{g.addColorStop(0,'rgba(150,205,240,0.20)');g.addColorStop(1,'rgba(150,205,240,0)')}
   mc.fillStyle=g;mc.beginPath();mc.ellipse(px,py,rad,rad*.55,hs(gx,gy,seed+904)*.8-.4,0,6.283);mc.fill();
  }
  for(let gy=Math.floor((by0-34)/26);gy<=Math.floor((by1+34)/26);gy++)for(let gx=Math.floor((bx0-34)/26);gx<=Math.floor((bx1+34)/26);gx++){
   const h=hs(gx,gy,seed+910);if(h<.5)continue;
   const px=gx*26+hs(gx,gy,seed+911)*18,py=gy*26+hs(gx,gy,seed+912)*20;
   mc.fillStyle='rgba(190,228,250,'+(0.10+h*.12).toFixed(3)+')';
   mc.fillRect(px,py,8+h*14,2);
  }}
 mc.restore();
 /* motitas claras sueltas junto al borde, sin línea de espuma */
 if(pts&&pts.length){
  mc.save();
  for(let i=0;i<pts.length;i+=2){
   const a=pts[i];
   if(a[0]<bbox[0]-16||a[0]>bbox[2]+16||a[1]<bbox[1]-16||a[1]>bbox[3]+16)continue;
   const h=hsU(Math.round(a[0]/8),Math.round(a[1]/8),seed+720);
   if(h<.62)continue;
   mc.fillStyle=foamCol;
   mc.beginPath();
   mc.ellipse(a[0]-a[2]*(3+h*5),a[1]-a[3]*(3+h*5),2.5+h*3.5,1.2+h*1.4,h*2,0,6.283);
   mc.fill();
  }
  mc.restore();
 }
}

/* Agua ácida de la Zona radiactiva: el tramo de arroyo/lago/pozas
   dentro del bioma 7 se tiñe verde claro con degradado radial, sin
   borde dentado (recortado a las mismas formas suaves del agua).
   Sigue siendo agua profunda no pisables como río; los charcos 129
   sí se pisan. Motitas/burbujas animadas van en drawWaterShimmer. */
function paintAcidWater(x0,y0,x1,y1){
 if(MAPN<=600||!radCenter)return;
 const b=BIOMES.find(q=>q.id===7);if(!b)return;
 const cxp=b.cx*T,cyp=b.cy*T,Rp=b.r*T;
 if(cxp+Rp<x0||cxp-Rp>x1||cyp+Rp<y0||cyp-Rp>y1)return;
 /* Mismo campo continuo que _acidCells (2026-12-15): antes un velo
    radial casi opaco tapaba los huecos de la forma del agua con un
    verde distinto al de los tiles vecinos y el corte salía
    rectangular por columnas de tile. Ahora el ácido de los huecos
    sale de radInfAt en celdas de 4 px, igual que en los tiles, y
    Se pinta sobre TODA la forma recortada, también sobre tiles de
    agua (triángulos azules de agua
    normal dentro del río radiactivo). Antes se saltaban los tiles
    37/39/40/43 y la porción de forma sobre esos tiles quedaba azul
    con corte recto de tile/chunk; ahora el mismo campo continuo
    manda en toda la masa y ningún triángulo azul sobrevive. */
 /* Cada forma se recorta y se tiñe POR SEPARADO (2026-12-15): con
    un solo clip de lago+arroyo+pozas+río, el solape lago/arroyo en
    la desembocadura cancelaba el relleno (winding contrario) y
    quedaba un rectángulo azul de agua normal en pleno ácido. */
 const _shapes=[c=>lakePath(c,0),c=>riverPoly(c,0)];
 if(streamRows.length)_shapes.push(c=>streamPoly(c,0));
 for(const p of swampPools)_shapes.push(c=>poolPath(c,p,0));
 for(const _shape of _shapes){
  mc.save();mc.beginPath();_shape(mc);mc.clip();
  for(let cy=Math.floor(y0/4)*4;cy<y1;cy+=4)for(let cx=Math.floor(x0/4)*4;cx<x1;cx+=4){
   const px=cx+2,py=cy+2;
   const inf=radInfAt(px/T,py/T);
   const f=_brushSmooth((inf-.015)/.22);
   if(f<.02)continue;
   mc.fillStyle='rgba(112,192,70,'+(0.96*f).toFixed(3)+')';
   mc.fillRect(cx,cy,4,4);
  }
  mc.restore();
 }
 for(const _shape of _shapes){
 mc.save();mc.beginPath();_shape(mc);mc.clip();
 for(let gy=Math.floor(y0/54);gy<=Math.floor(y1/54);gy++)
  for(let gx=Math.floor(x0/54);gx<=Math.floor(x1/54);gx++){
   const h=hs(gx,gy,6500);if(h<.35)continue;
   const px=gx*54+hs(gx,gy,6501)*44,py=gy*54+hs(gx,gy,6502)*44;
   if(Math.hypot(px-cxp,py-cyp)>Rp*.92)continue;
   mc.fillStyle='rgba(214,244,130,0.16)';
   mc.beginPath();mc.ellipse(px,py,18+h*22,8+h*10,h*2,0,6.283);mc.fill();
  }
 mc.restore();
 }
}

function paintWaterBodies(x0,y0,x1,y1){
 /* Lago azul: anillo de arena (la misma arena de la playa) + agua lisa. */
 const lx0=LAKE.cx*T-LAKE.rx*T*lakeWobMax-LAKE_SAND_W-4,lx1=LAKE.cx*T+LAKE.rx*T*lakeWobMax+LAKE_SAND_W+4;
 const ly0=LAKE.cy*T-LAKE.ry*T*lakeWobMax-LAKE_SAND_W-4,ly1=LAKE.cy*T+LAKE.ry*T*lakeWobMax+LAKE_SAND_W+4;
 if(lx0<x1&&lx1>x0&&ly0<y1&&ly1>y0){
  shoreBands(off=>lakePath(mc,off),[[LAKE_SAND_W,'#dcc088'],[8,'#c8b078'],[4.5,'#a8895a'],[2,'#7d6242']],'#2a6fb4','rgba(220,240,250,0.55)',[Math.max(lx0,x0),Math.max(ly0,y0),Math.min(lx1,x1),Math.min(ly1,y1)],3100);
 }
 /* Río (2026-11-30): orilla de barro arenoso + agua lisa en una sola
    masa curva, como el mar. Las baldosas 37 solo añaden ondas encima. */
 if(x0<242*MAPK*T&&x1>18*MAPK*T&&y0<345*MAPK*T&&y1>255*MAPK*T){
  shoreBands(off=>riverPoly(mc,off),[[RIVER_BANK_W,'#bfa06a'],[6.5,'#a68d5a'],[3.5,'#86683f'],[1.5,'#63482a']],'#2f7fc4','rgba(220,240,250,0.5)',[x0,y0,x1,y1],3200);
 }
 /* Arroyo: banda de arena + agua lisa. Se pinta DESPUÉS del lago para
    que sus orillas corten el anillo en la desembocadura, como una
    boca natural (el arroyo desemboca en el lago por el norte). */
 if(streamRows.length){
  const _r0=streamRows[0],_r1=streamRows[streamRows.length-1];
  let _sxA=1e9,_sxB=-1e9;for(const r of streamRows){_sxA=Math.min(_sxA,r[1]);_sxB=Math.max(_sxB,r[2])}
  const sx0=(_sxA-2)*T,sx1=(_sxB+3)*T,sy0=_r0[0]*T-40,sy1=(_r1[0]+1)*T+40;
  if(sx0<x1&&sx1>x0&&sy0<y1&&sy1>y0){
   shoreBands(off=>streamPoly(mc,off),[[STREAM_SAND_W,'#dcc088'],[8,'#c8b078'],[4.5,'#a8895a'],[2,'#7d6242']],'#2a6fb4','rgba(220,240,250,0.55)',[Math.max(sx0,x0),Math.max(sy0,y0),Math.min(sx1,x1),Math.min(sy1,y1)],3300);
  }
 }
 /* Pozas moradas: anillo de barro oscuro + agua lisa + filete oscuro. */
 for(const p of swampPools){
  const pw=1+p.w[0][1]+p.w[1][1];
  const px0=(p.cx-p.r*pw)*T-POOL_MUD_W-4,px1=(p.cx+p.r*pw)*T+POOL_MUD_W+4;
  const py0=(p.cy-p.r*pw)*T-POOL_MUD_W-4,py1=(p.cy+p.r*pw)*T+POOL_MUD_W+4;
  if(px0>=x1||px1<=x0||py0>=y1||py1<=y0)continue;
  shoreBands(off=>poolPath(mc,p,off),[[POOL_MUD_W,'#7d5a34'],[6.5,'#6a4a2a'],[3.5,'#4e351d'],[1.5,'#38250f']],'#6a4a8a','rgba(200,170,230,0.45)',[Math.max(px0,x0),Math.max(py0,y0),Math.min(px1,x1),Math.min(py1,y1)],3400+((p.cx*7+p.cy)|0));
 }
 paintAcidWater(x0,y0,x1,y1);
}
/* Pinta el fondo de un tile de tierra (hierba, sendero, asfalto...).
   En la banda de playa no se pinta fondo cuadrado: la arena suave
   ya está debajo. */
/* ---------- PINTAR BALDOSAS (2026-12-09) ----------
   10 diseños pixel art por tipo, global por material como la pintura
   de muros: floorPaint[tile]=índice (0 = diseño original). La cerámica
   por defecto (0) es la opción 2 terracota que elegí. */
const FLOOR_PAINTS={
94:[ /* MADERA: tablones */
 {n:'ROBLE',base:'#8a5f30',dark:'#6b4423',lite:'#a8763a',acc:'#7a5228',mm:'#a8763a'},
 {n:'NOGAL',base:'#5f4028',dark:'#402a16',lite:'#7a5636',acc:'#4e341e',mm:'#6b4a2e'},
 {n:'PINO CLARO',base:'#c9a05e',dark:'#a07c3e',lite:'#e0bc7e',acc:'#b08a48',mm:'#c9a05e'},
 {n:'CAOBA',base:'#8a4632',dark:'#5f2c1e',lite:'#a85c42',acc:'#743824',mm:'#96503a'},
 {n:'MADERA VIEJA',base:'#8a6a4a',dark:'#63482e',lite:'#a88762',acc:'#755737',mm:'#8a6a4a'},
 {n:'MADERA CLARA',base:'#b58a56',dark:'#86643c',lite:'#cfa76e',acc:'#9c7444',mm:'#b58a56'},
 {n:'MADERA OSCURA',base:'#6e4a2e',dark:'#4c301c',lite:'#8c623e',acc:'#5d3d24',mm:'#6e4a2e'},
 {n:'MADERA BLANQUEADA',base:'#c8a878',dark:'#9c7e56',lite:'#e0c496',acc:'#b08e62',mm:'#c8a878'},
 {n:'ÉBANO',base:'#3d2f26',dark:'#241a12',lite:'#57453a',acc:'#2e2118',mm:'#4a3a2e'},
 {n:'MIEL',base:'#b07c34',dark:'#855a20',lite:'#cca050',acc:'#996a2a',mm:'#b07c34'}],
95:[ /* CEMENTO (la «de piedra») */
 {n:'GRIS',base:'#8a8a82',dark:'#6a6a62',lite:'#a8a89e',acc:'#7a7a72',mm:'#9a938a'},
 {n:'GRAFITO',base:'#4c4c52',dark:'#323238',lite:'#686870',acc:'#3e3e44',mm:'#55555e'},
 {n:'ARENA',base:'#c2b096',dark:'#9c8a6e',lite:'#d8c8ae',acc:'#ae9c7e',mm:'#c2b096'},
 {n:'TERRACOTA',base:'#b07a5e',dark:'#8a5a42',lite:'#c6967c',acc:'#9c6a4e',mm:'#b07a5e'},
 {n:'VERDE',base:'#7c8c74',dark:'#5c6c54',lite:'#9cae94',acc:'#6c7c64',mm:'#7c8c74'},
 {n:'AZUL GRIS',base:'#7c8c9c',dark:'#5c6c7c',lite:'#9caebc',acc:'#6c7c8c',mm:'#7c8c9c'},
 {n:'ROSA',base:'#c4a49c',dark:'#9c7c74',lite:'#dcbeb6',acc:'#ae8e86',mm:'#c4a49c'},
 {n:'HUESO',base:'#e0dac8',dark:'#b8b09a',lite:'#f4efdf',acc:'#ccc4ae',mm:'#e0dac8'},
 {n:'DAMERO',base:'#9a9a92',dark:'#4c4c48',lite:'#c8c8c0',acc:'#6a6a64',mm:'#8a8a82',pat:'checker'},
 {n:'LADRILLO',base:'#a86a52',dark:'#7c4a36',lite:'#c0886e',acc:'#8f5840',mm:'#a86a52',pat:'brick'}],
96:[ /* MÁRMOL: vetas */
 {n:'BLANCO',base:'#e8e4da',dark:'#c8c4ba',lite:'#f8f4ec',acc:'#b0aa9c',mm:'#e8e4da'},
 {n:'NEGRO ORO',base:'#2e2e34',dark:'#1a1a1e',lite:'#4a4a52',acc:'#c9a441',mm:'#3a3a42'},
 {n:'VERDE',base:'#3f6b52',dark:'#2a4a38',lite:'#5c8a6e',acc:'#cfe3d4',mm:'#4a7a5e'},
 {n:'ROSA',base:'#e3c2bc',dark:'#c09c94',lite:'#f4ded8',acc:'#b07a72',mm:'#e3c2bc'},
 {n:'AZUL',base:'#5c7a9c',dark:'#3e5a7c',lite:'#82a2c2',acc:'#d8e6f2',mm:'#6a8aae'},
 {n:'BEIGE',base:'#d8c4a2',dark:'#b09c78',lite:'#ecdcc0',acc:'#9c8460',mm:'#d8c4a2'},
 {n:'GRIS OSCURO',base:'#5c5c62',dark:'#3e3e44',lite:'#7c7c84',acc:'#d8d8de',mm:'#6a6a72'},
 {n:'CREMA ORO',base:'#efe0bd',dark:'#cbb582',lite:'#faf0d4',acc:'#c9a441',mm:'#efe0bd'},
 {n:'BURDEOS',base:'#6e3444',dark:'#4a222e',lite:'#8f4e60',acc:'#e8c8ce',mm:'#7c4050'},
 {n:'TURQUESA',base:'#3f8a8a',dark:'#2a6262',lite:'#62aeac',acc:'#d4f0ec',mm:'#4a9a9a'}],
97:[ /* CERÁMICA: pétalos; 0 = opción 2 terracota que elegí */
 {n:'TERRACOTA',base:'#b85a38',dark:'#5a2e1a',lite:'#d47a4a',acc:'#f2e3c2',cen:'#e8a91c',mm:'#b85a38'},
 {n:'BLANCA AZUL',base:'#eef2f5',dark:'#3456b8',lite:'#ffffff',acc:'#3456b8',cen:'#e8a91c',mm:'#dfe8f2'},
 {n:'VERDE',base:'#2e7a52',dark:'#1c4a32',lite:'#42a06e',acc:'#cfe8d4',cen:'#e8f2d8',mm:'#2e7a52'},
 {n:'CREMA',base:'#f0dfbc',dark:'#8a5a30',lite:'#faf0d4',acc:'#c96a42',cen:'#e8862c',mm:'#e8d4ac'},
 {n:'GRIS AZUL',base:'#93a7ba',dark:'#46586c',lite:'#b4c6d8',acc:'#eef2f5',cen:'#3456b8',mm:'#93a7ba'},
 {n:'COBALTO',base:'#2c4a9c',dark:'#182c5e',lite:'#4268c2',acc:'#f2e3c2',cen:'#e8a91c',mm:'#3456ae'},
 {n:'MOSTAZA',base:'#d9a83c',dark:'#8a6214',lite:'#efc45e',acc:'#7a4a1e',cen:'#f2e3c2',mm:'#d9a83c'},
 {n:'ROSA',base:'#d48aa0',dark:'#8a4a5e',lite:'#eab0c0',acc:'#f7e8ec',cen:'#e8a91c',mm:'#d48aa0'},
 {n:'TURQUESA',base:'#35a3a0',dark:'#1e6260',lite:'#54c4c0',acc:'#e8f6f0',cen:'#e8a91c',mm:'#35a3a0'},
 {n:'NEGRA ORO',base:'#2c2c30',dark:'#141416',lite:'#46464c',acc:'#c9a441',cen:'#f2e3c2',mm:'#3a3a40'}]
};
function floorPaintDef(t){
 const arr=FLOOR_PAINTS[t]||FLOOR_PAINTS[97];
 const idx=(typeof floorPaint!=='undefined'&&floorPaint)?(floorPaint[t]|0):0;
 return arr[Math.max(0,Math.min(9,idx))]||arr[0];
}
function drawFloorPiece(tx,ty,t){const x=tx*T,y=ty*T;const fv=(typeof floorVar!=='undefined'?floorVar[tx+','+ty]:0)||0;const vr=[[0,0,32,32],[0,0,10,32],[22,0,10,32],[0,0,32,10],[0,22,32,10]][fv]||[0,0,32,32];
 const P=floorPaintDef(t),base=P.base,dark=P.dark,lite=P.lite;
 const rx=x+vr[0],ry=y+vr[1],rw=vr[2],rh=vr[3];
 /* Tile 32x32 completo recortado a la pieza: el parche se acopla
    sin huecos y las medias baldosas muestran su parte del diseño. */
 mc.save();mc.beginPath();mc.rect(rx,ry,rw,rh);mc.clip();
 /* Baldosas por codigo de siempre (los
    sprites nuevos de baldosas no le gustaron, fuera). */
 R2(mc,x,y,32,32,dark); /* junta */
 R2(mc,x+2,y+2,28,28,base);
 R2(mc,x+2,y+2,28,2,lite);
 const dia=(cx,cy,r,c)=>{for(let j=-r;j<=r;j++){const w=r-Math.abs(j);R2(mc,x+cx-w,y+cy+j,w*2+1,1,c)}};
 if(t===94){ /* tablones con veta y nudos */
  R2(mc,x+2,y+10,28,2,dark);R2(mc,x+2,y+21,28,2,dark);
  R2(mc,x+10,y+2,2,8,dark);R2(mc,x+21,y+12,2,9,dark);R2(mc,x+8,y+23,2,7,dark);
  for(let k=0;k<9;k++)R2(mc,x+4+(hs(tx,ty,k+780)*22|0),y+4+(hs(tx,ty,k+790)*24|0),5,1,P.acc);
  if(hs(tx,ty,800)>.5){const kx=x+6+(hs(tx,ty,801)*18|0),ky=y+5+(hs(tx,ty,802)*20|0);
   R2(mc,kx,ky,4,3,dark);R2(mc,kx+1,ky+1,2,1,lite)}
 }else if(t===95){
  if(P.pat==='checker'){R2(mc,x+2,y+2,14,14,lite);R2(mc,x+16,y+16,14,14,lite);
   R2(mc,x+15,y+2,2,28,dark);R2(mc,x+2,y+15,28,2,dark)}
  else if(P.pat==='brick'){for(let r=0;r<4;r++){R2(mc,x+2,y+8+r*7,28,2,dark);
    const off=r%2?8:15;R2(mc,x+off,y+2+r*7,2,6,dark);R2(mc,x+off+14>30?x+4:x+off+14,y+2+r*7,2,6,dark)}}
  else{for(let k=0;k<26;k++)R2(mc,x+3+(hs(tx,ty,k+810)*26|0),y+3+(hs(tx,ty,k+840)*26|0),2,1,k%3?P.acc:lite);
   R2(mc,x+4,y+4,24,1,P.acc);R2(mc,x+4,y+27,24,1,P.acc)}
 }else if(t===96){ /* vetas diagonales */
  for(let v=0;v<3;v++){
   let px=x+4+((hs(tx,ty,870+v)*10)|0)+v*8,py=y+3;
   for(let s=0;s<4;s++){const nx=px+(((hs(tx,ty,880+v*4+s)*9)|0)-3),ny=py+7;
    R2(mc,Math.min(px,nx),py,Math.abs(nx-px)+2,1,P.acc);
    R2(mc,nx,py,1,7,P.acc);px=nx;py=ny}
  }
  for(let k=0;k<6;k++)R2(mc,x+4+(hs(tx,ty,k+900)*24|0),y+4+(hs(tx,ty,k+910)*24|0),3,1,lite);
 }else{ /* 97 cerámica: pétalos y centro */
  for(let k=0;k<7;k++)R2(mc,x+4+(hs(tx,ty,k+760)*24|0),y+4+(hs(tx,ty,k+770)*24|0),2,1,P.lite);
  R2(mc,x+4,y+4,24,1,P.acc);R2(mc,x+4,y+27,24,1,P.acc);
  R2(mc,x+4,y+4,1,24,P.acc);R2(mc,x+27,y+4,1,24,P.acc);
  dia(7,7,3,P.acc);dia(24,7,3,P.acc);dia(7,24,3,P.acc);dia(24,24,3,P.acc);
  dia(16,8,4,P.acc);dia(16,23,4,P.acc);dia(8,16,4,P.acc);dia(23,16,4,P.acc);
  dia(16,8,1,P.lite);dia(16,23,1,P.lite);dia(8,16,1,P.lite);dia(23,16,1,P.lite);
  dia(16,16,4,P.cen);dia(16,16,2,P.dark);R2(mc,x+15,y+15,2,2,P.cen);
 }
 mc.restore();
 const nv=(nx,ny)=>{const nt=M[ny]&&M[ny][nx];if(nt===t||(typeof floorUnder!=='undefined'&&floorUnder[nx+','+ny]===t))return (typeof floorVar!=='undefined'?floorVar[nx+','+ny]:0)||0;return -1};
 if(vr[0]===0&&nv(tx-1,ty)!==0&&nv(tx-1,ty)!==2)R2(mc,x,ry,2,rh,dark);if(vr[0]+vr[2]===32&&nv(tx+1,ty)!==0&&nv(tx+1,ty)!==1)R2(mc,x+30,ry,2,rh,dark);if(vr[1]===0&&nv(tx,ty-1)!==0&&nv(tx,ty-1)!==4)R2(mc,rx,y,rw,2,dark);if(vr[1]+vr[3]===32&&nv(tx,ty+1)!==0&&nv(tx,ty+1)!==3)R2(mc,rx,y+30,rw,2,dark)}
let _plainGround=false;
/* TERRENO SIN TABLERO: donde
   dos terrenos se tocan, el vecino entra en este tile con dientes de
   sierra pixelados de profundidad variable (autotiling horneado en el
   chunk, cero coste al jugar); como cada lado dibuja sus dientes, la
   franja queda mitad A mitad B entrelazada, sin corte recto y con las
   esquinas redondeadas por los dientes diagonales. Encima, manchas
   suaves de ruido para que ningún suelo sea color plano. Solo pintura:
   lógica, colisiones y biomas intactos. El agua (lago/río/costa/pozas)
   ya tiene forma suave propia y no lleva dientes. */
/* Familia SIN color (2026-12-15, FPS supervelocidad): buscar el borde
   en 11x11 vecinos solo necesita la clave; antes _groundFam calculaba
   además el color continuo de cada vecino (120 colores por tile que
   se tiraban), y eso era la mayor parte del coste de pintar un trozo
   nuevo al cruzar terreno rápido. Misma clave exacta. */
function _groundFamKey(tx,ty){
 if(tx<0||ty<0||tx>=MW||ty>=MH||!M[ty])return null;
 const t=M[ty][tx];
 if(t===19||t===37||t===38||t===39||t===40||t===43||t===100)return null; /* agua: forma suave */
 if(enPlayaProfunda(tx,ty))return null; /* playa profunda: manda la forma suave, sin dientes de arena seca */
 if(t===20&&!(MAPN>600&&coastField&&coastField[ty*MW+tx]>coastSandField[ty*MW+tx]+1.2))return null; /* arena de costa: curva suave; arena interior de ríos/arroyos sí entra en la mezcla */
 if(t>=90&&t<=97)return null; /* muros/puertas/baldosas colocadas */
 if(t===13||t===1)return'dirt'; /* tierra de mina/sendero: marrón, nunca arena amarilla (marco en la mini-zona, 2026-12-12) */
 const soil=groundSoil(tx,ty),bm=BM?BM[ty*MW+tx]:0;
 if(soil==='sand'&&t!==32&&t!==33&&![21,22,23,30,31,42].includes(t))return null; /* banda de arena de costa: la forma suave ya la pinta, sin dientes amarillos sobre la hierba. Los ÁRBOLES sí entran en la mezcla (2026-12-14): un árbol junto a la playa cuyo suelo sale arena quedaba como cuadrado amarillo sobre la hierba porque su familia era nula y ningún lado mezclaba; ahora el campo continuo lo funde con el suelo vecino en cualquier transición */
 return soil==='grass'?'grass'+bm:soil;
}
function _groundFam(tx,ty){
 const key=_groundFamKey(tx,ty);if(!key)return null;
 if(key==='dirt'&&(M[ty][tx]===13||M[ty][tx]===1))return{key,col:'#6b5a42'};
 const soil=groundSoil(tx,ty);
 const col=soil==='rad'?'#8a7648':soil==='sand'?'#e2c078':soil==='swamp'?'#47402e':soil==='concrete'?'#8a8a82':soil==='asphalt'?'#3a3a3e':soil==='path'?'#9a8f7a':soil==='plaza'?'#a89a80':soil==='cracked'?'#7a7a72':soil==='dirt'?'#6b5a42':grassBaseCol(tx,ty);
 return{key,col:(soil==='rad'||soil==='sand'||soil==='swamp'||soil==='dirt')?drySoilColAt(tx*T+16,ty*T+16,soil):col};
}
/* Color a [r,g,b]: acepta '#rrggbb' Y 'rgb(r,g,b)' (grassBaseCol).
   CAUSA RAÍZ de las franjas claras (2026-12-12): el degradado arena
   parseaba el color del vecino como hex; el verde de la hierba viene
   en rgb(...) y salía NaN, el fillStyle inválido se ignoraba y se
   pintaba con el color anterior que quedara (claro), en tiras. */
function _colRGB(col){
 if(!col)return[120,110,90];
 if(col[0]==='#'){const n=parseInt(col.slice(1),16);return[(n>>16)&255,(n>>8)&255,n&255]}
 const m=String(col).match(/\d+/g);return m&&m.length>=3?[+m[0],+m[1],+m[2]]:[120,110,90];
}
const _isNaturalFam=k=>k==='sand'||k==='swamp'||k==='dirt'||k==='rad'||(k&&k.indexOf('grass')===0);
function paintGroundBlend(tx,ty){
 if(inCave||inTestZone||_plainGround)return;
 const own=_groundFam(tx,ty);if(!own)return;
 const x=tx*T,y=ty*T;
 /* manchas suaves de ruido: claro/oscuro sutil, sin rejilla.
    RECORTADAS al tile: antes la elipse (radio 23) se salía del tile
    y el tile vecino la tapaba con su base, dejando el corte recto
    del parche que se veía en las capturas. */
 if(_isNaturalFam(own.key)&&own.key!=='sand'){
  for(let cy=0;cy<T;cy+=8)for(let cx=0;cx<T;cx+=8){
   const nv=vnoise((x+cx+4)/112,(y+cy+4)/112,4242);
   if(nv>.56)mc.fillStyle='rgba(255,244,200,'+((nv-.56)*.11).toFixed(3)+')';
   else if(nv<.44)mc.fillStyle='rgba(20,26,14,'+((.44-nv)*.13).toFixed(3)+')';
   else continue;
   mc.beginPath();mc.ellipse(x+cx+4,y+cy+4,6.5,4.5,0,0,6.283);mc.fill()}} /* mancha suave, no cuadrado 8x8 (auditoría fillRect 2026-12-16) */
 /* CAMPO CONTINUO entre biomas naturales (2026-12-12, segundo
    método tras verlo jugando en DIOS): el degradado por borde de
    tile dejaba marcos rectangulares (cada tile de arena junto a
    hierba se oscurecía por el borde y el de al lado no). Ahora el
    color del suelo cerca de un borde natural es un campo continuo:
    se mezclan los colores de los centros de tile vecinos
    (bilineal con suavizado) y el punto de muestreo se ondula con
    ruido del mundo, así la frontera cruza los tiles en curva, sin
    dientes, sin franja-marco y sin parches rectangulares, igual
    que la forma suave de la costa. Vale para TODAS las parejas
    naturales: pradera<->playa, pradera<->desierto, bosque/jungla
    <->arena, pradera<->pantano, bosque<->pantano, pradera<->
    jungla/bosque, hierba<->tierra (ruinas/mina/sendero)... */
 if(_isNaturalFam(own.key)){
  const famColAt=(ax,ay)=>{
   const ff=_groundFam(ax,ay);
   if(ff&&_isNaturalFam(ff.key))return _colRGB(ff.col);
   /* Banda de arena de costa (familia nula): NO entra en la mezcla.
      Antes devolvía color arena y la fila de tiles de hierba pegada a
      la playa se degradaba hacia arena en una FRANJA RECTA paralela a
      la fila: el borde
      real de la arena es la curva sandPath, no la fila de tiles. La
      transición playa<->césped la hace paintCoastEcotone sobre la
      curva, con lenguas irregulares de arena y hierba. */
   return _colRGB(own.col);
  };
  /* Junto al agua SÍ mezcla tierra-tierra (2026-12-16, b1/b4): apagar
     la mezcla a 2 tiles del agua dejaba los cuadrados y la escalera
     diagonal en la orilla radiactiva/pantano. Lo que no debe pasar es
     muestrear el otro lado del agua (borde verde oscuro de 2026-12-15):
     eso lo impide el guarda de esquina cruzando agua, abajo. */
  let borderDist=99;const _diffC=[];
  for(let j=-5;j<=5;j++)for(let i=-5;i<=5;i++){
   if(!i&&!j)continue;
   const fk=_groundFamKey(tx+i,ty+j);
   if(fk&&_isNaturalFam(fk)&&fk!==own.key){
    borderDist=Math.min(borderDist,Math.max(Math.abs(i),Math.abs(j)));
    _diffC.push([(tx+i)*T+16,(ty+j)*T+16])}
   /* vecino de banda de costa: no es borde para este campo (ver arriba) */
  }
  if(borderDist>5)return;
  /* Alfa CONTINUA por distancia en px a la familia vecina (2026-12-16,
     b4): el alfa por escalones de tile (0,98/0,85/0,60...) pintaba
     bandas paralelas rectas siguiendo el borde. Ahora se apaga suave
     entre 70 y 175 px, sin escalón ni línea. */
  /* Caché local de colores de familia: el pincel fuerte muestrea
     muchos centros vecinos y no debe encarecer el chunk. */
  const _famCache={};
  const famColCached=(ax,ay)=>{const k=ax+','+ay;
   if(!_famCache[k])_famCache[k]=famColAt(ax,ay);return _famCache[k]};
  for(let cy2=0;cy2<T;cy2+=4){
   let runStyle=null,runX=0;const motitas=[];
   for(let cx2=0;cx2<=T;cx2+=4){
   let style=null,mh=0;
   if(cx2<T){
   const px=x+cx2+2,py=y+cy2+2;
   /* Pincel en tres escalas (2026-12-15): el punto de muestreo se
      desplaza hasta ~±47 px en lóbulos orgánicos, así ni el borde
      alineado por fila/columna ni un tile suelto conservan su
      cuadrado: el color que manda es el del campo continuo. */
   const sx=px+brushWarp(px,py,4811);
   const sy=py+brushWarp(px,py,4821);
   const gx=sx/T-.5,gy=sy/T-.5;
   const x0=Math.floor(gx),y0=Math.floor(gy);
   let fx=gx-x0,fy=gy-y0;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);
   /* Guarda anti-cruce de agua: una esquina al otro lado de un tile
      de agua no entra en la mezcla (vale el color propio); sin esto
      el pincel traía la hierba del otro lado del arroyo/río. */
   const _ownC=_colRGB(own.col);
   const _corner=(ax,ay)=>{
    const at=M[ay]&&M[ay][ax];
    if(at===37||at===39||at===40||at===43||at===100)return _ownC;
    const mx=Math.round((tx+ax)/2),my=Math.round((ty+ay)/2);
    const mt=M[my]&&M[my][mx];
    if((mx!==tx||my!==ty)&&(mt===37||mt===39||mt===40||mt===43||mt===100))return _ownC;
    return famColCached(ax,ay)};
   const c00=_corner(x0,y0),c10=_corner(x0+1,y0),c01=_corner(x0,y0+1),c11=_corner(x0+1,y0+1);
   const r=Math.round((c00[0]*(1-fx)+c10[0]*fx)*(1-fy)+(c01[0]*(1-fx)+c11[0]*fx)*fy);
   const g=Math.round((c00[1]*(1-fx)+c10[1]*fx)*(1-fy)+(c01[1]*(1-fx)+c11[1]*fx)*fy);
   const b=Math.round((c00[2]*(1-fx)+c10[2]*fx)*(1-fy)+(c01[2]*(1-fx)+c11[2]*fx)*fy);
   let _bd=1e9;for(const dc of _diffC){const dd=Math.hypot(px-dc[0],py-dc[1]);if(dd<_bd)_bd=dd}
   const blendAlpha=0.98*_brushSmooth((175-_bd)/105);
   style='rgba('+r+','+g+','+b+','+blendAlpha.toFixed(3)+')';
   mh=hs(Math.floor(px/4),Math.floor(py/4),4820);
   }
   if(style!==runStyle){
    if(runStyle){mc.fillStyle=runStyle;mc.fillRect(x+runX,y+cy2,cx2-runX,4)}
    runStyle=style;runX=cx2;
   }
   if(mh>.84)motitas.push([cx2,mh]);
   }
   for(const[cx2,mh]of motitas){mc.fillStyle=mh>.93?'rgba(255,244,200,0.30)':'rgba(20,26,14,0.22)';
    mc.fillRect(x+cx2+1,y+cy2+1,2,2)}
  }
  return;
 }
 /* Transición entre terrenos (2026-12-12, método de la costa para
    TODAS las parejas naturales: pradera<->playa, pradera<->desierto,
    pradera<->pantano, pradera<->jungla/bosque, hierba<->tierra de
    ruinas/mina/sendero, arena<->tierra, pantano<->tierra...):
    nada de dientes rectangulares ni franja-marco. El vecino entra
    con un degradado translúcido de borde ondulado CONTINUO (la
    profundidad varía suave con la coordenada del mundo a lo largo
    del borde, igual en los dos lados y sin saltos entre tiles) y
    motas dispersas que se apagan hacia dentro. Los suelos de ciudad
    (hormigón/asfalto/plaza/caminito) conservan sus dientes: son
    obra construida y el borde marcado les va bien. */
 const dirs=[[0,-1],[0,1],[-1,0],[1,0]];
 for(let d=0;d<4;d++){
  const ntx=tx+dirs[d][0],nty=ty+dirs[d][1];
  let nb=_groundFam(ntx,nty);
  /* Banda de arena de costa (familia nula): también entra suave. */
  if(!nb&&M[nty]&&groundSoil(ntx,nty)==='sand'&&own.key!=='sand')nb={key:'sand',col:'#dcc088'};
  if(!nb||nb.key===own.key)continue;
  if(_isNaturalFam(own.key)&&_isNaturalFam(nb.key)){
   const c=_colRGB(nb.col);
   const sandPair=own.key==='sand'||nb.key==='sand';
   const baseDep=sandPair?16:13, maxA=sandPair?.62:.52;
   /* coordenada de la línea de borde: la misma vista desde los dos
      tiles, para que la onda coincida a ambos lados */
   const bl=d===0?ty:d===1?ty+1:d===2?tx:tx+1;
   for(let s2=0;s2<32;s2+=2){
    const u=(d<2?x:y)+s2; /* coordenada del mundo a lo largo del borde */
    const wob=Math.sin(u*.045+bl*1.7)*3+Math.sin(u*.013+bl*.6)*3.5;
    const dep=Math.max(6,baseDep+wob);
    for(let k=0;k<8;k++){
     const a=maxA*Math.pow(1-k/8,1.25);if(a<.02)continue;
     mc.fillStyle='rgba('+c[0]+','+c[1]+','+c[2]+','+a.toFixed(3)+')';
     const dd=dep*k/8,dw=dep/8+1.5;
     if(d===0)mc.fillRect(x+s2,y+dd,2,dw);
     else if(d===1)mc.fillRect(x+s2,y+T-dd-dw,2,dw);
     else if(d===2)mc.fillRect(x+dd,y+s2,dw,2);
     else mc.fillRect(x+T-dd-dw,y+s2,dw,2);
    }
    /* motas del vecino dispersas, cada vez más raras hacia dentro */
    for(let k=0;k<3;k++){
     const h2=hs(Math.floor(u/2),bl*7+k,4700+k*11);
     if(h2<.5+k*.16)continue;
     const dd=dep*(0.3+k*.32)+h2*4;
     mc.fillStyle='rgba('+c[0]+','+c[1]+','+c[2]+','+(0.45-k*.13).toFixed(2)+')';
     if(d===0)mc.fillRect(x+s2,y+dd,2,2);
     else if(d===1)mc.fillRect(x+s2,y+T-dd-2,2,2);
     else if(d===2)mc.fillRect(x+dd,y+s2,2,2);
     else mc.fillRect(x+T-dd-2,y+s2,2,2);
    }
   }
   continue;
  }
  /* suelos de ciudad: dientes de siempre */
  for(let s=0;s<16;s++){
   const h1=hs(tx*3+dirs[d][0]*7+s,ty*3+dirs[d][1]*7,4400+d*31+s*3);
   if(h1<.16)continue;
   const dep=2+((h1*6)|0);
   mc.fillStyle=nb.col;
   if(d===0)mc.fillRect(x+s*2,y,2,dep);
   else if(d===1)mc.fillRect(x+s*2,y+T-dep,2,dep);
   else if(d===2)mc.fillRect(x,y+s*2,dep,2);
   else mc.fillRect(x+T-dep,y+s*2,dep,2);
   if(hs(tx,ty,4500+d*31+s)>.45){mc.fillStyle='rgba(0,0,0,0.13)';
    if(d===0)mc.fillRect(x+s*2,y+1,1,1);else if(d===1)mc.fillRect(x+s*2,y+T-2,1,1);
    else if(d===2)mc.fillRect(x+1,y+s*2,1,1);else mc.fillRect(x+T-2,y+s*2,1,1)}
  }
 }
 /* esquinas: en parejas naturales, una mancha redonda translúcida
    recortada al tile (sin cuadrado); en ciudad, el diente diagonal */
 const corners=[[-1,-1],[1,-1],[-1,1],[1,1]];
 for(let c=0;c<4;c++){
  const dg=_groundFam(tx+corners[c][0],ty+corners[c][1]);
  if(!dg||dg.key===own.key)continue;
  const s1=_groundFam(tx+corners[c][0],ty),s2=_groundFam(tx,ty+corners[c][1]);
  if((!s1||s1.key===own.key)&&(!s2||s2.key===own.key))continue;
  if(_isNaturalFam(own.key)&&_isNaturalFam(dg.key)){
   const cc=_colRGB(dg.col);
   const cx0=corners[c][0]<0?x:x+T,cy0=corners[c][1]<0?y:y+T;
   mc.save();mc.beginPath();mc.rect(x,y,T,T);mc.clip();
   for(const[rr2,aa]of[[17,.14],[12,.18],[7,.24]]){
    mc.fillStyle='rgba('+cc[0]+','+cc[1]+','+cc[2]+','+aa+')';
    mc.beginPath();mc.ellipse(cx0,cy0,rr2,rr2*.8,0,0,6.283);mc.fill();
   }
   mc.restore();
   continue;
  }
  const dep=4+((hs(tx,ty,4600+c)*5)|0);
  mc.fillStyle=dg.col;
  const cx0=corners[c][0]<0?x:x+T-dep,cy0=corners[c][1]<0?y:y+T-dep;
  mc.fillRect(cx0,cy0,dep,dep);
  mc.fillRect(corners[c][0]<0?x+dep:x+T-dep-3,cy0+(corners[c][1]<0?0:dep-3),3,3);
  mc.fillRect(cx0+(corners[c][0]<0?0:dep-3),corners[c][1]<0?y+dep:y+T-dep-3,3,3);
 }
}
/* Baldosas de ruinas pintadas por código (2026-12-25): fuera los
   recortes de imagen, que no encajaban entre tiles. Ahora cada
   baldosa es solo una parte de un campo continuo de piedras grises
   juntas, en coordenadas del mundo: las piedras cruzan los bordes
   del tile y se cortan ahí, nunca sale una baldosa completa ni un
   cuadrado. Cada piedra es un polígono irregular de puntos unidos
   con curvas Bézier cuadráticas, con sombra, luz arriba y motitas.
   Entre piedra y piedra se mete la tierrita irregular de superficie:
   manchitas de borde curvo ondulado (la misma ondulación de 14
   puntos de paintDirtPatches) en tonos de tierra, sobre la base
   continua de tierra que ya pinta paintDryGroundBase. Solo pintura
   horneada en el chunk: colisión y lógica intactas. */
let ruinStoneStats={tiles:0,stones:0,dirtBlobs:0};
function paintRuinStones(tx,ty,x,y,escombro){
 const sd0=(typeof contentSeed!=='undefined'?contentSeed:7)|0;
 const hh=(a,b,sd)=>{let h=(a*374761393+b*668265263+(sd^Math.imul(sd0,2654435761))*974634211)|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296};
 mc.save();mc.beginPath();mc.rect(x,y,T,T);mc.clip();
 /* tierrita irregular entre las piedras: manchitas en celdas del
    mundo de 46 px, borde curvo de 14 puntos con Bézier, degradado
    del centro al borde para fundirse con la base de tierra */
 const dirtBlob=(cx,cy,rx,ry,rot,seed,tono,alfa)=>{
  const cos=Math.cos(rot),sin=Math.sin(rot),pts=[];
  for(let i=0;i<14;i++){
   const a=i/14*6.283185307;
   const w=.72+.5*hh(seed,i,9101)+.22*Math.sin(i/14*Math.PI*6+seed);
   const lx=Math.cos(a)*rx*w,ly=Math.sin(a)*ry*w;
   pts.push([cx+lx*cos-ly*sin,cy+lx*sin+ly*cos]);
  }
  const g=mc.createRadialGradient(cx,cy,2,cx,cy,Math.max(rx,ry)*1.25);
  g.addColorStop(0,'rgba('+tono+','+alfa+')');
  g.addColorStop(.65,'rgba('+tono+','+(alfa*.55)+')');
  g.addColorStop(1,'rgba('+tono+',0)');
  mc.fillStyle=g;mc.beginPath();
  mc.moveTo((pts[13][0]+pts[0][0])/2,(pts[13][1]+pts[0][1])/2);
  for(let i=0;i<14;i++){
   const p=pts[i],q=pts[(i+1)%14];
   mc.quadraticCurveTo(p[0],p[1],(p[0]+q[0])/2,(p[1]+q[1])/2);
  }
  mc.closePath();mc.fill();ruinStoneStats.dirtBlobs++;
 };
 const tonosTierra=['92,72,48','70,54,36','112,90,60','60,46,30','82,64,42'];
 const DC=46;
 for(let gy=Math.floor((y-40)/DC);gy<=Math.floor((y+T+40)/DC);gy++)
  for(let gx=Math.floor((x-40)/DC);gx<=Math.floor((x+T+40)/DC);gx++){
   const seed=gx*7919+gy*104729+5150;
   dirtBlob(gx*DC+8+hh(gx,gy,9511)*(DC-16),gy*DC+8+hh(gx,gy,9512)*(DC-16),
    17+hh(gx,gy,9513)*17,12+hh(gx,gy,9514)*13,hh(gx,gy,9515)*6.283,seed,
    tonosTierra[(hh(gx,gy,9516)*tonosTierra.length)|0],escombro?.55:.42);
  }
 /* piedras grises juntas: rejilla del mundo torcida por semilla,
    cada piedra irregular con Bézier; el recorte del tile la deja
    en parte de baldosa y la vecina continúa la misma piedra */
 const piedra=(cx,cy,rx,ry,rot,seed)=>{
  const cos=Math.cos(rot),sin=Math.sin(rot),pts=[],N=9;
  for(let i=0;i<N;i++){
   const a=i/N*6.283185307;
   const w=.66+.5*hh(seed,i,9521)+.14*Math.sin(i/N*Math.PI*4+seed);
   const lx=Math.cos(a)*rx*w,ly=Math.sin(a)*ry*w;
   pts.push([cx+lx*cos-ly*sin,cy+lx*sin+ly*cos]);
  }
  const path=(dx,dy,esc)=>{
   mc.beginPath();
   const q=pts.map(p=>[cx+(p[0]-cx)*esc+dx,cy+(p[1]-cy)*esc+dy]);
   mc.moveTo((q[N-1][0]+q[0][0])/2,(q[N-1][1]+q[0][1])/2);
   for(let i=0;i<N;i++){
    const p=q[i],r=q[(i+1)%N];
    mc.quadraticCurveTo(p[0],p[1],(p[0]+r[0])/2,(p[1]+r[1])/2);
   }
   mc.closePath();
  };
  const tono=(hh(seed,3,9522)*4)|0;
  const base=['#7d7a70','#6f6c62','#8a877c','#76736a'][tono];
  const luz=['#9a978c','#8d8a7f','#a8a59a','#949187'][tono];
  const sombra=['#55524a','#4b4941','#605d54','#504e46'][tono];
  path(1.6,2.4,1);mc.fillStyle='rgba(38,30,20,.5)';mc.fill(); /* sombra sobre la tierrita */
  path(0,0,1);mc.fillStyle=base;mc.fill();
  mc.strokeStyle='rgba(42,40,34,.55)';mc.lineWidth=1.1;mc.stroke();
  path(-rx*.16,-ry*.22,.58);mc.fillStyle=luz;mc.globalAlpha=.5;mc.fill();mc.globalAlpha=1;
  path(rx*.2,ry*.3,.5);mc.fillStyle=sombra;mc.globalAlpha=.45;mc.fill();mc.globalAlpha=1;
  /* motitas y una grieta curva ocasional, sin rectángulos */
  for(let k=0;k<5;k++){
   mc.fillStyle=hh(seed,k,9523)>.5?'rgba(52,50,44,.5)':'rgba(196,192,178,.45)';
   mc.beginPath();mc.ellipse(cx+(hh(seed,k,9524)-.5)*rx*1.2,cy+(hh(seed,k,9525)-.5)*ry*1.1,
    1.4,1,hh(seed,k,9526)*3.14,0,6.283);mc.fill();
  }
  if(hh(seed,9,9527)>.62){
   mc.strokeStyle='rgba(48,46,40,.6)';mc.lineWidth=1;mc.lineCap='round';mc.beginPath();
   const gx2=cx+(hh(seed,10,9528)-.5)*rx,gy2=cy-ry*.45;
   mc.moveTo(gx2,gy2);
   mc.quadraticCurveTo(gx2+(hh(seed,11,9529)-.5)*7,gy2+ry*.45,gx2+(hh(seed,12,9530)-.5)*9,gy2+ry*.85);
   mc.stroke();
  }
  if(hh(seed,13,9531)>.78){ /* musguito en una esquina de la piedra */
   mc.fillStyle='rgba(84,106,58,.65)';
   mc.beginPath();mc.ellipse(cx-rx*.45,cy+ry*.4,3.4,2.1,rot,0,6.283);mc.fill();
   mc.beginPath();mc.ellipse(cx-rx*.28,cy+ry*.52,2.2,1.5,rot+.6,0,6.283);mc.fill();
  }
  ruinStoneStats.stones++;
 };
 const CW=19,CH=16;
 for(let gy=Math.floor((y-18)/CH);gy<=Math.floor((y+T+2)/CH);gy++)
  for(let gx=Math.floor((x-18)/CW);gx<=Math.floor((x+T+2)/CW);gx++){
   const seed=gx*104729+gy*7919+5151;
   const fila=(gy&1)?CW/2:0; /* filas desfasadas, como piedras puestas a mano */
   const cx=gx*CW+fila+5+hh(gx,gy,9541)*(CW-10);
   const cy=gy*CH+5+hh(gx,gy,9542)*(CH-10);
   const esc=escombro?.72:1; /* en escombro, piedras mas chicas y mas tierrita */
   piedra(cx,cy,(8.6+hh(gx,gy,9543)*3.4)*esc,(6.2+hh(gx,gy,9544)*2.6)*esc,
    (hh(gx,gy,9545)-.5)*.9,seed);
  }
 /* donde la baldosa toca tierra u otro suelo, la tierrita muerde
    el borde con manchitas irregulares: nada de corte recto de tile */
 const esPiedra=(ax,ay)=>M[ay]&&BM&&BM[ay*MW+ax]===6&&(M[ay][ax]===12||M[ay][ax]===16);
 const lados=[[0,-1],[0,1],[-1,0],[1,0]];
 for(let d=0;d<4;d++){
  if(esPiedra(tx+lados[d][0],ty+lados[d][1]))continue;
  for(let k=0;k<3;k++){
   const f=6+k*10+(hh(tx*3+d,ty*3+k,9551)-.5)*6;
   const cx=lados[d][0]===0?x+f:(lados[d][0]<0?x:x+T);
   const cy=lados[d][1]===0?y+f:(lados[d][1]<0?y:y+T);
   const c=drySoilRGBAt(cx,cy,'dirt'); /* mismo tono que la tierra de fuera */
   dirtBlob(cx,cy,8+hh(tx+d,ty+k,9552)*6,6+hh(tx+k,ty+d,9553)*5,
    hh(tx,ty,9554+d*3+k)*6.283,tx*131+ty*17+d*7+k,
    c[0]+','+c[1]+','+c[2],.96);
  }
 }
 mc.restore();ruinStoneStats.tiles++;return true;
}
function paintGround(tx,ty){const t=M[ty][tx],x=tx*T,y=ty*T,g=t===1;
 if(t>=132&&typeof paintArmasTile==='function'){paintArmasTile(tx,ty);return}
 if(t===83){/* pared de cueva con el color de su mini-bioma */
  const TH=CAVE_THEMES[inCave?curTheme:0];
  const fl=tt=>tt===82||tt===84||tt===85||tt===86||tt===87||tt===88||tt===89||tt===4||tt===17;
  /* Altura de la pared: frontal de 3 tiles hacia el sur (distancia al
     suelo o a la escalera de abajo: 1 frontal, 2 media, 3 alta). */
  let fd=0;for(let k=1;k<=3;k++){const bt=M[ty+k]&&M[ty+k][tx];if(fl(bt)||bt===99){fd=k;break}}
  if(fd===1){R2(mc,x,y,T,T,TH.f1);R2(mc,x,y,T,5,TH.f1t);R2(mc,x,y+12,T,2,'rgba(0,0,0,.25)');R2(mc,x,y+22,T,2,'rgba(0,0,0,.25)');
   for(let k=0;k<5;k++)R2(mc,x+(hs(tx,ty,k+1510)*26|0),y+4+(hs(tx,ty,k+1520)*24|0),3,2,k%2?TH.sp1:TH.sp2);
   R2(mc,x,y+29,T,3,'rgba(0,0,0,.4)')}
  else if(fd===2){R2(mc,x,y,T,T,TH.mid);R2(mc,x,y+24,T,8,TH.midB);for(let k=0;k<4;k++)R2(mc,x+(hs(tx,ty,k+1530)*26|0),y+6+(hs(tx,ty,k+1540)*20|0),3,2,TH.f1);R2(mc,x,y,T,7,TH.edge)}
  else if(fl(M[ty][tx-1])||fl(M[ty][tx+1])||(M[ty-1]&&fl(M[ty-1][tx]))){R2(mc,x,y,T,T,TH.side);for(let k=0;k<3;k++)R2(mc,x+(hs(tx,ty,k+1550)*26|0),y+(hs(tx,ty,k+1560)*26|0),3,2,TH.sideSp)}
  else R2(mc,x,y,T,T,TH.dark);
  return}
 if(t===99){/* escalera bajita sobre la pared: 3 tiles, detrás de los 2
   bajos va la frontal de la pared y el tercero supera en uno su altura. */
  let d=0;while(M[ty+d+1]&&M[ty+d+1][tx]===99)d++;
  if(d===0){const TH=CAVE_THEMES[inCave?curTheme:0];R2(mc,x,y,T,T,TH.f1);R2(mc,x,y,T,5,TH.f1t);R2(mc,x,y+12,T,2,'rgba(0,0,0,.25)');R2(mc,x,y+22,T,2,'rgba(0,0,0,.25)');R2(mc,x,y+29,T,3,'rgba(0,0,0,.4)')}
  else if(d===1){const TH=CAVE_THEMES[inCave?curTheme:0];R2(mc,x,y,T,T,TH.mid);R2(mc,x,y+24,T,8,TH.midB);R2(mc,x,y,T,7,TH.edge)}
  else R2(mc,x,y,T,T,CAVE_THEMES[inCave?curTheme:0].dark);
  for(let k=0;k<3;k++)R2(mc,x+(hs(tx,ty,k+1800)*26|0),y+4+(hs(tx,ty,k+1810)*24|0),3,2,'rgba(42,29,18,.6)');return}
 if(t===82||t===84||t===85||t===86||t===87||t===88||t===89){R2(mc,x,y,T,T,['#3a2e22','#433627','#33291e'][(hs(tx,ty,1301)*3)|0]);for(let k=0;k<9;k++)R2(mc,x+(hs(tx,ty,k+1310)*28|0),y+(hs(tx,ty,k+1320)*28|0),2,2,k%2?'#2a2016':'#55432f');
  if(t===82){/* decoraciones del suelo de cueva: plantitas, musgo, piedritas, honguitos y grietas; planas, sin colisión */
   const nw=(M[ty-1]&&M[ty-1][tx]===83)||(M[ty+1]&&M[ty+1][tx]===83)||M[ty][tx-1]===83||M[ty][tx+1]===83;
   if(hs(tx,ty,2101)>.55)R2(mc,x+3+(hs(tx,ty,2102)*20|0),y+4+(hs(tx,ty,2103)*20|0),6,3,'rgba(20,14,8,0.35)');/* humedad */
   if(hs(tx,ty,2110)>.45){const px2=x+4+(hs(tx,ty,2111)*22|0),py2=y+5+(hs(tx,ty,2112)*20|0);R2(mc,px2,py2,3,2,'#6a5a48');R2(mc,px2+3,py2+1,2,2,'#55432f');R2(mc,px2+1,py2-1,2,1,'#7a6850')}/* piedritas */
   if(hs(tx,ty,2120)>(nw?.78:.9)){const gx=x+4+(hs(tx,ty,2121)*22|0),gy=y+7+(hs(tx,ty,2122)*18|0);{const TH=CAVE_THEMES[inCave?curTheme:0];R2(mc,gx+1,gy,1,4,TH.plant[0]);R2(mc,gx,gy-2,3,2,TH.plant[1]);R2(mc,gx+2,gy-1,2,2,TH.plant[0]);R2(mc,gx+1,gy-3,1,1,TH.plant[2]);if(hs(tx,ty,2123)>.5){R2(mc,gx+4,gy+2,1,3,TH.plant[0]);R2(mc,gx+3,gy,3,2,TH.plant[1])}}}/* plantita */
   if(hs(tx,ty,2130)>.93){const hx2=x+5+(hs(tx,ty,2131)*20|0),hy2=y+6+(hs(tx,ty,2132)*18|0);R2(mc,hx2+1,hy2+2,1,3,'#d8cbb0');R2(mc,hx2-1,hy2,5,2,CAVE_THEMES[inCave?curTheme:0].mush);R2(mc,hx2+1,hy2,1,1,'#e8dcc0')}/* honguito */
   if(hs(tx,ty,2140)>.6){const cx3=x+4+(hs(tx,ty,2141)*18|0),cy3=y+5+(hs(tx,ty,2142)*20|0);R2(mc,cx3,cy3,5,1,'#241a12');R2(mc,cx3+4,cy3+1,2,1,'#241a12')}/* grieta */
   if(hs(tx,ty,2150)>.965){const TH=CAVE_THEMES[inCave?curTheme:0];const kx=x+6+(hs(tx,ty,2151)*18|0),ky=y+8+(hs(tx,ty,2152)*16|0);R2(mc,kx,ky,2,6,TH.crystal[0]);R2(mc,kx+3,ky+2,2,4,TH.crystal[1]);R2(mc,kx+1,ky-1,1,2,TH.crystal[1]);R2(mc,kx-1,ky+6,7,1,TH.vein)}/* cristal/mineral del mini-bioma */
   if(hs(tx,ty,2150)>.92)R2(mc,x+3+(hs(tx,ty,2151)*24|0),y+3+(hs(tx,ty,2152)*24|0),2,2,hs(tx,ty,2153)>.5?'#4a6a3a':'#6a5a48')}
  return}
 if(t===81){/* montañita con niveles de relieve: el nivel sube hacia el centro y baja en los bordes */
  const is81=(xx,yy)=>M[yy]&&M[yy][xx]===81;
  let r1=0,r2=0;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)if(is81(tx+i,ty+j))r1++;
  for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++)if(is81(tx+i,ty+j))r2++;
  const lvl=r2>=24?3:r1>=8?2:r1>=5?1:0;
  R2(mc,x,y,T,T,['#4a3826','#584430','#665036','#755c40'][lvl]);
  for(let k=0;k<4;k++)R2(mc,x+(hs(tx,ty,k+1410)*28|0),y+(hs(tx,ty,k+1420)*28|0),2,2,k%2?'rgba(0,0,0,.18)':'rgba(255,235,200,.12)');
  if(!is81(tx,ty+1))R2(mc,x,y+28,T,4,'rgba(255,235,200,.20)');
  if(!is81(tx,ty-1))R2(mc,x,y,T,3,'rgba(0,0,0,.25)');
  if(!is81(tx-1,ty))R2(mc,x,y,3,T,'rgba(0,0,0,.18)');
  if(!is81(tx+1,ty))R2(mc,x+29,y,3,T,'rgba(255,235,200,.12)');
  return}
 if(t===98){paintDryGroundBase(tx,ty,'dirt');for(let k=0;k<8;k++)R2(mc,x+(hs(tx,ty,k+1600)*28|0),y+(hs(tx,ty,k+1610)*28|0),2,2,k%2?'#5a4a36':'#7a6850');return} /* sin discos: la tierrita irregular la pinta la mascara de abajo */
 if(t===80){R2(mc,x,y,T,T,'#000000');return}
 const dx=x+16-islandCX,dy=y+16-islandCY;
 /* Los tiles de agua y el puente NO se recortan a la hierba: el río
    llega al mar y el puente cruza el agua. */
 const wat=(t===37||t===38||t===39||t===40||t===43||t===100);
 const pureWater=(t===37||t===39||t===40||t===43||t===100); /* agua sin puente: ni suelo ni hierba debajo, manda la forma suave */
 if(MAPN>600&&coastField&&!wat&&coastField[ty*MW+tx]<=-0.6)return;
 if(MAPN<=600&&!inTestZone&&!wat&&Math.hypot(dx,dy)>=islandR(Math.atan2(dy,dx))-sandW(Math.atan2(dy,dx)))return;
 /* Suelo del tile: cada objeto se asienta sobre el suelo DE SU BIOMA
    (arena bajo el cactus, pantano bajo el árbol de pantano, hormigón
    bajo la ciudad, asfalto bajo los coches) y NUNCA sobre hierba
    prestada. Los detalles de hierba (briznas, flores, tréboles,
    hongos) solo se pintan si el suelo es hierba de verdad. */
 const soil=groundSoil(tx,ty);
 if(t===129){/* suelo bajo el charco radiactivo: el agua entera y
    animada la dibuja drawRadPools; aquí solo tierra quemada con
    motas, sin elipse ni rectángulos por tile (rompecabezas). */
  paintDryGroundBase(tx,ty,'rad');
  for(let k=0;k<7;k++)R2(mc,x+(hsU(tx,ty,k+6260)*29|0),y+(hsU(tx,ty,k+6270)*29|0),2,2,k%3?'#655232':'#96804e');
  mc.fillStyle='rgba(150,170,64,.12)';
  mc.beginPath();mc.ellipse(x+16,y+16,13,8,hs(tx,ty,6220),0,6.29);mc.fill();
  return}
 if(pureWater){/* Base del bioma bajo la forma del agua (2026-12-15):
    la forma suave no llena el tile entero y sin base asomaba la
    hierba oscura de la isla como borde grueso verde oscuro junto
    al río radiactivo. El suelo continuo del bioma queda debajo y
    solo se ve la pluma semitransparente de la orilla. */
  mc.save();
  /* Un clip por cuerpo (2026-12-16, b2): con un solo evenodd de
     lago+arroyo+pozas+río, el solape en la desembocadura contaba
     doble y la base de tierra se pintaba DENTRO del agua como
     rectángulo marrón. Clips separados = fuera de TODOS los cuerpos. */
  const _cut=(fn)=>{mc.beginPath();mc.rect(x-2,y-2,T+4,T+4);try{fn(mc)}catch(e){}mc.clip('evenodd')};
  _cut(c=>lakePath(c,0));_cut(c=>riverPoly(c,0));
  if(streamRows.length)_cut(c=>streamPoly(c,0));
  for(const p of swampPools)_cut(c=>poolPath(c,p,0));
  if(soil==='sand'||soil==='swamp'||soil==='dirt'||soil==='rad')paintDryGroundBase(tx,ty,soil);
  else paintGrassBase(tx,ty);
  mc.restore()}
  else if((soil==='sand'&&t!==32&&t!==33&&MAPN>600&&coastField&&coastField[ty*MW+tx]<=coastSandField[ty*MW+tx]+0.1)||enPlayaProfunda(tx,ty)){/* banda de costa y playa profunda: sin base cuadrada aunque una partida vieja traiga un 32/33 colado; mandan la forma suave y el ecotono */}
 else if(soil==='sand'||soil==='swamp'||soil==='dirt'||soil==='rad')paintDryGroundBase(tx,ty,soil);
 else if(soil==='grass'&&!g)paintGrassBase(tx,ty);
 else if(g)paintDryGroundBase(tx,ty,'dirt');
 else R2(mc,x,y,T,T,soil==='concrete'?'#8a8a82':soil==='asphalt'?'#3a3a3e':soil==='path'?'#9a8f7a':soil==='plaza'?'#a89a80':soil==='cracked'?'#7a7a72':grassBaseCol(tx,ty));
 if(!pureWater&&!g&&soil==='grass'&&!_plainGround){/* hierba con variedad: briznas, flores, tréboles y hongos.
   Sin óvalos «lunares» ni moteado regular por baldosa (2026-12-16):
   el grano lo pone la textura Pixelbolt mezclada en paintGrassBase;
   aquí solo briznas cortas escasas en tono cercano al suelo mate. */
  for(let k=0;k<4;k++){if(hs(tx,ty,k+130)>.72)continue;const bx=x+3+(hs(tx,ty,k+110)*26|0),by=y+5+(hs(tx,ty,k+120)*24|0);R2(mc,bx,by,1,3,k%2?'#728c42':'#435c29')}
  /* flores contenidas (2026-12-12): 3 tipos por bioma en total y la
     zona (ruido ancho) decide cuál de ellos sale aquí, 1 tipo por zona
     y densidad baja; nada de jardín arcoíris */
  if(hs(tx,ty,7)>.9&&vnoise(tx/8,ty/8,4717)>.52){const bmF=BM?BM[ty*MW+tx]:0;
   const palF=bmF===3?['#e87aa0','#f0f0f0','#d9b13b']:bmF===4?['#f0f0f0','#b06ac0','#d9b13b']:['#f0f0f0','#d9b13b','#e87aa0'];
   const zona=(vnoise(tx/11,ty/11,4718)*3)|0;
   const fx=x+6+(hs(tx,ty,8)*20|0),fy=y+6+(hs(tx,ty,9)*20|0);R2(mc,fx,fy,3,3,palF[Math.min(2,zona)]);R2(mc,fx+1,fy+3,1,2,'#2c4a28')}
  if(hs(tx,ty,11)>.85)R2(mc,x+8+(hs(tx,ty,12)*16|0),y+8+(hs(tx,ty,13)*16|0),2,2,'#7a7a72')
  if(hs(tx,ty,202)>.8){const cx2=x+5+(hs(tx,ty,203)*22|0),cy2=y+5+(hs(tx,ty,204)*22|0);R2(mc,cx2,cy2,2,2,'#4a7a38');R2(mc,cx2+2,cy2+1,2,2,'#3a6a30');R2(mc,cx2+1,cy2+2,2,2,'#5a8a42')}
  if(hs(tx,ty,205)>.93){const mx2=x+8+(hs(tx,ty,206)*16|0),my2=y+8+(hs(tx,ty,207)*16|0);R2(mc,mx2,my2+2,1,3,'#e8e0d0');R2(mc,mx2-1,my2,4,2,'#c0283a');R2(mc,mx2,my2,1,1,'#f0f0f0')}
  /* Fase 1: base oscura de la hierba alta + detalle por bioma. La base
     queda horneada en el chunk; las briznas que se mueven las dibuja el
     renderer encima (collectTufts usa el mismo tallPatch). */
  const bm2=BM?BM[ty*MW+tx]:0,tp=tallPatch(tx,ty),thr=bm2===3?.42:bm2===4?.5:.55;
  if(tp>thr){const bx2=x+5+(hs(tx,ty,940)*18|0),by2=y+12+(hs(tx,ty,941)*14|0);
   disc(mc,bx2,by2,6,'rgba(24,34,18,0.15)');disc(mc,bx2+3,by2+2,4,'rgba(30,42,22,0.12)'); /* sombra suave, no círculo lunar (2026-12-16) */
   for(let k=0;k<4;k++)R2(mc,bx2-4+(hs(tx,ty,k+942)*10|0),by2-3-(hs(tx,ty,k+946)*3|0),1,4,k%2?'#2c4423':'#3a552c')}
  if(bm2===4&&hs(tx,ty,950)>.62){/* hojarasca del bosque */
   for(let k=0;k<3;k++)R2(mc,x+3+(hs(tx,ty,k+951)*24|0),y+3+(hs(tx,ty,k+954)*24|0),2,2,['#7a5a30','#8a6a38','#6a4a28'][k%3])}
  if(bm2===3&&hs(tx,ty,960)>.6){/* hojas anchas de jungla */
   const lx2=x+4+(hs(tx,ty,961)*20|0),ly2=y+5+(hs(tx,ty,962)*20|0);R2(mc,lx2,ly2,5,2,'#2f5a2c');R2(mc,lx2+1,ly2-1,3,1,'#3f6e36');R2(mc,lx2+2,ly2+2,1,2,'#274a24')}
  if(bm2===3&&hs(tx,ty,965)>.55){/* hojarasca y raíz ocasional (jungla alt. 2) */
   for(let k=0;k<3;k++)R2(mc,x+3+(hs(tx,ty,k+966)*24|0),y+3+(hs(tx,ty,k+969)*24|0),3,2,['#6b5636','#7a6238','#5a4a2e'][k%3]);
   if(hs(tx,ty,972)>.82){const rx=x+4+(hs(tx,ty,973)*16|0),ry=y+6+(hs(tx,ty,974)*18|0);
    mc.save();mc.strokeStyle='#4a3826';mc.lineWidth=2;mc.lineCap='round';mc.beginPath();
    mc.moveTo(rx,ry);mc.quadraticCurveTo(rx+6,ry+2+(hs(tx,ty,975)*4|0),rx+12,ry+1);mc.stroke();mc.restore()}}
  if(hs(tx,ty,970)>.86)R2(mc,x+4+(hs(tx,ty,971)*22|0),y+4+(hs(tx,ty,972)*22|0),3,2,'rgba(90,74,54,0.35)')/* tierra gastada */
  /* Fase 2: huellas y ramitas del perfil (horneadas en el chunk). */
  const ps2=worldProfile?worldProfile.salt:1000;
  if(hs(tx,ty,ps2)>.945){const hx=x+8+(hs(tx,ty,ps2+1)*14|0),hy=y+8+(hs(tx,ty,ps2+2)*14|0);R2(mc,hx,hy,3,2,'rgba(60,46,30,0.4)');R2(mc,hx+5,hy+4,3,2,'rgba(60,46,30,0.35)')}
  if(hs(tx,ty,ps2+3)>.93)R2(mc,x+5+(hs(tx,ty,ps2+4)*20|0),y+5+(hs(tx,ty,ps2+5)*20|0),5,1,'rgba(90,66,40,0.5)')}
 else if(!pureWater&&!_plainGround&&BM&&BM[ty*MW+tx]===6){/* ruinas: grava fina y grietas, sin rodadas ni manchitas */
  for(let k=0;k<6;k++)R2(mc,x+(hs(tx,ty,k+620)*29|0),y+(hs(tx,ty,k+630)*29|0),2,2,k%3?'#7a6850':'#8a8174');
  if(hs(tx,ty,640)>.55){const gx=x+4+(hs(tx,ty,641)*18|0),gy=y+5+(hs(tx,ty,642)*18|0);R2(mc,gx,gy,7,1,'rgba(40,32,22,.55)');R2(mc,gx+5,gy+1,1,4,'rgba(40,32,22,.45)')}}
 else if(!pureWater&&!_plainGround&&(g||soil==='dirt')){/* sendero de tierra (la Zona radiactiva tiene su propio detalle, sin rodadas): rodadas, piedritas y borde más oscuro */
  for(let k=0;k<9;k++)R2(mc,x+(hs(tx,ty,k)*30|0),y+(hs(tx,ty,k+20)*30|0),2,2,k%2?'#5a4a36':'#7a6850');
  /* rodadas EN LA DIRECCIÓN del sendero (antes siempre verticales:
     en un tramo horizontal salían rayas cruzadas con textura rara) */
  const _ph=(M[ty][tx-1]===1||M[ty][tx+1]===1),_pv=(M[ty-1]&&M[ty-1][tx]===1)||(M[ty+1]&&M[ty+1][tx]===1);
  /* Rodadas onduladas con huecos (auditoría fillRect 2026-12-16):
     antes eran líneas rectas de tile entero y el sendero se leía
     como rectángulos con esquinas cuadradas. */
  mc.save();mc.lineCap='round';
  for(const _off of[9,23]){
   mc.strokeStyle='rgba(90,74,54,0.42)';mc.lineWidth=2.4;mc.beginPath();
   for(let _s=0;_s<=32;_s+=4){
    const _w=(vnoise(((_ph&&!_pv)?x+_s:y+_s)/26,_off,6310)-.5)*5;
    const _px=(_ph&&!_pv)?x+_s:x+_off+_w,_py=(_ph&&!_pv)?y+_off+_w:y+_s;
    if(_s===0)mc.moveTo(_px,_py);else mc.lineTo(_px,_py);
   }
   mc.stroke();
  }
  mc.restore();
  if(hs(tx,ty,14)>.6)R2(mc,x+6+(hs(tx,ty,15)*20|0),y+6+(hs(tx,ty,16)*20|0),2,2,'#8a7a68');
  if(g){/* Fase 1: la hierba invade los bordes del sendero (transición suave) */
   if(M[ty][tx-1]===0)for(let k=0;k<3;k++)R2(mc,x+1,y+3+(hs(tx,ty,k+980)*24|0),2,3,'#445c30');
   if(M[ty][tx+1]===0)for(let k=0;k<3;k++)R2(mc,x+29,y+3+(hs(tx,ty,k+983)*24|0),2,3,'#445c30');
   if(M[ty-1]&&M[ty-1][tx]===0)for(let k=0;k<3;k++)R2(mc,x+3+(hs(tx,ty,k+986)*24|0),y+1,3,2,'#445c30');
   if(M[ty+1]&&M[ty+1][tx]===0)for(let k=0;k<3;k++)R2(mc,x+3+(hs(tx,ty,k+989)*24|0),y+29,3,2,'#445c30')}}
 if(!_plainGround&&t===6){R2(mc,x+8,y+24,16,3,'rgba(0,0,0,.25)');disc(mc,x+12,y+20,8,'#1f3520');disc(mc,x+20,y+18,7,'#2c4a28');disc(mc,x+16,y+14,6,'#3a5a30');disc(mc,x+13,y+12,4,'#4a6a3a')}
 if(!_plainGround&&t===7){const palF=['#f0f0f0','#d9b13b','#e87aa0'],fc=palF[Math.min(2,(vnoise(tx/11,ty/11,4718)*3)|0)];
  for(let k=0;k<3;k++){const fx=x+4+(hs(tx,ty,k+40)*24|0),fy=y+4+(hs(tx,ty,k+60)*24|0);R2(mc,fx+1,fy+3,1,3,'#2c4a28');R2(mc,fx,fy,3,3,k===2?'#f0f0f0':fc);R2(mc,fx,fy,1,1,'#fff3b0')}}
 if(t===12&&BM&&BM[ty*MW+tx]===6&&paintRuinStones(tx,ty,x,y,false)){/* baldosa de ruinas: piedras por codigo */}
 else if(t===12){/* losa de piedra agrietada: base del suelo donde está
   (asfalto en la calle, hormigón en la acera) + losas grises */
  R2(mc,x,y,T,T,soil==='asphalt'?'#3a3a3e':soil==='concrete'?'#8a8a82':'#6b5a42');
  R2(mc,x+3,y+3,12,12,'#7a7a72');R2(mc,x+17,y+3,12,12,'#6a6a62');R2(mc,x+3,y+17,12,12,'#74746c');R2(mc,x+17,y+17,12,12,'#7a7a72');
  R2(mc,x+3,y+3,12,2,'#8a8a82');R2(mc,x+17,y+3,12,2,'#8a8a82');R2(mc,x+3,y+17,12,2,'#8a8a82');R2(mc,x+17,y+17,12,2,'#8a8a82');
  let px=x+8+((hs(tx,ty,1)*16)|0),py=y+4;for(let k=0;k<3;k++){const nx=px+(((hs(tx,ty,k+5)*10)|0)-5),ny=py+8;R2(mc,Math.min(px,nx),py,Math.abs(nx-px)+2,2,'#3a3a34');R2(mc,nx,py,2,8,'#3a3a34');px=nx;py=ny}
  if(hs(tx,ty,21)>.6)R2(mc,x+22,y+22,3,3,'#5a6a3a')}
 if(t===13){for(let k=0;k<8;k++)R2(mc,x+(hs(tx,ty,k)*30|0),y+(hs(tx,ty,k+30)*30|0),2,2,k%2?'#5a4a36':'#7a6850');R2(mc,x+10,y+12,8,4,'rgba(70,56,40,0.4)')}
 if(t===58){/* huerto: tierra oscura con surcos y hileras de cultivos
   (lechuga, tomate o zanahoria, según la baldosa) */
  R2(mc,x,y,T,T,'#5a4028');
  for(let k=0;k<3;k++)R2(mc,x,y+6+k*9,32,2,'#4a3018');
  const crop=(hs(tx,ty,220)*3)|0;
  for(let k=0;k<4;k++){
   const cx2=x+4+((hs(tx,ty,221+k)*24)|0),cy2=y+3+k*7+((hs(tx,ty,225+k)*3)|0);
   if(crop===0){disc(mc,cx2,cy2,3,'#3a6a30');disc(mc,cx2+2,cy2-1,2,'#4a7a38')}
   else if(crop===1){disc(mc,cx2,cy2,3,'#2c5a28');R2(mc,cx2-1,cy2-1,2,2,'#c02828');R2(mc,cx2+2,cy2+1,2,2,'#e8503a')}
   else{R2(mc,cx2,cy2-3,2,4,'#4a7a38');R2(mc,cx2-1,cy2+1,3,2,'#e8742c')}
  }
  if(hs(tx,ty,229)>.7)R2(mc,x+8+((hs(tx,ty,230)*16)|0),y+8+((hs(tx,ty,231)*16)|0),2,2,'#7a5a3a')}
 if(t===59){/* tierra arada: surcos paralelos con terrones */
  R2(mc,x,y,T,T,'#6b4a2a');
  for(let k=0;k<4;k++)R2(mc,x,y+4+k*8,32,3,'#4a3018');
  for(let k=0;k<4;k++)R2(mc,x,y+7+k*8,32,1,'#8a6a42');
  for(let k=0;k<5;k++)R2(mc,x+((hs(tx,ty,232+k)*28)|0),y+4+((hs(tx,ty,237+k)*24)|0),2,2,'#4a3018')}
 if(t===16){
  if(BM&&BM[ty*MW+tx]===6&&paintRuinStones(tx,ty,x,y,true)){/* escombro de ruinas: piedras chicas y tierrita */}
  else if(BM&&BM[ty*MW+tx]===6){/* escombro en RUINAS: piedritas pequeñas
     y pocas en tonos tierra/gris cálido (los
     discos grises grandes se leían como manchitas feas) */
   for(let k=0;k<8;k++)R2(mc,x+(hs(tx,ty,k+700)*29|0),y+(hs(tx,ty,k+710)*29|0),2,2,k%2?'#5a4a36':'#7a6850');
   const _np=3+((hs(tx,ty,720)*3)|0); /* 3-5 piedritas por tile */
   for(let k=0;k<_np;k++){
    const px=x+3+(hs(tx,ty,k+730)*24|0),py=y+3+(hs(tx,ty,k+740)*24|0);
    R2(mc,px,py+2,4,1,'rgba(40,32,22,.45)'); /* sombrita */
    R2(mc,px,py,4,3,['#8a7a68','#97836a','#7d6f5e'][k%3]);
    R2(mc,px+1,py,2,1,'#b3a189'); /* brillo arriba */
   }
  }else{/* escombro de ciudad/asfalto: montones grises de siempre */
   R2(mc,x,y,T,T,soil==='asphalt'?'#3a3a3e':soil==='concrete'?'#8a8a82':'#6b5a42');disc(mc,x+10,y+12,5,'#5a5a5a');disc(mc,x+22,y+20,6,'#4a4a4a');disc(mc,x+18,y+8,4,'#6a6a6a');R2(mc,x+6,y+24,8,3,'#7a7a7a');R2(mc,x+14,y+26,3,2,'#8a8a8a');R2(mc,x+26,y+14,2,2,'#6a6a6a')}
 }
 if(t===11){/* asfalto: gris oscuro con UNA sola línea central amarilla
   discontinua, PARALELA a la calle. La orientación sale de la
   longitud de la racha de calzada en cada eje (una calle horizontal
   tiene una racha horizontal larga y una vertical de solo 2-3 tiles,
   su ancho; en un cruce ambas son largas y NO hay línea). La línea
   va en el centro de la calle: si la calle tiene 2 de ancho, la
   dibuja solo la fila/columna superior/izquierda, EXACTAMENTE en el
   borde entre las dos (y+31 / x+31); si tiene 3, la dibuja la fila/
   columna central, en su propio centro. Nunca una raya por baldosa. */
  R2(mc,x,y,T,T,'#3a3a3e');for(let k=0;k<6;k++)R2(mc,x+(hs(tx,ty,k)*30|0),y+(hs(tx,ty,k+30)*30|0),2,2,k%2?'#2a2a2e':'#4a4a4e');
  const o=streetOrient(tx,ty);
  if(o==='H'){
   const w=roadRun(tx,ty)[1]; /* ancho de la calle */
   const top=!isRoadT(M[ty-1]&&M[ty-1][tx]),mid=isRoadT(M[ty-1]&&M[ty-1][tx])&&isRoadT(M[ty+1]&&M[ty+1][tx]);
   const second=isRoadT(M[ty-1]&&M[ty-1][tx])&&!isRoadT(M[ty-2]&&M[ty-2][tx])&&isRoadT(M[ty+1]&&M[ty+1][tx]);
   if(w===2&&top)R2(mc,x+7,y+31,18,2,'#d9b13b');
   else if(w===3&&mid)R2(mc,x+7,y+15,18,2,'#d9b13b');
   else if(w===1)R2(mc,x+7,y+15,18,2,'#d9b13b');
   else if(w===4&&second)R2(mc,x+7,y+31,18,2,'#d9b13b'); /* 2ª fila: centro de la calle de 4 */
  }else if(o==='V'){
   const w=roadRun(tx,ty)[0]; /* ancho de la calle */
   const left=!isRoadT(M[ty][tx-1]),mid=isRoadT(M[ty][tx-1])&&isRoadT(M[ty][tx+1]);
   const second=isRoadT(M[ty][tx-1])&&!isRoadT(M[ty][tx-2])&&isRoadT(M[ty][tx+1]);
   if(w===2&&left)R2(mc,x+31,y+7,2,18,'#d9b13b');
   else if(w===3&&mid)R2(mc,x+15,y+7,2,18,'#d9b13b');
   else if(w===1)R2(mc,x+15,y+7,2,18,'#d9b13b');
   else if(w===4&&second)R2(mc,x+31,y+7,2,18,'#d9b13b'); /* 2ª columna: centro de la calle de 4 */
  }
  if(hs(tx,ty,44)>.7)R2(mc,x+6+(hs(tx,ty,45)*20|0),y+6+(hs(tx,ty,46)*20|0),4,2,'#2a2a2e')
  if(!o){/* cruce: paso de cebra (rayas blancas; sin línea amarilla). */
   const r2=roadRun(tx,ty);if(r2[0]>4&&r2[1]>4){for(let k=0;k<3;k++)R2(mc,x+5+k*11,y+3,5,26,'rgba(230,230,220,0.7)')}}}
 if(soil==='asphalt'&&t!==11){/* coche/furgoneta: el asfalto de debajo
   lleva las mismas motas que la calle (sin línea central: el
   vehículo la tapa y no se pinta raya bajo un coche). */
  for(let k=0;k<6;k++)R2(mc,x+(hs(tx,ty,k)*30|0),y+(hs(tx,ty,k+30)*30|0),2,2,k%2?'#2a2a2e':'#4a4a4e')}
 if(t===32||(soil==='sand'&&t!==13&&t!==1)){ /* el sendero (1) NO se tapa con arena: quedaba un parche claro con rayas en el desierto/playa *//* arena de desierto: dorada con dunas (manchas suaves) y guijarros.
   También es el suelo del cactus (33) y de la tierra (13): la rama
   t===13 pinta después su parche de tierra encima, por eso se
   excluye aquí (si no, la arena taparía el parche). */
  /* Sin lunares: fuera las elipses de duna por tile, los guijarros
     repetidos y los rizos de viento. El tono lo pone entero la base
     continua de drySoilRGBAt (crestas anchas + grano fino). Solo
     dejo una piedrita ocasional y muy sutil en el desierto. */
  if(BM&&BM[ty*MW+tx]===1&&hs(tx,ty,47)>.88)R2(mc,x+6+(hs(tx,ty,48)*20|0),y+6+(hs(tx,ty,49)*20|0),3,2,'rgba(168,144,96,.55)')}
 /* Agua ácida por INFLUENCIA CONTINUA, no por tile BM (2026-12-15):
    antes el tile de río/lago/poza dentro de BM7 se pintaba verde
    ácido entero y el de al lado azul: cuadrado ácido con borde recto
    en medio del agua. Ahora el color se mezcla según radInfAt en
    celdas de 4 px: el ácido entra en degradado curvo, igual que el
    velo radial de paintAcidWater, y ningún tile manda solo. */
 const _acidMix=(baseHex,acidHex)=>{
  if(MAPN<=600)return baseHex;
  const inf=radInfAt(tx,ty);if(inf<.03)return baseHex;
  const f=_brushSmooth((inf-.03)/.30);
  if(f>=.99)return acidHex;
  return _lerpHex(baseHex,acidHex,f)};
 if(t===37){/* río: agua azul viva que se vuelve ácida en degradado */
  /* sin relleno por tile: la forma del río y el ácido continuo mandan (sin rectángulos ni triángulos azules) */for(let k=0;k<4;k++)R2(mc,x+4+(hs(tx,ty,k+50)*24|0),y+4+(hs(tx,ty,k+60)*24|0),5,2,radInfAt(tx,ty)>.08?'rgba(214,244,130,0.55)':'rgba(120,180,220,0.5)')}
 if(t===39){/* cascada: base de agua del río */
  /* cascada sin cuadrado azul de base: solo chorros sobre el agua */for(let k=0;k<3;k++)R2(mc,x+4+(hs(tx,ty,k+50)*24|0),y+4+(hs(tx,ty,k+60)*24|0),5,2,radInfAt(tx,ty)>.08?'rgba(214,244,130,0.55)':'rgba(120,180,220,0.5)')}
 if(t===40||t===100){/* agua de pantano morada (ácida en degradado si cruza BM7) */
  for(let k=0;k<4;k++)R2(mc,x+4+(hs(tx,ty,k+50)*24|0),y+4+(hs(tx,ty,k+60)*24|0),4,3,k%2?'rgba(140,100,180,0.5)':'rgba(80,50,110,0.5)');
  if(hs(tx,ty,47)>.5)R2(mc,x+8+(hs(tx,ty,48)*16|0),y+8+(hs(tx,ty,49)*16|0),2,2,'#c0a0e0')}
 if(t===41||(soil==='swamp'&&t!==40&&t!==100&&t!==1)){ /* el sendero (1) tampoco se tapa con suelo de pantano *//* suelo de pantano: verde oscuro con morado, hongos y raíces.
   También es el suelo del árbol de pantano (42). */
  for(let k=0;k<3;k++){mc.fillStyle=k%2?'rgba(110,82,130,0.22)':'rgba(62,74,46,0.27)';mc.beginPath();mc.ellipse(x+4+(hs(tx,ty,k+90)*24|0),y+4+(hs(tx,ty,k+95)*24|0),5.5,3.2,hs(tx,ty,k+97)*2,0,6.283);mc.fill()} /* manchas suaves, no rectángulos */
  if(hs(tx,ty,47)>.5){const mx2=x+8+(hs(tx,ty,48)*16|0),my2=y+8+(hs(tx,ty,49)*16|0);R2(mc,mx2,my2+2,1,3,'#e8e0d0');R2(mc,mx2-1,my2,4,2,'#b06ac0');R2(mc,mx2,my2,1,1,'#f0f0f0')}
  if(hs(tx,ty,51)>.6)R2(mc,x+4+(hs(tx,ty,52)*24|0),y+10+(hs(tx,ty,53)*12|0),8,2,'#2a2a20');
  if(tallPatch(tx,ty)>.52){/* Fase 1: base de juncos (las cañas dinámicas van en el renderer) */
   const rx2=x+6+(hs(tx,ty,995)*18|0),ry2=y+16+(hs(tx,ty,996)*10|0);disc(mc,rx2,ry2,5,'rgba(20,26,16,0.5)');for(let k=0;k<3;k++)R2(mc,rx2-2+k*2,ry2-5,1,5,'#4a5a30')}}
 if(t===44||soil==='concrete'){/* hormigón/acera: losas grises con juntas,
   alguna grieta, hierba que asoma por las juntas y manchas. También
   es el suelo de semáforos (34), contenedores (35) y edificios (36). */
  R2(mc,x,y,T,T,'#8a8a82');
  R2(mc,x,y,16,16,'#8f8f87');R2(mc,x+16,y,16,16,'#85857d');R2(mc,x,y+16,16,16,'#86867e');R2(mc,x+16,y+16,16,16,'#8a8a82');
  R2(mc,x+15,y,2,32,'#6a6a62');R2(mc,x,y+15,32,2,'#6a6a62');
  if(hs(tx,ty,54)>.6){let px=x+4+((hs(tx,ty,55)*24)|0),py=y+4;for(let k=0;k<2;k++){const nx=px+(((hs(tx,ty,56+k)*10)|0)-5),ny=py+10;R2(mc,Math.min(px,nx),py,Math.abs(nx-px)+2,1,'#5a5a54');px=nx;py=ny}}
  if(hs(tx,ty,57)>.75)R2(mc,x+6+(hs(tx,ty,58)*20|0),y+6+(hs(tx,ty,59)*20|0),2,3,'#4a6a3a');
  if(hs(tx,ty,60)>.8)R2(mc,x+8+(hs(tx,ty,61)*16|0),y+8+(hs(tx,ty,62)*16|0),3,2,'rgba(60,50,40,0.4)')
  if(hs(tx,ty,118)>.78){R2(mc,x+6+(hs(tx,ty,119)*20|0),y+6+(hs(tx,ty,120)*20|0),2,2,'#c8d8e8');R2(mc,x+10+(hs(tx,ty,121)*16|0),y+12+(hs(tx,ty,122)*12|0),2,1,'#d8e8f8')}}
 if(t===43){/* lago y arroyo: azul vivo; ácido en degradado continuo */
  for(let k=0;k<3;k++)R2(mc,x+6+(hs(tx,ty,k+50)*20|0),y+6+(hs(tx,ty,k+60)*20|0),3,2,radInfAt(tx,ty)>.08?'rgba(214,244,130,0.55)':'rgba(140,200,240,0.5)');
  if(hs(tx,ty,47)>.7)R2(mc,x+8+(hs(tx,ty,48)*16|0),y+8+(hs(tx,ty,49)*16|0),2,2,'#c0e0f0')}
 if(t===38){/* puente: agua del río/arroyo debajo + tablones de madera.
   Si el agua vecina corre este-oeste, el puente cruza norte-sur. */
  const overLake=(M[ty][tx-1]===43||M[ty][tx+1]===43||(M[ty-1]&&M[ty-1][tx]===43)||(M[ty+1]&&M[ty+1][tx]===43));
  R2(mc,x,y,T,T,_acidMix(overLake?'#2a6fb4':'#2f7fc4','#7fc94e'));
  const hor=(M[ty][tx-1]===37||M[ty][tx-1]===43||M[ty][tx+1]===37||M[ty][tx+1]===43);
  if(hor){for(let k=0;k<4;k++)R2(mc,x+4+k*7,y+4,5,24,'#7a5a2a');
   R2(mc,x+4,y+4,28,2,'#5a4020');R2(mc,x+4,y+26,28,2,'#5a4020')}
  else{for(let k=0;k<4;k++)R2(mc,x+4,y+4+k*7,24,5,'#7a5a2a');
   R2(mc,x+4,y+4,2,28,'#5a4020');R2(mc,x+26,y+4,2,28,'#5a4020')}
 if(t===48){/* caminito de piedra: losas irregulares con juntas y musgo */
  R2(mc,x,y,T,T,'#9a8f7a');
  R2(mc,x+2,y+2,13,13,'#a89a86');R2(mc,x+17,y+2,13,13,'#8f8471');R2(mc,x+2,y+17,13,13,'#948a75');R2(mc,x+17,y+17,13,13,'#a89a86');
  R2(mc,x+15,y,2,32,'#6a6252');R2(mc,x,y+15,32,2,'#6a6252');
  if(hs(tx,ty,99)>.6)R2(mc,x+6+(hs(tx,ty,100)*20|0),y+6+(hs(tx,ty,101)*20|0),3,2,'#4a6a3a');
  if(hs(tx,ty,102)>.7){let px=x+4+((hs(tx,ty,103)*24)|0),py=y+4;for(let k=0;k<2;k++){const nx=px+(((hs(tx,ty,104+k)*10)|0)-5),ny=py+10;R2(mc,Math.min(px,nx),py,Math.abs(nx-px)+2,1,'#5a5244');px=nx;py=ny}}}
 if(t===49){/* baldosa de plaza: damero claro/oscuro desgastado */
  R2(mc,x,y,T,T,'#a89a80');
  for(let r=0;r<4;r++)for(let c=0;c<4;c++)if((r+c)%2===0)R2(mc,x+c*8,y+r*8,8,8,'#968a72');
  R2(mc,x,y,32,1,'#7a705c');R2(mc,x,y+31,32,1,'#7a705c');
  if(hs(tx,ty,105)>.65)R2(mc,x+6+(hs(tx,ty,106)*20|0),y+6+(hs(tx,ty,107)*20|0),4,2,'rgba(60,50,40,0.35)')}
 if(t===50){/* baldosa agrietada: hormigón roto con grietas y hierba */
  R2(mc,x,y,T,T,'#7a7a72');
  R2(mc,x+2,y+2,14,14,'#83837b');R2(mc,x+16,y+2,14,14,'#74746c');R2(mc,x+2,y+16,14,14,'#7a7a72');R2(mc,x+16,y+16,14,14,'#6a6a62');
  let px=x+5+((hs(tx,ty,108)*22)|0),py=y+2;for(let k=0;k<3;k++){const nx=px+(((hs(tx,ty,109+k)*12)|0)-6),ny=py+10;R2(mc,Math.min(px,nx),py,Math.abs(nx-px)+1,2,'#3a3a34');R2(mc,nx,py,2,10,'#3a3a34');px=nx;py=ny}
  if(hs(tx,ty,112)>.55)R2(mc,x+8+(hs(tx,ty,113)*16|0),y+8+(hs(tx,ty,114)*16|0),2,3,'#4a6a3a')}
 if(t===54){/* alcantarilla: rejilla oscura sobre asfalto u hormigón */
  R2(mc,x+6,y+6,20,20,'#2a2a2e');R2(mc,x+6,y+6,20,2,'#4a4a4e');
  for(let k=0;k<4;k++)R2(mc,x+8+k*5,y+8,2,16,'#4a4a4e');
  R2(mc,x+6,y+6,2,20,'#4a4a4e');R2(mc,x+24,y+6,2,20,'#4a4a4e')}
 if(t===55){/* charco: agua estancada con reflejo y borde oscuro */
  R2(mc,x+4,y+8,24,16,'#3a4a5a');R2(mc,x+6,y+10,20,3,'#5a7a9a');R2(mc,x+8,y+18,12,2,'#2a3a4a');
  R2(mc,x+4,y+8,24,2,'#6a8aaa');if(hs(tx,ty,115)>.5)R2(mc,x+10+(hs(tx,ty,116)*12|0),y+12,4,1,'rgba(220,230,240,0.6)')}}
 if(!inCave&&![37,38,39,40,43,90,91,92,93,94,95,96,97,100].includes(t)){
  /* Tierrita de escalera de cueva (solo pruebas):
     mini-zona de ruinas irregular de UN solo tono suave, sin anillos.
     Antes eran 3 discos concentricos (74/54/36) de tonos distintos y se
     veia una diana perfecta. Ahora: suelo continuo de tierra de ruinas
     (drySoilRGBAt 'dirt', el mismo metodo continuo del resto del
     terreno) mezclado con una mascara de borde irregular por entrada:
     radio base, aplastado y armonicos salen del hash de la escalera,
     asi cada entrada tiene forma y tamano distintos, con pluma suave
     que se funde con el bioma. Horneado en el chunk: coste cero por
     fotograma y aplica tambien a partidas viejas (es pintura, no se
     guarda en la partida). */
  let _ld=null;for(let _j=-4;_j<=4&&!_ld;_j++)for(let _i=-4;_i<=4;_i++)if(M[ty+_j]&&M[ty+_j][tx+_i]===98){_ld=[tx+_i,ty+_j];break}
  if(_ld){const _lx=_ld[0],_ly=_ld[1],_cx=_lx*T+16,_cy=_ly*T+16;
   const _R0=50+hs(_lx,_ly,7101)*28,_sq=.76+hs(_lx,_ly,7102)*.3;
   const _p2=hs(_lx,_ly,7103)*6.283,_p3=hs(_lx,_ly,7104)*6.283,_p5=hs(_lx,_ly,7105)*6.283,_ns=7106+((_lx*31+_ly*17)%97);
   for(let _gy=0;_gy<T;_gy+=4)for(let _gx=0;_gx<T;_gx+=4){
    const _px=x+_gx+2,_py=y+_gy+2,_dx=_px-_cx,_dy=(_py-_cy)/_sq,_d=Math.hypot(_dx,_dy);
    if(_d>_R0*1.5)continue;
    const _ang=Math.atan2(_dy,_dx);
    const _edge=_R0*(1+.16*Math.sin(2*_ang+_p2)+.11*Math.sin(3*_ang+_p3)+.06*Math.sin(5*_ang+_p5)+(vnoise(_px/46,_py/46,_ns)-.5)*.16);
    let _a=(_edge*1.06-_d)/(_edge*.48);if(_a<=0)continue;if(_a>1)_a=1;_a=_a*_a*(3-2*_a)*.92;
    const _c=drySoilRGBAt(_px,_py,'dirt');
    mc.fillStyle='rgba('+_c[0]+','+_c[1]+','+_c[2]+','+_a.toFixed(3)+')';
    mc.fillRect(x+_gx,y+_gy,4,4);
    const _h=hs(_px>>2,_py>>2,7200);
    if(_a>.25&&_h>.87)R2(mc,x+_gx+(_h*3|0),y+_gy+((_h*7)%3|0),2,2,_h>.94?'rgba(140,116,84,0.5)':'rgba(60,46,30,0.5)');/* moteado/piedritas */
    else if(_a>.06&&_a<.55&&_h>.9)R2(mc,x+_gx+1,y+_gy,1,3,'rgba(110,125,70,0.55)');/* hierbitas en el borde, rompen la forma */
   }}}
 if((t===127||t===128)&&!_plainGround){/* grava y tierra seca radiactiva: piedritas, grietas y manchas secas */
  for(let k=0;k<8;k++)R2(mc,x+(hsU(tx,ty,k+6260)*29|0),y+(hsU(tx,ty,k+6270)*29|0),2,2,k%3?'#6e5f3a':'#9a8a58');
  if(hsU(tx,ty,6280)>.45){const cx3=x+4+(hsU(tx,ty,6281)*18|0),cy3=y+5+(hsU(tx,ty,6282)*20|0);
   R2(mc,cx3,cy3,7,1,'rgba(46,38,22,.55)');R2(mc,cx3+5,cy3+1,3,1,'rgba(46,38,22,.45)')}
  if(hsU(tx,ty,6285)>.62){mc.fillStyle='rgba(168,184,58,.16)';mc.beginPath();
   mc.ellipse(x+8+(hsU(tx,ty,6286)*16|0),y+8+(hsU(tx,ty,6287)*16|0),6,3.6,hsU(tx,ty,6288)*2,0,6.29);mc.fill()}
  if(hsU(tx,ty,6290)>.82)R2(mc,x+6+(hsU(tx,ty,6291)*18|0),y+10+(hsU(tx,ty,6292)*12|0),4,2,'#5d564c');
  /* briznas secas horneadas: hierba quemada, no verde sano */
  for(let k=0;k<3;k++){if(hsU(tx,ty,6295+k)>.55){const bx=x+4+(hsU(tx,ty,6298+k)*24|0),by=y+8+(hsU(tx,ty,6301+k)*20|0);
   R2(mc,bx,by-4,1,4,k%2?'#b8a85e':'#8a8a4a');R2(mc,bx+2,by-3,1,3,'#a89858')}}}
 if(!pureWater)paintGroundBlend(tx,ty); /* franja dentada y manchas de transicion del suelo normal */
 if(typeof floorUnder!=='undefined'&&floorUnder[tx+','+ty])drawFloorPiece(tx,ty,floorUnder[tx+','+ty]);
}
/* Pinta el objeto de un tile (árbol, edificio, caja, coche...). */
/* --- ÁRBOLES ALTOS (ningún árbol
   pequeñito) --- 15 especies de 90-115 px (2-3x el tamaño anterior),
   repartidas por bioma según dónde vive cada una en la realidad:
   pradera roble/jacarandá/álamo, bosque roble/pino/abedul, jungla
   ceiba/caoba/bambú/palmera, pantano ciprés/manglar/sauce, desierto
   saguaro/mezquite/datilera, playa palmera/manglar/datilera y ribera
   sauce/álamo/ciprés. La especie sale del bioma (BM) y de hs(tx,ty),
   sin rnd: el dibujo es estable entre repintados. Solo cambia el
   dibujo: el tronco sigue bloqueando igual (sol) y la copa no tapa
   entidades (se dibujan después). */
function nearWaterTile(tx,ty){for(let j=ty-2;j<=ty+2;j++)for(let i=tx-2;i<=tx+2;i++){const t=M[j]&&M[j][i];if(t===37||t===39||t===43||t===40||t===100)return true}return false}
function treeSpecies(t,tx,ty){
 if(typeof inTestZone!=='undefined'&&inTestZone&&testTreeSpecies[tx+','+ty])return testTreeSpecies[tx+','+ty];
 const bm=BM[ty*MW+tx],h=hs(tx,ty,730);
 if(t===21)return bm===1?'datilera':'palmera';
 if(t===23)return 'pino';
 if(t===31)return 'bambu';
 if(t===33)return 'saguaro';
 if(t===100)return 'manglar'; /* solo en agua somera de poza (2026-12-09) */
 if(t===42)return h<.55?'cipres':'sauce'; /* en tierra de pantano ya NO sale manglar */
 if(t===22){
  if(bm===3)return h<.5?'ceiba':'caoba';
  if(bm===1)return 'mezquite';
  if(bm===5)return h<.5?'jacaranda':'cipres'; /* pantano: morados solo aquí */
  if(nearWaterTile(tx,ty))return h<.5?'sauce':'alamo';
  if(bm===4)return h<.6?'roble':'abedul';
  return h<.5?'roble':'alamo'}
 return 'roble'}

/* Aspectos nuevos de sauce y arbol seco (2026-12-25): 4 de cada uno,
   repartidos al azar estable por hash en los biomas donde ya salian,
   con pesos por bioma para dar variedad sin que un aspecto domine.
   Solo cambia el dibujo: treeSpecies sigue diciendo 'sauce' y el seco
   sigue siendo el tile 107, asi que tala, sacudir, fruta y colision
   quedan exactamente como estaban. */
function treeVariant(sp,tx,ty){
 const bm=BM?BM[ty*MW+tx]:0;
 if(sp==='sauce'){
  const pool=bm===5?[3,3,2,4,1]:bm===4?[2,2,4,1,3]:bm===2?[1,4,4,2,3]:bm===3?[2,3,3,4,1]:[1,1,4,2,3];
  return 'sauce'+pool[Math.min(pool.length-1,Math.floor(hs(tx,ty,732)*pool.length))]}
 if(sp==='seco'){
  const pool=bm===7?[4,4,2,1,3]:bm===6?[1,1,3,2,4]:[1,2,3,4];
  return 'seco'+pool[Math.min(pool.length-1,Math.floor(hs(tx,ty,733)*pool.length))]}
 return sp}
function drawTreeTall(tx,ty,sp){
 const x=tx*T,y=ty*T,cx=x+16,gy=y+32;
 const blob=(bx,by,r,f)=>{disc(mc,bx,by,r,f);disc(mc,bx-r*.6,by+r*.2,r*.55,f);disc(mc,bx+r*.6,by+r*.15,r*.5,f);disc(mc,bx,by-r*.5,r*.6,f)};
 const trk=(top,w,col,dark)=>{R2(mc,cx-w/2,top,w,gy-top,col);R2(mc,cx-w/2,top,2,gy-top,dark)};
 /* la sombra la pinta el trozo del mapa (suelo), no el sprite */
 if(sp==='roble'){trk(gy-58,9,'#5a3a1a','#3f2810');R2(mc,cx-15,gy-54,12,4,'#5a3a1a');R2(mc,cx+3,gy-58,12,4,'#5a3a1a');
  blob(cx,gy-76,25,'#24501e');blob(cx-13,gy-64,15,'#2a5a22');blob(cx+14,gy-66,14,'#2a5a22');blob(cx,gy-86,14,'#356e2a');disc(mc,cx-6,gy-82,5,'#47823a')}
 else if(sp==='pino'){trk(gy-28,6,'#4a2f16','#33200e');
  const tiers=[[gy-52,30],[gy-74,24],[gy-92,19],[gy-106,14]];
  for(const [yy,r] of tiers){for(let d=0;d<r;d++){const w=2+((d/r)*r*1.15)|0;R2(mc,cx-w/2,yy+d,w,1,d%5?'#1e4620':'#27592a')}}}
 else if(sp==='palmera'){for(let i=0;i<13;i++)R2(mc,cx-3+i*.9,gy-6-i*7,6,7,i%2?'#7a5a34':'#6a4a2a');
  const tx2=cx+8,ty2=gy-92;disc(mc,tx2,ty2,4,'#6a4a2a');
  for(const [dx,dy] of [[-30,-8],[-24,-16],[-8,-20],[10,-19],[24,-13],[30,-4],[18,2],[-18,3]]){for(let s=0;s<=10;s++){const u=s/10;R2(mc,tx2+dx*u,ty2+dy*u+u*u*10,3,2,'#2f7a2a')}}
  disc(mc,tx2-3,ty2+3,3,'#8a6a34');disc(mc,tx2+3,ty2+4,3,'#8a6a34')}
 else if(sp==='datilera'){for(let i=0;i<13;i++)R2(mc,cx-5,gy-7-i*7,10,7,i%2?'#8a6a44':'#7a5a38');
  const ty2=gy-98;
  for(const [dx,dy] of [[-28,-6],[-22,-15],[-8,-19],[8,-19],[22,-14],[28,-5],[16,3],[-16,4]]){for(let s=0;s<=10;s++){const u=s/10;R2(mc,cx+dx*u,ty2+dy*u+u*u*9,3,2,'#b83a1e')}} /* datilera: copa roja, sin verde  */
  disc(mc,cx-5,ty2+5,4,'#d88a2a');disc(mc,cx+5,ty2+5,4,'#d88a2a');disc(mc,cx-5,ty2+8,3,'#e89a3a');disc(mc,cx+5,ty2+8,3,'#e89a3a')}
 else if(sp.startsWith('sauce')){trk(gy-52,9,'#5a4630','#3f3018');
  blob(cx,gy-72,24,'#3a6a2e');blob(cx,gy-84,16,'#47823a');
  for(let i=-4;i<=4;i++){const sx=cx+i*6;for(let s=0;s<26;s+=2)R2(mc,sx+(s%4?0:1),gy-72+s,2,3,s>20?'#548c42':'#3a6a2e')}}
 else if(sp==='ceiba'){R2(mc,cx-3,gy-84,7,84,'#6a5a44');R2(mc,cx-3,gy-84,2,84,'#4a3f2e');
  R2(mc,cx-14,gy-12,10,12,'#6a5a44');R2(mc,cx+4,gy-12,10,12,'#6a5a44');R2(mc,cx-2,gy-16,4,16,'#5a4c38');
  blob(cx,gy-96,29,'#1e4d1c');blob(cx-17,gy-86,16,'#276324');blob(cx+17,gy-88,15,'#276324');disc(mc,cx,gy-104,11,'#2f7a2a')}
 else if(sp==='caoba'){R2(mc,cx-3,gy-88,7,88,'#5a4030');R2(mc,cx-3,gy-88,2,88,'#3f2c20');
  R2(mc,cx-10,gy-14,7,14,'#5a4030');R2(mc,cx+4,gy-14,7,14,'#5a4030');
  blob(cx,gy-98,20,'#1f5222');blob(cx-12,gy-90,13,'#28662c');blob(cx+12,gy-92,12,'#28662c');disc(mc,cx,gy-106,9,'#337a36')}
 else if(sp==='abedul'){R2(mc,cx-3,gy-78,6,78,'#e8e2d4');R2(mc,cx-3,gy-78,2,78,'#b8b0a0');
  for(let i=0;i<7;i++)R2(mc,cx-2,gy-70+i*10,4,2,'#3a3630');
  blob(cx,gy-92,17,'#5a8c3a');blob(cx-10,gy-80,11,'#6a9c48');blob(cx+11,gy-82,10,'#6a9c48');disc(mc,cx,gy-100,8,'#7cb054')}
 else if(sp==='cipres'){R2(mc,cx-4,gy-66,8,66,'#4f4234');R2(mc,cx-4,gy-66,2,66,'#362c20');
  R2(mc,cx-12,gy-8,8,8,'#4f4234');R2(mc,cx+4,gy-8,8,8,'#4f4234');
  blob(cx,gy-78,19,'#33512e');blob(cx,gy-90,12,'#3f6338');
  for(let i=-3;i<=3;i++){const sx=cx+i*6;for(let s=0;s<16;s+=2)R2(mc,sx,gy-74+s,2,3,'#7a8c6a')}}
 else if(sp==='manglar'){for(const dx of [-12,-5,3,11])R2(mc,cx+dx,gy-20,3,20,'#4a3826');
  R2(mc,cx-14,gy-24,28,5,'#4a3826');trk(gy-58,7,'#5a4630','#3f3018');R2(mc,cx-3,gy-24,7,4,'#5a4630');
  blob(cx,gy-74,20,'#2a5e2e');blob(cx-11,gy-66,12,'#337038');blob(cx+12,gy-68,11,'#337038');disc(mc,cx,gy-82,8,'#3f8040')}
 else if(sp==='saguaro'){R2(mc,cx-6,gy-96,12,96,'#2f7a3a');R2(mc,cx-6,gy-96,3,96,'#25662e');disc(mc,cx,gy-96,6,'#2f7a3a');
  for(let i=0;i<3;i++)R2(mc,cx-2+i*3,gy-90,1,84,'#3a8c46');
  R2(mc,cx-20,gy-64,15,7,'#2f7a3a');R2(mc,cx-20,gy-78,7,16,'#2f7a3a');disc(mc,cx-16,gy-78,4,'#2f7a3a');
  R2(mc,cx+5,gy-52,15,7,'#2f7a3a');R2(mc,cx+13,gy-68,7,18,'#2f7a3a');disc(mc,cx+16,gy-68,4,'#2f7a3a');
  disc(mc,cx,gy-100,3,'#e8d8a8')}
 else if(sp==='mezquite'){R2(mc,cx-4,gy-64,7,64,'#4a3420');R2(mc,cx-4,gy-64,2,64,'#332412');
  R2(mc,cx-18,gy-58,15,5,'#4a3420');R2(mc,cx+2,gy-62,18,5,'#4a3420');
  blob(cx,gy-76,24,'#4a6a34');blob(cx-14,gy-68,14,'#557a3c');blob(cx+15,gy-70,13,'#557a3c');disc(mc,cx,gy-84,10,'#648a46');
  for(let i=0;i<6;i++)R2(mc,cx-16+i*6,gy-64,2,6,'#8a7a3a')}
 else if(sp==='alamo'){trk(gy-68,6,'#6a5a48','#4a3f30');
  blob(cx,gy-86,14,'#3a7a30');blob(cx,gy-70,12,'#458c38');blob(cx,gy-100,10,'#529c42');disc(mc,cx-3,gy-92,4,'#6cb054')}
 else if(sp==='bambu'){for(const [dx,h] of [[-12,96],[-5,108],[2,100],[9,110],[15,92]]){
   R2(mc,cx+dx-2,gy-h,4,h,'#5a9c3a');R2(mc,cx+dx-2,gy-h,1,h,'#47822c');
   for(let s=12;s<h;s+=14)R2(mc,cx+dx-2,gy-s,4,2,'#3f7028');
   disc(mc,cx+dx,gy-h-2,6,'#4a9c3a');R2(mc,cx+dx-7,gy-h+6,5,2,'#5aac44');R2(mc,cx+dx+3,gy-h+10,5,2,'#5aac44')}}
 else if(sp==='jacaranda'){trk(gy-62,8,'#5a4634','#3f3018');
  R2(mc,cx-14,gy-58,11,4,'#5a4634');R2(mc,cx+3,gy-60,12,4,'#5a4634');
  blob(cx,gy-76,22,'#3a6a34');blob(cx-12,gy-68,13,'#457a3c');blob(cx+13,gy-70,12,'#457a3c');
  disc(mc,cx-9,gy-80,6,'#8a6ac8');disc(mc,cx+10,gy-74,5,'#9a7ad8')}
 else if(sp==='platano'){R2(mc,cx-3,gy-52,6,52,'#4a7a38');R2(mc,cx-3,gy-52,2,52,'#6a9a48');
  for(const [dx,dy] of [[-26,-14],[-18,-24],[-6,-28],[8,-27],[20,-20],[26,-10],[14,-2],[-14,-4]]){for(let s=0;s<=8;s++){const u=s/8;R2(mc,cx+dx*u,gy-52+dy*u+u*u*12,4,3,s%2?'#3a6a30':'#4a7a38')}}
  R2(mc,cx+4,gy-44,4,4,'#ffd166');R2(mc,cx+8,gy-41,4,4,'#e8b83a');R2(mc,cx+4,gy-38,4,4,'#ffd166');R2(mc,cx+8,gy-35,3,3,'#e8b83a')}
}
/* Orden de profundidad (Y-sort, 2026-11-30): los árboles ya no se
   hornean enteros en los trozos del mapa; cada especie se prerenderiza
   una vez como sprite y el render los dibuja entrelazados con las
   entidades por su Y base (la base del tronco). Así, quien está
   detrás del árbol queda oculto por la copa y quien está delante se
   ve sobre el tronco. En el trozo solo queda la sombra. */
const TREE_TILES=[21,22,23,30,31,33,42,100];
/* Árboles frutales: fruta fija por árbol (determinista por semilla).
   Comunes: manzana, pera, naranja, limón, mango, cereza, coco y plátano.
   Rara: fruta lunar. Se cosecha con E y vuelve según js/respawn.js. */
const FRUIT_COLOR={manzana:'#c8283c',pera:'#7ab648',naranja:'#e8742c',limon:'#e8d44d',mango:'#f0a832',cereza:'#a01830',coco:'#6b4a2a',platano:'#f0d84d',frutaLunar:'#b8c8ff'};
let fruitHarvested={};
/* Tiempos de vuelta de fruta/resina: tabla única en js/respawn.js. */
function fruitDropCount(tx,ty){const bm=BM?BM[ty*MW+tx]:0;const base=bm===3?4:3;return Math.min(5,base+Math.floor(Math.random()*2))}
/* Fruta por especie, no al azar: antes cualquier arbol con fruta
   sorteaba entre todas y un sauce podia dar cerezas, como si fuera
   jacaranda. Ahora cada especie da solo la suya; sauce, pino,
   cipres, mezquite, bambu, saguaro, manglar y datilera no dan
   fruta comestible al sacudir ni al talar. La naranja se queda sin
   arbol propio en el mapa, porque no hay naranjo entre mis especies. */
const FRUIT_BY_SPECIES={roble:'manzana',jacaranda:'cereza',alamo:'pera',abedul:'limon',
 ceiba:'mango',caoba:'cereza',palmera:'coco',platano:'platano'};
function fruitOf(tx,ty){
 if(typeof inTestZone!=='undefined'&&inTestZone&&testTreeSpecies[tx+','+ty])
  return FRUIT_BY_SPECIES[testTreeSpecies[tx+','+ty]]||null;
 const t=M[ty]&&M[ty][tx];
 if(t===30)return 'platano';
 if(t!==21&&t!==22&&t!==23&&t!==42)return null;
 if(BM&&BM[ty*MW+tx]===1)return null; /* sin frutales en el desierto */
 const f=FRUIT_BY_SPECIES[treeSpecies(t,tx,ty)];
 if(!f)return null; /* sauce, pino, cipres...: sin fruta ajena */
 if(t===21)return 'coco'; /* toda palmera da cocos al sacudirla */
 if(hs(tx,ty,991)>=0.16)return null;
 if(hs(tx,ty,997)<0.03&&hs(tx,ty,999)<0.25)return 'frutaLunar';
 return f;
}
function fruitTotalMin(){return (typeof survDay!=='undefined'?(survDay-1)*1440:0)+(typeof gameMin!=='undefined'?gameMin:0)}
function fruitReady(tx,ty){const f=fruitOf(tx,ty);if(!f)return false;const at=fruitHarvested[tx+','+ty];if(!respawnReadyAt(at))return false;/* solo si ya coseché y venció la cuenta pregunto por mi base: preguntarlo por cada árbol en cada fotograma me costaba milisegundos */if(at&&typeof insidePlayerBase==='function'&&insidePlayerBase(tx,ty))return false; /* fruta cosechada dentro de base cerrada no vuelve */return true}
/* RESINA:
   pino, ciprés, mezquite, álamo y abedul. Gotitas ámbar doradas/
   anaranjadas con brillo en el tronco, visibles solo con resina lista.
   Agitar (E) además de frutos: cae un montoncito ámbar al suelo que se
   recoge con E. Pino/ciprés dan x2; mezquite/álamo/abedul x1.
   Regenera según la tabla de js/respawn.js (1 día de juego). */
const RESIN_SPECIES={pino:2,cipres:2,mezquite:1,alamo:1,abedul:1};
let resinHarvested={};
function resinOf(tx,ty){const t=M[ty]&&M[ty][tx];if(!TREE_TILES.includes(t))return 0;const sp=treeSpecies(t,tx,ty);return RESIN_SPECIES[sp]||0}
function resinReady(tx,ty){if(!resinOf(tx,ty))return false;const at=resinHarvested[tx+','+ty];if(!respawnReadyAt(at))return false;if(at&&typeof insidePlayerBase==='function'&&insidePlayerBase(tx,ty))return false; /* resina cosechada dentro de base cerrada no vuelve */return true}
const treeSprites={};
let _noFlowers=false;
/* Árboles nuevos (2026-12-07, rama arboles-nuevos): 16 PNG transparentes
   estilo propio en assets/images/trees/. Si la imagen de la especie ya
   está cargada se dibuja en el sprite (cuadro 96x86 anclado abajo-centro
   en (80,160), como el dibujo actual, sin suavizado para que el pixel art
   quede nítido). Si todavía no cargó, se usa el drawTreeTall de siempre
   como respaldo: nunca queda un árbol en blanco. Al cargar cada imagen se
   vacía la caché treeSprites para que el siguiente cuadro ya use el PNG.
   Fase 1 optimización (2026-12-17, solo pruebas): las 18 imágenes van
   incrustadas en base64 porque desde file:// las sueltas contaminaban
   el canvas y la captura al guardar salía «SIN IMAGEN»; se redujeron
   al 30% (~195x225, aún más del doble del cuadro 96x86) y world.js
   bajó de 5,26 MB a ~0,77 MB sin diferencia visible en el sprite. */
const TREE_IMG_SRC={roble:'data:image/webp;base64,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',jacaranda:'data:image/webp;base64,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',alamo:'data:image/webp;base64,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',abedul:'data:image/webp;base64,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',pino:'data:image/webp;base64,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',palmera:'data:image/webp;base64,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',datilera:'data:image/webp;base64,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',cipres:'data:image/webp;base64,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',manglar:'data:image/webp;base64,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',ceiba:'data:image/webp;base64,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',caoba:'data:image/webp;base64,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',bambu:'data:image/webp;base64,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',platano:'data:image/webp;base64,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',mezquite:'data:image/webp;base64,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',saguaro:'data:image/webp;base64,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',sauce1:'data:image/webp;base64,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',sauce2:'data:image/webp;base64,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',sauce3:'data:image/webp;base64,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',sauce4:'data:image/webp;base64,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',seco1:'data:image/webp;base64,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',seco2:'data:image/webp;base64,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',seco3:'data:image/webp;base64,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',seco4:'data:image/webp;base64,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'}; /* sauces 1-4 y secos 1-4 nuevos */
const TREE_IMG={};
let _treeImgsLoaded=false;function loadTreeImgs(){if(_treeImgsLoaded||typeof Image==='undefined')return;_treeImgsLoaded=true;for(const k in TREE_IMG_SRC){const im=new Image();im.onload=()=>{for(const kk in treeSprites)delete treeSprites[kk]};im.src=TREE_IMG_SRC[k];TREE_IMG[k]=im}} /* diferido tras el menú (2026-12-15): no decodifica 18 árboles antes de ver el menú */
function treeSprite(sp,sinFlores){
 const key=sinFlores?sp+'_nf':sp;
 if(treeSprites[key])return treeSprites[key];
 const cv=document.createElement('canvas');cv.width=160;cv.height=176;
 const img=(TREE_IMG[sp]&&TREE_IMG[sp].complete&&TREE_IMG[sp].naturalWidth>0)?TREE_IMG[sp]:(sp.startsWith('seco')&&typeof SPRRU!=='undefined'&&sprRuReady('arbol_seco')?SPRRU.arbol_seco:TREE_IMG[sp]); /* seco: su aspecto; mientras carga, el de ruinas ya nuevo */
 if(img&&img.complete&&img.naturalWidth>0){
  const tc=cv.getContext('2d');tc.imageSmoothingEnabled=false;
  const s=Math.min(96/img.naturalWidth,86/img.naturalHeight);
  const dw=img.naturalWidth*s,dh=img.naturalHeight*s;
  tc.drawImage(img,80-dw/2,160-dh,dw,dh);
 }else{
  const prevMc=mc;mc=cv.getContext('2d');_noFlowers=!!sinFlores;
  try{drawTreeTall(2,4,sp)}finally{mc=prevMc;_noFlowers=false}
 }
 treeSprites[key]=cv;return cv}
const _treeOut=[],_treePool=[];
function collectTrees(cx,cy){
 _treeOut.length=0;
 if(inCave||!M)return _treeOut;
 const tx0=Math.max(0,Math.floor(cx/T)-2),tx1=Math.min(MW-1,Math.floor((cx+VW)/T)+2);
 const ty0=Math.max(0,Math.floor(cy/T)-1),ty1=Math.min(MH-1,Math.floor((cy+VH)/T)+4);
 /* El recorrido por filas ya entrega y creciente: no hace falta ordenar. */
 for(let ty=ty0;ty<=ty1;ty++)for(let tx=tx0;tx<=tx1;tx++){
  const t=M[ty][tx];if(!TREE_TILES.includes(t)&&t!==107)continue; /* 107: arbol seco de ruinas, sprite alto como los demas */
  let tr=_treePool[_treeOut.length];if(!tr){tr={x:0,y:0,tx:0,ty:0,sp:''};_treePool[_treeOut.length]=tr}
  tr.x=tx*T+16;tr.y=ty*T+32;tr.tx=tx;tr.ty=ty;tr.sp=t===107?treeVariant('seco',tx,ty):t===30?'platano':treeVariant(treeSpecies(t,tx,ty),tx,ty);
  _treeOut.push(tr)}
 return _treeOut}
function paintObject(tx,ty){const t=M[ty][tx],x=tx*T,y=ty*T;
 /* Sprites de ruinas que preparé (2026-12-17): reemplazan el dibujo por
    codigo de estos tiles; si aun no cargaron, cae al dibujo viejo. */
 const _ru={9:['barril',24,30,30],4:['caja_madera',30,28,30],10:['caja_metalica',30,26,30],17:['caja_carton',30,28,30],18:['caja_militar',30,26,30],101:['costal_cemento',30,24,30],102:['bolsa_ladrillos',28,28,30],103:['caneca',24,30,30],104:['caja_fuerte',28,30,30],105:['maletin',24,21,29] /* maletin girado a frontal y mas pequeno  */,108:['nota',26,20,28],25:['fragmento_muro',32,24,30],26:['columna',26,36,31],27:['estatua',28,40,31]}[t];
 if(_ru&&typeof drawSprRuFit==='function'&&sprRuReady(_ru[0])){mc.fillStyle='rgba(0,0,0,.22)';mc.beginPath();mc.ellipse(x+16,y+_ru[3]-1,_ru[1]*.42,3,0,0,6.3);mc.fill();if(drawSprRuFit(mc,_ru[0],x+16,y+_ru[3],_ru[1],_ru[2]))return}
 if(t===3){R2(mc,x+8,y+26,16,3,'rgba(0,0,0,.28)');R2(mc,x+13,y+18,6,11,'#4b3321');R2(mc,x+13,y+18,2,11,'#6a4a2a');disc(mc,x+16,y+12,12,'#1f3520');disc(mc,x+13,y+9,7,'#2c4a28');disc(mc,x+19,y+10,6,'#2c4a28');disc(mc,x+13,y+7,5,'#3a5a30');disc(mc,x+18,y+6,4,'#4a6a3a')}
 if(t===4){R2(mc,x+2,y+28,28,3,'rgba(0,0,0,.3)');R2(mc,x+2,y+6,28,22,'#7a5a2a');R2(mc,x+2,y+6,28,4,'#9a7a3a');R2(mc,x+2,y+6,3,22,'#a8804a');R2(mc,x+27,y+6,3,22,'#5a4020');R2(mc,x+2,y+14,28,2,'#5a4020');R2(mc,x+2,y+22,28,2,'#5a4020');R2(mc,x+6,y+10,2,2,'#2a2010');R2(mc,x+24,y+10,2,2,'#2a2010');R2(mc,x+6,y+24,2,2,'#2a2010');R2(mc,x+24,y+24,2,2,'#2a2010');R2(mc,x+2,y+26,28,3,'#1a1010')}
 if(t===5&&riverSourceRockSet.has(tx+','+ty)){/* roca de nacimiento: Y-sort en renderer */}
 else if(t===5){R2(mc,x+8,y+26,16,3,'rgba(0,0,0,.28)');disc(mc,x+16,y+20,10,'#5a5a5a');disc(mc,x+13,y+17,5,'#7a7a7a');disc(mc,x+20,y+23,4,'#4a4a4a');disc(mc,x+12,y+15,3,'#8a8a8a')}
 if(t===9){R2(mc,x+6,y+26,20,3,'rgba(0,0,0,.3)');R2(mc,x+8,y+6,16,20,'#a02020');R2(mc,x+8,y+6,4,20,'#c04040');R2(mc,x+20,y+6,4,20,'#701010');R2(mc,x+8,y+6,16,3,'#c04040');R2(mc,x+8,y+12,16,2,'#5a1010');R2(mc,x+8,y+20,16,2,'#5a1010');R2(mc,x+8,y+24,16,2,'#7a1010');R2(mc,x+12,y+9,2,2,'#e86060')}
 if(t===10){R2(mc,x+2,y+28,28,3,'rgba(0,0,0,.3)');R2(mc,x+2,y+6,28,22,'#5a6a7a');R2(mc,x+2,y+6,28,4,'#7a8a9a');R2(mc,x+2,y+6,3,22,'#8a9aaa');R2(mc,x+27,y+6,3,22,'#3a4a5a');R2(mc,x+6,y+12,20,8,'#3a4a5a');R2(mc,x+6,y+12,20,2,'#2a3a4a');R2(mc,x+2,y+26,28,3,'#2a2a2a');R2(mc,x+6,y+10,2,2,'#8a8a8a');R2(mc,x+24,y+10,2,2,'#8a8a8a');R2(mc,x+6,y+24,2,2,'#8a8a8a');R2(mc,x+24,y+24,2,2,'#8a8a8a');if(hs(tx,ty,33)>.6)R2(mc,x+12,y+16,6,4,'#7a4a2a')}
 if(t===17){R2(mc,x+2,y+26,28,3,'rgba(0,0,0,.3)');R2(mc,x+4,y+8,24,18,'#a8804a');R2(mc,x+4,y+8,24,3,'#c8a06a');R2(mc,x+4,y+8,3,18,'#c8a06a');R2(mc,x+14,y+8,4,18,'#8a6a3a');R2(mc,x+4,y+15,24,2,'#8a6a3a');R2(mc,x+8,y+12,8,5,'#8a6a3a');R2(mc,x+4,y+24,24,2,'#7a5a30')}
 if(t===18){R2(mc,x+2,y+28,28,3,'rgba(0,0,0,.3)');R2(mc,x+2,y+6,28,22,'#3a4a2a');R2(mc,x+2,y+6,28,4,'#5a6a3a');R2(mc,x+2,y+6,3,22,'#6a7a4a');R2(mc,x+27,y+6,3,22,'#2a3a1a');R2(mc,x+6,y+12,20,8,'#2a3a1a');R2(mc,x+6,y+12,20,2,'#1a2010');R2(mc,x+2,y+26,28,3,'#1a2010');R2(mc,x+12,y+14,4,4,'#d9b13b');R2(mc,x+10,y+14,8,1,'#d9b13b')}
 if(t===21||t===22||t===23||t===30||t===31||t===33||t===42||t===100){/* árbol: la sombra ya no se hornea en el trozo (quedaba cortada en los bordes del trozo y era igual para todas las especies); la dibuja el render según especie y hora, ver drawTreeShadows */}
 if(t===25){/* muro de piedra en ruinas: bloques grises, juntas oscuras, musgo */
  R2(mc,x+2,y+28,28,3,'rgba(0,0,0,.3)');R2(mc,x+2,y+6,28,24,'#7a7a72');R2(mc,x+2,y+6,28,3,'#9a9a92');R2(mc,x+2,y+6,3,24,'#8a8a82');R2(mc,x+27,y+6,3,24,'#5a5a54');
  for(let r=0;r<3;r++){R2(mc,x+2,y+12+r*6,28,1,'#4a4a44');R2(mc,x+2+((r%2)*14)+6,y+6+r*6,1,6,'#4a4a44')}
  if(hs(tx,ty,41)>.4){R2(mc,x+6,y+8,6,4,'#4a6a3a');R2(mc,x+20,y+14,5,3,'#4a6a3a')}
  if(hs(tx,ty,42)>.7)R2(mc,x+10,y+6,8,3,'#5a5a54')}
 if(t===26){/* columna rota: fuste estriado, capitel y parte superior quebrada */
  R2(mc,x+8,y+28,16,3,'rgba(0,0,0,.3)');R2(mc,x+9,y+24,14,4,'#8a8a82');R2(mc,x+10,y+10,12,14,'#7a7a72');R2(mc,x+10,y+10,12,2,'#9a9a92');R2(mc,x+12,y+10,2,14,'#8a8a82');R2(mc,x+18,y+10,2,14,'#5a5a54');
  R2(mc,x+9,y+7,14,3,'#9a9a92');R2(mc,x+11,y+4,10,3,'#8a8a82');
  if(hs(tx,ty,43)>.5)R2(mc,x+10,y+12,4,5,'#4a6a3a')}
 if(t===27){/* estatua de piedra sobre pedestal: figura con musgo */
  R2(mc,x+6,y+28,20,3,'rgba(0,0,0,.3)');R2(mc,x+9,y+22,14,6,'#8a8a82');R2(mc,x+10,y+20,12,2,'#9a9a92');
  R2(mc,x+13,y+8,6,12,'#7a7a72');R2(mc,x+13,y+8,2,12,'#9a9a92');R2(mc,x+18,y+8,2,12,'#5a5a54');
  R2(mc,x+12,y+2,8,6,'#7a7a72');R2(mc,x+12,y+2,8,2,'#9a9a92');R2(mc,x+14,y+4,2,2,'#4a4a44');
  R2(mc,x+13,y+12,6,3,'#4a6a3a');R2(mc,x+19,y+16,3,3,'#4a6a3a')}
 if(t===101){/* costal de cemento: saco gris con franja y polvo */
  R2(mc,x+5,y+27,22,3,'rgba(0,0,0,.3)');R2(mc,x+6,y+10,20,18,'#9a958a');R2(mc,x+6,y+10,20,3,'#b8b2a4');R2(mc,x+6,y+10,3,18,'#b0aa9c');R2(mc,x+23,y+10,3,18,'#7a756a');
  R2(mc,x+6,y+16,20,4,'#6e7a5a');R2(mc,x+10,y+17,12,2,'#efe0bd');R2(mc,x+9,y+7,14,4,'#8a857a');R2(mc,x+12,y+5,8,3,'#a39d90');
  R2(mc,x+8,y+24,4,2,'#c4beb0');R2(mc,x+19,y+25,5,2,'#c4beb0')}
 if(t===102){/* bolsa de ladrillos: saco abierto con ladrillos terracota */
  R2(mc,x+5,y+27,22,3,'rgba(0,0,0,.3)');R2(mc,x+6,y+13,20,15,'#8a6a44');R2(mc,x+6,y+13,20,3,'#a8845a');R2(mc,x+6,y+13,3,15,'#9a7a50');R2(mc,x+23,y+13,3,15,'#6e5232');
  R2(mc,x+8,y+8,9,6,'#b85a38');R2(mc,x+8,y+8,9,2,'#d07a52');R2(mc,x+16,y+6,9,6,'#c46a4a');R2(mc,x+16,y+6,9,2,'#d88a62');R2(mc,x+12,y+11,9,5,'#a8502f');
  R2(mc,x+6,y+20,20,2,'#6e5232');R2(mc,x+14,y+22,4,3,'#efe0bd')}
 if(t===103){/* caneca de basura: cilindro metálico con tapa y basura */
  R2(mc,x+7,y+27,18,3,'rgba(0,0,0,.3)');R2(mc,x+8,y+9,16,19,'#5d6e62');R2(mc,x+8,y+9,4,19,'#7a8c7e');R2(mc,x+20,y+9,4,19,'#46544a');
  R2(mc,x+7,y+6,18,4,'#46544a');R2(mc,x+7,y+6,18,1,'#8a9a8e');R2(mc,x+13,y+3,6,3,'#5d6e62');
  R2(mc,x+8,y+15,16,2,'#3a463e');R2(mc,x+8,y+22,16,2,'#3a463e');R2(mc,x+11,y+18,3,3,'#8a6a44');R2(mc,x+18,y+11,3,2,'#a8502f')}
 if(t===104){/* caja fuerte abandonada: acero oscuro, rueda y bisagras */
  R2(mc,x+4,y+27,24,3,'rgba(0,0,0,.35)');R2(mc,x+5,y+5,22,23,'#3a4048');R2(mc,x+5,y+5,22,3,'#565e68');R2(mc,x+5,y+5,3,23,'#4a525c');R2(mc,x+24,y+5,3,23,'#2a2f36');
  R2(mc,x+8,y+8,16,17,'#2e343c');R2(mc,x+8,y+8,16,2,'#454e58');
  disc(mc,x+16,y+16,5,'#8a919c');disc(mc,x+16,y+16,3,'#565e68');R2(mc,x+15,y+12,2,8,'#c8ccd4');R2(mc,x+12,y+15,8,2,'#c8ccd4');
  R2(mc,x+6,y+9,2,5,'#c8ccd4');R2(mc,x+6,y+20,2,5,'#c8ccd4');R2(mc,x+20,y+23,4,2,'#d9b13b')}
 if(t===105){/* maletín abandonado: cuero café, correas y broches dorados */
  R2(mc,x+4,y+26,24,3,'rgba(0,0,0,.3)');R2(mc,x+4,y+11,24,15,'#6b4423');R2(mc,x+4,y+11,24,3,'#8a5f30');R2(mc,x+4,y+11,3,15,'#7a5230');R2(mc,x+25,y+11,3,15,'#4a2f14');
  R2(mc,x+4,y+17,24,2,'#4a2f14');R2(mc,x+9,y+11,3,15,'#4a2f14');R2(mc,x+20,y+11,3,15,'#4a2f14');
  R2(mc,x+13,y+7,6,4,'#4a2f14');R2(mc,x+14,y+8,4,2,'#8a5f30');
  R2(mc,x+9,y+16,3,3,'#d9b13b');R2(mc,x+20,y+16,3,3,'#d9b13b');R2(mc,x+15,y+20,2,2,'#c8ccd4')}
 if(t===106){/* contenedor ya vacío/revisado */
  R2(mc,x+6,y+26,20,3,'rgba(0,0,0,.25)');R2(mc,x+7,y+14,18,12,'#6e6558');R2(mc,x+7,y+14,18,3,'#8a8174');R2(mc,x+7,y+14,3,12,'#7a7163');R2(mc,x+22,y+14,3,12,'#524d46');
  R2(mc,x+10,y+10,12,5,'#524d46');R2(mc,x+12,y+11,8,2,'#3a362f');R2(mc,x+11,y+20,10,2,'#524d46')}
 if(t===107){/* arbol seco (1/5): sprite alto con Y-sort en collectTrees, no horneado */}
 if(t===108){/* nota con la clave: papelito crema en el suelo, chincheta roja (achicado 2026-12-09) */
  R2(mc,x+11,y+23,11,2,'rgba(0,0,0,.28)');
  R2(mc,x+12,y+14,9,10,'#efe0bd');R2(mc,x+12,y+14,9,1,'#fff8e8');R2(mc,x+20,y+14,1,10,'#d9c9a0');
  R2(mc,x+14,y+17,6,1,'#6b4423');R2(mc,x+14,y+19,6,1,'#8a6a44');R2(mc,x+14,y+21,4,1,'#8a6a44');
  R2(mc,x+15,y+12,3,3,'#c02828');R2(mc,x+16,y+13,1,1,'#e86060')}
 if(t===28){/* faro: torre con bandas rojas, galería y lámpara cálida (68 px sobre el tile) */
  R2(mc,x+2,y+28,28,3,'rgba(0,0,0,.32)');R2(mc,x+6,y+24,20,6,'#8a8a82');R2(mc,x+8,y+20,16,4,'#7a7a72');
  R2(mc,x+9,y-40,14,60,'#e8e0d0');R2(mc,x+9,y-40,3,60,'#fff8e8');R2(mc,x+20,y-40,3,60,'#b8b0a0');
  R2(mc,x+9,y-40,14,6,'#c02828');R2(mc,x+9,y-22,14,6,'#c02828');R2(mc,x+9,y-4,14,6,'#c02828');
  R2(mc,x+7,y-48,18,8,'#4a4a44');R2(mc,x+8,y-50,16,2,'#6a6a62');
  R2(mc,x+10,y-60,12,10,'#2a2a2e');R2(mc,x+11,y-58,10,6,'#ffd166');R2(mc,x+11,y-58,10,2,'#fff3b0');
  R2(mc,x+9,y-64,14,4,'#c02828');R2(mc,x+14,y-68,4,4,'#8a8a82')}
 if(t===29){/* casco de naufragio: los 3 tiles forman UN barco (banda continua
    de borde a borde, sin huecos entre tiles): proa a la izquierda, popa
    elevada a la derecha y mástil roto en el centro */
  const left=M[ty][tx-1]===29,right=M[ty][tx+1]===29;
  R2(mc,x+2,y+26,28,3,'rgba(0,0,0,.3)');
  R2(mc,x,y+14,32,12,'#6a4a2a');R2(mc,x,y+14,32,3,'#8a6a3a');R2(mc,x,y+23,32,3,'#4a2a1a');
  R2(mc,x,y+17,32,1,'#4a2a1a');R2(mc,x,y+20,32,1,'#4a2a1a');
  R2(mc,x+4,y+14,2,12,'#8a6a3a');R2(mc,x+26,y+14,2,12,'#4a2a1a');
  if(!left){R2(mc,x,y+10,10,4,'#7a5a3a');R2(mc,x+2,y+6,6,4,'#7a5a3a');R2(mc,x+4,y+2,3,4,'#8a6a3a')}
  if(!right){R2(mc,x+20,y+6,12,8,'#7a5a3a');R2(mc,x+20,y+6,12,2,'#8a6a3a');R2(mc,x+24,y+2,6,4,'#6a4a2a')}
  if(left&&right){R2(mc,x+14,y-14,4,28,'#4a2a1a');R2(mc,x+12,y-14,8,3,'#6a4a2a');R2(mc,x+15,y-10,6,4,'#c8b090');R2(mc,x+15,y-6,6,3,'#a89070')}
  R2(mc,x+8,y+8,4,4,'#4a2a1a');R2(mc,x+20,y+20,3,3,'#4a2a1a')}
 /* platanera (30) y bambú (31): sprites con orden de profundidad, como el resto de árboles */
 if(t===14){/* coche: carrocería de color, parabrisas, techo y ruedas
   (horizontal: se colocan en calles horizontales) */
  const col=['#c02828','#2a6fb4','#d9b13b','#5a5a5a','#e8742c'][(hs(tx,ty,61)*5)|0];
  R2(mc,x+6,y+26,20,3,'rgba(0,0,0,.3)');
  R2(mc,x+5,y+9,22,14,col);R2(mc,x+5,y+9,22,3,'#e8e0d0');R2(mc,x+5,y+20,22,3,'#3a3a3a');
  R2(mc,x+9,y+12,14,4,'#2a3a4a');R2(mc,x+9,y+17,14,4,'#2a3a4a');
  R2(mc,x+5,y+9,3,14,'#1a1a1a');R2(mc,x+24,y+9,3,14,'#1a1a1a');
  R2(mc,x+11,y+10,10,2,'#f0f0f0')}
 if(t===15){/* furgoneta: 2 tiles forman UNA (cabina + caja de carga).
   El color se fija desde la mitad izquierda para que no cambie. */
  const left=M[ty][tx-1]===15,right=M[ty][tx+1]===15;
  const baseTx=(!left&&right)?tx:(left&&!right)?tx-1:tx;
  const col=['#e8e0d0','#5a6a7a','#8a8a82'][(hs(baseTx,ty,61)*3)|0];
  R2(mc,x+2,y+26,28,3,'rgba(0,0,0,.3)');
  if(!left&&right){R2(mc,x+2,y+8,30,16,col);R2(mc,x+2,y+8,30,3,'#f0f0f0');
   R2(mc,x+20,y+11,10,5,'#2a3a4a');R2(mc,x+20,y+18,10,5,'#2a3a4a');R2(mc,x+2,y+8,3,16,'#1a1a1a')}
  else if(left&&!right){R2(mc,x,y+8,30,16,col);R2(mc,x,y+8,30,3,'#f0f0f0');
   R2(mc,x,y+12,30,2,'#4a4a4a');R2(mc,x,y+20,30,2,'#4a4a4a');R2(mc,x+27,y+8,3,16,'#1a1a1a')}
  else{R2(mc,x+2,y+8,28,16,col);R2(mc,x+2,y+8,28,3,'#f0f0f0');R2(mc,x+18,y+11,10,5,'#2a3a4a')}}
 /* cactus (33): sprite saguaro con orden de profundidad */
 if(t===34){/* semáforo: poste con caja de luces (una encendida) */
  const lit=(hs(tx,ty,62)*3)|0;
  R2(mc,x+12,y+26,8,3,'rgba(0,0,0,.3)');
  R2(mc,x+14,y+10,4,16,'#3a3a3a');
  R2(mc,x+11,y+2,10,10,'#2a2a2a');R2(mc,x+11,y+2,10,2,'#4a4a4a');
  R2(mc,x+13,y+4,6,2,lit===0?'#ff4040':'#701010');
  R2(mc,x+13,y+7,6,2,lit===1?'#ffd040':'#7a5a10');
  R2(mc,x+13,y+10,6,2,lit===2?'#4aff4a':'#1a4a1a')}
 if(t===35){/* contenedor: caja metálica oxidada con corrugación */
  const col=['#7a4a2a','#4a5a6a','#5a6a3a'][(hs(tx,ty,63)*3)|0];
  R2(mc,x+2,y+28,28,3,'rgba(0,0,0,.3)');
  R2(mc,x+2,y+8,28,20,col);R2(mc,x+2,y+8,28,3,'#9a8a7a');R2(mc,x+2,y+25,28,3,'#3a2a1a');
  for(let k=0;k<4;k++)R2(mc,x+6+k*6,y+8,2,20,'rgba(0,0,0,0.25)');
  R2(mc,x+14,y+8,2,20,'#2a1a10');
  if(hs(tx,ty,64)>.5)R2(mc,x+6,y+12,8,5,'#a89070')}
 if(t===36){/* EDIFICIO RED2 (v2026-11-24b; perfil E/W y ventanas solo S,
   v2026-11-24 Parte A): la fachada mira a la calle. Cada edificio
   tiene un `facing` ('N','S','E','W', de buildingInfo): la PUERTA va
   en el borde de la fachada (S: abajo; N: arriba; E: derecha;
   W: izquierda) y las VENTANAS SOLO en edificios S (plano frontal):
   E/W muestran el PERFIL (sin ventanas) y N la parte de atrás (sin
   ventanas). En E/W solo la columna de la fachada es
   muro (32 px: el perfil); el resto de la huella es TEJADO visto
   desde arriba, no fachada. La huella sólida (sol) NO cambia. Las
   ventanas siguen APAGADAS (#1a1a20): la ciudad está a oscuras. El
   negocio (rótulo y toldo) va en la fachada, no siempre al sur.
   2-5 pisos, 7 colores, 3 techos, destruidos, negocios; cada tile
   dibuja su parte. */
  const up=M[ty-1]&&M[ty-1][tx]===36,dn=M[ty+1]&&M[ty+1][tx]===36,lf=M[ty][tx-1]===36,rt=M[ty][tx+1]===36;
  let ax=tx,ay=ty;
  while(ay>0&&M[ay-1]&&M[ay-1][ax]===36)ay--;
  while(ax>0&&M[ay]&&M[ay][ax-1]===36)ax--;
  const bi=buildingInfo(ax,ay),vWall=bi.wall,vDark=shade(vWall,-0.35),vLight=shade(vWall,0.18),vRoof=bi.roof;
  const floors=bi.floors,ruined=bi.ruined,shop=bi.shop,roofKind=bi.roofKind,signCol=bi.signCol,facing=bi.facing;
  const bw=bi.bw,bh=bi.bh,rx=tx-ax,ry=ty-ay;
  /* Papel del tile en la huella: fachada (lado que mira), trasero
     (opuesto: ahí va el tejado) o lateral; el interior es muro. La
     fachada manda en las esquinas. En E/W la fachada es UNA columna
     (el perfil, 32 px) y el resto de la huella es tejado visto desde
     arriba. */
  const isFac=(facing==='S'&&ry===bh-1)||(facing==='N'&&ry===0)||(facing==='E'&&rx===bw-1)||(facing==='W'&&rx===0);
  const isBack=(facing==='S'&&ry===0)||(facing==='N'&&ry===bh-1)||(facing==='E'&&rx===0)||(facing==='W'&&rx===bw-1);
  const isLat=!isFac&&!isBack&&(rx===0||rx===bw-1||ry===0||ry===bh-1);
  const isProfile=(facing==='E'&&rx===bw-1)||(facing==='W'&&rx===0);
  const isRoofTile=(facing==='E'||facing==='W')&&!isProfile;
  const roofFill=ruined?'#2a2320':vRoof;
  R2(mc,x,y,T,T,isRoofTile?roofFill:(ruined?shade(vWall,-0.15):vWall));
  if(isRoofTile){
   if(!lf)R2(mc,x,y,2,T,shade(roofFill,-0.35));
   if(!rt)R2(mc,x+30,y,2,T,shade(roofFill,-0.35));
   if(!up)R2(mc,x,y,T,2,shade(roofFill,0.18));
   if(!dn)R2(mc,x,y+30,T,2,shade(roofFill,-0.35));
  }else{
   if(!lf)R2(mc,x,y,3,T,vDark);
   if(!rt)R2(mc,x+29,y,3,T,vDark);
   if(!up)R2(mc,x,y,T,2,vLight);
   if(!dn)R2(mc,x,y+29,T,3,'rgba(0,0,0,'+(0.3+0.08*floors)+')');
  }
  if(isRoofTile){
   /* Tejado visto desde arriba: mismo lenguaje que la franja del
      tejado (rayas si roofKind===1, juntas tenues si no). */
   if(roofKind===1){for(let k=0;k<4;k++)R2(mc,x,y+k*8,T,4,k%2?shade(roofFill,0.18):shade(roofFill,-0.35))}
   else{R2(mc,x,y+10,T,1,'rgba(0,0,0,0.10)');R2(mc,x,y+21,T,1,'rgba(0,0,0,0.10)')}
  }else{
   /* Textura del muro: vetas verticales suaves y manchas. */
   for(let k=0;k<3;k++){const sx2=x+5+(hs(tx,ty,130+k)*22|0);R2(mc,sx2,y+4,2,24,'rgba(0,0,0,0.07)')}
   if(hs(tx,ty,140)>.7)R2(mc,x+8+(hs(tx,ty,141)*16|0),y+6,4,10,'rgba(0,0,0,0.12)');
  }
  /* Tejado: en el lado OPUESTO a la fachada (si mira al sur, arriba
     como antes; si mira al norte, abajo; si mira al este/oeste, al
     oeste/este). */
  if(isBack){
   if(ruined){
    if(facing==='S'){R2(mc,x,y,T,12,'#2a2320');if(hs(tx,ty,78)>.45){disc(mc,x+10,y+8,4,'#5a5a5a');disc(mc,x+20,y+6,3,'#4a4a4a');R2(mc,x+6,y+10,5,2,'#6a5a4a')}}
    else if(facing==='N'){R2(mc,x,y+20,T,12,'#2a2320');if(hs(tx,ty,78)>.45){disc(mc,x+10,y+28,4,'#5a5a5a');disc(mc,x+20,y+26,3,'#4a4a4a');R2(mc,x+6,y+22,5,2,'#6a5a4a')}}
    else if(facing==='E'){R2(mc,x,y,12,T,'#2a2320');if(hs(tx,ty,78)>.45){disc(mc,x+8,y+10,4,'#5a5a5a');disc(mc,x+6,y+20,3,'#4a4a4a');R2(mc,x+10,y+6,2,5,'#6a5a4a')}}
    else{R2(mc,x+20,y,12,T,'#2a2320');if(hs(tx,ty,78)>.45){disc(mc,x+28,y+10,4,'#5a5a5a');disc(mc,x+26,y+20,3,'#4a4a4a');R2(mc,x+22,y+6,2,5,'#6a5a4a')}}
   }else if(roofKind===1){
    if(facing==='S'){R2(mc,x,y,T,12,vRoof);for(let k=0;k<4;k++)R2(mc,x+k*8,y,4,12,k%2?vLight:vDark);R2(mc,x,y+11,T,2,vDark)}
    else if(facing==='N'){R2(mc,x,y+20,T,12,vRoof);for(let k=0;k<4;k++)R2(mc,x+k*8,y+20,4,12,k%2?vLight:vDark);R2(mc,x,y+20,T,2,vDark)}
    else if(facing==='E'){R2(mc,x,y,12,T,vRoof);for(let k=0;k<4;k++)R2(mc,x,y+k*8,12,4,k%2?vLight:vDark);R2(mc,x+11,y,2,T,vDark)}
    else{R2(mc,x+20,y,12,T,vRoof);for(let k=0;k<4;k++)R2(mc,x+20,y+k*8,12,4,k%2?vLight:vDark);R2(mc,x+20,y,2,T,vDark)}
   }else{
    if(facing==='S'){R2(mc,x,y,T,12,vRoof);R2(mc,x,y,T,2,vLight);R2(mc,x,y+10,T,2,vDark)}
    else if(facing==='N'){R2(mc,x,y+20,T,12,vRoof);R2(mc,x,y+30,T,2,vLight);R2(mc,x,y+20,T,2,vDark)}
    else if(facing==='E'){R2(mc,x,y,12,T,vRoof);R2(mc,x,y,2,12,vLight);R2(mc,x+10,y,2,T,vDark)}
    else{R2(mc,x+20,y,12,T,vRoof);R2(mc,x+30,y,2,T,vLight);R2(mc,x+20,y,2,T,vDark)}
    if(roofKind===2){
     if(facing==='S'){
      if(tx===ax){R2(mc,x+6,y+2,10,8,'#6a6a62');R2(mc,x+5,y+1,12,2,'#8a8a82')}
      if(tx===ax+1&&hs(ax,ay,80)>.5){R2(mc,x+8,y+4,8,6,'#7a7a72');R2(mc,x+9,y+5,6,2,'#9a9a92')}
      if(tx===ax&&hs(ax,ay,81)>.7){R2(mc,x+22,y+1,5,9,'#8a4a30');R2(mc,x+21,y,7,2,'#6a3a20')}
      if(tx===ax+2&&hs(ax,ay,142)>.6){R2(mc,x+14,y+2,2,8,'#3a3a3a');R2(mc,x+10,y+2,10,2,'#3a3a3a')}
     }else if(facing==='N'){
      if(tx===ax){R2(mc,x+6,y+22,10,8,'#6a6a62');R2(mc,x+5,y+21,12,2,'#8a8a82')}
      if(tx===ax+1&&hs(ax,ay,80)>.5){R2(mc,x+8,y+24,8,6,'#7a7a72');R2(mc,x+9,y+25,6,2,'#9a9a92')}
      if(tx===ax&&hs(ax,ay,81)>.7){R2(mc,x+22,y+21,5,9,'#8a4a30');R2(mc,x+21,y+20,7,2,'#6a3a20')}
      if(tx===ax+2&&hs(ax,ay,142)>.6){R2(mc,x+14,y+22,2,8,'#3a3a3a');R2(mc,x+10,y+22,10,2,'#3a3a3a')}
     }else{
      const xx=facing==='E'?x:x+20;
      if(ty===ay){R2(mc,xx+2,y+6,8,10,'#6a6a62');R2(mc,xx+1,y+5,10,2,'#8a8a82')}
      if(ty===ay+1&&hs(ax,ay,80)>.5){R2(mc,xx+3,y+8,6,8,'#7a7a72');R2(mc,xx+4,y+9,4,6,'#9a9a92')}
      if(ty===ay&&hs(ax,ay,81)>.7){R2(mc,xx+1,y+22,9,5,'#8a4a30');R2(mc,xx,y+21,2,7,'#6a3a20')}
      if(ty===ay+2&&hs(ax,ay,142)>.6){R2(mc,xx+2,y+14,8,2,'#3a3a3a');R2(mc,xx+2,y+10,2,10,'#3a3a3a')}
     }
    }
   }
  }
  /* Negocio: rótulo y toldo en la FACHADA (el lado que mira), no
     siempre al sur. El toldo queda entre el rótulo y la calle. */
  if(shop&&isFac){
   if(facing==='S'){
    R2(mc,x,y+6,T,8,signCol);
    for(let k=0;k<5;k++)R2(mc,x+4+k*6,y+9,3,2,'rgba(240,240,230,0.85)');
    for(let k=0;k<8;k++)R2(mc,x+k*4,y+18,4,10,k%2?signCol:'#e8e0d0');
    for(let k=0;k<4;k++)R2(mc,x+6+k*6,y+12,3,1,'rgba(240,240,230,0.6)');
   }else if(facing==='N'){
    for(let k=0;k<8;k++)R2(mc,x+k*4,y+4,4,10,k%2?signCol:'#e8e0d0');
    R2(mc,x,y+18,T,8,signCol);
    for(let k=0;k<5;k++)R2(mc,x+4+k*6,y+21,3,2,'rgba(240,240,230,0.85)');
    for(let k=0;k<4;k++)R2(mc,x+6+k*6,y+16,3,1,'rgba(240,240,230,0.6)');
   }else if(facing==='E'){
    R2(mc,x+14,y,8,T,signCol);
    for(let k=0;k<5;k++)R2(mc,x+17,y+4+k*6,2,3,'rgba(240,240,230,0.85)');
    for(let k=0;k<8;k++)R2(mc,x+24,y+k*4,8,4,k%2?signCol:'#e8e0d0');
    for(let k=0;k<4;k++)R2(mc,x+12,y+6+k*6,1,3,'rgba(240,240,230,0.6)');
   }else{
    R2(mc,x+10,y,8,T,signCol);
    for(let k=0;k<5;k++)R2(mc,x+13,y+4+k*6,2,3,'rgba(240,240,230,0.85)');
    for(let k=0;k<8;k++)R2(mc,x,y+k*4,8,4,k%2?signCol:'#e8e0d0');
    for(let k=0;k<4;k++)R2(mc,x+19,y+6+k*6,1,3,'rgba(240,240,230,0.6)');
   }
  }
  /* Puerta: en el centro de la fachada (si no es negocio). */
  const facCenter=(facing==='S'||facing==='N')?rx===(((bw-1)/2)|0):ry===(((bh-1)/2)|0);
  if(isFac&&!shop&&facCenter){
   if(facing==='S'){R2(mc,x+10,y+12,12,20,'#5a4a30');R2(mc,x+12,y+14,8,18,'#241608');R2(mc,x+18,y+22,2,2,'#c8a050');R2(mc,x+10,y+30,12,2,'#8a8a82')}
   else if(facing==='N'){R2(mc,x+10,y,12,20,'#5a4a30');R2(mc,x+12,y,8,18,'#241608');R2(mc,x+18,y+8,2,2,'#c8a050')}
   else if(facing==='E'){R2(mc,x+12,y+10,20,12,'#5a4a30');R2(mc,x+14,y+12,18,8,'#241608');R2(mc,x+22,y+18,2,2,'#c8a050')}
   else{R2(mc,x,y+10,20,12,'#5a4a30');R2(mc,x,y+12,18,8,'#241608');R2(mc,x+8,y+18,2,2,'#c8a050')}
  }
  if(!(shop&&isFac)){
   /* Ventanas por piso (v2026-11-24 Parte A): SOLO en edificios S
      (plano frontal). La altura útil es la huella menos el tejado
      (12 px en el lado del tejado); cada piso es una banda y la
      ventana va centrada en ella, 11 px de ancho y 9-12 de alto, con
      marco y parteluz. Fachada: 2 por tile; laterales: 1 centrada;
      trasera: casi ninguna (solo si el hash lo pide); interior: nada.
      E/W (perfil) y N (atrás) NO llevan ventanas: en el perfil solo
      se marcan las líneas de planta, para que las plantas sigan
      leyéndose en el lateral. La ventana de un piso NUNCA se dibuja
      sobre la puerta: se salta la banda cuya ventana cae dentro del
      rectángulo de la puerta. */
   const bandStart=(facing==='S')?ay*T+12:ay*T;
   const usable=(facing==='E'||facing==='W')?bh*T:bh*T-12;
   const fh=usable/floors,wh=Math.max(8,Math.min(12,fh-4));
   const doorY0=(facing==='S')?(bh-1)*T+12:(facing==='N')?0:(((bh-1)/2)|0)*T+10;
   const doorY1=(facing==='S')?bh*T:(facing==='N')?20:(((bh-1)/2)|0)*T+22;
   const doorAbs0=ay*T+doorY0,doorAbs1=ay*T+doorY1;
   let winCols=null;
   if(facing==='S'){
    if(isFac)winCols=[4,17];
    else if(isLat)winCols=[10];
    else if(isBack&&hs(tx,ty,149)>0.85)winCols=[10];
   }
   if(winCols)for(let k=0;k<floors;k++){
    const wy0=bandStart+k*fh+(fh-wh)/2;
    if(isFac&&!shop&&facCenter&&wy0<doorAbs1&&wy0+wh>doorAbs0)continue;
    const sepY=bandStart+k*fh;
    if(k>0&&sepY>=y&&sepY<y+T)R2(mc,x,Math.round(sepY),T,2,'rgba(0,0,0,0.28)');
    const cy0=Math.max(wy0,y),cy1=Math.min(wy0+wh,y+T);
    if(cy1-cy0<4)continue;
    for(const wx of winCols){
     const br=hs(tx,ty,82+k*7+wx);
     R2(mc,x+wx-1,Math.round(cy0)-1,13,Math.round(cy1-cy0)+2,ruined?'#2a2a28':vDark);
     if(ruined&&br>.45){R2(mc,x+wx,Math.round(cy0),11,Math.round(cy1-cy0),'#17171a');R2(mc,x+wx+1,Math.round(cy0)+2,9,2,'#4a4a44');R2(mc,x+wx+2,Math.round(cy0),2,Math.round(cy1-cy0),'#5a4a3a')}
     else if(br>.88){R2(mc,x+wx,Math.round(cy0),11,Math.round(cy1-cy0),'#2a2a2e');R2(mc,x+wx,Math.round(cy0)+3,11,2,'#6a5a3a');R2(mc,x+wx+4,Math.round(cy0),2,Math.round(cy1-cy0),'#6a5a3a')}
     else{R2(mc,x+wx,Math.round(cy0),11,Math.round(cy1-cy0),'#1a1a20');R2(mc,x+wx+5,Math.round(cy0),1,Math.round(cy1-cy0),'#3a3a44');R2(mc,x+wx,Math.round(cy0)+Math.floor((cy1-cy0)/2),11,1,'#3a3a44');R2(mc,x+wx+1,Math.round(cy0)+1,3,3,'rgba(120,160,200,0.35)')}
     if(cy1+2<=y+T)R2(mc,x+wx-1,Math.round(cy1)+1,13,2,ruined?'#3a3a34':vLight);
     if(hs(tx,ty,143+k*3+wx)>.6)R2(mc,x+wx+4,Math.round(cy1)+3,3,4,'rgba(0,0,0,0.18)');
    }
   }
   else if((facing==='E'||facing==='W')&&isProfile){
    /* Perfil sin ventanas: solo las líneas de planta. */
    for(let k=1;k<floors;k++){const sepY=bandStart+k*fh;if(sepY>=y&&sepY<y+T)R2(mc,x,Math.round(sepY),T,2,'rgba(0,0,0,0.28)')}
   }
   if(!ruined&&isBack&&(facing==='S'||facing==='N')&&hs(ax,ay,144)>.8){R2(mc,x+6,y+14,20,6,'rgba(200,190,170,0.5)');R2(mc,x+8,y+16,16,2,'rgba(60,50,40,0.5)')}
  }
  if(ruined){
   let px=x+6+((hs(tx,ty,84)*20)|0),py=y+2;
   for(let k=0;k<3;k++){const nx=px+(((hs(tx,ty,85+k)*12)|0)-6),ny=py+9;R2(mc,Math.min(px,nx),py,Math.abs(nx-px)+1,2,'#3a3a34');R2(mc,nx,py,2,9,'#3a3a34');px=nx;py=ny}
   if(!dn&&(!lf||!rt)&&hs(tx,ty,89)>.4){disc(mc,x+16,y+20,10,'#6a6a62');disc(mc,x+12,y+16,6,'#7a7a72');disc(mc,x+20,y+22,5,'#5a5a5a');R2(mc,x+10,y+24,8,2,'#8a7a6a')}
  }else if(hs(tx,ty,145)>.82){
   let px=x+8+((hs(tx,ty,146)*16)|0),py=y+4;
   for(let k=0;k<2;k++){const nx=px+(((hs(tx,ty,147+k)*10)|0)-5),ny=py+10;R2(mc,Math.min(px,nx),py,Math.abs(nx-px)+1,1,'rgba(0,0,0,0.35)');px=nx;py=ny}
  }
  if(!dn&&hs(tx,ty,148)>.6)R2(mc,x+4,y+26,10,3,'#4a6a3a');
  if(inPilotBlock(ax,ay)){
   /* PILOTO: sprites EXACTOS de la imagen IA (sprites_pilot.js),
      colocados según la vista que corresponde a su calle: frontal
      si mira al sur, perfil estrecho si mira al este/oeste. Cada
      baldosa dibuja su rebanada del sprite (así no se corta en los
      bordes de trozo). Al norte la referencia no trae vista trasera
      (las de arriba se eliminaron), así que se ve el techo. */
   const isHouse=pilotBlockType(ax,ay)==='casas';
   const bt=(hs(ax,ay,307)*4)|0;
   const sprName=isHouse?['casaRojo','casaAzul','casaVerde','casaGris'][bt]:['comercial','industrial','apartamentos','oficinas'][bt];
   const img=PILOT_SPRITES[sprName];
   if(img&&img.complete&&img.naturalWidth){
    if(facing==='S'){
     const sw=img.naturalWidth/bw,sh=img.naturalHeight/bh;
     mc.drawImage(img,(tx-ax)*sw,(ty-ay)*sh,sw,sh,x,y,T,T);
    }else{
     /* El sprite completo, girado hacia su calle (E/O/N), recortado
        por baldosa para que nunca se vea cortado ni a medias. */
     const ang=facing==='N'?Math.PI:facing==='E'?-Math.PI/2:Math.PI/2;
     const fw=(facing==='N'?bw:bh)*T,fh=(facing==='N'?bh:bw)*T;
     mc.save();mc.beginPath();mc.rect(x,y,T,T);mc.clip();
     mc.translate(x-(tx-ax)*T+bw*T/2,y-(ty-ay)*T+bh*T/2);mc.rotate(ang);
     mc.drawImage(img,-fw/2,-fh/2,fw,fh);
     mc.restore();
    }
   }
  }
 }
 if(t===39){/* cascada sin reja (icono
   azul/blanco tipo reja en el agua radiactiva). Nada de cuadrado azul
   con barras blancas rectas: chorros translúcidos irregulares sobre
   el agua, espuma suelta abajo y tono ácido amarillo-verdoso si la
   cascada cae en la Zona radiactiva. */
  const _acid=radInfAt(tx,ty)>.08;
  const _fall=_acid?['rgba(214,244,130,.75)','rgba(168,232,94,.65)','rgba(240,255,176,.8)']
                   :['rgba(232,240,248,.75)','rgba(150,200,235,.65)','rgba(240,248,255,.8)'];
  mc.save();mc.lineCap='round';
  for(let k=0;k<6;k++){
   const fx=x+4+k*4.6+hs(tx,ty,730+k)*2.4;
   const top=y+2+hs(tx,ty,740+k)*4,bot=y+23+hs(tx,ty,750+k)*4;
   mc.strokeStyle=_fall[k%3];mc.lineWidth=2+hs(tx,ty,760+k)*1.6;
   mc.beginPath();mc.moveTo(fx,top);
   mc.quadraticCurveTo(fx+(hs(tx,ty,770+k)-.5)*3,(top+bot)/2,fx+(hs(tx,ty,780+k)-.5)*4,bot);
   mc.stroke();
  }
  mc.restore();
  for(let k=0;k<5;k++){
   const fx=x+4+hs(tx,ty,790+k)*24,fy=y+25+hs(tx,ty,800+k)*4;
   mc.fillStyle=_fall[k%3];mc.beginPath();
   mc.ellipse(fx,fy,3+hs(tx,ty,810+k)*3,1.4,0,0,6.283);mc.fill();
  }}
 /* árbol de pantano (42): sprite con orden de profundidad */
 /* --- DETALLE URBANO v2026-11-23e (Fase 3): estos tiles existían en el
    mapa y bloqueaban (sol) pero paintObject NO los dibujaba: eran muros
    invisibles. Ahora se ven. --- */
 if(t===130){/* pared sola parcialmente destruida, con grietas */
  R2(mc,x+2,y+26,28,3,'rgba(0,0,0,.32)');
  const hh=14+((hs(tx,ty,6230)*10)|0);
  R2(mc,x+3,y+28-hh,26,hh,'#7a7268');R2(mc,x+3,y+28-hh,26,3,'#9a9284');
  R2(mc,x+3,y+28-hh,4,hh,'#8a8274');R2(mc,x+25,y+28-hh,4,hh,'#5d564c');
  R2(mc,x+3,y+28-hh+8,26,2,'rgba(0,0,0,.28)');
  for(let k=0;k<3;k++){let px=x+7+(hs(tx,ty,6231+k)*18|0),py=y+28-hh+2;
   for(let j=0;j<3;j++){R2(mc,px,py,2,4,'#3a352c');px+=((hs(tx,ty,6240+k*3+j)*5)|0)-2;py+=4}}
  R2(mc,x+6,y+27,5,2,'#5d564c');R2(mc,x+20,y+27,6,2,'#6e6558')}
 if(t===131){/* roca grande con grietas */
  R2(mc,x+3,y+26,26,3,'rgba(0,0,0,.32)');
  disc(mc,x+16,y+18,12,'#5d564c');disc(mc,x+13,y+14,8,'#7a7163');disc(mc,x+20,y+20,7,'#4a443c');
  R2(mc,x+9,y+10,7,3,'#948a7a');
  let px=x+12,py=y+8;for(let j=0;j<4;j++){R2(mc,px,py,2,4,'#2e2a24');px+=((hs(tx,ty,6250+j)*7)|0)-3;py+=4}
  R2(mc,x+22,y+14,2,7,'#2e2a24')}
 if(t===45){/* valla de madera: 2 largueros y 3 postes */
  R2(mc,x+4,y+26,24,3,'rgba(0,0,0,.3)');
  R2(mc,x+4,y+10,24,3,'#7a5a2a');R2(mc,x+4,y+20,24,3,'#7a5a2a');
  R2(mc,x+4,y+8,3,18,'#5a4020');R2(mc,x+14,y+8,3,18,'#5a4020');R2(mc,x+25,y+8,3,18,'#5a4020');
  R2(mc,x+4,y+10,24,1,'#9a7a3a')}
 if(t===46){/* valla de metal: barrotes grises con largueros */
  R2(mc,x+4,y+26,24,3,'rgba(0,0,0,.3)');
  R2(mc,x+4,y+10,24,2,'#8a8a92');R2(mc,x+4,y+20,24,2,'#8a8a92');
  for(let k=0;k<5;k++)R2(mc,x+5+k*5,y+8,2,16,'#6a6a72');
  R2(mc,x+4,y+8,3,18,'#4a4a52');R2(mc,x+25,y+8,3,18,'#4a4a52')}
 if(t===47){/* valla de ladrillo: murete bajo con juntas y remate claro */
  R2(mc,x+4,y+26,24,3,'rgba(0,0,0,.3)');
  R2(mc,x+3,y+14,26,12,'#9a5a4a');R2(mc,x+3,y+14,26,2,'#b07a5a');
  R2(mc,x+3,y+20,26,1,'#6a3a30');R2(mc,x+11,y+14,1,12,'#6a3a30');R2(mc,x+20,y+14,1,12,'#6a3a30')}
 if(t===51){/* farola: poste oscuro y lámpara cálida encendida */
  R2(mc,x+12,y+26,8,3,'rgba(0,0,0,.3)');
  R2(mc,x+14,y+10,4,16,'#3a3a3a');R2(mc,x+14,y+10,4,2,'#5a5a5a');
  R2(mc,x+11,y+2,10,8,'#2a2a2e');R2(mc,x+13,y+4,6,4,'#ffd166');R2(mc,x+14,y+5,4,2,'#fff3b0')}
 if(t===52){/* banca: asiento y respaldo de madera con patas oscuras */
  R2(mc,x+4,y+26,24,3,'rgba(0,0,0,.3)');
  R2(mc,x+4,y+18,24,4,'#7a5a2a');R2(mc,x+4,y+18,24,1,'#9a7a3a');
  R2(mc,x+4,y+10,24,4,'#8a6a3a');R2(mc,x+4,y+10,24,1,'#a8804a');
  R2(mc,x+6,y+22,3,4,'#3a2a1a');R2(mc,x+23,y+22,3,4,'#3a2a1a')}
 if(t===53){/* jardinera: caja de madera con arbustos verdes */
  R2(mc,x+4,y+26,24,3,'rgba(0,0,0,.3)');
  R2(mc,x+4,y+18,24,8,'#6a4a2a');R2(mc,x+4,y+18,24,2,'#8a6a3a');R2(mc,x+4,y+24,24,2,'#4a2a1a');
  disc(mc,x+11,y+14,6,'#3a6a30');disc(mc,x+21,y+14,6,'#4a7a38');disc(mc,x+16,y+10,5,'#2c5a28')}
 if(t===56){/* coche quemado: carrocería carbonizada, sin brillo, ceniza */
  const col='#2a2a2e';
  R2(mc,x+6,y+26,20,3,'rgba(0,0,0,.3)');
  R2(mc,x+5,y+9,22,14,col);R2(mc,x+5,y+9,22,3,'#3a3a3e');R2(mc,x+5,y+20,22,3,'#17171a');
  R2(mc,x+9,y+12,14,4,'#17171a');R2(mc,x+9,y+17,14,4,'#17171a');
  R2(mc,x+5,y+9,3,14,'#1a1a1a');R2(mc,x+24,y+9,3,14,'#1a1a1a');
  R2(mc,x+10,y+12,6,3,'#5a5a5a');R2(mc,x+18,y+18,5,2,'#6a6a62')}
 if(t===57){/* coche volcado: techo abajo, ruedas arriba */
  R2(mc,x+6,y+26,20,3,'rgba(0,0,0,.3)');
  R2(mc,x+5,y+14,22,10,'#5a5a5a');R2(mc,x+5,y+14,22,2,'#7a7a72');
  R2(mc,x+9,y+20,14,4,'#2a3a4a');R2(mc,x+5,y+22,22,2,'#3a3a3a');
  R2(mc,x+7,y+6,4,8,'#1a1a1a');R2(mc,x+21,y+6,4,8,'#1a1a1a');
  R2(mc,x+7,y+6,4,2,'#4a4a4e');R2(mc,x+21,y+6,4,2,'#4a4a4e')}
 /* --- OBJETOS Y VEHÍCULOS NUEVOS (revisión v2026-11-24b) --- */
 if(t===60){/* montón de basura: bolsas oscuras, una botella y papeles */
  R2(mc,x+4,y+26,24,3,'rgba(0,0,0,.3)');
  disc(mc,x+11,y+22,6,'#2a2a2e');disc(mc,x+20,y+21,7,'#3a3a3a');disc(mc,x+16,y+16,5,'#4a4a4a');
  R2(mc,x+10,y+18,3,2,'#8a8a82');R2(mc,x+19,y+15,2,2,'#5a7a3a');
  R2(mc,x+22,y+24,4,2,'#c8b090');R2(mc,x+6,y+24,3,2,'#a89070');
  R2(mc,x+14,y+12,2,3,'#2a6fb4')}
 if(t===61){/* camión: 2 tiles forman UNO (cabina + caja de carga con
   lona). El color se fija desde la mitad izquierda, como la furgoneta. */
  const left=M[ty][tx-1]===61,right=M[ty][tx+1]===61;
  const baseTx=(!left&&right)?tx:(left&&!right)?tx-1:tx;
  const col=['#2a6fb4','#7a3a2a','#3a5a3a'][(hs(baseTx,ty,61)*3)|0];
  R2(mc,x+2,y+26,28,3,'rgba(0,0,0,.3)');
  if(!left&&right){R2(mc,x+2,y+8,30,16,col);R2(mc,x+2,y+8,30,3,'#f0f0f0');
   R2(mc,x+20,y+11,10,5,'#2a3a4a');R2(mc,x+20,y+18,10,5,'#2a3a4a');R2(mc,x+2,y+8,3,16,'#1a1a1a');
   R2(mc,x+22,y+9,6,3,'#ffd166')}
  else if(left&&!right){R2(mc,x,y+8,30,16,'#8a7a5a');R2(mc,x,y+8,30,3,'#b09a6a');
   R2(mc,x,y+12,30,2,'#6a5a3a');R2(mc,x,y+20,30,2,'#6a5a3a');
   for(let k=0;k<3;k++)R2(mc,x+6+k*9,y+8,2,16,'rgba(0,0,0,0.25)');R2(mc,x+27,y+8,3,16,'#1a1a1a')}
  else{R2(mc,x+2,y+8,28,16,col);R2(mc,x+2,y+8,28,3,'#f0f0f0');R2(mc,x+18,y+11,10,5,'#2a3a4a')}}
 if(t===62){/* autobús: 2 tiles forman UNO (largo, con fila de ventanas
   y franja clara). El color se fija desde la mitad izquierda. */
  const left=M[ty][tx-1]===62,right=M[ty][tx+1]===62;
  const baseTx=(!left&&right)?tx:(left&&!right)?tx-1:tx;
  const col=['#2a6a3a','#c02828','#2a6fb4'][(hs(baseTx,ty,61)*3)|0];
  R2(mc,x+2,y+26,28,3,'rgba(0,0,0,.3)');
  if(!left&&right){R2(mc,x+2,y+8,30,16,col);R2(mc,x+2,y+8,30,3,'#f0f0f0');
   R2(mc,x+4,y+11,12,5,'#b8d0e8');R2(mc,x+20,y+11,10,5,'#2a3a4a');R2(mc,x+2,y+18,30,3,'#e8e0d0');R2(mc,x+2,y+8,3,16,'#1a1a1a')}
  else if(left&&!right){R2(mc,x,y+8,30,16,col);R2(mc,x,y+8,30,3,'#f0f0f0');
   for(let k=0;k<3;k++)R2(mc,x+3+k*9,y+11,7,5,'#b8d0e8');
   R2(mc,x,y+18,30,3,'#e8e0d0');R2(mc,x+27,y+8,3,16,'#1a1a1a')}
  else{R2(mc,x+2,y+8,28,16,col);R2(mc,x+2,y+8,28,3,'#f0f0f0');R2(mc,x+4,y+11,12,5,'#b8d0e8');R2(mc,x+18,y+11,10,5,'#2a3a4a')}}
 if(t===63){/* taxi: amarillo con banda de cuadros y letrero en el techo */
  R2(mc,x+6,y+26,20,3,'rgba(0,0,0,.3)');
  R2(mc,x+5,y+9,22,14,'#e8b83a');R2(mc,x+5,y+9,22,3,'#f8d86a');R2(mc,x+5,y+20,22,3,'#3a3a3a');
  R2(mc,x+9,y+12,14,4,'#2a3a4a');R2(mc,x+9,y+17,14,4,'#2a3a4a');
  R2(mc,x+5,y+9,3,14,'#1a1a1a');R2(mc,x+24,y+9,3,14,'#1a1a1a');
  for(let k=0;k<4;k++)R2(mc,x+8+k*4,y+14,2,2,k%2?'#1a1a1a':'#f0f0f0');
  R2(mc,x+12,y+6,8,3,'#f0f0f0');R2(mc,x+13,y+7,6,1,'#c02828')}
 if(t===64){/* cartel publicitario: dos postes y un tablero con anuncio */
  R2(mc,x+4,y+26,24,3,'rgba(0,0,0,.3)');
  R2(mc,x+8,y+14,3,12,'#4a4a4a');R2(mc,x+21,y+14,3,12,'#4a4a4a');
  const col=['#c02828','#2a6fb4','#d9b13b'][(hs(tx,ty,61)*3)|0];
  R2(mc,x+4,y+2,24,12,col);R2(mc,x+4,y+2,24,2,'#f0f0f0');R2(mc,x+4,y+12,24,2,'#2a2a2a');
  R2(mc,x+8,y+5,16,2,'rgba(240,240,230,0.9)');R2(mc,x+8,y+8,10,2,'rgba(240,240,230,0.7)');
  R2(mc,x+20,y+5,4,4,'#ffd166')}
 if(t===65){/* boca de incendios: cuerpo rojo con tapas y base */
  R2(mc,x+10,y+26,12,3,'rgba(0,0,0,.3)');
  R2(mc,x+12,y+22,8,4,'#8a8a8a');R2(mc,x+11,y+10,10,12,'#c02828');R2(mc,x+11,y+10,3,12,'#e8503a');
  R2(mc,x+10,y+7,12,3,'#a02020');R2(mc,x+13,y+4,6,3,'#c02828');
  R2(mc,x+9,y+14,2,3,'#8a8a8a');R2(mc,x+21,y+14,2,3,'#8a8a8a');R2(mc,x+14,y+13,4,3,'#f0f0f0')}
 /* --- PILOTO: vehículos y objetos con los sprites EXACTOS de la
    imagen IA (sedán, camioneta y camión cenitales; caneca, barrera,
    pallets y cono). Los horizontales son el mismo sprite girado. --- */
 if((t>=66&&t<=72)||t===77){
  const vert=(t===66||t===68||t===70||t===71);
  const img=PILOT_SPRITES[(t===67||t===68)?'camioneta':(t===69||t===70)?'camion':'sedan'];
  if(img&&img.complete&&img.naturalWidth){
   if(vert){
    const up=M[ty-1]&&M[ty-1][tx]===t;
    mc.drawImage(img,0,up?img.naturalHeight/2:0,img.naturalWidth,img.naturalHeight/2,x+3,y,26,32);
   }else{
    const lf=M[ty][tx-1]===t;
    mc.save();mc.beginPath();mc.rect(x,y,T,T);mc.clip();
    mc.translate(x+(lf?-16:48),y+16);mc.rotate(Math.PI/2);
    mc.drawImage(img,-13,-32,26,64);
    mc.restore();
   }
  }
 }
 if(t>=73&&t<=76){
  const img=PILOT_SPRITES[t===73?'caneca':t===74?'barrera':t===75?'pallets':'cono'];
  if(img&&img.complete&&img.naturalWidth){
   const sc=Math.min(30/img.naturalWidth,30/img.naturalHeight);
   const w=img.naturalWidth*sc,h=img.naturalHeight*sc;
   mc.drawImage(img,x+(32-w)/2,y+32-h-1,w,h);
  }
 }
 if(t===81){/* montículo de la cueva: roca y tierra con hierba arriba */
  R2(mc,x+6,y+14,4,3,'#3a2c1e');R2(mc,x+20,y+18,5,3,'#3a2c1e');R2(mc,x+14,y+9,3,2,'#8a6f4e');
  R2(mc,x+11,y+22,3,2,'#2e2118')}
 if(t===80){/* boca de la cueva: 2 casillas VERTICALES, la de abajo a ras de suelo y la de arriba pegada a la montañita */
  if(!(M[ty-1]&&M[ty-1][tx]===80)){R2(mc,x+2,y+2,28,60,'#000000');R2(mc,x+6,y+7,20,53,'#050505')}}
 if(t===84){/* estalagmita */
  R2(mc,x+10,y+24,12,4,'rgba(0,0,0,.35)');R2(mc,x+13,y+10,6,16,'#5a544c');R2(mc,x+15,y+5,2,7,'#6a645c');R2(mc,x+13,y+16,2,4,'#7a746c')}
 if(t===85){/* cristales decorativos */
  R2(mc,x+9,y+24,14,3,'rgba(0,0,0,.35)');R2(mc,x+13,y+10,3,15,'#7ad8e8');R2(mc,x+18,y+14,3,11,'#b06ac0');R2(mc,x+10,y+17,2,8,'#5ab8d8');R2(mc,x+14,y+11,1,5,'#e8fbff')}
 if(t===86||t===87){/* cofre (cerrado/abierto), 4 colores: madera, verde, azul, morado */
  const CHC=[['#6a4a22','#7a5a2a','#4a3416','#8a6a34'],['#3f5a2a','#4f7036','#2c4020','#5f8444'],['#2f4a6a','#3d5f86','#22384f','#4d739e'],['#4f3566','#654582','#38254a','#75559c']];
  const cc=CHC[(typeof curChestMap!=='undefined'&&curChestMap[tx+','+ty])?curChestMap[tx+','+ty].type:0];
  R2(mc,x+5,y+25,22,3,'rgba(0,0,0,.4)');R2(mc,x+6,y+14,20,12,cc[0]);R2(mc,x+6,y+10,20,6,cc[1]);R2(mc,x+6,y+19,20,2,cc[2]);
  if(t===86){R2(mc,x+14,y+15,4,6,'#d9b13b');R2(mc,x+15,y+17,2,2,'#5a4a10')}else{R2(mc,x+6,y+7,20,4,cc[3]);R2(mc,x+9,y+12,14,3,'#d9b13b')}}
 if(t===88){/* llave de cobre */
  if(drawSpr55Fit(mc,'llave_cobre',x+16,y+24,26,18))return;
  R2(mc,x+8,y+15,4,4,'#d9b13b');R2(mc,x+12,y+16,10,2,'#d9b13b');R2(mc,x+19,y+18,2,3,'#d9b13b');R2(mc,x+22,y+18,2,3,'#d9b13b')}
 if(t===98){/* escalera de mano superficial: brazos completos, sin rectángulos negros en la base. La que baja al laberinto del lanzallamas va en turquesa brillante. */
  const _turquesa=typeof esEscaleraLaberinto==='function'&&esEscaleraLaberinto(tx,ty);
  /* Mi escalera de bajada dentro de una cueva multi-piso va en dorado
     vivo con marco de luz: la gris se perdia en la oscuridad del
     laberinto y parecia que el piso siguiente no tenia entrada. */
  const _bajada=typeof inCave!=='undefined'&&inCave&&typeof caveDownLadder!=='undefined'&&caveDownLadder&&caveDownLadder[0]===tx&&caveDownLadder[1]===ty;
  const _osc=_turquesa?'#087f78':_bajada?'#8a5a10':'#4c5157',_cla=_turquesa?'#00e5d4':_bajada?'#ffd166':'#aeb4ba';
  if(_bajada){R2(mc,x+1,y+1,30,30,'rgba(255,190,70,.28)');R2(mc,x+3,y+3,26,26,'#3a2408')}
  else R2(mc,x+3,y+3,26,26,'#120b06');
  R2(mc,x+6,y+6,20,20,'#050302');
  R2(mc,x+9,y-7,4,38,_osc);R2(mc,x+9,y-7,3,38,_cla);R2(mc,x+19,y-7,4,38,_osc);R2(mc,x+19,y-7,3,38,_cla);
  for(let k=0;k<4;k++){R2(mc,x+9,y+5+k*7,14,3,_cla);R2(mc,x+9,y+7+k*7,14,1,_osc);if(k%2===0)R2(mc,x+13,y+5+k*7,3,2,_turquesa?'#8ffff2':_bajada?'#fff3c4':'#b06a32')}
  if(_bajada){/* flechitas hacia abajo a los lados del hueco */
   R2(mc,x+1,y+12,4,3,_cla);R2(mc,x+2,y+15,2,3,_cla);
   R2(mc,x+27,y+12,4,3,_cla);R2(mc,x+28,y+15,2,3,_cla)}}
 if(t===99){/* escalera interior vertical: se usa solo desde la base de suelo */
  R2(mc,x+9,y,4,32,'#4c5157');R2(mc,x+9,y,3,32,'#aeb4ba');R2(mc,x+19,y,4,32,'#4c5157');R2(mc,x+19,y,3,32,'#aeb4ba');for(let k=0;k<4;k++)R2(mc,x+9,y+4+k*8,14,3,'#aeb4ba');if(!(M[ty-1]&&M[ty-1][tx]===99)){R2(mc,x+7,y-3,8,4,'#aeb4ba');R2(mc,x+17,y-3,8,4,'#aeb4ba')}if(!(M[ty+1]&&M[ty+1][tx]===99))R2(mc,x+6,y+29,20,3,'rgba(0,0,0,.35)')}
 if(t===89){/* salida interior antigua: baldosas oscuras */
  R2(mc,x,y,T,T,'#000000')}
}
/* Pinta un solo tile en el `mc` actual (un trozo). El mar (19) y la arena
   (20) NO se pintan por tiles: los pinta la forma suave de la isla.
   Cerca de la costa, el fondo se recorta a la forma de hierba y el objeto
   a la costa, para que ningún cuadrado asome al mar. */
function paintTileDraw(tx,ty){const t=M[ty][tx];
 if(t>=94&&t<=97){const fv=(typeof floorVar!=='undefined'?floorVar[tx+','+ty]:0)||0;
 if(fv){let fb=(typeof floorBase!=='undefined'?floorBase[tx+','+ty]:undefined);if(fb===undefined||fb>=94&&fb<=97){const soil=groundSoil(tx,ty);fb=soil==='sand'?32:soil==='swamp'?41:0}M[ty][tx]=fb;_plainGround=true;paintTileDraw(tx,ty);_plainGround=false;M[ty][tx]=t}
 drawFloorPiece(tx,ty,t);if(typeof bloodStains!=='undefined'&&bloodStains.floor[tx+','+ty])for(const p of stainSplatter(tx,ty))R2(mc,tx*T+p[0],ty*T+p[1],p[2],p[3],'#7a0e1c');return}
 if(typeof inTestZone!=='undefined'&&inTestZone&&t!==90&&t!==91&&t!==92&&t!==93){drawFloorPiece(tx,ty,95);paintObject(tx,ty);return} /* suelo gris también bajo árboles/minas/carteles */
 if(typeof inBunker!=='undefined'&&inBunker){paintBunkerTile(tx,ty);return}
 if(t===109||t===110||t===122||t===121||t===123||t===124){M[ty][tx]=0;paintGround(tx,ty);M[ty][tx]=t;if(t===122)paintBunkerHatchOut(tx,ty);return} /* valla: se dibuja alta con Y-sort, no horneada */ /* el edificio se dibuja por frame con Y-sort */
 if(inCave){if(t===43||t===4||t===17){M[ty][tx]=82;paintGround(tx,ty);M[ty][tx]=t}else paintGround(tx,ty);paintObject(tx,ty);return}
 if(t===90||t===91||t===92||t===93){
  /* El suelo bajo mi muro, mi puerta o sus escombros es el suelo
     de verdad de mi bioma, el mismo cesped, arena o pantano de
     alrededor: antes pintaba un color plano y al explotar el muro
     quedaba una franja verde simple con bordes rectos de tile. */
  if(typeof inTestZone!=='undefined'&&inTestZone)R2(mc,tx*T,ty*T,T,T,'#7a7a7e');
  else if(typeof floorUnder!=='undefined'&&floorUnder[tx+','+ty])drawFloorPiece(tx,ty,floorUnder[tx+','+ty]);
  else paintGround(tx,ty);const x=tx*T,y=ty*T;const wr=wallRot[tx+','+ty]||0;const prof=wr===1||wr===2||wr===4;if(t===90&&prof){const isP=(a,b)=>M[b]&&M[b][a]===90&&[1,2,4].includes(wallRot[a+','+b]);R2(mc,x,y,32,32,'#80572c');const B=5;if(!isP(tx,ty-1))R2(mc,x,y,32,B,'#9b6b35');if(!isP(tx,ty+1))R2(mc,x,y+32-B,32,B,'#9b6b35');if(!isP(tx-1,ty))R2(mc,x,y,B,32,'#9b6b35');if(!isP(tx+1,ty))R2(mc,x+32-B,y,B,32,'#9b6b35')}else if(t===90){R2(mc,x,y,32,12,'#80572c');R2(mc,x,y,32,4,'#9b6b35');R2(mc,x,y+10,32,2,'#9b6b35');R2(mc,x,y+12,32,20,'#6b4423');R2(mc,x+4,y+14,5,16,'#a8763a');R2(mc,x+11,y+14,5,16,'#8a5f30');R2(mc,x+18,y+14,5,16,'#a8763a');R2(mc,x+25,y+14,4,16,'#8a5f30');R2(mc,x,y+20,32,3,'#4a2f14');R2(mc,x,y+29,32,3,'#4a2f14');const lfF=M[ty][tx-1]===90&&!wallRot[(tx-1)+','+ty],rtF=M[ty][tx+1]===90&&!wallRot[(tx+1)+','+ty];if(!lfF)R2(mc,x,y,4,12,'#9b6b35');if(!rtF)R2(mc,x+28,y,4,12,'#9b6b35');if(typeof bloodStains!=='undefined'&&bloodStains.wall[tx+','+ty])for(const p of stainSplatter(tx,ty))R2(mc,x+p[0],y+10+p[1],p[2],p[3],'#7a0e1c')}else if(t===91){
   /* Escombros de mi material sobre el suelo de mi bioma, con
      manchas negras y tierrita irregular de la explosion o la
      caida: motitas sueltas por semilla, sin circulos, sin
      rectangulos y sin lineas rectas de tile. */
   for(let k=0;k<16;k++){
    const sx=x+2+(hs(tx,ty,k+3100)*27|0),sy=y+3+(hs(tx,ty,k+3200)*26|0);
    R2(mc,sx,sy,2+(hs(tx,ty,k+3300)*4|0),1+(hs(tx,ty,k+3400)*2|0),
     k%3===0?'#1c1a16':k%3===1?'rgba(28,24,18,.75)':'rgba(92,68,44,.8)');
    if(k%4===0)R2(mc,sx+2,sy+2,2,1,'rgba(20,18,14,.6)');
   }
   const _mat=(typeof wallMatAt==='function')?wallMatAt(tx,ty):'madera';
   const _pal={madera:['#6b4423','#8a5f30','#a8763a','#4a2f14'],
    piedra:['#6e6a62','#8a857a','#a39d90','#4c4842'],
    ladrillo:['#8a4526','#b85a38','#d07a52','#5e2e18'],
    hierro:['#3c4048','#565c66','#7a828e','#262a30']}[_mat]||['#6b4423','#8a5f30','#a8763a','#4a2f14'];
   R2(mc,x+2,y+24,28,4,_pal[0]);R2(mc,x+4,y+20,20,4,_pal[1]);
   R2(mc,x+7,y+16,13,4,_pal[2]);R2(mc,x+3,y+27,6,3,_pal[3]);R2(mc,x+23,y+27,6,3,_pal[3]);
   R2(mc,x+6,y+13,5,3,_pal[1]);R2(mc,x+18,y+12,4,3,_pal[2]);
   R2(mc,x+11,y+22,3,2,_pal[3]);R2(mc,x+22,y+19,3,2,_pal[0]);
  }return}
 if(t===19||t===20){
  /* Nada por tile (líneas cuadradas
     en el mar). El mar, el agua somera y la arena salen solo de la
     forma continua y del campo firmado en paintSeaAndIsland; pintar
     el tile 19/20 por su cuenta dejaba cortes rectos de tile. */
  return}
 const x=tx*T+16,y=ty*T+16,dx=x-islandCX,dy=y-islandCY;
 const wat=(t===37||t===38||t===39||t===40||t===43||t===100);
 if(wat){/* agua y puente: el suelo se recorta a la COSTA (no a la hierba)
   para que el río llegue al mar siguiendo la curva suave; el objeto
   (cascada, puente) se dibuja sin recorte. Las baldosas de lago (43),
   arroyo (43) y poza (40) se recortan a SU forma suave (v2026-11-24b):
   el agua se ve como una masa continua con su borde de arena/barro,
   no como cuadrados; el puente sobre el lago/arroyo también. */
  if(t===43||t===40||t===100){
   let clipped=false;
   mc.save();mc.beginPath();
   if(t===43){if(lakeIn(tx,ty)){lakePath(mc,0);clipped=true}else if(streamRows.length){streamPoly(mc,0);clipped=true}}
   else if(swampPools.length){for(const p of swampPools)poolPath(mc,p,0);clipped=true}
   paintGround(tx,ty); /* base del bioma fuera de la forma, sin parches */
   if(clipped)mc.clip();
   paintObject(tx,ty);mc.restore();
   return}
  if(t===37||t===39){/* río y su cascada: recortados a la forma suave del río */
   paintGround(tx,ty);
   mc.save();mc.beginPath();riverPoly(mc,0);mc.clip();
   if((MAPN>600&&coastField&&coastField[ty*MW+tx]<2)||(MAPN<=600&&Math.hypot(dx,dy)>=islandR(Math.atan2(dy,dx))-sandW(Math.atan2(dy,dx))-24)){mc.beginPath();coastPath(mc,18);mc.clip()}
   paintObject(tx,ty);mc.restore();
   return}
  if(t===38&&(M[ty][tx-1]===37||M[ty][tx+1]===37||(M[ty-1]&&M[ty-1][tx]===37)||(M[ty+1]&&M[ty+1][tx]===37)||(M[ty-1]&&M[ty-1][tx]===39)||(M[ty+1]&&M[ty+1][tx]===39))){
   mc.save();mc.beginPath();riverPoly(mc,RIVER_BANK_W);mc.clip();paintGround(tx,ty);mc.restore();paintObject(tx,ty);
   return}
  if(t===38&&(M[ty][tx-1]===43||M[ty][tx+1]===43||(M[ty-1]&&M[ty-1][tx]===43)||(M[ty+1]&&M[ty+1][tx]===43))){
   mc.save();mc.beginPath();lakePath(mc,0);if(streamRows.length)streamPoly(mc,0);mc.clip();paintGround(tx,ty);mc.restore();paintObject(tx,ty);
   return}
 if((MAPN>600&&coastField&&coastField[ty*MW+tx]<2)||(MAPN<=600&&Math.hypot(dx,dy)>=islandR(Math.atan2(dy,dx))-sandW(Math.atan2(dy,dx))-24)){
   mc.save();coastPath(mc,18);mc.clip();paintGround(tx,ty);mc.restore();paintObject(tx,ty);
  }else{paintGround(tx,ty);paintObject(tx,ty)}
  return}
 /* Tierra junto al lago/arroyo/poza (v2026-11-24b): el suelo y el objeto
    se recortan a FUERA de la forma suave (con su anillo): ningún
    cuadrado de hierba o pantano tapa el borde ni muerde el agua. El
    recorte es rectángulo menos agua (evenodd), un clip por cuerpo, que
    se intersectan: así el solape lago-arroyo en la desembocadura queda
    bien (con un solo clip evenodd el solape contaría doble y se
    pintaría). El rectángulo lleva 32 px de margen para que quepa lo
    que el objeto sobresale de su baldosa; el faro y el mástil, que
    sobresalen mucho más, se dibujan sin recorte, como en la costa. */
 const lkN=lakeNear(tx,ty),stN=streamNear(tx,ty),plN=poolsNear(tx,ty),rvN=riverNear(tx,ty);
 if(lkN||stN||plN.length||rvN){
  const cutWater=()=>{
   mc.beginPath();mc.rect(tx*T-32,ty*T-32,T+64,T+64);
   if(lkN)lakePath(mc,0); /* sin anillo: orilla = pluma semitransparente */
   mc.clip('evenodd');
   if(stN){mc.beginPath();mc.rect(tx*T-32,ty*T-32,T+64,T+64);streamPoly(mc,0);mc.clip('evenodd')}
   if(rvN){mc.beginPath();mc.rect(tx*T-32,ty*T-32,T+64,T+64);riverPoly(mc,0);mc.clip('evenodd')}
   for(const p of plN){mc.beginPath();mc.rect(tx*T-32,ty*T-32,T+64,T+64);poolPath(mc,p,0);mc.clip('evenodd')}};
  mc.save();cutWater();paintGround(tx,ty);mc.restore();
  if(t===28||t===29)paintObject(tx,ty);
  else{mc.save();cutWater();paintObject(tx,ty);mc.restore()}
  return}
 if((MAPN>600&&coastField&&coastField[ty*MW+tx]<coastSandField[ty*MW+tx]+4.5)||(MAPN<=600&&Math.hypot(dx,dy)>=islandR(Math.atan2(dy,dx))-sandW(Math.atan2(dy,dx))-110)){
  /* Recorte al contorno real del campo: suelo no arenoso a la forma
     interior de arena; suelo arenoso a la costa. Sin cuadrados. */
  mc.save();
  if(MAPN>600&&groundSoil(tx,ty)==='sand'&&coastField[ty*MW+tx]<=coastSandField[ty*MW+tx]+0.1){
   /* Suelo arenoso DENTRO de la banda de playa: solo en el anillo
      evenodd entre costa y borde interior; el cuadrado entero de
      arena sobre la hierba era el parche rectangular (2026-12-15).
      Ojo: si el tile arenoso ya está tierra adentro (desierto tras
      la banda), NO se recorta: recortarlo dejaba sin pintar su parte
      interior y se veía el verde plano #425c30 de fondo como un
      rectángulo oscuro sobre la arena (captura desierto 2026-12-15). */
   mc.beginPath();coastPath(mc,2,true);sandPath(mc,1,true);mc.clip('evenodd');
   paintGround(tx,ty);
  }else if(MAPN>600&&groundSoil(tx,ty)==='sand'){
   paintGround(tx,ty); /* desierto interior: tile entero, sin recorte */
  }else{sandPath(mc,1);mc.clip();paintGround(tx,ty)}
  mc.restore();
  /* Faro y naufragio: el objeto se dibuja SIN recorte de costa, porque
     la torre (68 px) y el mástil sobresalen del tile y el recorte los
     cortaría; el suelo ya quedó recortado a la forma de la isla. */
  if(t===28||t===29)paintObject(tx,ty);
  else{mc.save();coastPath(mc,14);mc.clip();paintObject(tx,ty);mc.restore()}
 }else{paintGround(tx,ty);paintObject(tx,ty)}
}
/* El mapa se pinta por trozos en buildMap() (isla procedural) y perezosamente
   al acercarse la cámara. */
/* Repinta una baldosa suelta (barril/caja destruido o repuesto): en el mapa
   por trozos basta con invalidar los trozos afectados; se repintan
   perezosamente en el próximo cuadro. El mar (19) y la arena (20) no se
   pintan por tiles, así que no invalidan nada. */
function paintTile(tx,ty){if(M[ty])invalidateTileChunks(tx,ty)} /* tambien al volver a arena: si no, la caja rota seguia pintada */

/* --- CUEVA INTERIOR (muestra) ---
   Mapa separado: fondo negro (83) donde no hay cueva, suelo de roca
   (82). Cámaras irregulares (elipses deformadas con ondas, como el
   lago) unidas por túneles de borracho de 3 casillas. Bifurcación:
   rama corta de exploración (con la llave) y rama principal al cofre.
   Sin oleadas dentro: solo unos pocos zombis separados. */

/* ---------- SISTEMA DE CUEVAS (15 tipos, 5 tamaños) ----------
   Distribución, tamaños y cantidad salen de la semilla del mapa.
   Tamaños: 1 pequeña, 2 mediana, 3 grande, 4 muy grande, 5 gigante;
   abundan más las medianas y grandes. Cada cueva es un mapa propio;
   su escalera de superficie lleva a su interior y sale por el mismo
   punto. Las cuevas grandes pueden tener una segunda salida cuyo
   interior está en espejo exacto de la superficie. */
const CAVE_SIZES=[[90,65],[140,100],[200,140],[260,180],[340,230]];
const CAVE_TYPES=['borracho','automata','ruido','voronoi','rio','camaras','coral','grietas','anillos','espiral','laberinto','bsp','cuartos','prim','fortaleza'];
/* Mini-biomas de cueva: color de pared y decoración propia por tema. */
const CAVE_THEMES=[
 {n:'cafe',f1:'#6a4a30',f1t:'#7a5a3a',sp1:'#54382a',sp2:'#8a6a44',mid:'#54382a',midB:'#5f4028',edge:'#2a1d12',side:'#241a12',sideSp:'#3a2c1e',dark:'#20160f',plant:['#3a5a30','#4a6a3a','#5a7a44'],mush:'#8a6a4a',crystal:['#a8906a','#c8b088'],vein:'#55432f'},
 {n:'verde',f1:'#4a6a3a',f1t:'#5c7c46',sp1:'#354f2a',sp2:'#6a8a52',mid:'#354f2a',midB:'#3f5c30',edge:'#1d2a16',side:'#18240f',sideSp:'#2c4020',dark:'#141f10',plant:['#2f6a34','#3f8a44','#5aa854'],mush:'#5a9a4a',crystal:['#7ac86a','#a8e89a'],vein:'#2c4a26'},
 {n:'azul',f1:'#3a5a7a',f1t:'#4a6c8e',sp1:'#2a425a',sp2:'#5c7f9e',mid:'#2a425a',midB:'#324f6a',edge:'#16222f',side:'#121e2a',sideSp:'#24384c',dark:'#0f1824',plant:['#3a6a7a','#4a8a9a','#6aaaba'],mush:'#5a8aaa',crystal:['#6ac8e8','#a8e8f8'],vein:'#2a4a66'},
 {n:'volcan',f1:'#4a2a22',f1t:'#5c362a',sp1:'#331b16',sp2:'#8a4a2a',mid:'#331b16',midB:'#3e231c',edge:'#241009',side:'#1c0d07',sideSp:'#3a1c10',dark:'#170b08',plant:['#6a3a26','#8a4a2a','#a85c34'],mush:'#a84a3a',crystal:['#e86a3a','#f8a86a'],vein:'#e85c2a'},
 {n:'hielo',f1:'#7a9ab8',f1t:'#8fb0cc',sp1:'#5c7c9c',sp2:'#b8d4ec',mid:'#5c7c9c',midB:'#6a8aa8',edge:'#2a4258',side:'#22364a',sideSp:'#3c5a78',dark:'#1c2c3c',plant:['#8ab8d8','#a8cce8','#c8e4f8'],mush:'#a8c8e8',crystal:['#c8ecf8','#ffffff'],vein:'#e8f4fc'}
];
let curTheme=0;
function caveRng(seed){let a=(seed>>>0)||1;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}}
/* Mis 3 cuevas especiales de obsidiana y cristal: las elijo por la
   semilla de contenido entre las cuevas comunes (prefiero las que no
   sean las mas chicas), asi son siempre las mismas 3 en la misma
   partida, tambien en partidas viejas, sin guardar nada nuevo. Cada
   una tiene un segundo piso hacia abajo donde viven las vetas. */
let _caveEspKey='',_caveEspSet=null;
function caveEspecialIdxs(){
 const key=(typeof contentSeed!=='undefined'?contentSeed:0)+':'+CAVES.length;
 if(_caveEspSet&&_caveEspKey===key)return _caveEspSet;
 const cand=CAVES.filter(c=>c&&!c.guaranteed&&!c.excav);
 const grandes=cand.filter(c=>(c.size||1)>=2);
 const pool=grandes.length>=3?grandes:cand;
 const hash=idx=>{let h=((typeof contentSeed!=='undefined'?contentSeed:0)>>>0)^Math.imul(idx+1,2654435761)^0x51ab3;
  h=Math.imul(h^(h>>>15),2246822519);h^=h>>>13;h=Math.imul(h,3266489917);h^=h>>>16;return(h>>>0)/4294967296};
 _caveEspSet=new Set(pool.slice().sort((a,b)=>hash(a.idx)-hash(b.idx)).slice(0,3).map(c=>c.idx));
 _caveEspKey=key;return _caveEspSet;
}
function caveEsEspecial(cave){return!!(cave&&!cave.guaranteed&&!cave.excav&&caveEspecialIdxs().has(cave.idx))}
function cavePisos(cave){return cave&&cave.guaranteed?3:caveEsEspecial(cave)?2:1}
/* Clave de estado por cueva y piso: el piso 1 comun conserva su
   clave vieja para no perder cofres ni zombis de partidas guardadas. */
function caveFloorKey(cave,floor){return(cave.guaranteed||(floor||1)>1)?cave.idx+':'+(floor||1):String(cave.idx)}
function caveGatherKey(tx,ty){return'cave'+(curCave?caveFloorKey(curCave,curFloor||1):0)+':'+tx+','+ty}
function caveNoise(x,y,s){const n=Math.sin(x*127.1+y*311.7+s*74.7)*43758.5453;return n-Math.floor(n)}
function caveVNoise(x,y,s){const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);const a=caveNoise(xi,yi,s),b=caveNoise(xi+1,yi,s),c=caveNoise(xi,yi+1,s),d=caveNoise(xi+1,yi+1,s);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v}
function caveFbm(x,y,s){return 0.55*caveVNoise(x,y,s)+0.3*caveVNoise(x*2.1,y*2.1,s+9)+0.15*caveVNoise(x*4.3,y*4.3,s+27)}
function buildCaveMap(cave,floor){
 floor=floor||1;
 const especial=caveEsEspecial(cave);
 const baseSize=cave.guaranteed?[[90,65],[200,140],[340,230]][floor-1]:CAVE_SIZES[cave.size-1];
 /* Mi segundo piso especial: misma forma geometrica de la cueva,
    un poco mas grande que el primero. */
 const [W,H]=(especial&&floor===2)?[Math.round(baseSize[0]*1.22),Math.round(baseSize[1]*1.22)]:baseSize;
 const rng=caveRng((terrainSeed^Math.imul(cave.idx+1,2654435761)^Math.imul(cave.type+7,97)^Math.imul(floor,40503))>>>0);
 const g=[];for(let y=0;y<H;y++)g.push(new Array(W).fill(83));
 const carve=(x,y,r=1)=>{for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){if(i*i+j*j>r*r+1)continue;const xx=x+i,yy=y+j;if(xx>0&&yy>0&&xx<W-1&&yy<H-1)g[yy][xx]=82}};
 const tunnel=(x0,y0,x1,y1,r=1,wob=0.35)=>{let x=x0,y=y0,gd=0;while((x!==x1||y!==y1)&&gd++<6000){carve(x,y,r);if(rng()<wob){if(rng()<0.5)x+=rng()<0.5?-1:1;else y+=rng()<0.5?-1:1}else if(Math.abs(x1-x)>Math.abs(y1-y))x+=Math.sign(x1-x);else y+=Math.sign(y1-y);x=Math.max(1,Math.min(W-2,x));y=Math.max(1,Math.min(H-2,y))}carve(x1,y1,r)};
 const largest=()=>{const seen=new Set();let best=[];for(let y=0;y<H;y++)for(let x=0;x<W;x++){if(g[y][x]!==82||seen.has(x+','+y))continue;const comp=[],q=[[x,y]];seen.add(x+','+y);for(let qi=0;qi<q.length;qi++){const [cx,cy]=q[qi];comp.push([cx,cy]);for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=cx+dx,ny=cy+dy,k=nx+','+ny;if(g[ny]&&g[ny][nx]===82&&!seen.has(k)){seen.add(k);q.push([nx,ny])}}}if(comp.length>best.length)best=comp}for(let y=0;y<H;y++)g[y].fill(83);for(const [x,y] of best)g[y][x]=82;return best};
 const erode=(rounds)=>{for(let k=0;k<rounds;k++){const add=[];for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){if(g[y][x]===82)continue;let n=0;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)if(g[y+j][x+i]===82)n++;if(n>=5&&rng()<0.7)add.push([x,y])}for(const [x,y] of add)g[y][x]=82}};
 const scale=Math.max(0.6,Math.min(2.2,(W*H)/(140*100)));
 const gen={
  borracho(){for(let wI=0;wI<5;wI++){let x=20+((rng()*(W-40))|0),y=15+((rng()*(H-30))|0);for(let s=0;s<2600*scale;s++){carve(x,y,rng()<0.3?2:1);x+=((rng()*3)|0)-1;y+=((rng()*3)|0)-1;x=Math.max(2,Math.min(W-3,x));y=Math.max(2,Math.min(H-3,y))}}},
  automata(){for(let y=0;y<H;y++)for(let x=0;x<W;x++)g[y][x]=rng()<0.48?82:83;for(let it=0;it<4;it++){const ng=g.map(r=>r.slice());for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){let n=0;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)if(g[y+j][x+i]===82)n++;n-=g[y][x]===82?1:0;ng[y][x]=((g[y][x]===82&&n>=3)||(g[y][x]!==82&&n>=5))?82:83}for(let y=0;y<H;y++)g[y]=ng[y]}},
  ruido(){const s=1+((rng()*999)|0);for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(caveFbm(x/16,y/16,s)>0.52)g[y][x]=82;erode(1)},
  voronoi(){const pts=[];for(let i=0;i<16*scale;i++)pts.push([8+((rng()*(W-16))|0),8+((rng()*(H-16))|0)]);for(let y=0;y<H;y++)for(let x=0;x<W;x++){let d0=1e9,d1=1e9;for(const [px,py] of pts){const d=Math.hypot(x-px,y-py);if(d<d0){d1=d0;d0=d}else if(d<d1)d1=d}if(d1-d0>3.2&&d0<15)g[y][x]=82}for(let i=0;i<pts.length-1;i++)tunnel(pts[i][0],pts[i][1],pts[i+1][0],pts[i+1][1],1,0.3)},
  rio(){let y=H>>1;const pts=[];for(let x=2;x<W-3;x++){pts.push([x,y]);carve(x,y,rng()<0.4?3:2);y+=((rng()*3)|0)-1;y=Math.max(6,Math.min(H-7,y))}for(let i=0;i<6;i++){const [sx,sy]=pts[(rng()*pts.length)|0];tunnel(sx,sy,Math.max(2,Math.min(W-3,sx+((rng()*50)|0)-25)),Math.max(2,Math.min(H-3,sy+(rng()<0.5?-1:1)*(12+((rng()*18)|0)))),1,0.45)}},
  camaras(){const centers=[];for(let i=0;i<11*scale;i++){const cx=12+((rng()*(W-24))|0),cy=10+((rng()*(H-20))|0),rx=6+((rng()*9)|0),ry=4+((rng()*6)|0);centers.push([cx,cy]);for(let y=cy-ry;y<=cy+ry;y++)for(let x=cx-rx;x<=cx+rx;x++){if(x<1||y<1||x>=W-1||y>=H-1)continue;const d=((x-cx)/rx)**2+((y-cy)/ry)**2+(caveFbm(x/7,y/7,cx)-0.5)*0.5;if(d<1)g[y][x]=82}}for(let i=0;i<centers.length-1;i++)tunnel(centers[i][0],centers[i][1],centers[i+1][0],centers[i+1][1],1,0.4)},
  coral(){const cx=W>>1,cy=H>>1;carve(cx,cy,2);let filled=40;const target=2600*scale;while(filled<target){let x=2+((rng()*(W-4))|0),y=2+((rng()*(H-4))|0);for(let s=0;s<3000;s++){if(g[y][x+1]===82||g[y][x-1]===82||g[y+1][x]===82||g[y-1][x]===82){carve(x,y,1);filled+=3;break}x+=((rng()*3)|0)-1;y+=((rng()*3)|0)-1;if(x<2||y<2||x>=W-2||y>=H-2)break}}erode(1)},
  grietas(){for(let i=0;i<9*scale;i++){let x=10+((rng()*(W-20))|0),y=8+((rng()*(H-16))|0),ang=rng()*6.28;const len=60+((rng()*80)|0);for(let s=0;s<len;s++){carve(x,y,rng()<0.3?2:1);ang+=rng()-0.5;x+=Math.round(Math.cos(ang));y+=Math.round(Math.sin(ang));x=Math.max(2,Math.min(W-3,x));y=Math.max(2,Math.min(H-3,y))}}},
  anillos(){const cx=W>>1,cy=H>>1,s=1+((rng()*99)|0),k=Math.min(W,H)/90;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const d=Math.hypot(x-cx,(y-cy)*1.3)+(caveFbm(x/9,y/9,s)-0.5)*14*k;if(d<8*k||(d>14*k&&d<20*k)||(d>27*k&&d<34*k)||(d>42*k&&d<48*k))g[y][x]=82}for(const a of [0.4,2.2,3.9,5.5])tunnel(cx,cy,Math.round(cx+Math.cos(a)*46*k),Math.round(cy+Math.sin(a)*34*k),1,0.3)},
  espiral(){const cx=W>>1,cy=H>>1,s=1+((rng()*99)|0),k=Math.min(W,H)/90;for(let t=0;t<1800;t++){const a=t*0.016,r=(3+t*0.028)*k;carve(Math.round(cx+Math.cos(a)*r+(caveFbm(t/40,3,s)-0.5)*7),Math.round(cy+Math.sin(a)*r*0.72+(caveFbm(7,t/40,s)-0.5)*7),1)}carve(cx,cy,4)},
  laberinto(){const CS=4,COLS=Math.floor((W-8)/CS),ROWS=Math.floor((H-8)/CS);const cellX=c=>4+c*CS+2,cellY=r=>4+r*CS+2;const seen=new Set(['1,1']),stack=[[1,1]];carve(cellX(1),cellY(1),1);while(stack.length){const [cx,cy]=stack[stack.length-1];const opts=[];for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=cx+dx,ny=cy+dy;if(nx>0&&ny>0&&nx<COLS-1&&ny<ROWS-1&&!seen.has(nx+','+ny))opts.push([nx,ny])}if(!opts.length){stack.pop();continue}const [nx,ny]=opts[(rng()*opts.length)|0];seen.add(nx+','+ny);let x=cellX(cx),y=cellY(cy);const x1=cellX(nx),y1=cellY(ny);while(x!==x1||y!==y1){carve(x,y,1);if(x!==x1)x+=Math.sign(x1-x);else y+=Math.sign(y1-y)}carve(x1,y1,1);stack.push([nx,ny])}},
  bsp(){const rooms=[];const split=(x,y,w,h,d)=>{if(d===0||w<16||h<14){const rx=x+1+((rng()*3)|0),ry=y+1+((rng()*3)|0),rw=w-2-((rng()*4)|0),rh=h-2-((rng()*4)|0);for(let yy=ry;yy<ry+rh;yy++)for(let xx=rx;xx<rx+rw;xx++)if(xx<W-1&&yy<H-1)g[yy][xx]=82;rooms.push([rx+(rw>>1),ry+(rh>>1)]);return}if(w>h){const cut=Math.floor(w/3+rng()*w/3);split(x,y,cut,h,d-1);split(x+cut,y,w-cut,h,d-1)}else{const cut=Math.floor(h/3+rng()*h/3);split(x,y,w,cut,d-1);split(x,y+cut,w,h-cut,d-1)}};split(2,2,W-4,H-4,3);for(let i=0;i<rooms.length-1;i++){const [x0,y0]=rooms[i],[x1,y1]=rooms[i+1];for(let x=Math.min(x0,x1);x<=Math.max(x0,x1);x++)carve(x,y0,0);for(let y=Math.min(y0,y1);y<=Math.max(y0,y1);y++)carve(x1,y,0)}},
  cuartos(){const rooms=[];for(let i=0;i<14*scale;i++){const rw=7+((rng()*9)|0),rh=5+((rng()*6)|0),rx=2+((rng()*(W-rw-3))|0),ry=2+((rng()*(H-rh-3))|0);for(let yy=ry;yy<ry+rh;yy++)for(let xx=rx;xx<rx+rw;xx++)g[yy][xx]=82;rooms.push([rx+(rw>>1),ry+(rh>>1)])}for(let i=0;i<rooms.length-1;i++){const [x0,y0]=rooms[i],[x1,y1]=rooms[i+1];for(let x=Math.min(x0,x1);x<=Math.max(x0,x1);x++)carve(x,y0,0);for(let y=Math.min(y0,y1);y<=Math.max(y0,y1);y++)carve(x1,y,0)}},
  prim(){const CS=4,COLS=Math.floor((W-8)/CS),ROWS=Math.floor((H-8)/CS);const cellX=c=>4+c*CS+2,cellY=r=>4+r*CS+2;const inM=new Set(['1,1']);carve(cellX(1),cellY(1),1);const walls=[[[2,1],[1,1]],[[1,2],[1,1]]];while(walls.length){const [[cx,cy],[px,py]]=walls.splice((rng()*walls.length)|0,1)[0];if(cx<1||cy<1||cx>=COLS-1||cy>=ROWS-1||inM.has(cx+','+cy))continue;inM.add(cx+','+cy);let x=cellX(px),y=cellY(py);const x1=cellX(cx),y1=cellY(cy);while(x!==x1||y!==y1){carve(x,y,1);if(x!==x1)x+=Math.sign(x1-x);else y+=Math.sign(y1-y)}carve(x1,y1,1);for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]])walls.push([[cx+dx,cy+dy],[cx,cy]])}for(let i=0;i<4;i++){const cx=8+((rng()*(W-16))|0),cy=8+((rng()*(H-16))|0);for(let yy=cy-3;yy<=cy+3;yy++)for(let xx=cx-4;xx<=cx+4;xx++)if(xx>0&&yy>0&&xx<W-1&&yy<H-1)g[yy][xx]=82}},
  fortaleza(){gen.bsp();for(let i=0;i<10;i++){const x0=4+((rng()*(W-8))|0),y0=4+((rng()*(H-8))|0),x1=4+((rng()*(W-8))|0),y1=4+((rng()*(H-8))|0);for(let x=Math.min(x0,x1);x<=Math.max(x0,x1);x++)carve(x,y0,0);for(let y=Math.min(y0,y1);y<=Math.max(y0,y1);y++)carve(x1,y,0)}}
 };
 gen[CAVE_TYPES[cave.guaranteed?[5,0,3][floor-1]:cave.type]]();
 let floors=largest();
 if(floors.length<300){gen.borracho();floors=largest()}
 /* Escaleras: base sobre suelo cercano al sur; la segunda en espejo
    exacto del vector de superficie guardado en la cueva. */
 const nearFloor=(tx,ty)=>{let best=floors[0],bd=1e18;for(const [x,y] of floors){const d=(x-tx)*(x-tx)+(y-ty)*(y-ty);if(d<bd){bd=d;best=[x,y]}}return best};
 let b1=nearFloor(Math.floor(W*0.3),H-14);b1=[Math.max(6,Math.min(W-7,b1[0])),Math.max(8,Math.min(H-8,b1[1]))];
 const placeLadder=(bx,by)=>{for(let y=by-4;y<=by-1;y++)for(let dx=-1;dx<=1;dx++)g[y][bx+dx]=83;for(let y=by-3;y<=by-1;y++)g[y][bx]=99;g[by][bx]=82;carve(bx,by+1,1);carve(bx,by+2,1);carve(bx,by+3,1)};
 let b2=null;
 if(cave.off&&!cave.guaranteed&&floor===1)b2=[Math.max(6,Math.min(W-7,b1[0]+cave.off[0])),Math.max(8,Math.min(H-8,b1[1]+cave.off[1]))];
 const stampChamber=(bx,by)=>{for(let y=by-1;y<=by+5;y++)for(let x=bx-4;x<=bx+4;x++)if(x>0&&y>0&&x<W-1&&y<H-1&&Math.hypot(x-bx,(y-by-2)*1.2)<5)g[y][x]=82};
 stampChamber(b1[0],b1[1]);if(b2)stampChamber(b2[0],b2[1]);
 placeLadder(b1[0],b1[1]);if(b2)placeLadder(b2[0],b2[1]);
 const bfs=()=>{const dist=new Map(),q=[[b1[0],b1[1]+2]];dist.set(q[0][0]+','+q[0][1],0);for(let qi=0;qi<q.length;qi++){const [x,y]=q[qi],d=dist.get(x+','+y);for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const xx=x+dx,yy=y+dy,k=xx+','+yy;if(!g[yy]||g[yy][xx]!==82||dist.has(k))continue;dist.set(k,d+1);q.push([xx,yy])}}return dist};
 let dist=bfs();
 if(!dist.size||(b2&&!dist.has(b2[0]+','+b2[1]))){const nf=nearFloor(b1[0],b1[1]+6);tunnel(b1[0],b1[1]+2,nf[0],nf[1],1,0.3);if(b2)tunnel(b1[0],b1[1]+2,b2[0],b2[1]+2,1,0.3);placeLadder(b1[0],b1[1]);if(b2)placeLadder(b2[0],b2[1]);dist=bfs()}
 /* Mi segundo piso especial nunca queda aislado: en formas como el
    coral la camara de llegada puede nacer separada del cuerpo de la
    cueva y sin camino no habria enemigos ni vetas alcanzables. Si el
    suelo alcanzable no cubre el componente principal, abro un tunel
    hasta el punto mas cercano de ese componente y repito. Solo en
    este piso nuevo: los mapas de siempre no cambian. */
 if(especial&&floor===2){
  for(let guard=0;guard<6&&dist.size<floors.length;guard++){
   let target=null,bd=1e18;
   for(const [x,y] of floors){
    if(dist.has(x+','+y))continue;
    /* lejos de la escalera: su pared de respaldo volveria a tapar
       un tunel que apunte pegado a ella */
    if(Math.abs(x-b1[0])<=3&&y>=b1[1]-6&&y<=b1[1]+2)continue;
    const d=(x-b1[0])*(x-b1[0])+(y-b1[1]-2)*(y-b1[1]-2);
    if(d<bd){bd=d;target=[x,y]}
   }
   if(!target)break;
   tunnel(b1[0],b1[1]+2,target[0],target[1],1,0.3);
   placeLadder(b1[0],b1[1]);dist=bfs();
  }
 }
 /* Río subterráneo de verdad (agua 43, no transitable) en algunas
    cuevas: serpentea con ancho variable según ruido, sin tocar las
    bases de escalera. Si corta el paso entre escaleras, se deja un
    vado de suelo cruzándolo para no bloquear la cueva. */
 /* Ríos subterráneos retirados por (2026-12-05):
    no le gustaron; volveremos a ellos más adelante. El código queda
    dormido tras esta bandera. */
 const conRio=false;
 let river=null;
 if(conRio){
  const rs=1+((rng()*999)|0);const horiz=rng()<0.6;const pts=[];
  const lejosDeBases=(x,y)=>Math.hypot(x-b1[0],y-b1[1])>5&&(!b2||Math.hypot(x-b2[0],y-b2[1])>5);
  if(horiz){let y=6+((rng()*(H-12))|0);for(let x=2;x<W-2;x+=2){pts.push([x*T+16,y*T+16,32+caveFbm(x/18,3,rs)*36]);y+=Math.round((caveFbm(x/22,7,rs)-0.5)*3);y=Math.max(4,Math.min(H-5,y))}}
  else{let x=6+((rng()*(W-12))|0);for(let y=2;y<H-2;y+=2){pts.push([x*T+16,y*T+16,32+caveFbm(3,y/18,rs)*36]);x+=Math.round((caveFbm(7,y/22,rs)-0.5)*3);x=Math.max(4,Math.min(W-5,x))}}
  river={pts,ford:new Set(),fall:rng()<0.45};
  const segDist=(px,py,a,b)=>{const vx=b[0]-a[0],vy=b[1]-a[1],wx=px-a[0],wy=py-a[1];const c1=wx*vx+wy*vy,c2=vx*vx+vy*vy;const t=c2?Math.max(0,Math.min(1,c1/c2)):0;const dx=px-(a[0]+vx*t),dy=py-(a[1]+vy*t);return[Math.hypot(dx,dy),a[2]+(b[2]-a[2])*t]};
  const inRiver=(px,py)=>{for(let i=0;i<pts.length-1;i++){const [d,w]=segDist(px,py,pts[i],pts[i+1]);if(d<w)return true}return false};
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++)if(g[y][x]===82&&lejosDeBases(x,y)&&inRiver(x*T+16,y*T+16))g[y][x]=43;
  dist=bfs();
  /* El río nunca debe cerrar la cueva: si deja suelo al otro lado, se
     abre un vado de suelo cruzándolo y se repite hasta que todo el
     suelo 82 quede alcanzable desde la escalera. */
  for(let guard=0;guard<24;guard++){
   let target=null,from=null;
   for(let y=1;y<H-1&&!target;y++)for(let x=1;x<W-1;x++){if(g[y][x]!==82||dist.has(x+','+y))continue;
    const comp=[[x,y]],seen=new Set([x+','+y]);
    for(let qi=0;qi<comp.length;qi++){const [cx,cy]=comp[qi];for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const xx=cx+dx,yy=cy+dy,k=xx+','+yy;if(g[yy]&&g[yy][xx]===82&&!dist.has(k)&&!seen.has(k)){seen.add(k);comp.push([xx,yy])}}}
    const q=comp.map(c=>[c[0],c[1],c[0],c[1]]),vis=new Set(seen);
    for(let qi=0;qi<q.length&&!target;qi++){const [cx,cy,ox,oy]=q[qi];for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const xx=cx+dx,yy=cy+dy,k=xx+','+yy;if(xx<1||yy<1||xx>=W-1||yy>=H-1)continue;if(dist.has(k)){from=[xx,yy];target=[ox,oy];break}if(!vis.has(k)){vis.add(k);q.push([xx,yy,ox,oy])}}}
    break;
   }
   if(!target)break;
   const before=g.map(r=>r.slice());tunnel(from[0],from[1],target[0],target[1],0,0.12);
   for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++)if(before[y][x]===43&&g[y][x]===82)river.ford.add(x+','+y);
   placeLadder(b1[0],b1[1]);if(b2)placeLadder(b2[0],b2[1]);dist=bfs();
  }
 }
 /* Cofres de cueva (2026-12-05): en algunas cuevas, no en todas; lejos de
    las escaleras y difíciles de encontrar. La mayoría 1 o 2; máximo 3-4 en
    las cuevas grandes. Cada cofre tiene su llave de cobre escondida. */
 let caveChests=[];
 {const CW={1:[.45,.55,0,0,0],2:[.35,.50,.15,0,0],3:[.25,.45,.25,.05,0],4:[.15,.40,.30,.12,.03],5:[.10,.35,.35,.15,.05]}[cave.size]||[.3,.5,.2,0,0];
  let nCh=0;{let r=rng();for(let i=0;i<5;i++){r-=CW[i];if(r<=0){nCh=i;break}}}
  if(nCh>0){
   const minD=30+cave.size*10;
   const candC=[];
   for(const [k,d] of dist){if(d<minD)continue;const [x,y]=k.split(',').map(Number);if(g[y][x]!==82)continue;
    let fn=0;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]])if(g[y+dy]&&g[y+dy][x+dx]===82)fn++;
    candC.push([x,y,d+(fn<=2?25:0)+rng()*20]);}
   candC.sort((p,q)=>q[2]-p[2]);
   const chests=[];
   for(const [x,y] of candC){if(chests.length>=nCh)break;if(chests.every(c=>Math.hypot(c.tx-x,c.ty-y)>=25)){g[y][x]=86;const tr=rng();chests.push({tx:x,ty:y,type:tr<.5?0:tr<.75?1:tr<.9?2:3,locked:rng()<0.8})}}
   caveChests=chests;
   const lockedCh=chests.filter(c=>c.locked);
   const candK=[];
   for(const [k,d] of dist){if(d<20)continue;const [x,y]=k.split(',').map(Number);if(g[y][x]!==82)continue;candK.push([x,y,d+rng()*30])}
   candK.sort((p,q)=>q[2]-p[2]);
   const keys=[];
   for(const [x,y] of candK){if(keys.length>=lockedCh.length)break;if(chests.every(c=>Math.hypot(c.tx-x,c.ty-y)>=20)&&keys.every(c=>Math.hypot(c[0]-x,c[1]-y)>=15)){g[y][x]=88;keys.push([x,y])}}
  }
 }
 /* Minas por rareza: la mayoría de cuevas tiene minas en sus caminos.
    Grupos que a veces comparten cueva y a veces no: A cobre/carbón/hierro
    y B plata/acero. Mis 3 minerales mas valiosos (oro, cristal de cuarzo
    y obsidiana) ya no salen en minas de los caminos: viven en vetas
    dentro de la pared y solo los saco abriendo tuneles con el pico en
    ciertas cuevas (lo reparte excavacion.js). El diamante sigue sin
    mina propia: sale muy raro al sacar obsidiana de una veta. */
 const mines=[];let mineTier=0;
 {const wA=.62,wB=.24;
  const roll=rng();
  if(roll<wA)mineTier=1;else if(roll<wA+wB)mineTier=2;
  if(mineTier){
   const GROUPS={1:['cobre','carbon','hierro'],2:['plata','acero']};
   let types=GROUPS[mineTier].slice();
   const share=mineTier===1?0.55:0.45;
   if(rng()>=share){const nT=rng()<0.75?1:2;types=types.sort(()=>rng()-.5).slice(0,Math.min(nT,types.length))}
   const candM=[];
   for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
    if(g[y][x]!==82)continue;const d=dist.get(x+','+y);if(d===undefined||d<8)continue;
    let wall=false;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]])if(g[y+dy]&&g[y+dy][x+dx]===83)wall=true;
    if(wall)candM.push([x,y]);
   }
   candM.sort(()=>rng()-.5);
   /* Cada mineral va en un grupo junto de 3 a 5 montoncitos del mismo tipo. */
   for(const tp of types){
    const nCl=3+((rng()*3)|0);
    let center=null;
    for(const [x,y] of candM){if(mines.some(m=>Math.hypot(m.tx-x,m.ty-y)<12))continue;center=[x,y];break}
    if(!center)continue;
    let placed=0;
    for(const rad of [3.5,5,8]){
     if(placed>=nCl)break;
     const near=candM.filter(([x,y])=>Math.hypot(x-center[0],y-center[1])<=rad).sort(()=>rng()-.5);
     for(const [x,y] of near){
      if(placed>=nCl)break;
      if(mines.some(m=>m.tx===x&&m.ty===y))continue;
      mines.push({tx:x,ty:y,x:x*T+16,y:y*T+20,type:tp,hits:3+((rng()*3)|0),res:mineCyclesFor(cave.guarantee)});placed++;
     }
    }
   }
  }
 }
 /* La garantia de oro/cristal/obsidiana no pone mina en el camino: esa
    cueva queda marcada para vetas excavables en excavacion.js. */
 if(cave.guarantee&&!['oro','cristal','obsidiana'].includes(cave.guarantee)&&!mines.some(m=>m.type===cave.guarantee)){if(mines.length){const t0=mines[0].type;for(const m of mines)if(m.type===t0)m.type=cave.guarantee}else{const cm2=[];for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){if(g[y][x]!==82)continue;let wl=false;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]])if(g[y+dy]&&g[y+dy][x+dx]===83)wl=true;if(wl)cm2.push([x,y])}if(cm2.length){cm2.sort((a,b)=>Math.hypot(a[0]-cm2[0][0],a[1]-cm2[0][1])-Math.hypot(b[0]-cm2[0][0],b[1]-cm2[0][1]));let nG=0;for(const [mx,my] of cm2){if(nG>=3)break;if(mines.some(m=>m.tx===mx&&m.ty===my))continue;mines.push({tx:mx,ty:my,x:mx*T+16,y:my*T+20,type:cave.guarantee,hits:4,res:mineCyclesFor(cave.guarantee)});nG++}}}}
 const gather=[];{const nP=4+((rng()*7)|0),nA=rng()<0.6?2+((rng()*4)|0):0,nC=rng()<0.5?1+((rng()*3)|0):0,nY=rng()<0.85?2+((rng()*4)|0):0; /* yesca también en cuevas (2026-12-12) */const sp2=[];for(let y=2;y<H-2;y++)for(let x=2;x<W-2;x++){if(g[y][x]!==82)continue;const d1=dist.get(x+','+y);if(d1===undefined||d1<8)continue;sp2.push([x,y])}sp2.sort(()=>rng()-.5);const put=(kind,n)=>{for(const [x,y] of sp2){if(gather.filter(gg=>gg.kind===kind).length>=n)break;if(gather.some(gg=>Math.hypot(gg.tx-x,gg.ty-y)<4))continue;gather.push({kind,tx:x,ty:y,x:x*T+16,y:y*T+20})}};put('piedra',nP);put('arena',nA);put('arcilla',nC);put('yesca',nY)}
 const cand=[];for(const [k,d] of dist){if(d<20)continue;const [x,y]=k.split(',').map(Number);if(g[y][x]!==82)continue;let open=true;for(let j=-1;j<=1&&open;j++)for(let i=-1;i<=1;i++)if(!g[y+j]||g[y+j][x+i]!==82)open=false;if(open)cand.push([x,y,d])}
 cand.sort((p,q)=>q[2]-p[2]);const spots=[];
 /* Minerales raros del grupo B = mas enemigos cuidandolos, sin abusar:
    +2 en esas cuevas, con guardianes cerca de las minas. */
 const bonusZ=mineTier===2?2:0;const maxZ=6+cave.size*3+bonusZ;
 if(especial&&floor===2){
  /* Mi piso del premio va bien custodiado: muchos mas enemigos que
     un piso normal, bien repartidos por todo el piso y lejos de la
     escalera de llegada, de todos los tipos menos el explotador.
     El jefe y los tanques quedan en lo mas profundo. */
  const pool=cand.filter(c=>c[2]>=16).slice().sort(()=>rng()-.5);
  for(const sep of[14,12,10,8]){
   for(const c of pool){if(spots.length>=30)break;
    if(spots.every(s=>Math.hypot(s[0]-c[0],s[1]-c[1])>=sep))spots.push([c[0],c[1],c[2]])}
   if(spots.length>=30)break;
  }
  spots.sort((a,b)=>b[2]-a[2]);
  const tipos=[5,3,3,3,4,4,4,4,2,2,2,2,1,1,1,1,1,1];
  spots.forEach((sp,i)=>{sp[2]=tipos[i]!==undefined?tipos[i]:0});
 }else{
  if(bonusZ){const rareMines=mines.filter(m=>mineTier>=2);const guards=cand.filter(c=>rareMines.some(m=>Math.hypot(m.tx-c[0],m.ty-c[1])<=12));for(const c of guards){if(spots.length>=bonusZ)break;if(spots.every(s=>Math.hypot(s[0]-c[0],s[1]-c[1])>=10))spots.push([c[0],c[1]])}}
  for(const c of cand){if(spots.length>=maxZ)break;if(spots.every(s=>Math.hypot(s[0]-c[0],s[1]-c[1])>=16))spots.push([c[0],c[1]])}
 }
 /* Antorchas encendidas (90% de las cuevas): pocas, separadas entre sí,
    pegadas a la parte alta de paredes con suelo debajo, sobre todo cerca
    de las escaleras y unas pocas más adentro para no dejar la cueva a
    oscuras del todo. */
 const torches=[];
 if(rng()<0.9){
  const cand=[];
  for(let y=1;y<H-2;y++)for(let x=1;x<W-1;x++){
   if(g[y][x]!==83||g[y+1][x]!==82||g[y-1][x]!==83)continue;
   const d1=dist.get(x+','+(y+1));if(d1===undefined)continue;
   const d2=b2?Math.hypot(x-b2[0],y-b2[1]):1e9;
   cand.push([x,y,Math.min(d1,d2),d1]);
  }
  const total=Math.min(7,2+cave.size+(rng()<0.5?1:0));
  const pick=(list,minSep)=>{for(const c of list){if(torches.length>=total)return;if(torches.every(t=>Math.hypot(t[0]-c[0],t[1]-c[1])>=minSep))torches.push([c[0],c[1]])}};
  const byNear=cand.slice().sort((a,b)=>a[2]-b[2]+(rng()-.5)*6);
  pick(byNear.filter(c=>c[2]<=30),12);
  const byFar=cand.slice().sort((a,b)=>b[3]-a[3]+(rng()-.5)*20);
  pick(byFar.filter(c=>c[3]>=36),14);
  pick(byNear,12);
 }
 if(cave.guaranteed){
  /* Cobre y plata garantizados por piso: cobre manda arriba, plata abajo. */
  const want=floor===1?[['cobre',7],['plata',3]]:floor===2?[['cobre',5],['plata',7]]:[['cobre',5],['plata',9]];
  const candF=[];for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
   if(g[y][x]!==82||dist.get(x+','+y)===undefined||dist.get(x+','+y)<10)continue;
   let wall=false;for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]])if(g[y+dy]&&g[y+dy][x+dx]===83)wall=true;
   if(wall&&!mines.some(m=>m.tx===x&&m.ty===y))candF.push([x,y]);}
  candF.sort(()=>rng()-.5);
  for(const[tp,n]of want){let placed=mines.filter(m=>m.type===tp).length;
   for(const[x,y]of candF){if(placed>=n)break;
    if(mines.some(m=>m.tx===x&&m.ty===y))continue;
    mines.push({tx:x,ty:y,x:x*T+16,y:y*T+20,type:tp,hits:4,res:mineCyclesFor(tp),
     key:cave.idx+':'+floor+','+x+','+y});placed++;}}
  for(const m of mines)if(!m.key)m.key=cave.idx+':'+floor+','+m.tx+','+m.ty;
 }
 if(floor>1)for(const m of mines)if(!m.key)m.key=cave.idx+':'+floor+','+m.tx+','+m.ty;
 /* Escalera de bajada al piso siguiente: lo mas lejos posible de la de
    llegada (BFS), para obligar a explorar el piso. Nunca falta: si
    ningun suelo cumple la distancia ideal, relajo el minimo por
    escalones y me quedo con el mas lejano que haya. Tampoco pisa la
    escalera de llegada ni la segunda salida. */
 let down=null,downDist=0;
 if((cave.guaranteed&&floor<3)||(especial&&floor===1)){
  for(const minD of[cave.guaranteed?40:35,24,14,6,0]){
   let bd=-1;down=null;
   for(const[k,d]of dist){if(d<minD)continue;const[x,y]=k.split(',').map(Number);
    if(x<6||y<6||x>=W-6||y>=H-6)continue;
    if(Math.hypot(x-b1[0],y-b1[1])<5)continue;
    if(b2&&Math.hypot(x-b2[0],y-b2[1])<5)continue;
    if(mines.some(m=>Math.hypot(m.tx-x,m.ty-y)<4))continue;
    if(caveChests.some(c=>Math.hypot(c.tx-x,c.ty-y)<4))continue;
    if(d>bd){bd=d;down=[x,y];}}
   if(down){downDist=bd;break}
  }
  if(down){stampChamber(down[0],down[1]);
   for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)g[down[1]+j][down[0]+i]=82;
   g[down[1]][down[0]]=98;
   /* Dos antorchas flanqueando la bajada: en la oscuridad de un
      laberinto la escalera gris sobre el hueco negro se perdia de
      vista y parecia que no existia. Con luz propia se reconoce
      desde lejos, como las escaleras de llegada. */
   torches.push([down[0]-2,down[1]-1],[down[0]+2,down[1]-1]);}
 }
 /* Mis cajas bajo tierra salen de la semilla de contenido con un
    azar aparte: no desplazo el azar de la cueva, asi su forma, minas,
    cofres y llaves quedan como siempre. Los laberintos y mazmorras
    que ya existen (laberinto, prim, bsp, cuartos y fortaleza) traen
    dos cajas mas que una cueva comun del mismo tamano. */
 const caveCrates=[];
 {
  const typeName=CAVE_TYPES[cave.guaranteed?[5,0,3][floor-1]:cave.type];
  const maze=['laberinto','prim','bsp','cuartos','fortaleza'].includes(typeName);
  const sizeN=cave.guaranteed?floor:(cave.size||1);
  const crng=crateSeedRng(0xC0FFEE^Math.imul(cave.idx+1,2654435761)^Math.imul(cave.type+7,97)^Math.imul(floor,40503));
  const normalTotal=2+Math.ceil(sizeN/2)+((crng()*2)|0)+(maze?2:0);
  const totals={FACIL:normalTotal+1,NORMAL:normalTotal,DIFICIL:Math.max(1,normalTotal-1)};
  crng(); /* consumo el sorteo que repartia madera/carton: la semilla no se desplaza */
  const countsFor=()=>({FACIL:totals.FACIL,NORMAL:totals.NORMAL,DIFICIL:totals.DIFICIL});
  const pool=[];
  for(const[k,d]of dist){
   if(d<12)continue;
   const[x,y]=k.split(',').map(Number);
   if(g[y][x]!==82)continue;
   let card=0,open=0;
   for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)if(g[y+j]&&g[y+j][x+i]===82)open++;
   for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]])if(g[y+dy]&&g[y+dy][x+dx]===82)card++;
   if(card<3&&open<7)continue; /* no tapono un pasillo angosto */
   if(Math.hypot(x-b1[0],y-b1[1])<6)continue;
   if(b2&&Math.hypot(x-b2[0],y-b2[1])<6)continue;
   if(down&&Math.hypot(x-down[0],y-down[1])<6)continue;
   if(caveChests.some(c=>Math.hypot(c.tx-x,c.ty-y)<5))continue;
   if(mines.some(m=>Math.hypot(m.tx-x,m.ty-y)<4))continue;
   if(gather.some(m=>Math.hypot(m.tx-x,m.ty-y)<4))continue;
   if(spots.some(s=>Math.hypot(s[0]-x,s[1]-y)<5))continue;
   pool.push([x,y]);
  }
  for(let i=pool.length-1;i>0;i--){const j=(crng()*(i+1))|0;[pool[i],pool[j]]=[pool[j],pool[i]]}
  for(const tile of[4]){
   const counts=countsFor(tile),max=counts.FACIL*2;
   let placed=0;
   for(const sep of[7,5,3]){
    for(const[x,y]of pool){
     if(placed>=max)break;
     if(caveCrates.some(c=>Math.hypot(c.x-x,c.y-y)<sep))continue;
     caveCrates.push({key:'c:'+cave.idx+':'+floor+':'+x+','+y,zone:maze?'mazmorra':'cueva',tile,x,y,base:82,counts,loot:crateLootSeeded(tile,crng)});
     placed++;
    }
    if(placed>=max)break;
   }
  }
  balanceCrateLoot(caveCrates,crng);
 }
 /* Cierro el perimetro con pared: algunos generadores (automata,
    ruido, voronoi) carvaban suelo hasta el borde del mapa y se
    podia caminar hasta el vacio de fuera de la cueva. */
 for(let x=0;x<W;x++){g[0][x]=83;g[H-1][x]=83}
 for(let y=0;y<H;y++){g[y][0]=83;g[y][W-1]=83}
 return{g,b1,b2,down,downDist,floor,W,H,spots,river,mines,mineTier,chests:caveChests,gather,crates:caveCrates,torches:torches.map(([x,y])=>({x:x*T+16,y:(y-1)*T+7,ph:rng()*6.283}))};
}
/* Río subterráneo continuo: la misma forma procedural genera las
   baldosas 43 para la lógica y se dibuja entera con bordes suaves. */
function caveRiverAt(x,y){if(!inCave||!curCaveRiver)return false;const tx=Math.floor(x/T),ty=Math.floor(y/T);const t=M[ty]&&M[ty][tx];if(t!==43&&t!==82&&t!==88)return false;if(curCaveRiver.ford&&curCaveRiver.ford.has(tx+','+ty))return false;const pts=curCaveRiver.pts;for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],vx=b[0]-a[0],vy=b[1]-a[1],wx=x-a[0],wy=y-a[1];const c2=vx*vx+vy*vy;const tt=c2?Math.max(0,Math.min(1,(wx*vx+wy*vy)/c2)):0;const dx=x-(a[0]+vx*tt),dy=y-(a[1]+vy*tt);if(Math.hypot(dx,dy)<a[2]+(b[2]-a[2])*tt)return true}return false}
function paintCaveRiver(x0,y0,x1,y1){if(!curCaveRiver)return;const pts=curCaveRiver.pts;
 /* Diseño que elegí: azul cueva oscuro y turquesa claro; el mismo
    dibujo cenital cambia a verde o violeta según el tipo de cueva. */
 const PAL=[{bank:'#241a12',shallow:'#266694',mid:'#0e426c',deep:'#07264a',foam:'#9fd0ee'},
            {bank:'#16240f',shallow:'#5fc98a',mid:'#1d7a4f',deep:'#0f5132',foam:'#d8f8e2'},
            {bank:'#10222e',shallow:'#60ced0',mid:'#2096aa',deep:'#106882',foam:'#d8fbf6'},
            {bank:'#1c0d07',shallow:'#9a7fe0',mid:'#5b34a8',deep:'#3b1d6e',foam:'#e9e1ff'},
            {bank:'#1c2c3c',shallow:'#60ced0',mid:'#2096aa',deep:'#106882',foam:'#eafcff'}];
 const pal=PAL[curTheme]||PAL[0];
 const fr=pts.map((pt,i)=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];let vx=b[0]-a[0],vy=b[1]-a[1];const L=Math.hypot(vx,vy)||1;vx/=L;vy/=L;return{x:pt[0],y:pt[1],hw:pt[2],tx:vx,ty:vy,nx:-vy,ny:vx}});
 const poly=(scale,extra)=>{mc.beginPath();fr.forEach((f,i)=>{const w=f.hw*scale+extra;const x=f.x+f.nx*w,y=f.y+f.ny*w;if(i)mc.lineTo(x,y);else mc.moveTo(x,y)});for(let i=fr.length-1;i>=0;i--){const f=fr[i],w=f.hw*scale+extra;mc.lineTo(f.x-f.nx*w,f.y-f.ny*w)}mc.closePath()};
 mc.save();mc.beginPath();const tx0=Math.max(0,Math.floor(x0/T)-1),tx1=Math.min(MW-1,Math.floor(x1/T)+1),ty0=Math.max(0,Math.floor(y0/T)-1),ty1=Math.min(MH-1,Math.floor(y1/T)+1);
 for(let ty=ty0;ty<=ty1;ty++)for(let tx=tx0;tx<=tx1;tx++){const t=M[ty][tx];if((t===82||t===43||t===88)&&!(curCaveRiver.ford&&curCaveRiver.ford.has(tx+','+ty)))mc.rect(tx*T,ty*T,T,T)}
 mc.clip();mc.lineCap='butt';mc.lineJoin='miter';
 poly(1,7);mc.fillStyle=pal.bank;mc.fill();
 poly(1,2);mc.fillStyle=pal.shallow;mc.fill();
 poly(.9,0);mc.fillStyle=pal.mid;mc.fill();
 poly(.6,0);mc.fillStyle=pal.deep;mc.fill();
 const seed=(curCave?curCave.idx:0)*37+11;
 for(let i=1;i<fr.length-1;i++){const f=fr[i],h1=caveNoise(i,seed,7);
  if(h1<.5){const off=(caveNoise(i,seed,8)-.5)*f.hw*1.1,L=18+caveNoise(i,seed,9)*42;const cx=f.x+f.nx*off,cy=f.y+f.ny*off;mc.strokeStyle=pal.foam;mc.globalAlpha=.28+caveNoise(i,seed,10)*.3;mc.lineWidth=2;mc.beginPath();mc.moveTo(cx-f.tx*L/2,cy-f.ty*L/2);mc.lineTo(cx+f.tx*L/2,cy+f.ty*L/2);mc.stroke();mc.globalAlpha=1}
  if(i%2===0){for(const sg of[-1,1]){if(caveNoise(i,seed,20+sg)<.34){const x=f.x+f.nx*sg*f.hw*.94,y=f.y+f.ny*sg*f.hw*.94,L=8+caveNoise(i,seed,24)*14;mc.strokeStyle=pal.foam;mc.globalAlpha=.75;mc.lineWidth=2;mc.beginPath();mc.moveTo(x-f.tx*L/2,y-f.ty*L/2);mc.lineTo(x+f.tx*L/2,y+f.ty*L/2);mc.stroke();mc.globalAlpha=1}}}}
 mc.restore()}
function caveCacheKey(c,f){return(c.guaranteed||caveEsEspecial(c))?c.idx+':'+(f||1):c.idx}
function buildCave(floor){const c=curCave||CAVES[0];if(!c)return buildCaveMap({idx:0,type:10,size:3,off:[68,0]}).g;const k=caveCacheKey(c,floor||curFloor);if(!caveCache[k])caveCache[k]=buildCaveMap(c,floor||curFloor);return caveCache[k].g}
function caveTransition(fn){
 if(caveFading)return;caveFading=true;
 const f=$('fade');if(f)f.style.opacity='1';
 setTimeout(()=>{fn();caveFading=false;if(f)f.style.opacity='0'},750);
}
function nearMineSpot(m){const dirs=[[0,1],[0,-1],[1,0],[-1,0],[1,1],[-1,1],[1,-1],[-1,-1]];for(const[dx,dy]of dirs){const x=m.tx+dx,y=m.ty+dy;if(M[y]&&M[y][x]===82)return[x,y]}return null}
function applyCaveFloor(floor,spawnTile,nearMine){
 const cave=curCave;curFloor=floor;curTheme=cave.theme||0;
 M=buildCave(floor);MW=M[0].length;MH=M.length;BM=new Uint8Array(MW*MH);
 const built=caveCache[caveCacheKey(cave,floor)];
 curCaveRiver=built.river||null;curTorches=built.torches||[];curMines=built.mines||[];curGather=built.gather||[];
 for(const k in chestState){const p=k.split(',');
  const match=p[0]===caveFloorKey(cave,floor),cx2=+p[1],cy2=+p[2];
  if(match&&M[cy2]){if(chestState[k]&&chestState[k].open&&M[cy2][cx2]===86)M[cy2][cx2]=87;
   if(chestState[k]==='key'&&M[cy2][cx2]===88)M[cy2][cx2]=82}}
 curChests=built.chests||[];curChestMap={};for(const c of curChests)curChestMap[c.tx+','+c.ty]=c;
 if(typeof applyCrateEntries==='function')applyCrateEntries(built.crates||[]);
 caveLadderBase=built.b1.slice();caveStart=[built.b1[0],built.b1[1]+2];
 caveLadderBase2=built.b2?built.b2.slice():null;caveStart2=built.b2?[built.b2[0],built.b2[1]+2]:null;
 caveDownLadder=built.down?built.down.slice():null;
 caveZombieSpots=built.spots;
 inCave=true;chunkCache.clear();Bu=[];Sp=[];Bo=[];Pk=[];
 if(typeof migrateOldCaveTorches==='function')migrateOldCaveTorches();
 const cs=spawnTile||caveStart;
 P.x=cs[0]*T+16;P.y=cs[1]*T+16;
 if(nearMine){const sp=nearMineSpot(nearMine);if(sp){P.x=sp[0]*T+16;P.y=sp[1]*T+16}}
 camX=P.x-VW/2;camY=P.y-VH/2;
 Z=[];
 const caveFloor=(x,y)=>{for(let r=0;r<8;r++)for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){const xx=x+i,yy=y+j;if(M[yy]&&M[yy][xx]===82&&M[yy-1][xx]===82&&M[yy+1][xx]===82&&M[yy][xx-1]===82&&M[yy][xx+1]===82)return[xx,yy]}return[x,y]};
 const _now=(typeof survDay!=='undefined'?survDay:1)*1440+gameMin;
 const _sk=caveFloorKey(cave,floor);
 const _esp2=caveEsEspecial(cave)&&floor===2;
 const _st=caveState[_sk]||(caveState[_sk]=caveZombieSpots.map(()=>({alive:_esp2?true:Math.random()<0.7,at:0})));
 caveZombieSpots.forEach((sp0,si)=>{const st2=_st[si];if(!st2||(!st2.alive&&st2.at>_now))return;st2.alive=true;const sp=caveFloor(sp0[0],sp0[1]);const zt=sp0[2]||0,c=ZT[zt];Z.push({x:sp[0]*T+16,y:sp[1]*T+16,t:zt,hp:c.hp*DIFF[diff].hp,sp:rr(c.sp[0],c.sp[1]),ph:rnd()*6,at:0,kx:0,ky:0,f:0,dir:2,side:1,g:rr(2,8),lc:99,lg:0,slow:0,sc:zt===5?rr(3,6):0,dm:{arm:0,leg:0,head:0},lastW:0,variante:zt===0?1+Math.floor(rnd()*6):1,caveSpot:si})});
 if(typeof armasCaveEnter==='function')armasCaveEnter(built);
 Wx=[];setRainSound();setCaveAmbience();
 toast(cave.guaranteed?('MINA — PISO '+floor+' DE 3'+(floor<3?' · bajada dorada al fondo':'')):floor>1?'SUBTERRÁNEO — PISO 2 · sal por la escalera':caveEsEspecial(cave)?'SUBTERRÁNEO — PISO 1 DE 2 · bajada dorada al fondo':'SUBTERRÁNEO — sal por la escalera');
}
function enterCave(caveIdx,which,nearMine,floor){
 if(typeof gameMode!=='undefined'&&gameMode!=='supervivencia')return;
 if(inCave||caveFading)return;
 const cave=CAVES[caveIdx];if(!cave)return;
 const piso=Math.max(1,Math.min(cavePisos(cave),floor||1));
 caveTransition(()=>{
  surfaceState={M,MW,MH,BM,px:P.x,py:P.y,z:Z};
  curCave=cave;
  const built0=buildCaveMap(cave,piso);caveCache[caveCacheKey(cave,piso)]=built0;
  const cs=piso===1&&which===2&&built0.b2?[built0.b2[0],built0.b2[1]+2]:[built0.b1[0],built0.b1[1]+2];
  applyCaveFloor(piso,cs,nearMine);if(typeof clearMiningState==='function')clearMiningState();
 });
}
function descendCave(){
 if(!inCave||caveFading||!curCave||curFloor>=cavePisos(curCave))return;
 caveTransition(()=>{applyCaveFloor(curFloor+1,null,null)});
}
function ascendCave(){
 if(!inCave||caveFading||!curCave||curFloor<=1)return;
 const target=curFloor-1;
 caveTransition(()=>{
  const built=caveCache[caveCacheKey(curCave,target)]||buildCaveMap(curCave,target);
  caveCache[caveCacheKey(curCave,target)]=built;
  const d=built.down;
  applyCaveFloor(target,d?[d[0],d[1]+1]:null,null);
 });
}
function enterCaveSaved(caveIdx,floor,px,py){
 const cave=CAVES[caveIdx];if(!cave)return false;
 surfaceState={M,MW,MH,BM,px:cave.l1[0]*T+16,py:(cave.l1[1]+1)*T+16,z:Z};
 curCave=cave;
 applyCaveFloor(Math.max(1,Math.min(cavePisos(cave),floor||1)),[Math.floor(px/T),Math.floor(py/T)],null);
 if(typeof clearMiningState==='function')clearMiningState();
 P.x=px;P.y=py;camX=P.x-VW/2;camY=P.y-VH/2;
 return true;
}
function caveZombieDown(z){if(typeof inBunker!=='undefined'&&inBunker&&z.bunkerSpot!==undefined){bunkerState.zombies[z.bunkerSpot]=1;return}if(!inCave||!curCave||z.caveSpot===undefined)return;const st=caveState[caveFloorKey(curCave,curFloor)];if(!st||!st[z.caveSpot])return;st[z.caveSpot].alive=false;st[z.caveSpot].at=(typeof survDay!=='undefined'?survDay:1)*1440+gameMin+360+Math.random()*3960}
function exitCave(which){
 if(!inCave||!surfaceState||caveFading)return;
 caveTransition(()=>{
 M=surfaceState.M;MW=surfaceState.MW;MH=surfaceState.MH;BM=surfaceState.BM;
 const lad=curCave?(which===2&&curCave.l2?curCave.l2:curCave.l1):null;
 if(lad){P.x=lad[0]*T+16;P.y=(lad[1]+1)*T+16}else{P.x=surfaceState.px;P.y=surfaceState.py}
 camX=P.x-VW/2;camY=P.y-VH/2;
 inCave=false;curFloor=1;caveDownLadder=null;surfaceState=null;curCave=null;curCaveRiver=null;curTorches=[];curMines=[];curGather=[];chunkCache.clear();Bu=[];Sp=[];Bo=[];
 if(typeof clearMiningState==='function')clearMiningState();
 setCaveAmbience();setRainSound();
 });
}

/* ---------- ZONA DE PRUEBAS ----------
   Habitación externa grande de solo hierba, sin hierbitas crecidas, siempre
   de día y despejado. Se entra con un botón nuevo del teletransporte DIOS y
   se construye fresca en cada entrada (minas, árboles y zombis nuevos).
   Contenido: fila con los 8 tipos de mina picables, las 16 especies de árbol
   en dos filas duplicadas, y 3 zombis de cada tipo menos el jefe encerrados
   en un cuadrado de muros sin puerta (deambulan sin perseguir hasta que el
   jugador entra; cartel fuera para entrar con E y dentro para salir).
   Varios carteles devuelven con E al refugio (posición al entrar). */
let inTestZone=false,testReturn=null,testSigns=[],testPen=null,testTreeSpecies={},testSavedTree=null,testSavedPk=null,testSavedPlaced=null,testFallSeq=0;
let testLanes=[],testSavedAnimals=null,testSavedWeather=null;
const TEST_TREE_SPECIES=['roble','jacaranda','alamo','abedul','pino','cipres','sauce','manglar','palmera','datilera','platano','bambu','ceiba','caoba','mezquite','saguaro'];
const TEST_MINE_TYPES=['cobre','carbon','hierro','plata','acero','oro','cristal','obsidiana'];
const TEST_TREE_TILE={palmera:21,datilera:21,pino:23,bambu:31,saguaro:33,platano:30,manglar:42,cipres:42,sauce:42};
/* Carriles de enemigos: uno por enemigo y variante del juego, en el
   orden en que quedan de izquierda a derecha. Cada carril mide 3
   tiles de ancho y todo el alto de la zona de carriles, que va
   debajo de la zona grande de arboles y objetos. */
const TEST_LANE_DEFS=[
 {clave:'zombi1',nombre:'ZOMBI 1',t:0,variante:1},{clave:'zombi2',nombre:'ZOMBI 2',t:0,variante:2},
 {clave:'zombi3',nombre:'ZOMBI 3',t:0,variante:3},{clave:'zombi4',nombre:'ZOMBI 4',t:0,variante:4},
 {clave:'zombi5',nombre:'ZOMBI 5',t:0,variante:5},{clave:'zombi6',nombre:'ZOMBI 6',t:0,variante:6},
 {clave:'corredor',nombre:'CORREDOR',t:1},{clave:'gordo',nombre:'GORDO',t:2},
 {clave:'tanque',nombre:'TANQUE',t:3},{clave:'escupidor',nombre:'ESCUPIDOR',t:4},
 {clave:'explosivo',nombre:'EXPLOSIVO',t:6},{clave:'jefe',nombre:'JEFE',t:5},
 {clave:'aranaMadre',nombre:'ARAÑA MADRE',animal:'arana',tipo:'madre'},
 {clave:'aranaArena',nombre:'ARAÑA DE ARENA',animal:'arana',tipo:'arena',suelo:13},
 {clave:'serpVerde',nombre:'SERPIENTE VERDE',animal:'serpiente',tipo:'verde'},
 {clave:'serpCoral',nombre:'SERPIENTE CORAL',animal:'serpiente',tipo:'coral'},
 {clave:'boa',nombre:'BOA DORADA',animal:'serpiente',tipo:'boa'},
 {clave:'rata',nombre:'RATA COMÚN',animal:'rata',tipo:'comun'},
 {clave:'rataMutante',nombre:'RATA MUTANTE',animal:'rata',tipo:'mutante'},
 {clave:'escorpionDorado',nombre:'ESCORPIÓN DORADO',animal:'escorpion',tipo:'dorado',suelo:13},
 {clave:'escorpionNegro',nombre:'ESCORPIÓN NEGRO',animal:'escorpion',tipo:'negro',suelo:13},
 {clave:'cangrejo',nombre:'CANGREJO',animal:'cangrejo',suelo:20},
 {clave:'paloma',nombre:'PALOMA GRIS',animal:'paloma'}];
const TEST_LANE_TOP=36,TEST_LANE_Y0=37,TEST_LANE_Y1=61; /* muro superior, primer y ultimo tile util del carril */
function buildTestZone(){
 const W=114,H=64,g=[],bm=new Uint8Array(W*H);
 for(let y=0;y<H;y++){g.push(new Array(W).fill(95))} /* suelo todo gris: baldosa de cemento (95), sin hierba  */
 for(let x=0;x<W;x++){g[0][x]=90;g[H-1][x]=90}
 for(let y=0;y<H;y++){g[y][0]=90;g[y][W-1]=90}
 /* Zona grande de arriba (fuera de los carriles): arboles en dos
    filas, minas y mucho espacio libre a la derecha y abajo para
    probar arboles y cualquier objeto colocado. */
 testTreeSpecies={};
 for(let row=0;row<2;row++)for(let i=0;i<16;i++){const sp=TEST_TREE_SPECIES[i],tx=6+i*4,ty=row?15:8;
  g[ty][tx]=TEST_TREE_TILE[sp]||22;testTreeSpecies[tx+','+ty]=sp}
 const mines=TEST_MINE_TYPES.map((type,i)=>{const tx=8+i*5,ty=23;
  return{tx,ty,x:tx*T+16,y:ty*T+20,type,hits:3,res:mineCyclesFor(type),key:'tz:'+tx+','+ty}});
 /* Zona de carriles debajo: muro superior con una entrada de 1 tile
    al centro de cada carril, divisiones de muro entre carriles y
    muro inferior. El enemigo nace al inicio del carril (abajo). */
 testLanes=TEST_LANE_DEFS.map((def,i)=>({def,i,x0:7+i*4,x1:9+i*4,ent:null,deadT:0}));
 for(const ln of testLanes){
  if(ln.def.suelo)for(let y=TEST_LANE_Y0;y<=TEST_LANE_Y1;y++)for(let x=ln.x0;x<=ln.x1;x++)g[y][x]=ln.def.suelo;
  for(let y=TEST_LANE_TOP;y<=TEST_LANE_Y1+1;y++)g[y][ln.x1+1]=90; /* division derecha */
 }
 for(let x=6;x<=94;x++)g[TEST_LANE_TOP][x]=90;
 for(const ln of testLanes)g[TEST_LANE_TOP][ln.x0+1]=95; /* entrada del carril */
 for(let y=TEST_LANE_TOP;y<=TEST_LANE_Y1+1;y++)g[y][6]=90;
 for(let x=6;x<=94;x++)g[TEST_LANE_Y1+1][x]=90;
 testPen={x0:6,y0:TEST_LANE_TOP,x1:98,y1:TEST_LANE_Y1+1};
 testSigns=[{tx:4,ty:4,kind:'home',label:'REFUGIO'},{tx:68,ty:4,kind:'home',label:'REFUGIO'},
  {tx:104,ty:4,kind:'home',label:'REFUGIO'},{tx:4,ty:32,kind:'home',label:'REFUGIO'},
  {tx:104,ty:32,kind:'home',label:'REFUGIO'},{tx:10,ty:30,kind:'options',label:'OPCIONES'}];
 return{M:g,MW:W,MH:H,BM:bm,mines};
}
function testPlayerInPen(){if(!inTestZone||!testPen||!P)return false;
 const tx=Math.floor(P.x/T),ty=Math.floor(P.y/T);
 return tx>testPen.x0&&tx<testPen.x1&&ty>testPen.y0&&ty<testPen.y1}
function testLaneSpawn(ln){
 const def=ln.def,x=(ln.x0+1)*T+16,y=(TEST_LANE_Y1-1)*T+16; /* inicio del carril: abajo del todo */
 ln.deadT=0;
 if(def.t!==undefined){const c=ZT[def.t];
  const z={x,y,t:def.t,hp:c.hp*DIFF[diff].hp,hpMax:c.hp*DIFF[diff].hp,
   sp:rr(c.sp[0],c.sp[1]),ph:rnd()*6,at:0,kx:0,ky:0,f:0,dir:0,side:1,g:rr(2,8),lc:99,lg:0,
   slow:0,sc:rr(1,2),dm:{arm:0,leg:0,head:0},lastW:0,variante:def.variante||1,
   test:true,testLane:ln.i,wT:rr(0,3),wA:rnd()*6.283};
  Z.push(z);ln.ent=z;return z}
 if(def.animal==='cangrejo'){
  const c={x,y,sp:.8,ph:0,zona:'playa',idx:9999,testLane:ln.i};
  crabs.push(c);crabInit(c,9999);c.idx=9999;c.hx=x;c.hy=y;ln.ent=c;return c}
 const nido={id:'carril:'+def.clave,tipo:def.tipo,x,y,cueva:-1,
  pared:false,gx:x,gy:y,ex:x,ey:y,arbol:null};
 let ent=null;
 if(def.animal==='arana'){if(!AranaNidos.some(n=>n.id===nido.id))AranaNidos.push(nido);
  ent=aranaNueva(nido);Aranas.push(ent)}
 else if(def.animal==='serpiente'){if(!SerpNidos.some(n=>n.id===nido.id))SerpNidos.push(nido);
  ent=serpNueva(nido);Serpientes.push(ent)}
 else if(def.animal==='rata'){if(!RataNidos.some(n=>n.id===nido.id))RataNidos.push(nido);
  ent=rataNueva(nido);Ratas.push(ent)}
 else if(def.animal==='escorpion'){if(!EscorpionNidos.some(n=>n.id===nido.id))EscorpionNidos.push(nido);
  ent=escNuevo(nido);Escorpiones.push(ent)}
 else if(def.animal==='paloma'){const g={id:'carril:paloma',zona:'pradera',x,y,n:1};
  ent=palNueva(g,0);ent.id='carril:paloma:0';ent.grupo='carril:paloma';Palomas.push(ent)}
 if(ent){ent.hx=x;ent.hy=y;ent.testLane=ln.i}
 ln.ent=ent;return ent}
/* Los muros divisorios son solidos de verdad y cada enemigo usa su
   IA normal: la colision de siempre lo contiene en su carril, sin
   sistemas extra. Solo reviso si murio para que al segundo aparezca
   otro del mismo tipo al inicio de su carril; el cadaver y su botin
   quedan donde cayeron. */
function testLanesTick(dt){
 if(!inTestZone||!testLanes.length)return;
 for(const ln of testLanes){const e=ln.ent;if(!e){testLaneSpawn(ln);continue}
  const muerto=e.dead||e.muerta||e.hp<=0||e.vivo===false;
  if(muerto){ln.deadT+=dt;if(ln.deadT>=1)testLaneSpawn(ln)}}}
/* Cartelito de opciones de la habitacion: 4 opciones, por ahora solo
   la primera usable (todas las armas con municion infinita). */
const TEST_ALL_WEAPONS=['pistol','esc','smg','rif','revolver','fusilCaza','ametralladora',
 'bengalas','recortada','lanzallamas','lanzacohetes','ballesta','hachaPiedra','hachaHierro',
 'hachaAcero','hachaCombate','martilloPiedra','martillo','picoCobre','picoHierro','machete',
 'bate','katana','cuchilloCaza','cuchilloPiedra','granada','dinamita'];
function testGrantAllWeapons(){
 const faltan=[];
 for(const id of TEST_ALL_WEAPONS){
  if(typeof invHas==='function'&&invHas(id))continue;
  if(!invAdd(id,1))faltan.push(id)}
 /* Municion infinita de verdad: no ocupa ranuras, el contador de
    reserva se ve como infinito y ni disparar, ni recargar, ni
    lanzar granadas o dinamita la gastan. */
 P._ammoInf=true;
 if(P.own)WP.forEach((w,i)=>{P.own[i]=1;if(P.mag)P.mag[i]=w.mag||0});
 if(P.mag&&P.wi!==undefined)P.ammo=P.mag[P.wi];
 if(typeof syncInv==='function')syncInv();
 toast(faltan.length?('ARMAS AGREGADAS · MUNICIÓN ∞ · NO CABIERON '+faltan.length+' (inventario lleno)')
  :'TODAS LAS ARMAS EN TU INVENTARIO · MUNICIÓN ∞');
 return faltan}
function openTestOptions(){const el=$('testOpts');if(!el)return;
 if(typeof hideSign==='function')hideSign();el.hidden=false}
function closeTestOptions(){const el=$('testOpts');if(el)el.hidden=true}
(function(){const b=$('testOptWeapons'),c=$('testOptsClose');
 if(b)b.addEventListener('click',()=>{testGrantAllWeapons();closeTestOptions()});
 if(c)c.addEventListener('click',closeTestOptions)})();
function enterTestZone(){
 if(inTestZone)return;
 if(inCave){exitCave(1);setTimeout(enterTestZone,900);return}
 const built=buildTestZone();
 /* foto del estado de árboles/fruta en esas coordenadas para no pisar el mundo */
 testSavedTree={};
 for(const k in testTreeSpecies){testSavedTree[k]={st:treeState[k],fr:fruitHarvested[k],sh:fruitShake[k]};
  delete treeState[k];delete fruitHarvested[k];delete fruitShake[k]}
 for(const k in mineState)if(k.startsWith('tz:'))delete mineState[k];
 surfaceState={M,MW,MH,BM,px:P.x,py:P.y,z:Z};
 testReturn={x:P.x,y:P.y};testSavedPk={pk:Pk,logs:logPiles,leaf:leafGround};
 /* Los objetos colocados de la superficie se apartan: dentro se puede
    colocar cualquier objeto (mesa, cama, antorchas...) sin que
    se filtren al mundo al salir; la zona se regenera fresca. */
 testSavedPlaced={beds:placedBeds.slice(),mesas:placedWorkbenches.slice(),torches:placedTorches.slice(),
  floorVar:Object.assign({},floorVar),floorBase:Object.assign({},floorBase),floorUnder:Object.assign({},floorUnder),
  wallRot:Object.assign({},wallRot),wallHp:Object.assign({},wallHp),wallMax:Object.assign({},wallMax),wallOff:Object.assign({},wallOff),
  wallMat:Object.assign({},wallMat)};
 placedBeds.length=0;placedWorkbenches.length=0;placedTorches.length=0;
 /* El estado de muros de la superficie queda apartado en la copia de
    arriba y dentro arranco limpio: los muros de la habitacion son de
    hierro, el mejor material del juego (700 de vida y dureza 42,
    frente a 120 y 10 de la madera), y no se mezclan con los de fuera
    ni al guardar la partida estando dentro. */
 wallMat={};wallHp={};wallMax={};wallRot={};wallOff={};
 /* Los animales del mundo tambien se apartan con sus nidos: dentro
    solo viven los de los carriles y al salir todo vuelve igual. */
 testSavedAnimals={Aranas,AranaNidos,Serpientes,SerpNidos,Ratas,RataNidos,
  Escorpiones,EscorpionNidos,crabs};
 Aranas=[];AranaNidos=[];Serpientes=[];SerpNidos=[];Ratas=[];RataNidos=[];
 Escorpiones=[];EscorpionNidos=[];crabs=[];
 testFallSeq=0; /* las 3 caídas rotan 1,2,3 dentro para probarlas */
 M=built.M;MW=built.MW;MH=built.MH;BM=built.BM;
 inTestZone=true;curMines=built.mines;curGather=[];curChests=[];curChestMap={};
 for(let ty=0;ty<MH;ty++)for(let tx=0;tx<MW;tx++)if(M[ty][tx]===90)wallMat[tx+','+ty]='hierro';
 Bu=[];Sp=[];Bo=[];Pk=[];logPiles=[];leafGround=[];
 if(typeof constructMode!=='undefined'&&constructMode&&typeof exitConstructMode==='function')exitConstructMode();
 buildMode=false;doorMode=false;floorMode=null;
 /* Aparto el clima de fuera y dentro siempre hace sol, pero el sonido
    de ambiente no se corta: lluvia, mar y grillos siguen como estaban
    y al salir restauro el clima para que todo vuelva igual. */
 testSavedWeather={weather,wxManual,wxManualDay,rainCat,rainFade};
 weather='sunny';wxManual=true;wxManualDay=wxDayIndex();Wx=[];
 Z=[];
 for(const ln of testLanes)testLaneSpawn(ln);
 P.x=6*T+16;P.y=30*T+16;camX=P.x-VW/2;camY=P.y-VH/2;
 chunkCache.clear();toast('ZONA DE PRUEBAS · carriles de enemigos abajo · carteles E para volver');
}
function exitTestZone(){
 if(!inTestZone||!surfaceState)return;
 closeTestOptions();
 for(const k in testTreeSpecies){delete treeState[k];delete fruitHarvested[k];delete fruitShake[k];
  const sv=testSavedTree&&testSavedTree[k];
  if(sv){if(sv.st)treeState[k]=sv.st;if(sv.fr!==undefined)fruitHarvested[k]=sv.fr;if(sv.sh)fruitShake[k]=sv.sh}}
 for(const k in mineState)if(k.startsWith('tz:'))delete mineState[k];
 /* limpio las marcas de muerte de los carriles para que no toquen
    el respawn normal de los animales del mundo */
 for(const st of [typeof aranasState!=='undefined'?aranasState:null,
   typeof serpientesState!=='undefined'?serpientesState:null,
   typeof ratasState!=='undefined'?ratasState:null,
   typeof escorpionesState!=='undefined'?escorpionesState:null])
  if(st&&st.muertas)for(const k in st.muertas)if(k.startsWith('carril:'))delete st.muertas[k];
 if(typeof gatherTaken!=='undefined')delete gatherTaken['cangrejoVivo:9999'];
 M=surfaceState.M;MW=surfaceState.MW;MH=surfaceState.MH;BM=surfaceState.BM;
 Z=surfaceState.z;Pk=testSavedPk?testSavedPk.pk:[];logPiles=testSavedPk?testSavedPk.logs:[];
 leafGround=testSavedPk?testSavedPk.leaf:[];
 if(testSavedAnimals){Aranas=testSavedAnimals.Aranas;AranaNidos=testSavedAnimals.AranaNidos;
  Serpientes=testSavedAnimals.Serpientes;SerpNidos=testSavedAnimals.SerpNidos;
  Ratas=testSavedAnimals.Ratas;RataNidos=testSavedAnimals.RataNidos;
  Escorpiones=testSavedAnimals.Escorpiones;EscorpionNidos=testSavedAnimals.EscorpionNidos;
  crabs=testSavedAnimals.crabs;testSavedAnimals=null}
 if(testSavedPlaced){placedBeds.length=0;placedBeds.push(...testSavedPlaced.beds);
  placedWorkbenches.length=0;placedWorkbenches.push(...testSavedPlaced.mesas);
  placedTorches.length=0;placedTorches.push(...testSavedPlaced.torches);
  floorVar=testSavedPlaced.floorVar;floorBase=testSavedPlaced.floorBase;floorUnder=testSavedPlaced.floorUnder;
  wallRot=testSavedPlaced.wallRot;wallHp=testSavedPlaced.wallHp;wallMax=testSavedPlaced.wallMax;wallOff=testSavedPlaced.wallOff;
  wallMat=testSavedPlaced.wallMat||{};
  testSavedPlaced=null}
 P.x=testReturn.x;P.y=testReturn.y;camX=P.x-VW/2;camY=P.y-VH/2;
 inTestZone=false;surfaceState=null;testReturn=null;testSigns=[];testPen=null;testLanes=[];
 curMines=[];Bu=[];Sp=[];Bo=[];chunkCache.clear();
 if(typeof clearMiningState==='function')clearMiningState();
 if(testSavedWeather){weather=testSavedWeather.weather;wxManual=testSavedWeather.wxManual;
  wxManualDay=testSavedWeather.wxManualDay;rainCat=testSavedWeather.rainCat;rainFade=testSavedWeather.rainFade;
  testSavedWeather=null;seedWx()}else wxManual=false;
 climateTick();setRainSound();toast('DE VUELTA EN TU REFUGIO');
}
function tryTestSign(chosen){
 if(!inTestZone||!P)return false;
 let best=chosen||null,bd=chosen?0:1e9;
 if(!best)for(const s of testSigns){const d=Math.hypot(P.x-(s.tx*T+16),P.y-(s.ty*T+16));if(d<bd){bd=d;best=s}}
 if(!best||bd>56)return false;
 if(best.kind==='home')exitTestZone();
 else if(best.kind==='options')openTestOptions();
 return true;
}

/* ---------- BÚNKER PILOTO (2026-12-10, decisiones que tomé) ----------
   Exterior en la pradera, un poco al norte de la escalera verde de la
   mina garantizada (solo supervivencia, como las cuevas). Interior
   nuevo y pequeño: 5 habitaciones militares, luz roja de emergencia,
   tarjeta para la armería, botín normal, pocos zombis separados y
   salida secreta. Solo explorar: al ir inCave=true el modo
   construcción, camas, mesa y demás colocables quedan bloqueados por
   los guardas que ya existen para cuevas.
   Tiles: 109 cuerpo exterior, 110 puerta doble exterior, 111 suelo
   interior, 112 pared interior, 113 puerta con tarjeta, 114 puerta
   interior abierta, 115 puerta interior cerrada, 116 mueble militar,
   117 caja de botín, 118 tarjeta, 119 trampilla secreta interior,
   120 puerta doble interior (salida), 122 trampilla secreta exterior. */
let bunker=null,inBunker=false,bunkerFurn={},bunkerLights=[];
let bunkerState={card:false,doors:{},loot:{},zombies:{},gate:false,lightsOn:{}};
function bunkerFreshState(){return{card:false,doors:{},loot:{},zombies:{},gate:false,lightsOn:{}}}
function genBunker(){
 bunker=null;
 if(typeof gameMode==='undefined'||gameMode!=='supervivencia')return;
 const gc=CAVES.find(c=>c.guaranteed);if(!gc)return;
 const W=11,H=7,lx=gc.l1[0],ly=gc.l1[1];
 const bad=new Set([19,20,32,37,39,40,41,43,98,99,100,101,102,103,104,105,106,107,108]);
 /* Sitio: pradera un poco al norte de la escalera verde. Se puntúa
    TODO el área (no la primera fila válida) y se degrada con gracia:
    primero pradera/bosque cerca, luego más lejos y con jungla en el
    borde (se despeja a pradera), nunca agua/playa/desierto/pantano/
    ruinas ni encima de cuevas, botín o spawn. */
 const scoreAt=(bx,by,allowJungle)=>{
  if(bx<3||by<17||bx+W>=MW-3||by+H+2>=MH-3)return -1; /* hueco al norte para trampilla+cerca */
  let pen=0;
  for(let y=by-15;y<=by+H+1;y++)for(let x=bx-1;x<=bx+W;x++){
   const t=M[y]&&M[y][x];if(t===undefined||bad.has(t))return -1;
   const bm=BM[y*MW+x];
   if(bm===1||bm===5||bm===6||bm===7)return -1;
   if(bm===3){if(!allowJungle)return -1;pen+=3}
   else if(bm!==0)pen+=1.5; /* borde de bosque: se despeja */
  }
  for(const c of CAVES){if(Math.hypot(bx+5-c.l1[0],by+3-c.l1[1])<10)return -1;
   if(c.l2&&Math.hypot(bx+5-c.l2[0],by+3-c.l2[1])<10)return -1;
   /* ninguna escalera pegada al edificio ni frente a la puerta */
   for(const L of[c.l1,c.l2])if(L&&L[0]>=bx-3&&L[0]<=bx+W+2&&L[1]>=by-17&&L[1]<=by+H+5)return -1}
  if(Math.hypot(bx+5-spawnTX,by+3-spawnTY)<14)return -1;
  return Math.abs((by+H)-(ly-10))*2+Math.abs(bx+5-lx)*.8+pen;
 };
 let best=null;
 for(const[dy0,dy1,dxr,jungle]of[[-34,-13,42,false],[-58,-11,80,true],[-110,-9,150,true]]){
  for(let by=ly+dy0;by<=ly+dy1;by++)for(let dx=-dxr;dx<=dxr;dx++){
   const bx=lx+dx-5,score=scoreAt(bx,by,jungle);
   if(score<0)continue;
   if(!best||score<best.score)best={bx,by,score};
  }
  if(best)break;
 }
 if(!best)return;
 const bx=best.bx,by=best.by;
 for(let y=by-15;y<=by+H+1;y++)for(let x=bx-1;x<=bx+W;x++){M[y][x]=0;BM[y*MW+x]=0}
 for(let y=by;y<by+H;y++)for(let x=bx;x<bx+W;x++)M[y][x]=109;
 M[by+H-1][bx+5]=110;M[by+H-1][bx+6]=110;
 for(let x=bx+4;x<=bx+7;x++){M[by+H][x]=13;M[by+H+1][x]=13} /* sendero de tierra a la puerta */
 /* Trampilla secreta: EXACTAMENTE 10 tiles al norte del edificio
, camuflada entre hierba dentro de un
    patio cercado con valla alta gris de cuadritos. La salida de la
    cerca es una puerta de metal al este que solo abre con la llave
    del maletín de la armería; abierta queda para siempre. Si sales
    por la trampilla sin llave, vuelves por la misma trampilla. */
 const secret=[bx+5,by-10];
 /* La reja ARRANCA en el búnker: los
    laterales bajan pegados a las esquinas del edificio y el propio
    edificio cierra el patio por el sur; no es un recinto separado. */
 const fx0=bx,fx1=bx+W-1,fy0=by-14,fy1=by-1;
 for(let x=fx0;x<=fx1;x++)M[fy0][x]=121;
 for(let y=fy0;y<=fy1;y++){M[y][fx0]=121;M[y][fx1]=121}
 const gate=[bx+8,fy0]; /* puerta en la reja de arriba, bien visible */
 M[gate[1]][gate[0]]=(typeof bunkerState!=='undefined'&&bunkerState.gate)?124:123;
 M[secret[1]][secret[0]]=122;
 bunker={x:bx,y:by,w:W,h:H,door:[bx+5,by+H-1],secret:secret,gate:gate,fence:[fx0,fy0,fx1,fy1],ladder:[lx,ly]};
 if(typeof gatherNodes!=='undefined')gatherNodes=gatherNodes.filter(n=>!(n.tx>=bx-1&&n.tx<=bx+W&&n.ty>=by-15&&n.ty<=by+H+1)&&!(secret&&Math.abs(n.tx-secret[0])<=1&&Math.abs(n.ty-secret[1])<=1));
 landTiles=landTiles.filter(t=>WALK_T.includes(M[t[1]][t[0]]));
}
function buildBunkerInterior(){
 /* Interior más pequeño y asimétrico:
    40x28, 5 habitaciones de formas distintas (L, recortes) y muebles
    pegados a esquinas/paredes, no en mitad estorbando. */
 const W=40,H=28,g=[];
 for(let y=0;y<H;y++)g.push(new Array(W).fill(112));
 const rect=(x0,y0,x1,y1)=>{for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)g[y][x]=111};
 rect(2,2,11,8);rect(2,9,8,10);          /* armería en L (tarjeta) */
 rect(28,2,37,7);rect(31,8,37,10);       /* máquinas/comunicaciones, recorte SO */
 rect(2,18,10,25);rect(2,16,7,17);       /* dormitorio con saliente norte */
 rect(29,19,37,25);rect(33,17,37,18);    /* almacén con saliente NE */
 rect(15,19,24,25);rect(17,17,22,18);    /* entrada/guardia */
 rect(2,13,37,14);                       /* pasillo horizontal */
 rect(19,2,20,25);                       /* pasillo vertical */
 const furn={};
 const put=(x,y,kind,label)=>{g[y][x]=116;furn[x+','+y]={kind:kind,label:label}};
 /* Armería: esquinas; maletín con la llave de la cerca + dinamita */
 put(2,2,'estante','Estante de armas');put(3,2,'estante','Estante de armas');put(2,10,'caja','Cajas de munición');
 put(8,10,'barril','Barril militar');put(11,2,'taquilla','Taquillas');
 g[3][10]=126; /* maletín: llave cerca + dinamita + granada */
 g[8][11]=117; /* caja: subfusil + balas */
 /* Máquinas: esquinas, trampilla esquina NE lejos de consolas */
 put(28,2,'maquina','Generador');put(29,2,'maquina','Generador');put(37,10,'radio','Consola de comunicaciones');
 put(31,10,'barril','Barril de combustible');put(37,7,'caja','Cajas de repuestos');
 g[3][36]=119; /* trampilla secreta */
 g[2][33]=117; /* caja: dinamita + mechero */
 /* Dormitorio: literas en paredes, tarjeta esquina SO */
 put(2,18,'litera','Litera');put(2,21,'litera','Litera');put(10,18,'taquilla','Taquillas');
 put(10,25,'mesa','Mesa');put(7,16,'taquilla','Taquillas');
 g[24][3]=118;
 /* Almacén: esquinas */
 put(29,25,'caja','Cajas militares');put(29,24,'caja','Cajas militares');put(37,17,'estante','Estantería');
 put(33,25,'barril','Barril militar');
 g[24][36]=117; /* caja: botiquín + granada + balas */
 /* Entrada/guardia: esquinas */
 put(15,19,'mesa','Mesa de guardia');put(24,19,'radio','Radio de guardia');
 put(15,25,'taquilla','Taquillas');put(24,25,'barril','Barril militar');
 g[25][17]=117; /* botín pequeño */
 put(2,13,'caja','Cajas militares');put(37,14,'barril','Barril militar');
 /* Interruptores de luz en pared (tile 125, E junto a la pared):
    dormitorio, máquinas y almacén. El resto va con luz roja tenue. */
 g[1][30]=125;   /* máquinas, pared norte frontal (lejos de la caja 33,2) */
 g[17][9]=125;   /* dormitorio, pared norte frontal */
 g[18][30]=125;  /* almacén, pared norte frontal */
 /* Puertas y pasillitos de acceso */
 g[11][6]=113;g[12][6]=111;   /* armería con tarjeta */
 g[11][33]=115;g[12][33]=111; /* máquinas cerrada */
 g[15][5]=114;                /* dormitorio abierta */
 g[15][34]=115;g[16][34]=111; /* almacén cerrada */
 g[15][20]=114;g[16][20]=111; /* entrada abierta */
 g[26][19]=120;g[26][20]=120; /* puerta doble de salida */
 /* Hueco junto a la puerta de entrada (2026-12-10): el pasillo vertical
    (x19-20) dejaba el tile (19,15) como suelo y se podía pasar por al
    lado de la puerta cerrada; ahora es pared como el resto de la fila y
    solo queda el vano de 1 tile de la puerta (20,15). */
 g[15][19]=112;
 /* Estado persistente: tarjeta cogida, puertas abiertas.
    (La tarjeta también vive como ítem: al cogerla se da el ítem.) */
 if(bunkerState.card&&g[24][3]===118)g[24][3]=111;
 for(const k in bunkerState.doors){if(!bunkerState.doors[k])continue;
  const[x,y]=k.split(',').map(Number);if(g[y]&&[113,114,115].includes(g[y][x]))g[y][x]=114}
 /* Luces (menos luces, hace falta linterna):
    quitadas las 3 del pasillo —[19,13] centro, [6,13] oeste y [33,13]
    este—; el pasillo queda a oscuras y solo queda la luz de la
    entrada [19,21]. Las 3 habitaciones con interruptor (máquinas,
    dormitorio, almacén) siguen igual: solo brillan si se enciende
    su interruptor; la armería no tiene interruptor y queda en
    penumbra roja. */
 const lights=[[19,21]];
 if(bunkerState.lightsOn&&bunkerState.lightsOn.maquinas)lights.push([33,5]);
 if(bunkerState.lightsOn&&bunkerState.lightsOn.dormitorio)lights.push([6,21]);
 if(bunkerState.lightsOn&&bunkerState.lightsOn.almacen)lights.push([33,21]);
 const spots=[[6,21],[33,21],[20,13],[33,6],[6,6]];
 return{g:g,W:W,H:H,furn:furn,lights:lights,spots:spots};
}
function applyBunker(spawnTile){
 const built=buildBunkerInterior();
 M=built.g;MW=built.W;MH=built.H;BM=new Uint8Array(MW*MH);
 bunkerFurn=built.furn;bunkerLights=built.lights;
 curCave={idx:-99,bunker:true,theme:0,guaranteed:false,l1:bunker?bunker.door:[0,0],l2:null};
 curTheme=0;curFloor=1;curCaveRiver=null;curTorches=[];curMines=[];curGather=[];curChests=[];curChestMap={};
 caveLadderBase=null;caveLadderBase2=null;caveDownLadder=null;
 inCave=true;inBunker=true;chunkCache.clear();Bu=[];Sp=[];Bo=[];Pk=[];Wx=[];
 if(typeof constructMode!=='undefined'&&constructMode&&typeof exitConstructMode==='function')exitConstructMode();
 buildMode=false;doorMode=false;floorMode=null;
 P.x=spawnTile[0]*T+16;P.y=spawnTile[1]*T+16;camX=P.x-VW/2;camY=P.y-VH/2;
 Z=[];
 built.spots.forEach((sp,si)=>{
  if(bunkerState.zombies[si])return; /* ya muerto: no reaparece */
  const c=ZT[0];
  Z.push({x:sp[0]*T+16,y:sp[1]*T+16,t:0,hp:c.hp*DIFF[diff].hp,sp:rr(c.sp[0],c.sp[1]),
   ph:rnd()*6,at:0,kx:0,ky:0,f:0,dir:2,side:1,g:rr(2,8),lc:99,lg:0,slow:0,sc:0,
   dm:{arm:0,leg:0,head:0},lastW:0,caveSpot:si,bunkerSpot:si});
 });
 if(typeof setBunkerAmbience==='function')setBunkerAmbience();
 if(typeof setRainSound==='function')setRainSound();
 toast('BÚNKER MILITAR — luz de emergencia');
}
function enterBunker(viaSecret){
 if(!bunker||inBunker||caveFading)return;
 if(typeof gameMode!=='undefined'&&gameMode!=='supervivencia')return;
 caveTransition(()=>{
  surfaceState={M:M,MW:MW,MH:MH,BM:BM,px:P.x,py:P.y,z:Z};
  applyBunker(viaSecret?[36,4]:[19,24]);if(typeof clearMiningState==='function')clearMiningState();
 });
}
function exitBunker(viaSecret){
 if(!inBunker||!surfaceState||caveFading)return;
 caveTransition(()=>{
  M=surfaceState.M;MW=surfaceState.MW;MH=surfaceState.MH;BM=surfaceState.BM;
  Z=surfaceState.z||[];
  if(viaSecret&&bunker&&bunker.secret){P.x=bunker.secret[0]*T+16;P.y=(bunker.secret[1]+1)*T+16}
  else if(bunker){P.x=(bunker.door[0]+0.5)*T+16;P.y=(bunker.door[1]+1)*T+16}
  else{P.x=surfaceState.px;P.y=surfaceState.py}
  camX=P.x-VW/2;camY=P.y-VH/2;
  inCave=false;inBunker=false;surfaceState=null;curCave=null;curTorches=[];curMines=[];curGather=[];
  bunkerFurn={};bunkerLights=[];chunkCache.clear();Bu=[];Sp=[];Bo=[];
  if(typeof clearMiningState==='function')clearMiningState();
  if(typeof setBunkerAmbience==='function')setBunkerAmbience();
  if(typeof setCaveAmbience==='function')setCaveAmbience();
  if(typeof setRainSound==='function')setRainSound();
 });
}
function enterBunkerSaved(px,py){
 if(!bunker)return false;
 surfaceState={M:M,MW:MW,MH:MH,BM:BM,px:(bunker.door[0]+0.5)*T+16,py:(bunker.door[1]+1)*T+16,z:Z};
 applyBunker([Math.floor(px/T),Math.floor(py/T)]);
 if(typeof clearMiningState==='function')clearMiningState();
 P.x=px;P.y=py;camX=P.x-VW/2;camY=P.y-VH/2;
 return true;
}

/* ===== BÚNKER PILOTO: dibujo cenital (exterior por frame con Y-sort,
   interior horneado en chunk + redibujo de props en profundidad) ===== */
function paintBunkerHatchOut(tx,ty){const x=tx*T,y=ty*T;
 R2(mc,x+3,y+6,26,22,'rgba(0,0,0,.28)');
 R2(mc,x+4,y+4,24,24,'#4c5157');R2(mc,x+4,y+4,24,3,'#6d737b');R2(mc,x+4,y+25,24,3,'#33373c');
 R2(mc,x+7,y+7,18,18,'#565c63');R2(mc,x+7,y+7,18,2,'#7d848d');
 for(const[rx,ry]of[[6,6],[24,6],[6,24],[24,24]])R2(mc,x+rx,y+ry,2,2,'#2c2f33');
 R2(mc,x+13,y+13,6,6,'#3a3e43');R2(mc,x+15,y+11,2,10,'#8a9099');R2(mc,x+11,y+15,10,2,'#8a9099');
 R2(mc,x+8,y+20,5,3,'#8a5a34');R2(mc,x+20,y+9,4,2,'#7a4a2c'); /* óxido */
 for(let k=0;k<26;k++){const gx=x+1+(hs(tx,ty,k+77)*29|0),gy=y+1+(hs(tx,ty,k+78)*29|0);
  R2(mc,gx,gy,2,5,k%3?'#3f612e':'#557a3a');R2(mc,gx-1,gy+1,4,2,k%2?'#4a7038':'#648a44')} /* camuflada con hojas/hierbas, pero se distingue la tapa */
}
function bunkerFloor(tx,ty){const x=tx*T,y=ty*T,v=hs(tx,ty,31);
 R2(mc,x,y,T,T,v<.33?'#5d6063':v<.66?'#616468':'#595c60');
 R2(mc,x,y,T,1,'#4a4d50');R2(mc,x,y,1,T,'#4a4d50');
 R2(mc,x+2,y+2,2,2,'#767b80');R2(mc,x+28,y+2,2,2,'#767b80');R2(mc,x+2,y+28,2,2,'#767b80');R2(mc,x+28,y+28,2,2,'#767b80');
 if(hs(tx,ty,32)>.72)R2(mc,x+6+(hs(tx,ty,33)*18|0),y+8+(hs(tx,ty,34)*16|0),6,3,'rgba(122,74,44,.45)'); /* mancha de óxido */
 if(hs(tx,ty,35)>.8)R2(mc,x+4+(hs(tx,ty,36)*20|0),y+20,8,1,'rgba(0,0,0,.3)');
}
function paintBunkerTile(tx,ty){const t=M[ty][tx],x=tx*T,y=ty*T;
 const at=(a,b)=>(M[b]&&M[b][a]!==undefined)?M[b][a]:112;
 const floorish=v=>v===111||v===114||v===116||v===117||v===118||v===119||v===126;
 if(t===112){ /* pared: frontal si al sur hay suelo, lateral si hay suelo a un lado, si no techo oscuro */
  if(floorish(at(tx,ty+1))){
   R2(mc,x,y,T,7,'#3f4348');R2(mc,x,y,T,2,'#5a5f66'); /* coronación */
   R2(mc,x,y+7,T,19,'#6d706c');R2(mc,x,y+7,T,2,'#82857f');
   R2(mc,x,y+15,T,1,'#565a56');R2(mc,x+15,y+7,1,19,'#565a56');
   for(let k=0;k<3;k++){const rx=x+3+(hs(tx,ty,k+41)*26|0);
    if(hs(tx,ty,k+42)>.45)R2(mc,rx,y+8,2,6+(hs(tx,ty,k+43)*10|0),'rgba(138,90,52,.65)')} /* chorreones de óxido */
   if(hs(tx,ty,44)>.78){R2(mc,x+6,y+10,20,8,'#4c5157');for(let k=0;k<4;k++)R2(mc,x+8,y+11+k*2,16,1,'#2c2f33')} /* rejilla */
   R2(mc,x,y+26,T,6,'#3a3d3a');R2(mc,x,y+26,T,1,'#22251f'); /* zócalo */
  }else if(floorish(at(tx-1,ty))||floorish(at(tx+1,ty))){
   R2(mc,x,y,T,T,'#4a4e52');R2(mc,x,y,T,3,'#5f646b');
   if(floorish(at(tx-1,ty)))R2(mc,x,y,4,T,'#6d706c');if(floorish(at(tx+1,ty)))R2(mc,x+28,y,4,T,'#6d706c');
   if(hs(tx,ty,45)>.6)R2(mc,x+8+(hs(tx,ty,46)*14|0),y+10,3,12,'rgba(138,90,52,.5)');
  }else{
   R2(mc,x,y,T,T,'#26292e');R2(mc,x,y,T,1,'#33373d');R2(mc,x,y,1,T,'#33373d');
   if(hs(tx,ty,47)>.85)R2(mc,x+8,y+12,10,4,'rgba(122,74,44,.35)');
  }
  return}
 bunkerFloor(tx,ty);
 if(t===111)return;
 if(t===114){ /* puerta abierta: SOLO marco y umbral (2026-12-10). La hoja
   corrida con su manija gris quedaba flotando dentro del vano al abrir;
   ahora la hoja desaparece por completo y se ve el suelo del otro lado.
   Negro metálico como las cerradas: marco #10141a, umbral dorado. */
  R2(mc,x,y,4,T,'#10141a');R2(mc,x+28,y,4,T,'#10141a');R2(mc,x,y,T,4,'#10141a');
  R2(mc,x+4,y+28,24,2,'rgba(217,177,59,.6)');return}
 if(t===113||t===115){ /* puerta cerrada; la de tarjeta lleva lector.
   Negro metálico (2026-12-10): cuerpo #1a1d22 con brillo #3a4048 y
   remaches #454b54; antes #565c63, casi igual que el suelo. Marco,
   bisagras/manijas claras y franja de aviso se conservan. */
  R2(mc,x+1,y+1,30,31,'#0e1013');R2(mc,x+3,y+3,26,27,'#1a1d22');R2(mc,x+3,y+3,26,3,'#3a4048');
  R2(mc,x+15,y+3,2,27,'#0b0d0f');R2(mc,x+6,y+7,8,6,'#0c0f13');R2(mc,x+18,y+7,8,6,'#0c0f13');
  R2(mc,x+6,y+7,8,1,'#7d9db0');R2(mc,x+18,y+7,8,1,'#7d9db0');
  R2(mc,x+12,y+17,3,7,'#c8ccd2');R2(mc,x+17,y+17,3,7,'#c8ccd2');
  for(const[rx,ry]of[[5,14],[25,14],[5,25],[25,25]])R2(mc,x+rx,y+ry,2,2,'#454b54'); /* remaches */
  for(let k=0;k<4;k++)R2(mc,x+3+k*7,y+27,4,3,k%2?'#d9b13b':'#0b0d0f'); /* franja de aviso */
  if(hs(tx,ty,48)>.5)R2(mc,x+5,y+20,4,8,'rgba(138,90,52,.55)');
  if(t===113){R2(mc,x+23,y+14,7,11,'#23272e');R2(mc,x+24,y+15,5,2,bunkerState.card?'#57d977':'#ff5040');
   R2(mc,x+24,y+19,5,4,'#3a3e43');R2(mc,x+25,y+20,3,1,'#c8ccd2')}
  return}
 if(t===120){ /* puerta doble de salida (una hoja por tile) */
  const left=at(tx-1,ty)!==120;
  R2(mc,x,y+2,T,30,'#454a50');R2(mc,x+2,y+4,28,26,'#565c63');R2(mc,x+2,y+4,28,3,'#767d86');
  R2(mc,x+(left?8:14),y+8,10,7,'#20262c');R2(mc,x+(left?8:14),y+8,10,1,'#7d9db0');
  R2(mc,x+3,y+19,26,3,'#c8ccd2');R2(mc,x+3,y+19,26,1,'#f0f2f4'); /* barra de empuje */
  if(left){mc.fillStyle='#efe0bd';mc.fillRect(x+2,y-6,60,11);mc.strokeStyle='#6b4423';mc.lineWidth=1;mc.strokeRect(x+2.5,y-5.5,59,10);
   mc.fillStyle='#8a1f1f';mc.font='700 9px Oswald,sans-serif';mc.textAlign='center';mc.fillText('SALIDA',x+32,y+3)}
  return}
 if(t===119){ /* trampilla secreta interior */
  R2(mc,x+3,y+4,26,24,'rgba(0,0,0,.3)');R2(mc,x+4,y+3,24,24,'#4c5157');R2(mc,x+4,y+3,24,3,'#6d737b');
  R2(mc,x+7,y+6,18,18,'#565c63');R2(mc,x+7,y+6,18,2,'#7d848d');
  for(const[rx,ry]of[[6,5],[24,5],[6,23],[24,23]])R2(mc,x+rx,y+ry,2,2,'#2c2f33');
  R2(mc,x+13,y+12,6,6,'#3a3e43');R2(mc,x+15,y+10,2,10,'#9aa0a8');R2(mc,x+11,y+14,10,2,'#9aa0a8');
  R2(mc,x+8,y+20,6,3,'#8a5a34');return}
 if(t===118){ /* tarjeta de acceso en el suelo, con brillo */
  R2(mc,x+6,y+12,20,13,'rgba(255,240,190,.35)');
  if(drawSpr55Fit(mc,'tarjeta',x+16,y+26,24,18))return;
  R2(mc,x+8,y+13,17,11,'#e8ecf0');R2(mc,x+8,y+13,17,3,'#2a6fb4');R2(mc,x+10,y+18,8,2,'#8a9099');
  R2(mc,x+20,y+18,3,3,'#d9b13b');R2(mc,x+8,y+23,17,1,'#b8bcc2');return}
 if(t===117){ /* caja militar de botín */
  const st=bunkerState.loot[tx+','+ty],empty=st&&st.slots.every(s=>!s);
  R2(mc,x+3,y+22,26,6,'rgba(0,0,0,.3)');
  R2(mc,x+4,y+9,24,18,'#4a5a3a');R2(mc,x+4,y+9,24,4,'#5f7349');R2(mc,x+4,y+23,24,4,'#39462e');
  if(empty){R2(mc,x+4,y+4,24,6,'#39462e');R2(mc,x+7,y+10,18,8,'#22291c')}
  else{R2(mc,x+4,y+6,24,5,'#5f7349');R2(mc,x+4,y+6,24,2,'#768c5c');
   R2(mc,x+8,y+11,3,5,'#c8ccd2');R2(mc,x+21,y+11,3,5,'#c8ccd2')}
  R2(mc,x+13,y+15,6,6,'#efe0bd');R2(mc,x+15,y+16,2,4,'#4a5a3a');R2(mc,x+14,y+17,4,2,'#4a5a3a'); /* cruz */
  return}
 if(t===125){ /* interruptor EN LA PARED frontal norte, nunca en el suelo */
  const room=ty<12?'maquinas':tx<15?'dormitorio':'almacen';
  const on=bunkerState.lightsOn&&bunkerState.lightsOn[room];
  /* pared frontal completa detrás de la placa */
  R2(mc,x,y,T,7,'#3f4348');R2(mc,x,y,T,2,'#5a5f66');
  R2(mc,x,y+7,T,19,'#6d706c');R2(mc,x,y+7,T,2,'#82857f');
  R2(mc,x,y+15,T,1,'#565a56');R2(mc,x+15,y+7,1,19,'#565a56');
  R2(mc,x+3,y+9,2,9,'rgba(138,90,52,.65)');R2(mc,x+27,y+10,2,7,'rgba(138,90,52,.5)');
  R2(mc,x,y+26,T,6,'#3a3d3a');R2(mc,x,y+26,T,1,'#22251f');
  /* placa del interruptor a media altura de la pared */
  R2(mc,x+10,y+8,12,17,'#26292e');R2(mc,x+11,y+9,10,15,'#efe0bd');
  R2(mc,x+13,y+11,6,8,'#3a3e43');
  R2(mc,x+14,on?y+12:y+15,4,4,on?'#57d977':'#8a1f1f');
  R2(mc,x+14,y+21,4,2,'#6b4423');return}
 if(t===126){ /* maletín militar (llave de la cerca) */
  const st=bunkerState.loot[tx+','+ty],empty=st&&st.slots.every(s2=>!s2);
  R2(mc,x+3,y+23,26,5,'rgba(0,0,0,.3)');
  R2(mc,x+4,y+11,24,15,'#5a4632');R2(mc,x+4,y+11,24,4,'#755c40');R2(mc,x+4,y+22,24,4,'#42321f');
  if(empty){R2(mc,x+4,y+6,24,6,'#42321f');R2(mc,x+7,y+12,18,7,'#241a0e')}
  else{R2(mc,x+12,y+6,8,6,'#42321f');R2(mc,x+14,y+7,4,3,'#241a0e');
   R2(mc,x+8,y+15,3,5,'#c8ccd2');R2(mc,x+21,y+15,3,5,'#c8ccd2')}
  R2(mc,x+13,y+17,6,5,'#d9b13b');return}
 if(t===116){const f=bunkerFurn[tx+','+ty],kind=f?f.kind:'caja';
  R2(mc,x+3,y+24,26,5,'rgba(0,0,0,.3)');
  if(kind==='litera'){
   R2(mc,x+3,y+4,26,24,'#3f4a3a');R2(mc,x+5,y+6,22,9,'#6a7a5a');R2(mc,x+5,y+17,22,9,'#5a6a4c');
   R2(mc,x+6,y+7,7,6,'#e8e4da');R2(mc,x+6,y+18,7,6,'#e8e4da');
   R2(mc,x+14,y+6,13,9,'#7a4a3a');R2(mc,x+14,y+17,13,9,'#4a5a6a');
   R2(mc,x+3,y+4,3,24,'#2c3328');R2(mc,x+26,y+4,3,24,'#2c3328');R2(mc,x+3,y+15,26,2,'#2c3328');
  }else if(kind==='taquilla'){
   R2(mc,x+5,y+3,22,26,'#4c5a52');R2(mc,x+5,y+3,22,3,'#65766c');R2(mc,x+15,y+3,2,26,'#333d37');
   for(let k=0;k<3;k++){R2(mc,x+8,y+8+k*3,6,1,'#2c332e');R2(mc,x+18,y+8+k*3,6,1,'#2c332e')}
   R2(mc,x+12,y+17,2,5,'#c8ccd2');R2(mc,x+18,y+17,2,5,'#c8ccd2');
   R2(mc,x+8,y+24,5,3,'rgba(138,90,52,.6)');
  }else if(kind==='mesa'){
   R2(mc,x+2,y+8,28,16,'#6b5a43');R2(mc,x+2,y+8,28,3,'#8a7554');R2(mc,x+2,y+21,28,3,'#4f4230');
   R2(mc,x+6,y+12,9,7,'#efe0bd');R2(mc,x+7,y+14,7,1,'#8a8174');R2(mc,x+7,y+16,5,1,'#8a8174');
   R2(mc,x+19,y+12,7,5,'#3a3e43');R2(mc,x+20,y+13,5,2,'#57d977');
  }else if(kind==='barril'){
   disc(mc,x+16,y+15,11,'#4a5a3a');disc(mc,x+16,y+13,10,'#5f7349');disc(mc,x+16,y+13,7,'#4a5a3a');
   R2(mc,x+6,y+12,20,2,'#39462e');R2(mc,x+13,y+9,6,2,'#efe0bd');
R2(mc,x+20,y+18,4,5,'rgba(138,90,52,.65)');
  }else if(kind==='estante'){ /* más alta y ancha (parecían de juguete) */
   R2(mc,x+1,y-13,30,42,'#3a322a');R2(mc,x+1,y-13,30,4,'#65584a');R2(mc,x+1,y-13,3,42,'#55483c');R2(mc,x+28,y-13,3,42,'#2e2822');
   for(let r=0;r<4;r++){const ry=y-9+r*10;R2(mc,x+3,ry+7,26,3,'#241e18');R2(mc,x+3,ry+7,26,1,'#6a5a48');
    for(let k=0;k<4;k++){const bx=x+4+k*7,bh=5+((hs(tx+k,ty+r,51)*3)|0);
     R2(mc,bx,ry+7-bh,5,bh,['#6a7a5a','#8a6a4a','#5a6a7a','#7a4a3a'][(tx+ty+r+k)%4]);
     R2(mc,bx,ry+7-bh,5,1,'rgba(255,243,208,.35)')}}
  }else if(kind==='maquina'){
   R2(mc,x+3,y+6,26,21,'#565c63');R2(mc,x+3,y+6,26,4,'#767d86');R2(mc,x+3,y+23,26,4,'#3a3e43');
   for(let k=0;k<4;k++)R2(mc,x+6,y+13+k*3,12,1,'#2c2f33');
   disc(mc,x+23,y+14,4,'#efe0bd');R2(mc,x+23,y+11,1,3,'#8a1f1f');
   R2(mc,x+20,y+20,3,3,'#ff5040');R2(mc,x+25,y+20,3,3,'#57d977');
   R2(mc,x+6,y+8,6,3,'rgba(138,90,52,.6)');
  }else if(kind==='radio'){
   R2(mc,x+3,y+9,26,17,'#3f4a44');R2(mc,x+3,y+9,26,3,'#57665e');
   R2(mc,x+6,y+13,10,6,'#17301f');R2(mc,x+7,y+15,11,1,'#57d977');R2(mc,x+7,y+18,7,1,'#3a9a55');
   disc(mc,x+23,y+15,3,'#26292e');disc(mc,x+23,y+22,3,'#26292e');
   R2(mc,x+25,y+2,1,8,'#9aa0a8');R2(mc,x+24,y+1,3,2,'#ff5040');
  }else{ /* caja */
   R2(mc,x+4,y+7,24,20,'#5a6a44');R2(mc,x+4,y+7,24,4,'#6f8154');R2(mc,x+4,y+23,24,4,'#455236');
   R2(mc,x+4,y+15,24,2,'#455236');R2(mc,x+14,y+7,3,20,'#455236');
   R2(mc,x+7,y+10,5,3,'#efe0bd');
  }
  return}
}
function drawBunkerExterior(cx,cy){if(!bunker)return;
 const x=Math.round(bunker.x*T-cx),y=Math.round(bunker.y*T-cy),W=bunker.w*T,H=bunker.h*T;
 const c=X,rr2=(a,b,w,h,col)=>R2(c,a,b,w,h,col);
 /* sombra y losa de hormigón */
 c.fillStyle='rgba(0,0,0,.30)';c.beginPath();c.ellipse(x+W/2+8,y+H+6,W/2+14,16,0,0,6.3);c.fill();
 rr2(x-8,y+H-14,W+16,16,'#8a8d88');rr2(x-8,y+H-14,W+16,3,'#a8aba4');rr2(x-8,y+H-3,W+16,3,'#6d706c');
 /* pared frontal */
 const fy=y+H-46;
 rr2(x,fy,W,46,'#777a74');rr2(x,fy,W,4,'#8f928a');
 for(let i=1;i<bunker.w;i++)rr2(x+i*T,fy+4,1,42,'rgba(0,0,0,.22)');
 for(let k=0;k<10;k++){const rx=x+8+((hs(bunker.x+k,bunker.y,61)*(W-16))|0);
  if(hs(bunker.x+k,bunker.y,62)>.4)rr2(rx,fy+6,3,10+((hs(bunker.x+k,bunker.y,63)*22)|0),'rgba(138,90,52,.5)')}
 rr2(x,fy+40,W,6,'#55584f');
 /* laterales */
 rr2(x,fy-6,10,52,'#5d605a');rr2(x+W-10,fy-6,10,52,'#5d605a');
 /* techo de plancha plateada oscura */
 const rh=H-46;
 rr2(x-4,y-6,W+8,rh+10,'#3a3e43'); /* parapeto */
 rr2(x,y-2,W,rh+4,'#565b61');
 for(let j=0;j<6;j++){const py=y-2+j*((rh+4)/6);
  rr2(x,py,W,3,j%2?'#646a71':'#6d737b');rr2(x,py+3,W,1,'#3f4348');
  for(let i=0;i<8;i++){const px=x+((i*47+(j%2)*23)%W);
   rr2(px,py+6,1,(rh+4)/6-8,'rgba(0,0,0,.25)');rr2(px+3,py+5,2,2,'#8a9099');rr2(px+3,py+(rh+4)/6-4,2,2,'#33373c')}}
 for(let k=0;k<8;k++){const rx=x+10+((hs(bunker.x+k,bunker.y,64)*(W-40))|0),ry=y+6+((hs(bunker.x+k,bunker.y,65)*(rh-24))|0);
  if(hs(bunker.x+k,bunker.y,66)>.45)rr2(rx,ry,14,6,'rgba(138,90,52,.35)')} /* óxido en la plancha */
 /* estrella militar y rótulo en el techo */
 c.save();c.translate(x+52,y+44);c.fillStyle='rgba(239,224,189,.75)';c.beginPath();
 for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?8:19;
  const px=Math.cos(a)*r,py=Math.sin(a)*r;i?c.lineTo(px,py):c.moveTo(px,py)}
 c.closePath();c.fill();c.restore();
 c.fillStyle='rgba(239,224,189,.8)';c.font='700 17px Oswald,sans-serif';c.textAlign='left';
 c.fillText('BÚNKER 01',x+84,y+50);
 /*  */
 /* antena */
 rr2(x+W-24,y-34,2,40,'#9aa0a8');rr2(x+W-32,y-28,18,2,'#9aa0a8');rr2(x+W-25,y-38,4,4,'#ff5040');
 /* puerta doble */
 const dx=x+5*T,dw=2*T,dy=fy+2,dh=44;
 rr2(dx-5,dy-5,dw+10,dh+5,'#3a3e43');rr2(dx-5,dy-5,dw+10,4,'#6d737b');
 rr2(dx,dy,dw/2-1,dh,'#4c5157');rr2(dx+dw/2+1,dy,dw/2-1,dh,'#454a50');
 rr2(dx,dy,dw,3,'#767d86');
 rr2(dx+7,dy+7,17,9,'#20262c');rr2(dx+dw-24,dy+7,17,9,'#20262c');
 rr2(dx+7,dy+7,17,2,'#7d9db0');rr2(dx+dw-24,dy+7,17,2,'#7d9db0');
 rr2(dx+dw/2-7,dy+22,4,10,'#c8ccd2');rr2(dx+dw/2+3,dy+22,4,10,'#c8ccd2');
 rr2(dx-8,y+H-2,dw+16,5,'#9a9d96'); /* escalón */
 /* Cartel de peligro mas pequeno (88x26, un 25 % menos que los
    118x34 de antes) y centrado en el tramo de pared a la izquierda
    de la puerta: su centro cae en el centro de ese tramo y en el
    centro vertical de la pared, sin tapar puerta ni ventana. */
 const sx=x+36,sy=fy+10;
 rr2(sx,sy,88,26,'#efe0bd');c.strokeStyle='#8a1f1f';c.lineWidth=2;c.strokeRect(sx+1,sy+1,86,24);
 c.fillStyle='#d9b13b';c.beginPath();c.moveTo(sx+12,sy+5);c.lineTo(sx+20,sy+20);c.lineTo(sx+4,sy+20);c.closePath();c.fill();
 c.strokeStyle='#26292e';c.lineWidth=1.2;c.stroke();
 c.fillStyle='#26292e';c.font='700 11px Oswald,sans-serif';c.textAlign='center';c.fillText('!',sx+12,sy+18);
 c.textAlign='left';c.fillStyle='#8a1f1f';c.font='700 13px Oswald,sans-serif';c.fillText('PELIGRO',sx+25,sy+14);
 c.fillStyle='#4a2f14';c.font='700 9px Oswald,sans-serif';c.fillText('ZONA MILITAR',sx+25,sy+23);
 /* ventana ciega y rejilla en la pared frontal */
 rr2(x+W-74,fy+10,44,16,'#20262c');rr2(x+W-74,fy+10,44,2,'#7d9db0');
 for(let k=0;k<4;k++)rr2(x+W-66+k*10,fy+10,2,16,'#454a50');
 rr2(x+W-64,fy+30,30,12,'#4c5157');for(let k=0;k<3;k++)rr2(x+W-61,fy+32+k*4,24,2,'#26292e');
}

/* Valla alta gris de cuadritos tipo metal (patio norte del búnker).
   Se dibuja con Y-sort por su base: detrás tapa al personaje,
   delante el personaje se ve completo. Colisión sólida en sol()
   (121/123 sólidos, 124 puerta abierta caminable). */
function paintFenceTile(tx,ty){
 const t=M[ty][tx],x=tx*T,y=ty*T,top=y-38;
 const post=(px)=>{R2(mc,px,top,4,T+38,'#5d646c');R2(mc,px,top,1,T+38,'#9aa0a8');R2(mc,px-1,top-2,6,4,'#454a50')};
 R2(mc,x,y+26,T,5,'rgba(0,0,0,.25)');
 if(t===124){ /* puerta abierta: hoja corrida contra la valla */
  R2(mc,x+24,top+4,7,T+30,'#6d737b');
  for(let k=0;k<5;k++)R2(mc,x+25,top+8+k*13,5,2,'#454a50');
  post(x);return}
 /* malla de cuadritos */
 mc.save();mc.beginPath();mc.rect(x,top,T,T+38);mc.clip();
 mc.strokeStyle='rgba(154,160,168,.85)';mc.lineWidth=1.4;
 for(let d=-T-40;d<T+40;d+=7){
  mc.beginPath();mc.moveTo(x+d,top);mc.lineTo(x+d+T+38,y+T);mc.stroke();
  mc.beginPath();mc.moveTo(x+d+T+38,top);mc.lineTo(x+d,y+T);mc.stroke()}
 mc.restore();
 R2(mc,x,top,T,3,'#7d848d');R2(mc,x,y+T-4,T,3,'#6d737b');
 post(x);post(x+T-4);
 if(t===123){ /* PUERTA de metal bien visible: hoja sólida distinta a la malla */
  R2(mc,x+1,top+1,T-2,T+36,'#39434c'); /* hoja azul-gris oscura */
  R2(mc,x+3,top+3,T-6,T+32,'#4a5864');R2(mc,x+3,top+3,T-6,3,'#7d8b96');
  for(let k=0;k<4;k++)R2(mc,x+5,top+10+k*15,T-10,2,'#39434c'); /* lamas */
  R2(mc,x+1,top+1,4,T+36,'#aeb4ba');R2(mc,x+T-5,top+1,4,T+36,'#aeb4ba'); /* marco claro */
  R2(mc,x+1,top+1,T-2,4,'#c8ccd2');R2(mc,x+1,y+T-5,T-2,4,'#8a9099');
  R2(mc,x+3,top+12,5,9,'#26292e');R2(mc,x+3,top+42,5,9,'#26292e'); /* bisagras */
  R2(mc,x+4,top+14,3,2,'#9aa0a8');R2(mc,x+4,top+44,3,2,'#9aa0a8');
  R2(mc,x+T-11,y-4,4,14,'#c8ccd2');R2(mc,x+T-13,y+1,8,4,'#e8ecf0'); /* manija */
  R2(mc,x+11,y-8,11,13,'#26292e');R2(mc,x+13,y-13,7,7,'#c8ccd2');R2(mc,x+15,y-11,3,4,'#39434c'); /* candado grande */
  R2(mc,x+15,y-4,3,5,'#ffd166')}
}

/* ---------- MINI ZONAS CON MINAS DE SUPERFICIE (2026-12-11) ----------
   Entre 7 y 12 mini zonas por mundo procedural, cada una con su propio
   parche de tierrita (tile 13), varias piedras tiradas en el suelo y UNA
   sola mina de UN solo tipo (nunca varios tipos juntos en una zona).
   Tipos solo los comunes de superficie, con peso por rareza (entre más
   rara, menos zonas): cobre 4, carbón 3, hierro 2, plata 1.
   Las zonas quedan muy separadas (mín. 26 tiles entre centros, mín. 10
   del punto de aparición y mín. 8 de cualquier escalera de cueva) para
   que el juego no sea tan fácil. Determinista por semilla (caveRng con
   mapSeed), así que al cargar partida se regeneran iguales y el
   mineState guardado (claves 'surf,tx,ty') sigue valiendo. */
function placeMiniMineZones(){
 surfaceMines.length=0;miniMineZones.length=0;
 if(typeof MW==='undefined'||!M||!MW)return;
 const rng=caveRng((contentSeed^0x6d696e65)>>>0); /* 'mine': recursos, semilla del jugador */
 const nZones=7+((rng()*6)|0); /* 7-12 */
 const types=[['cobre',4],['carbon',3],['hierro',2],['plata',1]];
 const pickType=()=>{let r=rng()*10;for(const[t,w]of types){r-=w;if(r<0)return t}return 'cobre'};
 const sx=((typeof initialSpawnTX==='number'&&initialSpawnTX!==null)?initialSpawnTX:(typeof spawnTX==='number'?spawnTX:MW/2))|0,
       sy=((typeof initialSpawnTY==='number'&&initialSpawnTY!==null)?initialSpawnTY:(typeof spawnTY==='number'?spawnTY:MH/2))|0;
 const centers=[];
 /* MINAS GARANTIZADAS EN SUPERFICIE:
    siempre 3 zonas de hierro y 3 de cobre, sin importar lo procedural.
    Una de hierro y una de cobre no muy lejos del punto inicial
    (15-45 tiles), las demás repartidas por el mapa, separadas entre
    sí y de las escaleras de cueva. Cada zona garantizada lleva 4-5
    montoncitos de su mineral. El resto de zonas sigue procedural. */
 const _mineTileOk=(x,y)=>x>=4&&y>=4&&x<MW-4&&y<MH-4&&M[y]&&WALK_T.includes(M[y][x])&&(M[y][x]===0||M[y][x]===1||M[y][x]===13);
 const _farCave=(x,y)=>{for(const cv of (typeof CAVES!=='undefined'?CAVES:[])){if(Math.hypot(x-cv.l1[0],y-cv.l1[1])<8)return false;if(cv.l2&&Math.hypot(x-cv.l2[0],y-cv.l2[1])<8)return false}return true};
 const _sepOk=(x,y,min)=>centers.every(c=>Math.hypot(x-c[0],y-c[1])>=min);
 const guaranteed=[];
 const _placeGuaranteed=(type,near)=>{
  for(let relax=0;relax<4;relax++){
   const dMin=near?15:30,dMax=near?(45+relax*20):1e9,sep=near?Math.max(10,16-relax*2):Math.max(14,24-relax*3);
   for(let t=0;t<3000;t++){
    const x=4+((rng()*(MW-8))|0),y=4+((rng()*(MH-8))|0);
    const d=Math.hypot(x-sx,y-sy);
    if(d<dMin||d>dMax||!_mineTileOk(x,y)||!_farCave(x,y)||!_sepOk(x,y,sep))continue;
    centers.push([x,y]);guaranteed.push({cx:x,cy:y,type:type,near:!!near});return;
   }
  }
  /* Respaldo determinista: barrido completo, el válido más cercano
     a la distancia buscada. Así nunca faltan las 3+3. */
  let best=null,bd=1e18;
  for(let y=4;y<MH-4;y++)for(let x=4;x<MW-4;x++){
   if(!_mineTileOk(x,y)||!_sepOk(x,y,8))continue;
   const d=Math.hypot(x-sx,y-sy),score=Math.abs(d-(near?28:90));
   if(score<bd){bd=score;best=[x,y]}
  }
  if(best){centers.push(best);guaranteed.push({cx:best[0],cy:best[1],type:type,near:!!near})}
 };
 _placeGuaranteed('hierro',true);_placeGuaranteed('cobre',true);
 _placeGuaranteed('hierro',false);_placeGuaranteed('cobre',false);
 _placeGuaranteed('hierro',false);_placeGuaranteed('cobre',false);
 for(const g of guaranteed){
  const R0=3+((rng()*2)|0);
  for(let dy=-R0;dy<=R0;dy++)for(let dx=-R0;dx<=R0;dx++){
   if(Math.hypot(dx,dy)>R0+rng()*.8)continue;
   const x=g.cx+dx,y=g.cy+dy;
   if(!M[y]||x<2||y<2||x>=MW-2||y>=MH-2)continue;
   if(M[y][x]===0||M[y][x]===1){M[y][x]=13;paintTile(x,y)}
  }
  /* 4-5 montoncitos del mismo mineral agrupados en la zona */
  const want=4+((rng()*2)|0);
  const offs=[[0,0],[2,0],[-2,1],[1,2],[-1,-2],[3,1],[-3,-1],[0,3],[2,-2],[-2,-2],[3,-1],[-3,2]];
  for(let i=offs.length-1;i>0;i--){const j=(rng()*(i+1))|0;const tmp=offs[i];offs[i]=offs[j];offs[j]=tmp}
  offs.sort((a,b)=>(Math.abs(a[0])+Math.abs(a[1]))-(Math.abs(b[0])+Math.abs(b[1])));
  let placed=0;
  for(const[dx,dy]of offs){
   if(placed>=want)break;
   const x=g.cx+dx,y=g.cy+dy;
   if(!M[y]||!WALK_T.includes(M[y][x]))continue;
   if(surfaceMines.some(m=>m.tx===x&&m.ty===y))continue;
   if(M[y][x]===0||M[y][x]===1){M[y][x]=13;paintTile(x,y)}
   surfaceMines.push({tx:x,ty:y,x:x*T+16,y:y*T+20,type:g.type,hits:3+((rng()*3)|0),res:mineCyclesFor(g.type),key:'surf,'+x+','+y});
   placed++;
  }
  miniMineZones.push({cx:g.cx,cy:g.cy,type:g.type,guaranteed:true,near:g.near,piles:placed});
  const nSt=4+((rng()*3)|0);
  for(let i=0;i<nSt;i++){
   const a=rng()*6.283,d=1+rng()*4.5;
   const px=Math.round(g.cx*T+16+Math.cos(a)*d*T),py=Math.round(g.cy*T+20+Math.sin(a)*d*T);
   const tx=Math.floor(px/T),ty=Math.floor(py/T);
   if(!M[ty]||!WALK_T.includes(M[ty][tx]))continue;
   Pk.push({x:px,y:py,kind:'res',id:'piedra',n:1});
  }
 }
 let tries=0;
 while(centers.length<guaranteed.length+nZones&&tries<4000){tries++;
  const x=4+((rng()*(MW-8))|0),y=4+((rng()*(MH-8))|0);
  if(Math.hypot(x-sx,y-sy)<10)continue;
  if(!M[y]||!WALK_T.includes(M[y][x]))continue;
  if(M[y][x]!==0&&M[y][x]!==1&&M[y][x]!==13)continue; /* solo pradera/sendero/tierra */
  let ok=true;
  for(const c of centers)if(Math.hypot(x-c[0],y-c[1])<26){ok=false;break}
  if(!ok)continue;
  for(const cv of (typeof CAVES!=='undefined'?CAVES:[])){if(Math.hypot(x-cv.l1[0],y-cv.l1[1])<8){ok=false;break}if(cv.l2&&Math.hypot(x-cv.l2[0],y-cv.l2[1])<8){ok=false;break}}
  if(!ok)continue;
  centers.push([x,y]);
 }
 for(const[cx,cy]of centers.slice(guaranteed.length)){
  const type=pickType();
  const R0=3+((rng()*2)|0);
  for(let dy=-R0;dy<=R0;dy++)for(let dx=-R0;dx<=R0;dx++){
   if(Math.hypot(dx,dy)>R0+rng()*.8)continue;
   const x=cx+dx,y=cy+dy;
   if(!M[y]||x<2||y<2||x>=MW-2||y>=MH-2)continue;
   if(M[y][x]===0||M[y][x]===1){M[y][x]=13;paintTile(x,y)}
  }
  surfaceMines.push({tx:cx,ty:cy,x:cx*T+16,y:cy*T+20,type:type,hits:3+((rng()*3)|0),res:mineCyclesFor(type),key:'surf,'+cx+','+cy});
  miniMineZones.push({cx:cx,cy:cy,type:type});
  const nSt=5+((rng()*4)|0); /* 5-8 piedras por zona, sin exagerar */
  for(let i=0;i<nSt;i++){
   const a=rng()*6.283,d=1+rng()*4.5;
   const px=Math.round(cx*T+16+Math.cos(a)*d*T),py=Math.round(cy*T+20+Math.sin(a)*d*T);
   const tx=Math.floor(px/T),ty=Math.floor(py/T);
   if(!M[ty]||!WALK_T.includes(M[ty][tx]))continue;
   Pk.push({x:px,y:py,kind:'res',id:'piedra',n:1});
  }
 }
 /* La tierra de la mini-zona (13) no es sitio de yesca/arena/arcilla:
    los montoncitos que quedaron sobre ella se retiran. */
 if(typeof gatherNodes!=='undefined')gatherNodes=gatherNodes.filter(n=>{
  const t=M[n.ty]&&M[n.ty][n.tx];
  if(n.kind==='yesca')return (t===0&&BM[n.ty*MW+n.tx]!==5&&BM[n.ty*MW+n.tx]!==6)||t===32;
  if(n.kind==='arena')return t===20||t===32;
  if(n.kind==='arcilla')return t===0||t===41;
  return true});
 cleanLooseGround(true) /* recursos de contenido no erosionan el BM fijo */; /* el borde del parche de tierra sin singletons */
 chunkCache.clear();
}
