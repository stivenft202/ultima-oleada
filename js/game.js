/* game.js — Flujo de partida, tienda entre oleadas, música del menú y ambiente de cueva.
   Scripts clásicos con globales compartidas: cargar en el orden de index.html. */
function boom(z){blood(z.x,z.y-10,0,0,50,1);stamp(z.x,z.y,30,'#6e0c18');stamp(z.x,z.y,16,'#2a0a0a');shake=12;sBoom();flashLight(z.x,z.y-12,120);
 if(!godMode&&Math.hypot(P.x-z.x,P.y-z.y)<60){P.hp-=35*DIFF[diff].dmg*(P.arm?.75:1);P.hu=.3;hurtFx(z.x,z.y)}
 for(const o of Z)if(o!==z&&!o.dead&&Math.hypot(o.x-z.x,o.y-z.y)<60){sGrowlHurt(o.t);o.hp-=100;o.f=.15;if(o.hp<=0){o.dead=1;o.kb={vx:(o.x-z.x)*4,vy:(o.y-z.y)*4}}}}
function explodeZombie(z){if(z.dead)return;z.dead=1;z.hp=0;z.exploded=1;if(typeof campfireBlast==='function')campfireBlast(z.x,z.y,90); /* zombi naranja explotando cerca apaga la fogata */
 for(let i=0;i<Math.round(22*fxQ);i++){const a=rr(0,6.28),s=rr(30,160);Pa.push({x:z.x,y:z.y-12,vx:Math.cos(a)*s,vy:Math.sin(a)*s-60,l:rr(.3,.7),c:['#ffd166','#e8742c','#c0283a','#ff9a3a'][i%4],s:rr(3,6),k:'f'})}
 for(let i=0;i<Math.round(12*fxQ);i++)Pa.push({x:z.x+rr(-14,14),y:z.y-12+rr(-10,10),vx:rr(-15,15),vy:rr(-40,-15),l:rr(.8,1.6),c:['#5a5a5a','#7a7a7a','#3a3a3a','#8a8a8a'][i%4],s:rr(4,7),k:'s'});
 blood(z.x,z.y-10,0,0,30,1);stamp(z.x,z.y,22,'#8a1020');shake=12;sBoom();flashLight(z.x,z.y-12,110);
 if(!godMode&&!P.dead&&!P.dying&&Math.hypot(P.x-z.x,P.y-z.y)<70){P.hp-=30*DIFF[diff].dmg*(P.arm?.75:1);P.hu=.3;hurtFx(z.x,z.y);sHurt();blood(P.x,P.y-12,0,0,6);if(Math.random()<.6)playerDroplets()}
 for(const o of Z){if(o!==z&&!o.dead&&Math.hypot(o.x-z.x,o.y-z.y)<70){sGrowlHurt(o.t);const d=Math.hypot(o.x-z.x,o.y-z.y);o.hp-=120;o.f=.15;if(o.hp<=0){o.dead=1;o.lastW=1;o.kb={vx:(o.x-z.x)*3,vy:(o.y-z.y)*3}}else if(d<40)tryDismemberZombie(o,1,true);else tryDismemberZombie(o,1,false)}}}
/* El JEFE tira 3 o 4 bolas naranjas grandes cada 3-6 s: a veces en radial
   (en círculo, todas las direcciones) y a veces dirigidas al jugador. */
/* Explosivo y manada (orden de Stiven 2026-12-13): con muchos zombis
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
function reap(){let again=1;while(again){again=0;for(let i=Z.length-1;i>=0;i--){const z=Z[i];if(z.dead&&!z.done){z.done=1;if(z.t===2)z.exploded=1;if(typeof caveZombieDown==='function')caveZombieDown(z);kill(z,z.kb||{vx:0,vy:0});if(z.t===2){boom(z);again=1}}}Z=Z.filter(z=>!z.done)}}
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
/* ---------- GRILLOS DE NOCHE (orden de Stiven 2026-12-12) ----------
   Grabación real "Night Crickets Ambience on Rural Property" de
   OwlStorm (Freesound 320145, CC0; ver CREDITS.txt), loop de 42 s con
   crossfade en audio/ambient/grillos_noche.ogg. Solo suenan DE NOCHE
   (19:00-05:00 de juego), solo en PRADERA (bioma 0) o SELVA/jungla
   (bioma 3), y nunca con lluvia ni nieve. No es continuo: entra por
   episodios aleatorios (no siempre): al cumplirse las condiciones se
   sortea si habrá episodio (55%), empieza tras 5-40 s, dura 45-120 s
   y luego hay una pausa de 60-180 s antes de volver a sortear. Si
   llueve, nieva, amanece o el jugador sale del bioma, se apaga con
   fundido y el sorteo se reinicia. Volumen = ambiente (volAmb). */
const CRICKETS_AMB='assets/audio/ambient/grillos_noche.ogg';
let _cricketsEl=null,_cricketsVol=0,_cricketsLastT=0;
let _cricketsState='espera',_cricketsNextAt=0; /* espera|sonando|pausa */
function cricketsConditionsOk(){
 try{
  if(typeof st==='undefined'||st!=='play'||!P||P.dead||P.dying)return false;
  if(typeof inCave!=='undefined'&&inCave)return false;
  if(typeof inBunker!=='undefined'&&inBunker)return false;
  if(typeof inTestZone!=='undefined'&&inTestZone)return false;
  if(typeof sleepMute!=='undefined'&&sleepMute)return false;
  if(mute||volAmb<=0)return false;
  if(typeof weather!=='undefined'&&(weather==='rain'||weather==='snow'))return false;
  const night=(gameMin>=19*60||gameMin<5*60);
  if(!night)return false;
  const tx=Math.floor(P.x/T),ty=Math.floor(P.y/T);
  const tile=M[ty]&&M[ty][tx];
  if(tile===20||tile===32||tile===41||tile===43||tile===37||tile===38||tile===39||tile===40)return false; /* playa/desierto/pantano/agua no son pradera ni selva */
  const b=(typeof BM!=='undefined'&&BM)?BM[ty*MW+tx]:((typeof biomeAt==='function')?biomeAt(tx,ty):0);
  return b===0||b===3; /* 0 pradera, 3 selva (jungla) */
 }catch(e){return false}
}
function cricketsTick(){
 try{
  const now=performance.now()/1000;
  const dt=_cricketsLastT?Math.min(.25,now-_cricketsLastT):0;
  _cricketsLastT=now;
  const ok=cricketsConditionsOk();
  if(!ok){_cricketsState='espera';_cricketsNextAt=0}
  else if(_cricketsState==='espera'&&!_cricketsNextAt){
   /* sorteo del episodio: no siempre suenan */
   if(Math.random()<.55){_cricketsState='sonando';_cricketsNextAt=now+5+Math.random()*35;_cricketsUntil=_cricketsNextAt+45+Math.random()*75}
   else{_cricketsState='pausa';_cricketsNextAt=now+60+Math.random()*120}
  }
  let want=0;
  if(ok&&_cricketsState==='sonando'){
   if(now>=_cricketsNextAt&&now<_cricketsUntil)want=.30*volAmb;
   else if(now>=_cricketsUntil){_cricketsState='pausa';_cricketsNextAt=now+60+Math.random()*120}
  }else if(ok&&_cricketsState==='pausa'&&now>=_cricketsNextAt){_cricketsState='espera';_cricketsNextAt=0}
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
let _cricketsUntil=0;
function cricketsState(){return{playing:!!(_cricketsEl&&!_cricketsEl.paused),volume:+_cricketsVol.toFixed(3),state:_cricketsState,conditions:cricketsConditionsOk(),src:(_cricketsEl?_cricketsEl.src:CRICKETS_AMB).slice(0,40)}}
/* ---------- MAR / PLAYA (orden de Stiven 2026-12-15) ----------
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
function setMenuMusic(){try{if(menuMusic&&!menuMusic.paused)menuMusic.pause()}catch(e){}}
/* Insignia GOD MODE: en la tienda va sobre el hueco octagonal de la imagen;
   fuera de la tienda, en su sitio habitual (abajo a la izquierda). */
function syncGodBadge(){try{const inShop=st==='shop';$('godMode').hidden=!godMode||inShop;$('shGod').style.display=(godMode&&inShop)?'flex':'none';syncSpeedBadge();syncGodBar()}catch(e){}}
/* Barra del modo DIOS: 10 botones con clic (sin teclas F). El 0 la
   muestra u oculta; el resto ejecuta los comandos del modo DIOS. */
let godBarCollapsed=false;
const GOD_BAR_TIPS={0:'Mostrar u ocultar la barra DIOS',1:'Terminar la oleada',2:'Cambiar tonalidad: normal / saturada',3:'Explotar todos los zombis',4:'Generar objetos',5:'Desactivar o activar los zombis',6:'Cambiar supervelocidad',7:'Modificador de reloj',8:'Rueda del clima',9:'Atravesar paredes',10:'Teletransportar',11:'Personaje piloto: cambiar alternativa',12:'Charcos: lluvia y formación (piloto)',13:'Hojas volando: forzar evento (piloto)',14:'Niebla baja: forzar evento (piloto)',15:'Meteorito: forzar caída (piloto)'};let godNoclip=false;let godTpOpen=false;
/* Tonalidad saturada (colores vivos tipo Stardew Valley): filtro sobre el
   lienzo del juego y el minimapa; la interfaz conserva el sistema de diseño. */
let toneSat=true;try{if(typeof localStorage!=='undefined'&&localStorage.getItem('ultima_oleada_tone')==='normal')toneSat=false}catch(e){}
function setToneSat(on){toneSat=!!on;try{document.body.classList.toggle('tone-sat',toneSat);if(typeof localStorage!=='undefined')localStorage.setItem('ultima_oleada_tone',toneSat?'sat':'normal')}catch(e){}if(typeof applyToneFilter==='function')applyToneFilter();syncGodBar()}
try{document.body.classList.toggle('tone-sat',toneSat)}catch(e){}if(typeof applyToneFilter==='function')applyToneFilter();
function syncGodBar(){try{const bar=$('godBar');if(!bar)return;bar.hidden=!godMode||st!=='play';bar.classList.toggle('collapsed',godBarCollapsed);if(document.querySelectorAll)document.querySelectorAll('.god-btn').forEach(b=>{const n=+b.dataset.god;b.classList.toggle('on',(n===2&&toneSat)||(n===5&&calmMode)||(n===6&&superSpeed>0)||(n===9&&godNoclip)||(n===10&&godTpOpen)||(n===11&&typeof pilotChar!=='undefined'&&pilotChar>0))})}catch(e){}}
function godBarAction(n){if(!godMode)return;try{$('godBarTip').hidden=true}catch(e){}if(n===0){godBarCollapsed=!godBarCollapsed;syncGodBar();return}if(n===7){if(timePanelOpen)closeTimePanel(false);else if(wxWheelOpen)closeWxWheel();else openTimePanel();return}if(n===8){if(wxWheelOpen)closeWxWheel();else if(timePanelOpen)closeTimePanel(false);else openWxWheel();return}if(st!=='play')return;if(n===1){if(gameMode==='supervivencia')toast('Sin oleadas en supervivencia');else finishWave()}else if(n===2){setToneSat(!toneSat);toast(toneSat?'TONALIDAD SATURADA':'TONALIDAD NORMAL')}else if(n===3)godBlast();else if(n===4)openGodInv();else if(n===5)toggleCalmMode();else if(n===6)cycleSuperSpeed();else if(n===9){godNoclip=!godNoclip;toast('Atravesar paredes: '+(godNoclip?'ON':'OFF'))}else if(n===10){const el=$('godTp');godTpOpen=!godTpOpen;if(el)el.hidden=!godTpOpen}else if(n===11){pilotChar=(pilotChar%4)+1;toast('PERSONAJE PILOTO '+pilotChar)}else if(n===12){if(typeof godPuddles==='function')godPuddles()}else if(n===13){if(typeof godLeaves==='function')godLeaves()}else if(n===14){if(typeof godFog==='function')godFog()}else if(n===15){if(typeof godMeteor==='function')godMeteor()}syncGodBar()}
function godTeleport(where){const close=()=>{const el=$('godTp');if(el)el.hidden=true;godTpOpen=false};const go=()=>{if(where==='pruebas'){close();enterTestZone();return}if(where==='cueva'){for(const c of CAVES){if(!caveCache[c.idx])caveCache[c.idx]=buildCaveMap(c);const ms=(caveCache[c.idx].mines||[]).filter(m=>m.type==='cobre'||m.type==='hierro');const avail=ms.filter(m=>{const st=mineState[c.idx+','+m.tx+','+m.ty];return !st||(typeof st==='number'?st>0:st.r>0)});const mine=avail[0]||ms[0];if(mine){close();enterCave(c.idx,1,mine);return}}toast('SIN MINA DE COBRE O HIERRO');return}if(where==='desierto'){const s=findBiomeSpawn('desierto');if(s){P.x=s[0]*T+16;P.y=s[1]*T+16}}else if(where==='inicio'){const ix=(initialSpawnTX===null?spawnTX:initialSpawnTX),iy=(initialSpawnTY===null?spawnTY:initialSpawnTY);P.x=ix*T+16;P.y=iy*T+16}else if(where==='escalera'){const c=CAVES[(Math.random()*CAVES.length)|0];if(c){P.x=c.l1[0]*T+16;P.y=(c.l1[1]+1)*T+16}}camX=P.x-VW/2;camY=P.y-VH/2;chunkCache.clear();close();toast('TELETRANSPORTADO')};if(where==='pruebas'){go();return}if(typeof inTestZone!=='undefined'&&inTestZone){exitTestZone();go();return}if(inCave){exitCave(1);setTimeout(go,900);return}go()}
try{const tp=$('godTp');if(tp&&tp.addEventListener){tp.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-tp]');if(b)godTeleport(b.dataset.tp);if(e.target.id==='godTpClose'){tp.hidden=true;godTpOpen=false}})}}catch(e){}
try{const gb=$('godBar');if(gb&&gb.addEventListener){gb.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.god-btn');if(b)godBarAction(+b.dataset.god)});gb.addEventListener('mouseover',e=>{const b=e.target.closest&&e.target.closest('.god-btn');const tip=$('godBarTip');if(!b){tip.hidden=true;return}tip.textContent=GOD_BAR_TIPS[+b.dataset.god]||'';tip.hidden=false});gb.addEventListener('mouseout',e=>{const b=e.target.closest&&e.target.closest('.god-btn');if(!b)return;const to=e.relatedTarget&&e.relatedTarget.closest?e.relatedTarget.closest('.god-btn'):null;if(to!==b)$('godBarTip').hidden=true})}}catch(e){}
function finishWave(){if(gameMode==='supervivencia')return;waveSpawned=waveTotal;hordeQueue.length=0;for(const z of Z){if(!z.dead){z.hp=0;z.dead=1}}reap();waveClear()}
/* DIOS F8: un objeto de cada tipo (sin armas ni munición) sobre el personaje. */
const GOD_ITEMS=['pistol','esc','smg','rif','med','med2','coffee','lamp','boots','arm','axe','hachaPiedra','cuchilloPiedra','hachaHierro','hachaAcero','paloMadera','barraHierro','barraAcero','martilloPiedra','martillo','antorcha','picoPiedra','picoCobre','picoHierro','picoPlata','picoAcero','picoOro','picoCristal','muro','puerta','ladrillo','muroPiedra','muroLadrillo','muroHierro','puertaPiedra','puertaLadrillo','puertaHierro','granada','cama','baldosaMadera','baldosaCemento','baldosaMarmol','baldosaCeramica','log','tablon','piedra','arena','cemento','bloqueMarmol','bloqueArcilla','fibra','tela','yesca','resina','menaCobre','carbon','menaHierro','menaPlata','menaAcero','menaOro','cristalCuarzo','obsidiana','diamante','manzana','pera','naranja','limon','mango','cereza','coco','platano','frutaLunar','balasPistola','cartuchosEscopeta','balasSubfusil','balasRifle','trapo','trapo_sucio','ceramica','lavabo','mesaTrabajo','key','dinamita','mechero','llaveBunker','tarjetaAcceso','machete','bate','hachaCombate','katana','cuchilloCaza','revolver','fusilCaza','ametralladora','bengalas','recortada','lanzallamas','lanzacohetes','ballesta','balasRevolver','balasCaza','balasLMG','bengala','cartuchosRecortada','combustible','cohete','flechas','fogata','hornoPiedra','banderaBase','caja','cofre','barraCobre','barraPlata','barraOro','barraCristal','barraObsidiana','antiRads'];
let godQtyId=null,godQtyN=1,godCat='all';
function godTransfer(id,n){if(!P)return false;const wi=hbWi(id);if(wi>=0&&wi!==4){P.mag[wi]=effMag(wi);P.res[wi]=WP[wi].res;if(gameMode==='supervivencia')invAdd(WP[wi].ammo,WP[wi].res)}const ok=invAdd(id,(isUniqueId(id)||isHandId(id)||id==='trapo'||id==='trapo_sucio')?1:n);if(ok){sPickup();toast(hbItem(id).n+' al inventario')}else sErr();return ok}
function openGodInv(){if(!godMode||st!=='play')return;if(typeof storageWinOpen!=='undefined'&&storageWinOpen)return;hideGameTooltips();try{document.querySelectorAll('#godCats [data-caticon]').forEach(cv=>drawItemArt(cv,cv.dataset.caticon,true))}catch(e){}const g=$('godInvGrid');g.innerHTML='';g.scrollTop=0;g.onscroll=()=>{$('godTip').hidden=true};GOD_ITEMS.filter(id=>godCat==='all'||(typeof invCatOf==='function'&&invCatOf(id)===godCat)).forEach(id=>{const d=document.createElement('div');d.className='god-slot';d.dataset.id=id;const cv=document.createElement('canvas');cv.width=64;cv.height=40;d.appendChild(cv);drawShopIcon(cv,id);const ct=document.createElement('span');ct.className='inv-count';ct.textContent='x100';d.appendChild(ct);d.addEventListener('mouseover',()=>{const tip=$('godTip'),it=hbItem(id);tip.innerHTML='<span class="hb-tip-title"><b>'+it.n+'</b></span>'+(it.d?'<span class="hb-tip-desc">'+it.d+'</span>':'')+(it.hands?'<span class="hb-tip-hands">'+it.hands+'</span>':'');placeItemTip(tip,d,$('godInv'))});d.addEventListener('mouseout',()=>{$('godTip').hidden=true});d.onclick=()=>godTransfer(id,1);d.oncontextmenu=e=>{e.preventDefault();godQtyId=id;godQtyN=1;$('godQtyName').textContent=hbItem(id).n;$('godQtyN').textContent='1';$('godQty').hidden=false};g.appendChild(d)});$('godQty').hidden=true;$('godInv').hidden=false}
function closeGodInv(){$('godInv').hidden=true;$('godQty').hidden=true}
$('godInvClose').onclick=closeGodInv;
try{document.querySelectorAll('.god-cat').forEach(b=>{b.onclick=()=>{godCat=b.dataset.godcat;document.querySelectorAll('.god-cat').forEach(x=>x.classList.toggle('active',x===b));hideGameTooltips();openGodInv()};b.addEventListener('mouseover',()=>{const tip=$('godTip');const names={all:'TODO',armas:'ARMAS',comida:'COMIDA',materiales:'FABRICACIÓN',equipo:'EQUIPO',varios:'VARIOS'};tip.innerHTML='<span class="hb-tip-title"><b>'+names[b.dataset.godcat]+'</b></span>';placeItemTip(tip,b,$('godInv'))});b.addEventListener('mouseout',()=>{$('godTip').hidden=true})})}catch(e){}
$('godQtyMinus').onclick=()=>{godQtyN=godQtyN<=1?100:godQtyN-1;$('godQtyN').textContent=''+godQtyN};
$('godQtyPlus').onclick=()=>{godQtyN=godQtyN>=100?1:godQtyN+1;$('godQtyN').textContent=''+godQtyN};
$('godQtyOk').onclick=()=>{if(godQtyId)godTransfer(godQtyId,godQtyN);$('godQty').hidden=true};
$('godQtyCancel').onclick=()=>{$('godQty').hidden=true};
try{document.addEventListener('keydown',e=>{try{if(e.code==='KeyV'&&godMode&&!$('godInv').hidden){e.preventDefault();for(const id of GOD_ITEMS){if(!invCanAdd(id))break;godTransfer(id,100)}}}catch(err){}})}catch(e){}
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
 const dif=(typeof DIFF!=='undefined'&&DIFF)?DIFF:'NORMAL';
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
 /* bajada sola solo si el tope nunca pasó de 49 */
 if(P.rad>0&&P.radMax<=49){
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
function newGame(seed,biome,mode,opts){gameMode=mode||'oleadas';if(gameMode==='supervivencia')biome='playa';/* orden 2026-12-09: supervivencia SIEMPRE empieza en la playa */startBiomeKey=biome||'aleatorio';buildMap(seed,(opts&&opts.mapSize)||850);treeState={};logPiles=[];leafGround=[];playT=0; /* partida nueva: sin estados de árboles de la anterior (un «dead» heredado dejaba árboles visibles intalables, 2026-12-14) */resinHarvested={};fruitHarvested={};floorVar={};floorPaint={94:0,95:0,96:0,97:0};floorBase={};floorUnder={};floorLast='';floorRot=0;floorMode=null;buildRot=0;sleepReadyAt=-1;sleepSeq=null;sleepWinOpen=false;sleepMute=false;constructMode=false;if(typeof pilotChar!=='undefined')pilotChar=0;placedBeds.length=0;placedWorkbenches.length=0;if(typeof placedFurnaces!=='undefined'){placedFurnaces.length=0;hornoMode=false;furnaceWinOpen=false}if(typeof resetRandomEvents==='function')resetRandomEvents();else if(typeof placedMeteors!=='undefined'){placedMeteors.length=0;meteorFx=null}if(typeof placedCampfires!=='undefined'){placedCampfires.length=0;fogataMode=false;hideCampfireMenu()}if(typeof placedFlags!=='undefined'){placedFlags.length=0;banderaMode=false;hideFlagMenu()}if(typeof placedStorage!=='undefined'){placedStorage.length=0;storageMode=null;storageWinOpen=false;storageCur=null;hideStorageMenu();const _sw=$('storageWin');if(_sw)_sw.hidden=true}if(typeof closeBigMap==='function')closeBigMap();if(typeof mmRef!=='undefined')mmRef=null;if(typeof mmExplored!=='undefined')mmExplored=new Set();if(typeof survNightState!=='undefined')survNightState={night:0,spawned:0};if(typeof corpses!=='undefined')corpses.length=0;if(typeof wallBurn!=='undefined')wallBurn.length=0;if(typeof wallAsh!=='undefined')wallAsh={};mesaMode=false;workbenchWinOpen=false;bloodStains={wall:{},floor:{}};placedLavabos.length=0;Limbs.length=0;deathT=0;deathDelay=0;let sx=spawnTX,sy=spawnTY;if(gameMode!=='supervivencia'&&startBiomeKey==='aleatorio'&&typeof randomSpawn==='function'){const s=randomSpawn();sx=s[0];sy=s[1]}else if(biome&&biome!=='playa'&&typeof findBiomeSpawn==='function'){const s=findBiomeSpawn(biome);if(s&&typeof s[0]==='number'&&typeof s[1]==='number'&&M[s[1]]&&WALK_T.includes(M[s[1]][s[0]])){sx=s[0];sy=s[1]}}survStartBiome=(typeof BM!=='undefined'&&BM[sy])?BM[sy][sx]:-1;initialSpawnTX=sx;initialSpawnTY=sy;P={x:sx*T+16,y:sy*T+16,hp:100,st:100,hunger:100,hungerClock:0,runBursts:0,wasRun:false,ammo:0,rl:0,cd:0,dir:2,mmDir:2,ph:0,fl:0,hu:0,sd:0,wi:4,own:WP.map((w,i)=>i===0||i===4?1:0),mag:WP.map((w,i)=>i===0?12:0),res:WP.map((w,i)=>i===0?48:0),arm:0,lamp:0,boots:0,upg:{dmg:Array(WP.length).fill(0),mag:Array(WP.length).fill(0),rel:Array(WP.length).fill(0)},keys:{},dead:false,dying:false,dismembered:false,burnT:0,burnDps:0};Z=[];Bu=[];Pa=[];Pk=[];Sp=[];Bo=[];Dm=[];FxL.length=0;fxQ=1;tileHp={};hordeQueue=[];hordeCap=HORDE_CAP_BASE;hordeFpsT=0;hordeFpsN=0;hordeFpsLowT=0;hordeFpsOkT=0;streak=0;streakT=0;godMode=false;superSpeed=0;calmMode=false;inCave=false;inBunker=false;inTestZone=false;surfaceState=null;if(typeof setBunkerAmbience==='function')setBunkerAmbience();if(typeof setCaveAmbience==='function')setCaveAmbience();$('godMode').hidden=true;gameMin=420;hordeArmed=false;wallPaint=null;wallMat={};wallFallenKind={};if(typeof closeChestInv==='function')closeChestInv();if(typeof ruinLoot!=='undefined')ruinLoot={};if(typeof grenades!=='undefined')grenades.length=0;if(typeof dyns!=='undefined')dyns.length=0; /* dinamitas colocadas no pasan a una partida nueva */if(typeof grenadeAim!=='undefined')grenadeAim=false;weather='sunny';wxManual=false;if(typeof puddles!=='undefined'){puddles.length=0;puddleFx.length=0;rainAccumMin=0}if(typeof leaves!=='undefined'){leaves.length=0;leafEv.day=-1;leafEv.plan=[];leafEv.done=0;leafEv.active=0;leafEv.fading=false;leafEv.forced=false}if(typeof fogBanks!=='undefined'){fogBanks.length=0;fogEv.day=-1;fogEv.intensity=0;fogEv.forced=false;fogEv.afterRainUntil=-1;fogEv.prevWeather='sunny'}_wxPlan=null;Wx=[];wxAcc=0;thunderT=rr(8,18);flash=0;bolt=null;wxWheelOpen=false;timePanelOpen=false;setRainSound();kills=0;money=0;bought=[];inv=Array(INV_N).fill(null);if(gameMode==='supervivencia'){if(diff==='FACIL'){inv[0]={id:'med',n:1};inv[1]={id:'hachaPiedra',n:1}} /* inicial solo en facil: venda + hacha de piedra; normal/dificil ninguno (2026-12-13) */}else inv[0]={id:'pistol',n:1};if(gameMode==='supervivencia'){P.own=Array(WP.length).fill(0);P.mag=Array(WP.length).fill(0);P.res=Array(WP.length).fill(0)}hotbar=Array(HB_N).fill(null);activeHand=1;sel=1;eqArmor=false;eqBoots=false;invTab='inventario';charSub='equipo';invOpen=false;$('inventory').hidden=true;if(typeof placeMiniMineZones==='function')placeMiniMineZones();syncInv();renderRec();decals.length=0;chunkCache.clear();$('menu').hidden=$('dead').hidden=$('deadText').hidden=$('shop').hidden=$('pause').hidden=$('controls').hidden=$('options').hidden=$('exit').hidden=$('help').hidden=true;$('wxWheel').hidden=$('timePanel').hidden=$('save').hidden=$('saveConfirm').hidden=$('biome').hidden=true;if(typeof window!=='undefined'&&window.__introEnd)window.__introEnd();if(gameMode==='supervivencia'){wave=0;waveTotal=0;waveSpawned=0;survDay=1;placeCrates();placeMetalCrates();placeCardboard();placeMilitary();placeBarrels();if(opts&&opts.charCreate){st='charcreate';if(typeof window!=='undefined')window.__hidePlayer=true;camX=P.x-VW/2;camY=P.y-VH/2}else{st='play';toast('DÍA 1')}}else {gameMin=17*60+40;if(opts&&opts.charCreate){wave=0;waveTotal=0;waveSpawned=0;st='charcreate';if(typeof window!=='undefined')window.__hidePlayer=true;camX=P.x-VW/2;camY=P.y-VH/2}else{startWave(1);if(opts&&opts.intro)showWaveIntro()}}climateTick();$('wrap').focus();setMenuMusic();syncGodBadge()}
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
  return[x,y]}
 for(let r=8;r<=15;r++)for(let k=0;k<24;k++){const a=k/24*6.283185307;
  const x=P.x+Math.cos(a)*r*T,y=P.y+Math.sin(a)*r*T;
  const tx=Math.floor(x/T),ty=Math.floor(y/T);
  if(tx<1||ty<1||tx>=MW-1||ty>=MH-1)continue;
  if(!WALK_T.includes(M[ty][tx]))continue;
  if(blk(x,y))continue;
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
function sampleBiomePoint(noCity){for(let i=0;i<40;i++){const bid=(rnd()*6)|0;let tx,ty;if(bid===0){tx=1+((rnd()*(MW-2))|0);ty=1+((rnd()*(MH-2))|0)}else{const b=BIOMES[bid-1],a=rnd()*6.283185307,r=Math.sqrt(rnd())*b.r;tx=Math.floor(b.cx+Math.cos(a)*r);ty=Math.floor(b.cy+Math.sin(a)*r)}if(tx<1||ty<1||tx>=MW-1||ty>=MH-1)continue;if(noCity&&tx>=CITY_RECT.x0&&tx<=CITY_RECT.x1&&ty>=CITY_RECT.y0&&ty<=CITY_RECT.y1)continue;if(!WALK_T.includes(M[ty][tx]))continue;if(blk(tx*T+16,ty*T+16))continue;return[tx*T+16,ty*T+16]}return null}
function sampleCityPoint(){for(let i=0;i<40;i++){const tx=CITY_RECT.x0+((rnd()*(CITY_RECT.x1-CITY_RECT.x0+1))|0),ty=CITY_RECT.y0+((rnd()*(CITY_RECT.y1-CITY_RECT.y0+1))|0);if(!WALK_T.includes(M[ty][tx]))continue;if(blk(tx*T+16,ty*T+16))continue;return[tx*T+16,ty*T+16]}return null}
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
  if(blk(x,y))continue;return[x,y]}return[cx,cy]}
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
/* Supervivencia: dificultad suave (2026-12-13, Stiven moría a cada rato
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
   Día de respiro: en cada semana de 7 días (1-7, 8-14, ...) un día
   sorteado por la semilla del mundo casi no trae zombis (1 solo, normal,
   tope 1), igual en las 3 dificultades y SIN aviso previo: se nota la
   calma. Al ser por semilla, guardar/cargar no cambia el sorteo. */
let survNightState={night:0,spawned:0};
function survNightWindow(){return diff==='FACIL'?{start:1200,dur:240}:diff==='DIFICIL'?{start:1140,dur:420}:{start:1140,dur:360}}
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
 const respiro=survRestNight(nd);if(respiro){total=1;cap=1}
 return{total,cap,respiro,tramo}}
function survNightCap(){return survNightPlan().cap}
function survSpawnPoint(){for(let i=0;i<40;i++){const a=rnd()*6.283185307,d=260+rnd()*220;const x=P.x+Math.cos(a)*d,y=P.y+Math.sin(a)*d;const tx=Math.floor(x/T),ty=Math.floor(y/T);if(tx<1||ty<1||tx>=MW-1||ty>=MH-1)continue;if(!WALK_T.includes(M[ty][tx]))continue;if(blk(x,y))continue;return[x,y]}return randSpawnPoint()}
let survStartBiome=-1,initialSpawnTX=null,initialSpawnTY=null;
function survZombieType(){const nd=survNightDay();if(survRestNight(nd))return 0;
 const esp=diff==='FACIL'?.7:diff==='DIFICIL'?1.25:1,pool=[[0,10]];
 if(nd>=2)pool.push([1,(2.5+(nd>=6?1:0))*esp]);
 if(nd>=3)pool.push([2,(1.8+(nd>=6?.7:0))*esp]);
 if(nd>=4)pool.push([4,(1.2+(nd>=6?.6:0))*esp]);
 if(nd>=6)pool.push([6,1.6*esp]); /* explotador: solo desde el día 6 */
 if(nd>=9)pool.push([3,.7*esp]);
 let tot=0;for(const e of pool)tot+=e[1];let r=rnd()*tot;for(const e of pool){r-=e[1];if(r<=0)return e[0]}return 0}
function survSpawnTick(dt){const inten=survNightIntensity();if(inten<=0)return;
 const nd=survNightDay(),plan=survNightPlan(nd);
 if(survNightState.night!==nd){survNightState={night:nd,spawned:0};spawnT=Math.min(spawnT,6)}
 if(survNightState.spawned>=plan.total)return;
 spawnT-=dt;if(Z.filter(z=>!z.dead).length>=plan.cap)return;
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
 for(let tries=0;tries<14&&!pt;tries++){const c=survSpawnPoint();if(!c)break;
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
const solP=(x,y)=>{const tx=Math.floor(x/T),ty=Math.floor(y/T);if(typeof bedAt==='function'&&bedAt(tx,ty)>=0)return true;if(typeof lavaboAt==='function'&&lavaboAt(tx,ty)>=0)return true;if(typeof workbenchAt==='function'&&workbenchAt(tx,ty)>=0)return true;if(typeof furnaceAt==='function'&&furnaceAt(tx,ty)>=0)return true; /* horno: faltaba en la colisión y se traspasaba (2026-12-14); mesa y caja/cofre ya estaban */if(typeof campfireAt==='function'&&campfireAt(tx,ty)>=0)return true; /* fogata: nadie se para encima */if(typeof flagAt==='function'&&flagAt(tx,ty)>=0)return true; /* bandera de base: tampoco se pisa */if(typeof storageAt==='function'&&storageAt(tx,ty)>=0)return true; /* caja/cofre: no se pisan */const t=M[ty]&&M[ty][tx];if(t===90&&[1,2,4].includes(wallRot[tx+','+ty]))return true;if(t===90||t===92){const n=M[ty-1]&&M[ty-1][tx];if(n===90||n===92)return true;return (y-ty*T)>=14}return sol(x,y)};
/* Agua visual por píxel: el borde suave de lagos, pozas y río puede entrar
   en una baldosa de tierra; para el jugador manda lo que se ve, no solo el
   tile. Los puentes (38) y las baldosas colocadas (94-97) sí se pisan. */
const waterPx=(x,y)=>{if(typeof inTestZone!=='undefined'&&inTestZone)return false;const tx=Math.floor(x/T),ty=Math.floor(y/T);const t=M[ty]&&M[ty][tx];if(t===38||(t>=94&&t<=97))return false;if(t===19||t===37||t===39||t===40||t===43||t===100)return true;if(inCave)return typeof caveRiverAt==='function'&&caveRiverAt(x,y);if(typeof LAKE!=='undefined'&&typeof lakeR==='function'){const dx=x-LAKE.cx*T,dy=y-LAKE.cy*T;if(Math.hypot(dx,dy)<lakeR(Math.atan2(dy,dx)))return true}if(typeof swampPools!=='undefined'&&typeof poolWob==='function'){for(const p of swampPools){const dx=(x/T-p.cx)/p.r,dy=(y/T-p.cy)/p.r;if(Math.abs(dx)<1.6&&Math.abs(dy)<1.6&&Math.hypot(dx,dy)<poolWob(p,Math.atan2(dy,dx)))return true}}if(typeof riverTop==='function'&&typeof riverBot==='function'&&x>=24*MAPK*T&&x<=234*MAPK*T&&y>riverTop(x)&&y<riverBot(x))return true;if(typeof streamRows!=='undefined'&&streamRows.length){const j=Math.floor(y/T)-streamRows[0][0];for(let jj=j-1;jj<=j+1;jj++){if(jj<0||jj>=streamRows.length)continue;const r=streamRows[jj];if(x>=r[1]*T-23&&x<(r[2]+1)*T+23)return true}}if(typeof MAPN!=='undefined'&&MAPN>600&&typeof coastFieldAtPx==='function'&&coastField)return coastFieldAtPx(x,y)<=0;if(typeof islandR==='function'){const dx=x-islandCX,dy=y-islandCY;if(Math.hypot(dx,dy)>=islandR(Math.atan2(dy,dx)))return true}return false};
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
const MELEE_DMG={axe:18,hachaPiedra:11,hachaHierro:22,hachaAcero:37, /* hachas en combate: piedra 11 (6+5), hierro 22 y acero 37: misma proporción factor 11/6≈1,83 sobre 12 y 20, redondeando (2026-12-13) */martilloPiedra:8,martillo:14,picoCobre:16,picoHierro:20,machete:30,bate:22,hachaCombate:38,katana:34,cuchilloCaza:26,cuchilloPiedra:14} /* cuchillos: piedra 14 = hacha de piedra 11+3; caza 26 por 2 barras de hierro, bajo machete 30 y katana 34 */;
const MELEE_NAME={axe:'HACHA',hachaPiedra:'HACHA DE PIEDRA',hachaHierro:'HACHA DE HIERRO',hachaAcero:'HACHA DE ACERO',martilloPiedra:'MARTILLO DE PIEDRA',martillo:'MARTILLO DE HIERRO',picoCobre:'PICO DE COBRE',picoHierro:'PICO DE HIERRO',machete:'MACHETE',bate:'BATE DE BÉISBOL',hachaCombate:'HACHA DE COMBATE',katana:'KATANA',cuchilloCaza:'CUCHILLO DE CAZA',cuchilloPiedra:'CUCHILLO DE PIEDRA'};
const MELEE_RANGE={axe:58,hachaPiedra:58,hachaHierro:58,hachaAcero:58,martilloPiedra:58,martillo:58,picoCobre:58,picoHierro:58,machete:62,bate:66,hachaCombate:64,katana:66,cuchilloCaza:52,cuchilloPiedra:50};
const MELEE_RATE={axe:.55,hachaPiedra:.55,hachaHierro:.5,hachaAcero:.45,martilloPiedra:.6,martillo:.55,picoCobre:.55,picoHierro:.55,machete:.45,bate:.6,hachaCombate:.7,katana:.38,cuchilloCaza:.3,cuchilloPiedra:.34};
const MELEE_HANDS={machete:1,bate:2,hachaCombate:2,katana:1,cuchilloCaza:1,cuchilloPiedra:1}; /* solo las 5 nuevas: las herramientas viejas no cambian de manos */
function activeMeleeId(){const h=hotbar[activeHand];return h&&MELEE_DMG[h.id]!==undefined?h.id:null}
let treeState={},logPiles=[],leafGround=[],playT=0;
const TREE_LEAF={roble:'#3f7a34',pino:'#2c5a34',palmera:'#4a9a44',sauce:'#6aa84a',ceiba:'#3a7a3a',abedul:'#7ab84a',cipres:'#3a6a44',saguaro:'#5a9a5a',mezquite:'#7a9a4a',datilera:'#c83a1e',alamo:'#6ab84a',caoba:'#2f6a30',bambu:'#7ac84a',manglar:'#3a7a44',jacaranda:'#8a6ac8',platano:'#5ab84a'};
const TREE_WOOD={roble:'#6b4423',pino:'#5a3a20',palmera:'#a8804a',sauce:'#8a6a3a',ceiba:'#7a4a2a',abedul:'#d8cfc0',cipres:'#6a4a30',saguaro:'#5a9a5a',mezquite:'#6a4a2a',datilera:'#a8804a',alamo:'#c9b896',caoba:'#7a2f1a',bambu:'#b8c86a',manglar:'#5a3a2a',jacaranda:'#8a6a4a',platano:'#a8804a'};
function treeKey(tx,ty){return tx+','+ty}
function meleeSwing(){
 const _mid0=activeMeleeId();if(!P||P.cd>0||P.rl>0||P.dead)return;P.cd=MELEE_RATE[_mid0]||AXE_RATE;P.useT=.3;P.useKind='axe';
 if(_mid0==='cuchilloPiedra'||_mid0==='cuchilloCaza'){P._knifeT0=performance.now();P._knifeId=_mid0;P._knifeHand=activeHand;P._knifeAim=aim} /* puñalada: renderer extiende el brazo hacia el enemigo */if(typeof playMeleeSnd==='function')playMeleeSnd(_mid0);
 /* Enemigo en el arco del hachazo. */
 let best=null,bd=1e9;
 for(const z of Z){if(z.dead)continue;const dx=z.x-P.x,dy=(z.y-12)-(P.y-12),d=Math.hypot(dx,dy);
  if(d<(MELEE_RANGE[_mid0]||AXE_RANGE)+ZT[z.t].r){let da=Math.abs(Math.atan2(dy,dx)-aim);if(da>Math.PI)da=2*Math.PI-da;
   if(da<Math.PI/3&&d<bd){bd=d;best=z}}}
 const _md=MELEE_DMG[activeMeleeId()]||AXE_DMG;
 if(best){best.hp-=_md;best.f=.1;best.lastW=_mid0||4;sGrowlHurt(best.t);dmgNum(best.x,best.y-12,_md,best);
  best.kx+=Math.cos(aim)*130;best.ky+=Math.sin(aim)*130;
  blood(best.x,best.y-12,Math.cos(aim)*60,Math.sin(aim)*60,7);if(_mid0==='bate')playAU('bate_hit_enemigo1');else sHit();
  if(best.hp<=0){best.dead=1;best.kb={vx:Math.cos(aim)*130,vy:Math.sin(aim)*130}}else tryDismemberZombie(best,_mid0||4,false);
  return}
 if(!['axe','hachaPiedra','hachaHierro','hachaAcero'].includes(activeMeleeId()))return; /* solo las hachas talan */
 /* Árbol cercano en la dirección del hachazo. */
 const ptx=Math.floor(P.x/T),pty=Math.floor(P.y/T);let bt=null,btd=1e9,ct=null,ctd=1e9;
 /* Cursor sobre el sprite del árbol (misma caja que el anillo de
    resaltado en renderer.js): manda sobre el arco de apuntado. Sin
    esto, parado DETRÁS del árbol (al norte) y clicando su copa, el
    cursor apunta al norte pero la base queda al sur: el ángulo
    pasaba de 1.4 y el hachazo no registraba nunca (2026-12-14). */
 const mwx=(typeof mx!=='undefined'?mx+camX:NaN),mwy=(typeof my!=='undefined'?my+camY:NaN);
 for(let ty=pty-2;ty<=pty+2;ty++)for(let tx=ptx-2;tx<=ptx+2;tx++){ /* hasta 2 baldosas: la base del tronco queda en el borde de su baldosa y puede estar a menos de 56px aunque su baldosa esté a 2 de distancia; con 1 sola baldosa el hachazo no conectaba y el árbol se quedaba eternamente */
  if(tx<0||ty<0||tx>=MW||ty>=MH)continue;if(!TREE_TILES.includes(M[ty][tx])||M[ty][tx]===33||M[ty][tx]===100)continue; /* el cactus (33) y el manglar (100) no se talan (orden 2026-12-09) */
  const bx=tx*T+16,by=ty*T+30,dx=bx-P.x,dy=by-P.y,d=Math.hypot(dx,dy);
  if(dev==='kb'&&d<=60&&Math.abs(mwx-bx)<=55&&mwy>=ty*T+32-150&&mwy<=ty*T+36){
   const score=Math.abs(mwx-bx)+d*.25;if(score<ctd){ctd=score;ct=[tx,ty]}continue}
  /* Manglar (100): está en el agua y desde la orilla la base del tronco
     queda a ~70px; con 56 el hachazo nunca conectaba desde tierra. */
  if(d>(M[ty][tx]===100?82:56))continue;
  let da=Math.abs(Math.atan2(dy,dx)-aim);if(da>Math.PI)da=2*Math.PI-da;
  if(da<1.4&&d<btd){btd=d;bt=[tx,ty]}} /* arco 1.4: la copa alta de los árboles nuevos queda fuera del arco de 1.2 al apuntar desde el lado; los enemigos se revisan antes, así que no afecta el combate */
 const _tgt=ct||bt;if(_tgt)chopTree(_tgt[0],_tgt[1]);
}
function chopTree(tx,ty){
 if(M[ty][tx]===33||M[ty][tx]===100)return; /* el cactus y el manglar no se talan */
 const k=treeKey(tx,ty);let st=treeState[k];
 /* Estado «dead» pero el tile sigue siendo árbol visible: inconsistencia
    (p. ej. partida guardada antes del arreglo de carga 2026-12-14).
    El árbol que se ve se puede talar: estado nuevo. */
 if(st&&st.dead){delete treeState[k];st=null}
 if(!st){st=treeState[k]={hits:0,need:5+Math.floor(hs(tx,ty,77)*6),shake:0,falling:false,ang:0,dir:1,dead:false,regrowAt:0,tile:M[ty][tx]}}
 else if(st.need>10){st.need=5+Math.floor(hs(tx,ty,77)*6)} /* estado creado por shakeFruit con need:99 al sacudir fruta (la platanera siempre tiene fruta): normalizar a golpes normales de tala */
 if(st.falling||st.dead)return;
 st.hits+=({hachaHierro:2,hachaAcero:3}[typeof activeMeleeId==='function'?activeMeleeId():'']||1);st.shake=.3; /* hierro tala x2, acero x3 por hachazo */playAU('talar'+(1+Math.floor(Math.random()*4)));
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
     1,2,3 para que Stiven pueda probarlas todas talando tres árboles. */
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
/* Rebrote de árboles talados (orden de Stiven 2026-12-14), por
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
 if(fruitReady(tx,ty))dropFruits(tx,ty);if(typeof resinReady==='function'&&resinReady(tx,ty)&&typeof dropResin==='function')dropResin(tx,ty); /* talar también da la resina */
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
 logPiles.push({x:pileX,y:pileY,n:4+Math.floor(hs(tx,ty,99)*2),sticks:3+Math.floor(hs(tx,ty,101)*2),sp}); /* talar siempre da 3-4 palos, un solo sprite de palo en la pila (2026-12-13) */
 if(Math.random()<0.4)Pk.push({x:pileX+rr(-12,12),y:pileY+rr(-4,8),kind:'res',id:'yesca',n:1});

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
function activeGrenade(){const h=hotbar[activeHand];return !!(h&&h.id==='granada'&&invCount('granada')>0)}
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
 if(!godMode)invRemove('granada',1);
 grenades.push({sx:P.x,sy:P.y-16,tx:tx,ty:ty,t:0,flight:.55});
 P.useT=.35;P.useKind='pick';P.cd=Math.max(P.cd,.35);
 if(typeof tn==='function')tn(700,.12,'sine',.15,300);
 syncInv();
}
function grenadeExplode(g){
 const x=g.tx,y=g.ty;if(typeof campfireBlast==='function')campfireBlast(x,y,112); /* granada cerca apaga la fogata */
 sBoom();flashLight(x,y,150);
 const pd=Math.hypot(P.x-x,P.y-y);
 shake=Math.max(shake,pd<160?13:pd<320?7:3);
 stamp(x,y,22,'#2a2a2a');
 for(let i=0;i<Math.round(30*fxQ);i++){const a=rr(0,6.28),sp=rr(40,230);
  Pa.push({x:x,y:y-6,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-70,l:rr(.3,.8),c:['#ffd166','#e8742c','#ff9a3a','#c0283a'][i%4],s:rr(3,6),k:'f'})}
 for(let i=0;i<Math.round(16*fxQ);i++){const a=rr(0,6.28),sp=rr(15,80);
  Pa.push({x:x+rr(-12,12),y:y-8+rr(-6,6),vx:Math.cos(a)*sp,vy:-rr(25,70),l:rr(.8,1.7),c:['#5a5a5a','#7a7a7a','#3a3a3a','#8a8a8a'][i%4],s:rr(4,8),k:'s'})}
 for(let i=0;i<Math.round(18*fxQ);i++){const a=rr(0,6.28),sp=rr(90,300);
  Pa.push({x:x,y:y-4,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-120,l:rr(.4,.9),c:['#8a8174','#6e6558','#a8502f','#4d6e38'][i%4],s:rr(2,4)})}
 grenadeFx.push({x:x,y:y,t:0});
 /* Granada junto a dinamita: la dinamita cercana también explota
    (orden Stiven 2026-12-10, dentro del radio de la granada). */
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
 /* El jugador pegado también sufre, pero menos: hay que alejarse. */
 if(!godMode&&!P.dead&&pd<68){
  const dmg=Math.max(6,Math.round(40*(1-pd/84)));
  P.hp-=dmg;P.hu=.25;hurtFx(x,y);sHurt();blood(P.x,P.y-12,0,0,8);shake=Math.max(shake,10);
 }
 /* Muros/puertas: daño por distancia en tiles al centro del tile
    (orden de Stiven 2026-12-09, ver grenadeWallDamage). */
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
  if(g.t>=GRENADE_FUSE){grenades.splice(i,1);grenadeExplode(g)}
 }
 for(let i=grenadeFx.length-1;i>=0;i--){grenadeFx[i].t+=dt;if(grenadeFx[i].t>1.344)grenadeFx.splice(i,1)} /* explosión Pixelbolt: 32 frames x 42 ms, con humo posterior */
}

/* ---------- DINAMITA + MECHERO (orden Stiven 2026-12-10) ----------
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
function activeDynamite(){const h=hotbar[activeHand];return !!(h&&h.id==='dinamita'&&invCount('dinamita')>0)}
/* Antorcha (corrección 2026-12-13): se fabrica YA ENCENDIDA, sin
   mechero ni fogata. Es la FOGATA la que necesita mechero o antorcha
   para encenderse. Alumbra en mano, colocada y sirve de fuego. */
function torchIsLit(){return invCount('antorcha')>0}
function nearFireSource(){
 if(typeof placedCampfires!=='undefined'&&!inCave)for(const c of placedCampfires)
  if(c.lit&&Math.hypot(c.tx*T+16-P.x,c.ty*T+16-P.y)<=2.6*T)return true;
 if(typeof placedTorches!=='undefined')for(const t of placedTorches){
  const cv=inCave&&curCave?curCave.idx:-1;
  if(t.cave===cv&&t.lit!==false&&Math.hypot(t.tx*T+16-P.x,t.ty*T+16-P.y)<=2.6*T)return true}
 return false}
function tryLightTorch(){return torchIsLit()}
function hasFireInHand(){return [0,1].some(i=>hotbar[i]&&((hotbar[i].id==='antorcha'&&torchIsLit())||(hotbar[i].id==='mechero'&&P&&P.mecheroOn)))}
/* Fuego en inventario (orden Stiven 2026-12-10 18:05): antorcha o mechero
   en el inventario bastan para encender; el mechero no necesita estar
   encendido ni equipado. Lo equipado tambien esta en inv (el hotbar lo
   refleja), asi que invCount lo cubre. */
function hasFireInInventory(){return torchIsLit()||invCount('mechero')>0}
function dynAtPoint(wx,wy){for(const d of dyns){if(d.lit||!dynHere(d))continue;if(Math.hypot(wx-d.x,wy-d.y)<26)return d}return null}
function lightDynamite(d){d.lit=true;d.t=DYN_FUSE;P.useT=.4;P.useKind='pick';
 if(typeof tn==='function')tn(1800,.15,'sine',.1,900);
 /* Sin aviso al encender (orden Stiven 2026-12-12): fuera el cartel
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
 if(!godMode)invRemove('dinamita',1);
 dyns.push({x:tx*T+16,y:ty*T+22,lit:false,t:0,cave:(typeof inBunker!=='undefined'&&inBunker)?'bunker':(inCave&&curCave?curCave.idx:-1)});
 P.useT=.35;P.useKind='pick';sPickup();syncInv();
 /* Sin cartel al colocarla (orden de Stiven 2026-12-12): solo el
    botón E clásico de ayuda si las ayudas están activadas en
    opciones (accHelp, ver helpIconTarget en main.js); con las
    ayudas desactivadas no sale nada. */
}
function dynHere(d){const cur=(typeof inBunker!=='undefined'&&inBunker)?'bunker':(inCave&&curCave?curCave.idx:-1);return d.cave===cur}
function tryDynamiteInteract(){
 let best=null,bd=1e9;
 for(const d of dyns){if(d.lit||!dynHere(d))continue;const dist=Math.hypot(P.x-d.x,P.y-d.y);if(dist<52&&dist<bd){bd=dist;best=d}}
 if(!best)return false;
 if(!hasFireInInventory()){showSign('Necesitas una antorcha o un mechero en el inventario para encenderla',best.x,best.y-18);sErr();return true}
 lightDynamite(best);
 return true;
}
/* Reacción en cadena (orden Stiven 2026-12-10): una explosión enciende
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
  if(typeof tn==='function')tn(1800,.15,'sine',.1,900);
 }
}
function dynamiteExplode(d){
 const x=d.x,y=d.y;if(typeof campfireBlast==='function')campfireBlast(x,y,210); /* dinamita cerca apaga la fogata */
 playAU('dinamita1',1); /* sonido de explosión de dinamita de Stiven (sounds/dinamita1.ogg); la granada conserva el suyo */flashLight(x,y,240);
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
 if(!godMode&&!P.dead&&pd<135){
  const dmg=Math.max(8,Math.round(75*(1-pd/160)));
  P.hp-=dmg;P.hu=.25;hurtFx(x,y);sHurt();blood(P.x,P.y-12,0,0,10);shake=Math.max(shake,13);
 }
 const gtx=Math.floor(x/T),gty=Math.floor(y/T);
 for(let wy=gty-7;wy<=gty+7;wy++)for(let wx=gtx-7;wx<=gtx+7;wx++){
  if(!M[wy]||wx<0||wx>=MW)continue;
  const wd=Math.hypot(wx*T+16-x,wy*T+16-y)/T;
  const t=M[wy][wx];
  if((t===90||t===92)&&wd<=6.4){
   const pts=DYN_WALL_DMG[wallMatAt(wx,wy)]||DYN_WALL_DMG.madera;
   let amt=0;
   if(wd>5)amt=Math.round(pts[5]*(6.4-wd)/1.4);
   else{const i=Math.min(4,Math.floor(wd)),f=wd-i;amt=Math.round(pts[i]+(pts[i+1]-pts[i])*f)}
   if(amt>0)damageWall(wx,wy,amt,'golpe');
  }
  /* Árboles cercanos: 3 golpes de tala (manglar/cactus/seco no). */
  if(typeof TREE_TILES!=='undefined'&&TREE_TILES.includes(t)&&t!==33&&t!==100&&t!==107&&wd*T<=DYN_R){
   chopTree(wx,wy);chopTree(wx,wy);chopTree(wx,wy);
  }
 }
 /* Plantas recolectables quemadas en el radio. */
 if(typeof gatherNodes!=='undefined'&&typeof gatherTaken!=='undefined'&&!inCave){
  for(const n of gatherNodes){
   if(Math.hypot(n.x-x,n.y-y)<=DYN_R)respawnScheduleGather(n.tx+','+n.ty,'superficie',n.kind);
  }
 }
}
function dynamiteTick(dt){
 if(!md)dynLatch=false;
 for(let i=dyns.length-1;i>=0;i--){
  const d=dyns[i];
  if(d.lit){d.t-=dt;if(d.t<=0){dyns.splice(i,1);if(dynHere(d))dynamiteExplode(d)}}
 }
}
/* ---------- FUEGO: ZOMBIS Y MUROS EN LLAMAS (2026-12-11) ----------
   - Un zombi en llamas arde ~22 s y muere seguro: el daño es 1/21 de su
     vida máxima por segundo, así que muere a los ~21 s aunque no se le
     toque; mientras arde corre un 25% más rápido (ver update.js).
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
   - INCENDIO DE MUROS (2026-12-11, orden de Stiven): un zombi ardiendo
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
function igniteZombie(z,dur){if(!z||z.dead||z.t===6)return false; /* el explosivo nunca arde */
 if(z.burnT>0){z.burnT=Math.max(z.burnT,dur||22);return true}
 z.burnT=dur||22;z.burnDps=(ZT[z.t].hp*DIFF[diff].hp)/21;z.burnSpreadT=0;
 /* Fase 1 al empezar a arder; el paso a fase 2 (3 s) y la tirada a
    fase 3 (10 s) se hacen en update.js con z.burnElapsed. */
 z.burnElapsed=0;z.burnPhase=1;z.burnRollDone=false;z.burnRoll=0;return true}
function ignitePlayer(){if(!P||P.dead||P.burnT>0)return;const p=diff==='FACIL'?.6:diff==='DIFICIL'?.9:.75;if(Math.random()<p){P.burnT=5;P.burnDps=8;showSign('¡ESTÁS EN LLAMAS!',P.x,P.y-44)}}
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
function rocketBlast(x,y){
 if(typeof playAU==='function')playAU('lanzacohetes_explosion',1);else sBoom();flashLight(x,y,180);shake=Math.max(shake,10);stamp(x,y,26,'#1c1c1c');
 grenadeFx.push({x:x,y:y,t:0,w:160}); /* explosión Pixelbolt de granada/dinamita a escala del radio 150 del cohete; solo aspecto, daño 300 y radio 150 intactos */
 for(let i=0;i<Math.round(30*fxQ);i++){const a=rr(0,6.28),sp=rr(40,260);Pa.push({x:x,y:y-6,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-70,l:rr(.3,.8),c:['#ffd166','#e8742c','#ff9a3a','#c0283a'][i%4],s:rr(3,6),k:'f'})}
 if(typeof chainDynamites==='function')chainDynamites(x,y,150);
 for(const z of Z){if(z.dead)continue;const d=Math.hypot(z.x-x,(z.y-12)-y);if(d>150+ZT[z.t].r)continue;const dmg=Math.max(40,Math.round(300*(1-d/200)));z.hp-=dmg;z.f=.15;z.lastW=11;sGrowlHurt(z.t);dmgNum(z.x,z.y-12,dmg,z);const kb=300*(1-d/190);z.kx+=(z.x-x)/(d||1)*kb;z.ky+=(z.y-y)/(d||1)*kb;blood(z.x,z.y-12,(z.x-x)*2,(z.y-y)*2,10);if(z.hp<=0){z.dead=1;z.exploded=1;z.kb={vx:(z.x-x)*2.4,vy:(z.y-y)*2.4}}else tryDismemberZombie(z,11,d<50)}
 if(!godMode&&!P.dead&&Math.hypot(P.x-x,P.y-y)<90){const pd=Math.hypot(P.x-x,P.y-y);P.hp-=Math.max(8,Math.round(50*(1-pd/110)));P.hu=.25;hurtFx(x,y);sHurt();blood(P.x,P.y-12,0,0,8)}
 const gtx=Math.floor(x/T),gty=Math.floor(y/T);
 if(typeof grenadeWallDamage==='function')for(let wy=gty-5;wy<=gty+5;wy++)for(let wx=gtx-5;wx<=gtx+5;wx++){const wd=Math.hypot(wx*T+16-x,wy*T+16-y)/T;if(wd<=4.6)grenadeWallDamage(wx,wy,wd)}
}
/* CAPA SUELO (orden Stiven 2026-12-10): el cuerpo de la dinamita se
   dibuja en la capa del suelo, ANTES que personaje y zombis, asi quien
   la cruza pasa POR ENCIMA de ella y ya no se ve debajo. Se llama
   desde render() justo despues de los decals del suelo. */
function drawDynamiteGround(){
 for(const d of dyns){
  if(!dynHere(d))continue;
  const x=Math.round(d.x-camX),y=Math.round(d.y-camY);
  if(x<-60||x>VW+60||y<-60||y>VH+60)continue;
  /* Dinamita en el suelo un poco más pequeña (orden Stiven 2026-12-10):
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
   X.font='700 11px Oswald,sans-serif';X.textAlign='center';
   const _w=X.measureText('ENCENDER').width+10;
   X.fillStyle='rgba(26,13,5,.8)';X.fillRect(x-_w/2,y-52,_w,14);
   X.fillStyle='#efe0bd';X.fillText('ENCENDER',x,y-41);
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
  const p=Math.min(1,g.t/g.flight);
  const x=g.sx+(g.tx-g.sx)*p,y=g.sy+(g.ty-g.sy)*p-Math.sin(p*Math.PI)*72;
  X.fillStyle='rgba(0,0,0,.3)';X.beginPath();X.ellipse(g.sx+(g.tx-g.sx)*p-camX,g.ty-camY+4,7,3,0,0,7);X.fill();
  X.fillStyle='#4d6e38';X.beginPath();X.arc(x-camX,y-camY,6,0,7);X.fill();
  X.fillStyle='#6d9a50';X.beginPath();X.arc(x-camX-2,y-camY-2,2.5,0,7);X.fill();
  X.fillStyle='#8a919c';X.fillRect(x-camX-2,y-camY-10,4,4);
  if(p>=1&&Math.floor(g.t*10)%2===0){X.fillStyle='#ff3b30';X.beginPath();X.arc(x-camX,y-camY-12,2.5,0,7);X.fill()}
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
 X.fillStyle='#4d6e38';X.beginPath();X.arc(mx+12,my-12,6,0,7);X.fill();
 X.fillStyle='#6d9a50';X.beginPath();X.arc(mx+10,my-14,2.5,0,7);X.fill();
 X.fillStyle='#8a919c';X.fillRect(mx+10,my-22,4,4);
 X.restore();
}
/* ---------- CONSTRUCCIÓN (solo supervivencia) ---------- */
let wallHp={},wallRot={},wallOff={},wallMax={},wallFallenKind={} /* 91: 'muro'|'puerta' para levantarlo al reparar */,buildMode=false,buildRot=0,wallLast='',buildLatch=false,buildMsg='',buildMsgT=0,buildMsgAge=0,buildMsgX=0,buildMsgY=0;const BUILD_MSG_T=3.7;function setBuildMsg(t){buildMsg=t;buildMsgT=BUILD_MSG_T;buildMsgAge=0;buildMsgX=mx;buildMsgY=my}
const BUILD_ROT_SEQ=[0,1];function cycleBuildRot(d){const i=BUILD_ROT_SEQ.indexOf(buildRot);buildRot=BUILD_ROT_SEQ[((i<0?0:i)+(d>0?1:BUILD_ROT_SEQ.length-1))%BUILD_ROT_SEQ.length]}
try{document.addEventListener('keydown',e=>{if((buildMode||floorMode||bedMode)&&(e.code==='Comma'||e.code==='Period')){e.preventDefault();if(bedMode)bedRot=1-bedRot;else if(buildMode)cycleBuildRot(e.code==='Period'?1:-1);else floorRot=(floorRot+(e.code==='Period'?1:4))%5}})}catch(e){}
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
function damageWall(tx,ty,amt,src,silent){const t=M[ty]&&M[ty][tx];if(t!==90&&t!==92)return false;
 const k=tx+','+ty,mat=wallMatAt(tx,ty),info=WALL_MAT[mat];
 const f=src==='fuego'?info.fuego:src==='acido'?info.acido:1;
 wallHp[k]=(wallHp[k]===undefined?(wallMax[k]||info.hp):wallHp[k])-amt*f;
 if(!silent)wallHitSound(mat,wallHp[k]<=0);
 if(wallHp[k]<=0){wallFallenKind[k]=t===92?'puerta':'muro';M[ty][tx]=91;delete wallHp[k];delete wallRot[k];delete wallMax[k];delete wallOff[k];
  /* La antorcha de este muro debe caer (bug 2026-12-11: se llamaba a
     startTorchFall(tx,ty) con las COORDENADAS en vez del objeto antorcha,
     así que no hacía nada y la antorcha quedaba flotando en el aire sobre
     el muro derribado; la caída solo funcionaba cuando el muro lo derribaba
     un zombi, que sí pasa el objeto). Sin zombi cerca cae 2 tiles abajo. */
  if(typeof startTorchFall==='function'&&typeof torchAt==='function'){const _ti=torchAt(tx,ty);if(_ti>=0)startTorchFall(placedTorches[_ti],null)}
  paintTile(tx,ty);paintTile(tx-1,ty);paintTile(tx+1,ty);paintTile(tx,ty-1);paintTile(tx,ty+1);return true}
 return false}
/* Granada contra muros/puertas (orden de Stiven 2026-12-09): daño según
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
 const t=M[ty]&&M[ty][tx];if(t!==90&&t!==92)return false;
 return damageWall(tx,ty,grenadeWallDmgAt(wallMatAt(tx,ty),d),'golpe');
}
/* Martillos por material (2026-12-13): piedra = madera/piedra;
   hierro = cualquier muro. Construir y mesa básica: cualquiera. */
const HAMMER_TIER={martilloPiedra:1,martillo:2};
function hammerTierOf(id){return HAMMER_TIER[id]||0}
function bestHammerId(){if(typeof invCount==='function'&&invCount('martillo')>0)return'martillo';if(typeof invCount==='function'&&invCount('martilloPiedra')>0)return'martilloPiedra';return null}
function hammerCanWall(mat){const b=bestHammerId();return !!b&&hammerTierOf(b)>=(mat==='ladrillo'||mat==='hierro'?2:1)}
function hammerEquipped(){return (hotbar[0]&&hammerTierOf(hotbar[0].id)>0)||(hotbar[1]&&hammerTierOf(hotbar[1].id)>0)}
function toggleBuildMode(item){if(gameMode!=='supervivencia')return;const it=item||buildItem||'muro';if(buildMode&&buildItem===it){buildMode=false;hideRepairSign();return}if(invCount(it)<1){toast('Fabrica un muro en la mesa de trabajo');return}/* Sin martillo equipado (orden 2026-12-09): basta modo construccion; ese modo sigue pidiendo martillo EN INVENTARIO. */if(!constructMode&&typeof enterConstructMode==='function')enterConstructMode();if(!constructMode&&!hasHammer()){toast('Necesitas un martillo en el inventario para construir');return}buildItem=it;buildMode=true;doorMode=false;if(typeof grenadeAim!=='undefined')grenadeAim=false}
function buildTileAtMouse(){const wx=mx+camX,wy=my+camY;return[Math.floor(wx/T),Math.floor(wy/T)]}
function _tileOnDryLand(tx,ty){const t=M[ty]&&M[ty][tx];if(t===19||t===37||t===39||t===40||t===43||t===100)return false;for(const px of[tx*T+1,tx*T+T-1])for(const py of[ty*T+1,ty*T+T-1]){const dx=px-islandCX,dy=py-islandCY;if(Math.hypot(dx,dy)>=islandR(Math.atan2(dy,dx)))return false}if(typeof lakeIn==='function'&&lakeIn(tx,ty))return false;if(typeof riverIn==='function'&&riverIn(tx,ty))return false;if(typeof swampPools!=='undefined'&&typeof poolIn==='function'&&swampPools.some(p=>poolIn(p,tx,ty)))return false;return true}
function _nearBeachOrRiver(tx,ty){for(let dy=-10;dy<=10;dy++)for(let dx=-10;dx<=10;dx++){const d=Math.hypot(dx,dy);if(d>10)continue;const t=M[ty+dy]&&M[ty+dy][tx+dx];if(t===19||t===20)return true;if(d<=5&&(t===37||(typeof riverIn==='function'&&riverIn(tx+dx,ty+dy))))return true}return false}
function _nearCave(tx,ty){for(let dy=-5;dy<=5;dy++)for(let dx=-5;dx<=5;dx++){if(Math.hypot(dx,dy)>5)continue;const t=M[ty+dy]&&M[ty+dy][tx+dx];if(t===80||t===81)return true}return false}
function _tileBuildSafe(tx,ty){if(typeof inTestZone!=='undefined'&&inTestZone)return true;return _tileOnDryLand(tx,ty)&&!_nearBeachOrRiver(tx,ty)&&!_nearCave(tx,ty)}
/* Ningún objeto colocable puede pisar el sprite del jugador (orden
   2026-12-08): la caja del personaje (ancho ~24px, alto desde los pies
   hacia arriba) bloquea cualquier baldosa que la intersecte; ahí el
   fantasma sale rojo y no se coloca. Vale para mesa, cama, lavabo,
   muros, puertas, baldosas, antorchas de suelo y mover objetos. */
function _playerOnTile(tx,ty){return tx*T<P.x+12&&(tx+1)*T>P.x-12&&ty*T<P.y+4&&(ty+1)*T>P.y-28}
function tileBuildable(tx,ty){if(inCave||tx<1||ty<1||tx>=MW-1||ty>=MH-1)return false;if(!_tileBuildSafe(tx,ty))return false;const ptx=Math.floor(P.x/T),pty=Math.floor(P.y/T);if(Math.hypot(tx-ptx,ty-pty)>5)return false; /* máximo 5 tiles a la redonda del personaje */const t=M[ty][tx];if(![0,1,6,7,11,12,13,16,20,32,41,44,48,49,50,54,55,58,59,60,94,95,96,97].includes(t))return false;const cx=tx*T+16,cy=ty*T+16;if(_playerOnTile(tx,ty))return false;for(const z of Z)if(!z.dead&&Math.hypot(z.x-cx,z.y-cy)<26)return false;return true}
let doorLatch=false,doorMode=false;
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
function toggleDoorAt(tx,ty){const t=M[ty]&&M[ty][tx];if(t!==92&&t!==93)return;const k=tx+','+ty;if(doorPending[k])return;doorPending[k]=true;playAU(t===92?'doorOpen':'doorClose');setTimeout(()=>{delete doorPending[k];if(M[ty]&&M[ty][tx]===t){M[ty][tx]=t===92?93:92;paintTile(tx,ty)}},900)}
function doorTick(){
 if(st!=='play'||gameMode!=='supervivencia'||inCave){doorMode=false;return}
 const down=md&&dev==='kb';if(!down){doorLatch=false;return}
 if(doorLatch||_mouseOverUI)return;
 const[tx,ty]=buildTileAtMouse();
 const t=M[ty]&&M[ty][tx];
 const near=Math.hypot(tx-Math.floor(P.x/T),ty-Math.floor(P.y/T))<=2;
 if((t===92||t===93)&&near){const _hb=hotbar[activeHand];if(_hb&&isWeaponId(_hb.id))return;doorLatch=true;toggleDoorAt(tx,ty);return}
 if(doorMode&&invCount(doorItem)>0){
  doorLatch=true;
  if(!_doorOk(tx,ty)){setBuildMsg('DEBES CONSTRUIR CERCA O EN UN TERRENO SIN OBSTÁCULOS');return}
  const _dm=DOOR_ITEM_MAT[doorItem]||'madera',_dhp=WALL_MAT[_dm].doorHp;
  M[ty][tx]=92;wallMat[tx+','+ty]=_dm;wallMax[tx+','+ty]=_dhp;wallHp[tx+','+ty]=_dhp;delete wallRot[tx+','+ty];delete wallOff[tx+','+ty];paintTile(tx,ty);paintTile(tx-1,ty);paintTile(tx+1,ty);paintTile(tx,ty-1);paintTile(tx,ty+1);invRemove(doorItem,1);sPickup();P.useT=.3;P.useKind='pick';if(invCount(doorItem)<=0)doorMode=false;
 }
}

let dismantleTarget=null,dismantleFrom=null,dismantleKind='wall';
function dismantleEl(){let el=$('dismantleBtn');if(el)return el;el=document.createElement('div');el.id='dismantleBtn';el.style.cssText='position:absolute;width:44px;height:44px;background:transparent;border:none;display:none;z-index:3;cursor:pointer;pointer-events:auto';const cv=document.createElement('canvas');cv.width=64;cv.height=64;cv.style.cssText='width:100%;height:100%';const c=cv.getContext('2d');const R=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};R(8,10,26,12,'#5a5a62');R(8,10,26,4,'#9a9aa6');R(18,22,6,26,'#8a5f30');R(18,22,2,26,'#6b4423');R(36,34,20,8,'#9a9aa6');R(50,28,8,20,'#9a9aa6');R(50,28,8,6,'#efe0bd');R(38,38,16,3,'#5a5a62');el.appendChild(cv);const tip=document.createElement('span');tip.textContent='DESMONTAR';tip.style.cssText='position:absolute;left:50%;top:-30px;transform:translateX(-50%);background:#efe0bd;color:#6b4423;border:2px solid #6b4423;font:700 11px Oswald,sans-serif;padding:2px 8px;border-radius:4px;display:none;white-space:nowrap';el.appendChild(tip);el._tip=tip;el.onmouseover=()=>{tip.style.display='block'};el.onmouseout=()=>{tip.style.display='none'};el.onclick=()=>{if(!dismantleTarget)return;const[tx,ty]=dismantleTarget;const kind=dismantleKind;
 /* Muros/puertas: clic derecho con martillo equipado basta (orden
    2026-12-09), no hace falta estar en modo construir. Cama/mesa/
    lavabo/piso siguen pidiendo modo construir, como antes. */
 const _hammerOk=kind==='wall'&&typeof hammerEquipped==='function'&&hammerEquipped();if((kind==='horno'||kind==='mesa')&&!(invHas('martilloPiedra')||invHas('martillo'))){showSign('Necesitas un martillo para desmontar',P.x,P.y-44);return}if(kind==='wall'&&typeof hammerCanWall==='function'&&!hammerCanWall(wallMatAt(tx,ty))){showSign('Debes tener un martillo de mejor material',P.x,P.y-44);return}
 if(kind!=='horno'&&kind!=='mesa'&&(typeof constructMode==='undefined'||!constructMode)&&!_hammerOk){hideDismantle();return}wallHitSound(wallMatAt(tx,ty),true);el.style.display='none';dismantleTarget=null;setTimeout(()=>{const k=tx+','+ty;if(kind==='bed'){const bi=bedAt(tx,ty);if(bi>=0){if(invAdd('cama',1)){placedBeds.splice(bi,1);sPickup()}else showSign('Inventario lleno',P.x,P.y-44)}return}if(kind==='horno'){const fi=furnaceAt(tx,ty);if(fi>=0){const f=placedFurnaces[fi];
 /* Desmontar horno (2026-12-13, corrección de Stiven): vuelve el
    ÍTEM horno al inventario, sin materiales. Lo que tenga dentro
    (menas/barras) también vuelve para no perderlo. Sin espacio para
    todo, aviso y no se desmonta ni se pierde nada. */
 const back={hornoPiedra:1};if(f.input)back[f.input.id]=(back[f.input.id]||0)+f.input.n;if(f.fuel)back[f.fuel.id]=(back[f.fuel.id]||0)+f.fuel.n;if(f.output)back[f.output.id]=(back[f.output.id]||0)+f.output.n;
 const needSlots=Object.keys(back).filter(id=>!inv.some(sl=>sl&&sl.id===id)).length;
 const freeSlots=inv.filter(sl=>!sl).length;
 if(freeSlots<needSlots){showSign('Inventario lleno',P.x,P.y-44);return}
 for(const id in back){invAdd(id,back[id]);itemFeed(id,back[id])}
 placedFurnaces.splice(fi,1);sPickup()}return}if(kind==='mesa'){const wi2=workbenchAt(tx,ty);if(wi2>=0){if(invAdd('mesaTrabajo',1)){placedWorkbenches.splice(wi2,1);sPickup()}else showSign('Inventario lleno',P.x,P.y-44)}return}if(kind==='lavabo'){const li=lavaboAt(tx,ty);if(li>=0){if(invAdd('ceramica',3)){placedLavabos.splice(li,1);sPickup()}else showSign('Inventario lleno',P.x,P.y-44)}return}if(kind==='floor'){const ft=floorAt(tx,ty);if(M[ty][tx]>=94&&M[ty][tx]<=97){const fb=floorBase[k];M[ty][tx]=(fb===undefined||fb>=94&&fb<=97)?0:fb}delete floorUnder[k];delete floorVar[k];delete floorBase[k];paintTile(tx,ty);paintTile(tx-1,ty);paintTile(tx+1,ty);paintTile(tx,ty-1);paintTile(tx,ty+1);if(ft)invAdd(FLOOR_ITEM[ft],1);sPickup();return}const soil=groundSoil(tx,ty);const _dt=M[ty][tx],_dm2=wallMatAt(tx,ty);M[ty][tx]=(typeof inTestZone!=='undefined'&&inTestZone)?95:soil==='sand'?32:soil==='swamp'?41:0;delete wallHp[k];delete wallRot[k];delete wallMax[k];delete wallOff[k];delete wallMat[k];for(const t of placedTorches)if(t.tx===tx&&t.ty===ty&&t.cave===-1)t.ground=true;paintTile(tx,ty);paintTile(tx-1,ty);paintTile(tx+1,ty);paintTile(tx,ty-1);paintTile(tx,ty+1);invAdd((_dt===92||_dt===93||(_dt===91&&wallFallenKind[k]==='puerta'))?WALL_MAT[_dm2].doorItem:WALL_MAT[_dm2].item,1);delete wallFallenKind[k];sPickup()},80)};$('wrap').appendChild(el);return el}
/* Icono MOVER junto a DESMONTAR en mesa y horno (Stiven 2026-12-14):
   como en caja/cofre, clic derecho muestra los dos iconos; mover pega
   el objeto al cursor (moveObj) y clic lo coloca, clic derecho lo
   devuelve a su sitio. Los iconos de objetos con E (mesa, horno, cama,
   lavabo) van más arribita para no quedar pegados a la E de ayuda. */
let moveBtnTarget=null;
function moveBtnEl(){let el=$('moveBtn');if(el)return el;el=document.createElement('button');el.id='moveBtn';el.className='storage-menu-btn';el.setAttribute('aria-label','Mover');el.style.cssText='position:absolute;display:none;z-index:3;pointer-events:auto';el.innerHTML='<svg viewBox="0 0 24 24" width="22" height="22"><path d="M12 3v18M3 12h18M12 3l-3 3m3-3 3 3M12 21l-3-3m3 3 3-3M3 12l3-3M3 12l3 3M21 12l-3-3m3 3-3 3" stroke="#efe0bd" stroke-width="2" fill="none" stroke-linecap="round"/></svg>';const tip=document.createElement('span');tip.className='storage-menu-tip';tip.textContent='MOVER';el.appendChild(tip);el.onmouseover=()=>{tip.style.display='block'};el.onmouseleave=()=>{tip.style.display='none'};el.onclick=ev=>{ev.stopPropagation();if(!moveBtnTarget)return;const kind=moveBtnTarget;hideDismantle();if(kind==='mesa'||kind==='horno'){const list=kind==='mesa'?placedWorkbenches:placedFurnaces;const i=list.findIndex(o=>o.tx===moveBtnPos[0]&&o.ty===moveBtnPos[1]);if(i<0)return;moveObj={kind:kind,obj:list.splice(i,1)[0]};moveLatch=true;constructLatch=true;sPickup()}};$('wrap').appendChild(el);return el}
let moveBtnPos=[-1,-1];
function showMoveBtn(cx,oy,kind,top){const el=moveBtnEl();moveBtnTarget=kind;const wr=$('wrap').getBoundingClientRect();el.style.left=((cx-camX)/VW*wr.width-47)+'px';el.style.top=top+'px';el.style.display='flex'}
function hideMoveBtn(){moveBtnTarget=null;const el=$('moveBtn');if(el)el.style.display='none'}
function showDismantle(tx,ty,kind){const el=dismantleEl();dismantleKind=kind||'wall';dismantleTarget=[tx,ty];dismantleFrom=[Math.floor(P.x/T),Math.floor(P.y/T)];const wr=$('wrap').getBoundingClientRect();let cx=tx*T+16,oy=ty;const pair=dismantleKind==='mesa'||dismantleKind==='horno';if(pair){const i=dismantleKind==='mesa'?workbenchAt(tx,ty):furnaceAt(tx,ty);const o=i>=0?(dismantleKind==='mesa'?placedWorkbenches[i]:placedFurnaces[i]):null;if(o){cx=o.tx*T+32;oy=o.ty;dismantleTarget=[o.tx,o.ty];moveBtnPos=[o.tx,o.ty]}}if(el._tip)el._tip.style.top=dismantleKind==='wall'?'-54px':'-30px'; /* en muros el texto DESMONTAR va más arriba (2026-12-14), igual que REPARAR/PINTAR: a -30 la barrita de estado (z mayor) lo tapaba y casi no se veía */
const raised=pair||dismantleKind==='bed'||dismantleKind==='lavabo';const top=(oy*T-camY)/VH*wr.height-(raised?50+30*(wr.height/VH):50);el.style.left=((cx-camX)/VW*wr.width+(pair?3:-22))+'px';el.style.top=top+'px';el.style.display='block';if(pair)showMoveBtn(cx,oy,dismantleKind,top);else hideMoveBtn()}
function hideDismantle(){dismantleTarget=null;dismantleFrom=null;dismantleKind='wall';hideMoveBtn();const el=$('dismantleBtn');if(el)el.style.display='none';const pb=$('paintBtn');if(pb)pb.style.display='none';if(typeof hideRepairWallBtn==='function')hideRepairWallBtn();if(typeof hideWallStateBar==='function'&&!(typeof wallRepairProc!=='undefined'&&wallRepairProc))hideWallStateBar()}
/* ---------- REPARAR MURO/PUERTA DETERIORADO (Stiven 2026-12-13) ----------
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
 el.style.top=((ty*T-camY)/VH*wr.height-50)+'px';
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
 el.style.top=Math.max(2,(ty*T-camY)/VH*wr.height-(dy||66))+'px';el.style.display='block'}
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
 el.appendChild(cv);const tip=document.createElement('span');tip.textContent='PINTAR PAREDES';tip.style.cssText='position:absolute;left:50%;top:-54px;transform:translateX(-50%);background:#efe0bd;color:#6b4423;border:2px solid #6b4423;font:700 11px Oswald,sans-serif;padding:2px 8px;border-radius:4px;display:none;white-space:nowrap';el.appendChild(tip);el.onmouseover=()=>{tip.style.display='block'};el.onmouseout=()=>{tip.style.display='none'};el.onclick=()=>{if(typeof constructMode==='undefined'||!constructMode){hidePaintBtn();return}hideDismantle();if(paintBtnMode==='floor')openFloorPaintWin(floorPaintTile);else openPaintWin()};$('wrap').appendChild(el);return el}
let paintBtnMode='wall',floorPaintTile=97;
function showPaintBtn(tx,ty,mode,ft){const el=paintEl();paintBtnMode=mode||'wall';if(ft)floorPaintTile=ft;const _tip=el.querySelector('span');if(_tip)_tip.textContent=paintBtnMode==='floor'?'PINTAR BALDOSAS':'PINTAR PAREDES';const wr=$('wrap').getBoundingClientRect();const lx=(tx*T+16-camX)/VW*wr.width-22+50;el.style.left=Math.max(4,Math.min(wr.width-48,lx))+'px';el.style.top=((ty*T-camY)/VH*wr.height-50)+'px';el.style.display='block'}
function hidePaintBtn(){const el=$('paintBtn');if(el)el.style.display='none'}
function buildPaintGrid(){
 const g=$('paintGrid');if(!g||g.children.length)return;
 for(const p of PAINTS){
  const b=document.createElement('button');b.className='paint-swatch';b.dataset.paint=p.id;
  const cv=document.createElement('canvas');cv.width=64;cv.height=64;
  const c=cv.getContext('2d');const tex=paintTex(p.id);if(tex)c.drawImage(tex,0,0);
  b.appendChild(cv);
  const sp=document.createElement('span');sp.textContent=p.name;b.appendChild(sp);
  b.onclick=()=>{wallPaint=p.id;updatePaintSel()};
  g.appendChild(b);
 }
}
function updatePaintSel(){
 const g=$('paintGrid');if(!g)return;
 g.querySelectorAll('.paint-swatch').forEach(b=>b.classList.toggle('sel',b.dataset.paint===wallPaint));
}
function openPaintWin(){paintWinOpen=true;buildPaintGrid();const el=$('paintWin');if(el)el.hidden=false;updatePaintSel()}
function closePaintWin(){paintWinOpen=false;const el=$('paintWin');if(el)el.hidden=true}
try{$('paintClose').onclick=()=>closePaintWin()}catch(e){}
try{$('paintRemove').onclick=()=>{wallPaint=null;updatePaintSel()}}catch(e){}
const FLOOR_TILE={baldosaMadera:94,baldosaCemento:95,baldosaMarmol:96,baldosaCeramica:97};
let floorMode=null,floorLatch=false,floorRot=0,floorVar={},floorBase={},floorUnder={},floorLast='';
const FLOOR_ITEM={94:'baldosaMadera',95:'baldosaCemento',96:'baldosaMarmol',97:'baldosaCeramica'};
/* Pintar baldosas: global por material (94 madera, 95 cemento,
   96 mármol, 97 cerámica), 10 diseños en FLOOR_PAINTS (world.js). */
let floorPaint={94:0,95:0,96:0,97:0},floorPaintWinOpen=false,floorPaintCur=97;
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
  const sp=document.createElement('span');sp.textContent=def.n;b.appendChild(sp);
  b.onclick=()=>applyFloorPaint(floorPaintCur,i);
  g.appendChild(b);
 });
}
function updateFloorPaintSel(){
 const g=$('floorPaintGrid');if(!g)return;
 g.querySelectorAll('.paint-swatch').forEach(b=>
  b.classList.toggle('sel',+b.dataset.idx===(floorPaint[floorPaintCur]|0)));
}
function openFloorPaintWin(t){
 floorPaintCur=t;floorPaintWinOpen=true;
 const ti=$('floorPaintTitle');if(ti)ti.textContent='PINTAR BALDOSAS · '+FLOOR_NAMES[t];
 buildFloorPaintGrid();updateFloorPaintSel();
 const hb=$('hbTip');if(hb)hb.hidden=true;
 const el=$('floorPaintWin');if(el)el.hidden=false;
}
function closeFloorPaintWin(){floorPaintWinOpen=false;const el=$('floorPaintWin');if(el)el.hidden=true}
try{$('floorPaintClose').onclick=()=>closeFloorPaintWin()}catch(e){}
try{$('floorPaintReset').onclick=()=>applyFloorPaint(floorPaintCur,0)}catch(e){}
try{$('floorPaintWin').addEventListener('mousedown',e=>{if(e.target.id==='floorPaintWin')closeFloorPaintWin()})}catch(e){}

function floorAt(tx,ty){const t=M[ty]&&M[ty][tx];if(t>=94&&t<=97)return t;return floorUnder[tx+','+ty]||0}
const FLOOR_RECTS=[[0,0,32,32],[0,0,10,32],[22,0,10,32],[0,0,32,10],[0,22,32,10]];
function floorOk(tx,ty){const t=M[ty]&&M[ty][tx];if(t===undefined||inCave)return false;if(_playerOnTile(tx,ty))return false;if(Math.hypot(tx-Math.floor(P.x/T),ty-Math.floor(P.y/T))>5)return false;if([19,37,39,40,43,82,83,84,85,86,87,88,89,90,92,93,101,102,103,104,105,106,107,108].includes(t)||(typeof TREE_TILES!=='undefined'&&TREE_TILES.includes(t)))return false;return _tileBuildSafe(tx,ty)}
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
/* Antorchas colocables en pared (regla FINAL de Stiven 2026-12-11,
   cambio directo: OLVIDA el anillo e icono). Con la RANURA de la
   antorcha SELECCIONADA, clic en el tile MÁS ALTO de una pared interior
   libre -> la antorcha se coloca DIRECTAMENTE ahí, fija, encendida, con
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
   y Stiven no pidió quitarla): un clic la pone en el suelo, con su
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
   y la antorcha va UN TILE MÁS ABAJO que el tile de arriba (orden de
   Stiven 2026-12-11 14:59): el tile de arriba de la cara (fd=3) se dibuja
   oscuro, casi negro, y se lee como techo, no como pared. Las antorchas
   precolocadas de la cueva van igual: ancladas en el tile de abajo y
   dibujadas en el del medio (fd=2, marrón). Así que el tile válido en
   cueva es el del medio (fd=2), cuyo tile de arriba sí es el tile más
   alto de la cara. En base (90) y búnker (112) la pared mide un tile en
   el mapa, así que vale el tile que no tiene pared encima. Las laterales
   de cueva no valen: no tienen un "tile alto" visible, igual que las
   precolocadas. */
function torchCaveTopTile(tx,ty){const t=M[ty]&&M[ty][tx];if(t!==83)return false;const fd=torchCaveFd(tx,ty);if(!fd)return false;return !torchCaveFd(tx,ty-1)}
function torchTopTile(tx,ty){const t=M[ty]&&M[ty][tx];if(t===undefined)return false;if(typeof inBunker!=='undefined'&&inBunker)return t===112&&(M[ty-1]&&M[ty-1][tx])!==112;if(inCave){if(t!==83)return false;return torchCaveTopTile(tx,ty-1)}if(t!==90)return false;return (M[ty-1]&&M[ty-1][tx])!==90}
/* Migración 2026-12-11: las antorchas de pared de cueva guardadas antes
   del arreglo quedaron en el tile negro de arriba (fd=3); al entrar a la
   cueva se bajan un tile, a la pared marrón (fd=2). Solo se baja la que
   todavía está en el tile viejo, así que no se aplica dos veces. */
function migrateOldCaveTorches(){if(typeof placedTorches==='undefined'||!inCave||!curCave)return;for(const t of placedTorches){if(t.cave===curCave.idx&&!t.ground&&torchCaveTopTile(t.tx,t.ty))t.ty+=1}}
/* CAUSA RAÍZ del aviso falso "Esa pared ya tiene una antorcha"
   (2026-12-11, captura de Stiven): la función torchColumnOccupied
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
   cara (torchTopTile), así que por cara solo cabe una; en base/búnker
   solo vale el tile sin pared encima, así que por muro vertical solo
   cabe una; en muros horizontales cada tile tiene su propio tx. La
   precolocada de cueva sigue bloqueando, pero solo por cercanía real
   (<20 px, en torchWallFree), no por columna. */
function torchCaveKey(){return inCave&&curCave?curCave.idx:-1}
/* La antorcha vale solo si está en la RANURA SELECCIONADA (orden de
   Stiven): tenerla en la otra mano no basta. */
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
   solo clic (orden final de Stiven 2026-12-11: sin icono, sin anillo, sin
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
 if(torchWallOk(tx,ty)&&!torchTopTile(tx,ty)){showSign('Solo en el tile más alto de la pared',P.x,P.y-44,TORCH_SIGN_MS);torchWallLatch=true;return true}
 if(torchWallOk(tx,ty)&&torchTopTile(tx,ty)&&!torchWallFree(tx,ty)){showSign('Esa pared ya tiene una antorcha',P.x,P.y-44,TORCH_SIGN_MS);torchWallLatch=true;return true}
 if(!torchWallFree(tx,ty))return false;
 torchWallLatch=true;return placeTorchDirect(tx,ty);
}
/* Colocación DIRECTA en pared (orden final de Stiven 2026-12-11):
   un solo clic pone la antorcha fija, encendida, con luz y animación
   normal, y descuenta UNA del inventario. Sin icono, sin anillo, sin
   segundo clic. Invariante: solo hace push de un objeto NUEVO; jamás
   mueve, reubica ni toca una antorcha ya puesta. Una vez puesta, solo
   se quita con clic derecho JUSTO ENCIMA (vuelve al inventario) o cae
   si su muro se destruye. Devuelve true si quedó puesta, false si no. */
function placeTorchDirect(tx,ty){
 if(!torchSelected()){showSign('Necesitas la antorcha seleccionada',P.x,P.y-44,TORCH_SIGN_MS);return false}
 if(!torchTopTile(tx,ty)){showSign('Solo en el tile más alto de la pared',P.x,P.y-44,TORCH_SIGN_MS);return false}
 if(!torchWallFree(tx,ty)){showSign('Esa pared ya tiene una antorcha',P.x,P.y-44,TORCH_SIGN_MS);return false}
 placedTorches.push({tx,ty,cave:torchCaveKey(),ground:false,born:Date.now(),lit:torchIsLit()});
 invRemove('antorcha',1);P.torchLit=0;if(invCount('antorcha')<=0)torchMode=false;
 sPickup();P.useT=.3;P.useKind='pick';return true;
}
/* La E NO coloca antorchas en pared (orden de Stiven 2026-12-11):
   solo el clic directo en el muro. E sigue sirviendo para el resto de
   interacciones (tryInteract). No hay icono que confirmar ni cancelar. */
function torchGroundOk(tx,ty){const t=M[ty]&&M[ty][tx];if(t===undefined)return false;if(_playerOnTile(tx,ty))return false;if([19,37,38,39,40,43].includes(t))return false;if(typeof waterPx==='function'&&waterPx(tx*T+16,ty*T+16))return false;if(typeof bedAt==='function'&&bedAt(tx,ty)>=0)return false;if(typeof lavaboAt==='function'&&lavaboAt(tx,ty)>=0)return false;if(typeof workbenchAt==='function'&&workbenchAt(tx,ty)>=0)return false;return (WALK_T.includes(t)&&![80,88,89].includes(t))||(typeof floorAt==='function'&&floorAt(tx,ty)>0)}
function torchAt(tx,ty){const cv=inCave&&curCave?curCave.idx:-1;return placedTorches.findIndex(t=>t.tx===tx&&t.ty===ty&&t.cave===cv)}
/* Caída de la antorcha al destruirse su muro: sale disparada en dirección
   contraria al zombi (arriba: 2 tiles abajo; lado: 1 tile al otro lado;
   zombi abajo: no cambia de tile), gira su dirección y se apaga. */
function startTorchFall(t,z){if(!t||t.fall||t.lit===false)return;let dx=0,dy=0;if(z){const ztx=Math.floor(z.x/T),zty=Math.floor(z.y/T);if(zty<t.ty)dy=2;else if(ztx<t.tx)dx=1;else if(ztx>t.tx)dx=-1}else dy=2;let nx=t.tx+dx,ny=t.ty+dy;const ok=(x,y)=>x>=0&&y>=0&&x<MW&&y<MH&&M[y]&&M[y][x]!==92&&M[y][x]!==93&&![19,37,39,43].includes(M[y][x]);if(!ok(nx,ny)){nx=t.tx+Math.sign(dx);ny=t.ty+Math.sign(dy);if(!ok(nx,ny)){nx=t.tx;ny=t.ty}}t.fall={t0:Date.now(),fx:t.tx,fy:t.ty,tx:nx,ty:ny};t.ground=true}
function torchFallTick(){const now=Date.now();for(const t of placedTorches){if(!t.fall)continue;if(now-t.fall.t0>=220){t.tx=t.fall.tx;t.ty=t.fall.ty;t.dir=t.dir?0:1;t.lit=false;delete t.fall}}}
function torchTick(){if(!md)torchWallLatch=false;torchFallTick();if(st==='play'&&gameMode==='supervivencia'&&!inCave)for(const t of placedTorches)if(t.cave===-1&&!t.ground&&!t.fall&&M[t.ty]&&M[t.ty][t.tx]!==90){let nz=null,nd=1e9;for(const z of Z){const d=Math.hypot(z.x-(t.tx*T+16),z.y-(t.ty*T+16));if(d<nd){nd=d;nz=z}}startTorchFall(t,nd<160?nz:null)}if(st!=='play'||gameMode!=='supervivencia'){torchMode=false;return}if(!torchMode)return;const slot=hotbar[torchSlot];if(!slot||slot.id!=='antorcha'){torchMode=false;return}if(!md){torchLatch=false;return}if(torchLatch||_mouseOverUI)return;torchLatch=true;if(typeof placeShootLock!=='undefined')placeShootLock=true;if(typeof campfireClickPreempt==='function'&&campfireClickPreempt())return;const[tx,ty]=buildTileAtMouse();const near=Math.hypot(tx-Math.floor(P.x/T),ty-Math.floor(P.y/T))<=5;const wall=torchWallOk(tx,ty);
 /* Pared: colocación DIRECTA con un solo clic (orden final de Stiven
    2026-12-11: sin icono, sin anillo, sin segundo clic). Solo el tile
    más alto; en otro tile avisa. Suelo: colocación directa como siempre
    (no es pared; se conserva). */
 if(wall&&near){placeTorchDirect(tx,ty);return}
 if((!wall&&!torchGroundOk(tx,ty))||!near||torchAt(tx,ty)>=0){showSign('Colócala en una pared o en el suelo',P.x,P.y-44,TORCH_SIGN_MS);return}
 placedTorches.push({tx,ty,cave:inCave&&curCave?curCave.idx:-1,ground:true,born:Date.now(),lit:torchIsLit()});invRemove('antorcha',1);P.torchLit=0;if(invCount('antorcha')<=0)torchMode=false;sPickup();P.useT=.3;P.useKind='pick'}
/* Trapo: pegado al cursor sin verde/rojo; clic derecho sobre sangre
   muestra el icono REMOVER SANGRE; al limpiarla suena 4 s y gasta un uso. */
let trapoMode=false,cleanTarget=null,cleanBusy=false;
function trapoSlot(){const hs=hotbar[sel];if(hs&&hs.id==='trapo'&&typeof hs.invIdx==='number'&&inv[hs.invIdx]&&inv[hs.invIdx].id==='trapo')return inv[hs.invIdx];return inv.find(s=>s&&s.id==='trapo')}
function stainAt(tx,ty){if(bloodStains.wall[tx+','+ty])return'wall';if(bloodStains.floor[tx+','+ty])return'floor';return null}
function cleanableAt(tx,ty){if(stainAt(tx,ty))return true;for(const d of decals)if(d.x>=tx*T&&d.x<(tx+1)*T&&d.y>=ty*T&&d.y<(ty+1)*T)return true;for(const l of Limbs)if(l.x>=tx*T&&l.x<(tx+1)*T&&l.y>=ty*T&&l.y<(ty+1)*T)return true;return false}
function cleanEl(){let el=$('cleanBtn');if(el)return el;el=document.createElement('div');el.id='cleanBtn';el.style.cssText='position:absolute;width:44px;height:44px;background:transparent;border:none;display:none;z-index:3;cursor:pointer;pointer-events:auto';const cv=document.createElement('canvas');cv.width=64;cv.height=64;cv.style.cssText='width:100%;height:100%';const c=cv.getContext('2d');const R=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};R(4,20,56,32,'#e8e4da');R(4,20,56,6,'#f7f4ec');R(4,46,56,6,'#c9c4b8');R(14,30,14,6,'#d8d2c4');R(36,36,14,6,'#d8d2c4');el.appendChild(cv);const tip=document.createElement('span');tip.textContent='REMOVER SANGRE';tip.style.cssText='position:absolute;left:50%;top:-26px;transform:translateX(-50%);background:#efe0bd;color:#6b4423;border:2px solid #6b4423;font:700 11px Oswald,sans-serif;padding:2px 8px;border-radius:4px;display:none;white-space:nowrap';el.appendChild(tip);el.onmouseover=()=>{tip.style.display='block'};el.onmouseout=()=>{tip.style.display='none'};el.onclick=()=>{if(!cleanTarget||cleanBusy)return;const[tx,ty]=cleanTarget;const kind=stainAt(tx,ty)||'floor';const slot=trapoSlot();if(!slot)return;cleanBusy=true;el.style.display='none';playAU('limpiarSangre');P.useT=4;P.useKind='pick';setTimeout(()=>{delete bloodStains[kind][tx+','+ty];for(let i=decals.length-1;i>=0;i--){const d=decals[i];if(d.x>=tx*T&&d.x<(tx+1)*T&&d.y>=ty*T&&d.y<(ty+1)*T)decals.splice(i,1)}for(let i=Limbs.length-1;i>=0;i--){const l=Limbs[i];if(l.x>=tx*T&&l.x<(tx+1)*T&&l.y>=ty*T&&l.y<(ty+1)*T)Limbs.splice(i,1)}paintTile(tx,ty);slot.u=(slot.u===undefined?3:slot.u)-1;if(slot.u<=0){slot.id='trapo_sucio';delete slot.u;const hs=hotbar[sel];if(hs&&hs.id==='trapo'){hs.id='trapo_sucio';delete hs.u}if(!trapoSlot())trapoMode=false;showSign('Trapo sucio, debes lavarlo',P.x,P.y-44)}cleanBusy=false;cleanTarget=null;syncInv()},4000)};$('wrap').appendChild(el);return el}
function updateCleanPos(){if(!cleanTarget)return;const el=$('cleanBtn');if(!el)return;const wr=$('wrap').getBoundingClientRect();el.style.left=((cleanTarget[0]*T+16-camX)/VW*wr.width-22)+'px';el.style.top=((cleanTarget[1]*T-camY)/VH*wr.height-50)+'px'}
function trapoShowClean(){if(!trapoMode||cleanBusy)return false;const[tx,ty]=buildTileAtMouse();let best=null,bd=9;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const x=tx+dx,y=ty+dy;if(!cleanableAt(x,y))continue;const d=Math.hypot(x-Math.floor(P.x/T),y-Math.floor(P.y/T));if(d<=3.5&&d<bd){bd=d;best=[x,y]}}if(!best)return false;cleanTarget=best;const el=cleanEl();el.style.display='block';updateCleanPos();return true}
function trapoRightClick(){return trapoShowClean()}
function hideClean(){cleanTarget=null;const el=$('cleanBtn');if(el)el.style.display='none'}
/* Lavabo colocable: lava trapos ensangrentados. */
let lavaboMode=false,lavaboSlot=-1,lavaboLatch=false,placedLavabos=[];
function lavaboAt(tx,ty){return placedLavabos.findIndex(l=>l.tx===tx&&l.ty===ty)}
function lavaboOk(tx,ty){const ptx=Math.floor(P.x/T),pty=Math.floor(P.y/T);return Math.hypot(tx-ptx,ty-pty)<=5&&!(tx===ptx&&ty===pty)&&lavaboAt(tx,ty)<0&&torchGroundOk(tx,ty)}
function lavaboTick(){if(st!=='play'||gameMode!=='supervivencia'||inCave){lavaboMode=false;return}if(!lavaboMode)return;const slot=hotbar[lavaboSlot];if(!slot||slot.id!=='lavabo'){lavaboMode=false;return}if(!md){lavaboLatch=false;return}if(lavaboLatch||_mouseOverUI)return;lavaboLatch=true;placeShootLock=true;if(typeof campfireClickPreempt==='function'&&campfireClickPreempt())return;const[tx,ty]=buildTileAtMouse();if(!lavaboOk(tx,ty)){showSign('Colócalo en el suelo',P.x,P.y-44);return}placedLavabos.push({tx,ty});invRemove('lavabo',1);if(invCount('lavabo')<=0)lavaboMode=false;sPickup();P.useT=.3;P.useKind='pick'}
function tryLavaboInteract(chosen){if(st!=='play'||gameMode!=='supervivencia'||inCave||constructMode||moveObj)return false;const ptx=Math.floor(P.x/T),pty=Math.floor(P.y/T);const lv=chosen||placedLavabos.find(l=>Math.max(Math.abs(l.tx-ptx),Math.abs(l.ty-pty))<=1);if(!lv)return false;washTarget=[lv.tx,lv.ty];const el=washEl();el.style.display='block';updateWashState();updateWashPos();return true}

/* Mesa de trabajo básica colocable: ocupa 2 tiles de ancho x 1 de fondo,
   sprite cenital elegido por Stiven (madera clara, martillo, sierra y
   clavos). Junto a ella, E o clic abre su ventana propia de fabricación.
   La mesa NO guarda la partida: guardar sigue siendo solo de la cama. */
let mesaMode=false,mesaSlot=-1,mesaLatch=false,placedWorkbenches=[];
let workbenchWinOpen=false,wbSelRecipe=-1,wbClickGuardUntil=0,_wbOpenTimer=null;
const _mesaImg=(typeof Image!=='undefined')?(()=>{const im=new Image();im.src='data:image/png;base64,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';return im})():null;
function workbenchAt(tx,ty){return placedWorkbenches.findIndex(w=>w.ty===ty&&(w.tx===tx||w.tx+1===tx))}
function mesaTiles(tx,ty){return [[tx,ty],[tx+1,ty]]}
function mesaOk(tx,ty){if(inCave||gameMode!=='supervivencia')return false;const ptx=Math.floor(P.x/T),pty=Math.floor(P.y/T);if(Math.hypot(tx+.5-ptx,ty-pty)>5)return false;return mesaTiles(tx,ty).every(([x,y])=>!(x===ptx&&y===pty)&&bedTileOk(x,y))}
function mesaTick(){if(st!=='play'||gameMode!=='supervivencia'||inCave){mesaMode=false;return}if(!mesaMode)return;const slot=hotbar[mesaSlot];if(!slot||slot.id!=='mesaTrabajo'){mesaMode=false;return}if(!md){mesaLatch=false;return}if(mesaLatch||_mouseOverUI)return;mesaLatch=true;placeShootLock=true;if(typeof campfireClickPreempt==='function'&&campfireClickPreempt())return;const[tx,ty]=buildTileAtMouse();if(!mesaOk(tx,ty)){showSign('No puedes colocarla ahí',P.x,P.y-44);return}placedWorkbenches.push({tx,ty});wbClickGuardUntil=Date.now()+500;invRemove('mesaTrabajo',1);if(invCount('mesaTrabajo')<=0)mesaMode=false;sPickup();P.useT=.3;P.useKind='pick'}
function drawWorkbenchAt(tx,ty,cx,cy,alpha){const x=Math.round(tx*T-cx),y=Math.round(ty*T-cy);X.save();X.globalAlpha=alpha;X.fillStyle='rgba(0,0,0,.28)';X.beginPath();X.ellipse(x+32,y+29,30,5,0,0,6.3);X.fill();if(alpha>=1&&st==='play'&&typeof hoverRing==='function'&&((typeof mx!=='undefined'&&mx>=x&&mx<x+64&&my>=y-13&&my<y+32)||(typeof nearPlayer==='function'&&nearPlayer(tx*T+32,ty*T+16,2.6*T))))hoverRing(x+32,y+29,34,8);if(_mesaImg&&_mesaImg.complete&&_mesaImg.naturalWidth){X.imageSmoothingEnabled=false;X.drawImage(_mesaImg,x,y-13,64,45)}else{X.fillStyle='#e8cf9e';X.fillRect(x+2,y-8,60,34);X.fillStyle='#c49a5a';X.fillRect(x+2,y+20,60,6);X.fillStyle='#5a5a62';X.fillRect(x+12,y+2,14,6);X.fillStyle='#b8b8c0';X.fillRect(x+34,y-4,6,20)}X.restore()}
function nearWorkbench(){const ptx=Math.floor(P.x/T),pty=Math.floor(P.y/T);return placedWorkbenches.some(w=>mesaTiles(w.tx,w.ty).some(([x,y])=>Math.max(Math.abs(x-ptx),Math.abs(y-pty))<=1))}
function tryWorkbenchInteract(chosen){if(st!=='play'||gameMode!=='supervivencia'||inCave||constructMode||moveObj||workbenchWinOpen)return false;if(!chosen&&!nearWorkbench())return false;openWorkbenchWin();return true}
function showWorkbenchReq(r,rowEl){wbSelRecipe=RECIPES.indexOf(r);const list=$('wbList');if(list)list.querySelectorAll('.craft-row').forEach(row=>row.classList.toggle('sel',+row.dataset.recipe===wbSelRecipe));if(rowEl&&typeof showCraftTip==='function')showCraftTip(r,rowEl)}
function renderWorkbench(){const win=$('workbenchWin');if(!win||win.hidden)return;const lvl=$('wbLvl');if(lvl)lvl.textContent=''; /* nivel dormido: sin texto */const list=$('wbList');if(!list)return;list.innerHTML=craftRowsHTML('mesa');bindCraftRows(list,renderWorkbench,showWorkbenchReq);if(typeof hideCraftTip==='function')hideCraftTip()}
function openWorkbenchWin(){if(typeof hideGameTooltips==='function')hideGameTooltips();workbenchWinOpen=true;const win=$('workbenchWin');if(win)win.hidden=true;
 /* Primero el sonido de martillo (0,900 s) y luego la ventana
    (orden de Stiven 2026-12-14), como caja/cofre. */
 playAU('mesaMartillo');P.useT=.45;P.useKind='pick';
 clearTimeout(_wbOpenTimer);
 _wbOpenTimer=setTimeout(()=>{if(!workbenchWinOpen)return;if(win)win.hidden=false;renderWorkbench()},700)}
function closeWorkbenchWin(){clearTimeout(_wbOpenTimer);if(typeof hideCraftTip==='function')hideCraftTip();workbenchWinOpen=false;const win=$('workbenchWin');if(win)win.hidden=true;$('wrap').focus()}
try{$('wbClose').onclick=()=>closeWorkbenchWin()}catch(e){}

/* ---------- HORNO DE PIEDRA (2026-12-13): SOLO fundir minerales.
   No cocina comida (eso será fogata/caldero más adelante).
   Receta: piedra x8 + carbón x2 (temprano, tras las primeras minas).
   Ocupa 2 tiles como la mesa, fantasma verde/rojo, E junto a él abre
   la ventana de fundir. Barras: menas por barra y segundos por barra
   según valor/resistencia del mineral. */
/* Carbón por barra (Stiven 2026-12-14): cobre 4 y luego +1 cada dos
   minerales en el orden del código: hierro 5, plata 5, acero 6,
   oro 6, cristal 7, obsidiana 7. Pasar la mena NO funde sola: hay
   que pulsar el botón «Fundir mineral» (f.smelting) cumpliendo el
   carbón; el carbón se consume al completarse cada barra.
   Segunda ranura de carbón debajo de la mena (Stiven 2026-12-15):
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
 R2(2,2,60,28,'#6e6558');R2(2,2,60,4,'#948a7a');R2(4,8,16,9,'#8a8174');R2(44,8,16,9,'#7a7163');R2(4,20,14,9,'#7a7163');R2(46,20,14,9,'#8a8174');R2(2,28,60,3,'#4a4238');
 R2(48,-14,9,17,'#5d564c');R2(48,-14,9,3,'#8a8174');R2(50,-11,3,12,'#7a7163');
 const lit=f&&f.smelting&&f.input&&SMELT[f.input.id]&&f.input.n>=SMELT[f.input.id].need&&furnaceFuelN(f)>=SMELT[f.input.id].coal;
 R2(22,10,20,20,'#241105');R2(22,10,20,3,'#17100a');
 if(lit){const fl=Math.sin(Date.now()/90+tx)*2;R2(26,18+fl*.3,12,12,'#e8742c');R2(29,21,7,9,'#ff9a3a');R2(31,24,4,6,'#ffd166')}
 else{R2(26,22,12,8,'#3a2a18');R2(28,25,8,3,'#5a3a1a')}
 if(f&&f.input&&SMELT[f.input.id]){const sm=SMELT[f.input.id];const pc=Math.min(1,(f.prog||0)/sm.secs);R2(12,-6,40,5,'rgba(26,13,5,.75)');R2(13,-5,38*pc,3,'#57c84a')}
 X.restore()}
function nearFurnace(){const ptx=Math.floor(P.x/T),pty=Math.floor(P.y/T);return placedFurnaces.find(f=>mesaTiles(f.tx,f.ty).some(([x,y])=>Math.max(Math.abs(x-ptx),Math.abs(y-pty))<=1))||null}
function tryFurnaceInteract(chosen){if(st!=='play'||gameMode!=='supervivencia'||inCave||constructMode||moveObj||furnaceWinOpen)return false;const f=chosen||nearFurnace();if(!f)return false;openFurnaceWin(f);return true}
function furnaceTip(msg){const t=$('furnaceTip');if(!t)return;t.textContent=msg;t.hidden=false;clearTimeout(t._h);t._h=setTimeout(()=>t.hidden=true,2600)}
function renderFurnace(){const win=$('furnaceWin');if(!win||win.hidden||!furnaceCur)return;const f=furnaceCur;
 /* Mini inventario pegado a la derecha (Stiven 2026-12-14): ahí salen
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
    falta (Stiven 2026-12-14). Sin mena no hay texto largo. */
 const req=$('furnaceReq');
 if(req){if(sm){const have=furnaceFuelN(f),miss=Math.max(0,sm.coal-have),missOre=Math.max(0,sm.need-f.input.n);
   req.hidden=false;
   req.innerHTML='<span>Requiere '+hbItem(f.input.id).n+' x'+sm.need+' +</span><canvas width="64" height="40"></canvas><span>Carbón x'+sm.coal+' · en la ranura tienes '+have+(miss?' · <b class="furnace-miss">faltan '+miss+'</b>':'')+(missOre?' · <b class="furnace-miss">faltan '+missOre+' menas</b>':'')+((f.output&&f.output.id!==sm.out)?' · <b class="furnace-miss">salida ocupada</b>':'')+'</span>';
   drawShopIcon(req.querySelector('canvas'),'carbon');
  }else{req.hidden=true;req.innerHTML=''}}
 const info=$('furnaceInfo');if(info){const txt=(sm&&(f.smelting||f.prog>0))?('Fundiendo · '+Math.round(pc*100)+'% · faltan '+Math.max(0,sm.secs-(f.prog||0)).toFixed(1)+' s'):'';info.textContent=txt;info.hidden=!txt}
 const cb=$('furnaceCancel');if(cb)cb.disabled=!f.input&&!f.fuel;
 const sb=$('furnaceSmelt');if(sb){const puede=!!(sm&&!f.smelting&&f.input.n>=sm.need&&furnaceFuelN(f)>=sm.coal&&!(f.output&&f.output.id!==sm.out));
  sb.disabled=!puede;sb.textContent=f.smelting?'Fundiendo…':'Fundir'}}
function furnaceLoad(id){const f=furnaceCur;if(!f)return;furnaceItemTipHide();const sm=SMELT[id];
 if(f.output&&f.output.id!==sm.out){furnaceTip('Debes mover a tu inventario el mineral producido');return}
 if(f.input&&f.input.id!==id){furnaceTip('Ya hay otra mena en el horno');return}
 const n=invCount(id);if(n<=0)return;invRemove(id,n);
 if(f.input)f.input.n+=n;else{f.input={id,n};f.prog=0;f.smelting=false}
 sPickup();renderFurnace();if(typeof renderInventory==='function')renderInventory()}
function furnaceLoadFuel(){const f=furnaceCur;if(!f)return;furnaceItemTipHide();const n=invCount('carbon');if(n<=0)return;invRemove('carbon',n);
 if(f.fuel&&f.fuel.id==='carbon')f.fuel.n+=n;else f.fuel={id:'carbon',n};
 sPickup();renderFurnace();if(typeof renderInventory==='function')renderInventory()}
function furnaceTakeFuel(){const f=furnaceCur;if(!f||!f.fuel)return;furnaceItemTipHide();
 if(f.smelting){furnaceTip('Está fundiendo');return}
 invAdd('carbon',f.fuel.n);f.fuel=null;sPickup();renderFurnace();if(typeof renderInventory==='function')renderInventory()}
function furnaceItemTipShow(id,n,anchor){const t=$('furnaceItemTip');if(!t)return;const it=hbItem(id);
 t.innerHTML='<span class="hb-tip-title"><b>'+it.n+(n>1?' x'+n:'')+'</b></span>'+(it.d?'<span class="hb-tip-desc">'+it.d+'</span>':'')+(it.hands?'<span class="hb-tip-hands">'+it.hands+'</span>':'');
 placeItemTip(t,anchor,t.parentElement)}
function furnaceItemTipHide(){const t=$('furnaceItemTip');if(t)t.hidden=true}
function furnaceSmeltStart(){const f=furnaceCur;if(!f||!f.input)return;const sm=SMELT[f.input.id];if(!sm)return;
 if(f.output&&f.output.id!==sm.out){furnaceTip('Debes mover a tu inventario el mineral producido');sErr();return}
 if(f.input.n<sm.need){furnaceTip('Faltan '+(sm.need-f.input.n)+' menas de '+hbItem(f.input.id).n+' para fundir');sErr();return}
 if(furnaceFuelN(f)<sm.coal){furnaceTip('Necesitas Carbón x'+sm.coal+' en la ranura para fundir '+hbItem(sm.out).n+' (en la ranura tienes '+furnaceFuelN(f)+')');sErr();return}
 f.smelting=true;sPickup();renderFurnace()}
function furnaceTakeOut(){const f=furnaceCur;if(!f||!f.output)return;
 if(!invCanAdd(f.output.id)){furnaceTip('Inventario lleno');return}
 invAdd(f.output.id,f.output.n);itemFeed(f.output.id,f.output.n);f.output=null;sPickup();renderFurnace();if(typeof renderInventory==='function')renderInventory()}
function furnaceCancel(){const f=furnaceCur;if(!f||(!f.input&&!f.fuel))return; /* cancelar devuelve mena y carbón puestos aunque aún no funda */
 if(f.input)invAdd(f.input.id,f.input.n);if(f.fuel)invAdd(f.fuel.id,f.fuel.n);
 f.input=null;f.fuel=null;f.prog=0;f.smelting=false;sPickup();renderFurnace();if(typeof renderInventory==='function')renderInventory()}
function openFurnaceWin(f){if(typeof hideGameTooltips==='function')hideGameTooltips();furnaceCur=f;furnaceWinOpen=true;_furnaceHpSeen=P?P.hp:null;const win=$('furnaceWin');if(win)win.hidden=true;
 /* Primero el sonido de la puerta del horno (1,000 s) y luego la
    ventana (orden de Stiven 2026-12-14), como caja/cofre. */
 playAU('hornoAbrir');P.useT=.45;P.useKind='pick';
 clearTimeout(_furnaceOpenTimer);
 _furnaceOpenTimer=setTimeout(()=>{if(!furnaceWinOpen||furnaceCur!==f)return;if(win)win.hidden=false;renderFurnace()},750)}
function closeFurnaceWin(){clearTimeout(_furnaceOpenTimer);furnaceWinOpen=false;const win=$('furnaceWin');if(win)win.hidden=true;const t=$('furnaceTip');if(t)t.hidden=true;furnaceItemTipHide();$('wrap').focus()}
try{$('furnaceClose').onclick=()=>closeFurnaceWin();$('furnaceSmelt').onclick=()=>furnaceSmeltStart();$('furnaceCancel').onclick=()=>furnaceCancel();$('furnaceFuel').onclick=()=>furnaceTakeFuel();$('furnaceOut').ondblclick=()=>furnaceTakeOut();$('furnaceOut').onclick=()=>furnaceTakeOut()}catch(e){}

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

/* ---------- CAJA Y COFRE COLOCABLES (orden de Stiven 2026-12-13) ----------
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
 /* sprite un poquito mas pequeno (orden de Stiven), anclado a la base */
 X.translate(x+16,y+30);X.scale(.84,.84);X.translate(-(x+16),-(y+30));
 const R=(a,b,w,h,c)=>{X.fillStyle=c;X.fillRect(x+a,y+b,w,h)};
 X.fillStyle='rgba(20,12,6,.35)';X.beginPath();X.ellipse(x+16,y+29,14,4,0,0,6.3);X.fill();
 if(nearPlayer(tx*T+16,ty*T+16)||hoverAt(x+16,y+16,24))hoverRing(x+16,y+28,17,6);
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
    la ventana aparece una vez abierta (orden de Stiven). */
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
   (info.d?'<span class="hb-tip-desc">'+info.d+'</span>':'')+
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
 if(dst&&dst.id===src.id&&hbStackable(src.id)){dst.n+=src.n;srcArr[fromIdx]=null}
 else{srcArr[fromIdx]=dst||null;dstArr[toIdx]=src}
 sPickup();syncInv();renderStorage()}

/* ---------- DIVIDIR pilas (orden de Stiven 2026-12-14) ----------
   Clic derecho en un ítem con 2+ (inventario, caja o cofre) -> botón
   DIVIDIR -> selector simple: cantidad con - / +, atajo MITAD, y
   DIVIDIR confirma. La parte elegida va a la primera ranura vacía del
   MISMO contenedor; sin espacio avisa y no toca nada. */
function hideSplitUI(){_splitCtx=null;const m=$('splitMenu');if(m)m.hidden=true;
 const p=$('splitPop');if(p)p.hidden=true}
/* Doble clic en la ventana de caja/cofre: pasa TODA la pila al otro
   lado (fusiona con la pila igual si es apilable); sin espacio avisa
   y no se pierde nada (orden de Stiven 2026-12-14). */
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
function splitArr(from){return from==='inv'?inv:(storageCur?storageCur.items:null)}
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
 if(storageWinOpen)renderStorage()}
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
 m.style.top=((s.ty*T-camY)/VH*r.height-58-30*(r.height/VH))+'px'}
function storageRightClick(){if(inCave||gameMode!=='supervivencia')return false;
 const[tx,ty]=buildTileAtMouse();const i=storageAt(tx,ty);
 if(i<0)return false;
 if(Math.hypot(tx-Math.floor(P.x/T),ty-Math.floor(P.y/T))>3)return false;
 showStorageMenu(placedStorage[i]);return true}

/* Campo de flujo: BFS desde el jugador sobre tiles caminables (radio 24),
   recalculado cada 0,4 s y compartido por todos los zombis. */
let flowDist=null,flowT=0;
function computeFlow(){flowDist=new Map();const sx=Math.floor(P.x/T),sy=Math.floor(P.y/T),R=24;const q=[sy*MW+sx];flowDist.set(sy*MW+sx,0);for(let i=0;i<q.length;i++){const k=q[i],x=k%MW,y=(k/MW)|0,d=flowDist.get(k)+1;if(x+1<MW&&x+1-sx<=R){const nk=k+1;if(!flowDist.has(nk)&&!sol((x+1)*T+16,y*T+16)){flowDist.set(nk,d);q.push(nk)}}if(x>0&&sx-x+1<=R){const nk=k-1;if(!flowDist.has(nk)&&!sol((x-1)*T+16,y*T+16)){flowDist.set(nk,d);q.push(nk)}}if(y+1<MH&&y+1-sy<=R){const nk=k+MW;if(!flowDist.has(nk)&&!sol(x*T+16,(y+1)*T+16)){flowDist.set(nk,d);q.push(nk)}}if(y>0&&sy-y+1<=R){const nk=k-MW;if(!flowDist.has(nk)&&!sol(x*T+16,(y-1)*T+16)){flowDist.set(nk,d);q.push(nk)}}}}
/* MOVER: segundo icono en objetos colocados (cama, lavabo). Al activarlo
   el objeto se pega al cursor; clic lo coloca y clic derecho lo devuelve. */
let moveObj=null,moveLatch=false;
function cancelMove(){if(!moveObj)return;if(moveObj.kind==='bed')placedBeds.push(moveObj.obj);else if(moveObj.kind==='mesa')placedWorkbenches.push(moveObj.obj);else if(moveObj.kind==='horno')placedFurnaces.push(moveObj.obj);else if(moveObj.kind==='caja'||moveObj.kind==='cofre')placedStorage.push(moveObj.obj);else placedLavabos.push(moveObj.obj);moveObj=null}
// --- MODO CONSTRUIR (la manito) ---
// La palma nunca se ve en cámara: siempre boca abajo, dedos hacia arriba.
// Mano abierta al pasar el cursor sobre un objeto de la base; mano agarrando
// (la misma mano, solo con los deditos encogidos) al hacer clic para moverlo.
const HAND_OPEN_B64='data:image/png;base64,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';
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
   izquierda (orden 2026-12-08): ni esquina superior izquierda ni bajo
   la barra de acceso rápido. */
function updateConstructBtn(){const b=constructBtnEl();if(!b)return;const show=gameMode==='supervivencia'&&!inCave&&st==='play'&&hasHammer()&&!sleepSeq&&!sleepWinOpen;const on=constructMode;if(_constructBtnCache.vis!==show||_constructBtnCache.on!==on){_constructBtnCache.vis=show;_constructBtnCache.on=on;b.style.display=show?'block':'none';b.classList.toggle('on',on);const t=$('constructTxt');if(t)t.style.display=(show&&on)?'block':'none';const fr=$('constructFrame');if(fr)fr.style.display=(show&&on)?'block':'none';const w=$('wrap');if(w){w.classList.toggle('has-construct-btn',show);w.style.cursor=on?'none':''}}if(show)positionConstructBtn()}
function enterConstructMode(){if(gameMode!=='supervivencia'||inCave||!hasHammer())return;if(typeof storageWinOpen!=='undefined'&&storageWinOpen)return;constructMode=true;torchMode=false;bedMode=false;lavaboMode=false;mesaMode=false;hornoMode=false;storageMode=null;trapoMode=false;/* entrar a construccion no cancela muro/puerta/piso en curso */if(typeof grenadeAim!=='undefined')grenadeAim=false;hideDismantle();hideWash();hideClean();sPickup();updateConstructBtn()}
function exitConstructMode(){if(!constructMode)return;constructMode=false;cancelMove();updateConstructBtn()}
function toggleConstructMode(){if(constructMode)exitConstructMode();else enterConstructMode()}
function constructHoverKind(){if(!constructMode||moveObj)return null;const[tx,ty]=buildTileAtMouse();if(Math.hypot(tx-Math.floor(P.x/T),ty-Math.floor(P.y/T))>3)return null;if(bedAt(tx,ty)>=0)return 'bed';if(lavaboAt(tx,ty)>=0)return 'lavabo';if(workbenchAt(tx,ty)>=0)return 'mesa';if(typeof furnaceAt==='function'&&furnaceAt(tx,ty)>=0)return 'horno';if(typeof storageAt==='function'){const si=storageAt(tx,ty);if(si>=0)return placedStorage[si].kind}return null}
function startConstructGrab(kind){const[tx,ty]=buildTileAtMouse();if(kind==='bed'){const bi=bedAt(tx,ty);if(bi<0)return;moveObj={kind:'bed',obj:placedBeds.splice(bi,1)[0]};bedRot=moveObj.obj.rot}else if(kind==='mesa'){const wi2=workbenchAt(tx,ty);if(wi2<0)return;moveObj={kind:'mesa',obj:placedWorkbenches.splice(wi2,1)[0]}}else if(kind==='horno'){const fi=furnaceAt(tx,ty);if(fi<0)return;moveObj={kind:'horno',obj:placedFurnaces.splice(fi,1)[0]}}else if(kind==='caja'||kind==='cofre'){const si=storageAt(tx,ty);if(si<0)return;moveObj={kind:kind,obj:placedStorage.splice(si,1)[0]}}else{const li=lavaboAt(tx,ty);if(li<0)return;moveObj={kind:'lavabo',obj:placedLavabos.splice(li,1)[0]}}constructLatch=true;moveLatch=true;hideDismantle();hideWash();hideClean();sPickup()}
function constructTick(){if(!constructMode)return;if(buildMode||doorMode||floorMode)return;/* colocando: el clic pone el objeto, no agarra muebles ni tira granada */if(inCave||!hasHammer()){exitConstructMode();return}if(st!=='play'||gameMode!=='supervivencia')return;if(moveObj)return;if(!md){constructLatch=false;return}if(constructLatch||_mouseOverUI)return;const kind=constructHoverKind();if(!kind)return;constructLatch=true;startConstructGrab(kind)}
function drawConstructCursor(){if(!constructMode||st!=='play'||gameMode!=='supervivencia'||anyOverlayOpen()||godTpOpen)return;/* con una ventana abierta manda el cursor del sistema (visible por CSS), no la cruz del canvas */if(moveObj){const img=handImg('grab');if(!img.complete||!img.naturalWidth)return;const w=28,h=Math.round(28*img.naturalHeight/img.naturalWidth);X.drawImage(img,mx-w/2,my-h/2,w,h);return}if(constructHoverKind()){const img=handImg('open');if(!img.complete||!img.naturalWidth)return;const w=28,h=Math.round(28*img.naturalHeight/img.naturalWidth);X.drawImage(img,mx-w/2,my-4,w,h);return}X.strokeStyle='#241105';X.lineWidth=3;X.beginPath();X.moveTo(mx-9,my);X.lineTo(mx+9,my);X.moveTo(mx,my-9);X.lineTo(mx,my+9);X.stroke();X.strokeStyle='#efe0bd';X.lineWidth=1.5;X.beginPath();X.moveTo(mx-9,my);X.lineTo(mx+9,my);X.moveTo(mx,my-9);X.lineTo(mx,my+9);X.stroke()}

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
let moveShootLock=0;function moveTick(){if(!moveObj)return;if(!md){moveLatch=false;return}if(moveLatch||_mouseOverUI)return;moveLatch=true;const[tx,ty]=buildTileAtMouse();if(moveObj.kind==='bed'){if(!bedOk(tx,ty)){showSign('No puedes colocarla ahí',P.x,P.y-44);return}placedBeds.push({tx,ty,rot:bedRot});moveShootLock=.35}else if(moveObj.kind==='mesa'){if(!mesaOk(tx,ty)){showSign('No puedes colocarla ahí',P.x,P.y-44);return}placedWorkbenches.push({tx,ty});wbClickGuardUntil=Date.now()+500}else if(moveObj.kind==='horno'){if(!mesaOk(tx,ty)){showSign('No puedes colocarlo ahí',P.x,P.y-44);return}moveObj.obj.tx=tx;moveObj.obj.ty=ty;placedFurnaces.push(moveObj.obj);moveShootLock=.35}else if(moveObj.kind==='caja'||moveObj.kind==='cofre'){if(!storageOk(tx,ty)){showSign('No puedes colocarla ahí',P.x,P.y-44);return}moveObj.obj.tx=tx;moveObj.obj.ty=ty;placedStorage.push(moveObj.obj);moveShootLock=.35}else{if(!lavaboOk(tx,ty)){showSign('Colócalo en el suelo',P.x,P.y-44);return}placedLavabos.push({tx,ty})}if(typeof constructLatch!=='undefined')constructLatch=true;moveObj=null;moveShootLock=.35;sPickup();P.useT=.3;P.useKind='pick'}
/* Icono LAVAR TRAPO al pulsar E junto al lavabo. */
let washTarget=null,washBusy=false;
function washEl(){let el=$('washBtn');if(el)return el;el=document.createElement('div');el.id='washBtn';el.style.cssText='position:absolute;width:44px;height:44px;background:transparent;border:none;display:none;z-index:3;cursor:pointer;pointer-events:auto';const cv=document.createElement('canvas');cv.width=64;cv.height=64;cv.style.cssText='width:100%;height:100%';const c=cv.getContext('2d');const R=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};R(4,26,56,30,'#e8e4da');R(4,26,56,6,'#f7f4ec');R(4,50,56,6,'#c9c4b8');R(14,36,12,6,'#a01830');R(38,40,12,6,'#8a1020');R(16,4,6,12,'#7ac8e8');R(29,2,6,14,'#7ac8e8');R(42,4,6,12,'#7ac8e8');el.appendChild(cv);const tip=document.createElement('span');tip.textContent='LAVAR TRAPOS';tip.style.cssText='position:absolute;left:50%;top:-26px;transform:translateX(-50%);background:#efe0bd;color:#6b4423;border:2px solid #6b4423;font:700 11px Oswald,sans-serif;padding:2px 8px;border-radius:4px;display:none;white-space:nowrap';el.appendChild(tip);el.onmouseover=()=>{tip.style.display='block'};el.onmouseout=()=>{tip.style.display='none'};el.onclick=()=>{let n=0;for(const s of inv)if(s&&s.id==='trapo_sucio'){s.id='trapo';s.u=3;n++}for(const s of hotbar)if(s&&s.id==='trapo_sucio'){s.id='trapo';s.u=3;n++}if(!n||washBusy)return;washBusy=true;playAU('limpiarSangre');toast(n>1?'TRAPOS LAVADOS':'TRAPO LAVADO');syncInv();updateWashState();const dur=(AU.limpiarSangre&&AU.limpiarSangre[0]&&AU.limpiarSangre[0].duration)||8;setTimeout(()=>{washBusy=false},dur*1000)};$('wrap').appendChild(el);return el}
function updateWashState(){const el=$('washBtn');if(!el)return;const active=invHas('trapo_sucio');const cv=el.querySelector('canvas');if(cv){cv.style.opacity=active?'1':'.4';cv.style.filter=active?'':'grayscale(1)'}el.style.opacity='1';el.style.zIndex='6';el.style.cursor=active?'pointer':'default'}
function updateWashPos(){if(!washTarget)return;const el=$('washBtn');if(!el)return;const wr=$('wrap').getBoundingClientRect();el.style.left=((washTarget[0]*T+16-camX)/VW*wr.width-22)+'px';el.style.top=((washTarget[1]*T-camY)/VH*wr.height-50)+'px'}
function hideWash(){washTarget=null;const el=$('washBtn');if(el)el.style.display='none'}
/* Clic derecho con antorchas (orden final de Stiven 2026-12-11,
   directo, sin icono ni fantasma): hit-test EXACTO por tile.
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
function bedTileOk(tx,ty){const t=M[ty]&&M[ty][tx];if(t===undefined)return false;if(_playerOnTile(tx,ty))return false;if([19,37,38,39,40,43].includes(t))return false;if(typeof waterPx==='function'&&waterPx(tx*T+16,ty*T+16))return false;if(bedAt(tx,ty)>=0||torchAt(tx,ty)>=0||lavaboAt(tx,ty)>=0||workbenchAt(tx,ty)>=0||(typeof furnaceAt==='function'&&furnaceAt(tx,ty)>=0)||(typeof storageAt==='function'&&storageAt(tx,ty)>=0))return false;return (WALK_T.includes(t)&&![80,88,89].includes(t))||(typeof floorAt==='function'&&floorAt(tx,ty)>0)}
function bedOk(tx,ty){if(inCave||gameMode!=='supervivencia')return false;const ptx=Math.floor(P.x/T),pty=Math.floor(P.y/T);if(Math.hypot(tx-ptx,ty-pty)>5)return false;return bedTiles(tx,ty,bedRot).every(([x,y])=>!(x===ptx&&y===pty)&&bedTileOk(x,y))}
function bedTick(){if(st!=='play'||gameMode!=='supervivencia'){bedMode=false;return}if(!bedMode)return;const slot=hotbar[bedSlot];if(!slot||slot.id!=='cama'){bedMode=false;return}if(!md){bedLatch=false;return}if(bedLatch||_mouseOverUI)return;bedLatch=true;placeShootLock=true;if(typeof campfireClickPreempt==='function'&&campfireClickPreempt())return;const[tx,ty]=buildTileAtMouse();if(!bedOk(tx,ty)){showSign('No puedes colocarla ahí',P.x,P.y-44);return}placedBeds.push({tx,ty,rot:bedRot});invRemove('cama',1);if(invCount('cama')<=0)bedMode=false;sPickup();P.useT=.3;P.useKind='pick'}
/* ---------- Dormir en la cama ---------- */
let sleepWinOpen=false,sleepHours=8,sleepBed=null,sleepSeq=null,sleepReadyAt=-1,sleepLatch=false,sleepMute=false;
/* ¿Hay algún menú o ventana encima del juego? Antes se preguntaba al DOM
   5 veces por fotograma (querySelector('.ov:not([hidden])')). Todos los
   paneles .ov van ligados a st!=='play' (menú, pausa, tienda, etc.) salvo
   la ventana de dormir, que tiene su propio booleano (sleepWinOpen). */
function anyOverlayOpen(){return st!=='play'||invOpen||(typeof bigMapOpen!=='undefined'&&bigMapOpen)||sleepWinOpen||paintWinOpen||floorPaintWinOpen||workbenchWinOpen||(typeof furnaceWinOpen!=='undefined'&&furnaceWinOpen)||(typeof storageWinOpen!=='undefined'&&storageWinOpen)||(typeof miniInv!=='undefined'&&!!miniInv)||(typeof safeLockOpen!=='undefined'&&safeLockOpen)}
function sleepTotalMin(){return (survDay||1)*1440+gameMin}
function sleepEnemiesNear(){return Z.some(z=>!z.dead&&Math.hypot(z.x-P.x,z.y-P.y)<=7*T)}
function drawSleepBedCv(){const cv=$('sleepBedCv');if(!cv)return;const c=cv.getContext('2d');c.imageSmoothingEnabled=false;c.clearRect(0,0,128,256);const R=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};R(10,10,108,236,'#6b4423');R(18,18,92,220,'#efe0bd');R(26,24,76,52,'#fff8e8');R(26,72,76,8,'#d9c9a0');R(18,92,92,146,'#8a4a3a');R(18,92,92,10,'#a05a48');R(58,92,6,146,'#7a3f32');R(10,10,108,8,'#8a5f30');R(10,238,108,8,'#8a5f30')}
function openSleepWin(){sleepWinOpen=true;sleepHours=8;$('sleepHoursTxt').textContent=sleepHours+(sleepHours===1?' HORA':' HORAS');drawSleepBedCv();$('sleepWin').hidden=false}
function closeSleepWin(){sleepWinOpen=false;$('sleepWin').hidden=true}
function sleepSetHours(h){sleepHours=Math.max(1,Math.min(10,h));$('sleepHoursTxt').textContent=sleepHours+(sleepHours===1?' HORA':' HORAS')}
function bedSideTile(b){const tiles=bedTiles(b.tx,b.ty,b.rot);let best=null,bd=1e9;for(const[tx,ty]of tiles)for(const[dx,dy]of[[0,-1],[0,1],[-1,0],[1,0]]){const x=tx+dx,y=ty+dy;if(bedAt(x,y)>=0)continue;const t=M[y]&&M[y][x];if(!(WALK_T.includes(t)||floorAt(x,y)>0))continue;const d=Math.hypot(x*T+16-P.x,y*T+16-P.y);if(d<bd){bd=d;best=[x,y]}}return best||[b.tx,b.ty]}
function startSleep(){closeSleepWin();const side=bedSideTile(sleepBed);sleepSeq={phase:'walk',t:0,bed:sleepBed,hours:sleepHours,side,applied:false};hideDismantle()}
function sleepApply(){if(sleepSeq.applied)return;sleepSeq.applied=true;gameMin+=sleepSeq.hours*60;let crossed=false;while(gameMin>=1440){gameMin-=1440;survDay++;crossed=true}P.hp=Math.min(100,P.hp+50);sleepMute=true;if(typeof setRainSound==='function')setRainSound();if(typeof setCaveAmbience==='function')setCaveAmbience();if(crossed)sleepSeq.crossed=true}
function sleepTick(dt){const s=sleepSeq;if(!s)return;s.t+=dt;const fade=$('sleepFade');
 if(s.phase==='walk'){const tx=s.side[0]*T+16,ty=s.side[1]*T+16;const dx=tx-P.x,dy=ty-P.y,d=Math.hypot(dx,dy);if(d<5||s.t>4){P.x=tx;P.y=ty;const tiles=bedTiles(s.bed.tx,s.bed.ty,s.bed.rot);P.x=(tiles[0][0]+tiles[1][0])/2*T+16;P.y=(tiles[0][1]+tiles[1][1])/2*T+16;s.phase='lie';s.t=0}else{mv(P,dx/d*105*dt,0);mv(P,0,dy/d*105*dt);P.ph+=dt*9;P.dir=Math.abs(dx)>Math.abs(dy)?(dx>0?1:3):(dy>0?2:0);P.mvx=dx/d;P.mvy=dy/d}return}
 if(s.phase==='lie'){if(s.t>=2){document.body.classList.add('sleeping');s.phase='fadeOut';s.t=0}return}
 if(s.phase==='fadeOut'){fade.style.opacity=String(Math.min(1,s.t/1));if(s.t>=1){fade.style.opacity='1';sleepApply();s.phase='black';s.t=0}return}
 if(s.phase==='black'){fade.style.opacity='1';if(s.t>=2){s.phase='fadeIn';s.t=0}return}
 if(s.phase==='fadeIn'){if(s.t===dt){sleepMute=false;if(typeof setRainSound==='function')setRainSound()}fade.style.opacity=String(Math.max(0,1-s.t/1));if(s.t>=1){fade.style.opacity='0';document.body.classList.remove('sleeping');s.phase='wake';s.t=0}return}
 if(s.phase==='wake'){if(s.t>=2){P.x=s.side[0]*T+16;P.y=s.side[1]*T+16;sleepReadyAt=sleepTotalMin()+120;sleepSeq=null;if(s.crossed)toast('DÍA '+survDay)}return}}
function sleepEyesOpen(){if(!sleepSeq)return true;if(sleepSeq.phase==='lie')return sleepSeq.t<2;if(sleepSeq.phase==='wake')return sleepSeq.t>=1;return false}
function tryBedInteract(chosen){if(st!=='play'||gameMode!=='supervivencia'||inCave||sleepSeq||sleepWinOpen||constructMode||moveObj)return false;let best=chosen?placedBeds.indexOf(chosen):-1,bd=chosen?0:1e9;if(!chosen)placedBeds.forEach((b,i)=>{for(const[tx,ty]of bedTiles(b.tx,b.ty,b.rot)){const d=Math.hypot(tx*T+16-P.x,ty*T+16-P.y);if(d<bd){bd=d;best=i}}});if(best<0||bd>2.4*T)return false;if(sleepTotalMin()<sleepReadyAt){showSign('YA ESTÁS DESCANSADO, SI DESEAS VOLVER A DORMIR ESPERA UN PAR DE HORAS',P.x,P.y-44);return true}if(sleepEnemiesNear()){showSign('Hay enemigos cerca, no puedes dormir',P.x,P.y-44);return true}sleepBed=placedBeds[best];openSleepWin();return true}
try{$('sleepClose').onclick=()=>closeSleepWin();$('sleepBtn').onclick=()=>startSleep();$('sleepUp').onclick=()=>sleepSetHours(sleepHours+1);$('sleepDown').onclick=()=>sleepSetHours(sleepHours-1);$('sleepWin').addEventListener('wheel',e=>{e.preventDefault();sleepSetHours(sleepHours+(e.deltaY<0?1:-1))},{passive:false})}catch(e){}
let torchPickLatch=false;function buildTick(){torchTick();bedTick();lavaboTick();mesaTick();hornoTick();storageTick();furnaceProdTick();if(typeof fogataTick==='function')fogataTick();if(typeof banderaTick==='function')banderaTick();moveTick();constructTick();updateConstructBtn();
 /* Reparar: en modo construir, junto a un muro derribado (91) aparece
    el cartel de reparación con el coste de su material. */
 if(typeof constructMode!=='undefined'&&constructMode&&st==='play'&&!inCave&&!repairAnim){let _found=null;const _px=Math.floor(P.x/T),_py=Math.floor(P.y/T);
  for(let dy=-2;dy<=2&&!_found;dy++)for(let dx=-2;dx<=2;dx++){const cx=_px+dx,cy=_py+dy;if(M[cy]&&M[cy][cx]===91&&isWallHole(cx,cy)){_found=[cx,cy];break}}
  if(_found){if(!repairTarget||repairTarget[0]!==_found[0]||repairTarget[1]!==_found[1])showRepairSign(_found[0],_found[1])}
  else if(repairTarget)hideRepairSign()}{const menuAbierto=st!=='play'||invOpen||anyOverlayOpen();const ptx=Math.floor(P.x/T),pty=Math.floor(P.y/T);if(menuAbierto||(dismantleTarget&&dismantleFrom&&Math.max(Math.abs(ptx-dismantleFrom[0]),Math.abs(pty-dismantleFrom[1]))>1)){hideDismantle()}}if(washTarget){const menuAbierto=st!=='play'||invOpen||anyOverlayOpen();if(menuAbierto||lavaboAt(washTarget[0],washTarget[1])<0||Math.max(Math.abs(washTarget[0]-Math.floor(P.x/T)),Math.abs(washTarget[1]-Math.floor(P.y/T)))>2)hideWash();else updateWashPos()}if(trapoMode&&md&&!cleanBusy&&!_mouseOverUI)trapoShowClean();if(cleanTarget){const[tx,ty]=cleanTarget;const menuAbierto=st!=='play'||invOpen||anyOverlayOpen();if(menuAbierto||!trapoMode||Math.hypot(tx-Math.floor(P.x/T),ty-Math.floor(P.y/T))>3.5)hideClean();else updateCleanPos()}if(st==='play'&&gameMode==='supervivencia'&&!inCave&&!torchMode){if(md&&!torchPickLatch&&!_mouseOverUI){torchPickLatch=true;const[tx,ty]=buildTileAtMouse();const i=torchAt(tx,ty);if(i>=0&&placedTorches[i].lit===false&&Math.hypot(tx-Math.floor(P.x/T),ty-Math.floor(P.y/T))<=3){if(invAdd('antorcha',1)){if(placedTorches[i].lit!==false)P.torchLit=1;placedTorches.splice(i,1);sPickup()}else showSign('Inventario lleno',P.x,P.y-44)}}else if(!md)torchPickLatch=false}/* Ninguna ventana de objeto colocado se abre con clic izquierdo: solo E (orden 2026-12-08) */if(inCave){buildMode=false;doorMode=false;floorMode=null;buildLatch=false;if(typeof hideDismantle==='function')hideDismantle();return}floorTick();if(dismantleTarget){const[dx,dy]=dismantleTarget;const ptx=Math.floor(P.x/T),pty=Math.floor(P.y/T);const menuAbierto=st!=='play'||invOpen||anyOverlayOpen();const _hammerWall=dismantleKind==='wall'&&hammerEquipped()&&Math.max(Math.abs(dx-ptx),Math.abs(dy-pty))<=2;const _ddx=(dismantleKind==='mesa'||dismantleKind==='horno')?Math.min(Math.abs(dx-ptx),Math.abs(dx+1-ptx)):Math.abs(dx-ptx); /* mesa/horno: distancia al tile mas cercano de los dos */if(menuAbierto||(!constructMode&&!_hammerWall&&dismantleKind!=='horno'&&dismantleKind!=='mesa')||Math.max(_ddx,Math.abs(dy-pty))>2||(!_hammerWall&&dismantleFrom&&(dismantleFrom[0]!==ptx||dismantleFrom[1]!==pty)))hideDismantle()}repairTick();wallRepairTick();updateRotateHint();doorTick();if(repairSignT>0){if(repairTarget&&!repairNear(repairTarget[0],repairTarget[1]))hideRepairSign();repairSignT-=1/60;repairSignAge+=1/60;const el=$('repairSign');if(el&&!el.hidden)el.style.opacity=String(Math.min(repairSignAge/.3,repairSignT/.5,1));if(repairSignT<=0)hideRepairSign()}if(buildMsgT>0){buildMsgT=Math.max(0,buildMsgT-1/60);buildMsgAge+=1/60}if(gameMode!=='supervivencia'){buildMode=false;return}if(!buildMode||st!=='play'){buildLatch=false;return}/* ya no hace falta martillo equipado en mano */
 const down=md&&dev==='kb';if(!down){buildLatch=false;wallLast='';return}const[tx,ty]=buildTileAtMouse();const _wk=tx+','+ty;if(buildLatch&&wallLast===_wk)return;buildLatch=true;wallLast=_wk;const n=invCount(buildItem);
 if(n<1){setBuildMsg('NECESITAS UN MURO');return}
 const _ptx=Math.floor(P.x/T),_pty=Math.floor(P.y/T);if(Math.hypot(tx-_ptx,ty-_pty)>5){setBuildMsg('DEBES CONSTRUIR CERCA O EN UN TERRENO SIN OBSTÁCULOS');return}
 if(!tileBuildable(tx,ty)&&!_gapTile(tx,ty)&&!_wideOk(tx,ty)&&!_profileOk(tx,ty)&&!_wallReplaceOk(tx,ty)){setBuildMsg('DEBES CONSTRUIR CERCA O EN UN TERRENO SIN OBSTÁCULOS');return}
 const _wasWall=M[ty][tx]===90;const _bm=WALL_ITEM_MAT[buildItem]||'madera';
 /* Reemplazar un muro del mismo material solo cambia la rotación (como
    antes, sin gastar ítem ni resetear vida si ya está en esa rotación);
    reemplazar por otro material sí consume el ítem nuevo. */
 if(_wasWall&&wallMatAt(tx,ty)===_bm&&wallRot[tx+','+ty]===buildRot)return;
 const _sameMat=_wasWall&&wallMatAt(tx,ty)===_bm;
 M[ty][tx]=90;wallMat[tx+','+ty]=_bm;
 if(!_sameMat){wallMax[tx+','+ty]=_bm==='madera'?Math.round(90+Math.random()*70):WALL_MAT[_bm].hp;wallHp[tx+','+ty]=wallMax[tx+','+ty]}
 wallRot[tx+','+ty]=buildRot;delete wallOff[tx+','+ty];paintTile(tx,ty);paintTile(tx-1,ty);paintTile(tx+1,ty);paintTile(tx,ty-1);paintTile(tx,ty+1);if(!_sameMat)invRemove(buildItem,1);wallHitSound(_bm,false);sPickup();P.useT=.3;P.useKind='pick';if(invCount(buildItem)<=0)buildMode=false}

let repairTarget=null;
let _mouseOverUI=false;try{document.addEventListener('mousemove',e=>{try{_mouseOverUI=!!(e.target&&e.target.closest&&e.target.closest('#hotbar,.hud,#itemFeed,#repairSign,#rotateHint,button,.ov'))}catch(err){}})}catch(e){}
function hideRotateHint(){const el=$('rotateHint');if(el)el.hidden=true}
function hideGameTooltips(){hideRotateHint();['hbTip','godTip','godBarTip','craftTip','invTip','chestTip'].forEach(id=>{const el=$(id);if(el)el.hidden=true});if(typeof hideDismantle==='function')hideDismantle();if(typeof hideRepairSign==='function')hideRepairSign()}
function updateRotateHint(){const el=$('rotateHint');if(!el)return;if((!buildMode&&!floorMode)||st!=='play'||invOpen||_mouseOverUI||anyOverlayOpen()){el.hidden=true;return}el.style.left=Math.min(innerWidth-220,(mx+18)/VW*innerWidth)+'px';el.style.top=Math.max(4,(my-46)/VH*innerHeight)+'px';el.hidden=false}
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
 if(_playerOnTile(tx,ty))return false;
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
function repairTick(){if(!repairAnim)return;repairAnim.t-=1/60;repairAnim.hit-=1/60;P.useT=Math.max(0,repairAnim.t);P.useKind='repair';if(repairAnim.hit<=0){repairAnim.hit=.8;wallHitSound(wallMatAt(repairAnim.tx,repairAnim.ty),false)}if(repairAnim.t>0)return;const tx=repairAnim.tx,ty=repairAnim.ty;repairAnim=null;P.useT=0;if(!isWallHole(tx,ty))return;const _rm=wallMatAt(tx,ty),_ri=WALL_MAT[_rm];if(invCount(_ri.repair)<_ri.repairN){showSign('Te falta material para reparar',P.x,P.y-44);return}invRemove(_ri.repair,_ri.repairN);M[ty][tx]=(M[ty][tx]===91&&wallFallenKind[tx+','+ty]==='puerta')?92:90;delete wallFallenKind[tx+','+ty];if(typeof wallAsh!=='undefined')delete wallAsh[tx+','+ty];wallMat[tx+','+ty]=_rm;wallRot[tx+','+ty]=((M[ty][tx-1]===90&&!wallRot[(tx-1)+','+ty])||(M[ty][tx+1]===90&&!wallRot[(tx+1)+','+ty]))?0:(((M[ty-1]&&M[ty-1][tx]===90&&wallRot[tx+','+(ty-1)])||(M[ty+1]&&M[ty+1][tx]===90&&wallRot[tx+','+(ty+1)]))?1:0);wallMax[tx+','+ty]=_rm==='madera'?Math.round(90+Math.random()*70):_ri.hp;wallHp[tx+','+ty]=wallMax[tx+','+ty];paintTile(tx,ty);paintTile(tx-1,ty);paintTile(tx+1,ty);paintTile(tx,ty-1);paintTile(tx,ty+1);playAU('hitWood');renderHotbar()}
try{$('repairSign').onclick=()=>{if(!repairTarget||repairAnim)return;if(!repairNear(repairTarget[0],repairTarget[1])){hideRepairSign();return}const _rm2=wallMatAt(repairTarget[0],repairTarget[1]),_ri2=WALL_MAT[_rm2];if(invCount(_ri2.repair)<_ri2.repairN){showSign('Necesitas '+_ri2.repairN+' x '+hbItem(_ri2.repair).n+' para reparar',P.x,P.y-44);hideRepairSign();return}const hi=hotbar.findIndex(s=>s&&s.id==='martillo');if(hi>=0){activeHand=hi;sel=hi;renderHotbar()}repairAnim={tx:repairTarget[0],ty:repairTarget[1],t:6,hit:0};hideRepairSign()}}catch(e){}

function drawBedAt(tx,ty,rot,cx,cy,alpha){const x=Math.round(tx*T-cx),y=Math.round(ty*T-cy);const w=rot?32:64,h=rot?64:32;X.save();X.globalAlpha=alpha;X.fillStyle='#6b4423';X.fillRect(x+2,y+2,w-4,h-4);X.fillStyle='#efe0bd';X.fillRect(x+5,y+5,w-10,h-10);X.fillStyle='#8a4a3a';if(rot)X.fillRect(x+5,y+24,w-10,h-29);else X.fillRect(x+24,y+5,w-29,h-10);X.fillStyle='#fff8e8';if(rot)X.fillRect(x+7,y+6,w-14,12);else X.fillRect(x+6,y+7,12,h-14);X.fillStyle='#d9c9a0';if(rot)X.fillRect(x+7,y+16,w-14,2);else X.fillRect(x+16,y+7,2,h-14);X.restore()}
function drawBuildGhost(){if(st!=='play'||inCave)return;if(typeof moveObj!=='undefined'&&moveObj){const[tx,ty]=buildTileAtMouse();if(moveObj.kind==='bed'){const ok=bedOk(tx,ty);for(const[bx,by]of bedTiles(tx,ty,bedRot)){X.fillStyle=ok?'rgba(60,220,90,.45)':'rgba(230,50,50,.45)';X.fillRect(bx*T-camX,by*T-camY,32,32)}drawBedAt(tx,ty,bedRot,camX,camY,.85)}else if(moveObj.kind==='mesa'){const ok=mesaOk(tx,ty);for(const[bx,by]of mesaTiles(tx,ty)){X.fillStyle=ok?'rgba(60,220,90,.45)':'rgba(230,50,50,.45)';X.fillRect(bx*T-camX,by*T-camY,32,32)}drawWorkbenchAt(tx,ty,camX,camY,.85)}else if(moveObj.kind==='horno'){const ok=mesaOk(tx,ty);for(const[bx,by]of mesaTiles(tx,ty)){X.fillStyle=ok?'rgba(60,220,90,.45)':'rgba(230,50,50,.45)';X.fillRect(bx*T-camX,by*T-camY,32,32)}drawFurnaceAt(tx,ty,camX,camY,.85,null)}else if(moveObj.kind==='caja'||moveObj.kind==='cofre'){const ok=storageOk(tx,ty);X.fillStyle=ok?'rgba(60,220,90,.45)':'rgba(230,50,50,.45)';X.fillRect(tx*T-camX,ty*T-camY,32,32);drawStorageAt(tx,ty,camX,camY,.85,moveObj.obj)}else{const ok=lavaboOk(tx,ty);X.fillStyle=ok?'rgba(60,220,90,.45)':'rgba(230,50,50,.45)';X.fillRect(tx*T-camX,ty*T-camY,32,32);X.fillStyle='#f2efe8';X.fillRect(tx*T-camX+5,ty*T-camY+13,22,8)}return}if(typeof lavaboMode!=='undefined'&&lavaboMode){const[tx,ty]=buildTileAtMouse();const ok=lavaboOk(tx,ty);X.fillStyle=ok?'rgba(60,220,90,.45)':'rgba(230,50,50,.45)';X.fillRect(tx*T-camX,ty*T-camY,32,32);X.strokeStyle=ok?'#3cdc5a':'#e63232';X.lineWidth=2;X.strokeRect(tx*T-camX+1,ty*T-camY+1,30,30);X.fillStyle='#f2efe8';X.fillRect(tx*T-camX+5,ty*T-camY+13,22,8);X.fillStyle='#b8b4aa';X.fillRect(tx*T-camX+14,ty*T-camY+6,3,7);return}
 if(typeof mesaMode!=='undefined'&&mesaMode){const[tx,ty]=buildTileAtMouse();const ok=mesaOk(tx,ty);for(const[bx,by]of mesaTiles(tx,ty)){const x=bx*T-camX,y=by*T-camY;X.save();X.globalAlpha=.45;X.fillStyle=ok?'#2f7a3a':'#c8283c';X.fillRect(x,y,T,T);X.restore();X.strokeStyle=ok?'#7ae08a':'#ff6a6a';X.lineWidth=2;X.strokeRect(x+1,y+1,T-2,T-2)}drawWorkbenchAt(tx,ty,camX,camY,.85);return}
 if(typeof hornoMode!=='undefined'&&hornoMode){const[tx,ty]=buildTileAtMouse();const ok=mesaOk(tx,ty);for(const[bx,by]of mesaTiles(tx,ty)){const x=bx*T-camX,y=by*T-camY;X.save();X.globalAlpha=.45;X.fillStyle=ok?'#2f7a3a':'#c8283c';X.fillRect(x,y,T,T);X.restore();X.strokeStyle=ok?'#7ae08a':'#ff6a6a';X.lineWidth=2;X.strokeRect(x+1,y+1,T-2,T-2)}drawFurnaceAt(tx,ty,camX,camY,.85,null);return}
 if(typeof storageMode!=='undefined'&&storageMode){const[tx,ty]=buildTileAtMouse();const ok=storageOk(tx,ty);const x=tx*T-camX,y=ty*T-camY;X.save();X.globalAlpha=.45;X.fillStyle=ok?'#2f7a3a':'#c8283c';X.fillRect(x,y,T,T);X.restore();X.strokeStyle=ok?'#7ae08a':'#ff6a6a';X.lineWidth=2;X.strokeRect(x+1,y+1,T-2,T-2);drawStorageAt(tx,ty,camX,camY,.85,{kind:storageMode,color:0,items:[]});return}
 if(typeof fogataMode!=='undefined'&&fogataMode){if(typeof campfireReadyAtMouse==='function'&&campfireReadyAtMouse())return; /* sobre el icono de encender no va fantasma */const[tx,ty]=buildTileAtMouse();const ok=fogataOk(tx,ty);const x=tx*T-camX,y=ty*T-camY;X.save();X.globalAlpha=.45;X.fillStyle=ok?'#2f7a3a':'#c8283c';X.fillRect(x,y,T,T);X.restore();X.strokeStyle=ok?'#7ae08a':'#ff6a6a';X.lineWidth=2;X.strokeRect(x+1,y+1,T-2,T-2);if(typeof drawCampfireAt==='function')drawCampfireAt(x+16,y+20,{logs:0,lit:false},.85);return}
 if(typeof banderaMode!=='undefined'&&banderaMode){const[tx,ty]=buildTileAtMouse();const ok=banderaOk(tx,ty);const x=tx*T-camX,y=ty*T-camY;X.save();X.globalAlpha=.45;X.fillStyle=ok?'#2f7a3a':'#c8283c';X.fillRect(x,y,T,T);X.restore();X.strokeStyle=ok?'#7ae08a':'#ff6a6a';X.lineWidth=2;X.strokeRect(x+1,y+1,T-2,T-2);if(typeof drawFlagAt==='function')drawFlagAt(x+16,y+26,0,.9);return}
 if(bedMode){const[tx,ty]=buildTileAtMouse();const ok=bedOk(tx,ty);for(const[bx,by]of bedTiles(tx,ty,bedRot)){const x=bx*T-camX,y=by*T-camY;X.save();X.globalAlpha=.45;X.fillStyle=ok?'#2f7a3a':'#c8283c';X.fillRect(x,y,T,T);X.restore();X.strokeStyle=ok?'#7ae08a':'#ff6a6a';X.lineWidth=2;X.strokeRect(x+1,y+1,T-2,T-2)}drawBedAt(tx,ty,bedRot,camX,camY,.85);return}
 if(floorMode){const[tx,ty]=buildTileAtMouse();const x=tx*T-camX,y=ty*T-camY;const ok=floorOk(tx,ty);const vr=FLOOR_RECTS[floorRot]||FLOOR_RECTS[0];X.save();X.globalAlpha=.35;X.strokeStyle='#fff3d0';X.lineWidth=1;X.strokeRect(x+1,y+1,T-2,T-2);X.globalAlpha=.55;X.fillStyle=ok?'#2f7a3a':'#c8283c';X.fillRect(x+vr[0],y+vr[1],vr[2],vr[3]);X.globalAlpha=.9;X.strokeStyle=ok?'#3cc850':'#dc3228';X.lineWidth=2;X.strokeRect(x+vr[0]+1,y+vr[1]+1,vr[2]-2,vr[3]-2);X.restore();return}
 if(doorMode){const[tx,ty]=buildTileAtMouse();const x=tx*T-camX,y=ty*T-camY;const ok=invCount(doorItem)>0&&_doorOk(tx,ty);X.save();X.globalAlpha=.75;X.fillStyle=ok?'rgba(60,200,80,.45)':'rgba(220,50,40,.45)';X.fillRect(x,y,T,T);X.strokeStyle=ok?'#3cc850':'#dc3228';X.lineWidth=2;X.strokeRect(x+1,y+1,T-2,T-2);X.globalAlpha=.95;{const _k=tx+','+ty,_ot=M[ty][tx],_om=wallMat[_k],_or=wallRot[_k],_oh=wallHp[_k];M[ty][tx]=92;wallMat[_k]=DOOR_ITEM_MAT[doorItem]||'madera';delete wallRot[_k];delete wallHp[_k];drawWallFront(tx,ty);M[ty][tx]=_ot;if(_om===undefined)delete wallMat[_k];else wallMat[_k]=_om;if(_or===undefined)delete wallRot[_k];else wallRot[_k]=_or;if(_oh===undefined)delete wallHp[_k];else wallHp[_k]=_oh}X.restore();return}
 if(!buildMode)return;
 const[tx,ty]=buildTileAtMouse();const x=tx*T-camX,y=ty*T-camY;const ok=invCount(buildItem)>=1&&(tileBuildable(tx,ty)||_gapTile(tx,ty)||_wideOk(tx,ty)||_profileOk(tx,ty)||_wallReplaceOk(tx,ty));X.save();X.globalAlpha=.75;X.fillStyle=ok?'rgba(60,200,80,.45)':'rgba(220,50,40,.45)';X.fillRect(x,y,T,T);X.strokeStyle=ok?'#3cc850':'#dc3228';X.lineWidth=2;X.strokeRect(x+1,y+1,T-2,T-2);X.globalAlpha=.95;{const _k=tx+','+ty,_ot=M[ty][tx],_om=wallMat[_k],_or=wallRot[_k],_oh=wallHp[_k];M[ty][tx]=90;wallMat[_k]=WALL_ITEM_MAT[buildItem]||'madera';wallRot[_k]=buildRot;delete wallHp[_k];drawWallFront(tx,ty);M[ty][tx]=_ot;if(_om===undefined)delete wallMat[_k];else wallMat[_k]=_om;if(_or===undefined)delete wallRot[_k];else wallRot[_k]=_or;if(_oh===undefined)delete wallHp[_k];else wallHp[_k]=_oh}X.restore();
 if(buildMsgT>0){X.save();X.globalAlpha=Math.max(0,Math.min(1,buildMsgAge/.3,buildMsgT/.4));X.font='8px "Press Start 2P",monospace';let tw=X.measureText(buildMsg).width;if(tw+16>VW-8){X.font='7px "Press Start 2P",monospace';tw=X.measureText(buildMsg).width}const pw=tw+16,ph=20;let bx2=Math.min(buildMsgX+14,VW-pw-4),by2=Math.max(4,buildMsgY-28);X.fillStyle='#241105';X.fillRect(bx2,by2,pw,ph);X.strokeStyle='#b8862b';X.lineWidth=2;X.strokeRect(bx2+1,by2+1,pw-2,ph-2);X.fillStyle='#fff3d0';X.textAlign='left';X.fillText(buildMsg,bx2+8,by2+14);X.restore()}}
/* Grietas del muro dañado: se dibujan con el frente del muro, en su
   orden de profundidad (Y), para que queden sobre el muro pero debajo
   del personaje y los zombis cuando están delante (antes iban al final
   del render y tapaban al personaje). */
function drawWallCracks(tx,ty){const k=tx+','+ty,hp=wallHp[k];if(hp===undefined)return;const mx=wallMax[k]||WALL_HP;if(hp>=mx)return;const x=Math.round(tx*T-camX),y=Math.round(ty*T-camY);const stage=hp>mx*.66?1:hp>mx*.33?2:3;const sp=(a,b,w,h,c)=>{X.fillStyle=c;X.fillRect(x+a,y+b,w,h)};const _cl=wallMatAt(tx,ty)==='madera'?'#d9a878':wallMatAt(tx,ty)==='ladrillo'?'#e8b898':'#c8c0b0';sp(9,12,6,2,_cl);sp(20,21,5,2,_cl);sp(12,17,3,2,'#241105');if(stage>1){sp(11,9,9,5,'#241105');sp(9,8,4,2,'#d9a878');sp(19,13,4,2,'#d9a878');sp(22,24,6,2,'#d9a878')}if(stage>2){sp(7,7,18,9,'#241105');sp(5,6,5,2,'#d9a878');sp(23,15,6,2,'#d9a878');sp(13,17,7,2,'#d9a878');sp(24,25,5,3,'#8a5f30')}}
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
 /* Cara frontal de piedra/ladrillo/hierro dentro de (0,12,32,20) y
    tapa superior en (0,0,32,12); en perfil se usa todo el tile. */
 const matFace=(top)=>{const y0=top?0:12,h=top?32:20;
  if(mat==='piedra'){f(0,y0,32,h,'#5d564c');
   const rows=top?4:3;for(let r=0;r<rows;r++){const ry=y0+r*(h/rows),rh=h/rows;
    for(let cix=0;cix<3;cix++){const bx=cix*11+(r%2?5:0)-2;const tones=['#8a8174','#7a7163','#948a7a','#6e6558'];
     f(bx+1,ry+1,9,rh-2,tones[(cix+r+((hs*4)|0))%4]);f(bx+1,ry+1,9,2,'#a89d8c')}}
   f(3,y0+h-3,5,2,'#5f7a45');f(20,y0+h-2,6,2,'#5f7a45');f(13,y0+h-4,3,2,'#6d8a50')}
  else if(mat==='ladrillo'){f(0,y0,32,h,'#e8dcc0');
   const rows=top?5:3;for(let r=0;r<rows;r++){const ry=y0+1+r*((h-2)/rows),rh=(h-2)/rows;
    for(let cix=0;cix<3;cix++){const bx=cix*11+(r%2?5:0)-1;f(bx,ry,10,rh-1,(cix+r)%2?'#b85a38':'#c46a4a');f(bx,ry,10,1,'#d07a52')}}}
  else if(mat==='hierro'){f(0,y0,32,h,'#3e3a36');
   const rows=top?4:3;for(let r=0;r<rows;r++){const ry=y0+r*(h/rows),rh=h/rows;
    for(let cix=0;cix<3;cix++){const bx=cix*11+(r%2?5:0)-2;const tones=['#5d5850','#524d46','#655f56','#48443e'];
     f(bx+1,ry+1,9,rh-2,tones[(cix+r)%4])}}
   const b1=y0+Math.round(h*.32),b2=y0+Math.round(h*.72);
   f(0,b1,32,3,'#2e2c2a');f(0,b1,32,1,'#8a919c');f(0,b2,32,3,'#2e2c2a');f(0,b2,32,1,'#8a919c');
   for(const rx of[4,14,24]){f(rx,b1+1,2,2,'#c8ccd4');f(rx,b2+1,2,2,'#c8ccd4')}}};
 const matTop=()=>{if(mat==='piedra'){f(0,0,32,12,'#7a7163');f(0,0,32,3,'#948a7a');f(0,10,32,2,'#5d564c');f(8,3,2,7,'#5d564c');f(21,3,2,7,'#5d564c')}
  else if(mat==='ladrillo'){f(0,0,32,12,'#e8dcc0');f(0,0,32,4,'#f2e8ce');f(2,5,13,5,'#c46a4a');f(17,5,13,5,'#b85a38');f(0,10,32,2,'#d8c8a4')}
  else if(mat==='hierro'){f(0,0,32,12,'#524d46');f(0,0,32,3,'#655f56');f(0,9,32,3,'#2e2c2a');f(0,9,32,1,'#8a919c');for(const rx of[4,14,24])f(rx,10,2,2,'#c8ccd4')}};
 if(M[ty][tx]===92||M[ty][tx]===93){const open=M[ty][tx]===93;
  if(mat==='madera'){f(30,8,10,5,'#a8763a');f(30,15,10,5,'#8a5f30');f(30,22,10,5,'#a8763a');f(30,3,10,26,'#4a2f14');f(32,5,6,22,'#a8763a');f(2,2,4,28,'#4a2f14');f(26,2,4,28,'#4a2f14');f(2,2,28,3,'#4a2f14');
   if(pat)pb(6,5,20,24);
   if(!open){if(!pat){f(6,5,20,24,'#6b4423');f(8,7,4,20,'#a8763a');f(14,7,4,20,'#8a5f30');f(20,7,4,20,'#a8763a')}f(6,12,20,3,'#4a2f14');f(6,22,20,3,'#4a2f14');X.fillStyle='#ffd166';X.beginPath();X.arc(x+23,y+17,2.5,0,7);X.fill()}
   else{f(24,5,4,24,'#6b4423');f(25,7,2,20,'#a8763a');X.fillStyle='#ffd166';X.beginPath();X.arc(x+24,y+17,2.5,0,7);X.fill()}}
  else{const frame=mat==='hierro'?'#2e2c2a':mat==='ladrillo'?'#7e3a20':'#4a4238';
   f(2,2,4,28,frame);f(26,2,4,28,frame);f(2,2,28,3,frame);
   if(!open){X.save();X.beginPath();X.rect(x+6,y+5,20,24);X.clip();
     X.translate(6,-7);matFace(false);X.restore();
     if(pat)pb(6,5,20,24);
     f(6,5,20,2,frame);f(6,27,20,2,frame);
     X.fillStyle=mat==='hierro'?'#c8ccd4':'#ffd166';X.beginPath();X.arc(x+23,y+17,2.5,0,7);X.fill()}
   else{f(24,5,4,24,frame);f(25,7,2,20,mat==='ladrillo'?'#c46a4a':mat==='hierro'?'#8a919c':'#8a8174');
     X.fillStyle='#ffd166';X.beginPath();X.arc(x+24,y+17,2.5,0,7);X.fill()}}
  drawWallCracks(tx,ty);return}
 const wr=wallRot[tx+','+ty]||0;
 if(wr===1||wr===2||wr===4){const isP=(a,b)=>M[b]&&M[b][a]===90&&[1,2,4].includes(wallRot[a+','+b]);const B=5;
  if(mat!=='madera'){matFace(true);if(pat){pb(0,0,32,32);matFace(true);X.globalAlpha=.55;pb(0,0,32,32);X.globalAlpha=1}
   if(!isP(tx,ty-1))lite(0,0,32,B);if(!isP(tx,ty+1))dark(0,32-B,32,B);if(!isP(tx-1,ty))lite(0,0,B,32);if(!isP(tx+1,ty))dark(32-B,0,B,32)}
  else if(pat){pb(0,0,32,32);if(!isP(tx,ty-1))lite(0,0,32,B);if(!isP(tx,ty+1))lite(0,32-B,32,B);if(!isP(tx-1,ty))lite(0,0,B,32);if(!isP(tx+1,ty))lite(32-B,0,B,32)}
  else{f(0,0,32,32,'#80572c');if(!isP(tx,ty-1))f(0,0,32,B,'#9b6b35');if(!isP(tx,ty+1))f(0,32-B,32,B,'#9b6b35');if(!isP(tx-1,ty))f(0,0,B,32,'#9b6b35');if(!isP(tx+1,ty))f(32-B,0,B,32,'#9b6b35')}}
 else{const lfF=M[ty][tx-1]===90&&!wallRot[(tx-1)+','+ty],rtF=M[ty][tx+1]===90&&!wallRot[(tx+1)+','+ty];
  if(mat!=='madera'){matTop();matFace(false);
   if(pat){X.globalAlpha=.6;pb(0,0,32,32);X.globalAlpha=1;matTop()}
   if(!lfF)lite(0,0,4,12);if(!rtF)lite(28,0,4,12)}
  else if(pat){pb(0,0,32,12);pb(0,12,32,20);lite(0,0,32,4);lite(0,10,32,2);liteS(4,14,5,16);darkS(11,14,5,16);liteS(18,14,5,16);darkS(25,14,4,16);dark(0,20,32,3);dark(0,29,32,3);if(!lfF)lite(0,0,4,12);if(!rtF)lite(28,0,4,12)}
  else{f(0,0,32,12,'#80572c');f(0,0,32,4,'#9b6b35');f(0,10,32,2,'#9b6b35');f(0,12,32,20,'#6b4423');f(4,14,5,16,'#a8763a');f(11,14,5,16,'#8a5f30');f(18,14,5,16,'#a8763a');f(25,14,4,16,'#8a5f30');f(0,20,32,3,'#4a2f14');f(0,29,32,3,'#4a2f14');if(!lfF)f(0,0,4,12,'#9b6b35');if(!rtF)f(28,0,4,12,'#9b6b35')}}
 drawWallCracks(tx,ty)}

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
   if(invCanAdd('log')&&invCanAdd('paloMadera')){invAdd('log',lp.n);const _st=lp.sticks||0;if(_st>0)invAdd('paloMadera',_st);logPiles.splice(i,1);P.useT=.3;P.useKind='pick';sPickup('log');itemFeed('log',lp.n);if(_st>0)itemFeed('paloMadera',_st);return true}
   showSign('INVENTARIO LLENO, DEBES DESCARTAR ALGO');return true}}
 return false;
}

/* ---------- VENTANAS ARRASTRABLES (orden Stiven 2026-12-10) ----------
   Mecanismo general: makeWindowDraggable(panel, titulo) arrastra desde el
   label central superior; el contenido sigue en vivo (solo cambia
   style.translate, sin tocar el transform de centrado). Al cerrar/reabrir
   vuelve a su sitio original (MutationObserver sobre hidden).
   Ventanas futuras: llamar makeWindowDraggable(panel, titulo). */
function makeWindowDraggable(panel,handle){
 if(!panel||!handle||panel.dataset.draggable)return;panel.dataset.draggable='1';
 handle.style.cursor='move';handle.style.touchAction='none';handle.style.userSelect='none';
 let dx=0,dy=0,sx=0,sy=0,ox=0,oy=0,on=false;
 const reset=()=>{dx=0;dy=0;panel.style.translate=''};
 handle.addEventListener('pointerdown',e=>{if(e.button!==0&&e.pointerType==='mouse')return;on=true;sx=e.clientX;sy=e.clientY;ox=dx;oy=dy;try{handle.setPointerCapture(e.pointerId)}catch(err){}hideGameTooltips();e.preventDefault()});
 handle.addEventListener('pointermove',e=>{if(!on)return;dx=ox+(e.clientX-sx);dy=oy+(e.clientY-sy);panel.style.translate=dx+'px '+dy+'px'});
 const end=()=>{on=false};
 handle.addEventListener('pointerup',end);handle.addEventListener('pointercancel',end);
 try{const root=panel.closest('[hidden]')||panel;new MutationObserver(()=>{if(root.hidden)reset()}).observe(root,{attributes:true,attributeFilter:['hidden']})}catch(e){}
 panel._resetDrag=reset;
}
try{
 const D=(pid,hsel)=>{const panel=document.getElementById(pid);if(panel)makeWindowDraggable(panel,typeof hsel==='string'?panel.querySelector('#'+hsel):document.getElementById(hsel))};
 D('inventory','invTitle');{const _sp=document.querySelector('#storageWin .storage-panel');if(_sp)makeWindowDraggable(_sp,document.getElementById('storageTitle'))}D('godInv','godInvTitle');D('chestInv','chestTitle');D('safeLock','safeTitle');
 document.querySelectorAll('#sleepWin .sleep-panel,#paintWin .paint-panel,#floorPaintWin .paint-panel,#workbenchWin .wb-panel,#furnaceWin .wb-panel').forEach(panel=>{
  makeWindowDraggable(panel,panel.querySelector('.sleep-title,.paint-title,.wb-title'))});
}catch(e){}

/* ---------- FOGATA (orden de Stiven 2026-12-12) ----------
   Fabricación básica con botón PRE-FABRICAR: se crea la «Fogata
   prefabricada» sin gastar objetos; al colocarla (solo tierra o
   hierba, nunca baldosa de base ni gris de ruinas, sin objetos que
   bloqueen y a 4 tiles o más de otra fogata) quedan 4 troncos cortos
   sin llama con el texto fijo TRONCOS: 0 / 3. Con E se mete UN tronco
   por pulsación hasta 3; con 3 sale el icono de encender y el clic
   enciende solo con mechero o antorcha en inventario o ranuras.
   Encendida: barrita verde de 5 horas de juego (3 troncos = 33% cada
   uno), llama Pixelbolt (la misma hoja aprobada), luz un poco mayor
   que la antorcha (128 -> 150) y sonido de fuego real en bucle con
   volumen por distancia hasta 8 tiles (fogata.ogg: "Campfire 02" de
   HECKFRICKER, CC0, loop real de 60 s; ver CREDITS.txt).
   Lluvia encima 5 s, granada, dinamita o zombi naranja explotando
   cerca la apagan. Con E encendida: cartelito 1 Apagar, 2 Depositar
   leña, 3 COCINAR (pollo crudo, inactivo por ahora). Colisión: nadie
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
 if(Math.hypot(tx-ptx,ty-pty)>5||(tx===ptx&&ty===pty))return false;
 const t=M[ty]&&M[ty][tx];
 if(t!==0&&t!==1&&t!==13)return false; /* solo hierba o tierra: no baldosa, no gris de ruinas, no arena */
 if(typeof floorAt==='function'&&floorAt(tx,ty))return false;
 if(campfireAt(tx,ty)>=0)return false;
 if(typeof flagAt==='function'&&flagAt(tx,ty)>=0)return false;
 if(typeof bedAt==='function'&&bedAt(tx,ty)>=0)return false;
 if(typeof workbenchAt==='function'&&workbenchAt(tx,ty)>=0)return false;
 if(typeof lavaboAt==='function'&&lavaboAt(tx,ty)>=0)return false;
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
 return cnt('mechero')>0||torchIsLit(); /* antorcha apagada no enciende la fogata */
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
function campIconImg(){if(_campIconImg)return _campIconImg;const im=new Image();im.src='data:image/png;base64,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';_campIconImg=im;return im}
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
 mk(2,'COCINAR',null,true); /* pollo crudo: inactivo por ahora, solo se ve */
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

/* ---------- BANDERA DE BASE (orden de Stiven 2026-12-13) ----------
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
 if(Math.hypot(tx-ptx,ty-pty)>5||(tx===ptx&&ty===pty))return false;
 const t=M[ty]&&M[ty][tx];
 if(!WALK_T.includes(t))return false; /* suelo libre caminable: no muro, puerta, árbol, agua ni roca */
 if(flagAt(tx,ty)>=0)return false;
 if(typeof campfireAt==='function'&&campfireAt(tx,ty)>=0)return false;
 if(typeof bedAt==='function'&&bedAt(tx,ty)>=0)return false;
 if(typeof workbenchAt==='function'&&workbenchAt(tx,ty)>=0)return false;
 if(typeof furnaceAt==='function'&&furnaceAt(tx,ty)>=0)return false;
 if(typeof lavaboAt==='function'&&lavaboAt(tx,ty)>=0)return false;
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
   Stiven 2026-12-14: enfrente del horno, la E abría la caja de al lado.
   Causa raíz: tryInteract probaba caja/cofre ANTES que horno y mesa, y
   cada sistema aceptaba cualquier vecino a 1 tile sin comparar. Ahora
   todos los objetos colocados compiten en una sola lista: gana el de
   menor distancia real a su tile más cercano, con ventaja si está
   frente al jugador (y más si ocupa justo el tile de enfrente). Así la
   E abre horno, mesa, caja, cofre, lavabo, cama, bandera o fogata sin
   confundir vecinos pegados. Alcances de siempre: caja/cofre/horno/
   mesa/lavabo a 1 tile; cama/bandera/fogata hasta 2,4 tiles. */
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
 const blocked=constructMode||moveObj;
 if(!blocked&&!storageWinOpen)for(const s of placedStorage)
  cand(s.kind,s,[[s.tx,s.ty]],1,null,s.tx*T+16,s.ty*T-6);
 if(!blocked&&!furnaceWinOpen)for(const f of placedFurnaces)
  cand('horno',f,mesaTiles(f.tx,f.ty),1,null,(f.tx+1)*T,f.ty*T-8);
 if(!blocked&&!workbenchWinOpen)for(const w of placedWorkbenches)
  cand('mesa',w,mesaTiles(w.tx,w.ty),1,null,(w.tx+1)*T,w.ty*T-4);
 if(!blocked)for(const l of placedLavabos)
  cand('lavabo',l,[[l.tx,l.ty]],1,null,l.tx*T+16,l.ty*T-2);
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
function tryPlacedInteract(){
 const t=placedInteractTarget();if(!t)return false;
 if(t.kind==='caja'||t.kind==='cofre')return tryStorageInteract(t.obj);
 if(t.kind==='horno')return tryFurnaceInteract(t.obj);
 if(t.kind==='mesa')return tryWorkbenchInteract(t.obj);
 if(t.kind==='lavabo')return tryLavaboInteract(t.obj);
 if(t.kind==='cama')return tryBedInteract(t.obj);
 if(t.kind==='bandera')return tryFlagInteract(t.obj);
 if(t.kind==='fogata')return tryCampfireInteract(t.obj);
 return false;
}

/* Piedras del suelo: solo con E (orden 2026-12-12). El resto de
   recogibles del suelo (frutas caídas, yesca, botín de zombis y
   cajas: botiquines, munición, dinero, café...) se sigue recogiendo
   al pasar por encima, como hasta ahora; los troncos ya eran con E. */
function tryPickupStones(){
 if(!P||inCave)return false;
 let best=-1,bd=1e9;
 for(let i=0;i<Pk.length;i++){const pk=Pk[i];if(pk.kind!=='res'||pk.id!=='piedra')continue;const d=Math.hypot(P.x-pk.x,P.y-pk.y);if(d<44&&d<bd){bd=d;best=i}}
 if(best<0)return false;
 const pk=Pk[best];
 if(!invCanAdd('piedra')){showSign('INVENTARIO LLENO, DEBES DESCARTAR ALGO',P.x,P.y-44);return true}
 invAdd('piedra',pk.n||1);Pk.splice(best,1);P.useT=.3;P.useKind='pick';sPickup('piedra');itemFeed('piedra',pk.n||1);
 return true;
}

/* El evento METEORITO vive ahora en js/random_events.js (2026-12-12):
   registro de eventos aleatorios, motor de sorteos y reglas nuevas. */
