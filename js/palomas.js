/* Paloma gris de playa y pradera: grupitos que caminan picoteando
   el suelo de dia, salen volando en circulo si me acerco y vuelven
   a aterrizar cerca de su sitio. De noche no estan: llegan con el
   amanecer y se van al anochecer. Si las mato sueltan carne de ave
   y plumas, y no vuelven hasta el dia siguiente, como mis demas
   animales. Si la cazo limpio desaparece y queda mi carne de ave
   con las plumas; si la destrozo con un arma que no deja botin,
   queda el cadaver, mayormente boca arriba y a veces acurrucado
   boca abajo, y pasada una hora de juego, fuera de mi vista, se
   convierte solo en carne de ave. El tamano lo medi contra mi personaje y un zombi, que
   miden unos 46 px de alto: la paloma mide 20 px de pico a cola y
   unos 17 px de alto parada, bien mas pequena que ellos. La pinto
   solo en grises y negro, con degradados y moteado, sin cuello
   verde ni tornasol. */
let Palomas=[],PalomaGrupos=[],palomasState={muertas:{},grupos:{}},palGruposListos=false;
const PAL_LARGO=20,PAL_ANCHO=11,PAL_ALTO=17;
const PAL_SUSTO=3*T; /* solo se asusta si me ve a 3 tiles o menos: mas lejos sigue picoteando tranquila, aunque corra o mine */
const PAL_HP=[14,18,22];
let palSonidoLog=[];
function palDiff(){return (typeof diff!=='undefined'&&diff==='facil')?0:(typeof diff!=='undefined'&&diff==='dificil')?2:1}
function palAbsMin(){return (typeof survDay!=='undefined'?survDay:1)*1440+(typeof gameMin!=='undefined'?gameMin:720)}
function palEsDia(){const m=(typeof gameMin!=='undefined'?gameMin:720)%1440;return m>=345&&m<1110} /* 05:45 a 18:30: con el amanecer ya estan, al anochecer se van */
function palRng(s){return function(){s=(s*1664525+1013904223)>>>0;return s/4294967296}}
function palBloqueada(x,y){
 if(typeof inCave!=='undefined'&&inCave)return true;
 const tx=Math.floor(x/T),ty=Math.floor(y/T);
 const t=(typeof M!=='undefined'&&M[ty])?M[ty][tx]:0;
 if([3,6,7,21,22,23,30,31,33,42,43,53,100,107].includes(t))return true;
 if(typeof arbustoBayaSolidAt==='function'&&arbustoBayaSolidAt(tx,ty))return true;
 if(typeof solP==='function'&&solP(x,y))return true;
 if(typeof blk==='function'&&blk(x,y))return true;
 return false}
function palSueloOk(tx,ty){
 if(!M[ty]||M[ty][tx]===undefined)return false;
 const t=M[ty][tx],bm=BM?BM[ty*MW+tx]:0;
 if((t===20||t===32)&&bm!==1)return true; /* arena de playa, no la del desierto */
 if(t===0&&bm===0)return true; /* hierba de pradera */
 return false}
function palGenerarGrupos(){
 const rng=palRng(((typeof mapSeed!=='undefined'?mapSeed:7)*2654435761^0x9A10)>>>0);
 const grupos=[],cuota={playa:6,pradera:7};
 for(const zona of['playa','pradera']){
  let puestas=0,guardia=0;
  while(puestas<cuota[zona]&&guardia++<90000){
   const tx=1+Math.floor(rng()*(MW-2)),ty=1+Math.floor(rng()*(MH-2));
   const t=M[ty][tx],bm=BM[ty*MW+tx];
   if(zona==='playa'&&!((t===20||t===32)&&bm!==1))continue;
   if(zona==='pradera'&&!(t===0&&bm===0))continue;
   const x=tx*T+16,y=ty*T+16;
   if(palBloqueada(x,y))continue;
   if(grupos.some(g=>Math.hypot(g.x-x,g.y-y)<13*T))continue;
   grupos.push({id:'paloma:'+zona+':'+puestas,zona,x,y,n:3+Math.floor(rng()*3)});puestas++}}
 for(const g of grupos){const st=palomasState.grupos[g.id];
  if(st&&typeof st.x==='number'){g.x=st.x;g.y=st.y}}
 PalomaGrupos=grupos;palGruposListos=true;return grupos}
function palNueva(g,i){
 const d=palDiff(),ang=i*2.4+.7,rad=i?14+(i%3)*11:0;
 const hx=g.x+Math.cos(ang)*rad,hy=g.y+Math.sin(ang)*rad*.7;
 return{id:g.id+':'+i,grupo:g.id,zona:g.zona,x:hx,y:hy,hx,hy,
  hp:PAL_HP[d],hpMax:PAL_HP[d],dir:Math.random()*6.283,vel:0,
  estado:'pica',t:.4+Math.random()*1.6,ph:Math.random()*6.283,
  z:0,flash:0,muerta:false,muertaT:0,cooT:3+Math.random()*10,
  vuelo:null,tono:Math.random()}}
function palSincronizar(){
 if(!palGruposListos)palGenerarGrupos();
 const ahora=palAbsMin(),dia=palEsDia();
 Palomas=Palomas.filter(a=>a.estado!=='ausente'&&!(a.muerta&&!a.cadaver&&a.muertaT<=0));
 if(!dia)return; /* de noche no nacen: llegan con el amanecer */
 for(const g of PalomaGrupos){
  /* Ciclo de visita: el grupito esta un rato picoteando, se va
     volando y tarda de 1 a 3 horas de juego en regresar al mismo
     lugar; a veces tarda mas, hasta 6 horas, al azar. */
  let gst=palomasState.grupos[g.id];
  if(!gst){gst=palomasState.grupos[g.id]={x:g.x,y:g.y,
   presenteHasta:ahora+35+((g.x*7+g.y*13)%55),vuelveEn:0}}
  if(gst.vuelveEn&&ahora<gst.vuelveEn)continue; /* todavia no regresa */
  if(gst.vuelveEn&&ahora>=gst.vuelveEn){
   gst.vuelveEn=0;gst.presenteHasta=ahora+35+Math.random()*55;
   palReubicarCerca(g);gst.x=g.x;gst.y=g.y;
   for(let i=0;i<g.n;i++){const id=g.id+':'+i;
    if(Palomas.some(a=>a.id===id)||(palomasState.muertas[id]||0)>ahora)continue;
    const a=palNueva(g,i);palAterrizar(a);Palomas.push(a)}
   continue}
  if(gst.presenteHasta&&ahora>=gst.presenteHasta){
   const presentes=Palomas.filter(a=>a.grupo===g.id&&!a.muerta&&a.estado!=='vuela'&&a.estado!=='seva');
   if(presentes.length&&P&&Math.hypot(P.x-g.x,P.y-g.y)<900){
    /* Se van volando delante de mi y regresan en 1 a 3 horas. */
    gst.presenteHasta=0;
    gst.vuelveEn=ahora+(Math.random()<.2?180+Math.random()*180:60+Math.random()*120);
    for(const a of presentes)palSeVa(a);
    continue}
   if(!presentes.length){
    if(ahora-gst.presenteHasta>240){gst.presenteHasta=ahora+35+Math.random()*55} /* paso la noche: regresan con el amanecer */
    else{gst.presenteHasta=0;
     gst.vuelveEn=ahora+(Math.random()<.2?180+Math.random()*180:60+Math.random()*120);
     continue}}
   gst.presenteHasta=ahora+20; /* lejos de mi: espero a que se vea la ida */
  }
  for(let i=0;i<g.n;i++){
   const id=g.id+':'+i;
   if(Palomas.some(a=>a.id===id))continue;
   if((palomasState.muertas[id]||0)>ahora)continue;
   const a=palNueva(g,i);
   if(typeof insidePlayerBase==='function'&&insidePlayerBase(Math.floor(a.hx/T),Math.floor(a.hy/T)))continue; /* grupo dentro de base cerrada: no nace hasta abrirla */
   if(!palCargaPendiente&&P&&Math.hypot(P.x-a.hx,P.y-a.hy)<190)continue; /* no me nacen encima: aparecen cuando me alejo; al cargar si, como estaban */
   if(palBloqueada(a.hx,a.hy)){a.hx=g.x;a.hy=g.y;a.x=g.x;a.y=g.y}
   Palomas.push(a)}}
 palCargaPendiente=false}
/* Mi paloma inicial: al empezar una partida nueva ya esta
   picoteando hacia el bioma verde, ocho tiles mas alla de donde
   la tenia antes en la arena, pero todavia dentro de la pantalla
   para verla nada mas entrar. Se queda 10 segundos de juego y
   luego se va volando; si me acerco mucho antes, se va en ese
   momento. */
function palPalomaInicial(){
 if(!P)return null;
 palomasReset();
 let sitio=null;
 /* Antes quedaba a unos 3 tiles hacia la arena; ahora la corro
    8 tiles hacia el verde (oeste-noroeste en la playa inicial) y
    busco el primer suelo verde libre alrededor de ese punto. */
 const baseX=P.x-5*T,baseY=P.y-3*T;
 for(let intento=0;intento<160&&!sitio;intento++){
  const ang=intento*2.39996,rad=(intento%9)*7;
  const x=baseX+Math.cos(ang)*rad,y=baseY+Math.sin(ang)*rad*.78;
  const tx=Math.floor(x/T),ty=Math.floor(y/T);
  if(Math.abs(x-P.x)>VW/2-34||Math.abs(y-P.y)>VH/2-34)continue;
  if(!M[ty]||M[ty][tx]!==0||!BM||BM[ty*MW+tx]!==0)continue;
  if(palBloqueada(x,y))continue;
  sitio={x,y};
 }
 if(!sitio)sitio={x:baseX,y:baseY};
 const g={id:'paloma:inicial',zona:'pradera',x:sitio.x,y:sitio.y,n:1};
 const a=palNueva(g,0);
 a.x=a.hx=sitio.x;a.y=a.hy=sitio.y;
 a.estado='pica';a.t=1.2;a.inicialT=10;
 a.dir=Math.atan2(P.y-a.y,P.x-a.x);
 Palomas.push(a);
 return a;
}
/* Guardo tambien cada paloma viva con su lugar y su estado: antes
   solo guardaba las muertas y la visita de cada grupo, asi que al
   cargar la lista quedaba vacia y la que estaba picoteando en el
   suelo desaparecia (la inicial ni grupo tiene, no volvia nunca;
   las de grupo no renacian cerca de mi por la regla de no nacer
   encima). La del carril de pruebas no se guarda: esa la pone la
   habitacion al entrar. */
function palomasSave(){return{muertas:palomasState.muertas,grupos:palomasState.grupos,
 vivas:Palomas.filter(a=>a.estado!=='ausente'&&!(a.grupo||'').startsWith('carril:')).map(a=>({
  id:a.id,grupo:a.grupo,zona:a.zona,x:a.x,y:a.y,hx:a.hx,hy:a.hy,
  hp:a.hp,hpMax:a.hpMax,dir:a.dir,estado:a.estado,t:a.t,ph:a.ph,z:a.z||0,
  muerta:a.muerta?1:0,muertaT:a.muertaT||0,cooT:a.cooT,tono:a.tono,
  cadaver:a.cadaver?1:0,poseMuerte:a.poseMuerte||null,muerteEn:a.muerteEn||0,
  inicialT:a.inicialT,vuelo:a.vuelo||null}))}}
let palCargaPendiente=false;
function palomasLoad(d){
 palomasState={muertas:(d&&d.muertas)||{},grupos:(d&&d.grupos)||{}};
 Palomas=[];PalomaGrupos=[];palGruposListos=false;
 const ahora=palAbsMin();
 for(const s of((d&&d.vivas)||[])){
  if(!s||typeof s.x!=='number'||typeof s.y!=='number')continue;
  if(!s.muerta&&(palomasState.muertas[s.id]||0)>ahora)continue; /* muerta hasta manana: no revive al cargar */
  const _gst=palomasState.grupos[s.grupo];
  if(_gst&&_gst.vuelveEn&&ahora<_gst.vuelveEn&&s.estado!=='seva')continue; /* el grupo esta de visita fuera: solo vuelve a su hora */
  Palomas.push({id:s.id,grupo:s.grupo,zona:s.zona||'pradera',
   x:s.x,y:s.y,hx:typeof s.hx==='number'?s.hx:s.x,hy:typeof s.hy==='number'?s.hy:s.y,
   hp:typeof s.hp==='number'?s.hp:PAL_HP[palDiff()],
   hpMax:typeof s.hpMax==='number'?s.hpMax:PAL_HP[palDiff()],
   dir:s.dir||0,vel:0,estado:s.estado||'pica',t:s.t||1,ph:s.ph||0,
   z:s.z||0,flash:0,muerta:!!s.muerta,muertaT:s.muertaT||0,
   cooT:s.cooT||5,vuelo:s.vuelo||null,tono:s.tono||0,
   cadaver:!!s.cadaver,poseMuerte:s.poseMuerte||null,muerteEn:s.muerteEn||0,
   inicialT:typeof s.inicialT==='number'?s.inicialT:undefined})}
 /* Si la visita de un grupo ya vencio justo al guardar, al cargar
    no se van de golpe delante de mi: les doy un rato mas. Y en
    guardados viejos sin palomas vivas, la primera sincronizacion
    deja renacer al grupo aunque este cerca, como estaba. */
 for(const id in palomasState.grupos){const gst=palomasState.grupos[id];
  if(gst&&!gst.vuelveEn&&gst.presenteHasta&&gst.presenteHasta<=ahora)
   gst.presenteHasta=ahora+35}
 palCargaPendiente=true}
function palomasReset(){palomasState={muertas:{},grupos:{}};Palomas=[];PalomaGrupos=[];palGruposListos=false;palCargaPendiente=false}
function palSonido(tipo,vol){
 palSonidoLog.push(tipo);if(palSonidoLog.length>40)palSonidoLog.shift();
 /* Grabaciones reales de Freesound, CC0: arrullo «pigeon walking
    and cooing» y aleteo «pigeons flying wings noise», ambas de
    5ro4 (ver assets/CREDITS.txt). Si el audio de archivos no esta
    listo, queda mi respaldo sintetizado de abajo. */
 if(typeof playAU==='function'&&typeof SND!=='undefined'&&SND[tipo==='arrullo'?'palomaArrullo':'palomaAleteo']){
  playAU(tipo==='arrullo'?'palomaArrullo':'palomaAleteo',Math.min(1,vol*5.5));return}
 if(typeof tn!=='function'||typeof AC==='undefined'||!AC)return;
 if(tipo==='arrullo'){
  /* Arrullo suave: dos pulsos graves que bajan, como una paloma de verdad. */
  tn(520,.16,'sine',vol,430);setTimeout(()=>tn(460,.22,'sine',vol*.9,360),190);
 }else if(tipo==='aleteo'&&typeof nz==='function'){
  /* Aleteo: tres rafagas cortas de ruido filtrado al despegar. */
  nz(.09,vol,900);setTimeout(()=>nz(.09,vol*.9,800),110);setTimeout(()=>nz(.1,vol*.8,700),230);
 }}
function palReubicarCerca(g){
 /* De vez en cuando el grupito que regresa aterriza cerca de mi
    base o de donde estoy, si estoy en playa o pradera, y ese pasa
    a ser su lugar para las proximas visitas. */
 if(!P)return;
 let ax=P.x,ay=P.y;
 if(typeof placedFlags!=='undefined'){const f=placedFlags.find(f=>f.base);
  if(f){ax=f.tx*T+16;ay=f.ty*T+16}}
 if(Math.hypot(g.x-ax,g.y-ay)<800)return; /* ya esta cerca */
 if(Math.random()>.55)return;
 const ptx=Math.floor(ax/T),pty=Math.floor(ay/T);
 if(!palSueloOk(ptx,pty)&&!(BM&&BM[pty*MW+ptx]===0))return;
 for(let intento=0;intento<60;intento++){
  const ang=Math.random()*6.283,rad=240+Math.random()*200;
  const x=ax+Math.cos(ang)*rad,y=ay+Math.sin(ang)*rad;
  const tx=Math.floor(x/T),ty=Math.floor(y/T);
  if(!palSueloOk(tx,ty)||palBloqueada(x,y))continue;
  if(typeof insidePlayerBase==='function'&&insidePlayerBase(tx,ty))continue;
  g.x=x;g.y=y;g.zona=(M[ty][tx]===20||M[ty][tx]===32)?'playa':'pradera';return}}
function palAterrizar(a){
 /* Llega volando en circulo y aterriza en su sitio. */
 const ang0=Math.random()*6.283,radio=70+Math.random()*40;
 a.estado='vuela';a.z=52;
 a.x=a.hx+Math.cos(ang0)*radio;a.y=a.hy+Math.sin(ang0)*radio*.72;
 a.vuelo={t:0,dur:5.2,cx:a.hx,cy:a.hy,radio,ang0,giro:Math.random()<.5?1:-1,
  x0:a.x,y0:a.y,laps:.85,aterriza:true};
 const dP=P?Math.hypot(P.x-a.x,P.y-a.y):9999;
 if(dP<340)palSonido('aleteo',Math.max(.04,.13*(1-dP/360)))}
function palSeVa(a){
 if(a.muerta||a.estado==='seva')return;
 a.estado='seva';a.t=4.6;a.dir=Math.random()*6.283;a.vel=0;
 const dP=P?Math.hypot(P.x-a.x,P.y-a.y):9999;
 if(dP<340)palSonido('aleteo',Math.max(.04,.15*(1-dP/360)))}
function palDespegar(a,lejos){
 if(a.muerta||a.estado==='vuela')return;
 const dP=P?Math.hypot(P.x-a.x,P.y-a.y):300;
 const giro=Math.random()<.5?1:-1;
 /* Vuela en circulo alrededor de su sitio y vuelve a aterrizar
    cerca de donde estaba: el centro del circulo es su casa. */
 const radio=64+Math.random()*46;
 const ang0=Math.atan2(a.y-a.hy,a.x-a.hx);
 a.estado='vuela';a.vel=0;
 a.vuelo={t:0,dur:lejos?8.5:6+Math.random()*2.4,cx:a.hx,cy:a.hy,radio,ang0,giro,
  x0:a.x,y0:a.y,laps:lejos?1.6:1.15+Math.random()*.5};
 if(dP<340)palSonido('aleteo',Math.max(.04,.16*(1-dP/360)));
 /* El grupito entero se asusta junto, como las palomas de verdad. */
 for(const b of Palomas){
  if(b===a||b.muerta||b.estado==='vuela'||b.grupo!==a.grupo)continue;
  if(Math.hypot(b.x-a.x,b.y-a.y)<120&&(!P||Math.hypot(P.x-b.x,P.y-b.y)<=PAL_SUSTO))setTimeout(()=>palDespegar(b,lejos),90+Math.random()*160)}}
/* Botin solo si la cazo limpio: con fusil de caza, pistola,
   revolver, ballesta o subfusil, o en el suelo con arma blanca,
   hacha, martillo o punos. Con escopeta, rifle, ametralladora,
   recortada, lanzallamas, cohete o explosion queda destrozada y
   no suelta nada, aunque cualquier arma la puede danar. */
const PAL_ARMAS_BOTIN=[0,2,5,6,12]; /* pistola, subfusil, revolver, fusil de caza, ballesta */
function palDaBotin(a,arma){
 if(arma==='explosion')return false;
 if(typeof arma==='number')return PAL_ARMAS_BOTIN.includes(arma);
 if(typeof arma==='string')return (a.z||0)<=6; /* cuerpo a cuerpo solo en el suelo */
 return false}
function palHerir(a,dmg,kx,ky,arma){
 if(!a||a.muerta)return false;
 a.hp-=dmg;a.flash=.12;
 if(typeof dmgNum==='function')dmgNum(a.x,a.y-16-a.z,dmg,a);
 if(a.hp<=0){a.muerta=true;a.vel=0;a.estado='muerta';a.z=0;a.vuelo=null;
  palomasState.muertas[a.id]=((typeof survDay!=='undefined'?survDay:1)+1)*1440+345; /* vuelve al amanecer del dia siguiente */
  if(arma==='explosion')a.sinBotin=true; /* explosivo: destrozada y sin botin, ni carne despues */
  if(palDaBotin(a,arma)){
   /* Caza limpia: la paloma desaparece y en su lugar queda mi
      carne de ave con las plumas, recogible con E o A. */
   a.cadaver=false;a.muertaT=0;
   if(typeof Pk!=='undefined'){
    Pk.push({x:a.x-7,y:a.y+5,kind:'res',id:'ave',n:1});
    Pk.push({x:a.x+8,y:a.y+6,kind:'res',id:'pluma',n:2})}
  }else{
   /* Destrozada: no suelta nada y queda el cadaver, mayormente
      boca arriba y a veces acurrucado boca abajo. Pasada una
      hora de juego, fuera de mi vista, se convierte en carne. */
   a.cadaver=true;a.muertaT=0;a.muerteEn=palAbsMin();
   a.poseMuerte=Math.random()<.75?'arriba':'abajo';
  }
  if(typeof Pa!=='undefined')for(let i=0;i<9;i++)
   Pa.push({x:a.x,y:a.y-8-a.z,vx:(Math.random()-.5)*90,vy:-20-Math.random()*50,l:.7+Math.random()*.5,c:i%3?'#c9ccd4':'#8f96a3',s:2.4,k:'f'});
  for(const b of Palomas)if(b!==a&&!b.muerta&&b.grupo===a.grupo)palDespegar(b,true);
 }else palDespegar(a,true); /* herida y viva: sale volando */
 return true}
function palMeleeHit(mid){
 let best=null,bd=1e9;const rango=(typeof MELEE_RANGE!=='undefined'&&MELEE_RANGE[mid])||40;
 for(const a of Palomas){if(a.muerta||a.z>26)continue; /* volando alto no la alcanzo a golpes */
  const d=Math.hypot(a.x-P.x,(a.y-10-a.z)-(P.y-12));
  if(d<rango+12){let da=Math.abs(Math.atan2((a.y-10-a.z)-(P.y-12),a.x-P.x)-aim);
   if(da>Math.PI)da=2*Math.PI-da;
   if(da<Math.PI/3&&d<bd){bd=d;best=a}}}
 if(!best)return false;
 return palHerir(best,(typeof MELEE_DMG!=='undefined'&&MELEE_DMG[mid])||12,Math.cos(aim)*4,Math.sin(aim)*4,mid||'blanca')}
function palPunchHit(){
 let best=null,bd=1e9;
 for(const a of Palomas){if(a.muerta||a.z>6)continue;
  const d=Math.hypot(a.x-P.x,(a.y-10)-(P.y-12));
  if(d<44){let da=Math.abs(Math.atan2((a.y-6)-(P.y-12),a.x-P.x)-aim);
   if(da>Math.PI)da=2*Math.PI-da;
   if(da<Math.PI/3&&d<bd){bd=d;best=a}}}
 if(!best)return false;
 if(typeof playAU==='function')playAU('punch2');
 return palHerir(best,7,Math.cos(aim)*4,Math.sin(aim)*4,'puno')}
function palBulletHit(b){
 for(const a of Palomas){if(a.muerta)continue;
  const dx=a.x-b.x,dy=(a.y-6-a.z)-b.y;
  if((dx/10)**2+(dy/9)**2<1)return palHerir(a,b.dmg||10,b.vx*.02,b.vy*.02,typeof b.w==='number'?b.w:-1)}
 return false}
function palMover(a,ang,vel,dt){
 for(const giro of[0,.7,-.7,1.4,-1.4]){
  const nx=a.x+Math.cos(ang+giro)*vel*dt,ny=a.y+Math.sin(ang+giro)*vel*dt;
  if(palBloqueada(nx,ny))continue;
  let choca=false;
  for(const b of Palomas)if(b!==a&&!b.muerta&&b.estado!=='vuela'&&Math.hypot(nx-b.x,ny-b.y)<11){choca=true;break}
  if(choca)continue;
  a.x=nx;a.y=ny;a.dir=ang+giro;a.vel=vel;return true}
 a.vel=0;return false}
function palomasTick(dt){
 if(typeof inCave!=='undefined'&&inCave)return;
 palSincronizar();
 const dia=palEsDia();
 for(const a of Palomas){
  a.flash=Math.max(0,a.flash-dt);
  if(a.muerta){a.z=0;a.vel=0;
   if(a.cadaver&&palAbsMin()>=a.muerteEn+60&&P&&
      Math.hypot(P.x-a.x,P.y-a.y)>Math.max(VW,VH)/2+90){
    /* Ya paso una hora y no la estoy viendo: el cadaver se
       convierte solo en mi carne de ave, sin plumas. */
    if(!a.sinBotin&&typeof Pk!=='undefined')Pk.push({x:a.x,y:a.y+5,kind:'res',id:'ave',n:1});
    a.cadaver=false;a.estado='ausente';
   }
   continue}
  const dP=P?Math.hypot(P.x-a.x,P.y-a.y):9999;
  if(a.estado==='seva'){
   a.t-=dt;a.x+=Math.cos(a.dir)*195*dt;a.y+=Math.sin(a.dir)*195*dt;
   a.z=Math.min(62,(a.z||0)+dt*26);a.ph+=dt*22;
   if(a.t<=0){a.estado='ausente';a.z=0}
   continue}
  if(a.estado==='vuela'&&a.vuelo){
   const v=a.vuelo;v.t+=dt;const k=Math.min(1,v.t/v.dur);
   const ang=v.ang0+v.giro*k*v.laps*6.283;
   const tx=v.cx+Math.cos(ang)*v.radio,ty=v.cy+Math.sin(ang)*v.radio*.72;
   /* Despegue y aterrizaje suaves: salgo de mi punto, doy la
      vuelta y bajo cerca de casa; la altura es una campana. */
   const mezcla=Math.min(1,v.t/.7),baja=k>.82?(k-.82)/.18:0;
   a.x=v.x0+(tx-v.x0)*mezcla;a.y=v.y0+(ty-v.y0)*mezcla;
   if(baja>0){a.x+=(a.hx-a.x)*baja*.5;a.y+=(a.hy-a.y)*baja*.5}
   a.z=v.aterriza?(1-k)*52:Math.sin(Math.min(1,k)*Math.PI)*50;
   /* La tangente de mi elipse: derivada de (cos, sin*.72). Antes
      sumaba media vuelta cuando el giro era negativo y la cabeza
      quedaba mirando justo al contrario de hacia donde volaba. */
   a.dir=Math.atan2(Math.cos(ang)*.72*v.giro,-Math.sin(ang)*v.giro);
   a.ph+=dt*22;
   if(k>=1){
    if(!dia){a.estado='ausente';a.vuelo=null;a.z=0;continue} /* de noche se va y no vuelve hasta el amanecer */
    if(dP<=PAL_SUSTO&&dia){a.vuelo={t:0,dur:5.5,cx:a.hx,cy:a.hy,radio:v.radio,ang0:ang,giro:v.giro,x0:a.x,y0:a.y,laps:1.1};continue} /* sigo ahi: otra vuelta */
    a.estado='pica';a.t=.6+Math.random();a.z=0;a.vuelo=null;
    a.x=a.hx+(Math.random()-.5)*26;a.y=a.hy+(Math.random()-.5)*18;
    if(palBloqueada(a.x,a.y)){a.x=a.hx;a.y=a.hy}}
   continue}
  if(a.inicialT!==undefined&&a.inicialT>0){
   if(typeof st!=='undefined'&&st==='play')a.inicialT-=dt;
   if(a.inicialT<=0||dP<=PAL_SUSTO){a.inicialT=0;palSeVa(a);continue}
  }
  if(!dia){palDespegar(a,true);continue} /* anochece: se va volando y no vuelve hasta el amanecer */
  if(dP>820){a.vel=0;continue} /* IA barata: solo cerca */
  a.ph+=dt*(a.vel>0?13:3);
  /* Arrullo de vez en cuando si estoy cerca para oirlo. */
  a.cooT-=dt;
  if(a.cooT<=0){a.cooT=6+Math.random()*11;
   if(dP<280&&a.estado!=='vuela')palSonido('arrullo',Math.max(.03,.11*(1-dP/300)))}
  if(dP<=PAL_SUSTO){palDespegar(a,false);continue}
  a.t-=dt;
  if(a.estado==='pica'){
   a.vel=0;
   if(a.t<=0){a.estado='camina';a.t=1.1+Math.random()*2.2;
    a.dir=Math.hypot(a.x-a.hx,a.y-a.hy)>95?Math.atan2(a.hy-a.y,a.hx-a.x):Math.random()*6.283}
  }else{
   if(!palMover(a,a.dir,27,dt)){a.dir+=2.2+Math.random()*1.6;a.t=Math.min(a.t,.6)}
   if(a.t<=0){a.estado='pica';a.t=.9+Math.random()*1.7}}}}
function drawPalomas(cx,cy,dl,solo){
 const ahora=Date.now()/1000;
 for(const a of Palomas){
  if(solo&&solo!=='ambiente'&&solo!==a)continue;
  if(solo==='ambiente')continue; /* entran por capas, no en la capa de ambiente */
  if(a.muerta&&!a.cadaver)continue;
  const x=Math.round(a.x-cx),y=Math.round(a.y-cy);
  if(x<-60||x>VW+60||y<-70||y>VH+60)continue;
  const vuela=a.estado==='vuela'||a.estado==='seva',z=a.z||0;
  X.save();X.globalAlpha=1-dl.dark*.5;
  /* Sombra en el suelo: volando se achica y se aclara con la altura. */
  X.fillStyle='rgba(0,0,0,'+(0.30-z*.0035)+')';
  X.beginPath();X.ellipse(x,y+3,9-z*.07,2.7-z*.02,0,0,6.3);X.fill();
  X.translate(x,y-z);
  X.scale(.51,.51); /* 40 % mas pequena que antes: 34 px -> 20 px de pico a cola */
  const frente=Math.cos(a.dir),lado=Math.sin(a.dir);
  const espejo=frente<0?-1:1;
  X.scale(espejo,1);
  /* Volando inclino el cuerpo hacia donde voy: subiendo la cabeza
     apunta arriba y bajando apunta abajo, no de lado. */
  if(vuela)X.rotate(Math.sin(a.dir)*.42*espejo);
  const anda=a.vel>0&&!vuela;
  const paso=anda?Math.sin(a.ph):0;
  /* Picoteo: la cabeza baja a golpecitos contra el suelo. */
  const pica=a.estado==='pica'&&!a.muerta?Math.max(0,Math.sin(ahora*7+a.ph*3))**3:0;
  const cabeceo=anda?Math.sin(a.ph*1.0)*2.2:0; /* la paloma cabecea al caminar */
  if(a.muerta&&a.cadaver){
   /* Cadaver: mayormente boca arriba, con la panza clara hacia
      arriba, las alas abiertas a los lados, las patitas hacia
      arriba y la cabeza de lado con el ojo en X; a veces queda
      acurrucado boca abajo, hecho una bolita con la cabeza
      metida bajo el ala. */
   if(a.poseMuerte==='abajo'){
    X.fillStyle='#7d8593';X.strokeStyle='#565e6b';X.lineWidth=1;
    X.beginPath();X.moveTo(-8,-6);X.lineTo(-19,-10);X.lineTo(-20,-3);X.lineTo(-18,2);X.lineTo(-8,0);X.closePath();X.fill();X.stroke();
    X.fillStyle='#4c535f';X.beginPath();X.moveTo(-19,-10);X.lineTo(-20,-3);X.lineTo(-18,2);X.lineTo(-15.6,0);X.lineTo(-16,-8);X.closePath();X.fill();
    const bg=X.createLinearGradient(0,-17,0,-1);
    bg.addColorStop(0,'#aeb6c2');bg.addColorStop(.55,'#8f97a5');bg.addColorStop(1,'#6d7582');
    X.fillStyle=bg;X.strokeStyle='#565e6b';X.lineWidth=1.1;
    X.beginPath();X.ellipse(0,-8,15,9.5,-.08,0,6.3);X.fill();X.stroke();
    X.fillStyle='rgba(90,98,112,.5)';
    for(let i=0;i<8;i++){X.beginPath();X.ellipse(-10+i*2.9,-12+(i%3)*3.2,1.8,1,.4,0,6.3);X.fill()}
    const wg2=X.createLinearGradient(0,-16,0,-3);
    wg2.addColorStop(0,'#9aa3b1');wg2.addColorStop(1,'#767f8d');
    X.fillStyle=wg2;X.strokeStyle='#565e6b';X.lineWidth=1;
    X.beginPath();X.moveTo(6,-14);X.quadraticCurveTo(-5,-17,-13,-8);
    X.quadraticCurveTo(-7,-3,4,-4);X.quadraticCurveTo(8,-8,6,-14);X.closePath();X.fill();X.stroke();
    X.strokeStyle='#333a45';X.lineWidth=2.1;
    X.beginPath();X.moveTo(-11,-10);X.quadraticCurveTo(-3,-12,5,-11);X.stroke();
    X.beginPath();X.moveTo(-12,-6.6);X.quadraticCurveTo(-3,-8.6,5,-7.8);X.stroke();
    /* Cabeza metida: solo asoma la coronilla gris junto al ala. */
    X.fillStyle='#67727f';X.strokeStyle='#4c545f';X.lineWidth=1;
    X.beginPath();X.ellipse(11,-6,5.6,4.6,.3,0,6.3);X.fill();X.stroke();
    X.fillStyle='rgba(255,255,255,.35)';
    X.beginPath();X.ellipse(9.6,-8.6,3,1.3,-.2,0,6.3);X.fill();
    X.fillStyle='#3a3f47';
    X.beginPath();X.moveTo(14.6,-4.6);X.lineTo(17.8,-3.2);X.lineTo(14.4,-2.4);X.closePath();X.fill();
    X.strokeStyle='#1c1408';X.lineWidth=1.3;
    X.beginPath();X.moveTo(10.4,-8.4);X.lineTo(13.2,-5.8);X.moveTo(13.2,-8.4);X.lineTo(10.4,-5.8);X.stroke();
   }else{
    /* Alas abiertas a los lados, flojas sobre el suelo. */
    for(const sd of[-1,1]){
     X.save();X.translate(-4,-8);X.rotate(sd*1.3);
     const ag=X.createLinearGradient(0,0,0,sd*22);
     ag.addColorStop(0,'#aeb6c2');ag.addColorStop(.6,'#8f97a5');ag.addColorStop(1,'#6d7582');
     X.fillStyle=ag;X.strokeStyle='#565e6b';X.lineWidth=1;
     X.beginPath();X.moveTo(6,0);X.quadraticCurveTo(2,sd*15,-7,sd*22);
     X.quadraticCurveTo(-12,sd*17,-11,sd*9);X.quadraticCurveTo(-10,sd*3,-4,0);X.closePath();X.fill();X.stroke();
     X.strokeStyle='rgba(80,88,100,.7)';X.lineWidth=.9;
     for(let i=0;i<4;i++){X.beginPath();X.moveTo(3-i*3.4,sd*2);X.quadraticCurveTo(0-i*3,sd*12,-6-i*1.6,sd*20);X.stroke()}
     X.fillStyle='#3f4652';X.beginPath();X.ellipse(-8,sd*19,4.2,2.8,sd*.5,0,6.3);X.fill();
     X.restore()}
    /* Cola en abanico detras. */
    X.fillStyle='#7d8593';X.strokeStyle='#565e6b';X.lineWidth=1;
    X.beginPath();X.moveTo(-9,-8);X.lineTo(-20,-12);X.lineTo(-21,-5);X.lineTo(-19,2);X.lineTo(-9,0);X.closePath();X.fill();X.stroke();
    X.fillStyle='#4c535f';X.beginPath();X.moveTo(-20,-12);X.lineTo(-21,-5);X.lineTo(-19,2);X.lineTo(-16.6,0);X.lineTo(-17,-10);X.closePath();X.fill();
    /* Panza clara hacia arriba con moteado suave. */
    const pg=X.createLinearGradient(0,-17,0,-1);
    pg.addColorStop(0,'#eef1f5');pg.addColorStop(.5,'#c9cfd8');pg.addColorStop(1,'#9aa3b1');
    X.fillStyle=pg;X.strokeStyle='#767f8d';X.lineWidth=1.1;
    X.beginPath();X.ellipse(0,-8.5,14.5,9.2,-.1,0,6.3);X.fill();X.stroke();
    X.fillStyle='rgba(120,130,145,.45)';
    for(let i=0;i<8;i++){X.beginPath();X.ellipse(-9+i*2.8,-12.5+(i%3)*3.6,1.7,.95,.4,0,6.3);X.fill()}
    X.strokeStyle='rgba(120,130,145,.6)';X.lineWidth=.9;
    X.beginPath();X.moveTo(-8,-8.5);X.quadraticCurveTo(0,-6.8,9,-8.2);X.stroke();
    /* Patitas hacia arriba, flojas, con los deditos abiertos. */
    X.strokeStyle='#33373f';X.lineWidth=2.4;X.lineCap='round';
    for(const sd of[-1,1]){
     const px=3+sd*5.2,py=-22;
     X.beginPath();X.moveTo(2+sd*3.4,-12);X.lineTo(px,py);X.stroke();
     X.lineWidth=1.2;
     for(const dd of[-3.2,0,3.2]){X.beginPath();X.moveTo(px,py);X.lineTo(px+dd,py-4.6);X.stroke()}
     X.lineWidth=1.7}
    /* Cabeza de lado, cuello gris y negro, ojo en X y pico. */
    const hx2=13.5,hy2=-12;
    const ng2=X.createLinearGradient(hx2-6,hy2,hx2+2,hy2+8);
    ng2.addColorStop(0,'#59616d');ng2.addColorStop(.5,'#2b3038');ng2.addColorStop(1,'#11141a');
    X.fillStyle=ng2;
    X.beginPath();X.ellipse(hx2-3.6,hy2+3.4,5.8,5.2,.5,0,6.3);X.fill();
    X.fillStyle='rgba(225,230,238,.5)';
    for(let i=0;i<4;i++)X.fillRect(hx2-6+i*2.2,hy2+.4+(i%2)*3,1.3,1.3);
    const hg2=X.createLinearGradient(0,hy2-6,0,hy2+5);
    hg2.addColorStop(0,'#8d99aa');hg2.addColorStop(1,'#67727f');
    X.fillStyle=hg2;X.strokeStyle='#4c545f';X.lineWidth=1;
    X.beginPath();X.ellipse(hx2,hy2,6.2,5.6,.25,0,6.3);X.fill();X.stroke();
    X.fillStyle='#c9ced6';
    X.beginPath();X.moveTo(hx2+4.8,hy2+1.6);X.lineTo(hx2+9,hy2+4.4);X.lineTo(hx2+4.4,hy2+4.6);X.closePath();X.fill();
    X.fillStyle='#3a3f47';
    X.beginPath();X.moveTo(hx2+7.2,hy2+3.2);X.lineTo(hx2+9,hy2+4.4);X.lineTo(hx2+7,hy2+4.5);X.closePath();X.fill();
    X.strokeStyle='#1c1408';X.lineWidth=1.3;
    X.beginPath();X.moveTo(hx2+.8,hy2-2.8);X.lineTo(hx2+3.8,hy2);X.moveTo(hx2+3.8,hy2-2.8);X.lineTo(hx2+.8,hy2);X.stroke();
   }
   X.restore();continue;
  }
  /* Cola en abanico con banda oscura al final, como la de verdad. */
  X.fillStyle='#7d8593';X.strokeStyle='#565e6b';X.lineWidth=1;
  X.beginPath();X.moveTo(-8,-8);X.lineTo(-19,-13+(vuela?2:0));X.lineTo(-20,-6);X.lineTo(-19,1);X.lineTo(-8,-1);X.closePath();X.fill();X.stroke();
  X.fillStyle='#4c535f';X.beginPath();X.moveTo(-19,-13+(vuela?2:0));X.lineTo(-20,-6);X.lineTo(-19,1);X.lineTo(-16.6,-1);X.lineTo(-16.8,-11+(vuela?2:0));X.closePath();X.fill();
  X.strokeStyle='rgba(70,78,90,.65)';X.lineWidth=.8;
  for(let i=0;i<4;i++){X.beginPath();X.moveTo(-9,-8.6+i*2.2);X.lineTo(-18.6,-11.4+i*3.4);X.stroke()}
  if(vuela){
   /* Alas abiertas aleteando: dos alas anchas con plumas marcadas. */
   const flap=Math.sin(a.ph)*.85;
   for(const s of[-1,1]){
    X.save();X.translate(-1,-11);X.rotate(s*(.55+flap*.75));
    const g=X.createLinearGradient(0,0,0,s*24);
    g.addColorStop(0,'#aeb6c2');g.addColorStop(.6,'#8f97a5');g.addColorStop(1,'#6d7582');
    X.fillStyle=g;X.strokeStyle='#565e6b';X.lineWidth=1;
    X.beginPath();X.moveTo(6,0);X.quadraticCurveTo(2,s*16,-7,s*24);
    X.quadraticCurveTo(-12,s*19,-11,s*10);X.quadraticCurveTo(-10,s*4,-4,0);X.closePath();X.fill();X.stroke();
    X.strokeStyle='rgba(80,88,100,.7)';X.lineWidth=.9;
    for(let i=0;i<4;i++){X.beginPath();X.moveTo(3-i*3.4,s*2);X.quadraticCurveTo(0-i*3,s*13,-6-i*1.6,s*22);X.stroke()}
    X.fillStyle='#3f4652';X.beginPath();X.ellipse(-8,s*21,4.2,2.8,s*.5,0,6.3);X.fill();
    X.restore()}
  }
  /* Patitas gris oscuro con deditos, alternadas al caminar. */
  if(!vuela){
   X.strokeStyle='#4a4f57';X.lineWidth=1.7;X.lineCap='round';
   for(const s of[-1,1]){
    const px=2+s*3.4+(anda?paso*s*3:0),py=-1;
    X.beginPath();X.moveTo(2+s*3,-4);X.lineTo(px,py);X.stroke();
    X.lineWidth=1.2;
    for(const dd of[-2.4,0,2.4]){X.beginPath();X.moveTo(px,py);X.lineTo(px+3.4,py+1.6+dd*.55);X.stroke()}
    X.lineWidth=1.7}
  }else{
   X.strokeStyle='#4a4f57';X.lineWidth=1.6;X.lineCap='round';
   X.beginPath();X.moveTo(0,-3);X.lineTo(-5,1);X.moveTo(3,-3);X.lineTo(-2,2);X.stroke();
  }
  /* Cuerpo gris azulado con degradado, pecho claro y moteado. */
  const g=X.createLinearGradient(0,-19,0,-2);
  g.addColorStop(0,'#c3cad4');g.addColorStop(.45,'#9aa3b1');g.addColorStop(1,'#767f8d');
  X.fillStyle=g;X.strokeStyle='#565e6b';X.lineWidth=1.1;
  X.beginPath();X.ellipse(0,-10,14.5,9.6,-.16,0,6.3);X.fill();X.stroke();
  X.fillStyle='rgba(232,236,242,.75)';
  X.beginPath();X.ellipse(7.5,-7.6,7.4,5.6,-.3,0,6.3);X.fill();
  X.fillStyle='rgba(90,98,112,.5)';
  for(let i=0;i<7;i++){X.beginPath();X.ellipse(-9+i*3.1,-13.5+(i%3)*3.4,1.7,1,.4,0,6.3);X.fill()}
  X.fillStyle='rgba(255,255,255,.45)';
  X.beginPath();X.ellipse(-2,-16.4,8,2,-.12,0,6.3);X.fill();
  if(!vuela){
   /* Ala plegada con dos franjas negras, la marca de la paloma gris. */
   const wg=X.createLinearGradient(0,-17,0,-4);
   wg.addColorStop(0,'#a7afbb');wg.addColorStop(1,'#7e8795');
   X.fillStyle=wg;X.strokeStyle='#565e6b';X.lineWidth=1;
   X.beginPath();X.moveTo(5,-16);X.quadraticCurveTo(-6,-18,-13,-9);
   X.quadraticCurveTo(-7,-4.4,3,-5.4);X.quadraticCurveTo(7,-9,5,-16);X.closePath();X.fill();X.stroke();
   X.strokeStyle='rgba(80,88,100,.75)';X.lineWidth=.9;
   for(let i=0;i<4;i++){X.beginPath();X.moveTo(3-i*3.6,-15.4+i*.6);X.quadraticCurveTo(-4-i*2.4,-11,-11.4+i*.8,-8.4+i*.7);X.stroke()}
   X.strokeStyle='#333a45';X.lineWidth=2.1;
   X.beginPath();X.moveTo(-11.6,-11.6);X.quadraticCurveTo(-4,-13.6,4.6,-12.8);X.stroke();
   X.beginPath();X.moveTo(-12.4,-8.2);X.quadraticCurveTo(-4,-10.2,4.2,-9.6);X.stroke();
  }
  /* Cuello solo gris y negro, bien pintado: degradado oscuro con
   moteado claro y franjas suaves, sin verde ni tornasol. */
  const hx=11.5+cabeceo+pica*4.5,hy=-19+pica*9+(vuela?2:0);
  const ng=X.createLinearGradient(hx-6,hy+2,hx+3,hy+11);
  ng.addColorStop(0,'#59616d');ng.addColorStop(.45,'#343a43');ng.addColorStop(.78,'#20242b');ng.addColorStop(1,'#11141a');
  X.fillStyle=ng;
  X.beginPath();X.ellipse(hx-3.4,hy+6.4,6.2,6.8,.35,0,6.3);X.fill();
  X.fillStyle='rgba(225,230,238,.55)';
  for(let i=0;i<5;i++)X.fillRect(hx-6.4+i*2.2,hy+2.6+(i%2)*3.4,1.4,1.4);
  X.fillStyle='rgba(12,14,18,.55)';
  for(let i=0;i<6;i++){X.beginPath();X.ellipse(hx-6+i*2.1,hy+5.4+(i%3)*2.2,1.15,.75,.35,0,6.3);X.fill()}
  X.strokeStyle='rgba(205,212,222,.5)';X.lineWidth=.8;
  X.beginPath();X.moveTo(hx-7.8,hy+3.2);X.quadraticCurveTo(hx-3,hy+7.6,hx+1.6,hy+10.6);X.stroke();
  X.strokeStyle='rgba(8,10,13,.65)';
  X.beginPath();X.moveTo(hx-8.4,hy+6.2);X.quadraticCurveTo(hx-3.6,hy+10,hx+.8,hy+12.4);X.stroke();
  /* Cabeza gris, ojo negro con brillo y pico corto gris. */
  const hg=X.createLinearGradient(0,hy-7,0,hy+5);
  hg.addColorStop(0,'#8d99aa');hg.addColorStop(1,'#67727f');
  X.fillStyle=hg;X.strokeStyle='#4c545f';X.lineWidth=1;
  X.beginPath();X.ellipse(hx,hy,6.4,5.9,-.1,0,6.3);X.fill();X.stroke();
  X.fillStyle='rgba(255,255,255,.4)';
  X.beginPath();X.ellipse(hx-1.6,hy-3.8,3.6,1.5,-.2,0,6.3);X.fill();
  X.fillStyle='#c9ced6';
  X.beginPath();X.moveTo(hx+5.2,hy-1.6);X.lineTo(hx+9.6,hy+.4+pica*2);X.lineTo(hx+5,hy+1.8);X.closePath();X.fill();
  X.fillStyle='#3a3f47';
  X.beginPath();X.moveTo(hx+7.6,hy-.5+pica*1.4);X.lineTo(hx+9.6,hy+.4+pica*2);X.lineTo(hx+7.4,hy+1.2);X.closePath();X.fill();
  if(a.muerta){
   X.strokeStyle='#1c1408';X.lineWidth=1.2;
   X.beginPath();X.moveTo(hx+1.4,hy-2.6);X.lineTo(hx+4.2,hy+.2);X.moveTo(hx+4.2,hy-2.6);X.lineTo(hx+1.4,hy+.2);X.stroke();
  }else{
   X.fillStyle='#05070a';X.beginPath();X.arc(hx+2.8,hy-1.4,2.1,0,6.3);X.fill();
   X.strokeStyle='rgba(220,226,235,.75)';X.lineWidth=.7;X.beginPath();X.arc(hx+2.8,hy-1.4,2.35,0,6.3);X.stroke();
   X.fillStyle='#232830';X.beginPath();X.arc(hx+2.9,hy-1.4,1.15,0,6.3);X.fill();
   X.fillStyle='#fff';X.fillRect(hx+3.3,hy-2.2,.8,.8);
  }
  if(a.flash>0){X.globalAlpha=.5;X.fillStyle='#fff';X.beginPath();X.ellipse(0,-11,16,11,0,0,6.3);X.fill()}
  X.restore();
  if(!a.muerta&&a.hp<a.hpMax){ /* barrita siempre que este herida */
   const w=20,k=Math.max(0,a.hp/a.hpMax);
   X.fillStyle='rgba(0,0,0,.55)';X.fillRect(x-w/2,y-z-22,w,3);
   X.fillStyle=k>.4?'#7ac74f':'#e0483a';X.fillRect(x-w/2,y-z-22,w*k,3)}}}
