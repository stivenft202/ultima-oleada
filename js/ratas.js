/* ratas.js — Mis ratas enemigas de cueva, mazmorra y zona
   radiactiva. Solo dos tipos, los que elegí en el formulario: la
   rata común gris (cuevas y mazmorras, mordida leve) y la rata
   mutante radiactiva (zona radiactiva y cuevas profundas, mordida
   media). Salen solas, todo el día, solo atacan si me acerco o si
   las hiero, y se esconden en un agujerito de la pared. Su nido sale de la
   semilla: misma semilla, mismo reparto. Si mueren vuelven al día
   siguiente. Son más pequeñas que mi personaje y no se paran
   encima de objetos, de otros enemigos ni de mí. */
const RATA_TIPOS={
 comun:{n:'Rata de cueva',r:5,largo:19,alto:7,
  hp:{FACIL:35,NORMAL:50,DIFICIL:70},
  dmg:{FACIL:4,NORMAL:6,DIFICIL:8},
  velCamina:42,velCorre:96,aggro:118,leash:360,
  pelaje:'#7d7a72',pelajeOsc:'#4c4a44',claro:'#a8a49a',panza:'#b5a894',
  oreja:'#d8a7a0',cola:'#b08d7f',ojo:'#c92a20',borde:'#2e2c28'},
 mutante:{n:'Rata mutante radiactiva',r:6,largo:25,alto:10,
  hp:{FACIL:55,NORMAL:75,DIFICIL:105},
  dmg:{FACIL:7,NORMAL:9,DIFICIL:12},
  velCamina:50,velCorre:114,aggro:132,leash:420,
  pelaje:'#767a63',pelajeOsc:'#494d3a',claro:'#a8ad92',panza:'#b0b498',
  oreja:'#b08d7a',cola:'#8f7a68',ojo:'#b6ff4d',borde:'#2c301e'}};
let Ratas=[],RataNidos=null;
let ratasState={muertas:{}};
let _rataCuevaKey='';
function rataDiff(){return (typeof diff!=='undefined'&&RATA_TIPOS.comun.hp[diff])?diff:'NORMAL'}
function rataRng(semilla){let a=semilla>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function rataAbsMin(){return ((typeof survDay!=='undefined'?survDay:1)-1)*1440+(typeof gameMin!=='undefined'?gameMin:0)}
/* ---------- Colisiones ---------- */
/* Lo más importante: ninguna rata se para encima de un objeto, de
   otro enemigo ni de mí. Pruebo el círculo entero de su cuerpo
   (centro y ocho puntos del borde) contra la misma solidez que usa
   mi personaje, y además contra ratas, arañas, serpientes,
   zombis y mi propio cuerpo, con un margen para que al atacar
   muerda desde al lado y nunca se me monte encima. */
function rataPuntoSolido(x,y){
 /* Arboles y plantitas bloquean el tile entero: con solo el
    tronco me metia en la copa y me quedaba empujando. */
 const _tx=Math.floor(x/T),_ty=Math.floor(y/T);
 const _t=(typeof M!=='undefined'&&M[_ty])?M[_ty][_tx]:0;
 if([3,6,7,21,22,23,30,31,33,42,53,100,107].includes(_t))return true;
 if(typeof arbustoBayaSolidAt==='function'&&arbustoBayaSolidAt(_tx,_ty))return true; /* conjunto cacheado: escanear miles de nodos por punto me costaba milisegundos por fotograma */
 if(typeof solP==='function'&&solP(x,y))return true;
 if(typeof blk==='function'&&blk(x,y))return true;
 return false;
}
function rataBloqueada(x,y,r){
 if(rataPuntoSolido(x,y))return true;
 const o=r*.78;
 for(let i=0;i<8;i++){
  const an=i*Math.PI/4;
  if(rataPuntoSolido(x+Math.cos(an)*o,y+Math.sin(an)*o*.82))return true;
 }
 return false;
}
function rataChocaEntidad(x,y,r,self){
 for(const o of Ratas){
  if(o===self||o.muerta||o.estado==='escondida')continue;
  if(Math.hypot(o.x-x,o.y-y)<r+RATA_TIPOS[o.tipo].r+4)return true;
 }
 if(typeof Aranas!=='undefined')for(const a of Aranas){
  if(a.muerta||a.estado==='enterrada')continue;
  if(Math.hypot(a.x-x,a.y-y)<r+ARANA_TIPOS[a.tipo].r+4)return true;
 }
 if(typeof Serpientes!=='undefined')for(const s of Serpientes){
  if(s.muerta)continue;
  if(Math.hypot(s.x-x,s.y-y)<r+11)return true;
 }
 if(typeof Z!=='undefined')for(const z of Z){
  if(z.dead)continue;
  if(Math.hypot(z.x-x,z.y-y)<r+13)return true;
 }
 if(typeof P!=='undefined'&&P&&!P.dead){
  if(Math.hypot(P.x-x,P.y-y)<r+13)return true;
 }
 return false;
}
function rataLibre(x,y,r,self){
 return !rataBloqueada(x,y,r)&&!rataChocaEntidad(x,y,r,self);
}
function rataMover(a,vx,vy,vel,dt){
 /* Ejes por separado y desvío a los lados, como mis arañas:
    rodea el obstáculo en vez de empujar contra él, y si el paso
    la montaría en algo o en alguien, ese paso no se da. */
 const intentos=[[vx,vy],[vx,0],[0,vy]];
 const giro=.85,co=Math.cos(giro),si=Math.sin(giro);
 intentos.push([vx*co-vy*si,vx*si+vy*co],[vx*co+vy*si,-vx*si+vy*co]);
 const giro2=1.7,co2=Math.cos(giro2),si2=Math.sin(giro2);
 intentos.push([vx*co2-vy*si2,vx*si2+vy*co2],[vx*co2+vy*si2,-vx*si2+vy*co2]);
 const r=RATA_TIPOS[a.tipo].r;
 for(const [dx,dy] of intentos){
  const m=Math.hypot(dx,dy);if(m<.01)continue;
  const nx=a.x+dx/m*vel*dt,ny=a.y+dy/m*vel*dt;
  if(!rataLibre(nx,ny,r,a))continue;
  a.x=nx;a.y=ny;a.dir=Math.atan2(dy,dx);a.vel=vel;return true;
 }
 a.vel=0;return false;
}
/* Si algo la empuja o el jugador se le pega, se aparta sola para
   no quedar montada encima de nadie. */
function rataSeparar(a){
 const r=RATA_TIPOS[a.tipo].r;
 const empujar=(ox,oy,min)=>{
  const dx=a.x-ox,dy=a.y-oy,d=Math.hypot(dx,dy);
  if(d>=min||d===0)return;
  const nx=a.x+dx/d*(min-d),ny=a.y+dy/d*(min-d);
  if(!rataBloqueada(nx,ny,r)){a.x=nx;a.y=ny;return}
  for(const s of[1,-1]){
   const px=a.x-dy/d*(min-d)*s,py=a.y+dx/d*(min-d)*s;
   if(!rataBloqueada(px,py,r)){a.x=px;a.y=py;return}
  }
 };
 for(const o of Ratas)if(o!==a&&!o.muerta&&o.estado!=='escondida')
  empujar(o.x,o.y,r+RATA_TIPOS[o.tipo].r+4);
 if(typeof Aranas!=='undefined')for(const o of Aranas)
  if(!o.muerta&&o.estado!=='enterrada')empujar(o.x,o.y,r+ARANA_TIPOS[o.tipo].r+4);
 if(typeof Serpientes!=='undefined')for(const s of Serpientes)
  if(!s.muerta)empujar(s.x,s.y,r+11);
 if(typeof Z!=='undefined')for(const z of Z)if(!z.dead)empujar(z.x,z.y,r+13);
 if(typeof P!=='undefined'&&P&&!P.dead)empujar(P.x,P.y,r+13);
}
/* ---------- Nidos por semilla ---------- */
function rataPuntoLibre(x,y){
 const tx=Math.floor(x/T),ty=Math.floor(y/T);
 if(tx<2||ty<2||tx>=MW-2||ty>=MH-2)return false;
 if(!WALK_T.includes(M[ty][tx]))return false;
 if(typeof waterPx==='function'&&waterPx(x,y))return false;
 if(rataBloqueada(x,y,9))return false;
 if(typeof insidePlayerBase==='function'&&insidePlayerBase(tx,ty))return false;
 return true;
}
/* Agujerito de escondite en una pared cercana al nido: en cueva
   la pared frontal (83) con suelo libre al sur; en superficie
   cualquier pared de ruina o roca sólida con suelo al sur. El
   agujero va en la cara de la pared y la salida es el suelo de
   delante, para que al salir no quede montada en la pared. Si no
   hay pared cerca, no se esconde: se queda en calma o huye. */
function rataBuscarPared(x,y,enCueva,evitar){
 /* Busco en un radio amplio: con solo 7 tiles, en camaras grandes
    de cueva no encontraba pared y esa rata nunca se escondia. */
 let mejor=null,bd=1e9;
 const ctx=Math.floor(x/T),cty=Math.floor(y/T),RAD=16;
 for(let ty=cty-RAD;ty<=cty+RAD;ty++)for(let tx=ctx-RAD;tx<=ctx+RAD;tx++){
  if(tx<2||ty<2||tx>=MW-2||ty>=MH-2)continue;
  const t=M[ty][tx];
  if(enCueva?t!==83:(WALK_T.includes(t)||t===19||t===20))continue;
  const ex=tx*T+16,ey=(ty+1)*T+16;
  if(!WALK_T.includes(M[ty+1][tx]))continue;
  if(rataBloqueada(ex,ey,6))continue;
  if(evitar&&Math.hypot(ex-evitar.x,ey-evitar.y)<8*T)continue;
  const d=Math.hypot(ex-x,ey-y);
  if(d<bd){bd=d;mejor={gx:tx*T+16,gy:ty*T+23,ex,ey,pared:true}}
 }
 return mejor||{gx:x,gy:y,ex:x,ey:y,pared:false};
}
/* Si su agujero quedo inalcanzable o nunca tuvo pared, adopto la
   pared frontal mas cercana a donde esta ahora y actualizo tambien
   su nido, para que el agujerito dibujado sea el que usa. */
function rataAdoptarPared(a){
 if(a.testLane!==undefined)return false; /* en su carril no adopta muros: saldria del carril */
 const enCueva=typeof inCave!=='undefined'&&inCave;
 const pared=rataBuscarPared(a.x,a.y,enCueva);
 if(!pared.pared)return false;
 a.gx=pared.gx;a.gy=pared.gy;a.ex=pared.ex;a.ey=pared.ey;a.pared=true;
 a.hx=pared.ex;a.hy=pared.ey+18;
 const nidos=enCueva?(RataNidos&&RataNidos._cueva||[]):(RataNidos||[]);
 const nido=nidos.find(n=>n.id===a.id);
 if(nido){nido.gx=pared.gx;nido.gy=pared.gy;nido.ex=pared.ex;
  nido.ey=pared.ey;nido.pared=true;nido.x=a.hx;nido.y=a.hy}
 return true;
}
/* En superficie solo la mutante, en la zona radiactiva (BM 7). */
function rataGenerarNidos(){
 if(RataNidos||typeof BM==='undefined'||!BM||typeof M==='undefined'||!M)return;
 const rng=rataRng(((typeof mapSeed!=='undefined'?mapSeed:7)*2654435761^0x9A7A5)>>>0);
 const nidos=[];
 const sx=(typeof initialSpawnTX!=='undefined'&&initialSpawnTX!==null)?initialSpawnTX*T:0;
 const sy=(typeof initialSpawnTY!=='undefined'&&initialSpawnTY!==null)?initialSpawnTY*T:0;
 let puestas=0;
 for(let intento=0;intento<14*320&&puestas<14;intento++){
  const tx=2+Math.floor(rng()*(MW-4)),ty=2+Math.floor(rng()*(MH-4));
  if(BM[ty*MW+tx]!==7)continue;
  let x=tx*T+16,y=ty*T+16;
  if(Math.hypot(x-sx,y-sy)<26*T)continue;
  if(nidos.some(n=>Math.hypot(n.x-x,n.y-y)<15*T))continue; /* solas */
  if(!rataPuntoLibre(x,y))continue;
   const pared=rataBuscarPared(x,y,false);
   if(pared.pared&&rataPuntoLibre(pared.ex,pared.ey+18)){x=pared.ex;y=pared.ey+18}
  nidos.push({id:'sup:mutante:'+puestas,tipo:'mutante',x,y,cueva:-1,
   gx:pared.gx,gy:pared.gy,ex:pared.ex,ey:pared.ey,pared:pared.pared});
  puestas++;
 }
 RataNidos=nidos;
}
/* En cueva anidan 2-4 y en mazmorra 3-5, lejos de la escalera.
   La común manda; en pisos profundos alguna mutante se cuela. */
function rataNidosCueva(){
 if(!inCave||!curCave)return [];
 const clave=curCave.idx+':'+curFloor;
 if(_rataCuevaKey===clave&&RataNidos&&RataNidos._cueva)return RataNidos._cueva;
 const rng=rataRng(((typeof mapSeed!=='undefined'?mapSeed:7)*40503^curCave.idx*104729^curFloor*7919^0x9A7A)>>>0);
 const tipoNombre=(typeof CAVE_TYPES!=='undefined')
  ?CAVE_TYPES[curCave.guaranteed?[5,0,3][curFloor-1]:curCave.type]:'';
 const mazmorra=['laberinto','prim','bsp','cuartos','fortaleza'].includes(tipoNombre);
 const total=(mazmorra?3:2)+Math.floor(rng()*3),nidos=[];
 for(let i=0;i<total;i++){
  for(let intento=0;intento<500;intento++){
   const tx=2+Math.floor(rng()*(MW-4)),ty=2+Math.floor(rng()*(MH-4));
   let x=tx*T+16,y=ty*T+16;
   if(Math.hypot(x-P.x,y-P.y)<11*T)continue;
   if(nidos.some(n=>Math.hypot(n.x-x,n.y-y)<11*T))continue;
   if(!rataPuntoLibre(x,y))continue;
   const tipo=(curFloor>=2&&rng()<.3)?'mutante':'comun';
   const pared=rataBuscarPared(x,y,true,P);
   if(pared.pared&&rataPuntoLibre(pared.ex,pared.ey+18)){x=pared.ex;y=pared.ey+18}
   nidos.push({id:'cueva:'+clave+':'+i,tipo,x,y,cueva:curCave.idx,
    gx:pared.gx,gy:pared.gy,ex:pared.ex,ey:pared.ey,pared:pared.pared,mazmorra});
   break;
  }
 }
 _rataCuevaKey=clave;
 if(!RataNidos)RataNidos=[];
 RataNidos._cueva=nidos;
 return nidos;
}
function rataNueva(nido){
 const c=RATA_TIPOS[nido.tipo],d=rataDiff();
 return {id:nido.id,tipo:nido.tipo,x:nido.x,y:nido.y,hx:nido.x,hy:nido.y,
  gx:nido.gx,gy:nido.gy,ex:nido.ex,ey:nido.ey,pared:nido.pared,hp:c.hp[d],hpMax:c.hp[d],
  dir:Math.random()*6.283,fase:Math.random()*6.283,
  estado:'idle',t:1+Math.random()*2,atkT:0,flash:0,muertaT:0,muerta:false,
  vel:0,aggro:false,heridaT:0,escondidaT:0};
}
function rataSincronizar(){
 const enCueva=typeof inCave!=='undefined'&&inCave;
 if(!enCueva)rataGenerarNidos();
 const nidos=enCueva?rataNidosCueva():(RataNidos||[]);
 const ahora=rataAbsMin();
 for(const nido of nidos){
  if(Ratas.some(a=>a.id===nido.id&&!a.muerta))continue;
  const vuelve=ratasState.muertas[nido.id];
  if(vuelve&&ahora<vuelve)continue; /* muerta hasta mañana: el cadáver no revive al desvanecerse */
  Ratas=Ratas.filter(a=>!(a.id===nido.id&&a.muerta));
  if(typeof insidePlayerBase==='function'&&insidePlayerBase(Math.floor(nido.x/T),Math.floor(nido.y/T)))continue; /* nido dentro de base cerrada: no nace hasta abrirla */
  if(Math.hypot(P.x-nido.x,P.y-nido.y)<180)continue; /* nunca encima de mí */
  if(typeof placedBeds!=='undefined'&&placedBeds.some(b=>Math.hypot(b.tx*T-nido.x,b.ty*T-nido.y)<12*T))continue;
  delete ratasState.muertas[nido.id];
  Ratas.push(rataNueva(nido));
 }
 Ratas=Ratas.filter(a=>nidos.some(n=>n.id===a.id)||a.muertaT>0);
}
/* ---------- Sonidos ---------- */
/* Patitas en loop con crossfade ya horneado en el archivo; un solo
   loop para la rata que se mueve más cerca, volumen por distancia
   y velocidad según camine o corra. Chillidos reales al atacar,
   al herirla y al morir, con enfriamiento para que no se encimen. */
let _rataLoop=null,_rataChillidoT=0;
function rataSonido(clave,vol){
 try{if(typeof mute!=='undefined'&&mute)return;
  if(typeof playAU==='function')playAU(clave,vol)}catch(e){}
}
function rataChillar(clave,dist){
 const ahora=performance.now();
 if(ahora-_rataChillidoT<700)return;
 _rataChillidoT=ahora;
 rataSonido(clave,Math.max(.15,1-dist/480));
}
function rataLoopTick(){
 try{
  if(typeof mute!=='undefined'&&mute){if(_rataLoop&&!_rataLoop.paused)_rataLoop.pause();return}
  let mejor=null,bd=1e9;
  for(const a of Ratas){if(a.muerta||a.vel<8||a.estado==='escondida')continue;
   const d=Math.hypot(a.x-P.x,a.y-P.y);if(d<bd){bd=d;mejor=a}}
  if(!mejor||bd>400){if(_rataLoop&&!_rataLoop.paused)_rataLoop.pause();return}
  if(!_rataLoop){_rataLoop=new Audio('assets/audio/sounds/rata_patitas_loop.ogg');
   _rataLoop.loop=true;_rataLoop.preload='auto'}
  const v=(typeof vol!=='undefined'?vol:1)*Math.max(0,1-bd/400)*.42;
  _rataLoop.volume=Math.min(1,v);
  _rataLoop.playbackRate=mejor.vel>70?1.35:.9;
  if(_rataLoop.paused){const p=_rataLoop.play();if(p&&p.catch)p.catch(()=>{})}
 }catch(e){}
}
/* ---------- Combate ---------- */
function rataHerir(a,dmg,kx,ky){
 if(a.muerta||a.estado==='escondida')return false;
 a.hp-=dmg;a.flash=.12;a.aggro=true;a.heridaT=2.5;
 dmgNum(a.x,a.y-12,dmg,a);
 rataChillar('rataChillido',Math.hypot(a.x-P.x,a.y-P.y));
 if(kx||ky){const nx=a.x+kx,ny=a.y+ky;
  if(rataLibre(nx,ny,RATA_TIPOS[a.tipo].r,a)){a.x=nx;a.y=ny}}
 if(a.hp<=0)rataMorir(a);
 return true;
}
function rataMorir(a){
 a.muerta=true;a.muertaT=2.6;a.hp=0;a.vel=0;
 ratasState.muertas[a.id]=rataAbsMin()+1440; /* vuelve mañana */
 rataSonido('rataMuerte',Math.max(.15,1-Math.hypot(a.x-P.x,a.y-P.y)/500));
 const suelta=(id,n)=>Pk.push({x:a.x+rr(-10,10),y:a.y+rr(-3,8),kind:'res',id,n});
 suelta('carneRata',1);
 if(Math.random()<.75)suelta('colaRata',1);
 if(Math.random()<.12)suelta(Math.random()<.5?'antidoto':'med',1); /* botín raro */
 if(typeof kills!=='undefined')kills++;
}
function rataMeleeHit(mid){
 let best=null,bd=1e9;
 const rango=(typeof MELEE_RANGE!=='undefined'&&MELEE_RANGE[mid])||40;
 for(const a of Ratas){if(a.muerta||a.estado==='escondida')continue;
  const d=Math.hypot(a.x-P.x,(a.y-4)-(P.y-12));
  if(d<rango+RATA_TIPOS[a.tipo].r){
   let da=Math.abs(Math.atan2((a.y-4)-(P.y-12),a.x-P.x)-aim);
   if(da>Math.PI)da=2*Math.PI-da;
   if(da<Math.PI/3&&d<bd){bd=d;best=a}}}
 if(!best)return false;
 return rataHerir(best,(typeof MELEE_DMG!=='undefined'&&MELEE_DMG[mid])||12,
  Math.cos(aim)*8,Math.sin(aim)*8);
}
function rataPunchHit(){
 let best=null,bd=1e9;
 for(const a of Ratas){if(a.muerta||a.estado==='escondida')continue;
  const d=Math.hypot(a.x-P.x,(a.y-4)-(P.y-12));
  if(d<PUNCH_RANGE+RATA_TIPOS[a.tipo].r){
   let da=Math.abs(Math.atan2((a.y-4)-(P.y-12),a.x-P.x)-aim);
   if(da>Math.PI)da=2*Math.PI-da;
   if(da<Math.PI/3&&d<bd){bd=d;best=a}}}
 if(!best)return false;
 playAU('punch2');
 return rataHerir(best,PUNCH_DMG,Math.cos(aim)*7,Math.sin(aim)*7);
}
function rataBulletHit(b){
 for(const a of Ratas){if(a.muerta||a.estado==='escondida')continue;
  const dx=a.x-b.x,dy=(a.y-3)-b.y,r=RATA_TIPOS[a.tipo].r;
  if((dx/(r+7))**2+(dy/(r+13))**2<1)return rataHerir(a,b.dmg||10,0,0)}
 return false;
}
function rataMorder(a){
 const c=RATA_TIPOS[a.tipo],d=rataDiff();
 a.atkT=a.tipo==='mutante'?1.15:1.35;a.estado='ataca';a.t=.28;
 const dist=Math.hypot(a.x-P.x,a.y-P.y);
 rataChillar('rataMordida',dist);
 if(typeof godMode!=='undefined'&&godMode)return;
 if(typeof calmMode!=='undefined'&&calmMode)return;
 if(P.dead||P.dying)return;
 P.hp-=c.dmg[d]*factorPechera();P.hu=Math.max(P.hu,.2);
 dmgNum(P.x,P.y-14,c.dmg[d]*factorPechera(),P);
 if(typeof sHurt==='function')sHurt();
}
/* ---------- IA ---------- */
function ratasTick(dt){
 if(!P||P.dead)return;
 if(typeof st!=='undefined'&&st!=='play')return;
 rataSincronizar();
 for(const a of Ratas){
  if(a.muerta){a.muertaT-=dt;a.vel=0;continue}
  const c=RATA_TIPOS[a.tipo];
  a.flash=Math.max(0,a.flash-dt);a.atkT=Math.max(0,a.atkT-dt);
  a.heridaT=Math.max(0,a.heridaT-dt);a.vel=0;
  const dP=Math.hypot(P.x-a.x,P.y-a.y);
  const dNido=Math.hypot(a.hx-a.x,a.hy-a.y);
  /* Sin congelar por distancia: son pocas ratas y su ciclo de
     esconderse y salir debe avanzar igual aunque este lejos de
     su cueva, o en cuevas grandes nunca se esconden. */
  if(a.estado==='escondida'){
   /* Dentro del agujero de la pared no se le ve nada, ni los
      ojos. Sale por el suelo de delante solo si está libre; si
      estoy pegado a la salida espera, para no salir montada en
      mí, y si estoy cerca sale de sorpresa y ataca. */
   a.escondidaT-=dt;a.x=a.gx;a.y=a.gy;a.vel=0;
   if(a.escondidaT<=0){
    if(rataLibre(a.ex,a.ey,c.r,a)){a.x=a.ex;a.y=a.ey;
     const sorpresa=Math.hypot(P.x-a.x,P.y-a.y)<120;
     if(sorpresa){a.aggro=true;rataChillar('rataChillido',Math.hypot(a.x-P.x,a.y-P.y))}
     a.estado=a.aggro&&dP<c.leash?'persigue':'idle';a.t=1+Math.random()*2}
    else a.escondidaT=.5;
   }
   continue;
  }
  rataSeparar(a);
  /* Solo ataca si me acerco, o si la herí. */
  if(!a.aggro&&dP<c.aggro)a.aggro=true;
  if(a.aggro&&(dP>c.leash||dNido>c.leash+150))a.aggro=false;
  if(a.estado==='ataca'){a.t-=dt;a.dir=Math.atan2(P.y-a.y,P.x-a.x);
   if(a.t<=0)a.estado=a.aggro?'persigue':'idle';continue}
  /* Muy herida se esconde en su grieta un rato y luego sale. */
  if(a.hp<a.hpMax*.35&&a.heridaT>0&&a.estado!=='huye'){
   a.estado='huye';a.huyeT=7;
  }
  if(a.estado==='huye'){
   if(!a.pared&&!rataAdoptarPared(a)){a.estado='idle';a.t=1.2;continue}
   const dg=Math.hypot(a.ex-a.x,a.ey-a.y);
   if(dg<12){a.estado='escondida';a.escondidaT=2.6+Math.random()*1.6;
    a.x=a.gx;a.y=a.gy;a.aggro=false;a.heridaT=0;continue}
   /* Si el camino a su agujero esta tapado, no se queda empujando
      para siempre: adopta la pared mas cercana y va a esa. */
   a.huyeT=(a.huyeT===undefined?7:a.huyeT)-dt;
   if(a.huyeT<=0){a.huyeT=7;
    if(!rataAdoptarPared(a)){a.estado='idle';a.t=1.2;continue}}
   rataMover(a,(a.ex-a.x)/dg,(a.ey-a.y)/dg,c.velCorre,dt);
   a.fase+=dt*19;
   continue;
  }
  if(a.aggro){
   a.dir=Math.atan2(P.y-a.y,P.x-a.x);
   if(dP<c.r+23){if(a.atkT<=0)rataMorder(a)}
   else rataMover(a,(P.x-a.x)/dP,(P.y-a.y)/dP,c.velCorre,dt);
   a.fase+=dt*(a.vel>70?19:13);
   continue;
  }
  /* En calma: idle, paseos cortos y ratos escondida en la grieta. */
  a.t-=dt;
  if(a.estado==='idle'){
   a.fase+=dt*1.8;
   if(a.t<=0){
    const r=Math.random();
    if(r<.3){a.estado='huye';a.huyeT=7} /* se mete a su grieta un rato */
    else{a.estado='camina';a.t=1.2+Math.random()*2.2;a.dir=Math.random()*6.283}
   }
  }else{
   if(dNido>88)a.dir=Math.atan2(a.hy-a.y,a.hx-a.x);
   if(!rataMover(a,Math.cos(a.dir),Math.sin(a.dir),c.velCamina,dt)){
    a.dir+=2.2+Math.random();a.t=Math.min(a.t,.6)}
   a.fase+=dt*11;
   if(a.t<=0){a.estado='idle';a.t=1.2+Math.random()*2.4}
  }
 }
 rataLoopTick();
}
/* ---------- Dibujo ---------- */
/* Cuerpo por código con pelaje en mechones, orejas, hocico con
   bigotes, patitas que se mueven al caminar y cola larga que se
   ondula. La mutante lleva manchas que brillan verde, espinas en
   el lomo, un tercer ojo y dientes más largos. El giro sigue la
   dirección y la fase manda en las patas, sin deslizarse. */
function drawRataGrieta(cx,cy,x,y,alfa){
 /* Agujerito pequeño en la cara de la pared, de su mismo tamaño:
    arco oscuro con borde de piedra y grietitas. No bloquea a
    nadie: es solo el hueco dibujado sobre la pared. Lo dejo un
    20 % mas pequeno (factor .8 en todo el dibujo), en el mismo
    punto de siempre: en la base de un sauce se veia gigante. */
 X.save();X.globalAlpha=alfa;
 const px=x-cx,py=y-cy,_e=.8;
 X.fillStyle='rgba(0,0,0,.35)';X.beginPath();
 X.ellipse(px,py+5*_e,8*_e,2.6*_e,0,0,6.3);X.fill();
 X.fillStyle='#100e0a';X.beginPath();
 X.ellipse(px,py,6.4*_e,5.2*_e,0,0,6.3);X.fill();
 X.fillStyle='#050403';X.beginPath();
 X.ellipse(px,py+.8*_e,4.6*_e,3.8*_e,0,0,6.3);X.fill();
 X.strokeStyle='rgba(200,190,170,.4)';X.lineWidth=1.1*_e;
 X.beginPath();X.ellipse(px,py,6.4*_e,5.2*_e,0,Math.PI*1.02,Math.PI*1.98);X.stroke();
 X.strokeStyle='rgba(0,0,0,.55)';X.lineWidth=_e;X.lineCap='round';
 for(const [x1,y1,x2,y2] of[[-6,-2,-10,-4],[6,-3,10,-5],[-5,3,-9,5],[5,3,9,5]].map(p=>p.map(v=>v*_e))){
  X.beginPath();X.moveTo(px+x1,py+y1);X.lineTo(px+x2,py+y2);X.stroke()}
 X.restore();
}

/* Rata gris rehecha con pose tipo charset: cuerpo ovalado pegado
   al suelo y vistas propias de frente, perfil y espaldas, en vez
   de girar un solo dibujo. La dibujo yo por codigo, mas pequena
   que antes: unos 34 px de hocico a punta de cola en perfil. */
function drawRataComun(a,x,y,alfa,t,muerta){
 const c=RATA_TIPOS.comun;
 const co=Math.cos(a.dir),si=Math.sin(a.dir);
 const vista=Math.abs(co)>Math.abs(si)?(co>0?'der':'izq'):(si>0?'frente':'espaldas');
 const ataca=a.estado==='ataca';
 const paso=a.vel>8?Math.sin(a.fase):0;
 const paso2=a.vel>8?Math.sin(a.fase+Math.PI):0;
 const bob=a.vel>8?Math.abs(Math.sin(a.fase))*-.8:Math.sin(t*2.6+a.fase)*.35;
 const empuje=ataca?2.2:0;
 X.save();X.globalAlpha=alfa*.3;X.fillStyle='#000';X.beginPath();
 X.ellipse(x,y+3,7,2.4,0,0,6.3);X.fill();X.restore();
 X.save();X.globalAlpha=alfa;X.translate(x,y+bob);
 X.scale(.48,.48*(muerta?.68:1)); /* 40 % mas pequena que antes */
 if(a.flash>0){X.shadowColor='#fff';X.shadowBlur=7}
 const cuerpo=(cx,cy,rx,ry)=>{
  const g=X.createRadialGradient(cx-rx*.3,cy-ry*.55,2,cx,cy,rx*1.25);
  g.addColorStop(0,c.claro);g.addColorStop(.5,c.pelaje);g.addColorStop(1,c.pelajeOsc);
  X.fillStyle=g;X.beginPath();X.ellipse(cx,cy,rx,ry,0,0,6.3);X.fill();
  X.strokeStyle='rgba(60,58,52,.5)';X.lineWidth=1;
  for(let i=0;i<7;i++){
   const mx=cx-rx*.62+i*rx*.19,my=cy-ry*.42+Math.sin(i*2.1)*ry*.16;
   X.beginPath();X.moveTo(mx,my);X.lineTo(mx-rx*.13,my+1);X.stroke();
  }
 };
 const oreja=(ex,ey,r)=>{
  X.fillStyle=c.pelaje;X.beginPath();X.arc(ex,ey,r,0,6.3);X.fill();
  X.fillStyle=c.oreja;X.beginPath();X.arc(ex,ey+.4,r*.55,0,6.3);X.fill();
 };
 const pata=(px,py,desp)=>{
  /* Patita fina sin contorno grueso: trazo delgado en tono del
     pelaje y piecito claro, como el resto del cuerpo. */
  X.strokeStyle='#6f6c64';X.lineWidth=1.7;X.lineCap='round';
  X.beginPath();X.moveTo(px,py-2);X.lineTo(px+desp,py+2);X.stroke();
  X.fillStyle='#cbb0a4';X.beginPath();
  X.ellipse(px+desp+1,py+2.6,2.2,1.2,0,0,6.3);X.fill();
 };
 const cola=(x1,y1,x2,y2,x3,y3)=>{
  X.strokeStyle=c.cola;X.lineWidth=2.4;X.lineCap='round';
  X.beginPath();X.moveTo(x1,y1);X.quadraticCurveTo(x2,y2,x3,y3);X.stroke();
 };
 const bigotes=(bx,by,lado)=>{
  X.strokeStyle='rgba(245,242,235,.65)';X.lineWidth=.8;
  for(let w=0;w<3;w++){
   X.beginPath();X.moveTo(bx,by);
   X.quadraticCurveTo(bx+lado*4,by-1+w*1.6,bx+lado*7.5,by-2+w*2.4);X.stroke();
  }
 };
 if(vista==='der'||vista==='izq'){
  const s=vista==='der'?1:-1;
  X.scale(s,1);X.translate(empuje,0);
  const ond=Math.sin(a.fase*.7+(a.vel>8?0:t*2))*2;
  cola(-12,1,-19,-2+ond,-24,2+ond*1.4);
  pata(-8,3,paso2*2.6);pata(7,3,paso*2.6);
  cuerpo(-2,-3,13,7);
  X.fillStyle=c.panza;X.globalAlpha=alfa*.5;X.beginPath();
  X.ellipse(0,1.5,9,3,0,0,6.3);X.fill();X.globalAlpha=alfa;
  pata(-4,4.4,paso*2.8);pata(10,4.4,paso2*2.8);
  oreja(6,-10.5,3.6);
  cuerpo(10,-5,7,5.2);
  X.fillStyle=c.pelaje;X.beginPath();
  X.moveTo(14,-8);X.quadraticCurveTo(20,-5.5,21,-3.4);
  X.quadraticCurveTo(19,-1.2,14,-1.4);X.closePath();X.fill();
  X.fillStyle='#e8a49c';X.beginPath();X.ellipse(20.6,-3.5,1.6,1.3,0,0,6.3);X.fill();
  if(ataca){X.fillStyle='#f6efdc';X.fillRect(17.6,-2.6,1.6,3);X.fillRect(17.6,.2,1.6,2.2)}
  bigotes(18,-3,1);
  if(muerta){
   X.strokeStyle='#241f1c';X.lineWidth=1.3;
   X.beginPath();X.moveTo(11,-7.6);X.lineTo(14,-4.8);X.moveTo(14,-7.6);X.lineTo(11,-4.8);X.stroke();
  }else{
   X.fillStyle=c.ojo;X.beginPath();X.arc(12.5,-6.2,1.8,0,6.3);X.fill();
   X.fillStyle='#fff';X.fillRect(11.9,-7.2,.9,.9);
  }
 }else if(vista==='frente'){
  /* Hacia abajo la leo desde arriba, a cuatro patas pegada al
     suelo: cuerpo ovalado acostado, cabeza baja al frente
     solapando la parte delantera, orejas a los lados de la
     cabeza, patitas a los lados y la cola asomando detras. */
  X.translate(0,empuje*.7);
  const ond=Math.sin(a.fase*.7+(a.vel>8?0:t*2))*1.6;
  cola(2,-7,11,-13+ond,16,-8+ond);
  pata(-9,1,paso*1.4);pata(9,1,paso2*1.4);
  cuerpo(0,-2.5,11,7.2);
  X.fillStyle=c.panza;X.globalAlpha=alfa*.35;X.beginPath();
  X.ellipse(0,1.8,7,3.4,0,0,6.3);X.fill();X.globalAlpha=alfa;
  pata(-7,5.5,paso2*1.6);pata(7,5.5,paso*1.6);
  oreja(-5.6,.6,3.4);oreja(5.6,.6,3.4);
  cuerpo(0,3.4,6.4,4.9);
  X.fillStyle=c.pelaje;X.beginPath();
  X.moveTo(-3.4,5.6);X.quadraticCurveTo(0,10.6,3.4,5.6);
  X.quadraticCurveTo(0,4.2,-3.4,5.6);X.closePath();X.fill();
  X.fillStyle='#e8a49c';X.beginPath();X.ellipse(0,9.3,1.6,1.3,0,0,6.3);X.fill();
  if(ataca){X.fillStyle='#f6efdc';X.fillRect(-1.7,10,1.5,2.6);X.fillRect(.4,10,1.5,2.6)}
  bigotes(-2.4,7.6,-1);bigotes(2.4,7.6,1);
  if(muerta){
   X.strokeStyle='#241f1c';X.lineWidth=1.2;
   for(const lado of[-1,1]){
    X.beginPath();X.moveTo(lado*3.2-1.3,1.4);X.lineTo(lado*3.2+1.3,4);
    X.moveTo(lado*3.2+1.3,1.4);X.lineTo(lado*3.2-1.3,4);X.stroke();
   }
  }else for(const lado of[-1,1]){
   X.fillStyle=c.ojo;X.beginPath();X.arc(lado*3.2,2.7,1.7,0,6.3);X.fill();
   X.fillStyle='#fff';X.fillRect(lado*3.2-.6,1.8,.9,.9);
  }
 }else{
  /* De espaldas probe varios metodos con zoom contra la
     referencia charset y gano el trapecio: grupa ancha abajo,
     hombros estrechos y cabeza baja fundida arriba y la cola
     saliendo detras hacia abajo. Como en la referencia, de
     espaldas no se le ven los pies: solo se insinuan las
     piernitas o muslos a los lados de la grupa, sin piecitos
     claros ni dedos. Asi se lee a cuatro patas pegada al
     suelo mirando arriba, no parada como la bola alta. */
  X.translate(0,-empuje*.7);
  if(a.vel>8)X.rotate(Math.sin(a.fase)*.045);
  const ond=Math.sin(a.fase*.7+(a.vel>8?0:t*2))*1.6;
  const pierna=(px,py,lado,desp)=>{
   /* Muslito insinuado en tono del pelaje, metido bajo el
      cuerpo para que solo asome el borde a los lados. */
   X.save();X.translate(px,py+desp);X.rotate(lado*.5);
   X.fillStyle=c.pelajeOsc;X.beginPath();
   X.ellipse(0,0,3,4.6,0,0,6.3);X.fill();
   X.fillStyle='rgba(168,164,154,.55)';X.beginPath();
   X.ellipse(-lado*.7,-.8,1.7,3.2,0,0,6.3);X.fill();
   X.restore();
  };
  cola(0,8.5,5,14+ond,13,12+ond);
  pierna(-10,6,-1,paso2*1.1);pierna(10,6,1,paso*1.1);
  pierna(-7.6,-3.4,-1,paso);pierna(7.6,-3.4,1,paso2);
  X.beginPath();
  X.moveTo(-6,-5.5);
  X.quadraticCurveTo(-12,.5,-11,6);
  X.quadraticCurveTo(-10,10,0,10);
  X.quadraticCurveTo(10,10,11,6);
  X.quadraticCurveTo(12,.5,6,-5.5);
  X.quadraticCurveTo(0,-8.6,-6,-5.5);
  X.closePath();
  const gLomo=X.createRadialGradient(-3,-4,2,0,2,14);
  gLomo.addColorStop(0,c.claro);gLomo.addColorStop(.55,c.pelaje);
  gLomo.addColorStop(1,c.pelajeOsc);
  X.fillStyle=gLomo;X.fill();
  /* Mechones cortos siguiendo el lomo y muslos marcados. */
  X.strokeStyle='rgba(60,58,52,.45)';X.lineWidth=1;
  for(let i=0;i<8;i++){
   const mx=-6+(i%4)*4,my=-3+Math.floor(i/4)*5.5;
   X.beginPath();X.moveTo(mx,my);X.lineTo(mx+.7,my+2.1);X.stroke();
  }
  X.fillStyle='rgba(168,164,154,.5)';
  X.beginPath();X.ellipse(-6,5,5,4,.4,0,6.3);X.fill();
  X.beginPath();X.ellipse(6,5,5,4,-.4,0,6.3);X.fill();
  oreja(-5.2,-7.2,3.1);oreja(5.2,-7.2,3.1);
  cuerpo(0,-5.8,5.8,3.9);
 }
 X.restore();
}

function drawRatas(cx,cy,dl,solo){
 const t=Date.now()/1000;
 const enCueva=typeof inCave!=='undefined'&&inCave;
 const nidos=enCueva?(RataNidos&&RataNidos._cueva||[]):(RataNidos||[]);
 if(!solo||solo==='ambiente')for(const n of nidos){
  if(!n.pared)continue;
  if(Math.abs(n.gx-cx-VW/2)>VW/2+80||Math.abs(n.gy-cy-VH/2)>VH/2+80)continue;
  drawRataGrieta(cx,cy,n.gx,n.gy,.95-dl.dark*.25);
 }
 const orden=solo==='ambiente'?[]:solo?[solo]:[...Ratas].sort((a,b)=>a.y-b.y);
 for(const a of orden){
  const c=RATA_TIPOS[a.tipo];
  const x=a.x-cx,y=a.y-cy;
  if(x<-60||x>VW+60||y<-60||y>VH+60)continue;
  const muerta=a.muerta;if(muerta&&a.muertaT<=0)continue;
  const alfa=muerta?Math.min(1,a.muertaT):1-dl.dark*.3;
  if(a.estado==='escondida')continue; /* en el agujero no se le ve nada, ni los ojos */
  if(a.tipo==='comun'){
   drawRataComun(a,x,y,alfa,t,muerta);
   if(!muerta&&a.hp<a.hpMax){ /* barrita siempre que este herida, tambien de lejos */
    const w=20,k=Math.max(0,a.hp/a.hpMax);
    X.fillStyle='rgba(0,0,0,.55)';X.fillRect(x-w/2,y-c.r-11,w,3);
    X.fillStyle=k>.4?'#7ac74f':'#e0483a';X.fillRect(x-w/2,y-c.r-11,w*k,3);
   }
   continue;
  }
  const esc=.71; /* mutante 40 % mas pequena: 42x16 -> 25x10 */
  const bob=a.vel>8?Math.abs(Math.sin(a.fase))*-1.1:Math.sin(t*2.6+a.fase)*.5;
  /* Sombra suave bajo el cuerpo. */
  X.save();X.globalAlpha=alfa*.3;X.fillStyle='#000';X.beginPath();
  X.ellipse(x,y+6,15*esc,5*esc,0,0,6.3);X.fill();X.restore();
  X.save();X.globalAlpha=alfa;
  X.translate(x,y+bob);
  X.rotate(a.dir);
  X.scale(esc,esc*(muerta?.7:1));
  if(a.flash>0){X.shadowColor='#fff';X.shadowBlur=8}
  const atacaK=a.estado==='ataca'?1:0;
  const lunge=atacaK?2.4:0;
  /* Cola larga segmentada que se ondula detrás. */
  X.lineCap='round';
  let tx=-11,ty=0;
  for(let s=0;s<6;s++){
   const nx=tx-2.7,ny=Math.sin(a.fase*.7-s*.9+(a.vel>8?0:t*2))* (1.6+s*.55);
   X.strokeStyle=s%2?c.cola:'#c4a294';X.lineWidth=3.4-s*.42;
   X.beginPath();X.moveTo(tx,ty);X.lineTo(nx,ny);X.stroke();
   tx=nx;ty=ny;
  }
  /* Patitas: dos pares que alternan con la fase de la marcha. */
  for(const [px,lado] of[[7,-1],[7,1],[-7,-1],[-7,1]]){
   const paso=muerta?0:Math.sin(a.fase+((px>0)!==(lado>0)?Math.PI:0));
   const fx=px+paso*3.2,fy=lado*7.6;
   X.strokeStyle=c.borde;X.lineWidth=3.4;
   X.beginPath();X.moveTo(px,lado*4);X.lineTo(fx,fy);X.stroke();
   X.strokeStyle=c.pelajeOsc;X.lineWidth=2.4;
   X.beginPath();X.moveTo(px,lado*4);X.lineTo(fx,fy);X.stroke();
   X.strokeStyle='#d8b8ac';X.lineWidth=1.5;
   X.beginPath();X.moveTo(fx,fy);X.lineTo(fx+2.6,fy+lado*.8);X.stroke();
  }
  /* Cuerpo con degradado, panza clara y mechones de pelaje. */
  const grad=X.createRadialGradient(-2,-4,2,0,0,15);
  grad.addColorStop(0,c.claro);grad.addColorStop(.55,c.pelaje);
  grad.addColorStop(1,c.pelajeOsc);
  X.fillStyle=grad;X.beginPath();
  X.ellipse(0,0,12.5,7.6,0,0,6.3);X.fill();
  X.strokeStyle=c.borde;X.lineWidth=1.4;X.stroke();
  X.fillStyle=c.panza;X.globalAlpha=alfa*.55;X.beginPath();
  X.ellipse(1,3.4,9,3.6,0,0,6.3);X.fill();X.globalAlpha=alfa;
  /* Mechones: rayitas cortas siguiendo el lomo. */
  X.strokeStyle=c.pelajeOsc;X.lineWidth=1.15;
  for(let i=0;i<16;i++){
   const mx=-10+i*1.35,my=-4.6+Math.sin(i*2.3)*2.4;
   X.beginPath();X.moveTo(mx,my);X.lineTo(mx-2.4,my+.7);X.stroke();
  }
  X.strokeStyle=c.claro;X.lineWidth=1;
  for(let i=0;i<10;i++){
   const mx=-8+i*1.9,my=-2.6+Math.cos(i*1.7)*2;
   X.beginPath();X.moveTo(mx,my);X.lineTo(mx-2,my+.5);X.stroke();
  }
  if(a.tipo==='mutante'){
   /* Manchas radiactivas que brillan y espinas en el lomo. */
   const pulso=.65+Math.sin(t*3.4+a.fase)*.3;
   for(const [mx,my,mr] of[[-6,-3,3],[2,-4.4,2.4],[7,1,2],[-1,3,1.8]]){
    X.fillStyle='rgba(150,255,60,'+(.28*pulso)+')';X.beginPath();
    X.arc(mx,my,mr*1.9,0,6.3);X.fill();
    X.fillStyle='rgba(182,255,77,'+(.5*pulso)+')';X.beginPath();
    X.ellipse(mx,my,mr,mr*.7,.4,0,6.3);X.fill();
   }
   X.fillStyle='#39401f';
   for(let i=0;i<6;i++){
    const mx=-9+i*3.4;
    X.beginPath();X.moveTo(mx,-5.6);X.lineTo(mx+1.4,-10.5-(i%2)*1.6);
    X.lineTo(mx+2.8,-5.2);X.closePath();X.fill();
   }
  }
  /* Cabeza con hocico puntiagudo, orejas redondas y bigotes. */
  X.save();X.translate(11+lunge,0);
  for(const lado of[-1,1]){
   X.fillStyle=c.pelaje;X.beginPath();
   X.arc(-1.5,lado*5.4,3.6,0,6.3);X.fill();
   X.strokeStyle=c.borde;X.lineWidth=1.2;X.stroke();
   X.fillStyle=c.oreja;X.beginPath();
   X.arc(-1.5,lado*5.4,2.1,0,6.3);X.fill();
  }
  const gradH=X.createRadialGradient(0,-2.5,1.5,2,0,9);
  gradH.addColorStop(0,c.claro);gradH.addColorStop(.6,c.pelaje);
  gradH.addColorStop(1,c.pelajeOsc);
  X.fillStyle=gradH;X.beginPath();
  X.ellipse(2,0,7,5.4,0,0,6.3);X.fill();
  X.strokeStyle=c.borde;X.lineWidth=1.3;X.stroke();
  X.fillStyle=c.pelaje;X.beginPath();
  X.moveTo(6,-3.4);X.quadraticCurveTo(12.5,-1.2,13.6,0);
  X.quadraticCurveTo(12.5,1.6,6,3.6);X.closePath();X.fill();
  X.strokeStyle=c.borde;X.lineWidth=1.1;X.stroke();
  /* Nariz rosada y dientes; al atacar abre y enseña los incisivos. */
  X.fillStyle='#e8a49c';X.beginPath();
  X.ellipse(13.2,0,1.7,1.4,0,0,6.3);X.fill();
  if(atacaK||a.tipo==='mutante'){
   X.fillStyle='#f4ecd8';
   const largo=a.tipo==='mutante'?3.6:2.6;
   X.fillRect(10.6,-1.5,1.7,largo);X.fillRect(10.6,1.5-largo+ (atacaK?1.4:0),1.7,largo*.8);
  }
  /* Bigotes largos a los lados del hocico. */
  X.strokeStyle='rgba(240,238,230,.55)';X.lineWidth=.75;
  for(const lado of[-1,1])for(let w=0;w<3;w++){
   X.beginPath();X.moveTo(10.5,lado*1.3);
   X.quadraticCurveTo(13.5,lado*(2.4+w*1.3),16.5,lado*(3.4+w*1.7));X.stroke();
  }
  if(!muerta){
   for(const lado of[-1,1]){
    if(a.tipo==='mutante'){
     X.fillStyle='rgba(182,255,77,.35)';X.beginPath();
     X.arc(4.6,lado*3.1,3.2,0,6.3);X.fill();
    }
    X.fillStyle=c.ojo;X.beginPath();
    X.arc(4.6,lado*3.1,1.9,0,6.3);X.fill();
    X.fillStyle='#fff';X.fillRect(4.1,lado*3.1-1.1,1,1);
   }
   if(a.tipo==='mutante'){
    /* Tercer ojo en la frente, marca de la radiación. */
    X.fillStyle='rgba(182,255,77,.4)';X.beginPath();
    X.arc(1.5,0,2.8,0,6.3);X.fill();
    X.fillStyle=c.ojo;X.beginPath();X.arc(1.5,0,1.6,0,6.3);X.fill();
    X.fillStyle='#20300a';X.fillRect(1.1,-.5,.9,1);
   }
  }
  X.restore();
  X.restore();
  if(!muerta&&a.hp<a.hpMax){ /* barrita siempre que este herida, tambien de lejos */
   const w=28,k=Math.max(0,a.hp/a.hpMax);
   X.fillStyle='rgba(0,0,0,.55)';X.fillRect(x-w/2,y-c.r-16,w,4);
   X.fillStyle=k>.4?'#7ac74f':'#e0483a';X.fillRect(x-w/2,y-c.r-16,w*k,4);
  }
 }
}
function ratasReset(){
 Ratas=[];RataNidos=null;ratasState={muertas:{}};_rataCuevaKey='';
 if(_rataLoop&&!_rataLoop.paused)_rataLoop.pause();
}
function ratasSave(){return ratasState}
function ratasLoad(d){
 ratasReset();
 if(d&&typeof d==='object'&&d.muertas)ratasState={muertas:d.muertas};
}
