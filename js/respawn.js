/* respawn.js — Respawn: tabla única por recurso y dificultad, reloj común y revisiones de minas, montoncitos y rebrote de árboles.
   Scripts clásicos con globales compartidas: cargar en el orden de index.html. */
/* RESPAWN — libro único de reglas de reaparición. Aquí viven la tabla completa por recurso y dificultad,
   el reloj común y las revisiones de minas, montoncitos y rebrote de
   árboles. La generación de nodos sigue en world.js, el dibujo en
   renderer.js, las acciones de recoger/picar/talar en sus sistemas y
   el guardado en save.js con los MISMOS campos de siempre
   (gatherTaken, mineState.at, fruitHarvested, resinHarvested y
   treeState.regrowAtGameMin): son horas de juego absolutas, así las
   partidas viejas conservan sus cuentas y cargar no reinicia nada.

   Todos los tiempos van en MINUTOS DE JUEGO: 12 h = 720, 1 día =
   1440, 2 días = 2880, 3 días = 4320. Un día de juego dura 18
   minutos reales (1 hora de juego = 45 segundos reales).
   La duración se fija en el momento de recoger/agotar/talar, con la
   dificultad de ese momento: cambiar la dificultad después no
   acorta ni alarga una cuenta ya empezada. */
const RESPAWN_MIN={
 minas:{
  cobre:{FACIL:360,NORMAL:720,DIFICIL:1440},
  carbon:{FACIL:360,NORMAL:720,DIFICIL:1440},
  hierro:{FACIL:1440,NORMAL:1440,DIFICIL:2880},
  plata:{FACIL:1440,NORMAL:1440,DIFICIL:2880},
  acero:{FACIL:720,NORMAL:1440,DIFICIL:2880},
  oro:{FACIL:1440,NORMAL:2880,DIFICIL:4320},
  cristal:{FACIL:1440,NORMAL:2880,DIFICIL:4320},
  obsidiana:{FACIL:2880,NORMAL:4320,DIFICIL:4320}},
 superficie:{
  piedra:{FACIL:720,NORMAL:720,DIFICIL:720},
  marmol:{FACIL:720,NORMAL:720,DIFICIL:720},
  arena:{FACIL:720,NORMAL:720,DIFICIL:1440},
  arcilla:{FACIL:720,NORMAL:720,DIFICIL:1440},
  cemento:{FACIL:1440,NORMAL:1440,DIFICIL:1440},
  yesca:{FACIL:1440,NORMAL:1440,DIFICIL:1440},
  fibra:{FACIL:1440,NORMAL:1440,DIFICIL:1440},
  paloMadera:{FACIL:1440,NORMAL:1440,DIFICIL:1440},baya:{FACIL:1440,NORMAL:1440,DIFICIL:1440},hongo:{FACIL:1440,NORMAL:1440,DIFICIL:1440},miel:{FACIL:2880,NORMAL:2880,DIFICIL:2880},huevo:{FACIL:2880,NORMAL:2880,DIFICIL:2880},ave:{FACIL:1440,NORMAL:1440,DIFICIL:1440},broteBambu:{FACIL:1440,NORMAL:1440,DIFICIL:1440},frutoCactus:{FACIL:1440,NORMAL:1440,DIFICIL:1440},cangrejo:{FACIL:1440,NORMAL:1440,DIFICIL:1440},pescadoMar:{FACIL:1440,NORMAL:1440,DIFICIL:1440},pescadoDulce:{FACIL:1440,NORMAL:1440,DIFICIL:1440},lechuga:{FACIL:1440,NORMAL:1440,DIFICIL:1440},tomate:{FACIL:1440,NORMAL:1440,DIFICIL:1440},zanahoria:{FACIL:1440,NORMAL:1440,DIFICIL:1440},hongoTronco:{FACIL:1440,NORMAL:1440,DIFICIL:1440},hongoAzul:{FACIL:1440,NORMAL:1440,DIFICIL:1440},hongoCoral:{FACIL:1440,NORMAL:1440,DIFICIL:1440},hongoVelo:{FACIL:1440,NORMAL:1440,DIFICIL:1440},arbustoBaya:{FACIL:1440,NORMAL:1440,DIFICIL:1440},cajaComida:{FACIL:2880,NORMAL:2880,DIFICIL:2880},cajaPescados:{FACIL:2880,NORMAL:2880,DIFICIL:2880},cangrejoMuerto:{FACIL:1440,NORMAL:1440,DIFICIL:1440}}, /* hongos nuevos como el silvestre; arbusto como fruto; cajas como contenedor renovable (2 días, como miel/huevo); cangrejo muerto como cangrejo */
 cueva:{
  piedra:{FACIL:720,NORMAL:720,DIFICIL:1440},
  arena:{FACIL:720,NORMAL:1440,DIFICIL:1440},
  arcilla:{FACIL:1440,NORMAL:720,DIFICIL:720},
  yesca:{FACIL:720,NORMAL:1440,DIFICIL:1440}},
 fruta:{
  cereza:{FACIL:1440,NORMAL:1440,DIFICIL:1440},
  manzana:{FACIL:1440,NORMAL:1440,DIFICIL:1440},
  pera:{FACIL:1440,NORMAL:1440,DIFICIL:1440},
  limon:{FACIL:1440,NORMAL:1440,DIFICIL:1440},
  platano:{FACIL:1440,NORMAL:1440,DIFICIL:1440},
  naranja:{FACIL:1440,NORMAL:1440,DIFICIL:1440},
  mango:{FACIL:1440,NORMAL:1440,DIFICIL:1440},
  coco:{FACIL:2880,NORMAL:1440,DIFICIL:1440},
  frutaLunar:{FACIL:1440,NORMAL:1440,DIFICIL:1440},
  resina:{FACIL:1440,NORMAL:1440,DIFICIL:1440}},
 arboles:{
  resina:{FACIL:1440,NORMAL:1440,DIFICIL:2880},
  resto:{FACIL:1440,NORMAL:1440,DIFICIL:2880}}};

/* Reloj común: minutos de juego absolutos desde el día 1 a las 00:00.
   Es el mismo reloj que ya usaban fruta/resina (fruitTotalMin). */
function respawnNowMin(){
 return (typeof survDay!=='undefined'?(survDay-1)*1440:0)+
        (typeof gameMin!=='undefined'?gameMin:0)}
function respawnDiffKey(d){
 const k=d||(typeof diff!=='undefined'?diff:'NORMAL');
 return (k==='FACIL'||k==='DIFICIL')?k:'NORMAL'}
/* Minutos que tarda un recurso según la tabla y la dificultad.
   Si un recurso no está en la tabla (no debería pasar), 1 día. */
function respawnMinutes(grupo,clave,d){
 const g=RESPAWN_MIN[grupo],t=g&&g[clave];
 if(!t)return 1440;
 return t[respawnDiffKey(d)]||t.NORMAL}
/* Hora de juego absoluta en la que debe volver el recurso. */
function respawnAt(grupo,clave){return respawnNowMin()+respawnMinutes(grupo,clave)}
/* ¿Ya llegó la hora guardada? Sin hora (0/undefined) = listo. */
function respawnReadyAt(at){return !at||respawnNowMin()>=at}

/* ---------- Montoncitos (superficie y cueva) ---------- */
/* Apunta la vuelta de un montoncito en gatherTaken (mismo campo de
   guardado de siempre). grupo: 'superficie' o 'cueva'. */
function respawnScheduleGather(key,grupo,kind){
 gatherTaken[key]=respawnAt(grupo,kind);
 return gatherTaken[key]}
/* ¿Sigue esperando su hora? Para E, ayuda y dibujo de cueva. */
function respawnGatherPending(key){
 const at=gatherTaken[key];
 return !!at&&respawnNowMin()<at}
/* Revisión de superficie: cumplido el tiempo, solo se vuelve a ver
   con el jugador a 460 px o más, nunca reaparece en su cara; si está
   cerca, espera. Al volver se borra la cuenta. */
function respawnSurfaceGatherReady(n,k){
 const at=gatherTaken[k];
 if(!at)return true;
 if(respawnNowMin()<at)return false;
 /* Dentro de mi base cerrada nada reaparece: espero sin borrar la cuenta; si abro la base, vuelve cuando este lejos. */
 if(typeof insidePlayerBase==='function'&&insidePlayerBase(n.tx,n.ty))return false;
 if(P&&Math.hypot(P.x-n.x,P.y-n.y)<460)return false;
 delete gatherTaken[k];
 return true}
/* Revisión de cueva: sin condición de distancia; al cumplirse la
   hora vuelve y se borra la cuenta. */
function respawnCaveGatherReady(k){
 if(respawnGatherPending(k))return false;
 if(gatherTaken[k])delete gatherTaken[k];
 return true}

/* ---------- Minas ---------- */
/* Al agotarse la reserva se apunta la hora de relleno según el tipo
   de mina y la dificultad (mineState.at, mismo campo de siempre). */
function respawnMineDeplete(m,st){
 st.at=respawnAt('minas',m.type);
 showSign('Mina agotada',m.x,m.y-8)}
/* Revisión de minas: cumplido el tiempo, la reserva se rellena solo
   con el jugador a más de 320 px; si está al lado, espera. */
function respawnMineTick(){
 if(!P)return;
 const now=respawnNowMin();
 const _list=(inCave||inTestZone)?(curMines||[]):
   ((typeof surfaceMines!=='undefined')?surfaceMines:[]);
 for(const m of _list){
  const st=mineState[mineKey(m)];
  if(!st||typeof st==='number'||!st.at)continue;
  if(now>=st.at&&Math.hypot(P.x-m.x,P.y-m.y)>320&&!(typeof insidePlayerBase==='function'&&insidePlayerBase(m.tx,m.ty))){ /* mina dentro de base cerrada no se rellena */
   st.r=mineCyclesFor(m.type);st.at=0}}}

/* ---------- Árboles talados ---------- */
/* Con resina (pino, ciprés, mezquite, álamo, abedul) o resto: en el
   formulario vigente ambos tardan lo mismo, pero quedan separados
   por si los diferencio después. */
function respawnTreeMinutes(tx,ty,st){
 const sp=(typeof treeSpeciesOfState==='function')
   ?treeSpeciesOfState(tx,ty,st)
   :(st&&st.tile===30?'platano':treeSpecies(st.tile,tx,ty));
 const conResina=typeof RESIN_SPECIES!=='undefined'&&!!RESIN_SPECIES[sp];
 return respawnMinutes('arboles',conResina?'resina':'resto')}
/* Apunta el rebrote al caer el árbol (o al cargar una partida vieja
   sin hora guardada). regrowAtGameMin manda; regrowAt (segundos
   reales de sesión) queda solo como espejo de compatibilidad. */
function respawnArmTree(tx,ty,st){
 const minutos=respawnTreeMinutes(tx,ty,st);
 st.regrowAtGameMin=respawnNowMin()+minutos;
 st.regrowAt=playT+minutos/(typeof DAY_RATE!=='undefined'?DAY_RATE:4/3);
 return minutos}
/* Revisión del rebrote: cumplido el tiempo, el árbol solo vuelve con
   el jugador lejos (>900 px, ~28 tiles) y el suelo libre: nunca
   brota en la cara ni encima de algo construido; si no se cumple,
   espera. La caída/animación sigue en treeTick (game.js). */
function respawnTreeTick(){
 if(typeof treeState==='undefined'||!P)return;
 const now=respawnNowMin();
 for(const k in treeState){
  const st=treeState[k];
  if(!st||!st.dead||st.falling)continue;
  const[tx,ty]=k.split(',').map(Number);
  if(!M[ty]||M[ty][tx]===undefined)continue;
  const due=(typeof st.regrowAtGameMin==='number')
    ?now>=st.regrowAtGameMin
    :(typeof playT!=='undefined'&&playT>=st.regrowAt);
  if(!due||typeof st.tile!=='number')continue;
  if(Math.hypot(P.x-(tx*T+16),P.y-(ty*T+30))>900&&!(typeof insidePlayerBase==='function'&&insidePlayerBase(tx,ty))&& /* arbol talado dentro de base cerrada no rebrota */
     [0,1,6,7,13,20,32,41,95].includes(M[ty][tx])){
   M[ty][tx]=st.tile;paintTile(tx,ty);delete treeState[k]}}}
