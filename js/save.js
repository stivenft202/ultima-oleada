/* save.js — Guardado manual (SAVE_KEY) y pantallas de guardado; usa la capa platform.js.
   Scripts clásicos con globales compartidas: cargar en el orden de index.html. */
/* ---------- GUARDADO MANUAL (v2026-11-22f) ---------- */
/* Una sola ranura en localStorage. Se guarda justo después de limpiar una
   oleada (antes de la tienda) y se carga desde el botón CONTINUAR del menú
   principal. La partida se restaura en el mismo punto donde se guardó: la
   tienda de la oleada siguiente. La barra rápida también se guarda: ahí
   viven los botiquines comprados y el orden de las ranuras. */
const SAVE_KEY='ultima_oleada_save';
function hasSave(){return storageGet(SAVE_KEY)!==null}
function readSave(){try{const s=storageGet(SAVE_KEY);if(s)return JSON.parse(s)}catch(e){}return null}
function saveGame(){try{if(!P)return false;const d={v:1,nextWave:wave+1,money:money,hp:P.hp,maxHp:P.st,own:P.own.slice(),mag:P.mag.slice(),res:P.res.slice(),arm:P.arm,lamp:P.lamp||0,lampOn:P.lampOn===0?0:1,boots:P.boots||0,upg:{dmg:P.upg.dmg.slice(),mag:P.upg.mag.slice(),rel:P.upg.rel.slice()},char:charIdx,diff:diff,kills:kills,seed:mapSeed,biome:startBiomeKey,hotbar:hotbar.map(s=>s?{id:s.id,n:s.n}:null),inv:inv.map(s=>s?{id:s.id,n:s.n}:null),activeHand:activeHand,sel:sel,wi:P.wi,eqArmor:eqArmor,eqBoots:eqBoots};const txt=JSON.stringify(d);storageSet(SAVE_KEY,txt);return storageGet(SAVE_KEY)===txt}catch(e){return false}}
/* La pantalla de guardado: el juego queda en pausa (el bucle no actualiza
   en este estado) y el panel opaco tapa el mapa, como el menú de pausa. */
function openSaveScreen(){st='save';$('shop').hidden=true;$('saveConfirm').hidden=true;$('save').hidden=false;syncGodBadge();$('wrap').focus()}
function openShopFromSave(){st='shop';$('save').hidden=true;$('saveConfirm').hidden=true;shMsgClear();renderShop();$('shop').hidden=false;$('wrap').focus();syncGodBadge()}
function goToMenuFromSave(){stopAllAU();st='menu';$('save').hidden=true;$('saveConfirm').hidden=true;$('shop').hidden=true;renderCharSel();renderRec();$('menu').hidden=false;setMenuMusic();syncGodBadge()}
function syncContinueBtn(){const b=$('btnContinue');if(b)b.hidden=!hasSave()}
$('btnSaveGame').onclick=()=>{saveGame();toast('PROGRESO GUARDADO');openShopFromSave()};
$('btnNoSave').onclick=()=>{openShopFromSave()};
$('btnSaveExit').onclick=()=>{$('save').hidden=true;$('saveConfirm').hidden=false};
$('btnConfirmExit').onclick=()=>{goToMenuFromSave()};
$('btnCancelExit').onclick=()=>{$('saveConfirm').hidden=true;$('save').hidden=false};
$('btnContinue').onclick=()=>{loadSave()};
/* Carga la partida: reconstruye la misma isla desde la semilla, restaura el
   estado guardado y abre la tienda (el mismo punto donde se guardó). La
   oleada que se muestra como limpia es la anterior a la guardada, así el
   botón SIGUIENTE OLEADA arranca justo la oleada siguiente. */
function loadSave(){const d=readSave();if(!d||!d.own)return false;
 charIdx=d.char;saveChar();renderCharSel();
 newGame(d.seed,d.biome||'playa');toast('');
 P.hp=d.hp;P.st=d.maxHp;P.wi=d.wi;P.own=d.own.slice();P.mag=d.mag.slice();P.res=d.res.slice();P.arm=d.arm;P.lamp=d.lamp||0;P.lampOn=d.lampOn===0?0:1;P.boots=d.boots||0;
 P.upg={dmg:d.upg.dmg.slice(),mag:d.upg.mag.slice(),rel:d.upg.rel.slice()};
 P.ammo=P.mag[P.wi];
 money=d.money;kills=d.kills;bought=[];
 if(Array.isArray(d.inv)){inv=d.inv.map(s=>s?{id:s.id,n:s.n}:null);while(inv.length<INV_N)inv.push(null);hotbar=(d.hotbar||[]).map(s=>s?{id:s.id,n:s.n}:null);while(hotbar.length<HB_N)hotbar.push(null);activeHand=(typeof d.activeHand==='number')?d.activeHand:1}
 else{inv=Array(INV_N).fill(null);hotbar=Array(HB_N).fill(null);activeHand=1;const old=(d.hotbar||[]);for(const s of old){if(s&&s.id!=='fist')invAdd(s.id,s.n||1)}for(let wi=0;wi<4;wi++)if(d.own[wi])invAdd(HBW[wi]);if(d.arm)invAdd('arm');if(d.lamp)invAdd('lamp');if(d.boots)invAdd('boots');if(d.wi<4&&invHas(HBW[d.wi]))hotbar[1]={id:HBW[d.wi],n:1};if(d.lamp)hotbar[0]={id:'lamp',n:1};let qi=2;for(const s of old){if(s&&(s.id==='med'||s.id==='med2'||s.id==='coffee')&&qi<HB_N&&!hotbar.some(x=>x&&x.id===s.id))hotbar[qi++]={id:s.id,n:s.n||1}}}
 sel=(typeof d.sel==='number')?d.sel:activeHand;eqArmor=(typeof d.eqArmor==='boolean')?d.eqArmor:invHas('arm');eqBoots=(typeof d.eqBoots==='boolean')?d.eqBoots:invHas('boots');syncInv();
 wave=d.nextWave-1;
 setDiff(d.diff,true);
 st='shop';shMsgClear();renderShop();
 $('menu').hidden=$('dead').hidden=$('pause').hidden=$('controls').hidden=$('options').hidden=$('exit').hidden=$('help').hidden=true;
 $('save').hidden=$('saveConfirm').hidden=true;$('shop').hidden=false;$('wrap').focus();setMenuMusic();syncGodBadge();
 return true}
