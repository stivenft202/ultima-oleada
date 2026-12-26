/* ui/menu-ui.js — Menús, pausa, controles, opciones y modo DIOS (F6-F12).
   Scripts clásicos con globales compartidas: cargar en el orden de index.html. */
/* ---------- MENÚ DE PAUSA ---------- */
function openPause(){if(typeof hideGameTooltips==='function')hideGameTooltips();st='pause';const bs=$('btnSaveSurv');if(bs)bs.hidden=!!(typeof sleepSeq!=='undefined'&&sleepSeq&&sleepSeq.phase==='sleep');if(typeof sleepWakeBtnUpdate==='function')sleepWakeBtnUpdate();$('menu').hidden=$('dead').hidden=$('shop').hidden=true;$('controls').hidden=$('options').hidden=$('exit').hidden=$('help').hidden=true;$('pause').hidden=false;toast('');syncGodBadge()}
/* Al cambiar de ventana o de pestaña, el juego se pausa solo y
   muestra el menú de pausa: nada sigue corriendo detrás. Solo si
   estoy jugando; en menú, tienda o muerte no se toca nada. */
function pausaAlCambiarVentana(){if(st==='play')openPause()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pausaAlCambiarVentana()});
addEventListener('blur',pausaAlCambiarVentana);
function closePause(){st='play';$('pause').hidden=$('controls').hidden=$('options').hidden=$('help').hidden=true;$('wrap').focus();if(typeof sleepWakeBtnUpdate==='function')sleepWakeBtnUpdate()}
function backToPause(){$('controls').hidden=$('options').hidden=$('help').hidden=true;$('pause').hidden=false}
$('btnResume').onclick=closePause;
let ctrlFrom='menu',optFrom='menu';
function openControls(from){ctrlFrom=from;$('menu').hidden=$('pause').hidden=true;$('controls').hidden=false;renderCtrlList()}
/* Opciones en 3 pestañas (2026-12-10): GRÁFICOS / AUDIO / OTROS. */
let optTab='graficos';
function setOptTab(tab){optTab=tab;document.querySelectorAll('.opt-tab').forEach(b=>b.classList.toggle('sel',b.dataset.opttab===tab));$('optPanelGraficos').hidden=tab!=='graficos';$('optPanelAudio').hidden=tab!=='audio';$('optPanelOtros').hidden=tab!=='otros'}
function syncToneBtn(){const b=$('toneBtn');if(b&&typeof toneSat!=='undefined'){b.textContent=toneSat?'SATURADA':'NORMAL';b.classList.toggle('on',toneSat)}}
function openOptions(from){optFrom=from;$('menu').hidden=$('pause').hidden=true;$('options').hidden=false;setNewOptsLocked(from==='pause');setOptTab(optTab);syncToneBtn();if(typeof syncAccUI==='function')syncAccUI();if(typeof syncCamZoomUI==='function')syncCamZoomUI()}
document.querySelectorAll('.opt-tab').forEach(b=>{b.onclick=()=>setOptTab(b.dataset.opttab)});
if($('toneBtn'))$('toneBtn').onclick=()=>{if(typeof setToneSat==='function')setToneSat(!toneSat);syncToneBtn()};
if($('zoomOptMinus'))$('zoomOptMinus').onclick=()=>setCamZoom(camZoomLvl-1);
if($('zoomOptPlus'))$('zoomOptPlus').onclick=()=>setCamZoom(camZoomLvl+1);
[['accHelpBtn','help'],['accBigTextBtn','bigText'],['accFlashBtn','reduceFlash'],['accShakeBtn','reduceShake'],['dmgPlayerBtn','dmgP'],['dmgEnemyBtn','dmgE']].forEach(([id,k])=>{const b=$(id);if(b)b.onclick=()=>setAccOpt(k,!accVal(k))});
$('btnControls').onclick=()=>openControls('pause');
$('btnMenuControls').onclick=()=>openControls('menu');
$('btnOptions').onclick=()=>openOptions('pause');
$('btnMenuOptions').onclick=()=>openOptions('menu');
let helpFrom='menu';
function openHelp(from){helpFrom=from;$('menu').hidden=$('pause').hidden=true;$('help').hidden=false}
$('btnHelpBack').onclick=()=>{if(helpFrom==='pause')backToPause();else{$('help').hidden=true;$('menu').hidden=false}};
$('btnResetKeys').onclick=()=>{if(ctrlTab==='pad'){PAD_BIND={...PAD_BIND_DEFAULT};savePadKeys();capturingPad=null;renderCtrlList();toast('Mando restablecido')}else{BIND={...BIND_DEFAULT};saveKeys();rebuildKm();capturing=null;renderCtrlList();toast('Teclas restablecidas')}};
$('btnControlsBack').onclick=()=>{capturing=null;if(ctrlFrom==='pause')backToPause();else{$('controls').hidden=true;$('menu').hidden=false}};
$('btnOptionsBack').onclick=()=>{if(optFrom==='pause')backToPause();else{$('options').hidden=true;$('menu').hidden=false}};
/* Mi regreso de menús es uno solo para Esc, clic derecho y la B
   de mi mando: retrocedo una pantalla cada vez. En mi pausa raíz
   regreso a seguir jugando, como mi botón CONTINUAR; en mi menú
   principal raíz no hago nada y nunca cierro mi juego por error.
   En mi mundo no actúo: ahí mi clic derecho sigue siendo el de
   siempre. */
function menuBack(){
 const vis=id=>{const el=$(id);return !!el&&!el.hidden};
 const click=id=>{const el=$(id);if(el)el.click();return true};
 if(typeof window!=='undefined'&&(window.__introActive||window.__cineActive))return false;
 if(vis('overwritePop'))return click('owNo');
 if(vis('saveConfirm'))return click('btnCancelExit');
 if(vis('controls')){
  if((typeof capturing!=='undefined'&&capturing)||(typeof capturingPad!=='undefined'&&capturingPad)){
   capturing=null;capturingPad=null;renderCtrlList();return true;
  }
  return click('btnControlsBack');
 }
 if(vis('options'))return click('btnOptionsBack');
 if(vis('help'))return click('btnHelpBack');
 if(vis('survSave'))return click('btnSurvBack');
 if(vis('biome'))return click('biomeBack');
 if(vis('charCreate'))return click('ccBack');
 if(vis('pause')){closePause();return true}
 if(vis('save'))return click('btnNoSave');
 if(vis('menu')||vis('exit'))return true;
 return false;
}
document.addEventListener('keydown',e=>{
 if(e.code!=='Escape'||e.repeat)return;
 if(menuBack()){e.preventDefault();e.stopPropagation()}
},true);
document.addEventListener('contextmenu',e=>{
 /* En mis ranuras de partida mi clic derecho sigue abriendo mi
    opción de borrar; en el resto de mis menús regresa. */
 if(e.target&&e.target.closest&&e.target.closest('.surv-slot'))return;
 if(menuBack()){e.preventDefault();e.stopPropagation()}
},true);
$('btnMainMenu').onclick=()=>{stopAllAU();st='menu';$('pause').hidden=$('controls').hidden=$('options').hidden=$('help').hidden=true;$('menu').hidden=false;renderCharSel();setMenuMusic();syncGodBadge()};
/* Al volver de mi muerte al menú principal recupero mi interfaz normal. */
$('btnDeadMenu').onclick=()=>{stopAllAU();document.body.classList.remove('player-dead');st='menu';$('dead').hidden=true;$('menu').hidden=false;renderCharSel();renderRec();setMenuMusic();syncGodBadge()};$('btnDeadMenu2').onclick=()=>{stopAllAU();document.body.classList.remove('player-dead');st='menu';$('deadText').hidden=true;$('menu').hidden=false;renderCharSel();renderRec();setMenuMusic();syncGodBadge()};
$('btnMenuExit').onclick=()=>{st='exit';$('menu').hidden=true;$('exit').hidden=false;try{window.close()}catch(e){}};
$('btnExit').onclick=()=>{st='exit';$('pause').hidden=$('controls').hidden=$('options').hidden=true;$('exit').hidden=false;try{window.close()}catch(e){}};
$('volSlider').addEventListener('input',e=>setVol(e.target.value/100));
$('volMusicSlider').addEventListener('input',e=>setVolMusic(e.target.value/100));
$('volAmbSlider').addEventListener('input',e=>setVolAmb(e.target.value/100));
if($('musicBtn'))$('musicBtn').onclick=()=>setMusic(!musicOn);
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
if($('wxMinus'))$('wxMinus').onclick=()=>setDynWx(dynWx-1);
if($('wxPlus'))$('wxPlus').onclick=()=>setDynWx(dynWx+1);
if($('distUniforme'))$('distUniforme').onclick=()=>setZombieDist('uniforme');
if($('distPersonaje'))$('distPersonaje').onclick=()=>setZombieDist('personaje');
addEventListener('keydown',e=>{if(typeof window!=='undefined'&&window.__cineActive){e.preventDefault();return}if(typeof sleepSeq!=='undefined'&&sleepSeq){e.preventDefault();if(sleepSeq.phase==='sleep'&&e.code==='Escape'&&!e.repeat){if(st==='pause'){if(!$('controls').hidden||!$('options').hidden||!$('help').hidden)backToPause();else closePause()}else if(st==='play')openPause()}else if(sleepSeq.phase==='sleep'&&st==='play'&&e.code===BIND.action&&!e.repeat&&typeof sleepWakeManual==='function')sleepWakeManual();return} /* durmiendo: ESC solo pausa y E solo despierta; ni mapa ni otras ventanas */if(e.target&&(e.target.tagName==='INPUT'||e.target.tagName==='TEXTAREA'))return;if(typeof window!=='undefined'&&(window.__introActive||Date.now()<(window.__introGuardUntil||0))){e.preventDefault();if(window.__introActive)window.__introEnd(true);return}setMenuMusic();if(capturing||capturingPad){handleCaptureKey(e);return}if(e.code==='Insert'&&!e.repeat){e.preventDefault();if(typeof toggleFPS==='function')toggleFPS();return}dev='kb';if(typeof bigMapOpen!=='undefined'&&bigMapOpen){e.preventDefault();if(!e.repeat&&(e.code===BIND.map||e.code==='Escape'))closeBigMap();return}if(e.code===BIND.map&&!e.repeat){e.preventDefault();if(typeof toggleBigMap==='function')toggleBigMap();return}if(typeof miniInv!=='undefined'&&miniInv&&e.code==='Escape'){e.preventDefault();closeChestInv();return}if(typeof safeLockOpen!=='undefined'&&safeLockOpen&&e.code==='Escape'){e.preventDefault();closeSafeLock();return}if(discardOpen&&e.code==='Escape'){e.preventDefault();closeDiscard();return}if(e.code==='Escape'&&typeof wallStateTarget!=='undefined'&&wallStateTarget&&!(typeof wallRepairProc!=='undefined'&&wallRepairProc)){e.preventDefault();hideWallStateBar();hideDismantle();return}if(buildMode&&e.code==='Escape'){e.preventDefault();buildMode=false;return}if(e.code==='Escape'&&(typeof torchMode!=='undefined'&&torchMode)){e.preventDefault();torchMode=false;return}if(typeof bedMode!=='undefined'&&bedMode&&e.code==='Escape'){e.preventDefault();bedMode=false;return}if(typeof mesaMode!=='undefined'&&mesaMode&&e.code==='Escape'){e.preventDefault();mesaMode=false;return}if(typeof hornoMode!=='undefined'&&hornoMode&&e.code==='Escape'){e.preventDefault();hornoMode=false;return}if(typeof cocinaMode!=='undefined'&&cocinaMode&&e.code==='Escape'){e.preventDefault();cocinaMode=false;return}if(typeof cocinaWinOpen!=='undefined'&&cocinaWinOpen&&e.code==='Escape'){e.preventDefault();closeKitchenWin();return}if(typeof furnaceWinOpen!=='undefined'&&furnaceWinOpen&&e.code==='Escape'){e.preventDefault();closeFurnaceWin();return}if(typeof storageWinOpen!=='undefined'&&storageWinOpen&&e.code==='Escape'){e.preventDefault();closeStorageWin();return}if(typeof storageWinOpen!=='undefined'&&storageWinOpen&&(e.code===BIND.inventory||e.code==='KeyK'||e.code==='KeyL'||e.code===BIND.pause||e.code===BIND.god||e.code===BIND.clock||e.code===BIND.action||e.code==='Enter')){e.preventDefault();return} /* caja/cofre abierto: sin inventario ni otros menus por hotkey (2026-12-14) */if(typeof storageMode!=='undefined'&&storageMode&&e.code==='Escape'){e.preventDefault();storageMode=null;return}if(typeof fogataMode!=='undefined'&&fogataMode&&e.code==='Escape'){e.preventDefault();fogataMode=false;fogataFromInv=false;return}if(typeof banderaMode!=='undefined'&&banderaMode&&e.code==='Escape'){e.preventDefault();banderaMode=false;banderaFromInv=false;return}if(typeof armarioMode!=='undefined'&&armarioMode&&e.code==='Escape'){e.preventDefault();armarioMode=false;return}if(typeof barrilMode!=='undefined'&&barrilMode&&e.code==='Escape'){e.preventDefault();barrilMode=false;return}if(e.code==='Escape'&&typeof hideFlagMenu==='function')hideFlagMenu();if(e.code==='Escape'&&typeof hideCampfireMenu==='function')hideCampfireMenu();if(typeof floorPaintWinOpen!=='undefined'&&floorPaintWinOpen&&e.code==='Escape'){e.preventDefault();closeFloorPaintWin();return}if(typeof bedDesignWinOpen!=='undefined'&&bedDesignWinOpen&&e.code==='Escape'){e.preventDefault();closeBedDesignWin();return}if(typeof paintWinOpen!=='undefined'&&paintWinOpen&&e.code==='Escape'){e.preventDefault();closePaintWin();return}if(typeof workbenchWinOpen!=='undefined'&&workbenchWinOpen&&e.code==='Escape'){e.preventDefault();closeWorkbenchWin();return}if(st==='inventory'&&e.code==='Escape'){e.preventDefault();closeInventory();return}if(e.code===BIND.inventory&&!e.repeat){e.preventDefault();if(st==='inventory'&&invTab==='inventario')closeInventory();else{if(st!=='inventory')openInventory();setInvTab('inventario')}return}if((e.code==='KeyK'||e.code==='KeyL')&&!e.repeat&&(st==='play'||st==='shop'||st==='inventory')){e.preventDefault();const tab=e.code==='KeyK'?'personaje':'crafting';if(st==='inventory'&&invTab===tab)closeInventory();else{if(st!=='inventory')openInventory();setInvTab(tab)}return}if(st==='godmenu'){if(e.code==='Escape'){e.preventDefault();st=godPrevSt||'play';$('godMenu').hidden=true}return}if(timePanelOpen||wxWheelOpen){if(e.code==='Escape'){e.preventDefault();if(timePanelOpen)closeTimePanel(false);else closeWxWheel()}return}if(km[e.code]){K[km[e.code]]=1;e.preventDefault()}if(e.code===BIND.reload&&st!=='dead')reload()
 if(e.code===BIND.god&&!e.repeat)toggleGodMode();if(e.code==='End'&&godMode&&st==='play')finishWave();
 if(e.code===BIND.clock&&!e.repeat){e.preventDefault();setUiVisible(!uiVisible)}
 if((e.code===BIND.action||e.code==='Enter')&&!e.repeat&&st==='play'){e.preventDefault();tryInteract()}

 if(st==='play'){if(e.code===BIND.slot0)hbSelect(0);if(e.code===BIND.slot1)hbSelect(1);if(e.code===BIND.slot2)hbSelect(2);if(e.code===BIND.slot3)hbSelect(3);if(e.code===BIND.slot4)hbSelect(4);if(e.code===BIND.slot5)hbSelect(5);if(e.code===BIND.slot6)hbSelect(6);if(e.code===BIND.slot7)hbSelect(7);
}
 if(e.code===BIND.pause||e.code==='Escape')pause();if(e.code===BIND.mute){mute=!mute;if(out)out.gain.value=mute?0:vol;if(outMusic)outMusic.gain.value=mute?0:volMusic;if(typeof outAmb!=='undefined'&&outAmb)outAmb.gain.value=mute?0:volAmb;setMenuMusic();setCaveAmbience();if(typeof setBunkerAmbience==='function')setBunkerAmbience();if(typeof cricketsTick==='function')cricketsTick()}});
addEventListener('keyup',e=>{if(typeof window!=='undefined'&&(window.__introActive||Date.now()<(window.__introGuardUntil||0))){e.preventDefault();return}if(km[e.code])K[km[e.code]]=0});
/* Clic de botón (GUI): suena al pulsar cualquier <button> de cualquier menú. */
addEventListener('click',e=>{setMenuMusic();try{const t=e.target;if(t&&t.closest&&t.closest('button'))sClick()}catch(err){}});
document.addEventListener('mousemove',e=>{if(!e.__padCursor)dev='kb'}); /* mi mouse real manda: el cursor libre del mando no me roba foco ni scroll en ventanas */
cv.addEventListener('mousemove',e=>{if(!e.__padCursor)dev='kb'; /* mi cursor libre del mando no es el mouse: no me cambia de dispositivo */const r=cv.getBoundingClientRect();mx=(e.clientX-r.left)*VW/r.width;my=(e.clientY-r.top)*VH/r.height});
cv.addEventListener('mousedown',e=>{dev='kb';if(e.button===2&&st==='play'){if(typeof moveObj!=='undefined'&&moveObj){if((moveObj.kind==='horno'||moveObj.kind==='mesa'||moveObj.kind==='cocina'||moveObj.kind==='caja'||moveObj.kind==='cofre')&&typeof cancelMove==='function')cancelMove();return}const r=cv.getBoundingClientRect();mx=(e.clientX-r.left)*VW/r.width;my=(e.clientY-r.top)*VH/r.height;if(typeof wallRepairProc!=='undefined'&&wallRepairProc){cancelWallRepair();return}if(typeof fogataMode!=='undefined'&&fogataMode){fogataMode=false;fogataFromInv=false;return}if(typeof banderaMode!=='undefined'&&banderaMode){banderaMode=false;banderaFromInv=false;return}if(typeof armarioMode!=='undefined'&&armarioMode){armarioMode=false;return}if(typeof barrilMode!=='undefined'&&barrilMode){barrilMode=false;return}if(typeof bedMode!=='undefined'&&bedMode){bedMode=false;return}if(typeof mesaMode!=='undefined'&&mesaMode){mesaMode=false;return}if(typeof hornoMode!=='undefined'&&hornoMode){hornoMode=false;return}if(typeof cocinaMode!=='undefined'&&cocinaMode){cocinaMode=false;return}if(typeof storageMode!=='undefined'&&storageMode){storageMode=null;return}if(typeof storageRightClick==='function'&&storageRightClick())return;if(typeof hideStorageMenu==='function')hideStorageMenu();if(typeof workbenchAt==='function'&&typeof buildTileAtMouse==='function'){const[_mtx,_mty]=buildTileAtMouse();if(workbenchAt(_mtx,_mty)>=0&&Math.hypot(_mtx-Math.floor(P.x/T),_mty-Math.floor(P.y/T))<=3){showDismantle(_mtx,_mty,'mesa');return}}if(typeof furnaceAt==='function'&&typeof buildTileAtMouse==='function'){const[_ftx,_fty]=buildTileAtMouse();if(furnaceAt(_ftx,_fty)>=0&&Math.hypot(_ftx-Math.floor(P.x/T),_fty-Math.floor(P.y/T))<=3){showDismantle(_ftx,_fty,'horno');return}}if(typeof cocinaAt==='function'&&typeof buildTileAtMouse==='function'){const[_ctx,_cty]=buildTileAtMouse();if(cocinaAt(_ctx,_cty)>=0&&Math.hypot(_ctx-Math.floor(P.x/T),_cty-Math.floor(P.y/T))<=3){showDismantle(_ctx,_cty,'cocina');return}}if(typeof trapoRightClick==='function'&&trapoRightClick())return;if(typeof torchRightClick==='function')torchRightClick();return}if(e.button===0&&st==='play'){if(typeof hideStorageMenu==='function')hideStorageMenu();const r=cv.getBoundingClientRect();mx=(e.clientX-r.left)*VW/r.width;my=(e.clientY-r.top)*VH/r.height;if(typeof trapoMode!=='undefined'&&trapoMode&&typeof trapoShowClean==='function')trapoShowClean();if(typeof constructMode!=='undefined'&&constructMode&&!(typeof salirConstruccionPorArma==='function'&&salirConstruccionPorArma())&&typeof constructHoverKind==='function'){const _ck=constructHoverKind();if(_ck)startConstructGrab(_ck);}if(typeof tryLadderClick==='function'&&tryLadderClick()){md=0;return}md=1}});cv.addEventListener('contextmenu',e=>e.preventDefault());
/* Con un colocable pegado al cursor, mi clic derecho en cualquier
   parte lo quita del cursor sin colocarlo, igual que Esc. */
addEventListener('contextmenu',e=>{if(st!=='play')return;
 const _cancel=()=>{e.preventDefault();e.stopPropagation()};
 if(typeof armarioMode!=='undefined'&&armarioMode){_cancel();armarioMode=false;return}
 if(typeof barrilMode!=='undefined'&&barrilMode){_cancel();barrilMode=false;return}
 if(typeof bedMode!=='undefined'&&bedMode){_cancel();bedMode=false;return}
 if(typeof mesaMode!=='undefined'&&mesaMode){_cancel();mesaMode=false;return}
 if(typeof hornoMode!=='undefined'&&hornoMode){_cancel();hornoMode=false;return}
 if(typeof cocinaMode!=='undefined'&&cocinaMode){_cancel();cocinaMode=false;return}
 if(typeof fogataMode!=='undefined'&&fogataMode){_cancel();fogataMode=false;fogataFromInv=false;return}
 if(typeof banderaMode!=='undefined'&&banderaMode){_cancel();banderaMode=false;banderaFromInv=false;return}
 if(typeof storageMode!=='undefined'&&storageMode){_cancel();storageMode=null}
},true);
addEventListener('mouseup',()=>{md=0});addEventListener('blur',()=>{md=0});
cv.addEventListener('wheel',e=>{if(st!=='play')return;e.preventDefault();const d=e.deltaY>0?1:-1;if((typeof mesaMode!=='undefined'&&mesaMode)||(typeof moveObj!=='undefined'&&moveObj&&moveObj.kind==='mesa')){mesaRot=1-mesaRot;return} /* mi mesa pegada al cursor gira con la ruedita, no cambio de ranura */if((typeof bedMode!=='undefined'&&bedMode)||(typeof moveObj!=='undefined'&&moveObj&&moveObj.kind==='bed')){bedRot=1-bedRot;return}if(typeof doorMode!=='undefined'&&doorMode){doorRot=(doorRot+d+3)%3;if(typeof doorRotManual!=='undefined'){doorRotManual=true;const[_gtx,_gty]=buildTileAtMouse();doorGhostTile=_gtx+','+_gty}return} /* frontal -> perfil esquina izq -> perfil esquina der */if(typeof buildMode!=='undefined'&&buildMode&&typeof cycleBuildRot==='function'){cycleBuildRot(d);return} /* mi muro pegado al cursor gira con la ruedita, no cambio de ranura */if(typeof floorMode!=='undefined'&&floorMode){floorRot=(floorRot+(d>0?1:4))%5;return}hbSelect((sel+d+HB_N)%HB_N)},{passive:false});/* Tarjetas de modo (pixel art dibujado con código, no capturas). */
const MODE_IMG={};
function modeImg(key,src){if(MODE_IMG[key])return MODE_IMG[key];const im=new Image();im.onload=()=>drawModeCards();im.src=src;MODE_IMG[key]=im;return im}
function drawModeCards(){
 const px=(g,x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
 const zombie=(g,x,y,s,c)=>{px(g,x,y,8*s,8*s,c);px(g,x+1*s,y+2*s,2*s,2*s,'#c8283c');px(g,x+5*s,y+2*s,2*s,2*s,'#c8283c');px(g,x,y+8*s,8*s,10*s,'#3a4030');px(g,x-3*s,y+9*s,3*s,2*s,c);px(g,x+8*s,y+9*s,3*s,2*s,c);px(g,x+1*s,y+18*s,2*s,6*s,'#2a2a24');px(g,x+5*s,y+18*s,2*s,6*s,'#2a2a24')};
 try{
  const c1=$('modeWavesCv');if(c1&&c1.getContext){const g=c1.getContext('2d');
   const mw=modeImg('waves','assets/images/mode-waves.webp');if(mw.complete&&mw.naturalWidth){g.imageSmoothingEnabled=false;g.drawImage(mw,0,0,96,96)}else{
   px(g,0,0,96,96,'#1a2438');px(g,74,8,12,12,'#f0e6c8');px(g,0,66,96,30,'#24301e');
   for(let i=0;i<7;i++)zombie(g,4+i*13,34+((i*7)%5),.7,'#5a7a3a');
   zombie(g,10,48,1.4,'#7a9a4a');zombie(g,42,52,1.5,'#8fa87a');zombie(g,72,46,1.3,'#6a8a42');
   px(g,0,90,96,6,'#141c10');}}
  const c2=$('modeSurvCv');if(c2&&c2.getContext){const g=c2.getContext('2d');
   const ms=modeImg('surv','assets/images/mode-surv.webp');if(ms.complete&&ms.naturalWidth){g.imageSmoothingEnabled=false;g.drawImage(ms,0,0,96,96)}else{
   px(g,0,0,96,96,'#a8d8f0');px(g,8,8,14,14,'#ffd166');px(g,0,58,96,38,'#5a8a3a');px(g,0,58,96,4,'#7ab84a');
   px(g,76,26,6,34,'#6b4423');px(g,66,10,26,22,'#2f5a30');px(g,70,6,18,10,'#3a6a38');
   px(g,6,34,5,26,'#6b4423');px(g,0,20,18,18,'#2f5a30');
   /* mesa de trabajo */
   px(g,52,66,30,5,'#8a6a3a');px(g,54,71,4,12,'#6b4423');px(g,76,71,4,12,'#6b4423');px(g,58,60,12,6,'#c9a86a');px(g,72,62,6,4,'#9a9aa6');px(g,56,62,4,4,'#c8283c');
   /* personaje */
   px(g,30,44,10,10,'#d9a878');px(g,30,42,10,4,'#4a2f14');px(g,32,48,2,2,'#1a0d05');px(g,37,48,2,2,'#1a0d05');
   px(g,29,54,12,12,'#4a7ab8');px(g,25,55,4,9,'#4a7ab8');px(g,41,55,4,9,'#4a7ab8');px(g,25,63,4,3,'#d9a878');px(g,41,63,4,3,'#d9a878');
   px(g,30,66,4,14,'#3a3340');px(g,36,66,4,14,'#3a3340');px(g,29,80,5,3,'#1a0d05');px(g,36,80,5,3,'#1a0d05');}}
 }catch(e){}
}

try{document.addEventListener('keydown',e=>{
 const vis=id=>{const el=$(id);return el&&!el.hidden};
 const click=id=>{const el=$(id);if(el){el.click();return true}return false};
 if(e.code==='Enter'||e.code==='KeyE'){
  if(vis('overwritePop')){e.preventDefault();click('owYes');return}
  if(vis('saveConfirm')){e.preventDefault();click('btnConfirmExit');return}
  if(vis('discardPop')){e.preventDefault();click('discardPopOk');return}
  if(vis('timePanel')){e.preventDefault();const b=document.querySelector('#timePanel .time-ok');if(b)b.click();return}
 }
 if(e.code==='Escape'){
  if(vis('overwritePop')){e.preventDefault();e.stopPropagation();click('owNo');return}
  if(vis('saveConfirm')){e.preventDefault();e.stopPropagation();click('btnCancelExit');return}
  if(vis('discardPop')){e.preventDefault();e.stopPropagation();click('discardPopCancel');return}
  if(vis('survSave')){e.preventDefault();e.stopPropagation();click('btnSurvBack');return}
  if(vis('timePanel')){e.preventDefault();e.stopPropagation();const b=document.querySelector('#timePanel .time-cancel');if(b)b.click();return}
  if(vis('wxWheel')){e.preventDefault();e.stopPropagation();if(typeof wxRainCatsOpen!=='undefined'&&wxRainCatsOpen)wxHideRainCats();else closeWxWheel();return}
  if(vis('options')){e.preventDefault();e.stopPropagation();click('btnOptionsBack');return}
  if(vis('controls')){e.preventDefault();e.stopPropagation();click('btnControlsBack');return}
  if(vis('help')){e.preventDefault();e.stopPropagation();click('btnHelpBack');return}
  if(vis('pause')){e.preventDefault();e.stopPropagation();click('btnResume');return}
 }
});}catch(e){}
