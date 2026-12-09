/* main.js — Bucle principal e inicialización.
   Scripts clásicos con globales compartidas: cargar en el orden de index.html. */
let last=0;function loop(t){const d=Math.min(.05,(t-last)/1000||0);last=t;pad();if(typeof chestOpenAt!=='undefined'&&chestOpenAt){if(st!=='play'||invOpen||!P||P.dead||Math.hypot(P.x-(chestOpenAt[0]*T+16),P.y-(chestOpenAt[1]*T+16))>3.2*T)closeChestInv()}if(typeof setRainSound==='function')setRainSound();if(st==='play')upd(d);else if(st==='dying'||st==='dead')updDead(d);/* Fase F: render() solo cuando el mundo se ve. En menú, pausa, tienda y salida el overlay es opaco y el canvas queda tapado: dibujarlo cada frame (~3-4 ms) era trabajo perdido. En play, dying, dead, timepanel y wxwheel sí se ve. */if(P&&(st==='play'||st==='dying'||st==='dead'||st==='timepanel'||st==='wxwheel'||st==='inventory'))render();if(typeof drawMinimap==='function')drawMinimap();if(typeof presentGame==='function')presentGame();fpsTick(t);requestAnimationFrame(loop)}
/* FPS (INSERT): contador barato; el texto solo se escribe si está visible y cambió. */
let showFPS=false,_fpsN=0,_fpsT=0,_fpsVal=0,_fpsShown=-1;
function fpsTick(t){if(!_fpsT)_fpsT=t;_fpsN++;const el=t-_fpsT;if(el>=500){_fpsVal=Math.round(_fpsN*1000/el);_fpsN=0;_fpsT=t;if(showFPS&&_fpsVal!==_fpsShown){_fpsShown=_fpsVal;const e=document.getElementById('fpsTxt');if(e)e.textContent=_fpsVal+' FPS'}}}
function toggleFPS(){showFPS=!showFPS;const e=document.getElementById('fpsTxt');if(e){e.hidden=!showFPS;if(showFPS){e.textContent=_fpsVal+' FPS';_fpsShown=_fpsVal}}}
/* Pantalla de bioma (v2026-11-23e): JUGAR ya no arranca la partida
   directamente: muestra #biome y st se queda en 'menu' (la música del
   menú sigue sonando). Cada bioma arranca una partida nueva con semilla
   aleatoria en ese bioma; VOLVER regresa al menú principal. */
$('play').onclick=()=>{ac();$('menu').hidden=true;$('biome').hidden=false};
/* Semilla escrita por el jugador: número de hasta 10 dígitos. Vacío =
   aleatoria. El botón ALEATORIA rellena un número visible para poder
   copiarlo y repetir ese mundo. */
function menuSeed(){const v=$('seedInput').value.replace(/\D/g,'');if(!v)return undefined;const n=parseInt(v,10);return isFinite(n)?Math.max(1,Math.min(2147483646,n)):undefined}
$('seedRandom').onclick=()=>{ac();$('seedInput').value=String(((Math.random()*2147483646)|0)+1)};
$('seedInput').addEventListener('input',e=>{e.target.value=e.target.value.replace(/\D/g,'').slice(0,10)});
$('seedInput').addEventListener('keydown',e=>e.stopPropagation());
$('seedInput').addEventListener('keyup',e=>e.stopPropagation());
let selMode='supervivencia';function selectMode(m){selMode=m;$('modeWaves').classList.toggle('sel',m==='oleadas');$('modeSurv').classList.toggle('sel',m==='supervivencia')}$('modeWaves').onclick=()=>{ac();sClick();selectMode('oleadas')};$('modeSurv').onclick=()=>{ac();sClick();selectMode('supervivencia')};drawModeCards();$('biomeStart').onclick=()=>{ac();newGame(menuSeed(),'aleatorio',selMode)};
$('biomeBack').onclick=()=>{$('biome').hidden=true;$('menu').hidden=false};
$('gearImg').src=ITEM_ART_SRC&&ITEM_ART_SRC.engranaje?ITEM_ART_SRC.engranaje:'';$('gearBtn').onclick=()=>{if(typeof pause==='function')pause()};drawMiniIcon($('hpIco'),'heart');drawMiniIcon($('stIco'),'bolt');drawMiniIcon($('hgIco'),'chicken');drawMiniIcon($('klIco'),'skull');drawMiniIcon($('mnIco'),'money');drawMiniIcon($('zcIco'),'zombie');drawMiniIcon($('shIco'),'money');drawMiniIcon($('wammoIco'),'bullet');drawMiniIcon($('wxIcoSun'),'sun');drawMiniIcon($('wxIcoRain'),'rain');drawMiniIcon($('wxIcoSnow'),'snow');
$('clockBtn').onclick=()=>setClockVisible(!clockVisible);
$('wxSun').onclick=()=>{setWeather('sunny');closeWxWheel()};
$('wxRain').onclick=()=>{setWeather('rain');closeWxWheel()};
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
loadNewOpts();syncNewOptsUI();
addEventListener('contextmenu',e=>e.preventDefault());{const cc=document.getElementById('chestClose');if(cc)cc.onclick=()=>closeChestInv()}loadKeys();rebuildKm();loadChar();renderCharSel();renderCtrlList();loadRec();renderRec();initAU();newGame();st='menu';$('menu').hidden=false;requestAnimationFrame(loop);setMenuMusic();
/* Intro: ST PRODUCTIONS (3 s) y THE LAST WAVE, omitible con tecla o clic. */
(function(){const el=$('intro'),tx=$('introText');if(!el||!tx)return;let done=false;const timers=[];
 const end=(skip)=>{if(done)return;if(typeof capturing!=='undefined'&&capturing)return;done=true;timers.forEach(clearTimeout);if(typeof window!=='undefined'){window.__introActive=false;if(skip)window.__introGuardUntil=Date.now()+800}
  /* Al omitir, la capa queda 800 ms invisible tragando el clic y el
     guardián de teclas ignora también el keyup (la barra espaciadora
     activa el botón enfocado al soltarla: por eso se abría la tienda). */
  if(skip){el.style.opacity='0';el.style.pointerEvents='auto';setTimeout(()=>{el.style.display='none'},800)}else el.style.display='none';
  try{document.querySelectorAll('#menu button').forEach(b=>{b.disabled=false})}catch(e){}try{if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();$('wrap').focus()}catch(e){}};
 if(typeof window!=='undefined'){window.__introEnd=end;window.__introActive=true;window.__introGuardUntil=0}
 el.onmousedown=e=>{e.preventDefault();e.stopPropagation();end(true)};el.oncontextmenu=e=>{e.preventDefault();e.stopPropagation();end(true)};try{document.querySelectorAll('#menu button').forEach(b=>{b.disabled=true})}catch(e){}
 requestAnimationFrame(()=>{tx.style.opacity='1'});
 timers.push(setTimeout(()=>{tx.style.opacity='0'},3800));
 timers.push(setTimeout(()=>{tx.textContent='THE LAST WAVE';tx.classList.add('big');tx.style.opacity='1'},4700));
 timers.push(setTimeout(()=>{tx.style.opacity='0'},7600));
 timers.push(setTimeout(end,8500));
})();