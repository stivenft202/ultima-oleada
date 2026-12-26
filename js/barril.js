/* barril.js — Barril recolector de lluvia y botellas.
   Mi sprite mide 29x37 y vive en un solo tile: guardo (tx,ty) como
   referencia y el tile real del barril es el de abajo (ty+1), donde
   apoya la base. El tile de arriba es cesped libre: no colisiona ni
   dispara la E. La profundidad manda por la base, asi que si estoy
   un tile mas arriba la parte alta del barril me tapa la mitad de
   abajo del cuerpo, y si estoy delante lo tapo yo.
   Recoge 20 litros en 1 hora de tiempo de juego lloviendo en el
   exterior, sin importar la intensidad; bajo techo de base cerrada
   con muros no se llena. */
let placedBarriles=[],barrilMode=false,barrilSlot=-1,barrilLatch=false;
let barrilWinOpen=false,barrilCur=null,barrilFillQty=1,barrilEmptyQty=1,barrilTransfer=null,barrilTrapoLimpio=false,barrilLavando=0,barrilHpWatch=null;
const BARRIL_MAX=20;
function barrilTiles(tx,ty){return[[tx,ty+1]]} /* solo el tile del sprite */
function barrilAt(tx,ty){return placedBarriles.findIndex(b=>b.tx===tx&&b.ty+1===ty)}
function barrilOk(tx,ty){
 if(inCave||gameMode!=='supervivencia')return false;
 const ptx=Math.floor(P.x/T),pty=Math.floor(P.y/T);
 if(Math.hypot(tx-ptx,ty+0.5-pty)>5)return false;
 if(barrilAt(tx,ty+1)>=0)return false;
 return barrilTiles(tx,ty).every(([x,y])=>!(x===ptx&&y===pty)&&bedTileOk(x,y));
}
function barrilSurfaceRain(){
 /* La lluvia que cuenta es la de la superficie: si estoy en una
    cueva o en la habitacion de pruebas, fuera sigue lloviendo y el
    barril se sigue llenando igual. En la habitacion el clima de
    fuera queda apartado en testSavedWeather. */
 if(typeof inTestZone!=='undefined'&&inTestZone&&typeof testSavedWeather!=='undefined'&&testSavedWeather)
  return testSavedWeather.weather==='rain';
 return typeof weather!=='undefined'&&weather==='rain';
}
function barrilSheltered(b){
 /* Techo de base cerrada calculado en el mapa de la superficie y
    alrededor de cada barril, no alrededor de la camara: un barril
    bajo techo lejos de la vista tampoco se llena. Inundo desde el
    barril por donde no haya muro ni puerta; si el aire se agota
    sin salir, esta encerrado. Cacheo unos segundos por barril. */
 const sm=(typeof surfaceState!=='undefined'&&surfaceState)?surfaceState:null;
 const map=sm?sm.M:M, mw=sm?sm.MW:MW, mh=sm?sm.MH:MH;
 const barrier=(x,y)=>{const t=map[y]&&map[y][x];return t===90||t===91||t===92||t===93};
 /* Huella de los muros cercanos: si cierro o abro la base alrededor
    del barril, la cache se invalida en el acto y no sigue llenando. */
 let sig=0;
 for(let dy=-32;dy<=32;dy++)for(let dx=-32;dx<=32;dx++)
  if(barrier(b.tx+dx,b.ty+dy))sig=(sig*31+(dx+40)*131+(dy+40))>>>0;
 const now=(typeof performance!=='undefined'?performance.now():Date.now());
 if(b._shelterT&&now-b._shelterT<4000&&b._shelterSig===sig&&b._shelterSurf===sm)return b._shelter;
 let sheltered=false;
 if(map&&b.tx>=0&&b.ty>=0&&b.tx<mw&&b.ty<mh&&!barrier(b.tx,b.ty)){
  const seen=new Set([b.ty*mw+b.tx]),q=[[b.tx,b.ty]];
  let head=0,escaped=false;
  while(head<q.length){
   if(seen.size>24000){escaped=true;break} /* aire de sobra: exterior */
   const[x,y]=q[head++];
   if(x<=0||y<=0||x>=mw-1||y>=mh-1){escaped=true;break}
   for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){
    const nx=x+dx,ny=y+dy,k=ny*mw+nx;
    if(seen.has(k)||barrier(nx,ny))continue;
    seen.add(k);q.push([nx,ny]);
   }
  }
  sheltered=!escaped;
 }
 b._shelter=sheltered;b._shelterT=now;b._shelterSig=sig;b._shelterSurf=sm;
 return sheltered;
}
function barrilTick(dt){
 /* Si un enemigo me hiere con la ventanita abierta, se cierra en
    ese momento, ambas como una sola. Todo golpe enemigo baja mi
    vida y me deja hu>=0.2; el veneno (hu 0.12) y el hambre no
    cuentan como golpe enemigo. */
 if(barrilWinOpen&&typeof P!=='undefined'&&P){
  if(barrilHpWatch!==null&&P.hp<barrilHpWatch-0.01&&P.hu>=0.18&&!(P._starveFx>0))closeBarrilWin();
  else barrilHpWatch=P.hp;
 }
 /* Llenado por lluvia: 20 litros en 60 minutos de juego, repartidos
    de forma pareja. dt es segundo real y el reloj avanza DAY_RATE
    minutos de juego por segundo real. */
 if(barrilSurfaceRain()){
  const litros=(dt||0)*(typeof DAY_RATE!=='undefined'?DAY_RATE:4/3)/3;
  for(const b of placedBarriles){
   if(b.litros>=BARRIL_MAX)continue;
   if(barrilSheltered(b))continue; /* techo de base cerrada */
   b.litros=Math.min(BARRIL_MAX,(b.litros||0)+litros);
  }
  if(barrilWinOpen)renderBarrilWin();
 }
 if(barrilTransfer)barrilTransferTick(dt||0);
 if(barrilLavando>0){barrilLavando-=dt||0;const bar=document.getElementById('barrilTrapoBar');if(bar)bar.style.width=Math.min(100,(1-barrilLavando/1.2)*100)+'%';if(barrilLavando<=0){barrilLavando=0;if(invAdd('trapo',1)){barrilTrapoLimpio=false}else{barrilTrapoLimpio=true}renderBarrilWin()}}
 if(st!=='play'||gameMode!=='supervivencia'||inCave){barrilMode=false;return}
 if(!barrilMode)return;
 const slot=hotbar[barrilSlot];
 if(!slot||slot.id!=='barrilRecolector'){barrilMode=false;return}
 if(!md){barrilLatch=false;return}
 if(barrilLatch||_mouseOverUI)return;
 barrilLatch=true;placeShootLock=true;
 if(typeof campfireClickPreempt==='function'&&campfireClickPreempt())return;
 const[tx,ty]=buildTileAtMouse();
 if(!barrilOk(tx,ty)){showSign('No puedes colocarlo ahí',P.x,P.y-44);return}
 const _invB=[...inv].reverse().find(x=>x&&x.id==='barrilRecolector');
 placedBarriles.push({tx:tx,ty:ty,litros:_invB?Math.max(0,Math.min(20,+_invB.u||0)):0});
 invRemove('barrilRecolector',1);
 if(invCount('barrilRecolector')<=0)barrilMode=false;
 sPickup();P.useT=.3;P.useKind='pick';
}
function drawBarrilAt(tx,ty,cx,cy,alpha,obj){
 const x=Math.round(tx*T-cx),y=Math.round(ty*T-cy);
 if(x<-70||x>VW+70||y<-90||y>VH+70)return;
 X.save();X.globalAlpha=alpha===undefined?1:alpha;
 X.fillStyle='rgba(0,0,0,.28)';X.beginPath();X.ellipse(x+16,y+61,8,2,0,0,6.3);X.fill();
 if(alpha>=1&&st==='play'&&typeof hoverRing==='function'&&((typeof mx!=='undefined'&&mx>=x&&mx<x+32&&my>=y+25&&my<y+64)||(typeof nearPlayer==='function'&&nearPlayer(tx*T+16,(ty+1)*T+16,1.8*T))))hoverRing(x+16,y+61,10,3);
 const wet=obj&&(obj.litros||0)>10;
 const img=(typeof ITEM_ART!=='undefined')?ITEM_ART[wet?'barrilRecolectorAgua':'barrilRecolector']:null;
 /* Sprite a mitad de tamano que antes (58x74 -> 29x37), apoyado en
    la base de su huella 1x2, que no cambia. */
 if(img&&img.complete&&img.naturalWidth&&!window.__thumbSinArchivo){X.imageSmoothingEnabled=true;X.drawImage(img,x+1,y+19,31,43)} /* un poquito mas alto: detras del barril me tapa un poco mas, la base no se mueve */ /* en mi captura de ranura uso el respaldo por codigo: la imagen de archivo contamina el lienzo en file:// y la foto real no se podia exportar */
 else{ /* respaldo por codigo mientras carga la imagen */
  X.fillStyle='#925f34';X.fillRect(x+10,y+27,12,32);
  X.fillStyle='#5c5f68';X.fillRect(x+9,y+32,14,2);X.fillRect(x+9,y+43,14,2);X.fillRect(x+9,y+54,14,2);
  X.fillStyle='#2c2118';X.beginPath();X.ellipse(x+16,y+27,6,3,0,0,6.3);X.fill();
  if(wet){X.fillStyle='rgba(70,165,220,.85)';X.beginPath();X.ellipse(x+16,y+27,5,2,0,0,6.3);X.fill()}
 }
 /* Un solo boton E, el pegadito encima del sprite, con el dibujo
    compartido drawEButton: es la unica E de todo el juego. */
 if(alpha>=1&&st==='play'&&!barrilWinOpen&&typeof nearPlayer==='function'&&nearPlayer(tx*T+16,(ty+1)*T+16,1.8*T)){
  drawEButton(x+16,y+8);
 }
 X.restore();
}
function tryBarrilInteract(chosen){
 if(inCave||gameMode!=='supervivencia'||barrilWinOpen)return false;
 const b=chosen||placedBarriles[0];
 if(!b)return false;
 openBarrilWin(b);return true;
}
function barrilWinEl(){
 let el=document.getElementById('barrilWin');
 if(el)return el;
 el=document.createElement('div');el.id='barrilWin';
 /* La ventanita del barril y el mini inventario van pegados en un
    solo contenedor: se abren, se cierran y se mueven como una sola. */
 el.style.cssText='position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:40;display:none;gap:10px;align-items:flex-start;color:#4a3421;font-family:Oswald,sans-serif';
 el.innerHTML=
  '<div style="position:relative;width:min(540px,72vw);background:linear-gradient(180deg,#f7ecd2,#efe0bd);border:3px solid #6b4423;border-radius:10px;box-shadow:0 6px 0 rgba(42,29,18,.35);padding:12px 14px">'+
  /* La X de siempre: redonda cafe oscuro en la esquina superior
     derecha saliendo mitad afuera, como en el resto de ventanitas. */
  '<button id="barrilXBtn" aria-label="Cerrar" title="Cerrar">✕</button>'+
  '<div id="barrilDragTitle" title="Arrastra para mover" style="text-align:center;font-family:\'Press Start 2P\',monospace;font-size:13px;color:#6b4423;margin-bottom:10px;cursor:move;user-select:none">BARRIL RECOLECTOR</div>'+
  '<div style="display:flex;gap:14px;align-items:stretch">'+
   '<div style="text-align:center">'+
    '<img id="barrilImg" alt="Barril recolector" style="width:118px;height:150px;object-fit:contain;image-rendering:auto">'+
    '<div id="barrilLitros" style="font-weight:700;font-size:15px"></div>'+
   '</div>'+
   '<div style="display:flex;flex-direction:column;align-items:center;gap:4px">'+
    '<div style="font-size:11px;font-weight:700">20 L</div>'+
    '<div style="width:26px;height:132px;background:#111;border:2px solid #6b4423;border-radius:5px;overflow:hidden;display:flex;flex-direction:column-reverse">'+
     '<div id="barrilBar" style="width:100%;height:0%;background:linear-gradient(0deg,#1e7a3a,#57c46a,#a8e063)"></div>'+
    '</div>'+
    '<div style="font-size:11px;font-weight:700">0 L</div>'+
   '</div>'+
   '<div style="flex:1;display:flex;flex-direction:column;gap:10px;justify-content:center">'+
    '<div style="display:flex;align-items:center;gap:8px">'+
     '<img src="assets/items/botellaVacia.webp" alt="Botella vacía" style="width:34px;height:52px;object-fit:contain">'+
     '<div style="flex:1"><b>Botella vacía</b> <span id="barrilVaciasN"></span>'+
      '<div style="display:flex;align-items:center;gap:5px;margin-top:3px"><button id="barrilFillMinus" class="barril-btn">◀</button><span id="barrilFillQty" style="min-width:52px;text-align:center;font-weight:700"></span><button id="barrilFillPlus" class="barril-btn">▶</button></div>'+
      '<div style="height:8px;background:#2a1d12;border-radius:4px;overflow:hidden;margin-top:4px"><div id="barrilFillBar" style="height:100%;width:0%;background:linear-gradient(90deg,#2f9e57,#a8e063)"></div></div>'+
     '</div>'+
     '<button id="barrilFillBtn" class="barril-btn barril-main">LLENAR BOTELLA</button>'+
    '</div>'+
    '<div style="display:flex;align-items:center;gap:8px">'+
     '<img src="assets/items/botellaAgua.webp" alt="Botella con agua" style="width:34px;height:52px;object-fit:contain">'+
     '<div style="flex:1"><b>Botella con agua</b> <span id="barrilLlenasN"></span>'+
      '<div style="display:flex;align-items:center;gap:5px;margin-top:3px"><button id="barrilEmptyMinus" class="barril-btn">◀</button><span id="barrilEmptyQty" style="min-width:52px;text-align:center;font-weight:700"></span><button id="barrilEmptyPlus" class="barril-btn">▶</button></div>'+
      '<div style="height:8px;background:#2a1d12;border-radius:4px;overflow:hidden;margin-top:4px"><div id="barrilEmptyBar" style="height:100%;width:0%;background:linear-gradient(90deg,#2f9e57,#a8e063)"></div></div>'+
     '</div>'+
     '<button id="barrilEmptyBtn" class="barril-btn barril-main">VACIAR AL BARRIL</button>'+
    '</div>'+
    '<div style="display:flex;align-items:center;gap:8px;border-top:2px dashed #c9a86a;padding-top:8px">'+
     '<img id="barrilTrapoImg" src="assets/items/trapo_sucio.webp" alt="Trapo" style="width:46px;height:46px;object-fit:contain;filter:drop-shadow(0 2px 2px rgba(74,52,33,.35))">'+
     '<div style="flex:1"><b id="barrilTrapoName">Trapo sucio</b> <span id="barrilTrapoN"></span>'+
      '<div style="font-size:12px">Lavar consume 1 litro del barril</div>'+
      '<div style="height:8px;background:#2a1d12;border-radius:4px;overflow:hidden;margin-top:4px"><div id="barrilTrapoBar" style="height:100%;width:0%;background:linear-gradient(90deg,#2f9e57,#a8e063)"></div></div>'+
     '</div>'+
     '<button id="barrilWashBtn" class="barril-btn barril-main">LAVAR TRAPO</button>'+
    '</div>'+
   '</div>'+
  '</div>'+
  '<div style="display:flex;gap:8px;justify-content:center;margin-top:12px">'+
   '<button id="barrilMoveBtn" class="barril-btn barril-main" title="Mover">✥ MOVER</button>'+
   '<button id="barrilDismantleBtn" class="barril-btn barril-main" title="Desmontar con martillo">🔨 DESMONTAR</button>'+
   '<button id="barrilCloseBtn" class="barril-btn barril-main">CERRAR</button>'+
  '</div>'+
  '</div>'+
  /* Mini inventario 3x3: solo trapos y botellas, es la vista filtrada
     de mi inventario para trabajar con el barril sin abrir el grande. */
  '<div style="width:184px;background:linear-gradient(180deg,#f7ecd2,#efe0bd);border:3px solid #6b4423;border-radius:10px;box-shadow:0 6px 0 rgba(42,29,18,.35);padding:10px">'+
   '<div style="display:grid;grid-template-columns:repeat(3,48px);gap:6px;justify-content:center">'+
    [['trapo_sucio','Trapo sucio'],['trapo','Trapo limpio'],['botellaVacia','Botella vacía'],['botellaAgua','Botella con agua']].map(([id,name])=>
     '<div id="barrilMini-'+id+'" title="'+name+'" style="position:relative;width:48px;height:48px;background:#3a2a18;border:2px solid #8a6a3a;border-radius:6px;display:flex;align-items:center;justify-content:center">'+
      '<img src="assets/items/'+id+'.webp" alt="'+name+'" style="width:40px;height:40px;object-fit:contain">'+
      '<span id="barrilMiniN-'+id+'" style="position:absolute;right:2px;bottom:0;color:#ffe9b0;font-weight:700;font-size:13px;text-shadow:1px 1px 0 #000"></span>'+
     '</div>').join('')+
    '<div style="width:48px;height:48px;background:#3a2a18;border:2px solid #8a6a3a;border-radius:6px"></div>'.repeat(5)+
   '</div>'+
  '</div>'+
  '<style>.barril-btn{background:linear-gradient(180deg,#f7ecd2,#e8d3a8);border:2px solid #7a5a34;border-radius:6px;padding:4px 9px;cursor:pointer;font-family:Oswald,sans-serif;font-weight:700;color:#4a3421;transition:background .12s,color .12s,transform .12s}.barril-btn:hover:not(:disabled){background:linear-gradient(180deg,#3a2410,#1a0d05);color:#fff3d0;border-color:#ffd166;transform:translateY(-1px)}.barril-btn:active:not(:disabled){filter:brightness(.85);transform:translateY(1px)}.barril-btn:disabled{opacity:.45;cursor:default}.barril-main{font-size:12px;white-space:nowrap}#barrilXBtn{position:absolute;top:-14px;right:-14px;width:28px;height:28px;border-radius:50%;background:#1a0d05;border:2px solid #b8862b;color:#fff3d0;font-weight:700;cursor:pointer;z-index:30;display:inline-flex;align-items:center;justify-content:center;padding:0;transition:filter .12s,transform .12s}#barrilXBtn:hover{filter:brightness(1.35);transform:translateY(-1px)}#barrilXBtn:active{filter:brightness(.85);transform:translateY(1px)}</style>';
 document.getElementById('wrap').appendChild(el);
 const $id=id=>document.getElementById(id);
 $id('barrilCloseBtn').onclick=e=>{e.stopPropagation();closeBarrilWin()};
 $id('barrilXBtn').onclick=e=>{e.stopPropagation();closeBarrilWin()};
 $id('barrilFillMinus').onclick=e=>{e.stopPropagation();barrilFillQty=Math.max(1,barrilFillQty-1);renderBarrilWin()};
 $id('barrilFillPlus').onclick=e=>{e.stopPropagation();barrilFillQty=Math.min(barrilMaxFill(),barrilFillQty+1);renderBarrilWin()};
 $id('barrilEmptyMinus').onclick=e=>{e.stopPropagation();barrilEmptyQty=Math.max(1,barrilEmptyQty-1);renderBarrilWin()};
 $id('barrilEmptyPlus').onclick=e=>{e.stopPropagation();barrilEmptyQty=Math.min(barrilMaxEmpty(),barrilEmptyQty+1);renderBarrilWin()};
 $id('barrilFillBtn').onclick=e=>{e.stopPropagation();barrilStartTransfer('fill')};
 $id('barrilEmptyBtn').onclick=e=>{e.stopPropagation();barrilStartTransfer('empty')};
 $id('barrilWashBtn').onclick=e=>{e.stopPropagation();barrilWashTrapo()};
 $id('barrilMoveBtn').onclick=e=>{e.stopPropagation();barrilStartMove()};
 $id('barrilDismantleBtn').onclick=e=>{e.stopPropagation();barrilDismantle()};
 el.addEventListener('mousedown',e=>e.stopPropagation());
 /* Muevo ambas ventanitas juntas agarrando cualquiera de los titulos. */
 for(const tid of['barrilDragTitle']){
  $id(tid).addEventListener('mousedown',e=>{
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
 }
 /* Si el trapo limpio no cupo en el inventario queda en el mini
    inventario; un clic en su ranura lo pasa cuando haya hueco. */
 $id('barrilMini-trapo').style.cursor='pointer';
 $id('barrilMini-trapo').onclick=e=>{e.stopPropagation();if(barrilTrapoLimpio&&invAdd('trapo',1)){barrilTrapoLimpio=false;sPickup();renderBarrilWin()}};
 return el;
}
function barrilMaxFill(){
 if(!barrilCur)return 1;
 return Math.max(1,Math.min(invCount('botellaVacia'),Math.floor(barrilCur.litros||0)));
}
function barrilMaxEmpty(){
 if(!barrilCur)return 1;
 return Math.max(1,Math.min(invCount('botellaAgua'),Math.floor(BARRIL_MAX-(barrilCur.litros||0))));
}
function openBarrilWin(b){
 barrilCur=b;barrilWinOpen=true;barrilFillQty=1;barrilEmptyQty=1;barrilTransfer=null;barrilLavando=0;barrilHpWatch=(typeof P!=='undefined'&&P)?P.hp:null;
 if(typeof hideGameTooltips==='function')hideGameTooltips();
 barrilWinEl().style.display='flex';
 renderBarrilWin();sPickup();
}
function closeBarrilWin(){
 /* Si cierro a mitad del lavado (p. ej. me hieren), el trapo ya
    salio de mi inventario: termino el lavado al instante y queda
    limpio, nunca se pierde. La transferencia de botellas va de a
    1 litro convertido, asi que lo no convertido queda como estaba. */
 if(barrilLavando>0){barrilLavando=0;if(!invAdd('trapo',1))barrilTrapoLimpio=true}
 if(barrilTrapoLimpio&&invAdd('trapo',1))barrilTrapoLimpio=false; /* si no cabe queda en el mini inventario, nunca se pierde */
 barrilWinOpen=false;barrilCur=null;barrilTransfer=null;barrilLavando=0;barrilHpWatch=null;
 const el=document.getElementById('barrilWin');if(el)el.style.display='none';
}
function renderBarrilWin(){
 if(!barrilWinOpen||!barrilCur)return;
 const el=barrilWinEl(),$id=id=>document.getElementById(id);
 const litros=Math.max(0,Math.min(BARRIL_MAX,barrilCur.litros||0));
 $id('barrilImg').src='assets/items/'+(litros>10?'barrilRecolectorAgua':'barrilRecolector')+'.webp';
 $id('barrilLitros').textContent=(Math.round(litros*10)/10)+' / 20 litros';
 $id('barrilBar').style.height=(litros/BARRIL_MAX*100)+'%';
 const vacias=invCount('botellaVacia'),llenas=invCount('botellaAgua');
 barrilFillQty=Math.max(1,Math.min(barrilFillQty,barrilMaxFill()));
 barrilEmptyQty=Math.max(1,Math.min(barrilEmptyQty,barrilMaxEmpty()));
 $id('barrilVaciasN').textContent='x'+vacias;
 for(const mid of['trapo_sucio','trapo','botellaVacia','botellaAgua']){const mn=$id('barrilMiniN-'+mid);if(mn)mn.textContent='x'+(invCount(mid)+(mid==='trapo'&&barrilTrapoLimpio?1:0))}
 $id('barrilLlenasN').textContent='x'+llenas;
 $id('barrilFillQty').textContent=barrilFillQty+' litro'+(barrilFillQty>1?'s':'');
 $id('barrilEmptyQty').textContent=barrilEmptyQty+' litro'+(barrilEmptyQty>1?'s':'');
 const busy=!!barrilTransfer;
 $id('barrilFillBtn').disabled=busy||vacias<1||litros<1;
 $id('barrilEmptyBtn').disabled=busy||llenas<1||litros>19;
 $id('barrilFillMinus').disabled=busy;$id('barrilFillPlus').disabled=busy;
 $id('barrilEmptyMinus').disabled=busy;$id('barrilEmptyPlus').disabled=busy;
 $id('barrilMoveBtn').disabled=busy;
 $id('barrilDismantleBtn').disabled=busy||litros>0;
 $id('barrilDismantleBtn').textContent=litros>0?'🔨 DESMONTAR (VACÍALO ANTES)':'🔨 DESMONTAR';
 if(!busy){$id('barrilFillBar').style.width='0%';$id('barrilEmptyBar').style.width='0%'}
 const sucios=invCount('trapo_sucio');
 $id('barrilTrapoImg').src='assets/items/'+(barrilTrapoLimpio?'trapo':'trapo_sucio')+'.webp';
 $id('barrilTrapoName').textContent=barrilTrapoLimpio?'Trapo limpio':'Trapo sucio';
 $id('barrilTrapoN').textContent=barrilTrapoLimpio?'en el mini inventario':('x'+sucios);
 const washBtn=$id('barrilWashBtn');
 /* Sin boton de pasar al inventario: el trapo limpio queda en el
    mini inventario y de ahi en mi inventario normal. */
 if(barrilLavando>0){washBtn.textContent='LAVANDO…';washBtn.disabled=true}
 else{washBtn.textContent='LAVAR TRAPO';washBtn.disabled=busy||sucios<1||litros<1}
 if(barrilLavando<=0)$id('barrilTrapoBar').style.width=barrilTrapoLimpio?'100%':'0%';
}
function barrilStartTransfer(kind){
 if(!barrilCur||barrilTransfer)return;
 const qty=kind==='fill'?barrilFillQty:barrilEmptyQty;
 if(kind==='fill'&&(invCount('botellaVacia')<qty||(barrilCur.litros||0)<qty)){sErr();return}
 if(kind==='empty'&&(invCount('botellaAgua')<qty||(barrilCur.litros||0)+qty>BARRIL_MAX)){sErr();return}
 /* Una sola botella al mismo tiempo, de a 1 litro: la barrita
    pequena se llena con cada litro y la grande se actualiza. */
 barrilTransfer={kind:kind,left:qty,total:qty,t:0};
 renderBarrilWin();
}
function barrilTransferTick(dt){
 const tr=barrilTransfer;if(!tr||!barrilCur){barrilTransfer=null;return}
 tr.t+=dt;
 const bar=document.getElementById(tr.kind==='fill'?'barrilFillBar':'barrilEmptyBar');
 if(bar)bar.style.width=Math.min(100,((tr.total-tr.left)+Math.min(1,tr.t/0.6))/tr.total*100)+'%';
 if(tr.t<0.6)return;
 tr.t=0;tr.left--;
 if(tr.kind==='fill'){
  barrilCur.litros=Math.max(0,(barrilCur.litros||0)-1);
  invRemove('botellaVacia',1);invAdd('botellaAgua',1);
 }else{
  barrilCur.litros=Math.min(BARRIL_MAX,(barrilCur.litros||0)+1);
  invRemove('botellaAgua',1);invAdd('botellaVacia',1);
 }
 sPickup();
 if(tr.left<=0){barrilTransfer=null;barrilFillQty=1;barrilEmptyQty=1}
 renderBarrilWin();
}
function barrilWashTrapo(){
 if(!barrilCur||barrilTransfer||barrilLavando>0)return;
 /* Solo con 1 litro o mas, y lavar consume ese litro: es de a un
    trapo por litro en mi barril recolector. */
 if(invCount('trapo_sucio')<1||(barrilCur.litros||0)<1){sErr();return}
 invRemove('trapo_sucio',1);
 barrilCur.litros=Math.max(0,(barrilCur.litros||0)-1);
 barrilLavando=1.2;
 if(typeof playAU==='function')playAU('limpiarSangre');
 renderBarrilWin();
}
function barrilStartMove(){
 if(!barrilCur)return;
 const i=placedBarriles.indexOf(barrilCur);if(i<0)return;
 const obj=placedBarriles.splice(i,1)[0];
 closeBarrilWin();
 moveObj={kind:'barril',obj:obj};moveLatch=true;constructLatch=true;sPickup();
}
function barrilDismantle(){
 if(!barrilCur)return;
 if(!(invHas('martilloPiedra')||invHas('martillo'))){sErr();showSign('Necesitas un martillo para desmontar',P.x,P.y-44);return} /* sin martillo no desmonto mi barril */
 if((barrilCur.litros||0)>0){sErr();showSign('Solo puedes desmontarlo vacío',P.x,P.y-44);return}
 if(!invCanAdd('barrilRecolector')){sErr();showSign('INVENTARIO LLENO, DEBES DESCARTAR ALGO',P.x,P.y-44);return}
 const i=placedBarriles.indexOf(barrilCur);if(i<0)return;
 placedBarriles.splice(i,1);invAdd('barrilRecolector',1);const _nb=inv.find(x=>x&&x.id==='barrilRecolector'&&x.u===undefined);if(_nb)_nb.u=0;
 closeBarrilWin();sPickup();
}
try{
 document.addEventListener('keydown',e=>{
  if(!barrilWinOpen)return;
  if(e.code==='Escape'||e.code===(typeof BIND!=='undefined'?BIND.action:'KeyE')){
   e.preventDefault();e.stopPropagation();closeBarrilWin();return;
  }
  /* Con mi ventanita abierta no abro ninguna otra: ni inventario
     con I, ni personaje/fabricacion, ni mapa, ni pausa, ni DIOS. */
  const bloqueadas=['KeyK','KeyL','Enter'];
  if(typeof BIND!=='undefined')bloqueadas.push(BIND.inventory,BIND.map,BIND.pause,BIND.god,BIND.clock);
  if(bloqueadas.includes(e.code)){e.preventDefault();e.stopPropagation()}
 },true);
 /* Tampoco con clic en los botones del HUD de fuera de mi ventanita. */
 const _bloqueaClic=e=>{
  if(!barrilWinOpen)return;
  const t=e.target;
  if(t&&t.closest&&t.closest('#barrilWin'))return;
  if(t&&t.closest&&t.closest('button,#mapBtn,#gearBtn,#constructBtn,#godBar,#hotbar')){
   e.preventDefault();e.stopPropagation();
  }
 };
 document.addEventListener('mousedown',_bloqueaClic,true);
 document.addEventListener('click',_bloqueaClic,true);
}catch(e){}
