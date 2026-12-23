/* Escorpiones del desierto: dorado y negro/gris, solos y enterrados
   en la arena. Emboscan si me acerco o los hiero, aguijon con veneno
   fuerte, vida y ataque segun dificultad. Muertos quedan muertos
   hasta el dia siguiente, como aranas, serpientes y ratas. */
let Escorpiones=[],EscorpionNidos=[],escorpionesState={muertas:{}};
const ESC_TIPOS={
 dorado:{r:7,largo:30,alto:14,hp:[45,65,90],dmg:[6,9,12],veneno:[8,12,18],vel:46,velRapida:86,aggro:120,
  base:'#c9962e',claro:'#f2c14e',oscuro:'#8a5f14',borde:'#5c3d08',pinza:'#a8791f'},
 negro:{r:8,largo:32,alto:15,hp:[55,80,110],dmg:[7,10,14],veneno:[10,14,20],vel:44,velRapida:82,aggro:120,
  base:'#3a3f47',claro:'#6b7280',oscuro:'#1f232a',borde:'#101318',pinza:'#2b3038'}};
function escDiff(){return (typeof diff!=='undefined'&&diff==='facil')?0:(typeof diff!=='undefined'&&diff==='dificil')?2:1}
function escAbsMin(){return (typeof survDay!=='undefined'?survDay:1)*1440+(typeof gameMin!=='undefined'?gameMin:720)}
function escRng(s){return function(){s=(s*1664525+1013904223)>>>0;return s/4294967296}}
function escBloqueada(x,y,r){
 if(typeof inCave!=='undefined'&&inCave)return true;
 /* Uso la misma solidez que mi personaje (solP/blk) y el tile
    entero de arboles y plantitas. Antes preguntaba por solidAt,
    que no existe en el juego, y me cruzaba por encima de todo. */
 const punto=(px,py)=>{
  const tx=Math.floor(px/T),ty=Math.floor(py/T);
  const t=(typeof M!=='undefined'&&M[ty])?M[ty][tx]:0;
  if([3,6,7,21,22,23,30,31,33,42,53,100,107].includes(t))return true;
  if(typeof arbustoBayaSolidAt==='function'&&arbustoBayaSolidAt(tx,ty))return true; /* conjunto cacheado: escanear miles de nodos por punto me costaba milisegundos */
  if(typeof solP==='function'&&solP(px,py))return true;
  if(typeof blk==='function'&&blk(px,py))return true;
  return false};
 if(punto(x,y))return true;
 for(const[dx,dy]of[[r,0],[-r,0],[0,r],[0,-r],[r*.7,r*.7],[-r*.7,r*.7],[r*.7,-r*.7],[-r*.7,-r*.7]])
  if(punto(x+dx,y+dy))return true;
 return false}
function escLibre(x,y,r,propio){
 if(escBloqueada(x,y,r))return false;
 if(P&&Math.hypot(x-P.x,y-P.y)<r+13)return false;
 for(const e of Escorpiones)if(e!==propio&&!e.muerta&&Math.hypot(x-e.x,y-e.y)<r+8)return false;
 if(typeof Aranas!=='undefined')for(const e of Aranas)if(!e.muerta&&Math.hypot(x-e.x,y-e.y)<r+12)return false;
 if(typeof Serpientes!=='undefined')for(const e of Serpientes)if(!e.muerta&&Math.hypot(x-e.x,y-e.y)<r+10)return false;
 if(typeof Ratas!=='undefined')for(const e of Ratas)if(!e.muerta&&Math.hypot(x-e.x,y-e.y)<r+7)return false;
 if(typeof Z!=='undefined')for(const e of Z)if(e.hp>0&&Math.hypot(x-e.x,y-e.y)<r+13)return false;
 return true}
function escGenerarNidos(){
 const rng=escRng(((typeof mapSeed!=='undefined'?mapSeed:7)*2654435761^0xE5C0)>>>0);
 const nidos=[],cuota={dorado:7,negro:7};
 for(const tipo of['dorado','negro']){
  let puestas=0,guardia=0;
  while(puestas<cuota[tipo]&&guardia++<60000){
   const tx=1+Math.floor(rng()*(MW-2)),ty=1+Math.floor(rng()*(MH-2));
   if(BM[ty*MW+tx]!==1)continue;
   const x=tx*T+16,y=ty*T+16;
   if(escBloqueada(x,y,ESC_TIPOS[tipo].r))continue; /* solo terreno: el nido sale igual con la misma semilla */
   if(nidos.some(n=>Math.hypot(n.x-x,n.y-y)<11*T))continue;
   nidos.push({id:'desierto:'+tipo+':'+puestas,tipo,x,y});puestas++}}
 EscorpionNidos=nidos;return nidos}
function escNuevo(nido){
 const t=ESC_TIPOS[nido.tipo],d=escDiff();
 return{id:nido.id,tipo:nido.tipo,x:nido.x,y:nido.y,hx:nido.x,hy:nido.y,
  hp:t.hp[d],hpMax:t.hp[d],dir:Math.random()*6.283,vel:0,estado:'enterrado',
  aggro:false,atkT:0,ph:Math.random()*6.283,muerta:false,muertaT:0,flash:0,enterradoT:0}}
function escSincronizar(){
 if(!EscorpionNidos.length)escGenerarNidos();
 const ahora=escAbsMin();
 Escorpiones=Escorpiones.filter(e=>!(e.muerta&&e.muertaT<=0&&(escorpionesState.muertas[e.id]||0)<=ahora));
 for(const nido of EscorpionNidos){
  if(Escorpiones.some(e=>e.id===nido.id))continue;
  if((escorpionesState.muertas[nido.id]||0)>ahora)continue;
  if(typeof insidePlayerBase==='function'&&insidePlayerBase(Math.floor(nido.x/T),Math.floor(nido.y/T)))continue; /* nido dentro de base cerrada: no nace hasta abrirla */
  if(P&&Math.hypot(P.x-nido.x,P.y-nido.y)<170)continue;
  if(typeof placedBeds!=='undefined'&&placedBeds.some(b=>Math.hypot(b.x-nido.x,b.y-nido.y)<300))continue;
  Escorpiones.push(escNuevo(nido))}}
function escorpionesSave(){return{muertas:escorpionesState.muertas}}
function escorpionesLoad(d){escorpionesState={muertas:(d&&d.muertas)||{}};Escorpiones=[];EscorpionNidos=[]}
function escorpionesReset(){escorpionesState={muertas:{}};Escorpiones=[];EscorpionNidos=[]}
function escHerir(a,dmg,kx,ky){
 if(!a||a.muerta)return false;
 a.hp-=dmg;a.flash=.12;a.aggro=true;if(a.estado==='enterrado')a.estado='idle';
 if(typeof dmgNum==='function')dmgNum(a.x,a.y-14,dmg,a);
 if(a.hp<=0){a.muerta=true;a.muertaT=2.6;a.vel=0;a.aggro=false;
  escorpionesState.muertas[a.id]=escAbsMin()+1440;
  if(typeof Pk!=='undefined'){Pk.push({x:a.x-6,y:a.y+4,kind:'res',id:'carneEscorpion',n:1});
   Pk.push({x:a.x+7,y:a.y+5,kind:'res',id:'aguijon',n:1})}}
 return true}
function escMeleeHit(mid){
 let best=null,bd=1e9;const rango=(typeof MELEE_RANGE!=='undefined'&&MELEE_RANGE[mid])||40;
 for(const a of Escorpiones){if(a.muerta||a.estado==='enterrado')continue; /* recorro todos mis escorpiones: el «solo» era del dibujo por capas y aqui rompia el golpe */
  const d=Math.hypot(a.x-P.x,(a.y-4)-(P.y-12));
  if(d<rango+10){let da=Math.abs(Math.atan2((a.y-4)-(P.y-12),a.x-P.x)-aim);
   if(da>Math.PI)da=2*Math.PI-da;
   if(da<Math.PI/3&&d<bd){bd=d;best=a}}}
 if(!best)return false;
 return escHerir(best,(typeof MELEE_DMG!=='undefined'&&MELEE_DMG[mid])||12,Math.cos(aim)*4,Math.sin(aim)*4)}
function escBulletHit(b){
 for(const a of Escorpiones){if(a.muerta||a.estado==='enterrado')continue;
  const dx=a.x-b.x,dy=(a.y-4)-b.y;
  if((dx/16)**2+(dy/21)**2<1)return escHerir(a,b.dmg||10,b.vx*.02,b.vy*.02)}
 return false}
function escMover(a,ang,vel,dt){
 const r=ESC_TIPOS[a.tipo].r;
 for(const giro of[0,.6,-.6,1.2,-1.2,1.9,-1.9]){
  const nx=a.x+Math.cos(ang+giro)*vel*dt,ny=a.y+Math.sin(ang+giro)*vel*dt;
  if(escLibre(nx,ny,r,a)){a.x=nx;a.y=ny;a.dir=ang+giro;a.vel=vel;return true}}
 a.vel=0;return false}
function escorpionesTick(dt){
 if(typeof inCave!=='undefined'&&inCave)return;
 escSincronizar();
 const d=escDiff();
 for(const a of Escorpiones){
  a.flash=Math.max(0,a.flash-dt);
  if(a.muerta){a.muertaT=Math.max(0,a.muertaT-dt);a.vel=0;continue}
  const t=ESC_TIPOS[a.tipo],dP=Math.hypot(P.x-a.x,P.y-a.y);
  a.atkT=Math.max(0,a.atkT-dt);a.ph+=dt*(a.vel>60?16:a.vel>0?11:2.2);
  if(a.estado==='enterrado'){
   a.vel=0;
   if(dP<t.aggro||a.aggro){a.estado='idle';a.aggro=true;a.dir=Math.atan2(P.y-a.y,P.x-a.x)}
   continue}
  if(!a.aggro&&dP<t.aggro)a.aggro=true;
  if(a.aggro){
   if(dP>560){a.aggro=false;a.estado='vuelve';continue}
   const ang=Math.atan2(P.y-a.y,P.x-a.x);a.dir=ang;
   if(dP>30)escMover(a,ang,dP>170?t.velRapida:t.vel,dt);
   else{a.vel=0;
    if(a.atkT<=0){a.atkT=1.15;a.estado='ataca';
     if(!godMode&&!P.dead){P.hp-=t.dmg[d]*factorPechera();P.hu=.2;
      if(typeof dmgNum==='function')dmgNum(P.x,P.y-12,t.dmg[d]*factorPechera(),P);
      if(typeof poisonPlayer==='function')poisonPlayer(t.veneno[d]);
      if(typeof sHurt==='function')sHurt()}}}
   continue}
  if(a.estado==='vuelve'){
   const dh=Math.hypot(a.hx-a.x,a.hy-a.y);
   if(dh<12){a.estado='enterrado';a.vel=0}
   else escMover(a,Math.atan2(a.hy-a.y,a.hx-a.x),t.vel*.7,dt);
   continue}
  a.estado='idle';a.vel=0}}
function drawEscorpiones(cx,cy,dl,solo){
 const ahora=Date.now()/1000;
 for(const a of Escorpiones){
  if(a.muerta&&a.muertaT<=0)continue;
  const x=Math.round(a.x-cx),y=Math.round(a.y-cy);
  if(x<-50||x>VW+50||y<-50||y>VH+50)continue;
  const t=ESC_TIPOS[a.tipo];
  X.save();X.globalAlpha=(a.muerta?Math.min(1,Math.max(0,a.muertaT/.8)):1)*(1-dl.dark*.55); /* cadaver visible y desvanecido solo al final */
  if(a.estado==='enterrado'&&!a.muerta){
   /* Monticulo de arena con granos y solo la punta del aguijon asomando */
   X.fillStyle='rgba(0,0,0,.18)';X.beginPath();X.ellipse(x,y+4,17,5,0,0,6.3);X.fill();
   const g=X.createLinearGradient(x,y-8,x,y+6);g.addColorStop(0,'#e8cf96');g.addColorStop(1,'#c9a862');
   X.fillStyle=g;X.beginPath();X.ellipse(x,y+1,16,7,0,Math.PI,0);X.closePath();X.fill();
   X.fillStyle='#b8934f';
   for(let i=0;i<9;i++){const gx=x-13+((i*37)%26),gy=y-3+((i*13)%6);X.fillRect(gx,gy,2,1)}
   X.strokeStyle=t.oscuro;X.lineWidth=2.4;X.lineCap='round';
   X.beginPath();X.moveTo(x+9,y-2);X.quadraticCurveTo(x+15,y-9,x+11,y-13);X.stroke();
   X.fillStyle=t.borde;X.beginPath();X.moveTo(x+11,y-16);X.lineTo(x+13.5,y-11);X.lineTo(x+8.5,y-11);X.closePath();X.fill();
   X.restore();continue}
  X.fillStyle='rgba(0,0,0,.28)';X.beginPath();X.ellipse(x,y+6,t.largo*.48,4.5,0,0,6.3);X.fill();
  X.translate(x,y);X.rotate(a.dir);
  const paso=Math.sin(a.ph),ataque=a.estado==='ataca'?1:0;
  /* Muerte: se voltea patas arriba con un espasmo de patitas al
     principio y la cola caida a un lado. Vale para el dorado y
     para el negro, que antes se quedaba estatico como si nada. */
  const muertaK=a.muerta?Math.min(1,(2.6-a.muertaT)/.45):0;
  const espasmo=a.muerta&&a.muertaT>1.7?Math.sin(ahora*34+a.ph)*2.2*(a.muertaT-1.7):0;
  if(a.muerta)X.rotate(muertaK*.55);
  /* Patas articuladas con franjas, alternadas */
  X.lineCap='round';
  for(const lado of[-1,1])for(let i=0;i<4;i++){
   const bx=-7+i*4.6,sw=Math.sin(a.ph+(i%2?Math.PI:0)+(lado>0?Math.PI:0))*(a.vel>0?2.6:.5);
   const rec=muertaK,tem=espasmo*(i%2?1:-1);
   X.strokeStyle=t.oscuro;X.lineWidth=2.2;
   X.beginPath();X.moveTo(bx,lado*3.4);
   X.lineTo(bx-2+sw*(1-rec)+tem,lado*(8-rec*2.6));
   X.lineTo(bx-4.5+sw*1.4*(1-rec)+rec*3.4+tem*1.4,lado*(11.5-rec*3.6));X.stroke();
   X.strokeStyle=t.claro;X.lineWidth=.9;
   X.beginPath();X.moveTo(bx-2+sw*(1-rec)+tem,lado*(8-rec*2.6));
   X.lineTo(bx-3.2+sw*1.2*(1-rec)+rec*2.2+tem,lado*(9.8-rec*4.6));X.stroke()}
  /* Cola curvada por segmentos sobre el lomo, aguijon al frente */
  const cola=[[-12,0],[-16,-2+muertaK*3],[-18,-6+muertaK*8],[-16,-10+muertaK*14],[-12,-12+muertaK*17],[-7,-12+muertaK*18]]; /* muerta: la cola se desploma a un lado */
  for(let i=0;i<cola.length-1;i++){
   X.strokeStyle=i%2?t.base:t.oscuro;X.lineWidth=4.6-i*.45;
   X.beginPath();X.moveTo(cola[i][0],cola[i][1]);X.lineTo(cola[i+1][0],cola[i+1][1]);X.stroke();
   X.fillStyle=t.claro;X.beginPath();X.arc(cola[i][0],cola[i][1]-1.4,1.1,0,6.3);X.fill()}
  X.fillStyle=t.borde;X.beginPath();
  X.moveTo(-7,-12+muertaK*18);X.quadraticCurveTo(-2,-14-ataque*2+muertaK*19,1,-11+muertaK*18);X.quadraticCurveTo(-3,-9+muertaK*18,-7,-10+muertaK*18);X.closePath();X.fill();
  X.fillStyle='rgba(255,255,255,.5)';X.fillRect(-4,-12.6+muertaK*18,2.4,1);
  /* Cuerpo segmentado con degradado, manchas y brillo */
  const g=X.createLinearGradient(0,-7,0,7);
  g.addColorStop(0,t.claro);g.addColorStop(.45,t.base);g.addColorStop(1,t.oscuro);
  X.fillStyle=g;X.strokeStyle=t.borde;X.lineWidth=1.1;
  X.beginPath();X.ellipse(-1,0,13,6.4,0,0,6.3);X.fill();X.stroke();
  X.strokeStyle=t.oscuro;X.lineWidth=1;
  for(let i=0;i<5;i++){X.beginPath();X.moveTo(-10+i*4.4,-5.4+i*.25);X.quadraticCurveTo(-8.6+i*4.4,0,-10+i*4.4,5.4-i*.25);X.stroke()}
  X.fillStyle=t.oscuro;
  for(let i=0;i<6;i++){X.beginPath();X.ellipse(-8+i*3.6,(i%2?2.6:-2.6),1.5,.9,.4,0,6.3);X.fill()}
  X.fillStyle='rgba(255,255,255,.4)';X.beginPath();X.ellipse(1,-3.6,6.5,1.5,-.08,0,6.3);X.fill();
  if(a.muerta){
   /* Panza clara segmentada hacia arriba: se lee patas arriba. */
   const gp=X.createLinearGradient(0,-6,0,6);
   gp.addColorStop(0,'#d9c9a4');gp.addColorStop(1,'#b3a078');
   X.fillStyle=gp;X.beginPath();X.ellipse(-1,0,9.2*muertaK+1,4.4*muertaK+.6,0,0,6.3);X.fill();
   X.strokeStyle='rgba(120,100,60,.55)';X.lineWidth=1;
   for(let i=0;i<5;i++){X.beginPath();X.moveTo(-9+i*4.2,-4.6+i*.2);X.quadraticCurveTo(-7.6+i*4.2,0,-9+i*4.2,4.6-i*.2);X.stroke()}
  }
  /* Pinzas grandes con garra y dientes */
  for(const lado of[-1,1]){
   const abre=a.muerta?2.2:ataque?2.6:1.4+Math.sin(ahora*3+a.ph)*.35; /* muerta: pinzas flojas y abiertas */
   X.strokeStyle=t.oscuro;X.lineWidth=3;
   X.beginPath();X.moveTo(10,lado*3.6);X.lineTo(15,lado*6.4);X.stroke();
   X.fillStyle=t.pinza;X.strokeStyle=t.borde;X.lineWidth=1;
   X.beginPath();X.ellipse(17.5,lado*7.4,5.2,3.4,lado*.5,0,6.3);X.fill();X.stroke();
   X.beginPath();X.moveTo(21,lado*6.4);X.quadraticCurveTo(25.5,lado*(7.4-abre),23.5,lado*4.6);
   X.quadraticCurveTo(21.5,lado*5.4,21,lado*6.4);X.fill();X.stroke();
   X.fillStyle=t.claro;X.beginPath();X.ellipse(16.4,lado*6.4,2.4,1.1,lado*.5,0,6.3);X.fill()}
  /* Ojos: cerrados al morir. */
  if(a.muerta){
   X.strokeStyle='#160f04';X.lineWidth=1.1;
   for(const lado of[-1,1]){X.beginPath();X.moveTo(9.6,lado*2.1-1);X.lineTo(11.6,lado*2.1+1);X.moveTo(11.6,lado*2.1-1);X.lineTo(9.6,lado*2.1+1);X.stroke()}
  }else{
   X.fillStyle='#160f04';
   X.beginPath();X.arc(10.6,-2.1,1.25,0,6.3);X.arc(10.6,2.1,1.25,0,6.3);X.fill();
   X.fillStyle='#fff';X.fillRect(10.9,-2.6,.7,.7);X.fillRect(10.9,1.6,.7,.7);
  }
  if(a.flash>0){X.globalAlpha=.55;X.fillStyle='#fff';X.beginPath();X.ellipse(0,0,15,8,0,0,6.3);X.fill()}
  X.restore();
  if(!a.muerta&&a.hp<a.hpMax){ /* barrita siempre que este herido, tambien de lejos */
   const w=30,k=Math.max(0,a.hp/a.hpMax);
   X.fillStyle='rgba(0,0,0,.55)';X.fillRect(x-w/2,y-20,w,4);
   X.fillStyle=k>.4?'#7ac74f':'#e0483a';X.fillRect(x-w/2,y-20,w*k,4)}}}
