/* vagando.js — Mis zombis vagando por biomas en supervivencia.
   Viven en el mismo arreglo Z de siempre, así heredan colisiones,
   capas, armas, botín y experiencia sin duplicar sistemas; lo que
   los distingue es la marca z.vaga con su zona y su hogar. No se
   mezclan con la horda de la noche: no cuentan para su tope ni
   para su total, y de noche siguen vagando igual, aparte.
   Están desde el inicio, sin importar la hora. La abundancia es
   densidad: a más número, más juntos por zona (grupos) y más por
   superficie. En fácil todo baja a abundancia 1. Todos los tipos
   menos el jefe; el explosivo siempre vaga solito, nunca en
   grupo ni pegado a otro vagando. Si me ven cerca persiguen como
   siempre; si me alejo mucho vuelven a su zona vagando.
   Al morir vuelven en otro punto al azar de su bioma: 1 día de
   juego en fácil y normal, 12 horas en difícil. El guardado
   conserva cuáles están muertos y su hora de vuelta. */
const VAGA_ZONAS=[
 {clave:'ruinas',bioma:6,abundancia:3},
 {clave:'pantano',bioma:5,abundancia:1},
 {clave:'bunker',bioma:-1,abundancia:2},
 {clave:'pradera',bioma:0,abundancia:3}];
/* Densidad: tiles caminables por zombi según abundancia 1..5 y
   mínimo por zona (las ruinas son chicas: sin mínimo, su
   abundancia 3 se quedaría en 2 zombis y no se notaría). */
const VAGA_TILES_POR=[0,8000,4000,2000,1000,500];
const VAGA_MINIMO=[0,2,4,6,9,12];
/* Tamaño de grupo según abundancia: 1 vaga solo, 3 en grupos. */
const VAGA_GRUPO=[0,1,2,3,4,5];
let vagandoState={muertos:{},gen:{}};
let _vagaSlots=null,_vagaSlotsKey='',_vagaAreas=null,_vagaTickT=0,_vagaHogarCache={};
function vagaRng(semilla){let a=semilla>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function vagaAbsMin(){return ((typeof survDay!=='undefined'?survDay:1)-1)*1440+(typeof gameMin!=='undefined'?gameMin:0)}
function vagaAbundancia(zona){return (typeof diff!=='undefined'&&diff==='FACIL')?1:zona.abundancia}
function vagaRespawnMin(){return (typeof diff!=='undefined'&&diff==='DIFICIL')?720:1440}
/* Superficie caminable por bioma, contada una vez por mapa. */
function vagaAreas(){
 const clave=(typeof mapSeed!=='undefined'?mapSeed:0)+':'+MW+'x'+MH;
 if(_vagaAreas&&_vagaAreas.clave===clave)return _vagaAreas;
 const areas={};
 for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){
  if(!WALK_T.includes(M[y][x]))continue;
  const b=BM[y*MW+x];areas[b]=(areas[b]||0)+1;
 }
 _vagaAreas={clave,areas};
 return _vagaAreas;
}
function vagaCuota(zona){
 const a=vagaAbundancia(zona);
 if(zona.clave==='bunker')return a===1?3:6; /* anillo chico alrededor del búnker */
 const area=vagaAreas().areas[zona.bioma]||0;
 return Math.max(VAGA_MINIMO[a],Math.round(area/VAGA_TILES_POR[a]));
}
/* ¿Hay muros del jugador cerca? Solo entonces pago el chequeo de
   base cerrada, que es caro; en campo abierto ni lo intento. */
function vagaMurosCerca(tx,ty){
 for(let y=ty-16;y<=ty+16;y++)for(let x=tx-16;x<=tx+16;x++){
  const t=M[y]&&M[y][x];
  if(t===90||t===92||t===93)return true;
 }
 return false;
}
function vagaPuntoLibre(x,y,zona){
 const tx=Math.floor(x/T),ty=Math.floor(y/T);
 if(tx<2||ty<2||tx>=MW-2||ty>=MH-2)return false;
 if(zona.bioma>=0&&BM[ty*MW+tx]!==zona.bioma)return false;
 if(!WALK_T.includes(M[ty][tx]))return false;
 /* En pradera nada de playa: hierba y suelos de pradera. */
 if(zona.clave==='pradera'&&![0,6,7,13,20,32,41].includes(M[ty][tx]))return false;
 if(typeof blk==='function'&&blk(x,y))return false;
 const sx=(typeof initialSpawnTX!=='undefined'&&initialSpawnTX!==null)?initialSpawnTX*T+16:0;
 const sy=(typeof initialSpawnTY!=='undefined'&&initialSpawnTY!==null)?initialSpawnTY*T+16:0;
 if(Math.hypot(x-sx,y-sy)<26*T)return false; /* nunca pegados a donde nazco */
 if(vagaMurosCerca(tx,ty)&&typeof insidePlayerBase==='function'&&insidePlayerBase(tx,ty))return false;
 return true;
}
/* Punto al azar de la zona según el rng dado. El búnker es un
   anillo alrededor de su cerca y su edificio, sin entrar. */
function vagaPuntoAzar(rng,zona){
 for(let intento=0;intento<900;intento++){
  let x,y;
  if(zona.clave==='bunker'){
   if(typeof bunker==='undefined'||!bunker)return null;
   const x0=bunker.fence[0],y0=bunker.fence[1],x1=bunker.fence[2],y1=bunker.y+bunker.h-1;
   const lado=Math.floor(rng()*4),fuera=3+rng()*7;
   if(lado===0){x=(x0+rng()*(x1-x0))*T+16;y=(y0-fuera)*T+16}
   else if(lado===1){x=(x0+rng()*(x1-x0))*T+16;y=(y1+fuera)*T+16}
   else if(lado===2){x=(x0-fuera)*T+16;y=(y0+rng()*(y1-y0))*T+16}
   else{x=(x1+fuera)*T+16;y=(y0+rng()*(y1-y0))*T+16}
  }else{
   const tx=2+Math.floor(rng()*(MW-4)),ty=2+Math.floor(rng()*(MH-4));
   if(BM[ty*MW+tx]!==zona.bioma)continue;
   x=tx*T+16;y=ty*T+16;
  }
  if(vagaPuntoLibre(x,y,zona))return[x,y];
 }
 return null;
}
/* Tipo al azar: todos menos el jefe (5). Normal manda, corredor
   a veces, explosivo (6) raro y con tope por zona. */
function vagaTipo(rng,zona,explosivosYa){
 const topeExplosivo=zona.clave==='pradera'?4:1;
 const pool=[[0,62],[1,14],[2,6],[3,5],[4,7]];
 if(explosivosYa<topeExplosivo)pool.push([6,6]);
 let tot=0;for(const e of pool)tot+=e[1];
 let r=rng()*tot;
 for(const e of pool){r-=e[1];if(r<=0)return e[0]}
 return 0;
}
/* Lista de puestos vagando: cuota por zona, en grupos según la
   abundancia. El hogar de cada puesto sale de la semilla, su
   zona, su índice y su generación: al morir y volver, la
   generación sube y el hogar nuevo cae en otro punto del bioma.
   El explosivo no entra en grupo: su hogar se sortea solo y lejos
   de los demás hogares. */
function vagaSlots(){
 const clave=(typeof mapSeed!=='undefined'?mapSeed:0)+':'+(typeof diff!=='undefined'?diff:'NORMAL')+':'+MW;
 if(_vagaSlots&&_vagaSlotsKey===clave)return _vagaSlots;
 const slots=[];
 for(const zona of VAGA_ZONAS){
  const cuota=vagaCuota(zona),grupo=VAGA_GRUPO[vagaAbundancia(zona)];
  let explosivos=0;
  const tipos=[];
  for(let i=0;i<cuota;i++){
   let h=((typeof mapSeed!=='undefined'?mapSeed:7)*2654435761)^0x9A6A^Math.imul(i+1,104729);
   for(const c of zona.clave)h=Math.imul(h^c.charCodeAt(0),2654435761);
   const t=vagaTipo(vagaRng(h>>>0),zona,explosivos);
   if(t===6)explosivos++;tipos.push(t);
  }
  for(let i=0;i<cuota;i++){
   slots.push({id:'vaga:'+zona.clave+':'+i,zona:zona.clave,tipo:tipos[i],
    grupo:tipos[i]===6?-1:Math.floor(i/Math.max(1,grupo)),
    enGrupo:tipos[i]===6?0:i%Math.max(1,grupo)});
  }
 }
 _vagaSlots=slots;_vagaSlotsKey=clave;
 return slots;
}
function vagaZonaDe(clave){return VAGA_ZONAS.find(z=>z.clave===clave)}
/* Hogar actual de un puesto. Los de grupo comparten centro y se
   reparten alrededor; el explosivo, solo y lejos de otros. */
function vagaHogar(slot,hogaresYa){
 const zona=vagaZonaDe(slot.zona);
 const gen=vagandoState.gen[slot.id]||0;
 const cacheKey=slot.id+':'+gen;
 if(_vagaHogarCache[cacheKey])return _vagaHogarCache[cacheKey];
 const guardar=p=>{if(p)_vagaHogarCache[cacheKey]=p;return p};
 const semillaBase=((typeof mapSeed!=='undefined'?mapSeed:7)*40503)^0xB06A;
 if(slot.tipo===6){
  for(let intento=0;intento<24;intento++){
   const rng=vagaRng((semillaBase^slot.id.length*104729^gen*7919^intento*31^slot.zona.length*131)>>>0);
   const p=vagaPuntoAzar(rng,zona);
   if(!p)continue;
   if(hogaresYa&&hogaresYa.some(h=>Math.hypot(h[0]-p[0],h[1]-p[1])<9*T))continue;
   return guardar(p);
  }
  return null;
 }
 const rngCentro=vagaRng((semillaBase^slot.zona.length*131^slot.grupo*104729^gen*7919)>>>0);
 const centro=vagaPuntoAzar(rngCentro,zona);
 if(!centro)return null;
 if(slot.enGrupo===0)return guardar(centro);
 const rng=vagaRng((semillaBase^slot.zona.length*137^slot.grupo*31^slot.enGrupo*104729^gen*7919)>>>0);
 for(let intento=0;intento<60;intento++){
  const a=rng()*6.283,d=(1.5+rng()*3.5)*T;
  const x=centro[0]+Math.cos(a)*d,y=centro[1]+Math.sin(a)*d;
  if(vagaPuntoLibre(x,y,zona))return guardar([x,y]);
 }
 return guardar(centro);
}
/* Sincroniza puestos con Z: nace el que falta y ya cumplió su
   espera, nunca en la cara del jugador ni dentro de base, cueva
   o habitación de pruebas (ahí Z es de otra zona y ni toco). */
function vagandoSincronizar(){
 if(typeof gameMode==='undefined'||gameMode!=='supervivencia')return;
 if(typeof inCave!=='undefined'&&(inCave||inBunker||inTestZone))return;
 if(typeof calmMode!=='undefined'&&calmMode)return;
 if(!P||typeof BM==='undefined'||!BM||typeof M==='undefined'||!M)return;
 const ahora=vagaAbsMin(),slots=vagaSlots().slice().sort((a,b)=>(a.tipo===6)-(b.tipo===6)),hogares=[];
 for(const slot of slots){
  const vivo=Z.some(z=>z.vaga&&z.vaga.id===slot.id&&!z.dead);
  const hogar=vagaHogar(slot,hogares);
  if(hogar)hogares.push(hogar);
  if(vivo)continue;
  const vuelve=vagandoState.muertos[slot.id];
  if(vuelve&&ahora<vuelve)continue;
  if(!hogar)continue;
  if(Math.hypot(P.x-hogar[0],P.y-hogar[1])<320)continue; /* nunca encima de mí */
  if(vagaMurosCerca(Math.floor(hogar[0]/T),Math.floor(hogar[1]/T))&&typeof insidePlayerBase==='function'&&insidePlayerBase(Math.floor(hogar[0]/T),Math.floor(hogar[1]/T)))continue; /* base cerrada construida después: no nace dentro */
  if(typeof placedBeds!=='undefined'&&placedBeds.some(b=>Math.hypot(b.tx*T-hogar[0],b.ty*T-hogar[1])<12*T))continue;
  delete vagandoState.muertos[slot.id];
  const antes=Z.length;
  spawnZAt(hogar[0],hogar[1],slot.tipo);
  if(Z.length>antes){
   const z=Z[Z.length-1];
   z.vaga={id:slot.id,zona:slot.zona,hx:hogar[0],hy:hogar[1]};
   z.hpMax=z.hp;z._hpPrev=z.hp;z.vagaAggro=0;
  }
 }
}
function vagandoTick(dt){
 _vagaTickT-=dt;
 if(_vagaTickT>0)return;
 _vagaTickT=.5;
 vagandoSincronizar();
}
/* Al morir un vagando apunto su vuelta y subo su generación para
   que el hogar nuevo caiga en otro punto de su bioma. Lo llama
   reap() antes de kill(), igual que caveZombieDown. */
function vagandoDown(z){
 if(!z.vaga)return;
 vagandoState.muertos[z.vaga.id]=vagaAbsMin()+vagaRespawnMin();
 vagandoState.gen[z.vaga.id]=(vagandoState.gen[z.vaga.id]||0)+1;
}
function vagandoReset(){
 vagandoState={muertos:{},gen:{}};
 _vagaSlots=null;_vagaSlotsKey='';_vagaAreas=null;_vagaTickT=0;_vagaHogarCache={};
}
function vagandoSave(){return vagandoState}
function vagandoLoad(d){
 vagandoState={muertos:{},gen:{}};
 if(d&&typeof d==='object'){
  if(d.muertos&&typeof d.muertos==='object')vagandoState.muertos=d.muertos;
  if(d.gen&&typeof d.gen==='object')vagandoState.gen=d.gen;
 }
 _vagaTickT=0;
}
/* Conteo para verificar: puestos y vivos por zona. */
function vagandoConteo(){
 const out={};
 for(const slot of vagaSlots()){
  out[slot.zona]=out[slot.zona]||{puestos:0,vivos:0,tipos:{}};
  out[slot.zona].puestos++;
  out[slot.zona].tipos[slot.tipo]=(out[slot.zona].tipos[slot.tipo]||0)+1;
 }
 for(const z of Z)if(z.vaga&&!z.dead&&out[z.vaga.zona])out[z.vaga.zona].vivos++;
 return out;
}
