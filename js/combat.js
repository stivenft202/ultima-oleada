/* combat.js — Combate: disparos, daño y oleadas.
   Scripts clásicos con globales compartidas: cargar en el orden de index.html. */
function padEdge(name,val){const e=!!val&&!PD.prev[name];PD.prev[name]=!!val;return e}
function padElVisible(el){let n=el;while(n){if(n.hidden)return false;if(n.style&&n.style.display==='none')return false;n=n.parentElement}const rc=el.getBoundingClientRect?el.getBoundingClientRect():null;return !rc||(rc.width>0&&rc.height>0)}
/* Mi ventana de arriba manda sola con el mando: navego solo sus
   botones, ranuras y celdas, no los de las ventanas que quedan
   detras. El orden es el de mis capas: confirmaciones y menus de
   iconos primero, luego mis ventanitas y al final los menus .ov. */
function padTopRoot(){if(typeof document==='undefined')return null;
 const vis=id=>{const e=$(id);return e&&padElVisible(e)?e:null};
 for(const id of ['overwritePop','splitPop','splitMenu','furnaceQtyPop','invCtx','charCtx','godInvCtx','discardPop'])if(vis(id))return{id,el:vis(id)};
 for(const id of ['storageMenu','flagMenu','campfireMenu'])if(vis(id))return{id,el:vis(id)};
 if(padOptionsOpen())return{id:'iconos',el:null};
 for(const id of ['deadText','bigMap','chestInv','safeLock','sleepWin','bedDesignWin','barrilWin','armarioWin','cocinaWin','furnaceWin','workbenchWin','yunqueWin','storageWin','paintWin','floorPaintWin','survSave','godInv','godTp','godDay','godZomb','testOpts','inventory','timePanel','wxWheel'])if(vis(id))return{id,el:vis(id)}; /* mi pantalla de muerte en supervivencia tambien es ventana para mi mando, aunque no lleve la clase .ov */
 const ovs=[...document.querySelectorAll('.ov')].filter(r=>padElVisible(r));
 if(ovs.length){const el=ovs[ovs.length-1];return{id:el.id||'ov',el}}
 return null}
const PAD_CELL_SEL='button,input[type=range],.mode-opt,.shop-card,.surv-slot,.char-opt,.inv-slot,.char-slot,.craft-row,.cocina-row,.furnace-slot,.storage-slot,.stat-box>div,#charStats>div,[id^="barrilMini-"]';
function padFocusables(){const root=padTopRoot();if(!root)return[];
 if(root.id==='iconos'){const out=[];for(const id of ['moveBtn','dismantleBtn','bedDesignBtn','repairWallBtn','paintBtn']){const e=$(id);if(e&&padElVisible(e))out.push(e)}return out}
 if(!root.el||!root.el.querySelectorAll)return[];
 const out=[...root.el.querySelectorAll(PAD_CELL_SEL)].filter(el=>!el.disabled&&padElVisible(el));
 /* Con mi inventario abierto mi barra rapida de abajo tambien es
    alcanzable: mi cursor baja mas alla de mis ranuras y el foco no
    me devuelve arriba al pasar sobre ella. Con mis flechitas solo
    entra en mi pestana de inventario; en personaje, crafting y
    stats mis flechitas recorren primero las ranuras de ese panel. */
 if(root.id==='inventory'&&(typeof invTab==='undefined'||invTab==='inventario')&&typeof document!=='undefined')
  for(const el of document.querySelectorAll('#hotbar .slot'))if(padElVisible(el))out.push(el);
 return out}
/* Clave estable de mi foco: si mi ventana se redibuja (caja, horno,
   inventario) recupero la misma ranura y no salto a la primera. */
function padElKey(el){if(!el)return'';if(el.id)return'#'+el.id;
 const d=el.dataset||{};const parts=[el.className&&el.className.baseVal!==undefined?'svg':(''+(el.className||'')).replace(/pad-focus|hover|sel|active|empty|dim|falta|chest-sel|ss-recent/g,'').trim()];
 for(const k of ['inv','godinv','id','chest','from','idx','recipe','receta','item','key','cat','tab','slot','paint','selector','arrow','color'])if(d[k]!==undefined)parts.push(k+'='+d[k]);
 if(el.getAttribute&&el.getAttribute('aria-label'))parts.push('al='+el.getAttribute('aria-label'));
 /* Mi creador, mi armario y mi tienda se redibujan tras cada A y
    mis flechitas, muestras de color y tarjetas no llevan id: sin
    esto mi foco saltaba al primer boton parecido (pulsaba Cabello
    hacia adelante y la siguiente A iba hacia atras). Mi fila, mi
    texto, mi color y el nombre de mi tarjeta me distinguen. */
 if(el.closest){const row=el.closest('.cc-row');const lab=row&&row.querySelector?row.querySelector('.cc-label'):null;
  if(lab)parts.push('fila='+lab.textContent.trim());
  const nm=el.querySelector?el.querySelector('.nm'):null;
  if(nm)parts.push('nm='+nm.textContent.trim());
  /* Mi texto solo me distingue si no llevo ya un dato que me
     identifique: en mis ranuras de guardado el texto cambia al
     borrar y mi foco se perdia a la pestana. */
  else if(parts.length===1&&el.textContent&&el.textContent.trim().length<=24)parts.push('tx='+el.textContent.trim())}
 if(el.style&&el.style.background)parts.push('bg='+el.style.background);
 return parts.join('|')}
function padSetFocus(el){const prev=PD.focusEl;
 if(prev&&prev!==el){if(prev.classList)prev.classList.remove('pad-focus');
  if(typeof MouseEvent!=='undefined'&&prev.dispatchEvent){try{prev.dispatchEvent(new MouseEvent('mouseout',{bubbles:true}));prev.dispatchEvent(new MouseEvent('mouseleave',{bubbles:false}))}catch(e){}}}
 PD.focusEl=el||null;PD.focusKey=padElKey(el);
 if(el){if(el.classList)el.classList.add('pad-focus');
  if(el.focus)try{el.focus({preventScroll:true})}catch(e){try{el.focus()}catch(e2){}}
  /* Primero desplazo mi lista y despues llevo mi cursor: si lo llevo
     antes, el desplazamiento lo deja sobre otro boton y me roba el foco. */
  if(el.scrollIntoView)try{el.scrollIntoView({block:'nearest'})}catch(e){}
  if(prev!==el&&typeof dev!=='undefined'&&dev==='pad'&&!PD.cursorHovering&&typeof padCursorToElement==='function')padCursorToElement(el);
  /* Mi foco con mando equivale a pasar el mouse: tooltip y vista
     previa de la ranura salen igual que con el cursor. */
  if(typeof MouseEvent!=='undefined'&&el.dispatchEvent&&typeof dev!=='undefined'&&dev==='pad'){
   try{const cx=typeof PD.cursorX==='number'?PD.cursorX:0,cy=typeof PD.cursorY==='number'?PD.cursorY:0;
    for(const tipo of ['mouseover','mouseenter','mousemove']){const ev=new MouseEvent(tipo,{bubbles:tipo!=='mouseenter',clientX:cx,clientY:cy});ev.__padCursor=true;el.dispatchEvent(ev)}}catch(e){}}}}
/* Primer boton o ranura al abrir mi ventanita: nunca la X de cerrar.
   En iconos de base, MOVER queda seleccionado por defecto. */
function padInitialFocus(root,list){if(!list.length)return null;
 const byId=id=>list.find(x=>x.id===id);
 const bySel=sel=>list.find(x=>x.matches&&x.matches(sel));
 if(root){switch(root.id){
  case 'iconos':return byId('moveBtn')||byId('paintBtn')||list[0]; /* en mi muro o baldosa no hay MOVER: empiezo en PINTAR */
  case 'storageMenu':case 'flagMenu':return list.find(x=>x.getAttribute&&x.getAttribute('aria-label')==='Mover')||list[0];
  case 'cocinaWin':return bySel('.cocina-row.sel')||bySel('.cocina-row')||list[0];
  case 'furnaceWin':return bySel('#furnaceOres .furnace-slot')||byId('furnaceIn')||list[0];
  case 'workbenchWin':case 'yunqueWin':return bySel('.craft-row')||list[0];
  case 'storageWin':return bySel('.storage-slot')||list[0];
  case 'chestInv':return bySel('.inv-slot')||list[0];
  case 'barrilWin':return byId('barrilFillBtn')||list.find(x=>!/Close$|XBtn$/.test(x.id||''))||list[0];
  case 'armarioWin':return bySel('.cc-arrow')||list[0];
  case 'sleepWin':return byId('sleepBtn')||list[0];
  case 'bigMap':return byId('bigMapCenter')||list[0];
  case 'inventory':return bySel('#invGodGrid .god-inv-slot')||bySel('#invGrid .inv-slot')||bySel('.inv-tab.active')||list[0];
  case 'invCtx':return byId('invCtxEquip')||byId('invCtxUnequip')||list[0];
  case 'godInvCtx':return byId('godInvCtxCopy')||list[0];
  case 'charCtx':return list[0];
  case 'overwritePop':return byId('owYes')||list[0];
  case 'biome':return bySel('.mode-opt.sel')||byId('modeSurv')||list[0]; /* partida nueva: empiezo en mi tarjeta elegida y con flechitas paso a la otra, A la elige */
 }}
 for(const id of ['play','btnResume','nextWave','btnSaveGame','btnDeadMenu2','btnDeadMenu','timeOk','ctrlTabPc','biomePlaya'])if(byId(id))return byId(id);
 const noX=list.filter(x=>!/Close$|XBtn$/.test(x.id||'')&&x.id!=='invClose');
 return noX[0]||list[0]}
function padEnsureFocus(){const root=padTopRoot();const list=padFocusables();
 if(!list.length){if(PD.focusEl)padSetFocus(null);PD.padRootKey='';return list}
 const key=root?root.id:'';
 if(key!==PD.padRootKey){PD.padRootKey=key;
  /* Al salir con B de mi confirmacion vuelvo a la ranura que la abrio,
     no a la primera pestana de la ventana de atras. */
  if(key!=='overwritePop'&&PD.padReturnKey){const ret=list.find(x=>padElKey(x)===PD.padReturnKey);if(ret){PD.padReturnKey='';padSetFocus(ret);return list} /* si mi menu de arriba no tiene esa ranura, guardo el regreso para cuando vuelva a mi ventana */}
  padSetFocus(padInitialFocus(root,list));return list}
 /* Mi cursor libre si puede quedarse en mi barra rapida aunque este
    en otra pestana de mi inventario: no le robo el foco. */
 if(root&&root.id==='inventory'&&PD.focusEl&&PD.focusEl.classList&&PD.focusEl.classList.contains('slot'))return list;
 if(!PD.focusEl||list.indexOf(PD.focusEl)<0){
  const same=PD.focusKey?list.find(x=>padElKey(x)===PD.focusKey):null;
  padSetFocus(same||padInitialFocus(root,list))}
 return list}
/* Mi cursor libre del mando: lo muevo con el stick derecho por toda
   la pantalla, como el cursor del mouse. Selecciona ranura, boton o
   ventana al pasar encima y mi mundo lo sigue igual que al mouse:
   mira, fantasma de colocacion y mover objetos de mi base. */
function padCursorEl(){return typeof document!=='undefined'?$('padCursor'):null}
function padCursorInit(){if(typeof PD.cursorX!=='number'||typeof PD.cursorY!=='number'){PD.cursorX=(typeof innerWidth!=='undefined'?innerWidth:960)/2;PD.cursorY=(typeof innerHeight!=='undefined'?innerHeight:540)/2}}
function padCursorCandidate(){padCursorInit();if(typeof document==='undefined'||!document.elementFromPoint)return null;
 const t=document.elementFromPoint(PD.cursorX,PD.cursorY);if(!t||!t.closest)return null;
 const cand=t.closest(PAD_CELL_SEL+',.slot,.inv-cat,.inv-tab,.god-cat,.storage-tab');
 return cand&&padElVisible(cand)&&!cand.disabled?cand:null}
function padCursorHover(){const cand=padCursorCandidate();PD.cursorEl=cand;
 /* Con mis iconos de muro o baldosa abiertos con X, si llevo mi
    cursor libre sobre otro muro o baldosa de alrededor mio, la
    seleccion se pasa a ese: asi elijo el tramo que quiero desmontar,
    pintar o reparar sin cerrar los iconos. Sobre los iconos mismos
    no cambio nada, para poder usarlos con A. */
 if(typeof dismantlePadOpts!=='undefined'&&dismantlePadOpts&&typeof dismantleTarget!=='undefined'&&dismantleTarget&&
    (typeof dismantleKind==='undefined'||dismantleKind==='wall'||dismantleKind==='floor')&&!cand){
  const w=padCursorWallFloorTarget();
  if(w&&(w.tx!==dismantleTarget[0]||w.ty!==dismantleTarget[1]||w.kind!==dismantleKind)&&typeof padShowWallFloorOptions==='function')padShowWallFloorOptions(w)}
 if(typeof document!=='undefined'&&document.elementFromPoint){const t=document.elementFromPoint(PD.cursorX,PD.cursorY);
  try{_mouseOverUI=!!(t&&t.closest&&t.closest('button,input,select,textarea,.slot,.inv-slot,.god-inv-slot,#inventory,#hotbar,.hud,#bigMap'))}catch(e){}
  if(t&&typeof MouseEvent!=='undefined'&&t.dispatchEvent){try{const ev=new MouseEvent('mousemove',{bubbles:true,clientX:PD.cursorX,clientY:PD.cursorY});ev.__padCursor=true;t.dispatchEvent(ev)}catch(e){}}}
 if(!cand)return;
 const root=padTopRoot(),list=root?padFocusables():[];
 const allowed=!root||list.indexOf(cand)>=0||(cand.classList&&cand.classList.contains('slot'));
 if(allowed&&PD.focusEl!==cand){PD.cursorHovering=true;padSetFocus(cand);PD.cursorHovering=false;
  if(cand.classList&&cand.classList.contains('inv-slot')&&cand.closest&&cand.closest('#invGrid'))padCancelInvPending(+cand.dataset.inv);
  if(cand.classList&&cand.classList.contains('god-inv-slot')){if(typeof godInvSel!=='undefined')godInvSel=+cand.dataset.godinv;if(typeof updateInvPreview==='function')updateInvPreview()}}}
function padCursorSet(x,y,hover){padCursorInit();
 const w=typeof innerWidth!=='undefined'?innerWidth:960,h=typeof innerHeight!=='undefined'?innerHeight:540;
 PD.cursorX=Math.max(0,Math.min(w-1,x));PD.cursorY=Math.max(0,Math.min(h-1,y));
 const el=padCursorEl();if(el){el.hidden=!(PD.connected&&typeof dev!=='undefined'&&dev==='pad');el.style.left=PD.cursorX+'px';el.style.top=PD.cursorY+'px'}
 const cv=(typeof window!=='undefined'&&window.cv)||$('c');if(cv&&cv.getBoundingClientRect&&typeof VW!=='undefined'&&typeof VH!=='undefined'){const r=cv.getBoundingClientRect();
  if(r.width>0&&r.height>0){mx=Math.max(0,Math.min(VW,(PD.cursorX-r.left)*VW/r.width));my=Math.max(0,Math.min(VH,(PD.cursorY-r.top)*VH/r.height))}}
 if(hover!==false)padCursorHover()}
function padCursorToElement(el){if(!el||!el.getBoundingClientRect)return;const r=el.getBoundingClientRect();if(r.width<=0||r.height<=0)return;
 padCursorSet(r.left+r.width/2,r.top+r.height/2,false)}
function padCursorMove(dt){padCursorInit();const mag=Math.hypot(PD.rx||0,PD.ry||0);
 if(mag>.03&&dt>0){const speed=190+860*Math.min(1,mag);padCursorSet(PD.cursorX+PD.rx*speed*dt,PD.cursorY+PD.ry*speed*dt)}
 else padCursorSet(PD.cursorX,PD.cursorY,false)}
function padCursorHide(){const el=padCursorEl();if(el)el.hidden=true}
/* A sobre mi barra o un boton del HUD hace lo mismo que mi clic. */
function padCursorClickUI(){const cand=padCursorCandidate();if(!cand)return false;
 if(cand.classList&&cand.classList.contains('slot')){const i=+cand.dataset.slot;
  if(typeof hbClickUse==='function')hbClickUse(i);
  if(padPlaceModeActive())padAimPlaceable();
  const fresh=document.querySelector('.slot[data-slot="'+i+'"]');if(fresh)padSetFocus(fresh);
  return true}
 if(cand.closest&&cand.closest('#hotbar,.hud,#clockWrap,#mmWrap,#camZoom,#godBar')){if(cand.click)cand.click();return true}
 return false}
/* Arrastro de mi barra rapida a mi inventario manteniendo A, igual
   que mantengo el clic del mouse: A agarra la ranura, mi cursor libre
   lleva el fantasma y soltar A sobre mi inventario lo deja ahi. Un
   toque corto selecciona como siempre y doble A devuelve el objeto
   de mi barra a mi inventario. */
function padMouseEvent(tipo,target){
 if(!target||typeof MouseEvent==='undefined'||!target.dispatchEvent)return false;
 try{const ev=new MouseEvent(tipo,{bubbles:true,cancelable:true,button:0,
  clientX:PD.cursorX,clientY:PD.cursorY});ev.__padCursor=true;
  target.dispatchEvent(ev);return true}catch(e){return false}}
function padHotbarDragStart(cand){
 if(typeof invOpen==='undefined'||!invOpen||!cand||!cand.classList||
    !cand.classList.contains('slot'))return false;
 const i=+cand.dataset.slot,s=typeof hotbar!=='undefined'?hotbar[i]:null;
 if(!s)return false;
 const now=Date.now(),tap=PD.hbTap;
 if(tap&&tap.slot===i&&tap.id===s.id&&now-tap.t<=450){
  PD.hbTap=null;
  if(typeof unequipId==='function')unequipId(s.id,i);
  if(typeof renderInventory==='function')renderInventory();
  padEnsureFocus();return true}
 padMouseEvent('mousedown',cand);
 if(typeof dragId==='undefined'||!dragId)return false;
 PD.padDrag={slot:i,id:s.id};
 return true}
/* Tambien arrastro desde mi inventario a mis ranuras de abajo
   manteniendo A, igual que mantengo el clic del mouse: suelto sobre
   una ranura ocupada y hago intercambio rapido. Un toque corto sin
   mover sigue siendo A una vez o doble A, como siempre. */
function padInvDragStart(cand){
 if(typeof invOpen==='undefined'||!invOpen||!cand||!cand.classList||
    !cand.classList.contains('inv-slot')||!cand.closest||!cand.closest('#invGrid'))return false;
 const i=+cand.dataset.inv,s=typeof inv!=='undefined'?inv[i]:null;
 if(!s)return false;
 padMouseEvent('mousedown',cand);
 if(typeof dragId==='undefined'||!dragId)return false;
 PD.padDrag={tipo:'inv',idx:i,id:s.id};
 return true}
function padHotbarDragEnd(){
 if(!PD.padDrag)return false;
 const drag=PD.padDrag;PD.padDrag=null;
 const moved=typeof dragMoved!=='undefined'&&dragMoved;
 if(drag.tipo==='inv'&&!moved){
  try{dragId=null;dragFromType=null;dragFromIdx=-1}catch(e){}
  if(typeof hbGhostHide==='function')hbGhostHide();
  return padInvConfirm(drag.idx)}
 const target=(typeof document!=='undefined'&&document.elementFromPoint)
  ?document.elementFromPoint(PD.cursorX,PD.cursorY):null;
 padMouseEvent('mouseup',target||document.body);
 if(drag.tipo!=='inv')PD.hbTap=moved?null:{slot:drag.slot,id:drag.id,t:Date.now()};
 if(typeof invOpen!=='undefined'&&invOpen)padEnsureFocus();
 return true}
/* B fuera de ventana es mi clic derecho donde este mi cursor. */
function padCursorRightClick(){padCursorInit();if(typeof document==='undefined'||!document.elementFromPoint)return false;
 const t=document.elementFromPoint(PD.cursorX,PD.cursorY);if(!t||typeof MouseEvent==='undefined')return false;
 try{t.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:PD.cursorX,clientY:PD.cursorY}));return true}catch(e){return false}}
/* Inventario con mando: espero un instante para distinguir A una vez
   (uso el objeto) de A dos veces (lo paso a una ranura vacia de mi
   barra de abajo), igual que distingo clic y doble clic. */
function padCancelInvPending(except){if(PD.invPendingTimer&&PD.invPendingIdx!==except){clearTimeout(PD.invPendingTimer);PD.invPendingTimer=null;PD.invPendingIdx=-1}}
function padInvConfirm(i){if(i<0||typeof inv==='undefined'||!inv[i])return false;
 if(PD.invPendingTimer&&PD.invPendingIdx===i){clearTimeout(PD.invPendingTimer);PD.invPendingTimer=null;PD.invPendingIdx=-1;
  if(typeof padInvToEmptyHotbar==='function')padInvToEmptyHotbar(i);padEnsureFocus();return true}
 padCancelInvPending(-1);invSel=i;if(typeof renderInventory==='function')renderInventory();padEnsureFocus();
 const id=inv[i]&&inv[i].id;PD.invPendingIdx=i;
 PD.invPendingTimer=setTimeout(()=>{PD.invPendingTimer=null;PD.invPendingIdx=-1;
  if(typeof invOpen!=='undefined'&&invOpen&&inv[i]&&inv[i].id===id&&typeof padInvUseOnce==='function')padInvUseOnce(i);
  if(padPlaceModeActive())padAimPlaceable();
  if(padWindowOpen())padEnsureFocus()},420);
 return true}
/* Y sobre mi objeto abre equipar, descartar, agrupar y dividir.
   Sin objeto enfocado, Y sigue cerrando mi inventario. */
function padInvContextFromFocus(){if(typeof invOpen==='undefined'||!invOpen)return false;
 const ctx=$('invCtx');if(ctx&&!ctx.hidden){ctx.hidden=true;PD.padRootKey='';padEnsureFocus();return true}
 const cand=padCursorCandidate()||PD.focusEl;
 if(cand&&cand.classList&&cand.classList.contains('god-inv-slot')&&typeof godInv!=='undefined'&&godInv[+cand.dataset.godinv]){
  const i=+cand.dataset.godinv;godInvCtxIdx=i;godInvSel=i;
  if(typeof posicionarCtx==='function')posicionarCtx($('godInvCtx'),PD.cursorX,PD.cursorY,cand);
  PD.padReturnKey=padElKey(cand);PD.padRootKey='';padEnsureFocus();return true}
 if(!cand||!cand.classList||!cand.classList.contains('inv-slot')||!cand.closest||!cand.closest('#invGrid'))return false;
 const i=+cand.dataset.inv;if(i<0||!inv[i])return false;
 padCancelInvPending(-1);
 if(typeof showInvCtx==='function'&&showInvCtx(i,PD.cursorX,PD.cursorY,cand)){PD.padReturnKey=padElKey(cand);PD.padRootKey='';padEnsureFocus();return true}
 return false}
/* En mi ventana de ranuras navego por rejilla, no por cercania: mis
   ranuras son anchas y la pestana de arriba quedaba mas cerca que la
   ranura de al lado. Pestanas, ranuras en dos columnas y VOLVER. */
function padMoveSurvSave(dx,dy){const win=$('survSave'),ow=$('overwritePop');if(!win||win.hidden||(ow&&!ow.hidden))return false;const cur=PD.focusEl;if(!cur||!win.contains(cur))return false;
 const tabs=[...win.querySelectorAll('#survSaveTabs button')].filter(el=>!el.hidden&&padElVisible(el));
 const slots=[...win.querySelectorAll('.surv-slot')];
 const back=$('btnSurvBack');let next=null;
 const ti=tabs.indexOf(cur),si=slots.indexOf(cur);
 if(ti>=0){if(dx)next=tabs[Math.max(0,Math.min(tabs.length-1,ti+dx))];else if(dy>0)next=slots[ti]||slots[0];else if(dy<0)next=back}
 else if(si>=0){const col=si%2,row=Math.floor(si/2);
  if(dx>0&&col===0)next=slots[si+1];else if(dx<0&&col===1)next=slots[si-1];
  else if(dy>0)next=row<4?slots[si+2]:back;
  else if(dy<0)next=row>0?slots[si-2]:tabs[col]}
 else if(cur===back){if(dy<0)next=slots[8];else if(dy>0)next=tabs.find(el=>el.classList.contains('active'))||tabs[0]}
 if(next)padSetFocus(next);return true}
function padMoveFocus(dx,dy){padCancelInvPending(-1);if(padMoveSurvSave(dx,dy))return;const list=padEnsureFocus();if(!list.length)return;const cur=PD.focusEl;if(cur&&cur.type==='range'&&dx!==0){const step=dx>0?5:-5;cur.value=Math.max(+cur.min||0,Math.min(+cur.max||100,(+cur.value||0)+step));if(typeof Event!=='undefined')cur.dispatchEvent(new Event('input',{bubbles:true}));else if(cur.oninput)cur.oninput();return}const ci=list.indexOf(cur);if(ci<0&&!(cur&&cur.classList&&cur.classList.contains('slot'))){padSetFocus(list[0]);return}const cr=cur.getBoundingClientRect(),cx=cr.left+cr.width/2,cy=cr.top+cr.height/2;let best=null,bs=1e18;for(const el of list){if(el===cur)continue;const r=el.getBoundingClientRect(),ex=r.left+r.width/2,ey=r.top+r.height/2,vx=ex-cx,vy=ey-cy;if(dx>0&&vx<=4)continue;if(dx<0&&vx>=-4)continue;if(dy>0&&vy<=4)continue;if(dy<0&&vy>=-4)continue;const score=Math.abs(dx?vx:vy)+Math.abs(dx?vy:vx)*2.2;if(score<bs){bs=score;best=el}}if(!best){const step=(dx+dy)>0?1:-1;best=list[(ci+step+list.length)%list.length]}padSetFocus(best)}
/* A selecciona mi ranura o celda igual que el clic: inventario
   selecciona y con A otra vez usa, caja/cofre pasa la pila, maletin
   selecciona y con A otra vez toma, receta de mesa lleva el foco a
   su boton FABRICAR y receta de cocina se elige. */
function padConfirm(){const cand=padCursorCandidate();
 if(cand&&cand.classList&&cand.classList.contains('inv-slot')&&cand.closest&&cand.closest('#invGrid')&&
    typeof invOpen!=='undefined'&&invOpen)return padInvDragStart(cand);
 if(cand&&cand.classList&&cand.classList.contains('slot')){
  if(typeof invOpen!=='undefined'&&invOpen)return padHotbarDragStart(cand);
  return padCursorClickUI()}
 /* Mi cursor puede quedar unos pixeles bajo mi ranura con el foco
    puesto en ella: A la agarra igual para arrastrarla. */
 if(typeof invOpen!=='undefined'&&invOpen&&PD.focusEl&&PD.focusEl.classList&&
    PD.focusEl.classList.contains('slot'))return padHotbarDragStart(PD.focusEl);
 const list=padEnsureFocus();if(!list.length)return false;const el=PD.focusEl;if(!el)return false;
 const cls=el.classList;
 if(cls&&cls.contains('craft-row')){const b=el.querySelector('[data-craft]');if(b&&!b.disabled){padSetFocus(b);return true}el.click&&el.click();return true}
 if(cls&&cls.contains('storage-slot')){const from=el.dataset.from,idx=+el.dataset.idx;
  if(typeof storageQuickTransfer==='function'&&idx>=0)storageQuickTransfer(from,idx);padEnsureFocus();return true}
 if(cls&&cls.contains('inv-slot')&&el.closest&&el.closest('#chestGrid')){const idx=+el.dataset.chest;
  if(typeof chestSel!=='undefined'&&chestSel===idx&&PD.chestArm===idx&&Date.now()-(PD.chestArmT||0)<900){PD.chestArm=-1;if(typeof takeChestSlot==='function')takeChestSlot(idx,Infinity)}
  else{PD.chestArm=idx;PD.chestArmT=Date.now();if(typeof chestSel!=='undefined')chestSel=idx;if(typeof renderChestInv==='function')renderChestInv()}
  padEnsureFocus();return true}
 if(cls&&cls.contains('god-inv-slot')){if(typeof godInvClickSlot==='function')godInvClickSlot(+el.dataset.godinv);padEnsureFocus();return true}
 if(cls&&cls.contains('inv-slot')&&el.closest&&el.closest('#invGrid'))return padInvDragStart(el);
 if(el.type==='range')return false;
 if(el.click){const prevKey=padElKey(el),wasMove=typeof moveObj!=='undefined'&&!!moveObj;el.click();
  /* Al elegir MOVER, mi objeto se pega a mi cursor libre del stick
     derecho y lo llevo donde yo quiera, no con las flechitas. */
  if(!wasMove&&typeof moveObj!=='undefined'&&moveObj)padAimPlaceable();
  /* Si mi clic abrio confirmar cargar/guardar/eliminar, dejo el foco
     en SI para que mi siguiente A confirme sin volver a la ranura. */
  const ow=$('overwritePop');if(ow&&!ow.hidden){const yes=$('owYes');if(yes){PD.padReturnKey=prevKey;PD.padRootKey='overwritePop';padSetFocus(yes);return true}}
  padEnsureFocus();return true}
 return false}
/* Mi objeto de base al lado o al frente: el mismo que usa mi accion A. */
function padBaseTarget(){if(st!=='play'||!P||P.dead||typeof placedInteractTarget!=='function')return null;try{return placedInteractTarget()}catch(e){return null}}
function padOptionsOpen(){const visEl=id=>{const e=$(id);return!!(e&&!e.hidden&&e.style.display!=='none'&&padElVisible(e))};return visEl('dismantleBtn')||visEl('moveBtn')||visEl('bedDesignBtn')||visEl('paintBtn')||visEl('storageMenu')||visEl('flagMenu')||visEl('campfireMenu')}
/* Con X muestro los iconos de clic derecho de mi objeto de base:
   desmontar, mover y los demas de cada objeto, reusando mis menus.
   MOVER queda seleccionado por defecto, flechitas entre iconos,
   A usa el icono y B los oculta volviendo a la normalidad. */
function padShowBaseOptions(t){if(!t)return false;const tx=t.obj.tx,ty=t.obj.ty;
 let ok=false;
 if(t.kind==='caja'||t.kind==='cofre'){if(typeof showStorageMenu==='function'){showStorageMenu(t.obj);ok=true}}
 else if(t.kind==='bandera'){if(typeof showFlagMenu==='function'){showFlagMenu(t.obj);ok=true}}
 else if(t.kind==='fogata'){if(typeof showCampfireMenu==='function'){showCampfireMenu(t.obj);ok=true}}
 else{const kind=t.kind==='cama'?'bed':t.kind;
  if(typeof showDismantle==='function'){showDismantle(tx,ty,kind);ok=padOptionsOpen()}}
 if(ok){PD.padRootKey='';padEnsureFocus()}
 return ok}
/* Mi muro, puerta o baldosa de al lado o de enfrente: con X abro
   sus opciones (desmontar, pintar paredes o baldosas y reparar)
   igual que con clic derecho en modo construir, y X no recarga mi
   arma estando junto a ellos. Busco primero hacia donde miro y
   luego el vecino mas cercano; mi baldosa bajo mis pies tambien. */
/* Mi cursor libre del mando tambien selecciona los muros y baldosas
   de alrededor mio, igual que mi mouse con clic derecho: si el cursor
   esta sobre un muro, puerta o baldosa a 2 tiles o menos, ese es el
   elegido, aunque no sea el que tengo enfrente. La parte alta del
   sprite del muro cae en el tile de arriba, asi que tambien miro el
   tile de abajo del cursor, como con el mouse. */
function padCursorWallFloorTarget(){if(st!=='play'||!P||P.dead||typeof M==='undefined'||typeof buildTileAtMouse!=='function')return null;
 const[tx,ty]=buildTileAtMouse();const ptx=Math.floor(P.x/T),pty=Math.floor(P.y/T);
 const cheb=(x,y)=>Math.max(Math.abs(x-ptx),Math.abs(y-pty));
 let t=M[ty]&&M[ty][tx];
 if(!(t===90||t===91||t===92||t===93)){const bt=M[ty+1]&&M[ty+1][tx];
  if((bt===90||bt===91||bt===92||bt===93)&&cheb(tx,ty+1)<=2)return{kind:'wall',tx,ty:ty+1}}
 else if(cheb(tx,ty)<=2)return{kind:'wall',tx,ty};
 if(cheb(tx,ty)<=1&&typeof floorAt==='function'){const ft=floorAt(tx,ty);if(ft)return{kind:'floor',tx,ty,ft}}
 return null}
function padWallFloorTarget(){if(st!=='play'||!P||P.dead||typeof M==='undefined')return null;
 const bajoCursor=padCursorWallFloorTarget();if(bajoCursor)return bajoCursor;
 const ptx=Math.floor(P.x/T),pty=Math.floor(P.y/T);
 const ang=(typeof P.dir8==='number')?(-Math.PI/2+P.dir8*Math.PI/4):(typeof aim!=='undefined'?aim:0);
 const fx=ptx+Math.round(Math.cos(ang)),fy=pty+Math.round(Math.sin(ang));
 const cands=[[fx,fy],[ptx,pty-1],[ptx+1,pty],[ptx,pty+1],[ptx-1,pty],
  [ptx-1,pty-1],[ptx+1,pty-1],[ptx-1,pty+1],[ptx+1,pty+1],[ptx,pty]];
 /* Primero lo que tengo enfrente; si no, la baldosa bajo mis pies
    gana a los muros vecinos para poder pintarla parado sobre ella. */
 const ft0=M[fy]&&M[fy][fx];
 if(ft0===90||ft0===91||ft0===92||ft0===93)return{kind:'wall',tx:fx,ty:fy};
 if(typeof floorAt==='function'){const ff=floorAt(fx,fy);if(ff)return{kind:'floor',tx:fx,ty:fy,ft:ff};
  const fo=floorAt(ptx,pty);if(fo)return{kind:'floor',tx:ptx,ty:pty,ft:fo}}
 let floor=null;
 for(const[tx,ty]of cands){const t=M[ty]&&M[ty][tx];
  if(t===90||t===91||t===92||t===93)return{kind:'wall',tx,ty};
  if(!floor&&typeof floorAt==='function'){const ft=floorAt(tx,ty);if(ft)floor={kind:'floor',tx,ty,ft}}}
 return floor}
function padShowWallFloorOptions(w){if(!w)return false;
 try{dismantlePadOpts=true}catch(e){} /* mis iconos abiertos con X no se esconden por no estar en modo construir */
 if(typeof showDismantle==='function')showDismantle(w.tx,w.ty,w.kind);
 if(typeof showPaintBtn==='function')showPaintBtn(w.tx,w.ty,w.kind==='floor'?'floor':'wall',w.ft);
 if(w.kind==='wall'){if(typeof showRepairWallBtn==='function')showRepairWallBtn(w.tx,w.ty);
  if(typeof showWallStateBar==='function')showWallStateBar(w.tx,w.ty)}
 const ok=padOptionsOpen();
 if(ok){PD.padRootKey='';padEnsureFocus()}
 return ok}
function padHideBaseOptions(){if(typeof hideDismantle==='function')hideDismantle();if(typeof hideStorageMenu==='function')hideStorageMenu();if(typeof hideFlagMenu==='function')hideFlagMenu();if(typeof hideCampfireMenu==='function')hideCampfireMenu();if(PD.focusEl)padSetFocus(null);PD.padRootKey=''}
/* Mi colocable pegado al cursor: cualquier objeto de base de mi ranura. */
function padPlaceModeActive(){return!!((typeof moveObj!=='undefined'&&moveObj)||(typeof buildMode!=='undefined'&&buildMode)||(typeof doorMode!=='undefined'&&doorMode)||(typeof floorMode!=='undefined'&&floorMode)||(typeof torchMode!=='undefined'&&torchMode)||(typeof bedMode!=='undefined'&&bedMode)||(typeof mesaMode!=='undefined'&&mesaMode)||(typeof hornoMode!=='undefined'&&hornoMode)||(typeof cocinaMode!=='undefined'&&cocinaMode)||(typeof storageMode!=='undefined'&&storageMode)||(typeof barrilMode!=='undefined'&&barrilMode)||(typeof armarioMode!=='undefined'&&armarioMode)||(typeof banderaMode!=='undefined'&&banderaMode)||(typeof fogataMode!=='undefined'&&fogataMode))}
function padSelectedPlaceable(){const id=typeof hotbar!=='undefined'&&hotbar[sel]&&hotbar[sel].id;if(!id)return false;
 if(['antorcha','cama','mesaTrabajo','yunque','hornoPiedra','cocina','caja','cofre','barrilRecolector','armario','banderaBase','fogata'].indexOf(id)>=0)return true;
 if(typeof WALL_ITEM_MAT!=='undefined'&&WALL_ITEM_MAT[id])return true;
 if(typeof DOOR_ITEM_MAT!=='undefined'&&DOOR_ITEM_MAT[id])return true;
 if(typeof FLOOR_TILE!=='undefined'&&FLOOR_TILE[id])return true;
 return false}
/* Mi objeto usable de la ranura que tengo seleccionada, aunque mi cursor
   del mando no este encima de la ranura: basta con haberla elegido con
   LB o RB. En mis manos A enciende o apaga linterna y mechero; en mis
   accesos rapidos A usa comida, botiquines, cafe, anti-rads, antidoto
   y mi trapo. Mis armas y herramientas siguen con su gatillo. */
function padSelectedUsable(){const id=typeof hotbar!=='undefined'&&hotbar[sel]&&hotbar[sel].id;if(!id)return false;
 if(sel<2)return id==='lamp'||id==='mechero';
 if(id==='trapo'||id==='trapo_sucio')return true;
 return typeof invUsableId==='function'&&invUsableId(id)&&!padSelectedPlaceable()}
/* Mi colocable o mi objeto movido arranca en el tile de enfrente y
   desde ahi lo llevo con mi cursor libre del stick derecho a donde
   yo quiera: ya no queda atado a uno o dos tiles alrededor mio. */
function padAimPlaceable(){if(!P)return;const ang=(typeof P.dir8==='number')?(-Math.PI/2+P.dir8*Math.PI/4):aim; /* arranco hacia donde estoy encarado, sin que la mira me lo baje un tile */
 const tx=Math.floor((P.x+Math.cos(ang)*46)/T),ty=Math.floor((P.y+Math.sin(ang)*46)/T);
 mx=tx*T+16-camX;my=ty*T+16-camY;
 const cv=(typeof window!=='undefined'&&window.cv)||$('c');if(cv&&cv.getBoundingClientRect&&typeof VW!=='undefined'&&typeof VH!=='undefined'){const r=cv.getBoundingClientRect();
  if(r.width>0&&r.height>0)padCursorSet(r.left+mx*r.width/VW,r.top+my*r.height/VH,false)}}
/* A otra vez: pongo el objeto en el suelo con la misma colocacion de
   mi clic, sin duplicar reglas de cada objeto. */
function padPlaceClick(){ /* pongo el objeto donde esta mi cursor libre */
 for(const k of ['buildLatch','doorLatch','floorLatch','torchLatch','bedLatch','mesaLatch','hornoLatch','cocinaLatch','storageLatch','barrilLatch','armarioLatch','banderaLatch','fogataLatch','moveLatch'])try{eval(k+'=false')}catch(e){}
 try{_mouseOverUI=false}catch(e){}
 PD.placeClick=true;md=1}
/* Giro mi objeto pegado al cursor con LB y RB, igual que con coma
   y punto: muro, cama, mesa, puerta y baldosa y mi mesa o cama al
   moverlas. LB y RB no me quitan el objeto del cursor ni cambian
   de ranura mientras estoy colocando. */
function padRotatePlaceable(d){
 if(typeof buildMode!=='undefined'&&buildMode&&typeof cycleBuildRot==='function'){cycleBuildRot(d);return true}
 if(typeof mesaMode!=='undefined'&&mesaMode){mesaRot=1-mesaRot;return true}
 if(typeof moveObj!=='undefined'&&moveObj&&moveObj.kind==='mesa'){mesaRot=1-mesaRot;return true}
 if(typeof moveObj!=='undefined'&&moveObj&&moveObj.kind==='bed'){bedRot=1-bedRot;return true}
 if(typeof bedMode!=='undefined'&&bedMode){bedRot=1-bedRot;return true}
 if(typeof doorMode!=='undefined'&&doorMode){doorRot=(doorRot+(d>0?1:2))%3;doorRotManual=true;
  if(typeof buildTileAtMouse==='function'){const[_gtx,_gty]=buildTileAtMouse();doorGhostTile=_gtx+','+_gty}return true}
  if(typeof floorMode!=='undefined'&&floorMode){floorRot=(floorRot+(d>0?1:4))%5;return true}
 return false}
/* B es mi clic derecho: quita el objeto del cursor sin colocarlo. */
function padCancelPlaceable(){if(typeof moveObj!=='undefined'&&moveObj){if(typeof cancelMove==='function')cancelMove();else moveObj=null;return true}
 let any=false;
 if(typeof buildMode!=='undefined'&&buildMode){buildMode=false;any=true}
 if(typeof doorMode!=='undefined'&&doorMode){doorMode=false;any=true}
 if(typeof floorMode!=='undefined'&&floorMode){floorMode=null;any=true}
 if(typeof torchMode!=='undefined'&&torchMode){torchMode=false;any=true}
 if(typeof bedMode!=='undefined'&&bedMode){bedMode=false;any=true}
 if(typeof mesaMode!=='undefined'&&mesaMode){mesaMode=false;any=true}
 if(typeof hornoMode!=='undefined'&&hornoMode){hornoMode=false;any=true}
 if(typeof cocinaMode!=='undefined'&&cocinaMode){cocinaMode=false;any=true}
 if(typeof storageMode!=='undefined'&&storageMode){storageMode=null;any=true}
 if(typeof barrilMode!=='undefined'&&barrilMode){barrilMode=false;any=true}
 if(typeof armarioMode!=='undefined'&&armarioMode){armarioMode=false;any=true}
 if(typeof banderaMode!=='undefined'&&banderaMode){banderaMode=false;banderaFromInv=false;any=true}
 if(typeof fogataMode!=='undefined'&&fogataMode){fogataMode=false;fogataFromInv=false;any=true}
 if(any&&typeof hideRepairSign==='function')hideRepairSign();
 return any}
/* Con B cierro mi ventana de arriba, sea cual sea: cama, barril, mesa,
   horno, cocina, armario, caja, cofre, maletin, contenedor, caja
   fuerte, inventario, mapa, pintura, descarte, DIOS, tienda, guardar,
   pausa, opciones y demas. Devuelvo true si cerre algo. */
function padCloseWindow(){const vis=id=>{const e=$(id);return e&&!e.hidden};
 if(typeof capturingPad!=='undefined'&&capturingPad){capturingPad=null;renderCtrlList();return true}
 if(typeof capturing!=='undefined'&&capturing){capturing=null;renderCtrlList();return true}
 if(vis('overwritePop')){const b=$('owNo');if(b)b.click();else $('overwritePop').hidden=true;return true}
 if(typeof discardOpen!=='undefined'&&discardOpen){closeDiscard();return true}
 if(vis('invCtx')||vis('charCtx')||vis('godInvCtx')){if(typeof hideSplitUI==='function')hideSplitUI();for(const id of ['invCtx','charCtx','godInvCtx','invTip'])if($(id))$(id).hidden=true;return true}
 if(vis('furnaceQtyPop')){if(typeof hideFurnaceQty==='function')hideFurnaceQty();return true} /* B sale poco a poco: primero mi selector de cantidad del horno */
 if(vis('splitPop')||vis('splitMenu')){if(typeof hideSplitUI==='function')hideSplitUI();return true} /* B sale poco a poco: primero mi menu de dividir */
  if(padOptionsOpen()){padHideBaseOptions();return true}
 if(typeof wallStateTarget!=='undefined'&&wallStateTarget&&!(typeof wallRepairProc!=='undefined'&&wallRepairProc)){hideWallStateBar();if(typeof hideDismantle==='function')hideDismantle();return true}
 if(typeof bigMapOpen!=='undefined'&&bigMapOpen){closeBigMap();return true}
 if(typeof miniInv!=='undefined'&&miniInv){closeChestInv();return true}
 if(typeof safeLockOpen!=='undefined'&&safeLockOpen){closeSafeLock();return true}
 if(typeof sleepWinOpen!=='undefined'&&sleepWinOpen){closeSleepWin();return true}
 if(typeof barrilWinOpen!=='undefined'&&barrilWinOpen){closeBarrilWin();return true}
 if(typeof armarioWinOpen!=='undefined'&&armarioWinOpen){closeArmarioWin();return true}
 if(typeof workbenchWinOpen!=='undefined'&&workbenchWinOpen){closeWorkbenchWin();return true}
 if(typeof furnaceWinOpen!=='undefined'&&furnaceWinOpen){closeFurnaceWin();return true}
 if(typeof cocinaWinOpen!=='undefined'&&cocinaWinOpen){closeKitchenWin();return true}
 if(typeof storageWinOpen!=='undefined'&&storageWinOpen){closeStorageWin();return true}
 if(typeof bedDesignWinOpen!=='undefined'&&bedDesignWinOpen){closeBedDesignWin();return true}
 if(typeof paintWinOpen!=='undefined'&&paintWinOpen){closePaintWin();return true}
 if(typeof floorPaintWinOpen!=='undefined'&&floorPaintWinOpen){closeFloorPaintWin();return true}
 if(vis('survSave')){const b=$('btnSurvBack');if(b)b.click();else $('survSave').hidden=true;return true}
 if(typeof godInvOpen!=='undefined'&&godInvOpen&&typeof invOpen!=='undefined'&&invOpen){closeInventory();return true}
 if(vis('godTp')||vis('godDay')||vis('godZomb')||vis('testOpts')){for(const id of ['godTp','godDay','godZomb','testOpts'])if($(id))$(id).hidden=true;if(typeof syncGodBar==='function')syncGodBar();return true}
 if(st==='godmenu'){st=(typeof godPrevSt!=='undefined'&&godPrevSt)||'play';$('godMenu').hidden=true;return true}
 if(typeof timePanelOpen!=='undefined'&&timePanelOpen){closeTimePanel(false);return true}
 if(typeof wxWheelOpen!=='undefined'&&wxWheelOpen){const cats=$('wxRainCats');if(cats&&!cats.hidden){cats.hidden=true;const sun=$('wxSun');if(sun)sun.hidden=false;const rain=$('wxRain');if(rain)rain.hidden=false;const snow=$('wxSnow');if(snow)snow.hidden=false;return true}closeWxWheel();return true}
 if(typeof invOpen!=='undefined'&&invOpen){closeInventory();return true}
 if(vis('controls')){$('btnControlsBack').click();return true}
 if(vis('options')){$('btnOptionsBack').click();return true}
 if(vis('help')){$('btnHelpBack').click();return true}
 if(vis('biome')){$('biomeBack').click();return true}
 if(vis('charCreate')){const b=$('ccBack');if(b)b.click();return true}
 if(vis('saveConfirm')){$('btnCancelExit').click();return true}
 if(vis('save')){const b=$('btnNoSave');if(b)b.click();return true}
 if(vis('shop')){if(typeof closeShop==='function')closeShop();else{st='play';$('shop').hidden=true}return true}
 if(st==='pause'||vis('pause')){if(typeof closePause==='function')closePause();else pause();return true}
 if(st==='dead'||vis('dead')||vis('deadText')){const b=vis('deadText')?$('btnDeadMenu2'):$('btnDeadMenu');if(b)b.click();return true}
 if(vis('menu')||vis('exit'))return true; /* en mi raíz la B no hace nada: no cierro mi juego por error */
 if(padCancelPlaceable())return true;
 if(typeof constructMode!=='undefined'&&constructMode){if(typeof exitConstructMode==='function')exitConstructMode();else constructMode=false;return true}
 if(typeof buildMode!=='undefined'&&buildMode){buildMode=false;return true}
 return false}
function padBack(){return padCloseWindow()}
function padWindowOpen(){const vis=id=>{const e=$(id);return e&&!e.hidden};
 return!!(st!=='play'||padOptionsOpen()||(typeof bigMapOpen!=='undefined'&&bigMapOpen)||(typeof invOpen!=='undefined'&&invOpen)||(typeof miniInv!=='undefined'&&miniInv)||(typeof safeLockOpen!=='undefined'&&safeLockOpen)||(typeof sleepWinOpen!=='undefined'&&sleepWinOpen)||(typeof barrilWinOpen!=='undefined'&&barrilWinOpen)||(typeof armarioWinOpen!=='undefined'&&armarioWinOpen)||(typeof workbenchWinOpen!=='undefined'&&workbenchWinOpen)||(typeof furnaceWinOpen!=='undefined'&&furnaceWinOpen)||(typeof cocinaWinOpen!=='undefined'&&cocinaWinOpen)||(typeof storageWinOpen!=='undefined'&&storageWinOpen)||(typeof bedDesignWinOpen!=='undefined'&&bedDesignWinOpen)||(typeof paintWinOpen!=='undefined'&&paintWinOpen)||(typeof floorPaintWinOpen!=='undefined'&&floorPaintWinOpen)||(typeof discardOpen!=='undefined'&&discardOpen)||vis('survSave')||vis('overwritePop')||vis('godInv')||vis('godTp')||vis('godDay')||vis('godZomb')||vis('testOpts')||vis('invCtx')||vis('charCtx')||vis('godInvCtx')||vis('godQty')||vis('splitPop')||vis('splitMenu')||vis('furnaceQtyPop'))}
function pad(){let g=null;try{const pads=navigator.getGamepads?navigator.getGamepads():[];for(const p of pads)if(p&&p.connected){g=p;break}}catch(e){}
 if(PD.placeClick){PD.placeClick=false;md=0}
 if(!g){PD.x=PD.y=PD.rx=PD.ry=PD.fire=PD.run=0;PD.connected=false;PD.prev={};PD.prevRaw=[];padCursorHide();if(typeof document!=='undefined'&&document.body)document.body.classList.remove('pad-connected');if(typeof renderPadStatus==='function')renderPadStatus();return}
 const was=PD.connected;PD.connected=true;PD.id=g.id||'Mando';if(typeof document!=='undefined'&&document.body)document.body.classList.add('pad-connected');if(!was&&typeof renderPadStatus==='function')renderPadStatus();
 const dz=v=>{v=+v||0;const a=Math.abs(v);return a<.18?0:Math.sign(v)*Math.min(1,(a-.18)/.82)};const ax=i=>typeof g.axes[i]==='number'?g.axes[i]:0;const b=i=>{const bt=g.buttons[i];return!!bt&&(bt.pressed||bt.value>.35)};
 let lx=dz(ax(0)),ly=dz(ax(1)),rx=dz(ax(2)),ry=dz(ax(3));
 let du=b(12),dd=b(13),dl=b(14),dr=b(15);
 if(!du&&!dd&&!dl&&!dr&&g.axes.length>=8){dl=ax(6)<-.5;dr=ax(6)>.5;du=ax(7)<-.5;dd=ax(7)>.5}
 PD.x=Math.max(-1,Math.min(1,lx+(dr?1:0)-(dl?1:0)));PD.y=Math.max(-1,Math.min(1,ly+(dd?1:0)-(du?1:0)));PD.rx=rx;PD.ry=ry;
 const _now=typeof performance!=='undefined'?performance.now():Date.now();PD.dt=PD._lastT?Math.min(.05,Math.max(0,(_now-PD._lastT)/1000)):.016;PD._lastT=_now;
 /* Con mis iconos de mover/desmontar o cualquier ventana abierta,
    flechitas y stick izquierdo son de la ventana: mi personaje se
    queda quieto y no camina mientras elijo. */
 if(padWindowOpen()){PD.x=0;PD.y=0}
 const rawEdges=[];for(let i=0;i<g.buttons.length;i++){const pr=b(i);rawEdges[i]=pr&&!(PD.prevRaw&&PD.prevRaw[i]);if(!PD.prevRaw)PD.prevRaw=[];PD.prevRaw[i]=pr}
 if(typeof capturingPad!=='undefined'&&capturingPad){const ci=rawEdges.findIndex(Boolean);if(ci>=0){const other=Object.keys(PAD_BIND).find(k=>k!==capturingPad&&PAD_BIND[k]===ci);if(other)PAD_BIND[other]=PAD_BIND[capturingPad];PAD_BIND[capturingPad]=ci;PAD_BIND.confirm=PAD_BIND.action;PAD_BIND.reload=PAD_BIND.options;savePadKeys(); /* mi A confirma y mi X recarga: reasigno el botón entero */const ck=capturingPad;capturingPad=null;renderCtrlList();const c2=$('ctrlList');if(c2&&c2.querySelectorAll)for(const b2 of c2.querySelectorAll('button'))if(b2.dataset&&b2.dataset.padAction===ck){padSetFocus(b2);break}}return}
 if(typeof window!=='undefined'&&window.__cineActive){ /* mi cinematica: OMITIR responde a A y a B, no solo al clic */
  const sk=$('cineSkip');if(sk&&dev==='pad')sk.classList.add('pad-focus');
  if(rawEdges[PAD_BIND.action]||rawEdges[PAD_BIND.back]||rawEdges[PAD_BIND.confirm]){if(sk)sk.classList.remove('pad-focus');if(typeof endCineIntro==='function')endCineIntro(true)}
  return}
 if(typeof window!=='undefined'&&(window.__introActive||Date.now()<(window.__introGuardUntil||0))){if(window.__introActive&&rawEdges.some(Boolean))window.__introEnd(true);return}
 if(typeof sleepSeq!=='undefined'&&sleepSeq&&sleepSeq.phase!=='save'&&sleepSeq.phase!=='saved'){
  PD.x=PD.y=PD.rx=PD.ry=PD.fire=PD.run=0;
  if(sleepSeq.phase==='sleep'&&st==='pause'&&(rawEdges[PAD_BIND.back]||rawEdges[PAD_BIND.pause])&&typeof closePause==='function')closePause();else if(sleepSeq.phase==='sleep'&&st==='play'&&rawEdges[PAD_BIND.action]&&typeof sleepWakeManual==='function')sleepWakeManual();
  return} /* durmiendo con mando solo A para despertar: ni mapa ni ventanas */
 const bd=k=>b(PAD_BIND[k]);
 PD.fire=bd('fire')?1:0;PD.run=bd('run')?1:0; /* corro solo con L3: B ya no corre */
 const eAction=padEdge('action',bd('action')),eConfirm=padEdge('confirm',bd('confirm')),eBack=padEdge('back',bd('back')),ePause=padEdge('pause',bd('pause')),eReload=padEdge('reload',bd('reload')),eOptions=padEdge('options',bd('options')),eInv=padEdge('inventory',bd('inventory')),eMap=padEdge('map',bd('map')),ePrev=padEdge('prev',bd('prev')),eNext=padEdge('next',bd('next')),eUi=padEdge('ui',bd('ui'));
 const navX=(dr||lx>.55)?1:(dl||lx<-.55)?-1:0,navY=(dd||ly>.55)?1:(du||ly<-.55)?-1:0;
 const any=PD.x||PD.y||PD.rx||PD.ry||PD.fire||PD.run||eAction||eConfirm||eBack||ePause||eReload||eOptions||eInv||eMap||ePrev||eNext||eUi||navX||navY;
 const aHeld=bd('action')||bd('confirm');
 if(PD.padDrag&&!aHeld){if(dev==='pad')padCursorMove(PD.dt||.016);padHotbarDragEnd();return}
 if(any)dev='pad';else if(dev!=='pad'&&PD.focusEl)padSetFocus(null);
 if(dev==='pad')padCursorMove(PD.dt||.016);else padCursorHide();
 if(eBack){padCancelInvPending(-1);const closed=padCloseWindow();if(!closed)padCursorRightClick();PD.padRootKey='';if(padWindowOpen())padEnsureFocus();return}
 if(eMap&&st==='play'&&!(typeof invOpen!=='undefined'&&invOpen)&&(!padWindowOpen()||(typeof bigMapOpen!=='undefined'&&bigMapOpen))) /* con una ventana abierta R3 no abre el mapa encima */{if(typeof toggleBigMap==='function')toggleBigMap();return}
 if(eInv&&typeof invOpen!=='undefined'&&invOpen&&padInvContextFromFocus())return; /* Y sobre mi objeto: equipar, descartar, agrupar, dividir */
 if(eInv&&st==='play'&&!(typeof bigMapOpen!=='undefined'&&bigMapOpen)&&(!padWindowOpen()||(typeof invOpen!=='undefined'&&invOpen))) /* con una ventana abierta Y es de esa ventana, no de mi inventario */{padCancelInvPending(-1);if(typeof invOpen!=='undefined'&&invOpen)closeInventory();else if(typeof openInventory==='function')openInventory();return}
 if(!padWindowOpen()){PD.padReturnKey='';PD.padRootKey=''}
 if(padWindowOpen()){
  if(typeof bigMapOpen!=='undefined'&&bigMapOpen){ /* mi mapa grande: stick izquierdo mueve la vista, LT/RT y LB/RB zoom, stick derecho mi cursor, A selecciona y B cierra */
   if(typeof updateBigMapHint==='function')updateBigMapHint();
   const lt=g.buttons[6]?(g.buttons[6].value||0):0,rt=g.buttons[7]?(g.buttons[7].value||0):0;
   if(lt>.08||rt>.08){bigMapZoom=Math.max(1,Math.min(7,bigMapZoom*Math.exp((rt-lt)*1.9*(PD.dt||.016))));drawBigMap()}
   if(ePrev||eNext){bigMapZoom=Math.max(1,Math.min(7,bigMapZoom*(eNext?1.25:.8)));drawBigMap();return}
   if(Math.abs(lx)>.15||Math.abs(ly)>.15){bigMapCX+=lx*2.2/bigMapZoom;bigMapCY+=ly*2.2/bigMapZoom;drawBigMap();return}}
  if(Math.abs(PD.ry)>.05){const sc=!$('controls').hidden?$('ctrlList'):(!$('shop').hidden?document.querySelector('.sh-scroll'):null);if(sc)sc.scrollTop+=PD.ry*16}
  if(!$('controls').hidden&&(ePrev||eNext)){setCtrlTab(ctrlTab==='pc'?'pad':'pc');padSetFocus(ctrlTab==='pad'?$('ctrlTabPad'):$('ctrlTabPc'));return}
  if(eInv&&typeof padDeleteSurvSlot==='function'&&padDeleteSurvSlot())return; /* Y sobre mi ranura: ventanita de eliminar partida */
  if(ePause){if(st==='pause')pause();else padConfirm();return}
  if(eConfirm||eAction){padConfirm();return}
  if(navX||navY){const dir=navX+','+navY,now=Date.now();if(dir!==PD.navDir){PD.navDir=dir;PD.navT=now+280;padMoveFocus(navX,navY)}else if(now>=PD.navT){PD.navT=now+150;padMoveFocus(navX,navY)}}else{PD.navDir='';if(dev==='pad')padEnsureFocus()} /* con mouse no repongo foco de mando: me devolveria el scroll arriba */
  return;
 }
 if(st==='play'){
  if(ePause){pause();return}
  if(eAction||eConfirm){
   /* Si estoy cerca de cualquier interactuable con su A a la vista
      (arbol, botin, recoleccion, contenedor, puerta o mi objeto de
      base con A Usar y X Mover / Desmontar), A interactua con ese
      objeto primero: nunca se usa ni se me pega al cursor lo que
      llevo seleccionado en mi barra rapida. La misma eleccion de la
      E (interactTarget) manda aqui, sin rutas que discrepen. Solo si
      ya estoy colocando, A pone el objeto donde esta mi cursor. */
   if(padPlaceModeActive())padPlaceClick(); /* A otra vez: lo pongo donde esta mi cursor libre */
   else if(typeof interactTarget==='function'&&interactTarget())tryInteract();
   else if(padCursorClickUI())return; /* A sobre ranura o boton: como mi clic */
   else if(padSelectedPlaceable()){ /* A: mi colocable se pega al cursor verde/rojo */
    const id=hotbar[sel]&&hotbar[sel].id;
    if((typeof WALL_ITEM_MAT!=='undefined'&&WALL_ITEM_MAT[id])||(typeof DOOR_ITEM_MAT!=='undefined'&&DOOR_ITEM_MAT[id]))hbUse(sel);
    else hbSelect(sel,true);
    padAimPlaceable();
   }
   /* Sin interactuable cerca, A usa el objeto de mi ranura
      seleccionada con LB o RB, sin que mi cursor tenga que estar
      encima de la ranura: asi me como mi fruta o me curo con solo
      tenerla seleccionada. */
   else if(padSelectedUsable())hbUse(sel);
   else tryInteract();
  }
  if(eOptions||eReload){const t=padBaseTarget();if(t)padShowBaseOptions(t);else if(!padShowWallFloorOptions(padWallFloorTarget()))reload()} /* frente a mi objeto, muro o baldosa X abre opciones y no recarga; lejos de todo, X recarga */
  /* Colocando, LB y RB giran mi objeto pegado al cursor; sin
     objeto pegado siguen cambiando de ranura como siempre. */
  if(ePrev){if(!padRotatePlaceable(-1))hbSelect((sel-1+HB_N)%HB_N)}
  if(eNext){if(!padRotatePlaceable(1))hbSelect((sel+1)%HB_N)}
  if(eUi&&!(typeof storageWinOpen!=='undefined'&&storageWinOpen))setUiVisible(!uiVisible);
  return;
 }
}
try{addEventListener('gamepadconnected',e=>{PD.connected=true;PD.id=e.gamepad&&e.gamepad.id?e.gamepad.id:'Mando';dev='pad';if(document.body)document.body.classList.add('pad-connected');toast('Mando conectado');if(typeof renderPadStatus==='function')renderPadStatus()});addEventListener('gamepaddisconnected',()=>{PD.connected=false;padCursorHide();if(typeof updateBigMapHint==='function')updateBigMapHint();if(document.body)document.body.classList.remove('pad-connected');PD.x=PD.y=PD.rx=PD.ry=PD.fire=PD.run=0;if(typeof renderPadStatus==='function')renderPadStatus()})}catch(e){}
/* ---------- ACTUALIZAR ---------- */
/* Puño con clic izquierdo: manda la mano que tengo seleccionada.
   Solo pego el puñetazo si la ranura de esa mano está vacía, y lo
   pego con esa mano; si lleva arma o herramienta, el clic usa eso
   y nunca sale un puño. Con una ranura 3+ seleccionada tampoco hay
   puño: el clic conserva la acción de la última mano activa.
   Daño 7 (menos que el hacha de piedra, 11), alcance 36 px + radio,
   enfriamiento 0,42 s. Al aire suena el whoosh punch1 y al golpear
   enemigo el impacto punch2: ya existían en mis assets. */
const PUNCH_DMG=7,PUNCH_RATE=.42,PUNCH_RANGE=36;
function punchHandFree(){
 if(sel>1||hotbar[sel])return -1;
 return sel;
}
function punch(){
 if(!P||P.cd>0||P.rl>0||P.dead)return;
 const hand=punchHandFree();if(hand<0)return;
 P.cd=PUNCH_RATE;P.fl=.06;P._punchT0=performance.now();P._punchHand=hand;P._punchAim=aim;
 let best=null,bd=1e9;
 for(const z of Z){if(z.dead)continue;
  const dx=z.x-P.x,dy=(z.y-12)-(P.y-12),d=Math.hypot(dx,dy);
  if(d<PUNCH_RANGE+ZT[z.t].r){let da=Math.abs(Math.atan2(dy,dx)-aim);if(da>Math.PI)da=2*Math.PI-da;
   if(da<Math.PI/3&&d<bd){bd=d;best=z}}}
 if(!best&&typeof serpPunchHit==='function'&&serpPunchHit())return;
 if(!best&&typeof rataPunchHit==='function'&&rataPunchHit())return;
 if(!best&&typeof aranaPunchHit==='function'&&aranaPunchHit())return;
 if(!best&&typeof palPunchHit==='function'&&palPunchHit())return;
 if(!best&&typeof crateNearTarget==='function'){const _crate=crateNearTarget();
  if(_crate){hitCrate(_crate[0],_crate[1],PUNCH_DMG,'puno');return}}
 if(!best&&typeof shakeFruit==='function'&&typeof TREE_TILES!=='undefined'&&!inCave){
  /* Clic con los punos sobre un arbol: se sacude igual que con E,
     con ambos punos, y solo si estoy PEGADO al arbol: miro los
     mismos tiles vecinos que la E (1 tile, tambien en diagonal).
     A 2 o 3 tiles no sacudo nada: el puno sale al aire. Cursor
     sobre la copa manda entre los vecinos, o el vecino en el arco
     de apuntado. Con hacha seleccionada no llego aqui: tala. */
  const ptx=Math.floor(P.x/T),pty=Math.floor(P.y/T);let bt=null,btd=1e9,ct=null,ctd=1e9;
  const mwx=(typeof mx!=='undefined'?mx+camX:NaN),mwy=(typeof my!=='undefined'?my+camY:NaN);
  for(let ty=pty-1;ty<=pty+1;ty++)for(let tx=ptx-1;tx<=ptx+1;tx++){
   if(tx<0||ty<0||tx>=MW||ty>=MH||!TREE_TILES.includes(M[ty][tx]))continue;
   const bx=tx*T+16,by=ty*T+30,dx=bx-P.x,dy=by-P.y,d=Math.hypot(dx,dy);
   if(dev==='kb'&&Math.abs(mwx-bx)<=55&&mwy>=ty*T+32-150&&mwy<=ty*T+36){
    const score=Math.abs(mwx-bx)+d*.25;if(score<ctd){ctd=score;ct=[tx,ty]}continue}
   let da=Math.abs(Math.atan2(dy,dx)-aim);if(da>Math.PI)da=2*Math.PI-da;
   if(da<1.4&&d<btd){btd=d;bt=[tx,ty]}}
  const _tgt=ct||bt;
  if(_tgt){shakeFruit(_tgt[0],_tgt[1],true);return}}
 if(best){
  playAU('punch2'); /* impacto */
  best.hp-=PUNCH_DMG;best.f=.1;best.lastW=4;sGrowlHurt(best.t);
  dmgNum(best.x,best.y-12,PUNCH_DMG,best);
  best.kx+=Math.cos(aim)*115;best.ky+=Math.sin(aim)*115;
  sHit(); /* sin particulas tampoco al impactar con el puno */
  if(best.hp<=0){best.dead=1;best.kb={vx:Math.cos(aim)*115,vy:Math.sin(aim)*115}}
  else tryDismemberZombie(best,4,false);
 }else playAU('punch1'); /* puño al aire */
 /* Sin partículas del puño ni al aire ni al impactar: solo quedan
    la animación del brazo, el sonido y el daño. */
}
/* Tala con hacha (2026-12-10): preparación tipo Stardew Valley.
   Al pulsar, el personaje alza el hacha y aguanta la preparación;
   el golpe real (daño, sonido, astillas, temblor del árbol) llega
   230 ms después, justo en el frame de impacto de la animación
   (renderer.js). La cadencia entre impactos se conserva: 0,55 s. */
let _axePending=false;
function axeSwing(){
 if(!P||P.cd>0||P.rl>0||P.dead||_axePending)return;
 _axePending=true;const _rate=(typeof MELEE_RATE!=='undefined'&&MELEE_RATE[activeMeleeId()])||AXE_RATE;P.cd=_rate;P.useT=.52;P.useKind='axe';
 P._axeT0=performance.now();P._axeId=activeMeleeId();
 let retries=0;
 const impact=()=>{
  if(typeof st!=='undefined'&&st==='pause'&&retries++<60){P._axeT0+=120;setTimeout(impact,120);return}
  _axePending=false;
  if(!P||P.dead||st!=='play')return;
  if(activeMeleeId()!==P._axeId)return; /* cambió de mano: se cancela */
  P.cd=0;meleeSwing();P.cd=Math.max(0,((typeof MELEE_RATE!=='undefined'&&MELEE_RATE[P._axeId])||AXE_RATE)-.23);
 };
 setTimeout(impact,230);
}
/* Martillazo como clavar un clavo (2026-12-20): al clicar alzo el
   martillo con una mano, aguanto un instante y lo bajo con fuerza;
   el golpe real (dano y sonido) llega a los 170 ms, justo en el
   frame de impacto, igual que la tala con hacha. Antes el martillo
   pegaba al instante sin ninguna animacion de golpe. */
let _hammerPending=false;
function hammerSwing(){
 if(!P||P.cd>0||P.rl>0||P.dead||_hammerPending)return;
 _hammerPending=true;const _rate=(typeof MELEE_RATE!=='undefined'&&MELEE_RATE[activeMeleeId()])||AXE_RATE;P.cd=_rate;P.useT=.44;P.useKind='hammer';
 /* El reloj del martillazo es tiempo de juego, no de pared: si los
    FPS bajan, la animacion se ve igual de completa y el impacto
    sigue cayendo en su frame, sin saltarse poses. */
 P._hammerT=0;P._hammerId=activeMeleeId();P._hammerHand=activeHand;P._hammerAim=aim;
}
function hammerTick(dt){
 if(!P||typeof P._hammerT!=='number')return;
 if(P._hammerT<.6)P._hammerT+=dt;
 if(_hammerPending&&P._hammerT>=.17){
  _hammerPending=false;
  if(P.dead||st!=='play')return;
  if(activeMeleeId()!==P._hammerId||activeHand!==P._hammerHand)return; /* cambie de mano: se cancela */
  P.cd=0;P._hammerKeepT0=true;meleeSwing();P.cd=Math.max(0,((typeof MELEE_RATE!=='undefined'&&MELEE_RATE[P._hammerId])||AXE_RATE)-.17);
 }
}
function shoot(){if(P&&((P.caidoT>0)||(P.boaT>0))&&!P.dead)return; /* caido o enroscado: no puedo disparar ni usar armas */if(sel<2&&activeHand!==sel){activeHand=sel;syncWeapon()} /* la mano seleccionada manda también si una partida vieja traía sel y activeHand cruzados */
 if(typeof tryDynamiteClickLight==='function'&&tryDynamiteClickLight())return; /* clic sobre dinamita colocada: encenderla si hay fuego en inventario */
 if(typeof tryTorchWallClick==='function'&&tryTorchWallClick())return; /* clic en pared con antorcha en mano: colocación directa */
 if(typeof activeDynamite==='function'&&activeDynamite()){dynamiteClick();return}if(typeof activeGrenade==='function'&&activeGrenade()){grenadeClick();return}if(punchHandFree()>=0){punch();return} /* puño solo con la mano seleccionada vacía */
 if(activeMeleeId()){const _mid=activeMeleeId();if(['hachaPiedra','hachaHierro','hachaAcero','hachaCombate'].includes(_mid) /* hacha de combate: misma animación de tala */){axeSwing();return}if(_mid==='martillo'||_mid==='martilloPiedra'){hammerSwing();return}meleeSwing();return}if(P.wi===4)return; /* linterna/antorcha/mechero en la mano seleccionada o ranura 3+: sin puño, su uso sigue en su ranura/tecla o colocación */
 const w=WP[P.wi];if(P.cd>0||P.rl>0)return;
 if(w.kind==='flame'){ /* Lanzallamas: cono de fuego desde el cañón, sin bala. */
  if(P.ammo<=0&&!godMode){if(resOf(P.wi)<=0)playNoAmmo();else reload();return}
  if(!godMode)P.ammo--;P.cd=w.rate;P.fl=.06;P.rec=.3;
  const _mz2=(typeof _muzzleW!=='undefined'&&_muzzleW&&_muzzleW.wi===P.wi&&performance.now()-_muzzleW.t<250)?_muzzleW:null;
  const _ox2=_mz2?_mz2.x:P.x+Math.cos(aim)*14,_oy2=_mz2?_mz2.y:P.y-12+Math.sin(aim)*14;
  for(let i=0;i<18;i++){const a2=aim+rr(-.34,.34),d2=rr(15,150);Pa.push({x:_ox2+Math.cos(a2)*d2*.55,y:_oy2+Math.sin(a2)*d2*.55,vx:Math.cos(a2)*rr(70,170),vy:Math.sin(a2)*rr(70,170)-20,l:rr(.3,.55),c:['#e8742c','#ffd166','#ff9a3a','#c0283a'][i%4],s:rr(4,7),k:'f'})}
  if(typeof animalesMatarEnCono==='function')animalesMatarEnCono(_ox2,_oy2,aim,168,.54); /* el cono destruye al instante a los animales que toca */
  for(const z of Z){if(z.dead)continue;const dx=z.x-_ox2,dy=(z.y-12)-_oy2,d=Math.hypot(dx,dy);if(d>155+ZT[z.t].r)continue;let da=Math.abs(Math.atan2(dy,dx)-aim);if(da>Math.PI)da=2*Math.PI-da;if(da>.42)continue;z.hp-=w.dmg;z.f=.1;z.lastW=P.wi;sGrowlHurt(z.t);dmgNum(z.x,z.y-12,w.dmg,z);blood(z.x,z.y-12,0,0,4);if(z.hp<=0){z.dead=1;z.kb={vx:Math.cos(aim)*60,vy:Math.sin(aim)*60}}else igniteZombie(z,22)}
  for(let s2=1;s2<=5;s2++){const wx2=Math.floor((_ox2+Math.cos(aim)*s2*30)/T),wy2=Math.floor((_oy2+Math.sin(aim)*s2*30)/T);const tt2=M[wy2]&&M[wy2][wx2];if(tt2===90||tt2===92){damageWall(wx2,wy2,3,'fuego',true);if(wallMatAt(wx2,wy2)==='madera'&&Math.random()<.3)igniteWall(wx2,wy2)}}
  playShot(P.wi);shake=Math.max(shake,2);if(!P.ammo&&!godMode)reload();return}
 if(P.ammo<=0&&!godMode){if(P.wi===11){playNoAmmo();toast(resOf(P.wi)>0?'RECARGA CON R':'SIN COHETES')} /* lanzacohetes: un disparo y recarga manual con R, no automática  */else if(resOf(P.wi)<=0)playNoAmmo();else reload();return}
 if(!godMode)P.ammo--;P.cd=w.rate;
 const _mz=(typeof _muzzleW!=='undefined'&&_muzzleW&&_muzzleW.wi===P.wi&&performance.now()-_muzzleW.t<250)?_muzzleW:null;
 const _ox=_mz?_mz.x:P.x+Math.cos(aim)*14,_oy=_mz?_mz.y:P.y-12+Math.sin(aim)*14;
 for(let k=0;k<w.pel;k++){const a=aim+rr(-w.spread,w.spread),c=Math.cos(a),s=Math.sin(a);const off=w.pel===2?(k===0?-2.5:2.5):0;
  Bu.push({x:_ox-s*off,y:_oy+c*off,vx:c*w.spd,vy:s*w.spd,l:.8,dmg:effDmg(P.wi),pierce:w.pierce||0,hit:[],w:P.wi,boom:w.boom||0,ignite:w.ignite||0});}
 P.fl=.06;P.rec=[.45,1,.3,.8][P.wi]||.4;shake=w.pel>1?5:3;playShot(P.wi);if(typeof abejasDisparo==='function')abejasDisparo(P.wi,_ox,_oy);
 Pa.push({x:P.x,y:P.y-12,vx:-Math.sin(aim)*50+rr(-20,20),vy:Math.cos(aim)*50,l:.4,c:'#d9b13b',s:2});Pa.push({x:P.x+Math.cos(aim+1.57)*6,y:P.y-12+Math.sin(aim+1.57)*6,vx:Math.cos(aim+1.57)*60+rr(-20,20),vy:Math.sin(aim+1.57)*60+30,l:.45,c:'#d9b13b',s:1,k:'c'});if(!P.ammo&&!godMode&&P.wi!==11)reload()} /* el lanzacohetes no recarga solo al disparar: espera la R  */