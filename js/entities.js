/* entities.js — Entidades, récords y objetos del mundo.
   Scripts clásicos con globales compartidas: cargar en el orden de index.html. */
let Limbs=[];
let corpses=[]; /* cadáveres completos en el suelo (2026-12-11): no se guardan en partida, solo sesión; tope 60 */
function spawnLimb(x,y,kind,col,skin,info){
  if(Limbs.length>40)Limbs.shift();
  const a=rr(0,6.28),sp=rr(120,260);
  Limbs.push({x,y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-80,rot:rr(0,6.28),vr:rr(-9,9),kind,col,skin,zt:info?info.t:undefined,variante:info?info.variante:undefined,t:0,landed:false});
}
function updateLimbs(dt){for(const L of Limbs){if(L.landed)continue;L.t+=dt;L.x+=L.vx*dt;L.y+=L.vy*dt;L.rot+=L.vr*dt;L.vx*=.92;L.vy*=.92;if(L.t>.7){L.landed=true;L.vx=0;L.vy=0;stamp(L.x,L.y,6,'#6e0c18')}}}
/* Probabilidad de desmembrar a un zombi: base + arma (escopeta/rifle más,
   puño menos) + tipo (normales fácil, tanque/jefe difícil). En una partida
   normal se ve en roughly 1 de cada 2-3 muertes. */
function dismemberChance(z,w){
  /* w: índice de arma (WP) o id cuerpo a cuerpo. Pistola, subfusil,
     ametralladora, revólver y bengalas NO mutilan; escopeta, rifle,
     fusil de caza y recortada sí; machete y katana sí; lanzacohetes sí. */
  if(w===0||w===2||w===7||w===5||w===8)return 0; /* pistola, subfusil, ametralladora, revólver, bengalas */
  if(w==='bate'||w==='cuchilloCaza'||w==='cuchilloPiedra')return 0;
  let c=0.14; /* antes 0.28: se veían más mutilaciones que cadáveres */
  if(w===1)c+=0.10;else if(w===3)c+=0.12;else if(w===6)c+=0.10;else if(w===9)c+=0.10;else if(w===11)c+=0.20;else if(w===12)c+=0.05;
  else if(w==='machete')c+=0.12;else if(w==='katana')c+=0.10;else if(w==='hachaCombate')c+=0.06;else if(w===4)c-=0.03;else if(w==='hachaPiedra')c-=0.03;
  if(z.t===0||z.t===1)c+=0.03;else if(z.t===4)c+=0.02;else if(z.t===3)c-=0.04;else if(z.t===5)c-=0.06;
  return Math.max(0,Math.min(0.45,c));
}
function dismemberPart(z){
  const avail=[];
  if(!z.dm.arm)avail.push(['arm',0.45]);
  if(!z.dm.leg)avail.push(['leg',0.35]);
  if(!z.dm.head)avail.push(['head',0.20]);
  if(!avail.length)return null;
  let tot=0;avail.forEach(a=>tot+=a[1]);
  let r=Math.random()*tot;
  for(const a of avail){r-=a[1];if(r<=0)return a[0]}
  return avail[0][0];
}
function losePart(z,part){
  if(!z.dm)z.dm={arm:0,leg:0,head:0};
  z.dm[part]=1;z.burnT=0;z.burnPhase=0; /* mutilado: la llama se apaga */
  const skin=['#9cbc64','#c9b79a','#7f9a6a','#8fa87a','#b8d86a','#8fa87a','#d86a2a'][z.t]||'#9cbc64',col=skin; /* el dibujo toma ropa y variante del aspecto vivo */
  spawnLimb(z.x,z.y-12,part,col,skin,{t:z.t,variante:z.variante||1});
  blood(z.x,z.y-12,0,0,20,1);
  if(part==='head'){z.hp=0;z.dead=1;z.kb={vx:0,vy:0}}
  else if(part==='leg'){z.sp*=0.85}
}
/* Intenta desmembrar a un zombi. lethal=true al morir (probabilidad
   completa), false al recibir un golpe no letal (probabilidad x0.5). */
function tryDismemberZombie(z,w,lethal){
  if(!z.dm)z.dm={arm:0,leg:0,head:0};
  if(z.dm.arm&&z.dm.leg&&z.dm.head)return false;
  const p=dismemberChance(z,w)*(lethal?1:0.5);
  if(Math.random()>=p)return false;
  const part=dismemberPart(z);
  if(!part)return false;
  losePart(z,part);
  return true;
}
/* ---------- SECUENCIA DE MUERTE ---------- */
/* Muerte por otras razones: el jugador queda acostado, a veces con un charco
   de sangre, la pantalla se vuelve gris poco a poco y a los 5 s sale el aviso. */
function startNormalDeath(){if(typeof armasDeathDrop==='function')armasDeathDrop();
  /* Al morir apago mi interfaz desde el primer instante y dejo solo
     el mundo con mi aviso de muerte cuando aparece. */
  document.body.classList.add('player-dead');if(typeof hideGameTooltips==='function')hideGameTooltips();
  P.hp=0;P.dying=true;P.dead=true;P.dismembered=false;deathT=0;deathDelay=5;
  if(Math.random()<0.5)stamp(P.x,P.y,rr(16,24),'#6e0c18');
  blood(P.x,P.y-12,0,0,20,1);
  sScream();st='dying';$('hotbar').hidden=true;
}
/* Muerte por desmembramiento: la extremidad sale volando con sangre y un
   grito; el jugador muere a los 3 s para permitir toda la animación. */
function startDismemberDeath(part){if(typeof armasDeathDrop==='function')armasDeathDrop();
  /* Mi muerte por desmembramiento usa la misma limpieza de interfaz. */
  document.body.classList.add('player-dead');if(typeof hideGameTooltips==='function')hideGameTooltips();
  P.dying=true;P.dead=true;P.dismembered=true;deathT=0;deathDelay=3;
  const o=myChar;
  spawnLimb(P.x,P.y-12,part,part==='arm'?o.shirt:o.pants,o.skin);
  blood(P.x,P.y-12,0,0,30,1);stamp(P.x,P.y,18,'#6e0c18');
  sScream();st='dying';$('hotbar').hidden=true;
}
/* Intento de desmembramiento del jugador por un zombi grande o de rango:
   tanque 12%, jefe 15%, escupidor (ácido) 6%. Solo fuera de GOD MODE. */
function tryPlayerDismember(z){
  if(godMode||P.dead||P.dying)return false;
  let p=0;
  if(z.t===3)p=0.12;else if(z.t===5)p=0.15;else if(z.t===4)p=0.06;else return false;
  if(Math.random()>=p)return false;
  startDismemberDeath(Math.random()<0.5?'arm':'leg');
  return true;
}
/* El mundo sigue cuando el jugador muere: los zombis deambulan alrededor del
   cadáver, las balas en vuelo siguen, el clima y las partículas continúan.
   A los deathDelay segundos sale el aviso de muerte. */
function updDead(dt){
  deathT+=dt;
  gameMin=(gameMin+dt)%1440;climateTick();rainFadeTick(dt);if(typeof updateRainShelter==='function')updateRainShelter(dt)
  if(!inCave&&(weather==='rain'||rainFade>0)){const _rc=rainCatP(),_rf=rainFadeE();wxAcc+=dt*_rc.rate*_rf;while(wxAcc>=1&&Wx.length<_rc.cap*_rf){wxAcc--;const w=(typeof _wxFree!=='undefined'&&_wxFree.pop())||{};w.x=camX+rr(0,VW);w.y=camY+rr(-10,VH+10);w.vx=_rc.vx;w.vy=rr(_rc.vy0,_rc.vy1);w.k='r';Wx.push(w)}if(wxAcc>4)wxAcc=4;if(typeof thunderTick==='function')thunderTick(dt)}
  /* el destello decae solo en flashTick (update.js) */
  if(weather==='snow'){wxAcc+=dt*150;while(wxAcc>=1&&Wx.length<200){wxAcc--;Wx.push({x:camX+rr(0,VW),y:camY+rr(-10,VH+10),vx:rr(-15,15),vy:rr(30,60),k:'s'})}}
  for(let i=Wx.length-1;i>=0;i--){const w=Wx[i];w.x+=w.vx*dt;w.y+=w.vy*dt;if(w.y>camY+VH+10){if(w.k==='r')Pa.push({x:w.x,y:camY+VH+8,vx:0,vy:0,l:.22,c:'rgba(190,214,222,.35)',s:1,k:'p'});Wx.splice(i,1)}}
  for(const z of Z){
    if(z.dead)continue;
    let dx=P.x-z.x,dy=P.y-z.y,d=Math.hypot(dx,dy)||1,vx=dx/d,vy=dy/d;
    for(const o of Z)if(o!==z&&!o.dead){const ox=z.x-o.x;if(ox>14||ox<-14)continue;const oy=z.y-o.y;if(oy>14||oy<-14)continue;const od2=ox*ox+oy*oy;if(od2>0&&od2<196){const od=Math.sqrt(od2);vx+=ox/od*.6;vy+=oy/od*.6}}
    if(d<30){const a=rr(0,6.28);vx=Math.cos(a)*0.5;vy=Math.sin(a)*0.5}
    const sp=z.sp*DIFF[diff].sp*dt*0.6;
    if(!mv(z,vx*sp,0)&&!mv(z,0,vy*sp))mv(z,-vy*sp*z.side,vx*sp*z.side);
    z.dir=d4(dx,dy);z.faceA=Math.atan2(dy,dx);z.ph+=dt*6;z.f-=dt;z.at-=dt;
    if(z.kx||z.ky){mv(z,z.kx*dt,0);mv(z,0,z.ky*dt);z.kx*=.85;z.ky*=.85}
    z.g-=dt;if(z.g<=0){z.g=z.t<=2?rr(10,20):rr(7,14);if(d<250)sGrowlProx(z.t)}
  }
  for(let i=Bu.length-1;i>=0;i--){const b=Bu[i];let dead=false;b.l-=dt;
    for(let k=0;k<4&&!dead;k++){b.x+=b.vx*dt/4;b.y+=b.vy*dt/4;
     if(sol(b.x,b.y)){dead=true;if(b.boom&&typeof rocketBlast==='function')rocketBlast(b.x,b.y);else{const tx=Math.floor(b.x/T),ty=Math.floor(b.y/T),tt=(M[ty]&&M[ty][tx]!==undefined)?M[ty][tx]:2;
      if(tt===9||tt===4||tt===10||tt===18)hitTileDmg(tx,ty,tt===4?99:2)}}
     else for(let j=Z.length-1;j>=0;j--){const z=Z[j];if(!z.dead&&b.hit.indexOf(z)<0&&Math.hypot(z.x-b.x,z.y-12-b.y)<ZT[z.t].r){if(b.boom&&typeof rocketBlast==='function'){rocketBlast(z.x,z.y-12);dead=true;break}z.hp-=b.dmg;z.f=.1;z.lastW=b.w;sGrowlHurt(z.t);dmgNum(z.x,z.y-12,b.dmg,z);blood(z.x,z.y-12,b.vx,b.vy,9);b.hit.push(z);if(b.ignite)igniteZombie(z,5);if(z.hp<=0){z.dead=1;z.kb=b}if(b.pierce>0)b.pierce--;else dead=true;break}}}
    if(dead||b.l<=0)Bu.splice(i,1)}
  for(let i=Sp.length-1;i>=0;i--){const s2=Sp[i];s2.l-=dt;s2.x+=s2.vx*dt;s2.y+=s2.vy*dt;if(s2.l<=0||sol(s2.x,s2.y))Sp.splice(i,1)}
  const _dF=Math.pow(.94,dt*60),_dS=Math.pow(.96,dt*60),_dO=Math.pow(.93,dt*60);for(let i=Pa.length-1;i>=0;i--){const p=Pa[i];p.l-=dt;if(p.k==='f'){p.vy-=200*dt;p.vx*=_dF;p.vy*=_dF;p.s=Math.max(1,p.s-8*dt)}else if(p.k==='s'){p.vy-=60*dt;p.vx*=_dS;p.vy*=_dS;p.s+=12*dt}else if(p.k==='g'){p.vy+=300*dt;p.vx*=_dO;p.vy*=Math.pow(.98,dt*60)} /* 'g': chispas/microgotas con gravedad, por tiempo real */else{p.vx*=_dO;p.vy*=_dO} /* frenado por tiempo real, igual a 60 que a 144 FPS */p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.l<=0){if(p.k==='f'||p.k==='s'||p.k==='d'||p.k==='l'||p.k==='g'){} /* las chispas no dejan calcomanía en el suelo */else if(p.s===2&&p.c!=='#d9b13b')R2(sc,Math.round(p.x),Math.round(p.y),2,2,p.c);else if(p.s===4)R2(sc,Math.round(p.x),Math.round(p.y),4,4,p.c);Pa.splice(i,1)}}
  for(let i=Dm.length-1;i>=0;i--){const d=Dm[i];d.l-=dt;d.y-=18*dt;if(d.l<=0)Dm.splice(i,1)}updateLimbs(dt);reap();
  if(st==='dying'&&deathT>=deathDelay){st='dead';updateRec();if(gameMode==='supervivencia'){$('dres2').textContent='¡HAS SOBREVIVIDO '+survDay+(survDay===1?' DÍA!':' DÍAS!');$('deadText').hidden=false}else{const dr=$('dres');dr.textContent='Abatidos: '+kills;dr.classList.remove('surv');$('recDead').hidden=false;$('dead').hidden=false}}
}
/* ---------- RÉCORDS ---------- */
function loadRec(){try{if(typeof localStorage!=='undefined'){const s=localStorage.getItem('ultima_oleada_records');if(s){const o=JSON.parse(s);if(o){rec.bestWave=o.bestWave|0;rec.bestKills=o.bestKills|0;rec.bestMoney=o.bestMoney|0}}}}catch(e){}}
function saveRec(){try{if(typeof localStorage!=='undefined')localStorage.setItem('ultima_oleada_records',JSON.stringify(rec))}catch(e){}}
function renderRec(){const t=rec.bestWave>0?('RÉCORD · Oleada '+rec.bestWave+' · '+rec.bestKills+' abatidos · $'+rec.bestMoney):'Sin récords todavía — ¡sobrevive!';const a=$('recMenu'),b=$('recDead');if(a)a.textContent=t;if(b)b.textContent=t}
function updateRec(){rec.bestWave=Math.max(rec.bestWave,wave);rec.bestKills=Math.max(rec.bestKills,kills);rec.bestMoney=Math.max(rec.bestMoney,money);saveRec();renderRec()}
/* Al morir, los números de daño del zombi desaparecen al instante (no
   esperan los 0,8 s que tardan en apagarse flotando): si no, se quedan
   sobre el cadáver. Cada número guarda el zombi al que pertenece
   (dmgNum recibe el zombi), así que al morir se borran TODOS los suyos,
   aunque ya hayan flotado lejos o el zombi se haya movido: el radio de
   24 px de la v22d no alcanzaba, porque los números de los golpes
   anteriores ya estaban fuera (eso dejaba el "3434" sobre el cadáver).
   Los de otros zombis no se tocan. */
function kill(z,b){for(let i=Dm.length-1;i>=0;i--){const d=Dm[i];if(d.z===z||Math.hypot(d.x-z.x,d.y-(z.y-12))<24)Dm.splice(i,1)}blood(z.x,z.y-10,b.vx,b.vy,26,1);if(typeof addBloodStainAt==='function')addBloodStainAt(z);stamp(z.x,z.y,rr(14,22),'#6e0c18');stamp(z.x,z.y,8,'#3e0610');
 if(!z.dm)z.dm={arm:0,leg:0,head:0};
 tryDismemberZombie(z,z.lastW||0,true);
 /* Cadáver completo en el suelo (2026-12-11): antes solo quedaba una
    manchita de 18x7 px y por eso se veían más mutilaciones que cuerpos.
    El cadáver entero va a corpses[] y lo dibuja el render; no hay
    cadáver si explotó (barril/granada/dinamita/cohete/hinchado/jefe).
    Si murió ardiendo queda quemado (negro). */
 if(!z.exploded&&z.t!==6){corpses.push({x:z.x,y:z.y,t:z.t,variante:z.variante||1,dm:{arm:z.dm.arm,leg:z.dm.leg,head:z.dm.head},rot:rr(-.35,.35),burned:z.burnT>0?1:0});if(corpses.length>60)corpses.shift()}
 sDie();kills++;
 if(gameMode!=='supervivencia'){streak++;streakT=3;money+=ZT[z.t].m+Math.floor(streak/5);if(typeof sMoney==='function')sMoney(); /* dinero y racha por abatir: solo oleadas; en supervivencia nada (2026-12-13), el botín con dinero no se toca */
 if(streak%10===0)toast('¡RACHA x'+streak+'!')}
 $('klT').textContent='Abatidos: '+kills;
 if(Math.random()<.12)dropPickup(z.x,z.y)}