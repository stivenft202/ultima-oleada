/* renderer.js — Render: chunks, tiles, objetos, luz, clima y personajes.
   Scripts clásicos con globales compartidas: cargar en el orden de index.html. */
/* ---------- DIBUJO ---------- */
const R=(x,y,w,h,c)=>{X.fillStyle=c;X.fillRect(Math.round(x),Math.round(y),w,h)};
function Ln(x0,y0,x1,y1,c,t){x0=Math.round(x0);y0=Math.round(y0);x1=Math.round(x1);y1=Math.round(y1);const dx=Math.abs(x1-x0),dy=-Math.abs(y1-y0),sx=x0<x1?1:-1,sy=y0<y1?1:-1;let e=dx+dy;for(;;){R(x0,y0,t,t,c);if(x0===x1&&y0===y1)break;const e2=2*e;if(e2>=dy){e+=dy;x0+=sx}if(e2<=dx){e+=dx;y0+=sy}}}
function drawHair(c,cx,gy,s,o,d){const KS=0.75;const R2=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(cx+x*s*KS),Math.round(gy+y*s*KS),Math.max(1,Math.round(w*s*KS)),Math.max(1,Math.round(h*s*KS)))};const hs=o.hairStyle||0,hair=o.hair,hairL=shade(hair,.35),hairD=shade(hair,-.4),zm=o.zm?1:0;
 if(zm){/* pelo escaso de zombi: mechones sueltos y calvas */
  R2(-6.2,-38.4,12.4,1.7,hairD);R2(-5.4,-38.6,2,2.6,hairD);R2(-0.8,-38.8,1.7,2.4,hairD);R2(3.4,-38.5,2,2.8,hairD);R2(-6.4,-36.8,1.4,2.6,hairD);R2(4.8,-35.4,1.4,2,hairD);return}
 if(hs===3){/* GORRA: cúpula con luz, botón, visera según la dirección y pelo por debajo */
  R2(-6.5,-38.6,13,4.8,hairD);R2(-6.5,-38.6,13,3.6,hair);R2(-6.5,-38.6,7,1.6,hairL);R2(-0.6,-39.2,1.4,1.2,hairL);
  if(d===2)R2(-6.5,-34.8,13,1.8,hairD);else if(d===1)R2(2,-35.4,7,1.8,hairD);else if(d===3)R2(-9,-35.4,7,1.8,hairD);
  R2(-6.5,-34.6,1.8,3.4,o.hairUnder||'#3a2a1c');R2(4.7,-34.6,1.8,3.4,o.hairUnder||'#3a2a1c');return}
 if(d===0){/* de espaldas: pelo cubriendo toda la cabeza */
  if(hs===1){R2(-6.5,-38.6,13,10,hair);R2(-6.5,-38.6,13,2,hairL);R2(-6.5,-30,2,4,hairD);R2(4.5,-30,2,4,hairD)}
  else if(hs===2){R2(-6.5,-38.6,13,8,hair);R2(-4,-41,2,3,hair);R2(-1,-42,2,4,hair);R2(2,-41,2,3,hair);R2(-6.5,-38.6,13,1.6,hairL)}
  else{R2(-6.5,-38.6,13,8.6,hair);R2(-6.5,-38.6,13,2,hairL);R2(-6.5,-32,2,3,hairD);R2(4.5,-32,2,3,hairD)}return}
 /* de frente o de lado: base, luz y mechones */
 R2(-6.5,-38.6,13,4.6,hairD);R2(-6.5,-38.6,13,3.4,hair);R2(-6.5,-38.6,7.5,1.6,hairL);
 if(hs===1){R2(-6.5,-35.2,1.9,9,hair);R2(4.6,-35.2,1.9,9,hair);R2(-6.5,-35.2,1.9,2,hairL);R2(4.6,-35.2,1.9,2,hairL);R2(-4.5,-38.2,1.1,2.6,hairD);R2(3.4,-38.2,1.1,2.6,hairD)}
 else if(hs===2){R2(-4,-41,2,3.4,hair);R2(-1,-42.2,2,4.4,hair);R2(2,-41,2,3.4,hair);R2(-1,-42.2,2,1.2,hairL);R2(-6.5,-35.2,1.7,3,hair);R2(4.8,-35.2,1.7,3,hair)}
 else{R2(-4.5,-38.2,1.1,2.6,hairD);R2(-0.5,-38.4,1.1,2.8,hairD);R2(3.4,-38.2,1.1,2.6,hairD);R2(-6.5,-35.2,1.7,3.6,hair);R2(4.8,-35.2,1.7,3.6,hair);R2(-5.5,-34.6,2.4,1.2,hair);R2(-1.2,-34.6,2.8,0.9,hair);R2(2.9,-34.6,2.4,1.4,hair)}}
function drawPersonFigure(c,cx,gy,s,e,o){const KS=0.75,lo=Math.round(Math.sin(e.ph)*2),d=e.dir,hit=o.hit,zm=o.zm?1:0;
 const R2=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(cx+x*s*KS),Math.round(gy+y*s*KS),Math.max(1,Math.round(w*s*KS)),Math.max(1,Math.round(h*s*KS)))};
 const Ln2=(x0,y0,x1,y1,col,t)=>{x0=Math.round(cx+x0*s*KS);y0=Math.round(gy+y0*s*KS);x1=Math.round(cx+x1*s*KS);y1=Math.round(gy+y1*s*KS);const dx=Math.abs(x1-x0),dy=-Math.abs(y1-y0),sx=x0<x1?1:-1,sy=y0<y1?1:-1;let er=dx+dy;for(;;){c.fillStyle=col;c.fillRect(x0,y0,Math.max(1,Math.round(t*s*KS)),Math.max(1,Math.round(t*s*KS)));if(x0===x1&&y0===y1)break;const e2=2*er;if(e2>=dy){er+=dy;x0+=sx}if(e2<=dx){er+=dx;y0+=sy}}};
 const skin=o.skin,skinL=shade(skin,.28),skinD=shade(skin,-.28);
 const shirt=hit?'#e85a5a':o.shirt,shirtL=shade(o.shirt,.32),shirtD=shade(o.shirt,-.32),shirtO=shade(o.shirt,-.58);
 const pants=o.pants,pantsL=shade(o.pants,.32),pantsD=shade(o.pants,-.32);
 const boot='#241b12',bootL='#57432c',stain='#5c2b20',hairD=shade(o.hair,-.4);
 const pl=o.pl?1:0,rec=pl?(o.rec||0):0;
 const sw=Math.sin(e.ph),liftAmp=zm?(e.t===1?4.4:3.4):(pl&&o.run?5:3.4),liftL=Math.max(0,sw)*liftAmp,liftR=Math.max(0,-sw)*liftAmp,bob=-Math.abs(sw)*(zm?0.9:(pl&&o.run?1.3:0.9)),hipY=-14+bob;const stride=zm?sw*1.8:0;
 /* Fase 4: inclinación del tronco al moverse (más al correr) y empuje
    hacia atrás al disparar. */
 const hurtK=pl?(o.hurt||0):0,useK=(pl&&o.use>=0)?Math.sin(o.use*Math.PI):0;
 const lx=pl?((o.mvx||0)*(o.run?1.8:1)-Math.cos(o.a||0)*rec*0.9+(o.hurtX||0)*hurtK*2.2+Math.sin(hurtK*22)*hurtK*0.7):0;
 /* Fase 4: quieto respira; al usar algo se agacha un poco. */
 const bob2=bob+((pl&&o.idle)?Math.sin((o.t||0)*2)*0.45:0)+useK*1.6;
 const B=(x,y,w,h,col)=>R2(x+lx,y+bob2,w,h,col);
 softSh(c,cx,gy,s*KS);
 /* Piernas: caminan con elevación y balanceo; la de zombi arrastra y una va rota */
 function leg(x,top,bottom,flip){const len=bottom-top;R2(x-0.8,top,6.8,len,pantsD);R2(x,top,5.2,Math.max(1,len-2.6),pants);R2(x+(flip?3.6:0.4),top+0.8,1.2,Math.max(1,len-6),pantsL);R2(x-0.8,bottom-3.6,7,3.6,boot);R2(x-0.8,bottom-3.6,7,1,bootL);R2(x+0.4,bottom-1.1,2.2,0.7,'#0f0b07')}
 function legZmL(x,top,bottom){const len=bottom-top;R2(x-0.8,top,6.8,len,pantsD);R2(x,top,5.2,Math.max(1,len-2.6),pants);R2(x+0.4,top+0.8,1.2,Math.max(1,len-6),pantsL);R2(x-0.8,bottom-3.2,7,3.2,'#1d1a20');R2(x-0.8,bottom-3.2,7,0.9,'#3a3542')}
 function legZmR(x,top,bottom){const len=bottom-top;R2(x-0.8,top,6.8,Math.max(1,len-5.5),pantsD);R2(x,top,5,Math.max(1,len-8),pants);R2(x+0.8,bottom-5.5,1.4,1.2,pants);R2(x+3.4,bottom-5.5,1.4,1.6,pants);R2(x+0.2,bottom-5.2,4.6,3,skinD);R2(x,bottom-2.4,5.2,2.4,skin);R2(x+0.4,bottom-0.9,0.9,0.9,skinD);R2(x+2.1,bottom-0.9,0.9,0.9,skinD);R2(x+3.8,bottom-0.9,0.9,0.9,skinD)}
 if(e.dm&&e.dm.leg){if(zm)legZmL(-6.4,hipY,-liftL);else leg(-6.4,hipY,-liftL,false);R2(1,-8,3,3,pants)}
 else if(zm){legZmL(-6.4+stride,hipY,-liftL);legZmR(1.2-stride,hipY,-liftR)}
 else{leg(-6.4,hipY,-liftL,false);leg(1.2,hipY,-liftR,true)}
 /* Brazo izquierdo: cuelga y se balancea (o va hacia adelante con el puño / zombi) */
 const asw=sw*(zm?1.5:(pl&&o.run?1.7:0.9));const pump=(pl&&!o.idle)?sw*(o.run?3.2:2.2):0,raise=(pl&&!o.idle)?(o.run?3.4:2.2):0;
 if(o.prev){B(-10.1,-25+asw,3.6,5.4,shirtD);B(-9.9,-20+asw,3.2,5,skin);B(-9.9,-20+asw,1.1,5,skinL);B(6.4,-25-asw,3.6,5.4,shirtD);B(6.6,-20-asw,3.2,5,skin);B(6.6,-20-asw,1.1,5,skinL)}
 else if(!o.gun){const ax=d===1?5:d===3?-5:0,ay=d===2?5:d===0?-5:0;
  if(zm){/* zombi: brazos estirados hacia el frente, manos grandes con dedos */
   R2(-10.9+ax*0.4,-26.5+ay*0.4,4.2,5,shirtD);R2(6.7+ax*0.4,-26.5+ay*0.4,4.2,5,shirtD);
   R2(-10.6+ax,-22+ay,3.6,3.4,skin);R2(7+ax,-22+ay,3.6,3.4,skin);
   R2(-11.4+ax,-16.6+ay,6.4,4.2,skin);R2(-11.4+ax,-16.6+ay,6.4,1.2,skinL);R2(-11.4+ax,-12.9+ay,1.4,2.7,skin);R2(-8.9+ax,-12.9+ay,1.4,3.2,skin);R2(-6.4+ax,-12.9+ay,1.4,2.7,skin);
   R2(5.4+ax,-16.6+ay,6.4,4.2,skin);R2(5.4+ax,-16.6+ay,6.4,1.2,skinL);R2(5.4+ax,-12.9+ay,1.4,2.7,skin);R2(7.9+ax,-12.9+ay,1.4,3.2,skin);R2(10.4+ax,-12.9+ay,1.4,2.7,skin)}
  else if(pl&&!o.idle&&!(o.use>=0)){/* brazos bombeando al caminar/correr */
   R2(-10.4,-25-raise+pump,3.6,5,shirtD);R2(-10.2,-20.5-raise+pump,3.2,4.6,skin);R2(-10.2,-20.5-raise+pump,1.1,4.6,skinL);
   if(!e.dm||!e.dm.arm){R2(6.8,-25-raise-pump,3.6,5,shirtD);R2(7,-20.5-raise-pump,3.2,4.6,skin);R2(7,-20.5-raise-pump,1.1,4.6,skinL)}}
  else{/* puñetazo del jugador: puños hacia adelante */
   R2(-8+ax,-17+ay,3,8,skin);R2(-8+ax,-17+ay,1.2,8,skinL);R2(-8+ax,-17+ay,3,1.2,skinD);
   if(!e.dm||!e.dm.arm){R2(5+ax,-17+ay,3,8,skin);R2(5+ax,-17+ay,1.2,8,skinL);R2(5+ax,-17+ay,3,1.2,skinD)}}}
 else if(!e.dm||!e.dm.arm){B(-10.1,-25-raise+pump,3.6,5.4,shirtD);B(-10.1,-25-raise+pump,3.6,1.2,shirtO);B(-9.9,-20-raise+pump,3.2,5,skin);B(-9.9,-20-raise+pump,1.1,5,skinL);B(-9.9,-15.6-raise+pump,3.2,2.4,skin);B(-9.9,-13.8-raise+pump,3.2,0.6,skinD)}
 /* Torso con luz, sombra y contorno; cinturón y bolsillo (jugador) o rotos (zombi) */
 B(-7.8,-26.8,15.6,13.6,shirtO);B(-7,-26,14,12.8,shirt);B(-7,-26,5,12.8,shirtL);B(3.4,-26,3.6,12.8,shirtD);B(-7,-14.6,14,1.4,shirtD);
 if(zm){B(-4.6,-19,2.8,3.6,stain);B(-4,-16.2,1.4,1.6,stain);B(1.6,-21.5,3.2,2.4,skin);B(2.4,-19.6,1.8,1.5,skin);B(-2.2,-24.8,4.4,1.8,shirtD)}
 else{B(-2.8,-26,5.6,2.2,shirtD);B(2.2,-22.4,3.6,3.2,shirtD);B(2.2,-22.4,3.6,1,shirtO);B(-0.45,-23,0.9,0.9,shirtO);B(-0.45,-20.4,0.9,0.9,shirtO);B(-0.45,-17.8,0.9,0.9,shirtO);B(-7,-15.8,14,2.4,'#2a2018');B(-1.3,-15.5,2.6,1.8,'#d9b13b');B(-0.5,-15.2,1,1.2,'#8a6a1f')}
 /* Coraza visible sobre el torso si la lleva equipada. */
 if(pl&&o.armor){B(-7.6,-26.8,15.2,11.4,'#1e3a24');B(-6.8,-26,13.6,10,'#2a5a34');B(-6.8,-26,4.6,10,'#3f7a4a');B(3,-26,3.8,10,'#1e4426');B(-6.8,-17.4,13.6,1.2,'#14281a');B(-8.6,-26.4,2.4,4,'#2a5a34');B(6.2,-26.4,2.4,4,'#2a5a34')}
 /* Brazo derecho con el arma detallada (gira con el apuntado) o puño */
 if(o.gun){const rlp=pl?(o.rlp===undefined?-1:o.rlp):-1,dip=rlp>=0?Math.sin(rlp*Math.PI):0;
  /* Fase 4: al recargar el arma baja; la escopeta bombea. Al disparar,
     el arma retrocede y el hombro se encoge según el arma. */
  const a=o.a+dip*0.85+((pl&&o.idle)?Math.sin((o.t||0)*1.7)*0.035:0)+(o.useKind==='swap'?useK*0.7:0),spump=(rlp>=0&&o.wi===1)?Math.sin(rlp*Math.PI*4)*1.3:0;
  const shx=6.4+lx,shy=-24.8+bob2+rec*0.9,hx=shx+Math.cos(a)*(6-rec*2.4+spump)+pump*0.3,hy=shy+Math.sin(a)*(6-rec*2.4)+dip*2.2-raise*0.5-pump*0.7;
  Ln2(shx,shy,hx,hy,shirt,3);Ln2(shx,shy-0.6,hx,hy-0.6,shirtL,1);
  if(rlp>=0){/* mano de apoyo trabajando en el arma */
   const mx2=hx+Math.cos(a)*5,my2=hy+Math.sin(a)*5+1.6+Math.sin(rlp*Math.PI*2)*1.1;
   Ln2(-6.4+lx,-24.8+bob2,mx2,my2,shirt,3);R2(mx2-1.6,my2-1.6,3.2,3.2,skin)}
  c.save();c.translate(Math.round(cx+hx*s*KS),Math.round(gy+hy*s*KS));c.rotate(a);
  const G=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x*s*KS),Math.round(y*s*KS),Math.max(1,Math.round(w*s*KS)),Math.max(1,Math.round(h*s*KS)))};
  G(-1.8,-1.8,3.6,3.6,skin);G(-1.8,-1.8,3.6,1,skinL);G(-1.8,1.2,3.6,0.7,skinD);
  G(1,-1.4,9,2.4,'#1b1b1f');G(1,-1.4,9,0.8,'#55555f');G(10,-1,4,1.6,'#33333c');G(13.6,-0.9,1.2,1.8,'#101014');G(0,1,2.4,3,'#1b1b1f');G(3,1,1.2,1,'#0f0f12');
  c.restore()}
 /* Linterna negra en la mano que la lleva (la libre si hay arma). */
 if(pl&&o.lampHand!==undefined&&o.lampHand>=0){const side=o.gun?(o.gunHand===0?1:0):o.lampHand;const fx=(side===0?-11.5:8.5)+lx,fy=-16.5+bob2;c.save();c.translate(Math.round(cx+fx*s*KS),Math.round(gy+fy*s*KS));c.rotate(o.a||0);const F=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x*s*KS),Math.round(y*s*KS),Math.max(1,Math.round(w*s*KS)),Math.max(1,Math.round(h*s*KS)))};F(-1.6,-1.6,3.2,3.2,skin);F(1,-1.3,6.5,2.6,'#141418');F(1,-1.3,6.5,.8,'#3a3a42');F(7.5,-1.7,2,3.4,'#1b1b1f');F(9.2,-1.1,.9,2.2,'#ffd166');c.restore()}
 /* Cuello y cabeza con luz, sombra y contorno */
 if(!e.dm||!e.dm.head){
  const hx2=zm?Math.cos(e.faceA||0)*1.7:0,hy2=zm?Math.sin(e.faceA||0)*0.9:0;const H=(x,y,w,h,col)=>B(x+hx2,y+hy2,w,h,col);
  H(-2,-28.8,4,3.2,skinD);
  H(-6.8,-32.4,1.6,3.2,skin);H(5.2,-32.4,1.6,3.2,skinD);
  H(-6.3,-36.9,12.6,10.6,shade(skin,-.45));H(-5.5,-36.2,11,9.9,skin);H(-5.5,-36.2,4.2,9.9,skinL);H(2.9,-36.2,2.6,9.9,skinD);H(-5.5,-27.6,11,1.3,skinD);
  if(zm){/* cara de zombi: manchas, ojos hundidos y boca abierta */
   H(-5,-30.5,2.6,2.2,shade(skin,-.2));H(2.8,-34.6,2.2,1.8,shade(skin,-.2));H(-1.5,-27.4,3,1.1,skinD);
   if(d===2){H(-4.6,-32.6,3.2,2.6,'#3d4a34');H(0.9,-32.6,3.2,2.6,'#3d4a34');H(-3.9,-32.1,1.9,1.6,'#e6e0bc');H(1.6,-32.1,1.9,1.6,'#e6e0bc');H(-3.2,-31.7,0.9,1,'#141210');H(2.3,-31.7,0.9,1,'#141210')}
   else if(d!==0){H(d===1?0.9:-4.6,-32.6,3.2,2.6,'#3d4a34');H(d===1?1.6:-3.9,-32.1,1.9,1.6,'#e6e0bc');H(d===1?2.3:-3.2,-31.7,0.9,1,'#141210')}
   if(d!==0){H(-1.9,-29.2,3.4,2.4,'#241210');H(-1.5,-29.2,1,0.9,'#e8e4d0');H(0.3,-29.2,1,0.9,'#e8e4d0')}}
  else if(d===2){B(-3.9,-31.6,2.6,2,'#f4ede2');B(1.5,-31.6,2.6,2,'#f4ede2');B(-2.6,-31.3,1.2,1.6,'#17110b');B(2.8,-31.3,1.2,1.6,'#17110b');B(-4.1,-33.2,3,1,hairD);B(1.3,-33.2,3,1,hairD);B(0.1,-29.9,1,1.8,skinD);B(-1.3,-28.7,2.8,0.9,'#8a5a38')}
  else if(d!==0){B(d===1?1.5:-3.9,-31.6,2.6,2,'#f4ede2');B(d===1?2.8:-2.6,-31.3,1.2,1.6,'#17110b');B(d===1?1.3:-4.1,-33.2,3,1,hairD);B(0.1,-29.9,1,1.8,skinD)}
  /* Fase 4: parpadeo del jugador quieto y botiquín en la mano al usarlo. */
  if(pl&&o.idle&&((o.t||0)%3.4)<0.13){B(-4.1,-31.9,3,1.1,skinD);B(1.3,-31.9,3,1.1,skinD)}
  if(pl&&o.useKind==='med'&&useK>0){B(6.6,-21,5,4.4,'#f0f0f0');B(8.4,-20.2,1.4,2.8,'#1e7a1e');B(7.7,-19.5,2.8,1.4,'#1e7a1e')}
  drawHair(c,cx,gy,s,o,d)}}
function person(e,sx,sy,o){drawPersonFigure(X,sx,sy,1,e,o)}
/* El jugador muerto, acostado (tumbado de lado, sin moverse). */
function drawCorpse(sx,sy){const o=CHARS[charIdx];
 const skL=shade(o.skin,.25),skD=shade(o.skin,-.3),shL=shade(o.shirt,.25),shD=shade(o.shirt,-.35),paL=shade(o.pants,.25);
 R(sx-14,sy-2,28,5,'rgba(0,0,0,.35)');
 R(sx-14,sy-6,16,7,o.pants);R(sx-14,sy-6,16,2,paL);R(sx-12,sy-6,4,4,'#1a1a22');
 R(sx+2,sy-6,14,8,o.shirt);R(sx+2,sy-6,14,2,shL);R(sx+2,sy-1,14,1,shD);R(sx+6,sy-4,4,3,shD);
 R(sx+16,sy-7,8,8,o.skin);R(sx+16,sy-7,8,2,skL);R(sx+16,sy-7,8,3,o.hair);
 R(sx+20,sy-4,2,1,'#111');R(sx+17,sy-2,3,1,skD)}
/* Una extremidad desmembrada (vuela girando y queda en el suelo). */
function drawLimb(L,cx,cy){const x=L.x-cx,y=w2sY(L.y,cy);X.save();X.translate(x,y);X.rotate(L.rot);
 if(L.kind==='head'){X.fillStyle=shade(L.skin,-.4);X.fillRect(-6,-6,12,12);X.fillStyle=L.skin;X.fillRect(-5,-5,10,10);X.fillStyle=shade(L.skin,.25);X.fillRect(-5,-5,4,10);X.fillStyle='#111';X.fillRect(-3,-1,3,3);X.fillRect(2,-1,3,3);X.fillStyle='#3a0a0a';X.fillRect(-2,3,4,1)}
 else if(L.kind==='arm'){X.fillStyle=shade(L.col,-.4);X.fillRect(-3,-9,8,14);X.fillStyle=L.col;X.fillRect(-2,-9,6,13);X.fillStyle=shade(L.col,.25);X.fillRect(-2,-9,2,13);X.fillStyle=L.skin;X.fillRect(-3,5,8,7);X.fillStyle=shade(L.skin,.25);X.fillRect(-3,5,3,7);X.fillStyle=shade(L.skin,-.3);X.fillRect(-3,10,8,2)}
 else{X.fillStyle=shade(L.col,-.4);X.fillRect(-4,-10,9,17);X.fillStyle=L.col;X.fillRect(-3,-10,7,16);X.fillStyle=shade(L.col,.25);X.fillRect(-3,-10,2,16);X.fillStyle='#1a1a22';X.fillRect(-4,7,9,4);X.fillStyle='#3a3542';X.fillRect(-4,7,9,1)}
 X.restore()}
function runner(e,sx,sy){const lo=Math.round(Math.sin(e.ph*2.4)*3),d=e.dir,hit=e.f>0,ln=d===1?2:d===3?-2:0,sk='#c9b79a',skL=shade(sk,.2),skD=shade(sk,-.3);
 const sh='#8a2e2e',shL=shade(sh,.3),shD=shade(sh,-.35);
 R(sx-7,sy-2,14,3,'rgba(0,0,0,.30)');R(sx-9,sy-3,18,4,'rgba(0,0,0,.12)');
 if(e.dm&&e.dm.leg){R(sx-4,sy-9,3,3,'#3a2a2a');R(sx+1,sy-9+(lo>0?-2:0),3,9,'#3a2a2a')}else{R(sx-4,sy-9+(lo<0?-2:0),3,9,'#3a2a2a');R(sx+1,sy-9+(lo>0?-2:0),3,9,'#3a2a2a')}
 R(sx-4,sy-9+(lo<0?-1:0),3,2,shade('#3a2a2a',.25));R(sx+1,sy-9+(lo>0?-1:0),3,2,shade('#3a2a2a',.25));
 R(sx-4+ln,sy-18,8,10,hit?'#ff7a7a':sh);R(sx-4+ln,sy-18,2,10,shL);R(sx+2+ln,sy-18,2,10,shD);R(sx-4+ln,sy-11,8,3,'#4a1a1a');R(sx-4+ln,sy-18,8,1,shL);
 if(!e.dm||!e.dm.head){R(sx-3+ln*2,sy-25,7,7,sk);R(sx-3+ln*2,sy-25,2,7,skL);R(sx+2+ln*2,sy-25,2,7,skD);
  if(d===0)R(sx-3+ln*2,sy-25,7,5,'#4a3a30');else if(d===2){R(sx-2,sy-22,2,2,'#ff2a2a');R(sx+1,sy-22,2,2,'#ff2a2a');R(sx-1,sy-19,3,1,'#5a0a0a')}else R(sx+(d===1?2:-3)+ln*2,sy-22,2,2,'#ff2a2a')}
 const ax=d===1?9:d===3?-9:0,ay=d===2?7:d===0?-7:0;R(sx-7+ax,sy-17+ay,3,9,sk);R(sx-7+ax,sy-17+ay,1,9,skL);if(!e.dm||!e.dm.arm){R(sx+4+ax,sy-17+ay,3,9,sk);R(sx+4+ax,sy-17+ay,1,9,skL)}}
function bloater(e,sx,sy){const hit=e.f>0,near=Math.hypot(P.x-e.x,P.y-e.y)<48,bl=near&&Math.floor(e.ph*3)%2,r=9+Math.round(Math.sin(e.ph*1.3));
 const bel=hit?'#fff0c0':bl?'#e8742c':'#8f8a34',belL=shade(bel,.25),belD=shade(bel,-.3);
 R(sx-12,sy-3,24,5,'rgba(0,0,0,.30)');R(sx-14,sy-4,28,6,'rgba(0,0,0,.12)');
 if(e.dm&&e.dm.leg){R(sx-6,sy-7,4,3,'#4a4a30');R(sx+2,sy-7,4,7,'#4a4a30')}else{R(sx-6,sy-7,4,7,'#4a4a30');R(sx+2,sy-7,4,7,'#4a4a30')}
 disc(X,sx,sy-15,r,belD);disc(X,sx,sy-16,r-1,bel);disc(X,sx-3,sy-18,r-5,'#b7b04a');disc(X,sx-4,sy-20,3,'#d8d06a');
 R(sx+3,sy-14,3,3,'#e8742c');R(sx-6,sy-11,2,2,'#e8742c');R(sx+1,sy-19,2,2,'#5a1a0a');
 R(sx-5,sy-20,2,2,'#6a6a22');R(sx+6,sy-12,2,2,'#6a6a22');
 if(!e.dm||!e.dm.head){R(sx-3,sy-30,7,6,'#7f9a6a');R(sx-3,sy-30,2,6,shade('#7f9a6a',.25));if(e.dir!==0){R(sx-2,sy-28,1,2,'#111');R(sx+1,sy-28,1,2,'#111')}}
 R(sx-r-3,sy-17,4,7,'#7f9a6a');R(sx-r-3,sy-17,1,7,shade('#7f9a6a',.25));if(!e.dm||!e.dm.arm){R(sx+r,sy-17,4,7,'#7f9a6a');R(sx+r,sy-17,1,7,shade('#7f9a6a',.25))}}
function tank(e,sx,sy){const hit=e.f>0;
 const bl='#3a5a7a',blL=shade(bl,.3),blD=shade(bl,-.35),pl='#6a8aaa',plL=shade(pl,.25);
 R(sx-13,sy-3,26,5,'rgba(0,0,0,.30)');R(sx-15,sy-4,30,6,'rgba(0,0,0,.12)');
 if(e.dm&&e.dm.leg){R(sx-9,sy-10,5,4,'#1a2a3a');R(sx+4,sy-10,5,10,'#1a2a3a')}else{R(sx-9,sy-10,5,10,'#1a2a3a');R(sx+4,sy-10,5,10,'#1a2a3a')}
 R(sx-9,sy-10,2,10,shade('#1a2a3a',.3));R(sx+4,sy-10,2,10,shade('#1a2a3a',.3));
 R(sx-11,sy-26,22,16,hit?'#ff7a7a':bl);R(sx-11,sy-26,22,4,'#1a2a4a');R(sx-11,sy-26,3,16,blL);R(sx+8,sy-26,3,16,blD);
 R(sx-7,sy-20,14,8,pl);R(sx-7,sy-20,14,2,plL);R(sx-7,sy-20,2,8,plL);R(sx-2,sy-18,4,4,'#1a2a4a');
 if(!e.dm||!e.dm.head){R(sx-6,sy-34,12,9,'#8fa87a');R(sx-6,sy-34,12,3,'#2a3a4a');R(sx-6,sy-34,3,9,shade('#8fa87a',.25));R(sx-4,sy-31,2,2,'#ff2a2a');R(sx+2,sy-31,2,2,'#ff2a2a');R(sx-2,sy-28,4,1,'#3a0a0a')}
 R(sx-13,sy-24,4,10,'#8fa87a');R(sx-13,sy-24,1,10,shade('#8fa87a',.25));if(!e.dm||!e.dm.arm){R(sx+9,sy-24,4,10,'#8fa87a');R(sx+9,sy-24,1,10,shade('#8fa87a',.25))}}

function explosive(e,sx,sy){const hit=e.f>0,pulse=0.5+0.5*Math.sin(e.ph*6);
 const bel=hit?'#fff0c0':'#e8742c',belL=shade(bel,.3),belD=shade(bel,-.3);
 R(sx-12,sy-3,24,5,'rgba(0,0,0,.30)');R(sx-14,sy-4,28,6,'rgba(0,0,0,.12)');
 if(e.dm&&e.dm.leg){R(sx-6,sy-7,4,3,'#7a2a0a');R(sx+2,sy-7,4,7,'#7a2a0a')}else{R(sx-6,sy-7,4,7,'#7a2a0a');R(sx+2,sy-7,4,7,'#7a2a0a')}
 disc(X,sx,sy-15,10,belD);disc(X,sx,sy-16,9,bel);disc(X,sx-3,sy-18,5,pulse>0.6?'#ffd166':'#c0283a');disc(X,sx-4,sy-20,2,'#fff3b0');
 R(sx+3,sy-14,3,3,'#3a0a0a');R(sx-6,sy-11,2,2,'#3a0a0a');R(sx+1,sy-19,2,2,'#3a0a0a');
 R(sx-7,sy-17,1,5,belL);R(sx+5,sy-19,1,4,'#3a0a0a');
 if(!e.dm||!e.dm.head){R(sx-3,sy-30,7,6,'#d86a2a');R(sx-3,sy-30,2,6,shade('#d86a2a',.3));if(e.dir!==0){R(sx-2,sy-28,1,2,'#111');R(sx+1,sy-28,1,2,'#111')}R(sx-1,sy-26,3,1,'#3a0a0a')}
 R(sx-9,sy-17,4,7,'#d86a2a');R(sx-9,sy-17,1,7,shade('#d86a2a',.3));if(!e.dm||!e.dm.arm){R(sx+5,sy-17,4,7,'#d86a2a');R(sx+5,sy-17,1,7,shade('#d86a2a',.3))}
 if(pulse>0.7)R(sx-1,sy-22,2,2,'#ffd166')}
function boss(e,sx,sy){const hit=e.f>0;
 const bd=hit?'#ff5a5a':'#6e0c18',bdL=shade('#6e0c18',.35),bdD=shade('#6e0c18',-.4);
 R(sx-17,sy-4,34,6,'rgba(0,0,0,.35)');R(sx-19,sy-5,38,7,'rgba(0,0,0,.13)');
 if(e.dm&&e.dm.leg){R(sx-12,sy-12,6,5,'#1a1a22');R(sx+6,sy-12,6,12,'#1a1a22')}else{R(sx-12,sy-12,6,12,'#1a1a22');R(sx+6,sy-12,6,12,'#1a1a22')}
 R(sx-12,sy-12,2,12,shade('#1a1a22',.35));R(sx+6,sy-12,2,12,shade('#1a1a22',.35));
 R(sx-15,sy-34,30,22,bd);R(sx-15,sy-34,30,5,'#2a0a0a');R(sx-15,sy-34,4,22,bdL);R(sx+11,sy-34,4,22,bdD);
 R(sx-9,sy-28,18,3,'#2a0a0a');R(sx-9,sy-20,18,2,'#2a0a0a');R(sx-2,sy-26,4,5,'#ffd166');
 if(!e.dm||!e.dm.head){R(sx-8,sy-46,16,12,'#8fa87a');R(sx-8,sy-46,3,12,shade('#8fa87a',.25));R(sx-10,sy-48,4,6,'#ffd166');R(sx+6,sy-48,4,6,'#ffd166');R(sx-10,sy-48,4,2,'#fff3b0');R(sx+6,sy-48,4,2,'#fff3b0');R(sx-5,sy-42,3,3,'#ff2a2a');R(sx+2,sy-42,3,3,'#ff2a2a');R(sx-5,sy-37,10,2,'#3a0a0a')}
 R(sx-18,sy-30,5,12,'#8fa87a');R(sx-18,sy-30,1,12,shade('#8fa87a',.25));if(!e.dm||!e.dm.arm){R(sx+13,sy-30,5,12,'#8fa87a');R(sx+13,sy-30,1,12,shade('#8fa87a',.25))}}
/* Fase F: caché del HUD — escribir en el DOM solo cuando el valor cambia
   (medido: antes eran ~12 mutaciones por frame, ~720/s, aunque nada hubiera
   cambiado). Los iconos de canvas se redibujan solo cuando cambia el arma o el tipo. */
let _hudWicon=-1,_hudClock='',_hudWx='';
function _hudT(id,v){const e=$(id);if(e.textContent!==v)e.textContent=v}
function _hudH(id,v){const e=$(id);if(e.hidden!==v)e.hidden=v}
/* Vida ambiental (solo visual, no bloquea ni hace daño): cangrejos que
   caminan por la playa, peces que saltan en el mar, mariposas de día y
   luciérnagas de noche. Las posiciones vienen de buildMap(); el movimiento
   es pura función del tiempo, sin estado. */
function drawAmbience(cx,cy,dl){
 const t=Date.now()/1000;
 for(const c of crabs){const x=c.x+Math.sin(t*c.sp*.35+c.ph)*36-cx,y=w2sY(c.y+Math.cos(t*c.sp*.25+c.ph)*6,cy);if(x<-24||x>VW+24||y<-24||y>VH+24)continue;const a=1-dl.dark*.75;X.globalAlpha=a;R(Math.round(x)-3,Math.round(y)-2,6,4,'#c85a28');R(Math.round(x)-4,Math.round(y)-3,2,2,'#e8742c');R(Math.round(x)+2,Math.round(y)-3,2,2,'#e8742c');R(Math.round(x)-5,Math.round(y),3,1,'#a84a20');R(Math.round(x)+2,Math.round(y),3,1,'#a84a20');X.globalAlpha=1}
 for(const f of fishSpots){const ph=(t*.45+f.ph)%2.6;if(ph>=.8)continue;const px=f.x+ph*60-24-cx,py=w2sY(f.y,cy)-Math.sin(ph/.8*3.14159)*16;if(px<-24||px>VW+24||py<-24||py>VH+24)continue;const a=(1-dl.dark*.75)*(ph<.15?ph/.15:1);X.globalAlpha=a;R(Math.round(px)-3,Math.round(py)-1,6,2,'#9ac8e8');R(Math.round(px)+3,Math.round(py)-1,2,2,'#7ab8e8');X.globalAlpha=1}
 if(dl.dark<.3)for(const b of butterflies){const fl=Math.sin(t*9+b.ph)>0;const x=b.x+Math.sin(t*.9+b.ph)*22-cx,y=w2sY(b.y+Math.cos(t*1.3+b.ph)*12,cy)-6;if(x<-16||x>VW+16||y<-16||y>VH+16)continue;R(Math.round(x)-3,Math.round(y)-2,3,3,b.col);R(Math.round(x)+1,Math.round(y)-2,3,3,b.col);if(fl)R(Math.round(x)-1,Math.round(y)-3,2,2,'#ffffff')}
 if(dl.dark>.3)for(const f of fireflies){const a=.35+.65*Math.abs(Math.sin(t*1.8+f.ph));const x=f.x+Math.sin(t*.5+f.ph)*14-cx,y=w2sY(f.y+Math.cos(t*.7+f.ph)*10,cy)-4;if(x<-12||x>VW+12||y<-12||y>VH+12)continue;X.globalAlpha=a;disc(X,Math.round(x),Math.round(y),2,'#d8ff7a');X.globalAlpha=1}
 /* Pajaritos de día (bosque/jungla): vuelan en círculos amplios, sin
    colisión; dos alas que aletean (el ala sube/baja con el seno). */
 if(dl.dark<.3)for(const b of birds){const x=b.x+Math.sin(t*b.sp*.5+b.ph)*40-cx,y=w2sY(b.y+Math.cos(t*b.sp*.7+b.ph)*18,cy)-14;if(x<-16||x>VW+16||y<-16||y>VH+16)continue;const fl=Math.sin(t*10+b.ph)>0;R(Math.round(x)-2,Math.round(y)-1,4,2,'#3a3a3a');R(Math.round(x)-4,Math.round(y)-(fl?3:1),3,2,'#2a2a2a');R(Math.round(x)+2,Math.round(y)-(fl?3:1),3,2,'#2a2a2a')}
}
/* Dibuja los trozos visibles del mapa (en vez de los 2 drawImage del mapa
   entero) y adelanta el anillo alrededor para que nunca se note un tirón:
   los trozos visibles se generan siempre (hacen falta ya) y los del
   anillo hasta 4 por cuadro (el resto, en los cuadros siguientes). */
let _chunkGenBudget=0;
function drawMapChunks(cx,cy){
 _chunkGenBudget=4;
 const x0=Math.floor(cx/CHPX),x1=Math.floor((cx+VW-1)/CHPX);
 const y0=Math.floor(cy/CHPX),y1=Math.floor((cy+viewH()-1)/CHPX);
 const CW=Math.ceil(MW/CH),CHh=Math.ceil(MH/CH);
 for(let cyy=y0-1;cyy<=y1+1;cyy++)for(let cxx=x0-1;cxx<=x1+1;cxx++){
  if(cxx<0||cyy<0||cxx>=CW||cyy>=CHh)continue;
  const vis=cxx>=x0&&cxx<=x1&&cyy>=y0&&cyy<=y1;
  let e;
  if(vis)e=getChunk(cxx,cyy);
  else{
   e=chunkCache.get(cxx+','+cyy);
   if(!e){
    if(_chunkGenBudget<=0)continue;
    _chunkGenBudget--;
    e=getChunk(cxx,cyy);
   }
  }
  if(vis)X.drawImage(e.cv,cxx*CHPX-cx,(cyy*CHPX-cy)*projYScale(),CHPX,CHPX*projYScale());
 }
 /* Corona extra en la dirección de movimiento: adelanta los trozos que
    se verán enseguida al correr o hacer dash, con el mismo presupuesto. */
 if(_chunkGenBudget>0&&P&&(P.mvx||P.mvy)){
  const sx=P.mvx>0?x1+2:P.mvx<0?x0-2:-1,sy=P.mvy>0?y1+2:P.mvy<0?y0-2:-1;
  for(let cyy=y0-1;cyy<=y1+1&&_chunkGenBudget>0;cyy++)if(sx>=0&&sx<CW&&cyy>=0&&cyy<CHh&&!chunkCache.get(sx+','+cyy)){_chunkGenBudget--;getChunk(sx,cyy)}
  for(let cxx=x0-1;cxx<=x1+1&&_chunkGenBudget>0;cxx++)if(sy>=0&&sy<CHh&&cxx>=0&&cxx<CW&&!chunkCache.get(cxx+','+sy)){_chunkGenBudget--;getChunk(cxx,sy)}
 }
}
/* Sangre persistente (antes el lienzo stC): una lista de manchas; solo se
   dibujan las que están en pantalla. Hay dos tipos: salpicaduras
   (x,y,radio,color,semilla, gotas deterministas) y rectángulos (x,y,w,h,
   color: las gotas que caen y la mancha del cadáver, vía `sc`). */
function drawDecals(cx,cy){
 for(let i=0;i<decals.length;i++){const d=decals[i];
  if(d.r===undefined){if(d.x+d.w<cx||d.x>cx+VW||d.y+d.h<cy||d.y>cy+viewH())continue;R(d.x-cx,w2sY(d.y,cy),d.w,d.h*projYScale(),d.col);continue}
  if(d.x+d.r<cx||d.x-d.r>cx+VW||d.y+d.r<cy||d.y-d.r>cy+viewH())continue;
  X.fillStyle=d.col;
  const n=d.r*3;
  for(let j=0;j<n;j++){
   const a=hs(j,1,d.s)*6.283185307,dd=Math.sqrt(hs(j,2,d.s))*d.r;
   X.fillRect(Math.round(d.x+Math.cos(a)*dd)-cx,Math.round(w2sY(d.y+Math.sin(a)*dd*0.7,cy)),2,2);
  }
 }
}
/* Fase 1 (2026-11-30): hierba alta dinámica. Solo visual: no frena a
   nadie ni tapa zombis. Las matas se colocan con tallPatch (el mismo
   ruido que hornea la base oscura en el chunk), se mecen con el viento
   y cerca de una entidad se doblan, se achatan y pierden opacidad. Se
   dibujan entrelazadas con las entidades por Y (como ellas), con un
   tope de 340 matas por cuadro para cuidar los FPS con la horda llena.
   Paletas por bioma: pradera, jungla densa y alta, bosque con hojarasca,
   juncos de pantano y hierba seca de costa/desierto. */
const TG_MEADOW={b:'#2f4423',m:'#4a6a34',t:'#7f9f4c',h:15};
const TG_JUNGLE={b:'#1f3a22',m:'#2f5a30',t:'#5f8f42',h:19};
const TG_FOREST={b:'#2c3d24',m:'#445c30',t:'#74904a',h:16};
const TG_REED={b:'#2a3320',m:'#4a5a30',t:'#93a55c',h:22};
const TG_DRY={b:'#6a6a3a',m:'#9a9a58',t:'#c9c17c',h:11};
/* Caché de datos fijos de hierba por baldosa: posición, altura, paleta,
   fase y semilla no cambian entre cuadros; solo el doblez es dinámico.
   Se invalida si cambia la semilla del mapa o el tipo de baldosa. */
const _tuftTileCache=new Map();let _tuftCacheSeed=null;
const _tuftPool=[];const _tuftOut=[];const _tuftEnts=[];
function _tuftFixed(tx,ty){
 const key=tx+ty*MW;let e=_tuftTileCache.get(key);
 const tt=M[ty][tx],bm=BM?BM[ty*MW+tx]:0;
 if(e&&e.tt===tt&&e.bm===bm)return e.list;
 let kind=null;
 if(tt===0)kind='grass';else if(tt===41)kind='reed';else if(tt===32)kind='dry';
 const list=[];
 if(kind){
  const p=tallPatch(tx,ty);
  const thr=kind==='reed'?.52:kind==='dry'?.62:bm===3?.46:bm===4?.5:.55;
  if(p>=thr){
   const n=kind==='dry'?1:(p>thr+.25?3:2);
   const prMax=kind==='reed'?.55:kind==='dry'?.6:.8;
   for(let k=0;k<n;k++){
    const pr=hsU(tx,ty,930+k*7);if(pr>prMax)continue;
    const wx=tx*T+4+hsU(tx,ty,920+k*7)*24,wy=ty*T+13+hsU(tx,ty,921+k*7)*16;
    let pal=kind==='reed'?TG_REED:kind==='dry'?TG_DRY:bm===3?TG_JUNGLE:bm===4?TG_FOREST:TG_MEADOW;
    if(kind==='grass'&&bm===0){const dx=wx-islandCX,dy=wy-islandCY;if(Math.hypot(dx,dy)>=islandR(Math.atan2(dy,dx))-SAND_W-46)pal=TG_DRY}
    list.push({x:wx,y:wy,h:pal.h*(.75+hsU(tx,ty,922+k*7)*.5),pal:pal,ph:hsU(tx,ty,923+k*7)*6.283,seed:tx*131+ty*17+k});
   }
  }
 }
 _tuftTileCache.set(key,{tt:tt,bm:bm,list:list});
 return list;
}
function collectTufts(cx,cy){
 if(inCave||!M){_tuftOut.length=0;return _tuftOut}
 if(_tuftCacheSeed!==mapSeed){_tuftCacheSeed=mapSeed;_tuftTileCache.clear()}
 const t=Date.now()/1000;
 const gust=.55+.45*Math.sin(t*.23)+.25*Math.sin(t*.71+1.7);
 const tx0=Math.max(0,Math.floor(cx/T)-1),tx1=Math.min(MW-1,Math.floor((cx+VW)/T)+1);
 const ty0=Math.max(0,Math.floor(cy/T)-1),ty1=Math.min(MH-1,Math.floor((cy+viewH())/T)+1);
 _tuftEnts.length=0;_tuftEnts.push(P);
 for(let i=0;i<Z.length;i++){const z=Z[i];if(!z.dead&&z.x>cx-70&&z.x<cx+VW+70&&z.y>cy-70&&z.y<cy+viewH()+70)_tuftEnts.push(z)}
 let n=0;
 for(let ty=ty0;ty<=ty1;ty++)for(let tx=tx0;tx<=tx1;tx++){
  const list=_tuftFixed(tx,ty);
  for(let j=0;j<list.length;j++){
   const f=list[j];let bend=0,bd2=1e12,bdx=0,_ff=0;
   for(let i=0;i<_tuftEnts.length;i++){const e=_tuftEnts[i],dx=f.x-e.x;if(dx>34||dx<-34)continue;const dy=f.y-e.y;if(dy>34||dy<-34)continue;const d2=dx*dx+dy*dy;if(d2<bd2){bd2=d2;bdx=dx}}
   if(bd2<1156){const d=Math.sqrt(bd2)||1,ff=1-d/34;bend=(bdx/d)*ff*8;_ff=ff}
   let u=_tuftPool[n];if(!u){u={x:0,y:0,h:0,pal:null,ph:0,bend:0,alpha:1,gust:0,t:0,seed:0};_tuftPool[n]=u}
   u.x=f.x;u.y=f.y;u.h=f.h*(1-_ff*.35);u.pal=f.pal;u.ph=f.ph;u.bend=bend;u.alpha=1-_ff*.72;u.gust=gust;u.t=t;u.seed=f.seed;
   _tuftOut[n]=u;n++;
  }
 }
 _tuftOut.length=n;
 return _tuftOut.sort((a,b)=>a.y-b.y);
}
let _wammoD=null;function _wammoDisp(v){if(_wammoD===v)return;_wammoD=v;$('wammoIco').style.display=v}
function drawTuft(u,cx,cy){
 const x=Math.round(u.x-cx),y=Math.round(w2sY(u.y,cy));
 if(x<-20||x>VW+20||y<-26||y>VH+10)return;
 const sway=Math.sin(u.t*1.7+u.ph+u.x*.012)*2.2*u.gust+u.bend,blades=6;
 X.globalAlpha=u.alpha;X.lineCap='round';
 X.fillStyle='rgba(18,26,14,0.35)';X.beginPath();X.ellipse(x,y,7,2.5,0,0,6.283);X.fill();
 X.strokeStyle=u.pal.m;X.lineWidth=2;X.beginPath();
 for(let b=0;b<blades;b++){const bx=x+(b-(blades-1)/2)*1.7,hh=u.h*(.72+((u.seed+b*7)%10)/28),tipx=bx+sway+((b%3)-1)*1.4;X.moveTo(bx,y);X.quadraticCurveTo(bx+sway*.3,y-hh*.55,tipx,y-hh)}
 X.stroke();
 X.strokeStyle=u.pal.b;X.lineWidth=2;X.beginPath();
 for(let b=0;b<blades;b+=2){const bx=x+(b-(blades-1)/2)*1.7+.8,hh=u.h*.5;X.moveTo(bx,y);X.quadraticCurveTo(bx+sway*.2,y-hh*.5,bx+sway*.6,y-hh)}
 X.stroke();
 X.strokeStyle=u.pal.t;X.lineWidth=1;X.beginPath();
 for(let b=0;b<blades;b++){const bx=x+(b-(blades-1)/2)*1.7,hh=u.h*(.72+((u.seed+b*7)%10)/28),tipx=bx+sway+((b%3)-1)*1.4;X.moveTo(tipx-sway*.12,y-hh+3);X.lineTo(tipx,y-hh)}
 X.stroke();X.globalAlpha=1;
}
/* Fase 1: destellos suaves en lago, río y pozas (solo visual, con tope). */
function drawWaterShimmer(cx,cy){
 if(inCave||!M)return;
 const t=Date.now()/1000;
 const tx0=Math.max(0,Math.floor(cx/T)),tx1=Math.min(MW-1,Math.floor((cx+VW)/T));
 const ty0=Math.max(0,Math.floor(cy/T)),ty1=Math.min(MH-1,Math.floor((cy+viewH())/T));
 let n=0;
 for(let ty=ty0;ty<=ty1&&n<70;ty++)for(let tx=tx0;tx<=tx1&&n<70;tx++){
  const tt=M[ty][tx];if(tt!==43&&tt!==37&&tt!==40)continue;
  const a=.16+.22*(.5+.5*Math.sin(t*1.3+hsU(tx,ty,1001)*6.283));
  X.fillStyle='rgba(190,225,250,'+a.toFixed(3)+')';
  X.fillRect(Math.round(tx*T+6+hsU(tx,ty,1002)*20-cx),Math.round(w2sY(ty*T+8+hsU(tx,ty,1003)*16,cy)),5,1);n++;
 }
}
const _E=[],_walls=[],_wallPool=[],_drawables=[],_drawPool=[],_hfaces=[],_hfacePool=[];
/* 2.5D: caras de altura para objetos horneados en el chunk (cajas,
   rocas, barriles, ruinas) y borde sur de tierra junto al agua. Solo
   dibujo: el objeto base ya viene comprimido con el suelo. */
function draw25dFace(hf,cx,cy){const x=Math.round(hf.tx*T-cx),y=Math.round((hf.ty*T-cy)*P25_Y),th=tileScreenH(),t=hf.t;X.save();if(t===-1){X.fillStyle='rgba(20,14,8,.45)';X.fillRect(x,y+th-4,T,4);X.fillStyle='rgba(255,243,208,.18)';X.fillRect(x,y,T,2);X.restore();return}const spec=t===83?['#6a4a2a','#2a1a0c',14]:t===84?['#8a8a82','#4a443c',10]:t===86?['#a8763a','#4a2f14',8]:t===5?['#8a8a8a','#4a4a4a',8]:t===9?['#c04040','#701010',9]:t===25||t===26||t===27?['#9a9a92','#5a5a54',12]:t===10?['#7a8a9a','#3a4a5a',10]:t===18?['#5a6a3a','#2a3a1a',10]:t===17?['#c8a06a','#7a5a30',9]:t===14||t===15?['#e8e0d0','#3a3a3a',7]:['#9a7a3a','#5a4020',10];const top=spec[0],side=spec[1],h=spec[2];X.fillStyle='rgba(0,0,0,.28)';X.beginPath();X.ellipse(x+17,y+th-2,17,3.5,0,0,6.3);X.fill();if(t===5){X.fillStyle=side;X.beginPath();X.ellipse(x+17,y+13,12,5,0,0,6.3);X.fill();X.fillStyle=top;X.beginPath();X.ellipse(x+15,y+7,11,5,0,0,6.3);X.fill();X.fillStyle='rgba(255,255,255,.25)';X.beginPath();X.ellipse(x+12,y+5,4,2,0,0,6.3);X.fill()}else if(t===9){X.fillStyle=top;X.beginPath();X.ellipse(x+16,y+4,9,3.2,0,0,6.3);X.fill();X.fillStyle=side;X.fillRect(x+23,y+4,3,15)}else{_p25Poly([[x+29,y+7],[x+35,y+7-h],[x+35,y+20-h],[x+29,y+20]],side);_p25Poly([[x+3,y+7],[x+9,y+7-h],[x+35,y+7-h],[x+29,y+7]],top);X.fillStyle='rgba(255,243,208,.20)';X.fillRect(x+3,y+18,26,2)}if(t===29&&M[hf.ty][hf.tx-1]===29&&M[hf.ty][hf.tx+1]===29){X.fillStyle='#4a2a1a';X.fillRect(x+14,y-24,4,22);X.fillStyle='#6a4a2a';X.fillRect(x+12,y-24,8,3)}X.restore()}
const _elHp=$('hpb'),_elSt=$('stb'),_elHg=$('hgb');function _barW(el,v){const w=Math.round(v*2)/2;if(el._w!==w){el._w=w;el.style.width=w+'%'}}

/* ---------- PILOTO 3D VOXEL (solo render) ----------
   Lee el mismo M/P/Z de siempre y lo dibuja como bloques con una
   cámara en tercera persona. No cambia mapa, IA, daño ni guardado. */
const _faces3d=[];
const _facePool3d=[];
const _tmpP3d=[[0,0,0],[0,0,0],[0,0,0],[0,0,0]];
const _uvA3d=[0,0],_uvB3d=[0,0],_uvC3d=[0,0],_uvD3d=[0,0];
let _faceCount3d=0,_faceSeq3d=0,_time3d=0,_detailCount3d=0;
const _perf3d={ms:0,avg:0,faces:0,detail:0};
const _mixCache3d=new Map(),_faceColCache3d=new Map(),_cullP3d=[0,0,0];
let _skyGrad3d=null,_skyKey3d='',_vigGrad3d=null,_vigKey3d='';
try{window.__perf3d=_perf3d}catch(e){}
function _rgb3d(col){
 if(!col)return[255,255,255];
 if(col[0]==='#'){const n=parseInt(col.slice(1),16);return[(n>>16)&255,(n>>8)&255,n&255]}
 const m=String(col).match(/\d+/g);return m?[+m[0],+m[1],+m[2]]:[255,255,255];
}
function mixCol3d(col,target,f){
 f=Math.max(0,Math.min(1,f));const fb=Math.round(f*40)/40,key=col+'|'+target+'|'+fb;
 let out=_mixCache3d.get(key);if(out)return out;
 const a=_rgb3d(col),b=_rgb3d(target);
 out='rgb('+Math.round(a[0]+(b[0]-a[0])*fb)+','+Math.round(a[1]+(b[1]-a[1])*fb)+','+Math.round(a[2]+(b[2]-a[2])*fb)+')';
 if(_mixCache3d.size>700)_mixCache3d.clear();_mixCache3d.set(key,out);return out;
}
function shade3d(col,f){return f>=0?mixCol3d(col,'#ffffff',Math.min(.85,f)):mixCol3d(col,'#000000',Math.min(.9,-f))}
function h3d(seed,n){let h=(Math.imul(seed|0,374761393)+Math.imul(((n|0)+1),668265263))>>>0;h=Math.imul(h^(h>>>13),1274126177)>>>0;return(h&1023)/1023}
function seed3d(a,b,c){return(Math.imul(a|0,73856093)^Math.imul(b|0,19349663)^Math.imul((c||0)|0,83492791))|0}
function project3dInto(x,y,z,out){
 const vx=x-cam3d.x,vy=y-cam3d.y,vz=z-cam3d.z;
 const cz=vx*cam3d.fx+vy*cam3d.fy+vz*cam3d.fz;
 if(cz<8)return false;
 const cx=vx*cam3d.rx+vy*cam3d.ry+vz*cam3d.rz;
 const cy2=vx*cam3d.ux+vy*cam3d.uy+vz*cam3d.uz;
 out[0]=VW/2+cx/cz*cam3dFocal;out[1]=VH/2-cy2/cz*cam3dFocal;out[2]=cz;return true;
}
function getFace3d(){
 let f=_facePool3d[_faceCount3d];
 if(!f){f={p:[[0,0,0],[0,0,0],[0,0,0],[0,0,0]],col:'#ffffff',depth:0,alpha:1,tex:'plain',seed:0,nx:0,ny:0,nz:1,light:1,ao:0,edge:0,seq:0,area:0,minx:0,miny:0,maxx:0,maxy:0};_facePool3d[_faceCount3d]=f}
 _faceCount3d++;return f;
}
function addFace3d(pts,col,normal,bias,alpha,opts){
 let cx=0,cy=0,cz=0;for(const q of pts){cx+=q[0];cy+=q[1];cz+=q[2]}cx/=pts.length;cy/=pts.length;cz/=pts.length;
 if(normal){const vx=cam3d.x-cx,vy=cam3d.y-cy,vz=cam3d.z-cz;if(vx*normal[0]+vy*normal[1]+vz*normal[2]<=0)return}
 let depth=0,minx=1e9,miny=1e9,maxx=-1e9,maxy=-1e9;
 for(let i=0;i<pts.length;i++){const q=pts[i];if(!project3dInto(q[0],q[1],q[2],_tmpP3d[i]))return;const pr=_tmpP3d[i];depth+=pr[2];if(pr[0]<minx)minx=pr[0];if(pr[0]>maxx)maxx=pr[0];if(pr[1]<miny)miny=pr[1];if(pr[1]>maxy)maxy=pr[1]}
 if(maxx<-180||minx>VW+180||maxy<-220||miny>VH+180)return;
 const f=getFace3d();
 for(let i=0;i<4;i++){f.p[i][0]=_tmpP3d[i][0];f.p[i][1]=_tmpP3d[i][1];f.p[i][2]=_tmpP3d[i][2]}
 const nx=normal?normal[0]:0,ny=normal?normal[1]:0,nz=normal?normal[2]:1;
 let light=.88+.20*Math.abs(nz)+.08*Math.abs(ny)+.02*Math.abs(nx);
 if(opts&&opts.light)light*=opts.light;
 if(opts&&opts.ao)light*=1-Math.max(0,Math.min(1,opts.ao))*.20;
 f.col=col;f.depth=depth/pts.length+(bias||0);f.alpha=alpha===undefined?1:alpha;
 f.tex=opts&&opts.tex?opts.tex:'plain';f.seed=opts&&opts.seed?opts.seed:0;
 f.nx=nx;f.ny=ny;f.nz=nz;f.light=light;f.ao=opts&&opts.ao?opts.ao:0;f.edge=opts&&opts.edge?opts.edge:0;
 f.seq=_faceSeq3d++;f.minx=minx;f.miny=miny;f.maxx=maxx;f.maxy=maxy;
 f.area=Math.abs((f.p[1][0]-f.p[0][0])*(f.p[3][1]-f.p[0][1])-(f.p[3][0]-f.p[0][0])*(f.p[1][1]-f.p[0][1]))+Math.abs((f.p[2][0]-f.p[1][0])*(f.p[3][1]-f.p[1][1])-(f.p[3][0]-f.p[1][0])*(f.p[2][1]-f.p[1][1]));
 _faces3d.push(f);
}
function addBox3d(x0,y0,z0,x1,y1,z1,top,side,dark,tex,seed,opts){
 const o=opts||{},topTex=o.topTex||tex||'plain',sideTex=o.sideTex||tex||'plain',sd=seed||0;
 addFace3d([[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],top,[0,0,1],0,1,{tex:topTex,seed:sd+11,ao:o.ao||0,edge:o.edge||0,light:o.light});
 addFace3d([[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]],dark,[0,-1,0],0,1,{tex:sideTex,seed:sd+23,ao:o.ao||0,light:o.light});
 addFace3d([[x1,y1,z0],[x0,y1,z0],[x0,y1,z1],[x1,y1,z1]],side,[0,1,0],0,1,{tex:sideTex,seed:sd+37,ao:o.ao||0,light:o.light});
 addFace3d([[x0,y1,z0],[x0,y0,z0],[x0,y0,z1],[x0,y1,z1]],dark,[-1,0,0],0,1,{tex:sideTex,seed:sd+41,ao:o.ao||0,light:o.light});
 addFace3d([[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[x1,y0,z1]],side,[1,0,0],0,1,{tex:sideTex,seed:sd+53,ao:o.ao||0,light:o.light});
}
function addOrientedBox3d(cx,cy,z0,w,d,h,ang,top,side,dark,tex,seed,opts){
 const fx=Math.cos(ang),fy=Math.sin(ang),rx=-Math.sin(ang),ry=Math.cos(ang),hw=w/2,hd=d/2,z1=z0+h;
 const C=(sr,sf,z)=>[cx+rx*sr+fx*sf,cy+ry*sr+fy*sf,z];
 const o=opts||{},topTex=o.topTex||tex||'plain',sideTex=o.sideTex||tex||'plain',sd=seed||0;
 addFace3d([C(-hw,-hd,z1),C(hw,-hd,z1),C(hw,hd,z1),C(-hw,hd,z1)],top,[0,0,1],0,1,{tex:topTex,seed:sd+11,ao:o.ao||0,light:o.light});
 addFace3d([C(hw,hd,z0),C(-hw,hd,z0),C(-hw,hd,z1),C(hw,hd,z1)],side,[fx,fy,0],0,1,{tex:sideTex,seed:sd+23,ao:o.ao||0,light:o.light});
 addFace3d([C(-hw,-hd,z0),C(hw,-hd,z0),C(hw,-hd,z1),C(-hw,-hd,z1)],dark,[-fx,-fy,0],0,1,{tex:sideTex,seed:sd+37,ao:o.ao||0,light:o.light});
 addFace3d([C(hw,-hd,z0),C(hw,hd,z0),C(hw,hd,z1),C(hw,-hd,z1)],side,[rx,ry,0],0,1,{tex:sideTex,seed:sd+41,ao:o.ao||0,light:o.light});
 addFace3d([C(-hw,hd,z0),C(-hw,-hd,z0),C(-hw,-hd,z1),C(-hw,hd,z1)],dark,[-rx,-ry,0],0,1,{tex:sideTex,seed:sd+53,ao:o.ao||0,light:o.light});
}
function tileHeight3d(t){
 if(t===19||t===37||t===39||t===40||t===43)return -7;
 if(t===38)return 2;
 if(t>=94&&t<=97)return 1;
 return 0;
}
function isWater3d(t){return t===19||t===37||t===39||t===40||t===43}
function isTall3d(t){
 if(t===90||t===92||t===93)return true;
 try{if(TREE_TILES.includes(t))return true}catch(e){}
 if(t===4||t===5||t===9||t===10||t===14||t===15||t===17||t===18||t===25||t===26||t===27||t===28||t===29||t===35||t===36||t===45||t===46||t===47||t===51||t===64)return true;
 try{return t>=2&&!WALK_T.includes(t)}catch(e){return false}
}
function groundInfo3d(tx,ty,t){
 if(inCave)return{col:(tx+ty)%2?'#51483e':'#5d5448',tex:'stone',side:'#3d362e'};
 if(t===19)return{col:'#2f7fb8',tex:'water',side:'#24506e'};
 if(t===37||t===39||t===43)return{col:'#43a8dc',tex:'water',side:'#2a5f82'};
 if(t===40)return{col:'#8a68c8',tex:'water',side:'#4a3568'};
 if(t===20||t===32)return{col:'#e2c98f',tex:'sand',side:'#a88954'};
 if(t===38)return{col:'#96703c',tex:'dirt',side:'#6a4a28'};
 if(t===94)return{col:'#a8763a',tex:'floorWood',side:'#6b4423'};
 if(t===95)return{col:'#9a9a92',tex:'tile',side:'#6a6a62'};
 if(t===96)return{col:'#efe6d4',tex:'tile',side:'#b8b0a0'};
 if(t===97)return{col:'#c4744e',tex:'tile',side:'#8a4a32'};
 if(t===1||t===13||t===59)return{col:'#8a6538',tex:'path',side:'#5f4124'};
 if(t===11||t===44||t===48||t===49||t===50||t===12||t===16||t===60)return{col:'#7c7c74',tex:'stone',side:'#55554e'};
 if(t===41)return{col:'#4d6338',tex:'grass',side:'#3a4a2a'};
 try{return{col:shade3d(grassBaseCol(tx,ty),.10),tex:'grass',side:'#5a4028'}}catch(e){return{col:'#4d6338',tex:'grass',side:'#5a4028'}}
}
function addPlant3d(tx,ty,t,seed){
 if(inCave)return;
 const ptx=Math.floor(P.x/T),pty=Math.floor(P.y/T),dx=tx-ptx,dy=ty-pty;
 if(dx*dx+dy*dy>81)return;
 if(t===0||t===6||t===41){
  const r=h3d(seed,700);if(r>.68)return;
  const n=r<.18?2:1;
  for(let k=0;k<n;k++){
   const x=tx*T+7+h3d(seed,710+k*3)*18,y=ty*T+8+h3d(seed,711+k*3)*17,h=8+h3d(seed,712+k*3)*8;
   addBox3d(x-2,y-2,0,x+2,y+2,h,'#7ab84a','#4f8a34','#2f5a22','leaf',seed+720+k,{ao:.15});
   if(k===0&&h3d(seed,730)<.22)addBox3d(x+4,y+3,0,x+6,y+5,h*.65,'#8ac84a','#5a9a3a','#3f7a2a','leaf',seed+731,{ao:.2});
  }
 }else if(t===1||t===13||t===11||t===20||t===32){
  if(h3d(seed,740)<.16){const x=tx*T+8+h3d(seed,741)*16,y=ty*T+9+h3d(seed,742)*15;addBox3d(x-3,y-3,0,x+3,y+3,4,'#a8a89e','#8a8a82','#5a5a54','rock',seed+743,{ao:.2})}
 }
}
function addGround3d(tx,ty){
 const t=M[ty][tx],h=tileHeight3d(t),x0=tx*T,y0=ty*T,x1=x0+T,y1=y0+T,seed=seed3d(tx,ty,t);
 const info=groundInfo3d(tx,ty,t),water=isWater3d(t);
 let edge=0,ao=0;
 const dirs=[[0,-1,1],[0,1,2],[-1,0,4],[1,0,8]];
 for(const d of dirs){
  const nx=tx+d[0],ny=ty+d[1];if(nx<0||ny<0||nx>=MW||ny>=MH)continue;
  const nt=M[ny][nx],nh=tileHeight3d(nt);
  if(water){if(!isWater3d(nt))edge|=d[2]}
  else if(isTall3d(nt)||nh>h){edge|=d[2];ao=Math.max(ao,.35)}
  else if(nh<h)ao=Math.max(ao,.12);
 }
 if(water)addFace3d([[x0,y0,h-6],[x1,y0,h-6],[x1,y1,h-6],[x0,y1,h-6]],'#173a52',[0,0,1],8,.96,{tex:'dirt',seed:seed+5,ao:.35});
 addFace3d([[x0,y0,h],[x1,y0,h],[x1,y1,h],[x0,y1,h]],info.col,[0,0,1],water?-2:0,water?.86:1,{tex:info.tex,seed:seed,ao:ao,edge:edge});
 const sideTex=info.tex==='sand'?'sand':info.tex==='stone'||info.tex==='tile'?'stone':'dirt';
 for(const d of dirs){
  const nx=tx+d[0],ny=ty+d[1];if(nx<0||ny<0||nx>=MW||ny>=MH)continue;
  const nh=tileHeight3d(M[ny][nx]);if(nh>=h)continue;
  if(d[1]===-1)addFace3d([[x0,y0,nh],[x1,y0,nh],[x1,y0,h],[x0,y0,h]],info.side,[0,-1,0],0,1,{tex:sideTex,seed:seed+31,ao:.25});
  else if(d[1]===1)addFace3d([[x1,y1,nh],[x0,y1,nh],[x0,y1,h],[x1,y1,h]],info.side,[0,1,0],0,1,{tex:sideTex,seed:seed+37,ao:.25});
  else if(d[0]===-1)addFace3d([[x0,y1,nh],[x0,y0,nh],[x0,y0,h],[x0,y1,h]],info.side,[-1,0,0],0,1,{tex:sideTex,seed:seed+41,ao:.25});
  else addFace3d([[x1,y0,nh],[x1,y1,nh],[x1,y1,h],[x1,y0,h]],info.side,[1,0,0],0,1,{tex:sideTex,seed:seed+43,ao:.25});
 }
 addPlant3d(tx,ty,t,seed);
}
function addTree3d(tx,ty,t){
 const cx=tx*T+16,cy=ty*T+16,seed=seed3d(tx,ty,t);let sp='roble';try{sp=t===30?'platano':treeSpecies(t,tx,ty)}catch(e){}
 const wood=(typeof TREE_WOOD!=='undefined'&&TREE_WOOD[sp])||'#6b4423';
 const leaf=sp==='jacaranda'?'#3a6a34':((typeof TREE_LEAF!=='undefined'&&TREE_LEAF[sp])||'#3f7a34');
 const leafD=shade3d(leaf,-.35),leafL=shade3d(leaf,.28),woodL=shade3d(wood,.22),woodD=shade3d(wood,-.35);
 addShadow3d(cx+9,cy+7,34,24);
 if(t===33){
  addBox3d(cx-7,cy-7,0,cx+7,cy+7,88,leafL,leaf,leafD,'leaf',seed+1,{ao:.12});
  addBox3d(cx-19,cy-4,44,cx-7,cy+4,58,leafL,leaf,leafD,'leaf',seed+2,{ao:.12});
  addBox3d(cx+7,cy-4,34,cx+19,cy+4,48,leafL,leaf,leafD,'leaf',seed+3,{ao:.12});
  addBox3d(cx-3,cy-3,88,cx+3,cy+3,94,'#ffd166','#e8b83a','#b8862b','fruit',seed+4);
  return;
 }
 addBox3d(cx-8,cy-8,0,cx+8,cy+8,10,woodL,wood,woodD,'trunk',seed+5,{ao:.3});
 addBox3d(cx-5,cy-5,0,cx+5,cy+5,56,woodL,wood,woodD,'trunk',seed+6,{ao:.18});
 addBox3d(cx-15,cy-3,42,cx-5,cy+3,50,woodL,wood,woodD,'trunk',seed+7,{ao:.2});
 addBox3d(cx+5,cy-3,36,cx+15,cy+3,44,woodL,wood,woodD,'trunk',seed+8,{ao:.2});
 const ox=(h3d(seed,10)-.5)*6,oy=(h3d(seed,11)-.5)*6;
 if(sp==='pino'||sp==='cipres'){
  addBox3d(cx-26,cy-26,44,cx+26,cy+26,62,leafL,leaf,leafD,'leaf',seed+20,{ao:.22});
  addBox3d(cx-21,cy-21,62,cx+21,cy+21,82,leafL,leaf,leafD,'leaf',seed+21,{ao:.16});
  addBox3d(cx-15,cy-15,82,cx+15,cy+15,100,leafL,leaf,leafD,'leaf',seed+22,{ao:.1});
  addBox3d(cx-8,cy-8,100,cx+8,cy+8,116,leafL,leaf,leafD,'leaf',seed+23,{ao:.05});
 }else if(sp==='palmera'||sp==='datilera'){
  addBox3d(cx-4,cy-4,50,cx+4,cy+4,82,woodL,wood,woodD,'trunk',seed+24,{ao:.12});
  addBox3d(cx-30,cy-8,80,cx-6,cy+8,92,leafL,leaf,leafD,'leaf',seed+25,{ao:.1});
  addBox3d(cx+6,cy-8,80,cx+30,cy+8,92,leafL,leaf,leafD,'leaf',seed+26,{ao:.1});
  addBox3d(cx-8,cy-30,80,cx+8,cy-6,92,leafL,leaf,leafD,'leaf',seed+27,{ao:.1});
  addBox3d(cx-8,cy+6,80,cx+8,cy+30,92,leafL,leaf,leafD,'leaf',seed+28,{ao:.1});
  addBox3d(cx-12,cy-12,90,cx+12,cy+12,102,leafL,leaf,leafD,'leaf',seed+29,{ao:.05});
 }else{
  addBox3d(cx-24+ox,cy-24+oy,50,cx+24+ox,cy+24+oy,86,leafL,leaf,leafD,'leaf',seed+30,{ao:.2});
  addBox3d(cx-17-ox,cy-17-oy,86,cx+17-ox,cy+17-oy,106,leafL,leaf,leafD,'leaf',seed+31,{ao:.1});
  addBox3d(cx-29,cy-11,64,cx-15,cy+11,82,leafL,leaf,leafD,'leaf',seed+32,{ao:.16});
  addBox3d(cx+15,cy-11,64,cx+29,cy+11,82,leafL,leaf,leafD,'leaf',seed+33,{ao:.16});
  addBox3d(cx-11,cy-29,64,cx+11,cy-15,82,leafL,leaf,leafD,'leaf',seed+34,{ao:.16});
  addBox3d(cx-11,cy+15,64,cx+11,cy+29,82,leafL,leaf,leafD,'leaf',seed+35,{ao:.16});
  if(sp==='jacaranda'){addBox3d(cx-19,cy-21,80,cx-12,cy-14,87,'#b79ae8','#9a7ad8','#6a4aa8','fruit',seed+36);addBox3d(cx+10,cy+12,84,cx+17,cy+19,91,'#b79ae8','#9a7ad8','#6a4aa8','fruit',seed+37)}
 }
 try{if(fruitReady(tx,ty)){const fc=FRUIT_COLOR[fruitOf(tx,ty)]||'#c8283c';addBox3d(cx-19,cy-21,72,cx-13,cy-15,79,shade3d(fc,.2),fc,shade3d(fc,-.3),'fruit',seed+40);addBox3d(cx+10,cy+12,76,cx+16,cy+18,83,shade3d(fc,.2),fc,shade3d(fc,-.3),'fruit',seed+41);addBox3d(cx-4,cy+18,68,cx+2,cy+24,75,shade3d(fc,.2),fc,shade3d(fc,-.3),'fruit',seed+42)}}catch(e){}
}
function wallTex3d(tx,ty){
 try{const k=tx+','+ty,hp=wallHp[k],mx=wallMax[k];if(mx&&hp<mx*.55)return'woodCracked'}catch(e){}
 return'wood';
}
function addTileObject3d(tx,ty){
 const t=M[ty][tx],x0=tx*T,y0=ty*T,x1=x0+T,y1=y0+T,cx=x0+16,cy=y0+16,seed=seed3d(tx,ty,t);
 if(TREE_TILES.includes(t)){addTree3d(tx,ty,t);return}
 if(t===90){addBox3d(x0,y0,0,x1,y1,72,'#a8763a','#8a5f30','#5a3a1c',wallTex3d(tx,ty),seed,{ao:.18,topTex:'woodTop'});addBox3d(x0+2,y0+2,72,x1-2,y1-2,78,'#b88644','#96683a','#6b4423','woodTop',seed+9,{ao:.05});return}
 if(t===92){addBox3d(x0+2,y0+2,0,x0+8,y1-2,76,'#96683a','#6b4423','#4a2f14','wood',seed+1,{ao:.15});addBox3d(x1-8,y0+2,0,x1-2,y1-2,76,'#96683a','#6b4423','#4a2f14','wood',seed+2,{ao:.15});addBox3d(x0+2,y0+2,70,x1-2,y1-2,78,'#a8763a','#8a5f30','#5a3a1c','woodTop',seed+3);addBox3d(x0+8,y0+6,0,x1-8,y1-6,70,'#8a5f30','#6b4423','#4a2f14','door',seed+4,{ao:.12});addBox3d(x1-12,cy-3,34,x1-7,cy+3,40,'#ffd166','#d9b13b','#8a6a1f','metal',seed+5);return}
 if(t===93){addBox3d(x0+2,y0+2,0,x0+8,y1-2,76,'#96683a','#6b4423','#4a2f14','wood',seed+1,{ao:.15});addBox3d(x1-8,y0+2,0,x1-2,y1-2,76,'#96683a','#6b4423','#4a2f14','wood',seed+2,{ao:.15});addBox3d(x0+2,y0+2,70,x1-2,y1-2,78,'#a8763a','#8a5f30','#5a3a1c','woodTop',seed+3);addBox3d(x0+8,y0+4,0,x0+14,y1-4,70,'#8a5f30','#6b4423','#4a2f14','door',seed+4,{ao:.12});return}
 if(t===91){addBox3d(x0+2,y0+8,0,x1-2,y1-8,10,'#96683a','#6b4423','#4a2f14','wood',seed,{ao:.2,topTex:'woodTop'});return}
 if(t===4){addShadow3d(cx+4,cy+4,17,13);addBox3d(x0+3,y0+3,0,x1-3,y1-3,26,'#a88442','#7a5a2a','#5a4020','crate',seed,{ao:.2,topTex:'crate'});return}
 if(t===10){addShadow3d(cx+4,cy+4,17,13);addBox3d(x0+3,y0+3,0,x1-3,y1-3,26,'#8a9aaa','#5a6a7a','#3a4a5a','metal',seed,{ao:.2});return}
 if(t===17){addShadow3d(cx+4,cy+4,16,12);addBox3d(x0+4,y0+4,0,x1-4,y1-4,22,'#d0aa72','#a8804a','#7a5a30','crate',seed,{ao:.2});return}
 if(t===18){addShadow3d(cx+4,cy+4,17,13);addBox3d(x0+3,y0+3,0,x1-3,y1-3,26,'#687a42','#3a4a2a','#2a3a1a','metal',seed,{ao:.2});return}
 if(t===5){addShadow3d(cx+5,cy+5,15,11);const ox=(h3d(seed,1)-.5)*5,oy=(h3d(seed,2)-.5)*5;addBox3d(cx-12+ox,cy-10+oy,0,cx+12+ox,cy+10+oy,16,'#9a9a9a','#6f6f6f','#4a4a4a','rock',seed,{ao:.25});addBox3d(cx-7-ox,cy-7-oy,16,cx+7-ox,cy+7-oy,23,'#ababab','#7d7d7d','#5a5a5a','rock',seed+7,{ao:.12});addBox3d(cx+8,cy+6,0,cx+13,cy+11,8,'#8f8f8f','#666666','#444444','rock',seed+8,{ao:.3});return}
 if(t===9){addShadow3d(cx+5,cy+5,13,10);addBox3d(cx-7,cy-7,0,cx+7,cy+7,8,'#c04040','#8a1c1c','#701010','barrel',seed,{ao:.25});addBox3d(cx-9,cy-9,8,cx+9,cy+9,23,'#d04a4a','#a02020','#701010','barrel',seed+1,{ao:.15});addBox3d(cx-7,cy-7,23,cx+7,cy+7,31,'#c04040','#8a1c1c','#701010','barrel',seed+2,{ao:.08,topTex:'barrelTop'});return}
 if(t===6){addBox3d(cx-10,cy-9,0,cx+10,cy+9,10,'#6a9a42','#3f7a34','#2a5a22','leaf',seed,{ao:.2});addBox3d(cx-6,cy-6,10,cx+6,cy+6,15,'#7ab84a','#4f8a34','#2f5a22','leaf',seed+1,{ao:.1});return}
 if(t===7){addBox3d(cx-2,cy-2,0,cx+2,cy+2,10,'#5a9a3a','#3f7a34','#2a5a22','leaf',seed,{ao:.15});addBox3d(cx-6,cy-3,10,cx-1,cy+2,14,'#ffd166','#e8b83a','#b8862b','fruit',seed+1);addBox3d(cx+1,cy-3,10,cx+6,cy+2,14,'#ffd166','#e8b83a','#b8862b','fruit',seed+2);addBox3d(cx-2,cy-2,12,cx+2,cy+2,16,'#fff3b0','#e8b83a','#b8862b','fruit',seed+3);return}
 if(t===25||t===36){addBox3d(x0+2,y0+2,0,x1-2,y1-2,42,'#a8a89e','#7a7a72','#5a5a54','stone',seed,{ao:.25});addBox3d(x0+5,y0+5,42,x1-5,y1-5,48,'#b8b8ae','#8a8a82','#5a5a54','stone',seed+1,{ao:.1});return}
 if(t===26){addBox3d(cx-8,cy-8,0,cx+8,cy+8,8,'#a8a89e','#7a7a72','#5a5a54','stone',seed,{ao:.25});addBox3d(cx-6,cy-6,8,cx+6,cy+6,50,'#9a9a92','#7a7a72','#5a5a54','stone',seed+1,{ao:.18});addBox3d(cx-8,cy-8,50,cx+8,cy+8,58,'#b8b8ae','#8a8a82','#5a5a54','stone',seed+2,{ao:.08});return}
 if(t===27){addBox3d(cx-9,cy-9,0,cx+9,cy+9,62,'#b0b0a6','#8a8a82','#5a5a54','stone',seed,{ao:.2});addBox3d(cx-5,cy-5,62,cx+5,cy+5,70,'#c0c0b6','#9a9a92','#6a6a62','stone',seed+1,{ao:.08});return}
 if(t===28){addBox3d(cx-10,cy-10,0,cx+10,cy+10,96,'#efe6d4','#b8b0a0','#7a7466','stone',seed,{ao:.15});addBox3d(cx-7,cy-7,96,cx+7,cy+7,108,'#ffd166','#d9b13b','#8a6a1f','lamp',seed+1,{light:1.25});return}
 if(t===29){addBox3d(x0+2,y0+6,0,x1-2,y1-6,24,'#96683a','#6a4a2a','#4a2a1a','wood',seed,{ao:.2,topTex:'woodTop'});return}
 if(t===35){addBox3d(x0+2,y0+4,0,x1-2,y1-4,38,'#8a9aaa','#5a6a7a','#3a4a5a','metal',seed,{ao:.2});return}
 if(t===14||t===15||t===56||t===57||t===61||t===62||t===63){addBox3d(x0+2,y0+5,0,x1-2,y1-5,20,'#c8d8e8','#7a8a9a','#4a5a6a','metal',seed,{ao:.2});addBox3d(x0+7,y0+8,20,x1-7,y1-8,30,'#e8f4fa','#9ab8c8','#5a7a8a','metal',seed+1,{ao:.1});return}
 if(t===45){addBox3d(x0,y0+10,0,x1,y1-10,34,'#a8763a','#80572c','#5a3a1c','wood',seed,{ao:.15,topTex:'floorWood'});return}
 if(t===46){addBox3d(x0,y0+10,0,x1,y1-10,34,'#aab6c0','#6a7a86','#3a4a54','stone',seed,{ao:.15});return}
 if(t===47){addBox3d(x0,y0+8,0,x1,y1-8,38,'#c4744e','#9a4a32','#6a2f1e','tile',seed,{ao:.15});return}
 if(t===51){addBox3d(cx-2,cy-2,0,cx+2,cy+2,62,'#9a9a9a','#5a5a5a','#3a3a3a','metal',seed,{ao:.15});addBox3d(cx-6,cy-6,62,cx+6,cy+6,72,'#ffd166','#d9b13b','#8a6a1f','lamp',seed+1,{light:1.3});return}
 if(t===52){addBox3d(x0+4,y0+10,0,x1-4,y1-10,14,'#b88644','#80572c','#5a3a1c','wood',seed,{ao:.2,topTex:'woodTop'});return}
 if(t===53){addBox3d(x0+4,y0+4,0,x1-4,y1-4,14,'#6a9a42','#3f7a34','#2a5a22','leaf',seed,{ao:.2});return}
 if(t===64){addBox3d(cx-3,cy-3,0,cx+3,cy+3,58,'#9a9a9a','#5a5a5a','#3a3a3a','metal',seed,{ao:.15});addBox3d(x0+3,y0+10,58,x1-3,y1-10,78,'#e8d8a8','#c8b078','#8a7a4a','crate',seed+1,{ao:.08});return}
 if(t===65){addBox3d(cx-6,cy-6,0,cx+6,cy+6,20,'#f06a5a','#c8283c','#7a1010','fruit',seed,{ao:.15});return}
 if(inCave&&!WALK_T.includes(t)){addBox3d(x0,y0,0,x1,y1,64,'#6f675c','#554e44','#38322a','stone',seed,{ao:.3});return}
 if(t>=2&&!WALK_T.includes(t)){addBox3d(x0+3,y0+3,0,x1-3,y1-3,30,'#9a8a6a','#6a5a3a','#4a3a22','stone',seed,{ao:.25})}
}
function addShadow3d(x,y,r,ry){
 const yy=ry===undefined?r*.72:ry;
 addFace3d([[x-r*1.25,y-yy*1.25,1.1],[x+r*1.25,y-yy*1.25,1.1],[x+r*1.25,y+yy*1.25,1.1],[x-r*1.25,y+yy*1.25,1.1]],'#000000',[0,0,1],-5,.11,{tex:'shadow'});
 addFace3d([[x-r,y-yy,1.25],[x+r,y-yy,1.25],[x+r,y+yy,1.25],[x-r,y+yy,1.25]],'#000000',[0,0,1],-6,.22,{tex:'shadow'});
}
function addPerson3d(e,isP){
 const ang=isP?aim:(e.faceA!==undefined?e.faceA:Math.atan2(P.y-e.y,P.x-e.x));
 const scale=isP?1:(e.t===5?1.55:e.t===3?1.25:e.t===2?1.15:1);
 const ch=isP?CHARS[charIdx]:null;
 const skin=isP?ch.skin:(e.t===1?'#c9b79a':e.t===4?'#b8d86a':'#8fa87a');
 const shirt=isP?(P.arm?'#2f6a3a':ch.shirt):(e.t===1?'#8a2e2e':e.t===4?'#7a9a2a':e.t===6?'#a85a2a':'#4d5a55');
 const pants=isP?ch.pants:'#3a3340';
 const hair=isP?ch.hair:'#2a2a24';
 const fx=Math.cos(ang),fy=Math.sin(ang),rx=-Math.sin(ang),ry=Math.cos(ang);
 const ph=e.ph||0,sw=Math.sin(ph)*3.2*scale,bob=Math.abs(Math.sin(ph))*1.4*scale;
 const seed=isP?9100:seed3d(Math.round(e.x),Math.round(e.y),e.t||0);
 addShadow3d(e.x+5*scale,e.y+4*scale,14*scale,10*scale);
 const legLiftL=Math.max(0,Math.sin(ph))*3*scale,legLiftR=Math.max(0,-Math.sin(ph))*3*scale;
 addOrientedBox3d(e.x-rx*5*scale+fx*sw,e.y-ry*5*scale+fy*sw,legLiftL,7*scale,8*scale,15*scale-legLiftL,ang,shade3d(pants,.2),pants,shade3d(pants,-.3),'cloth',seed+1,{ao:.18});
 addOrientedBox3d(e.x+rx*5*scale-fx*sw,e.y+ry*5*scale-fy*sw,legLiftR,7*scale,8*scale,15*scale-legLiftR,ang,shade3d(pants,.2),pants,shade3d(pants,-.3),'cloth',seed+2,{ao:.18});
 addOrientedBox3d(e.x-rx*5*scale+fx*(sw+4*scale),e.y-ry*5*scale+fy*(sw+4*scale),legLiftL,7*scale,10*scale,3*scale,ang,'#2a2420','#1d1a20','#100e12','cloth',seed+3,{ao:.25});
 addOrientedBox3d(e.x+rx*5*scale+fx*(-sw+4*scale),e.y+ry*5*scale+fy*(-sw+4*scale),legLiftR,7*scale,10*scale,3*scale,ang,'#2a2420','#1d1a20','#100e12','cloth',seed+4,{ao:.25});
 addOrientedBox3d(e.x,e.y,15*scale+bob,17*scale,10*scale,20*scale,ang,shade3d(shirt,.25),shirt,shade3d(shirt,-.32),'cloth',seed+5,{ao:.12});
 addOrientedBox3d(e.x,e.y,15*scale+bob,18*scale,11*scale,3*scale,ang,'#3a2a1c','#2a1f16','#17100b','cloth',seed+6,{ao:.2});
 if(isP&&P.arm)addOrientedBox3d(e.x,e.y,19*scale+bob,19*scale,12*scale,15*scale,ang,'#3f7a44','#2f6a3a','#1f4a28','metal',seed+7,{ao:.08});
 if(!isP&&(e.t===2||e.t===3))addOrientedBox3d(e.x+fx*5.5*scale,e.y+fy*5.5*scale,22*scale+bob,8*scale,2*scale,8*scale,ang,'#a82828','#7a1c1c','#4a0f0f','cloth',seed+8,{ao:.1});
 if(!isP&&e.t===4)addOrientedBox3d(e.x-fx*6*scale,e.y-fy*6*scale,24*scale+bob,10*scale,5*scale,10*scale,ang,'#b8d86a','#7a9a2a','#4a5a1a','fruit',seed+9,{ao:.1});
 if(!isP&&e.t===6)addOrientedBox3d(e.x+fx*5.5*scale,e.y+fy*5.5*scale,20*scale+bob,9*scale,2*scale,9*scale,ang,'#ffb03a','#e8742c','#8a3a10','fruit',seed+10,{ao:.1});
 if(isP){
  addOrientedBox3d(e.x-rx*12*scale-fx*sw*.5,e.y-ry*12*scale-fy*sw*.5,16*scale+bob,6*scale,7*scale,18*scale,ang,shade3d(shirt,.15),shirt,shade3d(shirt,-.3),'cloth',seed+11,{ao:.15});
  addOrientedBox3d(e.x-rx*12*scale-fx*sw*.5,e.y-ry*12*scale-fy*sw*.5,13*scale+bob,5*scale,6*scale,4*scale,ang,shade3d(skin,.15),skin,shade3d(skin,-.3),'skin',seed+12,{ao:.15});
  let melee=null;try{melee=activeMeleeId()}catch(err){}
  if(melee){
   addOrientedBox3d(e.x+rx*12*scale+fx*7*scale,e.y+ry*12*scale+fy*7*scale,23*scale+bob,6*scale,17*scale,6*scale,ang,shade3d(shirt,.15),shirt,shade3d(shirt,-.3),'cloth',seed+13,{ao:.12});
   addOrientedBox3d(e.x+rx*8*scale+fx*18*scale,e.y+ry*8*scale+fy*18*scale,24*scale+bob,3*scale,20*scale,3*scale,ang,'#a8763a','#8a5f30','#5a3a1c','wood',seed+14);
   addOrientedBox3d(e.x+rx*8*scale+fx*27*scale,e.y+ry*8*scale+fy*27*scale,25*scale+bob,9*scale,4*scale,7*scale,ang,'#c8d0d8','#8a9aaa','#4a5a6a','metal',seed+15);
  }else if(P.wi!==4){
   addOrientedBox3d(e.x+rx*12*scale+fx*6*scale,e.y+ry*12*scale+fy*6*scale,23*scale+bob,6*scale,15*scale,6*scale,ang,shade3d(shirt,.15),shirt,shade3d(shirt,-.3),'cloth',seed+13,{ao:.12});
   addOrientedBox3d(e.x+rx*8*scale+fx*16*scale,e.y+ry*8*scale+fy*16*scale,27*scale+bob,4*scale,20*scale,4*scale,ang,'#55555f','#1b1b1f','#101014','metal',seed+14);
   addOrientedBox3d(e.x+rx*8*scale+fx*27*scale,e.y+ry*8*scale+fy*27*scale,28*scale+bob,3*scale,5*scale,3*scale,ang,'#777782','#2a2a30','#101014','metal',seed+15);
  }else{
   addOrientedBox3d(e.x+rx*12*scale+fx*sw*.5,e.y+ry*12*scale+fy*sw*.5,16*scale+bob,6*scale,7*scale,18*scale,ang,shade3d(shirt,.15),shirt,shade3d(shirt,-.3),'cloth',seed+13,{ao:.15});
   addOrientedBox3d(e.x+rx*12*scale+fx*sw*.5,e.y+ry*12*scale+fy*sw*.5,13*scale+bob,5*scale,6*scale,4*scale,ang,shade3d(skin,.15),skin,shade3d(skin,-.3),'skin',seed+14,{ao:.15});
  }
  if(P.lamp)addOrientedBox3d(e.x-rx*13*scale+fx*4*scale,e.y-ry*13*scale+fy*4*scale,20*scale+bob,5*scale,5*scale,7*scale,ang,'#ffd166','#d9b13b','#8a6a1f','lamp',seed+16,{light:1.25});
 }else{
  const armBob=Math.sin(ph*1.3)*1.2*scale;
  addOrientedBox3d(e.x-rx*11*scale+fx*9*scale,e.y-ry*11*scale+fy*9*scale,23*scale+bob+armBob,6*scale,19*scale,6*scale,ang,shade3d(skin,.15),skin,shade3d(skin,-.3),'skin',seed+11,{ao:.12});
  addOrientedBox3d(e.x+rx*11*scale+fx*9*scale,e.y+ry*11*scale+fy*9*scale,23*scale+bob-armBob,6*scale,19*scale,6*scale,ang,shade3d(skin,.15),skin,shade3d(skin,-.3),'skin',seed+12,{ao:.12});
 }
 addOrientedBox3d(e.x,e.y,35*scale+bob,13*scale,12*scale,13*scale,ang,shade3d(skin,.2),skin,shade3d(skin,-.3),'skin',seed+20,{ao:.08});
 const eyeCol=isP?'#17120e':(e.t===5?'#ffdf6a':'#d8e8b0');
 addOrientedBox3d(e.x+fx*6.4*scale-rx*3.2*scale,e.y+fy*6.4*scale-ry*3.2*scale,42*scale+bob,1.8*scale,1.2*scale,1.8*scale,ang,eyeCol,eyeCol,eyeCol,'plain',seed+21);
 addOrientedBox3d(e.x+fx*6.4*scale+rx*3.2*scale,e.y+fy*6.4*scale+ry*3.2*scale,42*scale+bob,1.8*scale,1.2*scale,1.8*scale,ang,eyeCol,eyeCol,eyeCol,'plain',seed+22);
 addOrientedBox3d(e.x+fx*6.4*scale,e.y+fy*6.4*scale,38*scale+bob,4*scale,1.1*scale,1.4*scale,ang,'#3a2418','#2a1a10','#17100b','plain',seed+23);
 if(isP){
  const hs=ch.hairStyle||0;
  if(hs===3){addOrientedBox3d(e.x,e.y,47*scale+bob,5*scale,13*scale,7*scale,ang,shade3d(hair,.2),hair,shade3d(hair,-.35),'hair',seed+24)}
  else{addOrientedBox3d(e.x-fx*1*scale,e.y-fy*1*scale,46*scale+bob,14*scale,13*scale,4*scale,ang,shade3d(hair,.2),hair,shade3d(hair,-.35),'hair',seed+24)}
  if(hs===1){addOrientedBox3d(e.x-fx*6*scale,e.y-fy*6*scale,32*scale+bob,13*scale,3*scale,18*scale,ang,shade3d(hair,.1),hair,shade3d(hair,-.35),'hair',seed+25);addOrientedBox3d(e.x-rx*7*scale,e.y-ry*7*scale,34*scale+bob,3*scale,11*scale,14*scale,ang,shade3d(hair,.1),hair,shade3d(hair,-.35),'hair',seed+26);addOrientedBox3d(e.x+rx*7*scale,e.y+ry*7*scale,34*scale+bob,3*scale,11*scale,14*scale,ang,shade3d(hair,.1),hair,shade3d(hair,-.35),'hair',seed+27)}
 }else{
  addOrientedBox3d(e.x-fx*1*scale,e.y-fy*1*scale,46*scale+bob,13*scale,12*scale,3.5*scale,ang,shade3d(hair,.15),hair,shade3d(hair,-.35),'hair',seed+24);
  if(e.t===5){addOrientedBox3d(e.x-rx*8*scale,e.y-ry*8*scale,47*scale+bob,3*scale,3*scale,7*scale,ang,'#e8e0d0','#b8b0a0','#7a7466','rock',seed+25);addOrientedBox3d(e.x+rx*8*scale,e.y+ry*8*scale,47*scale+bob,3*scale,3*scale,7*scale,ang,'#e8e0d0','#b8b0a0','#7a7466','rock',seed+26)}
 }
}
function uvPt3d(f,u,v,out){
 const p=f.p,a=(1-u)*(1-v),b=u*(1-v),c=u*v,d=(1-u)*v;
 out[0]=p[0][0]*a+p[1][0]*b+p[2][0]*c+p[3][0]*d;
 out[1]=p[0][1]*a+p[1][1]*b+p[2][1]*c+p[3][1]*d;
 return out;
}
function pathFace3d(f){X.beginPath();X.moveTo(f.p[0][0],f.p[0][1]);X.lineTo(f.p[1][0],f.p[1][1]);X.lineTo(f.p[2][0],f.p[2][1]);X.lineTo(f.p[3][0],f.p[3][1]);X.closePath()}
function fillQuadUV3d(f,u0,v0,u1,v1){uvPt3d(f,u0,v0,_uvA3d);uvPt3d(f,u1,v0,_uvB3d);uvPt3d(f,u1,v1,_uvC3d);uvPt3d(f,u0,v1,_uvD3d);X.beginPath();X.moveTo(_uvA3d[0],_uvA3d[1]);X.lineTo(_uvB3d[0],_uvB3d[1]);X.lineTo(_uvC3d[0],_uvC3d[1]);X.lineTo(_uvD3d[0],_uvD3d[1]);X.closePath();X.fill()}
function lineUV3d(f,u0,v0,u1,v1,style,width){uvPt3d(f,u0,v0,_uvA3d);uvPt3d(f,u1,v1,_uvB3d);X.strokeStyle=style;X.lineWidth=width||1;X.beginPath();X.moveTo(_uvA3d[0],_uvA3d[1]);X.lineTo(_uvB3d[0],_uvB3d[1]);X.stroke()}
function dotUV3d(f,u,v,r){uvPt3d(f,u,v,_uvA3d);X.fillRect(_uvA3d[0]-r,_uvA3d[1]-r,r*2,r*2)}
function speckles3d(f,n,light,dark,alpha){
 const r=Math.max(.7,Math.min(2.3,Math.sqrt(f.area)/42));
 for(let i=0;i<n;i++){
  const u=.05+h3d(f.seed,i*3+1)*.9,v=.05+h3d(f.seed,i*3+2)*.9;
  X.fillStyle=(i%3===0?light:dark);X.globalAlpha=alpha*(.55+h3d(f.seed,i*3+3)*.45);
  dotUV3d(f,u,v,r*(.7+h3d(f.seed,i*5+4)*.7));
 }
 X.globalAlpha=1;
}
function detailFace3d(f,level){
 if(f.tex==='shadow')return;
 if(level>1){X.save();pathFace3d(f);X.clip()}
 const tex=f.tex,seed=f.seed;
 if(Math.abs(f.nz)<.5){
  X.fillStyle='rgba(0,0,0,.20)';fillQuadUV3d(f,0,0,1,.16);
  X.fillStyle='rgba(255,255,255,.09)';fillQuadUV3d(f,0,.88,1,1);
 }else if(f.nz>0){
  if(f.edge&1){X.fillStyle='rgba(0,0,0,.20)';fillQuadUV3d(f,0,0,1,.15)}
  if(f.edge&2){X.fillStyle='rgba(0,0,0,.20)';fillQuadUV3d(f,0,.85,1,1)}
  if(f.edge&4){X.fillStyle='rgba(0,0,0,.18)';fillQuadUV3d(f,0,0,.14,1)}
  if(f.edge&8){X.fillStyle='rgba(0,0,0,.18)';fillQuadUV3d(f,.86,0,1,1)}
 }
 if(tex==='grass'){
  speckles3d(f,level>1?7:4,'#8ac84a','#24351e',.34);
  X.lineCap='round';
  for(let i=0;i<(level>1?5:3);i++){const u=.08+h3d(seed,100+i*3)*.84,v=.10+h3d(seed,101+i*3)*.8;lineUV3d(f,u,v,u+(h3d(seed,102+i*3)-.5)*.08,v+.08+h3d(seed,103+i*3)*.08,'rgba(150,220,90,.42)',1)}
 }else if(tex==='dirt'||tex==='path'){
  lineUV3d(f,0,.30,1,.30,'rgba(30,18,8,.20)',1);lineUV3d(f,0,.58,1,.58,'rgba(30,18,8,.16)',1);lineUV3d(f,0,.82,1,.82,'rgba(255,230,180,.10)',1);
  speckles3d(f,level>1?10:5,'#c8a86a','#2a1a0c',.30);
  if(tex==='path'){X.fillStyle='rgba(40,24,10,.14)';fillQuadUV3d(f,.18,.18,.82,.82)}
 }else if(tex==='sand'){
  speckles3d(f,level>1?10:5,'#fff3c8','#a88954',.30);
  for(let k=0;k<3;k++){const v=.22+k*.26;lineUV3d(f,.06,v,.38,v+.03,'rgba(255,243,200,.28)',1);lineUV3d(f,.45,v+.02,.94,v-.02,'rgba(160,130,80,.20)',1)}
 }else if(tex==='stone'){
  speckles3d(f,level>1?8:4,'#d8d8d0','#33332e',.28);
  lineUV3d(f,.12,.72,.38,.55,'rgba(20,20,18,.28)',1);lineUV3d(f,.38,.55,.58,.62,'rgba(20,20,18,.22)',1);lineUV3d(f,.62,.30,.86,.18,'rgba(20,20,18,.20)',1);
 }else if(tex==='tile'){
  lineUV3d(f,.5,0,.5,1,'rgba(40,30,20,.22)',1);lineUV3d(f,0,.5,1,.5,'rgba(40,30,20,.22)',1);speckles3d(f,level>1?5:3,'#ffffff','#6a5a44',.18);
 }else if(tex==='floorWood'||tex==='wood'||tex==='woodCracked'){
  lineUV3d(f,0,.25,1,.25,'rgba(40,22,8,.34)',1);lineUV3d(f,0,.5,1,.5,'rgba(40,22,8,.30)',1);lineUV3d(f,0,.75,1,.75,'rgba(40,22,8,.34)',1);
  const seam=.25+h3d(seed,200)*.5;lineUV3d(f,seam,0,seam,1,'rgba(40,22,8,.20)',1);
  for(let i=0;i<(level>1?4:2);i++){const v=.08+h3d(seed,210+i*3)*.84,u=.06+h3d(seed,211+i*3)*.55;lineUV3d(f,u,v,u+.18+h3d(seed,212+i*3)*.2,v+(h3d(seed,213+i*3)-.5)*.03,'rgba(255,220,160,.16)',1)}
  if(tex==='woodCracked'){lineUV3d(f,.15,.85,.42,.55,'rgba(20,10,4,.45)',2);lineUV3d(f,.42,.55,.70,.62,'rgba(20,10,4,.38)',1);lineUV3d(f,.58,.25,.82,.08,'rgba(20,10,4,.35)',1)}
 }else if(tex==='woodTop'){
  X.strokeStyle='rgba(40,22,8,.30)';X.lineWidth=1;uvPt3d(f,.16,.16,_uvA3d);uvPt3d(f,.84,.16,_uvB3d);uvPt3d(f,.84,.84,_uvC3d);uvPt3d(f,.16,.84,_uvD3d);X.beginPath();X.moveTo(_uvA3d[0],_uvA3d[1]);X.lineTo(_uvB3d[0],_uvB3d[1]);X.lineTo(_uvC3d[0],_uvC3d[1]);X.lineTo(_uvD3d[0],_uvD3d[1]);X.closePath();X.stroke();
  lineUV3d(f,.08,.5,.92,.5,'rgba(40,22,8,.22)',1);speckles3d(f,level>1?5:3,'#ffd9a0','#4a2f14',.22);
 }else if(tex==='door'){
  lineUV3d(f,.25,0,.25,1,'rgba(30,16,6,.36)',1);lineUV3d(f,.5,0,.5,1,'rgba(30,16,6,.32)',1);lineUV3d(f,.75,0,.75,1,'rgba(30,16,6,.36)',1);
  lineUV3d(f,.06,.12,.94,.88,'rgba(30,16,6,.30)',2);lineUV3d(f,0,.12,1,.12,'rgba(255,220,160,.14)',1);lineUV3d(f,0,.88,1,.88,'rgba(30,16,6,.28)',1);
 }else if(tex==='water'){
  const phase=(_time3d*.20+h3d(seed,300))%1;
  for(let k=0;k<3;k++){const v=(phase+k*.34)%1;lineUV3d(f,.06,v,.42,v+.04,'rgba(230,248,255,.34)',1);lineUV3d(f,.52,v+.02,.94,v-.02,'rgba(230,248,255,.22)',1)}
  speckles3d(f,level>1?8:4,'#dff6ff','#174a6a',.20);
  if(f.edge&1){X.fillStyle='rgba(240,252,255,.38)';fillQuadUV3d(f,0,0,1,.07)}
  if(f.edge&2){X.fillStyle='rgba(240,252,255,.38)';fillQuadUV3d(f,0,.93,1,1)}
  if(f.edge&4){X.fillStyle='rgba(240,252,255,.34)';fillQuadUV3d(f,0,0,.07,1)}
  if(f.edge&8){X.fillStyle='rgba(240,252,255,.34)';fillQuadUV3d(f,.93,0,1,1)}
 }else if(tex==='leaf'){
  speckles3d(f,level>1?16:8,'#9ae06a','#17351a',.36);
  for(let i=0;i<(level>1?4:2);i++){const u=.1+h3d(seed,400+i*3)*.8,v=.1+h3d(seed,401+i*3)*.8;X.fillStyle='rgba(10,30,12,.22)';dotUV3d(f,u,v,Math.max(1.2,Math.sqrt(f.area)/26))}
 }else if(tex==='trunk'){
  lineUV3d(f,.25,0,.25,1,'rgba(30,16,6,.30)',1);lineUV3d(f,.5,0,.5,1,'rgba(30,16,6,.24)',1);lineUV3d(f,.75,0,.75,1,'rgba(255,220,160,.14)',1);speckles3d(f,level>1?5:3,'#d8b078','#2a1a0c',.22);
 }else if(tex==='crate'){
  X.strokeStyle='rgba(40,22,8,.38)';X.lineWidth=1;uvPt3d(f,.08,.08,_uvA3d);uvPt3d(f,.92,.08,_uvB3d);uvPt3d(f,.92,.92,_uvC3d);uvPt3d(f,.08,.92,_uvD3d);X.beginPath();X.moveTo(_uvA3d[0],_uvA3d[1]);X.lineTo(_uvB3d[0],_uvB3d[1]);X.lineTo(_uvC3d[0],_uvC3d[1]);X.lineTo(_uvD3d[0],_uvD3d[1]);X.closePath();X.stroke();
  lineUV3d(f,.08,.08,.92,.92,'rgba(40,22,8,.24)',1);lineUV3d(f,.92,.08,.08,.92,'rgba(40,22,8,.20)',1);
 }else if(tex==='metal'){
  lineUV3d(f,.08,.08,.92,.08,'rgba(255,255,255,.20)',1);lineUV3d(f,.08,.92,.92,.92,'rgba(0,0,0,.24)',1);lineUV3d(f,.15,.85,.85,.15,'rgba(255,255,255,.12)',1);
  X.fillStyle='rgba(20,24,30,.45)';dotUV3d(f,.14,.14,1.2);dotUV3d(f,.86,.14,1.2);dotUV3d(f,.14,.86,1.2);dotUV3d(f,.86,.86,1.2);
 }else if(tex==='barrel'||tex==='barrelTop'){
  if(tex==='barrel'){lineUV3d(f,0,.18,1,.18,'rgba(30,10,8,.42)',2);lineUV3d(f,0,.5,1,.5,'rgba(30,10,8,.36)',2);lineUV3d(f,0,.82,1,.82,'rgba(30,10,8,.42)',2);lineUV3d(f,.25,0,.25,1,'rgba(255,180,150,.14)',1);lineUV3d(f,.75,0,.75,1,'rgba(30,10,8,.18)',1)}
  else{X.strokeStyle='rgba(30,10,8,.34)';X.lineWidth=1;uvPt3d(f,.18,.18,_uvA3d);uvPt3d(f,.82,.18,_uvB3d);uvPt3d(f,.82,.82,_uvC3d);uvPt3d(f,.18,.82,_uvD3d);X.beginPath();X.moveTo(_uvA3d[0],_uvA3d[1]);X.lineTo(_uvB3d[0],_uvB3d[1]);X.lineTo(_uvC3d[0],_uvC3d[1]);X.lineTo(_uvD3d[0],_uvD3d[1]);X.closePath();X.stroke()}
 }else if(tex==='rock'){
  lineUV3d(f,.10,.78,.42,.42,'rgba(20,20,18,.28)',1);lineUV3d(f,.42,.42,.78,.55,'rgba(255,255,255,.16)',1);speckles3d(f,level>1?7:4,'#e8e8e0','#33332e',.26);
 }else if(tex==='cloth'){
  lineUV3d(f,0,.84,1,.84,'rgba(0,0,0,.18)',1);lineUV3d(f,0,.14,1,.14,'rgba(255,255,255,.10)',1);lineUV3d(f,.5,0,.5,1,'rgba(0,0,0,.10)',1);
 }else if(tex==='hair'){
  lineUV3d(f,.25,0,.25,1,'rgba(0,0,0,.22)',1);lineUV3d(f,.5,0,.5,1,'rgba(255,255,255,.10)',1);lineUV3d(f,.75,0,.75,1,'rgba(0,0,0,.18)',1);
 }else if(tex==='skin'){
  speckles3d(f,3,'#ffe0b8','#7a4a2a',.10);
 }else if(tex==='lamp'){
  X.fillStyle='rgba(255,250,200,.55)';dotUV3d(f,.5,.5,Math.max(1.5,Math.sqrt(f.area)/18));lineUV3d(f,.18,.5,.82,.5,'rgba(120,80,10,.28)',1);
 }else if(tex==='fruit'){
  X.fillStyle='rgba(255,255,255,.42)';dotUV3d(f,.34,.34,Math.max(.9,Math.sqrt(f.area)/34));
 }
 if(Math.abs(f.nz)<.5){lineUV3d(f,0,.985,1,.985,'rgba(255,255,255,.18)',1);lineUV3d(f,0,.015,1,.015,'rgba(0,0,0,.22)',1)}
 else if(f.nz>0){lineUV3d(f,0,0,1,0,'rgba(255,255,255,.10)',1);lineUV3d(f,0,1,1,1,'rgba(0,0,0,.16)',1);lineUV3d(f,0,0,0,1,'rgba(255,255,255,.07)',1);lineUV3d(f,1,0,1,1,'rgba(0,0,0,.13)',1)}
 if(level>1)X.restore();else X.globalAlpha=1;
}
function faceColor3d(f,dl,fog,fogF){
 const warm=(dl.warm>.03&&f.nz>0)?Math.round(dl.warm*20):0;
 const key=f.col+'|'+Math.round(f.light*24)+'|'+Math.round(fogF*24)+'|'+warm+'|'+fog;
 let c=_faceColCache3d.get(key);if(c)return c;
 c=shade3d(f.col,f.light-1);if(warm)c=mixCol3d(c,'#ffb070',dl.warm*.10);c=mixCol3d(c,fog,fogF);
 if(_faceColCache3d.size>900)_faceColCache3d.clear();_faceColCache3d.set(key,c);return c;
}
function drawFaces3d(){
 _faces3d.sort((a,b)=>b.depth-a.depth||a.seq-b.seq);
 const dl=dayLight();const fog=dl.dark>.45?'#1a2438':dl.warm>.08?'#e0b490':'#c4e2f2';
 _detailCount3d=0;
 for(const f of _faces3d){
  const fogF=Math.max(0,Math.min(.55,(f.depth-430)/1050));
  X.globalAlpha=f.alpha;X.fillStyle=faceColor3d(f,dl,fog,fogF);pathFace3d(f);X.fill();
  const level=(f.area<420||f.depth>820)?0:(f.area<1600||f.depth>560)?1:2;
  if(level>0&&f.tex!=='shadow'){detailFace3d(f,level);_detailCount3d++}
  if(f.area>140||f.depth<760){X.globalAlpha=Math.min(1,f.alpha+.10);X.strokeStyle='rgba(20,14,8,.16)';X.lineWidth=1;pathFace3d(f);X.stroke()}
 }
 X.globalAlpha=1;
}
function drawBoxOutline3d(x0,y0,z0,x1,y1,z1,col){
 const pts=[[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]].map(q=>project3d(q[0],q[1],q[2]));
 if(pts.some(q=>!q))return;
 const edges=[[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];
 X.save();X.strokeStyle=col;X.lineWidth=2;X.beginPath();for(const e of edges){X.moveTo(pts[e[0]][0],pts[e[0]][1]);X.lineTo(pts[e[1]][0],pts[e[1]][1])}X.stroke();X.restore();
}
function drawBuildGhost3d(){
 if(st!=='play')return;
 if(!buildMode&&!floorMode&&!doorMode)return;
 const tile=buildTileAtMouse(),tx=tile[0],ty=tile[1];let ok=false,z1=72;
 if(floorMode){ok=floorOk(tx,ty);z1=3}
 else if(doorMode){ok=invCount('puerta')>0&&_doorOk(tx,ty);z1=72}
 else{ok=invCount('muro')>=1&&(tileBuildable(tx,ty)||_gapTile(tx,ty)||_wideOk(tx,ty)||_profileOk(tx,ty)||_wallReplaceOk(tx,ty));z1=72}
 const col=ok?'#3cc850':'#dc3228';
 const top=[[tx*T,ty*T,z1],[tx*T+T,ty*T,z1],[tx*T+T,ty*T+T,z1],[tx*T,ty*T+T,z1]].map(q=>project3d(q[0],q[1],q[2]));
 if(top.every(q=>q)){X.save();X.globalAlpha=.18;X.fillStyle=col;X.beginPath();X.moveTo(top[0][0],top[0][1]);for(let i=1;i<4;i++)X.lineTo(top[i][0],top[i][1]);X.closePath();X.fill();X.restore()}
 drawBoxOutline3d(tx*T,ty*T,0,tx*T+T,ty*T+T,z1,col);
}
function updateHudDom3d(){
 _barW(_elHp,P.hp);_barW(_elSt,P.st);_hudH('hungerRow',gameMode!=='supervivencia');if(gameMode==='supervivencia')_barW(_elHg,Math.max(1,Math.min(100,P.hunger===undefined?100:P.hunger)));
 const _mid=activeMeleeId();const _axeOn=!!_mid;const _wkey=_mid||P.wi;if(_hudWicon!==_wkey){_hudWicon=_wkey;if(_mid)drawShopIcon($('wicon'),_mid);else if(P.wi===4){const wc=$('wicon').getContext('2d');wc.clearRect(0,0,64,40)}else drawShopIcon($('wicon'),WICON[P.wi])}
 _hudT('wname',_mid?MELEE_NAME[_mid]:P.wi===4?'SIN ARMA':WP[P.wi].n);
 if(P.wi===4){_hudT('wammoMag',_axeOn?'':'—');_hudT('wammoRes','');_wammoDisp('none')}
 else if(P.rl>0){_hudT('wammoMag','RECARGANDO…');_hudT('wammoRes','');_wammoDisp('none')}
 else{_hudT('wammoMag',P.ammo+'/'+effMag(P.wi));_hudT('wammoRes',''+P.res[P.wi]);_wammoDisp('')}
 _hudH('streak',streak<3);_hudT('streak','RACHA x'+streak);
 _hudT('wv',gameMode==='supervivencia'?'Día: '+survDay:'Oleada: '+wave);_hudT('mnT','$ '+money);_hudT('zcT','Zombis: '+((waveTotal-waveSpawned)+Z.length));_hudH('zc',gameMode==='supervivencia');
 _hudH('hotbar',st!=='play'&&st!=='inventory');if(st!=='play'&&st!=='inventory')_hudH('hbTip',true);
 _hudH('clock',!clockVisible);_hudT('clockT',fmtTime());
 const _ck=(gameMin>=360&&gameMin<1080)?'sun':'moon';if(_hudClock!==_ck){_hudClock=_ck;drawMiniIcon($('clockIco'),_ck)}
 const _wx=weather==='rain'?'rain':weather==='snow'?'snow':'sun';if(_hudWx!==_wx){_hudWx=_wx;drawMiniIcon($('wxIco'),_wx)}
}
function drawSkyBody3d(dir,col,glowCol,r){
 const p=project3d(cam3d.x+dir[0]*1400,cam3d.y+dir[1]*1400,cam3d.z+dir[2]*1400);
 if(!p||p[0]<-80||p[0]>VW+80||p[1]<-80||p[1]>VH+80)return;
 const g=X.createRadialGradient(p[0],p[1],2,p[0],p[1],r*4);g.addColorStop(0,glowCol);g.addColorStop(1,'rgba(255,255,255,0)');
 X.fillStyle=g;X.fillRect(p[0]-r*4,p[1]-r*4,r*8,r*8);
 X.fillStyle=col;X.beginPath();X.arc(p[0],p[1],r,0,6.283);X.fill();
}
function drawSky3d(dl){
 const skyKey=(inCave?'cave':dl.dark>.45?'night':dl.warm>.08?'warm':'day')+'|'+VH;
 if(_skyKey3d!==skyKey){_skyKey3d=skyKey;const sky=X.createLinearGradient(0,0,0,VH);
  if(inCave){sky.addColorStop(0,'#0b0906');sky.addColorStop(1,'#241a10')}
  else if(dl.dark>.45){sky.addColorStop(0,'#0d1428');sky.addColorStop(.62,'#24304a');sky.addColorStop(1,'#3a4a3a')}
  else if(dl.warm>.08){sky.addColorStop(0,'#6ab0e8');sky.addColorStop(.55,'#f0b088');sky.addColorStop(1,'#7a8a4a')}
  else{sky.addColorStop(0,'#69bff2');sky.addColorStop(.58,'#c9ecfa');sky.addColorStop(1,'#86a85e')}
  _skyGrad3d=sky;}
 X.fillStyle=_skyGrad3d;X.fillRect(0,0,VW,VH);
 if(inCave)return;
 if(dl.dark>.25){X.fillStyle='rgba(255,255,255,.75)';for(let i=0;i<70;i++){const x=h3d(i,1)*VW,y=h3d(i,2)*VH*.45;X.globalAlpha=.25+.55*h3d(i,3);X.fillRect(x,y,1.4,1.4)}X.globalAlpha=1}
 const h=gameMin/60,dayF=Math.max(0,Math.min(1,(h-6)/12)),sunElev=Math.sin(dayF*Math.PI),sunYaw=dayF*Math.PI;
 const sunDir=[Math.cos(sunYaw)*Math.cos(sunElev*.85),Math.sin(sunYaw)*Math.cos(sunElev*.85),Math.sin(sunElev*.85)+.06];
 if(h>=5.6&&h<=18.6)drawSkyBody3d(sunDir,'#ffd166','rgba(255,205,90,.34)',13);
 const moonF=h<12?(h+6)/12:(h-18)/12,moonElev=Math.sin(Math.max(0,Math.min(1,moonF))*Math.PI),moonYaw=moonF*Math.PI;
 const moonDir=[Math.cos(moonYaw)*Math.cos(moonElev*.8),Math.sin(moonYaw)*Math.cos(moonElev*.8),Math.sin(moonElev*.8)+.08];
 if(dl.dark>.25)drawSkyBody3d(moonDir,'#e8eef8','rgba(200,220,255,.20)',9);
 const cloudA=(1-dl.dark*.75)*.52;
 for(let i=0;i<8;i++){
  const x=((i*211+_time3d*(4+i*.7))%(VW+280))-140,y=16+((i*47)%82),s=.7+h3d(i,9)*.8;
  X.fillStyle=dl.warm>.08?'rgba(255,220,190,'+cloudA+')':'rgba(255,255,255,'+cloudA+')';
  X.beginPath();X.ellipse(x,y,34*s,10*s,0,0,6.283);X.ellipse(x+24*s,y+3*s,26*s,8*s,0,0,6.283);X.ellipse(x-24*s,y+4*s,22*s,7*s,0,0,6.283);X.fill();
 }
 const fogG=X.createLinearGradient(0,VH*.48,0,VH);fogG.addColorStop(0,'rgba(255,255,255,0)');fogG.addColorStop(1,dl.dark>.45?'rgba(20,28,44,.20)':'rgba(220,240,250,.18)');X.fillStyle=fogG;X.fillRect(0,VH*.48,VW,VH*.52);
}
function render3dCanvasFallback(){
 const _t0=performance.now();
 shake*=.85;_time3d=_t0/1000;update3dCamera();_faces3d.length=0;_faceCount3d=0;_faceSeq3d=0;
 const dl=dayLight();
 drawSky3d(dl);
 const ptx=Math.floor(P.x/T),pty=Math.floor(P.y/T),R3=16;
 for(let ty=Math.max(0,pty-R3);ty<=Math.min(MH-1,pty+R3);ty++)for(let tx=Math.max(0,ptx-R3);tx<=Math.min(MW-1,ptx+R3);tx++){
  const dx=tx-ptx,dy=ty-pty;if(dx*dx+dy*dy>(R3+1)*(R3+1))continue;
  if(!project3dInto(tx*T+16,ty*T+16,0,_cullP3d))continue;const c=_cullP3d;if(c[2]>1300)continue;if(c[0]<-260||c[0]>VW+260||c[1]<-300||c[1]>VH+200)continue;
  addGround3d(tx,ty);addTileObject3d(tx,ty);
 }
 for(const pk of Pk){const c=project3d(pk.x,pk.y,10);if(!c||c[0]<-40||c[0]>VW+40||c[1]<-40||c[1]>VH+40)continue;const col=pk.kind==='hp'||pk.kind==='med2'?'#f0f0f0':pk.kind==='ammo'?'#d9b13b':pk.kind==='coffee'?'#2a5a3a':'#c8a86a';addShadow3d(pk.x+3,pk.y+3,8,6);addBox3d(pk.x-5,pk.y-5,4,pk.x+5,pk.y+5,13,shade3d(col,.2),col,shade3d(col,-.3),pk.kind==='ammo'?'metal':'crate',seed3d(Math.round(pk.x),Math.round(pk.y),3))}
 for(const lp of logPiles){const c=project3d(lp.x,lp.y,8);if(!c||c[0]<-40||c[0]>VW+40||c[1]<-40||c[1]>VH+40)continue;addShadow3d(lp.x+4,lp.y+4,13,9);addBox3d(lp.x-11,lp.y-6,2,lp.x+11,lp.y+6,9,'#b88644','#8a5f30','#6b4423','wood',seed3d(Math.round(lp.x),Math.round(lp.y),4),{topTex:'woodTop'});addBox3d(lp.x-9,lp.y-4,9,lp.x+9,lp.y+4,14,'#a8763a','#7a5a2a','#5a4020','wood',seed3d(Math.round(lp.x),Math.round(lp.y),5),{topTex:'woodTop'})}
 for(const z of Z){if(z.dead)continue;const c=project3d(z.x,z.y,24);if(!c||c[0]<-90||c[0]>VW+90||c[1]<-120||c[1]>VH+90)continue;addPerson3d(z,false)}
 if(!P.dead)addPerson3d(P,true);else addShadow3d(P.x+5,P.y+4,16,12);
 drawFaces3d();
 for(const b of Bu){const a=project3d(b.x,b.y,34),c=project3d(b.x-b.vx*.025,b.y-b.vy*.025,34);if(a&&c){X.save();X.strokeStyle='rgba(255,220,90,.35)';X.lineWidth=3;X.beginPath();X.moveTo(c[0],c[1]);X.lineTo(a[0],a[1]);X.stroke();X.strokeStyle='#fff3b0';X.lineWidth=1.4;X.beginPath();X.moveTo(c[0],c[1]);X.lineTo(a[0],a[1]);X.stroke();X.restore()}}
 for(const s of Sp){const a=project3d(s.x,s.y,30);if(a){X.fillStyle='rgba(122,184,58,.35)';X.beginPath();X.arc(a[0],a[1],6,0,6.283);X.fill();X.fillStyle='#7ab83a';X.beginPath();X.arc(a[0],a[1],3.4,0,6.283);X.fill()}}
 for(const o of Bo){const a=project3d(o.x,o.y,30);if(a){const g=X.createRadialGradient(a[0],a[1],1,a[0],a[1],13);g.addColorStop(0,'rgba(255,209,102,.85)');g.addColorStop(1,'rgba(232,116,44,0)');X.fillStyle=g;X.fillRect(a[0]-13,a[1]-13,26,26);X.fillStyle='#e8742c';X.fillRect(Math.round(a[0])-5,Math.round(a[1])-5,10,10)}}
 for(const p of Pa){const a=project3d(p.x,p.y,18);if(a){X.globalAlpha=Math.max(.15,Math.min(1,(p.l||.3)*2.4));X.fillStyle=p.c;X.fillRect(Math.round(a[0]),Math.round(a[1]),Math.max(1,p.s),Math.max(1,p.s));X.globalAlpha=1}}
 if(Dm.length){X.font='8px "Press Start 2P",monospace';X.textAlign='center';for(const d of Dm){const a=project3d(d.x,d.y,58);if(!a)continue;X.fillStyle='rgba(0,0,0,.65)';X.fillText(d.n,a[0]+1,a[1]+1);X.fillStyle='rgba(255,209,102,'+Math.min(1,d.l/.3)+')';X.fillText(d.n,a[0],a[1])}}
 if(weather==='rain'){X.fillStyle='rgba(50,60,80,.13)';X.fillRect(0,0,VW,VH);X.strokeStyle='rgba(154,200,240,.55)';X.lineWidth=1;X.beginPath();for(const w of Wx){const x=((w.x%VW)+VW)%VW,y=((w.y%VH)+VH)%VH;X.moveTo(x,y);X.lineTo(x-2,y+7)}X.stroke()}
 else if(weather==='snow'){X.fillStyle='rgba(240,240,240,.75)';for(const w of Wx){const x=((w.x%VW)+VW)%VW,y=((w.y%VH)+VH)%VH;X.fillRect(x,y,2,2)}}
 if(dl.warm>.03){X.fillStyle='rgba(255,150,60,'+(dl.warm*.10)+')';X.fillRect(0,0,VW,VH)}
 if(dl.dark>0.02){X.fillStyle='rgba(8,6,18,'+(dl.dark*.36)+')';X.fillRect(0,0,VW,VH)}
 if(P.lamp&&P.lampOn!==0){const a=project3d(P.x+Math.cos(aim)*70,P.y+Math.sin(aim)*70,28);if(a){const g=X.createRadialGradient(a[0],a[1],4,a[0],a[1],120);g.addColorStop(0,'rgba(255,220,120,.22)');g.addColorStop(1,'rgba(255,220,120,0)');X.fillStyle=g;X.fillRect(0,0,VW,VH)}}
 if(P.fl>0){const a=project3d(P.x+Math.cos(aim)*26,P.y+Math.sin(aim)*26,34);if(a){X.fillStyle='rgba(255,243,176,.85)';X.fillRect(Math.round(a[0])-4,Math.round(a[1])-4,8,8)}}
 const vkey=VW+'x'+VH;if(_vigKey3d!==vkey){_vigKey3d=vkey;const vg=X.createRadialGradient(VW/2,VH/2,Math.min(VW,VH)*.34,VW/2,VH/2,Math.max(VW,VH)*.72);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.18)');_vigGrad3d=vg}X.fillStyle=_vigGrad3d;X.fillRect(0,0,VW,VH);
 drawBuildGhost3d();
 if(st==='dying'||st==='dead'){const ga=st==='dying'?Math.min(0.5,deathT/deathDelay*0.5):0.5;X.fillStyle='rgba(120,120,125,'+ga+')';X.fillRect(0,0,VW,VH)}
 if(flash>0){X.fillStyle='rgba(255,255,255,'+(flash*.5)+')';X.fillRect(0,0,VW,VH)}
 const cx=VW/2,cy=VH/2;R(cx-8,cy-1,6,2,'rgba(0,0,0,.55)');R(cx+3,cy-1,6,2,'rgba(0,0,0,.55)');R(cx-1,cy-8,2,6,'rgba(0,0,0,.55)');R(cx-1,cy+3,2,6,'rgba(0,0,0,.55)');R(cx-7,cy,5,2,'#fff');R(cx+3,cy,5,2,'#fff');R(cx,cy-7,2,5,'#fff');R(cx,cy+3,2,5,'#fff');
 updateHudDom3d();
 _perf3d.ms=performance.now()-_t0;_perf3d.avg=_perf3d.avg?_perf3d.avg*.9+_perf3d.ms*.1:_perf3d.ms;_perf3d.faces=_faceCount3d;_perf3d.detail=_detailCount3d;
}
/* ---------- PILOTO 3D PRIMERA PERSONA WebGL2 ----------
   Render voxel con atlas, luz direccional, sombras y viewmodel.
   Lee el mismo mundo 2D; no cambia lógica, IA, daño ni guardado. */
const GL3D={ok:false,init:false,gl:null,canvas:null,prog:null,depthProg:null,skyProg:null,vao:null,depthVao:null,vbo:null,ibo:null,atlas:null,shadowTex:null,shadowFbo:null,loc:{},dloc:{},sloc:{},texIndex:{},lastT:0,fps:0};
try{window.__fp3d={webgl2:false,hand:false,shadow:false,ms:0,fps:0,faces:0,renderer:''}}catch(e){}
function gl3dShader(gl,type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s}
function gl3dProgram(gl,vs,fs){const p=gl.createProgram();gl.attachShader(p,gl3dShader(gl,gl.VERTEX_SHADER,vs));gl.attachShader(p,gl3dShader(gl,gl.FRAGMENT_SHADER,fs));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));return p}
function gl3dAtlas(gl){
 const names=['grass','dirt','sand','stone','water','wood','woodTop','door','leaf','trunk','crate','metal','barrel','barrelTop','rock','tile','path','skin','cloth','hair','fruit','lamp','floorWood','woodCracked','plain'];
 names.forEach((n,i)=>GL3D.texIndex[n]=i);
 const c=document.createElement('canvas');c.width=512;c.height=512;const g=c.getContext('2d');g.imageSmoothingEnabled=false;
 const px=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h)};
 names.forEach((name,i)=>{
  const ox=(i%8)*64,oy=Math.floor(i/8)*64,seed=1000+i*97;
  px(ox,oy,64,64,'#f4f4f4');
  for(let k=0;k<90;k++){const x=ox+Math.floor(h3d(seed,k*3)*64),y=oy+Math.floor(h3d(seed,k*3+1)*64),s=2+Math.floor(h3d(seed,k*3+2)*5);px(x,y,s,s,k%3?'rgba(0,0,0,.13)':'rgba(255,255,255,.20)')}
  g.strokeStyle='rgba(0,0,0,.22)';g.lineWidth=2;g.strokeRect(ox+1,oy+1,62,62);
  if(name==='grass'||name==='leaf'){g.strokeStyle='rgba(0,0,0,.18)';for(let k=0;k<18;k++){const x=ox+4+h3d(seed,300+k)*56,y=oy+8+h3d(seed,400+k)*48;g.beginPath();g.moveTo(x,y);g.lineTo(x+(h3d(seed,500+k)-.5)*5,y-7);g.stroke()}}
  if(name==='wood'||name==='floorWood'||name==='woodCracked'||name==='door'){g.strokeStyle='rgba(0,0,0,.30)';for(const yy of [16,32,48]){g.beginPath();g.moveTo(ox,oy+yy);g.lineTo(ox+64,oy+yy);g.stroke()}g.strokeStyle='rgba(255,255,255,.16)';for(let k=0;k<8;k++){const y=oy+5+h3d(seed,600+k)*54;g.beginPath();g.moveTo(ox+4,y);g.lineTo(ox+28+h3d(seed,700+k)*28,y);g.stroke()}}
  if(name==='door'){g.strokeStyle='rgba(0,0,0,.38)';g.beginPath();g.moveTo(ox+6,oy+58);g.lineTo(ox+58,oy+6);g.stroke()}
  if(name==='woodTop'||name==='barrelTop'){g.strokeStyle='rgba(0,0,0,.30)';g.strokeRect(ox+10,oy+10,44,44);g.strokeRect(ox+20,oy+20,24,24)}
  if(name==='crate'){g.strokeStyle='rgba(0,0,0,.36)';g.strokeRect(ox+6,oy+6,52,52);g.beginPath();g.moveTo(ox+6,oy+6);g.lineTo(ox+58,oy+58);g.moveTo(ox+58,oy+6);g.lineTo(ox+6,oy+58);g.stroke()}
  if(name==='metal'){g.fillStyle='rgba(0,0,0,.35)';for(const p of [[10,10],[50,10],[10,50],[50,50]])g.fillRect(ox+p[0],oy+p[1],4,4);g.strokeStyle='rgba(255,255,255,.22)';g.beginPath();g.moveTo(ox+8,oy+56);g.lineTo(ox+56,oy+8);g.stroke()}
  if(name==='barrel'){g.fillStyle='rgba(0,0,0,.34)';g.fillRect(ox,oy+10,64,6);g.fillRect(ox,oy+30,64,6);g.fillRect(ox,oy+50,64,6)}
  if(name==='water'){g.strokeStyle='rgba(255,255,255,.42)';for(let k=0;k<5;k++){const y=oy+8+k*12;g.beginPath();g.moveTo(ox+4,y);g.lineTo(ox+28,y+3);g.lineTo(ox+60,y-2);g.stroke()}}
  if(name==='stone'||name==='rock'||name==='tile'){g.strokeStyle='rgba(0,0,0,.24)';g.beginPath();g.moveTo(ox+8,oy+48);g.lineTo(ox+28,oy+28);g.lineTo(ox+48,oy+36);g.stroke();if(name==='tile'){g.beginPath();g.moveTo(ox+32,oy);g.lineTo(ox+32,oy+64);g.moveTo(ox,oy+32);g.lineTo(ox+64,oy+32);g.stroke()}}
  if(name==='trunk'){g.strokeStyle='rgba(0,0,0,.28)';for(const xx of [16,32,48]){g.beginPath();g.moveTo(ox+xx,oy);g.lineTo(ox+xx,oy+64);g.stroke()}}
  if(name==='cloth'||name==='hair'){g.strokeStyle='rgba(0,0,0,.16)';for(const yy of [14,32,50]){g.beginPath();g.moveTo(ox,oy+yy);g.lineTo(ox+64,oy+yy);g.stroke()}}
  if(name==='lamp'){px(ox+18,oy+18,28,28,'rgba(255,255,220,.75)')}
 });
 const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return tex;
}
function gl3dInit(){
 if(GL3D.init)return GL3D.ok;GL3D.init=true;
 try{
  const canvas=$('glc');if(!canvas)return false;
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:true,stencil:false,powerPreference:'high-performance'});
  if(!gl)return false;GL3D.gl=gl;GL3D.canvas=canvas;
  const vs=`#version 300 es
layout(location=0) in vec3 aPos;layout(location=1) in vec3 aNormal;layout(location=2) in vec2 aUv;layout(location=3) in vec3 aColor;layout(location=4) in vec2 aMisc;
uniform mat4 uMVP;uniform mat4 uLightMVP;out vec3 vN;out vec2 vUv;out vec3 vCol;out vec2 vMisc;out vec3 vWorld;out vec4 vLightPos;
void main(){vN=aNormal;vUv=aUv;vCol=aColor;vMisc=aMisc;vWorld=aPos;vLightPos=uLightMVP*vec4(aPos,1.0);gl_Position=uMVP*vec4(aPos,1.0);}`;
  const fs=`#version 300 es
precision highp float;in vec3 vN;in vec2 vUv;in vec3 vCol;in vec2 vMisc;in vec3 vWorld;in vec4 vLightPos;out vec4 outColor;
uniform sampler2D uAtlas;uniform sampler2D uShadow;uniform vec3 uCam;uniform vec3 uSunDir;uniform vec3 uSunColor;uniform vec3 uSkyColor;uniform vec3 uGroundColor;uniform vec3 uFogColor;uniform float uFogDensity;uniform float uAmbient;uniform float uShadowStrength;uniform vec2 uRes;uniform float uTime;
float shadowFactor(vec3 n){if(uShadowStrength<=0.001)return 1.0;vec3 p=vLightPos.xyz/vLightPos.w;p=p*0.5+0.5;if(p.x<0.0||p.x>1.0||p.y<0.0||p.y>1.0||p.z>1.0)return 1.0;float bias=max(0.0022*(1.0-max(dot(n,uSunDir),0.0)),0.0006);vec2 texel=vec2(1.0/512.0);float s=0.0;s+=p.z-bias>texture(uShadow,p.xy).r?0.0:1.0;s+=p.z-bias>texture(uShadow,p.xy+vec2(texel.x,0.0)).r?0.0:1.0;s+=p.z-bias>texture(uShadow,p.xy+vec2(0.0,texel.y)).r?0.0:1.0;s+=p.z-bias>texture(uShadow,p.xy+texel).r?0.0:1.0;s*=0.25;return mix(1.0,s,uShadowStrength);}
void main(){vec3 n=normalize(vN);vec4 tex=texture(uAtlas,vUv);vec3 base=tex.rgb*vCol;float ao=clamp(vMisc.x,0.0,1.0);float specAmt=vMisc.y;vec3 viewDir=normalize(uCam-vWorld);float diff=max(dot(n,uSunDir),0.0);vec3 hemi=mix(uGroundColor,uSkyColor,n.y*0.5+0.5);float sh=shadowFactor(n);vec3 col=base*(hemi*uAmbient+uSunColor*diff*sh);col*=1.0-ao*0.42;if(specAmt>0.01&&specAmt<2.0){vec3 hv=normalize(uSunDir+viewDir);float sp=pow(max(dot(n,hv),0.0),48.0)*specAmt;col+=uSunColor*sp*sh;}if(specAmt>=2.0)col+=base*(specAmt-1.0);float dist=length(uCam-vWorld);float fog=1.0-exp(-uFogDensity*uFogDensity*dist*dist);col=mix(col,uFogColor,clamp(fog,0.0,0.92));col*=1.03;vec2 q=gl_FragCoord.xy/uRes;float vig=smoothstep(0.98,0.42,distance(q,vec2(0.5)));col*=mix(0.86,1.0,vig);outColor=vec4(col,tex.a);}`;
  GL3D.prog=gl3dProgram(gl,vs,fs);
  GL3D.depthProg=gl3dProgram(gl,`#version 300 es
layout(location=0) in vec3 aPos;uniform mat4 uMVP;void main(){gl_Position=uMVP*vec4(aPos,1.0);}`,`#version 300 es
precision highp float;out vec4 o;void main(){o=vec4(1.0);}`);
  GL3D.skyProg=gl3dProgram(gl,`#version 300 es
layout(location=0) in vec2 aP;out vec2 vUv;void main(){vUv=aP*0.5+0.5;gl_Position=vec4(aP,0.999,1.0);}`,`#version 300 es
precision highp float;in vec2 vUv;out vec4 o;uniform float uDark;uniform float uWarm;uniform vec2 uSunPos;uniform vec2 uMoonPos;uniform float uTime;uniform float uYaw;uniform float uCave;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
void main(){vec3 top=mix(vec3(0.32,0.62,0.94),vec3(0.04,0.07,0.16),uDark);vec3 mid=mix(vec3(0.72,0.90,0.98),vec3(0.14,0.20,0.32),uDark);vec3 hor=mix(vec3(0.86,0.93,0.82),vec3(0.22,0.28,0.24),uDark);if(uWarm>0.03){mid=mix(mid,vec3(0.98,0.66,0.42),uWarm*0.55);hor=mix(hor,vec3(0.98,0.78,0.52),uWarm*0.45);}vec3 col=mix(hor,mid,smoothstep(0.0,0.55,vUv.y));col=mix(col,top,smoothstep(0.5,1.0,vUv.y));if(uCave>0.5){o=vec4(vec3(0.05,0.04,0.03),1.0);return;}float sunD=distance(vUv*vec2(1.7,1.0),uSunPos*vec2(1.7,1.0));col+=vec3(1.0,0.78,0.32)*smoothstep(0.16,0.0,sunD)*0.55;col+=vec3(1.0,0.86,0.42)*smoothstep(0.045,0.0,sunD);float moonD=distance(vUv*vec2(1.7,1.0),uMoonPos*vec2(1.7,1.0));col+=vec3(0.85,0.90,1.0)*smoothstep(0.05,0.0,moonD)*uDark;vec2 cp=vec2(vUv.x*7.0+uYaw*1.7+uTime*0.018,vUv.y*3.2);float cl=noise(cp);float cloud=smoothstep(0.58,0.82,cl)*smoothstep(0.18,0.55,vUv.y)*(1.0-uDark*0.65);col=mix(col,vec3(1.0),cloud*0.42);if(uDark>0.25){vec2 sp=floor(vUv*vec2(180.0,100.0));float st=step(0.992,hash(sp))*uDark;col+=vec3(st);}o=vec4(col,1.0);}`);
  for(const n of ['uMVP','uLightMVP','uAtlas','uShadow','uCam','uSunDir','uSunColor','uSkyColor','uGroundColor','uFogColor','uFogDensity','uAmbient','uShadowStrength','uRes','uTime'])GL3D.loc[n]=gl.getUniformLocation(GL3D.prog,n);
  GL3D.dloc.uMVP=gl.getUniformLocation(GL3D.depthProg,'uMVP');
  for(const n of ['uDark','uWarm','uSunPos','uMoonPos','uTime','uYaw','uCave'])GL3D.sloc[n]=gl.getUniformLocation(GL3D.skyProg,n);
  GL3D.atlas=gl3dAtlas(gl);
  GL3D.vbo=gl.createBuffer();GL3D.ibo=gl.createBuffer();
  GL3D.vao=gl.createVertexArray();gl.bindVertexArray(GL3D.vao);gl.bindBuffer(gl.ARRAY_BUFFER,GL3D.vbo);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,GL3D.ibo);
  const stride=13*4;gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,stride,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,stride,3*4);gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,2,gl.FLOAT,false,stride,6*4);gl.enableVertexAttribArray(3);gl.vertexAttribPointer(3,3,gl.FLOAT,false,stride,8*4);gl.enableVertexAttribArray(4);gl.vertexAttribPointer(4,2,gl.FLOAT,false,stride,11*4);
  GL3D.depthVao=gl.createVertexArray();gl.bindVertexArray(GL3D.depthVao);gl.bindBuffer(gl.ARRAY_BUFFER,GL3D.vbo);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,GL3D.ibo);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,stride,0);
  GL3D.skyVao=gl.createVertexArray();gl.bindVertexArray(GL3D.skyVao);const sb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,sb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  GL3D.shadowTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,GL3D.shadowTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,512,512,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  GL3D.shadowFbo=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,GL3D.shadowFbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,GL3D.shadowTex,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  GL3D.ok=true;try{window.__fp3d.webgl2=true;window.__fp3d.shadow=true;window.__fp3d.renderer=gl.getParameter(gl.RENDERER)}catch(e){}
  return true;
 }catch(e){try{window.__fp3d.webgl2=false;window.__fp3d.error=String(e&&e.message||e)}catch(err){}return false}
}
function m4Identity(){return[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]}
function m4Mul(a,b){const o=new Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s}return o}
function m4Persp(fov,asp,n,f){const t=1/Math.tan(fov/2),o=new Array(16).fill(0);o[0]=t/asp;o[5]=t;o[10]=(f+n)/(n-f);o[11]=-1;o[14]=2*f*n/(n-f);return o}
function m4Ortho(l,r,b,t,n,f){const o=m4Identity();o[0]=2/(r-l);o[5]=2/(t-b);o[10]=-2/(f-n);o[12]=-(r+l)/(r-l);o[13]=-(t+b)/(t-b);o[14]=-(f+n)/(f-n);return o}
function vNorm(v){const l=Math.hypot(v[0],v[1],v[2])||1;return[v[0]/l,v[1]/l,v[2]/l]}
function vCross(a,b){return[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
function vDot(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]}
function m4ViewFromBasis(eye,R,U,F){return[R[0],U[0],-F[0],0,R[1],U[1],-F[1],0,R[2],U[2],-F[2],0,-vDot(R,eye),-vDot(U,eye),vDot(F,eye),1]}
function m4LookAt(eye,center,up){const z=vNorm([eye[0]-center[0],eye[1]-center[1],eye[2]-center[2]]);const x=vNorm(vCross(up,z));const y=vCross(z,x);return[x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-vDot(x,eye),-vDot(y,eye),-vDot(z,eye),1]}
function glRgb(col){const c=_rgb3d(col);return[c[0]/255,c[1]/255,c[2]/255]}
function glUv(tex){const i=GL3D.texIndex[tex]===undefined?GL3D.texIndex.plain:GL3D.texIndex[tex];const cx=i%8,ry=Math.floor(i/8),e=.004;return[cx/8+e,1-(ry+1)/8+e,(cx+1)/8-e,1-ry/8-e]}
const _gVerts=[],_gIdx=[],_gwVerts=[],_gwIdx=[];
function gQuad(arr,idx,pts,normal,tex,tint,ao,spec){
 const uv=glUv(tex),base=arr.length/13,col=typeof tint==='string'?glRgb(tint):tint;
 const n=[normal[0],normal[2],normal[1]];
 const uvs=[[uv[0],uv[1]],[uv[2],uv[1]],[uv[2],uv[3]],[uv[0],uv[3]]];
 for(let i=0;i<4;i++){const p=pts[i];arr.push(p[0]/T,p[2]/T,p[1]/T,n[0],n[1],n[2],uvs[i][0],uvs[i][1],col[0],col[1],col[2],ao||0,spec||0)}
 idx.push(base,base+1,base+2,base,base+2,base+3);
}
function gBox(x0,y0,z0,x1,y1,z1,top,side,dark,topTex,sideTex,ao,spec){
 gQuad(_gVerts,_gIdx,[[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],[0,0,1],topTex,top,ao,spec);
 gQuad(_gVerts,_gIdx,[[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]],[0,-1,0],sideTex,dark,ao,spec);
 gQuad(_gVerts,_gIdx,[[x1,y1,z0],[x0,y1,z0],[x0,y1,z1],[x1,y1,z1]],[0,1,0],sideTex,side,ao,spec);
 gQuad(_gVerts,_gIdx,[[x0,y1,z0],[x0,y0,z0],[x0,y0,z1],[x0,y1,z1]],[-1,0,0],sideTex,dark,ao,spec);
 gQuad(_gVerts,_gIdx,[[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[x1,y0,z1]],[1,0,0],sideTex,side,ao,spec);
}
function gOrientedBox(cx,cy,z0,w,d,h,ang,top,side,dark,tex,ao,spec){
 const fx=Math.cos(ang),fy=Math.sin(ang),rx=-Math.sin(ang),ry=Math.cos(ang),hw=w/2,hd=d/2,z1=z0+h;
 const C=(sr,sf,z)=>[cx+rx*sr+fx*sf,cy+ry*sr+fy*sf,z];
 gQuad(_gVerts,_gIdx,[C(-hw,-hd,z1),C(hw,-hd,z1),C(hw,hd,z1),C(-hw,hd,z1)],[0,0,1],tex,top,ao,spec);
 gQuad(_gVerts,_gIdx,[C(hw,hd,z0),C(-hw,hd,z0),C(-hw,hd,z1),C(hw,hd,z1)],[fx,fy,0],tex,side,ao,spec);
 gQuad(_gVerts,_gIdx,[C(-hw,-hd,z0),C(hw,-hd,z0),C(hw,-hd,z1),C(-hw,-hd,z1)],[-fx,-fy,0],tex,dark,ao,spec);
 gQuad(_gVerts,_gIdx,[C(hw,-hd,z0),C(hw,hd,z0),C(hw,hd,z1),C(hw,-hd,z1)],[rx,ry,0],tex,side,ao,spec);
 gQuad(_gVerts,_gIdx,[C(-hw,hd,z0),C(-hw,-hd,z0),C(-hw,-hd,z1),C(-hw,hd,z1)],[-rx,-ry,0],tex,dark,ao,spec);
}
function gGround(tx,ty){
 const t=M[ty][tx],h=tileHeight3d(t),x0=tx*T,y0=ty*T,x1=x0+T,y1=y0+T,seed=seed3d(tx,ty,t),info=groundInfo3d(tx,ty,t),water=isWater3d(t);
 let ao=0;const dirs=[[0,-1],[0,1],[-1,0],[1,0]];
 for(const d of dirs){const nx=tx+d[0],ny=ty+d[1];if(nx<0||ny<0||nx>=MW||ny>=MH)continue;const nt=M[ny][nx];if(isTall3d(nt)||tileHeight3d(nt)>h)ao=Math.max(ao,.32)}
 if(water){gQuad(_gVerts,_gIdx,[[x0,y0,h-7],[x1,y0,h-7],[x1,y1,h-7],[x0,y1,h-7]],[0,0,1],'dirt','#173a52',.35,0);gQuad(_gwVerts,_gwIdx,[[x0,y0,h],[x1,y0,h],[x1,y1,h],[x0,y1,h]],[0,0,1],'water',info.col,.05,1.15)}
 else gQuad(_gVerts,_gIdx,[[x0,y0,h],[x1,y0,h],[x1,y1,h],[x0,y1,h]],[0,0,1],info.tex,info.col,ao,info.tex==='water'?1:0);
 const sideTex=info.tex==='sand'?'sand':info.tex==='stone'||info.tex==='tile'?'stone':'dirt';
 for(const d of dirs){const nx=tx+d[0],ny=ty+d[1];if(nx<0||ny<0||nx>=MW||ny>=MH)continue;const nh=tileHeight3d(M[ny][nx]);if(nh>=h)continue;
  if(d[1]===-1)gQuad(_gVerts,_gIdx,[[x0,y0,nh],[x1,y0,nh],[x1,y0,h],[x0,y0,h]],[0,-1,0],sideTex,info.side,.25,0);
  else if(d[1]===1)gQuad(_gVerts,_gIdx,[[x1,y1,nh],[x0,y1,nh],[x0,y1,h],[x1,y1,h]],[0,1,0],sideTex,info.side,.25,0);
  else if(d[0]===-1)gQuad(_gVerts,_gIdx,[[x0,y1,nh],[x0,y0,nh],[x0,y0,h],[x0,y1,h]],[-1,0,0],sideTex,info.side,.25,0);
  else gQuad(_gVerts,_gIdx,[[x1,y0,nh],[x1,y1,nh],[x1,y1,h],[x1,y0,h]],[1,0,0],sideTex,info.side,.25,0);}
 if(!inCave&&(t===0||t===6||t===41)){const ptx=Math.floor(P.x/T),pty=Math.floor(P.y/T),dx=tx-ptx,dy=ty-pty;if(dx*dx+dy*dy<=64&&h3d(seed,700)<.55){const x=tx*T+7+h3d(seed,710)*18,y=ty*T+8+h3d(seed,711)*17,hh=8+h3d(seed,712)*8;gBox(x-2,y-2,0,x+2,y+2,hh,'#7ab84a','#4f8a34','#2f5a22','leaf','leaf',.15,0)}}
}
function gTree(tx,ty,t){
 const cx=tx*T+16,cy=ty*T+16,seed=seed3d(tx,ty,t);let sp='roble';try{sp=t===30?'platano':treeSpecies(t,tx,ty)}catch(e){}
 const wood=(typeof TREE_WOOD!=='undefined'&&TREE_WOOD[sp])||'#6b4423';const leaf=sp==='jacaranda'?'#3a6a34':((typeof TREE_LEAF!=='undefined'&&TREE_LEAF[sp])||'#3f7a34');
 const leafD=shade3d(leaf,-.35),leafL=shade3d(leaf,.28),woodL=shade3d(wood,.22),woodD=shade3d(wood,-.35);
 if(t===33){gBox(cx-7,cy-7,0,cx+7,cy+7,88,leafL,leaf,leafD,'leaf','leaf',.12,0);gBox(cx-19,cy-4,44,cx-7,cy+4,58,leafL,leaf,leafD,'leaf','leaf',.12,0);gBox(cx+7,cy-4,34,cx+19,cy+4,48,leafL,leaf,leafD,'leaf','leaf',.12,0);return}
 gBox(cx-8,cy-8,0,cx+8,cy+8,10,woodL,wood,woodD,'trunk','trunk',.3,0);gBox(cx-5,cy-5,0,cx+5,cy+5,56,woodL,wood,woodD,'trunk','trunk',.18,0);gBox(cx-15,cy-3,42,cx-5,cy+3,50,woodL,wood,woodD,'trunk','trunk',.2,0);gBox(cx+5,cy-3,36,cx+15,cy+3,44,woodL,wood,woodD,'trunk','trunk',.2,0);
 const ox=(h3d(seed,10)-.5)*6,oy=(h3d(seed,11)-.5)*6;
 if(sp==='pino'||sp==='cipres'){gBox(cx-26,cy-26,44,cx+26,cy+26,62,leafL,leaf,leafD,'leaf','leaf',.22,0);gBox(cx-21,cy-21,62,cx+21,cy+21,82,leafL,leaf,leafD,'leaf','leaf',.16,0);gBox(cx-15,cy-15,82,cx+15,cy+15,100,leafL,leaf,leafD,'leaf','leaf',.1,0);gBox(cx-8,cy-8,100,cx+8,cy+8,116,leafL,leaf,leafD,'leaf','leaf',.05,0)}
 else if(sp==='palmera'||sp==='datilera'){gBox(cx-4,cy-4,50,cx+4,cy+4,82,woodL,wood,woodD,'trunk','trunk',.12,0);gBox(cx-30,cy-8,80,cx-6,cy+8,92,leafL,leaf,leafD,'leaf','leaf',.1,0);gBox(cx+6,cy-8,80,cx+30,cy+8,92,leafL,leaf,leafD,'leaf','leaf',.1,0);gBox(cx-8,cy-30,80,cx+8,cy-6,92,leafL,leaf,leafD,'leaf','leaf',.1,0);gBox(cx-8,cy+6,80,cx+8,cy+30,92,leafL,leaf,leafD,'leaf','leaf',.1,0);gBox(cx-12,cy-12,90,cx+12,cy+12,102,leafL,leaf,leafD,'leaf','leaf',.05,0)}
 else{gBox(cx-24+ox,cy-24+oy,50,cx+24+ox,cy+24+oy,86,leafL,leaf,leafD,'leaf','leaf',.2,0);gBox(cx-17-ox,cy-17-oy,86,cx+17-ox,cy+17-oy,106,leafL,leaf,leafD,'leaf','leaf',.1,0);gBox(cx-29,cy-11,64,cx-15,cy+11,82,leafL,leaf,leafD,'leaf','leaf',.16,0);gBox(cx+15,cy-11,64,cx+29,cy+11,82,leafL,leaf,leafD,'leaf','leaf',.16,0);gBox(cx-11,cy-29,64,cx+11,cy-15,82,leafL,leaf,leafD,'leaf','leaf',.16,0);gBox(cx-11,cy+15,64,cx+11,cy+29,82,leafL,leaf,leafD,'leaf','leaf',.16,0)}
 try{if(fruitReady(tx,ty)){const fc=FRUIT_COLOR[fruitOf(tx,ty)]||'#c8283c';gBox(cx-19,cy-21,72,cx-13,cy-15,79,shade3d(fc,.2),fc,shade3d(fc,-.3),'fruit','fruit',0,.2);gBox(cx+10,cy+12,76,cx+16,cy+18,83,shade3d(fc,.2),fc,shade3d(fc,-.3),'fruit','fruit',0,.2)}}catch(e){}
}
function gTileObject(tx,ty){
 const t=M[ty][tx],x0=tx*T,y0=ty*T,x1=x0+T,y1=y0+T,cx=x0+16,cy=y0+16,seed=seed3d(tx,ty,t);
 if(TREE_TILES.includes(t)){gTree(tx,ty,t);return}
 if(t===90){gBox(x0,y0,0,x1,y1,72,'#a8763a','#8a5f30','#5a3a1c','woodTop',wallTex3d(tx,ty),.18,0);gBox(x0+2,y0+2,72,x1-2,y1-2,78,'#b88644','#96683a','#6b4423','woodTop','woodTop',.05,0);return}
 if(t===92){gBox(x0+2,y0+2,0,x0+8,y1-2,76,'#96683a','#6b4423','#4a2f14','wood','wood',.15,0);gBox(x1-8,y0+2,0,x1-2,y1-2,76,'#96683a','#6b4423','#4a2f14','wood','wood',.15,0);gBox(x0+2,y0+2,70,x1-2,y1-2,78,'#a8763a','#8a5f30','#5a3a1c','woodTop','woodTop',0,0);gBox(x0+8,y0+6,0,x1-8,y1-6,70,'#8a5f30','#6b4423','#4a2f14','door','door',.12,0);gBox(x1-12,cy-3,34,x1-7,cy+3,40,'#ffd166','#d9b13b','#8a6a1f','metal','metal',0,.5);return}
 if(t===93){gBox(x0+2,y0+2,0,x0+8,y1-2,76,'#96683a','#6b4423','#4a2f14','wood','wood',.15,0);gBox(x1-8,y0+2,0,x1-2,y1-2,76,'#96683a','#6b4423','#4a2f14','wood','wood',.15,0);gBox(x0+2,y0+2,70,x1-2,y1-2,78,'#a8763a','#8a5f30','#5a3a1c','woodTop','woodTop',0,0);gBox(x0+8,y0+4,0,x0+14,y1-4,70,'#8a5f30','#6b4423','#4a2f14','door','door',.12,0);return}
 if(t===91){gBox(x0+2,y0+8,0,x1-2,y1-8,10,'#96683a','#6b4423','#4a2f14','woodTop','wood',.2,0);return}
 if(t===4){gBox(x0+3,y0+3,0,x1-3,y1-3,26,'#a88442','#7a5a2a','#5a4020','crate','crate',.2,0);return}
 if(t===10){gBox(x0+3,y0+3,0,x1-3,y1-3,26,'#8a9aaa','#5a6a7a','#3a4a5a','metal','metal',.2,.45);return}
 if(t===17){gBox(x0+4,y0+4,0,x1-4,y1-4,22,'#d0aa72','#a8804a','#7a5a30','crate','crate',.2,0);return}
 if(t===18){gBox(x0+3,y0+3,0,x1-3,y1-3,26,'#687a42','#3a4a2a','#2a3a1a','metal','metal',.2,.3);return}
 if(t===5){const ox=(h3d(seed,1)-.5)*5,oy=(h3d(seed,2)-.5)*5;gBox(cx-12+ox,cy-10+oy,0,cx+12+ox,cy+10+oy,16,'#9a9a9a','#6f6f6f','#4a4a4a','rock','rock',.25,0);gBox(cx-7-ox,cy-7-oy,16,cx+7-ox,cy+7-oy,23,'#ababab','#7d7d7d','#5a5a5a','rock','rock',.12,0);return}
 if(t===9){gBox(cx-7,cy-7,0,cx+7,cy+7,8,'#c04040','#8a1c1c','#701010','barrel','barrel',.25,0);gBox(cx-9,cy-9,8,cx+9,cy+9,23,'#d04a4a','#a02020','#701010','barrel','barrel',.15,0);gBox(cx-7,cy-7,23,cx+7,cy+7,31,'#c04040','#8a1c1c','#701010','barrelTop','barrel',.08,.15);return}
 if(t===6){gBox(cx-10,cy-9,0,cx+10,cy+9,10,'#6a9a42','#3f7a34','#2a5a22','leaf','leaf',.2,0);gBox(cx-6,cy-6,10,cx+6,cy+6,15,'#7ab84a','#4f8a34','#2f5a22','leaf','leaf',.1,0);return}
 if(t===7){gBox(cx-2,cy-2,0,cx+2,cy+2,10,'#5a9a3a','#3f7a34','#2a5a22','leaf','leaf',.15,0);gBox(cx-6,cy-3,10,cx-1,cy+2,14,'#ffd166','#e8b83a','#b8862b','fruit','fruit',0,.2);gBox(cx+1,cy-3,10,cx+6,cy+2,14,'#ffd166','#e8b83a','#b8862b','fruit','fruit',0,.2);return}
 if(t===25||t===36){gBox(x0+2,y0+2,0,x1-2,y1-2,42,'#a8a89e','#7a7a72','#5a5a54','stone','stone',.25,0);gBox(x0+5,y0+5,42,x1-5,y1-5,48,'#b8b8ae','#8a8a82','#5a5a54','stone','stone',.1,0);return}
 if(t===26){gBox(cx-8,cy-8,0,cx+8,cy+8,8,'#a8a89e','#7a7a72','#5a5a54','stone','stone',.25,0);gBox(cx-6,cy-6,8,cx+6,cy+6,50,'#9a9a92','#7a7a72','#5a5a54','stone','stone',.18,0);gBox(cx-8,cy-8,50,cx+8,cy+8,58,'#b8b8ae','#8a8a82','#5a5a54','stone','stone',.08,0);return}
 if(t===27){gBox(cx-9,cy-9,0,cx+9,cy+9,62,'#b0b0a6','#8a8a82','#5a5a54','stone','stone',.2,0);gBox(cx-5,cy-5,62,cx+5,cy+5,70,'#c0c0b6','#9a9a92','#6a6a62','stone','stone',.08,0);return}
 if(t===28){gBox(cx-10,cy-10,0,cx+10,cy+10,96,'#efe6d4','#b8b0a0','#7a7466','stone','stone',.15,0);gBox(cx-7,cy-7,96,cx+7,cy+7,108,'#ffd166','#d9b13b','#8a6a1f','lamp','lamp',0,3);return}
 if(t===29){gBox(x0+2,y0+6,0,x1-2,y1-6,24,'#96683a','#6a4a2a','#4a2a1a','woodTop','wood',.2,0);return}
 if(t===35){gBox(x0+2,y0+4,0,x1-2,y1-4,38,'#8a9aaa','#5a6a7a','#3a4a5a','metal','metal',.2,.4);return}
 if(t===14||t===15||t===56||t===57||t===61||t===62||t===63){gBox(x0+2,y0+5,0,x1-2,y1-5,20,'#c8d8e8','#7a8a9a','#4a5a6a','metal','metal',.2,.35);gBox(x0+7,y0+8,20,x1-7,y1-8,30,'#e8f4fa','#9ab8c8','#5a7a8a','metal','metal',.1,.35);return}
 if(t===45){gBox(x0,y0+10,0,x1,y1-10,34,'#a8763a','#80572c','#5a3a1c','floorWood','wood',.15,0);return}
 if(t===46){gBox(x0,y0+10,0,x1,y1-10,34,'#aab6c0','#6a7a86','#3a4a54','stone','stone',.15,0);return}
 if(t===47){gBox(x0,y0+8,0,x1,y1-8,38,'#c4744e','#9a4a32','#6a2f1e','tile','tile',.15,0);return}
 if(t===51){gBox(cx-2,cy-2,0,cx+2,cy+2,62,'#9a9a9a','#5a5a5a','#3a3a3a','metal','metal',.15,.4);gBox(cx-6,cy-6,62,cx+6,cy+6,72,'#ffd166','#d9b13b','#8a6a1f','lamp','lamp',0,3);return}
 if(t===52){gBox(x0+4,y0+10,0,x1-4,y1-10,14,'#b88644','#80572c','#5a3a1c','woodTop','wood',.2,0);return}
 if(t===53){gBox(x0+4,y0+4,0,x1-4,y1-4,14,'#6a9a42','#3f7a34','#2a5a22','leaf','leaf',.2,0);return}
 if(t===64){gBox(cx-3,cy-3,0,cx+3,cy+3,58,'#9a9a9a','#5a5a5a','#3a3a3a','metal','metal',.15,.4);gBox(x0+3,y0+10,58,x1-3,y1-10,78,'#e8d8a8','#c8b078','#8a7a4a','crate','crate',.08,0);return}
 if(t===65){gBox(cx-6,cy-6,0,cx+6,cy+6,20,'#f06a5a','#c8283c','#7a1010','fruit','fruit',.15,.2);return}
 if(inCave&&!WALK_T.includes(t)){gBox(x0,y0,0,x1,y1,64,'#6f675c','#554e44','#38322a','stone','stone',.3,0);return}
 if(t>=2&&!WALK_T.includes(t))gBox(x0+3,y0+3,0,x1-3,y1-3,30,'#9a8a6a','#6a5a3a','#4a3a22','stone','stone',.25,0);
}
function gPerson(e,isP){
 if(isP)return;
 const ang=e.faceA!==undefined?e.faceA:Math.atan2(P.y-e.y,P.x-e.x);
 const scale=e.t===5?1.55:e.t===3?1.25:e.t===2?1.15:1;
 const skin=e.t===1?'#c9b79a':e.t===4?'#b8d86a':'#8fa87a';
 const shirt=e.t===1?'#8a2e2e':e.t===4?'#7a9a2a':e.t===6?'#a85a2a':'#4d5a55';
 const pants='#3a3340',hair='#2a2a24',fx=Math.cos(ang),fy=Math.sin(ang),rx=-Math.sin(ang),ry=Math.cos(ang),ph=e.ph||0,sw=Math.sin(ph)*3.2*scale,bob=Math.abs(Math.sin(ph))*1.4*scale;
 const legL=Math.max(0,Math.sin(ph))*3*scale,legR=Math.max(0,-Math.sin(ph))*3*scale;
 gOrientedBox(e.x-rx*5*scale+fx*sw,e.y-ry*5*scale+fy*sw,legL,7*scale,8*scale,15*scale-legL,ang,shade3d(pants,.2),pants,shade3d(pants,-.3),'cloth',.18,0);
 gOrientedBox(e.x+rx*5*scale-fx*sw,e.y+ry*5*scale-fy*sw,legR,7*scale,8*scale,15*scale-legR,ang,shade3d(pants,.2),pants,shade3d(pants,-.3),'cloth',.18,0);
 gOrientedBox(e.x,e.y,15*scale+bob,17*scale,10*scale,20*scale,ang,shade3d(shirt,.25),shirt,shade3d(shirt,-.32),'cloth',.12,0);
 gOrientedBox(e.x-rx*11*scale+fx*9*scale,e.y-ry*11*scale+fy*9*scale,23*scale+bob,6*scale,19*scale,6*scale,ang,shade3d(skin,.15),skin,shade3d(skin,-.3),'skin',.12,0);
 gOrientedBox(e.x+rx*11*scale+fx*9*scale,e.y+ry*11*scale+fy*9*scale,23*scale+bob,6*scale,19*scale,6*scale,ang,shade3d(skin,.15),skin,shade3d(skin,-.3),'skin',.12,0);
 gOrientedBox(e.x,e.y,35*scale+bob,13*scale,12*scale,13*scale,ang,shade3d(skin,.2),skin,shade3d(skin,-.3),'skin',.08,0);
 const eye=e.t===5?'#ffdf6a':'#d8e8b0';
 gOrientedBox(e.x+fx*6.4*scale-rx*3.2*scale,e.y+fy*6.4*scale-ry*3.2*scale,42*scale+bob,1.8*scale,1.2*scale,1.8*scale,ang,eye,eye,eye,'plain',0,.2);
 gOrientedBox(e.x+fx*6.4*scale+rx*3.2*scale,e.y+fy*6.4*scale+ry*3.2*scale,42*scale+bob,1.8*scale,1.2*scale,1.8*scale,ang,eye,eye,eye,'plain',0,.2);
 gOrientedBox(e.x+fx*6.4*scale,e.y+fy*6.4*scale,38*scale+bob,4*scale,1.1*scale,1.4*scale,ang,'#3a2418','#2a1a10','#17100b','plain',0,0);
 gOrientedBox(e.x-fx*1*scale,e.y-fy*1*scale,46*scale+bob,13*scale,12*scale,3.5*scale,ang,shade3d(hair,.15),hair,shade3d(hair,-.35),'hair',0,0);
 if(e.t===5){gOrientedBox(e.x-rx*8*scale,e.y-ry*8*scale,47*scale+bob,3*scale,3*scale,7*scale,ang,'#e8e0d0','#b8b0a0','#7a7466','rock',0,0);gOrientedBox(e.x+rx*8*scale,e.y+ry*8*scale,47*scale+bob,3*scale,3*scale,7*scale,ang,'#e8e0d0','#b8b0a0','#7a7466','rock',0,0)}
}
function gBuildWorld(){
 _gVerts.length=0;_gIdx.length=0;_gwVerts.length=0;_gwIdx.length=0;
 const ptx=Math.floor(P.x/T),pty=Math.floor(P.y/T),R3=18;
 for(let ty=Math.max(0,pty-R3);ty<=Math.min(MH-1,pty+R3);ty++)for(let tx=Math.max(0,ptx-R3);tx<=Math.min(MW-1,ptx+R3);tx++){
  const dx=tx-ptx,dy=ty-pty;if(dx*dx+dy*dy>(R3+1)*(R3+1))continue;
  const cx=tx*T+16-cam3d.x,cy=ty*T+16-cam3d.y,cz=-cam3d.z,fd=cx*cam3d.fx+cy*cam3d.fy+cz*cam3d.fz;
  if(fd<-120&&dx*dx+dy*dy>9)continue;
  gGround(tx,ty);gTileObject(tx,ty);
 }
 for(const pk of Pk){const col=pk.kind==='hp'||pk.kind==='med2'?'#f0f0f0':pk.kind==='ammo'?'#d9b13b':pk.kind==='coffee'?'#2a5a3a':'#c8a86a';gBox(pk.x-5,pk.y-5,4,pk.x+5,pk.y+5,13,shade3d(col,.2),col,shade3d(col,-.3),pk.kind==='ammo'?'metal':'crate',pk.kind==='ammo'?'metal':'crate',.1,.2)}
 for(const lp of logPiles){gBox(lp.x-11,lp.y-6,2,lp.x+11,lp.y+6,9,'#b88644','#8a5f30','#6b4423','woodTop','wood',.1,0);gBox(lp.x-9,lp.y-4,9,lp.x+9,lp.y+4,14,'#a8763a','#7a5a2a','#5a4020','woodTop','wood',.08,0)}
 for(const z of Z){if(!z.dead)gPerson(z,false)}
 for(const b of Bu){const ang=Math.atan2(b.vy,b.vx);gOrientedBox(b.x,b.y,32,2.2,14,2.2,ang,'#fff3b0','#d9b13b','#8a6a1f','metal',0,1.2)}
 for(const s of Sp){gBox(s.x-3,s.y-3,28,s.x+3,s.y+3,34,'#a8d86a','#7ab83a','#3f7a2a','fruit','fruit',0,.2)}
 for(const o of Bo){gBox(o.x-5,o.y-5,28,o.x+5,o.y+5,38,'#ffd166','#e8742c','#8a3a10','lamp','lamp',0,3)}
 for(const p of Pa){const s=Math.max(1.5,p.s||2);gBox(p.x-s,p.y-s,16,p.x+s,p.y+s,16+s*1.6,shade3d(p.c,.2),p.c,shade3d(p.c,-.3),'plain','plain',0,.15)}
}
function gUpload(verts,idx){
 const gl=GL3D.gl;gl.bindBuffer(gl.ARRAY_BUFFER,GL3D.vbo);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.DYNAMIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,GL3D.ibo);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(idx),gl.DYNAMIC_DRAW);return idx.length;
}
function gSun(){
 const dl=dayLight();const h=gameMin/60;let dirW,sunCol,sky,ground,fog,amb,shadow=.82;
 if(h>=5.6&&h<=18.6){const f=Math.max(0,Math.min(1,(h-6)/12)),elev=Math.sin(f*Math.PI)*.95+.08,yaw=f*Math.PI;dirW=[Math.cos(yaw)*Math.cos(elev),Math.sin(yaw)*Math.cos(elev),Math.sin(elev)];sunCol=dl.warm>.08?[1,.72,.48]:[1,.94,.78];sky=[.55,.76,.96];ground=[.34,.42,.26];fog=dl.warm>.08?[.94,.76,.58]:[.74,.88,.96];amb=.72}
 else{const f=h<12?(h+6)/12:(h-18)/12,elev=Math.sin(Math.max(0,Math.min(1,f))*Math.PI)*.8+.12,yaw=f*Math.PI;dirW=[Math.cos(yaw)*Math.cos(elev),Math.sin(yaw)*Math.cos(elev),Math.sin(elev)];sunCol=[.45,.55,.78];sky=[.10,.15,.28];ground=[.08,.10,.08];fog=[.08,.11,.18];amb=.42;shadow=.45}
 if(inCave){dirW=[.35,.25,.9];sunCol=[.55,.48,.38];sky=[.12,.10,.08];ground=[.08,.06,.05];fog=[.05,.04,.03];amb=.5;shadow=.25}
 return{dir:vNorm([dirW[0],dirW[2],dirW[1]]),dirW:dirW,sunCol:sunCol,sky:sky,ground:ground,fog:fog,amb:amb,shadow:shadow,dl:dl};
}
function gScreenPosOfDir(dirW){
 const p=project3d(cam3d.x+dirW[0]*1400,cam3d.y+dirW[1]*1400,cam3d.z+dirW[2]*1400);
 return p?[p[0]/VW,1-p[1]/VH]:[-1,-1];
}
function gDrawSky(sun){
 const gl=GL3D.gl;gl.useProgram(GL3D.skyProg);gl.bindVertexArray(GL3D.skyVao);gl.disable(gl.DEPTH_TEST);gl.depthMask(false);
 const h=gameMin/60;let moonPos=[-1,-1];
 if(sun.dl.dark>.25){const f=h<12?(h+6)/12:(h-18)/12,elev=Math.sin(Math.max(0,Math.min(1,f))*Math.PI)*.8+.08,yaw=f*Math.PI;moonPos=gScreenPosOfDir([Math.cos(yaw)*Math.cos(elev),Math.sin(yaw)*Math.cos(elev),Math.sin(elev)])}
 gl.uniform1f(GL3D.sloc.uDark,sun.dl.dark);gl.uniform1f(GL3D.sloc.uWarm,sun.dl.warm);gl.uniform2f(GL3D.sloc.uSunPos,gScreenPosOfDir(sun.dirW)[0],gScreenPosOfDir(sun.dirW)[1]);gl.uniform2f(GL3D.sloc.uMoonPos,moonPos[0],moonPos[1]);gl.uniform1f(GL3D.sloc.uTime,_time3d);gl.uniform1f(GL3D.sloc.uYaw,cam3dYaw);gl.uniform1f(GL3D.sloc.uCave,inCave?1:0);
 gl.drawArrays(gl.TRIANGLES,0,3);gl.depthMask(true);gl.enable(gl.DEPTH_TEST);
}
function gSetMainUniforms(mvp,lightMvp,sun,shadowStrength){
 const gl=GL3D.gl,L=GL3D.loc;gl.useProgram(GL3D.prog);gl.bindVertexArray(GL3D.vao);
 gl.uniformMatrix4fv(L.uMVP,false,mvp);gl.uniformMatrix4fv(L.uLightMVP,false,lightMvp);
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,GL3D.atlas);gl.uniform1i(L.uAtlas,0);
 gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,GL3D.shadowTex);gl.uniform1i(L.uShadow,1);
 gl.uniform3f(L.uCam,cam3d.x/T,cam3d.z/T,cam3d.y/T);gl.uniform3f(L.uSunDir,sun.dir[0],sun.dir[1],sun.dir[2]);
 gl.uniform3f(L.uSunColor,sun.sunCol[0],sun.sunCol[1],sun.sunCol[2]);gl.uniform3f(L.uSkyColor,sun.sky[0],sun.sky[1],sun.sky[2]);gl.uniform3f(L.uGroundColor,sun.ground[0],sun.ground[1],sun.ground[2]);gl.uniform3f(L.uFogColor,sun.fog[0],sun.fog[1],sun.fog[2]);
 gl.uniform1f(L.uFogDensity,inCave?.055:.026);gl.uniform1f(L.uAmbient,sun.amb);gl.uniform1f(L.uShadowStrength,shadowStrength);gl.uniform2f(L.uRes,GL3D.canvas.width,GL3D.canvas.height);gl.uniform1f(L.uTime,_time3d);
}
const _gvVerts=[],_gvIdx=[];
function gvQuad(pts,normal,tex,tint,ao,spec){
 const uv=glUv(tex),base=_gvVerts.length/13,col=typeof tint==='string'?glRgb(tint):tint,uvs=[[uv[0],uv[1]],[uv[2],uv[1]],[uv[2],uv[3]],[uv[0],uv[3]]];
 for(let i=0;i<4;i++){const p=pts[i];_gvVerts.push(p[0],p[1],p[2],normal[0],normal[1],normal[2],uvs[i][0],uvs[i][1],col[0],col[1],col[2],ao||0,spec||0)}
 _gvIdx.push(base,base+1,base+2,base,base+2,base+3);
}
function gvBox(cx,cy,cz,w,h,d,rotZ,rotX,tex,tint,ao,spec){
 const hw=w/2,hh=h/2,hd=d/2,czs=Math.cos(rotZ||0),szs=Math.sin(rotZ||0),cxs=Math.cos(rotX||0),sxs=Math.sin(rotX||0);
 const C=(x,y,z)=>{let yy=y*cxs-z*sxs,zz=y*sxs+z*cxs;let xx=x*czs-yy*szs;yy=x*szs+yy*czs;return[cx+xx,cy+yy,cz+zz]};
 gvQuad([C(-hw,hh,-hd),C(hw,hh,-hd),C(hw,hh,hd),C(-hw,hh,hd)],[0,1,0],tex,tint,ao,spec);
 gvQuad([C(-hw,-hh,hd),C(hw,-hh,hd),C(hw,hh,hd),C(-hw,hh,hd)],[0,0,1],tex,tint,ao,spec);
 gvQuad([C(hw,-hh,-hd),C(-hw,-hh,-hd),C(-hw,hh,-hd),C(hw,hh,-hd)],[0,0,-1],tex,tint,ao,spec);
 gvQuad([C(-hw,-hh,-hd),C(-hw,-hh,hd),C(-hw,hh,hd),C(-hw,hh,-hd)],[-1,0,0],tex,tint,ao,spec);
 gvQuad([C(hw,-hh,hd),C(hw,-hh,-hd),C(hw,hh,-hd),C(hw,hh,hd)],[1,0,0],tex,tint,ao,spec);
 gvQuad([C(-hw,-hh,-hd),C(hw,-hh,-hd),C(hw,-hh,hd),C(-hw,-hh,hd)],[0,-1,0],tex,tint,ao,spec);
}
function gDrawHand(){
 const gl=GL3D.gl;_gvVerts.length=0;_gvIdx.length=0;
 const ch=CHARS[charIdx],moving=(P.mvx||P.mvy)?1:0,bob=moving?Math.sin((P.ph||0)*2)*.014:Math.sin(_time3d*1.6)*.004;
 let swing=0;if(P.fl>0)swing=Math.min(1,P.fl*5);else if(md)swing=.45;
 const baseY=-.34+bob-swing*.05,baseX=.34+swing*.03,baseZ=-.62-swing*.10,rz=-.30-swing*.45,rx=.14+swing*.25;
 gvBox(baseX-.05,baseY-.20,baseZ+.09,.17,.42,.17,rz,rx,'cloth',P.arm?'#2f6a3a':ch.shirt,.12,0);
 gvBox(baseX+.05,baseY+.01,baseZ,.14,.14,.14,rz,rx,'skin',ch.skin,.06,0);
 gvBox(baseX+.05,baseY+.09,baseZ-.03,.12,.045,.12,rz,rx,'skin',shade3d(ch.skin,-.18),.08,0);
 gvBox(baseX+.11,baseY+.03,baseZ-.06,.035,.09,.035,rz,rx,'skin',shade3d(ch.skin,-.08),.06,0);
 let melee=null;try{melee=activeMeleeId()}catch(e){}
 if(buildMode){gvBox(baseX+.13,baseY+.13,baseZ-.05,.17,.17,.17,rz-.2,rx,'wood','#a8763a',.05,0)}
 else if(melee){gvBox(baseX+.13,baseY+.16,baseZ-.04,.045,.44,.045,rz-.55,rx,'wood','#8a5f30',.05,0);gvBox(baseX+.25,baseY+.30,baseZ-.04,.17,.07,.05,rz-.55,rx,'metal','#8a9aaa',.02,.5)}
 else if(P.wi!==4){gvBox(baseX+.12,baseY+.08,baseZ-.08,.075,.10,.36,rz,rx,'metal','#1b1b1f',.05,.45);gvBox(baseX+.12,baseY+.12,baseZ-.30,.035,.035,.18,rz,rx,'metal','#2a2a30',.02,.5);if(P.fl>0)gvBox(baseX+.12,baseY+.12,baseZ-.43,.09,.09,.03,0,0,'lamp','#ffd166',0,3)}
 else if(P.lamp){gvBox(baseX+.11,baseY+.08,baseZ-.05,.07,.07,.12,rz,rx,'lamp','#d9b13b',.02,2.4)}
 const count=gUpload(_gvVerts,_gvIdx);
 const mvp=m4Persp(1.08,VW/VH,.03,4);
 const sun=gSun();gl.clear(gl.DEPTH_BUFFER_BIT);gl.disable(gl.BLEND);gSetMainUniforms(mvp,m4Identity(),sun,0);
 gl.uniform3f(GL3D.loc.uCam,0,0,0);gl.uniform3f(GL3D.loc.uSunDir,.35,.85,.25);gl.uniform1f(GL3D.loc.uFogDensity,0);
 gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_INT,0);
 try{window.__fp3d.hand=true}catch(e){}
}
function gOverlay3d(){
 X.clearRect(0,0,VW,VH);
 if(Dm.length){X.font='8px "Press Start 2P",monospace';X.textAlign='center';for(const d of Dm){const a=project3d(d.x,d.y,58);if(!a)continue;X.fillStyle='rgba(0,0,0,.65)';X.fillText(d.n,a[0]+1,a[1]+1);X.fillStyle='rgba(255,209,102,'+Math.min(1,d.l/.3)+')';X.fillText(d.n,a[0],a[1])}}
 if(weather==='rain'){X.fillStyle='rgba(50,60,80,.10)';X.fillRect(0,0,VW,VH);X.strokeStyle='rgba(154,200,240,.45)';X.lineWidth=1;X.beginPath();for(const w of Wx){const x=((w.x%VW)+VW)%VW,y=((w.y%VH)+VH)%VH;X.moveTo(x,y);X.lineTo(x-2,y+7)}X.stroke()}
 else if(weather==='snow'){X.fillStyle='rgba(240,240,240,.7)';for(const w of Wx){const x=((w.x%VW)+VW)%VW,y=((w.y%VH)+VH)%VH;X.fillRect(x,y,2,2)}}
 drawBuildGhost3d();
 if(st==='dying'||st==='dead'){const ga=st==='dying'?Math.min(0.5,deathT/deathDelay*0.5):0.5;X.fillStyle='rgba(120,120,125,'+ga+')';X.fillRect(0,0,VW,VH)}
 if(flash>0){X.fillStyle='rgba(255,255,255,'+(flash*.5)+')';X.fillRect(0,0,VW,VH)}
 const cx=VW/2,cy=VH/2;R(cx-8,cy-1,6,2,'rgba(0,0,0,.55)');R(cx+3,cy-1,6,2,'rgba(0,0,0,.55)');R(cx-1,cy-8,2,6,'rgba(0,0,0,.55)');R(cx-1,cy+3,2,6,'rgba(0,0,0,.55)');R(cx-7,cy,5,2,'#fff');R(cx+3,cy,5,2,'#fff');R(cx,cy-7,2,5,'#fff');R(cx,cy+3,2,5,'#fff');
 updateHudDom3d();
}
function render3d(){
 if(!gl3dInit()){try{const g=$('glc');if(g)g.style.display='none'}catch(e){}render3dCanvasFallback();return}
 const _t0=performance.now();shake*=.85;_time3d=_t0/1000;update3dCamera();
 const gl=GL3D.gl,canvas=GL3D.canvas;canvas.style.display='block';const gs=GL3D.scale||.75;const gw=Math.max(160,Math.round(VW*gs)),gh=Math.max(90,Math.round(VH*gs));if(canvas.width!==gw||canvas.height!==gh){canvas.width=gw;canvas.height=gh}
 gBuildWorld();
 const sun=gSun();
 const eye=[cam3d.x/T,cam3d.z/T,cam3d.y/T],R=[cam3d.rx,cam3d.rz,cam3d.ry],U=[cam3d.ux,cam3d.uz,cam3d.uy],F=[cam3d.fx,cam3d.fz,cam3d.fy];
 const fov=2*Math.atan((VH/2)/cam3dFocal);const proj=m4Persp(fov,VW/VH,.05,90);const view=m4ViewFromBasis(eye,R,U,F);const mvp=m4Mul(proj,view);
 const center=[P.x/T,1,P.y/T];const lightEye=[center[0]+sun.dir[0]*38,center[1]+sun.dir[1]*38,center[2]+sun.dir[2]*38];const lightView=m4LookAt(lightEye,center,[0,1,0]);const lightMvp=m4Mul(m4Ortho(-30,30,-30,30,1,95),lightView);
 const opaqueCount=gUpload(_gVerts,_gIdx);
 GL3D.frame=(GL3D.frame||0)+1;if(GL3D.frame%2===1||!GL3D.shadowReady){gl.bindFramebuffer(gl.FRAMEBUFFER,GL3D.shadowFbo);gl.viewport(0,0,512,512);gl.clear(gl.DEPTH_BUFFER_BIT);gl.useProgram(GL3D.depthProg);gl.bindVertexArray(GL3D.depthVao);gl.uniformMatrix4fv(GL3D.dloc.uMVP,false,lightMvp);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.disable(gl.BLEND);gl.drawElements(gl.TRIANGLES,opaqueCount,gl.UNSIGNED_INT,0);GL3D.shadowReady=true}
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(sun.fog[0],sun.fog[1],sun.fog[2],1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 gDrawSky(sun);
 gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);
 gSetMainUniforms(mvp,lightMvp,sun,sun.shadow);gl.drawElements(gl.TRIANGLES,opaqueCount,gl.UNSIGNED_INT,0);
 if(_gwIdx.length){const wc=gUpload(_gwVerts,_gwIdx);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gSetMainUniforms(mvp,lightMvp,sun,sun.shadow*.55);gl.drawElements(gl.TRIANGLES,wc,gl.UNSIGNED_INT,0);gl.depthMask(true);gl.disable(gl.BLEND)}
 gDrawHand();
 gOverlay3d();
 const ms=performance.now()-_t0;if(GL3D.lastT){const dt=_t0-GL3D.lastT;if(dt>0)GL3D.fps=GL3D.fps?GL3D.fps*.9+(1000/dt)*.1:1000/dt}GL3D.lastT=_t0;
 /* Resolución adaptativa: si el equipo no sostiene FPS, baja la escala interna del canvas GL (la lógica y el HUD no cambian); si sobra potencia, vuelve a subir hasta .75. */
 if(GL3D.frame%20===0&&GL3D.fps){const cur=GL3D.scale||.75;let ns=cur;if(GL3D.fps<22)ns=Math.max(.28,cur-.08);else if(GL3D.fps>50)ns=Math.min(.75,cur+.04);if(ns!==cur)GL3D.scale=ns}
 _perf3d.ms=ms;_perf3d.avg=_perf3d.avg?_perf3d.avg*.9+ms*.1:ms;_perf3d.faces=Math.round((_gIdx.length+_gwIdx.length)/3);_perf3d.detail=_perf3d.faces;
 try{window.__fp3d.ms=+ms.toFixed(2);window.__fp3d.fps=+GL3D.fps.toFixed(1);window.__fp3d.faces=_perf3d.faces;window.__fp3d.scale=GL3D.scale||.75;window.__fp3d.firstPerson=true}catch(e){}
}
function render(){
 if(pilot3d){render3d();return}
 try{const g=$('glc');if(g)g.style.display='none'}catch(e){}
 shake*=.85;const ox=(Math.random()-.5)*shake,oy=(Math.random()-.5)*shake;
 camX=Math.max(0,Math.min(MW*T-VW,P.x-VW/2));camY=Math.max(0,Math.min(MH*T-viewH(),P.y-12-viewH()/2));
 const cx=Math.round(camX+ox),cy=Math.round(camY+oy);drawMapChunks(cx,cy);drawDecals(cx,cy);const lx=P.x-cx,ly=w2sY(P.y-12,cy);
 /* Espuma del mar: sigue la costa suave y se mueve (olas vivas, no rejilla). */
 if(coastPts.length>2){X.save();X.lineWidth=2;X.strokeStyle='rgba(190,225,245,0.45)';X.setLineDash([16,26]);X.lineDashOffset=-Date.now()/45;X.beginPath();for(let i=0;i<coastPts.length;i++){const fx=Math.round(coastPts[i][0]-cx),fy=Math.round(w2sY(coastPts[i][1],cy));if(i===0)X.moveTo(fx,fy);else X.lineTo(fx,fy)}X.closePath();X.stroke();X.restore()}
 /* Segunda línea de espuma (más ancha, más tenue, otro ritmo). */
 if(coastPts.length>2){X.save();X.lineWidth=5;X.strokeStyle='rgba(190,225,245,0.18)';X.setLineDash([30,40]);X.lineDashOffset=-Date.now()/70;X.beginPath();for(let i=0;i<coastPts.length;i++){const fx=Math.round(coastPts[i][0]-cx),fy=Math.round(w2sY(coastPts[i][1],cy));if(i===0)X.moveTo(fx,fy);else X.lineTo(fx,fy)}X.closePath();X.stroke();X.restore()}
 drawWaterShimmer(cx,cy);
 /* Ondas del estanque: anillos que se expanden y se desvanecen. */
 _E.length=0;_E.push(P);for(let i=0;i<Z.length;i++)_E.push(Z[i]);const E=_E.sort((a,b)=>a.y-b.y);
 const tufts=collectTufts(cx,cy);let ti=0;
 /* Árboles con orden de profundidad: se dibujan por su Y base junto
    a las entidades; detrás del árbol, la copa oculta al personaje. */
 const trees=collectTrees(cx,cy);let tri=0;
 const walls=_walls;walls.length=0;{const x0=Math.max(0,Math.floor(cx/T)-1),x1=Math.min(MW-1,Math.ceil((cx+VW)/T)+1),y0=Math.max(0,Math.floor(cy/T)-1),y1=Math.min(MH-1,Math.ceil((cy+viewH())/T)+1);for(let ty=y0;ty<=y1;ty++)for(let tx=x0;tx<=x1;tx++)if(M[ty][tx]===90||M[ty][tx]===92||M[ty][tx]===93){let w=_wallPool[walls.length];if(!w){w={tx:0,ty:0,y:0};_wallPool[walls.length]=w}w.tx=tx;w.ty=ty;w.y=(ty+1)*T;walls.push(w)}}walls.sort((a,b)=>a.y-b.y);let wi=0;
 const hfaces=_hfaces;hfaces.length=0;if(pilot25d){const x0=Math.max(0,Math.floor(cx/T)-1),x1=Math.min(MW-1,Math.ceil((cx+VW)/T)+1),y0=Math.max(0,Math.floor(cy/T)-1),y1=Math.min(MH-1,Math.ceil((cy+viewH())/T)+1);const tall=t=>t===4||t===5||t===9||t===10||t===14||t===15||t===17||t===18||t===25||t===26||t===27||t===29||t===35||t===36||t===83||t===84||t===86;for(let ty=y0;ty<=y1;ty++)for(let tx=x0;tx<=x1;tx++){const t=M[ty][tx];let ft=tall(t)?t:-99;if(ft===-99&&t!==19&&t!==37&&t!==38&&t!==39&&t!==40&&t!==43){const sn=M[ty+1]&&M[ty+1][tx];if(sn===37||sn===40||sn===43)ft=-1}if(ft===-99)continue;let hf=_hfacePool[hfaces.length];if(!hf){hf={tx:0,ty:0,y:0,t:0};_hfacePool[hfaces.length]=hf}hf.tx=tx;hf.ty=ty;hf.y=(ty+1)*T;hf.t=ft;hfaces.push(hf)}}let hi=0;
 const drawTree=(tr)=>{const st=treeState[tr.tx+','+tr.ty];const spr=treeSprite(tr.sp);const bx0=Math.round(tr.x-cx),by0=Math.round(w2sY(tr.y,cy));
  if(st&&st.falling){X.save();X.translate(bx0,by0);X.rotate(st.dir*st.ang);X.drawImage(spr,-80,-160);X.restore();return}
  const sh=st&&st.shake>0?Math.round(Math.sin(performance.now()/28)*st.shake*6):0;
  if(pilot25d){X.save();X.fillStyle='rgba(0,0,0,.30)';X.beginPath();X.ellipse(bx0+8,by0+5,34,7,0,0,6.3);X.fill();X.fillStyle='#3a2412';X.fillRect(bx0-3,by0-44,6,44);X.fillStyle='#5a3a1c';X.fillRect(bx0-3,by0-44,2,44);X.restore();X.drawImage(spr,bx0-80+sh,by0-176)}else X.drawImage(spr,bx0-80+sh,by0-160);
  if(fruitReady(tr.tx,tr.ty)){const fc=FRUIT_COLOR[fruitOf(tr.tx,tr.ty)];X.fillStyle=fc;const bx=bx0+sh,by=by0-(pilot25d?98:82);if(tr.sp==='jacaranda'){X.fillRect(bx-2,by-6,6,6);X.fillRect(bx+13,by+8,6,6)}else{X.fillRect(bx-13,by,6,6);X.fillRect(bx+8,by+6,6,6);X.fillRect(bx-3,by-7,6,6)}X.fillStyle='#ffffff';X.fillRect(bx-12,by+1,2,2);X.fillRect(bx-2,by-6,2,2)}};
 for(const lg of leafGround){const lx=Math.round(lg.x-cx),ly=Math.round(w2sY(lg.y,cy));if(lx<-8||ly<-8||lx>VW+8||ly>VH+8)continue;X.globalAlpha=Math.min(1,lg.l);X.fillStyle=lg.c;X.fillRect(lx,ly,3,2);X.globalAlpha=1}
 const drawables=_drawables;drawables.length=0;for(const e of E){let sy=e.y+22;const ftx=Math.floor(e.x/T),fty=Math.floor((e.y+14)/T);if(M[fty]&&(M[fty][ftx]===90||M[fty][ftx]===92)){if(e.y<fty*T+12)sy=Math.min(sy,fty*T+10);else sy=Math.max(sy,(fty+1)*T+1)}let d=_drawPool[drawables.length];if(!d){d={sy:0,e:null,ob:null};_drawPool[drawables.length]=d}d.sy=sy;d.e=e;d.ob=null;drawables.push(d)}for(const pk of Pk){let d=_drawPool[drawables.length];if(!d){d={sy:0,e:null,ob:null};_drawPool[drawables.length]=d}if(!d.ob)d.ob={y:0,pk:null,lp:null};d.sy=pk.y+6;d.e=null;d.ob.y=pk.y;d.ob.pk=pk;d.ob.lp=null;drawables.push(d)}for(const lp of logPiles){let d=_drawPool[drawables.length];if(!d){d={sy:0,e:null,ob:null};_drawPool[drawables.length]=d}if(!d.ob)d.ob={y:0,pk:null,lp:null};d.sy=lp.y+6;d.e=null;d.ob.y=lp.y;d.ob.pk=null;d.ob.lp=lp;drawables.push(d)}drawables.sort((a,b)=>a.sy-b.sy);for(const d of drawables){while((wi<walls.length&&walls[wi].y<=d.sy)||(hi<hfaces.length&&hfaces[hi].y<=d.sy)){if(hi<hfaces.length&&hfaces[hi].y<=d.sy&&(wi>=walls.length||hfaces[hi].y<walls[wi].y)){draw25dFace(hfaces[hi],cx,cy);hi++}else{drawWallFront(walls[wi].tx,walls[wi].ty);wi++}}if(d.ob){drawObj(d.ob);continue}const e=d.e;while(ti<tufts.length&&tufts[ti].y<=e.y){drawTuft(tufts[ti],cx,cy);ti++}
  while(tri<trees.length&&trees[tri].y<=e.y){drawTree(trees[tri]);tri++}
  const sx=Math.round(e.x-cx),sy=Math.round(w2sY(e.y,cy));
  if(e===P){if(P.dead)drawCorpse(sx,sy);else person(P,sx,sy,{...CHARS[charIdx],gun:P.wi===4?0:1,a:aimScreen,lampHand:(hotbar[0]&&hotbar[0].id==='lamp')?0:(hotbar[1]&&hotbar[1].id==='lamp')?1:-1,gunHand:activeHand,armor:P.arm,hit:P.hu>0,pl:1,run:P.runF||0,rec:P.rec||0,rlp:P.rl>0?1-P.rl/(P.rlTot||1):-1,wi:P.wi,mvx:P.mvx||0,hurt:P.hurtT>0?P.hurtT/.35:0,hurtX:P.hurtX||0,idle:(!P.mvx&&!P.mvy)?1:0,t:performance.now()/1000,use:P.useT>0?1-P.useT/(P.useKind==='repair'?6:P.useKind==='chest'?.6:P.useKind==='med'?.5:P.useKind==='swap'?.35:.3):-1,useKind:P.useKind||''})} 
  else if(e.t===1)runner(e,sx,sy);else if(e.t===2)bloater(e,sx,sy);else if(e.t===3)tank(e,sx,sy);else if(e.t===5)boss(e,sx,sy);else if(e.t===4)person(e,sx,sy,{pants:'#3a4030',shirt:'#7a9a2a',skin:'#b8d86a',hair:'#4a5a1a',hit:e.f>0,zm:1});else if(e.t===6)explosive(e,sx,sy);else person(e,sx,sy,{pants:'#3a3340',shirt:'#4d5a55',skin:'#8fa87a',hair:'#2a2a24',hit:e.f>0,zm:1})}
 while(ti<tufts.length){drawTuft(tufts[ti],cx,cy);ti++}
 while(tri<trees.length){drawTree(trees[tri]);tri++}while(wi<walls.length||hi<hfaces.length){if(hi<hfaces.length&&(wi>=walls.length||hfaces[hi].y<walls[wi].y)){draw25dFace(hfaces[hi],cx,cy);hi++}else{drawWallFront(walls[wi].tx,walls[wi].ty);wi++}}
 for(const L of Limbs)drawLimb(L,cx,cy);
 function drawObj(ob){if(ob.lp){const lp=ob.lp,lx=Math.round(lp.x-cx),ly=Math.round(w2sY(lp.y,cy));if(lx<-40||ly<-40||lx>VW+40||ly>VH+40)return;const wc=TREE_WOOD[lp.sp]||'#6b4423';X.fillStyle='rgba(0,0,0,.25)';X.beginPath();X.ellipse(lx,ly+4,20,4,0,0,6.3);X.fill();for(let i=0;i<lp.n;i++){const ox=(i%3-1)*13,oy=(i<3?0:-6);X.fillStyle=wc;X.fillRect(lx+ox-7,ly+oy-3,14,6);X.fillStyle='#e8d8b0';X.fillRect(lx+ox-9,ly+oy-4,4,8);X.fillStyle=wc;X.fillRect(lx+ox-8,ly+oy-1,2,2)}return}const pk=ob.pk;const px=Math.round(pk.x-cx),py=Math.round(w2sY(pk.y,cy));
  if(pk.kind==='hp'||pk.kind==='med2'){R(px-5,py-5,10,10,'#f0f0f0');R(px-5,py-5,10,2,'#ffffff');R(px-5,py+3,10,2,'#b8b8b8');R(px-1,py-3,2,6,'#1e7a1e');R(px-3,py-1,6,2,'#1e7a1e');R(px-1,py-3,2,2,'#2a9a2a');if(pk.kind==='med2'){R(px-5,py-7,10,2,'#d9b13b')}}
  else if(pk.kind==='arm'){R(px-5,py-6,10,9,'#5a6a7a');R(px-5,py-6,10,2,'#8a9aab');R(px-1,py-4,2,6,'#d9b13b');R(px-5,py+3,10,2,'#3a4a5a')}
  else if(pk.kind==='lamp'){R(px-4,py-3,8,7,'#3a3a42');R(px-4,py-3,8,2,'#5a5a62');R(px-2,py-6,4,3,'#8a8a8a');R(px-2,py-1,4,3,'#ffd166');R(px-1,py,2,1,'#fff3b0')}
  else if(pk.kind==='boots'){R(px-6,py-2,5,6,'#7a4a21');R(px-6,py+2,7,2,'#4a2a10');R(px+1,py-2,5,6,'#7a4a21');R(px+1,py+2,7,2,'#4a2a10');R(px-6,py-2,5,1,'#a8763a');R(px+1,py-2,5,1,'#a8763a')}
  else if(pk.kind==='coffee'){R(px-3,py-5,6,10,'#2a5a3a');R(px-3,py-5,6,2,'#4a8a5a');R(px-2,py-7,4,2,'#8a8a8a');R(px-1,py-2,2,4,'#d9b13b')}
  else if(pk.kind==='res'){if(pk.id==='log'){R(px-9,py-3,18,5,'#8a5f30');R(px-9,py+3,18,5,'#6b4423');R(px-9,py-3,4,5,'#d8b078');R(px+5,py+3,4,5,'#d8b078')}else{R(px-8,py-4,16,10,'#5a5a62');R(px-5,py-7,10,4,'#9a9aa6');if(pk.id==='menaCobre'){R(px-4,py-1,4,3,'#c87a3a');R(px+3,py+2,3,3,'#e89a5a')}else{R(px-3,py-1,4,3,'#9a9aa6')}}X.save();X.font='700 8px Oswald,sans-serif';X.textAlign='center';X.fillStyle='#fff3d0';X.strokeStyle='rgba(26,13,5,.85)';X.lineWidth=3;X.strokeText('x'+(pk.n||1),px,py+16);X.fillText('x'+(pk.n||1),px,py+16);X.restore()}
  else if(pk.kind==='ammo'){R(px-2,py-5,4,9,'#d9b13b');R(px-2,py-5,1,9,'#ffe9a0');R(px-1,py-7,2,2,'#8a8a8a');R(px-2,py+4,4,2,'#7a5a0a')}
  else{R(px-6,py-4,12,8,'#4a9a4a');R(px-6,py-4,12,2,'#6aba6a');R(px-6,py+2,12,2,'#2a5a2a');R(px-2,py-2,4,4,'#ffd166');R(px-2,py-2,4,1,'#fff3b0')}}
 for(const s of Sp){const sx=Math.round(s.x-cx),sy=Math.round(w2sY(s.y,cy));
  disc(X,sx-Math.round(s.vx*.03),sy-Math.round(s.vy*.03*projYScale()),2,'rgba(122,184,58,.5)');disc(X,sx-Math.round(s.vx*.06),sy-Math.round(s.vy*.06*projYScale()),1,'rgba(122,184,58,.35)');
  disc(X,sx,sy,5,'rgba(122,184,58,.35)');disc(X,sx,sy,4,'#7ab83a');disc(X,sx,sy,2,'#c8f05a');R(sx-1,sy-1,2,2,'#e8ffb0')}
 for(const o of Bo){const ox2=Math.round(o.x-cx),oy2=Math.round(w2sY(o.y,cy));disc(X,ox2,oy2,12,'rgba(232,116,44,.30)');disc(X,ox2,oy2,9,'#e8742c');disc(X,ox2,oy2,5,'#ffd166');R(ox2-2,oy2-2,4,4,'#fff3b0')}
 for(const b of Bu){const bx=b.x-cx,by=w2sY(b.y,cy),tx=bx-b.vx*.02,ty=by-b.vy*.02*projYScale();Ln(bx,by,tx,ty,'#ffe9a0',2);Ln(bx,by,tx,ty,'#ffffff',1)}
 for(const p of Pa){const px=Math.round(p.x-cx),py=Math.round(w2sY(p.y,cy));if(p.k==='p')R(px-1,py,3,1,'#9ac8f0');else if(p.k==='c')R(px-1,py,2,1,'#d9b13b');else R(px,py,p.s,p.s,p.c)}
 if(Dm.length){X.font='8px "Press Start 2P",monospace';X.textAlign='center';for(const d of Dm){const dx=Math.round(d.x-cx),dy=Math.round(w2sY(d.y,cy));X.fillStyle='rgba(0,0,0,.65)';X.fillText(d.n,dx+1,dy+1);X.fillStyle='rgba(255,209,102,'+Math.min(1,d.l/.3)+')';X.fillText(d.n,dx,dy)}}
 for(const w of Wx){if(w.k==='r')R(w.x-cx,w2sY(w.y,cy),1,6,'#7ab8e8');else{const ss=w.vy>45?2:1;R(w.x-cx,w2sY(w.y,cy),ss,ss,'#f0f0f0')}}
 if(P.fl>0){const fx=P.x-cx+Math.cos(aimScreen)*18,fy=w2sY(P.y-12,cy)+Math.sin(aimScreen)*18;disc(X,Math.round(fx),Math.round(fy),7,'rgba(255,243,176,.35)');Ln(fx-8,fy,fx+8,fy,'#fff3b0',2);Ln(fx,fy-8,fx,fy+8,'#fff3b0',2);Ln(fx-5,fy-5,fx+5,fy+5,'#ffe9a0',1);Ln(fx-5,fy+5,fx+5,fy-5,'#ffe9a0',1);R(Math.round(fx)-2,Math.round(fy)-2,4,4,'#ffffff')}
 /* Sombras de nubes: manchas suaves ancladas al mundo, a la deriva
    lenta (antes eran círculos duros pegados a la pantalla). */
 if(!inCave){const ct=Date.now()/1000;for(let i=0;i<6;i++){const wx=((i*1730+ct*7)%(MW*T+900))-450,wy=(i*2900+700)%(MH*T)+Math.sin(ct*.05+i*1.7)*70;X.drawImage(cloudShadowSpr,Math.round(wx-cx),Math.round(w2sY(wy,cy)),560,280*projYScale())}}
 /* Flecha al zombi más cercano fuera de pantalla (solo si quedan ≤3). */
 const rem=(waveTotal-waveSpawned)+Z.length;
 if(st==='play'&&rem>0&&rem<=3&&Z.length){let nz=null,nd=1e9;for(const z of Z){if(z.dead)continue;const d=Math.hypot(z.x-P.x,z.y-P.y);if(d<nd){nd=d;nz=z}}
  if(nz){const sx=nz.x-cx,sy=w2sY(nz.y-12,cy);
   if(sx<0||sx>VW||sy<0||sy>VH){const ax=Math.max(24,Math.min(VW-24,sx)),ay=Math.max(24,Math.min(VH-24,sy)),a=Math.atan2(sy-ay,sx-ax);
    X.fillStyle='#ff2a2a';X.beginPath();X.moveTo(ax+Math.cos(a)*14,ay+Math.sin(a)*14);X.lineTo(ax+Math.cos(a+2.5)*10,ay+Math.sin(a+2.5)*10);X.lineTo(ax+Math.cos(a-2.5)*10,ay+Math.sin(a-2.5)*10);X.closePath();X.fill()}}}
 if(weather==='rain'){X.fillStyle='rgba(50,60,80,.15)';X.fillRect(0,0,VW,VH)}else if(weather==='snow'){X.fillStyle='rgba(210,220,240,.10)';X.fillRect(0,0,VW,VH)}
 const dl=dayLight();const darkBase=Math.max(dl.dark,weather==='rain'?.3:0);if(dl.warm>0&&weather!=='rain'){X.fillStyle='rgba(255,140,50,'+dl.warm+')';X.fillRect(0,0,VW,VH)}if(darkBase>0.02){const darkEff=darkBase*(flash>0?1-flash*.65:1);lc.clearRect(0,0,VW,VH);lc.fillStyle='rgba(8,6,18,'+darkEff+')';lc.fillRect(0,0,VW,VH);lc.globalCompositeOperation='destination-out';punchLight(lc,lx,ly,(P.lamp&&P.lampOn!==0)?(inCave?215:235):(inCave?110+Math.sin(Date.now()/90)*3:110),(P.lamp&&P.lampOn!==0)?0.88:0.55);if(P.lamp&&P.lampOn!==0){lc.save();lc.translate(lx,ly);lc.rotate(aimScreen);const bg=lc.createLinearGradient(0,0,270,0);bg.addColorStop(0,'rgba(255,255,255,.55)');bg.addColorStop(1,'rgba(255,255,255,0)');lc.fillStyle=bg;lc.beginPath();lc.moveTo(8,0);lc.lineTo(270,-52);lc.lineTo(270,52);lc.closePath();lc.fill();lc.restore()}if(P.fl>0)punchLight(lc,lx+Math.cos(aimScreen)*18,ly+Math.sin(aimScreen)*18,90,0.8);
  /* Fase 6: luces extra con tope (explosiones, bolas del jefe, ácido). */
  for(const f of FxL)punchLight(lc,f.x-cx,w2sY(f.y,cy),f.r,.85*(f.l/.14));
  for(let i=0;i<Bo.length&&i<4;i++)punchLight(lc,Bo[i].x-cx,w2sY(Bo[i].y,cy),46,.5);
  for(let i=0;i<Sp.length&&i<4;i++)punchLight(lc,Sp[i].x-cx,w2sY(Sp[i].y,cy),30,.35);
  if(lighthouse){/* faro: halo en la lámpara + haz giratorio (1 vuelta ~19 s) */
  const lampX=lighthouse.x-cx,lampY=w2sY(lighthouse.y-71,cy);punchLight(lc,lampX,lampY,90,0.6);lc.save();lc.translate(lampX,lampY);lc.rotate(Date.now()/3000);lc.drawImage(beamSpr,0,-26);lc.restore()}lc.globalCompositeOperation='source-over';X.drawImage(lightC,0,0)}
 if(P.lamp&&P.lampOn!==0)glowLight(X,lx+Math.cos(aimScreen)*46,ly+Math.sin(aimScreen)*46,70,'255,220,120',dl.dark>0.02?.32:.12);
 if(dl.dark>0.02&&P.fl>0)glowLight(X,lx+Math.cos(aimScreen)*18,ly+Math.sin(aimScreen)*18,40,'255,220,120',.35);
 if(dl.dark>0.02&&lighthouse)glowLight(X,lighthouse.x-cx,w2sY(lighthouse.y-71,cy),55,'255,220,120',.4);
 if(dl.dark>0.02)for(let i=0;i<FxL.length&&i<3;i++)glowLight(X,FxL[i].x-cx,w2sY(FxL[i].y,cy),FxL[i].r*.7,'255,150,60',.3*(FxL[i].l/.14));
 drawAmbience(cx,cy,dl);drawWallCracks();drawBuildGhost();
 if(st==='dying'||st==='dead'){const ga=st==='dying'?Math.min(0.5,deathT/deathDelay*0.5):0.5;X.fillStyle='rgba(120,120,125,'+ga+')';X.fillRect(0,0,VW,VH)}
 if(bolt&&flash>.2){for(let i=0;i<bolt.length-1;i++){Ln(bolt[i][0],bolt[i][1],bolt[i+1][0],bolt[i+1][1],'#fff',2);Ln(bolt[i][0],bolt[i][1],bolt[i+1][0],bolt[i+1][1],'#ffe9a0',1)}}
 if(flash>0){X.fillStyle='rgba(255,255,255,'+(flash*.5)+')';X.fillRect(0,0,VW,VH)}
 const vigS=Math.hypot(VW,VH)*1.05;X.drawImage(vigSpr,lx-vigS/2,ly-vigS/2,vigS,vigS);
 if(dev==='kb'){R(mx-5,my,4,1,'#fff');R(mx+2,my,4,1,'#fff');R(mx,my-5,1,4,'#fff');R(mx,my+2,1,4,'#fff')}
 else{const rx=lx+Math.cos(aimScreen)*60,ry=ly+Math.sin(aimScreen)*60;R(rx-3,ry,7,1,'#fff');R(rx,ry-3,1,7,'#fff')}
 /* HUD (Fase F): escribir solo cuando el valor cambia; los iconos de canvas
    solo se redibujan cuando cambia el arma o el tipo. Mismos valores que antes. */
 _barW(_elHp,P.hp);_barW(_elSt,P.st);_hudH('hungerRow',gameMode!=='supervivencia');if(gameMode==='supervivencia')_barW(_elHg,Math.max(1,Math.min(100,P.hunger===undefined?100:P.hunger)));
 const _mid=activeMeleeId();const _axeOn=!!_mid;const _wkey=_mid||P.wi;if(_hudWicon!==_wkey){_hudWicon=_wkey;if(_mid)drawShopIcon($('wicon'),_mid);else if(P.wi===4){const wc=$('wicon').getContext('2d');wc.clearRect(0,0,64,40)}else drawShopIcon($('wicon'),WICON[P.wi])}
 _hudT('wname',_mid?MELEE_NAME[_mid]:P.wi===4?'SIN ARMA':WP[P.wi].n);
 if(P.wi===4){_hudT('wammoMag',_axeOn?'':'—');_hudT('wammoRes','');_wammoDisp('none')}
 else if(P.rl>0){_hudT('wammoMag','RECARGANDO…');_hudT('wammoRes','');_wammoDisp('none')}
 else{_hudT('wammoMag',P.ammo+'/'+effMag(P.wi));_hudT('wammoRes',''+P.res[P.wi]);_wammoDisp('')}
 _hudH('streak',streak<3);_hudT('streak','RACHA x'+streak);
 _hudT('wv',gameMode==='supervivencia'?'Día: '+survDay:'Oleada: '+wave);_hudT('mnT','$ '+money);_hudT('zcT','Zombis: '+((waveTotal-waveSpawned)+Z.length));_hudH('zc',gameMode==='supervivencia');
 _hudH('hotbar',st!=='play'&&st!=='inventory');if(st!=='play'&&st!=='inventory')_hudH('hbTip',true);
 _hudH('clock',!clockVisible);_hudT('clockT',fmtTime());
 const _ck=(gameMin>=360&&gameMin<1080)?'sun':'moon';if(_hudClock!==_ck){_hudClock=_ck;drawMiniIcon($('clockIco'),_ck)}
 const _wx=weather==='rain'?'rain':weather==='snow'?'snow':'sun';if(_hudWx!==_wx){_hudWx=_wx;drawMiniIcon($('wxIco'),_wx)}}
function dmgNum(x,y,n,z){if(Dm.length>24)Dm.shift();Dm.push({x:x+rr(-4,4),y:y-6,n:Math.round(n),l:.8,z:z})}