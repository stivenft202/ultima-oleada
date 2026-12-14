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
   Los tiles 37/39/40/43 (agua) NO son caminables: solo se cruzan por los
   puentes (38) o rodeándolos; el flood fill garantiza que nada quede
   aislado por el agua.
   OJO: el mar (19) y la arena (20) NO se pintan por tiles: el mar es UNA
   sola masa azul con forma suave (ver islandR/coastPath/paintSeaAndIsland)
   y la arena es una banda suave junto a la costa. La rejilla de tiles
   solo existe por dentro, para colisiones y para colocar objetos. */
let M=[],mapSeed=7,spawnTX=42,spawnTY=32,landTiles=[];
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
function sandPath(c,frac){const N=144;c.beginPath();for(let i=0;i<=N;i++){const a=i/N*6.283185307,r=islandR(a)-sandW(a)*frac,x=islandCX+Math.cos(a)*r,y=islandCY+Math.sin(a)*r;if(i===0)c.moveTo(x,y);else c.lineTo(x,y)}c.closePath()}
let islandCX=1344,islandCY=1024,coastRx=1152,coastRy=832,coastW=[[2,.05,0],[3,.04,2],[5,.03,4]],coastPts=[];
/* Espuma (2026-12-07): solo se dibuja si la costa está cerca de la vista.
   La costa es un anillo alrededor del centro de la isla; si la vista está
   tierra adentro o mar afuera, la espuma queda fuera de pantalla y construir
   sus 720 puntos por fotograma es trabajo perdido. El chequeo es conservador
   (margen 0.2 cubre la variación de la costa): nunca se salta si puede verse. */
function coastNearView(cx,cy){
 if(coastPts.length<3)return false;
 const u=(cx+VW/2-islandCX)/coastRx,v=(cy+VH/2-islandCY)/coastRy;
 const nc=Math.sqrt(u*u+v*v);
 const hr=Math.sqrt(((VW/2)/coastRx)*((VW/2)/coastRx)+((VH/2)/coastRy)*((VH/2)/coastRy));
 return Math.abs(nc-1)<hr+0.2;
}
function islandR(a){const c=Math.cos(a),s=Math.sin(a);let r=1/Math.sqrt((c*c)/(coastRx*coastRx)+(s*s)/(coastRy*coastRy));for(const w of coastW)r*=1+w[1]*Math.sin(w[0]*a+w[2]);return r}
function coastPath(c,off){const N=96;c.beginPath();for(let i=0;i<=N;i++){const a=i/N*6.283185307,r=islandR(a)+off,x=islandCX+Math.cos(a)*r,y=islandCY+Math.sin(a)*r;if(i===0)c.moveTo(x,y);else c.lineTo(x,y)}c.closePath()}
let CRATES=[],METAL_CRATES=[],CARDBOARD_CRATES=[],MILITARY_CRATES=[];
const WALK_T=[0,1,6,7,11,12,13,16,20,32,38,41,44,48,49,50,54,55,58,59,60,80,82,88,89,94,95,96,97,108];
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
function vnoise(x,y,s){const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi;
 const u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);
 const a=hsU(xi,yi,s),b=hsU(xi+1,yi,s),c=hsU(xi,yi+1,s),d=hsU(xi+1,yi+1,s);
 return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v}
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
  const x=20+Math.floor(hsU(mapSeed%100000+i*17,3+i,91)*(MW-40));
  const y=20+Math.floor(hsU(mapSeed%100000+i*29,7+i,93)*(MH-40));
  const t=M[y]&&M[y][x];if(t===undefined||t===80||!WALK_T.includes(t))continue;
  let open=0;for(let j=y-2;j<=y+2;j++)for(let k=x-2;k<=x+2;k++){const tt=M[j]&&M[j][k];if(tt!==undefined&&WALK_T.includes(tt))open++}
  if(open>=14)return[x,y];
 }
 return[spawnTX,spawnTY];
}
function makeWorldProfile(){
 const ci=(typeof charIdx==='number')?charIdx:0;
 const bk=startBiomeKey==='jungla'?3:startBiomeKey==='bosque'?4:startBiomeKey==='aleatorio'?1:0;
 const ph=(s)=>hsU((mapSeed%100000)+ci*7919+bk*104729,ci*131+bk*17+(((mapSeed/1000)|0)%997),s);
 const jit=(ph(9)-.5)*.06;
 const climate=bk===3?[.34+jit,.56-jit,.10]:bk===4?[.40+jit,.34,.26-jit]:[.62+jit,.28-jit,.10];
 const cs=climate[0]+climate[1]+climate[2];
 return{salt:1000+((ph(1)*900)|0),startBM:bk,
  tuftBias:(bk===3?-.05:bk===4?-.02:.02)+(ph(2)-.5)*.04,
  paletteShift:(ph(3)*3)|0,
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
function _lerpHex(a,b,f){const na=parseInt(a.slice(1),16),nb=parseInt(b.slice(1),16);
 const r=((na>>16)&255)+(((nb>>16)&255)-((na>>16)&255))*f,g=((na>>8)&255)+(((nb>>8)&255)-((na>>8)&255))*f,bl=(na&255)+((nb&255)-(na&255))*f;
 return 'rgb('+((r+.5)|0)+','+((g+.5)|0)+','+((bl+.5)|0)+')'}
function grassBaseCol(tx,ty){const bm=BM?BM[ty*MW+tx]:0;
 const pal=bm===3?['#283c22','#2e4426','#35502a','#3a552c']:bm===4?['#313f28','#37452c','#3e4f2e','#43552f']:['#33402a','#3b4a2e','#42552f','#46582e'];
 const ps=201+(worldProfile?worldProfile.paletteShift*17:0);
 /* tono CONTINUO interpolado (2026-12-12): antes saltaba entre 4 colores
    por tile y se leía el cuadrado dentro del mismo bioma */
 const v=Math.max(0,Math.min(.999,vnoise(tx/5.5,ty/5.5,ps)*.94+hs(tx,ty,ps)*.06))*3;
 const i=Math.min(2,v|0);return _lerpHex(pal[i],pal[i+1],v-i)}
/* --- BIOMAS A NIVEL SUPERIOR (v2026-11-23e) --- */
/* BIOMES, LAKE, BM y biomeAt vivían dentro de buildMap; ahora son de
   nivel superior para que findBiomeSpawn (pantalla de bioma) pueda
   buscar una baldosa dentro de cada bioma con cualquier semilla.
   0 pradera, 1 desierto, 2 ciudad, 3 jungla, 4 bosque, 5 pantano. */
const BIOMES=[{id:1,cx:150,cy:130,r:110},{id:4,cx:320,cy:110,r:120},{id:3,cx:130,cy:320,r:110},{id:4,cx:320,cy:320,r:115},{id:5,cx:480,cy:250,r:100}];
const LAKE={cx:450,cy:400,rx:45,ry:30};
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
function lakePath(c,off){const N=96;for(let i=0;i<=N;i++){const a=i/N*6.283185307,r=lakeR(a)+off,x=LAKE.cx*T+Math.cos(a)*r,y=LAKE.cy*T+Math.sin(a)*r;if(i===0)c.moveTo(x,y);else c.lineTo(x,y)}c.closePath()}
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
function poolPath(c,p,off){const N=48;for(let i=0;i<=N;i++){const a=i/N*6.283185307,r=poolR(p,a)+off,x=p.cx*T+Math.cos(a)*r,y=p.cy*T+Math.sin(a)*r;if(i===0)c.moveTo(x,y);else c.lineTo(x,y)}c.closePath()}
function poolIn(p,tx,ty){const dx=(tx+0.5-p.cx)/p.r,dy=(ty+0.5-p.cy)/p.r;return Math.hypot(dx,dy)<poolWob(p,Math.atan2(dy,dx))}
/* Arroyo: filas de baldosas 43 [y,x0,x1] (se rellenan en buildMap).
   streamPoly traza la banda suave que las cubre: bordes izquierdo y
   derecho por fila, suavizados con media móvil de 3 y ensanchados
   MARGEN baldosa para que ninguna baldosa de agua quede fuera; `off`
   ensancha la banda (anillo de arena). La banda se prolonga MARGEN
   por arriba (manantial) y por abajo (desembocadura en el lago). */
let streamRows=[];
const STREAM_MARGIN=0.7;
function streamPoly(c,off){
 const n=streamRows.length;if(!n)return;
 const m=STREAM_MARGIN*T+off;
 const lx=[],rx=[];
 for(let i=0;i<n;i++){const r=streamRows[i];lx.push(r[1]*T-m);rx.push((r[2]+1)*T+m)}
 const sm=(a,i)=>i<=0?(a[0]+a[1])/2:i>=a.length-1?(a[a.length-2]+a[a.length-1])/2:(a[i-1]+a[i]+a[i+1])/3;
 const y0=streamRows[0][0]*T-m,y1=(streamRows[n-1][0]+1)*T+m;
 c.moveTo(sm(lx,0),y0);
 for(let i=1;i<n;i++)c.lineTo(sm(lx,i),streamRows[i][0]*T);
 c.lineTo(sm(lx,n-1),y1);
 for(let i=n-1;i>=0;i--)c.lineTo(sm(rx,i),streamRows[i][0]*T);
 c.lineTo(sm(rx,0),y0);
 c.closePath();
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
/* --- RÍO COMO FORMA SUAVE (2026-11-30, pedido de Stiven) ---
   Como el mar y el lago: el río es UNA masa continua con curvas, no
   baldosas sueltas. La línea central y el ancho varían con senos de
   fases por semilla (asimétrico: la orilla norte y la sur no se
   espejan). La MISMA forma genera las baldosas 37 (riverIn) y dibuja
   el agua (riverPoly), así el borde sigue exactamente el agua. */
const RIVER_BANK_W=10;
function riverCenterY(px){const t=(px/T-45)/185;return (300+Math.sin(t*3.1+mapSeed%7)*14+Math.sin(t*7.3+mapSeed%11)*5+Math.sin(t*13.7+mapSeed%5)*2.2)*T}
function riverHalfW(px){const t=(px/T-45)/185;return 34+10*Math.sin(t*4.3+mapSeed%9)+6*Math.sin(t*9.1+mapSeed%3)}
function riverTop(px){const t=(px/T-45)/185;return riverCenterY(px)-riverHalfW(px)*(1+0.25*Math.sin(t*6.1+mapSeed%4))}
function riverBot(px){const t=(px/T-45)/185;return riverCenterY(px)+riverHalfW(px)*(1-0.25*Math.sin(t*5.3+mapSeed%6))}
function riverY(x){return Math.round(riverCenterY(x*T)/T)}
/* Baldosa del río: la banda de agua toca el rectángulo de la baldosa
   (no solo su centro), para que la cadena sea continua y ninguna
   baldosa pisada tenga agua dibujada encima. */
function riverIn(tx,ty){const px=(tx+.5)*T;return px>=24*T&&px<=234*T&&(ty+1)*T>riverTop(px)&&ty*T<riverBot(px)}
function riverNear(tx,ty){const px=(tx+.5)*T,py=(ty+.5)*T;return px>=20*T&&px<=240*T&&Math.abs(py-riverCenterY(px))<riverHalfW(px)+72}
/* Traza el contorno del río en el path actual (sin beginPath), con el
   extremo este redondeado (nacimiento en la jungla) y el oeste abierto
   hacia el mar. `off` ensancha el contorno (orilla). */
function riverPoly(c,off){
 const x0=22*T,x1=234*T,step=12;
 c.moveTo(x0,riverTop(x0)-off);
 for(let px=x0+step;px<=x1;px+=step)c.lineTo(px,riverTop(px)-off);
 const cy1=riverCenterY(x1),r1=riverHalfW(x1)+off;
 for(let a=-Math.PI/2;a<=Math.PI/2;a+=Math.PI/8)c.lineTo(x1+Math.cos(a)*r1*.7,cy1+Math.sin(a)*r1);
 for(let px=x1;px>=x0;px-=step)c.lineTo(px,riverBot(px)+off);
 c.closePath();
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
/* Corrección 2026-11-30 (captura de Stiven): el ruido por baldosa de
   hs() salpicaba arena de desierto en mosaico sobre la hierba, también
   fuera del radio del bioma. Ahora el ruido es suave (vnoise, manchas
   orgánicas) y un bioma solo influye dentro de su radio: los bordes
   quedan curvos y continuos, sin motas de otro bioma. */
const biomeAt=(x,y)=>{let best=0,bv=0;for(const b of BIOMES){const d=Math.hypot(x-b.cx,y-b.cy);const base=Math.max(0,1-d/b.r);if(base<=0)continue;const inf=base+(vnoise(x/6,y/6,777+b.id)-0.5)*0.35*Math.min(1,base*2);if(inf>bv){bv=inf;best=b.id}}return bv>0.05?best:0};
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
function findBiomeSpawn(id){
 if(id==='playa')return[spawnTX,spawnTY];
 if(!BM||!M.length)return null;
 const bid={desierto:1,jungla:3,bosque:4,pantano:5}[id]||0;
 const isLake=id==='lago';
 if(!isLake&&!bid)return null;
 const clear3=(tx,ty)=>{for(let j=ty-1;j<=ty+1;j++)for(let i=tx-1;i<=tx+1;i++){if(!M[j]||!WALK_T.includes(M[j][i]))return false}return true};
 const clear3Lake=(tx,ty)=>{let w=0;for(let j=ty-1;j<=ty+1;j++)for(let i=tx-1;i<=tx+1;i++){const t=M[j]&&M[j][i];if(WALK_T.includes(t))w++;else if(t!==43)return false}return w>=6};
 const unblocked=(tx,ty)=>{const cx=tx*T+16,cy=ty*T+16;return!sol(cx-6,cy-5)&&!sol(cx+6,cy-5)&&!sol(cx-6,cy+2)&&!sol(cx+6,cy+2)};
 const ok=(tx,ty)=>{
  if(tx<1||ty<1||tx>=MW-1||ty>=MH-1)return false;
  if(!WALK_T.includes(M[ty][tx]))return false;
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
 return found[((mapSeed*2654435761)>>>0)%found.length];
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
  signCol:['#c02828','#2a5a8a','#d9b13b','#2c6a3a','#7a3a8a'][(hs(ax,ay,77)*5)|0]};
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
function groundSoil(tx,ty){
 const t=M[ty][tx];
 /* Ruinas manda: todo objeto en el bioma RUINAS (BM 6) o propio de
    ruinas se asienta sobre tierra/grava de ruinas, nunca sobre un
    cuadrado de arena de playa ni de hierba de pradera (2026-12-09).
    Esta comprobación va ANTES que la de costa, que antes ganaba y
    dejaba el tile amarillo bajo rocas y árboles de las ruinas. */
 if(BM&&BM[ty*MW+tx]===6)return 'dirt';
 if(t===108&&!(BM&&BM[ty*MW+tx]===6))return BM&&BM[ty*MW+tx]===1?'sand':BM&&BM[ty*MW+tx]===5?'swamp':'grass'; /* nota escondida fuera: suelo de su bioma */
 if(t===25||t===26||t===27||(t>=101&&t<=107))return 'dirt';
 if(!inCave){const dx=tx*T+16-islandCX,dy=ty*T+16-islandCY,a=Math.atan2(dy,dx);if(Math.hypot(dx,dy)>=islandR(a)-sandW(a))return 'sand'}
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
function genRuins(){
 ruinLoot={};ruinNotes={};ruinCenter=null;
 const _jr=mulberry32((mapSeed^0x51f15e)>>>0);const jx=Math.round((_jr()-.5)*36),jy=Math.round((_jr()-.5)*26);
 const cands=[[245+jx,462+jy],[245,462],[215,455],[275,470],[230,485],[260,440],[200,470],[290,455]];
 let cx=245,cy=462;
 for(const c of cands){
  const[x,y]=c;
  if(Math.hypot(x-130,y-320)<150)continue; /* lejos de la jungla */
  if(Math.hypot(x-480,y-250)<210)continue; /* lejos del pantano */
  if(Math.hypot(x-150,y-130)<260)continue; /* lejos del desierto */
  if(x>190&&x<460&&y>40&&y<215)continue; /* fuera de la ciudad */
  if(Math.hypot(x-spawnTX,y-spawnTY)<58)continue;
  let land=0,tot=0;
  for(let yy=y-40;yy<=y+40;yy+=4)for(let xx=x-40;xx<=x+40;xx+=4){
   if(xx<2||yy<2||xx>=MW-2||yy>=MH-2)continue;tot++;
   const t=M[yy][xx];if(t!==19&&t!==20&&t!==37&&t!==40&&t!==43)land++}
  if(tot&&land/tot<.82)continue; /* casi todo tierra seca */
  cx=x;cy=y;break;
 }
 ruinCenter=[cx,cy];
 const R=30;
 const nearLadder=(x,y)=>CAVES.some(c=>Math.hypot(x-c.l1[0],y-c.l1[1])<9||(c.l2&&Math.hypot(x-c.l2[0],y-c.l2[1])<9));
 const replaceable=t=>[0,1,6,7,12,13,16,21,22,23,30,31].includes(t);
 /* Suelo: núcleo de tierra/grava/losa agrietada/escombros, borde ralo. */
 for(let y=cy-R-12;y<=cy+R+12;y++)for(let x=cx-R-12;x<=cx+R+12;x++){
  if(x<2||y<2||x>=MW-2||y>=MH-2)continue;
  const d=Math.hypot(x-cx,y-cy);
  const inf=1-d/(R+12)+(vnoise(x/7,y/7,913)-.5)*.34;
  if(inf<=0)continue;
  if(nearLadder(x,y))continue;
  if(Math.hypot(x-spawnTX,y-spawnTY)<26)continue;
  const t=M[y][x];if(!replaceable(t))continue;
  const h=hs(x,y,914);
  if(inf>.5){ /* núcleo: escombro (16) pocas veces, Stiven pidió
     piedritas pequeñas y pocas, no manchitas grises por todas partes */
   BM[y*MW+x]=6;
   M[y][x]=h<.42?13:h<.50?16:h<.72?12:13;
  }else if(inf>.16){ /* transición */
   if(h<inf*.9){BM[y*MW+x]=6;M[y][x]=h<.78?13:16}
   else if(t===21||t===22||t===23||t===30||t===31){/* en la transición no quedan árboles verdes: seco o suelo de ruinas */if(h>.45){BM[y*MW+x]=6;M[y][x]=107}else{BM[y*MW+x]=6;M[y][x]=h<.8?13:16}}
  }else{ /* borde muy ralo sobre la pradera: tierra, casi nunca escombro */
   if(h<inf*.55)M[y][x]=h<.85?13:16;
  }
 }
 /* Decoración horneada: fragmentos de pared (25), columnas (26),
    estatua rara (27), rocas (5) y árboles secos (107), en grupitos. */
 const rng=mulberry32((mapSeed^0x9e3779b9)>>>0);
 const coreOk=(x,y)=>x>2&&y>2&&x<MW-2&&y<MH-2&&BM[y*MW+x]===6&&[12,13,16].includes(M[y][x])&&!nearLadder(x,y);
 /* Árbol seco (107) nunca pegado a murito/columna/estatua/botín/nota
    ni a otro seco: distancia Chebyshev >= 2 (un tile libre entre
    centros), para que el sprite alto no nazca encima de las ruinas
    (reporte de Stiven 2026-12-09). Vale en ambos sentidos: tampoco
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
 const lootPlan=[[101,7],[102,7],[103,6],[104,2],[105,4]]; /* maximo 2 cajas fuertes por ruinas (orden 2026-12-09) */
 for(const[tile,n]of lootPlan){
  let placed=0,guard=0;
  while(placed<n&&guard++<600){
   const a=rng()*6.283,rr2=4+rng()*R*.85;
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
   M[y][x]=secoClear(x,y)?107:13; /* verde pegado a murito: suelo, no seco encima */
 }
 if(typeof butterflies!=='undefined')butterflies=butterflies.filter(b=>BM[Math.floor(b.y/T)*MW+Math.floor(b.x/T)]!==6);
 if(typeof fireflies!=='undefined')fireflies=fireflies.filter(b=>BM[Math.floor(b.y/T)*MW+Math.floor(b.x/T)]!==6);
 /* Notas con clave (108): SOLO UNA nota dentro de las ruinas, lejos
    de su caja (al otro lado si se puede); la nota de la otra caja se
    esconde proceduralmente en OTRO bioma alcanzable (pradera/bosque/
    playa/desierto, nunca jungla/pantano/agua/ruinas). El vinculo
    nota->caja vive en ruinNotes y se regenera igual desde la semilla
    al cargar, asi la clave y el ID siempre coinciden. */
 ruinNotes={};
 const safes=[];for(let y=cy-R-4;y<=cy+R+4;y++)for(let x=cx-R-4;x<=cx+R+4;x++)if(M[y]&&M[y][x]===104)safes.push([x,y]);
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
   const x=4+((rng()*(MW-8))|0),y=4+((rng()*(MH-8))|0);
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
   if(tt===25||tt===26||tt===27||(tt>=101&&tt<=108))bad=true;
  }
  if(!bad)for(const[kx,ky]of _kept)
   if(Math.max(Math.abs(kx-sx2),Math.abs(ky-sy2))<2){bad=true;break}
  if(bad)M[sy2][sx2]=13;else _kept.push([sx2,sy2]);
 }
 /* Red de seguridad final 2 (Stiven 2026-12-10): en las ruinas, bajo los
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
   if(secoClear(x,y)){BM[y*MW+x]=6;M[y][x]=107}else _toRuinGround(x,y);
  }
 }
 /* 3 pasadas: al forzar el 3x3 de un prop, un prop vecino de fuera del
    radio puede quedar marcado BM 6 y su propio 3x3 tambien debe forzarse. */
 for(let _pass=0;_pass<3;_pass++){
 const _props=[];
 for(let y=cy-R-16;y<=cy+R+16;y++)for(let x=cx-R-16;x<=cx+R+16;x++){
  if(x<2||y<2||x>=MW-2||y>=MH-2)continue;
  const t=M[y][x];
  const isProp=(t===25||t===26||t===27||(t>=101&&t<=107))&&(BM[y*MW+x]===6||Math.hypot(x-cx,y-cy)<=R+12)
    ||(t===108&&BM[y*MW+x]===6);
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
   Botín directo (101-103) ya recogido: vuelve a suelo de ruinas. */
function applyRuinLootState(){
 for(const k in ruinLoot){
  const st=ruinLoot[k];if(!st)continue;
  const p=k.split(','),x=+p[0],y=+p[1];
  const t=M[y]&&M[y][x];
  if(t===104||t===105){
   st.kind=t===104?'caja':'maletin';
   if(!Array.isArray(st.slots))st.slots=Array(9).fill(null);
   if(st.empty&&t===104)st.unlocked=1; /* caja vieja ya vaciada: no vuelve a pedir clave */
   delete st.empty;
  }else if(Array.isArray(st.slots)&&(st.kind==='caja'||st.kind==='maletin')){
   /* Partida vieja: si la regeneracion movio el contenedor (p. ej. la
      tercera caja de antes), se restaura en su sitio con su botin:
      nunca se borra lo del jugador. */
   M[y][x]=st.kind==='caja'?104:105;paintTile(x,y);
   if(st.empty&&st.kind==='caja')st.unlocked=1;delete st.empty;
  }else if((t>=101&&t<=103)&&st.empty){
   M[y][x]=13;paintTile(x,y);
  }
 }
}
function buildMap(seed){
 mapSeed=seed===undefined?((Math.random()*2147483646)|0)+1:seed;pilotLadder=null;pilotLadder2=null;bunker=null;inBunker=false;bunkerState=bunkerFreshState();pilotSpawn=null;caveEntrance=null;caveEntrance2=null;caveLadderBase=null;caveLadderBase2=null;caveStart=null;caveStart2=null;caveZombieSpots=[];CAVES=[];caveCache={};curCave=null;curCaveRiver=null;caveState={};
 rs=mapSeed;MW=600;MH=600;worldProfile=makeWorldProfile();
 M=[];for(let y=0;y<MH;y++)M[y]=new Array(MW).fill(19);
 bFacing.clear();bFloors.clear();bShop.clear();cityBlocks=[];
 landTiles=[];streamRows=[];swampPools=[];
 const cx=MW/2,cy=MH/2;
 /* Isla: forma SUAVE por ángulo (elipse + senos de la semilla). La costa
    es una curva irregular; el mar es una sola masa, no tiles. */
 islandCX=MW*T/2;islandCY=MH*T/2;coastRx=(MW/2-40)*T;coastRy=(MH/2-40)*T;
 coastW=[[2,.05,rnd()*6.28],[3,.04,rnd()*6.28],[5,.03,rnd()*6.28]];
 /* Fases del ancho de playa desde la semilla (hsU: no desplaza rnd()). */
 sandWaves=[[3,17,hsU(mapSeed%100000,11,77)*6.283185307],[5,12,hsU(mapSeed%100000,23,78)*6.283185307],[8,7,hsU(mapSeed%100000,37,79)*6.283185307]];
 coastPts=[];for(let i=0;i<720;i++){const a=i/720*6.283185307;coastPts.push([islandCX+Math.cos(a)*islandR(a),islandCY+Math.sin(a)*islandR(a)])}
 /* Tierra y arena por forma suave. */
 for(let y=1;y<MH-1;y++)for(let x=1;x<MW-1;x++){
  const dx=x*T+16-islandCX,dy=y*T+16-islandCY,r=Math.hypot(dx,dy),a=Math.atan2(dy,dx),R=islandR(a);
  if(r<R-sandW(a))M[y][x]=0;else if(r<R)M[y][x]=20}
 /* Spawn en la playa sur, EN EL CENTRO DE LA BANDA ANCHA
    (2026-12-10): antes nacía pegado al agua (banda de 36 px) y hacia
    el sur se bloqueaba enseguida. Ahora la banda es de 80-150 px y se
    busca arena con 1 tile de arena y hierba al norte, >=2 tiles de
    arena al sur antes del agua, corredor libre al este (>=6) y al
    oeste (>=4): se camina en las 4 direcciones desde el primer paso
    y el agua queda a 2-3 tiles, no pegada. */
 spawnTX=300;spawnTY=MH-2;
 let bestSpawn=null,bestScore=-1;
 const walkRun=(x,y,dx,dy)=>{let n=0;for(let k=1;k<=10;k++){const t=M[y+dy*k]&&M[y+dy*k][x+dx*k];if(t===20||t===0)n++;else break}return n};
 for(let y=MH-2;y>=MH-90;y--)for(let x=240;x<=360;x++){
  if(M[y][x]!==20||!M[y-1]||M[y-1][x]!==20||!M[y-2]||M[y-2][x]!==0)continue;
  let southSand=0;while(M[y+1+southSand]&&M[y+1+southSand][x]===20)southSand++;
  if(southSand<2)continue;
  const east=walkRun(x,y,1,0),west=walkRun(x,y,-1,0),north=walkRun(x,y,0,-1);
  if(east<6||west<4||north<3)continue;
  const a=Math.atan2(y*T+16-islandCY,x*T+16-islandCX);
  const score=sandW(a)+southSand*18+east*2+west-Math.abs(x-300)*0.15;
  if(score>bestScore){bestScore=score;bestSpawn=[x,y]}}
 if(bestSpawn){spawnTX=bestSpawn[0];spawnTY=bestSpawn[1]}
 else{/* respaldo: arena con hierba encima y arena al sur, cerca de x=300 */
  let fb=null,fbScore=-1;
  for(let y=MH-2;y>=MH-90;y--)for(let x=240;x<=360;x++){
   if(M[y][x]!==20||!M[y-1]||M[y-1][x]!==0)continue;
   let southSand=0;while(M[y+1+southSand]&&M[y+1+southSand][x]===20)southSand++;
   const score=southSand*22-Math.abs(x-300)*0.15;
   if(score>fbScore){fbScore=score;fb=[x,y]}}
  if(fb){spawnTX=fb[0];spawnTY=fb[1]}}
 /* --- BIOMAS (campos de influencia + ruido: bordes orgánicos) --- */
 /* 0 pradera (fondo), 1 desierto, 2 ciudad, 3 jungla, 4 bosque,
    5 pantano. El lago y el río son agua, no un bioma de suelo.
    Centros elegidos para ~60 s caminando entre centros adyacentes. */
 BM=new Uint8Array(MW*MH); /* BIOMES, LAKE y biomeAt son de nivel superior (v2026-11-23e): los usa findBiomeSpawn. */
 for(let y=1;y<MH-1;y++)for(let x=1;x<MW-1;x++)if(M[y][x]===0)BM[y*MW+x]=biomeAt(x,y);
 /* Suavizado de bordes (2026-11-30): una baldosa de desierto/pantano
    sin mayoría de vecinas de su bioma vuelve a pradera, para que no
    queden puntas ni motas de arena sueltas en la hierba. */
 {const BMs=new Uint8Array(BM);
  for(let y=1;y<MH-1;y++)for(let x=1;x<MW-1;x++){if(M[y][x]!==0)continue;const b=BM[y*MW+x];if(b!==1&&b!==5)continue;
   let cnt=0;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)if(BM[(y+j)*MW+x+i]===b)cnt++;
   if(cnt<5)BMs[y*MW+x]=0}
  BM=BMs}
 /* Zona construida de la ciudad (la usa también la fase de calles y
    findBiomeSpawn). La ciudad NUNCA es desierto ni pantano: el bioma
    desierto se solapa con el oeste de la ciudad y antes pintaba arena
    (32) y cactus (33) dentro de ella (v2026-11-24b). */
 const cityX0=200,cityX1=450,cityY0=50,cityY1=200;
 /* Suelo por bioma: desierto = arena de desierto, pantano = suelo de
    pantano; ciudad, jungla, bosque y pradera quedan en hierba (la ciudad
    pone su asfalto en la fase de calles). */
 for(let y=1;y<MH-1;y++)for(let x=1;x<MW-1;x++){if(M[y][x]!==0)continue;const b=BM[y*MW+x];if(b===1)M[y][x]=32;else if(b===5)M[y][x]=41}
 /* --- LAGO (agua 43, forma suave por ángulo, v2026-11-24b) --- */
 /* El mismo lakeIn() que dibuja el borde (lakePath): la forma es una
    elipse irregular y asimétrica (senos por ángulo), no una elipse
    simétrica con ruido por baldosa. */
 const lkRx=Math.ceil(LAKE.rx*lakeWobMax)+2,lkRy=Math.ceil(LAKE.ry*lakeWobMax)+2;
 for(let y=LAKE.cy-lkRy;y<=LAKE.cy+lkRy;y++)for(let x=LAKE.cx-lkRx;x<=LAKE.cx+lkRx;x++){
  if(x<1||y<1||x>=MW-1||y>=MH-1)continue;
  if(lakeIn(x,y)&&M[y][x]!==19)M[y][x]=43}
 /* --- ARROYO con cascada (desde el norte hasta el lago, agua 43) --- */
 let streamX=LAKE.cx,prevSX=null;
 const streamTopY=LAKE.cy-LAKE.ry-60,streamPath=[];
 for(let y=streamTopY;y<=LAKE.cy-LAKE.ry+1;y++){
  streamX+=((hs(streamX,y,890)-0.5)*4)|0;
  streamX=Math.max(LAKE.cx-8,Math.min(LAKE.cx+8,streamX));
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
 const riverStartX=230;
 for(let x=24;x<=234;x++){
  const cy2=riverY(x);
  for(let yy=cy2-4;yy<=cy2+4;yy++)if(yy>=1&&yy<MH-1&&M[yy][x]!==19&&riverIn(x,yy))M[yy][x]=37;
 }
 /* Cascada en el nacimiento del río (jungla): la baldosa de agua de
    esa columna más cercana al centro de la banda. */
 {const wfC=riverCenterY(riverStartX*T);let wfY=-1,wfD=1e9;
  for(let yy=1;yy<MH-1;yy++)if(M[yy][riverStartX]===37){const d=Math.abs(yy*T+16-wfC);if(d<wfD){wfD=d;wfY=yy}}
  if(wfY>0)M[wfY][riverStartX]=39}
 /* --- PUENTES (38, caminables) sobre el río y el arroyo --- */
 /* Cada puente cubre TODO el ancho del agua en su columna/fila (el río
    varía de ancho con el relleno de huecos; un puente de 2 tiles fijos
    dejaría agua a un lado y no se podría cruzar). */
 /* Solo los tramos continuos de agua se vuelven puente: convertir toda la
    columna entre el primer y el último tile de agua dejaba tablones sobre
    tierra firme (franja vertical de madera en el desierto). */
 const placeBridgeV=(x)=>{let y0=-1,y1=-1;for(let y=1;y<MH-1;y++)if(M[y][x]===37){if(y0<0)y0=y;y1=y}if(y0<0)return;for(let y=y0;y<=y1;y++)if(M[y][x]===37||(typeof waterPx==='function'&&waterPx(x*T+16,y*T+16)))M[y][x]=38};
 const placeBridgeH=(y)=>{let x0=-1,x1=-1;for(let x=1;x<MW-1;x++)if(M[y][x]===43){if(x0<0)x0=x;x1=x}if(x0<0)return;for(let x=x0;x<=x1;x++)if(M[y][x]===43||(typeof waterPx==='function'&&waterPx(x*T+16,y*T+16)))M[y][x]=38};
 placeBridgeV(112); /* camino a jungla/desierto */
 placeBridgeV(60); /* costa oeste */
 const b3y=LAKE.cy-LAKE.ry-20;let b3x=LAKE.cx;
 for(const p of streamPath)if(p[1]===b3y){b3x=p[0];break}
 placeBridgeH(b3y); /* camino este, sobre el arroyo */
 const b1y=riverY(112);
 /* --- CHARCAS DEL PANTANO (agua morada 40, manchas irregulares) --- */
 let pools=0,pg=0;
 while(pools<8&&pg++<200){
  const px=400+(rnd()*160|0),py=170+(rnd()*160|0);
  if(px<2||py<2||px>=MW-2||py>=MH-2)continue;
  if(BM[py*MW+px]!==5||M[py][px]!==41)continue;
  const pr=2+(rnd()*3|0);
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
 /* Sin senderos de tierra: las columnas cafés se veían como baldosas largas (orden de Stiven 2026-12-02). */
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
    Stiven lo pruebe sin cambiar toda la ciudad. */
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
   /* Montones de basura (60), escombros (16) y cajas (17/18) en 3-5
      grupos dentro de la manzana. */
   const ng=3+((hsU(blk.x0,blk.y0,220)*3)|0);
   for(let k=0;k<ng;k++){
    const cx=blk.x0+1+((hsU(blk.x0+k*11,blk.y0,221)*Math.max(1,blk.x1-blk.x0-3))|0);
    const cy=blk.y0+1+((hsU(blk.x0,blk.y0+k*7,222)*Math.max(1,blk.y1-blk.y0-3))|0);
    for(let j=0;j<3;j++)for(let i=0;i<3;i++){
     const x=cx+i,y=cy+j,r=hsU(x,y,223);
     if(!lotFree(x,y))continue;
     if(r<0.45)M[y][x]=60;else if(r<0.7)M[y][x]=16;else if(r<0.88)M[y][x]=17;else M[y][x]=18;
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
 while(placed<6&&guard++<400){const w=2+(rnd()*3|0),h=2+(rnd()*2|0),x=50+(rnd()*200|0),y=400+(rnd()*140|0);if(x+w>=MW-1||y+h>=MH-1)continue;if(placeRuin(x,y,w,h))placed++}
 placed=0;guard=0;
 while(placed<4&&guard++<300){const w=2+(rnd()*3|0),h=2+(rnd()*2|0),x=220+(rnd()*180|0),y=220+(rnd()*180|0);if(x+w>=MW-1||y+h>=MH-1)continue;if(BM[y*MW+x]!==4)continue;if(placeRuin(x,y,w,h))placed++}
 /* --- VEGETACIÓN Y OBJETOS POR BIOMA (lejos del spawn) --- */
 const far=(x,y)=>Math.hypot(x-spawnTX,y-spawnTY)>6;
 const nearTile=(x,y,t)=>{for(let j=y-1;j<=y+1;j++)for(let i=x-1;i<=x+1;i++)if(M[j]&&M[j][i]===t)return true;return false};
 const scatter=(n,t,cond)=>{let c=0,g=0;while(c<n&&g++<4000){const x=1+(rnd()*(MW-2)|0),y=1+(rnd()*(MH-2)|0);if(far(x,y)&&cond(x,y)){M[y][x]=t;c++}}};
 /* Desierto: cactus con distancia (no pegados) y rocas. Nunca dentro de
    la ciudad (v2026-11-24b: en la ciudad no hay objetos de desierto). */
 const inCityRect=(x,y)=>x>=cityX0&&x<=cityX1&&y>=cityY0&&y<=cityY1;
 scatter(50,33,(x,y)=>M[y][x]===32&&BM[y*MW+x]===1&&!nearTile(x,y,33)&&!inCityRect(x,y)); /* cactus SOLO en bioma desierto (orden de Stiven 2026-12-08) */
 /* Mezquites del desierto (tile 22 con BM de desierto: treeSpecies
    los dibuja como mezquite). */
 scatter(12,22,(x,y)=>M[y][x]===32&&!nearTile(x,y,22)&&!nearTile(x,y,33)&&!inCityRect(x,y)); /* desierto: pocos árboles (2/10) */
 scatter(30,5,(x,y)=>M[y][x]===32&&!nearRuin(x,y)&&!inCityRect(x,y));
 /* Sin parches de tierra (13) en el desierto: se veían como baldosas cafés (orden de Stiven 2026-12-02). */
 /* Jungla (densa): palmeras, árboles frondosos, plataneras y bambú. */
 scatter(220,21,(x,y)=>M[y][x]===0&&BM[y*MW+x]===3); /* jungla: muchos árboles (10/10) */
 scatter(190,22,(x,y)=>M[y][x]===0&&BM[y*MW+x]===3);
 scatter(140,30,(x,y)=>M[y][x]===0&&BM[y*MW+x]===3);
 scatter(140,31,(x,y)=>M[y][x]===0&&BM[y*MW+x]===3);
 /* Bosque frondoso: 1 árbol por celda de 5x5 (distancia CONSIDERABLE,
    huecos caminables amplios, que no bloquee el camino de nadie). */
 for(let cy2=220;cy2<420;cy2+=6)for(let cx2=220;cx2<420;cx2+=6){
  if(rnd()<0.35)continue; /* bosque: 5-6/10, menos denso que la jungla */ /* 25% de celdas vacías: claros */
  const tx=cx2+2+((rnd()*3|0)-1),ty=cy2+2+((rnd()*3|0)-1);
  if(tx<2||ty<2||tx>=MW-2||ty>=MH-2)continue;
  if(BM[ty*MW+tx]!==4||M[ty][tx]!==0)continue;
  if(!far(tx,ty))continue;
  M[ty][tx]=rnd()<0.5?22:23}
 scatter(40,6,(x,y)=>M[y][x]===0&&BM[y*MW+x]===4);
 /* Pantano: cipreses/sauces en el suelo (42) y manglares SOLO dentro
    del agua bajita de la orilla de las pozas moradas (tile 100 =
    agua 40 con manglar; orden de Stiven 2026-12-09: en tierra no,
    solo pantanos, no muchos). Candidato válido: poza de pantano,
    vecino de tierra de pantano al norte/este/oeste (orilla somera),
    agua también al sur (la base de raíces queda sumergida) y
    varios vecinos de agua (no un charquito aislado). Máx. 2 por
    poza, 12 por mundo y separados entre sí. */
 scatter(260,42,(x,y)=>M[y][x]===41&&!nearTile(x,y,42)); /* pantano: 5-6/10 */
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
 scatter(70,22,(x,y)=>M[y][x]===41&&BM[y*MW+x]===5&&!nearTile(x,y,22));
 /* Pradera: flores, arbustos y pocos árboles (abierta, no bloquea). */
 scatter(80,7,(x,y)=>M[y][x]===0&&BM[y*MW+x]===0);
 scatter(60,6,(x,y)=>M[y][x]===0&&BM[y*MW+x]===0);
 scatter(1500,22,(x,y)=>M[y][x]===0&&BM[y*MW+x]===0&&!nearTile(x,y,22)); /* pradera: 7/10 */
 /* Ribera: sauces y álamos junto al río y el lago (treeSpecies los
    elige por cercanía al agua). */
 scatter(26,22,(x,y)=>M[y][x]===0&&!nearTile(x,y,22)&&(nearTile(x,y,37)||nearTile(x,y,43)));
 /* Ciudad: algunos árboles en la hierba entre edificios. */
 scatter(10,22,(x,y)=>M[y][x]===0&&BM[y*MW+x]===2);
 /* Palmeras en la playa (como antes). */
 scatter(40,21,(x,y)=>M[y][x]===20||(M[y][x]===0&&nearSand(x,y)));
 /* Rocas sueltas (no junto a ruinas, para no taponar). */
 scatter(30,5,(x,y)=>M[y][x]===0&&!nearRuin(x,y));
 /* Fase 2: microdetalles extra del perfil (semilla+personaje+inicio).
    Solo se suma sobre la base: los conteos mínimos de cada bioma no
    bajan y todo lo extra es caminable salvo unas pocas rocas. */
 scatter(worldProfile.extraFlowers,7,(x,y)=>M[y][x]===0&&(BM[y*MW+x]===0||BM[y*MW+x]===4));
 scatter(worldProfile.extraBushes,6,(x,y)=>M[y][x]===0&&BM[y*MW+x]!==1&&BM[y*MW+x]!==5);
 scatter(worldProfile.extraRocks,5,(x,y)=>M[y][x]===0&&!nearRuin(x,y));
 /* Cajas en posiciones aleatorias de tierra (se reponen cada oleada). */
 const grassSpots=[];for(let y=0;y<MH;y++)for(let x=0;x<MW;x++)if(M[y][x]===0&&far(x,y)&&!nearRuin(x,y))grassSpots.push([x,y]);
 for(let i=grassSpots.length-1;i>0;i--){const j=(rnd()*(i+1))|0;const tmp=grassSpots[i];grassSpots[i]=grassSpots[j];grassSpots[j]=tmp}
 CRATES=grassSpots.splice(0,30);METAL_CRATES=grassSpots.splice(0,25);CARDBOARD_CRATES=grassSpots.splice(0,20);MILITARY_CRATES=grassSpots.splice(0,20);
 CRATES.forEach(([x,y])=>M[y][x]=4);METAL_CRATES.forEach(([x,y])=>M[y][x]=10);CARDBOARD_CRATES.forEach(([x,y])=>M[y][x]=17);MILITARY_CRATES.forEach(([x,y])=>M[y][x]=18);
 /* Faro en la costa: un tile de tierra junto a la arena, lejos del spawn
    y de las ruinas, con hierba o arena despejada alrededor (no cierra
    caminos). No va en la ciudad ni en el pantano. */
 lighthouse=null;let lg=0;
 while(!lighthouse&&lg++<800){const a=rnd()*6.283185307,r2=islandR(a)-sandW(a)-32-rnd()*64;
  const px=islandCX+Math.cos(a)*r2,py=islandCY+Math.sin(a)*r2,tx=Math.floor(px/T),ty=Math.floor(py/T);
  if(tx<2||ty<2||tx>=MW-2||ty>=MH-2)continue;
  if(M[ty][tx]!==0||Math.hypot(tx-spawnTX,ty-spawnTY)<10)continue;
  if(!nearSand(tx,ty))continue;
  if(BM[ty*MW+tx]===2||BM[ty*MW+tx]===5)continue;
  let clear=true;for(let j=ty-1;j<=ty+1&&clear;j++)for(let i=tx-1;i<=tx+1&&clear;i++){const t=M[j][i];if(t!==0&&t!==20)clear=false}
  if(!clear)continue;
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
  if(M[ty][tx]!==20||Math.hypot(tx-spawnTX,ty-spawnTY)<8)continue;
  if(lighthouse&&Math.hypot(tx-lighthouse.tx,ty-lighthouse.ty)<8)continue;
  const dir=rnd()<.5?1:-1,x2=tx+dir,x3=tx+2*dir;
  if(x2<1||x3<1||x2>=MW-1||x3>=MW-1)continue;
  const okEnd=t=>M[ty][t]===20||(M[ty][t]===0&&nearSand(t,ty));
  if(!okEnd(x2)||!okEnd(x3))continue;
  M[ty][tx]=29;M[ty][x2]=29;M[ty][x3]=29;
  shipwreck={tx:x2,ty,x:x2*T+16,y:ty*T+16,dir};
  /* Cajas del tesoro junto al naufragio (se reponen cada oleada). */
  let tc=0;for(const d of [[-1,1],[1,1],[-2,0],[2,0],[0,1],[0,-1]]){if(tc>=2)break;const cx2=x2+d[0],cy2=ty+d[1];if(M[cy2]&&(M[cy2][cx2]===0||M[cy2][cx2]===20)){M[cy2][cx2]=4;CRATES.push([cx2,cy2]);tc++}}}
 if(!shipwreck){/* último recurso: primera fila de 3 en arena con extremos válidos */
  for(let y=2;y<MH-2&&!shipwreck;y++)for(let x=3;x<MW-3&&!shipwreck;x++){if(M[y][x]!==20||Math.hypot(x-spawnTX,y-spawnTY)<8)continue;if(lighthouse&&Math.hypot(x-lighthouse.tx,y-lighthouse.ty)<8)continue;const okEnd=t=>M[y][t]===20||(M[y][t]===0&&nearSand(t,y));if(okEnd(x+1)&&okEnd(x+2)){M[y][x]=29;M[y][x+1]=29;M[y][x+2]=29;shipwreck={tx:x+1,ty:y,x:(x+1)*T+16,y:y*T+16,dir:1}}}}
 /* Vida ambiental (decoración, no bloquea ni hace daño): cangrejos en la
    playa, peces saltando en el mar, mariposas de día, luciérnagas de
    noche y pajaritos volando en bosque/jungla. */
 crabs=[];fishSpots=[];butterflies=[];fireflies=[];birds=[];
 const sandSpots=[],grassSpots2=[];
 for(let y=1;y<MH-1;y++)for(let x=1;x<MW-1;x++){if(M[y][x]===20)sandSpots.push([x,y]);else if(M[y][x]===0)grassSpots2.push([x,y])}
 const amb=worldProfile.ambient;
 for(let i=0;i<amb.crabs&&sandSpots.length;i++){const s=sandSpots[(rnd()*sandSpots.length)|0];crabs.push({x:s[0]*T+16,y:s[1]*T+16,sp:.5+rnd(),ph:rnd()*6.28})}
 for(let i=0;i<amb.fish;i++){const a=rnd()*6.283185307,r=islandR(a)+15+rnd()*50;let fx=islandCX+Math.cos(a)*r,fy=islandCY+Math.sin(a)*r;fx=Math.max(40,Math.min(MW*T-40,fx));fy=Math.max(40,Math.min(MH*T-40,fy));fishSpots.push({x:fx,y:fy,ph:rnd()*2.6})}
 for(let i=0;i<amb.butterflies&&grassSpots2.length;i++){const s=grassSpots2[(rnd()*grassSpots2.length)|0];butterflies.push({x:s[0]*T+16,y:s[1]*T+16,ph:rnd()*6.28,col:['#ffd166','#f0f0f0','#e8742c'][(rnd()*3)|0]})}
 for(let i=0;i<amb.fireflies&&grassSpots2.length;i++){const s=grassSpots2[(rnd()*grassSpots2.length)|0];fireflies.push({x:s[0]*T+16,y:s[1]*T+16,ph:rnd()*6.28})}
 let bn=0,bg2=0;while(bn<amb.birds&&bg2++<200&&grassSpots2.length){const s=grassSpots2[(rnd()*grassSpots2.length)|0];if(BM[s[1]*MW+s[0]]===3||BM[s[1]*MW+s[0]]===4){birds.push({x:s[0]*T+16,y:s[1]*T+16,ph:rnd()*6.28,sp:.4+rnd()*.6});bn++}}
 /* Nodos de recolección a mano (E): piedras en todos los biomas (menos en
    el desierto), montoncitos de arena en el desierto, arcilla junto al
    agua, cemento junto a ruinas y arbustos secos de yesca. */
 gatherNodes=[];gatherTaken={};
 {const landOk=(x,y)=>{const t=M[y]&&M[y][x];return (t===0||t===41||t===32||t===20)&&!(typeof waterPx==='function'&&waterPx(x*T+16,y*T+16))};
  /* Agua dulce (río 37/43, lago 39, poza de pantano 40): SIN el mar
     (19). La arcilla húmeda va en orillas de río, lago y pantano
     (documento RECETAS GENERAL), no en la playa. */
  const nearFresh=(x,y)=>{for(let j=y-2;j<=y+2;j++)for(let i=x-2;i<=x+2;i++){const t=M[j]&&M[j][i];if(t===37||t===39||t===40||t===43)return true}return false};
  const nearRuin2=(x,y)=>{for(let j=y-3;j<=y+3;j++)for(let i=x-3;i<=x+3;i++){const t=M[j]&&M[j][i];if(t===25||t===26||t===27)return true}return false};
  const putNode=(kind,x,y,big,minD)=>{if(gatherNodes.some(n=>Math.hypot(n.tx-x,n.ty-y)<(minD===undefined?3:minD)))return false;gatherNodes.push({tx:x,ty:y,x:x*T+16,y:y*T+20,kind,big:!!big});return true};
  const scatterNode=(kind,n,cond,bigP)=>{let c=0,g=0;while(c<n&&g++<9000){const x=1+(rnd()*(MW-2)|0),y=1+(rnd()*(MH-2)|0);if(cond(x,y)&&putNode(kind,x,y,rnd()<(bigP||0)))c++}};
  /* Grupitos (orden 2026-12-12): un centro aleatorio válido y 2-4
     montoncitos pegados alrededor (radio 1-3 tiles, todos cumpliendo
     la condición de sitio), con los centros separados entre sí para
     que no se amontonen en una sola zona. */
  const clusterNode=(kind,centers,cond,bigP)=>{const cs=[];let c=0,g=0;while(c<centers&&g++<14000){const x=2+(rnd()*(MW-4)|0),y=2+(rnd()*(MH-4)|0);if(!cond(x,y))continue;if(cs.some(([cx,cy])=>Math.hypot(cx-x,cy-y)<9))continue;if(!putNode(kind,x,y,rnd()<(bigP||0),2))continue;cs.push([x,y]);c++;const extra=1+((rnd()*3)|0);for(let k=0;k<extra;k++){const a=rnd()*6.283,d=1.5+rnd()*2.2;const nx=Math.round(x+Math.cos(a)*d),ny=Math.round(y+Math.sin(a)*d);if(nx>0&&ny>0&&nx<MW-1&&ny<MH-1&&cond(nx,ny))putNode(kind,nx,ny,rnd()<(bigP||0),1.6)}}};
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
  scatterNode('fibra',900,(x,y)=>(M[y][x]===0||M[y][x]===41)&&BM[y*MW+x]!==1&&landOk(x,y),0);
  /* Palos de madera (2026-12-13): un palito delgado café oscuro en el
     suelo, solo a 2-3 tiles de algunos árboles con tronco café visible
     (frondoso/pino/pantano, especie no abedul; nada de palmera, cactus,
     manglar, bambú ni platanera), en todos los biomas menos playa (2)
     y desierto (1). Abundantes sin abusar: ~1 de cada 3 árboles aptos
     intenta dejar un palo, con distancia mínima entre nodos. */
  {const trees=[];for(let y=2;y<MH-2;y++)for(let x=2;x<MW-2;x++){const t=M[y][x];if(t!==22&&t!==23&&t!==42)continue;const b=BM[y*MW+x];if(b===1||b===2)continue;const sp=(typeof treeSpecies==='function')?treeSpecies(t,x,y):'';if(sp==='abedul'||sp==='bambu'||sp==='palmera'||sp==='datilera'||sp==='platano'||sp==='saguaro'||sp==='manglar')continue;trees.push([x,y])}
   for(let i=trees.length-1;i>0;i--){const j=(rnd()*(i+1))|0;const tmp=trees[i];trees[i]=trees[j];trees[j]=tmp}
   let placed=0;for(const [tx2,ty2] of trees){if(placed>=420)break;if(rnd()<0.62)continue;
    for(let tries=0;tries<8;tries++){const a=rnd()*6.283,d=2+rnd()*1.4;const nx=Math.round(tx2+Math.cos(a)*d),ny=Math.round(ty2+Math.sin(a)*d);
     if(nx<2||ny<2||nx>=MW-2||ny>=MH-2)continue;const dd=Math.hypot(nx-tx2,ny-ty2);if(dd<1.8||dd>3.4)continue;
     const b2=BM[ny*MW+nx];if(b2===1||b2===2)continue;if(!landOk(nx,ny)||M[ny][nx]===20||M[ny][nx]===32)continue;
     if(putNode('paloMadera',nx,ny,false,2.2)){placed++;break}}}}
 }
 /* Ningún objeto ni árbol sobre el agua (2026-12-05): las formas suaves
    (río, arroyo, lago, pozas, mar) pueden morder la baldosa vecina; si el
    centro o la base del objeto cae en agua, vuelve a ser suelo. El faro y
    el naufragio (28/29) quedan fuera: viven en la costa a propósito. */
 {const OBJ_T=new Set([3,4,5,6,7,9,10,17,18,21,22,23,25,26,27,30,31,33,42]);for(let y=1;y<MH-1;y++)for(let x=1;x<MW-1;x++){if(!OBJ_T.has(M[y][x]))continue;const cxp=x*T+16;if(typeof waterPx==='function'&&(waterPx(cxp,y*T+16)||waterPx(cxp,y*T+30)||waterPx(x*T+6,y*T+30)||waterPx(x*T+26,y*T+30))){const soil=groundSoil(x,y);M[y][x]=soil==='sand'?32:soil==='swamp'?41:0}}}
 /* Conectividad: todo el terreno debe ser alcanzable desde el spawn
    (sin bolsas aisladas donde se atasquen los zombis). Los árboles y
    cactus se cuentan como pasables (se rodea el tronco dentro del tile). */
 const passT=(x,y)=>{const t=M[y]&&M[y][x];return t!==undefined&&(t===0||t===1||t===3||t===6||t===7||t===11||t===12||t===13||t===16||t===20||t===21||t===22||t===23||t===30||t===31||t===32||t===33||t===38||t===41||t===42||t===44||t===48||t===49||t===50||t===54||t===55||t===58||t===59||t===60)};
 let seen=new Set(),qq=[];
 const flood=()=>{seen=new Set([spawnTX+','+spawnTY]);qq=[[spawnTX,spawnTY]];
  while(qq.length){const cur=qq.pop(),qx=cur[0],qy=cur[1];for(const d of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=qx+d[0],ny=qy+d[1],k=nx+','+ny;if(!seen.has(k)&&passT(nx,ny)){seen.add(k);qq.push([nx,ny])}}}};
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
   if(!WALK_T.includes(M[y][x])||seen.has(x+','+y)||openedThisPass.has(x+','+y))continue;
   const openable=(t,allow36)=>t===5||t===9||t===2||t===25||t===26||t===27||t===14||t===15||t===35||t===45||t===46||t===47||t===51||t===52||t===53||t===56||t===57||t===61||t===62||t===63||t===64||t===65||(t>=66&&t<=77)||(allow36&&t===36);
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
     M[ny][nx]=s32>=3?32:s41>=3?41:s44>=3?44:0;openedAny=true;openedThisPass.add(nx+','+ny);return true;
    }}
    return false;
   };
   if(!tryOpen(false))tryOpen(true);
  }
  flood();
  let rocked=0;
  for(let y=1;y<MH-1;y++)for(let x=1;x<MW-1;x++){
   if(!WALK_T.includes(M[y][x])||seen.has(x+','+y))continue;
   M[y][x]=5;rocked++;
  }
  if(!openedAny&&!rocked)break;
  flood();
 }
 {const OBJ_T2=new Set([3,4,5,6,7,9,10,17,18,21,22,23,25,26,27,30,31,33,42]);for(let y=1;y<MH-1;y++)for(let x=1;x<MW-1;x++){if(!OBJ_T2.has(M[y][x]))continue;const cxp=x*T+16;if(typeof waterPx==='function'&&(waterPx(cxp,y*T+16)||waterPx(cxp,y*T+30)||waterPx(x*T+6,y*T+30)||waterPx(x*T+26,y*T+30))){const soil=groundSoil(x,y);M[y][x]=soil==='sand'?32:soil==='swamp'?41:0}}}
 /* Columnas y estatuas mínimas por mapa: se ponen DESPUÉS del reparador
    de bolsillos, porque este puede quitar alguna al abrir una ruina
    sellada. La estatua va en hierba junto a un muro; las columnas, en
    hierba pegada a 2+ tiles de ruina (esquinas del interior). */
 let statues=0,cols26=0;for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){if(M[y][x]===27)statues++;if(M[y][x]===26)cols26++}
 if(!statues){outer3:for(let y=1;y<MH-1;y++)for(let x=1;x<MW-1;x++){if(M[y][x]!==0)continue;let w2=0;for(const d of [[1,0],[-1,0],[0,1],[0,-1]]){const t=M[y+d[1]][x+d[0]];if(t===25||t===26)w2++}if(w2>=1){M[y][x]=27;break outer3}}}
 if(cols26<3){for(let y=1;y<MH-1&&cols26<3;y++)for(let x=1;x<MW-1&&cols26<3;x++){if(M[y][x]!==0)continue;let w2=0;for(const d of [[1,0],[-1,0],[0,1],[0,-1]]){const t=M[y+d[1]][x+d[0]];if(t===25||t===26||t===27)w2++}if(w2>=2){M[y][x]=26;cols26++}}}
 /* Lista de tiles caminables (para spawns de zombis y objetos): solo
    tierra ALCANZABLE desde el spawn, para que nada nazca en un rincón. */
 for(let y=0;y<MH;y++)for(let x=0;x<MW;x++)if(seen.has(x+','+y)&&WALK_T.includes(M[y][x]))landTiles.push([x,y]);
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
 genSeaElems();
 chunkCache.clear();
 /* La cueva manual de muestra fue eliminada: solo queda el subterráneo piloto por escalera. */
 if(typeof gameMode!=='undefined'&&gameMode==='supervivencia'){const crng=caveRng((mapSeed^0x51ab3)>>>0);const okL=(x,y)=>M[y]&&M[y+1]&&WALK_T.includes(M[y][x])&&M[y][x]!==19&&M[y][x]!==20&&WALK_T.includes(M[y+1][x]);const farFromLadders=(x,y)=>CAVES.every(c=>Math.hypot(x-c.l1[0],y-c.l1[1])>=55&&(!c.l2||Math.hypot(x-c.l2[0],y-c.l2[1])>=55));const count=10+((crng()*7)|0);const wts=[10,38,34,12,6].map(w=>w*(0.9+crng()*0.2));const wsum=wts.reduce((a,b)=>a+b,0);const types=[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14];for(let i=types.length-1;i>0;i--){const j=(crng()*(i+1))|0;[types[i],types[j]]=[types[j],types[i]]}const pickSize=()=>{let r=crng()*wsum;for(let i=0;i<5;i++){r-=wts[i];if(r<=0)return i+1}return 2};const ps0=findBiomeSpawn('jungla');if(ps0&&mapSeed===PILOT_SEED)pilotSpawn=ps0;for(let ci=0;ci<count;ci++){let lp=null;if(ci===0&&ps0){const offs=[[2,0],[-2,0],[0,2],[0,-2],[2,1],[-2,1],[1,2],[-1,2],[3,0],[-3,0]];for(const o of offs){const x=ps0[0]+o[0],y=ps0[1]+o[1];if(okL(x,y)){lp=[x,y];break}}}for(let t=0;t<3000&&!lp;t++){const x=4+((crng()*(MW-8))|0),y=4+((crng()*(MH-8))|0);if(okL(x,y)&&farFromLadders(x,y))lp=[x,y]}if(!lp)continue;const size=pickSize();const _tr=crng();const cave={idx:CAVES.length,type:types[ci%15],size,theme:_tr<0.4?0:_tr<0.6?1:_tr<0.75?2:_tr<0.87?3:4,l1:lp,l2:null,off:null};if(size>=3&&crng()<0.6){const [cw,ch]=CAVE_SIZES[size-1];for(let tr=0;tr<4&&!cave.l2;tr++){const dx=((crng()*2-1)*Math.min(60,cw*0.3))|0,dy=((crng()*2-1)*Math.min(40,ch*0.25))|0;const x2=lp[0]+dx,y2=lp[1]+dy;if((Math.abs(dx)>12||Math.abs(dy)>12)&&okL(x2,y2)&&farFromLadders(x2,y2)){cave.l2=[x2,y2];cave.off=[dx,dy]}}}CAVES.push(cave);M[lp[1]][lp[0]]=98;if(cave.l2)M[cave.l2[1]][cave.l2[0]]=98}/* Garantía de minas (2026-12-06): cada uno de los 8 minerales aparece
   en al menos una cueva del mundo; el tipo se guarda en la cueva y
   buildCaveMap lo impone al generar sus minas. */
 {const _need=['cobre','carbon','hierro','plata','acero','oro','cristal','obsidiana'];const _sh=CAVES.slice();for(let i=_sh.length-1;i>0;i--){const j=(crng()* (i+1))|0;[_sh[i],_sh[j]]=[_sh[j],_sh[i]]}_need.forEach((t,i)=>{if(_sh[i])_sh[i].guarantee=t})}
 /* Mina garantizada (orden 2026-12-09): escalera en PRADERA a ~1 minuto
    caminando hacia el norte de la playa inicial (105 px/s = 197 tiles de
    camino), con cobre y plata y 3 pisos. Se busca por BFS el tile de
    pradera alcanzable con distancia de camino mas cercana a 197 y lo mas
    al norte posible; se despeja su alrededor. */
 {const _dist=new Int32Array(MW*MH).fill(-1),_q=[spawnTY*MW+spawnTX];_dist[_q[0]]=0;
  for(let qi=0;qi<_q.length;qi++){const c=_q[qi],x=c%MW,y=(c/MW)|0;
   for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const xx=x+dx,yy=y+dy;
    if(xx<2||yy<2||xx>=MW-2||yy>=MH-2)continue;const k=yy*MW+xx;
    if(_dist[k]>=0||!WALK_T.includes(M[yy][xx]))continue;_dist[k]=_dist[c]+1;_q.push(k)}}
  let _best=null;
  for(let y=4;y<spawnTY-50;y++)for(let x=4;x<MW-4;x++){
   if(BM[y*MW+x]!==0||M[y][x]===20||!WALK_T.includes(M[y][x]))continue;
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
 genBunker(); /* búnker piloto al norte de la escalera verde (solo supervivencia) */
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
 chunkCache.clear();
}
const sol=(x,y)=>{const tx=Math.floor(x/T),ty=Math.floor(y/T);if(tx<0||ty<0||tx>=MW||ty>=MH)return true;if(typeof meteorSolidAt==='function'&&meteorSolidAt(x,y))return true; /* roca del meteorito: nadie la pisa, se rodea */const t=M[ty][tx];if(t===3||t===21||t===22||t===23||t===30||t===31||t===33||t===42){const lx=x-tx*T,ly=y-ty*T;return lx>10&&lx<22&&ly>16&&ly<30}if(t===6||t===7||t===11||t===12||t===13||t===16||t===20||t===32||t===38||t===41||t===44||t===48||t===49||t===50||t===54||t===55||t===58||t===59||t===60||t===80||t===82||t===88||t===89||t===91||t===93||t===94||t===95||t===96||t===97||t===108||t===111||t===114||t===118||t===119||t===122||t===124)return false;return t>=2};
/* ---------- MAPA POR TROZOS (chunks, v2026-11-23c) ---------- */
/* El mapa ya NO se prerenderiza entero en dos lienzos gigantes (eso
   limitaba el tamaño por memoria y por el tope del lienzo del navegador,
   268.435.456 px). Ahora se divide en trozos de 16x16 baldosas (512x512
   px) y solo se guardan en memoria los cercanos a la cámara (caché LRU,
   64 trozos ≈ 64 MB, da igual lo grande que sea el mapa). Cada trozo se
   pinta la primera vez que se necesita (perezoso) y se repinta si una
   baldosa suya cambia (barril/caja destruido o repuesto).
   `mc` es el contexto de pintado actual: apunta al trozo que se está
   pintando (o al lienzo auxiliar fuera de un pintado). Todas las
   funciones paint* dibujan en `mc` con coordenadas absolutas del mundo. */
const CH=16,CHPX=CH*T,CHUNK_MAX=64;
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
 for(let i=0;i<ns;i++){const a=rnd()*6.283185307,r=islandR(a)-(0.04+0.94*Math.pow(rnd(),0.8))*sandW(a);sandSpecks.push({x:islandCX+Math.cos(a)*r,y:islandCY+Math.sin(a)*r,s:1+((rnd()*3)|0),c:['#b09868','#d8c088','#c8a870','#e8d8a8','#a8895a'][i%5]})}
 for(let i=0;i<nsh;i++){const a=rnd()*6.283185307,r=islandR(a)-(0.12+0.72*rnd())*sandW(a);seaShells.push({x:islandCX+Math.cos(a)*r,y:islandCY+Math.sin(a)*r,c:i%3?'#e8e0d0':'#d8a0a0'})}
 for(let i=0;i<nst;i++){const a=rnd()*6.283185307,r=islandR(a)-(0.08+0.5*rnd())*sandW(a);seaStars.push({x:islandCX+Math.cos(a)*r,y:islandCY+Math.sin(a)*r})}
 for(let i=0;i<npr;i++){let a=rnd()*6.283185307;const tr=[];for(let k=0;k<6;k++){a+=0.012;const r=islandR(a)-sandW(a)*0.55;tr.push([islandCX+Math.cos(a)*r,islandCY+Math.sin(a)*r])}seaPrints.push(tr)}
 for(let i=0;i<ng;i++)grassBlobs.push({x:islandCX+(rnd()-0.5)*coastRx*1.4,y:islandCY+(rnd()-0.5)*coastRy*1.4,r:120+rnd()*220,alt:i%2});
}
/* Pinta un trozo completo (mar + baldosas) en un lienzo nuevo de 512x512.
   Las baldosas se pintan con 3 filas extra POR DEBAJO: el faro (68 px) y
   el mástil del naufragio (14 px) sobresalen de su baldosa hacia ARRIBA,
   así que un objeto de las 3 filas de abajo puede asomar en este trozo;
   sin esas filas quedaría cortado en el borde. (Los objetos nunca
   sobresalen hacia abajo, así que por arriba no hace falta nada.) */
function paintChunk(cx,cy){
 const ox=cx*CHPX,oy=cy*CHPX;
 const cv=document.createElement('canvas');cv.width=CHPX;cv.height=CHPX;
 const c=cv.getContext('2d');
 const prevMc=mc;mc=c;
 try{
  mc.save();mc.translate(-ox,-oy);
  if(inTestZone){mc.fillStyle='#3d5a2e';mc.fillRect(ox,oy,CHPX,CHPX)}else if(!inCave){paintSeaAndIsland(ox,oy,ox+CHPX,oy+CHPX);paintWaterBodies(ox,oy,ox+CHPX,oy+CHPX)}
  const x0=cx*CH,tx1=Math.min(MW-1,(cx+1)*CH-1);
  const y0=cy*CH,ty1=Math.min(MH-1,(cy+1)*CH+2);
  for(let ty=y0;ty<=ty1;ty++)for(let tx=x0;tx<=tx1;tx++)paintTileDraw(tx,ty);
  if(!inCave&&!inTestZone)paintCoastEcotone(ox,oy,ox+CHPX,oy+CHPX); /* tras los tiles: lenguas sobre el suelo de ambos lados */
  if(inCave)paintCaveRiver(ox,oy,ox+CHPX,oy+CHPX);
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
 mc.fillStyle='#1e4a7a';mc.fillRect(x0,y0,x1-x0,y1-y0);
 /* Variacion suave del mar: manchas grandes y tenues (no rejilla). */
 for(let i=0;i<seaBlobs.length;i++){const b=seaBlobs[i];
  if(b.x+b.r<x0||b.x-b.r>x1||b.y+b.r<y0||b.y-b.r>y1)continue;
  const g=mc.createRadialGradient(b.x,b.y,10,b.x,b.y,b.r);
  g.addColorStop(0,b.alt?'rgba(42,90,138,0.35)':'rgba(16,54,94,0.35)');g.addColorStop(1,'rgba(30,74,122,0)');
  mc.fillStyle=g;mc.beginPath();mc.arc(b.x,b.y,b.r,0,6.29);mc.fill()}
 /* Olas suaves en el mar abierto: arcos claros que se repiten. */
 mc.strokeStyle='rgba(140,190,230,0.10)';mc.lineWidth=2;
 for(let i=0;i<seaWaves.length;i++){const w=seaWaves[i];
  if(w.x+w.r<x0||w.x-w.r>x1||w.y+w.r<y0||w.y-w.r>y1)continue;
  mc.beginPath();mc.arc(w.x,w.y,w.r,3.4,6.0);mc.stroke()}
 /* Agua poco profunda junto a la costa (anillo claro en dos tonos). */
 coastPath(mc,16);mc.fillStyle='rgba(42,106,154,0.35)';mc.fill();
 coastPath(mc,8);mc.fillStyle='rgba(74,140,180,0.4)';mc.fill();
 /* Playa de arena ancha en bandas suaves: húmeda oscura junto al
    agua, seca clara en el centro y transición hacia la hierba en el
    borde interior irregular (sandPath con el ancho variable). */
 /* Bandas de playa SIN franjas duras (2026-12-12, capturas de Stiven
    pradera->playa): antes cada banda era un color plano con borde
    continuo paralelo a la costa y se leían franjas claras rectas.
    Ahora son pasos translúcidos que se mezclan entre sí: el tono
    cambia poco a poco de la arena húmeda junto al agua a la arena
    más oscura pegada a la hierba, sin ningún borde marcado. */
 coastPath(mc,0);mc.fillStyle='#a8875a';mc.fill();
 coastPath(mc,-5);mc.fillStyle='rgba(185,154,98,.55)';mc.fill();
 coastPath(mc,-11);mc.fillStyle='rgba(205,176,122,.55)';mc.fill();
 coastPath(mc,-18);mc.fillStyle='rgba(216,192,138,.55)';mc.fill();
 sandPath(mc,0.30);mc.fillStyle='rgba(220,192,136,.50)';mc.fill();
 sandPath(mc,0.45);mc.fillStyle='rgba(216,184,120,.45)';mc.fill();
 sandPath(mc,0.60);mc.fillStyle='rgba(210,178,116,.45)';mc.fill();
 sandPath(mc,0.74);mc.fillStyle='rgba(200,168,108,.45)';mc.fill();
 sandPath(mc,0.86);mc.fillStyle='rgba(188,156,100,.45)';mc.fill();
 sandPath(mc,0.94);mc.fillStyle='rgba(172,140,92,.40)';mc.fill();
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
 sandPath(mc,1);mc.fillStyle='#3b4a2e';mc.fill();
 for(let i=0;i<grassBlobs.length;i++){const b=grassBlobs[i];
  if(b.x+b.r<x0||b.x-b.r>x1||b.y+b.r<y0||b.y-b.r>y1)continue;
  const g=mc.createRadialGradient(b.x,b.y,10,b.x,b.y,b.r);
  g.addColorStop(0,b.alt?'rgba(74,90,56,0.25)':'rgba(43,58,32,0.25)');g.addColorStop(1,'rgba(59,74,46,0)');
  mc.fillStyle=g;mc.beginPath();mc.arc(b.x,b.y,b.r,0,6.29);mc.fill()}
 /* Espuma punteada en la costa (la animada se dibuja en render). */
 mc.save();mc.setLineDash([8,5,3,7]);
 coastPath(mc,1);mc.strokeStyle='rgba(230,245,252,0.6)';mc.lineWidth=2.5;mc.stroke();
 mc.setLineDash([3,10,5,12]);
 coastPath(mc,6);mc.strokeStyle='rgba(220,240,250,0.4)';mc.lineWidth=1.6;mc.stroke();
 mc.restore();
}
/* Transición playa<->césped (2026-12-13, captura de Stiven con la
   franja recta marcada en rojo). Método: ECOTONO sobre la curva real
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
 /* Método 2 (tras ver el 1 jugando: las elipses translúcidas se leían
    como burbujas): CAMPO CONTINUO por distancia firmada a la curva
    real del borde, muestreado en celdas de 4 px y ondulado con ruido
    del mundo en dos escalas. El color pasa hierba -> oliva seca ->
    arena con smoothstep sobre la distancia ondulada, el alfa se apaga
    lejos del borde (lejos manda el suelo original) y un dither de
    motas rompe el degradado en textura pixel-art. La frontera aparente
    entra y sale en lóbulos de ~40-90 px: ni recta, ni banda paralela,
    ni dientes de tile. */
 let dMin=1e9,dMax=-1e9;
 for(let j=0;j<=4;j++)for(let i=0;i<=4;i++){
  const px=x0+(x1-x0)*i/4,py=y0+(y1-y0)*j/4;
  const dx=px-islandCX,dy=py-islandCY,a=Math.atan2(dy,dx);
  const d=Math.hypot(dx,dy)-(islandR(a)-sandW(a));
  if(d<dMin)dMin=d;if(d>dMax)dMax=d;
 }
 if(dMin>95||dMax<-95)return; /* chunk lejos de la costa: nada que hacer */
 const G=[56,72,44],O=[112,114,66],S=[214,190,132];
 for(let cy=Math.floor(y0/4)*4;cy<y1;cy+=4)for(let cx=Math.floor(x0/4)*4;cx<x1;cx+=4){
  const px=cx+2,py=cy+2;
  const dx=px-islandCX,dy=py-islandCY,a=Math.atan2(dy,dx);
  const d=Math.hypot(dx,dy)-(islandR(a)-sandW(a)); /* + arena, - hierba */
  if(d<-80||d>80)continue;
  const warp=(vnoise(px/42,py/42,6101)-.5)*46+(vnoise(px/14,py/14,6102)-.5)*16;
  const dw=d+warp;
  if(dw<-54||dw>54)continue;
  let t=Math.max(0,Math.min(1,(dw+23)/46));t=t*t*(3-2*t);
  const c1=t<.5?G:O,c2=t<.5?O:S,f=t<.5?t*2:(t-.5)*2;
  const r=Math.round(c1[0]+(c2[0]-c1[0])*f),g=Math.round(c1[1]+(c2[1]-c1[1])*f),b=Math.round(c1[2]+(c2[2]-c1[2])*f);
  const alpha=0.84*(1-Math.abs(dw)/58);
  mc.fillStyle='rgba('+r+','+g+','+b+','+alpha.toFixed(3)+')';
  mc.fillRect(cx,cy,4,4);
  /* dither: motas del lado contrario, más densas cerca del borde */
  const h=hsU(cx/4,cy/4,6230);
  if(h<0.22*(1-Math.abs(dw)/46)){
   mc.fillStyle=dw<0?'rgba(224,200,148,0.55)':'rgba(74,96,52,0.55)';
   mc.fillRect(cx+(h*13|0)%3,cy+(h*29|0)%3,2,2);
  }
  /* briznas secas sueltas en el lado de la arena */
  if(dw>2&&dw<42&&hsU(cx/4,cy/4,6240)>.94){
   mc.strokeStyle='rgba(180,172,114,0.85)';mc.lineWidth=1.3;mc.beginPath();
   mc.moveTo(px-2,py+2);mc.quadraticCurveTo(px-3,py-3,px-4,py-6);
   mc.moveTo(px,py+2);mc.quadraticCurveTo(px,py-4,px+1,py-8);
   mc.moveTo(px+2,py+2);mc.quadraticCurveTo(px+3,py-3,px+4,py-6);
   mc.stroke();
  }
 }
}
/* Bordes del lago, el arroyo y las pozas (v2026-11-24b): como el mar, el
   agua se pinta como FORMA SUAVE, no por baldosas: primero el anillo
   del borde (arena en el lago y el arroyo, barro oscuro en las pozas),
   luego el agua lisa dentro del contorno, con un filete en el borde.
   Las baldosas solo añaden destellos/burbujas encima (recortadas a la
   forma en paintTileDraw). Solo se pintan los cuerpos que intersectan
   el rectángulo del trozo. */
const LAKE_SAND_W=12,STREAM_SAND_W=12,POOL_MUD_W=10;
/* Orilla con pixel art en bandas (2026-12-09): degradado escalonado de
   arena seca -> arena -> tierra húmeda -> agua, con motas y piedritas
   deterministas recortadas a la banda y espuma punteada en el borde.
   Todo horneado en el chunk: coste cero por frame. */
function shoreBands(pathFn,bands,waterCol,foamCol,bbox,seed){
 for(const b of bands){mc.beginPath();pathFn(b[0]);mc.fillStyle=b[1];mc.fill()}
 /* motas/piedritas solo dentro de la banda exterior */
 mc.save();mc.beginPath();pathFn(bands[0][0]);mc.clip();
 const gx0=Math.floor(bbox[0]/7),gy0=Math.floor(bbox[1]/7),gx1=Math.ceil(bbox[2]/7),gy1=Math.ceil(bbox[3]/7);
 for(let gy=gy0;gy<=gy1;gy++)for(let gx=gx0;gx<=gx1;gx++){
  const h=hs(gx,gy,seed);if(h<.55)continue;
  const px=gx*7+(hs(gx,gy,seed+1)*4|0),py=gy*7+(hs(gx,gy,seed+2)*4|0);
  if(h>.93){R2(mc,px,py,3,2,'rgba(122,110,96,0.85)');R2(mc,px,py,3,1,'rgba(168,156,138,0.9)')}/* piedrita */
  else R2(mc,px,py,2,2,h>.75?'rgba(90,66,40,0.35)':'rgba(240,220,170,0.4)')}
 mc.restore();
 mc.beginPath();pathFn(0);mc.fillStyle=waterCol;mc.fill();
 /* Profundidad del agua (2026-12-12): ya no es azul plano. Manchas
    suaves oscuras y claras recortadas a la forma del agua, horneadas
    en el chunk (cero coste al jugar); la corriente y el brillo
    animados van en drawWaterShimmer por tiempo real. */
 mc.save();mc.beginPath();pathFn(0);mc.clip();
 {const bx0=bbox[0],by0=bbox[1],bx1=bbox[2],by1=bbox[3];
  for(let gy=Math.floor(by0/46);gy<=Math.floor(by1/46);gy++)for(let gx=Math.floor(bx0/46);gx<=Math.floor(bx1/46);gx++){
   const h=hs(gx,gy,seed+900);if(h<.18)continue;
   const px=gx*46+hs(gx,gy,seed+901)*40,py=gy*46+hs(gx,gy,seed+902)*40;
   const rad=26+hs(gx,gy,seed+903)*44;
   const g=mc.createRadialGradient(px,py,4,px,py,rad);
   if(h>.62){g.addColorStop(0,'rgba(16,52,96,0.34)');g.addColorStop(1,'rgba(16,52,96,0)')}
   else{g.addColorStop(0,'rgba(150,205,240,0.20)');g.addColorStop(1,'rgba(150,205,240,0)')}
   mc.fillStyle=g;mc.beginPath();mc.ellipse(px,py,rad,rad*.55,hs(gx,gy,seed+904)*.8-.4,0,6.283);mc.fill();
  }
  /* vetas claras tenues en el sentido del agua */
  for(let gy=Math.floor(by0/26);gy<=Math.floor(by1/26);gy++)for(let gx=Math.floor(bx0/26);gx<=Math.floor(bx1/26);gx++){
   const h=hs(gx,gy,seed+910);if(h<.5)continue;
   const px=gx*26+hs(gx,gy,seed+911)*18,py=gy*26+hs(gx,gy,seed+912)*20;
   mc.fillStyle='rgba(190,228,250,'+(0.10+h*.12).toFixed(3)+')';
   mc.fillRect(px,py,8+h*14,2);
  }}
 mc.restore();
 /* espuma: trazo punteado irregular justo en la línea del agua */
 mc.save();mc.setLineDash([7,5,3,6]);mc.lineDashOffset=seed%13;
 mc.beginPath();pathFn(1);mc.strokeStyle=foamCol;mc.lineWidth=2.5;mc.stroke();
 mc.setLineDash([3,9,5,11]);mc.lineDashOffset=seed%7;
 mc.beginPath();pathFn(-4);mc.strokeStyle=foamCol;mc.lineWidth=1.6;mc.stroke();
 mc.restore();
}

function paintWaterBodies(x0,y0,x1,y1){
 /* Lago azul: anillo de arena (la misma arena de la playa) + agua lisa. */
 const lx0=LAKE.cx*T-LAKE.rx*T*lakeWobMax-LAKE_SAND_W-4,lx1=LAKE.cx*T+LAKE.rx*T*lakeWobMax+LAKE_SAND_W+4;
 const ly0=LAKE.cy*T-LAKE.ry*T*lakeWobMax-LAKE_SAND_W-4,ly1=LAKE.cy*T+LAKE.ry*T*lakeWobMax+LAKE_SAND_W+4;
 if(lx0<x1&&lx1>x0&&ly0<y1&&ly1>y0){
  shoreBands(off=>lakePath(mc,off),[[LAKE_SAND_W,'#dcc088'],[8,'#c8b078'],[4.5,'#a8895a'],[2,'#7d6242']],'#2a5a8a','rgba(220,240,250,0.55)',[Math.max(lx0,x0),Math.max(ly0,y0),Math.min(lx1,x1),Math.min(ly1,y1)],3100);
 }
 /* Río (2026-11-30): orilla de barro arenoso + agua lisa en una sola
    masa curva, como el mar. Las baldosas 37 solo añaden ondas encima. */
 if(x0<242*T&&x1>18*T&&y0<338*T&&y1>262*T){
  shoreBands(off=>riverPoly(mc,off),[[RIVER_BANK_W,'#bfa06a'],[6.5,'#a68d5a'],[3.5,'#86683f'],[1.5,'#63482a']],'#2a6a9a','rgba(220,240,250,0.5)',[x0,y0,x1,y1],3200);
 }
 /* Arroyo: banda de arena + agua lisa. Se pinta DESPUÉS del lago para
    que sus orillas corten el anillo en la desembocadura, como una
    boca natural (el arroyo desemboca en el lago por el norte). */
 if(streamRows.length){
  const sx0=(LAKE.cx-13)*T,sx1=(LAKE.cx+13)*T,sy0=(LAKE.cy-LAKE.ry-62)*T,sy1=(LAKE.cy-LAKE.ry+4)*T;
  if(sx0<x1&&sx1>x0&&sy0<y1&&sy1>y0){
   shoreBands(off=>streamPoly(mc,off),[[STREAM_SAND_W,'#dcc088'],[8,'#c8b078'],[4.5,'#a8895a'],[2,'#7d6242']],'#2a5a8a','rgba(220,240,250,0.55)',[Math.max(sx0,x0),Math.max(sy0,y0),Math.min(sx1,x1),Math.min(sy1,y1)],3300);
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
}
/* Pinta el fondo de un tile de tierra (hierba, sendero, asfalto...).
   En la banda de playa no se pinta fondo cuadrado: la arena suave
   ya está debajo. */
/* ---------- PINTAR BALDOSAS (2026-12-09) ----------
   10 diseños pixel art por tipo, global por material como la pintura
   de muros: floorPaint[tile]=índice (0 = diseño original). La cerámica
   por defecto (0) es la opción 2 terracota elegida por Stiven. */
const FLOOR_PAINTS={
94:[ /* MADERA: tablones */
 {n:'ROBLE',base:'#8a5f30',dark:'#6b4423',lite:'#a8763a',acc:'#7a5228',mm:'#a8763a'},
 {n:'NOGAL',base:'#5f4028',dark:'#402a16',lite:'#7a5636',acc:'#4e341e',mm:'#6b4a2e'},
 {n:'PINO CLARO',base:'#c9a05e',dark:'#a07c3e',lite:'#e0bc7e',acc:'#b08a48',mm:'#c9a05e'},
 {n:'CAOBA',base:'#8a4632',dark:'#5f2c1e',lite:'#a85c42',acc:'#743824',mm:'#96503a'},
 {n:'GRIS VIEJA',base:'#8a8578',dark:'#655f52',lite:'#a39c8c',acc:'#756f60',mm:'#8a8578'},
 {n:'SALVIA',base:'#7d8f6a',dark:'#5a6b4a',lite:'#9cae88',acc:'#6a7c58',mm:'#7d8f6a'},
 {n:'AZUL GRIS',base:'#6a7d8c',dark:'#4c5c68',lite:'#8a9cae',acc:'#5a6c7a',mm:'#6a7d8c'},
 {n:'BLANCA',base:'#ddd6c4',dark:'#b3a98e',lite:'#f2ecdc',acc:'#c4bba2',mm:'#ddd6c4'},
 {n:'ÉBANO',base:'#3d2f26',dark:'#241a12',lite:'#57453a',acc:'#2e2118',mm:'#4a3a2e'},
 {n:'MIEL',base:'#b07c34',dark:'#855a20',lite:'#cca050',acc:'#996a2a',mm:'#b07c34'}],
95:[ /* CEMENTO (la «de piedra» de Stiven) */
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
97:[ /* CERÁMICA: pétalos; 0 = opción 2 terracota de Stiven */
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
/* TERRENO SIN TABLERO (2026-12-12, método aprobado por Stiven): donde
   dos terrenos se tocan, el vecino entra en este tile con dientes de
   sierra pixelados de profundidad variable (autotiling horneado en el
   chunk, cero coste al jugar); como cada lado dibuja sus dientes, la
   franja queda mitad A mitad B entrelazada, sin corte recto y con las
   esquinas redondeadas por los dientes diagonales. Encima, manchas
   suaves de ruido para que ningún suelo sea color plano. Solo pintura:
   lógica, colisiones y biomas intactos. El agua (lago/río/costa/pozas)
   ya tiene forma suave propia y no lleva dientes. */
function _groundFam(tx,ty){
 if(tx<0||ty<0||tx>=MW||ty>=MH||!M[ty])return null;
 const t=M[ty][tx];
 if(t===19||t===20||t===37||t===38||t===39||t===40||t===43||t===100)return null; /* agua/costa: forma suave */
 if(t>=90&&t<=97)return null; /* muros/puertas/baldosas colocadas */
 if(t===13||t===1)return{key:'dirt',col:'#6b5a42'}; /* tierra de mina/sendero: marrón, nunca arena amarilla (marco en la mini-zona, 2026-12-12) */
 const soil=groundSoil(tx,ty),bm=BM?BM[ty*MW+tx]:0;
 if(soil==='sand'&&t!==32&&t!==33&&![21,22,23,30,31,42].includes(t))return null; /* banda de arena de costa: la forma suave ya la pinta, sin dientes amarillos sobre la hierba. Los ÁRBOLES sí entran en la mezcla (2026-12-14): un árbol junto a la playa cuyo suelo sale arena quedaba como cuadrado amarillo sobre la hierba porque su familia era nula y ningún lado mezclaba; ahora el campo continuo lo funde con el suelo vecino en cualquier transición */
 const col=soil==='sand'?'#d8b878':soil==='swamp'?'#3a3a2e':soil==='concrete'?'#8a8a82':soil==='asphalt'?'#3a3a3e':soil==='path'?'#9a8f7a':soil==='plaza'?'#a89a80':soil==='cracked'?'#7a7a72':soil==='dirt'?'#6b5a42':grassBaseCol(tx,ty);
 return{key:soil==='grass'?'grass'+bm:soil,col:col};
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
const _isNaturalFam=k=>k==='sand'||k==='swamp'||k==='dirt'||(k&&k.indexOf('grass')===0);
function paintGroundBlend(tx,ty){
 if(inCave||inTestZone||_plainGround)return;
 const own=_groundFam(tx,ty);if(!own)return;
 const x=tx*T,y=ty*T;
 /* manchas suaves de ruido: claro/oscuro sutil, sin rejilla.
    RECORTADAS al tile: antes la elipse (radio 23) se salía del tile
    y el tile vecino la tapaba con su base, dejando el corte recto
    del parche que se veía en las capturas. */
 const nv=vnoise(tx/3.1,ty/3.1,4242);
 if(nv>.58||nv<.42){
  mc.save();mc.beginPath();mc.rect(x,y,T,T);mc.clip();
  if(nv>.58)mc.fillStyle='rgba(255,244,200,'+((nv-.58)*.13).toFixed(3)+')';
  else mc.fillStyle='rgba(20,26,14,'+((.42-nv)*.15).toFixed(3)+')';
  mc.beginPath();mc.ellipse(x+16,y+16,23,15,hs(tx,ty,4303)*3,0,6.283);mc.fill();
  mc.restore();
 }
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
      la fila (captura de Stiven 2026-12-13, marcada en rojo): el borde
      real de la arena es la curva sandPath, no la fila de tiles. La
      transición playa<->césped la hace paintCoastEcotone sobre la
      curva, con lenguas irregulares de arena y hierba. */
   return _colRGB(own.col);
  };
  let border=false;
  for(let j=-1;j<=1&&!border;j++)for(let i=-1;i<=1;i++){
   if(!i&&!j)continue;
   const ff=_groundFam(tx+i,ty+j);
   if(ff&&_isNaturalFam(ff.key)&&ff.key!==own.key)border=true;
   /* vecino de banda de costa: no es borde para este campo (ver arriba) */
  }
  if(!border)return;
  for(let cy2=0;cy2<T;cy2+=4)for(let cx2=0;cx2<T;cx2+=4){
   const px=x+cx2+2,py=y+cy2+2;
   const sx=px+(vnoise(px/26,py/26,4811)-.5)*17;
   const sy=py+(vnoise(px/26,py/26,4812)-.5)*17;
   const gx=sx/T-.5,gy=sy/T-.5;
   const x0=Math.floor(gx),y0=Math.floor(gy);
   let fx=gx-x0,fy=gy-y0;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);
   const c00=famColAt(x0,y0),c10=famColAt(x0+1,y0),c01=famColAt(x0,y0+1),c11=famColAt(x0+1,y0+1);
   const r=Math.round((c00[0]*(1-fx)+c10[0]*fx)*(1-fy)+(c01[0]*(1-fx)+c11[0]*fx)*fy);
   const g=Math.round((c00[1]*(1-fx)+c10[1]*fx)*(1-fy)+(c01[1]*(1-fx)+c11[1]*fx)*fy);
   const b=Math.round((c00[2]*(1-fx)+c10[2]*fx)*(1-fy)+(c01[2]*(1-fx)+c11[2]*fx)*fy);
   mc.fillStyle='rgba('+r+','+g+','+b+',0.84)';
   mc.fillRect(x+cx2,y+cy2,4,4);
   /* motita de textura sobre la mezcla, determinista por celda */
   const mh=hs(Math.floor(px/4),Math.floor(py/4),4820);
   if(mh>.84){mc.fillStyle=mh>.93?'rgba(255,244,200,0.30)':'rgba(20,26,14,0.22)';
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
function paintGround(tx,ty){const t=M[ty][tx],x=tx*T,y=ty*T,g=t===1;
 if(t===83){/* pared de cueva con el color de su mini-bioma */
  const TH=CAVE_THEMES[inCave?curTheme:0];
  const fl=tt=>tt===82||tt===84||tt===85||tt===86||tt===87||tt===88||tt===89;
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
 if(t===98){R2(mc,x,y,T,T,'#6b5a42');for(let k=0;k<8;k++)R2(mc,x+(hs(tx,ty,k+1600)*28|0),y+(hs(tx,ty,k+1610)*28|0),2,2,k%2?'#5a4a36':'#7a6850');return}
 if(t===80){R2(mc,x,y,T,T,'#000000');return}
 const dx=x+16-islandCX,dy=y+16-islandCY;
 /* Los tiles de agua y el puente NO se recortan a la hierba: el río
    llega al mar y el puente cruza el agua. */
 const wat=(t===37||t===38||t===39||t===40||t===43||t===100);
 if(!inTestZone&&!wat&&Math.hypot(dx,dy)>=islandR(Math.atan2(dy,dx))-sandW(Math.atan2(dy,dx)))return;
 /* Suelo del tile: cada objeto se asienta sobre el suelo DE SU BIOMA
    (arena bajo el cactus, pantano bajo el árbol de pantano, hormigón
    bajo la ciudad, asfalto bajo los coches) y NUNCA sobre hierba
    prestada. Los detalles de hierba (briznas, flores, tréboles,
    hongos) solo se pintan si el suelo es hierba de verdad. */
 const soil=groundSoil(tx,ty);
 R2(mc,x,y,T,T,g?'#6b5a42':soil==='sand'?'#d8b878':soil==='swamp'?'#3a3a2e':soil==='concrete'?'#8a8a82':soil==='asphalt'?'#3a3a3e':soil==='path'?'#9a8f7a':soil==='plaza'?'#a89a80':soil==='cracked'?'#7a7a72':soil==='dirt'?'#6b5a42':grassBaseCol(tx,ty));
 if(!g&&soil==='grass'&&!_plainGround){/* hierba con variedad: manchas de tono, briznas, flores, tréboles y hongos */
  for(let k=0;k<3;k++){mc.fillStyle=k%2?'rgba(74,90,56,0.22)':'rgba(43,58,32,0.22)';mc.beginPath();mc.ellipse(x+4+(hs(tx,ty,k+90)*24|0),y+4+(hs(tx,ty,k+95)*24|0),5.5,3.2,hs(tx,ty,k+97)*2,0,6.283);mc.fill()} /* manchas suaves, no rectángulos */
  for(let k=0;k<9;k++)R2(mc,x+(hs(tx,ty,k)*30|0),y+(hs(tx,ty,k+20)*30|0),2,2,k%2?'#2f3d25':'#4a5a38');
  for(let k=0;k<5;k++){const bx=x+3+(hs(tx,ty,k+110)*26|0),by=y+4+(hs(tx,ty,k+120)*26|0);R2(mc,bx,by,1,3,k%2?'#5a7038':'#2f3d25')}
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
   disc(mc,bx2,by2,7,'rgba(24,34,18,0.30)');disc(mc,bx2+3,by2+2,5,'rgba(30,42,22,0.26)');
   for(let k=0;k<4;k++)R2(mc,bx2-4+(hs(tx,ty,k+942)*10|0),by2-3-(hs(tx,ty,k+946)*3|0),1,4,k%2?'#2c4423':'#3a552c')}
  if(bm2===4&&hs(tx,ty,950)>.62){/* hojarasca del bosque */
   for(let k=0;k<3;k++)R2(mc,x+3+(hs(tx,ty,k+951)*24|0),y+3+(hs(tx,ty,k+954)*24|0),2,2,['#7a5a30','#8a6a38','#6a4a28'][k%3])}
  if(bm2===3&&hs(tx,ty,960)>.6){/* hojas anchas de jungla */
   const lx2=x+4+(hs(tx,ty,961)*20|0),ly2=y+5+(hs(tx,ty,962)*20|0);R2(mc,lx2,ly2,5,2,'#2f5a2c');R2(mc,lx2+1,ly2-1,3,1,'#3f6e36');R2(mc,lx2+2,ly2+2,1,2,'#274a24')}
  if(hs(tx,ty,970)>.86)R2(mc,x+4+(hs(tx,ty,971)*22|0),y+4+(hs(tx,ty,972)*22|0),3,2,'rgba(90,74,54,0.35)')/* tierra gastada */
  /* Fase 2: huellas y ramitas del perfil (horneadas en el chunk). */
  const ps2=worldProfile?worldProfile.salt:1000;
  if(hs(tx,ty,ps2)>.945){const hx=x+8+(hs(tx,ty,ps2+1)*14|0),hy=y+8+(hs(tx,ty,ps2+2)*14|0);R2(mc,hx,hy,3,2,'rgba(60,46,30,0.4)');R2(mc,hx+5,hy+4,3,2,'rgba(60,46,30,0.35)')}
  if(hs(tx,ty,ps2+3)>.93)R2(mc,x+5+(hs(tx,ty,ps2+4)*20|0),y+5+(hs(tx,ty,ps2+5)*20|0),5,1,'rgba(90,66,40,0.5)')}
 else if(!_plainGround&&BM&&BM[ty*MW+tx]===6){/* ruinas: grava fina y grietas, sin rodadas ni manchitas */
  for(let k=0;k<6;k++)R2(mc,x+(hs(tx,ty,k+620)*29|0),y+(hs(tx,ty,k+630)*29|0),2,2,k%3?'#7a6850':'#8a8174');
  if(hs(tx,ty,640)>.55){const gx=x+4+(hs(tx,ty,641)*18|0),gy=y+5+(hs(tx,ty,642)*18|0);R2(mc,gx,gy,7,1,'rgba(40,32,22,.55)');R2(mc,gx+5,gy+1,1,4,'rgba(40,32,22,.45)')}}
 else if(!_plainGround){/* sendero de tierra: rodadas, piedritas y borde más oscuro */
  for(let k=0;k<9;k++)R2(mc,x+(hs(tx,ty,k)*30|0),y+(hs(tx,ty,k+20)*30|0),2,2,k%2?'#5a4a36':'#7a6850');
  /* rodadas EN LA DIRECCIÓN del sendero (antes siempre verticales:
     en un tramo horizontal salían rayas cruzadas con textura rara) */
  const _ph=(M[ty][tx-1]===1||M[ty][tx+1]===1),_pv=(M[ty-1]&&M[ty-1][tx]===1)||(M[ty+1]&&M[ty+1][tx]===1);
  if(_ph&&!_pv){R2(mc,x,y+8,T,2,'rgba(90,74,54,0.5)');R2(mc,x,y+22,T,2,'rgba(90,74,54,0.5)');
   R2(mc,x,y,T,2,'rgba(70,56,40,0.35)');R2(mc,x,y+30,T,2,'rgba(70,56,40,0.35)')}
  else{R2(mc,x+8,y,2,T,'rgba(90,74,54,0.5)');R2(mc,x+22,y,2,T,'rgba(90,74,54,0.5)');
   R2(mc,x,y,2,T,'rgba(70,56,40,0.35)');R2(mc,x+30,y,2,T,'rgba(70,56,40,0.35)')}
  if(hs(tx,ty,14)>.6)R2(mc,x+6+(hs(tx,ty,15)*20|0),y+6+(hs(tx,ty,16)*20|0),2,2,'#8a7a68');
  if(g){/* Fase 1: la hierba invade los bordes del sendero (transición suave) */
   if(M[ty][tx-1]===0)for(let k=0;k<3;k++)R2(mc,x+1,y+3+(hs(tx,ty,k+980)*24|0),2,3,'#445c30');
   if(M[ty][tx+1]===0)for(let k=0;k<3;k++)R2(mc,x+29,y+3+(hs(tx,ty,k+983)*24|0),2,3,'#445c30');
   if(M[ty-1]&&M[ty-1][tx]===0)for(let k=0;k<3;k++)R2(mc,x+3+(hs(tx,ty,k+986)*24|0),y+1,3,2,'#445c30');
   if(M[ty+1]&&M[ty+1][tx]===0)for(let k=0;k<3;k++)R2(mc,x+3+(hs(tx,ty,k+989)*24|0),y+29,3,2,'#445c30')}}
 if(!_plainGround&&t===6){R2(mc,x+8,y+24,16,3,'rgba(0,0,0,.25)');disc(mc,x+12,y+20,8,'#1f3520');disc(mc,x+20,y+18,7,'#2c4a28');disc(mc,x+16,y+14,6,'#3a5a30');disc(mc,x+13,y+12,4,'#4a6a3a')}
 if(!_plainGround&&t===7){const palF=['#f0f0f0','#d9b13b','#e87aa0'],fc=palF[Math.min(2,(vnoise(tx/11,ty/11,4718)*3)|0)];
  for(let k=0;k<3;k++){const fx=x+4+(hs(tx,ty,k+40)*24|0),fy=y+4+(hs(tx,ty,k+60)*24|0);R2(mc,fx+1,fy+3,1,3,'#2c4a28');R2(mc,fx,fy,3,3,k===2?'#f0f0f0':fc);R2(mc,fx,fy,1,1,'#fff3b0')}}
 if(t===12){/* losa de piedra agrietada: base del suelo donde está
   (asfalto en la calle, hormigón en la acera) + losas grises */
  R2(mc,x,y,T,T,soil==='asphalt'?'#3a3a3e':soil==='concrete'?'#8a8a82':'#6b5a42');
  R2(mc,x+3,y+3,12,12,'#7a7a72');R2(mc,x+17,y+3,12,12,'#6a6a62');R2(mc,x+3,y+17,12,12,'#74746c');R2(mc,x+17,y+17,12,12,'#7a7a72');
  R2(mc,x+3,y+3,12,2,'#8a8a82');R2(mc,x+17,y+3,12,2,'#8a8a82');R2(mc,x+3,y+17,12,2,'#8a8a82');R2(mc,x+17,y+17,12,2,'#8a8a82');
  let px=x+8+((hs(tx,ty,1)*16)|0),py=y+4;for(let k=0;k<3;k++){const nx=px+(((hs(tx,ty,k+5)*10)|0)-5),ny=py+8;R2(mc,Math.min(px,nx),py,Math.abs(nx-px)+2,2,'#3a3a34');R2(mc,nx,py,2,8,'#3a3a34');px=nx;py=ny}
  if(hs(tx,ty,21)>.6)R2(mc,x+22,y+22,3,3,'#5a6a3a')}
 if(t===13){R2(mc,x,y,T,T,'#6b5a42');for(let k=0;k<8;k++)R2(mc,x+(hs(tx,ty,k)*30|0),y+(hs(tx,ty,k+30)*30|0),2,2,k%2?'#5a4a36':'#7a6850');R2(mc,x+10,y+12,8,4,'rgba(70,56,40,0.4)')}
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
  if(BM&&BM[ty*MW+tx]===6){/* escombro en RUINAS: piedritas pequeñas
     y pocas en tonos tierra/gris cálido (Stiven 2026-12-09: los
     discos grises grandes se leían como manchitas feas) */
   R2(mc,x,y,T,T,'#6b5a42');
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
  R2(mc,x,y,T,T,'#d8b878');for(let k=0;k<3;k++){mc.fillStyle=k%2?'rgba(200,160,100,0.24)':'rgba(230,200,140,0.24)';mc.beginPath();mc.ellipse(x+4+(hs(tx,ty,k+90)*24|0),y+4+(hs(tx,ty,k+95)*24|0),6,3.4,hs(tx,ty,k+97)*2,0,6.283);mc.fill()} /* dunas suaves, no rectángulos */
  for(let k=0;k<7;k++)R2(mc,x+(hs(tx,ty,k)*30|0),y+(hs(tx,ty,k+20)*30|0),2,2,k%2?'#c0a068':'#e8d098');
  if(hs(tx,ty,47)>.6)R2(mc,x+6+(hs(tx,ty,48)*20|0),y+6+(hs(tx,ty,49)*20|0),3,2,'#a89060');
  for(let k=0;k<2;k++)R2(mc,x+2+(hs(tx,ty,k+990)*16|0),y+6+(hs(tx,ty,k+992)*20|0),8,1,'rgba(240,220,170,0.45)')/* Fase 1: rizos de viento en la arena */}
 if(t===37){/* río: agua azul con ondas claras */
  R2(mc,x,y,T,T,'#2a6a9a');for(let k=0;k<4;k++)R2(mc,x+4+(hs(tx,ty,k+50)*24|0),y+4+(hs(tx,ty,k+60)*24|0),5,2,'rgba(120,180,220,0.5)')}
 if(t===39){/* cascada: base de agua del río */
  R2(mc,x,y,T,T,'#2a6a9a');for(let k=0;k<3;k++)R2(mc,x+4+(hs(tx,ty,k+50)*24|0),y+4+(hs(tx,ty,k+60)*24|0),5,2,'rgba(120,180,220,0.5)')}
 if(t===40||t===100){/* agua de pantano (100 = con manglar): morada con burbujas y manchas oscuras */
  R2(mc,x,y,T,T,'#6a4a8a');for(let k=0;k<4;k++)R2(mc,x+4+(hs(tx,ty,k+50)*24|0),y+4+(hs(tx,ty,k+60)*24|0),4,3,k%2?'rgba(140,100,180,0.5)':'rgba(80,50,110,0.5)');
  if(hs(tx,ty,47)>.5)R2(mc,x+8+(hs(tx,ty,48)*16|0),y+8+(hs(tx,ty,49)*16|0),2,2,'#c0a0e0')}
 if(t===41||(soil==='swamp'&&t!==40&&t!==100&&t!==1)){ /* el sendero (1) tampoco se tapa con suelo de pantano *//* suelo de pantano: verde oscuro con morado, hongos y raíces.
   También es el suelo del árbol de pantano (42). */
  R2(mc,x,y,T,T,'#3a3a2e');for(let k=0;k<3;k++){mc.fillStyle=k%2?'rgba(90,70,110,0.34)':'rgba(50,60,40,0.42)';mc.beginPath();mc.ellipse(x+4+(hs(tx,ty,k+90)*24|0),y+4+(hs(tx,ty,k+95)*24|0),5.5,3.2,hs(tx,ty,k+97)*2,0,6.283);mc.fill()} /* manchas suaves, no rectángulos */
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
 if(t===43){/* lago y arroyo: agua azul tranquila con destellos */
  R2(mc,x,y,T,T,'#2a5a8a');for(let k=0;k<3;k++)R2(mc,x+6+(hs(tx,ty,k+50)*20|0),y+6+(hs(tx,ty,k+60)*20|0),3,2,'rgba(140,200,240,0.5)');
  if(hs(tx,ty,47)>.7)R2(mc,x+8+(hs(tx,ty,48)*16|0),y+8+(hs(tx,ty,49)*16|0),2,2,'#c0e0f0')}
 if(t===38){/* puente: agua del río/arroyo debajo + tablones de madera.
   Si el agua vecina corre este-oeste, el puente cruza norte-sur. */
  const overLake=(M[ty][tx-1]===43||M[ty][tx+1]===43||(M[ty-1]&&M[ty-1][tx]===43)||(M[ty+1]&&M[ty+1][tx]===43));
  R2(mc,x,y,T,T,overLake?'#2a5a8a':'#2a6a9a');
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
 if(!inCave){let _ld=null;for(let _j=-3;_j<=3&&!_ld;_j++)for(let _i=-3;_i<=3;_i++)if(M[ty+_j]&&M[ty+_j][tx+_i]===98){_ld=[tx+_i,ty+_j];break}if(_ld){mc.save();mc.beginPath();mc.rect(x,y,T,T);mc.clip();const cx=_ld[0]*T+16,cy=_ld[1]*T+16;disc(mc,cx,cy,74,'rgba(107,90,66,0.82)');disc(mc,cx,cy,54,'rgba(90,74,54,0.90)');disc(mc,cx,cy,36,'rgba(74,56,40,0.94)');for(let k=0;k<10;k++)R2(mc,x+(hs(tx,ty,k+1700)*28|0),y+(hs(tx,ty,k+1710)*28|0),2,2,k%2?'rgba(60,46,30,0.55)':'rgba(140,116,84,0.45)');mc.restore()}}
 paintGroundBlend(tx,ty); /* franja dentada + manchas, horneado en el chunk */
 if(typeof floorUnder!=='undefined'&&floorUnder[tx+','+ty])drawFloorPiece(tx,ty,floorUnder[tx+','+ty]);
}
/* Pinta el objeto de un tile (árbol, edificio, caja, coche...). */
/* --- ÁRBOLES ALTOS (2026-11-30, pedido de Stiven: ningún árbol
   pequeñito) --- 15 especies de 90-115 px (2-3x el tamaño anterior),
   repartidas por bioma según dónde vive cada una en la realidad:
   pradera roble/jacarandá/álamo, bosque roble/pino/abedul, jungla
   ceiba/caoba/bambú/palmera, pantano ciprés/manglar/sauce, desierto
   saguaro/mezquite/datilera, playa palmera/manglar/datilera y ribera
   sauce/álamo/ciprés. La especie sale del bioma (BM) y de hs(tx,ty),
   sin rnd(): el dibujo es estable entre repintados. Solo cambia el
   dibujo: el tronco sigue bloqueando igual (sol) y la copa no tapa
   entidades (se dibujan después). */
function nearWaterTile(tx,ty){for(let j=ty-2;j<=ty+2;j++)for(let i=tx-2;i<=tx+2;i++){const t=M[j]&&M[j][i];if(t===37||t===39||t===43||t===40||t===100)return true}return false}
function treeSpecies(t,tx,ty){
 if(typeof inTestZone!=='undefined'&&inTestZone&&testTreeSpecies[tx+','+ty])return testTreeSpecies[tx+','+ty];
 const bm=BM[ty*MW+tx],h=hs(tx,ty,730);
 if(t===21)return biomeAt(tx,ty)===1?'datilera':'palmera';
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
  for(const [dx,dy] of [[-28,-6],[-22,-15],[-8,-19],[8,-19],[22,-14],[28,-5],[16,3],[-16,4]]){for(let s=0;s<=10;s++){const u=s/10;R2(mc,cx+dx*u,ty2+dy*u+u*u*9,3,2,'#b83a1e')}} /* datilera: copa roja, sin verde (orden 2026-12-08) */
  disc(mc,cx-5,ty2+5,4,'#d88a2a');disc(mc,cx+5,ty2+5,4,'#d88a2a');disc(mc,cx-5,ty2+8,3,'#e89a3a');disc(mc,cx+5,ty2+8,3,'#e89a3a')}
 else if(sp==='sauce'){trk(gy-52,9,'#5a4630','#3f3018');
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
function fruitOf(tx,ty){
 if(typeof inTestZone!=='undefined'&&inTestZone&&testTreeSpecies[tx+','+ty]){
  return{roble:'manzana',jacaranda:'cereza',alamo:'pera',abedul:'limon',sauce:'naranja',
   ceiba:'mango',caoba:'cereza',palmera:'coco',platano:'platano'}[testTreeSpecies[tx+','+ty]]||null}
 const t=M[ty]&&M[ty][tx];
 if(t===30)return 'platano';
 if(t!==21&&t!==22&&t!==23&&t!==42)return null;
 if(BM&&BM[ty*MW+tx]===1)return null; /* sin frutales en el desierto */
 if(hs(tx,ty,991)>=0.16)return null;
 if(hs(tx,ty,997)<0.03&&hs(tx,ty,999)<0.25)return 'frutaLunar';
 if(t===21)return 'coco';
 const h=hs(tx,ty,993);
 return h<0.2?'manzana':h<0.38?'pera':h<0.55?'naranja':h<0.68?'limon':h<0.83?'mango':'cereza';
}
function fruitTotalMin(){return (typeof survDay!=='undefined'?(survDay-1)*1440:0)+(typeof gameMin!=='undefined'?gameMin:0)}
function fruitReady(tx,ty){const f=fruitOf(tx,ty);if(!f)return false;return respawnReadyAt(fruitHarvested[tx+','+ty])}
/* RESINA (2026-12-13, sprite elegido por Stiven: gotitas en el tronco):
   pino, ciprés, mezquite, álamo y abedul. Gotitas ámbar doradas/
   anaranjadas con brillo en el tronco, visibles solo con resina lista.
   Agitar (E) además de frutos: cae un montoncito ámbar al suelo que se
   recoge con E. Pino/ciprés dan x2; mezquite/álamo/abedul x1.
   Regenera según la tabla de js/respawn.js (1 día de juego). */
const RESIN_SPECIES={pino:2,cipres:2,mezquite:1,alamo:1,abedul:1};
let resinHarvested={};
function resinOf(tx,ty){const t=M[ty]&&M[ty][tx];if(!TREE_TILES.includes(t))return 0;const sp=treeSpecies(t,tx,ty);return RESIN_SPECIES[sp]||0}
function resinReady(tx,ty){if(!resinOf(tx,ty))return false;return respawnReadyAt(resinHarvested[tx+','+ty])}
const treeSprites={};
let _noFlowers=false;
/* Árboles nuevos (2026-12-07, rama arboles-nuevos): 16 PNG transparentes
   estilo propio en assets/images/trees/. Si la imagen de la especie ya
   está cargada se dibuja en el sprite (cuadro 96x86 anclado abajo-centro
   en (80,160), como el dibujo actual, sin suavizado para que el pixel art
   quede nítido). Si todavía no cargó, se usa el drawTreeTall de siempre
   como respaldo: nunca queda un árbol en blanco. Al cargar cada imagen se
   vacía la caché treeSprites para que el siguiente cuadro ya use el PNG. */
const TREE_IMG_SRC={roble:'__ASSET__images/trees/roble.png__',jacaranda:'__ASSET__images/trees/jacaranda.png__',alamo:'__ASSET__images/trees/alamo.png__',abedul:'__ASSET__images/trees/abedul.png__',pino:'__ASSET__images/trees/pino.png__',palmera:'__ASSET__images/trees/palmera.png__',datilera:'__ASSET__images/trees/palmera_datilera.png__',sauce:'__ASSET__images/trees/sauce.png__',cipres:'__ASSET__images/trees/cipres.png__',manglar:'__ASSET__images/trees/manglar.png__',ceiba:'__ASSET__images/trees/ceiba.png__',caoba:'__ASSET__images/trees/caoba.png__',bambu:'__ASSET__images/trees/bambu.png__',platano:'__ASSET__images/trees/platanera.png__',mezquite:'__ASSET__images/trees/mezquite.png__',saguaro:'__ASSET__images/trees/saguaro.png__',seco1:'__ASSET__images/trees/seco1.png__',seco5:'__ASSET__images/trees/seco5.png__'}; /* secos 1 y 5 elegidos por Stiven, solo ruinas (tile 107) */
const TREE_IMG={};
if(typeof Image!=='undefined')for(const k in TREE_IMG_SRC){const im=new Image();im.onload=()=>{for(const kk in treeSprites)delete treeSprites[kk]};im.src=TREE_IMG_SRC[k];TREE_IMG[k]=im}
function treeSprite(sp,sinFlores){
 const key=sinFlores?sp+'_nf':sp;
 if(treeSprites[key])return treeSprites[key];
 const cv=document.createElement('canvas');cv.width=160;cv.height=176;
 const img=TREE_IMG[sp];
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
  tr.x=tx*T+16;tr.y=ty*T+32;tr.tx=tx;tr.ty=ty;tr.sp=t===107?(hs(tx,ty,731)<.5?'seco1':'seco5'):t===30?'platano':treeSpecies(t,tx,ty);
  _treeOut.push(tr)}
 return _treeOut}
function paintObject(tx,ty){const t=M[ty][tx],x=tx*T,y=ty*T;
 if(t===3){R2(mc,x+8,y+26,16,3,'rgba(0,0,0,.28)');R2(mc,x+13,y+18,6,11,'#4b3321');R2(mc,x+13,y+18,2,11,'#6a4a2a');disc(mc,x+16,y+12,12,'#1f3520');disc(mc,x+13,y+9,7,'#2c4a28');disc(mc,x+19,y+10,6,'#2c4a28');disc(mc,x+13,y+7,5,'#3a5a30');disc(mc,x+18,y+6,4,'#4a6a3a')}
 if(t===4){R2(mc,x+2,y+28,28,3,'rgba(0,0,0,.3)');R2(mc,x+2,y+6,28,22,'#7a5a2a');R2(mc,x+2,y+6,28,4,'#9a7a3a');R2(mc,x+2,y+6,3,22,'#a8804a');R2(mc,x+27,y+6,3,22,'#5a4020');R2(mc,x+2,y+14,28,2,'#5a4020');R2(mc,x+2,y+22,28,2,'#5a4020');R2(mc,x+6,y+10,2,2,'#2a2010');R2(mc,x+24,y+10,2,2,'#2a2010');R2(mc,x+6,y+24,2,2,'#2a2010');R2(mc,x+24,y+24,2,2,'#2a2010');R2(mc,x+2,y+26,28,3,'#1a1010')}
 if(t===5){R2(mc,x+8,y+26,16,3,'rgba(0,0,0,.28)');disc(mc,x+16,y+20,10,'#5a5a5a');disc(mc,x+13,y+17,5,'#7a7a7a');disc(mc,x+20,y+23,4,'#4a4a4a');disc(mc,x+12,y+15,3,'#8a8a8a')}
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
  const col=['#c02828','#2a5a8a','#d9b13b','#5a5a5a','#e8742c'][(hs(tx,ty,61)*5)|0];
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
 if(t===39){/* cascada: agua cayendo (rayas blancas/azules) con espuma abajo */
  for(let k=0;k<5;k++)R2(mc,x+4+k*5,y+2,3,26,k%2?'#e8f0f8':'#b8d0e8');
  R2(mc,x+2,y+24,28,4,'#f0f8ff');R2(mc,x+6,y+26,20,2,'#d8e8f8');
  R2(mc,x+4,y+2,24,2,'#fff8e8')}
 /* árbol de pantano (42): sprite con orden de profundidad */
 /* --- DETALLE URBANO v2026-11-23e (Fase 3): estos tiles existían en el
    mapa y bloqueaban (sol) pero paintObject NO los dibujaba: eran muros
    invisibles. Ahora se ven. --- */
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
  R2(mc,x+14,y+12,2,3,'#2a5a8a')}
 if(t===61){/* camión: 2 tiles forman UNO (cabina + caja de carga con
   lona). El color se fija desde la mitad izquierda, como la furgoneta. */
  const left=M[ty][tx-1]===61,right=M[ty][tx+1]===61;
  const baseTx=(!left&&right)?tx:(left&&!right)?tx-1:tx;
  const col=['#2a5a8a','#7a3a2a','#3a5a3a'][(hs(baseTx,ty,61)*3)|0];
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
  const col=['#2a6a3a','#c02828','#2a5a8a'][(hs(baseTx,ty,61)*3)|0];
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
  const col=['#c02828','#2a5a8a','#d9b13b'][(hs(tx,ty,61)*3)|0];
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
  R2(mc,x+8,y+15,4,4,'#d9b13b');R2(mc,x+12,y+16,10,2,'#d9b13b');R2(mc,x+19,y+18,2,3,'#d9b13b');R2(mc,x+22,y+18,2,3,'#d9b13b')}
 if(t===98){/* escalera de mano superficial: brazos completos, sin rectángulos negros en la base */
  R2(mc,x+3,y+3,26,26,'#120b06');R2(mc,x+6,y+6,20,20,'#050302');
  R2(mc,x+9,y-7,4,38,'#4c5157');R2(mc,x+9,y-7,3,38,'#aeb4ba');R2(mc,x+19,y-7,4,38,'#4c5157');R2(mc,x+19,y-7,3,38,'#aeb4ba');
  for(let k=0;k<4;k++){R2(mc,x+9,y+5+k*7,14,3,'#aeb4ba');R2(mc,x+9,y+7+k*7,14,1,'#4c5157');if(k%2===0)R2(mc,x+13,y+5+k*7,3,2,'#b06a32')}}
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
 if(inCave){if(t===43){M[ty][tx]=82;paintGround(tx,ty);M[ty][tx]=43}else paintGround(tx,ty);paintObject(tx,ty);return}
 if(t===90||t===91||t===92||t===93){const soil=groundSoil(tx,ty);R2(mc,tx*T,ty*T,T,T,(typeof inTestZone!=='undefined'&&inTestZone)?'#7a7a7e':soil==='sand'?'#d9c27a':soil==='swamp'?'#3a3a2e':'#4a5a34');if(typeof floorUnder!=='undefined'&&floorUnder[tx+','+ty])drawFloorPiece(tx,ty,floorUnder[tx+','+ty]);const x=tx*T,y=ty*T;const wr=wallRot[tx+','+ty]||0;const prof=wr===1||wr===2||wr===4;if(t===90&&prof){const isP=(a,b)=>M[b]&&M[b][a]===90&&[1,2,4].includes(wallRot[a+','+b]);R2(mc,x,y,32,32,'#80572c');const B=5;if(!isP(tx,ty-1))R2(mc,x,y,32,B,'#9b6b35');if(!isP(tx,ty+1))R2(mc,x,y+32-B,32,B,'#9b6b35');if(!isP(tx-1,ty))R2(mc,x,y,B,32,'#9b6b35');if(!isP(tx+1,ty))R2(mc,x+32-B,y,B,32,'#9b6b35')}else if(t===90){R2(mc,x,y,32,12,'#80572c');R2(mc,x,y,32,4,'#9b6b35');R2(mc,x,y+10,32,2,'#9b6b35');R2(mc,x,y+12,32,20,'#6b4423');R2(mc,x+4,y+14,5,16,'#a8763a');R2(mc,x+11,y+14,5,16,'#8a5f30');R2(mc,x+18,y+14,5,16,'#a8763a');R2(mc,x+25,y+14,4,16,'#8a5f30');R2(mc,x,y+20,32,3,'#4a2f14');R2(mc,x,y+29,32,3,'#4a2f14');const lfF=M[ty][tx-1]===90&&!wallRot[(tx-1)+','+ty],rtF=M[ty][tx+1]===90&&!wallRot[(tx+1)+','+ty];if(!lfF)R2(mc,x,y,4,12,'#9b6b35');if(!rtF)R2(mc,x+28,y,4,12,'#9b6b35');if(typeof bloodStains!=='undefined'&&bloodStains.wall[tx+','+ty])for(const p of stainSplatter(tx,ty))R2(mc,x+p[0],y+10+p[1],p[2],p[3],'#7a0e1c')}else if(t===91){R2(mc,x+2,y+24,28,4,'#6b4423');R2(mc,x+4,y+20,20,4,'#8a5f30');R2(mc,x+7,y+16,13,4,'#a8763a');R2(mc,x+3,y+27,6,3,'#4a2f14');R2(mc,x+23,y+27,6,3,'#4a2f14')}return}
 if(t===19||t===20)return;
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
   if(clipped)mc.clip();
   paintGround(tx,ty);mc.restore();paintObject(tx,ty);
   return}
  if(t===37||t===39){/* río y su cascada: recortados a la forma suave del río */
   mc.save();mc.beginPath();riverPoly(mc,0);mc.clip();
   if(Math.hypot(dx,dy)>=islandR(Math.atan2(dy,dx))-sandW(Math.atan2(dy,dx))-24){mc.beginPath();coastPath(mc,18);mc.clip()}
   paintGround(tx,ty);mc.restore();paintObject(tx,ty);
   return}
  if(t===38&&(M[ty][tx-1]===37||M[ty][tx+1]===37||(M[ty-1]&&M[ty-1][tx]===37)||(M[ty+1]&&M[ty+1][tx]===37)||(M[ty-1]&&M[ty-1][tx]===39)||(M[ty+1]&&M[ty+1][tx]===39))){
   mc.save();mc.beginPath();riverPoly(mc,RIVER_BANK_W);mc.clip();paintGround(tx,ty);mc.restore();paintObject(tx,ty);
   return}
  if(t===38&&(M[ty][tx-1]===43||M[ty][tx+1]===43||(M[ty-1]&&M[ty-1][tx]===43)||(M[ty+1]&&M[ty+1][tx]===43))){
   mc.save();mc.beginPath();lakePath(mc,0);if(streamRows.length)streamPoly(mc,0);mc.clip();paintGround(tx,ty);mc.restore();paintObject(tx,ty);
   return}
 if(Math.hypot(dx,dy)>=islandR(Math.atan2(dy,dx))-sandW(Math.atan2(dy,dx))-24){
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
   if(lkN)lakePath(mc,LAKE_SAND_W);
   mc.clip('evenodd');
   if(stN){mc.beginPath();mc.rect(tx*T-32,ty*T-32,T+64,T+64);streamPoly(mc,STREAM_SAND_W);mc.clip('evenodd')}
   if(rvN){mc.beginPath();mc.rect(tx*T-32,ty*T-32,T+64,T+64);riverPoly(mc,RIVER_BANK_W);mc.clip('evenodd')}
   for(const p of plN){mc.beginPath();mc.rect(tx*T-32,ty*T-32,T+64,T+64);poolPath(mc,p,POOL_MUD_W);mc.clip('evenodd')}};
  mc.save();cutWater();paintGround(tx,ty);mc.restore();
  if(t===28||t===29)paintObject(tx,ty);
  else{mc.save();cutWater();paintObject(tx,ty);mc.restore()}
  return}
 if(Math.hypot(dx,dy)>=islandR(Math.atan2(dy,dx))-sandW(Math.atan2(dy,dx))-110){
  /* recorte a la forma suave desde 3 tiles antes: sin escalones de
     tile metidos en la arena (orden 2026-12-12, costa orgánica) */
  mc.save();sandPath(mc,1);mc.clip();paintGround(tx,ty);mc.restore();
  /* Faro y naufragio: el objeto se dibuja SIN recorte de costa, porque
     la torre (68 px) y el mástil sobresalen del tile y el recorte los
     cortaría; el suelo ya quedó recortado a la forma de la isla. */
  if(t===28||t===29)paintObject(tx,ty);
  else{mc.save();coastPath(mc,18);mc.clip();paintObject(tx,ty);mc.restore()}
 }else{paintGround(tx,ty);paintObject(tx,ty)}
}
/* El mapa se pinta por trozos en buildMap() (isla procedural) y perezosamente
   al acercarse la cámara. */
/* Repinta una baldosa suelta (barril/caja destruido o repuesto): en el mapa
   por trozos basta con invalidar los trozos afectados; se repintan
   perezosamente en el próximo cuadro. El mar (19) y la arena (20) no se
   pintan por tiles, así que no invalidan nada. */
function paintTile(tx,ty){if(M[ty]&&M[ty][tx]!==19&&M[ty][tx]!==20)invalidateTileChunks(tx,ty)}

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
function caveNoise(x,y,s){const n=Math.sin(x*127.1+y*311.7+s*74.7)*43758.5453;return n-Math.floor(n)}
function caveVNoise(x,y,s){const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);const a=caveNoise(xi,yi,s),b=caveNoise(xi+1,yi,s),c=caveNoise(xi,yi+1,s),d=caveNoise(xi+1,yi+1,s);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v}
function caveFbm(x,y,s){return 0.55*caveVNoise(x,y,s)+0.3*caveVNoise(x*2.1,y*2.1,s+9)+0.15*caveVNoise(x*4.3,y*4.3,s+27)}
function buildCaveMap(cave,floor){
 floor=floor||1;
 const [W,H]=cave.guaranteed?[[90,65],[200,140],[340,230]][floor-1]:CAVE_SIZES[cave.size-1];
 const rng=caveRng((mapSeed^Math.imul(cave.idx+1,2654435761)^Math.imul(cave.type+7,97)^Math.imul(floor,40503))>>>0);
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
 if(cave.off&&!cave.guaranteed)b2=[Math.max(6,Math.min(W-7,b1[0]+cave.off[0])),Math.max(8,Math.min(H-8,b1[1]+cave.off[1]))];
 const stampChamber=(bx,by)=>{for(let y=by-1;y<=by+5;y++)for(let x=bx-4;x<=bx+4;x++)if(x>0&&y>0&&x<W-1&&y<H-1&&Math.hypot(x-bx,(y-by-2)*1.2)<5)g[y][x]=82};
 stampChamber(b1[0],b1[1]);if(b2)stampChamber(b2[0],b2[1]);
 placeLadder(b1[0],b1[1]);if(b2)placeLadder(b2[0],b2[1]);
 const bfs=()=>{const dist=new Map(),q=[[b1[0],b1[1]+2]];dist.set(q[0][0]+','+q[0][1],0);for(let qi=0;qi<q.length;qi++){const [x,y]=q[qi],d=dist.get(x+','+y);for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const xx=x+dx,yy=y+dy,k=xx+','+yy;if(!g[yy]||g[yy][xx]!==82||dist.has(k))continue;dist.set(k,d+1);q.push([xx,yy])}}return dist};
 let dist=bfs();
 if(!dist.size||(b2&&!dist.has(b2[0]+','+b2[1]))){const nf=nearFloor(b1[0],b1[1]+6);tunnel(b1[0],b1[1]+2,nf[0],nf[1],1,0.3);if(b2)tunnel(b1[0],b1[1]+2,b2[0],b2[1]+2,1,0.3);placeLadder(b1[0],b1[1]);if(b2)placeLadder(b2[0],b2[1]);dist=bfs()}
 /* Río subterráneo de verdad (agua 43, no transitable) en algunas
    cuevas: serpentea con ancho variable según ruido, sin tocar las
    bases de escalera. Si corta el paso entre escaleras, se deja un
    vado de suelo cruzándolo para no bloquear la cueva. */
 /* Ríos subterráneos retirados por orden de Stiven (2026-12-05):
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
 /* Minas por rareza (2026-12-05): la mayoría de cuevas tiene minas.
    Grupos que a veces comparten cueva y a veces no: A cobre/carbón/hierro,
    B plata/acero/oro, C cristal/obsidiana (muy pocas cuevas, pocas minas).
    El diamante no tiene mina propia: sale muy raro de la de obsidiana. */
 const mines=[];let mineTier=0;
 {const th=cave.theme||0;let wA=.62,wB=.24,wC=.06;
  if(th===3){wC=.12;wB=.20}else if(th===4||th===2){wC=.10;wB=.22}
  const roll=rng();
  if(roll<wA)mineTier=1;else if(roll<wA+wB)mineTier=2;else if(roll<wA+wB+wC)mineTier=3;
  if(mineTier){
   const GROUPS={1:['cobre','carbon','hierro'],2:['plata','acero','oro'],3:['cristal','obsidiana']};
   let types=GROUPS[mineTier].slice();
   const share=mineTier===1?0.55:mineTier===2?0.45:0.4;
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
 if(cave.guarantee&&!mines.some(m=>m.type===cave.guarantee)){if(mines.length){const t0=mines[0].type;for(const m of mines)if(m.type===t0)m.type=cave.guarantee}else{const cm2=[];for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){if(g[y][x]!==82)continue;let wl=false;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]])if(g[y+dy]&&g[y+dy][x+dx]===83)wl=true;if(wl)cm2.push([x,y])}if(cm2.length){cm2.sort((a,b)=>Math.hypot(a[0]-cm2[0][0],a[1]-cm2[0][1])-Math.hypot(b[0]-cm2[0][0],b[1]-cm2[0][1]));let nG=0;for(const [mx,my] of cm2){if(nG>=3)break;if(mines.some(m=>m.tx===mx&&m.ty===my))continue;mines.push({tx:mx,ty:my,x:mx*T+16,y:my*T+20,type:cave.guarantee,hits:4,res:mineCyclesFor(cave.guarantee)});nG++}}}}
 const gather=[];{const nP=4+((rng()*7)|0),nA=rng()<0.6?2+((rng()*4)|0):0,nC=rng()<0.5?1+((rng()*3)|0):0,nY=rng()<0.85?2+((rng()*4)|0):0; /* yesca también en cuevas (2026-12-12) */const sp2=[];for(let y=2;y<H-2;y++)for(let x=2;x<W-2;x++){if(g[y][x]!==82)continue;const d1=dist.get(x+','+y);if(d1===undefined||d1<8)continue;sp2.push([x,y])}sp2.sort(()=>rng()-.5);const put=(kind,n)=>{for(const [x,y] of sp2){if(gather.filter(gg=>gg.kind===kind).length>=n)break;if(gather.some(gg=>Math.hypot(gg.tx-x,gg.ty-y)<4))continue;gather.push({kind,tx:x,ty:y,x:x*T+16,y:y*T+20})}};put('piedra',nP);put('arena',nA);put('arcilla',nC);put('yesca',nY)}
 const cand=[];for(const [k,d] of dist){if(d<20)continue;const [x,y]=k.split(',').map(Number);if(g[y][x]!==82)continue;let open=true;for(let j=-1;j<=1&&open;j++)for(let i=-1;i<=1;i++)if(!g[y+j]||g[y+j][x+i]!==82)open=false;if(open)cand.push([x,y,d])}
 cand.sort((p,q)=>q[2]-p[2]);const spots=[];
 /* Minerales muy raros = más enemigos cuidándolos, sin abusar: +2 en
    cuevas del grupo B y +3 en las del C, con guardianes cerca de las minas. */
 const bonusZ=mineTier===3?3:mineTier===2?2:0;const maxZ=6+cave.size*3+bonusZ;
 if(bonusZ){const rareMines=mines.filter(m=>mineTier>=2);const guards=cand.filter(c=>rareMines.some(m=>Math.hypot(m.tx-c[0],m.ty-c[1])<=12));for(const c of guards){if(spots.length>=bonusZ)break;if(spots.every(s=>Math.hypot(s[0]-c[0],s[1]-c[1])>=10))spots.push([c[0],c[1]])}}
 for(const c of cand){if(spots.length>=maxZ)break;if(spots.every(s=>Math.hypot(s[0]-c[0],s[1]-c[1])>=16))spots.push([c[0],c[1]])}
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
 /* Escalera de bajada al piso siguiente: lo mas lejos posible de la de
    llegada (BFS), para obligar a explorar el piso. */
 let down=null,downDist=0;
 if(cave.guaranteed&&floor<3){
  let bd=-1;
  for(const[k,d]of dist){if(d<40)continue;const[x,y]=k.split(',').map(Number);
   if(x<6||y<6||x>=W-6||y>=H-6)continue;
   if(mines.some(m=>Math.hypot(m.tx-x,m.ty-y)<4))continue;
   if(caveChests.some(c=>Math.hypot(c.tx-x,c.ty-y)<4))continue;
   if(d>bd){bd=d;down=[x,y];}}
  if(down){stampChamber(down[0],down[1]);
   for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)g[down[1]+j][down[0]+i]=82;
   g[down[1]][down[0]]=98;downDist=bd;}
 }
 return{g,b1,b2,down,downDist,floor,W,H,spots,river,mines,mineTier,chests:caveChests,gather,torches:torches.map(([x,y])=>({x:x*T+16,y:(y-1)*T+7,ph:rng()*6.283}))};
}
/* Río subterráneo continuo: la misma forma procedural genera las
   baldosas 43 para la lógica y se dibuja entera con bordes suaves. */
function caveRiverAt(x,y){if(!inCave||!curCaveRiver)return false;const tx=Math.floor(x/T),ty=Math.floor(y/T);const t=M[ty]&&M[ty][tx];if(t!==43&&t!==82&&t!==88)return false;if(curCaveRiver.ford&&curCaveRiver.ford.has(tx+','+ty))return false;const pts=curCaveRiver.pts;for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],vx=b[0]-a[0],vy=b[1]-a[1],wx=x-a[0],wy=y-a[1];const c2=vx*vx+vy*vy;const tt=c2?Math.max(0,Math.min(1,(wx*vx+wy*vy)/c2)):0;const dx=x-(a[0]+vx*tt),dy=y-(a[1]+vy*tt);if(Math.hypot(dx,dy)<a[2]+(b[2]-a[2])*tt)return true}return false}
function paintCaveRiver(x0,y0,x1,y1){if(!curCaveRiver)return;const pts=curCaveRiver.pts;
 /* Diseño elegido por Stiven: azul cueva oscuro y turquesa claro; el mismo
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
function caveCacheKey(c,f){return c.guaranteed?c.idx+':'+(f||1):c.idx}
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
  let cx2,cy2,match=false;
  if(cave.guaranteed){match=p[0]===cave.idx+':'+floor;cx2=+p[1];cy2=+p[2]}
  else{match=+p[0]===cave.idx;cx2=+p[1];cy2=+p[2]}
  if(match&&M[cy2]){if(chestState[k]&&chestState[k].open&&M[cy2][cx2]===86)M[cy2][cx2]=87;
   if(chestState[k]==='key'&&M[cy2][cx2]===88)M[cy2][cx2]=82}}
 curChests=built.chests||[];curChestMap={};for(const c of curChests)curChestMap[c.tx+','+c.ty]=c;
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
 const _sk=cave.guaranteed?cave.idx+':'+floor:cave.idx;
 const _st=caveState[_sk]||(caveState[_sk]=caveZombieSpots.map(()=>({alive:Math.random()<0.7,at:0})));
 caveZombieSpots.forEach((sp0,si)=>{const st2=_st[si];if(!st2||(!st2.alive&&st2.at>_now))return;st2.alive=true;const sp=caveFloor(sp0[0],sp0[1]);const c=ZT[0];Z.push({x:sp[0]*T+16,y:sp[1]*T+16,t:0,hp:c.hp*DIFF[diff].hp,sp:rr(c.sp[0],c.sp[1]),ph:rnd()*6,at:0,kx:0,ky:0,f:0,dir:2,side:1,g:rr(2,8),lc:99,lg:0,slow:0,sc:0,dm:{arm:0,leg:0,head:0},lastW:0,variante:1+Math.floor(rnd()*6),caveSpot:si})});
 Wx=[];setRainSound();setCaveAmbience();
 toast(cave.guaranteed?('MINA — PISO '+floor+' DE 3'):'SUBTERRÁNEO — sal por la escalera');
}
function enterCave(caveIdx,which,nearMine){
 if(typeof gameMode!=='undefined'&&gameMode!=='supervivencia')return;
 if(inCave||caveFading)return;
 const cave=CAVES[caveIdx];if(!cave)return;
 caveTransition(()=>{
  surfaceState={M,MW,MH,BM,px:P.x,py:P.y,z:Z};
  curCave=cave;
  const built0=buildCaveMap(cave,1);caveCache[caveCacheKey(cave,1)]=built0;
  const cs=which===2&&built0.b2?[built0.b2[0],built0.b2[1]+2]:[built0.b1[0],built0.b1[1]+2];
  applyCaveFloor(1,cs,nearMine);if(typeof clearMiningState==='function')clearMiningState();
 });
}
function descendCave(){
 if(!inCave||caveFading||!curCave||!curCave.guaranteed||curFloor>=3)return;
 caveTransition(()=>{applyCaveFloor(curFloor+1,null,null)});
}
function ascendCave(){
 if(!inCave||caveFading||!curCave||!curCave.guaranteed||curFloor<=1)return;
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
 applyCaveFloor(Math.max(1,Math.min(3,floor||1)),[Math.floor(px/T),Math.floor(py/T)],null);
 if(typeof clearMiningState==='function')clearMiningState();
 P.x=px;P.y=py;camX=P.x-VW/2;camY=P.y-VH/2;
 return true;
}
function caveZombieDown(z){if(typeof inBunker!=='undefined'&&inBunker&&z.bunkerSpot!==undefined){bunkerState.zombies[z.bunkerSpot]=1;return}if(!inCave||!curCave||z.caveSpot===undefined)return;const st=caveState[curCave.guaranteed?curCave.idx+':'+curFloor:curCave.idx];if(!st||!st[z.caveSpot])return;st[z.caveSpot].alive=false;st[z.caveSpot].at=(typeof survDay!=='undefined'?survDay:1)*1440+gameMin+360+Math.random()*3960}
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

/* ---------- ZONA DE PRUEBAS (orden de Stiven 2026-12-08) ----------
   Habitación externa grande de solo hierba, sin hierbitas crecidas, siempre
   de día y despejado. Se entra con un botón nuevo del teletransporte DIOS y
   se construye fresca en cada entrada (minas, árboles y zombis nuevos).
   Contenido: fila con los 8 tipos de mina picables, las 16 especies de árbol
   en dos filas duplicadas, y 3 zombis de cada tipo menos el jefe encerrados
   en un cuadrado de muros sin puerta (deambulan sin perseguir hasta que el
   jugador entra; cartel fuera para entrar con E y dentro para salir).
   Varios carteles devuelven con E al refugio (posición al entrar). */
let inTestZone=false,testReturn=null,testSigns=[],testPen=null,testTreeSpecies={},testSavedTree=null,testSavedPk=null,testSavedPlaced=null,testFallSeq=0;
const TEST_TREE_SPECIES=['roble','jacaranda','alamo','abedul','pino','cipres','sauce','manglar','palmera','datilera','platano','bambu','ceiba','caoba','mezquite','saguaro'];
const TEST_MINE_TYPES=['cobre','carbon','hierro','plata','acero','oro','cristal','obsidiana'];
const TEST_TREE_TILE={palmera:21,datilera:21,pino:23,bambu:31,saguaro:33,platano:30,manglar:42,cipres:42,sauce:42};
function buildTestZone(){
 const W=110,H=44,g=[],bm=new Uint8Array(W*H);
 for(let y=0;y<H;y++){g.push(new Array(W).fill(95))} /* suelo todo gris: baldosa de cemento (95), sin hierba (orden 2026-12-08) */
 for(let x=0;x<W;x++){g[0][x]=90;g[H-1][x]=90}
 for(let y=0;y<H;y++){g[y][0]=90;g[y][W-1]=90}
 testTreeSpecies={};
 for(let row=0;row<2;row++)for(let i=0;i<16;i++){const sp=TEST_TREE_SPECIES[i],tx=6+i*4,ty=row?17:10;
  g[ty][tx]=TEST_TREE_TILE[sp]||22;testTreeSpecies[tx+','+ty]=sp}
 const mines=TEST_MINE_TYPES.map((type,i)=>{const tx=8+i*5,ty=25;
  return{tx,ty,x:tx*T+16,y:ty*T+20,type,hits:3,res:mineCyclesFor(type),key:'tz:'+tx+','+ty}});
 testPen={x0:76,y0:6,x1:105,y1:37};
 for(let x=testPen.x0;x<=testPen.x1;x++){g[testPen.y0][x]=90;g[testPen.y1][x]=90}
 for(let y=testPen.y0;y<=testPen.y1;y++){g[y][testPen.x0]=90;g[y][testPen.x1]=90}
 testSigns=[{tx:4,ty:4,kind:'home',label:'REFUGIO'},{tx:36,ty:4,kind:'home',label:'REFUGIO'},
  {tx:68,ty:4,kind:'home',label:'REFUGIO'},{tx:4,ty:40,kind:'home',label:'REFUGIO'},
  {tx:68,ty:40,kind:'home',label:'REFUGIO'},{tx:73,ty:21,kind:'enter',label:'ENTRAR'},
  {tx:79,ty:21,kind:'exit',label:'SALIR'}];
 return{M:g,MW:W,MH:H,BM:bm,mines};
}
function testPlayerInPen(){if(!inTestZone||!testPen||!P)return false;
 const tx=Math.floor(P.x/T),ty=Math.floor(P.y/T);
 return tx>testPen.x0&&tx<testPen.x1&&ty>testPen.y0&&ty<testPen.y1}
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
    colocar cualquier objeto (mesa, cama, lavabo, antorchas...) sin que
    se filtren al mundo al salir; la zona se regenera fresca. */
 testSavedPlaced={beds:placedBeds.slice(),lavabos:placedLavabos.slice(),mesas:placedWorkbenches.slice(),torches:placedTorches.slice(),
  floorVar:Object.assign({},floorVar),floorBase:Object.assign({},floorBase),floorUnder:Object.assign({},floorUnder),
  wallRot:Object.assign({},wallRot),wallHp:Object.assign({},wallHp),wallMax:Object.assign({},wallMax),wallOff:Object.assign({},wallOff)};
 placedBeds.length=0;placedLavabos.length=0;placedWorkbenches.length=0;placedTorches.length=0;
 testFallSeq=0; /* las 3 caídas rotan 1,2,3 dentro para probarlas */
 M=built.M;MW=built.MW;MH=built.MH;BM=built.BM;
 inTestZone=true;curMines=built.mines;curGather=[];curChests=[];curChestMap={};
 Bu=[];Sp=[];Bo=[];Pk=[];logPiles=[];leafGround=[];
 if(typeof constructMode!=='undefined'&&constructMode&&typeof exitConstructMode==='function')exitConstructMode();
 buildMode=false;doorMode=false;floorMode=null;
 weather='sunny';wxManual=true;wxManualDay=wxDayIndex();Wx=[];setRainSound();
 Z=[];
 const types=[0,1,2,4,6,3];
 types.forEach((t,ti)=>{for(let n=0;n<3;n++){const i=ti*3+n,c=ZT[t];
  Z.push({x:(82+(i%6)*4)*T+16,y:(12+Math.floor(i/6)*8)*T+16,t,hp:c.hp*DIFF[diff].hp,
   sp:rr(c.sp[0],c.sp[1]),ph:rnd()*6,at:0,kx:0,ky:0,f:0,dir:2,side:1,g:rr(2,8),lc:99,lg:0,
   slow:0,sc:0,dm:{arm:0,leg:0,head:0},lastW:0,variante:t===5?0:n+1,test:true,wT:rr(0,3),wA:rnd()*6.283})}});
 P.x=6*T+16;P.y=30*T+16;camX=P.x-VW/2;camY=P.y-VH/2;
 chunkCache.clear();toast('ZONA DE PRUEBAS · carteles E para volver al refugio');
}
function exitTestZone(){
 if(!inTestZone||!surfaceState)return;
 for(const k in testTreeSpecies){delete treeState[k];delete fruitHarvested[k];delete fruitShake[k];
  const sv=testSavedTree&&testSavedTree[k];
  if(sv){if(sv.st)treeState[k]=sv.st;if(sv.fr!==undefined)fruitHarvested[k]=sv.fr;if(sv.sh)fruitShake[k]=sv.sh}}
 for(const k in mineState)if(k.startsWith('tz:'))delete mineState[k];
 M=surfaceState.M;MW=surfaceState.MW;MH=surfaceState.MH;BM=surfaceState.BM;
 Z=surfaceState.z;Pk=testSavedPk?testSavedPk.pk:[];logPiles=testSavedPk?testSavedPk.logs:[];
 leafGround=testSavedPk?testSavedPk.leaf:[];
 if(testSavedPlaced){placedBeds.length=0;placedBeds.push(...testSavedPlaced.beds);
  placedLavabos.length=0;placedLavabos.push(...testSavedPlaced.lavabos);
  placedWorkbenches.length=0;placedWorkbenches.push(...testSavedPlaced.mesas);
  placedTorches.length=0;placedTorches.push(...testSavedPlaced.torches);
  floorVar=testSavedPlaced.floorVar;floorBase=testSavedPlaced.floorBase;floorUnder=testSavedPlaced.floorUnder;
  wallRot=testSavedPlaced.wallRot;wallHp=testSavedPlaced.wallHp;wallMax=testSavedPlaced.wallMax;wallOff=testSavedPlaced.wallOff;
  testSavedPlaced=null}
 P.x=testReturn.x;P.y=testReturn.y;camX=P.x-VW/2;camY=P.y-VH/2;
 inTestZone=false;surfaceState=null;testReturn=null;testSigns=[];testPen=null;
 curMines=[];Bu=[];Sp=[];Bo=[];chunkCache.clear();
 if(typeof clearMiningState==='function')clearMiningState();
 wxManual=false;climateTick();toast('DE VUELTA EN TU REFUGIO');
}
function tryTestSign(){
 if(!inTestZone||!P)return false;
 let best=null,bd=1e9;
 for(const s of testSigns){const d=Math.hypot(P.x-(s.tx*T+16),P.y-(s.ty*T+16));if(d<bd){bd=d;best=s}}
 if(!best||bd>56)return false;
 if(best.kind==='home')exitTestZone();
 else if(best.kind==='enter'){P.x=83*T+16;P.y=21*T+16;sPickup()}
 else{P.x=71*T+16;P.y=21*T+16;sPickup()}
 return true;
}

/* ---------- BÚNKER PILOTO (2026-12-10, respuestas de Stiven) ----------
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
   if(bm===1||bm===5||bm===6)return -1;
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
    (orden Stiven 2026-12-10), camuflada entre hierba dentro de un
    patio cercado con valla alta gris de cuadritos. La salida de la
    cerca es una puerta de metal al este que solo abre con la llave
    del maletín de la armería; abierta queda para siempre. Si sales
    por la trampilla sin llave, vuelves por la misma trampilla. */
 const secret=[bx+5,by-10];
 /* La reja ARRANCA en el búnker (orden Stiven 2026-12-10): los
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
 /* Interior más pequeño y asimétrico (orden Stiven 2026-12-10):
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
 /* Luces (orden Stiven 2026-12-10: menos luces, hace falta linterna):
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
  R2(mc,x+8,y+13,17,11,'#e8ecf0');R2(mc,x+8,y+13,17,3,'#2a5a8a');R2(mc,x+10,y+18,8,2,'#8a9099');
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
  }else if(kind==='estante'){ /* más alta y ancha (orden Stiven: parecían de juguete) */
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
 /* (sin rejillas de ventilación en el techo: orden Stiven 2026-12-10) */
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
 /* Cartel de peligro: completo y legible, a la izquierda de la
    puerta sin que puerta ni techo lo tapen (arreglo 2026-12-10:
    antes el texto se salía del cartel y la puerta lo recortaba). */
 const sx=x+14,sy=fy+6;
 rr2(sx,sy,118,34,'#efe0bd');c.strokeStyle='#8a1f1f';c.lineWidth=2.5;c.strokeRect(sx+1.5,sy+1.5,115,31);
 c.fillStyle='#d9b13b';c.beginPath();c.moveTo(sx+16,sy+6);c.lineTo(sx+27,sy+26);c.lineTo(sx+5,sy+26);c.closePath();c.fill();
 c.strokeStyle='#26292e';c.lineWidth=1.5;c.stroke();
 c.fillStyle='#26292e';c.font='700 14px Oswald,sans-serif';c.textAlign='center';c.fillText('!',sx+16,sy+23);
 c.textAlign='left';c.fillStyle='#8a1f1f';c.font='700 17px Oswald,sans-serif';c.fillText('PELIGRO',sx+33,sy+18);
 c.fillStyle='#4a2f14';c.font='700 12px Oswald,sans-serif';c.fillText('ZONA MILITAR',sx+33,sy+31);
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
 const rng=caveRng((mapSeed^0x6d696e65)>>>0); /* 'mine' */
 const nZones=7+((rng()*6)|0); /* 7-12 */
 const types=[['cobre',4],['carbon',3],['hierro',2],['plata',1]];
 const pickType=()=>{let r=rng()*10;for(const[t,w]of types){r-=w;if(r<0)return t}return 'cobre'};
 const sx=((typeof initialSpawnTX==='number'&&initialSpawnTX!==null)?initialSpawnTX:(typeof spawnTX==='number'?spawnTX:MW/2))|0,
       sy=((typeof initialSpawnTY==='number'&&initialSpawnTY!==null)?initialSpawnTY:(typeof spawnTY==='number'?spawnTY:MH/2))|0;
 const centers=[];
 /* MINAS GARANTIZADAS EN SUPERFICIE (orden de Stiven 2026-12-13):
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
}
