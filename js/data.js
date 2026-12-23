/* data.js — Estado y datos: armas, dificultad, opciones y preferencias guardadas.
   Scripts clásicos con globales compartidas: cargar en el orden de index.html. */
/* ---------- ESTADO ---------- */
/* m=dinero al matar. Tipos: 0 normal, 1 corredor, 2 hinchado,
   3 tanque, 4 escupidor, 5 jefe. */
const ZT=[{hp:60,sp:[30,46],dmg:12,r:9,m:10},{hp:35,sp:[95,120],dmg:22,r:8,m:20},{hp:80,sp:[36,46],dmg:0,r:11,m:25},{hp:220,sp:[20,28],dmg:30,r:13,m:45},{hp:50,sp:[34,44],dmg:0,r:9,m:30},{hp:900,sp:[55,70],dmg:35,r:16,m:200},{hp:40,sp:[55,75],dmg:0,r:11,m:25}];
/* ---------- ARMAS ---------- */
/* n=nombre, dmg=daño por bala/perdigón, mag=cargador, spd=velocidad bala,
   rate=segundos entre disparos, spread=dispersión, pel=perdigones,
   rel=segundos de recarga, res=reserva inicial, price=precio en tienda,
   pierce=cuántos zombis extra perfora la bala (rifle). */
const WP=[{n:'PISTOLA',dmg:34,mag:12,spd:560,rate:.55,spread:.05,pel:1,rel:1.1,res:48,ammo:'balasPistola',hands:1,snd:'pistolShot'},{n:'ESCOPETA',dmg:55,mag:6,spd:520,rate:.7,spread:0,pel:2,rel:1.4,res:12,price:150,ammo:'cartuchosEscopeta',hands:2,snd:'shotgunShot'},{n:'SUBFUSIL',dmg:18,mag:30,spd:600,rate:.09,spread:.08,pel:1,rel:1.2,res:60,price:200,ammo:'balasSubfusil',hands:2,snd:'subShot'},{n:'RIFLE',dmg:70,mag:8,spd:800,rate:.9,spread:.02,pel:1,rel:1.5,res:16,price:250,pierce:2,ammo:'balasRifle',hands:2,snd:'rifleShot'} /* disparo del rifle = rifle-shot.ogg, su sonido propio (2026-12-12; la recarga sí sigue siendo la de la escopeta) */,{n:'PUÑO',dmg:7,mag:0,spd:0,rate:.42,spread:0,pel:0,rel:0,res:0,hands:0},{n:'REVÓLVER',dmg:45,mag:6,spd:620,rate:.6,spread:.04,pel:1,rel:1.3,res:24,ammo:'balasRevolver',hands:1,snd:'revolver_disparo'} /* el revólver lo llevo a una mano: la otra queda libre y el tooltip sale de aquí */,{n:'FUSIL DE CAZA',dmg:85,mag:5,spd:850,rate:1.1,spread:.02,pel:1,rel:1.6,res:15,pierce:1,ammo:'balasCaza',hands:2,snd:'fusil_caza_disparo'},{n:'AMETRALLADORA LIGERA',dmg:22,mag:60,spd:640,rate:.08,spread:.1,pel:1,rel:2,res:120,ammo:'balasLMG',hands:2,snd:'ametralladora_disparo'},{n:'PISTOLA DE BENGALAS',dmg:25,mag:1,spd:420,rate:1,spread:.03,pel:1,rel:1.2,res:6,ammo:'bengala',hands:2,ignite:1,snd:'bengala_disparo'},{n:'ESCOPETA RECORTADA',dmg:42,mag:2,spd:480,rate:.8,spread:.12,pel:3,rel:1.5,res:8,ammo:'cartuchosRecortada',hands:2,snd:'escopeta_recortada_disparo'},{n:'LANZALLAMAS',dmg:12,mag:100,spd:0,rate:.12,spread:0,pel:1,rel:2,res:100,ammo:'combustible',hands:2,kind:'flame',snd:'flame'},{n:'LANZACOHETES',dmg:300,mag:1,spd:380,rate:1.8,spread:.02,pel:1,rel:3,res:4,ammo:'cohete',hands:2,boom:150,snd:'rocket'},{n:'BALLESTA',dmg:60,mag:5,spd:700,rate:1,spread:.01,pel:1,rel:1.4,res:20,pierce:1,ammo:'flechas',hands:2,snd:'ballesta_disparo'}];
/* En supervivencia la reserva de cada arma es su munición en el inventario. */
function resOf(wi){if(!WP[wi]||!WP[wi].ammo)return 0;if(P&&P._ammoInf)return Infinity;return gameMode==='supervivencia'?invCount(WP[wi].ammo):P.res[wi]}
const WICON=['pistol','esc','smg','rif','fist','revolver','fusilCaza','ametralladora','bengalas','recortada','lanzallamas','lanzacohetes','ballesta'];
/* Arma -> su munición (loot de caja fuerte: siempre arma + su munición). */
const WEAPON_AMMO={pistol:'balasPistola',esc:'cartuchosEscopeta',smg:'balasSubfusil',rif:'balasRifle',revolver:'balasRevolver',fusilCaza:'balasCaza',ametralladora:'balasLMG',bengalas:'bengala',recortada:'cartuchosRecortada',lanzallamas:'combustible',lanzacohetes:'cohete',ballesta:'flechas'};
/* Rellena (o recorta) un array de armas a WP.length (partidas viejas de 5). */
function padArr(a,n){a=(a||[]).slice(0,n);while(a.length<n)a.push(0);return a}
/* Mejoras de armas (3 niveles cada una). dmg:+25%/nivel, mag:+50%/nivel, rel:-20%/nivel. */
const UPG=[{key:'dmg',n:'DAÑO',d:'+25% de daño por nivel',costs:[80,150,250]},{key:'mag',n:'CARGADOR',d:'+50% de balas por nivel',costs:[60,120,200]},{key:'rel',n:'RECARGA',d:'-20% de tiempo por nivel',costs:[60,120,200]}];
function effMag(wi){if(wi===11)return 1; /* lanzacohetes: UN solo cohete por carga, la mejora de cargador no lo sube  */return Math.round(WP[wi].mag*(1+0.5*(P&&P.upg?(P.upg.mag[wi]||0):0)))}
function effDmg(wi){return WP[wi].dmg*(1+0.25*(P&&P.upg?(P.upg.dmg[wi]||0):0))}
function effRel(wi){if(wi===11)return 3;if(wi===10)return 2; /* lanzacohetes 3 s y lanzallamas 2 s = lo que dura su sonido de recarga; la mejora de recarga no los acorta por debajo del sonido  */return WP[wi].rel*(1-0.2*(P&&P.upg?(P.upg.rel[wi]||0):0))}
/* Dificultad: multiplica velocidad, daño y vida de zombis y tamaño de oleada. */
const DIFF={FACIL:{sp:.8,dmg:.7,hp:.8,wv:.8},NORMAL:{sp:1,dmg:1,hp:1,wv:1},DIFICIL:{sp:1.25,dmg:1.3,hp:1.2,wv:1.25}};
let diff='NORMAL';
/* Volumen (0-1): vol = efectos de sonido, volMusic = música del menú; volAmb = sonido de ambiente (lluvia, tormenta, cueva). Ambos se guardan en localStorage y se cargan al abrir. */
let vol=.9,volMusic=.9,volAmb=.9,musicOn=true,ambG=null,ambOG=null,rainG=null;
function setMusic(on){musicOn=on;const b=$('musicBtn');if(b){b.textContent=on?'ENCENDIDA':'APAGADA';b.classList.toggle('on',on)}setMenuMusic()}
function setVol(v){vol=Math.max(0,Math.min(1,v));if(out)out.gain.value=mute?0:vol;const s=$('volSlider'),l=$('volLabel');if(s)s.value=Math.round(vol*100);if(l)l.textContent=Math.round(vol*100)+'%';saveVolPrefs()}
function setVolMusic(v){volMusic=Math.max(0,Math.min(1,v));if(outMusic)outMusic.gain.value=mute?0:volMusic;const s=$('volMusicSlider'),l=$('volMusicLabel');if(s)s.value=Math.round(volMusic*100);if(l)l.textContent=Math.round(volMusic*100)+'%';saveVolPrefs();setMenuMusic()}
function setVolAmb(v){volAmb=Math.max(0,Math.min(1,v));if(typeof outAmb!=='undefined'&&outAmb)outAmb.gain.value=mute?0:volAmb;const s=$('volAmbSlider'),l=$('volAmbLabel');if(s)s.value=Math.round(volAmb*100);if(l)l.textContent=Math.round(volAmb*100)+'%';saveVolPrefs();if(typeof setCaveAmbience==='function')setCaveAmbience();if(typeof setBunkerAmbience==='function')setBunkerAmbience();if(typeof cricketsTick==='function')cricketsTick()}
function saveVolPrefs(){try{if(typeof localStorage!=='undefined'){localStorage.setItem('ultima_oleada_vol',String(vol));localStorage.setItem('ultima_oleada_volMusic',String(volMusic));localStorage.setItem('ultima_oleada_volAmb',String(volAmb))}}catch(e){}}
function loadVolPrefs(){try{if(typeof localStorage!=='undefined'){const s=localStorage.getItem('ultima_oleada_vol');if(s!==null){const v=parseFloat(s);if(isFinite(v))vol=Math.max(0,Math.min(1,v))}const m=localStorage.getItem('ultima_oleada_volMusic');if(m!==null){const v=parseFloat(m);if(isFinite(v))volMusic=Math.max(0,Math.min(1,v))}const a=localStorage.getItem('ultima_oleada_volAmb');if(a!==null){const v=parseFloat(a);if(isFinite(v))volAmb=Math.max(0,Math.min(1,v))}}}catch(e){}}
/* Sonido de lluvia en bucle con CANDADO: solo este controlador toca rainG.
   La lluvia va por su propio canal directo a la salida (sin pasar por el
   compresor compartido de efectos/truenos), y el watchdog del loop principal
   reaplica su volumen cada frame. Solo se calla si deja de llover, al entrar
   a un subterráneo, al salir al menú o al morir (y con mute/volumen 0). */
function rainShouldSound(){if(typeof sleepMute!=='undefined'&&sleepMute)return false;if(typeof weather==='undefined'||(weather!=='rain'&&!(typeof rainFade!=='undefined'&&rainFade>0.02)))return false;if(typeof inCave!=='undefined'&&inCave)return false;if(mute||volAmb<=0)return false;if(typeof st!=='undefined'&&(st==='menu'||st==='dead'||st==='dying'))return false;if(typeof P!=='undefined'&&P&&(P.dead||P.dying))return false;return true}
let rainAmb=null,rainFileBad=false,rainTryT=0;
/* Dentro de la habitacion de pruebas no toco el bucle de lluvia:
   el ambiente que sonaba fuera sigue sonando dentro y al salir el
   controlador retoma con el clima restaurado, sin duplicar nada. */
function setRainSound(){if(typeof inTestZone!=='undefined'&&inTestZone)return;const should=rainShouldSound();const _rv=((typeof rainCatP==='function')?rainCatP().vol:1)*((typeof rainFadeE==='function')?rainFadeE():1);/* volumen al ritmo del fundido de la lluvia */const target=should?0.16*volAmb*_rv:0;/* volumen segun categoria: llovizna suave, tormenta mas fuerte sin saturar */
 /* Lluvia real Rain1 (audio/ambient): bucle con volumen de ambiente. Si el
    archivo no carga, se cae al ruido generado por WebAudio. */
 if(!rainFileBad&&typeof Audio!=='undefined'&&typeof RAIN_AMB!=='undefined'){try{if(!rainAmb){rainAmb=new Audio(RAIN_AMB);rainAmb.loop=true;rainAmb.preload='auto';rainAmb.onerror=()=>{rainFileBad=true}}rainAmb.volume=should?Math.min(1,.85*volAmb*_rv):0;if(should){if(rainAmb.paused&&Date.now()-rainTryT>600){rainTryT=Date.now();const p=rainAmb.play();if(p&&p.catch)p.catch(()=>{})}}else if(!rainAmb.paused)rainAmb.pause();if(rainG)rainG.gain.value=0;return}catch(e){rainFileBad=true}}
 if(target>0&&(!AC||!rainG)){try{ac()}catch(e){}}if(!AC||!rainG)return;if(target>0&&AC.state!=='running'){try{const p=AC.resume();if(p&&p.catch)p.catch(()=>{})}catch(e){}}const now=AC.currentTime;try{rainG.gain.cancelScheduledValues(now);rainG.gain.setTargetAtTime(target,now,.05)}catch(e){rainG.gain.value=target}}
/* Revivir el audio al volver a la pestaña o al programa: al cambiar de
   ventana el navegador puede suspender o interrumpir el AudioContext
   (y pausar bucles de ambiente), y antes mi recuperación solo llamaba
   ac() y la lluvia: si ese resume() era rechazado por llegar sin
   gesto, si el contexto quedaba cerrado o si un bucle (cueva, fogata,
   horno) quedaba pausado, el sonido no volvía nunca hasta cerrar el
   juego. Ahora: si el contexto está cerrado lo reconstruyo entero,
   reanudo con reintento, y relanzo cada bucle según el estado del
   juego (cada controlador decide si debe sonar; no duplico nada
   porque todos comprueban paused antes de play). */
let _audioReviveT=0;
function reviveAudio(force){
 try{
  const now=Date.now();
  if(!force&&now-_audioReviveT<800)return;
  _audioReviveT=now;
  if(typeof AC!=='undefined'&&AC&&AC.state==='closed'){
   /* contexto muerto (p. ej. cambio de dispositivo de audio): lo
      reconstruyo desde cero y olvido los nodos del viejo */
   AC=null;out=outMusic=outAmb=null;ambG=ambOG=rainG=null;
   try{_nzBuf=null}catch(e){}
   try{_bkAmb=null}catch(e){}
  }
  try{ac()}catch(e){}
  if(typeof AC!=='undefined'&&AC&&AC.state!=='running'){
   try{const p=AC.resume();if(p&&p.catch)p.catch(()=>{})}catch(e){}
   setTimeout(()=>{try{
    if(AC&&AC.state!=='running'&&!document.hidden){
     const q=AC.resume();if(q&&q.catch)q.catch(()=>{});
    }}catch(e){}},350);
  }
  if(typeof setRainSound==='function')setRainSound();
  if(typeof cricketsTick==='function')cricketsTick();
  if(typeof seaTick==='function')seaTick();
  if(typeof setCaveAmbience==='function')setCaveAmbience();
  if(typeof setBunkerAmbience==='function')setBunkerAmbience();
  if(typeof campfireSoundTick==='function')campfireSoundTick();
  if(typeof furnaceSoundTick==='function')furnaceSoundTick();
  try{
   if(typeof cineAudio!=='undefined'&&cineAudio){
    if(typeof window!=='undefined'&&window.__cineActive){
     /* Solo revivo la musica pirata dentro de su cinematica. */
     if(cineAudio.paused){const p=cineAudio.play();if(p&&p.catch)p.catch(()=>{})}
    }else if(!cineAudio.paused){
     /* Fuera de la intro nunca debe sonar: si quedo sonando al
        cargar partida o volver al menu, la corto y la rebobino. */
     cineAudio.pause();try{cineAudio.currentTime=0}catch(e){}
    }
   }}catch(e){}
 }catch(e){}
}
function unlockAudio(){reviveAudio(true)}
/* Vigilante: si el contexto se suspende con la pestaña visible
   (cambio de dispositivo, otro programa tomando el audio), lo
   reanudo solo en menos de un segundo, sin esperar un clic. */
let _audioWatchT=0;
function audioWatchdog(){
 try{
  const now=Date.now();
  if(now-_audioWatchT<1000||document.hidden)return;
  _audioWatchT=now;
  if(typeof AC!=='undefined'&&AC&&AC.state!=='running')reviveAudio(false);
  else if(typeof caveAmb!=='undefined'&&caveAmb&&caveAmb.paused&&typeof setCaveAmbience==='function')setCaveAmbience();
 }catch(e){}
}
try{document.addEventListener('pointerdown',unlockAudio,{passive:true});document.addEventListener('keydown',unlockAudio);document.addEventListener('touchstart',unlockAudio,{passive:true});document.addEventListener('visibilitychange',()=>{if(!document.hidden)unlockAudio()});addEventListener('focus',unlockAudio);addEventListener('pageshow',unlockAudio)}catch(e){}
function setClockVisible(v){clockVisible=v;$('clock').hidden=!v;try{if(typeof localStorage!=='undefined')localStorage.setItem('ultima_oleada_clock',v?'1':'0')}catch(e){}const b=$('clockBtn');if(b){b.textContent=v?'VISIBLE':'OCULTO';b.classList.toggle('on',v)}}
/* Tab: muestra u oculta TODA la interfaz en partida (barras, arma,
   contadores, reloj, barra rápida y distintivos), no solo el reloj. */
let uiVisible=true;
function setUiVisible(v){uiVisible=v;try{const c=$('wrap').classList;if(v)c.remove('ui-hidden');else c.add('ui-hidden')}catch(e){}}
function loadClockPref(){try{if(typeof localStorage!=='undefined'){const s=localStorage.getItem('ultima_oleada_clock');if(s!==null)clockVisible=s==='1'}}catch(e){}}
/* ---------- PANTALLA: ventana/pantalla completa y resolución ---------- */
const DISP_RES=[['auto','AUTOMÁTICA'],['1280x720','1280×720'],['1600x900','1600×900'],['1920x1080','1920×1080'],['2560x1440','2560×1440']];
let dispFull=false,dispRes='auto';
function loadDispPref(){try{const s=storageGet('ultima_oleada_display');if(s){const d=JSON.parse(s);dispFull=!!d.full;if(DISP_RES.some(r=>r[0]===d.res))dispRes=d.res}}catch(e){}}
function saveDispPref(){try{storageSet('ultima_oleada_display',JSON.stringify({full:dispFull,res:dispRes}))}catch(e){}}
function syncDispUI(){const m=$('dispModeBtn'),r=$('dispResBtn');if(m){m.textContent=dispFull?'PANTALLA COMPLETA':'VENTANA';m.classList.toggle('on',dispFull)}if(r){const f=DISP_RES.find(x=>x[0]===dispRes);r.textContent=f?f[1]:'AUTOMÁTICA'}}
function applyDisplay(fromClick){const w=$('wrap');const res=DISP_RES.find(x=>x[0]===dispRes);
 if(typeof window!=='undefined'&&window.electronDisplay){window.electronDisplay.set(dispFull,res&&dispRes!=='auto'?+dispRes.split('x')[0]:0,res&&dispRes!=='auto'?+dispRes.split('x')[1]:0)}
 else{if(dispFull&&fromClick){try{const p=document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen();if(p&&p.catch)p.catch(()=>{})}catch(e){}}
  if(!dispFull&&typeof document!=='undefined'&&document.fullscreenElement){try{document.exitFullscreen()}catch(e){}}
  if(w){if(dispRes==='auto'||dispFull){w.style.width='';w.style.height=''}else{const rw=+dispRes.split('x')[0],rh=+dispRes.split('x')[1];w.style.width=Math.min(rw,window.innerWidth)+'px';w.style.height=Math.min(rh,window.innerHeight)+'px'}}}
 syncDispUI();setTimeout(()=>{fitView()},60)}
function initDisplay(){loadDispPref();syncDispUI();const m=$('dispModeBtn'),r=$('dispResBtn');
 if(m)m.onclick=()=>{dispFull=!dispFull;saveDispPref();applyDisplay(true)};
 if(r)r.onclick=()=>{const i=DISP_RES.findIndex(x=>x[0]===dispRes);dispRes=DISP_RES[(i+1)%DISP_RES.length][0];saveDispPref();applyDisplay(true)};
 if(typeof window!=='undefined'&&window.addEventListener){window.addEventListener('resize',()=>{fitView()});if(document.addEventListener)document.addEventListener('fullscreenchange',()=>{fitView()})}
 applyDisplay(false);fitView()}
function setDiff(d,silent){diff=d;const map={FACIL:'diffEasy',NORMAL:'diffNormal',DIFICIL:'diffHard'};['diffEasy','diffNormal','diffHard'].forEach(id=>{const b=$(id);if(b)b.classList.toggle('on',id===map[d])});if(!silent)toast('Dificultad: '+d)}
/* ---------- OPCIONES NUEVAS (v2026-11-24, Parte B) ---------- */
/* Solo se aplican al iniciar una NUEVA partida: en pausa se muestran
   deshabilitadas (las bloquea setNewOptsLocked, desde openOptions).
   Se guardan en localStorage con el mismo patrón que saveVolPrefs. */
let hordeDensity=10;    /* 1-50, 10 = lo actual */
let resQty=5;           /* 1-10, 5 = lo actual */
let dynWx=3;            /* 1-5, 3 = lo actual */
let zombieDist='uniforme'; /* 'uniforme' | 'personaje' */
let newOptsLocked=false;
const DIST_OPTS=['uniforme','personaje'];
/* Rectángulo de la ciudad en tiles (el mismo que usan findBiomeSpawn y
   buildMap en world.js: x 200-450, y 50-200). Se duplica aquí como
   constante para no tocar world.js. */
const CITY_RECT={x0:200,x1:450,y0:50,y1:200};
function saveNewOpts(){try{if(typeof localStorage!=='undefined'){localStorage.setItem('ultima_oleada_hordeDensity',String(hordeDensity));localStorage.setItem('ultima_oleada_resQty',String(resQty));localStorage.setItem('ultima_oleada_dynWx',String(dynWx));localStorage.setItem('ultima_oleada_zombieDist',zombieDist)}}catch(e){}}
function loadNewOpts(){try{if(typeof localStorage!=='undefined'){const d=parseInt(localStorage.getItem('ultima_oleada_hordeDensity'),10);if(isFinite(d))hordeDensity=Math.max(1,Math.min(50,d));const r=parseInt(localStorage.getItem('ultima_oleada_resQty'),10);if(isFinite(r))resQty=Math.max(1,Math.min(10,r));const w=parseInt(localStorage.getItem('ultima_oleada_dynWx'),10);if(isFinite(w))dynWx=Math.max(1,Math.min(5,w));const s=localStorage.getItem('ultima_oleada_zombieDist');if(DIST_OPTS.includes(s))zombieDist=s}}catch(e){}}
function setHordeDensity(v){if(newOptsLocked)return;hordeDensity=Math.max(1,Math.min(50,Math.round(v)||10));saveNewOpts();syncNewOptsUI()}
function setResQty(v){if(newOptsLocked)return;resQty=Math.max(1,Math.min(10,Math.round(v)||5));saveNewOpts();syncNewOptsUI()}
function setDynWx(v){if(newOptsLocked)return;dynWx=Math.max(1,Math.min(5,Math.round(v)||3));saveNewOpts();syncNewOptsUI()}
function setZombieDist(v){if(newOptsLocked)return;if(!DIST_OPTS.includes(v))return;zombieDist=v;saveNewOpts();syncNewOptsUI()}
/* Refresca etiquetas, botones y bloqueo de los 4 ajustes nuevos. */
function syncNewOptsUI(){const set=(id,t)=>{const e=$(id);if(e)e.textContent=t};set('densLabel',String(hordeDensity));set('resLabel',String(resQty));set('wxLabel',String(dynWx));const dm={uniforme:'distUniforme',personaje:'distPersonaje'};DIST_OPTS.forEach(k=>{const b=$(dm[k]);if(b)b.classList.toggle('on',k===zombieDist)});const dis=newOptsLocked;['densMinus','densPlus','resMinus','resPlus','wxMinus','wxPlus','distUniforme','distPersonaje'].forEach(id=>{const b=$(id);if(b)b.disabled=dis});['optRowDens','optRowRes','optRowWx','optRowDist'].forEach(id=>{const r=$(id);if(r)r.classList.toggle('disabled',dis)});const n=$('optNewNote');if(n)n.hidden=!dis}
function setNewOptsLocked(v){newOptsLocked=!!v;syncNewOptsUI()}
/* ---------- ACCESIBILIDAD (2026-12-10, pestaña OTROS) ----------
   Iconos de ayuda: APAGADO por defecto (solo salen si
   se activan). Texto más grande escala la interfaz (clase en #wrap que
   sube --u). Reducir destellos limita el flash del rayo y reducir
   vibración limita el shake; ambos topes se aplican en el loop de
   main.js antes de renderizar, sin tocar renderer/combat. */
let accHelp=false,accBigText=false,accReduceFlash=false,accReduceShake=false;
let dmgNumPlayerOn=true,dmgNumEnemyOn=true; /* numeros de dano visibles por defecto */
const ACC_KEYS={help:'ultima_oleada_acc_help',bigText:'ultima_oleada_acc_bigtext',reduceFlash:'ultima_oleada_acc_flash',reduceShake:'ultima_oleada_acc_shake',dmgP:'ultima_oleada_dmgnum_player',dmgE:'ultima_oleada_dmgnum_enemy'};
function accVal(k){return k==='help'?accHelp:k==='bigText'?accBigText:k==='reduceFlash'?accReduceFlash:k==='dmgP'?dmgNumPlayerOn:k==='dmgE'?dmgNumEnemyOn:accReduceShake}
function loadAccOpts(){try{if(typeof localStorage==='undefined')return;accHelp=localStorage.getItem(ACC_KEYS.help)==='1';accBigText=localStorage.getItem(ACC_KEYS.bigText)==='1';accReduceFlash=localStorage.getItem(ACC_KEYS.reduceFlash)==='1';accReduceShake=localStorage.getItem(ACC_KEYS.reduceShake)==='1';dmgNumPlayerOn=localStorage.getItem(ACC_KEYS.dmgP)!=='0';dmgNumEnemyOn=localStorage.getItem(ACC_KEYS.dmgE)!=='0'}catch(e){}applyAccOpts()}
function applyAccOpts(){try{const w=$('wrap');if(w)w.classList.toggle('big-text',accBigText)}catch(e){}syncAccUI()}
function syncAccUI(){const map={help:'accHelpBtn',bigText:'accBigTextBtn',reduceFlash:'accFlashBtn',reduceShake:'accShakeBtn',dmgP:'dmgPlayerBtn',dmgE:'dmgEnemyBtn'};for(const k in map){const b=$(map[k]);if(b){const on=accVal(k);b.textContent=on?'SÍ':'NO';b.classList.toggle('on',on)}}}
function setAccOpt(k,on){on=!!on;if(k==='help')accHelp=on;else if(k==='bigText')accBigText=on;else if(k==='reduceFlash')accReduceFlash=on;else if(k==='reduceShake')accReduceShake=on;else if(k==='dmgP')dmgNumPlayerOn=on;else if(k==='dmgE')dmgNumEnemyOn=on;else return;try{if(typeof localStorage!=='undefined')localStorage.setItem(ACC_KEYS[k],on?'1':'0')}catch(e){}applyAccOpts()}
/* ---------- FÓRMULA DE DENSIDAD DE HORDAS ---------- */
/* waveTotal base = (6+n*4) * DIFF.wv. La densidad multiplica ese total:
     mult(n) = (d/10) ^ (1 + 0.12*(n-1))
   d=10 → mult=1 siempre (comportamiento actual).
   d=50 → mult(1)=5 (oleada 1: 50 zombis en Normal), y el exponente hace
     que la diferencia se amplíe con las oleadas: mult(5)≈10.8 (281),
     mult(10)≈28.4 (1308). Crecimiento exponencial en n, no fijo.
   d=1  → mult(1)=0.1 (oleada 1: 1 zombi); el mínimo de 1 zombi por
     oleada (en startWave) evita oleadas vacías en densidades bajas. */
function densityMult(n){return Math.pow(hordeDensity/10,1+0.12*(n-1))}
/* Cantidad de recursos: en 5 se coloca toda la lista; en 1, el 20%;
   en 10, el doble (limitado al total de la lista). Mínimo 1. */
function resCount(total){return Math.max(1,Math.min(total,Math.round(total*resQty/5)))}
/* ---------- TIENDA ---------- */
/* w=índice del arma en WP (solo para armas); el resto son consumibles. */
const SHOP=[{id:'esc',n:'ESCOPETA',d:'2 balas · cerca y fuerte',p:150,w:1,cat:'wpn'},{id:'smg',n:'SUBFUSIL',d:'muy rápido · 30 balas',p:200,w:2,cat:'wpn'},{id:'rif',n:'RIFLE',d:'mucho daño · perfora zombis',p:250,w:3,cat:'wpn'},{id:'ammo',n:'MUNICIÓN',d:'+2 cargadores del arma actual',p:20,cat:'ammo'},{id:'med',n:'VENDA',d:'Cura el 30% de vida',p:40,cat:'heal'},{id:'med2',n:'BOTIQUÍN',d:'Cura toda la vida y quita la radiación y el veneno',p:70,cat:'heal'},{id:'arm',n:'CHALECO ANTIBALAS',d:'-25% de daño recibido',p:100,cat:'arm'},{id:'lamp',n:'LINTERNA',d:'Ilumina el entorno. Equípala en alguna mano.',p:80,cat:'gear'},{id:'boots',n:'BOTAS DE EXPLORADOR',d:'Correr gasta 30% menos y va 10% más rápido',p:120,cat:'gear'},{id:'coffee',n:'TERMO DE CAFÉ',d:'Rellena la resistencia al instante',p:30,cat:'gear'}];
/* --- COFRES (sistema dinámico) ---
   Tipos de cofre y botines como DATOS: para añadir un cofre nuevo se
   añade una entrada a CHEST_TYPES y, si hace falta, botines a
   CHEST_LOOT. Nada de lógica manual por cofre. */
/* Botín de cofre de cueva en 3 rangos: solo objetos lógicos de hallar en
   una cueva (minerales, herramientas, antorchas, restos de exploradores).
   Nada de frutas ni comida. */
const CHEST_LOOT_TIERS=[
 [ /* comunes */
  {id:'piedra',n:3,w:16},{id:'carbon',n:2,w:14},{id:'yesca',n:2,w:12},
  {id:'menaCobre',n:2,w:14},{id:'antorcha',n:1,w:10},{id:'dinero',n:15,w:12},
 ],
 [ /* normales */
  {id:'menaHierro',n:2,w:14},{id:'menaPlata',n:1,w:10},{id:'cristalCuarzo',n:1,w:8},
  {id:'picoPiedra',n:1,w:8},{id:'picoCobre',n:1,w:7},{id:'hachaPiedra',n:1,w:7},
  {id:'balasPistola',n:12,w:8},{id:'cartuchosEscopeta',n:4,w:5},{id:'balasSubfusil',n:15,w:5},{id:'balasRevolver',n:12,w:5},{id:'flechas',n:10,w:5},{id:'balasCaza',n:6,w:4},{id:'combustible',n:30,w:4},{id:'dinero',n:40,w:10},
 ],
 [ /* raros */
  {id:'menaOro',n:2,w:12},{id:'obsidiana',n:1,w:9},{id:'picoHierro',n:1,w:9},{id:'hachaHierro',n:1,w:3},{id:'hachaAcero',n:1,w:1}, /* hachas raras en cofres (cajas de herramientas, 2026-12-13) */
  {id:'picoPlata',n:1,w:7},{id:'lamp',n:1,w:7},{id:'balasRifle',n:6,w:6},{id:'revolver',n:1,w:4},{id:'machete',n:1,w:4},{id:'ballesta',n:1,w:3},{id:'katana',n:1,w:2},{id:'balasLMG',n:20,w:4},{id:'cohete',n:2,w:2},{id:'flechas',n:20,w:3},{id:'trapo',n:1,w:5},{id:'diamante',n:1,w:3},{id:'cascoMilitar',n:1,w:3},{id:'dinero',n:100,w:9},
 ],
];
const CHEST_TYPES={
 madera:{name:'Cofre de madera',key:'llave_cobre',keyName:'llave de cobre',rolls:[1,3]},
};
/* Contenido del cofre: 9 ranuras (3x3), cantidad totalmente aleatoria:
   a veces vacío (poco), a veces 2-3, a veces más. Una vez generado no se
   vuelve a llenar nunca. */
function rollChestContents(chest){if(typeof armasChestSlots==='function'){const _au=armasChestSlots(chest);if(_au)return _au}
 const size=(typeof curCave!=='undefined'&&curCave)?curCave.size:2;
 let tw=size>=4?[.48,.36,.16]:size===3?[.55,.33,.12]:[.62,.30,.08];
 if(chest&&chest.type>=2)tw=[tw[0]-.08,tw[1]+.02,tw[2]+.06];
 let tier=0;{let r=rnd();for(let i=0;i<3;i++){r-=tw[i];if(r<=0){tier=i;break}}}
 const CW=[.07,.12,.20,.22,.16,.10,.06,.04,.02,.01];
 let n=0;{let r=rnd();for(let i=0;i<10;i++){r-=CW[i];if(r<=0){n=i;break}}}
 const slots=Array(9).fill(null);
 const pos=[0,1,2,3,4,5,6,7,8].sort(()=>rnd()-.5);
 /* Curación en cofres de cueva por dificultad (2026-12-13): cada cofre
    sortea si trae curación — FÁCIL 70% (rango 60-80), NORMAL 50%
    (40-59), DIFÍCIL 25% (15-40). Si sale: venda 75% / botiquín 25%
    (botiquín más raro), x1, en una ranura sin quitar el resto del
    botín (solo si el cofre salía llenísimo de 9, el botín baja a 8). */
 const healP={FACIL:.70,NORMAL:.50,DIFICIL:.25}[typeof diff!=='undefined'?diff:'NORMAL']||.50;
 let pi=0;
 if(rnd()<healP){slots[pos[pi++]]={id:rnd()<.75?'med':'med2',n:1};if(n>8)n=8}
 for(let i=0;i<n;i++){
  const t=(tier>0&&rnd()<0.25)?tier-1:tier;
  /* En supervivencia el cofre no trae dinero: sale del sorteo y su
     peso se reparte entre el resto del botin. */
  const pool=(typeof gameMode!=='undefined'&&gameMode==='supervivencia')?CHEST_LOOT_TIERS[t].filter(l=>l.id!=='dinero'):CHEST_LOOT_TIERS[t];
  const total=pool.reduce((a,l)=>a+l.w,0);
  let r=rnd()*total;for(const l of pool){r-=l.w;if(r<=0){slots[pos[pi+i]]={id:l.id,n:l.n};break}}
 }
 return slots;
}
let chestOpenAt=null;
/* Mini inventario genérico (cofre de cueva, caja fuerte y maletín de
   ruinas): clic izquierdo toma todo el montón, clic derecho de a 1,
   botón TOMAR TODO abajo. Lo que no quepa se queda, sin perder objetos;
   si el inventario está lleno sale un tooltip encima del cartel. */
let miniInv=null; /* {title,slots,onChange} */
let chestSel=-1,chestDrag=null; /* seleccion y arrastre del contenedor */
function chestKey(i,j){return (curCave?(curCave.guaranteed?curCave.idx+':'+curFloor:curCave.idx):0)+','+i+','+j}
function openMiniInv(title,slots,onChange){
 /* Contenedor de una partida vieja con dinero guardado: en
    supervivencia esa ranura se retira al abrirlo, sin sumar nada.
    El resto del contenido queda intacto. */
 if(typeof gameMode!=='undefined'&&gameMode==='supervivencia'&&Array.isArray(slots))
  for(let i=0;i<slots.length;i++)if(slots[i]&&slots[i].id==='dinero')slots[i]=null;
 miniInv={title:title,slots:slots,onChange:onChange||null};chestSel=-1;chestDrag=null;
 if(typeof hideGameTooltips==='function')hideGameTooltips();
 const t=document.getElementById('chestTitle');if(t)t.textContent=title;
 hideChestFullTip();hideChestTip();renderChestInv();
 const el=document.getElementById('chestInv');if(el)el.hidden=false;
}
function openChestInv(i,j){
 const k=chestKey(i,j);
 if(!chestState[k]||!chestState[k].slots)chestState[k]={open:1,slots:rollChestContents(curChestMap[i+','+j])};
 chestOpenAt=[i,j];
 openMiniInv('COFRE',chestState[k].slots,null);
}
function hideChestTip(){const el=document.getElementById('chestTip');if(el)el.hidden=true}
function closeChestInv(){chestOpenAt=null;miniInv=null;hideChestFullTip();hideChestTip();const el=document.getElementById('chestInv');if(el)el.hidden=true}
let _chestTipT=null;
function showChestFullTip(msg){const el=document.getElementById('chestFullTip');if(!el)return;
 el.textContent=msg||'INVENTARIO LLENO, DEBES DESCARTAR ALGO';el.hidden=false;
 if(_chestTipT)clearTimeout(_chestTipT);_chestTipT=setTimeout(()=>{el.hidden=true},2600)}
function hideChestFullTip(){const el=document.getElementById('chestFullTip');if(el)el.hidden=true}
function renderChestInv(){
 hideChestTip();
 const g=document.getElementById('chestGrid');if(!g||!miniInv)return;
 const slots=miniInv.slots||[];
 g.innerHTML='';
 slots.forEach((s,idx)=>{
  const d=document.createElement('div');d.className='inv-slot'+(s?'':' empty')+(idx===chestSel?' chest-sel':'');d.dataset.chest=idx;
  if(s){const cv=document.createElement('canvas');cv.width=64;cv.height=40;d.appendChild(cv);
   if(s.id==='dinero'){const c=cv.getContext('2d');c.fillStyle='#d9b13b';c.beginPath();c.arc(32,20,11,0,6.3);c.fill();c.fillStyle='#8a6a10';c.font='bold 13px sans-serif';c.textAlign='center';c.fillText('$',32,25)}
   else if(s.id==='balas'){drawShopIcon(cv,'balasPistola')} /* contenedor viejo: son balas de pistola y se nombran asi */
   else drawShopIcon(cv,s.id);
   if(s.n>1){const ct=document.createElement('span');ct.className='inv-count';ct.textContent='x'+s.n;d.appendChild(ct)}
   /* Sin title nativo (info de Windows): tooltip del propio juego,
      mismo estilo que el inventario normal, al pasar el cursor. */
   d.onmouseover=()=>{const tip=document.getElementById('chestTip');if(!tip)return;
    const it=s.id==='dinero'?{n:'DINERO',d:'Dinero para la tienda'}:s.id==='balas'?{n:'BALAS DE PISTOLA',d:'Munición para la pistola'}:hbItem(s.id);
    tip.innerHTML='<span class="hb-tip-title"><b>'+it.n+(s.n>1?' x'+s.n:'')+'</b></span><span class="hb-tip-desc">'+itemDescHTML(it.d||'')+'</span>'+(it.hands?'<span class="hb-tip-hands">'+it.hands+'</span>':'');
    placeItemTip(tip,d,document.getElementById('chestInv'))};
   d.onmouseout=()=>hideChestTip();
   /* Clic simple solo selecciona; doble clic pasa el monton al
      inventario; clic derecho de a 1; arrastrar lo lleva a donde
      lo suelte (inventario, barra u otra ranura del contenedor). */
   d.onclick=e=>{e.stopPropagation();chestSel=idx;renderChestInv()};
   d.ondblclick=e=>{e.preventDefault();e.stopPropagation();takeChestSlot(idx,Infinity)};
   d.onmousedown=e=>{if(e.button!==0)return;chestDrag={idx:idx,id:s.id,x:e.clientX,y:e.clientY,moved:false};e.preventDefault()};
   d.oncontextmenu=e=>{e.preventDefault();e.stopPropagation();takeChestSlot(idx,1)};
  }
  g.appendChild(d);
 });
}
/* Toma hasta `count` unidades de una ranura; devuelve cuántas tomó.
   Si no cabe (o ya tienes ese objeto único), no pierde nada y avisa. */
function takeChestSlot(idx,count){
 if(!miniInv)return 0;
 const s=miniInv.slots[idx];if(!s)return 0;
 const want=Math.min(count===undefined?Infinity:count,s.n);
 let took=0;
 if(s.id==='dinero'){money+=want;took=want;sPickup('money');itemFeed('money',want)}
 else if(s.id==='balas'){if(gameMode==='supervivencia'){if(!invCanAdd('balasPistola')){showChestFullTip();return 0}invAdd('balasPistola',want)}else P.res[0]+=want;took=want;sPickup('balasPistola');itemFeed('balasPistola',want)}
 else{
  if(typeof isUniqueId==='function'&&isUniqueId(s.id)&&invHas(s.id)){showChestFullTip('YA TIENES '+hbItem(s.id).n);return 0}
  if(!invCanAdd(s.id)){showChestFullTip();return 0}
  /* Si cabe parcial (no apilables con pocas ranuras libres), entra
     solo lo que cabe y el resto se queda en el contenedor. */
  const _before=invCount(s.id);invAdd(s.id,want);took=invCount(s.id)-_before;
  if(took<=0){showChestFullTip();return 0}
  itemFeed(s.id,took);sPickup(s.id);if(took<want)showChestFullTip();
 }
 s.n-=took;if(s.n<=0)miniInv.slots[idx]=null;
 if(took>0)hideChestFullTip();
 if(miniInv.onChange)miniInv.onChange();
 renderChestInv();
 return took;
}
/* Depositar una pila del inventario en el contenedor abierto:
   fusiona con la pila igual si es apilable o usa la ranura soltada /
   primera libre; si no hay espacio no se mueve nada. */
function depositToChest(invIdx,targetIdx){
 if(!miniInv||!inv[invIdx])return false;
 const src=inv[invIdx],slots=miniInv.slots;
 let dst=-1;
 if(targetIdx>=0&&slots[targetIdx]&&slots[targetIdx].id===src.id&&hbStackable(src.id))dst=targetIdx;
 else if(targetIdx>=0&&!slots[targetIdx])dst=targetIdx;
 else if(hbStackable(src.id))dst=slots.findIndex(x=>x&&x.id===src.id);
 if(dst<0)dst=slots.findIndex(x=>!x);
 if(dst<0){showChestFullTip('CONTENEDOR LLENO');if(typeof sErr==='function')sErr();return false}
 if(slots[dst])slots[dst].n+=src.n;else slots[dst]={id:src.id,n:src.n};
 inv[invIdx]=null;syncInv();if(miniInv.onChange)miniInv.onChange();
 renderChestInv();if(typeof renderInventory==='function'&&invOpen)renderInventory();
 sPickup(src.id);return true;
}
try{
 addEventListener('mousemove',e=>{if(!chestDrag)return;
  if(Math.hypot(e.clientX-chestDrag.x,e.clientY-chestDrag.y)>6){chestDrag.moved=true;
   if(typeof dragId!=='undefined'){dragId=chestDrag.id;if(typeof hbGhostShow==='function')hbGhostShow(e.clientX,e.clientY)}}});
 addEventListener('mouseup',e=>{if(!chestDrag)return;
  const d=chestDrag;chestDrag=null;
  if(typeof dragId!=='undefined')dragId=null;
  if(typeof hbGhostHide==='function')hbGhostHide();
  if(!d.moved||!miniInv)return;
  const t=e.target;
  const chestEl=t.closest&&t.closest('#chestGrid .inv-slot');
  if(chestEl){const ti=+chestEl.dataset.chest;
   if(ti!==d.idx){const a=miniInv.slots[d.idx],b=miniInv.slots[ti];
    if(a&&b&&a.id===b.id&&hbStackable(a.id)){b.n+=a.n;miniInv.slots[d.idx]=null}
    else{miniInv.slots[ti]=a;miniInv.slots[d.idx]=b||null}
    if(miniInv.onChange)miniInv.onChange();renderChestInv()}
   return}
  if(t.closest&&(t.closest('#inventory')||t.closest('#hotbar')))takeChestSlot(d.idx,Infinity);
 });
}catch(e){}
function takeAllChest(){
 if(!miniInv)return;
 let left=false;
 for(let i=0;i<miniInv.slots.length;i++){
  if(!miniInv.slots[i])continue;
  takeChestSlot(i,Infinity);
  if(miniInv.slots[i])left=true;
 }
 if(left)showChestFullTip();
}
try{
 const _ta=document.getElementById('chestTakeAll');
 if(_ta)_ta.onclick=e=>{e.stopPropagation();takeAllChest()};
 document.addEventListener('keydown',e=>{
  if(e.code==='Escape'&&miniInv){e.preventDefault();e.stopPropagation();closeChestInv()}
 });
 document.addEventListener('mousedown',e=>{
  if(!miniInv)return;
  const el=document.getElementById('chestInv');
  if(el&&!el.hidden&&!(e.target&&el.contains(e.target))&&
     !(e.target.closest&&(e.target.closest('#inventory')||e.target.closest('#hotbar'))))closeChestInv();
 },true);
}catch(e){}

/* ---------- BOTÍN DE RUINAS (solo con E, 2026-12-09) ----------
   Costal/bolsa: un solo tipo, directo con E + cartel crema.
   Caja fuerte/maletín/caneca de basura: mini inventario con varios
   objetos; la caneca trae basura util y no desaparece al revisarla
   ni al vaciarla. El estado persiste en ruinLoot (save.js): no hay
   rebotín al recargar. */
function ruinKey(i,j){return i+','+j}
/* Solo botín directo (costal/bolsa): al recogerlo vuelve a suelo de
   ruinas. Los contenedores (caja/maletín/caneca) NUNCA pasan por
   aquí: persisten en el mundo y se reabren aunque estén vacíos. */
function ruinMarkEmpty(i,j){ruinLoot[ruinKey(i,j)]={empty:1};if(M[j]&&M[j][i]>=101&&M[j][i]<=102){M[j][i]=13;paintTile(i,j)}}
function ruinDirect(i,j,id,n,label){
 if(id==='dinero'){money+=n;itemFeed('money',n)}
 else{
  if(!invCanAdd(id)){showSign('INVENTARIO LLENO, DEBES DESCARTAR ALGO',i*T+16,j*T);return}
  invAdd(id,n);itemFeed(id,n);
 }
 P.useT=.4;P.useKind='pick';sPickup(id);
 showSign(label+' x'+n,i*T+16,j*T);
 ruinMarkEmpty(i,j);
}
function rollRuinContainer(kind,i,j){
 const slots=Array(9).fill(null);let p=0;
 const put=(id,n)=>{if(p<9)slots[p++]={id:id,n:n}};
 const ri=(a,b)=>a+((Math.random()*(b-a+1))|0);
 /* [arma, su munición, peso por rareza, cantidad de munición]. Común 10,
    raro 6, super raro 3. Las de cuerpo a cuerpo no llevan munición. */
 const weapons=[['pistol','balasPistola',10,18],['esc','cartuchosEscopeta',6,10],['smg','balasSubfusil',6,24],['rif','balasRifle',3,10],['revolver','balasRevolver',10,12],['recortada','cartuchosRecortada',6,6],['lanzacohetes','cohete',3,3],['ballesta','flechas',6,20],['machete',null,10,0],['bate',null,10,0],['cuchilloCaza',null,10,0],['hachaCombate',null,6,0],['katana',null,3,0]];
 let _tw=0;weapons.forEach(a=>_tw+=a[2]);let _r=Math.random()*_tw;const _we=weapons.find(a=>{ _r-=a[2];return _r<=0})||weapons[0];const w=_we[0],it=_we;
 if(kind==='caja'){
  put(w,1); /* arma */
  if(it[1])put(it[1],it[3]); /* y su munición: ambas cosas (cuerpo a cuerpo no usa) */
  if(gameMode!=='supervivencia')put('dinero',ri(20,80)); /* en supervivencia la caja fuerte no trae dinero */
  if(Math.random()<.75)put('granada',ri(1,3));
  put(Math.random()<.4?'med2':'med',1);
  if(Math.random()<.5){const _e=weapons[(Math.random()*weapons.length)|0];if(_e[1])put(_e[1],ri(8,20))}
  if(Math.random()<.35)put('mechero',1);
  if(Math.random()<.3)put('dinamita',ri(1,2));
  const _arP=diff==='FACIL'?.16:diff==='DIFICIL'?.07:.11; /* diff = dificultad; DIFF es la tabla */
  if(Math.random()<_arP)put('antiRads',1);
  if(Math.random()<.20)put('antidoto',1); /* antidoto en algunos contenedores: caja fuerte 20 % */
  if(Math.random()<.35)put('botellaVacia',ri(1,2)); /* botella vacia en algunos contenedores */
  if(Math.random()<.20)put('cascoMilitar',1); /* casco militar en algunas cajas fuertes */
 }else if(kind==='caneca'){ /* caneca de basura: varios objetos pobres pero utiles, sin armas */
  /* Mi contenido nace determinista por semilla+posicion: la misma
     caneca nace igual en partida nueva con la misma semilla, y al
     abrirla queda guardado en sus ranuras sin re-sortear. */
  const rng=caveRng(((contentSeed^0xca9eca)^Math.imul((i||0)+1,374761393)^Math.imul((j||0)+1,668265263))>>>0);
  const ciudad=(typeof BM!=='undefined'&&BM[(j||0)*MW+(i||0)]===2);
  const tabla=[['trapo_sucio',1,1,ciudad?10:18],['piedra',2,4,ciudad?6:14],['paloMadera',1,2,12],['fibra',2,3,10],
   ['carbon',1,2,ciudad?4:9],['yesca',1,2,8],['ladrillo',1,2,ciudad?3:7],['ceramica',1,1,6],
   ['manzana',1,1,ciudad?10:6],['coffee',1,1,ciudad?10:5],['balasPistola',4,10,ciudad?12:8],['med',1,1,6],
   ['granada',1,1,2],['med2',1,1,1],['botellaVacia',1,2,ciudad?16:12]];
  if(gameMode!=='supervivencia')tabla.push(['dinero',5,20,ciudad?12:7]); /* en supervivencia tampoco da dinero */
  const nPilas=(ciudad?3:2)+((rng()*(ciudad?3:3))|0); /* ruinas 2-4 pilas, ciudad 3-5 */
  const pool=tabla.slice();
  for(let q=0;q<nPilas&&pool.length;q++){
   let tot=0;pool.forEach(a=>tot+=a[3]);let r=rng()*tot,idx=0;
   while(idx<pool.length-1&&(r-=pool[idx][3])>0)idx++;
   const o=pool.splice(idx,1)[0];
   put(o[0],o[1]+((rng()*(o[2]-o[1]+1))|0));
  }
 }else{ /* maletín: SIN armas (regla del Word: armas solo en cofres o cajas fuertes, 2026-12-11) */
  put('granada',ri(2,4));
  if(gameMode!=='supervivencia')put('dinero',ri(10,50)); /* ni el maletin */
  if(Math.random()<.55)put('med',1);
  if(Math.random()<.45)put('granada',ri(1,2));
  if(Math.random()<.3)put('mechero',1);
  if(Math.random()<.25)put('dinamita',1);
  const _arP2=diff==='FACIL'?.12:diff==='DIFICIL'?.05:.08;
  if(Math.random()<_arP2)put('antiRads',1);
  if(Math.random()<.15)put('antidoto',1); /* y en maletines, 15 % */
  if(Math.random()<.40)put('botellaVacia',ri(1,2));
  if(Math.random()<.12)put('cascoMilitar',1); /* y en algun maletin */
 }
 /* barajar posiciones */
 for(let i=slots.length-1;i>0;i--){const j=(Math.random()*(i+1))|0;const t=slots[i];slots[i]=slots[j];slots[j]=t}
 return slots;
}
function openRuinContainer(i,j,kind){
 if(miniInv||safeLockOpen)return;
 const k=ruinKey(i,j);
 if(!ruinLoot[k]||!Array.isArray(ruinLoot[k].slots)){
  /* Caneca ya saqueada en una partida vieja (cuando desaparecia):
     reaparece vacia, sin rebotin. Lo mismo protege caja/maletin. */
  if(ruinLoot[k]&&ruinLoot[k].empty)ruinLoot[k]={kind:kind,slots:Array(9).fill(null)};
  else ruinLoot[k]={kind:kind,slots:rollRuinContainer(kind,i,j)};
 }
 ruinLoot[k].kind=kind;ruinLoot[k].tile=M[j][i];delete ruinLoot[k].empty;
 /* La caja fuerte no se abre sin más: primero la cerradura de
    rueditas. Una vez desbloqueada ya no vuelve a pedir la clave. */
 if(kind==='caja'&&!ruinLoot[k].unlocked){openSafeLock(i,j);return}
 P.useT=.5;P.useKind='chest';sPickup();
 /* Sin onChange de vaciado: el contenedor se queda en el mundo y
    se reabre con lo que tenga o aunque esté vacío (sin cartel). */
 openMiniInv(kind==='caja'?'CAJA FUERTE #'+safeId(i,j):kind==='caneca'?'CANECA':'MALETIN',ruinLoot[k].slots,null);
}
/* Clave de cada caja fuerte: 4 dígitos, aleatoria por caja pero
   determinista por semilla+posición (la nota del suelo siempre
   dice la clave correcta, también al cargar partida). */
function safeCode(i,j){
 let h=((mapSeed^0x5afe1234)>>>0)^Math.imul(i+1,374761393)^Math.imul(j+1,668265263);
 h=Math.imul(h^(h>>>13),1274126177);h^=h>>>16;
 return String(1000+((h>>>0)%9000));
}
/* ID de cada caja fuerte: 3 numeros + 2 letras (ej. 516-AB), aleatorio
   en cada partida pero determinista por semilla+posicion: la nota, la
   cerradura y el mini inventario siempre muestran el mismo ID. */
function safeId(i,j){
 let h=((mapSeed^0x1d3a5b7c)>>>0)^Math.imul(i+7,2246822519)^Math.imul(j+3,3266489917);
 h=Math.imul(h^(h>>>15),2654435761);h^=h>>>13;h=h>>>0;
 const num=100+(h%900),l1=String.fromCharCode(65+((h>>>10)%26)),l2=String.fromCharCode(65+((h>>>16)%26));
 return num+'-'+l1+l2;
}
let safeLockOpen=false,safeLockAt=null,safeDigits=[0,0,0,0];
function renderSafeWheels(){
 const box=document.getElementById('safeWheels');if(!box)return;
 box.innerHTML='';
 safeDigits.forEach((d,idx)=>{
  const w=document.createElement('div');w.className='safe-wheel';
  const up=document.createElement('button');up.textContent='▲';up.setAttribute('aria-label','Subir dígito '+(idx+1));
  const dig=document.createElement('div');dig.className='safe-digit';dig.textContent=String(d);
  const dn=document.createElement('button');dn.textContent='▼';dn.setAttribute('aria-label','Bajar dígito '+(idx+1));
  const turn=delta=>{safeDigits[idx]=(safeDigits[idx]+delta+10)%10;dig.textContent=String(safeDigits[idx]);hideSafeTip();try{sPickup()}catch(e){}};
  up.onclick=e=>{e.stopPropagation();turn(1)};
  dn.onclick=e=>{e.stopPropagation();turn(-1)};
  dig.onclick=e=>{e.stopPropagation();turn(1)};
  dig.oncontextmenu=e=>{e.preventDefault();e.stopPropagation();turn(-1)};
  w.onwheel=e=>{e.preventDefault();turn(e.deltaY<0?1:-1)};
  w.appendChild(up);w.appendChild(dig);w.appendChild(dn);box.appendChild(w);
 });
}
function showSafeTip(msg){const el=document.getElementById('safeTip');if(!el)return;el.textContent=msg||'CLAVE INCORRECTA';el.hidden=false}
function hideSafeTip(){const el=document.getElementById('safeTip');if(el)el.hidden=true}
function openSafeLock(i,j){
 safeLockOpen=true;safeLockAt=[i,j];safeDigits=[0,0,0,0];
 const _st=document.getElementById('safeTitle');if(_st)_st.textContent='CAJA FUERTE #'+safeId(i,j);
 if(typeof hideGameTooltips==='function')hideGameTooltips();
 hideSafeTip();renderSafeWheels();
 const el=document.getElementById('safeLock');if(el)el.hidden=false;
 P.useT=.4;P.useKind='chest';
}
function closeSafeLock(){safeLockOpen=false;safeLockAt=null;hideSafeTip();const el=document.getElementById('safeLock');if(el)el.hidden=true}
function trySafeOpen(){
 if(!safeLockOpen||!safeLockAt)return;
 const[i,j]=safeLockAt;
 if(safeDigits.join('')!==safeCode(i,j)){showSafeTip('CLAVE INCORRECTA');try{playAU('hitWood')}catch(e){}return}
 const k=ruinKey(i,j);
 if(!ruinLoot[k]||!Array.isArray(ruinLoot[k].slots))ruinLoot[k]={kind:'caja',slots:rollRuinContainer('caja')};
 ruinLoot[k].unlocked=1; /* ya nunca vuelve a pedir la clave */
 closeSafeLock();sPickup();
 openMiniInv('CAJA FUERTE #'+safeId(i,j),ruinLoot[k].slots,null);
}
try{
 const _so=document.getElementById('safeOpen');if(_so)_so.onclick=e=>{e.stopPropagation();trySafeOpen()};
 const _sc=document.getElementById('safeClose');if(_sc)_sc.onclick=e=>{e.stopPropagation();closeSafeLock()};
 document.addEventListener('keydown',e=>{
  if(!safeLockOpen)return;
  if(e.code==='Escape'){e.preventDefault();e.stopPropagation();closeSafeLock()}
  else if(e.code==='Enter'||e.code==='NumpadEnter'){e.preventDefault();trySafeOpen()}
 });
 document.addEventListener('mousedown',e=>{
  if(!safeLockOpen)return;
  const el=document.getElementById('safeLock');
  if(el&&!el.hidden&&!(e.target&&el.contains(e.target)))closeSafeLock();
 },true);
}catch(e){}
/* Objetos interactuables por tile: registro dinámico, se añaden objetos nuevos aquí */
const INTERACTABLES={
 86:{use(i,j){
   const ct=CHEST_TYPES.madera;
   const chest=(typeof curChestMap!=='undefined')?curChestMap[i+','+j]:null;
   if(chest&&chest.locked){
    if(invCount('key')<=0){showSign('Cerrado: necesitas la '+ct.keyName,i*T+16,j*T);return}
    invRemove('key',1); /* se gasta del inventario visible; syncInv actualiza P.keys */
   }
   P.useT=.6;P.useKind='chest';M[j][i]=87;paintTile(i,j);sPickup();openChestInv(i,j);
 }},
 87:{use(i,j){openChestInv(i,j)}},
 88:{use(i,j){if(!invCanAdd('key')){showSign('Inventario lleno',i*T+16,j*T);return}M[j][i]=82;paintTile(i,j);invAdd('key',1);if(typeof chestState!=='undefined'&&curCave)chestState[(curCave.guaranteed?curCave.idx+':'+curFloor:curCave.idx)+','+i+','+j]='key';sPickup();showSign('Llave de cobre',i*T+16,j*T)}},
 85:{use(i,j){M[j][i]=82;paintTile(i,j);
   if(gameMode==='supervivencia'){if(invCanAdd('cristalCuarzo'))invAdd('cristalCuarzo',1);sPickup('cristalCuarzo');itemFeed('cristalCuarzo',1);showSign('Cristal de cuarzo',i*T+16,j*T)}
   else{money+=15;sPickup('money');showSign('Cristal: $15',i*T+16,j*T)}}},
 84:{use(i,j){showSign('Estalactita de piedra',i*T+16,j*T)}},
 92:{use(i,j){toggleDoorAt(i,j)}},
 93:{use(i,j){toggleDoorAt(i,j)}},
 98:{use(i,j){const px=Math.floor(P.x/T),py=Math.floor(P.y/T);if(Math.abs(px-i)+Math.abs(py-j)!==1)return;if(inCave){if(caveDownLadder&&caveDownLadder[0]===i&&caveDownLadder[1]===j)descendCave();return}for(const c of CAVES){if(c.l1[0]===i&&c.l1[1]===j){enterCave(c.idx,1);return}if(c.l2&&c.l2[0]===i&&c.l2[1]===j){enterCave(c.idx,2);return}}}},
 99:{use(i,j){const px=Math.floor(P.x/T),py=Math.floor(P.y/T);if(caveLadderBase2&&px===caveLadderBase2[0]&&py===caveLadderBase2[1]){exitCave(2);return}if(!caveLadderBase||px!==caveLadderBase[0]||py!==caveLadderBase[1])return;if(curCave&&curCave.guaranteed&&curFloor>1)ascendCave();else exitCave(1)}},
 101:{use(i,j){const k=ruinKey(i,j);if(!ruinLoot[k])ruinLoot[k]={n:2+((Math.random()*4)|0)};ruinDirect(i,j,'cemento',ruinLoot[k].n,'Cemento aglutinante')}},
 102:{use(i,j){const k=ruinKey(i,j);if(!ruinLoot[k])ruinLoot[k]={n:3+((Math.random()*4)|0)};ruinDirect(i,j,'ladrillo',ruinLoot[k].n,'Ladrillos')}},
 103:{use(i,j){openRuinContainer(i,j,'caneca')}},
 73:{use(i,j){openRuinContainer(i,j,'caneca')}},
 104:{use(i,j){openRuinContainer(i,j,'caja')}},
 105:{use(i,j){openRuinContainer(i,j,'maletin')}},
 106:{use(i,j){/* legado: contenedor vacío de partidas viejas; se abre vacío, sin cartel */
   if(miniInv||safeLockOpen)return;
   const k=ruinKey(i,j);
   if(!ruinLoot[k]||!Array.isArray(ruinLoot[k].slots))ruinLoot[k]={kind:'maletin',slots:Array(9).fill(null)};
   openMiniInv('MALETIN',ruinLoot[k].slots,null)}},
 108:{use(i,j){/* nota en el suelo: dice ID y clave de SU caja fuerte */
   let best=(typeof ruinNotes!=='undefined'&&ruinNotes[i+','+j])||null;
   if(!best){/* legado: nota de partida vieja, caja mas cercana */
    let bd=1e9;
    for(let y=j-20;y<=j+20;y++)for(let x=i-20;x<=i+20;x++){
     if(M[y]&&M[y][x]===104){const d=Math.hypot(x-i,y-j);if(d<bd){bd=d;best=[x,y]}}}}
   P.useT=.35;P.useKind='pick';sPickup();
   if(best)showSign('CLAVE CAJA FUERTE #'+safeId(best[0],best[1])+': '+safeCode(best[0],best[1]),i*T+16,j*T);
   else showSign('Nota borrosa, no se lee',i*T+16,j*T)}},
 107:{use(i,j){showSign('Árbol seco',i*T+16,j*T)}},
 110:{use(i,j){enterBunker(false)}},
 122:{use(i,j){enterBunker(true)}},
 120:{use(i,j){exitBunker(false)}},
 119:{use(i,j){showSign('Trampilla secreta',i*T+16,j*T);exitBunker(true)}},
 113:{use(i,j){
   if(!bunkerState.card&&invCount('tarjetaAcceso')<=0){showSign('Cerrado: necesitas la tarjeta de acceso',i*T+16,j*T);sErr();return}
   bunkerState.card=true;
   bunkerState.doors[i+','+j]=1;M[j][i]=114;paintTile(i,j);sPickup();
   showSign('Tarjeta aceptada: armería abierta',i*T+16,j*T)}},
 115:{use(i,j){bunkerState.doors[i+','+j]=1;M[j][i]=114;paintTile(i,j);playAU('doorOpen',.8)}},
 114:{use(i,j){if(Math.floor(P.x/T)===i&&Math.floor(P.y/T)===j){showSign('Apártate de la puerta para cerrarla',i*T+16,j*T);return}const card=(i===6&&j===11);bunkerState.doors[i+','+j]=0;M[j][i]=card?113:115;paintTile(i,j);playAU('doorClose',.8)}},
 116:{use(i,j){const f=(typeof bunkerFurn!=='undefined')&&bunkerFurn[i+','+j];
   showSign(f?f.label:'Equipo militar',i*T+16,j*T)}},
 118:{use(i,j){bunkerState.card=true;M[j][i]=111;paintTile(i,j);invAdd('tarjetaAcceso',1);sPickup();
   showSign('Tarjeta de acceso conseguida',i*T+16,j*T)}},
 123:{use(i,j){ /* puerta de la cerca norte: llave del maletín */
   if(invCount('llaveBunker')<=0){showSign('PUERTA CERRADA',i*T+16,j*T);playAU('puertaMetalCerrada1');return}
   const k=i+','+j;if(doorPending[k])return;doorPending[k]=true;
   invRemove('llaveBunker',1);playAU('puertaAbrir1'); /* primero suena y luego se abre, sin bloquear el juego */
   const dur=(AU.puertaAbrir1&&AU.puertaAbrir1[0]&&AU.puertaAbrir1[0].duration)||1.5;
   setTimeout(()=>{delete doorPending[k];if(M[j]&&M[j][i]===123){bunkerState.gate=true;M[j][i]=124;paintTile(i,j);showSign('Puerta de la cerca abierta para siempre',i*T+16,j*T)}},dur*1000)}},
 124:{use(i,j){showSign('Puerta de la cerca (abierta)',i*T+16,j*T)}},
 121:{use(i,j){showSign('Valla alta de metal',i*T+16,j*T)}},
 125:{use(i,j){ /* interruptor de luz de ESTA habitación */
   const room=j<12?'maquinas':i<15?'dormitorio':'almacen';
   const names={maquinas:'máquinas',dormitorio:'dormitorio',almacen:'almacén'};
   if(!bunkerState.lightsOn)bunkerState.lightsOn={};
   bunkerState.lightsOn[room]=!bunkerState.lightsOn[room];
   const built=buildBunkerInterior();bunkerLights=built.lights;
   paintTile(i,j);sPickup();
   showSign('Luz del '+names[room]+': '+(bunkerState.lightsOn[room]?'ENCENDIDA':'APAGADA'),i*T+16,j*T)}},
 126:{use(i,j){ /* maletín de la armería: llave de la cerca + explosivos */
   const k=i+','+j;
   if(!bunkerState.loot[k]||!Array.isArray(bunkerState.loot[k].slots)){
    const slots=Array(9).fill(null);
    slots[0]={id:'llaveBunker',n:1};slots[1]={id:'dinamita',n:2};slots[2]={id:'granada',n:1};
    bunkerState.loot[k]={slots:slots};
   }
   openMiniInv('MALETIN MILITAR',bunkerState.loot[k].slots,null)}},
 117:{use(i,j){
   const k=i+','+j;
   if(!bunkerState.loot[k]||!Array.isArray(bunkerState.loot[k].slots)){
    const slots=Array(9).fill(null);const put=(id,n)=>{const e=slots.findIndex(x=>!x);if(e>=0)slots[e]={id:id,n:n}};
    if(i===11&&j===8){put('smg',1);put('balasSubfusil',24)}
    else if(i===33&&j===2){put('dinamita',2);put('mechero',1)}
    else if(i===36&&j===24){put('med',1);put('granada',1);put('balasPistola',12)}
    else{put('med',1);put('balasPistola',12);put('cascoMilitar',1);if(gameMode!=='supervivencia')put('dinero',30)} /* caja militar del bunker con casco */
    bunkerState.loot[k]={slots:slots};
   }
   openMiniInv('CAJA MILITAR',bunkerState.loot[k].slots,null)}},

};
let fruitShake={},resinShake={};
function dropFruits(tx,ty){const f=fruitOf(tx,ty);if(!f)return;const n=fruitDropCount(tx,ty);for(let i=0;i<n;i++)Pk.push({x:tx*T+16+rr(-14,14),y:ty*T+30+rr(-4,10),kind:'res',id:f,n:1});fruitHarvested[tx+','+ty]=respawnAt('fruta',f);delete fruitShake[tx+','+ty]}
function dropResin(tx,ty){const n=resinOf(tx,ty);if(!n)return;Pk.push({x:tx*T+16+rr(-10,10),y:ty*T+34+rr(-2,8),kind:'res',id:'resina',n:n});resinHarvested[tx+','+ty]=respawnAt('fruta','resina');delete resinShake[tx+','+ty]}
function shakeFruit(tx,ty,force){const k=tx+','+ty;let did=false;if(typeof serpienteArbolInteract==='function')serpienteArbolInteract(tx,ty);
 if(fruitReady(tx,ty)){let sh=fruitShake[k];if(!sh)sh=fruitShake[k]={n:0,need:4+Math.floor(Math.random()*3)};sh.n++;did=true;if(sh.n>=sh.need){dropFruits(tx,ty);sPickup()}}
 if(typeof resinReady==='function'&&resinReady(tx,ty)){let rs=resinShake[k];if(!rs)rs=resinShake[k]={n:0,need:4+Math.floor(Math.random()*3)};rs.n++;did=true;if(rs.n>=rs.need){dropResin(tx,ty);sPickup()}}
 if(typeof shakeExtra==='function'&&shakeExtra(tx,ty))did=true;
 if(!did&&!force)return;const st=treeState[k]||(treeState[k]={hits:0,need:99,shake:0,falling:false,ang:0,dir:1,dead:false,regrowAt:0,tile:M[ty][tx]});st.shake=.35;playAU('hitWood');/* Al sacudir con E hago la animacion de puno con AMBOS punos a la vez hacia el arbol (punchHand=2), sin particulas; la fruta y el sonido quedan igual. */P._punchT0=performance.now();P._punchHand=2;P._punchAim=Math.atan2(ty*T+16-P.y,tx*T+16-P.x);P.useT=0}
function ladderPromptInfo(){if(!P||st!=='play')return null;const px=Math.floor(P.x/T),py=Math.floor(P.y/T);if(!inCave){for(const c of CAVES){if(Math.abs(px-c.l1[0])+Math.abs(py-c.l1[1])===1)return{tx:c.l1[0],ty:c.l1[1],label:'BAJAR',kind:'down',n:1,cave:c.idx};if(c.l2&&Math.abs(px-c.l2[0])+Math.abs(py-c.l2[1])===1)return{tx:c.l2[0],ty:c.l2[1],label:'BAJAR',kind:'down',n:2,cave:c.idx}}return null}if(caveLadderBase&&px===caveLadderBase[0]&&py===caveLadderBase[1])return{tx:caveLadderBase[0],ty:caveLadderBase[1]-1,label:'SUBIR',kind:'up',n:1};if(caveLadderBase2&&px===caveLadderBase2[0]&&py===caveLadderBase2[1])return{tx:caveLadderBase2[0],ty:caveLadderBase2[1]-1,label:'SUBIR',kind:'up',n:2};return null}
function ladderHover(info){if(!info)return false;const wx=mx+camX,wy=my+camY;const x=info.tx*T,y=info.ty*T;return wx>=x-4&&wx<=x+T+4&&wy>=y-30&&wy<=y+T+4}
function tryLadderClick(){const info=ladderPromptInfo();if(!info||!ladderHover(info))return false;if(info.kind==='down')enterCave(info.cave,info.n);else exitCave(info.n);return true}
function drawLadderPrompt(cx,cy){const info=ladderPromptInfo();if(!info)return;const x=Math.round(info.tx*T+16-cx),y=Math.round(info.ty*T-cy);const ix=x-11,iy=y-30;X.fillStyle='#efe0bd';X.fillRect(ix,iy,22,22);X.strokeStyle='#6b4423';X.lineWidth=2;X.strokeRect(ix+1,iy+1,20,20);X.fillStyle='#6b4423';X.fillRect(ix+6,iy+4,3,14);X.fillRect(ix+13,iy+4,3,14);for(let k=0;k<3;k++)X.fillRect(ix+6,iy+7+k*5,10,2);if(ladderHover(info)){X.font='700 11px Oswald,sans-serif';X.textAlign='center';const w=X.measureText(info.label).width+14;X.fillStyle='#efe0bd';X.fillRect(x-w/2,iy-22,w,16);X.strokeStyle='#6b4423';X.strokeRect(x-w/2+1,iy-21,w-2,14);X.fillStyle='#4a2f14';X.fillText(info.label,x,iy-10)}}
function tryCaveGather(chosen){
 if(!P||!inCave||typeof curGather==='undefined')return false;
 let best=chosen||null,bd=1e9;
 if(!best)for(const n of curGather){const k='cave'+(curCave?curCave.idx:0)+':'+n.tx+','+n.ty;if(respawnGatherPending(k))continue;const d=Math.hypot(P.x-n.x,P.y-n.y);if(d<48&&d<bd){bd=d;best=n}}
 if(!best)return false;
 const item=best.kind==='arcilla'?'bloqueArcilla':best.kind;
 const n=best.kind==='piedra'?1+Math.floor(Math.random()*2):1;
 if(!invCanAdd(item)){showSign('INVENTARIO LLENO, DEBES DESCARTAR ALGO');return true}
 invAdd(item,n);respawnScheduleGather('cave'+(curCave?curCave.idx:0)+':'+best.tx+','+best.ty,'cueva',best.kind);
 P.useT=.3;P.useKind='pick';sPickup(item);itemFeed(item,n);return true;
}
function tryGatherNode(chosen){
 if(!P||inCave||typeof gatherNodes==='undefined')return false;
 let best=chosen||null,bd=1e9;
 if(!best)for(const n of gatherNodes){
  const k=n.tx+','+n.ty;if(respawnGatherPending(k))continue;
  const d=Math.hypot(P.x-n.x,P.y-n.y);if(d<46&&d<bd){bd=d;best=n}
 }
 if(!best)return false;
 if(typeof ingredientesNodeUse==='function'&&ingredientesNodeUse(best))return true;
 const item=best.kind==='arcilla'?'bloqueArcilla':best.kind==='marmol'?'bloqueMarmol':best.kind;
 const n=(typeof COCINA_ITEMS!=='undefined'&&COCINA_ITEMS[best.kind])?(best.kind==='baya'?3:best.big?2:1):best.kind==='paloMadera'?1:best.kind==='fibra'?(best.big?6:3):best.kind==='marmol'?(best.big?2:1):(best.big?2+Math.floor(Math.random()*2):1);
 if(!invCanAdd(item)){showSign('INVENTARIO LLENO, DEBES DESCARTAR ALGO');return true}
 invAdd(item,n);respawnScheduleGather(best.tx+','+best.ty,'superficie',best.kind);
 P.useT=.3;P.useKind='pick';sPickup(item);itemFeed(item,n);return true;
}
const PICK_TIER={picoPiedra:1,picoCobre:2,picoHierro:3,picoPlata:4,picoAcero:5,picoOro:6,picoCristal:7};
const MINE_INFO={cobre:{item:'menaCobre',tier:1},carbon:{item:'carbon',tier:2},hierro:{item:'menaHierro',tier:2},plata:{item:'menaPlata',tier:3},acero:{item:'menaAcero',tier:4},oro:{item:'menaOro',tier:5},cristal:{item:'cristalCuarzo',tier:6},obsidiana:{item:'obsidiana',tier:7}};
/* Reserva de cada montoncito en CICLOS completos de picado: entre más rara la mina, menos ciclos. El cobre da 3 veces la
   cantidad asignada y el montoncito desaparece. Un ciclo completo (las 4
   pasadas del pico mantenido, 4 segundos) consume 1. La tecla E ya no
   pica. */
const MINE_CYCLES={carbon:5,cobre:3,hierro:4,plata:3,acero:3,oro:3,cristal:3,obsidiana:3};
function mineCyclesFor(type){return MINE_CYCLES[type]||3}
function mineKey(m){return m.key||((curCave?curCave.idx:0)+','+m.tx+','+m.ty)}
function mineResLeft(m){const k=mineKey(m),max=mineCyclesFor(m.type);let st=mineState[k];if(st===undefined){st={r:max,at:0};mineState[k]=st}else if(typeof st==='number'){st={r:max,at:0};mineState[k]=st}else if(st.r>max)st.r=max;/* partidas viejas: la reserva era 20-40 tandas, se recorta a la nueva escala */return st}
function tryMine(){
 if(!P)return false;
 const _ml=(inCave||inTestZone)?(typeof curMines!=='undefined'?curMines:[]):((typeof surfaceMines!=='undefined')?surfaceMines:[]);
 let best=null,bd=1e9;
 for(const m of _ml){if(mineResLeft(m).r<=0)continue;const d=Math.hypot(P.x-m.x,P.y-m.y);if(d<48&&d<bd){bd=d;best=m}}
 if(!best)return false;
 const info=MINE_INFO[best.type];
 let tier=0;for(const s of hotbar.slice(0,2))if(s&&PICK_TIER[s.id])tier=Math.max(tier,PICK_TIER[s.id]);
 if(tier<info.tier){showSign('Necesitas un pico mejor para esta mina',best.x,best.y-8);return true}
 if(!invCanAdd(info.item)){showSign('INVENTARIO LLENO, DEBES DESCARTAR ALGO');return true}
 const st=mineResLeft(best);st.r-=0.25;if(st.r<=0)respawnMineDeplete(best,st);
 invAdd(info.item,1);itemFeed(info.item,1);
 if(best.type==='obsidiana'&&Math.random()<0.08){invAdd('diamante',1);itemFeed('diamante',1)}
 P.useT=.3;P.useKind='pick';sPickup();return true;
}
/* ---------- Objetivo E unico ----------
   Causa del bug puerta/arbol: el botoncito E (helpIconTarget, main.js)
   elegia el interactuable MAS CERCANO, pero tryInteract probaba los
   sistemas en orden fijo (colocados, troncos, recoleccion, arbol
   frutal...) y las puertas iban de ultimas: con la puerta pegada y un
   arbol cerca, el E salia sobre la puerta y la accion sacudia el arbol.
   Ahora hay UNA sola eleccion compartida: interactTarget junta todos
   los candidatos en rango (con los alcances de siempre de cada uno) y
   gana el de menor distancia real al personaje; el botoncito E se
   dibuja sobre ese mismo y pulsar E acciona ese mismo. Empate exacto:
   manda el orden de la lista (dinamita, tiles como puertas/cofres/
   escaleras, colocados, suelo, recoleccion, arbol). Excepcion de
   siempre: puertas/trampillas del bunker (110/119/120/122) mandan
   sobre muebles pegados. Picar minerales sigue sin ser con E. */
function interactTarget(){
 if(typeof barrilWinOpen!=='undefined'&&barrilWinOpen)return null; /* con mi barril abierto no sale otra E */
 if(typeof armarioWinOpen!=='undefined'&&armarioWinOpen)return null; /* con mi armario abierto tampoco */
 if(typeof workbenchWinOpen!=='undefined'&&workbenchWinOpen)return null; /* con mi mesa abierta tampoco */
 if(!P||P.dead||P.caidoT>0||P.boaT>0)return null; /* caido o enroscado: sin E ni icono */
 const ptx=Math.floor(P.x/T),pty=Math.floor(P.y/T);
 let best=null,bs=1e9;
 const cand=(kind,score,x,y,act,sub)=>{if(score<bs){bs=score;best={kind:kind,score:score,x:x,y:y,act:act,sub:sub}}};
 if(typeof dyns!=='undefined')for(const d of dyns){
  if(d.lit||(typeof dynHere==='function'&&!dynHere(d)))continue;
  const dist=Math.hypot(P.x-d.x,P.y-d.y);
  if(dist<52)cand('dinamita',dist,d.x,d.y-18,()=>tryDynamiteInteract(d));
 }
 for(let j=pty-1;j<=pty+1;j++)for(let i=ptx-1;i<=ptx+1;i++){
  const t=M[j]&&M[j][i];if(!INTERACTABLES[t])continue;
  if(t===98&&Math.abs(ptx-i)+Math.abs(pty-j)!==1)continue; /* escalera bajar: pegado */
  if(t===99){const onBase=(typeof caveLadderBase!=='undefined'&&caveLadderBase&&ptx===caveLadderBase[0]&&pty===caveLadderBase[1])||
    (typeof caveLadderBase2!=='undefined'&&caveLadderBase2&&ptx===caveLadderBase2[0]&&pty===caveLadderBase2[1]);
   if(!onBase)continue}
  const dist=Math.hypot(i*T+16-P.x,j*T+16-P.y)-((t===110||t===119||t===120||t===122)?1000:0);
  cand('tile',dist,i*T+16,j*T-((t===98||t===99)?34:4),()=>INTERACTABLES[t].use(i,j));
 }
 if(typeof placedInteractTarget==='function'){const pt=placedInteractTarget();
  if(pt)cand('colocado',pt.dist,pt.x,pt.y,()=>tryPlacedInteract(pt),pt.kind);}
 if(typeof logPiles!=='undefined'&&!inCave)for(const lp of logPiles){
  const dist=Math.hypot(P.x-lp.x,P.y-lp.y);
  if(dist<44)cand('troncos',dist,lp.x,lp.y-6,()=>tryPickupLogs(lp));
 }
 if(typeof Pk!=='undefined')for(const pk of Pk){
  /* Todo botin u objeto en el suelo: solo con E, nunca al pisarlo. */
  const dist=Math.hypot(P.x-pk.x,P.y-pk.y);
  if(dist<48)cand('botinSuelo',dist,pk.x,pk.y-10,()=>tryPickupGround(pk));
 }
 if(inCave&&typeof curGather!=='undefined')for(const n of curGather){
  const k='cave'+(curCave?curCave.idx:0)+':'+n.tx+','+n.ty;
  if(respawnGatherPending(k))continue;
  const dist=Math.hypot(P.x-n.x,P.y-n.y);
  if(dist<48)cand('recoleccionCueva',dist,n.x,n.y-10,()=>tryCaveGather(n));
 }
 if(typeof rioBotellaCandidates==='function')rioBotellaCandidates(cand);
 if(typeof armasCandidates==='function')armasCandidates(cand);
 if(!inCave&&typeof ingredientesCandidates==='function')ingredientesCandidates(cand);
 if(!inCave&&typeof gatherNodes!=='undefined')for(const n of gatherNodes){
  const k=n.tx+','+n.ty;
  if(respawnGatherPending(k))continue;
  const dist=Math.hypot(P.x-n.x,P.y-n.y);
  if(dist<46)cand('recoleccion',dist,n.x,n.y-10,()=>tryGatherNode(n),n.kind); /* guardo el tipo para no duplicar mi E en el palo de madera */
 }
 for(let j=pty-1;j<=pty+1;j++)for(let i=ptx-1;i<=ptx+1;i++){
  if(!fruitReady(i,j)&&!(typeof resinReady==='function'&&resinReady(i,j))&&!(typeof treeExtraReady==='function'&&treeExtraReady(i,j)))continue;
  cand('arbol',Math.hypot(i*T+16-P.x,j*T+16-P.y),i*T+16,j*T-28,()=>shakeFruit(i,j));
 }
 if(typeof inTestZone!=='undefined'&&inTestZone&&typeof testSigns!=='undefined')for(const sg of testSigns){
  const dist=Math.hypot(P.x-(sg.tx*T+16),P.y-(sg.ty*T+16));
  if(dist<=56)cand('cartelPrueba',dist,sg.tx*T+16,sg.ty*T-19,()=>tryTestSign(sg));
 }
 return best;
}
function tryInteract(){
 /* La E NO coloca antorchas en pared: solo
    el clic directo en el muro. Picar minerales tampoco es con E. */
 const t=interactTarget();
 if(t)t.act();
}

const GAME_VERSION='2026.12.11';
/* Comandos del modo DIOS: barra superior de botones con clic (sin teclas F). */
const GOD_CMDS=[
 ['Caps Lock','Activa o desactiva el modo DIOS'],
 ['0','Muestra u oculta la barra DIOS'],
 ['1','Termina la oleada al instante'],
 ['2','Suma $1000'],
 ['3','Explota todos los zombis'],
 ['4','Genera un objeto de cada tipo sobre el personaje'],
 ['5','Apaga o enciende las horas y los zombis'],
 ['6','Cambia la supervelocidad'],
 ['7','Abre el modificador de reloj'],
 ['8','Abre la rueda del clima'],
 ['9','Resta $1000'],
];
function renderGodMenu(){const el=$('godList');if(!el)return;el.innerHTML=GOD_CMDS.map(c=>'<div class="god-row"><span class="god-key">'+c[0]+'</span><span class="god-use">'+c[1]+'</span></div>').join('')}
let signT=null,signAnchor=null;
function showSign(text,wx,wy,ms){
 const el=$('sign');if(!el){toast(text);return}
 el.textContent=text;el.classList.toggle('sign-long',text.length>60);signAnchor=(typeof wx==='number')?[wx,wy]:null;
 el.classList.add('show');updateSignPos();
 if(signT)clearTimeout(signT);
 signT=setTimeout(()=>{el.classList.remove('show');signAnchor=null},(typeof ms==='number'&&ms>0)?ms:4200);
}
/* Oculto el cartelito del terreno de inmediato y cancelo su
   temporizador: al abrir cualquier ventana o inventario no debe
   quedar encima, y al cerrarla no reaparece solo. */
function hideSign(){const el=$('sign');if(el)el.classList.remove('show');if(signT){clearTimeout(signT);signT=null}signAnchor=null}
function updateSignPos(){
 const el=$('sign');if(!el||!signAnchor||!el.classList.contains('show'))return;
 el.style.left=((signAnchor[0]-camX)/VW*100)+'%';
 el.style.top=((signAnchor[1]-camY)/VH*100)+'%';
}
