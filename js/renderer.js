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
function burnFlameImg(){if(_burnFlameImg)return _burnFlameImg;if(typeof document==='undefined')return null;const im=new Image();im.src='data:image/webp;base64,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';_burnFlameImg=im;return im}
/* Charcos de lluvia (piloto Pixelbolt, 2026-12-11): cuerpo del charco
   en el suelo casi TRANSPARENTE (corrección de Stiven 22:02: nada de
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
   ORDEN DE DIBUJO (corrección 2026-12-12, orden de Stiven): dos
   pasadas. groundPass=true dibuja SOLO las hojas en el suelo (h=0),
   en capa de suelo ANTES que personaje/zombis: al pisarlas quedan
   bajo los pies. groundPass=false dibuja SOLO las del aire (h>0),
   DESPUÉS de las entidades: vuelan por encima del personaje. */
let _leafImg=null;
function leafImg(){if(_leafImg)return _leafImg;if(typeof document==='undefined')return null;const im=new Image();im.src='data:image/webp;base64,UklGRhQCAABXRUJQVlA4TAcCAAAvf8ALEHegNJKt5jeQSvjq918KNoPCZhSNKIokNYIfP2rtowINGDgjAAXRoDaSVYUqiOh/KMt+7C7B/AcQmJ9XMRhZRzD88xDtusDD1+PdZ48okFjmMgJcZ/vXKj+gxQ8OM+mONt2QNvkjY5Pmj7vNegG9BMJul+BXcMJmTUeS/0F2uIie3+/DdYrovyO3bSTJuXXPjFkL5hH0G5jQ/mBn6LmaxYuiGhZ9BCIcwIWddshVruvaRY+b17wg0hwUEUmHdCFnPOG5ZVlifXE5c0pEOj/DfN35GZstM+8RcAjXC86LvoitIxte4NkEC8JIOmABdIZaz9hoH2Mt9mlCE59KAg7gwo91pM9fOMe319rgnvwzjW99sNNvaVQsLUFQwaLWQYQDuLDT8rmqsbHRKnoaFxUvCBQHBUTSIV3IGY+2NJYQUaxW1oY3iEgtDjNfw+KwxZa52ELAIVwvOFfaAraObHhBi0WwwA+kAxZAp6/UsIX2MVZin0YV+N8BDuDCj1Wgtl84x7fXWuCe/DNNkvtgZ9LhGJaONK1iMTsgwgFc2JlLuMpxnFzR4zwaXpAaDkqJpEO6kPPwtsMpzXJonp4Lu0RkHgvM1/5YyLFlPnYQcAjXC86nzpStIxte0JEjWJCk0gELoDMxppBD+3hoxD7dGuJTTcABXPixSc3eC+f49tocuCe/yCEA';_leafImg=im;return im}
leafImg(); /* precarga */
/* Plantas de jungla IA (aprobadas por Stiven 2026-12-16): hoja
   plantas_jungla.png, 4 tipos x 3 variantes (celda 128x96, ancla en
   la base): 0 helecho tropical, 1 arbusto de hoja ancha, 2 brotes
   jóvenes, 3 enredadera y musgo. Cada mata elige tipo, variante,
   espejo, tamaño y tinte por hash de baldosa y se mece un poquito
   con el viento (giro + cizalla desde la base, más en brotes y
   helechos, casi nada en la enredadera rastrera). Tintes: 4 copias
   pre-renderizadas de la hoja (brillo/tono) para no repetir patrón. */
let _junglePlantImg=null,_junglePlantTints=null;
function junglePlantImg(){if(_junglePlantImg)return _junglePlantImg;if(typeof document==='undefined')return null;const im=new Image();im.src='data:image/webp;base64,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';_junglePlantImg=im;return im}
junglePlantImg(); /* precarga */
function junglePlantSheet(tone){
 const im=junglePlantImg();if(!im||!im.complete||!im.naturalWidth)return null;
 if(!_junglePlantTints){_junglePlantTints=[];
  const filtros=['none','brightness(1.14) saturate(1.08)','brightness(.84) hue-rotate(-9deg)','brightness(1.02) hue-rotate(11deg) saturate(.88)'];
  for(const f of filtros){const cv=document.createElement('canvas');cv.width=im.naturalWidth;cv.height=im.naturalHeight;
   const g=cv.getContext('2d');try{g.filter=f}catch(e){}g.drawImage(im,0,0);_junglePlantTints.push(cv)}}
 return _junglePlantTints[Math.min(3,Math.max(0,tone|0))];
}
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
function fogImg(){if(_fogImg)return _fogImg;if(typeof document==='undefined')return null;const im=new Image();im.src='data:image/webp;base64,UklGRjgcAABXRUJQVlA4TCwcAAAv/8E/ECegIG0DZv4F/wlR27YN4//v7cmiIG0Dpv4V74KCtA2YeZ7l7yIA8D+TnbQcxWA5kiTBkaR+gILhYBsMnKBAQImg+CcK6W4RiZ65ed1teET/bdG2HbZtJK0FZuR61oZwCUAkoKa/X3/957/+P/7n8XHd/vbuMxuiv5/7ur3bLP2GS+K26ct+b/f5Zn3Eff6sO0u30aCX/F7+ZPdtz73IWY8t1pb7Ws/XpN/ut1mk9Xs/6X7tu7Ptzp77eO25F3vVe7LTLM+RyndZ8jyT/uMT7uch7p1q77qfb3d23M8j2+7j7e4Xq8lmjuknZ7WaombXfUk8m+4j429L2wXuFuswVvMh6j33EXPtNet4y7VTIappN/vbnS23sLJi8TNuY2ex+n8Oubuuu1a8fdb68x2exuE8Xt5uM912J/d03HF3uu5z371Aj2QFRx5N11um0eq8b6JS+MXjcLhdrenSarenu96AnpvYmem5j+y5r223qO6JRLdwU7XeqvuGW9T5Lty3kZH65kdq+XXe0gh+K2KVgHuNBQPHR+0edEtqknTd58tclfvm7vP5Zn133Gsc1FixC3J709dvs9zf65n17kC7JVkjvZy29NDeWcb5aPsWsUyIvUYBON7RreO8u5frvmKRyi3jmLklF7X75u4363vetPfr5L7QvUwzFlx0nzLVWG55iBvHeR3Kx2NFDRcZpmWiIYaF+o6e2VRr6+QnasaGX08JwFKJa7X6BNyXDmTu1lwsuLhlkqF+c38PwGCkmcPd6+jwyv02JFG2Vh3ft2dmtR0cvekHJxELdkEulouaTWXnOoqL3DqMkfvQhie3uAwmsRHXG87uscqv2H6DCzrKSXbdWXMVca+jw2geYRHzn39rdCw4MgLIbMKP6pLH7flm+SCRyNGDA+6gG3MB8wBwU24G3N6JLToUA+4Xu+UnIOu4pyhgIkBNP3qUvpvaLTMWzXWEYEmfUYzzI+AU7a6ziNX0YsBcdOYJrdx4P+duC467oRu0WInbaMs97B75CcDtrMdxXg3yZ2n5F7FGWs76dW14G6fQvVIJwRL3ERiIRMGxsHGKeimJlcPAjd0YukfrfRRuYRUHOxFiiLBLPwTwQK+tRMlaf3bUakVjWbLsrGe3ouCPWqu7uyRXlAp10zhjsaxyc4R6scIVcYvEXCu2lTsWVJXhUfo+6/Q5OX70dmdVDCFFpBD1I+xahbu9IjARLIroPEMjYm4+qNtyrLmpi/Nwt7reytpdhrAsLGp0bvqRmoqfWlhTvws53guXkr3Z3X0HFxUrtxYFT2YRDE9KBmXYcUi9FQLRxOMMVyRHwxXr9f3UBgM1VcHyhodY0scAclft/ih6sTSKy3JD7qncBGm55Ojj1KSs9pIU9RRG5aZYwGTPe46AhM9865T0oL3+GqOk5IaNzi2wFysbHtxWWHCK4l7krBGs5a5dfJwUztTFIaMGJwcOVsYdgvJufLk0N1cUze6HxUDcUIukEZzlfsE80oNR5CZVP1PnWmNbBGtKd1ELOKn+0UKGDT0WycCksOoOxepYcli7K+Qg92C/lVCIy2C93cU8InVwSkcjmOquXPfSzQw6/ILCBxqLCf7m4FEP5JixAoLE7jE4nege1HrcKOYhUxbu2Og41F06G7GtXVIMvMw9DcTsuO/kEFSpzvuGC9tZgxqKob3M85C6IHbZcZCr+MnUue27/bjq/fJgWczoIK9Tn6TBUJb1RDM66ysHBmNCTgeDpUxLpReVu45ZtsaRL3+b/5mOe9puOXruaZppn9UxOse9iOEkhQxergZ20ZqyyhH0Q2o93u4nzkPBWTl2iuUWhgWpdh4NuASx6Pd4qoBTD0uOFx7MciIi7rfI2QjFGOLRkmGuQ93DbgxKGvOIhutdRI5a2C9uuzGFp3/MDAYDBqKj/gkeVHDyRJ+DmuEipStLEndDqkZdLukcaxe8/MskxS8e99pdSQIv54Ed/4v6lkNn8tALjRYOg9w0frEI6TzQRZJQ0fyxspv1cpcU+jL3NOiuclkNTA/pN+xAx/pziDRmo0jk4UUdW0jtBGDVwOXuzrwiRRULl1OMUP7abLh/DbntpJhobrTAZu180FwnM73MKn0Zui12q5A/R/LE5RghVrl1Fs+BK5fntuue0l0XQwPhQ44vmXfUsbLLUH4lB1oa+g0L5swll5GlISv3AdcZiuLAfs3dh6uGxzWAFxcSrN61G4qeu+6XIJrinvJzh10htKsNAxelViih3Y21runHL/SxezJ2mWrUxUfr2BS1+j0f0jwWcJkLYp8ql5br5bZ5S+EqTxutFx89+sstE4dJKFRw/XHmUAC+rFmEC81y1ZDOc3CPoMeuOUIwD3Pr9T93+yQ07Lb4B3Ob4NXFyl286ifNFXIX8xBh621HKV5QWB5s3YAcJTj+UULblW5TyGUvRWmbQlj11rSxMZjoAjfEktwef3nALDVYr0Pd82q59Qqpuet5jJDcLQ2XYqCx+w9Z6TgDP6BYrls44jpn/LpTCrcnE+5jYJ+VyC2gSOU4ty33qriydc7iFecbVXClMiG3rVpRt1+IpppptfWNy1VfeL4ii358aUfi56n3RXIPz2/pn+ryDsHdA+6lpauCS1a4pV0gUljxRO4ZUa5XTwPugSUFgYmxdHfFG2f3seKxVbjcfwT3ORauK9TkeK/wvLy5NCR2B1ELC671Rrez5U4Oicxr9RSvZ8f9tL4GejSocJT1eg8d1pO8dWP3dyt3siZRNdxY17t4V9kugvstzLf7X/+f838wvnfgx+G/s/vP3/f/Kfif7L59ZN/+baNZ3bTrntl0z5/q9ptyH9m3P/lh9+y6zx935/w59+1D+/bzLvbduf2U+7Xtfom7H6tsuwfcP7xvPzm77uc1H3HPjnuWe3bcT3On/b6ZewOmy05+2337eR3bblhj0HV7xTa+t+Dw1U3TTBW5Z899dd26UsS3DLb3jesKou6D3LPtnqubimO74qZK2m6u+Nl3i67barwELbf6YeuKxbXnjrnnI+5bt+KvXt+X3r71Mla+xmnLfbD79EEENpJYMFoP32dS7fsPvq/iOu4WnC13IOvofuIid3Sjq+m+4XHffZTuKzAKhNZ5Nfbtz1qv8/R1Xscj6IZlPLhOrHDfZBZww3VmhXstEvJjx30DN2002nArnILvE9BT3C90B3t627fvy7jGD74yaY3k9b59eIA7cfcklXt0KlK4od4Lrm5JTeFe2pzoTsNti9TMjQvRYHHZnOoOunNwRyydfLEOWBpOv4tgZnTf/otd4Ba4uxGG7swl7sLVcWfPnW13lvtRu2Wao+osV8hNAw3s28dlvGNjh68z1oVfvMy3GKj67rNys8sHEqr4T7r1fa3XIat7Dvlf5gq7ZelvAvv2y206q8FwGW+VS3TnyA+451G7JTZ8EOqO2wYqe+MMXrmv0l3k0gYaWxHszVa0m6VKZFM3KwxUH3EbosiVxtbdjWLMLSqvRNsNFW+4h91FxY96nnE9fVsebORaC3sDKUqj3bUlP+WWNai1m4eJK+b+LtxiNPej446uK7WQfZu8cCfqns6+c1/X67laj18z/n9ILd3atw/u+Yh7sefedk+y686k7w4MM3Qs3JFtES03DvPacNBs1UY+L+rctN3/fMD9D7ghlhvuB7sfG+7pvm+Fi46w73i1RL1v/5dv1AAJLNwuirzbvfgemOfn3L/cTUlx93ffPU031otCXrkd1nrfzmqeAdsyXULN5s2ovQq0e9s9s+cG13I/0L0UH3OPup/VPMMU7E7DPQPukxsitE3LJdJqhauI1efdFkuRe71Ll76Mkl13MY7su70Ad2vflzUbtFT1NQ7eL3jxnua13Xbil/MQcA2403HPR9zj79u2m3PZLEK58WYqGnpmWsGA4p6O22WNejT6jeePuPG5PibV7iH3fMB9wZn6XTZT0+ENT7mhhiSnNb2d6KV7CrcHccMNA03hHnOfHfc03FvvK7Sbj/PeMK2OmtvxlxU/7z6f7pgi1/2BBnK/5Z59N7pk2KCG42kCDfvVOPTgmMmwwQ1/FOc5usH1KAtVo7v+moCee1ru74+460K7bW04zkmx8Zu68aldpTt9tyetzOVyS2y23Pc995e527lH96A7VG+aJ8x4x81uzknH9fiE+0Gupvsx2/XedH+h+3vPzR1jGsUv7weKEz+iKPqJchzX3HzIPW23s6btDrvHJNvuNNwz7lZ4p8CexqfpisAiETae1is3+27slhpu7jfAPeSuJ6KHwkHWdT8Kd/GLR/FBBl6GhqSJ+ua+fVNou/fc+h7Vuandq9+o3NW3oDRy4xR2p+kOvgnoRvix3Ff9tQ/eVLv79q0NX323GYrcfNadsFvlZRSTze8dEMSr4bYDuE9sd85ad98+t2XWvv8Nt8qfmfq8h2RsumPu+YD7HdyuexmuptsvlM0VbHdolhftQqYLRdavVPv22+6wm9q96X53XG33isU03AR3d/bceBmS3K8Rlbqfq4uBYR6/d0Q27ZfXeX1n92o62fdfuKdwZ9+9bjRIbtrudNzgsbuWW+4hd8pcPtG9Bu5MEap1oZf27cuJW8P0pq8sTWF3yK2NXrvTcK+BA2DongTdNSzrfVF3jkfllrh+xh1x8758jUO5b59GljT27Zsbcvsc3UK+Gly/ybrrDrnzpHmCws2dNNyBDfCqOvVQuGflnd1H2P1Ut9ylErc0jPbT2h4zdrf7tlp24md+uW9fbjTSZWPr599wcM9qWbmroMkA96X3EeM3OlU1o+6UbumjPLbiHrnRSO6oW3syXO9wY3fk3TX3uVxj7qfE/P6tNxGKffs3vZFqsVze50FfHAA3qhf69ZR3rHJHXVfWPMTuC8BqhbNwJ/fVIsslD3HrjUYx6dvD7inderb03QpfkVSNuP/6z3/9f/wv5OM2f3v31vcG/C3cP71v/zab7vnz3ZM+bNt9Ru4t7+/bP/M7u3Mu91a9PuLOj7mvRLYZfmDffjbc2f7igg+55/d1T7Lpfuqz0XDVNtFr8rXhOvbc2XZfUXf/mwk+5L723Wm7A9v02vv241v4pp2Kwt1z+X7Ebrt/zJ23ux9LW/U0y92C27KYhrvYR5rJOvdbLti3323Vyt12zUzfncLddNkewn7uyf3Vc9vymOnu28/uvn1pVF1CxO4bxVJdG26JFbgbVb+5a8OdXfeQ61003DeteMp9+xfHqrdvv3IlW26AXfggl64EabhruK/BaTwa7incEbfANLiditePet9+evv2RwTr+MB9+4q9DbgXfN8dXScUcn/F3Zrrpnso1knbfbOKF+eNm6BTMjfOA2Df/hz9ffvRLvvwdWr3yg2uBW+5Rwler8XieYq5L4cfhRu+2yIWe3aPzXM8VuoOuSPuSX1eQE/gbTT6D8FCwdeKkwzhsG8/oJo03em61YVwz624wO0VTwr3G4QucBPc3NZricrcOk0Zc8vR17HxQGLvK/+L2yOrQ30aYfv2aZ1fem6NBbslCZe4C/ibBz0NuaOxWix1f6k77E7tHnJbbEPuXOA+1eVu6Glw337qffvPYt9+sZDUTvTK/ajclsrAZOFBMHO/YD1qtFsLun0WYRU7OPjYU8WyDcGPuCWxonL3goMbehJYKmyNAktJ7cEugAUGInfrQt99d/bcgzClDrpzYPDVTTUrghlzS09oS1ohluSmYWI1Umcdv48Cqzd4zVT7fvQfWhafpxQwqcos1+NQdxlLHwdgSbCNathvDUxz3u7aBfMkc2tu2W1wZYkb4aF9+zpPKI+Loq636h7bB1Ds+7dxytzvY+m2UeQAdxFLGAZ8UbIcS7fH8u0u4QcNlAe6U7jHY+2TzXDuV6MdkJLVqlVRnMXd7x0IuqexD4SHAQ1x5QYXpLx0vyp3VQDcv6mqkXutq01UNMRFsZohvGun3LiJZ3HDFcstu1O7aRg4DF65zWUvVsEWibtz1PD4PEddpizdmjR2FUXRjnZESHGaxhW2rXus22Lmo3TLzyGGGCt0hyu26S4r5p+Cijem4X6Qu4TbLA6b6V4Uer5XivC+/dFuHGE9d6YIdvEo+oFGsD34bTfkdt+d7onxVY4TetiAUG5g339WLApmY6N6O8bgfnSCXUHqGHJuynkyuKqkpu+2br6fG2mmOoalO/fK1XA3XJ3c94u6n6lzY5Om9IO9jnuu1r7/RmxqR/29B4/S+WH3VY8zdT1artr94Jh9xsHvm/cj+98b8KuZw6+zztWmYzwG5H42nKkdu+7SqTWtHfU4iu32qPftP7r9RPN7AdRddkzbjgeO+zrs1R3TtoPdt6uMVRm0hkMrXha/2jk56kPdjO9273XzjdzU7Y7u4wNulMHMg9zMpG2pn3DLTOfd7uW+/e1Cg1Tkhrd1dsaJ7kT2c+5GYUHCeWvB8npVzKY7q5R9v7gvPH5eh5qxE6xebnhj+gfci5LPuYtglhNZ3JdYuLVmoCR3OZGVothYrs2WFJu02+dxtN9o7AvedXvNUrjnH86FqKAbqdxWM3nyvLlyH+RO4dbPLu4+n81mfbcVtnH3c8TSab+/564+aALFQiEfO+/ZcT9LN1kOdafh9vfG3I1fe7L76n5OzLEQ2kStffsRgtx3StJ0P8Q9U0xEQx8kVaC5Kd1eNb9o0XLHBPq5Y9O94Bvuetwvm+3SCw31vv2hffvFxNWj5tmRi33Vy97w5rbPHS23yOAyVMOdqNsmri13zI2upHbLvL1uVssOXCbc2LcvSxNazerPKS4DoXukVurmfsyqxe4Uwwi4A+703MPudNxjbnncG/v2Z3DffuO8fup1Pttc/Gw0uzzNXfYr3t5jbs9N7Za4zHJrrvbcAmP38mrF14Xm4mCuN1zdZW68ucfvAySNfkFA+nu32k1X90ZluX3A/eJcUFzIXVTMXeQWWMc95q4OK+56Orgb2jUTaWr8O4bluunHemvXYt/+O1J8HyoZ7WnMbRf5v/Ks3JPonQR3G5xuVLpb7lh8YcUTha/eRt1w2RrcT3BrxeE205ttbuluRHfiwS7bXZFm83s0Q9cF5fka37cf2bfvwUH3LPetdMs4Yxf+Zm6FW76ZwN2+XEQrvtzay0lklvta7i903wQOv3El7F7wA8YZdsfc0jN813+fiChJrgt7Hz6Nffvu1iZn96k6uyW54N5ZDLGG4AfBl9vNdltBK/56lu56ocRlcJRpxdU9/2H3v/5/78D/Tfjegf/yXxtwbbl/fN/+x9h/vDv77t923/7oLsC22257Tfbd+X3d+YDbvjd+o0H1vmS23PMB9/mbu8/PuLf27a9yo2X8vvSue7X7D7pny33bd9+SLfdt231me9/+RJeE7Lqz517B2Kp3nltuiVRmNtwXuLssq1L6ueR9+81mf9nikE33bLg9VsdGrPbcN43lTd1t1xFLbj/W2am37tTTdTttl27hmq+9jf/Td0Msp3tcud1ySyp33KcebR1D8wiLU9pn5Yv/3vjTSoU/+2e1q9/uDdeqXPfn7L5aLohl0y2h3HS/YHUVtMVMuNco/t75jWYnV9cddJ+tXmnbfUHFht21ayWL3Vit93HDnctU6+Tp7tuXvTy6iMvO3PC+fd8J2tj3z7HyNWDKSW7kxlhTFhfNXVXuvz7qtmP/v5vg5sdGu69O2Ndx2VIxLLyHhoViBqPco1vh4I67T3BTLKs8zMnHfr2vLbcep+UOuulR9sS38X/IFobr4syFsbEaUqWr+HweoHB1hxZ2q3u+Rt1QMV1o1nZ7rmOLU7Wy4S8OWC50XyG3HNltYquTnFXu9oc11SVf3rBiVSzkO7Oi8vZcuG8/uoyQ5wnq9l7lTm7pCkSceCqNxSOFqs5ckGtbzVa4rV7sPmnBm70DldtcicHcJYX3JLbmL6EvfpjRg47iPpKPHeXgqXF3fNAQd8A9y2wzgTlopSPOI8jNOwtMIyr6m6xCcPWscbezIZd2WGJ0I6voiH0yMLb1xFaiWpB8JB9aSJpYbMx9TfnFD9F2n5nKHdsW4m7FDH1xBCTT3wpbEsssd58mmwG2yw5yD7kH3doR0zBhCN63j9OMGTvW3ztBMuuWAu4L3aAo3Cyrg61JrdzU78XeN5yncKzMPVNUy2Nr7lODBv30VPu2ntiLS+MVLvkz9/PUq5h7JQHhUKD74poRHN2DLP2JLSSW06Z2d/67CdA9dFS39QNwmpbrxF+Bblx6gUYBDX2AO5Xb4BIcR9RuWxZMFYu7x6zmVpipUs4zyB10p2IJjPotbCftXup9PsUwkEldgAvcrX0+kGxVUuHjiL0eD3YKt6pQYevQqyO5He7vVCiYqfqtqh9If5+XrSzXEPK+9xsMM+Ru7QOq3CDTaaAFf2SmwLm2sCYwEfZYsdvHGVM23HEY12GpZnQaVm3cKPf5AEX7cWlWexTupOkmOLrzPVBc3BEcvY3iNE9wN457Ps/AEwddKfah0XlD/ZaOMymKeuOnN1NSNutYbpvuzj5CcwfcXEyY2XZDcMBN00xzs8sP/FfhKYZFjc1q5m7hOeB9GxSLxH7yPoPLmJb7FD1X9nLptuAWMe+5D3Jryu8w5/F/1XABj7uDbq+HzZtXbMqYNWLTieHW94YsOcem5ypeltzvuDH4tSNDwxb1MxuOpHLLrzX2bVqzVo62a3zfUhrdVOksu6GGO5ULHBz8OlfJu6B5iMxkK2jDWeRQX662bdbn/VEG0ZuVil43X7rTGMfQ/SpiVsLLfqTjvpIqZkVQyR12q3RR1nnLsdouBocha7fK3S0C7qrZ/WXsZaoDDFTGmEZu4GNs6baiGqjq4rDvHfr0vn0fJlbZ6LfSfLmV7GWU743giqccOOqBqjGOeOFscNXudJKd1svBVjEFzBMgCDhR9X6jdOcD7tyl/Dq33DzRKNwjbti3Trm0mpqc3SmCDG7rN7b27b/q3PDnkFU0XUtF7lSuicmOVTRypaxqotlz6755+yBcu5MUE9Xv1C5xw3nP07yxpqdN+jvt7hOXwj3ovsrcFJ9k30XbLTUrPoc03TRtrdz0xGlpzz3FeQ9J0XNVP+Zhs2JTqsDnnYXb4O5mF8Pc/Wq75UOrVzyFe8Btlyw6bpcNfCwhd8C9clMMHHiAiwY4j2/t++fgUlTG3TAvYLfKZy793AjTgsIddcMB3Ze79ZKpFGG3yYcuQ2lH1nDPreq36bO5CC4f1/v79scuI++5BV65L1WJ2ysecF8un6uAw0fLucbdcJl7Nv+7CdJxR9xw3ifp7duvOnZ1aRiuFLcpyK1hERlcJ6zdqdxht8OxiEWTXcnNLzu13FE3HQB2qUvd1vFLo+hvw6VaabWb5Qa7bb36p80OuQm7qwvB9Txggd8ucttHwaRy+3EOPEAYY+403fDG8SE9t/T8fFmA/vvC7D4CzDOOewy2epsrwavG1Z9FXLijbu2t9GKxFR6co3BLbeA+ROX2OxVn4aaBZrEbbkGr+7a0Ubcnh875JHyr5otuA00eOpS870Spiu4zUpcCbrnXxPeR5oi4dUkQ3OfUaIB7rMLinrg7WnGPO9U7/sejcMvl6IY7icXdK17cieON/7hvX13vtFmzKmZOvBHdc4dYptK+7ESVVKzhPpXD6wTcvcDmRlZspKrcZbUUoHHXYgA=';_fogImg=im;return im}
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
const _torchImg=(typeof Image!=='undefined')?(()=>{const im=new Image();im.src='data:image/webp;base64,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';return im})():null;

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
  const thr=kind==='reed'?.52:kind==='dry'?.72:kind==='dune'?.68:kind==='rad'?(ri>.75?.62:.5):kind==='radtrans'?.48:bm===3?.40:bm===4?.5:.55;
  if(p>=thr&&patch>.32){
   const n=(kind==='dry'||kind==='dune'||kind==='rad')?(p>thr+.22?2:1):(p>thr+.25?3:2);
   const prMax=kind==='reed'?.55:kind==='dry'?.35:kind==='dune'?.45:kind==='rad'?(ri>.75?.42:.62):kind==='radtrans'?.78:bm===3?.72:.8; /* jungla: plantas grandes, algo menos densas */
   for(let k=0;k<n;k++){
    const pr=hsU(tx,ty,930+k*7);if(pr>prMax)continue;
    const wx=tx*T+4+hsU(tx,ty,920+k*7)*24,wy=ty*T+13+hsU(tx,ty,921+k*7)*16;
    if(typeof waterPx==='function'&&(waterPx(wx,wy)||waterPx(wx,wy+5)))continue;
    let pal=kind==='reed'?TG_REED:kind==='dry'?TG_DRY:kind==='dune'?TG_DUNE:kind==='rad'?TG_RAD:kind==='radtrans'?(ri>.35?TG_RADTRANS:TG_MEADOW):bm===3?TG_JUNGLE:bm===4?TG_FOREST:TG_MEADOW;
    let form='blades';
    if(kind==='reed')form='reed';
    else if(kind==='dry'||kind==='dune'||kind==='rad'||kind==='radtrans')form=hsU(tx,ty,950+k*7)<.55?'dry':'blades';
    else if(bm===3){const jv=hsU(tx,ty,950+k*7);form=jv<.34?'jfern':jv<.64?'jbroad':jv<.86?'jsprout':'jvine'} /* selva IA: helecho, hoja ancha, brotes, enredadera */
    else{const fv=hsU(tx,ty,950+k*7);form=fv<.34?'blades':fv<.56?'tall':fv<.74?'short':fv<.94?'fan':'flower'} /* pradera/bosque: 5 formas */
    if(kind==='grass'&&bm===0){
     const nearCoast=(MAPN>600&&coastField)?(coastField[ty*MW+tx]<=coastSandField[ty*MW+tx]+1.4)
      :(()=>{const dx=wx-islandCX,dy=wy-islandCY;return Math.hypot(dx,dy)>=islandR(Math.atan2(dy,dx))-sandW(Math.atan2(dy,dx))-46})();
     if(nearCoast){pal=TG_DUNE;form='dry'}}
    const _fpal=bm===3?['#e87aa0','#f0f0f0','#d9b13b']:bm===4?['#f0f0f0','#b06ac0','#d9b13b']:['#f0f0f0','#d9b13b','#e87aa0'];list.push({fcol:_fpal[Math.min(2,(vnoise(tx/11,ty/11,4718)*3)|0)],x:wx,y:wy,h:pal.h*(.7+hsU(tx,ty,922+k*7)*.6),pal:pal,ph:hsU(tx,ty,923+k*7)*6.283,seed:tx*131+ty*17+k,form:form,flip:hsU(tx,ty,951+k*7)<.5?-1:1,tone:hsU(tx,ty,952+k*7),variant:Math.min(2,(hsU(tx,ty,953+k*7)*3)|0),scale:.78+hsU(tx,ty,954+k*7)*.5});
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
   u.x=f.x;u.y=f.y;u.h=f.h*(1-_ff*.35);u.pal=f.pal; /* sin hierbas blancas cuando nieva (orden 2026-12-12): la mata conserva su color, nunca pálida */u.ph=f.ph;u.bend=bend;u.alpha=1-_ff*.72;u.gust=gust;u.t=t;u.seed=f.seed;u.form=f.form;u.flip=f.flip;u.tone=f.tone;u.fcol=f.fcol;u.variant=f.variant||0;u.scale=f.scale||1;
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
 /* Plantas IA de jungla: sprite con balanceo desde la base. Si la
    hoja aún no cargó, cae a la forma por código equivalente. */
 if(form==='jfern'||form==='jbroad'||form==='jsprout'||form==='jvine'){
  const sheet=junglePlantSheet((u.tone||0)*4);
  if(sheet){
   const col=form==='jfern'?0:form==='jbroad'?1:form==='jsprout'?2:3;
   const baseW=form==='jfern'?46:form==='jbroad'?38:form==='jsprout'?20:50;
   const w=baseW*(u.scale||1),h=w*96/128;
   const mecida=form==='jvine'?.25:form==='jbroad'?.55:1; /* la rastrera casi no se mece */
   X.globalAlpha=u.alpha;X.imageSmoothingEnabled=false;
   X.fillStyle='rgba(18,26,14,0.20)';X.beginPath();X.ellipse(x,y,w*.28,w*.08,0,0,6.283);X.fill();
   X.save();X.translate(x+sway*.35*mecida,y);
   X.transform(1,0,sway*.006*mecida,1,0,0); /* cizalla: la punta se mueve, la base no */
   X.rotate(sway*.008*mecida);X.scale(flip,1);
   X.drawImage(sheet,col*128,(u.variant||0)*96,128,96,-w/2,-h,w,h);
   X.restore();X.globalAlpha=1;return;
  }
  u.form=form==='jfern'?'fern':'broad'; /* respaldo por código */
 }
 /* formas por bioma (2026-12-12): helecho, hoja ancha, junco con
    espiga, seca/duna fina, flor; el resto, briznas de alturas varias */
 if(form==='fern'||form==='broad'||form==='reed'||form==='flower'||form==='jfern'||form==='jbroad'||form==='jsprout'||form==='jvine'){
  X.globalAlpha=u.alpha;X.lineCap='round';
  X.fillStyle='rgba(18,26,14,0.35)';X.beginPath();X.ellipse(x,y,7,2.5,0,0,6.283);X.fill();
  if(form==='fern'||form==='jfern'||form==='jsprout'||form==='jvine'){X.strokeStyle=u.pal.m;X.lineWidth=2;X.beginPath();
   for(let b=0;b<5;b++){const dir=(b-2)*flip,hh=u.h*(1-Math.abs(b-2)*.16);X.moveTo(x,y);X.quadraticCurveTo(x+dir*3+sway*.3,y-hh*.7,x+dir*6+sway,y-hh)}
   X.stroke();X.strokeStyle=u.pal.t;X.lineWidth=1;X.beginPath();
   for(let b=0;b<5;b++){const dir=(b-2)*flip,hh=u.h*(1-Math.abs(b-2)*.16);for(let s=1;s<=3;s++){const px=x+dir*6*s/4+sway*s/4,py=y-hh*s/4;X.moveTo(px,py);X.lineTo(px+flip*3,py-2)}}
   X.stroke()}
  else if(form==='broad'||form==='jbroad'){for(let b=0;b<4;b++){const dir=(b-1.5)*flip,lx=x+dir*3.4+sway*.5,ly=y-u.h*.55-((u.seed+b*7)%5);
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
function centerBigMapOnPlayer(){if(!bigMapOpen||!P)return false;
 bigMapCX=Math.floor(P.x/T);bigMapCY=Math.floor(P.y/T);
 if(bigMapZoom<3)bigMapZoom=3; /* vista de la zona del personaje, no la isla entera */
 drawBigMap();return true}
{const cv=$('bigMapCv'),btn=$('mapBtn'),close=$('bigMapClose'),ov=$('bigMap'),centerBtn=$('bigMapCenter');
 if(centerBtn)centerBtn.addEventListener('click',e=>{e.stopPropagation();centerBigMapOnPlayer()});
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
   centerBigMapOnPlayer()});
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
