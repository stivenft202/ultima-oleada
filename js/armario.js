/* armario.js — Mi armario para cambiarme de ropa.
   Ocupa 1 tile de ancho por 2 de alto: guardo (tx,ty) como el
   tile de arriba y la base es ty+1. Mi sprite empieza 8 px bajo
   el tile de arriba, asi que si los dos tiles bloquearan enteros
   apenas me taparia las canillas al pararme detras. Por eso el
   tile de arriba solo es solido desde los 14 px, como el frente
   de un muro: camino detras, la parte alta me tapa la mitad de
   abajo del cuerpo y nunca lo atravieso, porque el tile de abajo
   si es solido entero. La profundidad manda por la base y
   delante lo tapo yo. Solo en supervivencia, se fabrica en la
   mesa de trabajo con 8 tablones. Al abrirlo suena el mismo
   sonido de abrir un cofre y se ve el cajon de arriba abierto
   con la ropa; la ventana es la del creador pero solo deja
   tocar la ropa: camisa, prenda inferior, zapatos y sus
   colores. Rostro, ojos, cabello, color de pelo, piel y sexo
   quedan bloqueados y no hay campo de nombre. Solo cambia mi
   apariencia: no guarda prendas dentro ni gasta nada. */
let placedArmarios=[],armarioMode=false,armarioSlot=-1,armarioLatch=false;
let armarioWinOpen=false,armarioCur=null,armarioDraft=null,armarioHpWatch=null,armarioAnim=0;
function armarioTiles(tx,ty){return[[tx,ty],[tx,ty+1]]}
function armarioAt(tx,ty){return placedArmarios.findIndex(a=>a.tx===tx&&(a.ty===ty||a.ty+1===ty))}
/* Solidez por pixel para caminar: mi huella sigue siendo 1x2 al
   colocar, pero detras del tile de arriba puedo esconderme hasta
   que la parte alta me tapa media cuerpo. Desde los 14 px de ese
   tile ya choco, y el tile de abajo bloquea entero, asi que de
   frente, de lado bajo o empujando nunca paso al otro lado. */
function armarioSolidAt(x,y){
 const tx=Math.floor(x/T),ty=Math.floor(y/T);
 const i=armarioAt(tx,ty);if(i<0)return false;
 const a=placedArmarios[i];
 return ty===a.ty+1||(y-a.ty*T)>=14;
}
function armarioOk(tx,ty){
 if(inCave||gameMode!=='supervivencia')return false;
 const ptx=Math.floor(P.x/T),pty=Math.floor(P.y/T);
 if(Math.hypot(tx-ptx,ty+0.5-pty)>5)return false;
 if(armarioAt(tx,ty)>=0||armarioAt(tx,ty+1)>=0)return false;
 /* Justo debajo de un muro: mi tile de arriba puede coincidir
    con el tile del muro (90, cualquier material) y mi sprite
    queda pegado a su frente; el tile de abajo si exige suelo
    libre. Sin esto me quedaba un tile separado del muro. */
 const _arribaOk=(M[ty]&&M[ty][tx]===90)||bedTileOk(tx,ty);
 return _arribaOk&&!(tx===ptx&&ty+1===pty)&&bedTileOk(tx,ty+1);
}
function armarioTick(dt){
 /* Si un enemigo me hiere con la ventana abierta, se cierra en
    ese momento sin aplicar el borrador. Mismo criterio que el
    barril: golpe enemigo baja mi vida y me deja hu>=0.2; el
    veneno y el hambre no cuentan. */
 if(armarioWinOpen&&typeof P!=='undefined'&&P){
  if(armarioHpWatch!==null&&P.hp<armarioHpWatch-0.01&&P.hu>=0.18&&!(P._starveFx>0))closeArmarioWin();
  else armarioHpWatch=P.hp;
 }
 if(st!=='play'||gameMode!=='supervivencia'||inCave){armarioMode=false;return}
 if(!armarioMode)return;
 const slot=hotbar[armarioSlot];
 if(!slot||slot.id!=='armario'){armarioMode=false;return}
 if(!md){armarioLatch=false;return}
 if(armarioLatch||_mouseOverUI)return;
 armarioLatch=true;placeShootLock=true;
 if(typeof campfireClickPreempt==='function'&&campfireClickPreempt())return;
 const[tx,ty]=buildTileAtMouse();
 if(!armarioOk(tx,ty)){showSign('No puedes colocarlo ahí',P.x,P.y-44);return}
 placedArmarios.push({tx:tx,ty:ty});
 invRemove('armario',1);
 if(invCount('armario')<=0)armarioMode=false;
 sPickup();P.useT=.3;P.useKind='pick';
}
function drawArmarioAt(tx,ty,cx,cy,alpha,obj){
 const x=Math.round(tx*T-cx),y=Math.round(ty*T-cy);
 if(x<-70||x>VW+70||y<-90||y>VH+90)return;
 X.save();X.globalAlpha=alpha===undefined?1:alpha;
 X.fillStyle='rgba(0,0,0,.28)';X.beginPath();X.ellipse(x+16,y+62,13,3,0,0,6.3);X.fill();
 if(alpha>=1&&st==='play'&&typeof hoverRing==='function'&&((typeof mx!=='undefined'&&mx>=x&&mx<x+32&&my>=y&&my<y+64)||(typeof nearPlayer==='function'&&nearPlayer(tx*T+16,(ty+1)*T+16,1.8*T))))hoverRing(x+16,y+62,14,4);
 /* Cerrado en el mundo; con mi ventana abierta se ve el cajon
    de arriba abierto con la ropa, sin tocar las capas. */
 const abierto=armarioWinOpen&&obj&&armarioCur===obj;
 const img=(typeof ITEM_ART!=='undefined')?ITEM_ART[abierto?'armarioAbierto':'armario']:null;
 if(img&&img.complete&&img.naturalWidth&&!window.__thumbSinArchivo){X.imageSmoothingEnabled=true;X.drawImage(img,x-1,y+8,34,56)} /* idem barril: sin imagen de archivo en mi captura de ranura */
 else{ /* respaldo por codigo mientras carga la imagen */
  X.fillStyle='#c99a5e';X.fillRect(x+1,y+10,30,52);
  X.fillStyle='#a87c44';X.fillRect(x+1,y+10,30,9);
  X.strokeStyle='#7a5a34';X.lineWidth=2;
  for(let i=0;i<3;i++)X.strokeRect(x+4,y+21+i*14,24,12);
  X.fillStyle='#8a5f30';
  for(let i=0;i<3;i++)X.fillRect(x+13,y+25+i*14,6,3);
  if(abierto){X.fillStyle='#c02818';X.fillRect(x+6,y+19,6,5);X.fillStyle='#2a5a9a';X.fillRect(x+13,y+19,6,5);X.fillStyle='#3a8a3a';X.fillRect(x+20,y+19,6,5)}
 }
 /* Un solo boton E, el pegadito encima del sprite, con el dibujo
    compartido drawEButton: es la unica E de todo el juego. */
 if(alpha>=1&&st==='play'&&!armarioWinOpen&&typeof nearPlayer==='function'&&nearPlayer(tx*T+16,(ty+1)*T+16,1.8*T)){
  drawEButton(x+16,y+2);
 }
 X.restore();
}
function tryArmarioInteract(chosen){
 if(inCave||gameMode!=='supervivencia'||armarioWinOpen)return false;
 const a=chosen||placedArmarios[0];
 if(!a)return false;
 openArmarioWin(a);return true;
}
function armarioWinEl(){
 let el=document.getElementById('armarioWin');
 if(el)return el;
 el=document.createElement('div');el.id='armarioWin';
 el.style.cssText='position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:40;display:none;color:#4a3421;font-family:Oswald,sans-serif';
 el.innerHTML=
  '<div style="position:relative;width:min(560px,92vw);background:linear-gradient(180deg,#f7ecd2,#efe0bd);border:3px solid #6b4423;border-radius:10px;box-shadow:0 6px 0 rgba(42,29,18,.35);padding:12px 14px">'+
  /* La X de siempre: redonda cafe oscuro en la esquina superior
     derecha saliendo mitad afuera, como en el resto de ventanitas. */
  '<button id="armarioXBtn" aria-label="Cerrar" title="Cerrar">✕</button>'+
  '<div id="armarioDragTitle" title="Arrastra para mover" style="text-align:center;font-family:\'Press Start 2P\',monospace;font-size:13px;color:#6b4423;margin-bottom:10px;cursor:move;user-select:none">ARMARIO</div>'+
  '<div style="display:flex;gap:14px;align-items:stretch">'+
   '<div style="display:flex;align-items:center;justify-content:center">'+
    '<canvas id="armarioFigure" width="112" height="150" style="width:112px;height:150px;align-self:center;background:#f7ecd2;border:2px solid #8a6a3a;border-radius:8px"></canvas>'+
   '</div>'+
   '<div id="armarioRows" style="flex:1;display:flex;flex-direction:column;gap:8px"></div>'+
  '</div>'+
  '<div style="display:flex;gap:8px;justify-content:space-between;margin-top:12px">'+
   '<span></span>'+
   '<span style="display:flex;gap:8px">'+
    '<button id="armarioCancelBtn" class="armario-btn">Cancelar</button>'+
    '<button id="armarioConfirmBtn" class="armario-btn armario-main">Cambiarse de ropa</button>'+
   '</span>'+
  '</div>'+
  '</div>'+
  '<style>.armario-btn{background:linear-gradient(180deg,#f7ecd2,#e8d3a8);border:2px solid #7a5a34;border-radius:6px;padding:5px 11px;cursor:pointer;font-family:Oswald,sans-serif;font-weight:700;color:#4a3421;transition:background .12s,color .12s,transform .12s}.armario-btn:hover:not(:disabled){background:linear-gradient(180deg,#3a2410,#1a0d05);color:#fff3d0;border-color:#ffd166;transform:translateY(-1px)}.armario-btn:active:not(:disabled){filter:brightness(.85);transform:translateY(1px)}.armario-btn:disabled{opacity:.45;cursor:default}.armario-main{background:linear-gradient(180deg,#ffd166,#e8a83a)}#armarioXBtn{position:absolute;top:-14px;right:-14px;width:28px;height:28px;border-radius:50%;background:#1a0d05;border:2px solid #b8862b;color:#fff3d0;font-weight:700;cursor:pointer;z-index:30;display:inline-flex;align-items:center;justify-content:center;padding:0;transition:filter .12s,transform .12s}#armarioXBtn:hover{filter:brightness(1.35);transform:translateY(-1px)}#armarioXBtn:active{filter:brightness(.85);transform:translateY(1px)}#armarioRows .cc-row{display:flex;align-items:center;gap:8px}#armarioRows .cc-label{width:104px;font-weight:700;font-size:13px}#armarioRows .cc-ctrl{display:flex;align-items:center;gap:5px;flex-wrap:wrap}#armarioRows .cc-arrow{background:linear-gradient(180deg,#f7ecd2,#e8d3a8);border:2px solid #7a5a34;border-radius:6px;padding:2px 8px;cursor:pointer;color:#4a3421;font-weight:700}#armarioRows .cc-arrow:hover{background:#3a2410;color:#fff3d0}#armarioRows .cc-value{min-width:74px;text-align:center;font-weight:700}#armarioRows .cc-swatch{width:22px;height:22px;border-radius:5px;border:2px solid #7a5a34;cursor:pointer;padding:0}#armarioRows .cc-swatch.sel{border-color:#ffd166;box-shadow:0 0 0 2px #6b4423}</style>';
 document.getElementById('wrap').appendChild(el);
 const $id=id=>document.getElementById(id);
 $id('armarioXBtn').onclick=e=>{e.stopPropagation();closeArmarioWin()};
 $id('armarioCancelBtn').onclick=e=>{e.stopPropagation();closeArmarioWin()};
 $id('armarioConfirmBtn').onclick=e=>{e.stopPropagation();armarioConfirm()};
 el.addEventListener('mousedown',e=>e.stopPropagation());
 $id('armarioDragTitle').addEventListener('mousedown',e=>{
  e.preventDefault();e.stopPropagation();
  const wrap=document.getElementById('wrap'),wr=wrap.getBoundingClientRect(),r=el.getBoundingClientRect();
  const dx=e.clientX-r.left,dy=e.clientY-r.top;
  el.style.transform='none';el.style.left=(r.left-wr.left)+'px';el.style.top=(r.top-wr.top)+'px';
  const mv=ev=>{
   const x=Math.max(0,Math.min(wr.width-r.width,ev.clientX-wr.left-dx));
   const y=Math.max(0,Math.min(wr.height-r.height,ev.clientY-wr.top-dy));
   el.style.left=x+'px';el.style.top=y+'px';
  };
  const up=()=>{document.removeEventListener('mousemove',mv);document.removeEventListener('mouseup',up)};
  document.addEventListener('mousemove',mv);document.addEventListener('mouseup',up);
 });
 return el;
}
/* Mis filas propias: el creador nuevo cambio sus funciones y el
   armario se quedo llamando ccRow/ccArrows/ccSwatches, que ya no
   existen; por eso mi ventana abria sin controles de ropa. */
function armarioRow(label,fill){
 const row=document.createElement('div');row.className='cc-row';
 const lab=document.createElement('div');lab.className='cc-label';lab.textContent=label;
 const ctrl=document.createElement('div');ctrl.className='cc-ctrl';
 row.appendChild(lab);row.appendChild(ctrl);fill(ctrl);return row;
}
function armarioArrows(ctrl,value,prev,next){
 const mk=(txt,fn,aria)=>{const b=document.createElement('button');b.type='button';b.className='cc-arrow';b.textContent=txt;b.setAttribute('aria-label',aria);b.onclick=e=>{e.stopPropagation();fn()};ctrl.appendChild(b);return b};
 mk('<',prev,'Anterior');
 const v=document.createElement('span');v.className='cc-value';v.textContent=value;ctrl.appendChild(v);
 mk('>',next,'Siguiente');
}
function armarioSwatches(ctrl,colors,current,pick){
 colors.forEach(c=>{
  const b=document.createElement('button');b.type='button';
  b.className='cc-swatch'+(c===current?' sel':'');
  b.style.background=c;b.title=c;b.setAttribute('aria-label','Color '+c);
  b.onclick=e=>{e.stopPropagation();pick(c)};ctrl.appendChild(b);
 });
}
function renderArmarioRows(){
 const box=document.getElementById('armarioRows');if(!box||!armarioDraft)return;
 box.innerHTML='';
 const d=armarioDraft;
 /* Solo la ropa del catalogo nuevo: camisa, prenda inferior
    segun mi sexo, zapatos y los colores de cada prenda. */
 let si=Math.max(0,NUEVO.camisa.findIndex(s=>s.id===d.shirtStyle));
 box.appendChild(armarioRow('Camisa',b=>armarioArrows(b,NUEVO.camisa[si].n,()=>{si=(si+NUEVO.camisa.length-1)%NUEVO.camisa.length;d.shirtStyle=NUEVO.camisa[si].id;renderArmarioRows()},()=>{si=(si+1)%NUEVO.camisa.length;d.shirtStyle=NUEVO.camisa[si].id;renderArmarioRows()})));
 box.appendChild(armarioRow('Color camisa',b=>armarioSwatches(b,NUEVO.colorCamisa,d.shirt,c=>{d.shirt=c;renderArmarioRows()})));
 const bs=NUEVO.prenda[d.sex];let bi=Math.max(0,bs.findIndex(x=>x.id===(d.bottomStyle||0)));
 box.appendChild(armarioRow('Prenda inferior',b=>armarioArrows(b,bs[bi].n,()=>{bi=(bi+bs.length-1)%bs.length;d.bottomStyle=bs[bi].id;renderArmarioRows()},()=>{bi=(bi+1)%bs.length;d.bottomStyle=bs[bi].id;renderArmarioRows()})));
 box.appendChild(armarioRow('Color prenda',b=>armarioSwatches(b,NUEVO.colorPrenda,d.pants,c=>{d.pants=c;renderArmarioRows()})));
 box.appendChild(armarioRow('Zapatos',b=>armarioSwatches(b,NUEVO.zapatos,d.shoes||'#4a2f16',c=>{d.shoes=c;renderArmarioRows()})));
}
function drawArmarioPreviews(t){
 if(!armarioWinOpen||!armarioDraft)return;
 const d=armarioDraft;
 const cv=document.getElementById('armarioFigure');
 if(cv){const c=cv.getContext('2d');c.imageSmoothingEnabled=false;c.clearRect(0,0,112,150);c.fillStyle='#f7ecd2';c.fillRect(0,0,112,150);PersonajePortero.dibujar(c,56,138,4,{ph:t*7,dir:2},{...d,gun:0,prev:1,hit:false,pl:1,idle:0,t})}
}
function openArmarioWin(a){
 armarioCur=a;armarioWinOpen=true;
 /* Borrador aparte: hasta confirmar no toco mi personaje, asi
    Cancelar y la X no aplican ningun cambio. */
 armarioDraft={...myChar};
 /* Solo ropa de mi sexo: si traia una prenda del otro sexo
    guardada de antes, la cambio por la primera de mi catalogo. */
 armarioDraft.sex=armarioDraft.sex==='F'?'F':'M';
 if(!NUEVO.prenda[armarioDraft.sex].some(b=>b.id===armarioDraft.bottomStyle))armarioDraft.bottomStyle=NUEVO.prenda[armarioDraft.sex][0].id;
 armarioHpWatch=(typeof P!=='undefined'&&P)?P.hp:null;
 if(typeof hideGameTooltips==='function')hideGameTooltips();
 armarioWinEl().style.display='block';
 renderArmarioRows();
 cancelAnimationFrame(armarioAnim);
 const tick=(t)=>{if(!armarioWinOpen)return;drawArmarioPreviews(t/1000);armarioAnim=requestAnimationFrame(tick)};
 armarioAnim=requestAnimationFrame(tick);
 if(typeof playAU==='function')playAU('cofreAbrir'); /* el mismo sonido de abrir un cofre */
}
function closeArmarioWin(){
 armarioWinOpen=false;armarioCur=null;armarioDraft=null;armarioHpWatch=null;
 cancelAnimationFrame(armarioAnim);
 const el=document.getElementById('armarioWin');if(el)el.style.display='none';
}
function armarioConfirm(){
 if(!armarioDraft)return;
 /* Solo la ropa pasa a mi personaje; lo bloqueado ni se toca. */
 const d=armarioDraft;
 myChar.shirtStyle=d.shirtStyle;myChar.shirt=d.shirt;
 myChar.bottomStyle=NUEVO.prenda[myChar.sex==='F'?'F':'M'].some(b=>b.id===d.bottomStyle)?d.bottomStyle:NUEVO.prenda[myChar.sex==='F'?'F':'M'][0].id;myChar.pants=d.pants;
 myChar.shoes=d.shoes;
 if(typeof saveChar==='function')saveChar();
 if(typeof renderCharSel==='function')renderCharSel();
 closeArmarioWin();sClick();
}
try{
 document.addEventListener('keydown',e=>{
  if(!armarioWinOpen)return;
  if(e.code==='Escape'){
   e.preventDefault();e.stopPropagation();closeArmarioWin();return;
  }
  /* Con mi ventana abierta no abro ninguna otra: ni inventario
     con I, ni personaje/fabricacion, ni mapa, ni pausa, ni DIOS. */
  const bloqueadas=['KeyK','KeyL','Enter'];
  if(typeof BIND!=='undefined')bloqueadas.push(BIND.inventory,BIND.map,BIND.pause,BIND.god,BIND.clock);
  if(bloqueadas.includes(e.code)){e.preventDefault();e.stopPropagation()}
 },true);
 /* Tampoco con clic en los botones del HUD de fuera de mi ventana. */
 const _bloqueaClicArmario=e=>{
  if(!armarioWinOpen)return;
  const t=e.target;
  if(t&&t.closest&&t.closest('#armarioWin'))return;
  if(t&&t.closest&&t.closest('button,#mapBtn,#gearBtn,#constructBtn,#godBar,#hotbar')){
   e.preventDefault();e.stopPropagation();
  }
 };
 document.addEventListener('mousedown',_bloqueaClicArmario,true);
 document.addEventListener('click',_bloqueaClicArmario,true);
}catch(e){}
