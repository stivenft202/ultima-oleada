/* rio_botella.js — Lleno mi botella vacia en el borde de mi rio azul.
   Solo vale el tile 37 del rio normal: no el arroyo/lago 43, no el
   agua verde ni morada del pantano 40 y no el mar 19. El icono sale
   sobre el tile de rio mas cercano si estoy a 2 tiles o menos de su
   centro y llevo alguna botella vacia en mi inventario o en mi barra. */
let rioBotellaLlenando=null;
function rioBotellaVacias(){
 let n=0;
 if(typeof inv!=='undefined')for(const s of inv)if(s&&s.id==='botellaVacia')n+=s.n||0;
 /* Mi barra normalmente refleja mi inventario; si una botella vive
    solo en una ranura de abajo tambien cuenta, sin duplicarla. */
 if(n<1&&typeof hotbar!=='undefined')for(const s of hotbar)if(s&&s.id==='botellaVacia')n+=s.n||1;
 return n;
}
function rioBotellaTarget(){
 if(!P||P.dead||st!=='play'||inCave)return null;
 if(typeof inTestZone!=='undefined'&&inTestZone)return null;
 if(typeof inCabana!=='undefined'&&(inCabana||inSotano))return null;
 if(typeof inBunker!=='undefined'&&inBunker)return null;
 if(rioBotellaVacias()<1&&!rioBotellaLlenando)return null;
 const ptx=Math.floor(P.x/T),pty=Math.floor(P.y/T);
 let best=null,bd=1e9;
 for(let j=pty-3;j<=pty+3;j++)for(let i=ptx-3;i<=ptx+3;i++){
  if(!M[j]||M[j][i]!==37)continue; /* solo mi rio azul normal */
  const x=i*T+16,y=j*T+16,d=Math.hypot(P.x-x,P.y-y);
  if(d<bd){bd=d;best={tx:i,ty:j,x:x,y:y,dist:d}}
 }
 if(!best||bd>2*T)return null; /* maximo 2 tiles del borde */
 return best;
}
function rioBotellaCandidates(cand){
 const t=rioBotellaTarget();if(!t)return;
 /* Mi E/A animada de siempre sale encima de la botella; el sprite
    de la botella lo dibujo sobre el agua en drawRioBotella. */
 cand('rioBotella',t.dist,t.x,t.y-24,()=>tryRioBotellaInteract(t));
}
function tryRioBotellaInteract(t){
 if(rioBotellaLlenando)return true;
 const target=t||rioBotellaTarget();if(!target)return false;
 if(rioBotellaVacias()<1)return false;
 rioBotellaLlenando={t:0,t0:performance.now(),tx:target.tx,ty:target.ty,x:target.x,y:target.y};
 if(typeof playAU==='function')playAU('botellaLlenarRio');
 if(P){P.useT=.35;P.useKind='pick'}
 return true;
}
function rioBotellaTick(dt){
 if(!rioBotellaLlenando)return;
 const f=rioBotellaLlenando;
 /* Si me alejo mas de 2 tiles se cancela sin gastar la botella. */
 if(!P||P.dead||Math.hypot(P.x-f.x,P.y-f.y)>2*T){rioBotellaLlenando=null;return}
 f.t=(performance.now()-f.t0)/1000; /* 2 segundos reales, aunque bajen los FPS */
 if(f.t<2)return;
 rioBotellaLlenando=null;
 if(rioBotellaVacias()<1)return;
 /* Quito una vacia y entra una con agua: si la vacia vivia solo en
    mi barra, la llena entra a mi inventario normal y mi barra se
    sincroniza sola. */
 let quitada=false;
 if(typeof inv!=='undefined'&&inv.some(s=>s&&s.id==='botellaVacia'))quitada=invRemove('botellaVacia',1)>0;
 if(!quitada&&typeof hotbar!=='undefined'){
  const s=hotbar.find(s=>s&&s.id==='botellaVacia');
  if(s){s.n=(s.n||1)-1;if(s.n<=0)hotbar[hotbar.indexOf(s)]=null;quitada=true}
 }
 if(quitada&&invAdd('botellaAgua',1)){
  if(typeof itemFeed==='function')itemFeed('botellaAgua',1);
  if(typeof sPickup==='function')sPickup();
 }
}
function drawRioBotella(cx,cy){
 if(st!=='play')return;
 const f=rioBotellaLlenando;
 const t=f?{x:f.x,y:f.y}:rioBotellaTarget();
 if(!t)return;
 /* Si otro interactuable mas cercano manda con mi E, no dejo la
    botella prometiendo una accion que no va a pasar. */
 if(!f&&typeof interactTarget==='function'){
  const it=interactTarget();
  if(it&&it.kind!=='rioBotella')return;
 }
 const x=Math.round(t.x-cx),y=Math.round(t.y-cy);
 if(x<-50||x>VW+50||y<-60||y>VH+60)return;
 const bob=Math.sin(Date.now()/260)*1.6;
 const w=16,h=27,dx=x-w/2,dy=y-h/2-18+bob;
 X.save();
 X.fillStyle='rgba(0,0,0,.25)';X.beginPath();X.ellipse(x,y+15,12,3.5,0,0,6.3);X.fill();
 const vacia=(typeof ITEM_ART!=='undefined')?ITEM_ART.botellaVacia:null;
 const llena=(typeof ITEM_ART!=='undefined')?ITEM_ART.botellaAgua:null;
 if(vacia&&vacia.complete&&vacia.naturalWidth&&!window.__thumbSinArchivo){
  X.imageSmoothingEnabled=true;X.shadowColor='rgba(10,35,55,.85)';X.shadowBlur=2;X.shadowOffsetY=1;
  X.drawImage(vacia,72,0,112,256,dx,dy,w,h); /* recorto el aire lateral de mi sprite cuadrado */
  if(f){
   /* La misma botella con agua se recorta desde abajo segun el
      avance de mis 2 segundos: se ve llenandose poco a poco. */
   const p=Math.max(0,Math.min(1,(performance.now()-f.t0)/2000));
   if(llena&&llena.complete&&llena.naturalWidth){
    X.save();X.beginPath();X.rect(dx,dy+h*(1-p),w,h*p);X.clip();
    X.drawImage(llena,72,0,112,256,dx,dy,w,h);X.fillStyle='rgba(25,135,225,.45)';X.fillRect(dx,dy+h*(1-p),w,h*p);X.restore();
   }
  }
 }else{
  /* Respaldo por codigo mientras carga mi sprite. */
  X.fillStyle='rgba(220,240,250,.9)';X.strokeStyle='#31556b';X.lineWidth=1.5;
  X.beginPath();X.moveTo(x-3,dy);X.lineTo(x+3,dy);X.lineTo(x+3,dy+7);
  X.quadraticCurveTo(x+9,dy+11,x+9,dy+19);X.lineTo(x+9,dy+h-3);
  X.quadraticCurveTo(x+9,dy+h,x+5,dy+h);X.lineTo(x-5,dy+h);
  X.quadraticCurveTo(x-9,dy+h,x-9,dy+h-3);X.lineTo(x-9,dy+19);
  X.quadraticCurveTo(x-9,dy+11,x-3,dy+7);X.closePath();X.fill();X.stroke();
  if(f){
   const p=Math.max(0,Math.min(1,(performance.now()-f.t0)/2000));
   X.fillStyle='rgba(55,155,220,.85)';
   X.fillRect(x-7,dy+h-3-(h-15)*p,14,(h-15)*p);
  }
 }
 X.restore();
 /* Mi E cafecita o mi A verde animada va siempre sobre la botella,
    aunque los iconos de ayuda generales esten apagados. */
 if(!f&&typeof drawEButton==='function')drawEButton(x,dy-11);
}
