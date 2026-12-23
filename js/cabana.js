/* cabana.js — Mi cabana del cazador en la jungla, cerca de un
   oasis. Por fuera es una casa rustica de 12x9 rodeada de
   arboles; por dentro la divido en sala, bano con puerta,
   cocina-comedor y habitacion. El fusil de caza cuelga en la
   pared, la nevera guarda alimentos, hay un cartel raro, el
   cadaver del cazador en la sala y una trampilla con llave
   escondida bajo una piedra de fuera que baja a un sotano
   totalmente oscuro. Solo exploro: no vivo aqui. */
const CABANA_FRASE='«Si lees esto, no duermas aqui. Ellos ya saben tu nombre.»';
let _cabanaSurfaceZ=null,_cabanaTickT=0;
function cabanaEstado(){
 return armasState&&armasState.cabin?armasState.cabin:null;
}
function cabanaZombie(x,y,spot){
 const c=ZT[0];
 const z={x:x,y:y,t:0,hp:c.hp*DIFF[diff].hp,sp:rr(c.sp[0],c.sp[1]),
  ph:rnd()*6,at:0,kx:0,ky:0,f:0,dir:2,side:1,g:rr(2,8),lc:99,lg:0,
  slow:0,sc:0,dm:{arm:0,leg:0,head:0},lastW:0,variante:8};
 if(spot!==undefined)z.cabanaSpot=spot;
 Z.push(z);
 return z;
}
/* Busco jungla cerca de agua dulce: casa 12x9, arboles alrededor
   pero no demasiados, lejos de donde nazco, cuevas y bunquer. */
function genCabana(rng){
 if(!armasState)return;
 const arboles=[3,21,22,23,30,31,33,42];
 const malos=new Set([19,20,32,37,39,40,43,90,91,92,93,98,99,100,101,102,103,104,105,106,107,108,109,110,121,122,123,124,141,142,143,144,145,146,147,148]);
 let mejor=null;
 for(let pasada=0;pasada<3&&!mejor;pasada++){
  for(let y=8;y<MH-18;y+=2)for(let x=8;x<MW-20;x+=2){
   if(BM[(y+4)*MW+x+6]!==3)continue;
   if(Math.hypot(x+6-spawnTX,y+4-spawnTY)<80)continue;
   if(CAVES.some(c=>Math.hypot(x+6-c.l1[0],y+4-c.l1[1])<22||(c.l2&&Math.hypot(x+6-c.l2[0],y+4-c.l2[1])<22)))continue;
   if(typeof bunker!=='undefined'&&bunker&&Math.hypot(x+6-bunker.x,y+4-bunker.y)<28)continue;
   if(armasState.flare.some(c=>Math.hypot(x+6-c.tx,y+4-c.ty)<30))continue;
   let jungla=0,malo=0;
   for(let j=0;j<9;j++)for(let i=0;i<12;i++){
    if(BM[(y+j)*MW+x+i]===3)jungla++;
    if(malos.has(M[y+j][x+i]))malo++;
   }
   if(malo||jungla<(pasada===0?86:pasada===1?70:54))continue;
   let agua=999;
   for(let j=-30;j<=38;j+=2)for(let i=-30;i<=42;i+=2){
    const t=M[y+j]&&M[y+j][x+i];
    if(t===37||t===39||t===40||t===43)
     agua=Math.min(agua,Math.hypot(i-6,j-4));
   }
   if(agua>30||agua<7)continue;
   let arbol=0;const llaves=[];
   for(let j=-5;j<=13;j++)for(let i=-5;i<=16;i++){
    if(i>=0&&i<12&&j>=0&&j<9)continue;
    const t=M[y+j]&&M[y+j][x+i];
    if(arboles.includes(t)){
     arbol++;
     const dist=Math.max(-i,i-11,-j,j-8);
     if(dist>=2&&dist<=5&&!(j>8&&i>=4&&i<=7)){
      let libre=false;
      for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]])
       if(WALK_T.includes(M[y+j+dy]&&M[y+j+dy][x+i+dx]))libre=true;
      if(libre)llaves.push([x+i,y+j]);
     }
    }
   }
   if(arbol<6||arbol>42||!llaves.length)continue;
   const score=Math.abs(agua-16)*3+Math.abs(arbol-20)+rng()*18;
   if(!mejor||score<mejor.score)
    mejor={x:x,y:y,score:score,llave:llaves[(rng()*llaves.length)|0],agua:agua,arboles:arbol};
  }
 }
 if(!mejor)return;
 armasState.cabin={x:mejor.x,y:mejor.y,door:[mejor.x+5,mejor.y+8],
  key:mejor.llave,keyOrig:M[mejor.llave[1]][mejor.llave[0]],keyTaken:0,
  rifleTaken:0,fridgeSlots:null,cellarSlots:null,zDead:{},bathUp:0,
  trapOpen:0,inside:0,px:0,py:0,agua:Math.round(mejor.agua),arboles:mejor.arboles};
 cabanaStamp();
}
function cabanaStamp(){
 const c=cabanaEstado();
 if(!c||inCave)return;
 const poner=(tx,ty,t)=>{if(M[ty]&&M[ty][tx]!==undefined){M[ty][tx]=t;paintTile(tx,ty)}};
 for(let j=0;j<9;j++)for(let i=0;i<12;i++)poner(c.x+i,c.y+j,141);
 poner(c.door[0],c.door[1],142);
 /* Senderito despejado frente a la puerta: ningun arbol la tapa. */
 for(let j=9;j<=10;j++)for(let i=4;i<=6;i++)poner(c.x+i,c.y+j,13);
 if(!c.keyTaken)poner(c.key[0],c.key[1],148);
 else if(M[c.key[1]]&&M[c.key[1]][c.key[0]]===148)poner(c.key[0],c.key[1],c.keyOrig||0);
 if(typeof gatherNodes!=='undefined')
  gatherNodes=gatherNodes.filter(n=>!(n.tx>=c.x-1&&n.tx<=c.x+12&&n.ty>=c.y-1&&n.ty<=c.y+9)&&!(n.tx===c.key[0]&&n.ty===c.key[1]));
 if(typeof landTiles!=='undefined')
  landTiles=landTiles.filter(t=>WALK_T.includes(M[t[1]][t[0]]));
}
/* Interior 18x14: bano noroeste con puerta, cocina-comedor
   noreste, sala al entrar por el sur y habitacion sureste. */
function buildCabanaInterior(){
 const c=cabanaEstado(),W=18,H=14,g=[];
 for(let y=0;y<H;y++)g.push(new Array(W).fill(133));
 for(let y=1;y<=12;y++)for(let x=1;x<=16;x++)g[y][x]=132;
 for(let y=1;y<=5;y++){g[y][5]=133;g[y][10]=133}
 g[3][5]=134;
 g[4][10]=132;
 for(let x=1;x<=16;x++)g[6][x]=133;
 g[6][7]=132;
 if(!c.rifleTaken)g[6][14]=149;
 g[6][3]=151;
 for(let y=7;y<=12;y++)g[y][10]=133;
 g[9][10]=134;
 g[12][5]=140;
 g[1][1]=154;g[1][2]=154;g[1][4]=136;g[5][1]=153;
 g[1][16]=137;g[1][11]=154;g[1][12]=136;g[3][13]=136;g[3][14]=136;
 g[5][16]=153;g[5][11]=153;
 g[9][4]=152;g[11][2]=136;g[11][3]=136;g[10][7]=154;
 g[7][1]=153;g[12][9]=153;g[8][8]=c.trapOpen?139:138;
 g[11][15]=136;g[11][16]=136;g[12][11]=154;g[7][16]=153;
 return g;
}
function buildSotano(){
 const W=14,H=11,g=[];
 for(let y=0;y<H;y++)g.push(new Array(W).fill(133));
 for(let y=1;y<=9;y++)for(let x=1;x<=12;x++)g[y][x]=132;
 g[2][2]=155;
 g[1][11]=154;g[1][12]=136;g[2][12]=154;
 g[8][1]=136;g[8][2]=154;g[4][6]=153;g[7][4]=153;g[9][11]=153;
 g[5][10]=136;
 return g;
}
function cabanaAplicarInterior(sotano,spawnTile){
 const c=cabanaEstado();if(!c)return false;
 M=sotano?buildSotano():buildCabanaInterior();
 MW=M[0].length;MH=M.length;BM=new Uint8Array(MW*MH);
 curCave={idx:-98,cabana:true,theme:0,guaranteed:false,l1:c.door,l2:null};
 curTheme=0;curFloor=1;curCaveRiver=null;curTorches=[];curMines=[];
 curGather=[];curChests=[];curChestMap={};
 caveLadderBase=null;caveLadderBase2=null;caveDownLadder=null;
 inCave=true;inCabana=!sotano;inSotano=!!sotano;
 if(typeof fitView==='function')fitView(); /* entro con mi zoom del exterior y margen negro alrededor */
 chunkCache.clear();Bu=[];Sp=[];Bo=[];Pk=[];Wx=[];
 if(typeof constructMode!=='undefined'&&constructMode&&typeof exitConstructMode==='function')exitConstructMode();
 buildMode=false;doorMode=false;floorMode=null;
 P.x=spawnTile[0]*T+16;P.y=spawnTile[1]*T+16;
 camX=P.x-VW/2;camY=P.y-VH/2;
 Z=[];
 if(!sotano){
  const spots=[[13,4],[13,10],[6,8]];
  spots.forEach((sp,i)=>{if(!c.zDead[i])cabanaZombie(sp[0]*T+16,sp[1]*T+16,i)});
  if(!c.zDead[3]){
   const z=cabanaZombie(2*T+16,3*T+16,3);
   if(!c.bathUp){z.cabanaDormido=1;z.sp=0}
  }
 }else if(!c.zDead[4])cabanaZombie(10*T+16,7*T+16,4);
 armasSpawnDeathDrops(sotano?'sotano':'cabin');
 if(typeof setRainSound==='function')setRainSound();
 if(typeof setCaveAmbience==='function')setCaveAmbience();
 toast(sotano?'SÓTANO — sin una sola luz':'CABAÑA DEL CAZADOR');
 return true;
}
function enterCabana(){
 const c=cabanaEstado();
 if(!c||inCave||caveFading||gameMode!=='supervivencia')return;
 caveTransition(()=>{
  surfaceState={M:M,MW:MW,MH:MH,BM:BM,px:P.x,py:P.y,z:Z};
  _cabanaSurfaceZ=Z;
  cabanaAplicarInterior(false,[5,11]);
  if(typeof clearMiningState==='function')clearMiningState();
 });
}
function exitCabana(){
 const c=cabanaEstado();
 if(!c||!inCabana||!surfaceState||caveFading)return;
 caveTransition(()=>{
  M=surfaceState.M;MW=surfaceState.MW;MH=surfaceState.MH;BM=surfaceState.BM;
  Z=surfaceState.z||_cabanaSurfaceZ||[];
  P.x=(c.door[0]+0.5)*T;P.y=(c.door[1]+1)*T+16;
  camX=P.x-VW/2;camY=P.y-VH/2;
  inCave=false;inCabana=false;inSotano=false;surfaceState=null;curCave=null;
  if(typeof fitView==='function')fitView(); /* salgo con el mismo zoom que tenia adentro */
  curTorches=[];curMines=[];curGather=[];chunkCache.clear();Bu=[];Sp=[];Bo=[];
  cabanaStamp();armasStampSurface();
  if(typeof clearMiningState==='function')clearMiningState();
  if(typeof setCaveAmbience==='function')setCaveAmbience();
  if(typeof setRainSound==='function')setRainSound();
 });
}
function enterSotano(){
 if(!inCabana||caveFading)return;
 caveTransition(()=>{
  cabanaAplicarInterior(true,[2,3]);
  if(typeof clearMiningState==='function')clearMiningState();
 });
}
function exitSotano(){
 if(!inSotano||caveFading)return;
 caveTransition(()=>{
  cabanaAplicarInterior(false,[8,9]);
  if(typeof clearMiningState==='function')clearMiningState();
 });
}
function enterCabanaSaved(inside,px,py){
 const c=cabanaEstado();if(!c||!inside)return false;
 surfaceState={M:M,MW:MW,MH:MH,BM:BM,px:(c.door[0]+0.5)*T,py:(c.door[1]+1)*T+16,z:Z};
 _cabanaSurfaceZ=Z;
 if(!cabanaAplicarInterior(inside===2,[Math.floor(px/T),Math.floor(py/T)]))return false;
 P.x=px;P.y=py;camX=P.x-VW/2;camY=P.y-VH/2;
 if(typeof clearMiningState==='function')clearMiningState();
 return true;
}
function cabanaSlotsNevera(){
 const c=cabanaEstado();
 if(!c.fridgeSlots){
  const comida=diff==='FACIL'
   ?[['manzana',3],['mango',2],['platano',2],['huevo',4],['lechuga',2],['coffee',1]]
   :diff==='DIFICIL'
   ?[['manzana',1],['huevo',1],['tomate',1]]
   :[['manzana',2],['mango',1],['huevo',2],['tomate',2],['coffee',1]];
  c.fridgeSlots=Array(9).fill(null);
  comida.forEach((e,i)=>c.fridgeSlots[i]={id:e[0],n:e[1]});
 }
 return c.fridgeSlots;
}
function cabanaSlotsSotano(){
 const c=cabanaEstado();
 if(!c.cellarSlots){
  c.cellarSlots=Array(9).fill(null);
  c.cellarSlots[0]={id:'revolver',n:1};
  c.cellarSlots[1]={id:'balasRevolver',n:diff==='FACIL'?24:diff==='DIFICIL'?8:16};
  c.cellarSlots[2]={id:'med',n:1};
  c.cellarSlots[3]={id:'granada',n:diff==='DIFICIL'?1:2};
 }
 return c.cellarSlots;
}
/* El del bano parece muerto hasta que entro: se levanta gruñendo. */
function cabanaTick(dt){
 const c=cabanaEstado();if(!c)return;
 /* Si en una partida anterior ya levante la piedra y la llave
    nunca entro a mi inventario, me la entrego una sola vez en
    cuanto haya hueco: no pierdo el acceso al sotano. */
 if(c.keyTaken&&!c.keyGiven&&typeof invHas==='function'&&!invHas('llaveCabana')
    &&typeof invCanAdd==='function'&&invCanAdd('llaveCabana')){
  c.keyGiven=1;invAdd('llaveCabana',1);
  if(typeof itemFeed==='function')itemFeed('llaveCabana',1);
 }
 if(inCabana&&!c.bathUp){
  const ptx=Math.floor(P.x/T),pty=Math.floor(P.y/T);
  if(ptx>=1&&ptx<=4&&pty>=1&&pty<=5){
   c.bathUp=1;
   const z=Z.find(o=>o.cabanaSpot===3&&!o.dead);
   if(z){z.cabanaDormido=0;z.sp=rr(ZT[0].sp[0],ZT[0].sp[1]);z.g=0}
   if(typeof playAU==='function')playAU('zombieGrowl1',0.9);
   showSign('¡SE LEVANTÓ!',2*T+16,2*T);
  }
 }
 if(inCave||gameMode!=='supervivencia')return;
 _cabanaTickT-=dt;if(_cabanaTickT>0)return;_cabanaTickT=1;
 const cx=(c.x+6)*T,cy=(c.y+4)*T;
 if(Math.hypot(P.x-cx,P.y-cy)>48*T)return;
 const vivos=Z.filter(z=>z.cabanaOut&&!z.dead).length;
 if(vivos>=3)return;
 for(let intento=0;intento<40;intento++){
  const a=Math.random()*6.283,d=(10+Math.random()*7)*T;
  const x=cx+Math.cos(a)*d,y=cy+Math.sin(a)*d;
  const tx=Math.floor(x/T),ty=Math.floor(y/T);
  if(!M[ty]||!WALK_T.includes(M[ty][tx]))continue;
  if(tx>=c.x-1&&tx<=c.x+12&&ty>=c.y-1&&ty<=c.y+9)continue;
  if(Math.hypot(P.x-x,P.y-y)<16*T)continue;
  const z=cabanaZombie(x,y,undefined);
  z.cabanaOut=1;
  z.vaga={id:'cabana:fuera:'+vivos,zona:'cabana',hx:x,hy:y};
  z.vagaAggro=0;z._hpPrev=z.hp;
  break;
 }
}
function cabanaCandidates(cand,cerca){
 const c=cabanaEstado();if(!c)return;
 const cercaPx=(x,y)=>Math.hypot(x-P.x,y-P.y);
 if(!inCave){
  let d=cerca(c.door[0],c.door[1]);
  if(d<58)cand('cabanaPuerta',d,c.door[0]*T+16,c.door[1]*T-8,()=>enterCabana());
  if(!c.keyTaken){
   d=cerca(c.key[0],c.key[1]);
   if(d<58)cand('cabanaLlave',d,c.key[0]*T+16,c.key[1]*T-8,()=>{
    /* La llave entra de verdad a mi inventario y se ve en su
       ranura; si no cabe, la piedra sigue ahi esperandome. */
    if(!invCanAdd('llaveCabana')){showSign('INVENTARIO LLENO, DEBES DESCARTAR ALGO',P.x,P.y-44);return}
    c.keyTaken=1;c.keyGiven=1;invAdd('llaveCabana',1);itemFeed('llaveCabana',1);
    M[c.key[1]][c.key[0]]=c.keyOrig||0;paintTile(c.key[0],c.key[1]);
    P.useT=0.4;P.useKind='pick';
    if(typeof sPickup==='function')sPickup('key');
    showSign('LLAVE OXIDADA BAJO LA PIEDRA',c.key[0]*T+16,c.key[1]*T-10);
   });
  }
  return;
 }
 if(inCabana){
  let d=cerca(5,12);
  if(d<52)cand('cabanaSalir',d,5*T+16,12*T-8,()=>exitCabana());
  for(const[tx,ty]of[[5,3],[10,9]]){
   d=cerca(tx,ty);
   if(d<52)cand('cabanaPuertaInt',d,tx*T+16,ty*T-8,()=>{
    M[ty][tx]=M[ty][tx]===134?135:134;paintTile(tx,ty);
    if(typeof playAU==='function')playAU(M[ty][tx]===135?'doorOpen':'doorClose',0.5);
   });
  }
  d=cerca(3,6);
  if(d<56)cand('cabanaCartel',d,3*T+16,6*T-8,()=>showSign(CABANA_FRASE,P.x,P.y-48,6500));
  if(!c.rifleTaken){
   d=cerca(14,6);
   if(d<58)cand('fusilCaza',d,14*T+16,6*T-8,()=>{
    if(!invCanAdd('fusilCaza')){showSign('INVENTARIO LLENO, DEBES DESCARTAR ALGO',P.x,P.y-44);return}
    c.rifleTaken=1;M[6][14]=133;paintTile(14,6);
    invAdd('fusilCaza',1);invAdd('balasCaza',armasAmmo('balasCaza'));
    P.useT=0.4;P.useKind='pick';sPickup('fusilCaza');
    itemFeed('fusilCaza',1);itemFeed('balasCaza',armasAmmo('balasCaza'));
    showSign('FUSIL DE CAZA',14*T+16,6*T-10);
   });
  }
  d=cerca(16,1);
  if(d<58)cand('cabanaNevera',d,16*T+16,T-8,()=>openMiniInv('NEVERA',cabanaSlotsNevera(),null));
  d=cerca(8,8);
  if(d<54)cand('cabanaTrampilla',d,8*T+16,8*T-8,()=>{
   if(!c.trapOpen){
    if(!(typeof invHas==='function'&&invHas('llaveCabana'))){showSign('TRAMPILLA CON CANDADO',8*T+16,8*T-12);return}
    c.trapOpen=1;M[8][8]=139;paintTile(8,8);
    if(typeof playAU==='function')playAU('doorOpen',0.6);
    showSign('LA LLAVE OXIDADA ABRE LA TRAMPILLA',8*T+16,8*T-12);
    return;
   }
   enterSotano();
  });
  return;
 }
 if(inSotano){
  let d=cerca(2,2);
  if(d<54)cand('sotanoSalir',d,2*T+16,2*T-8,()=>exitSotano());
  d=cercaPx(11*T+16,2*T+16);
  if(d<62)cand('sotanoContenedor',d,11*T+16,2*T-8,()=>openMiniInv('CONTENEDOR',cabanaSlotsSotano(),null));
 }
}
/* Fachada alta con Y-sort: techo viejo, pared frontal, puerta,
   ventana rota y enredaderas. La huella sigue siendo 12x9. */
function drawCabanaExterior(cx,cy){
 const c=cabanaEstado();if(!c||typeof X==='undefined')return;
 const x=c.x*T-cx,y=c.y*T-cy,w=12*T,h=9*T;
 X.fillStyle='rgba(0,0,0,.28)';
 X.beginPath();X.ellipse(x+w/2,y+h-4,w/2+8,12,0,0,6.3);X.fill();
 X.fillStyle='#6e5136';X.fillRect(x,y+h-58,w,58);
 X.fillStyle='#7a5a38';X.fillRect(x,y+h-58,w,8);
 for(let i=0;i<12;i++){X.fillStyle=i%2?'#65482c':'#755634';X.fillRect(x+i*T+2,y+h-50,T-4,50)}
 X.fillStyle='rgba(30,20,10,.35)';
 X.fillRect(x+34,y+h-38,42,18);X.fillRect(x+w-92,y+h-30,36,14);
 const dx=x+5*T+3,dy=y+h-56;
 X.fillStyle='#3e2c18';X.fillRect(dx-3,dy-3,32,59);
 X.fillStyle='#65482c';X.fillRect(dx,dy,26,56);
 X.fillStyle='#4c3820';
 for(let i=0;i<4;i++)X.fillRect(dx,dy+8+i*13,26,2);
 X.fillStyle='#c8a84a';X.fillRect(dx+19,dy+28,4,4);
 for(const wx of[x+42,x+w-78]){
  X.fillStyle='#3e2c18';X.fillRect(wx-3,y+h-52,42,36);
  X.fillStyle='#1c2426';X.fillRect(wx,y+h-49,36,30);
  X.fillStyle='rgba(150,180,180,.35)';
  X.beginPath();X.moveTo(wx+4,y+h-49);X.lineTo(wx+18,y+h-49);X.lineTo(wx+8,y+h-30);X.closePath();X.fill();
  X.fillStyle='#543c22';X.fillRect(wx+16,y+h-49,4,30);X.fillRect(wx,y+h-36,36,3);
 }
 /* Techo en plancha corrugada: cubre toda la huella sin
    sobrante de baldosas; cumbrera horizontal, agua trasera
    mas oscura y agua frontal con canaletas y oxido. */
 const ry=y+4,rh=h-56;
 X.fillStyle='#4e3428';X.fillRect(x-10,ry,w+20,rh);
 X.fillStyle='#6b4634';X.fillRect(x-8,ry+3,w+16,34);
 X.fillStyle='#7d5240';X.fillRect(x-8,ry+37,w+16,rh-37);
 X.fillStyle='#8a5f4a';X.fillRect(x-8,ry+37,w+16,5);
 for(let i=0;i<=24;i++){
  const sx=x-8+i*(w+16)/24;
  X.fillStyle=i%2?'rgba(255,220,190,.13)':'rgba(30,16,10,.28)';
  X.fillRect(sx,ry+3,3,rh-3);
 }
 X.strokeStyle='rgba(40,22,14,.5)';X.lineWidth=2;
 for(const yy of[ry+22,ry+58,ry+94,ry+130,ry+166]){
  if(yy>ry+rh-6)continue;
  X.beginPath();X.moveTo(x-8,yy);X.lineTo(x+w+8,yy);X.stroke();
 }
 X.fillStyle='#3c271c';X.fillRect(x-11,ry+34,w+22,7);
 X.fillStyle='#96684e';X.fillRect(x-11,ry+34,w+22,2);
 for(let i=0;i<14;i++){
  const sx=x+8+(i*53)%(w-20),sy=ry+42+(i*37)%Math.max(20,rh-58);
  X.fillStyle='rgba(122,66,34,.55)';X.fillRect(sx,sy,5,16+(i%3)*7);
 }
 X.fillStyle='rgba(52,84,38,.65)';
 for(const[mx,my,mw]of[[54,18,36],[238,12,44],[312,24,30],[150,150,40],[282,168,34]])
  if(my<rh-8)X.fillRect(x+mx,ry+my,mw,8);
 X.fillStyle='#2e1c12';X.fillRect(x-12,ry+rh-3,w+24,7);
 X.fillStyle='#8a5f4a';X.fillRect(x-12,ry+rh-3,w+24,2);
 X.strokeStyle='#36582c';X.lineWidth=3;
 for(const ex of[x+8,x+w-10]){
  X.beginPath();X.moveTo(ex,y+h-4);
  X.quadraticCurveTo(ex+(ex<x+w/2?14:-14),y+h-34,ex,y+h-62);X.stroke();
 }
 X.fillStyle='#4a7038';
 for(let i=0;i<18;i++){
  const ex=i%2?x+w-16-(i*7)%22:x+4+(i*9)%24;
  X.fillRect(ex,y+h-10-(i*13)%54,7,5);
 }
}
/* Cadaver del cazador en la sala: mismas proporciones que mi
   personaje y que el zombi normal, ropa de cazador y sangre
   impregnada en el suelo. */
function drawCadaverCazador(cx,cy){
 if(typeof X==='undefined')return;
 const x=4*T+16-cx,y=9*T+20-cy;
 X.fillStyle='rgba(92,16,18,.55)';
 X.beginPath();X.ellipse(x+2,y+5,34,10,0.08,0,6.3);X.fill();
 X.fillStyle='rgba(122,22,24,.5)';
 X.beginPath();X.ellipse(x-18,y+8,17,6,-0.2,0,6.3);X.fill();
 X.beginPath();X.ellipse(x+24,y+2,13,5,0.3,0,6.3);X.fill();
 if(typeof drawZombieCorpse==='function')
  drawZombieCorpse({x:4*T+16,y:9*T+20,t:0,variante:8,rot:0.12,dm:{arm:0,leg:0,head:0}},cx,cy);
 X.fillStyle='#5d4a2c';X.beginPath();X.ellipse(x+25,y-8,8,4,0.2,0,6.3);X.fill();
 X.fillStyle='#7c653c';X.fillRect(x+29,y-9,9,3);
}
