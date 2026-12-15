/* renderer.js — Render: chunks, tiles, objetos, luz, clima y personajes.
   Scripts clásicos con globales compartidas: cargar en el orden de index.html. */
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
function burnFlameImg(){if(_burnFlameImg)return _burnFlameImg;if(typeof document==='undefined')return null;const im=new Image();im.src='data:image/png;base64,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';_burnFlameImg=im;return im}
/* Charcos de lluvia (piloto Pixelbolt, 2026-12-11): cuerpo del charco
   en el suelo casi TRANSPARENTE (corrección de Stiven 22:02: nada de
   masa azul tipo slime; se ve el suelo de debajo, solo un velo húmedo
   con brillo/onda sutil) y salpicadura/ondas con la hoja Pixelbolt
   charco_salpica (48x32 por frame, rejilla 11x2: salpica 0-11, onda
   12-21), también en tono transparente. La lógica (formación tras
   minutos de juego de lluvia, crecimiento gradual, secado lento fuera
   de vista) vive en puddleTick (update.js). */
let _puddleImg=null;
function puddleImg(){if(_puddleImg)return _puddleImg;if(typeof document==='undefined')return null;const im=new Image();im.src='data:image/png;base64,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';_puddleImg=im;return im}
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
function explosionImg(){if(_explosionImg)return _explosionImg;if(typeof document==='undefined')return null;const im=new Image();im.src='data:image/png;base64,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';_explosionImg=im;return im}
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
function leafImg(){if(_leafImg)return _leafImg;if(typeof document==='undefined')return null;const im=new Image();im.src='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAIAAAAAwCAYAAADZ9HK+AAAChklEQVR4nO2aIY4cMRBFfYyAsJCgRYuWLAnKEQbkAJsT7BxhTrJ02eKwoOBIOUMUFNqRgVtfTnu6flWNLM38J5XG5Nevqra7DaYUIYQQQoiO59fDUmN2HbfKtPk347dfxzXYYlDf1vX37nBPNYS+rDYDr3+k/6z5b61Nwt68L8SSAzWPx89rAx49o93qgz1FUf9I/5H5f/30YakxyrFbOIpr1MIxWtJzuxjNUccMEAeHeosWG8eaLdosf2//mfNHPfUWwQSjYPXMKYzqC2yCGf6X0DPzH+WgNrL3G9TvYM/D63NYdVt5vDqvf0b/JfEO0B+EFua7TPQhFPYCcoVE+s+YvxBCCCGEEEIIIYQQ+3z/9mWpMbuOW2Xa/Jvx7z8va7DFoL6t6+/T0x3VEPqy2gy8/pH+s+a/tTYJe/O+EEsO1JxOD2sDHj2j3eqDPUVR/0j/kfm3/wOMcuwWjuIatXCMlvTcLkZz1DEDxMGh3qLFxrFmizbL39t/5vxRT71FMMEoWD1zCqP6Aptghv8l9Mz8Rzmojez9BvU72PPw+hxW3VYer87rn9F/SbwD9AehhfkuE30Ihb2AXCGR/jPmL4QQQgghhBBCCCHEPj9PD0uN2XXcKtPm34z//jitwRaD+rauv8fH91RD6MtqM/D6R/rPmv/W2iTszftCLDlQ83L4uDbg0TParT7YUxT1j/Qfmf/h/t1SY5Rjt3AU16iFY7Sk53YxmqOOGSAODvUWLTaONVu0Wf7e/jPnj3rqLYIJRsHqmVMY1RfYBDP8L6Fn5j/KQW1k7zeo38Geh9fnsOq28nh1Xv+M/kviHaA/CC3Md5noQyjsBeQKifSfMX8hhBBCCCH+4x+eqNs3UYG8SwAAAABJRU5ErkJggg==';_leafImg=im;return im}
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
function fogImg(){if(_fogImg)return _fogImg;if(typeof document==='undefined')return null;const im=new Image();im.src='data:image/png;base64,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';_fogImg=im;return im}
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

/* Neblina radiactiva: bancos Pixelbolt (misma hoja que la niebla de
   madrugada, máscara radial sin cortes) teñidos amarillo-verdoso,
   bajos sobre los charquitos de la Zona radiactiva. */
let _radFogSheet=null;
function radFogSheet(){
 if(_radFogSheet)return _radFogSheet;
 const base=fogMaskedSheet();if(!base)return null;
 const cv=document.createElement('canvas');cv.width=512;cv.height=256;
 const g=cv.getContext('2d');g.drawImage(base,0,0);
 g.globalCompositeOperation='source-in';g.fillStyle='rgba(214,224,110,0.95)';g.fillRect(0,0,512,256);
 _radFogSheet=cv;return cv;
}

/* Charcos radiactivos ENTEROS animados (Pixelbolt, tiempo real):
   pequeños de 1 tile como charco de lluvia verde; grandes como
   lagos pequeños someros sin borde, con respiro, vetas, burbujas,
   motitas amarillo-verdosas y ondas de la hoja charco_salpica
   teñida. Culling por vista y topes para cuidar FPS. */
let _radPuddleSheet=null;
function radPuddleSheet(){
 if(_radPuddleSheet)return _radPuddleSheet;
 const im=puddleImg();if(!im||!im.complete||!im.naturalWidth)return null;
 const cv=document.createElement('canvas');cv.width=im.naturalWidth;cv.height=im.naturalHeight;
 const g=cv.getContext('2d');g.drawImage(im,0,0);
 g.globalCompositeOperation='source-in';g.fillStyle='#eaf78a';g.fillRect(0,0,cv.width,cv.height);
 _radPuddleSheet=cv;return cv;
}
function _radPoolPath(p,sx,sy,scale,t){
 /* Contorno FIJO (2026-12-15, captura de Stiven: el charco encerrado
    rotaba sobre su eje en todo momento, parecía vivo). La causa era
    sumar t*.35 a la fase de ondulación: los lóbulos viajaban alrededor
    y la silueta giraba sin parar. Ahora la forma es la misma siempre;
    lo que se anima es solo burbujas, ondas y vetas interiores. */
 const N=56,pts=[];
 for(let i=0;i<N;i++){const ang=i/N*6.283185307;
  let wob=1;for(const q of (p.w||[]))wob+=q[1]*Math.sin(q[0]*ang+q[2]);
  const lx=Math.cos(ang)*p.rx*T*wob*scale,ly=Math.sin(ang)*p.ry*T*wob*scale;
  const ca=Math.cos(p.rot||0),sa=Math.sin(p.rot||0);
  pts.push([sx+lx*ca-ly*sa,sy+lx*sa+ly*ca])}
 X.beginPath();smoothClosedPath(X,pts);
}
function drawRadPools(cx,cy){
 if(inCave||typeof radPools==='undefined'||!radPools.length)return;
 const t=performance.now()/1000;
 const sheet=radPuddleSheet();
 let drawn=0;
 for(const p of radPools){
  const sx=p.cx*T-cx,sy=p.cy*T-cy;
  const R=(p.rx||p.r)*T+46;
  if(sx<-R||sx>VW+R||sy<-R||sy>VH+R)continue;
  if(drawn>=8)break;drawn++;
  const seed=p.seed||0;
  if(p.kind==='small'){
   const breathe=1+Math.sin(t*1.6+seed%7)*.05;
   const rx=15*breathe,ry=7.2*breathe;
   X.fillStyle='rgba(104,186,62,.30)';
   X.beginPath();X.ellipse(sx,sy,rx*1.22,ry*1.35,p.rot||0,0,6.283);X.fill();
   const g=X.createRadialGradient(sx-rx*.3,sy-ry*.4,1,sx,sy,rx);
   g.addColorStop(0,'rgba(190,232,120,.95)');
   g.addColorStop(.55,'rgba(116,196,72,.94)');
   g.addColorStop(1,'rgba(80,160,55,.92)');
   X.fillStyle=g;X.beginPath();X.ellipse(sx,sy,rx,ry,p.rot||0,0,6.283);X.fill();
   X.fillStyle='rgba(244,255,176,.75)';
   X.beginPath();X.ellipse(sx-rx*.32,sy-ry*.38,rx*.34,ry*.3,p.rot||0,0,6.283);X.fill();
   for(let k=0;k<5;k++){
    const h=hsU(seed%997,k,6600),h2=hsU(seed%991,k,6601);
    const ph=(t*(.45+h*.4)+h2)%1;
    const bx=sx+(h-.5)*rx*1.35,by=sy+(h2-.5)*ry*1.2;
    X.strokeStyle='rgba(240,255,170,'+(.65*Math.sin(ph*Math.PI)).toFixed(3)+')';
    X.lineWidth=1.2;X.beginPath();X.ellipse(bx,by,1+ph*4,(1+ph*4)*.55,0,0,6.283);X.stroke();
    X.fillStyle='rgba(234,247,138,.9)';X.beginPath();X.arc(bx,by,1.1,0,6.283);X.fill();
   }
   if(sheet){const idx=12+Math.floor(((t*.55+seed%5)%1)*5);
    X.save();X.globalAlpha=.5;X.imageSmoothingEnabled=false;
    X.drawImage(sheet,(idx%11)*48,Math.floor(idx/11)*32,48,32,sx-17,sy-12,34,23);
    X.restore()}
   continue;
  }
  /* grande: pluma translúcida + cuerpo con degradado, sin borde */
  _radPoolPath(p,sx,sy,1.035,t);
  X.fillStyle='rgba(150,220,80,.22)';X.fill();
  _radPoolPath(p,sx,sy,1,t);
  const g=X.createRadialGradient(sx-p.rx*T*.35,sy-p.ry*T*.4,4,sx,sy,p.rx*T*1.15);
  g.addColorStop(0,'rgba(152,212,96,.96)');
  g.addColorStop(.55,'rgba(110,190,70,.95)');
  g.addColorStop(1,'rgba(80,160,55,.94)');
  X.fillStyle=g;X.fill();
  X.save();_radPoolPath(p,sx,sy,1,t);X.clip();
  /* masa clara interior que respira */
  const bx=sx+Math.sin(t*.5+seed%9)*p.rx*T*.18,by=sy+Math.cos(t*.42+seed%7)*p.ry*T*.2;
  const g2=X.createRadialGradient(bx,by,2,bx,by,p.rx*T*.75);
  g2.addColorStop(0,'rgba(234,247,138,.42)');g2.addColorStop(1,'rgba(234,247,138,0)');
  X.fillStyle=g2;X.beginPath();X.ellipse(bx,by,p.rx*T*.75,p.ry*T*.75,p.rot||0,0,6.283);X.fill();
  /* vetas de corriente */
  X.strokeStyle='rgba(240,255,170,.28)';X.lineWidth=2;X.lineCap='round';
  for(let k=0;k<5;k++){
   const h=hsU(seed%997,k,6610),ph=(t*.22+h)%1;
   const yy=sy+(h-.5)*p.ry*T*1.25;
   const xx=sx-p.rx*T*.75+ph*p.rx*T*1.5;
   X.beginPath();X.moveTo(xx-16,yy);X.quadraticCurveTo(xx,yy-3,xx+16,yy);X.stroke();
  }
  /* burbujas y motitas amarillo-verdosas */
  const nb=Math.min(18,Math.round(8+p.rx*3));
  for(let k=0;k<nb;k++){
   const h=hsU(seed%997,k,6620),h2=hsU(seed%991,k,6621),h3=hsU(seed%983,k,6622);
   const ang=h*6.283,rr=Math.sqrt(h2)*.82;
   const px=sx+Math.cos(ang)*p.rx*T*rr,py=sy+Math.sin(ang)*p.ry*T*rr;
   const ph=(t*(.35+h3*.55)+h)%1;
   X.strokeStyle='rgba(240,255,170,'+(.7*Math.sin(ph*Math.PI)).toFixed(3)+')';
   X.lineWidth=1.3;X.beginPath();X.ellipse(px,py,1.5+ph*6,(1.5+ph*6)*.58,0,0,6.283);X.stroke();
   X.fillStyle='rgba(244,255,176,.92)';X.beginPath();X.arc(px,py,1.3,0,6.283);X.fill();
   if(k%3===0){X.fillStyle='rgba(214,224,74,.75)';
    X.beginPath();X.arc(px+7,py+4,1.6,0,6.283);X.fill()}
  }
  X.restore();
  /* Borde 3 en el charco radiactivo: juncos/raíces amarillo-oliva
     fijos alrededor del contorno (no rotan con la animación). */
  X.save();X.lineCap='round';
  for(let k=0;k<30;k++){
   const h=hsU(seed%997,k,6640),h2=hsU(seed%991,k,6641);
   if(h<.32)continue;
   const ang=k/30*6.283185307+h2*.12;
   let wob=1;for(const q of (p.w||[]))wob+=q[1]*Math.sin(q[0]*ang+q[2]);
   const lx=Math.cos(ang)*p.rx*T*wob,ly=Math.sin(ang)*p.ry*T*wob;
   const ca=Math.cos(p.rot||0),sa=Math.sin(p.rot||0);
   const bx=sx+lx*ca-ly*sa,by=sy+lx*sa+ly*ca;
   const nx=Math.cos(ang),ny=Math.sin(ang);
   X.strokeStyle='rgba(96,72,34,.7)';X.lineWidth=1.2;
   X.beginPath();X.moveTo(bx,by);
   X.quadraticCurveTo(bx-nx*4,by-ny*4+1,bx-nx*8,by-ny*8+2);X.stroke();
   const blades=3+((h2*3)|0);
   for(let j=0;j<blades;j++){
    const bh=hsU(seed%983,k*7+j,6642);
    const lean=(bh-.5)*6,hh=6+bh*8;
    X.strokeStyle=['#8a8a3a','#a8a04a','#6f7a34'][(k+j)%3];X.lineWidth=1.4;
    X.beginPath();X.moveTo(bx+(j-1)*2,by);
    X.quadraticCurveTo(bx+(j-1)*2+lean*.4,by-hh*.6,bx+(j-1)*2+lean,by-hh);
    X.stroke();
   }
  }
  X.restore();
  /* ondas Pixelbolt en 3 puntos */
  if(sheet){X.save();X.imageSmoothingEnabled=false;
   for(let k=0;k<3;k++){
    const h=hsU(seed%997,k,6630),h2=hsU(seed%991,k,6631);
    const px=sx+(h-.5)*p.rx*T*1.25,py=sy+(h2-.5)*p.ry*T*1.1;
    const idx=12+Math.floor(((t*.5+h)%1)*5);
    X.globalAlpha=.42;
    X.drawImage(sheet,(idx%11)*48,Math.floor(idx/11)*32,48,32,px-18,py-12,36,24);
   }
   X.restore()}
 }
 X.globalAlpha=1;
}
function drawRadFog(cx,cy){
 if(inCave||typeof radPools==='undefined'||!radPools.length)return;
 const sheet=radFogSheet();if(!sheet)return;
 X.imageSmoothingEnabled=true;
 let drawn=0;
 for(let i=0;i<radPools.length;i++){
  const p=radPools[i];if(p.kind&&p.kind!=='large')continue;
  const sx=p.cx*T-cx,sy=p.cy*T-cy;
  if(sx<-300||sx>VW+300||sy<-190||sy>VH+190)continue;
  if(drawn>=4)break;drawn++;
  const breathe=1+Math.sin(performance.now()/3600+i*1.3)*.05;
  const w=(220+(p.rx||p.r)*55)*breathe,h=w*0.42;
  const drift=Math.sin(performance.now()/5200+i*1.7)*14;
  const f=((Math.floor(performance.now()/420+i*3)%16)+16)%16;
  X.save();X.globalAlpha=.5;
  X.drawImage(sheet,(f%4)*128,Math.floor(f/4)*64,128,64,
   Math.round(sx-w/2+drift),Math.round(sy-h/2),Math.round(w),Math.round(h));
  X.globalAlpha=.38;
  X.drawImage(sheet,((f+5)%4)*128,Math.floor(((f+5)%16)/4)*64,128,64,
   Math.round(sx-w/2-drift),Math.round(sy-h/2+6),Math.round(w),Math.round(h));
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
const _torchImg=(typeof Image!=='undefined')?(()=>{const im=new Image();im.src='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAI0AAAFqCAYAAAAnaNkrAAEAAElEQVR4nNT9ebxlx1XfDX9XVe19hjv33C1dqTW0JLtty3Z7QDY4MgaDMSZMLchMJvImeV6T5Ek+5EnI43amJ08SMrzPEwLEDAGCQQqYIcFmsC0DtjzJc3uSJbXUUqvn7judYe9da71/VO1zzu1uyTYWjil9ru7te885e++qVWv4rd9aJWZWAIhITR5mFgDJX42IKH8Chpk5wAHdjY2Nrl66FOt+v5FLl8QXhYt1rbGqdLy+Hke7LitfgO7ysvM3ltIbrRTt55Tz8725ft+Yn78ENICISPxf9Vxf7TGz/pDW3/LvPeDFzLoAIjKaeVNJmnwBqj8pE5aFxpPuvQCqUHaqphq3EyCAhE43NuOR5Nd4ILqiqMwMEUHrusx/G7bvEZHmq/5A/4uGmXWYCk3VKo2sYMIXExoHjP8kCE3eBQBdoHz0I+99LeuXV8ejQY2CU6IKvUKsW1ujAt4HHww8KtrU9cDhYozR6C5e3H3b4d/ffcstp4AaiKRJ1D8pWvcrGV9EaIpAmpArhwKW/2ZfjRt9FkbB6dP+oX0bzSFuetUf/MxP/dKFD7+XhX6JqeEMnICTpE3SUxlm6fEEARGiKm7vdRz+c3/lP+6+5ZZjFx56yO8sioqDBx1JgCZCY2YiIjYjsNqq8j/ho90ksH39FajDrC/Tjj9pqtjMBJCPnznDC/e/aGybl6W5cNo4/ZjRL42oIs4hkF+ZLK+k3wBGFMEcmGkcVSNPNSyArRPvfjc7f/AHjWSupPUB82g3leNPzub6ouPp1j9bnBi+yvfzZY/sp8js7640l3m377vzzjuXzLQEbt+x0pWR1NL1jigNQQQExBnOOdJ/gqlhgGLUZpgqEkd+V697K/ANR/78922SNMwjTAVE8+/MkqqKQAA0ay4H2LNhytrn/1pyEeSLv+R/3cgapPXkW5NJ/p4W8Ngx49ixpXf/lx/97fXjH3++xSFaDcON/UvhgLtA0DGIIAaCpU8ywyHESmmqiBjQRGJUIkZ085xodnE5Lqj5omLHXrnju77vB5/zjd/2NjY2OiwsNPn64/xVACVQMTVf9mwsdGv6vpaE5mtW02SB6eV/yokTJ+LBgwcjME9a+jGnT/PQy1/eHIIDlz9zfPXi7/1Gtx+MwdYmt9+1m/0v6sF4E5zPS2lgrT8jNJcrzIETj5jDDNQMFxyPvO9jNBu4wpdls2fVxW/+lpuBrZ/8+39/dOQHf5AjR4508735/FWzPXh4VszV15KwtONrUmjy7gqAW19f7wDs3r27JGEmDWmB5EJRuPcfP86h172udkIsQjDRkRVeZDyohGYerAPigQaNNWhEnAMVrBG0BnXthQVVCC4yt1QwoDEvapVu2GK/81zgJT/4Ez8BMFpbWzu5tLQ0u6Bf01r72Rxfkw9qZj3S7t0B4xfAYAl8CeWTGxvdjywssAVnPexRUoj99b/9f/zgLz7xtrfO3XFoyYowkgPXzbO8FDjz2DlMC8oSVm/sYoxS9KQQB4YODMFjpABIY8QcNGUHLbuYKLUs8Mj4AE9tlpubEG969Td97JV/7n/7iw8++OD5I4uLkUOHWr+rnc/BVyuKyhqZr2bU9jWpac6ePe737Dlcrz30vj/z5Lvu/afuwgnGDd7d9sonnv/9/+D7Ns88cmJ+782bn3rPb3/vI+96xz/qjC6trn/m4/2erzh4/bLs3xeg9Jw6cY6nHh0yHo/oLniuX13CWY0hyeHVmCIoBDHFMJwkdyl0K4oFMMaIGJ951+etPt2ZHwBrN940D+jGyU+Wa6/+LllKjvAg3/5kI+ZIS/+4TEwWmIJkcOt8Pc+zaB6vNb4mhcZd9MIeLF48d0fx0XeW/SePR1N8M79jL7C0sb6m83spufzUN196z/+4fXzyhM73S1vpl3zuk49w4rOGeIeYpyjmMWd4r6K1wygQJ2AR1BAzTFIEZWZghkmERvETL0Xp9EpRNMZGXaczVwPju7/zB2pA1tfXO4uLiwXHiRxmGxAGjJ7uOb+UkU21kATjShxIyDjbDFb0x+4DfU0KTbW1lfAA8dGraUesDiQ0BVhsqlEESom1uaqyXhGwxmRrGLk8UEQE7xSVCoeDGFnuOk5+4QKhE+n2ShaWCsqOR3wEAdXkCENCAcWBREANXMOe6zpURe2WmlIWm9OHv/Cr//XHN0ZV3bn+4P3PfdU3v5W1tR6LS8P0AbTm9dnY7V2S8DWk6KyCSSjeRpaB5OqPSVHbH6up+poUGvYDYHVv7lJ1051ubW6+GxGqhQND4ML6uScqYFOL5Yt2y/NtuHi6nlte8X6+b6ETUBfUOafOqRM8Hedc9cinis89+RBOlKKoeP7zltm1W4iVIYA3YDLXboqH4zFqbrqp5ODz5kTKJf7w/rcvvO9tv/ndbmEvy6+/5+bnvuqbf/6hs0ujQ4dwcKkPKxVJwwhMtIDxZSxofk8bxo/vu+8eu/R7K+5T995bnjt+XB966CF/6NChCHTI+bP8PZByZn9s42tSaGLcY0Ax9/y7fqK/Y+dlG2wto1LJ/MrHgM8cuPObPCC3v/I1b7n5pS/7XTW3sbBrV03Ra+37gDRxHVKktf83/sFf+9nPfeQTB5bnejqqBm71FtiFx6xOjjE2QYeT8LS+ToKItBqhxQCvkX4c2vJwvRkM1mRheG4n9dpf2htOblx4ovPQzusPfeL++++v77777gmm9EcE+Vp/pRaRxsw8R5kH+hw9qsAaSfu04t2Qgcc2vfFHuOaXNL7qQtN6+wDHjh2TY8eOJdRk5iFXV1croOzSfYrrXvCjpN0mpJ3UW1lZMUDKHTseLdnxaH7bgLQz/cmTJ63X6wVVtU9/+j3cfffRs7W6s/353t4yBLXoBXViaggOEQ82u65JeNKtJrxYa8O2FHVDDuxxstJZLkK5wBc+/rs3v+0vfPw/VZ0e80de8Yevf+M/+fZz585NkrxmJrPP/GUv5vHjzsz2f/CtP/WW4eMP3xLrUezt2hsOvPjl//bgy1/9X+zMGceePZrnRv9I1/gyx1dNaLIN5opdZ29+85sB+NSnPlUePny4fVgl7ZwSiBw/HhiNjJ07HQcPtrtLjx8/rocXF/3ZTsfv2ePmL13ybkVEVldXx5w+rezb506eXHGANC7Mjd2cR/A1m/iyj4QO1oyS8yIjUE2phtZUmYG5JFi1IpWANexZCLgdAYqSU3/wBOcff7QZFT23cPD2PjC65557opn5LDit5H05cyWAXnrkEfns+qf9Xdx26MwH//Db1n7/t3AOZMdelnbvucvMfvrs8fvZs2fPmKRl2vf7mX83z7YQfVWEJk+CA4KZ7QfmSIJRMVWvF0mmpBaRaGbTtMFUmFpwL//6MEDckxamu7IySSDW7NsHnAg7d94KYHuPHPkN3+m8oOx0mjA4c+fHP/I7Bx57+IyJqjzvBTvZueSwqv1oBwpiGUEWwRNA0j8RR6xrnIzpdKDbV9fY0C137QAM//STH/vwqY2nnvqcmW2QqAVf7qIJ4HbffvtaRLC66vu4FUcb51nsdHQ0KHzoFwFgrbyu3sNDAQ61z946xn9yzZOZFZw6VXDgQD3cOPuSB37uP//36okTi01lakAQp7awwC3f+K0/fPs3vO4nT5w4UeSkn16ZbZ0RvtakteGtY3uomX8+GA8exJ8+fdrf/f1/9R8B/bmduy8//Fs//5O//9H3//Uz5y9HZ1UYjyO4VkYFbAIRz1475bCSa4vzAdGa2567zOrtONfr84XH3rvvLa971S+7Xavc+X1/5u8f+faj/89DDz1UmFnDl8jHsTe9yZF8Mf3wr/3i/9kbbj73sbf9lxtW5tf8/DfspxfUjUJXdi5tvIbRF45dtyP8D7jpk3CpCyvNzDy0PlGrtZ+18awJTWt+4CoTBAecAPS8Wznz4ffvHXzwPfSKEtWINkq9YzcrN99+S3hNJ773p39qrixLd+DAgZgnexabaJl5bcJykhzkiomZoSjKvn37xidPniwuf+IPZOvCOf+53/j56J1M0lGxiphGzBpEPDYD7m6HzG3bj2aRfjfSDwLdhvKRJ7HPnm+Gey4FGf3pvYA9+d73ukOHDk38jS86jh2Tkw88wOpdd9328B/89o/oA++WprnIK75jlRu/6QAM1gTrMjr/6wce+eXf/5Hxgde88jnf/Nf+/IWT58QvyNby8nKbcW/yXHkzi8+mifpj0TRXe+/7ABzl/KDT6WoonfSlsYZKcBbX6g2/smN5sanG+8mA1cbGRlxYWGhpCRGmfI4rr5evdRUvKA8F3Orqql28uKsCXKMNcTxuCo2xMYIhSCigGaM0WSRd0ipCFiJDxNLPZq2qgyho3eCo0ajgWl6WdoDijhe96MvyaUQkGowwm+/HwebW5bO9TjEWjVvexls04y3QTbrFMNaPbElV3LED8DtXb1sDwtbW1vLc3Nwa20l0V2rir2g8a0LzDGrXAe7UqVP+wIE9znuxcT1083vn2bFjQZrRMGwFx6UPvuP73/2pT/0p570u3Hb4XS/+ju//ZydOnODgwYPMOJVfybAVt78EhmMrtd55XdgaDQJra1zYcBRPQRkCi8sghSCaHOHYGGI+m6UrnlktgYA5LVHXDaqKIaJpNvpzu3dDAt1q0u5/ZvNk5jhFF6gVRD3BEDPzSFHgQo2YI2rtFncXsrQSb9x65EP/OFZxTeZ3fshdf+i9zJDCv8I5u+Z4VoRmJgcyO+qsAdzly5f9gQMHFHCu8CKmLC17bj88j44VVyzxu+9+28Jjp3Uhdrtc/51/Pr74O77/X33oQx+Sg1tbnsOHvxKBaU0ZNzz/+Q3g9x25663dpTldDsWuB37833/3hx94d9krxW6+sZC7vn4ndA0JDhvX2PoYMXA2YVRc/en5e1RQU2qrqC0qEDe3JCzM3MO1MJTZ3913331y9OuOGmDaNOZiE2NTWaxrj5biXBLgRkey/469PPWFP1h+53/9zb9hxQrhzrueeP3f/xevOnXqwbUDB47Msgkluw/PClr8rAhNvpEW3hYS9N286U1vEhEZ3nv0aHUfcO+991pRFlIiBI0QR3hpcDqi673Ne2sqwRcJuLp0/D/9p/ro/ffDV5CNzxpQcxiqnDwZDtxw80cP3HDzB4Dn+1/++df5siy9E1woESvRwQbaCUgEL34mZnZgkjnG6TcTPFANiUpsjHp0mf07Fw4DL9p/aP8QOHECLh08cSJw8CBAcwUEUbTzdzQBdyPg0nh+d+Fufp73YUy9tESM61CPcN2Q8mOyRXVx3UafOdkMdM7tXL3ZAV0eBA5gQJuPgrTWE1P/lYxn3afJAjQ0Mzl27Fjn2LFjK8Dc0RRmv6BfqpyvjEZUvBOsBpzHBGnMnCJOVQWoD999d7tbng0nTgFldTUC8vHf+Z3yzte+toyNejNDU6FK8ldGNdJEHA4zN3WJLdFCk5cwFSUR0GbM7Tf2ObB72V+sSx755bd888d+8Rde0cztsNW7X/djX/e933/s+NYJf/j+E1+KyegCZ17x/X/ljb34/V9X9Ptj7x76lsHxf3dzpx6Z686Ly/bSixNfeN9zhSsKZ0Dz8XA2Hpjmq1pc6+l8vi97POtCkzTNfQ7Qi5/74Bs+8mu/9G/s7JlyMNrqPvdlB7t33LLJdd93A7vmC7S5jFOFwjDTjJ4qCaKluPTUU2OePbxBJ1/33199/i1vsTtf+9qNEFwlzhFb2YyafJiY5XVydcv/aRaiNvkMIIhGVhZqVnaU7Ngy1j/4ADtjr3/Wr8jwjhfsA8L6p881HD36jDeZvegaKA8cPvJLwL1AWZ8fdCgXb5atRjH1CbpTDMU7aCSiqgbIremjAsmXate4DSK+uuZpJqw2oBCRWZNUAs3x48f9p998H/fcd48++Ye/8fLmYw/cODz+CSodYCu3suc1S+y5roBN2Px8TVCQImJeEDPUDC8SgP6Rb//2FmP4ilVqBgyTerj7bnvu7t0BGKuYJgao0cQkvErEmUNkxhQJiLmU3FFFBEQmKAOOAKpYPYS6pt91BJM48N57TwSqG2/uTjLfs4FDO48zc+kAXV9f77HxJIvXPeeSIWu4Hta4yQLgHLXVFus6BhG08jUwGhzwbcg9G7k9axHUV6xp2vIRIJw/f748fPiwHr733ib05623tOiGm+uK1BFPKHsO8wOJVbLL3Vt3YFWNb+ah3EJylYBpijBCpzPLhns2h507d84BnRg1RE271dpQGkFEiRYx8eiEmE6qoWK7wGSnBswQFOeFGGMStuDEBz/s9OfGn/ut/9klOaVfjG2ngCwuLkYWE7neNbagwwI2FtA6YE6oi4JKdordvLMQvwNb3jcCzu8P17mzZ8+yZ8+e2crSWWL+VzSeDfPkAH/hwgW/a9cu+eS7/+ffGz/5yEs++J//aXP24+954crNuGL/iphD+nsArVNVQAC3UiAxIFtl8imgjTECED7/vrX6ztemCXwW7rMdct8997ilN7zBA72oWhiKmaCZhOVNaETRrmAdQU1TaAS46JFRYne2ZbxpaMpXiSQByglP5z3eBx0PtuTkA/e1L241ztNhTk1GxePaySeKpdWlxbOffuim02//pM1dXkMrMYfahm7I4re94ey3/eif/y8blzdOlku7PgvEPSsrsGfP7Mca8KwBfF+x0GS1bx/8b/9t/Lo3vnHvQ+/5naNP/cYvH+42DfPXw/f9nRdAp0isyjhEY4X4kKKO2KQkoesk4pMowRmCJD5KMv+JFf5HHGbmRERnYAE9eu+97WdGhVhVNXhBtZM0iChqit/RI+zqYlrTJp6kEuonhtgggglt1ZS0ClcENFVuatQMCDbRh2Dv/JEfqVfvOgpTnk17b8U1ihYVqLbOPhKXVg8X1cao3Hh0S4YXa2d48ao2Dl7Gl+zEbQef/8/7UHvvNcbY5cCB1vmdTAMpgnxWaqieLUe4vUEfxqNRsbUVfdNoEUPQ8UXBXUbRRLOcIKzgRBMlQVr2SqZaJjfPX/9pPIe/4nvzM7XJzdrjj68+9vH3/1B9+eLOIsjO+fHF/tzuebqFys55j2nMnQ8sg/CanPSMBDsXZsha7aNfkV6ISowNEiOqEcxEY+TzTz0ld1/7Hq+lSQ1oLnVvtgMwanq738eLv+mF1eWLHpMCHGpBmoVdp4Hy7P33Fw8//HAbLV2pnS072M+Kxn62hEb23HSTB8ZOnEnw3iRKKJy4EMC5JDBYYhuQEn9ODXNx4lQ6HwCx4F0J+E9eutTctR1r+KMMA+L585/t7Nn3vMEX7v/tuz/zyz/z/7382U8Qx+u87JZlnvPS3cTRgNAF0SabGJLpkUTKcpK0ioi19XakJ9me1BQzohkaDY/RxAZVQig7fOcb39jhikz9005oMiUxV3DKra89+i9ufe3RX4W6BzGwVZV410B4BLA9d989iTSfDp1/tpoXuC/+ki9p2HU3dAQwJ0QhAd/pCopKJm+LYaK0SZ1JXbXzaKwtjmu0UmmqKIAdObK/ZeJ9pQ9rw+GlRpvG+yDONi/GzujCeJk6FnGMi2OkGWJV5tRoAutMFYstryb7kR4stP+GWS2ThEzwJGzHxKRuKkLHLdXj0c5mJXTZnmxt3/zFzIVy7NgW8GEofv9Bur/P3OLvSn/xd+l2H2caSj8bc/VFx7MlNFy4VApQaBO9mGGKaBNB41RIDMQ8wUpcM0/cXKG6vIPh+gKdvTeJO3i7K266A7+4YwA0Z8+GyDQd8YzjGVSvA4rV4ibnQhFDCF689+Z8iKoegeA83ju890zYEYCZZoEh+SmAOdAAKnqF/p9ezkmPMnQoig4ulJjzALa1dbllIKqITLL3z+RjtK+TN785CcODD4YjyUIU9sQT/fyyNmR/VurHv9h4dkLuEyc6Czt3FsCCRg1N1ES5i20YmlS7Ewe1UF3eoroAH3rHSaqB6MD13fP+yj/5yKu//c/+84snnxi6Tv8MMHzd614HMzTGp7m+B9zJBx4IT374wwKwdfZsrDY3DeD0xz9eFP2+v8gX0KYunvrQe5yp0TQNwUNwbhIBuRaXEcFEMBQTUAEnGbfB48XhsvnK+jSl0jHEFzz8+BoXNsC7Br9zByt79z0KXK6eHPY5lOB9M/uye91kp3m6gQ4cmOSWvpzP+UrHs+PTHDwYB+99bwPUloGvpON9Ii6hOcpIUYWLDWxFhheM0Ya3aq5kYygPFrtvfFu9tdnWRrdfX0rkZKt33TUOZVejxmRiAJzDe18141FnJ4cKwC/t2etVI6bG2IzGgBgzs0szB8NQaZCcg20he0HAGVEMJYXmCXCBCVbjhLVhw1YUxsOBm59b4PZXvvqjQHn47rshRXCO5K98SVp0dmSH9lnjxvxRxrMRcrd5jWhmVbTkNDoniDmoAxQBh2VjaISoSKWoCYjDO493UtZbm+WJj32sf/CFL2zVdeQaWib3hOtvbm52AX3y0x994ebpR+/65K//tMQqajAJZlZ4XF/E3MO/+Yvzptp1ZdFlsH6oM16j2w8ONKEBLrdNI6LzJdITtBGKhARk98Vy9CfQE+IKCB43BkYRp4Ki+KgEIqXUjDXKQq+kPnfqO84NTuyMEuLqHXe8Dzqn87PFrHH+lwrBlzuezdxTKtZSbZx3iAXztTF8bA3lciK9Zv/RN8J4zWGNIqbEGBEvPaDoF5dbjKGFvd3MxmpttgA6ungxzM/P6+f/4J0//Oiv/Nw3+fEWiMvtilKEphhR0zWcCOP1y9x18wK3vHSvaN3gvVLHGnGehki5s4/f6QjWBWoMJcHFKdWARjo7OrCcypLsYkP91EaKrEyITcVz71ji1oPgQ5cPnfgYP/WXv+8vNa74S/3bnsf3/uN/9lcXr7v5ly5dulSsrKx4EkL85bYlueZrv1rC95UIzbYbfFPitlbiJYp3JqpWiMetN/hY4Syk3BKKlwKqJpH/nTMxMY/rA53xemdI6yKk7231IPfdd19bolED8Td+4k36hh88ZrK5UcWnntBOHDQx170hgjifC+Fs0tQoVCMJ5p03EGqcOSwKuBQ8mzTgfar1nn3C1uRimDjEZy/GJcEHl66pRr/b0C8j3gsLuoV79Kz5xiLdnpfh2t516G2e+qzBHb2VlZVZcv2XNP5Xa6YvS2iucNxmW8jKA/fd1wGKQdRiODbp1jHEWilcB9ECcyEhdo2CeQKe0XCEEcIwDrHY7AIWO4uLVb6v1jQVgD9+/Hhz9OjRRTPbMfM3B+xY2rG4Ir52ePNi6gty+Iumko9c5t9GOIVLDm6D4gUCDjGH0mCxAi0S5nKVf5miQLWE1SRWk1JLpMSlEl5zOYeVclTOoHBOnBfpeGRh164auLjzJd9o9XC4yPnzgV27/kS1q3vWSFif+cxnAlAVe68/U77olRuMR1Z31hZPPLVGMfaIOLQxtEkRx4brUrz4lXGj7m260JGmv3QKiG7v3jZJOWnvura2Vtz5whcN3v0z/+8/WP/sJ/62jCvvnBSlB63rIp5/uP9N33gD8+XYx7ohZNEWl6IhyfwXE7CqoesqClfhY4AIWiuasgKoKWoRNWWak5QrnzdhONJgnUhcEuoIvvGw1eA0xeyCsWd3QYOjrsyN3WU+e9/P/YUt5p73wH/6UfvEO/7ne17wra+/96oLfI2PZ5PuORbnNkz178NoD3SrR37zLf/svf/qh7+xP9qMID4xIIW6aqxZXZTv/vF//5tzN730Z4CGauvJDRju2rWr/VgH+EceecTXjz/um7pafPs/+4dff+o3f2V/MRqCRDrB6DhH2R2x+1uvY64zwJqM8hsZ2Z1JlEu2AhmYC9GjFWxtVVgBlVT0ix7SOl/bWs5MR9JhRqRGep651UUEjwyF8eMXsS0BPHVTceN1JQdv6BKjyPrY8ds/9W9esBkXX1B157j+dd978AXf+vp3HL///s1nYx2+WuPZdITFVEvgsc985tEzz3nOc7bGlTwmYbHRWKvDTGONd17EROsY3MVLG5+eu4n3nznziOzde/PmwrQmuQPIFlvLN998s+PmmytgcX5pbq6phtZDVS263oJnx5IQykIaqVKkHWdqxmZMzMRgNEA0LGugKtYUuzuUe3t0qPBzgqqlbhPXYpPn4ZxHc5sSLGJiSOmSzYwO5wSTiOoYbWrEe7q+oW9RNzY3GxvXLsS6bNcg58faUT8dhvO/oonRlePZjp70/PnznesWFwE6sdctOgdWg/oyddVEaXBUlXq/63qgfAoYhrAkbA+va6Bxl9Ze9MF3vPX72dqY760sF37zieft2GWyFMThgzz3rr3sv6OHWUVBQ33qMkU9pStYlh3Ifo05xpsVcRxTiG3C0Eb09y7jFx1OPIjypaIgM1ThPAMRU8VZVmpZMFucxyE0ps6cBCO6kBKzzafvv786fPfdM9V6ExJ6m3drr1KyttZnacnMbERi5nHFa2bu749HsJ5NYnltZrIrOXUeiLtvf/7Plj/wt9ZlPCgFF0NRoOJd4UMndubHe2644/cA3blz5yyrzE6ePOlvPHiwOnv8w6ufve+//a3mxEOMreLWGwLf9c0HIK5L9EJ5XY3rV5hFJIJJTJxel3yOq280MzFiQJyiXvFzJdJLDm1MrMEZjswzPHN6cFo32yRFhiOJRBcJYgQJeCWBm5rAQ3Im38RwwSJgt73iFQXbu6K3xPMeUN1///36Y69+tf2tN72pue7lO7aK3qJ85hPr9jM/9EPyTT/4gy73AbxSQL6siOzLGc8qRzijlQ1gDz74YHzpy172To3xAXJLL6b4ywLpgdqcScNMCUy/3w8a4/j05z4Sfb0Zy9FlCzSyyLwr3EhMhzgz6vNKcB1cNwUujWtQbym3JZLdGpumyTUpMzOXMKOgLB1cwe0A1RrvsrDMprFatJcppWPypwQAZAxKUO/p7Z/DGsGrI54b4oYuMa4MLKYsuJjhnSOlpJDB2lobCRaAzVarnjp1Ktx999313WZ9pt1DBwfvxr3ujW/sA0NxrjHVLtPEpc+fA38MXdT/OCosFeDIkSNRP/jBYuPUqf7CAqyvr5XVhlSbp0/X9XC4wa23cujQodn3GaCnP/7xzkff857xt/3QD+ljn3jgIkXwtSgRAZ8yE1El5ZE3G2wR6DqiNXR29mBeqM5X+EoR5/Hb7IdM9mPbFEJdRNBMcZhlR87e1uy/ZNsrZOYvzgndpW5qnhUd48sjdJgoEqKWqjHVcKYWnEPrOAIu/ew99+gtn/pUZ8/hwyPSwpcAnDwZD6yuLnzoV372X6x/7hN3lFhZI06jjmPUUVVH0f5CPHv8I/8ReAdTGkmEZ6eP8bXGH0cJS5x07T5yRBdgCwiLCwcAml133JFpcNvfBgQuXOjuu/PO8Lo779xrb3wjrD328jheg2ZkYiIWewnxdcmZiA5cEMTn/FYHCB7bSosT1JJwYNtMjkhqj+ZcyhdJhhE1832+3NS/TiKtnF9zDszhvEdISVvDiCjjqiE2ilZK0e0CLPxE0s4bee4mSPj973yn3f0DP9C9/OmPfte5X/3pnf3CU0eHmhAFRqMx/sZb0Nd922eAd5168EE5cORI6xvpnyRNMztaB7e96afj+9rayZO9pdVV+YP/9pYfWf/sJ442o0G/y+bC8/dGlpZ3CSGwsCRoPYSOIYsdOs7jew7VBsntQSDSWykTULemVxqUlLFGUcl8HpeIViZTQp7lwGXSIat9t11989Z622LTjhKWyFmaI3bLTx6s4SV3LFETPKFgcOrj3/DOf/ZDD2xubDZh1+qjZvaXgQvHjx+3w4cP17mwbquDXio1LrvGzBlO62hePGVTRVdXXqvGAd253bvZ2NjwCwsLbRnwRJKfpj/QH2l8NfrTtPVGzzTsCx/72OjI6ionP/y+F597x9uuc6MhHT/mFW+4jYV+yJlDox6NkcWALAZCXhRnTIrazBRXCpQ+aYDZVRZQpzQhIgFq39Dxifowa270Ku9l+rdr3z0p9J5gz+kDYwF1J0LjCI1R+sit1wdUI6E/x4c/8/7yC596x60igV2vfv0dwH4ROWNvepPj8GF79atfbWZGNPWNme+KaKcITi1SRaMxw4PvL87XQFy64YYWEJ2lk9gV37/i8dVun3YVhyTvAF+NRtZbXBq+9Qe/u5rvdqzwLpah8LEZiTYjGjHMCRKUEArMUnsQXN5OeceLS106JXjM1W3JUlpYFyl3ONxCD9934Azp5kM0xE21BpPtmTk0TH5H1Nn9S1v0YmTsJ8fhDqW/uwfL88QLI/TsGG+a8m0xYtWYQmC+U8SoIsQq0lrGY8faaoUGcGrqNabasPleB+cD1cYIQcXHAcNTX/hTg/H478aqCmNXrB943kvv7fV6l8jpGDN7VrthPaPQzBamz3SobN/X2s6r0npModQ2Wpps0lkuSP5sAezyU0/pcH1NfvWH/7JvaMSslkAtPnik4wm75rCiRkSRjuQmQz4tQPZF2qtYdjyFTACTxLSLRLQwikVB5iX3EJ7tAWTbHqIVIpO2k5JQYTQaEROcGYX4fJ0WiW5ZwwqlQ0qBrYC6Ed4MFcGZn/KPzVxtJsO6AUY7HzfrnThxwg4ePNia8jmL0q0aRUuRwWCNF7/keno9BRM3tnne82//0YsHzfyLo3iag3fwl//DT/we9C7mdXL5Wb5qDQB83m2TBjlnjx/3n/7QhxrArRw44C+dOhXPnTihx++/Xw/ffbfbffCg+/wDD8SVS5f0+H332V99373FyN1Q7N671y0fPNiG3e0KTVYsl5KWqV2DIpmXI86w4HALPlU4xwiWCtGcOTCfs+VMIyPArCGa4pxP1mKxwPcKvAfraCKDZRUklmhiLQKct0lClM0lnwcYlQXhpusIvU661sYmo8dOUcYGH2fwnUmQpohEVJRGFCGCFeRTPHAYJqniSy0KTT23Grr+dLdrgBw9ejQCXbPUL6FpjE6AhXllvj8CU0ZjT+fiWas3LqhqlLCyqxo+dX7jfb/wH4Y3f8/3hBue/3yY1hB/1cpyXdYykQexPUcO257Dh3tMNU0HGByd9nkr7v6BHwDQXLXsgKrodkcfG43Kw1cfqKWAG9xxRyCBWWVUJQioGbUq9bjBrVW4ca4GKDQjGppNCGkh2k91SStEi4gqZpFQeNxSiVk98T/0aXJLbW7KMqFcBMbdksHKIjtuugHp9lP0trbOYDDCqjGhrvGDEV6V2fSDaSTMg7t5BVuL2NkhLWSc6KKGGrmWPArQ7NunswFcdIknjFokBE8ZStRGifYRAGoZ1iM3UpNFV4elW2/dc/exY0+RcLC2QXXLTfpjr3sy8llG6+tPdhaPXCcP/Oov/NDaQ5+7m6qOTUJPmvRQad9geEFdamKnSiiiqRv+9v/zb04cZvzj5+k8uWt6LlJs63FCWQrQcyKlpjML0tRHQcaO+OQm0RlRaoo9Hco9c2DNpFDAW+britGManBCubuLkOqzpesmLe1bTTCrqG1Gjid4noJYpI4KB3azcvgOtChwdZ004Vyf5Rc+L6UP1i4x/uhn8VoxOwzFSvBzgbpODQTaC8za9uwZ5aAhVWPkTVeJI7bZenEuQQxiYEIIygtesIvNsYkhjJbG4UM/9iM/fvby6FG3vHvzxd/0hp/Ze9tz30/akEO2px7+SONphWa2I+fly5flxP0fii/8zut6pz750W899Zu/8pKyrlGxRLLOKKcIxBiJFiez732Hpo7s/8bXQvNXfuv/Lbqf/1uf+lR/z+HDljXYGBB2A9BHVVBJZxsky0Awj2lqV4/TRJrKjrFTD9FgEg4LNqxxcyVhuQsuU1VSNhPnHBZt4qe0eJiKom3qwRzWtOYpYFFpnKPsFVilyeF1pO6fRSrBsaqPutQEALPU69G1ERVY0+TclKT7V0Gj4sCcOCnwBr11EaksHTxr99x3nxl0CK4RkRjEWQiFc4KzaOAc2JCbDhZ5JYUnHz/DO3/sXz9fXf/58eAd3HL4BZ/ee9tzP/Dwxz9e3HLddQ27djkzi6QN+0fi8Tyt0GQN4IC4vLysL/zO7wzAsBdki60LMRiqzpwzw6vkakkQ1dxtIX2Od0OaQWVx6zKEOf9Py47+yyMv2axGQ0868AugWf/0OcdhxphFn4gs5lpObq6TbovqpMVX1KXjBJuYOSztfk2uqRHTwpJ3sqSQfJL5nrrnKVhuE521QgQnAcxjUUH9xBdJHzQF7VIp19PkrNpw3mXt0AKAeg2kOvhhnvMWpjDg/BZhWO3c69eaMd3gidqjdBWUDquHxGoAwwrnu1QDwVe1eh009aXzbm9q3+ZvufPOIeA32ezPMz8Gxpbb7n65zvHTm6c0AQ2w/PHfedufG587f0Mx1+3s7lx+Qfmcru9KdKiK5EVDXSqi14RYApliAGo9W+ysyRfe+h9/9IH/3z//cza39FR16eTPlSurD5GTm08cPx45evQyWOW8Jx3mJYl55yXt4La6US0lm0hCYFEh+nb9aVu6Si7QSyuXymi0RYevcGeS1cpC0yg0LofQObTXJGw2+Wqj7mRuHEo0JVqzrXuWZJmY2sIsNNZqNplxnOsIheP4ccfhw2JmLhTFxQ/92n3/auf1N7+2W7qVztq5W3/v195y03K8aDceXJLduwNlaFCKFGrNCwdu7LuqduV6sckjv/erf9t94A+/fcv8ud13vuiXDh35+t+BzQ6MFXa2VNMva1xTaMzMPfjgT/r77rtHj37nf73jY7/yiz9affyjjMebvPDORb7p9QdhcFqS91YIkXwMqMOqMaIC5oixwTTiyyDD8Xl+7z/8k+dsjOees3Tni7n0gjsu7V1Z/b8uf+xjS8u33NJ/5RuObAFjNasd0pRIdKbgvU8VDh5z6cwI09zGDMtWxyU3oDU7mjQ3Tmayy610pOUUm6GAZjWUMBaHRsNFl8hYzuUkY9r4kgVGXRJkp4Y0io2aXAwoCXFuf5YcmbUmG5c4xshU2xioVkLdeCknGW4Afu93fze8+NXf+FNm+jOAP/XB+//xJ+/75TdV58/q5uZpf+TIbnbuSEq2icrOFcerXrmCcwVPnYPf/sn/a7/K/P64+wbunPt7T3Dk6//n8OJar7djMZIaY3/ZRws9naYJL33536osRszuHbJ1caDnnugUYlY3wY+KnTQr+6XszsvZjz6KXRggqniUnTs9hYtgLYfWUB0hUVmwSqvLm0311Ak/15ubB9j5spdfRpVfeuv/3Tt6hKLqzi3H5eVQN00oyi4V88y7QNSIo8JbhVQNtpUEgkqgSXVMCXjL8z2rRSaAnU1MmJhBC+hJKwoZOsmaTJxA8jvQkEPyVotYIpSvP/YEeuEyZRUp65rJkd+TDTyFrlrzdYURk9RhIkLVLCVf8hjpC7v77rvl87/1PzsPvf3tnUOve9146/LlWPS6uLKDeCGE3K4vf6hqDTrGOY+LgcXCG7FphvWmWwwigLfNGNfDui0uLsi1Gkd+sdGyxpKXME2Y9R5737uO1oP1lYsf/+2XX7/X9ZrnLEqkYtfhm7Tzp77HlXPX4/zS+vvf+nfmxx87QbdT0C1q+1OvWfVFfzgJKRFSkX+I7L+h55Z3zxW628kT7/mVP7vx3nfe+qGf/Q+X/Z4bfvVtf/j63zl6FFl9yV0/dv1NN77MhuNm58ringff8d++yx55WFSV6/d0eP4di9hmTT0eoDEiwSjnO6SMo2Xnc0Y4ZhOVBrVLvYAlSDraUmVCD22LY1rHnpiL/CQmXkxs8Bns82ZQK+7seYozFwg+pHSGy34Os3pfJj7PVHBkijYnd0wQSdlt7p4Nud2h173OnXrwwQaofacoRk3DcFgl82uS/CVrIUaSFhaHqrA1iiIW3Wi47oejYQC2+jfckKPXEwYHt9/qlyo0bdhr9mhXREY2Wt///l/86V+wRz9LYJ1XvWKeXbfv59JwaItf9yIny3c0MnfTfUr3bOemF/4Qm0Kn16HUdZoipHZoTQVSgDWIOkofOXRrB4IXDcZv/cy/v/HSoHuj37vK7jfcs//Ysdf/9sd/5+fllX/6L7wF+FkpOrXV4xd+6Nfe9p2jc5UEcbbUVzH1uMYTtPUOkhlItUk6WSDEp8kzUomtWApVnccv9nBzXSIpC95cWEdGEU82T5Y6dUq01NbNe/SpS2y8/6PMHb4Veh3WH3qEzmBMdzDAF8mfMksVpO2BvMmFz9WYMGkm0Paycc4TJZUrOxHDuRooOL6b9oQ6Mle6nJtLgXrTRI1KbcIwTg2vWfvZgEsVE725yIu+bgeu7Mimm+P6XZ2vG5587I3r6+fWXbf/+O5bnnv/8ePHQ45iJ1jBF8NxZs2TwsH09GNTO/PUoHn4s52yV1HK9X7QXCDue6HE1Vc9Ib3bftqFXe9wxMGr/sbf++Do8vo8TaPzC90XXrj/v/7VjY+9o7u0sGA+mPRKh5MqPYg3oMY1QxbMrBmuVaNz3pfjagh0N4eL7rPvfe/8jrq23/qNX3Nrpx7f0zTR8B6Po3CCMyHG7DN44SrFOrEG010H2TeWZKJkvgPL/RT1KDQbWzBO8+Rserh70lik6HBtRD3cQm6/EasdPHUat1XjvU+pe9Ntl52O9BnEZIJMFdMUcktCq807L94Ha7AqgDsOOtOWRwAR79MnR5s0DYt5Q7SXcTbzFm2YX4Dn37yIdXASdvCOt/7H513a+Ol/3Uhg7oUvP//dP/Jvnktqv+vIFAqbOWro6czWlT5NepGLHY2xcFL7BrWmwModc9J7zqvH5YHv/Yfnz/Mbu3YlgG75tpd8vL1RM51/31t/9mXn3n/6pXMdb3M9lVfcdR39Tg2WMJJ2/y0veBk3rlC34fbumnsO8A2v/NN/+gywdvnyicuvWz44ai5fblRTeKpi1I2isUk+iiUKZYqsDPOW1HQGzWYjJJHM0xUQ7zDncN4lZzkK3Z1LyGJaXL1coRcrCvE5fZA0jjPFO6M5fRY316dUh3ch+TwTaCBP4gzxy3K3iQTItTKQhhPBOy9qDpxzTTPSANXhw4cnYXCbMxqvrwtgddOEGFOjpaaJqeUbQj1K85JSL4oLDrGI6jBZbR2w9eSjVp2KscbcyqFb5oCdz3ve8y48/r73+dW77pJc7tyyA9ujrK8tNDZzPpCZudGZJ/fUzdhJbCA2GDWucNQqBs1Q5FGBroNVtQ9/uDixc8Of+NmfBajHja1Ld9HqutLhqHFGCYyY2R8gA150ZAeNqqvdAo988p3Pe9v/5w//uxVzTffWFzz2bT/0f/wlOPlQI33nnaSO8xqJ6oi5YEFayqZmQ5Di3yS8Mo1wU7uQ7Axbpj1ocmqzL4yVASlTZ4imitRtGxFTQv48M6NshPr4CaxXUPqQnGeRqxyCid+SAKUpwtzqsJyVCUDAqTknqhrNXA0Ejh9vE7vtV9w6ezb5nUH6dT1MwmiSqibyxmq7WEhrmgHnMzjvhKL0oi76GKOYNiWwjPN6wytfOTTVgmmCs0micO0kZ6tpWqGR9LM4xeHwiIuJiebBOyKTUrR+AdQcOcJBiBeeemtapLLTHcZG6nEttVZpHTWDy0nRAhGRIcE1FGWg+eQHWT9+eSG6Dv4bRgA7T58uHl7uRWeCiKWdbkJuihRzBJPC1hAdBJ9Dn7YU3LJPk2OZRrNz2uQ+FElbpRBZEtUCA+9wCwHq5CvFdrqqSFAoG0FHEVeCOZlVHFeKDtM/GuBomoLh2FG6DkZga3SJwWjsXHA0oyrEcVWwQOTw4YW8Ju1Bp34uNV6srWmiy2bJC3jnwQecd6mjKOClyDCD4iVTQPyYG2/qM9f1Mhgb3fqM/8yvveX/fteP/5tPhLmlc4PB4C39fv8M27k4s4T/q4RGmCa2uiEgZhZNWsAOhw/EVCa9sXPnLoEVmbmArb7xjV0glruuO999wSsaq2rX8yM24oiiiqiLdAoDbU9yMxSH04ai8PR7XTUpxXXKBrAnn3yy2nX7jbUTh5J4MgkRziw7Z0g2d9V6Q6yrxBNe9kif1CQxZk2be82AEcyjW2Pi1hjnBWvxGrK/46CzWBBwKQdq+bD3jYZ6LdEb/ESLbaeRTsRlpl2stN0+Q+DChQGf/9Q6VRSaomTpzq+L+59/4Ly40uvO/XU1tPNME7rDvGAOCJ1UFkSMRLPEGVIzVJNZ9sFhcw7mUkrBnIKLaA+kdBgb3HnXEmjir3/6Iyf4vf/z77zK3NyrVl72Kl72Td9+nH7/18+ePVvu2bNnxDW4T1cKTQtbp3Jrc03ly7Loz1EHJUoHR0lZWp/48N/Ar+yEwR9Cf9Lnbc/hwwoU3/I3/+6baf7mL9Cfr4af/egP/NY//Bvf5R5/QouAe8Fzd3DDakA1pTzEHBI8BCFaFBEVn84vGS4uLroQuiYuZ+ZyaiJVP2ZsJbWFYLxWUW9FojT4uV7O/NoUkZ1JJXiE+vIW1nOEhdTNU0mOcuLdKeqMJnuWThO5ys0XEBuaKuJcbmB0TTUzNVcT8DAnxgxhFIXBpov1rt3+6//C33n78stf93eAFZJGOUFKEI9JwJvmIromVpULZUc/+t9/ZkT2iTWmEmJUMRr8Up/ixkVM6tyNo0kCK8m8W71Bo5EieuZUWByNddxUUTbWXBB1gO5JGq3tZgHPYJ7ak1YNNrqysPLkc1//nf9dL37dzoVdveXaffrOC595j7NHf0kGv/euo9XqK95wx5/++3/uErxzJWPBWejGl7bmHvGD+Pjy0sKF0+9/90s3R+G7bBMTrdkaKkiRj7wR2vSKE8GJSxokEIH12267bVxVWxsut/kgVyA4n88raPNbZnh1qPeIc4R+B1mMUGYk2KZHfkkOqZ0aBR4zUnJVJPUHzvXeTgpcLldo80Xma8JyAdpNvWjqJqH+28QlOcSaw2icQ1AcyXQWRaBbeBonJp05tgaDR5fhkYc+8PaF//b2DwyOHTvWYapd2hPpGiA+/OlPF001dh/57z9TOUAsY8+a+UUKZg1q41z/pZjTXMrjkAjjiyMYG0hAxx7nvTPxGObM1Tl5eRbYU84okquOGriSeC8Qm06nc/Lr//L/9tdf9b//8+9/0V/6x3+92HX7ac6u665Tn4/Ln39Xs3D54S5xuLQCcPq0MG1DGldWGMIGWldBBE/O84XCpygjO4/pankpDUScOe/IamEMUBRhHEJIqIaB9wnbcOKzabLs8SrOFEWxjuJ7SXsxhbu2DY+kplVqBIPCBE/r26RuEmZXVTmlCKgA6fjk5zmXMaD01ZLVJTp0U2AdbD19Z93hG6FwGU12AtENRJxxkfGxY0cdaQPqzFcAeseP415xzz1DEVFEUo5BTbwBTUyIeL5nmJrNFDGm04CtcVTnhsi5GndZkTF5Y6TcWj2O6QD6y2XLi2oVwVVjVmjyC5crgBP33z/6wNt/YQQMh1E6sbvsxt2FEBdWQmduAdB5QAj7WhvcssLiYrdbSwiNEzYRh+FQabGPdg1mPAlJ7eExwyVpaOt3gvMOKXw+fzQ5nkqcOHrJVKUOomKGEBFRHFdWIky3i0XFxjHl7EaKjSI6qNBxRMqS2AlUIVE7dUYzt4VuWKqVSvwImfkCcY76UmTzs5cZH19j9Ok1hp/eYPypy1RPbRIkmTYQxEkDxpMf+ECEw+2BF8pU8xeAHj7MHhtceIWZvWznQuewjjbpBCgLmdl/0/lMIp5+50hglAiU5ijV43O17ySqS4kyDxQsL8PUAa+5QsvADCLMDCLYjscff58Aw/7BF/0Oxd94yZYOI1I42XXrRfzSx+Ay7FquYHthlp05o8SIiZwXVyBSiFnMmkaSoTcHLnVwqBtFpRFVjyEF0EkHgJaKOFR8iuecy+6B4qyAmDSDEwgOcB7xPn3PCKnNYCMt1O7EoReH6OWs6QSi1uhSl/7NB+jPzVOPa2w0ptnYwo8rQo7cWj/JRBH8DPE8LZiIw9VGd+QoLaC0VFKPDkf0S08IyrCuoaYP8GNvfrO9+s1v3mbrzMyfOnWqe+DAgbX3/PxPvunsH/7OX9PBBRZknW+5a4UF6XgphE5ZpS5fLhDJPB9p0SoQzdiV5LOrWria1jlIf9NI6y+0vm2rUK7KhH8xElZcg8v7nvft/zvP+/YFkkffHjS1BT2ZucDkoc+7i2mpTMftpIrIVSCYKkiTlUV+YAQP1PLmN6sdOzZ0rlQx895lBDUG4tBTVQ3WZCFUnzPKTJpcJ/8CmExf65Qm4ZGYzNMEz8QxbgQLHegFfF8RNcZNxMZVLuKXyeeJE1QSMCHtEpifXuTKIbm8pYloXVOPI5hFAzl5773lvUePbmfUnTjhmo2NyIED8+MLZw4++Qe/S3+80cQ583u+fVVCuQkkspglIClPXUBs+/5Pi+GSgNjVtWCSupWO8tp+UQrwFysm1CUYnD9/fvPkyQdO3nfPPac4ft9Fjh9fY6rC7GkvZG7y+cncSp48l7WBp6UIiCoyrug14z5ULx+N1g5B9ZLCqiDVCB9rmnED0SN1Qb2lNFWkaZRKKyo3ptIKbVKGnckiz35Nb0ZaTk4+xyBa/ncL8SCoc1ivg871qYsCnYXsUwutmXqnAiGQiOMyRYVb5YpRlDA3p6yuztMtjY2trVLAbsj+yravm24a/fSv/MoaMIiq63O9gm63lE5ZSt1UWBWxCBKE2BOqbkQLnSZfW3cvL9DE37lGpl1EsBjHMj1Y9iqTNDu+GHMvAnHXrl017Aqr95YOjsy+ps4e/raxa7NbA9TSOG3tfuKIgQrDtYatwQgngSjQbI3ZuVDIgb0LVBuf7fzKPa/46WFdjJ3G4rp4SW6+eYUYo3Rcw7kTFwlEik6JyBjrKd39fTRURBNkwaXIIVciiLnJ7k9IsU38j5aYjiU/Y9JpQjw+k767u3fjduxgfPYseqnJ/nU+cCN4nAhbJ7fwW44gLuWUNiMej5nL1ZrJEKyslOxe6TBq5tynHniMC4999jVm9h2cf2wTyjXG40gBSCG40KEedoHunp3d/SdlE3GVOC80Ao1zyfntQHndAj40mFOiVYm33uo/yaCoJpJYgU+bJleBiiTOcaMxqaeHHlJSjf0se/BLE5pWcPKPWYCOzP7ZrnjNdGxtqZm5pz76h8uxbtAmWiGWs7xQj42NSym10FikF4S9q12uO1BwaTDgUx/6nDfr9lUbdt+2lz1Lya01dVTjBnWGDzEhi2Wks1pAV0FL2hNUtpfUPuPGSc9qpJSEtTVUGUTEQeFw/Tnqy5sUGlvYJ5PUHdXaiM4ZB77ICU9PSKFsdkZzFpxUL6VN7eZcxfk/+I3Dv/rJD//6aDRG1E2orCEEnEvmvNGaHf0tvue7n4PXDefE6JVDxBfEQrCuwKJgJYncNYpY0xrRlqSR/Bg1clnyzCJmF6c2nfWpJhHctdb3S66w/FLLHszM8fa3C4cPF8S6q5pojSpGE2uIMLfg6C+sEE0zq80SQFU0WGrDYXWd2neYRWliQ5MBwbZzeKp9SuCW2Rg0gjaoc5MmQtZGOzP1SNMb3X7f2tIaMu9XLfktliF7uiXNXIdaFcYVvom5NYmnoMiJ0oyJmENNU+sTU7wLE2Q4RqH0Nd/wgn188vET9vEPfRLvwTsvzqUOWpMO6g4b1TX9Wzqy8+W3QD0ASYxI8UY5V9IEowkVfkcX5wN6YYBu1BmV1klAABHJp+YlciqpvyC58aRYADh56JBbnRZDqqUG2dtC72etLHemegFe9zoBxmV/ebNOul+siURN4aoLDeIF76dsW7XkCHc6DTfu78nmwNCREmIFCt4c4lKnO0ugTQrVRRLMb5rJ2zk6awUHmwjIJMScGdMCN8cEHsivFUuouwKu22N+9XocRrxwATl3IYX9IuB84hBndBlT6IKf7yDBUtIQwYaajmymYr7rWJoL0i0dnYWSuQWfUiO0OAt472QcHXM7C2KzBTSopjp0gqDSELXBS5nze9lv0ZTBt5baSm6mIoIj4EjnbWk2tVAj5gsRoZe6jbah/5dvnr7UYTMHcF169POHN548ebcLoasXn3rdHBv4OcXFQHCanMS8C6JqtqtpSU1r+guOlx1ZRKTL+vkBl05voVoSBDrdEsn50sS50ilMnk1FmqcrHN/JjV79C5uRmXTEUKCN0mcDIc1gnhMghCnO5JN28qo4MRJ9WVFvuAWP7yQ0WJzDXCCux5xOqCg7xsKCcMudy7zwFfswHczgPa0raIiLELYmzn3j0nUlpLCfccTODVLqI7Z16ZLwGA3JR2sUbyGdzWnJr2lJRqpgIj1xvj08te19+JWZp2caImL24Z8wednfbN7zY//mR0781q9/73jjMvPFgG+8Y5Hl229wUFOGMWajRMjqCH6phzUR2ajSlnYpirJqiIQG4pgYxwQXkgp1DSEkwUgNABQf3MyJUDZdabvqWa8YlvJYpOrGxiL4TqaBJjzoym1mM/9B4sOYCqpJ+0UitRkqNeIc3hWpA6ga3sNgWHPpzBalllSh4dCL93Pzyxdwc0I5dwFIZLVUIZpAyxZXUW0StNUJuIUOWjo8Dlsf4kYRqVsEKQmdo2B8YUhzaUThAq5xBBXwSbNYZjU6s1RPFqPEphbOniV/UEubefbNU9Yy5ckH7nPiQx0vX/J66gsqaxcbmYvF0u2rMl+sZ7MimIeGGi2E7q5FbFTTDEbpgSa10wJquMLwBdn0JMun1uBIKt9UMde2IZlax2e42+2Rd36b7xS4okQWe5Oisxb0a/81+x7UUNXk00TF+aTppOcIc4IFIXR8brbUNhAQ6qGycTnS8RC7ipsfExYbVCD6DPvjiJOjtEnzgZFyRBHXDfj5Ale4RN3YzPiP+LZV+zT7PoRwCfzEWgeM1MTJO8kk+JTpB3Demz75ZKtp2pqoq1IJz4amKYDy4c9t1c57io5zjTXOBedBJTapLNU0hX/0A8WuPuZr8A0UCj3BSkmVBeMcLprRX+ihdYe182Pao3+SPCkSodHkJyV6QJrEayabto2ZtIACTpEArhewbjF9mVyF7kwjkdwGzZySyvjTQkgwysUCOkV2qjWZAImoCRYdTgIjjSgN6hvMJ5Zd+oB8lVnzKtOfneRnrEGSTcmlxpk3NBHyjE5Hm/CFUukMk8/cRulo69RiFBLZK/32aagRX2xrPuPIjL8e0LnzVa/qNMOBjxp9YtO5jFK2jX4S/dB8gywIMgdQ4Uqj2NtH9nSRxYKYyeFmigtGUXrUUrQQnCCqVJ2Gao9Q7Q/ojlS+mwrpZyKgK8xT+zuNGZvRHFm1pS9qV1m02QqCCX00z1paXwfmUlgONDGmOqs2JSaCF4fHJ9fLCS5EllZ77HruCq4vyal15Gx68j1dTjbOfom4lEYZNeilIc2FIfHCEOqUu8u0Y5LCThGTxjiZE7Vpq1vLZK2WJWBmxC+jJcDTFcvNbrJrlm1mPumkZ80oxhKYU7NuVVcUmro1Ra2Tw5qw95wLj1ihmcKlqR7au5n+nu1QxBneG1hDNMFocCuepZfuQamgyigwfFEtM5tOaHzqd2Xe4wqfmkm7tONlW0udaRpCsslq6ob6UgInUcNVlt7TgohqpB61AA6rE97TMaPXhd239OncWtDEDRySNeTT+WDTBCQmuCipDDmbIXM24UZf651yrc/yAe99Cvyc4MQIQcU5b489diKuPvM0Pq15esbpz0I15eJcuMDmF74Ahw5pXUWvmso2VC0fPpGYZkbA6mZSjWhe0um0lm6+RfHJoBhqdHrCvtUlrFbG1TB1cHAOQgOajtZpIayWnDVznxM3po3Q1IBeQdjZRZ0gS4tIL3VblRDAFzm6yNpLNKcKwGnSODo2OF9l9r8RhonNp5VDtxTfD1DEFJyYY+2pDWTL45qSTq+HlorJeJJINFG8Ts93jSkmmBC4XAoMacuek49jWEmigNRTWiu0MELL6yEHDlOUGBJw6Eh71XsoJDQGrJ4927D6zGJzTfN0RR7ki4Uhws6d47c/9NAY8OrUmykhtrZUsmrMBO8o6DgS18fYWo0bgY0U3YyJpqCWIiPTHFI3hK4SuppKmZxg2bNrJ+dKU7T95vKXJn41GFIEXLfA9UrcQh+W5mChh3Y7NNqCYVebp5YT7MWniERKnJR4QqpYaJTm4oB6o6IpPM2Cx3aUDEvPhcGQjWbIFiMocr5q9rNl6pi3w0jmJrrW9CRilbaNsxdKwkofP1fmeZsxzZZSBLPevJmlSC+nS7xPJ/8552eaLX/x8XTmqZiZ79mDwVtTJSRD017qpjf+lT+7H1julbbUjAc4RJzmxZ/i7pimY/ws5gtUwvDCEB0rXSsIRgLN8q4wBGf1FHoRUkgs0B68/kyjhck11yVFU7y0Kj+bFRWitqSrWdPE5OfJbzIjL+n2tDjRJQ3nzeEaZTwc0VnZRXFjHxB2LHuqTcUR0PUtirl8ZOJsxv9LMa1Z80xO7g2kcmGn5KpAJiTXXMwwa7Z8UYDvQOFxXhgORlQNdKOKU60xhcVFl9d2Uv8ETNJFZibXFBqZOY0+C5A7fvy4nTt3nz766KPhxIkTHDx4sM1wL/6Pf/4jv7bx0Cdur3XASnWBb3nJ9XRs5LxAjwarNMPsRoxGAm89QkDM46KnqANBfIqwnE4edhpygvlIHRuCpnojUxIGQqvVgCuUjqJYkIRtuIRfSC8BbmohNRbI12gJ4VeKoVhiBrZmS7Kj3wYsrQiKgSdgsUnR4BwQK7rXFXRbbtmGQ89vIDHZHMOIkoD9aUSTGYBpAdLzu2y726gMydEbREkRVGEeJKUwxAKhhQ0EnO9w/OEBlzah0ymo+rtYedVrCAOV3sHbR67obJiZnDp1yrvTp8Ojj/6Blue7Uo1GduPNN0uWgzHpgMmJcFxRbdlqlftU5PvqjG8Db27y6zuIVJh11x/+7PzlP3wXjQ5154GOO/SSvTTDiJcCjWNinTpTRmtShUB7KSE5ca49y9qxbdmMxJwzMKd0V+cp5n0q+90aTHgkLa6TJX7bgpsZGoRiqYt0pnKlQC1GaW10Z9veQ0uusuQXNIMtZDgmiEMGg8RzTuuZ398yCadA3MQuWg2NgXliXYNo6johTM5o3XbP2zyChDJLcJMIzolPJhqXEp0YKo5q0GBbinMBtYgbOkQ90RveeZ48U9uJJxsbjdbY9fWH+bM//Ws/BPP3U1VCWT4FhBijHThwYLxv31EFfHd+oRltbvgtWKq4xAor9aygtCUsMD2UMwDx8rmve2kx3Hx53Bo2hhuNnT+7vs4H1t5372AV6rJ0Vbdfok1C2Ot6nDo/CfgSQq8gBsNwuG5rY6YpPhMjSoPkiTezifiIJYKUOcUvCmF3mQr4Ynuw01QQmHmAyZB29erMDhWs7CLzfUQC5nLjxFn9kh1cyYR3nCFNjYw2Ex7UVGlXWeIap9QItKX/KfSOE99iYujNUG/EQIq6NDPtrhKcGaHJfk4CINv7TFeqB3XyXRrDUzLarKmf3KJLgaoQzFOWXQgGYY6mOieFE9HCU0mgacafL4qFT33YPlwc4Yg/derBYnX1SHz499/51y5+/MN/dmt9vXnXm3+4eP/P/eT6kT/z/f9irlj5GDA1TyIyyhV1JQl7aR78zd+0I294w9KHfvXnf+rMO9/x/E6VbtZfdyN3/+0f/rOrdx29F6Cua4makoku0wLUpQI0CvALAR8MCx7pgEmcsbUGcw7taILyJbUXCyNwjZu8xgQajFBVmDbJgWN6okHiIWeOSIsO+2xaxCU3oEmva4qSYmGZ0pWo5IJ/KfNipUoJMdBmTByPk/Kqq5RJl0lYkzQIRdoD7eqSBSU7/ynTnp/WGdIvCN2Q0NyNCjarxGiclZMZb9jagr9xg2pGmE1TEndsqVu7JONchIBzBYWWpACkw5OnlaoW4nzJ4su/bX3zkq254cj3br1jK4TFNbO1nayZrsu6W3viEgcOMF478dAbnviNt77KNi4xrCvmX/YN2He8/ldZXvwQ0LmWTxMvgwwefNA2FugD8/W5s3NnH3wg7im6OhwMrFtvFk299pxjYMegwMQlOmciJbWlHMkWS1a3RuKTJPdMEMSSTe/s6eGWirwoDtsymhOb+FFKrDVNpDYltC3LJJL6xMxWHqVrRDEs5J5XAk408YYFau9ocARfgPOY8xnM2G6ijLY3jVGtXSTEiJOIkBxY1UR5SPTKSKROEWJOFKb42E0EIemGnGXu+Az6eaiVuDViEk/Y1frSkfxcqxSqFpNIguucw2uB1g7RgB82OPU4i+CEwQA+8OB5NjesKQ7OhW/5V3/7p77+Za85Rm6uC4yg8CcuUR08yMLiy75pEVhZXAqL6xcfjgsxRh1XUm+dcZiO8gTJbH+a9issgywfOTJ/gCOrwN49O5e6T3bwPlSOBov1huxc6b/wGLwAuN5JvTAebFIEJFY+7bKJek9opl1V3WlM2qF5g1Ixy2ccNC5XARhRlBiUGIzg2lA4C+FshaOkUF2Do1zpQnCpw3lbA7HYp1xepJQCQgcVl3EWNyWHT+gUib3vnRAkUlKDxhSuOo9ZJJpipHOjwkKBdEHU06yP0Soz4pzDNLvpIkTJ/pckMM9ytjpt1WkidJumyb0GXY71pqkAktM7Nsan0gaTGoJmzeShsYZGwRUBdY4z557SHTC+/LGPuY2dO8erqx3PqaY5ePBA/Pz9v/4D1aOf+psdqbpx7eE9L3zVsl8ozI+bWsNt+5wX7d8HHOWUzvanaW9lzHh8w//492/+ha3HHtnX7fq568uzy294/U00o3UhlLLWFLzzX//I62N/10v7RXAHRo+v3HjjAiZRdiwl786Zz1RHN9lu0hiEJEjmkjHXNjw0yKohQfxRQR2u5/A7uhQdhbLtoeemgtJu58yjEW9IF2jbpkJqGBo8Ra+HEjApknBO/J0pOJh6MRoJ0Y2YNUStpqfFWerAlRj/SYsWS+lgV7Qk1hEZROxyBedS0s2kwfUcrpSkrQRMPNKklAE2M09XhH+JH5Sggll3vd3hmMePhGIkYKkKI4pOPi06zHszrNaQbLC7GKPdnAC86vz6Zzu7Dhzo6blHv3X0uz9/Uxyco7O74c5v3g9uE7Sk2l3S2Ob+owCnrsRp7rsPjh41OtI7+7EPvWTrQ3+ANWMWntPnyGv2EqsGX3j6ayM+cO87XGPFvtDUvOJ5uzl02xyKgkQs1qljlFrizcaAaMwFbG7bo6dSkNaUGS382TqHaorvkATGta9tt9sVE1w4wmKZ0rokR7QVCc3haouH+FbTT5zplDTSwQh0nLRgHfG5tqO9WtICmmkvknjAFnN73IgadLUkPryJDhS80fgav7eDzKdDPpwkTpHLJaXpvPJtBR2TMSGEJ3m9RrYh3UN6zpja6HuXsCwf2BrWIhqKrnjqJpZA7HKqhiMNEMSvCeA7HmvisF4KjUpJ2QzWRMoGbSJVvUVZaBcocW4bTjPP0aOOXIbp1AbdsuhaCSF0nMV07LBpQ4yO/nwHrfrmiiHRKhnXNc5imgyXUlLOC1o12KaBKNaFgMe0TmkGZ0RLznM526zAu2ReakvaKqOgYgnjkfYEuJmJIzP/XCefQwkgQsyJTGnNQp58s9yJIv+7McVpxfjiGVw1TmQrSzXSwEzDoIgJVE5xNJNmjC7T/10QcJ4wKpBzCXhzhSL9zF1JBENwcRJ9qSO1cpupdpgITRaUyTPnby2BTTXSxIYid+YYNSXjTdAodt4tyK3fdc+ly8PwZLlrd7Sl3R8BmgNHXl7mTzJf7HWAjEKH0d4bCwYLFJ01xBd4GWASKYLHOUmlS/uKovVp2r4kaRvV4wUV9bVZYsk6Q1yyzR6PF5/DykYsxmQKQpHCSO8n/lz0qbbIxg2NZf7vXEB98lNYLHAepJfpBSaTSKMONVYIjbe8cNm2T/i/WaHP2HhrI5d2gkPA+5D8xsIz2841rU3b9Wq6Tt6MEOtpBthPVzDdn1IulviblnBRkCjEyyMYxiQ8hSMGsMaoLg0Ao+lEert6iDa5mjEJiEkSaA2CnwtM+gVu2w5tOJ+eUWYsuQp5Iyeg0/kOp56qOP6ZdaqxWXXjotzz02/60eK65/5E/rgBUMCeKs9cd/ngQQ/ojjte/FOLy7ueKoPMdfj8N1SP/8Kuol63lO8SQnQVWRW2msYBo7XHH+8v3XBDJErhfTKmJpLKF3MbUwG8DwTvaGIif3sXMv0yL0lGM6MYSiRqTITsRuiRVW5wlCs9LMRJbiplioFC6Ny4iDR5/TvZqI0V37hJdtdce700+VGz5GeOiYnDFSUOj7qC9lyJBK5Os9eaN/nUz8k+juTIRTK33+U170HRT2EzMdBUI2wsU7ASl5/HJ36YSzwasXpGk0zjNQGcOZR01NAs2CST6G4qT5ZfNCvsbUcsM0+MqcbchznOPP74+euve+7lhz7w9v6hsKfmyJFWMicJ55MnT1art738l7nt5b8CLI6efMfPxUff9q1uy6KqiYxM8wUMdjbbUOClG27Yyh0+LyRLIZkXm/2IjD94B0XhMQ2YjhHvcF5oYuYAu6QGijLgegWKUgISMl/fHNES2mttK/iYyddq4GrcUqpDD5C3VGDr5CXs9BgL0LthPp3MkqdN29ITMzTmGuyQMBIl6X9riVpX7ORJFajz28lJV42Z2m5LmseL5I6eOv3K5rAtI3Ftrqp9YysZE4LVVY7Klzwm9y+JKSBO8A7qJl232+kK4A7ddETZs2dWlUVgE2B1ddUBnQfu+3fcdfTvbY4ujS5unlRZP9eEOtYgA3aM6uHCsqg9+qi2QmOwucKwvt0unoXNp17Sd40fyxiLRrAuLbqSEQe0qYhNyO3/U6NmdYYrcjipEZXkYaVyWTdBRSdusEwxmySTKeJJUETuTJVaiePFE4eGrEnCYWoBB6qWQ9rpfKRscdI20aV8jLV14DalYGLTnS6T4HFWRGaXJuM3k3e0L1KqukKahI00WqeAoH2VtY0ZLfc6zhjQRFaSsEeLLdQ0I2DPMOzqe7H2PI72I5xgSCrkd64D23LZV9rCuP+l3+2AGPt73z288Vu+Jex+eaiJlew8eFGK+c9kaMbCm970Jici9Sff/esv++R/v+9XqzNPhl5RyZ17R+z9nkPEwVC6RQOjQZrYaATXsHr9HOdOC5cv5i7i+UiccqkL3hivbdHEioIiVwooJqnqUVWR4DPzvw0PLfeNztpGpscLpvxNajDtXYG5hrZMxdpFnfS7SX5PY4Lr95GFZSxKul5OCLWaZZaKkBBdPylbhcx1b/sMw7aTdxNUqRiOzkKXxjVgHeq1mkYbgoQkyF3BL+S6qCiI5kqA1t6oQsgpFW035YzDPiufrYBIikodWXtKKwExNVtKde2WokjZEhE7c+aM7Tl/vqSq4ml3TvTJxg7s2WOni4uurnfo6upq3R5MtvPmu35x5813fQByw0Q4B1wARETG7tgP/EAJgru01R999hPF6GMP2NqH3muLdp7l5XV2rmww16uxpsJIVAcvW7z8rr288PkrOIvEpqaqUw2OFBmRDYZ4oS3LNVGiVyoXGbsmHWWQs8oTLkkW/bbzQRoZXZUAkho1thWUk5NaXEaYc92TWEZmiwLX7SHdHoSSL5U00hbMXfV7fP4iWW4RTCKdHT161y9QXDcPSwGZF+gKMShhZ59iRw9inVj/bRMilx7NFS579DallT7NaN14GxvN5Ui8DLre5Gy24J2bVGu0z6Gizsz8nj1OZPfuDVm9YbBv352D617y0kG4+ZbhgeuPbN1w443D+++/H9Kuax566CE9duzYp0XkoyLy6fvuu+ciCUV2AOH02po3U3n0d35tOQRnsQh0fCFWNdiwQqs6H0XM1IGLDTo6x/Jil5VFx2BzxHiXo+iHlHgU6M51QQRN0k7tjbCzA4XhRXBdn00IM0jVZCPRhtFO8w4zl85s2h3wZYH0km/gWqG0lsc7/UDLeaWIkU8juPZi2JU/XMvLcGju1oXUufwjaZxGGgzBuwrZAXKwj4481ZkRpWvScUE5eZm+pQ5bqaeqZIf+SxmGk0C9HqmeGFBajQcKDck3FIeItlxGsXTAWQfojC43u078wbvu6cTxztMf/L3hUx/8vU3MmXoX3NziF/bd8cI/PHnyZGd1dTUcOnQoHjt2jGPH/u4cDMewr21apQDhDGfYBzjvyqhRGjMtGkObVs35rLpbYCu3tHDQm3PsXSmoxyOsWKa/0kUlkk5/y1UDkqIiH4Swowd9xWkyL0aTeDBXWNcJzSs6mjNbSO2IUjG3WOD3FFAKKWvddknIHccsc5C1Dd8Th8Vpmsx2N0+uMyMnKi1mo5PQPnWOzSZLHFL2E+2g3oI4SgFFdk98vvGF1QU4UCKjAvcQuJHQkrcTGGj5Gq4N2XJr1dZIg82kvbdVJuSb9hIoNNDJB5eAg1jlhq4Jr3Em+OAJhU+HJ2h92wM//5/fEr9wHN8tJgJcqbD3NW949FvveOFdrK/XXLjQsHNnbnuytAlLzZVVCW4vewmdrtGm8knOZYw6+eCrxozWCcHQ2NCYIWXOe+QdmDZ9u1hTE7S9leHVY/I6EWQrIpcifsOgUkxr0Jr2yMBZQZtqqBaRmQFxZsC9px+z5mFGBWbk1oUe4jtpUXTio29HaR1Q1NCtcUs+nZcpMV/aJl+zwdS0YuPac7F9ptL7r2U+YWrWnYgVRUCEkYg0sWmozj0Vq5OPxPj4o7F59CF1J77Q2KOf13j+KQN6pzY3m/M7dxrJFBU8TduRMHs11VQqq20tURszmF3D1iZy8u59fRZGDUWvAQuIpeaEJnlXWXJmVTXtRiMl82bapl5romQmsnAxXcsgdSi/Bm1ZsQSitByW2SnOaz+LdVx7xm3CABRaGYtZQ+SaeOdIHIuYtMM0Ap/8YPmQ00orPA0FRernq8lZn7IoZ6ROrh16y7bPt3QPT0txnTL1UuQpOJfqmD1RRMSJIB61KtZSF55hHV3w1gde8vIjt41hNILuJ0jh+LU7lteDgUaNkBqD5z4mTDzSdje1op5RlQw3jNh/cz9NZKygHqe/RQdiaEfRTsrPNoUQXExQOi5Hm1dOUkuKbuPh1FPFq4C25zAZ4tvQehI7TbojJP4Kk9SBSFt+OwmuZ6aYlLHO+a+UOzQstoVlSdLSyXEK9RiLiVfTLqJmoUrAYPs8ibhV7urCokvm9dIQVyWz5IPP0WGczGnWP1lQZuclR1ITsrtNkGBVny1ci2rOkNTJmfa823Wr6vScCYWZ92O5/bnL7NrXcdEFzq1/Zt9/vedVP7dVqSweet7gz//Lf/daiv5HePDBIC95ScyhdjqzRkTDaNcuRRXzLmXmJsjvFZrASJPijUYSghudIVIlQnWU1pymyTSFxZLyQB+iEtpyAGNbWHvNYUmgTMEXIYXTavms7TyRxnaFc6X8zSz6zAM8w0WTGWp8iRRddHIET03hBLEGqzZRESKeUC7mRY6Zr1whOU8lgDmjXOmnDVDDYLBFoYl2abmrJlk7mqV0ixPbdujvNafGwJcOKz0ylCse0wghEFzm+TQRabRvZn7z8x9bLanwXk1EZfcOz/XXKThj69OPsfbeU70tcTS4DoknAEeOyAxtZnJbYf3d79Z01J7GdKCnpOZ+TqaqXvIiEomF4Ja6GA1mEUeBDRqatdTyQmiTexHzDnyDkngyqYwlI6XyDEuYS03MSdsGOf1SUzY4kiZXXK4AuKLeKbH6mBDCbPYZjGuaWlOHGvR27oYdu3JRX4NunIHhFumoZcOZBymR3hIqZSrCHw+I4/P4jJGQW/mYxtbFIi510d19XCgzNSSbfFO0GaMbW/Qbm55ER7rPK8tzRCF0PNYJyGjGHAmkBKtSj2uqccQNhlRKLSJx/fgDSyG1BFQE18QG0wBE1Blzva5656To+ZoitP3/kvSle5mk4MPO177WSyjqmJt4GCLqsqOmRjqb0qXw2EGUGtcrkCAEPM48VUxNi7xOd4rShtNuqkKzM9r6FrPAlUzqjdIOT1RJQfN/Ph/abmUHd9seYr/A1gbUJ8/QySxM1x6vi6XsscWJc9x6K0l2spNsQqplSDekInjfyeSpZAoYrBNtK58FBZJ5o6KKuNTGw1zm55glvyVHRS2fx5zQuX4X5Y03Q+iR6nDjBMGV8ZjNj3wCXd9KkenEJF0t3AKTMJ3cltasdfIjcz3HC160TFUjum+BRcZ3Wz18dPDJ994e6prGFWJS4/JZEiIRF4ToUgrUqwhYLSJmjz5qHDx4lbMVyrJ0btJPcRLeTP0W0kQJDouST1NJ6G76e5JumKwXbdKyFVaBjMm4p40SJkSsvIBGrrUWo6ahcpGRg5qaXdfvpty/THz4NPHE+SylSVAmIbQBsaawXH7blqlMOCvZlk68YwVJLVxb/CX5SS4LV/s6QGs0jnGuJFEyZoKM1kmdmWYRsJCEx5xLyUmZJiW89yTWdCaZ2dMFCbPrl+95shUKNNb0uzU3H/RIUbonzp7i9//lD//Futz5F5utDZqnnqRbFt4s5rJcS1Rq52c7GBnXIvbMjMBTT9GMR+Uj7/nNXswVBKkgPBd0ZSJT4xqGNkJRCteZIuEZoGtNgFmbpnsmyzwdLejlmPq/SS2nzw+LJRpKhkQ6B/fQO7gP6xZYE2nGY+LlIYWmXV6VRtmUiE+utg2GKJeIOFxvDik6mY+Tk6NJ/wGz/tjM+mj7PPmJZFpBofU6xCFtmzKkSZ/NVRszf1wyJXoF2txqDtctsQ15Zodm5l2tNhZNVkA0ZcpNjFjVeIXxpS3OfPhRdeIE76Xbd6jX1PAAywCRTDrJz9y73JuaOxjp/O7tmuYpqA8ATnxn2ia9vXcHlgrYmqKmu7qAzKVWYa7JDZ5jig7yMuVJnnFYZFpJ2IbRbfkHyCTh68SmmzX7BqKGFA637EEd5YFlwnU7ME2TpVGoxw2hztGsb3sSKAGjvrCGXtqiNqHYf4Cwo5wkE8FP0WgsP2t739k8pLiDCQtnwohKBC6JccaX0mnUPPO6VjKS2CVh1XZPt291HheKKVd5snRcJUQGSIZFYt5saW7buFZSpCfK/FLBLYfmXCg8eNi11CUQaWJkcUGxWpEyt0XJB4eopnakR8E4cUI4eJDcHQRS9GThJS95SW1mPpomBGqCrch0EgXwStjVRbqB+NQmum7EYcTGhtQOr47GRWJhmCqNREoC6YSQ9DhqSgwem+9DUU78GzeosM2tCTCYAq0kNOm/1LZe88NFE7wGwvIu4p230USlPn0ezl6mHIBoojiUOeNO5teKy7hrRmXbpGi7Gu2GkqiJTSfJN2t3sGSimLZlLJJNceoVsg2w0zZEtgwf6fRCaXO5SakMQsa3MjUjxQsTRGJ7+mMige32mghW6wJ5A6tqds0X7Hx+f9Lp3UnqVZQ82wZrXKprpw16haRV8nnQBw9OSdQJ0zPAwr33HvWARGtSVY3zhFyKMju8z9lZVZrNMXq6xls3M/mSiq4CdG6YQzppJ9BRNFYTU9OIwcIc5U37U1VdTBny8VPnaYaDdMaSWerw1Sg+5sVWo4wgFwfU5RpuZRHzjmJlieJly+CFrQ8eZ/TZ0zTDc/j5Al0U/IE5XBlwptCMsNEWMQuwK7tXbOIW/U5NI9tmieYKxq5P4UHiCI/i2qMKW+JTW21JKlNpRNCyj7p8gq466MxlDaopNUHLcJySyq/KjQkIUz+wBUsnaZ3Jes5qRnJre4eLFbHORDohm2NBHfgic7WdENs2t679zE66kdOnhX370mFwM0BfeO5zj3qgkWibReGpHTiXdgHOMpBs+bR6y9ohUKhkYUmqISKpZno+QLfCaRtGpR0NEM3S+U5eMsc17W6/ewk3P8fMvofNEfGR0wRNPJNQGaPPnmTj8yfp3HkrS4dvpckWwEs6k7IXOpTjZIqjV6xJznoQoVm/RD1eI6rDuvP0du9N5OsZoZn8lLWMmREWl/FzCzgP8eIZbNQ2TDRSaG3Tt+eSnCiBcs8BpDefBSuXs8wIRuvXJF5bml81S1HZJKJrhaqVoUmUQhKB9nfJIRaDUdFQkXoCGcnRFUtAXyGe0lLlxMQS55to27KoqkAVoDQ2Nhr27YNk8ydNxsPhlVcGV5TV53/33iZ4aETSayQLjVdiaciO1MSQfGItSD7H2uUyap/tSpqQlKxkukuEnIkOKZQgYy0KoSghpKy4AeIdEaGxmqL14xX6GmBc0WxsIRZxUmQXJN+vT1UBESHGrLEyk85rJMRUMtNYPXVl2o+/QrMms+FwZWpoLSjR+6QlshZKZ0XORjHJbDkTTErUFbRwflp0yeISIZeZGBGsoWrGONPUkGLi7mx3aibz6SSdXj0xsenVtY6J1/Xo33odquPUy0YNbepU0/3kBtWjA7reTT4dbHJ4vVnEojoGw57Mdezee+9tjh465GB7l89JW8J86B8IM82FEiDnVgr8wT4WakQ6E/U43TEt5XA6Oe2BK5OSE0mussv9ej2W+uW1hjtTSVMEolhMx/O0TZGSAx0pg6Anz7I++DBa9ukc3E/v+l345ZLqzr1U6UJYM4KOpGN62nZuOfaJMabPl/C0/BVr7ynvZCGCCWqOIIZpjRFpi/Itvzb5YW1NZZ6P7KO0m8KJTThAGiNGhe8FXCdA3dASRbkCtGz9FxFFu8K4a1iTNoczoZYIiwXFDfNEimQxJCQhdwVDc8QTgwmzoL2Gqk7Wr4lRaJpgZu6BkydL0vkX25JdgRizNZY2gkZmVaIJMTY4H1ObM0sdrl0+O7GdnGkWt33jzI9ZxoIItrZG/UhN7HXp7NmTesSRNREJtPKJfzblnmBJheYd3R3U6NZFRnYBugGWu5SLfcrnHwSrsHEFm1uwtZVQ2RktYHm2rvAenlZwpukUIfoS8zUiDaIxlcBMHNL8DlEiik8xcGaiy+QDvQjUI7QaJ2hBa5xVLO2cIw63iJfG+Ktif9n2bzOlt2cRloTmyU3i2hjnA9IoUhSp64JFojWYRkSNUBRYGRLanAW9nfjZA9HMjFq0U4C/fjoN20Y4dsMNYwVMCRKhVMOLtpBc2h3RIdIDV0OViNumiheITom+xoAxkSL2oG3v2rr5aXulqRgM0dEYm1tAdu3CFQWqOUstU2fOmdLEOp8lk99rSRU75wkOvDPsiTM0Fy6D6aRYP1LjghF6ARccFsKkOhJJtl8d8DS+wzbByaUKEaOcX4b+HNoM0Avj/Jk54iN9ftLa+TQ31yaSJjoH52B88TLVqcfouOTfufZMce8QKRIQaa24bBcYcrCAM6RXpM6p1qSmTCLoxTH1w5eIRaTcOw9dn/1Kw/U8tqdPs+lwUVOH0CgQk4+ZeuCopDYTNKurq60f46z1+kHCMbA3I4iTMAGybEa2DfwAmi9sEqVKGeC1SMBTNw3s8PhdyXb3giFFM5n+1mZue3DJZ1FOlwWT7VNjIqkN/kIvZZTN0axVeE282PSajHpsVthmBc6RDwJiHAy/3IHgU+JRrm5O4HCT4wOn9/pFRhCEEi+RIR6NSpB0zadjBW5fcAGJOG90nVFQp12es/hp3p+eMtLOlziyo1ujc6A7UpcYcR65OKA5vcmwZ5Svfg6u65Ipjg3dpQ7dwwcYfuoM5VpMPlmTks/e+wk1twATyU1mE6CmuXQ7CY1AknIX5pumJWxnqcm5FD9wxBNjJLa0RsF5Tx1HuL7D7wjJ9wEQnSKjYhPejLaQScY+tPVhWgHO9h5Lh1n4sqC3ex5HRNRTxQ20apsjMvH+zcukEwVkl9QZYbGL9h0Q8zJoFk6fFtmlBgFgV1ARnmndJRXzhRLpz0Ndo0RcUyF1nZf06d7ailaqxlTixExYPuSiLUV5evmb+YMzoiqdnX1spZtcCuewywonh1CBjWs0tk6qEXWEuEj0TXbu0wYMqYIyC6xYrXE0c7n0y3xEk4ioe/TRd3csxiLGWFaxocmPYK3qzTXOHqH0BV0XKMzhs8qbcDdaxp5mDk4WiParlUOviX4ZSYSv9m9ePSGfrygI+JCa86tOzZazTCbPWfiWjeckeZuZJRgR1Fs6t8BJ2+6XFslNqFJ2cPP12xzT1avdLlQit5vzqCvp7txP58D1FAeuh8VllAzOtTXZVqfg04ETxbnECyYnS1PpcqKkSluLbbmE2KaXnZ1Dy5FXirgsBxsRglIXDVoYFJ7YWplxxKoarcfouELqdFqeaOa45w0bXMC71JXDOaOua8zMnTz5eJe8N0Vk0ho4eN9JhlKSwnMkqmdTN0ldWotHwNQpa7WDawOjZxyWF6lxDhOPmlA5Tyktt3a6iRySKRHpVHuXqx6dz4Iyk0sznbif27k1kyiu/dhr3aFsl4kvcbSfp5k77ZxgrkStBUzTJrPNNbQao7HBMIq5JVx/eUYrCtMU4dQfaKPRa198u3/ThvBiNhHXRhrGZUMEiotDvO9gvk4n4dUpEnXica0T0fpOcrXLvep9O4VXRE/5ranfY5Z2bROWbfSy/SGSyXF4F9neAOPpnlVoUPzenbiFJQyXisrL7U0rWlOZ5DFpEZXcBMK51M2SZM9TWO+IOqU/0D780/CBLW+C7V3NvyRvJr9/+3NqxmRqoCoCIW86RKAaw9Y6yYUOaOgg/Ywyt2a5FRRJ8de1Oq1fcQcz9yszv5vSQtyCp7xpCUYweuQi1WcGdG6Yo3fdYnIRNLkStDBBG/XmnWcIY43VnIiaPQmZrTd7F8GfLYVVYor424mV7HNMw9M2LkgPmdp21bHCWduqb3u4bTPvxeUGznNdZGWeJHDSQjPp0zP5SAHnArgmlQTH/CIP0inSQVg5RNSqgVG6t7bVu5HyRkjSWPlkn8liGNPnabPp2f36soeQmkGX84uU3X46QCOjwrq1hV4aEJybJmijYK7tx5dIZRYtnXfmyZ1KlXYvb3OupfVJZ2CINleIgYR0gkzXUS56qDvEC2PscqSz1+NjCTRQ51b/TWroiCoxGrUJ0aUy43nn0w2cjMYqZtOMt0l7mlgoO/Hz73jrlvMJx3BIThvHqSwkVhZWSOKGkOLW1GVyu9xItz1APtlnizlyk3Saa+KNJB9BpABJtd3WesqOJDTisnnUdDtliqrEe8SgGo3zibeCzJe4+QITpVOks7yzR85EWrYteLsR/gjSMjOSkivwnS6KpsU3BT9MiLflxY811OPkgMaUdgGhGYxo1iqc86nzlgskknby56btiWyqgfPGTmuSuowl5ZrawUaNOPOoRjqug12IVPUGhmLqU1kNLlfMKnXdZrgNpypo1UEEVldbDZO2duvTHNi/PztgUpdFSeO9eYmUnWLGl8m37RIG4jsFvvQUZrh+Kq21GeFyvVQUhxlWN7CZjseTtoGoSQr3XA9XLOKKfkoxYKhW1ON1CqmJmhxXr+A7gYm/6lL3T+l71CcNU6yUuMUO5E5Tmumhs0LRmi43wUTy7XyZgrI9mTt58JQ+0OQCaAurp1wLzdZFdLwFlSHDAb421KWgIOAJ6hCVfMCw0nQ8trhAY1N9IzHiByPKOju6U1JTXtVpNJnMtxAkwDrU6yOS+NbJjDo360plv0YwQ+roasw4ceKEHDx4cPZoQhERCyfjYwbgO2VVhIKmReGSg5F/aElLybtPR3o21EQKDC+Ja5owF8sFc5KZYWkiLJuQNm5x0sX8HBIWUOvQnjaXTkhxE5/FSM0XQ9dDx0/rmwXKhcUcy5NI69LMdB7PrzOXstwpZU3bIzjZztmJn4jWFcLwxUbrmCQEWHK/Qculw+aSxi20wiqlPj/ALg+So9btIPlscXWZ6Cma6NC9Dp1bVwm534+J4IYjqs89Bk2DhOxQJ9Ak0R/cdLWQVPIrTnES8Pnsk9TVYuaAY+/xhWW/KiPmTryIcHBGnmafOMS43zRGRGMlkrON7cvEpzCyrVEywRQapxTzHTqks5LaMNLycb7TbgZJaKRbTOgEk/ySBIyStue1YZOqxqoagVZobjGS3ppBrewct4pZZrJnkBj9k2E25QU5j4Zugp6KDhneY9ro+Rpq50tydGbNcw7jMbxNF0ImH+/QRjPtw2F1lRaXpDkqS82bojmqaJTqUB8yid5BSFSSth+geI90fOYLb1M8ebmMSRLQwCTmtcq+aQ6KXN7gWeCtL86nbPdDbeRkVyQsT0wijdYlgZkI5Ipd6MQhZYDFDp4mSXq+27ZmKcleJk07gU4SvtYzTnZXkeDQnGcCzU2RBLVApR1cfzcUfWS8hqelVsqk0RXb5OPqNIDMIGVaFPiduzDfIZXzCZM0x+ziM2N+8jNdKTqtIz6b7NRMFLPYENcv4cdDrjpjSzV1CnO5WHBm3mO3wFZ2pLZx3lH2+mhIxPWktR3icoxrbRYuN4LKvuCElZNubnsydiYqu6qKNC+hmeHEycj5bhfKhx6CQ4daXGA6Qv2ZoaWOA2FOTc25fCj5JDRsD5RK5kMwaAQdGebBhexQtRM0uc882WKtQSRYEpH2LAMTN7kbl2txnSuZW9oHYvidB5B6g60Tn8CGQ64e1/ItrnxFSshFEVxZ0rjOhHYqMaOgV0XddsUntItrPN112ncJEOqK1BnCt55y/qiZ5EleWICIot1A94Z91J0idYHIvINpW8TtkdTk8WWK7EzAfBHIh4rZVZW1eYPnU1uIDbERvHMmOJz3GlKfWj1UFJ4rtAxAeLL3gQjGuI5c3BpJvbahfaJFF0RKn5JazmFNy3AV4nqk3hgk3vBNC/h5n+ZIXKZJZscsI5zOHE6MuLmFjpWRRvxyoLf3QF6ImD3/HLu5DqBE18Grpgir3UG23WpYG53MLLxkwliCHnyOB7OWsslfmKQuZkbq/qmT6Grq4KVo8mkJ8+ZStYVG4toAV4+TL2fTJRM8Wjf57G1gprgu5vRJmuWQfBhgWjCuExpzUi7Z3E/PaUsduRqQYUgbIrqpuIshlo4LiAg+dJPP2Ztn0KxzeW3kiqKgNCnC3FwjztWmWlzr6KYAd6PNMTn50Q9e2nXkVU1z4+1h3tWcszP4Jy4jVtDvCisLhtMaMU9oUhxkFtFGM2o7VXGT1AFMaBFOhDgawVaV9lB3hTZj69IJWFM+TjbMLpsrl8uDZ4dMQJ6ceGx/35pVm+78be/jmXTFRAJmwopZ5lz6/8RkZac6uTOtX2HUgzHFcAsU4njaUrbtst729csTM71UG9ltKwhL99OSv2m1pMwQ+dujfBSohY1HLlNsOopx8h3R9jMF1COhz2NPjLl4cczYNwz33sZN3/PN50fDqp6/9dAGvd45S6eRNfnoA9lWLHf33XcbUK4+52Uf/Ev/+s7vgegJ8vxf/avf+6YH3/URN9eFG/bP8aqX78EYZzWYDj2PSGLHzQBn11oRy7XU3sDnY3mia5d01r7axA+RrGqTQrjKfiSn3BzRFTSuQKUB0g6WWOEtN4LK8zzjmk923zWHQGo8NBUcIac28nmV7TuvEsr8Bw9tWnTy/vbvxox1yQLusCuE+1riTqqzv+KwyVbzKdkXU0G2IuW6w7f1bOKmGtkMF0oePXmRhx/dsi01ufWeb77wPf/25/868ASp8P8UkPGL2V69aQRSS4mCLmcvXRqce/zxx5s777zz3Dj0foRO4aQQM/OSTqpNqGQy00qbkVaxnMtINlRzCWvSPjPglLM08VnHOidES5SOtoIRZOojiZLPFE+mYkbV4xyNOWTv9XSWdk8OAUMUqgGcPwuxSlGZCXQ6RBXE2+Sov1Tw16LcSaQc0KxtEtfWCCQmXtMr6e7bncGCK6ItWkFJVQoWdWpmLJkkaRsutbbVQJ1QZ9S9VqUWZc4JJj5/crqWauYW5zjasnk1SUdWpwy9S4ldz5RB6TLiPOFxJ9OvgFdDgqMsC5NOR2p1G8D77/t3/27tG17zGrfvzjvrKwXlSqFpwyq/4n24tLAAUDlfxMYooirRUm71yuZjDnAWch+5Jp/x6DFNcLROl/jq0YanE7szXRCR3IeGOn3u5PV5sSaqI+Dml2FhV0o3YAn4s4pqc0BRDxFLNE0XulQKJqkT10RdSyZKZfRYIPlRwyElyWGMMiXVP61LM/lBsZhMxdMhziYpMKiCp3vDdZTdHkUnQLeHc44mNm0Ie0Vw1/o3NsnRJWc2nTQjeJyl1IlpEpKks9r7aB3ChCXVpLV1PigwfOmLX2z77rzTXXHTV3n/E7QPEBYXqwd/+7fHN9988/lQdhqkyB+dXEA3k7w0IKjHnhpRXwKPEiNUc8L8ynwCkGS6w2YTcROy12zgYrl+3NIRQNaMQSpEq6m5sOkOTFoupi5X6qZtbjV10xRzibGmqem1RUcIfaK0LUhInBprTUhqrChe0CCISyi3udy1fNauXGPElN1NKYJG0Sah1tYueGuhJAuNQixLwvWr6NxiYhM2TWbZjVFauKzNhKfyGPOKRps4xa41mWNg2KBDCDEjwSSN3mr25AyTYAGNREk9uGJVG2An7r+/OXj33VeywK46xzSQ9H8k2TDJPzfOO/Mu9XlVECwimf+i4hFvFFpgW4ptGSlPpEQvpOrF1IvGrC2Wy6LWtkUdD6Ee4YvcspU6ZQAks+JJp554VRrL8U8boRDTRInLxCqHbxHpHPPEpoGmIsQmlaHG1NYtka2ThtEJsTz5R+0CSzVIfJzM0m95Mlf7VtmEQDp7O/OLgv3/qfvzeM2us74X/D5rrb3f6Yw1DyrNZQ1lW7KFZwwizMG+gEGOsZN0iImBEJx0901Cwk0j0klu0oEMdDoD6STc5EIAd67hAwS4DJHBI7aMbVnzVKq56pw64zvtvddaT/+x1n7PKVmeZam0Ph+ppFPnnPd99372M/6e34/8xKeqML3nNkfKz70omJioS1SStxYHJoPVaWZzNdrZUtquTU1Qs6N4K2Kp1irCqRFltBShSErE2ubxIV3TmDUijKZooKhKhjZCed99943v/ryPxS6jyVakqho5d84++OCDcs8997jax2Y69mJMg6+UwhXpadQi6S9mwawd9UhB8YmZu+lgrQFq1ISdGjm9ElaEsL3G9NH7UVvSYOgc2EdnbinJ48xmWbmP0elSh/m8cwzUNdaHJOnXutxdHhhVpN8H6/Fbazifsc3jUXLZubKblXewE3xVETxO4+c0yXZgqQnDIqQcxngIoxHNeIKdjnF54Jjek09ztlw8tEcgqe2SNTQlpcMiQEgM52o1NQhzk1Wcw7ikIy6Sk47sRWy0mFDgdMd77uQyHjUWY7oYFaLrEn2kqSoLQlPVBdB719/+29uzi/6FjCZdp/wqR47IPffc0wW23N4jT3Ve8dplZ3xw8+pOXVpFpwaJyv490O9qdqXtr0qxxo0i1QOr1Iwx+0v6188RzW5RijQO6MSGsHkBY3J/ouvRLskzZbeJGoIkzhiztESa5irVxhbT7WG6oXnANwtcGohEisVFZCrUW2toVpeDzBoh7XfLrpCzuzkZ0RBnnykJdAREk9JmWjtJi231+hbx4gZmNEXHNdEnUPts4U4MQYTaOChcqqkyS0PTTVuYKjlm0XZ+Ba0rZn2cmNeIqynWGqLL5XmERBFq09LDrgcN0vekEFayPSpY3Uwv04ii176C8kBv4lXUHLlhAwiDAwdston6CxnNrpQiU2GSu0uj0S2h2j5u9+znwgd+4y/97k/88HeYjZWoUc2fefMRrjmkaNPMkqw4a9mn3KOJNfFYh+4rF4lSz/K32bOqad/GGmEcI+bIUYqDRyAmzhjNpaiZYUhS6pXsLsEWVQXTXya6bgoDuaSPwSdGh3qb+pnHKKsxmHYxR3cKuXZ3etdQocULa36vCjRlh+LotahxoJp1rdPgdvLMBcKT5+hrkQDiJiYOZZeeEkVoFhYobrkNyiJf9TRGiMYhnRIkNyBVQCImTplceBoZb2KaZgYtEY1YH5DQpJytccQtMLHAnxthVqs0mJxNdROgzrguT54O/MEHz2NdEUZlz37zT/yDT5z4Cz/+N5rNzWnR7Y7pdE5lY2kT4UyZSvgcENYuq4za7pBCh8Hg5MXNzVNHsPVWHV9r+3u+Q7a2opfGiHWQ+yLP5c2MMRRa4slVSu5v706ncoq2y84kdZ5zhmdSI5qdnkXKlWZVlE0PRYiB2IwTVMIY6tGIemsDKx6rqV/TEg6lgqPd80nlqmb4RCpjoZ2GzzoAu169bUnNygFJHea04pRClQAxREyRNDFVPZQFZv8BYhpNz8J567V2X5XWW9gYcL5BfEUILTdDKkmQ5K38VmTy2CbdJnWAbbSz95ZaH5K3OSK220W6Lop0fLmwR6emOGOK8kPf7xv7q1dCGFsU2OctfZ+tYdlenwawi0VTAGOrZlIWZWyMRJulrVJiFfJT8yzDmXUpzayqTW2deIWRzS6QQqwmMBxl6rYi8bXM3tKuNyjtEl2GefqAbZtXAnF7lbhyhiKPM2xIaSomQzWU/GbIz1TudeQpejByxetKbMmcc0iwqRObvhCwrkg/E0NiHjXJ+JrSpZUiD8FYyqYhSmrA6c6HmUVHo+mhSWWUpDCaSSDbh0skCZuCBymRJmKGEaep+RhhNibxqhjTowac9Nj2yrgzMGV/udPZf5BajMSmlp//+R82pAop7Io2XzCvebbRtD2bBmBq5sIAam8ptdMzo0BpQwO2RMoSkSqVyHW901dIlyB94GhBenlXqaLVdLoCw6JJaaVZWaNeG6NNROfmGdx8Pbhix9HsNpzdbzePEyQmJL3Vmk4zpVRFjEPrTATQeuxZ7ZuTbU0Tao2ZgmOuQ7lnnnbDQqsmT6Rzf2O7noXlKMC0wRqbGETzrK3pODo3X4fp9nAhoGWBNlOgzjQfs2WW2YMQQyTWU5AAvk4hqO2O58RdvWVyYZs48TgpiZsBm714249RlbR2ZAoeenybJ09NmURD5/aX811/7yc+ujmunu4tLUj3yI2/CPCe93xLHhPOlMRJVjmzhc/xOFcYTVtJ5W/2qlqLSHj8o/f9dvfrvuFbufZ42aFZeGr7qaMXP3lKNFbs2WO5/kgnUcJmz6Gk8lA2K5oHVlEbkD2GYl+X2a6Tpn3mNHsSusGgoUajMGnqlIjadsaz6z3u6pfo7o8zw68o2ijRpIm6jhoY12lfCZ1tybYrNwBRkyuvYspUin15/zkPUlNSHjHBs/XUM5hLWxiXdqVdjLi2dMtNQ7UW5heSoEdug8UYZvdi52vp9Y0IOp4Q1i9hSByDTlI5LhnSKQKxUiYnR3S3BZGMaMxoeyMJLaia97tdycamcm6l0mFA5l7WD9/7fe/+J8BvsjMaMHDP7kU45cq+zHPSqD2XxPLsGGOCqnaBj978um+8O3//q9/3F7/9v208+PG5noHrr+3JtUc7yQ+3+FWTtpFlEtAzQ3xsCNrH7R+k99HOnZSd0GZimsKKYozdmXrnVdfZ983cTOsxyCHwCv+DtJ1eMe3KedrQnDXzdGZ16Qqm7g+mSFT2We5PjUt9Gslh3jeUIVKQWwMZ2LT7aK7A2mZja50JtjBDumeRlFRORzxGEnjLGDCJ2itz37R+ROjYPl0hUbkEUlWV3CWaRV0xAraPKSdEUFcajdEERpvjSyfPdO1waPa+7nWeL1Ilfb7zBY0mobdw4/F4Yev84/7CA0/Xd37P92xOplNUkTqm1pYpHDPqqPwcSVBQkzZPVPG1IN6CKVJOkRVd2inxzMHF1CcJ0xHR5LmN2tw2F9Rl0PjnPXJFOIvpaiZZxN0g7Vm8So1JVCgAqoi/vE36ZCFJMGCowxoSPGbS0FKvS+4CzxKq/KtjjBASS7vJnjGVvimUhumUVlagjZhSjROhQJtviUATaNa3MT5xAcUJyLSCYEkLAibbS8C4LqefiTz65Dq2sKjbZpU+5uYTJjaR4uC1lsHixoETi1f4Z5i1XIrZFzWxe35FRkO6PHW/37/Uv+mOgiEGmMzd/qoL6opS8dKUw+LC2ljwaRBoFDqdmn4vGYYNpHb66oTpZy6lFn1f6BydQ7o2J7Sa84v0FNrJiPqJJ/A+pioqJ9sBISwtsHDjDalEzU/srKknySOl25cxNFEJQXN+mZBupv0BMTs/Koo1ELfH+O0dwFf7+xq/ihDpGJsgShmctqO6N7vieS0nGVMaW6ScRwEaT9xahybkXlB6WEweb6BJcA0Rog+EzSkm2IRwHAeo8j4aitESxGGwSDlg7Kc8eXYSBgu9uFWN5Jo/+y2j7//b//hfnXzymcc6e5YvA0+S8tWWJzinoqJ8GV7nixnN7hMP3XGHHY1Gq2+791+8m8n6MXrLe37///nX3/1L/9u/vnPealTFNNPIa1+5zGvuKPBNDVjUgKsNupJUckOpaH8es6eDyBSsR3flGC5GikZ3EPekLcUQLdV4Ct7nDbp8c9InJ1VrsjMqoJ0JRTRrNhAVbUjJYx4rzMBNmkyt3N25zUlVkT3kjNBodsmvPG0ztt2eSW8jjUaEiESPDQHZrZzHDpbo2UdM2lIwYhBnQDyCQ03BZNoh4AhqcDLPlip+z7INS/ut9VOawV5bXnP8V152zfGn2Om/tBXy5/UkX+x8OUajAIPBYLrN9iOTldVzB65d3n95u3pnjYtDXwcxwrRRxiEYtAARPIpVwWoJ6lEiRWOJT2wyNp6wGJk7vhc1ftalVfLwMmOoyX0WUc3DywSbEGlznVyuOoO4vLGQMfLeaGrHh7y3HckzHQs2za6UnbRkJ1S2H7p9TzHvYGXnJs995XfKaVLobXMtlR0ty7bio31hzZ3tWS0xC/U640GOiOsQwpRmsyI6yyc+c5nHz1e4jmM8VY58493Vt//0O37/9DMXLiBqF645dhI4dfbs2e7c3JwuLi6On/02v5LzBY1GRPzu/9cEGK7mmZcteyYCe7sHDi50bzphJFTGGYHphNCvgG4KEC4NC5M7z5KAGrETKBtPbRwSy4w1zjDNGPN2yQ7NqrR2ERvq8+dTd9YkNC0C4gxaGKSeYOfmEZuE03v9efzmEN0YpgZEI8SmwsY0hFSJaaYjZnazcqC/AhVnrN2FqIs7l372pdyxlgSc1+kQKYTd86ZIROpJqsTi7p6VECdNglSYVqXFohMoTJeiNbamS4wTZNpgu44mljoa19FhdbtuzKC3d/XW7/3Bv3WbyENtjnXqmbt7x44dC2SyxWd3d7+S8+V4mvS506WyR4/eNgSeuOst3/vjd7zxGw/Vvu5EX8mha2/c8/Qv/vOf/Mgf/ery3j7amzMyP9eh3+3OcNUqPsX7WmEI/swIbxpwFukr5XzxuVUSYIzi6inh7Bkkptb7rJeZ13xDF3rHDkLhZlCO0gg+emwAnXh2aBkU8eC3GkTdLDVpPcDObnWWIsqew9h2/KA5yU2rPFKkENhBiZcvEbdXrmgUti2Bol0r2YVQml7aIK5NZ6MTUUNoCjbPNHRsietZCmOoxvP42MHEObalkVGntLHosRkNC2q6gPzuP/2ng9vedF3cOkM4duzYjmV+kabdl3q+LKPZ3cdR1R5QX3PrnfcZ6zQG376hfVum++OXV6rlqY3qSpH5XqBTZr5ajSnmiNLUNfuOlizR4L0Ha/FLSnH7XqScZWk7xU6GSNhWbbYVRlfQkAwk5M6z0OYpMXVpTV49uYIIQZJ63aUhdpyMImqCpaYfzQZDClMz9Rhr0/sxmjuxAXOgpNzbQ1QpNGI1IITci2nbCqkClGgTQq+F3aqhCAZTJ4+nsUGw1JuG83+6SZho4pApBpy9XDFsYMwGB+7+7rXXXvfKTw/rSQ9bDhaPXPOHwNnb/tyfi8fSSm34cu/xl3K+ml84Bcz999/vPv4nH+Pkfb9gHztt7bf9hb9QQoHYDlHSknldR5rKIyKUTiht2VaLGFNQujKxQkXD1DcY6WbDInkEQ8ppZoAiZonsrGqOETSRL+JT/2ImsJGbYMY34NPchhhSkIkgKjhN4Sdh5sKsEk/w1JQ7tZrbiSoBcmmXsDFBmIlpGMlrjm2rIL9lWgiEQVxBW2GhBicd0Nx91gK1FpEOHekQBCQYGikY1hWXxxqmhbXX33jrB+/+8b/zLhIWqgBGQJNpz76gZ9FZzY4nQWSeUxDsuc5XbDTZ64T8D6oamt/+7QJoZDDnzdJejG8IVog0iRZelcLmZzeDuZpQMt4q8SFpaxc9CJcbIp5W8KFthu0mYs5vYpZ3qFVMGSE0TJ+5NKtirCTkMo0nhphs0ZncHzJpqp6TUS8CiwXS76SKK30w2vVdafe+0mWfJVpCxPRcGrjqDkw85pC5u84TJPWCVkcYv7OFabY80nQAlxL8YLHRIbbEW4NxBcGUBFvjHfiyz3A09UD50T/4A3ftNdd4WVjoHj58uOHLT3S/rLD1vLmue++Ft97lLVCdHdabHz09pkcS6AghEIPH1pHXH+5x/XymuzBw8vQ28VTqpQwWLK/sL9E8uparGZ9xKW3nxWRcTP6kkjrIVWhg0TC4ZgHEU1Q7LYfZQEV2nnhtw0TOY9BMZWbAzBvMYosbZtYHanfAdzYMSEl93iiIHdAiEETS7nkuta+8H2nAW6+OqB/boBNsCoe2YLwW2b6Y9LNizCg72+NPL8CTl2vERbzUbFSB7VqZuIrFjek6MD29tjZ5/Td/c/uCeTwwMxzhub2OksUyvjAnzueeL2o02mrepGN277/s/p6PfOQjnT/444ftXW99a/PU2pZ+anNCxwg+U7KKQNE0HG/6XBsiXgMxGJQiP9EZHhmhzCFB6SQxOmmvRPY0bV2atz5NhER5Z1FCXtttJ8jtXhJ5WJp/1kKcQNwImOjyJDskQLvPk+xdwG5FIez2NJKaharEwmCP7EP6Bpv3w8XGWW6189ynJqPxQtEIZUzge4tha61m+2yNy4t0IXqaboeHNwIfXq0wLtD4BH1VgZqGE5OJAN0HH3zQ33nnnRw/frxJH44kgpBONXvxKzcMdlvKFVXyFztfiqdpM8fcPbtyiKWqxcmTJ+0b3vCG8g1veEMXqIui6GxtjZgvSrw26Qk2pFygMNhuQVM3iC3y/AViDHR7DtfdC7HIF1gh1LlbmyCTiAGfezWxvaMKUuRENeGTZ+Ejd1rSXKyl4TBgHM3GlObskK4pM+A6GcyMVMjY5IUytBNjdn/0PDzVRO/RS0xXKlk22gdMtDtXEEgJVIGUC5ieQO0SYYEUBDNEywrKfk74DaY3jw8jpnUadKqPhJjC3tRHer1+AYzvvfdeA1SXLl3qHUjou3rXGOA5DWL3mODLLcO/aCzLCVPbVLBtwpQ9UPfChQty6NCh3j/4iZ/4Nw996v6be2Uhy2Z62817pHRxgmatxhA9Vg316fOwvo0pysTnkt9FVI8zysJ8WgVuFOadcnw/dCVtKTpXIET27+/SKRIkUyQS1NMsWTpH54GQhU6ZTdNRRWyLASaFGLGEczXx4ohCbJo0iULfQb/dFdrBsqQf1SufTyJYYdqH/h2HMfOSJvPBUJ3fxIzjbFdLM09v2e3y+EPCx/54ndJaNDNxjNYbtrdqysIh1mCMYxotYWkBt2+BppkSQqDxgdqjwXaknrvm9KWq+Kg4ypff+eoH/+bf++l/ur6+rsvLyxPgc/S0n6/zpXiaXZnflQtUly9fdo888kg8dOjQ3BOPPvRnP/qHv9/XBr7rTTfyI3/z+9DhKcQk4XBiDeUi/+bnNvjQY6t05krwGYApOTmOES42aWGhadjvAn1ZZKAVIgZDjdAwt2Aoigx8MgAGRh7/9EZyi7sdQjueuCLHyEv9U4tVh0ay4luEsSeOdbbduYOEy78n7qS1apRAoJmD2HhEXCrTvSVcmGI2YqrWMrQVCejAc/phw+/cv4Xrl7O36AN4TXBVJaAmMBoO+bHvvIM/+4474fKlBBcVhSYInYP8tb/5/mMf+diTx2yvxNniBuBnPvjBD9ZvfetbnxMH83ydL2o0z7LWK0LT3r1768ceeyzcfffdjTVmuyzLri0a7VpndbxFqLbTMC0j4k3RAeOZRI9vmjRDavMOTRIyqSmb+FnsXEG316MTDGpsgi1KgSnnMN2YRNOzJ7Bux5PsPN6pXT/7evpAO//vBPrSdp7SF01Iks7k0nm30c0en/ZrkUIbolFc0YMil9KmZFDMgQ2JE1ahiAGiB9fHmMS2GdRQ+ZoI1J6sKhOSaq61TGsYbm4SN1ZoRiuU2s9i8h78FJGozmhtsE6bsAJUe2K0PIca3PN5vtrqSY4dO2aAOYWyCd6IQYdVzenTY7QSjAPBYW1BsRB45Wtuor9/EWcl0aVqnkB7ZTqqmY5rGg9rQ2Hz/AqPbjQUjUclIMbgjLBxSul3W4AUIOAKm9x6i0cB8AEfNRMXyawtgjGJWowMu8izpRjTwl9mekwXSJTCyswo27VXjZEmNgQ1TIeW/qcCbs6ADRQmEM+UyCigknWdghIaT4hwcS2yPN/h5tuP0l8wNE1D3UAd8ochYMXiA1x//QLEgOvOszWGra0KVaHoR6aNiKo4IJOmEdyhQw6wqvo1M5wvpXqS9sV3/3f71wcOHMhAADWKUpQFFy+v8eu//ifE6YhowFAgoiztF/7iX/tu3tTJW5Ptk5w7s2xtwngKpmR1u8ff+3/8Ch86tUXZbhIIWAzx6eHMg6S5Xl4ca3MQ22btkoFc5F3v5E2ERLzkRGYDyZacMmrmh8plthXB2YQLSuOpRKpkBOqQPGM00PzhahoxGEOnMJSZZqQOyrQJ1CEQ1KS8WizDuuEvf8sreNU3HYOtNWburIXDRpsS71hRTzYpe4s8dv8zfOQjTyCmg7oFzp1fwdmi1cU0QJxMJm3JDTusDzNf+XwY0pfiaYzuIMItOwpjCoQsZzhK4T8JSRSui+su04QiLc8BMQScA+oR+PV8B9JFUk3j/+loDVNXOFMS6xoxEMselQi+AZHM+t1NOk8mtj0cnSW/IrIz0dmFdUnLJDGPqTJGhkjUxGEl4lJJLylXQjWnMIEm/31K2w3WgtGAKVqsr9IlNQGNsUhQ6hBx1mKlYKoVlc3kCSbpEKj3NHVFrDbRehuR1LsyKkho320yZ2Nc6hqbDs7MI25ANH1iFLxGjBTkmsKvrKy099RkcFWOZ7N79mWV1891vqqOsO5wlo1BRtaYpdYdtfT0Kb9IulEhFGyukiCJZJvJ1Y11Ssd0kCIgxtLtDijLDtuVZ64ruF6kiYGgiWbNiUlgKJHsOdLr5RKPGdcLaegYYlrM15zIJviNRSiSVoF4jEm3KTTpNUJMWBxrLBprLDZ5ktJgbCBGn72C5sW1tPFgnaVT9hEs0+ioR9sMJxWS8zJjLdW0wTiHEUskPQTWkIgbsx46MRJESPBiS4yJ4CMqeU6WQGQhJrQtYDh9Gq5s3FU8z0nxV5vTtEYzQXTc6nsn0SlmFYuiOGvYWKv5pf/yx0iWGFTxWAMET6/n+Z63vZZ+F3COs+cvsTGcEAO854fewk23LtGMt1PTK0ScS/vRJnd6jUmhRlXzwhhpbaWFRMZIDKlT6IOn7M7zO7/zWe7/yOO89jU38S1vvRNknHAtWcom+kA0EWe6fPbDj3PqsRVEhJfdfpRbX30jsdkmapJWzlgvFKXs7+E//acP89Bjq9TU3P6KGzn+snk2L6/S1GmBjRg4sF+gmkBIq7uhUVZPrYIv8N6wtT1m6hsaDyIdLl72FLaHj5LY0nN/Omoktgtc6SjM5Hael5C0+3xFRtNiSkVkF0RQtM0dgkZ8WgyZofAVg1GLb8rk+pXUvLMJzRaqCeoDxAZMj0vrQzaqSFcUVw2Z95bKr9HdN09SIdX2ZUmY4xZ3kT1w2wBq+yxZixsR8AKDErTi4vkttjY32Ls/Q05ckQZWIiSWbQXbZd/DhstFwKIsDhqWDgJT3fm9KhB8YiQ3gWdWN3l4ZUiMDW/+jtv4vr/6Zli9kIilQwKR0VToeJRDtKAB/Bi0FpqgjEZK1RiaIOAMdSB1rGOSRNzZrJgVuKZ7/LhwFVdPoqru3nvvjUBhrHGJul2ya4c20O500SPEkNZbxMzWSoyAsSBYrO2B6yKmQ9UEXMexcvoiT40vUIchx193O64lmTYJ0ZcIEXcaee0spS2akrOGNGZIBEAm074FhbqOhK0RyjSBxiTMYAwJs1swHjZEUh+m8pBYKjtJ9bclZAwB0QavHYaTwGQSCBFWL64T184Tt9fTNDu9u/RvyUAy4/L6SkEjXSYxUGuHSYxMa4/WwngKdZBZXycEUuhPybkF5Omnn37OtZPn83xVRgMUe/bsicAc0FGNEVNQhci48pgmYqxL+0e5KGi5UgCMTQZjxYB2eOBT5+kWDUV/gyceGxNiEjD1XmiakiZ6Ljx9GVfYPBsCRClKw+KefrrHIaT9n8zcIHldxszKH0OMgbLpEH3EK/g6Uq8O0WYr5TkZZ2xM4ui1pXD27AanL0+IIWCf2aJ//zm2t7YYTgObY08doKoa6sZzedtz4JoF3nLzHgTPHa/cj6DYost4s6Ie1lhxNCEQQpN7RJbgHdtTy2ceeYaqETQK6+MpTR2J0aTcpUk7WqFomDapxxNjTOpKYLrdbrsheXV5mpxgeaD7pje9SYC5elovDsfBhCKw0jE8cmFIGI+wseHGI3uY73bwajOnikGDpyws890SQ8RIh0sXaiyBsudZX6vxCiGkCxbVEpqSSye303oM5MvisbZhcOsRLHWanqtNOYbmaktS4ihiiGJoQpNo8ZtAFpTFRUnr6bnzm3BWkeAUI5HtccPp9QkuGnrnpkyHjzMcjriwqTx6aiXlGeIIWNa3xvy9n3oLf+at18F0BEAcb6XRwGjKeGWIkQ4hZEJLcQkcZi1BO6xt1Kjto2qoKocPpJzH1/R6jm5pCWUvV1hJQNYa2wEWf+mXfmntPe95j1XVAjJ1TqqYhLx++1VZDF+dp1FABoOBBSYvf/WdvzfodK+ZjDYPfeiPP3jsTx45ryE0sq9vuOn6I/hQoTF1doMqdTWlcD06rguJXJ+yLLBEumWfbtfPoJXGlSQmiSLtebc1tVpEk9EYehS2g9eA9zobVrZpTJIjVApjcNLDlAtgiuTm1WKLPiY0CdYZUwWHkSwbVICWqOmiziVhUWMZzBXMCwyfuEhZ9IhCSqAVQj0ibq8RxkOsKTAkcBXRAWntRK3Ba8m4Moy3KjwN42nAlkUGYxliCAQfEdNgdMLNx45x4MACI+1S/NEjyatKi2VGDhw4sJv1ob1PV2QJX+35qvE0+2+9VYDwDXd/0/13v/4Npx55+KHXfOhDHz12bnOYeiIVVFPP4mKX2gem04Zp3dBUE1joJr6VaHLjbAfMba3NovI2MSSEmMQlhJkkYWrUGSQYnj5zGWcMTUjwAdGM4JfEk2WsSaVuE/FBKFcLzq15gji2pp7Tl6boaIQaO0PqtXy/Um4zroVho0Qi5TCyWgVqH6lj5Jbbj7F30WGsMDdXoj5y3aEBUivUBWuXtgi1IlLQTD2QeJet6/DEqcs88OgF1PbwmXVi794By/MdJpMRMQSKTpeicDjpsbBgMDrFYFKJrgYjkRBiAKb33HNPK4sMybs8L2Dy3eerqZ7shQsX4tNNE99w7Nj8z/3sz/yDT3/4I8Sm5mDf8D1vfKVEX+O8Mhxu8/QFD9aw2LNcd3AJGzqUZckkKFYKrCS8LTGvbEhaEAuauonBZMC/JGTljABCBCjYHOesV5KofEspMqORlqR68sz5bTaHnt4Azq5Podthc1rx5MnLiJ9A5ueNQQgacQScm3BpOOXxC2s0WvDEypCqqqmayOJA+C//n7/AdUcqNGS4prHE6RhGU5qRp9pqEO+I6tPg1TgiEWsd2+OGrVGkHCRF39BMWJ4reOUtB/BhhBhH2Z3De7i8PsI3DdE3OONwThATErNYIrGpyGGIK8vv5/V8NZ7GNE0TqyefbDh2bDodbg+r8ahnJXLr0UP2p3/wjXTtGmb5IP/2P32Iv/dfPskQeNmc5cC+RZg2jKsKuzlCY6TfcRy/9gClxKQdYEqCmgTBLMrU9Euo8bbu2OVzc/lFbuq1f5MddSY6Q7Fsj2oub9fM0dAEqEKaD5Vln5A7vojFlhZHkps2pk+tK1TRcnlrjCtMcndB8CGiOkFDhR9PkJCS9AT3MYy3awwl4roYHFEtTYBpUzEd1VTeMhgMcIVixRNMTb8jlCWY6PBB2Noe0lSRyXiahEmiYF2Bs262+66oB6oHH3ywePvb3/5Vd32/0Pmqw1PWAyqMMSbEaK0zOhxOWDl3hsNLE7Qa8q2vO8pwojx2YQRNZG27YdAbUBoQl5TiGmPw3mGoGVcNl9Y22Z7UNNHwzLlVZI+hXzo6pdtBOsSdh0h362y2TcXYbhBkHHDuQItCCJ4YUhhLAC8I3mNtkV7z4ohRHbBGsa7h7OqU5QXHn3/Hn2HQ9Yn908PyguXAnpJYRTZXRogmFZkQIjFkQpFoEes4eXaDU2fW8B6m00DtPZiCsjTc/rLDLC04fFVjrOXy2ohoCj774EmG45qlhXmOHtmHaMRIngVknLO0QzGwR44ccV9sF/urPV+N0cSiKIqtra0GsJr3OzQqTR0ZNwK2C37K9Xv7/N/fdRvSXeQjD2zz7r/3X+kuzNErBWsNTR040Cu5bt8rCHVFQ8X5S+uMqpomCJc2xizYEhaEoizTpDkm1ZPExq07hgTMsl+NV3BExqgpv8mbCkri7DNid+aFMTIJkV/7Hw9xdmNKUSbm7+1x4MYbFvihd72cXn+cBq4kofS4PWHz/JDheoOzjohJA0dxGFugBmw5x7gZcmltChT4BjAW1ZrSTti/53qc9WxNA02tTCce6ZRsTxzTCnreEdUg2hCRRPCdx/ZeA0VhC6C/vLzcsNMNzhdj1rmXF2NZrn1lVdVw6NCh7qFDhxqgT9Q0HZDUpBvVgpc+tigJEpgOV+hJzbkLl7lUBczKZrpPRggC04UudTXFxYCYgqLIWiTW0O/16XY7VE3NcDRlcXERJXmKoHEHIpEft6iG2FKUaA45Od8RzRIU7eRbwLqSotOFMMIaRx06eDVMGqhJCXEVIsOtIcONdbpaE5qIUQPR4CvPcLvGmgLRNPQ0YhlNA5ujKoVBv8LmVo21JWVR0N9T0C0MzkG/owwGXTY3tlhZ2cZIQVE68ClP0uixLRrRuMRB3OKdVfEhQtZ6fPvb3z7KOWf7DDl2hsy7DegrPl9VeLp8+TIXLlzgxIkTVhL/FkEVLR0PP7nC+fOeTum54+XXcXD/XjCBO27dwz/6oTdxYWPI9iRwYXXCxz57EoDtYBHbzRuMCUQegxBjJv4Rw7QBO60Rjfgm4GNEJOSqq31nKYcZ9LupL6SCBqUJWXA9AT2oo7LdRC4MKx5frfETKAphWFfcfssRbr4lYE3u2Rjl0J4OfmPMxrAmNOnFgkJTexIywRA1pP28smBlbZv7HzgN0gdkNqA0TDhx2zXsXe7lQWjipxkOR2xvD3GuR+kNxtUcPjjAGpibn6MOnuGoxkhB4wK1Tw9F6nxbC/R//Md/fMSVYLkWZP6F+Fm+rPPlwD2f/d8ALC8vO6DCmCh5aGiKklHj2Lw4RLRmfqlC7QBHxbUHCt7zjhvTx3A9Ll2q+al/tsGHHhryX37vU8w5uPOWA6izlC5jVzTRr0YB0ymoq5ihC5mCI7Z4mZSzqAHVSDfmSQNpYj2ta1oNK9WENr24MWWjusjjZy7nbQPHdDzkX/3TP88bv34Zhttg0k4TTeTSY2cZjXckfCKS8yYzg2qohkwF2yGaPq4YEJqaEGrm5wz7lvuUbkrTVBA9QZNWea9fcPjIcvJ8Dooi5W/BN6gtOH95ysOPnUUo8a5HXTfZCJUMxm7e/OY37wb/zwaWX/aeyhc4Xw7cU3kO17a+vu6PHDkSIPqisNEJao21HoiupGTAZx9Z4dGnLjGwDV//hhvZF6agY2IIzNHjx//SN/D4P/pDPn1mEwss7+2xd98+bOHoEOn0urh+h5CnwTGEjANO6rBpPmFnbzGqIlHwPo2ejUKtjsuNZZ2CoVFsEJroqBvFmJqtJmQYRKSZwHS6AdESqlWsKQELdWIQxaYNTSGvGWvGTs1IZwNRPYGastMw36uYH3Q5fOgQe5Y6dEsh+AkSDTPEmCj7l/sc3LvQFoIolpVL22xP02pxUxs8JRGbDA2JGAkiBh98A4TFxcUZc9Pu7u/z0Qluz1fVEd67d284efJkGisXxfzUe4jKVlUTXD81q6zLsyOl8YYHHttkzxLccN0+luYcpQm8bM7xj/+vb+aZC2MiwiMnt/nV330A0+kR/ZQ/fXqNU6sdLHB4wXHTkTlCSNw3kLldMtxOyENvVYbjERoChXWc2qj4Pz74OJtNypOstfiq4S+/83XcdKxLPZrMynNR4aajC1QbSpj0sa2hNgHfxES1mpPQnauhsyxCTEFsPEcPDDi472acFbqloxClqaezRt/uY9SjvsZTgROqxuDjgCdOb7OyuomKpfIW05lDbAcvBVPEVEgZEMS5eSBcvHjxq7ilX9r5akvusLBwlwHWb7vz1e/v9xeunRsM7MbKmVt/7Y8e6JYmsHe+y6tfdoxuDARX8PjpbXh6zGNPbrFnqUuvmHLXnUe467aSr3v5HCzv548/sMrPve9PEKYoyqmPP44l+dy33HmM2286TL29ibhkNCEk77KrfELFYsouJqaKKwyHnFv3DLF0SkFoKGPDd/2Z23jta5fRtdU0/4kCpuTsE89w/pGANX2MKlFrQoyJqXQGFvpCHl/pWohl6hnFpqImFQmYluh65w2rtRhTggq21+ehp5/ikScex/b24QYH0Qh1DX/64NMMG9VQOHnlG9/0kOsvPtLpd3u3nLj904D/5m/+Zr3//vvlrrvu0ueA5z4v56tB7kVgmt/YSqfbfdt0MpkDuj/1t/7n3/qd373vtaUQr1nqm5cdO8zGeI09i/P0uj2iONaGNavrm3TKmlfetQdxkaYeIWsXObpX+NHvuJ3L44rN0YSLl6dsjSu2Rg2blfLEypgODusEfGCpV6DS5OUDBSOsjyN/8umTBGNxpqSpA4f3LhAN9LsZfYdHqxXClhImI4guQV38hDjx2JjWb5KGrMFJYnWIkpp3SQA9JcFWdmxWJW1rpsQpd61zWZ+lXZnR45Koa7fHwpkLaygGzJBLa4FYLvPYuQkb22t0ugXbDXz8sbNsVT7sO7zfvevH3/If3vPev/HPppNJAfh7771X7r33XnvkyJG2A1HmvbU6/78+m3PoKzlfdXOvpRO99957CxGpVNVPqmns9pL+ZNFxDAY9tFhIPZUoiBSYosAUPZQpDzx8keM37GVpcYkiwg1H4e//nW+AkKbcw3HF1vaE89tz/Mj/8iv8k1/5IPP9guAj+zqGH/ne17KnW+K9J8RUItfG8OFHzzMWx/ZmzXu+//X87P/rexlvXaBbFnScQSRSlgn4ZTvzXHrmUlrrjgYJRfYlIV9vA+LYGlZsbo8Riezfv7wrl3rOi7PL+e0aoubT6mEVzjIe1Tzy6FmwHVSEIEJFn0888BTPXB7RLaEJQFGkbrXrsnp5vaimU/MzP/Mz5cLCAvfee6/fzf6grTbA81Bm7z7PGwHAu9/97hZ0XllMba1FQ1BVTcM22ydJ6kS2t0YtwwbWRB546BJPPnqO5bkui/OG17zuJuY0kTBbqwx0yOIeh5jAdDzmQqWsVmln2xYDntyoWS2T5nWIAWstK8OK0TTSGE8FHDk8YHl/zYJMiXVFM0llej0xYB0xBKpJkzh4KRKrqBik6KBq0aD4COcurbK6ts2gX7Bv/z7aOkG1JW1s52HPdbLWVM500/pUTJifooDuAkV3kconutnSDnBlh46d0LUWY6FWxaFoqOh1uyASv/u7v9seP35851WS2Hn7JvxVAfd89mkBzA899JB0ul39n3/kh6bOKOSSOfpWhAKaJrCyus7UJ8W2wgjHb7yeWiKXx4GNcQWfWmFpsWBpzuFcZP+eBVxpidU23/m667k0dNiu5ZHTq5xdGfK//5+fnMEfVUFDZN+gyw9816vpDxI2+PUn5tGtbWgMly9sMBmBMXkjEhINiZg86VNs0cGWAx57/DTPnLlE4RwH9u8lxoKi6NMpLdZmGSDd2R7gWfYiWdwrcQQWTIMwrTzepzGDGKEsLGvjyOMXtzi9vsnUJxq2pooc2LfEK248CCFwbnPKA0+ewRqLFcUVFKjyqU99anr8+PFAQlMmVoSvIRDrefM0OccxZaeDapxaY2ZkhrmLgUqkKC2HDh3AAz5GmqZhazgidgu6HUPpBjx2chMRT7cUrAkcObDI0rxw43X7+V9++HWApb+wh7////0w/+b998Ncn9g0uXcjTOrAdXsK/u6PfhNz3e0EyWxGhPE21iUyaYNBtCBkGR6rNjOXQ4iW1dUhvhlxeXOCGEuIEWsNvU7BZLRFWQzaERftXZpdi90YsVyOi1imteP+zz7D1nZNbDKPAVBYx6hRLqxV/PGD51L7VgSvyreeuJ6D847YWIbTFl+cGp82lXGs//7vq7z97fG5lG2/Fud5p9aKIRJVJpBb9VeA5FOPbH6uTAmhKxiOJ5w+c5Z1I+xZWmLP0hLGlTjby0SwcPrClPHY8LJb5tCwiYQRpS254XDBG27cy/L+OaxJ4OwYI/U0cO0eS7V9jo4PaeeqKImUxCgIJaqRqE2e4ZDQfnn1ZXO75qGHT7O1PeKOV76M17/m5dTTLYykTYb9+wsK18lQh7xCc0Xlxs72rxqcAVd2WV2bsHo5YLv70NKgMRBCnFGwdXsTFkpHk2disUnUsTEn48lCM/W9QBOCIsK5H/gB1X/37573e/n5zvP2Qqpq7r37bnPvfffxt9/7V01QSXhcbSGNO2Bv0QiSaMi6znD9NYcZTacMt0dMJzWuMGmzsexkyEPDSDt84FOrjLbHKIGN4SZ79+3j/f/h6xG/mXedDCEqoQlsbW4w2digXk9ApUhNUE8IAd+k7QERi3MdQDFRaGLC36yurkKsOXJoibkuhGoD4oQoBmuEwgqqTW7Ctl5mh3VApaAhU6Mg+CgE7TKqpjTa4ZNPXOLcxhYxJmKAGCPTxjOZVrz5rtvomzQiEiN0HDRBca6gcB6XJ9waFTG2ozHKfb/wC63UTiuE8TU9z6d1miPvfGdunYprfEz09iFdGJWAkPGwInm5UnBG6PQ6dG1BmEzwvmE6ikQxrF5c5+GnLxIlsXPWTaSu05hlaxr4n77+Rr7vLdfiRxcIMQ/yImgUqu0R1TQltRoh5M66YFExIAWnTl9mY3OMbxp85jhuqpr9e5Z4w+teTtmBQiI+VDv669relR2Co7RAk1RdiqLg/MqUTz98GkyX2TawKaibwNQUfOLxkzy5Pnk26T7LpWPfQpd5DWhUvCQQuYa0HWHSTCRPt8FaYwEz2dpqp7JfNtfMV3KeV5dWnjsXATUGrzHJ2LR9sMRfmNyqqOTeR2q8a4g4EY4dPkJAqJoKsQ5W1hg9eoZGk0RfHROCr7SSnrjYQAhYV4L0OXf6EvU4EEleRMQRYro1zpVEEmgqBGVUBU5dWKeaVMwvDBjMz7M436NTGPYsdemUhsZPE6vVDgkbkFlCyUNU1bzma/O2qKH2wtq2p9Pv5rAHodXX7nTYs7DI9jRS2Kzyq0lgbLlfYpsaHxL8odV/sgIdZ3HW7ORJ6fpawB1405vauv9r7mXgyzSaZ43cr9zce/BBs/fIEQNEVfHWmhn/TOJbTDdvhxhIZm2LqIGy1+XUpU0efPwclMkbDAYF3/GNt6L1lMKk9n9ZlpSFJQblZdcvMt3aJlQN1gSiT30gI4r3IecVStUIq+cuM6wC09pTVzVlx3HLy46yON9hrlfibJ6Nx0DjK0KoKIzJiL8dtM6Mvk1So85aiw9K41OVG6Sg0YZRBZ96+hyXK0WsoYmKD4HJpObw8gKvvOkIoZpk3QbJ4HDP4UXLoGMJAda3K4JYrAhFoexmUwGwSQlW67pu32Chqv4lkQhnYzLnP/QhgLqpw7qxhiQ4KzjXyYpqESvthMhcITJhnOHM2hYfeeQ8pmfZmgRe/7ID/MufuIdOdREjFvVZKF1M2uuONZdPn8+ZZ41IB9e1EDI+WD1IpKo8Dzz8FFW0OGdxRtm/r8/RA9cgTMB7vM8Igvxc2DaTld3PCVc8yxoFU5ScPHmeR55ewdqSKIa6gSY47n/saU5VCcPbak0pMNe1zLkF6ukUrEk5l6Rm47VH97A0b2gqZfT42SwkGbGqOEN6IFCsMRTOBcBvbGwkoPQOBOLqMZpd5NPPea6//nrpdDrxR/7iX9wsy1LrZkwwhgvjioGLtPx1KWzZ5H1FkAjzUTBR2du3lAPHooMDgwj1BjTbCB2quklsU8YlwfQY0+oIJVtTYXOrZmtrxPrWmMnWmCOH57j+un2Irdl/YJ5ef47+oMd8v2CuXxDqKSZrLCTDSKFkJmewCw7YyjyqSH4A8tDfCjUlw7rE2pJGFaSkmJtnftBjSaeUHUdhDc45ShH2zA+om4bCWpxVVBvA0ikCEsaEuqSuUqdaxNEKpRqRmSKNcxaDiWWnE//u3/k74Tu/8zu/pr2Z3efLDU+GZNFKWrzaPceIZVk6ay17lpdtbBrxPpj1yYRf+x8fpSNJDa3dCGy3BSwpNxh0LO/5gTfzV972KiIeY4Vux6O+ItClaqCJHcZVZGs4JQQhNAEfE4DpyVMXOH9xk+gLfGwwoWZxuYs1MN83fN0d12GMy+vAPsO04o4P0V2LibNnIxlKSzES1OKDTUKkmVxaiw5PX2q4/+QIU9RUdUMdYHs8ZX6hz589cSNoQ2ldzn0M4iP1eJuFecftN1+L1QY1kdIopTVIDMm70IbznYZXm5DblN9UTdNw9913tx3gQCI0et67wLvPl+tpIjsUo7u/rqShWFBV+cV/9++nL7/jVZOL507pufNn++Mm0hQOpwWqynA0wmCom0hGlAAwsJHbDiuT6RRjSzzK8PIGRENAsEWPy+s1H/jwZ4lmQKIwSSwM4kpUevTmHItzA3qFcmj/HBoabKLuBB92pHXaGzALQztFR8pbBM0rvRIFa7o8/NgpTp1bT4t3QMTSnV/iw58+y+9+6hTGWpqQmNA98Ooj+9nTcYSmRrVG80qtKjirGDzdIuJI/90CuGJwEJI+QkLlRRCZaX1boCwKYtARwNGjR9tdp4ZdYl9fq/N8N4QCYL7+O77t377rh//K//rP//5Pve9f/fOffYtGQvDRRlVCU/F1t93A3jlLVU1TYyxGCo3snXeMJlN8XYEEREqQOSIGr4kka307gp0H6aIx4ExMelHUaKy47fgN3HzdAfAjCoTgmxxiZCboQfpfZp5cNam+tScLXsxkCK2h1g7jpqRhAVf2aEKkioHJ1BFxdCU9/R2bqPJD4zEaMQQky++IybqVrkxeTlqygjbZblOovKhnskS1kBuIubEXkypMv98XVOmurjYcP/4VEUl/Jed5NZqWz+gzn/lM/OTH/uiHPvaxD77RN1NMEk5DVSij50fe/iZeeX2XqtrKAhIBZyw0Y3zwiOvhXMmTT17i1PltopQMpxWTqU+4WNsj+IZjh5e55eajRD/E2EjXOnodIdYbiAZ8HjrCjkN59hExM62lWQJjDBGh15/n0sqIP/3Mo0y1w+qo4OFTYxqZ0vjI9mibDh4TDW9+xU0zloogBgEWO55St5lbKJifm6PTKZlOA6fPr6E58c02MjOK2VZXayCZAFsyQYaqEvOH6ff7EWDrzJmZ3ADP80T7uc5XktPsLrmveIP33nuvBfxnPvnxd77vF//zP/vsxz+m+wc9Tlx/SHo2YV37pTBfjPDjEdY3iHFYccTYEKPDB0NdK0EsJy9MOXl2GynmSAKmLjFJxRrClOWFvRzeZ2gmMoOBxhgyFb5hRlBOazQ7T2HidClYuTxmWsW89SiEfGOqxhNkm8trY86tC6F0fPKJVX7rU0/OGLgXC8sdNxzgYL9gz8ARoyfGxM+HRpb7jttvOkDp0q6SMwWXfGL5tLagWzpckYa5gk1YZ+kQxNFYMqNpfr+QSD1DJBpHULCl6QF8aH1dTzCbbn/Nz1eS03zRs3JhRU49ddITVRdKW7zru97A3l4DTDEGOh3D5Y2Ks2dWKFwf75VJM2E8qamrhmkdmFSRgMN0llAxaPT4asjhQwscPbyPbgl7F0ua6RYSlZAVUj63fpDZH5J3hVRSSHFFj83hkJW1MUWnS4jQhMBoNGZ7XCG25MJ6xZn1hpopG3Vgaa7PdlVjVDClZTSJjE3g8HJEfU3hSkprEWBh3iSDCWnGFR1oDBgEZ0j9IcmGmifr5y5ucGp1iyRS5Oh2XVpVjnn5L7NtqQ+4wnYBzp0719Z5uQS8ikru7GnaOcfnRYH5UEthrFMfvEEJk20mzTZRPKqRpeU9TGOHBx5fBe2DgjcexCZvQlIzMSYt1BqNOOe57pr93HTtMvv2LoA2+cnWHYKI7LafM6636YtY6uCog4PaMfYFk+CoaiFEQbFsh8jEdCg6fT579gl+/+HTAByb77GvVzIdT1AjTEaeB0cX0aN7+I5vuoturBLRVjNlrgSLR8MUkYglr0BaAaM4Z1icHyCaBGOTOVvGtWd9a4yxHQa9rP+UE2Fm87u0LlTaQq21nDhxYnc98TU/X647U5IVP2e2dff117ufBt8xhVGfOIJDo0yqGhs8QYUYHdNQE62h7C8zmoTEiJmFNUKK7jiniVNOPYQpC4OSV73iJqwOqSfDPJLQNuQjWWVOxV+Zv+SImuCZhspbPv7Jx9kaeogFtVfqROCFFH0eOnOZ8xsTIoYmwMW1Db7uxiMsdQp6pqJXWF55dBEKiyu7PHNuk/Orm/zGBz/LfCmcP3+ZfXMFP/Ctt2ObiiiZY0+zOLwGoq/oL/Tod7uJ1EhAZvrbiXnLipvdHIW8etvmPYmTBkzw3herjzzSMng2cIUY+9fkfCXNved0faoqP//DP5xIykTK4JPIVxRlbWvE1DRcXNlkOK7BOpoIqEtkQzFS2rzAT0CkQWON9zV33XkbB/bMoX6M+mHu4ZgdYQxSZZL6LKQ5zkyxbacqiZpU57zpM/UlPhZ0uwOIAatC9BEZzPPU6mnuf+bSDCPTAb7xjuNcu1QwKGsO7+njrDCcTLBFl0/YCRcvTPiTB54CgUrhNdfuY7A4Rxz7NHXPUsrGODo9x76lAYcPLOIKk1jaJX8SjQkq0Qp/6E5oTZ+HWetIFWzhRoCR/fvboPw5eebX4jyfiZM79j3fY9x//I+UvV63JfjxBmrTBW/ZqoYMp62CrGCMUjqTSKAFrBGsUeYHjvl+Qb+c48j+kqUFR6wdGn26MjFkQ0lTXzVJb5scPTXPtaRl3RJHE+Azn32YS2sVTVzg0gQunFvLlRIJX2PGDKeeY4tz9DoODYGuA5oJzaRmbt7ymjuvYWm+xMdEnvTaV17DD37Pm3jo8XN88qHTnF4ZQoDf+diTBD9FYrqfziUK/FBHbj68zPLiHIQplkRTm4adidfYGGmnGWT2S2IMGUahuXEtWGOmgFZV5fkCEeD5Ps+n0QTvfdHpdBhXk9761ibRWC5sVPza/3k/J647lFv2ieXJGsHYNIQkr86GpuLA/g5vfPVNdMuIM4r3FfV4MxH4tK9kADQtw+cksZ0biXEESupaaXyk8ZFpPWFce1a3YH1bsT3Lg+dX+YMHnpl1wtqKaN7Ad77pFRxa7NFMxtTNBItntH6Z8sA+5rqGaryedqeisrfvsA6uec1evvnr9uL6S7z/D5/m3n//B3T7ZRpIGs34c4OMG/7yd93BjbEmVpP0+SGNH1qMj7E4SZoSRJ8SeEm4Yc3yh+IEH6IHfAihzWck06ZdPR3hL3L02muvleFw6P7bL/3v577+G76h/qP7PmCnTc2pC5e55boj9GymohdwRaKPt9am4ZsYQlOzNCjplYHQjGkSJdWMdXUHWimEEFPcLxxIJnFO2AMeeOhJTp2+lLqvtsP6ODKshUlQqqbATmuqRtnbLTPkIM10iJFSlA4Npppww6FlDh44QmEj+Iqjh+bodbtMQw0xNZ8EiL5OpNga6ItlrmhSVtrUWMlkTJogo4VT5pcWsP0urlPO9sodjigOMRt0S0fpOjiTWwN6ZcSRLLkcNG6LMfETH/+4HDt2bOfvr6ac5oscueOOOyabm5uL3/fOP/+/3fXKE93vf9s9//CZkydjOegaY4Rux9ArC6w1FKWdAYsEQesJWo3pdOYxNrFY5l+bcqOYJuPWFlhb5sjkeOLpM4yngSgG76FqAivrm4zrIhmNK/ngZ0/z+PkNxKa+h/cNr7z5KD/w5jvx9ZjCFYhJKrUxJnKhpfkBC3NdykLod7sMBks0RD798Hl6RWRpLonTpxlapDvo0CkHTCaBO2/Zxz/+kTfQaKQOgck0Mp4EmmhY3274xANP8egzHYICqjPCxmsOLHJwvsS6MZByG20rac1zKwO+8eqbOjo1EVUWFhYCzLDBVzUl7OccEYmf+tSn6jvuuCM8c/rsBZXkEXxU5hcGLA8yT5wAojn3SK3+uTnDK1/9CuZ6Sow1RadD1JCqpMyVG6XDuZUh65trTOtI00QuXlpP+9hFiSv6qBgaGUAXiIq6Ltt1ZNN7iuBBTKKvj57lnlBrxNiAtUoMgSbmuZOHixfWOHX6YuKbkcRTU09H3HjNHk7cfICmrhFj8N5jxzXoNoO5Htdde4Sbr1vEOk3LdTHQ+IZuf5EPPzjkPX/rv1DZJIEYMxh+XAe+4RXXcP0bXkZ3PMWaTsIhiSAacZ0utgwEr+zdv99ee/0NlPO9VYBMltm04hkvGU/TZu39ft8bY6vf+61fW+l0OzgjdDuOubkuTuoMXmol/or0pMbA/KDLgQPzSBgTo2E4CfhoIWrWKoA6NDz8+ErqY7iC4BXj+rheyagOPPToeSbpmcOHBPU3Iix0La+57iCd0mHLEkvk8HKXiKfb7YFG6mY6a5qVpuHYocMsLHRZ355y/sKQ0GoSmMD2FDYnBRJ7dLoFnYEj+poYa5oAly5vIaHB2EjHKr2eARokTAmjEYeXu9Rq8F4zszv40uCbyKNnh2xuNDjXzqKSEdvScOryMPaW95if/Ol/9J+P3Hjsv+85cORPchfY53vZpmZXN33as09RFKIaKawddTuJvbPsFJSlQ0KFoklltj3S0n8ZfHQYM8+ltS0+/vEHwXaTyLumklrEYF1Jv7eEEvFOaZpAxLI+DXzgM8+wTZrRtLyoXeCeb3wl1yz3Cb7J7OhJzlmzFubCQFhenEclYi30O5Ybju1jblCwsd0QqzGjcUUTlV4BW9vbfORPH6ff6VEUUJRw83WHmB/0aZoJq6vbOXFXnFYcPLSIMZaqnnDtvpKf/V++K1HXZyB85Wvm9uznV3/zM/ynX/8Tev0OSX9KZzhiEfAxsP+66zl8yw2/9o13f8v7/8f/+B/uxhtvbKGenq/BNuVznecNudeu554+fVoAXFHkSVsLaoq7OrW7kXAR50ouXZ7wgQ8/iDUFVe1pGBCjA1MmejMp2K4D1ZTE9RIThXyIinGGkYf5QQ8bYp4Opys5sInFppmOibHiwN4BwU/TzpFThsNN9h07yBtfc5yqHiKSt619g68q5volr7vrRpqg+BgpXJenT6/z8U8/jo+C1A4ZKp3ONtccXqbf6WFdIESfZKVdwfawIWqFaqBTlhzb38GKQUwkxEhQw8Lekg8sRDoCZZoc5MGkYA04a6h8WhHa3txaUNXi/vvvL8jIgvzn1zw0wVdhNC1eOIelgoTnMEVRJHhS2bGJO9kHJ4igImJyy5ys9pYAVEbSnOXS5U2cLTHiQAoMQqOeqqmpVPjvH3uIM+sTTM4FJCPpvA/ccHCZP/uNryJWNUhMQqMkUFMvT/s6Fu6640bm+4at0YS6qpkM55nrG6rR5RQ2JdGvJWShI3qPSKAw0LUp3N10dMDexdupfMHDT57lwsUtTp+5zMrqBnuX+hw8sMT8XDIeb5TNacDaHqUVfDAMN2uMBIxtp/DKWrPCm++8huuP7Cdam96/GjaHntMX1om2x0cfeJLTwxpnrRRF0Xzqlz4l3DXbpnS8AF4Gnv/wJEVRWFU1jz/wgC4s7jGdhWVjyz64PmodwTc4G3M7PP+QCOoDvd6ARlIJ7evUg2k8eG+oxTJqlK2qmUnWWAQ1Qh0jo8mUxV4HKUlT45gE2m2GSWqsKE3NfF+Y69R0StBYYPbvRQiob7Cm/c3klr7OMBWqqQkXaSitcGivwxQdlhau5amTK5w+t8X2cMK5S4HV9QmDfpdBv4O10IQaa9L0u1soNx5dwklDp1vQ7XZxzqG1cmRPj2MHUphMmt6O86s16ytnsP15SiNI2pTxqsrWNVutkvEL0tRrz/NuNHv37lWgf/zmmx/5vne848d+8Id+pPepD37gnl/5b//1ddE38eBCx7z5ruMEX6cyOnPlxRgoTMGl0ZhHzqwmIQ4htdkjFGWXSd2w0HHcdHA/PWvIyHUi0O04/uhPHqRSxTmXVmasoTQWh3DjoXmO7SupvKEQlxbmjGJMwBIprEMiBGyuWCCoXoHoi7ndLxrxPqC+Zr7X5c4Th7n26F6eOr3KM2fXidEyGgdGoyGYSCvlEKPS68CePQcorIVK0Y0KqIhqETPFmqSNhSpl2eOZlQnnLnuWCmHSBJnWXjDFVFOp3eoevDSMZjfIfJfuUwCmAPf1euf/4g+++98D/U//6Sfe8Pil9ddFHxUWqaYRX9WoGnxMC6fGCrEQ1oeBDzx8mkQGv3MKoOeExV7BdfuXmJvJDxoiAW+FD5+9wOntepYEw86edW9wE8sLA373Aw9QGJOW2/yEm67fy6tvv5ZmOsQYSUaiLXtmkvdRki5Oi88JyGyqHnwD6lma63D78cOsrFxiPGlImOII0VLYDogDl1Zi7v/MM+1vIYaU18TMeSztNESVsjPHU5dGfOCTT9CdP69S9OXVr33txYMHDz4WQjCsrrZQiDYRfsmNEWBnCg733Wfe/mM/Jr/64INaVVPKbhf1iR7EeyFoQSNJVIKco8Qs9jkwQmOEUpjx/BbA3rkOi/2S4KfUNm1Sab55Gg375udBphnWmXSn1CTuvc1J5ORqoigrTBJFleBZOFhQS59oA+IM1rokcwzE0KB+N3b4c++K5OajhgZD5K47rofoqJqGoJEoPZ46ucr22CeNcgRny0zABGJC0nrIOJkkrZaeRy89JrFiu4H1tRGvuPN4/P/95m++S0Q+oysr8+zbV3HlzOmlZzS7vY+qcu/+/QATZ+3EOhubponTxpsnnjkj25MpJ9eGVGrTdkLeVPSN546brmFPv4d6T2HLROdOQAiJrNp7Gh+S9LGxGFWKEDlx5GCWJUwDTY2RgKGxBR978DEefKKh1+kg6tONChEtS5ppTSGeonB0e30sEbShMBW33XgkKbFIy3qe12OfdYwEConsW+xinENMj6BKtH3OXlhlfTvgbArDqjJj1AotwnRXjpemsBEbfRaal2jE0qiGyxfODHcp4LbOOHytF+R2n68lPFD5wAcA/PZw7FGMajQNytRYtiOsTBo2q0lOPRMqTYCXd0sO90uiWsAQfKDWBt/UECEGpQlKaIS+i/S7kkkFch8GUAy1VUJItCLOKlMf8HjUJFxcqDzboeDiqEDrmGSXzQRtamI1Ys9SwStuW8RoDaJYZ/CxSXT4OWy15AZKSxgZ8U1Dq8dgXEPPBZxOCJXPpXSLcLC4omjjEVm3F2MKrLO47gBWJ0wmjfE0BDVmfWPY33dY4tmzZ+ORI0cadgATL9j5mhmNiOhP/dRPxaIo9V/8zD85+W3f9h2P1ZNJdeHcMzecunR2LiraLa3Md5Narcw46ZSekzR/qtP+U1FAxxmsdOmUHVa2xqxsTAhROby3zytvPoT6ceKcMYmkOtDhmXMrbAynYJRbrznI8saYzdGUKNA0DWpLnjx9npX1LUpXYIgsdBzHj+2ntI5GAg88foHCKmVZYIwy6BfsX+4TQ53BYi6vnSTwVwKJJ3yyQcAHbr/lWq471jCpahofqX2NuIKV1QmXVsaILTKAPIArOL0y5qkzp2lsycLBw7ztnfecHk398NiNN009rKqq3H///c3Ro0e/pp3fz3tvv9Yv8FM/9VPm3nvvBdgLxHe//Z73//ZvvP/NIYRw/PAB+/rbb0CbcVoV0YSBIcQUmvBYF+l0Ogx6HUQi/d4cT53f4JFnLmIQbjo8z2tPHMU022mgJ4LaZDSPPnWW1c0JjSa+vCpYpk1IKD0U2+3zp0+c5unL2yl/UpgrDW981W0slDDoGJzxWBMZDAZUw3WOH93D6+66jaYeUpiC9Y11Cgv7lgYJ1G4M0WQdmLzc325GZsqh1KOyHZ54eo0HHr6EKfpJAlrBdOf40Kef5o8+86RugXzXt3+Lf//v/N63Ap/J9ytNMxNCr/k8l/1rer7m6PV7773XPP744/a3f/u3q/e+970L0+mkqyqIsSIaML5JouaaPK0xFqdKvzAc3LtMiFlWWpMCbmymSO6uogaJmkQtoqY9GRTxijUNNxzdx6H9kWkTGVeRM+c3qJopZVkmYdYQOLA4l6E4QpNV4e77xCPUMTLf77DQ7VAUhk5ZcGixpCgbLv3hp+n1SoxGtjcu87KbjiWAfPBYYxGTyAfKjqN0IDRJQzuWRFxSEC4NmDLBHEySi05QT4M4S6e0LKhinQ3A6q//+n9obtx7i3vF13/97rwxrV0Azwdr55d6XoiVBzl+/DiXLj2kQNW2glu9AmssUnaSOC2KtZaCSK9QrKlnwuxozLQeYWZA6beDMUKUTCJkdEY+PegVLMwlYY5hJVy6tIaRVsfAYpqGa5fnuHH/MlYsdfR4hEdPX+Cx82usjqasjqaICJUqrzqyl5cdKXnk5CVGEZYGlluPHSDaZU6vJpCUEVD1BF9z6Mh+Ds3PEf2ETnfAuQubPPr4SZwtwVqmXjAuq8qIIeT8SPLelETFilVgdPvt31B3u90WBzyDd+5chRfuvFCUW/bcuSc9EFzhjDEmbwk6OoXDGCicUBQl1hgcASEmWnsSU8LcIIUoVzrWxzUmJvRcAkJpEk+FDP+0CBENNT5UONehntTMz5UsLM7lWZiiIRBiohcZTdOoIgC3H9nD9QcOsFXVPH76PE1m7eoZYTRueOL8Jg+sbvKyvQOW5nqsXPgsvcKhqswt9JkfdBA8Y2+4uLYFBIpyyHDo2dgGDERSsmxtG5ZTJ9tJYqwQTZ/LGmm3fDl27Nizk17hBRod7D4vhNFEIKyvPxpJ7W+NkZD/oF1YNkYoTG7ztKuKxqYkUyPOWebm+5SdDv3eOOUJxmBsGiUIZFxtu6GYBqW5+5gaczFSOuXQ8oADe+dIFYsQ1PLJB59hUjUYZ+lKpFtGlkrHgZddk5giACsRJSTEIbAwP0DFMdaCyhdMplOOLfXpS4HGmouXx7CmiIHIiMJ2cL2FDIVPTcQYPC3tj5G0xx9j0JQVI5mjrfuTP/mT/lf/4T90HD/u2FHAhR2v84IZz9fcaHahyeQ97/l33pYd15tftJhom7LDxWmEOmJCYGkOSpu9hphMq5GA1V4aqjAF07C6VSX+u3YK1ZJBZkCTaUfcGWBu2rCBEgL4JhB9DfhMjy/M95TgU9XT+ICSAGBznSSWajL7J82Ea/YOmJ/rYl3BRx86gziHtQXT8ZByME8voevSloET1BisNeCgoZ6F25YOR0VpcEyqVLaHopDu0h5XiNCZ688D9p577uFkUcj1O/dMdnXiX9DzgjFCklvdf+Zbv/Vv3/mqV93em5+vR6PNt/7rn/3Z71xbWYs9xbz5zps4uNCDUM84YqRVjlufEv06QZVhlUXMNWLE4ooe5FFj1IjGnSZpGjSmPkqMSiDL7mRbk5xL3XTdfjTaGfEQmqRzLg8rnjy5ArZD1TSoRq7dMyDagmc2pnz60TUSu0z6uX17tug4Q11NktHbxBJRGFjoOmxMI5P2ivgYMGWHxy9s85HPPh21cObt73rnx971N+7+908+eVKvu+HaCrh4z2vuKbh+5k1aDacX5bxgRiMivO997wvv/rEf+726qu7rD+aa9/3yL+6JrvzWqdLYksJ0+84UHWYeN+ceWUoUWwoWpS8OMSX1dMpk6nnsmUuINpgY2btnnqU5h3pPq4wSaRFwmhGDuf0/Yy1SrAmIiTkpTY3WolCGEjFRZ9LOGoUQPIqhxHP9oEzT+/QpubS2xukLl2hiZie3BiIcXZzjG++8GeenzPJWkyhHbNlhUm2E9UndOIxzg8WPft873vWfgVCWZfxz7/wLc1w/S3abF7L7+1znBTOaGKMDuP3228v3ve99djwa6u/+1m+FhYVlt7k9cs4o4yiM1RCiwZi0MYkGrEIa8CUheNsrWJovGG9tM/aRpy5s4gRiPSUWXRYW5ggyyT12wUdLWRZ0yw4+BExRgOuijaVdpkPy/Eslhz3FUCCFYHpdxPSQ0MEHT+U9QWFxbo6ve9l1RLUJgmGEkfd8+KGnuNw0LSScAIwbz6GVIYV6IG1YWAPGWnQUWJl42x3M2d7iPJOmjkC49957uw8++GAgcQIpqTfzonmY9ryQ4SkCnDhxIj700EMBsDccP/473//OPzd/+uy5cM2hw3O/9d/e956PffpPB6XNcBJS+LCSSKWdJFc/6JUc3rec96gEYyylNZjgmJze5OLmhH5pmesm0q40ZrIMg8V75fTlMRe2xilsaaaszfI/CjMiLGsNm3Xk3NoIsRNiiHjvmdYVPsY8ErCIWDpG0u9wln6vwzRGnCEFQ4XtacV//8inMiV+MiZrhFHUePz6a807fuBd//mWMxceXtq3p//6N77+A4B561vf2hw/frytmF7wccHnOy9ofb/7qGoHYH5+vmqahul0euubX/e6D93/J3+yp2etxkzhnofIOANlvjFFWTDX62IlgRYSpkYp1GIIxGbK3oU++xf7+NAkwYpokwaUybOpbHCqSghhZ/6TBVMRwVnH1rRmZXNEEItEzTAOm/UJ0mpFuzFgRIiSxOY1JmLKgII1bIwrLq5vI9LqMIB1jq26ia951avMRz75yW8rivL3isJRVRUhhN0PtL7YIWn3ce3NE5HPoUX7Gp+GB3G/8Ru/0T19+rQF5kSDlKSeTWxi7pYKwXvmBnPMDbpp7zvDXshs6KQCK023rSB0ML05zGAZ2+QCQ9NAsGVQRyQNB4G0PhRn1LUqeQRgLKZ0iGsQSfQhRlMzsUATxCKxsmZypvS70+JjJJjE+oBCqUpXhK6zqFWaEBPmGMy0mvLko4+6n/zJv1suLCzYb//2bw+8wJPrL+Xk7U27W+LlBX8PnEDv5m5/8uRJgEqjxkQGEbnx6EH2LQ2wEqmj5YGnTnNxw2MJ3HJwL0cW54h16uGoQsirIEGV4cQzGk7wjWcG30yt2izJk7wAeare6mCmvNugJlPzk2kYNOaBaqrErBGO7FtkrjQz0iEiWW8hqctMFT578iIbU49gmAbPDQf28fLrDuF9w7m1EZ89eQoHWGPpDAbTn/7pn64/+9nPlidOnHjR85YvcOSFzGmufOWEvWlU1TZNk5K81HsAiSzN9zi0OMCpZyQOr4GtKuNLrGOuW4JrZhsOQVOFU4e0BTAcDhlWJIA4ib4krc4mDxNneOx0NLaCXgYkoJLZHgwZ+B4TJYpEfBUYdPYy1zU7APec44QQiDiCCmujCat+F6GPr+gXShQonGIwWIIWRSHj8fgF45f5ao8jbRG8mCceP368gdnOJUZT99WIgjG4ENjTMXTLHnXtWdse8pSA+pDUV4i57S70egV798zTKQwhClbSjU5KJpKpPOKMMwZJBpWADG2DMOY/mbGxYgpqn9SWCwJVhMkozIgWYwyEoNQhsjWqWd/a5utuuY59S3P4eoqzjrki8QoGUn7kgEaIBrG+qkqgxf0CtA/E15xv5ss4aRT0YpdwLdqv9Rgm90OEdv4YuG7/Ejd982tpVDG9BX7vY5/lY4+fplu6lD9EoRDwQbl+/xzfcOfL2NftAhECdDtJSypmqZwQNYWkDFkwxlBYh3MW6zJbuepsFOGKkq0q8NBTpzDO0e/0efjsKg+dWaV0SRNBTZJOjAiVD7zs4DKvu+0a9vWU6AdY66ga4bGT55CiTOEu//4YA8PtSVr9uXRJOHasRea9aIXKc532Xr1o4ak9qmrf9773QZpLpkAiqUxVwMRAXwLznaShUMw7epmtQTSiPlVO7WqhuAKcy8B1pQk1WjUc3b8P8ePkaQSCV0JMwCfrUiPPSMCYNMAUVyCmk9gpCgPTOpEOeU/lIlWA9Rjp1TH7qLQN6QwsO/iW193O/oWCerwJUYgePC57trYRkJsvMYIk1pNw4MDV4lU+73EtI+QLicd41rF33nmnALUKUSVxz7UNYY1gTIY9iKLNhNfffg0nbjiIEagaT9PUBB/ZmgSeOnuOTzz6FPgU2ohKmEy47ubruW7vPrY303Q8Ngk0HmMS4Uocv5EQArbf4+JmzROnz9BgqBrPhbUtNsY1HsHIJvuX5/m2l99IaaBTWuY7BcvzA7qlZVAa9i04ShsQ12HSRIxNC/3WmrQK42weYaQHxZjEJzKdTq9Mtq6ik5V3jWOH4fpFMZrTp0/b+fl5A1Rgo5i8Z00iKwoaWdkesjaKGI103DY3HT1IaclkPwYlUpYll8aWx0+e4ulza8Sc7DpT4JvIr9z3aQ7OlVTTmsIabjjY4+XX74GQyBVjE4kCo8ayVSuPnh/zx595BnEu4ZE1qanUtadSePOrbuRNL78WbRo0NpQGuqXDGsXXgaqZYq3j8vqUM+c3cUUXj6bd9KLEGrJRpzXipkkin91ut12xjaSy+2ryPAYo2sT+RTvHjh0Lp0+fBhjUvpZJXXsV1CvOuEK8EdZqhRgwMdAzkQNVg9oUkIxJ6D0RITZT5ktLt98lZC5g75WpKo8/c5FH2cEQeA5w4pbraEKqjkKIdAd9NiY1v/hbH2UUwDsgBBxC3xgW50rme/N0jGHBVIwungFS1Rb6ferG4X1MVPfqcQaGtVBFR1XnxSTXRVyHqLXWdRMaJfgQtF1nzn96rq4EePdRxwtAgvOFzoMPPsj+/fstUC7s2btn3+GDdlAWbNWRB58+jxhDWWQxihBY6Bo6vU06NmKdpbCWjrUsSsF8r+Qvfc8bsTaRFMUYaVRZ3xqyvT3l/Nomjzx9kXGlnFsd8ku/+ylqH5LCnQj9bofNaUD6fa6Z71EQWOw5Ttx8DTcc2sOeuS79rsUJ1NWYajJOE+zegAvr2zx1+izQIarioydEy/YUtmulaaYMp1OqmF5vXAXpLy46E9UtLi9hy1Q0Xb58uTl06JCQhDG+ZO7mF+gk7/div4tMJLAA9H7zN3/zXetra3tuvu66zf/48//2L//yL/3yLR1LJCQUbUA5uDTgrtuvp9Q6zW/SbgyDDtx2wxG6DgoruKR4gy1ckh9Uw2g8oVa4MDL861/+Y9Z9pIHdcu1E4G2vu43v/8ZbqLfWKV1Jr2PoOYGYaW4z1C4GoWmUxhjOXt7mM4+fo9EkOxhjgnI+cvoST11a22kUYnRClG9645vOvPdv/PX/+sSTT9ZzCwv+7e94x3/Ys2fPGVIbpAVWvWBMEF/OedGrp0xRMgV4y1ve8nOA7t+/37/r+7//jWXpbiFvQrcMmFuV55Ezl+nYJEvY73SY65YYYxjVBu8jHad01GUiaMPplS1GVYJKFKXjwlaV5P86BYNeh6KwdJyl33VY4FA3MgjbdIop1lmaacNK3eRVxoTlrb1nOq6pmsC48VzaGDFqLKdW1xn7VLJba1gdT2f9HlJuHgsVO79375Pfc889/wAYskNIBLtyy6vNWNrj8pP+gr7B53jNCEweeeSR7traWm9lZaX66z/6o04FbBD2LS5QJigto6rhsVMXCEBhE3PEXLfg9bdez8PPXMTGiDORsutwRvBS8gf3P86pyxNMkWZayz3Hd3/THVy3r8fe+R5FCc4YSueS5F9sMMZgyzmMK1hZ2+CRJ8/iOn2iWoKkBLxpPD7AJMD21HFubcpnTl2mYcdd7J/vc/OhPUQiXg0X1rZIL1FPgPD+979/+cCBA/Wb3vSmaXtN8oxHcu/KXy0hqr1vjsSvDHlx/2v8ortb5Y4d7SgPDG699Va9//77q/n5+c0f/PPvasQYtPZ6eGmBw8sDosLqaMh4Oqb2CatXRcV6YXUaGDcJ2lkUgqtj4qqzShNCFrQQ1AmlCEf3FlyzZOgWDZ28CBd1mpp/6riwOmTcROqqYWNSEYoeUUu26/SaTYxMahhPPZc3tzm7ssnEeworlMZQGHAKNx3cx/65LtYIQy9c3hxq6uww7fV6o3/5L/+lfu/3fu9k90P7Yu0zfQnHAe6FDk8RZk/Ts/8uAGZhYUG3t7fN/+29Pz5bmLYoLgQ0evZ1HK+58RiVjzQR1ic1T19Y4f5HnsaaRDYskqSbY1BuO7TId73p5RgN9HpdjAgdq8x3hI3NCarKYDBHp5vkgow1bI+nnLywzqRRmlpRZ2lUaWLD/Y+e4czGBK+K93FG1dAA++d6vPyaQxTqsYAVpesKtK4JIjRBCD7ijRBF4mQykXvf/nbPe97zAl3+5+e8oEbzrKfp2VVbBOTixYv2lXfcEf/ae/7K1IghaHJDlSShMIPBicGUMLAOKTo8c3GFacgU8eyof3qgUwhff+IIOtkEk5biEsUJTJsem1sTLqwP2R6v0arfhqhMaqGOLrFaKDQBpiqsTT0rTbhCdLlF5/VcwdJggK2ns7+IqmASi7o3CV8TNTLoz7kDBw7oz/7szxb5V7zQ0JSv+OwOES/2kQsXLsitt+7zk/H4lne8/e2vHNdeu9aaJ85e5Mnz2U1pps9v26kIjcJNR/Zxy5E9EBqigBUQVa4/MGAy2sY0DeoMQQOKxbqS4faYygdwjuF0xPqwpgmK65ScvrjGqdUx0SRKEyNQec/8oMt3XHsIIVPrS2JdH9eBR54+x8cfeQqbWSsg01TlYWkESOo08ZmnnvrWn/vnP/fOd7zrHf/11KlTS5pWVWbXgmTzLfv4VZHTkN6Td1dThn758mX5uq/7uu2f//l/+5c+df8nbi1Qr6ib1vWsZAVJmBV2VG0rheOHlvif3nALcTrCOPK2o2Cx1HXN1nDKsKoQY7G2BGm4vLZN7SO4kkotF7cm+AiusZwfRs6OpkRSWdMRoVHl2oOLfOtrb8JMJ1hr03yssGxMHZ99+CSr1DP+j/bCthxnAKUx9JyNTz/2aO+3f/u3X/3uH373L/36r/16vPbaa3f/iOYQfrUYC7ATKV70knv38d4rAvV0WmtVawkMeo7X3HacxW6RJ9OpXV84A5owMk1dc81yD1tNkNDgAO8DtuiwPtxkXHu2Jg0X1zZAHEqJsSXiSmI0+AZWtipOr9dsDMeoX8U5w9G5LoWz9MqCQb+DEDk0b9HxJk5rTMhLeI3Q1wFvff0tNNFkQdWE5WkUtkcTalUaLA8//gx14+nMlTS+2vSNxyV9beFZwPEXcR74Bc9VZTRAgm7WPkqMojHiMByYK1juWARPWVoO71vAWWYgbY0RQqQaj9mejmnyiolxNecvr7G6uY2xHaJa1DrWhg2Pn7tIg1A1DXUTGNeeaUzQrNsP7OX4kf30jdDvWQqXaFmNUfYt9tmzOA/1OK+6ZJp7r7zxtkNYl2QFRQEj1FLw+NNnmATDWAtOPmkIpJkT3lsFth97LHL33Velgew+ebhtrzqjUaCwhbR4k7RQluBZMULtfRogxlRSJ0xuFhpzBZcnDRujKYLDx4pJA9Et0CDUXvHRsF41nF3bJggzEsUCQ8emwLI5GvHIKc/yoM/B/Xtw0tC1kX5pWN8Yok2iiZUsrG6NYdDpYjQQ6wbRPKUXQ7CRpq7w3iTAOTvipuTwM11evuq6vp/nCHnKfdUct74uMUaKomNaytgQI6PJhG4MxNiAiTRxAyFRi6jmfSUUKFnZrLm8XVGFiqpumEw9m6MpQx+Y+kBVe7wqHSMcXlig3ykorVCKSyg9Z7k0HPLY6gZubZPi3CUKA/PO8vKbj9EvlLPb26m8V1ITUISFsiL6KmlUzi6rScTYY49XqLK2FCZtjfb7/Y61hrzb9FI5Lx5G+PMfBUddlCWt5HA9iQx9TZAkxr41Haablr+/XStR8Tx6eo2zl9dwZZeoStUEfFTGTVpSK6yw2OlxYK7P/oVBYmkgAc59DGmDrT/Pmt3GayTEQBWgaQIffvApXF61tSQ9ShGYKx133nyMriYFO5MZQqMk2Z3E3GlpEtgqERYk7kDvfeDEiRNX4INzGGhz8KsJHhG4GpB7u49Pbpqy0/FRCOLKKM4inTkaE2loZoR1qmmRv/Y+bwukm7FRBdaniq0mSa2OVLHcfPAAg04XK4HCOkpjoKlRIwQBJy1xgLLYcXzdjceoY0BjAnqtDrc5tzWkjoFMbI7NqYkYyziaLHmYBFtBEXFYZ4g+omLxGZOclmkIxpgmxsi1115bAJNdl6JlgG/nqFeFJ8pJeryajEaccyIidIpCxFi7Pa2s0o0fe/QxiNGEEDAqmTuM1JHVHWlljUpRFBzZs4RBsNakOYmx9IsCCYn3RuIEUJwIzjhsppcNqkRJ/HlWoWtS+KHTZVAmWpOApSOWokiMVkGVla1NPvbZJzKvTAYZQmK4ygRFRgxY0YmPWtUNiwcG9uh11821nfE8bwr5xky/kF7oi32uJqPxJ06cCNPJtPjjP/7jP3rbn7vnty5euHjTL//KL996cntIh9yXyY46sMPUoOyorvStcMs1hyhEski6EJrIxvaQECNWPAeX5pjrFIgGXCYjCt4Tc7MQEkhdiYSkMsSkCiyWDrElPetY6PcBJRphe2uL1ToRVLVSqwp5ZTgB5WPazpQa5PWveQ3v/L/8+fcdOnD4N2OSEkyoifzprqJwdMXJdG1XiBFfFScPNdv39aq/+qM/8v+uxtPiIx/8ozvOnDppC2MYlN00ZAwpT1EBJw5EmetYrllaxEYPMUM0I6yNpqgKLjTcfGwfC92kJFeURVJsiU1Sb8GgRlJinXswYkueXlnjmZVNjOvSEWG5303jA4G18ZRR7TPzeAJ+RYVxUydiyKgM5ud51V2vOaOY5jVvfN2n//nP/dz3bqyv90j23rxYXDNfzsnesLiaPE174uOPP14+9NBD5eLi4p/+63/zb98A3PT9b/muBy+ePmkHzuiRpXk5smcZqkkKH5JUcRGD2IAEj7OCMxZjDDWGzcmEuolEDXl3QZAYWOj2WJzr0/g6r9MGomZlWo1Eo6ix9K2hMA4FuqVlvt/FN1NUoVycS4Lr2voZSzSG1c0hpy6tUYtyzdFD+hu/8X/8ZbpzfwT4b/ymb5q7fPmy2bt3b8vW+VI5V1ciDLMJeH38+PH6/vvvd+9973vLn/u5n3P1dIoGRa2iVY3WFaIhIfxViOIxMUkGzs11WBr0USLOOio1nF/bJCWnaf86Mc965vsdDu1fpKnGiI10SoegM3Kj4AO2u8RafRpzcXtmNHuW+oTG4H1gOG0SpatEmtojODAFhLTEpwpN4/WzjzwqL7/zLr377rvlvvvum5Ii7NVUHX2xc3XsPT3XaQXHAN72trcFwMYQc8MMxCbhCTSmPWhXYIvUK7NW6BSCUBNDQ8QSo81UbInU2hhDVE+kpglTvJ/ShAoTPKUpSbloymhVA0bqtPGJQSXSLyML3QbvanwA6wxNKAhRGMuU6SRrb0ISdw2J5q3TsQDlL/zCL+wWv7CaVNZmSW8uua8qpgiYjTX8VWk0u8/8/HxKHTLLg2oGWiWh2BSGCoezEWsi+CkuGua7C1hTUhYFI28wsUYwRK0pS2Wx76Dp0XUmsY0DYhwYg4ltaZyl4TVgsqRyVDi4NM+rbj1GPd1iUsMjT1/C08G6kmY6YbuZ4kQSJ3CWqrPWRGvLCRCstQKzZfLnIip6wTWcvpxz1RtNt9tNNVPaKoMYmR/0OLJ/L3U1YTSuGU1GoBXHDi5x49FDdMQz1+tgrWLFMPSWB3qGMhRY4Np9ixxZ7oI2ibjaNzPwViqgEpevthzG+SiKqiE2FSaM6JqaYBwSfRI+iw2DrsPaHrbs02yOsZcVowZnjZiUuU+PHTtWzH7lcxjHVQSFeM5z1RqNiOgnPvEJptOpArVGzbWeYiQRHxprGKFMGk+oK0SUfcs9tBohcUrI+1BGOuxfnKeiC36Ck4jGmhCa1D8REIlYYxBVgoJoliZEcTHJAKX97gDiE3dOANNy05CW95bnBxhRTFmyNamJ3qfGe4hqYqelc4XkYa76IeXuk8PmCw73/ErP7GlMJA0RNGDY4VhrWUCDb9Dg0xJ/4oNNDbe8EaKaRWXbv59V9zr758rNe800+im9SFS1NpXmGIyxWGvzCkHLDRySzlRIrBI5GZaMj2lfVHZhpvVq9y75tLwML60TMyOnSH73OxJTOZSk262aCK2Td4qJj5hccmsKP7vuH6ldkmXdUjuXBHvQxGqeKUWQiHWp+pqFM5Knat+TGJuHljIjMogRgoRWy6DlrN0dpl4y56owGlWV3G1EVWdrNXdx1843SVqWUzFZejh9zZhEgmYwWLHYlpNBWp+hbSFEjElJF0lr1In+laRHQMy74YrR1vCg5fQrCkuv16Hf7dHv9bHWYlQQbQ3IZF2D1BSUlllrBwahmnaJy5MnT7Zhqu1xXxX34Us4HqivpvC0G6e9a2CQv9he+114FJPzm5ZhwsjM72cvkLxL+oV5yqmJF2sXshJtw1z7Wkrm3WthyJFuJ7FvqVgK5/ICXOpG0/73LjPZ+RAy+76cwJhut2vZRSB9tZXWn++087Cr28J3ORpr7Y7hZMKhli42PeGCRTBWMt2ZZM0Bg6jMCB1b0uk23IjEtMZrbeYuvjJSpLRIsSI4jTmPynmPyRWVCDY3Ga0qBs2MjtBu1xpj6PXEAObQoUOQl/xJuc3VfR+edUwOB1eTx7niPPXUUy3lRnYO2XsIaAw4J/Q6DsEj4hOWxZKqm6xmQlZqEc3qJlGzbGHEiqEsLWVpMdZcMXCkfUlSj8iKoZMbi4l0zebceacjAGkCj5DIIU32QEZQNQGI586dS7MGZjn3S8toSMlY8cW+8cU6Dz74oJJRNDIzmhZOELFWWVroMz/XTfmEJkYqaZVZ0PYHicIMViHZQ5GF01Nhk3W+E2b9isTaOoMrklKMy/zDiQI2vadWGGMWOjXxC+/K2AlV4oqt6zoz74tv/3mhrufzcV50fpovdh566KHUNc3eRkQSWTQpX7ASMVboLS5QFkkLW2BHg11ICbO1Sbw4E0Qn6IKZ4Xx3hyWNekWzL8RA1IayEIrCUhYW3zRIbKETwrO3TUTS4p01Bq8GY4wGkSE74Kq25L5aeWg+72nZNa72HoFq7mPkLGVGPVa6gsIAscnJbk5iJeYKSmbaUNAW0iAmVTqpo69XPjo5FGqMs1zIiNItDYVVCB6NHiQSo5/1cK54w7syayMGayzejz0QWwpcrtSrf8kc91LAcQAoqhI1J7qJaTzmCid17zTnGW2a2p7UjLMmOdXUnGOmtW1s4nWKGnbKN83CpSSMb+r5KM4mj2JbI1NyaGuNLodBktHEXNLZmDDFIh0B/PHjx9ty2wG7h5cviXPVJ2C33367AEGRejYG2o0dm+UnqcJKBNFt/0VydJIrQpAYk5i1ZKcRmCcUaKaLVU3aCTGr2O5gOK88LW1++w8iu4woHUUx1kqMMRpj9H3ve18qqXaafC+pY3Jj7YrL0X7t2V9/EU80Il7cDivEs9+ZSNpstObKIWPqHktuvqQba8Sk7h4kmGfM9+1zmSxmvyOGlnhWdg0bdozmyu/ORhRiCnExzbU6nQ6q2ib3bYh6yZ3Px09TkMO/qtYvYvNJv/3bv70g2ULQ7A4UP4NjCi3QPIcok+jjw+6+jACaZHeUmAFWOyOAWc3TcvxmI4hBSfS0gokGoyZXSEkvoRUvQySJyCszLxNDIPiA6k646nZnezdto+wlVTW156rtz7RnoVqwgEOjaEwNs+fgttkxAM093hyiNOt294qCfjdiYhpmSpYoTEq7uV1y5aQS0LTyqxG0RsI0i2/0UzmtceZxZm+pzZVyj0ZI3WIQYgxXPHyqal4ig8orzlWf07AfAKuiVvPuNrpjOO36yk5I0lnVlMJORKOnsJZ+p6Db62QwVztiuNIAryi9AXI5vWexz7Ejy1x/dB+LC32iT6vAJivKyYz6pD0y25AQyMZeRoB77723RSaaqygF+JLP5+OnmdF3vZg9hPvvv18eeOABf+LEiUbUBGNk1rZHNZE3tt5Ek4CYZkOIISDacsJEtOXxzCFMRBC1KTDpbhezkzAnoS8Az/xch73FXNKf0gihJlKA2LTflH8W8uhB0iBVNc+lFFyMZfp70dyjaTcpX1LJ8HPy01yFzSZFv3hepTHiQ1vByhUPvuRQhCbFlBi/eFRoZYTEKNYoCaecB6G5+2uNncEs2ldMhjubZNLaZbfbtapq7r333vSWnrMeu/rPVR2e7rrrrh3jNbNKW2clruzMeWYhq50FtfcMzRgcskeZcTaknObZkM5d4UnEYGzqGqcwZHcm2Nom4bmMn5X5zJLpEFPOk/QXokanfaB7zz33tOSfL0mjuSoS4eyuTUa2XbG7fP3110NKRWPEYDSj43Ibz7TeQxSPQVWQKLT94yhtB9gSiJjdRrTzDjJB9U7oa2+ntBor+UdkNpBOGlKowajMZlApn94lphqjNDESvTeOYh4wg8Gg7cS3KrgvqXNVGE0+8QtThs2ecXQ2UABmYSePD8gtmfY7NP2M5Bop/cTnGk3bf0l/TwJj5epnFmribsfwbCets392wF/5/2e5erDsbCO8ZHA0zz5XjdG0F3A3h+59991HURQF4IxIY4xRJ6KpJ5KWrFNJqzvzorbru8vzz6bVbdjSnbA0C0eyKzRJzJgdyxfL7nbDT1u1uiuLKFExKnmAGUgDy5LUA3O8tJblgKs8p7n77rv13LlzHvBT74vptJbRuLG+UcrOPLbTxxadhMfVkENV/uFsJ+2A0pi2gcfnBITZnAnNcE8wmjQXntVcbt0XLSIwJdVhl59JhhiNInlOZsVSlIWWhdsA9NixY23FZHgJlt1Xjaf5fOf8+fMRGN566+3PODWHnGgT1i/3P/v0ihitWOg6Du6dR+IUk/u8eQREm/QaEawzGXiVgFgGIbY9vbbTrEnctDCAuJQrXVGN55wlap5KpNwlxpjKe0n5T1LkNQnTEwmkhNqXtrsmInFXCG6BWHCV0oo817mqjUZEgqqWDz74oP+Zf/kv3gbsA/o/+WN/9X0//6//zY2DgnjNUs8c2LPwrHlTOu36iABFUSIySW39zzNjkraTmyuw9LXPn6mmuVI2JA2AocGCWFR6xKKiu7zoyqJkcc9et1XXBcCDDz4oJ06cCOQxwkstPF3VRpOPP3HiBCKyCqyr6vw0+GHRL1EjSVWDfGN3FbEz5k/IksZ21luJuwzh2XdLc0f5S76Ns9f0WNvnsWcucfLCmnqsXHPbbcO/+VM/+r8+8uiTF/bt3VstNAsXVdXcd999aRz1EjOW9lz1RtMmxqoq733vex0QFYJRRaKAJihEbMvl1JxPtJ15Gi6aVVXRpJ2Td5zaLQEV2r0A2toqJdhfwMukuJdfMxXmxgr1/7+9s4m17Lry+m+tvc+5972qV6+qXGV3yq64iNuOEzsWaYRQJ0JxGgnJQmoG3UOEMoAwyIApCAk7qBGigQFqZZD0oDNAAilKq5sBEgyQo1agwWmwiIw/gp3yZ9n1Xa/qvftx9t6Lwd773PNe3VflpF32vVYv6apenft9zz57ffz/678Mrk2CJUVORbnx97/1D/+NiMwA/vGzzwrgv/71r6/qwIwPZSsdCA9NROzkyZMlo7bU81eQRfGtcF6sBLRSkO966mu21Mut2aL+stQG9+3jzHB7Vc4sQweNd0i5lWrP0a997Wv+J9/9bp2BsJbI9tBWfqcZ2smTJ3PIapm00CdK5aqXgvH0aa/kZjYorbJZVZEYh2S5HLje1U8cWECUavLBhxhCxCSLR5oC9qMf/Sj8leefl3V1RwdtbXYaM9PHH3/cA7cIJNFMFM/goOWUWz2+GeGbMeJGUJXYLCEWGEukKXSHjD1ZzXmp6XYPAVjRJh4ExdlKSl3UskIoG4do9psp9T9qirYUKihtQ2vJD4Y122nOnz9f95FxjXxVM2k7iWN3Gvjg2oSGjlHjGDUZnLIUObG1ydYXTvLWhSvMZnPMj3GSi4QWAq66qyJhXjGn3mpqfdvuUhdWLu6lmPJruByHsfzCXDsOzdDWZqepduzYdhLJJdgKEoIhmhfN629e5NXX3+XK9VtIaZ/FoFFhs1WcJnanU15/8wJvvPk+ly/dQNWXRrpaCKwLxvqeqLozLQDNHhGl8nySpSzW2JOzzLGk40BElgkZrY2pmY3MbHT3h37y9thjj6nogB9cOwXKjpDMkXREoM0tuWYgWWwxaQDrcGJMY+Ti1T3euzLj0vW97FqwHrF25O4BzIiFtpnLghlnFBEkOdQcmrL7yzN0Y09ED/OAGSPgPoCXXnqpWfVu1g9rQ72Nlbfmxg25cf36IkEubiGvmczUi8kIKS8AGWwKBogmhJjRcd+gzQj1bZ92m5F3lKUplZSNwyPa4JsWbVqKX0Msc4ilMHdiSKRgDZPJCTNzRcp+CYixfrZW7snnIec+pjRJha8SY5k9UEhVItL/vW9koAohBI4fO8qp7W1C6AgxUgViqwmDtLzETX2ri4KoMotwfRa5OY1EPOJ8BkitoOkWSWIkkkxj9EB77dq1Nn+89US2h6ZkaudKFZsGWjVuoKggr732WgTEO9GUUm6xLS0iokpMgRC6Acm7gI6lXGMxcfzokTyvKWZcKcXM1EkFsJKsSpRbbXvCVmV5JZxvuHj5Ci/+9BX+zys/5/1LN3A+a0h7J6DSy8kmS2YZXwiTyaQDUuENuXUDKYfmV3TlV5LSvh92PB4nwNxQgarHiEo1txT8cjC775QX+sIcS/PyvFoOltIwl6u7qUTPi9M6ZPYlto4d5/NfOI1rW959931u7uzQOEVdKil7/SxQvkc4c+YMDEg361yzWdWgzNltaQpGGYIbYpoPji2sZDJSOBCWFndbyuJFTn0GJWXQ+VQWiaj2AGRm8Q11bAodS5TprOPCtR1GbcPRDcf9x0/ixZF8y/+9sAtmOOfwWQBglzIGkzI4lLzjrB1QWW1V9WnuyNDv8SJJRUYkUdiafYwDA+pL+Z+Q02qnQrJIDFMs5Qa63DaQekKX6YIpOHhnBOXWZM7Fq7d474OrtI3yxUce5OyvbPHgA8fZ2hz1bFERMUtpLiLxpZdemrN/91xf98RCm2aVMJFUeCe1deg2E1tE8QWBKjBCUd0UV8bxZHdRHZVhtI2ydcQzmydGY4+0DdJZVlO0BFq5wvS7Vk3BcqzjaJoxzuX0ej6dECa3sCarbrmi96iW0qhtA8ATTzwBC7m0ta3RwBro0ywzM6IUwlOuCCtWK8Mp9NXbmmr3z0OxJGw0nsc/d4YoDbd2Z3xwdYIT5dhI2XDWd2nKgQTZSi3HysyDnLXVeQuOJHnGlCp5nrc6GO0rga11Ua9abdZaC9vOQtQmsijmL3YC68USF19IMBlydrNfU0s46zCFC+9f4uqNCYLx5K+eYfN4i8VYiz/5NcorZEdYY9n9rquPfbS4RgNxCIV4VZ9wMGtax7hGRWS+Lho1s+PH7ejRrWBmJpphnTxVtyRbAkmEaEZI0A/IRnMHQ4lboIhIm+HU0TYb+KZFfFMJo1SptrxKc9ZUACZizNXfrIxmYCX1LwCoQ9Bc61FExmbmL1++3LK/mCqAX8fUe62Ke9mstCfpPvBw2F1Q1RtyQHr7Oam7k7iWPNxds5tzbiBjsqBLSCny1e68FBfvkVKiIk2VmpGALiZiSjoJ06PAuHZVlM9a3VRYy51mxXRo7mqaBYnaIc+35ko5U059220lfN7WSjXItCs7b0FGzw8wscHiKf1PBrVXvGTlxGDEYD1hPRZpeyuS9+Q1FLe3tyFfpK4WLddxwcCifrBSgOWgByoMi4/T6dR2dnZUnDbJEsFMYoJY1KvEMrYULfUAZA5oS1BcyFZmKVeLcUV+HnJdLwtTidVFIiUFT5iClXglSe7oNIxURJGi5R0oBiMiGQQVSd57A7orV65U3eB+t/l4f9WPztbQPaFahmcI0jerAb27qiMKF7SFwy/oLH5U7r8j97NYDbyt/8/AhniVIlm0IALSdV2VSuvhhA/7hVfNVq2o92Gs4FIJxBUqQi7Oed/QNA2hm2epD9Veoerg6a3AZArhQxcdMu8YeodYJ9BVN1h3NqzO50hNs7EjIl0pcMdSf2qpydgampKb0Jdp1HxiVqmQxfcfJDF1McV5qftZsgxYksCrMG48TmAeld1OmXQOszrLYN+75F6lXLrdtyCsApa3RXpVXrbMkSoS+uUurMzIWPCTMXIbLhRRxsEOs0rF1F/IVERWGTw7CFjKse1tS8nSvhoJZMQ7RsaN5+Txk7z3/lX+2/98lZ++fJ5gUtLvQ3gyfaCb7z88L1i4wfosRXvQEyrY2WdzicXiqL+zlTLHqv7md7W186tFdlWq2lQIgRAiiAPJvXOjxhFRdqNnr5OyaKAvyhXeSx2gkSyhLrefVMFp6wGu2036UnERaGRRQLRC9UyW8myEgQuq6lc2GFW0jrZWH/z69etyc2fHLfq1la4zZl1pSUm5eCdSlKhcA9pSBtcz/Lp9S1wJqtvG4b3P0IAkkCV6fNCDniKCuqy3pyWWjiTMYtmJJCuOLrbEXPdb3P5ip/k4rAxBVUWjFlJ5DJm9tz+uHJb3a4mf/BhJ1IFOguSpLXHOyGf5gFhw6GWdUJmLlzGs/HZdnlTnPNaMkKalTMrIj19gHPCDHwxfau3kRYa2VtlTFvrERAhG0YMpmcsQW1x0Qw7+7iVghy4n4a2jtSlONspCAksxB7L1lW3RuZkVZhMjL9x/cpvjWw3Xb+5x+cYtmg1jdxry45NiQSEX8/S9994bnYFORKaD4t5KMSY/rK3VouH0aQBLQlev5igH89YhZ2vwt+QKrVI4xE6I1vHIuc8QY565kCzkWQbkuU+IK9mR9HGOimFxhk9zPnfmHKMG3n3/Mu9cuII/Cjf2pqVGZHhdsDfOnDmT0a/sKxsWWdXa2Votmhs3bgi5h2RXNYskLop3tog5kFzGxy/wqdLXZFAGdlnuumwUaer8pi7vMKqkKOzuzTGD1jva1qOipJjY3jrCkfEIiVPMNzjnaJsRUcdE0SxAUMhe7JeFq350ts7uaVVjmmHbau9PNjY20pGjRw24peqwlCzVSbaVNyy5m9o7wUsVOcp1l2Tk7qSaMREhdVjqEEu5sykBpkRpePvCdV5+/QJvXrhSKrwQYuDE9hHuP3U8q9RapM59iTH0VegMfKY5MCkf3yglv3VeMLC6O82QtNLbZDLRGAJOdVdViYPGfSsuJcNDgc1xaWxLEedbXJNIoSviQ5BD3WE2teDH5MKdw3RMJ7lNBegb4aRkaTEosWnQZgzsAHmgmBRNLtWmA2IBhPtb+f/aErJWdaeJgx+0vyq/9NBDOp/PObq1tdOOmnJVQzTFUlEHj5GHzzzAE7/6WU5v5xGFb35whbcv7rBza4ZYVRevU+WGPds5A3MCYpGUOkIstKsChyvgxEqPnHBjt+PqrQmzEJjN50zngWhm03nH1tY2QPre977n33777ZpqK6zN8Paltqo7zTIzf/q0mhkPPfRQaEcjbtpNWqGnI8SUUIFWjVbnnDtzinmX+H9vXMCp8MCJEb/2+MPkkZH7B7v1aTKFBxgDYbaTuwxCZG8yZbOtHQ4Z/VbX8MGFa7x3+QbomC5GQgwkTbZ57Ahf/NITLwA3ptOpnj17tlaGExmwdCvaPnRXW9WdZqmllEyd48yZM3PnG6rUWbSBVk0BuIXIeKPFb7S48QZ+Yxt8C14zxnRIWJEHg0WEyKkTx3jg1Dbz6YQr167nHckGRE9zCC2qLSZN4XcKJLNR4zi+few8kJ566qmG8+cdeYeJ5OzpL6RGPgaT8XjcOVVOnjz5iqAg5jJbbhCfWNGHMaHKxGbu8KDA12NRS94EsJhQNT738BnQTV557XWwlGXTiTgtM6AyZlqAyuLcIkg0NMGRzU2A9oEHHhhx7tywfaVb52B4VXeapdq6qiopGRuj0aVcsjWpqXZdFCJCRXXymOOir7eE9rnMDEglPZ9P51y6fI1be3NClDxtZTjVLnM8F7FRORQTNKNNtjaP3WxHo0kIYV+36DovGFjhRcPis/U/tqpKCJ2oSMyCenX43VB/T0rfkqFi1BberDNTAto6/2BgQ029SARV9maRV37+Ltf2IsEc4hpUmhJMFzoFZTB8mb6LLfjC6rXruo6U0pxczFvLGOagLdWnMbOmHh+isaV5vR6/lwPg4yBIzKifSDp16lRQVZPNNnjvJQ+ykH4hBIyooOKpkyZrZiSqJJMymeMAxGDWY02GIFIUasRj0pDUE+tAeAxUqKJKVSE0hzt1ymVGErqyo0yn05o1VY0aXcGu1g9th+nT1GN64D65w3M+Sjts+04geO9mIpqRIrtt0+gVrW63ZbvM7W8lg68XS8Uov6ahlnpBa0zwonit2FTl71G6GyRhxsmTJw/5MOtpd1oAv+jxe27PP/98FAFvvkGkl5CpEq/50w1nMJUYpD6mj2ykrIJa2V9eMklFrLGKCtThqlZo6xQKBWX4bu6FyjuRqqf1rQO4fPlyGWvX39balOxrD4JnoRybsf8XrTOK5nzMdMXqJlNKjDc22gwfLTKiyvml6NHUCXAKaJmOktJi1pOaoizmT1qOgDN7r/ZMWda3UZXSgpuXXNM2tOOGZtwgPu9LDk8jTX7f4rrUdA4wm836D1rZe6zx4lmqT3NYtbJ84U/qy8q5c+c8EI5sNjNdMgsBoFcUKpwYOXBXSuBKDDRqPOry8dlsTgxWIIBFz1SFjFJP1xEa9XgPvmlocFk6DYcrrMC6v3kvtwBGo1HdnasAQH3htbRVzZ6WAZbWtq2aWZNi7FScMVgUqTTE1SRc0iLITWUa3aADPC8KzcQqxXCipeGNwWMkD4cnq0lEs8oOL7TQ1EueaB2oWmRLBHBNEwEeOXasDjld1d/7F7L+5Ax3nAMnrGeZldpJT1W8h2XwSiHYt52oqgA2cuNWnO5rINn/5IFmnix5AJChgLw0qtB06jsSpAS2hamXi7zUXu3yiDIULL9+7SE38qggMn+5A9AySY6crfaTl9cNfyqfXZU85aw9cL8bHB9eHcPH38syeFoGWKYyaHtjYyM4zb0DCdvXMNfvLpIglXbZoSvrH1qb/JV5F0nRQDTPsqwT5VJmeGUeeQKL1PUsGeiGpNSxLnURaZ+k5XeYXDtSFbDqRVf/XTdzQFtX/bJr8Rc9/nGZ0CxcTQ1iVZTbwhyp2jH5awqUuZRFk09zfSb3fVe0O6fkvZhAqoVnKbvWgPhlWe6+6oPGGPuhYSlFVFQBLrYXazzzacie7DB9mhr2Hdzc6/FPZOFU90Sfxwztw36kko6XoHVAc8kVuUFFISfXaZCo9xFU/1p1RndxZtk1lsqwSP6YZ8+erZ0IQ7e7joGwAckv06Y5jPBcXMYn1o35K96riKTpjUtTNGM9GslgYh9eKZJSz6aTEpuINAtlCKt9+C7HMVaTdqDA2NXtJbLLym1xHucanORrTcSh2qDiyi6nxaPl2lDbuA2A2WwWKQtlkDmtVTwDIJlTElY1mt+nH1z+NZzT7JbaZWqtVOxpeGP/3YvjVVsmRUS17BalWJfDfKI4JtG4OQ1Muog6l+co9OSt4esXElhZqQVuCIjAO+98tL/OJ2yH4h8VZT6IyB52/CO25VXnEydSSklnOzuHVqRz3KIILscoh5VzkjGbzQuPrmIF1W8Ioo7pfMr5tz9gFpXRA1s4dRQRlLxlSakMV9yq/CJS0v4k0mHGO8DZNXJHQ4bBsvO8dKcpqgYjYDxswC9/j4FRecy9sqEuTU3vjT/7synAaKwNJTvu51GWK1wKFaLvti6EcBkg4UnAVFA8mhxeG0ZNQ9v4ktYYjoRTJZqjo2FeOhtUEpbmmAVMhCjZjQ3FryXPKSQGCwAPtw/Xi8AXMFjvMeD757V6/vcB1tVW1T0ttZdKh+XMLGEp64L3KPVBXBX2zWsqMENKlepZhUGKwFFmWfRod+YCZ7kSqzVeSYhYoUHkV11AGSzcE/3MFgPYvbhbs6bDga41srVaNG3bCuBCiKO8eRhVP3hfvEKul2SvU7GkhFnIKXKZ4WRl9E8/77LENFKTqf7+7PJSjDgPvvGIZqkSK7WbHCbl1wYzyT3iBvDuxruLuOxTvGg67g5YfqwtpWamW1tbHjAJolnUqCqOJISFG8prJpFSWPBnpAgsRsHjcFafl12WFKBTSkqmUms/OWjWwrcQ0Spfj9MMPdSfphK9ktU6jYwBJpNJ3Y5SkXYZSpCsolUQe76sar00ED4MUPsYgbal4pGlTsN8Pk+YmeyTSKNUcOp3zFlQNAgIog0dxu5ex9ETI5DY41VSdqZhCaV2albRovLWw49YFupwEznweZ07tOq7ypTPu53nVWWPDaU4bs9/unJGq9mi8JZKFkTKrmo6m/PW+xeJfsx2K9w/Fk6fOEPrXXE9Wgah1mBW6wvmqXIpLqrFfTAN+8rPlrX/1BWyeUQkc0BXSmHsozJfo/hhQa9QEWvEH+oWVSLpKo1vpdhzL6wGjcPFY3t7ewFIfuzmNY6hZE9mIccUZGUHQVGBLiRuTTrSaETroLMcAguxfy4C4sgN/kXHOjcnRZLUzCstsChLRa3EMEKOg6xkYypoUlOnWJgHgI2NjbrCZFX6ne50LgfnH5ZoHQ+Fdg47fjAtGXYK3iu7TdJNROzKlStRVUMMYQragQsJCyZqThucOhqXJ7053+Jdi2vGaDNGXAPeE0Xz/AIhS7+m/TSKyvQDkN675GBYnOJcg6hH1ePUgzp01OLGY8R5QKKoBpCQ7HY0jEMrRx+73elcDsWXbvu8d3NPy77gJ4abXLx4Uc2M65NJjL7dMO9RdeyExJVOiVOhnQW2rk0Z2xzfGrtzQ9SD5RQacWxujBmr5HGGKUJyJBIxZmnpLuW9yLkmK0UkYxaNnVlid2+GuzXLLL8m8eblCecv3cKNZly9MWWWxAXEWU65WoATJ044ypynFaND/FLn0rMcda1lzqp9W81YZE33cuH02cbw4DPPPBMAptPpzc8/+eTvn37gtPviI4/I//rJn/7WH//4J8c21ezEuJHWN4zjFFPP1UkiocxjIJlHyI1wm2PBolB34pQSXTJSUm7GyDyGzPtVBeeYzCJvvH2JMNvFUm4D1vYIL715mZffumZJRU595sz0N37zN//Te+9fuvnZz3524+R99/1vM2svXry4KrvL0O50LitWtuw+/DJw8rBYpVwl9/xKqVfjwauyxgKPP/745dFo9E2njp+8+CJf//Vf/+ok/I+jzmsU571XL5I8Kg2WpliMCIIXl5Um3IhmY4R1XaE4gEVBQmbm6TTmEco1sCWRaX4esREiBcmWBnGN+bGPCa9nH/lLl/7dv68cxgAABFBJREFUD/7wm8ePH7/yX//kT46UJ7r7779/5QSM7nQu7xarrmr2dEczM/n+978/euGFF/x3vvMd9/f+zt89Hgydd0n3Zl0e+mUBcx5tPFU2TUSYJXjlrStc3R6ziE7BkuW+KBP2JoGYOq5N8/QWyZL1mGvAC1gkpoRvjzKLl2VvFnySQAhxA9j6/d/93fDjP/5xuv+L94dHH30UFjM5PxXmK7YwvKoHeiowCEoPO17u64Ope+23i7JU9+Uvf9kBk0cffeyP/sbTv/FXnVgnaf75F8+/sT0WM+camYSOmRhdDIQUSeJ5+Y33eUMTOoj/IoYkIYMTAd94rk2MyzsTzI+4cO0Wsy7SzQMWIwGzvfiBnD73yM5f/8KXX46Wmif/8lPvAzePnj07/eozX63ufSUZenc6l3czz4LqOR0cb1j0RA3bSSvds5bD54MP0AOYZnbP5cGKq9oFxDf+H3Tz7gRw/Z/+k3/0H7/7r//732qRCOZEFPUNIXYS0mbuvvRt4Vvpou5ihqlkZkTyRPME5ky6RJdmTOZTLu5OzGKhdYrEyTy4p3/7r73wL3/v9/7mkaNH0x/95//izp8/3zzzzDO1ZLDKO8zSc/lhbC3d09DMjOeee84/+uijez/72c/08tWrvhMnlvAxBfLaSTgrKbQKKg1OBGcUfrEBIXP0RDFxiHhEI+pyJ1wUR4hRLKUyUVd9RJnM5g5ozuzuInkGwmywMxuLi2/BoVhzu9MMyzsdX3bfJ/KDlBMUgKSi6dv/7Nnzjz35pasOSfPp1BuRYKaznZtHO9C9KGhySKFqWinkxZTHK1fkXGPk5jwXA7tojDZGnDv38A3vfGp9Q9uMUjvecI888ugbo9Fo9t0/+IPxN77xjX3wQHGj9e9V3HF+KVhoFVPBP5eZ2THgvvrfKxcubNz3mc/Ef/XPf+d7//Zf/M7XRlg8wBHK20Cl+sqCG5MMOhMmIfHguXP8hz/8wd9+4qlf+1MWbseAGyIyL1XUOuV3GMekVcaZfhlbK2rEh7RbwHvAu8C77/z04lubm5uviW9e7MSFm9MYbs0t1ttuR7zVEfeCxUkk7gXibrC4GyxOEzFBFEtRobty6eI7zrmLIvKBiFwUkUsDjnXvfkQkDm6fqgUDn4KY5qCVK50ijMglveRnsxkhxun2ifv81N/0zld9YVlszpb7uE0sD8kQyUSqBrppx4lTp9x4vDVKKfHss8/Kt7/97QqJA/uFF++G3ay7fSSLpmRPQ/riJy0P1p09exaA119/vTMznnzqqX//zW9963RKadepXkopTUCDatZ8EFLjRESdc7PYzVMiKIpvzIi2OTqyle5/8MGfV4D3ueeeu1Ocsorxy0dmH0lMUxbNUBhpbRW5nffEsLwgWmpRLQWFXwW0+pOwT517OsyeffZZvXDhgnv11VcN4Gng+QOPefrpp/UrX/lK88Mf/nBeH7e4D8g7yCoz7j4W+/8goKl6YPiQaQAAAABJRU5ErkJggg==';return im})():null;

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
 const x0=Math.floor(cx/CHPX),x1=Math.floor((cx+VW-1)/CHPX);
 const y0=Math.floor(cy/CHPX),y1=Math.floor((cy+VH-1)/CHPX);
 const CW=Math.ceil(MW/CH),CHh=Math.ceil(MH/CH);
 /* Visibles: se dibujan ya (si falta uno, se pinta; la precarga de
    abajo hace que en movimiento normal nunca falte). */
 for(let cyy=y0;cyy<=y1;cyy++)for(let cxx=x0;cxx<=x1;cxx++){
  if(cxx<0||cyy<0||cxx>=CW||cyy>=CHh)continue;
  const e=getChunk(cxx,cyy);
  X.drawImage(e.cv,cxx*CHPX-cx,cyy*CHPX-cy);
 }
 /* Precarga (2026-12-15, FPS supervelocidad DIOS): antes el anillo se
    generaba en orden de filas con presupuesto fijo de 2 por frame, así
    que gastaba el presupuesto detrás/arriba y el trozo que entraba en
    pantalla nacía dentro del frame (tirón continuo a FAST/ULTRA/
    EXTREME). Ahora manda la dirección de movimiento: primero dos
    columnas/filas por delante, luego el anillo cercano, con
    presupuesto por TIEMPO (no generar de más en un frame) y tope de
    trozos. Mismo arte exacto: solo cambia cuándo se pinta cada trozo. */
 const mvx=P?(P.mvx||0):0,mvy=P?(P.mvy||0):0;
 const cand=[];
 for(let cyy=y0-2;cyy<=y1+2;cyy++)for(let cxx=x0-2;cxx<=x1+2;cxx++){
  if(cxx<0||cyy<0||cxx>=CW||cyy>=CHh)continue;
  if(cxx>=x0&&cxx<=x1&&cyy>=y0&&cyy<=y1)continue;
  if(chunkCache.get(cxx+','+cyy))continue;
  const dx=cxx<x0?x0-cxx:cxx>x1?cxx-x1:0;
  const dy=cyy<y0?y0-cyy:cyy>y1?cyy-y1:0;
  const ahead=(mvx>0&&cxx>x1?2:mvx<0&&cxx<x0?2:0)+(mvy>0&&cyy>y1?2:mvy<0&&cyy<y0?2:0);
  cand.push([ahead,Math.max(dx,dy),cxx,cyy]);
 }
 cand.sort((a,b)=>b[0]-a[0]||a[1]-b[1]);
 _chunkGenBudget=6;
 const t0=performance.now();
 for(const c of cand){
  if(_chunkGenBudget<=0)break;
  if(_chunkGenBudget<6&&performance.now()-t0>3)break; /* al menos uno por frame */
  _chunkGenBudget--;getChunk(c[2],c[3]);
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
const TG_RAD={b:'#6a6238',m:'#9a9a52',t:'#c9c96a',h:12}; /* hierba quemada radiactiva */
const TG_RADTRANS={b:'#4a5a30',m:'#7a8a48',t:'#b8bc6e',h:14}; /* transición hierba->radiación */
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
 const ri=(typeof radInfAt==='function')?radInfAt(tx,ty):0;
 let kind=null;
 if(tt===127||tt===128)kind='rad';
 else if(tt===0&&ri>.05)kind='radtrans';
 else if(tt===0)kind=bm===1?'dry':bm===5?'reed':'grass';
 else if(tt===41)kind='reed';else if(tt===32)kind='dune';
 const list=[];
 if(kind){
  const p=tallPatch(tx,ty);
  /* manchones con claros: segundo ruido que apaga zonas enteras */
  const patch=vnoise(tx/7,ty/7,4711);
  const thr=kind==='reed'?.52:kind==='dry'?.72:kind==='dune'?.68:kind==='rad'?(ri>.75?.62:.5):kind==='radtrans'?.48:bm===3?.46:bm===4?.5:.55;
  if(p>=thr&&patch>.32){
   const n=(kind==='dry'||kind==='dune'||kind==='rad')?(p>thr+.22?2:1):(p>thr+.25?3:2);
   const prMax=kind==='reed'?.55:kind==='dry'?.35:kind==='dune'?.45:kind==='rad'?(ri>.75?.42:.62):kind==='radtrans'?.78:.8;
   for(let k=0;k<n;k++){
    const pr=hsU(tx,ty,930+k*7);if(pr>prMax)continue;
    const wx=tx*T+4+hsU(tx,ty,920+k*7)*24,wy=ty*T+13+hsU(tx,ty,921+k*7)*16;
    if(typeof waterPx==='function'&&(waterPx(wx,wy)||waterPx(wx,wy+5)))continue;
    let pal=kind==='reed'?TG_REED:kind==='dry'?TG_DRY:kind==='dune'?TG_DUNE:kind==='rad'?TG_RAD:kind==='radtrans'?(ri>.35?TG_RADTRANS:TG_MEADOW):bm===3?TG_JUNGLE:bm===4?TG_FOREST:TG_MEADOW;
    let form='blades';
    if(kind==='reed')form='reed';
    else if(kind==='dry'||kind==='dune'||kind==='rad'||kind==='radtrans')form=hsU(tx,ty,950+k*7)<.55?'dry':'blades';
    else if(bm===3)form=hsU(tx,ty,950+k*7)<.5?'fern':'broad'; /* selva: helechos y hojas anchas */
    else{const fv=hsU(tx,ty,950+k*7);form=fv<.34?'blades':fv<.56?'tall':fv<.74?'short':fv<.94?'fan':'flower'} /* pradera/bosque: 5 formas */
    if(kind==='grass'&&bm===0){
     const nearCoast=(MAPN>600&&coastField)?(coastField[ty*MW+tx]<=coastSandField[ty*MW+tx]+1.4)
      :(()=>{const dx=wx-islandCX,dy=wy-islandCY;return Math.hypot(dx,dy)>=islandR(Math.atan2(dy,dx))-sandW(Math.atan2(dy,dx))-46})();
     if(nearCoast){pal=TG_DUNE;form='dry'}}
    const _fpal=bm===3?['#e87aa0','#f0f0f0','#d9b13b']:bm===4?['#f0f0f0','#b06ac0','#d9b13b']:['#f0f0f0','#d9b13b','#e87aa0'];list.push({fcol:_fpal[Math.min(2,(vnoise(tx/11,ty/11,4718)*3)|0)],x:wx,y:wy,h:pal.h*(.7+hsU(tx,ty,922+k*7)*.6),pal:pal,ph:hsU(tx,ty,923+k*7)*6.283,seed:tx*131+ty*17+k,form:form,flip:hsU(tx,ty,951+k*7)<.5?-1:1,tone:hsU(tx,ty,952+k*7)});
   }
  }
 }
 _tuftTileCache.set(key,{tt:tt,bm:bm,list:list});
 return list;
}
function collectTufts(cx,cy){
 if(inCave||inTestZone||!M)/* zona de pruebas: hierba sin hierbitas crecidas */{_tuftOut.length=0;return _tuftOut}
 if(_tuftCacheSeed!==mapSeed+'/'+MAPN){_tuftCacheSeed=mapSeed+'/'+MAPN;_tuftTileCache.clear()}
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
  let nx,ny;
  if(coastPts[i].length>3){nx=-coastPts[i][2];ny=-coastPts[i][3]} /* normal real: coastPts guarda hacia el mar; la espuma sube hacia tierra */
  else{nx=islandCX-wx;ny=islandCY-wy;const nl=Math.hypot(nx,ny)||1;nx/=nl;ny/=ny}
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
  /* Curvas suaves por puntos medios (2026-12-15): unir los puntos de
     costa con lineTo dejaba esquinas angulares en la espuma; ahora
     banda mojada, encaje y frente van con cuadráticas, sin rectos
     ni esquinas, siguiendo la curva real de la costa. */
  const strokeSmooth=(pts)=>{
   if(pts.length<2)return;
   X.beginPath();
   X.moveTo((pts[0][0]+pts[1][0])/2,(pts[0][1]+pts[1][1])/2);
   for(let k=1;k<pts.length-1;k++)
    X.quadraticCurveTo(pts[k][0],pts[k][1],(pts[k][0]+pts[k+1][0])/2,(pts[k][1]+pts[k+1][1])/2);
   X.lineTo(pts[pts.length-1][0],pts[pts.length-1][1]);
   X.stroke()};
  const runs=(extra)=>{
   const out=[];let cur=[],lastI=-99;
   for(const v of vis){
    if(cur.length&&v.i-lastI>3){out.push(cur);cur=[]}
    cur.push(ptAt(v,extra));lastI=v.i}
   if(cur.length)out.push(cur);return out};
  /* arena mojada tras el frente: banda ancha translúcida */
  X.strokeStyle='rgba(96,110,96,'+tr.wet+')';X.lineWidth=15;X.setLineDash([]);
  for(const r of runs(-7))strokeSmooth(r);
  /* encaje que queda al retirarse: línea punteada detrás del frente */
  X.strokeStyle='rgba(235,248,252,.42)';X.lineWidth=3;X.setLineDash([7,6,3,9]);
  X.lineDashOffset=-t*14;
  for(const r of runs(-6))strokeSmooth(r);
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
   strokeSmooth(seg.map(v=>ptAt(v,0)));
   _seaFoamStats.chunks++;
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
  /* Ácido por influencia continua (2026-12-15): el brillo/circulitos
     ya no se cortan en el borde del tile BM7. */
  const acidInf=(typeof radInfAt==='function')?radInfAt(tx,ty):0;
  const acid=acidInf>.16;
  const col=acid?'240,255,170':(tt===40||tt===100)?'216,180,255':'198,232,252';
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
   X.fillStyle=acid?'rgba(74,140,44,'+(a*.5).toFixed(3)+')':'rgba(12,44,84,'+(a*.5).toFixed(3)+')';X.fillRect(px,py+2,len,2);
   X.fillStyle='rgba('+col+','+a.toFixed(3)+')';X.fillRect(px,py,len,2);
   n++;
  }
  /* mancha profunda que deriva lento: el agua gana volumen */
  if(n<520&&hsU(tx,ty,1007)>.45){
   const px=Math.round(tx*T+16+Math.sin(t*.25+hsU(tx,ty,1008)*6.283)*7-cx);
   const py=Math.round(ty*T+16+Math.cos(t*.19+hsU(tx,ty,1009)*6.283)*5-cy);
   X.fillStyle=acid?'rgba(90,160,50,.16)':'rgba(14,50,96,.13)';X.beginPath();X.ellipse(px,py,17,8,0,0,6.3);X.fill();n++;
  }
  /* destello de brillo ocasional */
  if(n<520&&hsU(tx,ty,1010)>.72){
   const ph2=(t*.7+hsU(tx,ty,1011))%1;const a2=.55*Math.sin(ph2*Math.PI);
   if(a2>.05){const px=Math.round(tx*T+6+hsU(tx,ty,1012)*20-cx),py=Math.round(ty*T+6+hsU(tx,ty,1013)*20-cy);
    X.fillStyle='rgba(255,255,255,'+a2.toFixed(3)+')';X.fillRect(px,py,3,2);X.fillRect(px+1,py-1,1,4);n++}
  }
  if(acid&&n<520){
   /* circulitos/motitas amarillo-verdosas tipo ácido sulfúrico */
   for(let k=0;k<2&&n<520;k++){
    if(hsU(tx,ty,1050+k)<.35)continue;
    const ph=(t*(.5+hsU(tx,ty,1052+k)*.6)+hsU(tx,ty,1054+k))%1;
    const px=Math.round(tx*T+6+hsU(tx,ty,1056+k)*20-cx);
    const py=Math.round(ty*T+7+hsU(tx,ty,1058+k)*18-cy);
    X.strokeStyle='rgba(240,255,170,'+(.75*Math.sin(ph*Math.PI)).toFixed(3)+')';
    X.lineWidth=1.3;X.beginPath();X.ellipse(px,py,1.5+ph*5,(1.5+ph*5)*.6,0,0,6.283);X.stroke();
    X.fillStyle='rgba(234,247,138,.9)';X.beginPath();X.arc(px,py,1.2,0,6.283);X.fill();
    n++;
   }
   if(hsU(tx,ty,1060)>.86&&typeof radPuddleSheet==='function'){
    const sheet=radPuddleSheet();
    if(sheet){const idx=12+Math.floor(((t*.5+hsU(tx,ty,1061))%1)*5);
     X.save();X.globalAlpha=.4;X.imageSmoothingEnabled=false;
     X.drawImage(sheet,(idx%11)*48,Math.floor(idx/11)*32,48,32,
      Math.round(tx*T+16-cx)-15,Math.round(ty*T+16-cy)-10,30,20);
     X.restore();n++}
   }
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
    const off=2+ph3*5+(vnoise((tx*T+s2*7)/20,(ty*T+d*9)/20,1080)-.5)*7; /* entra y sale ondulada, sin fila recta */
    let px,py;
    if(d===0){px=tx*T+4+s2*7+hsU(tx,ty,1030+s2)*3-cx;py=ty*T+off-cy}
    else if(d===1){px=tx*T+4+s2*7+hsU(tx,ty,1030+s2)*3-cx;py=ty*T+T-off-2-cy}
    else if(d===2){px=tx*T+off-cx;py=ty*T+4+s2*7+hsU(tx,ty,1040+s2)*3-cy}
    else{px=tx*T+T-off-3-cx;py=ty*T+4+s2*7+hsU(tx,ty,1040+s2)*3-cy}
    X.fillStyle=acid?'rgba(240,255,170,'+a3.toFixed(3)+')':'rgba(240,250,255,'+a3.toFixed(3)+')';
    const fr=1.6+hsU(tx*3+s2,ty*3+d,1070)*1.4;
    X.beginPath();X.ellipse(Math.round(px),Math.round(py),fr,fr*.62,hsU(tx,ty,1071+s2)*3,0,6.283);X.fill();n++;
   }
  }
 }
}
const _E=[],_walls=[],_wallPool=[],_drawables=[],_drawPool=[];
const _elHp=$('hpb'),_elSt=$('stb'),_elHg=$('hgb'),_elRad=$('radb');function _barW(el,v){const w=Math.round(v*2)/2;if(el._w!==w){el._w=w;el.style.width=w+'%'}}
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
 const cx=Math.round(camX+ox),cy=Math.round(camY+oy);const _pon=(typeof _perf!=='undefined'&&_perf.on);let _t0=0;if(_pon)_t0=performance.now();drawMapChunks(cx,cy);if(_pon)_perf.sec.chunks=performance.now()-_t0;drawDecals(cx,cy);if(typeof drawPuddles==='function')drawPuddles(cx,cy);if(typeof drawRadPools==='function')drawRadPools(cx,cy);if(typeof drawLeaves==='function')drawLeaves(cx,cy,true); /* hojas en el suelo: capa suelo, DEBAJO de personaje/zombis (2026-12-12) */if(typeof drawCaveDrips==='function')drawCaveDrips(cx,cy,true); /* goteo cueva: sombra y ondita en capa suelo */if(typeof drawDynamiteGround==='function')drawDynamiteGround(); /* dinamita: capa suelo, antes que personaje/zombis (2026-12-10) */if(typeof drawWallFire==='function')drawWallFire(cx,cy);const lx=P.x-cx,ly=P.y-12-cy;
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
 if(typeof drawPuddleFx==='function')drawPuddleFx(cx,cy);if(typeof drawCaveDrips==='function')drawCaveDrips(cx,cy,false); /* gota en el aire, encima del personaje */if(typeof drawMeteorFall==='function')drawMeteorFall(cx,cy);if(typeof drawLeaves==='function')drawLeaves(cx,cy,false); /* hojas en el aire: ENCIMA de personaje/zombis */for(const p of Pa){const px=Math.round(p.x-cx),py=Math.round(p.y-cy);if(p.k==='p')R(px-1,py,3,1,'rgba(190,214,222,.35)');else if(p.k==='c')R(px-1,py,2,1,'#d9b13b');else if(p.k==='f')drawFlameParticle(p,px,py);else if(p.k==='r'){const _a=Math.min(1,p.l);X.globalAlpha=_a*.28;disc(X,px,py,p.s*2.1,p.c);X.globalAlpha=_a;disc(X,px,py,p.s,p.c);disc(X,px,py,Math.max(1,p.s*.45),'#f4ffb0');
   X.strokeStyle='rgba(234,247,138,'+(_a*.55)+')';X.lineWidth=1;X.beginPath();X.ellipse(px,py,p.s*(1.25+.35*Math.sin(performance.now()/240+(p.ph||0))),p.s*.8,0,0,6.283);X.stroke();X.globalAlpha=1} /* partícula redonda radiactiva */else if(p.k==='g'){Ln(px,py,px-p.vx*.028,py-p.vy*.028,p.c,1.5);R(px-1,py-1,2,2,p.c)} /* chispa: trazo corto según su velocidad */else R(p.x-cx,p.y-cy,p.s,p.s,p.c)}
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

 if(typeof drawFog==='function')drawFog(cx,cy);if(typeof drawRadFog==='function')drawRadFog(cx,cy); /* niebla baja: velo tras la oscuridad del amanecer, bajo la interfaz */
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
 _barW(_elHp,P.hp);_barW(_elSt,P.st);_hudH('hungerRow',gameMode!=='supervivencia');_hudH('radRow',gameMode!=='supervivencia');if(gameMode==='supervivencia'){_barW(_elHg,Math.max(1,Math.min(100,P.hunger===undefined?100:P.hunger)));if(_elRad)_barW(_elRad,Math.max(0,Math.min(100,P.rad||0)));
  const _rt='NIVEL DE RADIACIÓN: '+Math.round(Math.max(0,Math.min(100,P.rad||0)))+' / 100 %';
  const _rr=$('radRow');if(_rr&&_rr.dataset.tip!==_rt)_rr.dataset.tip=_rt}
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
 /* Fuera del mapa es mar (antes el índice BM se salía y podía salir
    hierba en la esquina del minimapa). */
 if(tx<0||ty<0||tx>=MW||ty>=MH)return'#20598e';
 const t=(M[ty]&&M[ty][tx]!==undefined)?M[ty][tx]:0;
 const bm=BM?BM[ty*MW+tx]:0;
 const _rgbOf=c=>c[0]==='#'?[(parseInt(c.slice(1),16)>>16)&255,(parseInt(c.slice(1),16)>>8)&255,parseInt(c.slice(1),16)&255]:c.match(/\d+/g).map(Number);
 const _mix=(a,b,f)=>{const A=_rgbOf(a),B=_rgbOf(b);
  return 'rgb('+Math.round(A[0]+(B[0]-A[0])*f)+','+Math.round(A[1]+(B[1]-A[1])*f)+','+Math.round(A[2]+(B[2]-A[2])*f)+')'};
 if(typeof inBunker!=='undefined'&&inBunker){return({111:'#8a8f88',112:'#2c2f33',113:'#ffcf3f',114:'#d9c9a0',115:'#c89858',116:'#5a6a4a',117:'#ffd75e',118:'#7ae08a',119:'#ff8c1a',120:'#efe0bd',125:'#ffe98a',126:'#d9b13b'})[t]||'#2c2f33'}
 if(inCave){if(t===99)return'#d9a441';if(t===82)return'#6b5a43';return'#241a12'}
 if(t===109)return'#565b61';if(t===110)return'#efe0bd';if(t===122)return'#8a8174';if(t===121)return'#9aa0a8';if(t===123)return'#ffd166';if(t===124)return'#7ae08a';
 /* Mar con degradado por profundidad (campo firmado en 850): azul
    oscuro bonito lejos, turquesa somero junto a la costa. */
 if(t===19){
  if(MAPN>600&&coastField&&tx>=0&&ty>=0&&tx<MW&&ty<MH){
   const f=coastField[ty*MW+tx];
   return f>-1?'#3f8ab5':f>-3?'#2e6ea6':f>-7?'#20598e':'#143d6b';
  }
  return'#20598e';
 }
 /* Aguas con su color REAL del terreno (Stiven 2026-12-15): lago y
    arroyo azules como se ven jugando, río azul, cascada celeste y
    SOLO las pozas del pantano moradas; el manglar vive en esa agua
    morada, así que su tile también es morado en minimapa/mapa. */
 if(t===37)return bm===7?'#7fc94e':'#2f7fc4';
 if(t===39)return bm===7?'#a8e85e':'#54b8e8';
 if(t===43)return bm===7?'#7fc94e':'#2a6fb4';
 if(t===40||t===100)return bm===7?'#7fc94e':'#7a4fa3';
 if(t===38)return'#8a5f30'; /* puente de madera, como en el terreno */
 if(t===98||t===99)return'#d9a441';
 if(t===90||t===92){const _m=(typeof wallMatAt==='function')?wallMatAt(tx,ty):'madera';
   return t===92?({madera:'#d8a868',piedra:'#c8c0b0',ladrillo:'#f09a6a',hierro:'#8a8a96'}[_m]||'#d8a868')
                :({madera:'#a8763a',piedra:'#b0a898',ladrillo:'#d87a52',hierro:'#5a5a66'}[_m]||'#a8763a')}
 if(t===93)return'#e8d8b0';
 if(t===91)return'#7d6444';
 if(t>=94&&t<=97)return floorPaintDef(t).mm;
 if(t===25||t===26||t===27)return'#9a7a58';
 if(t===104)return'#d12bff';
 if(t===105)return'#8a5a30';if(t>=101&&t<=103)return'#c2b096';if(t===108)return'#efe0bd';
 if(t===107)return'#8a6a44';
 if(t===21)return'#1f8a54';
 if(t===22||t===23||t===30||t===31||t===42)
  return bm===3?'#145c34':bm===4?'#1e5c38':bm===5?'#2e6b4a':bm===1?'#6b7a3a':'#2e7a3c';
 if(t===129)return'#b8e83e';if(t===127)return'#a8904a';if(t===128)return'#85683c';
 if(t===130)return'#8a7f72';if(t===131)return'#655c50';
 if(t===20)return'#e2c078'; /* arena de playa del terreno */
 if(t===32)return typeof drySoilColAt==='function'?drySoilColAt(tx*T+16,ty*T+16,'sand'):'#e0bd72';
 if(t===1||t===13||t===58||t===59||t===60)return'#6b5a42'; /* sendero/tierra reales */
 /* Ciudad con su color real (antes caía a hierba de pradera). */
 if(t===11||t===14||t===15||t===56||t===57||t===61||t===62||t===63)return'#3a3a3e';
 if(t===44||t===34||t===35||t===36||t===45||t===46||t===47||t===51||t===52||t===53||t===54||t===55||t===60||t===64||t===65)return'#8a8a82';
 if(t===48)return'#9a8f7a';if(t===49)return'#a89a80';if(t===50)return'#7a7a72';
 if(t===12||t===16)return'#7a7264';
 /* Pantano: café-oliva real del terreno mezclado con musgo verde
    para que se lea pantano y no café seco; pozas moradas arriba. */
 if(t===41||bm===5)return typeof drySoilColAt==='function'?_mix('#3f5a34',drySoilColAt(tx*T+16,ty*T+16,'swamp'),.62):'#4e4633';
 /* Radiactiva y ruinas con el suelo seco continuo real del terreno,
    no un color plano inventado. */
 if(bm===7)return typeof drySoilColAt==='function'?drySoilColAt(tx*T+16,ty*T+16,'rad'):'#8a7648';
 if(bm===6)return typeof drySoilColAt==='function'?drySoilColAt(tx*T+16,ty*T+16,'dirt'):'#6b5a42';
 const h=hs(tx,ty,777);
 if(bm===3)return h<.33?'#27a35c':h<.66?'#1f9250':'#32b468';
 if(bm===4)return h<.33?'#2f6b46':h<.66?'#285c3c':'#387a50';
 if(bm===1)return h<.33?'#d8b96e':h<.66?'#cbaa5e':'#e4c67e';
 return h<.33?'#63a844':h<.66?'#57963c':'#71b44e';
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
   aunque antes se hubiera acercado. Leyenda: Tú (flechita del
   minimapa), Tu base solo si hay bandera colocada (con varias, el
   color de la primera) y Cuevas (cuadrado amarillo). */
let bigMapOpen=false,bigMapZoom=1,bigMapCX=0,bigMapCY=0,bigMapView=null;
let _bigMapBase=null,_bigMapDrag=null;
/* Mar del mapa grande en UN solo tono continuo (Stiven 2026-12-15):
   el azul de dentro y el de fuera (lo que sobra a los lados) son el
   mismo, sin corte rectangular visible. El minimapa conserva su
   degradado por profundidad; en el mapa grande manda la continuidad. */
const BIGMAP_SEA='#174a7c';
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
   g.fillStyle=surf.M[ty][tx]===19?BIGMAP_SEA:mmTileColor(tx,ty);
   g.fillRect(tx,ty,1,1)}
 }finally{M=_M;MW=_MW;MH=_MH;BM=_BM;inCave=_cave;if(typeof inBunker!=='undefined')inBunker=_bunk}
 _bigMapBase=cv;return cv}
/* Leyenda inferior (Stiven 2026-12-15): Tú con la misma flechita del
   minimapa, Cuevas con cuadrado amarillo y Tu base solo si hay alguna
   bandera colocada; con varias banderas manda el color de la primera. */
function updateBigMapLegend(){
 const item=$('bigMapLegendBase'),icon=$('bigMapLegendBaseIcon');
 if(!item||!icon)return;
 const flags=(typeof placedFlags!=='undefined'&&Array.isArray(placedFlags))?placedFlags:[];
 if(!flags.length){item.hidden=true;return}
 const first=flags[0]||{};
 const cols=(typeof FLAG_COLORS!=='undefined'&&FLAG_COLORS[first.color||0])||['#1e3a8a','#2e56c8'];
 icon.style.background=cols[0];
 item.hidden=false}
function drawBigMap(){
 const cv=$('bigMapCv');if(!cv||!bigMapOpen||!P)return;
 const dpr=Math.min(2,window.devicePixelRatio||1);
 const W=Math.max(320,Math.round(cv.clientWidth*dpr)),H=Math.max(240,Math.round(cv.clientHeight*dpr));
 if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}
 const g=cv.getContext('2d');g.imageSmoothingEnabled=false;
 /* Lo que sobra es el MISMO azul del mar de dentro: un solo tono
    continuo, sin corte (antes degradado distinto = dos azules). */
 g.fillStyle=BIGMAP_SEA;g.fillRect(0,0,W,H);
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
 updateBigMapLegend(); /* Tu base solo con bandera; color de la primera */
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
