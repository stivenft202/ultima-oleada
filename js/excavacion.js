/* excavacion.js — Mi excavacion tipo Core Keeper y mis vetas valiosas.
   Nacio como prueba en la semilla 20261222 (una cueva extra cerca de
   donde nazco, con dos caminos separados por tierra) y ahora tambien
   vive en ciertas cuevas de verdad: solo en las que esconden vetas de
   mis 3 minerales mas valiosos (oro, cristal de cuarzo y obsidiana).
   Esos 3 ya no salen en minas de los caminos de las cuevas: solo los
   saco abriendo tuneles con el pico, y solo en ciertas cuevas, no en
   todas. Con pico de cobre o mejor dejo el clic presionado sobre la
   pared pegada a mi y la rompo en 7 a 3 segundos segun el pico; una
   veta pide ademas el pico de su nivel, como pedia su mina de antes.
   La pared se reacomoda sola porque su dibujo depende de los vecinos:
   al abrir un hueco, el tile de atras pasa a ser el frontal y la
   pared conserva sus 3 tiles de altura. No es infinito: en la cueva
   de prueba excavo solo entre los dos caminos y en las cuevas de
   verdad solo hasta 9 tiles desde un camino que ya existia; de ahi
   en adelante la pared es indestructible hacia lo negro. */
const EXC_SEED=20261222;
const EXC_TIEMPO={1:8,2:7,3:6,4:5,5:4,6:3.5,7:3}; /* piedra 8 s, cobre 7 s, cristal 3 s */
const EXC_VALIOSOS=['oro','cristal','obsidiana']; /* mis 3 mas valiosos, por nivel */
const EXC_BLOQUES=['marmol','arcilla']; /* bloques de construccion que tambien saco picando tuneles */
const EXC_INFO={oro:{item:'menaOro',tier:5,n:3,nombre:'Veta de oro'},
 cristal:{item:'cristalCuarzo',tier:6,n:2,nombre:'Veta de cristal de cuarzo'},
 obsidiana:{item:'obsidiana',tier:7,n:1,nombre:'Veta de obsidiana'},
 marmol:{item:'bloqueMarmol',tier:1,n:2,nombre:'Bloque de mármol'},
 arcilla:{item:'bloqueArcilla',tier:1,n:2,nombre:'Bloque de arcilla'}};
const EXC_LIMITE=9; /* tiles desde un camino existente, en cuevas de verdad */
let excavState={tiles:[],cuevas:{}};
let _exc=null; /* {tx,ty,t,total,ph,hit} picado en curso */
let _excDist=null,_excDistKey=''; /* distancia a los caminos originales */
let _excVetas=null,_excVetasKey=''; /* vetas de la cueva actual, por tile */

function genExcavacion(){
 excavState={tiles:[],cuevas:{}};_exc=null;_excDist=null;_excDistKey='';_excVetas=null;_excVetasKey='';
 if(typeof gameMode==='undefined'||gameMode!=='supervivencia')return;
 if(contentSeed!==EXC_SEED)return;
 /* Busco suelo firme a unos pasos al este de donde nazco. */
 let spot=null;
 for(let r=6;r<40&&!spot;r++)
  for(let a=0;a<16&&!spot;a++){
   const x=spawnTX+Math.round(Math.cos(a/16*6.283)*r);
   const y=spawnTY+Math.round(Math.sin(a/16*6.283)*r);
   const t=M[y]&&M[y][x];
   if(t!==undefined&&WALK_T.includes(t)&&t!==20&&t!==98&&
      !CAVES.some(c=>Math.hypot(x-c.l1[0],y-c.l1[1])<10))spot=[x,y];
  }
 if(!spot)return;
 const cave={idx:CAVES.length,type:5,size:3,theme:0,l1:spot,l2:null,
  off:null,excav:true};
 CAVES.push(cave);M[spot[1]][spot[0]]=98;
}

/* Interior propio: dos caminos horizontales separados por una
   banda gruesa de tierra para cavar el tunel que los une, y
   tierra excavable en todas direcciones hasta el borde negro. */
function buildExcavCave(){
 const W=120,H=80,g=[];
 for(let y=0;y<H;y++)g.push(new Array(W).fill(83));
 const carve=(x0,y0,x1,y1)=>{for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)g[y][x]=82};
 carve(16,26,103,30); /* camino de arriba */
 carve(16,49,103,53); /* camino de abajo */
 const b1=[22,53];
 for(let y=b1[1]-3;y<=b1[1]-1;y++)g[y][b1[0]]=99; /* escalera de salida */
 g[b1[1]][b1[0]]=82;
 for(const k of excavState.tiles){const[x,y]=k.split(',').map(Number);
  if(g[y]&&g[y][x]===83)g[y][x]=82}
 return{g,b1,b2:null,down:null,downDist:0,floor:1,W,H,spots:[],
  river:null,mines:[],mineTier:0,chests:[],gather:[],crates:[],
  torches:[{x:30*T+16,y:48*T+7,ph:1},{x:60*T+16,y:48*T+7,ph:3},
           {x:90*T+16,y:48*T+7,ph:5},{x:60*T+16,y:25*T+7,ph:2}]};
}
const _buildCaveMapOrig=buildCaveMap;
buildCaveMap=function(cave,floor){
 if(cave&&cave.excav)return buildExcavCave();
 const built=_buildCaveMapOrig(cave,floor);
 /* Reabro los tuneles que ya cave en esta cueva y piso: el guardado
    trae los tiles y la cueva se regenera igual por su semilla. */
 const tiles=cave&&excavState.cuevas[cave.idx+':'+(floor||1)];
 if(tiles)for(const k of tiles){const[x,y]=k.split(',').map(Number);
  if(built.g[y]&&built.g[y][x]===83)built.g[y][x]=82}
 return built;
};

/* Azar determinista por semilla: la misma partida esconde las vetas
   en las mismas cuevas y en los mismos tiles, sin guardarlas. */
function excavHash(a,b,c,d){
 let h=(contentSeed>>>0)^Math.imul(a+1,2654435761)^Math.imul(b+7,40503)^
       Math.imul(c+13,2246822519)^Math.imul(d+29,3266489917);
 h=Math.imul(h^(h>>>15),2246822519);h^=h>>>13;
 h=Math.imul(h,3266489917);h^=h>>>16;
 return (h>>>0)/4294967296;
}
/* Que vetas esconde una cueva: solo ciertas cuevas, no todas. La de
   prueba trae las 3 para poder probarlas. Mis 3 cuevas especiales
   esconden obsidiana y cristal juntos, y solo en su segundo piso
   hacia abajo, con muchas vetas: ahi vive todo el premio y en las
   demas cuevas ya no salen. Mi mina garantizada de 3 pisos queda
   como mina de cobre y plata con oro en los pisos 2 y 3, sin
   duplicar el premio. El oro sigue en ciertas cuevas comunes
   (~22 % por semilla, y la que lo garantizaba lo conserva). */
function excavMineralesDe(cave,floor){
 if(!cave)return[];
 if(cave.excav)return EXC_VALIOSOS.slice();
 if(cave.guaranteed)return floor>=2?['oro']:[];
 if(typeof caveEsEspecial==='function'&&caveEsEspecial(cave))
  return floor===2?['cristal','obsidiana']:[];
 const out=[];
 if(excavHash(cave.idx,11,0,0)<0.22)out.push('oro');
 if(cave.guarantee==='oro'&&!out.includes('oro'))out.push('oro');
 return out;
}
/* Mis bloques de marmol y arcilla picando tuneles: solo en cuevas
   que NO esconden minerales valiosos. Si una mina ya da oro,
   cristal u obsidiana en sus tuneles, ahi no salen marmol ni
   arcilla; salen en las otras minas, decidido por la semilla de
   forma estable por cueva (no cambia al recargar ni entre visitas).
   En esas otras, marmol ~55 % y arcilla ~55 % por separado. */
function excavBloquesDe(cave,floor){
 if(!cave||cave.excav)return[];
 if(excavMineralesDe(cave,floor).length)return[];
 const out=[];
 if(excavHash(cave.idx,53,floor||1,0)<0.55)out.push('marmol');
 if(excavHash(cave.idx,67,floor||1,0)<0.55)out.push('arcilla');
 return out;
}
function excavBotinDe(cave,floor){
 return excavMineralesDe(cave,floor).concat(excavBloquesDe(cave,floor));
}
function excavEnCueva(){
 return inCave&&curCave&&curCave.excav;
}
/* Puedo excavar en todas mis cuevas: en los laberintos y mazmorras
   solo con pico de oro o de cristal, y en las demas con cualquier
   pico. Las vetas valiosas siguen viviendo solo en ciertas cuevas. */
function excavEsLaberinto(){
 if(!curCave||curCave.excav||curCave.guaranteed)return false;
 return ['laberinto','bsp','cuartos','prim','fortaleza']
  .includes(CAVE_TYPES[curCave.type]);
}
function excavPermitida(){
 return !!(inCave&&curCave);
}
function excavClave(){
 return curCave.excav?'excav':curCave.idx+':'+(curFloor||1);
}
function excavTilesActuales(){
 if(curCave.excav)return excavState.tiles;
 const k=excavClave();
 if(!excavState.cuevas[k])excavState.cuevas[k]=[];
 return excavState.cuevas[k];
}
/* Distancia de cada tile al camino que ya existia (sin contar mis
   tuneles): de ahi sale el limite amplio de 9 tiles hacia lo negro.
   Lo calculo una vez por cueva y piso, al primer uso. */
function excavDistancia(){
 const k=excavClave();
 if(_excDist&&_excDistKey===k)return _excDist;
 const cavados=new Set(excavTilesActuales());
 const dist=new Int16Array(MW*MH).fill(-1),q=[];
 for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){
  const t=M[y][x];
  if((t===82||t===86||t===87||t===88)&&!cavados.has(x+','+y)){
   dist[y*MW+x]=0;q.push(x+y*MW)}}
 for(let i=0;i<q.length;i++){
  const c=q[i],x=c%MW,y=(c/MW)|0,d=dist[c];
  if(d>=EXC_LIMITE)continue;
  for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){
   const xx=x+dx,yy=y+dy;
   if(xx<0||yy<0||xx>=MW||yy>=MH||dist[yy*MW+xx]>=0)continue;
   dist[yy*MW+xx]=d+1;q.push(xx+yy*MW)}}
 _excDist=dist;_excDistKey=k;
 return dist;
}
function excavRompible(tx,ty){
 if(!excavPermitida())return false;
 if(!M[ty]||M[ty][tx]!==83)return false;
 if(curCave.excav){
  /* Solo entre los dos caminos que ya existen: fuera de esa banda
     la pared es indestructible, hacia lo negro manda el limite. */
  return tx>=16&&tx<=103&&ty>=31&&ty<=48;
 }
 if(tx<2||ty<2||tx>MW-3||ty>MH-3)return false; /* el borde nunca */
 /* No toco la pared que sostiene una escalera. */
 for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){
  const t=M[ty+dy]&&M[ty+dy][tx+dx];
  if(t===99||t===98)return false;
 }
 const d=excavDistancia()[ty*MW+tx];
 return d>=1&&d<=EXC_LIMITE;
}
/* Las vetas de la cueva actual, puestas por semilla entre los tiles
   de pared elegibles: entre mas valioso el mineral, menos vetas salen
   (oro 6, cristal 4, obsidiana 2 por cueva que los esconde). Las
   reparto primero la obsidiana, luego el cristal y al final el oro,
   para que ninguna veta pise a otra. */
function excavVetasDeCueva(){
 const k=excavClave()+'@'+contentSeed;
 if(_excVetas&&_excVetasKey===k)return _excVetas;
 const minerales=excavBotinDe(curCave,curFloor||1);
 const elegibles=[];
 if(curCave.excav){
  for(let y=31;y<=48;y++)for(let x=16;x<=103;x++)
   if(M[y][x]===83)elegibles.push([x,y]);
 }else{
  const dist=excavDistancia();
  for(let y=2;y<MH-2;y++)for(let x=2;x<MW-2;x++){
   if(M[y][x]!==83)continue;
   const d=dist[y*MW+x];
   if(d>=3&&d<=EXC_LIMITE)elegibles.push([x,y]);
  }
 }
 /* En mi piso especial hay vetas de sobra para las armaduras: 24 de
    obsidiana (24 piezas) y 15 de cristal (30 piezas) por cueva; entre
    las 3 especiales son 72 obsidianas y 90 cristales en el mundo. */
 const esp2=typeof caveEsEspecial==='function'&&caveEsEspecial(curCave)&&(curFloor||1)===2;
 const cuantas=esp2?{oro:0,cristal:15,obsidiana:24,marmol:0,arcilla:0}
  :{oro:6,cristal:4,obsidiana:2,marmol:8,arcilla:8};
 const vetas=new Map();
 for(const m of['obsidiana','cristal','oro','marmol','arcilla']){
  if(!minerales.includes(m))continue;
  const orden=elegibles
   .filter(([x,y])=>!vetas.has(x+','+y))
   .map(([x,y])=>[excavHash(curCave.idx,curFloor||1,x*3+EXC_INFO[m].tier,y*5),x,y])
   .sort((a,b)=>a[0]-b[0]);
  for(let i=0;i<Math.min(cuantas[m],orden.length);i++)
   vetas.set(orden[i][1]+','+orden[i][2],m);
 }
 _excVetas=vetas;_excVetasKey=k;
 return vetas;
}
/* La veta que esconde un tile de pared, o null: solo en cuevas que
   esconden ese mineral y solo metida en la pared (a 3+ tiles del
   camino en cuevas de verdad), para que haya que abrir tunel hasta
   ella y no baste picar la primera pared que se ve. */
function excavVetaEn(tx,ty){
 if(!inCave||!curCave||!M[ty]||M[ty][tx]!==83)return null;
 if(!excavBotinDe(curCave,curFloor||1).length)return null;
 return excavVetasDeCueva().get(tx+','+ty)||null;
}
/* Brillo de la veta en la cara de la pared que ya se ve: asi se que
   hay algo ahi dentro y hacia donde cavar, como en Core Keeper. La
   que sigue tapada por pared no se dibuja hasta acercar el tunel. */
function drawExcavVetas(cx,cy){
 if(!excavPermitida())return;
 const COL={oro:'#ffd166',cristal:'#9ad8e8',obsidiana:'#9a8ae8',marmol:'#e8e4da',arcilla:'#c47a52'};
 const x0=Math.max(0,Math.floor(cx/T)-1),x1=Math.min(MW-1,Math.ceil((cx+VW)/T)+1);
 const y0=Math.max(0,Math.floor(cy/T)-1),y1=Math.min(MH-1,Math.ceil((cy+VH)/T)+1);
 for(let ty=y0;ty<=y1;ty++)for(let tx=x0;tx<=x1;tx++){
  if(M[ty][tx]!==83)continue;
  let cara=false;
  for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){
   const t=M[ty+dy]&&M[ty+dy][tx+dx];
   if(t===82||t===86||t===87||t===88){cara=true;break}}
  if(!cara)continue;
  const veta=excavVetaEn(tx,ty);
  if(!veta)continue;
  const x=tx*T-cx,y=ty*T-cy,c=COL[veta];
  const o1=(tx*31+ty*17)%10,o2=(tx*13+ty*29)%9;
  /* Dos o tres bloquecitos del mineral asomando en la pared que
     estoy cavando, con su sombrita y su brillo. */
  const bloque=(bx,by,w,h)=>{R(bx,by+1,w,h,'rgba(0,0,0,.45)');
   R(bx,by,w,h,c);R(bx,by,w,2,'#ffffff');R(bx+w-2,by+2,2,h-2,'rgba(0,0,0,.28)')};
  bloque(x+5+o1,y+7+o2,7,6);
  bloque(x+17-o2,y+16+o1%7,6,5);
  if((tx+ty)%2===0)bloque(x+9+o2,y+21-o1%5,5,4);
 }
}
function excavParticulas(tx,ty,veta){
 const ix=tx*T+16+rr(-8,8),iy=ty*T+18+rr(-6,6);
 const cols=veta?{oro:['#ffd166','#fff3b0','#e8b13a','#8a6a44'],
   cristal:['#9ad8e8','#e8fbff','#6ab8d4','#8a6a44'],
   obsidiana:['#9a8ae8','#d8ccff','#4a3566','#8a6a44'],
   marmol:['#e8e4da','#ffffff','#b8b2a4','#8a6a44'],
   arcilla:['#c47a52','#e0a078','#8a4a30','#8a6a44']}[veta]
  :['#8a6a44','#6a4a30','#a8845c','#54382a'];
 for(let i=0;i<9;i++){const a=rr(0,6.283),sp=rr(30,90);
  Pa.push({x:ix,y:iy,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp*.6-50,
   l:rr(.25,.5),c:cols[i%4],s:rr(1.8,3),k:'g'})}
}
function excavRomper(tx,ty){
 const veta=excavVetaEn(tx,ty); /* la miro antes de abrir el hueco */
 M[ty][tx]=82;
 const k=tx+','+ty,tiles=excavTilesActuales();
 if(!tiles.includes(k))tiles.push(k);
 /* Repinto el vecindario entero: frontal, media, alta y perfiles
    se recalculan solos desde los vecinos, sin bugs al cavar. */
 for(let j=ty-4;j<=ty+4;j++)for(let i=tx-4;i<=tx+4;i++)
  if(M[j]&&M[j][i]!==undefined)paintTile(i,j);
 excavParticulas(tx,ty,veta);excavParticulas(tx,ty,veta);
 if(invCanAdd('bloqueTierra')){invAdd('bloqueTierra',1);itemFeed('bloqueTierra',1)}
 if(veta){
  /* Al abrir la pared los bloquecitos de la veta caen al suelo del
     tunel y los recojo con E (o A del mando), como todo el botin.
     Entre mas valioso, menos bloquecitos: oro 3, cristal 2,
     obsidiana 1. La de obsidiana a veces trae ademas un diamante,
     como hacia su mina de antes. */
  const item=EXC_INFO[veta].item;
  const n=EXC_INFO[veta].n;
  const sitio=[[-7,18],[6,22],[0,26]];
  for(let i=0;i<n;i++)
   Pk.push({x:tx*T+16+sitio[i][0],y:ty*T+sitio[i][1],
    kind:'res',id:item,n:1,excBloque:1});
  if(veta==='obsidiana'&&Math.random()<0.08)
   Pk.push({x:tx*T+22,y:ty*T+24,kind:'res',id:'diamante',n:1,excBloque:1});
  showSign(EXC_INFO[veta].nombre,tx*T+16,ty*T-8);
 }
 /* A veces queda una piedrita en el suelo, recogible con E. */
 if(Math.random()<0.35){
  Pk.push({x:tx*T+16+rr(-6,6),y:ty*T+20,kind:'res',id:'piedra',n:1,excPiedra:1});
  const mias=Pk.filter(p=>p.excPiedra);
  while(mias.length>8){const vieja=mias.shift();
   Pk.splice(Pk.indexOf(vieja),1)} /* tope: las viejas se van */
 }
 P.useT=.3;P.useKind='pick';sPickup();
}
/* Limpio piedritas que deje muy atras en el tunel. */
function excavLimpiaPiedritas(){
 for(let i=Pk.length-1;i>=0;i--)
  if(Pk[i].excPiedra&&Math.hypot(P.x-Pk[i].x,P.y-Pk[i].y)>18*T)
   Pk.splice(i,1);
}
function excavTick(dt){
 if(!excavPermitida()||st!=='play'||!P){_exc=null;return false}
 excavLimpiaPiedritas();
 if(!md||_mouseOverUI){_exc=null;if(P.mining&&!mining)P.mining=null;return false}
 const hand=hotbar[activeHand];
 const tier=hand?PICK_TIER[hand.id]||0:0;
 const[tx,ty]=buildTileAtMouse();
 if(!excavRompible(tx,ty)){_exc=null;return false}
 const d=Math.hypot(tx*T+16-P.x,ty*T+16-P.y);
 if(d>58){_exc=null;return false} /* solo la pared pegada a mi */
 if(excavEsLaberinto()&&tier<6){ /* pared de laberinto: solo oro o cristal;
  con un pico menor simplemente no se puede excavar, sin cartel */
  _exc=null;
  return true;
 }
 if(tier<1){ /* sin pico en la mano no hay tunel */
  if(!_exc||_exc.aviso!==tx+','+ty){
   showSign('Necesitas un pico para excavar',tx*T+16,ty*T-8);
   _exc={aviso:tx+','+ty};
  }
  return true;
 }
 const veta=excavVetaEn(tx,ty);
 if(veta&&tier<EXC_INFO[veta].tier){ /* la veta pide pico de su nivel */
  if(!_exc||_exc.aviso!==tx+','+ty){
   showSign('Necesitas un pico mejor para esta veta',tx*T+16,ty*T-8);
   _exc={aviso:tx+','+ty};
  }
  return true;
 }
 if(!_exc||_exc.tx!==tx||_exc.ty!==ty)
  _exc={tx,ty,t:0,total:EXC_TIEMPO[tier]||7,ph:0,hit:false};
 _exc.t+=dt;_exc.ph+=dt;
 if(_exc.ph>=0.66&&!_exc.hit){_exc.hit=true;
  playMinarSound();excavParticulas(tx,ty,veta)}
 if(_exc.ph>=1){_exc.ph-=1;_exc.hit=false}
 P.dir=d4(tx*T+16-P.x,ty*T+16-P.y);
 P.mining={ph:_exc.ph};
 if(_exc.t>=_exc.total){excavRomper(tx,ty);_exc=null;P.mining=null}
 return true;
}
const _miningTickOrig=miningTick;
miningTick=function(dt){
 if(excavTick(dt))return;
 _miningTickOrig(dt);
};
function excavSave(){
 return{tiles:excavState.tiles.slice(),
  cuevas:Object.fromEntries(Object.entries(excavState.cuevas)
   .map(([k,v])=>[k,v.slice()]))};
}
function excavLoad(d){
 /* Partida vieja: solo traia los tiles de la cueva de prueba. */
 excavState={tiles:(d&&Array.isArray(d.tiles))?d.tiles.slice():[],
  cuevas:(d&&d.cuevas&&typeof d.cuevas==='object')?d.cuevas:{}};
 _excDist=null;_excDistKey='';_excVetas=null;_excVetasKey='';
}
