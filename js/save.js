/* save.js — Guardado manual (SAVE_KEY) y pantallas de guardado; usa la capa platform.js.
   Scripts clásicos con globales compartidas: cargar en el orden de index.html. */
/* ---------- GUARDADO MANUAL (v2026-11-22f) ---------- */
/* Una sola ranura en localStorage. Se guarda justo después de limpiar una
   oleada (antes de la tienda) y se carga desde el botón CONTINUAR del menú
   principal. La partida se restaura en el mismo punto donde se guardó: la
   tienda de la oleada siguiente. La barra rápida también se guarda: ahí
   viven los botiquines comprados y el orden de las ranuras. */
const SAVE_KEY='ultima_oleada_save';
function hasSave(){return storageGet(SAVE_KEY)!==null}
function readSave(){try{const s=storageGet(SAVE_KEY);if(s)return JSON.parse(s)}catch(e){}return null}
function saveGame(){try{if(!P)return false;const d={v:1,nextWave:wave+1,money:money,hp:P.hp,maxHp:P.st,own:P.own.slice(),mag:P.mag.slice(),res:P.res.slice(),arm:P.arm,ammoInf:P._ammoInf?1:0,lamp:P.lamp||0,lampOn:P.lampOn===0?0:1,mecheroOn:P.mecheroOn?1:0,boots:P.boots||0,ammoInf:P._ammoInf?1:0,upg:{dmg:P.upg.dmg.slice(),mag:P.upg.mag.slice(),rel:P.upg.rel.slice()},char:myChar,diff:diff,kills:kills,seed:mapSeed,biome:startBiomeKey,hotbar:hotbar.map(s=>s?{id:s.id,n:s.n,invIdx:s.invIdx}:null),decals:(typeof decals!=='undefined'?decals.slice(-800):[]),limbs:(typeof Limbs!=='undefined'?Limbs.filter(l=>l.landed).map(l=>({x:l.x,y:l.y,rot:l.rot,kind:l.kind,col:l.col,skin:l.skin,zt:l.zt,variante:l.variante})):[]),inv:inv.map(s=>s?{id:s.id,n:s.n}:null),godInv:(typeof godInv!=='undefined'?godInv:[]).map(s=>s?{id:s.id,n:s.n}:null),activeHand:activeHand,sel:sel,wi:P.wi,eqArmor:eqArmor,eqBoots:eqBoots,eqCasco:eqCasco,eqPechera:eqPechera,crates:(typeof crateState!=='undefined'?crateState:{})};const txt=JSON.stringify(d);storageSet(SAVE_KEY,txt);return storageGet(SAVE_KEY)===txt}catch(e){return false}}
/* La pantalla de guardado: el juego queda en pausa (el bucle no actualiza
   en este estado) y el panel opaco tapa el mapa, como el menú de pausa. */
function openSaveScreen(){st='save';$('shop').hidden=true;$('saveConfirm').hidden=true;$('save').hidden=false;syncGodBadge();$('wrap').focus()}
function openShopFromSave(){if(typeof hideGameTooltips==='function')hideGameTooltips();st='shop';$('save').hidden=true;$('saveConfirm').hidden=true;shMsgClear();renderShop();$('shop').hidden=false;$('wrap').focus();syncGodBadge()}
function goToMenuFromSave(){stopAllAU();st='menu';$('save').hidden=true;$('saveConfirm').hidden=true;$('shop').hidden=true;renderCharSel();renderRec();$('menu').hidden=false;setMenuMusic();syncGodBadge()}
function syncContinueBtn(){const b=$('btnContinue');if(b)b.hidden=!(hasSave()||anySurvSlot())}
$('btnSaveGame').onclick=()=>{openSurvSave('save','waveEnd')};
$('btnNoSave').onclick=()=>{openShopFromSave()};
$('btnSaveExit').onclick=()=>{$('save').hidden=true;$('saveConfirm').hidden=false};
$('btnConfirmExit').onclick=()=>{goToMenuFromSave()};
$('btnCancelExit').onclick=()=>{$('saveConfirm').hidden=true;$('save').hidden=false};
$('btnContinue').onclick=()=>{if(anySurvSlot())openSurvSave('load');else loadSave()};
/* Carga la partida: reconstruye la misma isla desde la semilla, restaura el
   estado guardado y abre la tienda (el mismo punto donde se guardó). La
   oleada que se muestra como limpia es la anterior a la guardada, así el
   botón SIGUIENTE OLEADA arranca justo la oleada siguiente. */
function loadSave(){if(typeof stopCineAudio==='function')stopCineAudio();const d=readSave();if(!d||!d.own)return false;
 myChar=charFromSave(d.char);PersonajePortero.fijar(myChar.sistema);saveChar();renderCharSel();
 newGame(d.seed,d.biome||'playa');toast('');
 P.hp=d.hp;P.st=d.maxHp;P.wi=d.wi;P.own=d.own.slice();P.mag=d.mag.slice();P.res=d.res.slice();P.arm=d.arm;P.lamp=d.lamp||0;P.lampOn=d.lampOn===0?0:1;P.boots=d.boots||0;P._ammoInf=!!d.ammoInf;
 P.upg={dmg:d.upg.dmg.slice(),mag:d.upg.mag.slice(),rel:d.upg.rel.slice()};
 P.ammo=P.mag[P.wi];
 money=d.money;kills=d.kills;bought=[];
 if(Array.isArray(d.inv)){inv=d.inv.map(s=>s?{id:s.id,n:s.n,u:s.u}:null);if(d.mag){P.mag=d.mag.slice();P.ammo=P.mag[P.wi]||0}if(typeof bloodStains!=='undefined')bloodStains=d.stains||{wall:{},floor:{}};if(typeof placedWorkbenches!=='undefined'){placedWorkbenches.length=0;placedWorkbenches.push(...(typeof saneWorkbenches==='function'?saneWorkbenches(d.mesas):(d.mesas||[])))} /* mesas saneadas al cargar: sin apiladas invisibles bloqueando */if(typeof nidosSuelo!=='undefined'){nidosSuelo.length=0;for(const nd of (d.nidosSuelo||[]))nidosSuelo.push(nd)}if(typeof placedKitchens!=='undefined'){placedKitchens.length=0;for(const k of (d.cocinas||[]))placedKitchens.push(k)}while(inv.length<INV_N)inv.push(null);hotbar=(d.hotbar||[]).slice(0,HB_N).map(s=>s?{id:s.id,n:s.n,invIdx:s.invIdx}:null);if(typeof decals!=='undefined'){decals.length=0;for(const dc of (d.decals||[]))decals.push(dc)}if(typeof Limbs!=='undefined'){Limbs.length=0;for(const l of (d.limbs||[]))Limbs.push({x:l.x,y:l.y,vx:0,vy:0,rot:l.rot||0,vr:0,kind:l.kind,col:l.col,skin:l.skin,zt:l.zt,variante:l.variante,t:1,landed:true})}while(hotbar.length<HB_N)hotbar.push(null);activeHand=(d.activeHand===0||d.activeHand===1)?d.activeHand:1}
 else{inv=Array(INV_N).fill(null);hotbar=Array(HB_N).fill(null);activeHand=1;const old=(d.hotbar||[]);for(const s of old){if(s&&s.id!=='fist')invAdd(s.id,s.n||1)}for(let wi=0;wi<4;wi++)if(d.own[wi])invAdd(HBW[wi]);if(d.arm)invAdd('arm');if(d.lamp)invAdd('lamp');if(d.boots)invAdd('boots');if(d.wi<4&&invHas(HBW[d.wi]))hotbar[1]={id:HBW[d.wi],n:1};if(d.lamp)hotbar[0]={id:'lamp',n:1};let qi=2;for(const s of old){if(s&&(s.id==='med'||s.id==='med2'||s.id==='coffee')&&qi<HB_N&&!hotbar.some(x=>x&&x.id===s.id))hotbar[qi++]={id:s.id,n:s.n||1}}}
 if(typeof restoreGodInv==='function')restoreGodInv(d);sel=(typeof d.sel==='number'&&d.sel>=0&&d.sel<HB_N)?Math.floor(d.sel):activeHand;eqArmor=(typeof d.eqArmor==='boolean')?d.eqArmor:invHas('arm');eqBoots=(typeof d.eqBoots==='boolean')?d.eqBoots:invHas('boots');eqCasco=(d.eqCasco&&ARMADURAS[d.eqCasco]&&ARMADURAS[d.eqCasco].tipo==='casco')?d.eqCasco:null;eqPechera=(d.eqPechera&&ARMADURAS[d.eqPechera]&&ARMADURAS[d.eqPechera].tipo==='pechera')?d.eqPechera:null;syncInv();
 wave=d.nextWave-1;
 setDiff(d.diff,true);
 if(typeof aranasLoad==='function')aranasLoad(d.aranas);if(typeof muroMundoLoad==='function')muroMundoLoad(d.murosMundo);if(typeof serpientesLoad==='function')serpientesLoad(d.serpientes);if(typeof ratasLoad==='function')ratasLoad(d.ratas);if(typeof escorpionesLoad==='function')escorpionesLoad(d.escorpiones);if(typeof palomasLoad==='function')palomasLoad(d.palomas);if(typeof crateState!=='undefined'){crateState=(d.crates&&typeof d.crates==='object')?d.crates:{};if(typeof applySurfaceCrates==='function'){applySurfaceCrates(4)}}
 st='shop';shMsgClear();renderShop();
 $('menu').hidden=$('dead').hidden=$('pause').hidden=$('controls').hidden=$('options').hidden=$('exit').hidden=$('help').hidden=true;
 $('save').hidden=$('saveConfirm').hidden=true;$('shop').hidden=false;$('wrap').focus();setMenuMusic();syncGodBadge();
 return true}

/* ---------- GUARDADO EN RANURAS (10 por modo, bancos independientes) ----------
   cada modo tiene SU PROPIO banco de 10 ranuras (5+5),
   nunca juntas ni compartidas: oleadas 0..9 y supervivencia 0..9, con claves
   distintas en localStorage. Antes había UN solo banco de 10 compartido y la
   pestaña solo filtraba: la ranura del otro modo aparecía bloqueada como
   "OCUPADA" dentro de la misma cuadrícula. Ahora cada pestaña lee solo su
   banco y no ve ni toca el del otro modo.
   MIGRACIÓN (sin perder guardados): las partidas viejas vivían en la clave
   compartida 'ultima_oleada_surv_save_<i>'. Al leer un banco, si su ranura
   nueva está vacía y la vieja existe y su d.mode es ese modo, se copia a la
   clave nueva y se borra la vieja. La copia solo la hace el banco dueño de
   ese modo, así que una partida vieja nunca aparece en los dos bancos. */
const SAVE_SLOTS=10;
const SURV_KEY='ultima_oleada_surv_save_',SURV_COUNT_KEY='ultima_oleada_surv_save_count';
function survModeKey(m){return m==='oleadas'?'oleadas':'supervivencia'}
function survSlotKey(mode,i){return SURV_KEY+survModeKey(mode)+'_'+i}
function survLegacyKey(i){return SURV_KEY+i}
function migrateSurvSlot(mode,i){try{if(storageGet(survSlotKey(mode,i))!==null)return;const s=storageGet(survLegacyKey(i));if(!s)return;let d;try{d=JSON.parse(s)}catch(e){return}if((d.mode||'supervivencia')!==survModeKey(mode))return;storageSet(survSlotKey(mode,i),s);storageRemove(survLegacyKey(i))}catch(e){}}
function migrateAllSurvSlots(){for(let i=0;i<SAVE_SLOTS;i++){migrateSurvSlot('oleadas',i);migrateSurvSlot('supervivencia',i)}}
let survSaveMode='save',survSaveFrom='pause',owSlot=-1,owMode='';
/* Pestaña activa del menú de ranuras: en Cargar hay
   dos pestañas (OLEADAS y SUPERVIVENCIA); en Guardar solo sale la del
   modo actual. Cada pestaña muestra solo las partidas de su modo. */
let survSaveTab='supervivencia';
function readSurvSlot(i,mode){mode=survModeKey(mode||survSaveTab);migrateSurvSlot(mode,i);try{const s=storageGet(survSlotKey(mode,i));if(s)return JSON.parse(s)}catch(e){}return null}
function anySurvSlot(){migrateAllSurvSlots();for(const m of ['oleadas','supervivencia'])for(let i=0;i<SAVE_SLOTS;i++)if(readSurvSlot(i,m))return true;return false}
/* Miniatura de la ranura: fuerza un render del mundo (sin menús, el HUD es
   DOM y no sale) y recorta 320x180 alrededor del jugador. Si la captura
   falla por lo que sea devuelve '' y el guardado sigue igual. */
/* Captura de ranura: recorto 160x90 alrededor de mi personaje y lo
   estiro a 320x180 (zoom x2, se distingue bien). De noche aclaro la
   imagen para que se vea igual de clara que de dia. Si la captura
   del canvas falla por lo que sea (render en negro al dormir, canvas
   contaminado, lo que sea), NUNCA devuelvo vacio: dibujo una imagen
   de respaldo con el color del suelo donde estoy y mi personaje, asi
   ninguna ranura vuelve a salir SIN IMAGEN. */
function survThumbFallback(){
 try{const c=document.createElement('canvas');c.width=320;c.height=180;
  const g=c.getContext('2d');
  const tx=Math.floor(P.x/T),ty=Math.floor(P.y/T);
  let col='#5a8a3c';try{col=mmTileColor(tx,ty)||col}catch(e){}
  g.fillStyle=col;g.fillRect(0,0,320,180);
  for(let y=-3;y<=3;y++)for(let x=-5;x<=5;x++){
   try{g.fillStyle=mmTileColor(tx+x,ty+y)||col}catch(e){g.fillStyle=col}
   g.fillRect(160+x*32-16,90+y*32-16,32,32)}
  g.fillStyle='rgba(0,0,0,.25)';g.beginPath();g.ellipse(160,118,16,5,0,0,6.3);g.fill();
  g.fillStyle='#3a5a8a';g.fillRect(148,78,24,34); /* torso */
  g.fillStyle='#e8b88a';g.fillRect(150,52,20,24); /* cabeza */
  g.fillStyle='#2a2a2a';g.fillRect(150,48,20,10); /* pelo */
  g.fillStyle='#4a3220';g.fillRect(148,112,10,16);g.fillRect(162,112,10,16);
  return c.toDataURL('image/jpeg',.8)}catch(e){return ''}}
/* Captura REAL del canvas, zoom x2, aclarada de noche o en cueva.
   Puedo centrarla en un punto del mundo (mi cama al dormir). Si algo
   falla devuelvo vacio y quien llama decide; aqui no dibujo nada. */
function survThumbReal(cx,cy,ow,oh,q){
 /* Si mi canvas quedo contaminado por una imagen de archivo dibujada
    antes (antorcha o bate en file://), exportar la foto lanza error
    y la ranura caia al dibujo improvisado. Lo limpio reiniciando su
    tamano, repinto la escena real y reintento una vez. */
 for(let _intento=0;_intento<2;_intento++)try{
  if(typeof render==='function'&&typeof P!=='undefined'&&P)render();
  const src=(typeof _offCv!=='undefined'&&_offCv.width)?_offCv:cv;
  if(!src||!src.width||!src.height)throw new Error('sin canvas');
  const sw=Math.min(160,src.width),sh=Math.min(90,src.height); /* zoom x2 */
  const _cx=(typeof cx==='number'?cx:P.x),_cy=(typeof cy==='number'?cy:P.y);const sx=Math.max(0,Math.min(src.width-sw,Math.round(_cx-camX-sw/2)));
  const sy=Math.max(0,Math.min(src.height-sh,Math.round(_cy-camY-sh/2-8)));
  const c=document.createElement('canvas');c.width=ow||320;c.height=oh||180;
  const g=c.getContext('2d');g.imageSmoothingEnabled=false;
  const noche=(typeof gameMin!=='undefined')&&(gameMin<360||gameMin>=1140);
  const cueva=(typeof inCave!=='undefined'&&inCave);
  if(noche||cueva){try{g.filter='brightness(2.7) saturate(1.15)'}catch(e){}}
  g.drawImage(src,sx,sy,sw,sh,0,0,c.width,c.height);
  try{g.filter='none'}catch(e){}
  if(noche||cueva){g.fillStyle='rgba(255,240,200,.22)';g.fillRect(0,0,c.width,c.height)}
  const url=c.toDataURL('image/jpeg',q||.78);
  if(!url||url.indexOf('data:image')!==0||url.length<400)throw new Error('captura vacia');
  window.__thumbSinArchivo=false;return url;
 }catch(e){
  if(_intento===0){
   /* Causa de la captura improvisada en algunas zonas: mi barril y
      mi armario colocados se dibujan con imagen de archivo y en
      file:// eso contamina el lienzo; limpiar y repintar igual
      volvia a contaminarlo. Repinto esa vez con su respaldo por
      codigo y la foto sale real de la escena donde estoy. */
   try{window.__thumbSinArchivo=true;const _s=(typeof _offCv!=='undefined'&&_offCv.width)?_offCv:cv;_s.width=_s.width}catch(_e){}
   continue}
  window.__thumbSinArchivo=false;return ''}}
function survThumb(){return survThumbReal()||survThumbFallback()}
function survDateStr(){const d=new Date(),p=n=>String(n).padStart(2,'0');return p(d.getDate())+'/'+p(d.getMonth()+1)+'/'+d.getFullYear()+' '+p(d.getHours())+':'+p(d.getMinutes())}
function saveSurvSlot(i,atShop,extra){try{const num=(parseInt(storageGet(SURV_COUNT_KEY)||'0',10)||0)+1;storageSet(SURV_COUNT_KEY,String(num));const walls=[],fallen=[],doors=[],floors=[];const _svM=((inCave||inTestZone)&&surfaceState)?surfaceState.M:M,_svW=((inCave||inTestZone)&&surfaceState)?surfaceState.MW:MW,_svH=((inCave||inTestZone)&&surfaceState)?surfaceState.MH:MH;/* Guardando dentro de la habitacion, los muros que guardo son los de la superficie apartados, no los de hierro de dentro. */const _svPl=(inTestZone&&typeof testSavedPlaced!=='undefined')?testSavedPlaced:null,_wRot=_svPl?_svPl.wallRot:wallRot,_wHp=_svPl?_svPl.wallHp:wallHp,_wMax=_svPl?_svPl.wallMax:wallMax,_wOff=_svPl?_svPl.wallOff:wallOff,_wMat=_svPl?(_svPl.wallMat||{}):wallMat,_wMatAt=(tx,ty)=>_wMat[tx+','+ty]||'madera';for(let ty=0;ty<_svH;ty++)for(let tx=0;tx<_svW;tx++){if(_svM[ty][tx]===90)walls.push([tx,ty,_wRot[tx+','+ty]||0,_wHp[tx+','+ty]||WALL_HP,_wMax[tx+','+ty]||WALL_HP,_wOff[tx+','+ty]?_wOff[tx+','+ty].dy:0,_wOff[tx+','+ty]?_wOff[tx+','+ty].dx:0,_wMatAt(tx,ty)]);else if(_svM[ty][tx]===91)fallen.push([tx,ty,_wMatAt(tx,ty),(typeof wallFallenKind!=='undefined'&&wallFallenKind[tx+','+ty])||'muro',(_wRot[tx+','+ty]===1||_wRot[tx+','+ty]===2)?_wRot[tx+','+ty]:0]);else if(_svM[ty][tx]===92||_svM[ty][tx]===93)doors.push([tx,ty,_svM[ty][tx],_wHp[tx+','+ty]||120,_wMatAt(tx,ty),_wMax[tx+','+ty]||120,(_wRot[tx+','+ty]===1||_wRot[tx+','+ty]===2)?_wRot[tx+','+ty]:0]);else if(_svM[ty][tx]>=94&&_svM[ty][tx]<=97)floors.push([tx,ty,_svM[ty][tx],floorVar[tx+','+ty]||0,floorBase[tx+','+ty]===undefined?0:floorBase[tx+','+ty],0]);if(floorUnder[tx+','+ty]&&!(_svM[ty][tx]>=94&&_svM[ty][tx]<=97))floors.push([tx,ty,floorUnder[tx+','+ty],floorVar[tx+','+ty]||0,floorBase[tx+','+ty]===undefined?0:floorBase[tx+','+ty],1])} /* baldosa bajo muro/puerta: se guarda SIEMPRE, no en el else-if (antes se perdia al guardar) */const d={v:1,slot:i+1,day:survDay,mode:gameMode,wallPaint:wallPaint,floorPaint:(typeof floorPaint!=='undefined'?floorPaint:null),wave:wave,waveTotal:waveTotal,waveSpawned:waveSpawned,diff:diff,num:num,date:survDateStr(),seed:mapSeed,mapSize:(typeof MAPN!=='undefined'?MAPN:850),char:myChar,name:myChar.name,gameMin:gameMin,P:{x:(typeof inBunker!=='undefined'&&inBunker&&bunker)?(bunker.door[0]+0.5)*T+16:inTestZone&&testReturn?testReturn.x:(inCave&&curCave&&!(typeof inCabana!=='undefined'&&(inCabana||inSotano)))?curCave.l1[0]*T+16:P.x,y:(typeof inBunker!=='undefined'&&inBunker&&bunker)?(bunker.door[1]+1)*T+16:inTestZone&&testReturn?testReturn.y:(inCave&&curCave&&!(typeof inCabana!=='undefined'&&(inCabana||inSotano)))?(curCave.l1[1]+1)*T+16:P.y,hp:P.hp,st:P.st,hunger:Math.max(0,Math.min(100,P.hunger===undefined?100:P.hunger)),hungerClock:P.hungerClock||0,poisonT:P.poisonT||0,runBursts:P.runBursts||0,rad:P.rad||0,radMax:P.radMax||0,wi:P.wi,lamp:P.lamp||0,lampOn:P.lampOn===0?0:1,torchLit:P.torchLit?1:0,boots:P.boots||0,arm:P.arm},inv:inv.map(s=>s?{id:s.id,n:s.n,u:s.u}:null),godInv:(typeof godInv!=='undefined'?godInv:[]).map(s=>s?{id:s.id,n:s.n}:null),hotbar:hotbar.map(s=>s?{id:s.id,n:s.n,invIdx:s.invIdx}:null),decals:(typeof decals!=='undefined'?decals.slice(-800):[]),limbs:(typeof Limbs!=='undefined'?Limbs.filter(l=>l.landed).map(l=>({x:l.x,y:l.y,rot:l.rot,kind:l.kind,col:l.col,skin:l.skin,zt:l.zt,variante:l.variante})):[]),activeHand:activeHand,sel:sel,eqArmor:eqArmor,eqBoots:eqBoots,eqCasco:eqCasco,eqPechera:eqPechera,kills:kills,money:money,mag:P.mag.slice(),own:P.own.slice(),res:P.res.slice(),upg:{dmg:P.upg.dmg.slice(),mag:P.upg.mag.slice(),rel:P.upg.rel.slice()},stains:(typeof bloodStains!=='undefined'?bloodStains:{wall:{},floor:{}}),walls:walls,fallen:fallen,doors:doors,floors:floors,trees:treeState,fruit:fruitHarvested,resin:(typeof resinHarvested!=='undefined'?resinHarvested:{}),logs:logPiles,leaf:leafGround,thumb:(extra&&extra.thumb)?extra.thumb:survThumb(),caveState:(typeof caveState!=='undefined'?caveState:{}),gather:(typeof gatherTaken!=='undefined'?gatherTaken:{}),nidosSuelo:(typeof nidosSuelo!=='undefined'?nidosSuelo:[]),mines:(typeof mineState!=='undefined'?mineState:{}),chests:(typeof chestState!=='undefined'?chestState:{}),ruinLoot:(typeof ruinLoot!=='undefined'?ruinLoot:{}),crates:(typeof crateState!=='undefined'?crateState:{}),aranas:(typeof aranasSave==='function'?aranasSave():null),serpientes:(typeof serpientesSave==='function'?serpientesSave():null),ratas:(typeof ratasSave==='function'?ratasSave():null),escorpiones:(typeof escorpionesSave==='function'?escorpionesSave():null),palomas:(typeof palomasSave==='function'?palomasSave():null),murosMundo:(typeof muroMundoSave==='function'?muroMundoSave():null),vagando:(typeof vagandoSave==='function'?vagandoSave():null),torches:(typeof placedTorches!=='undefined'?placedTorches:[]),beds:(typeof placedBeds!=='undefined'?placedBeds:[]),fogatas:(typeof placedCampfires!=='undefined'?placedCampfires:[]),banderas:(typeof placedFlags!=='undefined'?placedFlags:[]),mmRef:(typeof mmRef!=='undefined'?mmRef:null),mmExplored:(typeof mmExplored!=='undefined'?Array.from(mmExplored):[]),survNight:(typeof survNightState!=='undefined'?survNightState:null),hordeLearn:(typeof hordeLearnState==='function'?hordeLearnState():null),meteoritos:(typeof placedMeteors!=='undefined'?placedMeteors:[]),eventosAleatorios:(typeof randomEventsState!=='undefined'?randomEventsState:{}),mesas:(typeof placedWorkbenches!=='undefined'?placedWorkbenches:[]),hornos:(typeof placedFurnaces!=='undefined'?placedFurnaces:[]),cocinas:(typeof placedKitchens!=='undefined'?placedKitchens:[]),almacenamiento:(typeof placedStorage!=='undefined'?placedStorage.map(s=>({kind:s.kind,tx:s.tx,ty:s.ty,name:s.name,color:s.color,items:s.items})):[]),barriles:(typeof placedBarriles!=='undefined'?placedBarriles.map(b=>({tx:b.tx,ty:b.ty,litros:b.litros||0})):[]),armarios:(typeof placedArmarios!=='undefined'?placedArmarios.map(a=>({tx:a.tx,ty:a.ty})):[]),initialSpawn:(typeof initialSpawnTX!=='undefined'&&initialSpawnTX!==null)?[initialSpawnTX,initialSpawnTY]:null,cave:(inCave&&curCave&&!(typeof inBunker!=='undefined'&&inBunker)&&!(typeof inCabana!=='undefined'&&(inCabana||inSotano)))?{idx:curCave.idx,floor:curFloor,x:P.x,y:P.y}:null,dyns:(typeof dyns!=='undefined'?dyns:[]),bunker:(typeof bunkerState!=='undefined')?{inside:(typeof inBunker!=='undefined'&&inBunker)?1:0,x:P.x,y:P.y,state:bunkerState}:null,wallBurn:(typeof wallBurn!=='undefined'?wallBurn.map(w=>({tx:w.tx,ty:w.ty,t:+w.t.toFixed(2),phase:w.phase,rollDone:w.rollDone?1:0,roll:w.roll||0,spreadAt:+w.spreadAt.toFixed(2),spreadDone:w.spreadDone?1:0})):[]),wallAsh:(typeof wallAsh!=='undefined'?Object.keys(wallAsh):[]),sleepWake:(extra&&extra.sleepWake)?extra.sleepWake:null,armas:(typeof armasSave==='function'?armasSave():null),excav:(typeof excavSave==='function'?excavSave():null),atShop:!!atShop};/* Si el almacenamiento se llena, recorto primero lo prescindible (calcomanias, miembros, manchas, mapa explorado) y achico la captura, pero la imagen NUNCA se tira: era la causa de ranuras SIN IMAGEN. */
 const _key=survSlotKey(gameMode,i);let _ok=false;
 for(let _intento=0;_intento<4&&!_ok;_intento++){
  try{storageSet(_key,JSON.stringify(d));const _leido=readSurvSlot(i,gameMode);_ok=!!(_leido&&_leido.num===num&&_leido.thumb&&String(_leido.thumb).indexOf('data:image')===0)}catch(e){_ok=false}
  if(_ok)break;
  if(_intento===0){d.decals=[];d.limbs=[];d.stains={wall:{},floor:{}}}
  else if(_intento===1){d.mmExplored=[];d.thumb=(extra&&extra.thumbSmall)?extra.thumbSmall:((extra&&extra.sleepWake)?d.thumb:(survThumbReal(undefined,undefined,160,90,.55)||survThumbFallback()))} /* si falta espacio achico mi foto real, no la cambio por un dibujo */
  else if(_intento===2){d.thumb=(extra&&extra.thumbSmall)?extra.thumbSmall:((extra&&extra.sleepWake)?d.thumb:(survThumbReal(undefined,undefined,128,72,.45)||survThumbFallback()))}}
 if(!_ok&&!d.thumb&&!(extra&&extra.sleepWake))d.thumb=survThumbFallback();return !!readSurvSlot(i,gameMode)}catch(e){return false}}
/* Sin puentes (2026-12-15): una partida guardada de pie sobre un puente
   viejo cargaría dentro del río/arroyo al regenerar el mapa. Se mueve
   solo en ese caso a la orilla caminable más cercana; cuevas y búnker
   conservan su posición guardada. */
function relocateLoadedPlayerFromWater(d){
 if(!d||d.cave||(d.bunker&&d.bunker.inside)||!P)return;
 const tx=Math.floor(P.x/T),ty=Math.floor(P.y/T),t=M[ty]&&M[ty][tx];
 if(![19,37,39,40,43].includes(t))return;
 for(let r=1;r<=80;r++)for(let y=ty-r;y<=ty+r;y++)for(let x=tx-r;x<=tx+r;x++){
  if(Math.max(Math.abs(x-tx),Math.abs(y-ty))!==r)continue;
  const nt=M[y]&&M[y][x];
  if(nt!==undefined&&nt!==38&&WALK_T.includes(nt)){P.x=x*T+16;P.y=y*T+16;return}
 }
}
/* Si una partida vieja trae ese mueble de ceramica colocado o en el inventario, lo ignoro al cargar: ya no existe en mi juego y lavar trapos vive en el barril recolector. La ranura queda limpia y la carga sigue normal. */
function loadSurvSlot(i,mode){if(typeof stopCineAudio==='function')stopCineAudio();const d=readSurvSlot(i,mode||survSaveTab);if(!d)return false;
 myChar=charFromSave(d.char);PersonajePortero.fijar(myChar.sistema);saveChar();renderCharSel();newGame(d.seed,'aleatorio',d.mode==='oleadas'?'oleadas':'supervivencia',{mapSize:d.mapSize||600}); /* partida vieja sin tamaño = isla 600 de siempre */P.x=d.P.x;P.y=d.P.y;P.hp=d.P.hp;P.st=d.P.st;P.hunger=Math.max(0,Math.min(100,d.P.hunger===undefined?100:d.P.hunger));P.hungerClock=d.P.hungerClock||0;P.poisonT=d.P.poisonT||0;P.poisonDps=.7;if(P.poisonT>0&&typeof poisonPlayer==='function'){const _pt=P.poisonT;poisonPlayer();P.poisonT=_pt}P.runBursts=d.P.runBursts||0;P.rad=d.P.rad||0;P.radMax=d.P.radMax||0;P.wasRun=false;P.wi=d.P.wi;P.lamp=d.P.lamp||0;P.lampOn=d.P.lampOn===0?0:1;P.torchLit=d.P.torchLit?1:0;P.mecheroOn=d.P.mecheroOn?1:0;P.boots=d.P.boots||0;P.arm=d.P.arm;P._ammoInf=!!d.P.ammoInf;if(d.mag)P.mag=padArr(d.mag,WP.length);if(d.own)P.own=padArr(d.own,WP.length);if(d.res)P.res=padArr(d.res,WP.length);if(d.upg)P.upg={dmg:padArr(d.upg.dmg,WP.length),mag:padArr(d.upg.mag,WP.length),rel:padArr(d.upg.rel,WP.length)};P.ammo=P.mag[P.wi];inv=d.inv.map(s=>s?{id:s.id,n:s.n,u:s.u}:null);while(inv.length<INV_N)inv.push(null);if(typeof restoreGodInv==='function')restoreGodInv(d);hotbar=(d.hotbar||[]).slice(0,HB_N).map(s=>s?{id:s.id,n:s.n,invIdx:s.invIdx}:null);while(hotbar.length<HB_N)hotbar.push(null);activeHand=(d.activeHand===0||d.activeHand===1)?d.activeHand:1;sel=(typeof d.sel==='number'&&d.sel>=0&&d.sel<HB_N)?Math.floor(d.sel):activeHand;eqArmor=d.eqArmor;eqBoots=d.eqBoots;eqCasco=(d.eqCasco&&ARMADURAS[d.eqCasco]&&ARMADURAS[d.eqCasco].tipo==='casco')?d.eqCasco:null;eqPechera=(d.eqPechera&&ARMADURAS[d.eqPechera]&&ARMADURAS[d.eqPechera].tipo==='pechera')?d.eqPechera:null;kills=d.kills;money=d.money;if(d.diff)setDiff(d.diff,true); /* la dificultad guardada manda también en supervivencia: si no, al cargar quedaba la del menú y el rebrote de árboles viejos salía con otra tabla (2026-12-14) */if(d.mode==='oleadas'){wave=d.wave||1;waveTotal=d.waveTotal||waveTotal;waveSpawned=d.waveSpawned||0;hordeQueue=[];spawnT=.5}else survDay=d.day;gameMin=d.gameMin;if(d.mode==='oleadas')hordeArmed=(gameMin>=18*60)||wave>1||waveSpawned>0;wallPaint=d.wallPaint||null;if(typeof floorPaint!=='undefined')floorPaint=Object.assign({94:0,95:0,96:0,97:0},d.floorPaint||{});if(d.initialSpawn){initialSpawnTX=d.initialSpawn[0];initialSpawnTY=d.initialSpawn[1]}climateTick();for(const k in treeState)delete treeState[k];Object.assign(treeState,d.trees||{});if(typeof applyLoadedTreeState==='function')applyLoadedTreeState(); /* árboles talados: suelo, no reaparecen intalables (2026-12-14) */fruitHarvested=d.fruit||{};resinHarvested=d.resin||{};logPiles.length=0;for(const l of (d.logs||[]))logPiles.push(l);leafGround.length=0;for(const l of (d.leaf||[]))leafGround.push(l);for(const w of (d.walls||[])){M[w[1]][w[0]]=90;wallRot[w[0]+','+w[1]]=w[2];wallHp[w[0]+','+w[1]]=w[3];wallMax[w[0]+','+w[1]]=w[4];wallMat[w[0]+','+w[1]]=w[7]||'madera';if(w[5]||w[6])wallOff[w[0]+','+w[1]]={dx:w[6]||0,dy:w[5]||0};paintTile(w[0],w[1]);paintTile(w[0]-1,w[1]);paintTile(w[0]+1,w[1]);paintTile(w[0],w[1]-1);paintTile(w[0],w[1]+1)}for(const f of (d.fallen||[])){M[f[1]][f[0]]=91;wallMat[f[0]+','+f[1]]=f[2]||'madera';if(typeof wallFallenKind!=='undefined')wallFallenKind[f[0]+','+f[1]]=f[3]||'muro';if(f[4]===1||f[4]===2)wallRot[f[0]+','+f[1]]=f[4]; /* puerta caida conserva su esquina */paintTile(f[0],f[1])}for(const fl of (d.floors||[])){if(fl[5])floorUnder[fl[0]+','+fl[1]]=fl[2];else M[fl[1]][fl[0]]=fl[2];floorVar[fl[0]+','+fl[1]]=fl[3]||0;floorBase[fl[0]+','+fl[1]]=fl[4]===undefined?0:fl[4];paintTile(fl[0],fl[1]);paintTile(fl[0]-1,fl[1]);paintTile(fl[0]+1,fl[1]);paintTile(fl[0],fl[1]-1);paintTile(fl[0],fl[1]+1)}for(const dr of (d.doors||[])){M[dr[1]][dr[0]]=dr[2];wallMat[dr[0]+','+dr[1]]=dr[4]||'madera';wallHp[dr[0]+','+dr[1]]=dr[3]||120;wallMax[dr[0]+','+dr[1]]=dr[5]||WALL_MAT[dr[4]||'madera'].doorHp;if(dr[6]===1||dr[6]===2)wallRot[dr[0]+','+dr[1]]=dr[6];else delete wallRot[dr[0]+','+dr[1]]; /* partidas viejas: perfil centrado era 1, ahora 1 = esquina izquierda por defecto */paintTile(dr[0],dr[1])}if(typeof wallAsh!=='undefined'){wallAsh={};for(const k of (d.wallAsh||[])){const _p=String(k).split(','),_ax=+_p[0],_ay=+_p[1];if(M[_ay]&&M[_ay][_ax]===91)wallAsh[k]=(_ax*73+_ay*149)%97}}if(typeof wallBurn!=='undefined'){wallBurn.length=0;for(const w of (d.wallBurn||[])){if(M[w.ty]&&(M[w.ty][w.tx]===90||M[w.ty][w.tx]===92)&&wallMatAt(w.tx,w.ty)==='madera')wallBurn.push({tx:w.tx,ty:w.ty,t:w.t||0,rain:0,phase:w.phase||1,rollDone:!!w.rollDone,roll:w.roll||0,spreadAt:(w.spreadAt>=40&&w.spreadAt<=60)?w.spreadAt:40+Math.random()*20,spreadDone:!!w.spreadDone})}}caveState=d.caveState||{};if(typeof gatherTaken!=='undefined'){for(const k in gatherTaken)delete gatherTaken[k];Object.assign(gatherTaken,d.gather||{})}if(typeof mineState!=='undefined'){for(const k in mineState)delete mineState[k];Object.assign(mineState,d.mines||{})}if(typeof chestState!=='undefined'){for(const k in chestState)delete chestState[k];Object.assign(chestState,d.chests||{})}if(typeof ruinLoot!=='undefined'){for(const k in ruinLoot)delete ruinLoot[k];Object.assign(ruinLoot,d.ruinLoot||{});if(typeof applyRuinLootState==='function')applyRuinLootState()}if(typeof crateState!=='undefined'){if(typeof aranasLoad==='function')aranasLoad(d.aranas);if(typeof muroMundoLoad==='function')muroMundoLoad(d.murosMundo);if(typeof serpientesLoad==='function')serpientesLoad(d.serpientes);if(typeof ratasLoad==='function')ratasLoad(d.ratas);if(typeof escorpionesLoad==='function')escorpionesLoad(d.escorpiones);if(typeof palomasLoad==='function')palomasLoad(d.palomas);if(typeof vagandoLoad==='function')vagandoLoad(d.vagando); /* sin esto, al cargar revivian las muertas */crateState=(d.crates&&typeof d.crates==='object')?d.crates:{};if(typeof applySurfaceCrates==='function'){applySurfaceCrates(4)}}if(typeof placedTorches!=='undefined'){placedTorches.length=0;for(const t of (d.torches||[]))placedTorches.push(t)}if(typeof placedBeds!=='undefined'){placedBeds.length=0;for(const b of (d.beds||[]))placedBeds.push(b)}if(typeof placedCampfires!=='undefined'){placedCampfires.length=0;for(const cf of (d.fogatas||[]))placedCampfires.push(cf)}if(typeof placedFlags!=='undefined'){placedFlags.length=0;for(const fl of (d.banderas||[]))placedFlags.push(fl)}if(typeof mmRef!=='undefined')mmRef=d.mmRef||null;if(typeof mmExplored!=='undefined')mmExplored=new Set(Array.isArray(d.mmExplored)?d.mmExplored:[]);if(typeof survNightState!=='undefined')survNightState=(d.survNight&&typeof d.survNight==='object')?{night:d.survNight.night|0,spawned:d.survNight.spawned|0}:{night:0,spawned:0};if(typeof hordeLearnRestore==='function')hordeLearnRestore(d.hordeLearn);if(typeof placedMeteors!=='undefined'){placedMeteors.length=0;for(const mt of (d.meteoritos||[]))placedMeteors.push(mt)}if(typeof randomEventsState!=='undefined'&&d.eventosAleatorios&&typeof d.eventosAleatorios==='object')randomEventsState=d.eventosAleatorios;if(typeof placedWorkbenches!=='undefined'){placedWorkbenches.length=0;placedWorkbenches.push(...(typeof saneWorkbenches==='function'?saneWorkbenches(d.mesas):(d.mesas||[])))} /* mesas saneadas al cargar: sin apiladas invisibles bloqueando */if(typeof placedFurnaces!=='undefined'){placedFurnaces.length=0;for(const f of (d.hornos||[]))placedFurnaces.push(f)}if(typeof placedKitchens!=='undefined'){placedKitchens.length=0;for(const k of (d.cocinas||[]))placedKitchens.push(k)}if(typeof placedStorage!=='undefined'){placedStorage.length=0;for(const o of (d.almacenamiento||[])){const s=storageSanitize(o);if(s)placedStorage.push(s)}storageMode=null;storageWinOpen=false;storageCur=null}if(typeof placedBarriles!=='undefined'){placedBarriles.length=0;for(const o of (d.barriles||[]))if(o&&typeof o.tx==='number'&&typeof o.ty==='number')placedBarriles.push({tx:o.tx|0,ty:o.ty|0,litros:Math.max(0,Math.min(20,+o.litros||0))});barrilMode=false;if(typeof closeBarrilWin==='function')closeBarrilWin()}if(typeof placedArmarios!=='undefined'){placedArmarios.length=0;for(const o of (d.armarios||[]))if(o&&typeof o.tx==='number'&&typeof o.ty==='number')placedArmarios.push({tx:o.tx|0,ty:o.ty|0});armarioMode=false;if(typeof closeArmarioWin==='function')closeArmarioWin()}if(typeof decals!=='undefined'){decals.length=0;for(const dc of (d.decals||[]))decals.push(dc)}if(typeof Limbs!=='undefined'){Limbs.length=0;for(const l of (d.limbs||[]))Limbs.push({x:l.x,y:l.y,vx:0,vy:0,rot:l.rot||0,vr:0,kind:l.kind,col:l.col,skin:l.skin,zt:l.zt,variante:l.variante,t:1,landed:true})}sleepReadyAt=-1;sleepSeq=null;sleepWinOpen=false;sleepMute=false;if(typeof dyns!=='undefined'){dyns.length=0;for(const dd of (d.dyns||[]))dyns.push(dd)}relocateLoadedPlayerFromWater(d);syncInv();st='play';if(typeof armasLoad==='function')armasLoad(d.armas);if(typeof excavLoad==='function')excavLoad(d.excav);if(d.bunker&&d.bunker.state&&typeof bunkerState!=='undefined'&&typeof bunkerFreshState==='function')bunkerState=Object.assign(bunkerFreshState(),d.bunker.state);if(typeof bunker!=='undefined'&&bunker&&bunker.gate&&M[bunker.gate[1]]){M[bunker.gate[1]][bunker.gate[0]]=bunkerState.gate?124:123;paintTile(bunker.gate[0],bunker.gate[1])}if(d.armas&&d.armas.cabin&&d.armas.cabin.inside&&typeof enterCabanaSaved==='function'&&enterCabanaSaved(d.armas.cabin.inside,d.armas.cabin.px,d.armas.cabin.py)){}else if(d.bunker&&d.bunker.inside&&typeof enterBunkerSaved==='function'&&enterBunkerSaved(d.bunker.x,d.bunker.y)){}else if(d.cave&&typeof enterCaveSaved==='function')enterCaveSaved(d.cave.idx,d.cave.floor,d.cave.x,d.cave.y);$('menu').hidden=$('pause').hidden=$('survSave').hidden=true;if(d.atShop){openShopFromSave();toast('PARTIDA CARGADA');return true}$('overwritePop').hidden=true;$('wrap').focus();setMenuMusic();syncGodBadge();if(d.sleepWake&&typeof startLoadedSleepWake==='function')startLoadedSleepWake(d.sleepWake);toast('PARTIDA CARGADA');return true}
let owAnchor=null; /* donde estaba mi cursor al abrir mi ventanita de confirmar */
function showOverwritePop(el,text,ev){const pop=$('overwritePop');pop.querySelector('span').textContent=text;pop.hidden=false;try{
 const host=pop.offsetParent||$('wrap');const hr=host.getBoundingClientRect(),sr=el.getBoundingClientRect();
 const pw=pop.offsetWidth||220,ph=pop.offsetHeight||90;
 /* Con mi mando el clic llega sin coordenadas: uso mi cursor libre del
    stick derecho. Con mouse uso el punto del clic. Asi mi ventanita
    sale justo encima de mi cursor y no en la esquina superior. */
 if(ev&&(ev.clientX||ev.clientY))owAnchor={x:ev.clientX,y:ev.clientY};
 else if(typeof dev!=='undefined'&&dev==='pad'&&typeof PD!=='undefined'&&typeof PD.cursorX==='number')owAnchor={x:PD.cursorX,y:PD.cursorY};
 else if(!owAnchor)owAnchor={x:sr.left+sr.width/2,y:sr.top};
 let x=owAnchor.x-hr.left;
 /* Mi borde de abajo queda encima de mi cursor y tambien encima de mi
    ranura seleccionada, para no taparla aunque mi cursor este abajo. */
 let y=Math.min(owAnchor.y-8,sr.top-8)-hr.top;
 x=Math.max(pw/2+6,Math.min(hr.width-pw/2-6,x));
 y=Math.max(ph+6,Math.min(hr.height-6,y));
 pop.style.left=x+'px';pop.style.top=y+'px'}catch(e){}}
function renderSurvSlots(){const box=$('survSlots');if(!box)return;$('survSaveTitle').textContent=survSaveMode==='save'?'GUARDAR PARTIDA':'CARGAR PARTIDA';
/* Pestañas: en Guardar solo la del modo actual; en Cargar las dos. */
const _curMode=(typeof gameMode!=='undefined'&&gameMode)?gameMode:'supervivencia';
if(survSaveMode==='save')survSaveTab=_curMode;
const _tabs=document.querySelectorAll('#survSaveTabs button');
_tabs.forEach(b=>{const m=b.dataset.tab;b.hidden=(survSaveMode==='save'&&m!==_curMode);b.classList.toggle('active',m===survSaveTab);b.onclick=()=>{if(survSaveMode==='save')return;survSaveTab=m;$('overwritePop').hidden=true;owSlot=-1;renderSurvSlots()}});
let h='';const order=Array.from({length:SAVE_SLOTS},(_,i)=>i);
/* Guardado MÁS RECIENTE del banco visible (2026-12-13): el de mayor
   número de guardado se marca con estrella, fondo dorado de la hoja de
   estilos y el texto «MÁS RECIENTE», tanto en Cargar como en Guardar. */
let _recentSlot=-1,_recentNum=-1;for(const i of order){const d0=readSurvSlot(i,survSaveTab);if(d0&&(d0.num||0)>_recentNum){_recentNum=d0.num||0;_recentSlot=i}}/* orden fijo 1..10: siempre se ven las 10 ranuras propias del modo activo. Cada modo tiene su propio banco de 10: aquí solo se lee el banco de survSaveTab, así que nunca aparece una ranura del otro modo, ni bloqueada ni mezclada. */for(const i of order){const d=readSurvSlot(i,survSaveTab);h+='<div class="surv-slot'+(i===_recentSlot?' ss-recent':'')+'" data-slot="'+i+'">'+(d?((d.thumb&&String(d.thumb).indexOf('data:image')===0)?'<img alt="" src="'+d.thumb+'" onerror="this.outerHTML=\'<span class=&quot;ss-thumb-empty&quot;>SIN IMAGEN</span>\'">':'<span class="ss-thumb-empty">SIN IMAGEN</span>')+'<span class="ss-info">RANURA '+(i+1)+' · '+(d.name||charFromSave(d.char).name)+' · '+((d.mode||'supervivencia')==='oleadas'?'OLEADAS · OLEADA '+d.wave:'SUPERVIVENCIA · DIA '+d.day)+'<br>Guardado '+d.num+' · '+d.date+(i===_recentSlot?'<br><span class="ss-recent-badge">★ MÁS RECIENTE</span>':'')+'</span>':'<span class="ss-thumb-empty">VACÍA</span><span class="ss-empty">RANURA '+(i+1)+'<br>VACÍA'+(survSaveMode==='save'?' · clic para guardar':'')+'</span>')+'</div>'}box.innerHTML=h;box.onscroll=()=>{if(owSlot>=0&&!$('overwritePop').hidden){const el=box.querySelector('[data-slot="'+owSlot+'"]');if(el)showOverwritePop(el,document.querySelector('#overwritePop span').textContent)}};box.querySelectorAll('.surv-slot').forEach(el=>{el.oncontextmenu=e=>{e.preventDefault();box.querySelectorAll('.surv-slot').forEach(x=>x.classList.remove('sel'));el.classList.add('sel');const i=+el.dataset.slot;if(readSurvSlot(i,survSaveTab)){owSlot=i;owMode='delete';showOverwritePop(el,'¿Deseas borrar esta partida?',e)}};el.onclick=e=>{owMode='';box.querySelectorAll('.surv-slot').forEach(x=>x.classList.remove('sel'));el.classList.add('sel');const i=+el.dataset.slot;if(survSaveMode==='load'){if(readSurvSlot(i,survSaveTab)){owSlot=i;showOverwritePop(el,'¿Desea cargar esta partida?',e)}return}if(readSurvSlot(i,survSaveTab)){owSlot=i;showOverwritePop(el,'¿Sobreescribir la partida?',e)}else{if(saveSurvSlot(i,survSaveFrom==='waveEnd',(survSaveFrom==='sleep'&&typeof sleepSaveExtra==='function')?sleepSaveExtra():null))afterSlotSaved(i);else toast('NO SE PUDO GUARDAR EN LA RANURA '+(i+1))}}})}
/* Al guardar, en mi misma ventana de siempre: suena mi sonidito
   alegre y mi ranura guardada parpadea rapido 1 segundo antes de
   seguir. Vale igual guardando normal y guardando al dormir. */
function afterSlotSaved(i){toast('PARTIDA GUARDADA');if(typeof sSaveHappy==='function')sSaveHappy();const from=survSaveFrom;if(from==='waveEnd')saveGame();renderSurvSlots();const win=$('survSave'),el=document.querySelector('#survSlots .surv-slot[data-slot="'+i+'"]');if(el)el.classList.add('ss-saved-flash');if(win)win.classList.add('ss-saving');setTimeout(()=>{if(win)win.classList.remove('ss-saving');if(el)el.classList.remove('ss-saved-flash');if(from==='sleep'){if(typeof sleepSlotSaved==='function')sleepSlotSaved()}else if(from==='waveEnd'){$('survSave').hidden=true;openShopFromSave()}},1000)}
function openSurvSave(mode,from){if(typeof hideGameTooltips==='function')hideGameTooltips();migrateAllSurvSlots();survSaveMode=mode;survSaveTab=mode==='load'?'supervivencia':((typeof gameMode!=='undefined'&&gameMode)?gameMode:'supervivencia'); /* Cargar abre siempre en SUPERVIVENCIA (2026-12-13) */survSaveFrom=from||(st==='pause'?'pause':'menu');$('pause').hidden=true;$('menu').hidden=true;$('save').hidden=true;$('overwritePop').hidden=true;renderSurvSlots();$('survSave').hidden=false;$('wrap').focus()}
$('btnSaveSurv').onclick=()=>openSurvSave('save');
$('btnSurvBack').onclick=()=>{$('survSave').hidden=true;$('overwritePop').hidden=true;if(survSaveFrom==='sleep'){if(typeof finishSleepSaveChoice==='function')finishSleepSaveChoice()}else if(survSaveFrom==='pause')$('pause').hidden=false;else if(survSaveFrom==='waveEnd'){$('save').hidden=false;$('wrap').focus()}else{$('menu').hidden=false;syncContinueBtn()}};
/* Con mi mando, Y sobre una ranura ocupada abre la misma ventanita de
   eliminar que mi clic derecho; el foco queda en SI para confirmar con A. */
function padDeleteSurvSlot(){const win=$('survSave');if(!win||win.hidden||typeof PD==='undefined'||!PD.focusEl)return false;const el=PD.focusEl;if(!el.classList||!el.classList.contains('surv-slot'))return false;const i=+el.dataset.slot;if(!readSurvSlot(i,survSaveTab))return false;document.querySelectorAll('#survSlots .surv-slot').forEach(x=>x.classList.remove('sel'));el.classList.add('sel');owSlot=i;owMode='delete';showOverwritePop(el,'¿Deseas borrar esta partida?');if(typeof PD!=='undefined'&&typeof padElKey==='function')PD.padReturnKey=padElKey(el);if(typeof padSetFocus==='function'){PD.padRootKey='overwritePop';padSetFocus($('owYes'))};return true}
function padRefocusSurvSlot(i){if(typeof dev==='undefined'||dev!=='pad'||typeof padSetFocus!=='function'||i<0)return;const el=document.querySelector('#survSlots .surv-slot[data-slot="'+i+'"]');if(el)padSetFocus(el)}
$('owYes').onclick=()=>{if(owSlot>=0){if(owMode==='delete'){const _delSlot=owSlot;storageRemove(survSlotKey(survSaveTab,owSlot));renderSurvSlots();toast('PARTIDA BORRADA');padRefocusSurvSlot(_delSlot)}else if(survSaveMode==='load'){loadSurvSlot(owSlot,survSaveTab)}else{if(saveSurvSlot(owSlot,survSaveFrom==='waveEnd',(survSaveFrom==='sleep'&&typeof sleepSaveExtra==='function')?sleepSaveExtra():null))afterSlotSaved(owSlot);else toast('NO SE PUDO GUARDAR EN LA RANURA '+(owSlot+1))}}$('overwritePop').hidden=true;owSlot=-1;owMode=''};
$('owNo').onclick=()=>{const _slot=owSlot;$('overwritePop').hidden=true;owSlot=-1;owMode='';padRefocusSurvSlot(_slot)};
