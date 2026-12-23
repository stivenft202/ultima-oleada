/* armas_unicas.js — Mis cuatro armas unicas de supervivencia.
   Cada una vive en un solo sitio del mundo, sin pistas: el
   lanzallamas en un cofre al fondo de un laberinto, la
   ametralladora ligera en manos de un zombi militar de las
   ruinas, la pistola de bengalas en campamentos destruidos de
   la playa y el fusil de caza colgado en una cabana de la
   jungla. No salen en contenedores ni se fabrican; si muero
   con una, queda tirada donde cai y puedo volver por ella. */
let armasState=null;
let inCabana=false,inSotano=false;
let _armasBullets=[],_armasFlareFx=[];
const ARMAS_UNICAS=['lanzallamas','ametralladora','bengalas','fusilCaza'];
function armasRng(semilla){let a=semilla>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
/* La escalera de mano que baja al laberinto del lanzallamas va en
   turquesa brillante, en el mundo y en los mapas, para
   reconocerla de un vistazo entre todas las demas cuevas y no
   confundirla con las cajas fuertes fucsias de las ruinas. */
function esEscaleraLaberinto(tx,ty){
 if(!armasState||!armasState.flame||typeof CAVES==='undefined')return false;
 const c=CAVES.find(v=>v.idx===armasState.flame.cave);
 if(!c)return false;
 return (c.l1&&c.l1[0]===tx&&c.l1[1]===ty)||(c.l2&&c.l2[0]===tx&&c.l2[1]===ty);
}
function armasAmmo(id){
 const tabla={combustible:{FACIL:300,NORMAL:200,DIFICIL:100},
  balasLMG:{FACIL:240,NORMAL:150,DIFICIL:90},
  bengala:{FACIL:12,NORMAL:8,DIFICIL:5},
  balasCaza:{FACIL:24,NORMAL:15,DIFICIL:9}};
 return (tabla[id]||{})[diff]||0;
}
function armasLibre(tx,ty){
 const t=M[ty]&&M[ty][tx];
 return t!==undefined&&WALK_T.includes(t)&&t!==20||t===20;
}
function armasDespejado(tx,ty,w,h,tiles){
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const t=M[ty+j]&&M[ty+j][tx+i];
  if(t===undefined||!tiles.includes(t))return false;
 }
 return true;
}
/* Genero los sitios una vez por mapa, con mi propio azar de
   semilla para no desplazar el azar del resto del mundo. */
function genArmasUnicas(){
 armasState=null;inCabana=false;inSotano=false;_armasBullets=[];_armasFlareFx=[];
 if(typeof gameMode==='undefined'||gameMode!=='supervivencia')return;
 const rng=armasRng((contentSeed^0xA17A5)>>>0);
 const st={flame:null,mil:{dead:0,homes:[]},flare:[],cabin:null,deathDrops:[]};
 /* Lanzallamas: un laberinto al azar de esta partida. */
 const laberintos=CAVES.filter(c=>!c.guaranteed&&['laberinto','prim','bsp','cuartos','fortaleza'].includes(CAVE_TYPES[c.type]));
 if(laberintos.length){
  const c=laberintos[(rng()*laberintos.length)|0];
  st.flame={cave:c.idx,floor:1,tx:-1,ty:-1,taken:0,guardDead:0};
 }
 /* Zombi militar: hogares en las ruinas (bioma 6). */
 const ruinas=[];
 for(let y=4;y<MH-4;y+=2)for(let x=4;x<MW-4;x+=2){
  if(BM[y*MW+x]!==6||!WALK_T.includes(M[y][x]))continue;
  if(Math.hypot(x-spawnTX,y-spawnTY)<40)continue;
  ruinas.push([x,y]);
 }
 for(let i=ruinas.length-1;i>0;i--){const j=(rng()*(i+1))|0;[ruinas[i],ruinas[j]]=[ruinas[j],ruinas[i]]}
 for(const p of ruinas){
  if(st.mil.homes.length>=3)break;
  if(st.mil.homes.every(h=>Math.hypot(h[0]-p[0],h[1]-p[1])>=18))st.mil.homes.push(p);
 }
 /* Campamentos de playa: arena junto al mar, lejos de donde
    nazco; el segundo lo mas lejos posible del primero. */
 const playas=[];
 for(let y=6;y<MH-6;y+=2)for(let x=6;x<MW-6;x+=2){
  if(M[y][x]!==20)continue;
  if(Math.hypot(x-spawnTX,y-spawnTY)<70)continue;
  if(!armasDespejado(x-2,y-2,5,5,[20,6,7,0,13]))continue;
  let mar=false;
  for(let j=-7;j<=7&&!mar;j++)for(let i=-7;i<=7;i++)if(M[y+j]&&M[y+j][x+i]===19)mar=true;
  if(!mar)continue;
  if(CAVES.some(c=>Math.hypot(x-c.l1[0],y-c.l1[1])<14))continue;
  if(typeof bunker!=='undefined'&&bunker&&Math.hypot(x-bunker.x,y-bunker.y)<20)continue;
  playas.push([x,y]);
 }
 for(let i=playas.length-1;i>0;i--){const j=(rng()*(i+1))|0;[playas[i],playas[j]]=[playas[j],playas[i]]}
 const nCamp=(typeof diff!=='undefined'&&diff==='DIFICIL')?1:2;
 if(playas.length){
  st.flare.push({tx:playas[0][0],ty:playas[0][1],taken:0,color:0});
  if(nCamp>1&&playas.length>1){
   let lejos=playas[1],bd=-1;
   for(const p of playas){const d=Math.hypot(p[0]-playas[0][0],p[1]-playas[0][1]);if(d>bd){bd=d;lejos=p}}
   st.flare.push({tx:lejos[0],ty:lejos[1],taken:0,color:1});
  }
 }
 armasState=st;
 armasStampSurface();
 if(typeof genCabana==='function')genCabana(rng);
}
/* Sello en la superficie lo que se ve: campamentos de playa y,
   en su modulo, la cabana. Al cargar se vuelve a sellar igual. */
function armasStampSurface(){
 if(!armasState||typeof M==='undefined'||inCave)return;
 for(const d of armasState.deathDrops||[]){
  if(d.where&&d.where!=='surface')continue;
  if(!Pk.some(p=>p.armasDrop===d.id))Pk.push({x:d.x,y:d.y,kind:'res',id:d.id,n:1,armasDrop:d.id});
 }
}
/* ---------- Lanzallamas: cofre al fondo del laberinto ---------- */
function armasFlameChestPos(built){
 /* El rincon mas alejado de la escalera de entrada, medido
    caminando el laberinto, no en linea recta. */
 const g=built.g,W=built.W,H=built.H;
 const dist=new Map(),q=[[built.b1[0],built.b1[1]+2]];
 dist.set(q[0][0]+','+q[0][1],0);
 for(let qi=0;qi<q.length;qi++){
  const [x,y]=q[qi],d=dist.get(x+','+y);
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const xx=x+dx,yy=y+dy,k=xx+','+yy;
   if(!g[yy]||g[yy][xx]!==82||dist.has(k))continue;
   dist.set(k,d+1);q.push([xx,yy]);
  }
 }
 let best=null,bs=-1;
 for(const [k,d] of dist){
  const [x,y]=k.split(',').map(Number);
  if(x<3||y<3||x>=W-3||y>=H-3)continue;
  let vecinos=0;
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]])if(g[y+dy][x+dx]===82)vecinos++;
  const score=d+(vecinos<=2?40:0);
  if(score>bs){bs=score;best=[x,y,d]}
 }
 return best;
}
function armasCaveEnter(built){
 if(!armasState||!armasState.flame||!curCave)return;
 const f=armasState.flame;
 if(curCave.idx!==f.cave||curFloor!==f.floor||f.taken)return;
 if(f.tx<0){
  const pos=armasFlameChestPos(built);
  if(!pos)return;
  f.tx=pos[0];f.ty=pos[1];f.dist=pos[2];
 }
 if(M[f.ty]&&M[f.ty][f.tx]===82)M[f.ty][f.tx]=86;
 const chest={tx:f.tx,ty:f.ty,type:3,locked:false,flame:true};
 if(!curChests.some(c=>c.flame)){curChests.push(chest);curChestMap[f.tx+','+f.ty]=chest}
 /* Diez guardianes rodeando el cofre: mezcla con corredores,
    hinchados y un tanque. Si los mato todos no vuelven. */
 if(f.guardDead)return;
 const tipos=[0,0,1,0,2,0,1,2,0,3];
 const sitios=[];
 for(let r=2;r<=6&&sitios.length<10;r++)
  for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){
   if(Math.max(Math.abs(i),Math.abs(j))!==r)continue;
   const x=f.tx+i,y=f.ty+j;
   if(M[y]&&M[y][x]===82&&sitios.every(s=>Math.hypot(s[0]-x,s[1]-y)>=2))sitios.push([x,y]);
  }
 sitios.slice(0,10).forEach((sp,i)=>{
  const t=tipos[i],c=ZT[t];
  Z.push({x:sp[0]*T+16,y:sp[1]*T+16,t:t,hp:c.hp*DIFF[diff].hp,sp:rr(c.sp[0],c.sp[1]),
   ph:rnd()*6,at:0,kx:0,ky:0,f:0,dir:2,side:1,g:rr(2,8),lc:99,lg:0,slow:0,sc:0,
   dm:{arm:0,leg:0,head:0},lastW:0,variante:1+Math.floor(rnd()*6),flameGuard:1});
 });
 f.trapArmed=1;
 armasSpawnDeathDrops('cave');
}
function armasChestSlots(chest){
 if(!chest||!chest.flame)return null;
 const slots=Array(9).fill(null);
 slots[0]={id:'lanzallamas',n:1};
 slots[1]={id:'combustible',n:armasAmmo('combustible')};
 slots[2]={id:'med2',n:1};
 if(armasState&&armasState.flame)armasState.flame.taken=1;
 return slots;
}
/* ---------- Zombi militar de las ruinas ---------- */
function armasSpawnMilitar(x,y,carrier){
 const c=ZT[0];
 const z={x:x,y:y,t:0,hp:150*DIFF[diff].hp,sp:rr(38,48),ph:rnd()*6,at:0,kx:0,ky:0,f:0,
  dir:2,side:1,g:rr(2,8),lc:99,lg:0,slow:0,sc:0,dm:{arm:0,leg:0,head:0},lastW:0,
  variante:7,militar:1,carrier:carrier?1:0,homeX:x,homeY:y,aggroT:0,seenT:0,
  stunT:0,shotT:rr(1,1.8),burst:0,_hpPrev:150*DIFF[diff].hp};
 Z.push(z);
 return z;
}
function armasMilitarTick(dt){
 if(!armasState||inCave||inTestZone||gameMode!=='supervivencia')return;
 const noche=gameMin>=19*60||gameMin<6*60;
 const vivos=Z.filter(z=>z.militar&&!z.dead);
 if(noche&&armasState.mil.homes.length){
  /* De noche salen varios en las ruinas; solo uno lleva el arma. */
  const quiero=armasState.mil.dead?2:3;
  if(vivos.length<quiero){
   const i=vivos.length,home=armasState.mil.homes[i%armasState.mil.homes.length];
   if(Math.hypot(P.x-home[0]*T,P.y-home[1]*T)>10*T)
    armasSpawnMilitar(home[0]*T+16,home[1]*T+16,!armasState.mil.dead&&i===0);
  }
 }
 for(const z of vivos){
  const d=Math.hypot(P.x-z.x,P.y-z.y);
  if(z.hp<z._hpPrev-0.01){z.stunT=3;z.aggroT=8;z.burst=0;z._pend=null;z.shotT=Math.max(z.shotT,3)}
  z._hpPrev=z.hp;
  if(z.stunT>0){z.stunT-=dt;continue}
  /* Mi linea de vista la reviso 4 veces por segundo y la guardo:
     de lejos no gasto el fotograma entero mirando tile por tile. */
  z.losT=(z.losT||0)-dt;
  if(z.losT<=0){z.losT=0.25;z.losOk=d<20*T&&armasLineaVista(z.x,z.y-12,P.x,P.y-12)}
  const ve=!!z.losOk;
  if(ve&&d<16*T){z.aggroT=8;z.seenT=0}
  else if(z.aggroT>0){if(ve)z.seenT=0;else{z.seenT+=dt;if(z.seenT>5)z.aggroT=0}}
  /* Disparo a cualquier distancia con linea de vista, en rafagas
     cortas con esperas considerables entre rafaga y rafaga:
     peligroso, pero no una torreta. Pegado a un tile ya no
     disparo: ahi golpeo con el brazo, como cualquier zombi. */
  z.shotT-=dt;
  if(z.aggroT>0&&d>30&&ve&&!P.dead){
   if(z.burst>0){
    if(z.shotT<=0){armasMilitarShoot(z);z.burst--;z.shotT=z.burst>0?0.18:rr(2.8,3.8)}
   }else if(z.shotT<=0){z.burst=3;z.shotT=0}
  }else if(d<=30){z.burst=0;z.shotT=Math.max(z.shotT,1.2)} /* pegado golpeo con el brazo; al separarse espera antes de disparar */
 }
}
function armasLineaVista(x0,y0,x1,y1){
 const pasos=Math.max(1,Math.ceil(Math.hypot(x1-x0,y1-y0)/12));
 for(let i=1;i<pasos;i++){
  const x=x0+(x1-x0)*i/pasos,y=y0+(y1-y0)*i/pasos;
  if(sol(x,y))return false;
 }
 return true;
}
function armasMilitarShoot(z){
 const a=Math.atan2((P.y-12)-(z.y-14),P.x-z.x)+rr(-0.045,0.045);
 /* La bala vive lo que tarda en llegar, este cerca o lejos. */
 _armasBullets.push({x:z.x+Math.cos(a)*16,y:z.y-14+Math.sin(a)*16,
  vx:Math.cos(a)*620,vy:Math.sin(a)*620,
  l:Math.hypot(P.x-z.x,P.y-z.y)/620+0.35});
 z.faceA=a;
 if(typeof playAU==='function')playAU('ametralladora_disparo',0.5);
 for(let i=0;i<3;i++)Pa.push({x:z.x+Math.cos(a)*18,y:z.y-14+Math.sin(a)*18,
  vx:rr(-20,20),vy:rr(-30,-5),l:0.15,c:'#ffd166',s:2,k:'f'});
}
function armasBulletsTick(dt){
 for(let i=_armasBullets.length-1;i>=0;i--){
  const b=_armasBullets[i];b.l-=dt;
  let muere=b.l<=0;
  for(let k=0;k<6&&!muere;k++){b.x+=b.vx*dt/6;b.y+=b.vy*dt/6;if(sol(b.x,b.y))muere=true;
   else if(!godMode&&!P.dead&&Math.hypot(P.x-b.x,(P.y-12)-b.y)<13)break}
  if(!muere&&!godMode&&!P.dead&&Math.hypot(P.x-b.x,(P.y-12)-b.y)<13){
   const dmg=(diff==='FACIL'?6:diff==='DIFICIL'?13:9)*(P.arm?0.75:1)*factorCasco('fuegoArma');
   P.hp-=dmg;P.hu=0.2;if(typeof dmgNum==='function')dmgNum(P.x,P.y-12,dmg,P);
   if(typeof hurtFx==='function')hurtFx(b.x,b.y);
   if(typeof sHurt==='function')sHurt();
   blood(P.x,P.y-12,b.vx,b.vy,5);
   muere=true;
  }
  if(muere)_armasBullets.splice(i,1);
 }
}
/* Al morir el que lleva el arma, la suelta con su municion. */
function armasZombieDown(z){
 if(z.flameGuard&&armasState&&armasState.flame){
  const quedan=Z.filter(o=>o.flameGuard&&!o.dead&&o!==z).length;
  if(!quedan)armasState.flame.guardDead=1;
 }
 if(z.cabanaSpot!==undefined&&armasState&&armasState.cabin)
  armasState.cabin.zDead[z.cabanaSpot]=1;
 if(!z.militar||!z.carrier)return;
 if(armasState)armasState.mil.dead=1;
 Pk.push({x:z.x+10,y:z.y+4,kind:'res',id:'ametralladora',n:1});
 Pk.push({x:z.x-2,y:z.y+12,kind:'res',id:'cascoMilitar',n:1}); /* su casco tambien cae con el */
 Pk.push({x:z.x-12,y:z.y+8,kind:'res',id:'balasLMG',n:armasAmmo('balasLMG')});
}
/* ---------- Bengalas: atraen zombis lejos de mi ---------- */
function armasFlareAt(x,y){
 _armasFlareFx.push({x:x,y:y,t:8});
 for(const z of Z){
  if(z.dead||z.militar)continue;
  if(Math.hypot(z.x-x,z.y-y)<15*T){z.attractX=x;z.attractY=y;z.attractT=8;z.vagaAggro=0}
 }
 if(typeof playAU==='function')playAU('bengala_disparo',0.4);
}
/* ---------- Trampa de fuego del cofre ---------- */
function armasTrapTick(dt){
 if(!armasState||!armasState.flame||!inCave)return;
 const f=armasState.flame;
 if(!f.trapArmed||f.tx<0||curCave.idx!==f.cave)return;
 const d=Math.hypot(P.x-(f.tx*T+16),P.y-(f.ty*T+16));
 if(d<2.4*T){
  f.trapArmed=0;
  if(!godMode&&!P.dead){
   P.hp-=diff==='FACIL'?8:diff==='DIFICIL'?16:12;P.hu=0.3;
   if(typeof ignitePlayer==='function')ignitePlayer();
   if(typeof sHurt==='function')sHurt();
  }
  for(let i=0;i<46;i++)Pa.push({x:f.tx*T+16+rr(-34,34),y:f.ty*T+16+rr(-20,20),
   vx:rr(-60,60),vy:rr(-120,-30),l:rr(0.3,0.8),
   c:['#e8742c','#ffd166','#ff9a3a'][i%3],s:rr(2,5),k:'f'});
  if(typeof playAU==='function')playAU('flame',0.8);
  showSign('¡TRAMPA DE FUEGO!',f.tx*T+16,f.ty*T-10);
 }
}
function armasCampSolid(tx,ty){
 if(!armasState||inCave)return false;
 for(const camp of armasState.flare){
  if(tx>=camp.tx-2&&tx<=camp.tx-1&&ty>=camp.ty-2&&ty<=camp.ty-1)return true;
  if(tx>=camp.tx+2&&tx<=camp.tx+3&&ty>=camp.ty-1&&ty<=camp.ty)return true;
 }
 return false;
}
function armasTick(dt){
 if(!armasState||st!=='play')return;
 armasMilitarTick(dt);
 armasBulletsTick(dt);
 armasTrapTick(dt);
 for(let i=_armasFlareFx.length-1;i>=0;i--){
  _armasFlareFx[i].t-=dt;
  if(_armasFlareFx[i].t<=0)_armasFlareFx.splice(i,1);
 }
 if(typeof cabanaTick==='function')cabanaTick(dt);
}
/* ---------- Interaccion con E ---------- */
function armasCandidates(cand){
 if(!armasState||!P)return;
 const cerca=(tx,ty)=>Math.hypot(tx*T+16-P.x,ty*T+16-P.y);
 if(!inCave){
  for(const camp of armasState.flare){
   if(camp.taken)continue;
   const d=cerca(camp.tx+1,camp.ty);
   if(d<52)cand('bengalas',d,(camp.tx+1)*T+16,camp.ty*T-6,()=>{
    if(!invCanAdd('bengalas')){showSign('INVENTARIO LLENO, DEBES DESCARTAR ALGO',P.x,P.y-44);return}
    camp.taken=1;
    invAdd('bengalas',1);invAdd('bengala',armasAmmo('bengala'));
    P.useT=0.4;P.useKind='pick';sPickup('bengalas');
    itemFeed('bengalas',1);itemFeed('bengala',armasAmmo('bengala'));
    showSign('PISTOLA DE BENGALAS',camp.tx*T+16,camp.ty*T-8);
   });
  }
 }
 if(typeof cabanaCandidates==='function')cabanaCandidates(cand,cerca);
}
/* Si muero con un arma unica, queda donde cai. */
function armasSpawnDeathDrops(where){
 if(!armasState)return;
 for(const d of armasState.deathDrops||[]){
  if((d.where||'surface')!==where)continue;
  if(where==='cave'&&(!curCave||d.cave!==curCave.idx||d.floor!==curFloor))continue;
  if(!Pk.some(p=>p.armasDrop===d.id))Pk.push({x:d.x,y:d.y,kind:'res',id:d.id,n:1,armasDrop:d.id});
 }
}
function armasPickupDrop(pk){
 if(pk&&pk.armasDrop&&armasState)
  armasState.deathDrops=(armasState.deathDrops||[]).filter(o=>o.id!==pk.armasDrop);
}
function armasDeathDrop(){
 if(!armasState)return;
 const where=inSotano?'sotano':inCabana?'cabin':inCave?'cave':'surface';
 for(const id of ARMAS_UNICAS){
  let tengo=false;
  for(let i=0;i<inv.length;i++)if(inv[i]&&inv[i].id===id){inv[i]=null;tengo=true}
  for(let i=0;i<hotbar.length;i++)if(hotbar[i]&&hotbar[i].id===id)hotbar[i]=null;
  if(!tengo)continue;
  const d={id:id,x:P.x+rr(-14,14),y:P.y+rr(2,14),where:where,cave:where==='cave'&&curCave?curCave.idx:-1,floor:where==='cave'?curFloor:1};
  armasState.deathDrops=armasState.deathDrops.filter(o=>o.id!==id);
  armasState.deathDrops.push(d);
  Pk.push({x:d.x,y:d.y,kind:'res',id:id,n:1,armasDrop:id});
 }
 if(typeof syncInv==='function')syncInv();
}
function armasSave(){
 if(armasState&&armasState.cabin){
  armasState.cabin.inside=inSotano?2:inCabana?1:0;
  armasState.cabin.px=P.x;armasState.cabin.py=P.y;
 }
 return armasState?JSON.parse(JSON.stringify(armasState)):null;
}
function armasLoad(d){
 /* Partida vieja sin mi campo: los sitios ya nacieron al
    regenerar el mapa con su semilla; solo vuelvo a sellar la
    cabana encima de lo cargado, porque un arbol guardado de
    antes me tapaba el techo tile a tile. */
 if(!d||typeof d!=='object'){
  armasStampSurface();
  if(typeof cabanaStamp==='function')cabanaStamp();
  return;
 }
 armasState=d;
 if(!armasState.deathDrops)armasState.deathDrops=[];
 armasStampSurface();
 if(typeof cabanaStamp==='function')cabanaStamp();
}
function godSpawnMilitar(){
 if(!godMode||st!=='play')return;
 const a=Math.random()*6.283;
 const z=armasSpawnMilitar(P.x+Math.cos(a)*6*T,P.y+Math.sin(a)*6*T,true);
 z.aggroT=8;
 toast('ZOMBI MILITAR CERCA DE TI');
}
/* ---------- Dibujo de tiles nuevos ---------- */
function paintArmasTile(tx,ty){
 const t=M[ty][tx],x=tx*T,y=ty*T;
 const sueloCabana=()=>{R2(mc,x,y,T,T,hs(tx,ty,71)<0.5?'#8a6a44':'#7d5f3a');
  R2(mc,x,y,T,1,'#4a341e');R2(mc,x,y+15,T,1,'rgba(0,0,0,.25)');
  R2(mc,x+3+(hs(tx,ty,72)*24|0),y+4+(hs(tx,ty,73)*24|0),5,2,'rgba(0,0,0,.2)')};
 if(t===132||t===140||t===152||t===153||t===155){sueloCabana();
  if(t===153){R2(mc,x+4,y+18,22,9,'#5a5548');R2(mc,x+7,y+14,8,6,'#7a7260');
   R2(mc,x+18,y+16,7,5,'#8a4a3a');R2(mc,x+10,y+22,4,3,'#c8c0a8')}
  if(t===140){R2(mc,x+3,y+24,26,6,'#4a341e');R2(mc,x+6,y+25,20,2,'#8a6a44')}
  if(t===155){R2(mc,x+4,y+4,24,24,'#3a2a18');R2(mc,x+6,y+6,20,20,'#241a0e');
   for(let i=0;i<4;i++)R2(mc,x+8,y+8+i*5,16,2,'#6e5136')}
  return}
 if(t===133){ /* pared de cabana: frontal si hay suelo al sur */
  const sur=M[ty+1]&&[132,135,140,152,153,155].includes(M[ty+1][tx]);
  if(sur){R2(mc,x,y,T,6,'#3e2c18');R2(mc,x,y+6,T,20,'#a8845a');
   for(let i=0;i<4;i++)R2(mc,x,y+8+i*5,T,2,'#7a5a38');
   R2(mc,x+2,y+7,3,18,'#8a6a44');R2(mc,x+27,y+7,3,18,'#8a6a44');
   if(hs(tx,ty,74)>0.6)R2(mc,x+10,y+12,9,7,'rgba(30,20,10,.5)');
   R2(mc,x,y+26,T,6,'#33240f')}
  else{R2(mc,x,y,T,T,'#5d4226');R2(mc,x,y,T,3,'#755634');
   for(let k=0;k<3;k++)R2(mc,x+3+(hs(tx,ty,75+k)*24|0),y+6+(hs(tx,ty,78+k)*20|0),6,3,'rgba(0,0,0,.25)')}
  return}
 if(t===134){sueloCabana();
  /* Puerta segun la pared donde vive: en muro vertical va de
     perfil, angosta y pegada al vano; en muro horizontal va
     frontal, ancha mirando al sur. */
  const vert=(M[ty-1]&&M[ty-1][tx]===133)||(M[ty+1]&&M[ty+1][tx]===133);
  if(vert){R2(mc,x+9,y,14,32,'#3e2c18');R2(mc,x+11,y+2,10,28,'#6e4f30');
   R2(mc,x+13,y+2,2,28,'#543c22');R2(mc,x+18,y+2,2,28,'#543c22');
   R2(mc,x+12,y+6,8,2,'#4a341e');R2(mc,x+12,y+24,8,2,'#4a341e');
   R2(mc,x+19,y+15,3,4,'#c8a84a')}
  else{R2(mc,x+3,y+1,26,30,'#4a341e');R2(mc,x+5,y+3,22,26,'#6e4f30');
   for(let i=0;i<3;i++)R2(mc,x+5,y+6+i*8,22,2,'#543c22');
   R2(mc,x+22,y+15,4,4,'#c8a84a')}
  return}
 if(t===135){sueloCabana();
  /* Abierta tambien segun su pared: de perfil la hoja queda
     recostada contra el muro; frontal se abre hacia un lado. */
  const vert=(M[ty-1]&&M[ty-1][tx]===133)||(M[ty+1]&&M[ty+1][tx]===133);
  if(vert){R2(mc,x+9,y,4,32,'#3e2c18');R2(mc,x+21,y,3,32,'rgba(62,44,24,.55)');
   R2(mc,x+13,y+3,8,26,'rgba(110,79,48,.35)')}
  else{R2(mc,x+3,y+1,5,30,'#4a341e');R2(mc,x+8,y+3,4,26,'rgba(110,79,48,.5)')}
  return}
 if(t===136||t===154){sueloCabana();R2(mc,x+2,y+10,28,18,'rgba(0,0,0,.25)');
  R2(mc,x+3,y+6,26,20,'#5d4226');R2(mc,x+3,y+6,26,4,'#7a5a38');
  R2(mc,x+6,y+14,20,2,'#3e2c18');return}
 if(t===137){sueloCabana();R2(mc,x+5,y+2,22,28,'#9aa4a2');R2(mc,x+5,y+2,22,4,'#c4ccc8');
  R2(mc,x+5,y+12,22,2,'#6e7876');R2(mc,x+23,y+6,2,5,'#4c5452');R2(mc,x+23,y+15,2,7,'#4c5452');
  R2(mc,x+8,y+18,7,6,'rgba(122,90,52,.55)');return}
 if(t===138||t===139){sueloCabana();R2(mc,x+3,y+5,26,22,'#4a341e');
  R2(mc,x+5,y+7,22,18,t===139?'#180f06':'#6e5136');
  if(t===138){for(let i=0;i<3;i++)R2(mc,x+5,y+10+i*6,22,2,'#543c22');
   R2(mc,x+13,y+14,6,4,'#2c2c2c');R2(mc,x+15,y+12,2,3,'#8a8a8a')}
  else for(let i=0;i<3;i++)R2(mc,x+8,y+9+i*5,16,2,'#8a6a44');
  return}
 if(t===141){ /* exterior cabana: base del techo en plancha */
  R2(mc,x,y,T,T,'#6b4634');R2(mc,x,y,T,3,'#7d5240');
  for(let i=0;i<4;i++)R2(mc,x+2+i*8,y,3,T,i%2?'rgba(255,220,190,.12)':'rgba(30,16,10,.25)');
  R2(mc,x,y+15,T,2,'rgba(40,22,14,.45)');
  R2(mc,x+4+(hs(tx,ty,81)*20|0),y+5,5,12,'rgba(122,66,34,.5)');
  return}
 if(t===142){R2(mc,x,y,T,T,'#7a5a38');R2(mc,x+4,y+2,24,30,'#4a341e');
  R2(mc,x+6,y+4,20,26,'#65482c');for(let i=0;i<3;i++)R2(mc,x+6,y+8+i*8,20,2,'#4c3820');
  R2(mc,x+21,y+16,4,4,'#c8a84a');R2(mc,x,y,32,4,'#6e3a2c');return}
 if(t===143){ /* carpa rota sobre arena */
  (typeof paintDryGroundBase==='function'?paintDryGroundBase(tx,ty,'sand'):R2(mc,x,y,T,T,'#cfa963'));return}
 if(t===144){(typeof paintDryGroundBase==='function'?paintDryGroundBase(tx,ty,'sand'):R2(mc,x,y,T,T,'#cfa963'));
  R2(mc,x+5,y+18,22,8,'rgba(0,0,0,.18)');
  for(let i=0;i<7;i++){const a=i/7*6.28;R2(mc,x+13+Math.cos(a)*9,y+17+Math.sin(a)*5,6,5,'#7a7268')}
  R2(mc,x+10,y+14,12,8,'#2c2620');R2(mc,x+13,y+16,6,4,'#4a4038');
  R2(mc,x+8,y+20,16,3,'#4a341e');return}
 if(t===145){(typeof paintDryGroundBase==='function'?paintDryGroundBase(tx,ty,'sand'):R2(mc,x,y,T,T,'#cfa963'));return}
 if(t===146){(typeof paintDryGroundBase==='function'?paintDryGroundBase(tx,ty,'sand'):R2(mc,x,y,T,T,'#cfa963'));R2(mc,x+4,y+16,24,12,'rgba(0,0,0,.18)');
  R2(mc,x+5,y+8,20,18,'#8a6a44');R2(mc,x+5,y+8,20,4,'#a8845a');
  R2(mc,x+5,y+16,20,2,'#65482c');R2(mc,x+14,y+8,2,18,'#65482c');
  R2(mc,x+8,y+20,9,5,'#6e8a8c');return}
 if(t===147){(typeof paintDryGroundBase==='function'?paintDryGroundBase(tx,ty,'sand'):R2(mc,x,y,T,T,'#cfa963'));
  R2(mc,x+6,y+20,20,5,'rgba(0,0,0,.2)');
  R2(mc,x+7,y+15,15,5,'#c0392b');R2(mc,x+7,y+15,15,2,'#e74c3c');
  R2(mc,x+22,y+16,5,3,'#3a3d40');R2(mc,x+9,y+20,5,7,'#6e2a20');
  R2(mc,x+24,y+12,3,3,'#ffd166');return}
 if(t===148){ /* piedra con la llave debajo */
  R2(mc,x,y,T,T,'#4a6a3a');R2(mc,x+4,y+16,24,11,'rgba(0,0,0,.25)');
  R2(mc,x+6,y+8,20,16,'#7a7e7c');R2(mc,x+6,y+8,20,5,'#9aa09c');
  R2(mc,x+10,y+14,8,4,'#5c605e');R2(mc,x+20,y+20,5,3,'#c8a84a');return}
 if(t===149){sueloCabana();R2(mc,x+2,y+4,28,10,'#543c22');
  R2(mc,x+3,y+8,20,3,'#6e4f30');R2(mc,x+20,y+7,9,2,'#3a3d40');
  R2(mc,x+12,y+11,4,5,'#3a3d40');R2(mc,x+5,y+6,5,3,'#8a6a44');return}
 if(t===150){sueloCabana();return}
 if(t===151){R2(mc,x,y,T,T,'#7a5a38');R2(mc,x+4,y+5,24,18,'#c8b088');
  R2(mc,x+6,y+8,20,2,'#5d4226');R2(mc,x+6,y+12,16,2,'#5d4226');
  R2(mc,x+6,y+16,18,2,'#5d4226');return}
 R2(mc,x,y,T,T,'#65482c');
}
/* Props altos con orden de profundidad: carpa, bote, cabana. */
function armasDrawables(drawables,cx,cy){
 if(!armasState)return;
 if(!inCave){
  for(const camp of armasState.flare){
   drawables.push({sy:(camp.ty)*T,armasProp:'carpa',camp:camp});
   drawables.push({sy:(camp.ty+1)*T,armasProp:'bote',camp:camp});
   drawables.push({sy:(camp.ty+1)*T,armasProp:'fogata',camp:camp});
   drawables.push({sy:(camp.ty+2)*T,armasProp:'cajas',camp:camp});
   if(!camp.taken)drawables.push({sy:(camp.ty+1)*T,armasProp:'pistola',camp:camp});
  }
  if(armasState.cabin)drawables.push({sy:(armasState.cabin.y+9)*T,armasProp:'cabana',camp:armasState.cabin});
 }else if(inCabana&&armasState.cabin){
  drawables.push({sy:6*T,armasProp:'cadaver',camp:armasState.cabin});
 }
}
function drawArmasProp(d,cx,cy){
 const X2=typeof X!=='undefined'?X:null;if(!X2)return;
 if(d.armasProp==='carpa'){
  const camp=d.camp,x=(camp.tx-2)*T-cx,y=(camp.ty-2)*T-cy;
  const col=camp.color?['#3a6a8c','#5c8cb0','#2a4c66']:['#8c5a2c','#b07c44','#6e4220'];
  X2.fillStyle='rgba(0,0,0,.22)';X2.beginPath();X2.ellipse(x+32,y+58,34,7,0,0,6.3);X2.fill();
  X2.fillStyle=col[2];X2.beginPath();X2.moveTo(x+2,y+58);X2.lineTo(x+32,y+8);X2.lineTo(x+62,y+58);X2.closePath();X2.fill();
  X2.fillStyle=col[0];X2.beginPath();X2.moveTo(x+8,y+58);X2.lineTo(x+32,y+14);X2.lineTo(x+56,y+58);X2.closePath();X2.fill();
  X2.fillStyle=col[1];X2.beginPath();X2.moveTo(x+32,y+14);X2.lineTo(x+56,y+58);X2.lineTo(x+38,y+58);X2.closePath();X2.fill();
  X2.fillStyle='#1c140c';X2.beginPath();X2.moveTo(x+24,y+58);X2.lineTo(x+32,y+34);X2.lineTo(x+41,y+58);X2.closePath();X2.fill();
  /* Rotura de la carpa: un desgarro en el tono de la lona, sin
     cuadrado negro pegado encima. */
  X2.strokeStyle=col[2];X2.lineWidth=2;X2.beginPath();X2.moveTo(x+42,y+30);X2.lineTo(x+47,y+38);X2.lineTo(x+44,y+45);X2.stroke();
  X2.fillStyle=col[1];X2.beginPath();X2.moveTo(x+47,y+38);X2.lineTo(x+52,y+42);X2.lineTo(x+45,y+46);X2.closePath();X2.fill();
  X2.strokeStyle='#4a341e';X2.lineWidth=2;X2.beginPath();X2.moveTo(x+32,y+8);X2.lineTo(x+32,y+2);X2.stroke();
  return;
 }
 if(d.armasProp==='bote'){
  const camp=d.camp,x=(camp.tx+2)*T-cx,y=(camp.ty-1)*T-cy;
  /* Mi canoa es de madera en los dos campamentos: tablones
     marrones con vetas, nada de casco rojo ni azul. */
  const col=camp.color?['#6e4a2a','#8a6238']:['#7d5630','#9a7444'];
  X2.fillStyle='rgba(0,0,0,.22)';X2.beginPath();X2.ellipse(x+32,y+56,36,7,0,0,6.3);X2.fill();
  X2.fillStyle=col[0];X2.beginPath();X2.moveTo(x+2,y+30);X2.lineTo(x+62,y+30);X2.lineTo(x+52,y+54);X2.lineTo(x+14,y+54);X2.closePath();X2.fill();
  X2.fillStyle=col[1];X2.fillRect(x+2,y+30,60,6);
  X2.fillStyle='#8a6a44';X2.fillRect(x+10,y+38,44,4);X2.fillRect(x+16,y+46,32,4);
  X2.fillStyle='rgba(62,40,20,.75)';X2.fillRect(x+8,y+43,48,2);X2.fillRect(x+14,y+51,36,2);
  X2.strokeStyle='rgba(50,32,16,.8)';X2.lineWidth=1.6;
  for(const vx of[18,30,44]){X2.beginPath();X2.moveTo(x+vx,y+37);X2.lineTo(x+vx-3,y+53);X2.stroke()}
  /* Tablon roto del casco, en madera oscura y con forma irregular. */
  X2.fillStyle='#4a3018';X2.beginPath();X2.moveTo(x+39,y+41);X2.lineTo(x+49,y+43);X2.lineTo(x+46,y+49);X2.lineTo(x+40,y+47);X2.closePath();X2.fill();
  X2.strokeStyle='#4a341e';X2.lineWidth=3;X2.beginPath();X2.moveTo(x+30,y+30);X2.lineTo(x+44,y+6);X2.stroke();
  return;
 }
 if(d.armasProp==='fogata'){
  const camp=d.camp,x=camp.tx*T-cx,y=camp.ty*T-cy;
  X2.fillStyle='rgba(0,0,0,.18)';X2.beginPath();X2.ellipse(x+16,y+22,15,5,0,0,6.3);X2.fill();
  for(let i=0;i<7;i++){const a=i/7*6.28;X2.fillStyle='#7a7268';X2.fillRect(x+13+Math.cos(a)*9,y+17+Math.sin(a)*5,6,5)}
  X2.fillStyle='#2c2620';X2.fillRect(x+10,y+14,12,8);
  X2.fillStyle='#4a4038';X2.fillRect(x+13,y+16,6,4);
  X2.fillStyle='#4a341e';X2.fillRect(x+8,y+20,16,3);
  return;
 }
 if(d.armasProp==='cajas'){
  const camp=d.camp;
  for(const[ox,oy]of[[1,1],[-2,1],[3,1]]){
   const x=(camp.tx+ox)*T-cx,y=(camp.ty+oy)*T-cy;
   X2.fillStyle='rgba(0,0,0,.18)';X2.beginPath();X2.ellipse(x+16,y+27,14,4,0,0,6.3);X2.fill();
   X2.fillStyle='#8a6a44';X2.fillRect(x+5,y+8,20,18);
   X2.fillStyle='#a8845a';X2.fillRect(x+5,y+8,20,4);
   X2.fillStyle='#65482c';X2.fillRect(x+5,y+16,20,2);X2.fillRect(x+14,y+8,2,18);
   X2.fillStyle='#6e8a8c';X2.fillRect(x+8,y+20,9,5);
  }
  return;
 }
 if(d.armasProp==='pistola'){
  const camp=d.camp,x=(camp.tx+1)*T-cx,y=camp.ty*T-cy;
  X2.fillStyle='rgba(0,0,0,.2)';X2.beginPath();X2.ellipse(x+16,y+25,11,3,0,0,6.3);X2.fill();
  X2.fillStyle='#c0392b';X2.fillRect(x+7,y+15,15,5);
  X2.fillStyle='#e74c3c';X2.fillRect(x+7,y+15,15,2);
  X2.fillStyle='#3a3d40';X2.fillRect(x+22,y+16,5,3);
  X2.fillStyle='#6e2a20';X2.fillRect(x+9,y+20,5,7);
  X2.fillStyle='#ffd166';X2.fillRect(x+24,y+12,3,3);
  return;
 }
 if(d.armasProp==='cabana'&&typeof drawCabanaExterior==='function'){drawCabanaExterior(cx,cy);return}
 if(d.armasProp==='cadaver'&&typeof drawCadaverCazador==='function'){drawCadaverCazador(cx,cy)}
}
function drawArmasFx(cx,cy){
 if(typeof X==='undefined')return;
 for(const b of _armasBullets){
  X.fillStyle='#ffe9a0';X.fillRect(Math.round(b.x-cx)-3,Math.round(b.y-cy)-1,6,2);
 }
 for(const f of _armasFlareFx){
  const x=f.x-cx,y=f.y-cy,fl=Math.sin(Date.now()/70)*3;
  if(typeof glowLight==='function')glowLight(X,x,y,70+fl,'255,90,60',0.4);
  X.fillStyle='#ff5a3c';X.beginPath();X.arc(x,y,4,0,6.3);X.fill();
  X.fillStyle='#ffd166';X.beginPath();X.arc(x,y-2,2.4,0,6.3);X.fill();
 }
}
/* Casco, chaleco y ametralladora a dos manos sobre mi zombi
   normal de siempre: mismas proporciones, solo el equipo. */
function drawMilitarOverlay(e,sx,sy){
 const hd=(typeof zHead==='function')?zHead(e):{fx:0,fy:1};
 const bob=-Math.abs(Math.sin(e.ph||0))*1.25;
 /* chaleco tactico sobre el torso */
 X.fillStyle='#35452a';X.fillRect(sx-6,sy-20+bob,12,9);
 X.fillStyle='#4a5d3a';X.fillRect(sx-6,sy-20+bob,12,3);
 X.fillStyle='#27331e';X.fillRect(sx-5,sy-15+bob,4,4);X.fillRect(sx+1,sy-15+bob,4,4);
 X.fillStyle='#8a9a6a';X.fillRect(sx-5,sy-15+bob,4,1);X.fillRect(sx+1,sy-15+bob,4,1);
 /* casco verde con borde */
 X.fillStyle='#3e5230';X.beginPath();X.arc(sx+hd.fx*2,sy-29+bob,7.5,Math.PI,0);X.fill();
 X.fillRect(sx-8+hd.fx*2,sy-30+bob,16,3);
 X.fillStyle='#556843';X.beginPath();X.arc(sx-2+hd.fx*2,sy-31+bob,4.5,Math.PI,0);X.fill();
 X.fillStyle='#2c3a22';X.fillRect(sx-8+hd.fx*2,sy-27.5+bob,16,1.6);
 /* ametralladora a dos manos apuntando a donde mira */
 const a=e.faceA!==undefined?e.faceA:Math.PI/2;
 const gx=sx+Math.cos(a)*7,gy=sy-15+bob+Math.sin(a)*4;
 X.save();X.translate(gx,gy);X.rotate(a);
 X.fillStyle='#23272c';X.fillRect(-4,-2.4,20,4.8);
 X.fillStyle='#3a4048';X.fillRect(-4,-2.4,20,1.6);
 X.fillStyle='#171a1e';X.fillRect(14,-1.2,6,2.4);
 X.fillRect(2,2.4,5,6); /* cargador caja */
 X.fillStyle='#2c3138';X.fillRect(2,2.4,5,2);
 X.fillRect(-8,-1.8,5,3.6); /* culata */
 X.restore();
 /* manos sobre el arma */
 X.fillStyle=e.f>0?'#e88a7a':'#9cbc64';
 X.beginPath();X.arc(gx+Math.cos(a)*8,gy+Math.sin(a)*8+2,2.6,0,6.3);X.fill();
 X.beginPath();X.arc(gx-Math.cos(a)*3,gy-Math.sin(a)*3+2.6,2.6,0,6.3);X.fill();
 if(e.stunT>0){ /* estrellitas de aturdido */
  X.fillStyle='#ffd166';X.font='700 9px Oswald,sans-serif';X.textAlign='center';
  const t=Date.now()/300;
  for(let i=0;i<3;i++)X.fillText('✦',sx+Math.cos(t+i*2.1)*9,sy-38+bob+Math.sin(t+i*2.1)*3);
 }
}
