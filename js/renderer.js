/* renderer.js — Render: chunks, tiles, objetos, luz, clima y personajes.
   Scripts clásicos con globales compartidas: cargar en el orden de index.html. */
/* ---------- DIBUJO ---------- */
const R=(x,y,w,h,c)=>{X.fillStyle=c;X.fillRect(Math.round(x),Math.round(y),w,h)};
function Ln(x0,y0,x1,y1,c,t){x0=Math.round(x0);y0=Math.round(y0);x1=Math.round(x1);y1=Math.round(y1);const dx=Math.abs(x1-x0),dy=-Math.abs(y1-y0),sx=x0<x1?1:-1,sy=y0<y1?1:-1;let e=dx+dy;for(;;){R(x0,y0,t,t,c);if(x0===x1&&y0===y1)break;const e2=2*e;if(e2>=dy){e+=dy;x0+=sx}if(e2<=dx){e+=dx;y0+=sy}}}
/* Punta exacta del cañón: cada dibujo del arma en la mano registra el
   píxel real de la punta (coords de mundo) y el destello y la bala
   nacen de ahí, no de un offset genérico desde el centro. Largo del
   cañón por arma (unidades locales del dibujo): pistola, escopeta,
   subfusil, rifle. */
const GUN_LEN=[11.5,16.5,13.5,18,0,12,19,16,11,13,15,20,17]; /* índices WP 0-12 */
let _muzzleW=null;
function _regMuzzle(sx,sy,wi){_muzzleW={x:sx+camX,y:sy+camY,wi:wi,t:performance.now()}}
/* Reflector de la linterna y llama de la antorcha en mano (solo pruebas): cada dibujo del sprite registra el pixel
   real del reflector/llama en pantalla y el haz y su brillo nacen de
   ahi. Antes el haz nacia de un punto fijo del centro del personaje
   (lx,ly) y solo coincidia hacia derecha/arriba; hacia abajo/izquierda
   salia corrido respecto a la linterna en la mano. */
let _lampW=null,_torchW=null;
function _regLamp(sx,sy){_lampW={x:sx,y:sy,t:performance.now()}}
function _regTorch(sx,sy){_torchW={x:sx,y:sy,t:performance.now()}}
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
/* Llama del cuerpo que arde: hoja de sprites Pixelbolt v7 que aprobé (2026-12-11), generada con la guía de fuego de Pixelbolt
   (simulación de fluidos, MIT; receta nuestra en
   llama_zombi_pixelbolt_receta.json). UNA sola llama unida de un solo
   emisor, nunca 3 llamitas: 16 frames de 192x192 en rejilla 8x2, un
   frame cada 190 ms (ciclo de 3,04 s; a 110 ms se leía
   acelerada, como a x5, también en pantallas de 144 Hz: el frame va por
   reloj real performance.now, no por conteo de frames, así que a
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
function burnFlameImg(){if(_burnFlameImg)return _burnFlameImg;if(typeof document==='undefined')return null;const im=new Image();im.src='data:image/webp;base64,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';_burnFlameImg=im;return im}
/* Charcos de lluvia (piloto Pixelbolt, 2026-12-11): cuerpo del charco
   en el suelo casi TRANSPARENTE (corrección que hice 22:02: nada de
   masa azul tipo slime; se ve el suelo de debajo, solo un velo húmedo
   con brillo/onda sutil) y salpicadura/ondas con la hoja Pixelbolt
   charco_salpica (48x32 por frame, rejilla 11x2: salpica 0-11, onda
   12-21), también en tono transparente. La lógica (formación tras
   minutos de juego de lluvia, crecimiento gradual, secado lento fuera
   de vista) vive en puddleTick (update.js). */
let _puddleImg=null;
function puddleImg(){if(_puddleImg)return _puddleImg;if(typeof document==='undefined')return null;const im=new Image();im.src='data:image/webp;base64,UklGRggDAABXRUJQVlA4TPwCAAAvD8IPEDegpm0jOFkQ391+82GooraN2FwBjJvU7ntkApbRFfCrIAABzH8AYO/pntWNnu0LJGnbG7cN0V4A/0PR604HqALlAM4j7sOk0LrsoPufwaIFxI8sd25E/yFIkhu3WR46YDkbgFhJxg/C/9wa04+Cn2u6rUCoybXDxFMmeAN2m85OmHJNrrOsAyZyLlAKdHtQtdNuyuQIS6ZjrNrZoIVTxwdfKLHrKDkeow6woQMxlRxtPocTcqzZtamV9jFV2SkoGAroGO3EwzEuVAeYfJbvY1AZyCNVmLpQaUfwuTkKPqXJ5LLUxKlqZ9OhhSNsxSoDLSZH6lVq1idP3Y7o+SOF4lXi0vksVUsuOdp0eKJQHIrFaD5g+7T1O4hz9Or5VQo6T4+dF1Pns0w65W4gm06oCRk6kGNFcQrBTLzG7wAFO3/pLDh8uKTfALjw5t3SLiy57rus6ug5GPCsOkbYdIifv8+LdnvSDgnBTjwQcEgHc7RuR47BJegA4HIQiqqCHONJdRxHT/8oS/PF8VmjD73q4Pl/wTKOg4MoAssnHSKTnXZcay7gHE3pn+eUVFNgW84xwyXoAfM8T8kTFV3a2JE98jg+uLqINKbXLkeLc+JenA8WEIl0KT6L1+t0ghLIWp5VUTOKUqXVsJSBeE7QxDDNPCtQNDmeExKWNnYWnvLJejI+jK+s/XO/i/856pJ8ALocH1Aoqb+H2MuTFaG/J+7jaqJWYoSSKEDINpeExRNCNloifbTw8OHsz4gFWQ3EtbVeIkQcn+4FAHrBSqKeaRcvPGOwzSyy0IzBhMRmEhN30k534p+u8DbYiwgcy5OlaXH1Ys5xNa9tMxqa5FIBH6E3dyKynH/J6SvsAJzZKxJBVlhW85pxscua+FIIri7iv2xnfjkAvSi+m3lu+ddF+38Xduj36l36PX/j9e59HPPclLU3X+/ewfSaE9qy9tbr3buHlXp3CJuvd+/fJPG8er3xevcenhaJ7emN17v39LJt17tv8HPLb9cWAA==';_puddleImg=im;return im}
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
function explosionImg(){if(_explosionImg)return _explosionImg;if(typeof document==='undefined')return null;const im=new Image();im.src='data:image/webp;base64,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';_explosionImg=im;return im}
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
   ORDEN DE DIBUJO: dos
   pasadas. groundPass=true dibuja SOLO las hojas en el suelo (h=0),
   en capa de suelo ANTES que personaje/zombis: al pisarlas quedan
   bajo los pies. groundPass=false dibuja SOLO las del aire (h>0),
   DESPUÉS de las entidades: vuelan por encima del personaje. */
let _leafImg=null;
function leafImg(){if(_leafImg)return _leafImg;if(typeof document==='undefined')return null;const im=new Image();im.src='data:image/webp;base64,UklGRhQCAABXRUJQVlA4TAcCAAAvf8ALEHegNJKt5jeQSvjq918KNoPCZhSNKIokNYIfP2rtowINGDgjAAXRoDaSVYUqiOh/KMt+7C7B/AcQmJ9XMRhZRzD88xDtusDD1+PdZ48okFjmMgJcZ/vXKj+gxQ8OM+mONt2QNvkjY5Pmj7vNegG9BMJul+BXcMJmTUeS/0F2uIie3+/DdYrovyO3bSTJuXXPjFkL5hH0G5jQ/mBn6LmaxYuiGhZ9BCIcwIWddshVruvaRY+b17wg0hwUEUmHdCFnPOG5ZVlifXE5c0pEOj/DfN35GZstM+8RcAjXC86LvoitIxte4NkEC8JIOmABdIZaz9hoH2Mt9mlCE59KAg7gwo91pM9fOMe319rgnvwzjW99sNNvaVQsLUFQwaLWQYQDuLDT8rmqsbHRKnoaFxUvCBQHBUTSIV3IGY+2NJYQUaxW1oY3iEgtDjNfw+KwxZa52ELAIVwvOFfaAraObHhBi0WwwA+kAxZAp6/UsIX2MVZin0YV+N8BDuDCj1Wgtl84x7fXWuCe/DNNkvtgZ9LhGJaONK1iMTsgwgFc2JlLuMpxnFzR4zwaXpAaDkqJpEO6kPPwtsMpzXJonp4Lu0RkHgvM1/5YyLFlPnYQcAjXC86nzpStIxte0JEjWJCk0gELoDMxppBD+3hoxD7dGuJTTcABXPixSc3eC+f49tocuCe/yCEA';_leafImg=im;return im}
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
function fogImg(){if(_fogImg)return _fogImg;if(typeof document==='undefined')return null;const im=new Image();im.src='data:image/webp;base64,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';_fogImg=im;return im}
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
 /* Contorno FIJO (el charco encerrado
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
  X.fillStyle='rgba(150,220,80,.10)';X.fill();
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
  for(let k=0;k<22;k++){
   const h=hsU(seed%997,k,6640),h2=hsU(seed%991,k,6641);
   if(h<.58)continue; /* juncos sueltos, sin borde cerrado */
   const ang=k/22*6.283185307+h2*.12;
   let wob=1;for(const q of (p.w||[]))wob+=q[1]*Math.sin(q[0]*ang+q[2]);
   const lx=Math.cos(ang)*p.rx*T*wob,ly=Math.sin(ang)*p.ry*T*wob;
   const ca=Math.cos(p.rot||0),sa=Math.sin(p.rot||0);
   const bx=sx+lx*ca-ly*sa,by=sy+lx*sa+ly*ca;
   const nx=Math.cos(ang),ny=Math.sin(ang);
   X.strokeStyle='rgba(96,72,34,.4)';X.lineWidth=1.1;
   X.beginPath();X.moveTo(bx,by);
   X.quadraticCurveTo(bx-nx*4,by-ny*4+1,bx-nx*8,by-ny*8+2);X.stroke();
   const blades=2+((h2*2)|0);
   for(let j=0;j<blades;j++){
    const bh=hsU(seed%983,k*7+j,6642);
    const lean=(bh-.5)*6,hh=4.5+bh*6;
    X.strokeStyle=['rgba(138,138,58,.6)','rgba(168,160,74,.55)','rgba(111,122,52,.55)'][(k+j)%3];X.lineWidth=1.2;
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
let llamaJugadorModo='llamitas'; /* mi llama: 'llamitas' o 'una', para comparar */
function drawBurnFlames(sx,sy,scale,seed,featherBase){
 const s=scale||1;
 disc(X,sx,sy-16,Math.round((featherBase?18:11)*s),'rgba(232,116,44,.16)');
 const im=burnFlameImg();
 if(!im||!im.complete||!im.naturalWidth)return; /* aún cargando: solo resplandor */
 const off=Math.floor((((seed||0)*0.61803)%1+1)%1*16);
 const f=(Math.floor(performance.now()/190)+off)%16; /* 190 ms/frame por reloj real: ritmo normal de llama, igual a 60 que a 144 FPS; a 110 se leia acelerada */
 /* En cuerpos mi llama va un 40% menos ancha para no sobrepasar
    mucho mi sprite ni el del enemigo; en fogata y antorcha dejo
    el ancho de siempre. */
 const w=(featherBase?86:86*.6)*s,h=46*s,fx=(f%8)*192,fy=Math.floor(f/8)*192;
 const dx=Math.round(sx-w/2),dy=Math.round(sy-10*s-h),dw=Math.round(w),dh=Math.round(h);
 X.imageSmoothingEnabled=false;
 X.drawImage(im,fx,fy,192,192,dx,dy,dw,dh);
 if(featherBase){
  /* En la fogata no muevo la llama de su centro: solo fundo su borde
     inferior, porque el último renglón del cuadro quedaba como un
     corte recto sobre los troncos. Repito franjas cada vez más
     transparentes unos pocos píxeles hacia abajo y dejo una brasa
     ovalada debajo, para que nazca de la madera y no de una regla. */
  const baseY=dy+dh;
  X.save();
  for(let i=0;i<6;i++){
   X.globalAlpha=.52*(1-i/6);
   X.drawImage(im,fx,fy+174+i*3,192,3,dx,baseY+i*Math.max(1,Math.round(2.2*s)),dw,Math.max(1,Math.round(2.4*s)));
  }
  X.globalAlpha=1;
  const pulse=.82+Math.sin(performance.now()/170+(seed||0))*.18;
  X.fillStyle='rgba(232,116,44,.48)';
  X.beginPath();X.ellipse(sx,baseY+2*s,15*s*pulse,3.2*s,0,0,6.3);X.fill();
  X.fillStyle='rgba(255,209,102,.62)';
  X.beginPath();X.ellipse(sx,baseY+1.4*s,8.5*s*pulse,2*s,0,0,6.3);X.fill();
  X.restore();
 }
}
/* Chorro continuo del lanzallamas: cono en capas desde la boca del cañón. */
function drawFlameJet(mx,my,aim){const t=performance.now()/1000;const L=96+Math.sin(t*17)*10+Math.sin(t*26)*6,W=13+Math.sin(t*13)*2; /* chorro: aleteo por tiempo real, más natural */X.save();X.translate(mx,my);X.rotate(aim);const cone=(len,wid,col)=>{X.fillStyle=col;X.beginPath();X.moveTo(0,-wid*.28);X.quadraticCurveTo(len*.45,-wid,len,0);X.quadraticCurveTo(len*.45,wid,0,wid*.28);X.closePath();X.fill()};cone(L,W,'rgba(200,40,20,.85)');cone(L*.86,W*.72,'#e8742c');cone(L*.68,W*.5,'#ff9a3a');cone(L*.48,W*.3,'#ffd166');cone(L*.3,W*.16,'#fff3b0');X.restore()}
/* Partícula de fuego (k:'f'): gota con núcleo, no cuadrado. Se encoge
   y se apaga con la edad; la semilla se guarda en la propia partícula. */
/* Humitos de explosion estilo Pixelbolt: nada de cuadrados. Cada
   humito es una nubecita de lobulos redondos escalonados (disc),
   con luz arriba, sombra abajo, balanceo suave y desvanecido al
   final de su vida. Vale para granada, dinamita, cohete, barril
   explosivo, zombi explosivo, meteorito y vegetacion quemada:
   todos empujan particulas k:'s' y se dibujan aqui. */
function _smokeShade(c,f){
 const m=/^#([0-9a-f]{6})$/i.exec(c||'');if(!m)return c||'#6a6a6a';
 const n=parseInt(m[1],16);
 const ch=v=>Math.max(0,Math.min(255,Math.round(v*f)));
 return 'rgb('+ch(n>>16&255)+','+ch(n>>8&255)+','+ch(n&255)+')';
}
function drawSmokeParticle(p,px,py){
 if(p._ss===undefined){p._ss=Math.random()*10;p._l0=p.l||1}
 const age=1-Math.max(0,Math.min(1,p.l/(p._l0||1)));
 const a=.5*Math.min(1,age*7+.3)*(1-age*age);
 if(a<=.01)return;
 const r=Math.max(2,p.s*.58);
 const wob=Math.sin(performance.now()/280+p._ss*7)*r*.16;
 X.globalAlpha=a;
 disc(X,px,py,Math.round(r),p.c);
 disc(X,Math.round(px-r*.55),Math.round(py+r*.2),Math.max(1,Math.round(r*.62)),_smokeShade(p.c,.72));
 disc(X,Math.round(px+r*.58),Math.round(py+r*.14),Math.max(1,Math.round(r*.58)),p.c);
 disc(X,Math.round(px+wob),Math.round(py-r*.5),Math.max(1,Math.round(r*.66)),_smokeShade(p.c,1.22));
 X.globalAlpha=a*.75;
 disc(X,Math.round(px-r*.24),Math.round(py-r*.2),Math.max(1,Math.round(r*.4)),_smokeShade(p.c,1.45));
 X.globalAlpha=1;
}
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
/* Punos alternados cuerpo a cuerpo: SOLO
   zombis cuerpo a cuerpo (normal, corredor, tanque y jefe). Escupidor,
   hinchado y explosivo quedan fuera con su ataque propio, sin punos.
   atkAnim dura.8 s y arranca en el golpe real (dano al jugador o al
   muro, update.js): dentro de ese ciclo van DOS punos al frente, uno
   con cada brazo intercalado (el primero ya sale extendido al impactar
   y el segundo llega a mitad de ciclo); el brazo que empieza alterna
   en cada ataque (e.atkSide). Devuelve extension 0..1 por brazo. */
function zPunch(e,side){
 if(!(e.atkAnim>0))return 0;
 const ph=1-e.atkAnim/.8, first=(e.atkSide||0)===0?-1:1;
 const peak=side===first?.42:.80; /* primer puno toca a los 0,34 s, cuando llega el dano */
 return Math.max(0,1-Math.abs(ph-peak)/.30);
}
function zPunchVec(e){return [[0,-1],[1,0],[0,1],[-1,0]][e.dir||2]}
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
/* Estandarizo la cabeza de cada zombi al tamano de la del normal
   (10x9 px de contorno en pantalla; la del normal mide 9,6x8,9 y es
   mi referencia). Escalo solo el bloque de la cabeza alrededor de su
   centro, despues del giro de mirada, para conservar los rasgos de
   cada tipo sin tocar cuerpo ni colision. El jefe no pasa por aqui:
   conserva su cabeza grande de 18x13. */
function zHeadStd(c,cx,cy,fx,fy){c.translate(cx,cy);c.scale(fx,fy);c.translate(-cx,-cy)}
/* ============================================================
   ZOMBI NORMAL — 6 variantes (2026-12-08, sin IA)
   Método 2 que elegí: manos caídas a los lados.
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
   pelo:'#5a4a3a',peloL:'#7c6a54',parche:'#a89a6a',torso:'cuadros',cabello:'calva'},
  {nombre:'Militar: uniforme verde, casco y chaleco',
   camisa:'#4a5d3a',camisaL:'#64784c',camisaD:'#35452a',camisaDD:'#27331e',
   pantalon:'#3e4f30',pantalonL:'#556843',pantalonD:'#2c3a22',
   pelo:'#2c2c2c',peloL:'#4a4a4a',parche:'#6e7a52',torso:'militar',cabello:'casco'},
  {nombre:'Cazador: chaqueta de cuadros y gorra',
   camisa:'#7a4a2c',camisaL:'#9c653c',camisaD:'#5d3820',camisaDD:'#422812',
   pantalon:'#4c4234',pantalonL:'#665a48',pantalonD:'#362e24',
   pelo:'#6e6258',peloL:'#8c8074',parche:'#8a6a4a',torso:'cuadros',cabello:'gorra',
   gorra:'#5d4a2c',gorraL:'#7c653c',gorraD:'#422f1a'}
];

function drawZombieNormalVariante(c,cx,gy,s,e,variante){
  const V=ZOMBI_NORMAL_VARIANTES[Math.min(ZOMBI_NORMAL_VARIANTES.length-1,Math.max(0,(variante|0)-1))]||ZOMBI_NORMAL_VARIANTES[0];
  const {P,shadow}=_zVarHelper(c,cx,gy,s);
  /* Mi cuerpo tambien gira en 8 direcciones, como el del jugador:
     de perfil se estrecha y de espaldas no se ven el parche ni la
     mancha de frente. Antes solo giraba la cabeza y el torso, los
     brazos y las botas quedaban de frente en las 8 direcciones. */
  const hd0=zHead(e),zfx=hd0.fx,zfy=hd0.fy;
  const zPerfil=Math.abs(zfx)>.8,zEspaldas=zfy<-.35;
  const sw=Math.sin(e.ph||0), bob=-Math.abs(sw)*1.25, hit=e.f>0;
  const O='#232d1a';                                   /* contorno */
  const sk=hit?'#e88a7a':'#9cbc64', skL='#c6e28c', skD='#6f9043', skDD='#4e6a2e';
  const sh=hit?'#e85a5a':V.camisa, shL=V.camisaL, shD=V.camisaD, shDD=V.camisaDD;
  const pa=V.pantalon, paL=V.pantalonL, paD=V.pantalonD;
  const hair=V.pelo, hairL=V.peloL, stain='#6e2f22', patch=V.parche;
  shadow(9.5);
  c.save();c.translate(cx,gy);c.scale(1-.42*zfx*zfx,1);c.translate(-cx,-gy); /* perfil estrecho de verdad, no frente apretado */
  /* --- piernas: misma geometría siempre --- */
  const liftL=Math.max(0,sw)*4.6, liftR=Math.max(0,-sw)*4.6;
  function leg(x,lift,flip,lejos){
    const top=-14+bob, bot=-lift;
    const pa2=lejos?paD:pa,paL2=lejos?pa:paL;
    P(x-0.7,top,6.6,bot-top,O); P(x,top,5.2,bot-top-2.4,pa2);
    P(x+2,top+0.6,1.2,bot-top-5,paL2); P(x+4.2,top,1,bot-top-2.4,paD);
    if(zEspaldas){P(x+0.9,top+1.1,3.4,2.1,paD)}
    else if(flip){
      P(x+1.2,top+5.4,3,2.6,sk); P(x+1.8,top+6,1.8,1.4,skL);
      P(x+0.8,top+5,0.8,3.4,paD); P(x+4.4,top+5,0.8,3.4,paD);
    }else{
      P(x+1,top+5,3.2,3,patch); P(x+1,top+5,3.2,0.7,'#c4a56e');
      P(x+1.3,top+5.4,0.6,0.6,O);P(x+2.6,top+5.4,0.6,0.6,O);P(x+3.8,top+5.4,0.6,0.6,O);
      P(x+1.3,top+7.2,0.6,0.6,O);P(x+2.6,top+7.2,0.6,0.6,O);P(x+3.8,top+7.2,0.6,0.6,O);
    }
    P(x-0.7,bot-4.6,6.6,1.4,paD);
    P(x+0.2,bot-3.4,1.1,0.9,pa2); P(x+3.6,bot-3.4,1.1,0.9,pa2);
    /* bota segun la direccion: puntera al lado de perfil, talon
       de espaldas sin brillo, brillo centrado de frente */
    const bOff=zPerfil?(lejos?-Math.sign(zfx)*.4:Math.sign(zfx)*.8):0;
    if(zPerfil&&lejos){const sg=Math.sign(zfx);
      P(x+2.6-sg*3.2,bot-2.6,1.8,2.6,O);P(x+2.6-sg*3.2,bot-.7,1.8,.7,'#241a10');return}
    P(x-1.1+bOff,bot-3.2,7.4,3.2,O); P(x-0.7+bOff,bot-3,6.6,2,lejos?'#38271a':'#4a3421');
    P(x-0.7+bOff,bot-3,6.6,0.8,'#6e5136');
    if(zPerfil)P(x+(zfx>0?3.4:-0.2)+bOff,bot-2.6,2.2,0.6,'#cbb894');
    else if(!zEspaldas)P(x+1.3,bot-2.6,2.6,0.6,'#cbb894');
    else P(x+2.35,bot-3,0.5,2,'#241a10');
    P(x-1.1+bOff,bot-1,7.4,1,'#241a10');
  }
  const zSep=3.7*(1-.74*Math.abs(zfx)),zOff=zfx*1.1,zSt=sw*zfx*2.4;
  const zLX=zOff-zSep-2.6+zSt,zRX=zOff+zSep-2.6-zSt;
  if(zfx>0.2){leg(zLX,liftL,false,true);if(e.dm&&e.dm.leg){P(zRX,-14+bob,5.2,5,paD);P(zRX+.5,-9.6+bob,4.2,2.2,skD)}else leg(zRX,liftR,true,false)}
  else if(zfx<-0.2){leg(zRX,liftR,true,true);if(e.dm&&e.dm.leg){P(zLX,-14+bob,5.2,5,paD);P(zLX+.5,-9.6+bob,4.2,2.2,skD)}else leg(zLX,liftL,false,false)}
  else{leg(zLX,liftL,false,false);if(e.dm&&e.dm.leg){P(zRX,-14+bob,5.2,5,paD);P(zRX+.5,-9.6+bob,4.2,2.2,skD)}else leg(zRX,liftR,true,false)}
  /* --- brazos caídos (método 2): misma pose siempre --- */
  const zLejos=side=>zfx>0.2?side<0:zfx<-0.2?side>0:false;
  function sleeve(side,ox,oy){
    const lejos=zLejos(side);
    const sx=(zPerfil?Math.sign(zfx)*1.3-2.1:(side<0?-11.6:7.4))+(ox||0)-(lejos?side*6.2:0),by=bob+(oy||0);
    P(sx,-26.5+by,4.2,6,shDD); P(sx+0.5,-26.5+by,3.2,5.4,lejos?shD:sh);
    P(sx+0.5,-21.8+by,3.2,1.2,shD); P(sx+1.2,-20.8+by,0.9,1,sh); P(sx+2.6,-20.8+by,0.9,1.4,sh);
    return sx;
  }
  function armHanging(side){
    /* Al atacar (atkAnim): brazos al frente dando punos alternados
       (zPunch); el que golpea se estira hacia donde mira y el otro
       queda al frente recogido. Sin atacar, caidos como siempre. */
    const atk=e.atkAnim>0,ext=atk?zPunch(e,side):0,vec=atk?zPunchVec(e):[0,0];
    const reach=atk?4+ext*10:0,ox=vec[0]*reach,oy=vec[1]*reach-(atk?2.5:0);
    sleeve(side,ox*.5,oy*.5);
    const lejos=zLejos(side);
    const dx=sw*side*1.15, ax=(zPerfil?Math.sign(zfx)*1.3-1.9:(side<0?-12:8.2))+dx*0.55+ox-(lejos?side*6.2:0), ay=bob+oy;
    if(atk){const bx0=(side<0?-10.2:8.6),by0=-20+bob;P(Math.min(bx0,ax+1.9),Math.min(by0,-20+ay),Math.abs(ax+1.9-bx0)+3,Math.abs(ay-bob)+3.4,sk)} /* puente hombro-antebrazo */
    P(ax,-21.6+ay,3.8,7.8,O); P(ax+0.4,-21.6+ay,3,7.8,lejos?skD:sk);
    P(ax+0.4,-21.6+ay,1.1,7.8,skL); P(ax+2.8,-21.6+ay,0.6,7.8,skD);
    P(ax+0.7,-17.4+ay,2.5,0.55,skDD);
    P(ax+1.5,-19.8+ay,1.3,0.75,skDD);
    const hx=ax-0.2+dx*0.6, hy=-14.2+ay;
    P(hx,hy,4.2,3.3,O); P(hx+0.35,hy+0.35,3.5,2.65,lejos?skD:sk); P(hx+0.35,hy+0.35,3.5,0.8,lejos?sk:skL);
    for(let i=0;i<4;i++){const fx=hx+0.25+i*0.98, fl=(i===1||i===2)?1.75:1.45;
      P(fx,hy+3.1,0.85,fl,O); P(fx+0.14,hy+3.1,0.57,fl-0.45,sk);
      P(fx+0.17,hy+3.1+fl-0.75,0.5,0.45,'#e8e2c4');}
    const tx=side<0?hx+4:hx-0.75;
    P(tx,hy+1.3,0.95,1.9,O); P(tx+0.16,hy+1.3,0.65,1.55,sk);
  }
  if(zPerfil&&!(e.atkAnim>0)){armHanging(zfx>0?1:-1);
    if(e.dm&&e.dm.arm&&zfx>0){sleeve(1);P(8.6,-21.6+bob,3,2.4,skD)}}
  else{armHanging(-1); if(e.dm&&e.dm.arm){sleeve(1);P(8.6,-21.6+bob,3,2.4,skD)}else armHanging(1)}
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
  if(zEspaldas){/* espalda: sin parche ni mancha de frente */
    P(-7.3,ty+0.6,14.6,12.2,sh);P(-7.3,ty+0.6,2.4,12.2,shD);P(4.9,ty+0.6,2.4,12.2,shD);
    P(-0.45,ty+2,0.9,9,shD);P(-3.6,ty+4,2.4,2.6,stain)}
  else if(zPerfil){/* costado: luz hacia donde miro, costura atras */
    const sg=zfx>0?1:-1;
    P(-7.3,ty+0.6,14.6,12.2,sh);
    P(sg>0?3.2:-7.3,ty+0.6,4.1,12.2,shL);P(sg>0?-7.3:5.7,ty+0.6,1.6,12.2,shD);
    P(sg>0?-3.6:2.8,ty+2,0.8,9,shD);P(sg>0?-5.6:3.4,ty+8,2.2,2.4,stain)}
  P(-7.3,ty+12.2,2,1.2,sh); P(-2.4,ty+12.6,2.2,0.9,sh); P(3.4,ty+12.2,2,1.2,sh);
  c.restore();
  if(!(e.dm&&e.dm.head)){
  /* --- cabeza: misma cara, girando en 8 direcciones --- */
  const hy=-38.6+bob,hd=zHead(e);
  zHeadBegin(c,cx,gy+(hy+5.5)*s*0.75,hd,2.6);
  if(!hd.side||hd.fx>0){P(-7.6,hy+5.4,1.8,3.4,O); P(-7.3,hy+5.8,1.3,2.6,skD)}
  if(!hd.side||hd.fx<0){P(5.8,hy+5.4,1.8,3.4,O);  P(6.1,hy+5.8,1.3,2.6,skD)}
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

function person(e,sx,sy,o){PersonajePortero.dibujar(X,sx,sy,1,e,o)} /* el portero deja dibujar solo al sistema elegido */
/* Aspecto vivo de cada zombi para cadáveres y partes: tomo la misma
   paleta y variante que uso al dibujarlo de pie, para que al morir se
   reconozca como ese mismo zombi y no como uno genérico viejo. */
function zombieLook(t,variante){
 const v3=Math.min(3,Math.max(1,variante||1));
 if(t===1){const V=ZOMBI_CORREDOR_VARIANTES[v3-1];return{skin:'#c9b79a',shirt:V.camisa,shirtL:V.camisaL,shirtD:V.camisaD,pants:V.pantalon,hair:V.pelo,accent:V.centro||'#c02828',gorra:V.gorra,scale:.92,v:v3}}
 if(t===2){const V=ZOMBI_HINCHADO_VARIANTES[v3-1];return{skin:'#7f9a6a',belly:'#9cbc64',shirt:V.camisa,shirtL:V.camisaL,shirtD:V.camisaD,pants:V.pantalon,hair:V.pelo,accent:V.delantal||'#e6dcc4',scale:1.12,v:v3}}
 if(t===3){const V=ZOMBI_TANQUE_VARIANTES[v3-1];return{skin:'#8fa87a',shirt:V.cuerpo,shirtL:V.cuerpoL,shirtD:V.cuerpoD,pants:'#1a2a3a',hair:V.pelo,accent:V.placa,accentL:V.placaL,accentD:V.placaD,scale:1.32,v:v3}}
 if(t===4){const V=ZOMBI_ESCUPIDOR_VARIANTES[v3-1];return{skin:'#b8d86a',shirt:V.camisa,shirtL:V.camisaL,shirtD:V.camisaD,pants:V.pantalon,hair:V.pelo,accent:'#5ee82a',capucha:V.capucha,scale:.95,v:v3}}
 if(t===5)return{skin:'#8fa87a',shirt:'#6e0c18',shirtL:'#9c2434',shirtD:'#42060f',pants:'#1a1a22',hair:'#2a0a0a',accent:'#c9a227',scale:1.55,v:v3};
 if(t===6)return{skin:'#d86a2a',belly:'#e8742c',shirt:'#23232c',shirtL:'#3c3c48',shirtD:'#14141a',pants:'#6e4a2c',hair:'#3a1c0c',accent:'#ffd166',scale:1.12,v:v3};
 const V=ZOMBI_NORMAL_VARIANTES[Math.min(ZOMBI_NORMAL_VARIANTES.length,Math.max(1,variante||1))-1];
 return{skin:'#9cbc64',shirt:V.camisa,shirtL:V.camisaL,shirtD:V.camisaD,pants:V.pantalon,hair:V.pelo,accent:V.parche,gorra:V.gorra,torso:V.torso,cabello:V.cabello,scale:1,v:Math.min(ZOMBI_NORMAL_VARIANTES.length,Math.max(1,variante||1))};
}
/* Cadáver completo de un zombi muerto en el suelo: cuerpo tumbado
   horizontal con la ropa, el cabello y el tamaño de su aspecto vivo,
   y los miembros que le queden según lo mutilado; si murió ardiendo
   queda quemado, pero conserva su silueta. Capa del suelo. */
function drawZombieCorpse(cp,cx,cy){
 const x=Math.round(cp.x-cx),y=Math.round(cp.y-cy);
 if(x<-70||x>VW+70||y<-70||y>VH+70)return;
 const L=zombieLook(cp.t,cp.variante),s=L.scale,burned=cp.burned;
 
 const skin=burned?'#1c1c1c':L.skin,shirt=burned?'#242424':L.shirt,shirtL=burned?'#333333':L.shirtL,shirtD=burned?'#141414':L.shirtD;
 const pants=burned?'#161616':L.pants,hair=burned?'#101010':L.hair,accent=burned?'#2e2e2e':L.accent;
 const belly=burned?'#1e1e1e':(L.belly||shirt);
 X.save();X.translate(x,y);X.rotate(cp.rot||0);X.scale(s,s);
 X.fillStyle='rgba(0,0,0,.3)';X.beginPath();X.ellipse(0,4,20,4.5,0,0,6.3);X.fill();
 const O='rgba(20,26,16,.85)';
 /* piernas con su pantalón y zapato */
 if(!cp.dm.leg){
  R(-19,-4,13,4,O);R(-18,-3.4,12,2.8,pants);R(-18,-3.4,12,1,shade(pants,.3));R(-21,-4,3,3.4,'#1a1a22');
  R(-18,1,12,4,O);R(-17,1.6,11,2.8,shade(pants,-.15));R(-20,1,3,3.4,'#1a1a22');
  if(cp.t===3&&L.v===3){R(-12,-3.4,2,2.8,'#6e4a2c');R(-12,1.6,2,2.8,'#6e4a2c')}
 }else{R(-8,-2,4,4,shade(pants,-.3));R(-9,-1,2,2,'#6e0c18')}
 /* brazo caído junto al torso, manga de su camisa y mano de su piel */
 if(!cp.dm.arm){R(-3,4,13,4,O);R(-2,4.6,8,2.8,shirt);R(6,4.6,4,2.8,skin);R(9,5.2,2,1.6,skin)}
 else{R(2,3,4,3,shirtD);R(5,3.6,2,1.8,'#6e0c18')}
 /* torso con su ropa */
 R(-7,-6,17,12,O);R(-6,-5,15,10,shirt);R(-6,-5,15,2.4,shirtL);R(-6,3,15,2,shirtD);
 if(cp.t===2||cp.t===6){ /* panza redonda del hinchado y el explosivo */
  disc(X,2,0,7.5,O);disc(X,2,-.5,6.8,belly);disc(X,0,-2.5,3.6,shade(belly,.3));
  if(cp.t===2&&L.v===2){R(-3,-4,10,8,accent);R(-3,-4,10,1.6,'#f4ecd4')} /* delantal */
  if(cp.t===2&&L.v===3){R(-5,-3,13,1.6,'#e6dcc4');R(-5,1,13,1.6,'#e6dcc4')} /* rayas */
  if(cp.t===6&&L.v===1){disc(X,2,0,3,'#f59a2a');disc(X,2,0,1.6,'#fff3b0');R(-4,-4,3,1,'#3a0a0a');R(5,3,3,1,'#3a0a0a')}
  if(cp.t===6&&L.v===2){R(-5,-5,14,10,shirt);for(const cx2 of[-3,1,5]){R(cx2,-3.4,2.6,6.8,cx2===1?'#c9a227':'#a83a32');R(cx2,-3.4,1,6.8,'#e8dcc0')}}
  if(cp.t===6&&L.v===3){R(-3,-4,1,7,'#ffd166');R(2,-5,1,8,'#ffd166');R(-1,2,5,1,'#ffd166')}
 }else if(cp.t===0){
  if(L.torso==='overol'){R(-4,-4,11,8,pants);R(-4,-4,11,1.6,shade(pants,.3));R(-1,-2,4,3,shade(pants,-.25));R(-5,-5,2,3,pants);R(6,-5,2,3,pants)}
  else if(L.torso==='chaqueta'){R(-1,-5,6,10,'#e6dcc0');R(-6,-5,4,10,shirt);R(6,-5,3,10,shirtD)}
  else if(L.torso==='cuadros'){for(const fx of[-4,0,4])R(fx,-5,1.4,10,'rgba(60,30,40,.45)');R(-6,-1,15,1.3,'rgba(230,210,170,.35)')}
  else{R(2,-1,4,3.4,accent);R(-5,2,3,2,'#6e2f22')}
 }else if(cp.t===1){
  if(L.v===2){R(-5,2,4,1.8,accent);R(-1,0,4,1.8,accent);R(3,-2,4,1.8,accent)} /* franja roja */
  if(L.v===3){R(-1,-5,6,10,accent);R(-6,-5,4,10,shirt);R(6,-5,3,10,shirtD)} /* chaqueta azul, centro rojo */
  if(L.v===1){R(-4,-2,2,2,skin);R(3,1,2,2,skin)}
 }else if(cp.t===3){ /* placa del tanque con remaches o correas */
  R(-4,-4.6,12,9.2,accent);R(-4,-4.6,12,1.8,L.accentL||accent);R(-4,3,12,1.6,L.accentD||accent);
  for(const rx of[-2.6,5.6])for(const ry of[-3.4,2.6])R(rx,ry,1.2,1.2,'#3a3a42');
  if(L.v===3){R(-6,-1,15,2,'#6e4a2c');R(0,-5,2,10,'#6e4a2c')}
 }else if(cp.t===4){
  if(L.v===2){R(-5,-5,5,10,L.capucha||shirtD);disc(X,5,0,2.6,'#8a9432')} /* capucha y tanque de ácido */
  if(L.v===3){R(-4,-3,2.4,2.4,accent);R(3,1,2.4,2.4,accent)} /* manchas de ácido */
 }else if(cp.t===5){
  if(L.v===1){R(-7,-7,4,14,'#4a0a18');R(-3,-4,10,8,'#c9a227');R(0,-2,4,4,'#6e0c18')} /* capa y emblema */
  if(L.v===2){R(-6,2,14,2,'#6e4a2c');R(-6,-4,14,2,'#6e4a2c');R(0,-5,2,10,'#5e3c22')} /* correas en X */
  if(L.v===3){disc(X,2,0,3.4,'#e8742c');disc(X,2,0,1.8,'#ffd166');R(-5,-2,6,1,'#ff8a2a');R(4,2,5,1,'#ff8a2a')}
 }
 /* cabeza con su piel, cabello o gorra, y su rasgo de tipo */
 if(!cp.dm.head){
  const hx=13.5,hy=-.5,hr=cp.t===5?6:5/s-.8; /* cabeza del cadaver: 10 px de contorno en pantalla como la viva; el jefe conserva la suya */
  disc(X,hx,hy,hr+0.8,O);disc(X,hx,hy,hr,skin);disc(X,hx-1.6,hy-1.8,hr*.55,shade(skin,.25));
  if(cp.t===4){disc(X,hx+hr*.55,hy+hr*.55,hr*.45,skin);R(hx+hr*.7,hy+hr*.9,1.2,2.4,accent)} /* mejilla y baba ácida */
  if(L.gorra){R(hx-hr,hy-hr,hr*2,3,L.gorra);R(hx+hr-1,hy-hr+1,3,1.8,shade(L.gorra,-.3))}
  else if(L.capucha){X.fillStyle=L.capucha;X.beginPath();X.arc(hx,hy,hr+.6,Math.PI*.95,Math.PI*1.95);X.fill()}
  else if(L.cabello==='calva'){R(hx-hr,hy-1,2,4,hair);R(hx+hr-2,hy-1,2,4,hair)}
  else if(L.cabello==='largo'){R(hx-hr-1,hy-hr,3,hr*2,hair);R(hx-hr,hy-hr,hr*2,2.6,hair)}
  else{R(hx-hr,hy-hr,hr*2,2.8,hair);R(hx-hr*.6,hy-hr-1.4,1.4,1.8,hair);R(hx+hr*.12,hy-hr-1.8,1.4,2.2,hair);R(hx+hr*.68,hy-hr-1.2,1.2,1.6,hair)}
  if(cp.t===5&&L.v===1){R(hx-4,hy-hr-2.6,8,2.6,'#c9a227');R(hx-4,hy-hr-4,1.8,2,'#ffd166');R(hx+2.2,hy-hr-4,1.8,2,'#ffd166')} /* corona rota */
  if(cp.t===5&&L.v!==1){R(hx-hr-1,hy-3,2.4,1.8,'#e6dcc4');R(hx+hr-1.4,hy-3,2.4,1.8,'#e6dcc4')} /* cuernos */
  R(hx+hr*.32,hy-1.6,2,1,'#111');R(hx+hr*.4,hy+1.8,2.6,1,'#33150f'); /* ojo cerrado y boca */
 }else{R(9,-3,4,6,'#6e0c18');R(9,-1,3,2,'#8a1020')}
 X.restore();
}
/* Medida en píxeles de pantalla de cada parte EN EL CUERPO, tomada de
   la geometría con la que dibujo cada zombi (ancho x largo, contorno
   incluido; la pierna incluye el zapato y el brazo la mano). La parte
   que cae al suelo se escala a esta misma caja: antes el brazo caído
   medía 8x17 para todos y se veía enorme junto al normal, cuyo brazo
   en el cuerpo mide 3,2x12,9. Orden: normal, corredor, hinchado,
   tanque, escupidor (va escalado 0,78), jefe y explosivo. El corredor
   lleva el brazo flexionado al correr: su largo es el del brazo
   estirado, como queda en el suelo. */
const LIMB_BODY_PX=[
 {arm:[3.2,12.9],leg:[5.6,10.5],head:[9.6,8.9]},
 {arm:[5,11],leg:[5,9],head:[10,9]},
 {arm:[6,11],leg:[6,7],head:[10,9]},
 {arm:[7,15],leg:[7,10],head:[10,9]},
 {arm:[4.7,11.7],leg:[5.5,10.1],head:[10,9]},
 {arm:[7,15],leg:[8,12],head:[18,13]},
 {arm:[6,11],leg:[6,8],head:[10,9]}];
function limbBodyPx(zt,kind){const t=(zt>=0&&zt<=6)?zt:0;return LIMB_BODY_PX[t][kind]||LIMB_BODY_PX[0].arm}
/* Una extremidad desmembrada (vuela girando y queda en el suelo): si es
   de un zombi lleva su piel, su manga o su pantalón y su rasgo; la del
   jugador sigue con sus colores de siempre. El dibujo base de cada
   parte tiene su caja (cabeza 12,8x12,8, brazo 8x17, pierna 9x18) y
   lo escalo en ancho y largo por separado hasta la medida exacta de
   esa parte en el cuerpo de su zombi. */
function drawLimb(L,cx,cy){const x=L.x-cx,y=L.y-cy;X.save();X.translate(x,y);X.rotate(L.rot);
 const Z=L.zt!==undefined?zombieLook(L.zt,L.variante):null;
 const skin=Z?Z.skin:L.skin,col=Z?(L.kind==='leg'?Z.pants:Z.shirt):L.col;
 const _bp=limbBodyPx(L.zt,L.kind);
 if(L.kind==='head'){
  X.scale(_bp[0]/12.8,_bp[1]/12.8);
  disc(X,0,0,6.4,'rgba(20,26,16,.85)');disc(X,0,0,5.6,skin);disc(X,-1.6,-1.8,3,shade(skin,.25));
  if(Z&&Z.gorra){R(-5.6,-5.6,11.2,3.2,Z.gorra);R(4.6,-4.6,3,1.8,shade(Z.gorra,-.3))}
  else if(Z&&Z.capucha){X.fillStyle=Z.capucha;X.beginPath();X.arc(0,0,6.2,Math.PI*.95,Math.PI*1.95);X.fill()}
  else if(Z&&Z.cabello==='calva'){R(-5.6,-1,2,4.4,Z.hair);R(3.6,-1,2,4.4,Z.hair)}
  else if(Z){R(-5.6,-5.6,11.2,3,Z.hair);R(-3,-7,1.4,1.8,Z.hair);R(.6,-7.4,1.4,2.2,Z.hair)}
  else R(-5,-5,10,3,shade(skin,-.35));
  if(Z&&L.zt===4){disc(X,3,3,2.4,skin);R(3.8,5,1.2,2.6,Z.accent)}
  if(Z&&L.zt===5&&Z.v===1){R(-4,-8.6,8,2.6,'#c9a227');R(-4,-10,1.8,2,'#ffd166');R(2.2,-10,1.8,2,'#ffd166')}
  if(Z&&L.zt===5&&Z.v!==1){R(-7.4,-3,2.4,1.8,'#e6dcc4');R(5,-3,2.4,1.8,'#e6dcc4')}
  R(-3.4,-.6,2.2,1,'#111');R(1.4,-.6,2.2,1,'#111');R(-1.6,2.6,3.6,1.2,'#33150f');
 }else if(L.kind==='arm'){
  X.scale(_bp[0]/8,_bp[1]/17);
  R(-3,-9,8,14,'rgba(20,26,16,.85)');R(-2,-9,6,7,col);R(-2,-9,2,7,shade(col,.25));
  if(Z&&L.zt===3){R(-2,-9,6,4,Z.accent);R(-1,-8,1.2,1.2,'#3a3a42');R(2,-8,1.2,1.2,'#3a3a42')} /* hombrera */
  if(Z&&L.zt===5&&Z.v===2){R(-2,-6,6,1.8,'#6e4a2c')}
  R(-2,-2,6,7,skin);R(-2,-2,2,7,shade(skin,.25));R(-3,5,8,3,skin);R(-3,5,2,2.4,skin);R(0,5,2,2.4,skin);R(3,5,2,2.4,skin);
 }else{
  X.scale(_bp[0]/9,_bp[1]/18);
  R(-4,-10,9,17,'rgba(20,26,16,.85)');R(-3,-10,7,14,col);R(-3,-10,2,14,shade(col,.25));R(2,-10,2,14,shade(col,-.25));
  if(Z&&L.zt===4){R(-1,-5,3,3,skin)} /* rotura que deja ver piel */
  if(Z&&L.zt===3&&Z.v===3){R(-3,-5,7,2,'#6e4a2c')}
  R(-4,4,9,4,'#1a1a22');R(-4,4,9,1,'#3a3542');
 }
 X.restore()}
/* CORREDOR e HINCHADO — 3 variantes cada uno.
   Hojas de referencia: hoja_zombi_corredor_3_alternativas.png y
   hoja_zombi_hinchado_3_alternativas.png. Dibujo por código cenital, misma
   figura/medidas/pose/animación de cada tipo; solo cambian ropa, cabello y
   detalle. La variante (1..3) se asigna al aparecer y se conserva. */
const ZOMBI_CORREDOR_VARIANTES=[
 {nombre:'Atlético rojo, vendas en brazos',camisa:'#a83a32',camisaL:'#cc5a4a',camisaD:'#7c2822',pantalon:'#4a3421',pelo:'#3a2a1c'},
 {nombre:'Camiseta negra franja roja, cresta',camisa:'#23232c',camisaL:'#3c3c48',camisaD:'#14141a',pantalon:'#3d2c1e',pelo:'#141418'},
 {nombre:'Chaqueta deportiva azul, gorra atrás',camisa:'#2a4a7a',camisaL:'#4a6ea6',camisaD:'#1c3458',pantalon:'#4a3421',pelo:'#3a2a1c',centro:'#a83a32',gorra:'#2a4a7a'}
];
/* Caminata de zombis (los tanques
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
 if(!e.dm||!e.dm.head){const hd=zHead(e);zHeadBegin(X,sx+ln*2,sy-22,hd,1.8);zHeadStd(X,sx+ln*2+0.5,sy-22,10/9,9/8); /* cabeza 9x8 -> 10x9, como la del normal */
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
 const ax=(d===1?3:d===3?-3:0),ay=(d===0?-2:0); /* punos alternados: ver zPunch */
 const armR=(x,side)=>{const _br=1;const pump=Math.round(wk.sw*side*2.4),_e=zPunch(e,side),_v=zPunchVec(e),_r=e.atkAnim>0?2+_e*6:0,ax2=ax+_v[0]*_r,ay2=ay+_v[1]*_r;
  if(e.atkAnim>0)Ln(x+1+ax,sy-15,x+1+ax2,sy-15+ay2,sk,4); /* puente hombro-antebrazo */
  /* manga en el hombro */
  R(x-1+ax2,sy-18+ay2,5,5,O);R(x+ax2,sy-17+ay2,3,3,sh);R(x+ax2,sy-17+ay2,1,3,shL);R(x+ax2,sy-14+ay2,3,1,shD);
  /* brazo superior en diagonal escalonada hasta el codo, hacia fuera */
  const ex=x+side+ax2,ey=sy-12+ay2+pump;
  R(x-1+ax2,sy-14+ay2,5,3,O);R(x+ax2,sy-14+ay2,3,2,sk);R(x+ax2,sy-14+ay2,1,2,skL);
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
 const _ph=e.atkAnim>0?1-e.atkAnim/.8:0,_st=e.atkAnim>0?0:0;
 const _fx=e.dir===1?_st:e.dir===3?-_st:0,_fy=e.dir===2?_st:e.dir===0?-_st:0;
 /* brazos gordos pero cortos, mano a la altura de la cadera como el
    zombi normal (2026-12-10; antes llegaban casi al suelo). Variante 1
    (panza verde): brazos 2 px más arriba, cerquita de la cabeza, porque
    se veían muy abajo. */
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
 if(!e.dm||!e.dm.head){const hd=zHead(e);zHeadBegin(X,sx,sy-27,hd,1.8);zHeadStd(X,sx+0.5,sy-27,10/9,9/8); /* cabeza 9x8 -> 10x9 */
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
/* TANQUE, ESCUPIDOR y EXPLOSIVO — 3 variantes cada uno. Hojas: hoja_zombi_tanque_3_alternativas.png,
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
 const _ph=e.atkAnim>0?1-e.atkAnim/.8:0,_st=e.atkAnim>0?0:0;
 const _fx=d===1?_st:d===3?-_st:0,_fy=d===2?_st:d===0?-_st:0;
 const armT=(x,swing,side)=>{const _e=zPunch(e,side||1),_v=zPunchVec(e),_r=e.atkAnim>0?2+_e*7:0,_fx=_v[0]*_r,_fy2=_v[1]*_r+(swing||0);if(e.atkAnim>0)Ln(x+2,sy-20+(swing||0),x+2+_fx,sy-20+_fy2,sk,6);R(x-1+_fx,sy-25+_fy2,7,13,O);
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
 armT(sx-14,wk.armL,-1);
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
 if(!e.dm||!e.dm.arm)armT(sx+9,wk.armR,1);else{R(sx+8+_fx,sy-25+_fy,7,5,O);R(sx+9+_fx,sy-24+_fy,5,3,skD)}
 if(!e.dm||!e.dm.head){const hd=zHead(e);zHeadBegin(X,sx,sy-30,hd,2.4);zHeadStd(X,sx,sy-30,10/14,9/10); /* cabeza 14x10 -> 10x9 */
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
 /* Escupidor más pequeño: se dibujaba
    sin la escala 0.75 del jugador/zombi normal (41 px de alto y cabeza
    de 14 px, frente a ~32 y ~10). Se escala entero desde los pies a
    0.78: queda ~32 px y la cabeza ~11, prácticamente como el normal,
    conservando mejillas hinchadas y baba. Colisión ya era r=9, igual
    que el normal: sin cambio. Tanque/jefe siguen grandes a propósito. */
 X.save();X.translate(sx,sy);X.scale(.78,.78);X.translate(-sx,-sy);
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
 const _ph=e.atkAnim>0?1-e.atkAnim/.8:0,_st=e.atkAnim>0?0:0;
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
 if(!e.dm||!e.dm.head){const hd=zHead(e);zHeadBegin(X,sx,sy-32,hd,2.2);zHeadStd(X,sx,sy-32,v===2?(10/.78)/16:(10/.78)/14,v===2?(9/.78)/15:(9/.78)/12); /* cabeza en pantalla -> 10x9 (capucha incluida) */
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
 X.restore();X.restore(); /* balanceo + escala 0.78 del escupidor */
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
 const _ph=e.atkAnim>0?1-e.atkAnim/.8:0,_st=e.atkAnim>0?0:0;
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
 if(!e.dm||!e.dm.head){const hd=zHead(e);zHeadBegin(X,sx,sy-27,hd,1.8);zHeadStd(X,sx,sy-27,10/8,9/8); /* cabeza 8x8 -> 10x9, como la del normal */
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
 const _ph=e.atkAnim>0?1-e.atkAnim/.8:0,_st=e.atkAnim>0?0:0,_fx=e.dir===1?_st:e.dir===3?-_st:0,_fy=e.dir===2?_st:e.dir===0?-_st:0;
 const armB=(x,swing,side)=>{const _e=zPunch(e,side||1),_v=zPunchVec(e),_r=e.atkAnim>0?2+_e*8:0,_fx=_v[0]*_r,_fy2=_v[1]*_r+(swing||0);if(e.atkAnim>0)Ln(x+2,sy-25+(swing||0),x+2+_fx,sy-25+_fy2,sk,6);R(x-1+_fx,sy-31+_fy2,7,14,'#2a0a0a');R(x+_fx,sy-30+_fy2,5,11,sk);R(x+_fx,sy-30+_fy2,1,11,skL);R(x+4+_fx,sy-30+_fy2,1,11,skD);
  if(v===3){R(x+2+_fx,sy-29+_fy2,1,8,'#ff8a2a');R(x+1+_fx,sy-25+_fy2,3,1,'#ffb347');R(x+2+_fx,sy-21+_fy2,2,1,'#ff8a2a')} /* venas incandescentes */
  if(v===2){R(x+_fx,sy-26+_fy2,5,2,'#6e4a2c');R(x+_fx,sy-22+_fy2,5,2,'#5e3c22')} /* correas en el brazo */
  R(x-1+_fx,sy-19+_fy2,7,3,'#2a0a0a');R(x+_fx,sy-19+_fy2,5,2,sk);R(x+_fx,sy-19+_fy2,5,1,skL);
  R(x+_fx,sy-17+_fy2,1,1,sk);R(x+2+_fx,sy-17+_fy2,1,1,sk);R(x+4+_fx,sy-17+_fy2,1,1,sk)};
 armB(sx-18,wk.armL,-1);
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
 if(!e.dm||!e.dm.arm)armB(sx+13,wk.armR,1);else{R(sx+12+_fx,sy-31+_fy,7,6,'#2a0a0a');R(sx+13+_fx,sy-30+_fy,5,4,skD)}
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
let _hudWicon=-1,_hudClock='';
/* Iconos del reloj circular en SVG: se leen grandes y claros, sin el
   canvas de 16 px que hacia la luna parecer una pilita. */
const CLOCK_ICO_SVG={
 sun:'<svg viewBox="0 0 24 24"><g stroke="#b8862b" stroke-width="2" stroke-linecap="round"><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.5 4.5l2 2M17.5 17.5l2 2M19.5 4.5l-2 2M6.5 17.5l-2 2"/></g><circle cx="12" cy="12" r="4.6" fill="#ffd166" stroke="#b8862b" stroke-width="1.6"/></svg>',
 moon:'<svg viewBox="0 0 24 24"><path d="M19.5 15.5A8.5 8.5 0 1 1 8.5 4.5a7 7 0 0 0 11 11Z" fill="#b8862b"/></svg>',
 rain:'<svg viewBox="0 0 24 24"><path d="M7 15a4.5 4.5 0 1 1 .8-8.9A5.5 5.5 0 0 1 18.5 8 4 4 0 0 1 17.5 15Z" fill="#8a9aab" stroke="#5a6a7a" stroke-width="1.4"/><g stroke="#4a7ab8" stroke-width="2.2" stroke-linecap="round"><path d="M7 17.5l-1 3M12 17.5l-1 3M17 17.5l-1 3"/></g></svg>',
 snow:'<svg viewBox="0 0 24 24"><g stroke="#4a7ab8" stroke-width="2" stroke-linecap="round"><path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9"/><path d="M12 3l-2.4 2.4M12 3l2.4 2.4M12 21l-2.4-2.4M12 21l2.4-2.4"/></g><circle cx="12" cy="12" r="1.8" fill="#4a7ab8"/></svg>'};
function _hudT(id,v){const e=$(id);if(e.textContent!==v)e.textContent=v}
function _hudH(id,v){const e=$(id);if(e.hidden!==v)e.hidden=v}
/* Vida ambiental (solo visual, no bloquea ni hace daño): cangrejos que
   caminan por la playa, peces que saltan en el mar, mariposas de día y
   luciérnagas de noche. Las posiciones vienen de buildMap(); el movimiento
   es pura función del tiempo, sin estado. */
function drawAmbience(cx,cy,dl){
 const t=Date.now()/1000;
 if(typeof drawNidosSuelo==='function'&&!inCave)drawNidosSuelo(cx,cy);
 if(typeof drawPoisonFx==='function')drawPoisonFx(cx,cy);
 if(typeof drawLiveCrabs==='function')drawLiveCrabs(cx,cy,dl,'ambiente');if(typeof drawAranas==='function')drawAranas(cx,cy,dl,'ambiente');if(typeof drawSerpientes==='function')drawSerpientes(cx,cy,dl,'ambiente');if(typeof drawRatas==='function')drawRatas(cx,cy,dl,'ambiente');if(typeof drawEscorpiones==='function')drawEscorpiones(cx,cy,dl,'ambiente');else for(const c of crabs){const x=c.x+Math.sin(t*c.sp*.35+c.ph)*36-cx,y=c.y+Math.cos(t*c.sp*.25+c.ph)*6-cy;if(x<-24||x>VW+24||y<-24||y>VH+24)continue;const a=1-dl.dark*.75;X.globalAlpha=a;R(Math.round(x)-3,Math.round(y)-2,6,4,'#c85a28');R(Math.round(x)-4,Math.round(y)-3,2,2,'#e8742c');R(Math.round(x)+2,Math.round(y)-3,2,2,'#e8742c');R(Math.round(x)-5,Math.round(y),3,1,'#a84a20');R(Math.round(x)+2,Math.round(y),3,1,'#a84a20');X.globalAlpha=1}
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
 /* Si este cuadro ya va cargado no fuerzo la precarga: el anillo
    tiene dos chunks de margen y a pie sobra tiempo para llenarlo
    en cuadros tranquilos; forzar uno en un cuadro largo era el
    tiron que se notaba de vez en cuando. Los visibles de arriba
    se pintan siempre, eso no cambia. */
 if(typeof _frameT0!=='undefined'&&performance.now()-_frameT0>4.5)return;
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
  const negra=typeof STAMP_NEGRAS!=='undefined'&&STAMP_NEGRAS.includes(d.col);
  for(let j=0;j<n;j++){
   const a=hs(j,1,d.s)*6.283185307,dd=Math.sqrt(hs(j,2,d.s))*d.r;
   const wx=Math.round(d.x+Math.cos(a)*dd),wy=Math.round(d.y+Math.sin(a)*dd*0.7);
   if(negra&&typeof waterPx==='function'&&waterPx(wx,wy))continue; /* la grieta se corta en la orilla: ni un punto sobre el agua */
   X.fillRect(wx-cx,wy-cy,2,2);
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
    else if(bm===3){const jv=hsU(tx,ty,950+k*7);form=jv<.30?'fern':jv<.55?'broad':jv<.70?'banana':jv<.85?'monstera':'bamboo'} /* selva: helecho, hoja ancha + 3 nuevas por código (2026-12-16, solo pruebas): hoja de plátano, costilla/monstera y brote de bambú */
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
 /* Hierba bajo colocables: al poner una
    fogata sobre una mata, esa hierba desaparece y el tile queda libre
    (la llama nunca queda debajo de una hierbita). Misma regla para
    cama, mesa, antorcha de suelo y montoncitos recogibles.
    Muros/puertas/baldosas ya no tenían matas: su tile no es hierba. */
 const _blocked=new Set();
 const _blk=(x,y)=>{if(x>=tx0&&x<=tx1&&y>=ty0&&y<=ty1)_blocked.add(x+y*MW)};
 if(typeof placedCampfires!=='undefined')for(const c of placedCampfires)_blk(c.tx,c.ty);
 if(typeof placedFlags!=='undefined')for(const f of placedFlags)_blk(f.tx,f.ty);
 if(typeof placedBeds!=='undefined')for(const b of placedBeds){if(typeof bedTiles==='function')for(const[bx,by]of bedTiles(b.tx,b.ty,b.rot))_blk(bx,by);else _blk(b.tx,b.ty)}
 if(typeof placedWorkbenches!=='undefined')for(const w of placedWorkbenches){_blk(w.tx,w.ty);if(w.rot)_blk(w.tx,w.ty+1);else _blk(w.tx+1,w.ty)}
 if(typeof placedFurnaces!=='undefined')for(const w of placedFurnaces){_blk(w.tx,w.ty);_blk(w.tx+1,w.ty)}if(typeof placedKitchens!=='undefined')for(const w of placedKitchens){_blk(w.tx,w.ty);_blk(w.tx+1,w.ty)} /* el horno faltaba (2026-12-14): la hierba alta crecía encima de sus dos tiles */
 if(typeof placedStorage!=='undefined')for(const s of placedStorage)_blk(s.tx,s.ty);if(typeof placedBarriles!=='undefined')for(const b of placedBarriles)_blk(b.tx,b.ty+1);if(typeof placedArmarios!=='undefined')for(const a of placedArmarios){_blk(a.tx,a.ty);_blk(a.tx,a.ty+1)}
 if(typeof placedTorches!=='undefined')for(const t of placedTorches)if(t.cave===-1&&t.ground)_blk(t.tx,t.ty);
 if(typeof gatherNodes!=='undefined')for(const n of gatherNodes)_blk(n.tx,n.ty);
 /* Muro/puerta FRONTAL alto: su cara ocupa visualmente el tile de
    arriba, asi que ese tile queda sin matas que se pinten encima
    de la extension. El perfil mide un solo tile: la hierba del
    tile de arriba se queda como cualquier otra. */
 for(let ty=ty0;ty<=ty1+1;ty++)for(let tx=tx0;tx<=tx1;tx++){
  const _t=M[ty]&&M[ty][tx],_r=(typeof wallRot!=='undefined'&&wallRot[tx+','+ty])||0;
  const _perfil=_t===90?[1,2,4].includes(_r):[1,2].includes(_r);
  if(!_perfil&&(_t===90||_t===92||_t===93)&&typeof wallMatAt==='function'&&['madera','piedra','ladrillo','hierro'].includes(wallMatAt(tx,ty))&&!(M[ty-1]&&(M[ty-1][tx]===90||M[ty-1][tx]===92||M[ty-1][tx]===93)))_blk(tx,ty-1)}
 /* Arbustos de bayas visibles en pantalla: sus tiles ya no tienen
    matas propias, pero las del tile de abajo suben y tapaban el
    arbusto y sus bayas. Guardo solo los de la vista para quitar
    esas matas sin recorrer todos los nodos por cada hierbita. */
 const _arbustosBaya=[];
 if(typeof gatherNodes!=='undefined')for(const n of gatherNodes)
  if(n.kind==='arbustoBaya'&&n.tx>=tx0-1&&n.tx<=tx1+1&&n.ty>=ty0-1&&n.ty<=ty1+1)_arbustosBaya.push(n);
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
   if(typeof placedKitchens!=='undefined')for(const w of placedKitchens)_rect(w.tx,w.ty,2);
   if(typeof placedWorkbenches!=='undefined')for(const w of placedWorkbenches){_rect(w.tx,w.ty,w.rot?1:2);if(w.rot)_rect(w.tx,w.ty+1,1)}
   if(typeof placedStorage!=='undefined')for(const w of placedStorage)_rect(w.tx,w.ty,1);
   for(const n of _arbustosBaya)_rect(n.tx,n.ty,1); /* la hierbita de delante no tapa el arbusto ni las bayas */
   if(_sobre)continue;
   let bend=0,bd2=1e12,bdx=0,_ff=0;
   for(let i=0;i<_tuftEnts.length;i++){const e=_tuftEnts[i],dx=f.x-e.x;if(dx>34||dx<-34)continue;const dy=f.y-e.y;if(dy>34||dy<-34)continue;const d2=dx*dx+dy*dy;if(d2<bd2){bd2=d2;bdx=dx}}
   if(bd2<1156){const d=Math.sqrt(bd2)||1,ff=1-d/34;bend=(bdx/d)*ff*8;_ff=ff}
   let u=_tuftPool[n];if(!u){u={x:0,y:0,h:0,pal:null,ph:0,bend:0,alpha:1,gust:0,t:0,seed:0};_tuftPool[n]=u}
   u.x=f.x;u.y=f.y;u.h=f.h*(1-_ff*.35);u.pal=f.pal; /* sin hierbas blancas cuando nieva: la mata conserva su color, nunca pálida */u.ph=f.ph;u.bend=bend;u.alpha=1-_ff*.72;u.gust=gust;u.t=t;u.seed=f.seed;u.form=f.form;u.flip=f.flip;u.tone=f.tone;u.fcol=f.fcol;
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
 if(form==='fern'||form==='broad'||form==='reed'||form==='flower'||form==='banana'||form==='monstera'||form==='bamboo'){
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
  else if(form==='banana'){/* hoja de plátano: 3 hojas largas arqueadas desde la base, nervio central claro */
   for(let b=0;b<3;b++){const dir=(b-1)*flip,hh=u.h*(1.05-Math.abs(b-1)*.18),tipx=x+dir*9+sway*1.2,tipy=y-hh;
    X.strokeStyle=b===1?u.pal.m:u.pal.b;X.lineWidth=3;X.beginPath();X.moveTo(x,y);
    X.quadraticCurveTo(x+dir*4+sway*.4,y-hh*.75,tipx,tipy);X.stroke();
    X.strokeStyle=u.pal.t;X.lineWidth=1;X.beginPath();X.moveTo(x,y-1);
    X.quadraticCurveTo(x+dir*4+sway*.4,y-hh*.75-1,tipx,tipy);X.stroke()}}
  else if(form==='monstera'){/* costilla: tallos cortos con hojas redondas con muescas, bajas */
   for(let b=0;b<3;b++){const dir=(b-1)*flip,lx=x+dir*5+sway*.6,ly=y-u.h*.5-((u.seed+b*5)%4);
    X.strokeStyle=u.pal.b;X.lineWidth=1;X.beginPath();X.moveTo(x,y);X.quadraticCurveTo(x+dir*2,y-u.h*.3,lx,ly);X.stroke();
    X.fillStyle=b===1?u.pal.m:u.pal.b;X.beginPath();X.ellipse(lx,ly,4.6,3.6,dir*.3,0,6.283);X.fill();
    X.strokeStyle=u.pal.t;X.lineWidth=1;X.beginPath();
    X.moveTo(lx-3,ly-1);X.lineTo(lx-1,ly);X.moveTo(lx+3,ly-1);X.lineTo(lx+1,ly);X.moveTo(lx,ly-3);X.lineTo(lx,ly+2);X.stroke()}}
  else if(form==='bamboo'){/* brote de bambú: 2 cañas finas con nudos y hojitas arriba */
   for(let b=0;b<2;b++){const bx=x+(b-.5)*4*flip,hh=u.h*(1.1-b*.22),tipx=bx+sway*1.1;
    X.strokeStyle='#7a9a4a';X.lineWidth=2;X.beginPath();X.moveTo(bx,y);
    X.quadraticCurveTo(bx+sway*.3,y-hh*.6,tipx,y-hh);X.stroke();
    X.fillStyle='#5a7a38';for(let s=1;s<=2;s++){const px=bx+sway*.55*s/2,py=y-hh*s/3;X.fillRect(Math.round(px-1),Math.round(py),3,1)}
    X.strokeStyle=u.pal.t;X.lineWidth=1;X.beginPath();
    X.moveTo(tipx,y-hh);X.lineTo(tipx+flip*5,y-hh-2);X.moveTo(tipx,y-hh+3);X.lineTo(tipx-flip*5,y-hh+1);X.stroke()}}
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

/* Espuma y olas de playa:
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
let _seaFoamStats={chunks:0,bubbles:0,reach:0,cycle:3.6,maxFieldRatio:0};
function drawSeaFoam(cx,cy){
 _seaFoamStats={chunks:0,bubbles:0,reach:0,cycle:3.6,maxFieldRatio:0};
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
  /* Candado anti-filtración (reporte 2026-12-16): la marea jamás pasa
     de la mitad de la franja de arena de ESE punto de costa. Se busca
     por bisección sobre el campo real de costa; así, aunque la normal
     apunte raro en una bahía, el frente/encaje/banda mojada no pueden
     cruzar la playa ni tocar el bioma verde. */
  let maxR=34;
  if(MAPN>600&&typeof coastFieldAtPx==='function'&&coastField){
   let lo=-12,hi=42;
   for(let q=0;q<12;q++){const mid=(lo+hi)/2;
    const f=coastFieldAtPx(wx+nx*mid,wy+ny*mid),sand=coastSandAtPx(wx+nx*mid,wy+ny*mid);
    if(f<=sand*.55)lo=mid;else hi=mid}
   maxR=lo;
   const f2=coastFieldAtPx(wx+nx*maxR,wy+ny*maxR),s2=coastSandAtPx(wx+nx*maxR,wy+ny*maxR);
   if(s2>0)_seaFoamStats.maxFieldRatio=Math.max(_seaFoamStats.maxFieldRatio,Math.round(f2/s2*1000)/1000);
  }
  vis.push({i:i,sx:sx,sy:sy,nx:nx,ny:ny,tx:tx,ty:ty,maxR:maxR});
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
 const trains=[{ph:t/CYCLE,max:24,front:.78,wet:.2},{ph:t/CYCLE+.5,max:13,front:.5,wet:.12}];
 X.save();X.lineCap='round';X.lineJoin='round';
 for(const tr of trains){
  const baseReach=reachAt(tr.ph,tr.max);
  if(tr===trains[0])_seaFoamStats.reach=Math.round(baseReach*10)/10;
  const ptAt=(v,extra)=>{const wob=Math.sin(v.i*.55-t*1.7)*2.6+Math.sin(v.i*.17+t*.9)*2;
   const r=Math.min(baseReach+wob+extra,v.maxR-2);return[v.sx+v.nx*r,v.sy+v.ny*r]};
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
   const out=[];let cur=[],lastI=-99,lastP=null;
   for(const v of vis){
    const p=ptAt(v,extra);
    /* Corte por salto geométrico: nunca unir dos pedazos de costa
       separados por una bahía/pantalla con una línea sobre la arena. */
    if(cur.length&&(v.i-lastI>3||Math.hypot(p[0]-lastP[0],p[1]-lastP[1])>54)){out.push(cur);cur=[]}
    cur.push(p);lastI=v.i;lastP=p}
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
   let salto=false;for(let q=1;q<seg.length;q++)if(seg[q].i-seg[q-1].i>3||Math.hypot(seg[q].sx-seg[q-1].sx,seg[q].sy-seg[q-1].sy)>54)salto=true;
   if(salto)continue;
   const mid=seg[Math.floor(seg.length/2)];
   const travel=.55+.45*Math.sin(mid.i*.32-t*2.4);
   X.strokeStyle='rgba(244,251,253,'+(tr.front*travel).toFixed(3)+')';
   X.lineWidth=3.4;
   strokeSmooth(seg.map(v=>ptAt(v,0)));
   _seaFoamStats.chunks++;
  }
  /* Espuma en capas mar adentro (alternativa 3, 2026-12-17): tres
     líneas irregulares paralelas a la costa que avanzan y retroceden
     desfasadas tras el frente, cada una más tenue y más rota que la
     anterior. Solo en el tren principal, curvas suaves y guiones
     irregulares: sin rectas ni patrón repetido evidente. */
  if(tr===trains[0]){
   const layers=[[-30,.27,2.6,[17,13,7,19]],[-58,.19,2.2,[12,17,19,11]],[-90,.12,2,[9,21,13,24]]];
   for(let li=0;li<layers.length;li++){
    const L=layers[li],sway=Math.sin(t*1.05-li*1.35)*7;
    const pulse=.65+.35*Math.sin(t*1.05-li*1.35+.9);
    X.strokeStyle='rgba(238,250,253,'+(L[1]*pulse).toFixed(3)+')';
    X.lineWidth=L[2];X.setLineDash(L[3]);X.lineDashOffset=-t*(16-li*3)-li*37;
    for(const r of runs(L[0]+sway))strokeSmooth(r);
   }
   X.setLineDash([]);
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
   const r=Math.min(reachAt(t/CYCLE,24)+Math.sin(v.i*.55-t*1.7)*2.6-2-h*11,v.maxR-8);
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
 /* Brillos suaves del agua (alternativa 1): destellos cortos en el
    sentido de la costa, repartidos por hash mar adentro, que nacen
    y se apagan con la fase. Tope fijo, sin coste por píxel. */
 X.lineCap='round';
 let spark=0;
 for(let k=0;k<vis.length&&spark<40;k+=2){
  const v=vis[k],h=hsU(v.i,91,7311);if(h<.3)continue;
  const ph=((t/2.7+h)%1+1)%1,a=.34*Math.sin(ph*Math.PI);if(a<.05)continue;
  const off=-(36+h*190),along=(h-.5)*34;
  const bx=v.sx+v.nx*off+v.tx*along,by=v.sy+v.ny*off+v.ty*along;
  if(bx<-20||bx>VW+20||by<-20||by>VH+20)continue;
  const L=7+h*13;
  X.strokeStyle='rgba(205,238,252,'+a.toFixed(3)+')';X.lineWidth=2;
  X.beginPath();
  X.moveTo(bx-v.tx*L/2,by-v.ty*L/2);
  X.quadraticCurveTo(bx+v.nx*2.2,by+v.ny*2.2,bx+v.tx*L/2,by+v.ty*L/2);
  X.stroke();spark++;
 }
 _seaFoamStats.sparkles=spark;
 X.restore();X.globalAlpha=1;
}

function drawWaterShimmer(cx,cy){
 if(inCave||inTestZone||!M)return;
 /* Ríos y lagos vivos: corriente con vetas que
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

/* Plantas flotantes de lago: nenúfar, lenteja y jacinto pegados a la
   orilla. Las reparto por sectores del perímetro de cada masa de agua:
   una poza pequeña recibe una o dos matitas y el lago grande recibe más,
   repartidas por todas sus orillas sin tapar el agua. Solo es dibujo:
   no cambia colisión, pesca ni lógica. La posición es determinista por
   masa y sector, así no saltan al mover la cámara ni al recargar. */
let _lakePlantsCache=null,_lakePlantsKey='';
let lakePlantsStats={total:0,grande:0,pequenos:0,porTipo:{},porMasa:[],dibujadas:0};
function lakePlantPlacements(){
 if(inCave||inTestZone||!M||typeof LAKE==='undefined')return[];
 const pools=(typeof swampPools!=='undefined'&&swampPools)?swampPools:[];
 const key=[MAPN,LAKE.cx,LAKE.cy,LAKE.rx,LAKE.ry,pools.length,
  pools.map(q=>[Math.round(q.cx*10),Math.round(q.cy*10),Math.round(q.r*10)].join(':')).join('|')].join('/');
 if(_lakePlantsCache&&key===_lakePlantsKey)return _lakePlantsCache;
 const bodies=[{kind:'lago',cx:LAKE.cx*T,cy:LAKE.cy*T,seed:7101,
  radius:a=>lakeR(a),
  ok:(x,y)=>{const tx=Math.floor(x/T),ty=Math.floor(y/T);
   return M[ty]&&M[ty][tx]===43&&lakeIn(tx,ty)&&!(typeof radInfAt==='function'&&radInfAt(tx,ty)>.16)}}];
 pools.forEach((q,i)=>bodies.push({kind:'poza',cx:q.cx*T,cy:q.cy*T,seed:7200+i*37,
  radius:a=>poolR(q,a),
  ok:(x,y)=>{const tx=Math.floor(x/T),ty=Math.floor(y/T);
   return M[ty]&&M[ty][tx]===40&&poolIn(q,tx,ty)}}));
 const out=[],porMasa=[];
 bodies.forEach((b,bi)=>{
  /* Perímetro real de la forma suave: de ahí sale la cantidad, no del
     área. Así una masa muy pequeña queda con poquitas y la grande gana
     matas solo a lo largo de su orilla, sin abusar del centro. */
  let perim=0,prev=null;
  for(let i=0;i<=72;i++){const a=i/72*6.283185307,r=b.radius(a);
   const pt=[b.cx+Math.cos(a)*r,b.cy+Math.sin(a)*r];
   if(prev)perim+=Math.hypot(pt[0]-prev[0],pt[1]-prev[1]);prev=pt}
  const perimTiles=perim/T;
  const target=Math.max(1,Math.min(34,Math.round(perimTiles/10.5)));
  const grande=perimTiles>80;
  let puestas=0;
  for(let i=0;i<target;i++){
   const h1=hsU(bi*131+i,b.seed,811),h2=hsU(bi*131+i,b.seed,812),
         h3=hsU(i*31+bi*7,813,b.seed),h4=hsU(bi*131+i,b.seed,814);
   let tipo=h3<.45?'nenufar':(h3<.75?'lenteja':'jacinto');
   if(grande&&i<3)tipo=['nenufar','lenteja','jacinto'][i]; /* en el grande se ven los tres */
   let placed=null;
   for(let att=0;att<9&&!placed;att++){
    const ha=hsU(bi*977+i*17+att,b.seed,820+att);
    const a=(i+.5+(ha-.5)*.72)/target*6.283185307;
    /* Cerca de la orilla de verdad: distancia en px desde el borde,
       no fracción del radio (en el lago grande .7 quedaba lejísimos). */
    const distIn=(grande?30+h2*82:15+h2*24)+att*7;
    const r=Math.max(18,b.radius(a)-distIn);
    const frac=r/b.radius(a);
    const x=b.cx+Math.cos(a)*r,y=b.cy+Math.sin(a)*r;
    if(b.ok(x,y))placed={x:x,y:y,tipo:tipo,seed:b.seed+i*101+att,
     escala:(grande?.88+h4*.38:.66+h4*.28),masa:b.kind,masaIdx:bi,
     angulo:a,frac:frac};
   }
   if(placed){out.push(placed);puestas++}
  }
  porMasa.push({kind:b.kind,perimetroTiles:Math.round(perimTiles*10)/10,
   objetivo:target,puestas:puestas});
 });
 const porTipo={nenufar:0,lenteja:0,jacinto:0};
 for(const q of out)porTipo[q.tipo]++;
 lakePlantsStats={total:out.length,
  grande:out.filter(q=>q.masa==='lago').length,
  pequenos:out.filter(q=>q.masa==='poza').length,
  porTipo:porTipo,porMasa:porMasa,dibujadas:0};
 _lakePlantsCache=out;_lakePlantsKey=key;
 return out;
}
function _lakePlantPad(x,y,rx,ry,seed,flor){
 const notch=hsU(seed,3,901)*6.283;
 X.fillStyle='rgba(5,42,52,.20)';
 X.beginPath();X.ellipse(x+2,y+3,rx,ry,0,0,6.283);X.fill();
 X.fillStyle='#14532d';
 X.beginPath();X.moveTo(x,y);
 X.ellipse(x,y,rx,ry,0,notch+.34,notch+5.94);X.closePath();X.fill();
 X.fillStyle='#1e7a3c';
 X.beginPath();X.moveTo(x,y);
 X.ellipse(x,y-1,rx-2,ry-1.6,0,notch+.34,notch+5.94);X.closePath();X.fill();
 X.strokeStyle='rgba(10,64,32,.75)';X.lineWidth=1;X.beginPath();
 for(let i=0;i<5;i++){const a=notch+.8+i*1.05;
  X.moveTo(x,y-1);X.lineTo(x+Math.cos(a)*(rx-3),y-1+Math.sin(a)*(ry-2.4))}
 X.stroke();
 X.fillStyle='rgba(134,239,172,.55)';
 X.beginPath();X.ellipse(x-rx*.34,y-ry*.38,rx*.28,ry*.20,-.5,0,6.283);X.fill();
 if(flor){
  const fx=x+rx*.34,fy=y-ry*.28;
  X.fillStyle='#f9a8d4';
  for(let i=0;i<5;i++){const a=i/5*6.283+seed%7;
   X.beginPath();X.ellipse(fx+Math.cos(a)*4,fy+Math.sin(a)*2.6,4.2,2.8,a,0,6.283);X.fill()}
  X.fillStyle='#fde68a';X.beginPath();X.arc(fx,fy,2.6,0,6.283);X.fill();
 }
}
function drawLakePlantsCodigo(cx,cy){
 const plants=lakePlantPlacements();
 lakePlantsStats.dibujadas=0;
 if(!plants.length)return;
 const t=Date.now()/1000;
 X.save();X.lineCap='round';X.lineJoin='round';
 for(const q of plants){
  const bob=Math.sin(t*1.25+q.seed)*1.1;
  const x=Math.round(q.x-cx+Math.sin(t*.55+q.seed*1.7)*1.4);
  const y=Math.round(q.y-cy+bob);
  if(x<-76||x>VW+76||y<-60||y>VH+60)continue;
  const s=q.escala*(q.tipo==='lenteja'?1:.55); /* nenufar/jacinto 45% menos */
  if(q.tipo==='nenufar'){
   _lakePlantPad(x-13*s,y+4*s,13*s,8*s,q.seed+1,false);
   _lakePlantPad(x+10*s,y-3*s,16*s,10*s,q.seed+2,hsU(q.seed,5,902)>.42);
   if(hsU(q.seed,6,903)>.45)_lakePlantPad(x+2*s,y+10*s,10*s,6.5*s,q.seed+3,false);
  }else if(q.tipo==='lenteja'){
   X.fillStyle='rgba(5,42,52,.16)';
   X.beginPath();X.ellipse(x+2,y+4,25*s,10*s,0,0,6.283);X.fill();
   for(let i=0;i<42;i++){
    const a=hsU(q.seed+i,7,910)*6.283,rr=Math.sqrt(hsU(q.seed+i,8,911));
    const px=x+Math.cos(a)*rr*24*s,py=y+Math.sin(a)*rr*9*s;
    const rad=(1.3+hsU(q.seed+i,9,912)*1.6)*s;
    X.fillStyle=i%4===0?'#3f9e4d':(i%3===0?'#2e8b47':'#1e7a3c');
    X.beginPath();X.ellipse(px,py,rad,rad*.68,0,0,6.283);X.fill();
    if(i%5===0){X.fillStyle='rgba(220,252,231,.8)';
     X.beginPath();X.arc(px-rad*.3,py-rad*.25,Math.max(.7,rad*.28),0,6.283);X.fill()}
   }
  }else{ /* jacinto: roseta de hojas gruesas con flor morada */
   X.fillStyle='rgba(5,42,52,.20)';
   X.beginPath();X.ellipse(x+2,y+5,22*s,11*s,0,0,6.283);X.fill();
   for(let i=0;i<9;i++){
    const a=i/9*6.283+hsU(q.seed,10,920)*.5;
    const px=x+Math.cos(a)*11*s,py=y+Math.sin(a)*5.5*s;
    X.fillStyle=i%2?'#15803d':'#1e7a3c';
    X.beginPath();X.ellipse(px,py,11*s,6.5*s,a*.35,0,6.283);X.fill();
    X.strokeStyle='rgba(187,247,208,.55)';X.lineWidth=1;X.beginPath();
    X.moveTo(x,y);X.lineTo(px,py);X.stroke();
   }
   X.fillStyle='#1e7a3c';
   X.beginPath();X.ellipse(x,y,10*s,6*s,0,0,6.283);X.fill();
   X.fillStyle='rgba(134,239,172,.5)';
   X.beginPath();X.ellipse(x-3*s,y-2*s,4.5*s,2.2*s,-.4,0,6.283);X.fill();
   const fx=x+7*s,fy=y-10*s;
   X.strokeStyle='#166534';X.lineWidth=2;X.beginPath();
   X.moveTo(x+3*s,y-2*s);X.quadraticCurveTo(fx-2*s,fy+5*s,fx,fy+2*s);X.stroke();
   X.fillStyle='#a78bfa';
   for(let i=0;i<5;i++){const a=i/5*6.283;
    X.beginPath();X.ellipse(fx+Math.cos(a)*4.4*s,fy+Math.sin(a)*3*s,4.4*s,3*s,a,0,6.283);X.fill()}
   X.fillStyle='#fde68a';X.beginPath();X.arc(fx,fy,2.4*s,0,6.283);X.fill();
  }
  lakePlantsStats.dibujadas++;
 }
 X.restore();X.globalAlpha=1;
}


/* Plantas flotantes IA cenitales (2026-12-25): recortadas de la hoja
   generada y quitado el fondo de agua; los webp viven en
   assets/images/plantas_flotantes/ y aqui van incrustados en base64
   porque desde file:// una imagen suelta contamina el canvas y la
   captura al guardar sale «SIN IMAGEN». Si aun no cargaron, dibujo las
   de codigo de siempre (drawLakePlantsCodigo), que quedan conservadas. */
const LAKE_PLANT_IMG_SRC={nenufar:'data:image/webp;base64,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',lenteja:'data:image/webp;base64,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',jacinto:'data:image/webp;base64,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'};
const LAKE_PLANT_IMG={};let _lakePlantImgsLoaded=false;
function loadLakePlantImgs(){if(_lakePlantImgsLoaded||typeof Image==='undefined')return;_lakePlantImgsLoaded=true;
 for(const k in LAKE_PLANT_IMG_SRC){const im=new Image();im.src=LAKE_PLANT_IMG_SRC[k];LAKE_PLANT_IMG[k]=im}}
function lakePlantImgReady(k){const im=LAKE_PLANT_IMG[k];return !!(im&&im.complete&&im.naturalWidth>0)}
function drawLakePlants(cx,cy){
 loadLakePlantImgs();
 if(!lakePlantImgReady('nenufar')||!lakePlantImgReady('lenteja')||!lakePlantImgReady('jacinto')){
  drawLakePlantsCodigo(cx,cy);return}
 const plants=lakePlantPlacements();
 lakePlantsStats.dibujadas=0;
 if(!plants.length)return;
 const t=Date.now()/1000;
 X.save();X.imageSmoothingEnabled=false;
 for(const q of plants){
  const bob=Math.sin(t*1.25+q.seed)*1.1;
  const x=Math.round(q.x-cx+Math.sin(t*.55+q.seed*1.7)*1.4);
  const y=Math.round(q.y-cy+bob);
  if(x<-90||x>VW+90||y<-80||y>VH+80)continue;
  const s=q.escala,im=LAKE_PLANT_IMG[q.tipo];
  /* ancho en pantalla por tipo; la lenteja se aplasta un poco porque
     su mancha recortada es alta y en cenital se lee como parche ovalado */
  /* nenufar rosita y jacinto 45% mas pequeños (x0.55); lenteja igual */
  const w=(q.tipo==='lenteja'?56:q.tipo==='jacinto'?22:23.1)*s;
  const h=q.tipo==='lenteja'?32*s:w*im.naturalHeight/im.naturalWidth;
  X.fillStyle='rgba(5,42,52,.20)';
  X.beginPath();X.ellipse(x+2,y+h*.30,w*.44,Math.max(3,h*.13),0,0,6.283);X.fill();
  X.save();X.translate(x,y);
  X.rotate((hsU(q.seed,11,930)-.5)*.5);
  if(hsU(q.seed,12,931)>.5)X.scale(-1,1); /* espejo para variar */
  X.drawImage(im,-w/2,-h/2,w,h);
  if(q.tipo==='nenufar'&&hsU(q.seed,13,932)>.4){
   /* una hojita hermana mas pequeña al lado, como en el dibujo anterior */
   const w2=w*.55,h2=h*.55;
   X.drawImage(im,w*.30,-h*.52,w2,h2);
  }
  X.restore();
  lakePlantsStats.dibujadas++;
 }
 X.restore();X.globalAlpha=1;
}

const _E=[],_walls=[],_wallPool=[],_drawables=[],_drawPool=[];
const _elHp=$('hpb'),_elSt=$('stb'),_elHg=$('hgb'),_elRad=$('radb'),_elRadRow=$('radRow');function _barW(el,v){const w=Math.round(v*2)/2;if(el._w!==w){el._w=w;el.style.width=w+'%'}}
/* Agua animada del río subterráneo: espuma que corre río abajo sobre el
   río horneado en el trozo, y cascada ocasional en el nacimiento. */
function hoverAt(x,y,r){return typeof mx!=='undefined'&&Math.hypot(mx-x,my-y)<r}
/* Resaltado al acercarse: el interactuable
   más cercano al jugador lleva el mismo anillo crema/brillo que el del
   cursor, sin necesidad de pasar el ratón por encima. */
function nearPlayer(wx,wy,maxD){return typeof P!=='undefined'&&P&&!P.dead&&Math.hypot(P.x-wx,P.y-wy)<=(maxD||2.4*T)}
function hoverRing(x,y,rx,ry){if(st==='dying'||st==='dead')return; /* al morir ya no resalto objetos: mi interfaz desaparece */glowLight(X,x,y-3,Math.max(rx,ry)*1.9,'255,240,190',.32);X.strokeStyle='rgba(255,243,208,.9)';X.lineWidth=2;X.beginPath();X.ellipse(x,y,rx,ry,0,0,6.3);X.stroke()}
/* Mi unico boton E en todo el juego: el cafecito que puse en el
   barril, 16x16 crema con borde cafe, letra Oswald cafe y el mismo
   balanceo suave. Lo uso en botin, recursos, barril y carteles para
   que no convivan dos E distintas; el aviso general de ayuda en
   hud.css lleva este mismo aspecto. */
let _eQueue=null;
function drawEButton(x,y){
 if(st==='dying'||st==='dead')return; /* al morir tampoco dejo avisos E/A sobre el mundo */
 /* Mi boton E va en capa superior: durante el render lo encolo y
    lo pinto despues de hierbitas, arboles y muros. Antes se
    dibujaba con el objeto y la hierbita de delante lo tapaba. */
 if(_eQueue){_eQueue.push([x,y]);return}
 const bob=Math.sin(Date.now()/220)*1.6;
 /* Con mando conectado mi aviso del suelo y de objetos es la A verde
    de Xbox animada, no la E de teclado. */
 if(typeof PD!=='undefined'&&PD.connected){X.fillStyle='#171717';X.beginPath();X.arc(x,y+bob,9,0,7);X.fill();X.fillStyle='#107c10';X.beginPath();X.arc(x,y+bob,7.5,0,7);X.fill();X.fillStyle='rgba(255,255,255,.35)';X.beginPath();X.ellipse(x-2.5,y-3+bob,3,1.8,-.6,0,7);X.fill();X.fillStyle='#ffffff';X.font='700 9px Oswald,sans-serif';X.textAlign='center';X.textBaseline='middle';X.fillText('A',x,y+.5+bob);X.textBaseline='alphabetic';return}
 X.fillStyle='#efe0bd';X.fillRect(x-8,y-8+bob,16,16);X.strokeStyle='#6b4423';X.lineWidth=2;X.strokeRect(x-7,y-7+bob,14,14);X.fillStyle='#4a2f14';X.font='700 9px Oswald,sans-serif';X.textAlign='center';X.textBaseline='middle';X.fillText('E',x,y+.5+bob);X.textBaseline='alphabetic'}
/* Resaltado de objetos del terreno que faltaban: baldosas, muros, puertas,
   antorchas puestas y de cueva, cofres, llaves, rocas, cajas y demás objetos
   de tile. Los recogibles, minas, troncos y objetos del suelo ya tenían su
   anillo; los árboles conservan su regla de resplandecer solo si se puede
   hacer algo con ellos. */
/* Fuera del selector la decoracion caminable sin interaccion: arbusto
   (6), escombros (16) y monton de basura (60), como las flores (7).
   El cuadro crema promete que se puede hacer algo; en esos tiles no
   hay E ni clic que valga y solo confunde. El arbusto de bayas es un
   nodo aparte (arbustoBaya) y conserva su anillo y su E. */
const HOVER_TILES=new Set([4,5,9,10,14,15,17,18,25,26,27,28,29,34,35,36,45,46,47,51,52,53,56,57,61,62,63,64,65,80,81,84,85,86,87,88,90,91,92,93,73,98,99,101,102,103,104,105,107,108,110,113,114,115,116,117,118,119,120,122]);
let _torchCursorHidden=false, _torchPreviewOn=false;
function drawTorchGhost(cx,cy){
 _torchPreviewOn=false;
 /* Vista previa de la antorcha en PARED:
    con la antorcha SELECCIONADA, al pasar el cursor por una pared se ve
    el SPRITE de la antorcha: VERDE en el tile válido (pared frontal
    libre de mi base, o el tile de siempre en cueva, a 5 tiles o menos
    del jugador) y ROJO en cualquier otro tile de pared (de perfil, ya
    tiene una, o está lejos). La crucecita
    del cursor se oculta mientras se ve la vista previa. Esto es SOLO
    vista previa: la colocación sigue siendo directa con 1 clic, sin
    icono, sin anillo y sin segundo clic. En SUELO se conserva la vista
    previa de siempre (cuadro verde/rojo + antorchita). Sobre una
    antorcha ya puesta no se dibuja nada. */
 const _wrap=$('wrap');
 const _cursorOff=()=>{if(_torchCursorHidden&&_wrap){_wrap.style.removeProperty('cursor');_torchCursorHidden=false}};
 if(st!=='play'||typeof buildTileAtMouse!=='function'){_cursorOff();return}
 const selTorch=typeof torchSelected==='function'?torchSelected():false;
 if(typeof torchMode==='undefined'||(!torchMode&&!selTorch)){_cursorOff();return}
 if((typeof _mouseOverUI!=='undefined'&&_mouseOverUI)||(typeof invOpen!=='undefined'&&invOpen)){_cursorOff();return}
 const[gtx,gty]=buildTileAtMouse();const gx=Math.round(gtx*T-cx),gy=Math.round(gty*T-cy);
 if(typeof torchAt==='function'&&torchAt(gtx,gty)>=0){_cursorOff();return}
 const near=Math.hypot(gtx-Math.floor(P.x/T),gty-Math.floor(P.y/T))<=5;
 if(typeof _sobrePuerta==='function'&&_sobrePuerta(gtx,gty)&&(torchMode||selTorch)){
  /* Antorcha encima de una puerta: previa roja y cartelito, igual
     que cualquier otro colocable. */
  _torchPreviewOn=true;
  if(_wrap){_wrap.style.setProperty('cursor','none','important');_torchCursorHidden=true}
  X.save();X.globalAlpha=.28;X.fillStyle='#c8283c';X.fillRect(gx,gy,T,T);X.restore();
  X.strokeStyle='#ff6a6a';X.lineWidth=2;X.strokeRect(gx+1,gy+1,T-2,T-2);
  const fy=gy+13;
  _previaRojaSobrePuerta(gtx,gty,()=>{R(gx+14,fy+2,4,15,'#4a2f16');R(gx+13,fy+1,6,3,'#6a4a2a');R(gx+14,fy-4,4,6,'#e8742c');R(gx+15,fy-6,2,4,'#ffd166')},[[gtx,gty]]);
  _tooltipNoColocar(gtx,gty);
  return;
 }
 if(typeof torchWallOk==='function'&&torchWallOk(gtx,gty)){
  const ok=near&&typeof torchTopTile==='function'&&torchTopTile(gtx,gty)&&typeof torchWallFree==='function'&&torchWallFree(gtx,gty);
  _torchPreviewOn=true;
  if(_wrap){_wrap.style.setProperty('cursor','none','important');_torchCursorHidden=true}
  X.save();X.globalAlpha=.45;X.fillStyle=ok?'#2f7a3a':'#c8283c';X.fillRect(gx,gy,T,T);X.restore();
  X.strokeStyle=ok?'#7ae08a':'#ff6a6a';X.lineWidth=2;X.strokeRect(gx+1,gy+1,T-2,T-2);
  R(gx+14,gy+9,4,11,ok?'#2f7a3a':'#6a6a6a');R(gx+13,gy+8,6,3,ok?'#4caf50':'#8a8a8a');R(gx+14,gy+3,4,6,ok?'#7ae08a':'#ff6a6a');R(gx+15,gy+1,2,4,ok?'#d6ffd6':'#ffc0c0');
  return;
 }
 if(!torchMode){_cursorOff();return}
 _torchPreviewOn=true;
 if(_wrap){_wrap.style.setProperty('cursor','none','important');_torchCursorHidden=true}
 const ok=near&&torchAt(gtx,gty)<0&&torchGroundOk(gtx,gty);
 X.save();X.globalAlpha=.4;X.fillStyle=ok?'#2f7a3a':'#c8283c';X.fillRect(gx,gy,T,T);X.restore();
 X.strokeStyle=ok?'#7ae08a':'#ff6a6a';X.lineWidth=2;X.strokeRect(gx+1,gy+1,T-2,T-2);
 const fy=gy+13;R(gx+14,fy+2,4,15,'#4a2f16');R(gx+13,fy+1,6,3,'#6a4a2a');R(gx+14,fy-4,4,6,ok?'#e8742c':'#8a8a8a');R(gx+15,fy-6,2,4,ok?'#ffd166':'#b0b0b0');
}
/* Fogata colocada (2026-12-12): 4 troncos cortos en cruz sobre ceniza,
   llama Pixelbolt (hoja que aprobé) cuando arde, texto fijo
   TRONCOS: n / 3 sin encender, icono de encender con 3 troncos
   (ENCENDER al pasar el mouse; sin mechero/antorcha avisa en pequeño)
   y barrita verde de combustible cuando está encendida.
   Uso la base SIN llama (fogata_base: anillo de piedras completo y
   troncos) en los dos estados: antes apagada recortaba la franja
   inferior del sprite con llama y se veía cortada/aplastada, y
   encendida dibujaba el sprite completo con su llama estática más
   la llama animada encima, desalineadas: dos llamas. Ahora la única
   llama es la animada. Su base va en todo el centro del anillo de
   piedras: la base se dibuja de sy-18 a sy+7 (centro sy-5) y la
   llama termina 5 px sobre el punto que le paso, así que la llamo
   en sy y su base queda en sy-5; antes la llamaba en sy+8 y quedaba
   pegada al borde inferior. Las chispas suben con ella; el brillo y
   la luz de noche ya nacían en sy-6, en el centro. */
function drawCampfireAt(sx,sy,c,alpha){
 X.save();if(alpha!==undefined)X.globalAlpha=alpha;
 X.fillStyle='rgba(0,0,0,.28)';X.beginPath();X.ellipse(sx,sy+3,15,5,0,0,6.3);X.fill();
 if(drawSpr55Fit(X,'fogata_base',sx,sy+7,34,36)){
  if(c.lit||c.dying>0){glowLight(X,sx,sy-6,46,'255,170,70',.30);drawBurnFlames(sx,sy,c.dying>0?.24:.46,(c.tx||0)*3+(c.ty||0),true);const t=performance.now()/1000;for(let i=0;i<5;i++){const ph=(t*.5+i*.37)%1;X.fillStyle='rgba(255,180,80,'+(0.8*(1-ph)).toFixed(2)+')';X.fillRect(Math.round(sx-5+((i*37)%11)+Math.sin(t*3+i)*2),Math.round(sy-16-ph*14),2,2)}}
  X.restore();return}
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
: escala.46 = llama de ~40x21 px, antes.88
     (~76 px, más ancha que el personaje). La LUZ no cambia: el
     punchLight de 150 px sigue igual en la capa de oscuridad. */
  const sc=c.dying>0?.24:.46;
  glowLight(X,sx,sy-6,46,'255,170,70',.30);
  drawBurnFlames(sx,sy,sc,(c.tx||0)*3+(c.ty||0),true);
  /* brasas */
  const t=performance.now()/1000;
  for(let i=0;i<5;i++){const ph=(t*.5+i*.37)%1;X.fillStyle='rgba(255,180,80,'+(0.8*(1-ph)).toFixed(2)+')';X.fillRect(Math.round(sx-5+((i*37)%11)+Math.sin(t*3+i)*2),Math.round(sy-16-ph*14),2,2)}
 }
 X.restore();
}
function _campSign(sx,sy,text,small){
 if(st==='dying'||st==='dead')return; /* mis cartelitos tambien se apagan al morir */
 X.save();X.font='700 '+(small?9:10)+'px Oswald, sans-serif';X.textAlign='center';X.textBaseline='middle';
 const w=Math.ceil(X.measureText(text).width)+12,h=small?15:17;
 X.fillStyle='#efe0bd';X.strokeStyle='#7a5a34';X.lineWidth=2;
 X.beginPath();X.roundRect(sx-w/2,sy-h/2,w,h,5);X.fill();X.stroke();
 X.fillStyle='#4a3421';X.fillText(text,sx,sy+1);X.restore();
}
/* Bandera de base colocada: mástil de palo con banderín de su color
   ondeando suave, resaltada al acercarse o pasar el cursor. */
const _flagTintCache={};
function flagTintedSprite(colorIdx,cols){
 if(_flagTintCache[colorIdx])return _flagTintCache[colorIdx];
 if(typeof spr55Ready!=='function'||!spr55Ready('bandera'))return null;
 const src=SPR55['bandera'],cv=document.createElement('canvas');
 cv.width=src.naturalWidth;cv.height=src.naturalHeight;
 const g=cv.getContext('2d');g.drawImage(src,0,0);
 let img;try{img=g.getImageData(0,0,cv.width,cv.height)}catch(e){return null}
 const hex=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
 const dark=hex(cols[0]),light=hex(cols[1]),d=img.data;
 /* Tiño solo la tela roja saturada de mi sprite y conservo su
    sombreado; el mástil marrón y las piedras quedan intactos. Así
    CAMBIAR COLOR se ve en el mundo sin montar otro banderín encima. */
 for(let i=0;i<d.length;i+=4){
  const r=d[i],gg=d[i+1],b=d[i+2];
  if(d[i+3]<100||r<90||r<gg*1.65||r<b*1.65)continue;
  const t=Math.max(0,Math.min(1,(r-90)/130));
  d[i]=Math.round(dark[0]+(light[0]-dark[0])*t);
  d[i+1]=Math.round(dark[1]+(light[1]-dark[1])*t);
  d[i+2]=Math.round(dark[2]+(light[2]-dark[2])*t);
 }
 g.putImageData(img,0,0);_flagTintCache[colorIdx]=cv;return cv;
}
function drawFlagAt(sx,sy,colorIdx,alpha){
 X.save();if(alpha!==undefined)X.globalAlpha=alpha;
 const cols=(typeof FLAG_COLORS!=='undefined'&&FLAG_COLORS[colorIdx])||['#1e3a8a','#2e56c8'];
 X.fillStyle='rgba(0,0,0,.28)';X.beginPath();X.ellipse(sx,sy+3,11,4,0,0,6.3);X.fill();
 /* Mi sprite ya trae su banderín: lo tiño de mi color elegido en vez
    de montarle otro por código encima, que se veía duplicado. */
 const tinted=flagTintedSprite(colorIdx||0,cols);
 if(tinted){
  const s=Math.min(30/tinted.width,38/tinted.height);
  const w=Math.max(1,Math.round(tinted.width*s)),h=Math.max(1,Math.round(tinted.height*s));
  X.imageSmoothingEnabled=false;X.drawImage(tinted,Math.round(sx-w/2),Math.round(sy+5-h),w,h);
  X.restore();return;
 }
 if(drawSpr55Fit(X,'bandera',sx,sy+5,30,38)){X.restore();return}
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
   personajes: antes se dibujaban con la base y la
   hierba alta de delante tapaba el texto TRONCOS. */
function drawCampfireSigns(cx,cy){
 if(st==='dying'||st==='dead')return; /* sin barritas ni iconos de fogata sobre mi cadaver */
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
function drawBeds(cx,cy){if(typeof placedBeds==='undefined'||typeof drawBedAt!=='function'||inCave)return;for(const b of placedBeds){const x=b.tx*T-cx,y=b.ty*T-cy;if(x<-80||x>VW+80||y<-80||y>VH+80)continue;const _bw=b.rot?32:64,_bh=b.rot?64:32;if(nearPlayer(b.tx*T+_bw/2,b.ty*T+_bh/2,2.6*T)||hoverAt(x+_bw/2,y+_bh/2,34))hoverRing(x+_bw/2,y+_bh-3,_bw/2+3,8);drawBedAt(b.tx,b.ty,b.rot,cx,cy,1,b.sabana)}}
function drawHoverHighlights(cx,cy){
 /* Mi recuadrito de seleccion sale igual con mi cursor libre del
    mando que con el raton: mi cursor del mando ya mueve mx/my como
    el raton, asi que no lo apago cuando el dispositivo es el mando.
    Manda el ultimo dispositivo usado y nunca salen dos recuadros. */
 if(st!=='play'||typeof mx==='undefined'||typeof buildTileAtMouse!=='function')return;
 if((typeof _mouseOverUI!=='undefined'&&_mouseOverUI)||invOpen||(typeof anyOverlayOpen==='function'?anyOverlayOpen():false))return;
 if((typeof buildMode!=='undefined'&&buildMode)||(typeof doorMode!=='undefined'&&doorMode)||(typeof floorMode!=='undefined'&&floorMode)||(typeof torchMode!=='undefined'&&torchMode)||(typeof torchSelected==='function'&&torchSelected())||(typeof bedMode!=='undefined'&&bedMode))return;
 /* Las antorchas YA PUESTAS no llevan anillo al pasar el ratón
    (una vez puesta, sin rayitas alrededor; la
    colocación directa 2026-12-11 ya no tiene icono ni anillo).
    Las precolocadas de la cueva conservan su anillo. */
 if(inCave&&typeof curTorches!=='undefined')for(const tc of curTorches){const txp=Math.round(tc.x-cx),typ=Math.round(tc.y-cy);if(hoverAt(txp,typ+4,20)){hoverRing(txp,typ+5,13,16);return}}
 /* Con la mano izquierda o derecha seleccionada (ranuras 1 y 2) no sale el
    selector de baldosa: estorba para minar y para usar las armas. Solo sale
    de la ranura 3 en adelante. El fantasma de colocación es otra cosa. */
 /* Con mis iconos de desmontar abiertos con el mando si muestro el
    recuadro aunque lleve la mano seleccionada: asi veo a que tramo
    de alrededor se pasa mi seleccion al mover el cursor. */
 const _padOpts=typeof dev!=='undefined'&&dev==='pad'&&typeof dismantlePadOpts!=='undefined'&&dismantlePadOpts;
 if(typeof sel!=='undefined'&&sel<2&&!_padOpts)return;
 let[tx,ty]=buildTileAtMouse();let t=M[ty]&&M[ty][tx];if(t===undefined)return;
 let hasFloor=typeof floorAt==='function'&&floorAt(tx,ty);
 if(!HOVER_TILES.has(t)&&!hasFloor){
  /* La parte alta del sprite de mi muro cae en el tile de arriba:
     si mi cursor esta ahi y el muro de abajo esta a mi alrededor,
     el recuadro va sobre ese muro, igual que mi seleccion con X. */
  const bt=M[ty+1]&&M[ty+1][tx];
  const cerca=typeof P!=='undefined'&&P&&Math.max(Math.abs(tx-Math.floor(P.x/T)),Math.abs(ty+1-Math.floor(P.y/T)))<=2;
  if((bt===90||bt===91||bt===92||bt===93)&&cerca){ty++;t=bt;hasFloor=false}
  else return;
 }
 const x=Math.round(tx*T-cx),y=Math.round(ty*T-cy);
 glowLight(X,x+16,y+16,42,'255,240,190',.18);
 X.save();X.strokeStyle='rgba(255,243,208,.95)';X.lineWidth=2;X.strokeRect(x+1.5,y+1.5,T-3,T-3);X.restore();
}
/* Un árbol solo resplandece si se puede hacer algo con él: sacudirlo
   (tiene fruta lista) o talarlo (hacha equipada en la mano activa). */
function treeActionable(tx,ty){if(M[ty]&&(M[ty][tx]===100||M[ty][tx]===107))return false; /* manglar y arbol seco no se talan */ /* el manglar no se tala ni resplandece como talable */return fruitReady(tx,ty)||(typeof resinReady==='function'&&resinReady(tx,ty))||(typeof activeMeleeId==='function'&&['hachaPiedra','hachaHierro','hachaAcero'].includes(activeMeleeId()))}
/* Reaparición de montoncitos: a las 24 h de juego (misma hora del día
   siguiente) y SOLO fuera del campo de visión: si el jugador está
   mirando el sitio cuando toca, espera a que se aleje. */
/* Revisión de montoncitos de superficie: js/respawn.js. */
function drawGatherNodes(cx,cy){
 if(inCave){drawCaveMines(cx,cy);drawCaveGather(cx,cy);return}
 if(inTestZone){drawCaveMines(cx,cy);drawTestZone(cx,cy);return}
 if(typeof gatherNodes==='undefined')return;
 let _nearNode=null,_nearD=2.4*T;
 /* Primero descarto por distancia: revisar el respawn de mis 5.139 nodos dos veces por fotograma me costaba ~10 ms; solo el cercano necesita la revisión. */
 for(const n of gatherNodes){const dx=P.x-n.x,dy=P.y-n.y;if(dx>_nearD||dx<-_nearD||dy>_nearD||dy<-_nearD)continue;const k=n.tx+','+n.ty;if(!respawnSurfaceGatherReady(n,k))continue;const d=Math.hypot(dx,dy);if(d<_nearD){_nearD=d;_nearNode=n}}
 for(const n of gatherNodes){
  /* Fuera de pantalla no reviso ni dibujo: la cuenta de respawn se
     revisa al entrar en pantalla, y si estoy cerca sigue esperando
     como siempre. */
  const _sx=Math.round(n.x-cx),_sy=Math.round(n.y-cy);
  if(_sx<-40||_sx>VW+40||_sy<-40||_sy>VH+40)continue;
  const k=n.tx+','+n.ty;const _listo=respawnSurfaceGatherReady(n,k);
  /* El arbusto de bayas en espera de respawn se sigue viendo, solo
     sin los frutos rosados y sin anillo ni E: desaparecen las
     bayas, no todo el arbusto. Al cumplirse su tiempo y alejarme,
     vuelven las bayas y la E como siempre. */
  const _sinBayas=n.kind==='arbustoBaya'&&!_listo;
  if(!_listo&&typeof gatherTaken!=='undefined'&&gatherTaken['boom:'+k])continue; /* arbusto explotado: desaparece entero bajo el humo, no queda sin bayas */
  if(_listo&&typeof gatherTaken!=='undefined'&&gatherTaken['boom:'+k])delete gatherTaken['boom:'+k];
  if(!_listo&&!_sinBayas)continue;
  const x=_sx,y=_sy;
  const hov=hoverAt(x,y,26);
  /* Las rocas de piedra y marmol las dibujo un 40 % mas pequenas que
     el tamano anterior en el mundo (grande 29x26 a 17x16, normal
     23x21 a 14x13), con su sombra acorde; su tile, colision, minado
     y el resaltado con E no cambian. */
  const _roca=n.kind==='piedra'||n.kind==='marmol';
  const _arcilla=n.kind==='arcilla';
  const _yesca=n.kind==='yesca'; /* yesca un 40 % mas pequena: normal 29x26 a 17x16, grande 36x32 a 22x19 */ /* bloques de arcilla un 45 % mas pequenos: normal 29x26 a 16x14, grande 36x32 a 20x18, sombra y anillo acordes; recoger con E y respawn no cambian */
  X.fillStyle='rgba(0,0,0,.22)';X.beginPath();X.ellipse(x,y+4,_roca?(n.big?7:5):_arcilla?(n.big?8:6):_yesca?(n.big?9:6):(n.big?15:10),3,0,0,6.3);X.fill();
  const _nspr={piedra:'piedra',marmol:'marmol',arena:'arena',arcilla:'arcilla',cemento:'cemento',yesca:'yesca',paloMadera:'palo',fibra:'fibra'}[n.kind];
  const _ndrew=(typeof drawIngredienteNode==='function'&&drawIngredienteNode(n,x,y,_sinBayas))?true:_nspr?drawSpr55Fit(X,_nspr,x,y+6,_roca?(n.big?17:14):_arcilla?(n.big?20:16):_yesca?(n.big?22:17):(n.big?36:29),_roca?(n.big?16:13):_arcilla?(n.big?18:14):_yesca?(n.big?19:16):(n.big?32:26)):(typeof COCINA_ITEMS!=='undefined'&&COCINA_ITEMS[n.kind]&&typeof drawCocinaArt==='function'?drawCocinaArt(X,n.kind,x,y+6,n.kind==='ave'?20:(n.big?36:29),n.kind==='ave'?18:(n.big?32:26)):false);
  if(!_ndrew){if(n.kind==='piedra'){/* 3 variedades (2026-12-13): pequeña, mediana y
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
  else if(n.kind==='arcilla'){X.fillStyle='#7e4526';X.beginPath();X.ellipse(x,y+1,7,3,0,0,6.3);X.fill();R(x-6,y-2,12,3,'#9a5a3a');R(x-4,y-4,8,3,'#b06a44');R(x-2,y-6,4,2,'#c47a50');R(x-1,y-5,2,1,'#e0a878');R(x+3,y-2,2,1,'#8a4f30');if(n.big){R(x+2,y-5,5,3,'#a05f3c');R(x+3,y-6,3,2,'#c47a50')}}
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
  }
  if(!_sinBayas&&(hov||n===_nearNode))hoverRing(x,y+2,_arcilla?(n.big?11:9):(n.big?19:16),_arcilla?5:7);
  if(n.kind==='paloMadera'&&n===_nearNode&&Math.hypot(P.x-n.x,P.y-n.y)<52)drawEButton(x,y-18)
 }
 if(typeof drawSurfaceMines==='function')drawSurfaceMines(cx,cy);
}
/* Minas de superficie (mini zonas, 2026-12-11): mismo dibujo que las de
   cueva, pero sobre surfaceMines. Se llama desde drawGatherNodes. */
/* Pico que flota sobre la mina al acercarme: uso el icono nuevo del
   pico mas debil (pico de piedra), incrustado para no manchar la
   miniatura al guardar desde archivo local. */
let _minePickImg=null;
function drawMinePickIcon(x,y){
 if(st==='dying'||st==='dead')return; /* mi icono de mina tambien es interfaz y se va al morir */
 if(!_minePickImg){_minePickImg=new Image();_minePickImg.src='data:image/webp;base64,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'}
 if(!_minePickImg.complete||!_minePickImg.naturalWidth)return;
 X.save();X.translate(x,y-34);X.rotate(-0.5);X.imageSmoothingEnabled=false;
 X.drawImage(_minePickImg,1,6,186,202,-10,-11,20,22);X.restore();
}
function drawSurfaceMines(cx,cy){
 if(typeof surfaceMines==='undefined'||inCave||inTestZone)return;
 const COL={cobre:'#c87a3a',carbon:'#2a2a30',hierro:'#c8c8d0',plata:'#e8e8f4',acero:'#9ab0c4',oro:'#ffd166',cristal:'#9ad8e8',obsidiana:'#4a4a66'};
 for(const m of surfaceMines){
  if(typeof mineResLeft==='function'&&mineResLeft(m).r<=0)continue;
  const x=Math.round(m.x-cx),y=Math.round(m.y-cy);if(x<-50||x>VW+50||y<-50||y>VH+50)continue;
  X.fillStyle='rgba(0,0,0,.3)';X.beginPath();X.ellipse(x,y+5,16,4,0,0,6.3);X.fill();
  if(!drawSpr55Fit(X,'mina_'+m.type,x,y+7,34,30)){R(x-13,y-3,26,9,'#5a4a3a');R(x-10,y-8,20,7,'#6a5a46');R(x-6,y-12,12,6,'#7a6a52');
  const c=COL[m.type]||'#c8c8d0';
  R(x-8,y-7,5,4,c);R(x+3,y-5,4,3,c);R(x-2,y-11,4,3,c)}
  if(hoverAt(x,y,30)){hoverRing(x,y+3,20,8);if(!(typeof mining!=='undefined'&&mining&&mining.mine===m)){drawMinePickIcon(x,y)}}
 }
}
function drawCaveGather(cx,cy){if(typeof curGather==='undefined')return;let _nearCave=null,_nearCD=2.4*T;for(const n of curGather){const k=caveGatherKey(n.tx,n.ty);if(!respawnCaveGatherReady(k))continue;const d=Math.hypot(P.x-n.x,P.y-n.y);if(d<_nearCD){_nearCD=d;_nearCave=n}}for(const n of curGather){const k=caveGatherKey(n.tx,n.ty);if(!respawnCaveGatherReady(k))continue;const x=Math.round(n.x-cx),y=Math.round(n.y-cy);if(x<-50||x>VW+50||y<-50||y>VH+50)continue;const _cspr={piedra:'piedra',arena:'arena',yesca:'yesca',arcilla:'arcilla'}[n.kind];if(_cspr&&drawSpr55Fit(X,_cspr,x,y+6,n.kind==='piedra'?14:n.kind==='arcilla'?16:n.kind==='yesca'?17:29,n.kind==='piedra'?13:n.kind==='arcilla'?14:n.kind==='yesca'?16:26) /* arcilla de cueva tambien un 45 % mas pequena: 29x26 a 16x14 */){} /* la roca de cueva va al mismo tamano nuevo que la normal de superficie */else if(n.kind==='piedra'){R(x-10,y-4,20,8,'#8a8a8a');R(x-7,y-9,12,6,'#a8a8a8');R(x-2,y-13,6,5,'#c8c8c8')}else if(n.kind==='arena'){R(x-11,y-3,22,6,'#d8c890');R(x-8,y-7,14,5,'#e8d8a0');R(x-4,y-10,7,4,'#f0e0b0')}else if(n.kind==='yesca'){R(x-11,y,22,4,'#7a6a30');R(x-8,y-4,16,5,'#a8944a');R(x-7,y-9,3,7,'#c9b86a');R(x-2,y-12,3,9,'#d8c87a');R(x+3,y-9,3,7,'#a8944a');R(x-4,y-6,3,3,'#e8d894')}else{R(x-6,y-2,11,4,'#b07850');R(x-4,y-4,7,3,'#c89068');R(x-2,y-7,3,3,'#d8a078')}if(hoverAt(x,y,30)||n===_nearCave)hoverRing(x,y+3,20,8)}}
function drawCaveMines(cx,cy){
 if(typeof curMines==='undefined')return;
 const COL={cobre:'#c87a3a',carbon:'#2a2a30',hierro:'#c8c8d0',plata:'#e8e8f4',acero:'#9ab0c4',oro:'#ffd166',cristal:'#9ad8e8',obsidiana:'#4a4a66'};
 for(const m of curMines){
  if(typeof mineResLeft==='function'&&mineResLeft(m).r<=0)continue;
  const x=Math.round(m.x-cx),y=Math.round(m.y-cy);if(x<-50||x>VW+50||y<-50||y>VH+50)continue;
  X.fillStyle='rgba(0,0,0,.3)';X.beginPath();X.ellipse(x,y+5,16,4,0,0,6.3);X.fill();
  if(drawSpr55Fit(X,'mina_'+m.type,x,y+7,34,30)){}
  else{R(x-13,y-3,26,9,'#5a4a3a');R(x-10,y-8,20,7,'#6a5a46');R(x-6,y-12,12,6,'#7a6a52');
  const c=COL[m.type]||'#c8c8d0';
  if(m.type==='cristal'){R(x-3,y-20,5,12,c);R(x+4,y-16,4,9,c);R(x-9,y-14,4,7,c);R(x-2,y-19,2,5,'#ffffff')}
  else if(m.type==='obsidiana'){R(x-8,y-9,7,6,c);R(x+2,y-7,6,5,c);R(x-3,y-13,5,4,'#6a6a8a')}
  else{R(x-8,y-7,5,4,c);R(x+3,y-5,4,3,c);R(x-2,y-11,4,3,c)}}
  if(hoverAt(x,y,30)){hoverRing(x,y+3,20,8);if(!(typeof mining!=='undefined'&&mining&&mining.mine===m)){drawMinePickIcon(x,y)}}
 }
 /* Brillo de mis vetas valiosas en la cara visible de la pared. */
 if(typeof drawExcavVetas==='function')drawExcavVetas(cx,cy);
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
 /* Titulos de las dos zonas y nombre de cada carril sobre su entrada,
    girado para que quepa en los 3 tiles de ancho. */
 X.font='700 13px Oswald,sans-serif';
 label('ZONA DE ÁRBOLES Y OBJETOS',88*T+16-cx,6*T-cy);
 label('CARRILES DE ENEMIGOS · entra por el hueco de arriba de cada carril',50*T+16-cx,(TEST_LANE_TOP-1)*T+8-cy);
 X.font='700 9px Oswald,sans-serif';
 if(typeof testLanes!=='undefined')for(const ln of testLanes){
  const x=(ln.x0+1)*T+16-cx,y=(TEST_LANE_TOP-2)*T+16-cy;
  if(x<-40||x>VW+40||y<-140||y>VH+40)continue;
  X.save();X.translate(x,y);X.rotate(-Math.PI/2);
  X.fillStyle='rgba(26,13,5,.75)';const w=X.measureText(ln.def.nombre).width+8;
  X.fillRect(-w/2,-6,w,12);X.fillStyle='#efe0bd';X.fillText(ln.def.nombre,0,3);X.restore()}
 for(const s of testSigns){const x=Math.round(s.tx*T+16-cx),y=Math.round(s.ty*T+16-cy);
  if(x<-70||x>VW+70||y<-70||y>VH+70)continue;
  const sw=Math.max(32,X.measureText(s.label).width+12);
  R(x-2,y-2,4,16,'#6b4423');R(x-sw/2,y-20,sw,18,'#efe0bd');
  X.strokeStyle='#6b4423';X.lineWidth=2;X.strokeRect(x-sw/2+1,y-19,sw-2,16);
  X.fillStyle='#4a2f14';X.font='700 8px Oswald,sans-serif';X.fillText(s.label,x,y-8);
  X.font='700 9px Oswald,sans-serif';
  const near=P&&Math.hypot(P.x-(s.tx*T+16),P.y-(s.ty*T+16))<=56;
  if(near){drawEButton(x,y-36);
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
const TREE_SHADOW_R={seco1:28,seco2:26,seco3:29,seco4:26,ceiba:36,roble:31,sauce:31,sauce1:31,sauce2:33,sauce3:32,sauce4:32,mezquite:30,jacaranda:30,palmera:30,datilera:30,platano:29,caoba:26,manglar:26,abedul:24,bambu:23,cipres:21,pino:21,alamo:20,saguaro:16};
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

/* Grietas de cajas de madera segun el dano acumulado: el
   sprite va horneado en el chunk, asi que las grietas se pintan
   encima cada cuadro solo en las cajas tocadas que se ven. Etapas:
   1 rayita, 2 grieta, 3 grietas cruzadas, 4 casi rota. Al golpear
   tiembla un instante. */
function drawCrateDamage(cx,cy){
 if(typeof tileHp==='undefined')return;
 for(const k in tileHp){
  const p=k.split(','),tx=+p[0],ty=+p[1];
  if(!M[ty]||M[ty][tx]!==4)continue;
  const sx=tx*T-cx,sy=ty*T-cy;
  if(sx<-T||sy<-T||sx>VW+T||sy>VH+T)continue;
  const frac=tileHp[k]/34;
  const stage=frac>.75?1:frac>.5?2:frac>.25?3:4;
  const hitT=(typeof crateHitT!=='undefined'&&crateHitT[k])||0;
  const sh=hitT&&performance.now()-hitT<140?Math.round(Math.sin(performance.now()*.09)*1.5):0;
  const x=sx+sh,y=sy;
  X.save();X.strokeStyle='rgba(38,22,10,.85)';X.lineWidth=1.6;X.lineCap='round';
  const L=(x1,y1,x2,y2)=>{X.beginPath();X.moveTo(x+x1,y+y1);X.lineTo(x+x2,y+y2);X.stroke()};
  L(8,6,14,13);L(14,13,11,19);
  if(stage>=2){L(24,5,19,13);L(19,13,23,20)}
  if(stage>=3){L(5,22,13,17);L(13,17,20,23);L(27,24,21,18)}
  if(stage>=4){L(16,3,16,12);L(16,12,10,26);L(16,12,24,27);L(4,12,12,15);L(28,10,21,15)}
  X.restore();
 }
}

function render(){_eQueue=[];
 shake*=.85;const ox=(Math.random()-.5)*shake,oy=(Math.random()-.5)*shake;
 /* Cámara suave (2026-12-09): antes camX/camY eran la posición
    exacta del personaje redondeada a píxel entero cada cuadro; a
    130+ FPS el personaje avanza <1 px por cuadro y el redondeo
    hacía saltar el mundo de píxel en píxel (lageo al chocar con
    un muro, vídeo que grabé). Ahora la cámara persigue el objetivo
    con convergencia exponencial independiente de FPS y, si el
    personaje está bloqueado contra un muro, el objetivo no se
    mueve y la cámara se queda QUIETA. Saltos grandes (teleport,
    carga, entrar/salir de cueva) se pegan al instante. La sacudida
    (shake) sigue aplicándose aparte, sin tocar la simulación. */
 {const _ip=(typeof interiorPequeno==='function'&&interiorPequeno());
  /* En un interior chico sigo a mi personaje con el zoom que
     traia de afuera y dejo aire negro alrededor del mapa: asi
     la interfaz cae sobre ese margen y no sobre lo esencial. */
  const _pad=_ip?6*T:0;
  const _clampInterior=(v,mapa,vista)=>mapa+_pad*2<=vista?(mapa-vista)/2:Math.max(-_pad,Math.min(mapa+_pad-vista,v));
  const _tx2=_ip?_clampInterior(P.x-VW/2,MW*T,VW):Math.max(0,Math.min(MW*T-VW,P.x-VW/2));
  const _ty2=_ip?_clampInterior(P.y-12-VH/2,MH*T,VH):Math.max(0,Math.min(MH*T-VH,P.y-12-VH/2));
  const _dx=_tx2-camX,_dy=_ty2-camY;
  if(Math.abs(_dx)>VW*.6||Math.abs(_dy)>VH*.6){camX=_tx2;camY=_ty2}
  else{const _now=performance.now();const _dt=Math.min(.05,Math.max(0,(_now-(_camT||_now))/1000));_camT=_now;
   const _k=1-Math.exp(-14*_dt);
   camX+=_dx*_k;camY+=_dy*_k;
   if(Math.abs(_tx2-camX)<.05)camX=_tx2;
   if(Math.abs(_ty2-camY)<.05)camY=_ty2}}
 const cx=Math.round(camX+ox),cy=Math.round(camY+oy);
 X.fillStyle='#000';X.fillRect(0,0,VW,VH); /* vacio negro fuera del mapa, sin fantasmas del cuadro anterior */const _pon=(typeof _perf!=='undefined'&&_perf.on);let _t0=0;if(_pon)_t0=performance.now();drawMapChunks(cx,cy);if(_pon)_perf.sec.chunks=performance.now()-_t0;drawDecals(cx,cy);if(typeof drawPuddles==='function')drawPuddles(cx,cy);if(typeof drawRadPools==='function')drawRadPools(cx,cy);if(typeof drawLeaves==='function')drawLeaves(cx,cy,true); /* hojas en el suelo: capa suelo, DEBAJO de personaje/zombis (2026-12-12) */if(typeof drawCaveDrips==='function')drawCaveDrips(cx,cy,true); /* goteo cueva: sombra y ondita en capa suelo */if(typeof drawDynamiteGround==='function')drawDynamiteGround(); /* dinamita: capa suelo, antes que personaje/zombis (2026-12-10) */if(typeof drawWallFire==='function')drawWallFire(cx,cy);const lx=P.x-cx,ly=P.y-12-cy;
 /* Espuma y olas de playa (muestra 2026-12-14): capa suelo, antes que personaje/zombis. */
 if(_pon)_t0=performance.now();
 drawSeaFoam(cx,cy);
 if(_pon)_perf.sec.foam=performance.now()-_t0;
 drawWaterShimmer(cx,cy);drawLakePlants(cx,cy);drawCaveRiverAnim(cx,cy);
 for(const L of Limbs)drawLimb(L,cx,cy); /* mutilados SIEMPRE en capa de abajo: sobre el suelo, bajo nodos, objetos Y-sort, personaje y zombis  */for(const cp of (typeof corpses!=='undefined'?corpses:[]))drawZombieCorpse(cp,cx,cy);
 drawGatherNodes(cx,cy);drawCrateDamage(cx,cy);
if(typeof drawMeteorCraters==='function')drawMeteorCraters(cx,cy); /* cráter: capa suelo; la roca va en drawables por profundidad */drawBeds(cx,cy);if(typeof drawCampfires==='function')drawCampfires(cx,cy);if(typeof trapoMode!=='undefined'&&trapoMode&&st==='play'){R(mx-9,my-6,18,12,'#e8e4da');R(mx-9,my-6,18,3,'#f7f4ec');R(mx-9,my+3,18,3,'#c9c4b8')}if(typeof sleepSeq!=='undefined'&&sleepSeq&&sleepSeq.phase!=='walk')PersonajePortero.durmiendo(cx,cy);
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
 const drawRuinProp=(tx,ty)=>{const _t=M[ty][tx],_fence=_t===121||_t===123||_t===124,_tall=_fence?42:(_t===26||_t===27?14:(typeof inBunker!=='undefined'&&inBunker&&_t===116?16:0));X.save();X.translate(-cx,-cy);X.beginPath();X.rect(tx*T,ty*T-_tall,T,T+_tall);X.clip();const _mc=mc;mc=X;if(_fence&&typeof paintFenceTile==='function')paintFenceTile(tx,ty);else if(typeof inBunker!=='undefined'&&inBunker)paintBunkerTile(tx,ty);else paintObject(tx,ty);mc=_mc;X.restore()};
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
  /* Hierbitas en la raiz (solo pruebas): hierbitas muy pequeñitas ENCIMA de la base del
     tronco/raices cafes, metiendose entre las raices, para romper el
     corte limpio sprite-suelo. Solo especies de tronco claramente cafe
     (roble, pino, sauce, ceiba, caoba, cipres, alamo, mezquite,
     jacaranda) y solo sobre suelo verde (pradera BM0, jungla BM3,
     bosque BM4, incluida ribera); fuera palmera, datilera, platano,
     manglar, saguaro, bambu, abedul (tronco blanco) y secos, y nada de
     hierba verde sobre arena/desierto/pantano/ruinas/radiactiva.
     Variacion por arbol con su hash (cantidad, posicion, alto), tono
     segun bioma. Se dibuja tras el sprite en el orden Y del arbol: el
     personaje delante las tapa, detras queda tras el tronco. Al talar,
     la rama de caida retorna antes: desaparecen con el arbol, no
     quedan flotando sobre el tocon. Coste: 4-7 matitas de 2-3 briznas
     por arbol visible, sin asignaciones. */
  {const _bm=BM[tr.ty*MW+tr.tx];
   if((_bm===0||_bm===3||_bm===4)&&(['roble','pino','ceiba','caoba','cipres','alamo','mezquite','jacaranda'].includes(tr.sp)||tr.sp.startsWith('sauce'))){
    const _cols=_bm===3?['#2f7a2a','#3f8c34']:_bm===4?['#3a6a2e','#47823a']:['#5a8c3a','#6a9c48'];
    const _bx=Math.round(tr.x-cx)+sh,_by=Math.round(tr.y-cy);
    const _n=5+((hs(tr.tx,tr.ty,7300)*4)|0);
    for(let _ci=0;_ci<2;_ci++){X.fillStyle=_cols[_ci];
     for(let k=_ci;k<_n;k+=2){
      const _ox=Math.round((hs(tr.tx,tr.ty,7310+k)-.5)*30);
      const _oy=Math.round(hs(tr.tx,tr.ty,7320+k)*3)-1;
      const _bl=2+((hs(tr.tx,tr.ty,7330+k)*2)|0);
      for(let b=0;b<_bl;b++){
       const _h=4+((hs(tr.tx,tr.ty,7340+k*3+b)*4)|0);
       const _lean=hs(tr.tx,tr.ty,7350+k*3+b)>.6?1:0;
       X.fillRect(_bx+_ox+b*2-2+_lean,_by+_oy-_h,1,_h);
      }}}}}
  if(M[tr.ty][tr.tx]!==33&&treeActionable(tr.tx,tr.ty)){const sx=Math.round(tr.x-cx),sy=Math.round(tr.y-cy);if(typeof mx!=='undefined'&&mx>sx-55&&mx<sx+55&&my>sy-150&&my<sy+4)hoverRing(sx,sy-2,27,8)}
  if(fruitReady(tr.tx,tr.ty)){const _fr=fruitOf(tr.tx,tr.ty),fc=FRUIT_COLOR[_fr];X.fillStyle=fc;const bx=Math.round(tr.x-cx)+sh,by=Math.round(tr.y-49-cy); /* 82*86/144: la fruta sigue la copa al 60% */
   /* En la palmera pongo el mismo icono de coco del inventario al
      60 % de los 14 px anteriores (caja de 8,4 px). Los tres cocos
      quedan sobre las hojas verdes de la copa: el de la derecha va
      mas arriba y hacia la hoja, no sobre el tronco. Si el icono
      todavia no cargo, dejo los cuadritos de respaldo. */
   if(_fr==='coco'&&typeof drawCocinaArt==='function'&&drawCocinaArt(X,'coco',bx-10,by+7.2,8.4,8.4)){drawCocinaArt(X,'coco',bx+15,by+3.2,8.4,8.4);drawCocinaArt(X,'coco',bx,by+0.2,8.4,8.4)}
   else{/* Todas mis frutas de arbol usan su icono normal del
      inventario (ITEM_ART), en caja de 8,4 px: el mismo criterio
      del coco, 40 % menos que los 14 px de referencia. No muevo
      ni un punto: cada icono va centrado donde iba su cuadrito
      de 6x6, y la jacaranda conserva sus 2 frutas. Si el icono
      todavia no cargo, dejo los cuadritos de respaldo. */
    const _pts=tr.sp==='jacaranda'?[[1,-3],[16,11]]:[[-10,3],[11,9],[0,-4]];
    const _im=(typeof ITEM_ART!=='undefined')?ITEM_ART[_fr]:null;
    if(_im&&_im.complete&&_im.naturalWidth){const _s=Math.min(8.4/_im.naturalWidth,8.4/_im.naturalHeight),_w=_im.naturalWidth*_s,_h=_im.naturalHeight*_s;
     X.save();X.imageSmoothingEnabled=true;
     for(const _p of _pts)X.drawImage(_im,bx+_p[0]-_w/2,by+_p[1]-_h/2,_w,_h);
     X.restore()}
    else if(tr.sp==='jacaranda'){X.fillRect(bx-2,by-6,6,6);X.fillRect(bx+13,by+8,6,6);X.fillStyle='#ffffff';X.fillRect(bx-1,by-5,2,2)}
    else{X.fillRect(bx-13,by,6,6);X.fillRect(bx+8,by+6,6,6);X.fillRect(bx-3,by-7,6,6);X.fillStyle='#ffffff';X.fillRect(bx-12,by+1,2,2);X.fillRect(bx-2,by-6,2,2)}}}
  if(typeof drawTreeExtras==='function')drawTreeExtras(tr,cx,cy,sh);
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
 /* Orden de profundidad con huecos reutilizados: cada hueco se
    limpia entero al asignarlo. Si el botin heredaba el barril o el
    almacen del hueco anterior, el bucle dibujaba ese colocado y
    saltaba el botin: E visible y recogible, sprite invisible. */
 const drawables=_drawables;drawables.length=0;for(const e of E){let sy=e.y+22;const ftx=Math.floor(e.x/T),fty=Math.floor((e.y+14)/T);if(M[fty]&&(M[fty][ftx]===90||M[fty][ftx]===92)){if(e.y<fty*T+12)sy=Math.min(sy,fty*T+10);else sy=Math.max(sy,(fty+1)*T+1)}let d=_drawPool[drawables.length];if(!d){d={sy:0,e:null,ob:null};_drawPool[drawables.length]=d}d.sy=sy;d.e=e;d.ob=null;d.wb=null;d.furn=0;d.prop=null;d.storage=null;d.barril=null;d.armario=null;drawables.push(d)}for(const pk of Pk){let d=_drawPool[drawables.length];if(!d){d={sy:0,e:null,ob:null};_drawPool[drawables.length]=d}if(!d.ob)d.ob={y:0,pk:null,lp:null};d.sy=pk.y+6;d.e=null;d.wb=null;d.prop=null;d.storage=null;d.barril=null;d.armario=null;d.ob.y=pk.y;d.ob.pk=pk;d.ob.lp=null;d.furn=0;drawables.push(d)}for(const lp of (inCave?[]:logPiles)){let d=_drawPool[drawables.length];if(!d){d={sy:0,e:null,ob:null};_drawPool[drawables.length]=d}if(!d.ob)d.ob={y:0,pk:null,lp:null};d.sy=lp.y+6;d.e=null;d.wb=null;d.furn=0;d.prop=null;d.storage=null;d.barril=null;d.armario=null;d.ob.y=lp.y;d.ob.pk=null;d.ob.lp=lp;drawables.push(d)}if(typeof placedWorkbenches!=='undefined'&&!inCave)for(const wb of placedWorkbenches){let d=_drawPool[drawables.length];if(!d){d={sy:0,e:null,ob:null,wb:null};_drawPool[drawables.length]=d}d.sy=(wb.ty+(wb.rot?2:1))*T;d.e=null;d.ob=null;d.wb=wb;d.furn=0;d.prop=null;d.storage=null;d.barril=null;d.armario=null;drawables.push(d)}if(typeof placedFurnaces!=='undefined'&&!inCave)for(const fu of placedFurnaces){let d=_drawPool[drawables.length];if(!d){d={sy:0,e:null,ob:null,wb:null};_drawPool[drawables.length]=d}d.sy=(fu.ty+1)*T;d.e=null;d.ob=null;d.wb=fu;d.furn=1;d.prop=null;d.storage=null;d.barril=null;d.armario=null;drawables.push(d)}if(typeof placedKitchens!=='undefined'&&!inCave)for(const kc of placedKitchens){let d=_drawPool[drawables.length];if(!d){d={sy:0,e:null,ob:null,wb:null};_drawPool[drawables.length]=d}d.sy=(kc.ty+1)*T;d.e=null;d.ob=null;d.wb=kc;d.furn=2;d.prop=null;d.storage=null;d.barril=null;d.armario=null;drawables.push(d)}if(typeof placedStorage!=='undefined'&&!inCave)for(const stg of placedStorage){let d=_drawPool[drawables.length];if(!d){d={sy:0,e:null,ob:null};_drawPool[drawables.length]=d}d.sy=(stg.ty+1)*T;d.e=null;d.ob=null;d.wb=null;d.furn=0;d.prop=null;d.storage=stg;d.barril=null;d.armario=null;drawables.push(d)}if(typeof placedBarriles!=='undefined'&&!inCave)for(const br of placedBarriles){let d=_drawPool[drawables.length];if(!d){d={sy:0,e:null,ob:null};_drawPool[drawables.length]=d}d.sy=(br.ty+2)*T;d.e=null;d.ob=null;d.wb=null;d.furn=0;d.prop=null;d.storage=null;d.barril=br;d.armario=null;drawables.push(d)}if(typeof placedArmarios!=='undefined'&&!inCave)for(const ar of placedArmarios){let d=_drawPool[drawables.length];if(!d){d={sy:0,e:null,ob:null};_drawPool[drawables.length]=d}d.sy=(ar.ty+2)*T;d.e=null;d.ob=null;d.wb=null;d.furn=0;d.prop=null;d.storage=null;d.barril=null;d.armario=ar;drawables.push(d)}for(const rp of ruinProps){let d=_drawPool[drawables.length];if(!d){d={sy:0,e:null,ob:null};_drawPool[drawables.length]=d}d.sy=(rp.ty+1)*T;d.e=null;d.ob=null;d.wb=null;d.furn=0;d.prop=rp;d.storage=null;d.barril=null;d.armario=null;drawables.push(d)}if(!inCave&&typeof bunker!=='undefined'&&bunker&&(bunker.x+bunker.w)*T-cx>-60&&bunker.x*T-cx<VW+60&&(bunker.y+bunker.h)*T-cy>-60&&bunker.y*T-cy<VH+60)drawables.push({sy:(bunker.y+bunker.h)*T,bk:1});
 /* Roca del meteorito en orden de profundidad (tapaba la cabeza del jugador estando al sur). CAUSA RAÍZ:
    se dibujaba en dos pasadas comparando solo con P.y y con el umbral
    m.y+d*T*.55, el DOBLE de la base real de la roca (baseY=m.y+r*.55
    con r=d*T/2): en toda la banda sur de ~r*.55 px la roca se pintaba
    DESPUÉS del jugador y le cortaba la cabeza en su base recta; y los
    zombis ni entraban en la comparación. Ahora la roca es un drawable
    más, ordenado por su base sur contra los pies de cada entidad
    (sy=e.y+22): al sur de la roca el personaje se ve COMPLETO delante,
    al norte queda detrás, y lo mismo vale para cada zombi. */
 if(!inCave&&typeof riverSourceRocks!=='undefined')for(const _sr of riverSourceRocks){if(_sr.x>cx-70&&_sr.x<cx+VW+70&&_sr.y>cy-70&&_sr.y<cy+VH+70)drawables.push({sy:_sr.y,srcRock:_sr})}if(!inCave&&typeof placedFlags!=='undefined')for(const _fl of placedFlags)drawables.push({sy:(_fl.ty+1)*T,flag:_fl});if(!inCave&&typeof placedMeteors!=='undefined')for(const _mt of placedMeteors){const _r=_mt.d*T/2;if(_mt.x+_r*1.4>cx&&_mt.x-_r*1.4<cx+VW&&_mt.y+_r*1.2>cy&&_mt.y-_r*1.6<cy+VH)drawables.push({sy:_mt.y+_r*.55,meteor:_mt})}/* Mis aranas entran en el orden de profundidad por su base, igual
   que el personaje: detras de un arbol la copa las tapa y delante
   se ven completas. Antes se dibujaban al final en la capa de
   ambiente y parecia que caminaban encima de las copas. */
 if(typeof Aranas!=='undefined')for(const a of Aranas)drawables.push({sy:a.y+10,arana:a});
 /* Igual con serpientes, ratas, escorpiones y cangrejos: en la capa
    de ambiente se pintaban encima de copas y muros aunque estuvieran
    detras. Ahora cada animal entra por su base en el orden de
    profundidad, como el personaje y los zombis. */
 if(typeof Serpientes!=='undefined')for(const a of Serpientes){drawables.push({sy:a.y+8,animalDraw:'drawSerpientes',animalObj:a});if(a.estado==='aprieta'&&typeof P!=='undefined'&&P)drawables.push({sy:P.y+26,boaFrente:a})} /* enroscandome: la mitad de adelante va encima de mis piernas */
 if(typeof Ratas!=='undefined')for(const a of Ratas)drawables.push({sy:a.y+5,animalDraw:'drawRatas',animalObj:a});
 if(typeof Escorpiones!=='undefined')for(const a of Escorpiones)drawables.push({sy:a.y+5,animalDraw:'drawEscorpiones',animalObj:a});
 if(typeof Palomas!=='undefined')for(const a of Palomas)if(a.estado!=='ausente')drawables.push({sy:a.y+6+(a.z||0)*2.2,animalDraw:'drawPalomas',animalObj:a}); /* volando va por encima de copas y muros */
 if(typeof crabs!=='undefined')for(const c of crabs)if(c.hp===undefined||c.hp>0||(c._loot&&Pk.includes(c._loot)))drawables.push({sy:c.y+6,animalDraw:'drawLiveCrabs',animalObj:c}); /* muerto boca arriba sigue en el orden de profundidad hasta recoger el botin */
 /* Ramas grandes del sauce en capa frontal: si el personaje esta bajo
    la copa (lados o arriba), las franjas laterales y la de arriba se
    redibujan encima de el en su orden de profundidad (base+24), asi
    las hojas lo esconden sin tapar el tronco ni a quien va bien al sur. */
 if(typeof P!=='undefined'&&P&&!P.dead)for(const tr of trees){
  if(!tr.sp.startsWith('sauce'))continue;
  const stF=treeState[tr.tx+','+tr.ty];if(stF&&stF.falling)continue;
  if(Math.abs(P.x-tr.x)<54&&P.y>tr.y-82&&P.y<tr.y+24)drawables.push({sy:tr.y+24,sauceFront:tr})}
 if(typeof armasDrawables==='function')armasDrawables(drawables,cx,cy);
 drawables.sort((a,b)=>a.sy-b.sy);for(const d of drawables){while(wi<walls.length&&walls[wi].y<=d.sy){drawWallFront(walls[wi].tx,walls[wi].ty);wi++}if(d.prop||d.bk){while(ti<tufts.length&&tufts[ti].y<=d.sy){drawTuft(tufts[ti],cx,cy);ti++}} /* hierba detrás de la reja/edificio no la tapa; la de delante se dibuja después y tapa la base */if(d.flag){while(ti<tufts.length&&tufts[ti].y<=d.sy){drawTuft(tufts[ti],cx,cy);ti++}const _fx=Math.round(d.flag.tx*T+16-cx),_fy=Math.round(d.flag.ty*T+26-cy);if(nearPlayer(d.flag.tx*T+16,d.flag.ty*T+16)||hoverAt(_fx,_fy-14,30))hoverRing(_fx,_fy+2,17,7);drawFlagAt(_fx,_fy,d.flag.color||0,1);continue}if(d.meteor){while(ti<tufts.length&&tufts[ti].y<=d.sy){drawTuft(tufts[ti],cx,cy);ti++}while(tri<trees.length&&trees[tri].y<=d.sy){drawTree(trees[tri]);tri++}drawMeteorRock(d.meteor,cx,cy);continue}if(d.srcRock){while(ti<tufts.length&&tufts[ti].y<=d.sy){drawTuft(tufts[ti],cx,cy);ti++}while(tri<trees.length&&trees[tri].y<=d.sy){drawTree(trees[tri]);tri++}X.save();X.translate(-cx,-cy);paintRiverSourceRock(X,d.srcRock);X.restore();continue}if(d.armasProp){drawArmasProp(d,cx,cy);continue}if(d.bk){drawBunkerExterior(cx,cy);continue}if(d.prop){drawRuinProp(d.prop.tx,d.prop.ty);continue}if(d.storage){while(ti<tufts.length&&tufts[ti].y<=d.sy){drawTuft(tufts[ti],cx,cy);ti++}drawStorageAt(d.storage.tx,d.storage.ty,cx,cy,1,d.storage);continue}if(d.barril){while(ti<tufts.length&&tufts[ti].y<=d.sy){drawTuft(tufts[ti],cx,cy);ti++}drawBarrilAt(d.barril.tx,d.barril.ty,cx,cy,1,d.barril);continue}if(d.armario&&placedArmarios.includes(d.armario)){while(ti<tufts.length&&tufts[ti].y<=d.sy){drawTuft(tufts[ti],cx,cy);ti++}drawArmarioAt(d.armario.tx,d.armario.ty,cx,cy,1,d.armario);continue}if(d.wb){while(ti<tufts.length&&tufts[ti].y<=d.sy){drawTuft(tufts[ti],cx,cy);ti++} /* hierbitas de detras van antes del colocable grande: si no, las restantes se dibujaban al final encima de cocina/mesa/horno; las de delante (y mayor) siguen tapando la base y el personaje detras queda tapado por el objeto */if(d.furn===2)drawKitchenAt(d.wb.tx,d.wb.ty,cx,cy,1);else if(d.furn)drawFurnaceAt(d.wb.tx,d.wb.ty,cx,cy,1,d.wb);else drawWorkbenchAt(d.wb.tx,d.wb.ty,cx,cy,1,d.wb.rot||0,d.wb.kind);continue}if(d.sauceFront){const tr=d.sauceFront,stF=treeState[tr.tx+','+tr.ty],shF=stF&&stF.shake>0?Math.round(Math.sin(performance.now()/28)*stF.shake*6):0,sprF=treeSprite(tr.sp),fx=Math.round(tr.x-cx)+shF,fy=Math.round(tr.y-cy);
   X.save();X.beginPath();
   X.rect(fx-50,fy-88,37,90);X.rect(fx+13,fy-88,37,90);X.rect(fx-50,fy-88,100,30);X.clip();
   X.drawImage(sprF,fx-80,fy-160);X.restore();continue}
  if(d.boaFrente){if(typeof drawBoaFrente==='function')drawBoaFrente(cx,cy,dayLight(),d.boaFrente);continue}if(d.animalDraw){while(ti<tufts.length&&tufts[ti].y<=d.sy){drawTuft(tufts[ti],cx,cy);ti++}while(tri<trees.length&&trees[tri].y<=d.sy){drawTree(trees[tri]);tri++}window[d.animalDraw](cx,cy,dayLight(),d.animalObj);continue}if(d.arana){while(ti<tufts.length&&tufts[ti].y<=d.sy){drawTuft(tufts[ti],cx,cy);ti++}while(tri<trees.length&&trees[tri].y<=d.sy){drawTree(trees[tri]);tri++}if(typeof drawAranas==='function')drawAranas(cx,cy,dayLight(),d.arana);continue}if(d.ob){while(ti<tufts.length&&tufts[ti].y<=d.sy){drawTuft(tufts[ti],cx,cy);ti++}drawObj(d.ob);continue} /* mi botin tambien avanza las hierbitas: sin esto todas se dibujaban al final encima del botin */const e=d.e;while(ti<tufts.length&&tufts[ti].y<=e.y){drawTuft(tufts[ti],cx,cy);ti++}
  while(tri<trees.length&&trees[tri].y<=e.y){drawTree(trees[tri]);tri++}
  const sx=Math.round(e.x-cx),sy=Math.round(e.y-cy);
  if(e===P){if(P.dead&&P.caidoMuerto){PersonajePortero.caido(sx,sy,true)}else if(P.dead){PersonajePortero.muerto(sx,sy)}else if(P.caidoT>0){PersonajePortero.caido(sx,sy,false)}else if(typeof sleepSeq!=='undefined'&&sleepSeq&&sleepSeq.phase!=='walk'){}else{const _isW=id=>typeof isWeaponId==='function'&&isWeaponId(id);const _gHand=(hotbar[activeHand]&&_isW(hotbar[activeHand].id))?activeHand:hotbar.findIndex(s=>s&&_isW(s.id));const _gWi=_gHand>=0&&typeof hbWi==='function'?hbWi(hotbar[_gHand].id):P.wi;person(P,sx,sy,{...myChar,dir8:P.dir8,lean:P.faceLean+(P._starveFx>0?Math.sin((1-P._starveFx)*Math.PI)*2.2:0),squash:P.faceSq*(P._starveFx>0?1-Math.sin((1-P._starveFx)*Math.PI)*.14:1),gun:_gHand>=0?1:0,a:(typeof wallRepairProc!=='undefined'&&wallRepairProc)?Math.atan2(wallRepairProc.ty*T+16-P.y,wallRepairProc.tx*T+16-P.x):aim,repair:(typeof wallRepairProc!=='undefined'&&wallRepairProc)?{hand:wallRepairProc.hand,ph:((performance.now()-wallRepairProc.t0)/450)%1,dx:(wallRepairProc.tx*T+16-P.x)/(Math.hypot(wallRepairProc.tx*T+16-P.x,wallRepairProc.ty*T+16-P.y)||1),dy:(wallRepairProc.ty*T+16-P.y)/(Math.hypot(wallRepairProc.tx*T+16-P.x,wallRepairProc.ty*T+16-P.y)||1)}:null,lampHand:(hotbar[0]&&hotbar[0].id==='lamp')?0:(hotbar[1]&&hotbar[1].id==='lamp')?1:-1,torchHand:(hotbar[0]&&hotbar[0].id==='antorcha')?0:(hotbar[1]&&hotbar[1].id==='antorcha')?1:-1,tool0:hotbar[0]?hotbar[0].id:null,tool1:hotbar[1]?hotbar[1].id:null,gunHand:_gHand,armor:(P.arm||(typeof eqPechera!=='undefined'&&eqPechera))?1:0,hit:P.hu>0,pl:1,run:P.runF||0,rec:P.rec||0,rlp:P.rl>0?1-P.rl/(P.rlTot||1):-1,wi:_gWi,mvx:P.mvx||0,mvy:P.mvy||0,hurt:P.hurtT>0?P.hurtT/.35:0,hurtX:P.hurtX||0,idle:(!P.mvx&&!P.mvy&&!P.mining)?1:0,t:performance.now()/1000,use:P.useT>0?1-P.useT/(P.useKind==='repair'?6:P.useKind==='chest'?.6:P.useKind==='med'?.5:P.useKind==='swap'?.35:P.useKind==='hammer'?.44:.3):-1,useKind:P.useKind||'',mining:P.mining?P.mining.ph:undefined,mineId:(hotbar[activeHand]&&PICK_TIER[hotbar[activeHand].id])?hotbar[activeHand].id:((hotbar[0]&&PICK_TIER[hotbar[0].id])?hotbar[0].id:(hotbar[1]&&PICK_TIER[hotbar[1].id])?hotbar[1].id:null),mineDx:(typeof mining!=='undefined'&&mining)?(mining.mine.x-camX-sx)/0.75:undefined,mineDy:(typeof mining!=='undefined'&&mining)?(mining.mine.y-camY-sy)/0.75:undefined,axeT:(typeof P._axeT0==='number')?(performance.now()-P._axeT0)/1000:-1,axeId:P._axeId||null,knifeT:(typeof P._knifeT0==='number')?(performance.now()-P._knifeT0)/1000:-1,knifeId:P._knifeId||null,knifeHand:(P._knifeHand===0?0:1),knifeAim:(typeof P._knifeAim==='number'?P._knifeAim:aim),swingT:(typeof P._swingT0==='number')?(performance.now()-P._swingT0)/1000:-1,swingId:P._swingId||null,swingAim:(typeof P._swingAim==='number'?P._swingAim:aim),swingHand:(P._swingHand===0?0:1),hammerT:(typeof P._hammerT==='number')?P._hammerT:-1,hammerId:P._hammerId||null,hammerHand:(P._hammerHand===0?0:1),hammerAim:(typeof P._hammerAim==='number'?P._hammerAim:aim),punchT:(typeof P._punchT0==='number')?(performance.now()-P._punchT0)/1000:-1,punchHand:(P._punchHand===0?0:P._punchHand===2?2:1),punchAim:(typeof P._punchAim==='number'?P._punchAim:aim),activeHand:activeHand})}} 
  else if(e.t===1)runner(e,sx,sy);else if(e.t===2)bloater(e,sx,sy);else if(e.t===3)tank(e,sx,sy);else if(e.t===5)boss(e,sx,sy);else if(e.t===4)spitter(e,sx,sy);else if(e.t===6)explosive(e,sx,sy);else if(e.cabanaDormido){drawZombieCorpse({x:e.x,y:e.y,t:0,variante:8,rot:0.35,dm:{arm:0,leg:0,head:0}},camX,camY)}else{drawZombieNormalVariante(X,sx,sy,1,e,e.variante||(e.variante=1+Math.floor(Math.random()*6)));if(e.militar)drawMilitarOverlay(e,sx,sy)}if(e.burnT>0){/* Llama por fases (2026-12-11): solo el zombi; el jugador
   ardiendo sigue con la llama de siempre (x1, sin fases). */
   const _bs=e===P?1:(e.t===3||e.t===5?1.35:1),_ph=e===P?1:(e.burnPhase===1?.55:e.burnPhase===3?1.22:1);e._flameSeed===undefined&&(e._flameSeed=e.x);
   if(e===P&&llamaJugadorModo==='llamitas'){
    /* Mis 4 llamitas Pixelbolt muy pequenitas, pegadas a mi
       cabello, hombro, cadera y pierna, a velocidad normal
       (190 ms por cuadro, igual que la llama unica). Sigo mi
       inclinacion y mi estrechez al girar, y mi balanceo al
       caminar, para que ninguna quede flotando fuera de mi
       cuerpo en ninguna direccion. */
    const _sq=P.faceSq||1,_lean=P.faceLean||0;
    const _bob=-Math.abs(Math.sin(P.ph||0))*(P.runF?1:0.7);
    const _lx=ox=>Math.round(sx+_lean*1.1+ox*_sq);
    drawBurnFlames(_lx(-2),Math.round(sy-22+_bob),.28,e._flameSeed+11);
    drawBurnFlames(_lx(4.5),Math.round(sy-11+_bob),.26,e._flameSeed+23);
    drawBurnFlames(_lx(-4.5),Math.round(sy-4+_bob*.5),.24,e._flameSeed+41);
    drawBurnFlames(_lx(3.5),Math.round(sy+2),.22,e._flameSeed+53);
   }else drawBurnFlames(sx,sy,_bs*_ph,e._flameSeed) /* semilla fija por cuerpo: si uso mi x al caminar, el cuadro salta decenas de veces por segundo y se lee x5 */}}
 while(ti<tufts.length){drawTuft(tufts[ti],cx,cy);ti++}
 while(tri<trees.length){drawTree(trees[tri]);tri++}while(wi<walls.length){drawWallFront(walls[wi].tx,walls[wi].ty);wi++}
 if(typeof drawAbejas==='function')drawAbejas(cx,cy,dayLight());
 {const _eq=_eQueue;_eQueue=null;if(_eq)for(const _e of _eq)drawEButton(_e[0],_e[1])} /* mis E encima de la hierbita */
 if(typeof drawRioBotella==='function')drawRioBotella(cx,cy); /* mi botella sobre el rio, con mi E/A encima */
 function drawObj(ob){if(ob.lp){const lp=ob.lp,lx=Math.round(lp.x-cx),ly=Math.round(lp.y-cy);if(lx<-40||ly<-40||lx>VW+40||ly>VH+40)return;if(hoverAt(lx,ly,26))hoverRing(lx,ly+3,22,8);if(drawSpr55Fit(X,'troncos',lx,ly+7,38,26)){if(lp.sticks>0)drawSpr55Fit(X,'palo',lx+2,ly+13,26,16);return}const wc=TREE_WOOD[lp.sp]||'#6b4423';X.fillStyle='rgba(0,0,0,.25)';X.beginPath();X.ellipse(lx,ly+4,20,4,0,0,6.3);X.fill();for(let i=0;i<lp.n;i++){const ox=(i%3-1)*13,oy=(i<3?0:-6);X.fillStyle=wc;X.fillRect(lx+ox-7,ly+oy-3,14,6);X.fillStyle='#e8d8b0';X.fillRect(lx+ox-9,ly+oy-4,4,8);X.fillStyle=wc;X.fillRect(lx+ox-8,ly+oy-1,2,2)}if(lp.sticks>0){/* un solo palo delgado visible entre los troncos (da 3-4) */X.save();X.translate(lx+2,ly+8);X.rotate(-.18);X.fillStyle='#4e3418';X.fillRect(-14,-2,28,4);X.fillStyle='#7a5a34';X.fillRect(-14,-2,28,2);X.fillStyle='#d8b878';X.fillRect(12,-2,3,4);X.restore()}return}const pk=ob.pk;const px=Math.round(pk.x-cx),py=Math.round(pk.y-cy);
  /* Icono E sobre el botin mas cercano: se recoge solo con E. */
  if(typeof P!=='undefined'&&P&&!P.dead&&Math.hypot(P.x-pk.x,P.y-pk.y)<48&&Pk.every(o=>o===pk||Math.hypot(P.x-o.x,P.y-o.y)>=Math.hypot(P.x-pk.x,P.y-pk.y))){
   drawEButton(px,py-20)}
  if(pk.excBloque){/* bloquecito de veta caido en el tunel: dos o tres
     pedacitos del mineral con su sombra, se recoge con E o A */
   const _bc={menaOro:'#ffd166',cristalCuarzo:'#9ad8e8',obsidiana:'#9a8ae8',diamante:'#bfeaff'}[pk.id]||'#c8c8d0';
   X.fillStyle='rgba(0,0,0,.30)';X.beginPath();X.ellipse(px,py+6,11,3.5,0,0,6.3);X.fill();
   R(px-7,py-3,8,7,_bc);R(px-7,py-3,8,2,'#ffffff');R(px-1,py-1,2,5,'rgba(0,0,0,.28)');
   R(px+2,py+1,6,5,_bc);R(px+2,py+1,6,2,'#ffffff');
   R(px-3,py+3,5,4,_bc);
   if(hoverAt(px,py,22))hoverRing(px,py+3,15,6);return}
  if(pk.kind==='res'&&typeof COCINA_ITEMS!=='undefined'&&COCINA_ITEMS[pk.id]){/* carne de ave, fruto de cactus y miel silvestre mas pequenos en el suelo, proporcionados con el personaje: la miel la bajo de 24x22 a 18x17 (un 25 % menos de ancho) solo ya caida, sin tocar su recogida ni su icono */const _hongo=['hongo','hongoTronco','hongoAzul','hongoCoral','hongoVelo'].includes(pk.id);const _dw=pk.id==='ave'?17:pk.id==='frutoCactus'?15:pk.id==='miel'?18:_hongo?18:pk.id==='cangrejo'?16.8:24,_dh=pk.id==='ave'?15:pk.id==='frutoCactus'?14:pk.id==='miel'?17:_hongo?17:pk.id==='cangrejo'?15.4:22; /* hongos caidos 25 % mas pequenos; mi cangrejo caido 30 % mas pequeno, de 24x22 a 16,8x15,4, acorde al vivo */X.fillStyle='rgba(0,0,0,.25)';X.beginPath();X.ellipse(px,py+5,_dw*.42,3,0,0,6.3);X.fill();if(drawCocinaArt(X,pk.id,px,py+7,_dw,_dh)){if(hoverAt(px,py,22))hoverRing(px,py+3,15,6);return}}
  if(pk.kind==='res'&&pk.id==='pluma'){/* plumas caidas: dos plumitas grises cruzadas con su sombra */
   X.fillStyle='rgba(0,0,0,.25)';X.beginPath();X.ellipse(px,py+6,12,3.4,0,0,6.3);X.fill();
   for(const[ox,rot]of[[-4,-.7],[5,.55]]){X.save();X.translate(px+ox,py+1);X.rotate(rot);
    const _fg=X.createLinearGradient(0,-11,0,9);_fg.addColorStop(0,'#d7dce4');_fg.addColorStop(1,'#8f97a5');
    X.fillStyle=_fg;X.strokeStyle='#6d7582';X.lineWidth=.8;
    X.beginPath();X.moveTo(0,-12);X.quadraticCurveTo(5,-4,3.4,6);X.quadraticCurveTo(1.6,10,0,11);
    X.quadraticCurveTo(-1.6,10,-3.4,6);X.quadraticCurveTo(-5,-4,0,-12);X.closePath();X.fill();X.stroke();
    X.strokeStyle='#7a828f';X.lineWidth=1;X.beginPath();X.moveTo(0,-11);X.lineTo(0,12);X.stroke();
    X.lineWidth=.7;for(let i=0;i<5;i++){X.beginPath();X.moveTo(0,-8+i*3.6);X.lineTo(3.4,-10+i*3.6);X.moveTo(0,-8+i*3.6);X.lineTo(-3.4,-10+i*3.6);X.stroke()}
    X.restore()}
   if(hoverAt(px,py,22))hoverRing(px,py+3,15,6);return}
  const _dspr=pk.kind==='hp'||pk.kind==='med2'?'venda':pk.kind==='coffee'?'termo':pk.kind==='ammo'?'municion':pk.kind==='money'?'dinero':pk.kind==='res'?({resina:'resina',log:'troncos',ladrillo:'ladrillo',yesca:'yesca',piedra:'piedra',telarana:'telarana',venenoArana:'venenoArana',carneSerpiente:'carneSerpiente',pielSerpiente:'pielSerpiente',carneRata:'carneRata',colaRata:'colaRata',carneEscorpion:'carneEscorpion',aguijon:'aguijon',antidoto:'antidoto',med:'venda',med2:'venda',manzana:'manzana',pera:'pera',naranja:'naranja',limon:'limon',mango:'mango',cereza:'cerezas',coco:'coco',platano:'platano',frutaLunar:'fruta_lunar'}[pk.id]||null):null;
  if(_dspr){/* El aguijon caido lo dibujo muy pequeno, como la punta de
     cola que es, y la telarana y la cola de rata con su icono propio:
     ningun botin animal cae al cuadrado gris de mineral. */
   const _pw=pk.kind==='ammo'?13:pk.id==='log'?34:pk.id==='aguijon'?14:pk.id==='manzana'?14:pk.id==='naranja'?18:pk.id==='resina'?19:pk.id==='mango'?12:pk.id==='coco'?17:pk.id==='yesca'?14:pk.id==='platano'?19:pk.id==='limon'?7.2:24; /* balas 13 px, mango 12 px, coco caido 17 px (30 % menos), platano caido 19 px (20 % menos) y limon caido 7,2 px (70 % menos que los 24 genericos: salia gigante junto al personaje) */
   const _ph=pk.kind==='ammo'?12:pk.id==='log'?24:pk.id==='aguijon'?13:pk.id==='manzana'?14:pk.id==='naranja'?17:pk.id==='resina'?18:pk.id==='mango'?11:pk.id==='coco'?15:pk.id==='yesca'?13:pk.id==='platano'?18:pk.id==='limon'?6.6:22;
   /* Botin de caja: lo dibujo como montoncito de tres sprites con
      su sombra, no una sola pieza plana. Una bala sola entre la
      hierba no se veia y la caja parecia vacia con solo la E; el
      montoncito se lee de un vistazo y sigue siendo un solo botin
      que se recoge con E. */
   if(pk.crate){
    X.fillStyle='rgba(0,0,0,.30)';X.beginPath();X.ellipse(px,py+6,pk.id==='limon'?6:17,pk.id==='limon'?1.5:4,0,0,6.3);X.fill();
    const _sep=pk.kind==='ammo'?6:pk.id==='limon'?3:10; /* mi montoncito de limones de caja va juntito, acorde a su tamano nuevo */
    const _ok=drawSpr55Fit(X,_dspr,px-_sep,py+5,_pw,_ph)
     &&drawSpr55Fit(X,_dspr,px+_sep,py+4,_pw,_ph)
     &&drawSpr55Fit(X,_dspr,px,py+9,_pw,_ph);
    if(_ok){if(hoverAt(px,py,26))hoverRing(px,py+4,19,7);return}}
   X.fillStyle='rgba(0,0,0,.25)';X.beginPath();X.ellipse(px,py+5,pk.id==='aguijon'?5:(pk.id==='manzana'||pk.id==='naranja')?7.5:pk.id==='mango'?5:pk.id==='platano'?8:pk.id==='limon'?3:10,pk.id==='aguijon'?2:pk.id==='mango'||pk.id==='limon'?1:3,0,0,6.3);X.fill();
   /* La manzana y la naranja ya caidas al suelo las dibujo de 24x22
      a 18x17 (un 25 % menos de ancho), con su sombrita acorde; en el
      arbol y en el inventario quedan como siempre y la recogida no
      cambia. */
   if(drawSpr55Fit(X,_dspr,px,py+7,_pw,_ph)){
    if(pk.id==='log'){X.save();X.font='700 8px Oswald,sans-serif';X.textAlign='center';X.fillStyle='#fff3d0';X.strokeStyle='rgba(26,13,5,.85)';X.lineWidth=3;X.strokeText('x'+(pk.n||1),px,py+16);X.fillText('x'+(pk.n||1),px,py+16);X.restore()}
    if(hoverAt(px,py,22))hoverRing(px,py+3,15,6);return}}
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
 if(typeof HailG!=='undefined'&&HailG.length&&!inCave){X.fillStyle='#eef4ff';for(let i=0;i<HailG.length;i++){const h=HailG[i];X.globalAlpha=h.l<2?h.l*.4:.8;X.fillRect(Math.round(h.x-cx),Math.round(h.y-cy),2,2)}X.globalAlpha=1} /* granizo en el suelo, pequeñito, se funde */
 if(typeof drawPuddleFx==='function')drawPuddleFx(cx,cy);if(typeof drawCaveDrips==='function')drawCaveDrips(cx,cy,false); /* gota en el aire, encima del personaje */if(typeof drawMeteorFall==='function')drawMeteorFall(cx,cy);if(typeof drawLeaves==='function')drawLeaves(cx,cy,false); /* hojas en el aire: ENCIMA de personaje/zombis */for(const p of Pa){const px=Math.round(p.x-cx),py=Math.round(p.y-cy);if(p.k==='p')R(px-1,py,3,1,'rgba(190,214,222,.35)');else if(p.k==='c')R(px-1,py,2,1,'#d9b13b');else if(p.k==='f')drawFlameParticle(p,px,py);else if(p.k==='s')drawSmokeParticle(p,px,py);else if(p.k==='b'){const _ba=Math.max(0,Math.min(1,p.l*1.6));X.globalAlpha=_ba*.85;X.strokeStyle='#dff4ff';X.lineWidth=1;X.beginPath();X.arc(px,py,Math.max(1,p.s),0,6.3);X.stroke();X.fillStyle='rgba(255,255,255,.9)';X.fillRect(px-1,py-Math.max(1,Math.round(p.s*.6)),1.4,1.4);X.globalAlpha=1} /* burbujita */else if(p.k==='r'){const _a=Math.min(1,p.l);X.globalAlpha=_a*.28;disc(X,px,py,p.s*2.1,p.c);X.globalAlpha=_a;disc(X,px,py,p.s,p.c);disc(X,px,py,Math.max(1,p.s*.45),'#f4ffb0');
   X.strokeStyle='rgba(234,247,138,'+(_a*.55)+')';X.lineWidth=1;X.beginPath();X.ellipse(px,py,p.s*(1.25+.35*Math.sin(performance.now()/240+(p.ph||0))),p.s*.8,0,0,6.283);X.stroke();X.globalAlpha=1} /* partícula redonda radiactiva */else if(p.k==='g'){Ln(px,py,px-p.vx*.028,py-p.vy*.028,p.c,1.5);R(px-1,py-1,2,2,p.c)} /* chispa: trazo corto según su velocidad */else R(p.x-cx,p.y-cy,p.s,p.s,p.c)}
 if(Dm.length){X.font='5.5px "Press Start 2P",monospace' /* en coords de mundo: el zoom de camara lo agranda */;X.textAlign='center';for(const d of Dm){const dx=Math.round(d.x-cx),dy=Math.round(d.y-cy);X.fillStyle='rgba(0,0,0,.65)';X.fillText(d.n,dx+1,dy+1);X.fillStyle=d.pl?'rgba(255,90,74,'+Math.min(1,d.l/.3)+')':'rgba(255,209,102,'+Math.min(1,d.l/.3)+')';X.fillText(d.pl?'-'+d.n:d.n,dx,dy)}}
 if(!inCave&&Wx.length){/* lluvia/nieve/granizo por lotes: un solo fillStyle por capa (rendimiento, 2026-12-16) */
  const _rc=(typeof rainCatP==='function')?rainCatP():null;
  X.fillStyle='rgba(190,214,222,'+(_rc?_rc.al:.38)+')';const _len=_rc?_rc.len:6;
  for(let i=0;i<Wx.length;i++){const w=Wx[i];if(w.k!=='r')continue;if(typeof rainShelteredAt==='function'&&rainShelteredAt(w.x,w.y+6))continue;X.fillRect(Math.round(w.x-cx),Math.round(w.y-cy),1,_len)}
  X.fillStyle='#f4f8ff';for(let i=0;i<Wx.length;i++){const w=Wx[i];if(w.k==='h')X.fillRect(Math.round(w.x-cx),Math.round(w.y-cy),2,3);else if(w.k==='s'){const ss=w.vy>45?2:1;X.fillRect(Math.round(w.x-cx),Math.round(w.y-cy),ss,ss)}}}
 if(P.fl>0){const _mz=(typeof _muzzleW!=='undefined'&&_muzzleW)?_muzzleW:null;const fx=_mz?_mz.x-cx:P.x-cx+Math.cos(aim)*18,fy=_mz?_mz.y-cy:P.y-12-cy+Math.sin(aim)*18;disc(X,Math.round(fx),Math.round(fy),7,'rgba(255,243,176,.35)');Ln(fx-8,fy,fx+8,fy,'#fff3b0',2);Ln(fx,fy-8,fx,fy+8,'#fff3b0',2);Ln(fx-5,fy-5,fx+5,fy+5,'#ffe9a0',1);Ln(fx-5,fy+5,fx+5,fy-5,'#ffe9a0',1);R(Math.round(fx)-2,Math.round(fy)-2,4,4,'#ffffff');if(typeof WP!=='undefined'&&WP[P.wi]&&WP[P.wi].kind==='flame')drawFlameJet(fx,fy,aim)}
 /* Sombras de nubes: manchas suaves ancladas al mundo, a la deriva
    lenta (antes eran círculos duros pegados a la pantalla). */
 if(typeof drawArmasFx==='function')drawArmasFx(cx,cy);
 const _dl=inTestZone?{dark:0,warm:0}:dayLight();/* zona de pruebas: siempre de día */
 if(!inCave&&!inTestZone&&_dl.dark<0.5){if(_pon)_t0=performance.now();const ct=Date.now()/1000;for(let i=0;i<6;i++){const wx=((i*1730+ct*7)%(MW*T+900))-450,wy=(i*2900+700)%(MH*T)+Math.sin(ct*.05+i*1.7)*70;const _sx=Math.round(wx-cx),_sy=Math.round(wy-cy);if(_sx+560<0||_sx>VW||_sy+280<0||_sy>VH)continue;X.drawImage(cloudShadowSpr,_sx,_sy,560,280)}if(_pon)_perf.sec.clouds=performance.now()-_t0;}
 /* Flecha al zombi más cercano fuera de pantalla (solo si quedan ≤3). */
 const rem=(waveTotal-waveSpawned)+Z.length;
 if(st==='play'&&gameMode!=='supervivencia'&&rem>0&&rem<=3&&Z.length){let nz=null,nd=1e9;for(const z of Z){if(z.dead)continue;const d=Math.hypot(z.x-P.x,z.y-P.y);if(d<nd){nd=d;nz=z}}
  if(nz){const sx=nz.x-cx,sy=nz.y-12-cy;
   if(sx<0||sx>VW||sy<0||sy>VH){const ax=Math.max(24,Math.min(VW-24,sx)),ay=Math.max(24,Math.min(VH-24,sy)),a=Math.atan2(sy-ay,sx-ax);
    X.fillStyle='#ff2a2a';X.beginPath();X.moveTo(ax+Math.cos(a)*14,ay+Math.sin(a)*14);X.lineTo(ax+Math.cos(a+2.5)*10,ay+Math.sin(a+2.5)*10);X.lineTo(ax+Math.cos(a-2.5)*10,ay+Math.sin(a-2.5)*10);X.closePath();X.fill()}}}
 if(!inCave&&(weather==='rain'||rainFade>0)){X.fillStyle='rgba(50,60,80,'+(.15*rainFadeE())+')';X.fillRect(0,0,VW,VH)}else if(!inCave&&weather==='snow'){X.fillStyle='rgba(210,220,240,.10)';X.fillRect(0,0,VW,VH)}
 if(_pon)_t0=performance.now();const dl=_dl;let darkBase=Math.max(dl.dark,(!inCave&&(weather==='rain'||rainFade>0))?.3*rainFadeE():0);if(inCave)darkBase=Math.max(darkBase,(typeof inSotano!=='undefined'&&inSotano)?.97:(typeof inCabana!=='undefined'&&inCabana)?.45:(typeof inBunker!=='undefined'&&inBunker)?.60:.88);if(dl.warm>0&&weather!=='rain'){X.fillStyle='rgba(255,140,50,'+dl.warm+')';X.fillRect(0,0,VW,VH)}if(darkBase>0.02){const darkEff=darkBase*(flash>0?1-flash*.65:1);lc.clearRect(0,0,VW,VH);lc.fillStyle='rgba(8,6,18,'+darkEff+')';lc.fillRect(0,0,VW,VH);lc.globalCompositeOperation='destination-out';/* Con la linterna encendida dejo el circulo alrededor de mi cuerpo apenas perceptible: radio 44 tanto en superficie (antes 135) como en cueva (antes 95), con alfa .55/.60. Lo que ilumina de verdad es el haz direccional de abajo, que sale del reflector como siempre. Mi radio natural sin linterna y el de la antorcha no cambian. *//* Mi radio natural se achica entre mas oscura la noche: al anochecer
    (dark .18) veo a 98, a las 20:00 (dark .55) a 70, a las 22:00
    (dark .78) a 53 y en noche profunda (dark .92) a 42, solo mi
    entorno inmediato. La antorcha en mano da 128 siempre, asi que
    fabricarla vale la pena. En cueva mi base es 58. */
   const _natR=(typeof inSotano!=='undefined'&&inSotano)?34:inCave?58:Math.max(42,Math.round(112-76*darkBase));
   punchLight(lc,lx,ly,(P.lamp&&P.lampOn!==0)?44:_natR,(P.lamp&&P.lampOn!==0)?(inCave?0.60:0.55):(inCave?0.62:0.55));if(P.lamp&&P.lampOn!==0){const _lw=(_lampW&&performance.now()-_lampW.t<250)?_lampW:null,_bx=_lw?_lw.x:lx,_by=_lw?_lw.y:ly;lc.save();lc.translate(_bx,_by);lc.rotate(aim);const bg=lc.createLinearGradient(0,0,inCave?202:262,0);bg.addColorStop(0,'rgba(255,255,255,'+(inCave?.72:.62)+')'); /* haz reforzado apenas para que protagonice tras reducir el circulo (2026-12-16) */bg.addColorStop(1,'rgba(255,255,255,0)');lc.fillStyle=bg;lc.beginPath();lc.moveTo(0,0);lc.lineTo(inCave?202:262,inCave?-42:-52);lc.lineTo(inCave?202:262,inCave?42:52);lc.closePath();lc.fill();lc.restore()}if(P.fl>0){const _mz=(typeof _muzzleW!=='undefined'&&_muzzleW)?_muzzleW:null;punchLight(lc,_mz?_mz.x-cx:lx+Math.cos(aim)*18,_mz?_mz.y-cy:ly+Math.sin(aim)*18,90,0.8)}
if(torchIsLit()&&((hotbar[0]&&hotbar[0].id==='antorcha')||(hotbar[1]&&hotbar[1].id==='antorcha'))){const _tw=(_torchW&&performance.now()-_torchW.t<250)?_torchW:null;punchLight(lc,_tw?_tw.x:lx,_tw?_tw.y:ly,128+Math.sin(Date.now()/100)*6,.86)}
if(P.mecheroOn&&((hotbar[0]&&hotbar[0].id==='mechero')||(hotbar[1]&&hotbar[1].id==='mechero')))punchLight(lc,lx,ly,58+Math.sin(Date.now()/90)*4,.8);
if(inCave&&typeof curTorches!=='undefined')for(const tc of curTorches){const txp=tc.x-cx,typ=tc.y-cy;if(txp<-140||txp>VW+140||typ<-140||typ>VH+140)continue;punchLight(lc,txp,typ+4,104+Math.sin(Date.now()/110+tc.ph*7)*7,.84)}
if(typeof inBunker!=='undefined'&&inBunker&&typeof bunkerLights!=='undefined')for(const L of bunkerLights){const txp=L[0]*T+16-cx,typ=L[1]*T+16-cy;if(txp<-220||txp>VW+220||typ<-220||typ>VH+220)continue;punchLight(lc,txp,typ,190,.55)}
if(typeof placedCampfires!=='undefined'&&!inCave)for(const cf of placedCampfires){if(!cf.lit&&!(cf.dying>0))continue;const txp=cf.tx*T+16-cx,typ=cf.ty*T+14-cy;if(txp<-200||txp>VW+200||typ<-200||typ>VH+200)continue;punchLight(lc,txp,typ,(cf.dying>0?70:150)+Math.sin(Date.now()/120+cf.tx*3)*8,.86)} /* fogata: ilumina un poco más que la antorcha */
if(typeof placedTorches!=='undefined')for(const pt of placedTorches){if(!caveObjHere(pt))continue;if(pt.lit===false)continue;const fp=pt.fall?Math.min(1,(Date.now()-pt.fall.t0)/220):1;const ftx=pt.fall?pt.fall.fx+(pt.fall.tx-pt.fall.fx)*fp:pt.tx,fty=pt.fall?pt.fall.fy+(pt.fall.ty-pt.fall.fy)*fp:pt.ty;const txp=ftx*T+16-cx,typ=fty*T+(pt.ground?13:7)-cy;if(txp<-140||txp>VW+140||typ<-140||typ>VH+140)continue;punchLight(lc,txp,typ+4,104+Math.sin(Date.now()/110+pt.tx*3+pt.ty)*7,.84)}
  /* Fase 6: luces extra con tope (explosiones, bolas del jefe, ácido). */
  for(const f of FxL)punchLight(lc,f.x-cx,f.y-cy,f.r,.85*(f.l/.14));
  for(let i=0;i<Bo.length&&i<4;i++)punchLight(lc,Bo[i].x-cx,Bo[i].y-cy,46,.5);
  for(let i=0;i<Sp.length&&i<4;i++)punchLight(lc,Sp[i].x-cx,Sp[i].y-cy,30,.35);
  if(lighthouse&&!inCave){/* faro: halo en la lámpara + haz giratorio (1 vuelta ~19 s) */
  const lampX=lighthouse.x-cx,lampY=lighthouse.y-71-cy;punchLight(lc,lampX,lampY,90,0.6);lc.save();lc.translate(lampX,lampY);lc.rotate(Date.now()/3000);lc.drawImage(beamSpr,0,-26);lc.restore()}lc.globalCompositeOperation='source-over';X.imageSmoothingEnabled=true;X.drawImage(lightC,0,0,VW,VH);X.imageSmoothingEnabled=false}if(_pon)_perf.sec.light=performance.now()-_t0;
 if(P.lamp&&P.lampOn!==0){const _lw2=(_lampW&&performance.now()-_lampW.t<250)?_lampW:null;glowLight(X,(_lw2?_lw2.x:lx)+Math.cos(aim)*38,(_lw2?_lw2.y:ly)+Math.sin(aim)*38,inCave?44:52,'255,220,120',inCave?.24:(dl.dark>0.02?.25:.12))} /* brillo calido del foco desde el reflector, algo menor, acorde al circulo reducido */
{const _th=(hotbar[0]&&hotbar[0].id==='antorcha')?0:(hotbar[1]&&hotbar[1].id==='antorcha')?1:-1;
if(_th>=0&&torchIsLit()){const _tw2=(_torchW&&performance.now()-_torchW.t<250)?_torchW:null;glowLight(X,_tw2?_tw2.x:lx+(_th===0?-9:9),_tw2?_tw2.y:ly-12,44+Math.sin(Date.now()/90)*4,'255,170,70',.32)}}
 if(dl.dark>0.02&&P.fl>0){const _mz=(typeof _muzzleW!=='undefined'&&_muzzleW)?_muzzleW:null;glowLight(X,_mz?_mz.x-cx:lx+Math.cos(aim)*18,_mz?_mz.y-cy:ly+Math.sin(aim)*18,40,'255,220,120',.35)}
 if(dl.dark>0.02&&lighthouse&&!inCave)glowLight(X,lighthouse.x-cx,lighthouse.y-71-cy,55,'255,220,120',.4);
 if(dl.dark>0.02)for(let i=0;i<FxL.length&&i<3;i++)glowLight(X,FxL[i].x-cx,FxL[i].y-cy,FxL[i].r*.7,'255,150,60',.3*(FxL[i].l/.14));
if(typeof inBunker!=='undefined'&&inBunker){const _pulse=.09+.03*Math.sin(Date.now()/700);X.fillStyle='rgba(190,30,25,'+_pulse.toFixed(3)+')';X.fillRect(0,0,VW,VH);if(typeof bunkerLights!=='undefined')for(const L of bunkerLights){const txp=Math.round(L[0]*T+16-cx),typ=Math.round(L[1]*T+16-cy);if(txp<-220||txp>VW+220||typ<-220||typ>VH+220)continue;glowLight(X,txp,typ,200,'255,60,40',.20+.05*Math.sin(Date.now()/700+L[0]));R(txp-7,typ-3,14,6,'#3a3d40');R(txp-5,typ-2,10,4,'#ff5040');R(txp-5,typ-2,10,1,'#ffb0a0')}}
if(inCave&&typeof curTorches!=='undefined')for(const tc of curTorches){const txp=Math.round(tc.x-cx),typ=Math.round(tc.y-cy);if(txp<-60||txp>VW+60||typ<-60||typ>VH+60)continue;const fl=Math.sin(Date.now()/90+tc.ph*9);glowLight(X,txp,typ+2,34+fl*3,'255,170,70',.34);R(txp-2,typ+2,4,11,'#4a2f16');R(txp-3,typ+1,6,3,'#6a4a2a');drawBurnFlames(txp,typ+5,.32,tc.ph*7,true)} /* llamita Pixelbolt animada sobre el soporte; el radio de luz no cambia */
if(typeof placedTorches!=='undefined')for(const pt of placedTorches){if(!caveObjHere(pt))continue;const fp=pt.fall?Math.min(1,(Date.now()-pt.fall.t0)/220):1;const ftx=pt.fall?pt.fall.fx+(pt.fall.tx-pt.fall.fx)*fp:pt.tx,fty=pt.fall?pt.fall.fy+(pt.fall.ty-pt.fall.fy)*fp:pt.ty;const txp=Math.round(ftx*T+16-cx),typ=Math.round(fty*T+(pt.ground?13:7)-cy);if(txp<-60||txp>VW+60||typ<-60||typ>VH+60)continue;if(pt.lit===false){if(pt.dir){R(txp-8,typ+4,15,4,'#4a2f16');R(txp+5,typ+3,4,6,'#2a2a2a')}else{R(txp-2,typ+2,4,15,'#4a2f16');R(txp-2,typ-2,4,4,'#2a2a2a')}continue}const fl=Math.sin(Date.now()/90+pt.tx*5+pt.ty*3);glowLight(X,txp,typ+2,34+fl*3,'255,170,70',.34);
 /* Del sprite dejo solo el soporte y pongo encima mi llamita
    Pixelbolt animada, centrada en la boca de la antorcha. Antes la
    llama era la estatica del sprite aunque el radio si iluminaba.
    El radio de luz queda exactamente como estaba. */
 if(!drawSpr55Part(X,'antorcha',txp,typ+18,16,30,.52,1)){R(txp-2,typ+2,4,pt.ground?15:11,'#4a2f16');R(txp-3,typ+1,6,3,'#6a4a2a')}
 drawBurnFlames(txp,typ+8,.36,pt.tx*3+pt.ty,true);}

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
    cruz. Con mando se conserva su mira.
    OJO: son dos ramas independientes, no un if/else: si se apaga la de
    teclado con un else, se encendería la de mando por accidente. */
 /* Mi crucecita es mi cursor libre: con mouse va donde esta el mouse
    y con mando donde lo llevo con el stick derecho, por toda la
    pantalla. Ya no queda atada a un radio alrededor de mi personaje.
    Al morir la apago y dejo solo la manito del sistema. */
 /* Con raton mi cursor es la flecha 13: ya no dibujo la crucecita encima. */
 /* HUD (Fase F): escribir solo cuando el valor cambia; los iconos de canvas
    solo se redibujan cuando cambia el arma o el tipo. Mismos valores que antes. */
 _barW(_elHp,P.hp);_barW(_elSt,P.st);_hudH('hungerRow',gameMode!=='supervivencia');_hudH('radRow',gameMode!=='supervivencia');if(gameMode==='supervivencia'){_barW(_elHg,Math.max(0,Math.min(100,P.hunger===undefined?100:P.hunger)));
  const _rad=Math.max(0,Math.min(100,P.rad||0));_barW(_elRad,_rad);const _radTip='RADIACIÓN: '+Math.round(_rad)+'%';if(_elRadRow.dataset.tip!==_radTip)_elRadRow.dataset.tip=_radTip}
 const _mid=activeMeleeId();const _axeOn=!!_mid;const _exp=(typeof activeGrenade==='function'&&activeGrenade())?'granada':(typeof activeDynamite==='function'&&activeDynamite())?'dinamita':null;const _wkey=_exp||_mid||P.wi;if(_hudWicon!==_wkey){_hudWicon=_wkey;if(_exp||_mid)drawShopIcon($('wicon'),_exp||_mid);else if(P.wi===4){const wc=$('wicon').getContext('2d');wc.clearRect(0,0,64,40)}else drawShopIcon($('wicon'),WICON[P.wi])}
 _hudT('wname',_exp==='granada'?'GRANADA VERDE':_exp==='dinamita'?'DINAMITA':_mid?MELEE_NAME[_mid]:P.wi===4?'SIN ARMA':WP[P.wi].n);
 if(_exp){_hudT('wammoMag','x'+invCount(_exp));_hudT('wammoRes','');_wammoDisp('none')}
 else if(P.wi===4){_hudT('wammoMag','');_hudT('wammoRes','');_wammoDisp('none')}
 else if(P.rl>0){_hudT('wammoMag','RECARGANDO…');_hudT('wammoRes','');_wammoDisp('none')}
 else{_hudT('wammoMag',P.ammo+'/'+effMag(P.wi));_hudT('wammoRes',P._ammoInf?'∞':''+resOf(P.wi));_wammoDisp('')}
 _hudH('streak',gameMode==='supervivencia'||streak<3);_hudT('streak','RACHA x'+streak);
 _hudT('clockDay',gameMode==='supervivencia'?'Día: '+survDay:'Oleada: '+wave);_hudT('mnT','$ '+money);_hudT('zcT','Zombis: '+((waveTotal-waveSpawned)+Z.length));_hudH('zc',gameMode==='supervivencia');_hudH('kl',gameMode==='supervivencia');_hudH('mn',gameMode==='supervivencia');
 _hudH('hotbar',st!=='play'&&st!=='inventory');if(st!=='play'&&st!=='inventory')_hudH('hbTip',true);
 _hudH('clock',!clockVisible);_hudT('clockT',fmtTime());
 /* Un solo icono en el reloj: lluvia manda con gotitas, nieve con
    manchitas, y si no, sol de dia o luna de noche. Al parar el
    clima vuelve solo a sol o luna segun la hora. */
 const _ck=weather==='rain'?'rain':weather==='snow'?'snow':(gameMin>=360&&gameMin<1080)?'sun':'moon';
 if(_hudClock!==_ck){_hudClock=_ck;const _ci=$('clockIco');if(_ci)_ci.innerHTML=CLOCK_ICO_SVG[_ck]}}
function dmgNum(x,y,n,z){/* numero flotante: rojo sobre mi personaje,
   amarillo sobre enemigos; cada tipo se apaga en OPCIONES > OTROS */
 const pl=(typeof P!=='undefined'&&z===P);
 if(pl&&typeof dmgNumPlayerOn!=='undefined'&&!dmgNumPlayerOn)return;
 if(!pl&&typeof dmgNumEnemyOn!=='undefined'&&!dmgNumEnemyOn)return;
 if(Dm.length>24)Dm.shift();
 Dm.push({x:x+rr(-4,4),y:y-6,n:Math.round(n),l:.9,z:z,pl:pl})}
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
/* Mi desierto en mis mapas va en arena beige suave, con ovalos
   anchos de sombra muy suave y apenas unos puntitos minimos,
   como mi referencia. Solo pinto mi mapa grande y mi minimapa;
   mi terreno de juego no se toca. */
function desertMapColor(tx,ty){
 /* Rejilla amplia de ovalos: cada centro se corre un poco con mi
    semilla fija para que no queden en filas perfectas. */
 const cw=34,ch=17,gx=Math.floor(tx/cw),gy=Math.floor(ty/ch);
 let f=0;
 for(let j=gy-1;j<=gy+1;j++)for(let i=gx-1;i<=gx+1;i++){
  const cx=(i+.5+(hs(i,j,913)-.5)*.55)*cw;
  const cy=(j+.5+(hs(i,j,914)-.5)*.55)*ch;
  const rx=11+hs(i,j,915)*7,ry=4.2+hs(i,j,916)*2.3;
  const d=((tx-cx)/rx)*((tx-cx)/rx)+((ty-cy)/ry)*((ty-cy)/ry);
  if(d<1){const k=1-d;f=Math.max(f,k*k*(3-2*k))}
 }
 const base=[223,189,130],sombra=[207,169,111];
 let r=base[0]+(sombra[0]-base[0])*f*.72;
 let g=base[1]+(sombra[1]-base[1])*f*.72;
 let bl=base[2]+(sombra[2]-base[2])*f*.72;
 /* Puntitos minimos y muy escasos, claros u oscuros, sin lunares. */
 const p=hs(tx,ty,917);
 if(p<.0035){r-=18;g-=15;bl-=10}
 else if(p>.9965){r+=17;g+=15;bl+=10}
 return 'rgb('+Math.round(r)+','+Math.round(g)+','+Math.round(bl)+')';
}
function mmTileColor(tx,ty){
 /* Fuera del mapa es mar (antes el índice BM se salía y podía salir
    hierba en la esquina del minimapa). */
 if(tx<0||ty<0||tx>=MW||ty>=MH)return (inCave||(typeof inBunker!=='undefined'&&inBunker))?'#1c120a':'#1f639e'; /* interior: fuera de la estructura cafe oscuro casi negro, no azul de mar  */
 const t=(M[ty]&&M[ty][tx]!==undefined)?M[ty][tx]:0;
 const bm=BM?BM[ty*MW+tx]:0;
 const _rgbOf=c=>c[0]==='#'?[(parseInt(c.slice(1),16)>>16)&255,(parseInt(c.slice(1),16)>>8)&255,parseInt(c.slice(1),16)&255]:c.match(/\d+/g).map(Number);
 const _mix=(a,b,f)=>{const A=_rgbOf(a),B=_rgbOf(b);
  return 'rgb('+Math.round(A[0]+(B[0]-A[0])*f)+','+Math.round(A[1]+(B[1]-A[1])*f)+','+Math.round(A[2]+(B[2]-A[2])*f)+')'};
 if(typeof inBunker!=='undefined'&&inBunker){return({111:'#8a8f88',112:'#2c2f33',113:'#ffcf3f',114:'#d9c9a0',115:'#c89858',116:'#5a6a4a',117:'#ffd75e',118:'#7ae08a',119:'#ff8c1a',120:'#efe0bd',125:'#ffe98a',126:'#d9b13b'})[t]||'#1c120a'}
 if(inCave){if(t===99||t===98)return'#d9a441';if(t===82)return'#6b5a43';return'#1c120a'}
 if(t===141)return'#6e3a2c'; /* techo de tejas viejas de mi cabana */
 if(t===142)return'#4a341e'; /* su puerta, en el borde sur */
 if(t===109)return'#565b61';if(t===110)return'#efe0bd';if(t===122)return'#8a8174';if(t===121)return'#9aa0a8';if(t===123)return'#ffd166';if(t===124)return'#7ae08a';
 /* Mar con degradado por profundidad (campo firmado en 850): azul
    oscuro bonito lejos, turquesa somero junto a la costa. */
 if(t===19){
  if(MAPN>600&&coastField&&tx>=0&&ty>=0&&tx<MW&&ty<MH){
   const f=coastField[ty*MW+tx];
   return f>-1?'#45a3cc':f>-3?'#2f7fb8':f>-7?'#1f639e':'#164a7d';
  }
  return'#1f639e';
 }
 /* Aguas con su color REAL del terreno: lago y
    arroyo azules como se ven jugando, río azul, cascada celeste y
    SOLO las pozas del pantano moradas; el manglar vive en esa agua
    morada, así que su tile también es morado en minimapa/mapa. */
 if(t===37)return bm===7?'#8ad84e':'#2f8fd4';
 if(t===39)return bm===7?'#a8e85e':'#54b8e8';
 if(t===43)return bm===7?'#8ad84e':'#2a7fc4';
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
 if(t===5)return'#8d8578'; /* roca: gris cálido real del terreno; casquete y barrera de nacimientos de río visibles en minimapa/mapa grande (2026-12-17) */
 if(t===21)return'#1f8a54';
 if(t===22||t===23||t===30||t===31||t===42)
  return bm===3?'#176b3c':bm===4?'#226b42':bm===5?'#337a52':bm===1?'#75853e':'#339144';
 if(t===129)return'#b8e83e';if(t===127)return'#a8904a';if(t===128)return'#85683c';
 if(t===130)return'#8a7f72';if(t===131)return'#655c50';
 if(t===20)return'#eec987'; /* arena de playa del terreno */
 if(t===32)return (typeof enPlayaProfunda==='function'&&enPlayaProfunda(tx,ty))?'#eec987':desertMapColor(tx,ty); /* 32 colado en playa profunda: color de playa; en mi desierto, beige suave con ovalos en mis mapas */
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
 if(bm===3)return h<.33?'#2cb564':h<.66?'#23a357':'#38c474';
 if(bm===1)return desertMapColor(tx,ty);
 const verde=bm===4?(h<.33?'#357a4e':h<.66?'#2d6b44':'#3f8a5a')
                  :(h<.33?'#6cb84a':h<.66?'#5fa642':'#7cc456');
 /* Tierrita de pradera y bosque tal cual la pinto en el terreno:
    cafe calido mezclado segun la fuerza de la mancha en ese tile. */
 if((bm===0||bm===4)&&t===0&&typeof dirtMapStrength==='function'){
  const f=dirtMapStrength(tx,ty);
  if(f>0)return _mix(verde,'#8a6a42',Math.min(.88,f*.88));
 }
 return verde;
}
/* Mi cabana en los mapas se dibuja con su forma de verdad, no
   con un icono: huella 12x9, techo de tejas con su cumbrera,
   franja de pared de madera abajo y la puerta al sur. */
function drawCabanaMapa(g,x,y,w,h){
 g.fillStyle='rgba(0,0,0,.35)';g.fillRect(x+1,y+h-1,w,2);
 g.fillStyle='#6e3a2c';g.fillRect(x,y,w,h);
 g.fillStyle='#8a4c38';g.fillRect(x,y,w,Math.max(1,h*.14));
 if(h>=9){g.fillStyle='#4c281e';
  for(let i=1;i<=3;i++)g.fillRect(x,y+h*.18*i,w,1)}
 g.fillStyle='#4c281e';g.fillRect(x,y+h*.42,w,Math.max(1,h*.07));
 g.fillStyle='#7a5a38';g.fillRect(x,y+h*.78,w,h*.22);
 if(w>=14){g.fillStyle='#65482c';
  for(let i=1;i<6;i++)g.fillRect(x+w*i/6,y+h*.78,1,h*.22)}
 g.fillStyle='#2e1f10';g.fillRect(x+w*.42,y+h*.78,Math.max(2,w*.09),h*.22);
 g.strokeStyle='#2a1a0c';g.lineWidth=1;g.strokeRect(x+.5,y+.5,w-1,h-1);
}
function drawMinimap(){
 const wrap=$('mmWrap');if(!wrap)return;
 const on=!!P&&(st==='play'||st==='inventory');
 /* Mi icono de mapa sigue visible tambien en pausa/opciones: no se
    oculta al abrir el menu de opciones. El minimapa si queda como
    estaba (solo jugando o con inventario). */
 const _mb=$('mapBtn');if(_mb)_mb.hidden=!(!!P&&(on||st==='pause'));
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
 /* Mi cabana con su forma 12x9 sobre el terreno del minimapa. */
 if(!inCave&&typeof armasState!=='undefined'&&armasState&&armasState.cabin){
  const c=armasState.cabin,i=c.x-px,j=c.y-py;
  if(i< R&&j< R&&i+12>-R&&j+9>-R)
   drawCabanaMapa(g,(i+R)*cell,(j+R)*cell,12*cell,9*cell);
 }
 /* Escaleras visibles como punto dorado; SOLO la de la mina garantizada
    (cave.guaranteed, regenerada desde la semilla al cargar) va en verde
    claro y un poco mas grande, para encontrarla de un vistazo. */
 let lad;
 if(typeof inBunker!=='undefined'&&inBunker){lad=[[[19,26],false],[[36,3],false]]}else if(inCave){lad=[];for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){const t=M[py+j]&&M[py+j][px+i];if(t===98||t===99)lad.push([[px+i,py+j],false])} /* TODAS las escaleras de mano dentro de cueva/mina en amarillo (2026-12-10); el verde claro es solo la garantizada en superficie */
  if(!lad.length)lad=[[caveLadderBase,false],[caveLadderBase2,false]]}
 else lad=CAVES.flatMap(c=>{const _f=typeof esEscaleraLaberinto==='function';return c.l2?[[c.l1,!!c.guaranteed,_f&&esEscaleraLaberinto(c.l1[0],c.l1[1])],[c.l2,false,_f&&esEscaleraLaberinto(c.l2[0],c.l2[1])]]:[[c.l1,!!c.guaranteed,_f&&esEscaleraLaberinto(c.l1[0],c.l1[1])]]});
 for(const[L,guar,turq]of lad){if(!L)continue;const i=L[0]-px,j=L[1]-py;if(Math.abs(i)>R||Math.abs(j)>R)continue;
  const sx=Math.round((i+R)*cell),sy=Math.round((j+R)*cell);
  /* La del laberinto del lanzallamas va turquesa brillante y un
     poquito mas grande que las demas, sin exagerar. */
  if(turq){g.fillStyle='#063f3b';g.fillRect(sx-4,sy-4,8,8);g.fillStyle='#00e5d4';g.fillRect(sx-3,sy-3,6,6)}
  else if(guar){g.fillStyle='#2a4a14';g.fillRect(sx-3,sy-3,7,7);g.fillStyle='#8aff5e';g.fillRect(sx-2,sy-2,5,5)}
  else{g.fillStyle='#ffd75e';g.fillRect(sx-1,sy-1,3,3)}}
 /* Búnker en superficie: marcador acero con borde crema en su centro. */
 if(!inCave&&typeof bunker!=='undefined'&&bunker){const i=bunker.x+5-px,j=bunker.y+3-py;if(Math.abs(i)<=R&&Math.abs(j)<=R){const sx=Math.round((i+R+.5)*cell),sy=Math.round((j+R+.5)*cell);g.fillStyle='#efe0bd';g.fillRect(sx-6,sy-6,12,12);g.fillStyle='#565b61';g.fillRect(sx-5,sy-5,10,10);g.fillStyle='#efe0bd';g.fillRect(sx-1,sy+1,3,4)}}
 /* Minas como punto naranja con borde oscuro para que se lea sobre
    cualquier suelo: en cueva las de curMines y en superficie las de
    surfaceMines, de cualquier mineral. Si una mina se agota, su
    punto desaparece hasta que respawnee. */
 const _minasMapa=(inCave||inTestZone)?(typeof curMines!=='undefined'?curMines:[])
  :((typeof inBunker!=='undefined'&&inBunker)?[]:(typeof surfaceMines!=='undefined'?surfaceMines:[]));
 for(const m of _minasMapa){if(typeof mineResLeft==='function'&&mineResLeft(m).r<=0)continue;const i=Math.floor(m.x/T)-px,j=Math.floor(m.y/T)-py;if(Math.abs(i)>R||Math.abs(j)>R)continue;const _sx=(i+R+.5)*cell,_sy=(j+R+.5)*cell,_sr=Math.max(2.2,cell*.5);g.fillStyle='#5a2c08';g.beginPath();g.arc(_sx,_sy,_sr+1,0,7);g.fill();g.fillStyle='#ff8c1a';g.beginPath();g.arc(_sx,_sy,_sr,0,7);g.fill()}
 /* Colocables de la base (mesa/cama) como punto claro. */
 g.fillStyle='#e8d8b0';
 if(!inCave)for(const _arr of[(typeof placedWorkbenches!=='undefined'?placedWorkbenches:[]),(typeof placedBeds!=='undefined'?placedBeds:[]),(typeof placedFurnaces!=='undefined'?placedFurnaces:[]),(typeof placedKitchens!=='undefined'?placedKitchens:[])])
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


/* ===== MAPA GRANDE  =====
   Ventana grande con un margen pequeño a los lados y arriba para ver
   un poquito del juego detrás. El terreno se pinta con mmTileColor,
   el MISMO color exacto del minimapa, y se ve el terreno completo
   (el minimapa tampoco tapa el terreno; solo la banderita de
   referencia respeta lo explorado). Las
   construcciones del jugador van encima con su color: muros, puertas
   y baldosas ya salen en el terreno; mesa, horno, caja, cofre,
   bandera, fogata, cama, antorchas y meteoritos se marcan.
   Abrir el mapa PAUSA el juego de verdad (main.js no llama upd ni
   pad): zombis, reloj y hambre quedan congelados. La flechita del
   jugador apunta hacia donde mira su cabeza (aim), no hacia donde
   caminó. Ruedita acerca, arrastrar mueve, M/ESC/X cierran.
   Correcciones 2026-12-15: lo que sobra a los lados es mar
   (mismo color del agua del minimapa, no negro), la isla se estira
   en horizontal x1,5 para leerse como rectángulo 16:9 sin abusar,
   el acercamiento máximo es la mitad del de antes (zoom 7, no 14)
   y SIEMPRE se abre con el zoom lo más alejado (zoom 1, isla entera),
   aunque antes se hubiera acercado. Leyenda: Tú (flechita del
   minimapa), Tu base solo si hay bandera colocada (con varias, el
   color de la primera), Cuevas (cuadrado amarillo) y Minas
   (cuadrado naranja, solo las de superficie; los zombis no salen
   en este mapa, solo en el minimapa). */
let bigMapOpen=false,bigMapZoom=1,bigMapCX=0,bigMapCY=0,bigMapView=null;
let _bigMapVista=null; /* ultima posicion y zoom vistos en esta partida */
let _bigMapBase=null,_bigMapDrag=null,_bigMapBaseKey=null,_bigMapSafes=[];
/* Mar del mapa grande en UN solo tono continuo:
   el azul de dentro y el de fuera (lo que sobra a los lados) son el
   mismo, sin corte rectangular visible. El minimapa conserva su
   degradado por profundidad; en el mapa grande manda la continuidad. */
const BIGMAP_SEA='#1a5f9e'; /* azul vivo, uno solo dentro/fuera (2026-12-17) */
/* Mi mapa grande tardaba en abrir porque reconstruia la base entera
   en cada clic: 850x850 = 722.500 tiles, cada uno con su color
   calculado y un fillRect de 1x1. Ahora guardo la base en cache y
   solo la reconstruyo si el terreno cambio de verdad (huella de
   tiles + biomas + material de muros + pintura de pisos); las
   marcas vivas (jugador, minas, banderas, construcciones) se
   siguen dibujando en cada apertura. Y cuando toca construir,
   escribo los pixeles de una vez con ImageData y colores ya
   parseados, sin 722.500 cambios de fillStyle. Mismos colores. */
const _bigMapRGBCache={};
function _bigMapRGB(col){
 let v=_bigMapRGBCache[col];if(v)return v;
 if(col[0]==='#'){const n=parseInt(col.slice(1),16);v=[(n>>16)&255,(n>>8)&255,n&255]}
 else{const m=col.match(/\d+/g);v=[+m[0],+m[1],+m[2]]}
 _bigMapRGBCache[col]=v;return v}
function _bigMapSurf(){
 return ((inCave||(typeof inBunker!=='undefined'&&inBunker)||(typeof inTestZone!=='undefined'&&inTestZone))&&surfaceState)
  ?{M:surfaceState.M,MW:surfaceState.MW,MH:surfaceState.MH,BM:surfaceState.BM}
  :{M:M,MW:MW,MH:MH,BM:BM}}
function _bigMapKey(surf){
 let h=2166136261^surf.MW^Math.imul(surf.MH,40503);
 for(let ty=0;ty<surf.MH;ty++){const row=surf.M[ty];
  for(let tx=0;tx<surf.MW;tx++)h=Math.imul(h^(row[tx]+1),16777619)}
 if(surf.BM)for(let i=0;i<surf.BM.length;i++)h=Math.imul(h^(surf.BM[i]+31),16777619);
 if(typeof wallMat!=='undefined'&&wallMat)for(const k in wallMat){
  let s=0;const v=String(wallMat[k]);for(let i=0;i<v.length;i++)s+=v.charCodeAt(i)*(i+1);
  h=Math.imul(h^(s+k.length),16777619)}
 if(typeof floorPaint!=='undefined'&&floorPaint)for(const k in floorPaint)
  h=Math.imul(h^((+k)*7+(+floorPaint[k]||0)),16777619);
 return h>>>0}
function bigMapBuildBase(){
 const surf=_bigMapSurf();
 const key=_bigMapKey(surf);
 if(_bigMapBase&&_bigMapBaseKey===key&&_bigMapBase.width===surf.MW&&_bigMapBase.height===surf.MH)
  return _bigMapBase; /* terreno igual que la vez pasada: reuso mi base */
 const cv=document.createElement('canvas');cv.width=surf.MW;cv.height=surf.MH;
 const g=cv.getContext('2d');
 const img=g.createImageData(surf.MW,surf.MH),d=img.data;
 const safes=[];
 const _M=M,_MW=MW,_MH=MH,_BM=BM,_cave=inCave,_bunk=(typeof inBunker!=='undefined')?inBunker:false;
 try{M=surf.M;MW=surf.MW;MH=surf.MH;BM=surf.BM;inCave=false;if(typeof inBunker!=='undefined')inBunker=false;
  let o=0;
  for(let ty=0;ty<surf.MH;ty++){const row=surf.M[ty];
   for(let tx=0;tx<surf.MW;tx++){
    const t=row[tx];if(t===104)safes.push(tx,ty);
    const rgb=_bigMapRGB(t===19?BIGMAP_SEA:mmTileColor(tx,ty));
    d[o++]=rgb[0];d[o++]=rgb[1];d[o++]=rgb[2];d[o++]=255}}
 }finally{M=_M;MW=_MW;MH=_MH;BM=_BM;inCave=_cave;if(typeof inBunker!=='undefined')inBunker=_bunk}
 g.putImageData(img,0,0);
 _bigMapBase=cv;_bigMapBaseKey=key;_bigMapSafes=safes;return cv}
/* Leyenda inferior: Tú con la misma flechita del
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
 const mark=(tx,ty,w,h,col,inner,minPx)=>{
  const _min=(minPx||6)*dpr;
  const mw=Math.max(w*scaleX,_min),mh=Math.max(h*scaleY,_min);
  const cx=X(tx+w/2),cy=Y(ty+h/2);
  if(cx<-20||cy<-20||cx>W+20||cy>H+20)return;
  g.fillStyle='#2a1a0c';g.fillRect(cx-mw/2-1,cy-mh/2-1,mw+2,mh+2);
  g.fillStyle=col;g.fillRect(cx-mw/2,cy-mh/2,mw,mh);
  if(inner){g.fillStyle=inner;const iw=Math.max(2*dpr,mw*.4),ih=Math.max(2*dpr,mh*.4);
   g.fillRect(cx-iw/2,cy-ih/2,iw,ih)}};
 /* Escaleras y búnker, como en el minimapa. */
 if(typeof CAVES!=='undefined')for(const c of CAVES){
  const _turq1=typeof esEscaleraLaberinto==='function'&&esEscaleraLaberinto(c.l1[0],c.l1[1]);
  if(c.l1)mark(c.l1[0],c.l1[1],1,1,_turq1?'#00e5d4':c.guaranteed?'#8aff5e':'#ffd75e',null,_turq1?8:6);
  const _turq2=c.l2&&typeof esEscaleraLaberinto==='function'&&esEscaleraLaberinto(c.l2[0],c.l2[1]);
  if(c.l2)mark(c.l2[0],c.l2[1],1,1,_turq2?'#00e5d4':'#ffd75e',null,_turq2?8:6)}
 if(typeof bunker!=='undefined'&&bunker)mark(bunker.x,bunker.y,11,7,'#565b61','#efe0bd');
 /* Mi cabana con su forma 12x9; de lejos se agranda un poquito
    para que se lea el techo sin volverse un icono. */
 if(typeof armasState!=='undefined'&&armasState&&armasState.cabin){
  const c=armasState.cabin;
  let w=12*scaleX,h=9*scaleY;
  const minW=20*dpr;
  if(w<minW){h*=minW/w;w=minW}
  drawCabanaMapa(g,X(c.x+6)-w/2,Y(c.y+4.5)-h/2,w,h);
 }
 /* Cajas fuertes moradas de ruinas (tile 104), como en el minimapa:
    posiciones guardadas al construir la base, sin re-escanear los
    722.500 tiles en cada dibujo/zoom/arrastre. */
 for(let i=0;i<_bigMapSafes.length;i+=2)mark(_bigMapSafes[i],_bigMapSafes[i+1],1,1,'#c026ff')
 /* Minas de superficie de cualquier mineral en naranja, igual que en
    el minimapa; las de cueva no salen aqui porque este mapa es la
    superficie. Si una mina se agota, su marca desaparece hasta que
    respawnee. */
 if(typeof surfaceMines!=='undefined')for(const m of surfaceMines){
  if(typeof mineResLeft==='function'&&mineResLeft(m).r<=0)continue;
  mark(m.tx,m.ty,1,1,'#ff8c1a','#ffd166')}
 /* Construcciones colocadas por el jugador. */
 const arr={placedWorkbenches:(typeof placedWorkbenches!=='undefined'?placedWorkbenches:[]),
  placedFurnaces:(typeof placedFurnaces!=='undefined'?placedFurnaces:[]),
  placedKitchens:(typeof placedKitchens!=='undefined'?placedKitchens:[]),
  placedBeds:(typeof placedBeds!=='undefined'?placedBeds:[]),
  placedStorage:(typeof placedStorage!=='undefined'?placedStorage:[]),
  placedCampfires:(typeof placedCampfires!=='undefined'?placedCampfires:[]),
  placedTorches:(typeof placedTorches!=='undefined'?placedTorches:[]),
  placedMeteors:(typeof placedMeteors!=='undefined'?placedMeteors:[]),
  placedFlags:(typeof placedFlags!=='undefined'?placedFlags:[])};
 for(const o of arr.placedWorkbenches)mark(o.tx,o.ty,o.rot?1:2,o.rot?2:1,'#e8d8b0','#8a5f30');
 for(const o of arr.placedFurnaces)mark(o.tx,o.ty,2,1,'#565b61','#ff8c1a');
 for(const o of arr.placedKitchens)mark(o.tx,o.ty,2,1,'#e8d8b0','#c84a3a');
 for(const o of arr.placedBeds)mark(o.tx,o.ty,o.rot?1:2,o.rot?2:1,'#e8d8b0','#7aa85e');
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
 /* Los enemigos zombi no salen en el mapa grande: sus puntos rojos
    viven solo en el minimapa, en tiempo real. */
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
/* Mi cartelito del mapa grande muestra los botones que estoy usando:
   con mando conectado, los de Xbox; sin mando, teclado y mouse. */
function updateBigMapHint(){const el=$('bigMapHint');if(!el)return;
 const txt=(typeof PD!=='undefined'&&PD.connected)?'LT / RT: acercar o alejar<br>Stick izquierdo: mover<br>Stick derecho: cursor<br>A: CENTRAR \u00b7 B / R3: cerrar':'Ruedita: acercar<br>Arrastra: mover<br>CENTRAR: tu zona<br>M / ESC: cerrar';
 if(el.innerHTML!==txt)el.innerHTML=txt}
function openBigMap(){
 if(bigMapOpen||!P||st!=='play')return false;
 if(typeof anyOverlayOpen==='function'&&anyOverlayOpen())return false;
 if(typeof hideGameTooltips==='function')hideGameTooltips();
 ['mmRefQuit','mmBaseTip'].forEach(id=>{const el=$(id);if(el)el.style.display='none'});
 bigMapOpen=true;
 bigMapBuildBase(); /* base en cache; se reconstruye solo si el terreno cambio */
 /* Regreso a la ultima posicion y zoom que deje vistos en esta
    partida; la primera vez abro alejado y centrado como siempre. */
 const _clave=(typeof mapSeed!=='undefined'?mapSeed:0)+':'+(typeof gameMode!=='undefined'?gameMode:'');
 if(_bigMapVista&&_bigMapVista.clave===_clave){
  bigMapZoom=_bigMapVista.zoom;bigMapCX=_bigMapVista.cx;bigMapCY=_bigMapVista.cy;
 }else{
  bigMapZoom=1;bigMapCX=_bigMapBase.width/2-.5;bigMapCY=_bigMapBase.height/2-.5;
 }
 updateBigMapLegend(); /* Tu base solo con bandera; color de la primera */
 updateBigMapHint();
 const el=$('bigMap');if(el)el.hidden=false;
 if(typeof playAU==='function')playAU('mapaAbrir',.9); /* pergamino real */
 drawBigMap();return true}
function closeBigMap(){
 if(!bigMapOpen)return false;
 _bigMapVista={clave:(typeof mapSeed!=='undefined'?mapSeed:0)+':'+(typeof gameMode!=='undefined'?gameMode:''),zoom:bigMapZoom,cx:bigMapCX,cy:bigMapCY}; /* guardo donde deje la vista */
 bigMapOpen=false;_bigMapDrag=null;
 const el=$('bigMap');if(el)el.hidden=true;
 const w=$('wrap');if(w)w.focus();return true}
function toggleBigMap(){return bigMapOpen?closeBigMap():openBigMap()}
function centerBigMapOnPlayer(){if(!bigMapOpen||!P)return false;
 bigMapCX=Math.floor(P.x/T);bigMapCY=Math.floor(P.y/T);
 if(bigMapZoom<3)bigMapZoom=3; /* vista de la zona del personaje, no la isla entera */
 drawBigMap();return true}
{const cv=$('bigMapCv'),btn=$('mapBtn'),close=$('bigMapClose'),ov=$('bigMap'),centerBtn=$('bigMapCenter');
 if(centerBtn)centerBtn.addEventListener('click',e=>{e.stopPropagation();centerBigMapOnPlayer()});
 if(btn){btn.addEventListener('mousedown',e=>e.stopPropagation());
  btn.onclick=e=>{e.stopPropagation();
   /* Desde opciones/pausa mi icono sigue visible y clicable: cierro
      esas ventanas, vuelvo a jugar y abro el mapa. */
   if(st==='pause'){['options','controls','help','pause'].forEach(id=>{const el=$(id);if(el)el.hidden=true});st='play'}
   toggleBigMap()}}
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
   centerBigMapOnPlayer()});
 }
 addEventListener('resize',()=>{if(bigMapOpen)drawBigMap()});
}

/* ---------- METEORITO: cráter, roca y caída (2026-12-12) ----------
   Cráter en capa suelo (tierra destruida oscura con borde levantado y
   pedacitos esparcidos, todo determinista por la semilla de la roca);
   la roca principal se dibuja en orden de profundidad y queda para
   siempre. La caída usa la hoja Pixelbolt de explosión como estela de
   fuego detrás de la roca, entrando en el encuadre durante 2 s. */
function meteorRng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
/* Hueco del meteorito sin circulos duros: antes dibujaba tres elipses
   de borde neto y se notaban los anillos entre los dos tonos de tierra.
   Ahora preparo el crater una sola vez en un lienzo en cache: un
   degradado radial que funde el centro oscuro con el tono claro del
   borde y se apaga suave contra la hierba, mas manchas de ruido al
   azar que rompen el perimetro para que no se lea ningun circulo.
   Por fotograma solo pego la imagen ya hecha, asi no cuesta nada. */
const _craterCache=new Map();
function meteorCraterSpr(m){
 const key=m.seed+'_'+m.d;
 let spr=_craterCache.get(key);if(spr)return spr;
 const r=m.d*T/2,w=Math.ceil(r*3),h=Math.ceil(r*2);
 spr=document.createElement('canvas');spr.width=w;spr.height=h;
 const c=spr.getContext('2d'),rng=meteorRng(m.seed);
 c.translate(w/2,h/2);c.scale(1,.62);
 const g=c.createRadialGradient(0,0,r*.1,0,0,r*1.42);
 g.addColorStop(0,'rgba(24,17,11,.94)');
 g.addColorStop(.5,'rgba(38,28,18,.92)');
 g.addColorStop(.74,'rgba(62,46,30,.88)');
 g.addColorStop(.9,'rgba(62,46,30,.42)');
 g.addColorStop(1,'rgba(62,46,30,0)');
 c.fillStyle=g;c.beginPath();c.arc(0,0,r*1.42,0,7);c.fill();
 /* ruido interior: motas de los dos tonos repartidas al azar, sin
    seguir ningun anillo, para que la transicion se lea como tierra */
 for(let i=0;i<340;i++){const a=rng()*6.283,dd=r*Math.sqrt(rng())*1.34;
  const px=Math.cos(a)*dd,py=Math.sin(a)*dd,s=2+rng()*9;
  c.fillStyle=['rgba(24,17,11,','rgba(62,46,30,','rgba(90,70,50,','rgba(46,34,22,'][i%4]+(.04+rng()*.1)+')';
  c.beginPath();c.ellipse(px,py,s,s*.7,rng()*3,0,7);c.fill()}
 /* perimetro roto: manchas oscuras a radios desparejos que muerden el
    borde y lo mezclan con la hierba de alrededor */
 for(let i=0;i<240;i++){const a=rng()*6.283,dd=r*(1.08+rng()*.42);
  const px=Math.cos(a)*dd,py=Math.sin(a)*dd,s=2+rng()*8;
  c.fillStyle=['rgba(38,28,18,','rgba(62,46,30,','rgba(24,17,11,'][i%3]+(.03+rng()*.09)+')';
  c.beginPath();c.ellipse(px,py,s,s*.65,rng()*3,0,7);c.fill()}
 /* escombros y brasas de siempre, ahora dentro del lienzo en cache */
 for(let i=0;i<46;i++){const a=rng()*6.283,dd=r*(.95+rng()*.85),px=Math.cos(a)*dd,py=Math.sin(a)*dd,s=2+rng()*6;
  c.fillStyle=['#5a4632','#7a6248','#3e3226','#8a7460'][i%4];
  c.beginPath();c.moveTo(px-s,py);c.lineTo(px,py-s*.7);c.lineTo(px+s,py);c.lineTo(px,py+s*.55);c.closePath();c.fill()}
 for(let i=0;i<26;i++){const a=rng()*6.283,dd=r*(.4+rng()*.7),px=Math.cos(a)*dd,py=Math.sin(a)*dd;
  c.fillStyle='rgba(255,122,42,'+(.12+rng()*.2)+')';c.fillRect(px,py,3,2)}
 _craterCache.set(key,spr);return spr;
}
function drawMeteorCraters(cx,cy){if(typeof placedMeteors==='undefined'||inCave)return;
 for(const m of placedMeteors){const r=m.d*T/2,sx=m.x-cx,sy=m.y+r*.18-cy;
  if(sx<-r*2||sx>VW+r*2||sy<-r*2||sy>VH+r*2)continue;
  const spr=meteorCraterSpr(m);
  X.drawImage(spr,Math.round(sx-spr.width/2),Math.round(sy-spr.height/2))}}
function drawMeteorRock(m,cx,cy){const r=m.d*T/2,sx=m.x-cx,baseY=m.y+r*.55-cy;if(sx<-r*2||sx>VW+r*2||baseY<-r*2.4||baseY>VH+r*2)return;const rng=meteorRng(m.seed^0x51ab);const pts=[];const n=11;for(let i=0;i<n;i++){const a=Math.PI*(i/(n-1));const wob=.82+rng()*.3;pts.push([sx-Math.cos(a)*r*.84*wob,baseY-Math.sin(a)*r*1.28*wob])}X.save();X.fillStyle='rgba(0,0,0,.35)';X.beginPath();X.ellipse(sx,baseY+4,r*.98,r*.2,0,0,7);X.fill();X.beginPath();X.moveTo(sx-r*.95,baseY);for(const p of pts)X.lineTo(p[0],p[1]);X.lineTo(sx+r*.95,baseY);X.closePath();X.fillStyle='#4a4038';X.fill();X.clip();for(let i=0;i<26;i++){const px=sx+(rng()*2-1)*r*.9,py=baseY-rng()*r*1.05,s=r*(.1+rng()*.24);X.fillStyle=['#5d5044','#3a322a','#6e5f4e','#2e2822','#7a6a56'][i%5];X.beginPath();X.moveTo(px-s,py);X.lineTo(px,py-s*.8);X.lineTo(px+s,py+s*.2);X.lineTo(px-s*.2,py+s*.7);X.closePath();X.fill()}X.fillStyle='rgba(255,214,170,.20)';X.beginPath();X.ellipse(sx-r*.34,baseY-r*.78,r*.4,r*.26,-.5,0,7);X.fill();X.strokeStyle='rgba(255,110,36,.55)';X.lineWidth=2;for(let i=0;i<6;i++){let px=sx+(rng()*2-1)*r*.6,py=baseY-r*(.25+rng()*.6);X.beginPath();X.moveTo(px,py);for(let j=0;j<4;j++){px+=(rng()*2-1)*r*.16;py+=rng()*r*.14;X.lineTo(px,py)}X.stroke()}X.restore();X.save();X.strokeStyle='rgba(20,14,10,.8)';X.lineWidth=2;X.beginPath();X.moveTo(sx-r*.95,baseY);for(const p of pts)X.lineTo(p[0],p[1]);X.lineTo(sx+r*.95,baseY);X.stroke();X.restore()}
function drawMeteorFall(cx,cy){
 /* Corrección 2026-12-12 («la roca aparece por arriba y la bola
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
