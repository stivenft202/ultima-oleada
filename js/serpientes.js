/* serpientes.js — Mis serpientes enemigas de jungla y pantano.
   Tres especies, las que elegi: la verde esmeralda y la coral en
   la jungla, y la boa dorada en el pantano. Salen solas, todo el
   dia, escondidas en la hierba o enroscadas, y solo atacan si me
   acerco o si las hiero. Su nido sale de la semilla: misma
   semilla, mismo reparto. Si mueren vuelven al dia siguiente,
   nunca pegadas a mi base. Algunas verdes se camuflan en un
   arbol de su color y saltan encima si paso muy cerca o si
   interactuo con ese arbol. */
/* Tamano visual al 60 %: segLen y ancho ya van reducidos; r de
   colision, dano, velocidad y botin quedan como estaban. */
const SERP_TIPOS={
 verde:{n:'Serpiente verde esmeralda',bioma:3,r:8,seg:16,segLen:3,ancho:3,
  hp:{FACIL:60,NORMAL:85,DIFICIL:120},
  dmg:{FACIL:8,NORMAL:11,DIFICIL:15},
  veneno:{FACIL:3,NORMAL:5,DIFICIL:8},
  escupitajo:{FACIL:4,NORMAL:6,DIFICIL:9},
  velCamina:42,velCorre:104,aggro:128,leash:380,
  base:'#0e9e62',claro:'#3fd68a',osc:'#06603a',borde:'#043d24',
  marca:'#e8e13a',ojo:'#d8ff5e'},
 coral:{n:'Serpiente coral',bioma:3,r:7,seg:15,segLen:2.76,ancho:2.46,
  hp:{FACIL:45,NORMAL:65,DIFICIL:90},
  dmg:{FACIL:6,NORMAL:9,DIFICIL:12},
  veneno:{FACIL:8,NORMAL:12,DIFICIL:18},
  velCamina:54,velCorre:116,aggro:112,leash:330,
  base:'#1c1c22',claro:'#3a3a46',osc:'#0c0c10',borde:'#050508',
  marca:'#d8342a',ojo:'#ff5a3a'},
 boa:{n:'Boa dorada',bioma:5,r:11,seg:18,segLen:3.6,ancho:4.08,
  hp:{FACIL:170,NORMAL:240,DIFICIL:340},
  dmg:{FACIL:10,NORMAL:14,DIFICIL:20},
  aprieta:{FACIL:3,NORMAL:4,DIFICIL:6},
  veneno:{FACIL:0,NORMAL:0,DIFICIL:0},
  velCamina:30,velCorre:62,aggro:136,leash:430,
  base:'#b08448',claro:'#e2c184',osc:'#7a5a2c',borde:'#4a3416',
  marca:'#5e431f',ojo:'#ffb03a'}};
let Serpientes=[],SerpNidos=null,SerpProy=[];
let serpientesState={muertas:{}};
function serpDiff(){return (typeof diff!=='undefined'&&SERP_TIPOS.verde.hp[diff])?diff:'NORMAL'}
function serpRng(semilla){let a=semilla>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function serpAbsMin(){return ((typeof survDay!=='undefined'?survDay:1)-1)*1440+(typeof gameMin!=='undefined'?gameMin:0)}
function serpEnvenenar(total){
 if(total<=0)return;
 if(typeof aranaEnvenenar==='function'){aranaEnvenenar(total);return}
 if(typeof godMode!=='undefined'&&godMode)return;
 P.poisonT=Math.max(P.poisonT||0,total);P.poisonDps=1;P._poisonFxT=0;
}
/* ---------- Nidos por semilla ---------- */
/* Biomas: 3 jungla (verde y coral), 5 pantano (boa). Cuotas por
   especie; el punto exacto lo sortea la semilla del mapa. De las
   verdes, unas cuantas anidan camufladas en un arbol cercano. */
const SERP_CUOTAS=[['verde',12],['coral',10],['boa',9]];
function serpPuntoLibre(x,y){
 const tx=Math.floor(x/T),ty=Math.floor(y/T);
 if(tx<2||ty<2||tx>=MW-2||ty>=MH-2)return false;
 if(!WALK_T.includes(M[ty][tx]))return false;
 if(typeof waterPx==='function'&&waterPx(x,y))return false;
 if(typeof blk==='function'&&blk(x,y))return false;
 if(typeof TREE_TILES!=='undefined'&&TREE_TILES.includes(M[ty][tx]))return false;
 if(typeof insidePlayerBase==='function'&&insidePlayerBase(tx,ty))return false;
 return true;
}
function serpArbolCerca(x,y){
 /* Busco un arbol de jungla a pocos tiles: ahi se camufla la verde. */
 let best=null,bd=1e9;
 const cx=Math.floor(x/T),cy=Math.floor(y/T);
 for(let ty=cy-4;ty<=cy+4;ty++)for(let tx=cx-4;tx<=cx+4;tx++){
  if(ty<1||tx<1||ty>=MH-1||tx>=MW-1)continue;
  if(typeof TREE_TILES!=='undefined'&&!TREE_TILES.includes(M[ty][tx]))continue;
  const d=Math.hypot(tx*T+16-x,ty*T+16-y);
  if(d<bd){bd=d;best=[tx,ty]}
 }
 return best;
}
function serpGenerarNidos(){
 if(SerpNidos||typeof BM==='undefined'||!BM||typeof M==='undefined'||!M)return;
 const rng=serpRng(((typeof mapSeed!=='undefined'?mapSeed:7)*2654435761^0x5E12A7)>>>0);
 const nidos=[];
 const sx=(typeof initialSpawnTX!=='undefined'&&initialSpawnTX!==null)?initialSpawnTX*T:0;
 const sy=(typeof initialSpawnTY!=='undefined'&&initialSpawnTY!==null)?initialSpawnTY*T:0;
 for(const [tipo,cuota] of SERP_CUOTAS){
  const bioma=SERP_TIPOS[tipo].bioma;
  let puestas=0;
  for(let intento=0;intento<cuota*300&&puestas<cuota;intento++){
   const tx=2+Math.floor(rng()*(MW-4)),ty=2+Math.floor(rng()*(MH-4));
   if(BM[ty*MW+tx]!==bioma)continue;
   const x=tx*T+16,y=ty*T+16;
   if(Math.hypot(x-sx,y-sy)<26*T)continue; /* lejos de donde nazco */
   if(nidos.some(n=>Math.hypot(n.x-x,n.y-y)<15*T))continue; /* solas */
   if(!serpPuntoLibre(x,y))continue;
   const nido={id:'sup:'+tipo+':'+puestas,tipo,x,y,arbol:null};
   /* Una de cada tres verdes se camufla en un arbol de su color. */
   if(tipo==='verde'&&puestas%3===0){
    const ar=serpArbolCerca(x,y);
    if(ar)nido.arbol=ar;
   }
   nidos.push(nido);puestas++;
  }
 }
 SerpNidos=nidos;
}
function serpNueva(nido){
 const c=SERP_TIPOS[nido.tipo],d=serpDiff();
 const enArbol=!!nido.arbol;
 const x=enArbol?nido.arbol[0]*T+16:nido.x;
 const y=enArbol?nido.arbol[1]*T+16:nido.y;
 return {id:nido.id,tipo:nido.tipo,x,y,hx:nido.x,hy:nido.y,
  arbol:nido.arbol||null,
  hp:c.hp[d],hpMax:c.hp[d],dir:Math.random()*6.283,fase:Math.random()*6.283,
  estado:enArbol?'arbol':(Math.random()<.55?'enroscada':'idle'),
  t:1+Math.random()*2,atkT:0,spitT:1.6,saltoCd:0,saltoT:0,
  saltoDe:null,saltoA:null,flash:0,muertaT:0,muerta:false,vel:0,aggro:false,
  siseoT:0,aprietaT:0,aprietaTick:0,hist:[]};
}
function serpSincronizar(){
 if(typeof inCave!=='undefined'&&inCave){Serpientes=[];SerpProy=[];return}
 serpGenerarNidos();
 const nidos=SerpNidos||[],ahora=serpAbsMin();
 for(const nido of nidos){
  if(Serpientes.some(s=>s.id===nido.id&&!s.muerta))continue;
  const vuelve=serpientesState.muertas[nido.id];
  if(vuelve&&ahora<vuelve)continue; /* muerta hasta manana: el cadaver no revive al desvanecerse */
  Serpientes=Serpientes.filter(s=>!(s.id===nido.id&&s.muerta));
  if(typeof insidePlayerBase==='function'&&insidePlayerBase(Math.floor(nido.x/T),Math.floor(nido.y/T)))continue; /* nido dentro de base cerrada: no nace hasta abrirla */
  if(Math.hypot(P.x-nido.x,P.y-nido.y)<170)continue; /* nunca encima de mi */
  if(typeof placedBeds!=='undefined'&&placedBeds.some(b=>Math.hypot(b.tx*T-nido.x,b.ty*T-nido.y)<12*T))continue;
  delete serpientesState.muertas[nido.id];
  Serpientes.push(serpNueva(nido));
 }
 Serpientes=Serpientes.filter(s=>nidos.some(n=>n.id===s.id)||s.muertaT>0);
}
/* Si interactuo con el arbol donde esta camuflada, salta y ataca.
   El arbol sigue usable: esto solo despierta a la serpiente. */
function serpienteArbolInteract(tx,ty){
 for(const s of Serpientes){
  if(s.muerta||s.estado!=='arbol'||!s.arbol)continue;
  if(s.arbol[0]===tx&&s.arbol[1]===ty){serpSaltarDelArbol(s);return true}
 }
 return false;
}
function serpSaltarDelArbol(s){
 s.aggro=true;s.estado='preparaSalto';s.t=.34;s._delArbol=true;s.hist=[];
 s.dir=Math.atan2(P.y-s.y,P.x-s.x);
 serpSiseo(s,true);
}
/* ---------- Colisiones ---------- */
function serpPuntoSolido(x,y){
 /* El tile entero de un arbol es solido para mi: antes solo
    bloqueaba la cajita del tronco y el cuerpo, que no tenia
    colision, se dibujaba encima de la palmera al pasar junto a
    ella. Lo mismo vale para muros, cajas, fogatas, mesas, camas,
    hongos y demas objetos colocables de solP/blk. */
 const tx=Math.floor(x/T),ty=Math.floor(y/T);
 if(tx<0||ty<0||tx>=MW||ty>=MH)return true;
 if(typeof TREE_TILES!=='undefined'&&TREE_TILES.includes(M[ty][tx]))return true;
 /* Plantitas tambien: arbusto, flores, jardinera, seco, clasico
    y el arbusto de bayas bloquean su tile entero. */
 if([3,6,7,53,107].includes(M[ty][tx]))return true;
 if(typeof arbustoBayaSolidAt==='function'&&arbustoBayaSolidAt(tx,ty))return true; /* conjunto cacheado: escanear miles de nodos por punto me costaba milisegundos */
 if(typeof solP==='function'&&solP(x,y))return true;
 if(typeof blk==='function'&&blk(x,y))return true;
 return false;
}
function serpBloqueada(x,y,r){
 const o=r*.45;
 const puntos=[[x-o,y-o*.6],[x+o,y-o*.6],[x-o,y+o*.6],[x+o,y+o*.6],[x,y]];
 for(const [px,py] of puntos)if(serpPuntoSolido(px,py))return true;
 return false;
}
function serpCuerpoBloqueado(s,nx,ny){
 /* Reviso cada segmento del cuerpo en la posicion candidata:
    ninguna parte de la serpiente puede quedar sobre un solido. */
 const pts=serpCuerpo(s,[nx,ny],[[s.x,s.y],...s.hist]);
 const antes=serpCuerpo(s);
 let solidos=0,solidosAntes=0;
 for(let i=1;i<pts.length;i++){
  if(serpPuntoSolido(pts[i][0],pts[i][1]))solidos++;
  if(antes[i]&&serpPuntoSolido(antes[i][0],antes[i][1]))solidosAntes++;
 }
 /* Si ya venia rozando un solido, dejo que salga: solo rechazo
    si el movimiento mete mas cuerpo encima del objeto. */
 return solidos>solidosAntes;
}
function serpMover(s,vx,vy,vel,dt){
 /* Rodeo el obstaculo probando giros cada vez mas abiertos,
    hasta salir de lado: con solo el giro corto me quedaba
    atascada pegada a un arbol sin poder pasar. */
 /* Recuerdo por que lado estoy rodeando: sin memoria oscilaba
    izquierda-derecha pegada al arbol y no lo pasaba nunca. */
 if(s.rodeoT>0)s.rodeoT--;else s.rodeo=0;
 const lado=s.rodeo||1;
 const intentos=[[vx,vy,0]];
 if(Math.abs(vx)>.3)intentos.push([vx,0,0]);
 if(Math.abs(vy)>.3)intentos.push([0,vy,0]);
 for(const giro of[.5,1,1.5]){
  const co=Math.cos(giro),si=Math.sin(giro)*lado;
  intentos.push([vx*co-vy*si,vx*si+vy*co,lado],
   [vx*co+vy*si,-vx*si+vy*co,-lado]);
 }
 intentos.push([-vy*lado,vx*lado,lado],[vy*lado,-vx*lado,-lado]);
 /* Deslizarme pegada al tile por el eje puro, sin el pelin de
    avance que me metia la cabeza en el tile y me atascaba. */
 intentos.push([0,lado,lado],[0,-lado,-lado],
  [-lado,0,lado],[lado,0,-lado]);
 const r=SERP_TIPOS[s.tipo].r;
 /* Con rodeo activo pruebo primero solo mi lado: si no, el giro
    cerrado del otro lado ganaba y oscilaba norte-sur sin pasar. */
 const orden=s.rodeoT>0?
  [...intentos.filter(i=>i[2]===0||i[2]===lado),
   ...intentos.filter(i=>i[2]===-lado)]:intentos;
 for(const [dx,dy,sd] of orden){
  const m=Math.hypot(dx,dy);if(m<.01)continue;
  const nx=s.x+dx/m*vel*dt,ny=s.y+dy/m*vel*dt;
  if(serpBloqueada(nx,ny,r)||serpCuerpoBloqueado(s,nx,ny))continue;
  let choca=false;
  for(const o of Serpientes){if(o!==s&&!o.muerta&&o.estado!=='arbol'&&
   Math.hypot(o.x-nx,o.y-ny)<r+SERP_TIPOS[o.tipo].r+6){choca=true;break}}
  if(choca)continue;
  s.x=nx;s.y=ny;s.dir=Math.atan2(dy,dx);s.vel=vel;
  if(sd){s.rodeo=sd;s.rodeoT=110}
  return true;
 }
 s.vel=0;return false;
}
/* ---------- Sonidos ---------- */
let _serpLoop=null,_serpSiseoT=0;
function serpSonido(clave,vol){
 try{if(typeof mute!=='undefined'&&mute)return;
  if(typeof playAU==='function')playAU(clave,vol)}catch(e){}
}
function serpSiseo(s,fuerte){
 const ahora=performance.now();
 if(ahora-_serpSiseoT<1100)return;
 _serpSiseoT=ahora;
 const d=Math.hypot(s.x-P.x,s.y-P.y);
 serpSonido('serpSiseo',Math.max(.15,1-d/460)*(fuerte?1:.75));
}
function serpLoopTick(){
 try{
  if(typeof mute!=='undefined'&&mute){if(_serpLoop&&!_serpLoop.paused)_serpLoop.pause();return}
  let mejor=null,bd=1e9;
  for(const s of Serpientes){if(s.muerta||s.vel<10)continue;
   const d=Math.hypot(s.x-P.x,s.y-P.y);if(d<bd){bd=d;mejor=s}}
  if(!mejor||bd>400){if(_serpLoop&&!_serpLoop.paused)_serpLoop.pause();return}
  if(!_serpLoop){_serpLoop=new Audio('assets/audio/sounds/serpiente_arrastre_loop.ogg');
   _serpLoop.loop=true;_serpLoop.preload='auto'}
  const v=(typeof vol!=='undefined'?vol:1)*Math.max(0,1-bd/400)*.42;
  _serpLoop.volume=Math.min(1,v);
  _serpLoop.playbackRate=mejor.vel>80?1.35:.85;
  if(_serpLoop.paused){const p=_serpLoop.play();if(p&&p.catch)p.catch(()=>{})}
 }catch(e){}
}
/* ---------- Combate ---------- */
function serpHerir(s,dmg,kx,ky){
 if(s.muerta)return false;
 s.hp-=dmg;s.flash=.12;s.aggro=true;
 if(s.estado==='arbol'||s.estado==='enroscada'||s.estado==='idle'){s.estado='persigue';s.hist=[]}
 dmgNum(s.x,s.y-16,dmg,s);
 if(kx||ky){const nx=s.x+kx,ny=s.y+ky;
  if(!serpBloqueada(nx,ny,SERP_TIPOS[s.tipo].r)&&!serpCuerpoBloqueado(s,nx,ny)){s.x=nx;s.y=ny}}
 if(s.hp<=0)serpMorir(s);
 return true;
}
function serpMorir(s){
 if(s.estado==='aprieta'&&typeof P!=='undefined'&&P)P.boaT=0; /* muerta enroscando: me suelta */
 s.muerta=true;s.muertaT=2.8;s.hp=0;s.vel=0;
 serpientesState.muertas[s.id]=serpAbsMin()+1440; /* vuelve manana */
 const d=Math.hypot(s.x-P.x,s.y-P.y);
 serpSonido('serpMuerte',Math.max(.15,1-d/500));
 const suelta=(id,n)=>Pk.push({x:s.x+rr(-12,12),y:s.y+rr(-4,10),kind:'res',id,n});
 suelta('carneSerpiente',s.tipo==='boa'?2:1);
 if(Math.random()<.8)suelta('pielSerpiente',1);
 if(s.tipo!=='boa'&&Math.random()<.7)suelta('venenoArana',1);
 if(typeof kills!=='undefined')kills++;
}
function serpMeleeHit(mid){
 let best=null,bd=1e9;
 const rango=(typeof MELEE_RANGE!=='undefined'&&MELEE_RANGE[mid])||40;
 for(const s of Serpientes){if(s.muerta||s.estado==='arbol')continue;
  const d=Math.hypot(s.x-P.x,(s.y-4)-(P.y-12));
  if(d<rango+SERP_TIPOS[s.tipo].r){
   let da=Math.abs(Math.atan2((s.y-4)-(P.y-12),s.x-P.x)-aim);
   if(da>Math.PI)da=2*Math.PI-da;
   if(da<Math.PI/3&&d<bd){bd=d;best=s}}}
 if(!best)return false;
 return serpHerir(best,(typeof MELEE_DMG!=='undefined'&&MELEE_DMG[mid])||12,
  Math.cos(aim)*9,Math.sin(aim)*9);
}
function serpPunchHit(){
 let best=null,bd=1e9;
 for(const s of Serpientes){if(s.muerta||s.estado==='arbol')continue;
  const d=Math.hypot(s.x-P.x,(s.y-4)-(P.y-12));
  if(d<PUNCH_RANGE+SERP_TIPOS[s.tipo].r){
   let da=Math.abs(Math.atan2((s.y-4)-(P.y-12),s.x-P.x)-aim);
   if(da>Math.PI)da=2*Math.PI-da;
   if(da<Math.PI/3&&d<bd){bd=d;best=s}}}
 if(!best)return false;
 playAU('punch2');
 return serpHerir(best,PUNCH_DMG,Math.cos(aim)*8,Math.sin(aim)*8);
}
function serpBulletHit(b){
 for(const s of Serpientes){if(s.muerta||s.estado==='arbol')continue;
  const dx=s.x-b.x,dy=(s.y-2)-b.y,r=SERP_TIPOS[s.tipo].r;
  if((dx/(r+6))**2+(dy/(r+12))**2<1)return serpHerir(s,b.dmg||10,0,0)}
 return false;
}
function serpDanarJugador(n,veneno){
 if(typeof godMode!=='undefined'&&godMode)return;
 if(typeof calmMode!=='undefined'&&calmMode)return;
 if(P.dead||P.dying)return;
 P.hp-=n*factorPechera();P.hu=Math.max(P.hu,.22);
 dmgNum(P.x,P.y-14,n*factorPechera(),P);
 if(typeof sHurt==='function')sHurt();
 serpEnvenenar(veneno);
}
function serpMorder(s){
 const c=SERP_TIPOS[s.tipo],d=serpDiff();
 s.atkT=s.tipo==='boa'?2.1:1.3;s.estado='ataca';s.t=.3;
 const dist=Math.hypot(s.x-P.x,s.y-P.y);
 serpSonido('serpMordida',Math.max(.25,1-dist/460));
 serpDanarJugador(c.dmg[d],c.veneno[d]);
 /* La boa, tras morder, se enrosca alrededor mio y me aturde:
    5 s en facil, 7 en normal y 10 en dificil, sin texto. En DIOS
    o en calma no me atrapa, y si ya estoy caido tampoco. */
 if(s.tipo==='boa'&&Math.hypot(s.x-P.x,s.y-P.y)<52&&!(P.boaT>0)&&
    !(s.coilCd>0)&&!(P.caidoT>0)&&
    !(typeof godMode!=='undefined'&&godMode)&&
    !(typeof calmMode!=='undefined'&&calmMode)){
  const dur={FACIL:5,NORMAL:7,DIFICIL:10}[serpDiff()];
  s.estado='aprieta';s.aprietaT=dur;s.aprietaTick=.8;s.hist=[];
  P.boaT=dur;P.webT=0;
 }
}
/* ---------- IA ---------- */
function serpientesTick(dt){
 if(P&&P.dead&&P.boaT>0)P.boaT=0; /* muerto enroscado: no quedo aturdido */
 if(!P||P.dead)return;
 if(typeof st!=='undefined'&&st!=='play')return;
 serpSincronizar();
 for(let i=SerpProy.length-1;i>=0;i--){
  const p=SerpProy[i];p.x+=p.vx*dt;p.y+=p.vy*dt;p.vida-=dt;
  let muere=p.vida<=0||serpBloqueada(p.x,p.y,4);
  if(!muere&&Math.hypot(p.x-P.x,p.y-(P.y-10))<15){
   muere=true;
   const c=SERP_TIPOS.verde,d=serpDiff();
   serpDanarJugador(c.escupitajo[d],c.veneno[d]);
  }
  if(muere)SerpProy.splice(i,1);
 }
 for(const s of Serpientes){
  if(s.muerta){s.muertaT-=dt;s.vel=0;continue}
  const c=SERP_TIPOS[s.tipo];
  s.flash=Math.max(0,s.flash-dt);s.atkT=Math.max(0,s.atkT-dt);
  s.saltoCd=Math.max(0,(s.saltoCd||0)-dt);s.spitT=Math.max(0,s.spitT-dt);
  s.coilCd=Math.max(0,(s.coilCd||0)-dt);
  s.vel=0;
  const dP=Math.hypot(P.x-s.x,P.y-s.y);
  const dNido=Math.hypot(s.hx-s.x,s.hy-s.y);
  if(dP>950&&!s.aggro&&s.estado!=='arbol')continue;
  /* Camuflada en el arbol: salta si paso muy cerca. */
  if(s.estado==='arbol'){
   s.fase+=dt*1.4;
   if(dP<74)serpSaltarDelArbol(s);
   continue;
  }
  if(!s.aggro&&dP<c.aggro){
   s.aggro=true;serpSiseo(s,false); /* siseo de aviso al verme */
   /* Al enfadarse se desenrosca: antes el estado seguia en
      'enroscada' mientras perseguia y la boa se veia como una
      bola enroscada en todo momento. */
   if(s.estado==='enroscada'||s.estado==='idle'||s.estado==='camina'){
    s.estado='persigue';s.hist=[];
   }
  }
  if(s.aggro&&(dP>c.leash||dNido>c.leash+170))s.aggro=false;
  if(s.estado==='ataca'){s.t-=dt;s.dir=Math.atan2(P.y-s.y,P.x-s.x);
   if(s.t<=0)s.estado=s.aggro?'persigue':'idle';
   serpRegistrarHist(s);continue}
  if(s.estado==='aprieta'){
   s.aprietaT-=dt;s.aprietaTick-=dt;
   P.boaT=Math.max(P.boaT||0,s.aprietaT); /* aturdimiento y enrosque terminan a la vez */
   s.fase+=dt*2.4;
   /* El centro del enrosque soy yo: quedo metido en el huequito
      de la espiral, con la cabeza de la boa al frente. No me
      frena como la telarana: me aturde, y el aturdimiento lo
      lleva P.boaT en el resto del juego. */
   s.x+=(P.x-s.x)*Math.min(1,dt*7);
   s.y+=((P.y-6)-s.y)*Math.min(1,dt*7);
   s.dir=Math.PI/2+Math.sin(s.fase*.6)*.35;
   if(s.aprietaTick<=0){s.aprietaTick=.8;
    serpDanarJugador(c.aprieta[serpDiff()],0)}
   if(s.aprietaT<=0||dP>120||P.dead){
    s.estado='persigue';s.atkT=Math.max(s.atkT,1.6);s.coilCd=6;
    P.boaT=0; /* me suelta y vuelvo a la normalidad */
   }
   serpRegistrarHist(s);continue;
  }
  if(s.estado==='salta'){
   s.saltoT+=dt/.4;const k=Math.min(1,s.saltoT);
   const nx=s.saltoDe[0]+(s.saltoA[0]-s.saltoDe[0])*k;
   const ny=s.saltoDe[1]+(s.saltoA[1]-s.saltoDe[1])*k;
   if(k>=1){
    /* Aterrizo en el punto libre mas cercano al objetivo: si el
       destino cae sobre un arbol u objeto, retrocedo por el arco. */
    let puesta=false;
    for(let f=1;f>=.15;f-=.08){
     const lx=s.saltoDe[0]+(s.saltoA[0]-s.saltoDe[0])*f;
     const ly=s.saltoDe[1]+(s.saltoA[1]-s.saltoDe[1])*f;
     if(!serpBloqueada(lx,ly,c.r)&&!serpCuerpoBloqueado(s,lx,ly)){
      s.x=lx;s.y=ly;puesta=true;break}
    }
    if(!puesta&&s._delArbol){s.x=s.hx;s.y=s.hy}
   }else if(!serpBloqueada(nx,ny,c.r)){s.x=nx;s.y=ny}
   s.vel=c.velCorre*1.9;s.fase+=dt*24;
   serpRegistrarHist(s);
   if(k>=1){s.estado='persigue';
    if(Math.hypot(P.x-s.x,P.y-s.y)<48&&s.atkT<=0)serpMorder(s)}
   continue;
  }
  if(s.estado==='preparaSalto'){s.t-=dt;
   s.dir=Math.atan2(P.y-s.y,P.x-s.x);s.fase+=dt*5;
   if(s.t<=0){s.estado='salta';s.saltoT=0;s.saltoCd=2.8;
    s.saltoDe=[s.x,s.y];
    const m=Math.hypot(P.x-s.x,P.y-s.y)||1;
    const salto=Math.max(0,Math.min(m-24,s._delArbol?190:150));
    s.saltoA=[s.x+(P.x-s.x)/m*salto,s.y+(P.y-s.y)/m*salto];
    s._delArbol=false;
    serpSonido('serpMordida',.5)}
   serpRegistrarHist(s);continue;
  }
  if(s.aggro){
   s.dir=Math.atan2(P.y-s.y,P.x-s.x);
   /* Coral: se enrosca y salta a media distancia. */
   if(s.tipo==='coral'&&dP>70&&dP<200&&s.saltoCd<=0){
    s.estado='preparaSalto';s.t=.45;serpSiseo(s,true);continue;
   }
   /* Verde: escupe veneno a distancia. */
   if(s.tipo==='verde'&&dP>88&&dP<260&&s.spitT<=0){
    s.spitT=2.4;s.estado='ataca';s.t=.3;
    const sp=272,lead=.3;
    const tx=P.x+(P._vx||0)*lead,ty=(P.y-10)+(P._vy||0)*lead;
    const m=Math.hypot(tx-s.x,ty-s.y)||1;
    SerpProy.push({x:s.x,y:s.y-6,vx:(tx-s.x)/m*sp,vy:(ty-s.y)/m*sp,vida:1.1});
    serpSonido('serpSiseo',.55);
    serpRegistrarHist(s);continue;
   }
   if(dP<c.r+20){if(s.atkT<=0)serpMorder(s);
    if(dP<c.r+12&&dP>0){const nx=s.x-(P.x-s.x)/dP*2.2,ny=s.y-(P.y-s.y)/dP*2.2;
     if(!serpBloqueada(nx,ny,c.r)){s.x=nx;s.y=ny}}}
   else serpMover(s,(P.x-s.x)/dP,(P.y-s.y)/dP,c.velCorre,dt);
   s.fase+=dt*(s.vel>80?15:11);
   serpRegistrarHist(s);
   continue;
  }
  /* En calma: enroscada quieta, idle o paseo corto junto al nido. */
  s.t-=dt;
  if(s.estado==='enroscada'||s.estado==='idle'){
   s.fase+=dt*1.7;
   if(s.t<=0){s.estado='camina';s.hist=[];s.t=1.6+Math.random()*2.6;
    s.dir=Math.random()*6.283}
  }else{
   if(dNido>100)s.dir=Math.atan2(s.hy-s.y,s.hx-s.x);
   if(!serpMover(s,Math.cos(s.dir),Math.sin(s.dir),c.velCamina,dt)){
    s.dir+=2.2+Math.random();s.t=Math.min(s.t,.6)}
   s.fase+=dt*9;
   if(s.t<=0){s.estado=Math.random()<.55?'enroscada':'idle';
    s.t=1.6+Math.random()*3}
  }
  serpRegistrarHist(s);
 }
 serpLoopTick();
}
function serpRegistrarHist(s){
 const h=s.hist,ult=h[0];
 if(!ult||Math.hypot(s.x-ult[0],s.y-ult[1])>1.8){
  h.unshift([s.x,s.y]);
  if(h.length>340)h.length=340;
 }
}
/* Puntos del cuerpo: enroscada es una espiral; en movimiento el
   cuerpo sigue el rastro de la cabeza con ondulacion en S. */
function serpCuerpo(s,cabeza,hist){
 const c=SERP_TIPOS[s.tipo],pts=[];
 const enroscada=(s.estado==='enroscada'&&!s.aggro)||s.estado==='arbol'||
  s.estado==='preparaSalto'||s.estado==='aprieta'||s.muerta;
 if(s.estado==='aprieta'){
  /* Espiral ancha alrededor del personaje: el hueco del centro
     deja ver el sprite metido dentro y la boa aprieta con un
     pulso suave de radio. */
  const radioBase=25.5+Math.sin(s.fase*2.2)*1.4;
  for(let i=0;i<c.seg;i++){
   const k=i/(c.seg-1);
   const an=Math.PI/2-1.2-k*7.6;
   const rad=radioBase*(1-k*.42);
   pts.push([s.x+Math.cos(an)*rad,s.y+Math.sin(an)*rad*.78]);
  }
  pts[0]=[s.x+Math.cos(s.dir)*radioBase*.98,
   s.y+Math.sin(s.dir)*radioBase*.76];
  return pts;
 }
 if(enroscada){
  const radioBase=s.tipo==='boa'?9:6.6;
  for(let i=0;i<c.seg;i++){
   const k=i/(c.seg-1);
   const an=s.dir+2.4+k*7.6+Math.sin(s.fase*.7)*.08;
   const rad=radioBase*(1-k*.72);
   pts.push([s.x+Math.cos(an)*rad,s.y+Math.sin(an)*rad*.66]);
  }
  pts[0]=[s.x+Math.cos(s.dir)*radioBase*.95,
   s.y+Math.sin(s.dir)*radioBase*.62];
  return pts;
 }
 const hx=cabeza?cabeza[0]:s.x,hy=cabeza?cabeza[1]:s.y;
 const rastro=hist||s.hist;
 let dist=0,prev=[hx,hy],hi=0;
 pts.push([hx,hy]);
 for(let i=1;i<c.seg;i++){
  const meta=i*c.segLen;
  let p=null;
  while(hi<rastro.length){
   const q=rastro[hi];
   const dd=Math.hypot(q[0]-prev[0],q[1]-prev[1]);
   if(dist+dd>=meta){
    const f=dd>0?(meta-dist)/dd:0;
    p=[prev[0]+(q[0]-prev[0])*f,prev[1]+(q[1]-prev[1])*f];
    break;
   }
   dist+=dd;prev=q;hi++;
  }
  if(!p)p=[hx-Math.cos(s.dir)*meta,hy-Math.sin(s.dir)*meta];
  /* Ondulacion en S: cada segmento se aparta de lado al avanzar. */
  const amp=s.vel>8?1.44:.48;
  const lado=Math.sin(s.fase-i*.72)*amp*(i/c.seg);
  const an=Math.atan2(pts[i-1][1]-p[1],pts[i-1][0]-p[0])+Math.PI/2;
  let q=[p[0]+Math.cos(an)*lado,p[1]+Math.sin(an)*lado*.7];
  /* El balanceo en S nunca mete un segmento sobre un solido:
     si el apartado cae en arbol u objeto, lo recorto. */
  if(serpPuntoSolido(q[0],q[1]))q=p;
  if(serpPuntoSolido(q[0],q[1]))q=[pts[i-1][0],pts[i-1][1]];
  pts.push(q);
 }
 return pts;
}
/* ---------- Dibujo ---------- */
/* Pintura detallada por especie: escamas, rayas amarillas en la
   verde, anillos en la coral, diamantes en la boa, brillos, ojos
   y lengua bifida. Nada de colores planos. */
function serpColorSeg(s,i){
 const c=SERP_TIPOS[s.tipo];
 if(s.tipo==='coral'){
  const patron=['#1c1c22','#f0ead8','#d8342a','#f0ead8'];
  return patron[Math.floor(i/1.6)%4];
 }
 return i%2?c.base:c.claro;
}
function drawSerpHuevos(cx,cy,x,y){
 X.save();
 for(const [hx,hy] of[[-7,3],[0,6],[7,3],[0,0]]){
  X.fillStyle='#e9e2cc';X.beginPath();
  X.ellipse(x-cx+hx,y-cy+hy,4.6,3.6,.4,0,6.3);X.fill();
  X.strokeStyle='rgba(120,105,70,.8)';X.lineWidth=1;X.stroke();
  X.fillStyle='rgba(160,140,95,.85)';
  X.fillRect(x-cx+hx-2,y-cy+hy-1,1.6,1.6);
  X.fillRect(x-cx+hx+1.4,y-cy+hy+1,1.3,1.3);
 }
 X.restore();
}
function serpSegmento(s,c,i,px,py,rad){
   const grad=X.createRadialGradient(px-rad*.4,py-rad*.45,rad*.2,px,py,rad*1.2);
   const col=serpColorSeg(s,i);
   grad.addColorStop(0,s.tipo==='coral'?col:c.claro);
   grad.addColorStop(.55,col);
   grad.addColorStop(1,s.tipo==='coral'?col:c.osc);
   X.fillStyle=grad;X.beginPath();
   X.ellipse(px,py,rad,rad*.8,0,0,6.3);X.fill();
   X.strokeStyle=c.borde;X.lineWidth=0.66;X.stroke();
   /* Escamas: arquitos oscuros sobre cada segmento. */
   X.strokeStyle=s.tipo==='coral'?'rgba(0,0,0,.35)':'rgba(0,0,0,.28)';
   X.lineWidth=0.6;
   for(const [ex,ey] of[[-.4,-.2],[.15,-.35],[.45,.1],[-.1,.3]]){
    X.beginPath();
    X.arc(px+ex*rad,py+ey*rad,rad*.34,Math.PI*.15,Math.PI*.85);X.stroke();
   }
   /* Marca de la especie. */
   if(s.tipo==='verde'&&i%3===0){
    X.strokeStyle=c.marca;X.lineWidth=1.2;
    X.beginPath();
    X.moveTo(px-rad*.75,py+rad*.35);
    X.quadraticCurveTo(px,py-rad*.55,px+rad*.75,py+rad*.35);X.stroke();
   }
   if(s.tipo==='boa'&&i%4===1){
    X.fillStyle=c.marca;X.beginPath();
    X.moveTo(px,py-rad*.72);X.lineTo(px+rad*.62,py);
    X.lineTo(px,py+rad*.72);X.lineTo(px-rad*.62,py);
    X.closePath();X.fill();
    X.strokeStyle=c.claro;X.lineWidth=0.66;X.stroke();
    X.fillStyle='rgba(226,193,132,.8)';X.beginPath();
    X.moveTo(px,py-rad*.34);X.lineTo(px+rad*.3,py);
    X.lineTo(px,py+rad*.34);X.lineTo(px-rad*.3,py);
    X.closePath();X.fill();
   }
   /* Brillo humedo arriba. */
   X.fillStyle='rgba(255,255,255,.34)';X.beginPath();
   X.ellipse(px-rad*.34,py-rad*.42,rad*.36,rad*.16,-.5,0,6.3);X.fill();
}
function drawSerpientes(cx,cy,dl,solo){
 const t=Date.now()/1000;
 if(!solo||solo==='ambiente')for(const n of (SerpNidos||[])){
  if(Math.abs(n.x-cx-VW/2)>VW/2+90||Math.abs(n.y-cy-VH/2)>VH/2+90)continue;
  drawSerpHuevos(cx,cy,n.x+14,n.y+10);
 }
 if(!solo||solo==='ambiente')for(const p of SerpProy){
  const x=Math.round(p.x-cx),y=Math.round(p.y-cy);
  X.fillStyle='rgba(96,205,64,.95)';
  X.beginPath();X.arc(x,y,4,0,6.3);X.fill();
  X.fillStyle='rgba(220,255,170,.9)';X.fillRect(x-2,y-2,2,2);
 }
 const orden=solo==='ambiente'?[]:solo?[solo]:[...Serpientes].sort((a,b)=>a.y-b.y);
 for(const s of orden){
  const c=SERP_TIPOS[s.tipo];
  const x=s.x-cx,y=s.y-cy;
  if(x<-90||x>VW+90||y<-90||y>VH+90)continue;
  const muerta=s.muerta;if(muerta&&s.muertaT<=0)continue;
  const enArbol=s.estado==='arbol';
  let alfa=muerta?Math.min(1,s.muertaT):1-dl.dark*.32;
  if(enArbol)alfa*=.62; /* camuflada entre las hojas */
  if(!s.aggro&&(s.estado==='enroscada'||s.estado==='idle')&&s.tipo!=='boa')
   alfa*=.88; /* escondida en la hierba */
  const saltoK=s.estado==='salta'?Math.sin(Math.min(1,s.saltoT)*Math.PI):0;
  const pts=serpCuerpo(s);
  /* Sombra suave siguiendo el cuerpo. */
  X.save();X.globalAlpha=alfa*.28;X.fillStyle='#000';
  for(let i=pts.length-1;i>=0;i-=2){
   const k=1-i/pts.length;
   X.beginPath();
   X.ellipse(pts[i][0]-cx,pts[i][1]-cy+6+saltoK*10,
    c.ancho*(.45+k*.75),c.ancho*.42*(.45+k*.75),0,0,6.3);X.fill();
  }
  X.restore();
  X.save();X.globalAlpha=alfa;
  if(s.flash>0){X.shadowColor='#fff';X.shadowBlur=9}
  const sube=saltoK*9.6+(enArbol?26:0);
  /* Cuerpo de la cola a la cabeza, con contorno y volumen. Al
     enroscarme, la mitad de atras va detras del personaje y la
     de adelante se dibuja despues, encima de mis piernas: asi
     se me ve metido en el huequito de la boa. */
  for(let i=pts.length-1;i>=1;i--){
   const k=1-i/(pts.length-1);
   const rad=c.ancho*(.34+k*.78)*(s.tipo==='boa'&&i>pts.length*.55?.92:1);
   const px=pts[i][0]-cx,py=pts[i][1]-cy-sube;
   if(s.estado==='aprieta'&&py>P.y-10-cy)continue;
   serpSegmento(s,c,i,px,py,rad);
  }
  /* Cabeza detallada, girando hacia donde va. Enroscandome va
     al frente y la dibuja drawBoaFrente, encima de mis piernas. */
  if(s.estado==='aprieta'){X.restore();
   if(s.hp<s.hpMax){ /* barrita siempre que este herida, tambien de lejos */
    const w=34,k=Math.max(0,s.hp/s.hpMax);
    X.fillStyle='rgba(0,0,0,.55)';X.fillRect(x-w/2,y-c.r-24,w,4);
    X.fillStyle=k>.4?'#7ac74f':'#e0483a';X.fillRect(x-w/2,y-c.r-24,w*k,4);
   }
   continue}
  const hx=pts[0][0]-cx,hy=pts[0][1]-cy-sube;
  X.save();X.translate(hx,hy);X.rotate(s.dir);
  const hr=c.ancho*1.12;
  const gradH=X.createRadialGradient(-hr*.3,-hr*.4,hr*.2,0,0,hr*1.3);
  gradH.addColorStop(0,c.claro);gradH.addColorStop(.55,c.base);
  gradH.addColorStop(1,c.osc);
  X.fillStyle=gradH;X.beginPath();
  X.ellipse(0,0,hr*1.28,hr*.92,0,0,6.3);X.fill();
  X.strokeStyle=c.borde;X.lineWidth=0.84;X.stroke();
  /* Placas de la cabeza. */
  X.strokeStyle='rgba(0,0,0,.32)';X.lineWidth=0.66;
  X.beginPath();X.moveTo(-hr*.7,0);X.quadraticCurveTo(0,-hr*.5,hr*.9,0);X.stroke();
  X.beginPath();X.moveTo(-hr*.2,-hr*.8);X.quadraticCurveTo(hr*.3,0,-hr*.2,hr*.8);X.stroke();
  if(s.tipo==='verde'){
   X.strokeStyle=c.marca;X.lineWidth=1.08;
   X.beginPath();X.moveTo(-hr*.85,-hr*.4);
   X.quadraticCurveTo(-hr*.1,-hr*.95,hr*.55,-hr*.42);X.stroke();
  }
  if(s.tipo==='coral'){
   X.fillStyle='#d8342a';X.beginPath();
   X.ellipse(-hr*.55,0,hr*.34,hr*.8,0,0,6.3);X.fill();
  }
  /* Mandibula y colmillos al atacar. */
  const abre=(s.estado==='ataca'||s.estado==='preparaSalto')?1:.25;
  X.strokeStyle=c.borde;X.lineWidth=0.96;
  X.beginPath();X.moveTo(hr*.35,-hr*.55*abre);
  X.quadraticCurveTo(hr*1.3,0,hr*.35,hr*.55*abre);X.stroke();
  if(abre>.5){
   X.fillStyle='#f6efdc';
   for(const lado of[-1,1]){
    X.beginPath();
    X.moveTo(hr*.95,lado*hr*.34);X.lineTo(hr*1.42,lado*hr*.16);
    X.lineTo(hr*.98,lado*hr*.1);X.closePath();X.fill();
   }
  }
  /* Lengua bifida que sale y entra. */
  if(!muerta&&Math.sin(t*3.1+s.fase*2)>.45){
   X.strokeStyle='#d8344a';X.lineWidth=1.02;X.lineCap='round';
   X.beginPath();X.moveTo(hr*1.22,0);X.lineTo(hr*1.85,0);X.stroke();
   X.beginPath();X.moveTo(hr*1.85,0);X.lineTo(hr*2.15,-hr*.24);X.stroke();
   X.beginPath();X.moveTo(hr*1.85,0);X.lineTo(hr*2.15,hr*.24);X.stroke();
  }
  if(!muerta){
   for(const lado of[-1,1]){
    X.fillStyle=s.tipo==='verde'?'rgba(216,255,94,.3)':
     s.tipo==='coral'?'rgba(255,90,58,.32)':'rgba(255,176,58,.3)';
    X.beginPath();X.arc(hr*.28,lado*hr*.52,hr*.42,0,6.3);X.fill();
    X.fillStyle=c.ojo;X.beginPath();
    X.arc(hr*.28,lado*hr*.52,hr*.26,0,6.3);X.fill();
    X.fillStyle='#101408';X.beginPath();
    X.ellipse(hr*.32,lado*hr*.52,hr*.09,hr*.2,0,0,6.3);X.fill();
    X.fillStyle='#fff';X.fillRect(hr*.14,lado*hr*.52-hr*.16,hr*.13,hr*.13);
   }
  }
  X.restore();
  /* Hierba encima cuando esta escondida en calma. */
  if(!s.aggro&&!muerta&&(s.estado==='enroscada'||s.estado==='idle')&&!enArbol){
   X.strokeStyle='rgba(46,110,52,.85)';X.lineWidth=0.96;X.lineCap='round';
   for(let i=0;i<14;i++){
    const gx=x-10.8+((i*37)%22),gy=y+3.6-((i*23)%8);
    X.beginPath();X.moveTo(gx,gy);
    X.quadraticCurveTo(gx+1.2,gy-5.4,gx+((i%3)-1)*3,gy-9-(i%4)*1.2);X.stroke();
   }
  }
  X.restore();
  if(!muerta&&s.hp<s.hpMax){ /* barrita siempre que este herida, tambien de lejos */
   const w=34,k=Math.max(0,s.hp/s.hpMax);
   X.fillStyle='rgba(0,0,0,.55)';X.fillRect(x-w/2,y-c.r-24,w,4);
   X.fillStyle=k>.4?'#7ac74f':'#e0483a';X.fillRect(x-w/2,y-c.r-24,w*k,4);
  }
 }
}

/* Mitad delantera del enrosque: se dibuja despues del personaje,
   encima de las piernas, con la cabeza de la boa al frente. */
function drawBoaFrente(cx,cy,dl,s){
 if(!s||s.muerta||s.estado!=='aprieta')return;
 const c=SERP_TIPOS[s.tipo],pts=serpCuerpo(s);
 const alfa=1-dl.dark*.32;
 X.save();X.globalAlpha=alfa;
 if(s.flash>0){X.shadowColor='#fff';X.shadowBlur=9}
 for(let i=pts.length-1;i>=1;i--){
  const k=1-i/(pts.length-1);
  const rad=c.ancho*(.34+k*.78)*(i>pts.length*.55?.92:1);
  const px=pts[i][0]-cx,py=pts[i][1]-cy;
  if(py<=P.y-10-cy)continue;
  serpSegmento(s,c,i,px,py,rad);
 }
 /* Cabeza al frente, mirandome, con ojos y lengua. */
 const hx=pts[0][0]-cx,hy=pts[0][1]-cy,hr=c.ancho*1.12;
 X.save();X.translate(hx,hy);X.rotate(s.dir+Math.PI);
 const gradH=X.createRadialGradient(-hr*.3,-hr*.4,hr*.2,0,0,hr*1.3);
 gradH.addColorStop(0,c.claro);gradH.addColorStop(.55,c.base);
 gradH.addColorStop(1,c.osc);
 X.fillStyle=gradH;X.beginPath();
 X.ellipse(0,0,hr*1.28,hr*.92,0,0,6.3);X.fill();
 X.strokeStyle=c.borde;X.lineWidth=0.84;X.stroke();
 X.strokeStyle='rgba(0,0,0,.32)';X.lineWidth=0.66;
 X.beginPath();X.moveTo(-hr*.7,0);X.quadraticCurveTo(0,-hr*.5,hr*.9,0);X.stroke();
 X.strokeStyle=c.borde;X.lineWidth=0.96;
 X.beginPath();X.moveTo(hr*.35,-hr*.14);
 X.quadraticCurveTo(hr*1.3,0,hr*.35,hr*.14);X.stroke();
 if(Math.sin(Date.now()/1000*3.1+s.fase*2)>.45){
  X.strokeStyle='#d8344a';X.lineWidth=1.02;X.lineCap='round';
  X.beginPath();X.moveTo(hr*1.22,0);X.lineTo(hr*1.85,0);X.stroke();
  X.beginPath();X.moveTo(hr*1.85,0);X.lineTo(hr*2.15,-hr*.24);X.stroke();
  X.beginPath();X.moveTo(hr*1.85,0);X.lineTo(hr*2.15,hr*.24);X.stroke();
 }
 for(const lado of[-1,1]){
  X.fillStyle='rgba(255,176,58,.3)';
  X.beginPath();X.arc(hr*.28,lado*hr*.52,hr*.42,0,6.3);X.fill();
  X.fillStyle=c.ojo;X.beginPath();
  X.arc(hr*.28,lado*hr*.52,hr*.26,0,6.3);X.fill();
  X.fillStyle='#101408';X.beginPath();
  X.ellipse(hr*.32,lado*hr*.52,hr*.09,hr*.2,0,0,6.3);X.fill();
  X.fillStyle='#fff';X.fillRect(hr*.14,lado*hr*.52-hr*.16,hr*.13,hr*.13);
 }
 X.restore();X.restore();
}
function serpientesReset(){
 Serpientes=[];SerpNidos=null;SerpProy=[];serpientesState={muertas:{}};
 if(_serpLoop&&!_serpLoop.paused)_serpLoop.pause();
}
function serpientesSave(){return serpientesState}
function serpientesLoad(d){
 serpientesReset();
 if(d&&typeof d==='object'&&d.muertas)serpientesState={muertas:d.muertas};
}
