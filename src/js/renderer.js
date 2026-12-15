/* ---------- DIBUJO ---------- */
const R=(x,y,w,h,c)=>{X.fillStyle=c;X.fillRect(Math.round(x),Math.round(y),w,h)};
function Ln(x0,y0,x1,y1,c,t){x0=Math.round(x0);y0=Math.round(y0);x1=Math.round(x1);y1=Math.round(y1);const dx=Math.abs(x1-x0),dy=-Math.abs(y1-y0),sx=x0<x1?1:-1,sy=y0<y1?1:-1;let e=dx+dy;for(;;){R(x0,y0,t,t,c);if(x0===x1&&y0===y1)break;const e2=2*e;if(e2>=dy){e+=dy;x0+=sx}if(e2<=dx){e+=dx;y0+=sy}}}
let _pickSpr=null;
/* Punta exacta del cañón: cada dibujo del arma en la mano registra el
   píxel real de la punta (coords de mundo) y el destello y la bala
   nacen de ahí, no de un offset genérico desde el centro. Largo del
   cañón por arma (unidades locales del dibujo): pistola, escopeta,
   subfusil, rifle. */
const GUN_LEN=[11.5,16.5,13.5,18,0,12,19,16,11,13,15,20,17]; /* índices WP 0-12 */
let _muzzleW=null;
function _regMuzzle(sx,sy,wi){_muzzleW={x:sx+camX,y:sy+camY,wi:wi,t:performance.now()}}
function pickSprite(){if(_pickSpr)return _pickSpr;const cv=document.createElement('canvas');cv.width=240;cv.height=192;const g=cv.getContext('2d');g.fillStyle='#7a5a34';g.fillRect(24,84,192,24);g.fillStyle='#e8e8f0';g.fillRect(204,28,24,136);g.fillStyle='#ffffff';g.fillRect(204,28,6,136);g.fillStyle='#9a9aa2';g.fillRect(204,28,24,16);g.fillRect(204,148,24,16);_pickSpr=cv;return cv}
/* ---------- COHETE Y FUEGO REALISTA (Trabajo C, 2026-12-11) ----------
   - Cohete: pixel art 40x14 apuntando a +X, idéntico al PNG
     src/assets/images/cohete_proyectil.png (cuerpo, punta, aletas,
     ventana, banda roja y llama de escape). Se dibuja por código para
     no depender del manifiesto de assets ni de cargas asíncronas.
   - Fuego: una lengua de llama son 5 capas anidadas (rojo oscuro
     fuera, naranja, naranja claro, amarillo, núcleo casi blanco) con
     forma de gota alargada que parpadea; nunca un cuadrado suelto.
     Esa lengua se usa en los muros (drawWallFire en game.js); el
     chorro del lanzallamas es un cono en capas. Pero el cuerpo que
     arde NO usa lenguas sueltas: usa la hoja Pixelbolt v7, UNA sola
     llama unida de un solo emisor (ver drawBurnFlames abajo). */
const ROCKET_SPR_MAP=[
 "........................................",
 "..............KK........................",
 ".............KRRRK......................",
 ".............KRRRK......................",
 ".........KKKKKKKKKKKKKKKKKKKKKKKK.......",
 ".....OOOONNKWWWWWRRRWWWBBBBWWWKRR.......",
 "..OOYYYYYNNKWWWWWRRRWWWBBBBWWWKRRRRROOOO",
 "OOYYYCCCCNNKWWWWWRRRWWWWWWWWWWKRRRRROOOO",
 "..OOYYYYYNNKLLLLLRRRLLLLLLLLLLKRR.......",
 ".....OOOOKKKKKKKKKKKKKKKKKKKKKKKK.......",
 ".............KRRRK......................",
 ".............KRRRK......................",
 "..............KK........................",
 "........................................"];
const ROCKET_SPR_PAL={K:'#241a10',W:'#e9e4d6',L:'#b9b09a',R:'#c0392b',O:'#e8742c',Y:'#ffd166',C:'#fff3b0',B:'#9ac8f0',N:'#4a4a52'};
let _rocketSpr=null;
function rocketSprite(){if(_rocketSpr)return _rocketSpr;if(typeof document==='undefined')return null;const cv=document.createElement('canvas');cv.width=40;cv.height=14;const g=cv.getContext('2d');for(let y=0;y<14;y++)for(let x=0;x<40;x++){const ch=ROCKET_SPR_MAP[y][x];if(ROCKET_SPR_PAL[ch]){g.fillStyle=ROCKET_SPR_PAL[ch];g.fillRect(x,y,1,1)}}_rocketSpr=cv;return cv}
function _flameTongue(x,y,w,h,sway){const L=[['#c0283a',1,1],['#e8742c',.74,.8],['#ff9a3a',.52,.62],['#ffd166',.34,.44],['#fff3b0',.18,.26]];for(const col of L){X.fillStyle=col[0];X.beginPath();X.moveTo(x-w*col[1]/2,y);X.quadraticCurveTo(x-w*col[1]/2,y-h*col[2]*.55,x+sway,y-h*col[2]);X.quadraticCurveTo(x+w*col[1]/2,y-h*col[2]*.55,x+w*col[1]/2,y);X.closePath();X.fill()}}
/* Una lengua de llama con parpadeo. (x,y) = base, abajo; la punta sube. */
function drawFlameAt(x,y,w,h,seed){const t=performance.now()/1000;const fl=Math.sin(t*9+seed*7)*.14+Math.sin(t*19+seed*13)*.08;const sway=Math.sin(t*6+seed*5)*w*.18; /* senos por tiempo real, ritmo natural */_flameTongue(x,y,w*(1+fl),h*(1+fl*.7),sway)}
/* Llama del cuerpo que arde: hoja de sprites Pixelbolt v7 aprobada
   por Stiven (2026-12-11), generada con la guía de fuego de Pixelbolt
   (simulación de fluidos, MIT; receta nuestra en
   llama_zombi_pixelbolt_receta.json). UNA sola llama unida de un solo
   emisor, nunca 3 llamitas: 16 frames de 192x192 en rejilla 8x2, un
   frame cada 110 ms (ciclo de 1,76 s; antes 70 ms/1,12 s se leía
   demasiado rápido, también en pantallas de 144 Hz: el frame va por
   reloj real performance.now(), no por conteo de frames, así que a
   144 FPS NO se acelera; solo se bajó el ritmo natural), cada zombi
   empieza en otro
   punto del ciclo (seed = su x de mundo) para no ir en coro. El
   tamaño lo da la FASE (quien llama aplica 0.55 / 1 / 1.22; tanque y
   jefe 1.35) y el movimiento lo dan los frames. Sustituye a la masa
   dibujada por caminos (_flameMass), que se veía como iglú naranja.
   El contenido de cada frame ocupa x 52..140, y 8..192 del cuadro:
   por eso el cuadro se dibuja más ancho que la llama visible.
   (sx,sy) = pies en pantalla. */
let _burnFlameImg=null;
function burnFlameImg(){if(_burnFlameImg)return _burnFlameImg;if(typeof document==='undefined')return null;const im=new Image();im.src='__ASSET__images/llama_zombi_pixelbolt.png__';_burnFlameImg=im;return im}
/* Charcos de lluvia (piloto Pixelbolt, 2026-12-11): cuerpo del charco
   en el suelo casi TRANSPARENTE (corrección de Stiven 22:02: nada de
   masa azul tipo slime; se ve el suelo de debajo, solo un velo húmedo
   con brillo/onda sutil) y salpicadura/ondas con la hoja Pixelbolt
   charco_salpica (48x32 por frame, rejilla 11x2: salpica 0-11, onda
   12-21), también en tono transparente. La lógica (formación tras
   minutos de juego de lluvia, crecimiento gradual, secado lento fuera
   de vista) vive en puddleTick (update.js). */
let _puddleImg=null;
function puddleImg(){if(_puddleImg)return _puddleImg;if(typeof document==='undefined')return null;const im=new Image();im.src='__ASSET__images/charco_salpica_pixelbolt.png__';_puddleImg=im;return im}
/* Explosión de granada y dinamita (Pixelbolt, 2026-12-12): hoja de
   sprites generada con la guía de explosiones de Pixelbolt
   (simulación de fluidos, MIT; receta nuestra en
   explosion_pixelbolt_receta.fluid.json). UNA sola explosión unida y
   orgánica: destello, bola de fuego que crece con brasas, sube, se
   enfría a rojo y se vuelve humo gris que se disipa. 32 frames de
   64x64 en rejilla 8x4, un frame cada 42 ms (1,34 s en total, sin
   bucle). El tamaño lo da quien llama según el radio (granada 112,
   dinamita 210); el volteo horizontal determinista por posición hace
   que dos explosiones vecinas (cadena de dinamitas) no se vean
   idénticas. Solo cambia el aspecto: daño, radios y mechas intactos.
   El cohete del lanzacohetes usa la misma hoja a escala de su radio
   150 (fx.w=160, ver rocketBlast). El barril explosivo NO usa esta
   hoja (sistema propio en gore.js). */
let _explosionImg=null;
function explosionImg(){if(_explosionImg)return _explosionImg;if(typeof document==='undefined')return null;const im=new Image();im.src='__ASSET__images/explosion_pixelbolt.png__';_explosionImg=im;return im}
explosionImg(); /* precarga: la primera explosión ya sale con su hoja */
const EXPLOSION_DUR=1.344; /* 32 frames x 42 ms */
function drawExplosionFx(fx,cx,cy){
 const p=Math.min(.999,fx.t/EXPLOSION_DUR);
 const w=fx.w||(fx.big?210:120); /* escala según radio: dinamita 210, cohete 160 (radio 150), granada 120 (radio 112); la bola visible ocupa ~80% del cuadro */
 const sx=Math.round(fx.x-cx),sy=Math.round(fx.y-10-cy);
 if(sx<-w||sx>VW+w||sy<-w||sy>VH+w)return;
 const im=explosionImg();
 if(!im||!im.complete||!im.naturalWidth){ /* aún cargando: resplandor breve */
  disc(X,sx,sy,Math.round(30*(1-p)),'rgba(255,154,58,.5)');return}
 const f=Math.min(31,Math.floor(fx.t/.042));
 X.save();
 X.imageSmoothingEnabled=false;
 if(p>.85)X.globalAlpha=Math.max(0,1-(p-.85)/.15); /* humo final se disipa */
 if(((Math.round(fx.x)*7+Math.round(fx.y)*13)%2+2)%2){X.translate(sx,0);X.scale(-1,1);X.translate(-sx,0)}
 X.drawImage(im,(f%8)*64,Math.floor(f/8)*64,64,64,sx-Math.round(w/2),sy-Math.round(w/2),w,w);
 X.restore();
}
function drawPuddles(cx,cy){
 if(typeof puddles==='undefined'||inCave)return;
 for(const q of puddles){const sx=Math.round(q.x-cx),sy=Math.round(q.y-cy);
  if(sx<-50||sx>VW+50||sy<-30||sy>VH+30)continue;
  const rx=q.r,ry=Math.max(2,q.r*.42);
  /* Velo de agua casi transparente: el suelo se sigue viendo debajo.
     Solo un oscurecimiento húmedo muy leve en el borde, un tinte
     grisáceo apenas perceptible en el centro y un brillo sutil. */
  X.fillStyle='rgba(40,52,48,.14)';X.beginPath();X.ellipse(sx,sy,rx,ry,0,0,6.3);X.fill();
  X.fillStyle='rgba(190,214,222,.16)';X.beginPath();X.ellipse(sx,sy-1,rx*.8,ry*.74,0,0,6.3);X.fill();
  X.fillStyle='rgba(255,255,255,.20)';X.beginPath();X.ellipse(sx-rx*.25,sy-ry*.35,rx*.34,Math.max(1,ry*.3),0,0,6.3);X.fill();
  X.strokeStyle='rgba(255,255,255,.28)';X.lineWidth=1;X.beginPath();X.ellipse(sx,sy,rx*.92,ry*.85,0,Math.PI*1.05,Math.PI*1.55);X.stroke();
 }
}
function drawPuddleFx(cx,cy){
 if(typeof puddleFx==='undefined'||inCave)return;
 const im=puddleImg();if(!im||!im.complete||!im.naturalWidth)return;
 X.imageSmoothingEnabled=false;
 for(const f of puddleFx){const sx=Math.round(f.x-cx),sy=Math.round(f.y-cy);
  if(sx<-60||sx>VW+60||sy<-60||sy>VH+60)continue;
  const p=Math.min(.999,f.t/f.dur);
  let idx,w,h;
  if(f.kind==='salpica'){idx=Math.floor(p*12);w=f.big?62:50;h=Math.round(w*32/48)}
  else{idx=12+Math.floor(p*5);w=42;h=28}
  /* Salpicadura en tono transparente: hoja desaturada y aclarada con
     filtro y alfa baja, para que no salgan gotas azules sólidas. */
  try{X.filter='saturate(.3) brightness(1.3)'}catch(e){}
  X.globalAlpha=f.kind==='onda'?.45:.55;
  X.drawImage(im,(idx%11)*48,Math.floor(idx/11)*32,48,32,sx-Math.round(w/2),sy-h+8,w,h);
  X.globalAlpha=1;try{X.filter='none'}catch(e){}
 }
}
/* Goteo de cueva (2026-12-12): la gota cae del techo (estela corta
   casi transparente, mismo tono que la lluvia/charcos, nada de azul
   sólido) con su sombrita creciendo en el suelo, y al tocar deja la
   ondita de la hoja Pixelbolt charco_salpica (frames de onda 12-16).
   Dos pasadas como las hojas: groundPass=true dibuja sombra y ondita
   en capa de suelo (bajo los pies); false dibuja la gota en el aire,
   encima del personaje. La lógica vive en caveDripTick (update.js). */
function drawCaveDrips(cx,cy,groundPass){
 if(typeof caveDrips==='undefined'||!inCave||!caveDrips.length)return;
 if(typeof inBunker!=='undefined'&&inBunker)return;
 for(const d of caveDrips){
  const sx=Math.round(d.x-cx),sy=Math.round(d.y-cy);
  if(sx<-60||sx>VW+60||sy<-90||sy>VH+60)continue;
  if(groundPass){
   if(!d.ripple){ /* sombrita que crece y se marca al acercarse */
    const p=Math.min(1,d.t/d.fall);
    X.fillStyle='rgba(10,14,16,'+(0.08+0.16*p).toFixed(3)+')';
    X.beginPath();X.ellipse(sx,sy,2+5*p,1+2*p,0,0,6.3);X.fill();
   }else{ /* ondita Pixelbolt al tocar el suelo */
    const p=Math.min(.999,d.t/.85);
    const im=puddleImg();
    if(im&&im.complete&&im.naturalWidth){
     const idx=12+Math.floor(p*5),w=36,h=24;
     X.imageSmoothingEnabled=false;
     try{X.filter='saturate(.3) brightness(1.3)'}catch(e){}
     X.globalAlpha=.55*(1-p*.55);
     X.drawImage(im,(idx%11)*48,Math.floor(idx/11)*32,48,32,sx-Math.round(w/2),sy-h+9,w,h);
     X.globalAlpha=1;try{X.filter='none'}catch(e){}
    }else{ /* respaldo mientras carga la hoja: anillo que se abre */
     X.strokeStyle='rgba(210,230,238,'+(0.5*(1-p)).toFixed(3)+')';X.lineWidth=1;
     X.beginPath();X.ellipse(sx,sy,3+13*p,(3+13*p)*.42,0,0,6.3);X.stroke();
    }
   }
  }else if(!d.ripple){
   const p=Math.min(1,d.t/d.fall);
   const hy=Math.round(sy-d.h*(1-p*p)); /* acelera al caer, por tiempo real */
   const len=Math.round(4+7*p);
   R(sx-1,hy-len,3,len,'rgba(190,214,222,.55)'); /* estela */
   R(sx-1,hy-2,3,4,'rgba(232,246,250,.95)'); /* cabeza de la gota */
   R(sx,hy-2,1,1,'#ffffff'); /* brillo */
  }
 }
}
/* Hojas volando (evento ambiental 2026-12-12): hoja Pixelbolt
   hojas_viento (16x16 por frame, rejilla 8x3: verde/clara/otoño, 8
   formas de aleteo por tono). Cada hoja gira y se balancea por código
   (rotación + vaivén) y proyecta una sombrita en el suelo que se
   acerca conforme cae: así se lee la altura en vista cenital. La
   lógica (horario, bioma, clima, tope diario) vive en leafTick.
   ORDEN DE DIBUJO (corrección 2026-12-12, orden de Stiven): dos
   pasadas. groundPass=true dibuja SOLO las hojas en el suelo (h=0),
   en capa de suelo ANTES que personaje/zombis: al pisarlas quedan
   bajo los pies. groundPass=false dibuja SOLO las del aire (h>0),
   DESPUÉS de las entidades: vuelan por encima del personaje. */
let _leafImg=null;
function leafImg(){if(_leafImg)return _leafImg;if(typeof document==='undefined')return null;const im=new Image();im.src='__ASSET__images/hojas_viento_pixelbolt.png__';_leafImg=im;return im}
leafImg(); /* precarga */
function drawLeaves(cx,cy,groundPass){
 if(typeof leaves==='undefined'||inCave||!leaves.length)return;
 const im=leafImg();if(!im||!im.complete||!im.naturalWidth)return;
 X.imageSmoothingEnabled=false;
 for(const L of leaves){
  const onGround=L.h<=0;
  if(onGround!==!!groundPass)continue; /* cada pasada, solo su capa */
  const gx=Math.round(L.x-cx),gy=Math.round(L.y-cy);
  if(gx<-60||gx>VW+60||gy<-220||gy>VH+60)continue;
  /* sombra en el suelo, más tenue cuanto más alta va la hoja; en el
     suelo queda una sombrita suave de contacto bajo la hoja */
  X.fillStyle='rgba(20,30,16,'+((onGround?0.12:0.20*Math.max(0,1-L.h/220))*L.alpha).toFixed(3)+')';
  X.beginPath();X.ellipse(gx,gy,L.size*.30,L.size*.13,0,0,6.3);X.fill();
  /* En el suelo la hoja está fija: posición, giro y forma congelados
     al aterrizar (restX/restRot/restFrame), sin vaivén. */
  const sx=onGround?gx+(L.restX||0):gx+Math.sin(L.age*L.swayF+L.ph)*7;
  const sy=onGround?gy:gy-L.h;
  const f=L.variant*8+(onGround?((L.restFrame||0)%8):((Math.floor(performance.now()/130+L.ph*8)%8)+8)%8);
  X.save();
  X.translate(Math.round(sx),Math.round(sy));
  X.rotate(L.rot+(onGround?(L.restRot||0):Math.sin(L.age*L.swayF+L.ph)*.35));
  X.globalAlpha=Math.max(0,Math.min(1,L.alpha));
  X.drawImage(im,(f%8)*16,Math.floor(f/8)*16,16,16,-L.size/2,-L.size/2,L.size,L.size);
  X.restore();
 }
 X.globalAlpha=1;
}
/* Niebla baja (evento ambiental 2026-12-12): hoja Pixelbolt
   niebla_baja (128x64 por frame, rejilla 4x4, 16 frames en bucle
   lento). Cada banco se dibuja estirado en horizontal (430-780 px de
   ancho) con una máscara radial suave pre-renderizada por frame, para
   que ningún borde rectangular se note: velo blanco-grisáceo muy
   transparente sobre el suelo y entre los árboles, sin tapar al
   personaje ni a los zombis. La lógica vive en fogTick (update.js). */
let _fogImg=null,_fogMasked=null;
function fogImg(){if(_fogImg)return _fogImg;if(typeof document==='undefined')return null;const im=new Image();im.src='__ASSET__images/niebla_baja_pixelbolt.png__';_fogImg=im;return im}
fogImg(); /* precarga */
function fogMaskedSheet(){
 if(_fogMasked)return _fogMasked;
 const im=fogImg();if(!im||!im.complete||!im.naturalWidth)return null;
 const cv=document.createElement('canvas');cv.width=512;cv.height=256;
 const g=cv.getContext('2d');g.drawImage(im,0,0);
 g.globalCompositeOperation='destination-in';
 for(let f=0;f<16;f++){
  const ox=(f%4)*128,oy=Math.floor(f/4)*64;
  /* La elipse de la máscara cabe DENTRO del frame con margen: semieje
     horizontal 57 (<64) y vertical 57*.45=25.7 (<32), así el alfa llega
     a CERO antes de los cuatro bordes del sprite y no queda ningún
     corte recto (antes r=74 con escala .52 dejaba alfa ~.3 en los
     bordes laterales y el banco se cortaba en línea recta). */
  const gr=g.createRadialGradient(ox+64,oy+32,6,ox+64,oy+32,57);
  gr.addColorStop(0,'rgba(255,255,255,1)');
  gr.addColorStop(.5,'rgba(255,255,255,.92)');
  gr.addColorStop(.78,'rgba(255,255,255,.48)');
  gr.addColorStop(1,'rgba(255,255,255,0)');
  g.save();g.beginPath();g.rect(ox,oy,128,64);g.clip();
  g.translate(ox+64,oy+32);g.scale(1,.45);g.translate(-(ox+64),-(oy+32));
  g.fillStyle=gr;g.fillRect(ox-40,oy-60,208,190);g.restore();
 }
 _fogMasked=cv;return cv;
}
function drawFog(cx,cy){
 if(typeof fogBanks==='undefined'||inCave||!fogBanks.length)return;
 if(typeof fogEv==='undefined'||fogEv.intensity<=0.001)return;
 const sheet=fogMaskedSheet();if(!sheet)return;
 X.imageSmoothingEnabled=true; /* niebla suave, no píxel duro */
 for(const b of fogBanks){
  const sx=Math.round(b.x-cx),sy=Math.round(b.y-cy);
  if(sx+b.w/2<0||sx-b.w/2>VW||sy+b.h/2<0||sy-b.h/2>VH)continue;
  const f=((Math.floor(performance.now()/340+b.ph)%16)+16)%16;
  X.save();
  X.globalAlpha=Math.max(0,Math.min(1,fogEv.intensity*b.a*(b.fade===undefined?1:b.fade*b.fade*(3-2*b.fade)))); /* fade por banco anti-popping */
  if(b.flip<0){X.translate(sx,0);X.scale(-1,1);X.translate(-sx,0)}
  X.drawImage(sheet,(f%4)*128,Math.floor(f/4)*64,128,64,
   Math.round(sx-b.w/2),Math.round(sy-b.h/2),Math.round(b.w),Math.round(b.h));
  X.restore();
 }
 X.globalAlpha=1;X.imageSmoothingEnabled=false;
}
function drawBurnFlames(sx,sy,scale,seed){
 const s=scale||1;
 disc(X,sx,sy-16,Math.round(18*s),'rgba(232,116,44,.16)');
 const im=burnFlameImg();
 if(!im||!im.complete||!im.naturalWidth)return; /* aún cargando: solo resplandor */
 const off=Math.floor((((seed||0)*0.61803)%1+1)%1*16);
 const f=(Math.floor(performance.now()/110)+off)%16; /* 110 ms/frame por reloj real: igual a 60 que a 144 FPS */
 const w=86*s,h=46*s;
 X.imageSmoothingEnabled=false;
 X.drawImage(im,(f%8)*192,Math.floor(f/8)*192,192,192,Math.round(sx-w/2),Math.round(sy-10*s-h),Math.round(w),Math.round(h));
}
/* Chorro continuo del lanzallamas: cono en capas desde la boca del cañón. */
function drawFlameJet(mx,my,aim){const t=performance.now()/1000;const L=96+Math.sin(t*17)*10+Math.sin(t*26)*6,W=13+Math.sin(t*13)*2; /* chorro: aleteo por tiempo real, más natural */X.save();X.translate(mx,my);X.rotate(aim);const cone=(len,wid,col)=>{X.fillStyle=col;X.beginPath();X.moveTo(0,-wid*.28);X.quadraticCurveTo(len*.45,-wid,len,0);X.quadraticCurveTo(len*.45,wid,0,wid*.28);X.closePath();X.fill()};cone(L,W,'rgba(200,40,20,.85)');cone(L*.86,W*.72,'#e8742c');cone(L*.68,W*.5,'#ff9a3a');cone(L*.48,W*.3,'#ffd166');cone(L*.3,W*.16,'#fff3b0');X.restore()}
/* Partícula de fuego (k:'f'): gota con núcleo, no cuadrado. Se encoge
   y se apaga con la edad; la semilla se guarda en la propia partícula. */
function drawFlameParticle(p,px,py){if(p._fs===undefined){p._fs=Math.random()*10;p._l0=p.l||.4}const age=1-Math.max(0,p.l)/(p._l0||.4);const a=Math.max(0,1-age);const s=Math.max(1.5,p.s*(1-age*.45));const wob=Math.sin(performance.now()/130+p._fs*9)*1.2;X.globalAlpha=a;disc(X,px,py,Math.max(1.5,s),'#e8742c');disc(X,Math.round(px+wob*.4),py-1,Math.max(1,s*.66),'#ff9a3a');disc(X,px,py-1.5,Math.max(1,s*.4),'#ffd166');if(s>=4)disc(X,px,py-2,Math.max(1,s*.2),'#fff3b0');X.globalAlpha=1}
/* Proyectil del lanzacohetes: sprite orientado según la velocidad, con
   llama de escape parpadeante y estela de humo (puntos guardados en la
   propia bala, solo para dibujar; la bala se descarta al impactar). */
function drawRocketBullet(b,cx,cy){const bx=b.x-cx,by=b.y-cy;if(bx<-60||bx>VW+60||by<-60||by>VH+60)return;const sp=Math.hypot(b.vx,b.vy)||1,dx=b.vx/sp,dy=b.vy/sp,a=Math.atan2(b.vy,b.vx);if(!b._trl)b._trl=[];const tr=b._trl,last=tr[tr.length-1];if(!last||Math.hypot(b.x-last.x,b.y-last.y)>5){tr.push({x:b.x,y:b.y});if(tr.length>12)tr.shift()}for(let i=0;i<tr.length;i++){const q=tr[i],f=(i+1)/tr.length;disc(X,Math.round(q.x-cx),Math.round(q.y-cy),Math.max(1.5,1.5+f*4),'rgba(160,160,160,'+(0.10+f*0.30).toFixed(2)+')');if(i%3===0)disc(X,Math.round(q.x-cx),Math.round(q.y-cy),1.5,'rgba(255,154,58,'+(f*0.5).toFixed(2)+')')}const fl=1+Math.sin(performance.now()/45+b.x*.05)*.25;X.save();X.translate(bx-dx*22,by-dy*22);X.rotate(a);X.fillStyle='#e8742c';X.beginPath();X.ellipse(-5,0,7*fl,3.4,0,0,6.3);X.fill();X.fillStyle='#ffd166';X.beginPath();X.ellipse(-3.5,0,4.5*fl,2.1,0,0,6.3);X.fill();X.fillStyle='#fff3b0';X.beginPath();X.ellipse(-2,0,2.4*fl,1.2,0,0,6.3);X.fill();X.restore();const spr=rocketSprite();if(!spr)return;X.save();X.translate(Math.round(bx),Math.round(by));X.rotate(a);X.imageSmoothingEnabled=false;X.drawImage(spr,-15,-5,30,11);X.restore()}
/* Cabeza de zombi en 8 direcciones (2026-12-10): la mirada real es
   e.faceA (ángulo continuo hacia el jugador, ya suavizado en update.js);
   aquí se suaviza otra vez con reloj propio para que ningún cambio de
   dirección (muro, deambular) dé un salto brusco: la cabeza gira a
   ~9 rad/s como máximo. Devuelve el vector de mirada (fx,fy), el
   estrechamiento de perfil (como el squash del jugador: 1 de frente/
   espaldas, .74 de lado, .87 en diagonal) y si va de frente, de lado
   o de espaldas, para ojos/boca/pelo/gorra/casco/capucha/cuernos.
   Al golpear un muro manda e.dir (faceA queda viejo). */
function zHead(e){
 const target=(e.atkAnim>0||e.faceA===undefined||!isFinite(e.faceA))?[-Math.PI/2,0,Math.PI/2,Math.PI][e.dir||2]:e.faceA;
 const now=performance.now()/1000;
 if(e._hA===undefined||!isFinite(e._hA)){e._hA=target;e._hT=now}
 const dt=Math.min(.05,Math.max(0,now-(e._hT||now)));e._hT=now;
 let da=target-e._hA;while(da>Math.PI)da-=2*Math.PI;while(da<-Math.PI)da+=2*Math.PI;
 const mx=9*dt;e._hA+=Math.max(-mx,Math.min(mx,da));
 const fx=Math.cos(e._hA),fy=Math.sin(e._hA);
 return {a:e._hA,fx,fy,sq:1-.26*fx*fx,front:fy>.35,back:fy<-.35,side:Math.abs(fx)>.8,sgn:fx<0?-1:1};
}
/* Aplica el giro a un bloque de cabeza ya dibujado con rectángulos:
   desplaza la cabeza hacia donde mira, la estrecha de perfil y la
   inclina un pelín. (cx0,cy0) = centro de la cabeza en pantalla. */
function zHeadBegin(c,cx0,cy0,hd,amp){
 c.save();c.translate(cx0+hd.fx*(amp||2.2),cy0+hd.fy*1.2);c.rotate(hd.fx*.05);c.scale(hd.sq,1);c.translate(-cx0,-cy0);
}
function zHeadEnd(c){c.restore()}
/* Hacha rígida de tala (mismo patrón que el pico de minería): sprite
   por código de tamaño fijo, mango de 224 px de sprite = 28 unidades
   locales = 21 px en pantalla siempre, gire como gire. El agarre
   (centro entre las dos manos) está a 7 unidades del extremo del
   mango; la hoja va en el extremo contrario. Piedra o acero. */
let _axeSpr={};
function axeSprite(id){
 if(_axeSpr[id])return _axeSpr[id];
 const cv=document.createElement('canvas');cv.width=288;cv.height=160;const g=cv.getContext('2d');
 const stone=id==='hachaPiedra';
 /* mango de madera con luz, sombra y vetas */
 g.fillStyle='#4e3418';g.fillRect(20,70,228,20);
 g.fillStyle='#7a5a34';g.fillRect(20,72,228,16);
 g.fillStyle='#9a7648';g.fillRect(20,72,228,6);
 g.fillStyle='#5e4222';g.fillRect(20,84,228,4);
 g.fillStyle='#3a2810';g.fillRect(16,68,10,24); /* pomo */
 g.fillStyle='#5e4222';g.fillRect(60,78,34,3);g.fillRect(120,80,28,3);g.fillRect(44,74,22,3);
 /* hoja en el extremo: cuña con filo claro y ojo que abraza el mango */
 const head=stone?'#8a8a92':id==='hachaHierro'?'#9aa4ae':'#c8d6e4',headL=stone?'#b0b0b8':'#eef4fa',headD=stone?'#5a5a62':id==='hachaHierro'?'#5d666e':'#7c8a98',edge=stone?'#d8d8de':'#ffffff';
 g.fillStyle=headD;g.beginPath();g.moveTo(220,52);g.lineTo(258,26);g.lineTo(270,44);g.lineTo(270,116);g.lineTo(258,134);g.lineTo(220,108);g.closePath();g.fill();
 g.fillStyle=head;g.beginPath();g.moveTo(224,56);g.lineTo(256,32);g.lineTo(264,46);g.lineTo(264,114);g.lineTo(256,128);g.lineTo(224,104);g.closePath();g.fill();
 g.fillStyle=headL;g.beginPath();g.moveTo(224,56);g.lineTo(256,32);g.lineTo(260,42);g.lineTo(228,64);g.closePath();g.fill();
 g.fillStyle=edge;g.fillRect(262,44,6,72); /* filo */
 g.fillStyle=headD;g.fillRect(218,62,14,36); /* ojo */
 g.fillStyle='#3a2810';g.fillRect(222,72,8,16);
 if(stone){g.fillStyle='#6e6e76';g.fillRect(236,58,12,10);g.fillRect(242,96,14,10);g.fillRect(230,84,9,8)}
 _axeSpr[id]=cv;return cv;
}
let _axeDbg=null; /* última pose de tala dibujada (verificación) */
function drawHair(c,cx,gy,s,o,d){const KS=0.75;const R2=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(cx+x*s*KS),Math.round(gy+y*s*KS),Math.max(1,Math.round(w*s*KS)),Math.max(1,Math.round(h*s*KS)))};const hs=o.hairStyle||0,hair=o.hair,hairL=shade(hair,.35),hairD=shade(hair,-.4),zm=o.zm?1:0;
 if(zm){/* pelo escaso de zombi: mechones sueltos y calvas */
  R2(-6.2,-38.4,12.4,1.7,hairD);R2(-5.4,-38.6,2,2.6,hairD);R2(-0.8,-38.8,1.7,2.4,hairD);R2(3.4,-38.5,2,2.8,hairD);R2(-6.4,-36.8,1.4,2.6,hairD);R2(4.8,-35.4,1.4,2,hairD);return}
 if(hs===3){/* GORRA: cúpula con luz, botón, visera según la dirección y pelo por debajo */
  R2(-6.5,-38.6,13,4.8,hairD);R2(-6.5,-38.6,13,3.6,hair);R2(-6.5,-38.6,7,1.6,hairL);R2(-0.6,-39.2,1.4,1.2,hairL);
  if(d===2)R2(-6.5,-34.8,13,1.8,hairD);else if(d===1)R2(2,-35.4,7,1.8,hairD);else if(d===3)R2(-9,-35.4,7,1.8,hairD);
  R2(-6.5,-34.6,1.8,3.4,o.hairUnder||'#3a2a1c');R2(4.7,-34.6,1.8,3.4,o.hairUnder||'#3a2a1c');return}
 if(d===0){/* de espaldas: pelo cubriendo toda la cabeza */
  if(hs===4){R2(-6.5,-38.6,13,7,hair);R2(-6.5,-38.6,13,2,hairL);R2(-1.6,-32,3.2,12,hair);R2(-1.6,-32,1.2,12,hairD);R2(-2,-33.4,4,1.6,'#c02818')}
  else if(hs===1){R2(-6.5,-38.6,13,10,hair);R2(-6.5,-38.6,13,2,hairL);R2(-6.9,-30,2.2,3.4,hair);R2(-6.3,-27,1.8,2.6,hairD);R2(-3.4,-29.4,1.8,3,hairD);R2(-.9,-28.6,1.8,3.4,hair);R2(1.6,-29.4,1.8,2.6,hairD);R2(4.4,-30,2.2,3.4,hair);R2(4.9,-27,1.6,2.4,hairD)}
  else if(hs===2){R2(-6.5,-38.6,13,8,hair);R2(-4,-41,2,3,hair);R2(-1,-42,2,4,hair);R2(2,-41,2,3,hair);R2(-6.5,-38.6,13,1.6,hairL)}
  else if(o.sex==='F'){R2(-6.5,-38.6,13,8.2,hair);R2(-6.5,-38.6,13,2,hairL);R2(-5.6,-30.6,3.4,1.4,hairD);R2(-1.8,-30,3.6,1.6,hairD);R2(2.2,-30.6,3.4,1.4,hairD)}else{R2(-6.5,-38.6,13,8.6,hair);R2(-6.5,-38.6,13,2,hairL);R2(-6.5,-32,2,3,hairD);R2(4.5,-32,2,3,hairD)}return}
 /* de frente o de lado: base, luz y mechones */
 R2(-6.5,-38.6,13,4.6,hairD);R2(-6.5,-38.6,13,3.4,hair);R2(-6.5,-38.6,7.5,1.6,hairL);
 if(hs===4){R2(5,-37.5,2.8,1.6,'#c02818');R2(5.4,-36,2.4,11,hair);R2(5.4,-36,1,11,hairD);R2(-6.5,-35.2,1.7,3,hair);R2(4.8,-35.2,1.7,3,hair)}
 if(hs===1){R2(-6.5,-35.2,1.9,3.2,hair);R2(-6.9,-32.4,1.9,3,hair);R2(-6.3,-29.8,1.8,2.8,hairD);R2(-6.8,-27.4,1.5,1.8,hair);R2(4.6,-35.2,1.9,3.2,hair);R2(5,-32.4,1.9,3,hair);R2(4.5,-29.8,1.8,2.8,hairD);R2(5,-27.4,1.5,1.8,hair);R2(-6.5,-35.2,1.9,2,hairL);R2(4.6,-35.2,1.9,2,hairL);R2(-4.5,-38.2,1.1,2.6,hairD);R2(3.4,-38.2,1.1,2.6,hairD)}
 else if(hs===2){R2(-4,-41,2,3.4,hair);R2(-1,-42.2,2,4.4,hair);R2(2,-41,2,3.4,hair);R2(-1,-42.2,2,1.2,hairL);R2(-6.5,-35.2,1.7,3,hair);R2(4.8,-35.2,1.7,3,hair)}
 else if(o.sex==='F'){R2(-6.5,-35.2,1.9,5.6,hair);R2(4.6,-35.2,1.9,5.6,hair);R2(-6.3,-30.2,1.7,1.4,hairD);R2(4.8,-30.2,1.7,1.4,hairD);R2(-5.6,-34.8,5.4,1.3,hair);R2(-1.4,-34.2,4.6,1.1,hair);R2(2.4,-33.8,3.2,1,hair);R2(-4.5,-38.2,1.1,2.4,hairD);R2(3.4,-38.2,1.1,2.4,hairD)}else{R2(-4.5,-38.2,1.1,2.6,hairD);R2(-0.5,-38.4,1.1,2.8,hairD);R2(3.4,-38.2,1.1,2.6,hairD);R2(-6.5,-35.2,1.7,3.6,hair);R2(4.8,-35.2,1.7,3.6,hair);R2(-5.5,-34.6,2.4,1.2,hair);R2(-1.2,-34.6,2.8,0.9,hair);R2(2.9,-34.6,2.4,1.4,hair)}}
const _torchImg=(typeof Image!=='undefined')?(()=>{const im=new Image();im.src='__ASSET__images/antorcha_mano.png__';return im})():null;

/* Herramienta equipada visible agarrada en su mano (orden Stiven
   2026-12-10): pico/hacha en reposo diagonal con la cabeza arriba y
   hacia afuera, mechero con llamita, dinamita/granada/martillo.
   Coordenadas locales: (0,0) = mano; side 0 izquierda, 1 derecha. */
const PICK_COL={picoPiedra:'#8a8a82',picoCobre:'#c87a3a',picoHierro:'#c8ccd4',picoPlata:'#e8ecf2',picoAcero:'#9ab0c4',picoOro:'#ffd166',picoCristal:'#9ad8e8'};
function drawHeldTool(c,id,side,t){
 const sg=side===0?-1:1;
 const Ln=(x1,y1,x2,y2,col,w)=>{c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke()};
 const Rc=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
 if(PICK_COL[id]){
  Ln(-sg*2.5,4.5,sg*5.5,-8.5,'#7a5230',2.6);Ln(-sg*2.5,4.5,sg*5.5,-8.5,'#9a6c3e',1.1);
  c.strokeStyle=PICK_COL[id];c.lineWidth=2.8;c.lineCap='round';c.beginPath();
  c.moveTo(sg*5.5-8,-6.5);c.quadraticCurveTo(sg*5.5,-12.5,sg*5.5+8,-6.5);c.stroke();
  c.strokeStyle='rgba(255,255,255,.55)';c.lineWidth=1;c.beginPath();
  c.moveTo(sg*5.5-6,-7.6);c.quadraticCurveTo(sg*5.5,-12,sg*5.5+6,-7.6);c.stroke();
 }else if(id==='axe'||id==='hachaPiedra'||id==='hachaHierro'||id==='hachaAcero'){
  Ln(-sg*2.5,5,sg*4.5,-8,'#7a5230',2.6);Ln(-sg*2.5,5,sg*4.5,-8,'#9a6c3e',1.1);
  c.fillStyle=id==='axe'?'#a8adb5':id==='hachaAcero'?'#c8d6e4':id==='hachaHierro'?'#9aa4ae':'#8a8a82';c.beginPath();
  c.moveTo(sg*3.4,-11);c.lineTo(sg*10.5,-9.6);c.lineTo(sg*10.5,-3.4);c.lineTo(sg*3.4,-4.6);c.closePath();c.fill();
  c.fillStyle='rgba(255,255,255,.5)';c.fillRect(sg>0?9.2:-10.5,-9.6,1.3,6.2);
 }else if(id==='martillo'||id==='martilloPiedra'){
  Ln(-sg*2,4.5,sg*4,-7.5,'#7a5230',2.4);
  if(id==='martilloPiedra'){Rc(sg*4-5.5,-11.5,11,5,'#7d7d76');Rc(sg*4-5.5,-11.5,11,1.6,'#b8b8ae');Rc(sg*4-5.5,-7.8,11,1.3,'#55554f')}else{Rc(sg*4-5,-11,10,4.4,'#8a919c');Rc(sg*4-5,-11,10,1.4,'#c8ccd4')}
 }else if(id==='machete'||id==='katana'||id==='cuchilloCaza'||id==='cuchilloPiedra'){
  Ln(-sg*2,5,sg*3,-7,'#4a2f16',2.4);
  c.fillStyle=id==='katana'?'#d8dce2':id==='machete'?'#b8c4d0':id==='cuchilloPiedra'?'#9a9a92':'#c8ccd4';
  c.beginPath();c.moveTo(sg*3,-7);c.lineTo(sg*((id==='cuchilloCaza'||id==='cuchilloPiedra')?9:13),-4);c.lineTo(sg*3,-2);c.closePath();c.fill();
  c.fillStyle='rgba(255,255,255,.6)';c.fillRect(sg>0?4:-5,-6,1,2);
 }else if(id==='bate'){
  Ln(-sg*2,5,sg*2,-6,'#a8804a',2.6);c.fillStyle='#c49a5a';c.beginPath();c.ellipse(sg*3,-9,2.6,5,sg*.2,0,7);c.fill();
 }else if(id==='hachaCombate'){
  Ln(-sg*2.5,5,sg*4.5,-8,'#4a2f16',2.6);
  c.fillStyle='#8a919c';c.beginPath();c.moveTo(sg*3.4,-11);c.lineTo(sg*10.5,-9.6);c.lineTo(sg*10.5,-3.4);c.lineTo(sg*3.4,-4.6);c.closePath();c.fill();
  c.fillStyle='rgba(255,255,255,.5)';c.fillRect(sg>0?9.2:-10.5,-9.6,1.3,6.2);
 }else if(id==='mechero'){
  Rc(-2.2,-4.6,4.4,6.4,'#8a919c');Rc(-2.2,-4.6,4.4,1.4,'#c8ccd4');Rc(-1.4,-6.4,2.8,2,'#5d5850');
  if(!(typeof P!=='undefined'&&P&&P.mecheroOn))return;
  const fl=Math.sin((t||0)*11)*0.7;
  c.fillStyle='#e8742c';c.beginPath();c.ellipse(fl*.4,-9.4,1.9,3.1,fl*.08,0,7);c.fill();
  c.fillStyle='#ffd166';c.beginPath();c.ellipse(fl*.5,-9,1,2,fl*.08,0,7);c.fill();
 }else if(id==='dinamita'){
  for(const dx of[-3.4,-0.4,2.6]){Rc(dx,-7.5,2.7,9,'#b83a2e');Rc(dx,-7.5,2.7,1.4,'#d8543e')}
  Rc(-4,-4.4,9.6,1.7,'#3a2a18');
 }else if(id==='granada'){
  c.fillStyle='#4d6e38';c.beginPath();c.arc(0,-3.4,4.2,0,7);c.fill();
  c.fillStyle='#6d9a50';c.beginPath();c.arc(-1.4,-4.8,1.7,0,7);c.fill();
  Rc(-1.4,-9.4,2.8,2.6,'#8a919c');
 }
}
function drawPersonFigure(c,cx,gy,s,e,o){const KS=0.75,lo=Math.round(Math.sin(e.ph)*2),hit=o.hit,zm=o.zm?1:0;
 /* Giro en 8 direcciones (solo jugador): todo el cuerpo gira hacia el
    cursor. d8: 0 arriba,1 arriba-derecha,2 derecha,3 abajo-derecha,
    4 abajo,5 abajo-izquierda,6 izquierda,7 arriba-izquierda.
    El cuerpo se estrecha de perfil/diagonal y se inclina hacia donde
    mira; de espaldas el torso/piernas se dibujan por detrás. */
 const pl0=o.pl?1:0,d8=(pl0&&o.dir8!==undefined)?o.dir8:null;
 let d=e.dir;if(d8!==null)d=[0,0,1,2,2,2,3,0][d8];
 const fx8=d8!==null?[0,.71,1,.71,0,-.71,-1,-.71][d8]:0;
 const lean8=(d8!==null&&o.lean!==undefined)?o.lean:fx8,sq8=(d8!==null&&o.squash)?o.squash:1;
 const TX=(x,y)=>x*sq8+lean8*Math.max(0,-y)*0.055;
 const R2=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(cx+TX(x,y)*s*KS),Math.round(gy+y*s*KS),Math.max(1,Math.round(w*sq8*s*KS)),Math.max(1,Math.round(h*s*KS)))};
 const Ln2=(x0,y0,x1,y1,col,t)=>{x0=Math.round(cx+TX(x0,y0)*s*KS);y0=Math.round(gy+y0*s*KS);x1=Math.round(cx+TX(x1,y1)*s*KS);y1=Math.round(gy+y1*s*KS);const dx=Math.abs(x1-x0),dy=-Math.abs(y1-y0),sx=x0<x1?1:-1,sy=y0<y1?1:-1;let er=dx+dy;for(;;){c.fillStyle=col;c.fillRect(x0,y0,Math.max(1,Math.round(t*s*KS)),Math.max(1,Math.round(t*s*KS)));if(x0===x1&&y0===y1)break;const e2=2*er;if(e2>=dy){er+=dy;x0+=sx}if(e2<=dx){er+=dx;y0+=sy}}};
 const skin=o.skin,skinL=shade(skin,.28),skinD=shade(skin,-.28);
 const shirt=hit?'#e85a5a':o.shirt,shirtL=shade(o.shirt,.32),shirtD=shade(o.shirt,-.32),shirtO=shade(o.shirt,-.58);
 const pants=o.pants,pantsL=shade(o.pants,.32),pantsD=shade(o.pants,-.32);
 const boot=o.shoes||'#241b12',bootL=shade(boot,.35),stain='#5c2b20',hairD=shade(o.hair,-.4);
 const pl=o.pl?1:0,rec=pl?(o.rec||0):0,gunSide=(o.gunHand===0?0:1);
 const sw=Math.sin(e.ph),liftAmp=zm?(e.t===1?4.4:3.4):(pl&&o.run?5:3.4),liftL=Math.max(0,sw)*liftAmp,liftR=Math.max(0,-sw)*liftAmp,bob=-Math.abs(sw)*(zm?0.9:(pl&&o.run?1.3:0.9)),hipY=-14+bob;const stride=zm?sw*1.8:0;
 /* Fase 4: inclinación del tronco al moverse (más al correr) y empuje
    hacia atrás al disparar. */
 const hurtK=pl?(o.hurt||0):0,useK=(pl&&o.use>=0&&!(o.axeT>=0&&o.axeT<.52))?Math.sin(o.use*Math.PI):0;
 const minePh=(pl&&o.mining!==undefined)?o.mining:-1;
 let mGx=0,mGy=0,mNx=1,mNy=0,mHx=0,mHy=0;
 const mineK=minePh<0?0:(minePh<=0.8?Math.sin(minePh/0.8*Math.PI/2):1-(minePh-0.8)/0.2*0.6);
 /* Tala con hacha (2026-12-10), patrón del pico: sprite rígido de
    tamaño constante y ambos brazos al mango. Poses/tiempos tipo
    Stardew Valley (5 frames por dirección): preparación aguantada
    con el hacha detrás/sobre el hombro (50-150 ms, mango a +130°),
    sobre la cabeza (+80°, 40 ms), descenso rapidísimo (+20° a los
    215 ms), impacto aguantado (-35°, 230-430 ms, torso inclinado
    hacia el árbol) y recuperación (+5°, hasta 520 ms). El golpe
    real (sonido/astillas/temblor) llega a los 230 ms, justo en el
    frame de impacto: lo demora axeSwing() en combat.js.
    Ángulo del mango: 0° = horizontal hacia el árbol, + = hacia
    arriba. En pantalla se mezcla la vista lateral (este/oeste)
    con la de norte/sur (la altura se ve hacia arriba y el alcance
    se desplaza en la dirección de mirada), para las 8 direcciones. */
 const axeT=(pl&&o.axeT!==undefined)?o.axeT:-1;
 const axeOn=axeT>=0&&axeT<.52&&minePh<0;
 let axePose=null;
 if(axeOn){
  const afx=Math.cos(o.a||0),afy=Math.sin(o.a||0);
  const KT=[0,.05,.15,.19,.215,.23,.43,.52];
  const KTH=[70,130,130,80,20,-35,-35,5];          /* ángulo del mango */
  const KGX=[-2,-6,-6,2,8,13,13,7];                /* agarre: x = KGX*afx */
  const KGY=[-4,-7,-7,-11,-6,-1,-1,1];             /* agarre: y base */
  const KGYF=[0,2,2,2,4,7,7,3];                    /* agarre: y += KGYF*afy */
  const KLX=[0,-2,-2,0,2,3.2,3.2,1];               /* inclinación torso x */
  const KCR=[0,0,0,.5,1.5,2.5,2.5,1];              /* agache */
  let ki=0;while(ki<KT.length-2&&axeT>KT[ki+1])ki++;
  let kk=(axeT-KT[ki])/(KT[ki+1]-KT[ki]);kk=Math.max(0,Math.min(1,kk));
  kk=(ki===3||ki===4)?kk*kk:kk*kk*(3-2*kk);        /* descenso: acelera */
  const L=(arr)=>arr[ki]+(arr[ki+1]-arr[ki])*kk;
  const th=L(KTH);
  const phiX=afx>=0?-th:180+th;
  const phiN=th>=80?-90-(th-80)*.3:(th>=20?-90+(80-th)*.2:-78+(20-th)*.18);
  const phiS=th>=80?-55-(th-80)*.4:(th>=20?-55+(80-th)*1.08:10+(20-th)*1.0);
  const phiY=afy>=0?phiS:phiN;
  const wy=Math.abs(afy)/(Math.abs(afx)+Math.abs(afy)||1);
  let dphi=phiY-phiX;while(dphi>180)dphi-=360;while(dphi<-180)dphi+=360;
  const phi=(phiX+dphi*wy)*Math.PI/180;
  axePose={th,phi,ux:Math.cos(phi),uy:Math.sin(phi),afx,afy,
   gx:L(KGX)*afx,gy:-23+L(KGY)+L(KGYF)*afy,
   leanX:L(KLX)*afx,leanY:afy*(ki>=5?1.6:0.6),crouch:L(KCR)};
 }
 const lx=pl?((o.mvx||0)*(o.run?1.8:1)-Math.cos(o.a||0)*rec*0.9+(o.hurtX||0)*hurtK*2.2+Math.sin(hurtK*22)*hurtK*0.7):0;
 /* Fase 4: quieto respira; al usar algo se agacha un poco. */
 const bob2=bob+((pl&&o.idle)?Math.sin((o.t||0)*2)*0.45:0)+useK*1.6+mineK*3+(axePose?axePose.crouch:0);
 const B=(x,y,w,h,col)=>R2(x+lx+mineK*((o.mineDx||0)>=0?4:-4)+(axePose?axePose.leanX:0),y+bob2+(axePose?axePose.leanY:0),w,h,col);
 softSh(c,cx,gy,s*KS);
 /* Piernas: caminan con elevación y balanceo; la de zombi arrastra y una va rota */
 function leg(x,top,bottom,flip){const len=bottom-top,bs=zm?0:(o.bottomStyle||0);
  if(bs===3){R2(x,top+3,5.2,Math.max(1,len-6.6),skinD);R2(x+0.4,top+3,4.4,Math.max(1,len-7),skin)}
  else if(bs===1){R2(x,top,5.2,len,pantsD);R2(x+0.4,top,4.4,Math.max(1,len-2.6),pants);R2(x+(flip?3.4:0.6),top+0.8,1,Math.max(1,len-6),pantsL)}
  else if(bs===2){R2(x-1.1,top,7.4,len,pantsD);R2(x-0.3,top,5.8,Math.max(1,len-2.6),pants);R2(x+(flip?4.2:0.2),top+0.8,1.2,Math.max(1,len-6),'#f0e8d8');R2(x-1.1,bottom-5.2,7.4,1.8,pantsD)}
  else{R2(x-0.8,top,6.8,len,pantsD);R2(x,top,5.2,Math.max(1,len-2.6),pants);R2(x+(flip?3.6:0.4),top+0.8,1.2,Math.max(1,len-6),pantsL)}
  R2(x-0.8+fx8*1.3,bottom-3.6,7,3.6,boot);R2(x-0.8+fx8*1.3,bottom-3.6,7,1,bootL);if(d!==0)R2(x+0.4+fx8*1.3,bottom-1.1,2.2,0.7,'#0f0b07')}
 function legZmL(x,top,bottom){const len=bottom-top;R2(x-0.8,top,6.8,len,pantsD);R2(x,top,5.2,Math.max(1,len-2.6),pants);R2(x+0.4,top+0.8,1.2,Math.max(1,len-6),pantsL);R2(x-0.8,bottom-3.2,7,3.2,'#1d1a20');R2(x-0.8,bottom-3.2,7,0.9,'#3a3542')}
 function legZmR(x,top,bottom){const len=bottom-top;R2(x-0.8,top,6.8,Math.max(1,len-5.5),pantsD);R2(x,top,5,Math.max(1,len-8),pants);R2(x+0.8,bottom-5.5,1.4,1.2,pants);R2(x+3.4,bottom-5.5,1.4,1.6,pants);R2(x+0.2,bottom-5.2,4.6,3,skinD);R2(x,bottom-2.4,5.2,2.4,skin);R2(x+0.4,bottom-0.9,0.9,0.9,skinD);R2(x+2.1,bottom-0.9,0.9,0.9,skinD);R2(x+3.8,bottom-0.9,0.9,0.9,skinD)}
 if(e.dm&&e.dm.leg){if(zm)legZmL(-6.4,hipY,-liftL);else leg(-6.4,hipY,-liftL,false);R2(1,-8,3,3,pants)}
 else if(zm){legZmL(-6.4+stride,hipY,-liftL);legZmR(1.2-stride,hipY,-liftR)}
 else{const st8=(pl0&&!o.idle)?sw*fx8*2.4:0;leg(-6.4+st8,hipY+mineK*4,-liftL,false);leg(1.2-st8,hipY+mineK*4,-liftR,true);if(!zm&&(o.bottomStyle||0)===3){R2(-7.4,hipY+mineK*3-3.4,14.8,2.2,pants);R2(-8.4,hipY+mineK*3-1.4,16.8,2.2,pants);R2(-9.4,hipY+mineK*3+0.6,18.8,2,pantsD);R2(-7.4,hipY+mineK*3-3.4,14.8,.8,pantsL);R2(-3.4,hipY+mineK*3-1.2,1.2,3.6,pantsD);R2(2.2,hipY+mineK*3-1.2,1.2,3.6,pantsD)}}
 /* Brazo izquierdo: cuelga y se balancea (o va hacia adelante con el puño / zombi) */
 const asw=sw*(zm?1.5:(pl&&o.run?1.7:0.9));
 /* Arma de DOS manos (2026-12-12): sostenida con ambas manos apuntando
    al frente; los brazos NO se balancean al caminar/correr (las piernas
    sí, normal). Vale para las de fuego con hands:2 en WP y para el bate
    y el hacha de combate. La katana es de una mano y no entra. */
 const melee2=pl&&(o.tool0==='bate'||o.tool0==='hachaCombate'||o.tool1==='bate'||o.tool1==='hachaCombate')?((o.tool0==='bate'||o.tool0==='hachaCombate')?o.tool0:o.tool1):null;
 const twoH=pl&&!axeOn&&minePh<0&&((o.gun&&typeof WP!=='undefined'&&WP[o.wi]&&WP[o.wi].hands===2)||!!melee2);
 const pump=(pl&&!o.idle&&!twoH)?sw*(o.run?3.2:2.2):0,raise=(pl&&!o.idle&&!twoH)?(o.run?3.4:2.2):0;
 /* Cuchillo de piedra/caza (2026-12-13): en la mano va en MODO ATAQUE,
    brazo levantado y un poco flexionado, sin balanceo al caminar; al
    golpear, puñalada: el brazo se extiende horizontal hacia el enemigo
    (dirección de apuntado) con el cuchillo visible en la mano. */
 const _isKnife=id=>id==='cuchilloPiedra'||id==='cuchilloCaza';
 const knifeSide=[0,1].map(sd=>{const tid=sd===0?o.tool0:o.tool1;
  if(!pl||axeOn||minePh>=0||twoH||!_isKnife(tid))return null;
  if(o.gun&&o.gunHand===sd)return null; /* esa mano lleva el arma de fuego */
  const stab=(o.knifeT>=0&&o.knifeT<.42&&o.knifeHand===sd&&o.knifeId===tid);
  const a=stab?(o.knifeAim!==undefined?o.knifeAim:(o.a||0)):(o.a||0);
  const ux=Math.cos(a),uy=Math.sin(a),px=-uy,py=ux,sgn=sd===0?-1:1;
  const shx=sgn*6.4+lx,shy=-24.8+bob2;
  /* guardia: codo abajo y afuera, mano levantada al frente, flexionado */
  let ex=shx+sgn*4.6+ux*1.5,ey=shy+6.2+uy*1.5;
  let hx=shx+ux*7.5+px*sgn*2.2,hy=shy+uy*7.5+py*sgn*2.2-1.5;
  let ext=0;
  if(stab){const kt=o.knifeT;
   /* 0-.07 recoge, .07-.16 estocada, .16-.22 aguanta, .22-.36 vuelve */
   ext=kt<.07?-0.35*(kt/.07):kt<.16?-0.35+1.35*((kt-.07)/.09):kt<.28?1:1-(kt-.28)/.14;
   ext=Math.max(-0.35,Math.min(1,ext));
   const reach=7.5+ext*9.5;
   hx=shx+ux*reach;hy=shy+uy*reach;
   const bend=Math.max(0,1-ext)*3.2; /* al extender, el codo se alinea: brazo recto */
   ex=shx+ux*reach*.52+px*sgn*bend;ey=shy+uy*reach*.52+py*sgn*bend+Math.max(0,1-ext)*2.5;
  }
  return{tid,stab,ext,a,ux,uy,px,py,sgn,shx,shy,ex,ey,hx,hy};
 });
 if(o.prev){B(-10.1,-25+asw,3.6,5.4,shirtD);B(-9.9,-20+asw,3.2,5,skin);B(-9.9,-20+asw,1.1,5,skinL);B(6.4,-25-asw,3.6,5.4,shirtD);B(6.6,-20-asw,3.2,5,skin);B(6.6,-20-asw,1.1,5,skinL)}
 else if(!o.gun&&o.mining===undefined&&!axeOn&&!twoH){const ax=d8!==null?fx8*5:(d===1?5:d===3?-5:0),ay=d8!==null?[ -5,-3.5,0,3.5,5,3.5,0,-3.5][d8]:(d===2?5:d===0?-5:0);
  if(zm){/* zombi: brazos estirados hacia el frente; al destruir un muro golpea con ambos brazos */
   const _ph=e.atkAnim>0?1-e.atkAnim/.8:0,_st=e.atkAnim>0?Math.sin(_ph*Math.PI)*7:0;const ax2=ax+(d===1?_st:d===3?-_st:0),ay2=ay+(d===2?_st:d===0?-_st:0);
   R2(-10.9+ax2*0.4,-26.5+ay2*0.4,4.2,5,shirtD);R2(6.7+ax2*0.4,-26.5+ay2*0.4,4.2,5,shirtD);
   R2(-10.6+ax2,-22+ay2,3.6,3.4,skin);R2(7+ax2,-22+ay2,3.6,3.4,skin);
   R2(-11.4+ax2,-16.6+ay2,6.4,4.2,skin);R2(-11.4+ax2,-16.6+ay2,6.4,1.2,skinL);R2(-11.4+ax2,-12.9+ay2,1.4,2.7,skin);R2(-8.9+ax2,-12.9+ay2,1.4,3.2,skin);R2(-6.4+ax2,-12.9+ay2,1.4,2.7,skin);
   R2(5.4+ax2,-16.6+ay2,6.4,4.2,skin);R2(5.4+ax2,-16.6+ay2,6.4,1.2,skinL);R2(5.4+ax2,-12.9+ay2,1.4,2.7,skin);R2(7.9+ax2,-12.9+ay2,1.4,3.2,skin);R2(10.4+ax2,-12.9+ay2,1.4,2.7,skin)}
  else if(pl&&!o.idle&&!(o.use>=0)){/* brazos bombeando al caminar/correr (el del cuchillo no: va en modo ataque) */
   if(!knifeSide[0]){R2(-10.4,-25-raise+pump,3.6,5,shirtD);R2(-10.2,-20.5-raise+pump,3.2,4.6,skin);R2(-10.2,-20.5-raise+pump,1.1,4.6,skinL)}
   if((!e.dm||!e.dm.arm)&&!knifeSide[1]){R2(6.8,-25-raise-pump,3.6,5,shirtD);R2(7,-20.5-raise-pump,3.2,4.6,skin);R2(7,-20.5-raise-pump,1.1,4.6,skinL)}}
  else{/* puñetazo del jugador: puños hacia adelante (el brazo del cuchillo va en modo ataque) */
   if(!knifeSide[0]){R2(-8+ax,-17+ay,3,8,skin);R2(-8+ax,-17+ay,1.2,8,skinL);R2(-8+ax,-17+ay,3,1.2,skinD)}
   if((!e.dm||!e.dm.arm)&&!knifeSide[1]){R2(5+ax,-17+ay,3,8,skin);R2(5+ax,-17+ay,1.2,8,skinL);R2(5+ax,-17+ay,3,1.2,skinD)}}}
 else if(!axeOn&&!twoH&&(!e.dm||!e.dm.arm)&&!knifeSide[gunSide===1?0:1]){if(gunSide===1){B(-10.1,-25-raise+pump,3.6,5.4,shirtD);B(-10.1,-25-raise+pump,3.6,1.2,shirtO);B(-9.9,-20-raise+pump,3.2,5,skin);B(-9.9,-20-raise+pump,1.1,5,skinL);B(-9.9,-15.6-raise+pump,3.2,2.4,skin);B(-9.9,-13.8-raise+pump,3.2,0.6,skinD)}else{B(6.4,-25-raise-pump,3.6,5.4,shirtD);B(6.4,-25-raise-pump,3.6,1.2,shirtO);B(6.6,-20-raise-pump,3.2,5,skin);B(6.6,-20-raise-pump,1.1,5,skinL);B(6.6,-15.6-raise-pump,3.2,2.4,skin);B(6.6,-13.8-raise-pump,3.2,0.6,skinD)}}
 /* Torso con luz, sombra y contorno; cinturón y bolsillo (jugador) o rotos (zombi) */
 B(-7.8,-26.8,15.6,13.6,shirtO);B(-7,-26,14,12.8,shirt);B(-7,-26,5,12.8,shirtL);B(3.4,-26,3.6,12.8,shirtD);B(-7,-14.6,14,1.4,shirtD);
 if(zm){B(-4.6,-19,2.8,3.6,stain);B(-4,-16.2,1.4,1.6,stain);B(1.6,-21.5,3.2,2.4,skin);B(2.4,-19.6,1.8,1.5,skin);B(-2.2,-24.8,4.4,1.8,shirtD)}
 else if(d===0){/* espalda: sin botones ni bolsillo; costura de hombros, columna y cinturon por detras */
  B(-7,-26,14,1.6,shirtD);B(-0.7,-24.4,1.4,8.6,shirtD);B(-5.6,-23.6,3.4,5.4,shirtL);B(2.2,-23.6,3.4,5.4,shirtD);
  if(o.shirtStyle===2)B(-3.2,-27.6,6.4,2.4,shirtD);
  if((o.bottomStyle||0)===0&&o.sex!=='F')B(-7,-15.8,14,2.4,'#2a2018')}
 else{B(-2.8,-26,5.6,2.2,shirtD);B(2.2,-22.4,3.6,3.2,shirtD);B(2.2,-22.4,3.6,1,shirtO);B(-0.45,-23,0.9,0.9,shirtO);B(-0.45,-20.4,0.9,0.9,shirtO);B(-0.45,-17.8,0.9,0.9,shirtO);if(o.shirtStyle===1){B(-.5,-26,1,10.6,shirtO);B(-3.4,-26.4,6.8,1.6,shirtD)}else if(o.shirtStyle===2){B(-3.6,-27.8,7.2,2.2,shirtD);B(-3.2,-19.8,6.4,3,shirtD);B(-3.2,-19.8,6.4,.8,shirtO)}if((o.bottomStyle||0)===0&&o.sex!=='F'){B(-7,-15.8,14,2.4,'#2a2018');B(-1.3,-15.5,2.6,1.8,'#d9b13b');B(-0.5,-15.2,1,1.2,'#8a6a1f')}}
 /* Coraza visible sobre el torso si la lleva equipada. */
 if(pl&&o.armor){B(-7.6,-26.8,15.2,11.4,'#1e3a24');B(-6.8,-26,13.6,10,'#2a5a34');B(-6.8,-26,4.6,10,'#3f7a4a');B(3,-26,3.8,10,'#1e4426');B(-6.8,-17.4,13.6,1.2,'#14281a');B(-8.6,-26.4,2.4,4,'#2a5a34');B(6.2,-26.4,2.4,4,'#2a5a34')}
 /* Brazo derecho con el arma detallada (gira con el apuntado) o puño */
 if(o.gun&&!axeOn){const rlp=pl?(o.rlp===undefined?-1:o.rlp):-1;
  /* Recarga del LANZACOHETES (orden 2026-12-12): dura los 3 s del sonido
     y el gesto se lee en cenital por fases sobre rlp (0..1 = 0..3 s):
     baja el tubo (0-0,15), la mano de apoyo va a la cintura a coger el
     cohete (0,15-0,38), lo trae alineado detrás del tubo (0,38-0,62),
     lo mete empujando (0,62-0,82) y la mano vuelve al guardamanos
     mientras el tubo sube a apuntar (0,82-1). No se puede disparar
     hasta que termina: shoot() ya bloquea con P.rl>0. */
  const _rkR=rlp>=0&&o.wi===11;
  const _sm=k=>{k=Math.max(0,Math.min(1,k));return k*k*(3-2*k)};
  const dip=_rkR?(_sm(rlp/0.15)-_sm((rlp-0.85)/0.15)):(rlp>=0?Math.sin(rlp*Math.PI):0);
  const _dipS=Math.cos(o.a||0)<0?-1:1; /* bajar = girar hacia el suelo, también apuntando a la izquierda */
  /* Fase 4: al recargar el arma baja; la escopeta bombea. Al disparar,
     el arma retrocede y el hombro se encoge según el arma. */
  const a=o.a+(_rkR?dip*0.88*_dipS:dip*0.85)+((pl&&o.idle&&!_rkR)?Math.sin((o.t||0)*1.7)*0.035:0)+(o.useKind==='swap'?useK*0.7:0),spump=(rlp>=0&&o.wi===1)?Math.sin(rlp*Math.PI*4)*1.3:0;
  const shx=(gunSide===0?-6.4:6.4)+lx,shy=-24.8+bob2+rec*0.9,hx=shx+Math.cos(a)*(4.5-rec*2.4+spump)+pump*0.3,hy=shy+Math.sin(a)*(4.5-rec*2.4)+dip*(_rkR?4.6:2.2)-raise*0.5-pump*0.7;
  Ln2(shx,shy,hx,hy,shirt,3);Ln2(shx,shy-0.6,hx,hy-0.6,shirtL,1);
  const _gl0=GUN_LEN[o.wi]||14.4;
  /* Mano de apoyo SIEMPRE en el cañón/guardamanos en armas de dos manos
     (antes solo aparecía al recargar y el otro brazo colgaba y se
     balanceaba). Al recargar, esa mano trabaja sobre el arma. */
  let supX=null,supY=null,_rkShow=false,_rkCx=0,_rkCy=0;
  if(_rkR){/* mano de apoyo del lanzacohetes: cintura -> detrás del tubo -> empuja -> guardamanos */
   const _sd=Math.max(5.5,Math.min(_gl0-3.2,_gl0*.55));
   const _fore=[hx+Math.cos(a)*_sd-Math.sin(a)*1.5,hy+Math.sin(a)*_sd+Math.cos(a)*1.5];
   const _waist=[(gunSide===0?11.5:-11.5)+lx,-10.5+bob2];
   const _rear=[hx-Math.cos(a)*9.5-Math.sin(a)*4.4,hy-Math.sin(a)*9.5+Math.cos(a)*4.4];
   const _push=[hx-Math.cos(a)*2.5-Math.sin(a)*4.4,hy-Math.sin(a)*2.5+Math.cos(a)*4.4];
   const _lerp=(A,B,k)=>[A[0]+(B[0]-A[0])*_sm(k),A[1]+(B[1]-A[1])*_sm(k)];
   let _hp;
   if(rlp<0.15)_hp=_fore;
   else if(rlp<0.38)_hp=_lerp(_fore,_waist,(rlp-0.15)/0.23);
   else if(rlp<0.62)_hp=_lerp(_waist,_rear,(rlp-0.38)/0.24);
   else if(rlp<0.82)_hp=_lerp(_rear,_push,(rlp-0.62)/0.20);
   else _hp=_lerp(_push,_fore,(rlp-0.82)/0.18);
   supX=_hp[0];supY=_hp[1];
   /* el cohete aparece en la mano al cogerlo y desaparece dentro del
      tubo al terminar de meterlo (se dibuja antes que el tubo) */
   _rkShow=rlp>=0.30&&rlp<0.82;
   _rkCx=supX+Math.cos(a)*5.6;_rkCy=supY+Math.sin(a)*5.6;
   Ln2((gunSide===0?6.4:-6.4)+lx,-24.8+bob2,supX,supY,shirt,3);
   Ln2((gunSide===0?6.4:-6.4)+lx,-25.4+bob2,supX,supY-0.6,shirtL,1);
   if(_rkShow){const _tx=_rkCx-Math.cos(a)*7.5,_ty=_rkCy-Math.sin(a)*7.5,_nx=_rkCx+Math.cos(a)*7.5,_ny=_rkCy+Math.sin(a)*7.5;
    Ln2(_tx,_ty,_nx,_ny,'#4a5a38',4.6);Ln2(_tx,_ty,_rkCx,_rkCy,'#8a9a68',2);
    Ln2(_nx-Math.cos(a)*3.6,_ny-Math.sin(a)*3.6,_nx+Math.cos(a)*2.2,_ny+Math.sin(a)*2.2,'#e8742c',3.8); /* punta naranja, bien visible */
    Ln2(_nx-Math.cos(a)*1.2,_ny-Math.sin(a)*1.2,_nx+Math.cos(a)*2.2,_ny+Math.sin(a)*2.2,'#ffd166',1.8);
    Ln2(_tx-Math.sin(a)*3.4,_ty+Math.cos(a)*3.4,_tx+Math.sin(a)*3.4,_ty-Math.cos(a)*3.4,'#2c322e',2.2)}} /* aletas */
  else if(rlp>=0){/* mano de apoyo trabajando en el arma */
   const mx2=hx+Math.cos(a)*5,my2=hy+Math.sin(a)*5+1.6+Math.sin(rlp*Math.PI*2)*1.1;
   Ln2((gunSide===0?6.4:-6.4)+lx,-24.8+bob2,mx2,my2,shirt,3);R2(mx2-1.6,my2-1.6,3.2,3.2,skin)}
  else if(twoH){const sd=Math.max(5.5,Math.min(_gl0-3.2,_gl0*.55));
   supX=hx+Math.cos(a)*sd-Math.sin(a)*1.5;supY=hy+Math.sin(a)*sd+Math.cos(a)*1.5;
   Ln2((gunSide===0?6.4:-6.4)+lx,-24.8+bob2,supX,supY,shirt,3);
   Ln2((gunSide===0?6.4:-6.4)+lx,-25.4+bob2,supX,supY-0.6,shirtL,1)}
  const _gl=GUN_LEN[o.wi]||14.4,_gtx=Math.round(cx+TX(hx,hy)*s*KS),_gty=Math.round(gy+hy*s*KS);
  c.save();c.translate(_gtx,_gty);c.rotate(a);
  const G=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x*s*KS),Math.round(y*s*KS),Math.max(1,Math.round(w*s*KS)),Math.max(1,Math.round(h*s*KS)))};
  /* Culata tras la mano de la empuñadura en las armas largas de dos
     manos, y rasgos propios: tubo grueso del lanzacohetes, depósito
     del lanzallamas, palas de la ballesta, cilindro del revólver. */
  if(o.wi===1||o.wi===3||o.wi===6||o.wi===7)G(-5.2,-1.1,4.6,2.3,'#5a3d22');
  else if(o.wi===2||o.wi===9)G(-3.6,-1,3.2,2,'#3a3a42');
  G(1,-1.4,_gl-5.8,2.4,'#1b1b1f');G(1,-1.4,_gl-5.8,0.8,'#55555f');G(_gl-4.8,-1,4,1.6,'#33333c');G(_gl-0.8,-0.9,1.2,1.8,'#101014');G(0,1,2.4,3,'#1b1b1f');G(3,1,1.2,1,'#0f0f12');
  if(o.wi===11){G(0.6,-2.5,_gl-3.4,5,'#3d4440');G(0.6,-2.5,_gl-3.4,1.1,'#5d6a62');G(_gl-3.6,-3.1,3,6.2,'#2c322e')}
  else if(o.wi===10){G(2.6,1,5.4,3.4,'#7a4a1e');G(2.6,1,5.4,1,'#a86a2c');G(_gl-5,-1.9,4.4,3.4,'#33333c')}
  else if(o.wi===12){G(_gl-6.4,-5.6,1.5,4.6,'#5a3d22');G(_gl-6.4,1,1.5,4.6,'#5a3d22');G(_gl-6,-5.8,0.7,11.6,'#c8ccd4')}
  else if(o.wi===5){G(2.2,-2,3,3.4,'#6a6a72');G(2.2,-2,3,0.9,'#9a9aa2')}
  else if(o.wi===7){G(3.4,1,4.6,4,'#24242a');G(5,-2.6,1.4,1.4,'#24242a')}
  else if(o.wi===8){G(1.4,-2.1,3.6,3.8,'#b83a2e');G(1.4,-2.1,3.6,1,'#d8543e')}
  G(-1.8,-1.8,3.6,3.6,skin);G(-1.8,-1.8,3.6,1,skinL);G(-1.8,1.2,3.6,0.7,skinD);
  c.restore();
  if(supX!==null){R2(supX-1.7,supY-1.7,3.4,3.4,skin);R2(supX-1.7,supY-1.7,3.4,1,skinL);R2(supX-1.7,supY+1,3.4,0.7,skinD)}
  if(pl)_regMuzzle(_gtx+Math.cos(a)*(_gl+0.4)*s*KS-Math.sin(a)*(-0.1)*s*KS,_gty+Math.sin(a)*(_gl+0.4)*s*KS+Math.cos(a)*(-0.1)*s*KS,o.wi)}
 /* Minado con pico: 3 posturas (alzar, tocar, golpear) en un ciclo continuo. */
 if(pl&&o.mining!==undefined){const ph=o.mining;const tx=(o.mineDx||0),ty=(o.mineDy||-6)-6;const dl=Math.hypot(tx,ty)||1,ux=tx/dl,uy=ty/dl;const Sx=0+mineK*(tx>=0?2.5:-2.5),Sy=-22+bob2;const R0x=Sx+ux*20,R0y=Sy+uy*20+2,R1x=Sx-ux*16,R1y=Sy-30;let Ax,Ay;{const P0=[R0x,R0y],P1=[R1x,R1y],P2=[tx,ty];
 const pol=P=>({a:Math.atan2(P[1]-Sy,P[0]-Sx),r:Math.hypot(P[0]-Sx,P[1]-Sy)});
 const q0=pol(P0),q1=pol(P1),q2=pol(P2);
 const un=(a,b)=>{while(b-a>Math.PI)b-=6.2832;while(b-a<-Math.PI)b+=6.2832;return b};
 q1.a=un(q0.a,q1.a);q2.a=un(q1.a,q2.a);
 const seg=(A,B,k)=>{const e=k*k*(3-2*k),a=A.a+(B.a-A.a)*e,r=A.r+(B.r-A.r)*e;
  Ax=Sx+Math.cos(a)*r;Ay=Sy+Math.sin(a)*r};
 if(ph<0.33)seg(q0,q1,ph/0.33);
 else if(ph<0.66){const k=(ph-0.33)/0.33;seg(q1,q2,k*k)}
 else if(ph<0.8){Ax=tx+ux*2;Ay=ty+uy*2}
 else seg(q2,q0,(ph-0.8)/0.2*0.5)}const dx2=Ax-Sx,dy2=Ay-Sy,hl=Math.hypot(dx2,dy2)||1;mNx=dx2/hl;mNy=dy2/hl;mHx=Ax;mHy=Ay;mGx=Ax-mNx*16;mGy=Ay-mNy*16}
 /* Linterna negra en la mano que la lleva (la libre si hay arma). */
 if(pl&&!axeOn&&o.lampHand!==undefined&&o.lampHand>=0){const side=o.lampHand; /* siempre en la mano de su ranura (orden 2026-12-08) */const fx=(side===0?-11.5:11.5)+lx,fy=-16.5+bob2;c.save();c.translate(Math.round(cx+TX(fx,fy)*s*KS),Math.round(gy+fy*s*KS));c.rotate(o.a||0);const F=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x*s*KS),Math.round(y*s*KS),Math.max(1,Math.round(w*s*KS)),Math.max(1,Math.round(h*s*KS)))};F(-1.6,-1.6,3.2,3.2,skin);F(1,-1.3,6.5,2.6,'#141418');F(1,-1.3,6.5,.8,'#3a3a42');F(7.5,-1.7,2,3.4,'#1b1b1f');F(9.2,-1.1,.9,2.2,'#ffd166');c.restore()}
 /* Antorcha 1 elegida por Stiven (clásica de madera con tela
    enrollada) en la mano de su ranura, tamaño considerable pero
    proporcionado: ~23px de alto frente a ~32px del personaje
    (2/3-3/4 de su altura, nada gigante). La llama va ANIMADA:
    la zona de llama del sprite ondula y respira sobre el mango
    fijo, con chispas que suben. */
 if(pl&&!axeOn&&o.torchHand!==undefined&&o.torchHand>=0){const side=o.torchHand;
  const fx=(side===0?-11.5:11.5)+lx,fy=-15.5+bob2,tt=(o.t||0)*9+(side?2.1:0);
  const tim=(typeof _torchImg!=='undefined')?_torchImg:null;
  if(tim&&tim.complete&&tim.naturalWidth){const TW=9.5,TH=23,top=fy-TH*0.74;
   const fl=Math.sin(tt)*.5+Math.sin(tt*2.7+1.3)*.35,sway=Math.sin(tt*1.9)*0.9;
   c.save();c.translate(cx+TX(fx,fy)*s*KS,gy+fy*s*KS);c.scale(s*KS,s*KS);c.rotate(Math.sin(tt*.8)*0.045+(side?0.05:-0.05));
   /* mango + tela (parte baja del sprite, fija) */
   c.drawImage(tim,0,tim.naturalHeight*0.412,tim.naturalWidth,tim.naturalHeight*0.588,-TW/2,-TH*0.74+TH*0.412,TW,TH*0.588);
   /* llama (parte alta) ondulando, solo si está encendida */
   if(P&&torchIsLit()){
   const fh=TH*0.44*(1+fl*0.10),fw=TW*(1-fl*0.05);
   c.drawImage(tim,0,0,tim.naturalWidth,tim.naturalHeight*0.429,-fw/2+sway*0.55,-TH*0.74-(fh-TH*0.44),fw,fh);
   }c.restore();
   /* chispas que suben de la llama */
   if(P&&torchIsLit())
   for(let i=0;i<3;i++){const ph=((o.t||0)*0.9+i*0.37)%1;
    R2(fx+Math.sin(ph*9+i*2.4)*2.6,top-1-ph*7,1.1,1.1,i?'#ffb03a':'#ffd166')}}
  else{const fl=Math.sin(tt)*.5+Math.sin(tt*2.7+1.3)*.35,sway=Math.sin(tt*1.9)*1.5;
   const F=(x,y,w,h,col)=>R2(fx+x,fy+y,w,h,col);
   F(-1.1,-9,2.2,10,'#4a2f16');F(-2,-11,4,2.6,'#3a2a18');
   const fh=(P&&torchIsLit())?6.4+fl*2.2:0;
   F(-2.4+sway*.4,-11-fh*.55,4.8,fh*.62,'#e8742c');
   F(-1.6+sway*.7,-11-fh*.82,3.2,fh*.55,'#f59a2a');
   F(-0.9+sway,-11-fh,1.8,fh*.5,'#ffd166')}
  R2(fx-1.6,fy-1.6,3.2,3.2,skin)} /* mano que la agarra */
 if(pl&&!axeOn&&o.mining===undefined&&melee2&&twoH){/* bate/hacha de combate: UNA sola arma al frente, ambas manos en el mango */
  const a=o.a||0,fx=lx+Math.cos(a)*7.5,fy=-19.5+bob2+Math.sin(a)*7.5;
  const g1x=fx-Math.cos(a)*2.6,g1y=fy-Math.sin(a)*2.6,g2x=fx+Math.cos(a)*2.2,g2y=fy+Math.sin(a)*2.2;
  Ln2(-6.4+lx,-24.8+bob2,g1x,g1y,shirt,3);Ln2(6.4+lx,-24.8+bob2,g2x,g2y,shirt,3);
  c.save();c.translate(Math.round(cx+TX(fx,fy)*s*KS),Math.round(gy+fy*s*KS));c.scale(s*KS*1.3,s*KS*1.3);c.rotate(a+Math.PI/2);
  drawHeldTool(c,melee2,1,o.t);c.restore();
  R2(g1x-1.6,g1y-1.6,3.2,3.2,skin);R2(g2x-1.6,g2y-1.6,3.2,3.2,skin)}
 if(pl&&!axeOn&&o.mining===undefined)for(const side of[0,1]){const tid=side===0?o.tool0:o.tool1;
  if(melee2&&(tid==='bate'||tid==='hachaCombate'))continue; /* ya dibujada al frente con dos manos */
  const _kn=knifeSide[side];
  if(_kn){/* brazo en modo ataque / puñalada con el cuchillo en la mano */
   Ln2(_kn.shx,_kn.shy,_kn.ex,_kn.ey,shirt,3.6);Ln2(_kn.shx,_kn.shy-0.6,_kn.ex,_kn.ey-0.6,shirtL,1.2);
   Ln2(_kn.ex,_kn.ey,_kn.hx,_kn.hy,skin,3.2);Ln2(_kn.ex,_kn.ey-0.5,_kn.hx,_kn.hy-0.5,skinL,1.1);
   if(_kn.stab&&_kn.ext>0.25){/* estela de la estocada */
    Ln2(_kn.hx-_kn.ux*7,_kn.hy-_kn.uy*7,_kn.hx+_kn.ux*6,_kn.hy+_kn.uy*6,'rgba(240,240,230,.45)',1.4);
    Ln2(_kn.hx-_kn.ux*5+_kn.px*2,_kn.hy-_kn.uy*5+_kn.py*2,_kn.hx+_kn.ux*5+_kn.px*2,_kn.hy+_kn.uy*5+_kn.py*2,'rgba(240,240,230,.28)',1)}
   const _bl=_kn.tid==='cuchilloCaza'?12:11,_bw=_kn.tid==='cuchilloCaza'?2.2:2.6;
   const _tipx=_kn.hx+_kn.ux*_bl,_tipy=_kn.hy+_kn.uy*_bl;
   /* mango detrás de la mano y hoja hacia el enemigo */
   Ln2(_kn.hx-_kn.ux*3.4,_kn.hy-_kn.uy*3.4,_kn.hx+_kn.ux*0.8,_kn.hy+_kn.uy*0.8,'#4a2f16',2.6);
   const _bc=_kn.tid==='cuchilloPiedra'?'#9a9a92':'#d6dae2',_bd=_kn.tid==='cuchilloPiedra'?'#6e6e66':'#8a919c';
   const _P=(x,y)=>[Math.round(cx+TX(x,y)*s*KS),Math.round(gy+y*s*KS)];
   const _b1=_P(_kn.hx+_kn.px*_bw,_kn.hy+_kn.py*_bw),_b2=_P(_kn.hx-_kn.px*_bw,_kn.hy-_kn.py*_bw),_tp=_P(_tipx,_tipy);
   c.fillStyle=_bc;c.beginPath();c.moveTo(_b1[0],_b1[1]);c.lineTo(_tp[0],_tp[1]);c.lineTo(_b2[0],_b2[1]);c.closePath();c.fill();
   const _m1=_P(_kn.hx+_kn.ux*_bl*.45+_kn.px*_bw*.45,_kn.hy+_kn.uy*_bl*.45+_kn.py*_bw*.45);
   c.fillStyle='rgba(255,255,255,.65)';c.beginPath();c.moveTo(_b1[0],_b1[1]);c.lineTo(_tp[0],_tp[1]);c.lineTo(_m1[0],_m1[1]);c.closePath();c.fill();
   Ln2(_kn.hx-_kn.px*_bw,_kn.hy-_kn.py*_bw,_tipx,_tipy,_bd,1);
   R2(_kn.hx-1.7,_kn.hy-1.7,3.4,3.4,skin);R2(_kn.hx-1.7,_kn.hy-1.7,3.4,1,skinL);
   continue}
  if(tid&&(PICK_COL[tid]||['axe','hachaPiedra','hachaHierro','hachaAcero','martillo','martilloPiedra','mechero','dinamita','granada','machete','bate','hachaCombate','katana','cuchilloCaza','cuchilloPiedra'].includes(tid))){
   let fx=(side===0?-11.5:11.5)+lx,fy=-16.5+bob2;
   /* Reparando un muro (2026-12-13): la mano del martillo golpea hacia
      el muro en ciclos de 0,45 s, una sola mano, tocándolo al final
      de cada golpe; la otra mano queda como esté (iluminación etc.). */
   const _rep=((tid==='martillo'||tid==='martilloPiedra')&&o.repair&&o.repair.hand===side)?o.repair:null;
   if(_rep){const _sw=Math.sin(_rep.ph*Math.PI*2),_reach=3.5+_sw*4.5;
    fx=(side===0?-6.4:6.4)+lx+_rep.dx*_reach;fy=-20+bob2+_rep.dy*_reach+Math.max(0,-_sw)*2;
    Ln2((side===0?-6.4:6.4)+lx,-24.8+bob2,fx,fy,shirt,3.2)}
   c.save();c.translate(Math.round(cx+TX(fx,fy)*s*KS),Math.round(gy+fy*s*KS));c.scale(s*KS,s*KS);
   if(_rep)c.rotate(Math.atan2(_rep.dy,_rep.dx)+Math.PI/2+Math.sin(_rep.ph*Math.PI*2)*.55);
   drawHeldTool(c,tid,side,o.t);c.restore();R2(fx-1.6,fy-1.6,3.2,3.2,skin)}}
 /* Cuello y cabeza con luz, sombra y contorno */
 if(!e.dm||!e.dm.head){
  const _hd=zm?zHead(e):null;if(zm)d=_hd.front?2:(_hd.back?0:(_hd.fx>0?1:3));const hx2=zm?_hd.fx*2.2:0,hy2=zm?_hd.fy*1.1:0;const H=(x,y,w,h,col)=>B(x+hx2,y+hy2,w,h,col);
  H(-2,-28.8,4,3.2,skinD);
  H(-6.8,-32.4,1.6,3.2,skin);H(5.2,-32.4,1.6,3.2,skinD);
  H(-6.3,-36.9,12.6,10.6,shade(skin,-.45));H(-5.5,-36.2,11,9.9,skin);H(-5.5,-36.2,4.2,9.9,skinL);H(2.9,-36.2,2.6,9.9,skinD);H(-5.5,-27.6,11,1.3,skinD);
  if(zm){/* cara de zombi: manchas, ojos hundidos y boca abierta */
   H(-5,-30.5,2.6,2.2,shade(skin,-.2));H(2.8,-34.6,2.2,1.8,shade(skin,-.2));H(-1.5,-27.4,3,1.1,skinD);
   const eo=_hd.fx*1.6;
   if(d===2){H(-4.6+eo,-32.6,3.2,2.6,'#3d4a34');H(0.9+eo,-32.6,3.2,2.6,'#3d4a34');H(-3.9+eo,-32.1,1.9,1.6,'#e6e0bc');H(1.6+eo,-32.1,1.9,1.6,'#e6e0bc');H(-3.2+eo,-31.7,0.9,1,'#141210');H(2.3+eo,-31.7,0.9,1,'#141210')}
   else if(d!==0){H(d===1?0.9:-4.6,-32.6,3.2,2.6,'#3d4a34');H(d===1?1.6:-3.9,-32.1,1.9,1.6,'#e6e0bc');H(d===1?2.3:-3.2,-31.7,0.9,1,'#141210')}
   if(d!==0){H(-1.9+eo,-29.2,3.4,2.4,'#241210');H(-1.5+eo,-29.2,1,0.9,'#e8e4d0');H(0.3+eo,-29.2,1,0.9,'#e8e4d0')}}
  else if(d===2){const ec=o.eyes||'#17110b',es=(d8===3||d8===5)?fx8*2.4:0;B(-3.9+es,-31.6,2.6,2,'#f4ede2');B(1.5+es,-31.6,2.6,2,'#f4ede2');B(-2.6+es+fx8*0.5,-31.3,1.2,1.6,ec);B(2.8+es+fx8*0.5,-31.3,1.2,1.6,ec);B(-4.1+es,-33.2,3,1,hairD);B(1.3+es,-33.2,3,1,hairD);B(0.1+es,-29.9,1,1.8,skinD);B(-1.3+es,-28.7,2.8,0.9,'#8a5a38')
   if(o.beard){B(-4.9,-30.4,9.8,3.8,hairD);B(-4.9,-30.4,9.8,1,shade(o.hair,-.15));B(-1.4,-28.9,2.8,.9,'#8a5a38')}
   if(o.glasses){B(-4.5,-32.4,3.8,.8,'#141414');B(1.1,-32.4,3.8,.8,'#141414');B(-4.5,-30,.8,2.4,'#141414');B(4.1,-30,.8,2.4,'#141414');B(-.7,-32,1.4,.7,'#141414')}}
  else if(d!==0){const ec=o.eyes||'#17110b';B(d===1?1.5:-3.9,-31.6,2.6,2,'#f4ede2');B(d===1?2.8:-2.6,-31.3,1.2,1.6,ec);B(d===1?1.3:-4.1,-33.2,3,1,hairD);B(0.1,-29.9,1,1.8,skinD);if(o.beard)B(d===1?-.6:-4.9,-30.4,5.5,3.4,hairD);if(o.glasses){B(d===1?1.1:-4.5,-32.4,3.8,.8,'#141414');B(d===1?4.1:-4.5,-30,.8,2.4,'#141414')}}
  /* Fase 4: parpadeo del jugador quieto y botiquín en la mano al usarlo. */
  if(pl&&o.idle&&((o.t||0)%3.4)<0.13){B(-4.1,-31.9,3,1.1,skinD);B(1.3,-31.9,3,1.1,skinD)}
  if(pl&&o.useKind==='med'&&useK>0){B(6.6,-21,5,4.4,'#f0f0f0');B(8.4,-20.2,1.4,2.8,'#1e7a1e');B(7.7,-19.5,2.8,1.4,'#1e7a1e')}
  drawHair(c,cx,gy,s,o,d);
  if(d===0&&pl0){B(-5.5,-29.2,11,2.9,skinD);B(-2,-28.6,4,2.3,skin)} /* nuca: sin franja de cara al mirar arriba */
  if(d8===1||d8===7){B(fx8>0?5.6:-7.2,-32.6,1.6,3.4,skin);B(fx8>0?6.4:-7.2,-31.4,0.9,2,skinD)} /* oreja del lado hacia donde gira */}
 if(pl&&minePh>=0){Ln2(-6+lx,-24+bob2,mGx,mGy,shirt,4);Ln2(6+lx,-24+bob2,mGx,mGy,shirt,4);Ln2(0+mineK*((o.mineDx||0)>=0?2.5:-2.5),-22+bob2,mGx,mGy,skin,3);R2(mGx-1.8,mGy-1.8,3.6,3.6,skin);const spr=pickSprite(),sc=s*KS/8;c.save();c.translate(Math.round(cx+mGx*s*KS),Math.round(gy+mGy*s*KS));c.rotate(Math.round(Math.atan2(mNy,mNx)/0.03)*0.03);c.imageSmoothingEnabled=true;c.drawImage(spr,-88*sc,-96*sc,240*sc,192*sc);c.restore()}
 if(axeOn){const ap=axePose,Gx=ap.gx+lx,Gy=ap.gy+bob2;
  const h1x=Gx-ap.ux*3.4,h1y=Gy-ap.uy*3.4,h2x=Gx+ap.ux*3.4,h2y=Gy+ap.uy*3.4;
  const shLx=-6.4+lx+ap.leanX,shRx=6.4+lx+ap.leanX,shY=-24.8+bob2+ap.leanY;
  /* ambos brazos agarran el mango, haya lo que haya en la otra mano */
  Ln2(shLx,shY,ap.afx>=0?h1x:h2x,ap.afx>=0?h1y:h2y,shirt,3.6);
  Ln2(shRx,shY,ap.afx>=0?h2x:h1x,ap.afx>=0?h2y:h1y,shirt,3.6);
  Ln2(shLx,shY-0.6,ap.afx>=0?h1x:h2x,(ap.afx>=0?h1y:h2y)-0.6,shirtL,1.2);
  Ln2(shRx,shY-0.6,ap.afx>=0?h2x:h1x,(ap.afx>=0?h2y:h1y)-0.6,shirtL,1.2);
  const spr=axeSprite(o.axeId||'axe'),sc=s*KS/8;
  c.save();c.translate(Math.round(cx+TX(Gx,Gy)*s*KS),Math.round(gy+Gy*s*KS));c.rotate(ap.phi);
  c.imageSmoothingEnabled=true;c.drawImage(spr,-76*sc,-80*sc,288*sc,160*sc);c.restore();
  R2(h1x-1.8,h1y-1.8,3.6,3.6,skin);R2(h1x-1.8,h1y-1.8,3.6,1.1,skinL);
  R2(h2x-1.8,h2y-1.8,3.6,3.6,skin);R2(h2x-1.8,h2y-1.8,3.6,1.1,skinL);
  _axeDbg={t:axeT,th:Math.round(ap.th),phi:Math.round(ap.phi*180/Math.PI),
   grip:[Math.round(Gx*10)/10,Math.round(Gy*10)/10],
   head:[Math.round((Gx+ap.ux*21)*10)/10,Math.round((Gy+ap.uy*21)*10)/10],
   lenPx:224*sc,id:o.axeId||'axe'};
 }}
/* ============================================================
   ZOMBI NORMAL — 6 variantes (2026-12-08, sin IA)
   Método 2 elegido por Stiven: manos caídas a los lados.
   MISMA figura, medidas, proporciones, pose, cara, piel,
   manos, piernas y zapatos en las 6. Solo cambian ropa
   y/o cabello (el color del pantalón cuenta como ropa).

   Integración futura:
     drawZombieNormalVariante(ctx, cx, gy, s, e, variante)
   variante: 1..6. e: {ph: fase de caminar, dir: 2, f: flash}
   ============================================================ */
function _zVarHelper(c,cx,gy,s){
  const KS=0.75;
  const P=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(cx+x*s*KS),Math.round(gy+y*s*KS),Math.max(1,Math.round(w*s*KS)),Math.max(1,Math.round(h*s*KS)))};
  const shadow=(w)=>{c.fillStyle='rgba(0,0,0,.22)';c.beginPath();c.ellipse(cx,gy-0.8*s*KS,w*s*KS,2.6*s*KS,0,0,6.3);c.fill();
                     c.fillStyle='rgba(0,0,0,.12)';c.beginPath();c.ellipse(cx,gy-0.8*s*KS,(w+2.6)*s*KS,3.6*s*KS,0,0,6.3);c.fill()};
  return {P,shadow};
}

/* Paletas y estilos: solo ropa/cabello. La geometría no cambia. */
const ZOMBI_NORMAL_VARIANTES=[
  {nombre:'Elegida: camisa turquesa, pelo ralo café',
   camisa:'#3d7e8c',camisaL:'#64a9b4',camisaD:'#2a5560',camisaDD:'#1d3d45',
   pantalon:'#65503a',pantalonL:'#8a6f4e',pantalonD:'#463625',
   pelo:'#4a3826',peloL:'#6e543a',parche:'#a8895a',torso:'camisa',cabello:'ralo'},
  {nombre:'Camisa roja rota, pelo negro en punta',
   camisa:'#a83a32',camisaL:'#cc5a4a',camisaD:'#7c2822',camisaDD:'#571b17',
   pantalon:'#3d4450',pantalonL:'#5a6474',pantalonD:'#2a2f38',
   pelo:'#1c1a20',peloL:'#3c3844',parche:'#8a6a4a',torso:'camisa',cabello:'punta'},
  {nombre:'Overol de jean, pelo rubio ralo',
   camisa:'#c9b458',camisaL:'#e2cc7e',camisaD:'#9a8438',camisaDD:'#6e5e28',
   pantalon:'#3a5a8c',pantalonL:'#5a7eb0',pantalonD:'#2a4266',
   pelo:'#b89a4e',peloL:'#dcc078',parche:'#7a94b8',torso:'overol',cabello:'rubio'},
  {nombre:'Camiseta amarilla, gorra hacia atrás',
   camisa:'#d8a828',camisaL:'#f0c44c',camisaD:'#a87c18',camisaDD:'#7c5a10',
   pantalon:'#4a6a3a',pantalonL:'#6a8c52',pantalonD:'#354c28',
   pelo:'#3a2a1c',peloL:'#5a4430',parche:'#b85a3a',torso:'camisa',cabello:'gorra',
   gorra:'#2a6a9c',gorraL:'#4a90c4',gorraD:'#1c4a6e'},
  {nombre:'Chaqueta café, pelo largo gris',
   camisa:'#6e4a2c',camisaL:'#8f653c',camisaD:'#4e341e',camisaDD:'#38240f',
   pantalon:'#4c4c58',pantalonL:'#6c6c7a',pantalonD:'#36363f',
   pelo:'#9a9a9c',peloL:'#c4c4c6',parche:'#8a7a5a',torso:'chaqueta',cabello:'largo'},
  {nombre:'Camisa a cuadros, calva con mechones laterales',
   camisa:'#8c4a3a',camisaL:'#aa6a52',camisaD:'#66342a',camisaDD:'#4a241c',
   pantalon:'#5a4a6e',pantalonL:'#7a6a8c',pantalonD:'#40344e',
   pelo:'#5a4a3a',peloL:'#7c6a54',parche:'#a89a6a',torso:'cuadros',cabello:'calva'}
];

function drawZombieNormalVariante(c,cx,gy,s,e,variante){
  const V=ZOMBI_NORMAL_VARIANTES[Math.min(5,Math.max(0,(variante|0)-1))]||ZOMBI_NORMAL_VARIANTES[0];
  const {P,shadow}=_zVarHelper(c,cx,gy,s);
  const sw=Math.sin(e.ph||0), bob=-Math.abs(sw)*1.25, hit=e.f>0;
  const O='#232d1a';                                   /* contorno */
  const sk=hit?'#e88a7a':'#9cbc64', skL='#c6e28c', skD='#6f9043', skDD='#4e6a2e';
  const sh=hit?'#e85a5a':V.camisa, shL=V.camisaL, shD=V.camisaD, shDD=V.camisaDD;
  const pa=V.pantalon, paL=V.pantalonL, paD=V.pantalonD;
  const hair=V.pelo, hairL=V.peloL, stain='#6e2f22', patch=V.parche;
  shadow(9.5);
  /* --- piernas: misma geometría siempre --- */
  const liftL=Math.max(0,sw)*4.6, liftR=Math.max(0,-sw)*4.6;
  function leg(x,lift,flip){
    const top=-14+bob, bot=-lift;
    P(x-0.7,top,6.6,bot-top,O); P(x,top,5.2,bot-top-2.4,pa);
    P(x+(flip?3.4:0.4),top+0.6,1.2,bot-top-5,paL); P(x+4.2,top,1,bot-top-2.4,paD);
    if(flip){
      P(x+1.2,top+5.4,3,2.6,sk); P(x+1.8,top+6,1.8,1.4,skL);
      P(x+0.8,top+5,0.8,3.4,paD); P(x+4.4,top+5,0.8,3.4,paD);
    }else{
      P(x+1,top+5,3.2,3,patch); P(x+1,top+5,3.2,0.7,'#c4a56e');
      P(x+1.3,top+5.4,0.6,0.6,O);P(x+2.6,top+5.4,0.6,0.6,O);P(x+3.8,top+5.4,0.6,0.6,O);
      P(x+1.3,top+7.2,0.6,0.6,O);P(x+2.6,top+7.2,0.6,0.6,O);P(x+3.8,top+7.2,0.6,0.6,O);
    }
    P(x-0.7,bot-4.6,6.6,1.4,paD);
    P(x+0.2,bot-3.4,1.1,0.9,pa); P(x+3.6,bot-3.4,1.1,0.9,pa);
    P(x-1.1,bot-3.2,7.4,3.2,O); P(x-0.7,bot-3,6.6,2,'#4a3421'); P(x-0.7,bot-3,6.6,0.8,'#6e5136');
    P(x+0.6,bot-2.6,2.6,0.6,'#cbb894'); P(x-1.1,bot-1,7.4,1,'#241a10');
  }
  leg(-6.3+sw*1.7,liftL,false); if(e.dm&&e.dm.leg){P(1.1,-14+bob,5.2,5,paD);P(1.6,-9.6+bob,4.2,2.2,skD)}else leg(1.1-sw*1.7,liftR,true);
  /* --- brazos caídos (método 2): misma pose siempre --- */
  function sleeve(side){
    const sx=side<0?-11.6:7.4;
    P(sx,-26.5+bob,4.2,6,shDD); P(sx+0.5,-26.5+bob,3.2,5.4,sh);
    P(sx+0.5,-21.8+bob,3.2,1.2,shD); P(sx+1.2,-20.8+bob,0.9,1,sh); P(sx+2.6,-20.8+bob,0.9,1.4,sh);
    return sx;
  }
  function armHanging(side){
    sleeve(side);
    const dx=sw*side*1.15, ax=(side<0?-12:8.2)+dx*0.55;
    P(ax,-21.6+bob,3.8,7.8,O); P(ax+0.4,-21.6+bob,3,7.8,sk);
    P(ax+0.4,-21.6+bob,1.1,7.8,skL); P(ax+2.8,-21.6+bob,0.6,7.8,skD);
    P(ax+0.7,-17.4+bob,2.5,0.55,skDD);
    P(ax+1.5,-19.8+bob,1.3,0.75,skDD);
    const hx=ax-0.2+dx*0.6, hy=-14.2+bob;
    P(hx,hy,4.2,3.3,O); P(hx+0.35,hy+0.35,3.5,2.65,sk); P(hx+0.35,hy+0.35,3.5,0.8,skL);
    for(let i=0;i<4;i++){const fx=hx+0.25+i*0.98, fl=(i===1||i===2)?1.75:1.45;
      P(fx,hy+3.1,0.85,fl,O); P(fx+0.14,hy+3.1,0.57,fl-0.45,sk);
      P(fx+0.17,hy+3.1+fl-0.75,0.5,0.45,'#e8e2c4');}
    const tx=side<0?hx+4:hx-0.75;
    P(tx,hy+1.3,0.95,1.9,O); P(tx+0.16,hy+1.3,0.65,1.55,sk);
  }
  armHanging(-1); if(e.dm&&e.dm.arm){sleeve(1);P(8.6,-21.6+bob,3,2.4,skD)}else armHanging(1);
  /* --- torso: misma silueta; cambia el diseño de la ropa --- */
  const ty=-27+bob;
  P(-8,ty,16,13.4,O); P(-7.3,ty+0.6,14.6,12.2,sh);
  P(-7.3,ty+0.6,4.6,12.2,shL); P(3.6,ty+0.6,3.7,12.2,shD); P(-7.3,ty+11.4,14.6,1.4,shD);
  if(V.torso==='overol'){
    /* camiseta bajo el overol + peto y tirantes de jean (mismo contorno) */
    const jean=pa, jeanL=paL, jeanD=paD;
    P(-4.6,ty+3.2,9.2,9.6,jean); P(-4.6,ty+3.2,2.6,9.6,jeanL); P(2.4,ty+3.2,2.2,9.6,jeanD);
    P(-6.4,ty+0.6,2.4,4.2,jean); P(4,ty+0.6,2.4,4.2,jean);           /* tirantes */
    P(-6.4,ty+0.6,0.9,4.2,jeanL); P(4,ty+0.6,0.9,4.2,jeanL);
    P(-5.2,ty+4.2,1.1,1.1,'#d8b84a'); P(4.1,ty+4.2,1.1,1.1,'#d8b84a'); /* botones */
    P(-2.8,ty+6,5.6,3.4,jeanD); P(-2.8,ty+6,5.6,0.7,jeanL);           /* bolsillo del peto */
    P(-2.2,ty+6.8,4.4,0.5,'#d8c9a0');
    P(-2.6,ty+0.4,5.2,2.6,sk); P(-1.6,ty+2.6,3.2,1.6,skD);
    P(-4.4,ty+10.6,3,1.8,stain);
  }else if(V.torso==='chaqueta'){
    /* chaqueta abierta: solapas café y camiseta crema al centro */
    P(-2.9,ty+1.2,5.8,11.6,'#e6dcc0'); P(-2.9,ty+1.2,1.8,11.6,'#f4ecd4'); P(1.6,ty+1.2,1.3,11.6,'#c9bc98');
    P(-7.3,ty+0.6,4.4,12.2,sh); P(-7.3,ty+0.6,1.8,12.2,shL); P(2.9,ty+0.6,4.4,12.2,sh); P(5.5,ty+0.6,1.8,12.2,shD);
    P(-3.4,ty+0.8,1.5,5.4,shD); P(1.9,ty+0.8,1.5,5.4,shD);             /* solapas */
    P(-6.6,ty+8.6,2.8,2.2,shD); P(3.8,ty+8.6,2.8,2.2,shD);             /* bolsillos */
    P(-2.6,ty+0.4,5.2,2.2,sk); P(-1.6,ty+2.2,3.2,1.4,skD);
    P(-1.8,ty+7.6,3,2,stain);
  }else if(V.torso==='cuadros'){
    /* cuadros: franjas verticales y horizontales dentro del mismo torso */
    for(const fx of[-5.4,-2.2,1,4.2])P(fx,ty+0.6,1.5,12.2,'rgba(60,30,40,.45)');
    for(const fy of[2.8,5.8,8.8])P(-7.3,ty+fy,14.6,1.3,'rgba(230,210,170,.35)');
    P(-2.6,ty+0.4,5.2,2.6,sk); P(-1.6,ty+2.6,3.2,1.6,skD);
    P(-3.2,ty+0.2,6.4,1,shDD);
    P(1.8,ty+6.4,4.2,3.6,patch); P(1.8,ty+6.4,4.2,0.8,'#c4a56e');
    for(let i=0;i<4;i++){P(2.1+i*1.05,ty+6.7,0.55,0.55,O);P(2.1+i*1.05,ty+9.2,0.55,0.55,O)}
    P(-5.8,ty+3.4,3,2.4,sk); P(-5.2,ty+4,1.8,1.2,skL);
    P(-4.4,ty+9.8,3,2.2,stain); P(-3.4,ty+11.6,1.4,1,stain);
  }else{
    /* camisa/camiseta rota de siempre, con su color */
    P(-2.6,ty+0.4,5.2,2.6,sk); P(-1.6,ty+2.6,3.2,1.6,skD);
    P(-3.2,ty+0.2,6.4,1,shDD);
    P(1.8,ty+6.4,4.2,3.6,patch); P(1.8,ty+6.4,4.2,0.8,'#c4a56e');
    for(let i=0;i<4;i++){P(2.1+i*1.05,ty+6.7,0.55,0.55,O);P(2.1+i*1.05,ty+9.2,0.55,0.55,O)}
    for(let i=0;i<5;i++)P(-5.6+i*1.1,ty+8.6-i*0.75,0.8,0.45,'#d8c9a0');
    P(-5.8,ty+3.4,3,2.4,sk); P(-5.2,ty+4,1.8,1.2,skL);
    P(-4.4,ty+9.8,3,2.2,stain); P(-3.4,ty+11.6,1.4,1,stain);
  }
  P(-7.3,ty+12.2,2,1.2,sh); P(-2.4,ty+12.6,2.2,0.9,sh); P(3.4,ty+12.2,2,1.2,sh);
  if(!(e.dm&&e.dm.head)){
  /* --- cabeza: misma cara, girando en 8 direcciones --- */
  const hy=-38.6+bob,hd=zHead(e);
  zHeadBegin(c,cx,gy+(hy+5.5)*s*0.75,hd,2.6);
  P(-7.6,hy+5.4,1.8,3.4,O); P(-7.3,hy+5.8,1.3,2.6,skD);
  P(5.8,hy+5.4,1.8,3.4,O);  P(6.1,hy+5.8,1.3,2.6,skD);
  P(-5.2,hy,10.4,1.6,O); P(-6.4,hy+1.2,12.8,7.6,O); P(-5.6,hy+8.4,11.2,2.2,O); P(-3.8,hy+10.2,7.6,1.6,O);
  P(-4.6,hy+0.6,9.2,1.2,sk); P(-5.8,hy+1.6,11.6,7,sk); P(-5,hy+8.2,10,2,sk); P(-3.2,hy+9.8,6.4,1.4,sk);
  P(-5.8,hy+1.6,3.6,7,skL); P(-4.6,hy+0.6,3,1.2,skL); P(3.4,hy+1.6,2.4,7,skD); P(2.6,hy+8.2,2.4,2,skD);
  /* --- cabello: único cambio en la cabeza --- */
  if(V.cabello==='punta'){
    P(-5.8,hy+0.2,11.6,2.1,hair); P(-5.8,hy+0.2,5,0.8,hairL);
    P(-6.2,hy+1.4,1.6,3,hair); P(4.6,hy+1.4,1.6,2.6,hair);
    P(-5,hy-2.2,1.3,2.6,hair); P(-2.6,hy-3,1.3,3.4,hair); P(-0.2,hy-2.5,1.3,2.9,hair);
    P(2.2,hy-3.1,1.3,3.5,hair); P(4.4,hy-2.1,1.2,2.5,hairL);
  }else if(V.cabello==='rubio'){
    P(-5.8,hy+0.2,11.6,1.5,hair); P(-5.8,hy+0.2,6,0.7,hairL);
    P(-6.2,hy+1.4,1.5,3,hair); P(4.7,hy+1.4,1.5,2.5,hair);
    P(-4.2,hy-1,1,1.3,hairL); P(-0.8,hy-1.4,1,1.7,hair); P(2.6,hy-1,1,1.3,hairL);
    P(-2.8,hy+1.5,2,0.9,skL); P(1.8,hy+1.6,2.2,0.8,sk);
  }else if(V.cabello==='gorra'){
    /* gorra hacia atrás: copa, correa al frente y visera detrás */
    P(-6.2,hy+1.6,1.5,2.8,hair); P(4.7,hy+1.6,1.5,2.4,hair);
    P(-5.9,hy-0.4,11.8,2.6,V.gorra); P(-5.9,hy-0.4,5.4,1,V.gorraL); P(3.8,hy-0.4,2.1,2.6,V.gorraD);
    P(-1,hy-1.1,2,0.9,V.gorraD);                                   /* botón */
    P(-5.9,hy+1.9,11.8,1,V.gorraD);                                /* correa frontal */
    P(-1.4,hy+2,2.8,0.8,'#d8d8d8');                                /* hebilla */
    P(-hd.fx*5.4-1.3,hy+0.9-hd.fy*2.4,2.6,1.1,V.gorraD); P(-hd.fx*5.4-1.3,hy+0.9-hd.fy*2.4,2.6,0.5,V.gorra); /* visera detrás, opuesta a la mirada */
  }else if(V.cabello==='largo'){
    P(-5.8,hy+0.2,11.6,1.9,hair); P(-5.8,hy+0.2,5,0.8,hairL);
    P(-6.6,hy+1.2,2.2,9.6,hair); P(4.4,hy+1.2,2.2,9.6,hair);       /* melena a los lados */
    P(-6.6,hy+1.2,0.9,9.6,hairL); P(5.7,hy+1.2,0.9,9.6,'#7c7c7e');
    P(-6.3,hy+10.4,1.6,1.4,hair); P(4.7,hy+10.4,1.6,1.4,hair);
    P(-3.4,hy+1.8,1.6,0.8,skL);
  }else if(V.cabello==='calva'){
    /* calva brillante con mechones laterales */
    P(-4.4,hy+0.4,4.4,1.1,skL); P(-3.6,hy+1.5,2.6,0.8,skL);
    P(-6.4,hy+2.2,1.9,4.6,hair); P(4.5,hy+2.2,1.9,4.6,hair);
    P(-6.4,hy+2.2,0.8,4.6,hairL); P(5.6,hy+2.2,0.8,4.6,hair);
    P(-6.1,hy+6.4,1.4,1.2,hair); P(4.7,hy+6.4,1.4,1.2,hair);
    P(-5.4,hy+1.6,1.2,1.4,hair); P(4.2,hy+1.6,1.2,1.4,hair);
  }else{ /* ralo café: la elegida, tal cual */
    P(-5.8,hy+0.2,11.6,1.7,hair); P(-5.8,hy+0.2,5,0.8,hairL);
    P(-6.2,hy+1.4,1.6,3.4,hair); P(4.6,hy+1.4,1.6,2.8,hair);
    P(-4.4,hy-1.1,1.1,1.4,hair); P(-1.2,hy-1.5,1,1.8,hair); P(2.2,hy-1.2,1.1,1.5,hair); P(4.8,hy-0.7,0.9,1.1,hairL);
    P(-3,hy+1.7,1.8,0.9,skL); P(1.6,hy+1.8,2,0.8,sk);
  }
  /* cejas, ojos, nariz, herida y boca: idénticos en las 6, pero
     desplazados hacia donde mira; de perfil solo se ve un ojo y
     de espaldas la nuca (pelo/gorra/calva) tapa la cara. */
  if(hd.back){
    const bc=V.cabello==='gorra'?V.gorra:(V.cabello==='calva'?sk:hair);
    const bcL=V.cabello==='gorra'?V.gorraL:(V.cabello==='calva'?skL:hairL);
    P(-5.8,hy+2.0,11.6,8.8,bc); P(-5.8,hy+2.0,3.6,8.8,bcL); P(3.4,hy+2.0,2.4,8.8,shade(bc,-.3));
    if(V.cabello!=='calva'&&V.cabello!=='gorra'){P(-3.4,hy+3,1.1,6.4,shade(bc,-.35));P(0.4,hy+3,1.1,6.4,shade(bc,-.35))}
    if(V.cabello==='calva'){P(-6.4,hy+2.2,1.9,4.6,hair);P(4.5,hy+2.2,1.9,4.6,hair)}
    if(Math.abs(hd.fx)>.4){const cx2=hd.fx>0?4.4:-6.0;P(cx2,hy+4.2,1.6,5.2,sk);P(cx2,hy+5.4,1.6,2.6,skD)} /* mejilla/oreja en diagonal */
  }else{
    const eo=hd.fx*1.7,mo=hd.fx*2.0;
    P(-4.7+eo,hy+3.5,3.4,0.8,hair); P(1.5+eo,hy+3.2,3.4,0.8,hair);
    for(const ex0 of[-4.6,1.6]){
      const far=(hd.fx>0&&ex0<0)||(hd.fx<0&&ex0>0);
      if(hd.side&&far)continue;                       /* de perfil: un ojo */
      const ex=ex0+eo,ew=(far&&Math.abs(hd.fx)>.45)?2.1:3.2; /* diagonal: ojo lejano estrecho */
      P(ex,hy+4.2,ew,2.9,'#39492c'); P(ex+0.3,hy+4.5,ew-0.6,2.1,'#f0e9c2');
      P(ex+0.7+hd.fx*0.5,hy+5,1.1,1.3,'#17130d'); P(ex+0.95+hd.fx*0.5,hy+5.1,0.45,0.45,'#ffffff');
      P(ex+0.2,hy+7,ew-0.4,0.9,'#7a6a7e');
    }
    P(-0.5+mo,hy+6.4,1.2,1.8,skD); P(-0.9+mo,hy+7.9,2,0.6,skDD);
    if(hd.fx>=-.45){P(3.9+eo,hy+6.8,1.7,0.7,stain); P(4.4+eo,hy+6.4,0.5,1.5,'#2c2118'); P(5.1+eo,hy+6.4,0.5,1.5,'#2c2118')}
    P(-5.2+eo,hy+6.6,1.6,1.8,skD);
    P(-2.4+mo,hy+8.7,4.8,2.7,'#33150f'); P(-2.4+mo,hy+8.7,4.8,0.6,'#5a2418');
    P(-2+mo,hy+8.8,1,1.1,'#efe8cc'); P(-0.7+mo,hy+8.8,1,0.8,'#e2d8b4'); P(0.7+mo,hy+8.8,1,1.2,'#efe8cc');
    P(-1.3+mo,hy+10.5,1,0.8,'#e2d8b4'); P(0.4+mo,hy+10.5,1,0.8,'#efe8cc');
    P(1.9+mo,hy+11.2,0.6,1.3,'#b8d86a');
  }
  zHeadEnd(c);
  }
}

function person(e,sx,sy,o){if(o.pl&&typeof window!=='undefined'&&window.__hidePlayer)return;if(o.pl&&typeof pilotChar!=='undefined'&&pilotChar>0){drawPilotChar(X,sx,sy,e,o);return}drawPersonFigure(X,sx,sy,1,e,o)}
/* El jugador muerto, acostado (tumbado de lado, sin moverse). */
function drawCorpse(sx,sy){const o=myChar;
 const skL=shade(o.skin,.25),skD=shade(o.skin,-.3),shL=shade(o.shirt,.25),shD=shade(o.shirt,-.35),paL=shade(o.pants,.25);
 R(sx-14,sy-2,28,5,'rgba(0,0,0,.35)');
 R(sx-14,sy-6,16,7,o.pants);R(sx-14,sy-6,16,2,paL);R(sx-12,sy-6,4,4,'#1a1a22');
 R(sx+2,sy-6,14,8,o.shirt);R(sx+2,sy-6,14,2,shL);R(sx+2,sy-1,14,1,shD);R(sx+6,sy-4,4,3,shD);
 R(sx+16,sy-7,8,8,o.skin);R(sx+16,sy-7,8,2,skL);R(sx+16,sy-7,8,3,o.hair);
 R(sx+20,sy-4,2,1,'#111');R(sx+17,sy-2,3,1,skD)}
/* Cadáver completo de un zombi muerto en el suelo (2026-12-11): cuerpo
   tumbado horizontal, con cabeza y miembros según lo mutilado; si murió
   ardiendo queda quemado (negro). Se dibuja en la capa del suelo. */
function drawZombieCorpse(cp,cx,cy){
 const x=Math.round(cp.x-cx),y=Math.round(cp.y-cy);
 if(x<-50||x>VW+50||y<-50||y>VH+50)return;
 const burned=cp.burned;
 const skin=burned?'#1c1c1c':(cp.t===4?'#b8d86a':cp.t===6?'#d86a2a':'#8fa87a');
 const shirt=burned?'#242424':(cp.t===1?'#a83a32':cp.t===3?'#3a3a42':cp.t===5?'#7a1a1a':'#4d5a55');
 const pants=burned?'#161616':'#3a3340';
 X.save();X.translate(x,y);X.rotate(cp.rot||0);
 X.fillStyle='rgba(0,0,0,.3)';X.beginPath();X.ellipse(0,3,17,4,0,0,6.3);X.fill();
 if(!cp.dm.leg){R(-13,-2,11,5,pants);R(-13,-2,11,1,shade(pants,.3))}
 if(!cp.dm.arm){R(-4,-7,5,13,shirt)}
 R(-2,-4,16,8,shirt);R(-2,-4,16,2,shade(shirt,.3));
 if(!cp.dm.head){X.fillStyle=skin;X.beginPath();X.arc(17,-1,5,0,6.3);X.fill();X.fillStyle='#111';X.fillRect(20,-3,2,2)}
 if(cp.dm.head){X.fillStyle='#6e0c18';X.fillRect(13,-3,4,5)}
 X.restore();
}
/* Una extremidad desmembrada (vuela girando y queda en el suelo). */
function drawLimb(L,cx,cy){const x=L.x-cx,y=L.y-cy;X.save();X.translate(x,y);X.rotate(L.rot);
 if(L.kind==='head'){X.fillStyle=shade(L.skin,-.4);X.fillRect(-6,-6,12,12);X.fillStyle=L.skin;X.fillRect(-5,-5,10,10);X.fillStyle=shade(L.skin,.25);X.fillRect(-5,-5,4,10);X.fillStyle='#111';X.fillRect(-3,-1,3,3);X.fillRect(2,-1,3,3);X.fillStyle='#3a0a0a';X.fillRect(-2,3,4,1)}
 else if(L.kind==='arm'){X.fillStyle=shade(L.col,-.4);X.fillRect(-3,-9,8,14);X.fillStyle=L.col;X.fillRect(-2,-9,6,13);X.fillStyle=shade(L.col,.25);X.fillRect(-2,-9,2,13);X.fillStyle=L.skin;X.fillRect(-3,5,8,7);X.fillStyle=shade(L.skin,.25);X.fillRect(-3,5,3,7);X.fillStyle=shade(L.skin,-.3);X.fillRect(-3,10,8,2)}
 else{X.fillStyle=shade(L.col,-.4);X.fillRect(-4,-10,9,17);X.fillStyle=L.col;X.fillRect(-3,-10,7,16);X.fillStyle=shade(L.col,.25);X.fillRect(-3,-10,2,16);X.fillStyle='#1a1a22';X.fillRect(-4,7,9,4);X.fillStyle='#3a3542';X.fillRect(-4,7,9,1)}
 X.restore()}
/* CORREDOR e HINCHADO — 3 variantes cada uno (2026-12-10, orden de Stiven).
   Hojas de referencia: hoja_zombi_corredor_3_alternativas.png y
   hoja_zombi_hinchado_3_alternativas.png. Dibujo por código cenital, misma
   figura/medidas/pose/animación de cada tipo; solo cambian ropa, cabello y
   detalle. La variante (1..3) se asigna al aparecer y se conserva. */
const ZOMBI_CORREDOR_VARIANTES=[
 {nombre:'Atlético rojo, vendas en brazos',camisa:'#a83a32',camisaL:'#cc5a4a',camisaD:'#7c2822',pantalon:'#4a3421',pelo:'#3a2a1c'},
 {nombre:'Camiseta negra franja roja, cresta',camisa:'#23232c',camisaL:'#3c3c48',camisaD:'#14141a',pantalon:'#3d2c1e',pelo:'#141418'},
 {nombre:'Chaqueta deportiva azul, gorra atrás',camisa:'#2a4a7a',camisaL:'#4a6ea6',camisaD:'#1c3458',pantalon:'#4a3421',pelo:'#3a2a1c',centro:'#a83a32',gorra:'#2a4a7a'}
];
/* Caminata de zombis (2026-12-13, captura de Stiven: los tanques
   patinaban estáticos). e.ph ya avanza en proporción a la velocidad
   real (update.js: ph += dt*sp*.14), así que la cadencia sale sola:
   tanque lento y pesado, corredor rápido. Cada tipo usa su amplitud
   según tamaño/peso: elevación alterna de piernas con zancada en la
   dirección de avance, balanceo lateral del tronco (waddle en los
   gordos), rebote vertical y brazos en contrafase con la pierna del
   mismo lado. Sin tocar lógica, velocidad ni estadísticas. */
function zWalk(e,amp){
 const sw=Math.sin(e.ph||0);
 const a=(e.faceA!==undefined&&isFinite(e.faceA))?e.faceA:[ -Math.PI/2,0,Math.PI/2,Math.PI][e.dir||2];
 return{sw:sw,
  liftL:Math.max(0,sw)*amp.lift,liftR:Math.max(0,-sw)*amp.lift,
  strideL:sw*amp.stride,strideR:-sw*amp.stride,
  fx:Math.cos(a),fy:Math.sin(a),
  sway:sw*amp.sway,bob:-Math.abs(sw)*amp.bob,
  armL:-sw*amp.arm,armR:sw*amp.arm};
}
function runner(e,sx,sy){const d=e.dir,hit=e.f>0,ln=d===1?2:d===3?-2:0;
 const wk=zWalk(e,{lift:4.6,stride:3.6,sway:.7,bob:2,arm:2});
 const v=Math.min(3,Math.max(1,e.variante||(e.variante=1+Math.floor(Math.random()*3))));
 const V=ZOMBI_CORREDOR_VARIANTES[v-1],O='#232d1a';
 const sk=hit?'#e8a08a':'#c9b79a',skL=shade(sk,.2),skD=shade(sk,-.3);
 const sh=hit?'#ff7a7a':V.camisa,shL=V.camisaL,shD=V.camisaD,pa=V.pantalon,paL=shade(pa,.25),paD=shade(pa,-.3);
 R(sx-7,sy-2,14,3,'rgba(0,0,0,.30)');R(sx-9,sy-3,18,4,'rgba(0,0,0,.12)');
 /* piernas flacas con pantalón y zapato, misma geometría */
 const legR=(x,lift,stride)=>{const ox=wk.fx*stride,oy=wk.fy*stride*.55-lift;
  R(x-1+ox,sy-9+oy,5,9-oy,O);R(x+ox,sy-9+oy,3,7-oy,pa);R(x+ox,sy-9+oy,1,7-oy,paL);R(x+2+ox,sy-9+oy,1,7-oy,paD);
  R(x-1+ox,sy-2+oy,5,2,'#241a10');R(x+ox,sy-2+oy,3,1,'#4a3421')};
 if(e.dm&&e.dm.leg){R(sx-4,sy-9,3,3,paD);R(sx-4,sy-7,3,1,skD);legR(sx+1,wk.liftR,wk.strideR)}else{legR(sx-4,wk.liftL,wk.strideL);legR(sx+1,wk.liftR,wk.strideR)} /* zancada continua de corredor */
 X.save();X.translate(Math.round(wk.sway),Math.round(wk.bob)); /* rebote del tronco al correr */
 /* torso flaco */
 R(sx-5+ln,sy-19,10,11,O);R(sx-4+ln,sy-18,8,10,sh);R(sx-4+ln,sy-18,2,10,shL);R(sx+2+ln,sy-18,2,10,shD);
 R(sx-4+ln,sy-18,8,1,shL);R(sx-4+ln,sy-10,8,2,shD);
 if(v===1){ /* camisa roja rota: agujeros que dejan ver piel */
  R(sx-3+ln,sy-15,2,2,sk);R(sx+1+ln,sy-13,2,2,sk);R(sx-1+ln,sy-11,1,1,skD);R(sx-2+ln,sy-19,4,1,skD);
 }else if(v===2){ /* franja roja diagonal escalonada */
  R(sx-4+ln,sy-13,3,2,'#c02828');R(sx-1+ln,sy-14,3,2,'#c02828');R(sx+2+ln,sy-15,2,2,'#c02828');
  R(sx-3+ln,sy-11,2,1,sk);R(sx+1+ln,sy-12,1,1,skD);
 }else{ /* chaqueta abierta: centro rojo, solapas azules */
  R(sx-2+ln,sy-18,4,9,hit?'#ff7a7a':V.centro);R(sx-2+ln,sy-18,1,9,'#cc5a4a');R(sx+1+ln,sy-18,1,9,'#7c2822');
  R(sx-4+ln,sy-18,2,10,sh);R(sx+2+ln,sy-18,2,10,shD);R(sx-3+ln,sy-17,1,4,shD);R(sx+2+ln,sy-17,1,4,shL);
 }
 if(!e.dm||!e.dm.head){const hd=zHead(e);zHeadBegin(X,sx+ln*2,sy-22,hd,1.8);
  R(sx-4+ln*2,sy-26,9,8,O);R(sx-3+ln*2,sy-25,7,7,sk);R(sx-3+ln*2,sy-25,2,7,skL);R(sx+2+ln*2,sy-25,2,7,skD);
  if(v===1){ /* pelo ralo: mechones sueltos */
   R(sx-3+ln*2,sy-26,7,1,V.pelo);R(sx-2+ln*2,sy-27,1,1,V.pelo);R(sx+ln*2,sy-27,1,1,V.pelo);R(sx+2+ln*2,sy-27,1,1,V.pelo);
   if(hd.back)R(sx-3+ln*2,sy-25,7,6,V.pelo);
  }else if(v===2){ /* cresta oscura en punta */
   R(sx-1+ln*2,sy-29,3,4,V.pelo);R(sx+ln*2,sy-31,1,3,V.pelo);R(sx-2+ln*2,sy-28,1,2,V.pelo);R(sx+2+ln*2,sy-28,1,2,V.pelo);
   R(sx-3+ln*2,sy-26,7,1,V.pelo);if(hd.back)R(sx-3+ln*2,sy-25,7,6,V.pelo);
  }else{ /* gorra azul hacia atrás: copa, correa al frente, visera detrás */
   R(sx-4+ln*2,sy-27,9,3,V.gorra);R(sx-4+ln*2,sy-27,4,1,'#4a6ea6');R(sx+3+ln*2,sy-27,2,3,shade(V.gorra,-.3));
   R(sx-1+ln*2,sy-28,2,1,shade(V.gorra,-.3));
   if(hd.front)R(sx-2+ln*2+hd.fx*1.5,sy-24,4,1,'#d8d8d8'); /* hebilla de la correa */
   if(hd.back)R(sx-3+ln*2,sy-25,7,6,shade(V.gorra,-.2));
   R(sx-hd.fx*5.5-1+ln*2,sy-26-hd.fy*2,3,1,shade(V.gorra,-.3)); /* visera detrás, opuesta a la mirada */
  }
  if(hd.back){if(Math.abs(hd.fx)>.4)R(sx+(hd.fx>0?3:-4)+ln*2,sy-23,1,4,sk)} /* mejilla en diagonal de espaldas */
  else if(hd.front){ /* ojos rojos grandes con cuenca oscura y boca, hacia la mirada */
   const eo=hd.fx*1.6;
   R(sx-3+ln*2+eo,sy-23,3,3,'#3a0a0a');R(sx+1+ln*2+eo,sy-23,3,3,'#3a0a0a');
   R(sx-2+ln*2+eo,sy-22,2,2,'#ff2a2a');R(sx+2+ln*2+eo,sy-22,2,2,'#ff2a2a');
   R(sx-1+ln*2+hd.fx*2,sy-19,3,1,'#5a0a0a');
  }else{const ex=sx+(hd.fx>0?2:-4)+ln*2;R(ex,sy-23,3,3,'#3a0a0a');R(ex+(hd.fx>0?1:0),sy-22,2,2,'#ff2a2a');R(sx+(hd.fx>0?2:-3)+ln*2,sy-19,2,1,'#5a0a0a')}
  zHeadEnd(X);
 }
 /* Brazos de CORRER (2026-12-12, aspectos nuevos): codos flexionados
    hacia fuera y puños a la altura del pecho, bombeando alternos en
    contrafase con las piernas; nunca caídos como el zombi normal.
    Solo el ataque estira el brazo hacia donde mira. Vendas en la 1. */
 const _ph=e.atkAnim>0?1-e.atkAnim/.8:0,_st=e.atkAnim>0?Math.sin(_ph*Math.PI)*5:0;
 const ax=(d===1?3:d===3?-3:0)+(d===1?_st:d===3?-_st:0),ay=(d===0?-2:0)+(d===2?_st:d===0?-_st:0);
 const armR=(x,side)=>{const pump=Math.round(wk.sw*side*2.4);
  /* manga en el hombro */
  R(x-1+ax,sy-18+ay,5,5,O);R(x+ax,sy-17+ay,3,3,sh);R(x+ax,sy-17+ay,1,3,shL);R(x+ax,sy-14+ay,3,1,shD);
  /* brazo superior en diagonal escalonada hasta el codo, hacia fuera */
  const ex=x+side+ax,ey=sy-12+ay+pump;
  R(x-1+ax,sy-14+ay,5,3,O);R(x+ax,sy-14+ay,3,2,sk);R(x+ax,sy-14+ay,1,2,skL);
  R(ex-1,ey-2,5,4,O);R(ex,ey-2,3,3,sk);R(ex,ey-2,1,3,skL);R(ex+2,ey-2,1,3,skD);
  /* antebrazo flexionado hacia dentro y arriba, puño junto al pecho */
  const fx=side<0?ex+2:ex-3,fy=ey-4;
  R(fx-1,fy-1,6,4,O);
  if(v===1){R(fx,fy,4,2,'#e8e2d2');R(fx,fy,4,1,'#f6f0e0');R(fx+1,fy,1,2,'#b8b0a0');R(fx+3,fy,1,2,'#b8b0a0')}
  else{R(fx,fy,4,2,sk);R(fx,fy,4,1,skL);R(fx+(side<0?3:0),fy,1,2,skD)}
  const hx=side<0?fx+3:fx-1;
  R(hx-1,fy-2,4,4,O);R(hx,fy-2,2,3,sk);R(hx,fy-2,2,1,skL);R(hx,fy,1,1,skD);R(hx+1,fy,1,1,skD)};
 armR(sx-7,-1);if(!e.dm||!e.dm.arm)armR(sx+4,1);else{R(sx+3+ax,sy-18+ay,5,4,O);R(sx+4+ax,sy-17+ay,3,2,skD)}
 X.restore();
}
const ZOMBI_HINCHADO_VARIANTES=[
 {nombre:'Panza oliva, camisa rota',camisa:'#8a8a34',camisaL:'#a8a84c',camisaD:'#5e5e22',pantalon:'#6e5136',pelo:'#4a3826'},
 {nombre:'Delantal de carnicero',camisa:'#3a3230',camisaL:'#544a46',camisaD:'#241e1c',pantalon:'#2f3e56',pelo:'#9a9a9c',delantal:'#e6dcc4'},
 {nombre:'Camiseta a rayas estirada',camisa:'#a83a32',camisaL:'#c45a4a',camisaD:'#7c2822',pantalon:'#4a3a6e',pelo:'#5a4a3a'}
];
function bloater(e,sx,sy){const hit=e.f>0,near=Math.hypot(P.x-e.x,P.y-e.y)<48,bl=near&&Math.floor(e.ph*3)%2,r=9+Math.round(Math.sin(e.ph*1.3));
 const v=Math.min(3,Math.max(1,e.variante||(e.variante=1+Math.floor(Math.random()*3))));
 const V=ZOMBI_HINCHADO_VARIANTES[v-1],O='#232d1a';
 const sk=hit?'#e8a08a':'#7f9a6a',skL=shade(sk,.25),skD=shade(sk,-.3);
 /* panza: piel verde; el parpadeo naranja de cercanía y el golpe mandan */
 const bel=hit?'#fff0c0':bl?'#e8742c':'#9cbc64',belL=shade(bel,.25),belD=shade(bel,-.3);
 R(sx-12,sy-3,24,5,'rgba(0,0,0,.30)');R(sx-14,sy-4,28,6,'rgba(0,0,0,.12)');
 const wk=zWalk(e,{lift:3.2,stride:2.4,sway:2.2,bob:1.4,arm:2});
 const legB=(x,lift,stride)=>{const ox=wk.fx*stride,oy=wk.fy*stride*.55-lift;
  R(x-1+ox,sy-7+oy,6,7-oy,O);R(x+ox,sy-7+oy,4,5-oy,V.pantalon);R(x+ox,sy-7+oy,1,5-oy,shade(V.pantalon,.25));
  R(x-1+ox,sy-2+oy,6,2,'#241a10');R(x+ox,sy-2+oy,4,1,'#4a3421')};
 if(e.dm&&e.dm.leg){R(sx-6,sy-7,4,3,shade(V.pantalon,-.3));R(sx-6,sy-5,4,1,skD);legB(sx+2,wk.liftR,wk.strideR)}else{legB(sx-6,wk.liftL,wk.strideL);legB(sx+2,wk.liftR,wk.strideR)}
 X.save();X.translate(Math.round(wk.sway),Math.round(wk.bob)); /* balanceo de gordo: la panza se mece */
 /* brazos gordos con manga, detrás de la panza */
 const _ph=e.atkAnim>0?1-e.atkAnim/.8:0,_st=e.atkAnim>0?Math.sin(_ph*Math.PI)*5:0;
 const _fx=e.dir===1?_st:e.dir===3?-_st:0,_fy=e.dir===2?_st:e.dir===0?-_st:0;
 /* brazos gordos pero cortos, mano a la altura de la cadera como el
    zombi normal (2026-12-10; antes llegaban casi al suelo). Variante 1
    (panza verde): brazos 2 px más arriba, cerquita de la cabeza, porque
    se veían muy abajo (orden de Stiven 2026-12-10 12:32). */
 const _ay=v===1?-2:0;
 const armB=(x,swing)=>{const _fy2=_fy+(swing||0);R(x-1+_fx,sy-18+_fy2+_ay,6,9,O);R(x+_fx,sy-17+_fy2+_ay,4,3,V.camisa);R(x+_fx,sy-17+_fy2+_ay,1,3,V.camisaL);R(x+_fx,sy-14+_fy2+_ay,4,1,V.camisaD);
  R(x+_fx,sy-13+_fy2+_ay,4,4,sk);R(x+_fx,sy-13+_fy2+_ay,1,4,skL);R(x+_fx+3,sy-13+_fy2+_ay,1,4,skD);
  R(x-1+_fx,sy-9+_fy2+_ay,6,2,O);R(x+_fx,sy-9+_fy2+_ay,4,1,sk);R(x+_fx,sy-9+_fy2+_ay,4,1,skL);
  R(x+_fx,sy-8+_fy2+_ay,1,1,sk);R(x+3+_fx,sy-8+_fy2+_ay,1,1,sk)};
 armB(sx-r-3,wk.armL);
 /* panza redonda enorme */
 disc(X,sx,sy-15,r,O);disc(X,sx,sy-15,r-1,belD);disc(X,sx,sy-16,r-1,bel);
 disc(X,sx-3,sy-19,Math.max(2,r-6),belL);
 if(!bl&&!hit){
  if(v===1){ /* camisa oliva rota que no cierra: media luna arriba, panza fuera */
   disc(X,sx,sy-21,r-2,V.camisa);disc(X,sx-3,sy-23,Math.max(2,r-6),V.camisaL);
   disc(X,sx,sy-13,r-2,bel);disc(X,sx-3,sy-16,Math.max(2,r-6),belL);
   R(sx-6,sy-17,2,2,V.camisa);R(sx-1,sy-16,2,2,V.camisa);R(sx+4,sy-17,2,2,V.camisaD); /* jirones */
   R(sx+3,sy-12,3,3,'#c46a2a');R(sx-6,sy-10,2,2,'#c46a2a');R(sx+1,sy-8,2,1,'#6e2f22'); /* manchas naranjas */
   R(sx-2,sy-11,1,1,'#6e2f22');R(sx+5,sy-15,1,1,'#6e2f22');
  }else if(v===2){ /* delantal de carnicero claro manchado sobre la panza */
   disc(X,sx,sy-20,r-1,V.camisa); /* camisa oscura detrás */
   disc(X,sx,sy-14,r-2,V.delantal);disc(X,sx-3,sy-17,Math.max(2,r-6),'#f4ecd4');
   R(sx-2,sy-24,4,3,'#f4ecd4');R(sx-1,sy-22,2,2,V.delantal); /* cuello del delantal */
   R(sx+2,sy-13,3,2,'#6e2f22');R(sx-5,sy-10,2,2,'#8a7a5a');R(sx,sy-9,2,1,'#6e2f22');R(sx-3,sy-15,1,1,'#8a7a5a');
   R(sx-r+1,sy-17,2,1,V.delantal);R(sx+r-3,sy-17,2,1,V.delantal); /* tirantes laterales */
  }else{ /* camiseta a rayas horizontales estirada, panza baja fuera */
   for(let row=0;row<5;row++){const yy=sy-24+row*2,dy=yy-(sy-16),hw=Math.floor(Math.sqrt(Math.max(0,(r-1)*(r-1)-dy*dy)));
    if(hw>1)R(sx-hw,yy,hw*2,2,row%2?V.camisaD:V.camisa)}
   disc(X,sx,sy-10,r-4,bel);disc(X,sx-2,sy-12,Math.max(2,r-7),belL); /* panza que se sale */
   R(sx-1,sy-21,2,2,'#e6dcc4');R(sx-1,sy-18,2,2,'#e6dcc4');R(sx-1,sy-15,2,2,'#e6dcc4'); /* botones */
   R(sx,sy-20,1,1,O);R(sx,sy-17,1,1,O);R(sx,sy-14,1,1,O);
  }
 }else{ /* parpadeo/golpe: manchas de aviso como antes */
  R(sx+3,sy-14,3,3,'#e8742c');R(sx-6,sy-11,2,2,'#e8742c');R(sx+1,sy-19,2,2,'#5a1a0a');
 }
 R(sx-1,sy-8,2,1,belD); /* ombligo */
 if(!e.dm||!e.dm.arm)armB(sx+r,wk.armR);else{R(sx+r-1+_fx,sy-18+_fy+_ay,6,4,O);R(sx+r+_fx,sy-17+_fy+_ay,4,2,skD)}
 if(!e.dm||!e.dm.head){const hd=zHead(e);zHeadBegin(X,sx,sy-27,hd,1.8);
  R(sx-4,sy-31,9,8,O);R(sx-3,sy-30,7,6,sk);R(sx-3,sy-30,2,6,skL);R(sx+2,sy-30,2,6,skD);
  if(v===1){R(sx-3,sy-31,7,2,V.pelo);R(sx-4,sy-30,1,3,V.pelo);R(sx+4,sy-30,1,3,V.pelo);R(sx-2,sy-32,1,1,V.pelo);R(sx+1,sy-32,1,1,V.pelo)}
  else if(v===2){R(sx-3,sy-31,7,2,V.pelo);R(sx-4,sy-30,1,4,V.pelo);R(sx+4,sy-30,1,4,V.pelo);R(sx-3,sy-31,3,1,'#c4c4c6')}
  else{R(sx-4,sy-30,2,4,V.pelo);R(sx+3,sy-30,2,4,V.pelo);R(sx-3,sy-31,7,1,skL)} /* calva con laterales */
  if(hd.back){ /* nuca: pelo (o calva con laterales en la 3) */
   if(v===3){R(sx-4,sy-30,2,4,V.pelo);R(sx+3,sy-30,2,4,V.pelo)}
   else{R(sx-3,sy-29,7,5,V.pelo);R(sx-3,sy-29,2,5,shade(V.pelo,.3))}
   if(Math.abs(hd.fx)>.4)R(sx+(hd.fx>0?3:-4),sy-28,1,3,sk);
  }else if(hd.front){
   const eo=hd.fx*1.4;
   R(sx-2+eo,sy-28,2,2,'#f0e9c2');R(sx+1+eo,sy-28,2,2,'#f0e9c2');
   R(sx-2+eo,sy-28,1,1,'#111');R(sx+2+eo,sy-28,1,1,'#111');
   R(sx-2+eo,sy-26,2,1,'#7a6a7e');R(sx+1+eo,sy-26,2,1,'#7a6a7e');
   R(sx-2+hd.fx*1.8,sy-25,5,2,'#33150f');R(sx-2+hd.fx*1.8,sy-25,1,1,'#efe8cc');R(sx+hd.fx*1.8,sy-25,1,1,'#efe8cc');R(sx+2+hd.fx*1.8,sy-25,1,1,'#efe8cc');
  }else{const ex=sx+(hd.fx>0?1:-3);R(ex,sy-28,2,2,'#f0e9c2');R(ex+(hd.fx>0?1:0),sy-28,1,1,'#111');R(ex,sy-26,2,1,'#7a6a7e');R(sx+(hd.fx>0?1:-3),sy-25,3,1,'#33150f')}
  zHeadEnd(X);
 }
 X.restore();
}
/* TANQUE, ESCUPIDOR y EXPLOSIVO — 3 variantes cada uno (2026-12-10,
   orden de Stiven). Hojas: hoja_zombi_tanque_3_alternativas.png,
   hoja_zombi_escupidor_3_alternativas.png y
   hoja_zombi_explosivo_3_alternativas.png. Dibujo por código cenital,
   misma figura/medidas/pose/animación de cada tipo; solo cambian ropa
   y detalle. Brazos y manos con la proporción del zombi normal nuevo:
   terminan a la altura de la cadera/muslo mirando hacia abajo, nada de
   brazos hasta el suelo ni aspecto en cuclillas. */
const ZOMBI_TANQUE_VARIANTES=[
 {nombre:'Placa de acero clara, remaches, hombreras',cuerpo:'#3a5a7a',cuerpoL:'#5a7ea6',cuerpoD:'#26405c',placa:'#c8d2dc',placaL:'#eef4fa',placaD:'#8a9aaa',pelo:'#3a3a42'},
 {nombre:'Chaleco militar blindado, casco oscuro',cuerpo:'#2c3440',cuerpoL:'#48525e',cuerpoD:'#1a2028',placa:'#5a708c',placaL:'#7e96b2',placaD:'#3c4c60',pelo:'#23232c'},
 {nombre:'Placa oxidada, correas de cuero cruzadas',cuerpo:'#3a5a7a',cuerpoL:'#5a7ea6',cuerpoD:'#26405c',placa:'#b06a2e',placaL:'#d08c48',placaD:'#7c4a1e',pelo:'#5a5a62'}
];
function tank(e,sx,sy){const hit=e.f>0,d=e.dir,O='#1c2836';
 const v=Math.min(3,Math.max(1,e.variante||(e.variante=1+Math.floor(Math.random()*3))));
 const V=ZOMBI_TANQUE_VARIANTES[v-1];
 const bl=hit?'#ff7a7a':V.cuerpo,blL=V.cuerpoL,blD=V.cuerpoD;
 const sk=hit?'#e8a08a':'#8fa87a',skL=shade(sk,.25),skD=shade(sk,-.3);
 R(sx-13,sy-3,26,5,'rgba(0,0,0,.30)');R(sx-15,sy-4,30,6,'rgba(0,0,0,.12)');
 /* piernas gruesas caminando (2026-12-13): elevación alterna pesada
    con zancada en la dirección de avance; cadencia lenta porque e.ph
    avanza con su velocidad baja. Antes no usaba e.ph: patinaba. */
 const wk=zWalk(e,{lift:4.2,stride:3,sway:2,bob:1.7,arm:2.6});
 const legT=(x,lift,stride)=>{const ox=wk.fx*stride,oy=wk.fy*stride*.55-lift;
  R(x-1+ox,sy-10+oy,7,10-oy,O);R(x+ox,sy-10+oy,5,8-oy,'#1a2a3a');R(x+ox,sy-10+oy,2,8-oy,shade('#1a2a3a',.3));R(x+4+ox,sy-10+oy,1,8-oy,shade('#1a2a3a',-.3));
  if(v===3){R(x+ox,sy-6+oy,5,2,'#6e4a2c');R(x+ox,sy-4+oy,5,1,'#4e341e')} /* correas en la pierna */
  R(x-1+ox,sy-2+oy,7,2,'#171008');R(x+ox,sy-2+oy,5,1,'#4a3421')};
 if(e.dm&&e.dm.leg){R(sx-9,sy-10,5,4,'#1a2a3a');R(sx-9,sy-7,5,1,skD);legT(sx+4,wk.liftR,wk.strideR)}else{legT(sx-9,wk.liftL,wk.strideL);legT(sx+4,wk.liftR,wk.strideR)}
 X.save();X.translate(Math.round(wk.sway),Math.round(wk.bob)); /* tronco pesado: balanceo y rebote */
 /* brazos muy gruesos detrás del torso, mano a la altura de la cadera */
 const _ph=e.atkAnim>0?1-e.atkAnim/.8:0,_st=e.atkAnim>0?Math.sin(_ph*Math.PI)*6:0;
 const _fx=d===1?_st:d===3?-_st:0,_fy=d===2?_st:d===0?-_st:0;
 const armT=(x,swing)=>{const _fy2=_fy+(swing||0);R(x-1+_fx,sy-25+_fy2,7,13,O);
  if(v===3){ /* brazo desnudo con correas de cuero */
   R(x+_fx,sy-24+_fy2,5,9,sk);R(x+_fx,sy-24+_fy2,2,9,skL);R(x+4+_fx,sy-24+_fy2,1,9,skD);
   R(x+_fx,sy-21+_fy2,5,2,'#6e4a2c');R(x+_fx,sy-17+_fy2,5,2,'#6e4a2c');R(x+_fx,sy-21+_fy2,5,1,'#8a6238');R(x+_fx,sy-17+_fy2,5,1,'#8a6238');
  }else{ /* hombrera azul acero con remaches + antebrazo blindado */
   R(x-1+_fx,sy-25+_fy2,7,6,'#2a4a74');R(x-1+_fx,sy-25+_fy2,7,2,'#4a6ea6');R(x+5+_fx,sy-25+_fy2,1,6,'#1c3458');
   R(x+_fx,sy-24+_fy2,1,1,'#c8d2dc');R(x+4+_fx,sy-24+_fy2,1,1,'#c8d2dc');R(x+_fx,sy-21+_fy2,1,1,'#c8d2dc');R(x+4+_fx,sy-21+_fy2,1,1,'#c8d2dc');
   R(x+_fx,sy-19+_fy2,5,2,sk);R(x+_fx,sy-19+_fy2,2,2,skL);
   R(x+_fx,sy-17+_fy2,5,4,'#2a4a74');R(x+_fx,sy-17+_fy2,2,4,'#4a6ea6');R(x+4+_fx,sy-17+_fy2,1,4,'#1c3458');
   R(x+_fx,sy-16+_fy2,1,1,'#c8d2dc');R(x+4+_fx,sy-14+_fy2,1,1,'#c8d2dc');
  }
  /* mano grande con dedos cortos, como la del normal pero a su escala */
  R(x-1+_fx,sy-13+_fy2,7,3,O);R(x+_fx,sy-13+_fy2,5,2,sk);R(x+_fx,sy-13+_fy2,5,1,skL);
  R(x+_fx,sy-11+_fy2,1,1,sk);R(x+2+_fx,sy-11+_fy2,1,1,sk);R(x+4+_fx,sy-11+_fy2,1,1,sk)};
 armT(sx-14,wk.armL);
 /* torso enorme azul acero */
 R(sx-12,sy-27,24,17,O);R(sx-11,sy-26,22,16,bl);R(sx-11,sy-26,3,16,blL);R(sx+8,sy-26,3,16,blD);
 R(sx-11,sy-26,22,3,blD);R(sx-11,sy-12,22,2,blD);
 if(v===1){ /* placa clara de acero con remaches en el pecho */
  R(sx-6,sy-21,12,9,V.placaD);R(sx-5,sy-20,10,8,V.placa);R(sx-5,sy-20,10,2,V.placaL);R(sx-5,sy-20,2,8,V.placaL);
  for(const rx of[-4,4])for(const ry of[-19,-16,-13])R(sx+rx,sy+ry,1,1,'#3c4c5c');
  R(sx-2,sy-23,4,2,sk); /* cuello verde sobre la placa */
 }else if(v===2){ /* chaleco militar: placa azul grisácea y bolsillos laterales */
  R(sx-5,sy-21,10,9,V.placaD);R(sx-4,sy-20,8,8,V.placa);R(sx-4,sy-20,8,2,V.placaL);
  for(const rx of[-3,3])for(const ry of[-19,-16,-13])R(sx+rx,sy+ry,1,1,'#232c38');
  R(sx-10,sy-20,4,4,'#3c4652');R(sx+6,sy-20,4,4,'#3c4652');R(sx-10,sy-15,4,4,'#3c4652');R(sx+6,sy-15,4,4,'#3c4652');
  R(sx-10,sy-20,4,1,'#5a6672');R(sx+6,sy-20,4,1,'#5a6672');R(sx-10,sy-15,4,1,'#5a6672');R(sx+6,sy-15,4,1,'#5a6672');
  R(sx-2,sy-23,4,2,sk);
 }else{ /* placa oxidada con correas de cuero cruzadas en X */
  R(sx-6,sy-21,12,9,V.placaD);R(sx-5,sy-20,10,8,V.placa);R(sx-5,sy-20,10,2,V.placaL);
  R(sx+2,sy-18,3,2,'#7c4a1e');R(sx-4,sy-14,2,2,'#7c4a1e');R(sx+1,sy-13,2,1,'#5e3814'); /* óxido */
  for(let i=0;i<5;i++){R(sx-9+i*2,sy-24+i*2,4,2,'#6e4a2c');R(sx+5-i*2,sy-24+i*2,4,2,'#5e3c22')}
  for(let i=0;i<5;i++){R(sx-9+i*2,sy-24+i*2,4,1,'#8a6238')}
  R(sx-2,sy-23,4,2,sk);
 }
 if(!e.dm||!e.dm.arm)armT(sx+9,wk.armR);else{R(sx+8+_fx,sy-25+_fy,7,5,O);R(sx+9+_fx,sy-24+_fy,5,3,skD)}
 if(!e.dm||!e.dm.head){const hd=zHead(e);zHeadBegin(X,sx,sy-30,hd,2.4);
  R(sx-7,sy-35,14,10,O);R(sx-6,sy-34,12,9,sk);R(sx-6,sy-34,3,9,skL);R(sx+3,sy-34,3,9,skD);
  if(v===2){ /* casco oscuro militar, sin cuernos */
   R(sx-7,sy-36,14,5,V.pelo);R(sx-7,sy-36,14,2,shade(V.pelo,.35));R(sx+4,sy-36,3,5,shade(V.pelo,-.3));
   R(sx-7+hd.fx*1.6,sy-32+hd.fy*.8,14,1,shade(V.pelo,-.35));if(hd.back)R(sx-6,sy-34,12,8,V.pelo);
  }else if(v===3){ /* banda gris en la frente, pelo corto */
   R(sx-6,sy-35,12,2,V.pelo);R(sx-6,sy-35,12,1,shade(V.pelo,.3));R(sx-6,sy-33,12,1,'#3c3c44');
   if(hd.back)R(sx-6,sy-34,12,8,V.pelo);
  }else{ /* pelo oscuro ralo */
   R(sx-6,sy-35,12,2,V.pelo);R(sx-6,sy-35,5,1,shade(V.pelo,.3));
   R(sx-4,sy-36,2,1,V.pelo);R(sx+1,sy-36,2,1,V.pelo);R(sx+4,sy-36,1,1,V.pelo);
   if(hd.back)R(sx-6,sy-34,12,8,V.pelo);
  }
  if(hd.back){if(Math.abs(hd.fx)>.4)R(sx+(hd.fx>0?5:-6),sy-31,1,5,sk)}
  else if(hd.front){ /* ojos rojos en cuenca oscura, dientes, hacia la mirada */
   const eo=hd.fx*2;
   R(sx-5+eo,sy-31,4,3,'#3a0a0a');R(sx+1+eo,sy-31,4,3,'#3a0a0a');
   R(sx-4+eo,sy-30,2,2,'#ff2a2a');R(sx+2+eo,sy-30,2,2,'#ff2a2a');
   R(sx-3+hd.fx*2.4,sy-27,6,2,'#33150f');R(sx-3+hd.fx*2.4,sy-27,1,1,'#efe8cc');R(sx-1+hd.fx*2.4,sy-27,1,1,'#efe8cc');R(sx+1+hd.fx*2.4,sy-27,1,1,'#efe8cc');
  }else{const ex=hd.fx>0?sx+1:sx-5;R(ex,sy-31,4,3,'#3a0a0a');R(ex+(hd.fx>0?2:0),sy-30,2,2,'#ff2a2a');R(sx+(hd.fx>0?0:-4),sy-27,4,1,'#33150f')}
  zHeadEnd(X);
 }
 X.restore();
}
const ZOMBI_ESCUPIDOR_VARIANTES=[
 {nombre:'Mejillas hinchadas, baba ácida, camisa lima',camisa:'#b8c44a',camisaL:'#d4e06e',camisaD:'#8a9432',pantalon:'#3a5a3a',pelo:'#2a3a22'},
 {nombre:'Capucha verde, tanque de ácido con manguera',camisa:'#2e5a34',camisaL:'#427a48',camisaD:'#1e4024',pantalon:'#2e4a44',pelo:'#1e4024',capucha:'#2e5a34'},
 {nombre:'Camisa amarilla verdosa manchada de ácido',camisa:'#c2b84e',camisaL:'#ded27a',camisaD:'#948a34',pantalon:'#3a5a3a',pelo:'#2a3a22'}
];
function spitter(e,sx,sy){const hit=e.f>0,d=e.dir,O='#26331c';
 const v=Math.min(3,Math.max(1,e.variante||(e.variante=1+Math.floor(Math.random()*3))));
 const V=ZOMBI_ESCUPIDOR_VARIANTES[v-1];
 const sk=hit?'#e8a08a':'#b8d86a',skL=shade(sk,.25),skD=shade(sk,-.3);
 const sh=hit?'#ff7a7a':V.camisa,shL=V.camisaL,shD=V.camisaD,pa=V.pantalon,paL=shade(pa,.25),paD=shade(pa,-.3);
 const acid='#5ee82a',acidL='#a8ff6a',acidD='#34a812';
 R(sx-9,sy-2,18,3,'rgba(0,0,0,.30)');R(sx-11,sy-3,22,4,'rgba(0,0,0,.12)');
 /* piernas con pantalón roto y zapato, misma escala que tenía */
 const wk=zWalk(e,{lift:3.6,stride:2.6,sway:1.3,bob:1.2,arm:2});
 const legS=(x,lift,stride)=>{const ox=wk.fx*stride,oy=wk.fy*stride*.55-lift;
  R(x-1+ox,sy-13+oy,7,13-oy,O);R(x+ox,sy-13+oy,5,11-oy,pa);R(x+ox,sy-13+oy,1,11-oy,paL);R(x+4+ox,sy-13+oy,1,11-oy,paD);
  R(x+1+ox,sy-8+oy,3,3,sk);R(x+1+ox,sy-8+oy,3,1,skL);
  if(v===3){R(x+1+ox,sy-11+oy,2,2,acidD);R(x+2+ox,sy-6+oy,2,2,acid)} /* manchas de ácido */
  R(x-1+ox,sy-2+oy,7,2,'#241a10');R(x+ox,sy-2+oy,5,1,'#4a3421')};
 if(e.dm&&e.dm.leg){R(sx-6,sy-13,5,4,paD);R(sx-6,sy-10,5,1,skD);legS(sx+1,wk.liftR,wk.strideR)}else{legS(sx-6,wk.liftL,wk.strideL);legS(sx+1,wk.liftR,wk.strideR)}
 X.save();X.translate(Math.round(wk.sway),Math.round(wk.bob));
 /* brazos caídos con las medidas del zombi normal: manga, antebrazo
    corto y mano con dedos a la altura de la cadera */
 const _ph=e.atkAnim>0?1-e.atkAnim/.8:0,_st=e.atkAnim>0?Math.sin(_ph*Math.PI)*5:0;
 const _fx=d===1?_st:d===3?-_st:0,_fy=d===2?_st:d===0?-_st:0;
 const armS=(x,swing)=>{const _fy2=_fy+(swing||0);R(x-1+_fx,sy-25+_fy2,6,13,O);R(x+_fx,sy-24+_fy2,4,4,sh);R(x+_fx,sy-24+_fy2,1,4,shL);R(x+_fx,sy-20+_fy2,4,1,shD);
  if(v===3)R(x+1+_fx,sy-23+_fy2,2,2,acidD);
  R(x+_fx,sy-19+_fy2,4,6,sk);R(x+_fx,sy-19+_fy2,1,6,skL);R(x+3+_fx,sy-19+_fy2,1,6,skD);
  R(x-1+_fx,sy-13+_fy2,6,3,O);R(x+_fx,sy-13+_fy2,4,2,sk);R(x+_fx,sy-13+_fy2,4,1,skL);
  R(x+_fx,sy-11+_fy2,1,1,sk);R(x+2+_fx,sy-11+_fy2,1,1,sk);R(x+3+_fx,sy-11+_fy2,1,1,sk)};
 armS(sx-11,wk.armL);
 /* torso */
 R(sx-8,sy-27,16,15,O);R(sx-7,sy-26,14,14,sh);R(sx-7,sy-26,4,14,shL);R(sx+3,sy-26,4,14,shD);
 R(sx-7,sy-14,14,2,shD);
 if(v===1){ /* camisa lima rota con parche */
  R(sx-3,sy-26,6,3,sk);R(sx-2,sy-23,4,2,skD);
  R(sx+2,sy-19,4,4,'#a8895a');R(sx+2,sy-19,4,1,'#c4a56e');R(sx+3,sy-18,2,2,acidD);
  R(sx-6,sy-21,3,2,sk);R(sx-2,sy-16,3,2,'#6e2f22');
  for(let i=0;i<4;i++)R(sx-5+i,sy-18+i,1,1,'#d8c9a0');
 }else if(v===2){ /* tanque de ácido brillante al frente con manguera a la boca */
  R(sx-4,sy-23,8,10,'#3c5a52');R(sx-3,sy-22,6,8,'#5a7e74');R(sx-3,sy-22,6,2,'#7ea298');
  R(sx-2,sy-19,4,4,acid);R(sx-2,sy-19,4,1,acidL);R(sx-2,sy-16,4,1,acidD); /* nivel de ácido */
  R(sx-1,sy-24,2,2,'#26331c'); /* tapa del tanque */
  R(sx+3,sy-23,2,6,'#26331c');R(sx+4,sy-24,1,3,'#26331c'); /* manguera subiendo */
  R(sx-6,sy-17,2,2,shD);R(sx+5,sy-15,2,2,acidD);
 }else{ /* camisa manchada de ácido por todas partes */
  R(sx-3,sy-26,6,3,sk);R(sx-2,sy-23,4,2,skD);
  R(sx-6,sy-22,3,3,acidD);R(sx+3,sy-21,3,2,acid);R(sx-4,sy-18,2,2,acid);R(sx+1,sy-17,3,3,acidD);
  R(sx-6,sy-15,2,2,acid);R(sx+4,sy-14,2,1,acidL);R(sx-1,sy-20,2,1,acidL);
  R(sx+2,sy-19,4,4,'#a8895a');R(sx+3,sy-18,2,2,acid);
 }
 if(!e.dm||!e.dm.arm)armS(sx+7,wk.armR);else{R(sx+6+_fx,sy-25+_fy,6,5,O);R(sx+7+_fx,sy-24+_fy,4,3,skD)}
 if(!e.dm||!e.dm.head){const hd=zHead(e);zHeadBegin(X,sx,sy-32,hd,2.2);
  if(v===2){ /* capucha verde oscura: la abertura sigue la mirada */
   R(sx-8,sy-39,16,15,O);R(sx-7,sy-38,14,14,V.capucha);R(sx-7,sy-38,5,14,shade(V.capucha,.3));R(sx+4,sy-38,3,14,shade(V.capucha,-.3));
   if(!hd.back){const hx3=hd.fx*2,hy3=hd.fy*1;R(sx-5+hx3,sy-35+hy3,10,10,O);R(sx-4+hx3,sy-34+hy3,8,9,sk);R(sx-4+hx3,sy-34+hy3,2,9,skL);R(sx+2+hx3,sy-34+hy3,2,9,skD)}
  }else{
   R(sx-7,sy-38,14,12,O);R(sx-6,sy-37,12,11,sk);R(sx-6,sy-37,4,11,skL);R(sx+3,sy-37,3,11,skD);
   /* pelo oscuro revuelto */
   R(sx-6,sy-38,12,3,V.pelo);R(sx-6,sy-38,5,1,shade(V.pelo,.35));
   R(sx-5,sy-40,2,2,V.pelo);R(sx-1,sy-41,2,3,V.pelo);R(sx+3,sy-40,2,2,V.pelo);
   R(sx-7,sy-36,2,4,V.pelo);R(sx+5,sy-36,2,4,V.pelo);
   if(hd.back)R(sx-6,sy-37,12,10,V.pelo);
  }
  /* mejillas hinchadas de ácido (esencia del escupidor) */
  if(!hd.back){const co=hd.fx*2.2;
   if(!(hd.side&&hd.fx>0)){disc(X,sx-5+co,sy-29,3,skD);disc(X,sx-5+co,sy-29,2,skL);R(sx-6+co,sy-30,1,1,acidL)}
   if(!(hd.side&&hd.fx<0)){disc(X,sx+5+co,sy-29,3,skD);disc(X,sx+5+co,sy-29,2,skL);R(sx+5+co,sy-30,1,1,acidL)}}
  if(hd.back){if(Math.abs(hd.fx)>.4)R(sx+(hd.fx>0?5:-6),sy-33,1,6,sk)}
  else if(hd.front){ /* ojos grandes, boca abierta y baba ácida cayendo, hacia la mirada */
   const eo=hd.fx*2,mo=hd.fx*2.4;
   R(sx-4+eo,sy-34,3,3,'#39492c');R(sx+1+eo,sy-34,3,3,'#39492c');
   R(sx-4+eo,sy-33,2,2,'#f0e9c2');R(sx+1+eo,sy-33,2,2,'#f0e9c2');
   R(sx-3+eo,sy-33,1,1,'#17130d');R(sx+2+eo,sy-33,1,1,'#17130d');
   R(sx-3+mo,sy-30,6,3,'#2a3a12');R(sx-3+mo,sy-30,1,1,'#efe8cc');R(sx-1+mo,sy-30,1,1,'#efe8cc');R(sx+1+mo,sy-30,1,1,'#efe8cc');
   R(sx-2+mo,sy-27,2,4,acid);R(sx+1+mo,sy-27,1,6,acid);R(sx+1+mo,sy-22,1,1,acidL);R(sx-2+mo,sy-24,1,1,acidL);
   if(v===2)R(sx+2+mo,sy-27,2,2,acid); /* baba hacia la manguera */
  }else{const ex=hd.fx>0?sx+1:sx-4;R(ex,sy-34,3,3,'#39492c');R(ex,sy-33,2,2,'#f0e9c2');R(ex+(hd.fx>0?1:0),sy-33,1,1,'#17130d');
   R(sx+(hd.fx>0?-1:-3),sy-30,4,2,'#2a3a12');R(sx+(hd.fx>0?2:-3),sy-28,1,4,acid)}
  zHeadEnd(X);
 }
 X.restore();
}
const ZOMBI_EXPLOSIVO_VARIANTES=[
 {nombre:'Panza naranja, núcleo amarillo brillante, grietas'},
 {nombre:'Chaleco oscuro con cilindros rojos y amarillos'},
 {nombre:'Piel agrietada de lava, grietas amarillas'}
];
function explosive(e,sx,sy){const hit=e.f>0,d=e.dir,pulse=0.5+0.5*Math.sin(e.ph*6),O='#3a1c0c';
 const v=Math.min(3,Math.max(1,e.variante||(e.variante=1+Math.floor(Math.random()*3))));
 const bel=hit?'#fff0c0':'#e8742c',belL=shade(bel,.3),belD=shade(bel,-.3);
 const sk=hit?'#e8a08a':'#d86a2a',skL=shade(sk,.3),skD=shade(sk,-.3);
 R(sx-12,sy-3,24,5,'rgba(0,0,0,.30)');R(sx-14,sy-4,28,6,'rgba(0,0,0,.12)');
 /* piernas cortas naranjas caminando + balanceo de panza */
 const wk=zWalk(e,{lift:3.2,stride:2.4,sway:1.8,bob:1.3,arm:2});
 const legE=(x,lift,stride)=>{const ox=wk.fx*stride,oy=wk.fy*stride*.55-lift;
  R(x-1+ox,sy-8+oy,6,8-oy,O);R(x+ox,sy-8+oy,4,6-oy,v===1?'#6e4a2c':sk);R(x+ox,sy-8+oy,1,6-oy,v===1?'#8a6238':skL);
  if(v===3){R(x+1+ox,sy-7+oy,1,4,'#ffd166');R(x+2+ox,sy-5+oy,2,1,'#ffd166')} /* grietas de lava */
  R(x-1+ox,sy-2+oy,6,2,'#241a10');R(x+ox,sy-2+oy,4,1,'#4a3421')};
 if(e.dm&&e.dm.leg){R(sx-6,sy-8,4,3,skD);R(sx-6,sy-6,4,1,skD);legE(sx+2,wk.liftR,wk.strideR)}else{legE(sx-6,wk.liftL,wk.strideL);legE(sx+2,wk.liftR,wk.strideR)}
 X.save();X.translate(Math.round(wk.sway),Math.round(wk.bob));
 /* brazos naranjas con mano a la altura de la cadera, como el normal */
 const _ph=e.atkAnim>0?1-e.atkAnim/.8:0,_st=e.atkAnim>0?Math.sin(_ph*Math.PI)*5:0;
 const _fx=d===1?_st:d===3?-_st:0,_fy=d===2?_st:d===0?-_st:0;
 const armE=(x,swing)=>{const _fy2=_fy+(swing||0);R(x-1+_fx,sy-19+_fy2,6,10,O);R(x+_fx,sy-18+_fy2,4,7,sk);R(x+_fx,sy-18+_fy2,1,7,skL);R(x+3+_fx,sy-18+_fy2,1,7,skD);
  if(v===3){R(x+1+_fx,sy-17+_fy2,1,5,'#ffd166');R(x+2+_fx,sy-14+_fy2,2,1,'#ffd166')}
  if(v===1)R(x+1+_fx,sy-15+_fy2,2,1,'#3a0a0a'); /* grieta oscura */
  R(x-1+_fx,sy-11+_fy2,6,3,O);R(x+_fx,sy-11+_fy2,4,2,sk);R(x+_fx,sy-11+_fy2,4,1,skL);
  R(x+_fx,sy-9+_fy2,1,1,sk);R(x+2+_fx,sy-9+_fy2,1,1,sk);R(x+3+_fx,sy-9+_fy2,1,1,sk)};
 armE(sx-10,wk.armL);
 /* panza redonda enorme a punto de estallar */
 disc(X,sx,sy-15,10,O);disc(X,sx,sy-15,9,belD);disc(X,sx,sy-16,9,bel);
 disc(X,sx-3,sy-19,5,belL);
 if(!hit){
  if(v===1){ /* núcleo amarillo brillante en el centro + grietas oscuras */
   disc(X,sx,sy-15,4,pulse>0.6?'#ffd166':'#f59a2a');disc(X,sx,sy-15,2,'#fff3b0');
   R(sx-8,sy-18,3,1,'#3a0a0a');R(sx+5,sy-19,3,1,'#3a0a0a');R(sx-7,sy-11,3,1,'#3a0a0a');R(sx+4,sy-10,3,1,'#3a0a0a');
   R(sx-5,sy-21,1,3,'#3a0a0a');R(sx+6,sy-14,1,3,'#3a0a0a');
   R(sx-6,sy-23,3,1,'#3a0a0a');R(sx+3,sy-23,3,1,'#3a0a0a'); /* costuras del pecho */
  }else if(v===2){ /* chaleco oscuro con cilindros rojos y amarillos */
   R(sx-8,sy-24,16,13,'#23232c');R(sx-8,sy-24,16,2,'#3c3c48');R(sx-8,sy-13,16,2,'#14141a');
   R(sx-8,sy-24,3,13,'#2e2e38');R(sx+5,sy-24,3,13,'#191922');
   const cyl=(x,col,colL)=>{R(x,sy-21,4,8,O);R(x+1,sy-20,2,7,col);R(x+1,sy-20,1,7,colL);R(x+1,sy-22,2,2,'#8a8a92');R(x+2,sy-23,1,1,'#ffd166')};
   cyl(sx-7,'#c02828','#e85a5a');cyl(sx-2,'#e8b81e','#ffd166');cyl(sx+3,'#c02828','#e85a5a');
   R(sx-8,sy-14,16,1,'#3c3c48');
   for(const bx of[-6,-2,2,6])R(sx+bx,sy-13,2,1,'#5a5a62'); /* hebillas del cinturón */
  }else{ /* piel agrietada de lava: red de grietas amarillas brillando */
   const lava=pulse>0.6?'#ffd166':'#f59a2a';
   R(sx-7,sy-20,5,1,lava);R(sx-3,sy-21,1,4,lava);R(sx+2,sy-20,5,1,lava);R(sx+5,sy-20,1,5,lava);
   R(sx-8,sy-15,6,1,lava);R(sx+2,sy-15,6,1,lava);R(sx-1,sy-17,1,6,lava);
   R(sx-6,sy-11,5,1,lava);R(sx+1,sy-10,5,1,lava);R(sx-4,sy-13,1,3,lava);R(sx+3,sy-13,1,3,lava);
   disc(X,sx,sy-15,2,'#fff3b0');
  }
 }else{ /* golpe: manchas de aviso como antes */
  R(sx+3,sy-14,3,3,'#3a0a0a');R(sx-6,sy-11,2,2,'#3a0a0a');R(sx+1,sy-19,2,2,'#3a0a0a');
 }
 if(!e.dm||!e.dm.arm)armE(sx+6,wk.armR);else{R(sx+5+_fx,sy-19+_fy,6,4,O);R(sx+6+_fx,sy-18+_fy,4,2,skD)}
 if(!e.dm||!e.dm.head){const hd=zHead(e);zHeadBegin(X,sx,sy-27,hd,1.8); /* cabeza naranja más pequeña que el cuerpo */
  R(sx-4,sy-31,8,8,O);R(sx-3,sy-30,6,7,sk);R(sx-3,sy-30,2,7,skL);R(sx+2,sy-30,1,7,skD);
  if(v===3){R(sx-2,sy-30,1,4,'#ffd166');R(sx+1,sy-29,2,1,'#ffd166');R(sx-3,sy-26,3,1,'#ffd166')}
  else{ /* mechones naranjas parados */
   R(sx-3,sy-32,1,2,'#e8742c');R(sx-1,sy-33,1,3,'#e8742c');R(sx+1,sy-32,1,2,'#f59a2a');R(sx+2,sy-31,1,1,'#e8742c');
   R(sx-3,sy-30,6,1,'#c45a1e');
  }
  if(hd.back){ /* nuca naranja con mechones/grietas por detrás */
   if(v!==3){R(sx-3,sy-30,6,5,'#c45a1e');R(sx-3,sy-30,2,5,'#e8742c')}
   if(Math.abs(hd.fx)>.4)R(sx+(hd.fx>0?2:-3),sy-28,1,3,sk);
  }else if(hd.front){const eo=hd.fx*1.3;
   R(sx-2+eo,sy-28,2,2,'#f0e9c2');R(sx+1+eo,sy-28,2,2,'#f0e9c2');R(sx-2+eo,sy-28,1,1,'#17130d');R(sx+2+eo,sy-28,1,1,'#17130d');
   R(sx-2+hd.fx*1.6,sy-25,5,1,'#3a0a0a');R(sx-2+hd.fx*1.6,sy-25,1,1,'#efe8cc');R(sx+hd.fx*1.6,sy-25,1,1,'#efe8cc');R(sx+2+hd.fx*1.6,sy-25,1,1,'#efe8cc')}
  else{const ex=hd.fx>0?sx+1:sx-3;R(ex,sy-28,2,2,'#f0e9c2');R(ex+(hd.fx>0?1:0),sy-28,1,1,'#17130d');R(sx+(hd.fx>0?0:-2),sy-25,3,1,'#3a0a0a')}
  zHeadEnd(X);
 }
 if(pulse>0.7)R(sx-1,sy-22,2,2,'#ffd166')
 X.restore();}
/* JEFE — 3 variantes (2026-12-13, propuesta JEFE_3_ASPECTOS):
   1 Rey podrido (corona dorada rota, capa burdeos, emblema grande),
   2 Bruto de guerra (hombreras con púas, correas cruzadas, cicatriz,
   cuerno roto), 3 Lanzador ígneo (núcleo naranja, venas incandescentes,
   cuernos hacia adelante). Identidad roja/cuernos, tamaño y estadísticas
   intactos; variante al azar por individuo, conservada. */
const ZOMBI_JEFE_VARIANTES=[{nombre:'Rey podrido'},{nombre:'Bruto de guerra'},{nombre:'Lanzador ígneo'}];
function boss(e,sx,sy){const hit=e.f>0;
 const v=Math.min(3,Math.max(1,e.variante||(e.variante=1+Math.floor(Math.random()*3))));
 const bd=hit?'#ff5a5a':'#6e0c18',bdL=shade('#6e0c18',.35),bdD=shade('#6e0c18',-.4);
 const sk=hit?'#e8a08a':'#8fa87a',skL=shade(sk,.25),skD=shade(sk,-.3);
 R(sx-17,sy-4,34,6,'rgba(0,0,0,.35)');R(sx-19,sy-5,38,7,'rgba(0,0,0,.13)');
 const wk=zWalk(e,{lift:4.6,stride:3.4,sway:2.4,bob:1.9,arm:3});
 if(v===1){/* capa corta burdeos rasgada tras los hombros */
  R(sx-17,sy-33,5,20,'#4a0a18');R(sx+12,sy-33,5,20,'#4a0a18');
  R(sx-17,sy-33,2,20,'#6e1226');R(sx+15,sy-33,2,20,'#34060f');
  R(sx-17,sy-14,2,3,'#4a0a18');R(sx-14,sy-13,2,2,'#4a0a18');R(sx+13,sy-13,2,3,'#4a0a18');R(sx+15,sy-15,2,2,'#4a0a0f')}
 const legBoss=(x,lift,stride)=>{const ox=wk.fx*stride,oy=wk.fy*stride*.55-lift;
  R(x+ox,sy-12+oy,6,12-oy,'#1a1a22');R(x+ox,sy-12+oy,2,12-oy,shade('#1a1a22',.35));
  R(x-1+ox,sy-2+oy,8,2,'#120c08');R(x+ox,sy-2+oy,6,1,'#3a2a1a')};
 if(e.dm&&e.dm.leg){R(sx-12,sy-12,6,5,'#1a1a22');legBoss(sx+6,wk.liftR,wk.strideR)}else{legBoss(sx-12,wk.liftL,wk.strideL);legBoss(sx+6,wk.liftR,wk.strideR)}
 X.save();X.translate(Math.round(wk.sway),Math.round(wk.bob)); /* masa del jefe: balanceo y rebote */
 /* brazos con proporción del normal, mano a la cadera (detrás del torso el izquierdo) */
 const _ph=e.atkAnim>0?1-e.atkAnim/.8:0,_st=e.atkAnim>0?Math.sin(_ph*Math.PI)*7:0,_fx=e.dir===1?_st:e.dir===3?-_st:0,_fy=e.dir===2?_st:e.dir===0?-_st:0;
 const armB=(x,swing)=>{const _fy2=_fy+(swing||0);R(x-1+_fx,sy-31+_fy2,7,14,'#2a0a0a');R(x+_fx,sy-30+_fy2,5,11,sk);R(x+_fx,sy-30+_fy2,1,11,skL);R(x+4+_fx,sy-30+_fy2,1,11,skD);
  if(v===3){R(x+2+_fx,sy-29+_fy2,1,8,'#ff8a2a');R(x+1+_fx,sy-25+_fy2,3,1,'#ffb347');R(x+2+_fx,sy-21+_fy2,2,1,'#ff8a2a')} /* venas incandescentes */
  if(v===2){R(x+_fx,sy-26+_fy2,5,2,'#6e4a2c');R(x+_fx,sy-22+_fy2,5,2,'#5e3c22')} /* correas en el brazo */
  R(x-1+_fx,sy-19+_fy2,7,3,'#2a0a0a');R(x+_fx,sy-19+_fy2,5,2,sk);R(x+_fx,sy-19+_fy2,5,1,skL);
  R(x+_fx,sy-17+_fy2,1,1,sk);R(x+2+_fx,sy-17+_fy2,1,1,sk);R(x+4+_fx,sy-17+_fy2,1,1,sk)};
 armB(sx-18,wk.armL);
 /* torso rojo oscuro enorme, misma geometría */
 R(sx-15,sy-34,30,22,'#2a0a0a');R(sx-14,sy-33,28,21,bd);R(sx-14,sy-33,28,4,'#2a0a0a');R(sx-14,sy-33,4,21,bdL);R(sx+10,sy-33,4,21,bdD);
 R(sx-9,sy-28,18,3,'#2a0a0a');R(sx-9,sy-20,18,2,'#2a0a0a');
 if(v===1){/* placa de pecho con emblema dorado grande */
  R(sx-7,sy-29,14,12,'#8a6a1e');R(sx-6,sy-28,12,10,'#c9a227');R(sx-6,sy-28,12,2,'#ffd166');R(sx-6,sy-28,2,10,'#ffd166');R(sx+4,sy-28,2,10,'#8a6a1e');
  R(sx-2,sy-26,4,6,'#6e0c18');R(sx-3,sy-24,6,2,'#6e0c18');R(sx-1,sy-25,2,2,'#ffd166');
  for(const rx of[-5,4])for(const ry of[-27,-20])R(sx+rx,sy+ry,1,1,'#5e4a12');
 }else if(v===2){/* correas de cuero cruzadas en X + hombreras con púas */
  for(let i=0;i<6;i++){R(sx-11+i*3,sy-31+i*2,5,3,'#6e4a2c');R(sx+6-i*3,sy-31+i*2,5,3,'#5e3c22')}
  for(let i=0;i<6;i++)R(sx-11+i*3,sy-31+i*2,5,1,'#8a6238');
  R(sx-2,sy-25,4,4,'#c9a227');R(sx-1,sy-24,2,2,'#6e0c18');
  R(sx-17,sy-35,8,6,'#23232c');R(sx+9,sy-35,8,6,'#23232c');R(sx-17,sy-35,8,2,'#3c3c48');R(sx+9,sy-35,8,2,'#3c3c48');
  R(sx-16,sy-38,2,3,'#c8d2dc');R(sx-12,sy-39,2,4,'#c8d2dc');R(sx+10,sy-39,2,4,'#c8d2dc');R(sx+14,sy-38,2,3,'#c8d2dc');
 }else{/* núcleo naranja brillante + venas desde el pecho */
  const pulse=0.5+0.5*Math.sin(e.ph*6);
  disc(X,sx,sy-24,6,'#7a2a08');disc(X,sx,sy-24,5,pulse>0.6?'#ff8a2a':'#e8742c');disc(X,sx,sy-24,3,'#ffb347');disc(X,sx,sy-24,1,'#fff3b0');
  R(sx-12,sy-27,6,1,'#ff8a2a');R(sx+6,sy-27,6,1,'#ff8a2a');R(sx-10,sy-21,4,1,'#ffb347');R(sx+6,sy-21,4,1,'#ffb347');
  R(sx-1,sy-18,2,4,'#ff8a2a');R(sx-6,sy-31,1,3,'#ff8a2a');R(sx+5,sy-31,1,3,'#ff8a2a');
 }
 if(!e.dm||!e.dm.arm)armB(sx+13,wk.armR);else{R(sx+12+_fx,sy-31+_fy,7,6,'#2a0a0a');R(sx+13+_fx,sy-30+_fy,5,4,skD)}
 if(!e.dm||!e.dm.head){const hd=zHead(e);zHeadBegin(X,sx,sy-40,hd,2.6);
  R(sx-9,sy-47,18,13,'#2a0a0a');R(sx-8,sy-46,16,12,sk);R(sx-8,sy-46,3,12,skL);R(sx+5,sy-46,3,12,skD);
  /* cuernos dorados: de perfil el lejano se esconde tras el cercano.
     V2 cuerno derecho roto (más corto), V3 curvados hacia adelante. */
  if(!(hd.side&&hd.fx>0)){if(v===3){R(sx-11,sy-50,4,5,'#ffd166');R(sx-9,sy-52,3,3,'#ffd166');R(sx-7,sy-52,2,2,'#fff3b0')}else{R(sx-11,sy-50,4,7,'#ffd166');R(sx-11,sy-50,4,2,'#fff3b0');R(sx-10,sy-52,2,2,'#ffd166')}}
  if(!(hd.side&&hd.fx<0)){if(v===2){R(sx+7,sy-48,4,4,'#ffd166');R(sx+7,sy-48,4,1,'#fff3b0')}else if(v===3){R(sx+7,sy-50,4,5,'#ffd166');R(sx+6,sy-52,3,3,'#ffd166');R(sx+5,sy-52,2,2,'#fff3b0')}else{R(sx+7,sy-50,4,7,'#ffd166');R(sx+7,sy-50,4,2,'#fff3b0');R(sx+8,sy-52,2,2,'#ffd166')}}
  if(v===1){/* corona dorada rota entre los cuernos */
   R(sx-6,sy-49,12,3,'#c9a227');R(sx-6,sy-49,12,1,'#ffd166');
   R(sx-6,sy-52,2,3,'#ffd166');R(sx-2,sy-51,2,2,'#ffd166');R(sx+1,sy-53,2,4,'#ffd166');R(sx+4,sy-50,2,1,'#8a6a1e');
   R(sx-1,sy-48,2,2,'#c0283a');R(sx-5,sy-48,1,1,'#5e4a12');R(sx+4,sy-48,1,1,'#5e4a12')}
  if(hd.back){R(sx-8,sy-44,16,9,shade(sk,-.18));R(sx-8,sy-44,3,9,shade(sk,.1));
   if(Math.abs(hd.fx)>.4)R(sx+(hd.fx>0?6:-7),sy-42,1,6,sk)}
  else if(hd.front){const eo=hd.fx*2.4;
   R(sx-6+eo,sy-43,5,4,'#3a0a0a');R(sx+1+eo,sy-43,5,4,'#3a0a0a');
   R(sx-5+eo,sy-42,3,3,'#ff2a2a');R(sx+2+eo,sy-42,3,3,'#ff2a2a');
   if(v===2){R(sx+3+eo,sy-45,1,7,'#c9a0a0');R(sx+4+eo,sy-42,1,3,'#c9a0a0')} /* cicatriz */
   R(sx-5+hd.fx*3,sy-37,10,2,'#3a0a0a');R(sx-4+hd.fx*3,sy-37,1,1,'#efe8cc');R(sx-1+hd.fx*3,sy-37,1,1,'#efe8cc');R(sx+2+hd.fx*3,sy-37,1,1,'#efe8cc')}
  else{const ex=hd.fx>0?sx+2:sx-7;R(ex,sy-43,5,4,'#3a0a0a');R(ex+(hd.fx>0?2:0),sy-42,3,3,'#ff2a2a');
   if(v===2&&hd.fx>0)R(sx+5,sy-45,1,6,'#c9a0a0');
   R(sx+(hd.fx>0?-1:-5),sy-37,6,2,'#3a0a0a')}
  zHeadEnd(X)}
 X.restore();
}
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
 for(const c of crabs){const x=c.x+Math.sin(t*c.sp*.35+c.ph)*36-cx,y=c.y+Math.cos(t*c.sp*.25+c.ph)*6-cy;if(x<-24||x>VW+24||y<-24||y>VH+24)continue;const a=1-dl.dark*.75;X.globalAlpha=a;R(Math.round(x)-3,Math.round(y)-2,6,4,'#c85a28');R(Math.round(x)-4,Math.round(y)-3,2,2,'#e8742c');R(Math.round(x)+2,Math.round(y)-3,2,2,'#e8742c');R(Math.round(x)-5,Math.round(y),3,1,'#a84a20');R(Math.round(x)+2,Math.round(y),3,1,'#a84a20');X.globalAlpha=1}
 for(const f of fishSpots){const ph=(t*.45+f.ph)%2.6;if(ph>=.8)continue;const px=f.x+ph*60-24-cx,py=f.y-Math.sin(ph/.8*3.14159)*16-cy;if(px<-24||px>VW+24||py<-24||py>VH+24)continue;const a=(1-dl.dark*.75)*(ph<.15?ph/.15:1);X.globalAlpha=a;R(Math.round(px)-3,Math.round(py)-1,6,2,'#9ac8e8');R(Math.round(px)+3,Math.round(py)-1,2,2,'#7ab8e8');X.globalAlpha=1}
 if(dl.dark<.3)for(const b of butterflies){const fl=Math.sin(t*9+b.ph)>0;const x=b.x+Math.sin(t*.9+b.ph)*22-cx,y=b.y+Math.cos(t*1.3+b.ph)*12-cy;if(x<-16||x>VW+16||y<-16||y>VH+16)continue;R(Math.round(x)-3,Math.round(y)-2,3,3,b.col);R(Math.round(x)+1,Math.round(y)-2,3,3,b.col);if(fl)R(Math.round(x)-1,Math.round(y)-3,2,2,'#ffffff')}
 if(dl.dark>.3)for(const f of fireflies){const a=.35+.65*Math.abs(Math.sin(t*1.8+f.ph));const x=f.x+Math.sin(t*.5+f.ph)*14-cx,y=f.y+Math.cos(t*.7+f.ph)*10-cy;if(x<-12||x>VW+12||y<-12||y>VH+12)continue;X.globalAlpha=a;disc(X,Math.round(x),Math.round(y),2,'#d8ff7a');X.globalAlpha=1}
 /* Pajaritos de día (bosque/jungla): vuelan en círculos amplios, sin
    colisión; dos alas que aletean (el ala sube/baja con el seno). */
 if(dl.dark<.3)for(const b of birds){const x=b.x+Math.sin(t*b.sp*.5+b.ph)*40-cx,y=b.y+Math.cos(t*b.sp*.7+b.ph)*18-cy-14;if(x<-16||x>VW+16||y<-16||y>VH+16)continue;const fl=Math.sin(t*10+b.ph)>0;R(Math.round(x)-2,Math.round(y)-1,4,2,'#3a3a3a');R(Math.round(x)-4,Math.round(y)-(fl?3:1),3,2,'#2a2a2a');R(Math.round(x)+2,Math.round(y)-(fl?3:1),3,2,'#2a2a2a')}
}
/* Dibuja los trozos visibles del mapa (en vez de los 2 drawImage del mapa
   entero) y adelanta el anillo alrededor para que nunca se note un tirón:
   los trozos visibles se generan siempre (hacen falta ya) y los del
   anillo hasta 4 por cuadro (el resto, en los cuadros siguientes). */
let _chunkGenBudget=0;
function drawMapChunks(cx,cy){
 _chunkGenBudget=2;
 const x0=Math.floor(cx/CHPX),x1=Math.floor((cx+VW-1)/CHPX);
 const y0=Math.floor(cy/CHPX),y1=Math.floor((cy+VH-1)/CHPX);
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
  if(vis)X.drawImage(e.cv,cxx*CHPX-cx,cyy*CHPX-cy);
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
  if(d.r===undefined){if(d.x+d.w<cx||d.x>cx+VW||d.y+d.h<cy||d.y>cy+VH)continue;const _ftx=Math.floor(d.x/T),_fty=Math.floor(d.y/T);if(typeof floorAt==='function'&&floorAt(_ftx,_fty)&&!['#8a1020','#5e0a14','#c0283a','#8fa87a','#4b5d6a','#3f4a45','#7f9a6a','#2a322e'].includes(d.col))continue;R(d.x-cx,d.y-cy,d.w,d.h,d.col);continue}
  if(d.x+d.r<cx||d.x-d.r>cx+VW||d.y+d.r<cy||d.y-d.r>cy+VH)continue;
  X.fillStyle=d.col;
  const n=d.r*3;
  for(let j=0;j<n;j++){
   const a=hs(j,1,d.s)*6.283185307,dd=Math.sqrt(hs(j,2,d.s))*d.r;
   X.fillRect(Math.round(d.x+Math.cos(a)*dd)-cx,Math.round(d.y+Math.sin(a)*dd*0.7)-cy,2,2);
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
/* TG_SNOW retirado 2026-12-12: nada de matas blancas con nieve. */
const TG_DUNE={b:'#8a8a52',m:'#b4ac72',t:'#d8ce96',h:13}; /* hierba de duna fina */
/* Caché de datos fijos de hierba por baldosa: posición, altura, paleta,
   fase y semilla no cambian entre cuadros; solo el doblez es dinámico.
   Se invalida si cambia la semilla del mapa o el tipo de baldosa. */
const _tuftTileCache=new Map();let _tuftCacheSeed=null;
const _tuftPool=[];const _tuftOut=[];const _tuftEnts=[];
function _tuftFixed(tx,ty){
 const key=tx+ty*MW;let e=_tuftTileCache.get(key);
 const tt=M[ty][tx],bm=BM?BM[ty*MW+tx]:0;
 if(bm===6){_tuftTileCache.set(key,{tt:tt,bm:bm,list:[]});return[]}
 if(e&&e.tt===tt&&e.bm===bm)return e.list;
 let kind=null;
 if(tt===0)kind=bm===1?'dry':bm===5?'reed':'grass'; /* desierto: seca escasa, nunca verde; pantano: juncos */
 else if(tt===41)kind='reed';else if(tt===32)kind='dune'; /* arena/playa: hierba de duna */
 const list=[];
 if(kind){
  const p=tallPatch(tx,ty);
  /* manchones con claros: segundo ruido que apaga zonas enteras */
  const patch=vnoise(tx/7,ty/7,4711);
  const thr=kind==='reed'?.52:kind==='dry'?.72:kind==='dune'?.68:bm===3?.46:bm===4?.5:.55;
  if(p>=thr&&patch>.32){
   const n=(kind==='dry'||kind==='dune')?1:(p>thr+.25?3:2);
   const prMax=kind==='reed'?.55:kind==='dry'?.35:kind==='dune'?.45:.8;
   for(let k=0;k<n;k++){
    const pr=hsU(tx,ty,930+k*7);if(pr>prMax)continue;
    const wx=tx*T+4+hsU(tx,ty,920+k*7)*24,wy=ty*T+13+hsU(tx,ty,921+k*7)*16;
    if(typeof waterPx==='function'&&(waterPx(wx,wy)||waterPx(wx,wy+5)))continue;
    let pal=kind==='reed'?TG_REED:kind==='dry'?TG_DRY:kind==='dune'?TG_DUNE:bm===3?TG_JUNGLE:bm===4?TG_FOREST:TG_MEADOW;
    let form='blades';
    if(kind==='reed')form='reed';
    else if(kind==='dry'||kind==='dune')form='dry';
    else if(bm===3)form=hsU(tx,ty,950+k*7)<.5?'fern':'broad'; /* selva: helechos y hojas anchas */
    else{const fv=hsU(tx,ty,950+k*7);form=fv<.34?'blades':fv<.56?'tall':fv<.74?'short':fv<.94?'fan':'flower'} /* pradera/bosque: 5 formas */
    if(kind==='grass'&&bm===0){const dx=wx-islandCX,dy=wy-islandCY;if(Math.hypot(dx,dy)>=islandR(Math.atan2(dy,dx))-sandW(Math.atan2(dy,dx))-46){pal=TG_DUNE;form='dry'}}
    const _fpal=bm===3?['#e87aa0','#f0f0f0','#d9b13b']:bm===4?['#f0f0f0','#b06ac0','#d9b13b']:['#f0f0f0','#d9b13b','#e87aa0'];list.push({fcol:_fpal[Math.min(2,(vnoise(tx/11,ty/11,4718)*3)|0)],x:wx,y:wy,h:pal.h*(.7+hsU(tx,ty,922+k*7)*.6),pal:pal,ph:hsU(tx,ty,923+k*7)*6.283,seed:tx*131+ty*17+k,form:form,flip:hsU(tx,ty,951+k*7)<.5?-1:1,tone:hsU(tx,ty,952+k*7)});
   }
  }
 }
 _tuftTileCache.set(key,{tt:tt,bm:bm,list:list});
 return list;
}
function collectTufts(cx,cy){
 if(inCave||inTestZone||!M)/* zona de pruebas: hierba sin hierbitas crecidas */{_tuftOut.length=0;return _tuftOut}
 if(_tuftCacheSeed!==mapSeed){_tuftCacheSeed=mapSeed;_tuftTileCache.clear()}
 const t=Date.now()/1000;
 const gust=.55+.45*Math.sin(t*.23)+.25*Math.sin(t*.71+1.7);
 const tx0=Math.max(0,Math.floor(cx/T)-1),tx1=Math.min(MW-1,Math.floor((cx+VW)/T)+1);
 const ty0=Math.max(0,Math.floor(cy/T)-1),ty1=Math.min(MH-1,Math.floor((cy+VH)/T)+1);
 /* Hierba bajo colocables (orden de Stiven 2026-12-12): al poner una
    fogata sobre una mata, esa hierba desaparece y el tile queda libre
    (la llama nunca queda debajo de una hierbita). Misma regla para
    cama, mesa, lavabo, antorcha de suelo y montoncitos recogibles.
    Muros/puertas/baldosas ya no tenían matas: su tile no es hierba. */
 const _blocked=new Set();
 const _blk=(x,y)=>{if(x>=tx0&&x<=tx1&&y>=ty0&&y<=ty1)_blocked.add(x+y*MW)};
 if(typeof placedCampfires!=='undefined')for(const c of placedCampfires)_blk(c.tx,c.ty);
 if(typeof placedFlags!=='undefined')for(const f of placedFlags)_blk(f.tx,f.ty);
 if(typeof placedBeds!=='undefined')for(const b of placedBeds){if(typeof bedTiles==='function')for(const[bx,by]of bedTiles(b.tx,b.ty,b.rot))_blk(bx,by);else _blk(b.tx,b.ty)}
 if(typeof placedWorkbenches!=='undefined')for(const w of placedWorkbenches){_blk(w.tx,w.ty);_blk(w.tx+1,w.ty)}
 if(typeof placedFurnaces!=='undefined')for(const w of placedFurnaces){_blk(w.tx,w.ty);_blk(w.tx+1,w.ty)} /* el horno faltaba (2026-12-14): la hierba alta crecía encima de sus dos tiles */
 if(typeof placedLavabos!=='undefined')for(const l of placedLavabos)_blk(l.tx,l.ty);if(typeof placedStorage!=='undefined')for(const s of placedStorage)_blk(s.tx,s.ty);
 if(typeof placedTorches!=='undefined')for(const t of placedTorches)if(t.cave===-1&&t.ground)_blk(t.tx,t.ty);
 if(typeof gatherNodes!=='undefined')for(const n of gatherNodes)_blk(n.tx,n.ty);
 _tuftEnts.length=0;_tuftEnts.push(P);
 for(let i=0;i<Z.length;i++){const z=Z[i];if(!z.dead&&z.x>cx-70&&z.x<cx+VW+70&&z.y>cy-70&&z.y<cy+VH+70)_tuftEnts.push(z)}
 let n=0;
 for(let ty=ty0;ty<=ty1;ty++)for(let tx=tx0;tx<=tx1;tx++){
  if(_blocked.has(tx+ty*MW))continue; /* tile ocupado: sin mata */
  if(typeof floorAt==='function'&&floorAt(tx,ty))continue; /* baldosa de base: sin mata */
  const list=_tuftFixed(tx,ty);
  for(let j=0;j<list.length;j++){
   const f=list[j];
   /* Ni las matas del tile de abajo tapan la base (2026-12-14):
      sus briznas suben ~20 px y se metían sobre horno/mesa/caja/cofre. */
   let _sobre=false;
   const _rect=(ox,oy,w)=>{if(f.x>=ox*T-3&&f.x<=(ox+w)*T+3&&f.y>=oy*T&&f.y<=(oy+1)*T+15)_sobre=true};
   if(typeof placedFurnaces!=='undefined')for(const w of placedFurnaces)_rect(w.tx,w.ty,2);
   if(typeof placedWorkbenches!=='undefined')for(const w of placedWorkbenches)_rect(w.tx,w.ty,2);
   if(typeof placedStorage!=='undefined')for(const w of placedStorage)_rect(w.tx,w.ty,1);
   if(_sobre)continue;
   let bend=0,bd2=1e12,bdx=0,_ff=0;
   for(let i=0;i<_tuftEnts.length;i++){const e=_tuftEnts[i],dx=f.x-e.x;if(dx>34||dx<-34)continue;const dy=f.y-e.y;if(dy>34||dy<-34)continue;const d2=dx*dx+dy*dy;if(d2<bd2){bd2=d2;bdx=dx}}
   if(bd2<1156){const d=Math.sqrt(bd2)||1,ff=1-d/34;bend=(bdx/d)*ff*8;_ff=ff}
   let u=_tuftPool[n];if(!u){u={x:0,y:0,h:0,pal:null,ph:0,bend:0,alpha:1,gust:0,t:0,seed:0};_tuftPool[n]=u}
   u.x=f.x;u.y=f.y;u.h=f.h*(1-_ff*.35);u.pal=f.pal; /* sin hierbas blancas cuando nieva (orden 2026-12-12): la mata conserva su color, nunca pálida */u.ph=f.ph;u.bend=bend;u.alpha=1-_ff*.72;u.gust=gust;u.t=t;u.seed=f.seed;u.form=f.form;u.flip=f.flip;u.tone=f.tone;u.fcol=f.fcol;
   _tuftOut[n]=u;n++;
  }
 }
 _tuftOut.length=n;
 return _tuftOut.sort((a,b)=>a.y-b.y);
}
let _wammoD=null;function _wammoDisp(v){if(_wammoD===v)return;_wammoD=v;$('wammoIco').style.display=v}
function drawTuft(u,cx,cy){
 const x=Math.round(u.x-cx),y=Math.round(u.y-cy);
 if(x<-20||x>VW+20||y<-26||y>VH+10)return;
 const sway=Math.sin(u.t*1.7+u.ph+u.x*.012)*2.2*u.gust+u.bend;
 const form=u.form||'blades',flip=u.flip||1;
 /* formas por bioma (2026-12-12): helecho, hoja ancha, junco con
    espiga, seca/duna fina, flor; el resto, briznas de alturas varias */
 if(form==='fern'||form==='broad'||form==='reed'||form==='flower'){
  X.globalAlpha=u.alpha;X.lineCap='round';
  X.fillStyle='rgba(18,26,14,0.35)';X.beginPath();X.ellipse(x,y,7,2.5,0,0,6.283);X.fill();
  if(form==='fern'){X.strokeStyle=u.pal.m;X.lineWidth=2;X.beginPath();
   for(let b=0;b<5;b++){const dir=(b-2)*flip,hh=u.h*(1-Math.abs(b-2)*.16);X.moveTo(x,y);X.quadraticCurveTo(x+dir*3+sway*.3,y-hh*.7,x+dir*6+sway,y-hh)}
   X.stroke();X.strokeStyle=u.pal.t;X.lineWidth=1;X.beginPath();
   for(let b=0;b<5;b++){const dir=(b-2)*flip,hh=u.h*(1-Math.abs(b-2)*.16);for(let s=1;s<=3;s++){const px=x+dir*6*s/4+sway*s/4,py=y-hh*s/4;X.moveTo(px,py);X.lineTo(px+flip*3,py-2)}}
   X.stroke()}
  else if(form==='broad'){for(let b=0;b<4;b++){const dir=(b-1.5)*flip,lx=x+dir*3.4+sway*.5,ly=y-u.h*.55-((u.seed+b*7)%5);
   X.fillStyle=b%2?u.pal.m:u.pal.b;X.beginPath();X.ellipse(lx,ly,5,2.6,dir*.35,0,6.283);X.fill();
   X.strokeStyle=u.pal.t;X.lineWidth=1;X.beginPath();X.moveTo(lx-flip*4,ly);X.lineTo(lx+flip*4,ly-1);X.stroke()}}
  else if(form==='reed'){X.strokeStyle=u.pal.m;X.lineWidth=2;X.beginPath();
   for(let b=0;b<4;b++){const bx=x+(b-1.5)*2.4,hh=u.h*(.85+((u.seed+b*7)%10)/30);X.moveTo(bx,y);X.quadraticCurveTo(bx+sway*.25,y-hh*.6,bx+sway,y-hh)}
   X.stroke();X.fillStyle='#6a4a2a';X.fillRect(Math.round(x+sway-1),Math.round(y-u.h-3),3,6);X.fillStyle=u.pal.t;X.fillRect(Math.round(x+sway),Math.round(y-u.h-3),1,6)}
  else{ /* flor: tallo con florecita de color por semilla */
   X.strokeStyle=u.pal.m;X.lineWidth=2;X.beginPath();X.moveTo(x,y);X.quadraticCurveTo(x+sway*.3,y-u.h*.6,x+sway,y-u.h);X.stroke();
   const fc=u.fcol||'#f0f0f0'; /* 1 tipo de flor por zona, no arcoíris */
   X.fillStyle=fc;const fx=Math.round(x+sway),fy=Math.round(y-u.h);
   X.fillRect(fx-2,fy-1,2,2);X.fillRect(fx+1,fy-1,2,2);X.fillRect(fx-1,fy-3,2,2);X.fillRect(fx-1,fy+1,2,2);
   X.fillStyle='#d9b13b';X.fillRect(fx,fy,1,1)}
  X.globalAlpha=1;return;
 }
 const blades=form==='dry'?4:form==='fan'?8:form==='short'?7:6;
 if(form==='tall')u.h=u.h*1.25;else if(form==='short')u.h=u.h*.62;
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
/* Agua animada de lagos, ríos y pozas: onditas cortas que se desplazan
   y se apagan, patrón determinista por tile (sin coste por píxel).
   Tope de trazos por frame para no afectar el rendimiento. */

/* Espuma y olas de playa (muestra aprobada por Stiven 2026-12-14):
   textura de burbujitas Pixelbolt (hoja charco_salpica, frames de onda)
   movida por código siguiendo la CURVA REAL de la costa (coastPts).
   Dos trenes de ola desfasados: el frente sube sobre la arena y se
   retira en ciclos de 3,6 s por tiempo real (igual a 60 que a 144 FPS),
   dejando encaje de espuma y burbujitas que nacen y se apagan al
   retirarse. Capa suelo: se dibuja tras el mapa y antes que
   personaje/zombis/objetos, nunca los tapa. Solo costa visible y con
   tope de trazos (90 tramos + 42 burbujitas por frame). REVERSIBLE:
   poner SEA_FOAM_ON=false vuelve a las dos líneas punteadas de antes. */
/* Hoja de burbujitas en blanco puro: la hoja Pixelbolt charco_salpica
   tiene contorno oscuro y sobre la arena se leía como anillos/platitos;
   se pre-renderiza una sola vez en blanco (source-in) y queda espuma. */
let _foamSheet=null;
function foamBubbleSheet(){
 if(_foamSheet)return _foamSheet;
 const im=puddleImg();if(!im||!im.complete||!im.naturalWidth)return null;
 const cv=document.createElement('canvas');cv.width=im.naturalWidth;cv.height=im.naturalHeight;
 const g=cv.getContext('2d');g.drawImage(im,0,0);
 g.globalCompositeOperation='source-in';g.fillStyle='#f4fbfd';g.fillRect(0,0,cv.width,cv.height);
 _foamSheet=cv;return cv;
}
let SEA_FOAM_ON=true;
let _seaFoamStats={chunks:0,bubbles:0,reach:0,cycle:3.6};
function drawSeaFoam(cx,cy){
 _seaFoamStats={chunks:0,bubbles:0,reach:0,cycle:3.6};
 if(inCave||inTestZone||!coastPts.length||!coastNearView(cx,cy))return;
 const t=Date.now()/1000;
 if(!SEA_FOAM_ON){ /* respaldo reversible: las dos líneas punteadas */
  for(const cfg of [[2,'rgba(190,225,245,0.45)',[16,26],45],[5,'rgba(190,225,245,0.18)',[30,40],70]]){
   X.save();X.lineWidth=cfg[0];X.strokeStyle=cfg[1];X.setLineDash(cfg[2]);X.lineDashOffset=-Date.now()/cfg[3];
   X.beginPath();let st=false;for(let i=0;i<coastPts.length;i++){const fx=Math.round(coastPts[i][0]-cx),fy=Math.round(coastPts[i][1]-cy);
    if(fx<-40||fx>VW+40||fy<-40||fy>VH+40){st=false;continue}
    if(!st){X.moveTo(fx,fy);st=true}else X.lineTo(fx,fy)}
   X.stroke();X.restore()}
  return;
 }
 /* Puntos visibles con su normal hacia tierra (hacia el centro de la
    isla) y su tangente; el alcance de cada ola varía a lo largo de la
    costa para que no suba como una regla. */
 const vis=[];
 for(let i=0;i<coastPts.length;i++){
  const wx=coastPts[i][0],wy=coastPts[i][1],sx=wx-cx,sy=wy-cy;
  if(sx<-70||sx>VW+70||sy<-70||sy>VH+70)continue;
  let nx=islandCX-wx,ny=islandCY-wy;const nl=Math.hypot(nx,ny)||1;nx/=nl;ny/=ny;
  const pv=coastPts[(i+coastPts.length-1)%coastPts.length],nv=coastPts[(i+1)%coastPts.length];
  let tx=nv[0]-pv[0],ty=nv[1]-pv[1];const tl=Math.hypot(tx,ty)||1;tx/=tl;ty/=tl;
  vis.push({i:i,sx:sx,sy:sy,nx:nx,ny:ny,tx:tx,ty:ty});
 }
 if(vis.length<3)return;
 const CYCLE=3.6;
 /* alcance de un tren de ola: -8 (en el agua) .. +maxReach (sobre la
    arena), subida suave y retirada un poco más lenta con encaje. */
 const reachAt=(ph,maxReach)=>{
  const p=((ph%1)+1)%1;
  const e=p<.42?(0.5-0.5*Math.cos(p/.42*Math.PI)):(0.5+0.5*Math.cos((p-.42)/.58*Math.PI));
  return -8+(maxReach+8)*e;
 };
 const trains=[{ph:t/CYCLE,max:27,front:.78,wet:.2},{ph:t/CYCLE+.5,max:15,front:.5,wet:.12}];
 X.save();X.lineCap='round';X.lineJoin='round';
 for(const tr of trains){
  const baseReach=reachAt(tr.ph,tr.max);
  if(tr===trains[0])_seaFoamStats.reach=Math.round(baseReach*10)/10;
  const ptAt=(v,extra)=>{const wob=Math.sin(v.i*.55-t*1.7)*2.6+Math.sin(v.i*.17+t*.9)*2;
   const r=baseReach+wob+extra;return[v.sx+v.nx*r,v.sy+v.ny*r]};
  /* arena mojada tras el frente: banda ancha translúcida */
  X.strokeStyle='rgba(96,110,96,'+tr.wet+')';X.lineWidth=15;X.setLineDash([]);
  X.beginPath();let started=false,lastI=-99;
  for(const v of vis){const q=ptAt(v,-7);
   if(!started||v.i-lastI>3){X.moveTo(q[0],q[1]);started=true}else X.lineTo(q[0],q[1]);lastI=v.i}
  X.stroke();
  /* encaje que queda al retirarse: línea punteada detrás del frente */
  X.strokeStyle='rgba(235,248,252,.42)';X.lineWidth=3;X.setLineDash([7,6,3,9]);
  X.lineDashOffset=-t*14;
  X.beginPath();started=false;lastI=-99;
  for(const v of vis){const q=ptAt(v,-6);
   if(!started||v.i-lastI>3){X.moveTo(q[0],q[1]);started=true}else X.lineTo(q[0],q[1]);lastI=v.i}
  X.stroke();
  /* frente de espuma por tramos: alfa que viaja a lo largo de la costa */
  X.setLineDash([26,7,9,13]);X.lineDashOffset=-t*22;
  const CH=5;
  for(let s0=0;s0<vis.length&&_seaFoamStats.chunks<90;s0+=CH){
   const seg=vis.slice(s0,Math.min(vis.length,s0+CH+1));
   if(seg.length<2)continue;
   const mid=seg[Math.floor(seg.length/2)];
   const travel=.55+.45*Math.sin(mid.i*.32-t*2.4);
   X.strokeStyle='rgba(244,251,253,'+(tr.front*travel).toFixed(3)+')';
   X.lineWidth=3.4;
   X.beginPath();
   seg.forEach((v,k)=>{const q=ptAt(v,0);if(k===0)X.moveTo(q[0],q[1]);else X.lineTo(q[0],q[1])});
   X.stroke();_seaFoamStats.chunks++;
  }
 }
 X.setLineDash([]);
 /* Burbujitas Pixelbolt sobre el frente y el encaje: nacen con la
    subida y se apagan en la retirada (frame de onda según la fase). */
 const im=foamBubbleSheet();
 if(im){
  X.imageSmoothingEnabled=false;
  for(let k=0;k<vis.length&&_seaFoamStats.bubbles<42;k++){
   const v=vis[k];
   for(let sub=0;sub<2&&_seaFoamStats.bubbles<42;sub++){
   const h=hsU(v.i*2+sub,77,6101);if(h<.22)continue;
   const ph=((t/CYCLE+h*.5)%1+1)%1;
   const a=.66*Math.sin(ph*Math.PI);if(a<.07)continue;
   const r=reachAt(t/CYCLE,27)+Math.sin(v.i*.55-t*1.7)*2.6-2-h*11;
   const along=(sub-.5)*16+(h-.5)*10;
   const bx=v.sx+v.nx*r+v.tx*along,by=v.sy+v.ny*r+v.ty*along;
   const idx=12+Math.min(4,Math.floor(ph*5));
   const w=21+h*13,hh=w*32/48;
   X.save();X.translate(Math.round(bx),Math.round(by));
   X.rotate(Math.atan2(v.ty,v.tx));
   X.globalAlpha=a;
   X.drawImage(im,(idx%11)*48,Math.floor(idx/11)*32,48,32,-w/2,-hh/2,w,hh);
   X.restore();_seaFoamStats.bubbles++;
   }
  }
  try{X.filter='none'}catch(e){}
 }
 X.restore();X.globalAlpha=1;
}

function drawWaterShimmer(cx,cy){
 if(inCave||inTestZone||!M)return;
 /* Ríos y lagos vivos (orden 2026-12-12): corriente con vetas que
    fluyen en el río, ondulación y brillo en el lago, espuma donde el
    agua toca tierra. Todo por tiempo real (Date.now), igual a 60 que
    a 144 FPS, con tope de trazos por frame. La profundidad va
    horneada en el chunk (shoreBands); aquí solo se anima la superficie.
    Sin tocar lógica de agua, colisiones ni pesca. */
 const t=Date.now()/1000;
 const tx0=Math.max(0,Math.floor(cx/T)),tx1=Math.min(MW-1,Math.floor((cx+VW)/T));
 const ty0=Math.max(0,Math.floor(cy/T)),ty1=Math.min(MH-1,Math.floor((cy+VH)/T));
 const isWater=tt=>tt===43||tt===37||tt===40||tt===39||tt===100;
 let n=0;
 for(let ty=ty0;ty<=ty1&&n<520;ty++)for(let tx=tx0;tx<=tx1&&n<520;tx++){
  const tt=M[ty][tx];if(!isWater(tt))continue;
  const river=tt===37||tt===39;
  const col=(tt===40||tt===100)?'216,180,255':'198,232,252';
  /* vetas de corriente / ondulación: 3 por tile, se desplazan y
     respiran; en el río corren más rápido y más largas */
  for(let k=0;k<3&&n<520;k++){
   const sp=river?.9:.38;
   const ph=(t*sp+hsU(tx,ty,1001+k*7))%1;
   const a=(river?.5:.42)*Math.sin(ph*Math.PI);
   if(a<.03)continue;
   const len=(river?11:7)+Math.round(hsU(tx,ty,1004+k*7)*(river?13:8));
   const px=Math.round(tx*T+2+hsU(tx,ty,1002+k*7)*10+ph*(river?20:12)-cx);
   const py=Math.round(ty*T+5+hsU(tx,ty,1003+k*7)*20+Math.sin((t*(river?2.2:1.3)+hsU(tx,ty,1005+k*7)*6.283))*1.4-cy);
   X.fillStyle='rgba(12,44,84,'+(a*.5).toFixed(3)+')';X.fillRect(px,py+2,len,2);
   X.fillStyle='rgba('+col+','+a.toFixed(3)+')';X.fillRect(px,py,len,2);
   n++;
  }
  /* mancha profunda que deriva lento: el agua gana volumen */
  if(n<520&&hsU(tx,ty,1007)>.45){
   const px=Math.round(tx*T+16+Math.sin(t*.25+hsU(tx,ty,1008)*6.283)*7-cx);
   const py=Math.round(ty*T+16+Math.cos(t*.19+hsU(tx,ty,1009)*6.283)*5-cy);
   X.fillStyle='rgba(14,50,96,.13)';X.beginPath();X.ellipse(px,py,17,8,0,0,6.3);X.fill();n++;
  }
  /* destello de brillo ocasional */
  if(n<520&&hsU(tx,ty,1010)>.72){
   const ph2=(t*.7+hsU(tx,ty,1011))%1;const a2=.55*Math.sin(ph2*Math.PI);
   if(a2>.05){const px=Math.round(tx*T+6+hsU(tx,ty,1012)*20-cx),py=Math.round(ty*T+6+hsU(tx,ty,1013)*20-cy);
    X.fillStyle='rgba(255,255,255,'+a2.toFixed(3)+')';X.fillRect(px,py,3,2);X.fillRect(px+1,py-1,1,4);n++}
  }
  /* espuma en la orilla: donde el vecino es tierra, puntitos que
     laten con la ondulación, sin franja recta */
  const dirs=[[0,-1],[0,1],[-1,0],[1,0]];
  for(let d=0;d<4&&n<520;d++){
   const nt=M[ty+dirs[d][1]]&&M[ty+dirs[d][1]][tx+dirs[d][0]];
   if(nt===undefined||isWater(nt)||nt===38)continue;
   for(let s2=0;s2<4;s2++){
    const ph3=(t*.55+hsU(tx*3+s2,ty*3+d,1020+d*7+s2))%1;
    const a3=.5*Math.sin(ph3*Math.PI);if(a3<.06)continue;
    const off=2+ph3*5; /* la espuma entra y sale */
    let px,py;
    if(d===0){px=tx*T+4+s2*7+hsU(tx,ty,1030+s2)*3-cx;py=ty*T+off-cy}
    else if(d===1){px=tx*T+4+s2*7+hsU(tx,ty,1030+s2)*3-cx;py=ty*T+T-off-2-cy}
    else if(d===2){px=tx*T+off-cx;py=ty*T+4+s2*7+hsU(tx,ty,1040+s2)*3-cy}
    else{px=tx*T+T-off-3-cx;py=ty*T+4+s2*7+hsU(tx,ty,1040+s2)*3-cy}
    X.fillStyle='rgba(240,250,255,'+a3.toFixed(3)+')';
    X.fillRect(Math.round(px),Math.round(py),3,2);n++;
   }
  }
 }
}
const _E=[],_walls=[],_wallPool=[],_drawables=[],_drawPool=[];
const _elHp=$('hpb'),_elSt=$('stb'),_elHg=$('hgb');function _barW(el,v){const w=Math.round(v*2)/2;if(el._w!==w){el._w=w;el.style.width=w+'%'}}
/* Agua animada del río subterráneo: espuma que corre río abajo sobre el
   río horneado en el trozo, y cascada ocasional en el nacimiento. */
function hoverAt(x,y,r){return typeof mx!=='undefined'&&Math.hypot(mx-x,my-y)<r}
/* Resaltado al acercarse (orden de Stiven 2026-12-12): el interactuable
   más cercano al jugador lleva el mismo anillo crema/brillo que el del
   cursor, sin necesidad de pasar el ratón por encima. */
function nearPlayer(wx,wy,maxD){return typeof P!=='undefined'&&P&&!P.dead&&Math.hypot(P.x-wx,P.y-wy)<=(maxD||2.4*T)}
function hoverRing(x,y,rx,ry){glowLight(X,x,y-3,Math.max(rx,ry)*1.9,'255,240,190',.32);X.strokeStyle='rgba(255,243,208,.9)';X.lineWidth=2;X.beginPath();X.ellipse(x,y,rx,ry,0,0,6.3);X.stroke()}
/* Resaltado de objetos del terreno que faltaban: baldosas, muros, puertas,
   antorchas puestas y de cueva, cofres, llaves, rocas, cajas y demás objetos
   de tile. Los recogibles, minas, troncos y objetos del suelo ya tenían su
   anillo; los árboles conservan su regla de resplandecer solo si se puede
   hacer algo con ellos. */
const HOVER_TILES=new Set([4,5,6,9,10,14,15,16,17,18,25,26,27,28,29,34,35,36,45,46,47,51,52,53,56,57,60,61,62,63,64,65,80,81,84,85,86,87,88,90,91,92,93,98,99,101,102,103,104,105,107,108,110,113,114,115,116,117,118,119,120,122]);
let _torchCursorHidden=false, _torchPreviewOn=false;
function drawTorchGhost(cx,cy){
 _torchPreviewOn=false;
 /* Vista previa de la antorcha en PARED (orden de Stiven 2026-12-11):
    con la antorcha SELECCIONADA, al pasar el cursor por una pared se ve
    el SPRITE de la antorcha: VERDE en el tile válido (el más alto, libre
    y a 5 tiles o menos del jugador) y ROJO en cualquier otro tile de
    pared (no es el más alto, ya tiene una, o está lejos). La crucecita
    del cursor se oculta mientras se ve la vista previa. Esto es SOLO
    vista previa: la colocación sigue siendo directa con 1 clic, sin
    icono, sin anillo y sin segundo clic. En SUELO se conserva la vista
    previa de siempre (cuadro verde/rojo + antorchita). Sobre una
    antorcha ya puesta no se dibuja nada. */
 const _wrap=$('wrap');
 const _cursorOff=()=>{if(_torchCursorHidden&&_wrap){_wrap.style.cursor='';_torchCursorHidden=false}};
 if(st!=='play'||typeof buildTileAtMouse!=='function'){_cursorOff();return}
 const selTorch=typeof torchSelected==='function'?torchSelected():false;
 if(typeof torchMode==='undefined'||(!torchMode&&!selTorch)){_cursorOff();return}
 if((typeof _mouseOverUI!=='undefined'&&_mouseOverUI)||(typeof invOpen!=='undefined'&&invOpen)){_cursorOff();return}
 const[gtx,gty]=buildTileAtMouse();const gx=Math.round(gtx*T-cx),gy=Math.round(gty*T-cy);
 if(typeof torchAt==='function'&&torchAt(gtx,gty)>=0){_cursorOff();return}
 const near=Math.hypot(gtx-Math.floor(P.x/T),gty-Math.floor(P.y/T))<=5;
 if(typeof torchWallOk==='function'&&torchWallOk(gtx,gty)){
  const ok=near&&typeof torchTopTile==='function'&&torchTopTile(gtx,gty)&&typeof torchWallFree==='function'&&torchWallFree(gtx,gty);
  _torchPreviewOn=true;
  if(_wrap){_wrap.style.cursor='none';_torchCursorHidden=true}
  X.save();X.globalAlpha=.45;X.fillStyle=ok?'#2f7a3a':'#c8283c';X.fillRect(gx,gy,T,T);X.restore();
  X.strokeStyle=ok?'#7ae08a':'#ff6a6a';X.lineWidth=2;X.strokeRect(gx+1,gy+1,T-2,T-2);
  R(gx+14,gy+9,4,11,ok?'#2f7a3a':'#6a6a6a');R(gx+13,gy+8,6,3,ok?'#4caf50':'#8a8a8a');R(gx+14,gy+3,4,6,ok?'#7ae08a':'#ff6a6a');R(gx+15,gy+1,2,4,ok?'#d6ffd6':'#ffc0c0');
  return;
 }
 if(!torchMode){_cursorOff();return}
 _torchPreviewOn=true;
 if(_wrap){_wrap.style.cursor='none';_torchCursorHidden=true}
 const ok=near&&torchAt(gtx,gty)<0&&torchGroundOk(gtx,gty);
 X.save();X.globalAlpha=.4;X.fillStyle=ok?'#2f7a3a':'#c8283c';X.fillRect(gx,gy,T,T);X.restore();
 X.strokeStyle=ok?'#7ae08a':'#ff6a6a';X.lineWidth=2;X.strokeRect(gx+1,gy+1,T-2,T-2);
 const fy=gy+13;R(gx+14,fy+2,4,15,'#4a2f16');R(gx+13,fy+1,6,3,'#6a4a2a');R(gx+14,fy-4,4,6,ok?'#e8742c':'#8a8a8a');R(gx+15,fy-6,2,4,ok?'#ffd166':'#b0b0b0');
}
function drawLavabos(cx,cy){if(typeof placedLavabos==='undefined'||inCave)return;for(const l of placedLavabos){const x=Math.round(l.tx*T-cx),y=Math.round(l.ty*T-cy);if(x<-60||x>VW+60||y<-60||y>VH+60)continue;if(nearPlayer(l.tx*T+16,l.ty*T+16)||hoverAt(x+16,y+16,26))hoverRing(x+16,y+24,18,7);R(x+3,y+12,26,9,'#f2efe8');R(x+3,y+12,26,3,'#ffffff');R(x+6,y+15,20,4,'#cfd8dc');R(x+13,y+21,6,7,'#d8d4ca');R(x+14,y+4,3,8,'#b8b4aa');R(x+14,y+4,9,3,'#b8b4aa');R(x+21,y+7,3,3,'#9a968c')}}
/* Fogata colocada (2026-12-12): 4 troncos cortos en cruz sobre ceniza,
   llama Pixelbolt (hoja aprobada) cuando arde, texto fijo
   TRONCOS: n / 3 sin encender, icono de encender con 3 troncos
   (ENCENDER al pasar el mouse; sin mechero/antorcha avisa en pequeño)
   y barrita verde de combustible cuando está encendida. */
function drawCampfireAt(sx,sy,c,alpha){
 X.save();if(alpha!==undefined)X.globalAlpha=alpha;
 X.fillStyle='rgba(0,0,0,.28)';X.beginPath();X.ellipse(sx,sy+3,15,5,0,0,6.3);X.fill();
 X.fillStyle='#8a8174';X.beginPath();X.ellipse(sx,sy+1,12,5,0,0,6.3);X.fill();
 X.fillStyle='#6e6558';X.beginPath();X.ellipse(sx,sy+1,8,3.4,0,0,6.3);X.fill();
 const log=(x,y,w,h,col)=>{R(Math.round(x),Math.round(y),w,h,col)};
 log(sx-13,sy-3,11,5,'#7a5a34');log(sx-13,sy-3,11,2,'#9a7648');log(sx-14,sy-4,3,7,'#d8b878');
 log(sx+2,sy-3,11,5,'#6a4a2a');log(sx+2,sy-3,11,2,'#8a6538');log(sx+12,sy-4,3,7,'#c8a868');
 log(sx-9,sy+2,10,4,'#6a4a2a');log(sx-9,sy+2,10,2,'#8a6538');
 log(sx,sy+2,10,4,'#7a5a34');log(sx,sy+2,10,2,'#9a7648');
 const n=c.logs||0;
 for(let i=0;i<Math.min(3,n);i++){const lx=sx-7+i*7;log(lx,sy-7,5,6,'#5a3f22');log(lx,sy-7,5,2,'#c8a868')}
 if(c.lit||c.dying>0){
  /* Llama proporcionada a los 4 troncos (ancho ~28 px) y al sprite
     (orden 2026-12-12): escala .46 = llama de ~40x21 px, antes .88
     (~76 px, más ancha que el personaje). La LUZ no cambia: el
     punchLight de 150 px sigue igual en la capa de oscuridad. */
  const sc=c.dying>0?.24:.46;
  glowLight(X,sx,sy-6,46,'255,170,70',.30);
  drawBurnFlames(sx,sy+8,sc,(c.tx||0)*3+(c.ty||0));
  /* brasas */
  const t=performance.now()/1000;
  for(let i=0;i<5;i++){const ph=(t*.5+i*.37)%1;X.fillStyle='rgba(255,180,80,'+(0.8*(1-ph)).toFixed(2)+')';X.fillRect(Math.round(sx-5+((i*37)%11)+Math.sin(t*3+i)*2),Math.round(sy-8-ph*14),2,2)}
 }
 X.restore();
}
function _campSign(sx,sy,text,small){
 X.save();X.font='700 '+(small?9:10)+'px Oswald, sans-serif';X.textAlign='center';X.textBaseline='middle';
 const w=Math.ceil(X.measureText(text).width)+12,h=small?15:17;
 X.fillStyle='#efe0bd';X.strokeStyle='#7a5a34';X.lineWidth=2;
 X.beginPath();X.roundRect(sx-w/2,sy-h/2,w,h,5);X.fill();X.stroke();
 X.fillStyle='#4a3421';X.fillText(text,sx,sy+1);X.restore();
}
/* Bandera de base colocada: mástil de palo con banderín de su color
   ondeando suave, resaltada al acercarse o pasar el cursor. */
function drawFlagAt(sx,sy,colorIdx,alpha){
 X.save();if(alpha!==undefined)X.globalAlpha=alpha;
 const cols=(typeof FLAG_COLORS!=='undefined'&&FLAG_COLORS[colorIdx])||['#1e3a8a','#2e56c8'];
 X.fillStyle='rgba(0,0,0,.28)';X.beginPath();X.ellipse(sx,sy+3,11,4,0,0,6.3);X.fill();
 R(sx-7,sy+1,14,4,'#8a8174');R(sx-5,sy-1,10,3,'#a89d8c');
 R(sx-1,sy-30,3,32,'#6b4423');R(sx-1,sy-30,1,32,'#8a5f30');
 R(sx-2,sy-34,5,5,'#d9b13b');R(sx-1,sy-33,3,2,'#ffe9a0');
 const wav=Math.round(Math.sin(Date.now()/280+sx)*1.5);
 X.fillStyle=cols[0];X.beginPath();X.moveTo(sx+2,sy-30);X.lineTo(sx+20,sy-25+wav);X.lineTo(sx+2,sy-18);X.closePath();X.fill();
 X.fillStyle=cols[1];X.beginPath();X.moveTo(sx+2,sy-30);X.lineTo(sx+20,sy-25+wav);X.lineTo(sx+2,sy-24);X.closePath();X.fill();
 X.restore();
}
function drawCampfires(cx,cy){
 if(typeof placedCampfires==='undefined'||inCave||!placedCampfires.length)return;
 for(const c of placedCampfires){
  const sx=Math.round(c.tx*T+16-cx),sy=Math.round(c.ty*T+20-cy);
  if(sx<-70||sx>VW+70||sy<-90||sy>VH+70)continue;
  if(nearPlayer(c.tx*T+16,c.ty*T+16)||hoverAt(sx,sy,30))hoverRing(sx,sy+3,20,8);
  drawCampfireAt(sx,sy,c,1);
 }
}
/* Carteles de la fogata (TRONCOS, icono de encender, barrita) en capa
   ALTA, después de hierba alta, árboles, objetos del suelo y
   personajes (orden 2026-12-12): antes se dibujaban con la base y la
   hierba alta de delante tapaba el texto TRONCOS. */
function drawCampfireSigns(cx,cy){
 if(typeof placedCampfires==='undefined'||inCave||!placedCampfires.length)return;
 for(const c of placedCampfires){
  const sx=Math.round(c.tx*T+16-cx),sy=Math.round(c.ty*T+20-cy);
  if(sx<-70||sx>VW+70||sy<-90||sy>VH+70)continue;
  if(c.lit||c.dying>0){
   /* barrita verde encima: baja con el tiempo de juego (5 horas) */
   const bw=34,bx=sx-bw/2,by=sy-34;
   X.fillStyle='rgba(42,29,18,.75)';X.fillRect(bx-1,by-1,bw+2,7);
   X.fillStyle='#3a2c1c';X.fillRect(bx,by,bw,5);
   X.fillStyle='#58c84e';X.fillRect(bx,by,Math.max(0,Math.round(bw*(c.fuel||0))),5);
   X.fillStyle='rgba(255,255,255,.35)';X.fillRect(bx,by,Math.max(0,Math.round(bw*(c.fuel||0))),2);
  }else if((c.logs||0)>=3){
   /* icono de encender encima */
   const hov=typeof mx!=='undefined'&&Math.hypot(mx-sx,my-(sy-30))<22;
   X.save();X.fillStyle=hov?'#f7ecd2':'#efe0bd';X.strokeStyle='#7a5a34';X.lineWidth=2;
   X.beginPath();X.arc(sx,sy-30,10,0,6.3);X.fill();X.stroke();X.restore();
   R(sx-3,sy-37,6,10,'#e8742c');R(sx-2,sy-34,4,7,'#ffd166');R(sx-1,sy-31,2,4,'#fff3b0');
   if(hov)_campSign(sx,sy-52,(typeof campfireHasFire==='function'&&campfireHasFire())?'ENCENDER':'No tienes fuentes de iluminación',!(typeof campfireHasFire==='function'&&campfireHasFire()));
  }else{
   _campSign(sx,sy-30,'TRONCOS: '+(c.logs||0)+' / 3',false);
  }
 }
}
function drawBeds(cx,cy){if(typeof placedBeds==='undefined'||typeof drawBedAt!=='function'||inCave)return;for(const b of placedBeds){const x=b.tx*T-cx,y=b.ty*T-cy;if(x<-80||x>VW+80||y<-80||y>VH+80)continue;const _bw=b.rot?32:64,_bh=b.rot?64:32;if(nearPlayer(b.tx*T+_bw/2,b.ty*T+_bh/2,2.6*T)||hoverAt(x+_bw/2,y+_bh/2,34))hoverRing(x+_bw/2,y+_bh-3,_bw/2+3,8);drawBedAt(b.tx,b.ty,b.rot,cx,cy,1)}}
function drawSleepingPlayer(cx,cy){const s=sleepSeq;if(!s)return;const b=s.bed;const x=Math.round(b.tx*T-cx),y=Math.round(b.ty*T-cy);const o=myChar;const open=sleepEyesOpen();const skin=o.skin,skinD=shade(skin,-.3),hair=o.hair;
 if(b.rot){R(x+9,y+6,14,13,skinD);R(x+10,y+7,12,11,skin);R(x+9,y+5,14,5,hair);if(open){R(x+13,y+12,2,2,'#141210');R(x+18,y+12,2,2,'#141210')}else{R(x+12,y+13,3,1,'#141210');R(x+18,y+13,3,1,'#141210')}R(x+14,y+16,5,2,'#8a5a38');R(x+8,y+20,16,7,o.shirt);R(x+5,y+26,22,34,'#8a4a3a');R(x+5,y+26,22,4,'#a05a48')}
 else{R(x+6,y+9,13,14,skinD);R(x+7,y+10,11,12,skin);R(x+5,y+9,5,14,hair);if(open){R(x+11,y+14,2,2,'#141210');R(x+15,y+14,2,2,'#141210')}else{R(x+10,y+15,3,1,'#141210');R(x+15,y+15,3,1,'#141210')}R(x+12,y+19,5,2,'#8a5a38');R(x+20,y+10,7,12,o.shirt);R(x+26,y+7,34,18,'#8a4a3a');R(x+26,y+7,4,18,'#a05a48')}}
function drawHoverHighlights(cx,cy){
 if(st!=='play'||dev!=='kb'||typeof mx==='undefined'||typeof buildTileAtMouse!=='function')return;
 if((typeof _mouseOverUI!=='undefined'&&_mouseOverUI)||invOpen||(typeof anyOverlayOpen==='function'?anyOverlayOpen():false))return;
 if((typeof buildMode!=='undefined'&&buildMode)||(typeof doorMode!=='undefined'&&doorMode)||(typeof floorMode!=='undefined'&&floorMode)||(typeof torchMode!=='undefined'&&torchMode)||(typeof torchSelected==='function'&&torchSelected())||(typeof bedMode!=='undefined'&&bedMode))return;
 /* Las antorchas YA PUESTAS no llevan anillo al pasar el ratón
    (orden de Stiven: una vez puesta, sin rayitas alrededor; la
    colocación directa 2026-12-11 ya no tiene icono ni anillo).
    Las precolocadas de la cueva conservan su anillo. */
 if(inCave&&typeof curTorches!=='undefined')for(const tc of curTorches){const txp=Math.round(tc.x-cx),typ=Math.round(tc.y-cy);if(hoverAt(txp,typ+4,20)){hoverRing(txp,typ+5,13,16);return}}
 /* Con la mano izquierda o derecha seleccionada (ranuras 1 y 2) no sale el
    selector de baldosa: estorba para minar y para usar las armas. Solo sale
    de la ranura 3 en adelante. El fantasma de colocación es otra cosa. */
 if(typeof sel!=='undefined'&&sel<2)return;
 const[tx,ty]=buildTileAtMouse();const t=M[ty]&&M[ty][tx];if(t===undefined)return;
 const hasFloor=typeof floorAt==='function'&&floorAt(tx,ty);
 if(!HOVER_TILES.has(t)&&!hasFloor)return;
 const x=Math.round(tx*T-cx),y=Math.round(ty*T-cy);
 glowLight(X,x+16,y+16,42,'255,240,190',.18);
 X.save();X.strokeStyle='rgba(255,243,208,.95)';X.lineWidth=2;X.strokeRect(x+1.5,y+1.5,T-3,T-3);X.restore();
}
/* Un árbol solo resplandece si se puede hacer algo con él: sacudirlo
   (tiene fruta lista) o talarlo (hacha equipada en la mano activa). */
function treeActionable(tx,ty){if(M[ty]&&(M[ty][tx]===100||M[ty][tx]===107))return false; /* manglar y arbol seco no se talan */ /* el manglar no se tala ni resplandece como talable */return fruitReady(tx,ty)||(typeof resinReady==='function'&&resinReady(tx,ty))||(typeof activeMeleeId==='function'&&['axe','hachaPiedra','hachaHierro','hachaAcero'].includes(activeMeleeId()))}
/* Reaparición de montoncitos: a las 24 h de juego (misma hora del día
   siguiente) y SOLO fuera del campo de visión: si el jugador está
   mirando el sitio cuando toca, espera a que se aleje. */
/* Revisión de montoncitos de superficie: js/respawn.js. */
function drawGatherNodes(cx,cy){
 if(inCave){drawCaveMines(cx,cy);drawCaveGather(cx,cy);return}
 if(inTestZone){drawCaveMines(cx,cy);drawTestZone(cx,cy);return}
 if(typeof gatherNodes==='undefined')return;
 let _nearNode=null,_nearD=2.4*T;
 for(const n of gatherNodes){const k=n.tx+','+n.ty;if(!respawnSurfaceGatherReady(n,k))continue;const d=Math.hypot(P.x-n.x,P.y-n.y);if(d<_nearD){_nearD=d;_nearNode=n}}
 for(const n of gatherNodes){
  const k=n.tx+','+n.ty;if(!respawnSurfaceGatherReady(n,k))continue;
  const x=Math.round(n.x-cx),y=Math.round(n.y-cy);if(x<-40||x>VW+40||y<-40||y>VH+40)continue;
  const hov=hoverAt(x,y,26);
  X.fillStyle='rgba(0,0,0,.22)';X.beginPath();X.ellipse(x,y+4,n.big?15:10,3,0,0,6.3);X.fill();
  if(n.kind==='piedra'){/* 3 variedades (2026-12-13): pequeña, mediana y
     mediana de otra forma; la variedad sale del tile, estable. */
   const v=(n.tx*31+n.ty*17)%3;
   if(v===0){R(x-6,y-3,7,5,'#7a7a72');R(x-6,y-3,7,2,'#9a9a92');R(x+2,y-1,5,4,'#6a6a62')}
   else if(v===1){R(x-8,y-4,9,7,'#7a7a72');R(x-8,y-4,9,2,'#9a9a92');R(x+1,y-2,7,6,'#6a6a62');R(x-5,y-7,6,4,'#8a8a82');R(x-5,y-7,6,1,'#a8a8a0')}
   else{R(x-9,y-2,8,5,'#6e6e66');R(x-9,y-2,8,2,'#8e8e86');R(x-1,y-6,10,8,'#7d7d74');R(x-1,y-6,10,2,'#a2a298');R(x+3,y-9,5,4,'#8a8a82')}
   if(n.big){R(x-4,y-11,11,7,'#8a8a82');R(x-4,y-11,11,2,'#a8a8a0')}}
  else if(n.kind==='marmol'){/* roca clara de mármol: más grande que la
     piedra normal, blanca grisácea con vetas */
   R(x-11,y-5,22,9,'#c9c9c2');R(x-11,y-5,22,3,'#e8e8e0');R(x-8,y-11,15,7,'#dcdcd2');R(x-8,y-11,15,2,'#f4f4ec');
   R(x-3,y-15,8,5,'#e2e2d8');R(x-3,y-15,8,2,'#fafaf2');
   X.strokeStyle='#9a9a92';X.lineWidth=1;X.beginPath();X.moveTo(x-9,y-2);X.lineTo(x-3,y-8);X.lineTo(x+2,y-4);X.moveTo(x+1,y-12);X.lineTo(x+5,y-6);X.stroke();
   R(x+7,y-3,3,2,'#f4f4ec');if(n.big){R(x+5,y-10,9,7,'#d2d2c8');R(x+5,y-10,9,2,'#eeeee4')}}
  else if(n.kind==='arena'){X.fillStyle='#c9a85e';X.beginPath();X.ellipse(x,y+1,14,6,0,0,6.3);X.fill();X.fillStyle='#e8d49a';X.beginPath();X.ellipse(x-2,y-3,9,5,0,0,6.3);X.fill();X.fillStyle='#f4e4ae';X.beginPath();X.ellipse(x-3,y-5,5,3,0,0,6.3);X.fill();R(x+5,y-2,3,2,'#fff0c0');R(x-9,y,2,2,'#fff0c0');if(n.big){X.fillStyle='#d9c27a';X.beginPath();X.ellipse(x+10,y+2,7,4,0,0,6.3);X.fill()}}
  else if(n.kind==='arcilla'){X.fillStyle='#7e4526';X.beginPath();X.ellipse(x,y+2,13,5,0,0,6.3);X.fill();R(x-11,y-3,22,6,'#9a5a3a');R(x-8,y-7,15,5,'#b06a44');R(x-4,y-10,8,4,'#c47a50');R(x-2,y-9,3,2,'#e0a878');R(x+6,y-4,3,2,'#8a4f30');if(n.big){R(x+4,y-9,9,6,'#a05f3c');R(x+6,y-11,5,3,'#c47a50')}}
  else if(n.kind==='cemento'){R(x-9,y-3,18,7,'#a8a8a2');R(x-6,y-7,12,5,'#bcbcb4');R(x-2,y-5,4,3,'#d0d0c8');if(n.big)R(x+3,y-10,8,6,'#b0b0a8')}
  else if(n.kind==='yesca'){R(x-11,y,22,4,'#7a6a30');R(x-8,y-4,16,5,'#a8944a');R(x-7,y-9,3,7,'#c9b86a');R(x-2,y-12,3,9,'#d8c87a');R(x+3,y-9,3,7,'#a8944a');R(x-4,y-6,3,3,'#e8d894');R(x+6,y-5,3,3,'#8a7a3a');if(n.big){R(x-13,y-5,3,6,'#8a7a3a');R(x+10,y-5,3,6,'#8a7a3a');R(x-1,y-15,3,5,'#e8d894')}}
  else if(n.kind==='paloMadera'){/* un solo palito delgado mediano, café oscuro, tumbado en diagonal */
   const a=((n.tx*31+n.ty*17)%8)/8*3.14159,dx2=Math.cos(a)*11,dy2=Math.sin(a)*4;
   X.strokeStyle='#3a2810';X.lineWidth=4;X.lineCap='round';X.beginPath();X.moveTo(x-dx2,y-dy2+1);X.lineTo(x+dx2,y+dy2+1);X.stroke();
   X.strokeStyle='#5e3c1e';X.lineWidth=2.6;X.beginPath();X.moveTo(x-dx2,y-dy2);X.lineTo(x+dx2,y+dy2);X.stroke();
   X.strokeStyle='#7a5a34';X.lineWidth=1.1;X.beginPath();X.moveTo(x-dx2,y-dy2-1);X.lineTo(x+dx2*.6,y+dy2*.6-1);X.stroke();
   R(x+dx2-1,y+dy2-1,2,2,'#d8b878');R(x-dx2*.2,y-dy2*.2-3,2,3,'#5e3c1e') /* ramita */}
  else if(n.kind==='fibra'){const v=(n.tx*7+n.ty*13)%4;
   /* Plantitas de fibra: verde lima claro con puntas crema, más altas y
      visibles que la hierba decorativa, sin romper la estética. */
   const g1=hov?'#8ad86a':'#6ab84e',g2=hov?'#b8ec8a':'#8ac86a',tip=hov?'#fff3b0':'#e8f0a0';
   if(v===0){R(x-8,y-9,3,10,g1);R(x-2,y-13,3,14,g2);R(x+4,y-9,3,10,g1);R(x-3,y-15,5,3,tip);R(x-6,y-5,3,3,g2);R(x+3,y-4,3,3,g2)}
   else if(v===1){R(x-10,y-4,20,5,'#4a7a38');R(x-6,y-10,4,7,g1);R(x+2,y-12,4,9,g2);R(x-2,y-8,4,4,tip);R(x+5,y-6,3,3,g2)}
   else if(v===2){R(x-2,y-14,3,15,g1);R(x-8,y-9,3,10,g2);R(x+5,y-9,3,10,g2);R(x-4,y-17,7,4,tip);R(x-9,y-12,3,3,g2);R(x+6,y-12,3,3,tip)}
   else{R(x-7,y-5,14,6,'#527a3a');R(x-5,y-11,3,7,g2);R(x+1,y-13,3,9,g1);R(x-1,y-9,3,3,tip);R(x+4,y-7,3,3,g2)}}
  if(hov||n===_nearNode)hoverRing(x,y+2,n.big?19:16,7);
  if(n.kind==='paloMadera'&&n===_nearNode&&Math.hypot(P.x-n.x,P.y-n.y)<52){const bob=Math.sin(Date.now()/220)*1.6;X.fillStyle='#efe0bd';X.fillRect(x-8,y-26+bob,16,16);X.strokeStyle='#6b4423';X.lineWidth=2;X.strokeRect(x-7,y-25+bob,14,14);X.fillStyle='#4a2f14';X.font='700 11px Oswald,sans-serif';X.textAlign='center';X.fillText('E',x,y-14+bob)}
 }
 if(typeof drawSurfaceMines==='function')drawSurfaceMines(cx,cy);
}
/* Minas de superficie (mini zonas, 2026-12-11): mismo dibujo que las de
   cueva, pero sobre surfaceMines. Se llama desde drawGatherNodes. */
function drawSurfaceMines(cx,cy){
 if(typeof surfaceMines==='undefined'||inCave||inTestZone)return;
 const COL={cobre:'#c87a3a',carbon:'#2a2a30',hierro:'#c8c8d0',plata:'#e8e8f4',acero:'#9ab0c4',oro:'#ffd166',cristal:'#9ad8e8',obsidiana:'#4a4a66'};
 for(const m of surfaceMines){
  if(typeof mineResLeft==='function'&&mineResLeft(m).r<=0)continue;
  const x=Math.round(m.x-cx),y=Math.round(m.y-cy);if(x<-50||x>VW+50||y<-50||y>VH+50)continue;
  X.fillStyle='rgba(0,0,0,.3)';X.beginPath();X.ellipse(x,y+5,16,4,0,0,6.3);X.fill();
  R(x-13,y-3,26,9,'#5a4a3a');R(x-10,y-8,20,7,'#6a5a46');R(x-6,y-12,12,6,'#7a6a52');
  const c=COL[m.type]||'#c8c8d0';
  R(x-8,y-7,5,4,c);R(x+3,y-5,4,3,c);R(x-2,y-11,4,3,c);
  if(hoverAt(x,y,30)){hoverRing(x,y+3,20,8);if(!(typeof mining!=='undefined'&&mining&&mining.mine===m)){X.save();X.translate(x,y-34);X.rotate(-0.5);X.fillStyle='#7a5a34';X.fillRect(-1.5,-8,3,16);X.fillStyle='#c8c8d0';X.fillRect(-8,-11,16,3);X.fillRect(-8,-11,2,5);X.fillRect(6,-11,2,5);X.restore()}}
 }
}
function drawCaveGather(cx,cy){if(typeof curGather==='undefined')return;let _nearCave=null,_nearCD=2.4*T;for(const n of curGather){const k='cave'+(curCave?curCave.idx:0)+':'+n.tx+','+n.ty;if(!respawnCaveGatherReady(k))continue;const d=Math.hypot(P.x-n.x,P.y-n.y);if(d<_nearCD){_nearCD=d;_nearCave=n}}for(const n of curGather){const k='cave'+(curCave?curCave.idx:0)+':'+n.tx+','+n.ty;if(!respawnCaveGatherReady(k))continue;const x=Math.round(n.x-cx),y=Math.round(n.y-cy);if(x<-50||x>VW+50||y<-50||y>VH+50)continue;if(n.kind==='piedra'){R(x-10,y-4,20,8,'#8a8a8a');R(x-7,y-9,12,6,'#a8a8a8');R(x-2,y-13,6,5,'#c8c8c8')}else if(n.kind==='arena'){R(x-11,y-3,22,6,'#d8c890');R(x-8,y-7,14,5,'#e8d8a0');R(x-4,y-10,7,4,'#f0e0b0')}else if(n.kind==='yesca'){R(x-11,y,22,4,'#7a6a30');R(x-8,y-4,16,5,'#a8944a');R(x-7,y-9,3,7,'#c9b86a');R(x-2,y-12,3,9,'#d8c87a');R(x+3,y-9,3,7,'#a8944a');R(x-4,y-6,3,3,'#e8d894')}else{R(x-10,y-3,20,7,'#b07850');R(x-7,y-8,12,6,'#c89068');R(x-3,y-12,6,5,'#d8a078')}if(hoverAt(x,y,30)||n===_nearCave)hoverRing(x,y+3,20,8)}}
function drawCaveMines(cx,cy){
 if(typeof curMines==='undefined')return;
 const COL={cobre:'#c87a3a',carbon:'#2a2a30',hierro:'#c8c8d0',plata:'#e8e8f4',acero:'#9ab0c4',oro:'#ffd166',cristal:'#9ad8e8',obsidiana:'#4a4a66'};
 for(const m of curMines){
  if(typeof mineResLeft==='function'&&mineResLeft(m).r<=0)continue;
  const x=Math.round(m.x-cx),y=Math.round(m.y-cy);if(x<-50||x>VW+50||y<-50||y>VH+50)continue;
  X.fillStyle='rgba(0,0,0,.3)';X.beginPath();X.ellipse(x,y+5,16,4,0,0,6.3);X.fill();
  R(x-13,y-3,26,9,'#5a4a3a');R(x-10,y-8,20,7,'#6a5a46');R(x-6,y-12,12,6,'#7a6a52');
  const c=COL[m.type]||'#c8c8d0';
  if(m.type==='cristal'){R(x-3,y-20,5,12,c);R(x+4,y-16,4,9,c);R(x-9,y-14,4,7,c);R(x-2,y-19,2,5,'#ffffff')}
  else if(m.type==='obsidiana'){R(x-8,y-9,7,6,c);R(x+2,y-7,6,5,c);R(x-3,y-13,5,4,'#6a6a8a')}
  else{R(x-8,y-7,5,4,c);R(x+3,y-5,4,3,c);R(x-2,y-11,4,3,c)}
  if(hoverAt(x,y,30)){hoverRing(x,y+3,20,8);if(!(typeof mining!=='undefined'&&mining&&mining.mine===m)){X.save();X.translate(x,y-34);X.rotate(-0.5);X.fillStyle='#7a5a34';X.fillRect(-1.5,-8,3,16);X.fillStyle='#c8c8d0';X.fillRect(-8,-11,16,3);X.fillRect(-8,-11,2,5);X.fillRect(6,-11,2,5);X.restore()}}
 }
 /* Cofres y llaves de cueva: también se resaltan con el cursor. */
 if(typeof curChests!=='undefined')for(const c of curChests){const x=Math.round(c.tx*T+16-cx),y=Math.round(c.ty*T+16-cy);if(x<-50||x>VW+50||y<-50||y>VH+50)continue;if(hoverAt(x,y,28))hoverRing(x,y+4,20,8)}
}
/* Zona de pruebas: carteles (E), nombre de cada especie y de cada mina. */
const TEST_TREE_LABEL={roble:'ROBLE',jacaranda:'JACARANDA',alamo:'ALAMO',abedul:'ABEDUL',pino:'PINO',cipres:'CIPRES',sauce:'SAUCE',manglar:'MANGLAR',palmera:'PALMERA',datilera:'DATILERA',platano:'PLATANERA',bambu:'BAMBU',ceiba:'CEIBA',caoba:'CAOBA',mezquite:'MEZQUITE',saguaro:'SAGUARO'};
const TEST_MINE_LABEL={cobre:'COBRE',carbon:'CARBON',hierro:'HIERRO',plata:'PLATA',acero:'ACERO',oro:'ORO',cristal:'CRISTAL',obsidiana:'OBSIDIANA'};
function drawTestZone(cx,cy){
 X.save();X.font='700 9px Oswald,sans-serif';X.textAlign='center';
 const label=(txt,x,y)=>{if(x<-60||x>VW+60||y<-20||y>VH+20)return;
  X.fillStyle='rgba(26,13,5,.75)';const w=X.measureText(txt).width+8;X.fillRect(x-w/2,y-8,w,12);
  X.fillStyle='#efe0bd';X.fillText(txt,x,y+1)};
 for(const k in testTreeSpecies){const[tx,ty]=k.split(',').map(Number);
  label(TEST_TREE_LABEL[testTreeSpecies[k]]||testTreeSpecies[k],tx*T+16-cx,ty*T+44-cy)}
 for(const m of curMines)label(TEST_MINE_LABEL[m.type]||m.type,m.x-cx,m.y+24-cy);
 for(const s of testSigns){const x=Math.round(s.tx*T+16-cx),y=Math.round(s.ty*T+16-cy);
  if(x<-70||x>VW+70||y<-70||y>VH+70)continue;
  R(x-2,y-2,4,16,'#6b4423');R(x-16,y-20,32,18,'#efe0bd');
  X.strokeStyle='#6b4423';X.lineWidth=2;X.strokeRect(x-15,y-19,30,16);
  X.fillStyle='#4a2f14';X.font='700 8px Oswald,sans-serif';X.fillText(s.label,x,y-8);
  X.font='700 9px Oswald,sans-serif';
  const near=P&&Math.hypot(P.x-(s.tx*T+16),P.y-(s.ty*T+16))<=56;
  if(near){X.fillStyle='#efe0bd';X.fillRect(x-9,y-44,18,18);
   X.strokeStyle='#6b4423';X.strokeRect(x-8,y-43,16,16);
   X.fillStyle='#4a2f14';X.font='700 12px Oswald,sans-serif';X.fillText('E',x,y-30);
   X.font='700 9px Oswald,sans-serif'}
  if(hoverAt(x,y-8,30))hoverRing(x,y+8,20,8)}
 X.restore();
}
function drawCaveRiverAnim(cx,cy){
 if(!inCave||!curCaveRiver)return;
 const PAL=[{foam:'#9fd0ee',hi:'#cfeaff'},{foam:'#d8f8e2',hi:'#eafff2'},{foam:'#d8fbf6',hi:'#eafffc'},{foam:'#e9e1ff',hi:'#f6f0ff'},{foam:'#eafcff',hi:'#ffffff'}];
 const pal=PAL[curTheme]||PAL[0];const pts=curCaveRiver.pts;const t=Date.now()/1000;
 X.save();X.lineCap='round';
 for(let i=1;i<pts.length-1;i++){
  const a=pts[i-1],b=pts[i+1];let vx=b[0]-a[0],vy=b[1]-a[1];const L=Math.hypot(vx,vy)||1;vx/=L;vy/=L;const nx=-vy,ny=vx;
  const f=pts[i];if(f[0]<cx-80||f[0]>cx+VW+80||f[1]<cy-80||f[1]>cy+VH+80)continue;
  const h1=caveNoise(i,(curCave?curCave.idx:0)*37+11,31);
  if(h1<.62){
   const off=(caveNoise(i,7,32)-.5)*f[2]*1.05;
   const ph=((t*26+i*37)%64)-32;
   const px=f[0]+nx*off+vx*ph-cx,py=f[1]+ny*off+vy*ph-cy;
   if(!caveRiverAt(px+cx,py+cy))continue;
   X.globalAlpha=.32+.3*caveNoise(i,7,33);X.strokeStyle=pal.foam;X.lineWidth=2;
   X.beginPath();X.moveTo(px-vx*11,py-vy*11);X.lineTo(px+vx*11,py+vy*11);X.stroke();
  }
  if(h1>.82){
   const off=(caveNoise(i,7,34)-.5)*f[2]*1.3;
   const px=f[0]+nx*off-cx,py=f[1]+ny*off-cy;
   if(!caveRiverAt(px+cx,py+cy))continue;
   X.globalAlpha=.25+.35*Math.abs(Math.sin(t*2.2+i));X.fillStyle=pal.hi;X.fillRect(px-2,py-1,4,2);
  }
 }
 if(curCaveRiver.fall&&pts.length>3){
  const a=pts[0],b=pts[2];let vx=b[0]-a[0],vy=b[1]-a[1];const L=Math.hypot(vx,vy)||1;vx/=L;vy/=L;const nx=-vy,ny=vx;
  const bx=a[0]+vx*10-cx,by=a[1]+vy*10-cy;
  if(bx>-120&&bx<VW+120&&by>-120&&by<VH+120){
   for(let k=-3;k<=3;k++){
    const ph=((t*90+k*23)%46);
    X.globalAlpha=.5;X.strokeStyle=pal.hi;X.lineWidth=3;
    X.beginPath();X.moveTo(bx+nx*k*7-vx*26,by+ny*k*7-vy*26);X.lineTo(bx+nx*k*7-vx*(26-ph),by+ny*k*7-vy*(26-ph));X.stroke();
   }
   X.globalAlpha=.55+.2*Math.sin(t*5);X.fillStyle=pal.foam;
   X.beginPath();X.ellipse(bx+vx*8,by+vy*8,20+3*Math.sin(t*4),9,Math.atan2(vy,vx),0,6.3);X.fill();
   for(let k=0;k<6;k++){
    const ph=((t*30+k*17)%30)/30;
    X.globalAlpha=.3*(1-ph);X.fillStyle=pal.hi;
    X.fillRect(bx+vx*6+nx*(k-2.5)*8,by+vy*6+ny*(k-2.5)*8-ph*14,3,3);
   }
  }
 }
 X.restore();X.globalAlpha=1;
}
/* Sombras de árboles según especie y hora (2026-12-08): antes era una
   elipse única de 17x4 horneada en el trozo del mapa, igual para todas
   las especies y cortada cuando el árbol caía en el borde del trozo.
   Ahora: un solo sprite suave cacheado (gradiente radial prerenderizado
   una vez) que se estira y desplaza según el sol; sin blur por frame,
   solo un drawImage escalado por árbol visible. Mañana sombra larga
   hacia el oeste, mediodía corta bajo la copa, tarde larga hacia el
   este, noche sin sombra marcada. */
const _treeShadowCache={};
function treeShadowSpr(r,stretch){
 const bucket=Math.round(stretch*4),key=r+'_'+bucket;
 let cv=_treeShadowCache[key];if(cv)return cv;
 const w=Math.ceil(r*2*(bucket/4)),hh=Math.max(8,Math.ceil(r*.95));
 cv=document.createElement('canvas');cv.width=w;cv.height=hh;const c=cv.getContext('2d');
 const g=c.createRadialGradient(w/2,hh/2,2,w/2,hh/2,w/2);
 g.addColorStop(0,'rgba(10,18,8,.85)');g.addColorStop(.55,'rgba(10,18,8,.5)');g.addColorStop(1,'rgba(10,18,8,0)');
 c.fillStyle=g;c.save();c.translate(w/2,hh/2);c.scale(1,hh/w);c.translate(-w/2,-hh/2);c.fillRect(0,hh/2-w/2,w,w);c.restore();
 _treeShadowCache[key]=cv;return cv}
const TREE_SHADOW_R={seco1:28,seco5:26,ceiba:36,roble:31,sauce:31,mezquite:30,jacaranda:30,palmera:30,datilera:30,platano:29,caoba:26,manglar:26,abedul:24,bambu:23,cipres:21,pino:21,alamo:20,saguaro:16};
function drawTreeShadows(trees,cx,cy){
 if(inCave||!trees.length)return;
 const h=(typeof inTestZone!=='undefined'&&inTestZone)?11:gameMin/60;
 const elev=Math.sin(Math.PI*(h-6)/12); /* 0 al amanecer/atardecer, 1 al mediodía */
 if(elev<=0.03)return; /* noche: sin sombra marcada */
 const t=Math.max(-1,Math.min(1,(h-12)/6));
 const dx=t*38,stretch=1+Math.abs(t)*1.05,alpha=.72*Math.pow(elev,.65);
 X.globalAlpha=alpha;
 for(const tr of trees){
  if(M[tr.ty][tr.tx]===100)continue; /* manglar en poza: reflejo en el agua, no sombra de tierra */
  const st=treeState[tr.tx+','+tr.ty];if(st&&st.falling)continue;
  const r=TREE_SHADOW_R[tr.sp]||28,spr=treeShadowSpr(r,stretch);
  X.drawImage(spr,Math.round(tr.x+dx-spr.width/2-cx),Math.round(tr.y+3-spr.height/2-cy));
 }
 X.globalAlpha=1;
}
let _camT=0;
function render(){
 shake*=.85;const ox=(Math.random()-.5)*shake,oy=(Math.random()-.5)*shake;
 /* Cámara suave (2026-12-09): antes camX/camY eran la posición
    exacta del personaje redondeada a píxel entero cada cuadro; a
    130+ FPS el personaje avanza <1 px por cuadro y el redondeo
    hacía saltar el mundo de píxel en píxel (lageo al chocar con
    un muro, vídeo de Stiven). Ahora la cámara persigue el objetivo
    con convergencia exponencial independiente de FPS y, si el
    personaje está bloqueado contra un muro, el objetivo no se
    mueve y la cámara se queda QUIETA. Saltos grandes (teleport,
    carga, entrar/salir de cueva) se pegan al instante. La sacudida
    (shake) sigue aplicándose aparte, sin tocar la simulación. */
 {const _tx2=Math.max(0,Math.min(MW*T-VW,P.x-VW/2)),_ty2=Math.max(0,Math.min(MH*T-VH,P.y-12-VH/2));
  const _dx=_tx2-camX,_dy=_ty2-camY;
  if(Math.abs(_dx)>VW*.6||Math.abs(_dy)>VH*.6){camX=_tx2;camY=_ty2}
  else{const _now=performance.now();const _dt=Math.min(.05,Math.max(0,(_now-(_camT||_now))/1000));_camT=_now;
   const _k=1-Math.exp(-14*_dt);
   camX+=_dx*_k;camY+=_dy*_k;
   if(Math.abs(_tx2-camX)<.05)camX=_tx2;
   if(Math.abs(_ty2-camY)<.05)camY=_ty2}}
 const cx=Math.round(camX+ox),cy=Math.round(camY+oy);const _pon=(typeof _perf!=='undefined'&&_perf.on);let _t0=0;if(_pon)_t0=performance.now();drawMapChunks(cx,cy);if(_pon)_perf.sec.chunks=performance.now()-_t0;drawDecals(cx,cy);if(typeof drawPuddles==='function')drawPuddles(cx,cy);if(typeof drawLeaves==='function')drawLeaves(cx,cy,true); /* hojas en el suelo: capa suelo, DEBAJO de personaje/zombis (2026-12-12) */if(typeof drawCaveDrips==='function')drawCaveDrips(cx,cy,true); /* goteo cueva: sombra y ondita en capa suelo */if(typeof drawDynamiteGround==='function')drawDynamiteGround(); /* dinamita: capa suelo, antes que personaje/zombis (2026-12-10) */if(typeof drawWallFire==='function')drawWallFire(cx,cy);const lx=P.x-cx,ly=P.y-12-cy;
 /* Espuma y olas de playa (muestra 2026-12-14): capa suelo, antes que personaje/zombis. */
 if(_pon)_t0=performance.now();
 drawSeaFoam(cx,cy);
 if(_pon)_perf.sec.foam=performance.now()-_t0;
 drawWaterShimmer(cx,cy);drawCaveRiverAnim(cx,cy);
 for(const L of Limbs)drawLimb(L,cx,cy); /* mutilados SIEMPRE en capa de abajo: sobre el suelo, bajo nodos, objetos Y-sort, personaje y zombis (Stiven 2026-12-10) */for(const cp of (typeof corpses!=='undefined'?corpses:[]))drawZombieCorpse(cp,cx,cy);
 drawGatherNodes(cx,cy);
if(typeof drawMeteorCraters==='function')drawMeteorCraters(cx,cy); /* cráter: capa suelo; la roca va en drawables por profundidad */drawBeds(cx,cy);drawLavabos(cx,cy);if(typeof drawCampfires==='function')drawCampfires(cx,cy);if(typeof trapoMode!=='undefined'&&trapoMode&&st==='play'){R(mx-9,my-6,18,12,'#e8e4da');R(mx-9,my-6,18,3,'#f7f4ec');R(mx-9,my+3,18,3,'#c9c4b8')}if(typeof sleepSeq!=='undefined'&&sleepSeq&&sleepSeq.phase!=='walk')drawSleepingPlayer(cx,cy);
 /* Ondas del estanque: anillos que se expanden y se desvanecen. */
 _E.length=0;_E.push(P);for(let i=0;i<Z.length;i++)_E.push(Z[i]);const E=_E.sort((a,b)=>a.y-b.y);
 const tufts=collectTufts(cx,cy);let ti=0;
 /* Árboles con orden de profundidad: se dibujan por su Y base junto
    a las entidades; detrás del árbol, la copa oculta al personaje. */
 const trees=collectTrees(cx,cy);let tri=0;
 drawTreeShadows(trees,cx,cy);
 const walls=_walls;walls.length=0;const ruinProps=[];{const x0=Math.max(0,Math.floor(cx/T)-1),x1=Math.min(MW-1,Math.ceil((cx+VW)/T)+1),y0=Math.max(0,Math.floor(cy/T)-1),y1=Math.min(MH-1,Math.ceil((cy+VH)/T)+1);for(let ty=y0;ty<=y1;ty++)for(let tx=x0;tx<=x1;tx++){const _t=M[ty][tx];if(_t===90||_t===92||_t===93){let w=_wallPool[walls.length];if(!w){w={tx:0,ty:0,y:0};_wallPool[walls.length]=w}w.tx=tx;w.ty=ty;w.y=(ty+1)*T;walls.push(w)}else if(_t===25||_t===26||_t===27||(_t>=101&&_t<=106)||_t===121||_t===123||_t===124||(typeof inBunker!=='undefined'&&inBunker&&(_t===112||_t===113||_t===115||_t===116||_t===117||_t===120||_t===125||_t===126)))ruinProps.push({tx:tx,ty:ty})}}walls.sort((a,b)=>a.y-b.y);let wi=0;
 /* Props sólidos de ruinas (muro 25, columna 26, estatua 27, botín
    101-107): están horneados en el chunk, así que el sprite se dibujaba
    ENCIMA y parecía traspasarlos/pararse sobre ellos. Se redibujan en
    orden de profundidad por su base, igual que muros y mesa: detrás
    del murito el personaje queda tapado, delante se ve completo. La
    colisión ya era sólida (sol(): t>=2); lo que fallaba era el orden. */
 const drawRuinProp=(tx,ty)=>{const _t=M[ty][tx],_fence=_t===121||_t===123||_t===124,_tall=_fence?42:(typeof inBunker!=='undefined'&&inBunker&&_t===116?16:0);X.save();X.translate(-cx,-cy);X.beginPath();X.rect(tx*T,ty*T-_tall,T,T+_tall);X.clip();const _mc=mc;mc=X;if(_fence&&typeof paintFenceTile==='function')paintFenceTile(tx,ty);else if(typeof inBunker!=='undefined'&&inBunker)paintBunkerTile(tx,ty);else paintObject(tx,ty);mc=_mc;X.restore()};
 const drawTree=(tr)=>{const st=treeState[tr.tx+','+tr.ty];const spr=treeSprite(tr.sp);
  if(st&&st.falling){X.save();X.translate(Math.round(tr.x-cx),Math.round(tr.y-cy));X.rotate(st.dir*st.ang);
   if(st.disT!==undefined&&st.disT>=0){const q=Math.min(1,st.disT/1.15),anim=st.fallAnim||0;
    /* Desintegración progresiva en pedacitos antes de desaparecer:
       1 = franjas que se separan, 2 = bloques/píxeles que se apagan
       salpicando, 3 = la copa se separa del tronco y el tronco se
       desmorona. La variante se elige al azar (en la zona de pruebas
       rotan en orden). */
    if(anim===0){for(let y0=0;y0<176;y0+=8){const hsh=((y0*37+tr.tx*13+tr.ty*7)%100)/100;
      if(hsh<q*0.85)continue;const off=st.dir*q*q*(30+(176-y0)*0.55)+Math.sin(y0*.7+q*9)*q*7;
      X.globalAlpha=Math.max(0,1-q*0.9);X.drawImage(spr,0,y0,160,8,-80+off,-160+y0-q*(176-y0)*0.16,160,8)}}
    else if(anim===1){for(let by=0;by<176;by+=11)for(let bx=0;bx<160;bx+=11){
      const hsh=(((bx*31+by*57+tr.tx*17+tr.ty*11)%100)+100)%100/100;
      if(hsh<q*1.02)continue;const dx=(bx-80)/80,dy=(by-88)/88;
      X.globalAlpha=Math.max(0,1-q*0.75);
      X.drawImage(spr,bx,by,11,11,-80+bx+dx*q*q*34,-160+by+dy*q*q*22-q*10,11,11)}}
    else{X.globalAlpha=Math.max(0,1-q*0.95);
     X.save();X.translate(st.dir*q*q*52,-q*20);X.rotate(st.dir*q*0.35);
     X.drawImage(spr,0,0,160,98,-80,-160,160,98);X.restore();
     const sy2=Math.max(0.12,1-q*0.85);
     X.drawImage(spr,0,98,160,78,-80,-62+(1-sy2)*78,160,78*sy2)}
    X.globalAlpha=1}
   else X.drawImage(spr,-80,-160);
   X.restore();return}
  const sh=st&&st.shake>0?Math.round(Math.sin(performance.now()/28)*st.shake*6):0;
  const enPoza=M[tr.ty][tr.tx]===100;
  if(enPoza){/* reflejo/sombra del manglar sobre el agua morada */
   const rx=Math.round(tr.x-cx)+sh,ry=Math.round(tr.y-cy);
   X.fillStyle='rgba(46,26,74,0.38)';X.beginPath();X.ellipse(rx,ry+3,34,8,0,0,6.3);X.fill();
   X.fillStyle='rgba(46,26,74,0.22)';X.beginPath();X.ellipse(rx,ry+8,24,5,0,0,6.3);X.fill();
   X.fillStyle='rgba(190,150,230,0.20)';
   for(let k=0;k<4;k++)X.fillRect(rx-22+k*13+((hsU(tr.tx,tr.ty,3100+k)*6)|0),ry+5+k*3,7,1)}
  X.drawImage(spr,Math.round(tr.x-80-cx)+sh,Math.round(tr.y-160-cy)+(enPoza?3:0)); /* hundido 3px: raíces en el agua */
  if(enPoza){/* lámina de agua semitransparente sobre la base de las
     raíces + onditas/espuma animadas: se lee parcialmente sumergido */
   const rx=Math.round(tr.x-cx)+sh,ry=Math.round(tr.y-cy)+3;
   const tt2=Date.now()/1000,ph=hsU(tr.tx,tr.ty,3200)*6.283;
   X.fillStyle='rgba(106,74,138,0.34)';
   X.beginPath();X.ellipse(rx,ry-2,33,9,0,0,6.3);X.fill();
   X.fillStyle='rgba(140,100,180,0.30)';
   X.beginPath();X.ellipse(rx,ry-4,30,7,0,0,6.3);X.fill();
   X.strokeStyle='rgba(216,180,255,0.75)';X.lineWidth=1.6;
   for(let k=0;k<3;k++){
    const rr2=15+k*9+Math.sin(tt2*1.7+ph+k*1.4)*2.2;
    X.globalAlpha=.34+.26*Math.sin(tt2*1.7+ph+k*1.4);
    X.beginPath();X.ellipse(rx,ry-1,rr2,rr2*.26,0,.15,Math.PI-.15);X.stroke();
    X.beginPath();X.ellipse(rx,ry-1,rr2,rr2*.26,0,Math.PI+.15,6.13);X.stroke()}
   X.globalAlpha=1;
   X.fillStyle='rgba(240,225,255,0.85)';
   for(let k=0;k<7;k++){const a=ph+k*.9+Math.sin(tt2*1.3+k)*.08;
    X.fillRect(Math.round(rx+Math.cos(a)*(24+((k*7)%9))),Math.round(ry-1+Math.sin(a)*6),3,1)}}
  if(M[tr.ty][tr.tx]!==33&&treeActionable(tr.tx,tr.ty)){const sx=Math.round(tr.x-cx),sy=Math.round(tr.y-cy);if(typeof mx!=='undefined'&&mx>sx-55&&mx<sx+55&&my>sy-150&&my<sy+4)hoverRing(sx,sy-2,27,8)}
  if(fruitReady(tr.tx,tr.ty)){const fc=FRUIT_COLOR[fruitOf(tr.tx,tr.ty)];X.fillStyle=fc;const bx=Math.round(tr.x-cx)+sh,by=Math.round(tr.y-49-cy); /* 82*86/144: la fruta sigue la copa al 60% */if(tr.sp==='jacaranda'){X.fillRect(bx-2,by-6,6,6);X.fillRect(bx+13,by+8,6,6)}else{X.fillRect(bx-13,by,6,6);X.fillRect(bx+8,by+6,6,6);X.fillRect(bx-3,by-7,6,6)}X.fillStyle='#ffffff';X.fillRect(bx-12,by+1,2,2);X.fillRect(bx-2,by-6,2,2)}
  if(typeof resinReady==='function'&&resinReady(tr.tx,tr.ty)){const bx=Math.round(tr.x-cx)+sh,by=Math.round(tr.y-cy);
   /* Resina lista (corrección 2026-12-13): solo 2 gotitas en pino/ciprés
      (dan x2) y 1 en mezquite/álamo/abedul (dan x1). Un poco más grandes
      y claras que antes para leerse con tan pocas, sin tapar el tronco. */
   const drops=(typeof resinOf==='function'&&resinOf(tr.tx,tr.ty)>=2)?[[-3,-25],[3,-13]]:[[0,-19]];
   for(let di=0;di<drops.length;di++){const dx=bx+drops[di][0],dy=by+drops[di][1];
    X.fillStyle='#8a4308';X.fillRect(dx-3,dy-1,6,9);X.fillRect(dx-2,dy-4,4,4);
    X.fillStyle='#e07b16';X.fillRect(dx-2,dy,4,7);X.fillStyle='#f5a623';X.fillRect(dx-2,dy,4,4);
    X.fillStyle='#ffc93c';X.fillRect(dx-1,dy-3,2,5);X.fillStyle='#fff7c2';X.fillRect(dx-1,dy,2,3)}}};
 for(const lg of leafGround){const lx=Math.round(lg.x-cx),ly=Math.round(lg.y-cy);if(lx<-8||ly<-8||lx>VW+8||ly>VH+8)continue;if(typeof floorAt==='function'&&floorAt(Math.floor(lg.x/T),Math.floor(lg.y/T)))continue;X.globalAlpha=Math.min(1,lg.l);X.fillStyle=lg.c;X.fillRect(lx,ly,3,2);X.globalAlpha=1}
 const drawables=_drawables;drawables.length=0;for(const e of E){let sy=e.y+22;const ftx=Math.floor(e.x/T),fty=Math.floor((e.y+14)/T);if(M[fty]&&(M[fty][ftx]===90||M[fty][ftx]===92)){if(e.y<fty*T+12)sy=Math.min(sy,fty*T+10);else sy=Math.max(sy,(fty+1)*T+1)}let d=_drawPool[drawables.length];if(!d){d={sy:0,e:null,ob:null};_drawPool[drawables.length]=d}d.sy=sy;d.e=e;d.ob=null;d.wb=null;d.furn=0;d.prop=null;d.storage=null;drawables.push(d)}for(const pk of Pk){let d=_drawPool[drawables.length];if(!d){d={sy:0,e:null,ob:null};_drawPool[drawables.length]=d}if(!d.ob)d.ob={y:0,pk:null,lp:null};d.sy=pk.y+6;d.e=null;d.wb=null;d.prop=null;d.ob.y=pk.y;d.ob.pk=pk;d.ob.lp=null;d.furn=0;drawables.push(d)}for(const lp of (inCave?[]:logPiles)){let d=_drawPool[drawables.length];if(!d){d={sy:0,e:null,ob:null};_drawPool[drawables.length]=d}if(!d.ob)d.ob={y:0,pk:null,lp:null};d.sy=lp.y+6;d.e=null;d.wb=null;d.prop=null;d.ob.y=lp.y;d.ob.pk=null;d.ob.lp=lp;drawables.push(d)}if(typeof placedWorkbenches!=='undefined'&&!inCave)for(const wb of placedWorkbenches){let d=_drawPool[drawables.length];if(!d){d={sy:0,e:null,ob:null,wb:null};_drawPool[drawables.length]=d}d.sy=(wb.ty+1)*T;d.e=null;d.ob=null;d.wb=wb;d.furn=0;d.prop=null;d.storage=null;drawables.push(d)}if(typeof placedFurnaces!=='undefined'&&!inCave)for(const fu of placedFurnaces){let d=_drawPool[drawables.length];if(!d){d={sy:0,e:null,ob:null,wb:null};_drawPool[drawables.length]=d}d.sy=(fu.ty+1)*T;d.e=null;d.ob=null;d.wb=fu;d.furn=1;d.prop=null;d.storage=null;drawables.push(d)}if(typeof placedStorage!=='undefined'&&!inCave)for(const stg of placedStorage){let d=_drawPool[drawables.length];if(!d){d={sy:0,e:null,ob:null};_drawPool[drawables.length]=d}d.sy=(stg.ty+1)*T;d.e=null;d.ob=null;d.wb=null;d.furn=0;d.prop=null;d.storage=stg;drawables.push(d)}for(const rp of ruinProps){let d=_drawPool[drawables.length];if(!d){d={sy:0,e:null,ob:null};_drawPool[drawables.length]=d}d.sy=(rp.ty+1)*T;d.e=null;d.ob=null;d.wb=null;d.prop=rp;d.storage=null;drawables.push(d)}if(!inCave&&typeof bunker!=='undefined'&&bunker&&(bunker.x+bunker.w)*T-cx>-60&&bunker.x*T-cx<VW+60&&(bunker.y+bunker.h)*T-cy>-60&&bunker.y*T-cy<VH+60)drawables.push({sy:(bunker.y+bunker.h)*T,bk:1});
 /* Roca del meteorito en orden de profundidad (2026-12-13, captura de
    Stiven: tapaba la cabeza del jugador estando al sur). CAUSA RAÍZ:
    se dibujaba en dos pasadas comparando solo con P.y y con el umbral
    m.y+d*T*.55, el DOBLE de la base real de la roca (baseY=m.y+r*.55
    con r=d*T/2): en toda la banda sur de ~r*.55 px la roca se pintaba
    DESPUÉS del jugador y le cortaba la cabeza en su base recta; y los
    zombis ni entraban en la comparación. Ahora la roca es un drawable
    más, ordenado por su base sur contra los pies de cada entidad
    (sy=e.y+22): al sur de la roca el personaje se ve COMPLETO delante,
    al norte queda detrás, y lo mismo vale para cada zombi. */
 if(!inCave&&typeof placedFlags!=='undefined')for(const _fl of placedFlags)drawables.push({sy:(_fl.ty+1)*T,flag:_fl});if(!inCave&&typeof placedMeteors!=='undefined')for(const _mt of placedMeteors){const _r=_mt.d*T/2;if(_mt.x+_r*1.4>cx&&_mt.x-_r*1.4<cx+VW&&_mt.y+_r*1.2>cy&&_mt.y-_r*1.6<cy+VH)drawables.push({sy:_mt.y+_r*.55,meteor:_mt})}drawables.sort((a,b)=>a.sy-b.sy);for(const d of drawables){while(wi<walls.length&&walls[wi].y<=d.sy){drawWallFront(walls[wi].tx,walls[wi].ty);wi++}if(d.prop||d.bk){while(ti<tufts.length&&tufts[ti].y<=d.sy){drawTuft(tufts[ti],cx,cy);ti++}} /* hierba detrás de la reja/edificio no la tapa; la de delante se dibuja después y tapa la base */if(d.flag){while(ti<tufts.length&&tufts[ti].y<=d.sy){drawTuft(tufts[ti],cx,cy);ti++}const _fx=Math.round(d.flag.tx*T+16-cx),_fy=Math.round(d.flag.ty*T+26-cy);if(nearPlayer(d.flag.tx*T+16,d.flag.ty*T+16)||hoverAt(_fx,_fy-14,30))hoverRing(_fx,_fy+2,17,7);drawFlagAt(_fx,_fy,d.flag.color||0,1);continue}if(d.meteor){while(ti<tufts.length&&tufts[ti].y<=d.sy){drawTuft(tufts[ti],cx,cy);ti++}while(tri<trees.length&&trees[tri].y<=d.sy){drawTree(trees[tri]);tri++}drawMeteorRock(d.meteor,cx,cy);continue}if(d.bk){drawBunkerExterior(cx,cy);continue}if(d.prop){drawRuinProp(d.prop.tx,d.prop.ty);continue}if(d.storage){drawStorageAt(d.storage.tx,d.storage.ty,cx,cy,1,d.storage);continue}if(d.wb){if(d.furn)drawFurnaceAt(d.wb.tx,d.wb.ty,cx,cy,1,d.wb);else drawWorkbenchAt(d.wb.tx,d.wb.ty,cx,cy,1);continue}if(d.ob){drawObj(d.ob);continue}const e=d.e;while(ti<tufts.length&&tufts[ti].y<=e.y){drawTuft(tufts[ti],cx,cy);ti++}
  while(tri<trees.length&&trees[tri].y<=e.y){drawTree(trees[tri]);tri++}
  const sx=Math.round(e.x-cx),sy=Math.round(e.y-cy);
  if(e===P){if(P.dead)drawCorpse(sx,sy);else if(typeof sleepSeq!=='undefined'&&sleepSeq&&sleepSeq.phase!=='walk'){}else{const _isW=id=>typeof isWeaponId==='function'&&isWeaponId(id);const _gHand=(hotbar[activeHand]&&_isW(hotbar[activeHand].id))?activeHand:hotbar.findIndex(s=>s&&_isW(s.id));const _gWi=_gHand>=0&&typeof hbWi==='function'?hbWi(hotbar[_gHand].id):P.wi;person(P,sx,sy,{...myChar,dir8:P.dir8,lean:P.faceLean,squash:P.faceSq,gun:_gHand>=0?1:0,a:(typeof wallRepairProc!=='undefined'&&wallRepairProc)?Math.atan2(wallRepairProc.ty*T+16-P.y,wallRepairProc.tx*T+16-P.x):aim,repair:(typeof wallRepairProc!=='undefined'&&wallRepairProc)?{hand:wallRepairProc.hand,ph:((performance.now()-wallRepairProc.t0)/450)%1,dx:(wallRepairProc.tx*T+16-P.x)/(Math.hypot(wallRepairProc.tx*T+16-P.x,wallRepairProc.ty*T+16-P.y)||1),dy:(wallRepairProc.ty*T+16-P.y)/(Math.hypot(wallRepairProc.tx*T+16-P.x,wallRepairProc.ty*T+16-P.y)||1)}:null,lampHand:(hotbar[0]&&hotbar[0].id==='lamp')?0:(hotbar[1]&&hotbar[1].id==='lamp')?1:-1,torchHand:(hotbar[0]&&hotbar[0].id==='antorcha')?0:(hotbar[1]&&hotbar[1].id==='antorcha')?1:-1,tool0:hotbar[0]?hotbar[0].id:null,tool1:hotbar[1]?hotbar[1].id:null,gunHand:_gHand,armor:P.arm,hit:P.hu>0,pl:1,run:P.runF||0,rec:P.rec||0,rlp:P.rl>0?1-P.rl/(P.rlTot||1):-1,wi:_gWi,mvx:P.mvx||0,hurt:P.hurtT>0?P.hurtT/.35:0,hurtX:P.hurtX||0,idle:(!P.mvx&&!P.mvy&&!P.mining)?1:0,t:performance.now()/1000,use:P.useT>0?1-P.useT/(P.useKind==='repair'?6:P.useKind==='chest'?.6:P.useKind==='med'?.5:P.useKind==='swap'?.35:.3):-1,useKind:P.useKind||'',mining:P.mining?P.mining.ph:undefined,mineDx:(typeof mining!=='undefined'&&mining)?(mining.mine.x-camX-sx)/0.75:undefined,mineDy:(typeof mining!=='undefined'&&mining)?(mining.mine.y-camY-sy)/0.75:undefined,axeT:(typeof P._axeT0==='number')?(performance.now()-P._axeT0)/1000:-1,axeId:P._axeId||null,knifeT:(typeof P._knifeT0==='number')?(performance.now()-P._knifeT0)/1000:-1,knifeId:P._knifeId||null,knifeHand:(P._knifeHand===0?0:1),knifeAim:(typeof P._knifeAim==='number'?P._knifeAim:aim),activeHand:activeHand})}} 
  else if(e.t===1)runner(e,sx,sy);else if(e.t===2)bloater(e,sx,sy);else if(e.t===3)tank(e,sx,sy);else if(e.t===5)boss(e,sx,sy);else if(e.t===4)spitter(e,sx,sy);else if(e.t===6)explosive(e,sx,sy);else drawZombieNormalVariante(X,sx,sy,1,e,e.variante||(e.variante=1+Math.floor(Math.random()*6)));if(e.burnT>0){/* Llama por fases (2026-12-11): solo el zombi; el jugador
   ardiendo sigue con la llama de siempre (x1, sin fases). */
   const _bs=e===P?1:(e.t===3||e.t===5?1.35:1),_ph=e===P?1:(e.burnPhase===1?.55:e.burnPhase===3?1.22:1);drawBurnFlames(sx,sy,_bs*_ph,e.x)}}
 while(ti<tufts.length){drawTuft(tufts[ti],cx,cy);ti++}
 while(tri<trees.length){drawTree(trees[tri]);tri++}while(wi<walls.length){drawWallFront(walls[wi].tx,walls[wi].ty);wi++}
 function drawObj(ob){if(ob.lp){const lp=ob.lp,lx=Math.round(lp.x-cx),ly=Math.round(lp.y-cy);if(lx<-40||ly<-40||lx>VW+40||ly>VH+40)return;if(hoverAt(lx,ly,26))hoverRing(lx,ly+3,22,8);const wc=TREE_WOOD[lp.sp]||'#6b4423';X.fillStyle='rgba(0,0,0,.25)';X.beginPath();X.ellipse(lx,ly+4,20,4,0,0,6.3);X.fill();for(let i=0;i<lp.n;i++){const ox=(i%3-1)*13,oy=(i<3?0:-6);X.fillStyle=wc;X.fillRect(lx+ox-7,ly+oy-3,14,6);X.fillStyle='#e8d8b0';X.fillRect(lx+ox-9,ly+oy-4,4,8);X.fillStyle=wc;X.fillRect(lx+ox-8,ly+oy-1,2,2)}if(lp.sticks>0){/* un solo palo delgado visible entre los troncos (da 3-4) */X.save();X.translate(lx+2,ly+8);X.rotate(-.18);X.fillStyle='#4e3418';X.fillRect(-14,-2,28,4);X.fillStyle='#7a5a34';X.fillRect(-14,-2,28,2);X.fillStyle='#d8b878';X.fillRect(12,-2,3,4);X.restore()}return}const pk=ob.pk;const px=Math.round(pk.x-cx),py=Math.round(pk.y-cy);
  if(pk.kind==='hp'||pk.kind==='med2'){R(px-5,py-5,10,10,'#f0f0f0');R(px-5,py-5,10,2,'#ffffff');R(px-5,py+3,10,2,'#b8b8b8');R(px-1,py-3,2,6,'#1e7a1e');R(px-3,py-1,6,2,'#1e7a1e');R(px-1,py-3,2,2,'#2a9a2a');if(pk.kind==='med2'){R(px-5,py-7,10,2,'#d9b13b')}}
  else if(pk.kind==='arm'){R(px-5,py-6,10,9,'#5a6a7a');R(px-5,py-6,10,2,'#8a9aab');R(px-1,py-4,2,6,'#d9b13b');R(px-5,py+3,10,2,'#3a4a5a')}
  else if(pk.kind==='lamp'){R(px-4,py-3,8,7,'#3a3a42');R(px-4,py-3,8,2,'#5a5a62');R(px-2,py-6,4,3,'#8a8a8a');R(px-2,py-1,4,3,'#ffd166');R(px-1,py,2,1,'#fff3b0')}
  else if(pk.kind==='boots'){R(px-6,py-2,5,6,'#7a4a21');R(px-6,py+2,7,2,'#4a2a10');R(px+1,py-2,5,6,'#7a4a21');R(px+1,py+2,7,2,'#4a2a10');R(px-6,py-2,5,1,'#a8763a');R(px+1,py-2,5,1,'#a8763a')}
  else if(pk.kind==='coffee'){R(px-3,py-5,6,10,'#2a5a3a');R(px-3,py-5,6,2,'#4a8a5a');R(px-2,py-7,4,2,'#8a8a8a');R(px-1,py-2,2,4,'#d9b13b')}
  else if(pk.kind==='res'){if(pk.id==='resina'){X.fillStyle='rgba(0,0,0,.25)';X.beginPath();X.ellipse(px,py+4,13,3.5,0,0,6.3);X.fill();R(px-10,py-2,20,7,'#b85e14');R(px-7,py-6,14,6,'#d97c1e');R(px-4,py-10,8,6,'#e89a2a');R(px-2,py-13,4,5,'#f5b83a');R(px-5,py-4,3,3,'#ffd166');R(px+4,py-1,3,2,'#ffd166');R(px-1,py-11,2,2,'#fff3b0');if(Math.hypot(P.x-pk.x,P.y-pk.y)<2.4*T)hoverRing(px,py+3,16,7)}else if(pk.id==='log'){R(px-9,py-3,18,5,'#8a5f30');R(px-9,py+3,18,5,'#6b4423');R(px-9,py-3,4,5,'#d8b078');R(px+5,py+3,4,5,'#d8b078')}else if(typeof FRUIT_COLOR!=='undefined'&&FRUIT_COLOR[pk.id]){const fc=FRUIT_COLOR[pk.id];X.fillStyle='rgba(0,0,0,.25)';X.beginPath();X.ellipse(px,py+5,8,3,0,0,6.3);X.fill();R(px-6,py-5,12,10,fc);R(px-4,py-7,8,12,fc);R(px-6,py+3,12,2,'rgba(0,0,0,.25)');R(px-1,py-10,2,4,'#5a3a1a');R(px+1,py-10,5,3,'#3f7a2e');R(px-4,py-4,3,3,'#ffffff')}else{R(px-8,py-4,16,10,'#5a5a62');R(px-5,py-7,10,4,'#9a9aa6');if(pk.id==='menaCobre'){R(px-4,py-1,4,3,'#c87a3a');R(px+3,py+2,3,3,'#e89a5a')}else{R(px-3,py-1,4,3,'#9a9aa6')}}if(pk.id==='log'){X.save();X.font='700 8px Oswald,sans-serif';X.textAlign='center';X.fillStyle='#fff3d0';X.strokeStyle='rgba(26,13,5,.85)';X.lineWidth=3;X.strokeText('x'+(pk.n||1),px,py+16);X.fillText('x'+(pk.n||1),px,py+16);X.restore()}} /* piedritas/minerales sin «x1» (2026-12-12) */
  else if(pk.kind==='ammo'){R(px-2,py-5,4,9,'#d9b13b');R(px-2,py-5,1,9,'#ffe9a0');R(px-1,py-7,2,2,'#8a8a8a');R(px-2,py+4,4,2,'#7a5a0a')}
  else{R(px-6,py-4,12,8,'#4a9a4a');R(px-6,py-4,12,2,'#6aba6a');R(px-6,py+2,12,2,'#2a5a2a');R(px-2,py-2,4,4,'#ffd166');R(px-2,py-2,4,1,'#fff3b0')}if(hoverAt(px,py,22))hoverRing(px,py+3,15,6)}
 for(const s of Sp){const sx=Math.round(s.x-cx),sy=Math.round(s.y-cy);
  disc(X,sx-Math.round(s.vx*.03),sy-Math.round(s.vy*.03),2,'rgba(122,184,58,.5)');disc(X,sx-Math.round(s.vx*.06),sy-Math.round(s.vy*.06),1,'rgba(122,184,58,.35)');
  disc(X,sx,sy,5,'rgba(122,184,58,.35)');disc(X,sx,sy,4,'#7ab83a');disc(X,sx,sy,2,'#c8f05a');R(sx-1,sy-1,2,2,'#e8ffb0')}
 for(const o of Bo){const ox2=Math.round(o.x-cx),oy2=Math.round(o.y-cy);disc(X,ox2,oy2,12,'rgba(232,116,44,.30)');disc(X,ox2,oy2,9,'#e8742c');disc(X,ox2,oy2,5,'#ffd166');R(ox2-2,oy2-2,4,4,'#fff3b0')}
 for(const b of Bu){if(b.boom>0){drawRocketBullet(b,cx,cy);continue}const bx=b.x-cx,by=b.y-cy,tx=bx-b.vx*.02,ty=by-b.vy*.02;Ln(bx,by,tx,ty,'#ffe9a0',2);Ln(bx,by,tx,ty,'#ffffff',1)}
 if(typeof drawPuddleFx==='function')drawPuddleFx(cx,cy);if(typeof drawCaveDrips==='function')drawCaveDrips(cx,cy,false); /* gota en el aire, encima del personaje */if(typeof drawMeteorFall==='function')drawMeteorFall(cx,cy);if(typeof drawLeaves==='function')drawLeaves(cx,cy,false); /* hojas en el aire: ENCIMA de personaje/zombis */for(const p of Pa){const px=Math.round(p.x-cx),py=Math.round(p.y-cy);if(p.k==='p')R(px-1,py,3,1,'rgba(190,214,222,.35)');else if(p.k==='c')R(px-1,py,2,1,'#d9b13b');else if(p.k==='f')drawFlameParticle(p,px,py);else if(p.k==='g'){Ln(px,py,px-p.vx*.028,py-p.vy*.028,p.c,1.5);R(px-1,py-1,2,2,p.c)} /* chispa: trazo corto según su velocidad */else R(p.x-cx,p.y-cy,p.s,p.s,p.c)}
 if(Dm.length){X.font='8px "Press Start 2P",monospace';X.textAlign='center';for(const d of Dm){const dx=Math.round(d.x-cx),dy=Math.round(d.y-cy);X.fillStyle='rgba(0,0,0,.65)';X.fillText(d.n,dx+1,dy+1);X.fillStyle='rgba(255,209,102,'+Math.min(1,d.l/.3)+')';X.fillText(d.n,dx,dy)}}
 if(!inCave)for(const w of Wx){if(w.k==='r'){if(typeof rainShelteredAt==='function'&&rainShelteredAt(w.x,w.y+6))continue;R(w.x-cx,w.y-cy,1,6,'rgba(190,214,222,.38)') /* gota casi transparente, mismo tono que los charcos; nada de azul sólido */}else{const ss=w.vy>45?2:1;R(w.x-cx,w.y-cy,ss,ss,'#f0f0f0')}}
 if(P.fl>0){const _mz=(typeof _muzzleW!=='undefined'&&_muzzleW)?_muzzleW:null;const fx=_mz?_mz.x-cx:P.x-cx+Math.cos(aim)*18,fy=_mz?_mz.y-cy:P.y-12-cy+Math.sin(aim)*18;disc(X,Math.round(fx),Math.round(fy),7,'rgba(255,243,176,.35)');Ln(fx-8,fy,fx+8,fy,'#fff3b0',2);Ln(fx,fy-8,fx,fy+8,'#fff3b0',2);Ln(fx-5,fy-5,fx+5,fy+5,'#ffe9a0',1);Ln(fx-5,fy+5,fx+5,fy-5,'#ffe9a0',1);R(Math.round(fx)-2,Math.round(fy)-2,4,4,'#ffffff');if(typeof WP!=='undefined'&&WP[P.wi]&&WP[P.wi].kind==='flame')drawFlameJet(fx,fy,aim)}
 /* Sombras de nubes: manchas suaves ancladas al mundo, a la deriva
    lenta (antes eran círculos duros pegados a la pantalla). */
 const _dl=inTestZone?{dark:0,warm:0}:dayLight();/* zona de pruebas: siempre de día */
 if(!inCave&&!inTestZone&&_dl.dark<0.5){if(_pon)_t0=performance.now();const ct=Date.now()/1000;for(let i=0;i<6;i++){const wx=((i*1730+ct*7)%(MW*T+900))-450,wy=(i*2900+700)%(MH*T)+Math.sin(ct*.05+i*1.7)*70;const _sx=Math.round(wx-cx),_sy=Math.round(wy-cy);if(_sx+560<0||_sx>VW||_sy+280<0||_sy>VH)continue;X.drawImage(cloudShadowSpr,_sx,_sy,560,280)}if(_pon)_perf.sec.clouds=performance.now()-_t0;}
 /* Flecha al zombi más cercano fuera de pantalla (solo si quedan ≤3). */
 const rem=(waveTotal-waveSpawned)+Z.length;
 if(st==='play'&&gameMode!=='supervivencia'&&rem>0&&rem<=3&&Z.length){let nz=null,nd=1e9;for(const z of Z){if(z.dead)continue;const d=Math.hypot(z.x-P.x,z.y-P.y);if(d<nd){nd=d;nz=z}}
  if(nz){const sx=nz.x-cx,sy=nz.y-12-cy;
   if(sx<0||sx>VW||sy<0||sy>VH){const ax=Math.max(24,Math.min(VW-24,sx)),ay=Math.max(24,Math.min(VH-24,sy)),a=Math.atan2(sy-ay,sx-ax);
    X.fillStyle='#ff2a2a';X.beginPath();X.moveTo(ax+Math.cos(a)*14,ay+Math.sin(a)*14);X.lineTo(ax+Math.cos(a+2.5)*10,ay+Math.sin(a+2.5)*10);X.lineTo(ax+Math.cos(a-2.5)*10,ay+Math.sin(a-2.5)*10);X.closePath();X.fill()}}}
 if(!inCave&&weather==='rain'){X.fillStyle='rgba(50,60,80,.15)';X.fillRect(0,0,VW,VH)}else if(!inCave&&weather==='snow'){X.fillStyle='rgba(210,220,240,.10)';X.fillRect(0,0,VW,VH)}
 if(_pon)_t0=performance.now();const dl=_dl;let darkBase=Math.max(dl.dark,(!inCave&&weather==='rain')?.3:0);if(inCave)darkBase=Math.max(darkBase,(typeof inBunker!=='undefined'&&inBunker)?.60:.88);if(dl.warm>0&&weather!=='rain'){X.fillStyle='rgba(255,140,50,'+dl.warm+')';X.fillRect(0,0,VW,VH)}if(darkBase>0.02){const darkEff=darkBase*(flash>0?1-flash*.65:1);lc.clearRect(0,0,VW,VH);lc.fillStyle='rgba(8,6,18,'+darkEff+')';lc.fillRect(0,0,VW,VH);lc.globalCompositeOperation='destination-out';punchLight(lc,lx,ly,(P.lamp&&P.lampOn!==0)?(inCave?165:235):(inCave?78+Math.sin(Date.now()/90)*2:110),(P.lamp&&P.lampOn!==0)?0.9:(inCave?0.62:0.55));if(P.lamp&&P.lampOn!==0){lc.save();lc.translate(lx,ly);lc.rotate(aim);const bg=lc.createLinearGradient(0,0,inCave?210:270,0);bg.addColorStop(0,'rgba(255,255,255,.55)');bg.addColorStop(1,'rgba(255,255,255,0)');lc.fillStyle=bg;lc.beginPath();lc.moveTo(8,0);lc.lineTo(inCave?210:270,inCave?-42:-52);lc.lineTo(inCave?210:270,inCave?42:52);lc.closePath();lc.fill();lc.restore()}if(P.fl>0){const _mz=(typeof _muzzleW!=='undefined'&&_muzzleW)?_muzzleW:null;punchLight(lc,_mz?_mz.x-cx:lx+Math.cos(aim)*18,_mz?_mz.y-cy:ly+Math.sin(aim)*18,90,0.8)}
if(torchIsLit()&&((hotbar[0]&&hotbar[0].id==='antorcha')||(hotbar[1]&&hotbar[1].id==='antorcha')))punchLight(lc,lx,ly,128+Math.sin(Date.now()/100)*6,.86);
if(P.mecheroOn&&((hotbar[0]&&hotbar[0].id==='mechero')||(hotbar[1]&&hotbar[1].id==='mechero')))punchLight(lc,lx,ly,58+Math.sin(Date.now()/90)*4,.8);
if(inCave&&typeof curTorches!=='undefined')for(const tc of curTorches){const txp=tc.x-cx,typ=tc.y-cy;if(txp<-140||txp>VW+140||typ<-140||typ>VH+140)continue;punchLight(lc,txp,typ+4,104+Math.sin(Date.now()/110+tc.ph*7)*7,.84)}
if(typeof inBunker!=='undefined'&&inBunker&&typeof bunkerLights!=='undefined')for(const L of bunkerLights){const txp=L[0]*T+16-cx,typ=L[1]*T+16-cy;if(txp<-220||txp>VW+220||typ<-220||typ>VH+220)continue;punchLight(lc,txp,typ,190,.55)}
if(typeof placedCampfires!=='undefined'&&!inCave)for(const cf of placedCampfires){if(!cf.lit&&!(cf.dying>0))continue;const txp=cf.tx*T+16-cx,typ=cf.ty*T+14-cy;if(txp<-200||txp>VW+200||typ<-200||typ>VH+200)continue;punchLight(lc,txp,typ,(cf.dying>0?70:150)+Math.sin(Date.now()/120+cf.tx*3)*8,.86)} /* fogata: ilumina un poco más que la antorcha */
if(typeof placedTorches!=='undefined')for(const pt of placedTorches){if(inCave?(!curCave||pt.cave!==curCave.idx):pt.cave!==-1)continue;if(pt.lit===false)continue;const fp=pt.fall?Math.min(1,(Date.now()-pt.fall.t0)/220):1;const ftx=pt.fall?pt.fall.fx+(pt.fall.tx-pt.fall.fx)*fp:pt.tx,fty=pt.fall?pt.fall.fy+(pt.fall.ty-pt.fall.fy)*fp:pt.ty;const txp=ftx*T+16-cx,typ=fty*T+(pt.ground?13:7)-cy;if(txp<-140||txp>VW+140||typ<-140||typ>VH+140)continue;punchLight(lc,txp,typ+4,104+Math.sin(Date.now()/110+pt.tx*3+pt.ty)*7,.84)}
  /* Fase 6: luces extra con tope (explosiones, bolas del jefe, ácido). */
  for(const f of FxL)punchLight(lc,f.x-cx,f.y-cy,f.r,.85*(f.l/.14));
  for(let i=0;i<Bo.length&&i<4;i++)punchLight(lc,Bo[i].x-cx,Bo[i].y-cy,46,.5);
  for(let i=0;i<Sp.length&&i<4;i++)punchLight(lc,Sp[i].x-cx,Sp[i].y-cy,30,.35);
  if(lighthouse&&!inCave){/* faro: halo en la lámpara + haz giratorio (1 vuelta ~19 s) */
  const lampX=lighthouse.x-cx,lampY=lighthouse.y-71-cy;punchLight(lc,lampX,lampY,90,0.6);lc.save();lc.translate(lampX,lampY);lc.rotate(Date.now()/3000);lc.drawImage(beamSpr,0,-26);lc.restore()}lc.globalCompositeOperation='source-over';X.imageSmoothingEnabled=true;X.drawImage(lightC,0,0,VW,VH);X.imageSmoothingEnabled=false}if(_pon)_perf.sec.light=performance.now()-_t0;
 if(P.lamp&&P.lampOn!==0)glowLight(X,lx+Math.cos(aim)*46,ly+Math.sin(aim)*46,inCave?58:70,'255,220,120',inCave?.3:(dl.dark>0.02?.32:.12));
{const _th=(hotbar[0]&&hotbar[0].id==='antorcha')?0:(hotbar[1]&&hotbar[1].id==='antorcha')?1:-1;
if(_th>=0&&torchIsLit())glowLight(X,lx+(_th===0?-9:9),ly-12,44+Math.sin(Date.now()/90)*4,'255,170,70',.32)}
 if(dl.dark>0.02&&P.fl>0){const _mz=(typeof _muzzleW!=='undefined'&&_muzzleW)?_muzzleW:null;glowLight(X,_mz?_mz.x-cx:lx+Math.cos(aim)*18,_mz?_mz.y-cy:ly+Math.sin(aim)*18,40,'255,220,120',.35)}
 if(dl.dark>0.02&&lighthouse&&!inCave)glowLight(X,lighthouse.x-cx,lighthouse.y-71-cy,55,'255,220,120',.4);
 if(dl.dark>0.02)for(let i=0;i<FxL.length&&i<3;i++)glowLight(X,FxL[i].x-cx,FxL[i].y-cy,FxL[i].r*.7,'255,150,60',.3*(FxL[i].l/.14));
if(typeof inBunker!=='undefined'&&inBunker){const _pulse=.09+.03*Math.sin(Date.now()/700);X.fillStyle='rgba(190,30,25,'+_pulse.toFixed(3)+')';X.fillRect(0,0,VW,VH);if(typeof bunkerLights!=='undefined')for(const L of bunkerLights){const txp=Math.round(L[0]*T+16-cx),typ=Math.round(L[1]*T+16-cy);if(txp<-220||txp>VW+220||typ<-220||typ>VH+220)continue;glowLight(X,txp,typ,200,'255,60,40',.20+.05*Math.sin(Date.now()/700+L[0]));R(txp-7,typ-3,14,6,'#3a3d40');R(txp-5,typ-2,10,4,'#ff5040');R(txp-5,typ-2,10,1,'#ffb0a0')}}
if(inCave&&typeof curTorches!=='undefined')for(const tc of curTorches){const txp=Math.round(tc.x-cx),typ=Math.round(tc.y-cy);if(txp<-60||txp>VW+60||typ<-60||typ>VH+60)continue;const fl=Math.sin(Date.now()/90+tc.ph*9);glowLight(X,txp,typ+2,34+fl*3,'255,170,70',.34);R(txp-2,typ+2,4,11,'#4a2f16');R(txp-3,typ+1,6,3,'#6a4a2a');R(txp-2,typ-4,4,6,'#e8742c');R(txp-1,typ-6,2,4,'#ffd166')}
if(typeof placedTorches!=='undefined')for(const pt of placedTorches){if(inCave?(!curCave||pt.cave!==curCave.idx):pt.cave!==-1)continue;const fp=pt.fall?Math.min(1,(Date.now()-pt.fall.t0)/220):1;const ftx=pt.fall?pt.fall.fx+(pt.fall.tx-pt.fall.fx)*fp:pt.tx,fty=pt.fall?pt.fall.fy+(pt.fall.ty-pt.fall.fy)*fp:pt.ty;const txp=Math.round(ftx*T+16-cx),typ=Math.round(fty*T+(pt.ground?13:7)-cy);if(txp<-60||txp>VW+60||typ<-60||typ>VH+60)continue;if(pt.lit===false){if(pt.dir){R(txp-8,typ+4,15,4,'#4a2f16');R(txp+5,typ+3,4,6,'#2a2a2a')}else{R(txp-2,typ+2,4,15,'#4a2f16');R(txp-2,typ-2,4,4,'#2a2a2a')}continue}const fl=Math.sin(Date.now()/90+pt.tx*5+pt.ty*3);glowLight(X,txp,typ+2,34+fl*3,'255,170,70',.34);R(txp-2,typ+2,4,pt.ground?15:11,'#4a2f16');R(txp-3,typ+1,6,3,'#6a4a2a');R(txp-2,typ-4,4,6,'#e8742c');R(txp-1,typ-6,2,4,'#ffd166');}

 if(typeof drawFog==='function')drawFog(cx,cy); /* niebla baja: velo tras la oscuridad del amanecer, bajo la interfaz */
 drawTorchGhost(cx,cy);drawHoverHighlights(cx,cy);drawAmbience(cx,cy,dl);drawBuildGhost();if(typeof drawGrenadeAim==='function')drawGrenadeAim();drawConstructCursor();
 if(st==='dying'||st==='dead'){const ga=st==='dying'?Math.min(0.5,deathT/deathDelay*0.5):0.5;X.fillStyle='rgba(120,120,125,'+ga+')';X.fillRect(0,0,VW,VH)}
 if(!inCave&&bolt&&flash>.2){for(let i=0;i<bolt.length-1;i++){Ln(bolt[i][0],bolt[i][1],bolt[i+1][0],bolt[i+1][1],'#fff',2);Ln(bolt[i][0],bolt[i][1],bolt[i+1][0],bolt[i+1][1],'#ffe9a0',1)}}
 if(!inCave&&flash>0){X.fillStyle='rgba(255,255,255,'+(flash*.5)+')';X.fillRect(0,0,VW,VH)}
 if(_pon)_t0=performance.now();if(typeof buildVignette==='function')buildVignette();if(vigCv)X.drawImage(vigCv,lx-(vigCv.width>>1),ly-(vigCv.height>>1));else{const vigS=Math.hypot(VW,VH)*2.1;X.drawImage(vigSpr,lx-vigS/2,ly-vigS/2,vigS,vigS)}if(_pon)_perf.sec.vig=performance.now()-_t0;
 if(typeof drawLadderPrompt==='function')drawLadderPrompt(cx,cy);
 if(typeof drawCampfireSigns==='function')drawCampfireSigns(cx,cy); /* TRONCOS legible sobre hierba y objetos */
 /* La crucecita blanca de la mira (teclado) se oculta mientras se ve la
    vista previa verde/roja de la antorcha: ahí manda el sprite, no la
    cruz (orden de Stiven 2026-12-11). Con mando se conserva su mira.
    OJO: son dos ramas independientes, no un if/else: si se apaga la de
    teclado con un else, se encendería la de mando por accidente. */
 if(dev==='kb'){if(!_torchPreviewOn){R(mx-5,my,4,1,'#fff');R(mx+2,my,4,1,'#fff');R(mx,my-5,1,4,'#fff');R(mx,my+2,1,4,'#fff')}}
 else{const rx=lx+Math.cos(aim)*60,ry=ly+Math.sin(aim)*60;R(rx-3,ry,7,1,'#fff');R(rx,ry-3,1,7,'#fff')}
 /* HUD (Fase F): escribir solo cuando el valor cambia; los iconos de canvas
    solo se redibujan cuando cambia el arma o el tipo. Mismos valores que antes. */
 _barW(_elHp,P.hp);_barW(_elSt,P.st);_hudH('hungerRow',gameMode!=='supervivencia');if(gameMode==='supervivencia')_barW(_elHg,Math.max(1,Math.min(100,P.hunger===undefined?100:P.hunger)));
 const _mid=activeMeleeId();const _axeOn=!!_mid;const _wkey=_mid||P.wi;if(_hudWicon!==_wkey){_hudWicon=_wkey;if(_mid)drawShopIcon($('wicon'),_mid);else if(P.wi===4){const wc=$('wicon').getContext('2d');wc.clearRect(0,0,64,40)}else drawShopIcon($('wicon'),WICON[P.wi])}
 _hudT('wname',(typeof activeGrenade==='function'&&activeGrenade())?'GRANADA VERDE':_mid?MELEE_NAME[_mid]:P.wi===4?'SIN ARMA':WP[P.wi].n);
 if(P.wi===4){_hudT('wammoMag','');_hudT('wammoRes','');_wammoDisp('none')}
 else if(P.rl>0){_hudT('wammoMag','RECARGANDO…');_hudT('wammoRes','');_wammoDisp('none')}
 else{_hudT('wammoMag',P.ammo+'/'+effMag(P.wi));_hudT('wammoRes',''+resOf(P.wi));_wammoDisp('')}
 _hudH('streak',gameMode==='supervivencia'||streak<3);_hudT('streak','RACHA x'+streak);
 _hudT('wv',gameMode==='supervivencia'?'Día: '+survDay:'Oleada: '+wave);_hudT('mnT','$ '+money);_hudT('zcT','Zombis: '+((waveTotal-waveSpawned)+Z.length));_hudH('zc',gameMode==='supervivencia');_hudH('kl',gameMode==='supervivencia');_hudH('mn',gameMode==='supervivencia');
 _hudH('hotbar',st!=='play'&&st!=='inventory');if(st!=='play'&&st!=='inventory')_hudH('hbTip',true);
 _hudH('clock',!clockVisible);_hudT('clockT',fmtTime());
 const _ck=(gameMin>=360&&gameMin<1080)?'sun':'moon';if(_hudClock!==_ck){_hudClock=_ck;drawMiniIcon($('clockIco'),_ck)}
 const _wx=weather==='rain'?'rain':weather==='snow'?'snow':'sun';if(_hudWx!==_wx){_hudWx=_wx;drawMiniIcon($('wxIco'),_wx)}}
function dmgNum(x,y,n,z){if(Dm.length>24)Dm.shift();Dm.push({x:x+rr(-4,4),y:y-6,n:Math.round(n),l:.8,z:z})}
/* Minimapa inferior izquierdo: terreno alrededor del jugador, enemigos como
   puntos rojos en tiempo real y flecha del personaje según su dirección
   (0 arriba, 1 derecha, 2 abajo, 3 izquierda). Zoom en 3 pasos. */
let mmZoom=1,mmUserHidden=false,_mmLast=0;
let mmRef=null; /* punto de referencia del minimapa {tx,ty,seen}: banderita roja; solo se ve si el jugador ya pasó por esa zona, respeta lo explorado (2026-12-13) */
let mmExplored=new Set(); /* zonas de superficie ya pisadas/vistas (celdas de 5 tiles): si clicas un sitio explorado aunque ahora estés lejos, la banderita se ve igual (2026-12-14) */
let _mmRefFlashUntil=0; /* confirmación visual breve al ponerla en zona aún no explorada */
function mmMarkExplored(px,py){if(inCave||(typeof inBunker!=='undefined'&&inBunker)||(typeof inTestZone!=='undefined'&&inTestZone))return;for(let j=-15;j<=15;j+=5)for(let i=-15;i<=15;i+=5){if(i*i+j*j<=225)mmExplored.add(Math.floor((px+i)/5)+','+Math.floor((py+j)/5))}}
function mmIsExplored(tx,ty,px,py){return Math.hypot(tx-px,ty-py)<=15||mmExplored.has(Math.floor(tx/5)+','+Math.floor(ty/5))}
const MM_RADII=[18,36,72];
function mmTileColor(tx,ty){
 const t=(M[ty]&&M[ty][tx]!==undefined)?M[ty][tx]:0;
 if(typeof inBunker!=='undefined'&&inBunker){return({111:'#8a8f88',112:'#2c2f33',113:'#ffcf3f',114:'#d9c9a0',115:'#c89858',116:'#5a6a4a',117:'#ffd75e',118:'#7ae08a',119:'#ff8c1a',120:'#efe0bd',125:'#ffe98a',126:'#d9b13b'})[t]||'#2c2f33'}
 if(inCave){if(t===99)return'#d9a441';if(t===82)return'#6b5a43';return'#241a12'}
 if(t===109)return'#565b61';if(t===110)return'#efe0bd';if(t===122)return'#8a8174';if(t===121)return'#9aa0a8';if(t===123)return'#ffd166';if(t===124)return'#7ae08a';
 /* Colores reales del terreno: el 0 es hierba; el agua es 19/37/39/43
    (40 = agua de pantano morada) y la arena 20/32. */
 if(t===19||t===37||t===39||t===43)return'#35618e';
 if(t===40)return'#6a4a8a';
 if(t===100)return'#4a7a4a'; /* manglar en la poza: verde sobre morado */
 if(t===98||t===99)return'#d9a441';
 if(t===90||t===92){const _m=(typeof wallMatAt==='function')?wallMatAt(tx,ty):'madera';
   return t===92?({madera:'#c89858',piedra:'#b8b0a0',ladrillo:'#e08a5a',hierro:'#7a7a86'}[_m]||'#c89858')
                :({madera:'#8a5f30',piedra:'#9a938a',ladrillo:'#c46a4a',hierro:'#4a4a52'}[_m]||'#8a5f30')}
 if(t===93)return'#d9c9a0'; /* puerta abierta */
 if(t===91)return'#6e563e'; /* muro derribado */
 if(t>=94&&t<=97)return floorPaintDef(t).mm; /* baldosa pintada: color del diseño elegido */
 if(t===25||t===26||t===27)return'#8a8174';
 if(t===104)return'#c026ff'; /* caja fuerte MORADA bien visible (Stiven 2026-12-09), distinta del agua de pantano #6a4a8a */
 if(t===105)return'#6b4423';if(t>=101&&t<=103)return'#a89d8c';if(t===108)return'#efe0bd';
 if(t===107)return'#7a6248'; /* arbol seco de ruinas */
 if(t===21||t===22||t===23||t===30||t===31||t===42)return'#2e5a2a';
 if(BM&&BM[ty*MW+tx]===6)return'#8a6a4a'; /* suelo de ruinas */
 if(t===20||t===32)return'#d9c08a';
 if(t===1||t===13||t===58||t===59||t===60)return'#a8895c';
 if(t===41)return'#7d5f3a'; /* pantano cafecito: su terreno real es café oscuro (#3a3a2e), no verde (Stiven 2026-12-10) */
 if(BM&&BM[ty*MW+tx]===5)return'#7d5f3a'; /* cualquier suelo del bioma pantano, cafecito como el 41 */
 const h=hs(tx,ty,777);
 return h<.33?'#4d7a3c':h<.66?'#467236':'#558244';
}
function drawMinimap(){
 const wrap=$('mmWrap');if(!wrap)return;
 const on=!!P&&(st==='play'||st==='inventory');
 const _mb=$('mapBtn');if(_mb)_mb.hidden=!on;
 wrap.hidden=!on;wrap.classList.toggle('closed',mmUserHidden);
 const cz=$('camZoom');if(cz)cz.hidden=!on;
 const tg=$('mmToggle');if(tg)tg.dataset.tip=mmUserHidden?'Mostrar el minimapa':'Cerrar el minimapa';
 if(!on||mmUserHidden)return;
 const now=performance.now();if(now-_mmLast<120)return;_mmLast=now;
 const cv=$('mmCv');if(!cv)return;const g=cv.getContext('2d');
 const R=MM_RADII[mmZoom],S=cv.width,cell=S/(2*R+1);
 const px=Math.floor(P.x/T),py=Math.floor(P.y/T);mmMarkExplored(px,py);
 const _safes=[];
 for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){
  g.fillStyle=mmTileColor(px+i,py+j);
  g.fillRect(Math.round((i+R)*cell),Math.round((j+R)*cell),Math.ceil(cell),Math.ceil(cell));
  if(!inCave&&M[py+j]&&M[py+j][px+i]===104)_safes.push([i,j]);
 }
 /* Cajas fuertes: punto morado con borde claro, visible aun con zoom lejos. */
 for(const[i,j]of _safes){
  const sx=Math.round((i+R+.5)*cell),sy=Math.round((j+R+.5)*cell),sr=Math.max(3,cell*.9);
  g.fillStyle='#f2e3c2';g.fillRect(sx-sr/2-1,sy-sr/2-1,sr+2,sr+2);
  g.fillStyle='#c026ff';g.fillRect(sx-sr/2,sy-sr/2,sr,sr);
 }
 /* Escaleras visibles como punto dorado; SOLO la de la mina garantizada
    (cave.guaranteed, regenerada desde la semilla al cargar) va en verde
    claro y un poco mas grande, para encontrarla de un vistazo. */
 let lad;
 if(typeof inBunker!=='undefined'&&inBunker){lad=[[[19,26],false],[[36,3],false]]}else if(inCave){lad=[];for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){const t=M[py+j]&&M[py+j][px+i];if(t===98||t===99)lad.push([[px+i,py+j],false])} /* TODAS las escaleras de mano dentro de cueva/mina en amarillo (2026-12-10); el verde claro es solo la garantizada en superficie */
  if(!lad.length)lad=[[caveLadderBase,false],[caveLadderBase2,false]]}
 else lad=CAVES.flatMap(c=>c.l2?[[c.l1,!!c.guaranteed],[c.l2,false]]:[[c.l1,!!c.guaranteed]]);
 for(const[L,guar]of lad){if(!L)continue;const i=L[0]-px,j=L[1]-py;if(Math.abs(i)>R||Math.abs(j)>R)continue;
  const sx=Math.round((i+R)*cell),sy=Math.round((j+R)*cell);
  if(guar){g.fillStyle='#2a4a14';g.fillRect(sx-3,sy-3,7,7);g.fillStyle='#8aff5e';g.fillRect(sx-2,sy-2,5,5)}
  else{g.fillStyle='#ffd75e';g.fillRect(sx-1,sy-1,3,3)}}
 /* Búnker en superficie: marcador acero con borde crema en su centro. */
 if(!inCave&&typeof bunker!=='undefined'&&bunker){const i=bunker.x+5-px,j=bunker.y+3-py;if(Math.abs(i)<=R&&Math.abs(j)<=R){const sx=Math.round((i+R+.5)*cell),sy=Math.round((j+R+.5)*cell);g.fillStyle='#efe0bd';g.fillRect(sx-6,sy-6,12,12);g.fillStyle='#565b61';g.fillRect(sx-5,sy-5,10,10);g.fillStyle='#efe0bd';g.fillRect(sx-1,sy+1,3,4)}}
 /* Minas como punto naranja (solo en cueva). */
 if((inCave||inTestZone)&&typeof curMines!=='undefined'){g.fillStyle='#ff8c1a';for(const m of curMines){if(typeof mineResLeft==='function'&&mineResLeft(m).r<=0)continue;const i=Math.floor(m.x/T)-px,j=Math.floor(m.y/T)-py;if(Math.abs(i)>R||Math.abs(j)>R)continue;g.beginPath();g.arc((i+R+.5)*cell,(j+R+.5)*cell,Math.max(2,cell*.45),0,7);g.fill()}}
 /* Colocables de la base (mesa/cama/lavabo) como punto claro. */
 g.fillStyle='#e8d8b0';
 if(!inCave)for(const _arr of[(typeof placedWorkbenches!=='undefined'?placedWorkbenches:[]),(typeof placedBeds!=='undefined'?placedBeds:[]),(typeof placedLavabos!=='undefined'?placedLavabos:[]),(typeof placedFurnaces!=='undefined'?placedFurnaces:[])])
  for(const _o of _arr){const i=_o.tx-px,j=_o.ty-py;if(Math.abs(i)>R||Math.abs(j)>R)continue;g.fillRect(Math.round((i+R)*cell),Math.round((j+R)*cell),Math.max(2,Math.ceil(cell)),Math.max(2,Math.ceil(cell)))}
 if(!inCave&&typeof placedStorage!=='undefined')for(const s of placedStorage){const i=s.tx-px,j=s.ty-py;if(Math.abs(i)>R||Math.abs(j)>R)continue;g.fillStyle=(typeof STORAGE_COLORS!=='undefined'&&STORAGE_COLORS[s.color])?STORAGE_COLORS[s.color].light:'#e8d8b0';g.fillRect(Math.round((i+R)*cell),Math.round((j+R)*cell),Math.max(2,Math.ceil(cell)),Math.max(2,Math.ceil(cell)))}
 /* Enemigos en tiempo real. */
 g.fillStyle='#e02b20';
 for(const z of Z){const i=Math.floor(z.x/T)-px,j=Math.floor(z.y/T)-py;if(Math.abs(i)>R||Math.abs(j)>R)continue;g.beginPath();g.arc((i+R+.5)*cell,(j+R+.5)*cell,Math.max(2,cell*.45),0,7);g.fill()}
 /* Cuadrado de la BASE: más grande de lo normal, del color de la
    bandera, mientras la bandera exista en el suelo. */
 if(!inCave&&typeof placedFlags!=='undefined')for(const f of placedFlags){if(!f.base)continue;const i=f.tx-px,j=f.ty-py;if(Math.abs(i)>R||Math.abs(j)>R)continue;
  const sx=Math.round((i+R+.5)*cell),sy=Math.round((j+R+.5)*cell),ss=Math.max(10,Math.round(cell*2.4));
  const cols=(typeof FLAG_COLORS!=='undefined'&&FLAG_COLORS[f.color||0])||['#1e3a8a','#2e56c8'];
  /* Solo un cuadrado normal del color de la bandera, sin cruz,
     parpadeando lentamente en todo momento (2026-12-13). */
  g.globalAlpha=.55+.45*(0.5+0.5*Math.sin(now/450));
  g.fillStyle='#efe0bd';g.fillRect(sx-ss/2-1,sy-ss/2-1,ss+2,ss+2);
  g.fillStyle=cols[0];g.fillRect(sx-ss/2,sy-ss/2,ss,ss);
  g.globalAlpha=1}
 /* Banderita roja de referencia: solo si ya se pasó por esa zona. */
 if(mmRef&&!inCave){if(mmIsExplored(mmRef.tx,mmRef.ty,px,py))mmRef.seen=true;
  if(mmRef.seen||now<_mmRefFlashUntil){const i=mmRef.tx-px,j=mmRef.ty-py;
   if(Math.abs(i)<=R&&Math.abs(j)<=R){
    /* En bordes/esquinas la banderita se mete hacia adentro y se voltea
       si hace falta: antes quedaba recortada y parecía no salir. */
    let sx=Math.round((i+R+.5)*cell),sy=Math.round((j+R+.5)*cell);
    sx=Math.max(3,Math.min(S-3,sx));sy=Math.max(11,Math.min(S-7,sy));
    const dir=sx>S-12?-1:1;
    g.fillStyle='#2a1a0c';g.fillRect(sx-2,sy-10,4,17);
    g.fillStyle='#efe0bd';g.fillRect(sx-1,sy-9,2,15);
    g.fillStyle='#d81e2a';g.beginPath();g.moveTo(sx+dir,sy-9);g.lineTo(sx+dir*11,sy-5);g.lineTo(sx+dir,sy-1);g.closePath();g.fill();
    g.fillStyle='#ff6a5a';g.beginPath();g.moveTo(sx+dir,sy-9);g.lineTo(sx+dir*11,sy-5);g.lineTo(sx+dir,sy-5);g.closePath();g.fill();
    g.fillStyle='#fff3d6';g.fillRect(sx-2,sy+5,4,2)}}}
 /* Flecha del personaje según su dirección. */
 const cx=S/2,cy=S/2,ang=[-Math.PI/2,0,Math.PI/2,Math.PI][(typeof P.mmDir==='number')?P.mmDir:(P.dir||0)]; /* flecha: solo dirección de movimiento, no de mirada (2026-12-11) */
 g.save();g.translate(cx,cy);g.rotate(ang);
 g.beginPath();g.moveTo(7,0);g.lineTo(-5,-4.5);g.lineTo(-2.5,0);g.lineTo(-5,4.5);g.closePath();
 g.fillStyle='#efe0bd';g.fill();g.strokeStyle='#4a2f14';g.lineWidth=1.2;g.stroke();
 g.restore();
}
{const stop=e=>{e.stopPropagation()};
 const press=b=>{b.classList.add('mm-pressed');setTimeout(()=>b.classList.remove('mm-pressed'),180)};
 const bi=$('mmIn'),bo=$('mmOut'),bt=$('mmToggle');
 if(bi){bi.addEventListener('mousedown',stop);bi.onclick=e=>{stop(e);press(bi);sClick();mmZoom=Math.max(0,mmZoom-1);_mmLast=0;drawMinimap()}}
 if(bo){bo.addEventListener('mousedown',stop);bo.onclick=e=>{stop(e);press(bo);sClick();mmZoom=Math.min(MM_RADII.length-1,mmZoom+1);_mmLast=0;drawMinimap()}}
 if(bt){bt.addEventListener('mousedown',stop);bt.onclick=e=>{stop(e);press(bt);mmUserHidden=!mmUserHidden;_mmLast=0;drawMinimap()}}
 /* Zoom de cámara +/− encima del minimapa: 4 pasos a cada lado. */
 const czi=$('camZoomIn'),czo=$('camZoomOut');
 if(czi){czi.addEventListener('mousedown',stop);czi.onclick=e=>{stop(e);press(czi);sClick();setCamZoom(camZoomLvl+1)}}
 if(czo){czo.addEventListener('mousedown',stop);czo.onclick=e=>{stop(e);press(czo);sClick();setCamZoom(camZoomLvl-1)}}
 try{setCamZoom(camZoomLvl)}catch(e){}
 /* Punto de referencia (2026-12-13): clic en el minimapa pone/mueve
    la banderita roja; clic derecho en cualquier parte del minimapa
    o en la banderita muestra «QUITAR REFERENCIA». */
 const mmCvEl=$('mmCv');
 if(mmCvEl){
  let quitBtn=document.getElementById('mmRefQuit');
  if(!quitBtn){quitBtn=document.createElement('button');quitBtn.id='mmRefQuit';quitBtn.type='button';quitBtn.textContent='QUITAR REFERENCIA';
   quitBtn.style.cssText='position:absolute;z-index:60;display:none;background:#efe0bd;border:2px solid #7a5a34;border-radius:6px;padding:3px 8px;font-family:Oswald,sans-serif;font-size:11px;font-weight:700;color:#4a3421;cursor:pointer;transform:translate(-50%,-130%);white-space:nowrap;box-shadow:0 2px 0 rgba(42,29,18,.35)';
   document.getElementById('wrap').appendChild(quitBtn);
   quitBtn.onclick=e=>{e.stopPropagation();mmRef=null;_mmRefFlashUntil=0;quitBtn.style.display='none';_mmLast=-1e9;drawMinimap()};}
  const mmTileAt=e=>{const r=mmCvEl.getBoundingClientRect();const R=MM_RADII[mmZoom],cell=r.width/(2*R+1);
   /* Bordes incluidos: el clic se recorta al minimapa y al mapa,
      para poder poner la banderita en cualquier parte (2026-12-13). */
   const i=Math.max(-R,Math.min(R,Math.floor((e.clientX-r.left)/cell)-R));
   const j=Math.max(-R,Math.min(R,Math.floor((e.clientY-r.top)/cell)-R));
   return[Math.max(0,Math.min(MW-1,Math.floor(P.x/T)+i)),Math.max(0,Math.min(MH-1,Math.floor(P.y/T)+j))]};
  /* El clic vale en todo el marco del minimapa, no solo en el canvas:
     el marco y sus bordes ya no se comen el clic. Los botones +/-
     y el de cerrar quedan fuera del canvas para no taparlo. */
  const mmBox=document.getElementById('minimap')||mmCvEl;
  mmBox.addEventListener('mousedown',e=>{e.preventDefault();e.stopPropagation();if(!P||(st!=='play'&&st!=='inventory'))return;
   if(e.target.closest&&e.target.closest('button'))return;
   if(e.button===0){const[tx,ty]=mmTileAt(e);
    const _px=Math.floor(P.x/T),_py=Math.floor(P.y/T);mmMarkExplored(_px,_py);
    mmRef={tx:tx,ty:ty,seen:mmIsExplored(tx,ty,_px,_py)};_mmRefFlashUntil=performance.now()+2600;
    quitBtn.style.display='none';sClick();_mmLast=-1e9;drawMinimap();
    toast(mmRef.seen?'Referencia puesta':'Referencia puesta: se verá al pasar por esa zona')}
   else if(e.button===2){if(!mmRef)return;
    const wr=document.getElementById('wrap').getBoundingClientRect();
    quitBtn.style.left=((e.clientX-wr.left)/wr.width*100)+'%';
    quitBtn.style.top=((e.clientY-wr.top)/wr.height*100)+'%';
    quitBtn.style.display='block'}});
  mmBox.addEventListener('contextmenu',e=>{e.preventDefault();e.stopPropagation()});
  /* «TU BASE» al pasar el cursor justo sobre el cuadradito de la
     bandera en el minimapa (2026-12-13). */
  let baseTip=document.getElementById('mmBaseTip');
  if(!baseTip){baseTip=document.createElement('div');baseTip.id='mmBaseTip';baseTip.textContent='TU BASE';
   baseTip.style.cssText='position:absolute;z-index:60;display:none;pointer-events:none;background:#efe0bd;border:2px solid #7a5a34;border-radius:6px;padding:2px 7px;font-family:Oswald,sans-serif;font-size:11px;font-weight:700;color:#4a3421;transform:translate(-50%,-140%);white-space:nowrap;box-shadow:0 2px 0 rgba(42,29,18,.35)';
   document.getElementById('wrap').appendChild(baseTip)}
  mmCvEl.addEventListener('mousemove',e=>{
   let over=false;
   if(P&&!inCave&&typeof placedFlags!=='undefined'){
    const r=mmCvEl.getBoundingClientRect(),R=MM_RADII[mmZoom],cell=r.width/(2*R+1);
    const px=Math.floor(P.x/T),py=Math.floor(P.y/T);
    const ss=Math.max(10,Math.round((144/(2*R+1))*2.4))*r.width/144;
    for(const f of placedFlags){if(!f.base)continue;const i=f.tx-px,j=f.ty-py;
     if(Math.abs(i)>R||Math.abs(j)>R)continue;
     const sx=r.left+(i+R+.5)*cell,sy=r.top+(j+R+.5)*cell;
     if(Math.abs(e.clientX-sx)<=ss/2+2&&Math.abs(e.clientY-sy)<=ss/2+2){over=true;break}}}
   if(over){const wr=document.getElementById('wrap').getBoundingClientRect();
    baseTip.style.left=((e.clientX-wr.left)/wr.width*100)+'%';
    baseTip.style.top=((e.clientY-wr.top)/wr.height*100)+'%';
    baseTip.style.display='block'}
   else baseTip.style.display='none'});
  mmCvEl.addEventListener('mouseleave',()=>{baseTip.style.display='none'});
 }
}


/* ===== MAPA GRANDE (tecla M, orden de Stiven 2026-12-15) =====
   Ventana grande con un margen pequeño a los lados y arriba para ver
   un poquito del juego detrás. El terreno se pinta con mmTileColor(),
   el MISMO color exacto del minimapa, y se ve el terreno completo
   (el minimapa tampoco tapa el terreno; solo la banderita de
   referencia respeta lo explorado). Las
   construcciones del jugador van encima con su color: muros, puertas
   y baldosas ya salen en el terreno; mesa, horno, caja, cofre,
   bandera, fogata, cama, lavabo, antorchas y meteoritos se marcan.
   Abrir el mapa PAUSA el juego de verdad (main.js no llama upd ni
   pad): zombis, reloj y hambre quedan congelados. La flechita del
   jugador apunta hacia donde mira su cabeza (aim), no hacia donde
   caminó. Ruedita acerca, arrastrar mueve, M/ESC/X cierran.
   Correcciones 2026-12-15 (Stiven): lo que sobra a los lados es mar
   (mismo color del agua del minimapa, no negro), la isla se estira
   en horizontal x1,5 para leerse como rectángulo 16:9 sin abusar,
   el acercamiento máximo es la mitad del de antes (zoom 7, no 14)
   y SIEMPRE se abre con el zoom lo más alejado (zoom 1, isla entera),
   aunque antes se hubiera acercado. */
let bigMapOpen=false,bigMapZoom=1,bigMapCX=0,bigMapCY=0,bigMapView=null;
let _bigMapBase=null,_bigMapDrag=null;
function bigMapBuildBase(){
 const surf=((inCave||(typeof inBunker!=='undefined'&&inBunker)||(typeof inTestZone!=='undefined'&&inTestZone))&&surfaceState)
  ?{M:surfaceState.M,MW:surfaceState.MW,MH:surfaceState.MH,BM:surfaceState.BM}
  :{M:M,MW:MW,MH:MH,BM:BM};
 const cv=document.createElement('canvas');cv.width=surf.MW;cv.height=surf.MH;
 const g=cv.getContext('2d');
 const px=Math.floor(P.x/T),py=Math.floor(P.y/T);
 const _M=M,_MW=MW,_MH=MH,_BM=BM,_cave=inCave,_bunk=(typeof inBunker!=='undefined')?inBunker:false;
 try{M=surf.M;MW=surf.MW;MH=surf.MH;BM=surf.BM;inCave=false;if(typeof inBunker!=='undefined')inBunker=false;
  for(let ty=0;ty<surf.MH;ty++)for(let tx=0;tx<surf.MW;tx++){
   g.fillStyle=mmTileColor(tx,ty);
   g.fillRect(tx,ty,1,1)}
 }finally{M=_M;MW=_MW;MH=_MH;BM=_BM;inCave=_cave;if(typeof inBunker!=='undefined')inBunker=_bunk}
 _bigMapBase=cv;return cv}
function drawBigMap(){
 const cv=$('bigMapCv');if(!cv||!bigMapOpen||!P)return;
 const dpr=Math.min(2,window.devicePixelRatio||1);
 const W=Math.max(320,Math.round(cv.clientWidth*dpr)),H=Math.max(240,Math.round(cv.clientHeight*dpr));
 if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}
 const g=cv.getContext('2d');g.imageSmoothingEnabled=false;
 /* Lo que sobra es mar: mismo color exacto del agua del minimapa. */
 g.fillStyle='#35618e';g.fillRect(0,0,W,H);
 const base=_bigMapBase||bigMapBuildBase();
 bigMapZoom=Math.max(1,Math.min(7,bigMapZoom)); /* acercamiento máx: mitad del anterior */
 const fitY=H/base.height*.99;
 const stretch=Math.min(1.5,(W/base.width)/fitY); /* rectángulo tipo 16:9, sin abusar */
 const scaleY=fitY*bigMapZoom,scaleX=scaleY*stretch,scale=scaleY;
 bigMapCX=Math.max(-30,Math.min(base.width+30,bigMapCX));
 bigMapCY=Math.max(-30,Math.min(base.height+30,bigMapCY));
 const dx=W/2-(bigMapCX+.5)*scaleX,dy=H/2-(bigMapCY+.5)*scaleY;
 bigMapView={scale:scale,scaleX:scaleX,scaleY:scaleY,stretch:stretch,dx:dx,dy:dy,W:W,H:H};
 g.drawImage(base,dx,dy,base.width*scaleX,base.height*scaleY);
 const X=tx=>dx+tx*scaleX,Y=ty=>dy+ty*scaleY;
 const mark=(tx,ty,w,h,col,inner)=>{
  const mw=Math.max(w*scaleX,6*dpr),mh=Math.max(h*scaleY,6*dpr);
  const cx=X(tx+w/2),cy=Y(ty+h/2);
  if(cx<-20||cy<-20||cx>W+20||cy>H+20)return;
  g.fillStyle='#2a1a0c';g.fillRect(cx-mw/2-1,cy-mh/2-1,mw+2,mh+2);
  g.fillStyle=col;g.fillRect(cx-mw/2,cy-mh/2,mw,mh);
  if(inner){g.fillStyle=inner;const iw=Math.max(2*dpr,mw*.4),ih=Math.max(2*dpr,mh*.4);
   g.fillRect(cx-iw/2,cy-ih/2,iw,ih)}};
 /* Escaleras y búnker, como en el minimapa. */
 if(typeof CAVES!=='undefined')for(const c of CAVES){
  if(c.l1)mark(c.l1[0],c.l1[1],1,1,c.guaranteed?'#8aff5e':'#ffd75e');
  if(c.l2)mark(c.l2[0],c.l2[1],1,1,'#ffd75e')}
 if(typeof bunker!=='undefined'&&bunker)mark(bunker.x,bunker.y,11,7,'#565b61','#efe0bd');
 /* Cajas fuertes moradas de ruinas (tile 104), como en el minimapa. */
 const surfM=((inCave||(typeof inBunker!=='undefined'&&inBunker))&&surfaceState)?surfaceState.M:M;
 for(let ty=0;ty<base.height;ty++){const row=surfM[ty];if(!row)continue;
  for(let tx=0;tx<base.width;tx++)if(row[tx]===104)mark(tx,ty,1,1,'#c026ff')}
 /* Construcciones colocadas por el jugador. */
 const arr={placedWorkbenches:(typeof placedWorkbenches!=='undefined'?placedWorkbenches:[]),
  placedFurnaces:(typeof placedFurnaces!=='undefined'?placedFurnaces:[]),
  placedBeds:(typeof placedBeds!=='undefined'?placedBeds:[]),
  placedLavabos:(typeof placedLavabos!=='undefined'?placedLavabos:[]),
  placedStorage:(typeof placedStorage!=='undefined'?placedStorage:[]),
  placedCampfires:(typeof placedCampfires!=='undefined'?placedCampfires:[]),
  placedTorches:(typeof placedTorches!=='undefined'?placedTorches:[]),
  placedMeteors:(typeof placedMeteors!=='undefined'?placedMeteors:[]),
  placedFlags:(typeof placedFlags!=='undefined'?placedFlags:[])};
 for(const o of arr.placedWorkbenches)mark(o.tx,o.ty,2,1,'#e8d8b0','#8a5f30');
 for(const o of arr.placedFurnaces)mark(o.tx,o.ty,2,1,'#565b61','#ff8c1a');
 for(const o of arr.placedBeds)mark(o.tx,o.ty,o.rot?1:2,o.rot?2:1,'#e8d8b0','#7aa85e');
 for(const o of arr.placedLavabos)mark(o.tx,o.ty,1,1,'#e8d8b0','#7ab8c4');
 for(const s of arr.placedStorage)
  mark(s.tx,s.ty,1,1,(typeof STORAGE_COLORS!=='undefined'&&STORAGE_COLORS[s.color])?STORAGE_COLORS[s.color].light:'#e8d8b0',
       s.kind==='cofre'?'#ffd166':null);
 for(const cf of arr.placedCampfires)mark(cf.tx,cf.ty,1,1,'#ff8c1a','#ffd166');
 for(const pt of arr.placedTorches)if(pt.cave===-1)mark(pt.tx,pt.ty,1,1,'#ffd166');
 for(const mt of arr.placedMeteors)mark(mt.x/T-mt.d/2,mt.y/T-mt.d/2,mt.d,mt.d,'#6e563e','#ff9a3a');
 /* Banderas; la de base con su cuadrado grande de su color. */
 for(const f of arr.placedFlags){
  const cols=(typeof FLAG_COLORS!=='undefined'&&FLAG_COLORS[f.color||0])||['#1e3a8a','#2e56c8'];
  if(f.base){const cx=X(f.tx+.5),cy=Y(f.ty+.5),ss=Math.max(16*dpr,2.4*scale);
   g.fillStyle='#efe0bd';g.fillRect(cx-ss/2-2,cy-ss/2-2,ss+4,ss+4);
   g.fillStyle=cols[0];g.fillRect(cx-ss/2,cy-ss/2,ss,ss)}
  else mark(f.tx,f.ty,1,1,cols[0])}
 /* Enemigos congelados por la pausa, puntos rojos como el minimapa. */
 if(!inCave&&typeof Z!=='undefined'){g.fillStyle='#e02b20';
  for(const z of Z){const cx=X(z.x/T),cy=Y(z.y/T);
   if(cx<-10||cy<-10||cx>W+10||cy>H+10)continue;
   g.beginPath();g.arc(cx,cy,Math.max(2.5*dpr,scaleY*.45),0,7);g.fill()}}
 /* Banderita roja de referencia, solo si ya se pasó por esa zona. */
 if(mmRef&&!inCave&&mmRef.seen){
  const sx=X(mmRef.tx+.5),sy=Y(mmRef.ty+.5),u=dpr;
  g.fillStyle='#2a1a0c';g.fillRect(sx-2*u,sy-14*u,4*u,22*u);
  g.fillStyle='#efe0bd';g.fillRect(sx-1*u,sy-13*u,2*u,20*u);
  g.fillStyle='#d81e2a';g.beginPath();g.moveTo(sx+u,sy-13*u);
  g.lineTo(sx+13*u,sy-8*u);g.lineTo(sx+u,sy-3*u);g.closePath();g.fill()}
 /* Flechita del jugador apuntando a donde mira su cabeza (aim). */
 const px=X(P.x/T),py=Y(P.y/T),u=dpr;
 g.save();g.translate(px,py);g.rotate(typeof aim==='number'?aim:0);
 g.beginPath();g.moveTo(13*u,0);g.lineTo(-8*u,-7.5*u);g.lineTo(-4*u,0);
 g.lineTo(-8*u,7.5*u);g.closePath();
 g.fillStyle='#fff3d0';g.fill();g.strokeStyle='#4a2f14';g.lineWidth=1.6*u;g.stroke();
 g.restore();
}
function openBigMap(){
 if(bigMapOpen||!P||st!=='play')return false;
 if(typeof anyOverlayOpen==='function'&&anyOverlayOpen())return false;
 if(typeof hideGameTooltips==='function')hideGameTooltips();
 ['mmRefQuit','mmBaseTip'].forEach(id=>{const el=$(id);if(el)el.style.display='none'});
 bigMapOpen=true;
 bigMapZoom=1; /* siempre lo más alejado al abrir, aunque antes se acercara */
 bigMapBuildBase(); /* terreno y construcciones de ahora mismo */
 bigMapCX=_bigMapBase.width/2-.5;bigMapCY=_bigMapBase.height/2-.5;
 const el=$('bigMap');if(el)el.hidden=false;
 if(typeof playAU==='function')playAU('mapaAbrir',.9); /* pergamino real */
 drawBigMap();return true}
function closeBigMap(){
 if(!bigMapOpen)return false;
 bigMapOpen=false;_bigMapDrag=null;
 const el=$('bigMap');if(el)el.hidden=true;
 const w=$('wrap');if(w)w.focus();return true}
function toggleBigMap(){return bigMapOpen?closeBigMap():openBigMap()}
{const cv=$('bigMapCv'),btn=$('mapBtn'),close=$('bigMapClose'),ov=$('bigMap');
 if(btn){btn.addEventListener('mousedown',e=>e.stopPropagation());
  btn.onclick=e=>{e.stopPropagation();toggleBigMap()}}
 if(close)close.onclick=e=>{e.stopPropagation();closeBigMap()};
 if(ov){ov.addEventListener('mousedown',e=>{e.stopPropagation();
   /* Sin selector azul de Windows al arrastrar por el label o la ventana:
      nada de selección de texto en todo el mapa (2026-12-15). */
   if(e.target!==close)e.preventDefault();
   if(e.target===ov)closeBigMap()}); /* clic en el margen cierra */
  ov.addEventListener('selectstart',e=>e.preventDefault());
  ov.addEventListener('dragstart',e=>e.preventDefault());}
 if(cv){
  cv.addEventListener('wheel',e=>{e.preventDefault();e.stopPropagation();
   if(!bigMapOpen||!bigMapView)return;
   const r=cv.getBoundingClientRect(),dpr=cv.width/r.width;
   const mx=(e.clientX-r.left)*dpr,my=(e.clientY-r.top)*dpr;
   const tx=(mx-bigMapView.dx)/bigMapView.scaleX-.5;
   const ty=(my-bigMapView.dy)/bigMapView.scaleY-.5;
   bigMapZoom=Math.max(1,Math.min(7,bigMapZoom*Math.exp(-e.deltaY*.0016)));
   const bw=_bigMapBase?_bigMapBase.width:600,bh=_bigMapBase?_bigMapBase.height:600;
   const fitY=bigMapView.H/bh*.99;
   const stretch=Math.min(1.5,(bigMapView.W/bw)/fitY);
   const nsY=fitY*bigMapZoom,nsX=nsY*stretch;
   bigMapCX=tx-(mx-bigMapView.W/2)/nsX;
   bigMapCY=ty-(my-bigMapView.H/2)/nsY;
   drawBigMap()},{passive:false});
  cv.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();
   _bigMapDrag={x:e.clientX,y:e.clientY,cx:bigMapCX,cy:bigMapCY};
   try{cv.setPointerCapture(e.pointerId)}catch(err){}});
  cv.addEventListener('pointermove',e=>{if(!_bigMapDrag||!bigMapView)return;
   const r=cv.getBoundingClientRect(),dpr=cv.width/r.width;
   bigMapCX=_bigMapDrag.cx-(e.clientX-_bigMapDrag.x)*dpr/bigMapView.scaleX;
   bigMapCY=_bigMapDrag.cy-(e.clientY-_bigMapDrag.y)*dpr/bigMapView.scaleY;
   drawBigMap()});
  const endDrag=()=>{_bigMapDrag=null};
  cv.addEventListener('pointerup',endDrag);
  cv.addEventListener('pointercancel',endDrag);
  cv.addEventListener('dblclick',e=>{e.preventDefault();
   if(P){bigMapCX=Math.floor(P.x/T);bigMapCY=Math.floor(P.y/T);drawBigMap()}});
 }
 addEventListener('resize',()=>{if(bigMapOpen)drawBigMap()});
}

/* ===== PILOTO PERSONAJE (rama piloto-personaje-3-alternativas) =====
   3 personajes enteros por código, solo jugador, botón DIOS 11.
   0 = actual, 1 = detallado sombreado, 2 = chibi, 3 = alto estilizado. */
let pilotChar=0;
function drawPilotChar(c,cx,gy,e,o){
 const KS=0.75,v=pilotChar,sw=Math.sin(e.ph||0),moving=!o.idle;
 if(v>=4){drawPilotCharNew(c,cx,gy,e,o);return}
 const d8=o.dir8!==undefined?o.dir8:null;
 const d=d8!==null?[0,0,1,2,2,2,3,0][d8]:e.dir;
 const lean8=(d8!==null&&o.lean!==undefined)?o.lean:0,sq8=(d8!==null&&o.squash)?o.squash:1;
 const TX=(x,y)=>x*sq8+lean8*Math.max(0,-y)*0.055;
 const bob=moving?-Math.abs(sw)*1.1:Math.sin((o.t||0)*2)*0.4;
 const R2=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(cx+TX(x,y)*KS),Math.round(gy+(y+bob)*KS),Math.max(1,Math.round(w*sq8*KS)),Math.max(1,Math.round(h*KS)))};
 const Ln2=(x0,y0,x1,y1,col,t)=>{x0=Math.round(cx+TX(x0,y0)*KS);y0=Math.round(gy+(y0+bob)*KS);x1=Math.round(cx+TX(x1,y1)*KS);y1=Math.round(gy+(y1+bob)*KS);const dx=Math.abs(x1-x0),dy=-Math.abs(y1-y0),sx=x0<x1?1:-1,sy=y0<y1?1:-1;let er=dx+dy;for(;;){c.fillStyle=col;c.fillRect(x0,y0,Math.max(1,Math.round(t*KS)),Math.max(1,Math.round(t*KS)));if(x0===x1&&y0===y1)break;const e2=2*er;if(e2>=dy){er+=dy;x0+=sx}if(e2<=dx){er+=dx;y0+=sy}}};
 const skin=o.skin,skinL=shade(skin,.3),skinD=shade(skin,-.3),skinO=shade(skin,-.55);
 const shirt=o.hit?'#e85a5a':o.shirt,shL=shade(o.shirt,.35),shD=shade(o.shirt,-.35),shO=shade(o.shirt,-.6);
 const pants=o.pants,paL=shade(pants,.35),paD=shade(pants,-.35),paO=shade(pants,-.6);
 const hair=o.hair,haL=shade(hair,.4),haD=shade(hair,-.45),boot=o.shoes||'#4a2f16',boL=shade(boot,.4);
 const OUT='#241a12';
 /* sombra ovalada */
 c.fillStyle='rgba(0,0,0,.35)';c.beginPath();c.ellipse(cx,gy+1,(v===2?11:9.5),3,0,0,6.29);c.fill();
 const liftL=moving?Math.max(0,sw)*3.6:0,liftR=moving?Math.max(0,-sw)*3.6:0;
 const twoH=(o.gun&&typeof WP!=='undefined'&&WP[o.wi]&&WP[o.wi].hands===2)||o.tool0==='bate'||o.tool0==='hachaCombate'||o.tool1==='bate'||o.tool1==='hachaCombate';
 const armSw=(moving&&!twoH)?sw*2.4:0; /* dos manos: brazos firmes en el arma */
 let handL,handR,shoulderY;
 function leg(x,top,bottom,w,flip){
  R2(x-0.7,top,w+1.4,bottom-top,paO);R2(x,top,w,bottom-top-2.4,pants);
  R2(x+(flip?w-1.6:0.4),top+0.8,1.3,Math.max(1,bottom-top-6),paL);
  R2(x+(flip?0.3:w-1.4),top+1,1.1,Math.max(1,bottom-top-5),paD);
  R2(x-0.9,bottom-3.4,w+1.8,3.4,OUT);R2(x-0.4,bottom-3,w+0.8,2.2,boot);R2(x-0.4,bottom-3,w+0.8,0.9,boL)}
 function arm(x,y,len,w,swing,sleeve){
  const hx=x+swing*0.4,hy=y+len;
  Ln2(x,y,hx,hy,OUT,w+1.6);Ln2(x,y,hx,y+len*0.45,sleeve,w);Ln2(hx,y+len*0.45,hx,hy,skin,w-0.6);
  R2(hx-w/2,hy-1,w,2.6,skin);R2(hx-w/2,hy-1,w,0.9,skinL);return[hx,hy+0.6]}
 function face(cxF,top,w,h,big){
  /* ojos según dirección */
  const ey=top+h*0.52,ec=o.eyes||'#17110b';
  if(d===2){const ew=big?3.4:2.6,eh=big?4.2:2.4;
   R2(cxF-w*0.32,ey,ew,eh,'#f6f0e4');R2(cxF+w*0.32-ew,ey,ew,eh,'#f6f0e4');
   R2(cxF-w*0.32+ew*0.35,ey+eh*0.25,ew*0.45,eh*0.6,ec);R2(cxF+w*0.32-ew*0.8,ey+eh*0.25,ew*0.45,eh*0.6,ec);
   R2(cxF-w*0.32+ew*0.4,ey+eh*0.28,0.9,0.9,'#fff');R2(cxF+w*0.32-ew*0.75,ey+eh*0.28,0.9,0.9,'#fff');
   R2(cxF-w*0.36,ey-1.6,ew+0.8,1.1,haD);R2(cxF+w*0.36-ew-0.8,ey-1.6,ew+0.8,1.1,haD);
   R2(cxF-0.5,ey+eh+0.6,1,1.6,skinD);R2(cxF-1.4,top+h-2.2,2.8,0.9,'#8a5a38');
   R2(cxF-w*0.44,ey+eh+0.4,2.2,1.4,'rgba(232,120,110,.55)');R2(cxF+w*0.44-2.2,ey+eh+0.4,2.2,1.4,'rgba(232,120,110,.55)')}
  else if(d!==0){const sgn=d===1?1:-1,ex=cxF+sgn*w*0.16-(big?1.7:1.3);
   R2(ex,ey,big?3.4:2.6,big?4.2:2.4,'#f6f0e4');R2(ex+(sgn>0?1.4:0.3),ey+0.8,1.3,big?2.6:1.5,ec);
   R2(ex,ey-1.6,big?3.4:2.6,1.1,haD);R2(cxF+sgn*(w/2-0.6)-0.5,ey+3.4,1,1.6,skinD)}}
 function head(cxF,top,w,h,big){
  R2(cxF-w/2-0.8,top-0.6,w+1.6,h+1.2,OUT);
  R2(cxF-w/2,top,w,h,skin);R2(cxF-w/2,top,w*0.34,h,skinL);R2(cxF+w/2-w*0.24,top,w*0.24,h,skinD);
  R2(cxF-w/2,top+h-1.4,w,1.4,skinD);
  /* orejas */
  if(d!==0){R2(cxF-w/2-1.6,top+h*0.5,1.8,3,skin);R2(cxF+w/2-0.2,top+h*0.5,1.8,3,skinD)}
  face(cxF,top,w,h,big);
  /* pelo con mechones */
  const long=o.sex==='F'||o.hairStyle===1;
  if(d===0){R2(cxF-w/2-0.8,top-1.4,w+1.6,h*(long?1.25:0.95),haD);R2(cxF-w/2,top-0.8,w,h*(long?1.15:0.85),hair);
   R2(cxF-w/2,top-0.8,w*0.45,2.2,haL);
   for(let i=0;i<4;i++)R2(cxF-w/2+1+i*(w/4),top+h*(long?1.02:0.72),2,3.4,i%2?haD:hair)}
  else{R2(cxF-w/2-0.8,top-1.6,w+1.6,h*0.42,haD);R2(cxF-w/2,top-1,w,h*0.36,hair);
   R2(cxF-w/2,top-1,w*0.5,1.8,haL);
   for(let i=0;i<5;i++){const fx=cxF-w/2+0.6+i*(w-1.2)/5;R2(fx,top+h*0.3,2.2,1.6+(i%2)*1.4,i%2?hair:haD)}
   R2(cxF-w/2-0.8,top+h*0.28,2,h*(long?0.95:0.42),hair);R2(cxF+w/2-1.2,top+h*0.28,2,h*(long?0.95:0.42),haD);
   if(long){R2(cxF-w/2-0.8,top+h*1.1,2,2.6,haD);R2(cxF+w/2-1.2,top+h*1.1,2,2.6,haD)}}
  if(o.beard&&d!==0){R2(cxF-w*0.36,top+h-4.4,w*0.72,4,haD);R2(cxF-1.4,top+h-2.4,2.8,0.9,'#8a5a38')}
  if(o.glasses&&d!==0){R2(cxF-w*0.4,top+h*0.48,w*0.8,0.9,'#141414');R2(cxF-w*0.4,top+h*0.48,0.9,3,'#141414');R2(cxF+w*0.4-0.9,top+h*0.48,0.9,3,'#141414')}}
 if(v===1){ /* DETALLADO SOMBREADO */
  leg(-6.2,-15,-liftL,5,false);leg(1.4,-15,-liftR,5,true);
  R2(-7,-17.4,14,3.4,paO);R2(-6.4,-17,12.8,2.6,pants);R2(-6.4,-15.2,12.8,1,'#2a2018');R2(-1.4,-15.4,2.8,1.8,'#d9b13b');
  handL=arm(-8.6,-26,11,3.6,armSw,shD);
  R2(-8.2,-28.4,16.4,13.4,OUT);R2(-7.4,-27.8,14.8,12.2,shirt);R2(-7.4,-27.8,5,12.2,shL);R2(3.6,-27.8,3.8,12.2,shD);
  R2(-3,-27.8,6,2.4,shD);
  R2(-6.4,-21.6,3.6,3.2,shD);R2(-6.4,-21.6,3.6,1,shO);R2(3,-21.6,3.6,3.2,shD);R2(3,-21.6,3.6,1,shO);
  R2(-7.4,-16.8,14.8,1.2,shD);
  if(o.armor){R2(-7.8,-28.2,15.6,11,'#1e3a24');R2(-7,-27.6,14,9.6,'#2a5a34');R2(-7,-27.6,4.6,9.6,'#3f7a4a');R2(3.2,-27.6,3.8,9.6,'#1e4426')}
  handR=arm(8.6,-26,11,3.6,-armSw,shD);
  R2(-2,-30.6,4,3.4,skinD);head(0,-41.5,12.6,11.4,false);shoulderY=-26;
 }else if(v===2){ /* CHIBI */
  leg(-5.4,-9.5,-liftL*0.7,4.6,false);leg(1,-9.5,-liftR*0.7,4.6,true);
  R2(-6.4,-11.6,12.8,3,paO);R2(-5.8,-11.2,11.6,2.4,pants);
  handL=arm(-7.8,-18.5,8,3.4,armSw,shD);
  R2(-7.6,-20.6,15.2,10.4,OUT);R2(-6.8,-20,13.6,9.2,shirt);R2(-6.8,-20,4.6,9.2,shL);R2(3.2,-20,3.6,9.2,shD);
  R2(-2.6,-20,5.2,2,shD);R2(-3.4,-14.6,6.8,3,shD);R2(-3.4,-14.6,6.8,0.9,shO);
  if(o.armor){R2(-7.2,-20.4,14.4,8.6,'#2a5a34');R2(-7.2,-20.4,4.6,8.6,'#3f7a4a')}
  handR=arm(7.8,-18.5,8,3.4,-armSw,shD);
  head(0,-38.5,17.5,17,true);shoulderY=-18.5;
 }else{ /* ALTO ESTILIZADO con chaqueta */
  leg(-5,-19,-liftL,4.2,false);leg(1,-19,-liftR,4.2,true);
  R2(-5.8,-21,11.6,3,paO);R2(-5.2,-20.6,10.4,2.4,pants);
  handL=arm(-7.2,-33,14,3.2,armSw,shD);
  const jac=shade(o.shirt,-.45),jacL=shade(o.shirt,-.1),jacD=shade(o.shirt,-.65);
  R2(-6.8,-35.6,13.6,16,OUT);R2(-6,-35,12,14.8,jac);R2(-6,-35,4,14.8,jacL);R2(3,-35,3,14.8,jacD);
  R2(-2.2,-35,4.4,13,shirt);R2(-2.2,-35,1.6,13,shL); /* camiseta interior */
  R2(-6,-35.6,3.4,3,jacD);R2(2.6,-35.6,3.4,3,jacD); /* solapas */
  R2(-5.6,-24.6,3,2.8,jacD);R2(2.8,-24.6,3,2.8,jacD); /* bolsillos */
  R2(-6,-21.4,12,1.1,jacD);
  if(o.armor){R2(-6.4,-35.4,12.8,12,'#2a5a34');R2(-6.4,-35.4,4,12,'#3f7a4a');R2(2.8,-35.4,3.6,12,'#1e4426')}
  handR=arm(7.2,-33,14,3.2,-armSw,shD);
  R2(-1.8,-38.2,3.6,3.6,skinD);head(0,-49,11.4,11,false);shoulderY=-33;
 }
 /* objetos en la mano correcta */
 const handOf=side=>side===0?handL:handR;
 if(o.gun){const side=(o.gunHand===0?0:1),h=handOf(side),_rlp=(o.pl&&o.rlp!==undefined)?o.rlp:-1,a=(o.a||0)+(_rlp>=0&&o.wi===11?Math.sin(_rlp*Math.PI)*0.62*(Math.cos(o.a||0)<0?-1:1):0); /* recarga lanzacohetes: tubo baja y sube en 3 s */
  Ln2(side===0?-7:7,shoulderY+1,h[0]+Math.cos(a)*3,h[1]+Math.sin(a)*3,shirt,3.2);
  if(twoH){const sd=Math.max(5.5,Math.min((GUN_LEN[o.wi]||14)-3.2,(GUN_LEN[o.wi]||14)*.55));
   const mx=h[0]+Math.cos(a)*(3+sd)-Math.sin(a)*1.5,my=h[1]+Math.sin(a)*(3+sd)+Math.cos(a)*1.5;
   Ln2(side===0?7:-7,shoulderY+1,mx,my,shirt,3.2);R2(mx-1.7,my-1.7,3.4,3.4,skin)}
  const _gl=GUN_LEN[o.wi]||14,_gtx=Math.round(cx+(h[0]+Math.cos(a)*3)*KS),_gty=Math.round(gy+(h[1]+Math.sin(a)*3+bob)*KS);
  c.save();c.translate(_gtx,_gty);c.rotate(a);
  const G=(x,y,w2,h2,col)=>{c.fillStyle=col;c.fillRect(Math.round(x*KS),Math.round(y*KS),Math.max(1,Math.round(w2*KS)),Math.max(1,Math.round(h2*KS)))};
  G(-1.8,-1.8,3.6,3.6,skin);G(1,-1.4,_gl-5,2.4,'#1b1b1f');G(1,-1.4,_gl-5,0.8,'#55555f');G(_gl-4,-1,4,1.6,'#33333c');G(0,1,2.4,3,'#1b1b1f');c.restore();
  _regMuzzle(_gtx+Math.cos(a)*_gl*KS-Math.sin(a)*(-0.2)*KS,_gty+Math.sin(a)*_gl*KS+Math.cos(a)*(-0.2)*KS,o.wi)}
 if(o.lampHand!==undefined&&o.lampHand>=0){const h=handOf(o.lampHand);
  c.save();c.translate(Math.round(cx+h[0]*KS),Math.round(gy+(h[1]+bob)*KS));c.rotate(o.a||0);
  const F=(x,y,w2,h2,col)=>{c.fillStyle=col;c.fillRect(Math.round(x*KS),Math.round(y*KS),Math.max(1,Math.round(w2*KS)),Math.max(1,Math.round(h2*KS)))};
  F(-1.6,-1.6,3.2,3.2,skin);F(1,-1.3,6.5,2.6,'#141418');F(1,-1.3,6.5,.8,'#3a3a42');F(7.5,-1.7,2,3.4,'#1b1b1f');F(9.2,-1.1,.9,2.2,'#ffd166');c.restore()}
 if(o.torchHand!==undefined&&o.torchHand>=0){const side=o.torchHand,h=handOf(side),tt=(o.t||0)*9+(side?2.1:0);
  const tim=(typeof _torchImg!=='undefined')?_torchImg:null,TW=9.5,TH=23;
  if(tim&&tim.complete&&tim.naturalWidth){const fl=Math.sin(tt)*.5+Math.sin(tt*2.7+1.3)*.35,sway=Math.sin(tt*1.9)*0.9;
   c.save();c.translate(cx+h[0]*KS,gy+(h[1]+bob)*KS);c.scale(KS,KS);c.rotate(Math.sin(tt*.8)*0.045+(side?0.05:-0.05));
   c.drawImage(tim,0,tim.naturalHeight*0.412,tim.naturalWidth,tim.naturalHeight*0.588,-TW/2,-TH*0.74+TH*0.412,TW,TH*0.588);
   const fh=TH*0.44*(1+fl*0.10),fw=TW*(1-fl*0.05);
   c.drawImage(tim,0,0,tim.naturalWidth,tim.naturalHeight*0.429,-fw/2+sway*0.55,-TH*0.74-(fh-TH*0.44),fw,fh);
   c.restore();
   for(let i=0;i<3;i++){const ph=((o.t||0)*0.9+i*0.37)%1;R2(h[0]+Math.sin(ph*9+i*2.4)*2.6,h[1]-TH*0.74-1-ph*7,1.1,1.1,i?'#ffb03a':'#ffd166')}}
  R2(h[0]-1.6,h[1]-1.6,3.2,3.2,skin)}
 for(const side of[0,1]){const tid=side===0?o.tool0:o.tool1;
  if(side===1&&(tid==='bate'||tid==='hachaCombate')&&o.tool0===tid)continue; /* dos manos: una sola arma */
  if(tid&&(PICK_COL[tid]||['axe','hachaPiedra','hachaHierro','hachaAcero','martillo','martilloPiedra','mechero','dinamita','granada','machete','bate','hachaCombate','katana','cuchilloCaza','cuchilloPiedra'].includes(tid))){
   const h=handOf(side);c.save();c.translate(Math.round(cx+h[0]*KS),Math.round(gy+(h[1]+bob)*KS));c.scale(KS,KS);
   drawHeldTool(c,tid,side,o.t);c.restore();R2(h[0]-1.6,h[1]-1.6,3.2,3.2,skin);
   if(tid==='bate'||tid==='hachaCombate'){const h2=handOf(1-side);Ln2(side===0?7:-7,shoulderY+1,h[0],h[1]-2,shirt,3.2);R2(h[0]-1.6,h[1]-3.6,3.2,3.2,skin)}}}
}

/* ===== PILOTO PERSONAJE 4-6 (orden de Stiven 2026-12-08 17:26) =====
   3 alternativas nuevas: altos sin exagerar, silueta con forma (no
   rectangulares), cabeza ovalada, ojos/cabello/ropa/piernas detallados,
   colores vivos, brazos normales (nada de cuerdas) y deditos pequeños
   pero visibles. 4 = sudadera con capucha, 5 = atlético manga corta,
   6 = abrigo largo con bufanda. Formas suaves con contorno, caminar en
   4 direcciones y objeto en la mano de su ranura. */
function _vivid(hex,boost){try{const n=parseInt(hex.slice(1),16);let r=(n>>16)&255,g=(n>>8)&255,b=n&255;const mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/510;if(mx===mn)return hex;let h;const dd=mx-mn;if(mx===r)h=((g-b)/dd+(g<b?6:0));else if(mx===g)h=(b-r)/dd+2;else h=(r-g)/dd+4;h*=60;let s=dd/(255-Math.abs(mx+mn-255)||1);s=Math.min(1,s*(boost||1.3)+0.06);const c2=(1-Math.abs(2*l-1))*s,x=c2*(1-Math.abs((h/60)%2-1)),m=l-c2/2;let R,G,B;if(h<60){R=c2;G=x;B=0}else if(h<120){R=x;G=c2;B=0}else if(h<180){R=0;G=c2;B=x}else if(h<240){R=0;G=x;B=c2}else if(h<300){R=x;G=0;B=c2}else{R=c2;G=0;B=x}const to=v=>Math.max(0,Math.min(255,Math.round((v+m)*255)));return'rgb('+to(R)+','+to(G)+','+to(B)+')'}catch(e){return hex}}
function drawPilotCharNew(c,cx,gy,e,o){
 const v=pilotChar,sw=Math.sin(e.ph||0),moving=!o.idle,KS=0.8;
 const d8=o.dir8!==undefined?o.dir8:null;
 const d=d8!==null?[0,0,1,2,2,2,3,0][d8]:e.dir;
 const lean8=(d8!==null&&o.lean!==undefined)?o.lean:0,sq8=(d8!==null&&o.squash)?o.squash:1;
 const bob=moving?-Math.abs(sw)*1.3:Math.sin((o.t||0)*2)*0.35;
 const skin=o.skin,skinL=shade(skin,.28),skinD=shade(skin,-.26);
 const shirt=_vivid(o.hit?'#e85a5a':o.shirt,1.35),shL=shade(o.shirt,.38),shD=shade(o.shirt,-.34),shDD=shade(o.shirt,-.55);
 const pants=_vivid(o.pants,1.25),paL=shade(o.pants,.34),paD=shade(o.pants,-.34);
 const hair=_vivid(o.hair,1.2),haL=shade(o.hair,.42),haD=shade(o.hair,-.42);
 const boot=o.shoes||'#4a2f16',boL=shade(boot,.42),OUT='#2a1a0e';
 const P4={sh:8.1,wa:6.3,hip:-23.5,sho:-39.5,headCy:-49,hrx:6.3,hry:7.3,legW:4.9,armW:4.5};
 const P5={sh:9.0,wa:6.7,hip:-24,sho:-40,headCy:-49.6,hrx:6.5,hry:7.2,legW:5.2,armW:4.9};
 const P6={sh:7.3,wa:5.7,hip:-24.5,sho:-41,headCy:-50.6,hrx:6.0,hry:7.6,legW:4.5,armW:4.2};
 const Q=v===4?P4:v===5?P5:P6;
 const side=d===1||d===3,sgn=d===3?-1:1,back=d===0;
 c.save();c.translate(cx+lean8*1.6,gy+bob*KS);c.scale(KS*sq8,KS);c.lineJoin='round';c.lineCap='round';
 /* sombra en el suelo (sin bob) */
 c.save();c.translate(0,-bob);c.fillStyle='rgba(0,0,0,.35)';c.beginPath();c.ellipse(0,1.2,10.5,3.1,0,0,6.29);c.fill();c.restore();
 const seg=(x0,y0,x1,y1,col,w)=>{c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke()};
 const segO=(x0,y0,x1,y1,col,w)=>{seg(x0,y0,x1,y1,OUT,w+1.5);seg(x0,y0,x1,y1,col,w)};
 const ell=(x,y,rx,ry,col,stroke)=>{c.beginPath();c.ellipse(x,y,rx,ry,0,0,6.29);c.fillStyle=col;c.fill();if(stroke){c.strokeStyle=OUT;c.lineWidth=1.15;c.stroke()}};
 const rr=(x,y,w,h,r,col,stroke)=>{c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=col;c.fill();if(stroke){c.strokeStyle=OUT;c.lineWidth=1.1;c.stroke()}};
 /* ---- piernas ---- */
 const stride=moving?sw:0;
 function leg(hipX,phase,far){
  const col=far?paD:pants,colL=far?pants:paL;
  let kx,ky,ax,ay;
  if(side){const s2=Math.sin((e.ph||0)+phase);ax=sgn*s2*6.2;ay=-Math.max(0,Math.cos((e.ph||0)+phase))*3.4-1.6;kx=(hipX+ax)/2+sgn*1.6;ky=(Q.hip+ay)/2}
  else{const lift=moving?Math.max(0,Math.sin((e.ph||0)+phase))*3.6:0;ax=hipX*1.12;ay=-1.6-lift;kx=hipX*1.05;ky=(Q.hip+ay)/2}
  segO(hipX,Q.hip+1,kx,ky,col,Q.legW);
  segO(kx,ky,ax,ay+1.4,col,Q.legW-0.7);
  seg(hipX-1.1,Q.hip+2.6,kx-1.1,ky-1,colL,1.25); /* brillo lateral */
  if(v===5&&!side){rr(hipX+(hipX<0?-3.4:0.6),Q.hip+5.4,2.9,3.6,0.8,paD,true)} /* bolsillo cargo */
  /* zapato */
  const fx=side?ax+sgn*1.7:ax,fy=ay+0.4;
  if(v===4){rr(fx-3.1,fy-2.2,6.6,3,1.4,'#f2ede2',true);rr(fx-3.1,fy+0.1,6.6,1.1,0.5,shirt,false);seg(fx-1.4,fy-1.9,fx+1.2,fy-1.9,'#c9c2b2',0.8)}
  else if(v===5){rr(fx-3.2,fy-3.4,6.8,4.2,1.2,boot,true);rr(fx-3.2,fy+0.2,6.8,1.1,0.5,shade(boot,-.4),false);seg(fx-1.6,fy-2.6,fx+1.4,fy-2.6,boL,0.9)}
  else{rr(fx-3.3,fy-2.4,7,3.1,1.5,boot,true);seg(fx-2.2,fy-1.8,fx+1.8,fy-1.8,boL,1)}
  return[ax,ay]}
 /* ---- brazos y manos con deditos ---- */
 function hand(x,y,grip,flip){
  ell(x,y,2.35,2.6,skin,true);
  ell(x-0.7,y-0.9,1.15,1.3,skinL,false);
  if(grip){for(let i=0;i<3;i++){const fy=y-1.15+i*1.25;seg(x-1.7,fy,x+1.7,fy+0.35,OUT,1.75);seg(x-1.7,fy,x+1.7,fy+0.35,skin,1.15)}}
  else{for(let i=0;i<4;i++){const fx=x-1.65+i*1.1,fl=2.15-(i===0||i===3?0.55:0);seg(fx,y+1.9,fx+(i-1.5)*0.34,y+1.9+fl,OUT,1.8);seg(fx,y+1.9,fx+(i-1.5)*0.34,y+1.9+fl,skin,1.18)}
   const tx=x+(flip?-2.2:2.2);seg(tx,y+0.4,tx+(flip?-0.9:0.9),y+2,OUT,1.8);seg(tx,y+0.4,tx+(flip?-0.9:0.9),y+2,skin,1.18)}}
 const twoH=(o.gun&&typeof WP!=='undefined'&&WP[o.wi]&&WP[o.wi].hands===2)||o.tool0==='bate'||o.tool0==='hachaCombate'||o.tool1==='bate'||o.tool1==='hachaCombate';
 function arm(shX,phase,far){
  const sleeveCol=far?shD:shirt;
  let ex,ey,hx,hy;const mv=moving&&!twoH; /* dos manos: brazos firmes */
  if(side){const s2=Math.sin((e.ph||0)+phase);hx=sgn*(2.2+(mv?s2*4.6:0.6));hy=-25.5+Math.abs(mv?s2:0)*1.2;ex=(shX+hx)/2+sgn*1.2;ey=(Q.sho+hy)/2+1}
  else{const swY=mv?Math.sin((e.ph||0)+phase)*2.1:0;hx=shX+(shX<0?-2.7:2.7);hy=-25.8+swY;ex=shX+(shX<0?-2.2:2.2);ey=(Q.sho+hy)/2+0.8}
  segO(shX,Q.sho+1.6,ex,ey,sleeveCol,Q.armW);
  if(v===5){ /* manga corta: antebrazo de piel */
   segO(ex,ey,hx,hy-1.6,far?skinD:skin,Q.armW-0.8);
   seg(shX,Q.sho+2.2,ex,ey-0.6,far?shirt:shL,1.3);
  }else{
   segO(ex,ey,hx,hy-1.8,sleeveCol,Q.armW-0.6);
   seg(shX+(shX<0?-1:1),Q.sho+2.6,ex+(shX<0?-0.8:0.8),ey,far?shirt:shL,1.25);
   rr(hx-2.15,hy-3.1,4.3,1.9,0.8,far?shDD:shD,true); /* puño de la manga */
  }
  return[hx,hy]}
 /* ---- torso con forma (hombros y cintura suaves) ---- */
 function torso(){
  const hemY=v===6?-17.5:Q.hip+2.6,shW=side?Q.sh*0.62:Q.sh,waW=side?Q.wa*0.66:Q.wa;
  const path=()=>{c.beginPath();c.moveTo(-shW,Q.sho+2.2);c.quadraticCurveTo(-shW-0.4,Q.sho-0.6,-shW*0.55,Q.sho-1.5);c.lineTo(shW*0.55,Q.sho-1.5);c.quadraticCurveTo(shW+0.4,Q.sho-0.6,shW,Q.sho+2.2);c.quadraticCurveTo(waW+0.7,(Q.sho+hemY)/2,waW+0.5,hemY-1.6);c.quadraticCurveTo(waW+0.4,hemY,waW-0.6,hemY);c.lineTo(-waW+0.6,hemY);c.quadraticCurveTo(-waW-0.4,hemY,-waW-0.5,hemY-1.6);c.quadraticCurveTo(-waW-0.7,(Q.sho+hemY)/2,-shW,Q.sho+2.2);c.closePath()};
  if(v===4&&back){ell(0,Q.sho+1.5,5.6,4.6,shD,true);ell(0,Q.sho+1.2,4.2,3.3,shDD,false)} /* capucha detrás */
  path();c.fillStyle=shirt;c.fill();c.strokeStyle=OUT;c.lineWidth=1.3;c.stroke();
  c.save();path();c.clip();
  c.fillStyle=shL;c.fillRect(-shW-1,Q.sho-2,shW*0.72,hemY-Q.sho+3);
  c.fillStyle=shD;c.fillRect(shW*0.42,Q.sho-2,shW*0.75,hemY-Q.sho+3);
  if(!back){c.fillStyle='rgba(255,255,255,.14)';c.fillRect(-shW*0.62,Q.sho-1.5,1.6,hemY-Q.sho+2)}
  if(o.armor){c.fillStyle='#2a5a34';c.fillRect(-shW-1,Q.sho-2,(shW+1)*2,hemY-Q.sho+1);c.fillStyle='#3f7a4a';c.fillRect(-shW-1,Q.sho-2,shW*0.8,hemY-Q.sho+1);c.fillStyle='#1e4426';c.fillRect(shW*0.4,Q.sho-2,shW*0.8,hemY-Q.sho+1)}
  c.restore();
  if(back){seg(-waW+1,hemY-2.2,waW-1,hemY-2.2,shD,1.2)}
  else if(v===4){
   if(!side){rr(-4.4,hemY-6.4,8.8,5.2,1.6,shD,true);seg(-4.4,hemY-6.4,-2.4,hemY-3.4,shDD,1.1);seg(4.4,hemY-6.4,2.4,hemY-3.4,shDD,1.1);
    seg(-1.7,Q.sho+1.8,-2.1,Q.sho+6.4,'#fff3d0',1.15);seg(1.7,Q.sho+1.8,2.1,Q.sho+6.4,'#fff3d0',1.15);ell(-2.1,Q.sho+6.8,0.85,0.85,'#d9b13b',true);ell(2.1,Q.sho+6.8,0.85,0.85,'#d9b13b',true)}
   seg(-waW+0.8,hemY-1.9,waW-0.8,hemY-1.9,shD,1.5);
  }else if(v===5){
   if(!side){ell(0,Q.sho+8.6,3.4,3.4,shL,false);ell(0,Q.sho+8.6,2.3,2.3,'#fff3d0',false);ell(0,Q.sho+8.6,1.25,1.25,shD,false);
    seg(-waW+0.6,Q.hip+1.2,waW-0.6,Q.hip+1.2,'#2a2018',2);rr(-1.6,Q.hip+0.1,3.2,2.2,0.5,'#d9b13b',true)}
  }else{ /* abrigo abierto + bufanda */
   if(!side){c.beginPath();c.moveTo(-3.1,Q.sho+0.6);c.lineTo(3.1,Q.sho+0.6);c.lineTo(2.2,hemY);c.lineTo(-2.2,hemY);c.closePath();c.fillStyle='#fff6e6';c.fill();c.strokeStyle=OUT;c.lineWidth=1;c.stroke();
    seg(-3.1,Q.sho+0.6,-2.2,hemY,shDD,1.5);seg(3.1,Q.sho+0.6,2.2,hemY,shDD,1.5);
    ell(-3.6,-20.5,0.8,0.8,'#d9b13b',true);ell(3.6,-20.5,0.8,0.8,'#d9b13b',true)}
   rr(-4.6,Q.sho-0.4,9.2,3.6,1.7,'#e8b13a',true);seg(-4.6,Q.sho+1.4,4.6,Q.sho+1.4,'#c98f1e',1.1);
   if(!side){rr(2.2,Q.sho+2.6,3,6.4,1.2,'#e8b13a',true);seg(2.6,Q.sho+8.2,4.8,Q.sho+8.2,'#c98f1e',1)}
  }
 }
 /* ---- cabeza ovalada ---- */
 function head(){
  const cy=Q.headCy,rx=side?Q.hrx*0.92:Q.hrx,ry=Q.hry,hx=side?sgn*0.8:0;
  const long=o.sex==='F'||o.hairStyle===1;
  seg(hx-1.9,cy+ry-1.6,hx-1.9,Q.sho+0.6,skinD,3.6);seg(hx+1.9,cy+ry-1.6,hx+1.9,Q.sho+0.6,skinD,3.6);
  if(!back&&!side){ell(-rx-0.5,cy+1,1.35,1.9,skin,true);ell(rx+0.5,cy+1,1.35,1.9,skinD,true)}
  if(side)ell(hx-sgn*(rx-0.4),cy+0.8,1.25,1.8,skinD,true);
  ell(hx,cy,rx,ry,skin,true);
  c.save();c.beginPath();c.ellipse(hx,cy,rx,ry,0,0,6.29);c.clip();
  c.fillStyle=skinL;c.fillRect(hx-rx,cy-ry,rx*0.85,ry*2);
  c.fillStyle=skinD;c.globalAlpha=.55;c.fillRect(hx+rx*0.45,cy-ry,rx*0.6,ry*2);c.globalAlpha=1;
  c.restore();
  if(side){ell(hx+sgn*(rx+0.55),cy+1.7,1.15,1.5,skin,true)} /* nariz de perfil */
  if(!back){
   const ec=o.eyes||'#2a1a10';
   const eye=(ex,ey)=>{ell(ex,ey,1.7,2.2,'#ffffff',false);ell(ex+(side?sgn*0.45:0),ey+0.3,1.02,1.45,ec,false);ell(ex+(side?sgn*0.45:0),ey+0.42,0.54,0.85,'#120b06',false);ell(ex-0.4,ey-0.65,0.44,0.44,'#ffffff',false);c.strokeStyle=OUT;c.lineWidth=0.95;c.beginPath();c.ellipse(ex,ey,1.7,2.2,0,Math.PI*1.08,Math.PI*1.92);c.stroke()};
   if(side){eye(hx+sgn*2.5,cy+0.9);seg(hx+sgn*1.1,cy-1.9,hx+sgn*3.9,cy-2.3,haD,1.25);
    c.strokeStyle='#8a5a38';c.lineWidth=1;c.beginPath();c.arc(hx+sgn*3.4,cy+3.9,1.5,sgn>0?0.25:Math.PI-1.15,sgn>0?1.15:Math.PI-0.25);c.stroke();
    ell(hx+sgn*1.2,cy+3.4,1.5,0.95,'rgba(240,130,115,.5)',false)}
   else{eye(-2.75,cy+0.9);eye(2.75,cy+0.9);
    seg(-4.35,cy-1.85,-1.25,cy-2.3,haD,1.3);seg(1.25,cy-2.3,4.35,cy-1.85,haD,1.3);
    seg(0,cy+1.6,-0.55,cy+3.1,skinD,1.05);
    c.strokeStyle='#8a5a38';c.lineWidth=1.1;c.beginPath();c.arc(0,cy+3.5,1.9,0.3,Math.PI-0.3);c.stroke();
    ell(-4.15,cy+3.3,1.55,0.95,'rgba(240,130,115,.5)',false);ell(4.15,cy+3.3,1.55,0.95,'rgba(240,130,115,.5)',false)}
  }
  /* cabello */
  const cap=(col,dy,hh)=>{c.beginPath();c.ellipse(hx,cy+dy,rx+0.55,ry+0.4,0,Math.PI,Math.PI*2);c.quadraticCurveTo(hx+rx+0.55,cy+dy+hh,hx+rx*0.55,cy+dy+hh*0.72);c.quadraticCurveTo(hx,cy+dy+hh*1.12,hx-rx*0.55,cy+dy+hh*0.72);c.quadraticCurveTo(hx-rx-0.55,cy+dy+hh,hx-rx-0.55,cy+dy);c.closePath();c.fillStyle=col;c.fill();c.strokeStyle=OUT;c.lineWidth=1.15;c.stroke()};
  if(back){c.beginPath();c.ellipse(hx,cy+0.6,rx+0.7,ry+(long?5.5:2.2),0,0,6.29);c.fillStyle=hair;c.fill();c.strokeStyle=OUT;c.lineWidth=1.2;c.stroke();
   c.save();c.beginPath();c.ellipse(hx,cy+0.6,rx+0.7,ry+(long?5.5:2.2),0,0,6.29);c.clip();c.globalAlpha=.35;c.fillStyle=haL;c.fillRect(hx-rx-1,cy-ry-1,rx*0.55,ry*2+8);c.globalAlpha=1;c.fillStyle=haD;c.fillRect(hx+rx*0.45,cy-ry-1,rx*0.7,ry*2+8);c.restore();
   for(let i=-2;i<=2;i++)seg(hx+i*2.3,cy-ry+1.6,hx+i*2.7,cy+ry+(long?4.4:1.2),haD,1.05)}
  else if(v===5){ /* pelo en punta */
   cap(hair,-2.7,2.4);
   for(let i=0;i<6;i++){const px2=hx-rx+1+i*(rx*2-2)/5,py2=cy-ry+1.4-Math.sin(i/5*Math.PI)*1.6;c.beginPath();c.moveTo(px2-1.7,py2+2.4);c.lineTo(px2+0.4,py2-3.1);c.lineTo(px2+2,py2+2.4);c.closePath();c.fillStyle=i%2?haD:hair;c.fill();c.strokeStyle=OUT;c.lineWidth=1;c.stroke()}
   seg(hx-rx*0.55,cy-ry+0.6,hx-rx*0.1,cy-ry-0.4,haL,1.5);
  }else if(v===6){ /* pelo partido, mechones laterales largos */
   cap(hair,-2.6,2.8);
   seg(hx-0.4,cy-ry-0.2,hx-rx*0.72,cy-ry+2.6,haD,1.3);
   seg(hx-rx*0.62,cy-ry+0.4,hx-rx*0.25,cy-ry-0.5,haL,1.6);
   if(!side){rr(-rx-1.5,cy-2.6,2.7,long?13:8.5,1.3,hair,true);rr(rx-1.2,cy-2.6,2.7,long?13:8.5,1.3,haD,true)}
   else rr(hx-sgn*(rx+0.9)-1.3,cy-2.6,2.7,long?13:8.5,1.3,haD,true);
  }else{ /* flequillo barrido */
   cap(hair,-2.7,2.7);
   c.beginPath();c.ellipse(hx-rx*0.34,cy-ry+1.7,rx*0.72,2.2,-0.32,0,6.29);c.fillStyle=haL;c.fill();
   for(let i=0;i<4;i++)ell(hx-rx+1.6+i*(rx*2-3.2)/3,cy-ry+2.9+(i%2)*0.7,1.6,1.3,i%2?haD:hair,false);
   if(long&&!side){rr(-rx-1.4,cy-2.2,2.6,11.5,1.25,hair,true);rr(rx-1.2,cy-2.2,2.6,11.5,1.25,haD,true)}
  }
  if(o.beard&&!back){c.beginPath();c.ellipse(hx,cy+ry-2.7,rx*0.72,3.1,0,0.15,Math.PI-0.15);c.quadraticCurveTo(hx,cy+ry+0.6,hx-rx*0.72,cy+ry-2.7);c.closePath();c.fillStyle=haD;c.globalAlpha=.92;c.fill();c.globalAlpha=1}
  if(o.glasses&&!back){c.strokeStyle='#141414';c.lineWidth=1.05;if(side){c.beginPath();c.ellipse(hx+sgn*2.5,cy+0.5,2.15,2.4,0,0,6.29);c.stroke();seg(hx+sgn*0.4,cy-0.4,hx-sgn*rx*0.7,cy-0.9,'#141414',1)}else{for(const gx of[-2.75,2.75]){c.beginPath();c.ellipse(gx,cy+0.5,2.15,2.4,0,0,6.29);c.stroke()}seg(-0.6,cy+0.1,0.6,cy+0.1,'#141414',1.1)}}
 }
 /* ---- orden de dibujo ---- */
 const gripL=(o.gun&&o.gunHand===0)||o.lampHand===0||o.torchHand===0||!!o.tool0;
 const gripR=(o.gun&&o.gunHand!==0)||o.lampHand===1||o.torchHand===1||!!o.tool1;
 let handL,handR;
 if(side){
  leg(sgn*1.2,Math.PI,true);
  handL=arm(sgn*2.4,Math.PI,true); /* brazo lejano */
  torso();head();
  leg(sgn*1.2,0,false);
  handR=arm(sgn*3.4,0,false); /* brazo cercano */
  if(sgn<0){const t2=handL;handL=handR;handR=t2}
 }else{
  leg(-3.5,0,false);leg(3.5,Math.PI,false);
  handL=arm(-Q.sh+0.6,0,false);
  torso();head();
  handR=arm(Q.sh-0.6,Math.PI,false);
 }
 /* objetos en la mano correcta, con deditos agarrando */
 const handOf=s2=>s2===0?handL:handR;
 const item=(h,draw)=>{c.save();c.translate(h[0],h[1]);draw();c.restore();hand(h[0],h[1],true,h[0]<0)};
 if(o.gun){const s2=o.gunHand===0?0:1,h=handOf(s2),_rlp=(o.pl&&o.rlp!==undefined)?o.rlp:-1,a=(o.a||0)+(_rlp>=0&&o.wi===11?Math.sin(_rlp*Math.PI)*0.62*(Math.cos(o.a||0)<0?-1:1):0); /* recarga lanzacohetes: tubo baja y sube en 3 s */
  seg(s2===0?-Q.sh+0.6:Q.sh-0.6,Q.sho+2,h[0]+Math.cos(a)*2.6,h[1]+Math.sin(a)*2.6,shirt,4);
  if(twoH){const sd=Math.max(5.5,Math.min((GUN_LEN[o.wi]||14.3)-3.2,(GUN_LEN[o.wi]||14.3)*.55));
   const mx=h[0]+Math.cos(a)*(2.6+sd)-Math.sin(a)*1.5,my=h[1]+Math.sin(a)*(2.6+sd)+Math.cos(a)*1.5;
   seg(s2===0?Q.sh-0.6:-Q.sh+0.6,Q.sho+2,mx,my,shirt,4);hand(mx,my,true,mx<0)}
  const _gl=GUN_LEN[o.wi]||14.3;
  item([h[0]+Math.cos(a)*2.6,h[1]+Math.sin(a)*2.6],()=>{c.rotate(a);rr(0.6,-1.5,_gl-4.8,2.6,0.7,'#1b1b1f',true);rr(0.6,-1.5,_gl-4.8,0.9,0.4,'#55555f',false);rr(_gl-4.2,-1.1,4.2,1.8,0.5,'#33333c',true);rr(-0.4,0.8,2.6,3.4,0.6,'#1b1b1f',true)});
  {const _px=h[0]+Math.cos(a)*2.6+Math.cos(a)*_gl-Math.sin(a)*(-0.2),_py=h[1]+Math.sin(a)*2.6+Math.sin(a)*_gl+Math.cos(a)*(-0.2);
   _regMuzzle(cx+lean8*1.6+_px*KS*sq8,gy+bob*KS+_py*KS,o.wi)}}
 if(o.lampHand!==undefined&&o.lampHand>=0){const h=handOf(o.lampHand);
  item(h,()=>{c.rotate(o.a||0);rr(0.8,-1.4,6.8,2.8,0.8,'#141418',true);rr(0.8,-1.4,6.8,0.9,0.4,'#3a3a42',false);rr(7.6,-1.9,2.2,3.8,0.6,'#1b1b1f',true);rr(9.5,-1.2,1,2.4,0.4,'#ffd166',false)})}
 if(o.torchHand!==undefined&&o.torchHand>=0){const s2=o.torchHand,h=handOf(s2),tt=(o.t||0)*9+(s2?2.1:0);
  const tim=(typeof _torchImg!=='undefined')?_torchImg:null,TW=10.5,TH=25;
  if(tim&&tim.complete&&tim.naturalWidth){const fl=Math.sin(tt)*.5+Math.sin(tt*2.7+1.3)*.35,sway=Math.sin(tt*1.9)*0.9;
   c.save();c.translate(h[0],h[1]);c.rotate(Math.sin(tt*.8)*0.045+(s2?0.05:-0.05));
   c.drawImage(tim,0,tim.naturalHeight*0.412,tim.naturalWidth,tim.naturalHeight*0.588,-TW/2,-TH*0.74+TH*0.412,TW,TH*0.588);
   const fh=TH*0.44*(1+fl*0.10),fw=TW*(1-fl*0.05);
   c.drawImage(tim,0,0,tim.naturalWidth,tim.naturalHeight*0.429,-fw/2+sway*0.55,-TH*0.74-(fh-TH*0.44),fw,fh);
   c.restore();
   for(let i=0;i<3;i++){const ph=((o.t||0)*0.9+i*0.37)%1;ell(h[0]+Math.sin(ph*9+i*2.4)*2.8,h[1]-TH*0.74-1-ph*7.5,0.62,0.62,i?'#ffb03a':'#ffd166',false)}}
  hand(h[0],h[1],true,h[0]<0)}
 for(const side of[0,1]){const tid=side===0?o.tool0:o.tool1;
  if(side===1&&(tid==='bate'||tid==='hachaCombate')&&o.tool0===tid)continue; /* dos manos: una sola arma */
  if(tid&&(PICK_COL[tid]||['axe','hachaPiedra','hachaHierro','hachaAcero','martillo','martilloPiedra','mechero','dinamita','granada','machete','bate','hachaCombate','katana','cuchilloCaza','cuchilloPiedra'].includes(tid))){
   const h=handOf(side);item(h,()=>drawHeldTool(c,tid,side,o.t));
   if(tid==='bate'||tid==='hachaCombate'){seg(side===0?Q.sh-0.6:-Q.sh+0.6,Q.sho+2,h[0],h[1]-2.4,shirt,4);hand(h[0],h[1]-2.4,true,h[0]<0)}}}
 /* manos libres con deditos visibles */
 if(!gripL)hand(handL[0],handL[1],false,true);
 if(!gripR)hand(handR[0],handR[1],false,false);
 c.restore();
}

/* ---------- METEORITO: cráter, roca y caída (2026-12-12) ----------
   Cráter en capa suelo (tierra destruida oscura con borde levantado y
   pedacitos esparcidos, todo determinista por la semilla de la roca);
   la roca principal se dibuja en orden de profundidad y queda para
   siempre. La caída usa la hoja Pixelbolt de explosión como estela de
   fuego detrás de la roca, entrando en el encuadre durante 2 s. */
function meteorRng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function drawMeteorCraters(cx,cy){if(typeof placedMeteors==='undefined'||inCave)return;for(const m of placedMeteors){const r=m.d*T/2,sx=m.x-cx,sy=m.y+r*.18-cy;if(sx<-r*2||sx>VW+r*2||sy<-r*2||sy>VH+r*2)continue;const rng=meteorRng(m.seed);X.save();X.fillStyle='rgba(38,28,18,.88)';X.beginPath();X.ellipse(sx,sy,r*1.32,r*.82,0,0,7);X.fill();X.fillStyle='rgba(62,46,30,.9)';X.beginPath();X.ellipse(sx,sy,r*1.14,r*.68,0,0,7);X.fill();X.fillStyle='rgba(24,17,11,.92)';X.beginPath();X.ellipse(sx,sy,r*.92,r*.54,0,0,7);X.fill();for(let i=0;i<46;i++){const a=rng()*6.283,dd=r*(.95+rng()*.85),px=sx+Math.cos(a)*dd,py=sy+Math.sin(a)*dd*.62,s=2+rng()*6;X.fillStyle=['#5a4632','#7a6248','#3e3226','#8a7460'][i%4];X.beginPath();X.moveTo(px-s,py);X.lineTo(px,py-s*.7);X.lineTo(px+s,py);X.lineTo(px,py+s*.55);X.closePath();X.fill()}for(let i=0;i<26;i++){const a=rng()*6.283,dd=r*(.4+rng()*.7),px=sx+Math.cos(a)*dd,py=sy+Math.sin(a)*dd*.6;X.fillStyle='rgba(255,122,42,'+(.12+rng()*.2)+')';X.fillRect(px,py,3,2)}X.restore()}}
function drawMeteorRock(m,cx,cy){const r=m.d*T/2,sx=m.x-cx,baseY=m.y+r*.55-cy;if(sx<-r*2||sx>VW+r*2||baseY<-r*2.4||baseY>VH+r*2)return;const rng=meteorRng(m.seed^0x51ab);const pts=[];const n=11;for(let i=0;i<n;i++){const a=Math.PI*(i/(n-1));const wob=.82+rng()*.3;pts.push([sx-Math.cos(a)*r*.84*wob,baseY-Math.sin(a)*r*1.28*wob])}X.save();X.fillStyle='rgba(0,0,0,.35)';X.beginPath();X.ellipse(sx,baseY+4,r*.98,r*.2,0,0,7);X.fill();X.beginPath();X.moveTo(sx-r*.95,baseY);for(const p of pts)X.lineTo(p[0],p[1]);X.lineTo(sx+r*.95,baseY);X.closePath();X.fillStyle='#4a4038';X.fill();X.clip();for(let i=0;i<26;i++){const px=sx+(rng()*2-1)*r*.9,py=baseY-rng()*r*1.05,s=r*(.1+rng()*.24);X.fillStyle=['#5d5044','#3a322a','#6e5f4e','#2e2822','#7a6a56'][i%5];X.beginPath();X.moveTo(px-s,py);X.lineTo(px,py-s*.8);X.lineTo(px+s,py+s*.2);X.lineTo(px-s*.2,py+s*.7);X.closePath();X.fill()}X.fillStyle='rgba(255,214,170,.20)';X.beginPath();X.ellipse(sx-r*.34,baseY-r*.78,r*.4,r*.26,-.5,0,7);X.fill();X.strokeStyle='rgba(255,110,36,.55)';X.lineWidth=2;for(let i=0;i<6;i++){let px=sx+(rng()*2-1)*r*.6,py=baseY-r*(.25+rng()*.6);X.beginPath();X.moveTo(px,py);for(let j=0;j<4;j++){px+=(rng()*2-1)*r*.16;py+=rng()*r*.14;X.lineTo(px,py)}X.stroke()}X.restore();X.save();X.strokeStyle='rgba(20,14,10,.8)';X.lineWidth=2;X.beginPath();X.moveTo(sx-r*.95,baseY);for(const p of pts)X.lineTo(p[0],p[1]);X.lineTo(sx+r*.95,baseY);X.stroke();X.restore()}
function drawMeteorFall(cx,cy){
 /* Corrección 2026-12-12 (Stiven: «la roca aparece por arriba y la bola
    de fuego por un lado a la izquierda, parecen dos cosas distintas»):
    la roca se dibujaba en la X del impacto mientras el fuego seguía la
    trayectoria. Ahora roca, bola de fuego y estela son UN SOLO CUERPO:
    el centro de la roca ES el centro de la bola de fuego, y la estela
    sale pegada detrás de la roca en la misma diagonal de caída. */
 if(typeof meteorFx==='undefined'||!meteorFx||inCave)return;
 const fx=meteorFx,p=Math.min(1,fx.t/fx.dur),e=p*p*(3-2*p)*.35+p*.65;
 /* posición actual del cuerpo en pantalla (una sola para todo) */
 const x=fx.sx+(fx.x-fx.sx)*e-cx,y=fx.sy+(fx.y-fx.sy)*e-cy;
 const r=fx.d*T/2*(.55+.45*p);
 /* dirección de caída (diagonal) y su contraria: hacia ahí va la estela */
 const dl=Math.hypot(fx.x-fx.sx,fx.y-fx.sy)||1,ux=(fx.x-fx.sx)/dl,uy=(fx.y-fx.sy)/dl;
 X.save();
 /* sombra en el punto de impacto, crece al acercarse */
 X.fillStyle='rgba(0,0,0,'+(.12+.3*p)+')';
 X.beginPath();X.ellipse(fx.x-cx,fx.y+r*.2-cy,r*.9*p+8,r*.28*p+3,0,0,7);X.fill();
 /* ESTELA: cono de fuego pegado detrás de la roca, en la misma diagonal.
    Nace en el centro de la roca (sin hueco) y se afina hacia atrás. */
 const tailLen=r*4.6,steps=14;
 for(let i=steps;i>=0;i--){
  const f=i/steps;                       /* 0 = en la roca, 1 = punta trasera */
  const tx=x-ux*tailLen*f,ty=y-uy*tailLen*f;
  const rad=r*(1.05-.82*f)*(0.92+0.08*Math.sin(fx.t*22-i*1.7));
  const g=X.createRadialGradient(tx,ty,1,tx,ty,Math.max(2,rad));
  const a=.62*(1-f)+.06;
  g.addColorStop(0,'rgba(255,214,130,'+a+')');
  g.addColorStop(.45,'rgba(255,128,40,'+(a*.75)+')');
  g.addColorStop(1,'rgba(200,60,20,0)');
  X.fillStyle=g;X.beginPath();X.arc(tx,ty,Math.max(2,rad),0,7);X.fill();
 }
 /* hoja Pixelbolt de explosión como lenguas de fuego sobre la estela,
    centradas EN la trayectoria y pegadas al cuerpo (nunca a un lado) */
 const im=(typeof explosionImg==='function')?explosionImg():null;
 if(im&&im.complete&&im.naturalWidth){
  X.imageSmoothingEnabled=false;
  for(let i=3;i>=0;i--){
   const back=r*(0.55+i*0.95);
   const tx=x-ux*back,ty=y-uy*back;
   const fr=Math.min(31,Math.floor(Math.max(0,fx.t-i*.09)/.042)%32);
   const w=r*2.15*(1-i*.17);
   X.globalAlpha=.82-i*.18;
   X.drawImage(im,(fr%8)*64,Math.floor(fr/8)*64,64,64,tx-w/2,ty-w/2,w,w);
  }
  X.globalAlpha=1;
 }
 /* resplandor centrado en la roca */
 const g2=X.createRadialGradient(x,y,2,x,y,r*1.7);
 g2.addColorStop(0,'rgba(255,233,160,.85)');
 g2.addColorStop(.45,'rgba(255,140,50,.45)');
 g2.addColorStop(1,'rgba(255,90,30,0)');
 X.fillStyle=g2;X.beginPath();X.arc(x,y,r*1.7,0,7);X.fill();
 /* LA ROCA en la posición actual del cuerpo: su centro visual coincide
    con el centro de la bola de fuego (x,y). drawMeteorRock dibuja desde
    baseY=m.y+r*.55-cy hacia arriba ~r*1.28, así que m.y se ajusta para
    que el centro de la roca caiga justo en (x,y). */
 const m={x:x+cx,y:y+cy+r*.09,d:fx.d*(.55+.45*p),seed:fx.seed};
 drawMeteorRock(m,cx,cy);
 /* llamas delanteras lamiendo el frente de la roca (mismo cuerpo) */
 for(let i=0;i<7;i++){
  const a=Math.atan2(uy,ux)+(i-3)*.42+Math.sin(fx.t*18+i*2.1)*.12;
  const fx2=x+Math.cos(a)*r*.78,fy2=y+Math.sin(a)*r*.78;
  const rad=r*(.34-.05*Math.abs(i-3));
  const g3=X.createRadialGradient(fx2,fy2,1,fx2,fy2,Math.max(2,rad));
  g3.addColorStop(0,'rgba(255,226,150,.75)');
  g3.addColorStop(.55,'rgba(255,130,45,.45)');
  g3.addColorStop(1,'rgba(255,90,30,0)');
  X.fillStyle=g3;X.beginPath();X.arc(fx2,fy2,Math.max(2,rad),0,7);X.fill();
 }
 X.restore();
}
