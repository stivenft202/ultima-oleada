/* clock.js — Reloj, clima y ciclo día/noche.
   Scripts clásicos con globales compartidas: cargar en el orden de index.html. */
/* ---------- RELOJ, CLIMA Y CICLO DÍA/NOCHE ---------- */
/* Día de 18 minutos reales: el reloj
   avanza 1440 min de juego en 1080 s reales, o sea 4/3 min de juego
   por segundo real. Todo lo demás sigue en minutos/horas de juego
   (horarios de luz, sorteos a las 12:00, sesiones de clima de 2-5 h,
   reaparición de montoncitos a las 24 h, fogata de 5 h, meteorito
   diurno), así que no hubo que tocar eventos ni el núcleo: solo
   cambia la velocidad del reloj y esos tiempos duran en proporción
   menos tiempo real, como debe ser en un día más corto. */
const DAY_RATE=1440/1080; /* min de juego por segundo real */
let gameMin=360, /* mi partida nueva empieza a las 6:00 am */clockVisible=true,weather='sunny',wxT=25,Wx=[],wxAcc=0;
let thunderT=rr(8,18),flash=0,bolt=null;let wxWheelOpen=false,timePanelOpen=false,wxWheelFrom='play',timePrevSt='play',timeEditH=7,timeEditM=0;
function fmtTime(){return String(Math.floor(gameMin/60)%24).padStart(2,'0')+':'+String(Math.floor(gameMin)%60).padStart(2,'0')}
/* ---------- CLIMA CON ESTACIONES INTERNAS ----------
   3 estaciones que el jugador NO ve (verano, invierno de lluvia, invierno de
   nieve) repartidas en 12 meses internos de 12 días (año de 144 días; empieza
   en verano días 1-12, lluvia 13-24, verano 25-36, nieve 37-48...). Los meses
   soleados van repartidos, nunca seguidos. La sesión principal de lluvia o
   nieve puede empezar a CUALQUIER hora (00:00-23:59, incluida noche y
   madrugada), dura 2 a 5 horas de juego y puede cruzar la medianoche
   continuando al día siguiente como la misma sesión. Si ya llovió/nevó hoy,
   una segunda sesión el mismo día es muy difícil: 5% de probabilidad, al
   menos 4 horas después de terminar la primera, dentro del mismo día y de
   1 a 3 horas. Si ayer precipitó, hoy la probabilidad se multiplica por 0,12
   (el derrame que cruza medianoche no cuenta como sesión nueva). La nieve
   solo cae en meses de nieve (se demora más en caer). El plan de cada día se
   deriva con semilla de (semilla del mundo + número de día) y de si ayer
   precipitó, calculado iterativo con caché: guardar y cargar no cambia el
   clima. Nada de esto se muestra en la interfaz. */
const WX_MONTHS=['verano','lluvia','verano','nieve','lluvia','verano','lluvia','nieve','verano','lluvia','nieve','verano'];
const WX_PROB={verano:{rain:.10,snow:0},lluvia:{rain:.55,snow:0},nieve:{rain:.15,snow:.45}};
let wxManual=false,wxManualDay=-1,_wxPlan=null,_wxCache=null;
/* Intensidad de lluvia por categorias (pruebas): al empezar cada episodio de lluvia se sortea UNA categoria
   y se mantiene todo el episodio. Probabilidades: llovizna 35%,
   normal 40%, torrencial 18%, tormenta electrica potente 7%.
   Rendimiento: pool de particulas reutilizado (_wxFree) con tope fijo
   por categoria, sin asignaciones por fotograma y dibujo por lotes
   (un solo color para todas las gotas en renderer.js). */
const RAIN_CATS=[
 {n:'llovizna',p:.35,seed:70,rate:170,cap:120,vx:-18,vy0:340,vy1:480,len:4,al:.28,vol:.38,splash:.18,th0:0,th1:0,far:0},
 {n:'normal',p:.40,seed:180,rate:480,cap:300,vx:-30,vy0:420,vy1:620,len:6,al:.38,vol:1,splash:.6,th0:6,th1:20,far:.25},
 {n:'torrencial',p:.18,seed:300,rate:1350,cap:460,vx:-46,vy0:520,vy1:760,len:8,al:.44,vol:1.12,splash:.9,th0:3,th1:9,far:.2},
 {n:'tormenta',p:.07,seed:380,rate:1750,cap:560,vx:-58,vy0:580,vy1:840,len:9,al:.48,vol:1.25,splash:1,th0:1.6,th1:5,far:.15}];
let rainCat=1; /* categoria del episodio actual: 0 llovizna,1 normal,2 torrencial,3 tormenta */
/* Mi lluvia empieza y cesa progresivamente: rainFade va de 0 a 1 al
   empezar y de 1 a 0 al cesar, en 15 s llovizna, 20 s normal, 25 s
   torrencial y 30 s tormenta. Escala densidad de gotas, salpicaduras,
   granizo, velo oscuro y volumen; nada aparece ni se corta de golpe. */
const RAIN_FADE_DUR=[15,20,25,30];
let rainFade=0;
function rainFadeE(){const f=Math.max(0,Math.min(1,rainFade));return f*f*(3-2*f)}
function rainFadeTick(dt){const target=weather==='rain'?1:0;
 if(rainFade===target)return;
 const step=dt/(RAIN_FADE_DUR[rainCat]||20);
 rainFade=target>rainFade?Math.min(target,rainFade+step):Math.max(target,rainFade-step)}
function rollRainCat(r){let a=0;for(let i=0;i<4;i++){a+=RAIN_CATS[i].p;if(r<a)return i}return 1}
function rainCatP(){return RAIN_CATS[rainCat]||RAIN_CATS[1]}
/* Granizo (solo tormenta): tope bajo cayendo y en el suelo, vida corta
   con fundido, nunca se guarda en la partida. */
const HAIL_RATE=16,HAIL_FALL_CAP=36,HAIL_GND_CAP=90;
let HailG=[],_hailFree=[],hailAcc=0,hailFallN=0;
function setRainCat(n){rainCat=Math.max(0,Math.min(3,n|0));if(rainCat===0){thunderDelayT=0;flash=0;bolt=null}thunderT=rainCat===0?999:rr(rainCatP().th0,rainCatP().th1);if(weather==='rain'){seedWx();setRainSound()}}
function wxDayIndex(){return (typeof gameMode!=='undefined'&&gameMode==='supervivencia')?(typeof survDay!=='undefined'&&survDay?survDay:1):(typeof wave!=='undefined'&&wave?wave:1)}
function wxRng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function wxMakePlan(day,seed,prevPrecip){const month=WX_MONTHS[Math.floor((day-1)/12)%12],prob=WX_PROB[month];
 const f=prevPrecip?.12:1,rng=wxRng((seed*2654435761^day*40503^0x9E3779B9)>>>0),r=rng();
 const type=r<prob.snow*f?'snow':r<(prob.snow+prob.rain)*f?'rain':'sunny';
 let start=0,dur=0,start2=0,dur2=0;
 if(type!=='sunny'){start=rng()*1440;dur=120+rng()*180;/* cualquier hora, 2-5 h, puede cruzar medianoche */
  if(rng()<.05){const d2=60+rng()*120,earliest=start+dur+240,latest=1440-d2;/* segunda sesión: 5%, ≥4 h después, 1-3 h, dentro del mismo día */
   if(earliest<=latest){dur2=d2;start2=earliest+rng()*(latest-earliest)}}}
 const cat=type==='rain'?rollRainCat(rng()):1,cat2=type==='rain'?rollRainCat(rng()):1;/* categoria por sesion, derivada de la semilla: guardar/cargar no la cambia */
 return{day,seed,month,type,start,end:start+dur,dur,start2,end2:start2+dur2,dur2,cat,cat2,prevPrecip:!!prevPrecip}}
function wxPlan(day){day=Math.max(1,Math.floor(day)||1);const seed=(typeof mapSeed!=='undefined'?mapSeed:7);
 if(!_wxCache||_wxCache.seed!==seed)_wxCache={seed,arr:[],next:1};
 if(_wxCache.arr[day])return _wxPlan=_wxCache.arr[day];
 for(let d=_wxCache.next;d<=day;d++)_wxCache.arr[d]=wxMakePlan(d,seed,d>1&&_wxCache.arr[d-1].type!=='sunny');
 _wxCache.next=day+1;return _wxPlan=_wxCache.arr[day]}
function climateTick(){const day=wxDayIndex();if(wxManual&&wxManualDay!==day)wxManual=false;if(wxManual)return;
 const plan=wxPlan(day),prev=day>1?wxPlan(day-1):null;let w='sunny',rc=rainCat;
 if(prev&&prev.type!=='sunny'&&prev.end>1440&&gameMin<prev.end-1440){w=prev.type;rc=prev.cat}/* derrame de ayer cruzando medianoche: misma sesión y misma categoria */
 else if(plan.type!=='sunny'&&gameMin>=plan.start&&gameMin<plan.end){w=plan.type;rc=plan.cat}
 else if(plan.dur2>0&&gameMin>=plan.start2&&gameMin<plan.end2){w=plan.type;rc=plan.cat2}
 if(w==='rain'&&weather!=='rain')rainCat=(rc===undefined?1:rc);/* sorteo al inicio del episodio, fijo durante la lluvia */
 if(w!==weather){weather=w;seedWx();setRainSound()}}
function pickWeather(){climateTick()}/* compatibilidad: ya no se sortea clima al azar varias veces al día */
/* Intervalo entre cambios de clima según el ajuste de clima dinámico
   (v2026-11-24): en 3 es el actual (20-50 s); cada punto duplica o
   divide por 2 el intervalo. En 1 (80-200 s) el clima casi no cambia
   en un día (24 min reales: si amanece soleado, anochece soleado);
   en 5 (5-12.5 s) cambia varias veces al día. */
function wxInterval(){const f=Math.pow(2,3-dynWx);return rr(20*f,50*f)}
/* Lluvia continua (sin tandas): cada gota tiene su propia velocidad y nace en una altura al azar de toda la pantalla, no solo arriba. Al cambiar el clima se siembra la pantalla entera de gotas/copos para no esperar a que caigan desde arriba. */
function seedWx(){wxAcc=0;if(typeof inCave!=='undefined'&&inCave){Wx.length=0;hailFallN=0;return}
 if(weather==='snow'){Wx.length=0;hailFallN=0;for(let i=0;i<150;i++)Wx.push({x:camX+rr(0,VW),y:camY+rr(-10,VH+10),vx:rr(-15,15),vy:rr(30,60),k:'s'});return}
 /* Lluvia que empieza, cambia de intensidad o cesa: conservo las gotas
    que ya caen y dejo que rainFade suba o baje la densidad poco a
    poco; solo quito copos de nieve si venia de nevar. La nieve queda
    como estaba (siembra de una), no comparte este fundido. */
 let wn=0;for(let i=0;i<Wx.length;i++){if(Wx[i].k!=='s')Wx[wn++]=Wx[i];else _wxFree.push(Wx[i])}Wx.length=wn;
 if(weather!=='rain'||rainCat<3)hailFallN=0}
function dayLight(){const h=gameMin/60,KF=[[0,.78,0],[1,.92,0],[5,.92,0],[6,.38,.18],[7,.08,.06],[9,.06,.04] /* amanecer: a las 6 ya aclara, a las 7 es de dia */,[12,0,0],[17,0,0],[18,.18,.18],[20,.55,.06],[22,.78,0],[24,.78,0]];let a=KF[0],b=KF[KF.length-1];for(let i=0;i<KF.length-1;i++){if(h>=KF[i][0]&&h<=KF[i+1][0]){a=KF[i];b=KF[i+1];break}}const t=(h-a[0])/((b[0]-a[0])||1),te=t*t*(3-2*t);return{dark:a[1]+(b[1]-a[1])*te,warm:a[2]+(b[2]-a[2])*te}}
/* ---------- RUEDA DE CLIMA Y PANEL DE HORA — modo DIOS (barra) ---------- */
/* Se abren desde la barra DIOS; el juego se pausa mientras la rueda o
   el panel están abiertos, para que los enemigos no molesten. */
function setWeather(w,cat){if(w==='rain'){if(cat!==undefined&&cat!==null)rainCat=Math.max(0,Math.min(3,cat|0));/* DIOS elige intensidad exacta en la rueda: sin sorteo */else if(weather!=='rain')rainCat=rollRainCat(Math.random());if(rainCat===0){thunderDelayT=0;flash=0;bolt=null}thunderT=rainCat===0?999:rr(rainCatP().th0,rainCatP().th1)}weather=w;wxManual=true;wxManualDay=wxDayIndex();seedWx();setRainSound()}/* rueda DIOS: manda hasta que cambia el día */
/* Intensidades de lluvia en la rueda DIOS (pruebas): clic en LLUVIA muestra 4 iconos (llovizna/normal/torrencial/
   tormenta) y la elegida arranca exacta, sin sorteo. La lluvia natural
   sigue sorteando la suya. VOLVER o ESC regresa a la rueda. */
let wxRainCatsOpen=false;
function wxShowRainCats(){wxRainCatsOpen=true;$('wxWheelMain').hidden=true;$('wxRainCats').hidden=false;$('wxSub').textContent='Elige la intensidad de la lluvia'}
function wxHideRainCats(){wxRainCatsOpen=false;$('wxRainCats').hidden=true;$('wxWheelMain').hidden=false;$('wxSub').textContent='Elige el clima (modo DIOS)'}

function openWxWheel(){if(!godMode||wxWheelOpen||timePanelOpen)return;if(typeof hideGameTooltips==='function')hideGameTooltips();if(st!=='play'&&st!=='shop')return;wxWheelFrom=st;st='wxwheel';wxWheelOpen=true;wxHideRainCats();$('wxWheel').hidden=false}
function closeWxWheel(){if(!wxWheelOpen)return;wxWheelOpen=false;wxHideRainCats();$('wxWheel').hidden=true;st=wxWheelFrom}
function fmtHM(h,m){return String(h).padStart(2,'0')+':'+String(m).padStart(2,'0')}
let timeFocus='h';
function renderTimeDisplay(){$('timeDisplay').textContent=fmtHM(timeEditH,timeEditM);$('timeHBox').textContent=String(timeEditH).padStart(2,'0');$('timeMBox').textContent=String(timeEditM).padStart(2,'0');$('timeHBox').classList.toggle('focus',timeFocus==='h');$('timeMBox').classList.toggle('focus',timeFocus==='m')}
/* Modificador de reloj in-game: cada ajuste se refleja al instante en el
   mundo (la luz cambia en vivo) con el juego en pausa; CONFIRMAR lo deja
   así y CANCELAR regresa a la hora guardada al abrir. */
let timeOrigMin=420;
function applyTimeEdit(){gameMin=timeEditH*60+timeEditM;renderTimeDisplay()}
function timeAdjH(d){timeEditH=(timeEditH+d+24)%24;applyTimeEdit()}
function timeAdjM(d){timeEditM=(timeEditM+d+60)%60;applyTimeEdit()}
function openTimePanel(){if(!godMode||timePanelOpen||wxWheelOpen)return;if(typeof hideGameTooltips==='function')hideGameTooltips();if(st!=='play'&&st!=='shop')return;timePrevSt=st;st='timepanel';timePanelOpen=true;timeFocus='h';timeOrigMin=gameMin;timeEditH=Math.floor(gameMin/60)%24;timeEditM=Math.floor(gameMin)%60;renderTimeDisplay();$('timePanel').hidden=false}
function closeTimePanel(apply){if(!timePanelOpen)return;if(!apply)gameMin=timeOrigMin;else if(typeof cricketsForceTonight==='function')cricketsForceTonight(); /* si pongo la hora a mano entre 20:00 y 02:00, fuerzo los grillos de esta noche */timePanelOpen=false;$('timePanel').hidden=true;st=timePrevSt}
function makeBolt(){let x=rr(40,VW-40),y=0;const pts=[[x,y]];while(y<VH*.45){y+=rr(18,30);x+=rr(-22,22);x=Math.max(10,Math.min(VW-10,x));pts.push([x,y])}return pts}
const reload=()=>{if(st==='play'&&P.rl<=0&&P.wi!==4&&!(P.boaT>0)){ /* enroscado: no recargo */const w=WP[P.wi];if(P.ammo<effMag(P.wi)&&(godMode||resOf(P.wi)>0)){P.rl=effRel(P.wi);P.rlTot=P.rl;/* Cohete (3 s) y lanzallamas (2 s): la recarga va por RELOJ REAL, igual que su sonido, aunque bajen los FPS (el dt del juego se topa a 0,05 y la alargaba) */P.rlEndT=(P.wi===10||P.wi===11)?performance.now()+P.rl*1000:0;P.rlLastT=performance.now();playReload(P.wi)}else if(P.ammo<effMag(P.wi)){playNoAmmo();toast(gameMode==='supervivencia'?'SIN MUNICIÓN DE '+w.n:'SIN MUNICIÓN — compra en la tienda')}}};
const pause=()=>{if(typeof barrilWinOpen!=='undefined'&&barrilWinOpen)return;if(typeof armarioWinOpen!=='undefined'&&armarioWinOpen)return;if(typeof workbenchWinOpen!=='undefined'&&workbenchWinOpen)return;if(typeof paintWinOpen!=='undefined'&&paintWinOpen)return; /* con mi ventanita de pintar abierta el mundo ya esta en pausa: no apilo el menu de pausa encima */if(typeof storageWinOpen!=='undefined'&&storageWinOpen)return;if(typeof hideDismantle==='function')hideDismantle();if(st==='play')openPause();else if(st==='pause'){if(!$('controls').hidden||!$('options').hidden||!$('help').hidden)backToPause();else closePause()}};