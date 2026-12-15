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
const CAVE_AMB='__ASSET__audio/ambient/cave-ambience.ogg__';
const RAIN_AMB='__ASSET__audio/ambient/Rain1.ogg__';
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
const CRICKETS_AMB='__ASSET__audio/ambient/grillos_noche.ogg__';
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
const GOD_ITEMS=['pistol','esc','smg','rif','med','med2','coffee','lamp','boots','arm','axe','hachaPiedra','cuchilloPiedra','hachaHierro','hachaAcero','paloMadera','barraHierro','barraAcero','martilloPiedra','martillo','antorcha','picoPiedra','picoCobre','picoHierro','picoPlata','picoAcero','picoOro','picoCristal','muro','puerta','ladrillo','muroPiedra','muroLadrillo','muroHierro','puertaPiedra','puertaLadrillo','puertaHierro','granada','cama','baldosaMadera','baldosaCemento','baldosaMarmol','baldosaCeramica','log','tablon','piedra','arena','cemento','bloqueMarmol','bloqueArcilla','fibra','tela','yesca','resina','menaCobre','carbon','menaHierro','menaPlata','menaAcero','menaOro','cristalCuarzo','obsidiana','diamante','manzana','pera','naranja','limon','mango','cereza','coco','platano','frutaLunar','balasPistola','cartuchosEscopeta','balasSubfusil','balasRifle','trapo','trapo_sucio','ceramica','lavabo','mesaTrabajo','key','dinamita','mechero','llaveBunker','tarjetaAcceso','machete','bate','hachaCombate','katana','cuchilloCaza','revolver','fusilCaza','ametralladora','bengalas','recortada','lanzallamas','lanzacohetes','ballesta','balasRevolver','balasCaza','balasLMG','bengala','cartuchosRecortada','combustible','cohete','flechas','fogata','hornoPiedra','banderaBase','caja','cofre','barraCobre','barraPlata','barraOro','barraCristal','barraObsidiana'];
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
function newGame(seed,biome,mode,opts){gameMode=mode||'oleadas';if(gameMode==='supervivencia')biome='playa';/* orden 2026-12-09: supervivencia SIEMPRE empieza en la playa */startBiomeKey=biome||'aleatorio';buildMap(seed);treeState={};logPiles=[];leafGround=[];playT=0; /* partida nueva: sin estados de árboles de la anterior (un «dead» heredado dejaba árboles visibles intalables, 2026-12-14) */resinHarvested={};fruitHarvested={};floorVar={};floorPaint={94:0,95:0,96:0,97:0};floorBase={};floorUnder={};floorLast='';floorRot=0;floorMode=null;buildRot=0;sleepReadyAt=-1;sleepSeq=null;sleepWinOpen=false;sleepMute=false;constructMode=false;if(typeof pilotChar!=='undefined')pilotChar=0;placedBeds.length=0;placedWorkbenches.length=0;if(typeof placedFurnaces!=='undefined'){placedFurnaces.length=0;hornoMode=false;furnaceWinOpen=false}if(typeof resetRandomEvents==='function')resetRandomEvents();else if(typeof placedMeteors!=='undefined'){placedMeteors.length=0;meteorFx=null}if(typeof placedCampfires!=='undefined'){placedCampfires.length=0;fogataMode=false;hideCampfireMenu()}if(typeof placedFlags!=='undefined'){placedFlags.length=0;banderaMode=false;hideFlagMenu()}if(typeof placedStorage!=='undefined'){placedStorage.length=0;storageMode=null;storageWinOpen=false;storageCur=null;hideStorageMenu();const _sw=$('storageWin');if(_sw)_sw.hidden=true}if(typeof closeBigMap==='function')closeBigMap();if(typeof mmRef!=='undefined')mmRef=null;if(typeof mmExplored!=='undefined')mmExplored=new Set();if(typeof survNightState!=='undefined')survNightState={night:0,spawned:0};if(typeof corpses!=='undefined')corpses.length=0;if(typeof wallBurn!=='undefined')wallBurn.length=0;if(typeof wallAsh!=='undefined')wallAsh={};mesaMode=false;workbenchWinOpen=false;bloodStains={wall:{},floor:{}};placedLavabos.length=0;Limbs.length=0;deathT=0;deathDelay=0;let sx=spawnTX,sy=spawnTY;if(gameMode!=='supervivencia'&&startBiomeKey==='aleatorio'&&typeof randomSpawn==='function'){const s=randomSpawn();sx=s[0];sy=s[1]}else if(biome&&biome!=='playa'&&typeof findBiomeSpawn==='function'){const s=findBiomeSpawn(biome);if(s&&typeof s[0]==='number'&&typeof s[1]==='number'&&M[s[1]]&&WALK_T.includes(M[s[1]][s[0]])){sx=s[0];sy=s[1]}}survStartBiome=(typeof BM!=='undefined'&&BM[sy])?BM[sy][sx]:-1;initialSpawnTX=sx;initialSpawnTY=sy;P={x:sx*T+16,y:sy*T+16,hp:100,st:100,hunger:100,hungerClock:0,runBursts:0,wasRun:false,ammo:0,rl:0,cd:0,dir:2,mmDir:2,ph:0,fl:0,hu:0,sd:0,wi:4,own:WP.map((w,i)=>i===0||i===4?1:0),mag:WP.map((w,i)=>i===0?12:0),res:WP.map((w,i)=>i===0?48:0),arm:0,lamp:0,boots:0,upg:{dmg:Array(WP.length).fill(0),mag:Array(WP.length).fill(0),rel:Array(WP.length).fill(0)},keys:{},dead:false,dying:false,dismembered:false,burnT:0,burnDps:0};Z=[];Bu=[];Pa=[];Pk=[];Sp=[];Bo=[];Dm=[];FxL.length=0;fxQ=1;tileHp={};hordeQueue=[];hordeCap=HORDE_CAP_BASE;hordeFpsT=0;hordeFpsN=0;hordeFpsLowT=0;hordeFpsOkT=0;streak=0;streakT=0;godMode=false;superSpeed=0;calmMode=false;inCave=false;inBunker=false;inTestZone=false;surfaceState=null;if(typeof setBunkerAmbience==='function')setBunkerAmbience();if(typeof setCaveAmbience==='function')setCaveAmbience();$('godMode').hidden=true;gameMin=420;hordeArmed=false;wallPaint=null;wallMat={};wallFallenKind={};if(typeof closeChestInv==='function')closeChestInv();if(typeof ruinLoot!=='undefined')ruinLoot={};if(typeof grenades!=='undefined')grenades.length=0;if(typeof dyns!=='undefined')dyns.length=0; /* dinamitas colocadas no pasan a una partida nueva */if(typeof grenadeAim!=='undefined')grenadeAim=false;weather='sunny';wxManual=false;if(typeof puddles!=='undefined'){puddles.length=0;puddleFx.length=0;rainAccumMin=0}if(typeof leaves!=='undefined'){leaves.length=0;leafEv.day=-1;leafEv.plan=[];leafEv.done=0;leafEv.active=0;leafEv.fading=false;leafEv.forced=false}if(typeof fogBanks!=='undefined'){fogBanks.length=0;fogEv.day=-1;fogEv.intensity=0;fogEv.forced=false;fogEv.afterRainUntil=-1;fogEv.prevWeather='sunny'}_wxPlan=null;Wx=[];wxAcc=0;thunderT=rr(8,18);flash=0;bolt=null;wxWheelOpen=false;timePanelOpen=false;setRainSound();kills=0;money=0;bought=[];inv=Array(INV_N).fill(null);if(gameMode==='supervivencia'){if(diff==='FACIL'){inv[0]={id:'med',n:1};inv[1]={id:'hachaPiedra',n:1}} /* inicial solo en facil: venda + hacha de piedra; normal/dificil ninguno (2026-12-13) */}else inv[0]={id:'pistol',n:1};if(gameMode==='supervivencia'){P.own=Array(WP.length).fill(0);P.mag=Array(WP.length).fill(0);P.res=Array(WP.length).fill(0)}hotbar=Array(HB_N).fill(null);activeHand=1;sel=1;eqArmor=false;eqBoots=false;invTab='inventario';charSub='equipo';invOpen=false;$('inventory').hidden=true;if(typeof placeMiniMineZones==='function')placeMiniMineZones();syncInv();renderRec();decals.length=0;chunkCache.clear();$('menu').hidden=$('dead').hidden=$('deadText').hidden=$('shop').hidden=$('pause').hidden=$('controls').hidden=$('options').hidden=$('exit').hidden=$('help').hidden=true;$('wxWheel').hidden=$('timePanel').hidden=$('save').hidden=$('saveConfirm').hidden=$('biome').hidden=true;if(typeof window!=='undefined'&&window.__introEnd)window.__introEnd();if(gameMode==='supervivencia'){wave=0;waveTotal=0;waveSpawned=0;survDay=1;placeCrates();placeMetalCrates();placeCardboard();placeMilitary();placeBarrels();if(opts&&opts.charCreate){st='charcreate';if(typeof window!=='undefined')window.__hidePlayer=true;camX=P.x-VW/2;camY=P.y-VH/2}else{st='play';toast('DÍA 1')}}else {gameMin=17*60+40;if(opts&&opts.charCreate){wave=0;waveTotal=0;waveSpawned=0;st='charcreate';if(typeof window!=='undefined')window.__hidePlayer=true;camX=P.x-VW/2;camY=P.y-VH/2}else{startWave(1);if(opts&&opts.intro)showWaveIntro()}}climateTick();$('wrap').focus();setMenuMusic();syncGodBadge()}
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
const waterPx=(x,y)=>{if(typeof inTestZone!=='undefined'&&inTestZone)return false;const tx=Math.floor(x/T),ty=Math.floor(y/T);const t=M[ty]&&M[ty][tx];if(t===38||(t>=94&&t<=97))return false;if(t===19||t===37||t===39||t===40||t===43||t===100)return true;if(inCave)return typeof caveRiverAt==='function'&&caveRiverAt(x,y);if(typeof LAKE!=='undefined'&&typeof lakeR==='function'){const dx=x-LAKE.cx*T,dy=y-LAKE.cy*T;if(Math.hypot(dx,dy)<lakeR(Math.atan2(dy,dx)))return true}if(typeof swampPools!=='undefined'&&typeof poolWob==='function'){for(const p of swampPools){const dx=(x/T-p.cx)/p.r,dy=(y/T-p.cy)/p.r;if(Math.abs(dx)<1.6&&Math.abs(dy)<1.6&&Math.hypot(dx,dy)<poolWob(p,Math.atan2(dy,dx)))return true}}if(typeof riverTop==='function'&&typeof riverBot==='function'&&x>=24*T&&x<=234*T&&y>riverTop(x)&&y<riverBot(x))return true;if(typeof streamRows!=='undefined'&&streamRows.length){const j=Math.floor(y/T)-streamRows[0][0];for(let jj=j-1;jj<=j+1;jj++){if(jj<0||jj>=streamRows.length)continue;const r=streamRows[jj];if(x>=r[1]*T-23&&x<(r[2]+1)*T+23)return true}}if(typeof islandR==='function'){const dx=x-islandCX,dy=y-islandCY;if(Math.hypot(dx,dy)>=islandR(Math.atan2(dy,dx)))return true}return false};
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
 const back={hornoPiedra:1};if(f.input)back[f.input.id]=(back[f.input.id]||0)+f.input.n;if(f.output)back[f.output.id]=(back[f.output.id]||0)+f.output.n;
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
const _mesaImg=(typeof Image!=='undefined')?(()=>{const im=new Image();im.src='__ASSET__images/mesaTrabajo.png__';return im})():null;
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
   carbón; el carbón se consume al completarse cada barra. */
const SMELT={menaCobre:{out:'barraCobre',need:3,secs:5,coal:4},menaHierro:{out:'barraHierro',need:3,secs:7,coal:5},menaPlata:{out:'barraPlata',need:4,secs:9,coal:5},menaAcero:{out:'barraAcero',need:4,secs:11,coal:6},menaOro:{out:'barraOro',need:5,secs:13,coal:6},cristalCuarzo:{out:'barraCristal',need:5,secs:15,coal:7},obsidiana:{out:'barraObsidiana',need:6,secs:15,coal:7}};
let hornoMode=false,hornoSlot=-1,hornoLatch=false,placedFurnaces=[];
let furnaceWinOpen=false,furnaceCur=null,_furnaceHpSeen=null,_furnaceLastT=0,_furnaceOpenTimer=null;
function furnaceAt(tx,ty){return placedFurnaces.findIndex(f=>f.ty===ty&&(f.tx===tx||f.tx+1===tx))}
function hornoTick(){if(st!=='play'||gameMode!=='supervivencia'||inCave){hornoMode=false;return}if(!hornoMode)return;const slot=hotbar[hornoSlot];if(!slot||slot.id!=='hornoPiedra'){hornoMode=false;return}if(!md){hornoLatch=false;return}if(hornoLatch||_mouseOverUI)return;hornoLatch=true;placeShootLock=true;if(typeof campfireClickPreempt==='function'&&campfireClickPreempt())return;const[tx,ty]=buildTileAtMouse();if(!mesaOk(tx,ty)){showSign('No puedes colocarlo ahí',P.x,P.y-44);return}placedFurnaces.push({tx,ty,input:null,output:null,prog:0,smelting:false});invRemove('hornoPiedra',1);if(invCount('hornoPiedra')<=0)hornoMode=false;sPickup();P.useT=.3;P.useKind='pick'}
function drawFurnaceAt(tx,ty,cx,cy,alpha,f){const x=Math.round(tx*T-cx),y=Math.round(ty*T-cy);X.save();X.globalAlpha=alpha;X.fillStyle='rgba(0,0,0,.28)';X.beginPath();X.ellipse(x+32,y+30,26,5,0,0,6.3);X.fill();
 X.translate(x+32,0);X.scale(.88,1);X.translate(-(x+32),0); /* un poquito más angosto (2026-12-14): 64 -> ~56 px, sigue ocupando 2 tiles */
 if(alpha>=1&&st==='play'&&typeof hoverRing==='function'&&((typeof mx!=='undefined'&&mx>=x&&mx<x+64&&my>=y-16&&my<y+32)||(typeof nearPlayer==='function'&&nearPlayer(tx*T+32,ty*T+16,2.6*T))))hoverRing(x+32,y+30,34,8);
 const R2=(a,b,w,h,c)=>{X.fillStyle=c;X.fillRect(x+a,y+b,w,h)};
 R2(2,2,60,28,'#6e6558');R2(2,2,60,4,'#948a7a');R2(4,8,16,9,'#8a8174');R2(44,8,16,9,'#7a7163');R2(4,20,14,9,'#7a7163');R2(46,20,14,9,'#8a8174');R2(2,28,60,3,'#4a4238');
 R2(48,-14,9,17,'#5d564c');R2(48,-14,9,3,'#8a8174');R2(50,-11,3,12,'#7a7163');
 const lit=f&&f.smelting&&f.input&&SMELT[f.input.id]&&f.input.n>=SMELT[f.input.id].need&&invCount('carbon')>=SMELT[f.input.id].coal;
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
 const ores=$('furnaceOres');if(ores){ores.innerHTML='';for(const id of[...Object.keys(SMELT),'carbon']){const n=invCount(id);if(n<=0)continue;const d=document.createElement('div');d.className='furnace-slot'+(id==='carbon'?' coal':'');d.dataset.item=id;d.innerHTML='<canvas width="64" height="40"></canvas><span>x'+n+'</span>';drawShopIcon(d.querySelector('canvas'),id);if(id!=='carbon')d.onclick=()=>furnaceLoad(id);d.onmouseenter=()=>furnaceItemTipShow(id,invCount(id),d);d.onmouseleave=furnaceItemTipHide;ores.appendChild(d)}
  if(!ores.children.length)ores.innerHTML='<div class="furnace-empty">Sin minerales</div>';
  else while(ores.children.length<8){const e=document.createElement('div');e.className='furnace-slot empty';ores.appendChild(e)}}
 const setSlot=(elId,item)=>{const el=$(elId);if(!el)return;el.innerHTML=item?'<canvas width="64" height="40"></canvas><span>x'+item.n+'</span>':'<span class="furnace-empty">—</span>';if(item)drawShopIcon(el.querySelector('canvas'),item.id)};
 setSlot('furnaceIn',f.input);setSlot('furnaceOut',f.output);
 const _fi=$('furnaceIn'),_fo=$('furnaceOut');
 if(_fi){_fi.onmouseenter=()=>{if(f.input)furnaceItemTipShow(f.input.id,f.input.n,_fi)};_fi.onmouseleave=furnaceItemTipHide}
 if(_fo){_fo.onmouseenter=()=>{if(f.output)furnaceItemTipShow(f.output.id,f.output.n,_fo)};_fo.onmouseleave=furnaceItemTipHide}
 const sm=f.input?SMELT[f.input.id]:null;const pc=sm?Math.min(1,(f.prog||0)/sm.secs):0;
 const bar=$('furnaceBarFill');if(bar)bar.style.width=(pc*100)+'%';
 /* El requisito solo sale con la mena ya puesta en el horno, debajo de
    las ranuras y en letra pequeña, con el icono del carbón y cuánto
    falta (Stiven 2026-12-14). Sin mena no hay texto largo. */
 const req=$('furnaceReq');
 if(req){if(sm){const have=invCount('carbon'),miss=Math.max(0,sm.coal-have),missOre=Math.max(0,sm.need-f.input.n);
   req.hidden=false;
   req.innerHTML='<span>Requiere '+hbItem(f.input.id).n+' x'+sm.need+' +</span><canvas width="64" height="40"></canvas><span>Carbón x'+sm.coal+' · tienes '+have+(miss?' · <b class="furnace-miss">faltan '+miss+'</b>':'')+(missOre?' · <b class="furnace-miss">faltan '+missOre+' menas</b>':'')+((f.output&&f.output.id!==sm.out)?' · <b class="furnace-miss">salida ocupada</b>':'')+'</span>';
   drawShopIcon(req.querySelector('canvas'),'carbon');
  }else{req.hidden=true;req.innerHTML=''}}
 const info=$('furnaceInfo');if(info){const txt=(sm&&(f.smelting||f.prog>0))?('Fundiendo · '+Math.round(pc*100)+'% · faltan '+Math.max(0,sm.secs-(f.prog||0)).toFixed(1)+' s'):'';info.textContent=txt;info.hidden=!txt}
 const cb=$('furnaceCancel');if(cb)cb.disabled=!f.input;
 const sb=$('furnaceSmelt');if(sb){const puede=!!(sm&&!f.smelting&&f.input.n>=sm.need&&invCount('carbon')>=sm.coal&&!(f.output&&f.output.id!==sm.out));
  sb.disabled=!puede;sb.textContent=f.smelting?'Fundiendo…':'Fundir'}}
function furnaceLoad(id){const f=furnaceCur;if(!f)return;const sm=SMELT[id];
 if(f.output&&f.output.id!==sm.out){furnaceTip('Debes mover a tu inventario el mineral producido');return}
 if(f.input&&f.input.id!==id){furnaceTip('Ya hay otra mena en el horno');return}
 const n=invCount(id);if(n<=0)return;invRemove(id,n);
 if(f.input)f.input.n+=n;else{f.input={id,n};f.prog=0;f.smelting=false}
 sPickup();renderFurnace();if(typeof renderInventory==='function')renderInventory()}
function furnaceItemTipShow(id,n,anchor){const t=$('furnaceItemTip');if(!t)return;const it=hbItem(id);
 t.innerHTML='<span class="hb-tip-title"><b>'+it.n+(n>1?' x'+n:'')+'</b></span>'+(it.d?'<span class="hb-tip-desc">'+it.d+'</span>':'')+(it.hands?'<span class="hb-tip-hands">'+it.hands+'</span>':'');
 placeItemTip(t,anchor,t.parentElement)}
function furnaceItemTipHide(){const t=$('furnaceItemTip');if(t)t.hidden=true}
function furnaceSmeltStart(){const f=furnaceCur;if(!f||!f.input)return;const sm=SMELT[f.input.id];if(!sm)return;
 if(f.output&&f.output.id!==sm.out){furnaceTip('Debes mover a tu inventario el mineral producido');sErr();return}
 if(f.input.n<sm.need){furnaceTip('Faltan '+(sm.need-f.input.n)+' menas de '+hbItem(f.input.id).n+' para fundir');sErr();return}
 if(invCount('carbon')<sm.coal){furnaceTip('Necesitas Carbón x'+sm.coal+' para fundir '+hbItem(sm.out).n+' (tienes '+invCount('carbon')+')');sErr();return}
 f.smelting=true;sPickup();renderFurnace()}
function furnaceTakeOut(){const f=furnaceCur;if(!f||!f.output)return;
 if(!invCanAdd(f.output.id)){furnaceTip('Inventario lleno');return}
 invAdd(f.output.id,f.output.n);itemFeed(f.output.id,f.output.n);f.output=null;sPickup();renderFurnace();if(typeof renderInventory==='function')renderInventory()}
function furnaceCancel(){const f=furnaceCur;if(!f||!f.input)return; /* cancelar devuelve la mena puesta aunque aún no funda (p. ej. si falta carbón) */
 invAdd(f.input.id,f.input.n);f.input=null;f.prog=0;f.smelting=false;sPickup();renderFurnace();if(typeof renderInventory==='function')renderInventory()}
function openFurnaceWin(f){if(typeof hideGameTooltips==='function')hideGameTooltips();furnaceCur=f;furnaceWinOpen=true;_furnaceHpSeen=P?P.hp:null;const win=$('furnaceWin');if(win)win.hidden=true;
 /* Primero el sonido de la puerta del horno (1,000 s) y luego la
    ventana (orden de Stiven 2026-12-14), como caja/cofre. */
 playAU('hornoAbrir');P.useT=.45;P.useKind='pick';
 clearTimeout(_furnaceOpenTimer);
 _furnaceOpenTimer=setTimeout(()=>{if(!furnaceWinOpen||furnaceCur!==f)return;if(win)win.hidden=false;renderFurnace()},750)}
function closeFurnaceWin(){clearTimeout(_furnaceOpenTimer);furnaceWinOpen=false;const win=$('furnaceWin');if(win)win.hidden=true;const t=$('furnaceTip');if(t)t.hidden=true;furnaceItemTipHide();$('wrap').focus()}
try{$('furnaceClose').onclick=()=>closeFurnaceWin();$('furnaceSmelt').onclick=()=>furnaceSmeltStart();$('furnaceCancel').onclick=()=>furnaceCancel();$('furnaceOut').ondblclick=()=>furnaceTakeOut();$('furnaceOut').onclick=()=>furnaceTakeOut()}catch(e){}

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
  if(!f.smelting||!sm||f.input.n<sm.need||invCount('carbon')<sm.coal)continue;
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
  if(invCount('carbon')<sm.coal){if(furnaceWinOpen&&furnaceCur===f)changed=true;continue} /* sin carbón: en pausa, no funde ni gasta */
  f.prog=(f.prog||0)+dt;changed=true;
  if(f.prog>=sm.secs){f.prog=0;f.input.n-=sm.need;invRemove('carbon',sm.coal);if(f.input.n<=0){f.input=null;f.smelting=false}else if(f.input.n<sm.need||invCount('carbon')<sm.coal)f.smelting=false;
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
const HAND_OPEN_B64='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAA6CAYAAAD2mdrhAAAGNUlEQVR4nMVaW3bbNhC9A5KWRJGx5NY/2UjbVWQ3+cgasoSspO068tumP03d1se2ZEvmA9MPCtSABAhSspt7jo9FEgRnMA/MA8TMAACNBurwX4vfp2KZ59yd4/7+npSaPrOkR9Iay0Hdac9hoq5qQOvjx5SC1hqnEO+izYCMBF4KeZ6zIVTrhnxJtLz38PBARHTW96YzwACoIdQQZIiNogh1XQMAkiTB3d1d7/XLy0tUVdUyYeYAgCiKEMcxbv/5l6DGMRaHh7hhPip/G+IBYMzKyjnk+0zAWLm0DHSN2AcGA2yvHjMjiiIQ0ZEIZjDzICNSteS4KWrVMjDGtC4uYk6SGQBgu906PqSR55e9lZUwKquUwmaz6T3XWmO5XLJSCj/98CN+/vWXQW4mugTVfty9Ssoifmglzbguq1Kyla4RgmUDY92mURuXBAyIyDnGXCulwMxQA3NsNhuUZQmlGOAIta5BREiSxM3AGMLPRVhCxyX8/PkzVqsVA/Y+It2vcr/qRhRFgRH2DKeokG+RLK8npp0kgbIsEcfjXimKwnnfYuqwp0jIjbqqKhRFgSiKwMxIkqRRKfHeJCOe4t4Wi8Xgc6WUx9kfSXr37h2YGVVVoa5r7Pd7FEWBN2/ecJ7nvFwu2doHQtyEV/8o5rquB/eBNqQYmMO1k8t3rffHiMIKO3hYGsw8OGZMUJemKaAdoY4wxUkqZBkYDcdQRAQamN1nxBK73Q79mEhDiSB9EgNSArpGY4QjxvoHDT82Qd8QLAZCXt7SvQiDEZeJhQZBrhU83tntdg4mlfvq/C2q8xmvjg9/ifkYPsRxDDgWQeYUlhGH9KlH1EkqJOZgQHcYIjpaaJqmDhuw6Tg57R2zJ4zbN2wSpAQuLi487zjc6FRoXTls4DhdYwP9aFKTSDMdNtCTnFOQx4j1DAm44iKxMsqtlNHBiftiHqke+/3eYQP2e6+mQr5YyCKcXSZtS7FvA8p652QGmp3W/3yxWDiZlPmA242GEYl5z6tdDQihKAqnJ2oLad6w+bh5JUniXCQ5b2zKI91JjS6maYq//vw6ssyh8OHDB2gNfP/9lVMCnz59wn6/x3K5dM7AmvDx40cURYG3b9+CwaDeSomkKMsyHsq00jTFzc0NERHiOObZrEnqHx8fRzD0OsjzvF3sWO5qz8/PqKqqLZPUdY2yLAE0pUKZkdVgRFMKOK+E2OSaWmun59hut8iyjAE7H4jw7YhnRa0WKSkBl9E9Fzv3JC9cUzUIx2Qa+lA8U0qFc+Lvrq7x+PiIuqoxm89gbOCl4KoIDlcJVZuKaK2PDIQ2pigOVSROQ5fIUZkhHfMpZdwlM4eSLG8t8/+GpNNiWKawLl2U7naKDWjPb99YPWKcAcky4Wq1YmbGfH6Bm69/O2NxZoautVelQtWNMc8NfOPkJhgTUasOJgfdPz17a/REhCiOvIQEk6IznzeDFOAtywCoOSzAcxuA50B+23Kjm82GlFIoyxLr9ZqZGaurNb789vuLfXxMNzTUbJHLa3cpD17G1CAB4OHuPthpmQKFsIGGxjAqkOlVdB9q2B5mPp9PJjIE5fntG9NFJNY9qMqz2eyb+nwXvCrkwjkxzymp35hmI7NuPeTgvEqptso8Fl2iXQba3dh6fbLAFyJRdO1JQAEAETabDbFmfPnjC6/XawDA7e1tsKo81b1Oj4XsEV4VUkoBqiku1XV9Vn9sjNGeihE2MK37/uI4tJO6rtxowqSzEheLOc/ipsXpalK74Nq45HUQBwaurq5QliW01thut+4uZQjVc9Wmn6+VkfnAzK0aS0lM6lLG0fSzIackLAZmkbplFUudTCNizJ9ZeWZGnuecpilnWcavhffv33OWZZymKddl5aRpUodGis6cSnktddJoYjKjNvLchHOD7HXMHfcAtKW+U4+OjYUC8PT01F6Tpx7q7dCEOjayHONyry6pdO+FrrMscxItcfYy+lRoqDI99vr6+lo8dJM66FbGHr/Jssw65GfABBA16Z9UuRoVCDFATc9XnmZkxWBNUNCQ02nWIEQ9eiYfOfPBFWoQAzikp9YxG5GymCZf+1wDAPfsr+dxuvS6dH6ImTFG7BtjVE4pNTiPfOY7p/EfZZeQYwACRXUAAAAASUVORK5CYII=';
const HAND_GRAB_B64='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAA5CAYAAABwDahPAAAFKElEQVR4nNVaXXLjKBD+aOTJWlrHW1tzjpxk9jCZfctzLpSLTc06dhIrAvZBBrVQI5DtTHa/qlSQaUE3/QtIOefgYQEQLoNSyuVonHPqwmkCKPnwP8HVea7rGtvtFtZaOOdGf/f396jrGkopl/u7ugDb7TY7KZ9YqamVdF0XhHx6egqCGWNgrYUxBre3t/hjc1vKFqpSu++6DnVdQ2uN3W4n0jRNE9rOuYkQXgAAWK1WoU3Uc+DpW9OhFFWpCogomIUMG1rS6gPAer0O7bquRRovZKkZLfaBtBD5oY7HY2inhNRaL+KnWkS9ABKD+/0+tG1nAOsAkgVJaYiI8PN5p8j1c5BlnVZ85dRnbRggQRFaxpgZU+vx1r4mmY8Zjuf0zAOFGoiZSal/1O8UEJHd3Nyw9hoS+FyHw0Gk2Ww2gWjkxKm1jRmWIgx/e7VaQQmD8ZUkIsBhIqQPFnPg/YudOKzudNjQMsak3+U0gpl5DZSYKnBuJi6IcJIPTASb8YG5aOfoAg0YY6BivQuQ/IQnOp7UJBBROtQy1z1LAw7zGkit3uvra2hXVYW5YdJ+YEeaLBKAM0NEogVxGqWUuHo8E/dOXFyzMYw1Q/P+7hkaTyT5MB9UKSVqoH1/Y09W9AG+urlcAgBJX58SDpS5PJBSv+kG5mwn0/BSIjWPgwk8FfI/xGbl8iuTCoEdY/rL6ovoAyWrrqkX0lp7RhRyFnLRMQzVCzulaQ0r5miaqYd3e6SFIaFVCK01lJIqRhabicShf1sNTvyeSHZ5E7KXZ+Kcmtu2FX//8eNHaL+9vc2aUDoT0yiInLUfyGG9XourZ40d0Uhh1L83N49WF5hQCdq2zWrp/f1dDKP8vdQY1g1ZvOJbt7quR6rb7XYqXkljTMI2CQ8PD7AW+Pr1T5Hm+9/f8e2vb2iaBnd3dyJzj4+PqKqqSNNAHwdGAgR2iEYCNE3jgN7Jdj//KdqMfBR4TTXa0PQRRoV6v+s6rFarSWgT9iqfhpEA8XHJZrNxpar8LMw6scS8tTZbSpyDVHqUKH0YzZQSw9Fgn317VFVVlO6XQk59MqUPO9bauU094eXlJTx5x/kvmJRTw6bwrDxQYkI5MWOTkZ6T83vmiZYfbJVqIF4ZG/1+jQyaMaExuO3LxyrzyDEc95cKqJxzo4Oi3W6XZe4cAa6J+vcmmFEFnNTLTCN35H4O87kxYxObo+c73AoAurZF13Vwrs/CpBScsVD6urUeZ+oinyAKC14BwPF4DEvqa55TLXQ1U1lq43P9ztlQykR0NlSjH5VxrwFuQhNBPypRlZQKpXlgdEicGoCILioZJIYp6p9D2oTsuLSJX1py/rOEgRIfKHFkfkcuFnNlxxqfB6XcqJhTc0xuNo3z8uz3+4udOg6j5wZpviPLjMHM6QrKuCirCPNn9wN8xa/3ecZp8oX0/Ehfax3KmVkTAoa6h9dLz8/PC6e/FBZNswn3Z4fDISxndiH4QZN38FLnjkNlaZyfYkiuck8B/JnlEkeeC52zE7MoAwDOyvfFAPImNBqXmZO1fdnxIeZ0un7l0YabDcciX4rPLY05fS7wQSi6oZmz0xy01lePThyxuc7fSiQIYjg3nOv/qmpVa528jaHYsXI2xS830ge9F4IdXAG9KaXuCxafSsR2yR2NQ/rmgf8W9/ObGT9HXJdJi1X8ydmAwgPAxLFkqj/1fYWHUkqsn0Zfq5QIo5SG1np8W55QryMFdYpS/uDAr6QfI6wsq2t8iOb/keDtX45apyKmLVjJAAAAAElFTkSuQmCC';
let constructMode=false,constructLatch=false;
let _handOpenImg=null,_handGrabImg=null,_constructBtnCache={vis:null,on:null};
function handImg(which){if(which==='grab'){if(!_handGrabImg){_handGrabImg=new Image();_handGrabImg.src=HAND_GRAB_B64}return _handGrabImg}if(!_handOpenImg){_handOpenImg=new Image();_handOpenImg.src=HAND_OPEN_B64}return _handOpenImg}
function hasHammer(){return !!bestHammerId()}
function constructBtnEl(){let b=$('constructBtn');if(b)return b;const w=$('wrap');if(!w)return null;if(!$('constructFrame')){const fr=document.createElement('div');fr.id='constructFrame';w.appendChild(fr)}b=document.createElement('div');b.id='constructBtn';const im=document.createElement('img');im.src='__ASSET__images/martillo_construccion.png__';im.alt='Modo construcción';im.draggable=false;b.appendChild(im);b.onclick=()=>{toggleConstructMode()};w.appendChild(b);const t=document.createElement('div');t.id='constructTxt';t.textContent='MODO CONSTRUIR';w.appendChild(t);return b}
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
function campIconImg(){if(_campIconImg)return _campIconImg;const im=new Image();im.src='__ASSET__images/fogata_iconos.png__';_campIconImg=im;return im}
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
