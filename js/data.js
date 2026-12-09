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
const WP=[{n:'PISTOLA',dmg:34,mag:12,spd:560,rate:.55,spread:.05,pel:1,rel:1.1,res:48,ammo:'balasPistola'},{n:'ESCOPETA',dmg:55,mag:6,spd:520,rate:.7,spread:0,pel:2,rel:1.4,res:12,price:150,ammo:'cartuchosEscopeta'},{n:'SUBFUSIL',dmg:18,mag:30,spd:600,rate:.09,spread:.08,pel:1,rel:1.2,res:60,price:200,ammo:'balasSubfusil'},{n:'RIFLE',dmg:70,mag:8,spd:800,rate:.9,spread:.02,pel:1,rel:1.5,res:16,price:250,pierce:2,ammo:'balasRifle'},{n:'PUÑO',dmg:12,mag:0,spd:0,rate:.45,spread:0,pel:0,rel:0,res:0}];
/* En supervivencia la reserva de cada arma es su munición en el inventario. */
function resOf(wi){if(wi>=4||!WP[wi].ammo)return 0;return gameMode==='supervivencia'?invCount(WP[wi].ammo):P.res[wi]}
const WICON=['pistol','esc','smg','rif','fist'];
/* Mejoras de armas (3 niveles cada una). dmg:+25%/nivel, mag:+50%/nivel, rel:-20%/nivel. */
const UPG=[{key:'dmg',n:'DAÑO',d:'+25% de daño por nivel',costs:[80,150,250]},{key:'mag',n:'CARGADOR',d:'+50% de balas por nivel',costs:[60,120,200]},{key:'rel',n:'RECARGA',d:'-20% de tiempo por nivel',costs:[60,120,200]}];
function effMag(wi){return Math.round(WP[wi].mag*(1+0.5*(P&&P.upg?P.upg.mag[wi]:0)))}
function effDmg(wi){return WP[wi].dmg*(1+0.25*(P&&P.upg?P.upg.dmg[wi]:0))}
function effRel(wi){return WP[wi].rel*(1-0.2*(P&&P.upg?P.upg.rel[wi]:0))}
/* Dificultad: multiplica velocidad, daño y vida de zombis y tamaño de oleada. */
const DIFF={FACIL:{sp:.8,dmg:.7,hp:.8,wv:.8},NORMAL:{sp:1,dmg:1,hp:1,wv:1},DIFICIL:{sp:1.25,dmg:1.3,hp:1.2,wv:1.25}};
let diff='NORMAL';
/* Volumen (0-1): vol = efectos de sonido, volMusic = música del menú; volAmb = sonido de ambiente (lluvia, tormenta, cueva). Ambos se guardan en localStorage y se cargan al abrir. */
let vol=.9,volMusic=.9,volAmb=.9,musicOn=true,ambG=null,ambOG=null,rainG=null;
function setMusic(on){musicOn=on;const b=$('musicBtn');if(b){b.textContent=on?'ENCENDIDA':'APAGADA';b.classList.toggle('on',on)}setMenuMusic()}
function setVol(v){vol=Math.max(0,Math.min(1,v));if(out)out.gain.value=mute?0:vol;const s=$('volSlider'),l=$('volLabel');if(s)s.value=Math.round(vol*100);if(l)l.textContent=Math.round(vol*100)+'%';saveVolPrefs()}
function setVolMusic(v){volMusic=Math.max(0,Math.min(1,v));if(outMusic)outMusic.gain.value=mute?0:volMusic;const s=$('volMusicSlider'),l=$('volMusicLabel');if(s)s.value=Math.round(volMusic*100);if(l)l.textContent=Math.round(volMusic*100)+'%';saveVolPrefs();setMenuMusic()}
function setVolAmb(v){volAmb=Math.max(0,Math.min(1,v));if(typeof outAmb!=='undefined'&&outAmb)outAmb.gain.value=mute?0:volAmb;const s=$('volAmbSlider'),l=$('volAmbLabel');if(s)s.value=Math.round(volAmb*100);if(l)l.textContent=Math.round(volAmb*100)+'%';saveVolPrefs();if(typeof setCaveAmbience==='function')setCaveAmbience()}
function saveVolPrefs(){try{if(typeof localStorage!=='undefined'){localStorage.setItem('ultima_oleada_vol',String(vol));localStorage.setItem('ultima_oleada_volMusic',String(volMusic));localStorage.setItem('ultima_oleada_volAmb',String(volAmb))}}catch(e){}}
function loadVolPrefs(){try{if(typeof localStorage!=='undefined'){const s=localStorage.getItem('ultima_oleada_vol');if(s!==null){const v=parseFloat(s);if(isFinite(v))vol=Math.max(0,Math.min(1,v))}const m=localStorage.getItem('ultima_oleada_volMusic');if(m!==null){const v=parseFloat(m);if(isFinite(v))volMusic=Math.max(0,Math.min(1,v))}const a=localStorage.getItem('ultima_oleada_volAmb');if(a!==null){const v=parseFloat(a);if(isFinite(v))volAmb=Math.max(0,Math.min(1,v))}}}catch(e){}}
/* Sonido de lluvia en bucle con CANDADO: solo este controlador toca rainG.
   La lluvia va por su propio canal directo a la salida (sin pasar por el
   compresor compartido de efectos/truenos), y el watchdog del loop principal
   reaplica su volumen cada frame. Solo se calla si deja de llover, al entrar
   a un subterráneo, al salir al menú o al morir (y con mute/volumen 0). */
function rainShouldSound(){if(typeof sleepMute!=='undefined'&&sleepMute)return false;if(typeof weather==='undefined'||weather!=='rain')return false;if(typeof inCave!=='undefined'&&inCave)return false;if(mute||volAmb<=0)return false;if(typeof st!=='undefined'&&(st==='menu'||st==='dead'||st==='dying'))return false;if(typeof P!=='undefined'&&P&&(P.dead||P.dying))return false;return true}
let rainAmb=null,rainFileBad=false,rainTryT=0;
function setRainSound(){const should=rainShouldSound();const target=should?0.16*volAmb:0;
 /* Lluvia real Rain1 (audio/ambient): bucle con volumen de ambiente. Si el
    archivo no carga, se cae al ruido generado por WebAudio. */
 if(!rainFileBad&&typeof Audio!=='undefined'&&typeof RAIN_AMB!=='undefined'){try{if(!rainAmb){rainAmb=new Audio(RAIN_AMB);rainAmb.loop=true;rainAmb.preload='auto';rainAmb.onerror=()=>{rainFileBad=true}}rainAmb.volume=should?Math.min(1,.85*volAmb):0;if(should){if(rainAmb.paused&&Date.now()-rainTryT>600){rainTryT=Date.now();const p=rainAmb.play();if(p&&p.catch)p.catch(()=>{})}}else if(!rainAmb.paused)rainAmb.pause();if(rainG)rainG.gain.value=0;return}catch(e){rainFileBad=true}}
 if(target>0&&(!AC||!rainG)){try{ac()}catch(e){}}if(!AC||!rainG)return;if(target>0&&AC.state!=='running'){try{const p=AC.resume();if(p&&p.catch)p.catch(()=>{})}catch(e){}}const now=AC.currentTime;try{rainG.gain.cancelScheduledValues(now);rainG.gain.setTargetAtTime(target,now,.05)}catch(e){rainG.gain.value=target}}
/* Despertar el audio con cualquier gesto o al volver a la pestaña: si el
   AudioContext nunca se creó (p. ej. al cargar partida) o quedó suspendido
   al cambiar de pestaña, la lluvia natural quedaba muda aunque el canal
   directo estuviera bien. */
function unlockAudio(){try{ac()}catch(e){}if(typeof setRainSound==='function')setRainSound()}
try{document.addEventListener('pointerdown',unlockAudio,{passive:true});document.addEventListener('keydown',unlockAudio);document.addEventListener('touchstart',unlockAudio,{passive:true});document.addEventListener('visibilitychange',()=>{if(!document.hidden)unlockAudio()});addEventListener('focus',unlockAudio)}catch(e){}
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
const SHOP=[{id:'esc',n:'ESCOPETA',d:'2 balas · cerca y fuerte',p:150,w:1,cat:'wpn'},{id:'smg',n:'SUBFUSIL',d:'muy rápido · 30 balas',p:200,w:2,cat:'wpn'},{id:'rif',n:'RIFLE',d:'mucho daño · perfora zombis',p:250,w:3,cat:'wpn'},{id:'ammo',n:'MUNICIÓN',d:'+2 cargadores del arma actual',p:20,cat:'ammo'},{id:'med',n:'VENDA',d:'Cura 30% de vida',p:40,cat:'heal'},{id:'med2',n:'BOTIQUÍN',d:'Cura toda la vida',p:70,cat:'heal'},{id:'arm',n:'CHALECO ANTIBALAS',d:'-25% de daño recibido',p:100,cat:'arm'},{id:'lamp',n:'LINTERNA',d:'Alumbra más de noche y en la cueva',p:80,cat:'gear'},{id:'boots',n:'BOTAS DE EXPLORADOR',d:'Correr gasta 30% menos y va 10% más rápido',p:120,cat:'gear'},{id:'coffee',n:'TERMO DE CAFÉ',d:'Rellena la estamina al instante',p:30,cat:'gear'}];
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
  {id:'balasPistola',n:12,w:8},{id:'cartuchosEscopeta',n:4,w:5},{id:'balasSubfusil',n:15,w:5},{id:'dinero',n:40,w:10},
 ],
 [ /* raros */
  {id:'menaOro',n:2,w:12},{id:'obsidiana',n:1,w:9},{id:'picoHierro',n:1,w:9},
  {id:'picoPlata',n:1,w:7},{id:'lamp',n:1,w:7},{id:'balasRifle',n:6,w:6},{id:'trapo',n:1,w:5},{id:'diamante',n:1,w:3},{id:'dinero',n:100,w:9},
 ],
];
const CHEST_TYPES={
 madera:{name:'Cofre de madera',key:'llave_cobre',keyName:'llave de cobre',rolls:[1,3]},
};
/* Contenido del cofre: 9 ranuras (3x3), cantidad totalmente aleatoria:
   a veces vacío (poco), a veces 2-3, a veces más. Una vez generado no se
   vuelve a llenar nunca. */
function rollChestContents(chest){
 const size=(typeof curCave!=='undefined'&&curCave)?curCave.size:2;
 let tw=size>=4?[.48,.36,.16]:size===3?[.55,.33,.12]:[.62,.30,.08];
 if(chest&&chest.type>=2)tw=[tw[0]-.08,tw[1]+.02,tw[2]+.06];
 let tier=0;{let r=rnd();for(let i=0;i<3;i++){r-=tw[i];if(r<=0){tier=i;break}}}
 const CW=[.07,.12,.20,.22,.16,.10,.06,.04,.02,.01];
 let n=0;{let r=rnd();for(let i=0;i<10;i++){r-=CW[i];if(r<=0){n=i;break}}}
 const slots=Array(9).fill(null);
 const pos=[0,1,2,3,4,5,6,7,8].sort(()=>rnd()-.5);
 for(let i=0;i<n;i++){
  const t=(tier>0&&rnd()<0.25)?tier-1:tier;
  const pool=CHEST_LOOT_TIERS[t];const total=pool.reduce((a,l)=>a+l.w,0);
  let r=rnd()*total;for(const l of pool){r-=l.w;if(r<=0){slots[pos[i]]={id:l.id,n:l.n};break}}
 }
 return slots;
}
let chestOpenAt=null;
function chestKey(i,j){return (curCave?curCave.idx:0)+','+i+','+j}
function openChestInv(i,j){
 const k=chestKey(i,j);
 if(!chestState[k]||!chestState[k].slots)chestState[k]={open:1,slots:rollChestContents(curChestMap[i+','+j])};
 chestOpenAt=[i,j];renderChestInv();
 const el=document.getElementById('chestInv');if(el)el.hidden=false;
}
function closeChestInv(){chestOpenAt=null;const el=document.getElementById('chestInv');if(el)el.hidden=true}
function renderChestInv(){
 const g=document.getElementById('chestGrid');if(!g||!chestOpenAt)return;
 const st=chestState[chestKey(chestOpenAt[0],chestOpenAt[1])];const slots=(st&&st.slots)||[];
 g.innerHTML='';
 slots.forEach((s,idx)=>{
  const d=document.createElement('div');d.className='inv-slot'+(s?'':' empty');
  if(s){const cv=document.createElement('canvas');cv.width=64;cv.height=40;d.appendChild(cv);
   if(s.id==='dinero'){const c=cv.getContext('2d');c.fillStyle='#d9b13b';c.beginPath();c.arc(32,20,11,0,6.3);c.fill();c.fillStyle='#8a6a10';c.font='bold 13px sans-serif';c.textAlign='center';c.fillText('$',32,25)}
   else if(s.id==='balas'){drawShopIcon(cv,'pistol')}
   else drawShopIcon(cv,s.id);
   if(s.n>1){const ct=document.createElement('span');ct.className='inv-count';ct.textContent='x'+s.n;d.appendChild(ct)}
   d.onclick=()=>takeChestSlot(idx);
  }
  g.appendChild(d);
 });
}
function takeChestSlot(idx){
 if(!chestOpenAt)return;
 const st=chestState[chestKey(chestOpenAt[0],chestOpenAt[1])];if(!st||!st.slots)return;
 const s=st.slots[idx];if(!s)return;
 if(s.id==='dinero'){money+=s.n;sPickup()}
 else if(s.id==='balas'){if(gameMode==='supervivencia')invAdd('balasPistola',s.n);else P.res[0]+=s.n;sPickup()}
 else{
  if(!invCanAdd(s.id)){showSign('INVENTARIO LLENO, DEBES DESCARTAR ALGO');return}
  invAdd(s.id,s.n);itemFeed(s.id,s.n);sPickup();
 }
 st.slots[idx]=null;renderChestInv();
}
/* Objetos interactuables por tile: registro dinámico, se añaden objetos nuevos aquí */
const INTERACTABLES={
 86:{use(i,j){
   const ct=CHEST_TYPES.madera;
   const chest=(typeof curChestMap!=='undefined')?curChestMap[i+','+j]:null;
   if(chest&&chest.locked){
    if(!P.keys||!P.keys[ct.key]){showSign('Cerrado: necesitas la '+ct.keyName,i*T+16,j*T);return}
    P.keys[ct.key]--;
   }
   P.useT=.6;P.useKind='chest';M[j][i]=87;paintTile(i,j);sPickup();openChestInv(i,j);
 }},
 87:{use(i,j){openChestInv(i,j)}},
 88:{use(i,j){M[j][i]=82;paintTile(i,j);if(!P.keys)P.keys={};P.keys.llave_cobre=(P.keys.llave_cobre||0)+1;if(typeof chestState!=='undefined'&&curCave)chestState[curCave.idx+','+i+','+j]='key';sPickup();showSign('Llave de cobre',i*T+16,j*T)}},
 85:{use(i,j){M[j][i]=82;paintTile(i,j);money+=15;sPickup();showSign('Cristal: $15',i*T+16,j*T)}},
 84:{use(i,j){showSign('Estalactita de piedra',i*T+16,j*T)}},
 92:{use(i,j){toggleDoorAt(i,j)}},
 93:{use(i,j){toggleDoorAt(i,j)}},
 98:{use(i,j){const px=Math.floor(P.x/T),py=Math.floor(P.y/T);if(Math.abs(px-i)+Math.abs(py-j)!==1)return;for(const c of CAVES){if(c.l1[0]===i&&c.l1[1]===j){enterCave(c.idx,1);return}if(c.l2&&c.l2[0]===i&&c.l2[1]===j){enterCave(c.idx,2);return}}}},
 99:{use(i,j){const px=Math.floor(P.x/T),py=Math.floor(P.y/T);if(caveLadderBase2&&px===caveLadderBase2[0]&&py===caveLadderBase2[1]){exitCave(2);return}if(!caveLadderBase||px!==caveLadderBase[0]||py!==caveLadderBase[1])return;exitCave(1)}},
};
let fruitShake={};
function dropFruits(tx,ty){const f=fruitOf(tx,ty);if(!f)return;const n=fruitDropCount(tx,ty);for(let i=0;i<n;i++)Pk.push({x:tx*T+16+rr(-14,14),y:ty*T+30+rr(-4,10),kind:'res',id:f,n:1});fruitHarvested[tx+','+ty]=fruitTotalMin()+(FRUIT_REGROW_DAYS[f]||2)*1440;delete fruitShake[tx+','+ty]}
function shakeFruit(tx,ty){if(!fruitReady(tx,ty))return;const k=tx+','+ty;let sh=fruitShake[k];if(!sh)sh=fruitShake[k]={n:0,need:4+Math.floor(Math.random()*3)};sh.n++;const st=treeState[k]||(treeState[k]={hits:0,need:99,shake:0,falling:false,ang:0,dir:1,dead:false,regrowAt:0,tile:M[ty][tx]});st.shake=.35;playAU('hitWood');P.useT=.3;P.useKind='pick';if(sh.n>=sh.need){dropFruits(tx,ty);sPickup()}}
function ladderPromptInfo(){if(!P||st!=='play')return null;const px=Math.floor(P.x/T),py=Math.floor(P.y/T);if(!inCave){for(const c of CAVES){if(Math.abs(px-c.l1[0])+Math.abs(py-c.l1[1])===1)return{tx:c.l1[0],ty:c.l1[1],label:'BAJAR',kind:'down',n:1,cave:c.idx};if(c.l2&&Math.abs(px-c.l2[0])+Math.abs(py-c.l2[1])===1)return{tx:c.l2[0],ty:c.l2[1],label:'BAJAR',kind:'down',n:2,cave:c.idx}}return null}if(caveLadderBase&&px===caveLadderBase[0]&&py===caveLadderBase[1])return{tx:caveLadderBase[0],ty:caveLadderBase[1]-1,label:'SUBIR',kind:'up',n:1};if(caveLadderBase2&&px===caveLadderBase2[0]&&py===caveLadderBase2[1])return{tx:caveLadderBase2[0],ty:caveLadderBase2[1]-1,label:'SUBIR',kind:'up',n:2};return null}
function ladderHover(info){if(!info)return false;const wx=mx+camX,wy=my+camY;const x=info.tx*T,y=info.ty*T;return wx>=x-4&&wx<=x+T+4&&wy>=y-30&&wy<=y+T+4}
function tryLadderClick(){const info=ladderPromptInfo();if(!info||!ladderHover(info))return false;if(info.kind==='down')enterCave(info.cave,info.n);else exitCave(info.n);return true}
function drawLadderPrompt(cx,cy){const info=ladderPromptInfo();if(!info)return;const x=Math.round(info.tx*T+16-cx),y=Math.round(info.ty*T-cy);const ix=x-11,iy=y-30;X.fillStyle='#efe0bd';X.fillRect(ix,iy,22,22);X.strokeStyle='#6b4423';X.lineWidth=2;X.strokeRect(ix+1,iy+1,20,20);X.fillStyle='#6b4423';X.fillRect(ix+6,iy+4,3,14);X.fillRect(ix+13,iy+4,3,14);for(let k=0;k<3;k++)X.fillRect(ix+6,iy+7+k*5,10,2);if(ladderHover(info)){X.font='700 11px Oswald,sans-serif';X.textAlign='center';const w=X.measureText(info.label).width+14;X.fillStyle='#efe0bd';X.fillRect(x-w/2,iy-22,w,16);X.strokeStyle='#6b4423';X.strokeRect(x-w/2+1,iy-21,w-2,14);X.fillStyle='#4a2f14';X.fillText(info.label,x,iy-10)}}
function tryCaveGather(){
 if(!P||!inCave||typeof curGather==='undefined')return false;
 let best=null,bd=1e9;
 for(const n of curGather){const k='cave'+(curCave?curCave.idx:0)+':'+n.tx+','+n.ty;if(gatherTaken[k]&&fruitTotalMin()<gatherTaken[k])continue;const d=Math.hypot(P.x-n.x,P.y-n.y);if(d<48&&d<bd){bd=d;best=n}}
 if(!best)return false;
 const item=best.kind==='arcilla'?'bloqueArcilla':best.kind;
 const n=best.kind==='piedra'?1+Math.floor(Math.random()*2):1;
 if(!invCanAdd(item)){showSign('INVENTARIO LLENO, DEBES DESCARTAR ALGO');return true}
 invAdd(item,n);gatherTaken['cave'+(curCave?curCave.idx:0)+':'+best.tx+','+best.ty]=fruitTotalMin()+1440;
 P.useT=.3;P.useKind='pick';sPickup();itemFeed(item,n);return true;
}
function tryGatherNode(){
 if(!P||inCave||typeof gatherNodes==='undefined')return false;
 let best=null,bd=1e9;
 for(const n of gatherNodes){
  const k=n.tx+','+n.ty;if(gatherTaken[k]&&fruitTotalMin()<gatherTaken[k])continue;
  const d=Math.hypot(P.x-n.x,P.y-n.y);if(d<46&&d<bd){bd=d;best=n}
 }
 if(!best)return false;
 const item=best.kind==='arcilla'?'bloqueArcilla':best.kind;
 const n=best.kind==='fibra'?(best.big?6:3):(best.big?2+Math.floor(Math.random()*2):1);
 if(!invCanAdd(item)){showSign('INVENTARIO LLENO, DEBES DESCARTAR ALGO');return true}
 invAdd(item,n);gatherTaken[best.tx+','+best.ty]=fruitTotalMin()+1440;
 P.useT=.3;P.useKind='pick';sPickup();itemFeed(item,n);return true;
}
const PICK_TIER={picoPiedra:1,picoCobre:2,picoHierro:3,picoPlata:4,picoAcero:5,picoOro:6,picoCristal:7};
const MINE_INFO={cobre:{item:'menaCobre',tier:1},carbon:{item:'carbon',tier:2},hierro:{item:'menaHierro',tier:2},plata:{item:'menaPlata',tier:3},acero:{item:'menaAcero',tier:4},oro:{item:'menaOro',tier:5},cristal:{item:'cristalCuarzo',tier:6},obsidiana:{item:'obsidiana',tier:7}};
function mineRespawnHours(tier){return tier<=2?5:tier<=4?6:tier===5?7:8}
/* Reserva de cada montoncito en CICLOS completos de picado (orden de Stiven
   2026-12-08): entre más rara la mina, menos ciclos. El cobre da 3 veces la
   cantidad asignada y el montoncito desaparece. Un ciclo completo (las 4
   pasadas del pico mantenido, 4 segundos) consume 1. La tecla E ya no
   pica (orden 2026-12-08 19:00). */
const MINE_CYCLES={carbon:5,cobre:3,hierro:4,plata:3,acero:3,oro:3,cristal:3,obsidiana:3};
function mineCyclesFor(type){return MINE_CYCLES[type]||3}
function mineKey(m){return m.key||((curCave?curCave.idx:0)+','+m.tx+','+m.ty)}
function mineResLeft(m){const k=mineKey(m),max=mineCyclesFor(m.type);let st=mineState[k];if(st===undefined){st={r:max,at:0};mineState[k]=st}else if(typeof st==='number'){st={r:max,at:0};mineState[k]=st}else if(st.r>max)st.r=max;/* partidas viejas: la reserva era 20-40 tandas, se recorta a la nueva escala */return st}
function mineDeplete(m,st){const info=MINE_INFO[m.type];st.at=fruitTotalMin()+mineRespawnHours(info.tier)*60;showSign('Mina agotada',m.x,m.y-8)}
function mineRespawnTick(){if((!inCave&&!inTestZone)||!curMines||!P)return;const now=fruitTotalMin();for(const m of curMines){const st=mineState[mineKey(m)];if(!st||typeof st==='number'||!st.at)continue;if(now>=st.at&&Math.hypot(P.x-m.x,P.y-m.y)>320){st.r=mineCyclesFor(m.type);st.at=0}}}
function tryMine(){
 if(!P||(!inCave&&!inTestZone)||typeof curMines==='undefined')return false;
 let best=null,bd=1e9;
 for(const m of curMines){if(mineResLeft(m).r<=0)continue;const d=Math.hypot(P.x-m.x,P.y-m.y);if(d<48&&d<bd){bd=d;best=m}}
 if(!best)return false;
 const info=MINE_INFO[best.type];
 let tier=0;for(const s of hotbar.slice(0,2))if(s&&PICK_TIER[s.id])tier=Math.max(tier,PICK_TIER[s.id]);
 if(tier<info.tier){showSign('Necesitas un pico mejor para esta mina',best.x,best.y-8);return true}
 if(!invCanAdd(info.item)){showSign('INVENTARIO LLENO, DEBES DESCARTAR ALGO');return true}
 const st=mineResLeft(best);st.r-=0.25;if(st.r<=0)mineDeplete(best,st);
 invAdd(info.item,1);itemFeed(info.item,1);
 if(best.type==='obsidiana'&&Math.random()<0.08){invAdd('diamante',1);itemFeed('diamante',1)}
 P.useT=.3;P.useKind='pick';sPickup();return true;
}
function tryInteract(){if(typeof inTestZone!=='undefined'&&inTestZone&&tryTestSign())return;if(typeof tryWorkbenchInteract==='function'&&tryWorkbenchInteract())return;if(typeof tryLavaboInteract==='function'&&tryLavaboInteract())return;if(typeof tryBedInteract==='function'&&tryBedInteract())return;if(tryPickupLogs())return;/* picar minerales NO es con E (orden 2026-12-08 19:00): solo clic mantenido con el pico apto equipado */if(tryCaveGather())return;if(tryGatherNode())return;
 {const tx0=Math.floor(P.x/T),ty0=Math.floor(P.y/T);let bf=null,bd2=1e9;
  for(let j=ty0-1;j<=ty0+1;j++)for(let i=tx0-1;i<=tx0+1;i++){if(!fruitReady(i,j))continue;const d=Math.hypot(i*T+16-P.x,j*T+16-P.y);if(d<bd2){bd2=d;bf=[i,j]}}
  if(bf){shakeFruit(bf[0],bf[1]);return}}
 const tx=Math.floor(P.x/T),ty=Math.floor(P.y/T);let best=null,bd=1e9;
 for(let j=ty-1;j<=ty+1;j++)for(let i=tx-1;i<=tx+1;i++){
  const t=M[j]&&M[j][i];if(!INTERACTABLES[t])continue;
  const d=Math.hypot(i*T+16-P.x,j*T+16-P.y);
  if(d<bd){bd=d;best=[i,j,t]}
 }
 if(best)INTERACTABLES[best[2]].use(best[0],best[1]);
}

const GAME_VERSION='2026.11.30';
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
function showSign(text,wx,wy){
 const el=$('sign');if(!el){toast(text);return}
 el.textContent=text;signAnchor=(typeof wx==='number')?[wx,wy]:null;
 el.classList.add('show');updateSignPos();
 if(signT)clearTimeout(signT);
 signT=setTimeout(()=>{el.classList.remove('show');signAnchor=null},4200);
}
function updateSignPos(){
 const el=$('sign');if(!el||!signAnchor||!el.classList.contains('show'))return;
 el.style.left=((signAnchor[0]-camX)/VW*100)+'%';
 el.style.top=((signAnchor[1]-camY)/VH*100)+'%';
}
