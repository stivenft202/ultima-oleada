/* ui/menu-ui.js — Menús, pausa, controles, opciones y modo DIOS (F6-F12).
   Scripts clásicos con globales compartidas: cargar en el orden de index.html. */
/* ---------- MENÚ DE PAUSA ---------- */
function openPause(){st='pause';$('menu').hidden=$('dead').hidden=$('shop').hidden=true;$('controls').hidden=$('options').hidden=$('exit').hidden=$('help').hidden=true;$('pause').hidden=false;toast('');syncGodBadge()}
function closePause(){st='play';$('pause').hidden=$('controls').hidden=$('options').hidden=$('help').hidden=true;$('wrap').focus()}
function backToPause(){$('controls').hidden=$('options').hidden=$('help').hidden=true;$('pause').hidden=false}
$('btnResume').onclick=closePause;
let ctrlFrom='menu',optFrom='menu';
function openControls(from){ctrlFrom=from;$('menu').hidden=$('pause').hidden=true;$('controls').hidden=false;renderCtrlList()}
function openOptions(from){optFrom=from;$('menu').hidden=$('pause').hidden=true;$('options').hidden=false;setNewOptsLocked(from==='pause')}
$('btnControls').onclick=()=>openControls('pause');
$('btnMenuControls').onclick=()=>openControls('menu');
$('btnOptions').onclick=()=>openOptions('pause');
$('btnMenuOptions').onclick=()=>openOptions('menu');
let helpFrom='menu';
function openHelp(from){helpFrom=from;$('menu').hidden=$('pause').hidden=true;$('help').hidden=false}
$('btnMenuHelp').onclick=()=>openHelp('menu');
$('btnPauseHelp').onclick=()=>openHelp('pause');
$('btnHelpBack').onclick=()=>{if(helpFrom==='pause')backToPause();else{$('help').hidden=true;$('menu').hidden=false}};
$('btnResetKeys').onclick=()=>{if(ctrlTab==='pad'){PAD_BIND={...PAD_BIND_DEFAULT};savePadKeys();capturingPad=null;renderCtrlList();toast('Mando restablecido')}else{BIND={...BIND_DEFAULT};saveKeys();rebuildKm();capturing=null;renderCtrlList();toast('Teclas restablecidas')}};
$('btnControlsBack').onclick=()=>{capturing=null;if(ctrlFrom==='pause')backToPause();else{$('controls').hidden=true;$('menu').hidden=false}};
$('btnOptionsBack').onclick=()=>{if(optFrom==='pause')backToPause();else{$('options').hidden=true;$('menu').hidden=false}};
$('btnMainMenu').onclick=()=>{stopAllAU();st='menu';$('pause').hidden=$('controls').hidden=$('options').hidden=$('help').hidden=true;$('menu').hidden=false;renderCharSel();setMenuMusic();syncGodBadge()};
$('btnDeadMenu').onclick=()=>{stopAllAU();st='menu';$('dead').hidden=true;$('menu').hidden=false;renderCharSel();renderRec();setMenuMusic();syncGodBadge()};
$('btnMenuExit').onclick=()=>{st='exit';$('menu').hidden=true;$('exit').hidden=false;try{window.close()}catch(e){}};
$('btnExit').onclick=()=>{st='exit';$('pause').hidden=$('controls').hidden=$('options').hidden=true;$('exit').hidden=false;try{window.close()}catch(e){}};
$('volSlider').addEventListener('input',e=>setVol(e.target.value/100));
$('volMusicSlider').addEventListener('input',e=>setVolMusic(e.target.value/100));
$('volAmbSlider').addEventListener('input',e=>setVolAmb(e.target.value/100));
$('musicBtn').onclick=()=>setMusic(!musicOn);
$('diffEasy').onclick=()=>setDiff('FACIL');
$('diffNormal').onclick=()=>setDiff('NORMAL');
$('diffHard').onclick=()=>setDiff('DIFICIL');
/* Ajustes nuevos (v2026-11-24, Parte B): solo en el menú principal;
   en pausa los botones están deshabilitados (setNewOptsLocked) y los
   setters también rechazan el cambio. */
$('densMinus').onclick=()=>setHordeDensity(hordeDensity-1);
$('densPlus').onclick=()=>setHordeDensity(hordeDensity+1);
$('resMinus').onclick=()=>setResQty(resQty-1);
$('resPlus').onclick=()=>setResQty(resQty+1);
$('wxMinus').onclick=()=>setDynWx(dynWx-1);
$('wxPlus').onclick=()=>setDynWx(dynWx+1);
$('distUniforme').onclick=()=>setZombieDist('uniforme');
$('distPersonaje').onclick=()=>setZombieDist('personaje');
addEventListener('keydown',e=>{if(typeof window!=='undefined'&&(window.__introActive||Date.now()<(window.__introGuardUntil||0))){e.preventDefault();if(window.__introActive)window.__introEnd(true);return}setMenuMusic();if(capturing||capturingPad){handleCaptureKey(e);return}dev='kb';if(discardOpen&&e.code==='Escape'){e.preventDefault();closeDiscard();return}if(st==='inventory'&&e.code==='Escape'){e.preventDefault();closeInventory();return}if(e.code===BIND.inventory&&!e.repeat){e.preventDefault();if(st==='inventory')closeInventory();else openInventory();return}if(e.code==='F11'||e.code==='F12'){if(!godMode)return;e.preventDefault();if(e.repeat)return;if(e.code==='F11'){if(timePanelOpen)closeTimePanel(false);else if(wxWheelOpen)closeWxWheel();else openTimePanel()}else{if(wxWheelOpen)closeWxWheel();else if(timePanelOpen)closeTimePanel(false);else openWxWheel()}return}if(e.code==='F4'){if(!godMode)return;e.preventDefault();if(e.repeat)return;if(st==='godmenu'){st=godPrevSt||'play';$('godMenu').hidden=true}else if(st==='play'||st==='shop'){godPrevSt=st;st='godmenu';renderGodMenu();$('godMenu').hidden=false}return}if(st==='godmenu'){if(e.code==='Escape'){e.preventDefault();st=godPrevSt||'play';$('godMenu').hidden=true}return}if(e.code==='F7'){if(!godMode||st!=='play')return;e.preventDefault();if(e.repeat)return;godBlast();return}if(e.code==='F8'){if(!godMode||st!=='play')return;e.preventDefault();if(e.repeat)return;godSpawnItems();return}if(e.code==='F9'){if(!godMode||st!=='play')return;e.preventDefault();if(e.repeat)return;toggleCalmMode();return}if(e.code==='F10'){if(!godMode||st!=='play')return;e.preventDefault();if(e.repeat)return;cycleSuperSpeed();return}if(timePanelOpen||wxWheelOpen){if(e.code==='Escape'){e.preventDefault();if(timePanelOpen)closeTimePanel(false);else closeWxWheel()}return}if(km[e.code]){K[km[e.code]]=1;e.preventDefault()}if(e.code===BIND.reload&&st!=='dead')reload()
 if(e.code===BIND.god&&!e.repeat)toggleGodMode();if(e.code==='End'&&godMode&&st==='play')finishWave();
 if(e.code===BIND.clock&&!e.repeat){e.preventDefault();setUiVisible(!uiVisible)}
 if((e.code===BIND.action||e.code==='Enter')&&!e.repeat&&st==='play'){e.preventDefault();tryInteract()}
 if(godMode&&(st==='play'||st==='shop')&&!e.repeat){if(e.code===BIND.moneyUp){e.preventDefault();money+=100;toast('+$100')}else if(e.code===BIND.moneyDown){e.preventDefault();money=Math.max(0,money-100);toast('-$100')}}
 if(st==='play'){if(e.code===BIND.slot0)hbUse(0);if(e.code===BIND.slot1)hbUse(1);if(e.code===BIND.slot2)hbUse(2);if(e.code===BIND.slot3)hbUse(3);if(e.code===BIND.slot4)hbUse(4);if(e.code===BIND.slot5)hbUse(5);
  if(e.code===BIND.dash){e.preventDefault();if(!e.repeat)doDash()}}
 if(e.code===BIND.pause||e.code==='Escape')pause();if(e.code===BIND.mute){mute=!mute;if(out)out.gain.value=mute?0:vol;if(outMusic)outMusic.gain.value=mute?0:volMusic;if(typeof outAmb!=='undefined'&&outAmb)outAmb.gain.value=mute?0:volAmb;setMenuMusic();setCaveAmbience()}});
addEventListener('keyup',e=>{if(typeof window!=='undefined'&&(window.__introActive||Date.now()<(window.__introGuardUntil||0))){e.preventDefault();return}if(km[e.code])K[km[e.code]]=0});
/* Clic de botón (GUI): suena al pulsar cualquier <button> de cualquier menú. */
addEventListener('click',e=>{setMenuMusic();try{const t=e.target;if(t&&t.closest&&t.closest('button'))sClick()}catch(err){}});
cv.addEventListener('mousemove',e=>{dev='kb';const r=cv.getBoundingClientRect();mx=(e.clientX-r.left)*VW/r.width;my=(e.clientY-r.top)*VH/r.height});
cv.addEventListener('mousedown',e=>{dev='kb';if(e.button===0&&st==='play')md=1});cv.addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('mouseup',()=>{md=0});addEventListener('blur',()=>{md=0});
cv.addEventListener('wheel',e=>{if(st!=='play')return;e.preventDefault();const d=e.deltaY>0?1:-1;hbSelect((sel+d+HB_N)%HB_N)},{passive:false});