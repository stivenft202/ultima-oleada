/* platform.js — Capa de plataforma: storageGet/storageSet/storageRemove (mismas claves), toggleFullscreen, quitGame, unlockAchievement (stub).
   Scripts clásicos con globales compartidas: cargar en el orden de index.html. */
/* Capa de plataforma: almacenamiento con las MISMAS claves de siempre,
   pantalla completa, salir y logros (stub). Define: storageGet,
   storageSet, storageRemove, toggleFullscreen, quitGame,
   unlockAchievement. Usa: localStorage, document y window si existen. */
function storageGet(k){try{if(typeof window!=='undefined'&&window.electronStorage)return window.electronStorage.get(k)}catch(e){}try{return typeof localStorage!=='undefined'?localStorage.getItem(k):null}catch(e){return null}}
function storageSet(k,v){try{if(typeof window!=='undefined'&&window.electronStorage){window.electronStorage.set(k,v);return}}catch(e){}try{if(typeof localStorage!=='undefined')localStorage.setItem(k,v)}catch(e){}}
function storageRemove(k){try{if(typeof window!=='undefined'&&window.electronStorage){window.electronStorage.remove(k);return}}catch(e){}try{if(typeof localStorage!=='undefined')localStorage.removeItem(k)}catch(e){}}
function toggleFullscreen(){try{if(typeof document==='undefined')return;if(document.fullscreenElement)document.exitFullscreen();else if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen()}catch(e){}}
function quitGame(){try{if(typeof window!=='undefined'&&window.close)window.close()}catch(e){}}
function unlockAchievement(id){}
