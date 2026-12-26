/* game.js — Flujo de partida, tienda entre oleadas, música del menú y ambiente de cueva.
   Scripts clásicos con globales compartidas: cargar en el orden de index.html. */
function boom(z){blood(z.x,z.y-10,0,0,50,1);stamp(z.x,z.y,30,'#6e0c18');stamp(z.x,z.y,16,'#2a0a0a');shake=12;sBoom();flashLight(z.x,z.y-12,120);
 if(!godMode&&Math.hypot(P.x-z.x,P.y-z.y)<60){{const _dmg=35*DIFF[diff].dmg*(P.arm?.75:1)*factorCasco('explosivo');P.hp-=_dmg;if(typeof dmgNum==='function')dmgNum(P.x,P.y-12,_dmg,P)}P.hu=.3;hurtFx(z.x,z.y)}
 for(const o of Z)if(o!==z&&!o.dead&&Math.hypot(o.x-z.x,o.y-z.y)<60){sGrowlHurt(o.t);o.hp-=100;o.f=.15;if(o.hp<=0){o.dead=1;o.kb={vx:(o.x-z.x)*4,vy:(o.y-z.y)*4}}}}
function explodeZombie(z){if(z.dead)return;z.dead=1;z.hp=0;z.exploded=1;if(typeof campfireBlast==='function')campfireBlast(z.x,z.y,90); /* zombi naranja explotando cerca apaga la fogata */
 for(let i=0;i<Math.round(22*fxQ);i++){const a=rr(0,6.28),s=rr(30,160);Pa.push({x:z.x,y:z.y-12,vx:Math.cos(a)*s,vy:Math.sin(a)*s-60,l:rr(.3,.7),c:['#ffd166','#e8742c','#c0283a','#ff9a3a'][i%4],s:rr(3,6),k:'f'})}
 for(let i=0;i<Math.round(12*fxQ);i++)Pa.push({x:z.x+rr(-14,14),y:z.y-12+rr(-10,10),vx:rr(-15,15),vy:rr(-40,-15),l:rr(.8,1.6),c:['#5a5a5a','#7a7a7a','#3a3a3a','#8a8a8a'][i%4],s:rr(4,7),k:'s'});
 blood(z.x,z.y-10,0,0,30,1);stamp(z.x,z.y,22,'#8a1020');shake=12;sBoom();flashLight(z.x,z.y-12,110);
 if(!godMode&&!P.dead&&!P.dying&&Math.hypot(P.x-z.x,P.y-z.y)<70){{const _dmg=30*DIFF[diff].dmg*(P.arm?.75:1)*factorCasco('explosivo');P.hp-=_dmg;if(typeof dmgNum==='function')dmgNum(P.x,P.y-12,_dmg,P)}P.hu=.3;hurtFx(z.x,z.y);sHurt();blood(P.x,P.y-12,0,0,6);if(Math.random()<.6)playerDroplets()}
 for(const o of Z){if(o!==z&&!o.dead&&Math.hypot(o.x-z.x,o.y-z.y)<70){sGrowlHurt(o.t);const d=Math.hypot(o.x-z.x,o.y-z.y);o.hp-=120;o.f=.15;if(o.hp<=0){o.dead=1;o.lastW=1;o.kb={vx:(o.x-z.x)*3,vy:(o.y-z.y)*3}}else if(d<40)tryDismemberZombie(o,1,true);else tryDismemberZombie(o,1,false)}}}
/* El JEFE tira 3 o 4 bolas naranjas grandes cada 3-6 s: a veces en radial
   (en círculo, todas las direcciones) y a veces dirigidas al jugador. */
/* Explosivo y manada: con muchos zombis
   cerca (4 o más en 90 px) NO explota, ni pegado al jugador: en vez de
   explotar golpea con los brazos. Solo explota con pocos alrededor. */
function zombiesNearCount(z,r){let n=0;for(const o of Z){if(o===z||o.dead)continue;if(Math.hypot(o.x-z.x,o.y-z.y)<=(r||90))n++}return n}
function explosiveInHorde(z){return zombiesNearCount(z,90)>=4}
/* Explosión pegado a un muro (supervivencia, plan 'muro'): la madera
   queda destruida por completo; los demás muros reciben daño
   considerable según su resistencia (y los vecinos, un 40%). */
function explodeZombieAtWall(z,tx,ty){
 const DMG={madera:9999,piedra:220,ladrillo:200,hierro:160};
 for(let j=ty-1;j<=ty+1;j++)for(let i=tx-1;i<=tx+1;i++){
  const t=M[j]&&M[j][i];if(t!==90&&t!==92)continue;
  const amt=(DMG[wallMatAt(i,j)]||200)*((i===tx&&j===ty)?1:.4);
  if(typeof damageWall==='function')damageWall(i,j,amt,'golpe',true);
 }
 explodeZombie(z);
}
function bossVolley(z){const n=3+(Math.random()<.5?1:0),radial=Math.random()<.5;sSpit();
 if(radial){for(let i=0;i<n;i++){const a=i/n*6.283185307+rr(-.2,.2);Bo.push({x:z.x,y:z.y-20,vx:Math.cos(a)*240,vy:Math.sin(a)*240,l:3})}}
 else{const a0=Math.atan2((P.y-12)-z.y,P.x-z.x);for(let i=0;i<n;i++){const a=a0+(i-(n-1)/2)*.18;Bo.push({x:z.x,y:z.y-20,vx:Math.cos(a)*240,vy:Math.sin(a)*240,l:3})}}}
function burstOrange(o){for(let i=0;i<Math.round(8*fxQ);i++){const a=rr(0,6.28),s=rr(20,90);Pa.push({x:o.x,y:o.y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-40,l:rr(.2,.45),c:['#ffd166','#e8742c','#ff9a3a'][i%3],s:rr(2,4),k:'f'})}flashLight(o.x,o.y,70)}
function reap(){let again=1;while(again){again=0;for(let i=Z.length-1;i>=0;i--){const z=Z[i];if(z.dead&&!z.done){z.done=1;if(z.t===2)z.exploded=1;if(typeof caveZombieDown==='function')caveZombieDown(z);if(typeof vagandoDown==='function')vagandoDown(z);if(typeof armasZombieDown==='function')armasZombieDown(z);kill(z,z.kb||{vx:0,vy:0});if(z.t===2){boom(z);again=1}}}Z=Z.filter(z=>!z.done)}}
let st='menu',dev='kb',gore=true,P,Z,Bu,Pa,kills=0,spawnT=0,shake=0,camX=0,camY=0,aim=0,mx=VW/2,my=VH/2,md=0,tt,wave=0,waveTotal=0,waveSpawned=0,money=0,hordeArmed=false;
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
function toggleGodMode(){if(godMode&&typeof invAdd==='function'&&typeof godHas==='function'){/* Al apagar DIOS, lo que deje en mis ranuras desde el infinito se queda: pasa a mi inventario normal con la cantidad de la ranura, en vez de desaparecer. Lo normal que ya tenia ni se toca. */for(const s of hotbar)if(s&&invCount(s.id)<=0&&godHas(s.id))invAdd(s.id,s.n||1);if(eqArmor&&invCount('arm')<=0&&godHas('arm'))invAdd('arm',1);if(eqCasco&&invCount(eqCasco)<=0&&godHas(eqCasco))invAdd(eqCasco,1);if(eqPechera&&invCount(eqPechera)<=0&&godHas(eqPechera))invAdd(eqPechera,1);if(eqBoots&&invCount('boots')<=0&&godHas('boots'))invAdd('boots',1)}godMode=!godMode;if(godMode&&typeof seedGodInvAll==='function')seedGodInvAll();if(!godMode){superSpeed=0;calmMode=false;godInvOpen=false;try{const _gb=$('godBar');if(_gb&&_gb._resetDrag)_gb._resetDrag()}catch(e){}}if(typeof syncInv==='function')syncInv();syncGodBadge();toast(godMode?'MODO DIOS ACTIVADO':'MODO DIOS DESACTIVADO')}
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
/* Retiré la música del menú principal; elegiré otra después. */
/* Ambiente de cueva: grabación real de Freesound ("Golden Dome Cave
   Ambience" de tim.kahn, CC BY-NC 4.0), bucle de 60 s sin corte audible. */
const CAVE_AMB='assets/audio/ambient/cave-ambience.ogg';
const RAIN_AMB='assets/audio/ambient/Rain1.ogg';
let caveAmb=null;
function setCaveAmbience(){try{if(typeof Audio==='undefined')return;if(!caveAmb){caveAmb=new Audio(CAVE_AMB);caveAmb.loop=true;caveAmb.preload='auto'}caveAmb.volume=0.6*volAmb;const want=(typeof inCave!=='undefined'&&inCave&&!(typeof inBunker!=='undefined'&&inBunker))&&!mute&&!(typeof sleepMute!=='undefined'&&sleepMute);if(want){if(caveAmb.paused){const p=caveAmb.play();if(p&&p.catch)p.catch(()=>{})}}else if(!caveAmb.paused)caveAmb.pause()}catch(e){}}
/* Ambiente del búnker: ventilador + goteo sintetizados por código (sin
   archivo nuevo), volumen bajo y fundido al entrar/salir. Va a outAmb
   para respetar el volumen de ambiente y el mute. */
let _bkAmb=null,_bkDripT=null;
function setBunkerAmbience(){try{
 const want=(typeof inBunker!=='undefined'&&inBunker)&&!mute&&!(typeof sleepMute!=='undefined'&&sleepMute);
 if(want&&typeof AC!=='undefined'&&AC&&outAmb){
  if(!_bkAmb){
   const g=AC.createGain();g.gain.value=0;g.connect(outAmb);
   const n=AC.sampleRate*2,b=AC.createBuffer(1,n,AC.sampleRate),a=b.getChannelData(0);
   for(let i=0;i<n;i++)a[i]=Math.random()*2-1;
   const src=AC.createBufferSource();src.buffer=b;src.loop=true;
   const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=320;
   const fg=AC.createGain();fg.gain.value=.5;src.connect(f);f.connect(fg);fg.connect(g);src.start();
   const o=AC.createOscillator();o.type='sine';o.frequency.value=92;
   const og=AC.createGain();og.gain.value=.10;o.connect(og);og.connect(g);o.start();
   const lfo=AC.createOscillator();lfo.frequency.value=.13;
   const lg=AC.createGain();lg.gain.value=.12;lfo.connect(lg);lg.connect(fg.gain);lfo.start();
   _bkAmb={g:g};
  }
  _bkAmb.g.gain.cancelScheduledValues(AC.currentTime);
  _bkAmb.g.gain.setTargetAtTime(.16,AC.currentTime,.6);
  if(!_bkDripT)_bkDripT=setInterval(()=>{try{
   if(!(typeof inBunker!=='undefined'&&inBunker)||mute)return;
   if(Math.random()<.55&&typeof tn==='function')tn(1250+Math.random()*500,.16,'sine',.035,620,outAmb);
  }catch(e){}},2600);
 }else if(_bkAmb&&typeof AC!=='undefined'&&AC){
  _bkAmb.g.gain.cancelScheduledValues(AC.currentTime);
  _bkAmb.g.gain.setTargetAtTime(0,AC.currentTime,.4);
 }
}catch(e){}}
/* ---------- GRILLOS DE NOCHE ----------
   Grabación real "Night Crickets Ambience on Rural Property" de
   OwlStorm (Freesound 320145, CC0; ver CREDITS.txt), loop de 42 s con
   crossfade en audio/ambient/grillos_noche.ogg. Decido por NOCHE:
   en el 90 % de las noches hay grillos y en el 10 % no, y si toca,
   suenan solo entre las 20:00 y las 02:00 de la madrugada; fuera de
   ese horario, silencio. La decisión sale de una huella de la
   semilla del mapa y el número de la noche, así que guardar y
   cargar a mitad de noche no la cambia, y la tarde del día D y la
   madrugada del día D+1 cuentan como la misma noche. Siguen las
   Si cambio la hora a mano en modo DIOS y cae entre las 20:00 y las
   02:00, fuerzo los grillos esa noche aunque el sorteo dijera que
   no; fuera del horario, silencio igual. Siguen las
   demás reglas de siempre: solo en PRADERA (bioma 0) o SELVA/jungla
   (bioma 3), y nunca con lluvia ni nieve, en cueva, búnker o zona
   de pruebas, durmiendo, en menú, muerto ni con mute. Si llueve,
   salgo del bioma o dan las 02:00, se apaga con fundido.
   Volumen = ambiente (volAmb). */
const CRICKETS_AMB='assets/audio/ambient/grillos_noche.ogg';
let _cricketsEl=null,_cricketsVol=0,_cricketsLastT=0;
/* Número de la noche actual: la que empieza la tarde del día D sigue
   siendo la misma tras medianoche, así que de madrugada resto uno. */
function cricketsNightIndex(){
 const day=(typeof gameMode!=='undefined'&&gameMode==='supervivencia')
  ?(typeof survDay!=='undefined'&&survDay?survDay:1)
  :(typeof wave!=='undefined'&&wave?wave:1);
 return gameMin<12*60?day-1:day;
}
/* Sorteo estable de la noche: misma semilla y misma noche, mismo
   resultado, sin guardar nada extra en la partida. */
function cricketsNightRoll(seed,night){
 let a=((seed|0)*2654435761^(night|0)*40503^0x9E3779B9)>>>0;
 a=Math.imul(a^(a>>>15),2246822519);a^=a>>>13;
 a=Math.imul(a,3266489917);a^=a>>>16;
 return (a>>>0)/4294967296;
}
let _cricketsForced=null; /* {seed,night} si forcé la hora en DIOS dentro del horario */
function cricketsForceTonight(){
 /* Lo llamo al confirmar un cambio de hora en DIOS: si la hora nueva
    cae entre las 20:00 y las 02:00, esta noche hay grillos sí o sí. */
 if(gameMin>=20*60||gameMin<2*60)
  _cricketsForced={seed:(typeof mapSeed!=='undefined'?mapSeed:7),night:cricketsNightIndex()};
}
function cricketsTonight(){
 const seed=(typeof mapSeed!=='undefined'?mapSeed:7),night=cricketsNightIndex();
 if(_cricketsForced&&_cricketsForced.seed===seed&&_cricketsForced.night===night)return true;
 return cricketsNightRoll(seed,night)<.90;
}
function cricketsConditionsOk(){
 try{
  if(typeof st==='undefined'||st!=='play'||!P||P.dead||P.dying)return false;
  if(typeof inCave!=='undefined'&&inCave)return false;
  if(typeof inBunker!=='undefined'&&inBunker)return false;
  if(typeof inTestZone!=='undefined'&&inTestZone)return false;
  if(typeof sleepMute!=='undefined'&&sleepMute)return false;
  if(mute||volAmb<=0)return false;
  if(typeof weather!=='undefined'&&(weather==='rain'||weather==='snow'))return false;
  const night=(gameMin>=20*60||gameMin<2*60);
  if(!night)return false;
  if(!cricketsTonight())return false; /* esta noche no tocó: silencio toda la noche */
  const tx=Math.floor(P.x/T),ty=Math.floor(P.y/T);
  const tile=M[ty]&&M[ty][tx];
  if(tile===20||tile===32||tile===41||tile===43||tile===37||tile===38||tile===39||tile===40)return false; /* playa/desierto/pantano/agua no son pradera ni selva */
  const b=(typeof BM!=='undefined'&&BM)?BM[ty*MW+tx]:((typeof biomeAt==='function')?biomeAt(tx,ty):0);
  return b===0||b===3; /* 0 pradera, 3 selva (jungla) */
 }catch(e){return false}
}
function cricketsTick(){
 try{
  /* En la habitacion de pruebas dejo los grillos como estaban fuera:
     si sonaban, siguen sonando dentro; al salir retoma la regla. */
  if(typeof inTestZone!=='undefined'&&inTestZone){_cricketsLastT=performance.now()/1000;
   if(_cricketsEl&&_cricketsVol>0&&_cricketsEl.paused&&!mute){const p=_cricketsEl.play();if(p&&p.catch)p.catch(()=>{})}return}
  const now=performance.now()/1000;
  const dt=_cricketsLastT?Math.min(.25,now-_cricketsLastT):0;
  _cricketsLastT=now;
  /* Si esta noche toca y estoy en horario y bioma, suenan seguidos
     con fundido; ya no sorteo episodios sueltos como antes. */
  const want=cricketsConditionsOk()?.30*volAmb:0;
  /* fundido de entrada/salida de unos 3 s */
  const step=dt/3;
  _cricketsVol+=Math.max(-step,Math.min(step,want-_cricketsVol));
  if(_cricketsVol<.001)_cricketsVol=0;
  if(_cricketsVol>0){
   if(!_cricketsEl){_cricketsEl=new Audio(CRICKETS_AMB);_cricketsEl.loop=true;_cricketsEl.preload='auto'}
   _cricketsEl.volume=Math.min(1,_cricketsVol);
   if(_cricketsEl.paused){const p=_cricketsEl.play();if(p&&p.catch)p.catch(()=>{})}
  }else if(_cricketsEl&&!_cricketsEl.paused)_cricketsEl.pause();
 }catch(e){}
}
function cricketsState(){return{playing:!!(_cricketsEl&&!_cricketsEl.paused),volume:+_cricketsVol.toFixed(3),tonight:cricketsTonight(),forced:!!(_cricketsForced&&_cricketsForced.night===cricketsNightIndex()),night:cricketsNightIndex(),conditions:cricketsConditionsOk(),src:(_cricketsEl?_cricketsEl.src:CRICKETS_AMB).slice(0,40)}}
/* ---------- MAR / PLAYA ----------
   Grabación real "Ambiance_Ocean_Ribeira_Grande_Loop_Stereo_02" de
   Nox_Sound (Freesound 829629, CC0; ver CREDITS.txt): oleaje costero
   limpio, sin gaviotas ni voces, pensado como loop de 60 s; aquí va
   en OGG de 57 s con crossfade de 3 s para que el empalme no se oiga.
   Volumen por distancia a la costa (campo firmado coastField, en
   tiles): pleno en la orilla/playa, se apaga suave hasta ~14 tiles
   tierra adentro. Convive con lluvia (baja al 35% para no taparla)
   y de noche suena un poco más bajo (75%). Nunca en menú/intro,
   cueva, búnker, zona de pruebas ni durmiendo. Volumen = ambiente. */
const SEA_AMB='assets/audio/ambient/mar_playa.ogg';
let _seaEl=null,_seaVol=0,_seaLastT=0,_seaDist=null;
function seaTick(){
 try{
  /* En la habitacion de pruebas dejo el mar como estaba fuera: si
     sonaba, sigue sonando dentro; al salir retoma por distancia. */
  if(typeof inTestZone!=='undefined'&&inTestZone){_seaLastT=performance.now()/1000;
   if(_seaEl&&_seaVol>0&&_seaEl.paused&&!mute){const p=_seaEl.play();if(p&&p.catch)p.catch(()=>{})}return}
  const now=performance.now()/1000;
  const dt=_seaLastT?Math.min(.25,now-_seaLastT):0;
  _seaLastT=now;
  let want=0;_seaDist=null;
  const ok=typeof st!=='undefined'&&st==='play'&&P&&!P.dead&&!P.dying
   &&!(typeof inCave!=='undefined'&&inCave)
   &&!(typeof inBunker!=='undefined'&&inBunker)
   &&!(typeof inTestZone!=='undefined'&&inTestZone)
   &&!(typeof sleepMute!=='undefined'&&sleepMute)
   &&!mute&&volAmb>0;
  if(ok){
   let f=null;
   if(typeof coastField!=='undefined'&&coastField&&typeof coastFieldAtPx==='function')
    f=coastFieldAtPx(P.x,P.y); /* tiles: <=0 mar, crece tierra adentro */
   else{
    const tx=Math.floor(P.x/T),ty=Math.floor(P.y/T);
    const t=M[ty]&&M[ty][tx];
    f=(t===19||t===20)?0:99;
   }
   _seaDist=f;
   const u=Math.max(0,Math.min(1,(14-f)/13)); /* 1 en orilla, 0 a 14 tiles */
   let k=u*u*(3-2*u);
   if(typeof weather!=='undefined'&&(weather==='rain'||weather==='snow'))k*=.35;
   if(gameMin>=19*60||gameMin<5*60)k*=.75;
   want=.50*volAmb*k;
  }
  const step=dt/1.6; /* fundido suave al acercarse/alejarse, sin cortes */
  _seaVol+=Math.max(-step,Math.min(step,want-_seaVol));
  if(_seaVol<.001)_seaVol=0;
  if(_seaVol>0){
   if(!_seaEl){_seaEl=new Audio(SEA_AMB);_seaEl.loop=true;_seaEl.preload='auto'}
   _seaEl.volume=Math.min(1,_seaVol);
   if(_seaEl.paused){const p=_seaEl.play();if(p&&p.catch)p.catch(()=>{})}
  }else if(_seaEl&&!_seaEl.paused)_seaEl.pause();
 }catch(e){}
}
function seaState(){return{playing:!!(_seaEl&&!_seaEl.paused),volume:+_seaVol.toFixed(3),distTiles:_seaDist===null?null:+_seaDist.toFixed(2),loop:!!(_seaEl&&_seaEl.loop),dur:_seaEl&&isFinite(_seaEl.duration)?+_seaEl.duration.toFixed(1):null}}
let menuMusic=null;
function setMenuMusic(){try{if(menuMusic)menuMusic.volume=Math.max(0,Math.min(1,volMusic*.8))}catch(e){}} /* mi volumen de música manda sobre mi island title screen en bucle de mi pantalla principal */
/* Insignia GOD MODE: en la tienda va sobre el hueco octagonal de la imagen;
   fuera de la tienda, en su sitio habitual (abajo a la izquierda). */
function syncGodBadge(){try{const inShop=st==='shop';$('godMode').hidden=!godMode||inShop;$('shGod').style.display=(godMode&&inShop)?'flex':'none';syncSpeedBadge();syncGodBar()}catch(e){}}
/* Barra del modo DIOS: 10 botones con clic (sin teclas F). El 0 la
   muestra u oculta; el resto ejecuta los comandos del modo DIOS. */
let godBarCollapsed=false;
const GOD_BAR_TIPS={0:'Mostrar u ocultar la barra DIOS',1:'Terminar la oleada',2:'Cambiar tonalidad: normal / saturada',3:'Explotar todos los zombis',4:'Zombi militar: aparece cerca de ti',5:'Desactivar o activar los zombis',6:'Cambiar supervelocidad',7:'Modificador de reloj',8:'Rueda del clima',9:'Atravesar paredes',10:'Teletransportar',11:'Spawnear zombis: selector de cantidad',12:'Charcos: lluvia y formación (piloto)',13:'Cambiar día: selector − / +',14:'Niebla baja: forzar evento (piloto)',15:'Meteorito: forzar caída (piloto)'};let godNoclip=false;let godTpOpen=false;
/* Tonalidad saturada (colores vivos tipo Stardew Valley): filtro sobre el
   lienzo del juego y el minimapa; la interfaz conserva el sistema de diseño. */
let toneSat=true;try{if(typeof localStorage!=='undefined'&&localStorage.getItem('ultima_oleada_tone')==='normal')toneSat=false}catch(e){}
function setToneSat(on){toneSat=!!on;try{document.body.classList.toggle('tone-sat',toneSat);if(typeof localStorage!=='undefined')localStorage.setItem('ultima_oleada_tone',toneSat?'sat':'normal')}catch(e){}if(typeof applyToneFilter==='function')applyToneFilter();syncGodBar()}
try{document.body.classList.toggle('tone-sat',toneSat)}catch(e){}if(typeof applyToneFilter==='function')applyToneFilter();
function syncGodBar(){try{const bar=$('godBar');if(!bar)return;bar.hidden=!godMode||st!=='play';bar.classList.toggle('collapsed',godBarCollapsed);if(document.querySelectorAll)document.querySelectorAll('.god-btn').forEach(b=>{const n=+b.dataset.god;b.classList.toggle('on',(n===2&&toneSat)||(n===5&&calmMode)||(n===6&&superSpeed>0)||(n===9&&godNoclip)||(n===10&&godTpOpen)||(n===11&&typeof godZombOpen!=='undefined'&&godZombOpen)||(n===13&&typeof godDayOpen!=='undefined'&&godDayOpen))})}catch(e){}}
function godBarAction(n){if(!godMode)return;try{$('godBarTip').hidden=true}catch(e){}if(n===0){godBarCollapsed=!godBarCollapsed;syncGodBar();return}if(n===7){if(timePanelOpen)closeTimePanel(false);else if(wxWheelOpen)closeWxWheel();else openTimePanel();return}if(n===8){if(wxWheelOpen)closeWxWheel();else if(timePanelOpen)closeTimePanel(false);else openWxWheel();return}if(st!=='play')return;if(n===1){if(gameMode==='supervivencia')toast('Sin oleadas en supervivencia');else finishWave()}else if(n===2){setToneSat(!toneSat);toast(toneSat?'TONALIDAD SATURADA':'TONALIDAD NORMAL')}else if(n===3)godBlast();else if(n===4){if(typeof godSpawnMilitar==='function')godSpawnMilitar()}else if(n===5)toggleCalmMode();else if(n===6)cycleSuperSpeed();else if(n===9){godNoclip=!godNoclip;toast('Atravesar paredes: '+(godNoclip?'ON':'OFF'))}else if(n===10){const el=$('godTp');godTpOpen=!godTpOpen;if(godTpOpen&&typeof renderGodTp==='function')renderGodTp();if(el)el.hidden=!godTpOpen}else if(n===11){toggleGodZomb()}else if(n===12){if(typeof godPuddles==='function')godPuddles()}else if(n===13){toggleGodDay()}else if(n===14){if(typeof godFog==='function')godFog()}else if(n===15){if(typeof godMeteor==='function')godMeteor()}syncGodBar()}

/* Mi ventanita DIOS de teletransporte por tipos: hay 15 formas de
   cueva, 8 minerales garantizados y 5 formas de laberinto o
   mazmorra (esas 5 tambien estan entre las 15). Los botones se
   arman al abrirla para deshabilitar el tipo que no salio en esta
   partida, sin contar cuantas cuevas hay en total. */
const GOD_TP_CUEVA_NOMBRES={borracho:'BORRACHO',automata:'AUTOMATA',ruido:'RUIDO',voronoi:'VORONOI',rio:'RIO',camaras:'CAMARAS',coral:'CORAL',grietas:'GRIETAS',anillos:'ANILLOS',espiral:'ESPIRAL',laberinto:'LABERINTO',bsp:'BSP',cuartos:'CUARTOS',prim:'PRIM',fortaleza:'FORTALEZA'};
const GOD_TP_MINERALES=['cobre','carbon','hierro','plata','acero','oro','cristal','obsidiana'];
const GOD_TP_LABERINTOS=['laberinto','prim','bsp','cuartos','fortaleza'];
function renderGodTp(){
 const btn=(tp,label,ok)=>'<button class="menu-btn" data-tp="'+tp+'"'+(ok?'':' disabled')+'>'+label+'</button>';
 const hayTipo=t=>typeof CAVES!=='undefined'&&CAVES.some(c=>!c.guaranteed&&!c.excav&&typeof CAVE_TYPES!=='undefined'&&CAVE_TYPES[c.type]===t);
 const esp=$('godTpEspeciales'),cue=$('godTpCuevas'),min=$('godTpMinas'),lab=$('godTpLaberintos');
 if(esp)esp.innerHTML=
  btn('especial:obsidiana2','CUEVA 2 PISOS · OBSIDIANA · PISO 1',typeof CAVES!=='undefined'&&CAVES.some(c=>typeof caveEsEspecial==='function'&&caveEsEspecial(c)))+
  btn('especial:mina3','MINA 3 PISOS · PISO 1',typeof CAVES!=='undefined'&&CAVES.some(c=>c.guaranteed));
 if(cue&&typeof CAVE_TYPES!=='undefined')cue.innerHTML=CAVE_TYPES.map(t=>btn('cueva:'+t,GOD_TP_CUEVA_NOMBRES[t]||t.toUpperCase(),hayTipo(t))).join('');
 /* Cristal y obsidiana viven en el piso 2 de la especial: el boton
    lo dice para que nadie busque ahi una escalera de bajada. */
 if(min)min.innerHTML=GOD_TP_MINERALES.map(m=>btn('mina:'+m,(m==='cristal'||m==='obsidiana')?m.toUpperCase()+' · PISO 2':'MINA · '+m.toUpperCase(),typeof CAVES!=='undefined'&&CAVES.length>0)).join('');
 if(lab)lab.innerHTML=GOD_TP_LABERINTOS.map(t=>btn('laberinto:'+t,GOD_TP_CUEVA_NOMBRES[t],hayTipo(t))).join('');
 const bb=document.querySelector('[data-tp="bunker"]');
 if(bb)bb.disabled=!(typeof bunker!=='undefined'&&bunker&&bunker.door);
 const cb=document.querySelector('[data-tp="cabana"]');
 if(cb)cb.disabled=!(typeof cabanaEstado==='function'&&cabanaEstado()&&cabanaEstado().door);
}
function godTeleport(where){const close=()=>{const el=$('godTp');if(el)el.hidden=true;godTpOpen=false};const go=()=>{
  /* Teletransporte por tipo de cueva, mineral o laberinto. */
  if(where.startsWith('cueva:')||where.startsWith('laberinto:')){
   const tipo=where.split(':')[1];
   const c=CAVES.find(c=>!c.guaranteed&&!c.excav&&CAVE_TYPES[c.type]===tipo);
   if(c){close();enterCave(c.idx,1);return}
   toast('NO HAY ESE TIPO EN ESTA PARTIDA');return}
  if(where.startsWith('mina:')){
   const mineral=where.split(':')[1];
   if(mineral==='cristal'||mineral==='obsidiana'){
    const c=CAVES.find(c=>typeof caveEsEspecial==='function'&&caveEsEspecial(c));
    if(c){close();enterCave(c.idx,1,null,2);return}}
   const c=CAVES.find(c=>c.guarantee===mineral&&!c.guaranteed)||
    (mineral==='oro'?CAVES.find(c=>typeof excavMineralesDe==='function'&&excavMineralesDe(c,1).includes('oro')):null);
   if(c){
    let mine=null;
    if(!['oro','cristal','obsidiana'].includes(mineral)){
     const built=buildCaveMap(c,1);caveCache[caveCacheKey(c,1)]=built;
     mine=(built.mines||[]).find(m=>m.type===mineral)||null}
    close();enterCave(c.idx,1,mine);return}
   toast('NO HAY ESA MINA EN ESTA PARTIDA');return}
  if(where==='especial:obsidiana2'||where==='obsidiana'){
   /* Entro por el piso 1, como por la escalera de superficie: antes
      caia directo en el piso 2 y parecia que la escalera de bajada
      no existia en todo el laberinto. */
   const c=CAVES.find(c=>typeof caveEsEspecial==='function'&&caveEsEspecial(c));
   if(c){close();enterCave(c.idx,1);return}
   toast('SIN CUEVA DE OBSIDIANA');return}
  if(where==='especial:mina3'){
   const c=CAVES.find(c=>c.guaranteed);
   if(c){close();enterCave(c.idx,1);return}
   toast('SIN MINA DE 3 PISOS');return}
  if(where==='pruebas'){close();enterTestZone();return}if(where==='cueva'){for(const c of CAVES){if(!caveCache[c.idx])caveCache[c.idx]=buildCaveMap(c);const ms=(caveCache[c.idx].mines||[]).filter(m=>m.type==='cobre'||m.type==='hierro');const avail=ms.filter(m=>{const st=mineState[c.idx+','+m.tx+','+m.ty];return !st||(typeof st==='number'?st>0:st.r>0)});const mine=avail[0]||ms[0];if(mine){close();enterCave(c.idx,1,mine);return}}toast('SIN MINA DE COBRE O HIERRO');return}if(where==='bunker'){
   if(typeof bunker!=='undefined'&&bunker&&bunker.door){
    P.x=(bunker.door[0]+0.5)*T+16;P.y=(bunker.door[1]+1)*T+16}
   else{toast('SIN BUNKER EN ESTA PARTIDA');return}}
  else if(where==='cabana'){
   const c=typeof cabanaEstado==='function'?cabanaEstado():null;
   if(c&&c.door){P.x=(c.door[0]+0.5)*T;P.y=(c.door[1]+1)*T+16}
   else{toast('SIN CABANA EN ESTA PARTIDA');return}}
  else if(where==='desierto'){const s=findBiomeSpawn('desierto');if(s){P.x=s[0]*T+16;P.y=s[1]*T+16}}else if(where==='inicio'){const ix=(initialSpawnTX===null?spawnTX:initialSpawnTX),iy=(initialSpawnTY===null?spawnTY:initialSpawnTY);P.x=ix*T+16;P.y=iy*T+16}else if(where==='escalera'){const c=CAVES[(Math.random()*CAVES.length)|0];if(c){P.x=c.l1[0]*T+16;P.y=(c.l1[1]+1)*T+16}}camX=P.x-VW/2;camY=P.y-VH/2;chunkCache.clear();close();toast('TELETRANSPORTADO')};if(where==='pruebas'){go();return}if(typeof inTestZone!=='undefined'&&inTestZone){exitTestZone();go();return}
 if(typeof inBunker!=='undefined'&&inBunker){exitBunker();setTimeout(go,1000);return}
 if(typeof inSotano!=='undefined'&&inSotano){exitSotano();
  setTimeout(()=>{exitCabana();setTimeout(go,1000)},1000);return}
 if(typeof inCabana!=='undefined'&&inCabana){exitCabana();setTimeout(go,1000);return}
 if(inCave){exitCave(1);setTimeout(go,900);return}go()}
try{const tp=$('godTp');if(tp&&tp.addEventListener){tp.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-tp]');if(b)godTeleport(b.dataset.tp);if(e.target.id==='godTpClose'){tp.hidden=true;godTpOpen=false}})}}catch(e){}
try{const gb=$('godBar');if(gb&&gb.addEventListener){gb.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.god-btn');if(b)godBarAction(+b.dataset.god)});gb.addEventListener('mouseover',e=>{const b=e.target.closest&&e.target.closest('.god-btn');const tip=$('godBarTip');if(!b){tip.hidden=true;return}tip.textContent=GOD_BAR_TIPS[+b.dataset.god]||'';tip.hidden=false});gb.addEventListener('mouseout',e=>{const b=e.target.closest&&e.target.closest('.god-btn');if(!b)return;const to=e.relatedTarget&&e.relatedTarget.closest?e.relatedTarget.closest('.god-btn'):null;if(to!==b)$('godBarTip').hidden=true})}}catch(e){}

/* ---------- SELECTORES DIOS: DÍA (botón 13) Y ZOMBIS (botón 11) ----------
   Orden mío 2026-12-17 (pruebas): el botón de generar hojas pasa
   a selector para subir/bajar el número de días y el de PERSONAJE
   PILOTO a selector para spawnear zombis. La dificultad NO es una
   curva nueva: se usan las mismas tablas del spawn normal
   (survNightPlan / survZombieType / survSpawnPoint en supervivencia,
   startWave / spawnZAt en oleadas), así poner día 10 en DIOS equivale
   a llegar jugando al día 10: cantidad por noche, especiales por día
   (corredor 2, hinchado 3, escupidor 4, explosivo 6, tanque 9) y el
   resto de sistemas ligados al día (clima por plan de día, respawns
   por minutos absolutos, eventos de hojas/niebla por día) se
   comportan como si ese día hubiera llegado de verdad. El guardado
   ya conserva survDay/wave, sin cambios de formato. */
let godDayOpen=false,godZombOpen=false,godZombN=5,godZombGuardado=false;
try{const _gzn=parseInt(localStorage.getItem('ultima_oleada_god_zomb_n'),10);if(Number.isFinite(_gzn)&&_gzn>=1){godZombN=_gzn;godZombGuardado=true}}catch(e){}
function guardarGodZombN(){godZombGuardado=true;try{localStorage.setItem('ultima_oleada_god_zomb_n',''+godZombN)}catch(e){}}
function godDayNow(){return gameMode==='supervivencia'?survDay:wave}
function godNightInfo(){
 if(gameMode!=='supervivencia')return 'Oleada '+wave+': '+waveTotal+' zombis en total';
 const nd=survNightDay(),plan=survNightPlan(nd);
 const esp=[];if(nd>=2)esp.push('corredor');if(nd>=3)esp.push('hinchado');
 if(nd>=4)esp.push('escupidor');if(nd>=6)esp.push('explosivo');if(nd>=9)esp.push('tanque');
 return 'Noche del día '+nd+': '+plan.total+' zombis en total, máx. '+plan.cap+' a la vez'+
  (plan.respiro?' · día de respiro':'')+(esp.length?' · especiales: '+esp.join(', '):' · solo normales');
}
/* Pausa DIOS (2026-12-17): con cualquier ventanita o inventario del
   modo DIOS abierto el mundo se congela (zombis, reloj y clima);
   al cerrar todo sigue. Reloj y clima ya pausan por su estado
   (timepanel/wxwheel); aqui van las que dejan st en 'play'. */
function godWindowOpen(){
  if(!godMode)return false;
  for(const id of['godTp','godDay','godZomb']){const el=$(id);if(el&&!el.hidden)return true}
  return false;
}
function syncGodSelectors(){
 try{
  const dv=$('godDayVal'),di=$('godDayInfo'),zv=$('godZombVal'),zi=$('godZombInfo');
  if(dv)dv.textContent=(gameMode==='supervivencia'?'DÍA ':'OLEADA ')+godDayNow();
  if(di)di.textContent=godNightInfo();
  if(zv)zv.textContent=''+godZombN;
  if(zi)zi.textContent=godNightInfo()+' · nacen cerca de ti y fuera de tu base cercada';
 }catch(e){}
}
function toggleGodDay(){
 godDayOpen=!godDayOpen;if(godDayOpen){godZombOpen=false;const z=$('godZomb');if(z)z.hidden=true}
 const el=$('godDay');if(el)el.hidden=!godDayOpen;syncGodSelectors();syncGodBar();
}
function toggleGodZomb(){
 godZombOpen=!godZombOpen;
 if(godZombOpen){godDayOpen=false;const d=$('godDay');if(d)d.hidden=true;
  /* Solo la primera vez propongo el total de la noche de hoy; despues
     reabro con el ultimo numero que deje puesto, tambien al recargar. */
  if(!godZombGuardado)godZombN=gameMode==='supervivencia'?survNightPlan(survNightDay()).total:10;}
 const el=$('godZomb');if(el)el.hidden=!godZombOpen;syncGodSelectors();syncGodBar();
}
function godDayAdj(d){
 if(st!=='play')return;
 if(gameMode==='supervivencia'){
  const antes=survDay;survDay=Math.max(1,survDay+d);
  if(survDay===antes){syncGodSelectors();return}
  /* La noche se recuenta con el plan del día nuevo y el clima/eventos
     se replantean para ese día, como al llegar jugando. */
  survNightState={night:0,spawned:0};
  if(typeof climateTick==='function')climateTick();
  toast('DÍA '+survDay);
 }else{
  const n=Math.max(1,wave+d);if(n===wave){syncGodSelectors();return}
  startWave(n); /* oleadas: la misma función de siempre, con su total y tipos */
 }
 syncGodSelectors();syncGodBar();
}
function godZombAdj(d){
 /* Sin limite hacia arriba: de a uno, con la ruedita o de 100 en 100
    puedo subir cuanto quiera; hacia abajo el piso es 1. */
 godZombN=Math.max(1,Math.floor(godZombN+d));guardarGodZombN();syncGodSelectors();
}
function godSpawnZombies(){
 if(st!=='play')return;
 guardarGodZombN();
 if(inCave||inBunker||inTestZone){toast('Aquí no se spawnean zombis DIOS');return}
 let hechos=0;
 for(let i=0;i<godZombN;i++){
  const tipo=gameMode==='supervivencia'?survZombieType():undefined;
  let pt=null;
  for(let tries=0;tries<14&&!pt;tries++){
   /* survSpawnPoint: 260-480 px del jugador y NUNCA dentro de la base
      cercada (insidePlayerBase); sin base, simplemente cerca de ti. */
   const c=gameMode==='supervivencia'?survSpawnPoint():(nearSpawnPoint()||randSpawnPoint());
   if(!c)break;
   if(tipo===6&&Z.some(o=>!o.dead&&Math.hypot(o.x-c[0],o.y-c[1])<260))continue;
   if(tipo!==6&&Z.some(o=>!o.dead&&o.t===6&&o.survSolo&&Math.hypot(o.x-c[0],o.y-c[1])<220))continue;
   pt=c;
  }
  if(!pt)continue;
  const antes=Z.length;spawnZAt(pt[0],pt[1],tipo);
  if(Z.length>antes){hechos++;
   if(tipo===6&&gameMode==='supervivencia'){const z=Z[Z.length-1];
    z.survSolo=true;z.hlZone=(typeof hordeLearn!=='undefined'&&hordeLearn.boomZones.length)?hordeLearn.boomZones[hordeLearn.boomZones.length-1]:null;z.boomPlan=Math.random()<.5?'jugador':'muro';z.wallStuckT=0}}
 }
 toast(hechos?hechos+' zombis spawneados · '+(gameMode==='supervivencia'?'día '+survNightDay():'oleada '+wave):'Sin sitio para spawnear');
 syncGodSelectors();
}
try{
 const _gd=$('godDayMinus');if(_gd)_gd.onclick=()=>godDayAdj(-1);
 const _gp=$('godDayPlus');if(_gp)_gp.onclick=()=>godDayAdj(1);
 const _gc=$('godDayClose');if(_gc)_gc.onclick=()=>{godDayOpen=false;$('godDay').hidden=true;syncGodBar()};
 const _zm=$('godZombMinus');if(_zm)_zm.onclick=()=>godZombAdj(-1);
 const _zp=$('godZombPlus');if(_zp)_zp.onclick=()=>godZombAdj(1);
 const _zm100=$('godZombMinus100');if(_zm100)_zm100.onclick=()=>godZombAdj(-100);
 const _zp100=$('godZombPlus100');if(_zp100)_zp100.onclick=()=>godZombAdj(100);
 const _zw=$('godZomb');if(_zw)_zw.addEventListener('wheel',e=>{e.preventDefault();e.stopPropagation();godZombAdj(e.deltaY<0?1:-1)},{passive:false});
 const _zs=$('godZombSpawn');if(_zs)_zs.onclick=()=>godSpawnZombies();
 const _zc=$('godZombClose');if(_zc)_zc.onclick=()=>{godZombOpen=false;$('godZomb').hidden=true;syncGodBar()};
}catch(e){}
function finishWave(){if(gameMode==='supervivencia')return;waveSpawned=waveTotal;hordeQueue.length=0;for(const z of Z){if(!z.dead){z.hp=0;z.dead=1}}reap();waveClear()}
/* DIOS F8: un objeto de cada tipo (sin armas ni munición) sobre el personaje. */
/* Ya no hay catalogo DIOS: con el interruptor del modo DIOS activo,
   mi inventario DIOS trae todos los objetos infinitos y se maneja
   como el normal. Estas funciones quedan solo como puente para
   llamadas viejas: abren mi inventario en la vista DIOS. */
let godQtyId=null,godQtyN=1,godCat='all';
function godTransfer(id,n,mostrar){if(typeof seedGodInvAll==='function')seedGodInvAll();return true}
function openGodInv(){if(!godMode||st!=='play')return;if(typeof seedGodInvAll==='function')seedGodInvAll();openInventory();invTab='inventario';godInvOpen=true;syncInvView();renderInventory()}
function closeGodInv(){const g=$('godInv');if(g)g.hidden=true;const q=$('godQty');if(q)q.hidden=true}
/* DIOS (botón 3): explota todos los zombis vivos, a la vez. */
function godBlast(){if(!P)return;let n=0;for(const z of Z){if(z.dead)continue;n++;z.hp=0;z.dead=1;z.exploded=1;z.kb={vx:(z.x-P.x)*2,vy:(z.y-P.y)*2};blood(z.x,z.y-12,(z.x-P.x)*2,(z.y-P.y)*2,14);for(let i=0;i<10;i++)Pa.push({x:z.x,y:z.y-12,vx:rr(-160,160),vy:rr(-180,40),l:rr(.25,.5),c:['#ffb03a','#ff7a2a','#ffe9a0'][i%3],s:3});flashLight(z.x,z.y-12,90)}if(n){shake=Math.max(shake,6);reap()}toast(n?n+' zombis explotados':'Sin zombis cerca')}
let Pk=[],Sp=[],Bo=[],Dm=[],streak=0,streakT=0,rec={bestWave:0,bestKills:0,bestMoney:0},tileHp={};
const K={l:0,r:0,u:0,d:0,sh:0},PD={x:0,y:0,rx:0,ry:0,fire:0,run:0,rl:0,start:0,connected:false,id:'',prev:{},navDir:'',navT:0,focusEl:null};
let waveIntroT=null;function showWaveIntro(){const e=$('waveIntro');if(!e)return;e.textContent='PRIMERA OLEADA A LAS 18:00 h, PREPÁRATE...';e.hidden=false;e.classList.remove('show');void e.offsetWidth;e.classList.add('show');clearTimeout(waveIntroT);waveIntroT=setTimeout(()=>{e.classList.remove('show');setTimeout(()=>{e.hidden=true},450)},5200)}
const toast=t=>{$('toast').textContent=t;clearTimeout(tt);tt=setTimeout(()=>$('toast').textContent='',1800)};
/* Pantalla de bioma (v2026-11-23e): biome es el id del bioma elegido
   ('playa','desierto','ciudad','jungla','bosque','pantano','lago'). Si
   es distinto de la playa, el jugador empieza en ese bioma: lo busca
   findBiomeSpawn(biome) (la añade la fase de la ciudad en world.js).
   Respaldo: si findBiomeSpawn falta o no encuentra baldosa caminable,
   se empieza en la playa sur de siempre. Sin biome (o 'playa'), igual. */

/* ---------- RADIACIÓN (Zona radiactiva, 2026-12-15) ----------
   P.rad 0-100, P.radMax = tope máximo alcanzado.
   - Pisar un charquito (tile 129) más de 3,5 s seguidos: sube poco a
     poco (+1,2/s fácil, +1,6 normal, +2,2 difícil) con rads1/rads2 al
     azar solo mientras se pisa.
   - Tos según género, al azar (espera 30-90 s reales), solo si rad>4.
   - Con rad>=50 la salud baja poco a poco según dificultad (y más a
     100) mientras no baje de 50.
   - Si el tope fue <=49 baja sola muy despacio: curarse del todo en
     12 h de juego (fácil) / 18 h (normal) / 24 h (difícil). Si llegó
     a >=50 nunca baja sola (anti-rads -80 puntos o botiquín a cero). */
let _radStepT=0,_radSndT=0,_radCoughT=0,_radFxT=0,_radTouchFx=false;
function radParticles(n){
 const cap=typeof Pa!=='undefined'?420:0;
 const want=Math.max(0,Math.min(n,cap-(typeof Pa!=='undefined'?Pa.length:0)));
 const q=(typeof fxQ!=='undefined')?fxQ:1;
 const total=Math.max(0,Math.round(want*Math.max(.45,q)));
 for(let i=0;i<total;i++){const a=Math.random()*6.283,d=8+Math.random()*30;
  Pa.push({x:P.x+Math.cos(a)*d,y:P.y-4+Math.random()*18,
   vx:Math.cos(a)*13-Math.sin(a)*9,vy:-20-Math.random()*28,
   l:.95+Math.random()*1.25,c:i%3===0?'#f4ffb0':i%2?'#e8d84a':'#a8d83a',
   s:2.4+Math.random()*2.6,k:'r',ph:Math.random()*6.283})}
}
function radTick(dt){
 if(!P||gameMode!=='supervivencia')return;
 if(P.rad===undefined){P.rad=0;P.radMax=0}
 const dif=(typeof diff!=='undefined'&&diff)?diff:'NORMAL'; /* diff = dificultad elegida; DIFF es la tabla de multiplicadores */
 const tx=Math.floor(P.x/T),ty=Math.floor(P.y/T);
 const onPool=!inCave&&M[ty]&&M[ty][tx]===129;
 if(onPool){
  _radStepT+=dt;
  if(!_radTouchFx){_radTouchFx=true;radParticles(16)}
  if(_radStepT>3.5){
   const up=dif==='FACIL'?1.2:dif==='DIFICIL'?2.2:1.6;
   P.rad=Math.min(100,P.rad+up*dt);
   _radSndT-=dt;
   if(_radSndT<=0){playAU(Math.random()<.5?'rads1':'rads2');_radSndT=2.6+Math.random()*2.4}
  }
 }else{_radStepT=0;_radTouchFx=false}
 if(P.rad>P.radMax)P.radMax=P.rad;
 /* bajada sola solo si el tope nunca pasó de 49 y no está subiendo ahora:
    si no, restaba a la vez y el neto no era +1,2/+1,6/+2,2 por segundo */
 if(P.rad>0&&P.radMax<=49&&!(onPool&&_radStepT>3.5)){
  const horas=dif==='FACIL'?12:dif==='DIFICIL'?24:18;
  const gameSec=dt*(typeof DAY_RATE!=='undefined'?DAY_RATE:4/3)*60; /* 1 h juego = 45 s reales */
  P.rad=Math.max(0,P.rad-(49/(horas*3600))*gameSec*60/60);
  if(P.rad<=0){P.rad=0;P.radMax=0}
 }
 /* daño a la salud desde 50, más rápido a 100 */
 if(P.rad>=50&&P.hp>0){
  const base=dif==='FACIL'?0.22:dif==='DIFICIL'?0.55:0.36;
  const rate=base*(P.rad>=100?2.2:1);
  P.hp=Math.max(0,P.hp-rate*dt);
 }
 /* tos al azar si rad>4, según género */
 if(P.rad>4){
  _radCoughT-=dt;
  if(_radCoughT<=0){
   playAU((typeof myChar!=='undefined'&&myChar&&myChar.sex==='F')?'mujerTos1':'hombreTos1');
   _radCoughT=30+Math.random()*60; /* espera al azar 30-90 s reales */
  }
 }else _radCoughT=Math.min(_radCoughT,20);
 /* partículas + tos ocasional cada 10-15 s si rad>50 */
 if(P.rad>50){
  _radFxT-=dt;
  if(_radFxT<=0){radParticles(16);if(Math.random()<.5)
   playAU((typeof myChar!=='undefined'&&myChar&&myChar.sex==='F')?'mujerTos1':'hombreTos1');
   _radFxT=10+Math.random()*5}
 }else _radFxT=6;
}
function newGame(seed,biome,mode,opts){if(typeof abejasLimpiar==='function')abejasLimpiar();gameMode=mode||'oleadas';if(gameMode==='supervivencia')biome='playa';/* supervivencia SIEMPRE empieza en la playa */startBiomeKey=biome||'aleatorio';if(!(opts&&opts.mapReady))buildMap(seed,(opts&&opts.mapSize)||850); /* mapReady: el mapa ya vino de buildMapAsync con la barrita por pasos (fase 3) */treeState={};logPiles=[];leafGround=[];playT=0; /* partida nueva: sin estados de árboles de la anterior (un «dead» heredado dejaba árboles visibles intalables, 2026-12-14) */resinHarvested={};fruitHarvested={};floorVar={};floorPaint={94:0,95:0,96:0,97:0} /* marmol negro por defecto: es el sprite mío */;floorBase={};floorUnder={};floorLast='';floorRot=0;floorMode=null;buildRot=0;doorRot=0;sleepReadyAt=-1;sleepSeq=null;sleepWinOpen=false;sleepMute=false;sleepSaveWinOpen=false;sleepSaveSlotPend=-1;if(typeof closeSleepSaveWin==='function')closeSleepSaveWin();constructMode=false;placedBeds.length=0;placedWorkbenches.length=0;if(typeof placedFurnaces!=='undefined'){placedFurnaces.length=0;hornoMode=false;furnaceWinOpen=false}if(typeof placedKitchens!=='undefined'){placedKitchens.length=0;cocinaMode=false;if(typeof closeKitchenWin==='function')closeKitchenWin()}if(typeof resetRandomEvents==='function')resetRandomEvents();else if(typeof placedMeteors!=='undefined'){placedMeteors.length=0;meteorFx=null}if(typeof placedCampfires!=='undefined'){placedCampfires.length=0;fogataMode=false;hideCampfireMenu()}if(typeof placedFlags!=='undefined'){placedFlags.length=0;banderaMode=false;hideFlagMenu()}if(typeof placedStorage!=='undefined'){placedStorage.length=0;storageMode=null;storageWinOpen=false;storageCur=null;hideStorageMenu();const _sw=$('storageWin');if(_sw)_sw.hidden=true}if(typeof placedBarriles!=='undefined'){placedBarriles.length=0;barrilMode=false;if(typeof closeBarrilWin==='function')closeBarrilWin()}if(typeof placedArmarios!=='undefined'){placedArmarios.length=0;armarioMode=false;if(typeof closeArmarioWin==='function')closeArmarioWin()}if(typeof closeBigMap==='function')closeBigMap();if(typeof mmRef!=='undefined')mmRef=null;if(typeof mmExplored!=='undefined')mmExplored=new Set();if(typeof survNightState!=='undefined')survNightState={night:0,spawned:0};if(typeof hlReset==='function')hlReset();if(typeof corpses!=='undefined')corpses.length=0;if(typeof wallBurn!=='undefined')wallBurn.length=0;if(typeof wallAsh!=='undefined')wallAsh={};mesaMode=false;workbenchWinOpen=false;bloodStains={wall:{},floor:{}};Limbs.length=0;deathT=0;deathDelay=0;document.body.classList.remove('player-dead'); /* mi partida nueva nunca hereda la limpieza de interfaz de mi muerte anterior */let sx=spawnTX,sy=spawnTY;if(gameMode!=='supervivencia'&&startBiomeKey==='aleatorio'&&typeof randomSpawn==='function'){const s=randomSpawn();sx=s[0];sy=s[1]}else if(biome&&biome!=='playa'&&typeof findBiomeSpawn==='function'){const s=findBiomeSpawn(biome);if(s&&typeof s[0]==='number'&&typeof s[1]==='number'&&M[s[1]]&&WALK_T.includes(M[s[1]][s[0]])){sx=s[0];sy=s[1]}}survStartBiome=(typeof BM!=='undefined'&&BM[sy])?BM[sy][sx]:-1;initialSpawnTX=sx;initialSpawnTY=sy;P={x:sx*T+16,y:sy*T+16,hp:100,st:100,hunger:100,hungerClock:0,runBursts:0,wasRun:false,ammo:0,rl:0,cd:0,dir:2,mmDir:2,ph:0,fl:0,hu:0,sd:0,wi:4,own:WP.map((w,i)=>i===0||i===4?1:0),mag:WP.map((w,i)=>i===0?12:0),res:WP.map((w,i)=>i===0?48:0),arm:0,lamp:0,boots:0,upg:{dmg:Array(WP.length).fill(0),mag:Array(WP.length).fill(0),rel:Array(WP.length).fill(0)},keys:{},dead:false,dying:false,dismembered:false,burnT:0,burnDps:0};Z=[];Bu=[];Pa=[];Pk=[];Sp=[];Bo=[];Dm=[];if(typeof aranasReset==='function')aranasReset();if(typeof serpientesReset==='function')serpientesReset();if(typeof ratasReset==='function')ratasReset();if(typeof vagandoReset==='function')vagandoReset();FxL.length=0;fxQ=1;tileHp={};hordeQueue=[];hordeCap=HORDE_CAP_BASE;hordeFpsT=0;hordeFpsN=0;hordeFpsLowT=0;hordeFpsOkT=0;streak=0;streakT=0;godMode=false;superSpeed=0;calmMode=false;inCave=false;inBunker=false;inTestZone=false;surfaceState=null;if(typeof setBunkerAmbience==='function')setBunkerAmbience();if(typeof setCaveAmbience==='function')setCaveAmbience();$('godMode').hidden=true;gameMin=360; /* empiezo a las 6:00 am */hordeArmed=false;wallPaint=null;wallMat={};wallFallenKind={};muroMundoState={};if(typeof closeChestInv==='function')closeChestInv();if(typeof ruinLoot!=='undefined')ruinLoot={};if(typeof crateState!=='undefined')crateState={};if(typeof grenades!=='undefined')grenades.length=0;if(typeof dyns!=='undefined')dyns.length=0; /* dinamitas colocadas no pasan a una partida nueva */if(typeof grenadeAim!=='undefined')grenadeAim=false;weather='sunny';wxManual=false;if(typeof puddles!=='undefined'){puddles.length=0;puddleFx.length=0;rainAccumMin=0}if(typeof leaves!=='undefined'){leaves.length=0;leafEv.day=-1;leafEv.plan=[];leafEv.done=0;leafEv.active=0;leafEv.fading=false;leafEv.forced=false}if(typeof fogBanks!=='undefined'){fogBanks.length=0;fogEv.day=-1;fogEv.intensity=0;fogEv.forced=false;fogEv.afterRainUntil=-1;fogEv.prevWeather='sunny'}_wxPlan=null;Wx=[];wxAcc=0;rainFade=0;thunderT=rr(8,18);flash=0;bolt=null;wxWheelOpen=false;timePanelOpen=false;setRainSound();kills=0;money=0;bought=[];inv=Array(INV_N).fill(null);if(typeof godInv!=='undefined'){godInv=Array(GOD_INV_N).fill(null);godInvOpen=false;godInvSel=-1}if(gameMode==='supervivencia'){if(diff==='FACIL'){inv[0]={id:'med',n:1};inv[1]={id:'hachaPiedra',n:1}} /* inicial solo en facil: venda + hacha de piedra; normal/dificil ninguno (2026-12-13) */}else inv[0]={id:'pistol',n:1};if(gameMode==='supervivencia'){P.own=Array(WP.length).fill(0);P.mag=Array(WP.length).fill(0);P.res=Array(WP.length).fill(0)}hotbar=Array(HB_N).fill(null);activeHand=1;sel=1;eqArmor=false;eqBoots=false;eqCasco=null;eqPechera=null;invTab='inventario';charSub='equipo';invOpen=false;$('inventory').hidden=true;if(typeof placeMiniMineZones==='function')placeMiniMineZones();syncInv();renderRec();decals.length=0;chunkCache.clear();$('menu').hidden=$('dead').hidden=$('deadText').hidden=$('shop').hidden=$('pause').hidden=$('controls').hidden=$('options').hidden=$('exit').hidden=$('help').hidden=true;$('godTp').hidden=$('godDay').hidden=$('godZomb').hidden=true;godTpOpen=false;godDayOpen=false;godZombOpen=false;$('wxWheel').hidden=$('timePanel').hidden=$('save').hidden=$('saveConfirm').hidden=$('biome').hidden=true;if(typeof window!=='undefined'&&window.__introEnd)window.__introEnd();if(gameMode==='supervivencia'){wave=0;waveTotal=0;waveSpawned=0;survDay=1;placeCrates();placeMetalCrates();placeCardboard();placeMilitary();placeBarrels();{if(opts&&opts.charCreate){st='charcreate';if(typeof window!=='undefined')window.__hidePlayer=true;camX=P.x-VW/2;camY=P.y-VH/2}else{st='play';toast('DÍA 1')}}}else {gameMin=17*60+40;{if(opts&&opts.charCreate){wave=0;waveTotal=0;waveSpawned=0;st='charcreate';if(typeof window!=='undefined')window.__hidePlayer=true;camX=P.x-VW/2;camY=P.y-VH/2}else{startWave(1);if(opts&&opts.intro)showWaveIntro()}}}climateTick();if(opts&&opts.charCreate&&gameMode==='supervivencia'&&typeof palPalomaInicial==='function')palPalomaInicial();$('wrap').focus();setMenuMusic();syncGodBadge()}
/* ---------- OLEADAS (dificultad Normal: crece de forma constante) ---------- */
/* Oleada n trae 6+n*4 zombis (10, 14, 18...), aparecen más rápido y más
   juntos cuanto más alta es la oleada; los corredores e hinchados son
   más frecuentes y todos son un poco más rápidos. */
/* Mis cajas de madera ya no se reponen al cambiar de
   oleada: aplico el plan de la semilla segun dificultad y ajuste de
   recursos, y crateState deja fuera las destruidas para siempre en
   esa partida. Metal, militar y barriles siguen como estaban. */
function crateWet(x,y){return typeof waterPx==='function'&&(waterPx(x*T+16,y*T+16)||waterPx(x*T+16,y*T+30)||waterPx(x*T+6,y*T+30)||waterPx(x*T+26,y*T+30))}
function placeCrates(){if(typeof applySurfaceCrates==='function')applySurfaceCrates(4)}
function placeMetalCrates(){const n=resCount(METAL_CRATES.length);METAL_CRATES.forEach(([x,y],i)=>{if(i<n&&!crateWet(x,y)){delete tileHp[x+','+y];if(M[y][x]!==10){M[y][x]=10;paintTile(x,y)}}else if(M[y][x]===10){M[y][x]=0;paintTile(x,y)}})}
function placeCardboard(){} /* compatibilidad: ya no pongo cajas de carton */
function placeMilitary(){const n=resCount(MILITARY_CRATES.length);MILITARY_CRATES.forEach(([x,y],i)=>{if(i<n&&!crateWet(x,y)){delete tileHp[x+','+y];if(M[y][x]!==18){M[y][x]=18;paintTile(x,y)}}else if(M[y][x]===18){M[y][x]=0;paintTile(x,y)}})}
function placeBarrels(){for(let y=0;y<MH;y++)for(let x=0;x<MW;x++)if(M[y][x]===9){M[y][x]=0;paintTile(x,y)}
 const want=Math.max(1,Math.round(4*resQty/5));let n=0,g=0;while(n<want&&g++<80){const x=1+(rnd()*(MW-2)|0),y=1+(rnd()*(MH-2)|0);if(M[y][x]===0&&Math.hypot(x-spawnTX,y-spawnTY)>4&&!nearRuin(x,y)&&!crateWet(x,y)){M[y][x]=9;paintTile(x,y);n++}}}
/* ---------- ZOMBIS NUNCA DENTRO DE LA BASE (solo pruebas) ----------
   Causa del bug: el spawn elegia un punto fuera de pantalla a 8-15
   tiles del jugador sin mirar si ese punto caia dentro de su recinto
   cercado (la parte de la base fuera de pantalla).
   Metodo, en plastilina: desde el tile candidato se hace una
   inundacion (BFS) caminando por suelo pisables, tratando los muros
   (90) y las puertas (92 cerrada y 93 ABIERTA: es su base igual)
   como pared que no se cruza. Si la inundacion llega a 130 tiles del
   candidato sin cruzar construccion, esta fuera. Si se agota
   encerrada y el cerco incluye construccion del jugador, esta
   DENTRO de la base y el punto se rechaza (se reintenta en otro
   angulo/distancia, misma cantidad y horarios de siempre).
   Recintos naturales sin construccion (bolsillo de arboles/agua,
   ruinas) no cuentan como base: si el cerco no tiene muro/puerta
   del jugador, el punto vale. Cueva/bunker no usan estos spawns.
   Base enorme (interior de mas de 260 tiles de ancho): si hay
   bandera de base marcada y el candidato cae a 45 tiles o menos de
   ella estando el jugador cerca de su base, tambien se rechaza.
   Rendimiento: BFS acotado a un disco de radio 130 tiles con arrays
   tipados reutilizados y sello de generacion (sin asignaciones ni
   claves string por chequeo); solo corre al elegir punto de spawn,
   no por fotograma. Sin cache guardada: se recalcula, guardados
   viejos intactos. */
let _baseStamp=null,_baseQueue=null,_baseGen=0;
function insidePlayerBase(tx,ty){
 if(typeof inCave!=='undefined'&&inCave)return false;
 if(typeof inTestZone!=='undefined'&&inTestZone)return false;
 if(tx<1||ty<1||tx>=MW-1||ty>=MH-1)return false;
 const t0=M[ty][tx];if(t0===90||t0===92||t0===93)return true;
 if(typeof placedFlags!=='undefined'&&placedFlags.length){
  for(const f of placedFlags){if(!f.base)continue;
   if(Math.hypot(tx-f.tx,ty-f.ty)<=45&&Math.hypot(P.x/T-f.tx,P.y/T-f.ty)<=75)return true}}
 const R=130,R2=R*R;
 if(!_baseStamp||_baseStamp.length<MW*MH){_baseStamp=new Int32Array(MW*MH);_baseQueue=new Int32Array(60000);_baseGen=0}
 _baseGen++;if(_baseGen>=2000000000){_baseStamp.fill(0);_baseGen=1}
 const gen=_baseGen,q=_baseQueue,st=_baseStamp;
 /* Busco la salida yendo siempre al tile alcanzable mas lejos del
    candidato (monticulo por distancia), no inundando en anillos:
    en campo abierto llego a 130 tiles en unos cientos de pasos en
    vez de recorrer el disco entero de ~53.000 tiles, y si estoy
    encerrado recorro solo mi interior. La respuesta es la misma:
    hay salida lejos o no la hay. Esto se llamaba por arbol y por
    nido en cada fotograma y me bajaba a 30 FPS. */
 const _esMuro=(x,y)=>M[y]&&(M[y][x]===90||M[y][x]===92||M[y][x]===93);
 const _dist2=i=>{const dx=(i%MW)-tx,dy=((i/MW)|0)-ty;return dx*dx+dy*dy};
 let qt=0,sawBuild=false;
 const start=ty*MW+tx;st[start]=gen;q[qt++]=start;
 while(qt>0){
  /* saco el tile mas lejos del monticulo */
  const cur=q[0];qt--;if(qt>0){q[0]=q[qt];let i=0;for(;;){let l=i*2+1,r=l+1,m=i;
   if(l<qt&&_dist2(q[l])>_dist2(q[m]))m=l;
   if(r<qt&&_dist2(q[r])>_dist2(q[m]))m=r;
   if(m===i)break;const tmp=q[i];q[i]=q[m];q[m]=tmp;i=m}}
  const cx=cur%MW,cy=(cur/MW)|0;
  const dx=cx-tx,dy=cy-ty;
  if(dx*dx+dy*dy>R2)return false; /* llego lejos sin cruzar el cerco: fuera */
  for(let dir=0;dir<4;dir++){
   const nx=cx+(dir===0?1:dir===1?-1:0),ny=cy+(dir===2?1:dir===3?-1:0);
   if(nx<1||ny<1||nx>=MW-1||ny>=MH-1)continue;
   const ni=ny*MW+nx;if(st[ni]===gen)continue;st[ni]=gen;
   const nt=M[ny][nx];
   if(nt===90||nt===92||nt===93){sawBuild=true;continue}
   /* Huequito de 1 o 2 tiles en una linea recta de muro: lo trato
      como muro, la base sigue siendo base aunque falte ese pedazo.
      Es hueco si hay construccion a ambos lados en linea recta. */
   if((_esMuro(nx-1,ny)&&_esMuro(nx+1,ny))||(_esMuro(nx-2,ny)&&_esMuro(nx+1,ny))||
      (_esMuro(nx-1,ny)&&_esMuro(nx+2,ny))||(_esMuro(nx,ny-1)&&_esMuro(nx,ny+1))||
      (_esMuro(nx,ny-2)&&_esMuro(nx,ny+1))||(_esMuro(nx,ny-1)&&_esMuro(nx,ny+2))){
    sawBuild=true;continue}
   if(!WALK_T.includes(nt))continue;
   if(qt<q.length){let i=qt++;q[i]=ni;
    while(i>0){const par=(i-1)>>1;if(_dist2(q[i])<=_dist2(q[par]))break;
     const tmp=q[i];q[i]=q[par];q[par]=tmp;i=par}}
  }
 }
 return sawBuild; /* encerrado: solo es base si el cerco es del jugador */
}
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
  if(insidePlayerBase(tx,ty))continue;
  return[x,y]}
 /* Respaldo: el tile caminable más cercano a >300 px (anillos en espiral,
    no un tile al azar del mapa entero). */
 for(let r=10;r<40;r++)for(let k=0;k<24;k++){const a=k/24*6.283185307;
  const x=P.x+Math.cos(a)*r*T,y=P.y+Math.sin(a)*r*T;
  const tx=Math.floor(x/T),ty=Math.floor(y/T);
  if(tx<1||ty<1||tx>=MW-1||ty>=MH-1)continue;
  if(!WALK_T.includes(M[ty][tx]))continue;
  if(blk(x,y))continue;
  if(insidePlayerBase(tx,ty))continue;
  return[x,y]}
 return null}
function farSpawn(){const p=randSpawnPoint();return p||[spawnTX*T+16,spawnTY*T+16]}
/* ---------- SPAWN CERCANO DE OLEADAS (v2026-12-07, Frente 2) ---------- */
/* Los zombis de la oleada nacen CERCA del jugador: 8-15 baldosas
   (256-480 px), en suelo caminable y sin bloque, nunca encima del
   jugador (mín. 8 baldosas) ni dentro de roca/muros. Si no hay sitio
   en 40 intentos, anillos en espiral de 8 a 15 baldosas. El JEFE sigue
   con farSpawn y la distribución uniforme/personaje ya no manda aquí:
   la oleada siempre sale cerquita, esté donde esté el jugador. */
function nearSpawnPoint(){for(let i=0;i<40;i++){const a=rnd()*6.283185307,d=(8+rnd()*7)*T;
  const x=P.x+Math.cos(a)*d,y=P.y+Math.sin(a)*d;
  const tx=Math.floor(x/T),ty=Math.floor(y/T);
  if(tx<1||ty<1||tx>=MW-1||ty>=MH-1)continue;
  if(!WALK_T.includes(M[ty][tx]))continue;
  if(blk(x,y))continue;
  if(insidePlayerBase(tx,ty))continue;
  return[x,y]}
 for(let r=8;r<=15;r++)for(let k=0;k<24;k++){const a=k/24*6.283185307;
  const x=P.x+Math.cos(a)*r*T,y=P.y+Math.sin(a)*r*T;
  const tx=Math.floor(x/T),ty=Math.floor(y/T);
  if(tx<1||ty<1||tx>=MW-1||ty>=MH-1)continue;
  if(!WALK_T.includes(M[ty][tx]))continue;
  if(blk(x,y))continue;
  if(insidePlayerBase(tx,ty))continue;
  return[x,y]}
 return null}
/* ---------- DISTRIBUCIÓN DE ZOMBIS (v2026-11-24, Parte B) ---------- */
/* 'personaje': el spawn local actual (300-900 px del jugador).
   'uniforme': un bioma al azar (pradera incluida, id 0) y un punto al
     azar dentro de su círculo (BIOMES de world.js); las hordas se
     reparten por todo el mapa.
   'ciudad': 70% dentro del rectángulo de la ciudad (CITY_RECT, el
     mismo de findBiomeSpawn) y 30% repartida por los demás biomas
   (fuera de la ciudad).
   El JEFE sigue con farSpawn (cerca del jugador), sin tocar. */
function sampleBiomePoint(noCity){for(let i=0;i<40;i++){const bid=(rnd()*6)|0;let tx,ty;if(bid===0){tx=1+((rnd()*(MW-2))|0);ty=1+((rnd()*(MH-2))|0)}else{const b=BIOMES[bid-1],a=rnd()*6.283185307,r=Math.sqrt(rnd())*b.r;tx=Math.floor(b.cx+Math.cos(a)*r);ty=Math.floor(b.cy+Math.sin(a)*r)}if(tx<1||ty<1||tx>=MW-1||ty>=MH-1)continue;if(noCity&&tx>=CITY_RECT.x0&&tx<=CITY_RECT.x1&&ty>=CITY_RECT.y0&&ty<=CITY_RECT.y1)continue;if(!WALK_T.includes(M[ty][tx]))continue;if(blk(tx*T+16,ty*T+16))continue;if(insidePlayerBase(tx,ty))continue;return[tx*T+16,ty*T+16]}return null}
function sampleCityPoint(){for(let i=0;i<40;i++){const tx=CITY_RECT.x0+((rnd()*(CITY_RECT.x1-CITY_RECT.x0+1))|0),ty=CITY_RECT.y0+((rnd()*(CITY_RECT.y1-CITY_RECT.y0+1))|0);if(!WALK_T.includes(M[ty][tx]))continue;if(blk(tx*T+16,ty*T+16))continue;if(insidePlayerBase(tx,ty))continue;return[tx*T+16,ty*T+16]}return null}
function distSpawnPoint(){if(zombieDist==='personaje')return randSpawnPoint();return sampleBiomePoint(false)||randSpawnPoint()}
function startWave(n){wave=n;waveTotal=Math.max(1,Math.round((6+n*4)*DIFF[diff].wv*densityMult(n)));waveSpawned=0;hordeQueue=[];spawnT=.25;st='play';placeCrates();placeMetalCrates();placeCardboard();placeMilitary();placeBarrels();
 if(n%5===0){waveTotal+=1;waveSpawned=1;const bp=farSpawn(),c=ZT[5];Z.push({x:bp[0],y:bp[1],t:5,hp:c.hp*DIFF[diff].hp,sp:rr(c.sp[0],c.sp[1])*(1+Math.min(wave*.02,.25)),ph:rnd()*6,at:0,kx:0,ky:0,f:0,dir:2,side:1,g:rr(2,8),lc:99,lg:0,slow:0,sc:0,dm:{arm:0,leg:0,head:0},lastW:0,variante:1+Math.floor(rnd()*3)});toast('¡JEFE! · OLEADA '+n)}else toast('OLEADA '+n)}
function waveClear(){const b=25+wave*5;money+=b;if(typeof sMoney==='function')sMoney();updateRec();openSaveScreen()}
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
  if(blk(x,y))continue;
  /* El centro ya paso insidePlayerBase: el miembro solo puede caer
     dentro si un muro/puerta cruza el segmento centro->miembro. */
  let cruza=false;for(let k=1;k<10&&!cruza;k++){const sx=cx+(x-cx)*k/10,sy=cy+(y-cy)*k/10;
   const st2=M[Math.floor(sy/T)]&&M[Math.floor(sy/T)][Math.floor(sx/T)];
   if(st2===90||st2===92||st2===93)cruza=true}
  if(cruza)continue;return[x,y]}return[cx,cy]}
/* Forma un grupo: elige UN punto CERCA del jugador con nearSpawnPoint
   (8-15 baldosas); si no hay suelo caminable cerca (p. ej. jugador en
   una islita rodeada de agua), respaldo local y luego la distribución
   actual, para que la oleada nunca se quede sin salir. Encola sus
   miembros. Devuelve cuántos encoló. */
function enqueueHordeGroup(){const rem=waveTotal-waveSpawned-hordeQueue.length;
 if(rem<=0)return 0;const pt=nearSpawnPoint()||randSpawnPoint()||distSpawnPoint();if(!pt)return 0;
 const n=hordeGroupSize(rem);
 for(let i=0;i<n;i++){const m=hordeMemberPoint(pt[0],pt[1]);hordeQueue.push({x:m[0],y:m[1]})}
 return n}
/* Saca de la cola mientras haya hueco bajo el tope. Solo aquí avanza
   waveSpawned: el zombi cuenta cuando nace de verdad. */
function drainHordeQueue(){while(hordeQueue.length&&Z.length<hordeCap){
 const j=hordeQueue.shift();if(spawnZAt(j.x,j.y))waveSpawned++}}
function spawnZAt(x,y,forceT){const q=rnd(),rC=Math.min(.22+wave*.02,.35),bC=rC+Math.min(.16+wave*.015,.28),tC=bC+(wave>=3?Math.min(.04+(wave-3)*.02,.12):0),sC=tC+(wave>=1?Math.min(.03+(wave-1)*.015,.10):0),eC=sC+(wave>=2?Math.min(.05+(wave-2)*.015,.12):0),t=forceT!==undefined?forceT:(q<rC?1:q<bC?2:q<tC?3:q<sC?4:q<eC?6:0),c=ZT[t];Z.push({x,y,t,hp:c.hp*DIFF[diff].hp,sp:rr(c.sp[0],c.sp[1])*(1+Math.min(wave*.02,.25)),ph:rnd()*6,at:0,kx:0,ky:0,f:0,dir:2,side:rnd()<.5?-1:1,g:rr(2,8),lc:rr(0,1.5),lg:0,slow:0,sc:rr(1,2),dm:{arm:0,leg:0,head:0},lastW:0,variante:t===0?1+Math.floor(rnd()*6):1+Math.floor(rnd()*3) /* jefe también 1-3 (2026-12-13) */});return true}
/* Supervivencia: dificultad suave (2026-12-13, moría a cada rato
   jugando sin trucos). Horario de aparición según dificultad:
   FÁCIL 20:00-00:00, NORMAL 19:00-01:00, DIFÍCIL 19:00-02:00.
   Cantidad TOTAL por noche y tope simultáneo (tabla declarada):
     tramo      días 1-2   días 3-5   día 6+
     FÁCIL      6 / 2      8 / 3      10 / 3
     NORMAL     9 / 3      11 / 3     14 / 4
     DIFÍCIL    12 / 3     15 / 4     18 / 5
   (total de la noche / máximo a la vez). Pasado el día 6 sube +1 total
   cada 7 días, máximo +4: nunca es una horda de oleadas.
   Especiales en curva suave: corredor desde el día 2, hinchado desde
   el 3, escupidor desde el 4, EXPLOSIVO solo desde el día 6 y tanque
   desde el 9. El jefe no sale en supervivencia.
   Día de respiro: en cada semana de 7 días (1-7, 8-14,...) un día
   sorteado por la semilla del mundo casi no trae zombis (1 solo, normal,
   tope 1), igual en las 3 dificultades y SIN aviso previo: se nota la
   calma. Al ser por semilla, guardar/cargar no cambia el sorteo. */
let survNightState={night:0,spawned:0};
function survNightWindow(){const hl=(typeof hlNightWindow==='function')?hlNightWindow():null;if(hl)return hl;return diff==='FACIL'?{start:1200,dur:240}:diff==='DIFICIL'?{start:1140,dur:420}:{start:1140,dur:360}} /* desde el día 6 normal/difícil manda el horario sorteado (horde-learning.js) */
/* La noche que cruza medianoche pertenece al día en que empezó:
   a las 00:30 del día 7 sigue siendo la noche del día 6. */
function survNightDay(){return gameMin<720?Math.max(1,survDay-1):survDay}
function survNightT(){const w=survNightWindow();return (gameMin-w.start+1440)%1440}
function survIsNight(){return survNightT()<survNightWindow().dur}
function survNightIntensity(){const w=survNightWindow(),t=survNightT();if(t>=w.dur)return 0;return Math.max(.15,Math.sin(Math.PI*t/w.dur))}
function survRestNight(nd){nd=nd||survNightDay();const week=Math.floor((nd-1)/7);let h=((typeof mapSeed!=='undefined'?mapSeed:7)>>>0)^Math.imul(week+1,2654435761);h^=h>>>13;h=Math.imul(h,1274126177);h^=h>>>16;return (nd-1)%7===((h>>>0)%7)}
function survNightPlan(nd){nd=nd||survNightDay();const tramo=nd<=2?0:nd<=5?1:2;
 const tabla={FACIL:[[6,2],[8,3],[10,3]],NORMAL:[[9,3],[11,3],[14,4]],DIFICIL:[[12,3],[15,4],[18,5]]};
 let total=tabla[diff][tramo][0],cap=tabla[diff][tramo][1];
 if(nd>6)total+=Math.min(4,Math.floor((nd-6)/7));
 if(typeof hlTotalMult==='function')total=Math.max(1,Math.round(total*hlTotalMult(nd))); /* cantidad sorteada ±, modula el plan */
 const respiro=survRestNight(nd);if(respiro){total=1;cap=1}
 return{total,cap,respiro,tramo}}
function survNightCap(){return survNightPlan().cap}
function survSpawnPoint(){for(let i=0;i<40;i++){const a=rnd()*6.283185307,d=260+rnd()*220;const x=P.x+Math.cos(a)*d,y=P.y+Math.sin(a)*d;const tx=Math.floor(x/T),ty=Math.floor(y/T);if(tx<1||ty<1||tx>=MW-1||ty>=MH-1)continue;if(!WALK_T.includes(M[ty][tx]))continue;if(blk(x,y))continue;if(insidePlayerBase(tx,ty))continue;return[x,y]}return randSpawnPoint()}
let survStartBiome=-1,initialSpawnTX=null,initialSpawnTY=null;
function survZombieType(){const nd=survNightDay();if(survRestNight(nd))return 0;
 const esp=diff==='FACIL'?.7:diff==='DIFICIL'?1.25:1,pool=[[0,10]];
 if(nd>=2)pool.push([1,(2.5+(nd>=6?1:0))*esp]);
 if(nd>=3)pool.push([2,(1.8+(nd>=6?.7:0))*esp]);
 if(nd>=4)pool.push([4,(1.2+(nd>=6?.6:0))*esp]);
 if(nd>=6)pool.push([6,1.6*esp]); /* explotador: solo desde el día 6 */
 if(nd>=9)pool.push([3,.7*esp]);
 let tot=0;for(const e of pool)tot+=e[1];let r=rnd()*tot;for(const e of pool){r-=e[1];if(r<=0)return e[0]}return 0}
function survSpawnTick(dt){if(typeof hlTick==='function')hlTick(dt);const inten=survNightIntensity();if(inten<=0)return;
 const nd=survNightDay(),plan=survNightPlan(nd);
 if(survNightState.night!==nd){survNightState={night:nd,spawned:0};spawnT=Math.min(spawnT,6)}
 if(survNightState.spawned>=plan.total)return;
 spawnT-=dt;if(Z.filter(z=>!z.dead&&!z.vaga).length>=plan.cap)return; /* los vagando no cuentan para el tope de la noche */
 /* El total de la noche se reparte por la ventana: el día de juego
    dura 18 min reales, así 1 hora de juego = 45 s reales. */
 const ventanaReal=survNightWindow().dur*.75;
 const iv=Math.max(4,(ventanaReal/(plan.total+1))*(1.3-.6*inten));
 if(spawnT<=0){spawnT=iv;const tipo=survZombieType();
 /* Explosivo en supervivencia (2026-12-13): aparece SOLITO, sin
    enemigos alrededor (ninguno a 260 px del punto de aparición), y
    los demás zombis tampoco nacen pegados a un explosivo solo. Su
    plan se sortea 50/50 al nacer: 'jugador' busca explotar cerca del
    jugador; 'muro', si no logra ubicarlo y se queda unos segundos
    pegado a un muro sin poder acercarse, explota al lado del muro.
    En oleadas el explosivo queda tal cual. */
 let pt=null;
 for(let tries=0;tries<14&&!pt;tries++){const hlPt=(typeof hlSpawnPoint==='function')?hlSpawnPoint(tipo,plan.total?survNightState.spawned/plan.total:0,survNightState.spawned):null;const c=hlPt||survSpawnPoint();if(!c)break;
  if(tipo===6&&Z.some(o=>!o.dead&&Math.hypot(o.x-c[0],o.y-c[1])<260))continue;
  if(tipo!==6&&Z.some(o=>!o.dead&&o.t===6&&o.survSolo&&Math.hypot(o.x-c[0],o.y-c[1])<220))continue;
  pt=c}
 if(!pt){spawnT=1;return}
 const antes=Z.length;spawnZAt(pt[0],pt[1],tipo);
 if(Z.length>antes)survNightState.spawned++;
 if(tipo===6&&Z.length>antes){const z=Z[Z.length-1];z.survSolo=true;z.boomPlan=Math.random()<.5?'jugador':'muro';z.wallStuckT=0}}}
function spawnZ(){for(let i=0;i<30;i++){const pt=distSpawnPoint();if(!pt)continue;return spawnZAt(pt[0],pt[1])}return false}
const blk=(x,y)=>{const _tx=Math.floor(x/T),_ty=Math.floor(y/T);if(typeof workbenchAt==='function'&&workbenchAt(_tx,_ty)>=0)return true;if(typeof storageAt==='function'&&storageAt(_tx,_ty)>=0)return true;return sol(x-6,y-5)||sol(x+6,y-5)||sol(x-6,y+2)||sol(x+6,y+2)||(inCave&&typeof caveRiverAt==='function'&&(caveRiverAt(x-6,y+16)||caveRiverAt(x+6,y+16)||caveRiverAt(x-6,y+21)||caveRiverAt(x,y+21)||caveRiverAt(x+6,y+21)))};
/* Junto a vallas y puertas el personaje baja unos píxeles más: la parte
   alta de la baldosa (10 px) no bloquea al personaje, así al acercarse
   del todo hacia abajo se le ve la parte superior sobre la cerca. */
/* Bloques de arcilla: no me los piso ni se los pisan los enemigos.
   Guardo sus tiles en un mapa para no recorrer miles de nodos en
   cada paso; uno ya recogido, en espera de respawn, no bloquea
   porque no se ve, y al volver la colision regresa sola. Vale en
   superficie y en cueva, cada una con su lista de nodos. */
let _arcillaTiles=null,_arcillaTilesRef=null,_arcillaTilesN=-1;
function arcillaSolidAt(tx,ty){
 if(typeof inTestZone!=='undefined'&&inTestZone)return false;
 const _cave=typeof inCave!=='undefined'&&inCave;
 const list=_cave?(typeof curGather!=='undefined'?curGather:null):(typeof gatherNodes!=='undefined'?gatherNodes:null);
 if(!list)return false;
 if(_arcillaTilesRef!==list||_arcillaTilesN!==list.length){
  _arcillaTiles=new Set();_arcillaTilesRef=list;_arcillaTilesN=list.length;
  for(const n of list)if(n.kind==='arcilla')_arcillaTiles.add(n.tx+','+n.ty)}
 const k=tx+','+ty;
 if(!_arcillaTiles.has(k))return false;
 const takenKey=_cave?('cave'+(typeof curCave!=='undefined'&&curCave?curCave.idx:0)+':'+k):k;
 if(typeof gatherTaken!=='undefined'&&gatherTaken[takenKey])return false;
 return true;
}
/* Piedras y minas: no me paro encima ni las atravieso, en
   superficie, cuevas y zona de pruebas. Antes solo la arcilla de
   los nodos de recoleccion estaba en esta colision; las rocas de
   piedra/marmol y las minas de cualquier mineral se dibujaban y se
   picaban o recogian, pero su tile se podia pisar. Guardo los
   tiles en un mapa cacheado para no recorrer miles de nodos y
   minas en cada paso. Una piedra recogida o una mina agotada no
   bloquea porque no se ve; al respawnear, la colision regresa con
   el sprite. Si ya estoy parado sobre el tile al cargar o al
   salir del modo DIOS con noclip, dejo salir caminando para no
   quedarme atrapado dentro de la roca. */
let _rocaMinaTiles=null,_rocaMinaGatherRef=null,_rocaMinaGatherN=-1,_rocaMinaMinesRef=null,_rocaMinaMinesN=-1,_rocaMinaCaveKey='';
function rocaMinaSolidAt(tx,ty){
 if(typeof inBunker!=='undefined'&&inBunker)return false;
 const _cave=typeof inCave!=='undefined'&&inCave;
 const _test=typeof inTestZone!=='undefined'&&inTestZone;
 const gather=_cave?(typeof curGather!=='undefined'?curGather:null)
  :(_test?null:(typeof gatherNodes!=='undefined'?gatherNodes:null));
 const mines=(_cave||_test)?(typeof curMines!=='undefined'?curMines:null)
  :(typeof surfaceMines!=='undefined'?surfaceMines:null);
 const caveKey=_cave?('cueva'+(typeof curCave!=='undefined'&&curCave?curCave.idx:0)):(_test?'pruebas':'superficie');
 if(_rocaMinaGatherRef!==gather||_rocaMinaGatherN!==(gather?gather.length:-1)
  ||_rocaMinaMinesRef!==mines||_rocaMinaMinesN!==(mines?mines.length:-1)
  ||_rocaMinaCaveKey!==caveKey){
  _rocaMinaTiles=new Map();_rocaMinaGatherRef=gather;_rocaMinaGatherN=gather?gather.length:-1;
  _rocaMinaMinesRef=mines;_rocaMinaMinesN=mines?mines.length:-1;_rocaMinaCaveKey=caveKey;
  const put=(tx,ty,item)=>{const k=tx+','+ty;let a=_rocaMinaTiles.get(k);if(!a){a=[];_rocaMinaTiles.set(k,a)}a.push(item)};
  if(gather)for(const n of gather)if(n.kind==='piedra'||n.kind==='marmol'||n.kind==='cemento')put(n.tx,n.ty,{node:n}); /* cemento tambien es un bloque gris que no piso */
  if(mines)for(const m of mines)put(m.tx,m.ty,{mine:m});
 }
 const items=_rocaMinaTiles&&_rocaMinaTiles.get(tx+','+ty);
 if(!items)return false;
 if(typeof P!=='undefined'&&P&&Math.floor(P.x/T)===tx&&Math.floor(P.y/T)===ty)return false;
 for(const item of items){
  if(item.mine){
   if(typeof mineResLeft!=='function'||mineResLeft(item.mine).r>0)return true;
   continue;
  }
  const n=item.node,k=tx+','+ty;
  const takenKey=_cave?('cave'+(typeof curCave!=='undefined'&&curCave?curCave.idx:0)+':'+k):k;
  const at=(typeof gatherTaken!=='undefined')?gatherTaken[takenKey]:0;
  if(!at)return true;
  const now=(typeof respawnNowMin==='function')?respawnNowMin():0;
  if(now<at)continue;
  if(!_cave&&typeof P!=='undefined'&&P&&Math.hypot(P.x-n.x,P.y-n.y)<460)continue;
  return true;
 }
 return false;
}
/* Piedritas sueltas recogibles y trozos de mineral en el suelo:
   tambien son piedras y no me paro encima. Antes solo los nodos
   de recoleccion y las minas tenian colision; estas van en la
   lista de botin (Pk) y se podian pisar enteras. Colisiono con
   una elipse pegada a su sprite, cacheada por tile para no
   recorrer todo el botin en cada paso. Si una cae justo bajo mis
   pies, dejo salir caminando y recojo con E parado al lado. */
const _PIEDRA_SUELTA=new Set(['piedra','menaCobre','menaHierro','menaPlata','menaOro','menaCristal','carbon','bloqueMarmol','ladrillo','cemento']);
let _piedraSueltaTiles=null,_piedraSueltaN=-1,_piedraSueltaRef=null;
function piedraSueltaSolidAt(x,y){
 if(typeof Pk==='undefined'||!Pk.length)return false;
 if(_piedraSueltaRef!==Pk||_piedraSueltaN!==Pk.length){
  _piedraSueltaTiles=new Map();_piedraSueltaRef=Pk;_piedraSueltaN=Pk.length;
  for(const pk of Pk)if(pk.kind==='res'&&!pk.excPiedra&&!pk.excBloque&&_PIEDRA_SUELTA.has(pk.id)){ /* la piedrita y los bloquecitos de veta que dejo al excavar no me tapan el tunel de 1 tile: los recojo con E al pasar */
   const k=Math.floor(pk.x/T)+','+Math.floor(pk.y/T);
   let a=_piedraSueltaTiles.get(k);if(!a){a=[];_piedraSueltaTiles.set(k,a)}a.push(pk)}}
 const tx=Math.floor(x/T),ty=Math.floor(y/T);
 for(let j=ty-1;j<=ty+1;j++)for(let i=tx-1;i<=tx+1;i++){
  const a=_piedraSueltaTiles.get(i+','+j);if(!a)continue;
  for(const pk of a){
   if(typeof P!=='undefined'&&P&&Math.hypot(P.x-pk.x,P.y-pk.y)<7)continue; /* cayo bajo mis pies: salgo sin atascarme */
   const dx=(x-pk.x)/9,dy=(y-(pk.y+2))/6;
   if(dx*dx+dy*dy<1)return true}}
 return false;
}
const solP=(x,y)=>{const tx=Math.floor(x/T),ty=Math.floor(y/T);if(typeof bedAt==='function'&&bedAt(tx,ty)>=0)return true;if(typeof workbenchAt==='function'&&workbenchAt(tx,ty)>=0)return true;if(typeof furnaceAt==='function'&&furnaceAt(tx,ty)>=0)return true;if(typeof cocinaAt==='function'&&cocinaAt(tx,ty)>=0)return true; /* cocina 2x1 tampoco se pisa */ /* horno: faltaba en la colisión y se traspasaba (2026-12-14); mesa y caja/cofre ya estaban */if(typeof campfireAt==='function'&&campfireAt(tx,ty)>=0)return true; /* fogata: nadie se para encima */if(typeof flagAt==='function'&&flagAt(tx,ty)>=0)return true; /* bandera de base: tampoco se pisa */if(typeof storageAt==='function'&&storageAt(tx,ty)>=0)return true; /* caja/cofre: no se pisan */if(typeof barrilAt==='function'&&barrilAt(tx,ty)>=0)return true; /* barril recolector: su unico tile tampoco se pisa */if(typeof armarioSolidAt==='function'&&armarioSolidAt(x,y))return true; /* armario 1x2: detras del tile de arriba me escondo media cuerpo, como tras un muro; el de abajo no se pisa */if(typeof arbustoBayaSolidAt==='function'&&arbustoBayaSolidAt(tx,ty))return true; /* arbusto de bayas: solido con y sin bayas, recojo parado al lado */if(typeof hongoSolidAt==='function'&&hongoSolidAt(tx,ty))return true; /* hongos: tampoco me paro encima */if(typeof arcillaSolidAt==='function'&&arcillaSolidAt(tx,ty))return true; /* bloques de arcilla: tampoco se pisan */if(typeof rocaMinaSolidAt==='function'&&rocaMinaSolidAt(tx,ty))return true; /* piedras, marmol, cemento y minas de cualquier mineral: solidos en superficie y cuevas */if(typeof piedraSueltaSolidAt==='function'&&piedraSueltaSolidAt(x,y))return true; /* piedritas sueltas y trozos de mineral del suelo: tampoco se pisan */const t=M[ty]&&M[ty][tx];if(t===90&&[1,2,4].includes(wallRot[tx+','+ty]))return true;if(t===92&&(wallRot[tx+','+ty]===1||wallRot[tx+','+ty]===2))return true; /* puerta de perfil cerrada (esquina izq/der): bloquea todo el tile, como el muro de perfil */if(t===90||t===92)return true /* mi muro frontal ocupa todo su tile: antes la franja de arriba era transitable y en una esquina me metia por un ladito */;return sol(x,y)};
/* Agua visual por píxel: el borde suave de lagos, pozas y río puede entrar
   en una baldosa de tierra; para el jugador manda lo que se ve, no solo el
   tile. Los puentes (38) y las baldosas colocadas (94-97) sí se pisan. */
const waterPx=(x,y)=>{if(typeof inTestZone!=='undefined'&&inTestZone)return false;const tx=Math.floor(x/T),ty=Math.floor(y/T);const t=M[ty]&&M[ty][tx];if(t===38||(t>=94&&t<=97))return false;if(t===19||t===37||t===39||t===40||t===43||t===100)return true;if(inCave)return typeof caveRiverAt==='function'&&caveRiverAt(x,y);if(typeof LAKE!=='undefined'&&typeof lakeR==='function'){const dx=x-LAKE.cx*T,dy=y-LAKE.cy*T;if(Math.hypot(dx,dy)<lakeR(Math.atan2(dy,dx)))return true}if(typeof swampPools!=='undefined'&&typeof poolWob==='function'){for(const p of swampPools){const dx=(x/T-p.cx)/p.r,dy=(y/T-p.cy)/p.r;if(Math.abs(dx)<1.6&&Math.abs(dy)<1.6&&Math.hypot(dx,dy)<poolWob(p,Math.atan2(dy,dx)))return true}}if(typeof riverTop==='function'&&typeof riverBot==='function'&&x>=24*MAPK*T&&x<=234*MAPK*T&&y>riverTop(x)&&y<riverBot(x))return true;if(typeof streamRows!=='undefined'&&streamRows.length){const j=Math.floor(y/T)-streamRows[0][0];for(let jj=j-1;jj<=j+1;jj++){if(jj<0||jj>=streamRows.length)continue;const r=streamRows[jj];if(x>=r[1]*T-23&&x<(r[2]+1)*T+23)return true}}if(typeof MAPN!=='undefined'&&MAPN>600&&typeof coastFieldAtPx==='function'&&coastField)return coastFieldAtPx(x,y)<=0;if(typeof islandR==='function'){const dx=x-islandCX,dy=y-islandCY;if(Math.hypot(dx,dy)>=islandR(Math.atan2(dy,dx)))return true}return false};
/* Los pies del sprite llegan hasta y+22: si un pie tocaría agua, no avanza. */
const blkP=(x,y)=>solP(x-6,y-5)||solP(x+6,y-5)||solP(x-6,y+2)||solP(x+6,y+2)||waterPx(x-6,y+16)||waterPx(x+6,y+16)||waterPx(x-6,y+21)||waterPx(x,y+21)||waterPx(x+6,y+21);
/* Colision de mis zombis: la misma solidez que mi personaje
   (solP en las esquinas: horno, cocina, cama, fogata, bandera,
   y hongo incluidos) y el tile entero de arboles y
   plantitas. Antes usaban blk(), que solo miraba mesa y caja, y
   se cruzaban por encima de colocables o se quedaban empujando
   el tronco dentro de la copa. */
let _arbustoTiles=null,_arbustoTilesRef=null,_arbustoTilesN=-1;
const _arbolPlantaTile=(x,y)=>{const tx=Math.floor(x/T),ty=Math.floor(y/T);
 const t=M[ty]&&M[ty][tx];
 if([3,6,7,21,22,23,30,31,33,42,53,100,107].includes(t))return true;
 if(typeof gatherNodes==='undefined')return false;
 /* Arbustos de baya en un mapa cacheado, como la arcilla: recorrer
    gatherNodes entero en cada chequeo de colision de cada zombi
    salia carisimo con decenas de zombis vagando por el mapa. */
 if(_arbustoTilesRef!==gatherNodes||_arbustoTilesN!==gatherNodes.length){
  _arbustoTiles=new Set();_arbustoTilesRef=gatherNodes;_arbustoTilesN=gatherNodes.length;
  for(const n of gatherNodes)if(n.kind==='arbustoBaya')_arbustoTiles.add(n.tx+','+n.ty)}
 return _arbustoTiles.has(tx+','+ty)};
const blkZ=(x,y)=>_arbolPlantaTile(x,y)||_arbolPlantaTile(x-6,y-5)||_arbolPlantaTile(x+6,y-5)||_arbolPlantaTile(x-6,y+2)||_arbolPlantaTile(x+6,y+2)||solP(x-6,y-5)||solP(x+6,y-5)||solP(x-6,y+2)||solP(x+6,y+2);
/* Si ya estoy dentro de una colision (p. ej. puse una fogata pegada
   y una esquina de mi caja quedo en su tile), mido que tan metido
   estoy: sumo, por cada punto de choque bloqueado, la distancia al
   borde mas cercano de su tile. Solo dejo avanzar si el paso me
   saca (la medida baja); meterme mas o cruzar el muro la sube al
   principio y sigue bloqueado. Asi nunca quedo atascado sin salida
   y tampoco atravieso muros. Vale igual para mis zombis. */
function _blkDepth(e,x,y){
 let d=0;
 const pt=(px,py,hit)=>{if(!hit)return;const lx=px-Math.floor(px/T)*T,ly=py-Math.floor(py/T)*T;d+=Math.min(lx,T-lx,ly,T-ly)};
 if(e===P){
  pt(x-6,y-5,solP(x-6,y-5));pt(x+6,y-5,solP(x+6,y-5));
  pt(x-6,y+2,solP(x-6,y+2));pt(x+6,y+2,solP(x+6,y+2));
  pt(x-6,y+16,waterPx(x-6,y+16));pt(x+6,y+16,waterPx(x+6,y+16));
  pt(x-6,y+21,waterPx(x-6,y+21));pt(x,y+21,waterPx(x,y+21));pt(x+6,y+21,waterPx(x+6,y+21));
 }else{
  pt(x,y,_arbolPlantaTile(x,y));
  for(const[ox,oy]of[[-6,-5],[6,-5],[-6,2],[6,2]]){
   pt(x+ox,y+oy,_arbolPlantaTile(x+ox,y+oy)||solP(x+ox,y+oy));
  }
 }
 return d;
}
const mv=(e,dx,dy)=>{const b=(e===P&&godMode&&godNoclip)?(e.x+dx<0||e.y+dy<0||e.x+dx>=MW*T||e.y+dy>=MH*T):(e===P?blkP(e.x+dx,e.y+dy):blkZ(e.x+dx,e.y+dy));if(!b){e.x+=dx;e.y+=dy;return 1}if(!(e===P&&godMode&&godNoclip)&&_blkDepth(e,e.x+dx,e.y+dy)<_blkDepth(e,e.x,e.y)-.001){e.x+=dx;e.y+=dy;return 1}return 0};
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
const AXE_DMG=18,AXE_RATE=.55,AXE_RANGE=34; /* alcance corto: casi tocando (2026-12-17) */
const MELEE_DMG={hachaPiedra:11,hachaHierro:22,hachaAcero:37, /* hachas en combate: piedra 11 (6+5), hierro 22 y acero 37: misma proporción factor 11/6≈1,83 sobre 12 y 20, redondeando (2026-12-13) */martilloPiedra:8,martillo:14,picoCobre:16,picoHierro:20,machete:30,bate:22,hachaCombate:38,katana:34,cuchilloCaza:26,cuchilloPiedra:14} /* cuchillos: piedra 14 = hacha de piedra 11+3; caza 26 por 2 barras de hierro, bajo machete 30 y katana 34 */;
const MELEE_NAME={hachaPiedra:'HACHA DE PIEDRA',hachaHierro:'HACHA DE HIERRO',hachaAcero:'HACHA DE ACERO',martilloPiedra:'MARTILLO DE PIEDRA',martillo:'MARTILLO DE HIERRO',picoCobre:'PICO DE COBRE',picoHierro:'PICO DE HIERRO',machete:'MACHETE',bate:'BATE DE BÉISBOL',hachaCombate:'HACHA DE COMBATE',katana:'KATANA',cuchilloCaza:'CUCHILLO DE CAZA',cuchilloPiedra:'CUCHILLO DE PIEDRA'};
const MELEE_RANGE={hachaPiedra:34,hachaHierro:34,hachaAcero:34,martilloPiedra:34,martillo:34,picoCobre:34,picoHierro:34,machete:36,bate:38,hachaCombate:36,katana:38,cuchilloCaza:30,cuchilloPiedra:28}; /* 2026-12-17: antes 50-66 (+radio zombi = pegaba a 2 tiles); ahora casi tocando. Tala/minería usan su propia distancia, sin cambios */
const MELEE_RATE={hachaPiedra:.55,hachaHierro:.5,hachaAcero:.45,martilloPiedra:.6,martillo:.55,picoCobre:.55,picoHierro:.55,machete:.45,bate:.6,hachaCombate:.7,katana:.38,cuchilloCaza:.3,cuchilloPiedra:.34};
const MELEE_HANDS={machete:1,bate:2,hachaCombate:2,katana:1,cuchilloCaza:1,cuchilloPiedra:1}; /* solo las 5 nuevas: las herramientas viejas no cambian de manos */
function activeMeleeId(){const h=hotbar[activeHand];return h&&MELEE_DMG[h.id]!==undefined?h.id:null}
let treeState={},logPiles=[],leafGround=[],playT=0;
const TREE_LEAF={roble:'#3f7a34',pino:'#2c5a34',palmera:'#4a9a44',sauce:'#6aa84a',ceiba:'#3a7a3a',abedul:'#7ab84a',cipres:'#3a6a44',saguaro:'#5a9a5a',mezquite:'#7a9a4a',datilera:'#c83a1e',alamo:'#6ab84a',caoba:'#2f6a30',bambu:'#7ac84a',manglar:'#3a7a44',jacaranda:'#8a6ac8',platano:'#5ab84a'};
const TREE_WOOD={roble:'#6b4423',pino:'#5a3a20',palmera:'#a8804a',sauce:'#8a6a3a',ceiba:'#7a4a2a',abedul:'#d8cfc0',cipres:'#6a4a30',saguaro:'#5a9a5a',mezquite:'#6a4a2a',datilera:'#a8804a',alamo:'#c9b896',caoba:'#7a2f1a',bambu:'#b8c86a',manglar:'#5a3a2a',jacaranda:'#8a6a4a',platano:'#a8804a'};
function treeKey(tx,ty){return tx+','+ty}
function meleeSwing(){
 const _mid0=activeMeleeId();if(!P||P.cd>0||P.rl>0||P.dead)return;P.cd=MELEE_RATE[_mid0]||AXE_RATE;P.useT=.3;P.useKind='axe';
 if(_mid0==='martillo'||_mid0==='martilloPiedra'){P.useT=.27;P.useKind='hammer';if(!P._hammerKeepT0){P._hammerT=0;P._hammerId=_mid0;P._hammerHand=activeHand;P._hammerAim=aim}P._hammerKeepT0=false} /* martillazo como clavar un clavo: si vengo del clic, la animacion ya empezo al alzar y no la reinicio en el impacto */
 if(_mid0==='cuchilloPiedra'||_mid0==='cuchilloCaza'){P._knifeT0=performance.now();P._knifeId=_mid0;P._knifeHand=activeHand;P._knifeAim=aim} /* puñalada: renderer extiende el brazo hacia el enemigo */
 if(['bate','katana','machete'].includes(_mid0) /* hacha de combate: animación de tala, no barrido */){P._swingT0=performance.now();P._swingId=_mid0;P._swingAim=aim;P._swingHand=activeHand} /* bate/katana/machete/hacha de combate (2026-12-17): barrido horizontal siempre, toque o no; renderer levanta y barre */
 /* Enemigo en el arco del hachazo. Se busca ANTES de sonar: con el bate
    suena el aire solo si no golpea y el impacto solo si golpea (antes
    sonaban los dos a la vez al impactar). */
 let best=null,bd=1e9;
 for(const z of Z){if(z.dead)continue;const dx=z.x-P.x,dy=(z.y-12)-(P.y-12),d=Math.hypot(dx,dy);
  if(d<(MELEE_RANGE[_mid0]||AXE_RANGE)+ZT[z.t].r){let da=Math.abs(Math.atan2(dy,dx)-aim);if(da>Math.PI)da=2*Math.PI-da;
   if(da<Math.PI/3&&d<bd){bd=d;best=z}}}
 /* Katana/machete/cuchillos: el sonido de corte es de IMPACTO, solo
    suena si el tajo golpea enemigo; al aire suena su whoosh propio
    (katana candidato 3 el 2026-12-17; machete y cuchillos candidato 1
    el 2026-12-18), nunca aire e impacto a la vez. Bate ya separaba
    aire/impacto. Hachas: su sonido sigue como estaba (tala/golpe). */
 const _crateTgt=!best&&typeof crateNearTarget==='function'?crateNearTarget():null;
 /* Reviso primero si el tajo pega en un animal: antes solo miraba
    zombis para decidir el sonido, así que contra un animal sonaba
    el aire y enseguida el corte. Si impacta, suena solo el impacto;
    el aire queda para cuando no golpeo nada. */
 const _animalSnd=()=>{if(_mid0==='bate'&&typeof playBateAnimal==='function')playBateAnimal();else if(['hachaPiedra','hachaHierro','hachaAcero','hachaCombate'].includes(_mid0))playAU('bate_hit_animal2'); /* cualquier hacha contra animal suena bate_hit_animal2 */else if(['martilloPiedra','martillo'].includes(_mid0))playAU('martillo_hit_animal'); /* martillo de piedra o hierro contra animal: golpe carnoso que elegi */else if(['picoCobre','picoHierro'].includes(_mid0))playAU('pico_hit_animal'); /* pico de cobre o hierro contra animal: punzada que elegi */else if(typeof playMeleeSnd==='function')playMeleeSnd(_mid0)};
 if(!best&&((typeof serpMeleeHit==='function'&&serpMeleeHit(_mid0))||
  (typeof rataMeleeHit==='function'&&rataMeleeHit(_mid0))||
  (typeof escMeleeHit==='function'&&escMeleeHit(_mid0))||
  (typeof palMeleeHit==='function'&&palMeleeHit(_mid0))||
  (typeof crabMeleeHit==='function'&&crabMeleeHit(_mid0))||
  (typeof aranaMeleeHit==='function'&&aranaMeleeHit(_mid0)))){_animalSnd();return}
 if(_mid0==='bate'){if(!best&&!_crateTgt&&typeof playMeleeSnd==='function')playMeleeSnd(_mid0)} /* bate al aire */
 else if(_mid0==='katana'){if(best){if(typeof playMeleeSnd==='function')playMeleeSnd(_mid0)}else if(!_crateTgt)playAU('katana_aire')}
 else if(_mid0==='machete'){if(best){if(typeof playMeleeSnd==='function')playMeleeSnd(_mid0)}else if(!_crateTgt)playAU('machete_aire')}
 else if(['cuchilloCaza','cuchilloPiedra'].includes(_mid0)){if(best){if(typeof playMeleeSnd==='function')playMeleeSnd(_mid0)}else if(!_crateTgt)playAU('cuchillo_aire')}
 else if(_mid0==='hachaCombate'){if(best&&typeof playMeleeSnd==='function')playMeleeSnd(_mid0)} /* mi hacha_swing suena solo al aire: si golpeo enemigo suena el golpe, no el swing */
 else if(typeof playMeleeSnd==='function')playMeleeSnd(_mid0)
 const _md=MELEE_DMG[activeMeleeId()]||AXE_DMG;
 if(best){best.hp-=_md;best.f=.1;best.lastW=_mid0||4;sGrowlHurt(best.t);dmgNum(best.x,best.y-12,_md,best);
  best.kx+=Math.cos(aim)*130;best.ky+=Math.sin(aim)*130;
  blood(best.x,best.y-12,Math.cos(aim)*60,Math.sin(aim)*60,7);if(_mid0==='bate')playAU('bate_hit_enemigo1');else if(!['machete','katana','cuchilloCaza','cuchilloPiedra'].includes(_mid0))sHit(); /* con filo contra zombi también suena solo el corte, sin golpe sintético encima */
  if(best.hp<=0){best.dead=1;best.kb={vx:Math.cos(aim)*130,vy:Math.sin(aim)*130}}else tryDismemberZombie(best,_mid0||4,false);
  return}
 if(_crateTgt){hitCrate(_crateTgt[0],_crateTgt[1],_md,'arma');return}
 if(!['hachaPiedra','hachaHierro','hachaAcero','hachaCombate'].includes(activeMeleeId()))return; /* solo las hachas talan (la de combate también) */
 /* Árbol cercano en la dirección del hachazo. */
 const ptx=Math.floor(P.x/T),pty=Math.floor(P.y/T);let bt=null,btd=1e9,ct=null,ctd=1e9;
 /* Cursor sobre el sprite del árbol (misma caja que el anillo de
    resaltado en renderer.js): manda sobre el arco de apuntado. Sin
    esto, parado DETRÁS del árbol (al norte) y clicando su copa, el
    cursor apunta al norte pero la base queda al sur: el ángulo
    pasaba de 1.4 y el hachazo no registraba nunca (2026-12-14). */
 const mwx=(typeof mx!=='undefined'?mx+camX:NaN),mwy=(typeof my!=='undefined'?my+camY:NaN);
 for(let ty=pty-2;ty<=pty+2;ty++)for(let tx=ptx-2;tx<=ptx+2;tx++){ /* hasta 2 baldosas: la base del tronco queda en el borde de su baldosa y puede estar a menos de 56px aunque su baldosa esté a 2 de distancia; con 1 sola baldosa el hachazo no conectaba y el árbol se quedaba eternamente */
  if(tx<0||ty<0||tx>=MW||ty>=MH)continue;if(!TREE_TILES.includes(M[ty][tx])||M[ty][tx]===33||M[ty][tx]===100)continue; /* el cactus (33) y el manglar (100) no se talan  */
  const bx=tx*T+16,by=ty*T+30,dx=bx-P.x,dy=by-P.y,d=Math.hypot(dx,dy);
  if(dev==='kb'&&d<=60&&Math.abs(mwx-bx)<=55&&mwy>=ty*T+32-150&&mwy<=ty*T+36){
   const score=Math.abs(mwx-bx)+d*.25;if(score<ctd){ctd=score;ct=[tx,ty]}continue}
  /* Manglar (100): está en el agua y desde la orilla la base del tronco
     queda a ~70px; con 56 el hachazo nunca conectaba desde tierra. */
  if(d>(M[ty][tx]===100?82:56))continue;
  let da=Math.abs(Math.atan2(dy,dx)-aim);if(da>Math.PI)da=2*Math.PI-da;
  if(da<1.4&&d<btd){btd=d;bt=[tx,ty]}} /* arco 1.4: la copa alta de los árboles nuevos queda fuera del arco de 1.2 al apuntar desde el lado; los enemigos se revisan antes, así que no afecta el combate */
 const _tgt=ct||bt;if(_tgt)chopTree(_tgt[0],_tgt[1]);else if(_mid0==='hachaCombate')playAU('hacha_swing'); /* no golpeé enemigo, cangrejo ni árbol: swing al aire */
}
function chopTree(tx,ty){
 if(typeof serpienteArbolInteract==='function')serpienteArbolInteract(tx,ty);
 if(M[ty][tx]===33||M[ty][tx]===100)return; /* el cactus y el manglar no se talan */
 const k=treeKey(tx,ty);let st=treeState[k];
 /* Estado «dead» pero el tile sigue siendo árbol visible: inconsistencia
    (p. ej. partida guardada antes del arreglo de carga 2026-12-14).
    El árbol que se ve se puede talar: estado nuevo. */
 if(st&&st.dead){delete treeState[k];st=null}
 if(!st){st=treeState[k]={hits:0,need:5+Math.floor(hs(tx,ty,77)*6),shake:0,falling:false,ang:0,dir:1,dead:false,regrowAt:0,tile:M[ty][tx]}}
 else if(st.need>10){st.need=5+Math.floor(hs(tx,ty,77)*6)} /* estado creado por shakeFruit con need:99 al sacudir fruta (la platanera siempre tiene fruta): normalizar a golpes normales de tala */
 if(st.falling||st.dead)return;
 if(typeof panalAt==='function'&&panalAt(tx,ty)&&typeof abejasMolestar==='function')abejasMolestar(tx,ty,'talar');
 st.hits+=({hachaHierro:2,hachaAcero:3,hachaCombate:2}[typeof activeMeleeId==='function'?activeMeleeId():'']||1);st.shake=.3; /* hierro tala x2, acero x3 por hachazo */playAU('talar'+(1+Math.floor(Math.random()*4)));
 const sp=M[ty][tx]===30?'platano':treeSpecies(M[ty][tx],tx,ty);
 const bx=tx*T+16,by=ty*T+30,lc=TREE_LEAF[sp]||'#4a8a3a';
 for(let i=0;i<5;i++)Pa.push({x:bx+rr(-14,14),y:by-rr(30,70),vx:rr(-24,24),vy:rr(18,42),l:rr(.7,1.3),c:lc,s:2,k:'l'});
 /* Hojitas en el suelo: pocas por árbol, las viejas desaparecen. */
 leafGround.push({x:bx+rr(-18,18),y:by+rr(-4,8),c:lc,l:9,tx,ty});
 const mine=leafGround.filter(l=>l.tx===tx&&l.ty===ty);
 if(mine.length>5)leafGround.splice(leafGround.indexOf(mine[0]),1);
 if(leafGround.length>140)leafGround.splice(0,leafGround.length-140);
 if(st.hits>=st.need){st.falling=true;st.fallDelay=1.3;st.ang=0;st.dir=P.x<bx?1:-1;st.disT=-1;
  /* 3 animaciones de desintegración al azar; en la zona de pruebas rotan
     1,2,3 para poder probarlas todas talando tres árboles. */
  if(typeof inTestZone!=='undefined'&&inTestZone){st.fallAnim=testFallSeq%3;testFallSeq++}
  else st.fallAnim=(Math.random()*3)|0;
  playAU('treeFall')}
}
/* Suelo que queda donde cayó un árbol (vecino más común). Lo usan
   fellTree y la carga de partida. */
function treeGroundAfterFell(tx,ty,st){
 const soil0=groundSoil(tx,ty);const cnt={};let bestG=(typeof inTestZone!=='undefined'&&inTestZone)?95:st.tile===100?40:soil0==='sand'?32:soil0==='swamp'?41:0,bestN=0; /* manglar talado: vuelve el agua de la poza, no tierra */
 if(st.tile!==100)for(let j=ty-1;j<=ty+1;j++)for(let i=tx-1;i<=tx+1;i++){if(i===tx&&j===ty)continue;const n=M[j]&&M[j][i];if([0,1,6,7,13,20,32,41,95].includes(n)){cnt[n]=(cnt[n]||0)+1;if(cnt[n]>bestN){bestN=cnt[n];bestG=n}}}
 return bestG}
/* Rebrote de árboles talados, por
   dificultad y por tipo. Día de juego = 18 min reales (1440 min de
   juego). Con resina (pino, ciprés, mezquite, álamo, abedul):
   fácil 1 día (18 min reales), normal 1 día, difícil 2 días
   (36 min reales). Resto de talables: igual, fácil 1 día, normal
   1 día, difícil 2 días (formulario 2026-12-14, js/respawn.js).
   La duración se fija al caer el árbol, con la dificultad de ese
   momento; cambiar la dificultad después no acorta ni alarga una
   cuenta ya empezada. Se guarda la hora de juego absoluta del
   rebrote (regrowAtGameMin, mismo reloj que fruta/resina:
   fruitTotalMin), así guardar/cargar NO reinicia la cuenta. */
/* Tabla de rebrote: js/respawn.js (formulario 2026-12-14). */
function treeSpeciesOfState(tx,ty,st){return st.tile===30?'platano':treeSpecies(st.tile,tx,ty)}
/* Al cargar partida el mapa se regenera desde la semilla CON los
   árboles en pie, pero treeState trae los ya talados como «dead».
   Sin aplicarlos, esos árboles reaparecían visibles e intalables
   para siempre (chopTree rechazaba el estado dead y el rebrote
   exigía suelo, no árbol): causa raíz del bug 2026-12-14. Aquí se
   les pone su suelo, como cuando cayeron, sin dar botín otra vez.
   La hora de rebrote guardada se respeta tal cual: cargar no
   reinicia la cuenta. Solo una partida vieja sin regrowAtGameMin
   (guardada antes de 2026-12-14) arranca la cuenta completa nueva
   desde la carga, porque su tiempo ya transcurrido no quedó
   guardado en ninguna parte y no se puede recuperar. */
function applyLoadedTreeState(){
 for(const k in treeState){const st=treeState[k];if(!st)continue;
  const[tx,ty]=k.split(',').map(Number);
  if(!M[ty]||M[ty][tx]===undefined){delete treeState[k];continue}
  if(st.tile===undefined&&TREE_TILES.includes(M[ty][tx]))st.tile=M[ty][tx];
  if(st.dead){st.falling=false;
   if(typeof st.regrowAtGameMin!=='number'||!isFinite(st.regrowAtGameMin))respawnArmTree(tx,ty,st);
   else st.regrowAt=playT+Math.max(0,st.regrowAtGameMin-respawnNowMin())/(typeof DAY_RATE!=='undefined'?DAY_RATE:4/3);
   if(M[ty][tx]===st.tile){M[ty][tx]=treeGroundAfterFell(tx,ty,st);paintTile(tx,ty)}}
  else if(st.tile!==undefined&&M[ty][tx]!==st.tile&&!st.falling)delete treeState[k]}}
function fellTree(tx,ty,st){
 /* Guardia (bug 2026-12-11): si el mapa cargado no es el del árbol
    (p. ej. se entró a una cueva mientras caía), no tocarlo: su caída
    queda en pausa y se retoma al volver a su mapa. */
 if(!M[ty]||M[ty][tx]===undefined||M[ty][tx]!==st.tile)return;
 st.dead=true;st.falling=false;respawnArmTree(tx,ty,st);
 const sp=st.tile===30?'platano':treeSpecies(st.tile,tx,ty);
 const bestG=treeGroundAfterFell(tx,ty,st);
 if(!st.noLoot&&fruitReady(tx,ty))dropFruits(tx,ty);if(!st.noLoot&&typeof resinReady==='function'&&resinReady(tx,ty)&&typeof dropResin==='function')dropResin(tx,ty); /* talar también da la resina; explotado no da nada */
 M[ty][tx]=bestG;paintTile(tx,ty);
 /* Manglar talado: la pila de troncos va a la orilla de tierra más
    cercana al jugador, no al agua — en la poza quedaba a ~70px de la
    orilla y la E solo alcanza 44px, troncos inalcanzables. */
 let pileX=tx*T+16,pileY=ty*T+30;
 if(st.tile===100){let bd=1e9;
  for(let j=ty-3;j<=ty+3;j++)for(let i=tx-3;i<=tx+3;i++){
   if(!M[j]||!WALK_T.includes(M[j][i])||waterPx(i*T+16,j*T+16))continue;
   const d=Math.hypot(i*T+16-P.x,j*T+16-P.y);
   if(d<bd){bd=d;pileX=i*T+16;pileY=j*T+24}}}
 if(!st.noLoot){logPiles.push({x:pileX,y:pileY,n:4+Math.floor(hs(tx,ty,99)*2),sticks:3+Math.floor(hs(tx,ty,101)*2),sp}); /* talar siempre da 3-4 palos, un solo sprite de palo en la pila (2026-12-13) */
 if(Math.random()<0.4)Pk.push({x:pileX+rr(-12,12),y:pileY+rr(-4,8),kind:'res',id:'yesca',n:1})} /* arbol explotado: cae sin botin, ni troncos ni palos ni yesca */

}
function treeTick(dt){
 playT+=dt;
 for(const k in treeState){const st=treeState[k];const[tx,ty]=k.split(',').map(Number);
  /* Guardia (bug 2026-12-11): un árbol de superficie que seguía cayendo
     al entrar a una cueva/búnker leía sus coordenadas contra el mapa de
     la cueva (más chico) y rompía el bucle del juego. Si el mapa cargado
     no tiene esa fila, o el tile ya no es el árbol, la entrada queda en
     pausa y se retoma al volver a su mapa. */
  if(!M[ty]||M[ty][tx]===undefined)continue;
  if(st.falling&&M[ty][tx]!==st.tile)continue;
  if(st.shake>0)st.shake-=dt;
  if(st.falling){if(st.fallDelay>0){st.fallDelay-=dt;st.shake=Math.max(st.shake,.12)}
   else if(st.disT!==undefined&&st.disT>=0){st.disT+=dt;
    /* pedacitos que se desprenden mientras se desintegra (acotados) */
    if(Pa.length<420){const sp2=st.tile===30?'platano':treeSpecies(st.tile,tx,ty);
     const lc2=TREE_LEAF[sp2]||'#4a8a3a',wc2=TREE_WOOD[sp2]||'#6b4423';
     const bx2=tx*T+16+st.dir*Math.sin(Math.min(st.ang,1.45))*70,by2=ty*T+30-Math.cos(Math.min(st.ang,1.45))*70;
     for(let i=0;i<5;i++)Pa.push({x:bx2+rr(-46,46),y:by2+rr(-26,26),vx:rr(-46,46)+st.dir*22,vy:rr(-38,26),l:rr(.5,1.15),c:Math.random()<.68?lc2:wc2,s:rr(1.6,3.4),k:'l'})}
    if(st.disT>=1.15)fellTree(tx,ty,st)}
   else{st.ang+=dt*(0.5+Math.abs(st.ang)*1.6);if(Math.abs(st.ang)>=1.45){st.ang=1.45;st.disT=0}}}
  /* Árbol caído: su rebrote lo revisa respawnTreeTick (js/respawn.js). */
 }
 if(typeof respawnTreeTick==='function')respawnTreeTick();
 for(let i=leafGround.length-1;i>=0;i--){leafGround[i].l-=dt;if(leafGround[i].l<=0)leafGround.splice(i,1)}
}


/* ---------- GRANADA VERDE (2026-12-09) ----------
   Equipada en una mano: primer clic pega la mira al cursor con la
   parábola y la marca de caída; segundo clic en el terreno la tira;
   clic derecho / ESC / cambiar de mano cancela sin gastar. Explota a
   los 1,5 s de tirarla. Daño decreciente por distancia; al jugador
   pegado también le daña (menos que a los zombis): la marca roja
   interior avisa de esa zona. Alcance máximo 260 px. */
let grenades=[],grenadeFx=[],grenadeAim=false,grenadeLatch=false;
const GRENADE_RANGE=260,GRENADE_R=112,GRENADE_FUSE=1.5;
function activeGrenade(){const h=hotbar[activeHand];return !!(h&&h.id==='granada'&&(invCount('granada')>0||(typeof godHas==='function'&&godHas('granada'))))} /* desde mi inventario DIOS infinito tambien se tira: no vive en el normal */
function grenadeTarget(){
 let tx=mx+camX,ty=my+camY;
 if(dev==='pad'){tx=P.x+Math.cos(aim)*190;ty=P.y+Math.sin(aim)*190}
 const dx=tx-P.x,dy=ty-P.y,d=Math.hypot(dx,dy);
 if(d>GRENADE_RANGE){tx=P.x+dx/d*GRENADE_RANGE;ty=P.y+dy/d*GRENADE_RANGE}
 else if(d<36&&d>0){tx=P.x+dx/d*36;ty=P.y+dy/d*36}
 return[tx,ty];
}
function grenadeClick(){
 if(grenadeLatch)return;grenadeLatch=true;
 if(!activeGrenade()){grenadeAim=false;return}
 if(!grenadeAim){grenadeAim=true;sPickup();return}
 const[tx,ty]=grenadeTarget();
 grenadeAim=false;
 if(!godMode&&!P._ammoInf)invRemove('granada',1);
 grenades.push({sx:P.x,sy:P.y-16,tx:tx,ty:ty,t:0,flight:.55});
 P.useT=.35;P.useKind='pick';P.cd=Math.max(P.cd,.35);
 playAU('granada_lanzar',1); /* pin + lanzamiento real que elegí (antes tonito sintetizado) */
 syncInv();
}
/* Mi explosion cerca me tumba boca arriba: de 1 a 4 tiles en radio
   circular dano segun cercania, mucha sangre, sin moverme ni hacer
   nada 3-4 s y me levanto solo. Si me mata, caigo con ojos cerrados,
   una parte sale disparada y termina la partida con mi menu de
   muerte. Otra explosion encima dana igual y renueva la caida sin
   pasar de 4 s: no quedo bloqueado para siempre. En DIOS no me tumba. */
function explosionPlayerHit(x,y,kind){
 if(godMode||!P||P.dead)return;
 const pd=Math.hypot(P.x-x,P.y-y),tiles=pd/T;
 if(tiles>4)return;
 const banda=tiles<=1?0:tiles<=2?1:tiles<=3?2:3;
 const dmg=(kind==='dinamita'?[70,50,32,16]:[45,32,20,10])[banda]*factorCasco('explosivo'); /* mi casco me baja la explosion */
 const caida=[4,3.6,3.2,3][banda];
 P.hp-=dmg;if(typeof dmgNum==='function')dmgNum(P.x,P.y-12,dmg,P);
 P.hu=.3;shake=Math.max(shake,banda===0?13:banda===1?10:7);
 /* mucha sangre alrededor, en el suelo y salpicando */
 stamp(P.x,P.y+2,20,'#6e0c18');stamp(P.x-14,P.y+6,11,'#8a1020');
 stamp(P.x+15,P.y+4,10,'#5e0a14');stamp(P.x+4,P.y-8,9,'#8a1020');
 blood(P.x,P.y-12,(P.x-x)*1.5,(P.y-y)*1.5,36,1);
 if(typeof sHurt==='function')sHurt(); /* herido hombre/mujer segun mi personaje */
 if(P.hp<=0){
  P.hp=0;P.caidoT=0;P.caidoMuerto=true;
  if(typeof startDismemberDeath==='function')startDismemberDeath(Math.random()<0.5?'arm':'leg');
  return;
 }
 P.caidoT=Math.min(4,Math.max(P.caidoT||0,caida));
 P.mvx=0;P.mvy=0;P.runF=0;
}
/* Granada y dinamita tambien danan animales en radio circular:
   a 1-2 tiles mueren, a 3-4 pierden una parte importante de su
   vida maxima segun su especie y dificultad, a 5 o mas nada.
   Reuso el herir de cada especie para que cadaver, botin, barrita,
   numeros y respawn al dia siguiente sean como una muerte normal. */
function explosionAnimalHit(x,y,kind){
 const pct=kind==='dinamita'?[2,2,.75,.55]:[2,2,.60,.40];
 const golpe=(a,herir)=>{
  if(!a||a.muerta||a.hp<=0)return;
  const tiles=Math.hypot(a.x-x,a.y-y)/T;
  if(tiles>4)return;
  const banda=tiles<=1?0:tiles<=2?1:tiles<=3?2:3;
  const dmg=Math.max(1,Math.round((a.hpMax||a.hp)*pct[banda]));
  const d=Math.hypot(a.x-x,a.y-y)||1;
  herir(a,dmg,(a.x-x)/d*9,(a.y-y)/d*9);
 };
 if(typeof Aranas!=='undefined')for(const a of Aranas)golpe(a,aranaHerir);
 if(typeof Serpientes!=='undefined')for(const a of Serpientes)golpe(a,serpHerir);
 if(typeof Ratas!=='undefined')for(const a of Ratas){if(a.estado!=='escondida')golpe(a,rataHerir)}
 if(typeof Escorpiones!=='undefined')for(const a of Escorpiones)golpe(a,escHerir);
 if(typeof crabs!=='undefined')for(let i=0;i<crabs.length;i++){const c=crabs[i];crabInit(c,i);
  if(c.vivo&&c.hp>0)golpe(c,(a,dmg)=>crabHit(a,dmg))}
 /* Palomas reunidas en el suelo tambien mueren con la explosion,
    con las mismas bandas que los demas animales. Tomo la foto del
    grupito antes de herir: si no, la primera muerta asusta a las
    demas y salen volando antes de que les llegue el golpe.
    Muertas por explosivo quedan destrozadas y sin botin. */
 if(typeof Palomas!=='undefined'&&typeof palHerir==='function'){
  const enSuelo=Palomas.filter(a=>!a.muerta&&(a.z||0)<=6&&a.estado!=='vuela'&&a.estado!=='seva');
  for(const a of enSuelo)golpe(a,(p,dmg,kx,ky)=>palHerir(p,dmg,kx,ky,'explosion'));
 }
}
/* Explosion contra vegetacion (granada y dinamita), radio de 3 tiles: los arboles explotan
   y caen sin botin, y las plantitas pequenas interactuables (fibra,
   arbusto de bayas, brote de bambu, yesca y hongos) desaparecen bajo
   el humo hasta su respawn. El cesped y la hierba decorativa de los
   tiles no se tocan. Queda la zona negrita de siempre en cada sitio. */
const PLANTA_BOOM_KINDS=['fibra','arbustoBaya','broteBambu','yesca','hongo','hongoTronco','hongoAzul','hongoCoral','hongoVelo'];
function explosionVegetation(x,y){
 if(inCave||(typeof inTestZone!=='undefined'&&inTestZone))return;
 const R3=3*T,gtx=Math.floor(x/T),gty=Math.floor(y/T);
 for(let wy=gty-4;wy<=gty+4;wy++)for(let wx=gtx-4;wx<=gtx+4;wx++){
  if(!M[wy]||wx<0||wx>=MW)continue;
  const t=M[wy][wx];
  if(typeof TREE_TILES==='undefined'||!TREE_TILES.includes(t)||t===33||t===100)continue; /* cactus y manglar no caen, como al talar */
  const bx=wx*T+16,by=wy*T+30;
  if(Math.hypot(bx-x,by-y)>R3)continue;
  const k=treeKey(wx,wy);let st=treeState[k];
  if(st&&(st.falling||st.dead))continue;
  if(!st)st=treeState[k]={hits:0,need:5,shake:0,falling:false,ang:0,dir:1,dead:false,regrowAt:0,tile:t};
  st.tile=t;st.noLoot=true;st.falling=true;st.fallDelay=.12;st.ang=0;st.disT=-1;
  st.dir=bx>=x?1:-1;st.shake=.4;st.fallAnim=(Math.random()*3)|0;
  stamp(bx,by,24,'#2a2a2a');stamp(bx-12,by+4,13,'#1c1c1c');stamp(bx+13,by+3,12,'#333333');
  const sp=t===30?'platano':treeSpecies(t,wx,wy),lc=TREE_LEAF[sp]||'#4a8a3a';
  for(let i=0;i<16;i++)Pa.push({x:bx+rr(-18,18),y:by-rr(10,80),vx:rr(-70,70),vy:rr(-40,50),l:rr(.6,1.3),c:i%3?lc:'#6b4423',s:rr(2,4),k:'l'});
  for(let i=0;i<8;i++)Pa.push({x:bx+rr(-14,14),y:by-rr(0,34),vx:rr(-25,25),vy:-rr(25,65),l:rr(.9,1.7),c:['#5a5a5a','#3a3a3a','#7a7a7a'][i%3],s:rr(5,9),k:'s'});
 }
 if(typeof gatherNodes==='undefined'||typeof gatherTaken==='undefined')return;
 for(const n of gatherNodes){
  if(!PLANTA_BOOM_KINDS.includes(n.kind))continue;
  if(Math.hypot(n.x-x,n.y-y)>R3)continue;
  const k=n.tx+','+n.ty;
  if(typeof respawnGatherPending==='function'&&respawnGatherPending(k))continue; /* ya estaba recogida o explotada */
  respawnScheduleGather(k,'superficie',n.kind);
  gatherTaken['boom:'+k]=gatherTaken[k]; /* marca guardada: el arbusto explotado no se dibuja ni sin bayas */
  stamp(n.x,n.y+2,17,'#2a2a2a');stamp(n.x-8,n.y+5,9,'#1c1c1c');
  /* Humo espeso tapando la desaparicion de la plantita. */
  for(let i=0;i<14;i++)Pa.push({x:n.x+rr(-13,13),y:n.y-rr(0,16),vx:rr(-22,22),vy:-rr(22,58),l:rr(1,1.9),c:['#5a5a5a','#3a3a3a','#7a7a7a','#2e2e2e'][i%4],s:rr(5,10),k:'s'});
  for(let i=0;i<6;i++)Pa.push({x:n.x+rr(-10,10),y:n.y-rr(2,14),vx:rr(-60,60),vy:rr(-70,10),l:rr(.4,.9),c:i%2?'#4a8a3a':'#6b4423',s:rr(2,3.4),k:'l'});
 }
}
function grenadeExplode(g){
 const x=g.tx,y=g.ty;if(typeof campfireBlast==='function')campfireBlast(x,y,112); /* granada cerca apaga la fogata */
 playAU('granada_explosion',1); /* mi sonido de explosion de granada (sounds/granada_explosion.ogg), sin el boom generico */flashLight(x,y,150);
 const pd=Math.hypot(P.x-x,P.y-y);
 shake=Math.max(shake,pd<160?13:pd<320?7:3);
 if(g.agua){ /* estallido bajo el agua: columna de salpicadura y burbujas, sin fuego ni grieta negra */
  for(let i=0;i<Math.round(42*fxQ);i++){const a=rr(0,6.28),sp=rr(25,150);
   Pa.push({x:x+rr(-10,10),y:y+rr(-4,4),vx:Math.cos(a)*sp*.55,vy:-rr(70,190),l:rr(.45,.95),c:i%3?'#cfeaf8':'#8fc8e8',s:rr(1.6,3.6),k:'b'})}
  for(let i=0;i<Math.round(20*fxQ);i++)
   Pa.push({x:x+rr(-16,16),y:y+rr(-4,6),vx:rr(-12,12),vy:-rr(20,48),l:rr(.7,1.4),c:'#e8f8ff',s:rr(2,4.4),k:'b'});
 }else{
 stamp(x,y,22,'#2a2a2a');
 for(let i=0;i<Math.round(30*fxQ);i++){const a=rr(0,6.28),sp=rr(40,230);
  Pa.push({x:x,y:y-6,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-70,l:rr(.3,.8),c:['#ffd166','#e8742c','#ff9a3a','#c0283a'][i%4],s:rr(3,6),k:'f'})}
 for(let i=0;i<Math.round(16*fxQ);i++){const a=rr(0,6.28),sp=rr(15,80);
  Pa.push({x:x+rr(-12,12),y:y-8+rr(-6,6),vx:Math.cos(a)*sp,vy:-rr(25,70),l:rr(.8,1.7),c:['#5a5a5a','#7a7a7a','#3a3a3a','#8a8a8a'][i%4],s:rr(4,8),k:'s'})}
 }
 for(let i=0;i<Math.round(18*fxQ);i++){const a=rr(0,6.28),sp=rr(90,300);
  Pa.push({x:x,y:y-4,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-120,l:rr(.4,.9),c:['#8a8174','#6e6558','#a8502f','#4d6e38'][i%4],s:rr(2,4)})}
 if(!g.agua)grenadeFx.push({x:x,y:y,t:0});
 /* Granada junto a dinamita: la dinamita cercana también explota
. */
 if(typeof chainDynamites==='function')chainDynamites(x,y,GRENADE_R);
 for(const z of Z){
  if(z.dead)continue;
  const d=Math.hypot(z.x-x,(z.y-12)-y);
  if(d>GRENADE_R+ZT[z.t].r)continue;
  const dmg=Math.max(25,Math.round(175*(1-d/150)));
  z.hp-=dmg;z.f=.15;z.lastW=1;sGrowlHurt(z.t);dmgNum(z.x,z.y-12,dmg,z);
  const kb=260*(1-d/(GRENADE_R+40));
  z.kx+=(z.x-x)/(d||1)*kb;z.ky+=(z.y-y)/(d||1)*kb;
  blood(z.x,z.y-12,(z.x-x)*2,(z.y-y)*2,10);
  if(z.hp<=0){z.dead=1;z.exploded=1;z.kb={vx:(z.x-x)*2.4,vy:(z.y-y)*2.4}}
  else tryDismemberZombie(z,1,d<46);
 }
 /* De 1 a 4 tiles la granada me dana y me tumba boca arriba. */
 explosionPlayerHit(x,y,'granada');
 explosionAnimalHit(x,y,'granada');
 explosionVegetation(x,y); /* arboles y plantitas a 3 tiles o menos */
 /* Muros/puertas: daño por distancia en tiles al centro del tile
. */
 const gtx=Math.floor(x/T),gty=Math.floor(y/T);
 if(typeof grenadeWallDamage==='function')for(let wy=gty-5;wy<=gty+5;wy++)for(let wx=gtx-5;wx<=gtx+5;wx++){
  const wd=Math.hypot(wx*T+16-x,wy*T+16-y)/T;
  if(wd<=4.6)grenadeWallDamage(wx,wy,wd)}
}
function grenadeTick(dt){
 if(!md)grenadeLatch=false;
 if(grenadeAim&&(!activeGrenade()||st!=='play'||invOpen))grenadeAim=false;
 for(let i=grenades.length-1;i>=0;i--){
  const g=grenades[i];g.t+=dt;
  /* En lago, rio o mar la granada no explota en la superficie:
     al caer se hunde durante 2 segundos soltando burbujitas y
     recien ahi estalla bajo el agua, con salpicadura. */
  if(g.hundiendo===undefined&&g.t>=g.flight&&typeof waterPx==='function'&&waterPx(g.tx,g.ty)){
   g.hundiendo=0;g.bubT=0;
   for(let k=0;k<14;k++)Pa.push({x:g.tx+rr(-9,9),y:g.ty+rr(-3,3),vx:rr(-26,26),vy:-rr(28,72),l:rr(.3,.65),c:'#cfeaf8',s:rr(1.4,2.8),k:'b'});
  }
  if(g.hundiendo!==undefined){
   g.hundiendo+=dt;g.bubT-=dt;
   if(g.bubT<=0){g.bubT=.07;
    for(let k=0;k<2;k++)Pa.push({x:g.tx+rr(-6,6),y:g.ty+rr(-2,5),vx:rr(-7,7),vy:-rr(17,34),l:rr(.5,.95),c:'#dff4ff',s:rr(1.4,3.4),k:'b'});}
   if(g.hundiendo>=2){grenades.splice(i,1);g.agua=true;grenadeExplode(g)}
   continue;
  }
  if(g.t>=GRENADE_FUSE){grenades.splice(i,1);grenadeExplode(g)}
 }
 for(let i=grenadeFx.length-1;i>=0;i--){grenadeFx[i].t+=dt;if(grenadeFx[i].t>1.344)grenadeFx.splice(i,1)} /* explosión Pixelbolt: 32 frames x 42 ms, con humo posterior */
}

/* ---------- DINAMITA + MECHERO ----------
   Dinamita equipada en una mano: clic en el suelo ADYACENTE (el tile
   de enfrente o al lado del personaje, 8 vecinos) la coloca.
   CAPAS (2026-12-10): el cuerpo es objeto de suelo y se dibuja en la
   capa del suelo (drawDynamiteGround, antes que personaje/zombis), asi
   quien la cruza pasa POR ENCIMA de ella; solo la mecha encendida, el
   conteo y el ENCENDER van en la capa superior (drawDynamite).
   CADENA (2026-12-10): una dinamita o granada que explota enciende la
   mecha de las dinamitas cercanas dentro de su radio, con retardo.
   La mecha se enciende con E junto a ella o con clic sobre ella, y solo
   basta tener antorcha o mechero en el INVENTARIO (el mechero no necesita
   estar encendido ni equipado). Sin fuego en inventario no sale icono ni
   texto ENCENDER y el clic no hace nada. Explota a los 5 s con conteo.
   Radio 210 px, casi doble que la granada (112). Daña muros con tabla
   propia por material, árboles (3 golpes de tala), plantas, enemigos
   y jugador; deja marca negra (decal, se guarda con las demás). */
let dyns=[],dynLatch=false;
const DYN_R=210,DYN_FUSE=5;
const DYN_WALL_DMG={madera:[340,320,270,185,95,32],piedra:[540,500,415,250,115,42],ladrillo:[185,165,132,86,46,18],hierro:[42,38,31,21,11,4]};
function activeDynamite(){const h=hotbar[activeHand];return !!(h&&h.id==='dinamita'&&(invCount('dinamita')>0||(typeof godHas==='function'&&godHas('dinamita'))))} /* desde mi inventario DIOS infinito tambien se pone */
/* Antorcha (corrección 2026-12-13): se fabrica YA ENCENDIDA, sin
   mechero ni fogata. Es la FOGATA la que necesita mechero o antorcha
   para encenderse. Alumbra en mano, colocada y sirve de fuego. */
function torchIsLit(){return invCount('antorcha')>0||(typeof godHas==='function'&&godHas('antorcha'))} /* mi antorcha del DIOS infinito tambien alumbra y enciende */
function nearFireSource(){
 if(typeof placedCampfires!=='undefined'&&!inCave)for(const c of placedCampfires)
  if(c.lit&&Math.hypot(c.tx*T+16-P.x,c.ty*T+16-P.y)<=2.6*T)return true;
 if(typeof placedTorches!=='undefined')for(const t of placedTorches){
  if(caveObjHere(t)&&t.lit!==false&&Math.hypot(t.tx*T+16-P.x,t.ty*T+16-P.y)<=2.6*T)return true}
 return false}
function tryLightTorch(){return torchIsLit()}
function hasFireInHand(){return [0,1].some(i=>hotbar[i]&&((hotbar[i].id==='antorcha'&&torchIsLit())||(hotbar[i].id==='mechero'&&P&&P.mecheroOn)))}
/* Fuego en inventario: antorcha o mechero
   en el inventario bastan para encender; el mechero no necesita estar
   encendido ni equipado. Lo equipado tambien esta en inv (el hotbar lo
   refleja), asi que invCount lo cubre. */
function hasFireInInventory(){return torchIsLit()||invCount('mechero')>0||(typeof godHas==='function'&&godHas('mechero'))} /* mi mechero del DIOS infinito, en la barra o en su inventario, cuenta para encender: antes solo miraba el normal y pedia mechero teniendolo en la mano */
function dynAtPoint(wx,wy){for(const d of dyns){if(d.lit||!dynHere(d))continue;if(Math.hypot(wx-d.x,wy-d.y)<26)return d}return null}
function lightDynamite(d){d.lit=true;d.t=DYN_FUSE;P.useT=.4;P.useKind='pick';
 playAU('dinamita_encender',1); /* sonido de encendido que preparé (4,8 s, cabe en los 5 s de mecha) */
 /* Sin aviso al encender: fuera el cartel
    de mecha encendida; la mecha arde y explota sin cartelito. */}
/* Clic sobre una dinamita colocada: solo si hay fuego en inventario se
   enciende; sin fuego no sale icono ni texto y el clic no hace nada
   (se traga para no colocar otra encima). */
function tryDynamiteClickLight(){
 if(st!=='play')return false;
 if(dynLatch)return false; /* el clic que acaba de colocarla no la enciende solo: hace falta otro clic */
 const d=dynAtPoint(mx+camX,my+camY);if(!d)return false;
 if(!hasFireInInventory())return true;
 lightDynamite(d);dynLatch=true; /* no colocar otra encima mientras se mantiene el clic */
 return true}
function dynamiteClick(){
 if(dynLatch)return;dynLatch=true;
 if(!activeDynamite())return;
 const[tx,ty]=buildTileAtMouse();
 const t=M[ty]&&M[ty][tx];
 const groundOk=t!==undefined&&(WALK_T.includes(t)||(t>=94&&t<=97)||t===111);
 /* Solo el tile de enfrente o al lado (8 vecinos, no el propio tile
    ni lejos): antes dejaba hasta 5 tiles y se colocaba muy lejos. */
 const _dx=tx-Math.floor(P.x/T),_dy=ty-Math.floor(P.y/T);
 const _adj=Math.max(Math.abs(_dx),Math.abs(_dy));
 if(!groundOk||_adj!==1){
  showSign('Coloca la dinamita en el tile de enfrente o al lado',P.x,P.y-44);return}
 if(dyns.some(dd=>Math.floor(dd.x/T)===tx&&Math.floor(dd.y/T)===ty))return; /* ya hay una dinamita en ese tile */
 if(!godMode&&!P._ammoInf)invRemove('dinamita',1);
 dyns.push({x:tx*T+16,y:ty*T+22,lit:false,t:0,cave:(typeof inBunker!=='undefined'&&inBunker)?'bunker':(inCave&&curCave?curCave.idx:-1),floor:inCave?(curFloor||1):1});
 P.useT=.35;P.useKind='pick';sPickup();syncInv();
 /* Sin cartel al colocarla: solo el
    botón E clásico de ayuda si las ayudas están activadas en
    opciones (accHelp, ver helpIconTarget en main.js); con las
    ayudas desactivadas no sale nada. */
}
function dynHere(d){const cur=(typeof inBunker!=='undefined'&&inBunker)?'bunker':(inCave&&curCave?curCave.idx:-1);return d.cave===cur&&(!inCave||(d.floor||1)===(curFloor||1))}
/* Lo que dejo puesto en una cueva vive en su piso: una antorcha del
   piso 2 no alumbra ni se ve en el piso 1 de la misma cueva. */
function caveObjHere(o){return inCave?!!(curCave&&o.cave===curCave.idx&&(o.floor||1)===(curFloor||1)):o.cave===-1}
function tryDynamiteInteract(chosen){
 let best=chosen||null,bd=1e9;
 if(!best)for(const d of dyns){if(d.lit||!dynHere(d))continue;const dist=Math.hypot(P.x-d.x,P.y-d.y);if(dist<52&&dist<bd){bd=dist;best=d}}
 if(!best)return false;
 if(!hasFireInInventory()){showSign('Necesitas una antorcha o un mechero en el inventario para encenderla',best.x,best.y-18);sErr();return true}
 lightDynamite(best);
 return true;
}
/* Reacción en cadena: una explosión enciende
   la mecha de las dinamitas sin encender que estén dentro de su radio
   (misma zona: superficie/cueva/búnker). Retardo según distancia para
   que se vea la cadena. Sin bucle infinito: solo las apagadas se
   encienden, y una ya encendida no vuelve a encenderse. */
function chainDynamites(x,y,radius){
 for(const d of dyns){
  if(d.lit||!dynHere(d))continue;
  const dist=Math.hypot(d.x-x,d.y-y);
  if(dist>radius)continue;
  d.lit=true;d.t=0.18+(dist/radius)*0.3;
  playAU('dinamita_encender',1);
 }
}
function dynamiteExplode(d){
 const x=d.x,y=d.y;if(typeof campfireBlast==='function')campfireBlast(x,y,210); /* dinamita cerca apaga la fogata */
 playAU('dinamita_explosion',1); /* sonido de explosión de dinamita que preparé (sounds/dinamita_explosion.ogg); la granada conserva el suyo */flashLight(x,y,240);
 chainDynamites(x,y,DYN_R); /* las dinamitas cercanas también explotan */
 const pd=Math.hypot(P.x-x,P.y-y);
 shake=Math.max(shake,pd<220?16:pd<420?9:4);
 stamp(x,y,44,'#1c1c1c');stamp(x+rr(-18,18),y+rr(-10,10),26,'#2a2a2a');stamp(x+rr(-30,30),y+rr(-14,14),16,'#333333');
 for(let i=0;i<Math.round(52*fxQ);i++){const a=rr(0,6.28),sp=rr(50,360);
  Pa.push({x:x,y:y-6,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-90,l:rr(.35,.95),c:['#ffd166','#e8742c','#ff9a3a','#c0283a'][i%4],s:rr(3,7),k:'f'})}
 for(let i=0;i<Math.round(26*fxQ);i++){const a=rr(0,6.28),sp=rr(20,120);
  Pa.push({x:x+rr(-20,20),y:y-10+rr(-8,8),vx:Math.cos(a)*sp,vy:-rr(35,95),l:rr(.9,2),c:['#4a4a4a','#6a6a6a','#2e2e2e','#7a7a7a'][i%4],s:rr(5,10),k:'s'})}
 for(let i=0;i<Math.round(30*fxQ);i++){const a=rr(0,6.28),sp=rr(120,430);
  Pa.push({x:x,y:y-4,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-150,l:rr(.45,1),c:['#8a8174','#6e6558','#a8502f','#4d6e38'][i%4],s:rr(2,5)})}
 grenadeFx.push({x:x,y:y,t:0,big:true});
 for(const z of Z){
  if(z.dead)continue;
  const dist=Math.hypot(z.x-x,(z.y-12)-y);
  if(dist>DYN_R+ZT[z.t].r)continue;
  const dmg=Math.max(40,Math.round(330*(1-dist/280)));
  z.hp-=dmg;z.f=.15;z.lastW=1;sGrowlHurt(z.t);dmgNum(z.x,z.y-12,dmg,z);
  const kb=380*(1-dist/(DYN_R+60));
  z.kx+=(z.x-x)/(dist||1)*kb;z.ky+=(z.y-y)/(dist||1)*kb;
  blood(z.x,z.y-12,(z.x-x)*2,(z.y-y)*2,12);
  if(z.hp<=0){z.dead=1;z.exploded=1;z.kb={vx:(z.x-x)*2.6,vy:(z.y-y)*2.6}}
  else tryDismemberZombie(z,1,dist<70);
 }
 /* De 1 a 4 tiles la dinamita me dana mas y me tumba boca arriba. */
 explosionPlayerHit(x,y,'dinamita');
 explosionAnimalHit(x,y,'dinamita');
 const gtx=Math.floor(x/T),gty=Math.floor(y/T);
 for(let wy=gty-7;wy<=gty+7;wy++)for(let wx=gtx-7;wx<=gtx+7;wx++){
  if(!M[wy]||wx<0||wx>=MW)continue;
  const wd=Math.hypot(wx*T+16-x,wy*T+16-y)/T;
  const t=M[wy][wx];
  if((t===90||t===92||MURO_MUNDO[t])&&wd<=6.4){
   const pts=DYN_WALL_DMG[MURO_MUNDO[t]?MURO_MUNDO[t].mat:wallMatAt(wx,wy)]||DYN_WALL_DMG.madera;
   let amt=0;
   if(wd>5)amt=Math.round(pts[5]*(6.4-wd)/1.4);
   else{const i=Math.min(4,Math.floor(wd)),f=wd-i;amt=Math.round(pts[i]+(pts[i+1]-pts[i])*f)}
   if(amt>0)damageWall(wx,wy,amt,'golpe',true); /* silent: sin boing de muro de hierro por baldosa, solo la explosión (2026-12-17) */
  }
 }
 /* Mi dinamita hace lo mismo que mi granada con la vegetacion:
    arboles y plantitas interactuables a 3 tiles o menos caen o
    desaparecen bajo el humo, sin botin y con su zona negrita. El
    cesped decorativo no se toca. */
 explosionVegetation(x,y);
}
function dynamiteTick(dt){
 if(!md)dynLatch=false;
 for(let i=dyns.length-1;i>=0;i--){
  const d=dyns[i];
  if(d.lit){d.t-=dt;if(d.t<=0){dyns.splice(i,1);if(dynHere(d))dynamiteExplode(d)}}
 }
}
/* ---------- FUEGO: ZOMBIS Y MUROS EN LLAMAS (2026-12-11) ----------
   - Un zombi en llamas muere seguro, pero entre mas resistente mas
     tarda: el tiempo sale de la raiz de su vida maxima, con el jefe
     como tope en 40 s. Mientras arde corre un 25% mas rapido.
   - LLAMA POR FASES (2026-12-11, una sola llama unida): fase 1 chiquita
     y sutil al empezar a arder; a los 3 s fase 2, más alta, le cubre la
     cabeza; a los 10 s tirada de 1 a 10: si sale más de 5 (50%) pasa a
     fase 3, un poco más alta sin exagerar, y se queda así hasta morir o
     propagar; si no sale, se queda en fase 2. La fase vive en
     z.burnPhase (1/2/3), el tiempo ardiendo en z.burnElapsed y la
     tirada en z.burnRoll (0 si aún no se hizo); ver update.js y el
     tamaño por fase en drawBurnFlames (renderer.js).
   - El zombi explosivo (t 6) NUNCA arde: está hecho de fuego por dentro.
   - La llama se propaga a otros zombis (60% cada 0.5 s a menos de 42 px).
   - INCENDIO DE MUROS: un zombi ardiendo
     que TOCA un muro de madera (solo madera: piedra/ladrillo/hierro
     nunca) durante 2,5 s seguidos incendia ese tile. El tile arde con
     la MISMA llama Pixelbolt v7 del zombi, una sola llama unida que
     crece por fases (1 chiquita, 2 a los 3 s, tirada 1-10 a los 10 s
     y con más de 5 fase 3). A los 40-60 s (sorteado por tile) el fuego
     salta a UN muro vecino de madera, y así sucesivamente.
   - Un muro en llamas se deteriora poco a poco: 1,5 de daño/s, así la
     madera típica (120 de vida) tarda ~80 s en caer (las de 90-160,
     entre 60 y 107 s): casi siempre propaga antes de caer. Al caer
     queda la valla caída (91) CON cenizas y tablones carbonizados
     encima (wallAsh), no desaparece.
   - Con lluvia, un muro en llamas se apaga a los 3 s SOLO si es un muro
     aislado; si forma parte de una base cercada (algún vecino protegido
     de la lluvia), sigue ardiendo.
   - SONIDO DE ARDER (2026-12-11): un solo bucle continuo de fuego
     crepitando (lanzallamas_llama.ogg, real CC0 ya en el juego) mientras
     haya al menos un zombi o un muro ardiendo; ver burnLoopTick. */
let wallBurn=[]; /* muros ardiendo: {tx,ty,t,rain,phase,rollDone,roll,spreadAt,spreadDone} */
let wallAsh={}; /* restos quemados 'tx,ty':semilla, sobre la valla caída (91) */
const WALL_FIRE_CONTACT=2.5; /* s de contacto continuo zombi ardiendo -> muro madera */
const WALL_FIRE_DPS=1.5; /* daño/s: madera 120 -> ~80 s (propaga a los 40-60 s) */
function wallFireSpreadDelay(){return 40+Math.random()*20} /* 40-60 s por tile */
/* Mi lluvia de las dos intensidades mayores, a la intemperie: es la
   que apaga mi llama y la de mis zombis tras 8 segundos seguidos. */
function lluviaFuerteEn(x,y){return typeof weather!=='undefined'&&weather==='rain'&&
 typeof rainCat!=='undefined'&&rainCat>=2&&!inCave&&
 !(typeof inBunker!=='undefined'&&inBunker)&&!inTestZone&&
 !(typeof rainShelteredAt==='function'&&rainShelteredAt(x,y))}
/* Vida maxima de mi zombi: mi militar tiene la suya (150) y los
   demas salen de mi tabla por tipo, con mi dificultad. */
function vidaMaxZombi(z){return z.hpMax||(z.militar?150*DIFF[diff].hp:ZT[z.t].hp*DIFF[diff].hp)}
/* Entre mas resistente, mas tiempo en llamas antes de morir: uso la
   raiz de su vida para que el salto no sea exagerado y dejo al mas
   resistente, mi jefe, en el tope de 40 segundos. */
function tiempoArderZombi(z){const ref=ZT[5].hp*DIFF[diff].hp;
 return Math.min(40,40*Math.sqrt(vidaMaxZombi(z)/ref))}
function igniteZombie(z,dur){if(!z||z.dead||z.t===6)return false; /* el explosivo nunca arde */
 const muereEn=tiempoArderZombi(z);
 /* Mi bengala solo lo deja ardiendo 5 s; mi lanzallamas y la
    propagacion lo dejan ardiendo hasta que muere. */
 const dura=(dur&&dur<22)?dur:muereEn+1;
 if(z.burnT>0){z.burnT=Math.max(z.burnT,dura);return true}
 z.burnT=dura;z.burnDps=vidaMaxZombi(z)/muereEn;z.burnSpreadT=0;z.burnRainT=0;
 /* Fase 1 al empezar a arder; el paso a fase 2 (3 s) y la tirada a
    fase 3 (10 s) se hacen en update.js con z.burnElapsed. */
 z.burnElapsed=0;z.burnPhase=1;z.burnRollDone=false;z.burnRoll=0;return true}
function ignitePlayer(forzado){if(!P||P.dead||P.burnT>0)return;const p=diff==='FACIL'?.6:diff==='DIFICIL'?.9:.75;
 /* Mi llama ya no se apaga sola: sigue hasta que una lluvia de las
    dos intensidades mayores me la apague a los 8 segundos, o hasta
    que me mate. Por eso el tiempo es enorme y no 5 segundos. */
 if(forzado||Math.random()<p){P.burnT=1e9;P.burnDps=8;P.burnRainT=0;showSign('¡ESTÁS EN LLAMAS!',P.x,P.y-44)}}
function igniteWall(tx,ty){const t=M[ty]&&M[ty][tx];if(t!==90&&t!==92)return false;
 if(wallMatAt(tx,ty)!=='madera')return false; /* solo madera arde (piedra/ladrillo/hierro nunca) */
 if(wallBurn.some(w=>w.tx===tx&&w.ty===ty))return false;
 wallBurn.push({tx,ty,t:0,rain:0,phase:1,rollDone:false,roll:0,spreadAt:wallFireSpreadDelay(),spreadDone:false});
 delete wallAsh[tx+','+ty];return true}
/* Contacto sostenido (2026-12-11): cada zombi ardiendo (nunca el
   explosivo) acumula tiempo tocando EL MISMO tile de madera (distancia
   del cuerpo al rectángulo del tile <= 14 px); a los 2,5 s seguidos lo
   incendia. Si se separa o cambia de tile, el contador decae/se reinicia. */
function wallFireContactTick(dt){
 if(typeof Z==='undefined'||inCave||inBunker||inTestZone)return;
 for(const z of Z){
  if(z.dead||!(z.burnT>0)||z.t===6){z.wallFireT=0;z.wallFireKey=null;continue}
  const zx=z.x,zy=z.y-10,ztx=Math.floor(zx/T),zty=Math.floor(zy/T);
  let best=null,bd=1e9;
  for(let ty=zty-1;ty<=zty+1;ty++)for(let tx=ztx-1;tx<=ztx+1;tx++){
   const t=M[ty]&&M[ty][tx];if(t!==90&&t!==92)continue;
   if(wallMatAt(tx,ty)!=='madera')continue;
   if(wallBurn.some(w=>w.tx===tx&&w.ty===ty))continue;
   const dx=Math.max(tx*T-zx,0,zx-(tx+1)*T),dy=Math.max(ty*T-zy,0,zy-(ty+1)*T);
   const d=Math.hypot(dx,dy);if(d<=14&&d<bd){bd=d;best=[tx,ty]}
  }
  if(!best){z.wallFireT=Math.max(0,(z.wallFireT||0)-dt*2);if(!z.wallFireT)z.wallFireKey=null;continue}
  const key=best[0]+','+best[1];
  if(z.wallFireKey!==key){z.wallFireKey=key;z.wallFireT=0}
  z.wallFireT=(z.wallFireT||0)+dt;
  if(Math.random()<dt*6)Pa.push({x:best[0]*T+16+rr(-8,8),y:best[1]*T+14+rr(-6,6),vx:rr(-6,6),vy:rr(-34,-14),l:rr(.25,.5),c:['#e8742c','#ffd166'][Math.floor(Math.random()*2)],s:rr(2,3),k:'f'});
  if(z.wallFireT>=WALL_FIRE_CONTACT){igniteWall(best[0],best[1]);z.wallFireT=0;z.wallFireKey=null}
 }
}
function wallBurnTick(dt){
 if(inCave||inBunker||inTestZone)return; /* el fuego de superficie se pausa bajo tierra */
 wallFireContactTick(dt);
 if(!wallBurn.length)return;
 const raining=typeof weather!=='undefined'&&weather==='rain';
 for(let i=wallBurn.length-1;i>=0;i--){const w=wallBurn[i];
  const t=M[w.ty]&&M[w.ty][w.tx];
  if(t!==90&&t!==92){if(t===91)wallAsh[w.tx+','+w.ty]=(w.tx*73+w.ty*149)%97;wallBurn.splice(i,1);continue}
  if(raining){
   let fenced=false;
   for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){if(typeof rainShelteredAt==='function'&&rainShelteredAt((w.tx+dx)*T+16,(w.ty+dy)*T+16)){fenced=true;break}}
   if(!fenced){w.rain+=dt;if(w.rain>=3){wallBurn.splice(i,1);for(let k=0;k<6;k++)Pa.push({x:w.tx*T+16+rr(-8,8),y:w.ty*T+16,vx:rr(-8,8),vy:rr(-30,-10),l:rr(.6,1.2),c:'#8a8a8a',s:3,k:'s'});continue}}
   else w.rain=0;
  }else w.rain=0;
  w.t+=dt;
  /* Fases de la llama del tile, iguales que las del zombi: fase 2 a
     los 3 s; a los 10 s tirada 1-10, solo con más de 5 fase 3. */
  if(w.phase===1&&w.t>=3)w.phase=2;
  else if(w.phase===2&&!w.rollDone&&w.t>=10){w.rollDone=true;w.roll=1+Math.floor(Math.random()*10);if(w.roll>5)w.phase=3}
  /* Propagación tile a tile (2026-12-11): a los 40-60 s sorteados al
     incendiarse, el fuego salta a UN muro vecino de madera (al azar
     entre los que haya) y ese vecino repetirá el ciclo. Sin vecino
     disponible reintenta cada 2 s (p. ej. si construyen uno al lado). */
  if(!w.spreadDone&&w.t>=w.spreadAt){
   const cand=[];
   for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const nx=w.tx+dx,ny=w.ty+dy;
    if(M[ny]&&(M[ny][nx]===90||M[ny][nx]===92)&&wallMatAt(nx,ny)==='madera'&&!wallBurn.some(v=>v.tx===nx&&v.ty===ny))cand.push([nx,ny])}
   if(cand.length){const c=cand[Math.floor(Math.random()*cand.length)];if(igniteWall(c[0],c[1]))w.spreadDone=true;else w.spreadAt=w.t+2}
   else w.spreadAt=w.t+2;
  }
  damageWall(w.tx,w.ty,WALL_FIRE_DPS*dt,'fuego',true); /* deterioro lento, sin sonido */
  if(M[w.ty][w.tx]===91){ /* cayó quemado: quedan cenizas y tablones carbonizados */
   wallAsh[w.tx+','+w.ty]=(w.tx*73+w.ty*149)%97;wallBurn.splice(i,1);
   for(let k=0;k<10;k++)Pa.push({x:w.tx*T+16+rr(-10,10),y:w.ty*T+22,vx:rr(-14,14),vy:rr(-36,-12),l:rr(.5,1.1),c:k%2?'#3a3a3a':'#8a8a8a',s:rr(2,4),k:'s'});
   continue;
  }
  if(Math.random()<dt*6)Pa.push({x:w.tx*T+16+rr(-10,10),y:w.ty*T+10+rr(-6,6),vx:rr(-8,8),vy:rr(-40,-15),l:rr(.3,.6),c:['#e8742c','#ffd166','#ff9a3a'][Math.floor(Math.random()*3)],s:rr(2,4),k:'f'});
 }
}
/* Restos de un muro quemado: mancha de ceniza gris con tablones
   carbonizados (negros) sobre la valla caída (91). Determinista por
   semilla, persiste en sesión y en el guardado de supervivencia. */
function drawWallAsh(cx,cy){
 for(const key in wallAsh){const p=key.split(','),tx=+p[0],ty=+p[1];
  if(!M[ty]||M[ty][tx]!==91)continue;
  const x=Math.round(tx*T-cx),y=Math.round(ty*T-cy);
  if(x<-40||x>VW+40||y<-40||y>VH+40)continue;
  const sd=wallAsh[key]||0,r=(a,b,w,h,c)=>{X.fillStyle=c;X.fillRect(x+a,y+b,w,h)};
  r(4,21,24,7,'#55504c');r(7,18,18,5,'#6e6963');r(9,25,15,3,'#8a857e');r(2,24,4,3,'#4a4642');r(26,23,4,3,'#4a4642'); /* ceniza */
  r(3,22,24,3,'#1c1a18');r(6,18,16,3,'#26221f');r(10,26,14,3,'#141210'); /* tablones carbonizados */
  r(4+(sd%9),19,3,2,'#9a958c');r(18+(sd%7),25,3,2,'#7d786f');r(12+(sd%5),21,2,2,'#b0aa9e');
 }
}
/* Llama del muro ardiendo: la MISMA hoja Pixelbolt v7 del zombi
   (drawBurnFlames), UNA sola llama unida por tile, creciendo por fases
   (0.55 / 1 / 1.22, como el zombi). Ya no las 3 lengüitas de antes. */
function drawWallFire(cx,cy){
 drawWallAsh(cx,cy);
 for(const w of wallBurn){const x=Math.round(w.tx*T+16-cx),y=Math.round(w.ty*T+40-cy);
  if(x<-60||x>VW+60||y<-80||y>VH+60)continue;
  const sc=w.phase===1?.55:w.phase===3?1.22:1;
  if(typeof drawBurnFlames==='function')drawBurnFlames(x,y,sc,w.tx*31+w.ty*7);
  else if(typeof drawFlameAt==='function')drawFlameAt(x,y-8,16*sc,30*sc,w.tx*3+w.ty);
 }
}

/* Animales en un radio: el cohete y el lanzallamas destruyen al
   instante a todos los que impactan en su area, con su cadaver,
   botin y reaparicion de siempre. El numero que sale es la vida
   que les quedaba, no un numero inventado. */
function _animalMatar(a,herir){herir(a,Math.max(1,Math.ceil(a.hp)))}
function animalesMatarEnRadio(x,y,radio,incluirOcultos){
 let n=0;
 const listas=[
  [typeof Aranas!=='undefined'?Aranas:null,(a,d)=>aranaHerir(a,d,0,0)],
  [typeof Serpientes!=='undefined'?Serpientes:null,(a,d)=>serpHerir(a,d,0,0)],
  [typeof Escorpiones!=='undefined'?Escorpiones:null,(a,d)=>escHerir(a,d,0,0)],
  [typeof Palomas!=='undefined'?Palomas:null,(a,d)=>palHerir(a,d,0,0)],
  [typeof Ratas!=='undefined'?Ratas:null,(a,d)=>rataHerir(a,d,0,0)]];
 for(const [lista,herir] of listas){
  if(!lista)continue;
  for(const a of lista){
   if(a.muerta)continue;
   if(!incluirOcultos&&(a.estado==='enterrada'||a.estado==='enterrado'||
      a.estado==='escondida'||a.estado==='arbol'))continue;
   if(Math.hypot(a.x-x,(a.y-4)-y)<=radio){_animalMatar(a,herir);n++}
  }
 }
 if(typeof crabs!=='undefined')for(let i=0;i<crabs.length;i++){
  const c=crabs[i];crabInit(c,i);
  if(c.vivo&&c.hp>0&&Math.hypot(c.x-x,(c.y-4)-y)<=radio){crabHit(c,Math.max(1,Math.ceil(c.hp)));n++}
 }
 return n;
}
function animalesMatarEnCono(ox,oy,ang,rango,apertura){
 let n=0;
 const listas=[
  [typeof Aranas!=='undefined'?Aranas:null,(a,d)=>aranaHerir(a,d,0,0)],
  [typeof Serpientes!=='undefined'?Serpientes:null,(a,d)=>serpHerir(a,d,0,0)],
  [typeof Escorpiones!=='undefined'?Escorpiones:null,(a,d)=>escHerir(a,d,0,0)],
  [typeof Palomas!=='undefined'?Palomas:null,(a,d)=>palHerir(a,d,0,0)],
  [typeof Ratas!=='undefined'?Ratas:null,(a,d)=>rataHerir(a,d,0,0)]];
 const enCono=(ax,ay)=>{
  const dx=ax-ox,dy=(ay-4)-oy,d=Math.hypot(dx,dy);
  if(d>rango)return false;
  let da=Math.abs(Math.atan2(dy,dx)-ang);
  if(da>Math.PI)da=2*Math.PI-da;
  return da<apertura;
 };
 for(const [lista,herir] of listas){
  if(!lista)continue;
  for(const a of lista){
   if(a.muerta||a.estado==='enterrada'||a.estado==='enterrado'||
      a.estado==='escondida'||a.estado==='arbol')continue;
   if(enCono(a.x,a.y)){_animalMatar(a,herir);n++}
  }
 }
 if(typeof crabs!=='undefined')for(let i=0;i<crabs.length;i++){
  const c=crabs[i];crabInit(c,i);
  if(c.vivo&&c.hp>0&&enCono(c.x,c.y)){crabHit(c,Math.max(1,Math.ceil(c.hp)));n++}
 }
 return n;
}
/* Para que el cohete estalle al tocar un animal y no le pase por
   encima como antes. */
function animalCercaDePunto(x,y,radio){
 const listas=[typeof Aranas!=='undefined'?Aranas:null,
  typeof Serpientes!=='undefined'?Serpientes:null,
  typeof Escorpiones!=='undefined'?Escorpiones:null,
  typeof Palomas!=='undefined'?Palomas:null,
  typeof Ratas!=='undefined'?Ratas:null];
 for(const lista of listas){
  if(!lista)continue;
  for(const a of lista){
   if(a.muerta)continue;
   if(Math.hypot(a.x-x,(a.y-4)-y)<=radio)return true;
  }
 }
 if(typeof crabs!=='undefined')for(let i=0;i<crabs.length;i++){
  const c=crabs[i];crabInit(c,i);
  if(c.vivo&&c.hp>0&&Math.hypot(c.x-x,(c.y-4)-y)<=radio)return true;
 }
 return false;
}
function rocketBlast(x,y){
 if(typeof playAU==='function')playAU('lanzacohetes_explosion',1);else sBoom();flashLight(x,y,180);shake=Math.max(shake,10);stamp(x,y,26,'#1c1c1c');
 grenadeFx.push({x:x,y:y,t:0,w:160}); /* explosión Pixelbolt de granada/dinamita a escala del radio 150 del cohete; solo aspecto, daño 300 y radio 150 intactos */
 for(let i=0;i<Math.round(30*fxQ);i++){const a=rr(0,6.28),sp=rr(40,260);Pa.push({x:x,y:y-6,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-70,l:rr(.3,.8),c:['#ffd166','#e8742c','#ff9a3a','#c0283a'][i%4],s:rr(3,6),k:'f'})}
 for(let i=0;i<Math.round(18*fxQ);i++){const a=rr(0,6.28),sp=rr(15,90);Pa.push({x:x+rr(-14,14),y:y-8+rr(-6,6),vx:Math.cos(a)*sp,vy:-rr(25,75),l:rr(.8,1.8),c:['#5a5a5a','#7a7a7a','#3a3a3a','#8a8a8a'][i%4],s:rr(4,8),k:'s'})}
 if(typeof chainDynamites==='function')chainDynamites(x,y,150);
 animalesMatarEnRadio(x,y,150,true); /* radio considerable: todos los animales ahi mueren al instante */
 for(const z of Z){if(z.dead)continue;const d=Math.hypot(z.x-x,(z.y-12)-y);if(d>150+ZT[z.t].r)continue;const dmg=Math.max(40,Math.round(300*(1-d/200)));z.hp-=dmg;z.f=.15;z.lastW=11;sGrowlHurt(z.t);dmgNum(z.x,z.y-12,dmg,z);const kb=300*(1-d/190);z.kx+=(z.x-x)/(d||1)*kb;z.ky+=(z.y-y)/(d||1)*kb;blood(z.x,z.y-12,(z.x-x)*2,(z.y-y)*2,10);if(z.hp<=0){z.dead=1;z.exploded=1;z.kb={vx:(z.x-x)*2.4,vy:(z.y-y)*2.4}}else tryDismemberZombie(z,11,d<50)}
 if(!godMode&&!P.dead&&Math.hypot(P.x-x,P.y-y)<90){const pd=Math.hypot(P.x-x,P.y-y);{const _dmg=Math.max(8,Math.round(50*(1-pd/110)))*factorCasco('explosivo');P.hp-=_dmg;if(typeof dmgNum==='function')dmgNum(P.x,P.y-12,_dmg,P)}P.hu=.25;hurtFx(x,y);sHurt();blood(P.x,P.y-12,0,0,8)}
 const gtx=Math.floor(x/T),gty=Math.floor(y/T);
 if(typeof grenadeWallDamage==='function')for(let wy=gty-5;wy<=gty+5;wy++)for(let wx=gtx-5;wx<=gtx+5;wx++){const wd=Math.hypot(wx*T+16-x,wy*T+16-y)/T;if(wd<=4.6)grenadeWallDamage(wx,wy,wd)}
}
/* CAPA SUELO: el cuerpo de la dinamita se
   dibuja en la capa del suelo, ANTES que personaje y zombis, asi quien
   la cruza pasa POR ENCIMA de ella y ya no se ve debajo. Se llama
   desde render justo despues de los decals del suelo. */
function drawDynamiteGround(){
 for(const d of dyns){
  if(!dynHere(d))continue;
  const x=Math.round(d.x-camX),y=Math.round(d.y-camY);
  if(x<-60||x>VW+60||y<-60||y>VH+60)continue;
  /* Dinamita en el suelo un poco más pequeña:
     ~0,8x: 3 cartuchos de 20x14 px en vez de 24x17. */
  X.fillStyle='rgba(0,0,0,.3)';X.beginPath();X.ellipse(x,y+3,11,4,0,0,7);X.fill();
  for(const dx of[-7,-1,5]){X.fillStyle='#b83a2e';X.fillRect(x+dx,y-13,5,14);X.fillStyle='#d8543e';X.fillRect(x+dx,y-13,5,3);X.fillStyle='#7e2418';X.fillRect(x+dx,y-2,5,3)}
  X.fillStyle='#3a2a18';X.fillRect(x-9,y-9,20,3);X.fillRect(x-9,y-4,20,3);
  X.strokeStyle='#8a7a3a';X.lineWidth=2;X.beginPath();X.moveTo(x+2,y-13);X.quadraticCurveTo(x+5,y-19,x+9,y-18);X.stroke();
 }
}
/* CAPA SUPERIOR: solo lo que debe seguir viendose por encima de quien
   cruza: mecha encendida, conteo y ENCENDER al pasar el cursor. */
function drawDynamite(){
 for(const d of dyns){
  if(!dynHere(d))continue;
  const x=Math.round(d.x-camX),y=Math.round(d.y-camY);
  if(x<-60||x>VW+60||y<-60||y>VH+60)continue;
  /* Cursor encima + fuego en inventario: icono de mecha y texto ENCENDER.
     Sin antorcha/mechero en inventario no sale nada. */
  if(!d.lit&&typeof mx==='number'&&Math.hypot(mx+camX-d.x,my+camY-d.y)<26&&hasFireInInventory()){
   X.fillStyle='#8a7a3a';X.fillRect(x-1,y-32,2,8);
   X.fillStyle='#e8742c';X.beginPath();X.arc(x,y-34,3.4,0,7);X.fill();
   X.fillStyle='#ffd166';X.beginPath();X.arc(x,y-33.4,1.8,0,7);X.fill();
   /* Mi texto ENCENDER va en el cartelito crema de siempre, un
      poquito mas arriba del boton E para no taparlo. */
   if(typeof _campSign==='function')_campSign(x,y-62,'ENCENDER',false);
   else{X.font='700 10px Oswald,sans-serif';X.textAlign='center';X.textBaseline='middle';
    const _w=Math.ceil(X.measureText('ENCENDER').width)+12;
    X.fillStyle='#efe0bd';X.strokeStyle='#7a5a34';X.lineWidth=2;
    X.beginPath();X.roundRect(x-_w/2,y-70.5,_w,17,5);X.fill();X.stroke();
    X.fillStyle='#4a3421';X.fillText('ENCENDER',x,y-61)}
  }
  if(d.lit){
   const fl=Math.sin(Date.now()/40)*1.5;
   X.fillStyle='#ffd166';X.beginPath();X.arc(x+9,y-18+fl*.3,3.4,0,7);X.fill();
   X.fillStyle='#fff3b0';X.beginPath();X.arc(x+9,y-18+fl*.3,1.7,0,7);X.fill();
   /* conteo muy pequeño pero legible sobre la dinamita */
   const n=Math.max(1,Math.ceil(d.t));
   X.font='700 13px Oswald,sans-serif';X.textAlign='center';
   X.fillStyle='#efe0bd';X.fillRect(x-8,y-44,16,16);
   X.strokeStyle='#6b4423';X.lineWidth=1.5;X.strokeRect(x-7.5,y-43.5,15,15);
   X.fillStyle=n<=2?'#c0283a':'#4a2f14';X.fillText(String(n),x,y-31.5);
  }
 }
}
try{
 document.addEventListener('contextmenu',e=>{
  if(grenadeAim){e.preventDefault();e.stopPropagation();grenadeAim=false}
 },true);
 document.addEventListener('keydown',e=>{
  if(e.code==='Escape'&&grenadeAim){e.preventDefault();e.stopPropagation();grenadeAim=false}
 },true);
}catch(e){}
function drawGrenadeAim(){
 if(st!=='play')return;
 if(typeof drawDynamite==='function')drawDynamite();
 /* granadas en vuelo / en el suelo con la mecha parpadeando */
 for(const g of grenades){
  if(g.hundiendo!==undefined){ /* hundiendose: mas chica, mas abajo y mas transparente, con onditas */
   const q=Math.min(1,g.hundiendo/2),gx=Math.round(g.tx-camX),gy=Math.round(g.ty-camY);
   X.save();X.globalAlpha=.55*(1-q*.7);X.strokeStyle='#dff4ff';X.lineWidth=1.4;
   for(let k=0;k<2;k++){const rr2=7+((g.hundiendo*16+k*11)%22);
    X.beginPath();X.ellipse(gx,gy+3,rr2,rr2*.36,0,0,6.3);X.stroke()}
   X.globalAlpha=1-q*.68;
   const w=16*(1-q*.45),h=22*(1-q*.45);
   if(!drawSpr55Fit(X,'granada',gx,Math.round(gy+7+q*9),w,h)){
    X.fillStyle='#4d6e38';X.beginPath();X.arc(gx,gy+q*9,6*(1-q*.45),0,7);X.fill()}
   X.fillStyle='rgba(70,150,200,.35)';X.beginPath();X.ellipse(gx,gy+3,13,5,0,0,6.3);X.fill();
   X.restore();continue;
  }
  const p=Math.min(1,g.t/g.flight);
  const x=g.sx+(g.tx-g.sx)*p,y=g.sy+(g.ty-g.sy)*p-Math.sin(p*Math.PI)*72;
  X.fillStyle='rgba(0,0,0,.3)';X.beginPath();X.ellipse(g.sx+(g.tx-g.sx)*p-camX,g.ty-camY+4,7,3,0,0,7);X.fill();
  /* Mi granada lanzada es el mismo sprite del inventario (incrustado
     en sprites55.js para no contaminar el canvas en file://); si aun
     no cargo, cae al circulo de siempre. El cosito rojo parpadeante
     sobre la palanca avisa que esta a punto de explotar. */
  if(!drawSpr55Fit(X,'granada',Math.round(x-camX),Math.round(y-camY)+7,16,22)){
   X.fillStyle='#4d6e38';X.beginPath();X.arc(x-camX,y-camY,6,0,7);X.fill();
   X.fillStyle='#6d9a50';X.beginPath();X.arc(x-camX-2,y-camY-2,2.5,0,7);X.fill();
   X.fillStyle='#8a919c';X.fillRect(x-camX-2,y-camY-10,4,4);
  }
  if(p>=1&&Math.floor(g.t*10)%2===0){X.fillStyle='#ff3b30';X.beginPath();X.arc(x-camX,y-camY-17,2.5,0,7);X.fill()}
 }
 /* Explosión Pixelbolt (2026-12-12): una sola bola de fuego unida que
    crece, sube, se enfría y se vuelve humo (drawExplosionFx en
    renderer.js), a escala según el radio: granada 112, dinamita 210
    (fx.big). Sustituye al anillo y la elipse dibujados por código.
    Daño, radios y mechas sin cambios. */
 for(const fx of grenadeFx){
  if(typeof drawExplosionFx==='function')drawExplosionFx(fx,camX,camY);
 }
 if(inCave&&!(typeof inBunker!=='undefined'&&inBunker))return; /* la mira no va en cueva; la explosión sí se ve */
 if(!grenadeAim||!activeGrenade())return;
 const[tx,ty]=grenadeTarget();
 const sx=P.x,sy=P.y-16;
 /* parábola: puntos de trayectoria */
 for(let i=1;i<=16;i++){
  const p=i/16;
  const x=sx+(tx-sx)*p-camX,y=sy+(ty-sy)*p-Math.sin(p*Math.PI)*72-camY;
  X.fillStyle=i%2?'#efe0bd':'#d9b13b';
  X.beginPath();X.arc(x,y,i===16?3.4:2.8,0,7);X.fill();
 }
 /* marca de caída + radio de daño a zombis + zona roja del jugador */
 X.save();
 X.strokeStyle='rgba(217,177,59,.55)';X.lineWidth=2;X.setLineDash([6,5]);
 X.beginPath();X.ellipse(tx-camX,ty-camY,GRENADE_R,GRENADE_R*.72,0,0,7);X.stroke();
 X.setLineDash([]);
 X.fillStyle='rgba(220,50,40,.13)';
 X.beginPath();X.ellipse(tx-camX,ty-camY,68,49,0,0,7);X.fill();
 X.strokeStyle='#dc3228';X.lineWidth=2;
 X.beginPath();X.ellipse(tx-camX,ty-camY,68,49,0,0,7);X.stroke();
 X.strokeStyle='#efe0bd';X.lineWidth=2.5;
 X.beginPath();X.ellipse(tx-camX,ty-camY,13,9,0,0,7);X.stroke();
 X.beginPath();X.moveTo(tx-camX-18,ty-camY);X.lineTo(tx-camX-7,ty-camY);
 X.moveTo(tx-camX+7,ty-camY);X.lineTo(tx-camX+18,ty-camY);X.stroke();
 /* la granada pegada al cursor */
 if(!drawSpr55Fit(X,'granada',mx+12,my-1,16,22)){
  X.fillStyle='#4d6e38';X.beginPath();X.arc(mx+12,my-12,6,0,7);X.fill();
  X.fillStyle='#6d9a50';X.beginPath();X.arc(mx+10,my-14,2.5,0,7);X.fill();
  X.fillStyle='#8a919c';X.fillRect(mx+10,my-22,4,4);
 }
 X.restore();
}
/* ---------- CONSTRUCCIÓN (solo supervivencia) ---------- */
let wallHp={},wallRot={},wallOff={},wallMax={},wallFallenKind={} /* 91: 'muro'|'puerta' para levantarlo al reparar */,buildMode=false,buildRot=0,wallLast='',buildLatch=false,buildMsg='',buildMsgT=0,buildMsgAge=0,buildMsgX=0,buildMsgY=0;const BUILD_MSG_T=3.7;function setBuildMsg(t){buildMsg=t;buildMsgT=BUILD_MSG_T;buildMsgAge=0;buildMsgX=mx;buildMsgY=my}
/* Giro mi muro pegado al cursor entre frontal y perfil con coma,
   punto, la ruedita o LB/RB. La vista elegida manda en la previa
   y al colocarlo, igual en todos los materiales. */
const BUILD_ROT_SEQ=[0,1];
function wallEffectiveRot(tx,ty){return buildRot===1?1:0}
function cycleBuildRot(d){const i=BUILD_ROT_SEQ.indexOf(buildRot);buildRot=BUILD_ROT_SEQ[((i<0?0:i)+(d>0?1:BUILD_ROT_SEQ.length-1))%BUILD_ROT_SEQ.length];return true}
try{document.addEventListener('keydown',e=>{if((buildMode||floorMode||bedMode||doorMode||mesaMode||(typeof moveObj!=='undefined'&&moveObj&&(moveObj.kind==='mesa'||moveObj.kind==='bed')))&&(e.code==='Comma'||e.code==='Period')){e.preventDefault();if(mesaMode||(typeof moveObj!=='undefined'&&moveObj&&moveObj.kind==='mesa'))mesaRot=1-mesaRot;else if(bedMode||(typeof moveObj!=='undefined'&&moveObj&&moveObj.kind==='bed'))bedRot=1-bedRot;else if(doorMode){doorRot=(doorRot+(e.code==='Period'?1:2))%3;doorRotManual=true;const[_gtx,_gty]=buildTileAtMouse();doorGhostTile=_gtx+','+_gty} /* frontal -> perfil esquina izquierda -> perfil esquina derecha */else if(buildMode)cycleBuildRot(e.code==='Period'?1:-1);else floorRot=(floorRot+(e.code==='Period'?1:4))%5}})}catch(e){}
const WALL_HP=120;
/* Dureza de muros: madera 10; máxima 50 (ningún enemigo la derriba).
   A más dureza, menos daño de zombi por golpe. */
const WALL_HARDNESS={madera:10,piedra:20,ladrillo:28,hierro:42};
/* Material de cada muro/puerta colocado (tile 90/92/93 + este mapa).
   Sin entrada = madera (partidas viejas). Resistencia real:
   - dureza: el golpe de zombi escala con 10/dureza (ver update.js);
     hierro 42 => normales/corredores casi no lo bajan, tanque/jefe sí.
   - fuego/explosión (barril y granada): madera sufre, piedra no arde,
     ladrillo resiste, hierro casi inmune (factor fuego).
   - ácido del escupidor: ladrillo resiste mejor (factor acido bajo). */
let wallMat={};
const WALL_MAT={
 madera:{hp:120,doorHp:120,hard:10,item:'muro',doorItem:'puerta',fuego:1,acido:1,repair:'tablon',repairN:2},
 piedra:{hp:300,doorHp:260,hard:20,item:'muroPiedra',doorItem:'puertaPiedra',fuego:.25,acido:.7,repair:'piedra',repairN:2},
 ladrillo:{hp:450,doorHp:380,hard:28,item:'muroLadrillo',doorItem:'puertaLadrillo',fuego:.35,acido:.3,repair:'ladrillo',repairN:2},
 hierro:{hp:700,doorHp:600,hard:42,item:'muroHierro',doorItem:'puertaHierro',fuego:.12,acido:.5,repair:'menaHierro',repairN:2}};
const WALL_ITEM_MAT={muro:'madera',muroPiedra:'piedra',muroLadrillo:'ladrillo',muroHierro:'hierro'};
const DOOR_ITEM_MAT={puerta:'madera',puertaPiedra:'piedra',puertaLadrillo:'ladrillo',puertaHierro:'hierro'};
let buildItem='muro',doorItem='puerta';
function wallMatAt(tx,ty){return wallMat[tx+','+ty]||'madera'}
function wallHardness(tx,ty){const t=M[ty]&&M[ty][tx];if(t===90||t===92||t===93)return WALL_MAT[wallMatAt(tx,ty)].hard;return 0}
/* Sonido de golpe/rotura por material: madera reusa sus audios;
   piedra/ladrillo/hierro se sintetizan (sin archivos nuevos). */
function wallHitSound(mat,breakIt){try{
 if(mat==='madera'||!mat){playAU(breakIt?(Math.random()<.5?'breakWood1':'breakWood2'):'hitWood');return}
 if(typeof nz==='function')nz(breakIt?.35:.12,breakIt?.5:.3,mat==='hierro'?2600:mat==='ladrillo'?900:600,'lowpass');
 if(typeof tn==='function'){if(mat==='hierro')tn(breakIt?320:520,breakIt?.5:.18,'square',.12,breakIt?90:300);
  else tn(mat==='ladrillo'?150:110,breakIt?.45:.14,'sine',.35,55)}
}catch(e){}}
/* Daño a un muro/puerta por fuente ('fuego'|'acido'|'golpe'): aplica el
   factor del material y derriba a valla caída (91) conservando material
   para poder repararla/desmontarla como lo que era. */
/* Muros del mundo exterior: no solo los mios. El muro de piedra
   de las ruinas, su columna y su estatua, el edificio de la
   ciudad y las vallas de madera, metal y ladrillo tambien reciben
   el dano de cualquier explosivo (granada, dinamita, cohete y
   barril pasan por aqui). Cada uno tiene su vida segun su
   material y su estado se guarda: el que tumbo no revive al
   cargar, y donde estaba queda el suelo de verdad de mi bioma
   con manchas negras y tierrita irregular de la explosion. */
const MURO_MUNDO={
 25:{mat:'piedra',hp:300},26:{mat:'piedra',hp:260},27:{mat:'piedra',hp:300},
 36:{mat:'ladrillo',hp:900},
 45:{mat:'madera',hp:120},46:{mat:'hierro',hp:600},47:{mat:'ladrillo',hp:450}};
let muroMundoState={};
function muroMundoSave(){return muroMundoState}
function muroMundoLoad(d){
 muroMundoState=(d&&typeof d==='object')?d:{};
 for(const k in muroMundoState){
  if(!muroMundoState[k]||!muroMundoState[k].dead)continue;
  const[tx,ty]=k.split(',').map(Number);
  if(M[ty]&&MURO_MUNDO[M[ty][tx]]){
   M[ty][tx]=typeof sueloRestaurado==='function'?sueloRestaurado(tx,ty):0;
   paintTile(tx,ty);paintTile(tx-1,ty);paintTile(tx+1,ty);
   paintTile(tx,ty-1);paintTile(tx,ty+1);
  }
 }
}
function damageMuroMundo(tx,ty,amt,src,silent){
 const t=M[ty][tx],def=MURO_MUNDO[t],k=tx+','+ty;
 const info=WALL_MAT[def.mat];
 const f=src==='fuego'?info.fuego:src==='acido'?info.acido:1;
 const st=muroMundoState[k]||(muroMundoState[k]={hp:def.hp});
 if(st.dead)return false;
 st.hp-=amt*f;
 if(!silent)wallHitSound(def.mat,st.hp<=0);
 const x=tx*T+16,y=ty*T+16;
 if(st.hp>0){
  /* Danado pero en pie: mancha negra irregular donde pego. */
  stamp(x+rr(-8,8),y+rr(-4,8),9,'#24211c');
  return false;
 }
 st.dead=1;
 M[ty][tx]=typeof sueloRestaurado==='function'?sueloRestaurado(tx,ty):0;
 /* Suelo quemado irregular: manchas negras y tierrita sueltas
    alrededor de donde estaba, sin circulos ni rectangulos. */
 stamp(x,y+4,20,'#1c1c1c');stamp(x-11,y+8,11,'#2a2a2a');
 stamp(x+12,y+7,10,'#24211c');stamp(x+rr(-6,6),y+12,8,'#33302a');
 for(let i=0;i<14;i++)Pa.push({x:x+rr(-14,14),y:y+rr(-8,8),
  vx:rr(-90,90),vy:rr(-110,-20),l:rr(.4,.9),
  c:['#8a857a','#6e6a62','#4c4842','#5a4632'][i%4],s:rr(2,4)});
 paintTile(tx,ty);paintTile(tx-1,ty);paintTile(tx+1,ty);
 paintTile(tx,ty-1);paintTile(tx,ty+1);
 return true;
}
function damageWall(tx,ty,amt,src,silent){const t=M[ty]&&M[ty][tx];
 if(MURO_MUNDO[t])return damageMuroMundo(tx,ty,amt,src,silent);
 if(t!==90&&t!==92)return false;
 const k=tx+','+ty,mat=wallMatAt(tx,ty),info=WALL_MAT[mat];
 const f=src==='fuego'?info.fuego:src==='acido'?info.acido:1;
 wallHp[k]=(wallHp[k]===undefined?(wallMax[k]||info.hp):wallHp[k])-amt*f;
 if(!silent)wallHitSound(mat,wallHp[k]<=0);
 if(wallHp[k]<=0){wallFallenKind[k]=t===92?'puerta':'muro';M[ty][tx]=91;delete wallHp[k];if(t!==92)delete wallRot[k];delete wallMax[k];delete wallOff[k];
  /* La antorcha de este muro debe caer (bug 2026-12-11: se llamaba a
     startTorchFall(tx,ty) con las COORDENADAS en vez del objeto antorcha,
     así que no hacía nada y la antorcha quedaba flotando en el aire sobre
     el muro derribado; la caída solo funcionaba cuando el muro lo derribaba
     un zombi, que sí pasa el objeto). Sin zombi cerca cae 2 tiles abajo. */
  if(typeof startTorchFall==='function'&&typeof torchAt==='function'){const _ti=torchAt(tx,ty);if(_ti>=0)startTorchFall(placedTorches[_ti],null)}
  paintTile(tx,ty);paintTile(tx-1,ty);paintTile(tx+1,ty);paintTile(tx,ty-1);paintTile(tx,ty+1);return true}
 return false}
/* Granada contra muros/puertas: daño según
   distancia d en tiles desde la explosión al centro del tile.
   - Madera (120): destruida pegada y hasta 2 tiles; a 3-4 tiles daño
     menor, pero algo recibe.
   - Piedra (300): casi igual, un poquito más resistente: destruida
     pegada (≤1), muy dañada a 2, daño menor a 3-4.
   - Ladrillo (450): solo grietas, un poquito de daño en todo el radio.
   - Hierro (700): casi nada.
   Las puertas usan la misma tabla (su vida es menor: 120/260/380/600).
   Entre puntos se interpola; más allá de 4,6 tiles no llega. */
const GRENADE_WALL_DMG={
 madera:[170,160,130,55,25],
 piedra:[340,320,240,90,35],
 ladrillo:[60,55,45,30,15],
 hierro:[12,11,9,6,3]};
function grenadeWallDmgAt(mat,d){
 const pts=GRENADE_WALL_DMG[mat]||GRENADE_WALL_DMG.madera;
 if(d>=4.6)return 0;
 if(d>4)return Math.round(pts[4]*(4.6-d)/.6);
 const i=Math.min(3,Math.floor(d)),f=d-i;
 return Math.round(pts[i]+(pts[i+1]-pts[i])*f);
}
function grenadeWallDamage(tx,ty,d){
 const t=M[ty]&&M[ty][tx];if(t!==90&&t!==92&&!MURO_MUNDO[t])return false;
 return damageWall(tx,ty,grenadeWallDmgAt(MURO_MUNDO[t]?MURO_MUNDO[t].mat:wallMatAt(tx,ty),d),'golpe',true); /* silent: sin boing de muro de hierro por baldosa, solo la explosión (2026-12-17) */
}
/* Martillos por material (2026-12-13): piedra = madera/piedra;
   hierro = cualquier muro. Construir y mesa básica: cualquiera. */
const HAMMER_TIER={martilloPiedra:1,martillo:2};
function hammerTierOf(id){return HAMMER_TIER[id]||0}
function bestHammerId(){if(typeof invCount==='function'&&(invCount('martillo')>0||(typeof godHas==='function'&&godHas('martillo'))))return'martillo';if(typeof invCount==='function'&&(invCount('martilloPiedra')>0||(typeof godHas==='function'&&godHas('martilloPiedra'))))return'martilloPiedra';return null}
function hammerCanWall(mat){const b=bestHammerId();return !!b&&hammerTierOf(b)>=(mat==='ladrillo'||mat==='hierro'?2:1)}
function hammerEquipped(){return (hotbar[0]&&hammerTierOf(hotbar[0].id)>0)||(hotbar[1]&&hammerTierOf(hotbar[1].id)>0)}
function toggleBuildMode(item){if(gameMode!=='supervivencia')return;const it=item||buildItem||'muro';if(buildMode&&buildItem===it){buildMode=false;hideRepairSign();return}if(invCount(it)<1&&!(typeof godHas==='function'&&godHas(it))){toast('Fabrica un muro en la mesa de trabajo');return}/* Sin martillo equipado: basta modo construccion; ese modo sigue pidiendo martillo EN INVENTARIO. */if(!constructMode&&typeof enterConstructMode==='function')enterConstructMode();if(!constructMode&&!hasHammer()){toast('Necesitas un martillo en el inventario para construir');return}buildItem=it;buildMode=true;doorMode=false;if(typeof grenadeAim!=='undefined')grenadeAim=false}
function buildTileAtMouse(){const wx=mx+camX,wy=my+camY;return[Math.floor(wx/T),Math.floor(wy/T)]}
function _tileOnDryLand(tx,ty){const t=M[ty]&&M[ty][tx];if(t===19||t===37||t===39||t===40||t===43||t===100)return false;for(const px of[tx*T+1,tx*T+T-1])for(const py of[ty*T+1,ty*T+T-1]){const dx=px-islandCX,dy=py-islandCY;if(Math.hypot(dx,dy)>=islandR(Math.atan2(dy,dx)))return false}if(typeof lakeIn==='function'&&lakeIn(tx,ty))return false;if(typeof riverIn==='function'&&riverIn(tx,ty))return false;if(typeof swampPools!=='undefined'&&typeof poolIn==='function'&&swampPools.some(p=>poolIn(p,tx,ty)))return false;return true}
function _nearBeachOrRiver(tx,ty){for(let dy=-10;dy<=10;dy++)for(let dx=-10;dx<=10;dx++){const d=Math.hypot(dx,dy);if(d>10)continue;const t=M[ty+dy]&&M[ty+dy][tx+dx];if(t===19||t===20)return true;if(d<=5&&(t===37||(typeof riverIn==='function'&&riverIn(tx+dx,ty+dy))))return true}return false}
function _nearCave(tx,ty){for(let dy=-5;dy<=5;dy++)for(let dx=-5;dx<=5;dx++){if(Math.hypot(dx,dy)>5)continue;const t=M[ty+dy]&&M[ty+dy][tx+dx];if(t===80||t===81)return true}return false}
function _tileBuildSafe(tx,ty){if(typeof inTestZone!=='undefined'&&inTestZone)return true;return _tileOnDryLand(tx,ty)&&!_nearBeachOrRiver(tx,ty)&&!_nearCave(tx,ty)}
/* Ningún objeto colocable puede pisar el sprite del jugador: la caja del personaje (ancho ~24px, alto desde los pies
   hacia arriba) bloquea cualquier baldosa que la intersecte; ahí el
   fantasma sale rojo y no se coloca. Vale para mesa, cama,
   muros, puertas, baldosas, antorchas de suelo y mover objetos. */
function _playerOnTile(tx,ty){return tx*T<P.x+12&&(tx+1)*T>P.x-12&&ty*T<P.y+4&&(ty+1)*T>P.y-28}
/* Tampoco pongo un solido encima de un zombi: si una esquina de su
   caja de choque ya cae en el tile, la previa sale roja y no lo dejo
   atascado dentro del objeto. */
function _zombieOnTile(tx,ty){if(typeof Z==='undefined')return false;for(const z of Z){if(z.dead)continue;for(const[ox,oy]of[[0,0],[-6,-5],[6,-5],[-6,2],[6,2]])if(Math.floor((z.x+ox)/T)===tx&&Math.floor((z.y+oy)/T)===ty)return true}return false}
function tileBuildable(tx,ty){if(inCave||tx<1||ty<1||tx>=MW-1||ty>=MH-1)return false;if(!_tileBuildSafe(tx,ty))return false;const ptx=Math.floor(P.x/T),pty=Math.floor(P.y/T);if(Math.hypot(tx-ptx,ty-pty)>5)return false; /* máximo 5 tiles a la redonda del personaje */const t=M[ty][tx];if(![0,1,6,7,11,12,13,16,20,32,41,44,48,49,50,54,55,58,59,60,94,95,96,97].includes(t))return false;const cx=tx*T+16,cy=ty*T+16;if(_playerOnTile(tx,ty))return false;for(const z of Z)if(!z.dead&&Math.hypot(z.x-cx,z.y-cy)<26)return false;return true}
let doorLatch=false,doorMode=false,doorRot=0; /* vista puerta al cursor: 0 frontal, 1 perfil esquina izquierda, 2 perfil esquina derecha. Orden nada de perfil centrado, que al abrir sobraba un pedacito fuera del tile */
let doorRotManual=false,doorGhostTile=''; /* correccion 2026-12-17 (lado derecho de la base): la esquina elegida se quedaba pegada para la siguiente puerta y en el lado derecho salia igual que en el izquierdo. Ahora el juego detecta el lado solo: mira las baldosas del interior junto al tile; si el interior (baldosas) esta a la derecha, la tira va a la IZQUIERDA y abre hacia adentro; si el interior esta a la izquierda, la tira va a la DERECHA y abre hacia adentro. Rotar a mano con punto/coma/rueda manda en ese tile (para abrir hacia afuera si se quiere); al mover el cursor a otro tile vuelve la deteccion automatica. */
function doorAutoCorner(tx,ty){const fl=(a,b)=>M[b]&&(M[b][a]>=94&&M[b][a]<=97||floorUnder[a+','+b]);const e=fl(tx+1,ty),w=fl(tx-1,ty);if(e&&!w)return 1;if(w&&!e)return 2;return 0}
function doorEffectiveRot(tx,ty){if(!doorRot)return 0;const k=tx+','+ty;if(k!==doorGhostTile){doorGhostTile=k;doorRotManual=false}if(!doorRotManual){const a=doorAutoCorner(tx,ty);if(a)doorRot=a}return doorRot}
function toggleDoorMode(item){if(gameMode!=='supervivencia')return;const it=item||doorItem||'puerta';if(doorMode&&doorItem===it){doorMode=false;return}if(!constructMode&&typeof enterConstructMode==='function')enterConstructMode();if(!constructMode&&!hasHammer()){toast('Necesitas un martillo en el inventario para construir');return}doorItem=it;doorMode=true;doorLatch=true;buildMode=false;if(typeof grenadeAim!=='undefined')grenadeAim=false}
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
/* Giro de la puerta de PERFIL:
   abierta ya no se ve como cerrada ni se traspasa «a traves» de la
   hoja: gira sobre su bisagra del extremo inferior, hacia afuera
   (oeste, como su flecha roja), hasta quedar horizontal pegada al
   muro de abajo con la chapa junto a ese muro y el paso libre.
   doorAnim guarda el giro en curso por tile; sin animacion, el
   progreso sale del tile (93 abierta = 1, 92 cerrada = 0), asi una
   partida guardada abierta se ve abierta girada al cargar. */
const doorAnim={};let _doorGhost=false;
function doorSwingProg(tx,ty,open){
 if(_doorGhost)return 0;
 const a=doorAnim[tx+','+ty];if(!a)return open?1:0;
 const k=Math.min(1,(performance.now()-a.t0)/a.dur);
 if(k>=1){delete doorAnim[tx+','+ty];return a.to}
 const e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;
 return a.from+(a.to-a.from)*e}
/* Empujoncito al cerrarse: cerro la puerta
   desde afuerita muy pegado y el personaje quedo atascado sin poder
   moverse en ninguna direccion, porque un punto de colision quedaba
   dentro del tile cerrado y cada paso corto seguia dentro. Al quedar
   cerrada, si el personaje (o un zombi) esta pisando el borde, se
   corre lo minimo hacia SU lado (adentro o afuera, segun donde este)
   hasta salir de la colision: nunca queda atascado ni metido en un
   muro, y no se teletransporta lejos. */
function doorPushOut(tx,ty){
 const cx=tx*T+16,cy=ty*T+16;
 const ents=[P];if(typeof Z!=='undefined')for(const z of Z)ents.push(z);
 for(const e of ents){
  if(!e||Math.abs(e.x-cx)>56||Math.abs(e.y-cy)>56)continue;
  const blocked=(x,y)=>e===P?blkP(x,y):blk(x,y);
  if(!blocked(e.x,e.y))continue;
  const sx=Math.sign(e.x-cx),sy=Math.sign(e.y-cy);
  let best=null,bestScore=1e9;
  for(let dy=-56;dy<=56;dy+=2)for(let dx=-56;dx<=56;dx+=2){
   const nx=e.x+dx,ny=e.y+dy;
   if(blocked(nx,ny))continue;
   let score=Math.hypot(dx,dy);
   if(sx&&Math.sign(nx-cx)===-sx)score+=1000; /* quedarse en su lado */
   if(sy&&Math.sign(ny-cy)===-sy)score+=1000;
   if(score<bestScore){bestScore=score;best=[nx,ny]}
  }
  if(best){e.x=best[0];e.y=best[1]}
 }
}
function toggleDoorAt(tx,ty){const t=M[ty]&&M[ty][tx];if(t!==92&&t!==93)return;const k=tx+','+ty;if(doorPending[k])return;doorPending[k]=true;playAU(t===92?'doorOpen':'doorClose');
 const perfil=wallRot[k]===1||wallRot[k]===2;
 if(perfil)doorAnim[k]={t0:performance.now(),from:t===93?1:0,to:t===92?1:0,dur:550};
 setTimeout(()=>{delete doorPending[k];if(M[ty]&&M[ty][tx]===t){M[ty][tx]=t===92?93:92;paintTile(tx,ty);if(M[ty][tx]===92)doorPushOut(tx,ty)}},perfil?550:900)}
/* Una puerta ya puesta no acepta otra puerta ni un muro encima:
   con cualquiera de los dos pegado a mi cursor, el clic queda
   bloqueado y no abre ni cierra la puerta puesta. La previa sale
   roja con su cartelito en drawBuildGhost. */
function _sobrePuerta(tx,ty){const t=M[ty]&&M[ty][tx];return t===92||t===93}
/* Nada colocable va encima de una puerta puesta: reviso la huella
   completa de lo que llevo pegado al cursor (caja, cofre, mesa,
   yunque, horno, cocina, cama, barril, armario, fogata, bandera,
   antorcha, muro, puerta y tambien lo que estoy moviendo). Basta
   que un tile de la huella pise la puerta para bloquear. La
   baldosa de piso es la unica excepcion: va debajo de la puerta. */
function _huellaSobrePuerta(tiles){for(const[tx,ty]of tiles)if(_sobrePuerta(tx,ty))return[tx,ty];return null}
function _huellaColocableActual(tx,ty){
 if(typeof moveObj!=='undefined'&&moveObj){
  if(moveObj.kind==='bed')return bedTiles(tx,ty,bedRot);
  if(moveObj.kind==='mesa')return mesaTiles(tx,ty,mesaRot);
  if(moveObj.kind==='horno'||moveObj.kind==='cocina')return mesaTiles(tx,ty,0);
  if(moveObj.kind==='barril')return barrilTiles(tx,ty);
  if(moveObj.kind==='armario')return armarioTiles(tx,ty);
  return[[tx,ty]]; /* caja, cofre y bandera */
 }
 if(typeof torchMode!=='undefined'&&torchMode)return[[tx,ty]];
 if(typeof mesaMode!=='undefined'&&mesaMode)return mesaTiles(tx,ty,mesaRot);
 if((typeof hornoMode!=='undefined'&&hornoMode)||(typeof cocinaMode!=='undefined'&&cocinaMode))return mesaTiles(tx,ty,0);
 if(typeof barrilMode!=='undefined'&&barrilMode)return barrilTiles(tx,ty);
 if(typeof armarioMode!=='undefined'&&armarioMode)return armarioTiles(tx,ty);
 if(typeof bedMode!=='undefined'&&bedMode)return bedTiles(tx,ty,bedRot);
 if((typeof storageMode!=='undefined'&&storageMode)||(typeof fogataMode!=='undefined'&&fogataMode)||(typeof banderaMode!=='undefined'&&banderaMode)||doorMode||buildMode)return[[tx,ty]];
 return null;
}
function _puertaBloqueaColocable(tx,ty){const h=_huellaColocableActual(tx,ty);return h?_huellaSobrePuerta(h):null}
/* Consumo el clic antes de cualquier tick de colocacion: ni se
   coloca, ni sale el aviso generico, ni se abre la puerta puesta.
   Los ticks siguen corriendo (lluvia del barril, ventanas), solo
   quedan con su latch puesto hasta soltar el clic. */
function _bloquearClicColocableSobrePuerta(){
 if(!md||_mouseOverUI||st!=='play'||inCave)return;
 const[tx,ty]=buildTileAtMouse();if(!_puertaBloqueaColocable(tx,ty))return;
 placeShootLock=true;doorLatch=true;buildLatch=true;wallLast=tx+','+ty;
 torchLatch=true;bedLatch=true;mesaLatch=true;hornoLatch=true;storageLatch=true;
 fogataLatch=true;banderaLatch=true;moveLatch=true;
 if(typeof cocinaLatch!=='undefined')cocinaLatch=true;
 if(typeof barrilLatch!=='undefined')barrilLatch=true;
 if(typeof armarioLatch!=='undefined')armarioLatch=true;
}
function doorTick(){
 if(st!=='play'||gameMode!=='supervivencia'||inCave){doorMode=false;return}
 const down=md&&(dev==='kb'||(typeof PD!=='undefined'&&PD.placeClick));if(!down){doorLatch=false;return}
 if(doorLatch||_mouseOverUI)return;
 const[tx,ty]=buildTileAtMouse();
 if(_puertaBloqueaColocable(tx,ty)){doorLatch=true;return} /* con cualquier colocable encima, el clic no abre ni cierra la puerta puesta */
 const t=M[ty]&&M[ty][tx];
 const near=Math.hypot(tx-Math.floor(P.x/T),ty-Math.floor(P.y/T))<=2;
 if((t===92||t===93)&&near&&!floorMode){const _hb=hotbar[activeHand];if(_hb&&isWeaponId(_hb.id))return;doorLatch=true;toggleDoorAt(tx,ty);return} /* con baldosa en mano el clic pone la baldosa bajo la puerta, no la abre */
 if(doorMode&&invCount(doorItem)>0){
  doorLatch=true;
  if(!_doorOk(tx,ty)){setBuildMsg('DEBES CONSTRUIR CERCA O EN UN TERRENO SIN OBSTÁCULOS');return}
  const _dm=DOOR_ITEM_MAT[doorItem]||'madera',_dhp=WALL_MAT[_dm].doorHp;
  if(M[ty][tx]>=94&&M[ty][tx]<=97)floorUnder[tx+','+ty]=M[ty][tx]; /* la baldosa queda bajo la puerta */
  M[ty][tx]=92;wallMat[tx+','+ty]=_dm;wallMax[tx+','+ty]=_dhp;wallHp[tx+','+ty]=_dhp;const _er=doorEffectiveRot(tx,ty);if(_er)wallRot[tx+','+ty]=_er;else delete wallRot[tx+','+ty];delete wallOff[tx+','+ty];paintTile(tx,ty);paintTile(tx-1,ty);paintTile(tx+1,ty);paintTile(tx,ty-1);paintTile(tx,ty+1);invRemove(doorItem,1);sPickup();P.useT=.3;P.useKind='pick';if(invCount(doorItem)<=0)doorMode=false;
 }
}

let dismantleTarget=null,dismantleFrom=null,dismantleKind='wall',dismantlePadOpts=false,dismantleMouseOpts=false; /* mis iconos abiertos con clic derecho del raton se quedan como los del mando */
function dismantleEl(){let el=$('dismantleBtn');if(el)return el;el=document.createElement('div');el.id='dismantleBtn';el.style.cssText='position:absolute;width:44px;height:44px;background:transparent;border:none;display:none;z-index:3;cursor:pointer;pointer-events:auto';const cv=document.createElement('canvas');cv.width=64;cv.height=64;cv.style.cssText='width:100%;height:100%';const c=cv.getContext('2d');const R=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};R(8,10,26,12,'#5a5a62');R(8,10,26,4,'#9a9aa6');R(18,22,6,26,'#8a5f30');R(18,22,2,26,'#6b4423');R(36,34,20,8,'#9a9aa6');R(50,28,8,20,'#9a9aa6');R(50,28,8,6,'#efe0bd');R(38,38,16,3,'#5a5a62');el.appendChild(cv);const tip=document.createElement('span');tip.textContent='DESMONTAR';tip.style.cssText='position:absolute;left:50%;top:-30px;transform:translateX(-50%);background:#efe0bd;color:#6b4423;border:2px solid #6b4423;font:700 11px Oswald,sans-serif;padding:2px 8px;border-radius:4px;display:none;white-space:nowrap';el.appendChild(tip);el._tip=tip;el.onmouseover=()=>{tip.style.display='block'};el.onmouseout=()=>{tip.style.display='none'};el.onclick=()=>{if(!dismantleTarget)return;const[tx,ty]=dismantleTarget;const kind=dismantleKind;
 /* Muros/puertas: clic derecho con martillo equipado basta, no hace falta estar en modo construir. Cama/mesa/
    piso sigue pidiendo modo construir, como antes. */
 const _hammerOk=kind==='wall'&&typeof hammerEquipped==='function'&&hammerEquipped();if((kind==='horno'||kind==='mesa'||kind==='cocina'||kind==='barril'||kind==='armario'||kind==='bed')&&!(invHas('martilloPiedra')||invHas('martillo'))){showSign('Necesitas un martillo para desmontar',P.x,P.y-44);return}if(kind==='wall'&&typeof hammerCanWall==='function'&&!hammerCanWall(wallMatAt(tx,ty))){showSign('Debes tener un martillo de mejor material',P.x,P.y-44);return}
 if(kind==='barril'){const bi=barrilAt(tx,ty);if(bi<0){hideDismantle();return}const b=placedBarriles[bi];if((b.litros||0)>0){showSign('Solo puedes desmontarlo vacío',P.x,P.y-44);return}if(!invCanAdd('barrilRecolector')){showSign('INVENTARIO LLENO, DEBES DESCARTAR ALGO',P.x,P.y-44);return}placedBarriles.splice(bi,1);invAdd('barrilRecolector',1);const _bs2=inv.find(x=>x&&x.id==='barrilRecolector'&&x.u===undefined);if(_bs2)_bs2.u=0;hideDismantle();sPickup();return} /* mi barril se desmonta desde el suelo con martillo y solo vacio */
 if(kind==='armario'){const ai=armarioAt(tx,ty);if(ai<0){hideDismantle();return}if(!invCanAdd('armario')){showSign('INVENTARIO LLENO, DEBES DESCARTAR ALGO',P.x,P.y-44);return}placedArmarios.splice(ai,1);invAdd('armario',1);hideDismantle();sPickup();return} /* mi armario se desmonta desde el suelo con martillo */
 if(kind!=='horno'&&kind!=='mesa'&&kind!=='cocina'&&kind!=='bed'&&(typeof constructMode==='undefined'||!constructMode)&&!_hammerOk&&!dismantlePadOpts&&!dismantleMouseOpts){hideDismantle();return}wallHitSound(wallMatAt(tx,ty),true);hideDismantle();setTimeout(()=>{ /* al desmontar oculto todos mis iconos, tambien MOVER: no queda ninguno flotando sobre el hueco */const k=tx+','+ty;if(kind==='bed'){const bi=bedAt(tx,ty);if(bi>=0){if(invAdd('cama',1)){placedBeds.splice(bi,1);sPickup()}else showSign('Inventario lleno',P.x,P.y-44)}return}if(kind==='horno'){const fi=furnaceAt(tx,ty);if(fi>=0){const f=placedFurnaces[fi];
 /* Desmontar horno (2026-12-13, corrección que hice): vuelve el
    ÍTEM horno al inventario, sin materiales. Lo que tenga dentro
    (menas/barras) también vuelve para no perderlo. Sin espacio para
    todo, aviso y no se desmonta ni se pierde nada. */
 const back={hornoPiedra:1};if(f.input)back[f.input.id]=(back[f.input.id]||0)+f.input.n;if(f.fuel)back[f.fuel.id]=(back[f.fuel.id]||0)+f.fuel.n;if(f.output)back[f.output.id]=(back[f.output.id]||0)+f.output.n;
 const needSlots=Object.keys(back).filter(id=>!inv.some(sl=>sl&&sl.id===id)).length;
 const freeSlots=inv.filter(sl=>!sl).length;
 if(freeSlots<needSlots){showSign('Inventario lleno',P.x,P.y-44);return}
 for(const id in back){invAdd(id,back[id]);itemFeed(id,back[id])}
 placedFurnaces.splice(fi,1);sPickup()}return}if(kind==='mesa'){const wi2=workbenchAt(tx,ty);if(wi2>=0){const _item=placedWorkbenches[wi2].kind==='yunque'?'yunque':'mesaTrabajo';if(invAdd(_item,1)){placedWorkbenches.splice(wi2,1);sPickup()}else showSign('Inventario lleno',P.x,P.y-44)}return}if(kind==='cocina'){const ci=cocinaAt(tx,ty);if(ci>=0){if(invAdd('cocina',1)){placedKitchens.splice(ci,1);sPickup()}else showSign('Inventario lleno',P.x,P.y-44)}return}if(kind==='floor'){const ft=floorAt(tx,ty);if(M[ty][tx]>=94&&M[ty][tx]<=97){const fb=floorBase[k];M[ty][tx]=(fb===undefined||fb>=94&&fb<=97)?0:fb}delete floorUnder[k];delete floorVar[k];delete floorBase[k];paintTile(tx,ty);paintTile(tx-1,ty);paintTile(tx+1,ty);paintTile(tx,ty-1);paintTile(tx,ty+1);if(ft)invAdd(FLOOR_ITEM[ft],1);sPickup();return}const soil=groundSoil(tx,ty);const _dt=M[ty][tx],_dm2=wallMatAt(tx,ty);if(_dt===92||_dt===93||(_dt===91&&wallFallenKind[k]==='puerta'))doorRot=(wallRot[k]===1||wallRot[k]===2)?wallRot[k]:0; /* desmontar conserva la esquina elegida para la proxima colocacion */M[ty][tx]=(typeof inTestZone!=='undefined'&&inTestZone)?95:soil==='sand'?32:soil==='swamp'?41:0;delete wallHp[k];delete wallRot[k];delete wallMax[k];delete wallOff[k];delete wallMat[k];if(typeof doorAnim!=='undefined')delete doorAnim[k];for(const t of placedTorches)if(t.tx===tx&&t.ty===ty&&t.cave===-1)t.ground=true;paintTile(tx,ty);paintTile(tx-1,ty);paintTile(tx+1,ty);paintTile(tx,ty-1);paintTile(tx,ty+1);invAdd((_dt===92||_dt===93||(_dt===91&&wallFallenKind[k]==='puerta'))?WALL_MAT[_dm2].doorItem:WALL_MAT[_dm2].item,1);delete wallFallenKind[k];sPickup()},80)};$('wrap').appendChild(el);return el}
/* Icono MOVER junto a DESMONTAR en mesa y horno:
   como en caja/cofre, clic derecho muestra los dos iconos; mover pega
   el objeto al cursor (moveObj) y clic lo coloca, clic derecho lo
   devuelve a su sitio. Los iconos de objetos con E (mesa, horno, cama,
   ) van más arribita para no quedar pegados a la E de ayuda. */
let moveBtnTarget=null;
function moveBtnEl(){let el=$('moveBtn');if(el)return el;el=document.createElement('button');el.id='moveBtn';el.className='storage-menu-btn';el.setAttribute('aria-label','Mover');el.style.cssText='position:absolute;display:none;z-index:3;pointer-events:auto';el.innerHTML='<svg viewBox="0 0 24 24" width="22" height="22"><path d="M12 3v18M3 12h18M12 3l-3 3m3-3 3 3M12 21l-3-3m3 3 3-3M3 12l3-3M3 12l3 3M21 12l-3-3m3 3-3 3" stroke="#efe0bd" stroke-width="2" fill="none" stroke-linecap="round"/></svg>';const tip=document.createElement('span');tip.className='storage-menu-tip';tip.textContent='MOVER';el.appendChild(tip);el.onmouseover=()=>{tip.style.display='block'};el.onmouseleave=()=>{tip.style.display='none'};el.onclick=ev=>{ev.stopPropagation();if(!moveBtnTarget)return;const kind=moveBtnTarget;hideDismantle();if(kind==='barril'){const i=barrilAt(moveBtnPos[0],moveBtnPos[1]);if(i<0)return;moveObj={kind:'barril',obj:placedBarriles.splice(i,1)[0]};moveLatch=true;constructLatch=true;sPickup();return} /* mover mi barril con o sin agua, conserva sus litros */
 if(kind==='bed'){const i=bedAt(moveBtnPos[0],moveBtnPos[1]);if(i<0)return;bedRot=placedBeds[i].rot||0;moveObj={kind:'bed',obj:placedBeds.splice(i,1)[0]};moveLatch=true;constructLatch=true;sPickup();return} /* mover mi cama con el icono, como mi armario */
 if(kind==='armario'){const i=armarioAt(moveBtnPos[0],moveBtnPos[1]);if(i<0)return;moveObj={kind:'armario',obj:placedArmarios.splice(i,1)[0]};moveLatch=true;constructLatch=true;sPickup();return} /* mover mi armario con el icono */
 if(kind==='mesa'||kind==='horno'||kind==='cocina'){const list=kind==='mesa'?placedWorkbenches:kind==='cocina'?placedKitchens:placedFurnaces;const i=list.findIndex(o=>o.tx===moveBtnPos[0]&&o.ty===moveBtnPos[1]);if(i<0)return;moveObj={kind:kind,obj:list.splice(i,1)[0]};if(kind==='mesa')mesaRot=moveObj.obj.rot||0;moveLatch=true;constructLatch=true;sPickup()}};$('wrap').appendChild(el);return el}
let moveBtnPos=[-1,-1];
/* Fila de iconos de clic derecho por encima del botoncito E: la E se ancla en el borde superior
   del tile (ty*T-4) y sube ~3,4u (alto 2,6u + flotacion); los
   iconos (44 px) quedaban justo en esa franja y la E los tapaba.
   Con la ayuda E activa la fila sube hasta quedar entera por encima
   de la E con 6 px de aire; sin ayuda o en modo construir (la E no
   sale) queda donde siempre, a 50 px sobre el tile. */
function iconRowTop(ty){const wr=$('wrap').getBoundingClientRect();const base=(ty*T-camY)/VH*wr.height;
 if(typeof accHelp==='undefined'||!accHelp||(typeof constructMode!=='undefined'&&constructMode))return base-50;
 let u=Math.min(wr.width,wr.height*1.7778)/100;if($('wrap').classList.contains('big-text'))u*=1.15;
 const eTop=base-4*(wr.height/VH)-3.4*u;return eTop-50}
function showMoveBtn(cx,oy,kind,top){const el=moveBtnEl();moveBtnTarget=kind;const wr=$('wrap').getBoundingClientRect();el.style.left=((cx-camX)/VW*wr.width-47)+'px';el.style.top=top+'px';el.style.display='flex'}
function hideMoveBtn(){moveBtnTarget=null;const el=$('moveBtn');if(el)el.style.display='none'}
function showDismantle(tx,ty,kind){if(kind==='barril'&&typeof barrilAt==='function'&&barrilAt(tx,ty)<0&&barrilAt(tx,ty+1)>=0)ty++; /* mi barril ocupa el tile de abajo: con X me llega el de arriba y lo normalizo igual que con clic derecho */if(kind==='armario'&&!(invHas('martilloPiedra')||invHas('martillo'))){hideDismantle();return} /* mi cama muestra mover, desmontar y cambiar diseño con clic derecho o X; desmontar sigue pidiendo martillo al usarlo */const el=dismantleEl();dismantleKind=kind||'wall';dismantleTarget=[tx,ty];dismantleFrom=[Math.floor(P.x/T),Math.floor(P.y/T)];const wr=$('wrap').getBoundingClientRect();let cx=tx*T+16,oy=ty;const pair=dismantleKind==='mesa'||dismantleKind==='horno'||dismantleKind==='cocina';if(pair){const i=dismantleKind==='mesa'?workbenchAt(tx,ty):dismantleKind==='cocina'?cocinaAt(tx,ty):furnaceAt(tx,ty);const o=i>=0?(dismantleKind==='mesa'?placedWorkbenches[i]:dismantleKind==='cocina'?placedKitchens[i]:placedFurnaces[i]):null;if(o){cx=o.tx*T+(dismantleKind==='mesa'&&o.rot?16:32);oy=o.ty;dismantleTarget=[o.tx,o.ty];moveBtnPos=[o.tx,o.ty]}}if(el._tip)el._tip.style.top=dismantleKind==='wall'?'-54px':'-30px'; /* en muros el texto DESMONTAR va más arriba (2026-12-14), igual que REPARAR/PINTAR: a -30 la barrita de estado (z mayor) lo tapaba y casi no se veía */
if(dismantleKind==='barril'||dismantleKind==='armario')moveBtnPos=[tx,ty];if(dismantleKind==='bed'){const _bi=bedAt(tx,ty);if(_bi>=0){const _bo=placedBeds[_bi];cx=(_bo.tx+(_bo.rot?0.5:1))*T;oy=_bo.ty;dismantleTarget=[_bo.tx,_bo.ty];moveBtnPos=[_bo.tx,_bo.ty]}}const raised=pair||dismantleKind==='bed'||dismantleKind==='barril'||dismantleKind==='armario';const top=raised?Math.min((oy*T-camY)/VH*wr.height-(50+30*(wr.height/VH)),iconRowTop(oy)):iconRowTop(oy);el.style.left=((cx-camX)/VW*wr.width+((pair||dismantleKind==='barril'||dismantleKind==='armario'||dismantleKind==='bed')?3:-22))+'px';el.style.top=top+'px';el.style.display='block';if(pair||dismantleKind==='barril'||dismantleKind==='armario'||dismantleKind==='bed')showMoveBtn(cx,oy,dismantleKind,top);else hideMoveBtn();if(dismantleKind==='bed')showBedDesignBtn(cx,top);else hideBedDesignBtn()}
function hideDismantle(){dismantlePadOpts=false;dismantleMouseOpts=false;dismantleTarget=null;dismantleFrom=null;dismantleKind='wall';hideMoveBtn();hideBedDesignBtn();const el=$('dismantleBtn');if(el)el.style.display='none';const pb=$('paintBtn');if(pb)pb.style.display='none';if(typeof hideRepairWallBtn==='function')hideRepairWallBtn();if(typeof hideWallStateBar==='function'&&!(typeof wallRepairProc!=='undefined'&&wallRepairProc))hideWallStateBar()}
/* ---------- REPARAR MURO/PUERTA DETERIORADO ----------
   Clic derecho en un muro/puerta deteriorado de cualquier material:
   icono «reparar» junto al de desmontar, con su texto al pasar el
   mouse. MURO: cuesta los ítems de creación menos 1 de cada uno (ej.
   muro de ladrillo: ladrillo x4 + cemento x3 -> reparar 3 ladrillos
   + 2 cemento; lo que queda en 0 no se pide). PUERTA: cuesta la
   MITAD de los materiales de creación, redondeando HACIA ARRIBA y
   sin bajar de 1 por material (ej. puerta de madera: tablón x3 ->
   2 tablones; puerta de ladrillo: ladrillo x4 + tablón x2 + cemento
   x1 -> 2 ladrillos + 1 tablón + 1 cemento). Sin ítems: aviso claro
   y no se gasta nada. Repara a vida completa. */
let repairWallTarget=null;
function wallRepairCost(tx,ty){
 const t=M[ty]&&M[ty][tx],mat=wallMatAt(tx,ty);
 const _esPuerta=t===92||t===93||(t===91&&wallFallenKind[tx+','+ty]==='puerta');
 const item=_esPuerta?WALL_MAT[mat].doorItem:WALL_MAT[mat].item;
 let req=null;
 if(typeof RECIPES!=='undefined'){const r=RECIPES.find(r=>r.out===item);if(r)req=r.req}
 if(!req)req={muro:{tablon:4},puerta:{tablon:3},muroPiedra:{piedra:4,cemento:1},muroLadrillo:{ladrillo:4,cemento:3},muroHierro:{piedra:4,menaHierro:4,tablon:2},puertaPiedra:{piedra:4,tablon:2},puertaLadrillo:{ladrillo:4,tablon:2,cemento:1},puertaHierro:{menaHierro:4,tablon:2}}[item]||{};
 const cost={};
 if(_esPuerta){/* puerta (también caída): mitad, redondeo hacia arriba, mínimo 1 */
  for(const k in req)cost[k]=Math.max(1,Math.ceil(req[k]/2));
 }else{/* muro: creación menos 1 de cada ítem */
  for(const k in req)if(req[k]-1>0)cost[k]=req[k]-1;
 }
 return cost;
}
function wallIsDamaged(tx,ty){
 const t=M[ty]&&M[ty][tx];if(t!==90&&t!==91&&t!==92&&t!==93)return false;
 if(t===91)return true; /* caído/restos: repararlo lo levanta de vuelta */
 const k=tx+','+ty,mat=wallMatAt(tx,ty);
 const max=wallMax[k]||((t===92||t===93)?WALL_MAT[mat].doorHp:WALL_MAT[mat].hp);
 const hp=wallHp[k]===undefined?max:wallHp[k];
 return hp<max;
}
function repairWallBtnEl(){let el=$('repairWallBtn');if(el)return el;
 el=document.createElement('div');el.id='repairWallBtn';
 el.style.cssText='position:absolute;width:44px;height:44px;background:#efe0bd;border:3px solid #6b4423;border-radius:8px;box-sizing:border-box;display:none;z-index:3;cursor:pointer;pointer-events:auto';
 const cv=document.createElement('canvas');cv.width=64;cv.height=64;cv.style.cssText='width:100%;height:100%';
 const c=cv.getContext('2d');const R=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
 /* llave inglesa pixel art sobre pergamino, como los demás botones */
 R(38,6,16,8,'#9a9aa6');R(46,6,8,16,'#9a9aa6');R(38,6,16,3,'#c8c8d0');R(42,14,8,8,'#efe0bd');
 c.save();c.translate(34,30);c.rotate(.785);R(-5,0,10,28,'#8a8a92');R(-5,0,4,28,'#b8b8c0');R(-7,24,14,8,'#6a6a72');c.restore();
 R(10,44,18,6,'#5a5a62');R(14,38,6,8,'#9a9aa6');
 el.appendChild(cv);
 const tip=document.createElement('span');tip.id='repairWallTip';
 tip.style.cssText='position:absolute;left:50%;top:-54px;transform:translateX(-50%);background:#efe0bd;color:#6b4423;border:2px solid #6b4423;font:700 11px Oswald,sans-serif;padding:2px 8px;border-radius:4px;display:none;white-space:nowrap';
 el.appendChild(tip);el._tip=tip;
 el.onmouseover=()=>{tip.style.display='block'};el.onmouseout=()=>{tip.style.display='none'};
 el.onclick=()=>{if(!repairWallTarget)return;const[tx,ty]=repairWallTarget;
  startWallRepair(tx,ty);
 };
 $('wrap').appendChild(el);return el}
function showRepairWallBtn(tx,ty){
 if(!wallIsDamaged(tx,ty)){hideRepairWallBtn();return}
 const el=repairWallBtnEl();repairWallTarget=[tx,ty];
 const cost=wallRepairCost(tx,ty);
 el._tip.textContent='REPARAR · '+Object.keys(cost).map(k=>hbItem(k).n+' x'+cost[k]).join(' · ');
 const wr=$('wrap').getBoundingClientRect();
 const lx=(tx*T+16-camX)/VW*wr.width-72; /* junto a desmontar, a su izquierda */
 el.style.left=Math.max(4,Math.min(wr.width-48,lx))+'px';
 el.style.top=iconRowTop(ty)+'px';
 el.style.display='block';
}
function hideRepairWallBtn(){repairWallTarget=null;const el=$('repairWallBtn');if(el)el.style.display='none'}
/* ---------- PROCESO DE REPARACIÓN + BARRITA DE ESTADO (2026-12-13) ----------
   Un solo clic en «reparar» arranca el proceso: barrita verde encima
   del muro que se llena, sprite martilleando con una mano (el martillo
   se pone solo en una mano, respetando la iluminación) y sonido de
   golpe por material. Tiempo según daño y resistencia: de 3 s (poco
   daño, material blando) a 14 s (hierro casi destruido). El material
   se cobra SOLO al completar: cancelar con clic derecho en cualquier
   parte o moviendo al personaje no gasta nada ni repara a medias.
   La misma barrita muestra el ESTADO del muro al dar clic derecho en
   él (100% = intacto) y se oculta con los iconos: al moverse a otro
   tile, recibir daño de un enemigo, clic derecho en otra parte o ESC. */
let wallRepairProc=null,wallStateTarget=null,wallStateFrom=null,_wallStateHp=null;
function wallHpFrac(tx,ty){const t=M[ty]&&M[ty][tx];if(t===91)return 0;if(t!==90&&t!==92&&t!==93)return 1;const k=tx+','+ty,mat=wallMatAt(tx,ty);const max=wallMax[k]||((t===92||t===93)?WALL_MAT[mat].doorHp:WALL_MAT[mat].hp);const hp=wallHp[k]===undefined?max:wallHp[k];return Math.max(0,Math.min(1,hp/max))}
function wallStateBarEl(){let el=$('wallStateBar');if(el)return el;
 el=document.createElement('div');el.id='wallStateBar';
 el.style.cssText='position:absolute;width:56px;height:9px;background:rgba(38,24,12,.85);border:2px solid #6b4423;border-radius:5px;box-sizing:border-box;display:none;z-index:4;pointer-events:none;overflow:hidden';
 const fill=document.createElement('div');fill.id='wallStateFill';
 fill.style.cssText='height:100%;width:100%;background:linear-gradient(180deg,#8ee06a,#4da32e);border-radius:3px';
 el.appendChild(fill);$('wrap').appendChild(el);return el}
function _wallBarPos(tx,ty,dy){const el=wallStateBarEl();const wr=$('wrap').getBoundingClientRect();
 el.style.left=Math.max(2,Math.min(wr.width-58,(tx*T+16-camX)/VW*wr.width-28))+'px';
 el.style.top=Math.max(2,iconRowTop(ty)-16)+'px';el.style.display='block'} /* encima de la fila de iconos, que ya va sobre la E */
function showWallStateBar(tx,ty){wallStateTarget=[tx,ty];wallStateFrom=[Math.floor(P.x/T),Math.floor(P.y/T)];_wallStateHp=P.hp;
 _wallBarPos(tx,ty);$('wallStateFill').style.width=Math.round(wallHpFrac(tx,ty)*100)+'%'}
function hideWallStateBar(){wallStateTarget=null;wallStateFrom=null;const el=$('wallStateBar');if(el)el.style.display='none'}
const _LIGHT_IDS=['lamp','antorcha','mechero'];
function _equipHammerForRepair(){
 /* Ya en una mano: esa es la mano que martillea. */
 const _bid=bestHammerId()||'martillo';
 for(let h=0;h<2;h++)if(hotbar[h]&&hotbar[h].id===_bid){activeHand=h;sel=h;syncInv();return h}
 const light=h=>hotbar[h]&&_LIGHT_IDS.includes(hotbar[h].id);
 let hand;
 if(light(0)&&light(1))hand=1;            /* dos iluminaciones: se quita una */
 else if(light(0))hand=1;                 /* iluminación en una: se desocupa la otra */
 else if(light(1))hand=0;
 else if(!hotbar[0])hand=0;
 else if(!hotbar[1])hand=1;
 else hand=activeHand;
 /* Arma de dos manos: ocupa ambas; se sueltan las dos (sigue en el
    inventario, no se pierde) para que syncInv no la vuelva a espejar. */
 if(hotbar[hand]&&typeof needsBothHands==='function'&&needsBothHands(hotbar[hand].id)){hotbar[0]=null;hotbar[1]=null}
 hotbar[hand]={id:_bid,n:1};activeHand=hand;sel=hand;syncInv();
 return hand;
}
function startWallRepair(tx,ty){
 if(wallRepairProc)return;
 if(!wallIsDamaged(tx,ty)){hideRepairWallBtn();return}
 if(!bestHammerId()){showSign('Necesitas un martillo para reparar',P.x,P.y-44);return}
 if(!hammerCanWall(wallMatAt(tx,ty))){showSign('Debes tener un martillo de mejor material',P.x,P.y-44);return}
 const cost=wallRepairCost(tx,ty);
 const falta=Object.keys(cost).filter(k=>invCount(k)<cost[k]);
 if(falta.length){showSign('No tienes los materiales requeridos',P.x,P.y-44);return}
 const mat=wallMatAt(tx,ty),frac=wallHpFrac(tx,ty);
 /* Tiempo: base 3 s + daño (0..1) x resistencia del material.
    Madera muy dañada ~7 s, piedra ~9,5, ladrillo ~11,5, hierro ~14. */
 const _matK={madera:4,piedra:6.5,ladrillo:8.5,hierro:11}[mat]||4;
 const total=Math.max(3,Math.min(14,3+(1-frac)*_matK));
 const hand=_equipHammerForRepair();
 wallRepairProc={tx:tx,ty:ty,mat:mat,cost:cost,total:total,t0:performance.now(),hit:0,hand:hand,
  from:[Math.floor(P.x/T),Math.floor(P.y/T)],hp0:P.hp};
 hideDismantle();hidePaintBtn();hideRepairWallBtn();
 wallStateTarget=[tx,ty];wallStateFrom=wallRepairProc.from;_wallStateHp=P.hp;
 _wallBarPos(tx,ty,40);$('wallStateFill').style.width='0%';
 P.useKind='repair';
}
function cancelWallRepair(){
 if(!wallRepairProc)return;wallRepairProc=null;P.useT=0;
 hideWallStateBar();hideDismantle();
}
function wallRepairTick(){
 /* Barrita de estado sin reparar: se oculta al cambiar de tile o al
    recibir daño de un enemigo (hu>0 marca el golpe). */
 if(!wallRepairProc&&wallStateTarget){
  const ptx=Math.floor(P.x/T),pty=Math.floor(P.y/T);
  if(st!=='play'||invOpen||(wallStateFrom&&(ptx!==wallStateFrom[0]||pty!==wallStateFrom[1]))||(P.hu>0&&_wallStateHp!==null&&P.hp<_wallStateHp)){hideWallStateBar();hideDismantle()}
  else{_wallStateHp=P.hp;_wallBarPos(wallStateTarget[0],wallStateTarget[1]);
   $('wallStateFill').style.width=Math.round(wallHpFrac(wallStateTarget[0],wallStateTarget[1])*100)+'%'}
  return;
 }
 if(!wallRepairProc)return;
 const pr=wallRepairProc;
 /* Cancelar moviendo al personaje (teclas o mando) o si el muro ya
    no está / el menú se abrió. Sin gasto: se cobra al completar. */
 const _moving=(typeof K!=='undefined'&&(K.l||K.r||K.u||K.d))||(typeof PD!=='undefined'&&Math.hypot(PD.x,PD.y)>.25);
 const _t=M[pr.ty]&&M[pr.ty][pr.tx];
 if(_moving||st!=='play'||invOpen||(_t!==90&&_t!==91&&_t!==92&&_t!==93)){cancelWallRepair();return}
 const el=(performance.now()-pr.t0)/1000,prog=Math.min(1,el/pr.total);
 P.useT=Math.max(.01,pr.total-el);P.useKind='repair';
 P.dir=d4(pr.tx*T+16-P.x,pr.ty*T+16-P.y);
 _wallBarPos(pr.tx,pr.ty,40);$('wallStateFill').style.width=Math.round(prog*100)+'%';
 pr.hit-=1/60;
 if(pr.hit<=0){pr.hit=.45;wallHitSound(pr.mat,false)}
 if(prog<1)return;
 /* Completado: ahora sí se cobra el material y el muro queda entero. */
 wallRepairProc=null;P.useT=0;
 for(const k in pr.cost)invRemove(k,pr.cost[k]);
 const kk=pr.tx+','+pr.ty,t=M[pr.ty][pr.tx];
 const _esPuerta=t===92||t===93||(t===91&&wallFallenKind[kk]==='puerta');
 if(t===91){/* caído/restos: queda EN PIE de vuelta, sin cenizas */
  M[pr.ty][pr.tx]=_esPuerta?92:90;
  if(typeof wallAsh!=='undefined')delete wallAsh[kk];
  delete wallFallenKind[kk];delete wallOff[kk];
  if(!_esPuerta)wallRot[kk]=((M[pr.ty][pr.tx-1]===90&&!wallRot[(pr.tx-1)+','+pr.ty])||(M[pr.ty][pr.tx+1]===90&&!wallRot[(pr.tx+1)+','+pr.ty]))?0:(((M[pr.ty-1]&&M[pr.ty-1][pr.tx]===90&&wallRot[pr.tx+','+(pr.ty-1)])||(M[pr.ty+1]&&M[pr.ty+1][pr.tx]===90&&wallRot[pr.tx+','+(pr.ty+1)]))?1:0);
 }
 wallHp[kk]=wallMax[kk]||(_esPuerta?WALL_MAT[pr.mat].doorHp:WALL_MAT[pr.mat].hp);
 wallMax[kk]=wallHp[kk];
 paintTile(pr.tx,pr.ty);paintTile(pr.tx-1,pr.ty);paintTile(pr.tx+1,pr.ty);paintTile(pr.tx,pr.ty-1);paintTile(pr.tx,pr.ty+1);
 wallHitSound(pr.mat,false);if(typeof sPickup==='function')sPickup();
 showSign('Reparado',pr.tx*T+16,pr.ty*T);
 /* Iconos + barrita al 100% quedan a la vista; al moverse se ocultan. */
 showDismantle(pr.tx,pr.ty,'wall');showWallStateBar(pr.tx,pr.ty);
}
/* ---------- PINTAR PAREDES (texturas por código) ---------- */
let wallPaint=null,paintWinOpen=false;
const PAINTS=[
 {id:'marfil',name:'MARFIL',hex:'#EDE3CC',seed:11},
 {id:'terracota',name:'TERRACOTA',hex:'#C46A4A',seed:22},
 {id:'azul',name:'AZUL CIELO',hex:'#7FB3D5',seed:33},
 {id:'salvia',name:'VERDE SALVIA',hex:'#9CAF88',seed:44},
 {id:'mostaza',name:'AMARILLO MOSTAZA',hex:'#D9B45B',seed:55},
 {id:'pizarra',name:'GRIS PIZARRA',hex:'#8A919C',seed:66},
 {id:'salmon',name:'ROSA SALMÓN',hex:'#E5A08D',seed:77},
 {id:'lavanda',name:'LAVANDA',hex:'#B3A6CC',seed:88},
 {id:'menta',name:'VERDE MENTA',hex:'#A6CDB4',seed:99},
 {id:'arena',name:'BEIGE ARENA',hex:'#D6C6A8',seed:111}
];
const _paintTex={},_paintPat={};
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function paintTex(id){
 if(_paintTex[id])return _paintTex[id];
 const def=PAINTS.find(p=>p.id===id);if(!def)return null;
 const cv=document.createElement('canvas');cv.width=cv.height=64;const c=cv.getContext('2d');
 const rnd=mulberry32(def.seed);
 c.fillStyle=def.hex;c.fillRect(0,0,64,64);
 for(let i=0;i<3;i++){const gx=rnd()*64,gy=rnd()*64,gr=14+rnd()*22;const g=c.createRadialGradient(gx,gy,0,gx,gy,gr);g.addColorStop(0,rnd()<.5?'rgba(255,255,255,0.10)':'rgba(0,0,0,0.10)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(gx-gr,gy-gr,gr*2,gr*2)}
 for(let y=0;y<64;y+=4){c.fillStyle=rnd()<.5?'rgba(255,255,255,0.05)':'rgba(0,0,0,0.05)';c.fillRect(0,y,64,1+rnd()*2)}
 for(let i=0;i<220;i++){c.fillStyle=rnd()<.5?'rgba(255,255,255,0.12)':'rgba(0,0,0,0.12)';c.fillRect((rnd()*64)|0,(rnd()*64)|0,1,1)}
 _paintTex[id]=cv;return cv;
}
function paintPattern(){
 if(!wallPaint)return null;
 if(!_paintPat[wallPaint]){const tex=paintTex(wallPaint);if(!tex)return null;_paintPat[wallPaint]=X.createPattern(tex,'repeat')}
 return _paintPat[wallPaint];
}
function paintEl(){let el=$('paintBtn');if(el)return el;el=document.createElement('div');el.id='paintBtn';el.style.cssText='position:absolute;width:44px;height:44px;background:transparent;border:none;display:none;z-index:3;cursor:pointer;pointer-events:auto';const cv=document.createElement('canvas');cv.width=64;cv.height=64;cv.style.cssText='width:100%;height:100%';const c=cv.getContext('2d');const R=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
 R(24,6,16,16,'#C46A4A');R(24,6,16,3,'#e08a68');R(24,18,16,4,'#a85438');
 R(22,22,20,8,'#9a9aa6');R(22,22,20,2,'#c8c8d0');R(22,28,20,2,'#5a5a62');
 R(28,30,8,28,'#8a5f30');R(28,30,3,28,'#a8763a');R(33,30,3,28,'#6b4423');
 R(48,42,6,8,'#C46A4A');R(50,38,2,4,'#C46A4A');
 el.appendChild(cv);const tip=document.createElement('span');tip.textContent='PINTAR PAREDES';tip.style.cssText='position:absolute;left:50%;top:-54px;transform:translateX(-50%);background:#efe0bd;color:#6b4423;border:2px solid #6b4423;font:700 11px Oswald,sans-serif;padding:2px 8px;border-radius:4px;display:none;white-space:nowrap';el.appendChild(tip);el.onmouseover=()=>{tip.style.display='block'};el.onmouseout=()=>{tip.style.display='none'};el.onclick=()=>{hideDismantle(); /* mi icono de pintar solo sale en modo construir o con X del mando junto a mi muro o baldosa: si se ve, se puede usar */if(paintBtnMode==='floor')openFloorPaintWin(floorPaintTile);else openPaintWin()};$('wrap').appendChild(el);return el}
let paintBtnMode='wall',floorPaintTile=97;
function showPaintBtn(tx,ty,mode,ft){const el=paintEl();paintBtnMode=mode||'wall';if(ft)floorPaintTile=ft;const _tip=el.querySelector('span');if(_tip)_tip.textContent=paintBtnMode==='floor'?'PINTAR BALDOSAS':'PINTAR PAREDES';const wr=$('wrap').getBoundingClientRect();const lx=(tx*T+16-camX)/VW*wr.width-22+50;el.style.left=Math.max(4,Math.min(wr.width-48,lx))+'px';el.style.top=iconRowTop(ty)+'px';el.style.display='block'}
function hidePaintBtn(){const el=$('paintBtn');if(el)el.style.display='none'}
function buildPaintGrid(){
 const g=$('paintGrid');if(!g||g.children.length)return;
 for(const p of PAINTS){
  const b=document.createElement('button');b.className='paint-swatch';b.dataset.paint=p.id;b.setAttribute('aria-label',p.name);
  const cv=document.createElement('canvas');cv.width=64;cv.height=64;
  const c=cv.getContext('2d');const tex=paintTex(p.id);if(tex)c.drawImage(tex,0,0);
  /* Mis vetas horizontales de madera sobre la muestra, sin nombre
     visible: el color se elige mirandolo, no leyendolo. */
  c.fillStyle='rgba(74,48,28,0.18)';for(const vy of [15,31,47])c.fillRect(3,vy,58,2);
  c.fillStyle='rgba(255,255,255,0.16)';for(const vy of [17,33,49])c.fillRect(3,vy,58,1);
  b.appendChild(cv);
  b.onclick=()=>{wallPaint=p.id;updatePaintSel()};
  g.appendChild(b);
 }
}
function updatePaintSel(){
 const g=$('paintGrid');if(!g)return;
 g.querySelectorAll('.paint-swatch').forEach(b=>b.classList.toggle('sel',b.dataset.paint===wallPaint));
}
function openPaintWin(){if(typeof hideGameTooltips==='function')hideGameTooltips();paintWinOpen=true;buildPaintGrid();const el=$('paintWin');if(el)el.hidden=false;updatePaintSel()}
function closePaintWin(){paintWinOpen=false;const el=$('paintWin');if(el)el.hidden=true}
try{$('paintClose').onclick=()=>closePaintWin()}catch(e){}
try{$('paintRemove').onclick=()=>{wallPaint=null;updatePaintSel()}}catch(e){}
const FLOOR_TILE={baldosaMadera:94,baldosaCemento:95,baldosaMarmol:96,baldosaCeramica:97};
let floorMode=null,floorLatch=false,floorRot=0,floorVar={},floorBase={},floorUnder={},floorLast='';
const FLOOR_ITEM={94:'baldosaMadera',95:'baldosaCemento',96:'baldosaMarmol',97:'baldosaCeramica'};
/* Pintar baldosas: global por material (94 madera, 95 cemento,
   96 mármol, 97 cerámica), 10 diseños en FLOOR_PAINTS (world.js). */
let floorPaint={94:0,95:0,96:0,97:0},floorPaintWinOpen=false,floorPaintCur=97,floorPaintPend=0;
const FLOOR_NAMES={94:'MADERA',95:'CEMENTO',96:'MÁRMOL',97:'CERÁMICA'};
function applyFloorPaint(t,idx){
 floorPaint[t]=Math.max(0,Math.min(9,idx|0));
 for(let y=0;y<MH;y++)for(let x=0;x<MW;x++)
  if(M[y][x]===t||floorUnder[x+','+y]===t)paintTile(x,y);
 updateFloorPaintSel();
}
function floorThumb(cv,t,idx){
 /* Miniatura exacta: se dibuja el tile real con drawFloorPiece
    cambiando mc y la variante un instante. */
 const c=cv.getContext('2d');c.imageSmoothingEnabled=false;
 const keepMc=mc,keepIdx=floorPaint[t];
 const tx=Math.floor(P.x/T),ty=Math.floor(P.y/T),k=tx+','+ty,keepVar=floorVar[k];
 floorPaint[t]=idx;floorVar[k]=0;
 try{
  mc=c;c.save();c.scale(cv.width/64,cv.height/64);c.translate(-tx*T,-ty*T);
  for(let j=0;j<2;j++)for(let i=0;i<2;i++)drawFloorPiece(tx+i,ty+j,t);
  c.restore();
 }catch(e){}
 mc=keepMc;floorPaint[t]=keepIdx;
 if(keepVar===undefined)delete floorVar[k];else floorVar[k]=keepVar;
}
function buildFloorPaintGrid(){
 const g=$('floorPaintGrid');if(!g)return;g.innerHTML='';
 FLOOR_PAINTS[floorPaintCur].forEach((def,i)=>{
  const b=document.createElement('button');b.className='paint-swatch';b.dataset.idx=i;
  const cv=document.createElement('canvas');cv.width=64;cv.height=64;
  floorThumb(cv,floorPaintCur,i);b.appendChild(cv);
  b.onclick=()=>{floorPaintPend=i;updateFloorPaintSel()}; /* solo elijo: se aplica al Confirmar */
  g.appendChild(b);
 });
}
function updateFloorPaintSel(){
 const g=$('floorPaintGrid');if(!g)return;
 g.querySelectorAll('.paint-swatch').forEach(b=>
  b.classList.toggle('sel',+b.dataset.idx===floorPaintPend));
}
function openFloorPaintWin(t){
 if(typeof hideGameTooltips==='function')hideGameTooltips();
 floorPaintCur=t;floorPaintPend=floorPaint[t]|0;floorPaintWinOpen=true;
 buildFloorPaintGrid();updateFloorPaintSel();
 const hb=$('hbTip');if(hb)hb.hidden=true;
 const el=$('floorPaintWin');if(el)el.hidden=false;
}
function closeFloorPaintWin(){floorPaintWinOpen=false;const el=$('floorPaintWin');if(el)el.hidden=true}
try{$('floorPaintClose').onclick=()=>closeFloorPaintWin()}catch(e){}
try{$('floorPaintReset').onclick=()=>{floorPaintPend=0;updateFloorPaintSel()};$('floorPaintConfirm').onclick=()=>{applyFloorPaint(floorPaintCur,floorPaintPend);closeFloorPaintWin()}}catch(e){}
try{$('floorPaintWin').addEventListener('mousedown',e=>{if(e.target.id==='floorPaintWin')closeFloorPaintWin()})}catch(e){}

function floorAt(tx,ty){const t=M[ty]&&M[ty][tx];if(t>=94&&t<=97)return t;return floorUnder[tx+','+ty]||0}
const FLOOR_RECTS=[[0,0,32,32],[0,0,10,32],[22,0,10,32],[0,0,32,10],[0,22,32,10]];
/* Baldosa bajo muro/puerta (solo pruebas):
   el muro (90, frontal o perfil) y la puerta (92 cerrada, 93 abierta)
   NO bloquean la baldosa: queda como capa de suelo bajo el objeto
   (floorUnder, ya dibujada por paintTileDraw bajo 90-93). La causa
   del fantasma rojo era que 90/92/93 estaban en esta lista negra. */
function floorOk(tx,ty){const t=M[ty]&&M[ty][tx];if(t===undefined||inCave)return false;if(_playerOnTile(tx,ty))return false;if(Math.hypot(tx-Math.floor(P.x/T),ty-Math.floor(P.y/T))>5)return false;if([19,37,39,40,43,82,83,84,85,86,87,88,89,101,102,103,104,105,106,107,108].includes(t)||(typeof TREE_TILES!=='undefined'&&TREE_TILES.includes(t)))return false;return _tileBuildSafe(tx,ty)}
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
/* Antorchas colocables en pared. Con la RANURA de la
   antorcha SELECCIONADA, clic en una pared FRONTAL libre de mi base
   (en cueva, en el tile de siempre) -> la antorcha se coloca
   DIRECTAMENTE ahí, fija, encendida, con
   su luz y su animación normal de brillo/llama, y se descuenta UNA del
   inventario. UN SOLO CLIC, sin icono previo, sin anillo, sin fantasma,
   sin segundo clic. Cada colocación hace push de un objeto NUEVO en
   placedTorches; jamás se mueve, reubica ni toca una antorcha ya puesta.
   Una por tile/columna: en la misma pared caben varias seguidas, una en
   cada tile a izquierda/derecha; en el mismo tile no (aviso corto 3,2 s).
   Clic derecho SOLO quita si cae JUSTO ENCIMA de la antorcha puesta
   (vuelve al inventario si hay hueco); en cualquier otro sitio NO quita
   ninguna puesta, pero sí cancela el modo antorcha. La E no coloca.
   En el suelo la colocación DIRECTA de siempre se conserva (no es pared
   y no quise quitarla): un clic la pone en el suelo, con su
   vista previa verde/roja del cursor, como siempre. Los avisos de
   "no se puede colocar" duran 3,2 s (TORCH_SIGN_MS). */
let torchMode=false,torchSlot=-1,torchLatch=false,placedTorches=[];
const TORCH_SIGN_MS=3200;
/* Manchas de sangre limpiables: muros con pared visible (rot 0) y baldosas. */
let bloodStains={wall:{},floor:{}};
function stainSplatter(tx,ty){const h=(tx*73+ty*149)%97;const pts=[[6,8,7,5],[16,14,9,6],[24,7,5,4],[10,20,6,4],[22,22,7,5],[4,15,4,3],[27,16,4,3]];return pts.filter((p,i)=>(h+i*13)%3!==0)}
function addBloodStainAt(z){if(inCave||gameMode!=='supervivencia')return;const tx=Math.floor(z.x/T),ty=Math.floor(z.y/T);if(Math.random()<.35){for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const x=tx+dx,y=ty+dy;if(M[y]&&M[y][x]===90&&!(wallRot[x+','+y])){bloodStains.wall[x+','+y]=1;paintTile(x,y);dx=9;dy=9}}}if(Math.random()<.4&&typeof floorAt==='function'&&floorAt(tx,ty)>0){bloodStains.floor[tx+','+ty]=1;paintTile(tx,ty)}}
function torchWallOk(tx,ty){const t=M[ty]&&M[ty][tx];if(t===undefined)return false;if(typeof inBunker!=='undefined'&&inBunker)return t===112;if(inCave)return t===83;if(t!==90)return false;return true}
/* Altura de la pared frontal de cueva: 1 = tile pegado al suelo, 2 =
   media, 3 = alta. La cara frontal siempre mide 3 tiles hacia el sur
   (distancia al suelo o a la escalera de abajo); 0 = no es frontal. */
function torchCaveFd(tx,ty){const fl=t=>t===82||t===84||t===85||t===86||t===87||t===88||t===89;for(let k=1;k<=3;k++){const bt=M[ty+k]&&M[ty+k][tx];if(fl(bt)||bt===99)return k}return 0}
/* ¿Es el TILE MÁS ALTO de la pared? En cueva solo vale la cara frontal,
   y la antorcha va UN TILE MÁS ABAJO que el tile de arriba: el tile de arriba de la cara (fd=3) se dibuja
   oscuro, casi negro, y se lee como techo, no como pared. Las antorchas
   precolocadas de la cueva van igual: ancladas en el tile de abajo y
   dibujadas en el del medio (fd=2, marrón). Así que el tile válido en
   cueva es el del medio (fd=2), cuyo tile de arriba sí es el tile más
   alto de la cara. En mi base (90) ya no pido el tile más alto: vale
   CUALQUIER pared frontal que yo haya construido, tenga o no otra
   pared delante o detrás simulando altura; las de perfil (rot 1/2/4)
   no valen porque no tienen cara frontal donde colgarla. El búnker
   (112) sigue como estaba: vale el tile que no tiene pared encima.
   Las laterales de cueva no valen: no tienen un "tile alto" visible,
   igual que las precolocadas. */
function torchCaveTopTile(tx,ty){const t=M[ty]&&M[ty][tx];if(t!==83)return false;const fd=torchCaveFd(tx,ty);if(!fd)return false;return !torchCaveFd(tx,ty-1)}
function torchTopTile(tx,ty){const t=M[ty]&&M[ty][tx];if(t===undefined)return false;if(typeof inBunker!=='undefined'&&inBunker)return t===112&&(M[ty-1]&&M[ty-1][tx])!==112;if(inCave){if(t!==83)return false;return torchCaveTopTile(tx,ty-1)}if(t!==90)return false;return _isFrontalWall(tx,ty)}
/* Migración 2026-12-11: las antorchas de pared de cueva guardadas antes
   del arreglo quedaron en el tile negro de arriba (fd=3); al entrar a la
   cueva se bajan un tile, a la pared marrón (fd=2). Solo se baja la que
   todavía está en el tile viejo, así que no se aplica dos veces. */
function migrateOldCaveTorches(){if(typeof placedTorches==='undefined'||!inCave||!curCave)return;for(const t of placedTorches){if(t.cave===curCave.idx&&(t.floor||1)===(curFloor||1)&&!t.ground&&torchCaveTopTile(t.tx,t.ty))t.ty+=1}}
/* CAUSA RAÍZ del aviso falso "Esa pared ya tiene una antorcha"
: la función torchColumnOccupied
   decidía la ocupación SOLO por la columna tx, sin mirar ty ni qué
   pared era. Una antorcha puesta (o precolocada) en una pared bloqueaba
   TODOS los tiles con ese mismo tx en TODA la cueva — otra pared, otra
   sala, otro piso — y en superficie bloqueaba hasta el muro de enfrente
   con el mismo tx. Reproducido en vivo: antorcha en (119,15) dejaba
   "ocupado" el tile (119,72), otra pared 57 tiles más abajo, sin
   antorcha visible; y 7 tiles válidos estaban bloqueados solo por una
   precolocada lejana en su misma tx (hasta ~59 tiles de distancia).
   ELIMINADA: la ocupación ahora es por TILE EXACTO (torchAt, abajo),
   que es suficiente y no sobra: en cueva solo vale el tile fd=2 de cada
   cara (torchTopTile), así que por cara solo cabe una; en mi base vale
   cualquier tile frontal libre, así que en un muro frontal caben
   varias, una por tile, sin pisarse; en el búnker solo vale el tile
   sin pared encima. La
   precolocada de cueva sigue bloqueando, pero solo por cercanía real
   (<20 px, en torchWallFree), no por columna. */
function torchCaveKey(){return inCave&&curCave?curCave.idx:-1}
/* La antorcha vale solo si está en la RANURA SELECCIONADA: tenerla en la otra mano no basta. */
function torchSelected(){return typeof sel!=='undefined'&&!!(hotbar[sel]&&hotbar[sel].id==='antorcha')}
/* ¿Ese TILE ya tiene algo? Solo el tile exacto: una antorcha puesta en
   ese mismo (tx,ty), una antorcha precolocada de la cueva a menos de
   20 px, o una luz fija del búnker en ese tile. NUNCA por columna: una
   antorcha en otra pared con el mismo tx no bloquea este tile (ver
   nota de la causa raíz arriba). Las manchas de sangre son calcomanías
   y no bloquean. */
function torchWallFree(tx,ty){
 if(!torchWallOk(tx,ty))return false;
 if(torchAt(tx,ty)>=0)return false;
 if(typeof curTorches!=='undefined'&&inCave)for(const tc of curTorches){if(Math.hypot(tc.x-(tx*T+16),tc.y-(ty*T+7))<20)return false}
 if(typeof inBunker!=='undefined'&&inBunker&&typeof bunkerLights!=='undefined')for(const L of bunkerLights){if(L[0]===tx&&L[1]===ty)return false}
 return true;
}
/* Clic en pared con la ranura de la antorcha seleccionada (vía teclado,
   sin modo antorcha): coloca la antorcha DIRECTAMENTE en ese muro, un
   solo clic (sin icono, sin anillo, sin
   segundo clic). Devuelve true si el clic quedó consumido (no disparar
   ni talar). En un muro que no es el tile más alto avisa por qué.
   torchWallLatch evita colocar varias con el botón mantenido: un clic,
   una antorcha; se suelta con el botón (lo resetea torchTick). */
let torchWallLatch=false;
function tryTorchWallClick(){
 if(st!=='play'||gameMode!=='supervivencia'||!md||_mouseOverUI||anyOverlayOpen())return false;
 if(torchWallLatch)return true;
 const[tx,ty]=buildTileAtMouse();
 const ptx=Math.floor(P.x/T),pty=Math.floor(P.y/T);
 if(!torchSelected()||torchMode)return false;
 if(Math.hypot(tx-ptx,ty-pty)>5)return false;
 if(torchWallOk(tx,ty)&&!torchTopTile(tx,ty)){showSign(!inCave&&!(typeof inBunker!=='undefined'&&inBunker)?'Solo en paredes frontales, no de perfil':'Solo en el tile más alto de la pared',P.x,P.y-44,TORCH_SIGN_MS);torchWallLatch=true;return true}
 if(torchWallOk(tx,ty)&&torchTopTile(tx,ty)&&!torchWallFree(tx,ty)){showSign('Esa pared ya tiene una antorcha',P.x,P.y-44,TORCH_SIGN_MS);torchWallLatch=true;return true}
 if(!torchWallFree(tx,ty))return false;
 torchWallLatch=true;return placeTorchDirect(tx,ty);
}
/* Colocación DIRECTA en pared:
   un solo clic pone la antorcha fija, encendida, con luz y animación
   normal, y descuenta UNA del inventario. Sin icono, sin anillo, sin
   segundo clic. Invariante: solo hace push de un objeto NUEVO; jamás
   mueve, reubica ni toca una antorcha ya puesta. Una vez puesta, solo
   se quita con clic derecho JUSTO ENCIMA (vuelve al inventario) o cae
   si su muro se destruye. Devuelve true si quedó puesta, false si no. */
function placeTorchDirect(tx,ty){
 if(!torchSelected()){showSign('Necesitas la antorcha seleccionada',P.x,P.y-44,TORCH_SIGN_MS);return false}
 if(!torchTopTile(tx,ty)){showSign(!inCave&&!(typeof inBunker!=='undefined'&&inBunker)?'Solo en paredes frontales, no de perfil':'Solo en el tile más alto de la pared',P.x,P.y-44,TORCH_SIGN_MS);return false}
 if(!torchWallFree(tx,ty)){showSign('Esa pared ya tiene una antorcha',P.x,P.y-44,TORCH_SIGN_MS);return false}
 placedTorches.push({tx,ty,cave:torchCaveKey(),floor:inCave?(curFloor||1):1,ground:false,born:Date.now(),lit:torchIsLit()});
 invRemove('antorcha',1);P.torchLit=0;if(invCount('antorcha')<=0)torchMode=false;
 sPickup();P.useT=.3;P.useKind='pick';return true;
}
/* La E NO coloca antorchas en pared:
   solo el clic directo en el muro. E sigue sirviendo para el resto de
   interacciones (tryInteract). No hay icono que confirmar ni cancelar. */
function torchGroundOk(tx,ty){const t=M[ty]&&M[ty][tx];if(t===undefined||t===92||t===93)return false;if(_playerOnTile(tx,ty))return false;if([19,37,38,39,40,43].includes(t))return false;if(typeof waterPx==='function'&&waterPx(tx*T+16,ty*T+16))return false;if(typeof bedAt==='function'&&bedAt(tx,ty)>=0)return false;if(typeof workbenchAt==='function'&&workbenchAt(tx,ty)>=0)return false;if(typeof cocinaAt==='function'&&cocinaAt(tx,ty)>=0)return false;return (WALK_T.includes(t)&&![80,88,89].includes(t))||(typeof floorAt==='function'&&floorAt(tx,ty)>0)}
function torchAt(tx,ty){return placedTorches.findIndex(t=>t.tx===tx&&t.ty===ty&&caveObjHere(t))}
/* Caída de la antorcha al destruirse su muro: sale disparada en dirección
   contraria al zombi (arriba: 2 tiles abajo; lado: 1 tile al otro lado;
   zombi abajo: no cambia de tile), gira su dirección y se apaga. */
function startTorchFall(t,z){if(!t||t.fall||t.lit===false)return;let dx=0,dy=0;if(z){const ztx=Math.floor(z.x/T),zty=Math.floor(z.y/T);if(zty<t.ty)dy=2;else if(ztx<t.tx)dx=1;else if(ztx>t.tx)dx=-1}else dy=2;let nx=t.tx+dx,ny=t.ty+dy;const ok=(x,y)=>x>=0&&y>=0&&x<MW&&y<MH&&M[y]&&M[y][x]!==92&&M[y][x]!==93&&![19,37,39,43].includes(M[y][x]);if(!ok(nx,ny)){nx=t.tx+Math.sign(dx);ny=t.ty+Math.sign(dy);if(!ok(nx,ny)){nx=t.tx;ny=t.ty}}t.fall={t0:Date.now(),fx:t.tx,fy:t.ty,tx:nx,ty:ny};t.ground=true}
function torchFallTick(){const now=Date.now();for(const t of placedTorches){if(!t.fall)continue;if(now-t.fall.t0>=220){t.tx=t.fall.tx;t.ty=t.fall.ty;t.dir=t.dir?0:1;t.lit=false;delete t.fall}}}
function torchTick(){if(!md)torchWallLatch=false;torchFallTick();if(st==='play'&&gameMode==='supervivencia'&&!inCave)for(const t of placedTorches)if(t.cave===-1&&!t.ground&&!t.fall&&M[t.ty]&&M[t.ty][t.tx]!==90){let nz=null,nd=1e9;for(const z of Z){const d=Math.hypot(z.x-(t.tx*T+16),z.y-(t.ty*T+16));if(d<nd){nd=d;nz=z}}startTorchFall(t,nd<160?nz:null)}if(st!=='play'||gameMode!=='supervivencia'){torchMode=false;return}if(!torchMode)return;const slot=hotbar[torchSlot];if(!slot||slot.id!=='antorcha'){torchMode=false;return}if(!md){torchLatch=false;return}if(torchLatch||_mouseOverUI)return;torchLatch=true;if(typeof placeShootLock!=='undefined')placeShootLock=true;if(typeof campfireClickPreempt==='function'&&campfireClickPreempt())return;const[tx,ty]=buildTileAtMouse();const near=Math.hypot(tx-Math.floor(P.x/T),ty-Math.floor(P.y/T))<=5;const wall=torchWallOk(tx,ty);
 /* Pared: colocación DIRECTA con un solo clic (sin icono, sin anillo, sin segundo clic). En mi base
    cualquier pared frontal libre; de perfil avisa. Suelo: colocación directa como siempre
    (no es pared; se conserva). */
 if(wall&&near){placeTorchDirect(tx,ty);return}
 if((!wall&&!torchGroundOk(tx,ty))||!near||torchAt(tx,ty)>=0){showSign('Colócala en una pared o en el suelo',P.x,P.y-44,TORCH_SIGN_MS);return}
 placedTorches.push({tx,ty,cave:inCave&&curCave?curCave.idx:-1,floor:inCave?(curFloor||1):1,ground:true,born:Date.now(),lit:torchIsLit()});invRemove('antorcha',1);P.torchLit=0;if(invCount('antorcha')<=0)torchMode=false;sPickup();P.useT=.3;P.useKind='pick'}
/* Trapo: pegado al cursor sin verde/rojo; clic derecho sobre sangre
   muestra el icono REMOVER SANGRE; al limpiarla suena 4 s y gasta un uso. */
let trapoMode=false,cleanTarget=null,cleanBusy=false;
function trapoSlot(){const hs=hotbar[sel];if(hs&&hs.id==='trapo'&&typeof hs.invIdx==='number'&&inv[hs.invIdx]&&inv[hs.invIdx].id==='trapo')return inv[hs.invIdx];return inv.find(s=>s&&s.id==='trapo')}
function stainAt(tx,ty){if(bloodStains.wall[tx+','+ty])return'wall';if(bloodStains.floor[tx+','+ty])return'floor';return null}
function cleanableAt(tx,ty){if(stainAt(tx,ty))return true;for(const d of decals)if(d.x>=tx*T&&d.x<(tx+1)*T&&d.y>=ty*T&&d.y<(ty+1)*T)return true;for(const l of Limbs)if(l.x>=tx*T&&l.x<(tx+1)*T&&l.y>=ty*T&&l.y<(ty+1)*T)return true;return false}
function cleanEl(){let el=$('cleanBtn');if(el)return el;el=document.createElement('div');el.id='cleanBtn';el.style.cssText='position:absolute;width:44px;height:44px;background:transparent;border:none;display:none;z-index:3;cursor:pointer;pointer-events:auto';const cv=document.createElement('canvas');cv.width=64;cv.height=64;cv.style.cssText='width:100%;height:100%';const c=cv.getContext('2d');const R=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};R(4,20,56,32,'#e8e4da');R(4,20,56,6,'#f7f4ec');R(4,46,56,6,'#c9c4b8');R(14,30,14,6,'#d8d2c4');R(36,36,14,6,'#d8d2c4');el.appendChild(cv);const tip=document.createElement('span');tip.textContent='REMOVER SANGRE';tip.style.cssText='position:absolute;left:50%;top:-26px;transform:translateX(-50%);background:#efe0bd;color:#6b4423;border:2px solid #6b4423;font:700 11px Oswald,sans-serif;padding:2px 8px;border-radius:4px;display:none;white-space:nowrap';el.appendChild(tip);el.onmouseover=()=>{tip.style.display='block'};el.onmouseout=()=>{tip.style.display='none'};el.onclick=()=>{if(!cleanTarget||cleanBusy)return;const[tx,ty]=cleanTarget;const kind=stainAt(tx,ty)||'floor';const slot=trapoSlot();if(!slot)return;cleanBusy=true;el.style.display='none';playAU('limpiarSangre');P.useT=4;P.useKind='pick';setTimeout(()=>{delete bloodStains[kind][tx+','+ty];for(let i=decals.length-1;i>=0;i--){const d=decals[i];if(d.x>=tx*T&&d.x<(tx+1)*T&&d.y>=ty*T&&d.y<(ty+1)*T)decals.splice(i,1)}for(let i=Limbs.length-1;i>=0;i--){const l=Limbs[i];if(l.x>=tx*T&&l.x<(tx+1)*T&&l.y>=ty*T&&l.y<(ty+1)*T)Limbs.splice(i,1)}paintTile(tx,ty);slot.u=(slot.u===undefined?3:slot.u)-1;if(slot.u<=0){/* trapo apilado: el gastado pasa a sucio y sigue el siguiente de la pila */if(slot.n>1){slot.n--;slot.u=3;invAdd('trapo_sucio',1);showSign('Un trapo se ensució, quedan '+slot.n+' limpios',P.x,P.y-44)}else{slot.id='trapo_sucio';delete slot.u;const hs=hotbar[sel];if(hs&&hs.id==='trapo'){hs.id='trapo_sucio';delete hs.u}trapoMode=false;showSign('Trapo sucio, debes lavarlo',P.x,P.y-44)}}cleanBusy=false;cleanTarget=null;syncInv()},4000)};$('wrap').appendChild(el);return el}
function updateCleanPos(){if(!cleanTarget)return;const el=$('cleanBtn');if(!el)return;const wr=$('wrap').getBoundingClientRect();el.style.left=((cleanTarget[0]*T+16-camX)/VW*wr.width-22)+'px';el.style.top=iconRowTop(cleanTarget[1])+'px'}
function trapoShowClean(){if(!trapoMode||cleanBusy)return false;const[tx,ty]=buildTileAtMouse();let best=null,bd=9;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const x=tx+dx,y=ty+dy;if(!cleanableAt(x,y))continue;const d=Math.hypot(x-Math.floor(P.x/T),y-Math.floor(P.y/T));if(d<=3.5&&d<bd){bd=d;best=[x,y]}}if(!best)return false;cleanTarget=best;const el=cleanEl();el.style.display='block';updateCleanPos();return true}
function trapoRightClick(){return trapoShowClean()}
function hideClean(){cleanTarget=null;const el=$('cleanBtn');if(el)el.style.display='none'}

/* Mesa de trabajo básica colocable: ocupa 2 tiles de ancho x 1 de fondo,
   sprite cenital que elegí (madera clara, martillo, sierra y
   clavos). Junto a ella, E o clic abre su ventana propia de fabricación.
   La mesa NO guarda la partida: guardar sigue siendo solo de la cama. */
let mesaMode=false,mesaSlot=-1,mesaLatch=false,mesaRot=0,placedWorkbenches=[];
let workbenchWinOpen=false,wbSelRecipe=-1,wbClickGuardUntil=0,_wbOpenTimer=null;
const _mesaImg=(typeof Image!=='undefined')?(()=>{const im=new Image();im.src='data:image/webp;base64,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';return im})():null;
function workbenchAt(tx,ty){return placedWorkbenches.findIndex(w=>mesaTiles(w.tx,w.ty,w.rot||0).some(([x,y])=>x===tx&&y===ty))} /* ojo: y===ty, con y===y la columna de mi mesa bloqueaba infinita hacia arriba y abajo sin verse nada */
function mesaTiles(tx,ty,rot){return rot?[[tx,ty],[tx,ty+1]]:[[tx,ty],[tx+1,ty]]} /* mi mesa gira: horizontal 2x1 o vertical 1x2 */
/* Saneo mis mesas al cargar: normalizo coordenadas y rotacion y quito
   mesas apiladas o solapadas de guardados viejos. Una mesa tapada por
   otra no se veia pero su huella seguia bloqueando en columna bajo la
   mesa visible; con esto la colision es solo la huella real 2x1 o 1x2
   de cada mesa que se ve, nada invisible. */
function saneWorkbenches(list){const out=[],ocupado=new Set();for(const w of (list||[])){if(!w||typeof w.tx!=='number'||typeof w.ty!=='number')continue;const tx=Math.floor(w.tx),ty=Math.floor(w.ty),rot=w.rot?1:0;const tiles=mesaTiles(tx,ty,rot);if(tiles.some(([x,y])=>x<0||y<0||(typeof MW!=='undefined'&&x>=MW)||(typeof MH!=='undefined'&&y>=MH)||ocupado.has(x+','+y)))continue;tiles.forEach(([x,y])=>ocupado.add(x+','+y));out.push(w.kind==='yunque'?{tx,ty,rot,kind:'yunque'}:{tx,ty,rot})}return out}
function mesaOk(tx,ty,rot){if(inCave||gameMode!=='supervivencia')return false;const ptx=Math.floor(P.x/T),pty=Math.floor(P.y/T);if(Math.hypot(tx+(rot?0:.5)-ptx,ty+(rot?.5:0)-pty)>5)return false;return mesaTiles(tx,ty,rot||0).every(([x,y])=>!(x===ptx&&y===pty)&&bedTileOk(x,y))}
function mesaTick(){if(st!=='play'||gameMode!=='supervivencia'||inCave){mesaMode=false;return}if(!mesaMode)return;const slot=hotbar[mesaSlot];if(!slot||(slot.id!=='mesaTrabajo'&&slot.id!=='yunque')){mesaMode=false;return}if(!md){mesaLatch=false;return}if(mesaLatch||_mouseOverUI)return;mesaLatch=true;placeShootLock=true;if(typeof campfireClickPreempt==='function'&&campfireClickPreempt())return;const[tx,ty]=buildTileAtMouse();if(!mesaOk(tx,ty,mesaRot)){showSign('No puedes colocarla ahí',P.x,P.y-44);return}placedWorkbenches.push(slot.id==='yunque'?{tx,ty,rot:mesaRot,kind:'yunque'}:{tx,ty,rot:mesaRot});wbClickGuardUntil=Date.now()+500;invRemove(slot.id,1);if(invCount(slot.id)<=0)mesaMode=false;sPickup();P.useT=.3;P.useKind='pick'}
function drawWorkbenchAt(tx,ty,cx,cy,alpha,rot,kind){const x=Math.round(tx*T-cx),y=Math.round(ty*T-cy);const w=rot?32:64,h=rot?64:32;X.save();X.globalAlpha=alpha;X.fillStyle='rgba(0,0,0,.28)';X.beginPath();X.ellipse(x+w/2,y+h-3,rot?15:30,5,0,0,6.3);X.fill();if(alpha>=1&&st==='play'&&typeof hoverRing==='function'&&((typeof mx!=='undefined'&&mx>=x&&mx<x+w&&my>=y-13&&my<y+h)||(typeof nearPlayer==='function'&&nearPlayer(tx*T+w/2,ty*T+h/2,2.6*T))))hoverRing(x+w/2,y+h-3,rot?18:34,8);
 /* Vertical: giro mi mismo sprite 90 grados sobre su huella 1x2. */
 X.translate(x+w/2,y+h/2);if(rot)X.rotate(Math.PI/2);
 if(kind==='yunque'&&typeof dibujarYunqueSprite==='function'){dibujarYunqueSprite(X)}else if(spr55Ready('mesa')){X.imageSmoothingEnabled=false;X.drawImage(SPR55.mesa,-30,rot?-24:-32,60,47)}else if(_mesaImg&&_mesaImg.complete&&_mesaImg.naturalWidth){X.imageSmoothingEnabled=false;X.drawImage(_mesaImg,-32,rot?-23:-29,64,45)}else{X.fillStyle='#e8cf9e';X.fillRect(-30,-24,60,34);X.fillStyle='#c49a5a';X.fillRect(-30,4,60,6);X.fillStyle='#5a5a62';X.fillRect(-20,-14,14,6);X.fillStyle='#b8b8c0';X.fillRect(2,-20,6,20)}
 X.restore()}
function nearWorkbench(){const ptx=Math.floor(P.x/T),pty=Math.floor(P.y/T);return placedWorkbenches.some(w=>mesaTiles(w.tx,w.ty,w.rot||0).some(([x,y])=>Math.max(Math.abs(x-ptx),Math.abs(y-pty))<=1))}
function tryWorkbenchInteract(chosen){if(st!=='play'||gameMode!=='supervivencia'||inCave||moveObj||workbenchWinOpen)return false;if(!chosen&&!nearWorkbench())return false;const _o=chosen||placedWorkbenches.find(w=>mesaTiles(w.tx,w.ty,w.rot||0).some(([x,y])=>Math.max(Math.abs(x-Math.floor(P.x/T)),Math.abs(y-Math.floor(P.y/T)))<=1));if(_o&&_o.kind==='yunque')openYunqueWin();else openWorkbenchWin();return true}
function showWorkbenchReq(r,rowEl){wbSelRecipe=RECIPES.indexOf(r);const list=$('wbList');if(list)list.querySelectorAll('.craft-row').forEach(row=>row.classList.toggle('sel',+row.dataset.recipe===wbSelRecipe));if(rowEl&&typeof showCraftTip==='function')showCraftTip(r,rowEl)}
function renderWorkbench(){const win=$('workbenchWin');if(!win||win.hidden)return;const lvl=$('wbLvl');if(lvl)lvl.textContent=''; /* nivel dormido: sin texto */const list=$('wbList');if(!list)return;list.innerHTML=craftRowsHTML('mesa');bindCraftRows(list,renderWorkbench,showWorkbenchReq);if(typeof hideCraftTip==='function')hideCraftTip()}
function openWorkbenchWin(){if(typeof hideGameTooltips==='function')hideGameTooltips();workbenchWinOpen=true;const win=$('workbenchWin');if(win)win.hidden=true;
 /* Primero el sonido de martillo (0,900 s) y luego la ventana
, como caja/cofre. */
 playAU('mesaMartillo');P.useT=.45;P.useKind='pick';
 clearTimeout(_wbOpenTimer);
 _wbOpenTimer=setTimeout(()=>{if(!workbenchWinOpen)return;if(win)win.hidden=false;renderWorkbench()},700)}
function closeWorkbenchWin(){clearTimeout(_wbOpenTimer);if(typeof _yunqueTimer!=='undefined')clearTimeout(_yunqueTimer);const _yw=$('yunqueWin');if(_yw)_yw.hidden=true;if(typeof hideCraftTip==='function')hideCraftTip();workbenchWinOpen=false;const win=$('workbenchWin');if(win)win.hidden=true;$('wrap').focus()}
try{$('wbClose').onclick=()=>closeWorkbenchWin()}catch(e){}
try{
 document.addEventListener('keydown',e=>{
  if(!workbenchWinOpen)return;
  if(e.code==='Escape'){
   e.preventDefault();e.stopPropagation();closeWorkbenchWin();return;
  }
  /* Con mi ventana de mesa abierta no abro ninguna otra: ni
     inventario con I, ni personaje/fabricacion, ni mapa, ni
     pausa, ni DIOS, igual que con mi barril y mi armario. */
  const bloqueadas=['KeyK','KeyL','Enter'];
  if(typeof BIND!=='undefined')bloqueadas.push(BIND.inventory,BIND.map,BIND.pause,BIND.god,BIND.clock,BIND.action);
  if(bloqueadas.includes(e.code)){e.preventDefault();e.stopPropagation()}
 },true);
 /* Tampoco con clic en los botones del HUD de fuera de mi ventana. */
 const _bloqueaClicMesa=e=>{
  if(!workbenchWinOpen)return;
  const t=e.target;
  if(t&&t.closest&&t.closest('#workbenchWin,#yunqueWin'))return; /* mi yunque comparte el bloqueo de la mesa */
  if(t&&t.closest&&t.closest('button,#mapBtn,#gearBtn,#constructBtn,#godBar,#hotbar')){
   e.preventDefault();e.stopPropagation();
  }
 };
 document.addEventListener('mousedown',_bloqueaClicMesa,true);
 document.addEventListener('click',_bloqueaClicMesa,true);
}catch(e){}

/* ---------- HORNO DE PIEDRA (2026-12-13): SOLO fundir minerales.
   No cocina comida (eso será fogata/caldero más adelante).
   Receta: piedra x8 + carbón x2 (temprano, tras las primeras minas).
   Ocupa 2 tiles como la mesa, fantasma verde/rojo, E junto a él abre
   la ventana de fundir. Barras: menas por barra y segundos por barra
   según valor/resistencia del mineral. */
/* Carbón por barra: cobre 4 y luego +1 cada dos
   minerales en el orden del código: hierro 5, plata 5, acero 6,
   oro 6, cristal 7, obsidiana 7. Pasar la mena NO funde sola: hay
   que pulsar el botón «Fundir mineral» (f.smelting) cumpliendo el
   carbón; el carbón se consume al completarse cada barra.
   Segunda ranura de carbón debajo de la mena:
   minerales y carbón salen en el mini inventario de la derecha y se
   pasan con clic a sus ranuras; el requisito y el botón Fundir
   cuentan el carbón DE LA RANURA (f.fuel), y de ahí se consume. */
const SMELT={menaCobre:{out:'barraCobre',need:3,secs:5,coal:4},menaHierro:{out:'barraHierro',need:3,secs:7,coal:5},menaPlata:{out:'barraPlata',need:4,secs:9,coal:5},menaAcero:{out:'barraAcero',need:4,secs:11,coal:6},menaOro:{out:'barraOro',need:5,secs:13,coal:6},cristalCuarzo:{out:'barraCristal',need:5,secs:15,coal:7},obsidiana:{out:'barraObsidiana',need:6,secs:15,coal:7}};
let hornoMode=false,hornoSlot=-1,hornoLatch=false,placedFurnaces=[];
function furnaceFuelN(f){return f&&f.fuel&&f.fuel.id==='carbon'?Math.max(0,f.fuel.n|0):0}
let furnaceWinOpen=false,furnaceCur=null,_furnaceHpSeen=null,_furnaceLastT=0,_furnaceOpenTimer=null;
function furnaceAt(tx,ty){return placedFurnaces.findIndex(f=>f.ty===ty&&(f.tx===tx||f.tx+1===tx))}
function hornoTick(){if(st!=='play'||gameMode!=='supervivencia'||inCave){hornoMode=false;return}if(!hornoMode)return;const slot=hotbar[hornoSlot];if(!slot||slot.id!=='hornoPiedra'){hornoMode=false;return}if(!md){hornoLatch=false;return}if(hornoLatch||_mouseOverUI)return;hornoLatch=true;placeShootLock=true;if(typeof campfireClickPreempt==='function'&&campfireClickPreempt())return;const[tx,ty]=buildTileAtMouse();if(!mesaOk(tx,ty)){showSign('No puedes colocarlo ahí',P.x,P.y-44);return}placedFurnaces.push({tx,ty,input:null,fuel:null,output:null,prog:0,smelting:false});invRemove('hornoPiedra',1);if(invCount('hornoPiedra')<=0)hornoMode=false;sPickup();P.useT=.3;P.useKind='pick'}
function drawFurnaceAt(tx,ty,cx,cy,alpha,f){const x=Math.round(tx*T-cx),y=Math.round(ty*T-cy);X.save();X.globalAlpha=alpha;X.fillStyle='rgba(0,0,0,.28)';X.beginPath();X.ellipse(x+32,y+30,26,5,0,0,6.3);X.fill();
 X.translate(x+32,0);X.scale(.88,1);X.translate(-(x+32),0); /* un poquito más angosto (2026-12-14): 64 -> ~56 px, sigue ocupando 2 tiles */
 if(alpha>=1&&st==='play'&&typeof hoverRing==='function'&&((typeof mx!=='undefined'&&mx>=x&&mx<x+64&&my>=y-16&&my<y+32)||(typeof nearPlayer==='function'&&nearPlayer(tx*T+32,ty*T+16,2.6*T))))hoverRing(x+32,y+30,34,8);
 const R2=(a,b,w,h,c)=>{X.fillStyle=c;X.fillRect(x+a,y+b,w,h)};
 const _hSpr=drawSpr55Box(X,'horno',x+3,y-18,58,50);
 if(!_hSpr){R2(2,2,60,28,'#6e6558');R2(2,2,60,4,'#948a7a');R2(4,8,16,9,'#8a8174');R2(44,8,16,9,'#7a7163');R2(4,20,14,9,'#7a7163');R2(46,20,14,9,'#8a8174');R2(2,28,60,3,'#4a4238');
 R2(48,-14,9,17,'#5d564c');R2(48,-14,9,3,'#8a8174');R2(50,-11,3,12,'#7a7163');}
 const lit=f&&f.smelting&&f.input&&SMELT[f.input.id]&&f.input.n>=SMELT[f.input.id].need&&furnaceFuelN(f)>=SMELT[f.input.id].coal;
 if(_hSpr){if(!(f&&f.smelting)){R2(25,14,14,13,'#241105');R2(28,22,8,5,'#3a2a18')}}else{R2(22,10,20,20,'#241105');R2(22,10,20,3,'#17100a')}
 if(lit){const fl=Math.sin(Date.now()/90+tx)*2;R2(26,18+fl*.3,12,12,'#e8742c');R2(29,21,7,9,'#ff9a3a');R2(31,24,4,6,'#ffd166')}
 else{R2(26,22,12,8,'#3a2a18');R2(28,25,8,3,'#5a3a1a')}
 if(f&&f.input&&SMELT[f.input.id]){const sm=SMELT[f.input.id];const pc=Math.min(1,(f.prog||0)/sm.secs);R2(12,-6,40,5,'rgba(26,13,5,.75)');R2(13,-5,38*pc,3,'#57c84a')}
 X.restore()}
function nearFurnace(){const ptx=Math.floor(P.x/T),pty=Math.floor(P.y/T);return placedFurnaces.find(f=>mesaTiles(f.tx,f.ty).some(([x,y])=>Math.max(Math.abs(x-ptx),Math.abs(y-pty))<=1))||null}
function tryFurnaceInteract(chosen){if(st!=='play'||gameMode!=='supervivencia'||inCave||moveObj||furnaceWinOpen)return false;const f=chosen||nearFurnace();if(!f)return false;openFurnaceWin(f);return true}
function furnaceTip(msg){const t=$('furnaceTip');if(!t)return;t.textContent=msg;t.hidden=false;clearTimeout(t._h);t._h=setTimeout(()=>t.hidden=true,2600)}
function renderFurnace(){const win=$('furnaceWin');if(!win||win.hidden||!furnaceCur)return;const f=furnaceCur;
 /* Mini inventario pegado a la derecha: ahí salen
    los minerales y el carbón que tenga, ya no arriba de la fundición. */
 const ores=$('furnaceOres');if(ores){ores.innerHTML='';for(const id of[...Object.keys(SMELT),'carbon']){const n=invCount(id);if(n<=0)continue;const d=document.createElement('div');d.className='furnace-slot'+(id==='carbon'?' coal':'');d.dataset.item=id;d.innerHTML='<canvas width="64" height="40"></canvas><span>x'+n+'</span>';drawShopIcon(d.querySelector('canvas'),id);d.onclick=()=>id==='carbon'?furnaceLoadFuel():furnaceLoad(id);d.onmouseenter=()=>furnaceItemTipShow(id,invCount(id),d);d.onmouseleave=furnaceItemTipHide;ores.appendChild(d)}
  if(!ores.children.length)ores.innerHTML='<div class="furnace-empty">Sin minerales</div>';
  else while(ores.children.length<8){const e=document.createElement('div');e.className='furnace-slot empty';ores.appendChild(e)}}
 const setSlot=(elId,item)=>{const el=$(elId);if(!el)return;el.innerHTML=item?'<canvas width="64" height="40"></canvas><span>x'+item.n+'</span>':'<span class="furnace-empty">—</span>';if(item)drawShopIcon(el.querySelector('canvas'),item.id)};
 setSlot('furnaceIn',f.input);setSlot('furnaceFuel',f.fuel);setSlot('furnaceOut',f.output);
 const _fi=$('furnaceIn'),_ff=$('furnaceFuel'),_fo=$('furnaceOut');
 if(_fi){_fi.onmouseenter=()=>{if(f.input)furnaceItemTipShow(f.input.id,f.input.n,_fi)};_fi.onmouseleave=furnaceItemTipHide}
 if(_ff){_ff.onmouseenter=()=>{if(f.fuel)furnaceItemTipShow(f.fuel.id,f.fuel.n,_ff)};_ff.onmouseleave=furnaceItemTipHide}
 if(_fo){_fo.onmouseenter=()=>{if(f.output)furnaceItemTipShow(f.output.id,f.output.n,_fo)};_fo.onmouseleave=furnaceItemTipHide}
 const sm=f.input?SMELT[f.input.id]:null;const pc=sm?Math.min(1,(f.prog||0)/sm.secs):0;
 const bar=$('furnaceBarFill');if(bar)bar.style.width=(pc*100)+'%';
 /* El requisito solo sale con la mena ya puesta en el horno, debajo de
    las ranuras y en letra pequeña, con el icono del carbón y cuánto
    falta. Sin mena no hay texto largo. */
 const req=$('furnaceReq');
 if(req){if(sm){const have=furnaceFuelN(f),miss=Math.max(0,sm.coal-have),missOre=Math.max(0,sm.need-f.input.n);
   req.hidden=false;
   req.innerHTML='<span>Requiere '+hbItem(f.input.id).n+' x'+sm.need+' +</span><canvas width="64" height="40"></canvas><span>Carbón x'+sm.coal+' · en la ranura tienes '+have+(miss?' · <b class="furnace-miss">faltan '+miss+'</b>':'')+(missOre?' · <b class="furnace-miss">faltan '+missOre+' menas</b>':'')+((f.output&&f.output.id!==sm.out)?' · <b class="furnace-miss">salida ocupada</b>':'')+'</span>';
   drawShopIcon(req.querySelector('canvas'),'carbon');
  }else{req.hidden=true;req.innerHTML=''}}
 const info=$('furnaceInfo');if(info){const txt=(sm&&(f.smelting||f.prog>0))?('Fundiendo · '+Math.round(pc*100)+'% · faltan '+Math.max(0,sm.secs-(f.prog||0)).toFixed(1)+' s'):'';info.textContent=txt;info.hidden=!txt}
 const cb=$('furnaceCancel');if(cb)cb.disabled=!f.smelting;
 const sb=$('furnaceSmelt');if(sb){const puede=!!(sm&&!f.smelting&&f.input.n>=sm.need&&furnaceFuelN(f)>=sm.coal&&!(f.output&&f.output.id!==sm.out));
  sb.disabled=!puede;sb.textContent=f.smelting?'Fundiendo…':'Fundir'}}
/* Selector de cantidad del horno: clicar carbón,
   mena o barra con 2+ ya no pasa la pila entera; primero sale este
   cartel, mismo estilo pergamino/dorado del selector DIVIDIR, con
   − / +, MITAD y TODO. Con 1 pasa directo sin cartel. Cancelar no
   toca nada. */
let _furnaceQtyCtx=null;
function furnaceQtyPopEl(){let p=$('furnaceQtyPop');if(p)return p;
 p=document.createElement('div');p.id='furnaceQtyPop';p.hidden=true;
 p.innerHTML='<div id="furnaceQtyName"></div><div class="split-row">'+
  '<button id="furnaceQtyMinus">−</button><span id="furnaceQtyN">1</span>'+
  '<button id="furnaceQtyPlus">+</button><button id="furnaceQtyHalf">MITAD</button>'+
  '<button id="furnaceQtyAll">TODO</button></div>'+
  '<div class="split-row"><button id="furnaceQtyOk">PASAR</button>'+
  '<button id="furnaceQtyCancel">CANCELAR</button></div>';
 $('wrap').appendChild(p);
 const qty=()=>+($('furnaceQtyN').textContent)||1;
 const setQ=v=>{if(!_furnaceQtyCtx)return;
  $('furnaceQtyN').textContent=Math.max(1,Math.min(_furnaceQtyCtx.max,v|0))};
 $('furnaceQtyMinus').onclick=()=>setQ(qty()-1);
 $('furnaceQtyPlus').onclick=()=>setQ(qty()+1);
 $('furnaceQtyHalf').onclick=()=>{if(_furnaceQtyCtx)setQ(Math.floor(_furnaceQtyCtx.max/2))};
 $('furnaceQtyAll').onclick=()=>{if(_furnaceQtyCtx)setQ(_furnaceQtyCtx.max)};
 $('furnaceQtyCancel').onclick=()=>hideFurnaceQty();
 $('furnaceQtyOk').onclick=()=>{const c=_furnaceQtyCtx;if(!c)return;
  const q=Math.max(1,Math.min(c.max,qty()));hideFurnaceQty();c.onOk(q)};
 return p}
function hideFurnaceQty(){_furnaceQtyCtx=null;const p=$('furnaceQtyPop');if(p)p.hidden=true}
function openFurnaceQty(id,max,onOk){furnaceItemTipHide();
 _furnaceQtyCtx={max:max,onOk:onOk};
 const p=furnaceQtyPopEl();const r=$('wrap').getBoundingClientRect();
 $('furnaceQtyName').textContent='Pasar '+(hbItem(id)||{n:id}).n+' ×'+max;
 $('furnaceQtyN').textContent='1';
 p.hidden=false;
 p.style.left=Math.max(4,(r.width-p.offsetWidth)/2)+'px';
 p.style.top=Math.max(4,(r.height-p.offsetHeight)/2)+'px'}
function furnaceLoad(id){const f=furnaceCur;if(!f)return;furnaceItemTipHide();const sm=SMELT[id];
 if(f.output&&f.output.id!==sm.out){furnaceTip('Debes mover a tu inventario el mineral producido');return}
 if(f.input&&f.input.id!==id){furnaceTip('Ya hay otra mena en el horno');return}
 const n=invCount(id);if(n<=0)return;
 const pasa=q=>{q=Math.min(q,invCount(id));if(q<=0)return;invRemove(id,q);
  if(f.input)f.input.n+=q;else{f.input={id,n:q};f.prog=0;f.smelting=false}
  sPickup();renderFurnace();if(typeof renderInventory==='function')renderInventory()};
 if(n>=2)openFurnaceQty(id,n,pasa);else pasa(1)}
function furnaceLoadFuel(){const f=furnaceCur;if(!f)return;furnaceItemTipHide();const n=invCount('carbon');if(n<=0)return;
 const pasa=q=>{q=Math.min(q,invCount('carbon'));if(q<=0)return;invRemove('carbon',q);
  if(f.fuel&&f.fuel.id==='carbon')f.fuel.n+=q;else f.fuel={id:'carbon',n:q};
  sPickup();renderFurnace();if(typeof renderInventory==='function')renderInventory()};
 if(n>=2)openFurnaceQty('carbon',n,pasa);else pasa(1)}
function furnaceTakeFuel(){const f=furnaceCur;if(!f||!f.fuel)return;furnaceItemTipHide();
 if(f.smelting){furnaceTip('Está fundiendo');return}
 const pasa=q=>{q=Math.min(q,f.fuel?f.fuel.n:0);if(q<=0)return;
  invAdd('carbon',q);f.fuel.n-=q;if(f.fuel.n<=0)f.fuel=null;
  sPickup();renderFurnace();if(typeof renderInventory==='function')renderInventory()};
 if(f.fuel.n>=2)openFurnaceQty('carbon',f.fuel.n,pasa);else pasa(1)}
/* Clic en la ranura de mena: devuelve al inventario (antes no tenía
   clic y solo CANCELAR devolvía todo). Mismo selector con 2+. */
function furnaceTakeIn(){const f=furnaceCur;if(!f||!f.input)return;furnaceItemTipHide();
 if(f.smelting){furnaceTip('Está fundiendo');return}
 const id=f.input.id;
 const pasa=q=>{q=Math.min(q,f.input?f.input.n:0);if(q<=0)return;
  invAdd(id,q);f.input.n-=q;
  if(f.input.n<=0){f.input=null;f.prog=0;f.smelting=false}
  sPickup();renderFurnace();if(typeof renderInventory==='function')renderInventory()};
 if(f.input.n>=2)openFurnaceQty(id,f.input.n,pasa);else pasa(1)}
function furnaceItemTipShow(id,n,anchor){const t=$('furnaceItemTip');if(!t)return;const it=hbItem(id);
 t.innerHTML='<span class="hb-tip-title"><b>'+it.n+(n>1?' x'+n:'')+'</b></span>'+(it.d?'<span class="hb-tip-desc">'+itemDescHTML(it.d)+'</span>':'')+(it.hands?'<span class="hb-tip-hands">'+it.hands+'</span>':'');
 placeItemTip(t,anchor,t.parentElement)}
function furnaceItemTipHide(){const t=$('furnaceItemTip');if(t)t.hidden=true}
function furnaceSmeltStart(){const f=furnaceCur;if(!f||!f.input)return;const sm=SMELT[f.input.id];if(!sm)return;
 if(f.output&&f.output.id!==sm.out){furnaceTip('Debes mover a tu inventario el mineral producido');sErr();return}
 if(f.input.n<sm.need){furnaceTip('Faltan '+(sm.need-f.input.n)+' menas de '+hbItem(f.input.id).n+' para fundir');sErr();return}
 if(furnaceFuelN(f)<sm.coal){furnaceTip('Necesitas Carbón x'+sm.coal+' en la ranura para fundir '+hbItem(sm.out).n+' (en la ranura tienes '+furnaceFuelN(f)+')');sErr();return}
 f.smelting=true;sPickup();renderFurnace()}
function furnaceTakeOut(){const f=furnaceCur;if(!f||!f.output)return;furnaceItemTipHide();
 if(!invCanAdd(f.output.id)){furnaceTip('Inventario lleno');return}
 const id=f.output.id;
 const pasa=q=>{q=Math.min(q,f.output?f.output.n:0);if(q<=0)return;
  invAdd(id,q);itemFeed(id,q);f.output.n-=q;if(f.output.n<=0)f.output=null;
  sPickup();renderFurnace();if(typeof renderInventory==='function')renderInventory()};
 if(f.output.n>=2)openFurnaceQty(id,f.output.n,pasa);else pasa(1)}
function furnaceCancel(){const f=furnaceCur;if(!f||!f.smelting)return;
 /* CANCELAR solo detiene la fundición: la mena y
    el carbón restantes se quedan en sus ranuras del horno, no pasan
    al inventario. El progreso de la barra en curso se conserva en
    pausa para seguir al pulsar Fundir; nada se devuelve ni se pierde. */
 f.smelting=false;sPickup();renderFurnace()}
function openFurnaceWin(f){if(typeof hideGameTooltips==='function')hideGameTooltips();furnaceCur=f;furnaceWinOpen=true;_furnaceHpSeen=P?P.hp:null;const win=$('furnaceWin');if(win)win.hidden=true;
 /* Primero el sonido de la puerta del horno (1,000 s) y luego la
    ventana, como caja/cofre. */
 playAU('hornoAbrir');P.useT=.45;P.useKind='pick';
 clearTimeout(_furnaceOpenTimer);
 _furnaceOpenTimer=setTimeout(()=>{if(!furnaceWinOpen||furnaceCur!==f)return;if(win)win.hidden=false;renderFurnace()},750)}
function closeFurnaceWin(){clearTimeout(_furnaceOpenTimer);furnaceWinOpen=false;hideFurnaceQty();const win=$('furnaceWin');if(win)win.hidden=true;const t=$('furnaceTip');if(t)t.hidden=true;furnaceItemTipHide();$('wrap').focus()}
try{$('furnaceClose').onclick=()=>closeFurnaceWin();$('furnaceSmelt').onclick=()=>furnaceSmeltStart();$('furnaceCancel').onclick=()=>furnaceCancel();$('furnaceIn').onclick=()=>furnaceTakeIn();$('furnaceFuel').onclick=()=>furnaceTakeFuel();$('furnaceOut').onclick=()=>furnaceTakeOut()}catch(e){}

/* Sonido del horno fundiendo (2026-12-13): grabación real de sala de
   calderas con carbón crepitando tras la puerta abierta, de
   be_a_hero_not_a_patriot (Freesound 460775, CC0), loop de 30 s con
   crossfade sin corte (horno_fundicion.ogg). Suena solo mientras un
   horno funde de verdad, radio 8 tiles, volumen por distancia con
   tope suave para no tapar el resto; al terminar, cancelar o
   alejarse se detiene. */
let _furnSndEl=null;
function furnaceSoundTick(){try{
 let fv=0;
 if(st==='play'&&P&&!inCave)for(const f of placedFurnaces){const sm=f.input?SMELT[f.input.id]:null;
  if(!f.smelting||!sm||f.input.n<sm.need||furnaceFuelN(f)<sm.coal)continue;
  if(f.output&&f.output.id!==sm.out)continue;
  const d=Math.hypot(f.tx*T+32-P.x,f.ty*T+16-P.y);
  if(d<8*T)fv=Math.max(fv,(1-d/(8*T))*.55)}
 if(typeof mute!=='undefined'&&mute)fv=0;
 if(fv>0){
  if(!_furnSndEl){if(typeof SND==='undefined'||!SND.hornoFundicion)return;_furnSndEl=new Audio(SND.hornoFundicion);_furnSndEl.loop=true;_furnSndEl.preload='auto'}
  _furnSndEl.volume=Math.min(1,fv*(typeof vol!=='undefined'?vol:1));
  if(_furnSndEl.paused){const p=_furnSndEl.play();if(p&&p.catch)p.catch(()=>{})}
 }else if(_furnSndEl&&!_furnSndEl.paused){_furnSndEl.pause();_furnSndEl.currentTime=0}
}catch(e){}}
function furnaceProdTick(){const now=performance.now();const dt=_furnaceLastT?Math.min(.25,(now-_furnaceLastT)/1000):0;_furnaceLastT=now;
 if(st!=='play')return;
 if(furnaceWinOpen&&P&&_furnaceHpSeen!==null&&P.hp<_furnaceHpSeen-0.01){closeFurnaceWin()} /* daño cierra la ventana, la producción sigue */
 if(P)_furnaceHpSeen=P.hp;
 let changed=false;
 for(const f of placedFurnaces){if(!f.input||!f.smelting)continue;const sm=SMELT[f.input.id];if(!sm||f.input.n<sm.need){if(f.smelting){f.smelting=false;changed=true}continue}
  if(f.output&&f.output.id!==sm.out)continue;
  if(furnaceFuelN(f)<sm.coal){if(furnaceWinOpen&&furnaceCur===f)changed=true;continue} /* sin carbón en la ranura: en pausa, no funde ni gasta */
  f.prog=(f.prog||0)+dt;changed=true;
  if(f.prog>=sm.secs){f.prog=0;f.input.n-=sm.need;f.fuel.n-=sm.coal;if(f.fuel.n<=0)f.fuel=null;if(f.input.n<=0){f.input=null;f.smelting=false}else if(f.input.n<sm.need||furnaceFuelN(f)<sm.coal)f.smelting=false;
   if(f.output)f.output.n+=1;else f.output={id:sm.out,n:1};
   if(furnaceCur===f)sPickup()}}
 if(changed&&furnaceWinOpen)renderFurnace();furnaceSoundTick()}

/* ---------- CAJA Y COFRE COLOCABLES ----------
   Caja 3x3 (5 tablones) y cofre 4x4 (5 barras de cobre + 3 tablones),
   fabricación básica, un solo tile, pegados al cursor como mesa/horno.
   E abre con sonido real (CC0, <=1 s) y animación de tapa enfrente.
   Nombre editable y color (10) en la misma ventana, arriba de las
   ranuras; pestañitas para filtrar el inventario; arrastrar pilas
   completas entre inventario y caja/cofre sin perder nada (fusiona si
   es el mismo ítem apilable, intercambia si hay otro). Clic derecho:
   mover / agregar al inventario (solo vacío). Guardado conserva
   contenido, nombre y color. */
const STORAGE_COLORS=[
 {n:'Madera',main:'#9a6a38',dark:'#6b4423',light:'#c89858'},
 {n:'Rojo',main:'#a83232',dark:'#6e1f1f',light:'#d06050'},
 {n:'Azul',main:'#3a5a9a',dark:'#263c66',light:'#6a8ac4'},
 {n:'Verde',main:'#4a7a3a',dark:'#2f5226',light:'#7aa85e'},
 {n:'Dorado',main:'#c49a2e',dark:'#8a6a1a',light:'#e8c85e'},
 {n:'Morado',main:'#7a4a9a',dark:'#4e2e66',light:'#a87ac4'},
 {n:'Celeste',main:'#5aa8c4',dark:'#3a7290',light:'#8ed0e8'},
 {n:'Rosa',main:'#c47a9a',dark:'#8a4e6a',light:'#e8a8c0'},
 {n:'Gris',main:'#7a7a82',dark:'#4e4e56',light:'#a8a8b2'},
 {n:'Negro',main:'#3a3632',dark:'#211d1a',light:'#5e5852'}];
let placedStorage=[],storageMode=null,storageSlot=-1,storageLatch=false;
let storageWinOpen=false,storageCur=null,storageCat='all',storageDrag=null;
function storageSize(kind){return kind==='cofre'?16:9}
function storageAt(tx,ty){return placedStorage.findIndex(s=>s.tx===tx&&s.ty===ty)}
function storageNew(kind,tx,ty){return{kind:kind,tx:tx,ty:ty,name:kind==='cofre'?'COFRE':'CAJA',color:0,items:new Array(storageSize(kind)).fill(null),animT0:0,animDir:0}}
function storageSanitize(o){if(!o||(o.kind!=='caja'&&o.kind!=='cofre'))return null;
 const s=storageNew(o.kind,o.tx|0,o.ty|0);
 s.name=String(o.name||s.name).slice(0,24)||s.name;
 s.color=Math.max(0,Math.min(STORAGE_COLORS.length-1,o.color|0));
 const src=Array.isArray(o.items)?o.items:[];
 for(let i=0;i<s.items.length;i++){const it=src[i];
  if(it&&typeof it.id==='string'&&INV_IDS.includes(it.id)&&it.n>0)
   s.items[i]={id:it.id,n:Math.max(1,it.n|0),u:it.u}}
 return s}
function storageEmpty(s){return s.items.every(it=>!it)}
function storageOk(tx,ty){if(inCave||gameMode!=='supervivencia')return false;
 const ptx=Math.floor(P.x/T),pty=Math.floor(P.y/T);
 if(Math.hypot(tx-ptx,ty-pty)>5)return false;
 if(storageAt(tx,ty)>=0)return false;
 if(typeof campfireAt==='function'&&campfireAt(tx,ty)>=0)return false;
 if(typeof flagAt==='function'&&flagAt(tx,ty)>=0)return false;
 return bedTileOk(tx,ty)}
let _storageHpSeen=null;
function storageTick(){if(storageWinOpen&&P){if(_storageHpSeen!==null&&P.hp<_storageHpSeen)closeStorageWin();_storageHpSeen=P.hp}else _storageHpSeen=P?P.hp:null;
 if(st!=='play'||gameMode!=='supervivencia'||inCave){storageMode=null;return}
 if(!storageMode)return;const slot=hotbar[storageSlot];
 if(!slot||slot.id!==storageMode){storageMode=null;return}
 if(!md){storageLatch=false;return}
 if(storageLatch||_mouseOverUI)return;storageLatch=true;placeShootLock=true;
 if(typeof campfireClickPreempt==='function'&&campfireClickPreempt())return;
 const[tx,ty]=buildTileAtMouse();
 if(!storageOk(tx,ty)){showSign('No puedes colocarla ahí',P.x,P.y-44);return}
 placedStorage.push(storageNew(storageMode,tx,ty));
 invRemove(storageMode,1);
 if(invCount(storageMode)<=0)storageMode=null;
 sPickup();P.useT=.3;P.useKind='pick'}
function storageOpen01(s){if(!s||!s.animT0)return storageCur===s&&storageWinOpen?1:0;
 const k=Math.min(1,(Date.now()-s.animT0)/420);
 const e=1-Math.pow(1-k,3);
 return s.animDir>0?e:1-e}
function drawStorageAt(tx,ty,cx,cy,alpha,obj){
 const kind=obj?obj.kind:'caja';
 const col=STORAGE_COLORS[obj?Math.max(0,Math.min(9,obj.color|0)):0];
 const x=Math.round(tx*T-cx),y=Math.round(ty*T-cy);
 const open=obj?storageOpen01(obj):0;
 X.save();X.globalAlpha=alpha===undefined?1:alpha;
 /* sprite un poquito mas pequeno, anclado a la base */
 X.translate(x+16,y+30);X.scale(.84,.84);X.translate(-(x+16),-(y+30));
 const R=(a,b,w,h,c)=>{X.fillStyle=c;X.fillRect(x+a,y+b,w,h)};
 X.fillStyle='rgba(20,12,6,.35)';X.beginPath();X.ellipse(x+16,y+29,14,4,0,0,6.3);X.fill();
 if(nearPlayer(tx*T+16,ty*T+16)||hoverAt(x+16,y+16,24))hoverRing(x+16,y+28,17,6);
 if(open<=0.03&&(obj?((obj.color|0)===0):true)&&drawSpr55Fit(X,kind==='cofre'?'cofre':'caja',x+16,y+30,30,28)){X.restore();return}
 /* cuerpo cenital suave: frente abajo, tapa arriba */
 R(3,12,26,17,col.dark);R(4,13,24,15,col.main);
 R(4,13,24,3,col.light);R(4,25,24,3,col.dark);
 if(kind==='caja'){
  R(4,17,24,2,col.dark);R(4,22,24,2,col.dark);
  R(7,13,2,15,col.dark);R(23,13,2,15,col.dark);
  /* aspa de refuerzo en el frente */
  X.strokeStyle=col.dark;X.lineWidth=2;X.beginPath();
  X.moveTo(x+9,y+19);X.lineTo(x+23,y+27);X.moveTo(x+23,y+19);X.lineTo(x+9,y+27);X.stroke();
 }else{
  R(4,16,24,2,'#b87333');R(4,24,24,2,'#b87333');
  R(7,13,3,15,'#8a5a2a');R(22,13,3,15,'#8a5a2a');
  R(14,18,4,6,'#d9b13b');R(15,20,2,2,'#5a3a1a');
 }
 /* interior oscuro al abrirse */
 if(open>0.03){const ih=Math.round(9*open);
  R(5,13-ih,22,ih+3,'#241105');R(7,14-ih,18,Math.max(1,ih-2),'#3a2410');
  if(open>0.5){R(9,15-ih,4,3,'#d9b13b');R(19,15-ih,4,3,'#c8c8d0')}}
 /* tapa: sube y se echa hacia atrás al abrir */
 const lift=Math.round(open*10),squash=Math.round(open*4);
 const ty2=4-lift;
 if(kind==='caja'){
  R(3,ty2,26,10-squash,col.dark);R(4,ty2+1,24,8-squash,col.main);
  R(4,ty2+3,24,2,col.dark);R(4,ty2+6,24,2,col.dark);
  R(4,ty2+1,24,2,col.light);
  R(6,ty2+2,2,2,'#3a2c1c');R(24,ty2+2,2,2,'#3a2c1c');
 }else{
  R(3,ty2+2,26,9-squash,col.dark);R(4,ty2+1,24,9-squash,col.main);
  R(6,ty2,20,3,col.light);
  R(7,ty2+1,3,9-squash,'#b87333');R(22,ty2+1,3,9-squash,'#b87333');
  R(14,ty2+7-squash,4,3,'#d9b13b');
 }
 X.restore()}
function tryStorageInteract(chosen){if(inCave||gameMode!=='supervivencia'||storageWinOpen)return false;
 if(chosen){openStorageWin(chosen);return true}
 /* E abre el contenedor MAS CERCANO de verdad (distancia real al centro),
    no el primero de la lista: con caja y cofre pegados, el vecino ya no
    se confunde. En empate exacto manda el que queda frente al jugador. */
 const ptx=Math.floor(P.x/T),pty=Math.floor(P.y/T);
 const fx=[0,1,0,-1][P.dir]||0,fy=[-1,0,1,0][P.dir]||0;
 let best=null,bs=1e9;
 for(const s of placedStorage){
  if(Math.max(Math.abs(s.tx-ptx),Math.abs(s.ty-pty))>1)continue;
  const dx=s.tx*T+16-P.x,dy=s.ty*T+16-P.y;
  const score=Math.hypot(dx,dy)-((dx*fx+dy*fy)>0?6:0);
  if(score<bs){bs=score;best=s}}
 if(!best)return false;
 openStorageWin(best);return true}
let _storageOpenTimer=null;
function openStorageWin(s){storageCur=s;storageWinOpen=true;storageCat='all';
 s.animT0=Date.now();s.animDir=1;
 playAU(s.kind==='cofre'?'cofreAbrir':'cajaAbrir');
 P.useT=.45;P.useKind='pick';
 hideGameTooltips();
 /* Primero la animación del sprite abriéndose con su sonido (420 ms);
    la ventana aparece una vez abierta. */
 const win=$('storageWin');if(win)win.hidden=true;
 clearTimeout(_storageOpenTimer);
 _storageOpenTimer=setTimeout(()=>{if(!storageWinOpen||storageCur!==s)return;
  if(win)win.hidden=false;
  const nm=$('storageName');if(nm)nm.value=s.name;
  renderStorage()},450)}
function closeStorageWin(){if(typeof hideSplitUI==='function')hideSplitUI();clearTimeout(_storageOpenTimer);if(storageCur){storageCur.animT0=Date.now();storageCur.animDir=-1}
 storageWinOpen=false;storageCur=null;storageDrag=null;hbGhostHide();
 const win=$('storageWin');if(win)win.hidden=true;
 const t=$('storageTip');if(t)t.hidden=true;$('wrap').focus()}
function storageTipShow(html,anchor){const t=$('storageTip');if(!t)return;
 t.innerHTML=html;t.style.width='';
 /* A la derecha del icono, sin tapar cursor ni icono (2026-12-14). */
 placeItemTip(t,anchor,t.parentElement)}
function storageSlotEl(it,from,idx,dim){
 const d=document.createElement('div');d.className='storage-slot'+(dim?' dim':'');
 d.dataset.from=from;d.dataset.idx=idx;
 if(it){const cv=document.createElement('canvas');cv.width=64;cv.height=40;
  drawShopIcon(cv,it.id);d.appendChild(cv);
  if(it.n>1){const q=document.createElement('span');q.className='storage-q';
   q.textContent=it.n;d.appendChild(q)}}
 d.addEventListener('mousedown',e=>{if(e.button!==0||!it)return;
  storageDrag={from:from,idx:idx,id:it.id,x:e.clientX,y:e.clientY,moved:false};
  e.preventDefault()});
 d.addEventListener('mousemove',e=>{if(!it||storageDrag)return;
  const info=hbItem(it.id)||{n:it.id,d:''};
  storageTipShow('<span class="hb-tip-title"><b>'+info.n+(it.n>1?' x'+it.n:'')+'</b></span>'+
   (info.d?'<span class="hb-tip-desc">'+itemDescHTML(info.d)+'</span>':'')+
   (info.hands?'<span class="hb-tip-hands">'+info.hands+'</span>':'')+
   '<span class="hb-tip-desc storage-tip-hint">Arrastra para mover</span>',d)});
 d.addEventListener('mouseleave',()=>{const t=$('storageTip');if(t)t.hidden=true});
 d.addEventListener('contextmenu',e=>{e.preventDefault();e.stopPropagation();
  if(it&&(from==='box'||it.n>=2))showSplitMenu(e.clientX,e.clientY,from,idx)});
 d.addEventListener('dblclick',e=>{if(!it)return;e.preventDefault();e.stopPropagation();
  storageQuickTransfer(from,idx)});
 return d}
function renderStorage(){if(!storageCur)return;const s=storageCur;
 $('storageTitle').textContent=s.kind==='cofre'?'COFRE':'CAJA';
 const nm=$('storageName');if(nm&&document.activeElement!==nm)nm.value=s.name;
 /* colores arriba de las ranuras */
 const cols=$('storageColors');cols.innerHTML='';
 STORAGE_COLORS.forEach((c,i)=>{const b=document.createElement('button');
  b.className='storage-color'+(s.color===i?' sel':'');
  b.style.background='linear-gradient(180deg,'+c.light+','+c.main+' 55%,'+c.dark+')';
  b.setAttribute('aria-label','Color '+c.n);
  b.onclick=()=>{s.color=i;renderStorage()};
  b.onmouseenter=()=>storageTipShow('<span class="hb-tip-title"><b>'+c.n+'</b></span>',b);
  b.onmouseleave=()=>{const t=$('storageTip');if(t)t.hidden=true};
  cols.appendChild(b)});
 /* pestañitas de filtro del inventario */
 document.querySelectorAll('#storageTabs .storage-tab').forEach(b=>{
  b.classList.toggle('sel',b.dataset.cat===storageCat)});
 try{document.querySelectorAll('#storageTabs [data-caticon]').forEach(cv=>drawItemArt(cv,cv.dataset.caticon,true))}catch(e){}
 /* Filtro como en el inventario: solo se ven los de la categoría;
    los demás NO se muestran (nada de cremita). El relleno usa las
    ranuras vacías reales para poder soltar ahí. */
 const fill=(arr,from,grid,total)=>{
  const shown=arr.map((it,i)=>[it,i]).filter(([it])=>it&&(storageCat==='all'||invCatOf(it.id)===storageCat));
  const empties=arr.map((it,i)=>i).filter(i=>!arr[i]);
  shown.forEach(([it,i])=>grid.appendChild(storageSlotEl(it,from,i,false)));
  for(let k=shown.length;k<total;k++)
   grid.appendChild(storageSlotEl(null,from,empties.length?empties.shift():-1,false))};
 const ig=$('storageInvGrid');ig.innerHTML='';fill(inv,'inv',ig,inv.length);
 const g=$('storageGrid');g.innerHTML='';
 g.className='storage-grid '+(s.kind==='cofre'?'cols4':'cols3');
 fill(s.items,'box',g,s.items.length);
 $('storageHint').textContent='Arrastra objetos entre tu inventario y '+
  (s.kind==='cofre'?'el cofre':'la caja')+' · ESC para cerrar'}
function storageDrop(from,fromIdx,to,toIdx){
 if(!storageCur||toIdx<0||(from===to&&fromIdx===toIdx))return;
 const srcArr=from==='inv'?inv:storageCur.items;
 const dstArr=to==='inv'?inv:storageCur.items;
 const src=srcArr[fromIdx];if(!src)return;
 const dst=dstArr[toIdx];
 if(dst&&dst.id===src.id){dst.n+=src.n;srcArr[fromIdx]=null}
 else{srcArr[fromIdx]=dst||null;dstArr[toIdx]=src}
 sPickup();syncInv();renderStorage()}

/* ---------- DIVIDIR pilas ----------
   Clic derecho en un ítem con 2+ (inventario, caja o cofre) -> botón
   DIVIDIR -> selector simple: cantidad con - / +, atajo MITAD, y
   DIVIDIR confirma. La parte elegida va a la primera ranura vacía del
   MISMO contenedor; sin espacio avisa y no toca nada. */
function hideSplitUI(){_splitCtx=null;const m=$('splitMenu');if(m)m.hidden=true;
 const p=$('splitPop');if(p)p.hidden=true}
/* Doble clic en la ventana de caja/cofre: pasa TODA la pila al otro
   lado (fusiona con la pila igual si es apilable); sin espacio avisa
   y no se pierde nada. */
function storageQuickTransfer(from,idx){if(!storageCur||!storageWinOpen)return;
 const srcArr=from==='inv'?inv:storageCur.items;
 const dstArr=from==='inv'?storageCur.items:inv;
 const it=srcArr[idx];if(!it)return;hideSplitUI();
 let dst=-1;
 if(hbStackable(it.id))dst=dstArr.findIndex(x=>x&&x.id===it.id);
 if(dst<0)dst=dstArr.findIndex(x=>!x);
 if(dst<0){if(typeof toast==='function')toast(from==='inv'?
   (storageCur.kind==='cofre'?'El cofre está lleno':'La caja está llena'):
   'Inventario lleno');sErr();return}
 if(dstArr[dst])dstArr[dst].n+=it.n;else dstArr[dst]=it;
 srcArr[idx]=null;const t=$('storageTip');if(t)t.hidden=true;
 sPickup();syncInv();renderStorage()}
let _splitCtx=null;
function splitArr(from){return from==='inv'?inv:from==='god'?godInv:(storageCur?storageCur.items:null)}
function splitMenuEl(){let m=$('splitMenu');if(m)return m;
 m=document.createElement('div');m.id='splitMenu';m.hidden=true;
 $('wrap').appendChild(m);return m}
/* Descargar: pasa el item de la caja/cofre al inventario (fusiona con
   la pila igual si es apilable; si no hay espacio avisa y no se pierde). */
function storageDownload(idx){if(!storageCur)return;const it=storageCur.items[idx];
 if(!it)return;
 let dst=-1;
 if(hbStackable(it.id))dst=inv.findIndex(x=>x&&x.id===it.id);
 if(dst<0)dst=inv.findIndex(x=>!x);
 if(dst<0){if(typeof toast==='function')toast('Inventario lleno');sErr();return}
 if(inv[dst])inv[dst].n+=it.n;else inv[dst]=it;
 storageCur.items[idx]=null;sPickup();syncInv();renderStorage()}
function showSplitMenu(x,y,from,idx){const arr=splitArr(from);const it=arr&&arr[idx];
 if(!it||(from!=='box'&&it.n<2))return;_splitCtx={from:from,idx:idx};
 const m=splitMenuEl();const r=$('wrap').getBoundingClientRect();
 /* Mismo menu que el inventario: en caja/cofre Descargar + Dividir. */
 m.innerHTML='';
 if(from==='box'){const b=document.createElement('button');
  b.textContent='Descargar';
  b.onclick=e=>{e.stopPropagation();m.hidden=true;storageDownload(idx)};
  m.appendChild(b)}
 if(it.n>=2){const b=document.createElement('button');
  b.textContent='Dividir';
  b.onclick=e=>{e.stopPropagation();m.hidden=true;openSplitPop()};
  m.appendChild(b)}
 if(!m.children.length)return;
 m.hidden=false;
 m.style.left=Math.max(4,Math.min(r.width-140,x-r.left))+'px';
 m.style.top=Math.max(4,Math.min(r.height-90,y-r.top))+'px'}
function splitPopEl(){let p=$('splitPop');if(p)return p;
 p=document.createElement('div');p.id='splitPop';p.hidden=true;
 p.innerHTML='<div id="splitName"></div><div class="split-row">'+
  '<button id="splitMinus">−</button><span id="splitQty">1</span>'+
  '<button id="splitPlus">+</button><button id="splitHalf">MITAD</button></div>'+
  '<div class="split-row"><button id="splitOk">DIVIDIR</button>'+
  '<button id="splitCancel">CANCELAR</button></div>';
 $('wrap').appendChild(p);
 const qty=()=>+($('splitQty').textContent)||1;
 const setQ=v=>{const arr=splitArr(_splitCtx.from);const it=arr&&arr[_splitCtx.idx];
  if(!it)return;$('splitQty').textContent=Math.max(1,Math.min(it.n-1,v))};
 $('splitMinus').onclick=()=>setQ(qty()-1);
 $('splitPlus').onclick=()=>setQ(qty()+1);
 $('splitHalf').onclick=()=>{const arr=splitArr(_splitCtx.from);
  const it=arr&&arr[_splitCtx.idx];if(it)setQ(Math.floor(it.n/2))};
 $('splitCancel').onclick=()=>hideSplitUI();
 $('splitOk').onclick=()=>{doSplit(qty());hideSplitUI()};
 return p}
function openSplitPop(){if(!_splitCtx)return;const arr=splitArr(_splitCtx.from);
 const it=arr&&arr[_splitCtx.idx];if(!it||it.n<2)return;
 const p=splitPopEl();const r=$('wrap').getBoundingClientRect();
 $('splitName').textContent='Dividir '+(hbItem(it.id)||{n:it.id}).n+' ×'+it.n;
 $('splitQty').textContent=Math.max(1,Math.floor(it.n/2));
 p.hidden=false;
 p.style.left=Math.max(4,(r.width-p.offsetWidth)/2)+'px';
 p.style.top=Math.max(4,(r.height-p.offsetHeight)/2)+'px'}
function doSplit(q){if(!_splitCtx)return;const arr=splitArr(_splitCtx.from);
 const it=arr&&arr[_splitCtx.idx];if(!it||it.n<2)return;
 q=Math.max(1,Math.min(it.n-1,q|0));
 const free=arr.findIndex(x=>!x);
 if(free<0){if(typeof toast==='function')toast('No hay espacio para dividir');
  sErr();return}
 arr[free]={id:it.id,n:q,u:it.u};it.n-=q;sPickup();
 if(_splitCtx.from==='inv'){syncInv();if(invOpen)renderInventory()}
 else if(_splitCtx.from==='god'){if(typeof renderGodInv==='function')renderGodInv()}
 else if(storageWinOpen)renderStorage()}
addEventListener('mousedown',e=>{const m=$('splitMenu');
 if(m&&!m.hidden&&!m.contains(e.target))m.hidden=true});
addEventListener('mousemove',e=>{if(!storageDrag)return;
 if(Math.hypot(e.clientX-storageDrag.x,e.clientY-storageDrag.y)>6){
  storageDrag.moved=true;dragId=storageDrag.id;hbGhostShow(e.clientX,e.clientY)}});
addEventListener('mouseup',e=>{if(!storageDrag)return;
 const d=storageDrag;storageDrag=null;dragId=null;hbGhostHide();
 if(!d.moved||!storageWinOpen)return;
 const el=e.target.closest&&e.target.closest('.storage-slot');
 if(!el)return;
 storageDrop(d.from,d.idx,el.dataset.from,+el.dataset.idx)});
try{
 $('storageClose').onclick=()=>closeStorageWin();
 $('storageName').addEventListener('input',e=>{if(storageCur)
  storageCur.name=e.target.value.slice(0,24)});
 $('storageName').addEventListener('blur',e=>{if(storageCur&&!e.target.value.trim()){
  storageCur.name=storageCur.kind==='cofre'?'COFRE':'CAJA';e.target.value=storageCur.name}});
 document.querySelectorAll('#storageTabs .storage-tab').forEach(b=>{
  b.onclick=()=>{storageCat=b.dataset.cat;renderStorage()}});
}catch(e){}
/* Clic derecho sobre caja/cofre: mover / agregar al inventario. */
let storageMenuTarget=null;
function hideStorageMenu(){storageMenuTarget=null;
 const m=$('storageMenu');if(m)m.style.display='none'}
function storageMenuEl(){let m=$('storageMenu');if(m)return m;
 m=document.createElement('div');m.id='storageMenu';
 m.style.cssText='position:absolute;display:none;z-index:7;gap:6px;pointer-events:auto';
 const mk=(label,icon,fn)=>{const b=document.createElement('button');
  b.className='storage-menu-btn';b.setAttribute('aria-label',label);
  b.innerHTML=icon;
  const tip=document.createElement('span');tip.className='storage-menu-tip';
  tip.textContent=label;b.appendChild(tip);
  b.onmouseover=()=>{tip.style.display='block'};
  b.onmouseleave=()=>{tip.style.display='none'};
  b.onclick=ev=>{ev.stopPropagation();fn()};
  m.appendChild(b);return b};
 mk('Mover','<svg viewBox="0 0 24 24" width="22" height="22"><path d="M12 3v18M3 12h18M12 3l-3 3m3-3 3 3M12 21l-3-3m3 3 3-3M3 12l3-3M3 12l3 3M21 12l-3-3m3 3-3 3" stroke="#efe0bd" stroke-width="2" fill="none" stroke-linecap="round"/></svg>',
  ()=>{const s=storageMenuTarget;hideStorageMenu();if(!s)return;
   const i=placedStorage.indexOf(s);if(i<0)return;
   placedStorage.splice(i,1);moveObj={kind:s.kind,obj:s};
   moveLatch=true;constructLatch=true;sPickup()});
 mk('agregar al inventario','<svg viewBox="0 0 24 24" width="22" height="22"><path d="M12 4v10m0 0 4-4m-4 4-4-4M5 15v4h14v-4" stroke="#efe0bd" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  ()=>{const s=storageMenuTarget;if(!s)return;
   if(!storageEmpty(s)){showSign(s.kind==='cofre'?
     'Primero debes vaciar el cofre':'Primero debes vaciar la caja',
     s.tx*T+16,s.ty*T-6);sErr();return}
   if(!invCanAdd(s.kind)){showSign('Inventario lleno',P.x,P.y-44);sErr();return}
   const i=placedStorage.indexOf(s);if(i<0)return;
   placedStorage.splice(i,1);invAdd(s.kind,1);hideStorageMenu();sPickup()});
 $('wrap').appendChild(m);return m}
function showStorageMenu(s){storageMenuTarget=s;const m=storageMenuEl();
 const r=$('wrap').getBoundingClientRect();
 m.style.display='flex';
 m.style.left=((s.tx*T+16-camX)/VW*r.width-46)+'px';
 m.style.top=Math.min((s.ty*T-camY)/VH*r.height-58-30*(r.height/VH),iconRowTop(s.ty))+'px'}
function storageRightClick(){if(inCave||gameMode!=='supervivencia')return false;
 const[tx,ty]=buildTileAtMouse();const i=storageAt(tx,ty);
 if(i<0)return false;
 if(Math.hypot(tx-Math.floor(P.x/T),ty-Math.floor(P.y/T))>3)return false;
 showStorageMenu(placedStorage[i]);return true}

/* Campo de flujo: BFS desde el jugador sobre tiles caminables (radio 24),
   recalculado cada 0,4 s y compartido por todos los zombis. */
let flowDist=null,flowT=0;
function computeFlow(){flowDist=new Map();const sx=Math.floor(P.x/T),sy=Math.floor(P.y/T),R=24;const q=[sy*MW+sx];flowDist.set(sy*MW+sx,0);for(let i=0;i<q.length;i++){const k=q[i],x=k%MW,y=(k/MW)|0,d=flowDist.get(k)+1;if(x+1<MW&&x+1-sx<=R){const nk=k+1;if(!flowDist.has(nk)&&!sol((x+1)*T+16,y*T+16)){flowDist.set(nk,d);q.push(nk)}}if(x>0&&sx-x+1<=R){const nk=k-1;if(!flowDist.has(nk)&&!sol((x-1)*T+16,y*T+16)){flowDist.set(nk,d);q.push(nk)}}if(y+1<MH&&y+1-sy<=R){const nk=k+MW;if(!flowDist.has(nk)&&!sol(x*T+16,(y+1)*T+16)){flowDist.set(nk,d);q.push(nk)}}if(y>0&&sy-y+1<=R){const nk=k-MW;if(!flowDist.has(nk)&&!sol(x*T+16,(y-1)*T+16)){flowDist.set(nk,d);q.push(nk)}}}}
/* MOVER: segundo icono en objetos colocados (cama, mesa). Al activarlo
   el objeto se pega al cursor; clic lo coloca y clic derecho lo devuelve. */
let moveObj=null,moveLatch=false;
function cancelMove(){if(!moveObj)return;if(moveObj.kind==='bed')placedBeds.push(moveObj.obj);else if(moveObj.kind==='mesa')placedWorkbenches.push(moveObj.obj);else if(moveObj.kind==='horno')placedFurnaces.push(moveObj.obj);else if(moveObj.kind==='cocina')placedKitchens.push(moveObj.obj);else if(moveObj.kind==='caja'||moveObj.kind==='cofre')placedStorage.push(moveObj.obj);else if(moveObj.kind==='barril')placedBarriles.push(moveObj.obj);else if(moveObj.kind==='armario')placedArmarios.push(moveObj.obj);else if(moveObj.kind==='bandera')placedFlags.push(moveObj.obj);moveObj=null}
// --- MODO CONSTRUIR (la manito) ---
// La palma nunca se ve en cámara: siempre boca abajo, dedos hacia arriba.
// Mano abierta al pasar el cursor sobre un objeto de la base; mano agarrando
// (la misma mano, solo con los deditos encogidos) al hacer clic para moverlo.
const HAND_OPEN_B64='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAA6CAYAAAD2mdrhAAAGNUlEQVR4nMVaW3bbNhC9A5KWRJGx5NY/2UjbVWQ3+cgasoSspO068tumP03d1se2ZEvmA9MPCtSABAhSspt7jo9FEgRnMA/MA8TMAACNBurwX4vfp2KZ59yd4/7+npSaPrOkR9Iay0Hdac9hoq5qQOvjx5SC1hqnEO+izYCMBF4KeZ6zIVTrhnxJtLz38PBARHTW96YzwACoIdQQZIiNogh1XQMAkiTB3d1d7/XLy0tUVdUyYeYAgCiKEMcxbv/5l6DGMRaHh7hhPip/G+IBYMzKyjnk+0zAWLm0DHSN2AcGA2yvHjMjiiIQ0ZEIZjDzICNSteS4KWrVMjDGtC4uYk6SGQBgu906PqSR55e9lZUwKquUwmaz6T3XWmO5XLJSCj/98CN+/vWXQW4mugTVfty9Ssoifmglzbguq1Kyla4RgmUDY92mURuXBAyIyDnGXCulwMxQA3NsNhuUZQmlGOAIta5BREiSxM3AGMLPRVhCxyX8/PkzVqsVA/Y+It2vcr/qRhRFgRH2DKeokG+RLK8npp0kgbIsEcfjXimKwnnfYuqwp0jIjbqqKhRFgSiKwMxIkqRRKfHeJCOe4t4Wi8Xgc6WUx9kfSXr37h2YGVVVoa5r7Pd7FEWBN2/ecJ7nvFwu2doHQtyEV/8o5rquB/eBNqQYmMO1k8t3rffHiMIKO3hYGsw8OGZMUJemKaAdoY4wxUkqZBkYDcdQRAQamN1nxBK73Q79mEhDiSB9EgNSArpGY4QjxvoHDT82Qd8QLAZCXt7SvQiDEZeJhQZBrhU83tntdg4mlfvq/C2q8xmvjg9/ifkYPsRxDDgWQeYUlhGH9KlH1EkqJOZgQHcYIjpaaJqmDhuw6Tg57R2zJ4zbN2wSpAQuLi487zjc6FRoXTls4DhdYwP9aFKTSDMdNtCTnFOQx4j1DAm44iKxMsqtlNHBiftiHqke+/3eYQP2e6+mQr5YyCKcXSZtS7FvA8p652QGmp3W/3yxWDiZlPmA242GEYl5z6tdDQihKAqnJ2oLad6w+bh5JUniXCQ5b2zKI91JjS6maYq//vw6ssyh8OHDB2gNfP/9lVMCnz59wn6/x3K5dM7AmvDx40cURYG3b9+CwaDeSomkKMsyHsq00jTFzc0NERHiOObZrEnqHx8fRzD0OsjzvF3sWO5qz8/PqKqqLZPUdY2yLAE0pUKZkdVgRFMKOK+E2OSaWmun59hut8iyjAE7H4jw7YhnRa0WKSkBl9E9Fzv3JC9cUzUIx2Qa+lA8U0qFc+Lvrq7x+PiIuqoxm89gbOCl4KoIDlcJVZuKaK2PDIQ2pigOVSROQ5fIUZkhHfMpZdwlM4eSLG8t8/+GpNNiWKawLl2U7naKDWjPb99YPWKcAcky4Wq1YmbGfH6Bm69/O2NxZoautVelQtWNMc8NfOPkJhgTUasOJgfdPz17a/REhCiOvIQEk6IznzeDFOAtywCoOSzAcxuA50B+23Kjm82GlFIoyxLr9ZqZGaurNb789vuLfXxMNzTUbJHLa3cpD17G1CAB4OHuPthpmQKFsIGGxjAqkOlVdB9q2B5mPp9PJjIE5fntG9NFJNY9qMqz2eyb+nwXvCrkwjkxzymp35hmI7NuPeTgvEqptso8Fl2iXQba3dh6fbLAFyJRdO1JQAEAETabDbFmfPnjC6/XawDA7e1tsKo81b1Oj4XsEV4VUkoBqiku1XV9Vn9sjNGeihE2MK37/uI4tJO6rtxowqSzEheLOc/ipsXpalK74Nq45HUQBwaurq5QliW01thut+4uZQjVc9Wmn6+VkfnAzK0aS0lM6lLG0fSzIackLAZmkbplFUudTCNizJ9ZeWZGnuecpilnWcavhffv33OWZZymKddl5aRpUodGis6cSnktddJoYjKjNvLchHOD7HXMHfcAtKW+U4+OjYUC8PT01F6Tpx7q7dCEOjayHONyry6pdO+FrrMscxItcfYy+lRoqDI99vr6+lo8dJM66FbGHr/Jssw65GfABBA16Z9UuRoVCDFATc9XnmZkxWBNUNCQ02nWIEQ9eiYfOfPBFWoQAzikp9YxG5GymCZf+1wDAPfsr+dxuvS6dH6ImTFG7BtjVE4pNTiPfOY7p/EfZZeQYwACRXUAAAAASUVORK5CYII=';
const HAND_GRAB_B64='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAA5CAYAAABwDahPAAAFKElEQVR4nNVaXXLjKBD+aOTJWlrHW1tzjpxk9jCZfctzLpSLTc06dhIrAvZBBrVQI5DtTHa/qlSQaUE3/QtIOefgYQEQLoNSyuVonHPqwmkCKPnwP8HVea7rGtvtFtZaOOdGf/f396jrGkopl/u7ugDb7TY7KZ9YqamVdF0XhHx6egqCGWNgrYUxBre3t/hjc1vKFqpSu++6DnVdQ2uN3W4n0jRNE9rOuYkQXgAAWK1WoU3Uc+DpW9OhFFWpCogomIUMG1rS6gPAer0O7bquRRovZKkZLfaBtBD5oY7HY2inhNRaL+KnWkS9ABKD+/0+tG1nAOsAkgVJaYiI8PN5p8j1c5BlnVZ85dRnbRggQRFaxpgZU+vx1r4mmY8Zjuf0zAOFGoiZSal/1O8UEJHd3Nyw9hoS+FyHw0Gk2Ww2gWjkxKm1jRmWIgx/e7VaQQmD8ZUkIsBhIqQPFnPg/YudOKzudNjQMsak3+U0gpl5DZSYKnBuJi6IcJIPTASb8YG5aOfoAg0YY6BivQuQ/IQnOp7UJBBROtQy1z1LAw7zGkit3uvra2hXVYW5YdJ+YEeaLBKAM0NEogVxGqWUuHo8E/dOXFyzMYw1Q/P+7hkaTyT5MB9UKSVqoH1/Y09W9AG+urlcAgBJX58SDpS5PJBSv+kG5mwn0/BSIjWPgwk8FfI/xGbl8iuTCoEdY/rL6ovoAyWrrqkX0lp7RhRyFnLRMQzVCzulaQ0r5miaqYd3e6SFIaFVCK01lJIqRhabicShf1sNTvyeSHZ5E7KXZ+Kcmtu2FX//8eNHaL+9vc2aUDoT0yiInLUfyGG9XourZ40d0Uhh1L83N49WF5hQCdq2zWrp/f1dDKP8vdQY1g1ZvOJbt7quR6rb7XYqXkljTMI2CQ8PD7AW+Pr1T5Hm+9/f8e2vb2iaBnd3dyJzj4+PqKqqSNNAHwdGAgR2iEYCNE3jgN7Jdj//KdqMfBR4TTXa0PQRRoV6v+s6rFarSWgT9iqfhpEA8XHJZrNxpar8LMw6scS8tTZbSpyDVHqUKH0YzZQSw9Fgn317VFVVlO6XQk59MqUPO9bauU094eXlJTx5x/kvmJRTw6bwrDxQYkI5MWOTkZ6T83vmiZYfbJVqIF4ZG/1+jQyaMaExuO3LxyrzyDEc95cKqJxzo4Oi3W6XZe4cAa6J+vcmmFEFnNTLTCN35H4O87kxYxObo+c73AoAurZF13Vwrs/CpBScsVD6urUeZ+oinyAKC14BwPF4DEvqa55TLXQ1U1lq43P9ztlQykR0NlSjH5VxrwFuQhNBPypRlZQKpXlgdEicGoCILioZJIYp6p9D2oTsuLSJX1py/rOEgRIfKHFkfkcuFnNlxxqfB6XcqJhTc0xuNo3z8uz3+4udOg6j5wZpviPLjMHM6QrKuCirCPNn9wN8xa/3ecZp8oX0/Ehfax3KmVkTAoa6h9dLz8/PC6e/FBZNswn3Z4fDISxndiH4QZN38FLnjkNlaZyfYkiuck8B/JnlEkeeC52zE7MoAwDOyvfFAPImNBqXmZO1fdnxIeZ0un7l0YabDcciX4rPLY05fS7wQSi6oZmz0xy01lePThyxuc7fSiQIYjg3nOv/qmpVa528jaHYsXI2xS830ge9F4IdXAG9KaXuCxafSsR2yR2NQ/rmgf8W9/ObGT9HXJdJi1X8ydmAwgPAxLFkqj/1fYWHUkqsn0Zfq5QIo5SG1np8W55QryMFdYpS/uDAr6QfI6wsq2t8iOb/keDtX45apyKmLVjJAAAAAElFTkSuQmCC';
let constructMode=false,constructLatch=false;
let _handOpenImg=null,_handGrabImg=null,_constructBtnCache={vis:null,on:null};
function handImg(which){if(which==='grab'){if(!_handGrabImg){_handGrabImg=new Image();_handGrabImg.src=HAND_GRAB_B64}return _handGrabImg}if(!_handOpenImg){_handOpenImg=new Image();_handOpenImg.src=HAND_OPEN_B64}return _handOpenImg}
function hasHammer(){return !!bestHammerId()}
function constructBtnEl(){let b=$('constructBtn');if(b)return b;const w=$('wrap');if(!w)return null;if(!$('constructFrame')){const fr=document.createElement('div');fr.id='constructFrame';w.appendChild(fr)}b=document.createElement('div');b.id='constructBtn';const im=document.createElement('img');im.src='assets/images/martillo_construccion.png';im.alt='Modo construcción';im.draggable=false;b.appendChild(im);b.onclick=()=>{toggleConstructMode()};w.appendChild(b);const t=document.createElement('div');t.id='constructTxt';t.textContent='MODO CONSTRUIR';w.appendChild(t);return b}
function constructU(){return Math.min(innerWidth,innerHeight*1.7778)/100}
let _constructBtnPosCache={hand:-1,u:0,iw:0,ih:0,on:false,cx:0,top:0};
function positionConstructBtn(){const b=$('constructBtn'),t=$('constructTxt');if(!b||!t)return;const u=constructU();const bw=4.1*u;const mm=$('mmWrap');let left=1.5*u,top=innerHeight-16*u;if(mm){const r=mm.getBoundingClientRect();left=r.left;top=r.top-bw-0.8*u}b.style.width=bw+'px';b.style.height=bw+'px';b.style.left=left+'px';b.style.top=top+'px';let txtLeft=left+bw+0.6*u;const cz=$('camZoom');if(cz&&!cz.hidden){const zr=cz.getBoundingClientRect();if(zr.width>0)txtLeft=Math.max(txtLeft,zr.right+0.6*u)}t.style.left=txtLeft+'px';t.style.top=(top+bw/2)+'px';t.style.transform='translateY(-50%)';t.style.fontSize=(1.1*u)+'px'}
/* El icono de modo construcción vive SOLO encima del minimapa, a la
   izquierda: ni esquina superior izquierda ni bajo
   la barra de acceso rápido. */
function updateConstructBtn(){const b=constructBtnEl();if(!b)return;const show=gameMode==='supervivencia'&&!inCave&&st==='play'&&hasHammer()&&!sleepSeq&&!sleepWinOpen;const on=constructMode;if(_constructBtnCache.vis!==show||_constructBtnCache.on!==on){_constructBtnCache.vis=show;_constructBtnCache.on=on;b.style.display=show?'block':'none';b.classList.toggle('on',on);const t=$('constructTxt');if(t)t.style.display=(show&&on)?'block':'none';const fr=$('constructFrame');if(fr)fr.style.display=(show&&on)?'block':'none';const w=$('wrap');if(w){w.classList.toggle('has-construct-btn',show);if(on&&!anyOverlayOpen())w.style.setProperty('cursor','none','important');else w.style.removeProperty('cursor')}}if(show)positionConstructBtn()}
function enterConstructMode(){if(gameMode!=='supervivencia'||inCave||!hasHammer())return;if(typeof storageWinOpen!=='undefined'&&storageWinOpen)return;constructMode=true;torchMode=false;bedMode=false;mesaMode=false;hornoMode=false;if(typeof cocinaMode!=='undefined')cocinaMode=false;storageMode=null;trapoMode=false;/* entrar a construccion no cancela muro/puerta/piso en curso */if(typeof grenadeAim!=='undefined')grenadeAim=false;hideDismantle();hideClean();sPickup();updateConstructBtn()}
function exitConstructMode(){if(!constructMode)return;constructMode=false;cancelMove();updateConstructBtn()}
/* Si estoy en modo construccion y hago clic para disparar o usar
   mi arma cuerpo a cuerpo de la ranura de mano izquierda o
   derecha, la uso y salgo del modo construccion con ese mismo
   clic. Si estoy colocando algo (muro, puerta, piso o mueble),
   ese clic sigue colocando y no disparo. */
function salirConstruccionPorArma(){
 if(!constructMode||sel>=2)return false;
 const h=hotbar[activeHand];
 if(!h||!(isWeaponId(h.id)||isMeleeId(h.id)))return false;
 if(buildMode||doorMode||(typeof floorMode!=='undefined'&&floorMode)||
    (typeof bedMode!=='undefined'&&bedMode)||(typeof mesaMode!=='undefined'&&mesaMode)||
    (typeof hornoMode!=='undefined'&&hornoMode)||(typeof cocinaMode!=='undefined'&&cocinaMode)||
    (typeof storageMode!=='undefined'&&storageMode)||(typeof barrilMode!=='undefined'&&barrilMode)||
    (typeof armarioMode!=='undefined'&&armarioMode)||(typeof torchMode!=='undefined'&&torchMode)||
    (typeof trapoMode!=='undefined'&&trapoMode)||(typeof fogataMode!=='undefined'&&fogataMode)||
    (typeof banderaMode!=='undefined'&&banderaMode))return false;
 exitConstructMode();return true;
}
function toggleConstructMode(){if(constructMode)exitConstructMode();else enterConstructMode()}
function constructHoverKind(){if(!constructMode||moveObj)return null;const[tx,ty]=buildTileAtMouse();if(Math.hypot(tx-Math.floor(P.x/T),ty-Math.floor(P.y/T))>3)return null;if(bedAt(tx,ty)>=0)return 'bed';if(workbenchAt(tx,ty)>=0)return 'mesa';if(typeof furnaceAt==='function'&&furnaceAt(tx,ty)>=0)return 'horno';if(typeof cocinaAt==='function'&&cocinaAt(tx,ty)>=0)return 'cocina';if(typeof storageAt==='function'){const si=storageAt(tx,ty);if(si>=0)return placedStorage[si].kind}if(typeof barrilAt==='function'&&barrilAt(tx,ty)>=0)return 'barril';if(typeof armarioAt==='function'&&armarioAt(tx,ty)>=0)return 'armario';return null}
function startConstructGrab(kind){const[tx,ty]=buildTileAtMouse();if(kind==='bed'){const bi=bedAt(tx,ty);if(bi<0)return;moveObj={kind:'bed',obj:placedBeds.splice(bi,1)[0]};bedRot=moveObj.obj.rot}else if(kind==='mesa'){const wi2=workbenchAt(tx,ty);if(wi2<0)return;moveObj={kind:'mesa',obj:placedWorkbenches.splice(wi2,1)[0]};mesaRot=moveObj.obj.rot||0}else if(kind==='horno'){const fi=furnaceAt(tx,ty);if(fi<0)return;moveObj={kind:'horno',obj:placedFurnaces.splice(fi,1)[0]}}else if(kind==='cocina'){const ci=cocinaAt(tx,ty);if(ci<0)return;moveObj={kind:'cocina',obj:placedKitchens.splice(ci,1)[0]}}else if(kind==='caja'||kind==='cofre'){const si=storageAt(tx,ty);if(si<0)return;moveObj={kind:kind,obj:placedStorage.splice(si,1)[0]}}else if(kind==='barril'){const bi=barrilAt(tx,ty);if(bi<0)return;moveObj={kind:'barril',obj:placedBarriles.splice(bi,1)[0]}}else if(kind==='armario'){const ai=armarioAt(tx,ty);if(ai<0)return;moveObj={kind:'armario',obj:placedArmarios.splice(ai,1)[0]}}constructLatch=true;moveLatch=true;hideDismantle();hideClean();sPickup()}
function constructTick(){if(!constructMode)return;if(buildMode||doorMode||floorMode)return;/* colocando: el clic pone el objeto, no agarra muebles ni tira granada */if(inCave||!hasHammer()){exitConstructMode();return}if(st!=='play'||gameMode!=='supervivencia')return;if(moveObj)return;if(!md){constructLatch=false;return}if(constructLatch||_mouseOverUI)return;const kind=constructHoverKind();if(!kind)return;constructLatch=true;startConstructGrab(kind)}
function drawConstructCursor(){if(!constructMode||st!=='play'||gameMode!=='supervivencia'||anyOverlayOpen()||godTpOpen)return;/* con una ventana abierta manda el cursor del sistema (visible por CSS), no la cruz del canvas */
/* Mi manito de construir se dibuja en el canvas del mundo y ese canvas se estira a la pantalla: si la dejo en píxeles del mundo, en pantalla sale gigante y tapa el objeto. La calculo para que mida unos 24 px de pantalla siempre, como un cursor normal, sin importar la resolución ni el zoom de cámara. */
const _esc=(cv&&cv.getBoundingClientRect?cv.getBoundingClientRect().width:0)/Math.max(1,VW)||2;const _hw=Math.max(9,Math.round(24/_esc));
if(moveObj){const img=handImg('grab');if(!img.complete||!img.naturalWidth)return;const w=_hw,h=Math.round(w*img.naturalHeight/img.naturalWidth);X.drawImage(img,mx-w/2,my-h/2,w,h);return}if(constructHoverKind()){const img=handImg('open');if(!img.complete||!img.naturalWidth)return;const w=_hw,h=Math.round(w*img.naturalHeight/img.naturalWidth);X.drawImage(img,mx-w/2,my-Math.round(h*.12),w,h);return}X.strokeStyle='#241105';X.lineWidth=3;X.beginPath();X.moveTo(mx-9,my);X.lineTo(mx+9,my);X.moveTo(mx,my-9);X.lineTo(mx,my+9);X.stroke();X.strokeStyle='#efe0bd';X.lineWidth=1.5;X.beginPath();X.moveTo(mx-9,my);X.lineTo(mx+9,my);X.moveTo(mx,my-9);X.lineTo(mx,my+9);X.stroke()}

let mining=null,miningTarget=null;/* mineKey vive en data.js (soporta m.key para la zona de pruebas) */
const MINE_YIELD={cobre:2,carbon:2,hierro:2,plata:2,acero:1,oro:1,cristal:1,obsidiana:1}; /* por ciclo completo de picado (2026-12-13): cobre x2, no 5 */
function harvestMine(m){const info=MINE_INFO[m.type];const n=MINE_YIELD[m.type]||1;if(!invCanAdd(info.item)){showSign('INVENTARIO LLENO, DEBES DESCARTAR ALGO');return}invAdd(info.item,n);itemFeed(info.item,n);if(m.type==='obsidiana'&&Math.random()<0.08){invAdd('diamante',1);itemFeed('diamante',1)}const st=mineResLeft(m);st.r-=1;if(st.r<=0)respawnMineDeplete(m,st);P.useT=.3;P.useKind='pick';sPickup()}
/* Limpia el estado de minado al cambiar de mapa (cueva/búnker/zona de
   pruebas): si quedaba un picado a medias, no debe sobrevivir al cambio
   ni bloquear el hacha en el otro mapa. */
function clearMiningState(){if(typeof mining!=='undefined')mining=null;if(typeof miningTarget!=='undefined')miningTarget=null;if(typeof P!=='undefined'&&P)P.mining=null}
/* Chispitas al minar (2026-12-12): ráfaga corta en el punto de
   impacto, sincronizada con el golpe del pico (mining.ph>=0.66, el
   mismo instante del sonido minar). El color sigue al mineral:
   cobre naranja, carbón gris claro, hierro gris, plata casi blanca,
   acero azul grisáceo, oro amarillo, cristal celeste, obsidiana
   violeta. 7 chispas + 3 pedacitos de roca + un destello breve, con
   gravedad y vida corta (0,18-0,45 s), sin exagerar. Solo aspecto:
   tiempos, rendimiento y reservas de la mina no cambian. */
const MINE_SPARK_COL={cobre:['#e8873a','#ffc07a'],carbon:['#9a9aa6','#e2e2ea'],hierro:['#c8ccd4','#ffffff'],plata:['#e8ecf2','#ffffff'],acero:['#9ab0c4','#d7e6f2'],oro:['#ffd166','#fff3b0'],cristal:['#9ad8e8','#e8fbff'],obsidiana:['#9a8ae8','#d8ccff']};
function mineSparks(m){
 const c=MINE_SPARK_COL[m.type]||['#c8ccd4','#ffffff'];
 const ix=m.x+rr(-5,5),iy=m.y-10+rr(-3,3);
 Pa.push({x:ix,y:iy,vx:0,vy:0,l:.1,c:c[1],s:3,k:'g'}); /* destello del impacto */
 for(let i=0;i<7;i++){const a=rr(0,6.283),sp=rr(35,95);
  Pa.push({x:ix,y:iy,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp*.6-45,l:rr(.18,.34),c:i%2?c[0]:c[1],s:1.6,k:'g'})}
 for(let i=0;i<3;i++)Pa.push({x:ix,y:iy,vx:rr(-45,45),vy:rr(-70,-25),l:rr(.3,.45),c:i%2?'#8a7a62':'#6a5a46',s:2.4,k:'g'}); /* pedacitos de roca */
}
function miningTick(dt){if(typeof respawnMineTick==='function')respawnMineTick();if(st!=='play'||!P){if(mining){mining=null;P.mining=null}return}const _ml=(inCave||inTestZone)?curMines:((typeof surfaceMines!=='undefined')?surfaceMines:[]);if(!_ml){if(mining){mining=null;P.mining=null}return}const stop=()=>{mining=null;P.mining=null};if(!md||_mouseOverUI){miningTarget=null;stop();return}if(mining){const m=mining.mine;if(mineResLeft(m).r<=0){stop();return}const dd=Math.hypot(P.x-m.x,P.y-m.y);if(dd>34){stop();return}const hand=hotbar[activeHand];if(!hand||!PICK_TIER[hand.id]||PICK_TIER[hand.id]<MINE_INFO[m.type].tier){stop();return}mining.ph+=dt;if(mining.ph>=0.66&&!mining.hit){mining.hit=true;playMinarSound();mineSparks(m)} /* chispas del color del mineral, en el golpe */if(mining.ph>=1){mining.ph-=1;mining.hit=false;mining.cycles++;if(mining.cycles>=4){mining.cycles=0;harvestMine(m)}}P.dir=d4(m.x-P.x,m.y-P.y);P.mining={ph:mining.ph};return}let best=miningTarget;if(!best||mineResLeft(best).r<=0){miningTarget=null;best=null;const[mtx,mty]=buildTileAtMouse();let bd=1e9;for(const m of _ml){if(mineResLeft(m).r<=0)continue;const dm=Math.hypot(mx+camX-m.x,my+camY-m.y);if(dm<42&&dm<bd){bd=dm;best=m}}if(best)miningTarget=best}if(!best)return;const _dd=Math.hypot(P.x-best.x,P.y-best.y);if(_dd>30){const _tx=best.x-(best.x-P.x)/_dd*26,_ty=best.y-(best.y-P.y)/_dd*26,_mx=_tx-P.x,_my=_ty-P.y,_ml=Math.hypot(_mx,_my);if(_ml>2){const _sp=105*dt;mv(P,_mx/_ml*_sp,0);mv(P,0,_my/_ml*_sp)}return}const info=MINE_INFO[best.type];let tier=0,slot=-1;hotbar.slice(0,2).forEach((s,i)=>{if(s&&PICK_TIER[s.id]&&PICK_TIER[s.id]>tier){tier=PICK_TIER[s.id];slot=i}});if(tier<info.tier){showSign('Necesitas un pico mejor para esta mina',best.x,best.y-8);return}if(slot>=0&&slot!==activeHand)activeHand=slot;mining={mine:best,ph:0,cycles:0};P.mining={ph:0}}
let moveShootLock=0;function moveTick(){if(!moveObj)return;if(!md){moveLatch=false;return}if(moveLatch||_mouseOverUI)return;moveLatch=true;const[tx,ty]=buildTileAtMouse();if(moveObj.kind==='bed'){if(!bedOk(tx,ty)){showSign('No puedes colocarla ahí',P.x,P.y-44);return}placedBeds.push(Object.assign({},moveObj.obj,{tx,ty,rot:bedRot}));moveShootLock=.35}else if(moveObj.kind==='mesa'){if(!mesaOk(tx,ty,mesaRot)){showSign('No puedes colocarla ahí',P.x,P.y-44);return}placedWorkbenches.push(moveObj.obj.kind==='yunque'?{tx,ty,rot:mesaRot,kind:'yunque'}:{tx,ty,rot:mesaRot});wbClickGuardUntil=Date.now()+500}else if(moveObj.kind==='horno'){if(!mesaOk(tx,ty)){showSign('No puedes colocarlo ahí',P.x,P.y-44);return}moveObj.obj.tx=tx;moveObj.obj.ty=ty;placedFurnaces.push(moveObj.obj);moveShootLock=.35}else if(moveObj.kind==='cocina'){if(!mesaOk(tx,ty)){showSign('No puedes colocarla ahí',P.x,P.y-44);return}moveObj.obj.tx=tx;moveObj.obj.ty=ty;placedKitchens.push(moveObj.obj);moveShootLock=.35}else if(moveObj.kind==='caja'||moveObj.kind==='cofre'){if(!storageOk(tx,ty)){showSign('No puedes colocarla ahí',P.x,P.y-44);return}moveObj.obj.tx=tx;moveObj.obj.ty=ty;placedStorage.push(moveObj.obj);moveShootLock=.35}else if(moveObj.kind==='barril'){if(!barrilOk(tx,ty)){showSign('No puedes colocarlo ahí',P.x,P.y-44);return}moveObj.obj.tx=tx;moveObj.obj.ty=ty;placedBarriles.push(moveObj.obj);moveShootLock=.35}else if(moveObj.kind==='armario'){if(!armarioOk(tx,ty)){showSign('No puedes colocarlo ahí',P.x,P.y-44);return}moveObj.obj.tx=tx;moveObj.obj.ty=ty;placedArmarios.push(moveObj.obj);moveShootLock=.35}else if(moveObj.kind==='bandera'){if(!banderaOk(tx,ty)){showSign('No puedes colocarla ahí',P.x,P.y-44);return}moveObj.obj.tx=tx;moveObj.obj.ty=ty;placedFlags.push(moveObj.obj);moveShootLock=.35}if(typeof constructLatch!=='undefined')constructLatch=true;moveObj=null;moveShootLock=.35;sPickup();P.useT=.3;P.useKind='pick'}
/* Clic derecho con antorchas: hit-test EXACTO por tile.
   - JUSTO ENCIMA de una antorcha puesta → vuelve al inventario si hay
     hueco; el modo no se toca.
   - En CUALQUIER otro sitio → NO se quita ninguna puesta; solo se
     cancela el modo antorcha (torchMode=false) para poder seguir con
     otras acciones.
   torchRcHandled avisa al listener global de contextmenu (inventory-ui)
   de que este clic ya se atendió en el canvas, para que no vuelva a
   tocar el modo cuando el clic cayó justo sobre una puesta. */
let torchRcHandled=false;
function torchRightClick(){if(typeof constructMode!=='undefined'&&constructMode)return false;torchRcHandled=false;const[tx,ty]=buildTileAtMouse();const i=torchAt(tx,ty);if(i>=0){if(invAdd('antorcha',1)){if(placedTorches[i].lit!==false)P.torchLit=1;placedTorches.splice(i,1);sPickup()}else showSign('Inventario lleno: no cabe la antorcha',P.x,P.y-44,TORCH_SIGN_MS);torchRcHandled=true;return true}torchMode=false;torchRcHandled=true;return true}
/* Cama colocable: ocupa 2 tiles (horizontal o vertical con punto, coma o
   ruedita), solo en suelo seco disponible de la superficie. */
let bedMode=false,bedSlot=-1,bedLatch=false,bedRot=0,placedBeds=[];
function bedTiles(tx,ty,rot){return rot?[[tx,ty],[tx,ty+1]]:[[tx,ty],[tx+1,ty]]}
function bedAt(tx,ty){return placedBeds.findIndex(b=>bedTiles(b.tx,b.ty,b.rot).some(([x,y])=>x===tx&&y===ty))}
function bedTileOk(tx,ty){const t=M[ty]&&M[ty][tx];if(t===undefined||t===92||t===93)return false; /* ni con baldosa debajo: nada encima de una puerta */if(_playerOnTile(tx,ty)||_zombieOnTile(tx,ty))return false;if([19,37,38,39,40,43].includes(t))return false;if(typeof waterPx==='function'&&waterPx(tx*T+16,ty*T+16))return false;if(bedAt(tx,ty)>=0||torchAt(tx,ty)>=0||workbenchAt(tx,ty)>=0||(typeof cocinaAt==='function'&&cocinaAt(tx,ty)>=0)||(typeof furnaceAt==='function'&&furnaceAt(tx,ty)>=0)||(typeof storageAt==='function'&&storageAt(tx,ty)>=0)||(typeof barrilAt==='function'&&barrilAt(tx,ty)>=0)||(typeof armarioAt==='function'&&armarioAt(tx,ty)>=0))return false;return (WALK_T.includes(t)&&![80,88,89].includes(t))||(typeof floorAt==='function'&&floorAt(tx,ty)>0)}
function bedOk(tx,ty){if(inCave||gameMode!=='supervivencia')return false;const ptx=Math.floor(P.x/T),pty=Math.floor(P.y/T);if(Math.hypot(tx-ptx,ty-pty)>5)return false;return bedTiles(tx,ty,bedRot).every(([x,y])=>!(x===ptx&&y===pty)&&bedTileOk(x,y))}
function bedTick(){if(st!=='play'||gameMode!=='supervivencia'){bedMode=false;return}if(!bedMode)return;const slot=hotbar[bedSlot];if(!slot||slot.id!=='cama'){bedMode=false;return}if(!md){bedLatch=false;return}if(bedLatch||_mouseOverUI)return;bedLatch=true;placeShootLock=true;if(typeof campfireClickPreempt==='function'&&campfireClickPreempt())return;const[tx,ty]=buildTileAtMouse();if(!bedOk(tx,ty)){showSign('No puedes colocarla ahí',P.x,P.y-44);return}placedBeds.push({tx,ty,rot:bedRot});invRemove('cama',1);if(invCount('cama')<=0)bedMode=false;sPickup();P.useT=.3;P.useKind='pick'}
/* ---------- Dormir en la cama ---------- */
let sleepWinOpen=false,sleepHours=4,sleepSpeed=3,sleepLastReason='',sleepLastSleptMin=0,sleepBed=null,sleepSeq=null,sleepThumbPend='',sleepThumbPendSmall='',sleepReadyAt=-1,sleepLatch=false,sleepMute=false,sleepSaveWinOpen=false,sleepSaveSlotPend=-1;
/* ¿Hay algún menú o ventana encima del juego? Antes se preguntaba al DOM
   5 veces por fotograma (querySelector('.ov:not([hidden])')). Todos los
   paneles .ov van ligados a st!=='play' (menú, pausa, tienda, etc.) salvo
   la ventana de dormir, que tiene su propio booleano (sleepWinOpen). */
function anyOverlayOpen(){return st!=='play'||invOpen||(typeof bigMapOpen!=='undefined'&&bigMapOpen)||sleepWinOpen||sleepSaveWinOpen||bedDesignWinOpen||paintWinOpen||floorPaintWinOpen||workbenchWinOpen||(typeof furnaceWinOpen!=='undefined'&&furnaceWinOpen)||(typeof cocinaWinOpen!=='undefined'&&cocinaWinOpen)||(typeof storageWinOpen!=='undefined'&&storageWinOpen)||(typeof barrilWinOpen!=='undefined'&&barrilWinOpen)||(typeof armarioWinOpen!=='undefined'&&armarioWinOpen)||(typeof miniInv!=='undefined'&&!!miniInv)||(typeof safeLockOpen!=='undefined'&&safeLockOpen)}
function sleepTotalMin(){return (survDay||1)*1440+gameMin}
function sleepEnemiesNear(){return Z.some(z=>!z.dead&&Math.hypot(z.x-P.x,z.y-P.y)<=7*T)}

/* Diseños de mi sábana: la azul de siempre y siete colores. Recoloreo
   solo los píxeles azules de mi cama real, conservando sus sombras. */
const BED_SHEET_DESIGNS=[
 {n:'Azul',rgb:[83,124,163]},{n:'Roja',rgb:[217,4,41]},{n:'Verde',rgb:[46,160,67]},
 {n:'Morada',rgb:[123,63,180]},{n:'Naranja',rgb:[240,125,26]},{n:'Turquesa',rgb:[0,184,169]},
 {n:'Rosada',rgb:[244,143,177]},{n:'Dorada',rgb:[212,160,32]}];
let bedDesignWinOpen=false,bedDesignTarget=null;const _bedSheetCache={};
function bedSheetIndex(v){return Math.max(0,Math.min(BED_SHEET_DESIGNS.length-1,Number.isFinite(+v)?+v|0:0))}
function bedSheetSprite(v){const idx=bedSheetIndex(v);if(!spr55Ready('cama'))return null;
 if(idx===0)return SPR55.cama;if(_bedSheetCache[idx])return _bedSheetCache[idx];
 const img=SPR55.cama,cv=document.createElement('canvas');cv.width=img.naturalWidth||img.width;cv.height=img.naturalHeight||img.height;
 const c=cv.getContext('2d');c.drawImage(img,0,0);
 try{const data=c.getImageData(0,0,cv.width,cv.height),d=data.data,t=BED_SHEET_DESIGNS[idx].rgb;
  for(let i=0;i<d.length;i+=4){const r=d[i],g=d[i+1],b=d[i+2];
   if(d[i+3]>20&&b>r+25&&b>g+8){const f=Math.max(.42,Math.min(1.18,(b-62)/104));
    d[i]=Math.min(255,t[0]*f);d[i+1]=Math.min(255,t[1]*f);d[i+2]=Math.min(255,t[2]*f)}}
  c.putImageData(data,0,0)}catch(e){}
 _bedSheetCache[idx]=cv;return cv}
function bedDesignBtnEl(){let el=$('bedDesignBtn');if(el)return el;
 el=document.createElement('button');el.id='bedDesignBtn';el.className='storage-menu-btn';
 el.setAttribute('aria-label','Cambiar diseño');el.title='Cambiar diseño';
 el.style.cssText='position:absolute;display:none;z-index:3;pointer-events:auto';
 el.innerHTML='<svg viewBox="0 0 24 24" width="22" height="22"><circle cx="8" cy="8" r="3.2" fill="#d90429"/><circle cx="16" cy="8" r="3.2" fill="#2ea043"/><circle cx="8" cy="16" r="3.2" fill="#7b3fb4"/><circle cx="16" cy="16" r="3.2" fill="#f07d1a"/></svg>';
 const tip=document.createElement('span');tip.className='storage-menu-tip';tip.textContent='Cambiar diseño';el.appendChild(tip);
 el.onmouseover=()=>{tip.style.display='block'};el.onmouseleave=()=>{tip.style.display='none'};
 el.onclick=ev=>{ev.stopPropagation();const i=bedAt(moveBtnPos[0],moveBtnPos[1]);if(i<0)return;
  const bed=placedBeds[i];hideDismantle();openBedDesignWin(bed)};
 $('wrap').appendChild(el);return el}
function showBedDesignBtn(cx,top){const el=bedDesignBtnEl(),wr=$('wrap').getBoundingClientRect();
 el.style.left=((cx-camX)/VW*wr.width+53)+'px';el.style.top=top+'px';el.style.display='flex'}
function hideBedDesignBtn(){const el=$('bedDesignBtn');if(el)el.style.display='none'}
function buildBedDesignGrid(){const g=$('bedDesignGrid');if(!g)return;g.innerHTML='';
 BED_SHEET_DESIGNS.forEach((def,i)=>{const b=document.createElement('button');
  b.className='paint-swatch';b.dataset.design=i;b.setAttribute('aria-label',def.n);
  const cv=document.createElement('canvas');cv.width=54;cv.height=96;
  const c=cv.getContext('2d');c.imageSmoothingEnabled=false;const spr=bedSheetSprite(i);
  if(spr)c.drawImage(spr,0,0,54,96);else{c.fillStyle='rgb('+def.rgb.join(',')+')';c.fillRect(5,28,44,62)}
  b.appendChild(cv);
  b.onclick=()=>{if(!bedDesignTarget)return;bedDesignTarget.sabana=i;updateBedDesignSel();
   if(sleepWinOpen)drawSleepBedCv();if(typeof sPickup==='function')sPickup()};
  g.appendChild(b)})}
function updateBedDesignSel(){const g=$('bedDesignGrid');if(!g||!bedDesignTarget)return;
 g.querySelectorAll('.paint-swatch').forEach(b=>b.classList.toggle('sel',+b.dataset.design===bedSheetIndex(bedDesignTarget.sabana)))}
function openBedDesignWin(bed){if(!bed)return;if(typeof hideGameTooltips==='function')hideGameTooltips();
 bedDesignTarget=bed;bedDesignWinOpen=true;buildBedDesignGrid();updateBedDesignSel();
 const el=$('bedDesignWin');if(el)el.hidden=false}
function closeBedDesignWin(){bedDesignWinOpen=false;bedDesignTarget=null;const el=$('bedDesignWin');if(el)el.hidden=true}
try{$('bedDesignClose').onclick=()=>closeBedDesignWin();$('bedDesignConfirm').onclick=()=>closeBedDesignWin()}catch(e){}
try{$('bedDesignWin').addEventListener('mousedown',e=>{if(e.target.id==='bedDesignWin')closeBedDesignWin()})}catch(e){}
function drawSleepBedCv(){const cv=$('sleepBedCv');if(!cv)return;const c=cv.getContext('2d');c.imageSmoothingEnabled=false;c.clearRect(0,0,cv.width,cv.height);const spr=bedSheetSprite(sleepBed?sleepBed.sabana:0);if(spr){c.drawImage(spr,20,14,56,164);return}const def=BED_SHEET_DESIGNS[bedSheetIndex(sleepBed?sleepBed.sabana:0)];c.fillStyle='#6b4423';c.fillRect(18,12,60,168);c.fillStyle='#efe0bd';c.fillRect(24,18,48,156);c.fillStyle='#fff8e8';c.fillRect(29,24,38,34);c.fillStyle='rgb('+def.rgb.join(',')+')';c.fillRect(24,66,48,108)}
function openSleepWin(){if(typeof hideGameTooltips==='function')hideGameTooltips();
 /* Al abrir la ventanita de mi cama saco la captura REAL de lo que
    hay alrededor, antes de dormir y sin pantalla negra. Queda
    temporal: si cierro sin dormir o sigo sin guardar, se elimina. */
 sleepThumbPend='';sleepThumbPendSmall='';
 try{if(sleepBed&&typeof survThumbReal==='function'){const _bt=bedTiles(sleepBed.tx,sleepBed.ty,sleepBed.rot);
  const _bcx=(_bt[0][0]+_bt[1][0])/2*T+16,_bcy=(_bt[0][1]+_bt[1][1])/2*T+16;
  sleepThumbPend=survThumbReal(_bcx,_bcy)||survThumbReal(_bcx,_bcy,320,180,.6);
  sleepThumbPendSmall=survThumbReal(_bcx,_bcy,160,90,.6)||sleepThumbPend}}catch(e){}
 sleepWinOpen=true;sleepSetHours(sleepHours);sleepSetSpeed(sleepSpeed);const _su=$('sleepUp'),_sd=$('sleepDown');if(_su)_su.style.display='';if(_sd)_sd.style.display='';drawSleepBedCv();$('sleepWin').hidden=false}
function closeSleepWin(){sleepWinOpen=false;$('sleepWin').hidden=true;if(!sleepSeq){sleepThumbPend='';sleepThumbPendSmall=''}}
function sleepSetHours(h){sleepHours=Math.max(1,Math.min(4,Number.isFinite(+h)?Math.round(+h):4));const el=$('sleepHoursTxt');if(el)el.textContent=sleepHours+(sleepHours===1?' HORA':' HORAS')} /* elijo dormir de 1 a 4 horas */
function sleepSetSpeed(v){sleepSpeed=+v===5?5:3;if(sleepSeq&&sleepSeq.phase==='sleep')sleepSeq.speed=sleepSpeed;
 document.querySelectorAll('[data-sleep-speed]').forEach(b=>b.classList.toggle('sel',+b.dataset.sleepSpeed===sleepSpeed));
 const sh=document.querySelector('.sleep-hint');if(sh)sh.textContent='Al dormir, el tiempo pasa '+sleepSpeed+' veces más rápido';
 if(typeof sleepWakeBtnUpdate==='function')sleepWakeBtnUpdate()}
function sleepHealTotal(){return diff==='FACIL'?65:diff==='DIFICIL'?35:50} /* cura total de mi descanso segun dificultad */
function bedSideTile(b){const tiles=bedTiles(b.tx,b.ty,b.rot);let best=null,bd=1e9;for(const[tx,ty]of tiles)for(const[dx,dy]of[[0,-1],[0,1],[-1,0],[1,0]]){const x=tx+dx,y=ty+dy;if(bedAt(x,y)>=0)continue;const t=M[y]&&M[y][x];if(!(WALK_T.includes(t)||floorAt(x,y)>0))continue;const d=Math.hypot(x*T+16-P.x,y*T+16-P.y);if(d<bd){bd=d;best=[x,y]}}return best||[b.tx,b.ty]}
/* Duermo de 1 a 4 horas, a x3 o x5, viendo mi base: el mundo sigue
   corriendo y los zombis llegan y atacan. Despierto si rompen algo,
   si me hieren o, al aire libre, si un zombi se acerca. Solo E o A
   me despierta a mano, en cualquier momento; ESC solo abre mi
   pausa. Al cumplir mi tiempo despierto y mi velocidad vuelve a
   la normal. Mi cura total depende de la dificultad y se completa
   si duermo 1 hora, elija 1 o 4 horas. */
const SLEEP_HOURS=4,SLEEP_RATE=3,SLEEP_MIN_WAKE_MIN=60,SLEEP_WAIT_MIN=180;
function sleepWakeBtnEl(){let wrap=$('sleepWakeWrap');if(wrap)return wrap;
 wrap=document.createElement('div');wrap.id='sleepWakeWrap';
 wrap.style.cssText='position:absolute;left:50%;top:0;transform:translate(-50%,-100%);z-index:60;display:none;flex-direction:column;align-items:center;gap:5px;pointer-events:none';
 const speeds=document.createElement('div');speeds.id='sleepWakeSpeeds';
 speeds.style.cssText='display:flex;gap:6px;pointer-events:auto';
 [3,5].forEach(v=>{const b=document.createElement('button');b.type='button';b.textContent='x'+v;
  b.title='Velocidad x'+v;b.setAttribute('aria-label','Velocidad x'+v);b.dataset.sleepSpeed=v;
  b.style.cssText='width:34px;height:24px;padding:0;background:#efe0bd;color:#4a2f14;border:2px solid #6b4423;border-radius:7px;font:700 12px Oswald,sans-serif;cursor:pointer;box-shadow:0 2px 0 rgba(42,29,18,.4)';
  b.onclick=e=>{e.preventDefault();e.stopPropagation();sleepSetSpeed(v)};speeds.appendChild(b)});
 const el=document.createElement('div');el.id='sleepWakeBtn';
 el.style.cssText='background:#efe0bd;color:#4a2f14;border:3px solid #6b4423;border-radius:10px;padding:7px 16px;font:700 14px Oswald,sans-serif;box-shadow:0 4px 0 rgba(42,29,18,.4);white-space:nowrap';
 wrap.appendChild(speeds);wrap.appendChild(el);$('wrap').appendChild(wrap);return wrap}
function sleepWakeBtnUpdate(){const wrap=sleepWakeBtnEl();const el=$('sleepWakeBtn');const s=sleepSeq;
 if(!s||s.phase!=='sleep'||(typeof st!=='undefined'&&st==='pause')){wrap.style.display='none';return}
 wrap.style.display='flex';
 const tecla=(typeof dev!=='undefined'&&dev==='pad')?'A':'E';
 el.textContent=tecla+' · DESPERTAR';
 el.style.opacity='1';
 wrap.querySelectorAll('[data-sleep-speed]').forEach(b=>{const on=+b.dataset.sleepSpeed===(s.speed||sleepSpeed);
  b.style.background=on?'#ffd166':'#efe0bd';b.style.opacity=on?'1':'.72';b.style.outline=on?'2px solid #4a2f14':'none'});
 /* Justo encima de mi cama, sin taparla ni taparme: centro sobre su
    huella y subo todo el cartel por encima de su borde superior. */
 const host=$('wrap'),tiles=bedTiles(s.bed.tx,s.bed.ty,s.bed.rot);
 const bx=(Math.min(tiles[0][0],tiles[1][0])*T-camX),by=(Math.min(tiles[0][1],tiles[1][1])*T-camY);
 const bw=(Math.abs(tiles[0][0]-tiles[1][0])+1)*T;
 const sx=(host.clientWidth||VW)/VW,sy=(host.clientHeight||VH)/VH;
 wrap.style.left=Math.round((bx+bw/2)*sx)+'px';
 wrap.style.top=Math.max(58,Math.round(by*sy)-8)+'px'}
function sleepSnapshotWalls(bed){const set=new Set();
 for(let dy=-14;dy<=14;dy++)for(let dx=-14;dx<=14;dx++){const tx=bed.tx+dx,ty=bed.ty+dy,t=M[ty]&&M[ty][tx];
  if(t===90||t===92||t===93)set.add(tx+','+ty)}
 return set}
function startSleep(){/* Uso la captura REAL que saque al abrir la
   ventanita de mi cama; nada improvisado para la ranura. */
  const _thumb=sleepThumbPend,_thumbSmall=sleepThumbPendSmall;
  sleepThumbPend='';sleepThumbPendSmall='';
  closeSleepWin();const side=bedSideTile(sleepBed);
  sleepSeq={phase:'walk',t:0,bed:sleepBed,hours:sleepHours,speed:sleepSpeed,side,applied:false,thumb:_thumb,thumbSmall:_thumbSmall,sleptMin:0,healed:0,hpLast:P.hp,reason:'',complete:false};
  hideDismantle()}
function sleepBegin(){const s=sleepSeq;if(!s)return;
 s.phase='sleep';s.t=0;s.sleptMin=0;s.healed=0;s.hours=Math.max(1,Math.min(4,s.hours||sleepHours||4));s.speed=s.speed===5?5:3;sleepSpeed=s.speed;s.hpLast=P.hp;
 s.outdoor=!(typeof insidePlayerBase==='function'&&insidePlayerBase(s.bed.tx,s.bed.ty));
 s.walls=sleepSnapshotWalls(s.bed);
 const tiles=bedTiles(s.bed.tx,s.bed.ty,s.bed.rot);
 P.x=(tiles[0][0]+tiles[1][0])/2*T+16;P.y=(tiles[0][1]+tiles[1][1])/2*T+16;
 sleepMute=false;document.body.classList.remove('sleeping');
 const fade=$('sleepFade');if(fade)fade.style.opacity='0';
 sleepWakeBtnUpdate()}
function sleepThinZombies(){/* Los zombis que no enfrente quedan menos:
   al despertar, la mitad de los que estan lejos se va. Los que
   estan pegados a mi base se quedan, esos si los tengo encima. */
 let quitados=0;
 for(let i=Z.length-1;i>=0;i--){const z=Z[i];
  if(z.dead||z.vaga)continue;
  if(Math.hypot(z.x-P.x,z.y-P.y)>6*T&&Math.random()<.5){Z.splice(i,1);quitados++}}
 return quitados}
function sleepWake(reason){const s=sleepSeq;if(!s||s.phase==='wake')return;
 s.reason=reason||'manual';s.complete=s.sleptMin>=(s.hours||SLEEP_HOURS)*60-1;
 s.speed=1; /* al despertar corto mi x3/x5: mi mundo vuelve a su velocidad normal */
 sleepLastReason=s.reason;sleepLastSleptMin=Math.round(s.sleptMin);
 if(s.sleptMin>=SLEEP_MIN_WAKE_MIN){const falta=Math.max(0,sleepHealTotal()-(s.healed||0));P.hp=Math.min(100,P.hp+falta);s.healed=(s.healed||0)+falta} /* al cumplir 1 hora completo mi cura de dificultad, duerma 1 o 4 */
 sleepThinZombies();
 s.phase='wake';s.t=0;sleepWakeBtnUpdate();
 const msg=s.complete?('DESPIERTAS TRAS '+(s.hours||4)+((s.hours||4)===1?' HORA':' HORAS')):
  s.reason==='roto'?'¡ROMPIERON ALGO! TE DESPIERTAS':
  s.reason==='herido'?'¡TE HIRIERON! TE DESPIERTAS':
  s.reason==='ruido'?'UN RUIDO CERCA TE DESPIERTA':'TE DESPIERTAS';
 if(typeof toast==='function')toast(msg)}
function sleepWakeManual(){const s=sleepSeq;
 if(!s||s.phase!=='sleep')return false;
 sleepWake('manual');return true} /* despierto a mano en cualquier momento, termine o no mi tiempo */
function sleepCheckWake(){const s=sleepSeq;if(!s||s.phase!=='sleep')return false;
 if(P.dead){sleepSeq=null;sleepWakeBtnUpdate();return true}
 if(P.hp<s.hpLast-.5){sleepWake('herido');return true}
 if(s.walls)for(const k of s.walls){const[tx,ty]=k.split(',').map(Number);
  const t=M[ty]&&M[ty][tx];
  if(t!==90&&t!==92&&t!==93){sleepWake('roto');return true}}
 if(s.outdoor&&s.sleptMin>10&&Z.some(z=>!z.dead&&Math.hypot(z.x-P.x,z.y-P.y)<=4.5*T)){
  sleepWake('ruido');return true}
 return false}
/* Mi mundo dormido: tres subpasos normales por fotograma. El reloj,
   el hambre, los zombis y mi base avanzan x3 y los veo llegar; yo
   no me muevo, no disparo y no abro ninguna ventana ni el mapa. */
function sleepWorldTick(dt){const s=sleepSeq;if(!s||s.phase!=='sleep')return;
 const _meta=(s.hours||SLEEP_HOURS)*60;
 if(s.sleptMin>=_meta){s.sleptMin=_meta;sleepWake('completo');return} /* si ya cumpli mi tiempo no avanzo ni un subpaso mas a x3/x5 */
 for(let i=0;i<(s.speed===5?5:SLEEP_RATE);i++){
  if(!sleepSeq||sleepSeq.phase!=='sleep')return;
  const _rate=(typeof DAY_RATE!=='undefined'?DAY_RATE:4/3);
  const _faltaMin=_meta-s.sleptMin;
  const _dt=Math.min(dt,_faltaMin/_rate); /* mi ultimo subpaso se recorta justo al cumplir mi tiempo */
  if(_dt<=0){sleepWake('completo');return}
  const dMin=_dt*_rate;
  s.sleptMin=Math.min(_meta,s.sleptMin+dMin);
  const _cura=sleepHealTotal()/((s.hours||4)*60)*dMin;s.healed=(s.healed||0)+_cura;P.hp=Math.min(100,P.hp+_cura); /* reparto mi cura total en las horas elegidas */
  if(typeof K!=='undefined'){K.l=K.r=K.u=K.d=K.sh=0}
  if(typeof PD!=='undefined'){PD.x=PD.y=PD.fire=PD.run=0}
  md=0;
  updWorld(_dt);
  const tiles=bedTiles(s.bed.tx,s.bed.ty,s.bed.rot);
  if(!P.dead){P.x=(tiles[0][0]+tiles[1][0])/2*T+16;P.y=(tiles[0][1]+tiles[1][1])/2*T+16}
  if(sleepCheckWake())return;
  s.hpLast=P.hp;
  if(s.sleptMin>=_meta){sleepWake('completo');return}
 }
 sleepWakeBtnUpdate()}
/* Cuando me acuesto, abro mi misma ventanita de guardar de siempre,
   con su diseno y las imagenes de cada ranura, sobre mi base a la
   vista. Mi boton VOLVER me deja seguir sin guardar y a dormir. */
function closeSleepSaveWin(){sleepSaveWinOpen=false;sleepSaveSlotPend=-1;const el=$('survSave');if(el&&typeof survSaveFrom!=='undefined'&&survSaveFrom==='sleep')el.hidden=true;const pop=$('overwritePop');if(pop)pop.hidden=true}
function openSleepSaveWin(){sleepSaveWinOpen=true;sleepSaveSlotPend=-1;if(typeof openSurvSave==='function')openSurvSave('save','sleep')}
function finishSleepSaveChoice(){closeSleepSaveWin();if(sleepSeq){sleepSeq.thumb='';sleepSeq.thumbSmall=''}if(sleepSeq&&(sleepSeq.phase==='save'||sleepSeq.phase==='saved'))sleepBegin()}
function sleepSaveExtra(){if(!sleepSeq||sleepSeq.phase!=='save')return null;return{sleepWake:{bed:{tx:sleepSeq.bed.tx,ty:sleepSeq.bed.ty,rot:sleepSeq.bed.rot||0},side:[sleepSeq.side[0],sleepSeq.side[1]],pending:true,hours:sleepSeq.hours||sleepHours,speed:sleepSeq.speed||sleepSpeed},thumb:sleepSeq.thumb||null,thumbSmall:sleepSeq.thumbSmall||null}}
function sleepSlotSaved(){closeSleepSaveWin();if(sleepSeq&&sleepSeq.phase==='save'){sleepSeq.phase='saved';sleepSeq.t=0}}
/* Al cargar una partida guardada al acostarme, entro directo a
   dormir en mi cama con el tiempo rapido. Una partida vieja
   guardada ya dormida despierta como antes, difuminando el negro. */
function startLoadedSleepWake(w){if(!w||!w.bed||typeof w.bed.tx!=='number'||typeof w.bed.ty!=='number')return false;const bed=placedBeds.find(b=>b.tx===w.bed.tx&&b.ty===w.bed.ty&&(b.rot||0)===(w.bed.rot||0))||{tx:w.bed.tx,ty:w.bed.ty,rot:w.bed.rot||0};const side=(Array.isArray(w.side)&&typeof w.side[0]==='number'&&typeof w.side[1]==='number')?[w.side[0],w.side[1]]:bedSideTile(bed);const tiles=bedTiles(bed.tx,bed.ty,bed.rot);P.x=(tiles[0][0]+tiles[1][0])/2*T+16;P.y=(tiles[0][1]+tiles[1][1])/2*T+16;sleepBed=bed;closeSleepSaveWin();
 if(w.pending){sleepHours=Math.max(1,Math.min(4,w.hours||4));sleepSpeed=w.speed===5?5:3;sleepSeq={phase:'sleep',t:0,bed,hours:sleepHours,speed:sleepSpeed,side,applied:false,sleptMin:0,healed:0,hpLast:P.hp,reason:'',complete:false};sleepBegin();return true}
 sleepSeq={phase:'fadeIn',t:0,bed,hours:0,side,applied:true,crossed:!!w.crossed,loaded:true};sleepMute=true;document.body.classList.add('sleeping');$('sleepFade').style.opacity='1';return true}
function sleepTick(dt){const s=sleepSeq;if(!s)return;s.t+=dt;const fade=$('sleepFade');
 if(s.phase==='walk'){const tx=s.side[0]*T+16,ty=s.side[1]*T+16;const dx=tx-P.x,dy=ty-P.y,d=Math.hypot(dx,dy);if(d<5||s.t>4){P.x=tx;P.y=ty;const tiles=bedTiles(s.bed.tx,s.bed.ty,s.bed.rot);P.x=(tiles[0][0]+tiles[1][0])/2*T+16;P.y=(tiles[0][1]+tiles[1][1])/2*T+16;s.phase='lie';s.t=0}else{mv(P,dx/d*105*dt,0);mv(P,0,dy/d*105*dt);P.ph+=dt*9;P.dir=Math.abs(dx)>Math.abs(dy)?(dx>0?1:3):(dy>0?2:0);P.mvx=dx/d;P.mvy=dy/d}return}
 if(s.phase==='lie'){if(s.t>=1.2){s.phase='save';s.t=0;openSleepSaveWin()}return}
 if(s.phase==='save'){if(!sleepSaveWinOpen)openSleepSaveWin();return}
 if(s.phase==='saved'){if(s.t>=0.9)finishSleepSaveChoice();return}
 if(s.phase==='sleep'){sleepWorldTick(dt);if(sleepSeq&&sleepSeq.phase==='sleep')sleepWakeBtnUpdate();return} /* mi cartel sigue justo encima de mi cama si cambia mi camara */
 if(s.phase==='fadeIn'){if(s.t===dt){sleepMute=false;if(typeof setRainSound==='function')setRainSound()}fade.style.opacity=String(Math.max(0,1-s.t/1));if(s.t>=1){fade.style.opacity='0';document.body.classList.remove('sleeping');s.phase='wake';s.t=0}return}
 if(s.phase==='wake'){if(s.t>=1.2){P.x=s.side[0]*T+16;P.y=s.side[1]*T+16;sleepReadyAt=sleepTotalMin()+SLEEP_WAIT_MIN;const crossed=s.crossed;sleepSeq=null;sleepWakeBtnUpdate();if(crossed)toast('DÍA '+survDay)}return}}
function sleepEyesOpen(){if(!sleepSeq)return true;if(sleepSeq.phase==='lie')return sleepSeq.t<2;if(sleepSeq.phase==='wake')return sleepSeq.t>=1;return false}
function tryBedInteract(chosen){if(st!=='play'||gameMode!=='supervivencia'||inCave||sleepSeq||sleepWinOpen||moveObj)return false;let best=chosen?placedBeds.indexOf(chosen):-1,bd=chosen?0:1e9;if(!chosen)placedBeds.forEach((b,i)=>{for(const[tx,ty]of bedTiles(b.tx,b.ty,b.rot)){const d=Math.hypot(tx*T+16-P.x,ty*T+16-P.y);if(d<bd){bd=d;best=i}}});if(best<0||bd>2.4*T)return false;if(sleepTotalMin()<sleepReadyAt){const _falta=Math.max(1,Math.ceil(sleepReadyAt-sleepTotalMin()));showSign('YA ESTÁS DESCANSADO · PODRÁS DORMIR EN '+Math.floor(_falta/60)+' H '+(_falta%60)+' MIN',P.x,P.y-44);return true} /* con enemigos cerca si puedo acostarme: me despiertan si rompen algo o me hieren */sleepBed=placedBeds[best];openSleepWin();return true}
try{const _bloqueaDormido=e=>{if(typeof sleepSeq==='undefined'||!sleepSeq||sleepSeq.phase!=='sleep')return;
  if(e.target&&e.target.closest&&e.target.closest('#sleepWakeWrap'))return;
  if(typeof st!=='undefined'&&st==='pause'&&e.target&&e.target.closest&&e.target.closest('#pause,#controls,#options,#help,#exit'))return; /* en pausa solo uso mi menu de pausa */
  e.preventDefault();e.stopPropagation()};
 document.addEventListener('mousedown',_bloqueaDormido,true);
 document.addEventListener('click',_bloqueaDormido,true);
 document.addEventListener('contextmenu',_bloqueaDormido,true)}catch(e){}
try{$('sleepClose').onclick=()=>closeSleepWin();$('sleepBtn').onclick=()=>startSleep();$('sleepUp').onclick=()=>sleepSetHours(sleepHours+1);$('sleepDown').onclick=()=>sleepSetHours(sleepHours-1);document.querySelectorAll('#sleepWin [data-sleep-speed]').forEach(b=>b.onclick=()=>sleepSetSpeed(+b.dataset.sleepSpeed));$('sleepWin').addEventListener('wheel',e=>{e.preventDefault();sleepSetHours(sleepHours+(e.deltaY<0?1:-1))},{passive:false})}catch(e){}
let torchPickLatch=false;function buildTick(dt){_bloquearClicColocableSobrePuerta();torchTick();if(typeof barrilTick==='function')barrilTick(dt||0);if(typeof rioBotellaTick==='function')rioBotellaTick(dt||0);if(typeof armarioTick==='function')armarioTick(dt||0);bedTick();mesaTick();hornoTick();if(typeof cocinaTick==='function')cocinaTick();storageTick();furnaceProdTick();if(typeof fogataTick==='function')fogataTick();if(typeof banderaTick==='function')banderaTick();moveTick();constructTick();updateConstructBtn();
 /* Reparar: en modo construir, junto a un muro derribado (91) aparece
    el cartel de reparación con el coste de su material. */
 if(typeof constructMode!=='undefined'&&constructMode&&st==='play'&&!inCave&&!repairAnim){let _found=null;const _px=Math.floor(P.x/T),_py=Math.floor(P.y/T);
  for(let dy=-2;dy<=2&&!_found;dy++)for(let dx=-2;dx<=2;dx++){const cx=_px+dx,cy=_py+dy;if(M[cy]&&M[cy][cx]===91&&isWallHole(cx,cy)){_found=[cx,cy];break}}
  if(_found){if(!repairTarget||repairTarget[0]!==_found[0]||repairTarget[1]!==_found[1])showRepairSign(_found[0],_found[1])}
  else if(repairTarget)hideRepairSign()}{const menuAbierto=st!=='play'||invOpen||anyOverlayOpen();const ptx=Math.floor(P.x/T),pty=Math.floor(P.y/T);if(menuAbierto||(dismantleTarget&&dismantleFrom&&Math.max(Math.abs(ptx-dismantleFrom[0]),Math.abs(pty-dismantleFrom[1]))>1)){hideDismantle()}}if(trapoMode&&md&&!cleanBusy&&!_mouseOverUI)trapoShowClean();if(cleanTarget){const[tx,ty]=cleanTarget;const menuAbierto=st!=='play'||invOpen||anyOverlayOpen();if(menuAbierto||!trapoMode||Math.hypot(tx-Math.floor(P.x/T),ty-Math.floor(P.y/T))>3.5)hideClean();else updateCleanPos()}if(st==='play'&&gameMode==='supervivencia'&&!inCave&&!torchMode){if(md&&!torchPickLatch&&!_mouseOverUI){torchPickLatch=true;const[tx,ty]=buildTileAtMouse();const i=torchAt(tx,ty);if(i>=0&&placedTorches[i].lit===false&&Math.hypot(tx-Math.floor(P.x/T),ty-Math.floor(P.y/T))<=3){if(invAdd('antorcha',1)){if(placedTorches[i].lit!==false)P.torchLit=1;placedTorches.splice(i,1);sPickup()}else showSign('Inventario lleno',P.x,P.y-44)}}else if(!md)torchPickLatch=false}/* Ninguna ventana de objeto colocado se abre con clic izquierdo: solo E  */if(inCave){buildMode=false;doorMode=false;floorMode=null;buildLatch=false;if(typeof hideDismantle==='function')hideDismantle();return}floorTick();if(dismantleTarget){const[dx,dy]=dismantleTarget;const ptx=Math.floor(P.x/T),pty=Math.floor(P.y/T);const menuAbierto=st!=='play'||invOpen||anyOverlayOpen();const _hammerWall=dismantleKind==='wall'&&hammerEquipped()&&Math.max(Math.abs(dx-ptx),Math.abs(dy-pty))<=2;const _ddx=(dismantleKind==='mesa'||dismantleKind==='horno'||dismantleKind==='cocina')?Math.min(Math.abs(dx-ptx),Math.abs(dx+1-ptx)):Math.abs(dx-ptx); /* mesa/horno: distancia al tile mas cercano de los dos */if(menuAbierto||(!constructMode&&!_hammerWall&&!dismantlePadOpts&&!dismantleMouseOpts&&dismantleKind!=='horno'&&dismantleKind!=='mesa'&&dismantleKind!=='cocina'&&dismantleKind!=='barril'&&dismantleKind!=='armario'&&dismantleKind!=='bed')||Math.max(_ddx,Math.abs(dy-pty))>2||(!_hammerWall&&dismantleFrom&&(dismantleFrom[0]!==ptx||dismantleFrom[1]!==pty)))hideDismantle()}repairTick();wallRepairTick();updateRotateHint();doorTick();if(repairSignT>0){if(repairTarget&&!repairNear(repairTarget[0],repairTarget[1]))hideRepairSign();repairSignT-=1/60;repairSignAge+=1/60;const el=$('repairSign');if(el&&!el.hidden)el.style.opacity=String(Math.min(repairSignAge/.3,repairSignT/.5,1));if(repairSignT<=0)hideRepairSign()}if(buildMsgT>0){buildMsgT=Math.max(0,buildMsgT-1/60);buildMsgAge+=1/60}if(gameMode!=='supervivencia'){buildMode=false;return}if(!buildMode||st!=='play'){buildLatch=false;return}/* ya no hace falta martillo equipado en mano */
 const down=md&&(dev==='kb'||(typeof PD!=='undefined'&&PD.placeClick));if(!down){buildLatch=false;wallLast='';return}const[tx,ty]=buildTileAtMouse();const _wk=tx+','+ty;if(buildLatch&&wallLast===_wk)return;buildLatch=true;wallLast=_wk;if(_sobrePuerta(tx,ty))return; /* mi muro no se coloca sobre una puerta ni la abre: previa roja y cartelito */const n=invCount(buildItem);
 if(n<1){setBuildMsg('NECESITAS UN MURO');return}
 const _ptx=Math.floor(P.x/T),_pty=Math.floor(P.y/T);if(Math.hypot(tx-_ptx,ty-_pty)>5){setBuildMsg('DEBES CONSTRUIR CERCA O EN UN TERRENO SIN OBSTÁCULOS');return}
 if(!tileBuildable(tx,ty)&&!_gapTile(tx,ty)&&!_wideOk(tx,ty)&&!_profileOk(tx,ty)&&!_wallReplaceOk(tx,ty)){setBuildMsg('DEBES CONSTRUIR CERCA O EN UN TERRENO SIN OBSTÁCULOS');return}
 const _wasWall=M[ty][tx]===90;const _bm=WALL_ITEM_MAT[buildItem]||'madera';
 /* Reemplazar un muro del mismo material solo cambia la rotación (como
    antes, sin gastar ítem ni resetear vida si ya está en esa rotación);
    reemplazar por otro material sí consume el ítem nuevo. */
 const _effRot=wallEffectiveRot(tx,ty);
 if(_wasWall&&wallMatAt(tx,ty)===_bm&&(wallRot[tx+','+ty]||0)===_effRot)return;
 const _sameMat=_wasWall&&wallMatAt(tx,ty)===_bm;
 if(M[ty][tx]>=94&&M[ty][tx]<=97)floorUnder[tx+','+ty]=M[ty][tx]; /* la baldosa queda bajo el muro */
 M[ty][tx]=90;wallMat[tx+','+ty]=_bm;
 if(!_sameMat){wallMax[tx+','+ty]=_bm==='madera'?Math.round(90+Math.random()*70):WALL_MAT[_bm].hp;wallHp[tx+','+ty]=wallMax[tx+','+ty]}
 wallRot[tx+','+ty]=_effRot;delete wallOff[tx+','+ty];paintTile(tx,ty);paintTile(tx-1,ty);paintTile(tx+1,ty);paintTile(tx,ty-1);paintTile(tx,ty+1);if(!_sameMat)invRemove(buildItem,1);wallHitSound(_bm,false);sPickup();P.useT=.3;P.useKind='pick';if(invCount(buildItem)<=0)buildMode=false}

let repairTarget=null;
let _mouseOverUI=false;try{document.addEventListener('mousemove',e=>{try{_mouseOverUI=!!(e.target&&e.target.closest&&e.target.closest('#hotbar,.hud,#itemFeed,#repairSign,#rotateHint,button,.ov'))}catch(err){}})}catch(e){}
function hideRotateHint(){const el=$('rotateHint');if(el)el.hidden=true}
function hideGameTooltips(){if(typeof hideSign==='function')hideSign(); /* el cartelito del terreno (inventario lleno y demas) se oculta al abrir cualquier ventana */if(typeof closeDiscard==='function')closeDiscard(); /* al abrir cualquier menú el cartel DESCARTAR se oculta, como los tooltips */hideRotateHint();['hbTip','godTip','godBarTip','craftTip','invTip','chestTip'].forEach(id=>{const el=$(id);if(el)el.hidden=true});if(typeof hideDismantle==='function')hideDismantle();if(typeof hideRepairSign==='function')hideRepairSign()}
function updateRotateHint(){const el=$('rotateHint');if(!el)return;if((!buildMode&&!floorMode&&!doorMode&&!mesaMode&&!bedMode&&!(typeof moveObj!=='undefined'&&moveObj&&(moveObj.kind==='mesa'||moveObj.kind==='bed')))||st!=='play'||invOpen||_mouseOverUI||anyOverlayOpen()){el.hidden=true;return}const _rt=$('rotateHintTxt');if(_rt){if(doorMode){const[tx,ty]=buildTileAtMouse();const r=doorEffectiveRot(tx,ty);_rt.textContent=r===1?'PERFIL IZQUIERDA':r===2?'PERFIL DERECHA':'FRONTAL'}else if(buildMode)_rt.textContent=buildRot===1?'PERFIL':'FRONTAL';else _rt.textContent='ROTAR'}/* Con mi mando activo muestro LB y RB; con raton y teclado, coma, punto y mi ruedita. Nunca las dos pistas a la vez. */const _pad=(typeof dev!=='undefined'&&dev==='pad');const _kb=$('rotateHintKb'),_pd=$('rotateHintPad');if(_kb)_kb.hidden=_pad;if(_pd){_pd.hidden=!_pad;if(_pad&&!_pd.firstChild&&typeof padBtnCanvas==='function'&&typeof PAD_BIND!=='undefined'){_pd.appendChild(padBtnCanvas(PAD_BIND.prev));_pd.appendChild(padBtnCanvas(PAD_BIND.next))}}el.style.left=Math.min(innerWidth-330,(mx+18)/VW*innerWidth)+'px';el.style.top=Math.max(4,(my-46)/VH*innerHeight)+'px';el.hidden=false}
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
 if(t===19||t===37||t===39||t===40||t===43||t===100)return 'agua';
 if([0,1,6,7,11,12,13,16,20,32,41,44,48,49,50,54,55,58,59,60,94,95,96,97].includes(t))return 'suelo';
 return 'obstaculo';
}
function _tileBlockedByEntity(tx,ty){
 const cx=tx*T+16,cy=ty*T+16;
 if(_playerOnTile(tx,ty))return true;
 for(const z of Z)if(!z.dead&&Math.hypot(z.x-cx,z.y-cy)<26)return true;
 return false;
}
function _gapTile(tx,ty){
 if(!M[ty]||tx<1||ty<1||tx>=MW-1||ty>=MH-1)return false;
 if(_playerOnTile(tx,ty))return false;
 if(!_tileBuildSafe(tx,ty))return false;
 if(M[ty][tx]===91)return true;
 if(![0,1,6,7,11,12,13,16,20,32,41,44,48,49,50,54,55,58,59,60,94,95,96,97].includes(M[ty][tx]))return false;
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
 if(wallEffectiveRot(tx,ty)!==3)return false;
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
 if(_playerOnTile(tx,ty))return false;
 if(tileKind(tx,ty)!=='valla')return false;
 if(!_tileBuildSafe(tx,ty))return false;
 if(Math.hypot(tx-Math.floor(P.x/T),ty-Math.floor(P.y/T))>5)return false;
 return true;
}
function _profileOk(tx,ty){
 if(wallEffectiveRot(tx,ty)!==1)return false;
 return _wallReplaceOk(tx,ty);
}
function _narrowPatch(tx,ty){
 if(_playerOnTile(tx,ty))return null;
 if(_bridgeKind(tx,ty)!=='narrow')return null;
 if(!_tileBuildSafe(tx,ty))return null;
 if(![0,1,6,7,11,12,13,16,20,32,41,44,48,49,50,54,55,58,59,60,94,95,96,97].includes(M[ty][tx]))return null;
 const below=_wallAt(tx-1,ty+1)||_wallAt(tx+1,ty+1);
 const above=_wallAt(tx-1,ty-1)||_wallAt(tx+1,ty-1);
 return{dx:0,dy:below?3:above?-3:0};
}
function _narrowHole(tx,ty){
 if(inCave||tx<1||ty<1||tx>=MW-1||ty>=MH-1)return false;
 if(_playerOnTile(tx,ty))return false;
 if(!_tileBuildSafe(tx,ty))return false;
 if(![0,1,6,7,11,12,13,16,20,32,41,44,48,49,50,54,55,58,59,60,94,95,96,97].includes(M[ty][tx]))return false;
 return _bridgeKind(tx,ty)==='narrow';
}
function _fallenRepair(tx,ty){if(inCave||tx<1||ty<1||tx>=MW-1||ty>=MH-1||M[ty][tx]!==91)return false;if(_playerOnTile(tx,ty))return false;if(!_tileBuildSafe(tx,ty))return false;return M[ty][tx-1]===90||M[ty][tx+1]===90||M[ty-1][tx]===90||M[ty+1][tx]===90}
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
function repairTick(){if(!repairAnim)return;repairAnim.t-=1/60;repairAnim.hit-=1/60;P.useT=Math.max(0,repairAnim.t);P.useKind='repair';if(repairAnim.hit<=0){repairAnim.hit=.8;wallHitSound(wallMatAt(repairAnim.tx,repairAnim.ty),false)}if(repairAnim.t>0)return;const tx=repairAnim.tx,ty=repairAnim.ty;repairAnim=null;P.useT=0;if(!isWallHole(tx,ty))return;const _rm=wallMatAt(tx,ty),_ri=WALL_MAT[_rm];if(invCount(_ri.repair)<_ri.repairN){showSign('Te falta material para reparar',P.x,P.y-44);return}invRemove(_ri.repair,_ri.repairN);M[ty][tx]=(M[ty][tx]===91&&wallFallenKind[tx+','+ty]==='puerta')?92:90;delete wallFallenKind[tx+','+ty];if(typeof wallAsh!=='undefined')delete wallAsh[tx+','+ty];wallMat[tx+','+ty]=_rm;if(!(M[ty][tx]===92&&(wallRot[tx+','+ty]===1||wallRot[tx+','+ty]===2)))wallRot[tx+','+ty]=((M[ty][tx-1]===90&&!wallRot[(tx-1)+','+ty])||(M[ty][tx+1]===90&&!wallRot[(tx+1)+','+ty]))?0:(((M[ty-1]&&M[ty-1][tx]===90&&wallRot[tx+','+(ty-1)])||(M[ty+1]&&M[ty+1][tx]===90&&wallRot[tx+','+(ty+1)]))?1:0);wallMax[tx+','+ty]=_rm==='madera'?Math.round(90+Math.random()*70):_ri.hp;wallHp[tx+','+ty]=wallMax[tx+','+ty];paintTile(tx,ty);paintTile(tx-1,ty);paintTile(tx+1,ty);paintTile(tx,ty-1);paintTile(tx,ty+1);playAU('hitWood');renderHotbar()}
try{$('repairSign').onclick=()=>{if(!repairTarget||repairAnim)return;if(!repairNear(repairTarget[0],repairTarget[1])){hideRepairSign();return}const _rm2=wallMatAt(repairTarget[0],repairTarget[1]),_ri2=WALL_MAT[_rm2];if(invCount(_ri2.repair)<_ri2.repairN){showSign('Necesitas '+_ri2.repairN+' x '+hbItem(_ri2.repair).n+' para reparar',P.x,P.y-44);hideRepairSign();return}const hi=hotbar.findIndex(s=>s&&s.id==='martillo');if(hi>=0){activeHand=hi;sel=hi;renderHotbar()}repairAnim={tx:repairTarget[0],ty:repairTarget[1],t:6,hit:0};hideRepairSign()}}catch(e){}

function drawBedAt(tx,ty,rot,cx,cy,alpha,design){const x=Math.round(tx*T-cx),y=Math.round(ty*T-cy);const w=rot?32:64,h=rot?64:32;
 X.save();X.globalAlpha=alpha;X.fillStyle='rgba(0,0,0,.25)';X.beginPath();X.ellipse(x+w/2,y+h-2,w/2-2,4,0,0,6.3);X.fill();X.restore();
 const _bedSpr=bedSheetSprite(design);if(_bedSpr){X.save();X.globalAlpha=alpha;X.translate(x+w/2,y+h/2);if(!rot)X.rotate(-Math.PI/2);X.imageSmoothingEnabled=false;X.drawImage(_bedSpr,-13,-28,26,56) /* cama contenida en mi huella: 56x26, no tapa de mas */;X.restore();return}
 X.save();X.globalAlpha=alpha;X.fillStyle='#6b4423';X.fillRect(x+4,y+3,w-8,h-6);X.fillStyle='#efe0bd';X.fillRect(x+7,y+6,w-14,h-12);const _def=BED_SHEET_DESIGNS[bedSheetIndex(design)];X.fillStyle='rgb('+_def.rgb.join(',')+')';if(rot)X.fillRect(x+7,y+25,w-14,h-32);else X.fillRect(x+25,y+6,w-32,h-12);X.fillStyle='#fff8e8';if(rot)X.fillRect(x+9,y+8,w-18,11);else X.fillRect(x+8,y+9,11,h-18);X.fillStyle='#d9c9a0';if(rot)X.fillRect(x+9,y+17,w-18,2);else X.fillRect(x+17,y+9,2,h-18);X.restore()}
/* Capa de mi sabana al dormir: no pinto ninguna sabana nueva.
   Recorto la franja donde ya va la sabana azul de mi cama y
   redibujo solo esa franja del mismo sprite de mi cama encima de
   mi mitad inferior, para que mi sprite quede debajo de la sabana
   que mi cama ya trae, separado por capas. */
function drawBedBlanketLayer(bed,cx,cy){const x=Math.round(bed.tx*T-cx),y=Math.round(bed.ty*T-cy);
 X.save();X.beginPath();
 if(bed.rot)X.rect(x+2,y+22,28,26);else X.rect(x+22,y+2,26,28);
 X.clip();drawBedAt(bed.tx,bed.ty,bed.rot,cx,cy,1,bed.sabana);X.restore()}
/* Previa roja de verdad sobre una puerta puesta: dibujo mi puerta
   o mi muro fantasma aparte, tiño solo sus pixeles de rojo
   conservando luces y sombras, y lo pego sobre la escena. Asi lo
   que se ve rojo es la pieza que llevo pegada al cursor, no solo
   un recuadro en la baldosa. */
function _previaRojaSobrePuerta(tx,ty,dibujar,tiles){
 const huella=tiles&&tiles.length?tiles:[[tx,ty]];
 const minTx=Math.min(...huella.map(t=>t[0])),maxTx=Math.max(...huella.map(t=>t[0]));
 const minTy=Math.min(...huella.map(t=>t[1])),maxTy=Math.max(...huella.map(t=>t[1]));
 const x=Math.round(minTx*T-camX),y=Math.round(minTy*T-camY);
 const bx=Math.max(0,x-8),by=Math.max(0,y-42);
 const bw=Math.min(X.canvas.width,(maxTx+1)*T-camX+8)-bx,bh=Math.min(X.canvas.height,(maxTy+1)*T-camY+10)-by;
 if(bw<=0||bh<=0){dibujar();return}
 const fondo=X.getImageData(bx,by,bw,bh);
 X.save();X.clearRect(bx,by,bw,bh);dibujar();X.restore();
 const fantasma=X.getImageData(bx,by,bw,bh);
 const salida=new ImageData(new Uint8ClampedArray(fondo.data),bw,bh);
 for(let i=0;i<fantasma.data.length;i+=4){
  const a=fantasma.data[i+3]/255;if(a<=.6)continue; /* el relleno translucido de la huella no se tiñe: solo la pieza */
  const lum=.299*fantasma.data[i]+.587*fantasma.data[i+1]+.114*fantasma.data[i+2];
  const rojo=[112+lum*.52,20+lum*.10,18+lum*.09],alfa=a*.88;
  for(let c=0;c<3;c++)salida.data[i+c]=Math.round(rojo[c]*alfa+fondo.data[i+c]*(1-alfa));
  salida.data[i+3]=255;
 }
 X.putImageData(salida,bx,by);
}
/* Cartelito pequeno crema, sin sombra, justo encima de la puerta
   puesta cuando mi previa no puede colocarse ahi. */
function _tooltipNoColocar(tx,ty){
 const x=tx*T-camX,y=ty*T-camY;
 const rotPuesta=wallRot[tx+','+ty]||0;
 const norte=M[ty-1]&&(M[ty-1][tx]===90||M[ty-1][tx]===92||M[ty-1][tx]===93);
 const alta=!rotPuesta&&!norte; /* frontal: la puerta puesta mide dos tiles de alto */
 const texto='No se puede colocar aquí';
 /* Cartelito de los pequeños: el tamaño va con el ancho visible,
    asi en pantalla siempre se lee igual de chico con cualquier zoom. */
 const fs=Math.max(4.5,VW*.012),ph=fs*1.85;
 X.save();X.globalAlpha=1;X.font='600 '+fs+'px Oswald,sans-serif';
 const pw=Math.ceil(X.measureText(texto).width)+fs*1.8;
 const bx=Math.max(4,Math.min(VW-pw-4,x+16-pw/2));
 const by=Math.max(4,y-(alta?T:0)-ph-fs*.35);
 X.fillStyle='#efe0bd';X.strokeStyle='#6b4423';X.lineWidth=Math.max(.7,fs*.16);
 X.beginPath();
 if(X.roundRect)X.roundRect(bx,by,pw,ph,fs*.5);else X.rect(bx,by,pw,ph);
 X.fill();X.stroke();
 X.fillStyle='#4a2f14';X.textAlign='center';X.textBaseline='middle';
 X.fillText(texto,bx+pw/2,by+ph/2+.5);
 X.restore();
}
function drawBuildGhost(){
 if(st!=='play'||inCave)return;
 const[tx,ty]=buildTileAtMouse();const huella=_huellaColocableActual(tx,ty);
 const puerta=huella?_huellaSobrePuerta(huella):null;
 if(!puerta){_drawBuildGhostBase();return}
 /* Huella completa en rojo suave y la pieza misma teñida de rojo,
    con el cartelito encima de la puerta que bloquea. */
 for(const[bx,by]of huella){X.save();X.globalAlpha=.28;X.fillStyle='#c8283c';X.fillRect(bx*T-camX,by*T-camY,T,T);X.restore();X.strokeStyle='#ff6a6a';X.lineWidth=2;X.strokeRect(bx*T-camX+1,by*T-camY+1,T-2,T-2)}
 _previaRojaSobrePuerta(tx,ty,()=>_drawBuildGhostBase(),huella);
 _tooltipNoColocar(puerta[0],puerta[1]);
}
function _drawBuildGhostBase(){if(st!=='play'||inCave)return;if(typeof moveObj!=='undefined'&&moveObj){const[tx,ty]=buildTileAtMouse();if(moveObj.kind==='bed'){const ok=bedOk(tx,ty);for(const[bx,by]of bedTiles(tx,ty,bedRot)){X.fillStyle=ok?'rgba(60,220,90,.45)':'rgba(230,50,50,.45)';X.fillRect(bx*T-camX,by*T-camY,32,32)}drawBedAt(tx,ty,bedRot,camX,camY,.85,moveObj.obj.sabana)}else if(moveObj.kind==='mesa'){const ok=mesaOk(tx,ty,mesaRot);for(const[bx,by]of mesaTiles(tx,ty,mesaRot)){X.fillStyle=ok?'rgba(60,220,90,.45)':'rgba(230,50,50,.45)';X.fillRect(bx*T-camX,by*T-camY,32,32)}drawWorkbenchAt(tx,ty,camX,camY,.85,mesaRot,moveObj.obj.kind)}else if(moveObj.kind==='horno'){const ok=mesaOk(tx,ty);for(const[bx,by]of mesaTiles(tx,ty)){X.fillStyle=ok?'rgba(60,220,90,.45)':'rgba(230,50,50,.45)';X.fillRect(bx*T-camX,by*T-camY,32,32)}drawFurnaceAt(tx,ty,camX,camY,.85,null)}else if(moveObj.kind==='cocina'){const ok=mesaOk(tx,ty);for(const[bx,by]of mesaTiles(tx,ty)){X.fillStyle=ok?'rgba(60,220,90,.45)':'rgba(230,50,50,.45)';X.fillRect(bx*T-camX,by*T-camY,32,32)}drawKitchenAt(tx,ty,camX,camY,.85);X.fillStyle=ok?'rgba(60,220,90,.20)':'rgba(230,50,50,.28)';X.fillRect(tx*T-camX,ty*T-camY,64,32);X.strokeStyle=ok?'rgba(60,220,90,.9)':'rgba(230,50,50,.9)';X.lineWidth=2;X.strokeRect(tx*T-camX+1,ty*T-camY+1,62,30)}else if(moveObj.kind==='caja'||moveObj.kind==='cofre'){const ok=storageOk(tx,ty);X.fillStyle=ok?'rgba(60,220,90,.45)':'rgba(230,50,50,.45)';X.fillRect(tx*T-camX,ty*T-camY,32,32);drawStorageAt(tx,ty,camX,camY,.85,moveObj.obj)}else if(moveObj.kind==='barril'){const ok=barrilOk(tx,ty);X.fillStyle=ok?'rgba(60,220,90,.45)':'rgba(230,50,50,.45)';X.fillRect(tx*T-camX,(ty+1)*T-camY,32,32);X.strokeStyle=ok?'#7ae08a':'#ff6a6a';X.lineWidth=2;X.strokeRect(tx*T-camX+1,(ty+1)*T-camY+1,30,30);drawBarrilAt(tx,ty,camX,camY,.85,moveObj.obj)}else if(moveObj.kind==='armario'){const ok=armarioOk(tx,ty);for(const[bx,by]of armarioTiles(tx,ty)){X.fillStyle=ok?'rgba(60,220,90,.45)':'rgba(230,50,50,.45)';X.fillRect(bx*T-camX,by*T-camY,32,32);X.strokeStyle=ok?'#7ae08a':'#ff6a6a';X.lineWidth=2;X.strokeRect(bx*T-camX+1,by*T-camY+1,30,30)}drawArmarioAt(tx,ty,camX,camY,.85,moveObj.obj)}else if(moveObj.kind==='bandera'){const ok=banderaOk(tx,ty);X.fillStyle=ok?'rgba(60,220,90,.45)':'rgba(230,50,50,.45)';X.fillRect(tx*T-camX,ty*T-camY,32,32);X.strokeStyle=ok?'#7ae08a':'#ff6a6a';X.lineWidth=2;X.strokeRect(tx*T-camX+1,ty*T-camY+1,30,30);if(typeof drawFlagAt==='function')drawFlagAt(tx*T+16-camX,ty*T+26-camY,moveObj.obj.color||0,.9)}return}
 if(typeof mesaMode!=='undefined'&&mesaMode){const[tx,ty]=buildTileAtMouse();const ok=mesaOk(tx,ty,mesaRot);for(const[bx,by]of mesaTiles(tx,ty,mesaRot)){const x=bx*T-camX,y=by*T-camY;X.save();X.globalAlpha=.45;X.fillStyle=ok?'#2f7a3a':'#c8283c';X.fillRect(x,y,T,T);X.restore();X.strokeStyle=ok?'#7ae08a':'#ff6a6a';X.lineWidth=2;X.strokeRect(x+1,y+1,T-2,T-2)}drawWorkbenchAt(tx,ty,camX,camY,.85,mesaRot,hotbar[mesaSlot]&&hotbar[mesaSlot].id==='yunque'?'yunque':null);return}
 if(typeof cocinaMode!=='undefined'&&cocinaMode){const[tx,ty]=buildTileAtMouse();const ok=mesaOk(tx,ty);for(const[bx,by]of mesaTiles(tx,ty)){const x=bx*T-camX,y=by*T-camY;X.save();X.globalAlpha=.45;X.fillStyle=ok?'#2f7a3a':'#c8283c';X.fillRect(x,y,T,T);X.restore();X.strokeStyle=ok?'#7ae08a':'#ff6a6a';X.lineWidth=2;X.strokeRect(x+1,y+1,T-2,T-2)}drawKitchenAt(tx,ty,camX,camY,.85);X.fillStyle=ok?'rgba(60,220,90,.20)':'rgba(230,50,50,.28)';X.fillRect(tx*T-camX,ty*T-camY,64,32);X.strokeStyle=ok?'rgba(60,220,90,.9)':'rgba(230,50,50,.9)';X.lineWidth=2;X.strokeRect(tx*T-camX+1,ty*T-camY+1,62,30);return}
 if(typeof hornoMode!=='undefined'&&hornoMode){const[tx,ty]=buildTileAtMouse();const ok=mesaOk(tx,ty);for(const[bx,by]of mesaTiles(tx,ty)){const x=bx*T-camX,y=by*T-camY;X.save();X.globalAlpha=.45;X.fillStyle=ok?'#2f7a3a':'#c8283c';X.fillRect(x,y,T,T);X.restore();X.strokeStyle=ok?'#7ae08a':'#ff6a6a';X.lineWidth=2;X.strokeRect(x+1,y+1,T-2,T-2)}drawFurnaceAt(tx,ty,camX,camY,.85,null);return}
 if(typeof barrilMode!=='undefined'&&barrilMode){const[tx,ty]=buildTileAtMouse();const ok=barrilOk(tx,ty);const x=tx*T-camX,y=(ty+1)*T-camY;X.save();X.globalAlpha=.45;X.fillStyle=ok?'#2f7a3a':'#c8283c';X.fillRect(x,y,T,T);X.restore();X.strokeStyle=ok?'#7ae08a':'#ff6a6a';X.lineWidth=2;X.strokeRect(x+1,y+1,T-2,T-2);drawBarrilAt(tx,ty,camX,camY,.85,{tx:tx,ty:ty,litros:0});return}
 if(typeof armarioMode!=='undefined'&&armarioMode){const[tx,ty]=buildTileAtMouse();const ok=armarioOk(tx,ty);for(const[bx,by]of armarioTiles(tx,ty)){const x=bx*T-camX,y=by*T-camY;X.save();X.globalAlpha=.45;X.fillStyle=ok?'#2f7a3a':'#c8283c';X.fillRect(x,y,T,T);X.restore();X.strokeStyle=ok?'#7ae08a':'#ff6a6a';X.lineWidth=2;X.strokeRect(x+1,y+1,T-2,T-2)}drawArmarioAt(tx,ty,camX,camY,.85,{tx:tx,ty:ty});return}
 if(typeof storageMode!=='undefined'&&storageMode){const[tx,ty]=buildTileAtMouse();const ok=storageOk(tx,ty);const x=tx*T-camX,y=ty*T-camY;X.save();X.globalAlpha=.45;X.fillStyle=ok?'#2f7a3a':'#c8283c';X.fillRect(x,y,T,T);X.restore();X.strokeStyle=ok?'#7ae08a':'#ff6a6a';X.lineWidth=2;X.strokeRect(x+1,y+1,T-2,T-2);drawStorageAt(tx,ty,camX,camY,.85,{kind:storageMode,color:0,items:[]});return}
 if(typeof fogataMode!=='undefined'&&fogataMode){if(typeof campfireReadyAtMouse==='function'&&campfireReadyAtMouse())return; /* sobre el icono de encender no va fantasma */const[tx,ty]=buildTileAtMouse();const ok=fogataOk(tx,ty);const x=tx*T-camX,y=ty*T-camY;X.save();X.globalAlpha=.45;X.fillStyle=ok?'#2f7a3a':'#c8283c';X.fillRect(x,y,T,T);X.restore();X.strokeStyle=ok?'#7ae08a':'#ff6a6a';X.lineWidth=2;X.strokeRect(x+1,y+1,T-2,T-2);if(typeof drawCampfireAt==='function')drawCampfireAt(x+16,y+20,{logs:0,lit:false},.85);return}
 if(typeof banderaMode!=='undefined'&&banderaMode){const[tx,ty]=buildTileAtMouse();const ok=banderaOk(tx,ty);const x=tx*T-camX,y=ty*T-camY;X.save();X.globalAlpha=.45;X.fillStyle=ok?'#2f7a3a':'#c8283c';X.fillRect(x,y,T,T);X.restore();X.strokeStyle=ok?'#7ae08a':'#ff6a6a';X.lineWidth=2;X.strokeRect(x+1,y+1,T-2,T-2);if(typeof drawFlagAt==='function')drawFlagAt(x+16,y+26,0,.9);return}
 if(bedMode){const[tx,ty]=buildTileAtMouse();const ok=bedOk(tx,ty);for(const[bx,by]of bedTiles(tx,ty,bedRot)){const x=bx*T-camX,y=by*T-camY;X.save();X.globalAlpha=.45;X.fillStyle=ok?'#2f7a3a':'#c8283c';X.fillRect(x,y,T,T);X.restore();X.strokeStyle=ok?'#7ae08a':'#ff6a6a';X.lineWidth=2;X.strokeRect(x+1,y+1,T-2,T-2)}drawBedAt(tx,ty,bedRot,camX,camY,.85);return}
 if(floorMode){const[tx,ty]=buildTileAtMouse();const x=tx*T-camX,y=ty*T-camY;const ok=floorOk(tx,ty);const vr=FLOOR_RECTS[floorRot]||FLOOR_RECTS[0];X.save();X.globalAlpha=.35;X.strokeStyle='#fff3d0';X.lineWidth=1;X.strokeRect(x+1,y+1,T-2,T-2);X.globalAlpha=.55;X.fillStyle=ok?'#2f7a3a':'#c8283c';X.fillRect(x+vr[0],y+vr[1],vr[2],vr[3]);X.globalAlpha=.9;X.strokeStyle=ok?'#3cc850':'#dc3228';X.lineWidth=2;X.strokeRect(x+vr[0]+1,y+vr[1]+1,vr[2]-2,vr[3]-2);X.restore();return}
 if(doorMode){const[tx,ty]=buildTileAtMouse();const x=tx*T-camX,y=ty*T-camY;const sobrePuerta=_sobrePuerta(tx,ty);const ok=!sobrePuerta&&invCount(doorItem)>0&&_doorOk(tx,ty);X.save();X.globalAlpha=.75;X.fillStyle=ok?'rgba(60,200,80,.45)':'rgba(220,50,40,.45)';X.fillRect(x,y,T,T);X.strokeStyle=ok?'#3cc850':'#dc3228';X.lineWidth=2;X.strokeRect(x+1,y+1,T-2,T-2);X.globalAlpha=.95;const _er=doorEffectiveRot(tx,ty);const dibujar=()=>{const _k=tx+','+ty,_ot=M[ty][tx],_om=wallMat[_k],_or=wallRot[_k],_oh=wallHp[_k];M[ty][tx]=92;wallMat[_k]=DOOR_ITEM_MAT[doorItem]||'madera';if(_er)wallRot[_k]=_er;else delete wallRot[_k];delete wallHp[_k];_doorGhost=true;drawWallFront(tx,ty);_doorGhost=false;M[ty][tx]=_ot;if(_om===undefined)delete wallMat[_k];else wallMat[_k]=_om;if(_or===undefined)delete wallRot[_k];else wallRot[_k]=_or;if(_oh===undefined)delete wallHp[_k];else wallHp[_k]=_oh};dibujar();X.restore();return}
 if(!buildMode)return;
 const[tx,ty]=buildTileAtMouse();const x=tx*T-camX,y=ty*T-camY;const sobrePuerta=_sobrePuerta(tx,ty);const ok=!sobrePuerta&&invCount(buildItem)>=1&&(tileBuildable(tx,ty)||_gapTile(tx,ty)||_wideOk(tx,ty)||_profileOk(tx,ty)||_wallReplaceOk(tx,ty));X.save();X.globalAlpha=.75;X.fillStyle=ok?'rgba(60,200,80,.45)':'rgba(220,50,40,.45)';X.fillRect(x,y,T,T);X.strokeStyle=ok?'#3cc850':'#dc3228';X.lineWidth=2;X.strokeRect(x+1,y+1,T-2,T-2);X.globalAlpha=.95;const _er=wallEffectiveRot(tx,ty);const dibujar=()=>{const _k=tx+','+ty,_ot=M[ty][tx],_om=wallMat[_k],_or=wallRot[_k],_oh=wallHp[_k];M[ty][tx]=90;wallMat[_k]=WALL_ITEM_MAT[buildItem]||'madera';wallRot[_k]=_er;delete wallHp[_k];drawWallFront(tx,ty);M[ty][tx]=_ot;if(_om===undefined)delete wallMat[_k];else wallMat[_k]=_om;if(_or===undefined)delete wallRot[_k];else wallRot[_k]=_or;if(_oh===undefined)delete wallHp[_k];else wallHp[_k]=_oh};dibujar();X.restore();
 if(buildMsgT>0&&!sobrePuerta){X.save();X.globalAlpha=Math.max(0,Math.min(1,buildMsgAge/.3,buildMsgT/.4));X.font='8px "Press Start 2P",monospace';let tw=X.measureText(buildMsg).width;if(tw+16>VW-8){X.font='7px "Press Start 2P",monospace';tw=X.measureText(buildMsg).width}const pw=tw+16,ph=20;let bx2=Math.min(buildMsgX+14,VW-pw-4),by2=Math.max(4,buildMsgY-28);X.fillStyle='#241105';X.fillRect(bx2,by2,pw,ph);X.strokeStyle='#b8862b';X.lineWidth=2;X.strokeRect(bx2+1,by2+1,pw-2,ph-2);X.fillStyle='#fff3d0';X.textAlign='left';X.fillText(buildMsg,bx2+8,by2+14);X.restore()}}
/* Grietas del muro dañado: se dibujan con el frente del muro, en su
   orden de profundidad (Y), para que queden sobre el muro pero debajo
   del personaje y los zombis cuando están delante (antes iban al final
   del render y tapaban al personaje). */
function drawWallCracks(tx,ty){const k=tx+','+ty,hp=wallHp[k];if(hp===undefined)return;const mx=wallMax[k]||WALL_HP;if(hp>=mx)return;const x=Math.round(tx*T-camX),y=Math.round(ty*T-camY);const stage=hp>mx*.66?1:hp>mx*.33?2:3;const sp=(a,b,w,h,c)=>{X.fillStyle=c;X.fillRect(x+a,y+b,w,h)};const _cl=wallMatAt(tx,ty)==='madera'?'#d9a878':wallMatAt(tx,ty)==='ladrillo'?'#e8b898':'#c8c0b0';sp(9,12,6,2,_cl);sp(20,21,5,2,_cl);sp(12,17,3,2,'#241105');if(stage>1){sp(11,9,9,5,'#241105');sp(9,8,4,2,'#d9a878');sp(19,13,4,2,'#d9a878');sp(22,24,6,2,'#d9a878')}if(stage>2){sp(7,7,18,9,'#241105');sp(5,6,5,2,'#d9a878');sp(23,15,6,2,'#d9a878');sp(13,17,7,2,'#d9a878');sp(24,25,5,3,'#8a5f30')}}
/* Grosor lateral de mis muros de piedra y ladrillo en vista perfil:
   dos franjas de 6 px en los lados con su costura, para que el
   perfil se diferencie del frontal. El brillo y la sombra de esas
   franjas siguen el mismo sol de las sombras de los arboles
   (renderer.js drawTreeShadows): elevacion sin(pi*(h-6)/12) y
   t=(h-12)/6. En la manana el sol esta al este y la sombra cae al
   oeste, asi que brilla la franja derecha y la izquierda queda en
   sombra; en la tarde se invierte; al mediodia ninguna manda y de
   noche o con lluvia/nieve no hay brillo marcado, solo la costura.
   No recalculo por cuadro: guardo el resultado por tanda de una
   hora de juego (y por clima/cueva), asi que entre hora y hora el
   dibujo solo lee dos numeros ya listos. */
let _muroPerfilSol={clave:null,izq:0,der:0,calculos:0};
function muroPerfilSol(){
 const enPruebas=(typeof inTestZone!=='undefined'&&inTestZone);
 const hora=enPruebas?11:Math.floor(gameMin/60)%24;
 const clave=hora+'|'+weather+'|'+(inCave?1:0)+'|'+(enPruebas?1:0);
 if(_muroPerfilSol.clave===clave)return _muroPerfilSol;
 const elev=Math.sin(Math.PI*(hora-6)/12);
 let izq=0,der=0;
 if(!inCave&&weather==='sunny'&&elev>0.03){
  const t=Math.max(-1,Math.min(1,(hora-12)/6));
  const fuerza=Math.pow(elev,.65)*Math.abs(t);
  izq=t>0?fuerza:-fuerza; /* tarde: brilla izquierda; manana: sombra */
  der=-izq;
 }
 _muroPerfilSol={clave,izq,der,calculos:_muroPerfilSol.calculos+1};
 return _muroPerfilSol;
}
/* Frente cenital del muro/puerta por material (superficie superior +
   un poco de frente, como el de madera). La pintura global se aplica
   encima pero se redibujan juntas/bandas para no perder el material. */
function drawWallFront(tx,ty){const x=Math.round(tx*T-camX),y=Math.round(ty*T-camY);const f=(a,b,w,h,c)=>{X.fillStyle=c;X.fillRect(x+a,y+b,w,h)};
 const mat=wallMatAt(tx,ty);
 const pat=wallPaint?paintPattern():null;
 const pb=(a,b,w,h)=>{if(!pat)return false;X.save();const ox=((tx*7+ty*13)%32+32)%32,oy=((tx*3+ty*11)%32+32)%32;X.translate(x-ox,y-oy);X.fillStyle=pat;X.fillRect(a+ox,b+oy,w,h);X.restore();return true};
 const lite=(a,b,w,h)=>{X.fillStyle='rgba(255,255,255,.28)';X.fillRect(x+a,y+b,w,h)};
 const dark=(a,b,w,h)=>{X.fillStyle='rgba(0,0,0,.28)';X.fillRect(x+a,y+b,w,h)};
 const liteS=(a,b,w,h)=>{X.fillStyle='rgba(255,255,255,.10)';X.fillRect(x+a,y+b,w,h)};
 const darkS=(a,b,w,h)=>{X.fillStyle='rgba(0,0,0,.10)';X.fillRect(x+a,y+b,w,h)};
 const hs=((tx*73+ty*149)%97)/97; /* variación determinista por tile */
 /* Solo mi vista FRONTAL mide dos tiles de alto por uno de ancho:
    su cara crece 32 px hacia arriba desde su tile, sin cambiar
    huella ni colision. Mi vista de PERFIL (rotada) mide un solo
    tile de alto por uno de ancho, como antes, y nunca recibe esa
    extension. Si justo al norte de una frontal ya hay otro muro o
    puerta, no crezco encima de el: en una corrida vertical solo
    asoma el extremo norte. Hierro, piedra y ladrillo NO se dibujan
    repitiendo el tile de abajo encima: caraEntera pinta una sola
    cara continua de dos tiles (64 px), sin tapa ni contorno en la
    mitad. Respaldo del dibujo anterior en
    respaldo_muros_enteros_20261225. */
 const _tileMuro=M[ty]&&M[ty][tx],_rotMuro=wallRot[tx+','+ty]||0;
 const _perfilMuro=_tileMuro===90?[1,2,4].includes(_rotMuro):[1,2].includes(_rotMuro);
 const altoMuro=!_perfilMuro&&!(M[ty-1]&&(M[ty-1][tx]===90||M[ty-1][tx]===92||M[ty-1][tx]===93));
 const altoMadera=altoMuro&&mat==='madera';
 /* Cara frontal de piedra/ladrillo/hierro dentro de (0,12,32,20) y
    tapa superior en (0,0,32,12); en perfil se usa todo el tile. */
 const matFace=(top,side)=>{const y0=top?0:12,h=top?32:20;
  if(mat==='piedra'){f(0,y0,32,h,'#5d564c');
   const rows=top?4:3;for(let r=0;r<rows;r++){const ry=y0+r*(h/rows),rh=h/rows;
    for(let cix=0;cix<3;cix++){const bx=cix*11+(r%2?5:0)-2;const tones=['#8a8174','#7a7163','#948a7a','#6e6558'];
     f(bx+1,ry+1,9,rh-2,tones[(cix+r+((hs*4)|0))%4]);f(bx+1,ry+1,9,2,'#a89d8c')}}
   f(3,y0+h-3,5,2,'#5f7a45');f(20,y0+h-2,6,2,'#5f7a45');f(13,y0+h-4,3,2,'#6d8a50')}
  else if(mat==='ladrillo'){/* Muro de ladrillo cuadrado y uniforme (solo pruebas):
     frontal y perfil IGUALES (tile completo, 5 hileras) y ningun
     ladrillito saliendo por los lados. Antes bx llegaba a 36 y
     sobresalian 4 px. Ahora cada fila lleva 3 ladrillos y el tercero
     es mas angosto para caber EXACTO en los 32 px del tile:
     junta1 + 10 + junta1 + 10 + junta1 + 8 + junta1 = 32.
     Fila desfasada: junta1 + 4 + junta1 + 10 + junta1 + 10 + junta1
     + 3 + junta1 = 32, extremos recortados exactos, sin salientes. */
   f(0,y0,32,h,'#57524c'); /* cemento gris oscuro  */
   const rows=5,rh=(h-2)/rows;
   for(let r=0;r<rows;r++){const ry=y0+1+r*rh;
    const segs=r%2?[[1,4],[6,10],[17,10],[28,3]]:[[1,10],[12,10],[23,8]];
    for(let cix=0;cix<segs.length;cix++){const bx=segs[cix][0],bw=segs[cix][1];
     f(bx,ry,bw,rh-1,(cix+r)%2?'#b85a38':'#c46a4a');f(bx,ry,bw,1,'#d07a52')}}}
  else if(mat==='hierro'){/* Perfil de hierro sin refuerzos frontales
     (solo pruebas): las bandas con punticas
     blancas solo se ven en la vista frontal. En perfil quedan las
     placas de hierro recortadas exactas al tile, continuas y
     uniformes al poner varios seguidos. */
   f(0,y0,32,h,'#3e3a36');
   if(side){X.save();X.beginPath();X.rect(x,y,32,32);X.clip()}
   const rows=top?4:3;for(let r=0;r<rows;r++){const ry=y0+r*(h/rows),rh=h/rows;
    for(let cix=0;cix<3;cix++){const bx=cix*11+(r%2?5:0)-2;const tones=['#5d5850','#524d46','#655f56','#48443e'];
     f(bx+1,ry+1,9,rh-2,tones[(cix+r)%4])}}
   if(side){X.restore()}
   else{const b1=y0+Math.round(h*.32),b2=y0+Math.round(h*.72);
    f(0,b1,32,3,'#2e2c2a');f(0,b1,32,1,'#8a919c');f(0,b2,32,3,'#2e2c2a');f(0,b2,32,1,'#8a919c');
    for(const rx of[4,14,24]){f(rx,b1+1,2,2,'#c8ccd4');f(rx,b2+1,2,2,'#c8ccd4')}}}};
 const matTop=()=>{if(mat==='piedra'){f(0,0,32,12,'#7a7163');f(0,0,32,3,'#948a7a');f(0,10,32,2,'#5d564c');f(8,3,2,7,'#5d564c');f(21,3,2,7,'#5d564c')}
  else if(mat==='ladrillo'){f(0,0,32,12,'#57524c');f(0,0,32,4,'#6b665e');f(2,5,13,5,'#c46a4a');f(17,5,13,5,'#b85a38');f(0,10,32,2,'#45413c')}
  else if(mat==='hierro'){f(0,0,32,12,'#524d46');f(0,0,32,3,'#655f56');f(0,9,32,3,'#2e2c2a');f(0,9,32,1,'#8a919c');for(const rx of[4,14,24])f(rx,10,2,2,'#c8ccd4')}};
 /* Extension de un tile hacia arriba: repito la misma cara del
    material corrida 32 px, para que se lea una sola pared alta. */
 /* Una sola cara continua para hierro, piedra y ladrillo: el
    rectangulo puede medir 64 px (dos tiles) o 32 px (un tramo de
    una corrida vertical) y las hileras corren uniformes de arriba
    abajo, sin repetir tapa, grosor ni contorno en la mitad.
    Hierro: un solo contorno gris en los bordes pedidos y el resto
    hileras parejas. Piedra y ladrillo: sin grosor, solo hileras. */
 const caraEntera=(a,b,w,h,edges)=>{
  edges=edges||{};
  const topE=edges.top!==false,bottomE=edges.bottom!==false,leftE=edges.left!==false,rightE=edges.right!==false;
  X.save();X.beginPath();X.rect(x+a,y+b,w,h);X.clip();
  if(mat==='hierro'){
   f(a,b,w,h,'#3e3a36');
   const tones=['#5d5850','#524d46','#655f56','#48443e'];
   for(let ry=b,r=0;ry<b+h;ry+=8,r++){
    f(a,ry,w,8,tones[r%4]);
    f(a,ry,w,1,'#2e2c2a');f(a,ry+1,w,1,'#6a655c');
    for(let sx=a+(r%2?16:8);sx<a+w-3;sx+=16)f(sx,ry+2,1,6,'#2e2c2a');
    for(const rx of[a+4,a+w-7])if(rx>a+2&&rx<a+w-4)f(rx,ry+3,2,2,'#c8ccd4');
   }
   if(pat){X.globalAlpha=.55;pb(a,b,w,h);X.globalAlpha=1}
   if(topE){f(a,b,w,3,'#8a919c');f(a,b,w,1,'#c8ccd4')}
   if(bottomE)f(a,b+h-3,w,3,'#565d66');
   if(leftE)f(a,b,3,h,'#8a919c');
   if(rightE)f(a+w-3,b,3,h,'#565d66');
  }else if(mat==='piedra'){
   f(a,b,w,h,'#5d564c');
   const tones=['#8a8174','#7a7163','#948a7a','#6e6558'];
   for(let ry=b,r=0;ry<b+h;ry+=8,r++){
    const segs=w>=28?(r%2?[[0,5],[6,10],[17,10],[28,4]]:[[0,10],[11,10],[22,10]]):(r%2?[[0,4],[5,7],[13,7]]:[[0,9],[10,10]]);
    for(let cix=0;cix<segs.length;cix++){
     const bx=a+segs[cix][0],bw=Math.min(segs[cix][1],a+w-bx);
     if(bw<=0)continue;
     f(bx,ry+1,bw,6,tones[(cix+r+((hs*4)|0))%4]);f(bx,ry+1,bw,1,'#a89d8c');
    }
   }
   if(pat){X.globalAlpha=.55;pb(a,b,w,h);X.globalAlpha=1}
  }else if(mat==='ladrillo'){
   f(a,b,w,h,'#57524c');
   const rows=Math.max(1,Math.round(h/6.4)),rh=h/rows;
   for(let r=0;r<rows;r++){
    const ry=b+r*rh,off=r%2?5.5:0;
    for(let bx=a-off-11,cix=0;bx<a+w;bx+=11,cix++){
     f(bx+1,ry,10,rh-1,(cix+r)%2?'#b85a38':'#c46a4a');f(bx+1,ry,10,1,'#d07a52');
    }
   }
   if(pat){X.globalAlpha=.55;pb(a,b,w,h);X.globalAlpha=1}
  }
  X.restore();
 };
 /* Puerta frontal de hierro, piedra o ladrillo como una sola hoja
    continua de dos tiles: marco solo en los lados y arriba del
    todo, sin palito ni grosor cruzando a mitad de altura. */
 const puertaEntera=open=>{
  const frame=mat==='hierro'?'#2e2c2a':mat==='ladrillo'?'#7e3a20':'#4a4238';
  const b=altoMuro?-32:0,h=altoMuro?64:32;
  f(2,b,4,h,frame);f(26,b,4,h,frame);f(2,b,28,3,frame);f(2,b+h-3,28,3,frame);
  if(!open){
   caraEntera(6,b+3,20,h-6);
   X.fillStyle=mat==='hierro'?'#c8ccd4':'#ffd166';X.beginPath();X.arc(x+23,y+17,2.5,0,7);X.fill();
  }else{
   f(23,b+3,3,h-6,mat==='ladrillo'?'#c46a4a':mat==='hierro'?'#8a919c':'#8a8174');
   /* Mi chapa no cambia de color al abrir: la de hierro sigue gris
      igual que cerrada, no amarilla. */
   X.fillStyle=mat==='hierro'?'#c8ccd4':'#ffd166';X.beginPath();X.arc(x+24,y+17,2.5,0,7);X.fill();
  }
 };
 const extMuroAlto=perfil=>{if(!altoMuro||mat!=='madera')return;
  if(mat==='madera'){
   if(perfil){if(pat)pb(0,-32,32,32);else f(0,-32,32,32,'#80572c');
    f(0,-32,32,5,'#9b6b35');f(0,-32,5,32,'#9b6b35');f(27,-32,5,32,'#9b6b35');return}
   f(0,-32,32,12,'#80572c');f(0,-32,32,4,'#9b6b35');f(0,-22,32,2,'#9b6b35');
   if(pat){pb(0,-20,32,32);liteS(4,-18,5,28);darkS(11,-18,5,28);liteS(18,-18,5,28);darkS(25,-18,4,28)}
   else{f(0,-20,32,32,'#6b4423');f(4,-18,5,28,'#a8763a');f(11,-18,5,28,'#8a5f30');f(18,-18,5,28,'#a8763a');f(25,-18,4,28,'#8a5f30')}
   f(0,-12,32,3,'#4a2f14');f(0,4,32,3,'#4a2f14');return}
  X.save();X.translate(0,-32);
  if(perfil){matFace(true,true);if(pat){pb(0,0,32,32);matFace(true,true);X.globalAlpha=.55;pb(0,0,32,32);X.globalAlpha=1}
   lite(0,0,32,5);lite(0,0,5,32);dark(27,0,5,32)}
  else{matTop();matFace(false);
   if(pat){X.globalAlpha=.6;pb(0,0,32,32);X.globalAlpha=1;matTop()}}
  X.restore()};
 const extPuertaAlto=open=>{if(!altoMuro||mat!=='madera')return;
  const frame=mat==='hierro'?'#2e2c2a':mat==='piedra'?'#4a4238':'#4a2f14';
  f(2,-32,4,34,frame);f(26,-32,4,34,frame);f(2,-32,28,3,frame);
  if(mat==='madera'){
   if(!open){if(pat)pb(6,-29,20,34);
    else{f(6,-29,20,34,'#6b4423');f(8,-27,4,30,'#a8763a');f(14,-27,4,30,'#8a5f30');f(20,-27,4,30,'#a8763a')}
    f(6,-20,20,3,'#4a2f14');f(6,-4,20,3,'#4a2f14')}
   else{f(24,-29,4,34,'#6b4423');f(25,-27,2,30,'#a8763a')}
   return}
  if(!open){X.save();X.beginPath();X.rect(x+6,y-27,20,24);X.clip();
   X.translate(6,-39);matFace(false);X.restore();
   if(pat)pb(6,-27,20,24);
   f(6,-27,20,2,frame);f(6,-5,20,2,frame)}
  else{f(24,-29,4,34,frame);f(25,-27,2,30,mat==='hierro'?'#8a919c':'#8a8174')}};
 /* Muros y puertas por codigo de siempre (los sprites nuevos de muros/puertas no le gustaron, fuera;
    frontal/perfil/esquina/abierta/pintura/dano intactos). */
 if(M[ty][tx]===92||M[ty][tx]===93){const open=M[ty][tx]===93;
  if(wallRot[tx+','+ty]===1||wallRot[tx+','+ty]===2){/* Puerta de PERFIL EN ESQUINA
: ya NO va en la mitad del tile,
     porque al abrirse sobraba un pedacito de puerta fuera.
     wallRot 1 = esquina IZQUIERDA: tira vertical delgada (8 px)
     pegada al borde izquierdo (x 0..8), bisagra abajo en (4,28);
     al abrir gira hacia el interior (este) y la hoja queda
     horizontal EXACTA sobre el tile (x 0..32, y 24..32), pegada
     al muro de abajo, sin sobrar ni un pixel.
     wallRot 2 = esquina DERECHA: tira pegada al borde derecho
     (x 24..32), bisagra abajo en (28,28); al abrir gira hacia el
     exterior (oeste) y queda igual de exacta. La hoja se dibuja
     en coordenadas locales de la bisagra (x -4..4, y -28..4) y
     se rota entera: material, remates y chapa giran con ella.
     Partidas viejas con perfil centrado guardaron 1: cargan en
     esquina izquierda. Solo dibujo: colision y E/clic intactos. */
   const _esqIzq=wallRot[tx+','+ty]===1,_hx=_esqIzq?4:28,_dir=_esqIzq?1:-1;
   const frame=mat==='hierro'?'#2e2c2a':mat==='ladrillo'?'#7e3a20':mat==='piedra'?'#4a4238':'#4a2f14';
   const knob=mat==='hierro'?'#c8ccd4':'#ffd166';
   const prog=doorSwingProg(tx,ty,open);
   const g=(a,b,w,h,c)=>{X.fillStyle=c;X.fillRect(a,b,w,h)};
   if(prog>0.02){/* sombra de la hoja girando/abierta sobre el suelo */
    X.save();X.translate(x+_hx,y+29);X.rotate(_dir*prog*Math.PI/2);
    g(-4,-28,8,32,'rgba(0,0,0,.22)');X.restore()}
   X.save();X.translate(x+_hx,y+28);X.rotate(_dir*prog*Math.PI/2);
   const _extra=altoMuro?Math.round(32*(1-prog)):0; /* hoja un tile mas larga cerrada; al abrir se acorta y cabe exacta en su tile */
   if(mat==='madera'){
    g(-4,-28-_extra,8,32+_extra,'#6b4423');g(-3,-28-_extra,2,32+_extra,'#a8763a');g(1,-28-_extra,2,32+_extra,'#8a5f30');
    if(pat)pb(-4-x,-28-_extra-y,8,32+_extra);g(-4,-20,8,3,'#4a2f14');g(-4,-7,8,3,'#4a2f14')}
   else if(mat==='ladrillo'){g(-4,-28-_extra,8,32+_extra,'#57524c');
    const _rows=_extra?10:5,_rh=(32+_extra)/_rows;
    for(let r=0;r<_rows;r++){g(-3,-28-_extra+r*_rh,6,_rh-1,r%2?'#b85a38':'#c46a4a');g(-3,-28-_extra+r*_rh,6,1,'#d07a52')}
    if(pat)pb(-4-x,-28-_extra-y,8,32+_extra);g(-4,-28-_extra,1,32+_extra,frame);g(3,-28-_extra,1,32+_extra,frame)}
   else if(mat==='piedra'){g(-4,-28-_extra,8,32+_extra,'#5d564c');
    const tones=['#8a8174','#7a7163','#948a7a','#6e6558'];
    for(let r=0;r<4+(_extra?4:0);r++){g(-3,-27-_extra+r*8,6,6,tones[(r+((hs*4)|0))%4]);g(-3,-27-_extra+r*8,6,2,'#a89d8c')}
    if(pat)pb(-4-x,-28-_extra-y,8,32+_extra);g(-4,-28-_extra,1,32+_extra,frame);g(3,-28-_extra,1,32+_extra,frame)}
   else{g(-4,-28-_extra,8,32+_extra,'#3e3a36');
    const tones=['#5d5850','#524d46','#655f56','#48443e'];
    for(let r=0;r<4+(_extra?4:0);r++){g(-3,-28-_extra+r*8,6,8,tones[r%4]);g(-3,-28-_extra+r*8,6,1,'#2e2c2a');g(-3,-27-_extra+r*8,6,1,'#6a655c')}
    if(pat)pb(-4-x,-28-_extra-y,8,32+_extra);g(-4,-28-_extra,1,32+_extra,'#8a919c');g(3,-28-_extra,1,32+_extra,'#565d66')}
   const _cap=mat==='hierro'?'#8a919c':frame;
   g(-4,-28-_extra,8,3,_cap);g(-4,1,8,3,mat==='hierro'?'#565d66':frame); /* remate solo en los bordes reales: nada cruzando a mitad de la puerta alta */
   X.fillStyle=knob;X.beginPath();X.arc(_dir*1.5,-12,2,0,7);X.fill(); /* chapa dentro de la tira en ambas esquinas */
   X.restore();
   drawWallCracks(tx,ty);return}
  if(mat==='madera'){f(30,8,10,5,'#a8763a');f(30,15,10,5,'#8a5f30');f(30,22,10,5,'#a8763a');f(30,3,10,26,'#4a2f14');f(32,5,6,22,'#a8763a');f(2,2,4,28,'#4a2f14');f(26,2,4,28,'#4a2f14');if(!altoMuro)f(2,2,28,3,'#4a2f14'); /* con la puerta alta ese marco viejo quedaba como palo horizontal cruzando el hueco abierto */
   if(pat)pb(6,5,20,24);
   if(!open){if(!pat){f(6,5,20,24,'#6b4423');f(8,7,4,20,'#a8763a');f(14,7,4,20,'#8a5f30');f(20,7,4,20,'#a8763a')}f(6,12,20,3,'#4a2f14');f(6,22,20,3,'#4a2f14');X.fillStyle='#ffd166';X.beginPath();X.arc(x+23,y+17,2.5,0,7);X.fill()}
    else{f(24,5,4,24,'#6b4423');f(25,7,2,20,'#a8763a');X.fillStyle='#ffd166';X.beginPath();X.arc(x+24,y+17,2.5,0,7);X.fill()}
    extPuertaAlto(open)}
   else puertaEntera(open)
  drawWallCracks(tx,ty);return}
 const wr=wallRot[tx+','+ty]||0;
 if(wr===1||wr===2||wr===4){const isP=(a,b)=>M[b]&&M[b][a]===90&&[1,2,4].includes(wallRot[a+','+b]);const B=5;
  if(mat!=='madera'){
   const _sur=M[ty+1]&&(M[ty+1][tx]===90||M[ty+1][tx]===92||M[ty+1][tx]===93);
   if(altoMuro)caraEntera(0,-32,32,64,{bottom:!_sur});
   /* En perfil no pinto contornos laterales: el de la izquierda
      salia como una franja mas brillante que el resto del muro
      de piedra e hierro. Las hileras llegan parejas a ambos
      bordes, mismo tono y brillo en todo el ancho; el ladrillo
      ya era uniforme y queda igual. El contorno gris del hierro
      se conserva solo en la vista frontal. */
   else if(mat==='hierro'){
    /* Hierro en perfil, opcion 6 «borde de corte»: laterales
       gruesos de metal cortado (izquierda clara con remaches
       oscuros, derecha en sombra con remaches claros) y centro
       cepillado vertical con costuras horizontales cada 16 px,
       para que no se lea igual que el frontal de hileras. */
    f(0,0,32,32,'#4a453f');
    const _cep=['#5d5850','#524d46','#655f56','#48443e','#59534b','#4e4942'];
    for(let i=0;i<11;i++)f(5+i*2,0,2,32,_cep[i%6]);
    f(5,15,22,1,'#2e2c2a');f(5,31,22,1,'#2e2c2a');
    f(0,0,5,32,'#aeb6c2');f(0,0,2,32,'#c8ccd4');f(4,0,1,32,'#565d66');
    f(27,0,5,32,'#565d66');f(27,0,1,32,'#2e2c2a');f(30,0,2,32,'#6a7280');
    for(const ry of[5,13,21,29]){f(2,ry,2,2,'#3e454e');f(28,ry,2,2,'#c8ccd4')}
    if(pat){X.globalAlpha=.55;pb(0,0,32,32);X.globalAlpha=1}
    if(!_sur)f(0,29,32,3,'#565d66');
   }
   else{caraEntera(0,0,32,32,{top:false,left:false,right:false,bottom:!_sur});
    /* Piedra y ladrillo en perfil llevan grosor en los lados: dos
       franjas de 6 px con costura vertical, y su brillo/sombra
       cambia con la hora soleada (muroPerfilSol, por tandas de
       una hora). El hierro en perfil lleva su borde de corte (opcion 6). */
    if(mat==='piedra'||mat==='ladrillo'){
     const sol=muroPerfilSol();
     const franja=(fx,v)=>{
      X.fillStyle='rgba(0,0,0,.08)';X.fillRect(x+fx,y,6,32);
      if(v>0){X.fillStyle='rgba(255,244,214,'+(.30*v).toFixed(3)+')';X.fillRect(x+fx,y,6,32)}
      else if(v<0){X.fillStyle='rgba(0,0,0,'+(.36*-v).toFixed(3)+')';X.fillRect(x+fx,y,6,32)}
     };
     franja(0,sol.izq);franja(26,sol.der);
     X.fillStyle='rgba(0,0,0,.38)';X.fillRect(x+6,y,1,32);X.fillRect(x+25,y,1,32);
    }}
  }
  else if(pat){pb(0,0,32,32);if(!isP(tx,ty-1))lite(0,0,32,B);if(!isP(tx,ty+1))lite(0,32-B,32,B);if(!isP(tx-1,ty))lite(0,0,B,32);if(!isP(tx+1,ty))lite(32-B,0,B,32)}
   else{f(0,0,32,32,'#80572c');if(!isP(tx,ty-1))f(0,0,32,B,'#9b6b35');if(!isP(tx,ty+1))f(0,32-B,32,B,'#9b6b35');if(!isP(tx-1,ty))f(0,0,B,32,'#9b6b35');if(!isP(tx+1,ty))f(32-B,0,B,32,'#9b6b35')}
   extMuroAlto(true)}
  else{const lfF=M[ty][tx-1]===90&&!wallRot[(tx-1)+','+ty],rtF=M[ty][tx+1]===90&&!wallRot[(tx+1)+','+ty];
  if(mat!=='madera'){
   const _oeste=M[ty][tx-1]===90&&wallMatAt(tx-1,ty)===mat&&!wallRot[(tx-1)+','+ty];
   const _este=M[ty][tx+1]===90&&wallMatAt(tx+1,ty)===mat&&!wallRot[(tx+1)+','+ty];
   const _sur=M[ty+1]&&(M[ty+1][tx]===90||M[ty+1][tx]===92||M[ty+1][tx]===93);
   if(altoMuro)caraEntera(0,-32,32,64,{left:!_oeste,right:!_este,bottom:!_sur});
   else caraEntera(0,0,32,32,{top:false,left:!_oeste,right:!_este,bottom:!_sur});
  }
  else if(pat){pb(0,0,32,12);pb(0,12,32,20);lite(0,0,32,4);lite(0,10,32,2);liteS(4,14,5,16);darkS(11,14,5,16);liteS(18,14,5,16);darkS(25,14,4,16);dark(0,20,32,3);dark(0,29,32,3);if(!lfF)lite(0,0,4,12);if(!rtF)lite(28,0,4,12)}
   else{f(0,0,32,12,'#80572c');f(0,0,32,4,'#9b6b35');f(0,10,32,2,'#9b6b35');f(0,12,32,20,'#6b4423');f(4,14,5,16,'#a8763a');f(11,14,5,16,'#8a5f30');f(18,14,5,16,'#a8763a');f(25,14,4,16,'#8a5f30');f(0,20,32,3,'#4a2f14');f(0,29,32,3,'#4a2f14');if(!lfF)f(0,0,4,12,'#9b6b35');if(!rtF)f(28,0,4,12,'#9b6b35')}
   extMuroAlto(false)}
  drawWallCracks(tx,ty)}

function itemFeed(id,n){
 /* Si una ruta vieja me pasa la municion generica, la traduzco al tipo
    del arma que llevo en la mano: el aviso nombra las balas recogidas,
    nunca sale solo «BALAS». */
 if(id==='ammo'){const aw=(typeof upgWi==='function')?upgWi():0;id=(typeof WP!=='undefined'&&WP[aw]&&WP[aw].ammo)||'balasPistola'}
 try{const feed=$('itemFeed');if(!feed)return;
  const row=document.createElement('div');row.className='feed-row';
  const cv=document.createElement('canvas');cv.width=64;cv.height=40;
  if(id==='money'){cv.width=16;cv.height=16;drawMiniIcon(cv,'money')}else drawShopIcon(cv,id);
  const tx=document.createElement('span');
  tx.textContent=(id==='log'?'TRONCOS DE MADERA':id==='money'?'DINERO':id==='key'?'LLAVE DE COBRE':hbItem(id).n)+' x'+n;
  row.appendChild(cv);row.appendChild(tx);feed.appendChild(row);
  while(feed.children.length>5)feed.removeChild(feed.firstChild);
  requestAnimationFrame(()=>{row.classList.add('show')});
  setTimeout(()=>{row.classList.remove('show');setTimeout(()=>{if(row.parentNode)row.parentNode.removeChild(row)},400)},4000);
 }catch(e){}
}
function tryPickupLogs(chosen){
 if(!P||inCave)return false;
 for(let i=0;i<logPiles.length;i++){const lp=logPiles[i];
  if(chosen&&lp!==chosen)continue;
  if(Math.hypot(P.x-lp.x,P.y-lp.y)<44){
   if(invCanAdd('log')&&invCanAdd('paloMadera')){invAdd('log',lp.n);const _st=lp.sticks||0;if(_st>0)invAdd('paloMadera',_st);logPiles.splice(i,1);P.useT=.3;P.useKind='pick';sPickup('log');itemFeed('log',lp.n);if(_st>0)itemFeed('paloMadera',_st);return true}
   showSign('INVENTARIO LLENO, DEBES DESCARTAR ALGO');return true}}
 return false;
}

/* ---------- VENTANAS ARRASTRABLES ----------
   Mecanismo general: makeWindowDraggable(panel, titulo) arrastra desde el
   label central superior; el contenido sigue en vivo (solo cambia
   style.translate, sin tocar el transform de centrado). Al cerrar/reabrir
   vuelve a su sitio original (MutationObserver sobre hidden).
   Ventanas futuras: llamar makeWindowDraggable(panel, titulo).
   PRUEBAS 2026-12-16: TODAS las ventanas del modo DIOS se
   mueven con arrastre de clic izquierdo, incluido el reloj CAMBIAR HORA
   (antes solo el inventario DIOS estaba registrado; el reloj, la rueda
   del clima y teletransportar no). Con {whole:true} se agarra desde el
   título y cualquier zona no interactiva del panel (botones, inputs y
   cajas clicables quedan intactos). El arrastre se topa en los bordes de
   la pantalla: la ventana nunca se pierde fuera. La barra DIOS se agarra
   desde los huecos entre botones y conserva su sitio mientras el modo
   DIOS siga activo ({keep:true}); al apagar el modo DIOS vuelve arriba. */
function makeWindowDraggable(panel,handle,opts){
 if(!panel||panel.dataset.draggable)return;opts=opts||{};
 const zone=opts.whole?panel:(handle||panel);if(!zone)return;panel.dataset.draggable='1';
 zone.style.cursor='grab';zone.style.touchAction='none';zone.style.userSelect='none';
 if(handle&&handle!==zone){handle.style.cursor='grab';handle.style.userSelect='none'}
 let dx=0,dy=0,sx=0,sy=0,ox=0,oy=0,on=false,base=null;
 const reset=()=>{dx=0;dy=0;panel.style.translate=''};
 const clamp=()=>{if(!base)return;const m=4,vw=window.innerWidth,vh=window.innerHeight;
  const minX=m-base.l,maxX=vw-m-base.r,minY=m-base.t,maxY=vh-m-base.b;
  dx=minX<=maxX?Math.max(minX,Math.min(maxX,dx)):Math.max(maxX,Math.min(minX,dx));
  dy=minY<=maxY?Math.max(minY,Math.min(maxY,dy)):Math.max(maxY,Math.min(minY,dy))};
 zone.addEventListener('pointerdown',e=>{
  if(e.button!==0&&e.pointerType==='mouse')return;
  if(opts.whole&&e.target.closest&&e.target.closest('button,input,select,textarea,a,.inv-slot,.storage-slot,.time-box,[contenteditable]'))return;
  on=true;sx=e.clientX;sy=e.clientY;ox=dx;oy=dy;
  const r=panel.getBoundingClientRect();base={l:r.left-dx,t:r.top-dy,r:r.right-dx,b:r.bottom-dy};
  try{zone.setPointerCapture(e.pointerId)}catch(err){}
  zone.style.cursor='grabbing';hideGameTooltips();e.preventDefault()});
 zone.addEventListener('pointermove',e=>{if(!on)return;dx=ox+(e.clientX-sx);dy=oy+(e.clientY-sy);clamp();panel.style.translate=dx+'px '+dy+'px'});
 const end=()=>{on=false;zone.style.cursor='grab'};
 zone.addEventListener('pointerup',end);zone.addEventListener('pointercancel',end);
 if(!opts.keep)try{const root=panel.closest('[hidden]')||panel;new MutationObserver(()=>{if(root.hidden)reset()}).observe(root,{attributes:true,attributeFilter:['hidden']})}catch(e){}
 panel._resetDrag=reset;
}
try{
 const D=(pid,hsel)=>{const panel=document.getElementById(pid);if(panel)makeWindowDraggable(panel,typeof hsel==='string'?panel.querySelector('#'+hsel):document.getElementById(hsel))};
 D('inventory','invTitle');{const _sp=document.querySelector('#storageWin .storage-panel');if(_sp)makeWindowDraggable(_sp,document.getElementById('storageTitle'),{whole:true})}{const _ci=document.getElementById('chestInv');if(_ci)makeWindowDraggable(_ci,document.getElementById('chestTitle'),{whole:true})} D('safeLock','safeTitle');
 document.querySelectorAll('#sleepWin .sleep-panel,#paintWin .paint-panel,#workbenchWin .wb-panel,#furnaceWin .wb-panel').forEach(panel=>{
  makeWindowDraggable(panel,panel.querySelector('.sleep-title,.paint-title,.wb-title'))});
 /* Mi ventana de diseno de cama se agarra desde el titulo o cualquier
    zona libre y se mueve donde quiera; las camas y Confirmar quedan
    clicables. Al cerrarla vuelve a abrir a la derecha, centrada. */
 /* Pintar baldosas ya no tiene titulo: se agarra desde cualquier
    zona libre del panel; muestras y botones quedan clicables. */
 {const _fp=document.querySelector('#floorPaintWin .paint-panel');
  if(_fp)makeWindowDraggable(_fp,null,{whole:true})}
 {const _bp=document.querySelector('#bedDesignWin .paint-panel');
  if(_bp)makeWindowDraggable(_bp,_bp.querySelector('.paint-title'),{whole:true})}
 /* Ventanas DIOS (pruebas 2026-12-16): reloj, clima y teletransportar se
    agarran del título o de cualquier zona libre; la barra DIOS, de los
    huecos entre sus botones. El inventario DIOS ya se movía por su título
    y la subventana de cantidad se mueve con él. */
 const W=(pid,hsel,opts)=>{const panel=document.getElementById(pid);if(panel)makeWindowDraggable(panel,hsel?panel.querySelector(hsel):null,opts)};
 W('timePanel','h1',{whole:true});W('wxWheel','h1',{whole:true});W('godTp','#godTpTitle',{whole:true});W('godBar',null,{whole:true,keep:true});W('godDay','#godDayTitle',{whole:true});W('godZomb','#godZombTitle',{whole:true});
}catch(e){}

/* ---------- FOGATA ----------
   Fabricación básica con botón PRE-FABRICAR: se crea la «Fogata
   prefabricada» sin gastar objetos; al colocarla (solo tierra o
   hierba, nunca baldosa de base ni gris de ruinas, sin objetos que
   bloqueen y a 4 tiles o más de otra fogata) quedan 4 troncos cortos
   sin llama con el texto fijo TRONCOS: 0 / 3. Con E se mete UN tronco
   por pulsación hasta 3; con 3 sale el icono de encender y el clic
   enciende solo con mechero o antorcha en inventario o ranuras.
   Encendida: barrita verde de 5 horas de juego (3 troncos = 33% cada
   uno), llama Pixelbolt (la misma hoja que aprobé), luz un poco mayor
   que la antorcha (128 -> 150) y sonido de fuego real en bucle con
   volumen por distancia hasta 8 tiles (fogata.ogg: "Campfire 02" de
   HECKFRICKER, CC0, loop real de 60 s; ver CREDITS.txt).
   Lluvia encima 5 s, granada, dinamita o zombi naranja explotando
   cerca la apagan. Con E encendida: cartelito 1 Apagar, 2 Depositar
   leña, 3 COCINAR (abre la misma ventana de recetas de mi mesa
   de cocina). Colisión: nadie
   se para encima. Guardado/carga conserva su estado. */
let placedCampfires=[],fogataMode=false,fogataSlot=-1,fogataLatch=false,fogataFromInv=false;
/* Candado anti-disparo de colocables (2026-12-12): al colocar la
   fogata (u otro colocable) o encenderla con clic, el mismo clic
   NO debe disparar el arma equipada. CAUSA RAÍZ: update.js revisa
   el disparo ANTES que buildTick/campfireTick; al colocar la última
   fogata el modo se apaga en ese frame y, como el clic humano dura
   más de un frame, al frame siguiente el arma disparaba. El candado
   dura hasta soltar el clic (lo limpia update.js con !md). */
let placeShootLock=false;
let _campMenuFor=null,_campClickLatch=false,_campSndEl=null;
function campfireAt(tx,ty){return placedCampfires.findIndex(c=>c.tx===tx&&c.ty===ty)}
function campfireNear(maxD){let best=null,bd=1e9;for(const c of placedCampfires){const d=Math.hypot(c.tx*T+16-P.x,c.ty*T+16-P.y);if(d<bd){bd=d;best=c}}return bd<=(maxD||2.4*T)?best:null}
function fogataOk(tx,ty){
 if(inCave||(typeof inBunker!=='undefined'&&inBunker)||gameMode!=='supervivencia')return false;
 const ptx=Math.floor(P.x/T),pty=Math.floor(P.y/T);
 /* Mi caja completa, no solo mi tile central: si la fogata toca mi
    sprite o una esquina de mi colision, la previa sale roja. Antes
    solo evitaba mi tile y pegada a mi me dejaba atascado dentro. */
 if(Math.hypot(tx-ptx,ty-pty)>5||_playerOnTile(tx,ty)||_zombieOnTile(tx,ty))return false;
 const t=M[ty]&&M[ty][tx];
 if(t!==0&&t!==1&&t!==13)return false; /* solo hierba o tierra: no baldosa, no gris de ruinas, no arena */
 if(typeof floorAt==='function'&&floorAt(tx,ty))return false;
 if(campfireAt(tx,ty)>=0)return false;
 if(typeof flagAt==='function'&&flagAt(tx,ty)>=0)return false;
 if(typeof bedAt==='function'&&bedAt(tx,ty)>=0)return false;
 if(typeof workbenchAt==='function'&&workbenchAt(tx,ty)>=0)return false;
 if(typeof torchAt==='function'&&torchAt(tx,ty)>=0)return false;
 for(const c of placedCampfires)if(Math.hypot(c.tx-tx,c.ty-ty)<4)return false; /* segunda fogata: mínimo 4 tiles */
 if(typeof logPiles!=='undefined')for(const lp of logPiles)if(Math.floor(lp.x/T)===tx&&Math.floor(lp.y/T)===ty)return false;
 if(typeof dyns!=='undefined')for(const d of dyns)if(Math.floor(d.x/T)===tx&&Math.floor(d.y/T)===ty)return false;
 if(typeof gatherNodes!=='undefined')for(const n of gatherNodes)if(n.tx===tx&&n.ty===ty)return false;
 return true;
}
function fogataTick(){
 if(st!=='play'||gameMode!=='supervivencia'){fogataMode=false;return}
 if(!fogataMode)return;
 if(!fogataFromInv){const slot=hotbar[fogataSlot];if(!slot||slot.id!=='fogata'){fogataMode=false;return}}
 if(invCount('fogata')<=0){fogataMode=false;return}
 if(!md){fogataLatch=false;return}
 if(fogataLatch||_mouseOverUI)return;
 fogataLatch=true;placeShootLock=true;
 if(campfireClickPreempt())return;
 const[tx,ty]=buildTileAtMouse();
 if(!fogataOk(tx,ty)){showSign('Colócala en tierra o hierba, lejos de otra fogata',P.x,P.y-44);return}
 placedCampfires.push({tx:tx,ty:ty,logs:0,lit:false,fuel:0,rainT:0,dying:0});
 invRemove('fogata',1);
 if(invCount('fogata')<=0)fogataMode=false;
 sPickup();P.useT=.3;P.useKind='pick';
}
/* Fuego para encender: mechero o antorcha en el INVENTARIO (sin
   equipar) o en cualquier ranura/mano. Cuenta robusta: una ranura
   sin n vale 1 (antes un n ausente daba NaN y «no tenía fuego»). */
function campfireHasFire(){
 const cnt=id=>{let n=0;for(const s of inv)if(s&&s.id===id)n+=(s.n||1);return n};
 return cnt('mechero')>0||(typeof godHas==='function'&&godHas('mechero'))||torchIsLit(); /* mi mechero DIOS tambien enciende la fogata */
}
/* Si el clic cae en una fogata lista para encender, manda eso y no
   la colocación de otro objeto (2026-12-12: con varias fogatas
   prefabricadas el modo seguía activo, el fantasma rojo tapaba el
   icono y el clic intentaba colocar otra fogata encima). */
function campfireClickPreempt(){
 const c=campfireReadyAtMouse();
 if(!c)return false;
 placeShootLock=true;lightCampfire(c);return true;
}
function lightCampfire(c){
 if(campfireHasFire()){c.lit=true;c.dying=0;c.rainT=0;if(c.fuel<=0)c.fuel=1;if(typeof playAU==='function')playAU('mechero',.7);sPickup();return true}
 showSign('No tienes fuentes de iluminación',c.tx*T+16,c.ty*T-6,2600);return false;
}
/* Fogata lista para encender bajo el cursor: vale el tile Y el icono
   de encender dibujado ENCIMA (centro ty*T-10, en el tile de arriba).
   CAUSA RAÍZ de «no deja encender con antorcha en inventario»: el
   clic se buscaba solo en el tile de la fogata; al clicar el icono
   (lo natural) el tile era el de arriba, no se encendía nada y el
   clic encima disparaba el arma. */
function campfireReadyAtMouse(){
 if(st!=='play'||invOpen||(typeof constructMode!=='undefined'&&constructMode))return null; /* también con fogataMode: si quedan fogatas por colocar, el clic en el icono enciende en vez de intentar colocar otra encima */
 if(typeof mx==='undefined')return null;
 const wx=mx+camX,wy=my+camY;
 for(const c of placedCampfires){
  if(c.lit||c.logs<3)continue;
  if(Math.hypot(c.tx*T+16-P.x,c.ty*T+16-P.y)>3.4*T)continue;
  if(Math.hypot(wx-(c.tx*T+16),wy-(c.ty*T-10))<=24)return c; /* icono */
  if(wx>=c.tx*T-4&&wx<c.tx*T+T+4&&wy>=c.ty*T-4&&wy<c.ty*T+T+4)return c; /* tile */
 }
 return null;
}
function campfireExtinguish(c,resetLogs){c.lit=false;c.dying=0;c.rainT=0;if(resetLogs){c.logs=0;c.fuel=0}else c.logs=Math.max(0,Math.ceil(c.fuel*3-0.001))}
function campfireBlast(x,y,r){for(const c of placedCampfires)if(c.lit&&Math.hypot(c.tx*T+16-x,c.ty*T+16-y)<=(r||112)+16)campfireExtinguish(c,false)}
function campfireTick(dt){
 if(_campMenuFor&&(st!=='play'||invOpen||Math.hypot(_campMenuFor.tx*T+16-P.x,_campMenuFor.ty*T+16-P.y)>3*T))hideCampfireMenu();
 if(!placedCampfires.length){campfireSoundTick();return}
 for(const c of placedCampfires){
  if(c.dying>0){c.dying-=dt;if(c.dying<=0)campfireExtinguish(c,true);continue}
  if(!c.lit)continue;
  if(!calmMode)c.fuel-=dt/300; /* 5 horas de juego = 300 s reales (1 s = 1 min de juego) */
  if(c.fuel<=0){c.fuel=0;c.dying=3;continue} /* llamita pequeña unos segundos y se apaga del todo */
  if(!inCave&&weather==='rain'&&!(typeof rainShelteredAt==='function'&&rainShelteredAt(c.tx*T+16,c.ty*T+16))){
   c.rainT=(c.rainT||0)+dt;
   if(c.rainT>=5)campfireExtinguish(c,false); /* lluvia encima 5 s o más la apaga */
  }else c.rainT=Math.max(0,(c.rainT||0)-dt);
 }
 /* Clic sobre una fogata con 3 troncos: encender (o aviso sin fuego). */
 if(st==='play'&&!fogataMode&&!invOpen&&!(typeof constructMode!=='undefined'&&constructMode)){
  if(md&&!_campClickLatch&&!_mouseOverUI){
   _campClickLatch=true;
   const c=campfireReadyAtMouse();
   if(c){placeShootLock=true;lightCampfire(c)} /* encender con clic nunca dispara */
  }else if(!md)_campClickLatch=false;
 }
 campfireSoundTick();
}
function campfireSoundTick(){
 try{
  let cv2=0;
  if(st==='play'&&P&&!inCave)for(const c of placedCampfires)if(c.lit||c.dying>0){
   const d=Math.hypot(c.tx*T+16-P.x,c.ty*T+16-P.y);
   if(d<8*T)cv2=Math.max(cv2,(1-d/(8*T))*.75); /* radio máximo 8 tiles; .75 porque la grabación elegida es suave */
  }
  if(typeof mute!=='undefined'&&mute)cv2=0;
  if(cv2>0){
   if(!_campSndEl){if(typeof SND==='undefined'||!SND.fogata)return;_campSndEl=new Audio(SND.fogata);_campSndEl.loop=true;_campSndEl.preload='auto'}
   _campSndEl.volume=Math.min(1,cv2*(typeof vol!=='undefined'?vol:1));
   if(_campSndEl.paused){const p=_campSndEl.play();if(p&&p.catch)p.catch(()=>{})}
  }else if(_campSndEl&&!_campSndEl.paused){_campSndEl.pause();_campSndEl.currentTime=0}
 }catch(e){}
}
/* Iconos de la fogata generados con IA (2026-12-12, hoja
   fogata_iconos.png: apagar / depositar leña / cocinar), SIN texto
   debajo: el nombre sale solo en el tooltip del juego al pasar el
   cursor (cartel crema estilo menú). Nada de title de Windows. */
let _campIconImg=null;
function campIconImg(){if(_campIconImg)return _campIconImg;const im=new Image();im.src='data:image/webp;base64,UklGRnYgAABXRUJQVlA4TGkgAAAvv8APEA1AaCTJkaSsvrfZ/Al3r0UQ0f8JYPe9R7zcol+lQS8J2fzcYJJLQC/FFPh4Qk8UfFwy4oSCDy7TuagGQdbUpwpKoiRtFDBnRBWCRIuqP441SVSAho/HIwERKtERDa50eU7JrDJq3RGN+olI9wAh386hJsryQaMVobvVBFPuIKLKgiNODqOANcE4OXihe5K37Jr5ggHkyLZVK13fcGeo+YfD2N1h419uYe97BJJc224b6YAgCKLg8KqjR52Hvf9V9LjHqXI5sLIqGXJuW1ueaBPck0A5Vk05i/9fT427PrjDG3/faP8nAP31KqZcQmK2t6dMfF6kmtMxCDGBm5pUjU4Yk1E+uemM/mLr6zn0CXFX8959upfNEElOaQwBfVcIY2UYzq/IC4hYoN+eGAx9tBn2tKYeXu68xPf+OdK31remdiv6FWtmVSFmcwIw0890XW4P3U7y2xNPEc7ezNxMbhAVoT1q13JTc1dzt5p3RAKUHQVNgFjFALOePxX9H1wTbPGnj5YdFUfFyMJwpc3E1uc+N16myAA0Sk+SpPb9KSAkqbsRyq49QILdPF1Gar9LQkISVbgO11xXK2GrWV3l2VYMxoz1t/XGiZkb0yerTNGL9QL0YSS1LacKSRIShPAlqY3v/dO3Jm2AWqR4tuAdmVHJx5PrWX/PLPCn8rAf51r7bLw6mt45oc3DrRNRlJME3wCsJ0XIndzFQyQaZcqm0B4dPLHDgzzEIYCoRocwpackY8EYvu+H5em/scgWIFr6znq1s1LOGNxmt7l9JP8qEk9eTr4MIFWYKU2tULfj2ZcUSYn362hJEfFIqvlQPowAAEE8mP7+5Mari1vT9qoAgHTeldVPxZ8yzwmOSuvixVnvbDZzYbZR3VTWHIF8mfkejIGyJ3tqV+JdRETEEEV4KgBg0Kl84QsL+TVjEXJdgT6c1TaKdeMOR73WQTYG1k1bn1gTAExWgRnlhcf29BEfZB4e7Opr6HsAGlVjNTxq1Syqse6NE2vvxu8yqrK/l/3VT9XV6WXzR4+GNR0Gm9ErCkWktodXTkBf78SY2nd5EVZWfy4nfx5WP2b7R0yk9KkKgaEJDN0u2gAi7JtglRApDDF5g+xiWlVY9v97LsfNfT/PmVHd3ty7vUVltO69996t4t57771LlnvvbYuK6xb33vtKmjOStq9771slnfPcNzhnzpzR+poU9A3LUtOU99AL1bVw6MDQ1VtYmk571jDYdOEELpXhQ21W4IPT3kDvCV0qulQ0PZlA4YWTgkJ7z0JRUw/LSY+o6UOVF1DdYGCuUEGvoagEBS2YUFHj9J6gXhYHLj1LFx7qTlME03vvPTQLc8OlO1TQNJ3mukRjmN5De5Gh6aE7LD1ZYb+FNNjzJhxq+NBZKuoN227TjvT/u8YYc62d7E6ngt6pTp623aXHtm3bz2vb1ivbtm2lqo0002U8yW4EO9lrjTEs3dqmSHLzfO8XkdnV5O4Zaej0iJmZmaWVme0lMzPTP8ClYGm2V8wMYmZoYY+saaqqjPhCQFDk/2gTICCebHM/n3rjTiSmhBcFAqFE37L3kbVVu5k7RsirOWczW2BKcApId3ZUApnrREhBSc4CWuCJcHPMwaIoubWc/eAK7GnrUYQbrRBawVxbIQSmhObJgEKQEYC5r2y0gRK63HQRjKghShAEDWCOeUQ1KZm1/MMHZ9fzx7AizLQLM+2s7FIBIsCF77m9QEwJTAJ/DZhhW6W1ARiMz+3Ai7/0o/sIRXqAj+kNRMueuZ3giJEKV2KqRUFIKkASqhVYum3jyX/86L1X05iQI2rmYDvv4JSOTdNYbxcJsQ1pJcnh9YN0A1NMVmsvgWt/1X26xSob3A5oufT9RYujffIAxHM26BbqG4dzvnaEaJuBW810I4ezA0rSFpVZOu34yX/9yCdcB98K6VmQ9XsyBjqhLTkmHyUwxaVraDG2VpbglC83phBdYkaPLmU4MqHVWAnTm/UM5ACNuOlhaJVQG3CpDuwImmCJ+CxdL/HSm/dhc5Nj25gBkJ2+PMBu14FFKJDr+EiTdn+/3OhD96++ON5xlqsfUCPUaTOneKmJUc5fbAFdMNtL11G4t6/HLCr1XBMj0YGvxJnisxMW4iIckMYlEAgKZCUDlpYXe/ktAy3P+ReZwQEpwGu6cdBw6Mb58AFEmHb/vsovF4cKVmFkQaADJ3+Jmfe6JfRE2wUdr6p6FiGtDVZAmRGC8SgBpDy3bymtmBCKEUY4z3bhiCbg7vu6MVNsFoZAIKAUbrXWEHhgAZQmvd9FXvK+h1bpSPZ3Bp7KxanHYKaNB4SoUCoWothE1ziRJpHWI75uOof1ZdMsLm2SpVfzPRh5NmWYby+UFsd8Q69Bs02FU+Y6aGVjpIZIQraYQYFKSBGhzT/PF5BquleIOkRK0wSkRMJ2eaiVoXk0mjBL6Uy57qZaE1uRC0STFJvrRuqEOmEcd5GpSjbiQ+AHShPsrHq/i738vYPf4uwpsGiARoO7SK0q/DvZHrS4bpxlDEDgAUIS1YIkm5wsWl6FoYKm616jq6otA18XI4vM4g1yKMiULZUKoQYUZj7EAnqIchU9Ystfu7wFiQy0B5NvuqkGbhHZVrmPnWKKy6FiwfVDMANrmP8BiQiQhnKsHKBA73WxiVtO+8pkn2ctAa/pxlN0gtisspHuEztNSBFbnQaBTJQRiIrYIsnKKUXHi8xoLU3BgUYa5vt1b8Ccn5fzD7BkNwwp3yJLSokdPJ8k4Y1EZpOHUKZEYuLul6bFvUd2ca+RwY7hAnsgxWhH2hSLjfOdLkpVDa1mMD7QazxEJ6oprnvSpNc+yiG4vc/FJ25bE2j5yb+Ae883lL3H/XQGYruNngWoTlP4AAYD0iGkSZIS3WXnBldmll1f46SHtiODWdWJLKiZgUXELmBy726NaVRhdW/dexNfCMqA8/wtzL3nFf6CtsUCe90FMhI2xaGKsRydHhbcBR+2RGjAx9MEwudPrLi3WFdz+gVEBb3NZBV29dHn1c3egV7Xm2Rug5WVY1lP5EznSAM56AoYFuns5yikFxIHVJNWAAt0LoOc7ER0SiAzGwgQiETyN4sJ182R6iRtsEZYtgCtd80JSZjl32boOHcG3YXY82J0OBFV0w0IA0l0cyoIcdSk2efVjSmGHMYUKNci0fHAK2rgWgiKkLMKCZyRgaZjVwNB0buY9u8/3r6++YDNzGHfzz3EiuCf+B4T14o5DWWwHZpuoyeiUM/SBcIrO0yn+nlaoDPJkXlNSq/KcqPyJTY7aUK+o7aBZG6S3DqMCA/CDEusODVipp4Gbl8hQSCDhQJuI85axcvceSYd1CRDuMga17qxyF+sPmJdibxOtOacNpikGcRwZlXQ6VGFCwEezT/dsRpzigWj0xh609t6exTHnTlooBtoFcYQbE6Km+R+89bHE1rEUQALhIfLkGKagtt/X1gMmkDLeEGH3EsDiCB+kjjTe0ZkgLLKOf+KHhFcGAcohEu0Yct1E0Uo3AIJWYZ9vWZwdEssEssKRBprHboVG6EYI9PP64WRWthDRC1zBRLUOyKvqHpj0s2irLHTkWBjNsYSMckzNpj1jefi3jqL8J4xd6KkIm8wR9Ic9X+73DQmtITGZR0QVN+NFKvQnWR6hU2Yaa2SGRCJjuyDP8TKJkQgyVUn/U5IrX2eK7GPh5mlsgGwFAjFfGqqC4amae2emWSHFwe6kRNu4ihPgYhA2x8ZQ3JbP3XjG10CQ+wt7/2VHck2yh5S8eO6JC0mXuKdRgvVNYZEJUI1yVfGiyw+AgpiwnGZ2SulmcwCoVm4SNNI/mP6eF6vSRdUQzBxDY8gxIwuR0JLvZUGtNe3ufcTXHzKwzeaPfeNScoc9fhI1cx6UbAS/WpIEbfSDR8Ta4hykmiJrKtAKv3dcNSqOhqh7Q/WoTGGxNs85srXRwqqDYlu6x63Xwecce8hnuCGGGzkTxOPOeJ3/8imIMEm9SsjEFDKvkmW1cLBDBsU0Z7lojUTJrJyqqkC1VaWGqGIbAx6rQxEziHWjkRZlkZk4u+7/MgfRKTTjtdaVwJidUiLFSSlfbX1uc4TXaqQBpApPuVxsEvRZC6RErwipIA/tDCtXmJ0AlaByv4YinqSR122wpEdlBh08Ty4YIjb8J+veZqFjoGJwXIU64r9OrNhqzRodflZveKWRd6qmZhrSWFFOA74w4LBMdJUMDE8OIpEygGyoAGgTXQghYxGBISaAaYoCx+df8bTN7Wbchs/0Bl2/w6SnQ80J0gRYCik8vv454CipPprMft8kbn37F8TRbAEvPa+XjxYR4SpWWJsHkVs/dfLH+YBSGBiOv7yBwsNAYYi7+TfvYaHAaSrAXdE8jQhrSphqbo3n080S3idqBRoJpmM4h7BK1YJSapx8zeP8xY+Cbj5ezERml6EzfNfW/Xb4R6D9/kok5imPsuFEK3kDAxKsq9w1AiBBYCUT/6WFwwkYStABrKU3ntEeO+2xiP7UMrsX5E2rTlZ4tjvGjnOIyFMm8QmEreS2D7jqSbJgeVFgGtIvg2qaqMq0VZkiMb1q5zIP8uYEojWBJmVbJuuHCWrSOgDuED+4Sfd3XUs5M3uRIomkxguVbS4PjWSpMM/L6PAZeDCGreju+qmc58RUnhoKXIyZJUYwBvvjh9GbAovDiJRBq4L3r71GLt9Raf5dKO0IZXOB3UHOFb2crxo0MwyCaVkmhViOMpX7cXpGDBGGNhG5961wsDV/3bqgUls79/81j+UrnmCSzFOdCIZGQg3OVWlKmSFwCGxTQRSLpG3ESoMFyVxNdDS+QNchLl1dUEt0QLXdgytUFQDtQWPuO3mr/bGyorCFotA3PlItkDTGMA6QJezTHneQicOqQygQAbKiKvTLXTTslPvbg7yvIHdEWbqmLIbpqnr6PIf82LXxDTaj4gnJgFjXgcIQri2LwZxN+hfngWCcoqoA+gQY0yyTvqCT60Uvl0GlSKQN1hVIJIjnZlBFzFsWWC7aG38AD69K0eh0C5eyQhAsxNXlDk6eNUBJFjZ4T9X6qlSWF3NRLiYoQXr2Mo4ZuwagH4Zqx7cTQZSiRS+DKTYFzjCh4qIJHWYahSZVCkjVda+jzm+se4eiUDqtQgEiUr0HKBejThOQCA7n39GqR3sEIwAEqeE1zSAgm3ExDgNypwS1gR+qTawSUwS2rzo46MIojHTz4gVzQLLaMbAqUwYk5cmvexj8xVbvkuUSpuLgrNFAAkgfx4a0C/PoCwJkGqa4PBovPoyhkN3zjAGpIQxsO+RLVKGC2no0BUgVYYwY2dCrALjfa2BxO+SyVSOGuUCpNivNIuOzjhuvY6mJEoEUst0mZyyMSd774RJJO5J3pvfkLgbCkKpkOBZCCiDdHdngJQmEDtoTQNQi0BESpHaPONHh0YLml8EIR1JQbtFWI6Fl3+FP7oe6zYT82QWUuSz6oEBNljKlizaRQXaMM/BJ9F/GzNhgEMQITMXKAaVjiCUEzOdlQgQonEkGQ6B10eREeCBQjRSiC14m9UBfEFlgRSx+fKsVBP2SSTkpn2BAsOlYHhWIIP2uk08KhGJw0rW+m3hJJuFEISjktIApSkFSOJxup+/PnMADT+w8/veCWS6JwKkiVWCXz/e236zXN/FgAEO0zvr1v4bFXVWlrkCeXdRKk0wCbV9wc8/+gN/ZYnNTce45l1shR3wlFabO+FaD2p1lomQCTHKZbEaPkGT7v8pYIEF6nk9ZVkVtTmbgKXKhK1C1ilTmkZnYzElZJuMbUA3TiRICBqdgU/e8HH4AqFiEIX2JAgPmoIykNE8p1YQX4ZoawpZfdYAy+27MqsLnIO4SMLo2eZDx92VTdVvmczwkIVPtsz4UArVaybjBJ+cnga0d8aDa7kJVuMtcWtjBjvRWUdaRfw6A+Su7vTpuPhkExNSLKa9eloc909/glDxabvrd65a7RQaTrS/ccnRt16lbNgrKsksxQnkMrjX3HseRnKXvNP3swgz2ipSW2im6rQHEHvTvrmlHEIFuHe3K/DYvT8lFNza2MjjKNh7IkekwhU5WDQWFfY+qvQ8Ml6XjTFtkvUz/ah2FUgxId6afyZMQmlyKvPTxCpMacc9SccrjUBCAlSDcYsrjiTmxI8KukqiIpY0lYAoTWJt9Mp9FNAjmwyw091rR9vBtidu58FdtMrp3mauMjjT1Tj17fu9tin3WU10JMaY8qeC4/6ovreXwKA+8YZP2v0Ngw0zJoBEbviEX91hYt3hHvZD03/nCj19L0WQJUkjEGVy4l2/ZmHm2Z/sWUbaHvyV1KqDXkIKXlGLo0oHqqy2kT6Q4XjFDTUVgac1WGLGWJqJzDQNuOtjkSjBHwpc4EmAMvPTfiE3L+hzo8BCh7EouK00peW3ZNOiOgb0QwgUAEiV+aiSnK+PD+c5gTKWAYJ2V4Z2V1bCTHh/sKyql8nJtTjSr9GMJocgEimyfVVKYm3+dvn06I4pKl1viVGEIU6LYYuzJkqzkf7x6jGwROwYjPIQZctDDLFydZlc3wWcDm65HyBBAwA+gUACEm2QmGX360Wk99qWuALwivh3f8GX6KPAlo7PzqfY/ImXAxFhFCy873aBr1U4/lxhRdN5sGJv9lcyGqEOLdJ97DgAI4HGx4mFmRfQdf0YWk3fPL2fLnhc1/FTEaJy453zCO+/B0fRrkH+mFynZ67fmxj/N9c/husdmSBuCrASZGrO/3soTL+yUmuILSEiIBTXq7MeY0gBmeY7j0OYVbR+SxPV5Iif7OStAEiPIResLMkSitta0gbGY4WRhqMu/YVKc/rHfFAWLcnQOw7a1umovWq1ny49AxjAj2xWYIhrSPRkL/rip+rdJaAbYWhTMUhEiPnD52sE/p+HbGvqUa3OeUF+e7LcoZvnQGhxxj0Ov15MsYrHCGmA437NBMd/QNNRrmZJ1bhsI+F0wSo0TeP6EVKL0d3Wj6Us+BQuh7E21/0OyCZj779tui/Nm/+uJchEtDEKJ9JAZgIeQBmfubcHBirZQg2EmgFYJsQfwixf6RxPXI80ecsCZLox9TVRwvFfITlUpmjAjr6x9lIysa25KUurIXDwH97njE87EdIa4QaFgB2Oa3C4KMYgxw9srx3K7OjKz7+tqXU3HH3eeT9/4IvOhpiz7T5uxpCwBm9AxMOWE9JCli5ARJEnoi27ZUBlI5Clxs0hb+x08hVehGaiWitu0zovzJj3kyka6yyOvqfTZmdmu7kymLlIvPB1UNJTihxEW7WBxggL0qSHL1iAFTUANviJGNHw/HcscEKw2jBi7cBv8/NZcz+sOsPJ4UHh2yZQwMMDUmTOu/SAUCKTUukEQuyaZOJIAq+FDw5iSxPuwtGk1JLCkFzVqdYqH6JxPCQ6JnCntauBWq7cPc7Twu17AbSI7cUdo8AJA2Ao4l8vGdLMsk5q/v21lWYyBq/4+CZUVpr5vYpW2UbanqRpeEdxgDOvI7OyEI5/HWwahCXw0X2Eh8dbwxkiD/opW+YIghd4oAWCkZCMEPuUK+QAuwGgC8KsaLuGbdwxK8Z3EjIMNZ3Gq5Uu+B+Z86/BmKUWZ5ys6ZEvq1YmvhAoUHOvjCVhfoJKwV8gAVCWKsWDUVoc0LXbUFZ22V84bYZkuxZmmR307lffXyY07Ea+TYZs+fWbqrYJHB2sL5Bd/Ve4iIoIjLF1oEZtdumv47Bmzv+c/xG2PUK72BqIgJgiD6yfSYZeikxXAk0x5JtpIjJDybL5XfHu7hfsXdXLcd07f6nsDl0iNI2Q5R4ULI2EBXCM5bGmIuAB3dxoSV5xbexYs2tDboYL+D4usdIrNaw2NsxMDEsSvmLSBkpN50m0KGi2ZgwM0hnKKoU52bimp6Ev0K/DWmJ1mn3QTOhL6cjBEyg8w/DBrmPG0lBwVkGqw+snrvO3DTvWzCRtuX9+RZtKGqTIyBoh7rW/dVsjD/MCFWIVuQgC/NSKKYd1qEb4w6yNS0r/HAAhgJDQD/h1XwErA6MrhJpehiDc/ZucFnmJ7JJqFloyUUYG5c2ikcgYi0ZKON41PxVOCQOJICIpYCAUDIoWDHIE76ZyDi5o4IohQoEeILcD4i4wgOdtbdlw/x8HDgoOUJLLXvGSHX2gQbmbdiyxJERa921WcVlRD15HlWYcUHovwIMMUNZ59gWyW6W4YeNy23C5fQOnlY/c5GhywtdXMwKSrg0PqIogw7On+ceqJUfNRizUz45Wt/5mjmFLh42loJuHUbZlfnDvMywiooBhKjs4ICksWqDElC/Pc64OhE2GroALmqYOoDpkZlVlSUQ7TiaDZFR9hFQFDJ6jRhi0NMtSu8YAXcxKo/cot6qGOWSJMPMEfOjUh/aBIa6RxELcaZCp2hlKjJLE9gYwZp75px0xnTIRGVIiHWuup6rkN++lxVF4KpMhkyETkgZWWGLd5W5UCy8MNFn5LW6BIflPtM0QJRGBlc919KCVt0GQYmorpt8nW1yUAGRAIOusRffpESbyYaoJJHe9HlnRmF26tJvCrGmWUvUor5lPrGpr0znReIDR7go4CYgkROLPJo8qb86UXelo8bJKnd/X8SlPItKFAoMWANKBOwLghnfiFncZhFeGws0F+4e8p97LeNAUazDEGq2+SgNHy0dM6Oue/ANy1jazZ0FsKkMZsRnKOp/zLNkihTDz0Ei6sYZiNch2+OTTVzrBjT8iJNNVwzWaE2yXe+30Crfr+SJnA2jgL+fRd9seepXkyhQqqhM95zc0r3LcH5yn5VlnMsm5yNKi1mNyrcakerJtJkZuLtWkbSYq0Q5vKcb+ftoWnGUYcg29xCEFAW+L5z/gTbY72CekCOfgNptNuIbM4sHCMomEDx8FV5mjFnDHdjqcwdmZMiQ+ach2VuQDJxep34L4ZqGj8+Y/Mmv+wwtm2DUYwdM9ZpHS9NiKPFzKEoACZCADIoGQEEa+DxUy9MbHMMdetzhzBERxK8lEwffJbBDIvTe6DNmGQFXVaiwHa2jrkZvFqnd4NgdYht33LpAkMwlzn9wmznZoVb/caqTrABupqqkRaYGFNenl2LJlwW07ZmxdgWsDjWgQTcfTfr6qUC4VPz1Z7ZZI16mGzqk/kD5mUY0Hy4NPrJu/H74MPAVFNCSqw/+/rChh+m1BhAlVYd7LREuWf7CjKLpsG1CWSkGGDCgxdM1CEHSCccHJ5OcMxbyRk+uRDoSDET3pXPSeZ/K3wwN8bWGmfdVqIDNQVSUIF733UQjYQYa1Lr58hJzNJdd+35WGiUDlhiYJGNM/lyWwlGDBIYIxeZGM5eTWXHnvJX597Hq9XGS6ZiunkjKRD5qURGdVkMGf6ESy7cwsbSwxICzzAVzGhm/D8mAo3uBqMxVpsv4QLBn0rDrzL2ThKLpSPIqyMmC+cdxzwxEoMsZJCccd/pKhuKc+me+MazWooxPgpmwXiQC4aFAFSC906ayXdTQwzFXAJck91uZsausuC+99nJDw5SP90568IWLi/6JM0+UK54+qXzDDxJUyQjoz0+QnGqg0JZsYfJzVFooG2kiTzfq4t97Adfu9wRiKv6qem07TmGcaW+4VqU+WgZV9TVDR0+OJOg76+CqNQMrKiIxXn9yHIVkUsEH9OghQnFOdujZQvdHefo6i8cwdBDIikBiwAEfhU4Idn9G4/R8KEhekL7V4OBpVL7irElf1aO7/CzITXThN22d9ffqbIjUETuUW/v89UvANn/+H1TrgEGqF4rVHRTsQIPU7UiQkIapOFrNSL3XanIWzpXLE2SLw4JVXyo1MN8hW0BuaFrahRb3FQwuEhHlmIMwcRSauX1VHfoLUsAaZ4ao21rBZSyQyDEkDtRRrjRZZr7r/tHP7CZ8aW1ERAP0ywpHN2ex8yZ1e565eIE1CgTf2/koZhBtNg+sV5EBo59EMXGW0MkeRDZHuePehAy2aAYP7Ms5gjLuldNu8VyKkajJzwMYmtnWPDE2IZG+rW2ZpCae0+/hXzCu4Y8P7qvTAna/NMfSekXaGbsyWl5osomNayaYKR6S27Y8bXI7wVGMBBUgNX4tKv+2P/6pihDahOKc6/cDasJGZhoHQqDdDyJQgCfCDCgqOXkg0i25yYBdhzUUPVjQB0JUjLXvzPphuYlHfMLvQaOavQCKUBt2PHU6EoAEI+J6mCEU35qK/v8AWt634ypBIHlAWSnNl7GT5EG3NVW69kDSEb2s8W2HofaueOM8JqI1WqJQYQ1ynsA1w0vDTOeCpNMY1FPdzbi+fVa8tciK7RP1XvbQ3TReqhI3WL6mBWw52UZIoRzQ7VdLCeIkrBQQiXaAvuNOOP44NcuvBZN5b0uB4EN703yVhUQY3JfhXXcCLU+y5gtwGqlqyZOzgpENjepVCNIfK1gs4dCZfF4cqoDfOWc9CkQWqY2ojxdnDDvHVIK2AEhERHry6bykiLt9Hcaefc+vyuMnXzR7cTBoT3GJlwYhG3IVAkdx47wpW+akqtEIgFV2PXYb7Bx5MWwBU0HfyrU/bxMmPuMX+I2hmCXE1expgmQVGg3ckbmDRFB8I5ZrB1S6kqzH05rrlcf+JKaQ3rqmiYLY4/WlP2PfUsuOoWDKltddNTjUg+KmbLoCH2Nn4uOX+6FUcc8QuizJjhanaCChXRWzH2kci01Kc4fSnPP9ON4CQhhJoqEGQgxDCBM8Jgx/ir8RABVwX3z3n0j8JrTjAMpZlOYAqNmKYkEUg5R8nRiAkAKNKHgadeieT99tpf49Z1g46UcpX9r35XUEigcjMAEjJ/2HPdixHCtFFHYcbYcwGYIiVxis9J7lTxSkycNiCkUcuN7EShpLo0DpgmWjgl0EDRZDAJXYMs935HVLkFOc+6f4jZ+lf4SG74+dc4vqjAAegtJIhikEtJVJzmTviHU0la9eO/2dDoZZXWqshhFo4Fqh+oLZG0MQzxphZFu/V4gHH46hnfMooQwm1HrJ8rYjGUbMuha8tsjjwxKcMPxIiNLD/uXtYIesvHy+2pwEq7TSUVA1FTFU7GMbUDrQRHWb4sydiKFF/gKYQRSpEOk1wDSX2ae4WO5XIDIAW8OQbAQA=';_campIconImg=im;return im}
function campfireTipEl(){
 let tip=document.getElementById('campfireTip');
 if(tip)return tip;
 tip=document.createElement('div');tip.id='campfireTip';
 tip.style.cssText='position:absolute;z-index:37;display:none;pointer-events:none;background:#efe0bd;border:2px solid #7a5a34;border-radius:5px;padding:2px 9px;font-family:Oswald,sans-serif;font-size:12px;font-weight:700;color:#4a3421;transform:translate(-50%,-130%);white-space:nowrap;box-shadow:0 2px 0 rgba(42,29,18,.35)';
 document.getElementById('wrap').appendChild(tip);return tip;
}
function campfireMenuEl(){
 let el=document.getElementById('campfireMenu');
 if(el)return el;
 el=document.createElement('div');el.id='campfireMenu';
 el.style.cssText='position:absolute;z-index:36;display:none;gap:4px;background:var(--brown-700,#3a2410);border:2px solid var(--brown-300,#8a6a3a);border-radius:8px;padding:4px;transform:translate(-50%,-100%);box-shadow:0 3px 0 rgba(42,29,18,.35)';
 const tip=campfireTipEl();
 const mk=(idx,label,fn,disabled)=>{
  const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',label);
  b.style.cssText='display:flex;align-items:center;justify-content:center;background:linear-gradient(180deg,#f7ecd2,#e8d3a8);border:2px solid #7a5a34;border-radius:6px;padding:4px;cursor:'+(disabled?'default':'pointer')+';opacity:'+(disabled?.45:1);
  const cv=document.createElement('canvas');cv.width=48;cv.height=48;cv.style.background='transparent';b.appendChild(cv); /* el CSS global pinta los canvas de negro */
  const draw=()=>{const g=cv.getContext('2d');g.imageSmoothingEnabled=false;g.clearRect(0,0,48,48);const im=campIconImg();if(im.complete&&im.naturalWidth)g.drawImage(im,idx*64,0,64,64,0,0,48,48)};
  draw();const im=campIconImg();if(!im.complete)im.addEventListener('load',draw);
  b.addEventListener('mouseenter',e=>{tip.textContent=label;tip.style.display='block';
   const r=document.getElementById('wrap').getBoundingClientRect();
   tip.style.left=((e.clientX-r.left)/r.width*100)+'%';tip.style.top=((e.clientY-r.top)/r.height*100)+'%'});
  b.addEventListener('mousemove',e=>{const r=document.getElementById('wrap').getBoundingClientRect();
   tip.style.left=((e.clientX-r.left)/r.width*100)+'%';tip.style.top=((e.clientY-r.top)/r.height*100)+'%'});
  b.addEventListener('mouseleave',()=>{tip.style.display='none'});
  if(!disabled)b.onclick=e=>{e.stopPropagation();tip.style.display='none';fn()};
  el.appendChild(b);return b;
 };
 mk(0,'Apagar',()=>{if(_campMenuFor)campfireExtinguish(_campMenuFor,false);hideCampfireMenu()});
 mk(1,'Depositar leña',()=>{const c=_campMenuFor;if(c&&c.lit){const need=c.fuel>=.999?0:Math.min(2,Math.max(1,Math.round((1-c.fuel)*3)));const have=invCount('log');const put=Math.min(need,have);if(put>0){invRemove('log',put);c.fuel=put>=need?1:Math.min(1,c.fuel+put/3);c.logs=3;sPickup()} /* con 33% o menos: 1 o máximo 2 troncos y la barrita queda llena */else if(need===0)showSign('La fogata ya está llena',P.x,P.y-44);else showSign('No tienes troncos',P.x,P.y-44)}hideCampfireMenu()});
 /* COCINAR abre la misma ventana de mi mesa de cocina, con las
    mismas recetas: la fogata hace de estacion y lo cocinado queda
    en su ranura de salida (out), que se guarda con la fogata. */
 mk(2,'COCINAR',()=>{const c=_campMenuFor;hideCampfireMenu();if(c&&c.lit&&typeof openKitchenWin==='function')openKitchenWin(c)});
 document.getElementById('wrap').appendChild(el);
 return el;
}
function hideCampfireMenu(){const el=document.getElementById('campfireMenu');if(el)el.style.display='none';const tip=document.getElementById('campfireTip');if(tip)tip.style.display='none';_campMenuFor=null}
function showCampfireMenu(c){
 const el=campfireMenuEl();_campMenuFor=c;
 el.style.display='flex';
 el.style.left=((c.tx*T+16-camX)/VW*100)+'%';
 el.style.top=((c.ty*T-14-camY)/VH*100)+'%';
}
function tryCampfireInteract(chosen){
 if(st!=='play'||gameMode!=='supervivencia'||inCave)return false;
 const c=chosen||campfireNear(2.4*T);if(!c)return false;
 if(c.lit){showCampfireMenu(c);return true}
 if(c.logs<3){
  if(invCount('log')>0){invRemove('log',1);c.logs++;P.useT=.3;P.useKind='pick';sPickup()}
  else showSign('Necesitas troncos para la fogata',c.tx*T+16,c.ty*T-6,2600);
  return true;
 }
 lightCampfire(c);return true; /* con 3 troncos, E también enciende (o avisa sin fuego) */
}

/* ---------- BANDERA DE BASE ----------
   Primer objeto del menú de fabricación: 2 palos + 3 rollos de tela,
   bandera azul oscuro. En ranura de acceso rápido (no manos) o desde
   el inventario se pega al cursor con fantasma verde/rojo y se coloca
   en lugar libre, sin objetos ni encima del jugador. Con E junto a
   ella (resaltada al pasar o acercarse) salen 3 iconos: ESTABLECER
   BASE (cuadrado grande de su color en el minimapa mientras exista
   en el suelo), CAMBIAR COLOR (6 colores, bandera y cuadrado) y
   QUITAR BANDERA (vuelve al inventario, cuadrado fuera). Guardado. */
let placedFlags=[],banderaMode=false,banderaSlot=-1,banderaLatch=false,banderaFromInv=false;
let _flagMenuFor=null,_flagMenuFrom=null;
const FLAG_COLORS=[['#1e3a8a','#2e56c8','azul oscuro'],['#a81e2a','#d83a4a','rojo'],['#1e7a3a','#2ea85a','verde'],['#c8860a','#f0b13a','dorado'],['#6a2a8a','#9a4ac8','morado'],['#1a7a8a','#2ab8d8','celeste']];
function flagAt(tx,ty){return placedFlags.findIndex(f=>f.tx===tx&&f.ty===ty)}
function flagNear(maxD){let best=null,bd=1e9;for(const f of placedFlags){const d=Math.hypot(f.tx*T+16-P.x,f.ty*T+16-P.y);if(d<bd){bd=d;best=f}}return bd<=(maxD||2.4*T)?best:null}
function banderaOk(tx,ty){
 if(inCave||(typeof inBunker!=='undefined'&&inBunker)||gameMode!=='supervivencia')return false;
 const ptx=Math.floor(P.x/T),pty=Math.floor(P.y/T);
 if(Math.hypot(tx-ptx,ty-pty)>5||_playerOnTile(tx,ty)||_zombieOnTile(tx,ty))return false; /* igual que mi fogata: nunca encima de mi ni de un zombi */
 const t=M[ty]&&M[ty][tx];
 if(!WALK_T.includes(t))return false; /* suelo libre caminable: no muro, puerta, árbol, agua ni roca */
 if(flagAt(tx,ty)>=0)return false;
 if(typeof campfireAt==='function'&&campfireAt(tx,ty)>=0)return false;
 if(typeof bedAt==='function'&&bedAt(tx,ty)>=0)return false;
 if(typeof workbenchAt==='function'&&workbenchAt(tx,ty)>=0)return false;
 if(typeof furnaceAt==='function'&&furnaceAt(tx,ty)>=0)return false;
 if(typeof torchAt==='function'&&torchAt(tx,ty)>=0)return false;
 if(typeof logPiles!=='undefined')for(const lp of logPiles)if(Math.floor(lp.x/T)===tx&&Math.floor(lp.y/T)===ty)return false;
 if(typeof dyns!=='undefined')for(const d of dyns)if(Math.floor(d.x/T)===tx&&Math.floor(d.y/T)===ty)return false;
 if(typeof gatherNodes!=='undefined')for(const n of gatherNodes)if(n.tx===tx&&n.ty===ty)return false;
 if(typeof placedMeteors!=='undefined')for(const m of placedMeteors)if(Math.hypot(m.x-(tx*T+16),m.y-(ty*T+16))<m.d*T/2)return false;
 return true;
}
function banderaTick(){
 if(_flagMenuFor&&(st!=='play'||invOpen||Math.hypot(_flagMenuFor.tx*T+16-P.x,_flagMenuFor.ty*T+16-P.y)>3*T||(_flagMenuFrom&&Math.hypot(P.x-_flagMenuFrom[0],P.y-_flagMenuFrom[1])>2)||(typeof K!=='undefined'&&(K.l||K.r||K.u||K.d))||(typeof PD!=='undefined'&&Math.hypot(PD.x,PD.y)>.25)))hideFlagMenu(); /* se oculta AL MOVERSE, de inmediato (2026-12-14): antes solo al alejarse 3 tiles, tardaba >2 s */
 if(st!=='play'||gameMode!=='supervivencia'){banderaMode=false;return}
 if(!banderaMode)return;
 if(!banderaFromInv){const slot=hotbar[banderaSlot];if(!slot||slot.id!=='banderaBase'){banderaMode=false;return}}
 if(invCount('banderaBase')<=0){banderaMode=false;return}
 if(!md){banderaLatch=false;return}
 if(banderaLatch||_mouseOverUI)return;
 banderaLatch=true;placeShootLock=true;
 const[tx,ty]=buildTileAtMouse();
 if(!banderaOk(tx,ty)){showSign('Colócala en un lugar libre, sin objetos',P.x,P.y-44);return}
 placedFlags.push({tx:tx,ty:ty,color:0,base:false});
 invRemove('banderaBase',1);
 if(invCount('banderaBase')<=0)banderaMode=false;
 sPickup();P.useT=.3;P.useKind='pick';
}
function flagMenuEl(){
 let el=document.getElementById('flagMenu');
 if(el)return el;
 el=document.createElement('div');el.id='flagMenu';
 el.style.cssText='position:absolute;z-index:36;display:none;gap:6px;background:var(--brown-700,#3a2410);border:2px solid var(--brown-300,#8a6a3a);border-radius:8px;padding:6px;transform:translate(-50%,-100%);box-shadow:0 3px 0 rgba(42,29,18,.35)';
 const mk=(label,drawIcon,fn)=>{
  const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',label);b.dataset.flagAction=label;
  b.style.cssText='display:flex;flex-direction:column;align-items:center;gap:1px;background:linear-gradient(180deg,#f7ecd2,#e8d3a8);border:2px solid #7a5a34;border-radius:6px;padding:3px 5px;cursor:pointer;font-family:Oswald,sans-serif;font-size:9px;font-weight:700;color:#4a3421;white-space:nowrap';
  const cv=document.createElement('canvas');cv.width=26;cv.height=26;cv.style.cssText='background:transparent;width:26px;height:26px;flex:none';b.appendChild(cv);
  const g=cv.getContext('2d');g.imageSmoothingEnabled=false;g.scale(26/36,26/36);drawIcon(g);
  const tx=document.createElement('span');tx.textContent=label;b.appendChild(tx);
  b.onclick=e=>{e.stopPropagation();fn()};
  el.appendChild(b);return b;
 };
 /* Mi botón clásico de mover, igualito al de mis otros objetos y sin
    fondo, a la izquierda de los demás botones de la bandera. Al
    pulsarlo la bandera se pega al cursor conservando color y base. */
 const mv=document.createElement('button');mv.type='button';mv.id='flagMoveBtn';
 mv.className='storage-menu-btn';mv.setAttribute('aria-label','Mover');mv.dataset.flagAction='MOVER';
 mv.style.cssText='background:transparent;border:none;box-shadow:none;align-self:center;flex:none;position:relative';
 mv.innerHTML='<svg viewBox="0 0 24 24" width="22" height="22"><path d="M12 3v18M3 12h18M12 3l-3 3m3-3 3 3M12 21l-3-3m3 3 3-3M3 12l3-3M3 12l3 3M21 12l-3-3m3 3-3 3" stroke="#efe0bd" stroke-width="2" fill="none" stroke-linecap="round"/></svg>';
 const mvTip=document.createElement('span');mvTip.className='storage-menu-tip';mvTip.textContent='MOVER';mv.appendChild(mvTip);
 mv.onmouseover=()=>{mvTip.style.display='block'};mv.onmouseleave=()=>{mvTip.style.display='none'};
 mv.onclick=e=>{e.stopPropagation();const f=_flagMenuFor;if(!f)return;const i=placedFlags.indexOf(f);if(i<0)return;moveObj={kind:'bandera',obj:placedFlags.splice(i,1)[0]};moveLatch=true;constructLatch=true;hideFlagMenu();sPickup()};
 el.appendChild(mv);
 mk('ESTABLECER BASE',g=>{g.fillStyle='#efe0bd';g.fillRect(4,4,28,28);g.fillStyle='#1e3a8a';g.fillRect(7,7,22,22);g.strokeStyle='#efe0bd';g.lineWidth=7;g.lineCap='round';g.lineJoin='round';g.beginPath();g.moveTo(11,19);g.lineTo(16,25);g.lineTo(26,11);g.stroke();g.strokeStyle='#2ea85a';g.lineWidth=4.5;g.beginPath();g.moveTo(11,19);g.lineTo(16,25);g.lineTo(26,11);g.stroke()}, /* cuadrado con chulito verde encima, sin cruz (2026-12-13) */
  ()=>{const f=_flagMenuFor;if(!f)return;for(const o of placedFlags)o.base=false;f.base=true;sPickup();toast('Base establecida en el minimapa');hideFlagMenu()});
 mk('CAMBIAR COLOR',g=>{const cols=['#a81e2a','#c8860a','#1e7a3a','#1e3a8a'];cols.forEach((c,i)=>{g.fillStyle=c;g.fillRect(4+i*8,10,7,16)});g.fillStyle='#4a3421';g.fillRect(4,28,28,3)},
  ()=>{const f=_flagMenuFor;if(!f)return;f.color=((f.color||0)+1)%FLAG_COLORS.length;sClick();_mmLast=0;drawMinimap()}); /* sin texto del color cambiado (2026-12-13) */
 mk('QUITAR BANDERA',g=>{g.fillStyle='#6b4423';g.fillRect(9,4,4,28);g.fillStyle='#1e3a8a';g.beginPath();g.moveTo(13,5);g.lineTo(30,10);g.lineTo(13,17);g.closePath();g.fill();g.strokeStyle='#a81e2a';g.lineWidth=4;g.beginPath();g.moveTo(6,28);g.lineTo(30,6);g.stroke()},
  ()=>{const f=_flagMenuFor;if(!f)return;if(!invCanAdd('banderaBase')){showSign('INVENTARIO LLENO, DEBES DESCARTAR ALGO',P.x,P.y-44);return}placedFlags.splice(placedFlags.indexOf(f),1);invAdd('banderaBase',1);sPickup();hideFlagMenu()});
 document.getElementById('wrap').appendChild(el);
 return el;
}
function hideFlagMenu(){const el=document.getElementById('flagMenu');if(el)el.style.display='none';_flagMenuFor=null;_flagMenuFrom=null}
function showFlagMenu(f){
 const el=flagMenuEl();_flagMenuFor=f;_flagMenuFrom=[P.x,P.y];
 el.style.display='flex';
 el.style.left=((f.tx*T+16-camX)/VW*100)+'%';
 el.style.top=((f.ty*T-16-camY)/VH*100)+'%';
}
function tryFlagInteract(chosen){
 if(st!=='play'||gameMode!=='supervivencia'||inCave)return false;
 const f=chosen||flagNear(2.4*T);if(!f)return false;
 showFlagMenu(f);return true;
}

/* ---------- E general: el objeto de enfrente / más cercano ----------
   enfrente del horno, la E abría la caja de al lado.
   Causa raíz: tryInteract probaba caja/cofre ANTES que horno y mesa, y
   cada sistema aceptaba cualquier vecino a 1 tile sin comparar. Ahora
   todos los objetos colocados compiten en una sola lista: gana el de
   menor distancia real a su tile más cercano, con ventaja si está
   frente al jugador (y más si ocupa justo el tile de enfrente). Así la
   E abre horno, mesa, caja, cofre, cama, bandera o fogata sin
   confundir vecinos pegados. Alcances de siempre: caja/cofre/horno/
   mesa a 1 tile; cama/bandera/fogata hasta 2,4 tiles. */
function placedInteractTarget(){
 if(!P||st!=='play'||gameMode!=='supervivencia'||inCave)return null;
 const ptx=Math.floor(P.x/T),pty=Math.floor(P.y/T);
 const fx=[0,1,0,-1][P.dir]||0,fy=[-1,0,1,0][P.dir]||0;
 const frontTx=ptx+fx,frontTy=pty+fy;
 let best=null,bs=1e9;
 const cand=(kind,obj,tiles,maxCheb,maxDist,ax,ay)=>{
  let bd=1e9,bdx=0,bdy=0,cheb=99,onFront=false;
  for(const[tx,ty]of tiles){
   cheb=Math.min(cheb,Math.max(Math.abs(tx-ptx),Math.abs(ty-pty)));
   if(tx===frontTx&&ty===frontTy)onFront=true;
   const dx=tx*T+16-P.x,dy=ty*T+16-P.y,d=Math.hypot(dx,dy);
   if(d<bd){bd=d;bdx=dx;bdy=dy}
  }
  if(maxCheb!==null&&cheb>maxCheb)return;
  if(maxDist!==null&&bd>maxDist)return;
  const score=bd-((bdx*fx+bdy*fy)>0?10:0)-(onFront?18:0);
  if(score<bs){bs=score;best={kind:kind,obj:obj,score:score,dist:bd,x:ax,y:ay}}
 };
 const blocked=moveObj; /* en construccion mis colocados tambien llevan su E al acercarme */
 if(!blocked&&!storageWinOpen)for(const s of placedStorage)
  cand(s.kind,s,[[s.tx,s.ty]],1,null,s.tx*T+16,s.ty*T-6);
 if(!blocked&&typeof placedBarriles!=='undefined'&&!(typeof barrilWinOpen!=='undefined'&&barrilWinOpen))for(const b of placedBarriles)
  cand('barril',b,barrilTiles(b.tx,b.ty),1,null,b.tx*T+16,(b.ty+1)*T-9); /* E pegadito encima del sprite */
 if(!blocked&&typeof placedArmarios!=='undefined'&&!(typeof armarioWinOpen!=='undefined'&&armarioWinOpen))for(const a of placedArmarios)
  cand('armario',a,armarioTiles(a.tx,a.ty),1,null,a.tx*T+16,a.ty*T-9); /* E pegadito encima del sprite */
 if(!blocked&&!furnaceWinOpen)for(const f of placedFurnaces)
  cand('horno',f,mesaTiles(f.tx,f.ty),1,null,(f.tx+1)*T,f.ty*T-8);
 if(!blocked&&!workbenchWinOpen)for(const w of placedWorkbenches)
  cand('mesa',w,mesaTiles(w.tx,w.ty,w.rot||0),1,null,(w.tx+(w.rot?.5:1))*T,w.ty*T-4);
 if(!blocked&&typeof placedKitchens!=='undefined'&&!cocinaWinOpen)for(const k of placedKitchens)
  cand('cocina',k,mesaTiles(k.tx,k.ty),1,null,(k.tx+1)*T,k.ty*T-8);
 if(!blocked&&!sleepSeq&&!sleepWinOpen)for(const b of placedBeds){
  const tiles=bedTiles(b.tx,b.ty,b.rot);
  const cx=tiles.reduce((a,t2)=>a+t2[0],0)/tiles.length*T+16;
  cand('cama',b,tiles,null,2.4*T,cx,Math.min(...tiles.map(t2=>t2[1]))*T-4)}
 for(const f of placedFlags)
  cand('bandera',f,[[f.tx,f.ty]],null,2.4*T,f.tx*T+16,f.ty*T-16);
 for(const c of placedCampfires)
  cand('fogata',c,[[c.tx,c.ty]],null,2.4*T,c.tx*T+16,c.ty*T-14);
 return best;
}
function tryPlacedInteract(chosen){
 const t=chosen||placedInteractTarget();if(!t)return false;
 if(t.kind==='caja'||t.kind==='cofre')return tryStorageInteract(t.obj);
 if(t.kind==='barril')return tryBarrilInteract(t.obj);
 if(t.kind==='armario')return tryArmarioInteract(t.obj);
 if(t.kind==='horno')return tryFurnaceInteract(t.obj);
 if(t.kind==='mesa')return tryWorkbenchInteract(t.obj);
 if(t.kind==='cocina')return tryKitchenInteract(t.obj);
 if(t.kind==='cama')return tryBedInteract(t.obj);
 if(t.kind==='bandera')return tryFlagInteract(t.obj);
 if(t.kind==='fogata')return tryCampfireInteract(t.obj);
 return false;
}

/* Todo lo que esta en el suelo se recoge SOLO con E, nunca al pasar
   por encima: botin de animales y zombis, cajas, frutas caidas,
   yesca, piedra, resina, botiquines, municion, dinero, cafe... Si no
   cabe o ya lo tengo, queda en el suelo y sale el cartel de siempre. */
function tryPickupGround(pk){
 if(!P||!pk||Pk.indexOf(pk)<0)return false;
 const lleno=()=>{if(!(pk.msgCd>0)){pk.msgCd=2;showSign('INVENTARIO LLENO, DEBES DESCARTAR ALGO',P.x,P.y-44)}return true};
 const yaTengo=(txt)=>{if(!(pk.msgCd>0)){pk.msgCd=2;toast(txt)}return true};
 const recoger=(id,n)=>{P.useT=.3;P.useKind='pick';sPickup(id);itemFeed(id,n||1);Pk.splice(Pk.indexOf(pk),1);return true};
 /* El botiquin nunca se usa al instante: siempre va al inventario,
    tambien con la salud llena o en modo DIOS. */
 if(pk.kind==='hp'){if(!hbAdd('med'))return lleno();return recoger('med')}
 if(pk.kind==='med2'){if(!hbAdd('med2'))return lleno();return recoger('med2')}
 if(pk.kind==='arm'){if(invHas('arm'))return yaTengo('Ya tienes armadura');if(!hbAdd('arm'))return lleno();return recoger('arm')}
 if(pk.kind==='lamp'){if(invHas('lamp'))return yaTengo('Ya tienes linterna');if(!hbAdd('lamp'))return lleno();return recoger('lamp')}
 if(pk.kind==='boots'){if(invHas('boots'))return yaTengo('Ya tienes botas de explorador');if(!hbAdd('boots'))return lleno();return recoger('boots')}
 if(pk.kind==='coffee'){if(!hbAdd('coffee'))return lleno();return recoger('coffee')}
 if(pk.kind==='res'){if(!invCanAdd(pk.id))return lleno();invAdd(pk.id,pk.n||1);if(typeof armasPickupDrop==='function')armasPickupDrop(pk);return recoger(pk.id,pk.n||1)}
 if(pk.kind==='ammo'){const aw=upgWi(),ammoId=WP[aw].ammo||'balasPistola';P.res[aw]+=effMag(aw);return recoger(ammoId,effMag(aw))} /* aviso con el tipo de municion del arma en mano, no un generico */
 if(gameMode==='supervivencia'){Pk.splice(Pk.indexOf(pk),1);return true} /* dinero de una partida vieja: en supervivencia no suma nada y se retira con E */
 money+=15;return recoger('money',15);
}
function tryPickupStones(chosen){
 if(!P||inCave)return false;
 let best=chosen?Pk.indexOf(chosen):-1,bd=1e9;
 if(best<0)for(let i=0;i<Pk.length;i++){const pk=Pk[i];if(pk.kind!=='res'||pk.id!=='piedra')continue;const d=Math.hypot(P.x-pk.x,P.y-pk.y);if(d<44&&d<bd){bd=d;best=i}}
 if(best<0)return false;
 const pk=Pk[best];
 if(!invCanAdd('piedra')){showSign('INVENTARIO LLENO, DEBES DESCARTAR ALGO',P.x,P.y-44);return true}
 invAdd('piedra',pk.n||1);Pk.splice(best,1);P.useT=.3;P.useKind='pick';sPickup('piedra');itemFeed('piedra',pk.n||1);
 return true;
}

/* El evento METEORITO vive ahora en js/random_events.js (2026-12-12):
   registro de eventos aleatorios, motor de sorteos y reglas nuevas. */
