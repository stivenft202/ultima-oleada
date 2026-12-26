/* armaduras.js — Mis cascos y pecheras por mineral, mi casco
   militar y mi yunque. Los cascos me bajan el daño de explosivos
   (el militar también el de armas de fuego) y las pecheras el daño
   cuerpo a cuerpo. Sin durabilidad: no se gastan nunca, y al morir
   quedan equipados. El carbón no entra: no tengo barra de carbón,
   es solo combustible del horno. */
const ARMADURA_MINERALES=[
 /* id, nombre, barra, color, luz, sombra, adorno */
 ['Cobre','COBRE','barraCobre','#c87533','#eda25e','#7a3f16','remaches'],
 ['Hierro','HIERRO','barraHierro','#9aa4ae','#cfd8e2','#565e68','cresta'],
 ['Plata','PLATA','barraPlata','#d8e2ec','#ffffff','#8fa3b8','filo'],
 ['Acero','ACERO','barraAcero','#6e87a0','#a9c2d8','#35485c','placas'],
 ['Oro','ORO','barraOro','#e8b13a','#ffe27a','#9a6a12','corona'],
 ['Cristal','CRISTAL','barraCristal','#7fd4e8','#d8fbff','#2e7f9e','facetas'],
 ['Obsidiana','OBSIDIANA','barraObsidiana','#3a2a52','#7a5aa8','#171021','cuernos'],
];
/* Reducción creciente con el mineral: casco desde 7 % (+2 por
   mineral) y pechera desde 10 % (+3 por mineral). Las barras bajan
   un poco con los minerales raros porque cada barra suya cuesta
   más menas y carbón en el horno; la pechera de cobre pide 7.
   Mis pecheras también llevan rollos de tela por dentro:
   cobre, hierro y plata x4, acero x5 y oro, cristal y
   obsidiana x6. */
const ARMADURAS={};
ARMADURA_MINERALES.forEach((m,i)=>{
 ARMADURAS['casco'+m[0]]={tipo:'casco',mineral:m[1],barra:m[2],col:m[3],luz:m[4],sombra:m[5],adorno:m[6],
  red:7+i*2,llama:1+i,barras:[5,5,4,4,4,3,3][i],n:'CASCO DE '+m[1]};
 ARMADURAS['pechera'+m[0]]={tipo:'pechera',mineral:m[1],barra:m[2],col:m[3],luz:m[4],sombra:m[5],adorno:m[6],
  red:10+i*3,llama:2+i,barras:[7,7,6,6,5,5,4][i],tela:[4,4,4,5,6,6,6][i],n:'PECHERA DE '+m[1]};
});
/* Mi casco militar no se fabrica: sale de contenedores y del
   zombi militar, junto a su ametralladora. */
ARMADURAS.cascoMilitar={tipo:'casco',mineral:'MILITAR',barra:null,col:'#5c5d3a',luz:'#8f905e',
 sombra:'#2e2f1a',adorno:'militar',red:15,llama:5,fuegoArma:true,n:'CASCO MILITAR'};
const ARMADURA_IDS=Object.keys(ARMADURAS);
const CASCO_IDS=ARMADURA_IDS.filter(id=>ARMADURAS[id].tipo==='casco');
const PECHERA_IDS=ARMADURA_IDS.filter(id=>ARMADURAS[id].tipo==='pechera');
let eqCasco=null,eqPechera=null;
function esArmadura(id){return !!ARMADURAS[id]}
function descArmadura(id){const a=ARMADURAS[id];if(!a)return'';
 if(a.tipo==='casco')return '-'+a.red+'% explosivos'+
  (a.fuegoArma?'/fuego':'')+' · -'+a.llama+'% llamas';
 return '-'+a.red+'% cuerpo a cuerpo · -'+a.llama+'% llamas'}
/* Factores que multiplican el daño que recibo. Van aparte del
   chaleco antibalas de siempre (P.arm), que sigue como estaba. */
function factorCasco(tipo){const a=eqCasco&&ARMADURAS[eqCasco];if(!a)return 1;
 if(tipo==='explosivo')return 1-a.red/100;
 if(tipo==='fuegoArma'&&a.fuegoArma)return 1-a.red/100;
 return 1}
function factorPechera(){const a=eqPechera&&ARMADURAS[eqPechera];
 return a?1-a.red/100:1}
/* Contra mi llama, casco y pechera me protegen apenas un poquito,
   segun su valor: se multiplican entre si y nunca me hacen inmune. */
function factorLlama(){let f=1;
 const c=eqCasco&&ARMADURAS[eqCasco],p=eqPechera&&ARMADURAS[eqPechera];
 if(c)f*=1-c.llama/100;
 if(p)f*=1-p.llama/100;
 return f}
function equiparArmadura(id){const a=ARMADURAS[id];if(!a)return false;
 if(typeof respaldoDios==='function'&&!respaldoDios(id,1)){
  if(typeof sErr==='function')sErr();
  if(typeof toast==='function')toast('Inventario lleno');
  return false}
 if(a.tipo==='casco')eqCasco=id;
 else{eqPechera=id;eqArmor=false} /* la pechera va en la ranura del chaleco */
 if(typeof syncInv==='function')syncInv();
 if(typeof sEquip==='function')sEquip();
 if(typeof toast==='function')toast(a.n+' equipado');
 return true}
function desequiparArmadura(id){let cambio=false;
 if(eqCasco===id){eqCasco=null;cambio=true}
 if(eqPechera===id){eqPechera=null;cambio=true}
 if(cambio&&typeof syncInv==='function')syncInv();
 return cambio}


/* Mis aspectos nuevos de casco, pechera y chaleco: recortes
   frontales transparentes en assets/images/armaduras/. El interior
   oscuro de cada casco va transparente para que se me vea la cara
   al llevarlo puesto; el icono de inventario conserva el interior. */
const ARMADURA_IMG={};
[...ARMADURA_IDS,'arm'].forEach(id=>{if(typeof Image!=='undefined'){
 const im=new Image();im.src='assets/images/armaduras/'+id+'.png';ARMADURA_IMG[id]=im}});
function imgArmadura(id){const im=ARMADURA_IMG[id];
 return (im&&im.complete&&im.naturalWidth)?im:null}
/* Pechera o chaleco sobre mi torso en el mundo y en la ventana de
   personaje (misma figura): de frente y espaldas ancha con
   hombreras, de perfil estrecha y corrida hacia donde miro. */
function dibujarPecheraFigura(c,cx,gy,s,d,TX,ox,oy,sq){
 const id=eqPechera||((typeof eqArmor!=='undefined'&&eqArmor)?'arm':null);
 const im=id&&imgArmadura(id);if(!im)return false;
 const KS=0.75,perfil=(d===1||d===3),sg=d===1?1:-1;
 const w=perfil?13.5:(id==='arm'?16.5:21),h=w*im.naturalHeight/im.naturalWidth;
 const top=-28.2,centro=(perfil?sg*1.2:0)+ox;
 c.save();c.imageSmoothingEnabled=true;
 c.drawImage(im,Math.round(cx+TX(centro-w/2,top+oy)*s*KS),
  Math.round(gy+(top+oy)*s*KS),Math.round(w*(sq||1)*s*KS),Math.round(h*s*KS));
 c.restore();return true}

/* ---------- Dibujo en mi personaje (mundo, 8 direcciones) ----------
   Mi casco tapa el pelo entero: se dibuja en su lugar, con la
   misma caja de cabeza de siempre (x -6,5..6,5, copa en -38,6).
   Cada mineral se distingue por color y adorno, también de
   espaldas y de perfil. */
/* Mi casco militar va encima de mi cabello creado: del recorte uso
   solo la cúpula y el ala (hasta y=198 de 352x344) y dejo fuera las
   tiras verdes horneadas de abajo. Mi pelo se recorta con la
   silueta del casco para que quede recogido, sin sobrantes. */
const CASCO_MILITAR_CUPULA=198;
/* Recorto mi pelo con la silueta interior del casco militar: lo de
   arriba y los lados queda recogido bajo la cupula y solo puede
   caer un sobrante sutil bajo el ala, pegado a la cara. Asi ningun
   corte asoma por las esquinas del casco. */
function recortarPeloCascoMilitar(c,cx,gy,s,d,TX,ox,oy,hairStyle){
 const KS=0.75,perfil=(d===1||d===3),sg=d===1?1:-1;
 const centro=(perfil?sg*1.1:0),semi=perfil?5.55:6.85,
  bajo=hairStyle===4?(perfil?5.35:6.55):(perfil?6.1:7.35); /* coleta recogida: ni masa lateral ni liga roja asomando */
 const X=x=>cx+TX(x+ox,0)*s*KS,Y=y=>gy+(y+oy)*s*KS;
 c.beginPath();
 c.moveTo(X(centro-semi),Y(-33.35));
 c.bezierCurveTo(X(centro-semi),Y(-38.7),X(centro-semi*.55),Y(-40.05),X(centro),Y(-40.05));
 c.bezierCurveTo(X(centro+semi*.55),Y(-40.05),X(centro+semi),Y(-38.7),X(centro+semi),Y(-33.35));
 c.lineTo(X(centro+bajo),Y(-31.5));c.lineTo(X(centro+bajo),Y(2));
 c.lineTo(X(centro-bajo),Y(2));c.lineTo(X(centro-bajo),Y(-31.5));
 c.closePath();c.clip();
}
function recortarPeloRetratoCascoMilitar(c,U,hairStyle){const bajo=hairStyle===4?3.5:0.5;
 c.beginPath();
 c.moveTo(39*U,24*U);
 c.bezierCurveTo(39*U,10*U,48*U,3.5*U,60*U,3.5*U);
 c.bezierCurveTo(72*U,3.5*U,81*U,10*U,81*U,24*U);
 c.lineTo((81-bajo)*U,27*U);c.lineTo((81-bajo)*U,180*U);
 c.lineTo((39+bajo)*U,180*U);c.lineTo((39+bajo)*U,27*U);
 c.closePath();c.clip();
}
function dibujarCascoFigura(c,cx,gy,s,d,TX,ox,oy,sq,hair){
 const a=ARMADURAS[eqCasco];if(!a)return;
 const _im=imgArmadura(eqCasco);
 if(_im){const KS=0.75,perfil=(d===1||d===3),sg=d===1?1:-1;
  const _iw=_im.naturalWidth||_im.width,_ih=_im.naturalHeight||_im.height;
  const militar=eqCasco==='cascoMilitar';
  const srcH=militar?Math.min(CASCO_MILITAR_CUPULA,_ih):_ih;
  const w=perfil?12:15.2,h=w*srcH/_iw*0.80;
  const top=militar?-40.2:-41.8,centro=(perfil?sg*1.1:0)+ox;
  c.save();c.imageSmoothingEnabled=true;
  if(d===0&&!militar)/* de espaldas solo la cupula, sin abertura ni carrilleras */
   c.drawImage(_im,0,0,_iw,_ih*0.62,
    Math.round(cx+TX(centro-w/2,top+oy)*s*KS),Math.round(gy+(top+oy)*s*KS),
    Math.round(w*(sq||1)*s*KS),Math.round(15*s*KS));
  else c.drawImage(_im,0,0,_iw,srcH,
   Math.round(cx+TX(centro-w/2,top+oy)*s*KS),Math.round(gy+(top+oy)*s*KS),
   Math.round(w*(sq||1)*s*KS),Math.round(h*s*KS));
  c.restore();return}
 const KS=0.75;
 const R2=(x,y,w,h,col)=>{c.fillStyle=col;
  c.fillRect(Math.round(cx+TX(x+ox,y+oy)*s*KS),Math.round(gy+(y+oy)*s*KS),
   Math.max(1,Math.round(w*sq*s*KS)),Math.max(1,Math.round(h*s*KS)))};
 const col=a.col,luz=a.luz,som=a.sombra;
 const perfil=(d===1||d===3),sg=d===1?1:-1;
 /* cúpula: copa redondeada por escalones, borde inferior marcado */
 R2(-5,-39.4,10,1.6,som);R2(-6.5,-38.2,13,3.4,som);
 R2(-5.6,-39,11.2,1.4,col);R2(-6.5,-37.8,13,2.8,col);
 R2(-5.6,-39,5.6,1.1,luz);R2(-6.5,-37.8,4.4,1.2,luz);
 R2(3.4,-37.8,3.1,2.8,som); /* sombra del lado derecho */
 if(d===0){/* de espaldas baja más, tapando la nuca */
  R2(-6.5,-35,13,4.4,col);R2(-6.5,-35,13,1.2,luz);
  R2(3.4,-35,3.1,4.4,som);R2(-6.5,-31.4,13,1.1,som);
 }else if(perfil){/* de perfil: nuca cubierta y visera corta al frente */
  R2(sg>0?-6.5:3.4,-35,3.1,4.6,col);R2(sg>0?-6.5:3.4,-35,3.1,1.1,luz);
  R2(sg>0?-6.5:3.4,-31.2,3.1,1,som);
  R2(sg>0?4.6:-7.6,-35.6,3,1.3,som);
 }else{/* de frente: banda sobre la frente y carrilleras cortas */
  R2(-6.9,-35.4,13.8,1.5,som);R2(-6.9,-35.4,13.8,.6,luz);
  R2(-6.9,-34,1.9,3.2,col);R2(5,-34,1.9,3.2,col);
  R2(-6.9,-31.4,1.9,.9,som);R2(5,-31.4,1.9,.9,som);
 }
 /* adorno propio de cada mineral */
 if(a.adorno==='remaches'){for(const rx of[-4.6,-1.6,1.4,4.4])R2(rx,-36.6,1,1,luz)}
 else if(a.adorno==='cresta'){R2(-.8,-40.6,1.6,2.2,col);R2(-.8,-40.6,.7,2.2,luz)}
 else if(a.adorno==='filo'){R2(-5.6,-38.2,11.2,.8,'#ffffff')}
 else if(a.adorno==='placas'){R2(-3.4,-38.4,.9,3.4,som);R2(2.5,-38.4,.9,3.4,som);
  R2(-.5,-37.6,1,1.6,luz)}
 else if(a.adorno==='corona'){for(const rx of[-4.8,-1.2,2.4])R2(rx,-41,1.8,2,col);
  R2(-.7,-37.2,1.4,1.4,'#c02818')}
 else if(a.adorno==='facetas'){R2(-3.8,-41.2,1.6,2.6,luz);R2(.8,-41.8,1.8,3.2,'#eafcff');
  R2(3.8,-40.6,1.4,2.2,col);R2(-1,-36.8,2,1.6,'#ffffff')}
 else if(a.adorno==='cuernos'){R2(-8.6,-39.6,2.4,1.8,col);R2(6.2,-39.6,2.4,1.8,col);
  R2(-9.2,-40.8,1.4,1.6,luz);R2(7.8,-40.8,1.4,1.6,luz);
  R2(-.7,-37.2,1.4,1.4,'#9a5ae8')}
 else if(a.adorno==='militar'){/* solo cupula y ala ancha, sin tiras sobre mi pelo */
  R2(-7.6,-35.2,15.2,1.4,som);R2(-7.6,-35.2,15.2,.5,luz);
  R2(-2.4,-38.6,3.4,1.4,luz)}
}
/* Colores de mi pechera para el bloque de torso de siempre; sin
   pechera devuelve los del chaleco verde de toda la vida. */
function coloresPechera(){const a=eqPechera&&ARMADURAS[eqPechera];
 if(!a)return{base:'#5c5d3a',luz:'#76774a',sombra:'#434424',borde:'#2e2f1a',medio:'#6b6c42',brillo:'#8f905e'};
 return{base:a.col,luz:a.luz,sombra:a.sombra,borde:a.sombra,medio:a.col,brillo:a.luz}}
/* Retrato de la ventana de personaje: pechera sobre la camisa y
   casco tapando el pelo, con los mismos colores del mundo. */
function retratoArmadura(R,P,c,U,hair){
 /* Mi retrato lleva los mismos aspectos nuevos: pechera o chaleco
    sobre el torso y casco con la abertura transparente. Mi casco
    militar va encima de mi cabello recogido: solo dibujo su cupula
    y su ala, sin las tiras horneadas de abajo. */
 if(c&&U){const pid=eqPechera||((typeof eqArmor!=='undefined'&&eqArmor)?'arm':null);
  const pim=pid&&imgArmadura(pid);
  const cim=eqCasco&&imgArmadura(eqCasco);
  if(pim||cim||pid||eqCasco){c.save();c.imageSmoothingEnabled=true;
   if(pim){const w=pid==='arm'?50:64,h=w*pim.naturalHeight/pim.naturalWidth;
    c.drawImage(pim,(60-w/2)*U,60*U,w*U,h*U)}
   if(cim){const iw=cim.naturalWidth||cim.width,ih=cim.naturalHeight||cim.height;
    const srcH=eqCasco==='cascoMilitar'?Math.min(CASCO_MILITAR_CUPULA,ih):ih;
    const w=46,h=w*srcH/iw*0.84;
    c.drawImage(cim,0,0,iw,srcH,(60-w/2)*U,2*U,w*U,h*U)}
   c.restore();if((!pid||pim)&&(!eqCasco||cim))return}}
 const pe=eqPechera&&ARMADURAS[eqPechera];
 if(pe){P([[39,62],[81,62],[79,108],[41,108]],pe.sombra);
  P([[41,64],[79,64],[77,106],[43,106]],pe.col);
  R(41,64,13,42,pe.luz);R(68,64,9,42,pe.sombra);
  R(46,70,28,3,pe.sombra);R(46,82,28,3,pe.sombra);R(46,94,28,3,pe.sombra);
  R(58,64,4,42,pe.sombra);R(59,64,2,42,pe.luz);
  R(41,104,36,3,pe.sombra);
  P([[46,62],[36,64],[33,68],[33,75],[46,75]],pe.sombra);
  P([[74,62],[84,64],[87,68],[87,75],[74,75]],pe.sombra);
  if(pe.adorno==='corona'||pe.adorno==='cuernos')R(56,74,8,8,pe.adorno==='corona'?'#c02818':'#9a5ae8');
  else if(pe.adorno==='facetas'){R(54,72,12,4,'#ffffff');R(57,78,6,8,pe.luz)}
  else if(pe.adorno==='remaches'){for(const rx of[46,54,64,72])R(rx,74,3,3,pe.luz)}}
 const ca=eqCasco&&ARMADURAS[eqCasco];
 if(ca){P([[40,30],[42,14],[52,7],[68,7],[78,14],[80,30]],ca.sombra);
  P([[42,29],[44,15],[53,9],[67,9],[76,15],[78,29]],ca.col);
  R(46,11,16,4,ca.luz);R(39,28,42,5,ca.sombra);R(39,28,42,2,ca.luz);
  R(40,33,5,10,ca.col);R(75,33,5,10,ca.col);
  if(ca.adorno==='corona'){for(const rx of[46,57,68])R(rx,2,5,7,ca.col);R(57,20,6,6,'#c02818')}
  else if(ca.adorno==='cuernos'){P([[42,14],[32,6],[40,22]],ca.col);P([[78,14],[88,6],[80,22]],ca.col);R(57,20,6,6,'#9a5ae8')}
  else if(ca.adorno==='facetas'){P([[52,10],[56,0],[60,10]],ca.luz);P([[62,10],[67,2],[70,10]],'#eafcff')}
  else if(ca.adorno==='cresta')R(57,1,6,9,ca.col);
  else if(ca.adorno==='remaches'){for(const rx of[46,55,64,72])R(rx,22,3,3,ca.luz)}
  else if(ca.adorno==='placas'){R(50,10,3,18,ca.sombra);R(67,10,3,18,ca.sombra)}
  else if(ca.adorno==='militar'){R(37,29,46,4,ca.sombra)}}
}

/* ---------- Mi yunque colocado ----------
   Vive en la misma huella 2x1 rotable de mi mesa de trabajo
   (placedWorkbenches con kind:'yunque'), así hereda colisión,
   mover, desmontar con martillo, iconos y mando sin duplicar
   sistemas. El sprite ocupa la misma caja que el de la mesa
   (60x47): mesa de acero y encima el yunque oscurísimo con
   brillos, cuerno a la izquierda y cara plana arriba. */
/* Mi sprite de yunque es el exacto que me pasaron, sin redibujarlo:
   solo recorto al dibujar el margen transparente (169,64,334,279),
   a 60x50 como mi mesa de trabajo. */
const YUNQUE_IMG=(typeof Image!=='undefined')?new Image():null;
if(YUNQUE_IMG)YUNQUE_IMG.src='assets/images/yunque_sprite.png';
function dibujarYunqueSprite(c){
 if(YUNQUE_IMG&&YUNQUE_IMG.complete&&YUNQUE_IMG.naturalWidth){
  c.imageSmoothingEnabled=false;
  c.drawImage(YUNQUE_IMG,169,64,334,279,-30,-36,60,50);
  return;
 }
 const R=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
 const P=(pts,col)=>{c.fillStyle=col;c.beginPath();
  c.moveTo(pts[0][0],pts[0][1]);
  for(let i=1;i<pts.length;i++)c.lineTo(pts[i][0],pts[i][1]);
  c.closePath();c.fill()};
 /* mesa de acero: tapa gruesa, faldón y patas con travesaño */
 R(-30,2,60,5,'#3d454e');R(-30,2,60,2,'#8fa0ae');R(-30,6,60,1,'#171c21');
 R(-27,7,56,3,'#2b323a');
 R(-27,10,6,6,'#232a31');R(21,10,6,6,'#232a31');
 R(-27,10,2,6,'#5a6874');R(21,10,2,6,'#5a6874');
 R(-21,13,42,2,'#1b2128');
 R(-28,1,3,2,'#c8d6e4');R(25,1,3,2,'#c8d6e4'); /* remaches de la tapa */
 /* base y cintura del yunque */
 P([[-16,2],[-13,-4],[13,-4],[16,2]],'#101317');
 R(-16,0,32,2,'#2e353d');R(-13,-4,26,1,'#6a7885');
 P([[-8,-4],[-6,-12],[6,-12],[8,-4]],'#181d23');
 R(-8,-5,4,1,'#454f5a');
 /* cuerpo: cara plana, talón a la derecha y cuerno a la izquierda */
 P([[-26,-17],[-14,-21],[18,-21],[18,-12],[8,-12],[-6,-12],[-14,-14]],'#14181e');
 P([[-26,-17],[-14,-21],[-14,-14]],'#232a32'); /* cuerno con luz */
 R(-14,-22,32,2,'#39434d');R(-14,-22,32,1,'#aebcc9'); /* cara brillantica */
 R(14,-21,4,9,'#0c0f13'); /* talón en sombra */
 R(-12,-20,14,2,'#5a6874');R(-24,-18,7,1,'#7d8b99'); /* brillos */
 R(-4,-15,10,2,'#2b333c');
 /* martillo apoyado en la mesa, a la derecha del yunque */
 R(19,-3,9,2,'#8a5f30');R(25,-6,5,5,'#39434d');R(25,-6,5,2,'#aebcc9');
}

/* ---------- Ventana del yunque ----------
   Misma estética y funcionamiento que la ventana de mi mesa de
   trabajo (panel wb, filas de receta a todo el ancho), con sus
   recetas station:'yunque'. Al usarlo suena el martilleo real
   sobre el yunque y a los 0,8 s se abre la ventana. Comparto la
   bandera workbenchWinOpen para que pausa, bloqueos y mando se
   comporten igual que con mi mesa. */
let _yunqueTimer=null,_yunqueSel=-1;
function renderYunque(){const win=$('yunqueWin');if(!win||win.hidden)return;
 const list=$('yunqueList');if(!list)return;
 list.innerHTML=craftRowsHTML('yunque');
 bindCraftRows(list,renderYunque,showYunqueReq);
 if(typeof hideCraftTip==='function')hideCraftTip()}
function showYunqueReq(r,rowEl){_yunqueSel=RECIPES.indexOf(r);
 const list=$('yunqueList');
 if(list)list.querySelectorAll('.craft-row').forEach(row=>
  row.classList.toggle('sel',+row.dataset.recipe===_yunqueSel));
 if(rowEl&&typeof showCraftTip==='function')showCraftTip(r,rowEl)}
function openYunqueWin(){if(typeof hideGameTooltips==='function')hideGameTooltips();
 workbenchWinOpen=true;const win=$('yunqueWin');if(win)win.hidden=true;
 playAU('yunqueMartillo');P.useT=.45;P.useKind='pick';
 clearTimeout(_yunqueTimer);
 _yunqueTimer=setTimeout(()=>{if(!workbenchWinOpen)return;
  if(win)win.hidden=false;renderYunque()},800)}
function closeYunqueWin(){clearTimeout(_yunqueTimer);
 if(typeof hideCraftTip==='function')hideCraftTip();
 workbenchWinOpen=false;const win=$('yunqueWin');if(win)win.hidden=true;
 const wrap=$('wrap');if(wrap)wrap.focus()}
try{$('yunqueClose').onclick=()=>closeYunqueWin()}catch(e){}
