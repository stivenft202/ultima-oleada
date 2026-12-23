/* aranas.js — Mis arañas enemigas de bioma y cueva.
   Solo dos tipos, los que elegí en el formulario: la Madre de
   pantano (grande sin ser gigante, mucha vida, salto sorpresa y
   veneno fuerte) y la Araña de arena (mediana, rápida, emboscada
   enterrada, escupe veneno y telaraña que frena). Salen solas,
   todo el día, solo atacan si me acerco, y su nido sale de la
   semilla: misma semilla, mismo reparto. Si mueren vuelven al
   día siguiente, nunca pegadas a mi base. */
const ARANA_TIPOS={
 madre:{n:'Madre de pantano',r:8.5,esc:.625,
  hp:{FACIL:150,NORMAL:210,DIFICIL:300},
  dmg:{FACIL:10,NORMAL:14,DIFICIL:20},
  veneno:{FACIL:6,NORMAL:9,DIFICIL:14},
  velCamina:34,velCorre:64,aggro:155,leash:540,
  cuerpo:'#8d99a0',cuerpoOsc:'#5d686e',pata:'#6d7a80',ojo:'#7ff2e2',
  claro:'#c3ced2',borde:'#39434a',banda:'#46525a',mancha:'#aebbc0'},
 arena:{n:'Araña de arena',r:6.5,esc:.5,
  hp:{FACIL:70,NORMAL:95,DIFICIL:140},
  dmg:{FACIL:7,NORMAL:10,DIFICIL:15},
  veneno:{FACIL:3,NORMAL:5,DIFICIL:8},
  escupitajo:{FACIL:5,NORMAL:7,DIFICIL:11},
  velCamina:48,velCorre:98,aggro:132,leash:390,
  cuerpo:'#c8a468',cuerpoOsc:'#96733e',pata:'#a9824c',ojo:'#ffb03a',
  claro:'#ecd3a0',borde:'#5e431f',banda:'#7a5a2c',mancha:'#b28c52'}};
let Aranas=[],AranaNidos=null,AranaProy=[];
let aranasState={muertas:{}};
let _aranaCuevaKey='';
function aranaDiff(){return (typeof diff!=='undefined'&&ARANA_TIPOS.madre.hp[diff])?diff:'NORMAL'}
function aranaRng(semilla){let a=semilla>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function aranaAbsMin(){return ((typeof survDay!=='undefined'?survDay:1)-1)*1440+(typeof gameMin!=='undefined'?gameMin:0)}
/* Mi veneno de araña usa el mismo sistema del velo gris: 1 de vida
   por segundo durante el total según tipo y dificultad. El
   antídoto y el botiquín grande lo curan igual que el otro. */
function aranaEnvenenar(total){
 if(typeof godMode!=='undefined'&&godMode)return;
 P.poisonT=Math.max(P.poisonT||0,total);P.poisonDps=1;P._poisonFxT=0;
 const hb=document.getElementById('hpb');
 if(hb&&hb.parentElement)hb.parentElement.classList.add('poison-flash');
}
/* ---------- Nidos por semilla ---------- */
/* Biomas: 1 desierto, 3 jungla, 4 bosque, 5 pantano. Cuotas por
   tipo y bioma; el punto exacto lo sortea la semilla del mapa. */
const ARANA_CUOTAS=[['madre',5,9],['madre',3,7],['madre',4,4],
 ['arena',1,11],['arena',4,7],['arena',3,3]];
function aranaPuntoLibre(x,y){
 const tx=Math.floor(x/T),ty=Math.floor(y/T);
 if(tx<2||ty<2||tx>=MW-2||ty>=MH-2)return false;
 if(!WALK_T.includes(M[ty][tx]))return false;
 if(typeof waterPx==='function'&&waterPx(x,y))return false;
 if(typeof blk==='function'&&blk(x,y))return false;
 if(typeof insidePlayerBase==='function'&&insidePlayerBase(tx,ty))return false;
 return true;
}
function aranaGenerarNidos(){
 if(AranaNidos||typeof BM==='undefined'||!BM||typeof M==='undefined'||!M)return;
 const rng=aranaRng(((typeof mapSeed!=='undefined'?mapSeed:7)*2654435761^0xA12A9A)>>>0);
 const nidos=[];
 const sx=(typeof initialSpawnTX!=='undefined'&&initialSpawnTX!==null)?initialSpawnTX*T:0;
 const sy=(typeof initialSpawnTY!=='undefined'&&initialSpawnTY!==null)?initialSpawnTY*T:0;
 for(const [tipo,bioma,cuota] of ARANA_CUOTAS){
  let puestas=0;
  for(let intento=0;intento<cuota*260&&puestas<cuota;intento++){
   const tx=2+Math.floor(rng()*(MW-4)),ty=2+Math.floor(rng()*(MH-4));
   if(BM[ty*MW+tx]!==bioma)continue;
   const x=tx*T+16,y=ty*T+16;
   if(Math.hypot(x-sx,y-sy)<26*T)continue; /* lejos de donde nazco */
   if(nidos.some(n=>Math.hypot(n.x-x,n.y-y)<17*T))continue; /* solas, sin monton */
   if(!aranaPuntoLibre(x,y))continue;
   nidos.push({id:'sup:'+tipo+':'+bioma+':'+puestas,tipo,x,y,cueva:-1});
   puestas++;
  }
 }
 AranaNidos=nidos;
}
/* En cueva y mazmorra anidan 1-3 según la semilla de esa cueva,
   lejos de la escalera para no caer encima al entrar. */
function aranaNidosCueva(){
 if(!inCave||!curCave)return [];
 const clave=curCave.idx+':'+curFloor;
 if(_aranaCuevaKey===clave&&AranaNidos&&AranaNidos._cueva)return AranaNidos._cueva;
 const rng=aranaRng(((typeof mapSeed!=='undefined'?mapSeed:7)*40503^curCave.idx*7919^curFloor*104729)>>>0);
 const total=1+Math.floor(rng()*3),nidos=[];
 for(let i=0;i<total;i++){
  for(let intento=0;intento<400;intento++){
   const tx=2+Math.floor(rng()*(MW-4)),ty=2+Math.floor(rng()*(MH-4));
   const x=tx*T+16,y=ty*T+16;
   if(Math.hypot(x-P.x,y-P.y)<11*T)continue;
   if(nidos.some(n=>Math.hypot(n.x-x,n.y-y)<13*T))continue;
   if(!aranaPuntoLibre(x,y))continue;
   nidos.push({id:'cueva:'+clave+':'+i,tipo:rng()<.45?'madre':'arena',x,y,cueva:curCave.idx});
   break;
  }
 }
 _aranaCuevaKey=clave;
 if(!AranaNidos)AranaNidos=[];
 AranaNidos._cueva=nidos;
 return nidos;
}
function aranaNueva(nido){
 const c=ARANA_TIPOS[nido.tipo],d=aranaDiff();
 return {id:nido.id,tipo:nido.tipo,x:nido.x,y:nido.y,hx:nido.x,hy:nido.y,
  hp:c.hp[d],hpMax:c.hp[d],dir:Math.random()*6.283,fase:Math.random()*6.283,
  estado:nido.tipo==='arena'&&nido.cueva<0?'enterrada':'idle',t:1+Math.random()*2,
  atkT:0,spitT:1.5,saltoCd:0,saltoT:0,saltoDe:null,saltoA:null,flash:0,muertaT:0,muerta:false,
  vel:0,aggro:false,gritoT:0};
}
function aranaSincronizar(){
 const enCueva=typeof inCave!=='undefined'&&inCave;
 if(!enCueva)aranaGenerarNidos();
 const nidos=enCueva?aranaNidosCueva():(AranaNidos||[]);
 const ahora=aranaAbsMin();
 for(const nido of nidos){
  if(Aranas.some(a=>a.id===nido.id&&!a.muerta))continue;
  const vuelve=aranasState.muertas[nido.id];
  if(vuelve&&ahora<vuelve)continue; /* muerta hasta manana: el cadaver no revive al desvanecerse */
  Aranas=Aranas.filter(a=>!(a.id===nido.id&&a.muerta)); /* cumplido el dia, retiro el cadaver antes de que nazca la nueva */
  if(typeof insidePlayerBase==='function'&&insidePlayerBase(Math.floor(nido.x/T),Math.floor(nido.y/T)))continue; /* nido dentro de base cerrada: no nace hasta abrirla */
  if(Math.hypot(P.x-nido.x,P.y-nido.y)<170)continue; /* nunca encima de mi; la enterrada nace oculta */
  if(typeof placedBeds!=='undefined'&&placedBeds.some(b=>Math.hypot(b.tx*T-nido.x,b.ty*T-nido.y)<12*T))continue; /* ni junto a mi cama/base */
  delete aranasState.muertas[nido.id];
  Aranas.push(aranaNueva(nido));
 }
 /* Las de la otra zona se retiran sin morir: vuelven a su nido. */
 Aranas=Aranas.filter(a=>nidos.some(n=>n.id===a.id)||a.muertaT>0);
}
/* ---------- Colisiones ---------- */
/* No se montan en objetos: pruebo las cuatro esquinas de su cuerpo
   contra la misma solidez que usa mi personaje (muros, arboles,
   cajas, fogatas, mesas, camas, hongos...) y separo araña de
   araña para que tampoco se apilen entre ellas. */
function aranaBloqueada(x,y,r){
 const o=r*.62;
 const puntos=[[x-o,y-o*.6],[x+o,y-o*.6],[x-o,y+o*.6],[x+o,y+o*.6],[x,y]];
 /* Arboles y plantitas bloquean el tile entero, no solo el tronco:
    con solo el tronco me cruzaba por la copa y parecia que caminaba
    encima del arbol. Incluyo palmera, frondoso, pino, platanera,
    bambu, cactus, pantano, seco y clasico, mas arbusto, flores,
    jardinera y el arbusto de bayas. */
 for(const [px,py] of puntos){
  const tx=Math.floor(px/T),ty=Math.floor(py/T);
  const t=(typeof M!=='undefined'&&M[ty])?M[ty][tx]:0;
  if([3,6,7,21,22,23,30,31,33,42,53,100,107].includes(t))return true;
  if(typeof arbustoBayaSolidAt==='function'&&arbustoBayaSolidAt(tx,ty))return true; /* conjunto cacheado: escanear miles de nodos por punto me costaba milisegundos */
  if(typeof solP==='function'&&solP(px,py))return true;
  if(typeof blk==='function'&&blk(px,py))return true;
 }
 return false;
}
function aranaMover(a,vx,vy,vel,dt){
 /* Ejes por separado y desvio a los lados: rodea el obstaculo en
    vez de quedarse empujando contra el. */
 const intentos=[[vx,vy],[vx,0],[0,vy]];
 const giro=.8,co=Math.cos(giro),si=Math.sin(giro);
 intentos.push([vx*co-vy*si,vx*si+vy*co],[vx*co+vy*si,-vx*si+vy*co]);
 const r=ARANA_TIPOS[a.tipo].r;
 for(const [dx,dy] of intentos){
  const m=Math.hypot(dx,dy);if(m<.01)continue;
  const nx=a.x+dx/m*vel*dt,ny=a.y+dy/m*vel*dt;
  if(aranaBloqueada(nx,ny,r))continue;
  let choca=false;
  for(const o of Aranas){if(o!==a&&!o.muerta&&Math.hypot(o.x-nx,o.y-ny)<r+ARANA_TIPOS[o.tipo].r+4){choca=true;break}}
  if(choca)continue;
  a.x=nx;a.y=ny;a.dir=Math.atan2(dy,dx);a.vel=vel;return true;
 }
 a.vel=0;return false;
}
/* ---------- Sonidos ---------- */
/* Patitas en loop con crossfade ya horneado en el archivo; un solo
   loop para la araña que se mueve mas cerca, volumen por distancia
   y velocidad de reproduccion segun camine o corra. */
let _aranaLoop=null,_aranaGritoT=0;
function aranaSonido(clave,vol){
 try{if(typeof mute!=='undefined'&&mute)return;
  if(typeof playAU==='function')playAU(clave,vol)}catch(e){}
}
function aranaLoopTick(){
 try{
  if(typeof mute!=='undefined'&&mute){if(_aranaLoop&&!_aranaLoop.paused)_aranaLoop.pause();return}
  let mejor=null,bd=1e9;
  for(const a of Aranas){if(a.muerta||a.vel<8||a.estado==='enterrada')continue;
   const d=Math.hypot(a.x-P.x,a.y-P.y);if(d<bd){bd=d;mejor=a}}
  if(!mejor||bd>430){if(_aranaLoop&&!_aranaLoop.paused)_aranaLoop.pause();return}
  if(!_aranaLoop){_aranaLoop=new Audio('assets/audio/sounds/arana_pasos_loop.ogg');
   _aranaLoop.loop=true;_aranaLoop.preload='auto'}
  const v=(typeof vol!=='undefined'?vol:1)*Math.max(0,1-bd/430)*.5;
  _aranaLoop.volume=Math.min(1,v);
  _aranaLoop.playbackRate=mejor.vel>70?1.3:.85;
  if(_aranaLoop.paused){const p=_aranaLoop.play();if(p&&p.catch)p.catch(()=>{})}
 }catch(e){}
}
/* ---------- Combate ---------- */
function aranaHerir(a,dmg,kx,ky){
 if(a.muerta)return false;
 a.hp-=dmg;a.flash=.12;a.aggro=true;
 if(a.estado==='enterrada')a.estado='emerge',a.t=.35;
 dmgNum(a.x,a.y-16,dmg,a);
 if(kx||ky){const nx=a.x+kx,ny=a.y+ky;
  if(!aranaBloqueada(nx,ny,ARANA_TIPOS[a.tipo].r)){a.x=nx;a.y=ny}}
 if(a.hp<=0)aranaMorir(a);
 return true;
}
function aranaMorir(a){
 a.muerta=true;a.muertaT=2.6;a.hp=0;a.vel=0;
 aranasState.muertas[a.id]=aranaAbsMin()+1440; /* vuelve manana */
 const d=Math.hypot(a.x-P.x,a.y-P.y);
 aranaSonido('aranaMuerte',Math.max(.15,1-d/500));
 /* Botin: telarana y veneno como materiales, y a veces algo raro. */
 const suelta=(id,n)=>Pk.push({x:a.x+rr(-12,12),y:a.y+rr(-4,10),kind:'res',id,n});
 suelta('telarana',a.tipo==='madre'?2+((Math.random()*2)|0):1);
 if(Math.random()<(a.tipo==='madre'?.85:.6))suelta('venenoArana',1);
 if(Math.random()<.12)suelta(Math.random()<.5?'antidoto':'med2',1);
 if(typeof kills!=='undefined')kills++;
}
function aranaMeleeHit(mid){
 let best=null,bd=1e9;
 const rango=(typeof MELEE_RANGE!=='undefined'&&MELEE_RANGE[mid])||40;
 for(const a of Aranas){if(a.muerta)continue;
  const d=Math.hypot(a.x-P.x,(a.y-6)-(P.y-12));
  if(d<rango+ARANA_TIPOS[a.tipo].r){
   let da=Math.abs(Math.atan2((a.y-6)-(P.y-12),a.x-P.x)-aim);
   if(da>Math.PI)da=2*Math.PI-da;
   if(da<Math.PI/3&&d<bd){bd=d;best=a}}}
 if(!best)return false;
 return aranaHerir(best,(typeof MELEE_DMG!=='undefined'&&MELEE_DMG[mid])||12,
  Math.cos(aim)*9,Math.sin(aim)*9);
}
function aranaPunchHit(){
 let best=null,bd=1e9;
 for(const a of Aranas){if(a.muerta)continue;
  const d=Math.hypot(a.x-P.x,(a.y-6)-(P.y-12));
  if(d<PUNCH_RANGE+ARANA_TIPOS[a.tipo].r){
   let da=Math.abs(Math.atan2((a.y-6)-(P.y-12),a.x-P.x)-aim);
   if(da>Math.PI)da=2*Math.PI-da;
   if(da<Math.PI/3&&d<bd){bd=d;best=a}}}
 if(!best)return false;
 playAU('punch2');
 return aranaHerir(best,PUNCH_DMG,Math.cos(aim)*8,Math.sin(aim)*8);
}
function aranaBulletHit(b){
 for(const a of Aranas){if(a.muerta||a.estado==='enterrada')continue;
  const dx=a.x-b.x,dy=(a.y-4)-b.y,r=ARANA_TIPOS[a.tipo].r;
  if((dx/(r+6))**2+(dy/(r+12))**2<1)return aranaHerir(a,b.dmg||10,0,0)}
 return false;
}
function aranaMorder(a){
 const c=ARANA_TIPOS[a.tipo],d=aranaDiff();
 a.atkT=a.tipo==='madre'?1.7:1.25;a.estado='ataca';a.t=.32;
 const dist=Math.hypot(a.x-P.x,a.y-P.y);
 const ahora=performance.now();
 if(ahora-_aranaGritoT>900){_aranaGritoT=ahora;
  aranaSonido('aranaAtaque',Math.max(.2,1-dist/480))}
 if(typeof godMode!=='undefined'&&godMode)return;
 if(typeof calmMode!=='undefined'&&calmMode)return;
 if(P.dead||P.dying)return;
 P.hp-=c.dmg[d]*factorPechera();P.hu=Math.max(P.hu,.22);
 dmgNum(P.x,P.y-14,c.dmg[d]*factorPechera(),P);
 if(typeof sHurt==='function')sHurt();
 aranaEnvenenar(c.veneno[d]);
}
/* ---------- IA ---------- */
function aranasTick(dt){
 if(!P||P.dead)return;
 if(typeof st!=='undefined'&&st!=='play')return;
 aranaSincronizar();
 if(P.webT>0)P.webT=Math.max(0,P.webT-dt);
 for(let i=AranaProy.length-1;i>=0;i--){
  const p=AranaProy[i];p.x+=p.vx*dt;p.y+=p.vy*dt;p.vida-=dt;
  let muere=p.vida<=0||aranaBloqueada(p.x,p.y,4);
  if(!muere&&Math.hypot(p.x-P.x,p.y-(P.y-10))<15){
   muere=true;
   if(p.kind==='telarana'){P.webT=2.6} /* sin texto: la telarana frenando ya se ve */
   else{const c=ARANA_TIPOS.arena,d=aranaDiff();
    if(!(typeof godMode!=='undefined'&&godMode)&&!P.dead){
     P.hp-=c.escupitajo[d];P.hu=Math.max(P.hu,.2);
     dmgNum(P.x,P.y-14,c.escupitajo[d],P);
     if(typeof sHurt==='function')sHurt();
     aranaEnvenenar(c.veneno[d])}}
  }
  if(muere)AranaProy.splice(i,1);
 }
 for(const a of Aranas){
  if(a.muerta){a.muertaT-=dt;a.vel=0;continue}
  const c=ARANA_TIPOS[a.tipo];
  a.flash=Math.max(0,a.flash-dt);a.atkT=Math.max(0,a.atkT-dt);a.saltoCd=Math.max(0,(a.saltoCd||0)-dt);
  a.spitT=Math.max(0,a.spitT-dt);a.vel=0;
  const dP=Math.hypot(P.x-a.x,P.y-a.y);
  const dNido=Math.hypot(a.hx-a.x,a.hy-a.y);
  if(dP>900&&!a.aggro)continue; /* IA barata lejos */
  /* Solo ataca si me acerco, o si la heri. */
  if(!a.aggro&&dP<c.aggro&&a.estado!=='enterrada')a.aggro=true;
  if(a.aggro&&(dP>c.leash||dNido>c.leash+160))a.aggro=false;
  if(a.estado==='enterrada'){
   if(dP<122||a.aggro){a.estado='emerge';a.t=.4;a.aggro=true;
    const ahora=performance.now();
    if(ahora-_aranaGritoT>900){_aranaGritoT=ahora;aranaSonido('aranaAtaque',.7)}}
   continue;
  }
  if(a.estado==='emerge'){a.t-=dt;if(a.t<=0)a.estado='persigue';continue}
  if(a.estado==='ataca'){a.t-=dt;a.dir=Math.atan2(P.y-a.y,P.x-a.x);
   if(a.t<=0)a.estado=a.aggro?'persigue':'idle';continue}
  if(a.estado==='salta'){
   a.saltoT+=dt/.42;const k=Math.min(1,a.saltoT);
   const nx=a.saltoDe[0]+(a.saltoA[0]-a.saltoDe[0])*k;
   const ny=a.saltoDe[1]+(a.saltoA[1]-a.saltoDe[1])*k;
   /* En el salto tampoco caigo encima de otra arana. */
   if(!aranaBloqueada(nx,ny,c.r)&&!Aranas.some(o=>o!==a&&!o.muerta&&Math.hypot(o.x-nx,o.y-ny)<18)){a.x=nx;a.y=ny}
   a.vel=c.velCorre*1.8;a.fase+=dt*22;
   if(k>=1){a.estado='persigue';
    if(Math.hypot(P.x-a.x,P.y-a.y)<46&&a.atkT<=0)aranaMorder(a)}
   continue;
  }
  if(a.estado==='preparaSalto'){a.t-=dt;a.dir=Math.atan2(P.y-a.y,P.x-a.x);
   if(a.t<=0){a.estado='salta';a.saltoT=0;a.saltoCd=2.6;
    a.saltoDe=[a.x,a.y];
    const m=Math.hypot(P.x-a.x,P.y-a.y)||1;
    a.saltoA=[a.x+(P.x-a.x)/m*Math.max(0,Math.min(m-26,150)),a.y+(P.y-a.y)/m*Math.max(0,Math.min(m-26,150))]}
   continue;
  }
  if(a.aggro){
   a.dir=Math.atan2(P.y-a.y,P.x-a.x);
   /* Madre: salto sorpresa cuando estoy a media distancia. */
   if(a.tipo==='madre'&&dP>74&&dP<205&&a.saltoCd<=0){
    a.estado='preparaSalto';a.t=.36;continue;
   }
   /* Arena: escupe veneno o telarana a distancia, alternando. */
   if(a.tipo==='arena'&&dP>86&&dP<265&&a.spitT<=0){
    a.spitT=2.3;a.estado='ataca';a.t=.3;
    const kind=a._webNext?'telarana':'veneno';a._webNext=!a._webNext;
    const sp=265,lead=.32;
    const tx=P.x+(P._vx||0)*lead,ty=(P.y-10)+(P._vy||0)*lead;
    const m=Math.hypot(tx-a.x,ty-a.y)||1;
    AranaProy.push({x:a.x,y:a.y-8,vx:(tx-a.x)/m*sp,vy:(ty-a.y)/m*sp,
     vida:1.15,kind});
    aranaSonido('aranaEscupir',Math.max(.2,1-dP/480));
    continue;
   }
   if(dP<c.r+21){if(a.atkT<=0)aranaMorder(a);
    if(dP<c.r+13&&dP>0){const nx=a.x-(P.x-a.x)/dP*2.2,ny=a.y-(P.y-a.y)/dP*2.2;
     if(!aranaBloqueada(nx,ny,c.r)){a.x=nx;a.y=ny}}}
   else aranaMover(a,(P.x-a.x)/dP,(P.y-a.y)/dP,c.velCorre,dt);
   a.fase+=dt*(a.vel>70?17:12);
   continue;
  }
  /* En calma: idle y paseos cortos alrededor de su nido. */
  a.t-=dt;
  if(a.estado==='idle'){
   a.fase+=dt*1.6;
   if(a.t<=0){a.estado='camina';a.t=1.4+Math.random()*2.4;
    a.dir=Math.random()*6.283}
  }else{
   if(dNido>105)a.dir=Math.atan2(a.hy-a.y,a.hx-a.x);
   if(!aranaMover(a,Math.cos(a.dir),Math.sin(a.dir),c.velCamina,dt)){
    a.dir+=2.2+Math.random();a.t=Math.min(a.t,.6)}
   a.fase+=dt*9;
   if(a.t<=0){a.estado=a.tipo==='arena'&&Math.random()<.4?'enterrada':'idle';
    a.t=1.2+Math.random()*2.6}
  }
 }
 aranaLoopTick();
}
/* ---------- Dibujo ---------- */
/* Cuerpo por codigo con 8 patas articuladas: la fase de la marcha
   mueve las patas de verdad y el giro sigue la direccion, asi
   idle, caminar, correr y atacar se leen sin deslizarse. */
function drawAranaWeb(cx,cy,x,y,r,alfa){
 X.save();X.globalAlpha=alfa;X.strokeStyle='#e8e8ee';X.lineWidth=1;
 const px=x-cx,py=y-cy;
 for(let i=0;i<8;i++){const an=i*Math.PI/4+.4;
  X.beginPath();X.moveTo(px,py);
  X.lineTo(px+Math.cos(an)*r,py+Math.sin(an)*r*.62);X.stroke()}
 for(const rr of[r*.38,r*.66,r*.92]){
  X.beginPath();
  for(let i=0;i<=8;i++){const an=(i%8)*Math.PI/4+.4;
   const rad=rr*(i%2?.84:1);
   const qx=px+Math.cos(an)*rad,qy=py+Math.sin(an)*rad*.62;
   i?X.lineTo(qx,qy):X.moveTo(qx,qy)}
  X.stroke()}
 X.restore();
}
function drawAranas(cx,cy,dl,solo){
 const t=Date.now()/1000;
 /* Telaranas decorativas en cada nido visible. */
 if(solo&&solo!=='ambiente'){/* en orden de profundidad solo dibujo esta arana */}else{
 const enCueva=typeof inCave!=='undefined'&&inCave;
 const nidos=enCueva?(AranaNidos&&AranaNidos._cueva||[]):(AranaNidos||[]);
 for(const n of nidos){
  if(Math.abs(n.x-cx-VW/2)>VW/2+90||Math.abs(n.y-cy-VH/2)>VH/2+90)continue;
  drawAranaWeb(cx,cy,n.x,n.y,22,.30);
 }
 for(const p of AranaProy){
  const x=Math.round(p.x-cx),y=Math.round(p.y-cy);
  X.fillStyle=p.kind==='telarana'?'rgba(240,240,246,.95)':'rgba(96,205,64,.95)';
  X.beginPath();X.arc(x,y,p.kind==='telarana'?5:4,0,6.3);X.fill();
  X.fillStyle='rgba(255,255,255,.75)';X.fillRect(x-2,y-2,2,2);
 }
 }
 const orden=solo==='ambiente'?[]:solo?[solo]:[...Aranas].sort((a,b)=>a.y-b.y);
 for(const a of orden){
  const c=ARANA_TIPOS[a.tipo];
  const x=a.x-cx,y=a.y-cy;
  if(x<-70||x>VW+70||y<-70||y>VH+70)continue;
  const muerta=a.muerta;if(muerta&&a.muertaT<=0)continue;
  const alfa=muerta?Math.min(1,a.muertaT):1-dl.dark*.35;
  /* Sombra suave en dos capas; en el salto se achica al subir. */
  const saltoK=a.estado==='salta'?Math.sin(Math.min(1,a.saltoT)*Math.PI):0;
  X.save();
  X.globalAlpha=alfa*.16;X.fillStyle='#000';X.beginPath();
  X.ellipse(x,y+10,c.r*(1.45-saltoK*.5),c.r*.55*(1-saltoK*.4),0,0,6.3);X.fill();
  X.globalAlpha=alfa*.30;X.beginPath();
  X.ellipse(x,y+9,c.r*(1.12-saltoK*.4),c.r*.40*(1-saltoK*.4),0,0,6.3);X.fill();
  X.restore();
  if(a.estado==='enterrada'){
   /* Emboscada: monticulo con capas, granos, piedritas y grietas;
      solo se le ven los ojos brillando. */
   X.save();X.globalAlpha=alfa;X.translate(x,y+2);X.scale(.5,.5);X.translate(-x,-(y+2));
   X.fillStyle='#96733e';X.beginPath();X.ellipse(x,y+4,19,9,0,0,6.3);X.fill();
   X.fillStyle='#b28c52';X.beginPath();X.ellipse(x,y+2,16,7.5,0,0,6.3);X.fill();
   X.fillStyle='#c8a468';X.beginPath();X.ellipse(x-1,y,12.5,6,0,0,6.3);X.fill();
   X.fillStyle='#e2c184';X.beginPath();X.ellipse(x-3,y-2,7.5,3.4,-.25,0,6.3);X.fill();
   X.strokeStyle='rgba(94,67,31,.75)';X.lineWidth=1.1;X.lineCap='round';
   for(const [gx,gy,gx2,gy2] of[[-13,5,-7,3],[8,6,14,4],[-4,7,1,5],[11,1,15,-1]]){
    X.beginPath();X.moveTo(x+gx,y+gy);X.lineTo(x+gx2,y+gy2);X.stroke()}
   for(const [gx,gy,gr,gc] of[[-11,1,1.6,'#8a6a3c'],[10,3,1.9,'#7a5a2c'],
    [-6,6,1.3,'#ecd3a0'],[5,-3,1.2,'#8a6a3c'],[13,-2,1.4,'#a9824c'],
    [-15,4,1.2,'#a9824c'],[2,6,1.1,'#ecd3a0']]){
    X.fillStyle=gc;X.beginPath();X.arc(x+gx,y+gy,gr,0,6.3);X.fill()}
   const parpadeo=Math.sin(t*1.7+a.fase)>-.92?1:.15;
   X.fillStyle='rgba(255,176,58,.28)';
   X.beginPath();X.arc(x-3.5,y-2,4.6,0,6.3);X.arc(x+3.5,y-2,4.6,0,6.3);X.fill();
   X.fillStyle=c.ojo;
   X.fillRect(x-5,y-3.4,3,3*parpadeo);X.fillRect(x+2,y-3.4,3,3*parpadeo);
   X.fillStyle='#fff3d6';
   X.fillRect(x-4.2,y-3,1.1,1.1*parpadeo);X.fillRect(x+2.8,y-3,1.1,1.1*parpadeo);
   X.restore();continue;
  }
  const emergeK=a.estado==='emerge'?1-a.t/.4:1;
  const atacaK=a.estado==='ataca'||a.estado==='preparaSalto'?1:0;
  const esc=c.esc*(0.55+0.45*emergeK)*(1+saltoK*.22);
  const bob=a.vel>8?Math.abs(Math.sin(a.fase))*-1.6:Math.sin(t*2.2+a.fase)*.7;
  X.save();X.globalAlpha=alfa;
  X.translate(x,y+bob-saltoK*17);
  X.rotate(a.dir+Math.PI/2);
  X.scale(esc,esc*(muerta?.72:1));
  if(a.flash>0){X.shadowColor='#fff';X.shadowBlur=9}
  /* Patas: dos segmentos con franjas claras/oscuras y articulacion
     marcada en la rodilla; la marcha alternada no cambia. */
  X.lineCap='round';
  const banda=(x1,y1,x2,y2,w)=>{
   const n=4;
   for(let s=0;s<n;s++){
    X.strokeStyle=s%2?c.banda:c.pata;X.lineWidth=w;
    X.beginPath();
    X.moveTo(x1+(x2-x1)*s/n,y1+(y2-y1)*s/n);
    X.lineTo(x1+(x2-x1)*(s+1)/n,y1+(y2-y1)*(s+1)/n);X.stroke()}
  };
  for(const lado of[-1,1])for(let k=0;k<4;k++){
   const baseY=-7+k*5.2;
   const paso=muerta?0:Math.sin(a.fase+((k+(lado>0?1:0))%2)*Math.PI+k*.55);
   const alcance=17+Math.abs(k-1.5)*1.6+(atacaK&&k===0?4:0);
   const rodillaX=lado*(10+paso*1.8),rodillaY=baseY-4.5+paso*2.6;
   const pieX=lado*alcance,pieY=baseY+3.5+paso*5.2-(atacaK&&k===0?7:0);
   /* Contorno oscuro debajo para que la pata se lea sobre el suelo. */
   X.strokeStyle=c.borde;X.lineWidth=4.6;
   X.beginPath();X.moveTo(lado*5,baseY);
   X.lineTo(rodillaX,rodillaY);X.lineTo(pieX,pieY);X.stroke();
   banda(lado*5,baseY,rodillaX,rodillaY,3.3);
   banda(rodillaX,rodillaY,pieX,pieY,2.5);
   /* Rodilla: bolita con brillo; pie: garrita oscura. */
   X.fillStyle=c.banda;X.beginPath();X.arc(rodillaX,rodillaY,2.1,0,6.3);X.fill();
   X.fillStyle=c.claro;X.beginPath();
   X.arc(rodillaX-.6,rodillaY-.7,.8,0,6.3);X.fill();
   X.strokeStyle=c.borde;X.lineWidth=1.6;
   X.beginPath();X.moveTo(pieX,pieY);
   X.lineTo(pieX+lado*2.2,pieY+1.6);X.stroke();
  }
  /* Abdomen con volumen: degradado, contorno, textura propia de
     cada tipo y pelos cortos en el borde. Al caminar se aplasta
     un poquito, como si pesara. */
  const abdR=a.tipo==='madre'?13.5:10.5;
  const aplasta=a.vel>8&&!muerta?1+Math.sin(a.fase*2)*.045:1;
  X.save();X.translate(0,10.5);X.scale(2-aplasta,aplasta);X.translate(0,-10.5);
  const grad=X.createRadialGradient(-abdR*.35,10.5-abdR*.45,abdR*.2,
   0,10.5,abdR*1.25);
  grad.addColorStop(0,c.claro);grad.addColorStop(.55,c.cuerpo);
  grad.addColorStop(1,c.cuerpoOsc);
  X.fillStyle=grad;X.beginPath();
  X.ellipse(0,10.5,abdR,abdR*1.12,0,0,6.3);X.fill();
  X.strokeStyle=c.borde;X.lineWidth=1.5;X.stroke();
  if(a.tipo==='madre'){
   /* Manchas irregulares del saco, claras y oscuras mezcladas. */
   for(const [mx,my,mr,mc] of[[-6,5,3.6,'rgba(226,236,238,.75)'],
    [5,8,4.2,'rgba(226,236,238,.65)'],[0,15,3.2,'rgba(70,82,90,.45)'],
    [-5,18,2.6,'rgba(226,236,238,.6)'],[7,17,2.4,'rgba(70,82,90,.4)'],
    [-9,11,2.2,'rgba(70,82,90,.35)'],[9,12,2,'rgba(226,236,238,.55)'],
    [2,3,2.4,'rgba(70,82,90,.3)'],[-2,21,2,'rgba(226,236,238,.5)']]){
    X.fillStyle=mc;X.beginPath();
    X.ellipse(mx,my,mr,mr*.78,mx*.2,0,6.3);X.fill()}
   /* Brillo humedo de pantano arriba a la izquierda. */
   X.fillStyle='rgba(255,255,255,.5)';X.beginPath();
   X.ellipse(-abdR*.38,10.5-abdR*.52,abdR*.34,abdR*.16,-.6,0,6.3);X.fill();
   X.fillStyle='rgba(255,255,255,.85)';X.beginPath();
   X.arc(-abdR*.45,10.5-abdR*.6,1.5,0,6.3);X.fill();
  }else{
   /* Rayas segmentadas con sombra y luz en cada segmento. */
   for(const yy of[3.5,8,12.5,17,21]){
    X.strokeStyle='rgba(94,67,31,.85)';X.lineWidth=1.9;
    X.beginPath();X.moveTo(-abdR*.82,yy);
    X.quadraticCurveTo(0,yy+3.4,abdR*.82,yy);X.stroke();
    X.strokeStyle='rgba(236,211,160,.75)';X.lineWidth=1.1;
    X.beginPath();X.moveTo(-abdR*.8,yy+1.7);
    X.quadraticCurveTo(0,yy+5,abdR*.8,yy+1.7);X.stroke()}
   /* Granos de arena pegados al cuerpo. */
   for(const [gx,gy] of[[-6,6],[4,4],[7,11],[-8,13],[2,16],[-3,20],
    [6,20],[-6,17],[0,9],[8,6]]){
    X.fillStyle='rgba(236,211,160,.9)';X.fillRect(gx,gy,1.5,1.5);
    X.fillStyle='rgba(94,67,31,.7)';X.fillRect(gx+1.5,gy+1.2,1.1,1.1)}
  }
  /* Pelos cortos saliendo del borde del abdomen. */
  X.strokeStyle=c.borde;X.lineWidth=1.05;
  for(let i=0;i<22;i++){
   const an=i/22*6.283+.25;
   if(Math.sin(an)<-.72)continue; /* arriba va pegado al torax */
   const hx=Math.cos(an)*abdR,hy=10.5+Math.sin(an)*abdR*1.12;
   X.beginPath();X.moveTo(hx,hy);
   X.lineTo(hx+Math.cos(an)*2.6,hy+Math.sin(an)*2.6);X.stroke()}
  X.restore();
  if(a.tipo==='madre'){
   /* Saco de huevos texturizado detras del abdomen. */
   X.fillStyle='#d8dee0';X.beginPath();X.ellipse(0,23.5,6.4,5.2,0,0,6.3);X.fill();
   X.strokeStyle=c.borde;X.lineWidth=1.3;X.stroke();
   for(const [hx,hy,hr] of[[-3.4,21.6,2],[.4,20.8,2.3],[3.6,21.8,1.9],
    [-2,24.6,2.1],[2.2,24.8,2],[0,26.8,1.8],[-4.6,24,1.5],[4.8,24.2,1.5]]){
    X.fillStyle='#eef3f4';X.beginPath();X.arc(hx,hy,hr,0,6.3);X.fill();
    X.strokeStyle='rgba(93,104,110,.65)';X.lineWidth=.9;X.stroke()}
   X.fillStyle='rgba(255,255,255,.8)';X.beginPath();
   X.arc(-2.4,20.6,1.2,0,6.3);X.fill();
  }
  /* Cefalotorax con degradado, marcas y contorno. */
  const gradT=X.createRadialGradient(-3,-7,2,0,-3,11);
  gradT.addColorStop(0,c.claro);gradT.addColorStop(.6,c.cuerpo);
  gradT.addColorStop(1,c.cuerpoOsc);
  X.fillStyle=gradT;X.beginPath();X.ellipse(0,-3,8.6,9.4,0,0,6.3);X.fill();
  X.strokeStyle=c.borde;X.lineWidth=1.5;X.stroke();
  X.strokeStyle=c.banda;X.lineWidth=1.4;
  X.beginPath();X.moveTo(0,-11);X.quadraticCurveTo(1.2,-4,0,3.5);X.stroke();
  for(const lado of[-1,1]){
   X.beginPath();X.moveTo(lado*2,-8.5);
   X.quadraticCurveTo(lado*6,-5,lado*6.4,.5);X.stroke()}
  X.fillStyle='rgba(255,255,255,.45)';X.beginPath();
  X.ellipse(-3.4,-7.6,2.8,1.5,-.6,0,6.3);X.fill();
  /* Boca: la madre ensena colmillos claros; la de arena, pinzas
     negras grandes. Se abren mas al atacar, como antes. */
  const abre=atacaK?3.4:1.4;
  if(a.tipo==='madre'){
   for(const lado of[-1,1]){
    X.fillStyle=c.banda;X.beginPath();
    X.ellipse(lado*3.6,-11,2.7,3.4,lado*.35,0,6.3);X.fill();
    X.strokeStyle=c.borde;X.lineWidth=1.1;X.stroke();
    X.strokeStyle='#f2ead8';X.lineWidth=2.7;
    X.beginPath();X.moveTo(lado*3.4,-13);
    X.quadraticCurveTo(lado*(4.8+abre),-16.5,lado*(2.4+abre),-19.5);X.stroke();
    X.strokeStyle='rgba(57,67,74,.8)';X.lineWidth=1;
    X.beginPath();X.moveTo(lado*(3.4+abre*.5),-16.8);
    X.lineTo(lado*(2.4+abre),-19.5);X.stroke()}
  }else{
   for(const lado of[-1,1]){
    X.strokeStyle='#241a10';X.lineWidth=4.4;
    X.beginPath();X.moveTo(lado*3.8,-10.5);
    X.quadraticCurveTo(lado*(7+abre),-14.5,lado*(5+abre),-19);X.stroke();
    X.strokeStyle='#4a3820';X.lineWidth=1.8;
    X.beginPath();X.moveTo(lado*3.8,-10.5);
    X.quadraticCurveTo(lado*(7+abre),-14.5,lado*(5+abre),-19);X.stroke();
    /* Punta de la pinza como garra. */
    X.strokeStyle='#241a10';X.lineWidth=2.2;
    X.beginPath();X.moveTo(lado*(5+abre),-19);
    X.quadraticCurveTo(lado*(3.6+abre),-21,lado*(2.2+abre*.7),-20.4);X.stroke()}
  }
  if(!muerta){
   /* Ojos con halo brillante y punto de luz. */
   X.fillStyle=a.tipo==='madre'?'rgba(127,242,226,.30)':'rgba(255,176,58,.32)';
   for(const [ex,ey] of[[-4,-9],[4,-9],[-1.6,-11.4],[1.6,-11.4]]){
    X.beginPath();X.arc(ex,ey,2.9,0,6.3);X.fill()}
   X.fillStyle=c.ojo;
   for(const [ex,ey] of[[-4,-9],[4,-9],[-1.6,-11.4],[1.6,-11.4]])
    X.fillRect(ex-1.2,ey-1.2,2.4,2.4);
   X.fillStyle='#ffffff';
   for(const [ex,ey] of[[-4,-9],[4,-9],[-1.6,-11.4],[1.6,-11.4]])
    X.fillRect(ex-.9,ey-.9,.9,.9);
  }
  X.restore();
  /* Barra de vida cuando esta herida, a cualquier distancia. */
  if(!muerta&&a.hp<a.hpMax){ /* barrita siempre que este herida, tambien de lejos con ballesta */
   const w=34,k=Math.max(0,a.hp/a.hpMax);
   X.fillStyle='rgba(0,0,0,.55)';X.fillRect(x-w/2,y-c.r-22,w,4);
   X.fillStyle=k>.4?'#7ac74f':'#e0483a';X.fillRect(x-w/2,y-c.r-22,w*k,4);
  }
 }
}
function aranasReset(){
 Aranas=[];AranaNidos=null;AranaProy=[];aranasState={muertas:{}};_aranaCuevaKey='';
 if(_aranaLoop&&!_aranaLoop.paused)_aranaLoop.pause();
}
function aranasSave(){return aranasState}
function aranasLoad(d){
 aranasReset();
 if(d&&typeof d==='object'&&d.muertas)aranasState={muertas:d.muertas};
}
