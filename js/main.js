/* main.js — Bucle principal e inicialización.
   Scripts clásicos con globales compartidas: cargar en el orden de index.html. */
let last=0, _loopErrT=0, _frameT0=0;function loop(t){_frameT0=performance.now();const d=Math.min(.05,(t-last)/1000||0);last=t;pad(); /* leo mi mando tambien con el mapa abierto: R3 y B deben poder cerrarlo */if(typeof camZoomTick==='function')camZoomTick(t);if(typeof chestOpenAt!=='undefined'&&chestOpenAt){if(st!=='play'||invOpen||!P||P.dead||Math.hypot(P.x-(chestOpenAt[0]*T+16),P.y-(chestOpenAt[1]*T+16))>3.2*T)closeChestInv()}if(typeof setRainSound==='function')setRainSound();if(typeof cricketsTick==='function')cricketsTick();if(typeof audioWatchdog==='function')audioWatchdog();if(typeof seaTick==='function')seaTick();try{if(st==='play'&&!(typeof bigMapOpen!=='undefined'&&bigMapOpen)&&!(typeof workbenchWinOpen!=='undefined'&&workbenchWinOpen)&&!(typeof paintWinOpen!=='undefined'&&paintWinOpen)&&!(typeof godWindowOpen==='function'&&godWindowOpen()))upd(d);else{ /* Con mi mapa, mi mesa de trabajo basica, mi ventanita de pintar paredes o una ventanita DIOS abierta dejo el mundo en pausa real: no corren enemigos, reloj ni hambre, y al cerrar todo sigue. */if(typeof flameStopLoop==='function')flameStopLoop();if(typeof burnStopLoop==='function')burnStopLoop();if(st==='dying'||st==='dead')updDead(d)}/* Fase F: render() solo cuando el mundo se ve. En menú, pausa, tienda y salida el overlay es opaco y el canvas queda tapado: dibujarlo cada frame (~3-4 ms) era trabajo perdido. En play, dying, dead, timepanel y wxwheel sí se ve. */if(typeof accReduceShake!=='undefined'&&accReduceShake&&shake>2)shake=2;if(typeof accReduceFlash!=='undefined'&&accReduceFlash&&typeof flash!=='undefined'&&flash>.22)flash=.22;if(P&&(st==='play'||st==='dying'||st==='dead'||st==='timepanel'||st==='wxwheel'||st==='inventory'||st==='charcreate'))render();if(typeof drawMinimap==='function')drawMinimap();if(typeof presentGame==='function')presentGame()}catch(_loopErr){console.error('[loop] error de frame (el juego sigue):',_loopErr);if(Date.now()-_loopErrT>10000){_loopErrT=Date.now();try{if(st==='play'&&P)showSign('Error interno — el juego sigue; si algo no responde, recarga la partida',P.x,P.y-44)}catch(e){}}}if(typeof updateHelpIcon==='function')updateHelpIcon();fpsTick(t);requestAnimationFrame(loop)}
/* FPS (INSERT): contador barato; el texto solo se escribe si está visible y cambió. */
let showFPS=false,_fpsN=0,_fpsT=0,_fpsVal=0,_fpsShown=-1;
function fpsTick(t){if(!_fpsT)_fpsT=t;_fpsN++;const el=t-_fpsT;if(el>=500){_fpsVal=Math.round(_fpsN*1000/el);_fpsN=0;_fpsT=t;if(showFPS&&_fpsVal!==_fpsShown){_fpsShown=_fpsVal;const e=document.getElementById('fpsTxt');if(e)e.textContent=_fpsVal+' FPS'}}}
function toggleFPS(){showFPS=!showFPS;const e=document.getElementById('fpsTxt');if(e){e.hidden=!showFPS;if(showFPS){e.textContent=_fpsVal+' FPS';_fpsShown=_fpsVal}}}
/* Pantalla de bioma (v2026-11-23e): JUGAR ya no arranca la partida
   directamente: muestra #biome y st se queda en 'menu' (la música del
   menú sigue sonando). Cada bioma arranca una partida nueva con semilla
   aleatoria en ese bioma; VOLVER regresa al menú principal. */
$('play').onclick=()=>{ac();preloadCineIntro();$('menu').hidden=true;$('biome').hidden=false};
/* Semilla escrita por el jugador: número de hasta 10 dígitos. Vacío =
   aleatoria. El botón ALEATORIA rellena un número visible para poder
   copiarlo y repetir ese mundo. */
function menuSeed(){const v=$('seedInput').value.replace(/\D/g,'');if(!v)return undefined;const n=parseInt(v,10);return isFinite(n)?Math.max(1,Math.min(2147483646,n)):undefined}
$('seedRandom').onclick=()=>{ac();$('seedInput').value=String(((Math.random()*2147483646)|0)+1)};
$('seedInput').addEventListener('input',e=>{e.target.value=e.target.value.replace(/\D/g,'').slice(0,10)});
$('seedInput').addEventListener('keydown',e=>e.stopPropagation());
$('seedInput').addEventListener('keyup',e=>e.stopPropagation());
let selMode='supervivencia';function selectMode(m){selMode=m;$('modeWaves').classList.toggle('sel',m==='oleadas');$('modeSurv').classList.toggle('sel',m==='supervivencia')}$('modeWaves').onclick=()=>{ac();sClick();selectMode('oleadas')};$('modeSurv').onclick=()=>{ac();sClick();selectMode('supervivencia')};drawModeCards();$('biomeStart').onclick=()=>{ac();if(selMode==='supervivencia')startCineIntro(menuSeed());else startWorldAsync(menuSeed(),'aleatorio',selMode)};
$('biomeBack').onclick=()=>{$('biome').hidden=true;$('menu').hidden=false};
$('gearImg').src=ITEM_ART_SRC&&ITEM_ART_SRC.engranaje?ITEM_ART_SRC.engranaje:'';$('gearBtn').onclick=()=>{if(typeof pause==='function')pause()};/* Iconos de barritas: imágenes IA pixel art con fondo transparente
   (assets/items/hud_*.png, 2026-12-17), ya no canvas 16x16. */drawMiniIcon($('klIco'),'skull');drawMiniIcon($('mnIco'),'money');drawMiniIcon($('zcIco'),'zombie');drawMiniIcon($('shIco'),'money');drawMiniIcon($('wammoIco'),'bullet');drawMiniIcon($('wxIcoSun'),'sun');drawMiniIcon($('wxIcoRain'),'rain');drawMiniIcon($('wxIcoSnow'),'snow');for(let i=0;i<4;i++)drawMiniIcon($('wxIcoRain'+i),'rain'+i);
$('clockBtn').onclick=()=>setClockVisible(!clockVisible);
$('wxSun').onclick=()=>{setWeather('sunny');closeWxWheel()};
$('wxRain').onclick=()=>wxShowRainCats();/* clic en LLUVIA: salen las 4 intensidades */
document.querySelectorAll('.wx-cat-btn').forEach(b=>{b.onclick=()=>{setWeather('rain',+b.dataset.cat);closeWxWheel()}});
$('wxRainBack').onclick=()=>wxHideRainCats();
$('wxSnow').onclick=()=>{setWeather('snow');closeWxWheel()};
$('timeHUp').onclick=()=>{timeFocus='h';timeAdjH(1)};
$('timeHDown').onclick=()=>{timeFocus='h';timeAdjH(-1)};
$('timeMUp').onclick=()=>{timeFocus='m';timeAdjM(1)};
$('timeMDown').onclick=()=>{timeFocus='m';timeAdjM(-1)};
$('timeHBox').onclick=()=>{timeFocus='h';renderTimeDisplay()};
$('timeMBox').onclick=()=>{timeFocus='m';renderTimeDisplay()};
/* Rueda del ratón: actúa sobre la unidad enfocada (horas por defecto al
   abrir, sin necesidad de clic previo; minutos tras tocarlos). */
$('timePanel').addEventListener('wheel',e=>{e.preventDefault();const d=e.deltaY<0?1:-1;if(timeFocus==='m')timeAdjM(d);else timeAdjH(d)},{passive:false});
$('timeQ7').onclick=()=>{timeEditH=7;timeEditM=0;applyTimeEdit()};
$('timeQ12').onclick=()=>{timeEditH=12;timeEditM=0;applyTimeEdit()};
$('timeQ18').onclick=()=>{timeEditH=18;timeEditM=0;applyTimeEdit()};
$('timeQ0').onclick=()=>{timeEditH=0;timeEditM=0;applyTimeEdit()};
$('timeOk').onclick=()=>closeTimePanel(true);
$('timeCancel').onclick=()=>closeTimePanel(false);

/* ---------- Herramientas de rendimiento (solo depuración) ----------
   En modo DIOS, tecla F3 muestra/oculta el overlay. Comando de estrés:
   window.__stress(80) o __stress(150,20) en la consola. No afecta al
   juego normal: sin overlay no se mide nada. */
const _perf={on:false,frames:[],upd:0,render:0,tufts:0,lastT:0,el:null,wrapped:false,buildTick:0,tuftDraw:0,tuftN:0,minimap:0,mmLast:0,mmMax:0,mmCount:0,present:0,shelter:0,shelterMax:0,flow:0,flowMax:0,sec:{}};
function _perfWrap(){
 if(_perf.wrapped)return;_perf.wrapped=true;
 const u0=upd,r0=render,c0=collectTufts,b0=buildTick,mm0=drawMinimap,pg0=presentGame,dt0=drawTuft,sh0=updateRainShelter,fl0=computeFlow;
 upd=function(dt){if(!_perf.on)return u0(dt);const a=performance.now();u0(dt);_perf.upd=performance.now()-a};
 render=function(){if(!_perf.on)return r0();_perf.tuftDraw=0;_perf.tuftN=0;const a=performance.now();r0();_perf.render=performance.now()-a};
 collectTufts=function(cx,cy){if(!_perf.on)return c0(cx,cy);const a=performance.now();const v=c0(cx,cy);_perf.tufts=performance.now()-a;return v};
 buildTick=function(){if(!_perf.on)return b0();const a=performance.now();b0();_perf.buildTick=performance.now()-a};
 drawMinimap=function(){if(!_perf.on)return mm0();const a=performance.now();mm0();const e=performance.now()-a;if(e>.05){_perf.mmLast=e;_perf.mmCount++;if(e>_perf.mmMax)_perf.mmMax=e}};
 presentGame=function(){if(!_perf.on)return pg0();const a=performance.now();pg0();_perf.present=performance.now()-a};
 drawTuft=function(u,cx,cy){if(!_perf.on)return dt0(u,cx,cy);const a=performance.now();dt0(u,cx,cy);_perf.tuftDraw+=performance.now()-a;_perf.tuftN++};
 updateRainShelter=function(dt){if(!_perf.on)return sh0(dt);const a=performance.now();sh0(dt);const e=performance.now()-a;if(e>.05){_perf.shelter=e;if(e>_perf.shelterMax)_perf.shelterMax=e}};
 computeFlow=function(){if(!_perf.on)return fl0();const a=performance.now();fl0();const e=performance.now()-a;_perf.flow=e;if(e>_perf.flowMax)_perf.flowMax=e};
}
function _perfStats(){
 const f=_perf.frames.slice(-300);if(!f.length)return'FPS -';
 const sorted=f.slice().sort((a,b)=>a-b);
 const avg=f.reduce((s,v)=>s+v,0)/f.length;
 const p95=sorted[Math.floor(sorted.length*.95)],p99=sorted[Math.floor(sorted.length*.99)];
 const tir=f.filter(v=>v>33).length;
 return 'FPS '+(1000/avg).toFixed(0)+' · frame '+avg.toFixed(1)+'ms p95 '+p95.toFixed(1)+' p99 '+p99.toFixed(1)+' · tirones '+tir+'\nupd '+_perf.upd.toFixed(2)+'ms · render '+_perf.render.toFixed(2)+'ms · hierba '+_perf.tufts.toFixed(2)+'ms\nbuildTick '+_perf.buildTick.toFixed(2)+'ms · dibujar hierba '+_perf.tuftDraw.toFixed(2)+'ms ('+_perf.tuftN+' matas) · present '+_perf.present.toFixed(2)+'ms\nminimapa ult '+_perf.mmLast.toFixed(2)+'ms max '+_perf.mmMax.toFixed(2)+'ms ('+_perf.mmCount+' dibujos) · refugio ult '+_perf.shelter.toFixed(2)+'ms max '+_perf.shelterMax.toFixed(2)+'ms · flujo ult '+_perf.flow.toFixed(2)+'ms max '+_perf.flowMax.toFixed(2)+'ms\ncapas: chunks '+(_perf.sec.chunks||0).toFixed(2)+' · espuma '+(_perf.sec.foam||0).toFixed(2)+' · nubes '+(_perf.sec.clouds||0).toFixed(2)+' · luz '+(_perf.sec.light||0).toFixed(2)+' · viñeta '+(_perf.sec.vig||0).toFixed(2)+'ms\nzombis '+Z.length+' · Wx '+Wx.length+' · Pa '+Pa.length+' · chunks '+chunkCache.size;
}
function _perfLoop(t){
 if(!_perf.on)return;
 if(_perf.lastT){_perf.frames.push(t-_perf.lastT);if(_perf.frames.length>600)_perf.frames.shift()}
 _perf.lastT=t;
 if(_perf.el&&t-(_perf.lastUp||0)>=500){_perf.lastUp=t;_perf.el.textContent=_perfStats()}
 requestAnimationFrame(_perfLoop);
}
function _perfToggle(){
 _perfWrap();_perf.on=!_perf.on;_perf.frames.length=0;_perf.lastT=0;
 if(_perf.on){
  if(!_perf.el){const d=document.createElement('div');d.style.cssText='position:absolute;left:6px;top:6px;z-index:99;background:rgba(10,8,4,.82);color:#ffe9a0;font:11px monospace;padding:6px 8px;white-space:pre;pointer-events:none';$('wrap').appendChild(d);_perf.el=d}
  _perf.el.style.display='';requestAnimationFrame(_perfLoop);
 }else if(_perf.el)_perf.el.style.display='none';
}
try{document.addEventListener('keydown',e=>{if(godMode&&e.code==='F3')_perfToggle()})}catch(e){}
window.__stress=function(n,sec){
 n=n||80;sec=sec||20;godMode=true;if(!_perf.on)_perfToggle();
 _perf.frames.length=0;
 setWeather('rain');
 for(let i=0;i<n;i++){const a=i/n*6.283,d=70+(i%7)*30;spawnZAt(P.x+Math.cos(a)*d,P.y+Math.sin(a)*d)}
 const dirs=[[1,0],[0,1],[-1,0],[0,-1]];let di=0;
 const iv=setInterval(()=>{const d=dirs[di++%4];K.r=d[0]>0?1:0;K.l=d[0]<0?1:0;K.d=d[1]>0?1:0;K.u=d[1]<0?1:0;md=true},700);
 setTimeout(()=>{clearInterval(iv);K.r=K.l=K.d=K.u=0;md=false;const r=_perfStats();console.log('[stress '+n+' zombis '+sec+'s] '+r.replace(/\n/g,' | '));toast('Estrés listo: mira la consola')},sec*1000);
 console.log('[stress] '+n+' zombis, lluvia, '+sec+' s…');
};

loadClockPref();setClockVisible(clockVisible);loadVolPrefs();setVol(vol);setVolMusic(volMusic);setVolAmb(volAmb);initDisplay();
loadNewOpts();syncNewOptsUI();loadAccOpts();
addEventListener('contextmenu',e=>e.preventDefault());{const cc=document.getElementById('chestClose');if(cc)cc.onclick=()=>closeChestInv()}loadKeys();rebuildKm();loadChar();renderCharSel();renderCtrlList();loadRec();renderRec();initAU();if(window.__boot)window.__boot(94);
/* Arranque rápido (2026-12-15): el menú NO genera el mundo 850.
   Antes newGame() aquí construía el mapa completo (~15 s medidos en
   Chromium de prueba) solo como fondo, y al jugar se generaba otro:
   la barrita se quedaba en 90-94% ese tiempo. El menú es opaco y el
   loop no dibuja el mundo en 'menu', así que basta un estado mínimo;
   el mundo real se genera al empezar la partida (newGame de verdad). */
st='menu';Z=[];Bu=[];Pa=[];if(typeof Pk!=='undefined')Pk=[];if(typeof Sp!=='undefined')Sp=[];if(typeof Bo!=='undefined')Bo=[];if(typeof Dm!=='undefined')Dm=[];
$('menu').hidden=false;requestAnimationFrame(loop);setMenuMusic();if(window.__boot)window.__boot(100); /* menú principal listo: 100% real */
/* Precarga de la intro pirata en reposo: paneles y música listos
   antes de EMPEZAR, sin frenar el arranque ni el menú. */
setTimeout(()=>{try{loadTreeImgs()}catch(e){}try{loadItemArt()}catch(e){}try{loadPilotSprites()}catch(e){}},250); /* arte pesado en reposo, tras ver el menú */
setTimeout(()=>{try{preloadCineIntro()}catch(e){}},600);
/* Intro: mi logo animado de STIVEN STUDIOS (3 s) y THE LAST WAVE.
   Con un clic sobre el fondo negro la quito y paso al menú. */
(function(){const el=$('intro'),tx=$('introText'),vid=$('introLogo');if(!el||!tx)return;let done=false,titleShown=false,safetyTimer=null,titleTimer=null;const timers=[];
 const end=(skip)=>{if(done)return;if(typeof capturing!=='undefined'&&capturing)return;done=true;timers.forEach(clearTimeout);clearTimeout(safetyTimer);clearTimeout(titleTimer);try{if(vid)vid.pause()}catch(e){}if(typeof window!=='undefined'){window.__introActive=false;if(skip)window.__introGuardUntil=Date.now()+800}
  /* Al omitir, la capa queda 800 ms invisible tragando el clic y el
     guardián de teclas ignora también el keyup (la barra espaciadora
     activa el botón enfocado al soltarla: por eso se abría la tienda). */
  if(skip){el.style.opacity='0';el.style.pointerEvents='auto';setTimeout(()=>{el.style.display='none'},800)}else el.style.display='none';
  try{document.querySelectorAll('#menu button').forEach(b=>{b.disabled=false})}catch(e){}try{if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();$('wrap').focus()}catch(e){}};
 if(typeof window!=='undefined'){window.__introEnd=end;window.__introActive=true;window.__introGuardUntil=0}
 /* Mi clic sobre el fondo negro quita mi intro sin reiniciarla;
    la capa invisible de end(true) traga ese mismo clic para que
    no active ninguna opción del menú que queda debajo. */
 el.onmousedown=e=>{e.preventDefault();e.stopPropagation();end(true)};el.oncontextmenu=e=>{e.preventDefault();e.stopPropagation()};try{document.querySelectorAll('#menu button').forEach(b=>{b.disabled=true})}catch(e){}
 /* Mi fase de título queda como estaba: entra en grande, se lee y se
    apaga antes de soltar el menú. Si mi video falla o se atasca, paso
    directo a esta fase para no quedarme en negro ni pegado. */
 const showTitle=()=>{if(done||titleShown)return;titleShown=true;clearTimeout(safetyTimer);clearTimeout(titleTimer);try{if(vid){vid.pause();vid.style.opacity='0'}}catch(e){}
  tx.textContent='THE LAST WAVE';tx.classList.add('big');requestAnimationFrame(()=>{tx.style.opacity='1'});
  timers.push(setTimeout(()=>{tx.style.opacity='0'},2900));
  timers.push(setTimeout(end,3800))};
 if(vid){
  vid.addEventListener('ended',()=>{clearTimeout(titleTimer);titleTimer=setTimeout(showTitle,250)});
  vid.addEventListener('error',showTitle);
  /* Arranco en silencio a propósito: el navegador bloquea mi audio
     automático y así mi animación sale una sola vez, sin reiniciarse
     por un clic. */
  try{vid.muted=true;vid.volume=.85;const p=vid.play();if(p&&p.catch)p.catch(showTitle)}catch(e){showTitle()}
  safetyTimer=setTimeout(showTitle,4800); /* red de seguridad si se atasca cargando */
 }else showTitle();
})();
/* ---------- Cinemática inicial de supervivencia (imágenes IA) ----------
   8 paneles con CROSSFADE suave entre todos (dos capas .cine-img que se
   alternan, 900 ms) y paneo/zoom suave DENTRO del letterbox
   (la imagen va completa entre las franjas, sin recorte: object-fit
   contain y escala Ken Burns <=1), botón OMITIR visible y pulsable desde el primer instante, música "The Buccaneer's Haul" de Shane
   Ivers (CC BY 4.0). La música y los paneles se PRECARGAN al abrir la
   pantalla de modo (preloadCineIntro desde JUGAR): antes el Audio se
   creaba en el mismo clic de EMPEZAR y, abriendo desde la carpeta de
   Drive, el mp3 tardaba en cargar y solo se oía al final. Al empezar
   volumen bajo (.45, antes .85: sonaba muy duro) y
   se espera a canplaythrough (máx. 1,5 s) para que música e imagen
   arranquen juntas; el fundido de salida dura los últimos 2,5 s y
   termina justo cuando aparece la barrita de carga (sin corte ni silencio).
   La imagen final se ve 3 s: las franjas se retiran a los 1,2 s y el
   creador aparece solo al cumplirse, sin clic ni tecla. */
const CINE_PANELS=[
 {src:'assets/images/intro/panel1.webp',d:5500,from:[.985,0,0],to:[1,-.6,.4]},
 {src:'assets/images/intro/panel2.webp',d:5000,from:[.99,.5,0],to:[1,0,.5]},
 {src:'assets/images/intro/panel3.webp',d:5000,from:[.985,-.7,0],to:[.995,.6,0]},
 {src:'assets/images/intro/panel4.webp',d:4500,from:[.99,0,-.6],to:[1,0,.6]},
 {src:'assets/images/intro/panel5.webp',d:5000,from:[1,0,.4],to:[.99,0,0]},
 {src:'assets/images/intro/panel6.webp',d:6000,from:[.985,0,0],to:[1,-.5,.4]},
 {src:'assets/images/intro/panel7.webp',d:5000,from:[1,.5,0],to:[.99,0,0]},
 {src:'assets/images/intro/panel8.webp',d:3000,from:[.99,0,.4],to:[1,0,0],barsOffAt:1200}];
let cineTimers=[],cineAudio=null,cineSeed=null,cineFadeIv=null,cineImgs=[],cineLayer=0;
const CINE_XFADE_MS=900;
/* Muestra un panel con crossfade sobre el anterior (que queda debajo
   opaco hasta que el nuevo lo tapa: nunca se ve negro ni rebota el
   panel saliente, como pasaba con el fadeAfter del panel 6, cuyo
   fundido se retiraba 350 ms antes de que entrara el panel 7). */
function showCinePanel(p,idx){
 const layers=[$('cineImg'),$('cineImgB')];if(!layers[0]||!layers[1])return;
 const inc=layers[cineLayer],out=layers[1-cineLayer];cineLayer=1-cineLayer;
 inc.src=p.src;inc.style.zIndex='2';out.style.zIndex='1';
 inc.style.transition='none';inc.style.opacity='0';
 inc.style.transform=`scale(${p.from[0]}) translate(${p.from[1]}%,${p.from[2]}%)`;
 void inc.offsetWidth;
 inc.style.transition=`opacity ${CINE_XFADE_MS}ms ease, transform ${p.d}ms linear, top 1.2s ease, height 1.2s ease`;
 inc.style.opacity='1';
 inc.style.transform=`scale(${p.to[0]}) translate(${p.to[1]}%,${p.to[2]}%)`;
 cineTimers.push(setTimeout(()=>{out.style.transition='none';out.style.opacity='0'},CINE_XFADE_MS+60));
}
function stopCineAudio(){
 clearInterval(cineFadeIv);cineFadeIv=null;
 if(!cineAudio)return;
 try{cineAudio.pause()}catch(e){}
 try{cineAudio.currentTime=0}catch(e){}
 cineAudio.volume=.45;
}
function preloadCineIntro(){
 try{
  if(!cineAudio){cineAudio=new Audio();cineAudio.preload='auto';cineAudio.src='assets/audio/music/intro-buccaneers-haul.ogg';cineAudio.volume=.45;if(typeof window!=='undefined')window.__cineAudio=cineAudio}
  /* Precargar no es reproducir: solo cargo el archivo si esta
     pausado; nunca llamo play() aqui. */
  if(cineAudio.paused&&!(typeof window!=='undefined'&&window.__cineActive))cineAudio.load();
 }catch(e){cineAudio=null}
 if(!cineImgs.length)CINE_PANELS.forEach(p=>{const i=new Image();i.src=p.src;cineImgs.push(i)});
}
function fadeCineAudio(ms){
 if(!cineAudio)return;const a=cineAudio,v0=a.volume,t0=performance.now();
 clearInterval(cineFadeIv);
 cineFadeIv=setInterval(()=>{const k=Math.min(1,(performance.now()-t0)/ms);a.volume=v0*(1-k);
  if(k>=1){clearInterval(cineFadeIv);cineFadeIv=null;try{a.pause()}catch(e){}}},50);
}
/* Generación diferida con progreso (2026-12-15): el clic en Omitir
   responde AL INSTANTE — se oculta la intro y aparece GENERANDO EL
   MUNDO en el mismo frame — y el mundo pesado se genera DESPUÉS de
   pintar esa pantalla (doble rAF), nunca dentro del clic. */
let _worldGenBusy=false;
function startWorldAsync(seed,biome,mode){
 if(!(typeof window!=='undefined'&&window.__cineActive))stopCineAudio();
 if(_worldGenBusy)return;_worldGenBusy=true;
 const el=$('worldLoading'),bar=$('worldBar'),pct=$('worldPct');
 const setP=p=>{if(bar)bar.style.width=p+'%';if(pct)pct.textContent=p+'%'};
 if(el){el.hidden=false;el.style.display='flex'}
 setP(5);
 if(typeof window!=='undefined')window.__worldGenLog={shownAt:performance.now(),genAt:null,doneAt:null};
 requestAnimationFrame(()=>requestAnimationFrame(async ()=>{
  /* Barrita por pasos reales (fase 3, 2026-12-17): el mundo se
     genera por etapas con respiros y el porcentaje es el de la
     etapa terminada, no un 35% fijo hasta el final. El modo y el
     bioma se fijan antes porque buildMap los usa (cuevas/perfil);
     newGame con mapReady no regenera el mapa. */
  gameMode=mode||'oleadas';if(gameMode==='supervivencia')biome='playa';
  startBiomeKey=biome||'aleatorio';
  if(typeof window!=='undefined'&&window.__worldGenLog)window.__worldGenLog.genAt=performance.now();
  try{
   await buildMapAsync(seed,850,p=>setP(Math.round(5+p*0.9)));
   newGame(seed,biome,mode,{charCreate:true,mapReady:true});openCharCreate(true); /* al empezar creo mi personaje con el creador nuevo en la isla, sin pestañas */
  }finally{
   setP(100);
   if(typeof window!=='undefined'&&window.__worldGenLog)window.__worldGenLog.doneAt=performance.now();
   setTimeout(()=>{if(el){el.hidden=true;el.style.display='none'}_worldGenBusy=false},180);
  }
 }));
}
function startCineIntro(seed){
 cineSeed=seed;const el=$('cine'),img=$('cineImg'),skip=$('cineSkip'),fade=$('cineFade');
 if(!el||!img){startWorldAsync(seed,'playa','supervivencia');return}
 ac();preloadCineIntro();
 if(typeof window!=='undefined'){window.__cineActive=true;window.__cineLog={clickAt:performance.now()}}
 $('biome').hidden=true;$('menu').hidden=true;el.hidden=false;el.classList.remove('bars-off');
 fade.style.opacity='0';skip.classList.add('show'); /* OMITIR visible y clicable desde el primer instante (2026-12-15) */cineLayer=0;[$('cineImg'),$('cineImgB')].forEach(im=>{if(im){im.style.transition='none';im.style.opacity='0';im.removeAttribute('src')}});
 skip.onmousedown=e=>{e.preventDefault();e.stopPropagation();endCineIntro(true)};skip.onclick=e=>{e.preventDefault();e.stopPropagation()};
 el.onmousedown=e=>{if(e.target!==skip){e.preventDefault();e.stopPropagation()}};
 el.oncontextmenu=e=>{e.preventDefault();e.stopPropagation()};
 /* Esperar a que la música pueda sonar de corrido (o 1,5 s como
    máximo) y arrancar paneles y música en el mismo instante. */
 let started=false;
 const begin=()=>{
  if(started||!(typeof window!=='undefined'&&window.__cineActive))return;started=true;
  if(typeof window!=='undefined')window.__cineLog.beginAt=performance.now();
  if(cineAudio){clearInterval(cineFadeIv);cineFadeIv=null;
   try{cineAudio.currentTime=0}catch(e){}
   cineAudio.volume=.45;
   const pr=cineAudio.play();if(pr&&pr.catch)pr.catch(()=>{const retry=()=>{if(typeof window!=='undefined'&&window.__cineActive)cineAudio.play().catch(()=>{})};cineAudio.addEventListener('canplay',retry,{once:true})});
  }
  let t=0;
  CINE_PANELS.forEach((p,idx)=>{
   cineTimers.push(setTimeout(()=>{
    if(typeof window!=='undefined'){window.__cineLog['panel'+(idx+1)+'At']=performance.now();
     if(idx===CINE_PANELS.length-1)window.__cineLog.finalAt=performance.now()}
    showCinePanel(p,idx);
    if(idx===CINE_PANELS.length-1&&p.barsOffAt)cineTimers.push(setTimeout(()=>el.classList.add('bars-off'),p.barsOffAt));
   },t));
   t+=p.d;
  });
  /* Fundido suave de 2,5 s que termina justo con la imagen final. */
  cineTimers.push(setTimeout(()=>fadeCineAudio(2500),Math.max(0,t-2500)));
  cineTimers.push(setTimeout(()=>endCineIntro(false),t));
 };
 /* Sin espera de audio (2026-12-15): los paneles arrancan ya y la
    música entra en cuanto pueda (begin ya reintenta en canplay);
    antes se esperaba canplaythrough hasta 1,5 s con pantalla negra
    y el OMITIR invisible hasta los 2 s. */
 begin();
}
function endCineIntro(skipped){
 if(typeof window!=='undefined'&&!window.__cineActive)return;
 if(typeof window!=='undefined'){window.__cineActive=false;if(window.__cineLog)window.__cineLog.creatorAt=performance.now()}
 cineTimers.forEach(clearTimeout);cineTimers=[];
 /* Al omitir o terminar, la musica pirata se corta aqui: solo
    suena durante la intro y no sigue en la carga ni en el creador.
    Al terminar normal el fundido de 2,5 s ya llego casi a cero. */
 stopCineAudio();
 const el=$('cine');if(el)el.hidden=true;[$('cineImg'),$('cineImgB')].forEach(im=>{if(im){im.style.transition='none';im.style.opacity='0'}});
 startWorldAsync(cineSeed,'playa','supervivencia'); /* clic responde ya; generar después, con progreso */
}
/* ---------- Iconos de ayuda E (accesibilidad, 2026-12-10) ----------
   Apagado por defecto; al activarlo en OPCIONES > OTROS, sobre el
   objeto usable con E más cercano (al lado o al frente) aparece la
   tecla de acción (o el botón del mando si está activo) flotando
   suave. Es un elemento DOM proyectado cada frame desde el mundo a
   pantalla (camX/camY/VW/VH, así sigue el zoom de cámara). Se oculta
   al alejarse y al abrir cualquier menú (regla de la casa); en modo
   construccion tambien sale, en todos los objetos interactuables. La eleccion es la misma de la accion E
   (interactTarget en data.js): el mas cercano entre dinamita, tiles
   (puertas, cofres, escaleras...), colocados, suelo, recoleccion y
   arbol frutal. */
let _helpIconMode='';
function helpIconTarget(){
 try{
  if(typeof accHelp==='undefined'||!accHelp||!P||P.dead||st!=='play')return null;
  if(typeof invOpen!=='undefined'&&invOpen)return null;
  if(typeof miniInv!=='undefined'&&miniInv)return null;
  if(typeof safeLockOpen!=='undefined'&&safeLockOpen)return null;
  if(typeof sleepWinOpen!=='undefined'&&sleepWinOpen)return null;
  if(typeof workbenchWinOpen!=='undefined'&&workbenchWinOpen)return null;
  /* En modo construccion mi E cafecita tambien sale en todos los objetos al acercarme. */
  if(typeof moveObj!=='undefined'&&moveObj)return null;
  if(typeof bedMode!=='undefined'&&bedMode)return null;
  if(typeof mesaMode!=='undefined'&&mesaMode)return null;
  if(typeof sleepSeq!=='undefined'&&sleepSeq)return null;
  for(const id of ['pause','options','controls','menu','shop','biome','cine','inventory','chestInv','safeLock','sleepWin','workbenchWin','furnaceWin','storageWin','paintWin','floorPaintWin','godInv','godTp','godMenu','survSave','discardPop','dead','help','wxWheel','timePanel']){
   const e=$(id);if(e&&!e.hidden)return null}
  /* Una sola eleccion compartida con la accion E: el botoncito se dibuja sobre
     el interactuable mas cercano y pulsar E acciona ese mismo, sin
     rutas distintas que puedan discrepar (puerta vs arbol). Los
     carteles de la zona de pruebas ya dibujan su propio E en canvas. */
  if(typeof interactTarget!=='function')return null;
  const t=interactTarget();
  if(!t||t.kind==='cartelPrueba'||t.sub==='barril'||t.sub==='armario')return null;
  if(t.kind==='colocado'&&typeof PD!=='undefined'&&PD.connected)return null; /* mi barril y mi armario ya dibujan su E pegadito */
  /* Mi botin del suelo y mi palo de madera ya dibujan la E cafecita
     estandar en canvas (drawEButton): si dejo tambien este icono
     general, la piedra y todo el botin salen con dos E. */
  if(t.kind==='botinSuelo'||t.kind==='rioBotella'||(t.kind==='recoleccion'&&t.sub==='paloMadera'))return null; /* mi botella del rio ya dibuja su E/A en canvas */
  return [t.x,t.y];
 }catch(e){return null}
}
let _padPromptBuilt=false;
function updatePadBasePrompt(){
 const el=$('padBasePrompt');if(!el)return null;
 /* Solo con mando conectado y al lado/frente de mi objeto de base:
    A Usar y X Mover / Desmontar animados al mismo tiempo. */
 const on=typeof PD!=='undefined'&&PD.connected&&st==='play'&&P&&!P.dead&&!(typeof invOpen!=='undefined'&&invOpen)&&!(typeof bigMapOpen!=='undefined'&&bigMapOpen)&&!(typeof padOptionsOpen==='function'&&padOptionsOpen())&&!(typeof padPlaceModeActive==='function'&&padPlaceModeActive())&&!(typeof padWindowOpen==='function'&&padWindowOpen());
 const t=on&&typeof padBaseTarget==='function'?padBaseTarget():null;
 if(!t){if(!el.hidden)el.hidden=true;return null}
 if(!_padPromptBuilt){_padPromptBuilt=true;el.innerHTML='';
  const mk=(btn,txt)=>{const chip=document.createElement('span');chip.className='pad-base-chip';if(typeof padBtnCanvas==='function')chip.appendChild(padBtnCanvas(btn));const sp=document.createElement('span');sp.textContent=txt;chip.appendChild(sp);el.appendChild(chip)};
  mk(typeof PAD_BIND!=='undefined'?PAD_BIND.action:0,'Usar');
  mk(typeof PAD_BIND!=='undefined'?PAD_BIND.options:2,'Mover / Desmontar');}
 el.style.left=((t.x-camX)/VW*100)+'%';
 el.style.top=((t.y-camY)/VH*100)+'%';
 if(el.hidden)el.hidden=false;
 return t;
}
function updateHelpIcon(){
 const el=$('helpIcon');if(!el)return;
 if(updatePadBasePrompt()){if(!el.hidden)el.hidden=true;return} /* sin duplicar la A sobre mi objeto de base */
 const target=helpIconTarget();
 if(!target){if(!el.hidden)el.hidden=true;return}
 const keyEl=$('helpIconKey');
 const usePad=(typeof PD!=='undefined'&&PD.connected&&typeof PAD_BIND!=='undefined'); /* con mando conectado mi aviso es la A, aunque haya tocado el mouse */
 const mode=usePad?('pad:'+PAD_BIND.action):('key:'+(typeof BIND!=='undefined'?BIND.action:'KeyE'));
 if(mode!==_helpIconMode){_helpIconMode=mode;
  if(usePad&&typeof padBtnCanvas==='function'){keyEl.textContent='';keyEl.appendChild(padBtnCanvas(PAD_BIND.action))}
  else keyEl.textContent=(typeof keyLabel==='function'&&typeof BIND!=='undefined')?keyLabel(BIND.action):'E'}
 el.style.left=((target[0]-camX)/VW*100)+'%';
 el.style.top=((target[1]-camY)/VH*100)+'%';
 if(el.hidden)el.hidden=false;
}
