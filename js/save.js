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
function saveGame(){try{if(!P)return false;const d={v:1,nextWave:wave+1,money:money,hp:P.hp,maxHp:P.st,own:P.own.slice(),mag:P.mag.slice(),res:P.res.slice(),arm:P.arm,lamp:P.lamp||0,lampOn:P.lampOn===0?0:1,boots:P.boots||0,upg:{dmg:P.upg.dmg.slice(),mag:P.upg.mag.slice(),rel:P.upg.rel.slice()},char:charIdx,diff:diff,kills:kills,seed:mapSeed,biome:startBiomeKey,hotbar:hotbar.map(s=>s?{id:s.id,n:s.n}:null),inv:inv.map(s=>s?{id:s.id,n:s.n}:null),activeHand:activeHand,sel:sel,wi:P.wi,eqArmor:eqArmor,eqBoots:eqBoots,ws:(typeof wxSerialize==='function'?wxSerialize():null)};const txt=JSON.stringify(d);storageSet(SAVE_KEY,txt);return storageGet(SAVE_KEY)===txt}catch(e){return false}}
/* La pantalla de guardado: el juego queda en pausa (el bucle no actualiza
   en este estado) y el panel opaco tapa el mapa, como el menú de pausa. */
function openSaveScreen(){st='save';$('shop').hidden=true;$('saveConfirm').hidden=true;$('save').hidden=false;syncGodBadge();$('wrap').focus()}
function openShopFromSave(){if(typeof hideGameTooltips==='function')hideGameTooltips();st='shop';$('save').hidden=true;$('saveConfirm').hidden=true;shMsgClear();renderShop();$('shop').hidden=false;$('wrap').focus();syncGodBadge()}
function goToMenuFromSave(){stopAllAU();st='menu';$('save').hidden=true;$('saveConfirm').hidden=true;$('shop').hidden=true;renderCharSel();renderRec();$('menu').hidden=false;setMenuMusic();syncGodBadge()}
function syncContinueBtn(){const b=$('btnContinue');if(b)b.hidden=!(hasSave()||anySurvSlot())}
$('btnSaveGame').onclick=()=>{saveGame();toast('PROGRESO GUARDADO');openShopFromSave()};
$('btnNoSave').onclick=()=>{openShopFromSave()};
$('btnSaveExit').onclick=()=>{$('save').hidden=true;$('saveConfirm').hidden=false};
$('btnConfirmExit').onclick=()=>{goToMenuFromSave()};
$('btnCancelExit').onclick=()=>{$('saveConfirm').hidden=true;$('save').hidden=false};
$('btnContinue').onclick=()=>{if(anySurvSlot())openSurvSave('load');else loadSave()};
/* Carga la partida: reconstruye la misma isla desde la semilla, restaura el
   estado guardado y abre la tienda (el mismo punto donde se guardó). La
   oleada que se muestra como limpia es la anterior a la guardada, así el
   botón SIGUIENTE OLEADA arranca justo la oleada siguiente. */
function loadSave(){const d=readSave();if(!d||!d.own)return false;
 charIdx=d.char;saveChar();renderCharSel();
 newGame(d.seed,d.biome||'playa');if(typeof wxRestore==='function')wxRestore(d.ws);toast('');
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

/* ---------- GUARDADO SUPERVIVENCIA (4 ranuras) ---------- */
const SURV_KEY='ultima_oleada_surv_save_',SURV_COUNT_KEY='ultima_oleada_surv_save_count';
let survSaveMode='save',survSaveFrom='pause',owSlot=-1,owMode='';
function readSurvSlot(i){try{const s=storageGet(SURV_KEY+i);if(s)return JSON.parse(s)}catch(e){}return null}
function anySurvSlot(){for(let i=0;i<4;i++)if(readSurvSlot(i))return true;return false}
function survThumb(){try{const c=document.createElement('canvas');c.width=160;c.height=90;const g=c.getContext('2d');const sx=Math.max(0,Math.min(cv.width-320,Math.round(P.x-camX-160))),sy=Math.max(0,Math.min(cv.height-180,Math.round(P.y-camY-102)));g.drawImage(cv,sx,sy,320,180,0,0,160,90);return c.toDataURL('image/jpeg',.72)}catch(e){return ''}}
function survDateStr(){const d=new Date(),p=n=>String(n).padStart(2,'0');return p(d.getDate())+'/'+p(d.getMonth()+1)+'/'+d.getFullYear()+' '+p(d.getHours())+':'+p(d.getMinutes())}
function saveSurvSlot(i){try{const num=(parseInt(storageGet(SURV_COUNT_KEY)||'0',10)||0)+1;storageSet(SURV_COUNT_KEY,String(num));const walls=[],fallen=[],doors=[],floors=[];for(let ty=0;ty<MH;ty++)for(let tx=0;tx<MW;tx++){if(M[ty][tx]===90)walls.push([tx,ty,wallRot[tx+','+ty]||0,wallHp[tx+','+ty]||WALL_HP,wallMax[tx+','+ty]||WALL_HP,wallOff[tx+','+ty]?wallOff[tx+','+ty].dy:0,wallOff[tx+','+ty]?wallOff[tx+','+ty].dx:0]);else if(M[ty][tx]===91)fallen.push([tx,ty]);else if(M[ty][tx]===92||M[ty][tx]===93)doors.push([tx,ty,M[ty][tx],wallHp[tx+','+ty]||120]);else if(M[ty][tx]>=94&&M[ty][tx]<=97)floors.push([tx,ty,M[ty][tx],floorVar[tx+','+ty]||0,floorBase[tx+','+ty]===undefined?0:floorBase[tx+','+ty],0]);else if(floorUnder[tx+','+ty])floors.push([tx,ty,floorUnder[tx+','+ty],floorVar[tx+','+ty]||0,floorBase[tx+','+ty]===undefined?0:floorBase[tx+','+ty],1])}const d={v:1,slot:i+1,day:survDay,num:num,date:survDateStr(),seed:mapSeed,char:charIdx,gameMin:gameMin,P:{x:P.x,y:P.y,hp:P.hp,st:P.st,hunger:Math.max(1,Math.min(100,P.hunger===undefined?100:P.hunger)),hungerClock:P.hungerClock||0,runBursts:P.runBursts||0,wi:P.wi,lamp:P.lamp||0,lampOn:P.lampOn===0?0:1,boots:P.boots||0,arm:P.arm},inv:inv.map(s=>s?{id:s.id,n:s.n}:null),hotbar:hotbar.map(s=>s?{id:s.id,n:s.n}:null),activeHand:activeHand,sel:sel,eqArmor:eqArmor,eqBoots:eqBoots,kills:kills,money:money,walls:walls,fallen:fallen,doors:doors,floors:floors,trees:treeState,fruit:fruitHarvested,logs:logPiles,leaf:leafGround,thumb:survThumb(),ws:(typeof wxSerialize==='function'?wxSerialize():null)};storageSet(SURV_KEY+i,JSON.stringify(d));return true}catch(e){return false}}
function loadSurvSlot(i){const d=readSurvSlot(i);if(!d)return false;charIdx=d.char;saveChar();renderCharSel();newGame(d.seed,'aleatorio','supervivencia');P.x=d.P.x;P.y=d.P.y;P.hp=d.P.hp;P.st=d.P.st;P.hunger=Math.max(1,Math.min(100,d.P.hunger===undefined?100:d.P.hunger));P.hungerClock=d.P.hungerClock||0;P.runBursts=d.P.runBursts||0;P.wasRun=false;P.wi=d.P.wi;P.lamp=d.P.lamp||0;P.lampOn=d.P.lampOn===0?0:1;P.boots=d.P.boots||0;P.arm=d.P.arm;inv=d.inv.map(s=>s?{id:s.id,n:s.n}:null);while(inv.length<INV_N)inv.push(null);hotbar=(d.hotbar||[]).map(s=>s?{id:s.id,n:s.n}:null);while(hotbar.length<HB_N)hotbar.push(null);activeHand=d.activeHand;sel=d.sel;eqArmor=d.eqArmor;eqBoots=d.eqBoots;kills=d.kills;money=d.money;survDay=d.day;gameMin=d.gameMin;for(const k in treeState)delete treeState[k];Object.assign(treeState,d.trees||{});fruitHarvested=d.fruit||{};logPiles.length=0;for(const l of (d.logs||[]))logPiles.push(l);leafGround.length=0;for(const l of (d.leaf||[]))leafGround.push(l);for(const w of (d.walls||[])){M[w[1]][w[0]]=90;wallRot[w[0]+','+w[1]]=w[2];wallHp[w[0]+','+w[1]]=w[3];wallMax[w[0]+','+w[1]]=w[4];if(w[5]||w[6])wallOff[w[0]+','+w[1]]={dx:w[6]||0,dy:w[5]||0};paintTile(w[0],w[1]);paintTile(w[0]-1,w[1]);paintTile(w[0]+1,w[1]);paintTile(w[0],w[1]-1);paintTile(w[0],w[1]+1)}for(const f of (d.fallen||[])){M[f[1]][f[0]]=91;paintTile(f[0],f[1])}for(const fl of (d.floors||[])){if(fl[5])floorUnder[fl[0]+','+fl[1]]=fl[2];else M[fl[1]][fl[0]]=fl[2];floorVar[fl[0]+','+fl[1]]=fl[3]||0;floorBase[fl[0]+','+fl[1]]=fl[4]===undefined?0:fl[4];paintTile(fl[0],fl[1]);paintTile(fl[0]-1,fl[1]);paintTile(fl[0]+1,fl[1]);paintTile(fl[0],fl[1]-1);paintTile(fl[0],fl[1]+1)}for(const dr of (d.doors||[])){M[dr[1]][dr[0]]=dr[2];wallHp[dr[0]+','+dr[1]]=dr[3]||120;wallMax[dr[0]+','+dr[1]]=120;paintTile(dr[0],dr[1])}if(typeof wxRestore==='function')wxRestore(d.ws);syncInv();st='play';$('menu').hidden=$('pause').hidden=$('survSave').hidden=true;$('overwritePop').hidden=true;$('wrap').focus();setMenuMusic();syncGodBadge();toast('PARTIDA CARGADA');return true}
function showOverwritePop(el,text,ev){const pop=$('overwritePop');pop.querySelector('span').textContent=text;pop.hidden=false;try{const host=pop.offsetParent||$('wrap');const hr=host.getBoundingClientRect(),sr=el.getBoundingClientRect();const pw=pop.offsetWidth||220,ph=pop.offsetHeight||90;let x=ev?ev.clientX-hr.left:sr.left-hr.left+sr.width/2;let y=ev?ev.clientY-hr.top-8:sr.top-hr.top-8;x=Math.max(pw/2+6,Math.min(hr.width-pw/2-6,x));y=Math.max(ph+6,Math.min(hr.height-6,y));pop.style.left=x+'px';pop.style.top=y+'px'}catch(e){}}
function renderSurvSlots(){const box=$('survSlots');if(!box)return;$('survSaveTitle').textContent=survSaveMode==='save'?'GUARDAR PARTIDA':'CARGAR PARTIDA';let h='';for(let i=0;i<4;i++){const d=readSurvSlot(i);h+='<div class="surv-slot" data-slot="'+i+'">'+(d?'<img src="'+(d.thumb||'')+'"><span class="ss-info">RANURA '+(i+1)+' · DIA '+d.day+'<br>Guardado '+d.num+' · '+d.date+'</span>':'<span class="ss-empty">RANURA '+(i+1)+' · VACÍA</span>')+'</div>'}box.innerHTML=h;box.onscroll=()=>{if(owSlot>=0&&!$('overwritePop').hidden){const el=box.querySelector('[data-slot="'+owSlot+'"]');if(el)showOverwritePop(el,document.querySelector('#overwritePop span').textContent)}};box.querySelectorAll('.surv-slot').forEach(el=>{el.oncontextmenu=e=>{e.preventDefault();const i=+el.dataset.slot;if(readSurvSlot(i)){owSlot=i;owMode='delete';showOverwritePop(el,'¿Deseas borrar esta partida?',e)}};el.onclick=e=>{owMode='';const i=+el.dataset.slot;if(survSaveMode==='load'){if(readSurvSlot(i)){owSlot=i;showOverwritePop(el,'¿Desea cargar esta partida?',e)}return}if(readSurvSlot(i)){owSlot=i;showOverwritePop(el,'¿Sobreescribir la partida?',e)}else{saveSurvSlot(i);renderSurvSlots();toast('PARTIDA GUARDADA')}}})}
function openSurvSave(mode){if(typeof hideGameTooltips==='function')hideGameTooltips();survSaveMode=mode;survSaveFrom=st==='pause'?'pause':'menu';$('pause').hidden=true;$('menu').hidden=true;$('overwritePop').hidden=true;renderSurvSlots();$('survSave').hidden=false;$('wrap').focus()}
$('btnSaveSurv').onclick=()=>openSurvSave('save');
$('btnSurvBack').onclick=()=>{$('survSave').hidden=true;$('overwritePop').hidden=true;if(survSaveFrom==='pause')$('pause').hidden=false;else{$('menu').hidden=false;syncContinueBtn()}};
$('owYes').onclick=()=>{if(owSlot>=0){if(owMode==='delete'){storageRemove(SURV_KEY+owSlot);renderSurvSlots();toast('PARTIDA BORRADA')}else if(survSaveMode==='load'){loadSurvSlot(owSlot)}else{saveSurvSlot(owSlot);renderSurvSlots();toast('PARTIDA GUARDADA')}}$('overwritePop').hidden=true;owSlot=-1;owMode=''};
$('owNo').onclick=()=>{$('overwritePop').hidden=true;owSlot=-1};
