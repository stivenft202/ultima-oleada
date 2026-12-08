/* clock.js — Reloj, clima y ciclo día/noche.
   Scripts clásicos con globales compartidas: cargar en el orden de index.html. */
/* ---------- RELOJ, CLIMA Y CICLO DÍA/NOCHE ---------- */
/* 1 s real = 10 min de juego (un día completo = 144 s reales). */
let gameMin=420,clockVisible=true,weather='sunny',wxT=25,Wx=[],wxAcc=0;
let thunderT=rr(8,18),flash=0,bolt=null;let wxWheelOpen=false,timePanelOpen=false,wxWheelFrom='play',timePrevSt='play',timeEditH=7,timeEditM=0;
function fmtTime(){return String(Math.floor(gameMin/60)%24).padStart(2,'0')+':'+String(Math.floor(gameMin)%60).padStart(2,'0')}
/* ---------- CLIMA CON ESTACIONES INTERNAS (orden de Stiven 2026-12-08) ----------
   3 estaciones que el jugador NO ve (verano, invierno de lluvia, invierno de
   nieve) repartidas en 12 meses internos de 30 días. Los meses soleados van
   repartidos, nunca seguidos. Cada día tiene como máximo UNA sesión de lluvia
   o nieve, de 2 a 5 horas de juego; si ya llovió hoy, no vuelve a llover hoy.
   La nieve solo cae en meses de nieve (se demora más en caer). El plan del día
   se deriva con semilla de (semilla del mundo + número de día): guardar y
   cargar no cambia el clima de ese día. Nada de esto se muestra en la interfaz. */
const WX_MONTHS=['verano','lluvia','verano','nieve','lluvia','verano','lluvia','nieve','verano','lluvia','nieve','verano'];
const WX_PROB={verano:{rain:.10,snow:0},lluvia:{rain:.55,snow:0},nieve:{rain:.15,snow:.45}};
let wxManual=false,wxManualDay=-1,_wxPlan=null;
function wxDayIndex(){return (typeof gameMode!=='undefined'&&gameMode==='supervivencia')?(typeof survDay!=='undefined'&&survDay?survDay:1):(typeof wave!=='undefined'&&wave?wave:1)}
function wxRng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function wxPlan(day){const seed=(typeof mapSeed!=='undefined'?mapSeed:7);if(_wxPlan&&_wxPlan.day===day&&_wxPlan.seed===seed)return _wxPlan;
 const month=WX_MONTHS[Math.floor((day-1)/30)%12],prob=WX_PROB[month];
 const rng=wxRng((seed*2654435761^day*40503^0x9E3779B9)>>>0),r=rng();
 const type=r<prob.snow?'snow':r<prob.snow+prob.rain?'rain':'sunny';
 let start=0,dur=0;if(type!=='sunny'){start=300+rng()*780;dur=120+rng()*180}/* empieza 05:00-18:00, dura 2-5 h, nunca cruza medianoche */
 _wxPlan={day,seed,month,type,start,end:start+dur,dur};return _wxPlan}
function climateTick(){const day=wxDayIndex();if(wxManual&&wxManualDay!==day)wxManual=false;if(wxManual)return;
 const plan=wxPlan(day),w=(plan.type!=='sunny'&&gameMin>=plan.start&&gameMin<plan.end)?plan.type:'sunny';
 if(w!==weather){weather=w;seedWx();setRainSound()}}
function pickWeather(){climateTick()}/* compatibilidad: ya no se sortea clima al azar varias veces al día */
/* Intervalo entre cambios de clima según el ajuste de clima dinámico
   (v2026-11-24): en 3 es el actual (20-50 s); cada punto duplica o
   divide por 2 el intervalo. En 1 (80-200 s) el clima casi no cambia
   en un día (144 s reales: si amanece soleado, anochece soleado);
   en 5 (5-12.5 s) cambia varias veces al día. */
function wxInterval(){const f=Math.pow(2,3-dynWx);return rr(20*f,50*f)}
/* Lluvia continua (sin tandas): cada gota tiene su propia velocidad y nace en una altura al azar de toda la pantalla, no solo arriba. Al cambiar el clima se siembra la pantalla entera de gotas/copos para no esperar a que caigan desde arriba. */
function seedWx(){Wx.length=0;wxAcc=0;if(typeof inCave!=='undefined'&&inCave)return;if(weather==='rain'){for(let i=0;i<180;i++)Wx.push({x:camX+rr(0,VW),y:camY+rr(-10,VH+10),vx:-30,vy:rr(420,620),k:'r'})}else if(weather==='snow'){for(let i=0;i<150;i++)Wx.push({x:camX+rr(0,VW),y:camY+rr(-10,VH+10),vx:rr(-15,15),vy:rr(30,60),k:'s'})}}
function dayLight(){const h=gameMin/60,KF=[[0,.78,0],[1,.92,0],[5,.92,0],[6,.92,0],[7,.3,.16],[9,.06,.04],[12,0,0],[17,0,0],[18,.18,.18],[20,.55,.06],[22,.78,0],[24,.78,0]];let a=KF[0],b=KF[KF.length-1];for(let i=0;i<KF.length-1;i++){if(h>=KF[i][0]&&h<=KF[i+1][0]){a=KF[i];b=KF[i+1];break}}const t=(h-a[0])/((b[0]-a[0])||1),te=t*t*(3-2*t);return{dark:a[1]+(b[1]-a[1])*te,warm:a[2]+(b[2]-a[2])*te}}
/* ---------- RUEDA DE CLIMA Y PANEL DE HORA — modo DIOS (barra) ---------- */
/* Se abren desde la barra DIOS; el juego se pausa mientras la rueda o
   el panel están abiertos, para que los enemigos no molesten. */
function setWeather(w){weather=w;wxManual=true;wxManualDay=wxDayIndex();seedWx();setRainSound()}/* rueda DIOS: manda hasta que cambia el día */

function openWxWheel(){if(!godMode||wxWheelOpen||timePanelOpen)return;if(st!=='play'&&st!=='shop')return;wxWheelFrom=st;st='wxwheel';wxWheelOpen=true;$('wxWheel').hidden=false}
function closeWxWheel(){if(!wxWheelOpen)return;wxWheelOpen=false;$('wxWheel').hidden=true;st=wxWheelFrom}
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
function openTimePanel(){if(!godMode||timePanelOpen||wxWheelOpen)return;if(st!=='play'&&st!=='shop')return;timePrevSt=st;st='timepanel';timePanelOpen=true;timeFocus='h';timeOrigMin=gameMin;timeEditH=Math.floor(gameMin/60)%24;timeEditM=Math.floor(gameMin)%60;renderTimeDisplay();$('timePanel').hidden=false}
function closeTimePanel(apply){if(!timePanelOpen)return;if(!apply)gameMin=timeOrigMin;timePanelOpen=false;$('timePanel').hidden=true;st=timePrevSt}
function makeBolt(){let x=rr(40,VW-40),y=0;const pts=[[x,y]];while(y<VH*.45){y+=rr(18,30);x+=rr(-22,22);x=Math.max(10,Math.min(VW-10,x));pts.push([x,y])}return pts}
const reload=()=>{if(st==='play'&&P.rl<=0&&P.wi!==4){const w=WP[P.wi];if(P.ammo<effMag(P.wi)&&(godMode||resOf(P.wi)>0)){P.rl=effRel(P.wi);P.rlTot=P.rl;playReload(P.wi)}else if(P.ammo<effMag(P.wi)){playNoAmmo();toast(gameMode==='supervivencia'?'SIN MUNICIÓN DE '+w.n:'SIN MUNICIÓN — compra en la tienda')}}};
const pause=()=>{if(typeof hideDismantle==='function')hideDismantle();if(st==='play')openPause();else if(st==='pause'){if(!$('controls').hidden||!$('options').hidden||!$('help').hidden)backToPause();else closePause()}};