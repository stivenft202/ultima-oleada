/* game.js — Flujo de partida, tienda entre oleadas, música del menú y ambiente de cueva.
   Scripts clásicos con globales compartidas: cargar en el orden de index.html. */
function boom(z){blood(z.x,z.y-10,0,0,50,1);stamp(z.x,z.y,30,'#6e0c18');stamp(z.x,z.y,16,'#2a0a0a');shake=12;sBoom();flashLight(z.x,z.y-12,120);
 if(!godMode&&Math.hypot(P.x-z.x,P.y-z.y)<60){P.hp-=35*DIFF[diff].dmg*(P.arm?.75:1);P.hu=.3;hurtFx(z.x,z.y)}
 for(const o of Z)if(o!==z&&!o.dead&&Math.hypot(o.x-z.x,o.y-z.y)<60){sGrowlHurt();o.hp-=100;o.f=.15;if(o.hp<=0){o.dead=1;o.kb={vx:(o.x-z.x)*4,vy:(o.y-z.y)*4}}}}
function explodeZombie(z){if(z.dead)return;z.dead=1;z.hp=0;
 for(let i=0;i<Math.round(22*fxQ);i++){const a=rr(0,6.28),s=rr(30,160);Pa.push({x:z.x,y:z.y-12,vx:Math.cos(a)*s,vy:Math.sin(a)*s-60,l:rr(.3,.7),c:['#ffd166','#e8742c','#c0283a','#ff9a3a'][i%4],s:rr(3,6),k:'f'})}
 for(let i=0;i<Math.round(12*fxQ);i++)Pa.push({x:z.x+rr(-14,14),y:z.y-12+rr(-10,10),vx:rr(-15,15),vy:rr(-40,-15),l:rr(.8,1.6),c:['#5a5a5a','#7a7a7a','#3a3a3a','#8a8a8a'][i%4],s:rr(4,7),k:'s'});
 blood(z.x,z.y-10,0,0,30,1);stamp(z.x,z.y,22,'#8a1020');shake=12;sBoom();flashLight(z.x,z.y-12,110);
 if(!godMode&&!P.dead&&!P.dying&&Math.hypot(P.x-z.x,P.y-z.y)<70){P.hp-=30*DIFF[diff].dmg*(P.arm?.75:1);P.hu=.3;hurtFx(z.x,z.y);sHurt();blood(P.x,P.y-12,0,0,6);if(Math.random()<.6)playerDroplets()}
 for(const o of Z){if(o!==z&&!o.dead&&Math.hypot(o.x-z.x,o.y-z.y)<70){sGrowlHurt();const d=Math.hypot(o.x-z.x,o.y-z.y);o.hp-=120;o.f=.15;if(o.hp<=0){o.dead=1;o.lastW=1;o.kb={vx:(o.x-z.x)*3,vy:(o.y-z.y)*3}}else if(d<40)tryDismemberZombie(o,1,true);else tryDismemberZombie(o,1,false)}}}
/* El JEFE tira 3 o 4 bolas naranjas grandes cada 3-6 s: a veces en radial
   (en círculo, todas las direcciones) y a veces dirigidas al jugador. */
function bossVolley(z){const n=3+(Math.random()<.5?1:0),radial=Math.random()<.5;sSpit();
 if(radial){for(let i=0;i<n;i++){const a=i/n*6.283185307+rr(-.2,.2);Bo.push({x:z.x,y:z.y-20,vx:Math.cos(a)*240,vy:Math.sin(a)*240,l:3})}}
 else{const a0=Math.atan2((P.y-12)-z.y,P.x-z.x);for(let i=0;i<n;i++){const a=a0+(i-(n-1)/2)*.18;Bo.push({x:z.x,y:z.y-20,vx:Math.cos(a)*240,vy:Math.sin(a)*240,l:3})}}}
function burstOrange(o){for(let i=0;i<Math.round(8*fxQ);i++){const a=rr(0,6.28),s=rr(20,90);Pa.push({x:o.x,y:o.y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-40,l:rr(.2,.45),c:['#ffd166','#e8742c','#ff9a3a'][i%3],s:rr(2,4),k:'f'})}flashLight(o.x,o.y,70)}
function reap(){let again=1;while(again){again=0;for(let i=Z.length-1;i>=0;i--){const z=Z[i];if(z.dead&&!z.done){z.done=1;if(typeof caveZombieDown==='function')caveZombieDown(z);kill(z,z.kb||{vx:0,vy:0});if(z.t===2){boom(z);again=1}}}Z=Z.filter(z=>!z.done)}}
let st='menu',dev='kb',gore=true,P,Z,Bu,Pa,kills=0,spawnT=0,shake=0,camX=0,camY=0,aim=0,mx=VW/2,my=VH/2,md=0,tt,wave=0,waveTotal=0,waveSpawned=0,money=0;
let godMode=false;
let gameMode='oleadas',survDay=1;
/* Secuencia de muerte: deathT tiempo desde la muerte, deathDelay 3 s
   (desmembramiento) o 5 s (otras causas) hasta que sale el aviso. */
let deathT=0,deathDelay=0;
/* Supervelocidades del MODO DIOS (v2026-11-24): F10 cicla APAGADO → FAST →
   ULTRA → EXTREME → APAGADO. Solo en modo DIOS y en partida (st='play').
   Se resetea al apagar el modo DIOS y al empezar partida nueva; no se
   guarda (es herramienta de depuración, como el modo DIOS). FAST 500 px/s
   (~3x correr), ULTRA 1200 (~7x), EXTREME 2500 (~15x, demasiado rápida
   a propósito, para cruzar entre biomas y buscar bugs). */
const SUPER_SPEEDS=[0,500,1200,2500];
const SUPER_SPEED_NAMES=['NORMAL','FAST','ULTRA','EXTREME'];
let superSpeed=0;
function cycleSuperSpeed(){superSpeed=(superSpeed+1)%SUPER_SPEEDS.length;syncSpeedBadge();toast('VELOCIDAD: '+SUPER_SPEED_NAMES[superSpeed])}
function syncSpeedBadge(){try{const el=$('speedMode');if(!el)return;const show=godMode&&superSpeed>0;el.hidden=!show;if(show)el.textContent='VELOCIDAD: '+SUPER_SPEED_NAMES[superSpeed]}catch(e){}}
function toggleGodMode(){godMode=!godMode;if(!godMode){superSpeed=0;calmMode=false}syncGodBadge();toast(godMode?'MODO DIOS ACTIVADO':'MODO DIOS DESACTIVADO')}
/* F9 en modo DIOS: desactiva las horas y los zombis (para inspeccionar
   el mapa tranquilo); al volver a pulsarlo, las horas y los zombis
   regresan. Se resetea al apagar el modo DIOS y en partida nueva. */
let calmMode=false;
let godPrevSt='play';
function toggleCalmMode(){calmMode=!calmMode;if(calmMode){Z=[];Sp=[];Bo=[];hordeQueue=[];waveSpawned=0;spawnT=0}toast(calmMode?'HORAS Y ZOMBIS DESACTIVADOS':'HORAS Y ZOMBIS ACTIVADOS')}
/* ---------- SONIDO DE CLIC (GUI) Y MÚSICA DEL MENÚ (v2026-11-21e) ---------- */
/* Clic: sonido real de Freesound ("Click" de complex_waveform, id 213148).
   Suena al pulsar cualquier botón de cualquier menú (delegado en el
   documento). Los clics del terreno no son botones, así que no suenan. */
function sClick(){playAU('click')}
/* Música del menú principal retirada por Stiven; elegirá otra después. */
/* Ambiente de cueva: grabación real de Freesound ("Golden Dome Cave
   Ambience" de tim.kahn, CC BY-NC 4.0), bucle de 60 s sin corte audible. */
const CAVE_AMB='assets/audio/ambient/cave-ambience.mp3';
const RAIN_AMB='assets/audio/ambient/Rain1.mp3';
let caveAmb=null;
function setCaveAmbience(){try{if(typeof Audio==='undefined')return;if(!caveAmb){caveAmb=new Audio(CAVE_AMB);caveAmb.loop=true;caveAmb.preload='auto'}caveAmb.volume=0.6*volAmb;const want=(typeof inCave!=='undefined'&&inCave)&&!mute;if(want){if(caveAmb.paused){const p=caveAmb.play();if(p&&p.catch)p.catch(()=>{})}}else if(!caveAmb.paused)caveAmb.pause()}catch(e){}}
let menuMusic=null;
function setMenuMusic(){try{if(menuMusic&&!menuMusic.paused)menuMusic.pause()}catch(e){}}
/* Insignia GOD MODE: en la tienda va sobre el hueco octagonal de la imagen;
   fuera de la tienda, en su sitio habitual (abajo a la izquierda). */
function syncGodBadge(){try{const inShop=st==='shop';$('godMode').hidden=!godMode||inShop;$('shGod').style.display=(godMode&&inShop)?'flex':'none';syncSpeedBadge();syncGodBar()}catch(e){}}
/* Barra del modo DIOS: 10 botones con clic (sin teclas F). El 0 la
   muestra u oculta; el resto ejecuta los comandos del modo DIOS. */
let godBarCollapsed=false;
const GOD_BAR_TIPS={0:'Mostrar u ocultar la barra DIOS',1:'Terminar la oleada',2:'Cambiar tonalidad: normal / saturada',3:'Explotar todos los zombis',4:'Generar objetos',5:'Desactivar o activar los zombis',6:'Cambiar supervelocidad',7:'Modificador de reloj',8:'Rueda del clima',9:'Atravesar paredes'};let godNoclip=false;
/* Tonalidad saturada (colores vivos tipo Stardew Valley): filtro sobre el
   lienzo del juego y el minimapa; la interfaz conserva el sistema de diseño. */
let toneSat=false;try{toneSat=typeof localStorage!=='undefined'&&localStorage.getItem('ultima_oleada_tone')==='sat'}catch(e){}
function setToneSat(on){toneSat=!!on;try{document.body.classList.toggle('tone-sat',toneSat);if(typeof localStorage!=='undefined')localStorage.setItem('ultima_oleada_tone',toneSat?'sat':'normal')}catch(e){}syncGodBar()}
try{document.body.classList.toggle('tone-sat',toneSat)}catch(e){}
function syncGodBar(){try{const bar=$('godBar');if(!bar)return;bar.hidden=!godMode||st!=='play';bar.classList.toggle('collapsed',godBarCollapsed);if(document.querySelectorAll)document.querySelectorAll('.god-btn').forEach(b=>{const n=+b.dataset.god;b.classList.toggle('on',(n===2&&toneSat)||(n===5&&calmMode)||(n===6&&superSpeed>0)||(n===9&&godNoclip))})}catch(e){}}
function godBarAction(n){if(!godMode)return;try{$('godBarTip').hidden=true}catch(e){}if(n===0){godBarCollapsed=!godBarCollapsed;syncGodBar();return}if(n===7){if(timePanelOpen)closeTimePanel(false);else if(wxWheelOpen)closeWxWheel();else openTimePanel();return}if(n===8){if(wxWheelOpen)closeWxWheel();else if(timePanelOpen)closeTimePanel(false);else openWxWheel();return}if(st!=='play')return;if(n===1){if(gameMode==='supervivencia')toast('Sin oleadas en supervivencia');else finishWave()}else if(n===2){setToneSat(!toneSat);toast(toneSat?'TONALIDAD SATURADA':'TONALIDAD NORMAL')}else if(n===3)godBlast();else if(n===4)openGodInv();else if(n===5)toggleCalmMode();else if(n===6)cycleSuperSpeed();else if(n===9){godNoclip=!godNoclip;toast('Atravesar paredes: '+(godNoclip?'ON':'OFF'))}syncGodBar()}
try{const gb=$('godBar');if(gb&&gb.addEventListener){gb.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.god-btn');if(b)godBarAction(+b.dataset.god)});gb.addEventListener('mouseover',e=>{const b=e.target.closest&&e.target.closest('.god-btn');const tip=$('godBarTip');if(!b){tip.hidden=true;return}tip.textContent=GOD_BAR_TIPS[+b.dataset.god]||'';tip.hidden=false});gb.addEventListener('mouseout',e=>{const b=e.target.closest&&e.target.closest('.god-btn');if(!b)return;const to=e.relatedTarget&&e.relatedTarget.closest?e.relatedTarget.closest('.god-btn'):null;if(to!==b)$('godBarTip').hidden=true})}}catch(e){}
function finishWave(){if(gameMode==='supervivencia')return;waveSpawned=waveTotal;hordeQueue.length=0;for(const z of Z){if(!z.dead){z.hp=0;z.dead=1}}reap();waveClear()}
/* DIOS F8: un objeto de cada tipo (sin armas ni munición) sobre el personaje. */
const GOD_ITEMS=['pistol','esc','smg','rif','med','med2','coffee','lamp','boots','arm','axe','hachaPiedra','martillo','antorcha','picoPiedra','picoCobre','picoHierro','picoPlata','picoAcero','picoOro','picoCristal','muro','puerta','cama','baldosaMadera','baldosaCemento','baldosaMarmol','baldosaCeramica','log','tablon','piedra','arena','cemento','bloqueMarmol','bloqueArcilla','fibra','tela','yesca','menaCobre','carbon','menaHierro','menaPlata','menaAcero','menaOro','cristalCuarzo','obsidiana','diamante','manzana','pera','naranja','limon','mango','cereza','coco','platano','frutaLunar'];
let godQtyId=null,godQtyN=1;
function godTransfer(id,n){if(!P)return false;const wi=hbWi(id);if(wi>=0&&wi<4){P.mag[wi]=effMag(wi);P.res[wi]=WP[wi].res}const ok=invAdd(id,isUniqueId(id)?1:n);if(ok){sPickup();toast(hbItem(id).n+' al inventario')}else sErr();return ok}
function openGodInv(){if(!godMode||st!=='play')return;hideGameTooltips();const g=$('godInvGrid');g.innerHTML='';g.scrollTop=0;g.onscroll=()=>{$('godTip').hidden=true};GOD_ITEMS.forEach(id=>{const d=document.createElement('div');d.className='god-slot';d.dataset.id=id;const cv=document.createElement('canvas');cv.width=64;cv.height=40;d.appendChild(cv);drawShopIcon(cv,id);const ct=document.createElement('span');ct.className='inv-count';ct.textContent='x100';d.appendChild(ct);d.addEventListener('mouseover',()=>{const tip=$('godTip');tip.textContent=hbItem(id).n;const gr=$('godInv').getBoundingClientRect(),r=d.getBoundingClientRect();tip.style.left=(r.left-gr.left+r.width/2)+'px';tip.style.top=(r.top-gr.top)+'px';tip.hidden=false});d.addEventListener('mouseout',()=>{$('godTip').hidden=true});d.onclick=()=>godTransfer(id,1);d.oncontextmenu=e=>{e.preventDefault();godQtyId=id;godQtyN=1;$('godQtyName').textContent=hbItem(id).n;$('godQtyN').textContent='1';$('godQty').hidden=false};g.appendChild(d)});$('godQty').hidden=true;$('godInv').hidden=false}
function closeGodInv(){$('godInv').hidden=true;$('godQty').hidden=true}
$('godInvClose').onclick=closeGodInv;
$('godQtyMinus').onclick=()=>{godQtyN=godQtyN<=1?100:godQtyN-1;$('godQtyN').textContent=''+godQtyN};
$('godQtyPlus').onclick=()=>{godQtyN=godQtyN>=100?1:godQtyN+1;$('godQtyN').textContent=''+godQtyN};
$('godQtyOk').onclick=()=>{if(godQtyId)godTransfer(godQtyId,godQtyN);$('godQty').hidden=true};
$('godQtyCancel').onclick=()=>{$('godQty').hidden=true};
try{document.addEventListener('keydown',e=>{try{if(e.code==='KeyV'&&godMode&&!$('godInv').hidden){e.preventDefault();for(const id of GOD_ITEMS){if(!invCanAdd(id))break;godTransfer(id,100)}}}catch(err){}})}catch(e){}
/* DIOS (botón 3): explota todos los zombis vivos, a la vez. */
function godBlast(){if(!P)return;let n=0;for(const z of Z){if(z.dead)continue;n++;z.hp=0;z.dead=1;z.kb={vx:(z.x-P.x)*2,vy:(z.y-P.y)*2};blood(z.x,z.y-12,(z.x-P.x)*2,(z.y-P.y)*2,14);for(let i=0;i<10;i++)Pa.push({x:z.x,y:z.y-12,vx:rr(-160,160),vy:rr(-180,40),l:rr(.25,.5),c:['#ffb03a','#ff7a2a','#ffe9a0'][i%3],s:3});flashLight(z.x,z.y-12,90)}if(n){shake=Math.max(shake,6);reap()}toast(n?n+' zombis explotados':'Sin zombis cerca')}
let Pk=[],Sp=[],Bo=[],Dm=[],streak=0,streakT=0,rec={bestWave:0,bestKills:0,bestMoney:0},tileHp={};
const K={l:0,r:0,u:0,d:0,sh:0},PD={x:0,y:0,rx:0,ry:0,fire:0,run:0,rl:0,start:0,connected:false,id:'',prev:{},navDir:'',navT:0,focusEl:null};
const toast=t=>{$('toast').textContent=t;clearTimeout(tt);tt=setTimeout(()=>$('toast').textContent='',1800)};
/* Pantalla de bioma (v2026-11-23e): biome es el id del bioma elegido
   ('playa','desierto','ciudad','jungla','bosque','pantano','lago'). Si
   es distinto de la playa, el jugador empieza en ese bioma: lo busca
   findBiomeSpawn(biome) (la añade la fase de la ciudad en world.js).
   Respaldo: si findBiomeSpawn falta o no encuentra baldosa caminable,
   se empieza en la playa sur de siempre. Sin biome (o 'playa'), igual. */
function newGame(seed,biome,mode){gameMode=mode||'oleadas';if(typeof PILOT_SEED!=='undefined'&&seed===PILOT_SEED&&gameMode==='supervivencia')biome='jungla';startBiomeKey=biome||'aleatorio';buildMap(seed);fruitHarvested={};floorVar={};floorBase={};floorUnder={};floorLast='';floorRot=0;floorMode=null;buildRot=0;Limbs.length=0;deathT=0;deathDelay=0;let sx=spawnTX,sy=spawnTY;if(typeof PILOT_SEED!=='undefined'&&seed===PILOT_SEED&&gameMode==='supervivencia'&&typeof pilotSpawn!=='undefined'&&pilotSpawn){sx=pilotSpawn[0];sy=pilotSpawn[1]}else if(startBiomeKey==='aleatorio'&&typeof randomSpawn==='function'){const s=randomSpawn();sx=s[0];sy=s[1]}else if(biome&&biome!=='playa'&&typeof findBiomeSpawn==='function'){const s=findBiomeSpawn(biome);if(s&&typeof s[0]==='number'&&typeof s[1]==='number'&&M[s[1]]&&WALK_T.includes(M[s[1]][s[0]])){sx=s[0];sy=s[1]}}P={x:sx*T+16,y:sy*T+16,hp:100,st:100,hunger:100,hungerClock:0,runBursts:0,wasRun:false,ammo:0,rl:0,cd:0,dir:2,ph:0,fl:0,hu:0,sd:0,wi:4,own:[1,0,0,0,1],mag:[12,0,0,0,0],res:[48,0,0,0,0],arm:0,lamp:0,boots:0,upg:{dmg:[0,0,0,0,0],mag:[0,0,0,0,0],rel:[0,0,0,0,0]},keys:{},dead:false,dying:false,dismembered:false};Z=[];Bu=[];Pa=[];Pk=[];Sp=[];Bo=[];Dm=[];FxL.length=0;fxQ=1;tileHp={};hordeQueue=[];hordeCap=HORDE_CAP_BASE;hordeFpsT=0;hordeFpsN=0;hordeFpsLowT=0;hordeFpsOkT=0;streak=0;streakT=0;godMode=false;superSpeed=0;calmMode=false;inCave=false;surfaceState=null;$('godMode').hidden=true;gameMin=420;weather='sunny';wxT=wxInterval();Wx=[];wxAcc=0;thunderT=rr(8,18);flash=0;bolt=null;wxWheelOpen=false;timePanelOpen=false;setRainSound();kills=0;money=0;bought=[];inv=Array(INV_N).fill(null);inv[0]={id:gameMode==='supervivencia'?'med':'pistol',n:1};if(gameMode==='supervivencia'){inv[1]={id:'axe',n:1};inv[2]={id:'martillo',n:1}}if(gameMode==='supervivencia'){P.own=[0,0,0,0,0];P.mag=[0,0,0,0,0];P.res=[0,0,0,0,0]}hotbar=Array(HB_N).fill(null);activeHand=1;sel=1;eqArmor=false;eqBoots=false;invTab='inventario';charSub='equipo';invOpen=false;$('inventory').hidden=true;syncInv();renderRec();decals.length=0;chunkCache.clear();$('menu').hidden=$('dead').hidden=$('shop').hidden=$('pause').hidden=$('controls').hidden=$('options').hidden=$('exit').hidden=$('help').hidden=true;$('wxWheel').hidden=$('timePanel').hidden=$('save').hidden=$('saveConfirm').hidden=$('biome').hidden=true;if(typeof window!=='undefined'&&window.__introEnd)window.__introEnd();if(gameMode==='supervivencia'){wave=0;waveTotal=0;waveSpawned=0;survDay=1;st='play';placeCrates();placeMetalCrates();placeCardboard();placeMilitary();placeBarrels();toast('DÍA 1')}else startWave(1);$('wrap').focus();setMenuMusic();syncGodBadge()}
/* ---------- OLEADAS (dificultad Normal: crece de forma constante) ---------- */
/* Oleada n trae 6+n*4 zombis (10, 14, 18...), aparecen más rápido y más
   juntos cuanto más alta es la oleada; los corredores e hinchados son
   más frecuentes y todos son un poco más rápidos. */
/* Cajas originales: se reponen en cada oleada. La cantidad la escala el
   ajuste de recursos (resCount): solo se colocan las primeras N de cada
   lista y las demás se retiran del mapa, para que el ajuste valga también
   en la oleada 1 (buildMap las coloca todas al generar el mapa). */
function crateWet(x,y){return typeof waterPx==='function'&&(waterPx(x*T+16,y*T+16)||waterPx(x*T+16,y*T+30)||waterPx(x*T+6,y*T+30)||waterPx(x*T+26,y*T+30))}
function placeCrates(){const n=resCount(CRATES.length);CRATES.forEach(([x,y],i)=>{if(i<n&&!crateWet(x,y)){delete tileHp[x+','+y];if(M[y][x]!==4){M[y][x]=4;paintTile(x,y)}}else if(M[y][x]===4){M[y][x]=0;paintTile(x,y)}})}
function placeMetalCrates(){const n=resCount(METAL_CRATES.length);METAL_CRATES.forEach(([x,y],i)=>{if(i<n&&!crateWet(x,y)){delete tileHp[x+','+y];if(M[y][x]!==10){M[y][x]=10;paintTile(x,y)}}else if(M[y][x]===10){M[y][x]=0;paintTile(x,y)}})}
function placeCardboard(){const n=resCount(CARDBOARD_CRATES.length);CARDBOARD_CRATES.forEach(([x,y],i)=>{if(i<n&&!crateWet(x,y)){delete tileHp[x+','+y];if(M[y][x]!==17){M[y][x]=17;paintTile(x,y)}}else if(M[y][x]===17){M[y][x]=0;paintTile(x,y)}})}
function placeMilitary(){const n=resCount(MILITARY_CRATES.length);MILITARY_CRATES.forEach(([x,y],i)=>{if(i<n&&!crateWet(x,y)){delete tileHp[x+','+y];if(M[y][x]!==18){M[y][x]=18;paintTile(x,y)}}else if(M[y][x]===18){M[y][x]=0;paintTile(x,y)}})}
function placeBarrels(){for(let y=0;y<MH;y++)for(let x=0;x<MW;x++)if(M[y][x]===9){M[y][x]=0;paintTile(x,y)}
 const want=Math.max(1,Math.round(4*resQty/5));let n=0,g=0;while(n<want&&g++<80){const x=1+(rnd()*(MW-2)|0),y=1+(rnd()*(MH-2)|0);if(M[y][x]===0&&Math.hypot(x-spawnTX,y-spawnTY)>4&&!nearRuin(x,y)&&!crateWet(x,y)){M[y][x]=9;paintTile(x,y);n++}}}
function randSpawnPoint(){/* Muestreo LOCAL: ángulo + distancia 300-900 px desde
   el jugador. El mapa es 600x600: elegir un tile al azar de todo el mapa
   casi nunca caía cerca (0,8% por intento) y el respaldo devolvía tiles
   a miles de px (el zombi tardaba ~10 min en llegar y la oleada no se
   limpiaba). Ahora el zombi nace siempre a 300-900 px del jugador. */
 for(let i=0;i<40;i++){const a=rnd()*6.283185307,d=300+rnd()*600;
  const x=P.x+Math.cos(a)*d,y=P.y+Math.sin(a)*d;
  const tx=Math.floor(x/T),ty=Math.floor(y/T);
  if(tx<1||ty<1||tx>=MW-1||ty>=MH-1)continue;
  if(!WALK_T.includes(M[ty][tx]))continue;
  if(blk(x,y))continue;
  return[x,y]}
 /* Respaldo: el tile caminable más cercano a >300 px (anillos en espiral,
    no un tile al azar del mapa entero). */
 for(let r=10;r<40;r++)for(let k=0;k<24;k++){const a=k/24*6.283185307;
  const x=P.x+Math.cos(a)*r*T,y=P.y+Math.sin(a)*r*T;
  const tx=Math.floor(x/T),ty=Math.floor(y/T);
  if(tx<1||ty<1||tx>=MW-1||ty>=MH-1)continue;
  if(!WALK_T.includes(M[ty][tx]))continue;
  if(blk(x,y))continue;
  return[x,y]}
 return null}
function farSpawn(){const p=randSpawnPoint();return p||[spawnTX*T+16,spawnTY*T+16]}
/* ---------- DISTRIBUCIÓN DE ZOMBIS (v2026-11-24, Parte B) ---------- */
/* 'personaje': el spawn local actual (300-900 px del jugador).
   'uniforme': un bioma al azar (pradera incluida, id 0) y un punto al
     azar dentro de su círculo (BIOMES de world.js); las hordas se
     reparten por todo el mapa.
   'ciudad': 70% dentro del rectángulo de la ciudad (CITY_RECT, el
     mismo de findBiomeSpawn) y 30% repartida por los demás biomas
   (fuera de la ciudad).
   El JEFE sigue con farSpawn (cerca del jugador), sin tocar. */
function sampleBiomePoint(noCity){for(let i=0;i<40;i++){const bid=(rnd()*6)|0;let tx,ty;if(bid===0){tx=1+((rnd()*(MW-2))|0);ty=1+((rnd()*(MH-2))|0)}else{const b=BIOMES[bid-1],a=rnd()*6.283185307,r=Math.sqrt(rnd())*b.r;tx=Math.floor(b.cx+Math.cos(a)*r);ty=Math.floor(b.cy+Math.sin(a)*r)}if(tx<1||ty<1||tx>=MW-1||ty>=MH-1)continue;if(noCity&&tx>=CITY_RECT.x0&&tx<=CITY_RECT.x1&&ty>=CITY_RECT.y0&&ty<=CITY_RECT.y1)continue;if(!WALK_T.includes(M[ty][tx]))continue;if(blk(tx*T+16,ty*T+16))continue;return[tx*T+16,ty*T+16]}return null}
function sampleCityPoint(){for(let i=0;i<40;i++){const tx=CITY_RECT.x0+((rnd()*(CITY_RECT.x1-CITY_RECT.x0+1))|0),ty=CITY_RECT.y0+((rnd()*(CITY_RECT.y1-CITY_RECT.y0+1))|0);if(!WALK_T.includes(M[ty][tx]))continue;if(blk(tx*T+16,ty*T+16))continue;return[tx*T+16,ty*T+16]}return null}
function distSpawnPoint(){if(zombieDist==='personaje')return randSpawnPoint();return sampleBiomePoint(false)||randSpawnPoint()}
function startWave(n){wave=n;waveTotal=Math.max(1,Math.round((6+n*4)*DIFF[diff].wv*densityMult(n)));waveSpawned=0;hordeQueue=[];spawnT=.5;st='play';placeCrates();placeMetalCrates();placeCardboard();placeMilitary();placeBarrels();
 if(n%5===0){waveTotal+=1;waveSpawned=1;const bp=farSpawn(),c=ZT[5];Z.push({x:bp[0],y:bp[1],t:5,hp:c.hp*DIFF[diff].hp,sp:rr(c.sp[0],c.sp[1])*(1+Math.min(wave*.02,.25)),ph:rnd()*6,at:0,kx:0,ky:0,f:0,dir:2,side:1,g:rr(2,8),lc:99,lg:0,slow:0,sc:0,dm:{arm:0,leg:0,head:0},lastW:0});toast('¡JEFE! · OLEADA '+n)}else toast('OLEADA '+n)}
function waveClear(){const b=25+wave*5;money+=b;updateRec();openSaveScreen()}
/* ---------- HORDAS EN GRUPOS (v2026-11-24b) ---------- */
/* Los zombis ya no salen de uno en uno: salen en GRUPOS de 8-12 juntos
   en el mismo punto (a 30-80 px del centro del grupo), un grupo por
   tanda, cada vez más seguido cuanto más alta es la oleada. El tope de
   vivos en pantalla es 120: si se llega al tope, los que faltan esperan
   en hordeQueue (COLA) y salen a medida que el jugador mata. waveSpawned
   solo avanza cuando el zombi se genera de verdad (nunca al encolarlo),
   así el contador del HUD y el fin de oleada siguen correctos.
   AUTOAJUSTE: si los FPS bajan de 45 sostenidos 2 s, el tope baja 20
   (mín. 40); si vuelven a 55+ sostenidos 5 s, el tope sube 20 (máx. 120).
   El JEFE sigue solo con farSpawn (startWave) y la densidad sigue
   mandando el TOTAL por oleada (waveTotal, sin tocar). */
const HORDE_MIN=8,HORDE_MAX=12;
const HORDE_CAP_BASE=120,HORDE_CAP_MIN=40,HORDE_CAP_STEP=20;
const HORDE_FPS_LOW=45,HORDE_FPS_OK=55;
let hordeQueue=[],hordeCap=HORDE_CAP_BASE;
let hordeFpsT=0,hordeFpsN=0,hordeFpsLowT=0,hordeFpsOkT=0;
function hordeFpsTick(dt){hordeFpsT+=dt;hordeFpsN++;
 if(hordeFpsT>=1){const fps=hordeFpsN/hordeFpsT;hordeFpsT=0;hordeFpsN=0;fxQ=fps>=55?1:fps>=40?.65:.4;/* Fase 6: presupuesto de partículas según FPS */
  if(fps<HORDE_FPS_LOW){hordeFpsLowT++;hordeFpsOkT=0;
   if(hordeFpsLowT>=2){hordeCap=Math.max(HORDE_CAP_MIN,hordeCap-HORDE_CAP_STEP);hordeFpsLowT=0}}
  else if(fps>=HORDE_FPS_OK){hordeFpsOkT++;hordeFpsLowT=0;
   if(hordeFpsOkT>=5){hordeCap=Math.min(HORDE_CAP_BASE,hordeCap+HORDE_CAP_STEP);hordeFpsOkT=0}}
  else{hordeFpsLowT=0;hordeFpsOkT=0}}}
/* Tamaño del grupo: 8-12, salvo el último grupo de la oleada, que toma
   el resto. Se evita dejar un resto de 1-7 o de 13-15 (el grupo anterior
   se ajusta para dejar 8, 12 o 16 al último); solo una oleada entera de
   13-15 zombis (p. ej. oleada 2 con densidad 10: 14) sale como un único
   grupo de 13-15, porque no se puede partir en grupos de 8-12. */
function hordeGroupSize(rem){if(rem<=HORDE_MAX)return rem;
 let s=HORDE_MIN+((rnd()*5)|0);const left=rem-s;
 if(left>0&&left<HORDE_MIN)s=rem-HORDE_MIN;
 else if(left>=13&&left<=15){if(rem>=20&&rem<=24)s=rem-12;else s=rem-16}
 if(s<HORDE_MIN)s=rem;return s}
/* Punto de un miembro del grupo: 30-80 px del centro, en tile
   caminable y sin bloque; si no hay sitio, el centro del grupo. */
function hordeMemberPoint(cx,cy){for(let i=0;i<8;i++){const a=rnd()*6.283185307,d=30+rnd()*50;
  const x=cx+Math.cos(a)*d,y=cy+Math.sin(a)*d;
  const tx=Math.floor(x/T),ty=Math.floor(y/T);
  if(tx<1||ty<1||tx>=MW-1||ty>=MH-1)continue;
  if(!WALK_T.includes(M[ty][tx]))continue;
  if(blk(x,y))continue;return[x,y]}return[cx,cy]}
/* Forma un grupo: elige UN punto con distSpawnPoint (respeta la
   distribución actual) y encola sus miembros. Devuelve cuántos encoló. */
function enqueueHordeGroup(){const rem=waveTotal-waveSpawned-hordeQueue.length;
 if(rem<=0)return 0;const pt=distSpawnPoint();if(!pt)return 0;
 const n=hordeGroupSize(rem);
 for(let i=0;i<n;i++){const m=hordeMemberPoint(pt[0],pt[1]);hordeQueue.push({x:m[0],y:m[1]})}
 return n}
/* Saca de la cola mientras haya hueco bajo el tope. Solo aquí avanza
   waveSpawned: el zombi cuenta cuando nace de verdad. */
function drainHordeQueue(){while(hordeQueue.length&&Z.length<hordeCap){
 const j=hordeQueue.shift();if(spawnZAt(j.x,j.y))waveSpawned++}}
function spawnZAt(x,y,forceT){const q=rnd(),rC=Math.min(.22+wave*.02,.35),bC=rC+Math.min(.16+wave*.015,.28),tC=bC+(wave>=3?Math.min(.04+(wave-3)*.02,.12):0),sC=tC+(wave>=1?Math.min(.03+(wave-1)*.015,.10):0),eC=sC+(wave>=2?Math.min(.05+(wave-2)*.015,.12):0),t=forceT!==undefined?forceT:(q<rC?1:q<bC?2:q<tC?3:q<sC?4:q<eC?6:0),c=ZT[t];Z.push({x,y,t,hp:c.hp*DIFF[diff].hp,sp:rr(c.sp[0],c.sp[1])*(1+Math.min(wave*.02,.25)),ph:rnd()*6,at:0,kx:0,ky:0,f:0,dir:2,side:rnd()<.5?-1:1,g:rr(2,8),lc:rr(0,1.5),lg:0,slow:0,sc:rr(1,2),dm:{arm:0,leg:0,head:0},lastW:0});return true}
/* Supervivencia: zombis solo de noche (19:00-05:00), de a poquitos y
   cerca del jugador; más noche = más seguido, más días = más cantidad
   y más tipos. */
function survIsNight(){const t=(gameMin-1140+1440)%1440;return t<=600}
function survNightIntensity(){const t=(gameMin-1140+1440)%1440;if(t>600)return 0;return Math.sin(Math.PI*t/600)}
function survSpawnPoint(){for(let i=0;i<40;i++){const a=rnd()*6.283185307,d=260+rnd()*220;const x=P.x+Math.cos(a)*d,y=P.y+Math.sin(a)*d;const tx=Math.floor(x/T),ty=Math.floor(y/T);if(tx<1||ty<1||tx>=MW-1||ty>=MH-1)continue;if(!WALK_T.includes(M[ty][tx]))continue;if(blk(x,y))continue;return[x,y]}return randSpawnPoint()}
function survZombieType(){const pool=[[0,10]];if(survDay>=2)pool.push([1,3+survDay*.2]);if(survDay>=3){pool.push([2,2.5]);pool.push([4,2])}if(survDay>=4)pool.push([6,2]);if(survDay>=5)pool.push([3,.8+survDay*.1]);let tot=0;for(const e of pool)tot+=e[1];let r=rnd()*tot;for(const e of pool){r-=e[1];if(r<=0)return e[0]}return 0}
function survSpawnTick(dt){const inten=survNightIntensity();if(inten<=0)return;spawnT-=dt;const cap=Math.min(6+survDay*2,30);if(Z.filter(z=>!z.dead).length>=cap)return;const iv=Math.max(1.1,5.5-inten*2.8-Math.min(survDay,12)*.22);if(spawnT<=0){spawnT=iv;const pt=survSpawnPoint();if(pt)spawnZAt(pt[0],pt[1],survZombieType())}}
function spawnZ(){for(let i=0;i<30;i++){const pt=distSpawnPoint();if(!pt)continue;return spawnZAt(pt[0],pt[1])}return false}
const blk=(x,y)=>sol(x-6,y-5)||sol(x+6,y-5)||sol(x-6,y+2)||sol(x+6,y+2)||(inCave&&typeof caveRiverAt==='function'&&(caveRiverAt(x-6,y+16)||caveRiverAt(x+6,y+16)||caveRiverAt(x-6,y+21)||caveRiverAt(x,y+21)||caveRiverAt(x+6,y+21)));
/* Junto a vallas y puertas el personaje baja unos píxeles más: la parte
   alta de la baldosa (10 px) no bloquea al personaje, así al acercarse
   del todo hacia abajo se le ve la parte superior sobre la cerca. */
const solP=(x,y)=>{const tx=Math.floor(x/T),ty=Math.floor(y/T);const t=M[ty]&&M[ty][tx];if(t===90&&[1,2,4].includes(wallRot[tx+','+ty]))return true;if(t===90||t===92){const n=M[ty-1]&&M[ty-1][tx];if(n===90||n===92)return true;return (y-ty*T)>=14}return sol(x,y)};
/* Agua visual por píxel: el borde suave de lagos, pozas y río puede entrar
   en una baldosa de tierra; para el jugador manda lo que se ve, no solo el
   tile. Los puentes (38) y las baldosas colocadas (94-97) sí se pisan. */
const waterPx=(x,y)=>{const tx=Math.floor(x/T),ty=Math.floor(y/T);const t=M[ty]&&M[ty][tx];if(t===38||(t>=94&&t<=97))return false;if(t===19||t===37||t===39||t===40||t===43)return true;if(inCave)return typeof caveRiverAt==='function'&&caveRiverAt(x,y);if(typeof LAKE!=='undefined'&&typeof lakeR==='function'){const dx=x-LAKE.cx*T,dy=y-LAKE.cy*T;if(Math.hypot(dx,dy)<lakeR(Math.atan2(dy,dx)))return true}if(typeof swampPools!=='undefined'&&typeof poolWob==='function'){for(const p of swampPools){const dx=(x/T-p.cx)/p.r,dy=(y/T-p.cy)/p.r;if(Math.abs(dx)<1.6&&Math.abs(dy)<1.6&&Math.hypot(dx,dy)<poolWob(p,Math.atan2(dy,dx)))return true}}if(typeof riverTop==='function'&&typeof riverBot==='function'&&x>=24*T&&x<=234*T&&y>riverTop(x)&&y<riverBot(x))return true;if(typeof streamRows!=='undefined'&&streamRows.length){const j=Math.floor(y/T)-streamRows[0][0];for(let jj=j-1;jj<=j+1;jj++){if(jj<0||jj>=streamRows.length)continue;const r=streamRows[jj];if(x>=r[1]*T-23&&x<(r[2]+1)*T+23)return true}}if(typeof islandR==='function'){const dx=x-islandCX,dy=y-islandCY;if(Math.hypot(dx,dy)>=islandR(Math.atan2(dy,dx)))return true}return false};
/* Los pies del sprite llegan hasta y+22: si un pie tocaría agua, no avanza. */
const blkP=(x,y)=>solP(x-6,y-5)||solP(x+6,y-5)||solP(x-6,y+2)||solP(x+6,y+2)||waterPx(x-6,y+16)||waterPx(x+6,y+16)||waterPx(x-6,y+21)||waterPx(x,y+21)||waterPx(x+6,y+21);
const mv=(e,dx,dy)=>{const b=(e===P&&godMode&&godNoclip)?(e.x+dx<0||e.y+dy<0||e.x+dx>=MW*T||e.y+dy>=MH*T):(e===P?blkP(e.x+dx,e.y+dy):blk(e.x+dx,e.y+dy));if(!b){e.x+=dx;e.y+=dy;return 1}return 0};
/* Mover en pasos de máx 16 px: mv solo comprueba el DESTINO, y a 2500 px/s
   un paso es de ~42 px (60 fps) — sin subdividir, se saltaría por encima
   de una pared de 1 tile (32 px). Solo lo usa el movimiento a
   supervelocidad; el resto del juego sigue con mv como siempre. */
function mvSteps(e,dx,dy){const d=Math.max(Math.abs(dx),Math.abs(dy));const n=Math.max(1,Math.ceil(d/16));let ok=0;for(let i=0;i<n;i++){if(mv(e,dx/n,dy/n))ok=1;else break}return ok}
const d4=(dx,dy)=>Math.abs(dx)>Math.abs(dy)?(dx>0?1:3):(dy>0?2:0);
/* ---------- TALA DE ÁRBOLES (supervivencia) ----------
   Solo los árboles tocados guardan estado; el resto no gasta nada.
   5-10 taladas por árbol (determinista por tile), temblor y hojitas
   por talada, caída inclinándose lejos del jugador, pila de 4-5
   troncos recogible con E, y rebrote lejos de pantalla. */
const AXE_DMG=18,AXE_RATE=.55,AXE_RANGE=58;
const MELEE_DMG={axe:18,hachaPiedra:22,martillo:14,picoCobre:16,picoHierro:20};
const MELEE_NAME={axe:'HACHA',hachaPiedra:'HACHA DE PIEDRA',martillo:'MARTILLO',picoCobre:'PICO DE COBRE',picoHierro:'PICO DE HIERRO'};
function activeMeleeId(){const h=hotbar[activeHand];return h&&MELEE_DMG[h.id]!==undefined?h.id:null}
let treeState={},logPiles=[],leafGround=[],playT=0;
const TREE_LEAF={roble:'#3f7a34',pino:'#2c5a34',palmera:'#4a9a44',sauce:'#6aa84a',ceiba:'#3a7a3a',abedul:'#7ab84a',cipres:'#3a6a44',saguaro:'#5a9a5a',mezquite:'#7a9a4a',datilera:'#5aa84a',alamo:'#6ab84a',caoba:'#2f6a30',bambu:'#7ac84a',manglar:'#3a7a44',jacaranda:'#8a6ac8',platano:'#5ab84a'};
const TREE_WOOD={roble:'#6b4423',pino:'#5a3a20',palmera:'#a8804a',sauce:'#8a6a3a',ceiba:'#7a4a2a',abedul:'#d8cfc0',cipres:'#6a4a30',saguaro:'#5a9a5a',mezquite:'#6a4a2a',datilera:'#a8804a',alamo:'#c9b896',caoba:'#7a2f1a',bambu:'#b8c86a',manglar:'#5a3a2a',jacaranda:'#8a6a4a',platano:'#a8804a'};
function treeKey(tx,ty){return tx+','+ty}
function meleeSwing(){
 if(!P||P.cd>0||P.rl>0||P.dead)return;P.cd=AXE_RATE;P.useT=.3;P.useKind='axe';
 /* Enemigo en el arco del hachazo. */
 let best=null,bd=1e9;
 for(const z of Z){if(z.dead)continue;const dx=z.x-P.x,dy=(z.y-12)-(P.y-12),d=Math.hypot(dx,dy);
  if(d<AXE_RANGE+ZT[z.t].r){let da=Math.abs(Math.atan2(dy,dx)-aim);if(da>Math.PI)da=2*Math.PI-da;
   if(da<Math.PI/3&&d<bd){bd=d;best=z}}}
 const _md=MELEE_DMG[activeMeleeId()]||AXE_DMG;
 if(best){best.hp-=_md;best.f=.1;best.lastW=4;sGrowlHurt();dmgNum(best.x,best.y-12,_md,best);
  best.kx+=Math.cos(aim)*130;best.ky+=Math.sin(aim)*130;
  blood(best.x,best.y-12,Math.cos(aim)*60,Math.sin(aim)*60,7);sHit();
  if(best.hp<=0){best.dead=1;best.kb={vx:Math.cos(aim)*130,vy:Math.sin(aim)*130}}else tryDismemberZombie(best,4,false);
  return}
 if(activeMeleeId()!=='axe'&&activeMeleeId()!=='hachaPiedra')return; /* solo las hachas talan */
 /* Árbol cercano en la dirección del hachazo. */
 const ptx=Math.floor(P.x/T),pty=Math.floor(P.y/T);let bt=null,btd=1e9;
 for(let ty=pty-1;ty<=pty+1;ty++)for(let tx=ptx-1;tx<=ptx+1;tx++){ /* solo baldosas vecinas: al lado o al frente */
  if(tx<0||ty<0||tx>=MW||ty>=MH)continue;if(!TREE_TILES.includes(M[ty][tx])||M[ty][tx]===33)continue; /* el cactus (33) no se tala */
  const bx=tx*T+16,by=ty*T+30,dx=bx-P.x,dy=by-P.y,d=Math.hypot(dx,dy);
  if(d>56)continue;
  let da=Math.abs(Math.atan2(dy,dx)-aim);if(da>Math.PI)da=2*Math.PI-da;
  if(da<1.2&&d<btd){btd=d;bt=[tx,ty]}}
 if(bt)chopTree(bt[0],bt[1]);
}
function chopTree(tx,ty){
 if(M[ty][tx]===33)return; /* el cactus no se tala */
 const k=treeKey(tx,ty);let st=treeState[k];
 if(!st){st=treeState[k]={hits:0,need:5+Math.floor(hs(tx,ty,77)*6),shake:0,falling:false,ang:0,dir:1,dead:false,regrowAt:0,tile:M[ty][tx]}}
 if(st.falling||st.dead)return;
 st.hits++;st.shake=.3;playAU('talar'+(1+Math.floor(Math.random()*4)));
 const sp=M[ty][tx]===30?'platano':treeSpecies(M[ty][tx],tx,ty);
 const bx=tx*T+16,by=ty*T+30,lc=TREE_LEAF[sp]||'#4a8a3a';
 for(let i=0;i<5;i++)Pa.push({x:bx+rr(-14,14),y:by-rr(30,70),vx:rr(-24,24),vy:rr(18,42),l:rr(.7,1.3),c:lc,s:2,k:'l'});
 /* Hojitas en el suelo: pocas por árbol, las viejas desaparecen. */
 leafGround.push({x:bx+rr(-18,18),y:by+rr(-4,8),c:lc,l:9,tx,ty});
 const mine=leafGround.filter(l=>l.tx===tx&&l.ty===ty);
 if(mine.length>5)leafGround.splice(leafGround.indexOf(mine[0]),1);
 if(leafGround.length>140)leafGround.splice(0,leafGround.length-140);
 if(st.hits>=st.need){st.falling=true;st.fallDelay=1.3;st.ang=0;st.dir=P.x<bx?1:-1;playAU('treeFall')}
}
function fellTree(tx,ty,st){
 st.dead=true;st.falling=false;st.regrowAt=playT+180;
 const sp=st.tile===30?'platano':treeSpecies(st.tile,tx,ty);
 const soil0=groundSoil(tx,ty);const cnt={};let bestG=soil0==='sand'?32:soil0==='swamp'?41:0,bestN=0;
 for(let j=ty-1;j<=ty+1;j++)for(let i=tx-1;i<=tx+1;i++){if(i===tx&&j===ty)continue;const n=M[j]&&M[j][i];if([0,1,6,7,13,20,32,41].includes(n)){cnt[n]=(cnt[n]||0)+1;if(cnt[n]>bestN){bestN=cnt[n];bestG=n}}}
 if(fruitReady(tx,ty))dropFruits(tx,ty);
 M[ty][tx]=bestG;paintTile(tx,ty);
 logPiles.push({x:tx*T+16,y:ty*T+30,n:4+Math.floor(hs(tx,ty,99)*2),sp});
 if(Math.random()<0.4)Pk.push({x:tx*T+16+rr(-12,12),y:ty*T+30+rr(-4,8),kind:'res',id:'yesca',n:1});
 toast('Árbol talado · E para recoger troncos');
}
function treeTick(dt){
 playT+=dt;
 for(const k in treeState){const st=treeState[k];const[tx,ty]=k.split(',').map(Number);
  if(st.shake>0)st.shake-=dt;
  if(st.falling){if(st.fallDelay>0){st.fallDelay-=dt;st.shake=Math.max(st.shake,.12)}else{st.ang+=dt*(0.5+Math.abs(st.ang)*1.6);if(Math.abs(st.ang)>=1.45)fellTree(tx,ty,st)}}
  else if(st.dead&&playT>=st.regrowAt){
   if(Math.hypot(P.x-(tx*T+16),P.y-(ty*T+30))>900){M[ty][tx]=st.tile;paintTile(tx,ty);delete treeState[k]}}}
 for(let i=leafGround.length-1;i>=0;i--){leafGround[i].l-=dt;if(leafGround[i].l<=0)leafGround.splice(i,1)}
}

/* ---------- CONSTRUCCIÓN (solo supervivencia) ---------- */
let wallHp={},wallRot={},wallOff={},wallMax={},buildMode=false,buildRot=0,wallLast='',buildLatch=false,buildMsg='',buildMsgT=0,buildMsgAge=0,buildMsgX=0,buildMsgY=0;const BUILD_MSG_T=3.7;function setBuildMsg(t){buildMsg=t;buildMsgT=BUILD_MSG_T;buildMsgAge=0;buildMsgX=mx;buildMsgY=my}
const BUILD_ROT_SEQ=[0,1];function cycleBuildRot(d){const i=BUILD_ROT_SEQ.indexOf(buildRot);buildRot=BUILD_ROT_SEQ[((i<0?0:i)+(d>0?1:BUILD_ROT_SEQ.length-1))%BUILD_ROT_SEQ.length]}
try{document.addEventListener('keydown',e=>{if((buildMode||floorMode)&&(e.code==='Comma'||e.code==='Period')){e.preventDefault();if(buildMode)cycleBuildRot(e.code==='Period'?1:-1);else floorRot=(floorRot+(e.code==='Period'?1:4))%5}})}catch(e){}
const WALL_HP=120;
/* Dureza de muros: madera 10; máxima 50 (ningún enemigo la derriba).
   A más dureza, menos daño de zombi por golpe. */
const WALL_HARDNESS={madera:10};
function wallHardness(tx,ty){const t=M[ty]&&M[ty][tx];if(t===90||t===92||t===93)return WALL_HARDNESS.madera;return 0}
function hammerEquipped(){return (hotbar[0]&&hotbar[0].id==='martillo')||(hotbar[1]&&hotbar[1].id==='martillo')}
function toggleBuildMode(){if(gameMode!=='supervivencia')return;if(!hammerEquipped()){toast('Equipa el martillo para construir');return}if(!buildMode&&invCount('muro')<1){toast('Fabrica un muro de madera');return}buildMode=!buildMode;if(buildMode)doorMode=false;if(!buildMode)hideRepairSign()}
function buildTileAtMouse(){const wx=mx+camX,wy=my+camY;return[Math.floor(wx/T),Math.floor(wy/T)]}
function _tileOnDryLand(tx,ty){const t=M[ty]&&M[ty][tx];if(t===19||t===37||t===39||t===40||t===43)return false;for(const px of[tx*T+1,tx*T+T-1])for(const py of[ty*T+1,ty*T+T-1]){const dx=px-islandCX,dy=py-islandCY;if(Math.hypot(dx,dy)>=islandR(Math.atan2(dy,dx)))return false}if(typeof lakeIn==='function'&&lakeIn(tx,ty))return false;if(typeof riverIn==='function'&&riverIn(tx,ty))return false;if(typeof swampPools!=='undefined'&&typeof poolIn==='function'&&swampPools.some(p=>poolIn(p,tx,ty)))return false;return true}
function _nearBeachOrRiver(tx,ty){for(let dy=-10;dy<=10;dy++)for(let dx=-10;dx<=10;dx++){const d=Math.hypot(dx,dy);if(d>10)continue;const t=M[ty+dy]&&M[ty+dy][tx+dx];if(t===19||t===20)return true;if(d<=5&&(t===37||(typeof riverIn==='function'&&riverIn(tx+dx,ty+dy))))return true}return false}
function _nearCave(tx,ty){for(let dy=-5;dy<=5;dy++)for(let dx=-5;dx<=5;dx++){if(Math.hypot(dx,dy)>5)continue;const t=M[ty+dy]&&M[ty+dy][tx+dx];if(t===80||t===81)return true}return false}
function _tileBuildSafe(tx,ty){return _tileOnDryLand(tx,ty)&&!_nearBeachOrRiver(tx,ty)&&!_nearCave(tx,ty)}
function tileBuildable(tx,ty){if(inCave||tx<1||ty<1||tx>=MW-1||ty>=MH-1)return false;if(!_tileBuildSafe(tx,ty))return false;const ptx=Math.floor(P.x/T),pty=Math.floor(P.y/T);if(Math.hypot(tx-ptx,ty-pty)>5)return false; /* máximo 5 tiles a la redonda del personaje */const t=M[ty][tx];if(![0,1,6,7,11,12,13,16,20,32,41,44,48,49,50,54,55,58,59,60].includes(t))return false;const cx=tx*T+16,cy=ty*T+16;if(Math.hypot(P.x-cx,P.y-cy)<24)return false;for(const z of Z)if(!z.dead&&Math.hypot(z.x-cx,z.y-cy)<26)return false;return true}
let doorLatch=false,doorMode=false;
function toggleDoorMode(){if(gameMode!=='supervivencia')return;doorMode=!doorMode;doorLatch=true;if(doorMode)buildMode=false}
function _doorOk(tx,ty){
 if(!M[ty]||tx<1||ty<1||tx>=MW-1||ty>=MH-1)return false;
 if(Math.hypot(tx-Math.floor(P.x/T),ty-Math.floor(P.y/T))>5)return false;
 if(!_tileBuildSafe(tx,ty))return false;
 const k=tileKind(tx,ty);
 if(k!=='suelo'&&k!=='caida'&&k!=='valla')return false;
 if(_tileBlockedByEntity(tx,ty))return false;
 return true;
}
const doorPending={};
function toggleDoorAt(tx,ty){const t=M[ty]&&M[ty][tx];if(t!==92&&t!==93)return;const k=tx+','+ty;if(doorPending[k])return;doorPending[k]=true;playAU(t===92?'doorOpen':'doorClose');setTimeout(()=>{delete doorPending[k];if(M[ty]&&M[ty][tx]===t){M[ty][tx]=t===92?93:92;paintTile(tx,ty)}},900)}
function doorTick(){
 if(st!=='play'||gameMode!=='supervivencia'||inCave){doorMode=false;return}
 const down=md&&dev==='kb';if(!down){doorLatch=false;return}
 if(doorLatch||_mouseOverUI)return;
 const[tx,ty]=buildTileAtMouse();
 const t=M[ty]&&M[ty][tx];
 const near=Math.hypot(tx-Math.floor(P.x/T),ty-Math.floor(P.y/T))<=2;
 if((t===92||t===93)&&near){const _hb=hotbar[activeHand];if(_hb&&isWeaponId(_hb.id))return;doorLatch=true;toggleDoorAt(tx,ty);return}
 if(doorMode&&invCount('puerta')>0){
  doorLatch=true;
  if(!_doorOk(tx,ty)){setBuildMsg('DEBES CONSTRUIR CERCA O EN UN TERRENO SIN OBSTÁCULOS');return}
  M[ty][tx]=92;wallMax[tx+','+ty]=120;wallHp[tx+','+ty]=120;delete wallRot[tx+','+ty];delete wallOff[tx+','+ty];paintTile(tx,ty);paintTile(tx-1,ty);paintTile(tx+1,ty);paintTile(tx,ty-1);paintTile(tx,ty+1);invRemove('puerta',1);sPickup();P.useT=.3;P.useKind='pick';if(invCount('puerta')<=0)doorMode=false;
 }
}

let dismantleTarget=null,dismantleFrom=null,dismantleKind='wall';
function dismantleEl(){let el=$('dismantleBtn');if(el)return el;el=document.createElement('div');el.id='dismantleBtn';el.style.cssText='position:absolute;width:44px;height:44px;background:#efe0bd;border:3px solid #6b4423;border-radius:6px;display:none;z-index:3;cursor:pointer;pointer-events:auto';const cv=document.createElement('canvas');cv.width=64;cv.height=64;cv.style.cssText='width:100%;height:100%';const c=cv.getContext('2d');const R=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};R(8,10,26,12,'#5a5a62');R(8,10,26,4,'#9a9aa6');R(18,22,6,26,'#8a5f30');R(18,22,2,26,'#6b4423');R(36,34,20,8,'#9a9aa6');R(50,28,8,20,'#9a9aa6');R(50,28,8,6,'#efe0bd');R(38,38,16,3,'#5a5a62');el.appendChild(cv);const tip=document.createElement('span');tip.textContent='DESMONTAR';tip.style.cssText='position:absolute;left:50%;top:-26px;transform:translateX(-50%);background:#1a0d05;color:#fff3d0;font:700 11px Oswald,sans-serif;padding:2px 8px;border-radius:4px;display:none;white-space:nowrap';el.appendChild(tip);el.onmouseover=()=>{tip.style.display='block'};el.onmouseout=()=>{tip.style.display='none'};el.onclick=()=>{if(!dismantleTarget)return;const[tx,ty]=dismantleTarget;const kind=dismantleKind;playAU(Math.random()<.5?'breakWood1':'breakWood2');el.style.display='none';dismantleTarget=null;setTimeout(()=>{const k=tx+','+ty;if(kind==='floor'){const ft=floorAt(tx,ty);if(M[ty][tx]>=94&&M[ty][tx]<=97){const fb=floorBase[k];M[ty][tx]=(fb===undefined||fb>=94&&fb<=97)?0:fb}delete floorUnder[k];delete floorVar[k];delete floorBase[k];paintTile(tx,ty);paintTile(tx-1,ty);paintTile(tx+1,ty);paintTile(tx,ty-1);paintTile(tx,ty+1);if(ft)invAdd(FLOOR_ITEM[ft],1);sPickup();return}const soil=groundSoil(tx,ty);M[ty][tx]=soil==='sand'?32:soil==='swamp'?41:0;delete wallHp[k];delete wallRot[k];delete wallMax[k];delete wallOff[k];paintTile(tx,ty);paintTile(tx-1,ty);paintTile(tx+1,ty);paintTile(tx,ty-1);paintTile(tx,ty+1);invAdd('log',2);sPickup()},80)};$('wrap').appendChild(el);return el}
function showDismantle(tx,ty,kind){const el=dismantleEl();dismantleKind=kind||'wall';dismantleTarget=[tx,ty];dismantleFrom=[Math.floor(P.x/T),Math.floor(P.y/T)];const wr=$('wrap').getBoundingClientRect();el.style.left=((tx*T+16-camX)/VW*wr.width-22)+'px';el.style.top=((ty*T-camY)/VH*wr.height-50)+'px';el.style.display='block'}
function hideDismantle(){dismantleTarget=null;dismantleFrom=null;dismantleKind='wall';const el=$('dismantleBtn');if(el)el.style.display='none'}
const FLOOR_TILE={baldosaMadera:94,baldosaCemento:95,baldosaMarmol:96,baldosaCeramica:97};
let floorMode=null,floorLatch=false,floorRot=0,floorVar={},floorBase={},floorUnder={},floorLast='';
const FLOOR_ITEM={94:'baldosaMadera',95:'baldosaCemento',96:'baldosaMarmol',97:'baldosaCeramica'};
function floorAt(tx,ty){const t=M[ty]&&M[ty][tx];if(t>=94&&t<=97)return t;return floorUnder[tx+','+ty]||0}
const FLOOR_RECTS=[[0,0,32,32],[0,0,10,32],[22,0,10,32],[0,0,32,10],[0,22,32,10]];
function floorOk(tx,ty){const t=M[ty]&&M[ty][tx];if(t===undefined||inCave)return false;if(Math.hypot(tx-Math.floor(P.x/T),ty-Math.floor(P.y/T))>5)return false;if([19,37,39,40,43,82,83,84,85,86,87,88,89].includes(t))return false;return _tileBuildSafe(tx,ty)}
function floorTick(){
 if(st!=='play'||gameMode!=='supervivencia'||inCave)return;
 const hand=hotbar[activeHand];
 // recolección con pico: arena en arena, arcilla en pantano
 if(hand&&(hand.id==='picoCobre'||hand.id==='picoHierro')&&md&&!floorLatch){
  const[tx,ty]=buildTileAtMouse();const t=M[ty]&&M[ty][tx];
  if(Math.hypot(tx-Math.floor(P.x/T),ty-Math.floor(P.y/T))<=2){
   if(t===32){invAdd('arena',1);sPickup();floorLatch=true;P.useT=.3}
   else if(t===41){invAdd('bloqueArcilla',1);sPickup();floorLatch=true;P.useT=.3}
   else if(t===5){invAdd(Math.random()<.2?'bloqueMarmol':'piedra',1);sPickup();floorLatch=true;P.useT=.3}
  }
 }
 if(!md){floorLatch=false;floorLast=''}
 if(!floorMode)return;
 if(invCount(floorMode)<=0){floorMode=null;return}
 const[tx,ty]=buildTileAtMouse();const ok=floorOk(tx,ty);
 const fk=tx+','+ty;if(md&&ok&&(!floorLatch||floorLast!==fk)){floorLatch=true;floorLast=fk;const ft=FLOOR_TILE[floorMode];if(!(floorAt(tx,ty)===ft&&(floorVar[fk]||0)===floorRot)){const old=M[ty][tx];if(old>=94&&old<=97||WALK_T.includes(old)){floorBase[fk]=old>=94&&old<=97?(floorBase[fk]===undefined?0:floorBase[fk]):old;M[ty][tx]=ft;delete floorUnder[fk]}else{floorUnder[fk]=ft;floorBase[fk]=old}floorVar[fk]=floorRot;paintTile(tx,ty);paintTile(tx-1,ty);paintTile(tx+1,ty);paintTile(tx,ty-1);paintTile(tx,ty+1);invRemove(floorMode,1);playAU('hitWood')}}
}
function drawGhostTile(tx,ty,ok){const c=$('cv');if(!c)return;const x=tx*T-camX,y=ty*T-camY;X.save();X.globalAlpha=.45;X.fillStyle=ok?'#2f7a3a':'#c8283c';X.fillRect(x,y,T,T);X.restore()}
function buildTick(){if(inCave){buildMode=false;doorMode=false;floorMode=null;buildLatch=false;if(typeof hideDismantle==='function')hideDismantle();return}floorTick();if(dismantleTarget){const[dx,dy]=dismantleTarget;const ptx=Math.floor(P.x/T),pty=Math.floor(P.y/T);const menuAbierto=st!=='play'||invOpen||document.querySelector('.ov:not([hidden])');if(menuAbierto||!hammerEquipped()||Math.max(Math.abs(dx-ptx),Math.abs(dy-pty))>1||(dismantleFrom&&(dismantleFrom[0]!==ptx||dismantleFrom[1]!==pty)))hideDismantle()}repairTick();updateRotateHint();doorTick();if(repairSignT>0){if(repairTarget&&!repairNear(repairTarget[0],repairTarget[1]))hideRepairSign();repairSignT-=1/60;repairSignAge+=1/60;const el=$('repairSign');if(el&&!el.hidden)el.style.opacity=String(Math.min(repairSignAge/.3,repairSignT/.5,1));if(repairSignT<=0)hideRepairSign()}if(buildMsgT>0){buildMsgT=Math.max(0,buildMsgT-1/60);buildMsgAge+=1/60}if(gameMode!=='supervivencia'){buildMode=false;return}if(!buildMode||st!=='play'){buildLatch=false;return}if(!hammerEquipped()){buildMode=false;return}
 const down=md&&dev==='kb';if(!down){buildLatch=false;wallLast='';return}const[tx,ty]=buildTileAtMouse();const _wk=tx+','+ty;if(buildLatch&&wallLast===_wk)return;buildLatch=true;wallLast=_wk;const n=invCount('muro');
 if(n<1){setBuildMsg('NECESITAS UN MURO DE MADERA');return}
 const _ptx=Math.floor(P.x/T),_pty=Math.floor(P.y/T);if(Math.hypot(tx-_ptx,ty-_pty)>5){setBuildMsg('DEBES CONSTRUIR CERCA O EN UN TERRENO SIN OBSTÁCULOS');return}
 if(!tileBuildable(tx,ty)&&!_gapTile(tx,ty)&&!_wideOk(tx,ty)&&!_profileOk(tx,ty)&&!_wallReplaceOk(tx,ty)){setBuildMsg('DEBES CONSTRUIR CERCA O EN UN TERRENO SIN OBSTÁCULOS');return}
 const _wasWall=M[ty][tx]===90;if(_wasWall&&wallRot[tx+','+ty]===buildRot)return;const _hN=M[ty][tx-1]===90||M[ty][tx+1]===90,_vN=(M[ty-1]&&M[ty-1][tx]===90)||(M[ty+1]&&M[ty+1][tx]===90);M[ty][tx]=90;wallMax[tx+','+ty]=Math.round(90+Math.random()*70);wallHp[tx+','+ty]=wallMax[tx+','+ty];wallRot[tx+','+ty]=buildRot;delete wallOff[tx+','+ty];paintTile(tx,ty);paintTile(tx-1,ty);paintTile(tx+1,ty);paintTile(tx,ty-1);paintTile(tx,ty+1);if(!_wasWall)invRemove('muro',1);sPickup();P.useT=.3;P.useKind='pick';if(invCount('muro')<=0)buildMode=false}

let repairTarget=null;
let _mouseOverUI=false;try{document.addEventListener('mousemove',e=>{try{_mouseOverUI=!!(e.target&&e.target.closest&&e.target.closest('#hotbar,.hud,#itemFeed,#repairSign,#rotateHint,button,.ov'))}catch(err){}})}catch(e){}
function hideRotateHint(){const el=$('rotateHint');if(el)el.hidden=true}
function hideGameTooltips(){hideRotateHint();['hbTip','godTip','godBarTip','craftTip','invTip'].forEach(id=>{const el=$(id);if(el)el.hidden=true});if(typeof hideDismantle==='function')hideDismantle();if(typeof hideRepairSign==='function')hideRepairSign()}
function updateRotateHint(){const el=$('rotateHint');if(!el)return;if((!buildMode&&!floorMode)||st!=='play'||invOpen||_mouseOverUI||document.querySelector('.ov:not([hidden])')){el.hidden=true;return}const wr=$('wrap').getBoundingClientRect();el.style.left=Math.min(wr.width-220,(mx+18)/VW*wr.width)+'px';el.style.top=Math.max(4,(my-46)/VH*wr.height)+'px';el.hidden=false}
function wallNeighborCount(tx,ty){let c=0;if(M[ty]&&M[ty][tx-1]===90)c++;if(M[ty]&&M[ty][tx+1]===90)c++;if(M[ty-1]&&M[ty-1][tx]===90)c++;if(M[ty+1]&&M[ty+1][tx]===90)c++;return c}
function _isProfileWall(tx,ty){const r=wallRot[tx+','+ty];return !!(M[ty]&&M[ty][tx]===90&&(r===1||r===2||r===4))}
function _isFrontalWall(tx,ty){const r=wallRot[tx+','+ty];return !!(M[ty]&&M[ty][tx]===90&&(!r||r===3))}
/* Método 2 (puente exacto por vecinos): un hueco recto o de esquina de
   una baldosa se cierra colocando la valla normal; «Arreglar valla» solo
   sale en la valla caída (91) y en el huequito angosto de esquina, donde
   los tramos se tocan en diagonal y la baldosa puente tiene un vecino
   ortogonal y uno diagonal. */
function _wallAt(tx,ty){return !!(M[ty]&&M[ty][tx]===90)}
function _bridgeKind(tx,ty){
 const L=_wallAt(tx-1,ty),R=_wallAt(tx+1,ty),U=_wallAt(tx,ty-1),D=_wallAt(tx,ty+1);
 if((L&&R)||(U&&D))return 'straight';
 if((U||D)&&(L||R))return 'corner';
 const ow=[],dw=[];
 if(L)ow.push([tx-1,ty]);if(R)ow.push([tx+1,ty]);if(U)ow.push([tx,ty-1]);if(D)ow.push([tx,ty+1]);
 if(_wallAt(tx-1,ty-1))dw.push([tx-1,ty-1]);if(_wallAt(tx+1,ty-1))dw.push([tx+1,ty-1]);if(_wallAt(tx-1,ty+1))dw.push([tx-1,ty+1]);if(_wallAt(tx+1,ty+1))dw.push([tx+1,ty+1]);
 /* Angosto solo si el vecino diagonal no está ya unido al ortogonal:
    si están pegados forman el mismo tramo y no hay hueco que reparar. */
 for(const o of ow)for(const d of dw)if(Math.abs(o[0]-d[0])+Math.abs(o[1]-d[1])>1)return 'narrow';
 return null;
}
/* Parche por píxeles para el huequito angosto: la columna de perfil se
   corre unos píxeles hacia el tramo diagonal y se dibuja de borde a
   borde para tapar el hueco. La lógica sigue siendo por baldosa. */
/* Hueco cerrable: puente recto, esquina, huequito angosto o valla caída. */
/* Identificadores cortos por tipo de objeto/baldosa: las reglas de
   construcción deciden por identificador, no por número suelto. */
function tileKind(tx,ty){
 const t=M[ty]&&M[ty][tx];
 if(t===90)return 'valla';
 if(t===92||t===93)return 'puerta';
 if(t===91)return 'caida';
 if(t===19||t===37||t===39||t===40||t===43)return 'agua';
 if([0,1,6,7,11,12,13,16,20,32,41,44,48,49,50,54,55,58,59,60].includes(t))return 'suelo';
 return 'obstaculo';
}
function _tileBlockedByEntity(tx,ty){
 const cx=tx*T+16,cy=ty*T+16;
 if(Math.hypot(P.x-cx,P.y-cy)<24)return true;
 for(const z of Z)if(!z.dead&&Math.hypot(z.x-cx,z.y-cy)<26)return true;
 return false;
}
function _gapTile(tx,ty){
 if(!M[ty]||tx<1||ty<1||tx>=MW-1||ty>=MH-1)return false;
 if(!_tileBuildSafe(tx,ty))return false;
 if(M[ty][tx]===91)return true;
 if(![0,1,6,7,11,12,13,16,20,32,41,44,48,49,50,54,55,58,59,60].includes(M[ty][tx]))return false;
 return _bridgeKind(tx,ty)!==null;
}
/* Modo píxel por píxel para la columna de perfil: la columna sigue al
   cursor dentro del hueco y se coloca corrida por píxeles. */
function _pixelPatch(){
 const mwx=mx+camX,mwy=my+camY;
 const[mtx,mty]=buildTileAtMouse();
 let best=null,bd=1e9;
 for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
  const tx=mtx+dx,ty=mty+dy;
  if(!_gapTile(tx,ty))continue;
  const d=Math.hypot(mwx-(tx*T+16),mwy-(ty*T+16));
  if(d<bd){bd=d;best=[tx,ty]}
 }
 if(!best||bd>44)return null;
 const tx=best[0],ty=best[1];
 const dx=Math.max(-12,Math.min(12,Math.round(mwx-(tx*T+16))));
 const dy=Math.max(-20,Math.min(20,Math.round(mwy-(ty*T+16))));
 return{tx:tx,ty:ty,dx:dx,dy:dy};
}
/* Muro ancho: se puede colocar junto a cualquier valla para tapar el
   huequito, aunque el personaje esté pegado al hueco. */
function _wideOk(tx,ty){
 if(buildRot!==3)return false;
 if(!M[ty]||tx<1||ty<1||tx>=MW-1||ty>=MH-1)return false;
 if(!_tileBuildSafe(tx,ty))return false;
 const k=tileKind(tx,ty);
 if(k!=='suelo'&&k!=='caida'&&k!=='valla')return false;
 if(_tileBlockedByEntity(tx,ty))return false;
 return true;
}
/* Todas las variantes pueden reemplazar una valla existente y acoplarse
   a las demás; basta estar a máximo 5 baldosas y en tierra seca. */
function _wallReplaceOk(tx,ty){
 if(!M[ty]||tx<1||ty<1||tx>=MW-1||ty>=MH-1)return false;
 if(tileKind(tx,ty)!=='valla')return false;
 if(!_tileBuildSafe(tx,ty))return false;
 if(Math.hypot(tx-Math.floor(P.x/T),ty-Math.floor(P.y/T))>5)return false;
 return true;
}
function _profileOk(tx,ty){
 if(buildRot!==1)return false;
 return _wallReplaceOk(tx,ty);
}
function _narrowPatch(tx,ty){
 if(_bridgeKind(tx,ty)!=='narrow')return null;
 if(!_tileBuildSafe(tx,ty))return null;
 if(![0,1,6,7,11,12,13,16,20,32,41,44,48,49,50,54,55,58,59,60].includes(M[ty][tx]))return null;
 const below=_wallAt(tx-1,ty+1)||_wallAt(tx+1,ty+1);
 const above=_wallAt(tx-1,ty-1)||_wallAt(tx+1,ty-1);
 return{dx:0,dy:below?3:above?-3:0};
}
function _narrowHole(tx,ty){
 if(inCave||tx<1||ty<1||tx>=MW-1||ty>=MH-1)return false;
 if(!_tileBuildSafe(tx,ty))return false;
 if(![0,1,6,7,11,12,13,16,20,32,41,44,48,49,50,54,55,58,59,60].includes(M[ty][tx]))return false;
 return _bridgeKind(tx,ty)==='narrow';
}
function _fallenRepair(tx,ty){if(inCave||tx<1||ty<1||tx>=MW-1||ty>=MH-1||M[ty][tx]!==91)return false;if(!_tileBuildSafe(tx,ty))return false;return M[ty][tx-1]===90||M[ty][tx+1]===90||M[ty-1][tx]===90||M[ty+1][tx]===90}
function isWallHole(tx,ty){return _narrowHole(tx,ty)||_fallenRepair(tx,ty)}
function findRepairHole(tx,ty){
 let best=null,bd=1e9;
 for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
  const cx=tx+dx,cy=ty+dy;
  if(!isWallHole(cx,cy))continue;
  const d=Math.abs(dx)+Math.abs(dy);
  const endClick=(cx===tx&&cy===ty)||(_wallAt(tx,ty)&&d===1);
  const score=d-(endClick?0.5:0);
  if(score<bd){bd=score;best=[cx,cy]}
 }
 return best;
}
let repairSignT=0,repairSignAge=0;
function repairNear(tx,ty){return Math.hypot(tx-Math.floor(P.x/T),ty-Math.floor(P.y/T))<=4}
function showRepairSign(tx,ty){if(!repairNear(tx,ty))return;repairTarget=[tx,ty];repairSignT=5;repairSignAge=0;const el=$('repairSign');if(!el)return;const wr=$('wrap').getBoundingClientRect();el.hidden=false;el.style.opacity='0';const hx=(tx*T+16-camX)/VW*wr.width,hy=(ty*T-camY)/VH*wr.height;el.style.left=Math.max(4,Math.min(wr.width-el.offsetWidth-4,hx-el.offsetWidth/2))+'px';el.style.top=Math.max(4,hy-el.offsetHeight-6)+'px'}
function hideRepairSign(){repairTarget=null;repairSignT=0;const el=$('repairSign');if(el)el.hidden=true}
let repairAnim=null;
function repairTick(){if(!repairAnim)return;repairAnim.t-=1/60;repairAnim.hit-=1/60;P.useT=Math.max(0,repairAnim.t);P.useKind='repair';if(repairAnim.hit<=0){repairAnim.hit=.8;playAU('hitWood')}if(repairAnim.t>0)return;const tx=repairAnim.tx,ty=repairAnim.ty;repairAnim=null;P.useT=0;if(!isWallHole(tx,ty))return;if(invCount('tablon')<2)return;invRemove('tablon',2);M[ty][tx]=90;wallRot[tx+','+ty]=((M[ty][tx-1]===90&&!wallRot[(tx-1)+','+ty])||(M[ty][tx+1]===90&&!wallRot[(tx+1)+','+ty]))?0:(((M[ty-1]&&M[ty-1][tx]===90&&wallRot[tx+','+(ty-1)])||(M[ty+1]&&M[ty+1][tx]===90&&wallRot[tx+','+(ty+1)]))?1:0);wallMax[tx+','+ty]=Math.round(90+Math.random()*70);wallHp[tx+','+ty]=wallMax[tx+','+ty];paintTile(tx,ty);paintTile(tx-1,ty);paintTile(tx+1,ty);paintTile(tx,ty-1);paintTile(tx,ty+1);playAU('hitWood');renderHotbar()}
try{$('repairSign').onclick=()=>{if(!repairTarget||repairAnim)return;if(!repairNear(repairTarget[0],repairTarget[1])){hideRepairSign();return}if(invCount('tablon')<2){hideRepairSign();return}const hi=hotbar.findIndex(s=>s&&s.id==='martillo');if(hi>=0){activeHand=hi;sel=hi;renderHotbar()}repairAnim={tx:repairTarget[0],ty:repairTarget[1],t:6,hit:0};hideRepairSign()}}catch(e){}

function drawBuildGhost(){if(st!=='play'||inCave)return;
 if(floorMode){const[tx,ty]=buildTileAtMouse();const x=tx*T-camX,y=ty*T-camY;const ok=floorOk(tx,ty);const vr=FLOOR_RECTS[floorRot]||FLOOR_RECTS[0];X.save();X.globalAlpha=.35;X.strokeStyle='#fff3d0';X.lineWidth=1;X.strokeRect(x+1,y+1,T-2,T-2);X.globalAlpha=.55;X.fillStyle=ok?'#2f7a3a':'#c8283c';X.fillRect(x+vr[0],y+vr[1],vr[2],vr[3]);X.globalAlpha=.9;X.strokeStyle=ok?'#3cc850':'#dc3228';X.lineWidth=2;X.strokeRect(x+vr[0]+1,y+vr[1]+1,vr[2]-2,vr[3]-2);X.restore();return}
 if(doorMode){const[tx,ty]=buildTileAtMouse();const x=tx*T-camX,y=ty*T-camY;const ok=invCount('puerta')>0&&_doorOk(tx,ty);X.save();X.globalAlpha=.75;X.fillStyle=ok?'rgba(60,200,80,.45)':'rgba(220,50,40,.45)';X.fillRect(x,y,T,T);X.strokeStyle=ok?'#3cc850':'#dc3228';X.lineWidth=2;X.strokeRect(x+1,y+1,T-2,T-2);X.globalAlpha=.95;X.fillStyle='#6b4423';X.fillRect(x+6,y+5,20,24);X.fillStyle='#a8763a';X.fillRect(x+8,y+7,4,20);X.fillRect(x+20,y+7,4,20);X.fillStyle='#ffd166';X.beginPath();X.arc(x+23,y+17,2.5,0,7);X.fill();X.restore();return}
 if(!buildMode)return;
 const[tx,ty]=buildTileAtMouse();const x=tx*T-camX,y=ty*T-camY;const ok=invCount('muro')>=1&&(tileBuildable(tx,ty)||_gapTile(tx,ty)||_wideOk(tx,ty)||_profileOk(tx,ty)||_wallReplaceOk(tx,ty));X.save();X.globalAlpha=.75;X.fillStyle=ok?'rgba(60,200,80,.45)':'rgba(220,50,40,.45)';X.fillRect(x,y,T,T);X.strokeStyle=ok?'#3cc850':'#dc3228';X.lineWidth=2;X.strokeRect(x+1,y+1,T-2,T-2);X.globalAlpha=.9;X.fillStyle='#a8763a';if(buildRot===1){X.fillStyle='#80572c';X.fillRect(x,y,32,32);X.fillStyle='#9b6b35';X.fillRect(x,y,32,5);X.fillRect(x,y+27,32,5);X.fillRect(x,y,5,32);X.fillRect(x+27,y,5,32)}else{X.fillStyle='#80572c';X.fillRect(x,y,32,12);X.fillStyle='#9b6b35';X.fillRect(x,y,32,4);X.fillRect(x,y+10,32,2);X.fillStyle='#6b4423';X.fillRect(x,y+12,32,20);X.fillStyle='#a8763a';X.fillRect(x+4,y+14,5,16);X.fillRect(x+18,y+14,5,16);X.fillStyle='#8a5f30';X.fillRect(x+11,y+14,5,16);X.fillRect(x+25,y+14,4,16);X.fillStyle='#4a2f14';X.fillRect(x,y+20,32,3);X.fillRect(x,y+29,32,3)}X.restore();
 if(buildMsgT>0){X.save();X.globalAlpha=Math.max(0,Math.min(1,buildMsgAge/.3,buildMsgT/.4));X.font='8px "Press Start 2P",monospace';let tw=X.measureText(buildMsg).width;if(tw+16>VW-8){X.font='7px "Press Start 2P",monospace';tw=X.measureText(buildMsg).width}const pw=tw+16,ph=20;let bx2=Math.min(buildMsgX+14,VW-pw-4),by2=Math.max(4,buildMsgY-28);X.fillStyle='#241105';X.fillRect(bx2,by2,pw,ph);X.strokeStyle='#b8862b';X.lineWidth=2;X.strokeRect(bx2+1,by2+1,pw-2,ph-2);X.fillStyle='#fff3d0';X.textAlign='left';X.fillText(buildMsg,bx2+8,by2+14);X.restore()}}
function drawWallCracks(){for(const k in wallHp){const hp=wallHp[k],mx=wallMax[k]||WALL_HP;if(hp>=mx)continue;const[tx,ty]=k.split(',').map(Number);const x=tx*T-camX,y=ty*T-camY;if(x<-40||x>VW+40||y<-40||y>VH+40)continue;const stage=hp>mx*.66?1:hp>mx*.33?2:3;X.save();const sp=(a,b,w,h,c)=>{X.fillStyle=c;X.fillRect(x+a,y+b,w,h)};sp(9,12,6,2,'#d9a878');sp(20,21,5,2,'#d9a878');sp(12,17,3,2,'#241105');if(stage>1){sp(11,9,9,5,'#241105');sp(9,8,4,2,'#d9a878');sp(19,13,4,2,'#d9a878');sp(22,24,6,2,'#d9a878')}if(stage>2){sp(7,7,18,9,'#241105');sp(5,6,5,2,'#d9a878');sp(23,15,6,2,'#d9a878');sp(13,17,7,2,'#d9a878');sp(24,25,5,3,'#8a5f30')}X.restore()}}
function drawWallFront(tx,ty){const x=Math.round(tx*T-camX),y=Math.round(ty*T-camY);const f=(a,b,w,h,c)=>{X.fillStyle=c;X.fillRect(x+a,y+b,w,h)};
 if(M[ty][tx]===92||M[ty][tx]===93){const open=M[ty][tx]===93;f(30,8,10,5,'#a8763a');f(30,15,10,5,'#8a5f30');f(30,22,10,5,'#a8763a');f(30,3,10,26,'#4a2f14');f(32,5,6,22,'#a8763a');f(2,2,4,28,'#4a2f14');f(26,2,4,28,'#4a2f14');f(2,2,28,3,'#4a2f14');if(!open){f(6,5,20,24,'#6b4423');f(8,7,4,20,'#a8763a');f(14,7,4,20,'#8a5f30');f(20,7,4,20,'#a8763a');f(6,12,20,3,'#4a2f14');f(6,22,20,3,'#4a2f14');X.fillStyle='#ffd166';X.beginPath();X.arc(x+23,y+17,2.5,0,7);X.fill()}else{f(24,5,4,24,'#6b4423');f(25,7,2,20,'#a8763a');X.fillStyle='#ffd166';X.beginPath();X.arc(x+24,y+17,2.5,0,7);X.fill()}return}
 const wr=wallRot[tx+','+ty]||0;if(wr===1||wr===2||wr===4){const isP=(a,b)=>M[b]&&M[b][a]===90&&[1,2,4].includes(wallRot[a+','+b]);f(0,0,32,32,'#80572c');const B=5;if(!isP(tx,ty-1))f(0,0,32,B,'#9b6b35');if(!isP(tx,ty+1))f(0,32-B,32,B,'#9b6b35');if(!isP(tx-1,ty))f(0,0,B,32,'#9b6b35');if(!isP(tx+1,ty))f(32-B,0,B,32,'#9b6b35')}else if(wr===0){f(0,0,32,12,'#80572c');f(0,0,32,4,'#9b6b35');f(0,10,32,2,'#9b6b35');f(0,12,32,20,'#6b4423');f(4,14,5,16,'#a8763a');f(11,14,5,16,'#8a5f30');f(18,14,5,16,'#a8763a');f(25,14,4,16,'#8a5f30');f(0,20,32,3,'#4a2f14');f(0,29,32,3,'#4a2f14');const lfF=M[ty][tx-1]===90&&!wallRot[(tx-1)+','+ty],rtF=M[ty][tx+1]===90&&!wallRot[(tx+1)+','+ty];if(!lfF)f(0,0,4,12,'#9b6b35');if(!rtF)f(28,0,4,12,'#9b6b35')}}

function itemFeed(id,n){
 try{const feed=$('itemFeed');if(!feed)return;
  const row=document.createElement('div');row.className='feed-row';
  const cv=document.createElement('canvas');cv.width=64;cv.height=40;
  if(id==='money'){cv.width=16;cv.height=16;drawMiniIcon(cv,'money')}else drawShopIcon(cv,id);
  const tx=document.createElement('span');
  tx.textContent=(id==='log'?'TRONCOS DE MADERA':id==='ammo'?'BALAS':id==='money'?'DINERO':id==='key'?'LLAVE DE COBRE':hbItem(id).n)+' x'+n;
  row.appendChild(cv);row.appendChild(tx);feed.appendChild(row);
  while(feed.children.length>5)feed.removeChild(feed.firstChild);
  requestAnimationFrame(()=>{row.classList.add('show')});
  setTimeout(()=>{row.classList.remove('show');setTimeout(()=>{if(row.parentNode)row.parentNode.removeChild(row)},400)},4000);
 }catch(e){}
}
function tryPickupLogs(){
 if(!P||inCave)return false;
 for(let i=0;i<logPiles.length;i++){const lp=logPiles[i];
  if(Math.hypot(P.x-lp.x,P.y-lp.y)<44){
   if(invCanAdd('log')){invAdd('log',lp.n);logPiles.splice(i,1);P.useT=.3;P.useKind='pick';sPickup();itemFeed('log',lp.n);return true}
   showSign('INVENTARIO LLENO, DEBES DESCARTAR ALGO');return true}}
 return false;
}
