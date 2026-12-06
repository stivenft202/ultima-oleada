/* clock.js — Reloj, clima y ciclo día/noche.
   Scripts clásicos con globales compartidas: cargar en el orden de index.html. */
/* ---------- RELOJ, CLIMA Y CICLO DÍA/NOCHE ---------- */
/* 1 s real = 10 min de juego (un día completo = 144 s reales). */
let gameMin=420,clockVisible=true,weather='sunny',wxT=25,Wx=[],wxAcc=0;
let thunderT=rr(8,18),flash=0,bolt=null;let wxWheelOpen=false,timePanelOpen=false,wxWheelFrom='play',timePrevSt='play',timeEditH=7,timeEditM=0;
function fmtTime(){return String(Math.floor(gameMin/60)%24).padStart(2,'0')+':'+String(Math.floor(gameMin)%60).padStart(2,'0')}
function pickWeather(){const r=Math.random();const w=(typeof worldProfile!=='undefined'&&worldProfile)?worldProfile.climate:[.5,.35,.15];weather=r<w[0]?'sunny':r<w[0]+w[1]?'rain':'snow';seedWx();setRainSound()}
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
function setWeather(w){weather=w;wxT=wxInterval();seedWx();setRainSound()}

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
const reload=()=>{if(st==='play'&&P.rl<=0&&P.wi!==4){const w=WP[P.wi];if(P.ammo<effMag(P.wi)&&(godMode||P.res[P.wi]>0)){P.rl=effRel(P.wi);P.rlTot=P.rl;playReload(P.wi)}else if(P.ammo<effMag(P.wi)){playNoAmmo();toast('SIN MUNICIÓN — compra en la tienda')}}};
const pause=()=>{if(typeof hideDismantle==='function')hideDismantle();if(st==='play')openPause();else if(st==='pause'){if(!$('controls').hidden||!$('options').hidden||!$('help').hidden)backToPause();else closePause()}};