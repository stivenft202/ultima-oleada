/* Mi title screen de pradera: genero un mapa nuevo por trozos conforme
   mi cámara avanza muy despacio hacia la izquierda y hacia abajo. No
   pinto una pradera parecida: reutilizo mi pradera normal del otro
   mapa, con su suelo continuo, textura, tierrita, alfombra de césped,
   hierba alta, arbustos, flores, rocas, nodos y árboles de pradera.
   Mi paloma también es la misma pequeña de la playa y pradera, dibujada
   por mi función normal. Todo va detrás de mis letras, con luz de
   mediodía, y restauro el estado del juego al terminar cada cuadro. */
(function(){
'use strict';
const menu=document.getElementById('menu');
const cv=document.getElementById('titleMeadow');
if(!menu||!cv)return;
const ctx=cv.getContext('2d');
const TILE=32,CHUNK=8,CHUNK_PX=CHUNK*TILE;
const TITLE_MW=100000,TITLE_MH=100000;
const seed=((Math.random()*2147483646)|0)+1;
let camX=20000*TILE,camY=20000*TILE,lastT=0,frames=0,fps=0,fpsT=0;
let generatedChunks=0,leafSpawnT=0,dove=null,doveT=2.8+Math.random()*3.2;
let doveFlights=0,doveSounds=0,doveSoundAttempts=0,lastDoveSound='';
let titleProfile=null,visibleSpecies={},visibleTiles={},visibleNodes=0;
let dynCache={key:'',trees:[],tufts:[],nodes:[]};
const chunks=new Map(),leaves=[],tileCache=new Map(),rowCache=new Map();
const leafColors={roble:'#5d8a3c',alamo:'#7fae4c'};

function hash(x,y,s){
 let h=(Math.imul(x|0,374761393)+Math.imul(y|0,668265263)+Math.imul((s|0)+seed,982451653))>>>0;
 h=Math.imul(h^(h>>>13),1274126177)>>>0;
 return((h^(h>>>16))>>>0)/4294967296;
}
function smooth(v){return v*v*(3-2*v)}
function noise(x,y,s){
 const x0=Math.floor(x),y0=Math.floor(y),fx=smooth(x-x0),fy=smooth(y-y0);
 const a=hash(x0,y0,s),b=hash(x0+1,y0,s),c=hash(x0,y0+1,s),d=hash(x0+1,y0+1,s);
 return a+(b-a)*fx+(c-a)*fy+(a-b-c+d)*fx*fy;
}
function treeThreshold(tx,ty){
 const cluster=noise(tx/7,ty/7,731)*.65+noise(tx/2.7,ty/2.7,733)*.35;
 return .013+cluster*.027;
}
function isTreeTile(tx,ty){
 const score=hash(tx,ty,741);
 if(score>=treeThreshold(tx,ty))return false;
 /* Como en mi mapa normal, ningún árbol nace pegado a otro: si un
    vecino también quiere ser árbol y gana, este queda como hierba. */
 for(let j=ty-1;j<=ty+1;j++)for(let i=tx-1;i<=tx+1;i++){
  if(i===tx&&j===ty)continue;
  const other=hash(i,j,741);
  if(other<score&&other<treeThreshold(i,j))return false;
 }
 return true;
}
function tileAt(tx,ty){
 const key=tx+ty*TITLE_MW;
 let tile=tileCache.get(key);
 if(tile!==undefined)return tile;
 if(isTreeTile(tx,ty))tile=22; /* roble o álamo: lo decide treeSpecies en BM 0 */
 else{
  const roll=hash(tx,ty,751);
  tile=roll<.007?6:roll<.015?7:roll<.018?5:0; /* arbusto, flores, roca o hierba */
 }
 tileCache.set(key,tile);
 if(tileCache.size>30000)tileCache.delete(tileCache.keys().next().value);
 return tile;
}
function isIndex(prop){
 return typeof prop==='string'&&/^-?\d+$/.test(prop);
}
/* Mi mapa de title es infinito para la cámara, pero mis funciones
   normales esperan M[ty][tx] y BM[ty*MW+tx]. Les doy esas dos vistas:
   cada baldosa nace por semilla al pedirla y todo el bioma es pradera
   (BM 0), igual que una zona de pradera del mapa normal. */
const titleM=new Proxy([],{
 get(target,prop){
  if(prop==='length')return TITLE_MH;
  if(!isIndex(prop))return target[prop];
  const ty=+prop;
  let row=rowCache.get(ty);
  if(!row){
   row=new Proxy([],{
    get(rowTarget,rowProp){
     if(rowProp==='length')return TITLE_MW;
     if(!isIndex(rowProp))return rowTarget[rowProp];
     return tileAt(+rowProp,ty);
    },
    set(){return true}
   });
   rowCache.set(ty,row);
   if(rowCache.size>512)rowCache.delete(rowCache.keys().next().value);
  }
  return row;
 },
 set(){return true}
});
const titleBM=new Proxy([],{
 get(target,prop){
  if(prop==='length')return TITLE_MW*TITLE_MH;
  if(!isIndex(prop))return target[prop];
  return 0;
 },
 set(){return true}
});
function makeTitleProfile(){
 if(titleProfile)return titleProfile;
 const oldContentSeed=contentSeed,oldStartBiomeKey=startBiomeKey,oldMapN=MAPN;
 try{
  contentSeed=seed;startBiomeKey='playa';MAPN=850;
  titleProfile=makeWorldProfile();
 }finally{
  contentSeed=oldContentSeed;startBiomeKey=oldStartBiomeKey;MAPN=oldMapN;
 }
 return titleProfile;
}
function withTitleWorld(fn){
 const old={
  M,BM,MW,MH,MAPN,MAPK,BIOMES,LAKE,streamRows,swampPools,
  coastField,coastSandField,worldProfile,contentSeed,mapSeed,
  inCave,inTestZone,gameMin,treeState,gatherNodes,gatherTaken,
  P,Z,Palomas,mx,my,mc,floorUnder,floorBase,floorVar,
  riverSourceRockSet,placedCampfires,placedFlags,placedBeds,
  placedWorkbenches,placedFurnaces,placedKitchens,placedStorage,
  placedBarriles,placedArmarios,placedTorches
 };
 try{
  M=titleM;BM=titleBM;MW=TITLE_MW;MH=TITLE_MH;MAPN=850;MAPK=850/600;
  BIOMES=[];LAKE={cx:-100000,cy:-100000,rx:1,ry:1};
  streamRows=[];swampPools=[];coastField=null;coastSandField=null;
  worldProfile=makeTitleProfile();contentSeed=seed;mapSeed=seed;
  inCave=false;inTestZone=false;gameMin=720;treeState={};
  gatherNodes=[];gatherTaken={};
  P={x:camX-10000,y:camY-10000,dead:false};Z=[];Palomas=dove?[dove]:[];
  mx=-9999;my=-9999;floorUnder={};floorBase={};floorVar={};
  riverSourceRockSet=new Set();
  placedCampfires=[];placedFlags=[];placedBeds=[];placedWorkbenches=[];
  placedFurnaces=[];placedKitchens=[];placedStorage=[];
  placedBarriles=[];placedArmarios=[];placedTorches=[];
  return fn();
 }finally{
  M=old.M;BM=old.BM;MW=old.MW;MH=old.MH;MAPN=old.MAPN;MAPK=old.MAPK;
  BIOMES=old.BIOMES;LAKE=old.LAKE;streamRows=old.streamRows;
  swampPools=old.swampPools;coastField=old.coastField;
  coastSandField=old.coastSandField;worldProfile=old.worldProfile;
  contentSeed=old.contentSeed;mapSeed=old.mapSeed;inCave=old.inCave;
  inTestZone=old.inTestZone;gameMin=old.gameMin;treeState=old.treeState;
  gatherNodes=old.gatherNodes;gatherTaken=old.gatherTaken;P=old.P;Z=old.Z;
  Palomas=old.Palomas;mx=old.mx;my=old.my;mc=old.mc;
  floorUnder=old.floorUnder;floorBase=old.floorBase;floorVar=old.floorVar;
  riverSourceRockSet=old.riverSourceRockSet;
  placedCampfires=old.placedCampfires;placedFlags=old.placedFlags;
  placedBeds=old.placedBeds;placedWorkbenches=old.placedWorkbenches;
  placedFurnaces=old.placedFurnaces;placedKitchens=old.placedKitchens;
  placedStorage=old.placedStorage;placedBarriles=old.placedBarriles;
  placedArmarios=old.placedArmarios;placedTorches=old.placedTorches;
 }
}
function paintTitleChunk(cx,cy){
 const key=cx+','+cy;
 let chunk=chunks.get(key);
 let tex=null;
 try{if(typeof biomeTexImg==='function')tex=biomeTexImg()}catch(e){}
 const hasTex=!!(tex&&tex.complete&&tex.naturalWidth);
 if(chunk&&chunk.hasTex===hasTex){
  chunks.delete(key);chunks.set(key,chunk);return chunk;
 }
 const ground=document.createElement('canvas');
 ground.width=ground.height=CHUNK_PX;
 const g=ground.getContext('2d');
 const ox=cx*CHUNK_PX,oy=cy*CHUNK_PX;
 mc=g;
 g.save();g.translate(-ox,-oy);
 /* El mismo horneado de mi mapa normal: suelo y objeto de cada
    baldosa, dos filas extra por debajo para lo que sobresale hacia
    arriba, tierrita de pradera y alfombra de césped encima. */
 for(let ty=cy*CHUNK;ty<=(cy+1)*CHUNK+2;ty++)
  for(let tx=cx*CHUNK;tx<(cx+1)*CHUNK;tx++)paintTileDraw(tx,ty);
 paintDirtPatches(ox,oy);
 paintGrassCarpet(ox,oy);
 g.restore();
 chunk={cx,cy,ground,hasTex};
 chunks.set(key,chunk);generatedChunks++;
 while(chunks.size>96)chunks.delete(chunks.keys().next().value);
 return chunk;
}
function titleNodes(){
 const nodes=[];
 const tx0=Math.floor(camX/TILE)-2,tx1=Math.floor((camX+VW)/TILE)+2;
 const ty0=Math.floor(camY/TILE)-2,ty1=Math.floor((camY+VH)/TILE)+2;
 for(let ty=ty0;ty<=ty1;ty++)for(let tx=tx0;tx<=tx1;tx++){
  if(tileAt(tx,ty)!==0)continue;
  const roll=hash(tx,ty,761);
  const kind=roll<.009?'fibra':roll<.013?'piedra':roll<.015?'marmol':
   roll<.018?'yesca':roll<.020?'ave':null;
  if(!kind)continue;
  nodes.push({
   kind,tx,ty,big:hash(tx,ty,763)<.25,
   x:tx*TILE+8+hash(tx,ty,765)*16,
   y:ty*TILE+12+hash(tx,ty,767)*12
  });
 }
 return nodes;
}
function spawnLeaves(dt,visibleTrees){
 leafSpawnT-=dt;
 if(leafSpawnT>0||!visibleTrees.length)return;
 leafSpawnT=.16+Math.random()*.28;
 const tree=visibleTrees[(Math.random()*visibleTrees.length)|0];
 leaves.push({
  x:tree.x+(Math.random()-.5)*54,y:tree.y-72-Math.random()*48,
  vx:-7-Math.random()*10,vy:13+Math.random()*15,
  ph:Math.random()*6.28,rot:Math.random()*6.28,vr:(Math.random()-.5)*3.2,
  life:4.5+Math.random()*2.5,c:leafColors[tree.sp]||'#5d8a3c',
  s:.8+Math.random()*.7
 });
 if(leaves.length>80)leaves.splice(0,leaves.length-80);
}
function drawLeaves(dt,t){
 for(let i=leaves.length-1;i>=0;i--){
  const l=leaves[i];l.life-=dt;
  l.x+=(l.vx+Math.sin(t*2.1+l.ph)*10)*dt;l.y+=l.vy*dt;l.rot+=l.vr*dt;
  const x=l.x-camX,y=l.y-camY;
  if(l.life<=0||x<-30||y>VH+30){leaves.splice(i,1);continue}
  X.save();X.translate(x,y);X.rotate(l.rot);X.globalAlpha=Math.min(1,l.life);
  X.fillStyle=l.c;X.beginPath();X.ellipse(0,0,4.2*l.s,2.1*l.s,0,0,6.3);X.fill();
  X.strokeStyle='rgba(38,58,28,.65)';X.lineWidth=1;X.beginPath();
  X.moveTo(-4*l.s,0);X.lineTo(4*l.s,0);X.stroke();
  X.restore();
 }
 X.globalAlpha=1;
}
function playDoveSound(){
 doveSoundAttempts++;
 try{
  if(typeof AC!=='undefined'&&AC&&AC.state==='running'&&typeof palSonido==='function'){
   palSonido('aleteo',.15);doveSounds++;lastDoveSound='aleteo';
   setTimeout(()=>{try{palSonido('arrullo',.07)}catch(e){}},650);
  }else lastDoveSound='esperando-interaccion';
 }catch(e){lastDoveSound='error'}
}
function startDove(force){
 const dir=force&&(force.dir||force)<0?-1:1;
 const y=camY+(force?105:70+Math.random()*Math.max(50,VH*.42));
 dove={
  id:'paloma:title',grupo:'title',zona:'pradera',
  x:camX+(dir>0?-34:VW+34),y,hx:camX,hy:y,
  hp:18,hpMax:18,dir:dir>0?0:Math.PI,vel:0,estado:'vuela',
  t:0,ph:Math.random()*6.28,z:50,flash:0,muerta:false,
  vuelo:null,tono:Math.random(),vy:force?0:(Math.random()-.5)*18,
  largo:typeof PAL_LARGO!=='undefined'?PAL_LARGO:20,escala:.51
 };
 doveFlights++;playDoveSound();
 return dove;
}
function updateDove(dt){
 if(!dove){
  doveT-=dt;
  if(doveT<=0)startDove();
  return;
 }
 const dir=Math.cos(dove.dir)>=0?1:-1;
 dove.x+=dir*195*dt; /* mi velocidad normal de paloma que se va volando */
 dove.y+=dove.vy*dt;
 dove.ph+=dt*22; /* mi aleteo normal de vuelo */
 dove.screenX=dove.x-camX;dove.screenY=dove.y-camY-dove.z;
 if(dove.screenX<-45||dove.screenX>VW+45){
  dove=null;doveT=13+Math.random()*16;
 }
}
function drawTreeNormal(tree){
 const spr=treeSprite(tree.sp);
 X.drawImage(spr,Math.round(tree.x-80-camX),Math.round(tree.y-160-camY));
 /* Mis hierbitas de raíz normales de pradera, sobre la base café. */
 const bx=Math.round(tree.x-camX),by=Math.round(tree.y-camY);
 const n=5+((hs(tree.tx,tree.ty,7300)*4)|0);
 for(let ci=0;ci<2;ci++){
  X.fillStyle=ci?'#6a9c48':'#5a8c3a';
  for(let k=ci;k<n;k+=2){
   const ox=Math.round((hs(tree.tx,tree.ty,7310+k)-.5)*30);
   const oy=Math.round(hs(tree.tx,tree.ty,7320+k)*3)-1;
   const blades=2+((hs(tree.tx,tree.ty,7330+k)*2)|0);
   for(let b=0;b<blades;b++){
    const h=4+((hs(tree.tx,tree.ty,7340+k*3+b)*4)|0);
    const lean=hs(tree.tx,tree.ty,7350+k*3+b)>.6?1:0;
    X.fillRect(bx+ox+b*2-2+lean,by+oy-h,1,h);
   }
  }
 }
}
function draw(now){
 requestAnimationFrame(draw);
 if(lastT&&now-lastT<15)return; /* mi fondo no necesita mas de 60 cuadros por segundo */
 const dt=Math.min(.05,lastT?(now-lastT)/1000:0);lastT=now;
 if(menu.hidden)return;
 if(cv.width!==VW||cv.height!==VH){cv.width=VW;cv.height=VH}
 /* Mi cámara va hacia la izquierda y hacia abajo a la vez, muy
    despacio; mis trozos nuevos nacen al entrar en el encuadre. */
 camX-=6*dt;camY+=4.5*dt;
 frames++;fpsT+=dt;
 if(fpsT>=.5){fps=Math.round(frames/fpsT);frames=0;fpsT=0}
 updateDove(dt);
 const t=now/1000;
 withTitleWorld(()=>{
  X.save();
  X.globalAlpha=1;X.filter='none';X.imageSmoothingEnabled=false;
  X.fillStyle='#55683a';X.fillRect(0,0,VW,VH);
  const cx0=Math.floor(camX/CHUNK_PX),cx1=Math.floor((camX+VW-1)/CHUNK_PX);
  const cy0=Math.floor(camY/CHUNK_PX),cy1=Math.floor((camY+VH-1)/CHUNK_PX);
  for(let cy=cy0;cy<=cy1;cy++)for(let cx=cx0;cx<=cx1;cx++){
   const chunk=paintTitleChunk(cx,cy);
   X.drawImage(chunk.ground,Math.round(cx*CHUNK_PX-camX),Math.round(cy*CHUNK_PX-camY));
  }
  /* Mi cámara se mueve tan despacio que el rango de baldosas tarda
     segundos en cambiar: reutilizo mis árboles, mi hierba alta y mis
     nodos normales de ese rango en vez de recolectarlos cada cuadro.
     Solo actualizo la hora del balanceo de la hierba. */
  const dynKey=Math.floor(camX/TILE)+','+Math.floor(camY/TILE)+','+VW+'x'+VH;
  if(dynCache.key!==dynKey){
   const nodes=titleNodes();
   gatherNodes=nodes;
   const trees=collectTrees(camX,camY).map(tr=>({x:tr.x,y:tr.y,tx:tr.tx,ty:tr.ty,sp:tr.sp}));
   const tufts=collectTufts(camX,camY).map(u=>({x:u.x,y:u.y,h:u.h,hBase:u.h,pal:u.pal,ph:u.ph,bend:u.bend,alpha:u.alpha,gust:u.gust,t:u.t,seed:u.seed,form:u.form,flip:u.flip,tone:u.tone,fcol:u.fcol}));
   dynCache={key:dynKey,trees,tufts,nodes};
  }
  gatherNodes=dynCache.nodes;visibleNodes=gatherNodes.length;
  drawGatherNodes(camX,camY);
  const trees=dynCache.trees,tufts=dynCache.tufts;
  const gust=.55+.45*Math.sin(t*.23)+.25*Math.sin(t*.71+1.7);
  for(const u of tufts){u.t=t;u.gust=gust;u.h=u.hBase} /* drawTuft ajusta h según forma: sin reset, la hierba alta cacheada crecía cada cuadro */
  if(frames%20===0||!Object.keys(visibleSpecies).length){
   visibleSpecies={};visibleTiles={};
   for(const tree of trees)visibleSpecies[tree.sp]=(visibleSpecies[tree.sp]||0)+1;
   const tx0=Math.floor(camX/TILE),tx1=Math.floor((camX+VW)/TILE);
   const ty0=Math.floor(camY/TILE),ty1=Math.floor((camY+VH)/TILE);
   for(let ty=ty0;ty<=ty1;ty++)for(let tx=tx0;tx<=tx1;tx++){
    const tile=tileAt(tx,ty);
    visibleTiles[tile]=(visibleTiles[tile]||0)+1;
   }
  }
  drawTreeShadows(trees,camX,camY);
  let ti=0,tri=0;
  while(ti<tufts.length||tri<trees.length){
   if(tri<trees.length&&(ti>=tufts.length||trees[tri].y<=tufts[ti].y)){
    drawTreeNormal(trees[tri++]);
   }else drawTuft(tufts[ti++],camX,camY);
  }
  spawnLeaves(dt,trees);
  drawLeaves(dt,t);
  if(dove){
   Palomas=[dove];
   /* La misma paloma pequeña de la playa: drawPalomas la escala a
      20 px de pico a cola y queda detrás de mis letras del menú. */
   drawPalomas(camX,camY,{dark:0,warm:0},dove);
  }
  X.restore();
 });
 /* Mi pradera normal se ve con la tonalidad del juego al presentarla;
    aplico esa misma tonalidad al copiarla a mi fondo del menú. */
 ctx.save();
 ctx.imageSmoothingEnabled=false;
 try{ctx.filter=(typeof toneSat==='undefined'||toneSat)?TONE_FILTER:'none'}catch(e){}
 ctx.drawImage(_offCv,0,0);
 ctx.restore();
}
menu.addEventListener('pointerdown',()=>{try{if(typeof ac==='function')ac()}catch(e){}},{passive:true});
window.__titlePradera={
 get seed(){return seed},get camX(){return camX},get camY(){return camY},
 get chunks(){return chunks.size},get generatedChunks(){return generatedChunks},
 get leaves(){return leaves.length},get dove(){return dove},
 get doveFlights(){return doveFlights},get doveSounds(){return doveSounds},
 get doveSoundAttempts(){return doveSoundAttempts},
 get lastDoveSound(){return lastDoveSound},
 get fps(){return fps},get hour(){return 12},
 get normalMeadow(){return true},
 get visibleSpecies(){return visibleSpecies},
 get visibleTiles(){return visibleTiles},
 get visibleNodes(){return visibleNodes},
 get doveLargo(){return typeof PAL_LARGO!=='undefined'?PAL_LARGO:20},
 get doveScale(){return .51},
 forceDove(dir){return startDove(dir||1)},
 advance(seconds){
  const s=Math.max(0,Math.min(30,+seconds||0));
  camX-=6*s;camY+=4.5*s;return{camX,camY};
 }
};
requestAnimationFrame(draw);
})();
