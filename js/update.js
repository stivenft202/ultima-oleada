/* update.js — Actualización del juego por frame.
   Scripts clásicos con globales compartidas: cargar en el orden de index.html. */
/* Fase 4: reacción al daño — empujón corto y tambaleo. */
function hurtFx(fx,fy){if(!P||P.dead)return;P.hurtT=.35;const d=Math.hypot(P.x-fx,P.y-fy)||1;P.hurtX=(P.x-fx)/d;P.hurtY=(P.y-fy)/d;mv(P,P.hurtX*12,P.hurtY*12);for(let i=0;i<3;i++)Pa.push({x:P.x+rr(-6,6),y:P.y-14+rr(-4,4),vx:P.hurtX*40+rr(-20,20),vy:rr(-30,-6),l:.2,c:'#ffffff',s:2})}
const _wxFree=[];
/* Refugio de lluvia: una base cerrada por completo con muros (90) o puerta
   cerrada (92) no recibe lluvia adentro, haya baldosas o no. Se calcula por
   inundación desde los bordes de la vista: el aire exterior entra por todo
   lo que no sea muro/puerta cerrada; las baldosas visibles que el aire no
   alcanza están encerradas y quedan sin lluvia. */
let rainShelter=new Set(),rainShelterT=0;
function rainBarrier(tx,ty){const t=M[ty]&&M[ty][tx];return t===90||t===92}
function updateRainShelter(dt){if(inCave||weather!=='rain'){if(rainShelter.size)rainShelter.clear();return}rainShelterT-=dt;if(rainShelterT>0)return;rainShelterT=.2;const x0=Math.max(0,Math.floor(camX/T)-2),x1=Math.min(MW-1,Math.ceil((camX+VW)/T)+2),y0=Math.max(0,Math.floor(camY/T)-2),y1=Math.min(MH-1,Math.ceil((camY+VH)/T)+2);const outside=new Set(),q=[];const push=(x,y)=>{const k=x+','+y;if(x<x0||x>x1||y<y0||y>y1||outside.has(k)||rainBarrier(x,y))return;outside.add(k);q.push([x,y])};for(let x=x0;x<=x1;x++){push(x,y0);push(x,y1)}for(let y=y0;y<=y1;y++){push(x0,y);push(x1,y)}for(let qi=0;qi<q.length;qi++){const [x,y]=q[qi];push(x+1,y);push(x-1,y);push(x,y+1);push(x,y-1)}rainShelter.clear();for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const k=x+','+y;if(!rainBarrier(x,y)&&!outside.has(k))rainShelter.add(k)}}
function rainShelteredAt(x,y){return rainShelter.has(Math.floor(x/T)+','+Math.floor(y/T))}
/* Truenos con realismo: el rayo se ve al instante y el trueno llega
   después, según la distancia (más lejos = más tarde y más suave). A veces
   se oye un trueno lejano sin rayo visible, como en una tormenta real. */
let thunderDelayT=0,thunderVol=1;
function thunderTick(dt){if(thunderDelayT>0){thunderDelayT-=dt;if(thunderDelayT<=0)sThunder(thunderVol)}thunderT-=dt;if(thunderT>0)return;thunderT=rr(6,20);if(Math.random()<.25){thunderDelayT=rr(1.2,3.2);thunderVol=.3+Math.random()*.2;return}const dist=Math.random();flash=.95-dist*.35;bolt=makeBolt();thunderDelayT=.2+dist*2.3;thunderVol=1-dist*.5}
function upd(dt){
 const ox=P.x,oy=P.y;
 let ix=(K.r-K.l)+PD.x,iy=(K.d-K.u)+PD.y;if(caveFading){ix=0;iy=0}const m=Math.hypot(ix,iy);if(m>1){ix/=m;iy/=m}
 const moving=m>.1,run=(K.sh||PD.run)&&moving&&(godMode||P.st>0);P.sd-=dt;if(run){if(!godMode)P.st=Math.max(0,P.st-(P.boots?14:20)*dt);P.sd=.6}else if(P.sd<=0)P.st=Math.min(100,P.st+22*dt);
 if(gameMode==='supervivencia'){P.hunger=Math.max(1,Math.min(100,P.hunger===undefined?100:P.hunger));if(!calmMode){P.hungerClock=(P.hungerClock||0)+dt/5;while(P.hungerClock>=30){P.hungerClock-=30;P.hunger=Math.max(1,P.hunger-1)}}if(run&&!P.wasRun){if((P.runBursts||0)>=10){P.hunger=Math.max(1,P.hunger-5);P.runBursts=1}else P.runBursts=(P.runBursts||0)+1}P.wasRun=run}
 if(!calmMode){const gmP=gameMin;gameMin=(gameMin+dt/5)%1440;if(gameMode==='supervivencia'&&gameMin<gmP){survDay++;toast('DÍA '+survDay)}}if(!inCave){wxT-=dt;if(wxT<=0){pickWeather();wxT=wxInterval()}}
 updateRainShelter(dt);if(!inCave&&weather==='rain'){wxAcc+=dt*480;while(wxAcc>=1&&Wx.length<300){wxAcc--;{const w=_wxFree.pop()||{};w.x=camX+rr(0,VW);w.y=camY+rr(-10,VH+10);w.vx=-30;w.vy=rr(420,620);w.k='r';Wx.push(w)}}thunderTick(dt)
  /* Fase 6: salpicaduras visibles en el suelo, con tope de partículas. */
  if(Math.random()<.6*fxQ&&Pa.length<350*fxQ){const sx2=camX+rr(0,VW),sy2=camY+rr(0,VH);if(!rainShelteredAt(sx2,sy2))Pa.push(paNew(sx2,sy2,0,0,.22,'#9ac8f0',1,'p'))}}
 if(flash>0)flash=Math.max(0,flash-dt*2.5);
 if(!inCave&&weather==='snow'){wxAcc+=dt*150;while(wxAcc>=1&&Wx.length<200){wxAcc--;{const w=_wxFree.pop()||{};w.x=camX+rr(0,VW);w.y=camY+rr(-10,VH+10);w.vx=rr(-15,15);w.vy=rr(30,60);w.k='s';Wx.push(w)}}}
 {if(inCave)Wx.length=0;let wn=0;for(let i=0;i<Wx.length;i++){const w=Wx[i];w.x+=w.vx*dt+(w.k==='s'?Math.sin(Date.now()/700+w.y*.05)*8*dt:0);w.y+=w.vy*dt;if(w.k==='r'&&rainShelteredAt(w.x,w.y+6)){_wxFree.push(w)}else if(w.y>camY+VH+10){if(w.k==='r'&&Pa.length<350*fxQ&&!rainShelteredAt(w.x,camY+VH-4))Pa.push(paNew(w.x,camY+VH-4-rr(0,30),0,0,.22,'#9ac8f0',1,'p'));_wxFree.push(w)}else Wx[wn++]=w}Wx.length=wn}
 for(let i=FxL.length-1;i>=0;i--){FxL[i].l-=dt;if(FxL[i].l<=0)FxL.splice(i,1)}
 if(repairAnim){}else{const sp=godMode&&superSpeed>0?SUPER_SPEEDS[superSpeed]:(run?(P.boots?198:180):105);if(godMode&&superSpeed>0){mvSteps(P,ix*sp*dt,0);mvSteps(P,0,iy*sp*dt)}else{mv(P,ix*sp*dt,0);mv(P,0,iy*sp*dt)}}
 let pvx=0,pvy=0;if(dt>0){pvx=(P.x-ox)/dt;pvy=(P.y-oy)/dt;const ps=Math.hypot(pvx,pvy);const maxSp=godMode&&superSpeed>0?SUPER_SPEEDS[superSpeed]:(P.boots?198:180);if(ps>maxSp){pvx=pvx/ps*maxSp;pvy=pvy/ps*maxSp}}
 {const ptx=Math.floor(P.x/T),pty=Math.floor(P.y/T),pt=(M[pty]&&M[pty][ptx]!==undefined)?M[pty][ptx]:-1;
  if(pt===88){M[pty][ptx]=82;paintTile(ptx,pty);if(!P.keys)P.keys={};P.keys.llave_cobre=1;sPickup();itemFeed('key',1)}}
 P.runF=run?1:0;P.mvx=ix;P.mvy=iy;if(P.rec>0)P.rec=Math.max(0,P.rec-dt*6);if(P.hurtT>0)P.hurtT=Math.max(0,P.hurtT-dt);if(P.useT>0)P.useT=Math.max(0,P.useT-dt);
 if(moving){P.ph+=dt*(run?14:9);const sn=Math.floor(P.ph/Math.PI);if(sn!==P.ls){P.ls=sn;if(typeof playStepSound==='function')playStepSound(run);else nz(.04,.07,run?1200:700);
  /* Fase 4: polvo al pisar, color según el suelo. */
  if(Pa.length<350*fxQ){const dtx=Math.floor(P.x/T),dty=Math.floor(P.y/T),dbm=(BM[dty]&&BM[dty][dtx]!==undefined)?BM[dty][dtx]:-1;const dc=dbm===0?'#d9c08a':dbm===3?'#5a7a3a':dbm===4?'#6a7a4a':dbm===5?'#e0c080':dbm===6?'#5a6a4a':'#a8906a';for(let i=0;i<(run?3:2);i++)Pa.push(paNew(P.x+rr(-4,4),P.y+rr(-2,2),rr(-14,14)-ix*20,rr(-16,-4),rr(.25,.45),dc,2,'d'))}}}
 if(streakT>0){streakT-=dt;if(streakT<=0)streak=0}
 for(let i=Dm.length-1;i>=0;i--){const d=Dm[i];d.l-=dt;d.y-=18*dt;if(d.l<=0)Dm.splice(i,1)}
 updateSignPos();treeTick(dt);
 const px=P.x-camX,py=P.y-12-camY;
 if(dev==='kb')aim=Math.atan2(my-py,mx-px);else if(Math.hypot(PD.rx,PD.ry)>.3)aim=Math.atan2(PD.ry,PD.rx);else if(moving&&!PD.rx&&!PD.ry&&dev==='pad')aim=Math.atan2(iy,ix);
 P.dir=d4(Math.cos(aim),Math.sin(aim));P.cd-=dt;P.fl-=dt;P.hu-=dt;if(P.rl>0){P.rl-=dt;if(P.rl<=0){P.rl=0;const w=WP[P.wi];if(godMode)P.ammo=effMag(P.wi);else{const take=Math.min(effMag(P.wi)-P.ammo,P.res[P.wi]);P.ammo+=take;P.res[P.wi]-=take}}}
 if((md&&dev==='kb')||PD.fire)shoot();
 if(!calmMode&&!inCave&&gameMode!=='supervivencia'){spawnT-=dt;hordeFpsTick(dt);const iv=Math.max(.55,1.5-wave*.07);
 if(spawnT<=0){spawnT=iv;enqueueHordeGroup()}
 drainHordeQueue();}else if(!calmMode&&!inCave&&gameMode==='supervivencia')survSpawnTick(dt);
 buildTick();
 for(const z of Z){let dx=P.x-z.x,dy=P.y-z.y,d=Math.hypot(dx,dy)||1,vx=dx/d,vy=dy/d;
  for(let oi=0;oi<Z.length;oi++){const o=Z[oi];if(o===z)continue;const ox=z.x-o.x;if(ox>14||ox<-14)continue;const oy=z.y-o.y;if(oy>14||oy<-14)continue;const od2=ox*ox+oy*oy;if(od2>0&&od2<196){const od=Math.sqrt(od2);vx+=ox/od*.6;vy+=oy/od*.6}}
  z.lc-=dt;if(z.t===1&&d<130&&d>25&&z.lc<=0){z.lg=.4;z.lc=2.2;sScr()}z.lg-=dt;if(z.slow>0)z.slow-=dt;
  if(gameMode==='supervivencia'&&!inCave&&d>22){const px0=z.x,py0=z.y;const aheadX=z.x+vx*20,aheadY=z.y+vy*20;if(sol(aheadX,aheadY)){const s1x=z.x-vy*20,s1y=z.y+vx*20,s2x=z.x+vy*20,s2y=z.y-vx*20;const d1=sol(s1x,s1y)?1e9:Math.hypot(P.x-s1x,P.y-s1y),d2=sol(s2x,s2y)?1e9:Math.hypot(P.x-s2x,P.y-s2y);if(d1<1e9||d2<1e9){const pvx=d1<=d2?-vy:vy,pvy=d1<=d2?vx:-vx;vx+=pvx*1.3;vy+=pvy*1.3;const vl=Math.hypot(vx,vy)||1;vx/=vl;vy/=vl}}
   z._px0=px0;z._py0=py0}
  const s=z.sp*DIFF[diff].sp*dt*(z.lg>0?1.9:1)*(z.slow>0?.5:1),a=mv(z,vx*s,0),b=mv(z,0,vy*s);if(!a&&!b){if(!mv(z,-vy*s,vx*s)&&!mv(z,vy*s,-vx*s)&&!mv(z,-s,0)&&!mv(z,s,0)&&!mv(z,0,-s))mv(z,0,s)}else if(!a&&Math.abs(vy)<.5){if(!mv(z,0,s)&&!mv(z,0,-s))mv(z,-s,0)}
  if(gameMode==='supervivencia'&&!inCave){if(z.bestD===undefined||d<z.bestD-4){z.bestD=d;z.noProgT=0}else z.noProgT=(z.noProgT||0)+dt;
   if(z.noProgT>2.5&&d>24){const ztx=Math.floor(z.x/T),zty=Math.floor(z.y/T);let wt=null;for(let wy=zty-1;wy<=zty+1&&!wt;wy++)for(let wx=ztx-1;wx<=ztx+1;wx++)if(M[wy]&&(M[wy][wx]===90||M[wy][wx]===92)){wt=[wx,wy];break}
    if(wt){z.atkT=(z.atkT||0)-dt;if(z.atkT<=0){z.atkT=.8;const k=wt[0]+','+wt[1];const hard=wallHardness(wt[0],wt[1]);if(hard<50){const zp=[1,1.1,1.3,1.8,1,2.2,1.4][z.t]||1;wallHp[k]=(wallHp[k]===undefined?WALL_HP:wallHp[k])-Math.max(1,Math.round((ZT[z.t].dmg||8)*zp*(10/hard)*rr(.7,1.3)))}playAU('hitWood');blood(wt[0]*T+16,wt[1]*T+16,0,0,3);if(wallHp[k]<=0){M[wt[1]][wt[0]]=91;delete wallHp[k];delete wallRot[k];delete wallMax[k];playAU(Math.random()<.5?'breakWood1':'breakWood2');paintTile(wt[0],wt[1]);paintTile(wt[0]-1,wt[1]);paintTile(wt[0]+1,wt[1]);paintTile(wt[0],wt[1]-1);paintTile(wt[0],wt[1]+1);z.noProgT=0;z.bestD=undefined}}}else if(z.noProgT>6){z.noProgT=0;z.bestD=d}}}
  if(z.t===4){z.sc=(z.sc||0)-dt;if(z.sc<=0&&d>=90&&d<=260){z.sc=2.2;const bsp=320,dx0=P.x-z.x,dy0=(P.y-12)-z.y,aC=pvx*pvx+pvy*pvy-bsp*bsp,bC=2*(dx0*pvx+dy0*pvy),cC=dx0*dx0+dy0*dy0;let tx=P.x,ty=P.y-12;const disc=bC*bC-4*aC*cC;if(aC<0&&disc>=0){const tH=(-bC-Math.sqrt(disc))/(2*aC);if(tH>0&&isFinite(tH)){tx=P.x+pvx*tH;ty=(P.y-12)+pvy*tH}}const sa=Math.atan2(ty-(z.y-12),tx-z.x);Sp.push({x:z.x,y:z.y-12,vx:Math.cos(sa)*bsp,vy:Math.sin(sa)*bsp,l:2});sSpit()}}
  if(z.t===5){z.sc=(z.sc||0)-dt;if(z.sc<=0){z.sc=rr(3,6);bossVolley(z)}}
  if(z.t===6&&!z.dead&&d<24){explodeZombie(z);continue}
  const ta=Math.atan2(dy,dx);if(z.faceA===undefined)z.faceA=ta;let da=ta-z.faceA;while(da>Math.PI)da-=2*Math.PI;while(da<-Math.PI)da+=2*Math.PI;z.faceA+=Math.max(-14*dt,Math.min(14*dt,da));z.dir=d4(Math.cos(z.faceA),Math.sin(z.faceA));z.ph+=dt*z.sp*.14*(z.lg>0?1.6:1);z.f-=dt;z.at-=dt;if(z.kx||z.ky){mv(z,z.kx*dt,0);mv(z,0,z.ky*dt);z.kx*=.85;z.ky*=.85}
  if(d<15&&z.at<=0&&!P.dead){if(z.t===2)z.dead=1;else if(ZT[z.t].dmg>0){z.at=z.t?.6:.9;if(!godMode&&tryPlayerDismember(z)){/* desmembrado: muere en 3 s */}else{if(!godMode)P.hp-=ZT[z.t].dmg*DIFF[diff].dmg*(P.arm?.75:1);P.hu=.2;hurtFx(z.x,z.y);shake=5;sHurt();blood(P.x,P.y-12,0,0,6);if(Math.random()<.6)playerDroplets();const kbx=z.x-P.x,kby=z.y-P.y,kbl=Math.hypot(kbx,kby)||1;mv(z,kbx/kbl*30,kby/kbl*30);z.slow=.8}}else z.at=.6}
  z.g-=dt;if(z.g<=0){z.g=z.t<=2?rr(10,20):rr(7,14);if(d<250)sGrowlProx()}}
 for(let i=Bu.length-1;i>=0;i--){const b=Bu[i];let dead=false;b.l-=dt;
  for(let k=0;k<4&&!dead;k++){b.x+=b.vx*dt/4;b.y+=b.vy*dt/4;
   if(sol(b.x,b.y)){dead=true;const tx=Math.floor(b.x/T),ty=Math.floor(b.y/T),tt=(M[ty]&&M[ty][tx]!==undefined)?M[ty][tx]:2;
    if(tt===9||tt===4||tt===10||tt===17||tt===18)hitTileDmg(tx,ty,2);else Pa.push({x:b.x,y:b.y,vx:rr(-30,30),vy:rr(-30,30),l:.15,c:'#d9b13b',s:2})}
   else for(let j=Z.length-1;j>=0;j--){const z=Z[j];if(!z.dead&&b.hit.indexOf(z)<0){const bdx=z.x-b.x,bdy=z.y-12-b.y,br=ZT[z.t].r;if(bdx*bdx+bdy*bdy<br*br){z.hp-=b.dmg;z.f=.1;z.lastW=b.w;sGrowlHurt();dmgNum(z.x,z.y-12,b.dmg,z);const kb=z.t===2?.04:.1;z.kx=b.vx*kb;z.ky=b.vy*kb;blood(z.x,z.y-12,b.vx,b.vy,9);sHit();b.hit.push(z);if(z.hp<=0){z.dead=1;z.kb=b}else tryDismemberZombie(z,b.w,false);if(b.pierce>0)b.pierce--;else dead=true;break}}}}
  if(dead||b.l<=0)Bu.splice(i,1)}
 for(let i=Sp.length-1;i>=0;i--){const s=Sp[i];s.l-=dt;
  /* La bolita persigue ligeramente al jugador: si cambia de dirección tras
     el disparo, corrige el rumbo (gira hasta 2.2 rad/s hacia él). */
  if(!P.dead){const ta=Math.atan2((P.y-12)-s.y,P.x-s.x),ca=Math.atan2(s.vy,s.vx);let da=ta-ca;while(da>Math.PI)da-=2*Math.PI;while(da<-Math.PI)da+=2*Math.PI;const tr=Math.max(-1.2*dt,Math.min(1.2*dt,da)),sp2=Math.hypot(s.vx,s.vy),na=ca+tr;s.vx=Math.cos(na)*sp2;s.vy=Math.sin(na)*sp2}
  s.x+=s.vx*dt;s.y+=s.vy*dt;
  if(s.l<=0||sol(s.x,s.y)){blood(s.x,s.y,0,0,3);Sp.splice(i,1);continue}
  if(!godMode&&!P.dead&&Math.hypot(P.x-s.x,P.y-12-s.y)<26){if(tryPlayerDismember({t:4})){Sp.splice(i,1)}else{P.hp-=10*DIFF[diff].dmg*(P.arm?.75:1);P.hu=.2;hurtFx(s.x,s.y);sHurt();blood(P.x,P.y-12,0,0,6);if(Math.random()<.6)playerDroplets();Sp.splice(i,1)}}}
 /* Bolas naranjas del JEFE: grandes, con estela de fuego; dañan al jugador
    (20, más que el ácido) y también a otros zombis (40) si les pegan. */
 for(let i=Bo.length-1;i>=0;i--){const o=Bo[i];o.l-=dt;o.x+=o.vx*dt;o.y+=o.vy*dt;
  if(Math.random()<.3*fxQ)Pa.push({x:o.x,y:o.y,vx:rr(-10,10),vy:rr(-30,-5),l:.25,c:'#e8742c',s:3,k:'f'});
  if(o.l<=0||sol(o.x,o.y)){burstOrange(o);Bo.splice(i,1);continue}
  if(!godMode&&!P.dead&&Math.hypot(P.x-o.x,P.y-12-o.y)<26){P.hp-=20*DIFF[diff].dmg*(P.arm?.75:1);P.hu=.2;hurtFx(o.x,o.y);sHurt();blood(P.x,P.y-12,0,0,6);if(Math.random()<.6)playerDroplets();burstOrange(o);Bo.splice(i,1);continue}
  for(let j=Z.length-1;j>=0;j--){const zz=Z[j];if(!zz.dead&&zz.t!==5&&Math.hypot(zz.x-o.x,zz.y-12-o.y)<ZT[zz.t].r+10){zz.hp-=40;zz.f=.15;zz.lastW=1;sGrowlHurt();dmgNum(zz.x,zz.y-12,40,zz);blood(zz.x,zz.y-12,o.vx,o.vy,6);if(zz.hp<=0){zz.dead=1;zz.kb={vx:o.vx*.2,vy:o.vy*.2}}burstOrange(o);Bo.splice(i,1);break}}}
 for(let i=Pk.length-1;i>=0;i--){const pk=Pk[i];if(pk.msgCd>0)pk.msgCd-=dt;if(Math.hypot(P.x-pk.x,P.y-pk.y)<18){
  /* El botiquín nunca se usa al instante: siempre va al inventario,
     también con la salud llena o en modo DIOS. Si no cabe, queda en el
     suelo y sale el cartel estándar. */
  if(pk.kind==='hp'){if(!hbAdd('med')){if(!(pk.msgCd>0)){pk.msgCd=2;showSign('INVENTARIO LLENO, DEBES DESCARTAR ALGO',P.x,P.y-44)}continue}P.useT=.3;P.useKind='pick';sPickup();itemFeed('med',1)}
  else if(pk.kind==='med2'){if(!hbAdd('med2')){if(!(pk.msgCd>0)){pk.msgCd=2;showSign('INVENTARIO LLENO, DEBES DESCARTAR ALGO',P.x,P.y-44)}continue}P.useT=.3;P.useKind='pick';sPickup();itemFeed('med2',1)}
  else if(pk.kind==='arm'){if(invHas('arm')){if(!(pk.msgCd>0)){pk.msgCd=2;toast('Ya tienes armadura')}continue}if(!hbAdd('arm')){if(!(pk.msgCd>0)){pk.msgCd=2;showSign('INVENTARIO LLENO, DEBES DESCARTAR ALGO',P.x,P.y-44)}continue}P.useT=.3;P.useKind='pick';sPickup();itemFeed('arm',1)}
  else if(pk.kind==='lamp'){if(invHas('lamp')){if(!(pk.msgCd>0)){pk.msgCd=2;toast('Ya tienes linterna')}continue}if(!hbAdd('lamp')){if(!(pk.msgCd>0)){pk.msgCd=2;showSign('INVENTARIO LLENO, DEBES DESCARTAR ALGO',P.x,P.y-44)}continue}P.useT=.3;P.useKind='pick';sPickup();itemFeed('lamp',1)}
  else if(pk.kind==='boots'){if(invHas('boots')){if(!(pk.msgCd>0)){pk.msgCd=2;toast('Ya tienes botas de explorador')}continue}if(!hbAdd('boots')){if(!(pk.msgCd>0)){pk.msgCd=2;showSign('INVENTARIO LLENO, DEBES DESCARTAR ALGO',P.x,P.y-44)}continue}P.useT=.3;P.useKind='pick';sPickup();itemFeed('boots',1)}
  else if(pk.kind==='coffee'){if(!hbAdd('coffee')){if(!(pk.msgCd>0)){pk.msgCd=2;showSign('INVENTARIO LLENO, DEBES DESCARTAR ALGO',P.x,P.y-44)}continue}P.useT=.3;P.useKind='pick';sPickup();itemFeed('coffee',1)}
  else if(pk.kind==='res'){if(!invCanAdd(pk.id)){if(!(pk.msgCd>0)){pk.msgCd=2;showSign('INVENTARIO LLENO, DEBES DESCARTAR ALGO',P.x,P.y-44)}continue}invAdd(pk.id,pk.n||1);P.useT=.3;P.useKind='pick';sPickup();itemFeed(pk.id,pk.n||1)}
  else if(pk.kind==='ammo'){const aw=upgWi();P.res[aw]+=effMag(aw);P.useT=.3;P.useKind='pick';sPickup();itemFeed('ammo',effMag(aw))}
  else{money+=15;P.useT=.3;P.useKind='pick';sPickup();itemFeed('money',15)}
  Pk.splice(i,1)}}
 {let pn=0;for(let i=0;i<Pa.length;i++){const p=Pa[i];p.l-=dt;if(p.k==='f'){p.vy-=200*dt;p.vx*=.94;p.vy*=.94;p.s=Math.max(1,p.s-8*dt)}else if(p.k==='s'){p.vy-=60*dt;p.vx*=.96;p.vy*=.96;p.s+=12*dt}else{p.vx*=.93;p.vy*=.93}p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.l<=0){if(p.k==='f'||p.k==='s'||p.k==='d'||p.k==='l'){}else if(p.s===2&&p.c!=='#d9b13b')R2(sc,Math.round(p.x),Math.round(p.y),2,2,p.c);else if(p.s===4)R2(sc,Math.round(p.x),Math.round(p.y),4,4,p.c)}else Pa[pn++]=p;if(p.l<=0)_paFree.push(p)}Pa.length=pn}
 reap();if(P.dead){/* ya en secuencia de muerte */}else if(P.hp<=0){startNormalDeath()}else if(!calmMode&&!inCave&&gameMode!=='supervivencia'&&waveSpawned>=waveTotal&&!Z.length)waveClear()}