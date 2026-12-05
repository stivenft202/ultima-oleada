/* clock.js — Reloj, clima y ciclo día/noche.
   Scripts clásicos con globales compartidas: cargar en el orden de index.html. */
/* ---------- RELOJ, CLIMA Y CICLO DÍA/NOCHE ---------- */
/* 1 s real = 10 min de juego (un día completo = 144 s reales). */
let gameMin=420,clockVisible=true,weather='sunny',wxT=25,Wx=[],wxAcc=0;
let thunderT=rr(8,18),flash=0,bolt=null;let wxWheelOpen=false,timePanelOpen=false,wxWheelFrom='play',timePrevSt='play',timeEditH=7,timeEditM=0;
function fmtTime(){return String(Math.floor(gameMin/60)%24).padStart(2,'0')+':'+String(Math.floor(gameMin)%60).padStart(2,'0')}
/* ---------- CLIMA NUEVO (rama clima-nuevo) ----------
   Un solo clima regional con máquina de estados, régimen lento de
   varios días, temperatura con histéresis y filtro por bioma.
   Todo el ajuste vive en WX_TUNING; la lógica no se toca para afinar. */
const WX_TUNING={
 /* Duraciones en segundos reales (1 s = 10 min de juego). */
 despejadoMin:70,despejadoMax:180, /* base; se escala con f y dynWx */
 nubladoMin:8,nubladoMax:20,
 lluviaMin:30,lluviaMax:70,
 nieveMin:30,nieveMax:70,
 calmaMin:30,        /* calma mínima tras precipitar (p=0) */
 maxDry:432,         /* tope de sequía: 3 días de juego */
 fadeSeg:8,          /* fundido de intensidad al empezar/terminar */
 fadeBiomaSeg:4,     /* fundido al cruzar de bioma */
 fMin:0.2,fMax:0.4,  /* fracción objetivo de precipitación */
 calmaFactor:0.35,   /* despejado medio = D_calma * calmaFactor */
 /* Régimen lento (2-5 días de juego) y su probabilidad base. */
 regimenMin:288,regimenMax:720,
 regimenP:{seco:0.15,variable:0.40,humedo:0.70},
 regimenDriftT:{seco:2,variable:0,humedo:-1}, /* deriva de temperatura */
 regimenMatriz:{seco:{seco:0.3,variable:0.6,humedo:0.1},variable:{seco:0.3,variable:0.4,humedo:0.3},humedo:{seco:0.1,variable:0.6,humedo:0.3}},
 /* dynWx 1-5: factor de duración de despejado y tope de eventos/día. */
 dynFactor:[2,1.41,1,0.71,0.5],dynMaxEv:[1,1,2,3,3],
 /* Temperatura: nieve si T<=0, lluvia si T>=3, entre 0 y 3 manda el
    último tipo. Ciclo diario ±4 (máx ~15 h, mín ~3-5 h). */
 tempNieve:0,tempLluvia:3,diurnalAmp:4
};
/* Tabla por bioma según el id real de BM (plano BM[ty*MW+tx]):
   0 pradera, 1 desierto, 2 ciudad (legado, sin uso), 3 jungla,
   4 bosque, 5 pantano. Playa/costa cae en pradera (id 0). */
const WX_BIOMES=[
 {n:'pradera',precipMul:1.0,offsetT:0,reachLluvia:1,nieve:true,truenos:true,sequia:true},
 {n:'desierto',precipMul:0.10,offsetT:18,reachLluvia:0.10,nieve:false,truenos:false,sequia:false},
 {n:'ciudad',precipMul:1.0,offsetT:1,reachLluvia:1,nieve:true,truenos:true,sequia:true},
 {n:'jungla',precipMul:1.3,offsetT:1.5,reachLluvia:1,nieve:true,truenos:true,sequia:true}, /* +1.5 (no +3): con +3 la nieve era imposible en el simulador */
 {n:'bosque',precipMul:1.1,offsetT:-2,reachLluvia:1,nieve:true,truenos:true,sequia:true},
 {n:'pantano',precipMul:1.3,offsetT:1,reachLluvia:1,nieve:true,truenos:true,sequia:true}
];
/* PRNG con semilla (mulberry32): el clima no usa Math.random(). */
function wxRng(S){S.rngState=(S.rngState+0x6D2B79F5)>>>0;let t=S.rngState;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}
function wxF(){const c=(typeof worldProfile!=='undefined'&&worldProfile)?worldProfile.climate:[.5,.35,.15];return Math.max(WX_TUNING.fMin,Math.min(WX_TUNING.fMax,1-c[0]))}
function wxShareNieve(){const c=(typeof worldProfile!=='undefined'&&worldProfile)?worldProfile.climate:[.5,.35,.15];const d=c[1]+c[2];return d>0?c[2]/d:0}
/* Calibra T0 para que nieve/(lluvia+nieve) ≈ share_nieve del mundo,
   muestreando horas y regímenes con el bioma pradera de decisión. */
function wxCalibraT0(){const share=Math.min(0.5,wxShareNieve()*1.6); /* factor: la histéresis por rachas reduce la nieve efectiva */const calc=T0=>{let sn=0,ra=0;for(let h=0;h<24;h+=0.5)for(const dr of[2,0,-1]){const T=T0+dr+WX_TUNING.diurnalAmp*Math.sin((h-9)*Math.PI/12);if(T<=WX_TUNING.tempNieve)sn++;else if(T>=WX_TUNING.tempLluvia)ra++}return(sn+ra)>0?sn/(sn+ra):0};let lo=-12,hi=16;for(let i=0;i<40;i++){const mid=(lo+hi)/2;if(calc(mid)>share)lo=mid;else hi=mid}return(lo+hi)/2}
function wxTemp(S,bioma,hora){return S.T0+WX_BIOMES[bioma].offsetT+WX_TUNING.regimenDriftT[S.regime]+WX_TUNING.diurnalAmp*Math.sin((hora-9)*Math.PI/12)}
function wxDur(S,a,b){return a+wxRng(S)*(b-a)}
function wxDespejadoDur(S,dyn){const f=wxF();const evMedia=(WX_TUNING.lluviaMin+WX_TUNING.lluviaMax)/2;const dCalma=evMedia*(1-f)/f;const media=Math.max(35,dCalma*WX_TUNING.calmaFactor)*WX_TUNING.dynFactor[Math.max(0,Math.min(4,(dyn||3)-1))];return media*(0.6+wxRng(S)*0.8)}
function wxNuevoEstado(seed){const S={seed:seed,state:'despejado',t:0,regime:'variable',regT:0,dry:[0,0,0,0,0,0],gap:999,evToday:0,lastKind:'rain',kind:'rain',reach:[0,0,0,0,0,0],wxInt:0,cloud:0,rngState:((seed^0x51ab3)>>>0)||1,T0:wxCalibraT0(),lastBioma:0,prevMin:420};S.t=wxDespejadoDur(S,3);S.regT=wxDur(S,WX_TUNING.regimenMin,WX_TUNING.regimenMax);return S}
let WS=null;
function wxInit(seed){WS=wxNuevoEstado(seed===undefined?((typeof mapSeed!=='undefined')?mapSeed:1):seed);weather='sunny';wxT=WS.t;return WS}
function wxIniciaEvento(S,bioma,hora,forzado){
 let kind=forzado;
 if(!kind){const T=wxTemp(S,bioma,hora);kind=T<=WX_TUNING.tempNieve?'snow':T>=WX_TUNING.tempLluvia?'rain':S.lastKind;
  /* Histéresis reforzada: el tipo solo cambia tras al menos un día
     de calma y dos días con el tipo actual, para no ver lluvia y
     nieve el mismo día ni alternar tipos a cada rato. */
  if(kind!==S.lastKind&&(S.gap<144||(S.kindAge||999)<288))kind=S.lastKind;
  if(kind!==S.lastKind)S.kindAge=0}
 if(kind==='snow'&&!WX_BIOMES[bioma].nieve)kind='rain'; /* en desierto nunca nieva */
 S.kind=kind;S.state=kind==='rain'?'lluvia':'nieve';
 S.t=kind==='rain'?wxDur(S,WX_TUNING.lluviaMin,WX_TUNING.lluviaMax):wxDur(S,WX_TUNING.nieveMin,WX_TUNING.nieveMax);
 for(let b=0;b<6;b++){const B=WX_BIOMES[b];S.reach[b]=kind==='snow'?(B.nieve?1:0):(wxRng(S)<B.reachLluvia?1:0);if(S.reach[b])S.dry[b]=0}
 S.evToday++;S.gap=0;
}
/* Paso del modelo (sin DOM): lo usan el juego y wxSimulate. */
function wxStep(S,dt,bioma,hora,dyn){
 dyn=Math.max(1,Math.min(5,dyn||3));
 S.regT-=dt;
 if(S.regT<=0){const row=WX_TUNING.regimenMatriz[S.regime];const r=wxRng(S);S.regime=r<row.seco?'seco':r<row.seco+row.variable?'variable':'humedo';S.regT=wxDur(S,WX_TUNING.regimenMin,WX_TUNING.regimenMax)}
 const enEvento=S.state==='lluvia'||S.state==='nieve';
 for(let b=0;b<6;b++)if(!(enEvento&&S.reach[b]))S.dry[b]+=dt;
 if(!enEvento)S.gap+=dt;
 S.kindAge=(S.kindAge===undefined?999:S.kindAge)+dt;
 /* Tope de sequía: al acercarse a maxDry, el despejado se corta y el
    siguiente nublado precipita seguro (la racha no pasa de 3 días). */
 if(S.state==='despejado'&&WX_BIOMES[bioma].sequia&&S.dry[bioma]>=WX_TUNING.maxDry-40){S.state='nublado';S.t=Math.min(S.t,3)}
 S.t-=dt;
 if(S.t<=0){
  if(S.state==='despejado'){S.state='nublado';S.t=wxDur(S,WX_TUNING.nubladoMin,WX_TUNING.nubladoMax)}
  else if(S.state==='nublado'){
   const B=WX_BIOMES[bioma];const cap=WX_TUNING.dynMaxEv[dyn-1];
   let p=WX_TUNING.regimenP[S.regime]*B.precipMul*(1+2*S.dry[bioma]/WX_TUNING.maxDry);
   if(B.sequia&&S.dry[bioma]>=WX_TUNING.maxDry-40)p=1;
   if(S.gap<WX_TUNING.calmaMin||S.evToday>=cap)p=0;
   if(wxRng(S)<Math.min(1,p))wxIniciaEvento(S,bioma,hora);
   else{S.state='despejado';S.t=wxDespejadoDur(S,dyn)}
  }else{S.lastKind=S.kind;S.state='nublado';S.t=wxDur(S,WX_TUNING.nubladoMin,WX_TUNING.nubladoMax);S.gap=0}
 }
 const objetivo=(S.state==='lluvia'||S.state==='nieve')&&S.reach[bioma]?1:0;
 const fade=(bioma!==S.lastBioma)?WX_TUNING.fadeBiomaSeg:WX_TUNING.fadeSeg;S.lastBioma=bioma;
 S.wxInt+=Math.max(-dt/fade,Math.min(dt/fade,objetivo-S.wxInt));S.wxInt=Math.max(0,Math.min(1,S.wxInt));
 const nubObjetivo=(S.state==='nublado'||((S.state==='lluvia'||S.state==='nieve')&&!S.reach[bioma]))?1:0;
 S.cloud+=Math.max(-dt/4,Math.min(dt/4,nubObjetivo-S.cloud));S.cloud=Math.max(0,Math.min(1,S.cloud));
}
function wxBiomaJugador(){if(!P||typeof BM==='undefined'||!BM)return 0;const tx=Math.floor(P.x/T),ty=Math.floor(P.y/T);if(tx<0||ty<0||tx>=MW||ty>=MH)return 0;const b=BM[ty*MW+tx];return(b>=0&&b<6)?b:0}
/* Actualización en partida: temporizadores congelados en cueva. */
function wxUpdate(dt){
 if(!WS||WS.seed!==((typeof mapSeed!=='undefined')?mapSeed:1))wxInit();
 if(typeof inCave!=='undefined'&&inCave){WS.wxInt=Math.max(0,WS.wxInt-dt/2);if(weather!=='sunny'){weather='sunny';setRainSound()}return}
 if(gameMin<WS.prevMin)WS.evToday=0;WS.prevMin=gameMin;
 wxStep(WS,dt,wxBiomaJugador(),gameMin/60,(typeof dynWx!=='undefined')?dynWx:3);
 const nuevo=WS.wxInt>0.02?WS.kind:'sunny';
 if(nuevo!==weather){weather=nuevo;setRainSound()}
 wxT=WS.t;
}
/* Partículas y truenos, compartidos por upd() y updDead(). */
function wxSpawnParticles(dt){
 if(typeof inCave!=='undefined'&&inCave){Wx.length=0;return}
 const bioma=wxBiomaJugador();const int=WS?WS.wxInt:0;
 if(weather==='rain'&&int>0.02){wxAcc+=dt*480*int;while(wxAcc>=1&&Wx.length<300){wxAcc--;const w=_wxFree.pop()||{};w.x=camX+rr(0,VW);w.y=camY+rr(-10,VH+10);w.vx=-30;w.vy=rr(420,620);w.k='r';Wx.push(w)}
  if(int>0.6&&WX_BIOMES[bioma].truenos){thunderT-=dt;if(thunderT<=0){thunderT=rr(6,20);flash=.9;bolt=makeBolt();sThunder()}}
  if(Math.random()<.6*fxQ*int&&Pa.length<350*fxQ)Pa.push(paNew(camX+rr(0,VW),camY+rr(0,VH),0,0,.22,'#9ac8f0',1,'p'))}
 if(weather==='snow'&&int>0.02){wxAcc+=dt*150*int;while(wxAcc>=1&&Wx.length<200){wxAcc--;const w=_wxFree.pop()||{};w.x=camX+rr(0,VW);w.y=camY+rr(-10,VH+10);w.vx=rr(-15,15);w.vy=rr(30,60);w.k='s';Wx.push(w)}}
 let wn=0;for(let i=0;i<Wx.length;i++){const w=Wx[i];w.x+=w.vx*dt+(w.k==='s'?Math.sin(Date.now()/700+w.y*.05)*8*dt:0);w.y+=w.vy*dt;if(w.y>camY+VH+10){if(w.k==='r'&&Pa.length<350*fxQ)Pa.push(paNew(w.x,camY+VH-4-rr(0,30),0,0,.22,'#9ac8f0',1,'p'));_wxFree.push(w)}else Wx[wn++]=w}Wx.length=wn;
}
/* Compatibilidad con llamadas viejas. */
function pickWeather(){wxUpdate(0)}
function wxInterval(){return WS?Math.max(1,WS.t):25}
function wxSerialize(){if(!WS)return null;return{seed:WS.seed,state:WS.state,t:WS.t,regime:WS.regime,regT:WS.regT,dry:WS.dry.slice(),gap:WS.gap,evToday:WS.evToday,lastKind:WS.lastKind,kind:WS.kind,reach:WS.reach.slice(),wxInt:WS.wxInt,cloud:WS.cloud,rngState:WS.rngState,T0:WS.T0}}
function wxRestore(d){if(!d||typeof d!=='object'){wxInit();return}WS=wxNuevoEstado(d.seed===undefined?mapSeed:d.seed);for(const k of['state','t','regime','regT','gap','evToday','lastKind','kind','wxInt','cloud','rngState','T0'])if(d[k]!==undefined)WS[k]=d[k];if(Array.isArray(d.dry))WS.dry=d.dry.slice(0,6);if(Array.isArray(d.reach))WS.reach=d.reach.slice(0,6);WS.prevMin=gameMin;weather=WS.wxInt>0.02?WS.kind:'sunny';setRainSound()}
function wxDebugLine(){if(!WS)return'clima: -';const b=wxBiomaJugador();return'clima '+WS.state+' · régimen '+WS.regime+' · quedan '+Math.max(0,WS.t).toFixed(0)+'s · seco '+WS.dry.map(v=>Math.round(v)).join('/')+' · eventos hoy '+WS.evToday+' · bioma '+WX_BIOMES[b].n+' · wxInt '+WS.wxInt.toFixed(2)}
/* Simulador en seco: jugador fijo en un bioma, sin render ni DOM. */
function wxSimulate(dias,biomaNombre,dyn){
 dias=dias||2000;dyn=Math.max(1,Math.min(5,dyn||3));
 let bioma=WX_BIOMES.findIndex(b=>b.n===biomaNombre);if(bioma<0)bioma=0;
 const S=wxNuevoEstado(12345);S.rngState=987654321;
 const total=dias*144;let precipT=0,lluviaT=0,nieveT=0,eventos=0,evMaxDia=0,evDia=0,rachaSeca=0,rachaMax=0,cambios=0,ultimoKind='',ultimoFin=-1e9;
 let estadoPrevio='despejado';
 for(let s=0;s<total;s++){
  const hora=((s%144)/144)*24;
  if(s>0&&s%144===0){evMaxDia=Math.max(evMaxDia,evDia);evDia=0;S.evToday=0}
  wxStep(S,1,bioma,hora,dyn);
  const ef=S.wxInt>0.02;
  if(ef){precipT++;if(S.kind==='rain')lluviaT++;else nieveT++;rachaSeca=0}else{rachaSeca++;rachaMax=Math.max(rachaMax,rachaSeca)}
  if((S.state==='lluvia'||S.state==='nieve')&&estadoPrevio!=='lluvia'&&estadoPrevio!=='nieve'){if(S.reach[bioma]){eventos++;evDia++;if(ultimoKind&&ultimoKind!==S.kind&&(s-ultimoFin)<144)cambios++;ultimoKind=S.kind}}
  if(estadoPrevio==='lluvia'||estadoPrevio==='nieve')ultimoFin=s;
  estadoPrevio=S.state;
 }
 evMaxDia=Math.max(evMaxDia,evDia);
 const r={bioma:WX_BIOMES[bioma].n,dynWx:dyn,fObjetivo:+wxF().toFixed(3),pctPrecip:+(100*precipT/total).toFixed(1),rachaSecaMaxDias:+(rachaMax/144).toFixed(2),eventosPorDia:+(eventos/dias).toFixed(2),eventosMaxDia:evMaxDia,cambiosLluviaNieve:cambios,shareNieve:(lluviaT+nieveT)>0?+(nieveT/(lluviaT+nieveT)).toFixed(3):0,shareObjetivo:+wxShareNieve().toFixed(3),lluviaPor10Dias:+(eventos/dias*10).toFixed(2)};
 console.log('wxSimulate',JSON.stringify(r));return r;
}
/* Lluvia continua (sin tandas): cada gota tiene su propia velocidad y nace en una altura al azar de toda la pantalla, no solo arriba. Al cambiar el clima se siembra la pantalla entera de gotas/copos para no esperar a que caigan desde arriba. */
function seedWx(){Wx.length=0;wxAcc=0;if(typeof inCave!=='undefined'&&inCave)return;if(weather==='rain'){for(let i=0;i<180;i++)Wx.push({x:camX+rr(0,VW),y:camY+rr(-10,VH+10),vx:-30,vy:rr(420,620),k:'r'})}else if(weather==='snow'){for(let i=0;i<150;i++)Wx.push({x:camX+rr(0,VW),y:camY+rr(-10,VH+10),vx:rr(-15,15),vy:rr(30,60),k:'s'})}}
function dayLight(){const h=gameMin/60,KF=[[0,.78,0],[1,.92,0],[5,.92,0],[6,.92,0],[7,.3,.16],[9,.06,.04],[12,0,0],[17,0,0],[18,.18,.18],[20,.55,.06],[22,.78,0],[24,.78,0]];let a=KF[0],b=KF[KF.length-1];for(let i=0;i<KF.length-1;i++){if(h>=KF[i][0]&&h<=KF[i+1][0]){a=KF[i];b=KF[i+1];break}}const t=(h-a[0])/((b[0]-a[0])||1),te=t*t*(3-2*t);return{dark:a[1]+(b[1]-a[1])*te,warm:a[2]+(b[2]-a[2])*te}}
/* ---------- RUEDA DE CLIMA Y PANEL DE HORA — modo DIOS (barra) ---------- */
/* Se abren desde la barra DIOS; el juego se pausa mientras la rueda o
   el panel están abiertos, para que los enemigos no molesten. */
function setWeather(w){if(!WS)wxInit();if(w==='sunny'){WS.state='despejado';WS.t=wxDespejadoDur(WS,dynWx);WS.wxInt=0;weather='sunny'}else{wxIniciaEvento(WS,wxBiomaJugador(),gameMin/60,w);for(let b=0;b<6;b++)WS.reach[b]=(w==='snow'&&!WX_BIOMES[b].nieve)?0:1;WS.wxInt=1;weather=w}WS.evToday=0;WS.gap=999;wxT=WS.t;seedWx();setRainSound()}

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