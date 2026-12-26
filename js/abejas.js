/* abejas.js — Enjambre del panal: al sacudir o talar un árbol con
   panal puede salir una manada diminuta que persigue, pica y se
   espanta alejándose mucho, entrando a un interior o a tiros. */
const ABEJAS_CANTIDAD=20;
const ABEJAS_PROBABILIDAD=.70;
const ABEJAS_DANO=4;
const ABEJAS_TIEMPO=20;
const ABEJAS_VELOCIDAD=196; /* un poco más rápidas que correr sin botas */
const ABEJAS_LEJOS_PANAL=15*32; /* alejarse mucho del panal las espanta */
const ABEJAS_BUSCA_PANAL_TILES=120; /* hasta dónde buscan otra colmena */
const ABEJAS_SIN_PANAL_SEGUNDOS=12; /* muchos segundos sin encontrar árbol */
const ABEJAS_ARMAS_FUEGO=new Set([0,1,2,3,5,6,7,9]); /* sin bengala, lanzallamas, cohete ni ballesta */
let Abejas=[];
let abejasEnjambre=null;
let _abejasSndEl=null;
let abejasSonido={sonando:false,volumen:0,distancia:9999,edad:0,ocasional:false};

function abejasEnInterior(){
 return (typeof inCave!=='undefined'&&inCave)||
  (typeof inBunker!=='undefined'&&inBunker)||
  (typeof inCabana!=='undefined'&&inCabana)||
  (typeof inSotano!=='undefined'&&inSotano);
}
function abejasPararSonido(){
 abejasSonido.sonando=false;abejasSonido.volumen=0;
 if(_abejasSndEl){try{_abejasSndEl.pause()}catch(e){}}
}
function abejasLimpiar(){
 Abejas=[];abejasEnjambre=null;abejasPararSonido();
}
function abejasPosicionPanal(tx,ty){
 return {x:tx*T+29,y:ty*T-14};
}
function abejasPanalVivo(tx,ty){
 return typeof panalAt==='function'&&panalAt(tx,ty);
}
function abejasBuscarOtroPanal(enj){
 /* Busco por anillos desde la colmena original: la primera que
    aparezca es de las más cercanas, sin recorrer todo el mapa. */
 for(let r=1;r<=ABEJAS_BUSCA_PANAL_TILES;r++){
  let mejor=null,mejorD=Infinity;
  for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){
   if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;
   const tx=enj.origenTx+dx,ty=enj.origenTy+dy;
   if(!abejasPanalVivo(tx,ty))continue;
   const d=dx*dx+dy*dy;
   if(d<mejorD){mejorD=d;mejor={tx,ty}}
  }
  if(mejor)return mejor;
 }
 return null;
}
function abejasResolverRegreso(enj){
 if(abejasPanalVivo(enj.tx,enj.ty)){
  const c=abejasPosicionPanal(enj.tx,enj.ty);
  enj.x=c.x;enj.y=c.y;enj.sinPanal=false;enj.busquedaT=0;
  return true;
 }
 const otro=abejasBuscarOtroPanal(enj);
 if(otro){
  enj.tx=otro.tx;enj.ty=otro.ty;
  const c=abejasPosicionPanal(otro.tx,otro.ty);
  enj.x=c.x;enj.y=c.y;enj.sinPanal=false;enj.busquedaT=0;
  enj.cambioPanal=true;
  return true;
 }
 /* Sin colmena a la vista: vuelan alejándose del jugador y solo
    desaparecen ya fuera de pantalla, tras buscar un buen rato. */
 if(!enj.sinPanal){
  enj.sinPanal=true;enj.busquedaT=0;
  let cx=0,cy=0;
  for(const a of Abejas){cx+=a.x;cy+=a.y}
  if(Abejas.length){cx/=Abejas.length;cy/=Abejas.length}
  let dx=cx-(P?P.x:cx),dy=cy-(P?P.y-14:cy);
  if(Math.hypot(dx,dy)<8){dx=cx-enj.x;dy=cy-enj.y}
  const d=Math.hypot(dx,dy)||1;
  enj.salidaX=dx/d;enj.salidaY=dy/d;
 }
 return false;
}
function abejasFueraPantalla(a){
 if(typeof camX==='undefined'||typeof camY==='undefined')return false;
 const margen=72;
 return a.x<camX-margen||a.x>camX+VW+margen||
  a.y<camY-margen||a.y>camY+VH+margen;
}
function abejasMolestar(tx,ty,accion,forzar){
 if(abejasEnInterior()||!P||P.dead)return false;
 if(Abejas.length)return false; /* un solo enjambre activo: no apilo manadas */
 if(typeof panalAt!=='function'||!panalAt(tx,ty))return false;
 if(!forzar&&Math.random()>=ABEJAS_PROBABILIDAD)return false;
 const centro=abejasPosicionPanal(tx,ty);
 abejasEnjambre={tx,ty,origenTx:tx,origenTy:ty,x:centro.x,y:centro.y,edad:0,
  accion:accion||'sacudir',estado:'persigue',picaduraCd:0,espantoT:0,
  sinPanal:false,busquedaT:0,revisarT:0,cambioPanal:false};
 Abejas=[];
 for(let i=0;i<ABEJAS_CANTIDAD;i++){
  const a=i/ABEJAS_CANTIDAD*Math.PI*2;
  Abejas.push({
   x:centro.x+Math.cos(a)*rr(1,5),y:centro.y+Math.sin(a)*rr(1,4),
   vx:Math.cos(a)*rr(24,58),vy:Math.sin(a)*rr(18,44),
   dir:a,fase:Math.random()*6.283,orbita:rr(17,40),giro:Math.random()<.5?-1:1,
   salida:i*.035,picaduraCd:rr(.35,1.25),estado:'sale',quemadaT:0,flash:0
  });
 }
 abejasActualizarSonido(0);
 return true;
}
function abejasEspantar(motivo){
 if(!abejasEnjambre||!Abejas.length)return false;
 if(abejasEnjambre.estado==='vuelve')return false;
 abejasEnjambre.estado='vuelve';
 abejasEnjambre.motivo=motivo||'lejos';
 abejasResolverRegreso(abejasEnjambre);
 abejasEnjambre.espantoT=motivo==='disparo'?1.15:0;
 for(const a of Abejas){
  if(a.estado==='quemada')continue;
  a.estado=motivo==='disparo'?'huye':'vuelve';
  if(motivo==='disparo'&&P){
   const d=Math.hypot(a.x-P.x,a.y-(P.y-14))||1;
   a.vx+=(a.x-P.x)/d*150;a.vy+=(a.y-(P.y-14))/d*150;
  }
 }
 return true;
}
function abejasDisparo(wi,x,y){
 if(!ABEJAS_ARMAS_FUEGO.has(wi)||!Abejas.length)return false;
 let cerca=9999;
 for(const a of Abejas)cerca=Math.min(cerca,Math.hypot(a.x-x,a.y-y));
 if(cerca>340)return false; /* un tiro lejano no las espanta */
 return abejasEspantar('disparo');
}
function abejasBulletHit(b){
 if(!b||b.boom||!ABEJAS_ARMAS_FUEGO.has(b.w))return false;
 for(let i=0;i<Abejas.length;i++){
  const a=Abejas[i],dx=a.x-b.x,dy=a.y-b.y;
  if((dx/7)**2+(dy/6)**2>=1)continue;
  Abejas.splice(i,1);
  if(typeof Pa!=='undefined')for(let k=0;k<7;k++)
   Pa.push({x:a.x,y:a.y,vx:rr(-55,55),vy:rr(-65,25),l:rr(.3,.65),
    c:k%3?'#f2c230':'#2a2118',s:rr(1.4,2.4),k:'f'});
  /* Miel pequeña solo a veces: disparar no garantiza botín. */
  if(Math.random()<.15&&typeof Pk!=='undefined')
   Pk.push({x:a.x+rr(-5,5),y:a.y+12,kind:'res',id:'miel',n:1});
  if(!Abejas.length){abejasEnjambre=null;abejasPararSonido()}
  return true;
 }
 return false;
}
function abejasActualizarSonido(dt){
 if(!Abejas.length||!abejasEnjambre||!P||P.dead||
    (typeof st!=='undefined'&&st!=='play')||abejasEnInterior()||
    (typeof mute!=='undefined'&&mute)||!(vol>0)){
  abejasPararSonido();return;
 }
 let dist=9999;
 for(const a of Abejas)dist=Math.min(dist,Math.hypot(a.x-P.x,a.y-(P.y-14)));
 const edad=abejasEnjambre.edad;
 /* Al principio el zumbido es fuerte y constante si están cerca;
    tras un rato de persecución entra solo por ratos cortos. */
 const ocasional=edad>=7;
 const puerta=!ocasional||(edad%4)<1.15;
 let volumen=Math.max(0,1-dist/430);
 volumen=Math.pow(volumen,1.25)*.95*vol;
 if(abejasEnjambre.estado==='vuelve')volumen*=.42;
 if(!puerta)volumen=0;
 abejasSonido={sonando:volumen>.015,volumen,distancia:dist,edad,ocasional};
 if(typeof Audio==='undefined'||typeof SND==='undefined'||!SND.abejasZumbido)return;
 if(!_abejasSndEl){
  _abejasSndEl=new Audio(SND.abejasZumbido);
  _abejasSndEl.loop=true;_abejasSndEl.preload='auto';
 }
 _abejasSndEl.volume=Math.max(0,Math.min(1,volumen));
 if(volumen>.015){
  if(_abejasSndEl.paused){
   const p=_abejasSndEl.play();
   if(p&&p.catch)p.catch(()=>{});
  }
 }else if(!_abejasSndEl.paused)_abejasSndEl.pause();
}
function abejasTick(dt){
 if(!Abejas.length||!abejasEnjambre){abejasPararSonido();return}
 if(!P||P.dead||abejasEnInterior()){abejasLimpiar();return} /* interior: desaparecen sin notarse */
 const enj=abejasEnjambre;
 enj.edad+=dt;
 enj.picaduraCd=Math.max(0,enj.picaduraCd-dt);
 if(enj.estado==='persigue'&&enj.edad>=ABEJAS_TIEMPO)abejasEspantar('tiempo');
 if(enj.estado==='persigue'&&
    Math.hypot(P.x-enj.x,P.y-enj.y)>ABEJAS_LEJOS_PANAL)
  abejasEspantar('lejos');
 if(enj.espantoT>0){
  enj.espantoT-=dt;
  if(enj.espantoT<=0)for(const a of Abejas)
   if(a.estado==='huye')a.estado='vuelve';
 }
 if(enj.estado==='vuelve'){
  if(enj.sinPanal)enj.busquedaT+=dt;
  enj.revisarT-=dt;
  /* Si talan también el árbol destino en pleno regreso, o aparece
     otra colmena mientras buscan, reubico el destino sin apuro. */
  if(enj.revisarT<=0){
   enj.revisarT=2;
   if(enj.sinPanal||!abejasPanalVivo(enj.tx,enj.ty))
    abejasResolverRegreso(enj);
  }
 }
 const ahora=performance.now()/1000;
 for(let i=Abejas.length-1;i>=0;i--){
  const a=Abejas[i];
  a.fase+=dt*24;a.flash=Math.max(0,a.flash-dt);
  a.picaduraCd=Math.max(0,a.picaduraCd-dt);
  let tx,ty,velocidad=ABEJAS_VELOCIDAD;
  if(a.estado==='quemada'){
   a.quemadaT-=dt;
   const d=Math.hypot(a.x-P.x,a.y-(P.y-14))||1;
   tx=a.x+(a.x-P.x)/d*90;ty=a.y+(a.y-(P.y-14))/d*90-18;
   velocidad=150;
   if(a.quemadaT<=0){Abejas.splice(i,1);continue} /* desaparece: nunca queda cadáver */
  }else if(a.estado==='huye'){
   const d=Math.hypot(a.x-P.x,a.y-(P.y-14))||1;
   tx=a.x+(a.x-P.x)/d*110;ty=a.y+(a.y-(P.y-14))/d*110-24;
   velocidad=235;
  }else if(a.estado==='vuelve'||enj.estado==='vuelve'){
   a.estado='vuelve';velocidad=228;
   if(enj.sinPanal){
    /* Sin árbol: siguen de largo alejándose; nunca se borran a
       la vista. Solo salen tras buscar muchos segundos y ya
       estando fuera de pantalla, para que no se note. */
    tx=a.x+enj.salidaX*160;ty=a.y+enj.salidaY*160-10;
    if(enj.busquedaT>=ABEJAS_SIN_PANAL_SEGUNDOS&&abejasFueraPantalla(a)){
     Abejas.splice(i,1);continue;
    }
   }else{
    tx=enj.x;ty=enj.y;
    if(Math.hypot(a.x-tx,a.y-ty)<15){Abejas.splice(i,1);continue}
   }
  }else if(a.salida>0){
   a.salida-=dt;
   tx=enj.x+Math.cos(a.fase*.35)*18;
   ty=enj.y+Math.sin(a.fase*.35)*12;
   velocidad=105;
   if(a.salida<=0)a.estado='persigue';
  }else{
   const ang=ahora*2.7*a.giro+a.fase;
   tx=P.x+Math.cos(ang)*a.orbita;
   ty=P.y-14+Math.sin(ang*1.17)*a.orbita*.58;
  }
  const dx=tx-a.x,dy=ty-a.y,d=Math.hypot(dx,dy)||1;
  const respuesta=a.estado==='persigue'?5.2:4.2;
  a.vx+=(dx/d*velocidad-a.vx)*Math.min(1,dt*respuesta);
  a.vy+=(dy/d*velocidad-a.vy)*Math.min(1,dt*respuesta);
  /* Separación cortita para que se lea manada y no un solo punto. */
  for(const o of Abejas){
   if(o===a)continue;
   const sx=a.x-o.x,sy=a.y-o.y,sd2=sx*sx+sy*sy;
   if(sd2>0&&sd2<81){const sd=Math.sqrt(sd2);a.vx+=sx/sd*dt*95;a.vy+=sy/sd*dt*95}
  }
  a.x+=a.vx*dt;a.y+=a.vy*dt;
  if(Math.hypot(a.vx,a.vy)>8)a.dir=Math.atan2(a.vy,a.vx);

  const dP=Math.hypot(a.x-P.x,a.y-(P.y-14));
  if(a.estado==='persigue'&&dP<19){
   if(P.burnT>0){
    /* Si estoy en llamas y me toca, se enciende con llamitas
       diminutas, se aleja y desaparece en pocos segundos. */
    a.estado='quemada';a.quemadaT=rr(1.8,3.0);
    const dd=dP||1;a.vx=(a.x-P.x)/dd*170;a.vy=(a.y-(P.y-14))/dd*170-35;
   }else if(a.picaduraCd<=0&&enj.picaduraCd<=0&&!P.dead){
    a.picaduraCd=rr(2.2,3.5);enj.picaduraCd=.45;
    a.flash=.12;
    if(!godMode){
     P.hp-=ABEJAS_DANO;P.hu=Math.max(P.hu,.22);
     if(typeof dmgNum==='function')dmgNum(P.x,P.y-14,ABEJAS_DANO,P);
     if(typeof hurtFx==='function')hurtFx(P.x,P.y);
     if(typeof sHurt==='function')sHurt();
    }
   }
  }
 }
 if(!Abejas.length){abejasEnjambre=null;abejasPararSonido();return}
 abejasActualizarSonido(dt);
}
function drawAbejas(cx,cy,dl){
 if(!Abejas.length||abejasEnInterior())return;
 const ahora=Date.now()/1000;
 const orden=[...Abejas].sort((a,b)=>a.y-b.y);
 for(const a of orden){
  const x=Math.round(a.x-cx),y=Math.round(a.y-cy);
  if(x<-24||x>VW+24||y<-24||y>VH+24)continue;
  X.save();
  X.globalAlpha=(1-(dl?dl.dark:0)*.45)*(a.estado==='quemada'?Math.min(1,a.quemadaT):1);
  X.fillStyle='rgba(0,0,0,.20)';
  X.beginPath();X.ellipse(x,y+7,4.5,1.5,0,0,6.3);X.fill();
  X.translate(x,y);X.rotate(a.dir);X.scale(.62,.62); /* casi mosca frente al panal de 12 px */
  /* Alitas casi de mosca, batiendo rápido. */
  const ala=Math.sin(ahora*55+a.fase)*.55;
  X.fillStyle='rgba(235,248,255,.72)';
  X.strokeStyle='rgba(90,110,120,.55)';X.lineWidth=.6;
  for(const s of[-1,1]){
   X.save();X.rotate(s*(.72+ala*.28));
   X.beginPath();X.ellipse(0,-3.4,2.1,3.8,-.25,0,6.3);X.fill();X.stroke();
   X.restore();
  }
  /* Cuerpecito de unos 8 px: amarillo, franjas, cabeza y aguijón. */
  X.fillStyle=a.flash>0?'#fff3b0':'#f2c230';
  X.strokeStyle='#4a3410';X.lineWidth=.8;
  X.beginPath();X.ellipse(0,0,4.4,3.1,0,0,6.3);X.fill();X.stroke();
  X.fillStyle='#2a2118';
  X.fillRect(-2.4,-2.8,1.5,5.6);
  X.fillRect(.2,-3.05,1.5,6.1);
  X.beginPath();X.arc(4.1,0,2.15,0,6.3);X.fill();
  X.fillStyle='#fff3d0';X.fillRect(4.5,-1.2,1,1);
  X.strokeStyle='#2a2118';X.lineWidth=1;
  X.beginPath();X.moveTo(-4.2,0);X.lineTo(-6.2,0);X.stroke();
  if(a.estado==='quemada'){
   /* Llamita muy diminuta sobre el cuerpo, sin taparla entera. */
   const f=1+Math.sin(ahora*31+a.fase)*.35;
   X.fillStyle='#e8742c';
   X.beginPath();X.moveTo(-2.4,-2.4);X.quadraticCurveTo(0,-8.5*f,2.2,-2.4);
   X.quadraticCurveTo(0,-.8,-2.4,-2.4);X.fill();
   X.fillStyle='#ffd166';
   X.beginPath();X.moveTo(-1.1,-2.2);X.quadraticCurveTo(.2,-5.8*f,1.2,-2.2);
   X.quadraticCurveTo(0,-1.2,-1.1,-2.2);X.fill();
  }
  X.restore();
 }
}
