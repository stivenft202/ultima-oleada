/* random_events.js — Eventos aleatorios del mundo: registro de fichas, motor de sorteos único y evento METEORITO.
   Scripts clásicos con globales compartidas: cargar en el orden de index.html. */
/* ---------- EVENTOS ALEATORIOS (2026-12-12) ----------
   Script exclusivo de eventos aleatorios del mundo. Cada evento es una
   FICHA en el registro RANDOM_EVENTS con: id, nombre, descripción,
   condiciones(ctx) — cuándo puede ocurrir —, sorteo(ctx,estado) — qué
   probabilidad toca hoy (null si hoy no toca; {p:1,obligatorio:true}
   si es seguro) — y ejecutar(ctx) — lo que pasa cuando sale. El MOTOR
   (randomEventsTick) es único para todos: una vez por día hace el
   sorteo de cada ficha, deja el evento «pendiente» si sale y lo ejecuta
   en cuanto las condiciones se cumplen. El estado de cada evento
   (cuántas veces ocurrió, si está pendiente, día del último sorteo y
   datos propios como el día programado) vive en randomEventsState y
   se guarda en la partida (save.js, clave eventosAleatorios); una
   partida nueva lo reinicia (resetRandomEvents, desde newGame).
   Forzar un evento con el modo DIOS NO gasta el conteo de la partida:
   es solo para probar.
   La ficha del METEORITO es la plantilla para futuros eventos: copiar
   su forma (condiciones + sorteo + ejecutar) y registrar la nueva. */

let randomEventsState={};
function randomEventState(id){
 if(!randomEventsState[id])randomEventsState[id]={count:0,pending:false,rolledDay:-1,lastDay:0};
 return randomEventsState[id];
}
function resetRandomEvents(){
 randomEventsState={};
 placedMeteors.length=0;meteorFx=null;
}
function randomEventsCtx(){
 const day=(typeof wxDayIndex==='function')?wxDayIndex():1;
 const ptx=Math.floor(P.x/T),pty=Math.floor(P.y/T);
 const biome=(typeof BM!=='undefined'&&BM&&BM[pty*MW+ptx]!==undefined)?BM[pty*MW+ptx]
   :((typeof biomeAt==='function')?biomeAt(ptx,pty):0);
 return{day,gameMin,mode:(typeof gameMode!=='undefined'?gameMode:'oleadas'),surface:!inCave&&!(typeof inBunker!=='undefined'&&inBunker)
   &&!(typeof inTestZone!=='undefined'&&inTestZone),
   daytime:gameMin>=420&&gameMin<1140, /* de día: 07:00-18:59 */
   biome,ptx,pty};
}
/* Motor único de sorteos: lo llama meteorTick (update.js) cada frame. */
function randomEventsTick(dt){
 if(st!=='play')return;
 const ctx=randomEventsCtx();
 for(const ev of RANDOM_EVENTS){
  const est=randomEventState(ev.id);
  if(est.rolledDay!==ctx.day&&gameMin>=720){ /* sorteo del día, a las 12:00 */
   est.rolledDay=ctx.day;
   const s=ev.sorteo(ctx,est);
   if(s&&(s.obligatorio||Math.random()<s.p))est.pending=true;
  }
  if(est.pending&&ev.condiciones(ctx)){
   if(ev.ejecutar(ctx)){est.pending=false;est.count++;est.lastDay=ctx.day}
  }
 }
}

/* ---------- EVENTO METEORITO (reglas nuevas 2026-12-12) ----------
   SOLO SUPERVIVENCIA (2026-12-16): el motor pregunta el modo en el
   ctx (gameMode); en oleadas la ficha ni sortea ni se ejecuta, y el
   forzado DIOS 15 también se bloquea. Antes el motor no miraba el
   modo y el «día» en oleadas era el número de oleada, así que podía
   caer en oleadas 5-9 de día en pradera/jungla.
   Sustituyen el sorteo anterior de 2%/4%. Ahora:
   - Primera vez: OBLIGATORIO entre el día 5 y el 9 (día y hora diurna
     sorteados al empezar la partida), solo de DÍA (07:00-18:59), solo
     en superficie, solo en jungla o pradera, nunca en la base ni cerca
     de exteriores (búnker, ruinas, edificios), nunca encima del
     jugador; mata a los enemigos cercanos como antes. Si entre el 5 y
     el 9 no se dan las condiciones (cueva, noche, otro bioma, base),
     queda pendiente y cae en la primera oportunidad diurna válida.
   - Segunda vez: solo desde el día 30, sorteo diario a las 12:00 con
     3% exacto (dentro del 1-5% que busco), mismas condiciones.
   - Tercera vez: solo desde el día 40, sorteo diario con 0,5%.
   - Después de la tercera: nunca más.
   El conteo y el estado se guardan en la partida; partida nueva
   reinicia. DIOS 15 lo fuerza para probar SIN gastar el conteo.
   La roca mide de 5 a 10 tiles, vuela 2 segundos con estela de fuego
   (hoja Pixelbolt de explosión reutilizada), deja cráter con pedacitos
   y la roca principal queda en el mundo (se guarda y se carga): nadie
   puede pisarla, hay que rodearla. Daño al jugador: la caída directa
   nunca le daña; la onda cercana, máximo 25 decreciente, sin muerte
   instantánea injusta. El dibujo vive en renderer.js y los sonidos en
   audio.js, como antes. */
let placedMeteors=[],meteorFx=null;
/* Huella de la roca (2026-12-13): elipse alineada con lo que se ve
   (semiancho visual .95r, base sur en m.y+r*.55). Antes el centro iba
   en m.y+r*.18 con ry=.6r: por el sur los pies se paraban a ~.23r de
   la base (hueco raro en el cráter) y por los lados se podía pisar
   el borde visual (.82r de colisión contra .95r de dibujo). Ahora
   centro m.y+r*.22, ry=.30r (sur en .52r, justo tras la base) y
   rx=.90r: pegado a la roca por el sur sin pisarla, y sin meterse
   en la silueta por este/oeste. */
function meteorSolidAt(x,y){if(inCave||(typeof inBunker!=='undefined'&&inBunker))return false;for(const m of placedMeteors){const r=m.d*T/2,dx=(x-m.x)/(r*.90),dy=(y-(m.y+r*.22))/(r*.30);if(dx*dx+dy*dy<1)return true}return false}
function meteorNearBase(){const ptx=Math.floor(P.x/T),pty=Math.floor(P.y/T);for(let ty=pty-8;ty<=pty+8;ty++)for(let tx=ptx-8;tx<=ptx+8;tx++){const t=M[ty]&&M[ty][tx];if(t===90||t===91||t===92||t===93||(t>=94&&t<=97))return true}const near=a=>(a||[]).some(o=>Math.max(Math.abs(o.tx-ptx),Math.abs(o.ty-pty))<=8);return near(placedBeds)||near(placedWorkbenches)||near(placedCampfires)}
function meteorSpotFree(cx,cy,d){const r=d/2+1;for(let ty=Math.floor(cy-r);ty<=Math.ceil(cy+r);ty++)for(let tx=Math.floor(cx-r);tx<=Math.ceil(cx+r);tx++){if(Math.hypot(tx+.5-cx,ty+.5-cy)>r)continue;const t=M[ty]&&M[ty][tx];if(t===undefined)return false;if(![0,1,6,7,11,12,13,16,20,32].includes(t))return false;if(sol(tx*T+16,ty*T+16))return false;if(typeof bedAt==='function'&&bedAt(tx,ty)>=0)return false;if(typeof workbenchAt==='function'&&workbenchAt(tx,ty)>=0)return false;if(typeof campfireAt==='function'&&campfireAt(tx,ty)>=0)return false}return true}
function meteorFindSpot(natural){let fallback=null;for(let i=0;i<(natural?900:320);i++){const d=5+Math.floor(Math.random()*6);const ang=Math.random()*Math.PI*2,dist=(5.5+Math.random()*4.5)*T;const x=P.x+Math.cos(ang)*dist,y=P.y+Math.sin(ang)*dist;if(Math.hypot(x-P.x,y-P.y)<(d/2+2.5)*T)continue;if(!meteorSpotFree(x/T,y/T,d))continue;if(natural&&!meteorSpotNatural(x/T,y/T,d))continue;if(Math.abs(x-P.x)<VW/2-30&&Math.abs(y-P.y)<VH/2-10)return{x,y,d};if(!fallback)fallback={x,y,d}}if(fallback)return fallback;for(let i=0;i<220;i++){const d=5;const ang=Math.random()*Math.PI*2,dist=(5.5+Math.random()*8)*T;const x=P.x+Math.cos(ang)*dist,y=P.y+Math.sin(ang)*dist;if(meteorSpotFree(x/T,y/T,d)&&(!natural||meteorSpotNatural(x/T,y/T,d)))return{x,y,d}}return null}
function startMeteor(forced,natural){if(typeof gameMode!=='undefined'&&gameMode!=='supervivencia'){if(forced)toast('EL METEORITO SOLO CAE EN SUPERVIVENCIA');return false}if(st!=='play'||inCave||(typeof inBunker!=='undefined'&&inBunker)||(typeof inTestZone!=='undefined'&&inTestZone)){if(forced)toast('EL METEORITO SOLO CAE EN LA SUPERFICIE');return false}if(meteorFx)return false;const s=meteorFindSpot(natural);if(!s){if(forced)toast('SIN TERRENO LIBRE PARA EL METEORITO');return false}meteorFx={x:s.x,y:s.y,d:s.d,t:0,dur:2,sx:s.x-430,sy:s.y-320,seed:Math.floor(Math.random()*1e9),forced:!!forced,natural:!!natural};playAU('meteorito_entrada',.95);return true}
/* DIOS 15 (arreglo 2026-12-13): lo pulsé y no cayó. Causa: el
   sitio exigía un círculo de 5-10 tiles totalmente libre de árboles,
   muros y objetos (meteorSpotFree con sol en todo el radio); en
   selva, playa o cerca de la base casi nunca existe y la búsqueda al
   azar se rendía en silencio práctico. Forzado ahora GARANTIZA caída:
   barrido determinista en anillos alrededor del jugador (6 a 26 tiles)
   buscando primero sitio perfecto de 5 tiles; si no hay, el sitio con
   menos obstáculos (nunca sobre el jugador ni sobre muros/baldosas de
   base/búnker: esos tiles vetan el centro), y la roca cae igual. */
function meteorFindSpotForced(){
 const ptx=Math.floor(P.x/T),pty=Math.floor(P.y/T);
 const veto=(cx,cy)=>{const t=M[Math.floor(cy)]&&M[Math.floor(cy)][Math.floor(cx)];
  return t===undefined||(t>=90&&t<=97)||(t>=111&&t<=124)||t===25||t===26||t===27||t===28||t===36||t===45||t===46||t===47};
 let best=null,bestScore=1e9;
 for(let r=6;r<=26;r++){
  for(let a=0;a<36;a++){
   const ang=a/36*Math.PI*2,cx=ptx+.5+Math.cos(ang)*r,cy=pty+.5+Math.sin(ang)*r;
   if(cx<4||cy<4||cx>=MW-4||cy>=MH-4)continue;
   if(veto(cx,cy))continue;
   if(meteorSpotFree(cx,cy,5))return{x:cx*T,y:cy*T,d:5+Math.floor(Math.random()*4)};
   /* puntuación: obstáculos dentro del radio de una roca de 5 */
   let bad=0;const rr2=3.5;
   for(let ty=Math.floor(cy-rr2);ty<=Math.ceil(cy+rr2);ty++)for(let tx=Math.floor(cx-rr2);tx<=Math.ceil(cx+rr2);tx++){
    if(Math.hypot(tx+.5-cx,ty+.5-cy)>rr2)continue;
    const t=M[ty]&&M[ty][tx];if(t===undefined){bad+=9;continue}
    if(![0,1,6,7,11,12,13,16,20,32,38,41,44].includes(t))bad+=2;
    if(sol(tx*T+16,ty*T+16))bad+=1;
   }
   const score=bad*10+r;
   if(score<bestScore){bestScore=score;best={x:cx*T,y:cy*T,d:5}}
  }
  if(best&&r>=14)break; /* ya hay candidato razonable cerca */
 }
 return best;
}
function godMeteor(){
 if(typeof gameMode!=='undefined'&&gameMode!=='supervivencia'){toast('EL METEORITO SOLO CAE EN SUPERVIVENCIA');return false}
 if(st!=='play'){toast('EL METEORITO SOLO CAE EN PARTIDA');return false}
 if(inCave||(typeof inBunker!=='undefined'&&inBunker)||(typeof inTestZone!=='undefined'&&inTestZone)){toast('EL METEORITO SOLO CAE EN LA SUPERFICIE');return false}
 if(meteorFx){toast('YA VIENE UN METEORITO');return false}
 const s=meteorFindSpotForced();
 if(!s){toast('SIN TERRENO PARA EL METEORITO');return false}
 meteorFx={x:s.x,y:s.y,d:s.d,t:0,dur:2,sx:s.x-430,sy:s.y-320,seed:Math.floor(Math.random()*1e9),forced:true,natural:false};
 playAU('meteorito_entrada',.95);toast('¡VIENE UN METEORITO!');return true;
}
function meteorImpact(fx){const r=fx.d*T/2;placedMeteors.push({x:fx.x,y:fx.y,d:fx.d,seed:fx.seed});grenadeFx.push({x:fx.x,y:fx.y-r*.3,t:0,w:Math.round(r*2.6)});playAU('meteorito_impacto',1);const pd=Math.hypot(P.x-fx.x,P.y-fx.y);shake=Math.max(shake,pd<340?16:pd<560?9:4);flashLight(fx.x,fx.y-r*.3,r*2.2);for(let i=0;i<90;i++){const a=Math.random()*6.283,sp=rr(60,420);Pa.push({x:fx.x+rr(-r*.5,r*.5),y:fx.y+rr(-8,8),vx:Math.cos(a)*sp,vy:Math.sin(a)*sp*.45-rr(60,240),l:rr(.5,1.4),c:['#5a4632','#7a6248','#3e3226','#ff9a3a','#ffd166'][i%5],s:rr(2,5)})}for(let i=0;i<26;i++){const a=Math.random()*6.283,sp=rr(15,110);Pa.push({x:fx.x+rr(-r*.55,r*.55),y:fx.y-rr(0,r*.35),vx:Math.cos(a)*sp,vy:-rr(30,95),l:rr(.9,2.1),c:['#6a5a48','#8a7a62','#4a3e30','#7a7a7a'][i%4],s:rr(5,10),k:'s'})}const killR=r+130;for(const z of Z){if(z.dead)continue;const d=Math.hypot(z.x-fx.x,(z.y-12)-fx.y);if(d<=killR){z.hp=0;z.dead=1;z.exploded=1;z.kb={vx:(z.x-fx.x)*2.2,vy:(z.y-fx.y)*2.2};blood(z.x,z.y-12,(z.x-fx.x)*2,(z.y-fx.y)*2,16)}}reap();if(pd<killR+90&&!godMode){const dmg=Math.max(0,Math.round(25*(1-pd/(killR+90))));if(dmg>0){P.hp=Math.max(1,P.hp-dmg);P.hu=.3;hurtFx(P.x,P.y);sHurt()}}if(typeof dynamiteChain==='function')dynamiteChain(fx.x,fx.y,killR);toast('¡HA CAÍDO UN METEORITO!')}
function meteorFallTick(dt){if(meteorFx){meteorFx.t+=dt;const p=Math.min(1,meteorFx.t/meteorFx.dur),e=p*p*(3-2*p)*.35+p*.65;const x=meteorFx.sx+(meteorFx.x-meteorFx.sx)*e,y=meteorFx.sy+(meteorFx.y-meteorFx.sy)*e;const _dl=Math.hypot(meteorFx.x-meteorFx.sx,meteorFx.y-meteorFx.sy)||1,_ux=(meteorFx.x-meteorFx.sx)/_dl,_uy=(meteorFx.y-meteorFx.sy)/_dl;for(let i=0;i<5;i++){const _b=rr(0,26),_sp=rr(50,150);Pa.push({x:x-_ux*_b+rr(-10,10),y:y-_uy*_b+rr(-8,8),vx:-_ux*_sp+rr(-22,22),vy:-_uy*_sp+rr(-22,22),l:rr(.3,.8),c:['#ff7a2a','#ffb03a','#ffe9a0','#8a7a68'][i%4],s:rr(3,7),k:'f'})}if(meteorFx.t>=meteorFx.dur){const fx=meteorFx;meteorFx=null;meteorImpact(fx)}}}

/* ¿El punto de impacto natural es válido? Centro en pradera (0) o
   jungla (3) y sin base ni exteriores cerca: ningún muro, baldosa de
   base, búnker, ruina o edificio en el radio de la roca + 5 tiles, y
   fuera del recinto cercado del búnker con margen. */
function meteorSpotNatural(cx,cy,d){
 const b=(typeof BM!=='undefined'&&BM)?BM[Math.floor(cy)*MW+Math.floor(cx)]
   :((typeof biomeAt==='function')?biomeAt(Math.floor(cx),Math.floor(cy)):0);
 if(b!==0&&b!==3)return false;
 if(typeof bunker!=='undefined'&&bunker&&bunker.fence){
  const f=bunker.fence;
  if(cx>f[0]-6&&cx<f[2]+6&&cy>f[1]-6&&cy<f[3]+6)return false;
 }
 const r=d/2+5;
 for(let ty=Math.floor(cy-r);ty<=Math.ceil(cy+r);ty++)
  for(let tx=Math.floor(cx-r);tx<=Math.ceil(cx+r);tx++){
   if(Math.hypot(tx+.5-cx,ty+.5-cy)>r)continue;
   const t=M[ty]&&M[ty][tx];if(t===undefined)return false;
   if(t===25||t===26||t===27||t===28||t===36||t===45||t===46||t===47
     ||(t>=90&&t<=97)||(t>=111&&t<=124))return false;
  }
 const near=a=>(a||[]).some(o=>Math.hypot(o.tx+.5-cx,o.ty+.5-cy)<=r);
 return !near(placedBeds)&&!near(placedWorkbenches)
   &&!near(placedCampfires);
}
const RANDOM_EVENTS=[
 {
  id:'meteorito',nombre:'METEORITO',
  descripcion:'Solo en supervivencia (nunca en oleadas): cae un meteorito en jungla o pradera de día: primera vez obligatoria entre el día 5 y el 9, segunda desde el día 30 con 3% diario, tercera desde el día 40 con 0,5% diario; después, nunca más.',
  condiciones(ctx){
   return ctx.mode==='supervivencia'&&ctx.surface&&ctx.daytime&&(ctx.biome===0||ctx.biome===3)
     &&!meteorNearBase()&&!meteorFx;
  },
  sorteo(ctx,est){
   if(ctx.mode!=='supervivencia')return null; /* oleadas: ni sorteo ni pendiente (2026-12-16) */
   if(est.count>=3)return null; /* tras la tercera, nunca más */
   if(est.count===0){
    if(!est.firstDay){est.firstDay=5+Math.floor(Math.random()*5);
      est.firstMin=480+Math.floor(Math.random()*540)} /* 08:00-16:59 */
    return(ctx.day>est.firstDay||(ctx.day===est.firstDay&&gameMin>=est.firstMin))
      ?{p:1,obligatorio:true}:null;
   }
   if(est.count===1)return ctx.day>=30?{p:.03}:null;
   return ctx.day>=40?{p:.005}:null;
  },
  ejecutar(){return startMeteor(false,true)}
 }
];
/* update.js llama meteorTick cada frame: motor de eventos + caída. */
function meteorTick(dt){randomEventsTick(dt);meteorFallTick(dt)}
