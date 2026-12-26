/* ingredientes.js — Fuentes reales de ingredientes de cocina:
   hongos de pantano/jungla, arbustos de bayas, cajas de comida y de
   pescados, cangrejos vivos y muertos, panales y nidos en árboles,
   fruto al sacudir el cactus y veneno de un hongo. Cargar tras
   cocina.js y antes de game.js: los hongos nuevos entran en
   COCINA_IDS y así llegan a inventario y DIOS sin tocar esas listas. */
const HONGO_TIPOS=['hongo','hongoTronco','hongoAzul','hongoCoral','hongoVelo'];
Object.assign(COCINA_ITEMS,{
 hongoTronco:{n:'HONGO DE TRONCO',d:'Se puede comer crudo · Hambre +4',raw:4},
 hongoAzul:{n:'HONGO AZUL DE SOMBRA',d:'Se puede comer crudo · Hambre +5',raw:5},
 hongoCoral:{n:'HONGO CORAL',d:'Se puede comer crudo · Hambre +6',raw:6},
 hongoVelo:{n:'HONGO DE VELO GRIS',d:'Se puede comer crudo.',raw:0,poison:true}});
COCINA_ITEMS.hongo={n:'HONGO SILVESTRE',d:'Se puede comer crudo o para cocinar · Hambre +3',raw:3};
for(const _id of HONGO_TIPOS.slice(1)){if(!COCINA_IDS.includes(_id))COCINA_IDS.push(_id);if(!COCINA_FOOD_IDS.includes(_id))COCINA_FOOD_IDS.push(_id)}
/* Descripciones al día con la fuente real de cada ingrediente. */
COCINA_ITEMS.baya.d='Deliciosa fruta del bosque. Hambre +6';
COCINA_ITEMS.lechuga.d='Ingrediente. Hambre +6 cruda';
COCINA_ITEMS.tomate.d='Ingrediente. Hambre +7 crudo';
COCINA_ITEMS.zanahoria.d='Ingrediente. Hambre +8 cruda';
COCINA_ITEMS.pescadoDulce.d='Se puede cocinar.';
COCINA_ITEMS.pescadoMar.d='Se puede cocinar.';
COCINA_ITEMS.cangrejo.d='Ingrediente para cocinar.';
COCINA_ITEMS.frutoCactus.d='Hambre +7';
COCINA_ITEMS.huevo.d='Ingrediente para cocinar.';
COCINA_ITEMS.miel.d='Ingrediente para cocinar.';
/* Iconos de los hongos nuevos: variantes de color y forma del icono
   del silvestre, generadas al cargar y guardadas como imagen propia
   para que la miniatura al guardar no se contamine. */
(function(){const filtros={hongoTronco:'sepia(.7) saturate(1.4) hue-rotate(-18deg) brightness(.82)',hongoAzul:'hue-rotate(185deg) saturate(1.5) brightness(1.05)',hongoCoral:'hue-rotate(-32deg) saturate(2.1) brightness(1.12)',hongoVelo:'saturate(.35) hue-rotate(38deg) brightness(.92)'};
 const hacer=()=>{const base=COCINA_IMG.hongo;if(!base||!base.complete||!base.naturalWidth)return false;
  for(const id in filtros){if(COCINA_IMG[id])continue;const cv=document.createElement('canvas');cv.width=base.naturalWidth;cv.height=base.naturalHeight;const c=cv.getContext('2d');c.filter=filtros[id];c.drawImage(base,0,0);const im=new Image();im.src=cv.toDataURL('image/png');COCINA_IMG[id]=im;COCINA_ART_SRC[id]=im.src;if(typeof ITEM_ART!=='undefined')ITEM_ART[id]=im}
  return true};
 if(!hacer()){const iv=setInterval(()=>{if(hacer())clearInterval(iv)},300);setTimeout(()=>clearInterval(iv),15000)}})();
/* Arbusto sin bayas: al recogerlas el arbusto se queda en su sitio,
   solo desaparecen los frutos rosados hasta que vuelve su respawn.
   Genero la variante del mismo sprite cambiando los pixeles rosados
   por verdes de hoja segun su brillo; la tierra de abajo no se toca
   porque su azul va por debajo del verde y el de la baya por encima. */
(function(){const hacer=()=>{const base=typeof SPR14!=='undefined'&&SPR14.arbustoBaya;
  if(!base||!base.complete||!base.naturalWidth)return false;
  if(SPR14.arbustoSinBayas)return true;
  const cv=document.createElement('canvas');cv.width=base.naturalWidth;cv.height=base.naturalHeight;
  const c=cv.getContext('2d');c.drawImage(base,0,0);
  const img=c.getImageData(0,0,cv.width,cv.height),d=img.data;
  const W=cv.width,H=cv.height,mascara=new Uint8Array(W*H);
  for(let i=0;i<d.length;i+=4){const r=d[i],g=d[i+1],b=d[i+2];
   if(d[i+3]>10&&r>52&&r>g+24&&b>g)mascara[i/4]=1}
  /* Dilato la mascara para llevarme tambien el contorno oscuro de
     cada baya; si no, queda la forma redonda dibujada en verde. */
  for(let paso=0;paso<3;paso++){const m2=Uint8Array.from(mascara);
   for(let y=0;y<H;y++)for(let x=0;x<W;x++){if(!mascara[y*W+x])continue;
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
     const nx=x+dx,ny=y+dy;
     if(nx>=0&&nx<W&&ny>=0&&ny<H&&d[(ny*W+nx)*4+3]>10)m2[ny*W+nx]=1}}
   mascara.set(m2)}
  const orig=Uint8ClampedArray.from(d);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
   if(!mascara[y*W+x])continue;
   const i=(y*W+x)*4,sx=W-1-x,si=(y*W+sx)*4;
   if(orig[si+3]>10&&orig[si+1]>orig[si]&&!mascara[y*W+sx]){
    d[i]=orig[si];d[i+1]=orig[si+1];d[i+2]=orig[si+2]}
   else{const lum=(orig[i]+orig[i+1]+orig[i+2])/3;
    const gv=Math.max(52,Math.min(172,52+lum*.68+((x*7+y*13)%23)-11));
    d[i]=gv*.40;d[i+1]=gv;d[i+2]=gv*.28}}
  c.putImageData(img,0,0);
  const im=new Image();im.src=cv.toDataURL('image/png');SPR14.arbustoSinBayas=im;return true};
 if(!hacer()){const iv=setInterval(()=>{if(hacer())clearInterval(iv)},300);setTimeout(()=>clearInterval(iv),15000)}})();
/* ---------- Nodos con fuente propia ---------- */
const ING_NODE_KINDS=['arbustoBaya','cajaComida','cajaPescados','cangrejoMuerto'];
function ingredientesNodeUse(n){
 if(!ING_NODE_KINDS.includes(n.kind)&&!HONGO_TIPOS.includes(n.kind))return false;
 const dar=(id,cant)=>{if(!invCanAdd(id)){showSign('INVENTARIO LLENO, DEBES DESCARTAR ALGO');return false}invAdd(id,cant);itemFeed(id,cant);return true};
 let ok=false;
 if(HONGO_TIPOS.includes(n.kind))ok=dar(n.kind,n.big?2:1);
 else if(n.kind==='arbustoBaya')ok=dar('baya',2+((hs(n.tx,n.ty,881)*2)|0)); /* 2 o 3 bayas visibles */
 else if(n.kind==='cangrejoMuerto')ok=dar('cangrejo',1);
 else if(n.kind==='cajaComida'){const verd=['lechuga','tomate','zanahoria'];const cant=2+((Math.random()*2)|0);for(let i=0;i<cant;i++)ok=dar(verd[(Math.random()*3)|0],1)||ok}
 else if(n.kind==='cajaPescados'){const cant=2+((Math.random()*2)|0);for(let i=0;i<cant;i++)ok=dar(Math.random()<.55?'pescadoMar':'pescadoDulce',1)||ok}
 if(!ok)return true;
 respawnScheduleGather(n.tx+','+n.ty,'superficie',n.kind);
 P.useT=.3;P.useKind='pick';sPickup();return true;
}
/* Colision de hongos: mi personaje no se para encima ni los
   atraviesa, en los 5 tipos. Guardo sus tiles en un mapa para no
   recorrer miles de nodos en cada paso. Un hongo ya recogido, en
   espera de respawn, no bloquea porque no se ve; al volver a
   dibujarse la cuenta se borra y la colision regresa sola. Solo
   superficie: en cueva o zona de pruebas esos tiles son de otro
   mapa y no deben bloquear. */
/* Colision del arbusto de bayas: es un arbusto grande de verdad,
   asi que no me paro encima ni lo atravieso, tenga bayas o este en
   espera de respawn. Solo cambia el fruto que se ve; el arbusto
   sigue ocupando su tile. Guardo sus tiles en un conjunto para no
   recorrer miles de nodos en cada paso. Solo superficie: en cueva
   o zona de pruebas esos tiles son de otro mapa. */
let _arbustoBayaTiles=null,_arbustoBayaRef=null,_arbustoBayaN=-1;
function arbustoBayaSolidAt(tx,ty){
 if(typeof inCave!=='undefined'&&inCave)return false;
 if(typeof inTestZone!=='undefined'&&inTestZone)return false;
 if(typeof gatherNodes==='undefined')return false;
 if(_arbustoBayaRef!==gatherNodes||_arbustoBayaN!==gatherNodes.length){
  _arbustoBayaTiles=new Set();_arbustoBayaRef=gatherNodes;_arbustoBayaN=gatherNodes.length;
  for(const n of gatherNodes)if(n.kind==='arbustoBaya')_arbustoBayaTiles.add(n.tx+','+n.ty)}
 if(typeof gatherTaken!=='undefined'&&gatherTaken['boom:'+tx+','+ty])return false; /* explotado: ni se ve ni bloquea */
 return _arbustoBayaTiles.has(tx+','+ty);
}
let _hongoTiles=null,_hongoTilesRef=null,_hongoTilesN=-1;
function hongoSolidAt(tx,ty){
 if(typeof inCave!=='undefined'&&inCave)return false;
 if(typeof inTestZone!=='undefined'&&inTestZone)return false;
 if(typeof gatherNodes==='undefined')return false;
 if(_hongoTilesRef!==gatherNodes||_hongoTilesN!==gatherNodes.length){
  _hongoTiles=new Map();_hongoTilesRef=gatherNodes;_hongoTilesN=gatherNodes.length;
  for(const n of gatherNodes)if(HONGO_TIPOS.includes(n.kind))_hongoTiles.set(n.tx+','+n.ty,n)}
 const k=tx+','+ty;
 if(!_hongoTiles.has(k))return false;
 if(typeof gatherTaken!=='undefined'&&gatherTaken[k])return false;
 return true;
}
/* Tamanos en el mundo con logica frente al personaje (32 px): hongos
   20 px (24 el grande), mas pequenos que el cangrejo de 18,2 px; cajas
   34 px, un poquito mas grandes; arbusto 46 px, el mas grande sin
   abusar; panal 12 px, un poquito mas pequeno que antes; nido en
   arbol 24 px, frutos de cactus 13 px arriba del cactus y nido en el suelo 27 px. */
function sombraSpr14(x,baseY,rx){X.fillStyle='rgba(0,0,0,.22)';X.beginPath();X.ellipse(x,baseY-1,rx,Math.max(2,rx*.22),0,0,6.3);X.fill()}
function drawIngredienteNode(n,x,y,sinBayas){
 const R2=(a,b,w,h,c)=>{X.fillStyle=c;X.fillRect(Math.round(x+a),Math.round(y+b),w,h)};
 if(HONGO_TIPOS.includes(n.kind)){
  if(n.kind!=='hongo'&&typeof drawSpr14==='function'&&spr14Ready(n.kind)){sombraSpr14(x,y+6,n.big?8:7);return drawSpr14(X,n.kind,x,y+6,n.big?18:15) /* hongos 25 % mas pequenos */}
  return drawCocinaArt(X,n.kind,x,y+6,n.big?20:16,n.big?20:16)}
 if(n.kind==='arbustoBaya'){
  const _spr=sinBayas?'arbustoSinBayas':'arbustoBaya';
  if(typeof drawSpr14==='function'&&spr14Ready(_spr)){sombraSpr14(x,y+7,19);return drawSpr14(X,_spr,x,y+7,46)}
  X.fillStyle='#2e5a26';X.beginPath();X.ellipse(x,y-4,15,10,0,0,6.3);X.fill();
  X.fillStyle='#3d7434';X.beginPath();X.ellipse(x-6,y-8,9,7,0,0,6.3);X.ellipse(x+7,y-7,8,6,0,0,6.3);X.fill();
  X.fillStyle='#4d8a3e';X.beginPath();X.ellipse(x,y-11,8,5,0,0,6.3);X.fill();
  const nb=sinBayas?0:2+((hs(n.tx,n.ty,881)*2)|0),pos=[[-8,-8],[6,-11],[0,-4]];
  for(let i=0;i<nb;i++){X.fillStyle='#8a2a5a';X.beginPath();X.arc(x+pos[i][0],y+pos[i][1],3.4,0,6.3);X.fill();R2(pos[i][0]-1,pos[i][1]-2,2,2,'#e88ab8')}
  return true}
 if(n.kind==='cajaComida'||n.kind==='cajaPescados'){
  /* Mi caja de verduras un poco mas pequena en el mundo: 27 px, un
     20 % menos que los 34 de antes; la de pescados queda igual. */
  if(typeof drawSpr14==='function'&&spr14Ready(n.kind)){const _sz=n.kind==='cajaComida'?27:34;
   sombraSpr14(x,y+7,n.kind==='cajaComida'?13:16);return drawSpr14(X,n.kind,x,y+7,_sz)}
  if(n.kind==='cajaComida'){X.save();X.translate(x,y+7);X.scale(.8,.8);X.translate(-x,-(y+7))}
  R2(-14,-8,28,15,'#8a6238');R2(-14,-8,28,4,'#a87c48');R2(-14,3,28,4,'#6b4423');
  R2(-14,-8,3,15,'#6b4423');R2(11,-8,3,15,'#6b4423');R2(-2,-8,3,15,'#7a542e');
  if(n.kind==='cajaComida'){X.fillStyle='#4d8a3e';X.beginPath();X.ellipse(x-7,y-10,6,4,0,0,6.3);X.fill();X.fillStyle='#c8283c';X.beginPath();X.arc(x+2,y-10,4,0,6.3);X.fill();R2(7,-13,3,7,'#e8742c');R2(8,-16,2,4,'#4d8a3e')}
  else{drawCocinaArt(X,'pescadoMar',x-4,y-6,24,15);drawCocinaArt(X,'pescadoDulce',x+7,y-5,20,13)}
  if(n.kind==='cajaComida')X.restore();
  return true}
 if(n.kind==='cangrejoMuerto'){
  /* Cadaver patas arriba: panza crema segmentada a la vista, patas
     curvadas hacia arriba a los lados y pinzas levantadas; nada de
     sprite de pie. Lo dibujo al 70 % (30 % mas pequeno, como el vivo)
     y con la sombra acorde. */
  sombraSpr14(x,y+6,8.4);
  X.save();X.translate(x,y+2);X.scale(.7,.7);X.lineCap='round';
  X.strokeStyle='#a84a20';X.lineWidth=2.2;
  for(const s of[-1,1])for(let i=0;i<3;i++){X.beginPath();
   X.moveTo(s*7,-1+i*2.6);X.quadraticCurveTo(s*14,-4+i*2.2,s*12.5,-10+i*3.4);X.stroke();
   X.strokeStyle='#c85a28';X.beginPath();
   X.moveTo(s*12.5,-10+i*3.4);X.lineTo(s*10.5,-13+i*3.4);X.stroke();X.strokeStyle='#a84a20'}
  for(const s of[-1,1]){X.strokeStyle='#a84a20';X.lineWidth=2.4;X.beginPath();
   X.moveTo(s*6,-4);X.quadraticCurveTo(s*11,-8,s*10,-12);X.stroke();
   X.fillStyle='#d8642c';X.beginPath();X.ellipse(s*10,-13.5,3.6,4.4,s*.5,0,6.3);X.fill();
   X.fillStyle='#8a3a14';X.beginPath();X.moveTo(s*10,-17.5);X.lineTo(s*13.5,-19);X.lineTo(s*11,-14.5);X.closePath();X.fill()}
  X.fillStyle='#b85a30';X.beginPath();X.ellipse(0,0,10,6.2,0,0,6.3);X.fill();
  X.fillStyle='#f0dcbc';X.beginPath();X.ellipse(0,-.4,8.2,5,0,0,6.3);X.fill();
  X.strokeStyle='#c8a878';X.lineWidth=1;
  for(let i=-2;i<=2;i++){X.beginPath();X.moveTo(-6.5,i*2.2-.4);X.quadraticCurveTo(0,i*2.2+.8,6.5,i*2.2-.4);X.stroke()}
  X.beginPath();X.moveTo(0,-5);X.lineTo(0,4.4);X.stroke();
  X.fillStyle='#e8c8a8';X.beginPath();X.ellipse(0,-3.4,3.4,1.8,0,0,6.3);X.fill();
  X.restore();return true}
 return false;
}
/* ---------- Panal, nido y fruto de cactus en el árbol ---------- */
let extraShake={};
function panalAt(tx,ty){const t=M[ty]&&M[ty][tx];if(t!==22&&t!==23)return false;const bm=BM[ty*MW+tx];if(bm!==4&&bm!==3)return false;
 const sp=treeSpecies(t,tx,ty);if(!['roble','alamo','ceiba','caoba'].includes(sp))return false;
 return hs(tx,ty,883)<0.07&&respawnReadyAt(gatherTaken['panal:'+tx+','+ty])}
function nidoAt(tx,ty){const t=M[ty]&&M[ty][tx];if(t!==22&&t!==23)return false;const bm=BM[ty*MW+tx];if(bm!==0&&bm!==3&&bm!==4)return false;
 const sp=treeSpecies(t,tx,ty);if(!['roble','abedul','pino'].includes(sp))return false;
 return hs(tx,ty,887)<0.06&&respawnReadyAt(gatherTaken['nido:'+tx+','+ty])}
function cactusFrutoAt(tx,ty){return M[ty]&&M[ty][tx]===33&&hs(tx,ty,889)<0.55&&respawnReadyAt(gatherTaken['cactus:'+tx+','+ty])}
function treeExtraReady(tx,ty){
 const hay=panalAt(tx,ty)||nidoAt(tx,ty)||cactusFrutoAt(tx,ty);
 if(!hay)return false;
 /* panal/nido/fruto cosechado dentro de base cerrada no reaparece;
    lo que nunca coseché se queda aunque cierre la base encima.
    Pregunto por la base solo en ese caso, no por cada árbol. */
 const cosechado=gatherTaken['panal:'+tx+','+ty]||gatherTaken['nido:'+tx+','+ty]||gatherTaken['cactus:'+tx+','+ty];
 if(cosechado&&typeof insidePlayerBase==='function'&&insidePlayerBase(tx,ty))return false;
 return true}
let nidosSuelo=[];
function shakeExtra(tx,ty){let did=false;
 if(panalAt(tx,ty)&&typeof abejasMolestar==='function')abejasMolestar(tx,ty,'sacudir');
 const golpe=(clave,need,cae)=>{let sh=extraShake[clave];if(!sh)sh=extraShake[clave]={n:0,need:need};sh.n++;did=true;if(sh.n>=sh.need){delete extraShake[clave];cae()}};
 if(panalAt(tx,ty))golpe('panal:'+tx+','+ty,3+((Math.random()*3)|0),()=>{
  gatherTaken['panal:'+tx+','+ty]=respawnAt('superficie','miel');
  const cant=1+((Math.random()*2)|0);for(let i=0;i<cant;i++)Pk.push({x:tx*T+16+rr(-14,14),y:ty*T+32+rr(-2,8),kind:'res',id:'miel',n:1});
  sPickup('miel')});
 if(nidoAt(tx,ty))golpe('nido:'+tx+','+ty,3+((Math.random()*3)|0),()=>{
  gatherTaken['nido:'+tx+','+ty]=respawnAt('superficie','huevo');
  nidosSuelo.push({x:tx*T+16+rr(-12,12),y:ty*T+34+rr(0,8),eggs:hs(tx,ty,891)<.3?0:2+((Math.random()*2)|0),visto:false});
  sPickup()});
 if(cactusFrutoAt(tx,ty))golpe('cactus:'+tx+','+ty,2+((Math.random()*2)|0),()=>{
  gatherTaken['cactus:'+tx+','+ty]=respawnAt('superficie','frutoCactus');
  for(let i=0;i<2;i++)Pk.push({x:tx*T+16+rr(-13,13),y:ty*T+32+rr(-2,8),kind:'res',id:'frutoCactus',n:1});
  sPickup('frutoCactus')});
 return did;
}
function drawTreeExtras(tr,cx,cy,sh){
 const x=Math.round(tr.x-cx)+sh,y=Math.round(tr.y-cy);
 if(panalAt(tr.tx,tr.ty)){const px=x+13,py=y-46;
  if(typeof drawSpr14==='function'&&spr14Ready('panal'))drawSpr14(X,'panal',px,py+11,12);
  else{
  X.fillStyle='#c89830';X.beginPath();X.ellipse(px,py,6,8,0,0,6.3);X.fill();
  X.fillStyle='#e8b84a';X.beginPath();X.ellipse(px-1,py-2,4.4,6,0,0,6.3);X.fill();
  X.strokeStyle='#8a6414';X.lineWidth=1;for(let i=-1;i<3;i++){X.beginPath();X.moveTo(px-5,py+i*4);X.lineTo(px+5,py+i*4);X.stroke()}
  X.fillStyle='#f0c84a';X.fillRect(px-1,py+8,2,4)}}
 if(nidoAt(tr.tx,tr.ty)){const px=x-14,py=y-40;
  /* Mi nido en el arbol un poquito mas pequeno: 19 px, un 20 % menos que los 24 de antes. */if(typeof drawSpr14==='function'&&spr14Ready('nidoArbol'))drawSpr14(X,'nidoArbol',px,py+8,19);
  else{
  X.fillStyle='#6b4a26';X.beginPath();X.ellipse(px,py,6.4,3.5,0,0,6.3);X.fill();
  X.fillStyle='#8a6238';X.beginPath();X.ellipse(px,py-1.3,5.1,2.6,0,0,6.3);X.fill();
  X.fillStyle='#efe0c0';X.beginPath();X.ellipse(px-1.9,py-2.1,1.9,2.4,0,0,6.3);X.ellipse(px+2.1,py-2.1,1.9,2.4,0,0,6.3);X.fill()}}
 if(cactusFrutoAt(tr.tx,tr.ty)){
  /* Frutos mas arriba del cactus y mas sutiles: grupito pequeno
     cerca de la parte alta, sin gritar desde lejos. */
  if(typeof drawSpr14==='function'&&spr14Ready('frutosCactus')){
   X.save();X.globalAlpha=.92;drawSpr14(X,'frutosCactus',x+3,y-56,13);X.restore()}
  else for(const[dx,dy]of[[-4,-58],[5,-64],[1,-52]]){
  X.fillStyle='#c8284a';X.beginPath();X.ellipse(x+dx,y+dy,2.4,3.2,0,0,6.3);X.fill();
  X.fillStyle='#e88aa0';X.fillRect(x+dx-1,y+dy-2,1.6,1.6)}}
}
function drawNidosSuelo(cx,cy){
 for(const nd of nidosSuelo){const x=Math.round(nd.x-cx),y=Math.round(nd.y-cy);
  if(x<-30||x>VW+30||y<-30||y>VH+30)continue;
  sombraSpr14(x,y+5,10); /* sombra acorde al nido mas pequeno */
  if(typeof drawSpr14==='function'&&drawSpr14(X,nd.eggs>0?'nidoSueloHuevos':'nidoSueloVacio',x,y+5,22) /* nido en el suelo: 22 px, un 20 % menos que los 27 de antes */)continue;
  X.fillStyle='#6b4a26';X.beginPath();X.ellipse(x,y,8,4.3,0,0,6.3);X.fill();
  X.fillStyle='#8a6238';X.beginPath();X.ellipse(x,y-1.6,6.4,3.2,0,0,6.3);X.fill();
  if(nd.eggs>0)for(let i=0;i<nd.eggs;i++){const ex=x+(i-(nd.eggs-1)/2)*6;
   X.fillStyle='#efe0c0';X.beginPath();X.ellipse(ex,y-4,3,4,0,0,6.3);X.fill();
   X.fillStyle='#c8a878';X.fillRect(ex-1,y-5,2,2)}}
}
function ingredientesCandidates(cand){
 if(inCave)return;
 for(const nd of nidosSuelo){const dist=Math.hypot(P.x-nd.x,P.y-nd.y);
  if(dist<46)cand('nidoSuelo',dist,nd.x,nd.y-10,()=>{
   if(nd.eggs>0){if(!invCanAdd('huevo')){showSign('INVENTARIO LLENO, DEBES DESCARTAR ALGO');return}
    invAdd('huevo',nd.eggs);itemFeed('huevo',nd.eggs);nd.eggs=0;sPickup('huevo')}
   P.useT=.3;P.useKind='pick'})}
 /* El cangrejo vivo no es interactuable: sin candidato E, para que
    no salga el botoncito encima ni robe la E al cadaver de detras.
    La E sale solo en el nodo cangrejoMuerto, por recoleccion. */
}
/* ---------- Cangrejos vivos de playa ---------- */
const CRAB_HP=40; /* un poco mas de defensa: antes 20 (2 martillazos de hierro o 1 tiro de pistola); ahora 3 martillazos o 2 tiros */
function crabInit(c,i){if(c.vivo!==undefined){if(!c.hpMax){c.hpMax=CRAB_HP;if(c.hp>0)c.hp=CRAB_HP}return}c.vivo=true;c.hp=CRAB_HP;c.hpMax=CRAB_HP;c.hx=c.x;c.hy=c.y;c.idx=i;
 c.estado='quieto';c.t=rr(.6,2.4);c.dir=Math.random()*6.283;c.aggroT=0;c.atkT=0;c.ph2=Math.random()*6.283}
function crabSand(x,y){const tx=Math.floor(x/T),ty=Math.floor(y/T);return M[ty]&&[20,32,13].includes(M[ty][tx])} /* arena de playa y de desierto */
/* El cangrejo no se para encima de las cajas de pescados ni de comida:
   guardo sus tiles en un mapa y mido la distancia normalizada a la
   caja mas cercana; menor que 1 es estar encima de la caja. Una caja
   ya recogida (en respawn) no bloquea porque no se ve. */
let _crabCajas=null,_crabCajasN=-1;
function crabCajaDist(x,y){
 if(typeof gatherNodes==='undefined')return 9;
 if(!_crabCajas||_crabCajasN!==gatherNodes.length){_crabCajas=new Map();_crabCajasN=gatherNodes.length;
  for(const n of gatherNodes)if(n.kind==='cajaPescados'||n.kind==='cajaComida')_crabCajas.set(n.tx+','+n.ty,n)}
 const tx=Math.floor(x/T),ty=Math.floor(y/T);let best=9;
 for(let j=ty-1;j<=ty+1;j++)for(let i=tx-1;i<=tx+1;i++){const n=_crabCajas.get(i+','+j);if(!n)continue;
  if(typeof respawnGatherPending==='function'&&respawnGatherPending(n.tx+','+n.ty))continue;
  const dx=(x-n.x)/30,dy=(y-(n.y-2))/20,d=Math.hypot(dx,dy);if(d<best)best=d}
 return best;
}
function crabHit(c,dmg){
 if(!c.vivo||c.hp<=0)return false;
 c.hp-=dmg;c.aggroT=4;c.estado='ataque';dmgNum(c.x,c.y-12,dmg,c);
 if(c.hp<=0){c.bocaArriba=true; /* siempre boca arriba al morir, tambien por explosivo */
  c._loot={x:c.x,y:c.y+4,kind:'res',id:'cangrejo',n:1};Pk.push(c._loot);
  gatherTaken['cangrejoVivo:'+c.idx]=respawnAt('superficie','cangrejo');sPickup('cangrejo')}
 return true;
}
function crabMeleeHit(mid){
 let best=null,bd=1e9;const rango=(typeof MELEE_RANGE!=='undefined'&&MELEE_RANGE[mid])||40;
 for(const c of crabs){if(!c.vivo||c.hp<=0)continue;const d=Math.hypot(c.x-P.x,(c.y-6)-(P.y-12));
  if(d<rango+10){let da=Math.abs(Math.atan2((c.y-6)-(P.y-12),c.x-P.x)-aim);if(da>Math.PI)da=2*Math.PI-da;
   if(da<Math.PI/3&&d<bd){bd=d;best=c}}}
 if(!best)return false;
 return crabHit(best,(typeof MELEE_DMG!=='undefined'&&MELEE_DMG[mid])||12);
}
/* Mis balas también le pegan al cangrejo vivo: sin esto solo moría a
   cuerpo a cuerpo y con pistola era intocable. */
function crabBulletHit(b){
 for(let i=0;i<crabs.length;i++){const c=crabs[i];crabInit(c,i);
  if(!c.vivo||c.hp<=0)continue;
  const dx=c.x-b.x,dy=(c.y-4)-b.y;
  if((dx/16)**2+(dy/21)**2<1)return crabHit(c,b.dmg||10)}
 return false;
}
function crabsTick(dt){
 if(inCave||typeof crabs==='undefined')return;
 crabs.forEach((c,i)=>{crabInit(c,i);
  if(c.hp<=0){if(respawnReadyAt(gatherTaken['cangrejoVivo:'+i])&&Math.hypot(P.x-c.hx,P.y-c.hy)>=460&&!(typeof insidePlayerBase==='function'&&insidePlayerBase(Math.floor(c.hx/T),Math.floor(c.hy/T)))){ /* cangrejo dentro de base cerrada no revive */
   c.hp=CRAB_HP;c.x=c.hx;c.y=c.hy;c.aggroT=0;c.estado='quieto';c.bocaArriba=false;c._loot=null;delete gatherTaken['cangrejoVivo:'+i]}return}
  const dP=Math.hypot(P.x-c.x,P.y-c.y);if(dP>760)return; /* IA barata: solo cerca */
  c.atkT=Math.max(0,c.atkT-dt);c.ph2+=dt*10;
  /* Muevo sin salirme de la arena y sin subirme a una caja: si el paso
     directo cae encima de una caja, pruebo desvios a los lados para
     rodearla; si ya estaba encima (nacio ahi), solo acepto pasos que
     me alejen de la caja. */
  const mover=(vx,vy,sp)=>{const d0=crabCajaDist(c.x,c.y);
   for(const giro of[0,.65,-.65,1.25,-1.25]){const co=Math.cos(giro),si=Math.sin(giro);
    const wx=vx*co-vy*si,wy=vx*si+vy*co,nx=c.x+wx*sp*dt,ny=c.y+wy*sp*dt;
    if(!crabSand(nx,ny))continue;
    if(typeof arcillaSolidAt==='function'&&arcillaSolidAt(Math.floor(nx/T),Math.floor(ny/T))&&!arcillaSolidAt(Math.floor(c.x/T),Math.floor(c.y/T)))continue; /* el cangrejo tampoco se sube a un bloque de arcilla */
    const d1=crabCajaDist(nx,ny);
    if(d1<1&&!(d0<1&&d1>d0))continue;
    c.x=nx;c.y=ny;c.dir=Math.atan2(wy,wx);return true}
   return false};
  if(c.aggroT>0){c.aggroT-=dt;
   if(dP>26)mover((P.x-c.x)/dP,(P.y-c.y)/dP,52);
   else if(c.atkT<=0){c.atkT=1.4;if(!godMode&&!P.dead){P.hp-=3*factorPechera();P.hu=.2;dmgNum(P.x,P.y-12,3*factorPechera(),P);if(typeof sHurt==='function')sHurt()}}
   if(c.aggroT<=0)c.estado='vuelve';
   return}
  if(c.estado==='vuelve'){const dh=Math.hypot(c.hx-c.x,c.hy-c.y);
   if(dh<14){c.estado='quieto';c.t=rr(.8,2.6)}
   else if(!mover((c.hx-c.x)/dh,(c.hy-c.y)/dh,38)){c.estado='quieto';c.t=rr(.8,2)}
   return}
  c.t-=dt;
  if(c.estado==='quieto'){if(c.t<=0){c.estado='camina';c.t=rr(1.2,3.2);c.dir=Math.random()*6.283}}
  else{if(Math.hypot(c.x-c.hx,c.y-c.hy)>150)c.dir=Math.atan2(c.hy-c.y,c.hx-c.x);if(!mover(Math.cos(c.dir),Math.sin(c.dir),30)){c.dir+=2.4+Math.random()*1.4;c.t=Math.min(c.t,.7)}
   if(c.t<=0){c.estado='quieto';c.t=rr(.8,2.8)}}});
}
/* Cangrejo muerto boca arriba: panza clara hacia el cielo con sus
   segmentos, borde del caparazon naranja detras, patitas tiesas
   hacia arriba y pinzas abiertas. Se ve igual muera como muera. */
function drawCrabBellyUp(x,y,dl){
 X.globalAlpha=1-dl.dark*.55;
 sombraSpr14(x,y+6,8.4); /* sombra acorde al cangrejo 30 % mas pequeno */
 X.save();X.translate(x,y);X.scale(.7,.7);X.translate(-x,-y);
 X.strokeStyle='#a84a20';X.lineWidth=2;X.lineCap='round';
 for(const s of[-1,1])for(let k=0;k<3;k++){X.beginPath();
  X.moveTo(x+s*7,y+2-k*2);X.lineTo(x+s*13,y-3-k*2);X.lineTo(x+s*15,y-8-k*2);X.stroke()}
 X.fillStyle='#c85a28';X.beginPath();X.ellipse(x,y+2,10.5,6.4,0,0,6.3);X.fill();
 X.fillStyle='#f0d8b8';X.beginPath();X.ellipse(x,y,8.6,5.2,0,0,6.3);X.fill();
 X.strokeStyle='#c8a878';X.lineWidth=1;
 for(const dy of[-2.6,0,2.6]){X.beginPath();X.moveTo(x-6.5,y+dy);X.quadraticCurveTo(x,y+dy+1.6,x+6.5,y+dy);X.stroke()}
 X.fillStyle='#e8c898';X.beginPath();X.ellipse(x,y-1,3.6,2.6,0,0,6.3);X.fill();
 for(const s of[-1,1]){const px=x+s*11,py=y-7;
  X.fillStyle='#d8642c';X.beginPath();X.arc(px,py,4.2,0,6.3);X.fill();
  X.fillStyle='#8a3a14';X.beginPath();X.moveTo(px,py);X.lineTo(px+s*5,py-4);X.lineTo(px+s*1.2,py+1);X.closePath();X.fill()}
 X.strokeStyle='#2a1a0e';X.lineWidth=1.4;
 for(const s of[-1,1]){X.beginPath();
  X.moveTo(x+s*4-1.6,y-6.6);X.lineTo(x+s*4+1.6,y-3.4);
  X.moveTo(x+s*4+1.6,y-6.6);X.lineTo(x+s*4-1.6,y-3.4);X.stroke()}
 X.restore();X.globalAlpha=1;
}
function drawLiveCrabs(cx,cy,dl,solo){
 const t=Date.now()/1000;
 (solo==='ambiente'?[]:solo?[solo]:crabs).forEach((c,i)=>{crabInit(c,solo&&solo!=='ambiente'?crabs.indexOf(c):i);
  const x=Math.round(c.x-cx),y=Math.round(c.y-cy);
  if(x<-30||x>VW+30||y<-30||y>VH+30)return;
  if(c.hp<=0){ /* cadaver boca arriba hasta recoger su botin */
   if(c._loot&&typeof Pk!=='undefined'&&Pk.includes(c._loot))drawCrabBellyUp(x,y,dl);
   return}
  const anda=c.estado==='camina'||c.aggroT>0||c.estado==='vuelve';
  const paso=anda?Math.sin(c.ph2)*1.4:0;
  X.globalAlpha=1-dl.dark*.55;
  sombraSpr14(x,y+6,8.4);
  /* Sprite de 18,2 px: 30 % mas pequeno que los 26 de antes, orientado
     hacia donde camina y con un balanceo leve al andar. */
  if(typeof drawSpr14==='function'&&drawSpr14(X,'cangrejoVivo',x,y+6-Math.abs(paso)*.5,18.2,Math.cos(c.dir)<0)){X.globalAlpha=1;dibujarBarraCangrejo(c,x,y);return}
  X.save();X.translate(x,y);X.scale(.546,.546);X.translate(-x,-y); /* respaldo tambien al 70 % */
  X.strokeStyle='#a84a20';X.lineWidth=2;X.lineCap='round';
  for(const s of[-1,1])for(let k=0;k<3;k++){X.beginPath();
   X.moveTo(x+s*6,y-1+k*2.4);X.lineTo(x+s*13,y+2+k*2.4+(k%2?paso:-paso));X.stroke()}
  X.fillStyle='#c85a28';X.beginPath();X.ellipse(x,y-2,9.4,6,0,0,6.3);X.fill();
  X.fillStyle='#e8742c';X.beginPath();X.ellipse(x,y-4,7.4,4.2,0,0,6.3);X.fill();
  for(const s of[-1,1]){const px=x+s*12,py=y-8+(anda?Math.sin(c.ph2+s)*1.6:0);
   X.fillStyle='#d8642c';X.beginPath();X.arc(px,py,4.4,0,6.3);X.fill();
   X.fillStyle='#8a3a14';X.beginPath();X.moveTo(px,py);X.lineTo(px+s*5,py-3.4);X.lineTo(px+s*1.4,py+1.4);X.closePath();X.fill()}
  X.fillStyle='#2a1a0e';X.fillRect(x-4,y-9,2.4,2.4);X.fillRect(x+2,y-9,2.4,2.4);
  X.globalAlpha=1;X.restore();dibujarBarraCangrejo(c,x,y)});
}
/* Misma barrita que arañas, serpientes y ratas: solo herido, a cualquier distancia. */
function dibujarBarraCangrejo(c,x,y){
 if(!(c.hp<c.hpMax))return; /* barrita siempre que este herido, tambien de lejos */
 const w=18.2,k=Math.max(0,c.hp/c.hpMax); /* barrita acorde al sprite nuevo */
 X.fillStyle='rgba(0,0,0,.55)';X.fillRect(x-w/2,y-15,w,4);
 X.fillStyle=k>.4?'#7ac74f':'#e0483a';X.fillRect(x-w/2,y-15,w*k,4);
}
/* ---------- Veneno ---------- */
/* Mi veneno del velo gris quita 1 de vida por segundo y dura segun
   la dificultad: 3 s en facil, 6 en normal y 12 en dificil, para
   un dano total de -3, -6 y -12. Sin pista en la descripcion. */
function poisonPlayer(){const total={FACIL:3,NORMAL:6,DIFICIL:12}[(typeof diff!=='undefined'?diff:'NORMAL')]||6;
 P.poisonT=total;P.poisonDps=1;P._poisonFxT=0;
 const hb=document.getElementById('hpb');
 if(hb&&hb.parentElement)hb.parentElement.classList.add('poison-flash')}
function poisonTick(dt){
 if(!P||!(P.poisonT>0))return;
 const paso=Math.min(dt,P.poisonT); /* el ultimo paso no se pasa: el dano total queda exacto */
 P.poisonT-=dt;
 if(!godMode&&!calmMode&&!P.dead&&!P.dying){
  P.hp-=(P.poisonDps||1)*paso;P.hu=Math.max(P.hu,.12);
  P._poisonFxT=(P._poisonFxT||0)-dt;
  if(P._poisonFxT<=0){P._poisonFxT=1;dmgNum(P.x,P.y-14,1,P);if(typeof sHurt==='function')sHurt()}
  if(Math.random()<dt*9&&typeof Pa!=='undefined')Pa.push({x:P.x+rr(-9,9),y:P.y-rr(2,20),vx:rr(-8,8),vy:rr(-34,-16),l:rr(.4,.8),c:['#9a4ae8','#c07aff','#6a2ab8'][(Math.random()*3)|0],s:rr(2,3.4),k:'p'})}
 if(P.poisonT<=0){P.poisonT=0;const hb=document.getElementById('hpb');
  if(hb&&hb.parentElement)hb.parentElement.classList.remove('poison-flash')}
}
function drawPoisonFx(cx,cy){
 if(!P||!(P.poisonT>0)||P.dead)return;
 const x=Math.round(P.x-cx),y=Math.round(P.y-cy),t=Date.now()/1000;
 for(let i=0;i<7;i++){const a=t*2.2+i*0.9,bx=x+Math.cos(a)*13,by=y-14+Math.sin(a*1.3)*10;
  X.fillStyle=i%2?'rgba(154,74,232,.85)':'rgba(192,122,255,.8)';
  X.beginPath();X.arc(bx,by,2.2+Math.sin(t*5+i)*0.8,0,6.3);X.fill();
  X.fillStyle='rgba(240,220,255,.9)';X.fillRect(Math.round(bx)-1,Math.round(by)-1,1.6,1.6)}
 X.fillStyle='rgba(122,42,184,.20)';X.beginPath();X.ellipse(x,y-13,15,19,0,0,6.3);X.fill();
}
function ingredientesTick(dt){
 poisonTick(dt);crabsTick(dt);
 for(let i=nidosSuelo.length-1;i>=0;i--){const nd=nidosSuelo[i];
  if(Math.hypot(P.x-nd.x,P.y-nd.y)<460)nd.visto=true;
  else if(nd.visto&&nd.eggs<=0)nidosSuelo.splice(i,1)}
}
