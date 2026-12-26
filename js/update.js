/* update.js — Actualización del juego por frame.
   Scripts clásicos con globales compartidas: cargar en el orden de index.html. */
/* Fase 4: reacción al daño — empujón corto y tambaleo. */
function hurtFx(fx,fy){if(!P||P.dead)return;P.hurtT=.35;const d=Math.hypot(P.x-fx,P.y-fy)||1;P.hurtX=(P.x-fx)/d;P.hurtY=(P.y-fy)/d;if(!(P.boaT>0))mv(P,P.hurtX*12,P.hurtY*12); /* enroscado no retrocedo al ser herido */for(let i=0;i<3;i++)Pa.push({x:P.x+rr(-6,6),y:P.y-14+rr(-4,4),vx:P.hurtX*40+rr(-20,20),vy:rr(-30,-6),l:.2,c:'#ffffff',s:2})}
const _wxFree=[];
/* Refugio de lluvia: una base cercada por completo con muros (90) y puertas
   (92/93) no recibe lluvia adentro, haya baldosas o no. Se calcula por
   inundación desde un margen amplio alrededor de la vista (para que una
   base más grande que la pantalla siga encerrada): el aire exterior entra
   por todo lo que no sea muro o puerta; lo que el aire no alcanza está
   encerrado y queda sin lluvia. */
let rainShelter=new Uint8Array(0),rainShelterT=0;
function rainBarrier(tx,ty){const t=M[ty]&&M[ty][tx];return t===90||t===91||t===92||t===93}
function updateRainShelter(dt){if(inCave||weather!=='rain'){if(rainShelter.length)rainShelter.fill(0);return}rainShelterT-=dt;if(rainShelterT>0)return;rainShelterT=.2;if(rainShelter.length!==MW*MH)rainShelter=new Uint8Array(MW*MH);const x0=Math.max(0,Math.floor(camX/T)-64),x1=Math.min(MW-1,Math.ceil((camX+VW)/T)+64),y0=Math.max(0,Math.floor(camY/T)-64),y1=Math.min(MH-1,Math.ceil((camY+VH)/T)+64);const W=x1-x0+1,H=y1-y0+1;if(W<=0||H<=0)return; /* cámara fuera del mapa al cambiar 600<->850 */const outside=new Uint8Array(W*H);const q=new Int32Array(W*H);let qh=0,qt=0;const push=(x,y)=>{const lx=x-x0,ly=y-y0;if(lx<0||lx>=W||ly<0||ly>=H)return;const k=ly*W+lx;if(outside[k]||rainBarrier(x,y))return;outside[k]=1;q[qt++]=k};for(let x=x0;x<=x1;x++){push(x,y0);push(x,y1)}for(let y=y0;y<=y1;y++){push(x0,y);push(x1,y)}while(qh<qt){const k=q[qh++];const x=x0+(k%W),y=y0+((k/W)|0);push(x+1,y);push(x-1,y);push(x,y+1);push(x,y-1)}rainShelter.fill(0);for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){if(!rainBarrier(x,y)&&!outside[(y-y0)*W+(x-x0)])rainShelter[y*MW+x]=1}}
function rainShelteredAt(x,y){return rainShelter[(Math.floor(y/T)*MW+Math.floor(x/T))|0]===1}
/* Charcos de lluvia (piloto Pixelbolt, 2026-12-11): NO salen apenas
   empieza a llover. Solo tras minutos de TIEMPO DE JUEGO de lluvia
   sostenida (1 s real = 1 min de juego: gameMin avanza dt) empiezan a
   formarse, poco a poco y creciendo gradual, nunca de golpe frente al
   jugador. Al cesar la lluvia tardan en desaparecer: secado lento y
   el charco que el jugador está mirando nunca se desvanece frente a
   él (se queda en un mínimo y solo se retira fuera de pantalla).
   Salpicadura al pisarlos: hoja Pixelbolt charco_salpica (corona de
   gotas + onda), receta charco_salpica_pixelbolt_receta.fx.json.
   Sin sonido de salpicadura: no hay uno real en el juego y no se
   genera audio falso; queda pendiente de un OGG real. */
let puddles=[],puddleFx=[],puddleSpawnT=0,rainAccumMin=0,puddleDryMul=1;
const PUDDLE_TILES=[0,1,6,7,11,12,13,16,20,32,38,41,44,48,49,50,54,55,58,59,60,80,82,88,89,108];
const PUDDLE_DELAY_MIN=4; /* minutos de juego de lluvia antes del primer charco */
function puddleOk(tx,ty){if(tx<1||ty<1||tx>=MW-1||ty>=MH-1)return false;const t=M[ty]&&M[ty][tx];if(!PUDDLE_TILES.includes(t))return false;if(typeof floorAt==='function'&&floorAt(tx,ty))return false;if(rainShelteredAt(tx*T+16,ty*T+16))return false;
 /* Solo suelo libre natural: si en el entorno 3x3
    hay un árbol (la copa se lee encima del charco), un muro, una roca
    o cualquier objeto, no nace charco ahí. */
 for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const nt=M[ty+dy]&&M[ty+dy][tx+dx];if(!PUDDLE_TILES.includes(nt))return false;if(typeof floorAt==='function'&&floorAt(tx+dx,ty+dy))return false}
 if(typeof campfireAt==='function'&&campfireAt(tx,ty)>=0)return false;
 if(typeof bedAt==='function'&&bedAt(tx,ty)>=0)return false;
 if(typeof workbenchAt==='function'&&workbenchAt(tx,ty)>=0)return false;
 if(typeof cocinaAt==='function'&&cocinaAt(tx,ty)>=0)return false;
 if(typeof gatherNodes!=='undefined')for(const n of gatherNodes)if(Math.abs(n.tx-tx)<=1&&Math.abs(n.ty-ty)<=1)return false;
 return true}
function puddleOnScreen(q){return q.x>camX-40&&q.x<camX+VW+40&&q.y>camY-40&&q.y<camY+VH+40}
function puddleSplash(x,y,big){if(puddleFx.length>60)return;puddleFx.push({x:x,y:y,t:0,dur:.94,kind:'salpica',big:big?1:0})}
function puddleTick(dt){
 for(let i=puddleFx.length-1;i>=0;i--){puddleFx[i].t+=dt;if(puddleFx[i].t>=puddleFx[i].dur)puddleFx.splice(i,1)}
 if(inCave||(typeof inBunker!=='undefined'&&inBunker))return;
 const raining=weather==='rain';
 if(raining)rainAccumMin+=dt;else rainAccumMin=Math.max(0,rainAccumMin-dt*0.25);
 /* Formación: tras PUDDLE_DELAY_MIN minutos de juego lloviendo, y
    cada vez más seguido conforme la lluvia se sostiene. */
 if(raining&&rainAccumMin>=PUDDLE_DELAY_MIN&&puddles.length<90){
  puddleSpawnT-=dt;
  const rate=Math.max(.25,1.6-(rainAccumMin-PUDDLE_DELAY_MIN)*.12);
  if(puddleSpawnT<=0){puddleSpawnT=rate;
   for(let tr=0;tr<8;tr++){
    const tx=Math.floor((camX+rr(-VW*.15,VW*1.15))/T),ty=Math.floor((camY+rr(-VH*.15,VH*1.15))/T);
    if(!puddleOk(tx,ty))continue;
    const x=tx*T+rr(8,24),y=ty*T+rr(10,24);
    if(puddles.some(q=>Math.hypot(q.x-x,q.y-y)<30))continue;
    puddles.push({x:x,y:y,r:3,max:rr(14,25),seed:Math.random()*10,rippleT:rr(.2,1.4)});
    break;
   }
  }
 }
 for(let i=puddles.length-1;i>=0;i--){const q=puddles[i];if(!puddleOk(Math.floor(q.x/T),Math.floor(q.y/T))){puddles.splice(i,1);continue} /* purga charcos viejos sobre árboles/objetos */
  if(raining){q.r=Math.min(q.max,q.r+dt*1.1); /* crece gradual: ~15-20 min de juego a tamaño pleno */
   q.rippleT-=dt;if(q.rippleT<=0){q.rippleT=rr(.6,1.8);if(puddleOnScreen(q)&&puddleFx.length<=60)puddleFx.push({x:q.x+rr(-q.r*.5,q.r*.5),y:q.y+rr(-q.r*.22,q.r*.22),t:0,dur:.9,kind:'onda',big:0})}
  }else{
   /* Secado lento: de pleno a nada en ~30-45 min de juego. En
      pantalla se encoge tan despacio que no se nota y nunca baja
      del mínimo visible; la retirada final solo fuera de vista. */
   q.r-=dt*0.55*puddleDryMul;
   if(q.r<=4){if(puddleOnScreen(q))q.r=4;else{puddles.splice(i,1);continue}}
  }
 }
 /* Pisar charcos: jugador (con ritmo de paso) y zombis cercanos. */
 if(P&&!P.dead){
  P._pudT=(P._pudT||0)-dt;
  const sp=Math.hypot(P.mvx||0,P.mvy||0);
  if(sp>.1&&P._pudT<=0){for(const q of puddles){if(Math.abs(q.x-P.x)<q.r&&Math.abs(q.y-(P.y+4))<q.r*.55&&Math.hypot((P.x-q.x)/q.r,(P.y+4-q.y)/(q.r*.55))<1){puddleSplash(P.x,P.y+5,P.runF);P._pudT=P.runF?.2:.3;break}}}
 }
 for(const z of Z){if(z.dead)continue;z._pudT=(z._pudT||0)-dt;if(z._pudT>0)continue;
  if(Math.abs(z.x-P.x)>VW*.6||Math.abs(z.y-P.y)>VH*.6)continue;
  for(const q of puddles){if(Math.abs(q.x-z.x)<q.r&&Math.hypot((z.x-q.x)/q.r,(z.y+4-q.y)/(q.r*.55))<1){puddleSplash(z.x,z.y+5,0);z._pudT=.45;break}}}
}
/* Hojas volando: hojas
   sueltas cayendo poco a poco con la brisa, sin venir de un árbol en
   concreto: nacen repartidas en un rango considerable alrededor del
   jugador, pocas, con vaivén y giro suaves. CORRECCIÓN 2026-12-12
: al llegar al suelo la hoja QUEDA ahí, fija donde
   cayó, sin desvanecerse frente al jugador; solo desaparece cuando
   queda fuera de su visión (fuera de pantalla con margen, como los
   charcos). En el aire sí va encima del personaje; en el suelo se
   dibuja DEBAJO de personaje/zombis (al pisarla queda bajo los pies).
   Sprites Pixelbolt (hoja hojas_viento,
   receta hojas_viento_pixelbolt_receta.fx.json: 3 tonos x 8 formas de
   aleteo); el movimiento (caída, brisa, vaivén, giro) va por código.
   Reglas: SOLO entre las 12:00 y las 16:00 de juego, SOLO en pradera
   o jungla, SOLO con clima soleado (si llueve o nieva no sucede, y si
   empieza a llover/nevar durante el evento las hojas se retiran sin
   corte brusco). Aleatorio y raro: el plan del día sortea 0 a 3
   eventos (35% ninguno, 30% uno, 20% dos, 15% tres); si sucede, se
   ve máximo otras dos veces ese día, o ninguna. */
let leaves=[],leafEv={day:-1,plan:[],done:0,active:0,spawnLeft:0,spawnT:0,wind:14,fading:false,forced:false};
/* Tope de hojas en el suelo: un evento deja 10-16 y hay máximo 3 al
   día (48/día si el jugador no se mueve de la zona). 140 ≈ 3 días
   completos quedándose en el mismo sitio. La limpieza normal es solo
   fuera de vista; el tope solo obliga a retirar una visible en el
   caso extremo de superar 140 hojas TODAS a la vista a la vez. */
const LEAF_GROUND_MAX=140;
function leafOnScreen(L){return L.x>camX-80&&L.x<camX+VW+80&&L.y>camY-80&&L.y<camY+VH+80}
function leafGroundPrune(){
 let ground=leaves.filter(l=>l.h<=0);
 while(ground.length>LEAF_GROUND_MAX){
  ground.sort((a,b)=>(b.groundT||0)-(a.groundT||0)); /* más vieja primero */
  let victim=ground.find(l=>!leafOnScreen(l))||ground[0];
  leaves.splice(leaves.indexOf(victim),1);
  ground=leaves.filter(l=>l.h<=0);
 }
}
function leafPlanForDay(day){
 const rng=wxRng((((typeof mapSeed!=='undefined'?mapSeed:7)*2654435761)^(day*2246822519)^0x4C454146)>>>0);
 const r=rng(),n=r<.35?0:r<.65?1:r<.85?2:3,times=[];
 for(let i=0;i<n;i++){let t=720+rng()*210;
  for(let k=0;k<8&&times.some(x=>Math.abs(x-t)<35);k++)t=720+rng()*210;
  times.push(t)}
 return times.sort((a,b)=>a-b);
}
function leafBiomeOk(){
 if(inCave||(typeof inBunker!=='undefined'&&inBunker)||(typeof inTestZone!=='undefined'&&inTestZone))return false;
 const tx=Math.floor(P.x/T),ty=Math.floor(P.y/T),tile=M[ty]&&M[ty][tx];
 if(tile===20||tile===32||tile===41||tile===43||tile===37)return false; /* playa/desierto/pantano/agua no son pradera */
 const b=(typeof biomeAt==='function')?biomeAt(tx,ty):0;
 return b===0||b===3; /* 0 pradera, 3 jungla */
}
function leafConditionsOk(){return weather==='sunny'&&gameMin>=720&&gameMin<960&&leafBiomeOk()}
function startLeafEvent(forced){
 leafEv.active=rr(20,30);leafEv.spawnLeft=Math.round(rr(10,16));leafEv.spawnT=0;
 leafEv.wind=rr(10,22)*(Math.random()<.8?1:-1);leafEv.fading=false;leafEv.forced=!!forced;
 if(!forced)leafEv.done++;
}
function godLeaves(){ /* forzar el evento solo para la prueba (botón DIOS 13) */
 setWeather('sunny');if(gameMin<720||gameMin>=960)gameMin=780;
 startLeafEvent(true);toast('HOJAS VOLANDO (PILOTO DIOS)')}
function leafSpawn(){
 const a=Math.random()*6.283,d=rr(120,480);
 const r=Math.random();
 leaves.push({x:P.x+Math.cos(a)*d-leafEv.wind*6,y:P.y+Math.sin(a)*d*.7,
  h:rr(80,170),fall:rr(7,12),vy:rr(-4,7),age:0,groundT:0,alpha:0,
  variant:r<.55?0:r<.85?1:2,size:rr(18,27),ph:Math.random()*6.283,
  rot:Math.random()*6.283,rotV:rr(-1.6,1.6),swayF:rr(1.2,2.2)});
}
function leafTick(dt){
 const day=wxDayIndex();
 if(leafEv.day!==day){leafEv.day=day;leafEv.plan=leafPlanForDay(day);leafEv.done=0}
 /* Disparo del plan: a su hora, solo si se cumplen horario, bioma y
    clima; si no, se espera hasta 45 min de juego y luego se pierde. */
 if(leafEv.active<=0&&leafEv.done<3&&leafEv.plan.length){
  const t=leafEv.plan[0];
  if(gameMin>=t){
   if(leafConditionsOk()){leafEv.plan.shift();startLeafEvent(false)}
   else if(gameMin>=960||gameMin>t+45)leafEv.plan.shift();
  }
 }
 if(leafEv.active>0){
  leafEv.active-=dt;
  /* Si deja de cumplirse (lluvia/nieve, otro bioma, cueva, las 16:00)
     el evento se retira sin corte: no nacen más y las que hay se
     desvanecen poco a poco. El forzado de DIOS solo cede ante lluvia. */
  if(leafEv.forced?(weather!=='sunny'||inCave):!leafConditionsOk())leafEv.fading=true;
  if(!leafEv.fading&&leafEv.spawnLeft>0){
   leafEv.spawnT-=dt;
   if(leafEv.spawnT<=0){leafEv.spawnT=rr(.35,.8);
    const n=Math.min(leafEv.spawnLeft,Math.random()<.4?2:1);
    for(let i=0;i<n&&leaves.filter(l=>l.h>0).length<26;i++){leafSpawn();leafEv.spawnLeft--}}
  }
 }
 for(let i=leaves.length-1;i>=0;i--){const L=leaves[i];L.age+=dt;
  if(L.h>0){
   L.h=Math.max(0,L.h-L.fall*dt);
   L.x+=(leafEv.wind+Math.sin(L.age*L.swayF+L.ph)*14)*dt;
   L.y+=(L.vy+Math.cos(L.age*L.swayF*.8+L.ph)*6)*dt;
   L.rot+=L.rotV*dt;
   if(L.h===0){ /* aterrizó: queda fija donde cayó (sin vaivén ni giro) */
    L.groundT=0;
    L.restX=Math.sin(L.age*L.swayF+L.ph)*7;
    L.restRot=Math.sin(L.age*L.swayF+L.ph)*.35;
    L.restFrame=Math.floor(L.ph*8)%8;
   }
  }else L.groundT+=dt;
  let a=Math.min(1,L.age); /* aparece gradual, nunca de golpe */
  if(L.h>0){
   /* Solo las que van en el aire se retiran desvaneciéndose si el
      evento se corta (lluvia/nieve, fin de horario, cueva). */
   if(leafEv.fading)L.fade=(L.fade===undefined?1:L.fade)-dt*.45;
  }else if(L.fade!==undefined&&L.fade<1){
   /* Ya en el suelo NO se desvanece: si venía medio transparente del
      aire, recupera su opacidad poco a poco y se queda. */
   L.fade=Math.min(1,L.fade+dt*.8);
  }
  L.alpha=a*(L.fade===undefined?1:Math.max(0,L.fade));
  if(L.h>0){
   if(L.alpha<=0||Math.hypot(L.x-P.x,L.y-P.y)>950)leaves.splice(i,1);
  }else if(!inCave&&!(typeof inBunker!=='undefined'&&inBunker)&&!(typeof inTestZone!=='undefined'&&inTestZone)&&!leafOnScreen(L)){
   /* Hoja en el suelo: SOLO desaparece fuera de la visión del
      jugador (fuera de pantalla con 80 px de margen), nunca frente
      a él. Bajo tierra no se limpia: al salir sigue donde cayó. */
   leaves.splice(i,1);
  }
 }
 leafGroundPrune();
 if(leafEv.active<=0&&!leaves.some(l=>l.h>0)){leafEv.fading=false;leafEv.forced=false}
}
/* Niebla baja: bancos
   de niebla semitransparentes que derivan lento sobre el suelo, entre
   los árboles. Hoja Pixelbolt niebla_baja (128x64 por frame, rejilla
   4x4, 16 frames; receta niebla_baja_pixelbolt_receta.fluid.json,
   guía de humo/vapor adaptada: emisores bajos y anchos, velo
   blanco-grisáceo con alfa en la paleta). El movimiento (deriva,
   reciclado de bancos, intensidad) va por código.
   REGLAS concretas (ajustables por mí):
   - Amanecer: cada día se sortea con semilla; 40% de los días hay
     niebla entre las 05:30 y las 08:30 de juego, entrando y saliendo
     gradual (intensidad 0->1->0), nunca de golpe.
   - Tras lluvia: si una sesión de lluvia termina entre las 05:00 y
     las 17:00, 50% de probabilidad de niebla durante 90 min de juego.
   - Nunca con lluvia o nieve cayendo, nunca a mediodía soleado
     (fuera de la ventana de amanecer / tras lluvia), nunca en
     cueva, búnker ni zona de pruebas.
   - Tope: 10 bancos grandes a la vez, reciclados a barlovento. */
let fogBanks=[],fogEv={day:-1,dawn:false,intensity:0,forced:false,afterRainUntil:-1,prevWeather:'sunny',wind:9};
const FOG_MAX=10;
function fogPlanForDay(day){
 const rng=wxRng((((typeof mapSeed!=='undefined'?mapSeed:7)*2654435761)^(day*2246822519)^0x4E494542)>>>0);
 return rng()<.40;
}
function fogTarget(){
 if(inCave||(typeof inBunker!=='undefined'&&inBunker)||(typeof inTestZone!=='undefined'&&inTestZone))return 0;
 if(weather==='rain'||weather==='snow')return 0;
 if(fogEv.forced)return 1;
 if(gameMin>=330&&gameMin<510&&fogEv.dawn){
  const inT=Math.min(1,(gameMin-330)/45),outT=Math.min(1,(510-gameMin)/45);
  return Math.max(0,Math.min(inT,outT));
 }
 if(fogEv.afterRainUntil>0&&gameMin<fogEv.afterRainUntil){
  return Math.min(1,(fogEv.afterRainUntil-gameMin)/30);
 }
 return 0;
}
/* Anti-popping: ningún banco
   aparece de golpe dentro de la vista. Dos vías, nunca un salto:
   - Siembra inicial (la niebla empieza / botón DIOS 14): los bancos
     nacen repartidos alrededor del jugador pero con fade=0 y entran
     gradual en ~3 s (además la intensidad global ya sube gradual).
   - Reciclado y reposiciones con la niebla ya activa: el banco nace
     FUERA de la pantalla con margen (a barlovento, o por delante si el
     jugador se desplaza rápido, para que entre por el borde al avanzar)
     y también con fade=0 como doble seguro. Antes el reciclado
     vertical teletransportaba el banco a |y-P.y|<=VH*.6 (dentro de la
     vista) y la siembra caía en ±VW*.8/±VH*.65 ya visible: de ahí el
     golpe al desplazarse. */
function fogViewXY(){
 /* Vista OBJETIVO centrada en el jugador (la cámara suave va
    retrasada al desplazarse rápido: reciclar respecto a la vista
    retrasada podía dejar el banco dentro de la vista al alcanzarla). */
 let vx=P.x-VW/2,vy=P.y-12-VH/2;
 if(typeof MW!=='undefined')vx=Math.max(0,Math.min(MW*T-VW,vx));
 if(typeof MH!=='undefined')vy=Math.max(0,Math.min(MH*T-VH,vy));
 return [vx,vy];
}
function fogPlaceOutside(b){
 const [vx,vy]=fogViewXY();
 const pvx=fogEv.pvx||0,pvy=fogEv.pvy||0,ps=Math.hypot(pvx,pvy);
 const margin=rr(50,190);
 /* Lado de nacimiento: si el jugador se mueve, por delante de su
    marcha (entra por el borde al avanzar); quieto o lento, a
    barlovento (izquierda, el viento deriva hacia +x). */
 let side='left';
 if(ps>70){
  if(Math.abs(pvx)>=Math.abs(pvy))side=pvx>0?'right':'left';
  else side=pvy>0?'bottom':'top';
 }else if(Math.random()<.22)side=Math.random()<.5?'top':'bottom';
 if(side==='left'){b.x=vx-margin-b.w/2;b.y=vy+rr(-VH*.15,VH*1.15)}
 else if(side==='right'){b.x=vx+VW+margin+b.w/2;b.y=vy+rr(-VH*.15,VH*1.15)}
 else if(side==='top'){b.x=vx+rr(-VW*.15,VW*1.15);b.y=vy-margin-b.h/2}
 else{b.x=vx+rr(-VW*.15,VW*1.15);b.y=vy+VH+margin+b.h/2}
 b.fade=0;b.ph=Math.random()*16;
}
function fogSpawn(seed){
 const w=rr(430,780),h=w*rr(.24,.32);
 const b={x:P.x,y:P.y,w:w,h:h,a:rr(.8,1.1),ph:Math.random()*16,
  flip:Math.random()<.5?-1:1,vy:rr(-2.5,2.5),fade:0};
 if(seed){ /* siembra inicial: repartido, invisible, fade gradual */
  b.x=P.x+rr(-VW*.75,VW*.75);b.y=P.y+rr(-VH*.7,VH*.7);
 }else fogPlaceOutside(b);
 fogBanks.push(b);
}
function godFog(){ /* forzar la niebla solo para la prueba (botón DIOS 14) */
 setWeather('sunny');gameMin=430;fogEv.forced=true;
 while(fogBanks.length<FOG_MAX)fogSpawn(true);
 toast('NIEBLA BAJA (PILOTO DIOS)')}
function fogTick(dt){
 const day=wxDayIndex();
 if(fogEv.day!==day){fogEv.day=day;fogEv.dawn=fogPlanForDay(day);fogEv.afterRainUntil=-1}
 /* Fin de una sesión de lluvia: sorteo de niebla tras lluvia. */
 if(fogEv.prevWeather==='rain'&&weather==='sunny'&&gameMin>=300&&gameMin<1020){
  if(Math.random()<.5)fogEv.afterRainUntil=gameMin+90;
 }
 fogEv.prevWeather=weather;
 const target=fogTarget();
 const rate=fogEv.forced?.25:.02; /* natural: entra/sale en ~50 s reales */
 fogEv.intensity+=Math.max(-rate*dt,Math.min(rate*dt,target-fogEv.intensity));
 if(fogEv.intensity<=0.001){fogEv.intensity=0;if(fogBanks.length)fogBanks.length=0;fogEv.px=P.x;fogEv.py=P.y;return}
 /* Velocidad del jugador (suavizada) para reciclar por delante de su
    marcha; un salto enorme en un tick es teletransporte: la niebla
    se desvanece y reaparece gradual, nunca de golpe en el sitio nuevo. */
 if(dt>0&&fogEv.px!==undefined){
  const jx=P.x-fogEv.px,jy=P.y-fogEv.py;
  if(Math.hypot(jx,jy)>VW*.8){for(const b of fogBanks)b.fade=0;fogEv.pvx=0;fogEv.pvy=0}
  else{fogEv.pvx=(fogEv.pvx||0)*.8+(jx/dt)*.2;fogEv.pvy=(fogEv.pvy||0)*.8+(jy/dt)*.2}
 }
 fogEv.px=P.x;fogEv.py=P.y;
 /* Siembra inicial con fade; reposiciones ya con niebla activa nacen
    fuera de pantalla (fogPlaceOutside). */
 const seeding=fogBanks.length===0;
 while(fogBanks.length<FOG_MAX)fogSpawn(seeding);
 const [vx,vy]=fogViewXY();
 for(const b of fogBanks){
  b.x+=fogEv.wind*dt;b.y+=b.vy*dt+Math.sin(performance.now()/4000+b.ph)*2*dt;
  if(b.fade===undefined)b.fade=1; /* bancos de partidas viejas en sesión */
  b.fade=Math.min(1,b.fade+dt/3); /* entrada gradual ~3 s, por tiempo real */
  /* Reciclado SOLO cuando el banco quedó totalmente fuera de la vista
     ampliada (margen 260 px): nunca se mueve un banco que se esté
     viendo, ni siquiera un borde. Al reciclar nace fuera de pantalla
     con margen y fade=0 (fogPlaceOutside): entra derivando o al
     avanzar el jugador, sin popping en ninguna dirección. */
  if(b.x+b.w/2<vx-260||b.x-b.w/2>vx+VW+260||b.y+b.h/2<vy-260||b.y-b.h/2>vy+VH+260){
   fogPlaceOutside(b);
  }
 }
}
function godPuddles(){setWeather('rain');rainAccumMin=Math.max(rainAccumMin,PUDDLE_DELAY_MIN+2);
 /* Piloto DIOS: siembra unos charcos chiquitos cerca del jugador en
    suelo válido; de ahí crecen gradual como los naturales. */
 let seeded=0;for(let tr=0;tr<60&&seeded<6;tr++){const tx=Math.floor(P.x/T)+Math.round(rr(-6,6)),ty=Math.floor(P.y/T)+Math.round(rr(-4,4));if(!puddleOk(tx,ty))continue;const x=tx*T+rr(8,24),y=ty*T+rr(10,24);if(puddles.some(q=>Math.hypot(q.x-x,q.y-y)<30))continue;puddles.push({x:x,y:y,r:3,max:rr(14,25),seed:Math.random()*10,rippleT:rr(.2,1.4)});seeded++}
 toast('LLUVIA + CHARCOS (PILOTO DIOS)')}
/* Goteo de cueva (ambiente sutil, 2026-12-12): de vez en cuando una
   gota cae del techo de la cueva y deja una ondita al tocar el suelo.
   REGLAS concretas (sin abusar, nada de lluvia subterránea):
   - SOLO dentro de cuevas (también la mina garantizada, que comparte
     el sistema de cuevas). Nunca en superficie, búnker ni zona de
     pruebas.
   - Una gota cada 2,8 a 6,5 s reales, máximo 3 a la vez contando la
     ondita; la primera llega poco después de entrar (0,8-1,8 s).
   - Cae cerca del jugador (34-118 px, donde alcanza su luz) y solo
     sobre suelo de cueva, nunca sobre pared ni encima del personaje.
   - La ondita reutiliza la hoja Pixelbolt charco_salpica (frames de
     onda), en el mismo tono casi transparente de los charcos.
   - SIN sonido propio: no hay un OGG real de gota en el juego y no se
     genera audio falso; la ambiencia de cueva existente no se toca.
   Todo por tiempo real (dt), igual a 60 que a 144 FPS. */
let caveDrips=[],caveDripT=1.2,caveDripWas=false;
function caveDripSpawn(){
 for(let tr=0;tr<14;tr++){
  const a=Math.random()*6.283,d=rr(34,118);
  const x=P.x+Math.cos(a)*d,y=P.y+Math.sin(a)*d*.8;
  const tx=Math.floor(x/T),ty=Math.floor(y/T),t=M[ty]&&M[ty][tx];
  if(t!==82&&t!==84&&t!==85&&t!==86&&t!==87&&t!==88&&t!==89)continue; /* solo suelo de cueva */
  caveDrips.push({x:x,y:y,t:0,fall:rr(.42,.58),h:rr(44,68),ripple:false});
  return true;
 }
 return false;
}
function caveDripTick(dt){
 if(!inCave||(typeof inBunker!=='undefined'&&inBunker)||(typeof inTestZone!=='undefined'&&inTestZone)){
  if(caveDrips.length)caveDrips.length=0;caveDripWas=false;return;
 }
 if(!caveDripWas){caveDripWas=true;caveDripT=Math.min(caveDripT,rr(.8,1.8))}
 caveDripT-=dt;
 if(caveDripT<=0){caveDripT=rr(2.8,6.5);if(caveDrips.length<3)caveDripSpawn()}
 for(let i=caveDrips.length-1;i>=0;i--){const d=caveDrips[i];d.t+=dt;
  if(!d.ripple&&d.t>=d.fall){ /* tocó el suelo: ondita + 3 microgotas */
   d.ripple=true;d.t=0;
   for(let k=0;k<3;k++)Pa.push({x:d.x+rr(-2,2),y:d.y-1,vx:rr(-26,26),vy:rr(-42,-16),l:rr(.16,.26),c:'rgba(210,230,238,.8)',s:1.4,k:'g'});
  }else if(d.ripple&&d.t>=.85)caveDrips.splice(i,1);
 }
}
/* Truenos con realismo: el rayo se ve al instante y el trueno llega
   después, según la distancia (más lejos = más tarde y más suave). A veces
   se oye un trueno lejano sin rayo visible, como en una tormenta real. */
let thunderDelayT=0,thunderVol=1,thunderCount=0,boltCount=0;
/* Destello blanco del rayo: antes flash
   decaia dt*2.5 en DOS sitios (entities y update) = 5/s, duraba
   0,12-0,19 s y ni se percibia. Ahora una sola envolvente aqui:
   duracion variada por relampago segun intensidad (normal
   0,28-0,45 s; torrencial 0,35-0,70 s; tormenta 0,40-0,90 s) y
   doble destello a veces en torrencial (35%) y tormenta (55%),
   segundo pulso mas flojo tras una pausa corta. Llovizna sin rayos.
   El trueno y su retardo por distancia no cambian. */
let flashRate=2.5,flashAgainT=0,flashAgainPeak=0,flashAgainRate=2.5;
function flashTick(dt){
 if(flashAgainT>0){flashAgainT-=dt;if(flashAgainT<=0){flash=Math.max(flash,flashAgainPeak);flashRate=flashAgainRate}}
 if(flash>0)flash=Math.max(0,flash-dt*flashRate);
}
function thunderTick(dt){const c=(typeof rainCatP==='function')?rainCatP():null;if(c&&c.th1<=0)return;/* llovizna: sin rayos ni truenos del sistema */
 if(thunderDelayT>0){thunderDelayT-=dt;if(thunderDelayT<=0){sThunder(thunderVol);thunderCount++}}
 thunderT-=dt;if(thunderT>0)return;thunderT=rr(c?c.th0:6,c?c.th1:20);
 if(Math.random()<(c?c.far:.25)){thunderDelayT=rr(1.2,3.2);thunderVol=.3+Math.random()*.2;return}
 const dist=Math.random();flash=.95-dist*.35;bolt=makeBolt();boltCount++;thunderDelayT=.2+dist*2.3;thunderVol=1-dist*.5;
 const cat=(typeof rainCat!=='undefined')?rainCat:1;
 const dur=cat>=3?rr(.40,.90):cat===2?rr(.35,.70):rr(.28,.45);
 flashRate=flash/dur;flashAgainT=0;
 const dobleP=cat>=3?.55:cat===2?.35:0;
 if(Math.random()<dobleP){flashAgainT=rr(.10,.22);flashAgainPeak=flash*rr(.55,.85);flashAgainRate=flashAgainPeak/rr(.18,.40)}}
function upd(dt){if(typeof sleepSeq!=='undefined'&&sleepSeq){sleepTick(dt);return}updWorld(dt)}
function updWorld(dt){if(typeof ingredientesTick==='function'&&P&&!P.dead)ingredientesTick(dt);if(typeof aranasTick==='function'&&P&&!P.dead)aranasTick(dt);if(typeof serpientesTick==='function'&&P&&!P.dead)serpientesTick(dt);if(typeof ratasTick==='function'&&P&&!P.dead)ratasTick(dt);if(typeof escorpionesTick==='function'&&P&&!P.dead)escorpionesTick(dt);if(typeof palomasTick==='function'&&P&&!P.dead)palomasTick(dt);if(typeof abejasTick==='function'&&P)abejasTick(dt);if(typeof vagandoTick==='function'&&P&&!P.dead)vagandoTick(dt);if(typeof testLanesTick==='function')testLanesTick(dt);if(typeof hammerTick==='function')hammerTick(dt);
 if(typeof sleepWinOpen!=='undefined'&&sleepWinOpen)return;
 /* Caido por explosion: el tiempo pasa y me levanto solo; guardar o
    cargar no me deja caido (la caida no viaja en la partida). */
 if(P&&P.caidoT>0&&!P.dead)P.caidoT=Math.max(0,P.caidoT-dt);
 if(P&&P.boaT>0&&!P.dead)P.boaT=Math.max(0,P.boaT-dt); /* aturdido enroscado por la boa */
 /* Salida segura: si una partida carga con el personaje dentro de un
    tile sólido (murito/columna de ruina, muro), mv() lo dejaría atrapado
    porque todo destino sigue bloqueado. Se mueve al centro caminable
    más cercano. Solo actúa si el centro del personaje está en sólido. */
 if(!inCave&&!(godMode&&godNoclip)){const _ptx=Math.floor(P.x/T),_pty=Math.floor(P.y/T),_pt=M[_pty]&&M[_pty][_ptx];
  /* Muro/puerta frontal (90/92): el personaje puede pisar la franja
     alta del tile (solP deja pasar y<14); eso NO es estar atrapado.
     Antes la salida segura lo teletransportaba al tile vecino al
     empujar una puerta hacia abajo y la camara se trababa. Solo se
     rescata si el centro esta en la parte bloqueada del tile. */
  const _stuckWall=(_pt===90||_pt===92)&&(P.y-_pty*T)>=14;
  if(_pt===25||_pt===26||_pt===27||_stuckWall||(_pt>=101&&_pt<=107)){
   outer:for(let r=1;r<=4;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){
    const nx=_ptx+dx,ny=_pty+dy;if(!M[ny]||!WALK_T.includes(M[ny][nx]))continue;
    if(blkP(nx*T+16,ny*T+16))continue;
    P.x=nx*T+16;P.y=ny*T+16;break outer;}}}
 const ox=P.x,oy=P.y;
 let ix=(K.r-K.l)+PD.x,iy=(K.d-K.u)+PD.y;if((P.caidoT>0&&!P.dead)||(P.boaT>0&&!P.dead)||caveFading||(typeof cleanBusy!=='undefined'&&cleanBusy)||(typeof mining!=='undefined'&&mining)||(typeof furnaceWinOpen!=='undefined'&&furnaceWinOpen)||(typeof storageWinOpen!=='undefined'&&storageWinOpen)||(typeof workbenchWinOpen!=='undefined'&&workbenchWinOpen)||(typeof padOptionsOpen==='function'&&padOptionsOpen()&&typeof dev!=='undefined'&&dev==='pad')){ix=0;iy=0} /* con mis iconos abiertos desde el mando, las flechitas eligen icono y mi personaje se queda quieto; con mouse y teclado no: al terminar de reparar los iconos se reabren solos y me dejaban atascado hasta hacer clic en otra parte, porque padOptionsOpen solo miraba si el icono se veia, no quien lo abrio */if(typeof moveShootLock!=='undefined'&&moveShootLock>0)moveShootLock-=dt;const m=Math.hypot(ix,iy);if(m>1){ix/=m;iy/=m}
 const moving=m>.1,run=(K.sh||PD.run)&&moving&&(godMode||P.st>0);P.sd-=dt;if(run){/* Resistencia (2026-12-13): en FÁCIL y NORMAL dura un poco más
   antes de agotarse corriendo (antes 20/s = 5 s en todas); FÁCIL 14/s
   (~7,1 s), NORMAL 16/s (6,25 s), DIFÍCIL igual que antes, 20/s.
   Las botas siguen gastando un 30% menos sobre esa base. */
  if(!godMode)P.st=Math.max(0,P.st-(diff==='FACIL'?14:diff==='DIFICIL'?20:16)*(P.boots?.7:1)*dt);P.sd=.6}else if(P.sd<=0)P.st=Math.min(100,P.st+22*dt);
 if(gameMode==='supervivencia'){P.hunger=Math.max(0,Math.min(100,P.hunger===undefined?100:P.hunger));if(!calmMode){P.hungerClock=(P.hungerClock||0)+dt;while(P.hungerClock>=30){P.hungerClock-=30;P.hunger=Math.max(0,P.hunger-1)}}if(run&&!P.wasRun){if((P.runBursts||0)>=10){P.hunger=Math.max(0,P.hunger-5);P.runBursts=1}else P.runBursts=(P.runBursts||0)+1}P.wasRun=run;/* Hambre en 0 (2026-12-17): la salud baja 5 cada 20 s fácil / 15 s normal / 10 s difícil, con sonido de herido según sexo. Antes el hambre estaba topada en 1 y nunca llegaba a 0. En DIOS no baja; al comer se reinicia el contador. */if(P.hunger<=0&&!godMode&&!calmMode&&!P.dead&&!P.dying){P._starveT=(P._starveT||0)+dt;const _si=diff==='FACIL'?20:diff==='DIFICIL'?10:15;while(P._starveT>=_si){P._starveT-=_si;P.hp-=5;P.hu=.25;P._starveFx=1;if(typeof dmgNum==='function')dmgNum(P.x,P.y-12,5,P);try{const _hb=document.getElementById('hpb');if(_hb&&_hb.parentElement){_hb.parentElement.classList.remove('starve-flash');void _hb.parentElement.offsetWidth;_hb.parentElement.classList.add('starve-flash')}}catch(e){}if(typeof sHurt==='function')sHurt()}}else P._starveT=0;if(P._starveFx>0)P._starveFx-=dt}if(typeof radTick==='function')radTick(dt)
 if(!calmMode){const gmP=gameMin;gameMin=(gameMin+dt*(typeof DAY_RATE!=='undefined'?DAY_RATE:1))%1440; /* día de 18 min reales */if(gameMode==='supervivencia'&&gameMin<gmP){survDay++;toast('DÍA '+survDay)}}climateTick()
 rainFadeTick(dt);updateRainShelter(dt);if(typeof puddleTick==='function')puddleTick(dt);if(typeof leafTick==='function')leafTick(dt);if(typeof fogTick==='function')fogTick(dt);if(typeof caveDripTick==='function')caveDripTick(dt);if(!inCave&&(weather==='rain'||rainFade>0)){const _rc=rainCatP(),_rf=rainFadeE();wxAcc+=dt*_rc.rate*_rf;while(wxAcc>=1&&Wx.length<_rc.cap*_rf){wxAcc--;{const w=_wxFree.pop()||{};w.x=camX+rr(0,VW);w.y=camY+rr(-10,VH+10);w.vx=_rc.vx;w.vy=rr(_rc.vy0,_rc.vy1);w.k='r';Wx.push(w)}}if(wxAcc>4)wxAcc=4;
  if(rainCat===3){hailAcc+=dt*HAIL_RATE*_rf;while(hailAcc>=1){hailAcc--;if(hailFallN<HAIL_FALL_CAP){const w=_wxFree.pop()||{};w.x=camX+rr(0,VW);w.y=camY-12;w.gy=camY+rr(10,VH-6);w.vx=-64;w.vy=rr(300,400);w.k='h';Wx.push(w);hailFallN++}}if(hailAcc>2)hailAcc=2}
  if(weather==='rain')thunderTick(dt) /* truenos solo mientras llueve, no al cesar */
  /* Fase 6: salpicaduras visibles en el suelo, con tope de partículas. */
  if(Math.random()<rainCatP().splash*_rf*fxQ&&Pa.length<350*fxQ){const sx2=camX+rr(0,VW),sy2=camY+rr(0,VH);if(!rainShelteredAt(sx2,sy2))Pa.push(paNew(sx2,sy2,0,0,.22,'rgba(190,214,222,.35)',1,'p'))}}
 if(typeof flashTick==='function')flashTick(dt);
 if(!inCave&&weather==='snow'){wxAcc+=dt*150;while(wxAcc>=1&&Wx.length<200){wxAcc--;{const w=_wxFree.pop()||{};w.x=camX+rr(0,VW);w.y=camY+rr(-10,VH+10);w.vx=rr(-15,15);w.vy=rr(30,60);w.k='s';Wx.push(w)}}}
 {if(HailG.length){let hn=0;for(let i=0;i<HailG.length;i++){const h=HailG[i];h.l-=dt;if(h.l>0)HailG[hn++]=h;else _hailFree.push(h)}HailG.length=hn}}
 {if(inCave){Wx.length=0;hailFallN=0}let wn=0;for(let i=0;i<Wx.length;i++){const w=Wx[i];w.x+=w.vx*dt+(w.k==='s'?Math.sin(Date.now()/700+w.y*.05)*8*dt:0);w.y+=w.vy*dt;if(w.k==='h'){if(w.y>=w.gy){hailFallN--;if(!rainShelteredAt(w.x,w.y)&&HailG.length<HAIL_GND_CAP){const h=_hailFree.pop()||{};h.x=w.x;h.y=w.gy;h.l=rr(7,11);HailG.push(h)}_wxFree.push(w)}else Wx[wn++]=w}
   else if(w.k==='r'&&rainShelteredAt(w.x,w.y+6)){_wxFree.push(w)}else if(w.y>camY+VH+10){if(w.k==='r'&&Pa.length<350*fxQ&&!rainShelteredAt(w.x,camY+VH-4))Pa.push(paNew(w.x,camY+VH-4-rr(0,30),0,0,.22,'rgba(190,214,222,.35)',1,'p'));_wxFree.push(w)}else Wx[wn++]=w}Wx.length=wn}
 for(let i=FxL.length-1;i>=0;i--){FxL[i].l-=dt;if(FxL[i].l<=0)FxL.splice(i,1)}
 if(repairAnim||(typeof wallRepairProc!=='undefined'&&wallRepairProc)){}else{const sp=(godMode&&superSpeed>0?SUPER_SPEEDS[superSpeed]:(run?(P.boots?198:180):105))*(P.webT>0?.45:1); /* telarana de araña: me frena */if(godMode&&superSpeed>0){mvSteps(P,ix*sp*dt,0);mvSteps(P,0,iy*sp*dt)}else{mv(P,ix*sp*dt,0);mv(P,0,iy*sp*dt)}}
 let pvx=0,pvy=0;P._vx=0;P._vy=0;if(dt>0){pvx=(P.x-ox)/dt;pvy=(P.y-oy)/dt;const ps=Math.hypot(pvx,pvy);const maxSp=godMode&&superSpeed>0?SUPER_SPEEDS[superSpeed]:(P.boots?198:180);if(ps>maxSp){pvx=pvx/ps*maxSp;pvy=pvy/ps*maxSp}P._vx=pvx;P._vy=pvy}
 /* Minimapa (2026-12-11): la flecha solo sigue la DIRECCIÓN DE
    MOVIMIENTO, no la mirada. Quieto mirando a un lado, no gira. */
 if(dt>0&&Math.hypot(pvx,pvy)>25)P.mmDir=d4(pvx,pvy);
 {const ptx=Math.floor(P.x/T),pty=Math.floor(P.y/T),pt=(M[pty]&&M[pty][ptx]!==undefined)?M[pty][ptx]:-1;
  if(pt===88&&invCanAdd('key')){M[pty][ptx]=82;paintTile(ptx,pty);invAdd('key',1);if(typeof chestState!=='undefined'&&curCave)chestState[caveFloorKey(curCave,curFloor)+','+ptx+','+pty]='key';sPickup('key');itemFeed('key',1)}}
 P.runF=run?1:0;P.mvx=ix;P.mvy=iy;if(P.rec>0)P.rec=Math.max(0,P.rec-dt*6);if(P.hurtT>0)P.hurtT=Math.max(0,P.hurtT-dt);if(P.useT>0)P.useT=Math.max(0,P.useT-dt);
 if(moving){P.ph+=dt*(run?14:9);const sn=Math.floor(P.ph/Math.PI);if(sn!==P.ls){P.ls=sn;if(typeof playStepSound==='function')playStepSound(run);else nz(.04,.07,run?1200:700);
  /* Fase 4: polvo al pisar, color según el suelo. */
  if(Pa.length<350*fxQ){const dtx=Math.floor(P.x/T),dty=Math.floor(P.y/T),dbm=(BM[dty]&&BM[dty][dtx]!==undefined)?BM[dty][dtx]:-1;const dc=dbm===0?'#d9c08a':dbm===3?'#5a7a3a':dbm===4?'#6a7a4a':dbm===5?'#e0c080':dbm===6?'#5a6a4a':'#a8906a';for(let i=0;i<(run?3:2);i++)Pa.push(paNew(P.x+rr(-4,4),P.y+rr(-2,2),rr(-14,14)-ix*20,rr(-16,-4),rr(.25,.45),dc,2,'d'))}}}
 if(streakT>0){streakT-=dt;if(streakT<=0)streak=0}
 for(let i=Dm.length-1;i>=0;i--){const d=Dm[i];d.l-=dt;d.y-=18*dt;if(d.l<=0)Dm.splice(i,1)}
 updateSignPos();treeTick(dt);if(typeof miningTick==='function')miningTick(dt);
 const px=P.x-camX,py=P.y-12-camY;
 /* Miro hacia mi cursor libre, sea mouse o stick derecho: lo puedo
    llevar a cualquier punto de la pantalla y mi mira lo sigue. */
 if(Math.hypot(mx-px,my-py)>4)aim=Math.atan2(my-py,mx-px);else if(moving&&dev==='pad')aim=Math.atan2(iy,ix);
 P.dir=d4(Math.cos(aim),Math.sin(aim));
 /* Giro en 8 direcciones siguiendo el cursor, con histéresis para que
    no parpadee al cruzar entre direcciones vecinas, y lean/squash
    suaves para que todo el cuerpo gire (no solo la cabeza). */
 {const k8=((Math.round((aim+Math.PI/2)/(Math.PI/4))%8)+8)%8;
  if(P.dir8===undefined)P.dir8=k8;
  else{let da=aim-(-Math.PI/2+P.dir8*Math.PI/4);while(da>Math.PI)da-=2*Math.PI;while(da<-Math.PI)da+=2*Math.PI;
   if(Math.abs(da)>(Math.PI/8+0.12))P.dir8=k8}
  const fxT=[0,.71,1,.71,0,-.71,-1,-.71][P.dir8],sqT=[1,.82,.74,.82,1,.82,.74,.82][P.dir8] /* diagonal 3/4 mas estrecha que el frente */;
  const kk=Math.min(1,dt*14);
  P.faceLean=(P.faceLean===undefined?fxT:P.faceLean+(fxT-P.faceLean)*kk);
  P.faceSq=(P.faceSq===undefined?sqT:P.faceSq+(sqT-P.faceSq)*kk)}
 /* Si me quedo 2 segundos en el tile de un zombi ardiendo o en
   uno vecino, la llama se me pega seguro. Si me alejo antes, la
   cuenta se reinicia: pasar de largo no quema. */
 if(!P.dead&&!(P.burnT>0)&&!godMode){
  const _ptx=Math.floor(P.x/T),_pty=Math.floor(P.y/T);let _cerca=false;
  for(const z of Z){if(z.dead||!(z.burnT>0))continue;
   if(Math.abs(Math.floor(z.x/T)-_ptx)<=1&&Math.abs(Math.floor(z.y/T)-_pty)<=1){_cerca=true;break}}
  if(_cerca){P._burnNearT=(P._burnNearT||0)+dt;
   if(P._burnNearT>=2){P._burnNearT=0;if(typeof ignitePlayer==='function')ignitePlayer(true)}}
  else P._burnNearT=0;
 }else P._burnNearT=0;
 P.cd-=dt;P.fl-=dt;P.hu-=dt;if(P.burnT>0){
  /* Solo mi lluvia torrencial o de tormenta, a la intemperie, me
     apaga la llama: tras 8 segundos seguidos de esa lluvia. La
     llovizna y la normal no me la apagan, y sin lluvia sigo ardiendo. */
  const _lluviaFuerte=typeof lluviaFuerteEn==='function'&&lluviaFuerteEn(P.x,P.y);
  if(_lluviaFuerte){P.burnRainT=(P.burnRainT||0)+dt;
   if(P.burnRainT>=8){P.burnT=0;P.burnDps=0;P.burnRainT=0;}}
  else P.burnRainT=0;
  if(P.burnT>0){P.hp-=P.burnDps*dt*(typeof factorLlama==='function'?factorLlama():1);if(Math.random()<dt*12)Pa.push({x:P.x+rr(-8,8),y:P.y-12+rr(-8,4),vx:rr(-10,10),vy:rr(-50,-20),l:rr(.25,.5),c:['#e8742c','#ffd166','#ff9a3a'][Math.floor(Math.random()*3)],s:rr(2,4),k:'f'})}}if(P.rl>0){if(P.rlEndT&&(P.wi===10||P.wi===11)){const _now=performance.now(),_gap=_now-(P.rlLastT||_now);if(_gap>250)P.rlEndT+=_gap-250;/* pausa/pestaña oculta: no se regala la recarga, avanza como mucho 0,25 s */P.rlLastT=_now;P.rl=(P.rlEndT-_now)/1000}else P.rl-=dt;if(P.rl<=0){P.rl=0;P.rlEndT=0;const w=WP[P.wi];if(godMode||P._ammoInf)P.ammo=effMag(P.wi);else{const take=Math.min(effMag(P.wi)-P.ammo,resOf(P.wi));P.ammo+=take;if(gameMode==='supervivencia')invRemove(WP[P.wi].ammo,take);else P.res[P.wi]-=take}}}
 if(!md&&typeof placeShootLock!=='undefined')placeShootLock=false; /* soltar el clic libera el candado de colocables */
 if(((md&&dev==='kb')||PD.fire)&&typeof salirConstruccionPorArma==='function')salirConstruccionPorArma();
 if(((md&&dev==='kb')||PD.fire)&&!(typeof placeShootLock!=='undefined'&&placeShootLock)&&!(typeof campfireReadyAtMouse==='function'&&campfireReadyAtMouse())&&!(typeof torchMode!=='undefined'&&torchMode)&&!buildMode&&!doorMode&&!(typeof floorMode!=='undefined'&&floorMode)&&!(typeof bedMode!=='undefined'&&bedMode)&&!(typeof trapoMode!=='undefined'&&trapoMode)&&!(typeof mesaMode!=='undefined'&&mesaMode)&&!(typeof hornoMode!=='undefined'&&hornoMode)&&!(typeof storageMode!=='undefined'&&storageMode)&&!(typeof barrilMode!=='undefined'&&barrilMode)&&!(typeof barrilWinOpen!=='undefined'&&barrilWinOpen)&&!(typeof furnaceWinOpen!=='undefined'&&furnaceWinOpen)&&!(typeof storageWinOpen!=='undefined'&&storageWinOpen)&&!(typeof fogataMode!=='undefined'&&fogataMode)&&!(typeof banderaMode!=='undefined'&&banderaMode)&&!(typeof workbenchWinOpen!=='undefined'&&workbenchWinOpen)&&!(typeof moveObj!=='undefined'&&moveObj)&&!(typeof moveShootLock!=='undefined'&&moveShootLock>0)&&!(typeof mining!=='undefined'&&mining)&&!(typeof constructMode!=='undefined'&&constructMode)&&!(typeof wallRepairProc!=='undefined'&&wallRepairProc))shoot();
 /* Lanzallamas (2026-12-11): si se soltó el clic, se acabó el
    combustible, se recarga o se cambió de arma, el bucle de llama debe
    cortarse; el watchdog lo detecta por el tick frío (ver sfx.js). */
 if(typeof flameWatchdog==='function')flameWatchdog();
 if(!calmMode&&!inCave&&!inTestZone&&gameMode!=='supervivencia'){if(!hordeArmed){if(gameMin>=18*60){hordeArmed=true;spawnT=.25;toast('¡LA HORDA SE ACERCA!')}}else{spawnT-=dt;hordeFpsTick(dt);const iv=Math.max(.35,.9-wave*.05);if(spawnT<=0){spawnT=iv;enqueueHordeGroup()}}drainHordeQueue();}else if(!calmMode&&!inCave&&!inTestZone&&gameMode==='supervivencia')survSpawnTick(dt);
 if(typeof armasTick==='function')armasTick(dt);
 buildTick(dt);if(typeof grenadeTick==='function')grenadeTick(dt);if(typeof dynamiteTick==='function')dynamiteTick(dt);if(typeof wallBurnTick==='function')wallBurnTick(dt);if(typeof campfireTick==='function')campfireTick(dt);if(typeof meteorTick==='function')meteorTick(dt);
 if(gameMode==='supervivencia'&&!inCave){flowT=(flowT||0)-dt;if(flowT<=0){flowT=.4;computeFlow()}}
 for(const z of Z){let dx=P.x-z.x,dy=P.y-z.y,d=Math.hypot(dx,dy)||1,vx=dx/d,vy=dy/d;
  let zWander=false;/* IA normal tambien en los carriles: persigue como siempre y los muros solidos lo contienen */
  if(z.vaga){/* vagando: persigue si me ve cerca o lo heri; si me alejo mucho, vuelve a su zona vagando */
   if(z._hpPrev===undefined)z._hpPrev=z.hp;
   if(z.hp<z._hpPrev)z.vagaAggro=6;
   z._hpPrev=z.hp;
   if(d<260)z.vagaAggro=Math.max(z.vagaAggro||0,2);
   else if(z.vagaAggro>0)z.vagaAggro-=dt;
   const hd=Math.hypot(z.vaga.hx-z.x,z.vaga.hy-z.y);
   /* Lejos, sin verme y ya en su zona duerme: ni se mueve ni gasta
      IA hasta que me acerco o lo hiero. Con decenas vagando por el
      mapa, moverlos todos cada fotograma salia caro y ni se ve.
      El que quedo lejos de su hogar no duerme: sigue volviendo. */
   if(d>1200&&hd<=9*T&&!(z.vagaAggro>0)&&!z.burnT)continue;
   if(!(z.vagaAggro>0)&&(d>320||hd>26*T)){
    zWander=true;
    if(hd>9*T)z.wA=Math.atan2(z.vaga.hy-z.y,z.vaga.hx-z.x); /* lejos de su zona: vuelve */
    else{z.wT=(z.wT||0)-dt;if(z.wT<=0){z.wT=rr(2,5);z.wA=hd>4*T?Math.atan2(z.vaga.hy-z.y,z.vaga.hx-z.x)+rr(-1.2,1.2):Math.random()*6.283}}
   }
  }
  if(z.militar){ /* mi militar: aturdido quieto; enfadado me persigue disparando a cualquier distancia y pegado a un tile golpea con el brazo; sin verme vuelve a su hogar */
   if(z.stunT>0){vx=0;vy=0;zWander=true;d=9999}
   else if(z.aggroT>0){if(d<=30){vx=0;vy=0}}
   else{const hd2=Math.hypot(z.homeX-z.x,z.homeY-z.y);
    if(hd2>3*T){dx=(z.homeX-z.x)/(hd2||1);dy=(z.homeY-z.y)/(hd2||1);vx=dx;vy=dy;zWander=true;d=9999}
    else{vx=0;vy=0;zWander=true;d=9999}}
  }
  if(z.attractT>0&&!z.militar){z.attractT-=dt;const adx=z.attractX-z.x,ady=z.attractY-z.y,ad=Math.hypot(adx,ady)||1;
   if(ad>26){dx=adx/ad;dy=ady/ad;vx=dx;vy=dy;zWander=false;d=9999}else{vx=0;vy=0;zWander=true;d=9999}}
  if(zWander&&!(z.militar||z.attractT>0)){dx=Math.cos(z.wA||0);dy=Math.sin(z.wA||0);vx=dx;vy=dy;d=9999}
  for(let oi=0;oi<Z.length;oi++){const o=Z[oi];if(o===z)continue;const ox=z.x-o.x;if(ox>14||ox<-14)continue;const oy=z.y-o.y;if(oy>14||oy<-14)continue;const od2=ox*ox+oy*oy;if(od2>0&&od2<196){const od=Math.sqrt(od2);vx+=ox/od*.6;vy+=oy/od*.6}}
  /* Zombi en llamas (2026-12-11): arde ~22 s y muere seguro, porque el
     daño es 1/21 de su vida máxima por segundo; mientras arde corre un
     25% más rápido (ver la línea de velocidad), pega un 25% más flojo
     y no escupe ni tira bolas (ver abajo). La llama tiene FASES: 1 al
     empezar, 2 a los 3 s, y a los 10 s una tirada de 1 a 10 que solo
     con más de 5 la sube a fase 3 (ver el bloque de burnT de arriba).
     El explosivo (t 6) nunca arde: está hecho de fuego por dentro. Al
     morir ardiendo queda un cadáver quemado (ver kill()). */
  if(z.burnT>0&&!z.dead){
   /* Mi lluvia torrencial o de tormenta tambien apaga a mis
      zombis: 8 segundos seguidos a la intemperie y se apagan sin
      morir por la llama. La llovizna y la normal no los apagan. */
   if(typeof lluviaFuerteEn==='function'&&lluviaFuerteEn(z.x,z.y)){
    z.burnRainT=(z.burnRainT||0)+dt;
    if(z.burnRainT>=8){z.burnT=0;z.burnDps=0;z.burnPhase=0;z.burnRainT=0}
   }else z.burnRainT=0;
   z.burnT=Math.max(0,z.burnT-dt);
   /* Fases de la llama (2026-12-11): fase 1 al empezar; a los 3 s de
      arder pasa a fase 2; a los 10 s tira un dado de 1 a 10 y solo si
      sale más de 5 (50%) pasa a fase 3. La tirada se hace una sola vez
      por quemadura (burnRollDone) y queda guardada en z.burnRoll para
      poder comprobarla; si no crece, se queda en fase 2 hasta morir o
      propagar. Un zombi con quemadura corta (bengala, 5 s) llega a
      fase 2 pero se apaga antes de la tirada de los 10 s. */
   z.burnElapsed=(z.burnElapsed||0)+dt;
   if(z.burnPhase===1&&z.burnElapsed>=3)z.burnPhase=2;
   else if(z.burnPhase===2&&!z.burnRollDone&&z.burnElapsed>=10){z.burnRollDone=true;z.burnRoll=1+Math.floor(Math.random()*10);if(z.burnRoll>5)z.burnPhase=3}
   if(z.burnT>0)z.hp-=z.burnDps*dt;
   if(Math.random()<dt*10)Pa.push({x:z.x+rr(-8,8),y:z.y-12+rr(-8,4),vx:rr(-10,10),vy:rr(-50,-20),l:rr(.25,.5),c:['#e8742c','#ffd166','#ff9a3a'][Math.floor(Math.random()*3)],s:rr(2,4),k:'f'});
   z.burnSpreadT=(z.burnSpreadT||0)-dt;
   if(z.burnSpreadT<=0){z.burnSpreadT=.5;
    for(const o of Z){if(o===z||o.dead||o.burnT>0)continue;if(Math.hypot(o.x-z.x,o.y-z.y)<42&&Math.random()<.6)igniteZombie(o,22)}
    if(typeof dyns!=='undefined')for(const d of dyns){if(!d.lit&&dynHere(d)&&Math.hypot(d.x-z.x,d.y-z.y)<30){d.lit=true;d.t=DYN_FUSE}}
   }
   if(z.hp<=0){z.dead=1;z.kb={vx:0,vy:0}}
  }
  z.lc-=dt;z.atkAnim=Math.max(0,(z.atkAnim||0)-dt);
   /* Golpe cuerpo a cuerpo en dos tiempos: primero alza el brazo
      pegado a un tile y el dano con el retroceso llegan recien al
      contacto (0,34 s, pico del brazo en renderer). Antes el dano
      era instantaneo y el brazo se alzaba ya separados dos tiles. */
   if(z._pend){z._pend.t-=dt;
    if(z._pend.t<=0){const _pd=z._pend;z._pend=null;
     if(_pd.kind==='wall'){const wt=_pd.wt,k=wt[0]+','+wt[1];
      if(M[wt[1]]&&(M[wt[1]][wt[0]]===90||M[wt[1]][wt[0]]===92)){
       const hard=wallHardness(wt[0],wt[1]);
       if(hard<50){const zp=[1,1.1,1.3,1.8,1,2.2,1.4][z.t]||1;
        wallHp[k]=(wallHp[k]===undefined?WALL_HP:wallHp[k])-Math.max(1,Math.round((ZT[z.t].dmg||8)*zp*(10/hard)*rr(.7,1.3)))}
       wallHitSound(wallMatAt(wt[0],wt[1]),wallHp[k]<=0);blood(wt[0]*T+16,wt[1]*T+16,0,0,3);
       if(wallHp[k]<=0){wallFallenKind[k]=(M[wt[1]][wt[0]]===92||M[wt[1]][wt[0]]===93)?'puerta':'muro';M[wt[1]][wt[0]]=91;delete wallHp[k];if(wallFallenKind[k]!=='puerta')delete wallRot[k];delete wallMax[k];delete wallOff[k];for(const t of placedTorches)if(t.tx===wt[0]&&t.ty===wt[1]&&t.cave===-1)startTorchFall(t,z);paintTile(wt[0],wt[1]);paintTile(wt[0]-1,wt[1]);paintTile(wt[0]+1,wt[1]);paintTile(wt[0],wt[1]-1);paintTile(wt[0],wt[1]+1);z.noProgT=0;z.bestD=undefined}}}
     else if(!P.dead&&d<=38){/* contacto: recien aqui hiero y empujo */
      if(_pd.kind==='horde'){if(!godMode){const _dmg=14*DIFF[diff].dmg*(P.arm?.75:1)*factorPechera();P.hp-=_dmg;dmgNum(P.x,P.y-12,_dmg,P);P.hu=.2;hurtFx(z.x,z.y);shake=5;sHurt();blood(P.x,P.y-12,0,0,6);if(Math.random()<.6)playerDroplets()}}
      else if(!godMode&&tryPlayerDismember(z)){}
      else{if(!godMode){const _dmg=ZT[z.t].dmg*DIFF[diff].dmg*(P.arm?.75:1)*factorPechera()*(z.burnT>0?.75:1);P.hp-=_dmg;dmgNum(P.x,P.y-12,_dmg,P)}
       if(z.burnT>0&&!godMode&&typeof ignitePlayer==='function')ignitePlayer();
       /* Al contacto sorteo la mordedura (solo cuerpo a cuerpo, no
          siempre): si suena, el herido baja a 45 % para no taparse. */
       const _bite=!godMode&&typeof sZombieBite==='function'&&sZombieBite(z);
       P.hu=.2;hurtFx(z.x,z.y);shake=5;sHurt(_bite?.45:1);blood(P.x,P.y-12,0,0,6);
       if(Math.random()<.6)playerDroplets()}
      const kbx=z.x-P.x,kby=z.y-P.y,kbl=Math.hypot(kbx,kby)||1;
      mv(z,kbx/kbl*10,kby/kbl*10);z.slow=.8}
     /* si me aleje mas de un tile, el golpe pega al aire */}}if(!zWander&&z.t===1&&d<130&&d>25&&z.lc<=0){z.lg=.4;z.lc=2.2;sScr()}z.lg-=dt;if(z.slow>0)z.slow-=dt;
  if(gameMode==='supervivencia'&&!inCave&&d>22){const px0=z.x,py0=z.y;const aheadX=z.x+vx*20,aheadY=z.y+vy*20;if(sol(aheadX,aheadY)){const s1x=z.x-vy*20,s1y=z.y+vx*20,s2x=z.x+vy*20,s2y=z.y-vx*20;const _dx1=P.x-s1x,_dy1=P.y-s1y,_dx2=P.x-s2x,_dy2=P.y-s2y;const d1=sol(s1x,s1y)?1e18:_dx1*_dx1+_dy1*_dy1,d2=sol(s2x,s2y)?1e18:_dx2*_dx2+_dy2*_dy2;if(d1<1e18||d2<1e18){const pvx=d1<=d2?-vy:vy,pvy=d1<=d2?vx:-vx;vx+=pvx*1.3;vy+=pvy*1.3;const vl=Math.hypot(vx,vy)||1;vx/=vl;vy/=vl}}
   z._px0=px0;z._py0=py0}
  /* Si hay camino por huecos, el zombi lo sigue en vez de quedarse
     pegado al muro: gradiente del campo de flujo hacia el jugador. */
  if(!zWander&&gameMode==='supervivencia'&&!inCave&&typeof flowDist!=='undefined'&&flowDist){const ztx=Math.floor(z.x/T),zty=Math.floor(z.y/T);const cur=flowDist.get(ztx+zty*MW);if(cur!==undefined&&cur>0){let bx=0,by=0,bd=cur;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const nd=flowDist.get((ztx+dx)+(zty+dy)*MW);if(nd!==undefined&&nd<bd){bd=nd;bx=dx;by=dy}}if(bd<cur&&(sol(z.x+vx*20,z.y+vy*20)||(z.noProgT||0)>.5)){const gx=(ztx+bx)*T+16-z.x,gy=(zty+by)*T+16-z.y,gl=Math.hypot(gx,gy)||1;vx=gx/gl;vy=gy/gl}}}
  /* No me monto en el jugador: a menos de 20 px dejo de avanzar
     hacia el y golpeo desde ahi (el corredor y el escupidor se
     le subian encima). */
  if(!zWander&&d<20){vx=0;vy=0}
  const s=z.sp*DIFF[diff].sp*dt*(z.lg>0?1.9:1)*(z.slow>0?.5:1)*(zWander?.45:1)*(z.burnT>0?1.25:1),a=mv(z,vx*s,0),b=mv(z,0,vy*s);if(!a&&!b){if(!mv(z,-vy*s,vx*s)&&!mv(z,vy*s,-vx*s)&&!mv(z,-s,0)&&!mv(z,s,0)&&!mv(z,0,-s))mv(z,0,s)}else if(!a&&Math.abs(vy)<.5){if(!mv(z,0,s)&&!mv(z,0,-s))mv(z,-s,0)}
  if(!zWander&&gameMode==='supervivencia'&&!inCave&&!z.test){if(z.bestD===undefined||d<z.bestD-4){z.bestD=d;z.noProgT=0}else z.noProgT=(z.noProgT||0)+dt;
   if(z.noProgT>2.5&&d>24){const ztx=Math.floor(z.x/T),zty=Math.floor(z.y/T);let wt=null;for(let wy=zty-1;wy<=zty+1&&!wt;wy++)for(let wx=ztx-1;wx<=ztx+1;wx++)if(M[wy]&&(M[wy][wx]===90||M[wy][wx]===92)){wt=[wx,wy];break}
     if(wt){z.atkT=(z.atkT||0)-dt;if(z.atkT<=0&&!z._pend){z.atkT=.8;z.atkAnim=.8;z.atkSide=z.atkSide?0:1;z.dir=d4(wt[0]*T+16-z.x,wt[1]*T+16-z.y);z._pend={t:.34,kind:'wall',wt}}}else if(z.noProgT>6){z.noProgT=0;z.bestD=d}}}
  if(z.t===4&&!z.burnT){z.sc=(z.sc||0)-dt;if(z.sc<=0&&d>=90&&d<=260){z.sc=2.2;const bsp=320,dx0=P.x-z.x,dy0=(P.y-12)-z.y,aC=pvx*pvx+pvy*pvy-bsp*bsp,bC=2*(dx0*pvx+dy0*pvy),cC=dx0*dx0+dy0*dy0;let tx=P.x,ty=P.y-12;const disc=bC*bC-4*aC*cC;if(aC<0&&disc>=0){const tH=(-bC-Math.sqrt(disc))/(2*aC);if(tH>0&&isFinite(tH)){tx=P.x+pvx*tH;ty=(P.y-12)+pvy*tH}}const sa=Math.atan2(ty-(z.y-12),tx-z.x);Sp.push({x:z.x,y:z.y-12,vx:Math.cos(sa)*bsp,vy:Math.sin(sa)*bsp,l:2});sSpit()}}
  if(z.t===5&&!z.burnT){z.sc=(z.sc||0)-dt;if(z.sc<=0){z.sc=rr(3,6);bossVolley(z)}}
  if(z.t===6&&!z.dead){
   const _horde=typeof explosiveInHorde==='function'&&explosiveInHorde(z);
   if(d<24&&!_horde){explodeZombie(z);continue}
    if(_horde&&d<=30&&z.at<=0&&!P.dead&&!z._pend){/* entre manada no explota: alza el brazo pegado y golpea al contacto */
     z.at=.8;z.atkAnim=.8;z.atkSide=z.atkSide?0:1;z.dir=d4(P.x-z.x,P.y-z.y);z.slow=.34;z._pend={t:.34,kind:'horde'}}
   /* Plan 'muro' (supervivencia): pegado a un muro/puerta, lejos del
      jugador y sin poder acercarse durante 3,5 s, explota junto al muro. */
   if(gameMode==='supervivencia'&&z.survSolo&&z.boomPlan==='muro'&&!_horde){
    let _wt=null;const _ztx=Math.floor(z.x/T),_zty=Math.floor(z.y/T);
    for(let wy=_zty-1;wy<=_zty+1&&!_wt;wy++)for(let wx=_ztx-1;wx<=_ztx+1;wx++)if(M[wy]&&(M[wy][wx]===90||M[wy][wx]===92)){_wt=[wx,wy];break}
    if(_wt&&d>44){z.wallStuckT=(z.wallStuckT||0)+dt;
     if(z.wallStuckT>=3.5){if(typeof explodeZombieAtWall==='function')explodeZombieAtWall(z,_wt[0],_wt[1]);else explodeZombie(z);continue}}
    else z.wallStuckT=0;
   }
  }
  /* Separacion entre zombis: no nos apilamos en el mismo punto. */
  for(const o of Z){if(o===z||o.dead)continue;
   const sx=z.x-o.x,sy=z.y-o.y,sd2=sx*sx+sy*sy;
   if(sd2<324&&sd2>.01){const sd=Math.sqrt(sd2),push=(18-sd)/2;
    mv(z,sx/sd*push,sy/sd*push);mv(o,-sx/sd*push,-sy/sd*push)}}
  const ta=Math.atan2(dy,dx);if(z.faceA===undefined)z.faceA=ta;let da=ta-z.faceA;while(da>Math.PI)da-=2*Math.PI;while(da<-Math.PI)da+=2*Math.PI;z.faceA+=Math.max(-14*dt,Math.min(14*dt,da));z.dir=d4(Math.cos(z.faceA),Math.sin(z.faceA));z.ph+=dt*z.sp*.14*(z.lg>0?1.6:1);z.f-=dt;z.at-=dt;if(z.kx||z.ky){mv(z,z.kx*dt,0);mv(z,0,z.ky*dt);z.kx*=.85;z.ky*=.85}
  if(z.t===2&&d<15&&z.at<=0&&!P.dead)z.dead=1; /* hinchado: su mecanica no cambia */
  else if(d<=30&&z.at<=0&&!P.dead&&!z._pend&&ZT[z.t].dmg>0){
   /* a un tile alzo el brazo; el dano llega al contacto, no antes */
   z.at=z.t?.6:.9;z.atkAnim=.8;z.atkSide=z.atkSide?0:1;
   z.dir=d4(P.x-z.x,P.y-z.y);z.slow=.34;z._pend={t:.34,kind:'player'}}
  z.g-=dt;if(z.g<=0){z.g=z.t<=2?rr(10,20):rr(7,14);if(d<250)sGrowlProx(z.t)}}
 /* Sonido de arder (2026-12-11): un solo bucle mientras haya al menos
    un zombi ardiendo; se apaga solo cuando ya no queda ninguno. */
 if(typeof burnLoopTick==='function')burnLoopTick();
 for(let i=Bu.length-1;i>=0;i--){const b=Bu[i];let dead=false;b.l-=dt;
  for(let k=0;k<8&&!dead;k++){b.x+=b.vx*dt/8;b.y+=b.vy*dt/8; /* 8 subpasos: una bala rapida no se salta una rata */
   if(sol(b.x,b.y)){dead=true;if(b.boom&&typeof rocketBlast==='function')rocketBlast(b.x,b.y);else{const tx=Math.floor(b.x/T),ty=Math.floor(b.y/T),tt=(M[ty]&&M[ty][tx]!==undefined)?M[ty][tx]:2;
    if(tt===9||tt===4||tt===10||tt===18)hitTileDmg(tx,ty,tt===4?99:2);else Pa.push({x:b.x,y:b.y,vx:rr(-30,30),vy:rr(-30,30),l:.15,c:'#d9b13b',s:2})}}
   else if(b.boom&&typeof animalCercaDePunto==='function'&&animalCercaDePunto(b.x,b.y,18)){if(typeof rocketBlast==='function')rocketBlast(b.x,b.y);dead=true}
   else if(!b.boom&&typeof abejasBulletHit==='function'&&abejasBulletHit(b)){if(b.pierce>0)b.pierce--;else dead=true}
   else if(!b.boom&&typeof crabBulletHit==='function'&&crabBulletHit(b)){if(b.pierce>0)b.pierce--;else dead=true}
   else if(!b.boom&&typeof serpBulletHit==='function'&&serpBulletHit(b)){if(b.pierce>0)b.pierce--;else dead=true}
   else if(!b.boom&&typeof escBulletHit==='function'&&escBulletHit(b)){if(b.pierce>0)b.pierce--;else dead=true}
   else if(!b.boom&&typeof palBulletHit==='function'&&palBulletHit(b)){if(b.pierce>0)b.pierce--;else dead=true}
   else if(!b.boom&&typeof rataBulletHit==='function'&&rataBulletHit(b)){if(b.pierce>0)b.pierce--;else dead=true}
   else if(!b.boom&&typeof aranaBulletHit==='function'&&aranaBulletHit(b)){if(b.pierce>0)b.pierce--;else dead=true}
   else for(let j=Z.length-1;j>=0;j--){const z=Z[j];if(!z.dead&&b.hit.indexOf(z)<0){const bdx=z.x-b.x,bdy=z.y-12-b.y,br=ZT[z.t].r;if(bdx*bdx+bdy*bdy<br*br){if(b.boom&&typeof rocketBlast==='function'){rocketBlast(z.x,z.y-12);dead=true;break}z.hp-=b.dmg;z.f=.1;z.lastW=b.w;sGrowlHurt(z.t);dmgNum(z.x,z.y-12,b.dmg,z);const kb=z.t===2?.04:.1;z.kx=b.vx*kb;z.ky=b.vy*kb;blood(z.x,z.y-12,b.vx,b.vy,9);sHit();b.hit.push(z);if(b.ignite)igniteZombie(z,5);if(z.hp<=0){z.dead=1;z.kb=b}else tryDismemberZombie(z,b.w,false);if(b.pierce>0)b.pierce--;else dead=true;break}}}}
  if(dead&&b.w===8&&typeof armasFlareAt==='function')armasFlareAt(b.x,b.y); /* mi bengala atrae zombis al punto donde cae */
  if(!dead&&b.l<=0&&b.boom&&typeof rocketBlast==='function')rocketBlast(b.x,b.y); /* el cohete estalla aunque no toque nada */
  if(dead||b.l<=0)Bu.splice(i,1)}
 for(let i=Sp.length-1;i>=0;i--){const s=Sp[i];s.l-=dt;
  /* La bolita persigue ligeramente al jugador: si cambia de dirección tras
     el disparo, corrige el rumbo (gira hasta 2.2 rad/s hacia él). */
  if(!P.dead){const ta=Math.atan2((P.y-12)-s.y,P.x-s.x),ca=Math.atan2(s.vy,s.vx);let da=ta-ca;while(da>Math.PI)da-=2*Math.PI;while(da<-Math.PI)da+=2*Math.PI;const tr=Math.max(-1.2*dt,Math.min(1.2*dt,da)),sp2=Math.hypot(s.vx,s.vy),na=ca+tr;s.vx=Math.cos(na)*sp2;s.vy=Math.sin(na)*sp2}
  s.x+=s.vx*dt;s.y+=s.vy*dt;
  if(s.l<=0||sol(s.x,s.y)){const _atx=Math.floor(s.x/T),_aty=Math.floor(s.y/T);
   if(s.l>0&&typeof damageWall==='function')damageWall(_atx,_aty,18,'acido');
   blood(s.x,s.y,0,0,3);Sp.splice(i,1);continue}
  if(!godMode&&!P.dead){const _sdx=P.x-s.x,_sdy=(P.y-12)-s.y;if(_sdx*_sdx+_sdy*_sdy<676){if(tryPlayerDismember({t:4})){Sp.splice(i,1)}else{{const _dmg=10*DIFF[diff].dmg*(P.arm?.75:1);P.hp-=_dmg;dmgNum(P.x,P.y-12,_dmg,P)}P.hu=.2;hurtFx(s.x,s.y);sHurt();blood(P.x,P.y-12,0,0,6);if(Math.random()<.6)playerDroplets();Sp.splice(i,1)}}}}
 /* Bolas naranjas del JEFE: grandes, con estela de fuego; dañan al jugador
    (20, más que el ácido) y también a otros zombis (40) si les pegan. */
 for(let i=Bo.length-1;i>=0;i--){const o=Bo[i];o.l-=dt;o.x+=o.vx*dt;o.y+=o.vy*dt;
  if(Math.random()<.3*fxQ)Pa.push({x:o.x,y:o.y,vx:rr(-10,10),vy:rr(-30,-5),l:.25,c:'#e8742c',s:3,k:'f'});
  if(o.l<=0||sol(o.x,o.y)){if(o.l>0&&typeof damageWall==='function')damageWall(Math.floor(o.x/T),Math.floor(o.y/T),34,'fuego');burstOrange(o);Bo.splice(i,1);continue}
  if(!godMode&&!P.dead){const _odx=P.x-o.x,_ody=(P.y-12)-o.y;if(_odx*_odx+_ody*_ody<676){{const _dmg=20*DIFF[diff].dmg*(P.arm?.75:1);P.hp-=_dmg;dmgNum(P.x,P.y-12,_dmg,P)}P.hu=.2;hurtFx(o.x,o.y);sHurt();blood(P.x,P.y-12,0,0,6);if(Math.random()<.6)playerDroplets();burstOrange(o);Bo.splice(i,1);continue}}
  for(let j=Z.length-1;j>=0;j--){const zz=Z[j];if(!zz.dead&&zz.t!==5){const _zdx=zz.x-o.x,_zdy=(zz.y-12)-o.y,_zr=ZT[zz.t].r+10;if(_zdx*_zdx+_zdy*_zdy<_zr*_zr){zz.hp-=40;zz.f=.15;zz.lastW=1;sGrowlHurt(zz.t);dmgNum(zz.x,zz.y-12,40,zz);blood(zz.x,zz.y-12,o.vx,o.vy,6);if(zz.hp<=0){zz.dead=1;zz.exploded=1;zz.kb={vx:o.vx*.2,vy:o.vy*.2}}burstOrange(o);Bo.splice(i,1);break}}}}
 for(const pk of Pk){if(pk.msgCd>0)pk.msgCd-=dt} /* el botin en el suelo ya no se recoge al pisarlo: solo con E (tryPickupGround) */
 {let pn=0;const _dF=Math.pow(.94,dt*60),_dS=Math.pow(.96,dt*60),_dO=Math.pow(.93,dt*60);for(let i=0;i<Pa.length;i++){const p=Pa[i];p.l-=dt;if(p.k==='f'){p.vy-=200*dt;p.vx*=_dF;p.vy*=_dF;p.s=Math.max(1,p.s-8*dt)}else if(p.k==='s'){p.vy-=60*dt;p.vx*=_dS;p.vy*=_dS;p.s+=12*dt}else if(p.k==='g'){p.vy+=300*dt;p.vx*=_dO;p.vy*=Math.pow(.98,dt*60)} /* 'g': chispas/microgotas con gravedad, por tiempo real */else{p.vx*=_dO;p.vy*=_dO} /* frenado elevado a dt*60: a 144 FPS frena igual que a 60, por tiempo real y no por frame */p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.l<=0){if(p.k==='f'||p.k==='s'||p.k==='d'||p.k==='l'||p.k==='g'){} /* las chispas no dejan calcomanía en el suelo */else if(p.s===2&&p.c!=='#d9b13b')R2(sc,Math.round(p.x),Math.round(p.y),2,2,p.c);else if(p.s===4)R2(sc,Math.round(p.x),Math.round(p.y),4,4,p.c)}else Pa[pn++]=p;if(p.l<=0)_paFree.push(p)}Pa.length=pn}
 reap();if(P.dead){/* ya en secuencia de muerte */}else if(P.hp<=0){startNormalDeath()}else if(!calmMode&&!inCave&&gameMode!=='supervivencia'&&waveSpawned>=waveTotal&&!Z.length)waveClear()}