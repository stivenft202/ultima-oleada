/* main.js — Bucle principal e inicialización.
   Scripts clásicos con globales compartidas: cargar en el orden de index.html. */
let last=0;function loop(t){const d=Math.min(.05,(t-last)/1000||0);last=t;pad();if(st==='play')upd(d);else if(st==='dying'||st==='dead')updDead(d);/* Fase F: render() solo cuando el mundo se ve. En menú, pausa, tienda y salida el overlay es opaco y el canvas queda tapado: dibujarlo cada frame (~3-4 ms) era trabajo perdido. En play, dying, dead, timepanel y wxwheel sí se ve. */if(P&&(st==='play'||st==='dying'||st==='dead'||st==='timepanel'||st==='wxwheel'||st==='inventory'))render();requestAnimationFrame(loop)}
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
drawMiniIcon($('hpIco'),'heart');drawMiniIcon($('stIco'),'bolt');drawMiniIcon($('hgIco'),'chicken');drawMiniIcon($('klIco'),'skull');drawMiniIcon($('mnIco'),'money');drawMiniIcon($('zcIco'),'zombie');drawMiniIcon($('shIco'),'money');drawMiniIcon($('wammoIco'),'bullet');drawMiniIcon($('wxIcoSun'),'sun');drawMiniIcon($('wxIcoRain'),'rain');drawMiniIcon($('wxIcoSnow'),'snow');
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
loadClockPref();setClockVisible(clockVisible);loadVolPrefs();setVol(vol);setVolMusic(volMusic);setVolAmb(volAmb);initDisplay();
loadNewOpts();syncNewOptsUI();
loadKeys();rebuildKm();loadChar();renderCharSel();renderCtrlList();loadRec();renderRec();initAU();newGame();st='menu';$('menu').hidden=false;requestAnimationFrame(loop);setMenuMusic();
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